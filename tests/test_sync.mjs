import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

// Load sync engine in Node environment
const syncCode = fs.readFileSync(path.resolve("js/sync-engine.js"), "utf8");
const context = {};
const fn = new Function("globalThis", "window", syncCode);
fn(context, context);

const { HybridLogicalClock, VectorClock, SyncEngine } = context.InfraApp;

test("HLC generates monotonic, canonically serialized timestamps", () => {
  const hlc = new HybridLogicalClock("node-alpha");
  const timestamps = [];
  for (let i = 0; i < 50; i++) {
    timestamps.push(hlc.now());
  }

  for (let i = 1; i < timestamps.length; i++) {
    const cmp = HybridLogicalClock.compare(timestamps[i - 1], timestamps[i]);
    assert.equal(cmp, -1, `Timestamp ${timestamps[i-1]} must be strictly less than ${timestamps[i]}`);
  }
});

test("HLC parses and compares remote clock updates correctly", () => {
  const hlcA = new HybridLogicalClock("node-a");
  const hlcB = new HybridLogicalClock("node-b");

  const tsA = hlcA.now();
  const updatedB = hlcB.update(tsA);

  const cmp = HybridLogicalClock.compare(tsA, updatedB);
  assert.equal(cmp, -1, "Remote update must causally dominate the received timestamp");
});

test("Vector Clock partial order comparison & merge", () => {
  const vc1 = { "dev-1": 1, "dev-2": 2 };
  const vc2 = { "dev-1": 1, "dev-2": 3 };
  assert.equal(VectorClock.compare(vc1, vc2), "B_DOMINATES");
  assert.equal(VectorClock.compare(vc2, vc1), "A_DOMINATES");
  assert.equal(VectorClock.compare(vc1, vc1), "EQUAL");

  // Concurrent modification
  const vc3 = { "dev-1": 2, "dev-2": 2 };
  assert.equal(VectorClock.compare(vc2, vc3), "CONCURRENT");

  // Merge
  const merged = VectorClock.merge(vc2, vc3);
  assert.deepEqual(merged, { "dev-1": 2, "dev-2": 3 });
});

test("Conflict Resolution: Scalar entities resolve via HLC Last-Write-Wins", () => {
  const engine = new SyncEngine({ nodeId: "client-x" });
  const localTask = {
    id: "task-1",
    title: "Local Title",
    vectorClock: { "client-x": 2, "client-y": 1 },
    hlc_timestamp: "hlc_001700000000000_000002_client-x"
  };
  const serverTask = {
    id: "task-1",
    title: "Server Title",
    vectorClock: { "client-x": 1, "client-y": 2 },
    hlc_timestamp: "hlc_001700000000000_000005_client-y"
  };

  const res = engine.resolveConflict(localTask, serverTask, false);
  assert.equal(res.action, "ADOPT_SERVER");
  assert.equal(res.entity.title, "Server Title");
});

test("Conflict Resolution: Composite documents (Topologies/Notes) execute Conflict Branching", () => {
  const engine = new SyncEngine({ nodeId: "client-x" });
  const localTopo = {
    id: "topo-corp-edge",
    name: "Corporate Edge Core",
    layoutData: { nodes: ["R1", "FW1"] },
    vectorClock: { "client-x": 2, "client-y": 1 }
  };
  const serverTopo = {
    id: "topo-corp-edge",
    name: "Corporate Edge Core (Renamed)",
    layoutData: { nodes: ["R1", "SW1"] },
    vectorClock: { "client-x": 1, "client-y": 2 }
  };

  const res = engine.resolveConflict(localTopo, serverTopo, true);
  assert.equal(res.action, "BRANCH_CONFLICT");
  assert.equal(res.canonical.id, "topo-corp-edge");
  assert.equal(res.branchedCopy.forked_from_id, "topo-corp-edge");
  assert.ok(res.branchedCopy.name.includes("Conflict Copy"));
  assert.notEqual(res.branchedCopy.id, "topo-corp-edge");
});

test("Mutation creation adheres to sync_queue queueId contract", () => {
  const engine = new SyncEngine({ nodeId: "client-test" });
  const mut = engine.createMutation("tasks", "task-100", "UPSERT", { title: "Test Task" }, { "client-test": 1 });
  
  assert.ok(mut.queueId.startsWith("q-"));
  assert.ok(mut.mutationId.startsWith("mut-"));
  assert.equal(mut.entityType, "tasks");
  assert.equal(mut.entityId, "task-100");
  assert.equal(mut.operation, "UPSERT");
  assert.equal(mut.vectorClock["client-test"], 2);
  assert.ok(mut.hlcTimestamp.startsWith("hlc_"));
});
