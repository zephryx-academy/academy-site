---
title: 'Detection engineering with Sigma: write a rule, catch it lying to you, then fix it'
seoTitle: 'Detection engineering with Sigma'
date: '2026-12-14'
stage: '05'
order: 1
level: 'Intermediate'
cheatsheet: 'sigma-detection-engineering-quick-reference'
summary: 'Write a Kerberoasting detection in Sigma from scratch, verify its logic against sample events by hand before you ever trust a generated query, translate it to real SIEM syntax with pySigma, and build the aggregation rule that turns one ticket request into an alert.'
---

A writeup tells you how an attack works. It doesn't tell you what it leaves behind. Detection engineering is the other half of the same question: given this exact technique, what artifact does it generate, in which log, and what is the smallest rule that catches that artifact without burying a SOC in noise.

This guide builds one real rule end to end, for the Kerberoasting technique from the [Active Directory guide](/guides/active-directory-attack-paths/). It goes slower than the [Sigma cheatsheet](/cheatsheets/sigma-detection-engineering-quick-reference.pdf), which already has the full field reference, modifier list and event-ID tables — keep it open, this guide is the "why" and the hands-on part.

The one habit this guide is really trying to teach: **never trust a rule's logic because the YAML looks right.** Check it against a few events by hand before you push it anywhere. That habit is what catches the mistake in [Build it and test it](/guides/detection-engineering-with-sigma/build-it-and-test-it/), which is a real one, not a staged example.

:::lab What you need
No SIEM and no Windows domain required. Everything here runs locally with `pySigma`, the Python library that actually compiles Sigma YAML to a backend's query language.

```bash
pip install pysigma pysigma-backend-splunk pysigma-backend-elasticsearch
```
:::

## Confirm the toolchain {#part-1-confirm-the-toolchain-works}

Before building anything, prove the pipeline runs. Save this as `test.yml`.

```yaml
title: Toolchain Check
id: 00000000-0000-4000-8000-000000000000
status: test
logsource:
  product: windows
  service: security
detection:
  selection:
    EventID: 4624
  condition: selection
level: informational
```

```python
from sigma.collection import SigmaCollection
from sigma.backends.splunk import SplunkBackend

col = SigmaCollection.from_yaml(open('test.yml').read())
print(SplunkBackend().convert(col))
```

That should print `['EventID=4624']`. If it does, the rest of this guide will work on your machine exactly as written here.

:::question
Why run the toolchain check, compiling a trivial rule to `['EventID=4624']`, before building any real rule?
--choices
- [x] It proves pySigma and the backend run on your machine, so a later failure is the rule, not the toolchain
- [ ] It teaches you the Event ID 4624 that Kerberoasting uses
- [ ] It is required to license pySigma before writing real rules
- [ ] It converts every future rule automatically once it passes
--hint
You want to separate a pipeline problem from a rule problem.
--answer
It proves pySigma and the backend actually run on your machine, so when a later rule misbehaves you know it is the rule, not a broken toolchain.
:::

## What the rule needs to say {#part-2-what-the-rule-needs-to-say}

Kerberoasting's signature, from the AD guide: request a service ticket (Event ID 4769) encrypted with RC4 (`TicketEncryptionType: '0x17'`) for an account that holds an SPN. RC4 is the tell, because AES tickets are useless to crack offline unless the account's password was already weak, and RC4 is what a roasting tool deliberately asks for.

The part that takes real thought is "for an account that holds an SPN." The `ServiceName` field on a 4769 event names the account the ticket was issued for, and two kinds of account show up there: a real service account (`svc_sql`, `svc_web`) and a computer account, which Windows names with a trailing `$` (`DC01$`). Computer accounts have long, random, machine-generated passwords — nobody cracks them — so a rule that doesn't exclude them will drown in routine machine-to-service Kerberos traffic and never clear a real alert threshold. That exclusion is the whole point of the next chapter.

:::question
Kerberoasting asks for RC4 tickets. Why must the rule exclude computer accounts, the ones whose names end in `$`?
--choices
- [x] Machine accounts have long, random passwords nobody cracks, so keeping them floods the rule with routine traffic
- [ ] Computer accounts cannot request Kerberos tickets at all
- [ ] The `$` breaks the YAML parser, so they must be removed
- [ ] They are always Domain Admins, handled by a separate rule
--hint
Think about whether anyone ever cracks a machine-account password.
--answer
Computer accounts have long, random, machine-generated passwords nobody cracks. Keeping them in floods the rule with routine machine-to-service traffic, so it never clears a real alert threshold.
:::

## Build it and test it {#part-3-build-it-test-it-against-sample-events-and-watch-it-lie-to-you}

::do

Write the rule the way the field description reads naturally: "service tickets for SPN-bearing accounts, not machine accounts."

```yaml
title: Kerberoasting - RC4 Service Ticket Request (draft 1)
id: 9d1c6f4a-7f2e-4b8a-9d3b-2b6f1a5c3e11
status: experimental
logsource:
  product: windows
  service: security
detection:
  selection:
    EventID: 4769
    TicketEncryptionType: '0x17'
    ServiceName|endswith: '$'
  filter_krbtgt:
    ServiceName: 'krbtgt'
  condition: selection and not filter_krbtgt
level: medium
falsepositives:
  - Legacy Kerberos clients that only support RC4 (rare on a patched domain).
```

It parses fine, and it translates fine. That's the trap: a rule can be syntactically perfect and still check the wrong thing, and neither YAML parsing nor query translation will ever tell you that. The only way to catch it is to run it against events and see what actually matches.

Build nine realistic 4769 events by hand: a normal machine ticket, six real Kerberoasting requests from one user in one minute, a krbtgt renewal, and one unrelated user's single ticket.

```python
events = [
    {"ServiceName": "DC01$",      "TargetUserName": "alice", "enc": "0x12"},
    {"ServiceName": "svc_sql",    "TargetUserName": "alice", "enc": "0x17"},
    {"ServiceName": "svc_web",    "TargetUserName": "alice", "enc": "0x17"},
    {"ServiceName": "svc_backup", "TargetUserName": "alice", "enc": "0x17"},
    {"ServiceName": "svc_file",   "TargetUserName": "alice", "enc": "0x17"},
    {"ServiceName": "svc_report", "TargetUserName": "alice", "enc": "0x17"},
    {"ServiceName": "svc_mail",   "TargetUserName": "alice", "enc": "0x17"},
    {"ServiceName": "krbtgt",     "TargetUserName": "DC01$", "enc": "0x17"},
    {"ServiceName": "svc_print",  "TargetUserName": "bob",   "enc": "0x17"},
]

def draft1(e):
    selection = e["enc"] == "0x17" and e["ServiceName"].endswith("$")
    filter_krbtgt = e["ServiceName"] == "krbtgt"
    return selection and not filter_krbtgt

for e in events:
    print(e["ServiceName"], "->", draft1(e))
```

Every line prints `False`. The six real Kerberoasting requests for `svc_sql` through `svc_mail` don't match, because none of those names end in `$` — the rule selects for exactly the accounts that can't be cracked, and excludes the ones that can. The field description had it backwards: the exclusion was supposed to be on the `$` accounts, not the selection.

### Fix it

Turn the condition around: select on the encryption type alone, then filter out both machine accounts and krbtgt.

```yaml
title: Kerberoasting - RC4 Service Ticket Request
id: 9d1c6f4a-7f2e-4b8a-9d3b-2b6f1a5c3e11
status: test
logsource:
  product: windows
  service: security
detection:
  selection:
    EventID: 4769
    TicketEncryptionType: '0x17'
  filter_machine_accounts:
    ServiceName|endswith: '$'
  filter_krbtgt:
    ServiceName: 'krbtgt'
  condition: selection and not 1 of filter_*
level: medium
falsepositives:
  - Legacy Kerberos clients that only support RC4 (rare on a patched domain).
```

`not 1 of filter_*` excludes an event if it matches any filter named `filter_*` — here, either the machine-account filter or the krbtgt filter. Re-run the same by-hand check with the corrected logic.

```python
def fixed(e):
    selection = e["enc"] == "0x17"
    filter_machine = e["ServiceName"].endswith("$")
    filter_krbtgt = e["ServiceName"] == "krbtgt"
    return selection and not (filter_machine or filter_krbtgt)

for e in events:
    print(e["ServiceName"], "->", fixed(e))
```

Now all seven `svc_*` requests print `True`: Alice's six, and Bob's single ticket. `DC01$` and `krbtgt` print `False`. Bob's match is correct, because the rule describes one RC4 ticket and Bob asked for one. Telling Bob apart from Alice is the job of [A burst is the alert](/guides/detection-engineering-with-sigma/a-burst-is-the-alert/). This check is the only thing that proves the rule does what the title claims. Do this before you ever push a rule anywhere, on every rule you write, including ones that look obviously right.

:::question
Draft 1 parses and translates fine, yet every real Kerberoasting event prints `False`. What was backwards, and what one habit catches a mistake like this?
--choices
- [x] The `$` test was on the selection, not the filter — checking the rule against events by hand catches it
- [ ] The Event ID was wrong — recompiling with a newer pySigma catches it
- [ ] The RC4 code `0x17` was mistyped — the YAML linter catches it
- [ ] Nothing was backwards — the sample events were simply too few
--hint
It selected the accounts that cannot be cracked.
--answer
The `$` test was on the selection, not the filter, so the rule matched only machine accounts. Checking the rule against events by hand, before pushing it, is the only thing that catches logic that looks right but is backwards.
:::

## Translate it with pySigma {#part-4-translate-it-with-pysigma-don-t-hand-translate}

Confirm the corrected rule parses and compiles, and let pySigma generate the real query rather than typing SPL by hand.

```python
from sigma.collection import SigmaCollection
from sigma.backends.splunk import SplunkBackend
from sigma.backends.elasticsearch import LuceneBackend

col = SigmaCollection.from_yaml(open('kerberoasting.yml').read())
print("SPLUNK:", SplunkBackend().convert(col))
print("LUCENE:", LuceneBackend().convert(col))
```

```
SPLUNK: EventID=4769 TicketEncryptionType="0x17" NOT (ServiceName IN ("*$", "krbtgt"))
LUCENE: (EventID:4769 AND TicketEncryptionType:0x17) AND (NOT (ServiceName:(*$ OR krbtgt)))
```

The [operator map in the cheatsheet](/cheatsheets/sigma-detection-engineering-quick-reference.pdf) is for reading output like this at a glance, not for writing queries from scratch — the actual translation should always come from the compiler, for exactly the reason the chapter before this one showed: logic that looks right by eye can still be backwards.

:::question
Why let pySigma generate the SPL or Lucene query instead of hand-writing it from the cheatsheet?
--choices
- [x] Logic that looks right by eye can still be wrong; hand-translating adds a second place to make that mistake
- [ ] The cheatsheet's operators are out of date and no longer compile
- [ ] Splunk and Elastic ban hand-written queries from external tools
- [ ] pySigma runs faster than reading the cheatsheet, nothing more
--hint
The last chapter showed logic that looked right by eye but was backwards.
--answer
Logic that looks right by eye can still be wrong, and hand-translation adds a second place to make that mistake. The compiler gives the exact query; the cheatsheet is only for reading output at a glance.
:::

## A burst is the alert {#part-5-one-ticket-isn-t-the-alert-a-burst-is}

A single RC4 ticket request happens during normal work. A tool enumerating every SPN in the domain produces several from one account in a short window. That's aggregation, and the old `| count() by field > N` pipe syntax for it is deprecated — pySigma refuses to compile it. The current replacement is a second rule of type `correlation` that references the base rule by `id`.

::do

```yaml
title: Kerberoasting - Bulk RC4 Requests From One Account
id: 2a7c9e10-5b4d-4a1e-9c3a-7e6d8f2b1a44
status: test
correlation:
  type: event_count
  rules:
    - 9d1c6f4a-7f2e-4b8a-9d3b-2b6f1a5c3e11
  group-by:
    - TargetUserName
  timespan: 5m
  condition:
    gte: 6
level: high
```

Check it against the same nine events by hand before trusting it, the same discipline as in [Build it and test it](/guides/detection-engineering-with-sigma/build-it-and-test-it/). `events` and `fixed` are the ones you wrote there.

```python
from collections import Counter

hits = [e for e in events if fixed(e)]
by_user = Counter(e["TargetUserName"] for e in hits)
for user, count in by_user.items():
    print(user, count, "-> ALERT" if count >= 6 else "-> below threshold")
```

`alice 6 -> ALERT` and `bob 1 -> below threshold`. Six distinct service-ticket requests in the same minute is a tool working through every SPN in the domain, not a workday; one request from a different user is a normal Tuesday. That's why the base rule stays at `medium` and the correlation, the thing that actually fires on a real attack, is `high`.

:::question
One RC4 ticket request is normal work. So what actually turns this into an alert, and why does the base rule stay `medium` while the correlation is `high`?
--choices
- [x] A correlation rule counting tickets per account in a short window (6 in 5m); one request is normal, the burst is the attack
- [ ] A second backend translation; the base rule stays medium because Splunk is slower than Elastic
- [ ] Raising the base rule to high; the correlation is just a backup copy
- [ ] Matching the tool's filename; the burst count is only cosmetic
--hint
A tool enumerating every SPN makes several requests from one account fast.
--answer
A correlation rule that counts tickets per account in a short window, here 6 in 5 minutes. One request is a normal Tuesday, so the base rule is `medium`; the burst is the attack, so the correlation that fires on it is `high`.
:::

## False positives and status {#part-6-falsepositives-aren-t-optional-and-status-isn-t-a-vibe}

A rule with an empty `falsepositives` list hasn't actually been tuned, whatever its `status` claims. This one's real false positive is a legacy Kerberos client that only supports RC4 — rare on a patched domain, but worth naming rather than leaving blank. Status itself tracks how much real traffic the rule has survived, not how confident you feel about the YAML: `experimental` means untested against live data, `test` means the logic is validated and you're still watching for false positives, `stable` means it's been run against this environment's actual traffic, not just a lab, long enough to trust alerting an analyst directly on it. Don't jump a rule to `stable` because the logic compiles — compiling was never the hard part. The rules in this guide say `test` for that reason: they passed nine events written by hand, not real traffic.

:::question
What does a rule's `status` actually track, and why is it wrong to mark a rule `stable` just because the YAML compiles?
--choices
- [x] How much real traffic the rule has survived — compiling proves none of that, so these rules stay `test`
- [ ] How confident you feel about the YAML; `stable` means it parsed cleanly
- [ ] Which backend compiled it; `stable` means both Splunk and Lucene worked
- [ ] How many fields the rule uses; more fields earns a higher status
--hint
Compiling was never the hard part.
--answer
Status tracks how much real traffic the rule has survived: `experimental` is untested against live data, `test` is logic validated and still watching, `stable` is run against real traffic long enough to trust. Compiling proves none of that, so these rules say `test`.
:::

## See it running for real

This guide builds one rule from first principles. For what a deployed pack looks like across a full attack chain — Kerberoasting through Golden Ticket, seven rules, each with its own false-positive notes and the engagement that produced it — read [the AD kill-chain writeup](https://writeups.zephryx.in/) and the detection rules on that site. That's the applied, production-shaped version of what you just built the mechanics for here.

## What to do next

1. Build the AS-REP roasting rule yourself: it fires on Event ID 4768 with `PreAuthType` 0 — a TGT request for an account with pre-authentication disabled — from the [AD guide](/guides/active-directory-attack-paths/). Write sample events for it before you trust your own logic, the same way [Build it and test it](/guides/detection-engineering-with-sigma/build-it-and-test-it/) did, and prove to yourself why "4768 with no preceding 4771" would be the wrong rule: 4771 only logs a pre-auth **failure**, so its absence is not evidence of anything.
2. Keep the [cheatsheet](/cheatsheets/sigma-detection-engineering-quick-reference.pdf) open for the full field and modifier reference.
3. Unfamiliar terms are in the [glossary](/glossary/).
4. The [final stage](/guides/#stage-06) is proving the whole loop end to end.
