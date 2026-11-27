// tests/test_cmdb.mjs — Comprehensive CMDB & 42U Server Rack Unit Verification
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(import.meta.dirname, "..");

function loadFrontendContext(initialLocalStorage = {}) {
  const localMap = new Map(Object.entries(initialLocalStorage));
  const sessionMap = new Map();

  const mockLocalStorage = {
    getItem(k) { return localMap.has(k) ? localMap.get(k) : null; },
    setItem(k, v) { localMap.set(k, String(v)); },
    removeItem(k) { localMap.delete(k); },
    clear() { localMap.clear(); }
  };

  const mockSessionStorage = {
    getItem(k) { return sessionMap.has(k) ? sessionMap.get(k) : null; },
    setItem(k, v) { sessionMap.set(k, String(v)); },
    removeItem(k) { sessionMap.delete(k); },
    clear() { sessionMap.clear(); }
  };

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
    Error,
    setTimeout,
    clearTimeout,
    localStorage: mockLocalStorage,
    sessionStorage: mockSessionStorage
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);

  for (const rel of ["js/data.js", "js/i18n.js", "js/domain.js", "js/store.js"]) {
    const code = fs.readFileSync(path.join(ROOT, rel), "utf8");
    vm.runInContext(code, ctx, { filename: rel });
  }
  return { ctx, localMap, sessionMap };
}

test("CMDB Seed Assets & Racks State Initialization & Normalization", () => {
  const { ctx } = loadFrontendContext();
  const store = ctx.InfraApp.store;
  const state = store.createInitialState();

  assert.ok(Array.isArray(state.cmdbAssets), "State must have cmdbAssets array");
  assert.ok(state.cmdbAssets.length >= 5, "Seed must contain realistic enterprise equipment");
  assert.ok(Array.isArray(state.serverRacks), "State must have serverRacks array");
  assert.ok(state.serverRacks.length >= 2, "Seed must contain 42U datacenter racks");

  // Verify normalizer round-trip
  const norm = store.normalizeState(state);
  assert.equal(norm.cmdbAssets.length, state.cmdbAssets.length);
  assert.equal(norm.serverRacks.length, state.serverRacks.length);
  assert.equal(norm.cmdb_assets.length, state.cmdbAssets.length);
  assert.equal(norm.server_racks.length, state.serverRacks.length);
});

test("CMDB 42U Server Rack Utilization & Power Load Engine", () => {
  const { ctx } = loadFrontendContext();
  const domain = ctx.InfraApp.domain;

  const rack = { id: "rack-01", name: "Rack DC1-A01", totalUnits: 42, maxPowerWatts: 6000 };
  const assets = [
    { id: "sw-1", name: "Core Switch", rackId: "rack-01", rackUnit: 41, rackHeight: 1, powerWatts: 350 },
    { id: "fw-1", name: "Edge Firewall", rackId: "rack-01", rackUnit: 40, rackHeight: 1, powerWatts: 150 },
    { id: "srv-1", name: "Hyper-V Host 1", rackId: "rack-01", rackUnit: 34, rackHeight: 2, powerWatts: 750 },
    { id: "ups-1", name: "APC UPS 3U", rackId: "rack-01", rackUnit: 1, rackHeight: 3, powerWatts: 4500 }
  ];

  const util = domain.calculateRackUtilization(rack, assets);
  assert.ok(util);
  assert.equal(util.totalUnits, 42);
  // 1U + 1U + 2U + 3U = 7 units
  assert.equal(util.occupiedUnits, 7);
  assert.equal(util.freeUnits, 35);
  assert.equal(util.utilizationPct, Math.round((7 / 42) * 100)); // ~17%
  assert.equal(util.totalPower, 350 + 150 + 750 + 4500); // 5750W
  assert.equal(util.powerPct, Math.round((5750 / 6000) * 100)); // ~96%

  // Check unitMap order (42 down to 1)
  assert.equal(util.unitMap.length, 42);
  assert.equal(util.unitMap[0].unit, 42);
  assert.equal(util.unitMap[0].occupied, false);

  // U41 occupied by Core Switch
  assert.equal(util.unitMap[1].unit, 41);
  assert.equal(util.unitMap[1].occupied, true);
  assert.equal(util.unitMap[1].asset.name, "Core Switch");

  // U35 and U34 occupied by Hyper-V Host 1
  assert.equal(util.unitMap[7].unit, 35);
  assert.equal(util.unitMap[7].occupied, true);
  assert.equal(util.unitMap[7].asset.name, "Hyper-V Host 1");
  assert.equal(util.unitMap[8].unit, 34);
  assert.equal(util.unitMap[8].occupied, true);
  assert.equal(util.unitMap[8].asset.name, "Hyper-V Host 1");

  // U1 to U3 occupied by UPS
  assert.equal(util.unitMap[41].unit, 1);
  assert.equal(util.unitMap[41].occupied, true);
  assert.equal(util.unitMap[41].asset.name, "APC UPS 3U");
});

test("CMDB CI Dependency Tree & Impact Analysis", () => {
  const { ctx } = loadFrontendContext();
  const domain = ctx.InfraApp.domain;

  const assets = [
    { id: "ups-1", name: "APC UPS", type: "UPS", dependencies: [] },
    { id: "sw-1", name: "Core Switch", type: "Switch", dependencies: ["ups-1"] },
    { id: "srv-1", name: "Hypervisor 1", type: "Server", dependencies: ["sw-1", "ups-1"] },
    { id: "srv-2", name: "Hypervisor 2", type: "Server", dependencies: ["sw-1", "ups-1"] }
  ];

  // UPS failure impact
  const upsImpact = domain.buildCiDependencyTree("ups-1", assets);
  assert.ok(upsImpact);
  assert.equal(upsImpact.upstream.length, 0);
  assert.equal(upsImpact.downstream.length, 3);
  assert.equal(upsImpact.impactSeverity, "Critical");

  // Server 1 failure impact
  const srvImpact = domain.buildCiDependencyTree("srv-1", assets);
  assert.ok(srvImpact);
  assert.equal(srvImpact.upstream.length, 2);
  assert.equal(srvImpact.downstream.length, 0);
  assert.equal(srvImpact.impactSeverity, "Low");
});

test("CMDB Entity Validation (Asset & Server Rack)", () => {
  const { ctx } = loadFrontendContext();
  const domain = ctx.InfraApp.domain;

  // Valid Asset
  const vAsset = domain.validateEntity("cmdb_asset", {
    name: "srv-dc01",
    assetTag: "TAG-001"
  });
  assert.equal(vAsset.ok, true);

  // Invalid Asset
  const badAsset = domain.validateEntity("cmdb_asset", {
    name: "x",
    assetTag: ""
  });
  assert.equal(badAsset.ok, false);

  // Valid Rack
  const vRack = domain.validateEntity("server_rack", {
    name: "Rack 1",
    totalUnits: 42
  });
  assert.equal(vRack.ok, true);

  // Invalid Rack (> 52U)
  const badRack = domain.validateEntity("server_rack", {
    name: "Rack Mega",
    totalUnits: 100
  });
  assert.equal(badRack.ok, false);
});
