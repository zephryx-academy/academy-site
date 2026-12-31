---
title: 'Set up a lab you can safely break: your first offensive-security environment'
seoTitle: 'Set up your first hacking lab'
date: '2026-12-23'
stage: '00'
order: 1
level: 'Beginner'
cheatsheet: 'linux-100-beginners-cheatsheet'
summary: 'Build a throwaway Linux VM, snapshot it, run a deliberately vulnerable app on loopback, then watch your own traffic with the access log and tcpdump — so every later stage has somewhere to practice that you fully own.'
---

Nothing in this path is worth running until you have somewhere you are allowed to run it. A lab is that place: a machine you own, isolated from everything else, that you can wreck and roll back in seconds. Get this right once and every later stage — recon, web, Active Directory — has a home. This guide is the practical companion to the [Linux cheatsheet](/cheatsheets/linux-100-beginners-cheatsheet.pdf); keep that open while the terminal is still unfamiliar.

:::warning Scope, and the one rule that never bends
Only ever attack systems you own or have **written** permission to test. A lab you built yourself is that permission. The public internet is not your lab, and "I was just learning" is not a defence. Everything in this guide stays on your own machine, bound to the loopback address `127.0.0.1`, which never leaves it.
:::

:::lab What you need
- A 64-bit computer with roughly 8 GB of RAM free — enough for one Linux VM.
- A hypervisor: VirtualBox is free and runs on Windows, macOS and Linux.
- A Linux ISO. A security distribution like Kali or Parrot comes with the tools preloaded; plain Ubuntu works too while you learn.
- Python 3 inside the VM. It is already installed on all three of those.
:::

## What you are building {#what-you-re-actually-building}

Two pieces, nothing more to start:

- A **virtual machine** — a whole computer running as a program inside yours, so a mistake stays sandboxed and a snapshot undoes it.
- A **target** running inside it — here, a small deliberately vulnerable app, so you have something to point tools at that you are completely free to break.

You do not need a second physical computer, a cloud account, or a powerful machine.

:::question
Why run the target inside a virtual machine instead of straight on your own computer?
--choices
- [x] A VM is sandboxed and a snapshot rolls it back, so a mistake never touches your real computer
- [ ] A VM runs exploits faster than the host operating system does
- [ ] Security tools only work inside a virtual machine
- [ ] The vulnerable app refuses to start outside a VM
--hint
Think about what happens when an exploit wrecks the box.
--answer
A VM is sandboxed, so a mistake stays inside it, and a snapshot rolls it back in seconds. Your real computer is never touched. Speed and tool support are not the reason.
:::

## Build the virtual machine

A **hypervisor** runs virtual machines. Install VirtualBox, then create a VM and install your Linux ISO into it. When the VM asks about networking, understand the choice rather than clicking past it:

| Mode | What it means | Use it when |
| --- | --- | --- |
| NAT | The VM shares your host's connection, invisible from outside | Default, safest while learning |
| Host-only | The VM talks only to your host, never the internet | Isolating a target you don't trust |
| Bridged | The VM joins your real network as its own device | Rarely, and not yet |

Start on **NAT**. It is the hardest to make a mistake with.

:::question
The VM asks about networking and you are just starting out. Which mode is safest, and what does it do?
--choices
- [x] NAT — the VM shares your host's connection and is invisible from outside
- [ ] Bridged — the VM joins your real network as its own device
- [ ] Host-only — the VM is reachable from any machine on your network
- [ ] They are all equally safe, so it makes no difference
--hint
It is the one that is hardest to make a mistake with.
--answer
NAT. The VM shares your host's connection and is invisible from outside, so a target you run cannot be reached from the network. Bridged would expose it on your real network — the opposite of what you want.
:::

## Snapshot before you touch it {#snapshot-before-you-touch-anything}

This is the habit that makes a lab fearless. A **snapshot** freezes the whole VM's state so you can return to it exactly, however badly a later step goes. Take one now, with the VM clean and named so you know what it is. When an exploit corrupts the box or an install breaks it, you roll back to this instead of rebuilding from scratch.

:::question
You take a snapshot of the clean VM, and a later exploit corrupts the box. What do you do instead of rebuilding, and why take the snapshot **before** touching anything?
--choices
- [x] Roll back to the clean snapshot — a known-good state that restores in seconds
- [ ] Rebuild the VM from the ISO and reinstall everything
- [ ] Snapshot the corrupted box so you can study the damage
- [ ] Reinstall the operating system from inside the VM
--hint
A snapshot freezes the whole state so you can return to it exactly.
--answer
Roll back to the snapshot. Taken while the box is clean, it is a known-good state to return to, so a broken box costs seconds, not a rebuild. Taking it before you touch anything is what keeps it known-good.
:::

## Run your first target

This site ships a small, deliberately vulnerable app for the web-testing stage. It is one Python file, standard library only, and it binds to `127.0.0.1` with no flag to change that.

::do

[Download it](/labs/vulnlab.py), and **read it before you run it** — never run code you have not read, and it is short enough to read in a few minutes.

```bash
curl -O https://academy.zephryx.in/labs/vulnlab.py
python3 vulnlab.py
```

It prints exactly this and starts serving:

```text
VulnLab on http://127.0.0.1:8000 (loopback only). Ctrl+C to stop.
Accounts: alice/alice123, bob/bob123. Logs: ./access.log ./app.log
```

Leave it running in one terminal. Because it listens on loopback only, nothing outside your VM can reach it — which is exactly what you want in a first target.

:::question
The lab app binds to `127.0.0.1`. Can anything outside your VM reach it, and why does that matter for a first target?
--choices
- [x] No — `127.0.0.1` is loopback, so only the VM itself can reach the app
- [ ] Yes — any machine on the same network can reach it
- [ ] Yes, but only while the firewall is turned off
- [ ] Only the host computer can reach it, not the VM
--hint
`127.0.0.1` is the machine talking to itself.
--answer
No. `127.0.0.1` is loopback, so only the VM itself can reach the app. That keeps a deliberately vulnerable target off the network while you learn — and it holds whether or not a firewall is running.
:::

## See your own traffic

Half of what makes this path different is that every action also leaves a trace. You cannot read traces you have never watched, so start watching now, with two views of the same request.

::do

**The application's own view.** The app writes an `access.log` in the folder you started it from. Open a second terminal there and follow it:

```bash
tail -f access.log
```

Load `http://127.0.0.1:8000/` in a browser, and this line appears:

```text
127.0.0.1 - - [23/Dec/2026:19:26:29 +0000] "GET / HTTP/1.0" 200 215 "-" "curl/8.5.0"
```

That is Combined Log Format: who connected, when, what they asked for, the `200` status and the `215` bytes returned. Once you log in, the third field fills in with the username — that single field is how a defender ties a request to an account.

**The wire view.** Underneath that one log line is a conversation of packets. `tcpdump` prints them as they move; `-i lo` watches the loopback interface and `tcp port 8000` keeps it to the app.

```bash
sudo tcpdump -i lo -n tcp port 8000
```

Make one request to the app and you will see something like this (your ports and sequence numbers will differ every run):

```text
IP 127.0.0.1.38458 > 127.0.0.1.8000: Flags [S],  seq 3241681689, length 0
IP 127.0.0.1.8000 > 127.0.0.1.38458: Flags [S.], seq 449917625, ack 3241681690, length 0
IP 127.0.0.1.38458 > 127.0.0.1.8000: Flags [.],  ack 1, length 0
IP 127.0.0.1.38458 > 127.0.0.1.8000: Flags [P.], seq 1:78,   ack 1,   length 77
IP 127.0.0.1.8000 > 127.0.0.1.38458: Flags [P.], seq 1:154,  ack 78,  length 153
IP 127.0.0.1.8000 > 127.0.0.1.38458: Flags [P.], seq 154:369, ack 78, length 215
IP 127.0.0.1.38458 > 127.0.0.1.8000: Flags [F.], seq 78, ack 369, length 0
```

The first three packets are the TCP handshake: `[S]` (SYN), `[S.]` (SYN-ACK), `[.]` (ACK). Then your 77-byte `[P.]` packet is the HTTP request itself, the server answers with its headers (153 bytes) and then the body — and that `215`-byte packet is the same 215 bytes the access log recorded. `[F.]` closes the connection. You are seeing the exact same request at two layers at once.

:::detection What a defender sees
That access-log line, with the username in the third field, is precisely the raw material every detection later in this path is written against. A SOC does not watch you type — it reads lines like this one. Getting used to reading your own trace now is what makes "what it leaves behind" mean something when you reach the detection stage.
:::

:::question
In the app's `access.log`, which field ties a request to an account, and when does it get filled in?
--choices
- [x] The username field, which fills in once you log in
- [ ] The IP address, which is recorded on every request
- [ ] The status code, which changes to `200` when you log in
- [ ] The user-agent, which carries your account name
--hint
It is the third field, and it stays empty until one thing happens.
--answer
The third field is the username. It fills in once you log in, and that single field is how a defender ties a request to an account. The IP and user-agent identify the client, not the account.
:::

## Lab exercises {#exercises}

1. **Count the handshake.** With `tcpdump` running, make one request and confirm you see the `[S]`, `[S.]`, `[.]` sequence before any data moves. That three-packet handshake is on every TCP connection you will ever scan or attack.
2. **Prove the snapshot works.** Take a snapshot, then deliberately break the VM — delete the app's files, or remove a package. Roll back to the snapshot and confirm the box is exactly as it was. Do this once on purpose now, so you trust it when it is not on purpose later.

## What this guide does not cover

- **Dual-boot or bare-metal Kali, cloud labs, and container labs.** They all work; a single VM is just the simplest reversible place to start.
- **Reading the packets properly.** Here you only watch them appear — decoding a scan from a capture is the [recon stage](/guides/recon-with-nmap/).
- **The shell itself.** If filesystem navigation, permissions and pipes are still a fight, work through [the terminal and network guide](/guides/terminal-and-network-basics/) and the [Linux cheatsheet](/cheatsheets/linux-100-beginners-cheatsheet.pdf) alongside this.

## What to do next

1. Snapshot the clean VM now, then snapshot again once your tools are installed — two restore points, five seconds of work.
2. Keep the [Linux cheatsheet](/cheatsheets/linux-100-beginners-cheatsheet.pdf) open while the terminal is still unfamiliar.
3. Unfamiliar terms are in the [glossary](/glossary/).
4. Next, [the terminal and the network](/guides/terminal-and-network-basics/) — the shell commands and four networking ideas every later stage quietly assumes.
