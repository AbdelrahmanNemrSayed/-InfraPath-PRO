# InfraPath Pro — Complete Technical & Functional Documentation

> **Document Version:** 2.0 (Post-Modularization & Multi-Platform PWA Release)  
> **Repository Root:** `f:\Infrastructure-Roadmap`  
> **Verified Git Commit:** `c9514d1` (`feat: modular architecture, security hardening, PWA multi-platform support, and automated test suites`)  
> **Companion Documents:** See `documentation/PROJECT_STRUCTURE.md`, `documentation/DATABASE_DOCUMENTATION.md`, `documentation/API_DOCUMENTATION.md`, `documentation/INSTALLATION_GUIDE.md`, and `documentation/DEVELOPMENT_ROADMAP.md`.

---

## 1. Project Overview

### 1.1 Project Identity
- **Name:** **InfraPath Pro**
- **Type:** Offline-first, cross-platform, bilingual (**English LTR + Arabic RTL**) Single-Page Web Application (SPA) and installable Progressive Web App (PWA) backed by a hardened local Python server.
- **Primary Goal:** Provide a unified command center, learning management system, and practical engineering toolkit that guides a learner through a structured **12-month Infrastructure & Network Engineer roadmap** (480 planned study hours) while respecting realistic lab workstation limits.

### 1.2 Core Capabilities (Implemented)
1. **12-Month Curriculum & Milestone Tracker** covering Networking Fundamentals, CCNA Switching & Routing, Enterprise Networking, Wireless, Network Security, FortiGate & Sophos, Windows Server & Active Directory, Virtualization, PowerShell/Python/Ansible Automation, Monitoring (Zabbix/PRTG/Wireshark), Azure Hybrid Cloud, and a Capstone Hotel Infrastructure Integration Project.
2. **Daily Task Manager & Editable 7-Day Weekly Planner** with status/category filtering, completion tracking, and dynamic study block scaling.
3. **Portfolio Projects & Practical Labs Workspaces** (8 seeded projects with status/progress auto-sync + 8 seeded hands-on labs with topologies, IP plans, expected outcomes, troubleshooting scenarios, and persistent interactive checklists).
4. **ThinkPad P50 Lab Environment Manager** tailored for **Intel Xeon · 16 GB RAM · 512 GB NVMe SSD**, featuring a persistent 4-point virtualization readiness checklist, interactive RAM/storage presets, and host safety guidance (keeping active VMs ≤ 11–12 GB RAM, leaving ≥ 4 GB for host OS).
5. **Engineer Toolkit (`#toolkit`):** Offline **IPv4 Subnet / CIDR / Equal-Split Calculator**, searchable **CLI Quick Reference** (16 copy-ready commands across Cisco IOS, FortiGate, PowerShell/AD, and Linux/Monitoring), and interactive **3D Flip Flashcards + Multiple-Choice Quick Quiz**.
6. **Upgraded Technical Knowledge Base (`#notes`):** Full note reader modal with syntax-styled dark CLI code blocks, one-click code copy, and Markdown (`.md`) export.
7. **12-Month Curated Course & Resource Catalog (`#resources`):** 23 free/official courses and vendor docs filterable by Month (`1–12`), Category, Level, and keyword, with a completion progress bar.
8. **Certification Readiness Tracker (`#certs`)** and **Analytics & Telemetry (`#analytics`)** featuring weighted progress metrics, monthly bar chart, editable skill proficiency bars, a **12-week (84-day) Study Activity Heatmap**, JSON/CSV exports, and printable reports.
9. **Topbar Focus Timer + Study Streak + Smart Next Action** banner.
10. **Gemini AI Mentor (`#aiDrawer`):** Context-aware study coach powered by **Gemini Interactions API (`gemini-3.8-flash`)** via `server.py`, with 1-click Save as Note / Add as Task and an **Offline Gemini Web Prompt Copy** fallback that works without any API key.

### 1.3 Target Audience
- Aspiring and junior **Network Engineers, Systems Administrators, and Infrastructure Engineers** following a self-paced 12-month practical roadmap on a single workstation (`ThinkPad P50`, 16 GB RAM).
- Bilingual English/Arabic technical learners needing native RTL UI paired with accurate English CLI syntax.

### 1.4 High-Level Technology Summary
- **Frontend:** Pure HTML5, CSS3 (Custom Properties + Logical Properties), Vanilla ES6+ JavaScript organized into 8 zero-build namespace modules (`window.InfraData` + `window.InfraApp`).
- **Persistence:** Browser `localStorage` (`infraPathPro.v1`) with automatic safety snapshots (`infraPathPro.v1.autobackup`) and ephemeral `sessionStorage` for optional session API keys.
- **PWA / Multi-Platform:** `manifest.webmanifest`, `sw.js` (Service Worker), PNG/Apple icons, Windows Desktop App Mode launcher (`Launch-InfraPath.bat`), and Capacitor config (`capacitor.config.json`).
- **Backend Proxy:** Python 3.13 standard library (`server.py` — zero third-party packages).
- **AI Integration:** Google Gemini Interactions API (`gemini-3.8-flash` default, `gemini-4-argon`, `gemini-3.5-flash-lite`).

---

## 2. Project Structure

Full directory and file-by-file details are maintained in `documentation/PROJECT_STRUCTURE.md`. Summary of repository layout (27 active project files excluding `.git` internals and `__pycache__`):

| Category | Files | Role |
|---|---|---|
| **Core Web Shell & Styles** | `index.html` (100L), `css/main.css` (711L) | SPA/PWA shell, NOC / Tech Slate tokens, RTL/LTR & mobile bottom nav |
| **Core JS Modules (`js/`)** | `data.js` (215L), `i18n.js` (565L), `domain.js` (343L), `store.js` (403L), `timer.js` (198L), `ai.js` (301L), `views.js` (1,053L), `app.js` (966L) | Static seeds, EN/AR i18n, pure domain engines, storage/normalization, timer, AI mentor, 13 view renderers, orchestrator |
| **Backend & Security** | `server.py` (388L), `.gitignore` (13L) | Hardened local HTTP server, security headers, CSRF guard, rate limiter, Gemini Interactions API proxy |
| **PWA & Multi-Platform** | `manifest.webmanifest`, `sw.js`, `favicon.ico`, `assets/icons/*.png` (3 PNGs), `Launch-InfraPath.bat`, `launch-infrapath.ps1`, `capacitor.config.json` | Offline caching, installable PWA (Windows/Android/iOS), Windows standalone launcher, Capacitor readiness |
| **Automated Tests** | `tests/test_server.py` (162L), `tests/test_core.mjs` (162L) | 8 Python HTTP/security tests + 6 Node.js core logic/i18n tests |
| **AI & Repo Docs** | `GEMINI.md`, `.agents/rules/infrapath-guidelines.md`, `docs/AI_PLAYBOOK.md`, `README.md`, `PROJECT_COMPLETE_DOCUMENTATION.md`, `documentation/*.md` | Developer & AI agent handover guides, workspace rules, system prompts |

### Component Relationships
- **`index.html`** loads `js/data.js` → `js/i18n.js` → `js/domain.js` → `js/store.js` → `js/timer.js` → `js/ai.js` → `js/views.js` → `js/app.js` synchronously in dependency order.
- **`js/app.js`** instantiates `timerCtrl`, `aiCtrl`, and `views`, owns the global event delegation listeners, synchronizes sidebar/bottom nav/breadcrumb state on `hashchange`, and wires browser lifecycle events (`online`, `offline`, `beforeinstallprompt`, `serviceWorker`).
- **`js/ai.js`** communicates over loopback HTTP with `server.py` (`/api/gemini/status` and `/api/gemini/chat`), which forwards authenticated requests to Google's `v1beta/interactions` endpoint.

---

## 3. Technologies & Dependencies

| Layer | Technology / API | Verified Version / Standard | Purpose & Architectural Rationale |
|---|---|---|---|
| **Markup** | HTML5 (`<dialog>`, semantic landmarks, ARIA) | Living Standard | Native accessible modal dialogs (`showModal`), skip link, PWA/iOS meta tags. |
| **Styling** | CSS3 (Custom Properties, Grid, Flexbox, `color-mix()`, Logical Properties, `env(safe-area-inset-*)`) | Modern CSS | Zero-framework NOC design system with symmetric LTR/RTL and iPhone/Android safe-area support. |
| **Client Language** | Vanilla JavaScript (ES6+ IIFE namespace modules) | Browser ES2022+ | Zero build step, instant load (< 50 ms), works on `http://`, `https://`, PWA, Capacitor, and `file://`. |
| **Browser Web APIs** | `localStorage`, `sessionStorage`, `ServiceWorker`, `CacheStorage`, `Web Audio API`, `Clipboard API`, `FileReader`, `Blob/URL`, `AbortController`, `matchMedia` | Standard Web APIs | Offline persistence, offline asset caching, zero-asset audio chime, clipboard copy, JSON/CSV/MD exports, fetch timeout. |
| **Backend Runtime** | Python 3 Standard Library (`http.server`, `urllib.request`, `json`, `threading`, `collections`, `pathlib`, `functools`) | `Python 3.13.14` | Zero `pip` dependencies; eliminates supply-chain bloat while providing hardened local hosting and API proxying. |
| **AI External API** | Google Gemini Interactions API (`POST /v1beta/interactions`) | `Api-Revision: 2026-05-20` (`gemini-3.8-flash`) | Stateful multi-turn AI mentor with system instructions and learner context injection. |
| **Test Runners** | Python `unittest` + Node.js `node:test` & `node:vm` | `Python 3.13.14`, `Node.js v24.21.0` | Zero-dependency automated regression suite (14 tests total, < 1 s runtime). |
| **Desktop Packaging** | PowerShell + Batch (`Launch-InfraPath.bat`) + Chromium/Edge `--app` | Windows 10/11 | Lightweight standalone desktop window without Electron's ~250 MB RAM footprint. |
| **Mobile Wrapper Ready** | Capacitor configuration (`capacitor.config.json`) | Config v5/v6 compatible | Pre-configured `com.infrapath.pro` wrapper ready for Android/iOS store packaging if needed. |
| **Third-Party Frameworks / npm Packages** | **None (`0` runtime packages)** | N/A | Deliberate zero-dependency offline-first engineering policy. |

---

## 4. Pages & Screens Documentation

### 4.0 Global Persistent Shell (`index.html`, `js/app.js`, `js/timer.js`, `js/ai.js`)
Present across every route:
- **Skip Link (`#skipLink`):** Keyboard accessibility jump to `#mainContent`.
- **Offline Status Banner (`#offlineBanner`):** Automatically shown when `navigator.onLine === false`.
- **Collapsible Sidebar (`#sidebar`):** Brand mark (`IP InfraPath PRO`), 13 navigation links (`#navList`), desktop collapse toggle (`#sidebarCollapse`, persists to `settings.sidebarCollapsed`), mobile slide-in drawer + `#sidebarOverlay`.
- **Sticky Topbar (`.topbar`):** Mobile hamburger (`#mobileMenu`), Global Cross-Module Search (`#globalSearch` with `/` shortcut & live dropdown `#globalSearchResults`), PWA Install button (`#installAppBtn`, shown when `beforeinstallprompt` fires), **Focus Timer** pill & popover (`#timerButton` / `#timerPopover`), **Gemini AI Mentor** button (`#aiButton`), Dark/Light theme toggle (`#themeToggle`), Notifications status button (`#notificationButton`), and Profile shortcut (`#profileButton` → `#settings`).
- **Breadcrumb (`#breadcrumb`):** Clickable `InfraPath Pro / <Current Page>`.
- **Mobile Bottom Navigation Bar (`#mobileBottomNav`, `<= 760px`):** 5 thumb-reachable buttons (`Home`, `Roadmap`, `Tasks`, `Toolkit`, `Menu`).
- **Slide-Over Gemini Drawer (`#aiDrawer` + `#aiOverlay`):** Accessible from any screen without losing route context.
- **Shared Modal Dialog (`<dialog id="appDialog">`):** Hosts all creation/edit forms, Lab Guide, Note Reader, and custom confirmation prompts. Close (`#dialogClose`) and Cancel (`#dialogCancel`) use `type="button"` so HTML5 `required` never blocks dismissal.

---

### 4.1 All 13 Application Views (`js/views.js` + `js/app.js`)

| # | Route | View Name | Primary Function | Key UI Elements, Controls & Forms | Responsible Files | Connected Pages |
|---|---|---|---|---|---|---|
| 1 | `#dashboard` | **Dashboard** | Executive overview & next-step command center | **Smart Next Action** banner (dynamic priority CTA), 4 stat cards (Overall Progress %, Current Month, Completed Tasks `X/Y`, Study Streak days), Today's Tasks checklist (inline checkboxes), Progress Ring + Completed Projects ratio, Weekly Objectives preview (first 5 days), Upcoming Milestones preview (3 months). Buttons: `Engineer Toolkit`, `+ Add task`, `Daily Tasks`, `Weekly Planner`, `Learning Roadmap`. | `views.js` (`dashboard`), `domain.js` (`overallProgress`, `calculateStreak`, `getSmartNextAction`), `app.js` | Links to `#tasks`, `#planner`, `#roadmap`, `#projects`, `#labs`, `#toolkit` |
| 2 | `#roadmap` | **Learning Roadmap** | 12-month interactive curriculum tracker (480h) | 12 collapsible `.month-card` accordions (`data-toggle-month`). Each header displays Month #, bilingual title, study hours, and live `%` progress bar. Expanded body shows checkable **Learning objectives**, **Practical exercises**, and **Project & assessment** checkboxes (`data-roadmap-month` / `data-roadmap-key`), plus read-only **Topics** list. | `views.js` (`roadmap`), `data.js` (`roadmap`), `domain.js` (`monthProgress`), `app.js` | Updates `#dashboard` current month/progress and `#analytics` monthly bar chart |
| 3 | `#tasks` | **Daily Tasks** | Daily study block manager | Header `+ Add task` button; toolbar with live search (`#taskSearch`), status filter (`#taskStatus`), and dynamic category filter (`#taskCategory`); completion badge (`X% complete`); task rows with completion checkbox (`data-toggle-task`), Edit (`✎`), and Delete (`×`). Modal form: `title`, `description`, `date`, `duration` (5–480 min), `category`, `priority`, `status`, `notes`. | `views.js` (`tasks`, `taskList`, `taskForm`), `domain.js` (`taskStats`, `validateEntity`), `app.js` | Updates `#dashboard` Today list/streak and `#analytics` hours & heatmap |
| 4 | `#planner` | **Weekly Planner** | 7-day study rhythm visualizer & editor | Header `Edit schedule` button; 7-column grid (`Saturday`–`Friday`) highlighting today's card (`.today` + `Today` badge), daily focus text, and dynamic minute blocks (`25% / 35% / 25% / 15%` of `settings.dailyHours * 60`). Modal form edits all 7 day strings. | `views.js` (`planner`), `app.js` (`editPlanner`) | Reads `settings.dailyHours` from `#settings`; displays summary on `#dashboard` |
| 5 | `#projects` | **Projects** | Implementation portfolio tracker | Header `+ Add project` button; 3-column responsive card grid showing status pill, title, description, tech tags, progress bar, `% complete`, Edit (`✎`), and Delete (`×`). Modal form auto-syncs `status` ↔ `progress` live (`100%` ↔ `Completed`, `>0%` ↔ `In progress`, `0%` ↔ `Not started`). | `views.js` (`projects`, `projectForm`), `store.js`, `app.js` | Feeds `#dashboard` (`Projects completed`, Overall Progress 25%) and `#analytics` |
| 6 | `#labs` | **Practical Labs** | Hands-on infrastructure lab workspace (8 labs) | Header `+ Add lab` button; lab card grid with difficulty badge (`Beginner`/`Intermediate`/`Advanced`), objective, software tags, live checklist progress bar (`done/total`), **Open Lab Guide** (`›`), **Edit Lab** (`✎`), and **Delete** (`×`). Lab Guide modal displays topology, IP plan, numbered steps, **interactive persistent checkboxes** (`data-lab-check-id`), expected results, and troubleshooting scenarios + direct `Edit lab` button. | `views.js` (`labs`, `labGuideHtml`, `labForm`), `data.js` (`labs`), `app.js` | Referenced by `#dashboard` Smart Next Action and Global Search |
| 7 | `#labenv` | **My Lab Environment** | ThinkPad P50 (16 GB RAM / 512 GB NVMe) lab capacity guide | **Virtualization Readiness** card (4 persistent checkboxes + `X/4` badge); **Lab Presets** card (4 clickable presets: `Lightweight` 2GB, `Networking` 4GB, `Windows Server` 7GB, `Advanced` 12GB) with live RAM headroom & host warning callout; **Recommended VM Allocations** table (Windows Server, Windows Client, Linux, Firewall VM). | `views.js` (`labenv`), `i18n.js` (`LAB_PRESETS`), `app.js` | Selected preset injected into `#aiDrawer` live context |
| 8 | `#toolkit` | **Engineer Toolkit** | 3-in-1 offline engineering utilities | Segmented tab bar (`data-toolkit-tab`): **1) IPv4 Subnet Calculator** (IP input, `/0–/32` CIDR select, 8 result stat tiles, Class/RFC1918 scope, binary breakdown box, `÷2`/`÷4`/`÷8` equal subnet split table, `Copy summary`); **2) CLI Quick Reference** (search + platform filter + 16 terminal code cards with `Copy`); **3) Flashcards & Quick Quiz** (mode toggle, category filter, mastery bar, 3D flip card, Prev/Flip/Next, `Needs review` / `Mastered`, `+ Add flashcard` modal; or 12-question interactive multiple-choice Quiz with instant green/red validation, explanation box, score & Restart). | `views.js` (`toolkit`, `subnetCalc`, `cliReference`, `studyDeck`, `flashcardForm`), `domain.js` (`computeSubnet`, `computeSubnetSplit`), `data.js`, `app.js` | Linked from `#dashboard` header & Smart Next Action; indexed in Global Search |
| 9 | `#notes` | **Notes & Knowledge** | Personal technical runbooks & CLI snippets | Header `+ Add note` button; toolbar (`#noteSearch`, `#noteCategory` across 12 categories); note cards with preview, `#tags`, **Read note** button, **Export `.md`** (`⬇`), Edit (`✎`), and Delete (`×`). Note Reader modal parses fenced ```` ``` ```` blocks (and auto-detects plain multi-line CLI commands) into dark terminal blocks with per-block `Copy`, `Copy all`, `Export .md`, and `Edit`. | `views.js` (`notes`, `noteCards`, `formatNoteContentHtml`, `noteForm`), `store.js` (`exportNoteMarkdown`), `app.js` | Receives 1-click `Save as Note` replies from `#aiDrawer` |
| 10 | `#certs` | **Certifications** | Vendor exam readiness tracker (6 certs) | 3-column card grid (CCNA, CCNP Enterprise, Fortinet, Azure Admin, Virtualization, Zabbix/PRTG) showing provider tag, status pill, topic tags, readiness `%` bar, target date, and Edit (`✎`). Modal auto-syncs `status` ↔ `readiness`. | `views.js` (`certs`, `certForm`), `data.js` (`certifications`), `app.js` | Contributes 15% weight to `overallProgress()` and exported in CSV |
| 11 | `#resources` | **Resources** | 12-month curated free course & docs catalog (23 items) | Header `+ Add course / resource` button; overall completion progress bar (`X/23 courses completed`); toolbar with keyword search (`#resourceSearch`), **Month filter (`1–12`)**, Category filter, and Level filter (`Beginner`/`Intermediate`/`Advanced`); cards with Month/Level/Category/Format/Duration badges, `Open resource` external link (`rel="noopener noreferrer"`), Complete toggle (`✓`/`○`), and Delete (`×`). | `views.js` (`resources`, `resourceCards`, `resourceForm`), `data.js` (`resources`), `app.js` | Maps directly to Months 1–12 in `#roadmap` |
| 12 | `#analytics` | **Analytics & Reports** | Progress telemetry, exports & printable summary | Header export buttons (`Export JSON`, `Export CSV`, `Print report`); 4 summary KPI cards (Overall Progress, Task Completion, Project Avg, Study Hours = Tasks + Focus Timer); 2-column grid with **Monthly Progress** 12-bar chart and **Skills Development** bars (`Update skills` modal); full-width **Study Activity Heatmap** (last 12 weeks / 84 days, 5 intensity levels, hover date/minutes tooltips). | `views.js` (`analytics`), `domain.js`, `store.js` (`exportJSON`, `exportCSV`), `app.js` | Aggregates data from `#roadmap`, `#tasks`, `#projects`, `#certs`, and Focus Timer |
| 13 | `#settings` | **Settings** | Preferences, data safety, PWA install & Gemini config | 4 cards: **1) Preferences** (Language EN/AR, Theme Light/Dark, Daily study hours 1–12); **2) Data Safety** (LocalStorage usage meter `KB / 5,000 KB`, `Backup JSON`, `Restore JSON`, conditional `Undo last Reset/Restore` auto-backup button, `Reset data`); **3) Multi-Platform Install** (standalone status pill, Windows/iOS instructions, conditional `Install Now` button); **4) Gemini AI Integration** (live status pill, model selector, optional session API key input, `Save AI settings`, `Check status`, `Copy Gem Prompt`). | `views.js` (`settings`), `store.js`, `ai.js`, `app.js` | Applies globally to every screen, `#aiDrawer`, `#planner`, and `#tasks` |

---

## 5. Features & Functionalities

| Feature | How It Works (Step-by-Step) | Data Dependencies | Responsible Files | Inputs / Outputs |
|---|---|---|---|---|
| **Weighted Progress Engine** | `monthProgress(m)` computes `checked / (objectives + practical + assessment)` independently for each month 1–12. `overallProgress()` computes `round(monthAvg*0.40 + projectAvg*0.25 + taskRate*0.20 + certAvg*0.15)`. | `state.roadmapChecks`, `state.projects`, `state.tasks`, `state.certifications`, `InfraData.roadmap` | `js/domain.js`, `js/views.js` | In: state + roadmap · Out: integer `0..100` |
| **Smart Next Action** | Evaluates learner state in strict priority: (1) highest-priority pending task today → (2) first `In progress` project → (3) first lab with incomplete checklist → (4) first roadmap month `<100%` → (5) Quick Quiz fallback. | `state.tasks`, `state.projects`, `state.labs`, `state.roadmapChecks` | `js/domain.js`, `js/views.js` | In: state · Out: actionable card + route/lab CTA |
| **Focus Timer & Study Logging** | Persistent `setInterval` in topbar (`25m Focus`, `30m Theory`, `40m Lab`, `20m Review`, `5m Break`) survives route transitions. On completion (or `+ Log Xm now`), non-break minutes add to `state.studySessions[localIso()]`, play Web Audio two-tone sine chime (unless muted), and refresh Dashboard/Analytics. | `state.studySessions`, `state.settings.timerMuted` | `js/timer.js`, `js/app.js` | In: preset/click · Out: logged minutes, chime, updated streak & heatmap |
| **Study Streak & 12-Week Heatmap** | `dayActivityMinutes(date)` sums `studySessions[date]` + durations of `Completed` tasks dated `date`. `calculateStreak()` walks backwards day-by-day from today (or yesterday if today is still 0). Heatmap renders 84 cells across 5 intensity tiers (`0`, `1–29`, `30–59`, `60–119`, `120+` min). | `state.studySessions`, `state.tasks` | `js/domain.js`, `js/views.js` | In: state · Out: streak `{count, activeToday}` + 84-cell grid |
| **IPv4 Subnet / CIDR Calculator** | Uses unsigned 32-bit bitwise operations (`>>> 0`) to calculate Network ID, Broadcast, First/Last usable hosts (handling RFC 3021 `/31` and `/32`), Subnet Mask, Wildcard, RFC 1918/Class scope, dotted binary breakdown, and `÷2`/`÷4`/`÷8` equal subnet tables. | Stateless pure functions + `toolkitState` | `js/domain.js`, `js/views.js`, `js/app.js` | In: IPv4 string + CIDR `0..32` · Out: subnet object + split rows + clipboard summary |
| **CLI Reference & Notes Code Blocks** | CLI tab filters 16 vendor commands by platform/keyword with 1-click copy. Note Reader parses fenced ```` ``` ```` blocks (and auto-detects raw CLI lists) into dark monospace blocks with per-block copy and `.md` download. | `InfraData.cliReference`, `state.notes` | `js/views.js`, `js/store.js`, `js/app.js` | In: filter/note · Out: rendered code blocks, clipboard text, `.md` file |
| **Flashcards & Quick Quiz** | Merges 16 seeded flashcards + `state.customFlashcards`; 3D CSS flip (`rotateY(180deg)`), persisted `mastered`/`review` status. Quiz runs 12 seeded MCQs with immediate answer lock, color feedback, explanation, and final score. | `InfraData.flashcards`, `InfraData.quizQuestions`, `state.customFlashcards`, `state.flashcardProgress` | `js/views.js`, `js/app.js` | In: card interactions / quiz answers · Out: mastery progress, quiz score |
| **Cross-Module Global Search** | Shortcut `/` focuses `#globalSearch`. `collectSearchResults()` searches modules, Subnet/Quiz shortcuts, CLI commands, roadmap months, tasks, projects, labs, notes, certifications, and resources (top 10 results). Clicking navigates and pre-populates target view filter or opens Lab Guide. | Full `state` + `InfraData` + `i18n` | `js/domain.js`, `js/app.js` | In: search string · Out: dropdown items + navigation |
| **Bilingual EN/AR & RTL Engine** | 409 matched keys in `translations.en` and `translations.ar`. Canonical values stay English in storage and translate on render via `t()`. Toggles `<html lang="ar" dir="rtl">`, flips directional icons (`.flip-rtl`), and shifts logical CSS layout seamlessly. | `state.settings.language` | `js/i18n.js`, `css/main.css`, `js/app.js` | In: language toggle · Out: full LTR/RTL localized UI |
| **Auto-Backup, Import & Export** | Exports full `infraPathPro.v1` JSON or UTF-8 BOM CSV. Before `Reset data` or `Restore JSON`, writes `infraPathPro.v1.autobackup` enabling 1-click Undo. Import enforces `<= 2 MB` size limit, JSON schema validation, and deep sanitization via `normalizeState()`. | Entire `state` | `js/store.js`, `js/app.js` | In: state or `.json` file · Out: downloaded files or normalized state |
| **Gemini AI Mentor** | Builds live context summary (`buildContext()`), calls `POST /api/gemini/chat` with 45s timeout and stateful `previousInteractionId`, renders formatted CLI replies with 1-click Save as Note / Add as Task. Falls back gracefully to **Copy prompt for Gemini Web** when no API key is present. | Live `state`, `server.py`, optional `sessionStorage` key | `js/ai.js`, `server.py`, `js/app.js` | In: prompt + context · Out: AI response, saved Note/Task, or clipboard prompt |
| **Offline PWA & Multi-Platform Install** | `sw.js` precaches 16 core assets (`infrapath-pro-v2`), serves network-first with cache fallback offline, bypasses `/api/*`. Captures `beforeinstallprompt` for 1-click Install button; listens to `online`/`offline` events for live `#offlineBanner`. | `manifest.webmanifest`, `sw.js`, `assets/icons/*` | `sw.js`, `js/app.js`, `index.html` | In: browser network/install events · Out: standalone installable offline app |

---

## 6. Database Documentation

InfraPath Pro is **local-first** and does not require a server-side RDBMS. All user data is stored client-side in browser `localStorage` under key `infraPathPro.v1` (with automatic safety backup in `infraPathPro.v1.autobackup`, ephemeral API key in `sessionStorage["infraPathPro.geminiSessionKey"]`, and static curriculum seeds in `js/data.js`).

> **Complete schema tables, column types, constraints, ER diagram, normalization rules, and backup/recovery specs are documented in full in [`documentation/DATABASE_DOCUMENTATION.md`](documentation/DATABASE_DOCUMENTATION.md).**

---

## 7. API Documentation

The local backend (`server.py` on `http://127.0.0.1:4173`) exposes two JSON API endpoints:
- **`GET /api/gemini/status`**: Returns `{ serverMode, configured, defaultModel, allowedModels }` (`200 OK`).
- **`POST /api/gemini/chat`**: Validates same-origin/CSRF (`403`), enforces 20 req/60s rate limit (`429`), validates payload & message bounds (`400`), forwards request with `system_instruction` + `previous_interaction_id` to `POST https://generativelanguage.googleapis.com/v1beta/interactions` (`Api-Revision: 2026-05-20`, default model `gemini-3.8-flash`), and returns `{ text, interactionId, model }` (`200 OK`) or structured upstream error (`502`).

> **Full request/response payloads, headers, error codes, and upstream Interactions API contracts are documented in [`documentation/API_DOCUMENTATION.md`](documentation/API_DOCUMENTATION.md).**

---

## 8. Authentication & Security

### 8.1 Authentication, Accounts & Sessions
- **User Accounts / Login:** **None implemented.** InfraPath Pro is currently a single-user, local-first personal workstation application; no usernames, passwords, OAuth tokens, or RBAC roles exist.
- **Session State:**
  - `localStorage["infraPathPro.v1"]` persists learner data locally in the browser profile.
  - Optional `sessionStorage["infraPathPro.geminiSessionKey"]` stores a temporary user-supplied Gemini API key in browser tab RAM only and is automatically cleared when the tab closes.

### 8.2 Implemented Security Controls
| Threat Vector | Mitigation Implemented | Location |
|---|---|---|
| **API Key Exposure in Frontend / Git** | `GEMINI_API_KEY` is read server-side from OS environment or `.env.local`; `.gitignore` excludes `.env*`; `server.py` blocks `/.env*` with HTTP `404`. | `server.py`, `.gitignore` |
| **Cross-Site Request Forgery (CSRF) / Drive-By API Quota Theft** | `is_allowed_origin()` rejects `Sec-Fetch-Site: cross-site` and any `Origin` not matching `http://127.0.0.1:<port>`, `http://localhost:<port>`, or `http://[::1]:<port>` with `403 FORBIDDEN_ORIGIN`. | `server.py` |
| **API Abuse / Runaway Loops** | `SlidingWindowRateLimiter` caps `POST /api/gemini/chat` at `20` requests per `60` seconds per client IP (`429` + `Retry-After`). | `server.py` |
| **XSS / HTML Injection** | All user-provided strings rendered into HTML templates pass through `esc()` (`& < > " '`); CSS class suffixes validated against allowlists via `safeClass()`; external links sanitized via `safeUrl()` blocking `javascript:`/`data:` URIs. | `js/i18n.js`, `js/views.js`, `js/store.js` |
| **Clickjacking / MIME Sniffing / Script Injection** | `server.py` sends `Content-Security-Policy` (`script-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`. | `server.py` |
| **Sensitive File Disclosure** | `_is_blocked_path()` returns `404` for dotfiles (`.env*`, `.git`, `.agents`), `server.py`, `*.py`/`*.pyc`, `docs/`, `tests/`, `__pycache__/`, `GEMINI.md`, `README.md`, launchers, and `capacitor.config.json`. | `server.py` |
| **Malicious / Oversized Backups & Inputs** | `importJSON` enforces `MAX_IMPORT_BYTES` (2 MB); `normalizeState()` clamps array lengths, string lengths, and numeric bounds; `validateEntity()` validates form inputs with inline `.form-error-banner` feedback. | `js/store.js`, `js/domain.js`, `js/app.js` |
| **Windows Port Hijacking** | `InfraPathServer` sets `allow_reuse_address = os.name != "nt"` to prevent Windows `SO_REUSEADDR` silent double-binding on port 4173. | `server.py` |

### 8.3 Residual Security Risks & Notes
1. **No Multi-User Auth:** Because `server.py` binds to `127.0.0.1`, it is safe for local single-user operation, but **must not** be exposed directly to a public network (`HOST=0.0.0.0`) without adding authentication and TLS.
2. **`style-src 'unsafe-inline'` in CSP:** Currently allowed because a few view templates use inline `style="..."` (e.g., progress bar `width:${pct}%`).
3. **Unencrypted `localStorage`:** Data in `localStorage` is plaintext within the local OS user's browser profile (standard for offline client-side apps).
4. **Documentation Folder Exposure:** `documentation/` and `PROJECT_COMPLETE_DOCUMENTATION.md` are newly added Markdown docs not yet listed in `server.py`'s `BLOCKED_TOP_DIRS`/`BLOCKED_FILES`.

---

## 9. UI/UX Documentation

### 9.1 Visual Design System (**NOC / Tech Slate**)
Defined via CSS Custom Properties in `css/main.css`:

| Token | Light Mode (`:root`) | Dark Mode (`[data-theme="dark"]`) | Usage |
|---|---|---|---|
| `--bg` | `#f1f5f9` | `#070d19` | Page canvas (with subtle radial primary glow) |
| `--surface` | `#ffffff` | `#0f172a` | Cards, sidebar, topbar, modals, drawer |
| `--surface-2` | `#f8fafc` | `#152136` | Subtle inner panels, search input, table headers |
| `--surface-3` | `#e9eff6` | `#1e2d45` | Tags, progress tracks, heatmap empty cells |
| `--text` | `#0f172a` | `#e2e8f0` | Primary typography |
| `--muted` | `#52637a` | `#94a3b8` | Secondary captions, labels, metadata |
| `--border` | `#dbe4ef` | `#1e2f47` | Hairline borders & dividers |
| `--primary` / `--primary-2` | `#0284c7` / `#0ea5e9` | `#0ea5e9` / `#38bdf8` | NOC Cyan-Blue brand primary & buttons |
| `--cyan` | `#06b6d4` | `#22d3ee` | Gradients, progress bars, AI spark |
| `--emerald` | `#059669` | `#10b981` | Active timer, completed states, streak badges |
| `--warning` / `--danger` | `#f59e0b` / `#ef4444` | `#f59e0b` / `#ef4444` | Warnings, offline banner, destructive actions |
| `--code-bg` / `--code-text` | `#0b1324` / `#e2e8f0` | `#050a14` / `#e2e8f0` | Terminal CLI code blocks & binary subnet view |

### 9.2 Typography
- **LTR Primary Font:** `Inter, "Segoe UI", Arial, sans-serif`
- **RTL Arabic Font:** `"Segoe UI", Tahoma, Arial, sans-serif`
- **Monospace CLI / IP Font:** `"Cascadia Code", Consolas, "Courier New", monospace`

### 9.3 Shared UI Components & Controls
- **17 Uniform Inline SVG Icons** (`ICONS` in `js/i18n.js`, `24×24` stroke geometry).
- **Form Controls:** Standardized `40px` height across text inputs and `<select>` (`padding: 8px 12px; line-height: 22px;` ensuring vertical centering and single native arrow).
- **Status Pills & Semantic Toasts:** Color-adapted for both Light and Dark modes (`.pill-high`, `.pill-medium`, `.pill-low`, `.pill-success`, `.pill-info`; `.toast-success`, `.toast-error`, `.toast-info`).
- **Accessibility:** Keyboard skip link (`.skip-link`), `:focus-visible` outlines, `aria-current="page"`, `aria-expanded`, `role="tablist"`/`role="tab"`, `role="alert"` inline form error banners, and `@media (prefers-reduced-motion: reduce)`.
- **Print Stylesheet:** `@media print` hides sidebar, topbar, mobile nav, drawer, toasts, and action buttons for clean Analytics/Progress printing.

### 9.4 Responsive Breakpoints & Supported Devices
| Breakpoint | Target Devices | Layout Adaptations |
|---|---|---|
| **`> 1100px`** | Desktop & Laptop (verified `1280×800`) | Fixed collapsible sidebar (`248px` ↔ `74px`), 4-column stat/subnet grids, 3-column card grids, 2-column dashboard/analytics grids. |
| **`<= 1100px`** | Tablets (verified `768×1024`) | 2-column stats & card grids, single-column dashboard & roadmap details. |
| **`<= 760px`** | Small Tablets & Large Phones | Off-canvas slide-in sidebar drawer (left in LTR, right in RTL), **fixed 5-item Mobile Bottom Navigation Bar** (`#mobileBottomNav`), `env(safe-area-inset-*)` padding for iOS/Android notches, single-column card/form grids. |
| **`<= 480px`** | Smartphones (verified `375×812`) | Compact icon-only `#aiButton` & `#installAppBtn`, hidden `/` kbd badge & notification icon, stacked page headers, full-width toast notifications above bottom nav, `0px` horizontal overflow in both LTR and RTL. |

---

## 10. AI Integrations & External Services

### 10.1 Google Gemini Interactions API
- **Service:** Google Gemini API (`https://generativelanguage.googleapis.com/v1beta/interactions`).
- **Role:** Powers the context-aware **Gemini AI Mentor** (`#aiDrawer`) for networking/security explanations, ThinkPad P50-safe lab generation, troubleshooting guidance, and course/flashcard suggestions.
- **Supported Models:** `gemini-3.8-flash` (default), `gemini-4-argon` (deep reasoning), `gemini-3.5-flash-lite` (fast).
- **Integration Files:** `server.py` (proxy, auth header `x-goog-api-key`, `Api-Revision: 2026-05-20`, rate limiting, response extraction) and `js/ai.js` (context builder, 45s timeout fetch, drawer UI, 1-click Save as Note/Task).
- **Operational Requirements:** Active internet connection + `GEMINI_API_KEY` (via environment/`.env.local` or temporary session key in Settings).
- **Zero-Key Offline Mode:** Always available via `Copy prompt for Gemini Web` and `Copy Gem Prompt` (no external network call required).
- **Usage Limits:** Local proxy enforces 20 req/60s and 8,000-char prompt bounds; upstream Google AI tier quotas depend on the user's API account.

### 10.2 External Educational Links (`js/data.js` → `resources[]`)
23 curated read-only external hyperlinks (`target="_blank" rel="noopener noreferrer"`) to official vendor/free learning portals: Cisco Networking Academy, Cisco Skills for All, Jeremy's IT Lab, Professor Messer, Practical Networking, Cisco Design Guides, Ubiquiti UniFi Help, MikroTik Docs, Fortinet Training Institute, Sophos Training, Microsoft Learn (AZ-800, PowerShell, Hyper-V, AZ-104, Azure Architecture), Broadcom/VMware Docs, Python Docs, Ansible Docs, Zabbix Docs, Paessler PRTG, Wireshark Docs, and Diagrams.net. No API calls or credentials are exchanged with these sites.

---

## 11. Installation & Configuration

Complete step-by-step instructions for local web launch, Windows Desktop Standalone App (`Launch-InfraPath.bat`), Android/iOS PWA installation, `.env.local` configuration, automated test execution, and production deployment (static CDN, serverless proxy, Capacitor) are provided in [`documentation/INSTALLATION_GUIDE.md`](documentation/INSTALLATION_GUIDE.md).

**Quick Start:**
```powershell
python -u server.py          # Starts http://127.0.0.1:4173
# Or double-click Launch-InfraPath.bat on Windows for standalone App Mode
```

---

## 12. Errors, Known Issues & Unverified Items

### 12.1 Known Limitations & Minor Improvement Opportunities
1. **No Server-Side Multi-Device Sync:** Data lives in browser `localStorage`; moving between devices currently requires `Backup JSON` → `Restore JSON`.
2. **`documentation/` Not Yet in `server.py` Blocklist:** Because no application code was modified during this documentation task, `documentation/` and `PROJECT_COMPLETE_DOCUMENTATION.md` are not yet added to `BLOCKED_TOP_DIRS`/`BLOCKED_FILES` in `server.py`.
3. **Inline Styles & CSP:** `style-src 'unsafe-inline'` remains in CSP due to dynamic inline width styles (e.g., `style="width:${pct}%"`) in `js/views.js`.
4. **Full `#view` Re-render on State Change:** `renderCurrent()` replaces `#view.innerHTML`; fast for typical personal datasets (< 500 items), though delta patching would benefit very large lists.
5. **Singular/Plural Grammar:** Dashboard streak renders `1 days` in English (`{count} {daysUnit}`) rather than `1 day`.
6. **`capacitor.config.json` `webDir: "."`:** Before running native Capacitor builds, copy only public web assets into a clean `www/` directory so backend/test files are not bundled into mobile packages.
7. **Legacy Fallback `document.execCommand("copy")`:** Retained solely as a fallback inside `copyText()` in `js/app.js` when `navigator.clipboard` is unavailable in non-secure contexts.

### 12.2 Items That Could Not Be Verified in This Environment (Explicit Disclosure)
- **Live Upstream Gemini API Round-Trip:** No real `GEMINI_API_KEY` was configured in this workspace, so while `/api/gemini/status`, CSRF `403`, payload validation `400`, rate limit `429`, and `extract_interaction_text()` parsing were fully verified by automated tests, a live HTTP 200 completion from `generativelanguage.googleapis.com` was not executed.
- **Physical Mobile Devices (Android & iOS Safari):** Responsive layout, Arabic RTL, safe-area CSS, bottom navigation, Manifest, and Service Worker registration were verified in headless Chromium at `375×812` and `768×1024`, not on physical iOS Safari or Android hardware.
- **Capacitor Native `.apk`/`.ipa` Compilation:** `Java`, `Android SDK`, `Rust/Cargo`, and `macOS/Xcode` are not installed on this Windows machine.

---

## 13. Performance & Optimization

- **Zero-Bundle Footprint:** Total uncompressed frontend payload (`index.html` + `css/main.css` + 8 JS modules + icons) is **~285 KB** with **zero external CDN round-trips** (no external fonts, icons, or JS frameworks), yielding near-instant first paint locally.
- **Offline Caching (`sw.js`):** Precaches all 16 core static files on install (`infrapath-pro-v2`) and serves cached responses immediately when offline.
- **Low Hardware Footprint (ThinkPad P50 Friendly):** Runs directly in the browser or lightweight Edge `--app` window (no Electron runtime overhead), preserving host RAM for Hyper-V/VMware labs (keeping ≥ 4 GB RAM free on 16 GB host).
- **Memory & Timer Hygiene:** Single interval managed cleanly by `timerCtrl`; event handling uses root-level event delegation (minimal listener count even with hundreds of cards).
- **Storage Guardrails:** `normalizeState()` enforces hard array/string caps, `MAX_IMPORT_BYTES` prevents oversized JSON imports, and `#settings` displays live KB storage consumption against the 5,000 KB browser quota.

---

## 14. Future Development Roadmap

Detailed prioritized proposals (SM-2 Spaced Repetition flashcards, Timed Certification Exam Simulator, VLAN & IP Plan Builder, Interactive Troubleshooting Simulator, IndexedDB adapter, optional encrypted cloud sync, Capacitor native store builds, CSP strictness, and CI E2E testing) are maintained in [`documentation/DEVELOPMENT_ROADMAP.md`](documentation/DEVELOPMENT_ROADMAP.md).

---

## 15. System Architecture

### 15.1 High-Level Component & Data Flow Diagram

```mermaid
flowchart TB
    subgraph Client["Client Platforms (Windows Desktop · Android · iOS · Web)"]
        UI["SPA / PWA Shell (index.html + css/main.css)"]
        SW["Service Worker (sw.js — Cache API infrapath-pro-v2)"]
        MOD["Modular JS Runtime (js/data, i18n, domain, store, timer, ai, views, app)"]
        LS["Browser Storage (localStorage: infraPathPro.v1 & autobackup · sessionStorage)"]
    end

    subgraph LocalServer["Local Hardened Server (server.py — 127.0.0.1:4173)"]
        SEC["Security Layer (CSP + Headers + Path Blocklist + CSRF/Origin Guard + 20/60s Rate Limiter)"]
        STATIC["Static Asset & PWA Manifest Host"]
        PROXY["Gemini API Proxy (/api/gemini/status & /api/gemini/chat)"]
        ENV["OS Env / .env.local (GEMINI_API_KEY)"]
    end

    subgraph External["External Services"]
        GEMINI["Google Gemini Interactions API (v1beta/interactions · gemini-3.8-flash)"]
        DOCS["23 Official Free Course & Vendor Portals (External Browser Links)"]
    end

    UI <--> MOD
    UI <--> SW
    MOD <--> LS
    SW <-->|"Static GET (Network-First)"| SEC
    SEC --> STATIC
    MOD -->|"POST /api/gemini/chat (Bypass SW)"| SEC
    SEC --> PROXY
    ENV -.-> PROXY
    PROXY <-->|"HTTPS + x-goog-api-key + Api-Revision"| GEMINI
    UI -.->|"noopener noreferrer links"| DOCS
```

### 15.2 Gemini AI Mentor Request Sequence

```mermaid
sequenceDiagram
    participant U as Learner (Browser)
    participant AI as js/ai.js
    participant SRV as server.py (127.0.0.1:4173)
    participant API as Gemini Interactions API

    U->>AI: Enter prompt or click Quick Chip
    AI->>AI: buildContext() (Month, Tasks, Projects, ThinkPad P50)
    alt Server configured or Session Key set
        AI->>SRV: POST /api/gemini/chat (45s AbortController)
        SRV->>SRV: Check Origin/CSRF -> Rate Limit -> Payload Bounds
        SRV->>API: POST /v1beta/interactions (gemini-3.8-flash, system_instruction, previous_interaction_id)
        API-->>SRV: JSON response (steps / output_text + id)
        SRV->>SRV: extract_interaction_text() (strip internal thoughts)
        SRV-->>AI: 200 OK { text, interactionId, model }
        AI-->>U: Render CLI blocks + Save as Note / Add as Task buttons
    else Offline / No API Key
        AI->>AI: buildWebPrompt(message)
        AI-->>U: Copy full context prompt to clipboard for Gemini Web
    end
```

---

## 16. Developer Handover Guide (For Senior Engineers & AI Agents)

### 16.1 How to Onboard Quickly
Read files in this exact order before making any change:
1. **`GEMINI.md`** & **`.agents/rules/infrapath-guidelines.md`** — non-negotiable architecture, design, RTL, and Gemini API rules.
2. **`PROJECT_COMPLETE_DOCUMENTATION.md`** (this file) & **`documentation/DATABASE_DOCUMENTATION.md`** — system overview and schema invariants.
3. **`index.html`** & **`js/app.js`** — script load order, routing, and event delegation.
4. Target module (`js/domain.js`, `js/store.js`, `js/views.js`, `js/i18n.js`, `js/ai.js`, `server.py`).

### 16.2 Non-Negotiable Code Modification Rules
1. **Preserve Zero-Dependency Offline-First Design:** Do not add npm bundlers, React/Vue, external CDN scripts/fonts, or third-party Python packages unless explicitly requested.
2. **Maintain Script Load Order:** Any new module attached to `window.InfraApp` must be listed in `index.html` AND added to `STATIC_ASSETS` in `sw.js` (and bump `CACHE_NAME` in `sw.js`).
3. **Never Break `infraPathPro.v1` Backwards Compatibility:** Every new state field must have a safe default in `createInitialState()` AND deep normalization/sanitization in `normalizeState()` inside `js/store.js`.
4. **Always Use `localIso()`:** Never use `new Date().toISOString().slice(0, 10)` (UTC midnight shift bug).
5. **100% Bilingual EN/AR Parity & Logical CSS:** Add every new UI string to **both** `translations.en` and `translations.ar` in `js/i18n.js` (enforced by `tests/test_core.mjs`). Store canonical enums in English and translate only at render time. Use CSS logical properties (`inset-inline-*`, `margin-inline-*`, `padding-inline-*`).
6. **UI & Dialog Invariants:** Keep inputs/`<select>` at `40px` height (`padding: 8px 12px; line-height: 22px;` for `<select>`). Keep modal Close/Cancel buttons `type="button"`.
7. **Gemini API Standard:** Use Interactions API (`/v1beta/interactions`, `Api-Revision: 2026-05-20`) with `gemini-3.8-flash` / `gemini-4-argon` / `gemini-3.5-flash-lite`. Never use deprecated models (`gemini-2.5-*`, `gemini-2.0-*`, `gemini-1.5-*`) or deprecated sampling params (`temperature`, `top_p`, `top_k`).

### 16.3 Critical Features That Must Never Be Broken
- `monthProgress(m)` independence across Months 1–12 and weighted `overallProgress()`.
- Automatic safety backup (`infraPathPro.v1.autobackup`) before `Reset data` and `Restore JSON`.
- Project `status` ↔ `progress` and Certification `status` ↔ `readiness` synchronization.
- `server.py` CSRF/Origin guard, rate limiting, security headers, and sensitive path `404` blocking.
- Zero horizontal overflow at `375×812` in both English LTR and Arabic RTL with `#mobileBottomNav`.

### 16.4 How to Test Any Change
```powershell
# 1. Automated Python server & security tests (must pass 100%)
python -m unittest discover -s tests -v

# 2. Automated Node.js domain, store & EN/AR key parity tests (must pass 100%)
node --test tests/test_core.mjs

# 3. Syntax verification
python -m py_compile server.py
foreach ($f in Get-ChildItem js\*.js, sw.js) { node --check $f.FullName }

# 4. Run locally and verify in browser (Desktop 1280x800, Tablet 768x1024, Mobile 375x812; EN LTR + AR RTL; Light + Dark)
python -u server.py
```

### 16.5 How to Add a New Feature Cleanly
1. **Pure logic first:** Add testable functions & input validation rules in `js/domain.js`, plus unit tests in `tests/test_core.mjs`.
2. **State & persistence:** Add defaults in `createInitialState()` and sanitization in `normalizeState()` inside `js/store.js`.
3. **Translations & icons:** Add EN + AR keys and any needed SVG icon in `js/i18n.js`.
4. **UI & styles:** Add renderer/form in `js/views.js`, wire events/route in `js/app.js`, and style via NOC CSS variables in `css/main.css`.
5. **PWA cache & tests:** Update `CACHE_NAME` / `STATIC_ASSETS` in `sw.js` if files were added, run all automated tests, and verify in LTR/RTL/Dark/Mobile.
