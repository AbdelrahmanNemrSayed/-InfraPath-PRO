import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis;
globalThis.InfraApp = {};

await import("../js/domain.js");
const domain = globalThis.InfraApp.domain;

test("Service Desk SLA Engine - Computes remaining SLA minutes and detects breaches accurately", () => {
  const now = new Date("2026-11-24T12:00:00Z").getTime();
  
  // P1 ticket created 45 mins ago (limit: 60 min)
  const ticketP1 = {
    id: "inc-1",
    priority: "P1",
    status: "Open",
    createdAt: new Date("2026-11-24T11:15:00Z").toISOString()
  };
  const slaP1 = domain.calculateTicketSla(ticketP1, now);
  assert.equal(slaP1.slaTargetMinutes, 60);
  assert.equal(slaP1.elapsedMinutes, 45);
  assert.equal(slaP1.remainingMinutes, 15);
  assert.equal(slaP1.isBreached, false);
  assert.equal(slaP1.slaStatus, "warning"); // <= 25% remaining

  // P1 ticket created 75 mins ago (limit: 60 min -> breached)
  const ticketBreached = {
    id: "inc-2",
    priority: "P1",
    status: "Open",
    createdAt: new Date("2026-11-24T10:45:00Z").toISOString()
  };
  const slaBreached = domain.calculateTicketSla(ticketBreached, now);
  assert.equal(slaBreached.isBreached, true);
  assert.equal(slaBreached.slaStatus, "breached");
});

test("Troubleshooting Ticket Simulator - Accurately evaluates root cause diagnosis and awards XP", () => {
  // Correct diagnosis for INC-101 (VLAN 30 SVI down)
  const evalCorrect = domain.evaluateTroubleTicketSolution("tt-101", 0);
  assert.equal(evalCorrect.ok, true);
  assert.equal(evalCorrect.isCorrect, true);
  assert.equal(evalCorrect.score, 100);
  assert.equal(evalCorrect.xpReward, 75);
  assert.match(evalCorrect.explanation, /Correct Root Cause/i);

  // Incorrect diagnosis for INC-101
  const evalWrong = domain.evaluateTroubleTicketSolution("tt-101", 1);
  assert.equal(evalWrong.ok, true);
  assert.equal(evalWrong.isCorrect, false);
  assert.equal(evalWrong.score, 0);
  assert.equal(evalWrong.xpReward, 0);
  assert.match(evalWrong.explanation, /Incorrect diagnosis/i);
});
