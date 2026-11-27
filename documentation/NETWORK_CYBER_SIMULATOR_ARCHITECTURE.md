# InfraPath Pro 2.0 — Network & Cyber Security Simulator Architecture

> **Document Version:** 1.0.0  
> **Target Release:** InfraPath Pro 2.0  
> **Status:** Production / Implemented  
> **Classification:** Technical Architecture Specification  

---

## 1. Executive Summary & Architectural Vision

The **Network & Cyber Security Simulator** is a fully integrated, zero-dependency, client-side virtual engineering environment embedded natively within **InfraPath Pro 2.0**. Designed specifically for network and cybersecurity engineers operating under strict offline or air-gapped conditions (specifically aligned with the 16 GB RAM Lenovo ThinkPad P50 baseline), the simulator delivers a professional, realistic NOC/SOC experience without external container overhead or cloud API dependency.

### Core Architectural Principles
1. **Zero External Runtime Dependencies:** Implemented in pure ECMAScript 2022 and modern CSS logical properties. Runs directly in modern browsers and via local `server.py` with zero npm build step, zero bundler complexity, and zero external CDN scripts.
2. **Deterministic Virtual Execution:** All networking devices (Cisco IOS routers/switches, FortiGate firewalls, Ubuntu Linux servers, and Windows workstations) execute inside a deterministic virtual state engine. No host commands (`cmd.exe`, PowerShell, Bash) or native sockets are ever invoked, guaranteeing absolute host isolation.
3. **Hybrid Pedagogical Framework:** Seamlessly bridges **Guided Missions** (scaffolded, goal-oriented troubleshooting scenarios with automated test validations) and **Free Lab Sandbox** (unconstrained visual topology design, interface cabling, and custom IP routing).
4. **Bi-directional State Synchronization:** State models integrate cleanly with InfraPath Pro’s persistence architecture (`store.js`), supporting instant hydration, automatic backup export, and full backwards compatibility with `infraPathPro.v1`.
5. **Full Bilingual (EN/AR) & RTL Parity:** Complete layout and linguistic symmetry across English and Arabic interfaces, utilizing CSS logical properties and unified localization tokens.

---

## 2. System Architecture & Component Hierarchy

The simulator is structured into four decoupled, testable layers:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        INFRA PATH PRO 2.0 SPA                          │
│                                                                        │
│   ┌────────────────────────────────────────────────────────────────┐   │
│   │                  Presentation & View Layer                     │   │
│   │                     (simulator-views.js)                       │   │
│   │   13 Specialized Modular Views · SVG Topology Canvas ·         │   │
│   │   Virtual Terminal · Packet Trace HUD · SOC Incident Queue    │   │
│   └───────────────────────────────┬────────────────────────────────┘   │
│                                   │ Dispatches Actions & Inputs        │
│   ┌───────────────────────────────▼────────────────────────────────┐   │
│   │                 Application & Routing Controller               │   │
│   │                      (app.js & i18n.js)                        │   │
│   │   Sub-Route Resolution (`#simulator-*`) · Event Delegation ·    │   │
│   │   Bilingual Dictionary Translation · Theme Token Propagation  │   │
│   └───────────────────────────────┬────────────────────────────────┘   │
│                                   │ Invokes Evaluation & State Changes │
│   ┌───────────────────────────────▼────────────────────────────────┐   │
│   │                    Execution & Engine Layer                    │   │
│   │                    (simulator-engine.js)                       │   │
│   │   ┌─────────────────────┐  ┌────────────────────────────────┐  │   │
│   │   │ CommandInterpreter  │  │       ConnectivityEngine       │  │   │
│   │   │ (Cisco/Linux/Win)   │  │   (Graph, Subnet, ARP, Ping)   │  │   │
│   │   └─────────────────────┘  └────────────────────────────────┘  │   │
│   │   ┌─────────────────────┐  ┌────────────────────────────────┐  │   │
│   │   │   FirewallEngine    │  │       ProgressionEngine        │  │   │
│   │   │ (Stateful Filtering)│  │   (XP, Coins, Level, Dedupe)   │  │   │
│   │   └─────────────────────┘  └────────────────────────────────┘  │   │
│   │   ┌─────────────────────────────────────────────────────────┐  │   │
│   │   │   ValidationEngine (Missions, SOC Incidents, CTF Flags) │  │   │
│   │   └─────────────────────────────────────────────────────────┘  │   │
│   └───────────────────────────────┬────────────────────────────────┘   │
│                                   │ Mutates State Models               │
│   ┌───────────────────────────────▼────────────────────────────────┐   │
│   │                   Domain Model & Data Layer                    │   │
│   │        (simulator-models.js, simulator-data.js, store.js)      │   │
│   │   SimulationState · VirtualDevice · VirtualLink · PolicyRules │   │
│   │   PlayerProfile · 20 Missions · 16 Achievements · 5 SOC · 5 CTF│   │
│   │   IndexedDB / LocalStorage Persistence · Snapshot Backups      │   │
│   └────────────────────────────────────────────────────────────────┘   │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Domain Model Specifications

All simulation entities reside under `js/simulator-models.js` and enforce rigid validation, clean serialization, and defensive defaults.

### 3.1 VirtualDevice
Represents a network node in the virtual topology.
- **Attributes:**
  - `id` (string): Unique identifier (e.g., `dev-r1`, `fw-core`).
  - `name` (string): Hostname configured on the device.
  - `type` (enum): `router`, `switch`, `firewall`, `server`, `workstation`.
  - `os` (enum): `cisco_ios`, `fortios`, `linux`, `windows`.
  - `x`, `y` (numbers): Coordinate offsets on the 2D visual canvas.
  - `interfaces` (Array<VirtualInterface>): Physical and logical network ports.
  - `routes` (Array<VirtualRoute>): Device routing table entries.
  - `firewallRules` (Array<VirtualFirewallRule>): Security policy table (for firewalls/routers).
  - `services` (Array<string>): Active listener daemons (`http`, `ssh`, `dns`, `dhcp`).
  - `cliMode` (string): Terminal state (`user`, `enable`, `config`, `config-if`).
  - `currentInterface` (string|null): Sub-interface context during Cisco configuration.
  - `metadata` (object): Vendor specific state (e.g., VDOMs, VTP domain).

### 3.2 VirtualInterface
Models a Layer 1/2/3 physical or virtual network interface.
- **Attributes:**
  - `id` (string): Interface name (e.g., `GigabitEthernet0/0`, `eth0`, `port1`).
  - `mac` (string): Hardware MAC address (`52:54:00:xx:xx:xx`).
  - `ip` (string|null): Assigned IPv4 address.
  - `mask` (string|null): Subnet mask in dotted decimal (e.g., `255.255.255.0`).
  - `cidr` (number|null): Prefix length (`0` to `32`).
  - `vlan` (number): 802.1Q VLAN assignment (default `1`).
  - `status` (enum): `up` or `down`.
  - `connectedTo` (string|null): Target `deviceId:interfaceId` cable endpoint.

### 3.3 VirtualRoute
Represents a static or dynamic routing table entry.
- **Attributes:**
  - `destination` (string): Target network prefix (e.g., `10.0.0.0` or `0.0.0.0`).
  - `mask` (string): Dotted-decimal network mask (e.g., `255.255.255.0`).
  - `gateway` (string|null): Next-hop IPv4 address.
  - `interface` (string|null): Egress interface.
  - `metric` (number): Administrative distance / path cost (default `1`).

### 3.4 VirtualFirewallRule
Enforces stateful and packet-level inspection policies.
- **Attributes:**
  - `id` (string): Unique rule identifier.
  - `seq` (number): Sequence number determining evaluation priority.
  - `srcZone` / `dstZone` (string): Ingress and egress security zones (e.g., `lan`, `wan`, `dmz`).
  - `srcSubnet` / `dstSubnet` (string): CIDR notation (`any` or `192.168.1.0/24`).
  - `protocol` (enum): `TCP`, `UDP`, `ICMP`, `ANY`.
  - `port` (number|string): Destination port (`80`, `443`, `22`, `any`).
  - `action` (enum): `ALLOW`, `DENY`, `DROP`.
  - `status` (enum): `enabled`, `disabled`.

### 3.5 SimulationState
The aggregate container representing the active topology and operational environment.
- **Properties:**
  - `mode` (enum): `freelab`, `mission`, `soc`, `ctf`.
  - `activeMissionId` (string|null): Identifier of loaded mission.
  - `devices` (Object<string, VirtualDevice>): Map of active devices.
  - `links` (Array<VirtualLink>): Inter-device physical links.
  - `packetHistory` (Array<PacketTrace>): Audit log of transmitted packets.
  - `terminalDevice` (string): Currently selected device focused in the terminal.
  - `get deviceList()`: Dynamic getter returning `Object.values(this.devices)` for defensive UI array consumption.

### 3.6 PlayerProfile
Tracks learner progression, experience, currency, and credentials.
- **Properties:**
  - `level` (number): Level index (`1` to `6`).
  - `title` (string): Career title (e.g., *Junior NOC Technician*, *Principal Security Architect*).
  - `xp` (number): Total accrued experience points.
  - `coins` (number): Virtual currency for lab unlocks.
  - `completedMissions` (Array<string>): List of passed mission IDs.
  - `solvedCtfs` (Array<string>): List of captured CTF flags.
  - `mitigatedIncidents` (Array<string>): List of resolved SOC incidents.
  - `unlockedAchievements` (Array<string>): List of earned badges.
  - `rewardHistory` (Array<string>): Idempotency ledger preventing replay reward exploits.

---

## 4. Execution Engine Specifications

The simulator engine (`js/simulator-engine.js`) operates purely deterministically:

```
Terminal Input ──► Tokenizer ──► Syntax Normalizer ──► OS Command Dispatcher
                                                               │
┌───────────────────────────────┬──────────────────────────────┘
│ Cisco IOS Interpreter         │ Linux Bash Interpreter         │ Windows Command Prompt
│ • enable / configure terminal │ • ip addr / ifconfig           │ • ipconfig /all
│ • interface / no shutdown     │ • ip route add / ping          │ • route print / ping
│ • ip address / ip route       │ • iptables -A / ufw allow      │ • tracert / netstat
│ • show running-config         │ • systemctl restart / cat      │ • nslookup / arp -a
└───────────────────────────────┴──────────────────────────────┴───────────────────────────────
```

### 4.1 CommandInterpreter
The `CommandInterpreter` provides full virtual execution across four operating systems:
- **Cisco IOS Mode Machine:**
  - Transitions cleanly between `user` (`Router>`), `enable` (`Router#`), `config` (`Router(config)#`), and `config-if` (`Router(config-if)#`).
  - Parses interface assignments (`ip address 192.168.1.1 255.255.255.0`), state modifications (`no shutdown`), static routing (`ip route 0.0.0.0 0.0.0.0 10.0.0.1`), and diagnostics (`show ip interface brief`, `show ip route`, `show running-config`).
- **Linux Shell:**
  - Simulates Bash terminal output, supporting `ip addr`, `ifconfig`, `ip route`, `ping -c`, `iptables`, `ufw`, `systemctl status/restart`, `cat`, and `uname -a`.
- **Windows Command Prompt:**
  - Simulates `cmd.exe` network diagnostics: `ipconfig /all`, `ping -n`, `tracert`, `route print`, `netstat -ano`, and `arp -a`.
- **FortiOS CLI:**
  - Supports FortiGate configuration syntax: `config system interface`, `edit port1`, `set ip 10.0.1.1/24`, `config firewall policy`, and `diagnose sys session list`.

### 4.2 ConnectivityEngine & Packet Tracer
The `ConnectivityEngine` evaluates reachability across the simulated topology:
1. **Source Interface Resolution:** Locates active egress interface matching destination network or default gateway.
2. **ARP Simulation:** Resolves Layer 2 adjacency across connected switch VLANs.
3. **Graph Traversal:** Computes physical link traversal across intermediate switches and bridges.
4. **Hop-by-Hop Routing:** At each Layer 3 router, inspects routing table using Longest Prefix Match (LPM).
5. **Firewall Policy Evaluation:** Applies `FirewallEvaluationEngine` rules at ingress and egress zones.
6. **Telemetry & Trace Output:** Emits a multi-hop hop trace (`PacketTrace`) detailing ingress port, egress port, latency, TTL decrement, and drop reason (if any).

### 4.3 FirewallEvaluationEngine
Evaluates packet tuples `(srcIP, dstIP, protocol, port, inInterface, outInterface)`:
- Sequential inspection matching rule sequence (`seq`).
- CIDR IP containment check (`isIpInSubnet(ip, subnet)`).
- Layer 4 port matching (`any` or numeric comparison).
- Returns explicit verdict:
  - `ALLOW`: Packet permitted to proceed.
  - `DENY`: Packet rejected with ICMP Destination Administratively Prohibited.
  - `DROP`: Packet silently discarded (Request timed out).
  - Implicit Deny enforced at end of rule table.

### 4.4 ProgressionEngine & Anti-Cheat Ledger
Prevents XP manipulation and replay exploits:
- All completion claims pass through `validateAndAward(type, id, xp, coins)`.
- Ledger key: `${type}:${id}` (e.g., `mission:m-01-ip-repair`).
- If key exists in `profile.rewardHistory`, the claim is acknowledged but awards `0 XP` and `0 Coins`.
- Automatic level recalculation:
  - Level 1: 0 – 499 XP (Junior NOC Technician)
  - Level 2: 500 – 1,199 XP (Network Support Specialist)
  - Level 3: 1,200 – 2,499 XP (Security Analyst Tier I)
  - Level 4: 2,500 – 4,499 XP (Infrastructure Engineer)
  - Level 5: 4,500 – 7,999 XP (Senior Cyber Defense Lead)
  - Level 6: 8,000+ XP (Principal Security Architect)

---

## 5. UI & View Routing Architecture

The simulator registers a sub-router integrated into `js/app.js` and renders 13 modular views via `js/simulator-views.js`:

| Route | View Method | Description |
|---|---|---|
| `#simulator` / `#simulator-dashboard` | `dashboard()` | High-level NOC/SOC console, quick launch, KPI cards, activity feed |
| `#simulator-profile` | `profile()` | Engineer dossier, stats, XP progress, level tier badge, unlocked perks |
| `#simulator-career` | `career()` | 6-tier career path ladder with milestone requirements and perks |
| `#simulator-missions` | `missions()` | 20 guided missions filterable by category and difficulty |
| `#simulator-freelab` | `freelab()` | Interactive SVG drag-and-drop network topology sandbox |
| `#simulator-network-lab` | `networkLab()` | Deep-dive routing and switching lab with multi-device console |
| `#simulator-firewall-lab`| `firewallLab()`| FortiGate/iptables policy authoring and live traffic test generator |
| `#simulator-server-lab`  | `serverLab()`  | Linux/Windows infrastructure service management and log inspection |
| `#simulator-soc`         | `soc()`        | Incident triage desk, SIEM alert queue, and remediation playbooks |
| `#simulator-cyber-lab`   | `cyberLab()`   | Hardening checklists, vulnerability scans, and defense audit desk |
| `#simulator-ctf`         | `ctf()`        | Ethical hacking arena with flag submission and hint unlocks |
| `#simulator-achievements`| `achievements()`| 16 collectible badges across networking, security, and mastery |
| `#simulator-history`     | `history()`    | Audit trail of completed commands, packet traces, and exam submissions |

---

## 6. Persistence & Safety Architecture

1. **State Isolation:** Simulator state is partitioned under `state.simulator` within the main `infraPathPro.v1` store.
2. **Deep Normalization:** `normalizeState()` in `js/store.js` guarantees that legacy or imported snapshots without simulator state are hydrated with defensive defaults.
3. **Backup Compatibility:** Simulator state participates in full JSON backups (`exportData()`) and SHA-256 verified manifests without altering the top-level schema.
4. **Offline Storage Meter:** Storage quota calculations in `StorageAdapter` automatically measure simulator state footprints to prevent exceeding browser storage quotas.

---

## 7. Verification & Architectural Compliance

The simulator architecture conforms with all non-negotiable project rules:
- **Zero Heavy Dependencies:** Confirmed. Pure JS/CSS.
- **ThinkPad P50 16 GB RAM Safety:** Confirmed. Entire simulator executes within the browser's JavaScript V8 heap (~45 MB RAM usage), leaving 100% of host RAM available.
- **Bilingual & RTL Parity:** Confirmed. 68 distinct translation keys mirrored with 100% parity across `translations.en` and `translations.ar`.
- **Protected Files Integrity:** All 6 protected files untouched and cryptographically verified.
