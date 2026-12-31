---
title: 'The terminal and the network, enough to begin'
seoTitle: 'Terminal and network basics'
date: '2026-12-24'
stage: '00'
order: 2
level: 'Beginner'
cheatsheet: 'linux-100-beginners-cheatsheet'
summary: 'The handful of shell commands and the four networking ideas that every later stage quietly assumes: moving around, permissions, pipes and grep, then what an IP, a port, a name and the handshake actually are — each shown with its real output.'
---

Everything later in this path assumes two things you cannot yet see: that you can move around a shell without thinking about it, and that you know what "an IP, a port, a name" actually are. Neither is hard, but a target is hard enough on its own — you should not be fighting the shell at the same time. This guide makes both automatic. It is the hands-on companion to the [Linux cheatsheet](/cheatsheets/linux-100-beginners-cheatsheet.pdf), which is the full command reference.

:::lab What you need
A Linux shell. If you built the VM in [the lab guide](/guides/set-up-your-first-lab/), you already have one. Nothing here touches your system settings: you make one small practice folder, and every other command only reads. A couple of the network tools (`ip`, `ss`, `dig`) aren't on every minimal install; if one is missing, `sudo apt install iproute2 dnsutils` adds them.
:::

## The shell is a place {#moving-around-the-shell-is-a-place}

You are always **somewhere** in the filesystem. `pwd` prints where you are, and `ls` shows what is in that folder. Open a terminal and try them:

```bash
pwd
ls
```

Those two answer "where am I" and "what is here" — the questions you will ask most often.

Now, so the rest of this guide has something real to work on, make a small practice folder and move into it. You do not need to understand `mkdir` and `printf` yet — they only create a few files to practice on, and `cd` moves you inside:

```bash
mkdir -p project/logs
printf 'alice\nbob\ncarol\n' > project/users.txt
printf 'GET /login\nPOST /login\nGET /admin\n' > project/logs/access.log
printf '#!/bin/sh\necho hi\n' > project/run.sh
cd project
```

Now run `ls -la`:

```bash
ls -la
```

`ls -la` is the one you will use constantly — `-l` for the long form, `-a` to include hidden files (names starting with a dot). It prints one line per entry:

```text
drwxr-xr-x 2 root root 4096 Dec 24 01:27 logs
-rw-r--r-- 1 root root   18 Dec 24 01:27 run.sh
-rw-r--r-- 1 root root   16 Dec 24 01:27 users.txt
```

The owner name and date will be yours and today's, not the ones printed here — the parts to read are the first character and the nine after it. The first character is the type: `d` for a directory, `-` for a file. The next nine characters are permissions, and they matter more than they look.

:::question
In `ls -la` output a line starts with `-rw-r--r--`. What does the very first character tell you, and what would a `d` in that spot mean?
--choices
- [x] It is the type — `-` means a normal file, and a `d` there means a directory
- [ ] It is the owner's read permission, and `d` would mean "download allowed"
- [ ] It is the first of the owner's permissions, and `d` would mean "deletable"
- [ ] It marks a hidden file, and `d` would mean a default file
--hint
It sits before the nine permission characters, so it is not a permission itself.
--answer
It is the type: `-` is a normal file and `d` is a directory. The nine characters after it are the permissions.
:::

## Permissions {#permissions-who-can-read-write-run}

Every line of `ls -l` starts with something like `-rw-r--r--`. The first character is the type, and the nine after it are three groups of three — **owner**, **group**, **everyone else** — and each group is `r` (read), `w` (write), `x` (execute), or `-` if that right is missing. So `-rw-r--r--` means the owner can read and write, everyone else can only read, and nobody can execute it.

::do

A freshly written script has no `x`, so it will not run. Go to the practice folder from [the last chapter](/guides/terminal-and-network-basics/the-shell-is-a-place/) and watch the `x` appear:

```bash
ls -l run.sh
chmod +x run.sh
ls -l run.sh
```

```text
-rw-r--r-- 1 root root 18 Dec 24 01:27 run.sh
-rwxr-xr-x 1 root root 18 Dec 24 01:27 run.sh
```

`chmod +x` added the execute bit. Half of Linux privilege escalation, in stage 04, is noticing a file whose permissions are more generous than they should be — so reading `rwx` fluently is not optional.

:::question
A file shows `-rw-r--r--` and you run `chmod +x` on it. What are the new nine permission characters, and why did a fresh script need this?
--choices
- [x] `rwxr-xr-x` — execute was added for owner, group and other, so the script can run
- [ ] `rwxrw-rw-` — execute replaced read for everyone, so the script can run
- [ ] `rw-r--r-x` — execute was added only for everyone else
- [ ] `-rwxr--r--` — the leading type character changed to allow running
--hint
`+x` adds the execute right, and a script with no `x` will not run.
--answer
`rwxr-xr-x`. Execute (`x`) was added to owner, group and other, so the script can now run. The leading `-` is the type and never changes with `chmod`.
:::

## Pipes, grep and find {#pipes-grep-and-find-the-actual-power}

A **pipe** (`|`) sends the output of one command straight into the next. `grep` filters lines that match a pattern; `find` locates files by name. Together they are how you answer questions about a system instead of scrolling.

::do

```bash
ls | grep log
grep -n admin logs/access.log
find . -name '*.log'
```

```text
logs
3:GET /admin
./logs/access.log
```

`ls | grep log` keeps only the listing lines containing "log". `grep -n` found "admin" on line 3. `find . -name '*.log'` walked every folder below here for files ending in `.log`. And because output pipes onward, you can count instead of read:

```bash
grep POST logs/access.log | wc -l
```

`wc -l` counts lines, so this answers "how many POST requests" without you reading one. That pattern — filter, then count — is most of log analysis.

:::question
You want the number of `POST` lines in `logs/access.log` without reading the file. Which command does it?
--choices
- [x] `grep POST logs/access.log | wc -l`
- [ ] `wc -l logs/access.log | grep POST`
- [ ] `grep -c logs/access.log POST`
- [ ] `find POST logs/access.log | wc -l`
--hint
`grep` picks the lines, `wc -l` counts lines, and `|` joins them.
--answer
`grep POST logs/access.log | wc -l`. `grep` keeps the POST lines and the pipe sends them to `wc -l`, which counts them. Putting `wc` first just counts every line, and `find` searches for file names, not text.
:::

## The network in four ideas

Everything you will scan, intercept or attack reduces to four things.

### An IP is an address

Every machine on a network has one. `ip` shows yours:

```bash
ip -o -4 addr show
```

```text
1: lo    inet 127.0.0.1/8   scope host    lo
4: eth0  inet 192.0.2.2/24  scope global  eth0
```

Your interface names and numbers will differ, but one line is always there: `lo` is loopback — `127.0.0.1` is always **this machine talking to itself**, which is why a service meant only for your own machine binds there. The other line (`eth0` here) is your real network interface, and `192.0.2.2` is this machine's place on its network. The `/24` says which part of the address is the network and which part is the host.

### A port is a door

An IP gets you to a machine; a **port** gets you to one **service** on it. A web server listens on a port and waits. Start a tiny one — Python has a web server built in, so you need nothing extra — bound to loopback so it stays on your machine:

```bash
python3 -m http.server --bind 127.0.0.1 8000
```

In another terminal, look at what is now listening:

```bash
ss -tlnp
```

```text
State   Recv-Q  Send-Q   Local Address:Port   Peer Address:Port   Process
LISTEN  0       5        127.0.0.1:8000       0.0.0.0:*           users:(("python3",pid=481,fd=3))
```

`-t` TCP, `-l` listening, `-n` numbers not names, `-p` the process. This says: a `python3` process is **listening** on `127.0.0.1:8000` — the `pid` in that last column is this run's process id and will be different for you. That listening socket is exactly what a port scan looks for — an open door. A request to it answers:

```bash
curl -s -o /dev/null -w 'HTTP %{http_code} from %{remote_ip}:%{remote_port}\n' http://127.0.0.1:8000/
```

```text
HTTP 200 from 127.0.0.1:8000
```

`Ctrl+C` in the server's terminal stops it when you are done.

### A name becomes an IP: DNS

You type `github.com`, not a number, because **DNS** is the network's phone book — it turns a name into an IP. `dig` asks it directly:

```bash
dig +short github.com
```

```text
140.82.114.3
```

Your answer may differ, because large sites have many addresses. The full form shows the record type:

```text
github.com.   30   IN   A   140.82.114.3
```

`A` is an address record, and `30` is how many seconds it may be cached. Enumeration leans on DNS constantly — subdomains, mail servers, and in Active Directory the domain controllers themselves are all found by asking it the right question.

### The handshake connects them

Put the three together — a name resolves to an IP, you open a connection to a port on it — and underneath sits the three-packet TCP handshake, which you will watch for yourself in [See your own traffic](/guides/set-up-your-first-lab/see-your-own-traffic/): `SYN`, `SYN-ACK`, `ACK`, before a single byte of data moves. Every connection you ever scan or intercept starts with those three packets.

:::question
Before any data moves, a new TCP connection starts with three packets. Which order is right?
--choices
- [x] SYN, then SYN-ACK, then ACK
- [ ] ACK, then SYN, then SYN-ACK
- [ ] SYN, then ACK, then FIN
- [ ] SYN-ACK, then SYN, then ACK
--hint
You send one, the server answers with one, and you confirm with one.
--answer
SYN, then SYN-ACK, then ACK. Only after those three does the first byte of data move, and every connection you scan later starts this way. `FIN` closes a connection, it does not open one.
:::

## Terminal exercises {#exercises}

1. **Filter, then count.** Point `grep ... | wc -l` at any log file and answer a question about it — how many lines mention `error`, say — without reading the file.
2. **Resolve a name yourself.** Run `dig +short` against a domain you use, and say out loud which number is the IP and which part of `ip addr` output it resembles.
3. **Find the door.** Start the web server from [The network in four ideas](/guides/terminal-and-network-basics/the-network-in-four-ideas/) again, then use `ss -tlnp` to find which port it listens on and which process owns it — the same two facts a scan reports about a real target.

## What this guide does not cover

- **Shell scripting** — variables, loops and writing your own tools. The [Linux cheatsheet](/cheatsheets/linux-100-beginners-cheatsheet.pdf) is the fuller reference.
- **Subnet maths and routing** — how `/24` is calculated and how packets choose a path. You can work the whole path without it at first.
- **Reading a capture properly** — here you only met the handshake; decoding a scan from packets is the [recon stage](/guides/recon-with-nmap/).

## What to do next

1. Keep the [Linux cheatsheet](/cheatsheets/linux-100-beginners-cheatsheet.pdf) open until these commands are muscle memory.
2. Unfamiliar terms are in the [glossary](/glossary/).
3. With Foundations behind you, the next stage is [recon with Nmap](/guides/recon-with-nmap/).
