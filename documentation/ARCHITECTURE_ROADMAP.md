# InfraPath Pro 2.0 — Architecture Evolution Roadmap

> **Document Status:** Architectural Strategy & Technical Blueprint  
> **Target Release Horizon:** InfraPath Pro 2.0 (Phases 1 through 4)  
> **Author:** Antigravity Engineering  
> **Target Workstation Baseline:** Lenovo ThinkPad P50 (Intel Xeon, 16 GB RAM, 512 GB NVMe SSD)  

---

## 1. Architectural Vision & Guiding Principles

### 1.1 The Evolution Paradigm: Personal Workstation to SaaS Platform
InfraPath Pro was originally built as a personal, offline-first command center for an individual engineer executing a 12-month practical Infrastructure & Network Engineering roadmap.

The vision for **InfraPath Pro 2.0** is to transform this battle-tested personal workspace into a professional, scalable infrastructure engineering platform capable of supporting:
1. **Personal Single-User Mode (Offline-First):** Preserved indefinitely for offline study, local labs, and private execution on workstations like the ThinkPad P50.
2. **Team / Multi-User Collaboration:** Allowing engineering mentors, team leads, or study groups to share progress, review lab topologies, and coordinate project deliverables.
3. **Multi-Tenant SaaS Deployment:** Cloud-hosted, multi-tenant infrastructure engineering LMS and ops toolkit with secure tenant isolation, authentication, and encrypted cloud synchronization.

```
+----------------------------------------------------------------------------------------------------+
|                                    INFRAPATH PRO 2.0 ROADMAP                                       |
+----------------------------------------------------------------------------------------------------+
|                                                                                                    |
|  [PHASE 1] FOUNDATION & ARCHITECTURE (CURRENT - COMPLETED)                                         |
|  - Zero-build modular ES6 architecture + centralized frontend logging (js/logger.js)               |
|  - Unified HTTP API client with typed errors & timeout aborts (js/api-client.js)                   |
|  - Hardened local backend with standard sanitizing logging (server.py)                             |
|  - Versioned authenticated token encryption (notion_service.py)                                    |
|  - 100% data schema and LocalStorage backward compatibility                                        |
|                                                                                                    |
|                                          |                                                         |
|                                          v                                                         |
|                                                                                                    |
|  [PHASE 2] DATA LAYER & MULTI-USER IDENTITY READY (NEXT PHASE)                                     |
|  - Async Repository Pattern abstraction over storage                                               |
|  - IndexedDB storage adapter (lifting 5 MB LocalStorage limit for topology images)                 |
|  - User Tenancy & Request Context: userId / workspaceId schema tagging                             |
|  - Pluggable Authentication: Session / JWT / Passkeys readiness                                    |
|                                                                                                    |
|                                          |                                                         |
|                                          v                                                         |
|                                                                                                    |
|  [PHASE 3] CLOUD SYNC & TEAM COLLABORATION                                                         |
|  - Bidirectional cloud synchronization with optimistic offline UI                                  |
|  - Deterministic conflict resolution (Vector Clocks / LWW CRDTs)                                   |
|  - Role-Based Access Control (RBAC: Admin, Lead Engineer, Learner, Mentor)                         |
|  - Shared team workspaces for Capstone Project reviews                                             |
|                                                                                                    |
|                                          |                                                         |
|                                          v                                                         |
|                                                                                                    |
|  [PHASE 4] ENTERPRISE INFRASTRUCTURE TOOLKIT EXTENSIONS                                            |
|  - Interactive Network Topology Canvas (drag-and-drop SVG/Canvas with CIDR validation)             |
|  - Automated Lab Verification: live SSH/Netmiko router checks against lab checklist                |
|  - Timed Certification Exam Simulator with domain performance analytics                            |
+----------------------------------------------------------------------------------------------------+
```

---

## 2. Phase-by-Phase Implementation Strategy

### Phase 1: Foundation & Architecture (Completed)
- **Objective:** Establish clean module boundaries, structured diagnostic logging, hardened security controls, and immutable safety backups without modifying existing features or breaking data schemas.
- **Milestones Achieved:**
  - Complete project audit (`documentation/PHASE1_BASELINE_AUDIT.md`).
  - Immutable baseline backup created (`backups/phase1_pre_migration_backup`).
  - Centralized frontend logger (`js/logger.js`) with 4 log levels and secret scrubbing.
  - Unified HTTP client (`js/api-client.js`) with typed errors and AbortController timeouts.
  - Python backend structured logging with `SanitizingLogFormatter`.
  - Content Security Policy hardening (`worker-src`, `manifest-src`).
  - Origin & CSRF guard enhancement (`Referer` validation, `Origin: null` rejection).
  - Versioned token storage architecture in `notion_service.py` (AES-GCM ready with legacy v1 fallback).
  - 25 automated test suites verified at 100% pass rate.

---

### Phase 2: Data Layer Abstraction & Multi-User Identity Readiness (Recommended Next)

#### 2.1 Async Storage Repository Pattern
Currently, `js/store.js` relies synchronously on `localStorage` (`infraPathPro.v1`). In Phase 2:
1. Introduce an asynchronous `StorageRepository` interface:
   ```javascript
   class StorageRepository {
     async get(key) {}
     async set(key, value) {}
     async remove(key) {}
     async listKeys() {}
   }
   ```
2. Implement dual adapters:
   - `LocalStorageAdapter`: Preserves current synchronous-like fallback for instant offline execution.
   - `IndexedDBAdapter`: Uses native browser IndexedDB (`idb` lightweight abstraction), lifting the 5 MB browser storage ceiling to gigabytes. This allows learners to attach network topology diagrams, Packet Tracer (`.pkt`) lab configs, and PCAP packet captures directly to Project portfolios and Notes.

#### 2.2 Entity Multi-Tenancy Scoping
Prepare all entity schemas for multi-user tenancy without breaking single-user execution:
```json
{
  "id": "subj-net-1",
  "userId": "usr_default_engineer",
  "workspaceId": "ws_personal_learning",
  "name": "Networking Fundamentals & Subnetting",
  "...": "..."
}
```
In single-user mode, `userId` defaults to `"local-engineer"`. When migrated to SaaS mode, queries filter automatically by authenticated `(userId, workspaceId)`.

#### 2.3 Authentication Architecture Blueprint
- **Local / Desktop Mode:** No credentials required; full feature set runs anonymously on `127.0.0.1`.
- **SaaS / Cloud Mode:**
  - Token Standards: RFC 7519 JSON Web Tokens (JWT) signed with Ed25519 or RS256.
  - Access Token: Short-lived (15 minutes), stored in memory.
  - Refresh Token: Long-lived (7–30 days), stored in an `HttpOnly`, `Secure`, `SameSite=Strict` cookie with automatic sliding-window rotation and reuse detection.
  - Optional Passkeys / WebAuthn for frictionless biometrics (Windows Hello, Touch ID, Android biometrics).

---

### Phase 3: Cloud Synchronization & Team Collaboration

#### 3.1 Synchronization Engine Architecture
A dual-mode synchronizer:
```
+------------------------------------+
|        Client (Browser/PWA)        |
|  - IndexedDB Local Cache           |
|  - Sync Queue (Pending Changes)    |
|  - Content Hash Change Detection   |
+------------------------------------+
                  |
     WebSocket / HTTPS REST Sync
                  |
                  v
+------------------------------------+
|        Sync Server Gateway         |
|  - Token Verification (JWT)        |
|  - Conflict Resolution Engine      |
|  - PostgreSQL / Supabase Store     |
+------------------------------------+
```

#### 3.2 Conflict Resolution Strategy
- **Last-Write-Wins (LWW) with Content Hashing:** Utilizing the existing `computeContentHash` engine in `js/domain.js`.
- Each record maintains `{ updatedAt: ISO_TIMESTAMP, contentHash: string, version: number }`.
- If client and server hashes match, no sync payload is transferred (bandwidth conservation).
- On concurrent conflict:
  - Atomic fields (task checkmarks, progress sliders) merge via timestamp order.
  - Rich text notes with conflicting simultaneous edits create a branching backup note (`Note Title (Conflict Copy - 2026-11-21)`), guaranteeing zero user data loss.

#### 3.3 Role-Based Access Control (RBAC)
| Role | Capabilities |
|---|---|
| **Learner / Engineer** | Create, edit, and track personal tasks, labs, notes, and study analytics. |
| **Mentor / Team Lead** | Inspect shared lab submissions, assign technical exercises, and review Capstone portfolios. |
| **Workspace Admin** | Manage team members, provision shared Notion knowledge bases, and configure enterprise API keys. |

---

### Phase 4: Enterprise Infrastructure Toolkit Extensions

1. **Interactive Network Topology Designer (`#toolkit/topology`):**
   - High-performance SVG/HTML5 Canvas topology diagramming tool.
   - Built-in Cisco, FortiGate, and server device stencils with real-time port link connections.
   - Automatic integration with `js/domain.js` IPv4 engine: warns if assigned subnet interfaces overlap or contain invalid gateway addresses.
2. **Automated Lab Verification Agent:**
   - Optional desktop background helper executing read-only diagnostic commands over SSH/Telnet (e.g. `show ip interface brief`, `diagnose sys status`) to automatically check off lab checklist items when physical or GNS3/EVE-NG devices match requirements.
3. **Timed Certification Exam Simulator:**
   - Realistic exam simulator for CCNA (200-301) and Fortinet NSE 4 with randomized question pools, countdown timers, and domain scoring breakdowns linked to `#certs`.

---

## 3. ThinkPad P50 Hardware Ceiling Management

Throughout all phases of InfraPath Pro 2.0, the hardware profile of the learner's **Lenovo ThinkPad P50** remains the primary baseline:

| Workstation Resource | Ceiling | Allocation Rules |
|---|---|---|
| **System RAM** | 16 GB DDR4 ECC | Max active VM RAM allocation: **11–12 GB**. Host OS reserved: **≥ 4 GB**. |
| **Storage** | 512 GB NVMe SSD | Clean snapshot hygiene: VM snapshots are temporary check-points; delete after lab completion. |
| **Processor** | Intel Xeon (4 Cores / 8 Threads) | Max concurrent virtual CPUs across active lab: **6 vCPUs** (leave 2 threads for host responsiveness). |
| **Network Interfaces** | Intel Gigabit LAN + Wireless-AC | Bridge virtual lab switches cleanly without promiscuous mode broadcast storms on wireless links. |

All recommendations generated by the UI, the Gemini AI Mentor, and lab environment guides will strictly conform to this hardware reality.
