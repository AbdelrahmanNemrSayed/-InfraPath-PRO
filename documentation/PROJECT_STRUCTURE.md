# InfraPath Pro — Project Structure Documentation

> **Repository Root:** `f:\Infrastructure-Roadmap`  
> **Git Baseline Commits:** `bcde4fb` (baseline snapshot) → `c9514d1` (modular, hardened, multi-platform PWA release)

---

## 1. Complete Directory Tree (Including Hidden & Configuration Files)

```text
Infrastructure-Roadmap/
├── .agents/
│   └── rules/
│       └── infrapath-guidelines.md   # Always-on Antigravity workspace rules
├── .git/                             # Local Git version control repository (internal)
├── .gitignore                        # Excludes .env, .env.local, __pycache__, OS junk
├── assets/
│   └── icons/
│       ├── apple-touch-icon.png      # 180×180 PNG iOS Home Screen icon
│       ├── icon-192.png              # 192×192 PNG PWA icon (any maskable)
│       └── icon-512.png              # 512×512 PNG PWA icon (any maskable)
├── css/
│   └── main.css                      # NOC / Tech Slate design system (Light/Dark, LTR/RTL, Responsive, Print)
├── docs/
│   └── AI_PLAYBOOK.md                # Schema guide, extension recipes, Gemini Gem prompt, backlog
├── documentation/                    # Comprehensive engineering documentation suite (this folder)
│   ├── PROJECT_COMPLETE_DOCUMENTATION.md
│   ├── PROJECT_STRUCTURE.md
│   ├── DATABASE_DOCUMENTATION.md
│   ├── API_DOCUMENTATION.md
│   ├── INSTALLATION_GUIDE.md
│   └── DEVELOPMENT_ROADMAP.md
├── js/
│   ├── data.js                       # Static seed datasets on window.InfraData
│   ├── i18n.js                       # EN/AR translations (409 keys each), 17 SVG icons, enums, utilities
│   ├── domain.js                     # Pure testable business logic (progress, streak, IPv4 subnetting, validation, search)
│   ├── store.js                      # StorageAdapter, state normalization, auto-backup, 2 MB import guard, exporters
│   ├── timer.js                      # Focus Timer controller & offline Web Audio API chime
│   ├── ai.js                         # Gemini AI Mentor drawer controller & live learner context builder
│   ├── views.js                      # All 13 view renderers, CLI Markdown formatter, modal form templates
│   └── app.js                        # Application orchestrator (router, bottom nav, events, PWA install & SW)
├── tests/
│   ├── test_core.mjs                 # Node.js built-in test suite (6 core frontend module tests)
│   └── test_server.py                # Python unittest suite (8 server & security integration tests)
├── capacitor.config.json             # Pre-configured Capacitor wrapper manifest for Android/iOS builds
├── favicon.ico                       # 32×32 NOC Cyan-Blue ICO favicon
├── GEMINI.md                         # Auto-loaded repository instructions for Gemini CLI & Antigravity
├── index.html                        # Single-Page Application (SPA) & PWA shell
├── Launch-InfraPath.bat              # Windows one-click batch launcher
├── launch-infrapath.ps1              # PowerShell script launching server.py + Edge/Chrome --app mode
├── manifest.webmanifest              # W3C Web App Manifest with standalone mode, icons, and 4 shortcuts
├── PROJECT_COMPLETE_DOCUMENTATION.md # Master 16-section documentation file at repository root
├── README.md                         # Concise developer & user quickstart
├── server.py                         # Hardened zero-dependency Python HTTP server & Gemini API proxy
└── sw.js                             # Offline-first Service Worker (network-first static cache, bypasses /api/*)
```

---

## 2. File Inventory & Classification (Core vs. Secondary)

| File | Tier | Size (Bytes) | Lines | Responsibility |
|---|---|---:|---:|---|
| `index.html` | **Core** | 5,596 | 100 | SPA/PWA shell, accessibility skip link, offline banner, sidebar, topbar, `#view`, mobile bottom nav, `#aiDrawer`, `<dialog id="appDialog">`, deterministic script load order. |
| `css/main.css` | **Core** | 43,523 | 711 | Full **NOC / Tech Slate** token system (`:root` + `[data-theme="dark"]`), logical RTL/LTR rules, iOS/Android `env(safe-area-inset-*)`, mobile bottom nav, animations, `prefers-reduced-motion`, `@media print`. |
| `js/data.js` | **Core** | 40,485 | 215 | Read-only curriculum seeds attached to `window.InfraData` (12 months / 480h, 8 projects, 8 labs, 23 courses, 6 certifications, 16 CLI commands, 16 flashcards, 12 quiz questions). |
| `js/i18n.js` | **Core** | 50,708 | 565 | Attached to `InfraApp.i18n`: 409 EN + 409 AR translation keys, 17 inline stroke SVG icons, canonical enums, HTML escaping (`esc`), URL sanitization (`safeUrl`), and local date helpers (`localIso`, `shiftDate`). |
| `js/domain.js` | **Core** | 14,243 | 343 | Attached to `InfraApp.domain`: pure, DOM-free calculators (`taskStats`, `monthProgress`, `overallProgress`, `calculateStreak`, `getSmartNextAction`, IPv4 `computeSubnet`/`computeSubnetSplit`, `validateEntity`, `collectSearchResults`). |
| `js/store.js` | **Core** | 17,980 | 403 | Attached to `InfraApp.store`: `StorageAdapter` (localStorage/sessionStorage with in-memory fallback), `normalizeState`, auto-backup (`infraPathPro.v1.autobackup`), storage usage meter, 2 MB import validation, JSON/CSV/Markdown exporters. |
| `js/timer.js` | **Core** | 7,301 | 198 | Attached to `InfraApp.timer`: persistent topbar countdown engine across route transitions + Web Audio API chime. |
| `js/ai.js` | **Core** | 14,908 | 301 | Attached to `InfraApp.ai`: `GEMINI_GEM_SYSTEM_PROMPT`, live learner context generator, 45s `AbortController` fetch to `/api/gemini/chat`, offline Gemini Web prompt copy, 1-click Save as Note/Task. |
| `js/views.js` | **Core** | 70,237 | 1,053 | Attached to `InfraApp.views`: HTML renderers for all 13 routes, CLI code-block Markdown parser, and modal form builders with inline `.form-error-banner` containers. |
| `js/app.js` | **Core** | 45,566 | 966 | Composition root: instantiates controllers, binds hash router, mobile bottom nav sync, global search, delegated event handlers, toast notifications, online/offline events, PWA `beforeinstallprompt`, and Service Worker registration. |
| `server.py` | **Core** | 15,019 | 388 | Hardened Python 3.13 stdlib HTTP server on `127.0.0.1:4173`: CSP & security headers, CSRF/Origin guard, sliding-window rate limiter (20 req/60s), sensitive path blocking (`404`), and Gemini Interactions API proxy. |
| `manifest.webmanifest` | **Core (PWA)** | 1,247 | 49 | Installable PWA metadata (`display: "standalone"`, `theme_color: "#0284c7"`, maskable PNG icons, 4 app shortcuts). |
| `sw.js` | **Core (PWA)** | 1,684 | 60 | Offline-first Service Worker (`CACHE_NAME = "infrapath-pro-v2"`), precaches 16 core assets, network-first for static assets, bypasses `/api/*` and cross-origin requests. |
| `favicon.ico` & `assets/icons/*.png` | **Core (Assets)** | 14,069 total | — | Multi-platform app icons (`32×32` ICO, `180×180` Apple Touch, `192×192` & `512×512` PWA maskable PNGs). |
| `Launch-InfraPath.bat` / `launch-infrapath.ps1` | **Secondary (Desktop)** | 1,229 total | 27 | One-click Windows Desktop launcher: starts hidden `server.py` if port 4173 is free and opens Edge/Chrome in standalone `--app` window mode. |
| `capacitor.config.json` | **Secondary (Mobile)** | 261 | 15 | Pre-configured Capacitor configuration (`appId: "com.infrapath.pro"`, `webDir: "."`) for future native Android/iOS store packaging. |
| `tests/test_server.py` | **Secondary (QA)** | 6,673 | 162 | 8 Python `unittest` tests verifying HTTP security headers, PWA assets, blocked sensitive paths, CSRF `403`, rate limit `429`, and Interactions response parsing. |
| `tests/test_core.mjs` | **Secondary (QA)** | 6,306 | 162 | 6 Node.js `node:test` suites verifying 100% EN/AR key parity, IPv4 CIDR math, progress independence, streak calculation, `normalizeState` sanitization, and `validateEntity`. |
| `GEMINI.md` / `docs/AI_PLAYBOOK.md` / `.agents/rules/infrapath-guidelines.md` | **Secondary (AI/Docs)** | 16,423 total | 218 | Workspace-level AI assistant instructions, schema reference, extension recipes, and Gemini Gem prompt. |
| `.gitignore` / `README.md` | **Secondary (Config)** | 2,116 total | 47 | Secret exclusion rules (`.env*`) and quickstart documentation. |

---

## 3. Module Dependency & Script Load Order

Because InfraPath Pro uses a **zero-build classic script namespace architecture** (`window.InfraData` and `window.InfraApp`) so it functions identically over `http://`, `https://`, PWA, Capacitor, and `file://`, scripts **must** load in exact dependency order inside `index.html`:

```mermaid
flowchart LR
    DATA["1. js/data.js (window.InfraData)"] --> STORE["4. js/store.js"]
    I18N["2. js/i18n.js"] --> DOMAIN["3. js/domain.js"]
    I18N --> STORE
    I18N --> TIMER["5. js/timer.js"]
    I18N --> AI["6. js/ai.js"]
    DOMAIN --> AI
    STORE --> AI
    I18N --> VIEWS["7. js/views.js"]
    DOMAIN --> VIEWS
    STORE --> VIEWS
    DATA --> VIEWS
    VIEWS --> APP["8. js/app.js (Orchestrator)"]
    TIMER --> APP
    AI --> APP
    STORE --> APP
    DOMAIN --> APP
    I18N --> APP
```

---

## 4. HTTP Access Policy (Public vs. Blocked Files)

When served through `server.py`, sensitive development, configuration, and test files are blocked with `HTTP 404`:
- **Served Publicly:** `index.html`, `favicon.ico`, `manifest.webmanifest`, `sw.js`, `css/*`, `js/*`, `assets/*`, and `/api/gemini/*`.
- **Blocked (`HTTP 404`):** Any path segment starting with `.` (`.env`, `.env.local`, `.git/*`, `.agents/*`), top-level directories `docs/`, `tests/`, `__pycache__/`, any `*.py`/`*.pyc` file, plus root developer/launcher files (`GEMINI.md`, `README.md`, `Launch-InfraPath.bat`, `launch-infrapath.ps1`, `capacitor.config.json`).
- **Note:** `documentation/` is not currently listed in `BLOCKED_TOP_DIRS` in `server.py`; if deploying publicly over a network, restrict `documentation/` and `PROJECT_COMPLETE_DOCUMENTATION.md` at the reverse proxy or add them to `BLOCKED_TOP_DIRS`/`BLOCKED_FILES`.
