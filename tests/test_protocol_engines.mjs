/**
 * InfraPath Pro 2.0 — Protocol Engines Test Suite
 * Validates:
 * 1. 802.1w Rapid Spanning Tree Protocol (RSTP): Root bridge election, RP/DP/AP roles, loop breaking
 * 2. OSPF Dijkstra Shortest Path First (SPF) Engine: Neighbor state machine, LSDB, dynamic 'O' routes
 * 3. Stateful Inspection & PAT (Conntrack): 5-tuple state table, high port remapping, return validation
 * 4. Virtual Wireshark Packet Dissector: Frame parsing (L2/L3/L4), hex/ASCII dump, ring buffer
 */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

function loadSimulatorModules() {
  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    Math,
    Date,
    JSON,
    Set,
    Map,
    Array,
    Object,
    Number,
    String,
    Boolean,
    RegExp,
    InfraApp: {}
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  const context = vm.createContext(sandbox);

  const files = [
    "js/simulator-models.js",
    "js/simulator-data.js",
    "js/simulator-engine.js"
  ];

  files.forEach(f => {
    const code = fs.readFileSync(path.resolve(process.cwd(), f), "utf8");
    vm.runInContext(code, context);
  });

  return sandbox.InfraApp.Simulator;
}

test("RSTP Engine: Root Bridge election, Port Roles (RP/DP/AP), and Loop Breaking", () => {
  const Sim = loadSimulatorModules();
  const { VirtualDevice, VirtualInterface, VirtualLink, SimulationState, SpanningTreeEngine, ConnectivityEngine, DEVICE_TYPES } = Sim;

  const simState = new SimulationState({ mode: "free_lab" });

  // Create 3 switches in a loop (Triangle topology)
  const sw1 = simState.addDevice(new VirtualDevice({
    id: "sw1",
    name: "SW1",
    type: DEVICE_TYPES.SWITCH_L2,
    bridgePriority: 4096, // Lowest priority -> Guaranteed Root Bridge
    interfaces: [
      new VirtualInterface({ name: "Gi0/1", mac: "52:54:00:11:11:01", status: "up" }),
      new VirtualInterface({ name: "Gi0/2", mac: "52:54:00:11:11:02", status: "up" })
    ]
  }));

  const sw2 = simState.addDevice(new VirtualDevice({
    id: "sw2",
    name: "SW2",
    type: DEVICE_TYPES.SWITCH_L2,
    bridgePriority: 32768,
    interfaces: [
      new VirtualInterface({ name: "Gi0/1", mac: "52:54:00:22:22:01", status: "up" }),
      new VirtualInterface({ name: "Gi0/2", mac: "52:54:00:22:22:02", status: "up" })
    ]
  }));

  const sw3 = simState.addDevice(new VirtualDevice({
    id: "sw3",
    name: "SW3",
    type: DEVICE_TYPES.SWITCH_L2,
    bridgePriority: 32768,
    interfaces: [
      new VirtualInterface({ name: "Gi0/1", mac: "52:54:00:33:33:01", status: "up" }),
      new VirtualInterface({ name: "Gi0/2", mac: "52:54:00:33:33:02", status: "up" })
    ]
  }));

  // Connect SW1 <-> SW2, SW1 <-> SW3, SW2 <-> SW3 (Creating a broadcast loop)
  simState.addLink("sw1", "sw2", { sourceInterface: "Gi0/1", targetInterface: "Gi0/1" });
  simState.addLink("sw1", "sw3", { sourceInterface: "Gi0/2", targetInterface: "Gi0/1" });
  simState.addLink("sw2", "sw3", { sourceInterface: "Gi0/2", targetInterface: "Gi0/2" });

  // Run RSTP computation
  SpanningTreeEngine.computeRstp(simState);

  // 1. SW1 must be elected Root Bridge
  assert.equal(sw1.isRootBridge, true, "SW1 with priority 4096 must be elected Root Bridge");
  assert.equal(sw2.isRootBridge, false, "SW2 must not be root bridge");
  assert.equal(sw3.isRootBridge, false, "SW3 must not be root bridge");

  // 2. Both ports on Root Bridge must be Designated Ports (DP) in FORWARDING state
  const sw1_p1 = sw1.getInterface("Gi0/1");
  const sw1_p2 = sw1.getInterface("Gi0/2");
  assert.equal(sw1_p1.stpRole, "DP");
  assert.equal(sw1_p1.stpState, "FORWARDING");
  assert.equal(sw1_p2.stpRole, "DP");
  assert.equal(sw1_p2.stpState, "FORWARDING");

  // 3. Non-root switches must have a Root Port (RP) facing Root Bridge
  const sw2_p1 = sw2.getInterface("Gi0/1");
  const sw3_p1 = sw3.getInterface("Gi0/1");
  assert.equal(sw2_p1.stpRole, "RP", "SW2 Gi0/1 facing SW1 must be Root Port");
  assert.equal(sw2_p1.stpState, "FORWARDING");
  assert.equal(sw3_p1.stpRole, "RP", "SW3 Gi0/1 facing SW1 must be Root Port");
  assert.equal(sw3_p1.stpState, "FORWARDING");

  // 4. One port between SW2 and SW3 must be placed in DISCARDING (AP) state to break loop!
  const sw2_p2 = sw2.getInterface("Gi0/2");
  const sw3_p2 = sw3.getInterface("Gi0/2");
  const hasDiscardingPort = (sw2_p2.stpState === "DISCARDING" && sw2_p2.stpRole === "AP") ||
                            (sw3_p2.stpState === "DISCARDING" && sw3_p2.stpRole === "AP");
  assert.equal(hasDiscardingPort, true, "Loop segment between SW2 and SW3 must have an Alternate Port in DISCARDING state");
});

test("OSPF Dijkstra SPF Engine: Dynamic neighbor adjacency and route calculation", () => {
  const Sim = loadSimulatorModules();
  const { VirtualDevice, VirtualInterface, SimulationState, OspfEngine, DEVICE_TYPES } = Sim;

  const simState = new SimulationState({ mode: "free_lab" });

  // Create Router 1 (Area 0, 10.0.12.1/24)
  const r1 = simState.addDevice(new VirtualDevice({
    id: "r1",
    name: "R1",
    type: DEVICE_TYPES.ROUTER,
    interfaces: [
      new VirtualInterface({ name: "Gi0/0", ip: "10.0.1.1", mask: "255.255.255.0", status: "up" }),
      new VirtualInterface({ name: "Gi0/1", ip: "10.0.12.1", mask: "255.255.255.0", status: "up", ospfCost: 10 })
    ]
  }));

  // Create Router 2 (Area 0, 10.0.12.2/24 and 10.0.23.2/24)
  const r2 = simState.addDevice(new VirtualDevice({
    id: "r2",
    name: "R2",
    type: DEVICE_TYPES.ROUTER,
    interfaces: [
      new VirtualInterface({ name: "Gi0/0", ip: "10.0.12.2", mask: "255.255.255.0", status: "up", ospfCost: 10 }),
      new VirtualInterface({ name: "Gi0/1", ip: "10.0.23.2", mask: "255.255.255.0", status: "up", ospfCost: 20 })
    ]
  }));

  // Create Router 3 (Area 0, 10.0.23.3/24 and 10.0.3.1/24)
  const r3 = simState.addDevice(new VirtualDevice({
    id: "r3",
    name: "R3",
    type: DEVICE_TYPES.ROUTER,
    interfaces: [
      new VirtualInterface({ name: "Gi0/0", ip: "10.0.23.3", mask: "255.255.255.0", status: "up", ospfCost: 20 }),
      new VirtualInterface({ name: "Gi0/1", ip: "10.0.3.1", mask: "255.255.255.0", status: "up" })
    ]
  }));

  // Connect R1 <-> R2 and R2 <-> R3
  simState.addLink("r1", "r2", { sourceInterface: "Gi0/1", targetInterface: "Gi0/0" });
  simState.addLink("r2", "r3", { sourceInterface: "Gi0/1", targetInterface: "Gi0/0" });

  // Execute OSPF Dijkstra routing
  OspfEngine.computeRouting(simState);

  // 1. Verify Neighbor Adjacency
  assert.equal(r1.ospfConfig.neighbors.length, 1, "R1 should have 1 neighbor (R2)");
  assert.equal(r1.ospfConfig.neighbors[0].address, "10.0.12.2");
  assert.equal(r1.ospfConfig.neighbors[0].state, "FULL/BDR");

  assert.equal(r2.ospfConfig.neighbors.length, 2, "R2 should have 2 neighbors (R1 and R3)");

  // 2. Verify Dijkstra SPF dynamic 'O' routes on R1 to reach R3's LAN (10.0.3.0/24)
  const r1OspfRoutes = r1.routes.filter(r => r.type === "ospf");
  assert.ok(r1OspfRoutes.length >= 1, "R1 must have computed dynamic OSPF routes");
  const routeToR3Lan = r1OspfRoutes.find(r => r.destination === "10.0.3.0");
  assert.ok(routeToR3Lan, "R1 must have an OSPF route to 10.0.3.0/24");
  assert.equal(routeToR3Lan.nextHop, "10.0.12.2", "Next-hop to R3 LAN must be R2");
  assert.ok(routeToR3Lan.metric > 0, "Metric must be calculated from cumulative interface costs");
});

test("Stateful Inspection & PAT (Conntrack): 5-tuple tracking and high port remapping", () => {
  const Sim = loadSimulatorModules();
  const { VirtualDevice, ConntrackEngine, DEVICE_TYPES } = Sim;

  const firewall = new VirtualDevice({
    id: "fw-edge",
    name: "EdgeFW",
    type: DEVICE_TYPES.FIREWALL
  });

  // Outbound TCP packet from internal client 192.168.1.50 to external 8.8.8.8:443 with PAT
  const outboundPkt = {
    protocol: "tcp",
    srcIp: "192.168.1.50",
    srcPort: 52100,
    dstIp: "8.8.8.8",
    dstPort: 443
  };

  const session = ConntrackEngine.trackOutbound(firewall, outboundPkt, "203.0.113.1");
  assert.ok(session, "Session must be created");
  assert.equal(session.protocol, "tcp");
  assert.equal(session.srcIp, "192.168.1.50");
  assert.equal(session.dstIp, "8.8.8.8");
  assert.equal(session.natIp, "203.0.113.1");
  assert.ok(session.natPort >= 10240, "PAT port must be allocated in high port range");

  // Inbound return packet from 8.8.8.8 to firewall's PAT public IP on the allocated port
  const returnPkt = {
    protocol: "tcp",
    srcIp: "8.8.8.8",
    srcPort: 443,
    dstIp: "203.0.113.1",
    dstPort: session.natPort
  };

  const isMatched = ConntrackEngine.matchInboundReturn(firewall, returnPkt);
  assert.equal(isMatched, true, "Inbound return packet matching PAT session must be accepted by stateful conntrack");

  // Unsolicited inbound packet from an unknown IP should not match
  const unsolicitedPkt = {
    protocol: "tcp",
    srcIp: "198.51.100.99",
    srcPort: 4444,
    dstIp: "203.0.113.1",
    dstPort: 80
  };
  assert.equal(ConntrackEngine.matchInboundReturn(firewall, unsolicitedPkt), false, "Unsolicited inbound traffic must fail conntrack match");
});

test("Virtual Wireshark Packet Dissector: Frame dissection and authentic hex/ASCII dump", () => {
  const Sim = loadSimulatorModules();
  const { VirtualDevice, VirtualInterface, VirtualLink, PacketDissector, DEVICE_TYPES } = Sim;

  const pc = new VirtualDevice({
    id: "pc1",
    name: "PC1",
    type: DEVICE_TYPES.WORKSTATION_WIN,
    interfaces: [new VirtualInterface({ name: "eth0", ip: "10.0.0.5", mac: "52:54:00:12:34:56" })]
  });

  const srv = new VirtualDevice({
    id: "srv1",
    name: "WebSrv",
    type: DEVICE_TYPES.SERVER_LINUX,
    interfaces: [new VirtualInterface({ name: "eth0", ip: "10.0.0.10", mac: "52:54:00:ab:cd:ef" })]
  });

  const link = new VirtualLink({
    id: "link-pc-srv",
    source: "pc1",
    target: "srv1"
  });

  const frame = PacketDissector.dissect({
    frameNumber: 1,
    srcDev: pc,
    dstDev: srv,
    protocol: "ICMP",
    srcIp: "10.0.0.5",
    dstIp: "10.0.0.10",
    info: "Echo (ping) request id=0x0001, seq=1/256, ttl=64"
  });

  assert.equal(frame.protocol, "ICMP");
  assert.equal(frame.source, "10.0.0.5");
  assert.equal(frame.destination, "10.0.0.10");
  assert.ok(frame.layers.ethernet, "Ethernet II layer must be present");
  assert.ok(frame.layers.ipv4, "IPv4 layer must be present");
  assert.ok(frame.layers.l4, "L4 ICMP layer must be present");
  assert.ok(frame.hexDump, "Hex dump must be present");
  assert.ok(frame.hexDump.includes("0000"), "Hex dump must contain byte offset 0000");

  // Push to link buffer and test 100 packet ring buffer cap
  link.addPacket(frame);
  assert.equal(link.capturedPackets.length, 1);

  for (let i = 0; i < 150; i++) {
    link.addPacket(frame);
  }
  assert.equal(link.capturedPackets.length, 100, "Circular buffer must enforce max 100 frames to prevent memory bloat");
});

test("CliCompletionEngine: Deterministic Grammar Autocompletion across Cisco, Linux, and Windows", () => {
  const Sim = loadSimulatorModules();
  const { VirtualDevice, CliCompletionEngine, DEVICE_TYPES } = Sim;

  // 1. Cisco IOS Router
  const router = new VirtualDevice({
    id: "r1",
    name: "Core-RTR",
    type: DEVICE_TYPES.ROUTER,
    cliMode: "exec"
  });

  const ciscoSugg = CliCompletionEngine.getSuggestions("show ip o", router);
  assert.ok(ciscoSugg.includes("show ip ospf neighbor"), "Cisco suggestion must include 'show ip ospf neighbor'");
  assert.ok(ciscoSugg.includes("show ip ospf database"), "Cisco suggestion must include 'show ip ospf database'");

  const ciscoExact = CliCompletionEngine.complete("show spann", router);
  assert.equal(ciscoExact.completed, "show spanning-tree", "Exact prefix match should autocomplete to full command");

  // 2. Linux Server
  const linuxSrv = new VirtualDevice({
    id: "srv1",
    name: "Web-01",
    type: DEVICE_TYPES.SERVER_LINUX
  });

  const linuxSugg = CliCompletionEngine.getSuggestions("conn", linuxSrv);
  assert.ok(linuxSugg.includes("conntrack -L"), "Linux suggestion must include conntrack command");

  const linuxExact = CliCompletionEngine.complete("connt", linuxSrv);
  assert.equal(linuxExact.completed, "conntrack -L", "Linux exact prefix match must complete 'conntrack -L'");

  // 3. Windows Workstation
  const winPc = new VirtualDevice({
    id: "pc1",
    name: "DESKTOP-FINANCE",
    type: DEVICE_TYPES.WORKSTATION_WIN
  });

  const winSugg = CliCompletionEngine.getSuggestions("ipconfig /f", winPc);
  assert.ok(winSugg.includes("ipconfig /flushdns"), "Windows suggestion must include ipconfig /flushdns");

  const winExact = CliCompletionEngine.complete("ipconfig /fl", winPc);
  assert.equal(winExact.completed, "ipconfig /flushdns", "Windows exact prefix match must complete 'ipconfig /flushdns'");
});

test("SiemEngine & MITRE ATT&CK: Multi-source event correlation and threat alerting", () => {
  const Sim = loadSimulatorModules();
  const { SiemEngine } = Sim;

  // 1. Test Brute-Force Event Correlation (RULE-CORR-01)
  const bruteEvents = [
    { eventId: 4625, category: "Authentication", raw: "Account failed to log on: Administrator", sourceIp: "185.220.101.5", destIp: "192.168.1.10" },
    { eventId: 4625, category: "Authentication", raw: "Account failed to log on: Administrator", sourceIp: "185.220.101.5", destIp: "192.168.1.10" },
    { eventId: 4625, category: "Authentication", raw: "Account failed to log on: root", sourceIp: "185.220.101.5", destIp: "192.168.1.10" },
    { eventId: 4625, category: "Authentication", raw: "Account failed to log on: root", sourceIp: "185.220.101.5", destIp: "192.168.1.10" }
  ];

  const alerts = SiemEngine.correlateEvents(bruteEvents);
  assert.equal(alerts.length, 1, "4 failed logon events must trigger 1 Brute-Force alert");
  assert.equal(alerts[0].ruleId, "RULE-CORR-01");
  assert.equal(alerts[0].mitreTactic, "Credential Access");
  assert.equal(alerts[0].severity, "HIGH");
  assert.equal(alerts[0].eventCount, 4);
  assert.equal(alerts[0].sourceIp, "185.220.101.5");

  // 2. Test DNS Exfiltration Correlation (RULE-CORR-02)
  const dnsEvents = [
    { category: "Exfiltration", raw: "DNS query: data1.exfil.c2.net Type: TXT", sourceIp: "10.0.1.50" },
    { category: "DNS", raw: "DNS query: data2.exfil.c2.net Type: TXT", sourceIp: "10.0.1.50" },
    { category: "Exfiltration", raw: "DNS query: data3.exfil.c2.net Type: TXT", sourceIp: "10.0.1.50" }
  ];

  const dnsAlerts = SiemEngine.correlateEvents(dnsEvents);
  assert.equal(dnsAlerts.length, 1, "3 DNS C2 exfil events must trigger Critical alert");
  assert.equal(dnsAlerts[0].ruleId, "RULE-CORR-02");
  assert.equal(dnsAlerts[0].mitreTactic, "Exfiltration");
  assert.equal(dnsAlerts[0].severity, "CRITICAL");
});

test("PacketDissector: Multi-Protocol Layer 4 Inspection (DHCP DORA, DNS, OSPF, STP)", () => {
  const Sim = loadSimulatorModules();
  const { PacketDissector } = Sim;

  // 1. DHCP Discover frame
  const dhcpFrame = PacketDissector.dissect({
    frameNumber: 1,
    protocol: "DHCP",
    srcIp: "0.0.0.0",
    dstIp: "255.255.255.255",
    srcPort: 68,
    dstPort: 67,
    info: "DHCP Discover"
  });
  assert.equal(dhcpFrame.protocol, "DHCP");
  assert.ok(dhcpFrame.layers.l4.label.includes("Bootstrap Protocol (DHCP Discover)"));
  assert.ok(dhcpFrame.layers.l4.details.some(d => d.includes("Transaction ID: 0x39a1fe20")));

  // 2. DNS Query frame
  const dnsFrame = PacketDissector.dissect({
    frameNumber: 2,
    protocol: "DNS",
    srcIp: "10.0.0.5",
    dstIp: "10.0.0.1",
    srcPort: 53210,
    dstPort: 53,
    info: "Standard query 0x1b4a A portal.corp.local"
  });
  assert.equal(dnsFrame.protocol, "DNS");
  assert.ok(dnsFrame.layers.l4.label.includes("Domain Name System (query)"));
  assert.ok(dnsFrame.layers.l4.details.some(d => d.includes("Flags: 0x0100")));

  // 3. OSPF Hello frame
  const ospfFrame = PacketDissector.dissect({
    frameNumber: 3,
    protocol: "OSPF",
    srcIp: "10.0.0.1",
    dstIp: "224.0.0.5",
    info: "OSPF Hello Packet"
  });
  assert.equal(ospfFrame.protocol, "OSPF");
  assert.ok(ospfFrame.layers.l4.label.includes("Open Shortest Path First"));
  assert.ok(ospfFrame.layers.l4.details.some(d => d.includes("Area ID: 0.0.0.0")));

  // 4. RSTP BPDU frame
  const rstpFrame = PacketDissector.dissect({
    frameNumber: 4,
    protocol: "RSTP",
    srcIp: "0.0.0.0",
    dstIp: "01:80:c2:00:00:00",
    info: "RSTP BPDU"
  });
  assert.equal(rstpFrame.protocol, "RSTP");
  assert.ok(rstpFrame.layers.l4.label.includes("Spanning Tree Protocol"));
});

test("Enterprise Lab Blueprints (PRESET_TOPOLOGIES): Complete Catalog Integrity & Instantiation", () => {
  const Sim = loadSimulatorModules();
  const { PRESET_TOPOLOGIES, SimulationState, VirtualDevice } = Sim;

  assert.ok(PRESET_TOPOLOGIES, "PRESET_TOPOLOGIES catalog must be defined");
  const expectedPresets = ["vlan-trunk", "roas", "ospf", "hsrp", "hybrid-vpn", "soc-range"];

  expectedPresets.forEach(key => {
    const preset = PRESET_TOPOLOGIES[key];
    assert.ok(preset, `Preset ${key} must exist in PRESET_TOPOLOGIES`);
    assert.ok(preset.name, `Preset ${key} must have a name`);
    assert.ok(preset.devices && preset.devices.length >= 3, `Preset ${key} must have at least 3 devices`);
    assert.ok(preset.links && preset.links.length >= 2, `Preset ${key} must have at least 2 links`);

    // Test clean instantiation into SimulationState
    const state = new SimulationState({ mode: "free_lab", name: preset.name });
    preset.devices.forEach(d => {
      state.addDevice(new VirtualDevice(d));
    });
    preset.links.forEach(l => {
      state.addLink(l.source, l.target, {
        id: l.id,
        sourceInterface: l.sourceInterface,
        targetInterface: l.targetInterface,
        cableType: l.cableType || "straight"
      });
    });

    assert.equal(state.deviceList.length, preset.devices.length, `Preset ${key} deviceList must match`);
    assert.equal(state.links.length, preset.links.length, `Preset ${key} links must match`);
  });
});

test("Dynamic Network Services: DHCP DORA & DNS packet generation into link capture", () => {
  const Sim = loadSimulatorModules();
  const { SimulationState, VirtualDevice, VirtualInterface, VirtualLink, CommandInterpreter, DEVICE_TYPES } = Sim;

  const simState = new SimulationState({ mode: "free_lab" });

  // 1. DHCP Server
  const dhcpSrv = simState.addDevice(new VirtualDevice({
    id: "dhcp-srv",
    name: "DHCP-Server",
    type: DEVICE_TYPES.SERVER_LINUX,
    services: ["dhcp", "dns"],
    interfaces: [new VirtualInterface({ name: "eth0", ip: "192.168.1.1", mask: "255.255.255.0", status: "up" })]
  }));

  // 2. Client PC
  const clientPc = simState.addDevice(new VirtualDevice({
    id: "pc-client",
    name: "Client-PC",
    type: DEVICE_TYPES.WORKSTATION_WIN,
    dns: "192.168.1.1",
    interfaces: [new VirtualInterface({ name: "eth0", ip: "", mask: "", status: "up" })]
  }));

  // Link between PC and DHCP server
  const link = simState.addLink("pc-client", "dhcp-srv", { sourceInterface: "eth0", targetInterface: "eth0" });

  // Execute ipconfig /renew
  const interp = new CommandInterpreter(simState);
  interp.setDevice("pc-client");
  const renewRes = interp.execute("ipconfig /renew");
  assert.ok(renewRes.output.includes("Windows IP Configuration"));
  assert.ok(clientPc.interfaces[0].ip.startsWith("192.168.1."), "Client must receive IP from DHCP");

  // Verify that the link captured the 4 DHCP DORA packets!
  assert.equal(link.capturedPackets.length, 4, "Link must capture exactly 4 DHCP DORA packets");
  assert.equal(link.capturedPackets[0].protocol, "DHCP");
  assert.ok(link.capturedPackets[0].info.includes("Discover"));
  assert.ok(link.capturedPackets[1].info.includes("Offer"));
  assert.ok(link.capturedPackets[2].info.includes("Request"));
  assert.ok(link.capturedPackets[3].info.includes("ACK"));

  // Now execute nslookup portal.corp.local (which checks connectivity with ping, then transmits DNS Query + Response)
  interp.execute("nslookup portal.corp.local");
  // Link should now have 4 DHCP + 1 ICMP (from dns ping reachability check) + 2 DNS = 7 packets
  assert.equal(link.capturedPackets.length, 7, "Link must contain 7 captured packets (4 DHCP + 1 ICMP + 2 DNS)");
  assert.equal(link.capturedPackets[4].protocol, "ICMP");
  assert.equal(link.capturedPackets[5].protocol, "DNS");
  assert.ok(link.capturedPackets[5].info.includes("query"));
  assert.equal(link.capturedPackets[6].protocol, "DNS");
  assert.ok(link.capturedPackets[6].info.includes("response"));
});
