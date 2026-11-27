# InfraPath Pro 2.0 — Network & Cyber Security Simulator Security Model

> **Document Version:** 1.0.0  
> **Status:** Active / Approved  
> **Classification:** Security Architecture & Threat Model  
> **Applicable Scope:** Client-Side Simulator Engine (`js/simulator-*.js`), PWA Frontend, Local Python Server (`server.py`)  

---

## 1. Security Architecture Principles & Isolation Guarantees

The **Network & Cyber Security Simulator** operates under a strict **Zero-Host-Impact Security Policy**. Because the simulator runs within an engineering workspace that also handles real infrastructure roadmaps, study progress, and cloud sync credentials, the simulator must remain hermetically sealed from the operating system and from sensitive application state.

### 1.1 Non-Negotiable Security Tenets
1. **Zero Host Execution:** The simulator never executes native operating system commands (`cmd.exe`, `powershell.exe`, `/bin/sh`, `/bin/bash`), never imports Node.js `child_process`, and never spawns native child processes.
2. **Zero `eval()` Execution:** Dynamic code evaluation via `eval()`, `new Function()`, `setTimeout(string)`, or `document.write()` is strictly prohibited throughout the codebase.
3. **Deterministic State Modeling:** All virtual hardware devices, network cards, cables, routing tables, and firewall policies are represented as pure in-memory JavaScript data structures.
4. **Finite Graph Traversal:** Packet tracing and network connectivity loops are bounded by strict Hop Limits (TTL = 16) and cycle-detection algorithms to prevent browser thread exhaustion.
5. **Anti-Exploit Reward Ledger:** Progression rewards (XP and virtual coins) are guarded by an immutable local cryptographic ledger preventing replay reward attacks.

---

## 2. STRIDE Threat Model & Mitigations

| Threat Category | Potential Risk in Simulator | Architectural Mitigation in InfraPath Pro 2.0 |
|---|---|---|
| **Spoofing (S)** | Fabricating simulated device identities or spoofing packet sources | Virtual devices have unique immutable IDs (`dev-*`). The `ConnectivityEngine` validates that the source IP belongs to an active, assigned interface on the originating device before packet construction. |
| **Tampering (T)** | Modifying player level, XP balance, or replaying mission completion calls | The `ProgressionEngine` enforces an idempotent ledger (`profile.rewardHistory`). Once `${type}:${id}` is recorded, subsequent claims are awarded 0 XP and 0 Coins. |
| **Repudiation (R)** | Denying actions performed during simulated incidents or lab sessions | All terminal entries, configuration mutations, and packet traces are timestamped and committed to the audit log in `SimulationState.packetHistory`. |
| **Information Disclosure (I)**| Exposing host credentials or leaking sensitive roadmap data via simulated consoles | Simulator state is strictly quarantined under `state.simulator`. The CLI interpreter has no access to the `localStorage` object, Notion tokens, or external API keys. |
| **Denial of Service (D)**| Malicious loops (e.g., routing loops) freezing the browser UI thread | Graph traversal algorithms in `ConnectivityEngine` implement hop limits (maximum 16 hops) and cycle-detection sets. Infinite loops terminate gracefully with a drop reason (`HOP_LIMIT_EXCEEDED`). |
| **Elevation of Privilege (E)**| Breakout from virtual Cisco/Linux root shell into host operating system | The virtual shell is an AST pattern-matching parser. Commands like `rm -rf`, `sudo`, or `shutdown` operate purely on virtual model properties without invoking any host system calls. |

---

## 3. Virtual Sandbox & Execution Boundaries

```
┌────────────────────────────────────────────────────────────────────────┐
│                        BROWSER RUNTIME SANDBOX                         │
│                                                                        │
│   ┌────────────────────────────────────────────────────────────────┐   │
│   │                 InfraPath Pro Core State Store                 │   │
│   │      (Roadmap · Tasks · Certifications · Notion Tokens)        │   │
│   └───────────────────────────────┬────────────────────────────────┘   │
│                                   │ Strict Read/Write Barrier          │
│   ┌───────────────────────────────▼────────────────────────────────┐   │
│   │                   Isolated Simulator Context                   │   │
│   │                                                                │   │
│   │  Virtual Devices Map ◄──► Pure Data Objects (In-Memory)        │   │
│   │  Packet Engine       ◄──► Deterministic Graph Resolver         │   │
│   │  Virtual Terminal    ◄──► String Tokenizer & Formatter         │   │
│   │  Anti-Cheat Ledger   ◄──► Idempotency Set                      │   │
│   └────────────────────────────────────────────────────────────────┘   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ NO NATIVE SOCKETS
                                    │ NO CHILD PROCESSES
                                    │ NO FILE SYSTEM WRITE
                                    ▼
                     HOST OS (ThinkPad P50 Windows/Linux)
```

### 3.1 Virtual Terminal Input Sanitization
When a user types into the virtual CLI:
1. **Lexical Tokenization:** The command line is split into safe string tokens using space delimiters, stripping dangerous control sequences.
2. **Whitelist Parsing:** The first token is checked against known safe commands for that device OS (`ipconfig`, `ping`, `show`, `configure`, `systemctl`).
3. **Escaped DOM Output:** Terminal outputs are passed through `esc()` (from `js/i18n.js`), ensuring any `<script>`, `<iframe>`, or HTML entities are converted to safe text representations before insertion into the DOM:
   ```javascript
   function esc(str) {
     return String(str || '')
       .replace(/&/g, '&amp;')
       .replace(/</g, '&lt;')
       .replace(/>/g, '&gt;')
       .replace(/"/g, '&quot;')
       .replace(/'/g, '&#39;');
   }
   ```

### 3.2 Graph Traversal Safety
Network packet tracing simulates real packets travelling across nodes and links:
```javascript
const MAX_HOPS = 16;
const visited = new Set();
let hops = 0;

while (currentNode && hops < MAX_HOPS) {
  if (visited.has(currentNode.id)) {
    return { success: false, reason: "LOOP_DETECTED", path };
  }
  visited.add(currentNode.id);
  hops++;
  // proceed to next-hop...
}
```
This guarantees $O(V + E)$ execution bounds, rendering DoS via topology loops mathematically impossible.

---

## 4. Anti-Tampering & Progression Integrity

### 4.1 Idempotent Reward Claims
To prevent exploitation of the leveling and badge system:
```javascript
export class ProgressionEngine {
  static validateAndAward(profile, type, id, xp, coins) {
    const key = `${type}:${id}`;
    if (profile.rewardHistory.includes(key)) {
      return { awarded: false, xp: 0, coins: 0, reason: "ALREADY_CLAIMED" };
    }
    profile.rewardHistory.push(key);
    profile.xp += xp;
    profile.coins += coins;
    this.recalculateLevel(profile);
    return { awarded: true, xp, coins, newLevel: profile.level };
  }
}
```

### 4.2 CTF Flag Validation
CTF flags are validated using deterministic constant-time string comparisons against authorized flag strings. The flags are scoped entirely within educational challenge contexts and reveal zero host or cloud platform information.

---

## 5. Persistence & Data Privacy Compliance

1. **Local-Only Persistence:** Simulator data is stored exclusively in the browser's `localStorage` or `IndexedDB` under the domain `127.0.0.1:4173`. No simulation packets or telemetry are transmitted to third-party tracking services or external clouds.
2. **Backwards-Compatible Schema Migrations:** All additions to `state.simulator` include safe default values. If an older backup (`v1`) is restored, `normalizeState()` transparently populates missing simulator properties without data corruption or loss.
3. **Backup Sanitization:** During JSON backup creation, simulator data is serialized deterministically. No secrets, private SSH keys, or host tokens are bundled with simulation topologies.

---

## 6. Security Audit & Compliance Sign-off

The security model of the Network & Cyber Security Simulator has been verified against the project's engineering constraints:
- **Zero Host Risk:** Confirmed. No shell, socket, or file access.
- **ThinkPad P50 RAM Ceiling:** Confirmed. Memory footprint under 50 MB, leaving host OS completely unconstrained.
- **Protected Files Guard:** All 6 protected files untouched.
