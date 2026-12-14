#!/usr/bin/env python3
"""
Zephryx Academy web-testing lab: a deliberately vulnerable app.

  *** DO NOT EXPOSE THIS TO ANY NETWORK. DO NOT DEPLOY IT. ***

It binds to 127.0.0.1 only (hard-coded, no flag to change it), keeps all data
in memory, and uses only the Python standard library. The bugs are intentional
and listed in the guide. Read this file before you run it; you should never
run code you have not read.

Run:     python3 vulnlab.py
Target:  http://127.0.0.1:8000
Logs:    access.log (Combined Log Format, the 3rd field is the logged-in user)
         app.log    (application events)
Both are written to the current directory.
"""
import html
import json
import re
import secrets
import sqlite3
import threading
import time
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qs, unquote, urlparse

HOST, PORT = '127.0.0.1', 8000  # loopback only, on purpose

LOCK = threading.Lock()
DB = sqlite3.connect(':memory:', check_same_thread=False)
DB.executescript(
    """
    CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT UNIQUE, password TEXT,
                        display TEXT, role TEXT);
    CREATE TABLE notes (id INTEGER PRIMARY KEY, owner INTEGER, title TEXT, body TEXT, public INTEGER);
    """
)
ADMIN_PW = secrets.token_hex(8)  # random: the admin account is not guessable
DB.executemany(
    'INSERT INTO users VALUES (?,?,?,?,?)',
    [
        (1, 'alice', 'alice123', 'Alice', 'user'),
        (2, 'bob', 'bob123', 'Bob', 'user'),
        (3, 'admin', ADMIN_PW, 'Administrator', 'admin'),
    ],
)
DB.executemany(
    'INSERT INTO notes VALUES (?,?,?,?,?)',
    [
        (1, 1, 'Alice groceries', 'milk, eggs', 0),
        (2, 1, 'Alice public hello', 'hi from alice', 1),
        (3, 2, 'Bob private plans', 'bob-secret-note: the wifi password is hunter2', 0),
        (4, 2, 'Bob public hello', 'hi from bob', 1),
        (5, 3, 'Admin runbook', 'admin-secret-note: backup runs at 02:00', 0),
        (6, 3, 'Welcome', 'welcome to the lab', 1),
    ],
)

SESSIONS = {}  # token -> user id


def log_to(path, line):
    with LOCK, open(path, 'a', encoding='utf-8') as f:
        f.write(line + '\n')


class Handler(BaseHTTPRequestHandler):
    server_version = 'VulnLab/1.0'
    protocol_version = 'HTTP/1.0'

    # ------------------------------------------------------------ plumbing
    def log_message(self, *a):  # replaced by our own access log
        pass

    def user(self):
        m = re.search(r'(?:^|;\s*)sid=([0-9a-f]{32})', self.headers.get('Cookie', ''))
        uid = SESSIONS.get(m.group(1)) if m else None
        if uid is None:
            return None
        return DB.execute('SELECT id, username, display, role FROM users WHERE id=?', (uid,)).fetchone()

    def send(self, status, body, ctype='application/json', extra=None):
        data = body.encode() if isinstance(body, str) else body
        self.send_response(status)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(data)))
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(data)
        u = self.user()
        stamp = time.strftime('%d/%b/%Y:%H:%M:%S +0000', time.gmtime())
        log_to(
            'access.log',
            '%s - %s [%s] "%s %s HTTP/1.0" %d %d "%s" "%s"'
            % (
                self.client_address[0],
                u[1] if u else '-',
                stamp,
                self.command,
                self.path,
                status,
                len(data),
                self.headers.get('Referer', '-'),
                self.headers.get('User-Agent', '-'),
            ),
        )

    def j(self, status, obj, extra=None):
        self.send(status, json.dumps(obj), extra=extra)

    def body_json(self):
        try:
            n = min(int(self.headers.get('Content-Length', '0')), 65536)
            raw = self.rfile.read(n).decode()
            ctype = self.headers.get('Content-Type', '')
            if 'json' in ctype:
                return json.loads(raw or '{}')
            return {k: v[0] for k, v in parse_qs(raw).items()}
        except Exception:
            return {}

    # -------------------------------------------------------------- routes
    def do_GET(self):
        u = urlparse(self.path)
        path = u.path
        q = parse_qs(u.query)
        me = self.user()

        if path == '/':
            return self.send(
                200,
                '<h1>VulnLab</h1><p>Intentionally vulnerable. Localhost only.</p>'
                '<ul><li>POST /login</li><li>GET /api/me</li><li>GET /api/notes</li>'
                '<li>GET /api/notes/&lt;id&gt;</li><li>GET /search?q=</li>'
                '<li>PATCH /api/me</li></ul>',
                'text/html; charset=utf-8',
            )

        if path == '/search':
            term = q.get('q', [''])[0]
            # BUG (SQL injection): user input concatenated into the query.
            sql = "SELECT id, title FROM notes WHERE public=1 AND title LIKE '%" + term + "%'"
            try:
                rows = DB.execute(sql).fetchall()
            except sqlite3.Error as e:
                log_to('app.log', 'sql_error user=%s error="%s"' % (me[1] if me else '-', e))
                # BUG (verbose errors): the database error goes back to the client.
                return self.send(500, 'Database error: %s' % e, 'text/plain; charset=utf-8')
            items = ''.join('<li>%s: %s</li>' % (r[0], html.escape(str(r[1]))) for r in rows)
            # BUG (reflected XSS): the search term is echoed back unescaped.
            return self.send(
                200,
                '<h1>Results for %s</h1><ul>%s</ul>' % (term, items),
                'text/html; charset=utf-8',
            )

        if path == '/api/me':
            if not me:
                return self.j(401, {'error': 'login required'})
            return self.j(200, {'id': me[0], 'username': me[1], 'display': me[2], 'role': me[3]})

        if path == '/api/notes':
            if not me:
                return self.j(401, {'error': 'login required'})
            rows = DB.execute('SELECT id, title FROM notes WHERE owner=?', (me[0],)).fetchall()
            return self.j(200, [{'id': r[0], 'title': r[1]} for r in rows])

        m = re.fullmatch(r'/api/notes/(\d+)', path)
        if m:
            if not me:
                return self.j(401, {'error': 'login required'})
            # BUG (IDOR): the note is returned without checking that it belongs to the caller.
            r = DB.execute('SELECT id, owner, title, body FROM notes WHERE id=?', (int(m.group(1)),)).fetchone()
            if not r:
                return self.j(404, {'error': 'not found'})
            return self.j(200, {'id': r[0], 'owner': r[1], 'title': r[2], 'body': r[3]})

        if path == '/api/admin/users':
            if not me:
                return self.j(401, {'error': 'login required'})
            # BUG (vertical access control): any logged-in user can call this; only the UI hides it.
            rows = DB.execute('SELECT id, username, role FROM users').fetchall()
            return self.j(200, [{'id': r[0], 'username': r[1], 'role': r[2]} for r in rows])

        return self.j(404, {'error': 'not found'})

    def do_POST(self):
        if urlparse(self.path).path != '/login':
            return self.j(404, {'error': 'not found'})
        b = self.body_json()
        name, pw = str(b.get('username', '')), str(b.get('password', ''))
        row = DB.execute('SELECT id, password FROM users WHERE username=?', (name,)).fetchone()
        if not row:
            log_to('app.log', 'login_failed user=%s reason=no_such_user' % name[:40])
            # BUG (user enumeration): different message for "no such user".
            return self.j(401, {'error': 'no such user'})
        if row[1] != pw:
            log_to('app.log', 'login_failed user=%s reason=bad_password' % name[:40])
            return self.j(401, {'error': 'wrong password'})
        token = secrets.token_hex(16)
        SESSIONS[token] = row[0]
        log_to('app.log', 'login_ok user=%s' % name[:40])
        # BUG (cookie flags): no HttpOnly, no SameSite, no Secure.
        return self.j(200, {'ok': True}, extra={'Set-Cookie': 'sid=%s; Path=/' % token})

    def do_PATCH(self):
        if urlparse(self.path).path != '/api/me':
            return self.j(404, {'error': 'not found'})
        me = self.user()
        if not me:
            return self.j(401, {'error': 'login required'})
        b = self.body_json()
        # BUG (mass assignment): every supplied field is written, including "role".
        for field, value in b.items():
            if field in ('display', 'role'):
                DB.execute('UPDATE users SET %s=? WHERE id=?' % field, (str(value), me[0]))
        row = DB.execute('SELECT id, username, display, role FROM users WHERE id=?', (me[0],)).fetchone()
        return self.j(200, {'id': row[0], 'username': row[1], 'display': row[2], 'role': row[3]})


if __name__ == '__main__':
    print('VulnLab on http://%s:%d (loopback only). Ctrl+C to stop.' % (HOST, PORT))
    print('Accounts: alice/alice123, bob/bob123. Logs: ./access.log ./app.log')
    HTTPServer((HOST, PORT), Handler).serve_forever()
