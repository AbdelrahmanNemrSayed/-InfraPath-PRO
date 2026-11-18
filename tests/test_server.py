import functools
import json
import sys
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

import server  # noqa: E402


class TestServerHelpers(unittest.TestCase):
    def test_extract_interaction_text_variants(self):
        self.assertEqual(server.extract_interaction_text({"output_text": "hello"}), "hello")
        self.assertEqual(
            server.extract_interaction_text({
                "steps": [
                    {"type": "thought", "content": [{"type": "text", "text": "internal"}]},
                    {"type": "model_output", "content": [{"type": "text", "text": "final answer"}]},
                ]
            }),
            "final answer",
        )
        self.assertEqual(
            server.extract_interaction_text({"outputs": [{"type": "text", "text": "fallback output"}]}),
            "fallback output",
        )

    def test_origin_guard(self):
        self.assertTrue(server.is_allowed_origin("http://127.0.0.1:4173", "same-origin", 4173))
        self.assertTrue(server.is_allowed_origin("http://localhost:4173", "same-site", 4173))
        self.assertTrue(server.is_allowed_origin(None, None, 4173))
        self.assertFalse(server.is_allowed_origin("https://evil.example", "cross-site", 4173))
        self.assertFalse(server.is_allowed_origin("http://127.0.0.1:9999", None, 4173))
        self.assertFalse(server.is_allowed_origin(None, "cross-site", 4173))

    def test_rate_limiter(self):
        rl = server.SlidingWindowRateLimiter(max_requests=2, window_seconds=10)
        self.assertEqual(rl.allow("127.0.0.1", now=100.0)[0], True)
        self.assertEqual(rl.allow("127.0.0.1", now=101.0)[0], True)
        allowed, retry_after = rl.allow("127.0.0.1", now=102.0)
        self.assertFalse(allowed)
        self.assertGreaterEqual(retry_after, 1)
        self.assertEqual(rl.allow("127.0.0.1", now=111.0)[0], True)


class TestHttpServerIntegration(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        handler = functools.partial(server.InfraPathHandler, directory=str(server.ROOT_DIR))
        cls.limiter = server.SlidingWindowRateLimiter(max_requests=5, window_seconds=60)
        cls.httpd = server.InfraPathServer(("127.0.0.1", 0), handler, rate_limiter=cls.limiter)
        cls.port = cls.httpd.server_address[1]
        cls.base = f"http://127.0.0.1:{cls.port}"
        cls.thread = threading.Thread(target=cls.httpd.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.httpd.server_close()

    def _get(self, path):
        return urllib.request.urlopen(f"{self.base}{path}", timeout=5)

    def _post_json(self, path, payload, headers=None):
        hdrs = {"Content-Type": "application/json", **(headers or {})}
        req = urllib.request.Request(
            f"{self.base}{path}",
            data=json.dumps(payload).encode("utf-8"),
            method="POST",
            headers=hdrs,
        )
        return urllib.request.urlopen(req, timeout=5)

    def test_security_headers_and_pwa_assets(self):
        with self._get("/") as resp:
            self.assertEqual(resp.status, 200)
            self.assertEqual(resp.headers.get("X-Content-Type-Options"), "nosniff")
            self.assertEqual(resp.headers.get("X-Frame-Options"), "DENY")
            self.assertEqual(resp.headers.get("Referrer-Policy"), "no-referrer")
            self.assertIn("default-src 'self'", resp.headers.get("Content-Security-Policy", ""))

        with self._get("/manifest.webmanifest") as resp:
            self.assertEqual(resp.status, 200)
            self.assertIn("manifest+json", resp.headers.get("Content-Type", ""))
            manifest = json.loads(resp.read().decode("utf-8"))
            self.assertEqual(manifest["display"], "standalone")

        with self._get("/sw.js") as resp:
            self.assertEqual(resp.status, 200)

        with self._get("/assets/icons/icon-192.png") as resp:
            self.assertEqual(resp.status, 200)
            self.assertTrue(resp.read(8).startswith(b"\x89PNG"))

    def test_blocked_sensitive_paths(self):
        blocked = [
            "/server.py",
            "/.env.local",
            "/.git/config",
            "/.agents/rules/infrapath-guidelines.md",
            "/docs/AI_PLAYBOOK.md",
            "/tests/test_server.py",
            "/GEMINI.md",
            "/README.md",
            "/Launch-InfraPath.bat",
            "/capacitor.config.json",
        ]
        for path in blocked:
            with self.subTest(path=path):
                with self.assertRaises(urllib.error.HTTPError) as ctx:
                    self._get(path)
                self.assertEqual(ctx.exception.code, 404)

    def test_gemini_status_endpoint(self):
        with self._get("/api/gemini/status") as resp:
            self.assertEqual(resp.status, 200)
            data = json.loads(resp.read().decode("utf-8"))
            self.assertTrue(data["serverMode"])
            self.assertEqual(data["defaultModel"], "gemini-3.8-flash")
            self.assertIn("gemini-4-argon", data["allowedModels"])

    def test_csrf_cross_origin_rejected(self):
        with self.assertRaises(urllib.error.HTTPError) as ctx:
            self._post_json(
                "/api/gemini/chat",
                {"message": "hi"},
                headers={"Origin": "https://attacker.example", "Sec-Fetch-Site": "cross-site"},
            )
        self.assertEqual(ctx.exception.code, 403)

    def test_chat_validation_and_rate_limit(self):
        # Empty message rejected (400)
        with self.assertRaises(urllib.error.HTTPError) as ctx:
            self._post_json("/api/gemini/chat", {"message": "   "})
        self.assertEqual(ctx.exception.code, 400)

        # Oversized message rejected (400)
        with self.assertRaises(urllib.error.HTTPError) as ctx:
            self._post_json("/api/gemini/chat", {"message": "x" * 9000})
        self.assertEqual(ctx.exception.code, 400)

        # Exhaust remaining requests to verify 429 rate limit
        got_429 = False
        for _ in range(6):
            try:
                self._post_json("/api/gemini/chat", {"message": "hello"})
            except urllib.error.HTTPError as err:
                if err.code == 429:
                    got_429 = True
                    self.assertIsNotNone(err.headers.get("Retry-After"))
                    break
        self.assertTrue(got_429, "Expected HTTP 429 after exceeding sliding-window limit")


if __name__ == "__main__":
    unittest.main()
