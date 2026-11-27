import test from "node:test";
import assert from "node:assert/strict";

globalThis.window = globalThis;
globalThis.InfraApp = {};

await import("../js/domain.js");
const domain = globalThis.InfraApp.domain;

test("ThinkPad P50 Lab Sizing - Allocates RAM within 11.5 GB limit and preserves 4.5 GB Host OS reservation", () => {
  const safeSelection = ["dc-primary", "firewall-vm", "linux-server"];
  const budget = domain.calculateP50LabBudget(safeSelection, 16);

  assert.equal(budget.hostRamGb, 16);
  assert.equal(budget.hostReservedRamGb, 4.5);
  assert.equal(budget.maxLabRamGb, 11.5);
  assert.equal(budget.allocatedRamGb, 5.0); // 2 + 1 + 2
  assert.equal(budget.remainingLabRamGb, 6.5);
  assert.equal(budget.isSafe, true);
  assert.equal(budget.warning, null);
  assert.equal(budget.vms.length, 3);
});

test("ThinkPad P50 Lab Sizing - Emits safety warning when combined VMs exceed 11.5 GB ceiling", () => {
  // Heavy configuration: DC1 (2GB) + DC2 (2GB) + Win Client (3.5GB) + Linux (2GB) + Monitoring (1.5GB) + File Server (1.5GB) = 12.5GB > 11.5GB
  const heavySelection = ["dc-primary", "dc-secondary", "win-client", "linux-server", "monitoring-app", "file-server"];
  const budget = domain.calculateP50LabBudget(heavySelection, 16);

  assert.equal(budget.allocatedRamGb, 12.5);
  assert.equal(budget.isSafe, false);
  assert.match(budget.warning, /Exceeds ThinkPad P50 safe ceiling/i);
});

test("Hyper-V Lab Script Generator - Produces valid elevated PowerShell provisioning script", () => {
  const plan = domain.calculateP50LabBudget(["dc-primary", "firewall-vm"], 16);
  const script = domain.generateHyperVLabScript(plan, {
    switchName: "P50-Lab-Switch",
    natSubnet: "10.0.100.0/24",
    gatewayIp: "10.0.100.1"
  });

  assert.match(script, /#Requires -RunAsAdministrator/);
  assert.match(script, /New-VMSwitch -Name "P50-Lab-Switch" -SwitchType Internal/);
  assert.match(script, /New-NetNat -Name "InfraLab-NAT" -InternalIPInterfaceAddressPrefix "10\.0\.100\.0\/24"/);
  assert.match(script, /New-VM -Name "DC01" -Generation 2/);
  assert.match(script, /Set-VMMemory -VMName "DC01" -DynamicMemoryEnabled \$true/);
  assert.match(script, /New-VM -Name "FW01" -Generation 2/);
});
