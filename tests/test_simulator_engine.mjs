/**
 * InfraPath Pro — Simulator Engine & Workstation Configuration Unit Tests
 */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(import.meta.dirname, "..");

function loadFrontendContext() {
  const sandbox = {
    console,
    Date,
    Math,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    JSON,
    RegExp,
    Boolean,
    Error
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);

  for (const rel of [
    "js/data.js",
    "js/i18n.js",
    "js/domain.js",
    "js/simulator-data.js",
    "js/simulator-models.js",
    "js/simulator-engine.js"
  ]) {
    const filePath = path.join(ROOT, rel);
    if (fs.existsSync(filePath)) {
      const code = fs.readFileSync(filePath, "utf8");
      vm.runInContext(code, ctx, { filename: rel });
    }
  }
  return ctx;
}

test("Simulator Engine - Windows Workstation IP Configuration Commands", () => {
  const ctx = loadFrontendContext();
  const Sim = ctx.InfraApp.Simulator;

  const dev = new Sim.VirtualDevice({
    id: "pc-test",
    name: "PC-Test",
    type: Sim.DEVICE_TYPES.WORKSTATION_WIN,
    ip: "192.168.10.200",
    mask: "255.255.255.192",
    gateway: "192.168.10.1",
    interfaces: [{ name: "Ethernet", ip: "192.168.10.200", mask: "255.255.255.192", status: "up" }]
  });

  const simState = new Sim.SimulationState({
    devices: { "pc-test": dev }
  });

  const cli = new Sim.CommandInterpreter(simState, "pc-test");

  // 1. ipconfig /set
  const res1 = cli.execute("ipconfig /set 192.168.10.200 255.255.255.0 192.168.10.1");
  assert.ok(res1.output.includes("Successfully configured"));
  assert.equal(dev.interfaces[0].mask, "255.255.255.0");
  assert.equal(dev.mask, "255.255.255.0");

  // 2. netsh interface ipv4 set address
  const res2 = cli.execute("netsh interface ipv4 set address name=\"Ethernet\" static 192.168.10.210 255.255.255.0 192.168.10.254");
  assert.ok(res2.output.includes("Ok"));
  assert.equal(dev.interfaces[0].ip, "192.168.10.210");
  assert.equal(dev.gateway, "192.168.10.254");

  // 3. netsh interface ipv4 set dns
  const res3 = cli.execute("netsh interface ipv4 set dns name=\"Ethernet\" static 192.168.1.53");
  assert.ok(res3.output.includes("Ok"));
  assert.equal(dev.dns, "192.168.1.53");

  // 4. ipconfig /mask
  const res4 = cli.execute("ipconfig /mask 255.255.255.128");
  assert.ok(res4.output.includes("Subnet Mask updated"));
  assert.equal(dev.interfaces[0].mask, "255.255.255.128");

  // 5. gateway command
  const res5 = cli.execute("gateway 192.168.10.1");
  assert.ok(res5.output.includes("Default gateway set"));
  assert.equal(dev.gateway, "192.168.10.1");
});

test("Simulator Engine - Linux Workstation IP Configuration Commands", () => {
  const ctx = loadFrontendContext();
  const Sim = ctx.InfraApp.Simulator;

  const dev = new Sim.VirtualDevice({
    id: "linux-test",
    name: "Linux-Test",
    type: Sim.DEVICE_TYPES.WORKSTATION_LINUX,
    ip: "10.0.0.50",
    mask: "255.255.255.0",
    gateway: "10.0.0.1",
    interfaces: [{ name: "eth0", ip: "10.0.0.50", mask: "255.255.255.0", status: "up" }]
  });

  const simState = new Sim.SimulationState({
    devices: { "linux-test": dev }
  });

  const cli = new Sim.CommandInterpreter(simState, "linux-test");

  // 1. ifconfig eth0 <ip> netmask <mask>
  cli.execute("ifconfig eth0 10.0.0.60 netmask 255.255.0.0");
  assert.equal(dev.interfaces[0].ip, "10.0.0.60");
  assert.equal(dev.interfaces[0].mask, "255.255.0.0");

  // 2. ip addr add
  cli.execute("ip addr add 10.0.0.70/24 dev eth0");
  assert.equal(dev.interfaces[0].ip, "10.0.0.70");
  assert.equal(dev.interfaces[0].mask, "255.255.255.0");

  // 3. ip route add default via
  cli.execute("ip route add default via 10.0.0.254");
  assert.equal(dev.gateway, "10.0.0.254");
});

test("Simulator Engine - Mission 01 Subnet Mismatch & Gateway Reachability Verification", () => {
  const ctx = loadFrontendContext();
  const Sim = ctx.InfraApp.Simulator;

  // Setup Mission 01 Topology directly from catalog data (tests that top-level ip/mask are parsed)
  const m01 = (Sim.MISSIONS || []).find(m => m.id === "m-01-ip-repair");
  assert.ok(m01, "Mission 01 must exist in catalog");

  const simState = Sim.SimulationState.fromJSON(m01.initialTopology);
  const pc1 = simState.devices["pc-1"];
  const pc2 = simState.devices["pc-2"];

  assert.equal(pc1.interfaces[0].ip, "192.168.10.10", "PC-1 interface IP must be initialized from top-level ip");
  assert.equal(pc1.interfaces[0].mask, "255.255.255.0", "PC-1 interface mask must be initialized from top-level mask");
  assert.equal(pc2.interfaces[0].ip, "192.168.10.200", "PC-2 interface IP must be initialized from top-level ip");
  assert.equal(pc2.interfaces[0].mask, "255.255.255.192", "PC-2 interface mask must be initialized with /26 mismatch");

  // Step 1: PC-2 attempts to ping PC-1 with /26 mismatch
  const pingFail = Sim.ConnectivityEngine.testPing(simState, "pc-2", "192.168.10.10");
  assert.equal(pingFail.success, false, "Ping should fail when subnet mask treats host as remote and gateway is missing/unreachable");

  // Step 2: Fix PC-2's subnet mask to /24
  const cli = new Sim.CommandInterpreter(simState, "pc-2");
  cli.execute("ipconfig /set 192.168.10.200 255.255.255.0 192.168.10.1");
  assert.equal(pc2.interfaces[0].mask, "255.255.255.0");

  // Step 3: PC-2 pings PC-1 again
  const pingSuccess = Sim.ConnectivityEngine.testPing(simState, "pc-2", "192.168.10.10");
  assert.equal(pingSuccess.success, true, "Ping must succeed once both hosts are on same /24 subnet");

  // Step 4: Validate Mission 01 tasks using ValidationEngine
  const task1 = { id: "t1", checkType: "command_executed", expectedCommand: "ipconfig" };
  const task2 = { id: "t2", checkType: "device_property", targetDevice: "pc-2", property: "mask", expectedValue: "255.255.255.0" };
  const task3 = { id: "t3", checkType: "ping_success", sourceDevice: "pc-2", targetIp: "192.168.10.10" };

  assert.equal(Sim.ValidationEngine.validateTask(simState, task1), true);
  assert.equal(Sim.ValidationEngine.validateTask(simState, task2), true);
  assert.equal(Sim.ValidationEngine.validateTask(simState, task3), true);
});

test("Domain Engine - Overall Progress Rounding Awards 1% on First Milestone", () => {
  const ctx = loadFrontendContext();
  const domain = ctx.InfraApp.domain;

  const dummyRoadmap = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    objectives: Array.from({ length: 10 }, (_, j) => `Objective ${j + 1}`),
    practical: [],
    assessment: []
  }));

  // Zero progress state
  const stateZero = {
    roadmapChecks: {},
    projects: [],
    tasks: [],
    certifications: []
  };
  assert.equal(domain.overallProgress(stateZero, dummyRoadmap), 0);

  // Exactly one milestone completed in Month 1 (key is "o0")
  // 1/10 = 10% for Month 1. Over 12 months = 0.833%. Weighted by 0.40 = 0.333%.
  // Without the minimum 1% floor, this rounded down to 0%.
  const stateOneMilestone = {
    roadmapChecks: { 1: ["o0"] },
    projects: [],
    tasks: [],
    certifications: []
  };
  const prog = domain.overallProgress(stateOneMilestone, dummyRoadmap);
  assert.equal(prog, 1, "First completed milestone must immediately show 1% instead of 0%");
});
