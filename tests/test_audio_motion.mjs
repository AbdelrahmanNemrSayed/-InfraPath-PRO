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
    Error,
    setTimeout: (fn, ms) => setTimeout(fn, ms),
    clearTimeout: id => clearTimeout(id)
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
    "js/store.js",
    "js/audio.js"
  ]) {
    const filePath = path.join(ROOT, rel);
    if (fs.existsSync(filePath)) {
      const code = fs.readFileSync(filePath, "utf8");
      vm.runInContext(code, ctx, { filename: rel });
    }
  }
  return ctx;
}

test("Web Audio Engine - Degrades gracefully in headless/offline environment without AudioContext", () => {
  const ctx = loadFrontendModules();
  const audio = ctx.InfraApp.audio;

  assert.ok(audio, "Audio module should be initialized on InfraApp.audio");
  assert.equal(typeof audio.playSuccessChime, "function");
  assert.equal(typeof audio.playCheckTick, "function");
  assert.equal(typeof audio.playAlertTone, "function");
  assert.equal(typeof audio.isSoundEnabled, "function");
  assert.equal(typeof audio.setSoundEnabled, "function");
  assert.equal(typeof audio.toggleSound, "function");

  // Initial state is enabled
  assert.equal(audio.isSoundEnabled(), true);

  // Toggle sound
  const toggledOff = audio.toggleSound();
  assert.equal(toggledOff, false);
  assert.equal(audio.isSoundEnabled(), false);

  const toggledOn = audio.toggleSound();
  assert.equal(toggledOn, true);
  assert.equal(audio.isSoundEnabled(), true);

  // Set explicit state
  audio.setSoundEnabled(false);
  assert.equal(audio.isSoundEnabled(), false);
  audio.setSoundEnabled(true);
  assert.equal(audio.isSoundEnabled(), true);

  // Calls do not throw when Web Audio is unavailable (headless Node environment)
  assert.doesNotThrow(() => audio.playSuccessChime());
  assert.doesNotThrow(() => audio.playCheckTick());
  assert.doesNotThrow(() => audio.playAlertTone());
});

test("Store Settings - Initializes and normalizes soundEnabled preference", () => {
  const ctx = loadFrontendModules();
  const { createInitialState, normalizeState } = ctx.InfraApp.store;

  const initial = createInitialState();
  assert.equal(initial.settings.soundEnabled, true, "soundEnabled defaults to true in initial state");

  // Normalized with existing true
  const normTrue = normalizeState({ settings: { soundEnabled: true } });
  assert.equal(normTrue.settings.soundEnabled, true);

  // Normalized with explicit false
  const normFalse = normalizeState({ settings: { soundEnabled: false } });
  assert.equal(normFalse.settings.soundEnabled, false);

  // Normalized when missing from legacy backup
  const normLegacy = normalizeState({ settings: { theme: "dark" } });
  assert.equal(normLegacy.settings.soundEnabled, true, "defaults to true if missing from legacy backup");
});

test("Avatar Resolution - Strictly blocks leaked string identifiers and guarantees emoji presentation", () => {
  const ctx = loadFrontendModules();
  const resolve = ctx.InfraApp.Simulator.resolveAvatar;

  // Legacy identifiers
  assert.equal(resolve("cyber-avatar-1"), "👨‍💻");
  assert.equal(resolve("cyber-avatar-2"), "👩‍💻");
  assert.equal(resolve("cyber-avatar-3"), "🛡️");
  assert.equal(resolve("cyber-avatar-4"), "🕵️‍♂️");
  assert.equal(resolve("cyber-avatar-5"), "⚡");
  assert.equal(resolve("cyber-avatar-6"), "🧙‍♂️");

  // Short forms
  assert.equal(resolve("avatar-1"), "👨‍💻");
  assert.equal(resolve("avatar-2"), "👩‍💻");

  // Valid emojis
  assert.equal(resolve("👨‍💻"), "👨‍💻");
  assert.equal(resolve("🛡️"), "🛡️");

  // Any corrupted string, hyphens, or digits are never passed through as raw text
  assert.equal(resolve("cyber-avatar-broken"), "👨‍💻");
  assert.equal(resolve("avatar-99"), "👨‍💻");
  assert.equal(resolve("-1"), "👨‍💻");
  assert.equal(resolve("1"), "👨‍💻");
  assert.equal(resolve("null"), "👨‍💻");
  assert.equal(resolve(""), "👨‍💻");
  assert.equal(resolve(null), "👨‍💻");
  assert.equal(resolve(undefined), "👨‍💻");
});
