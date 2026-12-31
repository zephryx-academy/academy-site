---
title: 'Windows privilege escalation: from a service account to SYSTEM'
seoTitle: 'Windows privilege escalation'
date: '2026-12-28'
stage: '04'
order: 3
level: 'Intermediate'
cheatsheet: 'linux-windows-privilege-escalation'
summary: 'You have a shell as a Windows service account or a plain user. Find the token privilege or service mistake that makes you SYSTEM — SeImpersonate and the Potato family, unquoted service paths, weak service permissions, AlwaysInstallElevated — by checking the box by hand, and learn the trail each one leaves for a defender.'
---

You have a shell on a Windows box. It belongs to an IIS app pool, a SQL Server service account, or a plain domain user who opened the wrong attachment — an account that can do almost nothing. Privilege escalation is the step that turns that foothold into **SYSTEM**, the machine's own all-powerful account, and on Windows it is almost never a magic exploit. It is one setting an administrator got wrong: a service account left holding a dangerous privilege, a service whose path or permissions were never tightened, a policy that lets anyone install software as SYSTEM.

The skill is the same as on Linux: ask the box a fixed set of questions, in order, and recognise the answer that is out of place. A script like winPEAS asks those questions in seconds, but if you cannot read its output you cannot act on it. So you learn the questions first. This is the Windows half of stage 04 — its companion is [Linux privilege escalation](/guides/linux-privilege-escalation/), and the two share one [privilege-escalation cheatsheet](/cheatsheets/linux-windows-privilege-escalation.pdf). If you landed here without a stable shell yet, start with [shells and your first foothold](/guides/shells-and-your-first-foothold/).

:::warning Scope, and what this guide is not
Every technique here gives you full control of a machine. Do it only on a throwaway Windows VM you own, or a lab you have written permission to attack. Running these against a box you are not authorised to test is the kind of thing that ends engagements and careers.

This guide also ships no runnable lab. A real Windows VM needs a Windows licence and more compute than a quick exercise, so the honest move is to point you at the environments the industry already uses rather than fake one. The sample output here is illustrative — drawn from each tool's own documentation and from Microsoft's event reference, not captured from a live run on this site's Linux lab the way the [Linux guides](/guides/linux-privilege-escalation/) were. Confirm every command and every log claim in your own Windows lab before you trust it on an engagement.

For the defender's side at the depth a SOC analyst needs — Sigma rules, the full log pipeline, false-positive tuning — see [writeups.zephryx.in](https://writeups.zephryx.in/). This guide only names the Windows Event ID each technique touches, as a pointer, not a substitute for that depth.
:::

## Build a Windows lab first

You cannot practise this by reading. You need a Windows target you are allowed to break, and somewhere to read the events it produces.

- **Your own VM.** Microsoft publishes free, time-limited Windows evaluation images — a Windows 10 or 11 developer VM, and Windows Server evaluation ISOs — made for exactly this kind of testing. They expire after a few months, which is fine for a lab you rebuild often. Read Microsoft's current download page; the links and the eval period change faster than a guide like this should track.
- **A ready-made range.** [TryHackMe](https://tryhackme.com/) and [Hack The Box](https://www.hackthebox.com/) host Windows machines with these exact weaknesses already planted, so you can practise without building and licensing your own.
- **The defender's side, free.** You do not need to run the attack to study the trail it leaves. Pre-captured Windows attack telemetry is published free — [EVTX-ATTACK-SAMPLES](https://github.com/sbousseaden/EVTX-ATTACK-SAMPLES), [OTRF Security-Datasets](https://github.com/OTRF/Security-Datasets) and [Splunk's attack_data](https://github.com/splunk/attack_data) — so you can read the exact events a technique produces and practise writing a rule against them.

One setup note that decides whether half this guide's detection is even visible: a default Windows install does **not** log process command lines, and Sysmon is not installed at all. In your lab, turn on command-line auditing and install Sysmon with a known config first, or you will run an attack and see nothing — and wrongly conclude it is silent.

:::question
You have no spare machine to license a Windows VM. Can you still study the defensive side of these attacks, and how?
--choices
- [x] Yes — free pre-captured Windows attack telemetry lets you read the exact events without running the attack
- [ ] No — without a live Windows VM there is no way to see the events
- [ ] Yes, by running the Windows attacks inside a Linux container
- [ ] Yes, but only after buying a Windows Server licence
--hint
Someone has already captured the telemetry.
--answer
Yes. Free pre-captured Windows attack telemetry (EVTX-ATTACK-SAMPLES, OTRF Security-Datasets, Splunk attack_data) lets you read the exact events each technique leaves without running the attack or licensing a VM.
:::

## What you are escalating to

On Linux the goal is `root`, `uid=0`. On Windows the top local account is **SYSTEM** (its full name is `NT AUTHORITY\SYSTEM`): the account the operating system itself runs as. It is stronger than a normal Administrator — it is not subject to the UAC consent prompt, and it has unrestricted access to the machine. So "privilege escalation" on Windows usually means getting a process to run as SYSTEM, not merely as an Administrator.

To see why that is possible, you need one idea: the **access token**. Every process on Windows carries a token that lists who it runs as (a user SID), which groups it belongs to, which **privileges** it holds, and its **integrity level**. The kernel checks that token, not your username, for every permission decision. Escalation, then, is really one of two moves: get a process whose token already belongs to SYSTEM or an Administrator, or add a dangerous privilege's power to the token you have.

Two words from that token do most of the work in this guide. **Privileges** are named powers like `SeImpersonatePrivilege` (act on behalf of another token), `SeBackupPrivilege` (read any file, bypassing its permissions) or `SeDebugPrivilege` (open any process's memory). **Integrity level** is a simple ladder — Low, Medium, High, System — where a normal user's process runs Medium and SYSTEM runs at the top. An Administrator who has not elevated is often still Medium integrity, because UAC splits their token; that is why "I am in the Administrators group" and "I have an admin-powered process right now" are not the same thing.

:::question
SYSTEM and Administrator are both powerful. Why is landing SYSTEM often the real goal, and what is the difference between being in the Administrators group and having an admin-level process?
--choices
- [x] SYSTEM is the machine's own account, not subject to UAC; group membership only counts when a process runs the elevated High-integrity token
- [ ] They are identical — "SYSTEM" is just the newer name for Administrator
- [ ] Administrator is stronger than SYSTEM, so SYSTEM is only a fallback
- [ ] Being in the Administrators group always gives every process High integrity
--hint
Think about UAC and the token each process carries.
--answer
SYSTEM is the machine's own account — stronger than Administrator in practice and not subject to UAC. Being in the Administrators group only matters when a process actually runs with the elevated (High-integrity) token; UAC can split an admin's token so their normal processes run Medium integrity, with no admin power, until something elevates.
:::

## Get your bearings

Before hunting for a weakness, read your own token and the shape of the box. On Windows the single most valuable first command is the privilege list, because one line in it is often the whole escalation.

::do

```bash
whoami /priv
```

This prints the privileges your current token holds. You are reading it for a short list of dangerous names:

| Privilege | Why you care |
| --- | --- |
| `SeImpersonatePrivilege` | Impersonate another token — the Potato family's way to SYSTEM |
| `SeAssignPrimaryTokenPrivilege` | A sibling of the above; some Potato variants use it instead |
| `SeBackupPrivilege` | Read any file, permissions ignored — pull the SAM and SYSTEM hives |
| `SeDebugPrivilege` | Open any process — usually means you are already effectively admin |
| `SeLoadDriverPrivilege` | Load a driver — a kernel-level path up |

Service accounts — IIS app pool identities (`IIS APPPOOL\...`), `NT AUTHORITY\NETWORK SERVICE`, SQL Server accounts — very often hold `SeImpersonatePrivilege` by default. That is why a web or database foothold is such a common start. Next, learn the box itself and your group membership.

```bash
whoami /all
systeminfo
net user %username%
net localgroup administrators
```

`whoami /all` shows your SIDs, groups and integrity level. `systeminfo` gives the exact OS build and the installed hotfixes — you need both to tell which techniques and which known exploits even apply. Note the OS version now; several choices below depend on it.

:::question
On a fresh Windows foothold, which single command do you run first, and which one privilege in its output most often leads straight to SYSTEM?
--choices
- [x] `whoami /priv` — the standout is `SeImpersonatePrivilege`, the key the Potato family turns
- [ ] `systeminfo` — the standout is the OS build number
- [ ] `net user` — the standout is the account's last password change
- [ ] `whoami /all` — the standout is your integrity level
--hint
It lists the powers your token holds, not the files on disk.
--answer
`whoami /priv`. The standout is `SeImpersonatePrivilege` (or its sibling `SeAssignPrimaryTokenPrivilege`) — commonly held by service accounts, and the key the Potato family turns to become SYSTEM.
:::

## SeImpersonate and the Potato family

This is the most common escalation from a service-account foothold, so understand the shape before the command. A service account holds `SeImpersonatePrivilege`, which lets a process act on behalf of a token it has been handed. On its own that sounds harmless. The **Potato** family of tools weaponises it: they trick a process already running as SYSTEM into authenticating to a resource the attacker controls — a named pipe, an RPC or COM endpoint — capture the SYSTEM token that authentication hands over, and then, because `SeImpersonatePrivilege` permits exactly this, impersonate it. The result is a process running as SYSTEM.

::do

First confirm the privilege is there, from [Get your bearings](/guides/windows-privilege-escalation/get-your-bearings/):

```bash
whoami /priv
```

If `SeImpersonatePrivilege` is listed and `Enabled`, you have a candidate. Which tool you reach for depends on the Windows build and which services are running — this is the part that trips people up, because the family has been a running battle with Microsoft's mitigations:

- **PrintSpoofer** abuses the Print Spooler service. It is the common choice on Windows 10 and Server 2016 to 2019 where the Spooler is running.
- **GodPotato** has the broadest coverage of the current tools, reported to work across Server 2012 through 2022 and Windows 8 through 11.
- **JuicyPotato** is the classic, but Microsoft's DCOM changes blocked it on Windows 10 1809 and Server 2019 and later; treat it as a legacy option for older targets, and know it needs a valid CLSID.

The exact support matrix shifts as Microsoft patches and the tools adapt, so check each project's own repository for current coverage rather than trusting any single blog — this guide included. A typical run points the tool at a command to launch as SYSTEM:

```bash
PrintSpoofer.exe -i -c cmd.exe
```

The `-c` names the program to run with the stolen token, and `-i` makes it interactive. Confirm the result the same way you confirm every escalation — by reading who you now are:

```bash
whoami
```

```text
nt authority\system
```

:::detection What this touches
The Potato tools are noisy if you know where to look, and quiet if you only watch the account name. They create a **named pipe** to coerce and relay the SYSTEM authentication — Sysmon Event ID 17 (Pipe Created) and 18 (Pipe Connected) — but those events are not logged unless your Sysmon config enables pipe events, and the pipe name is trivial to change, so treat a pipe-name match as a weak signal. The stronger tells are behavioural: a service account's process suddenly holding SYSTEM-level privileges shows up as Event ID **4672** (special privileges assigned to a new logon), and a service account spawning `cmd.exe` or `powershell.exe` that then runs as SYSTEM is visible in process-creation logging — Event ID **4688** with command-line auditing on, or Sysmon Event ID **1**, which also records the parent process. Matching the tool's filename (`PrintSpoofer.exe`, `GodPotato.exe`) is the weakest option of all, because a rename defeats it. Mapped to MITRE ATT&CK this is **T1134 — Access Token Manipulation**. The tuning that turns these raw events into a rule that does not drown a SOC is the work covered on [writeups.zephryx.in](https://writeups.zephryx.in/).
:::

:::question
A service account holds `SeImpersonatePrivilege`. In plain terms, what do the Potato tools do with it to reach SYSTEM?
--choices
- [x] Trick a SYSTEM process into authenticating to a resource they control, capture its token, and impersonate it
- [ ] Brute-force the SYSTEM account's password offline
- [ ] Exploit a kernel bug to overwrite the SYSTEM token in memory
- [ ] Disable UAC so the service account is treated as SYSTEM
--hint
They do not crack anything — they borrow a token that already belongs to SYSTEM.
--answer
They trick a process already running as SYSTEM into authenticating to a resource the attacker controls (a named pipe, RPC or COM endpoint), capture the SYSTEM token from that authentication, and — because `SeImpersonatePrivilege` allows it — impersonate that token, giving a process that runs as SYSTEM.
:::

## Service misconfigurations

When your token has no useful privilege, the next question is what runs as SYSTEM that you can influence. Windows services usually run as SYSTEM, so a service you can redirect or rewrite is a service that runs your code as SYSTEM. Two mistakes are common, and both are an administrator's, not a bug in Windows.

::do

**Unquoted service paths.** When a service's binary path contains a space and is not wrapped in quotes — `C:\Program Files\Some Vendor\svc.exe` — Windows, trying to be helpful, looks for `C:\Program.exe` first, then `C:\Program Files\Some.exe`, before the real target. If you can write to one of those earlier locations, you plant a binary there and the service runs it as its own account. Find candidates:

```bash
wmic service get name,pathname,startmode | findstr /i /v "c:\windows\\"
```

Read the output for any path that has a space and no surrounding quotes, with a start mode of `Auto`. Then check whether you can actually write to an earlier folder in that path — the weakness only pays off if you can.

**Weak service permissions.** Sometimes the path is fine but the service's own permissions let your user reconfigure it. The Sysinternals tool `accesschk` shows which services you can change:

```bash
accesschk.exe -uwcqv %username% *
```

If you see `SERVICE_CHANGE_CONFIG` or `SERVICE_ALL_ACCESS` on a service, you can repoint its binary and restart it to run anything as its account:

```bash
sc config <servicename> binPath= "C:\Windows\Temp\payload.exe"
sc stop <servicename>
sc start <servicename>
```

The space after `binPath=` is required — `sc` is fussy about it. Whatever you set runs as the service's account, which is usually SYSTEM. The fixes are the mirror image of the bugs: wrap every service path in quotes, and tighten the service's permissions so an ordinary user cannot change its configuration.

:::detection What this touches
Both paths end in the same visible event: a service starting something new. A newly installed service is Event ID **7045** (in the System log), and where the audit policy is on, Event ID **4697** (in the Security log). A reconfigured service that now launches `cmd.exe`, `powershell.exe` or a binary from a writable temp folder shows up as a child of `services.exe` in process-creation logging — Event ID **4688** or Sysmon Event ID **1** — and the odd parentage is the tell, not the filename. The unquoted-path variant also leaves a planted executable in an unusual location, which file-creation logging (Sysmon Event ID **11**) can catch. Mapped to ATT&CK this is **T1543.003 — Create or Modify System Process: Windows Service**. Depth and tuning live on [writeups.zephryx.in](https://writeups.zephryx.in/).
:::

:::question
Two service mistakes both end with your code running as SYSTEM. What are they, and the fix that closes each?
--choices
- [x] Unquoted service path (fix: quote the path) and weak service permissions (fix: tighten the service's DACL)
- [ ] A shared service password (fix: rotate it) and an expired certificate (fix: renew it)
- [ ] A missing antivirus (fix: install one) and an open RDP port (fix: close it)
- [ ] An unpatched kernel (fix: patch it) and a disabled firewall (fix: enable it)
--hint
One is about a space in a path; one is about who may reconfigure the service.
--answer
An unquoted service path with a space (plant a binary in an earlier folder Windows checks first; fix by quoting the path), and weak service permissions that let your user change the binary path (fix by tightening the service's DACL so ordinary users cannot reconfigure it).
:::

## AlwaysInstallElevated

This one is a policy an administrator switched on, usually to let ordinary users install approved software without a helpdesk call, without realising what it opens. When both a machine-wide and a per-user registry value are set, Windows installs **any** MSI package with SYSTEM privileges — including one you wrote.

::do

Check both values. The weakness only exists when **both** are `0x1`; either one alone does nothing.

```bash
reg query HKLM\SOFTWARE\Policies\Microsoft\Windows\Installer /v AlwaysInstallElevated
reg query HKCU\SOFTWARE\Policies\Microsoft\Windows\Installer /v AlwaysInstallElevated
```

If both return `AlwaysInstallElevated    REG_DWORD    0x1`, you craft a small MSI that runs your command (`msfvenom` builds one with `-f msi`) and install it quietly:

```bash
msiexec /quiet /qn /i evil.msi
```

The installer service, running as SYSTEM, executes your payload. The fix is to turn the policy off — set both values to `0`, or better, remove the Group Policy that set them — because there is no safe way to leave "any user may install anything as SYSTEM" switched on.

:::detection What this touches
This technique has one unusually clean signal before the attack even runs: the registry values themselves. `AlwaysInstallElevated` flipping to `1` is a rare administrative change, and a registry-modification event on those exact keys — Sysmon Event ID **13**, or Event ID **4657** where registry auditing is on — is high-signal and worth alerting on directly. At exploitation time you also see `msiexec.exe` installing a package from an unusual path, in process-creation logging (Event ID **4688** or Sysmon Event ID **1**). Mapped to ATT&CK this is **T1548 — Abuse Elevation Control Mechanism**. As ever, the tuning is on [writeups.zephryx.in](https://writeups.zephryx.in/).
:::

:::question
`AlwaysInstallElevated` is set on this box. What exactly has to be true for it to be exploitable, and what makes it unusually easy to detect?
--choices
- [x] Both the HKLM and HKCU values must be `0x1`; flipping those exact keys is a rare, high-signal change to alert on
- [ ] Only the HKLM value must be set; it can be detected only by watching for `msiexec`
- [ ] Either value alone is enough; it is undetectable without EDR
- [ ] Every user must be a local admin first; detection needs a kernel driver
--hint
Count how many registry values must be set, and think about how often an admin changes them.
--answer
Both the HKLM and the HKCU `AlwaysInstallElevated` values must be `0x1`; either alone does nothing. It is easy to detect because flipping those exact registry keys is a rare change — a registry-write event on them (Sysmon 13 or Event ID 4657) is a clean, high-signal alert on its own.
:::

## Credentials left lying around

Not every path up is a privilege or a service. Windows is full of places an administrator parks a password and forgets it, and a stored admin credential is a shortcut past all the enumeration above. This is the "check for saved secrets" step, and it is embarrassingly productive.

::do

```bash
cmdkey /list
```

`cmdkey /list` shows saved credentials; if an administrator's login is stored, you may be able to run a program as them with `runas /savecred` without ever seeing the password. A handful of other spots are worth a look every time:

- **Autologon in the registry.** `reg query "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon"` sometimes holds `DefaultUserName` and `DefaultPassword` in plain text.
- **Unattended-install files.** `Unattend.xml`, `Autounattend.xml` and `sysprep.inf`, left behind under `C:\Windows\Panther\` or the drive root, often contain a local administrator password.
- **PowerShell history.** `ConsoleHost_history.txt` under the user's `AppData` records every command typed — passwords passed on the command line included.
- **The password hives.** With `SeBackupPrivilege`, or a Volume Shadow Copy, you can read the `SAM` and `SYSTEM` registry hives and recover password hashes offline — which ties straight into the pass-the-hash material in [Active Directory attack paths](/guides/active-directory-attack-paths/credentials-and-lateral-movement/).

:::question
You have no dangerous token privilege and no weak service. Which of these is a place an administrator's password is commonly left where a low-privilege user can read it?
--choices
- [x] An unattended-install file (`Unattend.xml`), or the Winlogon autologon `DefaultPassword` registry value
- [ ] The `SeImpersonatePrivilege` entry in `whoami /priv`
- [ ] The service's DACL shown by `accesschk`
- [ ] The integrity level shown by `whoami /all`
--hint
Think saved credentials, setup leftovers and command history.
--answer
Common spots: `cmdkey`-stored credentials, the Winlogon autologon `DefaultPassword` registry value, unattended-install files (`Unattend.xml`, `Autounattend.xml`, `sysprep.inf`), PowerShell history (`ConsoleHost_history.txt`), and the SAM/SYSTEM hives read via `SeBackupPrivilege` or a shadow copy. The other options are privileges, permissions and integrity levels — not places a password is stored.
:::

## Write the detection

Step back from the individual tricks and the Windows escalations in this guide leave two recurring shapes: a token that gains power it should not have, and a SYSTEM-level process with the wrong parent. That shape, not any one tool name, is what you alert on.

From everything above, the signals that actually earn their place in a rule are these. A **service or service account whose logon is suddenly assigned sensitive privileges** — Event ID 4672 for an account that has no business holding them — is one of the cleanest escalation signals Windows gives you. A **process running as SYSTEM whose parent is a service account, a web server or a database** is the behavioural core of the Potato family and of service abuse, visible in Event ID 4688 (with command-line auditing) or Sysmon Event ID 1. A **new or reconfigured service** is Event ID 7045 and 4697. A **registry write to the `AlwaysInstallElevated` keys** is Sysmon Event ID 13 or Event ID 4657.

The tempting shortcut — matching tool filenames like `PrintSpoofer.exe`, `GodPotato.exe` or `JuicyPotato.exe` in process creation — is the weakest rule you can write, because an attacker renames the binary in one step and the string is gone. This is the same lesson as the [Nmap](/guides/recon-with-nmap/), SQL-injection and [shells](/guides/shells-and-your-first-foothold/write-the-detection/) detection chapters: match the behaviour, not the text, and pair a cheap signal with a behavioural one. A service account spawning a SYSTEM shell is hard to disguise; its filename is not.

Turn these into a working, tested rule in [detection engineering with Sigma](/guides/detection-engineering-with-sigma/).

:::question
A rule matches the process name `GodPotato.exe`. Why is that not enough on its own, and what behavioural signal backs it up?
--choices
- [x] A one-step rename defeats it; back it with a SYSTEM process whose parent is a service account (plus Event ID 4672)
- [ ] It is enough — no attacker ever renames the binary
- [ ] It fires on every PowerShell session, so pair it with a rule that blocks PowerShell
- [ ] It only works on domain controllers, so add a copy for workstations
--hint
How long does it take an attacker to rename a file?
--answer
A filename match is defeated by a one-step rename, so it catches only the careless. The behavioural backup is a process running as SYSTEM whose parent is a service account (IIS, SQL, a service), visible in Event ID 4688 or Sysmon Event ID 1, together with the 4672 that marks the token gaining SYSTEM-level privileges.
:::

## What this guide does not cover

You did the token, service and policy paths — the ones you will meet first on a Windows foothold. Post-exploitation has more, so keep the [cheatsheet](/cheatsheets/linux-windows-privilege-escalation.pdf) open and work through what is missing.

- **Kernel exploits:** a last resort, and strictly version-specific — map your `systeminfo` output against a tool like `wesng` before you reach for one, because the wrong exploit bluescreens the box.
- **UAC bypasses:** getting an Administrator's Medium-integrity process up to High integrity. That is a different problem from the non-admin-to-SYSTEM jumps here, and it is not a true privilege gain if you were already an admin.
- **DLL hijacking and writable scheduled tasks:** a program or task that loads your code because it trusts a writable path.
- **Domain escalation:** once you are SYSTEM on a domain-joined box, the game moves to the domain — Kerberos abuse, credential dumping and lateral movement live in [Active Directory attack paths](/guides/active-directory-attack-paths/).

## What to do next

1. Build a lab from [Build a Windows lab first](/guides/windows-privilege-escalation/build-a-windows-lab-first/), plant one weakness, and work it end to end — then read the events it produced, because your own captured output is the real thing, not this guide's illustrations.
2. Do the same for the [Linux half](/guides/linux-privilege-escalation/) of this stage; together they are what a real post-exploitation phase demands.
3. Look up unfamiliar terms in the [glossary](/glossary/).
4. The next stage is [detection engineering](/guides/detection-engineering-with-sigma/), where you turn the signals above into a rule you write and test from scratch.
