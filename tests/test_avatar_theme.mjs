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

  for (const rel of [
    "js/data.js",
    "js/i18n.js",
    "js/domain.js",
    "js/simulator-data.js",
    "js/simulator-models.js",
    "js/store.js"
  ]) {
    const filePath = path.join(ROOT, rel);
    if (fs.existsSync(filePath)) {
      const code = fs.readFileSync(filePath, "utf8");
      vm.runInContext(code, ctx, { filename: rel });
    }
  }
  return ctx;
}

test("Avatar Resolver - Maps legacy identifiers and string IDs to verified emojis", () => {
  const ctx = loadFrontendModules();
  const resolve = ctx.InfraApp.Simulator.resolveAvatar;

  assert.equal(resolve("cyber-avatar-1"), "👨‍💻");
  assert.equal(resolve("cyber-avatar-2"), "👩‍💻");
  assert.equal(resolve("cyber-avatar-3"), "🛡️");
  assert.equal(resolve("cyber-avatar-4"), "🕵️‍♂️");
  assert.equal(resolve("cyber-avatar-5"), "⚡");
  assert.equal(resolve("cyber-avatar-6"), "🧙‍♂️");

  // Short forms
  assert.equal(resolve("avatar-1"), "👨‍💻");
  assert.equal(resolve("avatar-3"), "🛡️");

  // Valid emojis passthrough
  assert.equal(resolve("🚀"), "🚀");
  assert.equal(resolve("👩‍💻"), "👩‍💻");

  // Invalid / unknown strings safely fallback to default emoji, NEVER leaking the raw text
  assert.equal(resolve("some-random-broken-id"), "👨‍💻");
  assert.equal(resolve(null), "👨‍💻");
  assert.equal(resolve(undefined), "👨‍💻");
  assert.equal(resolve(""), "👨‍💻");
});

test("Store & Profile Normalization - Retroactively heals legacy avatar IDs in storage", () => {
  const ctx = loadFrontendModules();
  const { normalizeState, createInitialState, initialSimulatorState } = ctx.InfraApp.store;
  const PlayerProfile = ctx.InfraApp.Simulator.PlayerProfile;

  // Initial simulator state starts with verified emoji
  const initSim = initialSimulatorState();
  assert.equal(initSim.profile.avatarId, "👨‍💻");

  // Raw state simulating old browser localStorage with "cyber-avatar-1"
  const legacyRaw = {
    simulator: {
      profile: {
        playerId: "player-learner",
        displayName: "Ahmed",
        avatarId: "cyber-avatar-1",
        avatar: "cyber-avatar-1",
        totalXp: 120
      }
    }
  };

  const normalized = normalizeState(legacyRaw);
  assert.equal(normalized.simulator.profile.avatarId, "👨‍💻");
  assert.equal(normalized.simulator.profile.avatar, "👨‍💻");

  // PlayerProfile instantiation guarantees clean avatar
  const profile = new PlayerProfile(normalized.simulator.profile);
  assert.equal(profile.avatar, "👨‍💻");
  assert.notEqual(profile.avatar, "cyber-avatar-1");
});

test("CSS Architecture - Avatar badges and theme tokens have defensive encapsulation", () => {
  const css = fs.readFileSync(path.join(ROOT, "css/main.css"), "utf8");

  // Defensive badges
  assert.ok(css.includes(".sim-avatar-badge"), "Must contain .sim-avatar-badge definition");
  assert.ok(css.includes(".sim-profile-avatar-large"), "Must contain .sim-profile-avatar-large definition");

  // Overflow and line-height safety
  const avatarBadgeBlock = css.slice(css.indexOf(".sim-avatar-badge"), css.indexOf(".sim-avatar-badge") + 500);
  assert.ok(avatarBadgeBlock.includes("overflow: hidden;"), ".sim-avatar-badge must have overflow: hidden");
  assert.ok(avatarBadgeBlock.includes("line-height: 1;"), ".sim-avatar-badge must have line-height: 1");

  const avatarLargeBlock = css.slice(css.indexOf(".sim-profile-avatar-large"), css.indexOf(".sim-profile-avatar-large") + 500);
  assert.ok(avatarLargeBlock.includes("overflow: hidden;"), ".sim-profile-avatar-large must have overflow: hidden");
  assert.ok(avatarLargeBlock.includes("line-height: 1;"), ".sim-profile-avatar-large must have line-height: 1");

  // Theme support
  assert.ok(css.includes('[data-theme="light"]'), "Must support [data-theme='light'] explicitly");
  assert.ok(css.includes('[data-theme="dark"]'), "Must support [data-theme='dark']");

  // Subnav scrollbar styling
  assert.ok(css.includes(".sim-subnav-wrap::-webkit-scrollbar"), "Must style subnav webkit scrollbar");
});
