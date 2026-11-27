# InfraPath Pro — API Documentation

InfraPath Pro exposes a lightweight local JSON API from `server.py` (`http://127.0.0.1:4173`) to securely bridge the browser UI with the external **Google Gemini Interactions API** without exposing API keys in client source code.

---

## 1. Base URL & Global Security Policy

- **Local Base URL:** `http://127.0.0.1:4173` (loopback-only binding by default; `HOST` and `PORT` are configurable via environment variables).
- **Content-Type:** `application/json; charset=utf-8` (`Cache-Control: no-store`).
- **Response Security Headers (applied to all responses):**
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: no-referrer`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  - `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'`

---

## 2. Local Backend Endpoints (`server.py`)

### 2.1 `GET /api/gemini/status`
Checks whether the local Python backend is running and whether a server-side `GEMINI_API_KEY` is configured (never reveals the key value).

- **Authentication:** None (read-only local status check).
- **Query / Path Parameters:** None.
- **Success Response (`200 OK`):**
```json
{
  "serverMode": true,
  "configured": false,
  "defaultModel": "gemini-3.8-flash",
  "allowedModels": [
    "gemini-3.8-flash",
    "gemini-4-argon",
    "gemini-3.5-flash-lite"
  ]
}
```
- **Client Handling (`js/ai.js`):** If this endpoint returns non-200 or fails (e.g., when opened via `python -m http.server` or `file://`), the frontend gracefully sets `serverMode = false` and activates Offline Prompt Copy mode without console errors.

---

### 2.2 `POST /api/gemini/chat`
Sends a learner prompt with live InfraPath Pro context to the **Gemini Interactions API** and returns the generated mentor response plus a stateful `interactionId` for multi-turn conversation continuity.

#### Security & Rate-Limiting Controls
1. **CSRF / Cross-Origin Guard:**
   - Rejects any request where `Sec-Fetch-Site: cross-site`.
   - When an `Origin` header is present, it **must** exactly match `http://127.0.0.1:<port>`, `http://localhost:<port>`, or `http://[::1]:<port>`.
2. **Rate Limiting:** Sliding-window limiter allowing **20 requests per 60 seconds** per client IP. Exceeding the limit returns `429` with a `Retry-After` header.
3. **Payload Size & Field Bounds:**
   - Raw HTTP body: `1` to `200,000` bytes.
   - `message`: Required, non-empty, max `8,000` characters.
   - `contextSummary`: Optional, truncated to `8,000` characters.
   - `previousInteractionId`: Optional, truncated to `200` characters.

#### Request Headers
| Header | Required | Description |
|---|---|---|
| `Content-Type` | Yes | `application/json` |
| `X-Session-Gemini-Key` | Optional | Temporary user-provided API key used **only** if `GEMINI_API_KEY` is not configured in server environment / `.env.local`. Never logged or persisted server-side. |

#### Request Body
```json
{
  "message": "Design a ThinkPad P50-safe VLAN lab for Month 2.",
  "contextSummary": "Overall Roadmap Progress: 12%\nCurrent Active Month: Month 2 - CCNA Switching & Routing...",
  "language": "en",
  "model": "gemini-3.8-flash",
  "previousInteractionId": ""
}
```

| Field | Type | Required | Validation / Behavior |
|---|---|---|---|
| `message` | `string` | Yes | Trimmed; must be non-empty and `<= 8000` chars. |
| `contextSummary` | `string` | No | Injected into `system_instruction` alongside ThinkPad P50 constraints. |
| `language` | `string` | No | `"ar"` selects Arabic responses; any other value defaults to `"en"`. |
| `model` | `string` | No | Allowlisted to `gemini-3.8-flash` (default), `gemini-4-argon`, or `gemini-3.5-flash-lite`. Invalid values fall back to `gemini-3.8-flash`. |
| `previousInteractionId` | `string` | No | Forwarded as `previous_interaction_id` for server-managed multi-turn context. |

#### Success Response (`200 OK`)
```json
{
  "text": "Here is a lightweight Cisco Packet Tracer VLAN lab...",
  "interactionId": "int_01J...",
  "model": "gemini-3.8-flash"
}
```

#### Error Codes & Responses
| HTTP Status | `code` | Cause | Example Body |
|---|---|---|---|
| `400 Bad Request` | `MISSING_API_KEY` | Neither `GEMINI_API_KEY` nor `X-Session-Gemini-Key` provided | `{"error": "GEMINI_API_KEY is not configured on the server.", "code": "MISSING_API_KEY"}` |
| `400 Bad Request` | — | Empty/oversized message, malformed JSON, or invalid `Content-Length` | `{"error": "Message is required"}` |
| `403 Forbidden` | `FORBIDDEN_ORIGIN` | Cross-origin / CSRF request blocked | `{"error": "Cross-origin requests are not allowed.", "code": "FORBIDDEN_ORIGIN"}` |
| `404 Not Found` | — | Unknown POST endpoint (anything other than `/api/gemini/chat`) | `{"error": "Unknown API endpoint"}` |
| `429 Too Many Requests` | `RATE_LIMITED` | Exceeded 20 requests / 60s window (`Retry-After` header included) | `{"error": "Rate limit exceeded. Please wait before sending more messages.", "code": "RATE_LIMITED"}` |
| `502 Bad Gateway` | `UPSTREAM_ERROR` | Upstream Gemini API returned an HTTP 4xx/5xx error | `{"error": "Gemini API error (401): ...", "code": "UPSTREAM_ERROR"}` |
| `502 Bad Gateway` | `NETWORK_ERROR` | Network/DNS failure or timeout reaching `generativelanguage.googleapis.com` | `{"error": "Could not reach Gemini API: ...", "code": "NETWORK_ERROR"}` |

---

## 3. External Upstream API Integration

`server.py` communicates server-to-server with the **Google Gemini Interactions API**:

- **Upstream Endpoint:** `POST https://generativelanguage.googleapis.com/v1beta/interactions`
- **Upstream Headers:**
  - `Content-Type: application/json`
  - `x-goog-api-key: <GEMINI_API_KEY>`
  - `Api-Revision: 2026-05-20`
- **Timeout:** 45 seconds (`urllib.request.urlopen(..., timeout=45)`), matched by a 45-second `AbortController` timeout in `js/ai.js`.
- **Sampling Parameters Policy:** Deprecated parameters (`temperature`, `top_p`, `top_k`) are intentionally omitted in compliance with Gemini 3.6+ / Gemini 4 API rules.
- **Response Parsing (`extract_interaction_text`):** Safely extracts trailing `model_output` text steps (never leaking internal `thought` steps), with fallbacks to `output_text` and `outputs`.

---

## 4. Phase 3 & Phase 4 Advanced Endpoints

### 4.1 Workspaces & Multi-Tenancy (`/api/workspaces`)

#### `GET /api/workspaces`
Lists all workspaces accessible to the authenticated context.
- **Query Parameters:** None
- **Response `200 OK`:**
```json
{
  "workspaces": [
    {
      "id": "ws-personal",
      "name": "Personal Workspace",
      "slug": "personal",
      "role": "owner",
      "isDefault": true,
      "memberCount": 1,
      "createdAt": "2026-11-22T00:00:00Z"
    }
  ]
}
```

#### `POST /api/workspaces`
Creates a new workspace and registers the caller as the `owner`.
- **Request Body:**
```json
{
  "name": "DevOps Infrastructure",
  "description": "Shared lab topology and IPAM space"
}
```
- **Response `201 Created`:** Returns created workspace record.

#### `GET /api/workspaces/members?wsId=<id>`
Lists all registered members of a workspace.
- **Response `200 OK`:**
```json
{
  "members": [
    {
      "userId": "usr_owner",
      "email": "user@infrapath.local",
      "workspaceRole": "owner",
      "joinedAt": "2026-11-22T00:00:00Z"
    }
  ]
}
```

#### `GET /api/workspaces/audit-logs?wsId=<id>`
Retrieves immutable audit logs for a workspace. Restricted to `owner` and `admin` roles.
- **Response `200 OK`:**
```json
{
  "logs": [
    {
      "id": "log-1",
      "workspaceId": "ws-personal",
      "actorId": "usr_owner",
      "action": "workspace.create",
      "targetType": "workspace",
      "timestamp": "2026-11-22T10:00:00Z"
    }
  ]
}
```

---

### 4.2 Cloud & Local-First Synchronization (`/api/sync`)

#### `GET /api/sync/status`
Returns synchronization health, cloud backend connectivity, and pending queue size.
- **Response `200 OK`:**
```json
{
  "online": true,
  "cloudConfigured": false,
  "cloudUrl": "",
  "historyCount": 0,
  "lastSync": "2026-11-22T16:00:00Z"
}
```

#### `POST /api/sync/trigger`
Triggers an immediate synchronization run of offline mutations.
- **Response `200 OK`:**
```json
{
  "status": "ok",
  "syncedAt": "2026-11-22T16:30:00Z"
}
```

#### `POST /api/workspaces/{id}/sync` (Cloud Server)
Dispatches a batch of client mutations for atomic processing with HLC ordering.
- **Request Body:**
```json
{
  "mutations": [
    {
      "mutationId": "mut-1",
      "entityType": "tasks",
      "action": "upsert",
      "data": { "id": "task-1", "title": "Configure BGP" },
      "hlc": "hlc_1763820000000_0001_clientA"
    }
  ],
  "lastHlc": "hlc_1763819000000_0000_clientA"
}
```
- **Response `200 OK`:** Returns applied mutations and updated workspace HLC.

---

### 4.3 Interactive Network Topology (`/api/topology`)

#### `GET /api/topology`
Retrieves saved network topology diagrams.
- **Query Parameters:** `id` (optional, defaults to first topology)
- **Response `200 OK`:**
```json
{
  "id": "topo-default",
  "name": "Default Topology",
  "layoutData": {
    "nodes": [
      { "id": "node-1", "name": "Core-RTR", "type": "router", "ip": "10.0.0.1", "vlan": "10", "x": 120, "y": 100 }
    ],
    "links": [
      { "id": "link-1", "source": "node-1", "target": "node-2", "sourceInterface": "Gi0/0", "targetInterface": "Gi0/1", "vlan": "10", "status": "up" }
    ]
  }
}
```

#### `POST /api/topology`
Saves or updates topology layout data.
- **Request Body:** Complete or partial topology model.
- **Response `200 OK`:** `{ "status": "ok", "id": "topo-default" }`

---

### 4.4 Automated Lab SSH Verifier (`/api/ssh`)

#### `GET /api/ssh/status`
Returns SSH verification subsystem readiness, Netmiko availability, and DPAPI support.
- **Response `200 OK`:**
```json
{
  "enabled": true,
  "dpapiAvailable": true,
  "netmikoAvailable": true,
  "platform": "win32"
}
```

#### `POST /api/ssh/verify`
Executes an automated inspection command against a target network device.
- **Security Controls:**
  - Strict RFC 1918 private IP validation (link-local, cloud metadata, and loopback blocked in production).
  - Paramiko `RejectPolicy` strict host-key verification.
  - Command regex allowlist filtering.
- **Request Body:**
```json
{
  "host": "192.168.1.1",
  "port": 22,
  "device_type": "cisco_ios",
  "username": "admin",
  "password": "secretPassword",
  "command": "show ip interface brief",
  "expected": "up",
  "matchType": "contains",
  "simulate": false
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "host": "192.168.1.1",
  "port": 22,
  "command": "show ip interface brief",
  "output": "Interface                  IP-Address      OK? Method Status                Protocol\nGigabitEthernet0/0         192.168.1.1     YES manual up                    up      ",
  "duration_ms": 142,
  "exit_code": 0
}
```

