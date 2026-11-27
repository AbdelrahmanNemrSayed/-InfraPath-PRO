import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis;
globalThis.InfraApp = {};

await import("../js/domain.js");
const domain = globalThis.InfraApp.domain;

test("Firewall Rule Engine - Evaluates first-match policy decisions and implicit deny", () => {
  const samplePolicy = [
    { id: "r1", name: "Allow HTTP to Web DMZ", action: "PERMIT", protocol: "TCP", srcCidr: "any", dstCidr: "192.168.10.0/24", dstPort: "80,443", enabled: true },
    { id: "r2", name: "Block SSH from Public", action: "DENY", protocol: "TCP", srcCidr: "any", dstCidr: "any", dstPort: 22, enabled: true },
    { id: "r3", name: "Allow DNS to Domain Controller", action: "PERMIT", protocol: "UDP", srcCidr: "any", dstCidr: "10.10.30.10", dstPort: 53, enabled: true }
  ];

  // Test 1: Web traffic to 192.168.10.50:443 should match Rule 1 and PERMIT
  const dec1 = domain.simulateFirewallDecision({
    srcIp: "203.0.113.5",
    dstIp: "192.168.10.50",
    protocol: "TCP",
    dstPort: 443
  }, samplePolicy);
  assert.equal(dec1.action, "PERMIT");
  assert.equal(dec1.ruleIndex, 0);

  // Test 2: SSH traffic to server should match Rule 2 and DENY
  const dec2 = domain.simulateFirewallDecision({
    srcIp: "203.0.113.99",
    dstIp: "192.168.10.50",
    protocol: "TCP",
    dstPort: 22
  }, samplePolicy);
  assert.equal(dec2.action, "DENY");
  assert.equal(dec2.ruleIndex, 1);

  // Test 3: Unmatched random traffic (e.g. TCP port 8080) should hit Implicit Deny
  const dec3 = domain.simulateFirewallDecision({
    srcIp: "172.16.1.1",
    dstIp: "10.10.30.10",
    protocol: "TCP",
    dstPort: 8080
  }, samplePolicy);
  assert.equal(dec3.action, "DENY");
  assert.equal(dec3.ruleIndex, -1);
  assert.match(dec3.reason, /Implicit Deny/i);
});

test("Firewall Policy Auditor - Identifies shadowed and redundant rule anomalies", () => {
  const policyWithAnomalies = [
    { id: "r1", name: "Block all from untrusted net", action: "DENY", protocol: "ANY", srcCidr: "192.168.100.0/24", dstCidr: "any", dstPort: "any", enabled: true },
    { id: "r2", name: "Allow Web from untrusted host (SHADOWED)", action: "PERMIT", protocol: "TCP", srcCidr: "192.168.100.50", dstCidr: "any", dstPort: 80, enabled: true },
    { id: "r3", name: "Block SSH from untrusted subnet (REDUNDANT)", action: "DENY", protocol: "TCP", srcCidr: "192.168.100.0/24", dstCidr: "any", dstPort: 22, enabled: true }
  ];

  const audit = domain.auditFirewallPolicyShadowing(policyWithAnomalies);
  assert.equal(audit.anomaliesCount, 2);
  assert.equal(audit.shadowedRules.length, 1);
  assert.equal(audit.redundantRules.length, 1);

  assert.equal(audit.shadowedRules[0].rule.id, "r2");
  assert.equal(audit.redundantRules[0].rule.id, "r3");
});

test("Device Config Security Auditor - Scores and diagnoses Cisco IOS configuration vulnerabilities", () => {
  const insecureConfig = `
hostname Core-R1
!
enable password cisco123
no service password-encryption
!
ip http server
!
snmp-server community public RO
!
line vty 0 4
 transport input telnet
 login
!
end
  `;

  const auditInsecure = domain.auditDeviceConfig(insecureConfig, "cisco_ios");
  assert.ok(auditInsecure.score < 50, "Insecure configuration must have score < 50");
  assert.equal(auditInsecure.grade, "F");
  assert.ok(auditInsecure.failCount >= 4);

  const hardenedConfig = `
hostname Core-R1
!
enable secret 9 $9$XyZ1234567890abcdef
service password-encryption
!
aaa new-model
aaa authentication login default local
!
no ip http server
ip http secure-server
ip ssh version 2
!
ntp server 10.10.10.1
logging host 10.10.10.50
!
banner motd ^C Authorized Access Only ^C
!
ip access-list standard VTY-ADMIN
 permit 10.10.10.0 0.0.0.255
!
line vty 0 4
 transport input ssh
 access-class VTY-ADMIN in
 login local
!
end
  `;

  const auditHardened = domain.auditDeviceConfig(hardenedConfig, "cisco_ios");
  assert.ok(auditHardened.score >= 85, "Hardened config score should be >= 85");
  assert.ok(["A", "B"].includes(auditHardened.grade));
  assert.equal(auditHardened.failCount, 0);
});
