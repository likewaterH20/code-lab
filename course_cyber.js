/* CODE LAB, CYBERSECURITY AREA: the course (built 2026-12-02 as Cyber Lab, merged into Code Lab the same day).
   His words: "how about we combine it with Coder App and you can pick what area you want to learn".
   Everything is inside one function so its names (VIDEOS, LEVELS, ...) never clash with the AI course in course.js.
   The app swaps these in when the learner picks this area (setArea in app.js). Sources: SOURCES_CYBER.md. */
'use strict';
const CYBER = (() => {
/* CYBER LAB: the course.
   His ask (2026-12-02): "i want to build the cyber security learning app and use the free courses and make it legit".
   It follows the order from the reel he shared (Linux, networking, web fundamentals, guided labs, your own lab,
   practical projects), with the rules first. "Legit" = every lesson comes from an official, free, first-party
   source (Harvard CS50, PortSwigger, OWASP, Canonical/Ubuntu, the Wireshark project, TryHackMe, OverTheWire),
   named on the screen, and checked live. Facts and links: SOURCES_CHECKED below, details in SOURCES.md.
   Questions are written by us and only ask what the lesson taught. Videos are embedded, never downloaded.

   Step kinds (the Code Lab engine, plus `term`):
     watch   { vid, start, end, title, stops: [{ at, q, choices, answer, why }] }
     read    { title, body: [paragraphs], source: { label, url } }
     pick    { c, q, choices, answer, why, keep }
     order   { c, title, prompt, lines (in the right order), plain: true }
     see     { c, viz, title, intro, point }          a tap-through visual from visuals.js
     term    { c, title, task, goals, hint, answer, why, cwd, setup }   the practice terminal (term.js)
     lab     { c, title, task, how, prompts: [[label, text]], copyLabel, pastes, checks, reflect, skip }
             hands on, on the learner's own computer; checks only confirm the shape of what was pasted
     write / project { c, title, prompt, starter, check, hints, solution }   real Python, real checks */

const SOURCES_CHECKED = '2026-12-02';
const VIDEOS = {
  /* official, first-party lessons (ids and embedding checked 2026-12-02, see SOURCES.md) */
  cs50x_8:    { id: 'yYst7puZXjw', by: 'Harvard CS50', official: true, year: 2026, name: 'CS50x, Lecture 8: HTML, CSS, JavaScript (the internet part)' },
  cs50cy_acc: { id: 'fJYdAN4Vh5c', by: 'Harvard CS50', official: true, year: 2023, name: 'CS50 Cybersecurity, Lecture 0: Securing Accounts' },
  cs50cy_data: { id: 'X3DVaMnl5n8', by: 'Harvard CS50', official: true, year: 2023, name: 'CS50 Cybersecurity, Lecture 1: Securing Data' },
  cs50cy_sys: { id: '9phdZjF8qOk', by: 'Harvard CS50', official: true, year: 2023, name: 'CS50 Cybersecurity, Lecture 2: Securing Systems' },
  cs50cy_sw:  { id: '5rsKrTh3fAo', by: 'Harvard CS50', official: true, year: 2023, name: 'CS50 Cybersecurity, Lecture 3: Securing Software' },
  ps_proxy:   { id: 'Nr2fYpStshA', by: 'PortSwigger', official: true, year: 2022, name: 'Intercept HTTP traffic with Burp Proxy' },
  ps_repeater: { id: '_Wifm2g9ugg', by: 'PortSwigger', official: true, year: 2020, name: 'How to resend individual requests with Burp Repeater' },
};

/* Plain names for the skills the app tracks. */
const CONCEPTS = {
  rules: 'only with permission', roadmap: 'the learning order', mindset: 'learning the right way',
  where: 'where you are (pwd, cd)', look: 'looking around (ls)', read: 'reading files', paths: 'paths', hidden: 'hidden files',
  make: 'making files and folders', find: 'finding files', case: 'exact names',
  logs: 'reading logs', grep: 'searching with grep', pipes: 'pipes', perms: 'permissions', chmod: 'chmod', sudo: 'sudo and root',
  packets: 'packets and protocols', ip: 'IP addresses', dns: 'DNS', ports: 'ports', tcp: 'TCP and UDP', tls: 'HTTPS and TLS', wire: 'reading traffic',
  http: 'HTTP requests', status: 'status codes', cookie: 'cookies and sessions', auth: 'logging in safely', hash: 'password hashing', devtools: 'browser dev tools',
  sqli: 'SQL injection', xss: 'cross-site scripting', csrf: 'request forgery', websec: 'web security',
  labs: 'guided labs', bandit: 'OverTheWire Bandit',
  docker: 'Docker', juice: 'OWASP Juice Shop', burp: 'Burp Suite',
  bash: 'Bash scripts', py: 'Python for security', report: 'security reports',
};

/* Words the course keeps on purpose, each with a plain meaning a learner can tap open. [match, word, meaning] */
const GLOSSARY = [
  ['terminal', 'Terminal', 'A window where you type commands to the computer instead of clicking.'],
  ['commands?', 'Command', 'One instruction you type in the terminal, like ls or cd.'],
  ['director(?:y|ies)', 'Directory', 'The Linux word for a folder.'],
  ['Linux', 'Linux', 'A free operating system. Most servers on the internet run it, and so do most security tools.'],
  ['Ubuntu', 'Ubuntu', 'A popular, beginner friendly version of Linux, made by a company called Canonical.'],
  ['virtual machine|VM', 'Virtual machine', 'A whole pretend computer running inside a window on your real one. If you break it, your real computer is fine.'],
  ['root', 'Root', 'Two meanings in Linux. The top folder, written /. And the all-powerful administrator account.'],
  ['sudo', 'sudo', 'Put in front of a command to run just that one command as the administrator (root).'],
  ['permissions?', 'Permissions', 'Rules on every file saying who may read it, change it, or run it.'],
  ['logs?', 'Log', 'A file where a program writes down what happened, line by line, with the time.'],
  ['scripts?', 'Script', 'A file of commands that runs from top to bottom, so you do not have to type them each time.'],
  ['Bash', 'Bash', 'The program that reads what you type in a Linux terminal. Also the language of terminal scripts.'],
  ['IP address(?:es)?', 'IP address', 'A computer’s number on a network, like 192.168.1.20. Data is sent to it the way mail is sent to a street address.'],
  ['DNS', 'DNS', 'The internet’s phone book: it turns a name like example.com into an IP address.'],
  ['ports?', 'Port', 'A numbered door on a computer. Each program that talks over the network listens behind its own door, like 443 for secure websites.'],
  ['TCP', 'TCP', 'A way of sending data that checks every piece arrives, in order. Used for websites and email.'],
  ['UDP', 'UDP', 'A faster way of sending data that does not check that it arrived. Used for things like video calls and DNS.'],
  ['packets?', 'Packet', 'A small piece of data sent over a network. Everything online is cut into packets.'],
  ['HTTPS', 'HTTPS', 'HTTP inside encryption (TLS), so people in between cannot read or change it. The lock in your browser.'],
  ['HTTP', 'HTTP', 'The language browsers and websites use: a request goes out, a response comes back.'],
  ['TLS', 'TLS', 'The encryption that puts the S in HTTPS.'],
  ['encrypt\\w*', 'Encryption', 'Scrambling data so only someone with the right key can read it.'],
  ['cookies?', 'Cookie', 'A small piece of text a website asks your browser to keep and send back each time. Often it holds your login session.'],
  ['sessions?', 'Session', 'How a site remembers you are logged in: a long random ID, kept in a cookie.'],
  ['authentication', 'Authentication', 'Proving who you are, like logging in with a password.'],
  ['hash(?:es|ed|ing)?', 'Hash', 'A one-way fingerprint of some text. Sites should store the hash of your password, never the password.'],
  ['SQL', 'SQL', 'The language used to ask a database questions, like: give me the user named maya.'],
  ['SQL injection', 'SQL injection', 'Typing text that changes a site’s database question, because the site mixed what you typed into its own code.'],
  ['XSS|cross-site scripting', 'Cross-site scripting (XSS)', 'Getting a website to run someone’s script in other people’s browsers.'],
  ['vulnerabilit(?:y|ies)', 'Vulnerability', 'A weakness that someone could use to do something they should not be able to.'],
  ['firewalls?', 'Firewall', 'A filter that decides which network traffic is let in or out.'],
  ['Docker', 'Docker', 'A free tool that runs a program in its own sealed box (a container), so it does not mix with your computer.'],
  ['containers?', 'Container', 'A sealed box Docker runs a program in. Stop it and delete it, and it is gone.'],
  ['proxy', 'Proxy', 'A program that sits between your browser and a website, so you can see and change what passes through.'],
  ['Wireshark', 'Wireshark', 'A free program that shows every packet on your own network, one line each.'],
  ['Burp Suite', 'Burp Suite', 'A tool from PortSwigger for testing websites. It sits between your browser and the site as a proxy.'],
  ['OWASP', 'OWASP', 'The Open Worldwide Application Security Project: a nonprofit that publishes free web security guides and tools.'],
  ['routers?', 'Router', 'A computer whose job is to pass data along toward where it is going.'],
  ['protocols?', 'Protocol', 'A set of rules two computers both follow, so they understand each other. Like a handshake for machines.'],
  ['DHCP', 'DHCP', 'The service that hands your device its IP address, and its router and DNS addresses, when it joins a network.'],
  ['status codes?', 'Status code', 'The number at the start of a website’s answer. 200 means OK, 301 means moved, 404 means not found, 500s mean the server broke.'],
  ['escap(?:e|es|ed|ing)', 'Escaping', 'Rewriting risky characters so they are shown as plain text instead of being treated as code.'],
  ['prepared statements?', 'Prepared statement', 'A database question written with blanks (?). The user’s input fills the blanks and can never change the question.'],
  ['two-factor', 'Two-factor authentication', 'Logging in with two different kinds of proof, like a password plus a code from your phone.'],
  ['penetration test\\w*|pentest\\w*', 'Penetration test', 'A security test where a hired, authorized person tries to break in, to find weaknesses before criminals do.'],
];

/* Solved examples the coach shows after two misses on the same Python skill. */
const WORKED = {
  py: { code: `lines = ["Failed password for root", "Accepted password for maya"]\ncount = 0\nfor line in lines:\n    if "Failed" in line:\n        count = count + 1\nprint(count)`, notes: ['Start the count at 0, before the loop.', 'The loop hands you one line at a time.', '"Failed" in line is True when the word appears in that line.', 'Print after the loop, back at the edge.'] },
  report: { code: `counts = {}\nfor ip in ["203.0.113.7", "198.51.100.23", "203.0.113.7"]:\n    counts[ip] = counts.get(ip, 0) + 1\nprint(counts)`, notes: ['A dictionary keeps a count for each IP.', 'counts.get(ip, 0) gives the count so far, or 0 the first time.', 'Add 1 and save it back.'] },
};

const LINUX_DOCS = { label: 'The Linux command line for beginners, Ubuntu (Canonical), official tutorial', url: 'https://ubuntu.com/tutorials/command-line-for-beginners' };

const BANK = [
  /* ============================================================ 1 */
  { n: 1, title: 'The rules come first', docs: 'official sources, named on each page',
    goal: 'What cybersecurity work is, the law on breaking in, and the order you will learn things in.',
    gets: 'The one rule that keeps this hobby legal, and a plan', steps: [
    { t: 'read', title: 'What you are signing up for', body: [
      'Cybersecurity is the work of keeping computers, accounts and data safe. Most of the jobs are on the defending side: setting systems up safely, watching for trouble, and fixing weaknesses before someone uses them.',
      'To defend something, you have to understand how it works and how it breaks. So you will learn how attacks work. You will practice them only in places built for practice.',
      'The order matters. People who start by downloading hacking tools usually get stuck, because the tools only make sense once you know how computers and networks work. So this course goes: Linux first, then networks, then how websites work and how they get attacked, then guided labs, then a lab of your own, then small projects.',
    ] },
    { t: 'order', c: 'roadmap', plain: true, title: 'Put the road in order', prompt: 'Tap these in the order this course teaches them.',
      lines: ['Linux and the terminal', 'Networking', 'How websites work', 'Guided labs', 'Your own lab', 'Small projects'] },
    { t: 'pick', c: 'mindset', q: 'Why does networking come before learning attacks?', choices: ['Networking tools are free', 'You cannot understand an attack on something you do not understand', 'Attacks are illegal to learn about'], answer: 1,
      why: 'An attack is just a computer being used in a way its owner did not expect. If you do not know the normal way, the attack is a magic trick you cannot repeat or defend against.' },
    { t: 'read', title: 'The law', body: [
      'In the United States, the Computer Fraud and Abuse Act makes it a federal crime to get into a computer without permission, or to go further than the access you were given. Other countries have their own laws on this, so check the one where you live.',
      'So you practice in exactly four kinds of places: the pretend terminal in this page, sites built to be attacked for practice (like OWASP Juice Shop, TryHackMe, PortSwigger’s labs and OverTheWire), a lab you run on your own computer, and any system whose owner gave you permission in writing.',
      'Written permission is how the professionals do it. A company that hires a penetration tester signs an agreement first that says exactly what may be tested, and when. Without that, the same work is a crime.',
    ], source: { label: 'Justice Manual 9-48.000, Computer Fraud and Abuse Act, U.S. Department of Justice', url: 'https://www.justice.gov/jm/jm-9-48000-computer-fraud' } },
    { t: 'pick', c: 'rules', q: 'A friend says: "Go ahead, try to break into my Instagram, I give you permission." Is that enough?', choices: ['Yes, it is their account', 'No. The account lives on Meta’s computers, and only Meta can give permission for those'], answer: 1,
      why: 'Your friend owns their account, not Instagram’s servers. Only the owner of a system can authorize testing it.' },
    { t: 'pick', c: 'rules', q: 'Which of these is fine to practice on?', choices: ['Your school’s website, if you do not change anything', 'OWASP Juice Shop, running on your own laptop', 'A coffee shop’s Wi-Fi, because it is open to everyone'], answer: 1,
      why: 'Juice Shop is built to be attacked, and it runs on a computer you own. Looking without changing anything is still unauthorized access, and open Wi-Fi is open for browsing, not for testing.' },
    { t: 'pick', c: 'rules', q: 'You think you spotted a weakness on a real website. What is the right move?', choices: ['Test it a little to make sure', 'Tell the site’s owner through their official contact or security page, and do not poke at it', 'Post it online so they fix it faster'], answer: 1,
      why: 'Reporting it privately, without testing, is how it is done. Many companies publish how they want to hear about problems.' },
    { t: 'pick', c: 'mindset', q: 'Which of these is a good use of your first month?', choices: ['Collecting as many hacking tools as you can', 'Getting comfortable in the Linux terminal', 'Studying for an expensive certificate', 'Chasing brand new zero-day bugs'], answer: 1,
      why: 'The other three are common traps. Tools without understanding, certificates before practice, and zero-days before basics all stall beginners.' },
  ] },

  /* ============================================================ 2 */
  { n: 2, title: 'Linux: finding your way', docs: 'Ubuntu’s official command line tutorial, plus the commands security work adds',
    goal: 'Move around a Linux computer, look inside folders, and read files, all by typing.',
    gets: 'pwd, ls, cd, cat, head, mkdir, touch and find, used for real', steps: [
    { t: 'read', title: 'Why Linux, and why the terminal', body: [
      'Most of the servers that run the internet use Linux. So do most security tools. If you work in security, you will spend a lot of time in a Linux terminal: a window where you type commands instead of clicking.',
      'Ubuntu is one of the most popular versions of Linux, and its makers publish a free beginner tutorial for the command line. It starts with the same first commands as this level: pwd, cd, ls, mkdir and cat. This level and the next add a few more that security work uses every day, like find, grep and chmod.',
      'To try a real one later, install Ubuntu inside a virtual machine instead of replacing the system on your computer. A virtual machine is a whole pretend computer in a window. If something breaks, you go back to an earlier snapshot.',
      'For now, there is a practice terminal built into this page. It knows the commands this course teaches and answers the way Ubuntu does. Nothing you type in it can touch your computer.',
    ], source: LINUX_DOCS },
    { t: 'term', c: 'where', title: 'Where am I?', task: 'Every terminal starts you in a folder. Type pwd (print working directory) and press Enter to see which one.',
      goals: [{ label: 'Run pwd', ran: '^pwd$' }], hint: 'Type the three letters pwd, then press Enter.', answer: 'pwd',
      why: '/home/learner is your home folder. Every user on a Linux computer has one, and ~ is a short way to write it. Look at the prompt: learner@lab:~$ means user learner, on a computer called lab, in ~.' },
    { t: 'term', c: 'look', title: 'Look around', task: 'Type ls (list) to see what is in this folder.',
      goals: [{ label: 'Run ls', ran: '^ls\\b' }], hint: 'Two letters: l s. It is a lower case L, not the number 1.', answer: 'ls',
      why: 'ls lists files and folders. projects, logs and documents are folders. The ones ending in .txt are text files.' },
    { t: 'term', c: 'where', title: 'Go in, and come back out', task: 'Go into the logs folder with cd logs (change directory). Then come back up with cd .. (two dots mean the folder above).',
      goals: [{ label: 'Go into logs', ran: '^cd\\b', cwd: '/home/learner/logs' }, { label: 'Come back up to your home folder', ran: '^cd\\b', cwd: '/home/learner', after: 0 }],
      hint: 'First: cd logs. Watch the prompt change to ~/logs. Then: cd .. with a space before the dots.', answer: ['cd logs', 'cd ..'],
      why: 'The prompt always shows where you are. cd folder goes in, cd .. goes up one, and plain cd takes you home from anywhere.' },
    { t: 'pick', c: 'paths', q: 'You are in /home/learner/logs. Where does cd .. take you?', choices: ['/home/learner', '/home', '/ (the very top)'], answer: 0,
      why: '.. is always one level up from where you are now.' },
    { t: 'term', c: 'read', title: 'Read a file', task: 'Print the file notes.txt with cat notes.txt.',
      goals: [{ label: 'Print notes.txt', ran: '^cat\\b', out: 'Linux keeps everything' }], hint: 'cat, a space, then the file name exactly: notes.txt', answer: 'cat notes.txt',
      why: 'cat prints a whole file. Great for short files. For long ones you will use head and tail, coming up.' },
    { t: 'term', c: 'hidden', title: 'Find what is hidden', task: 'Some files are hidden. List everything, hidden files too, with ls -a. Then read the hidden file you find.',
      goals: [{ label: 'List with ls -a', ran: '^ls\\b.*-\\w*a', out: '\\.hidden_note' }, { label: 'Read the hidden file', ran: '^cat\\b', out: 'Files that start with a dot', after: 0 }],
      hint: 'ls -a shows a file whose name starts with a dot. Then cat it, dot included. Press Tab after typing the first few letters to finish the name.', answer: ['ls -a', 'cat .hidden_note'],
      why: 'Any file whose name starts with a dot is hidden from a plain ls. Settings files are often hidden this way, and so are things people hope you will not look for.' },
    { t: 'term', c: 'read', title: 'Just the first lines', task: 'Log files get long. Show only the first 3 lines of logs/auth.log with head -n 3 logs/auth.log.',
      goals: [{ label: 'Show 3 lines from the top of auth.log', ran: '^head\\b', out: '^Dec  1 08:02:11.*\\n.*\\n.*Failed password' }],
      hint: 'head -n 3 means: the first 3 lines. The file is inside the logs folder, so its path is logs/auth.log.', answer: 'head -n 3 logs/auth.log',
      why: 'head shows the start of a file and tail shows the end. On a real server, tail is how you check the newest lines of a log.' },
    { t: 'pick', c: 'case', q: 'You type cd Logs and get "No such file or directory". The folder logs is right there. Why?', choices: ['Linux treats Logs and logs as two different names', 'You need sudo to open folders', 'Folders cannot have names in lower case'], answer: 0,
      why: 'Linux is case sensitive. Logs, logs and LOGS are three different names. Copy names letter for letter, or press Tab to finish them for you.' },
    { t: 'term', c: 'make', title: 'Make your own space', task: 'Make a folder called practice with mkdir practice. Go into it, and make an empty file called first.txt with touch first.txt.',
      goals: [{ label: 'Make the practice folder', exists: '/home/learner/practice' }, { label: 'Make first.txt inside it', exists: '/home/learner/practice/first.txt' }],
      hint: 'Three commands: mkdir practice, then cd practice, then touch first.txt', answer: ['mkdir practice', 'cd practice', 'touch first.txt'],
      why: 'mkdir makes folders and touch makes empty files. You will make folders like this for every lab and project.' },
    { t: 'term', c: 'find', title: 'Find files by name', task: 'Somewhere under your home folder are files ending in .log. Find them all with find . -name "*.log" (the dot means: start here).',
      goals: [{ label: 'Find both .log files', ran: '^find\\b', out: 'auth\\.log[\\s\\S]*web\\.log' }],
      hint: 'Run it from your home folder (type cd first if you moved). The quotes around *.log matter. * means: any letters.', answer: ['cd', 'find . -name "*.log"'],
      why: 'find searches through every folder below where you start. On a real system you might run it to find every config file, or every file changed today.' },
    { t: 'pick', c: 'look', q: 'Which command shows you which folder you are in?', choices: ['ls', 'pwd', 'cd'], answer: 1,
      why: 'pwd prints the folder you are in. ls lists what is inside it. cd moves you somewhere else.' },
  ] },

  /* ============================================================ 3 */
  { n: 3, title: 'Linux: logs and permissions', docs: 'Ubuntu’s official command line tutorial, plus the commands security work adds',
    goal: 'Search a log for an attack, chain commands together, and control who may read or run a file.',
    gets: 'grep, pipes, chmod and sudo, and how to read ls -l', steps: [
    { t: 'read', title: 'Logs are where attacks show up', body: [
      'Linux writes down what happens. Logins, failed logins, errors, programs starting: each one becomes a line in a log file, with the time. On Ubuntu, login attempts go to a log called auth.log.',
      'When something goes wrong, defenders read the logs first. The trouble is that logs are long. So you need a way to pull out just the lines that matter. That tool is grep.',
      'In the practice terminal, logs/auth.log is a small log from a home lab. Someone has been trying to log in who should not be.',
    ], source: LINUX_DOCS },
    { t: 'term', c: 'grep', title: 'Search a log', task: 'Show only the failed logins: grep Failed logs/auth.log',
      goals: [{ label: 'Show the Failed password lines', ran: '^grep\\b', out: 'Failed password' }],
      hint: 'grep, the word to look for, then the file. Capital F in Failed, because grep matches exactly. (grep -i ignores case.)', answer: 'grep Failed logs/auth.log',
      why: 'grep prints only the lines that contain your word. Look at the addresses: one of them shows up again and again.' },
    { t: 'pick', c: 'logs', q: 'In those lines, 203.0.113.7 tried to log in as root several times in a few seconds. What does that look like?', choices: ['The owner forgot their password', 'Someone guessing passwords, over and over', 'A normal software update'], answer: 1,
      why: 'Many failed tries, seconds apart, against the root account, from an address the owner does not use: that is password guessing (a brute force attempt).' },
    { t: 'term', c: 'pipes', title: 'Count them with a pipe', task: 'How many failed logins are there? Send grep’s output into wc -l (word count, lines) with a pipe: grep Failed logs/auth.log | wc -l',
      goals: [{ label: 'Count the failed logins', ran: '\\|\\s*wc\\b', out: '^6$' }],
      hint: 'The | key is usually above Enter, typed with Shift. It sends what one command prints into the next one.', answer: 'grep Failed logs/auth.log | wc -l',
      why: 'The pipe | is one of the most useful ideas in Linux: small commands, chained together. grep -c Failed logs/auth.log counts too, but pipes work with anything.' },
    { t: 'term', c: 'pipes', title: 'Narrow it down', task: 'Now count only the failed logins from 203.0.113.7. Chain two greps and a wc: grep Failed logs/auth.log | grep 203.0.113.7 | wc -l',
      goals: [{ label: 'Count failed logins from 203.0.113.7', ran: '\\|.*\\|', out: '^4$' }],
      hint: 'Same as before, with one more | grep in the middle.', answer: 'grep Failed logs/auth.log | grep 203.0.113.7 | wc -l',
      why: 'Four of the six failures came from one address. On a real server, that is the address you would block.' },
    { t: 'term', c: 'grep', title: 'Someone knocking on the website', task: 'logs/web.log is the website’s log. Find the requests for pages that do not exist: grep 404 logs/web.log (404 means: not found).',
      goals: [{ label: 'Show the 404 lines', ran: '^grep\\b', out: '404' }],
      hint: 'grep 404 logs/web.log', answer: 'grep 404 logs/web.log',
      why: '203.0.113.7 asked for /admin, /wp-login.php and /.env, one second apart. Those are pages people often leave exposed by mistake. This is a scan, looking for an open door.' },
    { t: 'see', c: 'perms', viz: 'perms', title: 'Read, write, run', intro: 'Every file has three sets of permissions: for its owner, for its group, and for everyone else. Each set is three switches: read, write and run (x, for execute).',
      point: 'ls -l shows these as letters, like -rw-r--r--. chmod changes them, with letters (chmod +x) or numbers (chmod 600).' },
    { t: 'term', c: 'chmod', title: 'Make a script runnable', task: 'In the projects folder there is a script, scan.sh. Try to run it with ./projects/scan.sh. It will be refused. Check its permissions with ls -l projects, make it runnable with chmod +x projects/scan.sh, then run it again.',
      goals: [{ label: 'Get refused first', err: 'Permission denied', ran: 'scan\\.sh' }, { label: 'Make it runnable', mode: ['/home/learner/projects/scan.sh', 'x'] }, { label: 'Run it', out: 'Done\\. 3 services found', after: 1 }],
      hint: 'ls -l projects shows -rw-r--r-- for scan.sh: no x anywhere. chmod +x projects/scan.sh adds it.', answer: ['./projects/scan.sh', 'chmod +x projects/scan.sh', './projects/scan.sh'],
      why: 'A new file is not allowed to run until someone says so. That small rule stops a lot of accidents, and a lot of attacks.' },
    { t: 'pick', c: 'perms', q: 'ls -l shows -rw------- for passwords.txt. Who can read it?', choices: ['Everyone', 'Only its owner', 'Nobody, not even the owner'], answer: 1,
      why: 'rw- for the owner, then --- and --- for the group and everyone else. Only the owner can read or change it. That is chmod 600.' },
    { t: 'term', c: 'sudo', title: 'When you need root', task: '/etc/shadow is where Linux keeps password hashes. Try cat /etc/shadow. You will be refused. Then try it again with sudo in front.',
      goals: [{ label: 'Get refused without sudo', ran: '^cat\\b', err: 'Permission denied' }, { label: 'Read it with sudo', ran: '^sudo\\s+cat\\b', out: 'root:', after: 0 }],
      hint: 'sudo cat /etc/shadow. The practice terminal skips the password a real one would ask for.', answer: ['cat /etc/shadow', 'sudo cat /etc/shadow'],
      why: 'sudo runs one command as root, the administrator. Your own account cannot read password hashes, and that is the point. Notice it stores hashes, not passwords. More on that later.' },
    { t: 'pick', c: 'sudo', q: 'Why not just put sudo in front of every command?', choices: ['sudo is slower', 'As root, one typo or one bad script can damage the whole system. Use the least power that does the job', 'sudo only works once a day'], answer: 1,
      why: 'This is the idea of least privilege: every user and program gets only the access it needs. It limits the damage from mistakes and from attackers.' },
    { t: 'term', c: 'chmod', title: 'Lock a file down', task: 'todo.txt is readable by everyone. Make it private, so only you can read and write it: chmod 600 todo.txt. Check with ls -l todo.txt.',
      goals: [{ label: 'Make todo.txt private (-rw-------)', mode: ['/home/learner/todo.txt', '^-rw-------$'] }],
      hint: 'You need to be in your home folder (type cd), then chmod 600 todo.txt', answer: ['cd', 'chmod 600 todo.txt'],
      why: '6 = read (4) + write (2) for you, then 0 and 0 for everyone else. Use it for anything private, like keys and notes about passwords.' },
  ] },

  /* ========================================================= 4-8 */
  /* written from the official sources once their facts are checked (SOURCES.md) */
  { n: 4, title: 'Networking', video: 'cs50x_8', goal: 'How computers find and talk to each other: routers, IP addresses, ports, TCP, DNS and DHCP.', gets: 'A clear picture of what happens when you visit a website', steps: [
{ t: 'watch', vid: 'cs50x_8', start: 104, end: 643, title: 'Networks, routers and IP addresses', stops: [
    { at: 222, q: 'What is a router, the way the lecturer describes it?', choices: ['A computer whose job is to route data toward where it is going', 'A cable that plugs your laptop into the wall', 'A website that lists every computer on the internet'], answer: 0, why: 'He says a router is just a computer whose purpose in life is to route data, sending it out one wire or another.' },
    { at: 319, q: 'What does the lecturer say about the path a packet takes from Phyllis to Brian?', choices: ['It always takes the one shortest path', 'It can take many different paths, not always the shortest', 'It has to pass through every router on the internet'], answer: 1, why: 'There are so many wires and wireless links that data can travel many ways from point A to point B, and it is not even necessarily the shortest one.' },
    { at: 399, q: 'What is an IP address?', choices: ['A secret code that lets a computer log in to the internet', 'The name of a website, like harvard.edu', 'A number that uniquely identifies each computer on the internet'], answer: 2, why: 'IP, short for Internet Protocol, gives every device a unique numeric address, the way a street address lets mail find one building.' },
    { at: 502, q: 'Why is the world slowly moving from IPv4 to IPv6?', choices: ['IPv4 allows only about 4 billion addresses, and we keep adding devices', 'IPv4 addresses are not encrypted, and IPv6 addresses are', 'IPv4 only works over wires, and IPv6 works over Wi-Fi'], answer: 0, why: 'IPv4 uses 32 bits, which is roughly 4 billion addresses. With phones, laptops and smart home devices that is not enough, so IPv6 uses 128 bits.' }
  ] },
  { t: 'pick', c: 'packets', q: 'You send a photo to a friend in another city. Which picture of what happens matches the lecture?', choices: ['It goes through one cable that runs straight to your friend', 'It travels in packets, like envelopes, passed from router to router', 'It is copied to every computer until your friend finds it'], answer: 1, why: 'Data moves in packets, which the lecturer compares to envelopes. Routers pass them along, like the teaching fellows passing the envelope in the skit.' },
  { t: 'pick', c: 'packets', q: 'The lecturer calls TCP/IP a pair of protocols. What is a protocol most like?', choices: ['A password that only one side knows', 'A cable that links two computers', 'A handshake: a habit both sides know, so they understand each other'], answer: 2, why: 'A protocol is a set of conventions for how computers behave. He compares it to a handshake, a human protocol for how two people greet.' },
  { t: 'pick', c: 'ip', q: 'Each of the four numbers in an IPv4 address can be from 0 to 255. Which one could be a real IPv4 address?', choices: ['10.20.300.40', '10.20.30.40', '10.20.30', '10.20.30.40.50'], answer: 1, why: 'An IPv4 address is four numbers with dots between them, and each number is from 0 to 255. 300 is too big, and the others have the wrong count of numbers.' },
  { t: 'pick', c: 'ip', q: 'Phyllis (5.6.7.8) sends a packet to Brian (1.2.3.4). Why does she also write her own IP address on the envelope?', choices: ['So routers can bill her for the trip', 'So the packet takes the shortest path', 'So Brian knows where to send his reply'], answer: 2, why: 'Brian’s address tells the packet where to go. Phyllis adds her own address so Brian knows whom to reply to.' },

  { t: 'watch', vid: 'cs50x_8', start: 643, end: 980, title: 'Ports and TCP', stops: [
    { at: 741, q: 'Besides IP addresses, what else goes on the outside of the envelope?', choices: ['The full text of the message, so routers can read it', 'The name of the person who sent it', 'A port number that says which service it is for, like web or email'], answer: 2, why: 'Port numbers let a server tell a request for a web page apart from an email or a chat message. Port 80 means a web page.' },
    { at: 823, q: 'Phyllis has Zoom, a chat app and some browser tabs open at once. How does her computer know which app each incoming packet is for?', choices: ['Each app gets its own IP address', 'She also writes a port number for herself on the envelope', 'Routers deliver packets in the order the apps were opened'], answer: 1, why: 'Phyllis writes her IP address and a port number on the envelope. Replies come back to that port, so her computer knows which tab or app they belong to.' },
    { at: 888, q: 'Why split a big file, like a large cat photo, into several packets?', choices: ['So one big download does not block everyone else on the internet', 'Because routers can only carry small pictures', 'So the file gets encrypted along the way'], answer: 0, why: 'One huge envelope would hold up other users. Smaller pieces let lots of people use the internet at the same moment.' },
    { at: 966, q: 'Brian gets 3 of the 4 packets of a file. What lets him notice one is missing and ask for it again?', choices: ['The IP address on each packet', 'The port number on each packet', 'The sequence number on each packet, like 1 of 4'], answer: 2, why: 'Each packet is labeled with a sequence number. If one is missing, the recipient can tell the sender which ones to resend. That is how TCP guarantees delivery.' }
  ] },
  { t: 'pick', c: 'tls', q: 'You visit a site whose address starts with https://. What does the S mean, and which port is used?', choices: ['S means server, and it uses port 80', 'S means secure, and it uses port 443', 'S means secure, and it uses port 80'], answer: 1, why: 'HTTP uses port 80. HTTPS, where the S stands for secure, uses port 443, and the server scrambles (encrypts) the information to keep it secure.' },
  { t: 'pick', c: 'ports', q: 'A server gets a packet marked with port 80. What does that number tell it?', choices: ['The packet is an email', 'The packet came from a university', 'The person is asking for a web page'], answer: 2, why: 'Port numbers are standardized. Port 80 tells the server that someone is asking for a web page, not their email or something else.' },
  { t: 'pick', c: 'tcp', q: 'Which sentence matches how the lecturer splits the jobs of IP and TCP?', choices: ['IP gives each computer a unique address. TCP guarantees delivery and keeps services apart.', 'IP finds the shortest path. TCP encrypts the data.', 'IP is for email. TCP is for web pages.'], answer: 0, why: 'In his summary, IP lets us uniquely identify computers, and TCP guarantees delivery and lets one device offer many services.' },
  { t: 'pick', c: 'tcp', q: 'You download a movie. Its pieces are labeled 1 of 500, 2 of 500, and so on, but piece 37 never arrives. What happens with TCP?', choices: ['The whole movie is lost and must start over', 'Your computer sees that 37 is missing and asks for it to be sent again', 'A router guesses what piece 37 looked like'], answer: 1, why: 'The sequence numbers show which piece is missing, so the recipient can ask the sender to resend it.' },
  { t: 'see', c: 'ports', viz: 'ports', title: 'Doors on a server', intro: 'You heard that port 80 is for web pages. Here is one server with four of its doors. Tap each one.',
    point: 'Every open port is a program listening, and a way in. Defenders close the doors they do not need. In level 3, the Failed password lines were someone knocking on door 22.' },

  { t: 'watch', vid: 'cs50x_8', start: 997, end: 1313, title: 'DNS and DHCP', stops: [
    { at: 1054, q: 'What is the job of a DNS server?', choices: ['To give your device an IP address when it joins Wi-Fi', 'To translate domain names like harvard.edu into IP addresses', 'To split big files into packets'], answer: 1, why: 'DNS, the domain name system, turns names people can remember, like google.com, into the IP addresses that computers use.' },
    { at: 1105, q: 'Your phone just turned on and wants google.com, but it does not know its IP address. What does it do?', choices: ['It already has every IP address built in by Apple or Google', 'It guesses addresses until one works', 'It asks a DNS server on the local network, then writes that IP address on the envelope'], answer: 2, why: 'Devices do not come with billions of addresses built in. They ask the local network at home, on campus or at work, then put the answer on the outside of the envelope.' },
    { at: 1223, q: 'Your home DNS server is asked about a name it does not know. What happens?', choices: ['The site cannot be reached until you type its IP address', 'The question is passed up, as far as the root servers if needed, and the answer is remembered', 'Your computer has to rent the domain name first'], answer: 1, why: 'DNS is a hierarchy. If a local server does not know, the question is escalated, up to the root servers if needed, and the answer is cached (remembered) along the way.' },
    { at: 1308, q: 'What does DHCP do when you connect to a Wi-Fi network?', choices: ['It tells your device its IP address, plus the addresses of the router and DNS servers', 'It turns website names into IP addresses', 'It checks that every packet arrived'], answer: 0, why: 'Your device asks, in effect, "What is my IP address?" A DHCP server answers with your address, your router’s address and your DNS servers. That is why Wi-Fi just works.' }
  ] },
  { t: 'pick', c: 'dns', q: 'Why do we need DNS at all?', choices: ['Because IP addresses are secret and must stay hidden', 'Because routers cannot read numbers', 'Because names like google.com are much easier for people to remember than numbers'], answer: 2, why: 'It would be tedious to type IP addresses into a browser. DNS lets us use names, and it looks up the numbers for us.' },
  { t: 'pick', c: 'dns', q: 'At home, which DNS server does your laptop ask first?', choices: ['The one built into your little home router', 'A root server far away', 'The website you are trying to visit'], answer: 0, why: 'Your device asks the local network first. At home, the DNS server is built into your home router. Only if needed does the question go higher.' },
  { t: 'pick', c: 'dns', q: 'You rent the name mycatsite.com from a registrar for your new website. What else must be set up so people can reach it by name?', choices: ['Every visitor must save your IP address on their phone', 'A DNS server must know the IP address of the server with your pages', 'Your domain name needs its own port number'], answer: 1, why: 'Renting the name gives you the right to use it. Then you configure a DNS server so it knows the IP address of your server.' },
  { t: 'pick', c: 'ip', q: 'You plug a new laptop into the network at a new job. It works right away, and you never typed any addresses. Which service most likely set it up?', choices: ['DNS', 'DHCP', 'TCP'], answer: 1, why: 'Years ago people typed in their IP address, DNS server and router by hand. Now a DHCP server on the network hands out all of that automatically.' },
  { t: 'see', c: 'dns', viz: 'url', title: 'You press Enter. Then what?', intro: 'Everything from this lesson, in the order it happens when you visit a website.',
    point: 'DNS finds the address, TCP opens the connection, TLS encrypts it, and only then does HTTP ask for the page. Next level is all about that last part.' },
  { t: 'read', title: 'Seeing it for real: Wireshark', body: [
    'Wireshark is a free program that shows every packet going in and out of your own computer, one line each: where it came from, where it went, which protocol, and a short summary.',
    'A real capture has thousands of lines, so you narrow it down with a display filter. Type dns and you only see name lookups. Type http and you only see plain web traffic. Wireshark\u2019s own user guide explains how to build them.',
    'Only capture traffic on your own computer and your own network. Capturing other people\u2019s traffic without permission is the kind of access level 1 warned about.',
  ], source: { label: 'Wireshark User\u2019s Guide, 6.3 Filtering packets while viewing', url: 'https://www.wireshark.org/docs/wsug_html_chunked/ChWorkDisplayFilterSection.html' } },
  { t: 'see', c: 'wire', viz: 'filter', title: 'Filter a capture', intro: 'A short capture from a home computer, laid out the way Wireshark shows it. Try each filter.',
    point: 'You can read the plain HTTP lines word for word. After TLS starts on port 443, you cannot. That is HTTPS doing its job.' },
  { t: 'pick', c: 'wire', q: 'A capture shows thousands of packets and you only care about name lookups. What do you type in Wireshark\u2019s filter box?', choices: ['dns', 'tcp.port == 443', 'http'], answer: 0, why: 'The dns filter shows only DNS traffic: the questions about names and the answers with IP addresses.' },
  ] },
  { n: 5, title: 'How websites work', video: 'cs50x_8', video2: 'cs50cy_acc', goal: 'Requests and responses, status codes, cookies, and how logging in should really work.', gets: 'The web’s moving parts, seen in your own browser, and how passwords should be kept', steps: [
{ t: 'watch', vid: 'cs50x_8', start: 1585, end: 2124, title: 'Requests, responses and status codes', stops: [
    { at: 1716, q: 'Besides the status code, what else does the server’s response tell the browser?', choices: ['What type of content is inside, like HTML or a JPEG', 'Which other websites you visited today', 'How many people are on the site right now'], answer: 0, why: 'The response names the content type. It is a hint to the browser about what is inside, such as HTML, a JPEG, or a GIF.' },
    { at: 1813, q: 'David used curl -I to ask harvard.edu for its headers. What did the 200 in the reply mean?', choices: ['The page has moved', 'All is OK', 'The page was not found', 'The server crashed'], answer: 1, why: '200 OK is the best possible outcome. It means all is indeed OK.' },
    { at: 1925, q: 'David asked for the http:// (not secure) version of harvard.edu and got a 301. What was the server telling the browser?', choices: ['The site is closed for good', 'Try again in a few minutes', 'Go to the secure https:// address instead'], answer: 2, why: '301 means moved permanently. It is like a detour sign that says go to this other location, here the https version of the site.' },
    { at: 2027, q: 'What does a status code in the 500s usually mean?', choices: ['You typed the web address wrong', 'The page moved to a new address', 'Everything worked fine', 'Something is wrong on the server, like a bug or a crash'], answer: 3, why: '500s are really bad. They mean the server is messed up, maybe not available or crashing because of a bug.' }
  ] },
  { t: 'pick', c: 'http', q: 'You type a web address and press Enter. Which HTTP verb does your browser’s request use to ask for the page?', choices: ['POST', 'GET', 'OPEN'], answer: 1, why: 'To get a web page, the request starts with GET, followed by the path, like / for the default page.' },
  { t: 'pick', c: 'http', q: 'One server hosts websites for several different domain names. What in your request tells it which site you want?', choices: ['The host you name in the request', 'The status code', 'The content type'], answer: 0, why: 'The request names the host, just in case the server is serving websites for different domain names on the same machine.' },
  { t: 'pick', c: 'status', q: 'A joke domain sends everyone who visits it to a rival school’s website. Which status code makes that happen?', choices: ['200', '404', '301', '500'], answer: 2, why: 'safetyschool.org answers with 301 moved permanently, which sends visitors on to yale.edu.' },
  { t: 'pick', c: 'status', q: 'You visit harvard.edu/cats and the page shows 404. What happened?', choices: ['The server crashed', 'You were sent to the secure site', 'Your request worked', 'The page you asked for was not found'], answer: 3, why: '404 means file not found. Harvard has no cats page, so the server says it does not exist.' },
  { t: 'lab', c: 'devtools', title: 'See a real request in your browser', how: 'Do this in Chrome, Edge or Firefox on a computer.',
    task: 'Open any website. Press F12 (on a Mac: Cmd + Option + I) to open the developer tools, click the Network tab, then reload the page. Click the first line in the list: that is the request for the page itself. Find its status code and paste it here.',
    pastes: [{ label: 'The status code you saw' }], checks: [{ label: 'That is a status code', has: '\\b[1-5]\\d\\d\\b' }],
    skip: 'I am not on a computer right now. Skip it for later.',
    reflect: { q: 'What did it most likely say?', choices: ['200, the page loaded fine', '301, the site sent you to another address first', '404, the page was not found'], answer: -1, why: 'Any of these is a real answer. Look at the other lines too: one page load is often dozens of requests, for pictures, styles and scripts, each with its own status code.' },
    botFill: ['200'] },
  { t: 'see', c: 'cookie', viz: 'cookie', title: 'How a site remembers you', intro: 'HTTP forgets everything between requests. So how does a site know you are still logged in on the next page? With a cookie that holds a session.',
    point: 'A session cookie works like a key. Whoever holds it is you, as far as the site knows. That is why it should only travel over HTTPS, and why logging out matters.' },

  { t: 'watch', vid: 'cs50cy_acc', start: 2107, end: 2511, title: 'Two-factor authentication', stops: [
    { at: 2200, q: 'A small key fob, or an app on your phone that shows a short code, is which kind of factor?', choices: ['Knowledge, like a password you keep secret', 'Possession, something you physically have', 'A backup password you also memorize'], answer: 1, why: 'A possession factor is something you physically have, like a key fob or your own phone with a code app.' },
    { at: 2280, q: 'Some sites call two passwords "two-step". Why is that not true two-factor authentication?', choices: ['Two passwords are the same type of factor', 'Two passwords take too long to type', 'Two-factor only works on phones'], answer: 0, why: 'Two-factor means two or more fundamentally different types of factors. Two passwords are both just something you know.' },
    { at: 2398, q: 'Which way of getting one-time codes did David call more secure?', choices: ['A text message (SMS) to your phone number', 'Writing the codes down on paper', 'An app from the App Store or Google Play that talks to a server'], answer: 2, why: 'An actual app that talks directly to a server is more secure than a code that travels over the cell phone network as a text.' },
    { at: 2486, q: 'What can an attacker get by tricking your phone company into swapping your SIM?', choices: ['The passwords saved in your browser', 'The text messages meant for you, including login codes', 'Control of your phone’s face unlock'], answer: 1, why: 'Your texts are tied to the SIM. If the carrier swaps it to the attacker’s phone, your text messages go to them instead.' }
  ] },
  { t: 'pick', c: 'auth', q: 'Your phone unlocks when it sees your face. What type of factor is your face?', choices: ['Knowledge', 'Possession', 'Inherence, also called biometrics'], answer: 2, why: 'Inherence is something unique to you, like your fingerprints or your face. This is also called biometrics.' },
  { t: 'pick', c: 'auth', q: 'A stranger online learns your password, but logging in also needs a code from an app on your phone. Who could still get in?', choices: ['Anyone on the internet who has your password', 'Only someone who also gets hold of your phone', 'Nobody, not even you'], answer: 1, why: 'A possession factor narrows the threat from millions of people online to people physically near you, who would have to get your phone.' },
  { t: 'pick', c: 'auth', q: 'A site lets you pick SMS codes or a code app for two-factor. Which should you choose?', choices: ['The app, because texts can be stolen with a SIM swap', 'SMS, because texts can never be redirected', 'Either one, they are equally safe'], answer: 0, why: 'If you have a choice, prefer an app over SMS, because an attacker can trick the phone company into sending your texts to them.' },
  { t: 'pick', c: 'auth', q: 'The code on a key fob changes every few seconds. Why does the site accept the code you type?', choices: ['Any six-digit code works the first time', 'The code is also emailed to the site', 'The fob is synced with the server, so the codes match'], answer: 2, why: 'The one-time password is synchronized with a server. If your code matches the server’s code, you are let in.' },

  { t: 'watch', vid: 'cs50cy_data', start: 195, end: 712, title: 'How sites should store passwords', stops: [
    { at: 296, q: 'In David’s picture, what does the black box, the hash function, do?', choices: ['Locks the password inside a safe folder', 'Sends the password to your email', 'Takes a password in and gives a hash out'], answer: 2, why: 'A password goes into the hash function and a hash comes out. The site stores that hash, not the password.' },
    { at: 410, q: 'A simple hash gives 1 for every password that starts with A. Why is that a bad hash?', choices: ['It is too slow to compute', 'It leaks a hint: the password starts with A', 'It makes the password longer'], answer: 1, why: 'If the hash is 1, an attacker knows the password starts with A. Good hashes look weird and do not leak information.' },
    { at: 520, q: 'A hacker steals a database that stores usernames and hashes. What do they NOT get?', choices: ['The list of usernames', 'The hash values', 'The actual list of passwords'], answer: 2, why: 'With hashing, what the attacker does not have is a list of passwords, so they have more work to do.' },
    { at: 625, q: 'Alice signs up with the password "apple". After hashing it, what does the server do with "apple"?', choices: ['Throws it away and keeps only the hash', 'Saves it next to the hash, just in case', 'Emails it back to Alice'], answer: 0, why: 'The server stores Alice’s username and the hash of her password only. It throws apple away.' }
  ] },
  { t: 'pick', c: 'hash', q: 'A year later, Alice logs in with "apple". The server has no copy of "apple". How does it check her?', choices: ['It looks up "apple" in its list of saved passwords', 'It hashes what she typed with the same function and compares the hashes', 'It asks Alice for her email address instead'], answer: 1, why: 'The server repeats the same process: it runs what she typed through the same hash function and compares the result to the stored hash.' },
  { t: 'pick', c: 'hash', q: 'You are building a website and need to hash passwords. What did David say people usually do?', choices: ['Write their own hash code from scratch', 'Skip hashing to keep the site fast', 'Use a library that experts wrote and got just right'], answer: 2, why: 'Nowadays you would use a library, third-party code that someone else has written and gotten just right.' },
  { t: 'see', c: 'hash', viz: 'hash', title: 'One letter changes everything', intro: 'This page will run a real hash function, SHA-256, on three passwords. Watch what one small change does.',
    point: 'The same input always gives the same hash, and a tiny change gives a completely different one. So a site can check your password without ever keeping it.' },
  ] },
  { n: 6, title: 'How websites get attacked', video: 'cs50cy_sw', goal: 'The classic web attacks, how they work, and how sites stop them.', gets: 'Cross-site scripting, SQL injection and request forgery, understood, with the fixes', steps: [
{ t: 'watch', vid: 'cs50cy_sw', start: 1617, end: 2118, title: 'Cross-site scripting and how to stop it', stops: [
    { at: 1724, q: 'In a stored attack, what happens to the attacker’s code?', choices: ['It stays only in the attacker’s own browser', 'It is saved on the server and shown to whoever opens it later', 'It is blocked because an email cannot hold code'], answer: 1, why: 'The site saves the input, like an email in its database. When someone opens it, their browser may run code that someone else wrote and sent them.' },
    { at: 1801, q: 'Why is the less than sign (<) a worrisome character in HTML?', choices: ['It could be mistaken for the start of an HTML tag', 'It makes the web page load more slowly', 'It is not allowed inside email messages'], answer: 0, why: 'Malan says a less than sign could be mistaken for the beginning of an HTML tag, like a script tag. The greater than sign could mark the end of one.' },
    { at: 1884, q: 'What should a smart site do with user input before showing it on a page?', choices: ['Show it exactly the way the user typed it', 'Save it to a file before showing it', 'Swap risky characters like < for escape codes like &lt;'], answer: 2, why: 'This is called escaping. The browser shows a plain < sign on screen, but does not treat it as the start of a tag.' },
    { at: 2111, q: 'What does a Content-Security-Policy header with script-src tell the browser?', choices: ['Encrypt every page the site sends', 'Do not run scripts written inside the page, only ones from separate .js files', 'Hide the page’s HTML from the user'], answer: 1, why: 'It blocks inline scripts. So even if the site forgets to escape some input, a newer browser will not run a script tag that sneaks into the page.' }
  ] },
  { t: 'pick', c: 'xss', q: 'A forum saves every post and shows it to all visitors. Someone posts a script tag, and the forum does not escape posts. What kind of attack is this?', choices: ['A reflected attack, because the code only comes back through a link', 'A stored attack, because the code is saved and shown to others later', 'No attack, because forum posts are only text'], answer: 1, why: 'The code is saved on the server and then shown to other people. That is what the lecture calls a stored attack.' },
  { t: 'pick', c: 'xss', q: 'A site shows your search words back on the results page. What is the main fix the lecture gives?', choices: ['Escape characters like < and > before showing the words', 'Make the search box shorter so less fits', 'Store the search words in a database first'], answer: 0, why: 'If the site escapes dangerous characters before sending them back out, the browser shows them as plain text instead of running them.' },
  { t: 'pick', c: 'xss', q: 'A site forgot to escape one page, but it sends a Content-Security-Policy header with script-src. A script tag sneaks into that page. What should a newer browser do?', choices: ['Run it, because it is part of the page', 'Show a warning, then run it anyway', 'Refuse to run it, because inline scripts are blocked'], answer: 2, why: 'The header is an extra layer of defense. It tells the browser to only run JavaScript from separate files, not script tags inside the page.' },
  { t: 'pick', c: 'xss', q: 'Which characters did the lecture list as the main ones to escape in HTML?', choices: ['Every letter inside a script tag', '<, >, &, the double quote and the single quote', 'Only the forward slash /'], answer: 1, why: 'Malan names these five. He also says you do not need to escape the slash or the English letters in a tag name.' },
  { t: 'see', c: 'sqli', viz: 'sqli', title: 'How SQL injection works', intro: 'The next lesson is about the fix. First, the problem: a login form that glues what you type into its database question.',
    point: 'The site mixed the user\u2019s data into its own code. Every injection attack, HTML, SQL or commands, comes from that same mistake.' },

  { t: 'watch', vid: 'cs50cy_sw', start: 3289, end: 3770, title: 'Stopping SQL injection and command injection', stops: [
    { at: 3351, q: 'What is a prepared statement?', choices: ['A query the user types straight into the database', 'A backup copy of the database made every night', 'A query with placeholders, where the database fills in the user’s input and escapes it'], answer: 2, why: 'You write the query with placeholders. The database puts in the user’s input and handles escaping anything dangerous.' },
    { at: 3468, q: 'In the DELETE example, what did the prepared statement do with the single quote the attacker typed?', choices: ['It escaped it by writing two single quotes in a row', 'It deleted the whole username', 'It turned it into a question mark'], answer: 0, why: 'In SQL, a single quote is usually escaped by putting two of them in a row. Malan says that alone is enough to solve the problem.' },
    { at: 3596, q: 'After the prepared statement handles the attacker’s odd password, what is true about its quote marks?', choices: ['They are removed completely', 'They are still there, but escaped so the database does not pair them up', 'They are sent to the site owner by email'], answer: 1, why: 'The characters stay in the input, but they have been escaped, or scrubbed. The database no longer mistakes them for quotes that close the query.' },
    { at: 3699, q: 'What is command injection?', choices: ['A program running so many commands that it crashes', 'A user typing a command into a search box by mistake', 'User input passed to a system command lets an attacker start a command of their own'], answer: 2, why: 'If a program passes user input to the command line without escaping it, characters like a semicolon can end your command and start the attacker’s.' }
  ] },
  { t: 'pick', c: 'sqli', q: 'A login page builds its SQL query by pasting in whatever the user typed. What fix does the lecture recommend?', choices: ['Ask users not to type quote marks', 'Use prepared statements with ? placeholders', 'Add a longer error message'], answer: 1, why: 'With a prepared statement, the database fills in the placeholders itself and escapes anything dangerous, like single quotes.' },
  { t: 'pick', c: 'sqli', q: 'A developer plans to write their own code that doubles every single quote. What did the lecturer advise?', choices: ['Use the escaping that comes with the database or library instead', 'Good plan, security code is best written by hand', 'Skip it, since quote marks are rare in names'], answer: 0, why: 'Malan says not to reinvent wheels in security. Many people have already solved this, so use what the database or library gives you.' },
  { t: 'pick', c: 'websec', q: 'A program takes a file name from the user and passes it straight to the system function. What should the programmer do?', choices: ['Pass it in as is, since it is only a file name', 'Use eval instead of system', 'Escape the input, using the way the language provides'], answer: 2, why: 'Languages with system or eval almost always offer a way to escape user input. Read the documentation and use it.' },
  { t: 'pick', c: 'websec', q: 'What is the shared lesson behind HTML, SQL and command injection?', choices: ['Never trust user input: escape it before your software uses it', 'Only large companies need to worry about it', 'Turning off the server is the only real fix'], answer: 0, why: 'Every time you take user input, ask how to escape it properly, so you are not tricked into running a command, some SQL, or some HTML and JavaScript.' },

  { t: 'watch', vid: 'cs50cy_sw', start: 4840, end: 5297, title: 'Cross-site request forgery and CSRF tokens', stops: [
    { at: 4913, q: 'Why is a POST form with a Buy Now button not enough protection by itself?', choices: ['POST forms do not work on phones', 'JavaScript can submit the form automatically, with no click', 'A button can only be clicked once'], answer: 1, why: 'Malan says it is naive to think a button needs a human. JavaScript on the attacker’s page can submit the form for you.' },
    { at: 5024, q: 'Why is this called a cross-site request forgery?', choices: ['The request goes to Amazon from another site, and the attacker forged it', 'The attacker crosses out text on the real site', 'Two different sites share one password'], answer: 0, why: 'The user is on some other website, not amazon.com. The request has all the right information, but it was forged by the adversary.' },
    { at: 5135, q: 'What is special about a CSRF token’s value?', choices: ['It is the user’s password', 'It is the product’s ID number', 'It is randomly generated by the server'], answer: 2, why: 'The server makes a random value, puts it in its own form, and remembers it.' },
    { at: 5245, q: 'A forged request arrives without the right CSRF token. What can Amazon do?', choices: ['Buy the product anyway', 'Ignore the request and show an error', 'Ask the attacker to send the token again'], answer: 1, why: 'Since the adversary does not know the token, Amazon can ignore the request and say something went wrong.' }
  ] },
  { t: 'pick', c: 'csrf', q: 'A bad website copies a shop’s Buy Now form and adds JavaScript that submits it. The shopper is logged in to the shop in another tab. What stops the purchase?', choices: ['Using POST instead of GET', 'A random CSRF token that the shop puts in its real form and checks', 'Making the Buy Now button smaller'], answer: 1, why: 'POST alone is not enough, because JavaScript can submit the form. The shop checks for its secret random token, which the bad site does not have.' },
  { t: 'pick', c: 'csrf', q: 'Why can’t the bad website just put the right CSRF token in its copy of the form?', choices: ['Tokens are written in a secret language', 'The token is hidden inside the user’s password', 'Only the real server knows the random value it made for that user'], answer: 2, why: 'Unless the attacker has hacked the server, they have no idea what the random value is, and guessing it is very unlikely.' },
  { t: 'pick', c: 'csrf', q: 'Do you usually have to write CSRF protection from scratch?', choices: ['No, libraries often add it, but you must know the threat exists', 'Yes, every site has to invent its own', 'No, browsers block it on their own'], answer: 0, why: 'Malan says languages like Python often have libraries for this. But you have to know the threat exists and look for the solution.' },
  { t: 'read', title: 'Practice these legally', body: [
    'Every attack in this level has free, hands on labs at PortSwigger\u2019s Web Security Academy. The labs are websites built to be attacked, so practicing there is allowed.',
    'Start with the SQL injection and cross-site scripting topics. Each one has a written lesson, then labs from easy to hard. Level 8 gets you Burp Suite, the tool those labs are designed for.',
  ], source: { label: 'Web Security Academy, PortSwigger (free)', url: 'https://portswigger.net/web-security' } },
  ] },
  /* ============================================================ 7 */
  /* TryHackMe and OverTheWire, checked 2026-12-02 (SOURCES.md D and F). OverTheWire's rules forbid publishing
     credentials or reusing their level text, so this level only links out and never shows a password. */
  { n: 7, title: 'Guided labs', hands: true, docs: 'TryHackMe and OverTheWire, both checked on their own pages',
    goal: 'Practice on real machines that were built for learning, with step by step guidance.',
    gets: 'A free TryHackMe start, and your first real SSH login on OverTheWire', steps: [
    { t: 'read', title: 'Real machines, built to be practiced on', body: [
      'So far everything ran inside this page. Guided labs are the next step: real computers, run by someone else, set up on purpose for learners to explore and attack. You get permission by signing up, and the rules are clear.',
      'TryHackMe teaches in short lessons called rooms, right in your browser. Its own pages say over 650 rooms are free, and they point beginners to the Pre Security path. Some of its later paths, including parts of Cyber Security 101, need a paid plan. TryHackMe’s own blog listed Premium at about $10 a month billed yearly, or $14 month to month, in July 2026. You do not need it to start.',
      'OverTheWire is a free set of games played in a real terminal. Its Bandit game is aimed at absolute beginners. Each level hides the password to the next one somewhere on a Linux machine, and the commands you learned in levels 2 and 3 are exactly what you need.',
    ], source: { label: 'Free rooms, TryHackMe', url: 'https://tryhackme.com/free-rooms' } },
    { t: 'lab', c: 'labs', title: 'Start TryHackMe Pre Security', how: 'Do this in your browser, in another tab. Then come back here.',
      task: 'Make a free TryHackMe account, open the Pre Security path, and finish its first room. Then write the name of that room below.',
      links: [['Open Pre Security on TryHackMe', 'https://tryhackme.com/path/outline/presecurity']],
      pastes: [{ label: 'The name of the room you finished' }], checks: [{ label: 'You wrote the room name', min: 1 }],
      skip: 'I cannot do this right now. Skip it for later.',
      reflect: { q: 'How did the room go?', choices: ['Easy, I knew most of it from here', 'Some new things, I got through', 'Hard, I needed help'], answer: -1, why: 'All three are fine. Whatever felt hard is worth a second look.' },
      botFill: ['Introduction to Cyber Security'] },
    { t: 'pick', c: 'labs', q: 'You finished the networking level here and want more practice on the same idea for free. Which TryHackMe room fits?', choices: ['DNS in Detail', 'Burp Suite: Repeater', 'Search Skills'], answer: 0,
      why: 'DNS in Detail is on TryHackMe’s own list of free rooms, and it goes deeper on DNS, which you meet in the networking level.' },
    { t: 'lab', c: 'bandit', title: 'Bandit level 0: log in over SSH', how: 'Do this on your own computer. Mac or Linux: open the Terminal app. Windows 10 or 11: open PowerShell.',
      task: 'Open OverTheWire’s Bandit level 0 page. It gives the address, the port and the login for your first SSH connection. Type the command below in your own terminal, then type the password from that page when it asks (nothing shows while you type a password, that is normal). When you are in, your prompt changes. Paste that new prompt line here.',
      links: [['Open Bandit level 0', 'https://overthewire.org/wargames/bandit/bandit0.html']],
      prompts: [['The command', 'ssh bandit0@bandit.labs.overthewire.org -p 2220']], copyLabel: 'Copy command',
      pastes: [{ label: 'Paste your new prompt line' }], checks: [{ label: 'That is a Bandit prompt', has: 'bandit0@' }],
      skip: 'I cannot use a terminal on a computer right now. Skip it for later.',
      reflect: { q: 'What did -p 2220 do in that command?', choices: ['Told SSH to use port 2220 instead of its usual port 22', 'Set the password to 2220', 'Picked level 2220 of the game'], answer: 0, why: 'SSH normally uses port 22. This server listens for players on port 2220 instead, so you name the door.' },
      botFill: ['bandit0@bandit:~$'] },
    { t: 'pick', c: 'bandit', q: 'You solve Bandit level 5. A friend asks you to post the password for level 6 online. What do you do?', choices: ['Post it, it is only a game', 'Don’t. OverTheWire’s rules ask players never to publish the passwords', 'Post it with a spoiler warning'], answer: 1,
      why: 'The games only work if people find the answers themselves, and the rules say so. Share hints about which command to look at, never the password.' },
    { t: 'pick', c: 'labs', q: 'Why are TryHackMe and OverTheWire fine to attack, when a random website is not?', choices: ['They are owned by schools', 'Their owners built them for this and give you permission when you sign up', 'Nobody checks what happens there'], answer: 1,
      why: 'Permission is the whole difference. The owner set these machines up for practice and the rules say what you may do.' },
  ] },

  /* ============================================================ 8 */
  /* Juice Shop, Burp and Docker facts checked 2026-12-02 (SOURCES.md C and E; Docker's own license page).
     The Juice Shop companion guide is CC BY-NC-ND: link to it, never adapt its text. */
  { n: 8, title: 'Your own lab', hands: true, video: 'ps_proxy', video2: 'ps_repeater',
    goal: 'Run a deliberately vulnerable website on your own computer, and look at it the way a tester does.',
    gets: 'OWASP Juice Shop running in Docker, and Burp Suite reading its traffic', steps: [
    { t: 'read', title: 'A lab that is yours', body: [
      'The safest place to practice web attacks is a website you run yourself, on your own computer, that was built to be broken. OWASP Juice Shop is exactly that: a fake online shop full of real kinds of security holes. It is free, open source (MIT license), and one of OWASP’s flagship projects.',
      'You run it with Docker, which keeps it in its own sealed box. Docker’s own license page says Docker Desktop is free for personal use and for education. When you stop the box, Juice Shop is gone, and nothing was installed into your system.',
      'Juice Shop keeps a Score Board of its challenges, and the board itself is hidden. Finding it is the first challenge.',
    ], source: { label: 'OWASP Juice Shop, official project page', url: 'https://owasp.org/www-project-juice-shop/' } },
    { t: 'lab', c: 'docker', title: 'Install Docker Desktop', how: 'Do this on your own computer.',
      task: 'Install Docker Desktop from Docker’s official page, and start it. Then, in your terminal, run docker --version and paste what it prints.',
      links: [['Get Docker (official)', 'https://docs.docker.com/get-started/get-docker/']],
      prompts: [['Check it works', 'docker --version']], copyLabel: 'Copy command',
      pastes: [{ label: 'Paste what docker --version printed' }], checks: [{ label: 'That is Docker answering', has: 'docker version' }],
      skip: 'I cannot install anything right now. Skip it for later.', botFill: ['Docker version 28.0.1, build 068a01e'] },
    { t: 'lab', c: 'juice', title: 'Run Juice Shop', how: 'Do this on your own computer, with Docker Desktop running.',
      task: 'Run the command below. The first time, it downloads Juice Shop first, so give it a minute. Once it has started, open http://localhost:3000 in your browser. Paste the name of the shop, from the top of the page or the browser tab.',
      prompts: [['The command, from Juice Shop’s own instructions', 'docker run --rm -p 127.0.0.1:3000:3000 bkimminich/juice-shop']], copyLabel: 'Copy command',
      links: [['Juice Shop on GitHub (official)', 'https://github.com/juice-shop/juice-shop']],
      pastes: [{ label: 'The shop’s name' }], checks: [{ label: 'That is Juice Shop', has: 'juice shop' }],
      skip: 'I cannot run Docker right now. Skip it for later.', botFill: ['OWASP Juice Shop'] },
    { t: 'pick', c: 'docker', q: 'The command says -p 127.0.0.1:3000:3000. Why 127.0.0.1?', choices: ['It makes Juice Shop run faster', 'Only your own computer can reach it, not other devices on your Wi-Fi', 'It gives Juice Shop internet access'], answer: 1,
      why: '127.0.0.1 always means this computer. Juice Shop is full of holes on purpose, so you do not want anyone else on your network reaching it.' },
    { t: 'lab', c: 'juice', title: 'Find the hidden Score Board', how: 'Do this in Juice Shop, at http://localhost:3000.',
      task: 'The Score Board is not linked anywhere in the shop. Look at the addresses of the pages you can reach (they all start with http://localhost:3000/#/ ) and think about what the Score Board’s address might be. When you find it, paste its full address here. If you get stuck, the official companion guide has hints.',
      links: [['Juice Shop companion guide (official)', 'https://pwning.owasp-juice.shop/companion-guide/latest/part1/challenges.html']],
      pastes: [{ label: 'The Score Board’s address' }], checks: [{ label: 'That looks like the Score Board', has: 'localhost:3000/#/score-?board' }],
      skip: 'I cannot do this right now. Skip it for later.',
      reflect: { q: 'Was hiding the page a good way to protect it?', choices: ['Yes, nobody can find a page that is not linked', 'No, a hidden address is not protection. Anyone who guesses it gets in'], answer: 1, why: 'Hiding is not the same as locking. Real protection is checking who is asking, every time. Security people call hiding things "security through obscurity".' },
      botFill: ['http://localhost:3000/#/score-board'] },
    { t: 'watch', vid: 'ps_proxy', start: 4, end: 135, title: 'See the traffic with Burp Proxy', nocode: true, stops: [
      { at: 46, q: 'What does the Open browser button give you?', choices: ['Your normal browser, with all your saved logins', 'Burp’s own browser, already set up to send its traffic through Burp', 'A browser that blocks every website'], answer: 1, why: 'Burp’s browser is pre-configured, so there is nothing to set up. Use it for testing and keep your normal browser for normal life.' },
      { at: 75, q: 'With Intercept on, the page does not load. Why?', choices: ['The website is down', 'Burp is holding the request so you can study or change it before it goes on', 'Burp blocked the site for safety'], answer: 1, why: 'The request is held on the Intercept tab until you press Forward.' },
      { at: 120, q: 'Intercept is off now. Where can you still see every request and response?', choices: ['Nowhere, they are gone', 'The Proxy HTTP history tab', 'Only in the browser’s address bar'], answer: 1, why: 'HTTP history records all traffic through Burp Proxy, even with interception off. Most of the time that is the easier way to work.' } ] },
    { t: 'lab', c: 'burp', title: 'Watch Juice Shop talk', how: 'Do this on your own computer, with Juice Shop running.',
      task: 'Download Burp Suite Community Edition, which PortSwigger gives away for free. Open it, press Open browser, and visit http://localhost:3000 in Burp’s browser. Click around the shop. Then open Proxy, HTTP history, click any request to localhost, and paste its first line here (it starts with GET or POST).',
      links: [['Burp Suite Community Edition (official, free)', 'https://portswigger.net/burp/communitydownload']],
      pastes: [{ label: 'The first line of a request' }], checks: [{ label: 'That is the first line of an HTTP request', has: '^\\s*(GET|POST|PUT|DELETE|PATCH|OPTIONS|HEAD)\\s+\\S+\\s+HTTP/' }],
      skip: 'I cannot install anything right now. Skip it for later.',
      reflect: { q: 'What are the three parts of that first line?', choices: ['The method, the path, and the HTTP version', 'The password, the user, and the port', 'The date, the time, and the size'], answer: 0, why: 'For example GET /rest/products HTTP/1.1: what to do, which thing, and which version of HTTP.' },
      botFill: ['GET /rest/products/search?q= HTTP/1.1'] },
    { t: 'watch', vid: 'ps_repeater', start: 6, end: 123, title: 'Send a request again, changed, with Repeater', nocode: true, note: 'This video is from 2020, so Burp looks a little different now. The idea is the same.', stops: [
      { at: 34, q: 'What is Burp Repeater for?', choices: ['Saving a website to your computer', 'Sending one request again and again, changing it each time', 'Repeating a video'], answer: 1, why: 'Repeater lets you resend an individual request, change it, and send it again.' },
      { at: 120, q: 'You change a request in Repeater and press Send. Where does the server’s answer show?', choices: ['In the response panel on the right', 'In a new browser tab', 'Nowhere, Repeater only sends'], answer: 0, why: 'The request is on the left, the response on the right. Change, send, compare: that is how testers learn how a site reacts.' } ] },
    { t: 'read', title: 'Where to go from here', body: [
      'You now have the setup testers use every day: a target you are allowed to test, and a proxy that shows every request. From here, two free official places to keep going.',
      'PortSwigger’s Web Security Academy, made by the people behind Burp Suite, says it is 100% free. It has written lessons and live labs for every attack in level 6, and its labs are built to be attacked.',
      'Juice Shop’s own Score Board. Each challenge has a difficulty in stars. Work through the one star challenges first, with the companion guide open for hints.',
    ], source: { label: 'Web Security Academy, PortSwigger', url: 'https://portswigger.net/web-security' } },
  ] },

  /* ============================================================ 9 */
  { n: 9, title: 'Small projects', docs: 'the logs from level 3, and real Python',
    goal: 'Write small programs that do real security work: read a log, find the attacker, write a report.',
    builds: 'a log analyzer and a security report, in Python', steps: [
    { t: 'read', title: 'Why small projects', body: [
      'Knowing what a tool does is useful. Being able to build a small one yourself shows you understand what is happening underneath, and it is the kind of proof that stands out when you look for work.',
      'Bash first: you already chained commands together with pipes. Then Python, a language security people use every day to automate boring work, like reading thousands of log lines.',
      'The Python here really runs, right in this page, and real checks test what you write. If Python is new to you, Harvard’s free CS50P course is the best next step.',
    ] },
    { t: 'term', c: 'bash', title: 'A one-line report', task: 'Save the number of failed logins into a file called report.txt, using > to send the output into a file: grep Failed logs/auth.log | wc -l > report.txt. Then cat report.txt.',
      goals: [{ label: 'report.txt holds the count, 6', file: ['/home/learner/report.txt', '^6\\s*$'] }, { label: 'Read it back', ran: '^cat\\b', out: '^6$', after: 0 }],
      hint: '> means: put the output in this file instead of on the screen. Be in your home folder first (type cd).', answer: ['cd', 'grep Failed logs/auth.log | wc -l > report.txt', 'cat report.txt'],
      why: 'That is a tiny report generator in one line. A script is just lines like this saved in a file, so it runs again tomorrow without retyping.' },
    { t: 'write', c: 'py', title: 'Count the failed logins',
      prompt: 'The variable log holds some lines from auth.log, as a list.\n\nWrite code that counts the lines containing "Failed password" and prints the number.\n\nThere are 3 in this list, so your code should print 3.',
      starter: 'log = [\n    "Accepted password for learner from 192.168.1.20",\n    "Failed password for root from 203.0.113.7",\n    "Failed password for root from 203.0.113.7",\n    "Failed password for admin from 198.51.100.23",\n]\n\n# count the failed logins, then print the count\n',
      check: `lines = [l.strip() for l in out.splitlines() if l.strip()]
assert lines, "Print the count. Nothing was printed yet."
assert lines[-1] == "3", "There are 3 failed logins in this list. Your code printed " + lines[-1] + "."`,
      hints: ['Start with count = 0 before a for loop over log.', 'Inside the loop: if "Failed password" in line: count = count + 1', 'print(count) goes after the loop, not inside it.'],
      solution: 'log = [\n    "Accepted password for learner from 192.168.1.20",\n    "Failed password for root from 203.0.113.7",\n    "Failed password for root from 203.0.113.7",\n    "Failed password for admin from 198.51.100.23",\n]\n\ncount = 0\nfor line in log:\n    if "Failed password" in line:\n        count = count + 1\nprint(count)' },
    { t: 'pick', c: 'py', q: 'Your loop prints 1, 2, 3 on three lines instead of just 3. What is the likely mistake?', choices: ['print(count) is inside the loop', 'count starts at 1', 'The list is too long'], answer: 0,
      why: 'Indented lines run once per item. Move print back to the left edge so it runs once, after the loop.' },
    { t: 'write', c: 'report', title: 'Find the noisiest address',
      prompt: 'Write a function top_attacker(lines). It looks at every line containing "Failed password", takes the address after the word "from", and returns the address that appears the most.\n\nTip: line.split() cuts a line into words. The address is the word right after "from".',
      starter: 'def top_attacker(lines):\n    counts = {}\n    # for each failed line, find the address and add 1 to its count\n\n    # return the address with the biggest count\n\n\nlog = [\n    "Failed password for root from 203.0.113.7 port 40112",\n    "Failed password for admin from 198.51.100.23 port 33410",\n    "Failed password for root from 203.0.113.7 port 40114",\n    "Accepted password for learner from 192.168.1.20 port 51122",\n]\nprint(top_attacker(log))\n',
      check: `assert 'top_attacker' in globals() and callable(top_attacker), "Define a function called top_attacker."
t1 = ["Failed password for root from 203.0.113.7 port 1", "Failed password for a from 198.51.100.23 port 2", "Failed password for root from 203.0.113.7 port 3"]
assert top_attacker(t1) == "203.0.113.7", "With 203.0.113.7 failing twice and 198.51.100.23 once, it should return 203.0.113.7. It returned " + repr(top_attacker(t1)) + "."
t2 = ["Accepted password for maya from 192.0.2.50 port 1", "Accepted password for maya from 192.0.2.50 port 2", "Failed password for x from 198.51.100.9 port 3"]
assert top_attacker(t2) == "198.51.100.9", "Only count the Failed password lines. Accepted logins are not attacks. It returned " + repr(top_attacker(t2)) + "."`,
      hints: ['words = line.split(), then words.index("from") + 1 is where the address sits.', 'counts[ip] = counts.get(ip, 0) + 1 keeps a running count.', 'max(counts, key=counts.get) gives the key with the biggest count.'],
      solution: 'def top_attacker(lines):\n    counts = {}\n    for line in lines:\n        if "Failed password" in line:\n            words = line.split()\n            ip = words[words.index("from") + 1]\n            counts[ip] = counts.get(ip, 0) + 1\n    return max(counts, key=counts.get)\n\n\nlog = [\n    "Failed password for root from 203.0.113.7 port 40112",\n    "Failed password for admin from 198.51.100.23 port 33410",\n    "Failed password for root from 203.0.113.7 port 40114",\n    "Accepted password for learner from 192.168.1.20 port 51122",\n]\nprint(top_attacker(log))' },
    { t: 'project', c: 'report', title: 'A security report',
      prompt: 'Build a short report from the log in LOG.\n\nPrint these lines, in this order:\n1. Failed logins: (the number)\n2. Addresses: (how many different addresses failed)\n3. Then, for each address that failed 3 or more times, a line: Block? (the address)\n\nFor this log that is:\nFailed logins: 6\nAddresses: 2\nBlock? 203.0.113.7',
      starter: 'LOG = """Accepted password for learner from 192.168.1.20 port 51122 ssh2\nFailed password for root from 203.0.113.7 port 40112 ssh2\nFailed password for root from 203.0.113.7 port 40114 ssh2\nFailed password for root from 203.0.113.7 port 40116 ssh2\nFailed password for admin from 198.51.100.23 port 33410 ssh2\nFailed password for root from 203.0.113.7 port 40120 ssh2\nFailed password for test from 198.51.100.23 port 33502 ssh2"""\n\nlines = LOG.splitlines()\n# your report\n',
      check: `got = [l.strip() for l in out.splitlines() if l.strip()]
assert len(got) >= 3, "Print at least 3 lines: Failed logins, Addresses, and one Block? line. You printed " + str(len(got)) + "."
assert got[0] == "Failed logins: 6", "Line 1 should be exactly: Failed logins: 6  You printed: " + got[0]
assert got[1] == "Addresses: 2", "Line 2 should be exactly: Addresses: 2  You printed: " + got[1]
assert got[2:] == ["Block? 203.0.113.7"], "Only 203.0.113.7 failed 3 or more times, so the only Block? line is: Block? 203.0.113.7  You printed: " + " / ".join(got[2:])`,
      hints: ['Make counts = {} and fill it the same way as top_attacker.', 'Failed logins is the sum of all counts: sum(counts.values()). Addresses is len(counts).', 'Loop over counts.items() and print a Block? line when the count is 3 or more.'],
      solution: 'LOG = """Accepted password for learner from 192.168.1.20 port 51122 ssh2\nFailed password for root from 203.0.113.7 port 40112 ssh2\nFailed password for root from 203.0.113.7 port 40114 ssh2\nFailed password for root from 203.0.113.7 port 40116 ssh2\nFailed password for admin from 198.51.100.23 port 33410 ssh2\nFailed password for root from 203.0.113.7 port 40120 ssh2\nFailed password for test from 198.51.100.23 port 33502 ssh2"""\n\nlines = LOG.splitlines()\ncounts = {}\nfor line in lines:\n    if "Failed password" in line:\n        words = line.split()\n        ip = words[words.index("from") + 1]\n        counts[ip] = counts.get(ip, 0) + 1\n\nprint("Failed logins: " + str(sum(counts.values())))\nprint("Addresses: " + str(len(counts)))\nfor ip, n in counts.items():\n    if n >= 3:\n        print("Block? " + ip)' },
  ] },
];

/* Extra quick questions that bring a skill back in review. */
const REVIEWS = [
  { t: 'pick', c: 'where', q: 'What does ~ stand for in a Linux path?', choices: ['The top folder, /', 'Your home folder', 'The folder above'], answer: 1, why: '~ is your home folder, like /home/learner.' },
  { t: 'pick', c: 'look', q: 'Which shows hidden files too?', choices: ['ls -l', 'ls -a', 'ls'], answer: 1, why: '-a means all, including names that start with a dot. -l shows details.' },
  { t: 'pick', c: 'grep', q: 'grep failed auth.log prints nothing, but the log has Failed password lines. Why?', choices: ['grep matches exactly, and failed is not Failed', 'The log is empty', 'grep needs sudo'], answer: 0, why: 'grep is case sensitive. Use the exact word, or grep -i to ignore case.' },
  { t: 'pick', c: 'pipes', q: 'What does the | in grep Failed auth.log | wc -l do?', choices: ['Saves the output to a file', 'Sends what grep prints into wc', 'Runs both commands at the same time on the file'], answer: 1, why: 'The pipe feeds one command’s output into the next command as its input.' },
  { t: 'pick', c: 'chmod', q: 'Which makes a script runnable?', choices: ['chmod +x script.sh', 'chmod 600 script.sh', 'sudo script.sh'], answer: 0, why: '+x adds the run (execute) permission. 600 is read and write for you only, with no run.' },
  { t: 'pick', c: 'perms', q: 'What is 755 in letters?', choices: ['rwxr-xr-x', 'rw-r--r--', 'rwx------'], answer: 0, why: '7 = 4 + 2 + 1 = rwx for the owner. 5 = 4 + 1 = r-x for group and everyone else.' },
  { t: 'pick', c: 'rules', q: 'Who can give permission to test a website?', choices: ['Anyone with an account on it', 'The owner of the system, in writing', 'Nobody, testing is always illegal'], answer: 1, why: 'Authorized testing is legal and is a real job. The authorization has to come from whoever owns the system.' },
];

/* no video here is a coding lesson, so none gets Code Lab's type-along Python box */
for (const L of BANK) for (const st of L.steps) if (st.t === 'watch') st.nocode = true;

const LEVELS = BANK.slice();

/* ======================================================================
   Credentials a learner can aim for after this course, from each
   provider's own page, checked on SOURCES_CHECKED. Re-open the page before
   editing an entry. `kind` is the provider's own word for what you get.
   ====================================================================== */
const CERTS_CHECKED = SOURCES_CHECKED;
const CERTS = [
  { key: 'cs50_cyber', name: 'CS50\u2019s Introduction to Cybersecurity', by: 'Harvard (CS50)', kind: 'Free certificate',
    gives: 'A free CS50 Certificate if you score at least 70% on each of the course\u2019s problems and on its final project. A paid, verified certificate from edX is a separate option.',
    cost: 'Free to take. Submitting work for feedback needs a free edX account.',
    time: 'Five lectures with problems, and a final project. The current run of the course ends 30 June 2027.',
    level: 'Beginners',
    fit: 'Levels 4 to 6 here are built on its lectures, so you have already seen a lot of it.', after: [4, 5, 6],
    url: 'https://cs50.harvard.edu/cybersecurity/' },
  { key: 'google_cyber', name: 'Google Cybersecurity Professional Certificate', by: 'Google, on Coursera', kind: 'Certificate',
    gives: 'A professional certificate from Google that you can share with employers.',
    cost: '$49 a month in the US and Canada, after a 7 day free trial. Coursera says most learners finish for less than $300, and offers financial aid.',
    time: 'Self paced',
    level: 'No experience required',
    fit: 'A longer, job focused course. Everything here gives you a head start on it.', after: [1, 2, 3, 4, 5, 6],
    url: 'https://grow.google/certificates/cybersecurity/' },
  { key: 'isc2_cc', name: 'Certified in Cybersecurity (CC)', by: 'ISC2', kind: 'Certification',
    gives: 'An entry level certification from ISC2, after you pass its exam.',
    cost: 'The exam is U.S. $199, plus a $50 yearly fee once you pass. The free One Million program closed to new sign ups on May 20, 2026.',
    time: 'Your study time, then one exam',
    level: 'ISC2 calls it its foundational cybersecurity qualification',
    fit: 'It fits after levels 1 to 6 here.', after: [1, 2, 3, 4, 5, 6],
    url: 'https://www.isc2.org/certifications/cc' },
  { key: 'comptia_secplus', name: 'CompTIA Security+', by: 'CompTIA', kind: 'Certification',
    gives: 'A certification from CompTIA, after you pass its exam. The newest version (SY0-801) launched on November 17, 2026, and the older SY0-701 retires on June 11, 2027.',
    cost: 'Paid. CompTIA shows the exam voucher price on its own site, and it changes by country. Check there before you buy.',
    time: 'Months of study for most beginners, then one exam',
    level: 'Harder than the others here',
    fit: 'Aim for this after the whole course and some real practice in the labs.', after: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    url: 'https://www.comptia.org/en-us/certifications/security/v8/' },
];

return { VIDEOS, CONCEPTS, GLOSSARY, WORKED, REVIEWS, LEVELS, CERTS, CERTS_CHECKED };
})();
