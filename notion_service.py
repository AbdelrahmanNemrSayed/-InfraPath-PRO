#!/usr/bin/env python3
"""
InfraPath Pro — Automated Notion OAuth 2.0, Workspace Provisioning & Sync Engine.

Pure Python standard library implementation adhering to Notion API 2026-03-11:
- Official Notion OAuth 2.0 Authorization Code Grant with CSRF state validation
- Server-side encrypted token persistence (.notion_store.json) — never exposed to frontend
- Token revocation via POST /v1/oauth/revoke on disconnect
- Idempotent workspace structure creation (MY LEARNING KNOWLEDGE BASE, 8 section pages, MY LEARNING DATABASE)
- Professional 11-section Subject Documentation template with Markdown & code block conversion
- Non-destructive incremental Note synchronization with duplicate prevention & rate-limit backoff
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable

NOTION_API_BASE = "https://api.notion.com/v1"
NOTION_AUTH_URL = "https://api.notion.com/v1/oauth/authorize"
NOTION_TOKEN_URL = "https://api.notion.com/v1/oauth/token"
NOTION_REVOKE_URL = "https://api.notion.com/v1/oauth/revoke"
NOTION_VERSION = "2026-03-11"

MAX_BLOCKS_PER_APPEND = 100
MAX_RICH_TEXT_CHARS = 1950
OAUTH_STATE_TTL_SECONDS = 600
MAX_RETRIES = 3

ROOT_PAGE_TITLE = "MY LEARNING KNOWLEDGE BASE"
MASTER_DATABASE_TITLE = "MY LEARNING DATABASE"

WORKSPACE_SECTIONS = [
    "Learning Dashboard",
    "Programming & Development",
    "IT & Networking",
    "Artificial Intelligence",
    "Personal Learning Notes",
    "Projects & Practical Exercises",
    "Resources & References",
    "Learning Archive",
]

CATEGORY_TO_SECTION = {
    "IT & Networking": "IT & Networking",
    "Networking": "IT & Networking",
    "Cisco": "IT & Networking",
    "Windows Server": "IT & Networking",
    "Active Directory": "IT & Networking",
    "Firewalls": "IT & Networking",
    "VMware": "IT & Networking",
    "Hyper-V": "IT & Networking",
    "Linux": "IT & Networking",
    "Cloud": "IT & Networking",
    "Troubleshooting": "IT & Networking",
    "Programming & Development": "Programming & Development",
    "PowerShell": "Programming & Development",
    "Python": "Programming & Development",
    "Artificial Intelligence": "Artificial Intelligence",
    "AI": "Artificial Intelligence",
    "Personal Learning Notes": "Personal Learning Notes",
    "Projects & Practical Exercises": "Projects & Practical Exercises",
    "Resources & References": "Resources & References",
    "Learning Archive": "Learning Archive",
}

NOTION_CODE_LANGUAGES = {
    "abap", "agda", "arduino", "ascii art", "assembly", "bash", "basic", "bnf",
    "c", "c#", "c++", "clojure", "coffeescript", "coq", "css", "dart", "dhall",
    "diff", "docker", "ebnf", "elixir", "elm", "erlang", "f#", "flow", "fortran",
    "gherkin", "glsl", "go", "graphql", "groovy", "haskell", "hcl", "html", "idris",
    "java", "javascript", "json", "julia", "kotlin", "latex", "less", "lisp",
    "livescript", "llvm ir", "lua", "makefile", "markdown", "markup", "matlab",
    "mathematica", "mermaid", "nix", "notion formula", "objective-c", "ocaml",
    "pascal", "perl", "php", "plain text", "powershell", "prolog", "protobuf",
    "purescript", "python", "r", "racket", "reason", "ruby", "rust", "sass",
    "scala", "scheme", "scss", "shell", "smalltalk", "solidity", "sql", "swift",
    "toml", "typescript", "vb.net", "verilog", "vhdl", "visual basic",
    "webassembly", "xml", "yaml", "java/c/c++/c#",
}

CODE_LANG_ALIASES = {
    "sh": "bash",
    "zsh": "bash",
    "cmd": "shell",
    "bat": "shell",
    "ps1": "powershell",
    "pwsh": "powershell",
    "py": "python",
    "js": "javascript",
    "ts": "typescript",
    "yml": "yaml",
    "md": "markdown",
    "txt": "plain text",
    "text": "plain text",
    "cli": "plain text",
    "cisco": "plain text",
    "ios": "plain text",
    "fortigate": "plain text",
    "mikrotik": "plain text",
    "dockerfile": "docker",
    "csharp": "c#",
    "cpp": "c++",
}


class NotionApiError(Exception):
    def __init__(self, message: str, status_code: int = 502, code: str = "NOTION_API_ERROR"):
        super().__init__(message)
        self.status_code = status_code
        self.code = code


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def utc_today_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


def _sanitize_error_text(text: str) -> str:
    """Strip anything resembling a Bearer/Basic secret token before logging or returning."""
    cleaned = re.sub(r"(ntn_|secret_)[A-Za-z0-9_\-]{8,}", "[REDACTED_TOKEN]", str(text or ""))
    cleaned = re.sub(r"(Bearer|Basic)\s+[A-Za-z0-9+/=._\-]{8,}", r"\1 [REDACTED]", cleaned)
    return cleaned[:600]


def map_code_language(lang: str) -> str:
    norm = (lang or "").strip().lower()
    if norm in NOTION_CODE_LANGUAGES:
        return norm
    if norm in CODE_LANG_ALIASES:
        return CODE_LANG_ALIASES[norm]
    return "plain text"


def split_rich_text(text: str, annotations: dict | None = None, link_url: str | None = None) -> list[dict]:
    """Split text into Notion rich_text objects respecting the 2,000-character limit."""
    raw = str(text or "")
    if not raw:
        return []
    chunks = [raw[i : i + MAX_RICH_TEXT_CHARS] for i in range(0, len(raw), MAX_RICH_TEXT_CHARS)]
    items = []
    for chunk in chunks:
        text_obj: dict[str, Any] = {"content": chunk}
        if link_url and re.match(r"^https?://", link_url, re.IGNORECASE):
            text_obj["link"] = {"url": link_url}
        rt: dict[str, Any] = {"type": "text", "text": text_obj}
        if annotations:
            rt["annotations"] = annotations
        items.append(rt)
    return items


def heading_block(level: int, text: str) -> dict:
    key = f"heading_{max(1, min(3, level))}"
    return {
        "object": "block",
        "type": key,
        key: {"rich_text": split_rich_text(text)},
    }


def paragraph_block(text: str, annotations: dict | None = None) -> dict:
    return {
        "object": "block",
        "type": "paragraph",
        "paragraph": {"rich_text": split_rich_text(text, annotations=annotations)},
    }


def bullet_block(text: str, link_url: str | None = None) -> dict:
    return {
        "object": "block",
        "type": "bulleted_list_item",
        "bulleted_list_item": {"rich_text": split_rich_text(text, link_url=link_url)},
    }


def todo_block(text: str, checked: bool = False) -> dict:
    return {
        "object": "block",
        "type": "to_do",
        "to_do": {"rich_text": split_rich_text(text), "checked": bool(checked)},
    }


def callout_block(text: str, emoji: str = "📘", color: str = "blue_background") -> dict:
    return {
        "object": "block",
        "type": "callout",
        "callout": {
            "rich_text": split_rich_text(text),
            "icon": {"type": "emoji", "emoji": emoji},
            "color": color,
        },
    }


def code_block(code: str, language: str = "plain text") -> dict:
    return {
        "object": "block",
        "type": "code",
        "code": {
            "rich_text": split_rich_text(code or " "),
            "language": map_code_language(language),
        },
    }


def divider_block() -> dict:
    return {"object": "block", "type": "divider", "divider": {}}


def markdown_to_notion_blocks(markdown_text: str) -> tuple[list[dict], list[tuple[str, str]]]:
    """
    Convert Markdown content (headings, bullet lists, fenced code blocks, paragraphs)
    into valid Notion blocks, and also extract fenced code snippets (lang, code).
    """
    blocks: list[dict] = []
    extracted_code: list[tuple[str, str]] = []
    text = str(markdown_text or "").replace("\r\n", "\n").strip()
    if not text:
        return blocks, extracted_code

    pattern = re.compile(r"```([a-zA-Z0-9_+#.\-]*)\n([\s\S]*?)```", re.MULTILINE)
    pos = 0
    for match in pattern.finditer(text):
        before = text[pos : match.start()]
        blocks.extend(_plain_markdown_to_blocks(before))
        lang = match.group(1) or "plain text"
        code = match.group(2).rstrip("\n")
        extracted_code.append((lang, code))
        blocks.append(code_block(code, lang))
        pos = match.end()

    after = text[pos:]
    blocks.extend(_plain_markdown_to_blocks(after))
    return blocks, extracted_code


def _plain_markdown_to_blocks(chunk: str) -> list[dict]:
    blocks: list[dict] = []
    para_lines: list[str] = []

    def flush_para() -> None:
        if para_lines:
            joined = "\n".join(para_lines).strip()
            if joined:
                # Split very long paragraphs cleanly into multiple blocks if needed
                for part in _split_paragraph_text(joined):
                    blocks.append(paragraph_block(part))
            para_lines.clear()

    for raw_line in chunk.split("\n"):
        line = raw_line.strip()
        if not line:
            flush_para()
            continue
        if line in ("---", "***", "___"):
            flush_para()
            blocks.append(divider_block())
            continue
        h_match = re.match(r"^(#{1,3})\s+(.+)$", line)
        if h_match:
            flush_para()
            blocks.append(heading_block(min(3, len(h_match.group(1))), h_match.group(2).strip()))
            continue
        b_match = re.match(r"^[-*•]\s+(.+)$", line)
        if b_match:
            flush_para()
            blocks.append(bullet_block(b_match.group(1).strip()))
            continue
        q_match = re.match(r"^>\s+(.+)$", line)
        if q_match:
            flush_para()
            blocks.append(callout_block(q_match.group(1).strip(), emoji="💡", color="gray_background"))
            continue
        para_lines.append(line)

    flush_para()
    return blocks


def _split_paragraph_text(text: str, max_len: int = 3800) -> list[str]:
    if len(text) <= max_len:
        return [text]
    return [text[i : i + max_len] for i in range(0, len(text), max_len)]


# ==================== ENCRYPTED LOCAL TOKEN STORE ====================

class EncryptedTokenStore:
    """
    Authenticated encrypted storage for Notion OAuth tokens using Python stdlib only.
    Uses PBKDF2-HMAC-SHA256 derived enc/mac keys + SHA256-CTR stream cipher + Encrypt-then-MAC.
    """

    def __init__(self, store_path: Path, key_path: Path):
        self.store_path = store_path
        self.key_path = key_path
        self._lock = threading.Lock()

    def _get_master_key(self) -> bytes:
        env_key = os.environ.get("NOTION_TOKEN_ENCRYPTION_KEY", "").strip()
        if env_key:
            return hashlib.sha256(env_key.encode("utf-8")).digest()
        if self.key_path.is_file():
            raw = self.key_path.read_text(encoding="utf-8").strip()
            if raw:
                return base64.b64decode(raw.encode("ascii"))
        generated = secrets.token_bytes(32)
        self.key_path.write_text(base64.b64encode(generated).decode("ascii"), encoding="utf-8")
        try:
            os.chmod(self.key_path, 0o600)
        except OSError:
            pass
        return generated

    @staticmethod
    def _keystream(enc_key: bytes, nonce: bytes, length: int) -> bytes:
        out = bytearray()
        counter = 0
        while len(out) < length:
            block = hashlib.sha256(enc_key + nonce + counter.to_bytes(4, "big")).digest()
            out.extend(block)
            counter += 1
        return bytes(out[:length])

    def _encrypt(self, plaintext: bytes) -> dict[str, str]:
        master = self._get_master_key()
        salt = secrets.token_bytes(16)
        nonce = secrets.token_bytes(16)
        derived = hashlib.pbkdf2_hmac("sha256", master, salt, 60_000, dklen=64)
        enc_key, mac_key = derived[:32], derived[32:]
        stream = self._keystream(enc_key, nonce, len(plaintext))
        ciphertext = bytes(a ^ b for a, b in zip(plaintext, stream))
        mac = hmac.new(mac_key, salt + nonce + ciphertext, hashlib.sha256).digest()
        return {
            "v": "1",
            "salt": base64.b64encode(salt).decode("ascii"),
            "nonce": base64.b64encode(nonce).decode("ascii"),
            "ct": base64.b64encode(ciphertext).decode("ascii"),
            "mac": base64.b64encode(mac).decode("ascii"),
        }

    def _decrypt(self, envelope: dict[str, str]) -> bytes:
        master = self._get_master_key()
        salt = base64.b64decode(envelope["salt"].encode("ascii"))
        nonce = base64.b64decode(envelope["nonce"].encode("ascii"))
        ciphertext = base64.b64decode(envelope["ct"].encode("ascii"))
        expected_mac = base64.b64decode(envelope["mac"].encode("ascii"))
        derived = hashlib.pbkdf2_hmac("sha256", master, salt, 60_000, dklen=64)
        enc_key, mac_key = derived[:32], derived[32:]
        actual_mac = hmac.new(mac_key, salt + nonce + ciphertext, hashlib.sha256).digest()
        if not hmac.compare_digest(expected_mac, actual_mac):
            raise ValueError("Encrypted Notion store failed integrity check")
        stream = self._keystream(enc_key, nonce, len(ciphertext))
        return bytes(a ^ b for a, b in zip(ciphertext, stream))

    def load(self) -> dict[str, Any]:
        with self._lock:
            if not self.store_path.is_file():
                return {}
            try:
                envelope = json.loads(self.store_path.read_text(encoding="utf-8"))
                raw = self._decrypt(envelope)
                data = json.loads(raw.decode("utf-8"))
                return data if isinstance(data, dict) else {}
            except Exception:
                return {}

    def save(self, data: dict[str, Any]) -> None:
        with self._lock:
            plaintext = json.dumps(data, ensure_ascii=False).encode("utf-8")
            envelope = self._encrypt(plaintext)
            self.store_path.write_text(json.dumps(envelope, indent=2), encoding="utf-8")
            try:
                os.chmod(self.store_path, 0o600)
            except OSError:
                pass

    def clear(self) -> None:
        with self._lock:
            try:
                if self.store_path.is_file():
                    self.store_path.unlink()
            except OSError:
                pass


# ==================== NOTION API CLIENT ====================

HttpTransport = Callable[[str, str, dict[str, str], bytes | None, int], tuple[int, dict[str, str], bytes]]


def default_http_transport(
    method: str, url: str, headers: dict[str, str], body: bytes | None, timeout: int
) -> tuple[int, dict[str, str], bytes]:
    req = urllib.request.Request(url, data=body, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            resp_headers = {k.lower(): v for k, v in resp.headers.items()}
            return resp.status, resp_headers, resp.read()
    except urllib.error.HTTPError as err:
        resp_headers = {k.lower(): v for k, v in (err.headers.items() if err.headers else [])}
        return err.code, resp_headers, err.read()


class NotionApiClient:
    """Server-side Notion REST API client with rate-limit backoff, pagination, and block chunking."""

    def __init__(
        self,
        access_token: str,
        transport: HttpTransport | None = None,
        sleep_fn: Callable[[float], None] = time.sleep,
    ):
        self._access_token = access_token
        self._transport = transport or default_http_transport
        self._sleep = sleep_fn

    def request(self, method: str, path: str, payload: dict | None = None, timeout: int = 30) -> dict[str, Any]:
        url = path if path.startswith("https://") else f"{NOTION_API_BASE}{path}"
        headers = {
            "Authorization": f"Bearer {self._access_token}",
            "Notion-Version": NOTION_VERSION,
            "Content-Type": "application/json",
        }
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8") if payload is not None else None

        last_err: NotionApiError | None = None
        for attempt in range(MAX_RETRIES + 1):
            try:
                status, resp_headers, raw = self._transport(method, url, headers, body, timeout)
            except urllib.error.URLError as exc:
                last_err = NotionApiError(f"Network error contacting Notion API: {_sanitize_error_text(exc.reason)}", 502, "NETWORK_ERROR")
                if attempt < MAX_RETRIES:
                    self._sleep(min(4.0, 0.5 * (2 ** attempt)))
                    continue
                raise last_err

            if status == 429 and attempt < MAX_RETRIES:
                retry_after_raw = resp_headers.get("retry-after", "")
                try:
                    wait_s = max(0.5, min(15.0, float(retry_after_raw)))
                except ValueError:
                    wait_s = min(8.0, 1.0 * (2 ** attempt))
                self._sleep(wait_s)
                continue

            if status in (502, 503, 504) and attempt < MAX_RETRIES:
                self._sleep(min(6.0, 0.75 * (2 ** attempt)))
                continue

            text = raw.decode("utf-8", errors="replace") if raw else ""
            try:
                data = json.loads(text) if text else {}
            except json.JSONDecodeError:
                data = {"message": text}

            if 200 <= status < 300:
                return data if isinstance(data, dict) else {"results": data}

            msg = data.get("message") if isinstance(data, dict) else text
            err_code = data.get("code", "NOTION_API_ERROR") if isinstance(data, dict) else "NOTION_API_ERROR"
            raise NotionApiError(
                f"Notion API error ({status}): {_sanitize_error_text(msg or text)}",
                status_code=502 if status >= 500 else status,
                code=str(err_code),
            )

        raise last_err or NotionApiError("Notion API request failed after retries", 502, "RETRY_EXHAUSTED")

    def search_pages(self, query: str = "", max_pages: int = 50) -> list[dict[str, Any]]:
        results: list[dict[str, Any]] = []
        cursor: str | None = None
        while len(results) < max_pages:
            body: dict[str, Any] = {
                "filter": {"value": "page", "property": "object"},
                "page_size": min(50, max_pages - len(results)),
            }
            if query:
                body["query"] = query
            if cursor:
                body["start_cursor"] = cursor
            resp = self.request("POST", "/search", body)
            for item in resp.get("results", []):
                if item.get("in_trash") or item.get("archived"):
                    continue
                results.append(item)
            if not resp.get("has_more") or not resp.get("next_cursor"):
                break
            cursor = resp["next_cursor"]
        return results

    def list_block_children(self, block_id: str, max_blocks: int = 500) -> list[dict[str, Any]]:
        results: list[dict[str, Any]] = []
        cursor: str | None = None
        while len(results) < max_blocks:
            qs = f"?page_size=100" + (f"&start_cursor={urllib.parse.quote(cursor)}" if cursor else "")
            resp = self.request("GET", f"/blocks/{block_id}/children{qs}")
            results.extend(resp.get("results", []))
            if not resp.get("has_more") or not resp.get("next_cursor"):
                break
            cursor = resp["next_cursor"]
        return results

    def append_block_children(self, block_id: str, children: list[dict[str, Any]]) -> list[dict[str, Any]]:
        created: list[dict[str, Any]] = []
        for idx in range(0, len(children), MAX_BLOCKS_PER_APPEND):
            batch = children[idx : idx + MAX_BLOCKS_PER_APPEND]
            if not batch:
                continue
            resp = self.request("PATCH", f"/blocks/{block_id}/children", {"children": batch})
            created.extend(resp.get("results", []))
        return created

    def update_block(self, block_id: str, payload: dict[str, Any]) -> dict[str, Any]:
        return self.request("PATCH", f"/blocks/{block_id}", payload)

    def create_page(
        self,
        parent: dict[str, Any],
        properties: dict[str, Any],
        children: list[dict[str, Any]] | None = None,
        icon_emoji: str | None = None,
    ) -> dict[str, Any]:
        initial_children = (children or [])[:MAX_BLOCKS_PER_APPEND]
        overflow_children = (children or [])[MAX_BLOCKS_PER_APPEND:]

        body: dict[str, Any] = {"parent": parent, "properties": properties}
        if initial_children:
            body["children"] = initial_children
        if icon_emoji:
            body["icon"] = {"type": "emoji", "emoji": icon_emoji}

        page = self.request("POST", "/pages", body)
        if overflow_children and page.get("id"):
            self.append_block_children(page["id"], overflow_children)
        return page

    def update_page_properties(self, page_id: str, properties: dict[str, Any]) -> dict[str, Any]:
        return self.request("PATCH", f"/pages/{page_id}", {"properties": properties})

    def retrieve_page(self, page_id: str) -> dict[str, Any]:
        return self.request("GET", f"/pages/{page_id}")

    def create_database(
        self,
        parent_page_id: str,
        title: str,
        properties: dict[str, Any],
        icon_emoji: str = "🗂️",
    ) -> dict[str, Any]:
        payload = {
            "parent": {"type": "page_id", "page_id": parent_page_id},
            "title": split_rich_text(title),
            "icon": {"type": "emoji", "emoji": icon_emoji},
            "is_inline": False,
            "initial_data_source": {"properties": properties},
        }
        return self.request("POST", "/databases", payload)

    def retrieve_database(self, database_id: str) -> dict[str, Any]:
        return self.request("GET", f"/databases/{database_id}")

    def query_data_source(self, data_source_id: str, filter_obj: dict | None = None, page_size: int = 20) -> list[dict[str, Any]]:
        body: dict[str, Any] = {"page_size": page_size}
        if filter_obj:
            body["filter"] = filter_obj
        resp = self.request("POST", f"/data_sources/{data_source_id}/query", body)
        return [
            row for row in resp.get("results", [])
            if not row.get("in_trash") and not row.get("archived")
        ]


# ==================== TEMPLATE & BLOCK BUILDERS ====================

def extract_page_title(page: dict[str, Any]) -> str:
    props = page.get("properties", {})
    if isinstance(props, dict):
        for prop in props.values():
            if isinstance(prop, dict) and prop.get("type") == "title":
                parts = prop.get("title", [])
                title = "".join(p.get("plain_text", "") or p.get("text", {}).get("content", "") for p in parts).strip()
                if title:
                    return title
    if isinstance(page.get("child_page"), dict):
        return str(page["child_page"].get("title", "")).strip()
    return "Untitled Page"


def extract_block_plain_text(block: dict[str, Any]) -> str:
    btype = block.get("type", "")
    data = block.get(btype, {})
    if isinstance(data, dict):
        rt = data.get("rich_text", [])
        if isinstance(rt, list):
            return "".join(
                p.get("plain_text", "") or p.get("text", {}).get("content", "")
                for p in rt
                if isinstance(p, dict)
            )
    return ""


def map_category_to_section(category: str) -> str:
    cat = (category or "").strip()
    return CATEGORY_TO_SECTION.get(cat, "Personal Learning Notes")


def build_master_database_schema() -> dict[str, Any]:
    """Exact 10-property schema for MY LEARNING DATABASE."""
    return {
        "Name": {"title": {}},
        "Category": {
            "select": {
                "options": [
                    {"name": "IT & Networking", "color": "blue"},
                    {"name": "Programming & Development", "color": "purple"},
                    {"name": "Artificial Intelligence", "color": "pink"},
                    {"name": "Personal Learning Notes", "color": "green"},
                    {"name": "Projects & Practical Exercises", "color": "orange"},
                    {"name": "Resources & References", "color": "yellow"},
                    {"name": "Learning Archive", "color": "gray"},
                ]
            }
        },
        "Subject": {"rich_text": {}},
        "Status": {
            "select": {
                "options": [
                    {"name": "Not started", "color": "gray"},
                    {"name": "In progress", "color": "blue"},
                    {"name": "Completed", "color": "green"},
                    {"name": "Archived", "color": "brown"},
                ]
            }
        },
        "Priority": {
            "select": {
                "options": [
                    {"name": "Low", "color": "gray"},
                    {"name": "Medium", "color": "yellow"},
                    {"name": "High", "color": "red"},
                ]
            }
        },
        "Created Date": {"date": {}},
        "Last Updated": {"date": {}},
        "Tags": {"multi_select": {}},
        "Source Application": {
            "select": {
                "options": [
                    {"name": "InfraPath Pro", "color": "blue"},
                ]
            }
        },
        "Synchronization Status": {
            "select": {
                "options": [
                    {"name": "Synced", "color": "green"},
                    {"name": "Pending", "color": "yellow"},
                    {"name": "Failed", "color": "red"},
                ]
            }
        },
    }


def build_subject_database_properties(subject: dict[str, Any], sync_status: str = "Synced") -> dict[str, Any]:
    name = str(subject.get("name") or "Untitled Subject").strip()[:200]
    category = map_category_to_section(str(subject.get("category") or "IT & Networking"))
    status = str(subject.get("status") or "In progress")
    if status not in ("Not started", "In progress", "Completed", "Archived"):
        status = "In progress"
    priority = str(subject.get("priority") or "Medium")
    if priority not in ("Low", "Medium", "High"):
        priority = "Medium"
    created = str(subject.get("createdAt") or utc_today_iso())[:10]
    if not re.match(r"^\d{4}-\d{2}-\d{2}$", created):
        created = utc_today_iso()
    tags = [
        {"name": re.sub(r"[,]", "", str(t).strip())[:50]}
        for t in (subject.get("tags") or [])
        if str(t).strip()
    ][:15]

    return {
        "Name": {"title": split_rich_text(name)},
        "Category": {"select": {"name": category}},
        "Subject": {"rich_text": split_rich_text(f"{name} [{subject.get('id', '')}]")},
        "Status": {"select": {"name": status}},
        "Priority": {"select": {"name": priority}},
        "Created Date": {"date": {"start": created}},
        "Last Updated": {"date": {"start": utc_now_iso()}},
        "Tags": {"multi_select": tags},
        "Source Application": {"select": {"name": "InfraPath Pro"}},
        "Synchronization Status": {"select": {"name": sync_status}},
    }


def build_note_entry_blocks(note: dict[str, Any], is_update: bool = False) -> list[dict[str, Any]]:
    """Build structured Notion blocks for a single learning note with stable ID/revision marker."""
    note_id = str(note.get("id") or "note")
    note_hash = str(note.get("contentHash") or "")[:24]
    title = str(note.get("title") or "Untitled Note").strip()
    date_str = str(note.get("updatedAt") or note.get("createdAt") or utc_today_iso())[:10]
    tags = [f"#{t}" for t in (note.get("tags") or []) if str(t).strip()]
    cat = str(note.get("category") or "General")

    heading_prefix = f"{date_str} — {title}" + (" (Updated)" if is_update else "")
    marker = f"InfraPath Note ID: {note_id} | Rev: {note_hash} | Category: {cat}"
    if tags:
        marker += f" | Tags: {' '.join(tags)}"

    blocks: list[dict[str, Any]] = [
        heading_block(3, heading_prefix),
        callout_block(marker, emoji="📝", color="gray_background"),
    ]
    md_blocks, _ = markdown_to_notion_blocks(str(note.get("content") or ""))
    if md_blocks:
        blocks.extend(md_blocks)
    else:
        blocks.append(paragraph_block("(No note body yet)"))
    blocks.append(divider_block())
    return blocks


def build_subject_template_blocks(subject: dict[str, Any], notes: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """
    Build the complete 11-section Professional Notion Documentation Template:
    Overview, Learning Objectives, Study Notes, Technical Explanations, Code Examples,
    Practical Exercises, Important Takeaways, Questions & Research, Resources & References,
    Learning Progress, Last Updated.
    """
    subj_id = str(subject.get("id") or "")
    name = str(subject.get("name") or "Untitled Subject").strip()
    category = map_category_to_section(str(subject.get("category") or "IT & Networking"))
    desc = str(subject.get("description") or "").strip()
    objectives = [str(o).strip() for o in (subject.get("objectives") or []) if str(o).strip()]
    tech_expl = str(subject.get("technicalExplanations") or "").strip()
    code_examples_raw = str(subject.get("codeExamples") or "").strip()
    exercises = str(subject.get("practicalExercises") or "").strip()
    takeaways = str(subject.get("takeaways") or "").strip()
    questions = str(subject.get("questions") or "").strip()
    resources_raw = str(subject.get("resources") or "").strip()
    status = str(subject.get("status") or "In progress")
    progress = max(0, min(100, int(subject.get("progress") or 0)))
    tags = [f"#{t}" for t in (subject.get("tags") or []) if str(t).strip()]
    now_iso = utc_now_iso()

    blocks: list[dict[str, Any]] = [
        callout_block(
            f"InfraPath Pro · Subject Documentation | ID: {subj_id} | Section: {category}"
            + (f" | Tags: {' '.join(tags)}" if tags else ""),
            emoji="📘",
            color="blue_background",
        ),
        heading_block(2, "Overview"),
        paragraph_block(desc or f"Structured engineering knowledge base for {name}."),
        divider_block(),
        heading_block(2, "Learning Objectives"),
    ]

    if objectives:
        for obj in objectives:
            blocks.append(todo_block(obj, checked=(status == "Completed")))
    else:
        blocks.append(todo_block(f"Master core principles and hands-on operations for {name}."))

    blocks.append(divider_block())
    blocks.append(heading_block(2, "Study Notes"))

    collected_code: list[tuple[str, str]] = []
    if notes:
        for n in notes:
            _, note_codes = markdown_to_notion_blocks(str(n.get("content") or ""))
            collected_code.extend(note_codes)
            blocks.extend(build_note_entry_blocks(n, is_update=False))
    else:
        blocks.append(paragraph_block("Study notes added in InfraPath Pro will automatically synchronize here."))
        blocks.append(divider_block())

    blocks.append(heading_block(2, "Technical Explanations"))
    if tech_expl:
        te_blocks, te_codes = markdown_to_notion_blocks(tech_expl)
        collected_code.extend(te_codes)
        blocks.extend(te_blocks)
    else:
        blocks.append(paragraph_block("Key protocols, architectures, and deep-dive technical concepts."))

    blocks.append(divider_block())
    blocks.append(heading_block(2, "Code Examples"))
    if code_examples_raw:
        ce_blocks, _ = markdown_to_notion_blocks(code_examples_raw)
        blocks.extend(ce_blocks)
    elif collected_code:
        for lang, code in collected_code[:10]:
            blocks.append(code_block(code, lang))
    else:
        blocks.append(code_block("# Add CLI commands, scripts, or configuration snippets in InfraPath Pro", "bash"))

    blocks.append(divider_block())
    blocks.append(heading_block(2, "Practical Exercises"))
    if exercises:
        ex_blocks, _ = markdown_to_notion_blocks(exercises)
        blocks.extend(ex_blocks)
    else:
        blocks.append(bullet_block("Document hands-on lab topologies, verification commands, and troubleshooting drills."))

    blocks.append(divider_block())
    blocks.append(heading_block(2, "Important Takeaways"))
    if takeaways:
        tk_blocks, _ = markdown_to_notion_blocks(takeaways)
        blocks.extend(tk_blocks)
    else:
        blocks.append(callout_block("Summarize critical exam tips, operational pitfalls, and best practices here.", emoji="⭐", color="yellow_background"))

    blocks.append(divider_block())
    blocks.append(heading_block(2, "Questions & Research"))
    if questions:
        q_blocks, _ = markdown_to_notion_blocks(questions)
        blocks.extend(q_blocks)
    else:
        blocks.append(bullet_block("Track open engineering questions and follow-up research items."))

    blocks.append(divider_block())
    blocks.append(heading_block(2, "Resources & References"))
    if resources_raw:
        for line in resources_raw.splitlines():
            clean = line.strip()
            if not clean:
                continue
            url_match = re.search(r"(https?://\S+)", clean)
            blocks.append(bullet_block(clean, link_url=url_match.group(1) if url_match else None))
    else:
        blocks.append(bullet_block("Add official vendor docs, RFCs, and course references."))

    blocks.append(divider_block())
    blocks.append(heading_block(2, "Learning Progress"))
    blocks.append(
        callout_block(
            f"Status: {status} | Completion: {progress}% | Linked Notes: {len(notes)}",
            emoji="📊",
            color="green_background" if progress >= 80 else "blue_background",
        )
    )

    blocks.append(divider_block())
    blocks.append(heading_block(2, "Last Updated"))
    blocks.append(callout_block(f"Last synchronized with InfraPath Pro: {now_iso}", emoji="🕒", color="gray_background"))
    return blocks


# ==================== MAIN NOTION INTEGRATION SERVICE ====================

class NotionIntegrationService:
    """Orchestrates OAuth, workspace setup, and subject/note synchronization."""

    def __init__(
        self,
        root_dir: Path,
        transport: HttpTransport | None = None,
        sleep_fn: Callable[[float], None] = time.sleep,
    ):
        self.root_dir = root_dir
        self.store = EncryptedTokenStore(
            store_path=root_dir / ".notion_store.json",
            key_path=root_dir / ".notion_secret.key",
        )
        self._transport = transport or default_http_transport
        self._sleep = sleep_fn
        self._oauth_states: dict[str, float] = {}
        self._state_lock = threading.Lock()

    def get_oauth_config(self, host: str = "127.0.0.1", port: int = 4173) -> dict[str, str]:
        client_id = os.environ.get("NOTION_CLIENT_ID", "").strip()
        client_secret = os.environ.get("NOTION_CLIENT_SECRET", "").strip()
        default_redirect = f"http://{host}:{port}/api/notion/oauth/callback"
        redirect_uri = os.environ.get("NOTION_REDIRECT_URI", default_redirect).strip() or default_redirect
        return {
            "client_id": client_id,
            "client_secret": client_secret,
            "redirect_uri": redirect_uri,
        }

    def is_oauth_configured(self) -> bool:
        cfg = self.get_oauth_config()
        return bool(cfg["client_id"] and cfg["client_secret"])

    def get_public_status(self, host: str = "127.0.0.1", port: int = 4173) -> dict[str, Any]:
        """Return safe connection metadata — NEVER returns access_token or client_secret."""
        cfg = self.get_oauth_config(host=host, port=port)
        saved = self.store.load()
        connected = bool(saved.get("access_token"))
        structure = saved.get("structure") if isinstance(saved.get("structure"), dict) else {}
        return {
            "serverMode": True,
            "apiVersion": NOTION_VERSION,
            "oauthConfigured": bool(cfg["client_id"] and cfg["client_secret"]),
            "redirectUri": cfg["redirect_uri"],
            "connected": connected,
            "workspaceId": saved.get("workspace_id", "") if connected else "",
            "workspaceName": saved.get("workspace_name", "") if connected else "",
            "workspaceIcon": saved.get("workspace_icon", "") if connected else "",
            "botId": saved.get("bot_id", "") if connected else "",
            "connectedAt": saved.get("connected_at", "") if connected else "",
            "parentPageId": saved.get("parent_page_id", "") if connected else "",
            "parentPageTitle": saved.get("parent_page_title", "") if connected else "",
            "structureReady": bool(connected and structure.get("rootPageId") and structure.get("dataSourceId")),
            "structure": {
                "rootPageId": structure.get("rootPageId", ""),
                "rootPageUrl": structure.get("rootPageUrl", ""),
                "databaseId": structure.get("databaseId", ""),
                "dataSourceId": structure.get("dataSourceId", ""),
                "databaseUrl": structure.get("databaseUrl", ""),
                "sectionPages": structure.get("sectionPages", {}),
            } if connected else {},
        }

    def start_oauth(self, host: str = "127.0.0.1", port: int = 4173) -> dict[str, str]:
        cfg = self.get_oauth_config(host=host, port=port)
        if not cfg["client_id"] or not cfg["client_secret"]:
            raise NotionApiError(
                "NOTION_CLIENT_ID and NOTION_CLIENT_SECRET must be configured in .env.local before connecting.",
                status_code=400,
                code="OAUTH_NOT_CONFIGURED",
            )
        state_token = secrets.token_urlsafe(32)
        now = time.monotonic()
        with self._state_lock:
            expired = [k for k, exp in self._oauth_states.items() if exp <= now]
            for k in expired:
                self._oauth_states.pop(k, None)
            self._oauth_states[state_token] = now + OAUTH_STATE_TTL_SECONDS

        params = urllib.parse.urlencode({
            "client_id": cfg["client_id"],
            "response_type": "code",
            "owner": "user",
            "redirect_uri": cfg["redirect_uri"],
            "state": state_token,
        })
        return {"authUrl": f"{NOTION_AUTH_URL}?{params}", "state": state_token}

    def validate_and_consume_state(self, state_token: str) -> bool:
        if not state_token:
            return False
        now = time.monotonic()
        with self._state_lock:
            exp = self._oauth_states.pop(state_token, None)
            return exp is not None and exp > now

    def complete_oauth_callback(self, code: str, state_token: str, host: str = "127.0.0.1", port: int = 4173) -> dict[str, Any]:
        if not self.validate_and_consume_state(state_token):
            raise NotionApiError("Invalid or expired OAuth state parameter.", 400, "INVALID_OAUTH_STATE")
        if not code:
            raise NotionApiError("Missing authorization code from Notion.", 400, "MISSING_AUTH_CODE")

        cfg = self.get_oauth_config(host=host, port=port)
        if not cfg["client_id"] or not cfg["client_secret"]:
            raise NotionApiError("Notion OAuth credentials are not configured on server.", 400, "OAUTH_NOT_CONFIGURED")

        basic = base64.b64encode(f"{cfg['client_id']}:{cfg['client_secret']}".encode("utf-8")).decode("ascii")
        headers = {
            "Authorization": f"Basic {basic}",
            "Content-Type": "application/json",
            "Notion-Version": NOTION_VERSION,
        }
        payload = json.dumps({
            "grant_type": "authorization_code",
            "code": code,
            "redirect_uri": cfg["redirect_uri"],
        }).encode("utf-8")

        try:
            status, _, raw = self._transport("POST", NOTION_TOKEN_URL, headers, payload, 30)
        except urllib.error.URLError as exc:
            raise NotionApiError(f"Failed to reach Notion OAuth token endpoint: {_sanitize_error_text(exc.reason)}", 502, "NETWORK_ERROR")

        text = raw.decode("utf-8", errors="replace") if raw else ""
        try:
            token_data = json.loads(text) if text else {}
        except json.JSONDecodeError:
            token_data = {}

        if status < 200 or status >= 300 or not token_data.get("access_token"):
            err_msg = token_data.get("error_description") or token_data.get("error") or text
            raise NotionApiError(f"Notion token exchange failed ({status}): {_sanitize_error_text(err_msg)}", 502, "TOKEN_EXCHANGE_FAILED")

        existing = self.store.load()
        same_ws = existing.get("workspace_id") == token_data.get("workspace_id")
        record = {
            "access_token": token_data["access_token"],
            "refresh_token": token_data.get("refresh_token", ""),
            "token_type": token_data.get("token_type", "bearer"),
            "bot_id": token_data.get("bot_id", ""),
            "workspace_id": token_data.get("workspace_id", ""),
            "workspace_name": token_data.get("workspace_name") or "Notion Workspace",
            "workspace_icon": token_data.get("workspace_icon") or "",
            "owner": token_data.get("owner") or {},
            "duplicated_template_id": token_data.get("duplicated_template_id") or "",
            "connected_at": utc_now_iso(),
            "parent_page_id": existing.get("parent_page_id", "") if same_ws else "",
            "parent_page_title": existing.get("parent_page_title", "") if same_ws else "",
            "structure": existing.get("structure", {}) if same_ws else {},
        }
        self.store.save(record)
        return self.get_public_status(host=host, port=port)

    def disconnect(self, host: str = "127.0.0.1", port: int = 4173) -> dict[str, Any]:
        saved = self.store.load()
        token = saved.get("access_token", "")
        revoked = False
        cfg = self.get_oauth_config(host=host, port=port)
        if token and cfg["client_id"] and cfg["client_secret"]:
            try:
                basic = base64.b64encode(f"{cfg['client_id']}:{cfg['client_secret']}".encode("utf-8")).decode("ascii")
                headers = {
                    "Authorization": f"Basic {basic}",
                    "Content-Type": "application/json",
                    "Notion-Version": NOTION_VERSION,
                }
                body = json.dumps({"token": token}).encode("utf-8")
                status, _, _ = self._transport("POST", NOTION_REVOKE_URL, headers, body, 15)
                revoked = 200 <= status < 300
            except Exception:
                revoked = False
        self.store.clear()
        return {"disconnected": True, "tokenRevoked": revoked, "status": self.get_public_status(host=host, port=port)}

    def _require_client(self) -> tuple[NotionApiClient, dict[str, Any]]:
        saved = self.store.load()
        token = saved.get("access_token", "")
        if not token:
            raise NotionApiError("Notion account is not connected. Authorize via Connect Notion first.", 401, "NOT_CONNECTED")
        return NotionApiClient(token, transport=self._transport, sleep_fn=self._sleep), saved

    def list_available_parent_pages(self) -> list[dict[str, str]]:
        client, _ = self._require_client()
        pages = client.search_pages(max_pages=50)
        items: list[dict[str, str]] = []
        for p in pages:
            parent_type = (p.get("parent") or {}).get("type", "")
            # Prefer workspace/page-level pages, excluding database rows
            if parent_type in ("database_id", "data_source_id"):
                continue
            items.append({
                "id": p.get("id", ""),
                "title": extract_page_title(p),
                "url": p.get("url", ""),
                "parentType": parent_type,
            })
        return items

    def setup_workspace_structure(self, parent_page_id: str = "", parent_page_title: str = "") -> dict[str, Any]:
        """
        Idempotently create MY LEARNING KNOWLEDGE BASE, 8 section pages, and MY LEARNING DATABASE
        inside the selected authorized parent page without duplicating existing pages/databases.
        """
        client, saved = self._require_client()
        target_parent_id = (parent_page_id or saved.get("parent_page_id") or "").strip()
        target_parent_title = (parent_page_title or saved.get("parent_page_title") or "").strip()

        if not target_parent_id:
            available = self.list_available_parent_pages()
            if not available:
                raise NotionApiError(
                    "No accessible Notion parent page found. Share at least one page during Notion authorization.",
                    400,
                    "NO_PARENT_PAGE",
                )
            target_parent_id = available[0]["id"]
            target_parent_title = available[0]["title"]
        elif not target_parent_title:
            try:
                p_info = client.retrieve_page(target_parent_id)
                target_parent_title = extract_page_title(p_info)
            except NotionApiError:
                target_parent_title = "Selected Parent Page"

        # 1. Check if MY LEARNING KNOWLEDGE BASE already exists under parent_page_id
        parent_children = client.list_block_children(target_parent_id)
        root_page_id = ""
        root_page_url = ""
        for blk in parent_children:
            if blk.get("type") == "child_page" and not blk.get("in_trash"):
                if str((blk.get("child_page") or {}).get("title", "")).strip() == ROOT_PAGE_TITLE:
                    root_page_id = blk["id"]
                    break

        created_items: list[str] = []
        reused_items: list[str] = []

        if root_page_id:
            reused_items.append(ROOT_PAGE_TITLE)
            try:
                root_meta = client.retrieve_page(root_page_id)
                root_page_url = root_meta.get("url", "")
            except NotionApiError:
                root_page_url = f"https://www.notion.so/{root_page_id.replace('-', '')}"
        else:
            root_page = client.create_page(
                parent={"type": "page_id", "page_id": target_parent_id},
                properties={"title": {"title": split_rich_text(ROOT_PAGE_TITLE)}},
                icon_emoji="🧠",
                children=[
                    callout_block(
                        "Automatically managed by InfraPath Pro — My Learning Journal & Engineering Knowledge Base.",
                        emoji="🚀",
                        color="blue_background",
                    ),
                    divider_block(),
                ],
            )
            root_page_id = root_page["id"]
            root_page_url = root_page.get("url", f"https://www.notion.so/{root_page_id.replace('-', '')}")
            created_items.append(ROOT_PAGE_TITLE)

        # 2. Inspect existing children inside MY LEARNING KNOWLEDGE BASE
        root_children = client.list_block_children(root_page_id)
        existing_pages: dict[str, str] = {}
        existing_dbs: dict[str, str] = {}
        for blk in root_children:
            if blk.get("in_trash"):
                continue
            if blk.get("type") == "child_page":
                t = str((blk.get("child_page") or {}).get("title", "")).strip()
                if t:
                    existing_pages[t] = blk["id"]
            elif blk.get("type") == "child_database":
                t = str((blk.get("child_database") or {}).get("title", "")).strip()
                if t:
                    existing_dbs[t] = blk["id"]

        # 3. Ensure all 8 required section pages exist
        section_icons = {
            "Learning Dashboard": "📊",
            "Programming & Development": "💻",
            "IT & Networking": "🌐",
            "Artificial Intelligence": "🤖",
            "Personal Learning Notes": "📝",
            "Projects & Practical Exercises": "🛠️",
            "Resources & References": "📚",
            "Learning Archive": "🗄️",
        }
        section_pages: dict[str, dict[str, str]] = {}
        for sec_title in WORKSPACE_SECTIONS:
            if sec_title in existing_pages:
                sid = existing_pages[sec_title]
                reused_items.append(sec_title)
                section_pages[sec_title] = {
                    "id": sid,
                    "url": f"https://www.notion.so/{sid.replace('-', '')}",
                }
            else:
                intro_blocks = [
                    callout_block(
                        f"InfraPath Pro Workspace Section: {sec_title}. Synchronized subjects and notes are indexed in {MASTER_DATABASE_TITLE}.",
                        emoji=section_icons.get(sec_title, "📄"),
                        color="gray_background",
                    )
                ]
                sec_page = client.create_page(
                    parent={"type": "page_id", "page_id": root_page_id},
                    properties={"title": {"title": split_rich_text(sec_title)}},
                    icon_emoji=section_icons.get(sec_title, "📄"),
                    children=intro_blocks,
                )
                created_items.append(sec_title)
                section_pages[sec_title] = {
                    "id": sec_page["id"],
                    "url": sec_page.get("url", f"https://www.notion.so/{sec_page['id'].replace('-', '')}"),
                }

        # 4. Ensure MY LEARNING DATABASE exists with all 10 properties
        database_id = ""
        data_source_id = ""
        database_url = ""
        if MASTER_DATABASE_TITLE in existing_dbs:
            database_id = existing_dbs[MASTER_DATABASE_TITLE]
            reused_items.append(MASTER_DATABASE_TITLE)
            db_meta = client.retrieve_database(database_id)
            database_url = db_meta.get("url", f"https://www.notion.so/{database_id.replace('-', '')}")
            ds_list = db_meta.get("data_sources") or []
            data_source_id = ds_list[0]["id"] if ds_list and isinstance(ds_list[0], dict) else database_id
        else:
            db_obj = client.create_database(
                parent_page_id=root_page_id,
                title=MASTER_DATABASE_TITLE,
                properties=build_master_database_schema(),
                icon_emoji="🗂️",
            )
            database_id = db_obj["id"]
            database_url = db_obj.get("url", f"https://www.notion.so/{database_id.replace('-', '')}")
            ds_list = db_obj.get("data_sources") or []
            data_source_id = ds_list[0]["id"] if ds_list and isinstance(ds_list[0], dict) else database_id
            created_items.append(MASTER_DATABASE_TITLE)

        saved["parent_page_id"] = target_parent_id
        saved["parent_page_title"] = target_parent_title
        saved["structure"] = {
            "rootPageId": root_page_id,
            "rootPageUrl": root_page_url,
            "databaseId": database_id,
            "dataSourceId": data_source_id,
            "databaseUrl": database_url,
            "sectionPages": section_pages,
            "provisionedAt": utc_now_iso(),
        }
        self.store.save(saved)
        return {
            "structure": saved["structure"],
            "created": created_items,
            "reused": reused_items,
            "parentPageId": target_parent_id,
            "parentPageTitle": target_parent_title,
        }

    def _ensure_structure_ready(self) -> tuple[NotionApiClient, dict[str, Any]]:
        client, saved = self._require_client()
        structure = saved.get("structure") or {}
        if not structure.get("rootPageId") or not structure.get("dataSourceId"):
            self.setup_workspace_structure()
            saved = self.store.load()
        return client, saved

    def _find_existing_subject_page(self, client: NotionApiClient, data_source_id: str, subject: dict[str, Any]) -> dict[str, Any] | None:
        """Check stored pageId first, then query MY LEARNING DATABASE by Name to prevent duplicates."""
        notion_meta = subject.get("notion") if isinstance(subject.get("notion"), dict) else {}
        known_page_id = str(notion_meta.get("pageId") or subject.get("notionPageId") or "").strip()
        if known_page_id:
            try:
                page = client.retrieve_page(known_page_id)
                if not page.get("in_trash") and not page.get("archived"):
                    return page
            except NotionApiError:
                pass

        name = str(subject.get("name") or "").strip()
        if name and data_source_id:
            try:
                matches = client.query_data_source(
                    data_source_id,
                    filter_obj={"property": "Name", "title": {"equals": name}},
                    page_size=5,
                )
                if matches:
                    return matches[0]
            except NotionApiError:
                pass
        return None

    def sync_subject(self, subject: dict[str, Any], notes: list[dict[str, Any]] | None = None) -> dict[str, Any]:
        """
        Synchronize a Learning Subject and its Notes non-destructively to MY LEARNING DATABASE.
        Creates full 11-section documentation template on first sync; appends only new/modified notes on updates.
        """
        client, saved = self._ensure_structure_ready()
        structure = saved["structure"]
        data_source_id = structure["dataSourceId"]
        subject_notes = list(notes or [])

        existing_page = self._find_existing_subject_page(client, data_source_id, subject)
        synced_at = utc_now_iso()
        synced_note_ids: list[str] = []

        if not existing_page:
            props = build_subject_database_properties(subject, sync_status="Synced")
            blocks = build_subject_template_blocks(subject, subject_notes)
            page = client.create_page(
                parent={"type": "data_source_id", "data_source_id": data_source_id},
                properties=props,
                children=blocks,
                icon_emoji="📘",
            )
            page_id = page["id"]
            page_url = page.get("url", f"https://www.notion.so/{page_id.replace('-', '')}")
            synced_note_ids = [str(n.get("id", "")) for n in subject_notes if n.get("id")]
            return {
                "action": "created",
                "subjectId": subject.get("id", ""),
                "notionPageId": page_id,
                "notionUrl": page_url,
                "syncedNoteIds": synced_note_ids,
                "syncedAt": synced_at,
            }

        # Existing page: update properties & append only new or modified notes (never delete user content)
        page_id = existing_page["id"]
        page_url = existing_page.get("url", f"https://www.notion.so/{page_id.replace('-', '')}")
        client.update_page_properties(page_id, build_subject_database_properties(subject, sync_status="Synced"))

        existing_blocks = client.list_block_children(page_id, max_blocks=500)
        seen_revs: dict[str, set[str]] = {}
        last_updated_block_id = ""
        for blk in existing_blocks:
            plain = extract_block_plain_text(blk)
            m = re.search(r"InfraPath Note ID:\s*([^\s|]+)\s*\|\s*Rev:\s*([^\s|]*)", plain)
            if m:
                seen_revs.setdefault(m.group(1), set()).add(m.group(2))
            if plain.startswith("Last synchronized with InfraPath Pro:"):
                last_updated_block_id = blk.get("id", "")

        blocks_to_append: list[dict[str, Any]] = []
        for n in subject_notes:
            nid = str(n.get("id") or "")
            nhash = str(n.get("contentHash") or "")[:24]
            if not nid:
                continue
            prev_hashes = seen_revs.get(nid, set())
            if nhash and nhash in prev_hashes:
                synced_note_ids.append(nid)
                continue
            is_update = bool(prev_hashes)
            blocks_to_append.extend(build_note_entry_blocks(n, is_update=is_update))
            synced_note_ids.append(nid)

        if blocks_to_append:
            client.append_block_children(page_id, blocks_to_append)

        if last_updated_block_id:
            try:
                client.update_block(
                    last_updated_block_id,
                    {
                        "callout": {
                            "rich_text": split_rich_text(f"Last synchronized with InfraPath Pro: {synced_at}"),
                            "icon": {"type": "emoji", "emoji": "🕒"},
                            "color": "gray_background",
                        }
                    },
                )
            except NotionApiError:
                pass

        return {
            "action": "updated",
            "subjectId": subject.get("id", ""),
            "notionPageId": page_id,
            "notionUrl": page_url,
            "syncedNoteIds": synced_note_ids,
            "appendedBlocks": len(blocks_to_append),
            "syncedAt": synced_at,
        }

    def sync_note(self, note: dict[str, Any], subject: dict[str, Any] | None = None) -> dict[str, Any]:
        """Synchronize an individual note to its parent Subject's Notion page (or auto-provision a category Subject)."""
        target_subject = subject
        if not target_subject:
            cat = str(note.get("category") or "Personal Learning Notes").strip()
            target_subject = {
                "id": f"auto-cat-{re.sub(r'[^a-z0-9]+', '-', cat.lower()).strip('-') or 'general'}",
                "name": f"{cat} — Study Notes",
                "category": map_category_to_section(cat),
                "description": f"Automatically organized personal learning notes for {cat}.",
                "objectives": [f"Document and review practical {cat} notes."],
                "tags": [cat],
                "status": "In progress",
                "priority": "Medium",
                "progress": 25,
                "createdAt": str(note.get("createdAt") or utc_today_iso())[:10],
            }

        res = self.sync_subject(target_subject, [note])
        return {
            "noteId": note.get("id", ""),
            "subjectId": target_subject.get("id", ""),
            "notionPageId": res["notionPageId"],
            "notionUrl": res["notionUrl"],
            "action": res["action"],
            "syncedAt": res["syncedAt"],
        }

    def sync_batch(self, subjects: list[dict[str, Any]], notes: list[dict[str, Any]]) -> dict[str, Any]:
        """Synchronize multiple subjects and standalone notes with per-item fault isolation."""
        subject_map = {str(s.get("id")): s for s in subjects if s.get("id")}
        notes_by_subject: dict[str, list[dict[str, Any]]] = {}
        orphan_notes: list[dict[str, Any]] = []
        for n in notes:
            sid = str(n.get("subjectId") or "")
            if sid and sid in subject_map:
                notes_by_subject.setdefault(sid, []).append(n)
            else:
                orphan_notes.append(n)

        subject_results: list[dict[str, Any]] = []
        note_results: list[dict[str, Any]] = []
        errors: list[dict[str, str]] = []

        for subj in subjects:
            sid = str(subj.get("id") or "")
            linked = notes_by_subject.get(sid, [])
            try:
                r = self.sync_subject(subj, linked)
                subject_results.append(r)
                for nid in r.get("syncedNoteIds", []):
                    note_results.append({
                        "noteId": nid,
                        "subjectId": sid,
                        "notionPageId": r["notionPageId"],
                        "notionUrl": r["notionUrl"],
                        "syncedAt": r["syncedAt"],
                        "ok": True,
                    })
            except NotionApiError as err:
                errors.append({"type": "subject", "id": sid, "name": str(subj.get("name", "")), "error": str(err)})
                subject_results.append({"subjectId": sid, "ok": False, "error": str(err)})

        for n in orphan_notes:
            nid = str(n.get("id") or "")
            try:
                r = self.sync_note(n, None)
                note_results.append({**r, "ok": True})
            except NotionApiError as err:
                errors.append({"type": "note", "id": nid, "name": str(n.get("title", "")), "error": str(err)})
                note_results.append({"noteId": nid, "ok": False, "error": str(err)})

        return {
            "syncedAt": utc_now_iso(),
            "subjects": subject_results,
            "notes": note_results,
            "errors": errors,
        }
