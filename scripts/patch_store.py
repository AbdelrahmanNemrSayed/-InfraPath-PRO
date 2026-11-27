import sys
from pathlib import Path

filepath = Path('F:/Infrastructure-Roadmap/js/store.js')
text = filepath.read_text(encoding='utf-8')

# 1. Update IDB_VERSION and IDB_STORES
old_stores = '''  const IDB_NAME = "InfraPathProDB";
  const IDB_VERSION = 3;
  const IDB_STORES = [
    "settings", "tasks", "projects", "labs", "subjects", "notes",
    "certifications", "resources", "meta",
    "ipam_address_spaces", "ipam_networks", "ipam_vlans", "ipam_addresses", "ipam_devices", "sync_queue"
  ];'''

new_stores = '''  const IDB_NAME = "InfraPathProDB";
  const IDB_VERSION = 4;
  const IDB_STORES = [
    "settings", "tasks", "projects", "labs", "subjects", "notes",
    "certifications", "resources", "meta",
    "ipam_address_spaces", "ipam_networks", "ipam_vlans", "ipam_addresses", "ipam_devices", "sync_queue",
    "topologies", "exam_attempts", "workspaces"
  ];'''

if old_stores in text:
    text = text.replace(old_stores, new_stores, 1)
    print("Updated IDB_STORES and IDB_VERSION.")
else:
    print("Could not find old_stores!")

# 2. Update createInitialState
old_init_state_end = '''      skills: clone(seed.skills || {
        Networking: 20,
        RoutingSwitching: 15,
        LinuxAdministration: 10,
        SecurityFirewalls: 10,
        ActiveDirectory: 15,
        VirtualizationStorage: 10,
        AutomationScripting: 5,
        MonitoringTroubleshooting: 15
      }),
      recent: [],
      ipamAddressSpaces: initialIpamAddressSpaces(),
      ipamVlans: initialIpamVlans(),
      ipamNetworks: initialIpamNetworks(),
      ipamAddresses: initialIpamAddresses(),
      ipamDevices: initialIpamDevices()
    };'''

new_init_state_end = '''      skills: clone(seed.skills || {
        Networking: 20,
        RoutingSwitching: 15,
        LinuxAdministration: 10,
        SecurityFirewalls: 10,
        ActiveDirectory: 15,
        VirtualizationStorage: 10,
        AutomationScripting: 5,
        MonitoringTroubleshooting: 15
      }),
      recent: [],
      ipamAddressSpaces: initialIpamAddressSpaces(),
      ipamVlans: initialIpamVlans(),
      ipamNetworks: initialIpamNetworks(),
      ipamAddresses: initialIpamAddresses(),
      ipamDevices: initialIpamDevices(),
      topologies: [
        {
          id: "topo-core-edge",
          name: "Core Edge Topology",
          description: "Enterprise Border Router and Core Switch with Server Farm",
          layoutData: {
            nodes: [
              { id: "node-r1", name: "Edge-R1", type: "router", ip: "192.168.10.1", x: 180, y: 160 },
              { id: "node-sw1", name: "Core-SW1", type: "switch", ip: "192.168.10.2", x: 380, y: 160 },
              { id: "node-fw1", name: "FW01-Edge", type: "firewall", ip: "192.168.10.254", x: 180, y: 320 },
              { id: "node-srv1", name: "DC01-Corp", type: "server", ip: "10.10.30.10", x: 380, y: 320 },
              { id: "node-pc1", name: "Admin-WS", type: "pc", ip: "192.168.10.50", x: 560, y: 240 }
            ],
            links: [
              { id: "l1", source: "node-r1", target: "node-sw1", sourceInterface: "Gi0/0", targetInterface: "Gi0/1", vlan: "10" },
              { id: "l2", source: "node-r1", target: "node-fw1", sourceInterface: "Gi0/2", targetInterface: "port1", vlan: "99" },
              { id: "l3", source: "node-sw1", target: "node-srv1", sourceInterface: "Gi0/10", targetInterface: "eth0", vlan: "30" },
              { id: "l4", source: "node-sw1", target: "node-pc1", sourceInterface: "Fa0/5", targetInterface: "eth0", vlan: "10" }
            ]
          },
          updatedAt: todayStr
        }
      ],
      examAttempts: [],
      workspaces: [
        { id: "ws-personal", name: "Personal Workspace", slug: "personal", role: "owner", isDefault: true }
      ],
      activeWorkspaceId: "ws-personal"
    };'''

if old_init_state_end in text:
    text = text.replace(old_init_state_end, new_init_state_end, 1)
    print("Updated createInitialState.")
else:
    print("Could not find old_init_state_end!")

# 3. Update normalizeState
old_norm_end = '''      ipamDevices: Array.isArray(raw.ipamDevices) ? raw.ipamDevices.slice(0, 500).map(d => ({
        id: clampStr(d.id || uid("dev"), 80),
        hostname: clampStr(d.hostname || "", 120),
        type: ["Router", "Switch", "Firewall", "Server", "Workstation", "Access Point", "Other"].includes(d.type) ? d.type : "Other",
        vendor: clampStr(d.vendor || "", 100),
        model: clampStr(d.model || "", 100),
        location: clampStr(d.location || "", 120),
        description: clampStr(d.description || "", 500),
        interfaces: Array.isArray(d.interfaces) ? d.interfaces.slice(0, 48).map(i => ({
          id: clampStr(i.id || uid("if"), 80),
          name: clampStr(i.name || "eth0", 60),
          mac: clampStr(i.mac || "", 40),
          vlanId: clampStr(i.vlanId || "", 80),
          ipAddresses: Array.isArray(i.ipAddresses) ? i.ipAddresses.map(ip => clampStr(ip, 40)) : []
        })) : []
      })) : (Array.isArray(raw.ipam_devices) ? raw.ipam_devices : base.ipamDevices)
    };'''

new_norm_end = '''      ipamDevices: Array.isArray(raw.ipamDevices) ? raw.ipamDevices.slice(0, 500).map(d => ({
        id: clampStr(d.id || uid("dev"), 80),
        hostname: clampStr(d.hostname || "", 120),
        type: ["Router", "Switch", "Firewall", "Server", "Workstation", "Access Point", "Other"].includes(d.type) ? d.type : "Other",
        vendor: clampStr(d.vendor || "", 100),
        model: clampStr(d.model || "", 100),
        location: clampStr(d.location || "", 120),
        description: clampStr(d.description || "", 500),
        interfaces: Array.isArray(d.interfaces) ? d.interfaces.slice(0, 48).map(i => ({
          id: clampStr(i.id || uid("if"), 80),
          name: clampStr(i.name || "eth0", 60),
          mac: clampStr(i.mac || "", 40),
          vlanId: clampStr(i.vlanId || "", 80),
          ipAddresses: Array.isArray(i.ipAddresses) ? i.ipAddresses.map(ip => clampStr(ip, 40)) : []
        })) : []
      })) : (Array.isArray(raw.ipam_devices) ? raw.ipam_devices : base.ipamDevices),
      topologies: Array.isArray(raw.topologies) ? raw.topologies.slice(0, 100).map(t => ({
        id: clampStr(t.id || uid("topo"), 80),
        name: clampStr(t.name || "Untitled Topology", 150),
        description: clampStr(t.description || "", 500),
        layoutData: (t.layoutData && typeof t.layoutData === "object") ? t.layoutData : { nodes: [], links: [] },
        updatedAt: clampStr(t.updatedAt || localIso(), 40),
        vectorClock: (t.vectorClock && typeof t.vectorClock === "object") ? t.vectorClock : {}
      })) : (base.topologies || []),
      examAttempts: Array.isArray(raw.examAttempts) ? raw.examAttempts.slice(0, 500).map(a => ({
        id: clampStr(a.id || uid("attempt"), 80),
        examKey: clampStr(a.examKey || "CCNA", 40),
        examTitle: clampStr(a.examTitle || "", 150),
        mode: a.mode === "timed" ? "timed" : "study",
        score: Math.max(0, Math.min(100, Number(a.score) || 0)),
        passed: Boolean(a.passed),
        durationSeconds: Math.max(0, Number(a.durationSeconds) || 0),
        date: /^\\d{4}-\\d{2}-\\d{2}/.test(String(a.date || "")) ? clampStr(a.date, 30) : localIso(),
        totalQuestions: Number(a.totalQuestions) || 0,
        correctCount: Number(a.correctCount) || 0,
        domainBreakdown: (a.domainBreakdown && typeof a.domainBreakdown === "object") ? a.domainBreakdown : {}
      })) : [],
      workspaces: Array.isArray(raw.workspaces) && raw.workspaces.length ? raw.workspaces.slice(0, 20).map(w => ({
        id: clampStr(w.id || "ws-personal", 80),
        name: clampStr(w.name || "Personal Workspace", 100),
        slug: clampStr(w.slug || "personal", 80),
        role: ["owner", "admin", "member", "viewer"].includes(w.role) ? w.role : "owner",
        isDefault: Boolean(w.isDefault)
      })) : [{ id: "ws-personal", name: "Personal Workspace", slug: "personal", role: "owner", isDefault: true }],
      activeWorkspaceId: clampStr(raw.activeWorkspaceId || "ws-personal", 80)
    };'''

if old_norm_end in text:
    text = text.replace(old_norm_end, new_norm_end, 1)
    print("Updated normalizeState.")
else:
    print("Could not find old_norm_end!")

# 4. Update assembleStateFromStores
old_assemble = '''      ipamAddressSpaces: results.ipam_address_spaces || [],
      ipamVlans: results.ipam_vlans || [],
      ipamNetworks: results.ipam_networks || [],
      ipamAddresses: results.ipam_addresses || [],
      ipamDevices: results.ipam_devices || [],'''

new_assemble = '''      ipamAddressSpaces: results.ipam_address_spaces || [],
      ipamVlans: results.ipam_vlans || [],
      ipamNetworks: results.ipam_networks || [],
      ipamAddresses: results.ipam_addresses || [],
      ipamDevices: results.ipam_devices || [],
      topologies: results.topologies || [],
      examAttempts: results.exam_attempts || [],
      workspaces: results.workspaces || [],
      activeWorkspaceId: metaMap.activeWorkspaceId || "ws-personal",'''

if old_assemble in text:
    text = text.replace(old_assemble, new_assemble, 1)
    print("Updated assembleStateFromStores.")
else:
    print("Could not find old_assemble!")

# 5. Update saveStateToIDB stores
old_stores_save = '''          const stores = [
            "settings", "tasks", "projects", "labs", "subjects", "notes",
            "certifications", "resources", "meta",
            "ipam_address_spaces", "ipam_vlans", "ipam_networks", "ipam_addresses", "ipam_devices"
          ];'''

new_stores_save = '''          const stores = [
            "settings", "tasks", "projects", "labs", "subjects", "notes",
            "certifications", "resources", "meta",
            "ipam_address_spaces", "ipam_vlans", "ipam_networks", "ipam_addresses", "ipam_devices",
            "topologies", "exam_attempts", "workspaces"
          ];'''

if old_stores_save in text:
    text = text.replace(old_stores_save, new_stores_save, 1)
    print("Updated saveStateToIDB stores.")
else:
    print("Could not find old_stores_save!")

# 6. Update saveStateToIDB transaction put
old_tx_puts = '''          putList(tx, "ipam_addresses", norm.ipamAddresses);
          putList(tx, "ipam_devices", norm.ipamDevices);'''

new_tx_puts = '''          putList(tx, "ipam_addresses", norm.ipamAddresses);
          putList(tx, "ipam_devices", norm.ipamDevices);
          putList(tx, "topologies", norm.topologies || []);
          putList(tx, "exam_attempts", norm.examAttempts || []);
          putList(tx, "workspaces", norm.workspaces || []);'''

if old_tx_puts in text:
    text = text.replace(old_tx_puts, new_tx_puts, 1)
    print("Updated saveStateToIDB putList.")
else:
    print("Could not find old_tx_puts!")

filepath.write_text(text, encoding='utf-8')
print("Successfully patched js/store.js!")
