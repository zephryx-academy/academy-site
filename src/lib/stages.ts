/**
 * The seven stages: the one ordering the whole site hangs off. The home page and
 * /guides/ render from this list, and guides.ts rejects a guide whose `stage` is
 * not in it.
 */
export type Stage = {
  n: string;
  title: string;
  /** One short sentence, on the home page card and under the stage's name. */
  line: string;
  /** What a learner can do at the end of it. Each one must be taught in the stage. */
  can: string[];
  cheatsheetSlugs?: string[];
  /** Guides are matched by their frontmatter `stage`, not listed here. */
  /** Shown in place of chapters when a stage has no guide. */
  practice?: string;
};

export const STAGES: Stage[] = [
  {
    n: '00',
    title: 'Foundations',
    line: 'The terminal, networks, and a lab you can break.',
    can: ['Build a virtual machine you can break and roll back', 'Move around a Linux shell', 'See your own traffic in a log and in tcpdump'],
    cheatsheetSlugs: ['linux-100-beginners-cheatsheet'],
  },
  {
    n: '01',
    title: 'Recon & Enumeration',
    line: 'Find what is running before you touch it.',
    can: ['Find hosts, open ports and exact versions', 'Say why a port is closed or filtered', 'Count a scan in a capture and write a first rule'],
    cheatsheetSlugs: ['nmap-network-recon-quick-reference'],
  },
  {
    n: '02',
    title: 'Web Application Testing',
    line: 'Find bugs by hand that a scanner walks past.',
    can: ['Find IDOR, SQL injection and XSS by hand', 'Say how to fix each one', 'Read what each bug leaves in the access log'],
    cheatsheetSlugs: ['web-app-pentest-checklist', 'burp-suite-field-guide-quick-reference'],
  },
  {
    n: '03',
    title: 'Active Directory Attack Paths',
    line: 'How one normal account can become the whole company.',
    can: ['Read an attack path in BloodHound', 'Explain Kerberoasting and AS-REP roasting', 'Name the Windows events these attacks leave'],
    cheatsheetSlugs: ['windows-active-directory-enumeration'],
  },
  {
    n: '04',
    title: 'Privilege Escalation',
    line: 'You are in. Now go from a normal user to root.',
    can: ['Turn a foothold into a stable shell and move your tools onto the box', 'Find a sudo, SUID or capability mistake by hand', 'Use it to become root, then fix it', 'Escalate a Windows foothold to SYSTEM and read its trail', 'Say which of the three the log shows'],
    cheatsheetSlugs: ['linux-windows-privilege-escalation', 'shells-file-transfer-pivoting'],
  },
  {
    n: '05',
    title: 'Detection Engineering',
    line: 'Read the trail you left, then write the rule.',
    can: ['Write a Sigma rule from scratch', 'Test it on sample events', 'Cut down the false alarms'],
    cheatsheetSlugs: ['sigma-detection-engineering-quick-reference'],
  },
  {
    n: '06',
    title: 'Prove It',
    line: 'Attack a practice box end to end, then write the report.',
    can: ['Attack a practice box from start to finish', 'Join techniques together', 'Write a report someone can act on'],
    practice:
      'There is no lesson here, on purpose. Set up a practice box you are allowed to attack, such as GOAD-Light or a retired community box. Use what you learned in stages 00 to 05 together, then write the report as if someone has to act on it.',
  },
];
