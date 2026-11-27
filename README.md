# InfraPath Pro 2.0

InfraPath Pro 2.0 is an enterprise-grade, offline-first, bilingual (English + Arabic with full RTL) learning management system and network engineering workspace tailored for a **12-month Infrastructure & Network Engineer roadmap**.

## What's New in 2.0 (Phase 3 & Phase 4)

1. **Interactive Network Topology Canvas (`#topology`):**
   - Drag-and-drop vector topology editor with Routers, Switches, Firewalls, Servers, Access Points, and Workstations.
   - Dynamic SVG link connections with interface labels, speed negotiation, and 802.1Q VLAN tagging.
   - Deep two-way integration with the IPAM database for one-click placement of recorded infrastructure devices.
   - Pan and zoom camera navigation, properties inspector, and canonical JSON export/import.

2. **Automated Lab SSH Verifier (`#sshVerifier`):**
   - Secure local execution of read-only network inspection commands against private lab equipment (Cisco IOS, Fortinet FortiOS, Linux).
   - Windows DPAPI credential encryption (`CryptProtectData`) with in-memory zeroing.
   - Multi-answer DNS resolution check and strict RFC 1918 private IP pinning preventing DNS rebinding.
   - Anchored regex command allowlists rejecting shell metacharacters and injection attempts.
   - Structured verification results (`contains`, `not_contains`, `regex`, `status`) and offline simulation mode.

3. **Certification Exam Simulator (`#exams`):**
   - 100 independently authored original practice scenarios (60 CCNA 200-301 + 40 Fortinet NSE 4).
   - 100% bilingual parity across all questions, multiple-choice options, and deep technical rationales.
   - Dual modes: Study Mode (instant feedback with rationale) and Timed Exam Mode (countdown timer and question matrix).
   - Domain-by-domain percentage performance scorecard and persistent attempt history.

4. **Multi-Tenancy, Team Workspaces & RBAC (`#workspaces`):**
   - Defaults to frictionless Personal Workspace (`ws-personal`).
   - 4-tier Role-Based Access Control: Owner, Admin, Member, Viewer with privilege escalation prevention.
   - Workspace switching, member invitation/revocation, and tamper-evident audit logs.
   - PostgreSQL 15+ Row Level Security (RLS) schema with unforgeable session context.

5. **Local-First Cloud Synchronization:**
   - Monotonic Hybrid Logical Clocks (HLC) and Vector Clocks for deterministic causal ordering.
   - Offline mutation queue in IndexedDB (`sync_queue`) with idempotent replay.
   - Conflict resolution: Last-Write-Wins (LWW) for scalar entities and Conflict Branching for composite documents.

---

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

InfraPath Pro 2.0 maintains a comprehensive automated test suite with **88 automated tests** passing at 100%:

```powershell
# Run all Node.js unit tests (52 tests across 8 suites):
node --test tests/test_core.mjs tests/test_storage.mjs tests/test_phase2b_verification.mjs tests/test_ipam.mjs tests/test_sync.mjs tests/test_topology.mjs tests/test_exam_engine.mjs tests/test_views_integration.mjs

# Run all Python security and server tests (36 tests across 4 suites):
python -m unittest discover -s tests -p "test_*.py"
```

## Architecture & Security

- **Modular Zero-Build Frontend:** `js/data.js`, `js/i18n.js`, `js/domain.js`, `js/store.js`, `js/sync-engine.js`, `js/topology.js`, `js/exam-data.js`, `js/exam-engine.js`, `js/timer.js`, `js/ai.js`, `js/notion.js`, `js/views.js`, `js/app.js`
- **Offline PWA Layer:** `manifest.webmanifest`, `sw.js` (v5 cache), `assets/icons/*`
- **Hardened Local Server (`server.py`):** Strict `127.0.0.1` loopback binding, CSP & HTTP security headers, Cross-Origin/CSRF guard on `/api/*`, sliding-window rate limiting, and sensitive file blocking.
- **Cloud Backend Service (`cloud_server.py`):** FastAPI / asyncpg service with PostgreSQL RLS isolation, Argon2id/PBKDF2 authentication, and HMAC session assertion.
- **Data Safety:** Multi-generational backups (`backups/`), IndexedDB authoritative storage with LocalStorage fallback, automatic safety snapshots before Reset/Restore, 2 MB backup import guard, and JSON/CSV/Markdown exports.
