import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

// Load simulator models, data, and engine into a sandbox
const sandbox = {
  console,
  setTimeout,
  clearTimeout,
  Math,
  Date,
  JSON,
  Set,
  Map,
  Array,
  Object,
  Number,
  String,
  Boolean,
  RegExp,
  InfraApp: {}
};
vm.createContext(sandbox);

function runFile(relPath) {
  const code = fs.readFileSync(path.resolve(process.cwd(), relPath), "utf-8");
  vm.runInContext(code, sandbox);
}

runFile("js/simulator-models.js");
runFile("js/simulator-data.js");
runFile("js/simulator-engine.js");

const Sim = sandbox.InfraApp.Simulator;

test("Simulator Models: VirtualDevice, Interface, Route & SimulationState", () => {
  const dev = new Sim.VirtualDevice({
    name: "R1-Core",
    type: "router",
    gateway: "10.0.0.1",
    interfaces: [
      { name: "Gi0/0", ip: "10.0.0.1", mask: "255.255.255.0", vlan: 1 }
    ]
  });

  assert.equal(dev.name, "R1-Core");
  assert.equal(dev.getPrimaryIp(), "10.0.0.1");
  assert.equal(dev.interfaces.length, 1);

  const clone = dev.clone();
  assert.equal(clone.name, "R1-Core");
  assert.notEqual(clone, dev);

  const simState = new Sim.SimulationState();
  const added = simState.addDevice(dev);
  assert.ok(simState.devices[added.id]);
  assert.equal(simState.activeDeviceId, added.id);
});

test("Simulator Data: 20 Guided Missions & 16 Achievements Catalog Integrity", () => {
  assert.ok(Array.isArray(Sim.MISSIONS));
  assert.equal(Sim.MISSIONS.length, 20, "Must contain exactly 20 guided missions");

  const missionIds = new Set();
  Sim.MISSIONS.forEach((m, idx) => {
    assert.ok(m.id, `Mission #${idx} must have an id`);
    assert.ok(!missionIds.has(m.id), `Duplicate mission id: ${m.id}`);
    missionIds.add(m.id);

    assert.ok(m.titleEn && m.titleAr, `Mission ${m.id} must have bilingual titles`);
    assert.ok(m.briefingEn && m.briefingAr, `Mission ${m.id} must have bilingual briefings`);
    assert.ok(m.xpReward > 0, `Mission ${m.id} must offer XP reward`);
    assert.ok(Array.isArray(m.tasks) && m.tasks.length > 0, `Mission ${m.id} must have tasks`);
    assert.ok(m.initialTopology && Array.isArray(m.initialTopology.devices), `Mission ${m.id} must have initial topology`);
  });

  assert.ok(Array.isArray(Sim.ACHIEVEMENTS));
  assert.ok(Sim.ACHIEVEMENTS.length >= 16, "Must contain at least 16 achievements");
  const achIds = new Set();
  Sim.ACHIEVEMENTS.forEach(a => {
    assert.ok(!achIds.has(a.id), `Duplicate achievement id: ${a.id}`);
    achIds.add(a.id);
    assert.ok(a.titleEn && a.titleAr, `Achievement ${a.id} must have bilingual titles`);
  });

  assert.equal(Sim.SOC_SCENARIOS.length, 5, "Must have 5 synthetic SOC scenarios");
  assert.equal(Sim.CTF_CHALLENGES.length, 5, "Must have 5 educational CTF challenges");
});

test("CommandInterpreter: Windows, Linux, and Cisco CLI commands execution", () => {
  const simState = new Sim.SimulationState();
  const pc = simState.addDevice(new Sim.VirtualDevice({
    name: "PC-A",
    type: "workstation_win",
    interfaces: [{ name: "eth0", ip: "192.168.1.50", mask: "255.255.255.0" }],
    gateway: "192.168.1.1",
    dns: "1.1.1.1"
  }));

  const interpreter = new Sim.CommandInterpreter(simState);
  interpreter.setDevice(pc.id);

  assert.equal(interpreter.getPrompt(), "C:\\Users\\Learner>");

  const ipconfigRes = interpreter.execute("ipconfig");
  assert.ok(ipconfigRes.output.includes("192.168.1.50"));
  assert.ok(ipconfigRes.output.includes("255.255.255.0"));

  const pingSelf = interpreter.execute("ping 192.168.1.50");
  assert.ok(pingSelf.output.includes("Reply from 192.168.1.50"));

  const pingUnreachable = interpreter.execute("ping 10.99.99.99");
  assert.ok(pingUnreachable.output.includes("unreachable") || pingUnreachable.output.includes("timed out"));

  // Switch to Cisco router device
  const router = simState.addDevice(new Sim.VirtualDevice({
    name: "R1",
    type: "router",
    interfaces: [{ name: "Gi0/0", ip: "192.168.1.1", mask: "255.255.255.0" }]
  }));
  interpreter.setDevice(router.id);

  assert.equal(interpreter.getPrompt(), "R1> ");
  interpreter.execute("enable");
  assert.equal(interpreter.getPrompt(), "R1# ");

  const showIp = interpreter.execute("show ip interface brief");
  assert.ok(showIp.output.includes("Gi0/0"));
  assert.ok(showIp.output.includes("192.168.1.1"));

  interpreter.execute("configure terminal");
  assert.equal(interpreter.getPrompt(), "R1(config)# ");

  interpreter.execute("interface Gi0/1");
  assert.equal(interpreter.getPrompt(), "R1(config-if)# ");

  interpreter.execute("ip address 10.0.0.1 255.255.255.0");
  assert.equal(router.getInterface("Gi0/1").ip, "10.0.0.1");
});

test("ConnectivityEngine & FirewallEvaluationEngine", () => {
  const simState = new Sim.SimulationState();
  const pc1 = simState.addDevice(new Sim.VirtualDevice({
    name: "PC1",
    type: "workstation_win",
    interfaces: [{ name: "eth0", ip: "192.168.1.10", mask: "255.255.255.0" }]
  }));
  const pc2 = simState.addDevice(new Sim.VirtualDevice({
    name: "PC2",
    type: "workstation_win",
    interfaces: [{ name: "eth0", ip: "192.168.1.20", mask: "255.255.255.0" }]
  }));

  // Connected via direct link
  simState.addLink(pc1.id, pc2.id, { status: "up" });

  const pingSuccess = Sim.ConnectivityEngine.testPing(simState, pc1.id, "192.168.1.20");
  assert.ok(pingSuccess.success, "Directly connected PCs must ping successfully");
  assert.ok(pingSuccess.rttMs > 0);

  // Add firewall in between with deny policy
  const fw = new Sim.VirtualDevice({
    name: "FW-1",
    type: "firewall",
    interfaces: [
      { name: "port1", ip: "192.168.1.1", mask: "255.255.255.0" },
      { name: "port2", ip: "10.0.0.1", mask: "255.255.255.0" }
    ],
    firewallRules: [
      { id: "r1", name: "BLOCK_ALL", action: "deny", protocol: "any", srcIp: "0.0.0.0/0", dstIp: "0.0.0.0/0" }
    ]
  });

  const fwEval = Sim.FirewallEvaluationEngine.evaluatePacket(fw, {
    protocol: "icmp",
    srcIp: "192.168.1.10",
    dstIp: "10.0.0.50",
    dstPort: null
  });
  assert.equal(fwEval.allowed, false);
  assert.equal(fwEval.action, "deny");
});

test("ValidationEngine & ProgressionEngine (Idempotent Rewards)", () => {
  const mission = Sim.MISSIONS[0]; // m-01-ip-repair
  const simState = new Sim.SimulationState({
    missionId: mission.id,
    devices: {
      "pc-1": new Sim.VirtualDevice({ id: "pc-1", name: "PC-1", type: "workstation_win", interfaces: [{ ip: "192.168.10.10", mask: "255.255.255.0" }] }),
      "pc-2": new Sim.VirtualDevice({ id: "pc-2", name: "PC-2", type: "workstation_win", interfaces: [{ ip: "192.168.10.200", mask: "255.255.255.0" }] })
    }
  });

  // Execute ipconfig
  simState.commandHistory.push({ command: "ipconfig", timestamp: new Date().toISOString() });

  const evalRes = Sim.ValidationEngine.evaluateMission(simState, mission);
  assert.ok(evalRes.tasks.find(t => t.id === "t1").passed);
  assert.ok(evalRes.tasks.find(t => t.id === "t2").passed);

  // Link devices and check ping
  simState.addLink("pc-1", "pc-2", { status: "up" });
  assert.ok(Sim.ValidationEngine.evaluateMission(simState, mission).completed);

  // Test Progression Engine
  const state = {
    simulator: {
      profile: {
        totalXp: 0,
        availableCoins: 0,
        completedMissions: [],
        achievements: [],
        streak: 0
      },
      rewardHistory: []
    }
  };

  const rewardRes1 = Sim.ProgressionEngine.completeMission(state, mission.id);
  assert.ok(rewardRes1.success);
  assert.equal(rewardRes1.alreadyCompleted, false);
  assert.ok(rewardRes1.xpAwarded > 0);
  assert.ok(state.simulator.profile.totalXp >= mission.xpReward);
  assert.equal(state.simulator.rewardHistory.length, 1);

  // Attempt duplicate reward claiming
  const rewardRes2 = Sim.ProgressionEngine.completeMission(state, mission.id);
  assert.ok(rewardRes2.success);
  assert.equal(rewardRes2.alreadyCompleted, true, "Must detect already completed mission");
  assert.equal(rewardRes2.xpAwarded, 0, "No duplicate XP may ever be awarded");
  assert.equal(state.simulator.rewardHistory.length, 1, "Reward history must remain 1");
});

test("Dynamic State Evaluation: All terminal outputs computed strictly from SimulationState with zero hardcoded values", () => {
  const simState = new Sim.SimulationState();

  // 1. Dynamic Switch VLAN & MAC table evaluation
  const sw = simState.addDevice(new Sim.VirtualDevice({
    id: "sw-custom",
    name: "SW-Custom",
    type: "switch",
    vlans: [
      { id: 1, name: "default" },
      { id: 100, name: "HR-VLAN" },
      { id: 200, name: "DevOps-VLAN" }
    ],
    interfaces: [
      { name: "Gi0/1", vlan: 1, mode: "access" },
      { name: "Gi0/2", vlan: 100, mode: "access" },
      { name: "Gi0/3", vlan: 200, mode: "access" },
      { name: "Gi0/4", vlan: 1, mode: "trunk" }
    ]
  }));

  const interp = new Sim.CommandInterpreter(simState);
  interp.setDevice(sw.id);
  interp.execute("enable");

  const vlanOut1 = interp.execute("show vlan brief");
  assert.ok(vlanOut1.output.includes("100  HR-VLAN"));
  assert.ok(vlanOut1.output.includes("200  DevOps-VLAN"));
  assert.ok(vlanOut1.output.includes("Gi0/2"));
  assert.ok(vlanOut1.output.includes("Gi0/3"));
  // Trunk port Gi0/4 must NOT appear in show vlan brief access ports
  assert.ok(!vlanOut1.output.includes("Gi0/4"));
  // Must NOT contain unassigned hardcoded names
  assert.ok(!vlanOut1.output.includes("Finance"));

  // Change VLAN dynamically via CLI
  interp.execute("configure terminal");
  interp.execute("interface Gi0/2");
  interp.execute("switchport access vlan 200");
  interp.execute("exit");
  interp.execute("exit");

  const vlanOut2 = interp.execute("show vlan brief");
  // Now Gi0/2 must be listed under VLAN 200
  assert.ok(vlanOut2.output.includes("Gi0/2"));

  // 2. Dynamic MAC address table from topology links
  const pcCustom = simState.addDevice(new Sim.VirtualDevice({
    id: "pc-cust",
    name: "PC-Cust",
    type: "workstation_win",
    interfaces: [{ name: "eth0", mac: "aa:bb:cc:11:22:33", ip: "10.50.0.5", mask: "255.255.255.0" }]
  }));
  simState.addLink({ source: "sw-custom", sourceInterface: "Gi0/2", target: "pc-cust", targetInterface: "eth0", status: "up" });

  const macOut = interp.execute("show mac address-table");
  assert.ok(macOut.output.includes("aabb.cc11.2233"));
  assert.ok(macOut.output.includes("Gi0/2"));

  // 3. Dynamic Windows ARP & NSLOOKUP
  const winPc = simState.addDevice(new Sim.VirtualDevice({
    id: "win-test",
    name: "Win-Test",
    type: "workstation_win",
    gateway: "10.50.0.1",
    dns: "10.50.0.254",
    interfaces: [{ name: "Ethernet0", ip: "10.50.0.15", mask: "255.255.255.0", mac: "52:54:00:99:88:77" }]
  }));
  const gwRouter = simState.addDevice(new Sim.VirtualDevice({
    id: "gw-test",
    name: "GW-Router",
    type: "router",
    interfaces: [{ name: "Gi0/0", ip: "10.50.0.1", mask: "255.255.255.0", mac: "52:54:00:01:01:01" }]
  }));
  const dnsServer = simState.addDevice(new Sim.VirtualDevice({
    id: "dns-test",
    name: "DC01",
    hostname: "dc01",
    type: "server_linux",
    services: ["dns"],
    interfaces: [{ name: "eth0", ip: "10.50.0.254", mask: "255.255.255.0", mac: "52:54:00:02:02:02" }]
  }));
  const appServer = simState.addDevice(new Sim.VirtualDevice({
    id: "app-test",
    name: "InternalApp",
    hostname: "internal-app",
    type: "server_linux",
    interfaces: [{ name: "eth0", ip: "10.50.0.77", mask: "255.255.255.0", mac: "52:54:00:03:03:03" }]
  }));

  // Link winPc directly to gw and dns so testPing succeeds
  simState.addLink("win-test", "dns-test", { status: "up" });
  simState.addLink("win-test", "gw-test", { status: "up" });

  interp.setDevice(winPc.id);
  const arpOut = interp.execute("arp -a");
  assert.ok(arpOut.output.includes("10.50.0.1"));
  assert.ok(arpOut.output.includes("52-54-00-01-01-01"));
  assert.ok(!arpOut.output.includes("192.168.1.1"));

  const nslookupOut = interp.execute("nslookup internal-app");
  assert.ok(nslookupOut.output.includes("10.50.0.77"));
  assert.ok(!nslookupOut.output.includes("10.10.10.80"));

  // 4. Dynamic Linux IP Route & Broadcast calculation
  const linuxDev = simState.addDevice(new Sim.VirtualDevice({
    id: "linux-test",
    name: "Linux-Srv",
    hostname: "linux-srv",
    type: "server_linux",
    gateway: "172.16.0.1",
    interfaces: [{ name: "ens192", ip: "172.16.5.10", mask: "255.255.240.0", mac: "52:54:00:44:55:66" }] // /20 subnet
  }));
  interp.setDevice(linuxDev.id);

  const ipRouteOut = interp.execute("ip route");
  assert.ok(ipRouteOut.output.includes("default via 172.16.0.1 dev ens192"));
  assert.ok(ipRouteOut.output.includes("172.16.0.0/20 dev ens192"));
  assert.ok(!ipRouteOut.output.includes("192.168.1.0/24 dev eth0"));

  const ifconfigOut = interp.execute("ifconfig");
  // 172.16.5.10 / 255.255.240.0 broadcast is 172.16.15.255
  assert.ok(ifconfigOut.output.includes("broadcast 172.16.15.255"));
  assert.ok(!ifconfigOut.output.includes("broadcast 192.168.1.255"));
});
