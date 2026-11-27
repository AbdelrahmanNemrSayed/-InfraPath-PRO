// tests/test_ipam.mjs — Comprehensive IPAM Engine & Module Verification
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(import.meta.dirname, "..");

function loadFrontendContext(initialLocalStorage = {}) {
  const localMap = new Map(Object.entries(initialLocalStorage));
  const sessionMap = new Map();

  const mockLocalStorage = {
    getItem(k) { return localMap.has(k) ? localMap.get(k) : null; },
    setItem(k, v) { localMap.set(k, String(v)); },
    removeItem(k) { localMap.delete(k); },
    clear() { localMap.clear(); }
  };

  const mockSessionStorage = {
    getItem(k) { return sessionMap.has(k) ? sessionMap.get(k) : null; },
    setItem(k, v) { sessionMap.set(k, String(v)); },
    removeItem(k) { sessionMap.delete(k); },
    clear() { sessionMap.clear(); }
  };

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
    clearTimeout,
    localStorage: mockLocalStorage,
    sessionStorage: mockSessionStorage
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);

  for (const rel of ["js/data.js", "js/i18n.js", "js/domain.js", "js/store.js"]) {
    const code = fs.readFileSync(path.join(ROOT, rel), "utf8");
    vm.runInContext(code, ctx, { filename: rel });
  }
  return { ctx, localMap, sessionMap };
}

test("IPAM CIDR & Subnet Parsing (/0 through /32)", () => {
  const { ctx } = loadFrontendContext();
  const domain = ctx.InfraApp.domain;

  // Standard /24
  const c24 = domain.parseCIDR("192.168.10.0/24");
  assert.ok(c24, "Should parse 192.168.10.0/24");
  assert.equal(c24.prefix, 24);
  assert.equal(c24.networkStr, "192.168.10.0");
  assert.equal(c24.broadcastStr, "192.168.10.255");
  assert.equal(c24.usableHosts, 254);
  assert.equal(c24.firstUsableStr, "192.168.10.1");
  assert.equal(c24.lastUsableStr, "192.168.10.254");

  // RFC 3021 Point-to-Point /31
  const c31 = domain.parseCIDR("10.10.0.0/31");
  assert.ok(c31, "Should parse /31 point-to-point");
  assert.equal(c31.prefix, 31);
  assert.equal(c31.usableHosts, 2);
  assert.equal(c31.firstUsableStr, "10.10.0.0");
  assert.equal(c31.lastUsableStr, "10.10.0.1");

  // Single Host /32
  const c32 = domain.parseCIDR("172.16.5.99/32");
  assert.ok(c32, "Should parse /32 single host");
  assert.equal(c32.prefix, 32);
  assert.equal(c32.usableHosts, 1);
  assert.equal(c32.firstUsableStr, "172.16.5.99");
  assert.equal(c32.lastUsableStr, "172.16.5.99");

  // Large /16
  const c16 = domain.parseCIDR("10.50.0.0/16");
  assert.ok(c16);
  assert.equal(c16.usableHosts, 65534);

  // Invalid formats
  assert.equal(domain.parseCIDR("192.168.1.1/33"), null, "Prefix > 32 should fail");
  assert.equal(domain.parseCIDR("999.1.1.1/24"), null, "Invalid octet should fail");
  assert.equal(domain.parseCIDR("not-a-cidr"), null, "Garbage string should fail");
});

test("IPAM Address Space (VRF) Isolation & Subnet Overlap Detection", () => {
  const { ctx } = loadFrontendContext();
  const domain = ctx.InfraApp.domain;

  const networks = [
    { id: "net-1", name: "Corp LAN", cidr: "192.168.1.0/24", addressSpaceId: "sp-corp" },
    { id: "net-2", name: "Corp Servers", cidr: "10.0.0.0/16", addressSpaceId: "sp-corp" },
    { id: "net-3", name: "Lab LAN", cidr: "192.168.1.0/24", addressSpaceId: "sp-lab" }
  ];

  // 1. Same CIDR in different address space MUST NOT overlap
  const labCheck = domain.findOverlappingNetwork("192.168.1.0/24", networks, "new-net", "sp-lab");
  assert.ok(labCheck, "Overlaps with net-3 in sp-lab");
  assert.equal(labCheck.id, "net-3");

  const vrfIsolated = domain.findOverlappingNetwork("10.0.0.0/16", networks, "new-net", "sp-lab");
  assert.equal(vrfIsolated, null, "10.0.0.0/16 in sp-lab should NOT overlap with net-2 in sp-corp");

  // 2. Overlap within same space: subnet inside supernet
  const subInSuper = domain.findOverlappingNetwork("10.0.5.0/24", networks, "new-net", "sp-corp");
  assert.ok(subInSuper, "10.0.5.0/24 should overlap with 10.0.0.0/16 in sp-corp");
  assert.equal(subInSuper.id, "net-2");

  // 3. Supernet enclosing existing subnet
  const superEnclosing = domain.findOverlappingNetwork("192.168.0.0/16", networks, "new-net", "sp-corp");
  assert.ok(superEnclosing, "192.168.0.0/16 should overlap with 192.168.1.0/24 in sp-corp");
  assert.equal(superEnclosing.id, "net-1");

  // 4. Non-overlapping network in same space
  const nonOverlap = domain.findOverlappingNetwork("192.168.2.0/24", networks, "new-net", "sp-corp");
  assert.equal(nonOverlap, null, "192.168.2.0/24 does not overlap in sp-corp");

  // 5. Updating existing network must not overlap with itself
  const selfCheck = domain.findOverlappingNetwork("192.168.1.0/24", networks, "net-1", "sp-corp");
  assert.equal(selfCheck, null, "Self-check must return null");
});

test("IPAM Gateway Validation Rules", () => {
  const { ctx } = loadFrontendContext();
  const domain = ctx.InfraApp.domain;
  const cidr24 = "192.168.10.0/24";

  // Valid gateway inside host range
  assert.equal(domain.validateGateway("192.168.10.1", cidr24).ok, true);
  assert.equal(domain.validateGateway("192.168.10.254", cidr24).ok, true);

  // Network address (forbidden for /24)
  const gwNet = domain.validateGateway("192.168.10.0", cidr24);
  assert.equal(gwNet.ok, false);
  assert.equal(gwNet.errorKey, "ipamErrGatewayCannotBeNetworkAddress");

  // Broadcast address (forbidden for /24)
  const gwBcast = domain.validateGateway("192.168.10.255", cidr24);
  assert.equal(gwBcast.ok, false);
  assert.equal(gwBcast.errorKey, "ipamErrGatewayCannotBeBroadcastAddress");

  // Outside subnet range
  const gwOutside = domain.validateGateway("192.168.20.1", cidr24);
  assert.equal(gwOutside.ok, false);
  assert.equal(gwOutside.errorKey, "ipamErrGatewayOutsideSubnet");

  // RFC 3021 /31 allows both .0 and .1
  assert.equal(domain.validateGateway("10.0.0.0", "10.0.0.0/31").ok, true);
  assert.equal(domain.validateGateway("10.0.0.1", "10.0.0.0/31").ok, true);
});

test("IPAM DHCP Range Validation Rules", () => {
  const { ctx } = loadFrontendContext();
  const domain = ctx.InfraApp.domain;
  const cidr24 = "192.168.10.0/24";
  const gw = "192.168.10.1";

  // Valid pool
  const validPool = domain.validateDhcpRange("192.168.10.50", "192.168.10.100", cidr24, gw);
  assert.equal(validPool.ok, true);

  // Start > End
  const inverted = domain.validateDhcpRange("192.168.10.100", "192.168.10.50", cidr24, gw);
  assert.equal(inverted.ok, false);

  // Pool includes Gateway IP
  const hasGw = domain.validateDhcpRange("192.168.10.1", "192.168.10.50", cidr24, gw);
  assert.equal(hasGw.ok, false, "DHCP pool cannot include the gateway IP");

  // Pool outside subnet
  const outside = domain.validateDhcpRange("192.168.11.10", "192.168.11.50", cidr24, gw);
  assert.equal(outside.ok, false);
});

test("IPAM Dynamic Utilization & Next Available IP (Sparse Storage)", () => {
  const { ctx } = loadFrontendContext();
  const domain = ctx.InfraApp.domain;

  const net = { id: "n1", name: "Management", cidr: "192.168.10.0/24", gateway: "192.168.10.1" };
  const addrs = [
    { ip: "192.168.10.5", networkId: "n1", status: "Assigned" },
    { ip: "192.168.10.6", networkId: "n1", status: "Reserved" }
  ];

  // Total usable = 254. Gateway is .1 (allocated). Addrs has .5 and .6.
  // Total allocated = 3 (gateway + 2 addrs). Available = 251.
  const util = domain.computeIpamUtilization(net, addrs);
  assert.equal(util.totalHosts, 254);
  assert.equal(util.assignedCount, 3);
  assert.equal(util.availableHosts, 251);
  assert.equal(util.utilizationPct, Math.round((3 / 254) * 100));

  // Next available IP calculation
  // .1 is gateway, .2, .3, .4 are free, .5, .6 taken, .7 is free
  const next3 = domain.getNextAvailableIP(net.cidr, addrs, net.gateway, 3);
  assert.deepEqual([...next3], ["192.168.10.2", "192.168.10.3", "192.168.10.4"]);

  // If .2, .3, .4 are also assigned, next should be .7
  const addrsExtended = [
    ...addrs,
    { ip: "192.168.10.2", networkId: "n1", status: "Assigned" },
    { ip: "192.168.10.3", networkId: "n1", status: "Assigned" },
    { ip: "192.168.10.4", networkId: "n1", status: "Assigned" }
  ];
  const nextAfter = domain.getNextAvailableIP(net.cidr, addrsExtended, net.gateway, 2);
  assert.deepEqual([...nextAfter], ["192.168.10.7", "192.168.10.8"]);
});

test("IPAM Entity Validation (Spaces, VLANs, Networks, Addresses, Devices)", () => {
  const { ctx } = loadFrontendContext();
  const domain = ctx.InfraApp.domain;

  // 1. Address Space
  assert.equal(domain.validateEntity("ipam_space", { name: "Corporate" }).ok, true);
  assert.equal(domain.validateEntity("ipam_space", { name: "" }).ok, false);

  // 2. VLAN
  assert.equal(domain.validateEntity("ipam_vlan", { name: "Voice", vlanId: 100 }).ok, true);
  assert.equal(domain.validateEntity("ipam_vlan", { name: "Voice", vlanId: 0 }).ok, false);
  assert.equal(domain.validateEntity("ipam_vlan", { name: "Voice", vlanId: 4095 }).ok, false);

  // 3. Network
  assert.equal(domain.validateEntity("ipam_network", { name: "Servers", cidr: "10.0.1.0/24" }).ok, true);
  assert.equal(domain.validateEntity("ipam_network", { name: "Bad", cidr: "10.0.1.0/99" }).ok, false);

  // 4. Address
  assert.equal(domain.validateEntity("ipam_address", { ip: "192.168.1.50", networkId: "n1" }).ok, true);
  assert.equal(domain.validateEntity("ipam_address", { ip: "not-an-ip", networkId: "n1" }).ok, false);

  // 5. Device
  assert.equal(domain.validateEntity("ipam_device", { hostname: "p50-hyperv", type: "Hypervisor" }).ok, true);
  assert.equal(domain.validateEntity("ipam_device", { hostname: "", type: "Server" }).ok, false);
});

test("IPAM CSV Export & Safe CSV Import Validation", () => {
  const { ctx } = loadFrontendContext();
  const store = ctx.InfraApp.store;
  const state = store.createInitialState();

  // Export Networks CSV
  const netCsv = store.exportIpamNetworksCSV(state);
  assert.ok(typeof netCsv === "string" && netCsv.length > 50);
  assert.match(netCsv, /Name.*CIDR.*AddressSpace/i);
  assert.match(netCsv, /10\.10\.10\.0\/24/);

  // Export Addresses CSV
  const addrCsv = store.exportIpamAddressesCSV(state);
  assert.ok(typeof addrCsv === "string" && addrCsv.length > 50);
  assert.match(addrCsv, /IP.*Network.*Status/i);
  assert.match(addrCsv, /10\.10\.30\.10/);

  // Import Networks from CSV
  const sampleNetCsv = `name,cidr,vlanId,gateway,description
DMZ Network,172.16.50.0/24,50,172.16.50.1,DMZ Perimeter`;
  const netImportResult = store.importIpamFromCSV(sampleNetCsv, "networks", state);
  assert.equal(netImportResult.ok, true);
  assert.equal(netImportResult.importedCount, 1);
  assert.equal(netImportResult.records[0].cidr, "172.16.50.0/24");

  // Import Duplicate / Overlapping network rejection
  const dupNetCsv = `name,cidr\nOverlapNet,10.10.10.0/24`;
  const dupResult = store.importIpamFromCSV(dupNetCsv, "networks", state);
  assert.equal(dupResult.importedCount, 0, "Duplicate subnet must be skipped");
  assert.equal(dupResult.skippedCount, 1);

  // Import IP Addresses from CSV
  const sampleAddrCsv = `ip,hostname,status,mac,description
10.10.10.77,srv-web01,Assigned,00:11:22:33:44:55,Web Server`;
  const addrImportResult = store.importIpamFromCSV(sampleAddrCsv, "addresses", state);
  assert.equal(addrImportResult.ok, true);
  assert.equal(addrImportResult.importedCount, 1);
  assert.equal(addrImportResult.records[0].ip, "10.10.10.77");

  // Import Address outside any subnet must be safely skipped
  const outAddrCsv = `ip,hostname,status\n200.200.200.5,bad-host,Assigned`;
  const outResult = store.importIpamFromCSV(outAddrCsv, "addresses", state);
  assert.equal(outResult.importedCount, 0);
  assert.equal(outResult.skippedCount, 1);
});

test("IPAM Backup & Restore Round-Trip with IndexedDB & Manifest Counts", async () => {
  const { ctx } = loadFrontendContext();
  const store = ctx.InfraApp.store;
  const state = store.createInitialState();
  assert.ok(state.ipam_spaces.length >= 2, "Seed must contain address spaces");
  assert.ok(state.ipam_networks.length >= 3, "Seed must contain subnets");
  assert.ok(state.ipam_addresses.length >= 3, "Seed must contain addresses");
  assert.ok(state.ipam_devices.length >= 2, "Seed must contain devices");

  // Export canonical backup
  const backup = store.exportCanonicalBackup(state);

  assert.ok(backup, "Backup object was generated");
  assert.equal(backup.manifest.version, 2);
  assert.equal(backup.manifest.counts.ipam_address_spaces, state.ipam_spaces.length);
  assert.equal(backup.manifest.counts.ipam_networks, state.ipam_networks.length);
  assert.equal(backup.manifest.counts.ipam_addresses, state.ipam_addresses.length);
  assert.equal(backup.manifest.counts.ipam_devices, state.ipam_devices.length);

  // Validate import of the canonical backup
  const val = store.validateImportJsonText(JSON.stringify(backup));
  assert.equal(val.ok, true, "Import validation must accept valid v2 backup");
  assert.equal(val.state.ipam_networks.length, state.ipam_networks.length);
  assert.equal(val.state.ipam_addresses.length, state.ipam_addresses.length);
  assert.equal(val.state.ipam_devices.length, state.ipam_devices.length);
});

test("IPAM IPv6 Subnet Engine, EUI-64 Generator & Address Classification", () => {
  const { ctx } = loadFrontendContext();
  const domain = ctx.InfraApp.domain;

  // 1. Parsing and Canonical Formatting
  const p1 = domain.parseIPv6("2001:0db8:0000:0000:0000:0000:0000:0001");
  assert.ok(p1 !== null, "Should parse full IPv6");
  assert.equal(domain.formatIPv6(p1), "2001:db8::1");

  const pLoop = domain.parseIPv6("::1");
  assert.equal(domain.formatIPv6(pLoop), "::1");
  assert.equal(domain.classifyIPv6(pLoop), "Loopback (::1)");

  const pLink = domain.parseIPv6("fe80::1");
  assert.equal(domain.classifyIPv6(pLink), "Link-Local (fe80::/10)");

  const pUla = domain.parseIPv6("fd00:1234::1");
  assert.equal(domain.classifyIPv6(pUla), "Unique Local (ULA fc00::/7)");

  const pGua = domain.parseIPv6("2001:db8:acad:1::10");
  assert.equal(domain.classifyIPv6(pGua), "Documentation (2001:db8::/32)");

  // 2. IPv6 Subnet Calculation
  const sub64 = domain.computeIPv6Subnet("2001:db8:acad:1::55", 64);
  assert.ok(sub64);
  assert.equal(sub64.prefix, 64);
  assert.equal(sub64.networkStr, "2001:db8:acad:1::");
  assert.equal(sub64.firstHost, "2001:db8:acad:1::");
  assert.equal(sub64.lastHost, "2001:db8:acad:1:ffff:ffff:ffff:ffff");
  assert.equal(sub64.hostBits, 64);

  const sub127 = domain.computeIPv6Subnet("2001:db8::2", 127);
  assert.ok(sub127);
  assert.equal(sub127.networkStr, "2001:db8::2");
  assert.equal(sub127.lastHost, "2001:db8::3");

  // 3. EUI-64 Generation
  const euiRes = domain.eui64("00:1A:2B:3C:4D:5E", "2001:db8:1::/64");
  assert.equal(euiRes.ok, true);
  assert.equal(euiRes.interfaceId, "021a:2bff:fe3c:4d5e");
  assert.equal(euiRes.fullIpv6, "2001:db8:1:0:21a:2bff:fe3c:4d5e");
  assert.equal(euiRes.linkLocal, "fe80::21a:2bff:fe3c:4d5e");

  // Invalid MAC
  const invalidMac = domain.eui64("123-bad-mac");
  assert.equal(invalidMac.ok, false);
});

test("IPAM Visual Subnet Allocation Map & Fragmentation Analysis", () => {
  const { ctx } = loadFrontendContext();
  const domain = ctx.InfraApp.domain;

  const subnets = [
    { id: "s1", name: "Production Servers", cidr: "10.0.0.0/26", vlanId: 10 },
    { id: "s2", name: "Management DMZ", cidr: "10.0.0.128/27", vlanId: 20 }
  ];

  const map = domain.generateSubnetAllocationMap("10.0.0.0/24", subnets);
  assert.ok(map);
  assert.equal(map.parentCidr, "10.0.0.0/24");
  assert.equal(map.totalHosts, 256);
  assert.equal(map.allocatedHosts, 96);
  assert.equal(map.freeHosts, 160);
  assert.equal(map.utilizationPct, 38);
  assert.equal(map.blocks.length, 4);

  // Check sequence: s1 (64) -> Free (64) -> s2 (32) -> Free (96)
  assert.equal(map.blocks[0].type, "allocated");
  assert.equal(map.blocks[0].startIp, "10.0.0.0");
  assert.equal(map.blocks[0].endIp, "10.0.0.63");

  assert.equal(map.blocks[1].type, "free");
  assert.equal(map.blocks[1].startIp, "10.0.0.64");
  assert.equal(map.blocks[1].endIp, "10.0.0.127");

  assert.equal(map.blocks[2].type, "allocated");
  assert.equal(map.blocks[2].startIp, "10.0.0.128");
  assert.equal(map.blocks[2].endIp, "10.0.0.159");

  assert.equal(map.blocks[3].type, "free");
  assert.equal(map.blocks[3].startIp, "10.0.0.160");
  assert.equal(map.blocks[3].endIp, "10.0.0.255");
});

test("IPAM Speed Subnetting Challenge Generator & Answer Validation", () => {
  const { ctx } = loadFrontendContext();
  const domain = ctx.InfraApp.domain;

  const chEasy = domain.generateSubnetChallenge("easy", 0);
  assert.ok(chEasy);
  assert.equal(chEasy.difficulty, "easy");
  assert.equal(chEasy.options.length, 4);
  assert.ok(chEasy.options.includes(chEasy.answer));

  // Correct answer validation
  const vCorrect = domain.validateSubnetAnswer(chEasy, chEasy.answer);
  assert.equal(vCorrect.correct, true);
  assert.ok(vCorrect.points > 0);
  assert.ok(vCorrect.explanation);
  assert.ok(vCorrect.explanationAr);

  // Wrong answer validation
  const vWrong = domain.validateSubnetAnswer(chEasy, "999.999.999.999");
  assert.equal(vWrong.correct, false);
  assert.equal(vWrong.points, 0);
});
