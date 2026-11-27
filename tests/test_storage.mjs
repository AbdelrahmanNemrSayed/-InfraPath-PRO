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

test("Storage Engine initializes and provides valid initial state", () => {
  const { ctx } = loadFrontendContext();
  const store = ctx.InfraApp.store;

  assert.ok(store, "store module exists");
  assert.equal(typeof store.loadState, "function");
  assert.equal(typeof store.saveState, "function");
  assert.equal(typeof store.initStorageAsync, "function");

  const state = store.loadState();
  assert.equal(state.version, 1);
  assert.equal(state.settings.theme, "light");
  assert.ok(Array.isArray(state.tasks) && state.tasks.length === 4);
  assert.ok(Array.isArray(state.projects) && state.projects.length >= 8);
});

test("Pure SHA-256 implementation matches standard NIST FIPS test vectors", () => {
  const { ctx } = loadFrontendContext();
  const { sha256Sync } = ctx.InfraApp.store;

  assert.equal(sha256Sync(""), "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  assert.equal(sha256Sync("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  assert.equal(sha256Sync("مرحبا بك في InfraPath"), "25fc1ed37b25d85816f73b7468efe8edeab7e83af17f2429896297fd41a891ca");
});

test("Canonical JSON serialization guarantees deterministic sorting regardless of insertion order", () => {
  const { ctx } = loadFrontendContext();
  const { canonicalJsonString } = ctx.InfraApp.store;

  const objA = { z: 10, a: { y: 2, x: 1 }, list: [{ b: 2, a: 1 }] };
  const objB = { list: [{ a: 1, b: 2 }], a: { x: 1, y: 2 }, z: 10 };

  const strA = canonicalJsonString(objA);
  const strB = canonicalJsonString(objB);

  assert.equal(strA, strB);
  assert.equal(strA, '{"a":{"x":1,"y":2},"list":[{"a":1,"b":2}],"z":10}');
});

test("Canonical V2 Backup export generates valid manifest with accurate entity counts and SHA-256", () => {
  const { ctx } = loadFrontendContext();
  const store = ctx.InfraApp.store;

  const state = store.createInitialState();
  const backup = store.exportCanonicalBackup(state);

  assert.ok(backup.manifest);
  assert.equal(backup.manifest.generator, "InfraPath Pro");
  assert.equal(backup.manifest.version, 2);
  assert.equal(backup.manifest.counts.tasks, state.tasks.length);
  assert.equal(backup.manifest.counts.projects, state.projects.length);
  assert.equal(backup.manifest.counts.notes, state.notes.length);

  // Re-verify the SHA-256 independently
  const canonical = store.canonicalJsonString(backup.data);
  const expectedHash = store.sha256Sync(canonical);
  assert.equal(backup.manifest.sha256, expectedHash);
});

test("Backup Import validation: rejects tampered v2 backup and accepts untampered v2 backup", () => {
  const { ctx } = loadFrontendContext();
  const store = ctx.InfraApp.store;

  const state = store.createInitialState();
  const backup = store.exportCanonicalBackup(state);

  // 1. Untampered backup must validate successfully
  const validJson = JSON.stringify(backup);
  const resValid = store.validateImportJsonText(validJson);
  assert.equal(resValid.ok, true);
  assert.equal(resValid.version, 2);
  assert.equal(resValid.state.tasks.length, state.tasks.length);

  // 2. Tampered backup (modifying task title in data without updating SHA-256)
  const tamperedBackup = JSON.parse(validJson);
  tamperedBackup.data.tasks[0].title = "TAMPERED_MALICIOUS_TASK";
  const tamperedJson = JSON.stringify(tamperedBackup);

  const resTampered = store.validateImportJsonText(tamperedJson);
  assert.equal(resTampered.ok, false);
  assert.equal(resTampered.errorKey, "toastBackupTampered");
  assert.match(resTampered.reason, /SHA-256 integrity checksum verification failed/);
});

test("Backup Import validation: preserves 100% backwards compatibility for legacy v1 backups", () => {
  const { ctx } = loadFrontendContext();
  const store = ctx.InfraApp.store;

  const legacyV1 = {
    version: 1,
    settings: { language: "ar", theme: "dark", dailyHours: 4 },
    tasks: [{ id: "t-old-1", title: "Legacy Task", duration: 30, status: "Pending" }],
    projects: [{ id: "p-old-1", name: "Legacy Proj", progress: 50, status: "In progress" }],
    notes: [{ id: "n-old-1", title: "Old Note", content: "CLI data" }]
  };

  const resLegacy = store.validateImportJsonText(JSON.stringify(legacyV1));
  assert.equal(resLegacy.ok, true);
  assert.equal(resLegacy.version, 1);
  assert.equal(resLegacy.state.settings.language, "ar");
  assert.equal(resLegacy.state.tasks[0].title, "Legacy Task");
  assert.equal(resLegacy.state.notes[0].title, "Old Note");
});

test("Legacy LocalStorage to IndexedDB Migration: executes atomically and verifies entity counts", async () => {
  const seedState = {
    version: 1,
    settings: { language: "en", theme: "dark", dailyHours: 3 },
    tasks: [
      { id: "t1", title: "VLAN Setup", duration: 30, status: "Completed" },
      { id: "t2", title: "OSPF Routing", duration: 45, status: "Pending" }
    ],
    projects: [
      { id: "p1", name: "Corporate Network", progress: 75, status: "In progress" }
    ],
    labs: [
      { id: "l1", title: "Packet Tracer 1", difficulty: "Beginner", checkedItems: [0] }
    ],
    subjects: [
      { id: "s1", name: "Routing Protocols", category: "Networking", status: "In progress" }
    ],
    notes: [
      { id: "n1", title: "OSPF Cost Calculation", category: "Cisco", content: "Cost = 10^8 / BW" }
    ],
    certifications: [
      { id: "c1", name: "CCNA", status: "In progress", readiness: 60 }
    ],
    resources: [
      { id: "r1", name: "NetAcad Course", url: "https://netacad.com", completed: true }
    ],
    roadmapChecks: { 1: [0, 1] },
    studySessions: { "2026-11-21": 60 },
    skills: { Networking: 45 },
    recent: [],
    flashcardProgress: {},
    customFlashcards: [],
    labReadiness: [true, false, false, false],
    notion: { autoSync: true }
  };

  const { ctx, localMap } = loadFrontendContext({
    "infraPathPro.v1": JSON.stringify(seedState)
  });
  const store = ctx.InfraApp.store;

  // Execute migration
  const migResult = await store.migrateFromLocalStorage();
  assert.equal(migResult.ok, true);
  assert.equal(migResult.migrated, true);

  // 1. Verify pre-migration snapshot created
  assert.ok(localMap.has(store.PRE_MIGRATION_BACKUP_KEY));
  assert.equal(localMap.get(store.PRE_MIGRATION_BACKUP_KEY), JSON.stringify(seedState));

  // 2. Verify original v1 state is NOT deleted
  assert.ok(localMap.has(store.STORAGE_KEY));

  // 3. Verify migration flags set
  assert.equal(localMap.get(store.STORAGE_ENGINE_KEY), "indexeddb");
  assert.ok(localMap.has(store.STORAGE_MIGRATED_KEY));

  // 4. Load state from IDB and verify entity counts and data integrity
  const idbState = await store.loadStateFromIDB();
  assert.equal(idbState.tasks.length, 2);
  assert.equal(idbState.projects.length, 1);
  assert.equal(idbState.notes.length, 1);
  assert.equal(idbState.tasks[0].title, "VLAN Setup");
  assert.equal(idbState.studySessions["2026-11-21"], 60);

  // 5. Duplicate migration prevention: running again should not re-migrate
  const secondRun = await store.migrateFromLocalStorage();
  assert.equal(secondRun.ok, true);
  assert.equal(secondRun.alreadyMigrated, true);

  // 6. Rollback to LocalStorage
  const rollback = store.rollbackToLocalStorage();
  assert.equal(rollback.ok, true);
  assert.equal(store.getStorageEngine(), "localstorage");
});

test("Asynchronous Storage Hydration (initStorageAsync) handles migration and hydration seamlessly", async () => {
  const seedState = {
    version: 1,
    settings: { language: "ar", theme: "dark" },
    tasks: [{ id: "t-init-1", title: "Test Async Task", duration: 25, status: "Completed" }],
    projects: [],
    labs: [],
    subjects: [],
    notes: [],
    certifications: [],
    resources: []
  };

  const { ctx } = loadFrontendContext({
    "infraPathPro.v1": JSON.stringify(seedState)
  });
  const store = ctx.InfraApp.store;

  let hydratedState = null;
  const initResult = await store.initStorageAsync({
    onHydrated: (state) => {
      hydratedState = state;
    }
  });

  assert.equal(initResult.ok, true);
  assert.ok(hydratedState, "onHydrated callback was invoked");
  assert.equal(hydratedState.settings.language, "ar");
  assert.equal(hydratedState.tasks[0].title, "Test Async Task");
});
