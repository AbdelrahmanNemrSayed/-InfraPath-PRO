import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

// Verify simulator views and app motion wiring
const simViewsCode = fs.readFileSync(path.resolve("js/simulator-views.js"), "utf8");
const appCode = fs.readFileSync(path.resolve("js/app.js"), "utf8");

test("Simulator Views SVG Defs contains glowing pulse filters for packet simulation", () => {
  assert.ok(simViewsCode.includes('id="simPacketGlow"'), "Must contain primary packet glow filter");
  assert.ok(simViewsCode.includes('id="simPacketGlowSuccess"'), "Must contain success emerald packet glow filter");
  assert.ok(simViewsCode.includes('id="simPacketGlowFail"'), "Must contain failure red packet glow filter");
});

test("Simulator Views generates deterministic path-aware packet flight", () => {
  assert.ok(simViewsCode.includes('class="sim-flying-packet forward"'), "Must render forward ICMP Echo Request pulse");
  assert.ok(simViewsCode.includes('class="sim-flying-packet return"'), "Must render return ICMP Echo Reply pulse");
  assert.ok(simViewsCode.includes('class="sim-link-telemetry-dot"'), "Must render active link telemetry pulses");
});

test("Virtual Terminal CLI Ping & Traceroute hook to packet flight animation and audio", () => {
  assert.ok(appCode.includes('lowCmd.startsWith("ping ")'), "Must hook CLI ping command");
  assert.ok(appCode.includes('lowCmd.startsWith("traceroute ")'), "Must hook CLI traceroute command");
  assert.ok(appCode.includes("uiState.animatingPacket = {"), "Must trigger uiState.animatingPacket on CLI ping/traceroute");
  assert.ok(appCode.includes("root.InfraApp?.audio?.playCheckTick"), "Must trigger audio tick on successful trace");
});

test("Simulator Canvas Dragging updates device coordinates with boundaries", () => {
  assert.ok(appCode.includes("function setupSimTopoCanvasEvents()"), "Must define setupSimTopoCanvasEvents");
  assert.ok(appCode.includes("setupSimTopoCanvasEvents()"), "Must call setupSimTopoCanvasEvents on simulator routes");
  assert.ok(appCode.includes("Math.min(Math.round(coords.x - dragOffset.x), 765)"), "Must bound X coordinate within SVG width");
  assert.ok(appCode.includes("Math.min(Math.round(coords.y - dragOffset.y), 365)"), "Must bound Y coordinate within SVG height");
});
