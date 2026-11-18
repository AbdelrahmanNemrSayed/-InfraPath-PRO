# GEMINI.md — InfraPath Pro Project Guide

> **Auto-loaded context for Gemini CLI, Antigravity, and AI coding assistants.**
> Read this file first before modifying any code or data in `InfraPath Pro`.

## 1. Project Identity & Purpose
**InfraPath Pro** is a bilingual (**English + Arabic with full RTL**), offline-first learning management and engineering workspace tailored for a **12-month Infrastructure & Network Engineer roadmap**.

- **Target Learner Hardware:** Lenovo ThinkPad P50 · Intel Xeon · **16 GB RAM** · **512 GB NVMe SSD**.
  - All VM / practical lab recommendations must respect the 16 GB host RAM ceiling (leave at least **4 GB free** for the host OS; keep active lab VMs ≤ 11–12 GB RAM).
- **Primary Domains:** Networking (CCNA / Enterprise Switching & Routing / HSRP / OSPF), Wireless (UniFi / MikroTik), Network Security & Firewalls (FortiGate / Sophos / IPsec VPN), Windows Server & Active Directory (AD DS / DNS / DHCP / GPO), Virtualization (Hyper-V / VMware), Automation (PowerShell / Python / Git / Ansible), Monitoring (Zabbix / PRTG / Wireshark), and Hybrid Cloud (Azure VNet / NSGs / Entra ID).

---

## 2. Repository File Map

| File | Responsibility |
|---|---|
| `index.html` | Single-page PWA shell: Skip link, Offline banner, sidebar (`#sidebar`), topbar (`#globalSearch`, `#installAppBtn`, `#timerWrap`, `#aiButton`, `#themeToggle`), `#view`, mobile bottom nav (`#mobileBottomNav`), `#aiDrawer`, and `<dialog id="appDialog">`. |
| `css/main.css` | Complete **NOC / Tech Slate** design system (Light + Deep Slate Dark mode), logical RTL/LTR styles, iOS/Android `env(safe-area-inset-*)`, mobile bottom nav, `prefers-reduced-motion`, and `@media print`. |
| `js/data.js` | Static seed datasets on `window.InfraData`: `roadmap` (12 months), `projects` (8), `labs` (8), `resources` (23 curated 12-month courses), `certifications` (6), `cliReference` (16), `flashcards` (16), `quizQuestions` (12). |
| `js/i18n.js` | Bilingual EN/AR translations (100% key parity), SVG `ICONS`, enums, and pure utilities (`esc`, `safeUrl`, `localIso`, `shiftDate`, `uid`, `translate`). |
| `js/domain.js` | Pure testable engines: progress calculations, study streak, Smart Next Action, IPv4 Subnet/CIDR/VLSM calculator, entity validation, and cross-module search. |
| `js/store.js` | `StorageAdapter`, `infraPathPro.v1` deep normalization, automatic safety snapshots (`infraPathPro.v1.autobackup`), 2 MB import guard, storage meter, and JSON/CSV/Markdown export. |
| `js/timer.js` | Topbar Focus Timer controller + offline Web Audio chime. |
| `js/ai.js` | Gemini AI Mentor drawer controller, live learner context builder, 45s timeout fetch, 1-click Save as Note/Task, and offline Gemini Web prompt copy. |
| `js/views.js` | All 13 modular view renderers, CLI Markdown formatter, and dialog form templates with inline error banners. |
| `js/app.js` | Lean application orchestrator: hash router, mobile bottom nav sync, event delegation, PWA `beforeinstallprompt` & Service Worker registration, and offline/online banner. |
| `manifest.webmanifest` / `sw.js` | Production PWA manifest (shortcuts + PNG/maskable/Apple icons in `assets/icons/`) and offline-first Service Worker. |
| `Launch-InfraPath.bat` / `launch-infrapath.ps1` | One-click Windows Desktop standalone App Mode launcher (starts `server.py` + opens Edge/Chrome `--app`). |
| `capacitor.config.json` | Ready-to-wrap Capacitor configuration for native Android/iOS store packaging. |
| `server.py` | Hardened zero-dependency Python local server (`127.0.0.1:4173`) with CSP/security headers, CSRF/Origin guard, sliding-window rate limiter, sensitive path blocking, and `/api/gemini/*` Interactions API proxy. |
| `tests/test_server.py` / `tests/test_core.mjs` | Automated Python security/server tests and Node.js core domain/store/i18n unit tests. |

---

## 3. Non-Negotiable Engineering Rules

1. **Zero Heavy Dependencies / Offline-First:**
   - Do **not** introduce npm build steps, bundlers, or external CDN frameworks unless explicitly requested. Keep the frontend pure HTML/CSS/JS so it runs instantly via `python server.py`, `python -m http.server 4173`, or directly in a browser.
2. **Backwards-Compatible Persistence (`infraPathPro.v1`):**
   - Never break existing `localStorage` data or JSON backups (`version: 1`).
   - Any new field added to `state` **must** have a safe default in `createInitialState()` AND deep normalization in `normalizeState()` in `js/app.js`.
   - Always use `localIso()` (local calendar date), never `new Date().toISOString().slice(0, 10)` (UTC causes midnight date-shift bugs).
3. **Full Bilingual Support (EN + AR) & RTL Parity:**
   - Every visible string (labels, headings, buttons, tooltips, modals, toasts, filters) must exist in **both** `translations.en` and `translations.ar`.
   - Keep stored canonical enum values in English (`"Pending"`, `"In progress"`, `"Completed"`, `"Not started"`, `"Low"`, `"Medium"`, `"High"`, `"Beginner"`, `"Intermediate"`, `"Advanced"`, `"Saturday"`..`"Friday"`) and localize only at render time via `t(value)`.
   - Use CSS logical properties (`inset-inline-*`, `margin-inline-*`, `padding-inline-*`, `border-inline-*`) instead of hardcoded `left`/`right`.
4. **NOC / Tech Slate Visual Consistency:**
   - Always use CSS variables (`--bg`, `--surface`, `--surface-2`, `--primary`, `--cyan`, `--emerald`, `--border`, `--text`, `--muted`) and verify readability in **both** Light and `[data-theme="dark"]`.
   - Keep form inputs and `<select>` height at `40px` (`padding: 8px 12px; line-height: 22px;` for `<select>` so text stays vertically centered with a single native arrow).
   - Modal Close/Cancel buttons inside `<form method="dialog">` **must** use `type="button"` so HTML5 `required` validation never blocks dismissal.
5. **Truthful Progress Calculations:**
   - `monthProgress(m)` is calculated strictly from that month's checked roadmap milestones (`state.roadmapChecks[m]`). Months 1–12 are independent.
   - `overallProgress()` = `monthAvg * 0.40 + projectAvg * 0.25 + taskRate * 0.20 + certAvg * 0.15`.
   - Keep Project `status` ↔ `progress` and Certification `status` ↔ `readiness` synchronized.
6. **Gemini API Standards:**
   - Use the **Interactions API** (`POST https://generativelanguage.googleapis.com/v1beta/interactions`, header `Api-Revision: 2026-05-20`) with `gemini-3.8-flash` (default) or `gemini-4-argon` (deep reasoning).
   - **Never** use deprecated models (`gemini-2.5-*`, `gemini-2.0-*`, `gemini-1.5-*`) or deprecated sampling params (`temperature`, `top_p`, `top_k`).
   - **Never** hardcode or commit `GEMINI_API_KEY`. Read from environment variables or `.env.local` (gitignored).

---

## 4. Running & Verifying Locally

```powershell
# Recommended (Static UI + Gemini AI Mentor backend):
$env:GEMINI_API_KEY="your-key-here"   # optional; omit for offline prompt mode
python server.py
# Open http://127.0.0.1:4173

# Syntax check for Python server:
python -m py_compile server.py
```

### Verification Checklist After Any Change
- Zero JS console errors and zero HTTP 4xx/5xx responses (including `/favicon.ico`).
- Test both English (`dir="ltr"`) and Arabic (`dir="rtl"`), Light & Dark themes, and mobile (`375×812`) with zero horizontal overflow (`scrollWidth <= innerWidth`).
- Verify persistence across `page.reload()` and JSON Backup → Reset → Restore round-trip.
