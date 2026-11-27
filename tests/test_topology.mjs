import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

// Load topology in Node environment
const topoCode = fs.readFileSync(path.resolve("js/topology.js"), "utf8");
const context = {};
const fn = new Function("globalThis", "window", topoCode);
fn(context, context);

const { TopologyModel, DEVICE_TYPES } = context.InfraApp;

test("TopologyModel initializes with defaults and manages nodes", () => {
  const model = new TopologyModel({ name: "Core Spine-Leaf" });
  assert.equal(model.name, "Core Spine-Leaf");
  assert.equal(model.nodes.length, 0);

  const r1 = model.addNode({ name: "Spine-01", type: "router", ip: "10.0.0.1" });
  assert.equal(model.nodes.length, 1);
  assert.equal(r1.name, "Spine-01");
  assert.equal(r1.type, "router");
  assert.equal(r1.ip, "10.0.0.1");

  const sw1 = model.addNode({ name: "Leaf-01", type: "switch", ip: "10.0.0.2" });
  assert.equal(model.nodes.length, 2);

  model.removeNode(r1.id);
  assert.equal(model.nodes.length, 1);
  assert.equal(model.nodes[0].name, "Leaf-01");
});

test("TopologyModel links devices and cleans up on node deletion", () => {
  const model = new TopologyModel();
  const n1 = model.addNode({ name: "R1" });
  const n2 = model.addNode({ name: "SW1" });

  const link = model.addLink(n1.id, n2.id, {
    sourceInterface: "Gig0/0",
    targetInterface: "Ten1/1",
    vlan: "100"
  });
  assert.ok(link);
  assert.equal(model.links.length, 1);
  assert.equal(link.sourceInterface, "Gig0/0");
  assert.equal(link.vlan, "100");

  // Prevent duplicate links in reverse
  const dup = model.addLink(n2.id, n1.id);
  assert.equal(model.links.length, 1);
  assert.equal(dup.id, link.id);

  // Self link rejected
  assert.equal(model.addLink(n1.id, n1.id), null);

  // Removing a node also removes its connected links
  model.removeNode(n1.id);
  assert.equal(model.links.length, 0);
});

test("TopologyModel imports from IPAM device record cleanly", () => {
  const model = new TopologyModel();
  const ipamDevice = {
    id: "dev-fw-corp",
    hostname: "FW-EDGE-01",
    type: "Firewall",
    vendor: "Fortinet",
    model: "FortiGate 60F",
    primary_ip: "192.168.1.1"
  };

  const node = model.importFromIpamDevice(ipamDevice);
  assert.equal(node.name, "FW-EDGE-01");
  assert.equal(node.type, "firewall");
  assert.equal(node.ip, "192.168.1.1");
  assert.equal(node.ipamDeviceId, "dev-fw-corp");
  assert.ok(node.notes.includes("FortiGate 60F"));
});

test("TopologyModel exports and imports canonical JSON structure", () => {
  const model = new TopologyModel({ name: "Datacenter Fabric" });
  const r1 = model.addNode({ name: "Border-R1", x: 150, y: 200 });
  const sw1 = model.addNode({ name: "Agg-SW1", x: 300, y: 200 });
  model.addLink(r1.id, sw1.id);

  const json = model.toJSON();
  assert.equal(json.name, "Datacenter Fabric");
  assert.equal(json.layoutData.nodes.length, 2);
  assert.equal(json.layoutData.links.length, 1);

  const restored = TopologyModel.fromJSON(json);
  assert.equal(restored.name, "Datacenter Fabric");
  assert.equal(restored.nodes.length, 2);
  assert.equal(restored.links.length, 1);
  assert.equal(restored.nodes[0].x, 150);
});
