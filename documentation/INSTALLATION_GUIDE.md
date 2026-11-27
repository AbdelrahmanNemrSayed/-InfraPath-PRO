# InfraPath Pro — Installation, Configuration & Deployment Guide

---

## 1. Prerequisites

| Component | Required Version | Purpose |
|---|---|---|
| **Python** | 3.10+ (verified on `Python 3.13.14`) | Runs `server.py` (stdlib only — **zero pip packages required**) and `tests/test_server.py`. |
| **Modern Web Browser** | Chrome / Edge / Safari / Firefox | Runs the SPA/PWA, Service Worker, LocalStorage, and Web Audio API. |
| **Node.js** *(optional — for unit tests)* | 20+ (verified on `Node.js v24.21.0`) | Runs `node --test tests/test_core.mjs` (built-in test runner, **zero npm installs required**). |
| **Gemini API Key** *(optional)* | From Google AI Studio | Enables live in-app chat in Gemini AI Mentor (`gemini-3.8-flash`). Not required for offline usage or Gemini Web prompt copy. |

---

## 2. Dependency Installation

**None required.** InfraPath Pro is intentionally architected with **zero runtime npm dependencies and zero Python third-party packages**.

---

## 3. Environment Variables Configuration

`server.py` reads environment variables from the OS shell and automatically loads `.env.local` (if present in the project root) without overriding existing OS variables.

| Variable | Required | Default | Description |
|---|---|---|---|
| `GEMINI_API_KEY` | Optional | *(empty)* | Google Gemini API key for `/api/gemini/chat`. **Never commit this key.** |
| `HOST` | Optional | `127.0.0.1` | Interface to bind (`127.0.0.1` strongly recommended for local safety). |
| `PORT` | Optional | `4173` | TCP port for HTTP server and API proxy. |

### Setting Up `.env.local` (Recommended Local Method)
Create a file named `.env.local` in the project root (already excluded by `.gitignore` and blocked with HTTP `404` by `server.py`):

```dotenv
GEMINI_API_KEY=your-gemini-api-key-here
PORT=4173
```

Or pass it per PowerShell session:
```powershell
$env:GEMINI_API_KEY="your-gemini-api-key-here"
python -u server.py
```

---

## 4. Database Setup

No database installation or migration scripts are required. On first load, `js/store.js` automatically initializes `localStorage["infraPathPro.v1"]` from `window.InfraData` (`js/data.js`).

---

## 5. Running Locally by Platform

### A. Web Browser (Standard Development / Local Run)
```powershell
cd F:\Infrastructure-Roadmap
python -u server.py
```
Open **`http://127.0.0.1:4173`** in your browser.

### B. Windows Desktop (Standalone App Mode)
1. Double-click **`Launch-InfraPath.bat`** in the project root.
2. `launch-infrapath.ps1` checks if port `4173` is listening; if not, it starts `python -u server.py` silently in the background.
3. It then launches Microsoft Edge or Google Chrome in standalone `--app=http://127.0.0.1:4173` mode (native window chrome, no address bar).
4. Alternatively, click the **Install App** button in the browser address bar or topbar to install InfraPath Pro as a Windows Desktop PWA.

### C. Static Offline Mode (Without Python Backend)
```powershell
python -m http.server 4173
```
*(Or open `index.html` directly in a browser. Note: Service Worker registration and `/api/gemini/*` live chat require serving over `http://` or `https://`; Offline Prompt Copy for Gemini Web works in all modes.)*

### D. Android Smartphones & Tablets (PWA)
1. Serve InfraPath Pro over **HTTPS** (required by Android browsers for Service Worker + install prompt outside `localhost`).
2. Open the URL in Chrome/Edge on Android and tap **Install App** (topbar or **Settings → Install InfraPath Pro**).
3. Launches fullscreen (`display: "standalone"`) with maskable icon, offline support, and bottom navigation bar.

### E. iOS iPhone & iPad (Safari PWA)
1. Open the HTTPS URL in **Safari**.
2. Tap the **Share** icon → **Add to Home Screen**.
3. Launches with `apple-touch-icon.png`, `viewport-fit=cover`, and automatic `env(safe-area-inset-*)` notch/home-indicator spacing.

---

## 6. Running Automated Tests

```powershell
# 1. Server, security headers, CSRF, rate limiting, and path-blocking tests (8 tests)
python -m unittest discover -s tests -v

# 2. Frontend domain, IPv4 subnetting, progress, streak, normalization, and EN/AR parity tests (6 tests)
node --test tests/test_core.mjs

# 3. Comprehensive Automated Test Suites (78 tests total)
node tests/test_core.mjs
node tests/test_storage.mjs
node tests/test_ipam.mjs
node tests/test_topology.mjs
node tests/test_sync.mjs
node tests/test_exam_engine.mjs
node tests/test_views_integration.mjs

python -m unittest discover -s tests -p "test_*.py"

# 4. Syntax verification across Python and JS files
python -m py_compile server.py cloud_server.py workspace_service.py ssh_verifier.py
foreach ($f in Get-ChildItem js\*.js, sw.js) { node --check $f.FullName }
```

---

## 7. Production Deployment & Hosting Options

### Option 1: Static PWA Hosting (No Backend / Offline Prompt Mode)
Because the frontend is 100% static HTML/CSS/JS, it can be deployed directly to **Cloudflare Pages**, **Netlify**, **Vercel**, or **GitHub Pages** by publishing only the web-facing files:
- Deploy: `index.html`, `manifest.webmanifest`, `sw.js`, `favicon.ico`, `css/`, `js/`, `assets/`.
- Exclude: `server.py`, `.env.local`, `tests/`, `docs/`, `documentation/`, `Launch-InfraPath.*`, `GEMINI.md`, `.agents/`.
- Configure your CDN/reverse proxy to emit HTTP security headers (`CSP`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`) and `Content-Type: application/manifest+json` for `.webmanifest`.

### Option 2: Static Frontend + Serverless Gemini Proxy (Live AI Mentor in Production)
- Host the static frontend on HTTPS (e.g., Vercel / Cloudflare Pages / Nginx).
- Port the `/api/gemini/status` and `/api/gemini/chat` handler logic from `server.py` into a serverless function or reverse-proxied backend with:
  - Server-side `GEMINI_API_KEY` stored in platform secrets.
  - Strict `Origin` allowlist matching your production domain.
  - Authentication + per-user rate limiting (critical before exposing an API key publicly!).

### Option 3: Native App Store Packaging via Capacitor *(Optional Future Step)*
`capacitor.config.json` is already prepared. On a workstation with Android Studio (for Android) and/or macOS + Xcode (for iOS):
1. Copy only public web assets into a dedicated `www/` directory and update `"webDir": "www"` in `capacitor.config.json`.
2. Initialize Capacitor (`npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios`) and run `npx cap sync`.
3. Build signed `.aab` (Google Play) or `.ipa` (Apple App Store).
