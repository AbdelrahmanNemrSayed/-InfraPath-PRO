# InfraPath Pro — Future Development Roadmap

> **Important Distinction:** Every feature listed in this document is a **proposed future enhancement** — **not** currently implemented in the repository. For currently implemented capabilities, refer to `PROJECT_COMPLETE_DOCUMENTATION.md`.

---

## 1. Prioritized Feature Roadmap

| Phase / Priority | Feature | Description & Technical Approach | Target Value |
|---|---|---|---|
| **P1 — High** | **Spaced Repetition (SM-2) for Flashcards** | Extend `state.flashcardProgress[cardId]` with `{ interval, easeFactor, nextReviewDate }` inside `js/domain.js` and `js/store.js` (`Again / Hard / Good / Easy` buttons). | Dramatically improves long-term CCNA, FortiGate, and AD retention. |
| **P1 — High** | **Timed Certification Exam Simulator** | Add a timed mock exam mode (e.g., 30 questions / 25 minutes) inside `#toolkit` with domain score breakdown and optional 1-click readiness sync to `#certs`. | Bridges study practice directly to exam readiness. |
| **P2 — Medium** | **VLAN & IP Addressing Plan Builder** | Visual table builder in `#toolkit` / `#projects` that validates non-overlapping CIDR blocks (reusing `js/domain.js` IPv4 engine) and exports Markdown/CSV IP plans for the Month 12 Hotel Infrastructure portfolio. | Produces interview-ready network documentation. |
| **P2 — Medium** | **Interactive Troubleshooting Simulator** | Step-by-step branching fault-isolation scenarios (e.g., DHCP failure, VLAN trunk mismatch, FortiGate implicit deny, AD DNS SRV failure) with simulated CLI command outputs. | Teaches structured Root Cause Analysis (RCA). |
| **P2 — Medium** | **IndexedDB Storage Adapter Upgrade** | Implement an async IndexedDB backend behind `js/store.js`'s existing adapter boundary to lift the ~5 MB `localStorage` ceiling and support attaching topology diagram images to Projects/Labs. | Eliminates browser quota limits for heavy portfolios. |
| **P3 — Optional** | **Encrypted Cloud Sync & Multi-Device Auth** | Optional user authentication (e.g., Firebase Auth / Supabase / Passkeys) with client-side backup sync so progress stays synchronized between Windows Desktop, Android, and iOS automatically. | Seamless cross-device continuity without manual JSON import/export. |
| **P3 — Optional** | **Native Store Builds via Capacitor** | Populate a clean `www/` web bundle, add native Android/iOS projects using `capacitor.config.json`, and integrate native local notifications for daily study reminders. | Distribution on Google Play & Apple App Store. |

---

## 2. UI/UX & Accessibility Improvements

- **Interactive Onboarding Tour:** First-run 3-step welcome modal configuring preferred language (AR/EN), theme (Light/Dark), daily study hours, and workstation RAM ceiling.
- **Drag-and-Drop Weekly Planner & Task Reordering:** Reorder daily tasks by priority or drag study blocks across Saturday–Friday.
- **Full Keyboard Navigation & Command Palette (`Ctrl+K`):** Expand `#globalSearch` into an arrow-key navigable command palette supporting quick actions (`> Add task`, `> Toggle Dark Mode`, `> Start 40m Lab Timer`).
- **Pluralization Polish:** Handle singular/plural grammar cleanly in English (`1 day` vs `2 days`) and Arabic dual/plural forms (`يوم واحد` / `يومان` / `3 أيام`).

---

## 3. Performance & Resource Optimization Enhancements

- **Delta DOM Patching for Large Lists:** Currently `renderCurrent()` replaces `#view.innerHTML` on state updates. Moving high-frequency views (`#tasks`, `#roadmap`, `#resources`) to targeted node updates avoids re-rendering unchanged DOM cards when datasets grow to hundreds of entries.
- **Service Worker Cache Versioning Automation:** Generate a deterministic cache hash in `sw.js` during release tagging so returning PWA users automatically receive fresh assets on first load.
- **Compressed Export Option:** Support `.json.gz` (using native browser `CompressionStream`) for large backups if diagram attachments are added later.

---

## 4. Security & Hardening Roadmap

- **Block `documentation/` & `PROJECT_COMPLETE_DOCUMENTATION.md` in `server.py`:** Add `documentation` to `BLOCKED_TOP_DIRS` and `project_complete_documentation.md` to `BLOCKED_FILES` so internal technical docs are not exposed over HTTP.
- **Per-User Authentication Before Public Deployment:** If `server.py` or a ported API proxy is ever hosted beyond `127.0.0.1`, enforce session/JWT authentication, HTTPS/HSTS, and persistent distributed rate limiting so `GEMINI_API_KEY` cannot be abused.
- **Content Security Policy Nonces:** Remove `'unsafe-inline'` from `style-src` by refactoring remaining inline `style="..."` attributes in `js/views.js` into CSS utility classes in `css/main.css`.
- **Automated Browser E2E CI Pipeline:** Add a GitHub Actions workflow running `python -m unittest`, `node --test`, and headless Playwright regression tests on every push.
