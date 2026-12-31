---
title: 'Password attacks: crack the hashes you dump, guess the ones you cannot'
seoTitle: 'Password cracking and guessing'
date: '2026-12-28'
stage: '04'
order: 4
level: 'Intermediate'
cheatsheet: 'linux-windows-privilege-escalation'
summary: 'You rooted the box and dumped its hashes — now turn them back into passwords. Offline cracking with John and hashcat, wordlists and rules, and online guessing with hydra when you have no hash. Every Linux crack and the brute-force trail here was captured from a real run; the Windows and Kerberos hashes are referenced from the guides that dump them.'
---

Escalation gave you root, and root let you read `/etc/shadow`; the [Windows side](/guides/windows-privilege-escalation/) gave you the `SAM` and `SYSTEM` hives. What you are holding now is not passwords — it is **hashes**, the scrambled form a system stores so it never has to keep the password itself. This guide turns those hashes back into passwords, and covers the other half too: what to do when you have a login prompt but no hash at all.

The reason this matters more than it looks is reuse. One cracked password is rarely one account. People reuse passwords across a service account, their own login, and the next box down the network, so a single crack from this box is often the key to three others. That is why dumping and cracking hashes sits right after privilege escalation in the real workflow, and why it is the bridge from one machine to the whole estate.

This is the fourth guide in stage 04, after [shells](/guides/shells-and-your-first-foothold/) and the two privilege-escalation guides. It shares their [cheatsheet](/cheatsheets/linux-windows-privilege-escalation.pdf).

:::warning Scope first
Crack only hashes you are authorised to hold — from a box you own, or an engagement you have signed for. The dumped credentials of a system you are not testing are exactly the thing that turns a lawful test into a breach. The Linux cracks and the brute-force run below were captured on an Ubuntu 24.04 lab; the Windows (NTLM) and Kerberos (Kerberoasting) hashes are referenced from the [Windows privesc](/guides/windows-privilege-escalation/) and [Active Directory](/guides/active-directory-attack-paths/) guides that dump them, not re-captured here.
:::

## Why a stolen hash is the prize

There are two ways to attack a password, and understanding the split is most of the skill. **Online** guessing throws passwords at a live service — an SSH prompt, a login form — and the service answers each one. **Offline** cracking takes a hash you have already stolen and guesses against it on your own machine, with the service nowhere in the loop.

Offline wins almost every time, and for three reasons. There is no lockout — the box you took the hash from never sees your millions of guesses, so no account locks and nobody is paged. There is no rate limit — you guess as fast as your hardware allows, not as fast as a network round-trip. And there is no log on the victim — because the target is not involved, cracking leaves nothing behind on it at all. That last point is the one a SOC analyst feels in their bones: the loudest half of this guide is online, and the half that actually works is silent.

What a hash looks like tells you what you are dealing with. A Linux `/etc/shadow` entry beginning `$6$` is **sha512crypt**, deliberately slow. A Windows account hash is **NTLM**, fast and unsalted, which is why Windows hashes fall faster than Linux ones. A `$2b$` hash is **bcrypt**, slow on purpose like sha512crypt. A `$krb5tgs$` blob is a **Kerberoasting** ticket from the [AD guide](/guides/active-directory-attack-paths/kerberoasting-and-as-rep-roasting/). The prefix is the fingerprint, and it decides your tool's mode and how long you will be waiting.

:::question
Offline cracking beats online guessing on almost every engagement. What are the three reasons, and which one matters most to a defender?
--choices
- [x] No lockout, no rate limit, and no log on the victim — the last matters most (nothing to alert on)
- [ ] It is free, legal everywhere, and needs no wordlist — the first matters most
- [ ] It works only on NTLM, is faster, and needs no tools — the second matters most
- [ ] It cracks bcrypt instantly, needs no hash, and skips salting — the third matters most
--hint
Think about what the victim machine does and does not see.
--answer
No lockout, no rate limit, and no log on the victim — because the target is never contacted. The last one matters most to a defender: offline cracking leaves no trace on the system the hash came from, so there is nothing to alert on.
:::

## Get the hashes out

Cracking starts with a file of hashes in the right shape. Where they come from is the previous two guides; this chapter is only about getting them into a form your cracker reads.

::do

On Linux the passwords live in `/etc/shadow`, but the username lives in `/etc/passwd`. John's `unshadow` stitches the two back together so the cracker knows which hash belongs to whom:

```bash
unshadow /etc/passwd /etc/shadow > hashes.txt
```

One line of the result looks like this — the account name, then the `$6$` sha512crypt hash, salt and all:

```text
alice:$6$Xa9bQ2zK$3uZLNgXj26Er8nqmmRz5aqj2dUBE7A6isDn5Czw7qSpQRS4/wS3dPUoiXNyHGq9jWhgbBUQ.iFXQhaBHOoLsO/
```

On Windows the same step is `secretsdump` from the [Windows privesc](/guides/windows-privilege-escalation/credentials-left-lying-around/) and [AD](/guides/active-directory-attack-paths/credentials-and-lateral-movement/) guides, which prints `user:rid:lmhash:nthash:::`. The field you crack is the NT hash. And a Kerberoasting run hands you a `$krb5tgs$` line directly. Whatever the source, you end with a text file of one hash per line, and the prefix tells you the mode to use next.

:::question
On Linux, why does John need `unshadow` to combine `/etc/passwd` and `/etc/shadow` before it can do anything useful?
--choices
- [x] `/etc/shadow` holds the hash and `/etc/passwd` the account name; `unshadow` merges them into the format John reads
- [ ] `/etc/shadow` is encrypted, and `unshadow` decrypts it before cracking
- [ ] `unshadow` downloads the matching wordlist for each account
- [ ] `/etc/passwd` holds the hash, and `unshadow` copies it into `/etc/shadow`
--hint
Which file holds the hash, and which holds the account name?
--answer
`/etc/shadow` holds the hash but not a friendly username mapping John wants; `/etc/passwd` holds the account details. `unshadow` merges them so each hash is tied to its account name, which is the format John reads.
:::

## Crack with a wordlist

The default attack is not brute force — it is a wordlist. Real passwords are overwhelmingly human choices, so trying a list of known and likely passwords cracks most of what you will ever crack, in a tiny fraction of the time a full brute force would take.

::do

Point John at the file. It identifies the `$6$` format on its own and runs your wordlist against it:

```bash
john --wordlist=rockyou.txt hashes.txt
```

On the lab hash above, with the password sitting in the list, it falls instantly:

```text
Summer2024!      (alice)
1g 0:00:00:00 100% 100.0g/s 500.0p/s 500.0c/s 500.0C/s password..letmein
Session completed
```

The cracked password is on the left, the account in brackets. Read a finished result back at any time — John remembers what it has cracked:

```bash
john --show hashes.txt
```

```text
alice:Summer2024!
```

`hashcat` is the other standard tool, and the one you will use on a real GPU because it is far faster on large jobs. It needs the format as a number: `-m 1800` for sha512crypt, `-m 1000` for NTLM, `-m 13100` for Kerberoasting tickets. The same wordlist run is `hashcat -m 1800 hashes.txt rockyou.txt`. The live captures here use John because it runs anywhere; reach for hashcat when the hash is fast or the list is huge.

:::detection What this touches
Nothing. This is the whole point of the chapter, written as a detection note so it lands: the box whose hash you are cracking is not involved, so there is no event, no log line, no alert — on the victim. The only places this is visible are upstream of the crack: the moment the hash was **dumped** (the `/etc/shadow` read or `secretsdump`, covered in the privesc guides' detection sections) and, for a defender, the choice of a slow hash that makes the crack take years instead of seconds. Map the dumping to MITRE ATT&CK **T1003 — OS Credential Dumping**; the cracking itself is **T1110.002 — Password Cracking**, an offline action with no victim-side telemetry. The depth is on [writeups.zephryx.in](https://writeups.zephryx.in/).
:::

:::question
You crack a dumped hash on your own laptop and it takes two days. How many alerts does that raise on the box the hash came from, and why?
--choices
- [x] Zero — the cracking runs on your machine and never contacts the victim; only the earlier dump was detectable
- [ ] One per guess, so millions — the box sees every attempt
- [ ] One, when the cracking finishes and you log back in
- [ ] A steady stream of failed-logon events for two days
--hint
Who is doing the work, and who is being contacted?
--answer
Zero. The cracking happens entirely on your machine; the victim box is never contacted, so it produces no events at all. The only detectable moment was earlier, when the hash was dumped.
:::

## Wordlists and rules

A raw wordlist only ever tries the exact words in it, and people do not use exact words — they use `welcome` as `Welcome1`, `Summer` as `Summer2024!`. **Rules** are small transformations applied to every word: capitalise the first letter, append a digit, swap `a` for `@`. One good wordlist plus a rule set covers the mutations without you listing them.

::do

Here is the gap, captured. A base wordlist holding only the word `welcome` fails against a hash of `Welcome1`:

```bash
john --wordlist=words.txt hashes.txt
```

```text
Session completed
```

Add `--rules` and the same one-word list cracks it, because the rules produce `Welcome1` from `welcome`:

```bash
john --wordlist=words.txt --rules hashes.txt
```

```text
Welcome1         (dave)
Session completed
```

That one word became 49 candidate passwords under John's default rule set — and against a real wordlist of millions, rules multiply the whole list the same way. `hashcat` does the same job with `-r` and a rule file (`best64.rule` is the common starting point), and a **mask** for structured guessing: `hashcat -a 3 hashes.txt ?u?l?l?l?l?d?d` tries an uppercase letter, four lowercase, two digits. The lesson is that a smart wordlist with rules beats raw brute force on real passwords every time, because it spends its guesses on what humans actually do.

:::question
A plain wordlist with `welcome` in it does not crack `Welcome1`. What makes `--rules` crack it, and why does that beat adding more words to the list?
--choices
- [x] Rules transform each word (capitalise, append a digit, swap characters), covering human mutations of every word at once
- [ ] `--rules` downloads a bigger wordlist that already contains `Welcome1`
- [ ] `--rules` switches John to brute force, trying every possible string
- [ ] `--rules` makes John ignore case, so `welcome` matches `Welcome1`
--hint
Think about how people modify a base word.
--answer
Rules transform each word — capitalise, append a digit, substitute characters — so `welcome` becomes `Welcome1` (and dozens more). It beats a bigger list because it covers the predictable human mutations of every word at once, instead of you trying to enumerate them by hand.
:::

## When you have no hash: online guessing

Sometimes you never got a hash — you just have a login prompt and a hunch. Then you guess against the live service, and you accept the two costs offline cracking avoids: it is slow, and it is loud. Use it when you have a likely username and a short, targeted list, not a million-word dictionary.

::do

`hydra` drives the guessing. Here it is against SSH, with a small list, and it finds the password for real:

```bash
hydra -l bob -P passwords.txt -t 4 ssh://127.0.0.1:2222
```

```text
[DATA] max 4 tasks per 1 server, overall 4 tasks, 5 login tries (l:1/p:5), ~2 tries per task
[DATA] attacking ssh://127.0.0.1:2222/
[2222][ssh] host: 127.0.0.1   login: bob   password: Autumn2023
1 of 1 target successfully completed, 1 valid password found
```

`-l` is the single username, `-P` the password list, `-t 4` runs four guesses at once. The same tool speaks HTTP forms, FTP, RDP and more. And the same discipline as [AD password spraying](/guides/active-directory-attack-paths/password-spraying/) applies: know the lockout policy before you start, because a blind run against a live service locks accounts and causes an outage.

:::detection What this touches
This is the loud half, and it is one of the cleanest signals a defender gets. Every wrong guess is a failed authentication, so a burst of them from one source, followed by a success, is the textbook brute-force shape. On the lab's SSH service the run above wrote exactly that:

```text
Failed password for bob from 127.0.0.1 port 58682 ssh2
Failed password for bob from 127.0.0.1 port 58684 ssh2
Failed password for bob from 127.0.0.1 port 58686 ssh2
Accepted password for bob from 127.0.0.1 port 58688 ssh2
```

Three failures then an acceptance, one source, seconds apart — on Linux in `/var/log/auth.log`, and on Windows as Event ID **4625** (failed logon) bursts turning into a **4624** (success). The signal is not any single failure, which is normal, but the rate and the failure-then-success pattern from one source. Mapped to ATT&CK this is **T1110.001 — Password Guessing** (and **T1110.003** for spraying). The rate-based tuning that keeps it from firing on every fat-fingered login is the work on [writeups.zephryx.in](https://writeups.zephryx.in/).
:::

:::question
Online guessing and offline cracking end at the same place — a known password. Why is only one of them a gift to the defender?
--choices
- [x] Online contacts the live service for every guess, so each wrong one is a failed-logon event; offline never touches the victim
- [ ] Offline is loud because the cracking rig makes network noise; online is silent
- [ ] Both are gifts to the defender; the only difference is speed
- [ ] Online is silent because it uses one connection; offline floods the logs
--hint
One contacts the live service for every guess; the other never does.
--answer
Online guessing contacts the live service for every attempt, so each wrong guess is a failed-logon event — a burst from one source, then a success, is an obvious signal (`auth.log`, or Event ID 4625 to 4624). Offline cracking never touches the victim, so it produces nothing to detect.
:::

## Write the detection

Everything above comes down to one asymmetry, and it is the thing worth carrying out of this guide. The attack that works — offline cracking — is invisible on the target. The attack that is visible — online guessing — is the weaker one you use only when you have no hash. So a defender who waits to "catch cracking" is watching the wrong place entirely.

Detection for password attacks therefore lives at two points, neither of which is the crack itself. The first is the **dump**: the only victim-side moment in the offline path is when the hash left the box, which is the `/etc/shadow` read, the `secretsdump`, the `SAM` hive copy — the signals the privilege-escalation guides already cover. The second is the **online burst**: the failed-logon rate from a single source, resolving into a success, in `auth.log` or Windows Event ID 4625. Pair those two and you cover both halves; watch for "cracking" and you cover neither.

The behaviour-over-string lesson from the [Nmap](/guides/recon-with-nmap/), SQL-injection, [shells](/guides/shells-and-your-first-foothold/write-the-detection/) and [Windows privesc](/guides/windows-privilege-escalation/write-the-detection/) chapters holds here in its sharpest form: you cannot match a string an attacker never sends. There is no command line to catch when the work happens on their laptop. You catch the dump that fed it and the noisy online attempts around it. Turn the online-burst signal into a working rule in [detection engineering with Sigma](/guides/detection-engineering-with-sigma/).

:::question
A manager asks you to "write a rule that detects password cracking." Why is that the wrong framing, and what two things should the rule actually watch?
--choices
- [x] Cracking runs on the attacker's machine, so watch the two visible moments: the hash dump and the online-guessing burst
- [ ] It is the right framing — just match the string "john" or "hashcat" in process logs
- [ ] Cracking is undetectable, so there is nothing to watch and no rule to write
- [ ] Watch the GPU temperature and the power bill, the only signs of cracking
--hint
Where does the cracking physically happen?
--answer
Cracking happens on the attacker's own machine, so there is nothing on your network to detect. The rule should watch the two moments that are visible: the hash being dumped (credential-dumping events from the privesc guides) and the online-guessing burst (failed-logon rate from one source, then a success).
:::

## What this guide does not cover

You did offline cracking, wordlists and rules, and online guessing — the core of turning access into more access. The cheatsheet goes wider; keep it open.

- **Hash identification:** when a hash's format is not obvious, tools like `hashid` or `name-that-hash` name it before you pick a mode.
- **GPU and cloud cracking:** the economics of a real cracking rig, and why a slow hash like bcrypt or argon2 defeats it — the defender's actual fix.
- **Rainbow tables:** precomputed lookups, mostly defeated by salting now, but worth knowing why.
- **Credential stuffing:** reusing already-cracked passwords against other services — [T1110.004](https://attack.mitre.org/techniques/T1110/004/), the reuse point this guide opened with, taken to scale.
- **Kerberoasting and NTLM depth:** the AD-specific hash attacks live in [Active Directory attack paths](/guides/active-directory-attack-paths/).

## What to do next

1. Crack a hash you make yourself: set a weak password on a lab account, pull it with `unshadow`, and crack it — then set a strong one and watch the same wordlist fail.
2. Do the [privilege-escalation guides](/guides/linux-privilege-escalation/) first if you have not; they are where the hashes you crack here come from.
3. Look up unfamiliar terms in the [glossary](/glossary/).
4. The next stage is [detection engineering](/guides/detection-engineering-with-sigma/), where you turn the online-guessing burst above into a rule you write and test.
