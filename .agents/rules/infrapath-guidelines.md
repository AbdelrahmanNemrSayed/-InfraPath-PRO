---
trigger: always_on
description: Core architecture, design system, RTL, persistence, and Gemini API rules for InfraPath Pro.
---

# InfraPath Pro — Always-On Workspace Rules

When working anywhere inside `f:\Infrastructure-Roadmap`:

1. **Read `GEMINI.md` and `docs/AI_PLAYBOOK.md`** before making architectural changes or adding new modules.
2. **Preserve Zero-Dependency Offline Architecture:**
   - Frontend remains plain HTML/CSS/JS (`index.html`, `css/main.css`, `js/data.js`, `js/app.js`).
   - Backend (`server.py`) uses Python standard library only (`http.server`, `urllib.request`, `json`, `os`).
3. **Protect Data Backwards Compatibility (`infraPathPro.v1`):**
   - Any new state key must be initialized in `createInitialState()` and safely merged/validated in `normalizeState()`.
   - Never break JSON export/restore of older `version: 1` backups.
4. **Enforce Bilingual (EN + AR) & RTL Parity:**
   - Add every new UI string to both `translations.en` and `translations.ar`.
   - Use CSS logical properties (`inset-inline`, `margin-inline`, `padding-inline`) and verify no horizontal overflow at `375px` width in both LTR and RTL.
5. **Respect NOC / Tech Slate Design Tokens & Accessibility:**
   - Style via CSS variables in `css/main.css` for both Light and `[data-theme="dark"]`.
   - Keep `<select>` vertically centered (`height: 40px; padding: 8px 12px; line-height: 22px;`) without duplicate arrows.
   - Keep dialog Close/Cancel buttons `type="button"` so HTML5 validation never blocks closing modals.
6. **Follow Current Gemini API Standards:**
   - Use **Gemini Interactions API** (`/v1beta/interactions`, `Api-Revision: 2026-05-20`) with `gemini-3.8-flash` (default) or `gemini-4-argon`.
   - Never use deprecated `gemini-2.5-*`, `gemini-2.0-*`, or `gemini-1.5-*` models, and never pass `temperature`/`top_p`/`top_k`.
   - Never hardcode or commit API keys; keep `.env.local` in `.gitignore`.
7. **ThinkPad P50 Lab Realism:**
   - All VM and lab guidance targets **16 GB RAM / 512 GB NVMe** (keep concurrent VM RAM ≤ 11–12 GB, leaving ≥ 4 GB for host OS).
