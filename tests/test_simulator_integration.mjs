/**
 * InfraPath Pro 2.0 — Network & Cyber Security Simulator
 * Comprehensive Automated Integration Test Suite
 */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

function loadSimulatorEnvironment() {
  const ctx = vm.createContext({
    console,
    setTimeout,
    clearTimeout,
    Date,
    Math,
    JSON,
    Boolean,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    RegExp,
    URL: {
      createObjectURL: () => "blob:fake-url",
      revokeObjectURL: () => {}
    },
    Blob: class FakeBlob {
      constructor(content, options) {
        this.content = content;
        this.options = options;
      }
    },
    location: { hash: "#simulator" },
    document: {
      documentElement: {
        setAttribute: () => {},
        getAttribute: () => "en"
      },
      querySelectorAll: () => [],
      getElementById: () => null,
      createElement: (tag) => ({
        tagName: tag,
        setAttribute: () => {},
        classList: { add: () => {}, remove: () => {}, toggle: () => {} },
        appendChild: () => {},
        removeChild: () => {},
        style: {}
      }),
      body: {
        appendChild: () => {},
        removeChild: () => {}
      }
    },
    window: {},
    globalThis: {}
  });

  ctx.window = ctx;
  ctx.globalThis = ctx;

  const scriptFiles = [
    "js/data.js",
    "js/i18n.js",
    "js/domain.js",
    "js/store.js",
    "js/simulator-models.js",
    "js/simulator-data.js",
    "js/simulator-engine.js",
    "js/simulator-views.js"
  ];

  for (const rel of scriptFiles) {
    const code = fs.readFileSync(path.join(ROOT, rel), "utf8");
    vm.runInContext(code, ctx, { filename: rel });
  }

  return ctx;
}

test("Simulator Module Loading & Dependency Injection", () => {
  const ctx = loadSimulatorEnvironment();
  assert.ok(ctx.InfraApp.Simulator, "InfraApp.Simulator namespace must be defined");
  assert.ok(ctx.InfraApp.Simulator.VirtualDevice, "VirtualDevice model must be exported");
  assert.ok(ctx.InfraApp.Simulator.SimulationState, "SimulationState model must be exported");
  assert.ok(ctx.InfraApp.Simulator.CommandInterpreter, "CommandInterpreter must be exported");
  assert.ok(ctx.InfraApp.Simulator.ConnectivityEngine, "ConnectivityEngine must be exported");
  assert.ok(ctx.InfraApp.Simulator.FirewallEvaluationEngine, "FirewallEvaluationEngine must be exported");
  assert.ok(ctx.InfraApp.Simulator.ValidationEngine, "ValidationEngine must be exported");
  assert.ok(ctx.InfraApp.Simulator.ProgressionEngine, "ProgressionEngine must be exported");
  assert.ok(ctx.InfraApp.Simulator.createViews, "createViews function must be exported");
});

test("Simulator Views: All 13 Views render valid HTML without error", () => {
  const ctx = loadSimulatorEnvironment();
  const state = ctx.InfraApp.store.createInitialState();
  let currentLang = "en";

  const simViews = ctx.InfraApp.Simulator.createViews({
    getState: () => state,
    lang: () => currentLang,
    t: (k, v) => ctx.InfraApp.i18n.translate(currentLang, k, v),
    save: () => true,
    toast: () => {},
    renderCurrent: () => {}
  });

  const routes = [
    "simulator",
    "simulator-dashboard",
    "simulator-profile",
    "simulator-career",
    "simulator-missions",
    "simulator-freelab",
    "simulator-network-lab",
    "simulator-firewall-lab",
    "simulator-server-lab",
    "simulator-soc",
    "simulator-cyber-lab",
    "simulator-ctf",
    "simulator-achievements",
    "simulator-history"
  ];

  for (const route of routes) {
    assert.equal(typeof simViews[route], "function", `View for route ${route} must be a function`);
    const html = simViews[route]();
    assert.ok(typeof html === "string" && html.length > 50, `View for route ${route} must render non-empty HTML string`);
    assert.ok(html.includes("sim-view-container") || html.includes("sim-subnav-wrap"), `View ${route} must contain root container class`);
  }

  // Test Arabic RTL Rendering across all 13 views
  currentLang = "ar";
  for (const route of routes) {
    const htmlAr = simViews[route]();
    assert.ok(typeof htmlAr === "string" && htmlAr.length > 50, `View ${route} in Arabic must render non-empty string`);
  }
});

test("Virtual Terminal: Command Execution across OS platforms", () => {
  const ctx = loadSimulatorEnvironment();
  const { VirtualDevice, VirtualInterface, SimulationState } = ctx.InfraApp.Simulator;
  const { CommandInterpreter } = ctx.InfraApp.Simulator;

  const simState = new SimulationState();

  // Test Cisco IOS commands
  const router = new VirtualDevice({ id: "r1", hostname: "Core-R1", type: "router" });
  simState.addDevice(router);

  CommandInterpreter.execute("enable", router, simState);
  assert.equal(router.cliMode, "enable");

  const out1 = CommandInterpreter.execute("configure terminal", router, simState);
  assert.equal(router.cliMode, "config");
  assert.ok(out1.includes("Enter configuration commands"));

  const out2 = CommandInterpreter.execute("interface Gi0/0", router, simState);
  assert.equal(router.cliMode, "config-if");
  assert.equal(router.currentInterface, "Gi0/0");

  const out3 = CommandInterpreter.execute("ip address 10.0.0.1 255.255.255.0", router, simState);
  assert.ok(out3.includes("10.0.0.1 255.255.255.0"));

  const iface = router.getInterface("Gi0/0");
  assert.ok(iface);
  assert.equal(iface.ip, "10.0.0.1");
  assert.equal(iface.mask, "255.255.255.0");

  const out4 = CommandInterpreter.execute("no shutdown", router, simState);
  assert.equal(iface.status.toUpperCase(), "UP");

  CommandInterpreter.execute("exit", router, simState);
  CommandInterpreter.execute("exit", router, simState);
  assert.equal(router.cliMode, "enable");

  const outShow = CommandInterpreter.execute("show ip interface brief", router, simState);
  assert.ok(outShow.includes("Gi0/0"));
  assert.ok(outShow.includes("10.0.0.1"));
  assert.ok(outShow.toLowerCase().includes("up"));

  // Test Windows CLI commands
  const win = new VirtualDevice({ id: "pc1", hostname: "PC-01", type: "workstation_win" });
  win.addInterface(new VirtualInterface({ name: "Ethernet0", ip: "10.0.0.50", mask: "255.255.255.0", gateway: "10.0.0.1" }));
  simState.addDevice(win);

  const outIpconfig = CommandInterpreter.execute("ipconfig /all", win, simState);
  assert.ok(outIpconfig.includes("Windows IP Configuration"));
  assert.ok(outIpconfig.includes("10.0.0.50"));

  // Test Linux CLI commands
  const srv = new VirtualDevice({ id: "srv1", hostname: "app-srv", type: "server_linux" });
  srv.addInterface(new VirtualInterface({ name: "eth0", ip: "10.0.0.100", mask: "255.255.255.0" }));
  simState.addDevice(srv);

  const outIfconfig = CommandInterpreter.execute("ifconfig", srv, simState);
  assert.ok(outIfconfig.includes("eth0"));
  assert.ok(outIfconfig.includes("10.0.0.100"));
});

test("Firewall Engine: Policy Ordering, CIDR Matching & Implicit Deny", () => {
  const ctx = loadSimulatorEnvironment();
  const { VirtualDevice, VirtualFirewallRule } = ctx.InfraApp.Simulator;
  const { FirewallEvaluationEngine } = ctx.InfraApp.Simulator;

  const fw = new VirtualDevice({ id: "fw1", hostname: "Edge-FW", type: "firewall" });

  // Rule 1: ALLOW outbound HTTP/HTTPS from branch 192.168.10.0/24 to any
  fw.addFirewallRule(new VirtualFirewallRule({
    id: "r1",
    name: "Web-Outbound",
    action: "ALLOW",
    src: "192.168.10.0/24",
    dst: "0.0.0.0/0",
    protocol: "TCP",
    port: "80,443"
  }));

  // Rule 2: DROP SSH from any to 10.0.0.5
  fw.addFirewallRule(new VirtualFirewallRule({
    id: "r2",
    name: "Block-SSH",
    action: "DROP",
    src: "0.0.0.0/0",
    dst: "10.0.0.5/32",
    protocol: "TCP",
    port: "22"
  }));

  // Test Allowed HTTP packet
  const res1 = FirewallEvaluationEngine.evaluate(fw, "192.168.10.25", "142.250.190.46", "TCP", 443);
  assert.equal(res1.action, "ALLOW");
  assert.equal(res1.matchedRule.id, "r1");

  // Test Blocked SSH packet
  const res2 = FirewallEvaluationEngine.evaluate(fw, "192.168.10.25", "10.0.0.5", "TCP", 22);
  assert.equal(res2.action, "DROP");
  assert.equal(res2.matchedRule.id, "r2");

  // Test Implicit Deny (unmatched traffic)
  const res3 = FirewallEvaluationEngine.evaluate(fw, "172.16.0.5", "8.8.8.8", "UDP", 53);
  assert.equal(res3.action, "DENY");
  assert.equal(res3.matchedRule, null);
  assert.ok(res3.reason.toLowerCase().includes("implicit deny"));
});

test("Guided Mission Lifecycle: Configuration, Validation & Idempotent Rewards", () => {
  const ctx = loadSimulatorEnvironment();
  const { MISSIONS } = ctx.InfraApp.Simulator;
  const { SimulationState, PlayerProfile } = ctx.InfraApp.Simulator;
  const { CommandInterpreter, ValidationEngine, ProgressionEngine } = ctx.InfraApp.Simulator;

  const mission = MISSIONS[0]; // "Mission 01: Host IP & Subnet Mask Mismatch"
  assert.ok(mission);

  // Initialize simulation state from mission's initial topology
  const simState = SimulationState.fromJSON(mission.initialTopology);
  const pc2 = simState.getDevice("pc-2");
  assert.ok(pc2);

  // Initial validation: t1 (ipconfig executed) is false, t2 is false (mask is 255.255.255.192)
  const initialValidation = ValidationEngine.validateMission(mission, simState);
  assert.equal(initialValidation["t1"], false);
  assert.equal(initialValidation["t2"], false);

  // Perform required actions: run ipconfig and fix mask on pc-2
  CommandInterpreter.execute("ipconfig", pc2, simState);
  const pc2Iface = pc2.interfaces[0];
  if (pc2Iface) pc2Iface.mask = "255.255.255.0";

  // Post-config validation should now succeed for t1 and t2
  const postValidation = ValidationEngine.validateMission(mission, simState);
  assert.equal(postValidation["t1"], true);
  assert.equal(postValidation["t2"], true);

  // Progression & Reward claiming
  const appState = ctx.InfraApp.store.createInitialState();
  const profile = new PlayerProfile(appState.simulator.profile);
  const startXp = profile.totalXp;
  const startCoins = profile.coins;

  const claimRes1 = ProgressionEngine.completeMission(profile, mission, simState, appState);
  assert.equal(claimRes1.success, true);
  assert.equal(claimRes1.alreadyCompleted, false);
  assert.ok(profile.totalXp >= startXp + mission.xpReward);
  assert.ok(profile.coins >= startCoins + mission.coinReward);

  const xpAfterClaim = profile.totalXp;
  const coinsAfterClaim = profile.coins;

  // Verify Idempotency: Duplicate claim attempt MUST NOT award duplicate XP or coins
  const claimRes2 = ProgressionEngine.completeMission(profile, mission, simState, appState);
  assert.equal(claimRes2.alreadyCompleted, true);
  assert.equal(claimRes2.xpAwarded, 0);
  assert.equal(claimRes2.coinsAwarded, 0);
  assert.equal(profile.totalXp, xpAfterClaim);
  assert.equal(profile.coins, coinsAfterClaim);
});

test("Free Lab: Custom Topology Creation, Cabling & Multi-Hop Ping Trace", () => {
  const ctx = loadSimulatorEnvironment();
  const { VirtualDevice, VirtualInterface, VirtualLink, SimulationState } = ctx.InfraApp.Simulator;
  const { ConnectivityEngine } = ctx.InfraApp.Simulator;

  const lab = new SimulationState();

  // Create PC1
  const pc1 = new VirtualDevice({ id: "pc1", hostname: "Client-01", type: "workstation_win" });
  pc1.addInterface(new VirtualInterface({ name: "eth0", ip: "192.168.1.10", mask: "255.255.255.0", gateway: "192.168.1.1" }));

  // Create Router 1
  const r1 = new VirtualDevice({ id: "r1", hostname: "Branch-R1", type: "router" });
  r1.addInterface(new VirtualInterface({ name: "Gi0/0", ip: "192.168.1.1", mask: "255.255.255.0" }));
  r1.addInterface(new VirtualInterface({ name: "Gi0/1", ip: "10.0.0.1", mask: "255.255.255.252" }));

  // Create Router 2
  const r2 = new VirtualDevice({ id: "r2", hostname: "HQ-R2", type: "router" });
  r2.addInterface(new VirtualInterface({ name: "Gi0/0", ip: "10.0.0.2", mask: "255.255.255.252" }));
  r2.addInterface(new VirtualInterface({ name: "Gi0/1", ip: "172.16.1.1", mask: "255.255.255.0" }));

  // Create Server
  const srv = new VirtualDevice({ id: "srv1", hostname: "Corp-Server", type: "server_linux" });
  srv.addInterface(new VirtualInterface({ name: "eth0", ip: "172.16.1.100", mask: "255.255.255.0", gateway: "172.16.1.1" }));

  // Connect links
  lab.addDevice(pc1);
  lab.addDevice(r1);
  lab.addDevice(r2);
  lab.addDevice(srv);

  lab.addLink(new VirtualLink({ source: "pc1", target: "r1", status: "UP" }));
  lab.addLink(new VirtualLink({ source: "r1", target: "r2", status: "UP" }));
  lab.addLink(new VirtualLink({ source: "r2", target: "srv1", status: "UP" }));

  // Ping default gateway from PC1
  const pingGw = ConnectivityEngine.ping(pc1, "192.168.1.1", lab);
  assert.equal(pingGw.success, true);
  assert.equal(pingGw.packetLoss, 0);

  // Ping unreachable remote IP (before routes exist)
  const pingFail = ConnectivityEngine.ping(pc1, "8.8.8.8", lab);
  assert.equal(pingFail.success, false);
});
