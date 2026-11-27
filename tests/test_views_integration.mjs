import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT_DIR = process.cwd();

function createTestSandbox() {
  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    Date,
    Math,
    Array,
    Object,
    String,
    Number,
    Boolean,
    RegExp,
    Set,
    Map,
    JSON,
    Blob: globalThis.Blob || class Blob {},
    URL: globalThis.URL || { createObjectURL: () => "blob://dummy", revokeObjectURL: () => {} },
    window: {},
    globalThis: {}
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  return sandbox;
}

function loadScript(filePath, sandbox) {
  const code = fs.readFileSync(path.join(ROOT_DIR, filePath), "utf8");
  vm.runInNewContext(code, sandbox, { filename: filePath });
}

test("Views Integration: All new views render valid HTML and bind to state", async (t) => {
  const sandbox = createTestSandbox();

  // Load foundational scripts
  loadScript("js/data.js", sandbox);
  loadScript("js/i18n.js", sandbox);
  loadScript("js/domain.js", sandbox);
  loadScript("js/store.js", sandbox);
  loadScript("js/exam-data.js", sandbox);
  loadScript("js/exam-engine.js", sandbox);
  loadScript("js/topology.js", sandbox);
  loadScript("js/views.js", sandbox);

  const { InfraApp, InfraData } = sandbox;
  assert.ok(InfraApp, "InfraApp exists on window/globalThis");
  assert.ok(InfraApp.views, "InfraApp.views exists");
  assert.ok(typeof InfraApp.views.createViews === "function", "createViews is a function");

  const state = InfraApp.store.createInitialState();
  state.topologies = [{
    id: "topo-1",
    name: "Corporate Network",
    layoutData: {
      nodes: [
        { id: "node-1", name: "Core-RTR", type: "router", ip: "10.0.0.1", vlan: "10", x: 100, y: 100 },
        { id: "node-2", name: "Dist-SW", type: "switch", ip: "10.0.0.2", vlan: "10", x: 250, y: 100 }
      ],
      links: [
        { id: "link-1", source: "node-1", target: "node-2", sourceInterface: "Gi0/0", targetInterface: "Gi0/1", vlan: "10", status: "up" }
      ]
    }
  }];
  state.workspaces = [
    { id: "ws-personal", name: "Personal Workspace", role: "owner", isDefault: true },
    { id: "ws-team", name: "DevOps Team", role: "admin", isDefault: false }
  ];
  state.activeWorkspaceId = "ws-personal";
  state.sshDevices = [
    { id: "ssh-1", name: "Edge-Router", host: "192.168.1.1", port: 22, deviceType: "cisco_ios", username: "admin" }
  ];

  const ctx = {
    getState: () => state,
    lang: () => "en",
    t: (k, vars) => InfraApp.i18n.translate("en", k, vars),
    monthTitle: () => "Month 1",
    openMonths: new Set([1]),
    filters: {},
    toolkitState: {},
    ipamState: { tab: "spaces" },
    filteredFlashcards: () => [],
    filteredQuizQuestions: () => [],
    ai: {},
    notion: {},
    canPromptInstall: () => false
  };

  const views = InfraApp.views.createViews(ctx);

  await t.test("views.topology() renders canvas SVG, nodes, links, and IPAM integration", () => {
    const html = views.topology();
    assert.ok(html.includes("topoCanvasSvg"), "Contains topoCanvasSvg");
    assert.ok(html.includes("Core-RTR"), "Contains Core-RTR node");
    assert.ok(html.includes("Dist-SW"), "Contains Dist-SW node");
    assert.ok(html.includes("10.0.0.1"), "Contains router IP address");
    assert.ok(html.includes("data-action=\"topo-add-node\""), "Contains add node action");
    assert.ok(html.includes("data-action=\"topo-add-link\""), "Contains add link action");
    assert.ok(html.includes("data-action=\"topo-zoom-in\""), "Contains zoom in action");
  });

  await t.test("views.exams() renders exam list in overview mode", () => {
    InfraApp.activeExamSession = null;
    const html = views.exams();
    assert.ok(html.includes("start-exam"), "Contains start-exam trigger");
    assert.ok(html.includes("data-exam-key=\"CCNA\""), "Contains CCNA exam option");
    assert.ok(html.includes("data-exam-key=\"NSE4\""), "Contains NSE4 exam option");
    assert.ok(html.includes("data-mode=\"study\""), "Contains study mode button");
    assert.ok(html.includes("data-mode=\"timed\""), "Contains timed mode button");
  });

  await t.test("views.exams() renders active session question and answer rationale in study mode", () => {
    const session = new InfraApp.exam.ExamSession("CCNA", "study");
    InfraApp.activeExamSession = session;
    const html = views.exams();
    assert.ok(html.includes("data-action=\"exam-select-opt\""), "Contains multiple-choice option items");
    assert.ok(html.includes("data-action=\"exam-toggle-flag\""), "Contains flag question button");
    assert.ok(html.includes("data-action=\"exam-finish\""), "Contains submit exam button");
  });

  await t.test("views.exams() renders scorecard and domain breakdown upon completion", () => {
    const session = new InfraApp.exam.ExamSession("CCNA", "study");
    session.selectAnswer(0);
    session.finish();
    InfraApp.activeExamSession = session;
    const html = views.exams();
    assert.ok(html.includes("exam-restart"), "Contains retake exam button");
    assert.ok(html.includes("exam-exit"), "Contains exit exam button");
    assert.ok(html.includes("%"), "Displays calculated percentage score");
  });

  await t.test("views.sshVerifier() renders execution form, status pills, and device list", () => {
    InfraApp.sshRuntimeStatus = { dpapiAvailable: true, netmikoAvailable: true, devices: state.sshDevices };
    const html = views.sshVerifier();
    assert.ok(html.includes("sshVerifyForm"), "Contains sshVerifyForm");
    assert.ok(html.includes("sshTargetHost"), "Contains target host input");
    assert.ok(html.includes("sshCommand"), "Contains command input");
    assert.ok(html.includes("Edge-Router"), "Displays saved device Edge-Router");
    assert.ok(html.includes("data-action=\"ssh-add-device\""), "Contains add device button");
  });

  await t.test("views.workspaces() renders active workspace, role badge, member management, and sync trigger", () => {
    InfraApp.syncRuntimeStatus = { online: true, historyCount: 5, cloudConfigured: false };
    const html = views.workspaces();
    assert.ok(html.includes("Personal Workspace"), "Displays active workspace name");
    assert.ok(html.includes("OWNER"), "Displays owner role pill");
    assert.ok(html.includes("data-action=\"ws-create\""), "Contains create workspace action");
    assert.ok(html.includes("data-action=\"ws-invite-member\""), "Contains invite member action");
    assert.ok(html.includes("data-action=\"sync-trigger-now\""), "Contains sync trigger action");
  });
});
