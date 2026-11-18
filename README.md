# InfraPath Pro

InfraPath Pro is an offline-capable, bilingual (English + Arabic RTL) learning management and engineering workspace for a **12-month Infrastructure & Network Engineer roadmap**.

## Run locally

### Option 1 — Recommended (with Gemini AI Mentor backend)

Set `GEMINI_API_KEY` (either in PowerShell or in a local gitignored `.env.local` file) and start the zero-dependency Python server:

```powershell
$env:GEMINI_API_KEY="your-gemini-api-key"   # optional — omit to use Offline Prompt Copy mode
python server.py
```

Then open `http://127.0.0.1:4173`.

### Option 2 — Static offline mode

Open `index.html` directly or serve with:

```powershell
python -m http.server 4173
```

> In static mode (or without an API key), the **Gemini AI Mentor** drawer still works via **Copy prompt for Gemini Web**, copying your live roadmap progress and ThinkPad P50 context ready to paste into Gemini Web or a custom Gemini Gem.

## Features

- **NOC / Tech Slate** visual design in Light & Dark modes with full English (LTR) & Arabic (RTL) support
- **12-month Infrastructure & Networking Roadmap** with interactive per-month milestone checklists
- **Smart Next Action** dashboard banner, **Focus Timer** (topbar widget with Web Audio chime), **Study Streak**, and **12-week Activity Heatmap**
- **Engineer Toolkit**:
  - Offline **IPv4 Subnet / CIDR Calculator** (binary breakdown + equal subnet split table)
  - **CLI Quick Reference** (Cisco IOS, FortiGate, PowerShell/AD, Linux/Monitoring) with 1-click copy
  - **Flashcards & Quick Quiz** with mastery tracking and custom card creation
- **12-Month Structured Course & Resource Catalog** filterable by Month (`1–12`), Category, and Level
- **Gemini AI Mentor** (`gemini-3.8-flash` via Interactions API) with live learner context injection, 1-click Save as Note / Add as Task, and Offline Gemini Web prompt export
- **Daily Tasks**, **Weekly Planner**, **Projects**, **Practical Labs** (8 labs with interactive checklists), **Notes** (CLI code blocks + `.md` export), **Certifications**, and **ThinkPad P50 Lab Environment** presets
- **LocalStorage persistence** (`infraPathPro.v1`), JSON backup/restore, CSV export, and printable analytics

## Project AI Instructions

Repository-level instructions for Gemini CLI and Antigravity live in:
- `GEMINI.md`
- `.agents/rules/infrapath-guidelines.md`
- `docs/AI_PLAYBOOK.md`
