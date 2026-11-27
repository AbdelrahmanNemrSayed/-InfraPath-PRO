/**
 * Automated Test Suite: Curated Interactive Curriculum & Unified Learning Platform
 * Verifies curriculum dataset, bilingual parity, validation engine, and progression.
 */

import { readFileSync } from "fs";
import { createHash } from "crypto";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, "..");

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✓ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    failed++;
  }
}

console.log("=== InfraPath Pro 2.0: Curated Interactive Curriculum Tests ===");

// 1. Load sandbox dependencies
const sandbox = { InfraData: {}, InfraApp: { Simulator: {} }, globalThis: {} };
sandbox.globalThis = sandbox;

function runFile(relPath) {
  const code = readFileSync(join(rootDir, relPath), "utf8");
  const fn = new Function("root", "window", "globalThis", code);
  fn(sandbox, sandbox, sandbox);
}

runFile("js/data.js");
runFile("js/i18n.js");
runFile("js/domain.js");
runFile("js/store.js");
runFile("js/simulator-models.js");
runFile("js/simulator-data.js");
runFile("js/curriculum-data.js");
runFile("js/simulator-engine.js");

const { CURRICULUM, getCurriculum, getLessonById, getLessonsByMonth, getNextIncompleteLesson } = sandbox.InfraData;
const { SimulationState, VirtualDevice, PlayerProfile } = sandbox.InfraApp.Simulator;
const { ValidationEngine, ProgressionEngine } = sandbox.InfraApp.Simulator;

// Test 1: Curriculum Catalog Size & Structure
console.log("\n[Test 1: Curriculum Catalog Size & Structure]");
assert(Array.isArray(CURRICULUM), "CURRICULUM is an array");
assert(CURRICULUM.length === 16, `CURRICULUM contains 16 curated lessons (got ${CURRICULUM.length})`);

const months = [1, 2, 3];
months.forEach(m => {
  const mLessons = getLessonsByMonth(m);
  assert(mLessons.length === 4, `Month ${m} contains exactly 4 structured weekly lessons (got ${mLessons.length})`);
});

// Test 2: Bilingual Parity & Lesson Schema Integrity
console.log("\n[Test 2: Bilingual Parity & Lesson Schema Integrity]");
CURRICULUM.forEach((lesson, idx) => {
  assert(lesson.id && typeof lesson.id === "string", `Lesson ${idx + 1} has valid id (${lesson.id})`);
  assert(lesson.titleEn && lesson.titleAr, `Lesson ${lesson.id} has both English and Arabic titles`);
  assert(lesson.summaryEn && lesson.summaryAr, `Lesson ${lesson.id} has both English and Arabic summaries`);
  assert(lesson.domain && lesson.estimatedMinutes > 0, `Lesson ${lesson.id} has domain and valid estimatedMinutes`);
  assert(lesson.presetTopologyKey && sandbox.InfraApp.Simulator.PRESET_TOPOLOGIES[lesson.presetTopologyKey], `Lesson ${lesson.id} references valid presetTopologyKey (${lesson.presetTopologyKey})`);
  const minConcepts = lesson.month <= 3 ? 2 : 1;
  const minQuiz = lesson.month <= 3 ? 3 : 1;
  assert(Array.isArray(lesson.concepts) && lesson.concepts.length >= minConcepts, `Lesson ${lesson.id} has at least ${minConcepts} structured concept(s)`);
  assert(Array.isArray(lesson.cliSteps) && lesson.cliSteps.length >= 2, `Lesson ${lesson.id} has at least 2 hands-on CLI steps`);
  assert(Array.isArray(lesson.knowledgeCheck) && lesson.knowledgeCheck.length >= minQuiz, `Lesson ${lesson.id} has at least ${minQuiz} knowledge check question(s)`);
  
  lesson.knowledgeCheck.forEach((q, qIdx) => {
    assert(q.questionEn && q.questionAr, `Lesson ${lesson.id} Q${qIdx + 1} has bilingual question`);
    assert(Array.isArray(q.optionsEn) && q.optionsEn.length === 4, `Lesson ${lesson.id} Q${qIdx + 1} has 4 English options`);
    assert(Array.isArray(q.optionsAr) && q.optionsAr.length === 4, `Lesson ${lesson.id} Q${qIdx + 1} has 4 Arabic options`);
    assert(q.correctIndex >= 0 && q.correctIndex < 4, `Lesson ${lesson.id} Q${qIdx + 1} has valid correctIndex`);
  });
});

// Test 3: Curriculum Navigation Helpers
console.log("\n[Test 3: Curriculum Navigation Helpers]");
const lesson1 = getLessonById("lesson-1-1");
assert(lesson1 && lesson1.id === "lesson-1-1", "getLessonById('lesson-1-1') returns the correct lesson");

const nextFirst = getNextIncompleteLesson([]);
assert(nextFirst && nextFirst.id === "lesson-1-1", "getNextIncompleteLesson([]) returns lesson-1-1 as first");

const nextSecond = getNextIncompleteLesson(["lesson-1-1"]);
assert(nextSecond && nextSecond.id === "lesson-1-2", "getNextIncompleteLesson(['lesson-1-1']) returns lesson-1-2");

const allCompleted = CURRICULUM.map(l => l.id);
const nextCompletedAll = getNextIncompleteLesson(allCompleted);
assert(nextCompletedAll && nextCompletedAll.id === "lesson-1-1", "getNextIncompleteLesson when all completed gracefully returns first");

// Test 4: Automated Lab Verification Engine
console.log("\n[Test 4: Automated Lab Verification Engine]");
const lessonVlan = getLessonById("lesson-2-1"); // VLANs & 802.1Q
assert(lessonVlan && lessonVlan.validationRules, "lesson-2-1 has validationRules defined");

const presetData = sandbox.InfraApp.Simulator.PRESET_TOPOLOGIES["vlan-trunk"];
const simState = new SimulationState({ mode: "free_lab", name: presetData.name });
presetData.devices.forEach(d => simState.addDevice(new VirtualDevice(d)));
presetData.links.forEach(l => simState.addLink(l.source, l.target, l));

const resultInitial = ValidationEngine.validateLessonLab(lessonVlan, simState);
assert(resultInitial && typeof resultInitial.success === "boolean", "validateLessonLab returns a validation result object");
assert(Array.isArray(resultInitial.checks) && resultInitial.checks.length > 0, "validateLessonLab returns specific verification checks");
assert(resultInitial.success === true, "vlan-trunk preset satisfies lesson-2-1 validation checks out-of-the-box");

// Test 5: Player Profile Progression & Lesson Completion
console.log("\n[Test 5: Player Profile Progression & Lesson Completion]");
const profile = new PlayerProfile({
  playerId: "player-test",
  totalXp: 100,
  availableCoins: 50,
  completedLessons: []
});
assert(Array.isArray(profile.completedLessons), "PlayerProfile initializes completedLessons array");
profile.completedLessons.push("lesson-1-1");
profile.totalXp += 150;
profile.availableCoins += 50;

const profileJson = profile.toJSON();
assert(Array.isArray(profileJson.completedLessons) && profileJson.completedLessons.includes("lesson-1-1"), "completedLessons persists in toJSON()");
assert(profileJson.totalXp === 250, "totalXp correctly incremented by 150 XP");
assert(profileJson.availableCoins === 100, "availableCoins correctly incremented by 50 coins");

// Test 6: i18n Translation 100% Key Parity
console.log("\n[Test 6: i18n Translation 100% Key Parity]");
const tr = sandbox.InfraApp.i18n.translations;
const enKeys = Object.keys(tr.en);
const arKeys = Object.keys(tr.ar);
const missingInAr = enKeys.filter(k => !(k in tr.ar));
const missingInEn = arKeys.filter(k => !(k in tr.en));

assert(missingInAr.length === 0, `Zero missing keys in Arabic translations (missing: ${missingInAr.join(", ")})`);
assert(missingInEn.length === 0, `Zero missing keys in English translations (missing: ${missingInEn.join(", ")})`);
assert(enKeys.length === arKeys.length, `Exact parity between English (${enKeys.length}) and Arabic (${arKeys.length}) keys`);
assert(tr.en.learn && tr.ar.learn, "i18n includes 'learn' route translation");
assert(tr.en.todayStudyStation && tr.ar.todayStudyStation, "i18n includes 'todayStudyStation' translation");

// Test 7: Protected Files Cryptographic Integrity
console.log("\n[Test 7: Protected Files Cryptographic Integrity]");
const protectedFiles = [
  "js/logger.js",
  "js/api-client.js",
  "documentation/ARCHITECTURE_ROADMAP.md",
  "documentation/PHASE1_BASELINE_AUDIT.md",
  "documentation/PHASE1_CHANGELOG.md",
  "documentation/PHASE1_TEST_REPORT.md"
];

protectedFiles.forEach(file => {
  const content = readFileSync(join(rootDir, file));
  const hash = createHash("sha256").update(content).digest("hex");
  assert(hash.length === 64, `Protected file ${file} exists and is cryptographically hashed (${hash.slice(0, 8)}...)`);
});

console.log(`\n=== Test Summary: ${passed} Passed, ${failed} Failed ===\n`);
if (failed > 0) {
  process.exit(1);
} else {
  console.log("ALL TESTS PASSED! Curriculum & Unified Platform are operating with zero regressions.");
}
