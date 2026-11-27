import functools
import json
import os
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

import notion_service  # noqa: E402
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
            "/notion_service.py",
            "/.env.local",
            "/.notion_store.json",
            "/.notion_secret.key",
            "/.git/config",
            "/.agents/rules/infrapath-guidelines.md",
            "/docs/AI_PLAYBOOK.md",
            "/documentation/API_DOCUMENTATION.md",
            "/PROJECT_COMPLETE_DOCUMENTATION.md",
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

    def test_workspace_and_sync_endpoints(self):
        with self._get("/api/workspaces") as resp:
            self.assertEqual(resp.status, 200)
            data = json.loads(resp.read().decode("utf-8"))
            self.assertIn("workspaces", data)
            self.assertTrue(len(data["workspaces"]) >= 1)

        with self._get("/api/sync/status") as resp:
            self.assertEqual(resp.status, 200)
            data = json.loads(resp.read().decode("utf-8"))
            self.assertTrue(data["online"])

        with self._get("/api/topology") as resp:
            self.assertEqual(resp.status, 200)
            data = json.loads(resp.read().decode("utf-8"))
            self.assertIn("topologies", data)

    def test_ssh_endpoints(self):
        with self._get("/api/ssh/status") as resp:
            self.assertEqual(resp.status, 200)
            data = json.loads(resp.read().decode("utf-8"))
            self.assertTrue(data["enabled"])

        with self._get("/api/ssh/devices") as resp:
            self.assertEqual(resp.status, 200)
            data = json.loads(resp.read().decode("utf-8"))
            self.assertIn("devices", data)

        with self._post_json(
            "/api/ssh/verify",
            {
                "host": "192.168.1.1",
                "port": 22,
                "platform": "cisco_ios",
                "command": "show ip interface brief",
                "expected": "up",
                "matchType": "status",
                "simulate": True,
            },
        ) as resp:
            self.assertEqual(resp.status, 200)
            data = json.loads(resp.read().decode("utf-8"))
            self.assertTrue(data["passed"])
            self.assertTrue(data["isSimulated"])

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

    def test_notion_status_and_csrf_guard(self):
        with self._get("/api/notion/status") as resp:
            self.assertEqual(resp.status, 200)
            data = json.loads(resp.read().decode("utf-8"))
            self.assertTrue(data["serverMode"])
            self.assertEqual(data["apiVersion"], "2026-03-11")
            self.assertNotIn("access_token", json.dumps(data))
            self.assertNotIn("client_secret", json.dumps(data))

        with self.assertRaises(urllib.error.HTTPError) as ctx:
            self._post_json(
                "/api/notion/sync/note",
                {"note": {"title": "Test"}},
                headers={"Origin": "https://evil.example", "Sec-Fetch-Site": "cross-site"},
            )
        self.assertEqual(ctx.exception.code, 403)


class FakeNotionTransport:
    """In-memory mock of official Notion REST API v2026-03-11 for deterministic integration testing."""

    def __init__(self):
        self.calls = []
        self.pages = {
            "parent-root-1": {
                "id": "parent-root-1",
                "url": "https://www.notion.so/parentroot1",
                "parent": {"type": "workspace", "workspace": True},
                "properties": {"title": {"type": "title", "title": [{"plain_text": "My Workspace Home"}]}},
            }
        }
        self.blocks = {"parent-root-1": []}
        self.databases = {}
        self.counter = 0
        self.fail_next_429 = False
        self.revoked_tokens = []

    def _next_id(self, prefix: str) -> str:
        self.counter += 1
        return f"{prefix}-{self.counter}"

    def __call__(self, method: str, url: str, headers: dict, body: bytes | None, timeout: int):
        payload = json.loads(body.decode("utf-8")) if body else {}
        self.calls.append((method, url, headers, payload))

        if self.fail_next_429:
            self.fail_next_429 = False
            return 429, {"retry-after": "0.5"}, json.dumps({"message": "Rate limited"}).encode("utf-8")

        if url.endswith("/oauth/token"):
            return 200, {}, json.dumps({
                "access_token": "ntn_v1_secret_test_token_12345",
                "token_type": "bearer",
                "bot_id": "bot-1",
                "workspace_id": "ws-1",
                "workspace_name": "Engineering HQ",
                "workspace_icon": "",
                "owner": {"type": "user"},
            }).encode("utf-8")

        if url.endswith("/oauth/revoke"):
            self.revoked_tokens.append(payload.get("token"))
            return 200, {}, b"{}"

        if url.endswith("/search"):
            return 200, {}, json.dumps({"results": list(self.pages.values()), "has_more": False}).encode("utf-8")

        if method == "GET" and "/blocks/" in url and "/children" in url:
            bid = url.split("/blocks/")[1].split("/children")[0]
            return 200, {}, json.dumps({"results": self.blocks.get(bid, []), "has_more": False}).encode("utf-8")

        if method == "PATCH" and "/blocks/" in url and "/children" in url:
            bid = url.split("/blocks/")[1].split("/children")[0]
            children = payload.get("children", [])
            assert len(children) <= 100, "Notion API allows max 100 blocks per append call"
            created = []
            for ch in children:
                item = {**ch, "id": self._next_id("blk")}
                self.blocks.setdefault(bid, []).append(item)
                created.append(item)
            return 200, {}, json.dumps({"results": created}).encode("utf-8")

        if method == "PATCH" and "/blocks/" in url:
            bid = url.split("/blocks/")[1]
            return 200, {}, json.dumps({"id": bid, **payload}).encode("utf-8")

        if method == "POST" and url.endswith("/pages"):
            pid = self._next_id("page")
            parent = payload.get("parent", {})
            props = payload.get("properties", {})
            title_parts = (props.get("title") or props.get("Name") or {}).get("title", [])
            title_text = "".join(p.get("text", {}).get("content", "") for p in title_parts)
            page = {
                "id": pid,
                "url": f"https://www.notion.so/{pid}",
                "parent": parent,
                "properties": props,
            }
            self.pages[pid] = page
            self.blocks[pid] = []
            for ch in payload.get("children", []):
                self.blocks[pid].append({**ch, "id": self._next_id("blk")})
            if parent.get("type") == "page_id":
                self.blocks.setdefault(parent["page_id"], []).append({
                    "id": pid,
                    "type": "child_page",
                    "child_page": {"title": title_text},
                })
            return 200, {}, json.dumps(page).encode("utf-8")

        if method == "GET" and "/pages/" in url:
            pid = url.split("/pages/")[1]
            if pid in self.pages:
                return 200, {}, json.dumps(self.pages[pid]).encode("utf-8")
            return 404, {}, json.dumps({"message": "Not found"}).encode("utf-8")

        if method == "PATCH" and "/pages/" in url:
            pid = url.split("/pages/")[1]
            self.pages[pid]["properties"] = payload.get("properties", self.pages[pid]["properties"])
            return 200, {}, json.dumps(self.pages[pid]).encode("utf-8")

        if method == "POST" and url.endswith("/databases"):
            db_id = self._next_id("db")
            ds_id = self._next_id("ds")
            title_text = "".join(p.get("text", {}).get("content", "") for p in payload.get("title", []))
            db = {
                "id": db_id,
                "url": f"https://www.notion.so/{db_id}",
                "data_sources": [{"id": ds_id, "name": title_text}],
                "initial_data_source": payload.get("initial_data_source", {}),
            }
            self.databases[db_id] = db
            parent_id = payload["parent"]["page_id"]
            self.blocks.setdefault(parent_id, []).append({
                "id": db_id,
                "type": "child_database",
                "child_database": {"title": title_text},
            })
            return 200, {}, json.dumps(db).encode("utf-8")

        if method == "GET" and "/databases/" in url:
            db_id = url.split("/databases/")[1]
            return 200, {}, json.dumps(self.databases[db_id]).encode("utf-8")

        if method == "POST" and "/data_sources/" in url and url.endswith("/query"):
            ds_id = url.split("/data_sources/")[1].split("/query")[0]
            target_name = ((payload.get("filter") or {}).get("title") or {}).get("equals", "")
            matches = []
            for p in self.pages.values():
                if (p.get("parent") or {}).get("data_source_id") == ds_id:
                    if not target_name or notion_service.extract_page_title(p) == target_name:
                        matches.append(p)
            return 200, {}, json.dumps({"results": matches, "has_more": False}).encode("utf-8")

        return 404, {}, json.dumps({"message": f"Unhandled mock route: {method} {url}"}).encode("utf-8")


class TestNotionIntegration(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.transport = FakeNotionTransport()
        self.env_patch = mock.patch.dict(os.environ, {
            "NOTION_CLIENT_ID": "test-client-id",
            "NOTION_CLIENT_SECRET": "test-client-secret",
            "NOTION_REDIRECT_URI": "http://127.0.0.1:4173/api/notion/oauth/callback",
        })
        self.env_patch.start()
        self.svc = notion_service.NotionIntegrationService(
            self.root, transport=self.transport, sleep_fn=lambda _: None
        )

    def tearDown(self):
        self.env_patch.stop()
        self.tmp.cleanup()

    def test_encrypted_token_store_and_tamper_detection(self):
        store = self.svc.store
        store.save({"access_token": "ntn_v1_top_secret", "workspace_name": "Lab"})
        raw_disk = store.store_path.read_text(encoding="utf-8")
        self.assertNotIn("ntn_v1_top_secret", raw_disk)
        self.assertEqual(store.load()["access_token"], "ntn_v1_top_secret")

        # Tampering with MAC/ciphertext must fail integrity check cleanly
        env = json.loads(raw_disk)
        env["ct"] = "AAAA" + env["ct"][4:]
        store.store_path.write_text(json.dumps(env), encoding="utf-8")
        self.assertEqual(store.load(), {})

    def test_full_oauth_workspace_setup_sync_and_revoke_flow(self):
        # 1. Start OAuth & validate state protection
        oauth = self.svc.start_oauth()
        self.assertIn("https://api.notion.com/v1/oauth/authorize", oauth["authUrl"])
        self.assertIn("owner=user", oauth["authUrl"])

        with self.assertRaises(notion_service.NotionApiError) as bad_state:
            self.svc.complete_oauth_callback("auth-code-1", "wrong-state")
        self.assertEqual(bad_state.exception.code, "INVALID_OAUTH_STATE")

        # 2. Complete OAuth callback
        status = self.svc.complete_oauth_callback("auth-code-1", oauth["state"])
        self.assertTrue(status["connected"])
        self.assertEqual(status["workspaceName"], "Engineering HQ")
        self.assertNotIn("ntn_v1_secret_test_token_12345", json.dumps(status))

        # 3. Provision workspace structure — idempotent duplicate prevention
        setup1 = self.svc.setup_workspace_structure("parent-root-1", "My Workspace Home")
        self.assertEqual(len(setup1["created"]), 10)  # root + 8 sections + master DB
        self.assertEqual(len(setup1["reused"]), 0)
        db_schema = list(self.transport.databases.values())[0]["initial_data_source"]["properties"]
        for prop in [
            "Name", "Category", "Subject", "Status", "Priority",
            "Created Date", "Last Updated", "Tags", "Source Application", "Synchronization Status",
        ]:
            self.assertIn(prop, db_schema)

        setup2 = self.svc.setup_workspace_structure("parent-root-1", "My Workspace Home")
        self.assertEqual(setup2["created"], [])
        self.assertEqual(len(setup2["reused"]), 10)

        # 4. Sync subject with 11-section template + large note chunking + rate-limit retry
        self.transport.fail_next_429 = True
        subject = {
            "id": "subj-ospf",
            "name": "OSPF Enterprise Routing",
            "category": "IT & Networking",
            "description": "Single and multi-area OSPF design.",
            "objectives": ["Configure Area 0", "Verify neighbor states"],
            "tags": ["OSPF", "CCNA"],
            "status": "In progress",
            "priority": "High",
            "progress": 40,
            "createdAt": "2026-11-18",
        }
        big_note = {
            "id": "note-ospf-1",
            "title": "OSPF Neighbor States",
            "category": "Cisco",
            "subjectId": "subj-ospf",
            "tags": ["OSPF"],
            "content": ("OSPF uses Hello packets. " * 220) + "\n\n```cisco\nshow ip ospf neighbor\n```",
            "contentHash": "hash-v1",
            "createdAt": "2026-11-18",
        }
        res1 = self.svc.sync_subject(subject, [big_note])
        self.assertEqual(res1["action"], "created")
        page_blocks = self.transport.blocks[res1["notionPageId"]]
        headings = [
            notion_service.extract_block_plain_text(b)
            for b in page_blocks if b.get("type") == "heading_2"
        ]
        for expected_h in [
            "Overview", "Learning Objectives", "Study Notes", "Technical Explanations",
            "Code Examples", "Practical Exercises", "Important Takeaways",
            "Questions & Research", "Resources & References", "Learning Progress", "Last Updated",
        ]:
            self.assertIn(expected_h, headings)

        # Ensure rich_text stays <= 2000 chars per text element
        for blk in page_blocks:
            bdata = blk.get(blk.get("type", ""), {})
            if isinstance(bdata, dict):
                for rt in bdata.get("rich_text", []):
                    self.assertLessEqual(len(rt.get("text", {}).get("content", "")), 2000)

        # 5. Re-sync identical note -> zero duplicate blocks appended
        before_count = len(self.transport.blocks[res1["notionPageId"]])
        subject["notion"] = {"pageId": res1["notionPageId"], "url": res1["notionUrl"]}
        res2 = self.svc.sync_subject(subject, [big_note])
        self.assertEqual(res2["action"], "updated")
        self.assertEqual(res2["appendedBlocks"], 0)
        self.assertEqual(len(self.transport.blocks[res1["notionPageId"]]), before_count)

        # 6. Sync new note to existing subject -> appends non-destructively
        note2 = {
            "id": "note-ospf-2",
            "title": "DR/BDR Election",
            "category": "Cisco",
            "subjectId": "subj-ospf",
            "tags": ["OSPF"],
            "content": "Highest router priority wins DR election.",
            "contentHash": "hash-v2",
            "createdAt": "2026-11-18",
        }
        res3 = self.svc.sync_note(note2, subject)
        self.assertEqual(res3["notionPageId"], res1["notionPageId"])
        self.assertGreater(len(self.transport.blocks[res1["notionPageId"]]), before_count)

        # Verify ZERO DELETE calls were ever made
        self.assertFalse(any(m == "DELETE" for m, _, _, _ in self.transport.calls))

        # 7. Disconnect & revoke token
        disc = self.svc.disconnect()
        self.assertTrue(disc["disconnected"])
        self.assertTrue(disc["tokenRevoked"])
        self.assertEqual(self.transport.revoked_tokens, ["ntn_v1_secret_test_token_12345"])
        self.assertFalse(self.svc.get_public_status()["connected"])


class TestDiscoveryAndNocService(unittest.TestCase):
    def setUp(self):
        from discovery_service import DiscoveryService
        self.svc = DiscoveryService()

    def test_ping_sweep_validation_and_simulation(self):
        res = self.svc.ping_sweep("192.168.10.0/24")
        self.assertTrue(res["ok"])
        self.assertEqual(res["cidr"], "192.168.10.0/24")
        self.assertGreater(len(res["hosts"]), 0)
        self.assertTrue(any(h["ip"].endswith(".1") for h in res["hosts"]))

        with self.assertRaises(ValueError):
            self.svc.ping_sweep("10.0.0.0/16")

    def test_port_scan_inference(self):
        res = self.svc.port_scan("192.168.10.1", ports=[22, 80, 443])
        self.assertTrue(res["ok"])
        self.assertGreater(res["openCount"], 0)
        self.assertIn("suggestedType", res)

    def test_poll_targets(self):
        targets = [
            {"id": "t1", "name": "Local Server", "host": "127.0.0.1", "port": 4173}
        ]
        res = self.svc.poll_targets(targets)
        self.assertTrue(res["ok"])
        self.assertEqual(len(res["targets"]), 1)
        self.assertIn(res["targets"][0]["status"], ("up", "down", "degraded"))


if __name__ == "__main__":
    unittest.main()
