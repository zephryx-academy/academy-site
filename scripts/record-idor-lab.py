#!/usr/bin/env python3
"""Record the answers the lab on /attacks/idor/ replays.

Runs public/labs/vulnlab.py for real, twice: as shipped, and with the IDOR fix
from the web testing guide applied. Asks for the same notes as Alice each time
and writes what came back, plus the access.log line each request left, to
src/lib/idorLab.json. Nothing in that file is typed by hand.

Needs port 8000 free and curl installed:  python3 scripts/record-idor-lab.py
"""
import json, os, platform, re, subprocess, sys, tempfile, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LAB = os.path.join(ROOT, 'public', 'labs', 'vulnlab.py')
OUT = os.path.join(ROOT, 'src', 'lib', 'idorLab.json')
BASE = 'http://127.0.0.1:8000'
IDS = [1, 2, 3, 4, 5, 6, 7, 8, 0, 999]
FIX = ["            if r[1] != me[0]:\n", "                return self.j(403, {'error': 'forbidden'})\n"]


def curl(*args):
    # -0 because the lab answers HTTP/1.0: request line and log line then agree.
    return subprocess.run(['curl', '-s', '-0', *args], capture_output=True, text=True, check=True)


def patched(source):
    """The guide's fix: an ownership check just before the note is returned."""
    lines, seen_404, done = source.splitlines(True), False, False
    start = next(i for i, l in enumerate(lines) if "r'/api/notes/(\\d+)'" in l)
    for i in range(start, len(lines)):
        if "'not found'" in lines[i]:
            seen_404 = True
        elif seen_404 and re.match(r' {12}return self\.j\(200,', lines[i]):
            lines[i:i] = FIX
            done = True
            break
    if not done:
        sys.exit('could not find where the ownership check goes: the lab changed')
    return ''.join(lines)


def record(source):
    with tempfile.TemporaryDirectory() as d:
        with open(os.path.join(d, 'lab.py'), 'w') as f:
            f.write(source)
        p = subprocess.Popen([sys.executable, 'lab.py'], cwd=d, stdout=subprocess.DEVNULL)
        try:
            for _ in range(50):
                try:
                    urllib.request.urlopen(BASE + '/', timeout=1).read()
                    break
                except OSError:
                    time.sleep(0.1)
            if p.poll() is not None:
                sys.exit('the lab did not start: is port 8000 in use?')
            jar = os.path.join(d, 'alice.jar')
            curl('-c', jar, '-X', 'POST', BASE + '/login', '-d', 'username=alice&password=alice123')

            def ask(path):
                r = curl('-v', '-b', jar, BASE + path)
                status = re.search(r'^< (HTTP/\S+ \d+ .*?)\s*$', r.stderr, re.M).group(1)
                with open(os.path.join(d, 'access.log')) as f:
                    line = f.read().splitlines()[-1]
                m = re.match(r'\S+ - (\S+) \[[^\]]+\] ("[^"]+" \d+ \d+)', line)
                sent = [l[2:].strip() for l in r.stderr.splitlines() if l.startswith('> ') and l[2:].strip()]
                sent = [re.sub(r'^Cookie: sid=.*', "Cookie: sid=(alice's session)", l) for l in sent]
                return {'status': status, 'body': json.loads(r.stdout), 'log': f'{m.group(1)} {m.group(2)}'}, sent

            listing, _ = ask('/api/notes')
            notes, headers = {}, []
            for i in IDS:
                notes[str(i)], sent = ask(f'/api/notes/{i}')
                headers = sent[1:]
            return listing, notes, headers
        finally:
            p.terminate()
            p.wait()


with open(LAB) as f:
    src = f.read()
listing, before, headers = record(src)
_, after, _ = record(patched(src))
version = subprocess.run(['curl', '--version'], capture_output=True, text=True).stdout.split()[1]
with open(OUT, 'w') as f:
    json.dump({
        'env': f'vulnlab.py on 127.0.0.1, Python {platform.python_version()}, curl {version}',
        'headers': headers, 'list': listing, 'before': before, 'after': after,
    }, f, indent=1)
    f.write('\n')
