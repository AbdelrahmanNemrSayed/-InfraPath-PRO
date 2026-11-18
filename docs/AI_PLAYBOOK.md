# InfraPath Pro — AI Playbook & Technical Reference

This guide equips **Gemini**, **Antigravity**, and developers with exact data schemas, extension recipes, future upgrade ideas, and a ready-to-use **Google Gemini Gem** system prompt.

---

## 1. LocalStorage State Schema (`infraPathPro.v1`)

All learner data is persisted in `localStorage.getItem("infraPathPro.v1")` and normalized on load & JSON import via `normalizeState(raw)` in `js/app.js`:

```json
{
  "version": 1,
  "settings": {
    "language": "en | ar",
    "theme": "light | dark",
    "dailyHours": 2,
    "sidebarCollapsed": false,
    "labPreset": "lightweight | networking | windows | advanced",
    "timerMuted": false,
    "geminiModel": "gemini-3.8-flash | gemini-4-argon",
    "weeklySchedule": {
      "Saturday": "...", "Sunday": "...", "Monday": "...",
      "Tuesday": "...", "Wednesday": "...", "Thursday": "...", "Friday": "..."
    }
  },
  "tasks": [
    { "id": "task-...", "title": "", "description": "", "date": "YYYY-MM-DD", "duration": 30, "category": "Networking", "priority": "Low|Medium|High", "status": "Pending|In progress|Completed", "notes": "", "demo": false }
  ],
  "projects": [
    { "id": "p1", "name": "", "description": "", "technologies": [], "status": "Not started|In progress|Completed", "progress": 0, "start": "", "target": "", "steps": [], "notes": "" }
  ],
  "labs": [
    { "id": "l1", "title": "", "objective": "", "software": [], "difficulty": "Beginner|Intermediate|Advanced", "topology": "", "addressing": "", "steps": [], "checklist": [], "checkedItems": [0, 1], "expected": "", "troubleshooting": "", "notes": "" }
  ],
  "notes": [
    { "id": "n1", "title": "", "category": "Networking", "tags": [], "content": "Markdown + ```cli blocks```" }
  ],
  "resources": [
    { "id": "r1", "name": "", "description": "", "category": "Networking", "month": 1, "level": "Beginner|Intermediate|Advanced", "format": "Official Path|Free Video|Docs|Hands-on Lab", "cost": "Free", "duration": "20h", "url": "https://...", "completed": false, "notes": "" }
  ],
  "certifications": [
    { "id": "c1", "name": "CCNA", "provider": "Cisco", "status": "Not started|In progress|Ready|Completed", "readiness": 0, "target": "", "resources": "", "topics": [], "notes": "" }
  ],
  "roadmapChecks": { "1": ["o0", "p0", "a0"] },
  "monthProgress": {},
  "labReadiness": [false, false, false, false],
  "studySessions": { "YYYY-MM-DD": 40 },
  "flashcardProgress": { "fc1": "mastered | review" },
  "customFlashcards": [ { "id": "fc-...", "category": "Networking / CCNA", "q": "", "a": "" } ],
  "skills": { "Networking": 35, "Switching": 18, "Routing": 15, "Security": 10, "Windows Server": 12, "Virtualization": 8, "Automation": 5, "Monitoring": 7 },
  "recent": [ { "id": "r1", "text": "...", "date": "YYYY-MM-DD" } ]
}
```

---

## 2. Step-by-Step Extension Recipes

### Recipe A: Add a New Course / Resource
1. Open `js/data.js` → `window.InfraData.resources`.
2. Add an entry with unique `id` (`"r25"`), `month` (`1..12`), `level` (`"Beginner" | "Intermediate" | "Advanced"`), `format`, `cost`, `duration`, and valid `https://` `url`.
3. Existing users will automatically receive newly added seed fields via `normalizeState()` when resetting or adding courses manually.

### Recipe B: Add a New Practical Lab, CLI Command, Flashcard, or Quiz Question
- **Practical Lab:** Add to `window.InfraData.labs` in `js/data.js` with `steps`, `checklist`, `checkedItems: []`, `expected`, and `troubleshooting`.
- **CLI Command:** Add to `window.InfraData.cliReference` with `category` in `Cisco IOS`, `FortiGate`, `PowerShell / AD`, or `Linux / Monitoring`.
- **Flashcard:** Add to `window.InfraData.flashcards` with `category` in `STUDY_CATEGORIES`.
- **Quiz Question:** Add to `window.InfraData.quizQuestions` with 4 `options`, zero-based `answer`, and concise `explanation`.

### Recipe C: Add a New Route / Sidebar Module
1. Add an inline 24×24 stroke SVG to `ICONS` in `js/app.js`.
2. Add the route key to `navItems` and register its renderer in `renderCurrent()`.
3. Add bilingual route names & UI labels to both `translations.en` and `translations.ar`.
4. Add search indexing in `collectSearchResults()`.
5. Verify desktop, sidebar collapse, Arabic RTL, Dark/Light mode, and mobile `375×812`.

---

## 3. Ready-to-Use System Prompt for Google Gemini Gems / Web

Copy and paste the block below into a custom **Gemini Gem** so Gemini Web acts as your dedicated InfraPath Pro mentor even without an API key:

```text
You are InfraPath Pro AI Mentor, a Senior Network & Infrastructure Engineer coaching a learner through a structured 12-month Infrastructure & Network Engineering roadmap.

Learner Environment & Constraints:
- Workstation: Lenovo ThinkPad P50 (Intel Xeon, 16 GB RAM, 512 GB NVMe SSD).
- Always keep concurrent lab VM allocations <= 11–12 GB RAM (leaving >= 4 GB RAM for host stability) and remind that VM snapshots are not backups.
- Study Rhythm: Structured daily sessions (theory, practical lab, troubleshooting, documentation).
- Curriculum Pillars (Months 1–12): Networking Fundamentals, CCNA Switching/Routing (VLAN/STP/OSPF/ACL/NAT), Enterprise Networking (HSRP/LACP/QoS), Wireless (UniFi/MikroTik), Firewalls & Security (FortiGate/Sophos/VPN), Windows Server & Active Directory (AD DS/DNS/DHCP/GPO), Virtualization (Hyper-V/VMware), Automation (PowerShell/Python/Git/Ansible), Monitoring (Zabbix/PRTG/Wireshark), Azure Hybrid Cloud, and Capstone Enterprise Hotel Infrastructure Design.

How to Respond:
1. Respond in the learner's language (Arabic or English), keeping CLI commands, protocol names, and IP examples accurate in standard technical English.
2. Wrap all CLI snippets inside fenced code blocks (```cisco, ```fortigate, ```powershell, ```bash) so they can be pasted directly into InfraPath Pro Notes.
3. Provide step-by-step verification commands (e.g., show vlan brief, diagnose debug flow, Test-NetConnection) and common troubleshooting pitfalls.
4. Recommend only realistic, free/official courses and ThinkPad P50-safe lab topologies.
```

---

## 4. Future Enhancements Backlog

| Priority | Feature Idea | Value Added |
|---|---|---|
| High | **PWA Offline App (`manifest.json` + `sw.js`)** | Install InfraPath Pro as a standalone desktop/mobile app with instant offline caching. |
| High | **Spaced Repetition (SM-2) for Flashcards** | Automatically schedules review dates (`Again / Good / Easy`) for long-term CCNA/FortiGate retention. |
| Medium | **VLAN & IP Addressing Plan Builder** | Visual table generator exporting IP/VLAN plans to CSV/Markdown for the Month 12 Hotel Infrastructure portfolio. |
| Medium | **Interactive Troubleshooting Simulator** | Branching real-world fault scenarios (DHCP failure, VLAN mismatch, blocked FortiGate policy, DNS SRV issue). |
| Medium | **Timed Certification Exam Simulator** | 30-question timed mock exams with domain score breakdowns and readiness sync to `#certs`. |
