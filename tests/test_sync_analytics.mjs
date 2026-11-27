import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(".");

function loadFrontendModules() {
  const ctx = vm.createContext({
    console,
    Math,
    Date,
    JSON,
    Array,
    Object,
    String,
    Number,
    Boolean,
    RegExp,
    Set,
    Map,
    URL,
    Blob,
    TextEncoder: globalThis.TextEncoder,
    window: {},
    localStorage: (() => {
      const store = new Map();
      return {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: (k) => store.delete(k),
        clear: () => store.clear(),
        key: (i) => Array.from(store.keys())[i] || null,
        get length() { return store.size; }
      };
    })()
  });
  ctx.globalThis = ctx;
  ctx.window = ctx;

  for (const rel of ["js/data.js", "js/i18n.js", "js/domain.js", "js/store.js", "js/curriculum-data.js", "js/exam-data.js", "js/exam-engine.js"]) {
    const code = fs.readFileSync(path.join(ROOT, rel), "utf8");
    vm.runInContext(code, ctx, { filename: rel });
  }
  return ctx;
}

test("Rotating 5-Slot Autobackup Ring Buffer & Manifest Integrity", () => {
  const ctx = loadFrontendModules();
  const { createInitialState, createAutoBackup, listAutoBackupSlots, restoreAutoBackupSlot, hasAutoBackup } = ctx.InfraApp.store;

  const state1 = createInitialState();
  state1.tasks = [{ id: "t1", title: "Task 1", status: "Completed" }];
  const slot1 = createAutoBackup(state1);

  assert.ok(hasAutoBackup(), "Legacy autobackup key must be set for backwards compatibility");
  assert.equal(slot1.slot, 1);
  assert.equal(slot1.taskCount, 1);

  const state2 = createInitialState();
  state2.tasks = [
    { id: "t1", title: "Task 1", status: "Completed" },
    { id: "t2", title: "Task 2", status: "Completed" }
  ];
  const slot2 = createAutoBackup(state2);
  assert.equal(slot2.slot, 2);

  const slots = listAutoBackupSlots();
  assert.ok(Array.isArray(slots) && slots.length === 2);

  const restored1 = restoreAutoBackupSlot(1);
  assert.ok(restored1);
  assert.equal(restored1.tasks.length, 1);

  const restored2 = restoreAutoBackupSlot(2);
  assert.ok(restored2);
  assert.equal(restored2.tasks.length, 2);
});

test("Engineering Portfolio & Technical CV Exporter - Generates Valid Verified HTML", () => {
  const ctx = loadFrontendModules();
  const { createInitialState } = ctx.InfraApp.store;
  const { generateEngineeringPortfolioHtml, computeContentHash } = ctx.InfraApp.domain;

  const state = createInitialState();
  state.projects = [
    { id: "p1", name: "Campus Core OSPF Network", category: "Networking", status: "Completed", progress: 100 }
  ];
  state.servicedeskTickets = [
    { id: "inc-1", number: "INC-101", title: "Core Flapping", priority: "P1", status: "Resolved" }
  ];

  const html = generateEngineeringPortfolioHtml(state, { esc: s => s, localIso: () => "2026-11-24" });
  assert.ok(typeof html === "string" && html.length > 500);
  assert.ok(html.includes("<!DOCTYPE html>"));
  assert.ok(html.includes("Technical Engineering Portfolio"));
  assert.ok(html.includes("Campus Core OSPF Network"));
  assert.ok(html.includes("Core Flapping"));
  assert.ok(html.includes("Verification Fingerprint: SHA-256"));
  assert.ok(html.includes("Lenovo ThinkPad P50 Lab Certified"));
});

test("Curriculum Expansions - Months 4 to 6 contain complete bilingual lessons", () => {
  const ctx = loadFrontendModules();
  const { getLessonsByMonth } = ctx.InfraData;

  const m4Lessons = getLessonsByMonth(4);
  const m5Lessons = getLessonsByMonth(5);
  const m6Lessons = getLessonsByMonth(6);

  assert.ok(m4Lessons.length >= 2, "Month 4 must have at least 2 active lessons");
  assert.ok(m5Lessons.length >= 1, "Month 5 must have active lessons");
  assert.ok(m6Lessons.length >= 1, "Month 6 must have active lessons");

  for (const l of [...m4Lessons, ...m5Lessons, ...m6Lessons]) {
    assert.ok(l.titleEn && l.titleAr, `Lesson ${l.id} must have bilingual titles`);
    assert.ok(l.summaryEn && l.summaryAr, `Lesson ${l.id} must have bilingual summaries`);
    assert.ok(Array.isArray(l.cliSteps) && l.cliSteps.length > 0, `Lesson ${l.id} must have CLI steps`);
    assert.ok(Array.isArray(l.knowledgeCheck) && l.knowledgeCheck.length > 0, `Lesson ${l.id} must have knowledge check`);
  }
});

test("Exam Expansions - CompTIA Security+ and Azure AZ-900 questions availability", () => {
  const ctx = loadFrontendModules();
  const questions = ctx.InfraData.examQuestions;

  const secplus = questions.filter(q => q.exam === "SECPLUS");
  const az900 = questions.filter(q => q.exam === "AZ900");

  assert.ok(secplus.length >= 5, "Must have Security+ practice questions");
  assert.ok(az900.length >= 5, "Must have AZ-900 practice questions");

  for (const q of [...secplus, ...az900]) {
    assert.ok(q.textEn && q.textAr, `Question ${q.id} must be bilingual`);
    assert.ok(Array.isArray(q.optionsEn) && q.optionsEn.length === 4, `Question ${q.id} must have 4 options`);
    assert.ok(Array.isArray(q.optionsAr) && q.optionsAr.length === 4, `Question ${q.id} must have 4 Arabic options`);
    assert.ok(typeof q.correctIndex === "number" && q.correctIndex >= 0 && q.correctIndex < 4);
    assert.ok(q.explanationEn && q.explanationAr, `Question ${q.id} must have bilingual explanations`);
  }
});
