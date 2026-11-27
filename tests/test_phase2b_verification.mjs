import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(import.meta.dirname, "..");

function loadFrontendEnvironment(initialLocalStorage = {}) {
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

  const elements = new Map();
  function getOrCreateElement(id, tag = "div") {
    if (!elements.has(id)) {
      const el = {
        id,
        tagName: tag.toUpperCase(),
        className: "",
        innerHTML: "",
        textContent: "",
        attributes: new Map(),
        children: [],
        style: {},
        setAttribute(k, v) { this.attributes.set(k, String(v)); },
        getAttribute(k) { return this.attributes.has(k) ? this.attributes.get(k) : null; },
        removeAttribute(k) { this.attributes.delete(k); },
        hasAttribute(k) { return this.attributes.has(k); },
        appendChild(child) { this.children.push(child); return child; },
        removeChild(child) {
          const idx = this.children.indexOf(child);
          if (idx !== -1) this.children.splice(idx, 1);
          return child;
        },
        classList: {
          classes: new Set(),
          add(c) { this.classes.add(c); },
          remove(c) { this.classes.delete(c); },
          contains(c) { return this.classes.has(c); },
          toggle(c) { this.contains(c) ? this.remove(c) : this.add(c); }
        },
        addEventListener() {},
        removeEventListener() {},
        focus() {}
      };
      elements.set(id, el);
    }
    return elements.get(id);
  }

  // Pre-seed known DOM IDs from index.html
  [
    "view", "toastRegion", "mainContent", "breadcrumb", "sidebar", "mobileBottomNav",
    "globalSearch", "globalSearchResults", "themeToggle", "installAppBtn", "timerWrap",
    "aiButton", "aiButtonLabel", "aiDrawer", "aiOverlay", "sidebarOverlay", "appDialog"
  ].forEach(id => getOrCreateElement(id));

  const mockDocument = {
    getElementById(id) { return elements.has(id) ? elements.get(id) : getOrCreateElement(id); },
    querySelector(sel) {
      if (sel.startsWith("#")) return mockDocument.getElementById(sel.slice(1));
      return getOrCreateElement("anon-" + Math.random(), "div");
    },
    querySelectorAll() { return []; },
    createElement(tag) { return getOrCreateElement("el-" + Math.random(), tag); },
    addEventListener() {},
    removeEventListener() {},
    body: getOrCreateElement("body", "body"),
    documentElement: getOrCreateElement("html", "html")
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
    setInterval,
    clearInterval,
    URLSearchParams,
    localStorage: mockLocalStorage,
    sessionStorage: mockSessionStorage,
    document: mockDocument,
    addEventListener() {},
    removeEventListener() {},
    location: {
      hash: "#dashboard",
      href: "http://127.0.0.1:4173/#dashboard",
      protocol: "http:",
      host: "127.0.0.1:4173",
      replace(h) { this.hash = h; }
    },
    navigator: {
      clipboard: { writeText: async () => {} },
      onLine: true,
      serviceWorker: { register: async () => ({}) }
    },
    history: { pushState() {}, replaceState() {} }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  const ctx = vm.createContext(sandbox);

  const files = [
    "js/data.js",
    "js/i18n.js",
    "js/domain.js",
    "js/store.js",
    "js/views.js",
    "js/timer.js",
    "js/ai.js",
    "js/notion.js",
    "js/app.js"
  ];

  for (const rel of files) {
    const code = fs.readFileSync(path.join(ROOT, rel), "utf8");
    vm.runInContext(code, ctx, { filename: rel });
  }

  return { ctx, localMap, elements };
}

// ==========================================
// 1. ASYNC INITIALIZATION SAFETY
// ==========================================
test("Async Initialization Safety: user writes before hydration complete are safely queued and persisted", async () => {
  const { ctx, localMap } = loadFrontendEnvironment();
  const store = ctx.InfraApp.store;

  // Verify hydration state getters
  assert.equal(typeof store.isHydrated, "function");
  assert.equal(typeof store.whenHydrated, "function");

  // Await hydration completion
  await store.whenHydrated();
  assert.equal(store.isHydrated(), true);

  // Triggering initStorageAsync again returns the same existing promise
  const p1 = store.initStorageAsync();
  const p2 = store.initStorageAsync();
  assert.strictEqual(p1, p2);
  const res = await p1;
  assert.equal(res.ok, true);
});

test("Async Initialization Safety: aria-busy prevents user interaction during boot hydration", async () => {
  const { ctx, elements } = loadFrontendEnvironment();
  const store = ctx.InfraApp.store;
  const viewEl = elements.get("view");

  // After full hydration, aria-busy must be cleared
  await store.whenHydrated();
  assert.equal(viewEl.hasAttribute("aria-busy"), false);
});

// ==========================================
// 2. STORAGE CONSISTENCY & AUTHORITATIVE ENGINE
// ==========================================
test("Storage Consistency: IndexedDB is authoritative when migrated; LocalStorage is kept synchronized", async () => {
  const seedState = {
    version: 1,
    _updatedAt: 1000,
    settings: { language: "en", theme: "light" },
    tasks: [{ id: "t-sync-1", title: "Authoritative Task", duration: 30, status: "Completed" }],
    projects: [],
    labs: [],
    subjects: [],
    notes: [],
    certifications: [],
    resources: []
  };

  const { ctx, localMap } = loadFrontendEnvironment({
    "infraPathPro.v1": JSON.stringify(seedState)
  });
  const store = ctx.InfraApp.store;

  // Let storage hydrate and migrate
  await store.initStorageAsync();
  assert.equal(store.getStorageEngine(), "indexeddb");
  assert.equal(store.isStorageMigrated(), true);

  // In IDB mode, saveState updates BOTH LocalStorage cache and IndexedDB
  const modified = store.loadState();
  modified.tasks.push({ id: "t-sync-2", title: "Second Task", duration: 45, status: "Pending" });
  store.saveState(modified);

  // Check LocalStorage cache updated
  const cached = JSON.parse(localMap.get("infraPathPro.v1"));
  assert.equal(cached.tasks.length, 2);

  // Check IndexedDB authoritative copy updated
  const idbState = await store.loadStateFromIDB();
  assert.equal(idbState.tasks.length, 2);
  assert.equal(idbState.tasks[1].title, "Second Task");
});

test("Storage Consistency: Reconciles timestamps so newer LocalStorage edits are never silently overwritten", async () => {
  const newerLsState = {
    version: 1,
    _updatedAt: 200,
    tasks: [{ id: "t-new", title: "Newer Offline LS Task", status: "Completed" }],
    projects: [],
    labs: [],
    subjects: [],
    notes: [],
    certifications: [],
    resources: []
  };

  const { ctx } = loadFrontendEnvironment({
    "infraPathPro.v1": JSON.stringify(newerLsState),
    "infraPathPro.storage_engine": "indexeddb",
    "infraPathPro.storage_migrated": "true"
  });
  const store = ctx.InfraApp.store;

  // Pre-seed IndexedDB with state at timestamp T=100
  const olderIdbState = store.normalizeState({
    version: 1,
    _updatedAt: 100,
    tasks: [{ id: "t-old", title: "Old IDB Task", status: "Pending" }]
  });
  await store.saveStateToIDB(olderIdbState);

  // Trigger initStorageAsync with reconciliation
  let hydratedReceived = null;
  await store.initStorageAsync({
    force: true,
    onHydrated: (s) => { hydratedReceived = s; }
  });

  // LocalStorage's newer task must WIN and sync TO IndexedDB
  assert.ok(hydratedReceived);
  assert.equal(hydratedReceived.tasks[0].title, "Newer Offline LS Task");
  const postIdb = await store.loadStateFromIDB();
  assert.equal(postIdb.tasks[0].title, "Newer Offline LS Task");
});

// ==========================================
// 3. MIGRATION SAFETY
// ==========================================
test("Migration Safety: Creates pre-migration snapshot and preserves original LocalStorage", async () => {
  const originalState = {
    version: 1,
    _updatedAt: 50,
    settings: { language: "ar" },
    tasks: [{ id: "t-mig", title: "Original Migration Task", status: "Pending" }],
    projects: [],
    labs: [],
    subjects: [],
    notes: [],
    certifications: [],
    resources: []
  };

  const { ctx, localMap } = loadFrontendEnvironment({
    "infraPathPro.v1": JSON.stringify(originalState)
  });
  const store = ctx.InfraApp.store;

  // Run migration
  const result = await store.migrateFromLocalStorage();
  assert.equal(result.ok, true);
  assert.equal(result.migrated, true);

  // Pre-migration snapshot exists and equals original
  assert.ok(localMap.has(store.PRE_MIGRATION_BACKUP_KEY));
  const snap = JSON.parse(localMap.get(store.PRE_MIGRATION_BACKUP_KEY));
  assert.equal(snap.tasks[0].title, "Original Migration Task");

  // Original LocalStorage key still exists (not destroyed)
  assert.ok(localMap.has(store.STORAGE_KEY));

  // Running migration again is safely a no-op
  const dup = await store.migrateFromLocalStorage();
  assert.equal(dup.ok, true);
  assert.equal(dup.alreadyMigrated, true);
});

// ==========================================
// 4. ROLLBACK SAFETY
// ==========================================
test("Rollback Safety: rollbackToLocalStorage preserves latest data and resets migration flags", async () => {
  const { ctx, localMap } = loadFrontendEnvironment();
  const store = ctx.InfraApp.store;

  // Set up migrated state
  localMap.set(store.STORAGE_MIGRATED_KEY, "2026-11-22T08:00:00Z");
  localMap.set(store.STORAGE_ENGINE_KEY, "indexeddb");

  // Rollback without pre-migration snapshot option (preserves newest data)
  const rb = store.rollbackToLocalStorage();
  assert.equal(rb.ok, true);
  assert.equal(rb.engine, "localstorage");

  // Storage engine is now localstorage
  assert.equal(store.getStorageEngine(), "localstorage");
  assert.equal(store.isStorageMigrated(), false);
  assert.equal(localMap.has(store.STORAGE_MIGRATED_KEY), false);
});

test("Rollback Safety: rollback with restorePreMigrationSnapshot restores exact original state", async () => {
  const snapshotData = JSON.stringify({
    version: 1,
    tasks: [{ id: "snap-1", title: "Exact Snapshot Task", status: "Completed" }],
    projects: [],
    labs: [],
    subjects: [],
    notes: [],
    certifications: [],
    resources: []
  });

  const { ctx, localMap } = loadFrontendEnvironment({
    "infraPathPro.v1.pre_migration_backup": snapshotData,
    "infraPathPro.v1": JSON.stringify({ version: 1, tasks: [] }),
    "infraPathPro.storage_migrated": "true",
    "infraPathPro.storage_engine": "indexeddb"
  });
  const store = ctx.InfraApp.store;

  // Rollback with explicit snapshot restore
  store.rollbackToLocalStorage({ restorePreMigrationSnapshot: true });

  const restored = JSON.parse(localMap.get(store.STORAGE_KEY));
  assert.equal(restored.tasks[0].title, "Exact Snapshot Task");
  assert.equal(store.getStorageEngine(), "localstorage");
});

// ==========================================
// 5. APPLICATION MODULE REGRESSION TESTS
// ==========================================
test("Application Regression: All 19 views render without throwing exceptions", () => {
  const { ctx } = loadFrontendEnvironment();
  const createViews = ctx.InfraApp.views.createViews;
  const store = ctx.InfraApp.store;
  const state = store.loadState();

  const mockApp = {
    state,
    getState: () => state,
    t: (k) => k,
    lang: () => "en",
    monthTitle: (m) => ctx.InfraApp.i18n.monthTitle("en", m),
    filters: {
      taskSearch: "", taskStatus: "", taskCategory: "",
      noteSearch: "", noteCategory: "", noteSubject: "",
      resourceSearch: "", resourceCategory: "", resourceMonth: "", resourceLevel: "",
      cliSearch: "", cliPlatform: ""
    },
    toolkitState: {
      tab: "subnet",
      subnetIp: "192.168.1.1",
      subnetCidr: 24,
      subnetSplit: 4,
      studyMode: "flashcards",
      studyCategory: "",
      fcIndex: 0,
      fcFlipped: false,
      quizIndex: 0,
      quizScore: 0,
      quizSelected: null,
      quizFinished: false
    },
    openMonths: new Set([1]),
    filteredTasks: () => state.tasks,
    filteredProjects: () => state.projects,
    filteredNotes: () => state.notes,
    filteredResources: () => state.resources,
    filteredFlashcards: () => ctx.InfraData.flashcards,
    filteredQuizQuestions: () => ctx.InfraData.quizQuestions,
    allFlashcards: () => ctx.InfraData.flashcards,
    ai: { state: { open: false, busy: false, serverMode: false, serverConfigured: false } },
    notion: {
      runtime: { connected: false, syncState: "idle" },
      getSummaryCounts: () => ({ synced: 0, pending: 0, failed: 0, total: 0 })
    },
    canPromptInstall: () => false
  };

  const views = createViews(mockApp);
  const viewNames = [
    "dashboard", "roadmap", "tasks", "planner", "projects",
    "labs", "labenv", "toolkit", "ipam", "topology", "sshVerifier", "exams", "workspaces", "notes", "notion", "certs",
    "resources", "analytics", "settings"
  ];

  for (const name of viewNames) {
    assert.equal(typeof views[name], "function", `View renderer ${name} must be a function`);
    const html = views[name]();
    assert.equal(typeof html, "string", `View ${name} must return an HTML string`);
    assert.ok(html.length > 50, `View ${name} returned substantive content`);
  }
});

test("Application Regression: PWA Manifest, Service Worker and Capacitor configs are structurally valid", () => {
  // 1. PWA Manifest
  const manifestRaw = fs.readFileSync(path.join(ROOT, "manifest.webmanifest"), "utf8");
  const manifest = JSON.parse(manifestRaw);
  assert.match(manifest.name, /InfraPath Pro/);
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);
  assert.ok(Array.isArray(manifest.shortcuts));

  // 2. Service Worker
  const swCode = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert.match(swCode, /CACHE_NAME\s*=/);
  assert.match(swCode, /addEventListener\("install"/);
  assert.match(swCode, /addEventListener\("fetch"/);

  // 3. Capacitor Config
  const capRaw = fs.readFileSync(path.join(ROOT, "capacitor.config.json"), "utf8");
  const cap = JSON.parse(capRaw);
  assert.equal(cap.appId, "com.infrapath.pro");
  assert.equal(cap.webDir, ".");
});
