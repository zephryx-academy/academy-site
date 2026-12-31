---
title: 'Active Directory attack paths: from one low-priv account to understanding Domain Admin'
seoTitle: 'Active Directory attack paths explained'
date: '2026-12-14'
stage: '03'
order: 1
level: 'Intermediate'
cheatsheet: 'windows-active-directory-enumeration'
summary: 'A concept-first walkthrough of how a Windows domain is actually attacked: Kerberos abuse, LDAP enumeration, BloodHound, credential dumping and lateral movement, with every step tied to why it works and what to read before you run anything.'
---

Almost nothing in this guide is "exotic hacking." Active Directory attacks mostly work because a domain controller answers honest questions honestly, and because Kerberos's own design means a service ticket is encrypted with the service account's password hash, so anyone can request one and take it home to crack offline. The skill is knowing which honest question to ask, in what order, and why the answer matters.

This guide is the narrative version of the [AD enumeration cheatsheet](/cheatsheets/windows-active-directory-enumeration.pdf), which already breaks down every flag on every command. Read this first for the "why," then keep the cheatsheet open as your reference while you practice.

:::warning Scope, and what this guide is not
Every command in this guide needs a signed scope of engagement and a domain you are authorised to test. Credential dumping, DCSync and ticket forgery are exactly the actions that turn a legitimate test into a real incident if you are not explicitly authorised.

This guide also does not include a runnable lab. Standing up a real Windows domain needs a Windows Server license and more compute than a quick exercise, so the honest move is to point you at the environment the industry already uses for this rather than fake one. The sample output here is illustrative, taken from the cheatsheet's own walkthroughs, not captured from a live run — practice against a real domain before you trust it.

For the defender's side at the depth a SOC analyst needs — Sigma rules, the full log pipeline, false-positive tuning — see [writeups.zephryx.in](https://writeups.zephryx.in/). This guide only names the Event ID each technique touches, as a pointer, not a substitute for that depth.
:::

## Build a lab first {#build-a-lab-before-you-run-anything-live}

The free, purpose-built option for the offensive side:

- **[GOAD](https://github.com/Orange-Cyberdefense/GOAD)** (Game of Active Directory) spins up a small multi-domain forest with deliberately planted misconfigurations: Kerberoasting, ACL abuse, trust abuse, the works. It is the closest thing to a real engagement you can run at home. It is also heavy — its own install guide asks for roughly 24 GB of RAM for the full lab, or around 20 GB for the cut-down `GOAD-Light` — so check the project's current sizing before you commit a weekend to it.

If a full domain isn't realistic on your hardware, you don't need one to study the **defensive** side. Pre-captured attack telemetry is published free — [OTRF Security-Datasets](https://github.com/OTRF/Security-Datasets), [EVTX-ATTACK-SAMPLES](https://github.com/sbousseaden/EVTX-ATTACK-SAMPLES) and [Splunk's attack_data](https://github.com/splunk/attack_data) — so you can read the exact events a technique leaves behind without standing up the attack yourself. For how those raw events become tuned Sigma rules, see [writeups.zephryx.in](https://writeups.zephryx.in/).

GOAD needs a hypervisor and real Windows licenses (trial ISOs work) and real disk and RAM. Read the project's own setup instructions; they change faster than a guide like this one should try to track.

:::question
You do not have the ~24 GB of RAM GOAD wants. Can you still study the defensive side of these attacks, and how?
--choices
- [x] Yes — free pre-captured attack telemetry lets you read the exact events without running the attack
- [ ] No — without GOAD running there are no events to study
- [ ] Yes, by running GOAD on 8 GB and ignoring the crashes
- [ ] Yes, but only on a paid cloud GPU instance
--hint
Someone has already captured the telemetry.
--answer
Yes. Free pre-captured attack telemetry (OTRF Security-Datasets, EVTX-ATTACK-SAMPLES, Splunk attack_data) lets you read the exact events a technique leaves without running the attack.
:::

## What you are attacking {#part-1-what-you-re-actually-attacking}

A **domain** is a group of users and computers managed together under one set of rules. The **domain controller (DC)** holds the database and answers every "is this password correct" and "what can this user do" question — compromise the DC, compromise the domain. A **forest** is one or more domains that trust each other; most targets you will see have one domain in one forest.

Two more terms matter for everything that follows. An **SPN** (Service Principal Name) labels which service an account runs, and it's the hook Kerberoasting uses. **LDAP** is the protocol almost every enumeration tool is really just dressing up — "list all users," "what group is Bob in" — because answering those questions honestly is the domain controller's job, not a bug.

### Kerberos, the one thing worth actually understanding

Kerberos replaces "send your password every time" with tickets. Log in once, and you get a **TGT** (Ticket Granting Ticket): proof that says "yes, this is Alice, she typed the right password." Want to use a service — a file share, a SQL server — you show the TGT and get back a **TGS**, a ticket for that one service, **encrypted with that service account's own password hash.**

That last detail is where half this guide comes from. Since the TGS is encrypted with the target account's hash, any domain user can request one for any account with an SPN set, carry it home, and try to crack it offline with no further domain traffic and no lockouts. That is Kerberoasting, and it works often in practice because service accounts tend to have old passwords nobody rotates.

:::question
A service ticket (TGS) is encrypted with the service account's own password hash. Why does that one fact make Kerberoasting possible?
--choices
- [x] Any domain user can request a ticket for any SPN account and crack it offline — no more domain traffic, no lockout
- [ ] The DC sends the service account's plaintext password along with the ticket
- [ ] The ticket contains a Domain Admin's password directly
- [ ] Only the DC can decrypt it, so it must be cracked on the DC
--hint
Any domain user can request one, and the cracking happens off the wire.
--answer
Any domain user can request a ticket for any SPN account and take it home to crack offline, with no more domain traffic and no lockouts. You guess passwords one by one until one unlocks the ticket, so a service account with a weak, old password falls.
:::

## Build your toolkit {#part-2-build-your-toolkit}

| Tool | What it's for |
| --- | --- |
| `netexec` | SMB/LDAP/WinRM enumeration and spraying (successor to CrackMapExec) |
| `impacket` | Python scripts: `secretsdump`, `GetUserSPNs`, `wmiexec` |
| BloodHound | Graphs the domain, shows the shortest path to Domain Admin |
| PowerView | PowerShell-native enumeration from a Windows foothold |
| Rubeus | Windows-native Kerberos abuse toolkit |
| Mimikatz | Credential extraction from Windows memory (LSASS) |

These are the standard, public tools the whole industry uses for this. Install from each project's own repository rather than a random mirror.

## Recon without credentials {#part-3-unauthenticated-recon-before-you-have-any-credentials}

A surprising amount of a domain answers politely before you have logged in at all.

::do

Check for an SMB null session — an anonymous login that can still hand over share lists and sometimes a user list.

```bash
nxc smb 10.10.10.5 -u '' -p '' --shares
```

The empty `-u '' -p ''` is literally logging in as nobody, which some servers still allow. Before anything involving a guessed password, pull the domain's password policy.

```bash
nxc smb 10.10.10.5 -u '' -p '' --pass-pol
```

**Read the lockout threshold before you spray.** If the policy allows 5 bad attempts before a lockout, you get 4 guesses per account, ever, per reset window. Skipping this step is the one mistake that turns a quiet test into an outage and a very awkward call.

:::detection What this touches
Null-session SMB enumeration and password-policy queries generally don't show up as a failed logon (Event ID 4625) because no authentication is attempted. They show up in SMB-aware logging (session enumeration, anonymous logon events) if that's turned on, which on a hardened domain it should be. Full coverage for this is on [writeups.zephryx.in](https://writeups.zephryx.in/).
:::

:::question
Before guessing any password, the guide pulls the domain's lockout policy. What goes wrong if you skip that step?
--choices
- [x] You lock accounts out — spraying past the threshold causes an outage and a very awkward call
- [ ] The DC refuses every query until you authenticate
- [ ] Your guesses run twice as slow without the policy loaded
- [ ] Nothing — the policy only matters after you find a password
--hint
Count the bad attempts allowed before an account locks.
--answer
You lock accounts out. If the policy locks after 5 bad tries you get 4 guesses per account, so spraying blindly causes an outage and a very awkward call.
:::

## Users, groups and computers {#part-4-enumerate-users-groups-and-computers}

Once you have any valid credentials — even one low-privilege account — the domain controller will answer almost anything over LDAP.

::do

```bash
nxc smb 10.10.10.5 -u alice -p 'REDACTED' --users
```

You now have a user list. Specifically go after who is in Domain Admins and Enterprise Admins, since those are the end-goal accounts.

```bash
ldapsearch -x -H ldap://10.10.10.5 -D 'alice@corp.local' -w 'REDACTED' \
  -b 'DC=corp,DC=local' '(memberOf=CN=Domain Admins,CN=Users,DC=corp,DC=local)' sAMAccountName
```

`-x` uses simple auth, `-D`/`-w` are the bind account and password, `-b` sets the search base, and the filter in parentheses is standard LDAP syntax asking for only objects in that one group. Also flag any account marked "password never expires" or "does not require Kerberos pre-auth" while you're here — the second one is what [AS-REP roasting](/guides/active-directory-attack-paths/kerberoasting-and-as-rep-roasting/) uses.

:::question
With one low-privilege account the DC answers almost any LDAP question. Which accounts do you go after first, and why?
--choices
- [x] Members of Domain Admins and Enterprise Admins — the end-goal accounts; also flag no-pre-auth accounts
- [ ] The Guest and built-in Administrator accounts, which are always enabled
- [ ] Any account created in the last 24 hours, since it is least monitored
- [ ] Every account at once, in alphabetical order
--hint
Think about the end goal of the whole engagement.
--answer
Members of Domain Admins and Enterprise Admins, the end-goal accounts. Also flag "password never expires" and "no Kerberos pre-auth" accounts, which AS-REP roasting uses.
:::

## Map it with BloodHound {#part-5-map-the-domain-with-bloodhound}

Piecing together "user A is in group B, which has rights on computer C, which has a session from user D who's a Domain Admin" by hand stops working past a few dozen objects. BloodHound builds that graph and highlights the shortest path.

::do

```bash
bloodhound-python -u alice -p 'REDACTED' -d corp.local -ns 10.10.10.5 -c All
```

Collection needs only a valid domain account, not admin rights. Load the result into the BloodHound GUI and run the built-in "Shortest Path to Domain Admins" query first; it is usually the single most useful thing it does. Pay particular attention to edges like `GenericAll`, `WriteDacl` and `ForceChangePassword` — these mean an account you already control can directly compromise another object, no exploit required, just a permission someone granted and forgot about.

:::question
In BloodHound, why do edges like `GenericAll` and `WriteDacl` matter so much?
--choices
- [x] An account you already control can directly take over another object — no exploit, just a granted permission
- [ ] They mark accounts whose passwords are stored in clear text
- [ ] They are named Windows vulnerabilities with published exploits
- [ ] They show which computers are missing security patches
--hint
No exploit is needed, only a permission someone granted.
--answer
They mean an account you already control can directly take over another object, no exploit, just a permission someone granted and forgot. That is often the shortest path to Domain Admin.
:::

## Kerberoasting and AS-REP roasting {#part-6-kerberoasting-and-as-rep-roasting}

Straight from [how Kerberos works](/guides/active-directory-attack-paths/what-you-are-attacking/): request a service ticket for any SPN account, and it comes back encrypted with that account's hash.

::do

```bash
impacket-GetUserSPNs corp.local/alice:'REDACTED' -dc-ip 10.10.10.5 -request
```

That prints a `$krb5tgs$...` hash per SPN account. Crack it offline — the full workflow, wordlists and rules included, is in [password attacks](/guides/password-attacks/).

```bash
hashcat -m 13100 hashes.txt rockyou.txt
```

`-m 13100` is hashcat's mode for Kerberos 5 TGS-REP hashes. **AS-REP roasting** is the close cousin: some accounts have Kerberos pre-authentication disabled, which means you can request a TGT for them with zero credentials, and part of what comes back is encrypted with that account's hash too.

```bash
impacket-GetNPUsers corp.local/ -dc-ip 10.10.10.5 -usersfile users.txt -no-pass -format hashcat
```

No username before the slash: this attack needs no valid credentials at all, only the user list from [Users, groups and computers](/guides/active-directory-attack-paths/users-groups-and-computers/).

:::detection What this touches
Kerberoasting shows up as Event ID 4769 (a Kerberos service ticket was requested), especially a burst of RC4 (etype `0x17`) requests, since RC4-encrypted tickets are the ones that crack fastest offline. One 4769 is normal service-account traffic, so the signal is the burst from a single account, not any one event — which is exactly the tuning work covered on [writeups.zephryx.in](https://writeups.zephryx.in/), not a bare Event ID match. AS-REP roasting is a cleaner signal: Event ID 4768 (a TGT was requested) with `PreAuthType` 0 — an account whose Kerberos pre-authentication is disabled, which has almost no legitimate reason to exist in a modern domain. Don't look for "a 4768 with no preceding 4771": 4771 is logged on a pre-authentication **failure**, so a normal, correct logon produces no 4771 either, and its absence proves nothing.
:::

:::question
Both Kerberoasting and AS-REP roasting end in offline cracking. What is the big difference in what you need to **start** each one?
--choices
- [x] Kerberoasting needs any valid domain account; AS-REP roasting needs no credentials at all
- [ ] Kerberoasting needs Domain Admin; AS-REP roasting needs a low-priv account
- [ ] Both need Domain Admin rights to request the ticket
- [ ] Kerberoasting needs no credentials; AS-REP roasting needs a valid account
--hint
One needs a valid account; the other needs none.
--answer
Kerberoasting needs any valid domain account to request the service ticket. AS-REP roasting needs no credentials at all: it targets accounts with Kerberos pre-auth disabled.
:::

## Password spraying {#part-7-password-spraying}

Instead of many guesses against one account, try one likely password against every account, then wait out the lockout window and move to the next password.

::do

```bash
nxc smb 10.10.10.5 -u users.txt -p 'REDACTED' --continue-on-success
```

Check the lockout policy first, every time. [Recon without credentials](/guides/active-directory-attack-paths/recon-without-credentials/) shows how. `--continue-on-success` keeps the run going after a hit, because you want every account the password works on, not just the first.

:::question
Password spraying flips the usual guessing around. What does it try, and why does that dodge account lockout?
--choices
- [x] One likely password against every account, waiting out the lockout window — each account sees only one bad try
- [ ] Every password against one account, fast enough to finish before lockout
- [ ] Only passwords from a leaked database, which never trigger lockout
- [ ] Random passwords, so no single account is targeted twice
--hint
Many accounts, one password at a time.
--answer
One likely password against every account, then wait out the lockout window before the next password. Each account sees only one bad try, so no single account locks.
:::

## From one box to local admin {#part-8-from-one-box-to-local-admin}

Landing a foothold on a single Windows box — a phish, a vulnerable service, valid creds over RDP or WinRM — raises one question: can this become local admin? Run an automated enumeration script first (`winPEAS` is the common choice), and specifically look for unquoted service paths, weak service permissions, `AlwaysInstallElevated`, and scheduled tasks running as SYSTEM that you can write to. Also check scripts, configs and PowerShell history for saved credentials; it is embarrassingly common. Each of these, worked by hand to SYSTEM with the trail it leaves, is a chapter in [Windows privilege escalation](/guides/windows-privilege-escalation/).

:::question
You land a foothold on one Windows box. The guide runs an enumeration script but says to check a few things by name. Which of these is a local-privesc weakness it points at?
--choices
- [x] Unquoted service paths and weak service permissions
- [ ] An expired TLS certificate and an open port 445
- [ ] A missing antivirus and a weak Wi-Fi password
- [ ] A disabled firewall and an old BIOS version
--hint
Think service configuration and forgotten secrets.
--answer
Any two of: unquoted service paths, weak service permissions, `AlwaysInstallElevated`, writable SYSTEM scheduled tasks, and saved credentials in scripts, configs or PowerShell history. The other options are generic hygiene issues, not the SYSTEM-level paths this guide points at.
:::

## Credentials and lateral movement {#part-9-credential-dumping-and-lateral-movement}

At local admin or SYSTEM, Windows keeps recently used credentials in memory in a process called **LSASS** — that's how single sign-on avoids re-prompting you all day. Dumping that memory recovers them.

::do

```
mimikatz # privilege::debug
mimikatz # sekurlsa::logonpasswords
```

This returns plaintext where Windows still keeps it, and NTLM hashes always. An NTLM hash is the one-way scrambled form of a password Windows checks logins against, and critically, many services accept the hash itself as proof of identity with no need for the real password. That's **pass-the-hash**, and it is why dumping hashes is often as useful as dumping plaintext.

Remotely, with admin creds you already have, `secretsdump` gets the same material with no agent:

```bash
impacket-secretsdump corp.local/administrator:'REDACTED'@10.10.10.5
```

And with a hash for an admin account elsewhere on the network, get a shell without ever knowing the plaintext password:

```bash
impacket-wmiexec corp.local/administrator@10.10.10.20 -hashes :a1b2c3d4e5f6...
```

```bash
evil-winrm -i 10.10.10.20 -u administrator -H a1b2c3d4e5f6...
```

:::detection What this touches
Pass-the-hash and remote execution via WMI or WinRM leave their own logon-type signatures (notably Logon Type 9/3 patterns and specific process lineage for `wmiprvse.exe`), and DCSync shows up as Event ID 4662 against the replication-rights GUIDs. None of this is simple to detect reliably without the right audit policy turned on first, which is exactly the kind of tuning work covered in depth on [writeups.zephryx.in](https://writeups.zephryx.in/).
:::

:::question
You dump an NTLM hash but never learn the plaintext password. How can that hash still get you a shell on another box?
--choices
- [x] Pass-the-hash — many services accept the NTLM hash itself as proof, so you log in with the hash
- [ ] Reverse the hash with a built-in Windows tool to recover the password
- [ ] The hash only works on the box you dumped it from, so you cannot
- [ ] Email the hash to the DC, which returns the plaintext
--hint
Many Windows services accept the hash itself as proof.
--answer
Pass-the-hash. Many services accept the NTLM hash as proof of identity, so tools like `wmiexec` or `evil-winrm` log in with the hash and no plaintext is needed.
:::

## Domain dominance {#part-10-domain-dominance}

The endgame techniques, and they need a Domain Admin-equivalent credential first; they are not a shortcut past the earlier chapters. **DCSync** abuses legitimate domain-controller replication rights to ask a real DC to hand over any account's password hash, including `krbtgt`, the account whose hash signs every Kerberos ticket in the domain.

```bash
impacket-secretsdump corp.local/administrator:'REDACTED'@10.10.10.5 -just-dc-user krbtgt
```

Once you have the `krbtgt` hash, a **Golden Ticket** lets you forge a TGT for any user, in any group, valid for years. It's worth knowing this exists and why it's the worst-case outcome of a domain compromise; it is not something to practice casually, because a forged ticket that outlives your engagement is a liability for the client long after you've left.

:::question
A Golden Ticket is forged with the `krbtgt` hash. Why is it the worst-case outcome, and why is it still a liability after your engagement ends?
--choices
- [x] The `krbtgt` hash signs every ticket, so a forged TGT works for any user for years — until `krbtgt` is reset twice
- [ ] It deletes the domain's logs, so the attack can never be found
- [ ] It only works for a few minutes, so it must be used immediately
- [ ] It is stopped the moment the attacker logs off, leaving no trace
--hint
Think about what the krbtgt hash signs, and how a forged ticket is stopped.
--answer
The krbtgt hash signs every Kerberos ticket, so a Golden Ticket forges a TGT for any user, in any group, valid for years. It keeps working until krbtgt is reset twice, so one that outlives the test is a real liability for the client.
:::

## Ports you will use {#quick-reference-ports-you-ll-actually-use}

| Port | Service | Why you care |
| --- | --- | --- |
| 53 | DNS | AD runs on DNS; SRV records reveal DC locations |
| 88 | Kerberos | Every ticket request and roasting attack goes over this |
| 389 / 636 | LDAP / LDAPS | Listing users, groups and computers goes over this |
| 445 | SMB | Shares, null sessions, PsExec-style execution |
| 5985 / 5986 | WinRM | `evil-winrm` and PowerShell remoting |

## What to do next

1. Stand up [GOAD](https://github.com/Orange-Cyberdefense/GOAD) and run the recon, enumeration, BloodHound and roasting chapters against it yourself; this guide's examples are illustrative, so your own lab's captured output is the real thing. No hardware for a domain? Read the free capture sets linked in [Build a lab first](/guides/active-directory-attack-paths/build-a-lab-first/) instead — the events are real even if the lab isn't yours.
2. Keep the [cheatsheet](/cheatsheets/windows-active-directory-enumeration.pdf) open — it has the full flag-by-flag breakdown and a glossary.
3. For the detection depth this guide only points at, read [writeups.zephryx.in](https://writeups.zephryx.in/).
4. Unfamiliar terms are in the [glossary](/glossary/).
5. The next stage, privilege escalation, opens by turning a foothold into a shell you can work in: [shells and your first foothold](/guides/shells-and-your-first-foothold/).
