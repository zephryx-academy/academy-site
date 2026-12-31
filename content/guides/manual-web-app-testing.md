---
title: 'Manual web app testing: break a lab app by hand, then read your own log trail'
seoTitle: 'Manual web app testing by hand'
date: '2026-12-14'
stage: '02'
order: 1
level: 'Beginner'
cheatsheet: 'web-app-pentest-checklist'
summary: 'Test a deliberately vulnerable app with nothing but curl and a proxy: user enumeration, IDOR, broken access control, mass assignment, SQL injection and reflected XSS. For each bug you see the exploit, the fix, and the exact log lines it leaves for a defender.'
---

A scanner can tell you a page reflects input. It cannot tell you that user A can read user B's notes, because that is not a malformed request, it is a perfectly valid request from the wrong person. Broken access control is consistently one of the most common high-severity findings, and finding it is a manual job: log in as two users, swap the IDs, and see what comes back.

This guide teaches that loop on a lab app built to be broken. You will find six bugs by hand, fix two of them, and read the access log the whole time, because the best way to learn what a defender can see is to be the one reading the log.

It covers part of the [web app checklist](/cheatsheets/web-app-pentest-checklist.pdf): recon, authentication, access control, injection and XSS. CSRF, SSRF, file upload, business logic, JWT and GraphQL are not covered here. The end of this page says what is missing.

:::warning Scope first
Everything in this guide targets an app you run yourself on your own machine. Do not point any of these payloads at a site you do not have written permission to test. SQL injection in particular can modify or destroy data on a real system.
:::

## Set up the lab

The lab is one Python file, about 220 lines, mostly comments and data, standard library only. It listens on `127.0.0.1:8000` and nowhere else, keeps its data in memory, and has the bugs on purpose.

::do

[Download vulnlab.py](/labs/vulnlab.py), then **read it before you run it**. You should never run code you have not read, and it is short enough to read in a few minutes.

```bash
curl -O https://academy.zephryx.in/labs/vulnlab.py
```

```bash
python3 vulnlab.py
```

It writes two logs into the folder you started it from. `access.log` is the web server view in Combined Log Format, and the third field is the logged-in user. `app.log` is the application view. Keep a third terminal open on both.

```bash
tail -f access.log app.log
```

The accounts are `alice` / `alice123` and `bob` / `bob123`. There is also an `admin` account whose password is random on every start, so you cannot guess it. Alice and Bob are your two test users: nearly every access control test needs two accounts of the same role.

### Use a proxy as well

Everything in this guide works with `curl`. In a real assessment you would also run traffic through an intercepting proxy such as Burp Suite so every request lands in a searchable history, and you can replay any of them from Repeater. The [Burp field guide](/cheatsheets/burp-suite-field-guide-quick-reference.pdf) covers the tool. Everything in it that you need here is in the free Community edition.

One gotcha: browsers typically skip the proxy for `localhost` and `127.0.0.1`. Use Burp's built-in browser, or add a line `127.0.0.1 lab.test` to `/etc/hosts` and browse `http://lab.test:8000`. A hostname that is not loopback goes through the proxy. Check this on your own setup, because browser behaviour varies.

:::question
Nearly every access-control test needs two accounts of the same role. Why two, and why the same role?
--choices
- [x] To prove horizontal access control — same role shows a missing ownership check, not a privilege difference
- [ ] To compare an admin's access against a normal user's
- [ ] To test the login's lockout after too many failed attempts
- [ ] Because one account cannot stay logged in long enough to test
--hint
IDOR is reading another user's data while logged in as yourself.
--answer
To prove horizontal access control: log in as Alice and try to read Bob's data. Same role shows it is a missing ownership check, not a privilege difference. Comparing two different roles tests vertical access, a separate thing.
:::

## Map before you attack {#step-1-map-before-you-attack}

The mistake that costs the most hours is testing before you know what exists. Start by looking at the app the way a browser would.

::do

First the front page and its headers.

```bash
curl -s -D - http://127.0.0.1:8000/ -o /dev/null
```

The `-D -` flag prints the response headers to the terminal, and `-o /dev/null` throws the body away. The `Server:` header names the software and version. That alone narrows which vulnerability classes are worth your time, and it is exactly what a stack fingerprint is for.

Now read the body.

```bash
curl -s http://127.0.0.1:8000/
```

The front page lists the endpoints, which is generous. On a real app you build this list yourself: crawl as each role, pull the JavaScript bundles and grep them for API paths, and check for a published API spec. Write the list down grouped by feature, not by URL. You will use it as a test plan: every row gets tested as every role.

| Endpoint | Method | Needs login | Takes input |
| --- | --- | --- | --- |
| /login | POST | no | username, password |
| /api/me | GET, PATCH | yes | JSON body on PATCH |
| /api/notes | GET | yes | none |
| /api/notes/ID | GET | yes | ID in the path |
| /search | GET | no | q |
| /api/admin/users | GET | yes | none |

:::question
Why build a list of every endpoint, grouped by feature, before testing anything?
--choices
- [x] It becomes your test plan — every endpoint gets tested as every role; you cannot test what you did not map
- [ ] It is required before a scanner like `sqlmap` will agree to run
- [ ] Grouping by feature makes the final report shorter
- [ ] It lets the app cache responses so testing runs faster
--hint
The costliest mistake is testing before you know what exists.
--answer
It becomes your test plan: every endpoint gets tested as every role. You cannot test what you have not mapped.
:::

## Authentication {#step-2-authentication-can-you-learn-who-exists}

::do

Try a username that does not exist, then one that does with a wrong password.

```bash
curl -s -X POST http://127.0.0.1:8000/login -d 'username=nobody&password=x'
```

```bash
curl -s -X POST http://127.0.0.1:8000/login -d 'username=alice&password=x'
```

The first answers `no such user` and the second `wrong password`. That difference is a **user enumeration** bug: it turns the login form into a way to check whether any name is a valid account, which is the first half of a credential stuffing attack. A safe app returns one identical message and takes the same time either way.

Now log in properly and look at the cookie the server hands you.

```bash
curl -si -X POST http://127.0.0.1:8000/login -d 'username=alice&password=alice123'
```

Look at the `Set-Cookie` line. It reads `sid=...; Path=/` with nothing after it. There is no `HttpOnly`, so any script on the page could read it, no `Secure`, so it travels over plain HTTP, and no `SameSite`, so other sites can trigger requests that carry it. Each flag closes a different hole, and this cookie has none of them.

Save a session for Alice to a cookie jar so the next chapters can reuse it.

```bash
curl -s -c alice.jar -X POST http://127.0.0.1:8000/login -d 'username=alice&password=alice123'
```

:::detection What a defender sees
Run those two failed logins and compare the two lines in `access.log`.

`"POST /login HTTP/1.0" 401 25` and `"POST /login HTTP/1.0" 401 27`

The last number is the response size in bytes. The two messages differ in length, so even a defender who only has web server logs, with no application logging at all, can see that the responses differ. It is also how you would spot an attacker enumerating users: many 401s from one source with a mix of those two sizes. In `app.log` the reason is spelled out as `reason=no_such_user` versus `reason=bad_password`.

Count failed logins per source to see the credential stuffing shape.

```bash
awk '$6=="\"POST" && $7=="/login" && $9==401 {print $1}' access.log | sort | uniq -c
```

A real defence should also count distinct usernames per source, since an attacker spraying one password across many accounts will not trip a per-account lockout.
:::

:::question
The login says "no such user" for one name and "wrong password" for another. What bug is that, and what should a safe app do instead?
--choices
- [x] User enumeration — a safe app returns one identical message, and takes the same time, either way
- [ ] Broken access control — a safe app would require admin rights to log in
- [ ] SQL injection — a safe app would use a parameterised query
- [ ] A brute-force flaw — a safe app would lock the account after one try
--hint
The difference lets an attacker check which names are real accounts.
--answer
User enumeration. A safe app returns one identical message, and takes the same time, whether or not the account exists.
:::

## Access control {#step-3-access-control-the-bug-scanners-miss}

::do

This is the chapter to spend the most time on. You are logged in as Alice. List her notes.

```bash
curl -s -b alice.jar http://127.0.0.1:8000/api/notes
```

She has notes 1 and 2. Now fetch one that is not hers. Bob's private note is ID 3.

```bash
curl -s -b alice.jar http://127.0.0.1:8000/api/notes/3
```

You get Bob's private note. The server checked that you were logged in but never checked that the note belongs to you. That is **IDOR**, or Insecure Direct Object Reference. It is a missing "does this object belong to this user?" check on the backend.

::scene idor

Walk the whole ID range to see how far it goes. The `-w` flag adds the status code after each response.

```bash
for i in $(seq 1 7); do curl -s -b alice.jar http://127.0.0.1:8000/api/notes/$i -w ' [%{http_code}]\n'; done
```

IDs 1 to 6 return `200` and ID 7 returns `404`. Note that `404` is useful: it tells you where the range ends. A response that differs between "exists but not yours" and "does not exist" is itself an information leak, and it is why a safe app often returns the same status for both.

### Vertical access: the admin endpoint

Horizontal means same role, different object. **Vertical** means reaching a function your role should not have. The UI would never show Alice an admin page, but hiding a button is not an access control. Call the endpoint directly.

```bash
curl -s -b alice.jar http://127.0.0.1:8000/api/admin/users
```

Alice receives the full user list with roles. The server requires a login but never checks that the caller is an admin.

### Mass assignment

Look at what the profile endpoint returns, then send it a field the UI never offers.

```bash
curl -s -b alice.jar http://127.0.0.1:8000/api/me
```

```bash
curl -s -b alice.jar -X PATCH http://127.0.0.1:8000/api/me -H 'Content-Type: application/json' -d '{"display":"Alice","role":"admin"}'
```

The response now says `"role": "admin"`. The endpoint was meant to let a user change a display name, but it writes every field it is given, including `role`. This is **mass assignment**: the framework binds the whole request body onto the record. Test it on every endpoint that accepts JSON by adding fields such as `role`, `isAdmin` and `balance`, then check whether they stuck.

:::detection What a defender sees
Read the log for this whole chapter.

`alice` requested `/api/notes/1` to `/api/notes/7` in under a second, then `/api/admin/users`, then `PATCH /api/me`. Every request returned `200`, so no alert fires on status codes. The **pattern** is the signal: one user touching many object IDs, most of them not theirs.

Count distinct note IDs per user.

```bash
awk '$6=="\"GET" && $7 ~ /^\/api\/notes\/[0-9]+$/ {print $3, $7}' access.log | sort -u | awk '{print $1}' | sort | uniq -c | sort -rn
```

A normal user opens a handful of their own notes. A count of 7 in a second is an enumeration.

Now the hard part: **the mass assignment is nearly invisible.** The access log shows `PATCH /api/me` with a `200` and the size of the response, and nothing about what was in the body. Web server logs do not record request bodies. The only trace is indirect, a user who was a regular user a moment ago now calling an admin endpoint. Catching it needs application-level audit logging of role changes, which this lab deliberately does not have. That is a gap worth writing down in a finding.
:::

### Fix the IDOR

Break it, then fix it. This is the whole loop. In `vulnlab.py`, find the note route and add an ownership check before the `return` that sends the note back.

```python
            if r[1] != me[0]:
                return self.j(403, {'error': 'forbidden'})
```

Restart the lab, log in as Alice again, and re-run your exploit. Note 1 should still return `200`, and note 3 should now return `403`. Retesting means proving the original bug is gone, not that your exact payload stopped working. Try the other IDs too. The same check, applied to every object lookup, is the whole fix for IDOR.

:::question
Logged in as Alice, you request `/api/notes/3` and get Bob's note. The server checked you were logged in. What check did it miss, and what is the bug called?
--choices
- [x] It never checked that note 3 belongs to you — a missing ownership check, called IDOR
- [ ] It never checked your password — this is a broken authentication bug
- [ ] It never encoded the output — this is reflected XSS
- [ ] It never checked the request method — this is mass assignment
--hint
Being logged in is not the same as owning the object.
--answer
It never checked that note 3 belongs to you, a missing ownership check. That is IDOR, Insecure Direct Object Reference.
:::

## Injection {#step-4-injection-when-input-becomes-code}

::do

Go to the search endpoint. Normal use first.

```bash
curl -s -G http://127.0.0.1:8000/search --data-urlencode 'q=hello'
```

`-G` puts the data in the query string and `--data-urlencode` encodes it for you, which is easier than hand-escaping quotes. Now send a single quote, the classic probe.

```bash
curl -s -G http://127.0.0.1:8000/search --data-urlencode "q='"
```

You get a database error back. Two things are wrong. The quote broke the query, which means your input is being concatenated into SQL, and the server also printed the raw database error to the client, which is a configuration bug on its own. The error is also your confirmation. A blind injection with no error needs a timing or response-difference test instead.

### Work out the query

The search runs something like `SELECT id, title FROM notes WHERE public=1 AND title LIKE '%INPUT%'`. First, how many columns does it return? Use `ORDER BY`, which fails once the number exceeds the column count. The `--` ends the query and comments out the rest.

```bash
curl -s -G http://127.0.0.1:8000/search --data-urlencode "q=zzz' ORDER BY 2--" -w ' [%{http_code}]\n'
```

```bash
curl -s -G http://127.0.0.1:8000/search --data-urlencode "q=zzz' ORDER BY 3--" -w ' [%{http_code}]\n'
```

`ORDER BY 2` returns `200` and `ORDER BY 3` returns `500`, so the query has two columns. Now append your own query with `UNION`. The `zzz` matches nothing, so only your rows appear.

```bash
curl -s -G http://127.0.0.1:8000/search --data-urlencode "q=zzz' UNION SELECT id, username||':'||password FROM users--"
```

The page lists every username and password in the database. The `||` is SQLite's string concatenation, used to squeeze two columns into the one text column the page shows. Different databases have different syntax, so find out which one you are talking to first. In this lab `sqlite_version()` works.

Also note what the classic `' OR '1'='1` did here: nothing useful, because the query ends with `%'` and breaks the comparison. Payloads are starting points. You adapt them to the query you are actually in.

::scene sql-injection

### Reflected XSS

The same endpoint echoes your search term into the page without encoding it. Send HTML.

```bash
curl -s -G http://127.0.0.1:8000/search --data-urlencode 'q=<svg onload=alert(1)>'
```

The tag comes back exactly as you sent it, inside the `<h1>`. A browser would parse it as an element and run the `onload` handler. This is **reflected XSS**. Notice the context: the term lands in HTML body text, so you do not need to break out of a quote first. The same input inside an attribute or a script block needs a different payload, so always find out where your input lands.

The page also encodes the result titles but not the search term. A partial fix is the most common kind.

::scene reflected-xss

:::detection What a defender sees
Both attacks are in the URL, so both are in `access.log`, URL-encoded.

`GET /search?q=zzz%27+UNION+SELECT+id%2c+username%7c%7c%27%3a%27%7c%7cpassword+FROM+users--`

`GET /search?q=%3csvg+onload%3dalert%281%29%3e`

Two points. The log keeps the raw, encoded text, so detection has to match the encoded forms (`%27` for a quote, `+` or `%20` for a space) or decode first. And a defender sees the probing sequence: the lone `%27` producing a `500`, then `ORDER BY` stepping up until a `500` appears, then `UNION SELECT`. That sequence is more reliable than any single keyword.

The application log adds what the web log cannot, the database error itself.

`sql_error user=- error="1st ORDER BY term out of range - should be between 1 and 2"`

That line is gold. A `500` from `/search` that coincides with a SQL error is the strongest early warning you have.

Search the access log for the keywords yourself.

```bash
grep -iE 'union(\+|%20)select|order(\+|%20)by|%27(\+|%20)or' access.log
```

```bash
grep -iE '%3cscript|%3csvg|onerror%3d|onload%3d' access.log
```

Remember the limit: this only catches the lazy attacker. Comments inside keywords bypass it: in the lab, `UNION/**/SELECT` still returned every user and the `grep` above did not match it. A case-sensitive match would also miss mixed case such as `UnIoN SeLeCt`, which the case-insensitive `grep` above still catches. It is a tripwire, not a wall, which is why it should sit alongside the error and pattern signals above.
:::

### Fix the injection and the XSS

Fix SQL injection with a parameterised query, so the input is passed as data and never parsed as SQL. In the search route, change the query to use a placeholder and pass the term separately.

```python
            sql = "SELECT id, title FROM notes WHERE public=1 AND title LIKE ?"
```

```python
                rows = DB.execute(sql, ('%' + term + '%',)).fetchall()
```

Fix the XSS by encoding output for the context it lands in. For HTML body text, change the last argument of the page template so the term is passed through `html.escape(term)` before it is placed in the `<h1>`. Rerun the `UNION` and `svg` requests. The `UNION` returns an empty page instead of the user table, and the `svg` tag now comes back as `&lt;svg onload=alert(1)&gt;`, which a browser displays as text.

Encoding on output is the primary fix. A Content-Security-Policy is a good second layer, not a replacement.

:::question
A single quote in the search box returns a database error. What two separate problems does that one error reveal?
--choices
- [x] Your input is concatenated into the SQL (injectable), and the raw database error was shown to the client (a leak)
- [ ] The database is offline, and the search endpoint needs a login
- [ ] The cookie is missing `HttpOnly`, and the query returns too many columns
- [ ] The search term is too long, and the server ran out of memory
--hint
One is about your input reaching the query; one is about what the server showed you.
--answer
Your input is being concatenated into the SQL, so it is injectable, and the server printed the raw database error to the client, an information leak of its own.
:::

## Put the tools in the right place {#step-5-put-the-tools-in-the-right-place}

Now you know what you are looking for, the tools make sense. Repeater is for the manual work you just did: load one request, change one thing, send it, compare. Intruder runs the same request with a list of values, which is how you would walk object IDs at scale. Comparer diffs two responses, which makes the `25` versus `27` byte difference in the enumeration test obvious. The free Community edition throttles Intruder, so for large ID ranges a short shell loop like the one in [Access control](/guides/manual-web-app-testing/access-control/) is often quicker.

Extensions such as Autorize automate the "replay every request as a second user" check. Use them only after you have done it by hand, because you need to know what a true positive looks like to trust the output.

Do not rely on `sqlmap` or any scanner in place of this. It will find the injection in this lab in seconds, and it will also tell you nothing about the IDOR, the admin endpoint or the mass assignment, because none of those are malformed input.

:::question
Why learn these bugs by hand with `curl` before reaching for Burp Intruder or `sqlmap`?
--choices
- [x] So you know what a true positive looks like — scanners miss IDOR, the admin endpoint and mass assignment
- [ ] Because `curl` is the only tool that can send a POST request
- [ ] Because Burp and `sqlmap` cannot find SQL injection at all
- [ ] Because doing it by hand is always faster than any tool, on every task
--hint
A scanner finds malformed input; it misses a valid request from the wrong person.
--answer
So you know what a true positive looks like and can trust the tool. Scanners find the injection but miss the IDOR, the admin endpoint and mass assignment, because none of those are malformed input.
:::

## Write the finding {#step-6-write-the-finding}

A bug nobody can reproduce is an opinion. Here is the IDOR from this lab written the way a client would need it.

**Title:** Any logged-in user can read any other user's notes (IDOR)

**Severity:** High. Confidentiality of every user's private data, no special access needed.

**Request:** `GET /api/notes/3`, with Alice's session cookie.

**Response:** `200`, and the body contains Bob's private note, including the text `bob-secret-note: the wifi password is hunter2`.

**Steps:** log in as Alice, request `/api/notes/3`, observe that note ID 3 belongs to user 2.

**Impact:** an authenticated user can enumerate IDs 1 to N and read every note in the system.

**Fix:** in the note lookup, compare the note's owner to the session's user and return `403` on a mismatch. Apply the same check to every endpoint that takes an object ID.

**Detection:** access logs show one user requesting many sequential note IDs. Alert on distinct object IDs per user per minute.

Notice the last line. A finding that includes how to detect it is worth more to the client than one that only says what is broken. If you work in a SOC, this is where your day job pays off.

:::question
The guide says "a bug nobody can reproduce is an opinion." What one thing makes a finding worth more to the client than just naming the broken thing?
--choices
- [x] Including how to detect it — the log pattern that catches the technique
- [ ] Rating it Critical so the client takes it seriously
- [ ] Attaching a screenshot of the vulnerable page
- [ ] Naming the exact tool version you used to find it
--hint
Your SOC day job is the edge here.
--answer
Including how to detect it, the log pattern that catches the technique. A finding with a detection line is worth more than one that only says what is broken.
:::

## Write the detection {#step-7-write-the-detection}

Turn what you saw into a rule. The probe from [Injection](/guides/manual-web-app-testing/injection/) is a good first one.

```yaml
title: SQL Injection Keywords in Web Request Query String
id: d723d847-17b9-4a1d-9e61-bb91c35c392a
status: experimental
description: Detects common SQL injection probe keywords in the query string of web server requests.
author: Zephryx Academy
date: 2026/12/14
tags:
    - attack.initial-access
    - attack.t1190
logsource:
    category: webserver
detection:
    selection:
        c-uri-query|contains:
            - 'UNION%20SELECT'
            - 'UNION+SELECT'
            - 'ORDER%20BY'
            - 'ORDER+BY'
            - '%27%20OR%20'
            - '%27+OR+'
            - 'SLEEP%28'
    condition: selection
falsepositives:
    - Search features where users legitimately type the phrase "order by"
    - Authorised testing
level: medium
```

The rule lists both `+` and `%20` because different clients encode spaces differently, and Sigma matches `contains` case-insensitively. `c-uri-query` is the query-string field name Sigma's own web and proxy mappings use, and the rule converted cleanly with `sigma-cli`. Check the field name for the query string against your own log pipeline before using it. Run it mentally against your lab log: it fires on the `UNION` and `ORDER BY` lines and not on the `hello` search. Then think about what it misses (encoding tricks, and anything in a POST body) and write down one other signal that would catch it, such as the `500` plus `sql_error` pairing.

:::question
Your Sigma rule matches `UNION SELECT` in the query string. Which trick slips past it, and what stronger signal pairs with it?
--choices
- [x] `UNION/**/SELECT` (a comment inside the keyword) slips past; pair it with the `500` plus `sql_error` signal
- [ ] Sending the payload in capitals; pair it with a rule that blocks capital letters
- [ ] Using HTTPS instead of HTTP; pair it with a TLS-only rule
- [ ] Nothing slips past it, so no second signal is needed
--hint
The lab showed a comment hidden inside the keyword.
--answer
`UNION/**/SELECT`, a comment hidden inside the keyword, slips past it. Pair it with the `500` plus `sql_error` signal: the probing that comes first — a lone quote, then `ORDER BY` stepping up — throws database errors no keyword trick can hide. (Sigma's `contains` already matches case-insensitively, so mixed case does not evade it.)
:::

## What this guide does not cover

You have done authentication, access control, SQL injection and reflected XSS. A real assessment also covers these, so keep the [checklist](/cheatsheets/web-app-pentest-checklist.pdf) open and work through what is missing.

- **CSRF and CORS:** state-changing requests that need no secret, and cross-origin policy mistakes.
- **SSRF:** features where the server fetches a URL you control.
- **File upload:** the extension, content-type and storage-location bugs.
- **Business logic and race conditions:** the bugs that no payload list will find.
- **JWT, OAuth and MFA:** token and flow bugs in more advanced auth.
- **APIs and GraphQL:** documented-but-unlinked endpoints and introspection.
- **Stored and DOM XSS:** the more dangerous variants of what you did here.

## What to do next

1. Do the two fixes yourself, then re-run every exploit and note which now fail.
2. Fix the remaining four bugs in the lab (enumeration, cookie flags, vertical access, mass assignment) and confirm each exploit stops working.
3. Look up unfamiliar terms in the [glossary](/glossary/).
4. The next stage is [Active Directory](/guides/active-directory-attack-paths/).
