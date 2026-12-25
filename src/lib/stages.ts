/**
 * The roadmap stages: the one ordering the whole site hangs off. /roadmap/ and
 * /guides/ both render from this list, and guides.ts rejects a guide whose
 * `stage` is not in it.
 */
export type Stage = {
  n: string;
  title: string;
  /** One short sentence for the home page card. */
  line: string;
  summary: string;
  learn: string[];
  cheatsheetSlugs?: string[];
  /** Guides are matched by their frontmatter `stage`, not listed here. */
  practice?: string;
};

export const STAGES: Stage[] = [
  {
    n: '00',
    title: 'Foundations',
    line: 'The terminal, networks, and a lab you can break.',
    summary:
      "Before any of this is interesting, it has to stop being frustrating. Get comfortable enough in a Linux terminal that you're not fighting the shell while trying to think about the target.",
    learn: ['Filesystem navigation & permissions', 'Package management', 'Basic networking (IP, DNS, ports)', 'A text editor you don\'t hate'],
    cheatsheetSlugs: ['linux-100-beginners-cheatsheet'],
  },
  {
    n: '01',
    title: 'Recon & Enumeration',
    line: 'Find what is running before you touch it.',
    summary:
      'Every engagement starts here. What is actually running, on what port, with what version — and what that tells you about where to look next.',
    learn: ['Host discovery', 'Port & service scanning', 'Service/version fingerprinting', 'Reading scan output, not just running the scan'],
    cheatsheetSlugs: ['nmap-network-recon-quick-reference'],
  },
  {
    n: '02',
    title: 'Web Application Testing',
    line: 'Find bugs by hand that a scanner walks past.',
    summary:
      'The most common thing exposed to the internet, and the most common way in. Learn the methodology, then the tool, in that order — Burp finds what you already know to look for.',
    learn: ['Auth & session handling', 'Access control / IDOR', 'Injection classes', 'Intercepting & replaying requests'],
    cheatsheetSlugs: ['web-app-pentest-checklist', 'burp-suite-field-guide-quick-reference'],
  },
  {
    n: '03',
    title: 'Active Directory Attack Paths',
    line: 'How one normal account can become the whole company.',
    summary:
      "Where most internal engagements are actually won, and the stage that rewards patience most — Kerberos, ACLs and delegation. It's concept-first here: there is no in-browser Windows domain, so the guide teaches the why and points you at a lab you stand up yourself (or free pre-captured logs when your hardware can't host one).",
    learn: ['Unauthenticated & authenticated AD enumeration', 'Kerberoasting & AS-REP Roasting', 'ACL & delegation abuse', 'Credential dumping & lateral movement'],
    cheatsheetSlugs: ['windows-active-directory-enumeration'],
  },
  {
    n: '04',
    title: 'Privilege Escalation & Pivoting',
    line: 'You are in. Now go from a normal user to root.',
    summary:
      "Post-exploitation: you have a shell, now make it count. Escalate from a normal user to root or SYSTEM by enumerating the box by hand — not by firing a script and hoping — then pivot through that foothold into the network segments you couldn't reach from outside.",
    learn: ['Linux & Windows privesc enumeration', 'Abusing SUID, services & tokens', 'Stable shells & file transfer', 'Tunnelling & pivoting'],
    cheatsheetSlugs: ['linux-windows-privilege-escalation', 'shells-file-transfer-pivoting'],
  },
  {
    n: '05',
    title: 'Detection Engineering',
    line: 'Read the trail you left, then write the rule.',
    summary:
      "The half almost nobody teaches. For everything above, ask what it would have left behind — then write the rule that catches it. An operator who can answer that is worth more than one who can't.",
    learn: ['Log sources per technique', 'Writing a Sigma rule', 'Mapping to MITRE ATT&CK', 'Tuning against false positives'],
    cheatsheetSlugs: ['sigma-detection-engineering-quick-reference'],
  },
  {
    n: '06',
    title: 'Prove It',
    line: 'Put it all together on a practice box, then write the report.',
    summary:
      "Knowledge that hasn't been tested against something that fights back isn't worth much yet. Run the full loop end to end, then write it up like it's for someone else to read.",
    learn: ['Guided, objective-based boxes', 'Chaining techniques instead of running them in isolation', 'Writing a report someone would act on'],
    practice:
      "No hosted lab lives here yet, and a fake one would be worse than none — so this stage stays honest about that. To prove the loop for real right now: stand up GOAD-Light or a retired community box, chain the techniques from the stages above instead of running them in isolation, and write it up. The real writeups on writeups.zephryx.in are your model reports — what a finding, its impact and its remediation look like when someone else has to act on them. A marking rubric for your own reports is the next thing planned for this stage.",
  },
];
