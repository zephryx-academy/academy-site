---
title: 'Recon with Nmap: find what is there, and see what you left behind'
seoTitle: 'Recon with Nmap, and what it leaves behind'
date: '2026-12-14'
stage: '01'
order: 1
level: 'Beginner'
cheatsheet: 'nmap-network-recon-quick-reference'
summary: 'A worked, lab-first walkthrough of Nmap — host discovery, port scanning, service detection, NSE and timing — where every step also shows the traffic and log trail it creates, and ends with a detection rule you can write yourself.'
---

Recon answers three questions, in this order: **what is alive**, **what is listening**, and **what is it running**. Everything later in an engagement — web testing, Active Directory, privilege escalation — starts from those answers, so a sloppy scan here costs you hours later.

This guide is the long version of the [Nmap cheatsheet](/cheatsheets/nmap-network-recon-quick-reference.pdf). The cheatsheet tells you what a flag does. This guide tells you when to reach for it, how to read the result, and what a defender sees while you do it. That last part is the point: an operator who knows what their scan looks like on the wire makes better decisions about when to be loud.

:::warning Scope first
Only scan systems you own or have written authorisation to test. Port scanning is not harmless: scans can crash fragile services, trip incident response, and in many jurisdictions unauthorised scanning is an offence. Everything in this guide is meant for your own lab.
:::

## Set up a lab you may scan {#set-up-a-lab-you-are-allowed-to-scan}

You need two machines on a network that is not your home or work LAN: an **attacker** (Kali or any Linux with Nmap) and a **target**. Use a virtual host-only or internal network so nothing leaks out.

Good targets: Metasploitable 2, a default Windows or Ubuntu server VM, or a VM you deliberately start services on. The cheatsheet uses `10.10.10.5` as the target, and so does this guide. Substitute your lab address everywhere.

::do

Install Nmap on the attacker if it is missing.

```bash
sudo apt install nmap
```

Now the part most tutorials skip. On the **target**, open a second terminal and watch the traffic arrive. Replace `eth0` with your interface and `10.10.10.4` with your attacker's address.

```bash
sudo tcpdump -ni eth0 'host 10.10.10.4'
```

Keep this running while you work through the guide. Every scan you run, you will also see from the other side.

:::question
The guide has you start `tcpdump` on the target before scanning. What is the point of watching from the target's side while you scan?
--choices
- [x] To see the traffic and log trail your scan leaves on the defender's side, not just the result
- [ ] To split the scan across both machines so it finishes faster
- [ ] To confirm the attacker machine's network card is working
- [ ] Because Nmap refuses to run unless the target is also capturing
--hint
Half the guide is about what a scan looks like to a defender.
--answer
So you see every scan from the defender's side as you run it, the traffic and log trail it leaves, not just the result on the attacker.
:::

## Host discovery {#step-1-host-discovery-what-is-alive}

Before scanning ports you need to know which addresses are worth scanning. `-sn` finds live hosts without scanning any ports.

::do

```bash
nmap -sn 10.10.10.0/24
```

On the same subnet, Nmap sends ARP requests, which are fast and hard to block. Across a router it falls back to a different probe set: an ICMP echo request, a TCP SYN to port 443, a TCP ACK to port 80, and an ICMP timestamp request. A host that answers any of them is marked up.

That is also the common failure. **A host that drops all of those probes is reported as down, even when it is up.** Windows firewalls block ICMP echo by default, so a Windows box can look dead. If you already know a host exists, skip discovery and go straight to port scanning with `-Pn`.

```bash
nmap -Pn 10.10.10.5
```

Two useful variations. `-n` skips DNS resolution, which is noticeably faster on big ranges. And you can pull a clean list of live hosts straight out of the scan.

```bash
nmap -sn -n 10.10.10.0/24 -oG - | grep Up
```

:::detection What a defender sees
On a local subnet, one source asks "who has" for every address in the range within a second or two. ARP lives below IP, so you will not see it in firewall or `conn.log` data, but a switch, an NDR sensor, or a tool like arpwatch will. Across a router, the signal is the same source touching many addresses with the same probe set. Anything that groups connection logs by source and counts distinct destinations will surface it.
:::

:::question
You scan a host you know is up, but Nmap reports it as down because a Windows firewall drops the probes. Which flag scans it anyway?
--choices
- [x] `-Pn` — skip host discovery and scan the ports regardless
- [ ] `-sn` — do a ping sweep without scanning any ports
- [ ] `-n` — skip DNS resolution so the scan runs faster
- [ ] `-A` — turn on everything so nothing is missed
--hint
You want to skip the "is it alive?" check.
--answer
`-Pn`. It skips host discovery and scans the ports regardless, which is the fix when a host drops the discovery probes but is really up. `-sn` would do the opposite — only discovery, no ports.
:::

## Port scanning {#step-2-port-scanning-what-is-listening}

The default scan type when you run as root is the **SYN scan**.

It sends a SYN. If the port is open the target answers SYN/ACK, and Nmap sends a RST instead of completing the handshake. If the port is closed the target answers RST/ACK. If a firewall silently drops the packet, nothing comes back.

Step through it once before reading the table. The last step is the one a defender cares about.

::scene syn-scan

Those three outcomes are where Nmap's port states come from.

| State | What Nmap saw | What it means |
| --- | --- | --- |
| open | SYN/ACK | Something is listening |
| closed | RST | Reachable, nothing listening |
| filtered | No reply, or an ICMP error | A firewall is in the way |
| open\|filtered | No reply (UDP and some TCP scans) | Could be open, could be dropped |

::do

```bash
sudo nmap -sS 10.10.10.5
```

Add `--reason` and Nmap tells you which packet caused each verdict. This is the fastest way to learn what the states mean, so use it while you are learning.

```bash
sudo nmap -sS --reason 10.10.10.5
```

**Do not trust the default port list.** Nmap scans the 1,000 most common TCP ports, which is why a service on port 8443 or 31337 goes unnoticed. For anything you care about, scan all 65,535.

```bash
sudo nmap -p- 10.10.10.5
```

If you do not have root, `-sT` does a full TCP connect through the operating system. It works everywhere but is slower and more visible to the target application.

**UDP is its own scan and it is slow.** `-sU` is how you find DNS (53), SNMP (161) and DHCP, but many hosts rate-limit the ICMP errors UDP scanning depends on (Linux defaults to roughly one per second), so scan a short list.

```bash
sudo nmap -sU --top-ports 20 10.10.10.5
```

:::detection What a defender sees
This is the one to verify yourself. On the target, run `tcpdump` the way you did in [the lab setup](/guides/recon-with-nmap/set-up-a-lab-you-may-scan/) and scan one open and one closed port.

For an open port the capture shows three packets: your SYN, the target's SYN/ACK, then your RST. For a closed port: your SYN, then the target's RST/ACK. No data is ever exchanged. For a port a firewall silently drops, there is no reply at all, and in a lab capture Nmap sent the SYN a second time before giving up.

With a `-sT` connect scan the picture changes. The full handshake completes, then your side closes the connection with a RST (flags `R.` in `tcpdump`) without sending a single byte. Applications can log that. In a lab capture, a Python web server logged a `ConnectionResetError` for it. Do not count on the SSH daemon, though: OpenSSH 9.6 wrote nothing at all for a `-sT` scan, even at `LogLevel VERBOSE`, so an empty `auth.log` proves nothing. A plain client that connects and closes normally did produce `Connection closed by`. Other OpenSSH versions word these lines differently, so check the one you run.

In Zeek, expect closed ports to appear as conn state `REJ`, ports that were silently dropped as `S0`, and open ports under a SYN scan as `RSTO`. Confirm against your own capture, because Zeek version and sensor placement change what you get.

The detection idea that falls out of all this is simple: **one source address touching many distinct destination ports in a short window.** A SYN scan of 100 ports from one source produces 100 distinct destination ports. A legitimate client rarely touches more than a handful.
:::

:::question
A SYN scan hits an open port. Which three packets cross the wire, and why does Nmap never finish the handshake?
--choices
- [x] Your SYN, the target's SYN/ACK, then your RST — Nmap resets instead of completing the handshake
- [ ] Your SYN, the target's RST/ACK, then your ACK
- [ ] Your SYN, the target's SYN/ACK, then your ACK to complete the handshake
- [ ] Your SYN, the target's SYN/ACK, then your FIN to close it gently
--hint
Your SYN, the target's answer, then your reset.
--answer
Your SYN, the target's SYN/ACK, then your RST. Nmap sends the RST instead of completing the handshake, so the connection never fully opens — that half-open behaviour is what makes it a SYN scan.
:::

## Service and version detection {#step-3-service-and-version-detection-what-is-running}

An open port tells you a number. `-sV` tells you what is behind it by sending probes and matching the replies against a signature database.

::do

```bash
sudo nmap -sV 10.10.10.5
```

Version matters because version maps to known vulnerabilities. But treat the output as a claim, not a fact: banners can be edited, and some services run on unexpected ports. When Nmap cannot identify something, connect by hand and read what it says.

```bash
nc -nv 10.10.10.5 21
```

Two knobs control how hard `-sV` tries. `--version-intensity` takes 0 to 9, higher is slower and more thorough, and `--version-light` is shorthand for a lower setting. For OS fingerprinting, `-O` compares the target's TCP/IP behaviour against a database, and needs root.

```bash
sudo nmap -sV -O 10.10.10.5
```

**`-A` is not a smarter default.** It switches on OS detection, version detection, default scripts and traceroute together. It is useful in a lab where you want everything. On a real engagement it is the loudest reasonable thing you can type, so choose the pieces you need.

:::detection What a defender sees
Service detection is where Nmap stops looking like a port scan and starts looking like a client with odd habits. Against a web server, a lab capture of `nmap -sV` left these requests in the access log: `GET /` over HTTP/1.0, `POST /sdk`, `GET /evox/about`, and a `GET /nmaplowercheck` followed by a long number. None of those are paths a browser asks for, and the `nmaplowercheck` one is a known probe Nmap uses to test how a server handles a nonexistent page.

OS detection sends a burst of unusual TCP packets (odd option combinations, flag combinations) at one open and one closed port. You will see it as a short, dense spike in `tcpdump`.
:::

:::question
`-sV` reports a service as "Apache 2.4.49". Why should you treat that as a claim and not a fact?
--choices
- [x] It is a best guess from banners and probes, and a banner can be edited or faked
- [ ] Nmap only ever guesses the vendor, never the version number
- [ ] `-sV` reads the version from the target's DNS record, which is often stale
- [ ] The version is always right, but the port it reports is always wrong
--hint
Think about where the version string comes from.
--answer
It is a best guess from banners and probes, and banners can be edited or a service can run on an odd port. Confirm it by hand before trusting it.
:::

## NSE scripts {#step-4-nse-scripts-ask-the-service-questions}

The Nmap Scripting Engine runs small Lua scripts against what the scan found. `-sC` runs the `default` category, a curated set that is useful and mostly safe.

::do

```bash
sudo nmap -sC -sV 10.10.10.5
```

You can run individual scripts when you know what you are after.

```bash
nmap --script=http-enum -p80 10.10.10.5
```

```bash
nmap --script=smb-enum-shares -p445 10.10.10.5
```

```bash
nmap --script=ssl-enum-ciphers -p443 10.10.10.5
```

Before running a script you have not used, read what it does.

```bash
nmap --script-help=http-enum
```

**Know your categories.** `safe` scripts are designed not to disturb a target. `vuln` scripts check for known vulnerabilities, and scripts in the `intrusive` category can crash a service or fill logs. Read the script help before pointing anything at a production system.

:::detection What a defender sees
HTTP scripts send their own User-Agent. Capturing the request from `http-title` in a lab shows this header exactly.

`User-Agent: Mozilla/5.0 (compatible; Nmap Scripting Engine; https://nmap.org/book/nse.html)`

One catch if you reproduce this: Nmap only runs the `http-*` scripts against ports it believes are web ports. In a lab, `http-title` did nothing against a Python web server on port 9191 until `-sV` identified the service, and then it ran. Add `-sV` when the web server is on an unusual port.

That string in a web server or proxy log is a reliable, low-false-positive signal. It is also trivial to change with a script argument, so its absence proves nothing. Treat it as a gift when it is there and never as a guarantee.

You write a Sigma rule for it in [the last chapter](/guides/recon-with-nmap/write-the-detection/).
:::

:::question
You find an NSE script you have not used before. What should you do before running it, and why does its category matter?
--choices
- [x] Read what it does with `--script-help` — an `intrusive` script can crash a service or flood logs
- [ ] Run it with `-T0` first, which makes any script safe
- [ ] Nothing — every NSE script is designed to be safe on any target
- [ ] Run it only with `-Pn`, which stops a script from writing to logs
--hint
Scripts in one category can crash a service or fill logs.
--answer
Read what it does with `--script-help`. `intrusive` scripts can crash a service or flood logs, so the category tells you how safe it is to run. Timing and `-Pn` change nothing about what a script does to the service.
:::

## Timing {#step-5-timing-how-fast-you-go}

Timing templates run from `-T0` (paranoid) to `-T5` (insane). `-T4` is the usual choice on a fast, reliable lab network.

::do

```bash
sudo nmap -T4 -p- 10.10.10.5
```

For large ranges you can set a packet floor with `--min-rate`, which is what makes a full 65,535-port sweep take seconds instead of minutes.

```bash
sudo nmap -p- --min-rate 1000 -T4 10.10.10.5
```

The trade-off is accuracy. Push the rate too high on a lossy link and a slow response gets read as "closed" or "filtered" when the port was open. If a fast scan and a slow scan disagree, trust the slow one.

:::detection What a defender sees
Speed is itself the signal. Thousands of packets per second from one source is easy to threshold on. Slowing down (`-T2` or lower) will slip under a naive rule such as "more than 100 ports in 60 seconds", which is exactly why mature detections also look over long windows, often hours, and count distinct ports per source. If you are the one defending, write your rule for the slow scanner, not the fast one.
:::

:::question
A slow scan (`-T2` or lower) slips past a rule that says "more than 100 ports in 60 seconds". So how should a defender write the rule instead?
--choices
- [x] Count distinct ports per source over a long window, often hours, not a short one
- [ ] Lower the threshold to "more than 10 ports in 60 seconds"
- [ ] Alert on any source that sends a single SYN packet
- [ ] Only alert on scans that use the `-T5` timing template
--hint
Think about the time window the rule looks at.
--answer
Count distinct ports per source over a long window, often hours, not a short one. A slow scanner still touches many ports; it just spreads them out. A lower short-window threshold just creates false positives without catching the slow scan.
:::

## Save everything {#step-6-save-everything}

Every scan you run is evidence of what you did and what you found. Save all three formats at once with `-oA`.

```bash
sudo nmap -sS -sV -oA recon/full 10.10.10.5
```

That writes `full.nmap` (what you read), `full.xml` (what other tools ingest) and `full.gnmap` (what you grep). You will need the first for your report and the last for the next chapter.

:::question
`-oA recon/full` writes three files. What is each of the three formats for?
--choices
- [x] `.nmap` to read, `.xml` for other tools to ingest, `.gnmap` to grep
- [ ] `.nmap` to grep, `.xml` to read, `.gnmap` for other tools
- [ ] `.txt`, `.csv` and `.json`, one for each scan phase
- [ ] Three identical copies, as a backup in case one is corrupted
--hint
One to read, one for other tools, one to grep.
--answer
`.nmap` is what you read, `.xml` is what other tools ingest, and `.gnmap` is what you grep. One scan, all three.
:::

## A two-phase workflow {#put-it-together-a-two-phase-workflow}

Full-port scans with version detection are slow. The usual answer is to separate finding ports from understanding them.

::do

Phase one finds open ports fast.

```bash
sudo nmap -p- --min-rate 1000 -T4 -oG phase1.gnmap 10.10.10.5
```

Pull the open ports out into a comma-separated list.

```bash
ports=$(grep -oP '\d+/open' phase1.gnmap | cut -d/ -f1 | paste -sd,)
echo "$ports"
```

Phase two runs the slow, thorough scans only on those ports.

```bash
sudo nmap -sV -sC -p "$ports" -oA recon/phase2 10.10.10.5
```

Two caveats from experience. Re-run phase one if the results look thin, because a fast scan can miss ports. And do not forget UDP, which this workflow does not cover.

:::question
Why split recon into a fast phase one and a slow phase two instead of running one thorough scan?
--choices
- [x] Phase one finds open ports fast across all 65,535; phase two runs the slow scans only on those
- [ ] A single scan cannot cover both TCP and UDP, so you must run two
- [ ] Nmap can only save its output when the scan is split into two runs
- [ ] The first scan is a decoy so the target does not notice the second
--hint
Version detection on every port is slow.
--answer
Phase one finds open ports fast across all 65,535; phase two runs the slow version and script scans only on the ports that were open. Thorough, without scanning every port slowly.
:::

## Common mistakes

- **Scanning only the default 1,000 ports.** Services on high or unusual ports are the interesting ones.
- **Trusting "host seems down".** Add `-Pn` before concluding that.
- **Skipping UDP entirely.** SNMP with a default community string is a classic finding.
- **Reading `-sV` as truth.** It is a best guess from banners and probes.
- **Running `-A` everywhere.** You get noise, a long wait and a loud footprint.
- **Not saving output.** If it is not saved you cannot report it.

## Write the detection {#the-defender-s-view-write-the-detection}

Everything you ran in this stage leaves traces. Use them. Here are two exercises that take about ten minutes each.

**Exercise 1: count ports per source.** Capture a scan to a file on the target.

```bash
sudo tcpdump -ni eth0 -w scan.pcap 'host 10.10.10.4'
```

Run `sudo nmap -sS --top-ports 100 10.10.10.5` from the attacker, stop the capture, then count distinct destination ports per source.

```bash
tcpdump -nr scan.pcap 'tcp[tcpflags] & (tcp-syn|tcp-ack) == tcp-syn' | awk '{split($3,s,"."); sub(":","",$5); split($5,d,"."); print s[1]"."s[2]"."s[3]"."s[4], d[5]}' | sort -u | awk '{print $1}' | sort | uniq -c | sort -rn
```

The filter keeps only packets with SYN set and ACK clear, which is the first packet of a connection. In a lab run of a 100-port SYN scan, the output was a single line: 100 distinct ports from one source. That count, per source, per window, is the core of most port scan rules. A slow scan, or one spread over many addresses, can stay under it. Now run it against normal traffic and see how far apart the numbers are.

**Exercise 2: write a Sigma rule.** The User-Agent you saw in [NSE scripts](/guides/recon-with-nmap/nse-scripts/) is a good first rule because it is simple and precise.

```yaml
title: Nmap Scripting Engine User-Agent
id: a2ed6a1b-fc57-42fa-9c3a-1fbd2da34c26
status: experimental
description: Detects the default User-Agent sent by Nmap NSE HTTP scripts.
references:
    - https://nmap.org/book/nse.html
author: Zephryx Academy
date: 2026/12/14
tags:
    - attack.reconnaissance
    - attack.t1595.002
logsource:
    category: webserver
detection:
    selection:
        c-useragent|contains: 'Nmap Scripting Engine'
    condition: selection
falsepositives:
    - Authorised vulnerability scanning and internal asset discovery
level: medium
```

`c-useragent` is the User-Agent field name Sigma's own web and proxy mappings use, and the rule converted cleanly with `sigma-cli` and the Splunk backend. Field names still depend on how your log pipeline maps webserver logs, so check your backend's field for the User-Agent before relying on this. The rule is also only as good as your coverage. It catches the default and misses a scanner that changed it, which is exactly why you also want the port count from exercise 1.

:::question
Your Sigma rule matches the Nmap NSE User-Agent string. Why is that rule not enough on its own, and what second signal backs it up?
--choices
- [x] A scanner can change the User-Agent, so back it with the port-count signal: one source, many ports
- [ ] It is enough on its own; no second signal is needed
- [ ] It fires on every browser too, so pair it with a rule that blocks Mozilla
- [ ] It only works over HTTPS, so add a second copy of the rule for HTTP
--hint
The User-Agent is trivial to change with a script argument.
--answer
A scanner can change the User-Agent, so the rule catches only the default and misses a customised one. Back it with the port-count signal: one source touching many distinct ports in a window.
:::

## What to do next

1. Finish the lab. Scan with `-sS`, `-sT` and `-sV` while `tcpdump` runs on the target, and write down what each looked like.
2. Keep the [cheatsheet](/cheatsheets/nmap-network-recon-quick-reference.pdf) open as your reference.
3. Unknown terms are in the [glossary](/glossary/).
4. The next stage is [web application testing](/guides/manual-web-app-testing/).
