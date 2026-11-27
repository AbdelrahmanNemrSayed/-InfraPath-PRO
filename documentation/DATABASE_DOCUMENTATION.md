# InfraPath Pro — Database & Client Persistence Documentation

---

## 1. Storage Architecture Overview

InfraPath Pro does **not** use a server-side SQL/NoSQL database (such as PostgreSQL, MySQL, MongoDB, or SQLite). Instead, it uses a **local-first browser persistence architecture** abstracted behind a pluggable `StorageAdapter` in `js/store.js`:

| Storage Medium | Key Name | Purpose | Lifecycle | Size Limit |
|---|---|---|---|---|
| **Browser `localStorage`** | `infraPathPro.v1` | Primary JSON document storing all user progress, preferences, tasks, projects, labs, notes, courses, certifications, flashcards, and study logs. | Persistent across reloads & restarts | ~5 MB browser quota (monitored in `#settings`) |
| **Browser `localStorage`** | `infraPathPro.v1.autobackup` | Automatic safety snapshot written immediately before every `Reset data` or `Restore JSON` action. | Persistent until overwritten by next reset/restore | Included in storage meter |
| **Browser `sessionStorage`** | `infraPathPro.geminiSessionKey` | Optional user-provided temporary Gemini API key when `server.py` has no server-side `GEMINI_API_KEY`. | Cleared automatically when browser tab closes | Ephemeral |
| **Static JS Seed (`window.InfraData`)** | In-memory (`js/data.js`) | Read-only baseline curriculum (12 months, 8 projects, 8 labs, 23 courses, 6 certs, 16 CLI commands, 16 flashcards, 12 quiz questions). | Loaded at page startup | ~40 KB |
| **Service Worker Cache** | `infrapath-pro-v2` (Cache API) | Offline cache for static HTML/CSS/JS/PNG/Manifest assets (`sw.js`). | Replaced on cache version bump | Managed by browser |

> **Fallback Behavior:** If `localStorage` or `sessionStorage` is unavailable (e.g., Node.js unit tests or restricted browser privacy modes), `StorageAdapter` in `js/store.js` transparently falls back to in-memory `Map` instances (`memLocal`, `memSession`).

---

## 2. Logical Entity-Relationship Model

Although persisted as a single normalized JSON document (`version: 1`), the state contains well-defined logical entities and references:

```mermaid
erDiagram
    STATE_ROOT ||--|| SETTINGS : "contains"
    STATE_ROOT ||--o{ TASK : "tracks"
    STATE_ROOT ||--o{ PROJECT : "tracks"
    STATE_ROOT ||--o{ LAB : "tracks"
    STATE_ROOT ||--o{ NOTE : "stores"
    STATE_ROOT ||--o{ RESOURCE : "tracks"
    STATE_ROOT ||--o{ CERTIFICATION : "tracks"
    STATE_ROOT ||--o{ CUSTOM_FLASHCARD : "stores"
    STATE_ROOT ||--o{ STUDY_SESSION : "logs by YYYY-MM-DD"
    STATE_ROOT ||--o{ ROADMAP_CHECK : "keyed by month 1..12"
    ROADMAP_MONTH ||--o{ ROADMAP_CHECK : "milestone keys o/p/a"
    ROADMAP_MONTH ||--o{ RESOURCE : "mapped via month (1..12)"
    FLASHCARD ||--o| FLASHCARD_PROGRESS : "keyed by card id"
```

---

## 3. Detailed Schema Specification (`infraPathPro.v1`)

### 3.1 Root Document Object
| Field | Type | Constraints / Normalization | Description |
|---|---|---|---|
| `version` | `number` | Must equal `1` | Schema version checked by `loadState()` and `validateImportJsonText()`. |
| `settings` | `object` | Deep-merged with defaults | User preferences, UI toggles, weekly schedule, Gemini model. |
| `tasks` | `Task[]` | Max 1,000 items | Daily study tasks. |
| `projects` | `Project[]` | Max 300 items | Portfolio & infrastructure projects. |
| `labs` | `Lab[]` | Max 300 items | Practical labs and persisted checklist state. |
| `notes` | `Note[]` | Max 500 items | Personal technical notes & CLI snippets. |
| `resources` | `Resource[]` | Max 500 items | 12-month curated courses and custom learning links. |
| `certifications` | `Certification[]` | Max 100 items | Exam readiness trackers. |
| `roadmapChecks` | `Record<string, string[]>` | Keys `"1"`..`"12"` | Checked milestone IDs (`o0..`, `p0..`, `a0..`) per month. |
| `monthProgress` | `Record<string, number>` | Legacy fallback (`0..100`) | Preserved for backwards compatibility with older v1 backups. |
| `labReadiness` | `boolean[4]` | Exactly 4 booleans | ThinkPad P50 virtualization readiness checklist states. |
| `studySessions` | `Record<string, number>` | Key `YYYY-MM-DD`, value `1..1440` | Logged Focus Timer study minutes per local calendar day. |
| `flashcardProgress` | `Record<string, "mastered" \| "review">` | Key max 80 chars | Mastery state for built-in and custom flashcards. |
| `customFlashcards` | `Flashcard[]` | Max 500 items | User-authored flashcards. |
| `skills` | `Record<string, number>` | Clamped `0..100` | Self-tracked technical proficiency ratings. |
| `recent` | `Array<{id, text, date}>` | Max 50 items | Initialization/activity metadata. |

### 3.2 `settings` Object
| Column / Field | Type | Allowed Values / Default |
|---|---|---|
| `language` | `string` | `"en"` (default) or `"ar"` |
| `theme` | `string` | `"light"` (default) or `"dark"` |
| `dailyHours` | `number` | Clamped integer `1..12` (default `2`) |
| `sidebarCollapsed` | `boolean` | Default `false` |
| `labPreset` | `string` | `"lightweight"` \| `"networking"` (default) \| `"windows"` \| `"advanced"` |
| `timerMuted` | `boolean` | Default `false` |
| `geminiModel` | `string` | `"gemini-3.8-flash"` (default) \| `"gemini-4-argon"` \| `"gemini-3.5-flash-lite"` |
| `weeklySchedule` | `Record<DayName, string>` | Keys `"Saturday"`..`"Friday"`, values clamped to 300 chars |

### 3.3 Entity Tables

#### `tasks[]` (Primary Key: `id`)
| Field | Type | Constraints / Rules |
|---|---|---|
| `id` | `string` (PK) | Max 80 chars (`demo-0..3` or `task-<uid>`) |
| `title` | `string` | Required, `2..200` chars |
| `description` | `string` | Max 2,000 chars |
| `date` | `string` | Local calendar ISO `YYYY-MM-DD` (via `localIso()`) |
| `duration` | `number` | Clamped `5..480` minutes |
| `category` | `string` | Max 80 chars (default `"Networking"`) |
| `priority` | `enum` | `"Low"` \| `"Medium"` \| `"High"` |
| `status` | `enum` | `"Pending"` \| `"In progress"` \| `"Completed"` |
| `notes` | `string` | Max 4,000 chars |
| `demo` | `boolean` | Flags initial seed tasks |

#### `projects[]` (Primary Key: `id`)
| Field | Type | Constraints / Rules |
|---|---|---|
| `id` | `string` (PK) | Max 80 chars (`p1..p8` or `project-<uid>`) |
| `name` | `string` | Required, `2..200` chars |
| `description` | `string` | Max 2,000 chars |
| `technologies` | `string[]` | Max 25 tags, 60 chars each |
| `status` | `enum` | `"Not started"` \| `"In progress"` \| `"Completed"` (auto-synced with `progress`) |
| `progress` | `number` | Clamped `0..100` (`100` forces `"Completed"`; `>0` promotes `"Not started"` to `"In progress"`) |
| `start`, `target` | `string` | Optional ISO date string (max 20 chars) |
| `steps` | `string[]` | Max 50 items, 300 chars each |
| `notes` | `string` | Max 4,000 chars |

#### `labs[]` (Primary Key: `id`)
| Field | Type | Constraints / Rules |
|---|---|---|
| `id` | `string` (PK) | Max 80 chars (`l1..l8` or `lab-<uid>`) |
| `title` | `string` | Required, `2..200` chars |
| `objective`, `topology`, `addressing`, `expected`, `troubleshooting` | `string` | Max 2,000 chars each |
| `software` | `string[]` | Max 25 items, 80 chars each |
| `difficulty` | `enum` | `"Beginner"` \| `"Intermediate"` \| `"Advanced"` |
| `steps`, `checklist` | `string[]` | Max 60 items, 300 chars each |
| `checkedItems` | `number[]` | Zero-based indices referencing `checklist` |
| `notes` | `string` | Max 4,000 chars |

#### `notes[]` (Primary Key: `id`)
| Field | Type | Constraints / Rules |
|---|---|---|
| `id` | `string` (PK) | Max 80 chars (`n1..n3` or `note-<uid>`) |
| `title` | `string` | Required, `2..200` chars |
| `category` | `string` | Max 80 chars (12 predefined technical categories) |
| `tags` | `string[]` | Max 20 items, 40 chars each |
| `content` | `string` | Max 20,000 chars; supports fenced ```` ``` ```` CLI code blocks |

#### `resources[]` (Primary Key: `id`, Logical FK: `month` → `InfraData.roadmap[].month`)
| Field | Type | Constraints / Rules |
|---|---|---|
| `id` | `string` (PK) | Max 80 chars (`r1..r23` or `res-<uid>`) |
| `name` | `string` | Required, `2..200` chars |
| `description` | `string` | Max 1,500 chars |
| `category` | `string` | Max 80 chars |
| `month` | `number` (FK) | `1..12` (backfilled from seed `InfraData.resources` if missing in older backups) |
| `level` | `enum` | `"Beginner"` \| `"Intermediate"` \| `"Advanced"` |
| `format`, `cost`, `duration` | `string` | Metadata tags (e.g., `"Official Path"`, `"Free"`, `"22h"`) |
| `url` | `string` | Validated via `safeUrl()` — strictly `http://` or `https://` only |
| `completed` | `boolean` | Completion toggle |
| `notes` | `string` | Max 2,000 chars |

#### `certifications[]` (Primary Key: `id`)
| Field | Type | Constraints / Rules |
|---|---|---|
| `id` | `string` (PK) | Max 80 chars (`c1..c6`) |
| `name`, `provider` | `string` | `name` max 200 chars, `provider` max 100 chars |
| `status` | `enum` | `"Not started"` \| `"In progress"` \| `"Ready"` \| `"Completed"` |
| `readiness` | `number` | Clamped `0..100` (auto-synced when `status === "Completed"`) |
| `target` | `string` | Optional ISO date string |
| `resources`, `notes` | `string` | Max 2,000 / 3,000 chars |
| `topics` | `string[]` | Max 30 items, 80 chars each |

#### `customFlashcards[]` (Primary Key: `id`)
| Field | Type | Constraints / Rules |
|---|---|---|
| `id` | `string` (PK) | Max 80 chars (`fc-<uid>`) |
| `category` | `string` | Max 80 chars (`STUDY_CATEGORIES`) |
| `q`, `a` | `string` | Question max 1,000 chars, Answer max 2,000 chars (both required) |

---

## 4. Read, Write, Backup & Recovery Operations

| Operation | Function (`js/store.js`) | Behavior & Safety Guarantees |
|---|---|---|
| **Load** | `loadState(onCorrupt)` | Reads `infraPathPro.v1`, parses JSON, checks `version === 1`, passes through `normalizeState()`. On JSON corruption, resets safely and triggers `onCorrupt` toast. |
| **Save** | `saveState(state)` | Serializes state synchronously to `localStorage`; returns `false` if browser quota is exceeded so UI can alert the user. |
| **Auto-Backup** | `createAutoBackup(state)` / `restoreAutoBackup()` | Automatically writes `infraPathPro.v1.autobackup` right before `Reset data` or `Restore JSON`. Allows 1-click Undo in `#settings`. |
| **JSON Export** | `exportJSON(state)` | Downloads formatted `infra-path-backup.json` (`application/json`). |
| **JSON Restore** | `validateImportJsonText(text)` | Enforces `MAX_IMPORT_BYTES` (2 MB), validates `version === 1` + `Array.isArray(tasks)` + `Array.isArray(projects)`, sanitizes all fields through `normalizeState()`, and requires explicit dialog confirmation. |
| **CSV Export** | `exportCSV(state)` | Downloads `infra-path-progress.csv` with UTF-8 BOM (`\uFEFF`) so Arabic text renders properly in Microsoft Excel. |
| **Markdown Export** | `exportNoteMarkdown(note)` | Downloads `<slug>.md` containing title, category, tags, and full note body. |

---

## 5. Phase 3 & Phase 4 Storage Architecture (IndexedDB v4 & PostgreSQL RLS)

### 5.1 IndexedDB Schema Version 4 (`infraPathPro_idb`)

InfraPath Pro 2.0 upgrades the local-first storage foundation from legacy LocalStorage to high-capacity IndexedDB storage:

```
Database: infraPathPro_idb
Version:  4
```

| Object Store | Key Path | Description |
|---|---|---|
| `tasks` | `id` | Roadmap tasks and status tracking |
| `projects` | `id` | Hands-on infrastructure capstone projects |
| `labs` | `id` | Lab scenarios, step checklists, and guides |
| `notes` | `id` | Markdown engineering notes and CLI commands |
| `subjects` | `id` | Knowledge domains and Notion sync mappings |
| `resources` | `id` | Curated documentation, RFCs, and books |
| `certifications` | `id` | Cert readiness, exam dates, and targets |
| `settings` | `id` | User preferences, theme, and language |
| `ipam_spaces` | `id` | Address spaces and VRF instances |
| `ipam_vlans` | `id` | VLAN segmentation and subnets |
| `ipam_networks` | `id` | IPv4 CIDR blocks and gateways |
| `ipam_addresses` | `id` | Allocated IP addresses and MAC bindings |
| `ipam_devices` | `id` | Physical and virtual infrastructure devices |
| `topologies` | `id` | Network canvas nodes, links, and VLAN mappings |
| `exam_attempts` | `id` | Exam scorecards and domain-by-domain stats |
| `workspaces` | `id` | Multi-tenant workspace instances and roles |
| `sync_queue` | `queueId` | Pending offline mutations awaiting cloud synchronization |

---

### 5.2 Server-Side PostgreSQL Schema & Row Level Security (`database/schema.sql`)

When paired with a PostgreSQL cloud database engine, tenant isolation is strictly enforced at the database level using Row Level Security (RLS):

```sql
-- Workspaces Table
CREATE TABLE workspaces (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    owner_id UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Workspace Membership Table (RBAC)
CREATE TABLE workspace_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(50) NOT NULL CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(workspace_id, user_id)
);

-- Enable RLS
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;

-- Tenant Isolation RLS Policies
CREATE POLICY workspaces_tenant_isolation ON workspaces
    FOR ALL
    USING (
        id IN (SELECT workspace_id FROM workspace_members WHERE user_id = current_setting('app.current_user_id', true)::UUID)
    );

CREATE POLICY workspace_members_isolation ON workspace_members
    FOR ALL
    USING (
        workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = current_setting('app.current_user_id', true)::UUID)
    );
```

