# InfraPath Pro 2.0 — Network & Cyber Security Simulator Developer Guide

> **Developer Guide Version:** 1.0.0  
> **Audience:** Core Engineers, Module Authors, Contributors  
> **Language Standards:** ECMAScript 2022 (Vanilla JS, Zero Bundlers), CSS3 Logical Properties  
> **Testing Standards:** Node.js Native Test Runner (`node --test`), Python Standard `unittest`  

---

## 1. Codebase Overview & File Structure

The Network & Cyber Security Simulator is cleanly modularized into dedicated source files under `js/`, stylesheets in `css/`, and automated tests in `tests/`:

| Path | Purpose | Key Exports / Responsibilities |
|---|---|---|
| `js/simulator-models.js` | Domain Data Models | `VirtualDevice`, `VirtualInterface`, `VirtualRoute`, `VirtualFirewallRule`, `VirtualLink`, `SimulationState`, `PlayerProfile` |
| `js/simulator-data.js` | Static Scenario Datasets | `MISSIONS` (20 guided labs), `ACHIEVEMENTS` (16 badges), `SOC_SCENARIOS` (5 incidents), `CTF_CHALLENGES` (5 flags) |
| `js/simulator-engine.js` | Deterministic Logic Engines | `CommandInterpreter`, `ConnectivityEngine`, `FirewallEvaluationEngine`, `ValidationEngine`, `ProgressionEngine` |
| `js/simulator-views.js` | View Rendering & DOM | 13 modular view templates, SVG topology renderer, virtual terminal input handling, packet trace HUD |
| `tests/test_simulator_core.mjs` | Unit Tests | Verification of domain models, command interpreter, firewall evaluation, and validation predicates |
| `tests/test_simulator_integration.mjs`| Integration Tests | End-to-end mission lifecycle, free lab topology creation, multi-hop routing, and DOM rendering |

---

## 2. Domain Models & State Management

### 2.1 Extending `VirtualDevice`
To introduce a new device type (e.g., `load_balancer`, `ids_ips`):
1. In `js/simulator-models.js`, update the constructor and validation in `VirtualDevice`:
```javascript
export class VirtualDevice {
  constructor(options = {}) {
    this.id = options.id || `dev-${Math.random().toString(36).slice(2, 7)}`;
    this.name = options.name || 'NewDevice';
    this.type = options.type || 'router'; // 'router' | 'switch' | 'firewall' | 'server' | 'workstation' | 'load_balancer'
    this.os = options.os || 'cisco_ios'; // 'cisco_ios' | 'fortios' | 'linux' | 'windows' | 'f5_bigip'
    this.x = options.x ?? 100;
    this.y = options.y ?? 100;
    this.interfaces = (options.interfaces || []).map(i => new VirtualInterface(i));
    this.routes = (options.routes || []).map(r => new VirtualRoute(r));
    this.firewallRules = (options.firewallRules || []).map(f => new VirtualFirewallRule(f));
    this.services = options.services || [];
    this.cliMode = options.cliMode || 'user';
    this.currentInterface = options.currentInterface || null;
    this.metadata = options.metadata || {};
  }
}
```
2. Ensure the dynamic getter `SimulationState.deviceList` continues returning `Object.values(this.devices)`.
3. In `js/simulator-views.js`, register SVG iconography for the new device type in `renderTopologySvg()`.

---

## 3. Extending the Virtual CLI (`CommandInterpreter`)

The `CommandInterpreter` processes CLI commands without spawning any host processes or using `eval()`.

### 3.1 Adding a New Command to Cisco IOS
In `js/simulator-engine.js`, locate `executeCiscoCommand(device, cmdLine)`:
```javascript
// Example: Adding 'show vlan brief'
if (cmd.startsWith('show vlan')) {
  let out = 'VLAN Name                             Status    Ports\n';
  out += '---- -------------------------------- --------- -------------------------------\n';
  out += '1    default                          active    Fa0/1, Fa0/2, Fa0/3, Fa0/4\n';
  out += '10   MANAGEMENT                       active    Fa0/5\n';
  out += '20   DEVELOPMENT                      active    Fa0/6\n';
  return { output: out, prompt: this.getCiscoPrompt(device) };
}
```

### 3.2 Adding a New Command to Linux
Locate `executeLinuxCommand(device, cmdLine)`:
```javascript
// Example: Adding 'curl' diagnostic test
if (cmd.startsWith('curl ')) {
  const target = parts[1];
  return {
    output: `HTTP/1.1 200 OK\nDate: Mon, 23 Nov 2026 12:00:00 GMT\nServer: nginx/1.24.0\nContent-Length: 612\n\n<!DOCTYPE html><html><body><h1>InfraPath Lab Server</h1></body></html>`,
    prompt: `${device.name}:~$ `
  };
}
```

---

## 4. Authoring New Guided Missions

Missions are defined in `js/simulator-data.js` under the `MISSIONS` array.

### 4.1 Mission Object Schema
```javascript
{
  id: "m-21-bgp-peering",
  title: {
    en: "Mission 21: Autonomous System eBGP Peering",
    ar: "المهمة 21: ربط النظم المستقلة عبر eBGP"
  },
  category: "routing", // 'fundamentals' | 'routing' | 'security' | 'systems'
  difficulty: "Advanced", // 'Beginner' | 'Intermediate' | 'Advanced'
  xpReward: 350,
  coinReward: 70,
  briefing: {
    en: "Configure eBGP between AS 65001 and AS 65002 to exchange customer prefixes.",
    ar: "قم بإعداد eBGP بين النظامين المستقلين 65001 و 65002 لتبادل بادئات العملاء."
  },
  topology: {
    devices: [
      {
        id: "r1-isp",
        name: "ISP-Router",
        type: "router",
        os: "cisco_ios",
        x: 150,
        y: 200,
        interfaces: [
          { id: "Gig0/0", ip: "203.0.113.1", mask: "255.255.255.252", cidr: 30, status: "up" }
        ],
        routes: []
      },
      {
        id: "r2-cust",
        name: "Customer-Edge",
        type: "router",
        os: "cisco_ios",
        x: 450,
        y: 200,
        interfaces: [
          { id: "Gig0/0", ip: "203.0.113.2", mask: "255.255.255.252", cidr: 30, status: "down" }
        ],
        routes: []
      }
    ],
    links: [
      { id: "link-1", fromDevice: "r1-isp", fromPort: "Gig0/0", toDevice: "r2-cust", toPort: "Gig0/0", status: "up" }
    ]
  },
  objectives: [
    {
      id: "obj-1",
      title: { en: "Bring up Customer Gig0/0 interface", ar: "تفعيل منفذ Gig0/0 على موجه العميل" },
      test: "cust_interface_up"
    },
    {
      id: "obj-2",
      title: { en: "Verify IP reachability between ISP and Customer", ar: "التحقق من الاتصال بين المزود والعميل" },
      test: "ping_isp_cust"
    }
  ]
}
```

### 4.2 Implementing Mission Validation Predicates
In `js/simulator-engine.js`, add test handlers inside `ValidationEngine.evaluateObjective()`:
```javascript
case "cust_interface_up": {
  const cust = state.devices["r2-cust"];
  const iface = cust?.interfaces?.find(i => i.id === "Gig0/0");
  return iface && iface.status === "up";
}
case "ping_isp_cust": {
  const result = ConnectivityEngine.testPing(state, "r2-cust", "203.0.113.1");
  return result.success;
}
```

---

## 5. Adding SOC Scenarios and CTF Challenges

### 5.1 Authoring a SOC Scenario
Add to `SOC_SCENARIOS` in `js/simulator-data.js`:
```javascript
{
  id: "soc-06-ransomware-canary",
  title: { en: "Incident 06: File Encryption Canary Alert", ar: "الحادث 06: تنبيه مؤشر تشفير الملفات" },
  severity: "Critical",
  category: "Endpoint Security",
  affectedHost: "srv-files-01",
  attackerIp: "198.51.100.44",
  xpReward: 300,
  rawLogs: [
    "2026-11-23 12:45:01 WIN_AUDIT EventID 4663 Process: svchost_mimic.exe Action: Bulk Rename *.locked"
  ],
  recommendedAction: "isolate_host",
  resolved: false
}
```

### 5.2 Authoring a CTF Challenge
Add to `CTF_CHALLENGES` in `js/simulator-data.js`:
```javascript
{
  id: "ctf-06-wireshark-stream",
  title: { en: "CTF 06: Plaintext FTP Extraction", ar: "تحدي 06: استخراج بيانات FTP غير المشفرة" },
  category: "Network Forensics",
  difficulty: "Intermediate",
  xpReward: 200,
  flagHash: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", // SHA-256 of FLAG{p4ssw0rd_1n_th3_cl34r}
  hints: [
    { text: { en: "Look for port 21 control sessions.", ar: "ابحث عن جلسات التحكم على المنفذ 21." }, cost: 15 }
  ]
}
```

---

## 6. Testing & Quality Assurance

### 6.1 Running Simulator Unit Tests
```powershell
node tests/test_simulator_core.mjs
```
Verifies:
- Domain model instantiations and interface validation.
- Command parser execution for Cisco, Linux, and Windows syntax.
- Connectivity graph traversal and firewall policy evaluation.
- ProgressionEngine XP awards and idempotency protection.

### 6.2 Running Simulator Integration Tests
```powershell
node tests/test_simulator_integration.mjs
```
Verifies:
- Script tag loading and module dependency injection.
- Complete HTML rendering of all 13 views without exceptions.
- End-to-end mission configuration, command input, validation, and reward claiming.
- Free Lab topology node addition, interface cabling, and multi-hop ping traces.

### 6.3 Writing a New Integration Test
Add a new test case to `tests/test_simulator_integration.mjs`:
```javascript
test('Simulator: Custom Firewall Rule Insertion and Verification', () => {
  const fw = new VirtualDevice({ id: 'fw-test', type: 'firewall', os: 'fortios' });
  fw.firewallRules.push(new VirtualFirewallRule({
    seq: 10,
    srcSubnet: '10.0.0.0/24',
    dstSubnet: 'any',
    protocol: 'TCP',
    port: 443,
    action: 'ALLOW'
  }));
  
  const verdict = FirewallEvaluationEngine.evaluate(fw, {
    srcIp: '10.0.0.5',
    dstIp: '198.51.100.1',
    protocol: 'TCP',
    port: 443
  });
  
  assert.strictEqual(verdict.action, 'ALLOW');
  assert.strictEqual(verdict.ruleId, fw.firewallRules[0].id);
});
```

---

## 7. Security and Coding Rules for Contributors

1. **No `eval()` or Dynamic Code Generation:** Never execute user input using `eval()`, `new Function()`, or dynamic script insertion.
2. **HTML Sanitization:** Always wrap user-provided or state-derived strings in `esc()` (from `js/i18n.js`) before injecting into innerHTML or template literals.
3. **Pure ECMAScript Standards:** Do not import external npm packages. Do not introduce Webpack, Vite, Babel, or TypeScript compilers. Keep all code executable directly via browser `<script>` tags.
4. **CSS Logical Properties:** Use `margin-inline`, `padding-inline`, and `inset-inline` to ensure flawless English (LTR) and Arabic (RTL) symmetry.
