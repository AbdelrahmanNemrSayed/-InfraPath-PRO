import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(import.meta.dirname, "..");

function loadExamEnvironment() {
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
    clearTimeout
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);

  const examDataCode = fs.readFileSync(path.join(ROOT, "js/exam-data.js"), "utf-8");
  vm.runInContext(examDataCode, ctx, { filename: "js/exam-data.js" });

  const examEngineCode = fs.readFileSync(path.join(ROOT, "js/exam-engine.js"), "utf-8");
  vm.runInContext(examEngineCode, ctx, { filename: "js/exam-engine.js" });

  return ctx;
}

test("Exam Bank Integrity: 110 questions, 60 CCNA + 40 NSE4 + 5 SECPLUS + 5 AZ900 with 100% bilingual parity", () => {
  const ctx = loadExamEnvironment();
  const bank = ctx.InfraData.examQuestions;

  assert.ok(bank, "InfraData.examQuestions must exist");
  assert.equal(bank.length, 110, "Must contain exactly 110 total questions");

  const ccna = bank.filter(q => q.exam === "CCNA");
  const nse4 = bank.filter(q => q.exam === "NSE4");
  const secplus = bank.filter(q => q.exam === "SECPLUS");
  const az900 = bank.filter(q => q.exam === "AZ900");

  assert.equal(ccna.length, 60, "Must contain exactly 60 CCNA questions");
  assert.equal(nse4.length, 40, "Must contain exactly 40 Fortinet NSE 4 questions");
  assert.equal(secplus.length, 5, "Must contain exactly 5 CompTIA Security+ questions");
  assert.equal(az900.length, 5, "Must contain exactly 5 Azure AZ-900 questions");

  const ids = new Set();
  bank.forEach((q, idx) => {
    assert.ok(q.id, `Question ${idx} must have an ID`);
    assert.ok(!ids.has(q.id), `Duplicate question ID: ${q.id}`);
    ids.add(q.id);

    assert.ok(q.domain, `Question ${q.id} must have a domain`);
    assert.ok(q.textEn && q.textEn.length > 10, `Question ${q.id} missing valid textEn`);
    assert.ok(q.textAr && q.textAr.length > 10, `Question ${q.id} missing valid textAr`);

    assert.equal(q.optionsEn.length, 4, `Question ${q.id} must have exactly 4 English options`);
    assert.equal(q.optionsAr.length, 4, `Question ${q.id} must have exactly 4 Arabic options`);

    assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3, `Question ${q.id} has invalid correctIndex`);
    assert.ok(q.explanationEn && q.explanationEn.length > 15, `Question ${q.id} missing valid explanationEn`);
    assert.ok(q.explanationAr && q.explanationAr.length > 15, `Question ${q.id} missing valid explanationAr`);
    assert.ok(q.reference, `Question ${q.id} missing reference`);
  });
});

test("ExamSession: initializes, shuffles options while keeping correct answer mapping", () => {
  const ctx = loadExamEnvironment();
  const { ExamSession } = ctx.InfraApp.exam;

  const session = new ExamSession("CCNA", "study", { shuffle: false, shuffleOptions: true });
  assert.equal(session.getTotalQuestions(), 60);

  const q0 = session.getCurrentQuestion();
  assert.ok(q0);
  assert.equal(q0.optionsEn.length, 4);
  assert.ok(q0.correctIndex >= 0 && q0.correctIndex <= 3);

  // Answering and flagging
  session.selectAnswer(q0.correctIndex);
  assert.equal(session.getAnswer(0), q0.correctIndex);
  assert.equal(session.isFlagged(0), false);

  session.toggleFlag();
  assert.equal(session.isFlagged(0), true);

  session.toggleFlag();
  assert.equal(session.isFlagged(0), false);

  // Navigation
  assert.equal(session.currentIndex, 0);
  assert.ok(session.nextQuestion());
  assert.equal(session.currentIndex, 1);
  assert.ok(session.prevQuestion());
  assert.equal(session.currentIndex, 0);
});

test("ExamSession: finish calculates score, domain breakdowns, and pass/fail thresholds", () => {
  const ctx = loadExamEnvironment();
  const { ExamSession } = ctx.InfraApp.exam;

  // Perfect score on NSE4 (slice of 10 questions)
  const session = new ExamSession("NSE4", "timed", { limit: 10, shuffle: false, shuffleOptions: false });
  assert.equal(session.getTotalQuestions(), 10);

  for (let i = 0; i < 10; i++) {
    session.goToQuestion(i);
    const q = session.getCurrentQuestion();
    session.selectAnswer(q.correctIndex); // Answer 100% correctly
  }

  const result = session.finish();
  assert.equal(result.totalQuestions, 10);
  assert.equal(result.correctCount, 10);
  assert.equal(result.percentage, 100);
  assert.equal(result.passed, true);
  assert.ok(result.domainStats);

  // Failing score
  const failSession = new ExamSession("CCNA", "timed", { limit: 10, shuffle: false, shuffleOptions: false });
  for (let i = 0; i < 10; i++) {
    failSession.goToQuestion(i);
    const q = failSession.getCurrentQuestion();
    failSession.selectAnswer((q.correctIndex + 1) % 4); // Answer 0% correctly
  }
  const failResult = failSession.finish();
  assert.equal(failResult.correctCount, 0);
  assert.equal(failResult.percentage, 0);
  assert.equal(failResult.passed, false);
});
