# InfraPath Pro

InfraPath Pro is a production-ready, cross-platform, offline-first, bilingual (English + Arabic RTL) learning workspace and engineering toolkit for a **12-month Infrastructure & Network Engineer roadmap**.

## Multi-Platform Support

- **Windows Desktop:** Double-click **`Launch-InfraPath.bat`** (starts `server.py` and opens InfraPath Pro in standalone App Mode) or install as a Desktop PWA from Edge/Chrome.
- **Web Browsers:** Run `python server.py` and open `http://127.0.0.1:4173`.
- **Android Smartphones & Tablets:** Open over HTTPS (or localhost) and tap **Install App** (`manifest.webmanifest` + offline Service Worker + thumb-friendly bottom navigation bar).
- **iOS iPhone & iPad:** Open in Safari → **Share** → **Add to Home Screen** (full `apple-touch-icon`, `viewport-fit=cover`, and `safe-area-inset` support).
- **Native Store Packaging (Optional):** `capacitor.config.json` is pre-configured to wrap the modular web app with Capacitor (`@capacitor/core`) without UI rewrites.

## Run Locally

```powershell
# Optional: enable live Gemini 3.8 Flash AI Mentor (or put GEMINI_API_KEY=... in .env.local)
$env:GEMINI_API_KEY="your-gemini-api-key"
python server.py
# Open http://127.0.0.1:4173
```

## Run Automated Tests

```powershell
python -m unittest discover -s tests -v
node --test tests/test_core.mjs
```

## Architecture & Security

- **Modular Zero-Build Frontend:** `js/data.js`, `js/i18n.js`, `js/domain.js`, `js/store.js`, `js/timer.js`, `js/ai.js`, `js/views.js`, `js/app.js`
- **Offline PWA Layer:** `manifest.webmanifest`, `sw.js`, `assets/icons/*`
- **Hardened Local Server (`server.py`):** Strict `127.0.0.1` loopback binding, CSP & HTTP security headers, Cross-Origin/CSRF guard on `/api/*`, sliding-window rate limiting, and sensitive file blocking
- **Data Safety:** `infraPathPro.v1` LocalStorage persistence, automatic safety snapshots before Reset/Restore, 2 MB backup import guard, storage meter, JSON/CSV/Markdown exports
