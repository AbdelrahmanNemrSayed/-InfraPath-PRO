#!/usr/bin/env python3
"""
InfraPath Pro — Hardened Local Server, PWA Host & Gemini Interactions API Proxy.

Runs on http://127.0.0.1:4173 using Python standard library only.
Security controls:
- Strict loopback binding (127.0.0.1) & disabled Windows SO_REUSEADDR double-binding
- HTTP Security Headers (CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy)
- Cross-Origin / CSRF guard on POST /api/* (Origin & Sec-Fetch-Site verification)
- Sliding-window rate limiting on /api/gemini/chat
- Strict static file allow/block rules protecting dotfiles, server.py, docs/, tests/, scripts
- Field length bounds and Gemini Interactions API (gemini-3.8-flash default)
"""

import collections
import functools
import json
import os
import sys
import threading
import time
import traceback
import urllib.error
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT_DIR = Path(__file__).resolve().parent
GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions"
API_REVISION = "2026-05-20"
DEFAULT_MODEL = "gemini-3.8-flash"
ALLOWED_MODELS = ("gemini-3.8-flash", "gemini-4-argon", "gemini-3.5-flash-lite")

RATE_LIMIT_MAX_REQUESTS = 20
RATE_LIMIT_WINDOW_SECONDS = 60
MAX_MESSAGE_CHARS = 8000
MAX_CONTEXT_CHARS = 8000

CSP_POLICY = (
    "default-src 'self'; "
    "script-src 'self'; "
    "style-src 'self' 'unsafe-inline'; "
    "img-src 'self' data: blob:; "
    "connect-src 'self'; "
    "font-src 'self' data:; "
    "object-src 'none'; "
    "base-uri 'self'; "
    "frame-ancestors 'none'"
)

BLOCKED_TOP_DIRS = {"docs", "tests", "__pycache__"}
BLOCKED_FILES = {
    "server.py", "gemini.md", "readme.md",
    "launch-infrapath.ps1", "launch-infrapath.bat",
    "capacitor.config.json",
}

SYSTEM_INSTRUCTION_BASE = """You are InfraPath Pro AI Mentor, a Senior Network & Infrastructure Engineer coaching a learner through a 12-month Infrastructure & Network Engineering roadmap.

Workstation & Lab Constraints:
- Hardware: Lenovo ThinkPad P50 (Intel Xeon, 16 GB RAM, 512 GB NVMe SSD).
- Always keep concurrent lab VM RAM allocations <= 11-12 GB (leaving >= 4 GB free for host stability) and remind that VM snapshots are not backups.

Guidelines:
1. Respond in the learner's active language (Arabic if language is 'ar', English if 'en'), while keeping CLI commands, protocol names, and IP examples in accurate technical English.
2. Wrap all CLI commands inside fenced code blocks (```cisco, ```fortigate, ```powershell, ```bash) so the learner can copy or save them straight into InfraPath Pro Notes.
3. Give practical, actionable steps with verification commands (e.g., show vlan brief, diagnose debug flow, Test-NetConnection) and concise troubleshooting checks.
4. When recommending courses, prioritize free and official vendor training paths.
"""


class SlidingWindowRateLimiter:
    def __init__(self, max_requests: int = RATE_LIMIT_MAX_REQUESTS, window_seconds: int = RATE_LIMIT_WINDOW_SECONDS):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._lock = threading.Lock()
        self._buckets: dict[str, collections.deque] = collections.defaultdict(collections.deque)

    def allow(self, key: str, now: float | None = None) -> tuple[bool, int]:
        ts = time.monotonic() if now is None else now
        with self._lock:
            q = self._buckets[key]
            cutoff = ts - self.window_seconds
            while q and q[0] <= cutoff:
                q.popleft()
            if len(q) >= self.max_requests:
                retry_after = max(1, int(self.window_seconds - (ts - q[0])) + 1)
                return False, retry_after
            q.append(ts)
            return True, 0


def load_env_file(path: Path) -> None:
    """Load simple KEY=VALUE lines from .env.local without overriding real env vars."""
    if not path.is_file():
        return
    try:
        for raw_line in path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            key = key.strip()
            value = value.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = value
    except OSError:
        pass


def get_server_api_key() -> str:
    return os.environ.get("GEMINI_API_KEY", "").strip()


def extract_interaction_text(payload: dict) -> str:
    """Extract assistant text from Gemini Interactions API JSON response."""
    if isinstance(payload.get("output_text"), str) and payload["output_text"].strip():
        return payload["output_text"].strip()

    steps = payload.get("steps")
    if isinstance(steps, list):
        trailing = []
        for step in reversed(steps):
            if not isinstance(step, dict):
                continue
            step_type = step.get("type", "")
            if step_type == "model_output":
                parts = step.get("content") or step.get("outputs") or []
                if isinstance(parts, str):
                    trailing.append(parts)
                elif isinstance(parts, list):
                    chunk = "\n".join(
                        p.get("text", "")
                        for p in parts
                        if isinstance(p, dict) and p.get("type") == "text" and p.get("text")
                    )
                    if chunk:
                        trailing.append(chunk)
            elif trailing:
                break
        if trailing:
            return "\n\n".join(reversed(trailing)).strip()

    outputs = payload.get("outputs")
    if isinstance(outputs, list):
        texts = [
            item.get("text", "")
            for item in outputs
            if isinstance(item, dict) and item.get("type") == "text" and item.get("text")
        ]
        if texts:
            return "\n\n".join(texts).strip()

    return ""


def is_allowed_origin(origin: str | None, sec_fetch_site: str | None, port: int) -> bool:
    """Reject cross-site requests to protect local API keys from CSRF/drive-by abuse."""
    if sec_fetch_site and sec_fetch_site.strip().lower() == "cross-site":
        return False
    if not origin:
        return True
    norm = origin.strip().rstrip("/").lower()
    allowed = {
        f"http://127.0.0.1:{port}",
        f"http://localhost:{port}",
        f"http://[::1]:{port}",
    }
    return norm in allowed


class InfraPathServer(ThreadingHTTPServer):
    allow_reuse_address = os.name != "nt"
    daemon_threads = True

    def __init__(self, server_address, RequestHandlerClass, rate_limiter: SlidingWindowRateLimiter | None = None):
        super().__init__(server_address, RequestHandlerClass)
        self.rate_limiter = rate_limiter or SlidingWindowRateLimiter()

    def handle_error(self, request, client_address) -> None:
        print(f"[ERROR] Request from {client_address} failed:", flush=True)
        traceback.print_exc(file=sys.stdout)
        sys.stdout.flush()


class InfraPathHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".webmanifest": "application/manifest+json; charset=utf-8",
        ".svg": "image/svg+xml",
        ".js": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".html": "text/html; charset=utf-8",
    }

    def log_message(self, format: str, *args) -> None:
        try:
            msg = f"{self.address_string()} - - [{self.log_date_time_string()}] {format % args}\n"
            if sys.stdout is not None:
                sys.stdout.write(msg)
                sys.stdout.flush()
        except Exception:
            pass

    def end_headers(self) -> None:
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
        self.send_header("Content-Security-Policy", CSP_POLICY)
        super().end_headers()

    def _send_json(self, status: int, data: dict, extra_headers: dict[str, str] | None = None) -> None:
        raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        if extra_headers:
            for k, v in extra_headers.items():
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(raw)

    def _is_blocked_path(self, path: str) -> bool:
        norm = path.replace("\\", "/").lower().strip("/")
        segments = [seg for seg in norm.split("/") if seg]
        if not segments:
            return False
        if any(seg.startswith(".") or seg == ".." for seg in segments):
            return True
        if segments[0] in BLOCKED_TOP_DIRS:
            return True
        if norm in BLOCKED_FILES or segments[-1].endswith(".py") or segments[-1].endswith(".pyc"):
            return True
        return False

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path == "/api/gemini/status":
            self._send_json(200, {
                "serverMode": True,
                "configured": bool(get_server_api_key()),
                "defaultModel": DEFAULT_MODEL,
                "allowedModels": list(ALLOWED_MODELS),
            })
            return

        if self._is_blocked_path(parsed.path):
            self.send_error(404, "Not found")
            return

        super().do_GET()

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path != "/api/gemini/chat":
            self._send_json(404, {"error": "Unknown API endpoint"})
            return

        port = self.server.server_address[1]
        if not is_allowed_origin(self.headers.get("Origin"), self.headers.get("Sec-Fetch-Site"), port):
            self._send_json(403, {"error": "Cross-origin requests are not allowed.", "code": "FORBIDDEN_ORIGIN"})
            return

        client_ip = self.client_address[0] if self.client_address else "local"
        allowed, retry_after = self.server.rate_limiter.allow(client_ip)
        if not allowed:
            self._send_json(
                429,
                {"error": "Rate limit exceeded. Please wait before sending more messages.", "code": "RATE_LIMITED"},
                extra_headers={"Retry-After": str(retry_after)},
            )
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0
        if length <= 0 or length > 200_000:
            self._send_json(400, {"error": "Invalid request payload size"})
            return

        try:
            body = json.loads(self.rfile.read(length).decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            self._send_json(400, {"error": "Malformed JSON body"})
            return

        message = str(body.get("message", "")).strip()
        if not message:
            self._send_json(400, {"error": "Message is required"})
            return
        if len(message) > MAX_MESSAGE_CHARS:
            self._send_json(400, {"error": f"Message exceeds {MAX_MESSAGE_CHARS} characters."})
            return

        api_key = get_server_api_key() or self.headers.get("X-Session-Gemini-Key", "").strip()
        if not api_key:
            self._send_json(400, {
                "error": "GEMINI_API_KEY is not configured on the server.",
                "code": "MISSING_API_KEY",
            })
            return

        model = str(body.get("model", DEFAULT_MODEL)).strip()
        if model not in ALLOWED_MODELS:
            model = DEFAULT_MODEL

        language = "ar" if body.get("language") == "ar" else "en"
        context_summary = str(body.get("contextSummary", "")).strip()[:MAX_CONTEXT_CHARS]
        prev_id = str(body.get("previousInteractionId", "")).strip()[:200]

        system_instruction = SYSTEM_INSTRUCTION_BASE
        system_instruction += f"\nActive UI Language: {'Arabic (العربية)' if language == 'ar' else 'English'}.\n"
        if context_summary:
            system_instruction += f"\nLive Learner Context from InfraPath Pro:\n{context_summary}\n"

        req_payload = {
            "model": model,
            "system_instruction": system_instruction,
            "input": message,
        }
        if prev_id:
            req_payload["previous_interaction_id"] = prev_id

        req = urllib.request.Request(
            GEMINI_ENDPOINT,
            data=json.dumps(req_payload).encode("utf-8"),
            method="POST",
            headers={
                "Content-Type": "application/json",
                "x-goog-api-key": api_key,
                "Api-Revision": API_REVISION,
            },
        )

        try:
            with urllib.request.urlopen(req, timeout=45) as resp:
                resp_data = json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as err:
            raw_err = err.read().decode("utf-8", errors="replace")
            detail = raw_err
            try:
                parsed_err = json.loads(raw_err)
                detail = parsed_err.get("error", {}).get("message", raw_err)
            except json.JSONDecodeError:
                pass
            self._send_json(502, {
                "error": f"Gemini API error ({err.code}): {detail}",
                "code": "UPSTREAM_ERROR",
            })
            return
        except urllib.error.URLError as err:
            self._send_json(502, {
                "error": f"Could not reach Gemini API: {err.reason}",
                "code": "NETWORK_ERROR",
            })
            return

        text = extract_interaction_text(resp_data)
        self._send_json(200, {
            "text": text or "(Empty response from Gemini)",
            "interactionId": resp_data.get("id", ""),
            "model": model,
        })


def main() -> None:
    load_env_file(ROOT_DIR / ".env.local")
    host = os.environ.get("HOST", "127.0.0.1")
    port = int(os.environ.get("PORT", "4173"))
    handler = functools.partial(InfraPathHandler, directory=str(ROOT_DIR))
    httpd = InfraPathServer((host, port), handler)
    key_state = "configured" if get_server_api_key() else "not set (offline prompt mode / session key ready)"
    print(f"InfraPath Pro running at http://{host}:{port}", flush=True)
    print(f"Gemini API key: {key_state}", flush=True)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down InfraPath Pro server.", flush=True)
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
