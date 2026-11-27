import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(import.meta.dirname, "..");

function loadFrontendModules() {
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

  for (const rel of ["js/data.js", "js/i18n.js", "js/domain.js", "js/store.js"]) {
    const code = fs.readFileSync(path.join(ROOT, rel), "utf8");
    vm.runInContext(code, ctx, { filename: rel });
  }
  return ctx;
}

test("i18n EN and AR dictionaries have 100% key parity", () => {
  const ctx = loadFrontendModules();
  const { translations } = ctx.InfraApp.i18n;
  const enKeys = Object.keys(translations.en).sort();
  const arKeys = Object.keys(translations.ar).sort();
  const missingInAr = enKeys.filter(k => !(k in translations.ar));
  const missingInEn = arKeys.filter(k => !(k in translations.en));
  assert.deepEqual(missingInAr, [], `Missing Arabic keys: ${missingInAr.join(", ")}`);
  assert.deepEqual(missingInEn, [], `Missing English keys: ${missingInEn.join(", ")}`);
});

test("IPv4 Subnet Calculator computes exact CIDR, RFC 3021 /31, /32, and splits", () => {
  const ctx = loadFrontendModules();
  const { computeSubnet, computeSubnetSplit } = ctx.InfraApp.domain;

  const s26 = computeSubnet("10.20.30.100", 26);
  assert.equal(s26.networkStr, "10.20.30.64");
  assert.equal(s26.broadcastStr, "10.20.30.127");
  assert.equal(s26.firstHost, "10.20.30.65");
  assert.equal(s26.lastHost, "10.20.30.126");
  assert.equal(s26.usableCount, 62);
  assert.equal(s26.maskStr, "255.255.255.192");
  assert.equal(s26.wildcardStr, "0.0.0.63");
  assert.match(s26.scope, /Class A.*Private/);

  const split4 = computeSubnetSplit(s26, 4);
  assert.equal(split4.length, 4);
  assert.equal(split4[0].cidr, "10.20.30.64/28");
  assert.equal(split4[3].cidr, "10.20.30.112/28");

  const s31 = computeSubnet("192.168.1.5", 31);
  assert.equal(s31.usableCount, 2);
  assert.equal(s31.firstHost, "192.168.1.4");
  assert.equal(s31.lastHost, "192.168.1.5");

  const s32 = computeSubnet("8.8.8.8", 32);
  assert.equal(s32.usableCount, 1);
  assert.equal(s32.firstHost, "8.8.8.8");

  assert.equal(computeSubnet("999.1.1.1", 24), null);
  assert.equal(computeSubnet("not-an-ip", 24), null);
});

test("Progress calculations keep Months 1-12 independent and weight overallProgress accurately", () => {
  const ctx = loadFrontendModules();
  const { createInitialState } = ctx.InfraApp.store;
  const { monthProgress, overallProgress, taskStats } = ctx.InfraApp.domain;
  const roadmap = ctx.InfraData.roadmap;

  const state = createInitialState();
  // Complete 1 of 4 demo tasks -> 25% task completion
  state.tasks[0].status = "Completed";
  assert.equal(taskStats(state).rate, 25);
  // Month 1 and Month 12 must both remain 0% until their own roadmap milestones are checked
  assert.equal(monthProgress(state, roadmap, 1), 0);
  assert.equal(monthProgress(state, roadmap, 12), 0);

  // Check 3 of 9 items in Month 1 -> 33%
  state.roadmapChecks[1] = ["o0", "p0", "a0"];
  assert.equal(monthProgress(state, roadmap, 1), 33);
  assert.equal(monthProgress(state, roadmap, 12), 0);

  // overallProgress: (33/12)*0.40 + 0*0.25 + 25*0.20 + 0*0.15 = 1.1 + 5.0 = 6
  assert.equal(overallProgress(state, roadmap), 6);
});

test("Study streak counts consecutive active days accurately", () => {
  const ctx = loadFrontendModules();
  const { createInitialState } = ctx.InfraApp.store;
  const { calculateStreak } = ctx.InfraApp.domain;
  const { shiftDate } = ctx.InfraApp.i18n;

  const state = createInitialState();
  state.studySessions = {
    [shiftDate(0)]: 30,
    [shiftDate(1)]: 45,
    [shiftDate(2)]: 20,
    [shiftDate(4)]: 60 // gap on day 3
  };
  const streak = calculateStreak(state);
  assert.equal(streak.count, 3);
  assert.equal(streak.activeToday, true);
});

test("normalizeState preserves backwards compatibility, sanitizes URLs, and syncs project status", () => {
  const ctx = loadFrontendModules();
  const { normalizeState, validateImportJsonText } = ctx.InfraApp.store;

  const legacyBackup = {
    version: 1,
    settings: { language: "ar", theme: "dark", dailyHours: 99 },
    tasks: [{ id: "t1", title: "OSPF Lab", duration: 999, status: "Completed" }],
    projects: [{ id: "p1", name: "Core Switch", status: "Not started", progress: 100 }],
    resources: [{ id: "r1", name: "XSS Test", url: "javascript:alert(1)", completed: true }]
  };

  const norm = normalizeState(legacyBackup);
  assert.equal(norm.settings.language, "ar");
  assert.equal(norm.settings.dailyHours, 12); // clamped max
  assert.equal(norm.settings.geminiModel, "gemini-3.8-flash"); // safe default
  assert.equal(norm.tasks[0].duration, 480); // clamped max
  assert.equal(norm.projects[0].status, "Completed"); // auto-synced from progress=100
  assert.match(norm.resources[0].url, /^https:\/\//); // sanitized unsafe javascript: URI
  assert.equal(norm.resources[0].month, 1); // backfilled from seed r1

  // Oversized backup rejected
  const big = validateImportJsonText("x".repeat(2 * 1024 * 1024 + 10));
  assert.equal(big.ok, false);
  assert.equal(big.errorKey, "toastFileTooLarge");

  // Malformed backup rejected
  const bad = validateImportJsonText('{"version": 99}');
  assert.equal(bad.ok, false);
  assert.equal(bad.errorKey, "toastBackupInvalid");
});

test("validateEntity catches invalid inputs across entities", () => {
  const ctx = loadFrontendModules();
  const { validateEntity } = ctx.InfraApp.domain;

  assert.equal(validateEntity("task", { title: "A", duration: 30 }).ok, false);
  assert.equal(validateEntity("task", { title: "Configure VLANs", duration: 45 }).ok, true);
  assert.equal(validateEntity("resource", { name: "Bad Link", url: "javascript:alert(1)" }).ok, false);
  assert.equal(validateEntity("resource", { name: "Cisco Docs", url: "https://cisco.com" }).ok, true);
  assert.equal(validateEntity("project", { name: "Hotel LAN", progress: 150 }).ok, false);
  assert.equal(validateEntity("project", { name: "Hotel LAN", progress: 60 }).ok, true);
  assert.equal(validateEntity("subject", { name: "X", progress: 20 }).ok, false);
  assert.equal(validateEntity("subject", { name: "BGP Routing", progress: 45 }).ok, true);
});

test("Notion subjects, note sync metadata, and content hashing preserve backwards compatibility", () => {
  const ctx = loadFrontendModules();
  const { createInitialState, normalizeState } = ctx.InfraApp.store;
  const { computeContentHash } = ctx.InfraApp.domain;

  const initial = createInitialState();
  assert.ok(Array.isArray(initial.subjects) && initial.subjects.length >= 2);
  assert.equal(initial.notion.autoSync, true);
  assert.equal(initial.notes[0].notion.syncStatus, "Pending");

  // Legacy v1 backup without subjects or notion keys must normalize cleanly
  const legacy = {
    version: 1,
    tasks: [],
    projects: [],
    notes: [{ id: "legacy-n1", title: "Old Note", category: "Networking", tags: ["VLAN"], content: "Trunking" }]
  };
  const norm = normalizeState(legacy);
  assert.ok(Array.isArray(norm.subjects));
  assert.equal(norm.notes[0].subjectId, "");
  assert.equal(norm.notes[0].notion.syncStatus, "Pending");
  assert.equal(norm.notion.autoSync, true);
  assert.equal("access_token" in norm.notion, false);

  // Content hash changes deterministically when note content changes
  const h1 = computeContentHash({ title: "A", content: "v1" });
  const h2 = computeContentHash({ title: "A", content: "v1" });
  const h3 = computeContentHash({ title: "A", content: "v2" });
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
});
