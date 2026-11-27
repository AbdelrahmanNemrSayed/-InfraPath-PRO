(function (root) {
  "use strict";

  root.InfraApp = root.InfraApp || {};

  const STORAGE_KEY = "infraPathPro.v1";
  const AUTO_BACKUP_KEY = "infraPathPro.v1.autobackup";
  const SESSION_KEY_STORAGE = "infraPathPro.geminiSessionKey";
  const STORAGE_ENGINE_KEY = "infraPathPro.storage_engine";
  const STORAGE_MIGRATED_KEY = "infraPathPro.storage_migrated";
  const PRE_MIGRATION_BACKUP_KEY = "infraPathPro.v1.pre_migration_backup";
  const PRE_RESTORE_BACKUP_KEY = "infraPathPro.v2.pre_restore_backup";
  const MAX_IMPORT_BYTES = 2 * 1024 * 1024; // 2 MB
  const IDB_NAME = "InfraPathProDB";
  const IDB_VERSION = 4;
  const IDB_STORES = [
    "settings", "tasks", "projects", "labs", "subjects", "notes",
    "certifications", "resources", "meta",
    "ipam_address_spaces", "ipam_networks", "ipam_vlans", "ipam_addresses", "ipam_devices", "sync_queue",
    "topologies", "exam_attempts", "workspaces"
  ];

  // Pluggable storage adapter (browser localStorage/sessionStorage or in-memory fallback for tests/private mode)
  const memLocal = new Map();
  const memSession = new Map();

  const adapter = {
    getLocal(key) {
      try {
        if (typeof localStorage !== "undefined") return localStorage.getItem(key);
      } catch (_) {}
      return memLocal.has(key) ? memLocal.get(key) : null;
    },
    setLocal(key, val) {
      try {
        if (typeof localStorage !== "undefined") {
          localStorage.setItem(key, val);
          return true;
        }
      } catch (_) {
        return false;
      }
      memLocal.set(key, val);
      return true;
    },
    getSession(key) {
      try {
        if (typeof sessionStorage !== "undefined") return sessionStorage.getItem(key);
      } catch (_) {}
      return memSession.has(key) ? memSession.get(key) : null;
    },
    setSession(key, val) {
      try {
        if (typeof sessionStorage !== "undefined") {
          if (val) sessionStorage.setItem(key, val);
          else sessionStorage.removeItem(key);
          return true;
        }
      } catch (_) {}
      if (val) memSession.set(key, val);
      else memSession.delete(key);
      return true;
    },
    removeLocal(key) {
      try {
        if (typeof localStorage !== "undefined") {
          localStorage.removeItem(key);
          return true;
        }
      } catch (_) {}
      memLocal.delete(key);
      return true;
    }
  };

  function getUtils() { return root.InfraApp.i18n; }
  function getSeedData(override) { return override || root.InfraData || { roadmap: [], projects: [], labs: [], resources: [], certifications: [] }; }

  function initialTasks() {
    const { localIso } = getUtils();
    const todayStr = localIso();
    const categories = ["Networking", "Theory", "Lab", "Revision"];
    const titles = [
      "Review today's networking objective",
      "Complete a 40-minute practical lab",
      "Troubleshoot one connectivity scenario",
      "Document commands and observations"
    ];
    return titles.map((title, i) => ({
      id: "demo-" + i,
      title,
      description: "A realistic learning block based on the daily study routine.",
      date: todayStr,
      duration: i === 1 ? 40 : i === 2 ? 30 : i === 3 ? 20 : 30,
      category: categories[i],
      priority: i === 1 ? "High" : "Medium",
      status: i < 1 ? "In progress" : "Pending",
      notes: "",
      demo: true
    }));
  }

  function initialSubjects() {
    const { localIso } = getUtils();
    const todayStr = localIso();
    return [
      {
        id: "subj-net-1",
        name: "Networking Fundamentals & Subnetting",
        category: "IT & Networking",
        description: "Core OSI/TCP-IP concepts, transport protocols, and IPv4 CIDR/VLSM calculations for enterprise infrastructure.",
        objectives: [
          "Compare TCP reliability mechanisms vs UDP low-latency behavior",
          "Calculate IPv4 network IDs, broadcast addresses, and subnet splits accurately",
          "Document verification commands for Packet Tracer and Cisco IOS labs"
        ],
        technicalExplanations: "TCP uses a 3-way handshake (SYN, SYN-ACK, ACK), sequence numbers, and sliding window flow control. UDP sends connectionless datagrams suited for DNS, DHCP, and VoIP.",
        codeExamples: "```text\n/24 = 255.255.255.0 (254 hosts)\n/26 = 255.255.255.192 (62 hosts)\n/30 = 255.255.255.252 (2 hosts)\n```",
        practicalExercises: "Split 192.168.10.0/24 into 4 equal /26 VLAN subnets and verify inter-VLAN reachability in Packet Tracer.",
        takeaways: "Always allocate point-to-point router links as /30 or /31 (RFC 3021) to conserve IP space.",
        questions: "When should OSPF area segmentation be introduced in a multi-building campus?",
        resources: "Cisco Networking Academy — https://www.netacad.com/",
        tags: ["Networking", "OSI", "Subnetting"],
        status: "In progress",
        priority: "High",
        progress: 35,
        createdAt: todayStr,
        updatedAt: todayStr,
        notion: { pageId: "", url: "", syncStatus: "Pending", lastSyncedAt: "", lastError: "", contentHash: "" }
      },
      {
        id: "subj-win-1",
        name: "Windows & PowerShell Diagnostics",
        category: "Programming & Development",
        description: "Essential Windows Server & workstation network troubleshooting workflows using PowerShell cmdlets.",
        objectives: [
          "Automate TCP port, DNS, and route verification with PowerShell",
          "Capture repeatable diagnostic baselines during incident triage"
        ],
        technicalExplanations: "Modern PowerShell NetTCPIP and DnsClient modules return structured objects that can be filtered, exported to CSV, and reused in scripts.",
        codeExamples: "```powershell\nGet-NetIPConfiguration\nTest-NetConnection 1.1.1.1 -Port 443\nResolve-DnsName example.com\n```",
        practicalExercises: "Write a 5-line PowerShell health-check script that tests default gateway, DNS resolution, and AD port 389.",
        takeaways: "Prefer Test-NetConnection and Resolve-DnsName over legacy ping/nslookup when automating checks.",
        questions: "How to run remote network checks cleanly over WinRM in a domain environment?",
        resources: "Microsoft Learn PowerShell Docs — https://learn.microsoft.com/powershell/",
        tags: ["PowerShell", "Windows", "Troubleshooting"],
        status: "In progress",
        priority: "Medium",
        progress: 25,
        createdAt: todayStr,
        updatedAt: todayStr,
        notion: { pageId: "", url: "", syncStatus: "Pending", lastSyncedAt: "", lastError: "", contentHash: "" }
      }
    ];
  }

  function initialIpamSpaces() {
    return [
      { id: "sp-corp", name: "Corporate Network", description: "Production enterprise routing domain", vrf: "default", ipVersion: "ipv4" },
      { id: "sp-lab", name: "ThinkPad Lab Sandbox", description: "Isolated Hyper-V / EVE-NG virtual sandbox", vrf: "vrf-lab", ipVersion: "ipv4" }
    ];
  }

  function initialIpamVlans() {
    return [
      { id: "vlan-10", vlanId: 10, name: "Management", addressSpaceId: "sp-corp", purpose: "Network device OOB & management", status: "Active" },
      { id: "vlan-20", vlanId: 20, name: "Corporate Data", addressSpaceId: "sp-corp", purpose: "Employee workstations and endpoints", status: "Active" },
      { id: "vlan-30", vlanId: 30, name: "Servers & Services", addressSpaceId: "sp-corp", purpose: "Active Directory, DNS, DHCP, Infrastructure", status: "Active" },
      { id: "vlan-50", vlanId: 50, name: "Lab Sandbox", addressSpaceId: "sp-lab", purpose: "ThinkPad P50 virtual lab isolation", status: "Active" }
    ];
  }

  function initialIpamNetworks() {
    return [
      { id: "net-corp-mgmt", name: "Management Subnet", cidr: "10.10.10.0/24", addressSpaceId: "sp-corp", vlanId: "vlan-10", gateway: "10.10.10.1", dhcpStart: "10.10.10.100", dhcpEnd: "10.10.10.200", dnsServers: "10.10.30.10, 10.10.30.11", location: "HQ Datacenter", description: "Switch and router management interfaces", status: "Active" },
      { id: "net-corp-data", name: "Workstation Data", cidr: "10.10.20.0/24", addressSpaceId: "sp-corp", vlanId: "vlan-20", gateway: "10.10.20.1", dhcpStart: "10.10.20.50", dhcpEnd: "10.10.20.250", dnsServers: "10.10.30.10, 10.10.30.11", location: "HQ Floor 2", description: "Corporate client access pool", status: "Active" },
      { id: "net-corp-servers", name: "Server Farm", cidr: "10.10.30.0/24", addressSpaceId: "sp-corp", vlanId: "vlan-30", gateway: "10.10.30.1", dhcpStart: "", dhcpEnd: "", dnsServers: "10.10.30.10, 1.1.1.1", location: "HQ Server Room", description: "Domain Controllers & Core Services", status: "Active" },
      { id: "net-lab-main", name: "Lab P50 Sandbox", cidr: "192.168.100.0/24", addressSpaceId: "sp-lab", vlanId: "vlan-50", gateway: "192.168.100.1", dhcpStart: "192.168.100.100", dhcpEnd: "192.168.100.200", dnsServers: "8.8.8.8", location: "Lenovo ThinkPad P50", description: "Hyper-V / VMware virtual switch subnet", status: "Active" }
    ];
  }

  function initialIpamAddresses(todayStr) {
    return [
      { id: "ip-1", ip: "10.10.10.1", networkId: "net-corp-mgmt", status: "Assigned", hostname: "core-sw01", deviceId: "dev-core-sw", interfaceId: "if-vlan10", mac: "00:1A:2B:3C:4D:01", description: "Default Gateway / Core Switch SVI", date: todayStr },
      { id: "ip-2", ip: "10.10.30.10", networkId: "net-corp-servers", status: "Assigned", hostname: "dc01.corp.local", deviceId: "dev-dc01", interfaceId: "if-eth0", mac: "00:50:56:A1:B2:01", description: "Primary Domain Controller & DNS", date: todayStr },
      { id: "ip-3", ip: "10.10.30.11", networkId: "net-corp-servers", status: "Assigned", hostname: "dc02.corp.local", deviceId: "dev-dc02", interfaceId: "if-eth0", mac: "00:50:56:A1:B2:02", description: "Secondary Domain Controller & DNS", date: todayStr },
      { id: "ip-4", ip: "10.10.10.254", networkId: "net-corp-mgmt", status: "Reserved", hostname: "fw01-ha", deviceId: "dev-fw01", interfaceId: "if-mgmt", mac: "00:09:0F:09:12:34", description: "FortiGate HA Management VIP", date: todayStr }
    ];
  }

  function initialIpamDevices() {
    return [
      { id: "dev-core-sw", hostname: "core-sw01", type: "Switch", vendor: "Cisco", model: "Catalyst 3850", location: "HQ Rack 1", description: "Core L3 Switch with OSPF routing", interfaces: [{ id: "if-vlan10", name: "Vlan10", mac: "00:1A:2B:3C:4D:01", vlanId: "vlan-10", ipAddresses: ["10.10.10.1"] }] },
      { id: "dev-dc01", hostname: "dc01.corp.local", type: "Server", vendor: "Microsoft / Hyper-V", model: "Windows Server 2022", location: "HQ Server Room", description: "Active Directory DS, DNS, DHCP Server", interfaces: [{ id: "if-eth0", name: "vEthernet (LAN)", mac: "00:50:56:A1:B2:01", vlanId: "vlan-30", ipAddresses: ["10.10.30.10"] }] },
      { id: "dev-fw01", hostname: "fw01-ha", type: "Firewall", vendor: "Fortinet", model: "FortiGate 60F", location: "HQ Edge", description: "Edge Firewall & IPsec Gateway", interfaces: [{ id: "if-mgmt", name: "mgmt", mac: "00:09:0F:09:12:34", vlanId: "vlan-10", ipAddresses: ["10.10.10.254"] }] }
    ];
  }

  function initialServerRacks() {
    return [
      {
        id: "rack-dc1-01",
        name: "Rack DC1-A01 (Core & Virtualization)",
        location: "Primary Datacenter - Row A",
        totalUnits: 42,
        maxPowerWatts: 6000,
        notes: "Production Server & Core Switching Cabinet"
      },
      {
        id: "rack-dc1-02",
        name: "Rack DC1-A02 (Storage & DMZ)",
        location: "Primary Datacenter - Row A",
        totalUnits: 42,
        maxPowerWatts: 5000,
        notes: "Storage SAN & DMZ Compute Cabinet"
      }
    ];
  }

  function initialCmdbAssets(todayStr) {
    return [
      {
        id: "asset-sw-core",
        assetTag: "TAG-NET-001",
        serialNumber: "FCW2145A0BC",
        name: "core-sw01.corp.local",
        type: "Switch",
        status: "Operational",
        vendor: "Cisco Systems",
        model: "Catalyst 3850-48P-L",
        location: "Primary Datacenter - Row A",
        rackId: "rack-dc1-01",
        rackUnit: 41,
        rackHeight: 1,
        powerWatts: 350,
        ipAddress: "10.10.10.1",
        macAddress: "00:1A:2B:3C:4D:01",
        owner: "Network Operations",
        purchaseDate: "2024-01-15",
        warrantyExpiry: "2028-12-31",
        notes: "Core L3 Switch running OSPF and HSRP for VLANs 10, 20, 30",
        dependencies: ["asset-ups-01"]
      },
      {
        id: "asset-fw-01",
        assetTag: "TAG-SEC-001",
        serialNumber: "FG100FTK21008892",
        name: "fw01-ha.corp.local",
        type: "Firewall",
        status: "Operational",
        vendor: "Fortinet",
        model: "FortiGate 100F",
        location: "Primary Datacenter - Row A",
        rackId: "rack-dc1-01",
        rackUnit: 40,
        rackHeight: 1,
        powerWatts: 150,
        ipAddress: "10.10.10.254",
        macAddress: "00:09:0F:09:12:34",
        owner: "Security Ops",
        purchaseDate: "2024-02-01",
        warrantyExpiry: "2027-06-30",
        notes: "Edge Firewall with active IPS, Antivirus, and IPsec VPN tunnels",
        dependencies: ["asset-sw-core", "asset-ups-01"]
      },
      {
        id: "asset-srv-r740-01",
        assetTag: "TAG-SRV-001",
        serialNumber: "8G2H9P2",
        name: "hv-host01.corp.local",
        type: "Server",
        status: "Operational",
        vendor: "Dell EMC",
        model: "PowerEdge R740 2U",
        location: "Primary Datacenter - Row A",
        rackId: "rack-dc1-01",
        rackUnit: 34,
        rackHeight: 2,
        powerWatts: 750,
        ipAddress: "10.10.20.10",
        macAddress: "00:50:56:A1:B2:01",
        owner: "Infrastructure Team",
        purchaseDate: "2023-09-10",
        warrantyExpiry: "2027-09-15",
        notes: "Hyper-V Clustered Node 1 hosting DC01 and FS01 VMs",
        dependencies: ["asset-sw-core", "asset-ups-01"]
      },
      {
        id: "asset-srv-r740-02",
        assetTag: "TAG-SRV-002",
        serialNumber: "8G2H9P3",
        name: "hv-host02.corp.local",
        type: "Server",
        status: "Operational",
        vendor: "Dell EMC",
        model: "PowerEdge R740 2U",
        location: "Primary Datacenter - Row A",
        rackId: "rack-dc1-01",
        rackUnit: 32,
        rackHeight: 2,
        powerWatts: 750,
        ipAddress: "10.10.20.11",
        macAddress: "00:50:56:A1:B2:02",
        owner: "Infrastructure Team",
        purchaseDate: "2023-09-10",
        warrantyExpiry: "2027-09-15",
        notes: "Hyper-V Clustered Node 2 hosting DC02 and SQL01 VMs",
        dependencies: ["asset-sw-core", "asset-ups-01"]
      },
      {
        id: "asset-san-synology",
        assetTag: "TAG-STO-001",
        serialNumber: "1980Q4R554210",
        name: "san-nas01.corp.local",
        type: "Storage",
        status: "Operational",
        vendor: "Synology",
        model: "RS3618xs 2U 12-Bay",
        location: "Primary Datacenter - Row A",
        rackId: "rack-dc1-01",
        rackUnit: 26,
        rackHeight: 2,
        powerWatts: 420,
        ipAddress: "10.10.40.5",
        macAddress: "00:11:32:8A:2B:99",
        owner: "Storage Operations",
        purchaseDate: "2023-11-20",
        warrantyExpiry: "2026-11-30",
        notes: "iSCSI SAN target for Hyper-V cluster and daily Veeam backups",
        dependencies: ["asset-sw-core", "asset-ups-01"]
      },
      {
        id: "asset-ups-01",
        assetTag: "TAG-PWR-001",
        serialNumber: "JS1842004419",
        name: "ups-dc1-a01",
        type: "UPS",
        status: "Operational",
        vendor: "APC by Schneider Electric",
        model: "Smart-UPS RT 5000VA 3U",
        location: "Primary Datacenter - Row A",
        rackId: "rack-dc1-01",
        rackUnit: 1,
        rackHeight: 3,
        powerWatts: 4500,
        ipAddress: "10.10.10.250",
        macAddress: "00:C0:B7:88:99:11",
        owner: "Facilities Team",
        purchaseDate: "2024-01-01",
        warrantyExpiry: "2029-01-01",
        notes: "Dual battery backup module supporting Rack DC1-A01 runtime ~45 minutes",
        dependencies: []
      }
    ];
  }

  function initialNocTargets() {
    return [
      { id: "noc-t1", name: "Core-R1 Gateway", ip: "192.168.10.1", port: 22, type: "router", status: "operational", latencies: [1.2, 1.4, 1.1, 1.3, 1.2], lastCheck: "Just now" },
      { id: "noc-t2", name: "Core-SW1 Backbone", ip: "192.168.10.2", port: 22, type: "switch", status: "operational", latencies: [0.8, 0.9, 0.8, 0.7, 0.8], lastCheck: "Just now" },
      { id: "noc-t3", name: "FW01-Edge FortiGate", ip: "192.168.10.254", port: 443, type: "firewall", status: "operational", latencies: [2.1, 2.5, 2.0, 2.3, 2.1], lastCheck: "Just now" },
      { id: "noc-t4", name: "DC01-Corp Domain Controller", ip: "10.10.30.10", port: 53, type: "server", status: "operational", latencies: [1.8, 1.9, 1.7, 2.0, 1.8], lastCheck: "Just now" },
      { id: "noc-t5", name: "Cloud VNet Gateway (Azure)", ip: "172.16.0.1", port: 443, type: "cloud", status: "operational", latencies: [14.2, 15.1, 14.8, 14.5, 14.6], lastCheck: "Just now" }
    ];
  }

  function initialNocIncidents() {
    return [
      { id: "inc-1", targetId: "noc-t3", targetName: "FW01-Edge FortiGate", title: "Brief latency spike during HA sync", severity: "warning", status: "resolved", time: "10:15:00", duration: "1m 20s" },
      { id: "inc-2", targetId: "noc-t4", targetName: "DC01-Corp Domain Controller", title: "DNS resolution service healthy", severity: "info", status: "resolved", time: "09:00:00", duration: "Active" }
    ];
  }

  function initialFirewallRules() {
    return [
      { id: "fw-01", name: "Allow Established & Related", action: "PERMIT", protocol: "ANY", srcCidr: "any", dstCidr: "any", dstPort: "any", enabled: true, description: "Stateful return traffic" },
      { id: "fw-02", name: "Permit Internal to Web DMZ (HTTP/HTTPS)", action: "PERMIT", protocol: "TCP", srcCidr: "192.168.10.0/24", dstCidr: "10.10.30.0/24", dstPort: "80,443", enabled: true, description: "Internal employee access to intranet" },
      { id: "fw-03", name: "Permit DNS to Domain Controllers", action: "PERMIT", protocol: "UDP", srcCidr: "192.168.0.0/16", dstCidr: "10.10.30.10", dstPort: "53", enabled: true, description: "Active Directory DNS queries" },
      { id: "fw-04", name: "Permit Management SSH from Admin Subnet", action: "PERMIT", protocol: "TCP", srcCidr: "192.168.10.0/28", dstCidr: "any", dstPort: "22", enabled: true, description: "Network engineers secure CLI access" },
      { id: "fw-05", name: "Block Public Telnet to all subnets", action: "DENY", protocol: "TCP", srcCidr: "any", dstCidr: "any", dstPort: "23", enabled: true, description: "Insecure plaintext protocol defense" },
      { id: "fw-06", name: "Permit Outbound Internet HTTP/HTTPS", action: "PERMIT", protocol: "TCP", srcCidr: "192.168.10.0/24", dstCidr: "any", dstPort: "80,443", enabled: true, description: "Standard web browsing" }
    ];
  }

  function initialServiceDeskTickets() {
    return [
      { id: "inc-01", number: "INC-201", title: "Core Switch Link Flapping between Building A & B", priority: "P1", category: "Network", status: "In progress", affectedSystem: "Core-SW1", assignedTo: "Ahmed (Network Lead)", createdAt: "2026-11-24T09:30:00", resolvedAt: null },
      { id: "inc-02", number: "INC-202", title: "Finance Department Cannot Access File Server FS01", priority: "P2", category: "Storage / Windows", status: "Open", affectedSystem: "FS01-FileServer", assignedTo: "Helpdesk Tier 2", createdAt: "2026-11-24T10:15:00", resolvedAt: null },
      { id: "inc-03", number: "INC-203", title: "New Employee Workstation Onboarding & Domain Join", priority: "P3", category: "Active Directory", status: "Resolved", affectedSystem: "DC01-Corp", assignedTo: "Helpdesk Tier 1", createdAt: "2026-11-23T08:00:00", resolvedAt: "2026-11-23T10:30:00" },
      { id: "inc-04", number: "INC-204", title: "Scheduled Firmware Update on Edge Firewall FW01", priority: "P4", category: "Security Maintenance", status: "Open", affectedSystem: "FW01-Edge", assignedTo: "Security Ops", createdAt: "2026-11-24T08:00:00", resolvedAt: null }
    ];
  }

  function initialSimulatorState() {
    return {
      profile: {
        playerId: "player-learner",
        displayName: "Network Trainee",
        avatarId: "👨‍💻",
        totalXp: 0,
        availableCoins: 0,
        skillPoints: 0,
        completedMissions: [],
        achievements: [],
        trainingMinutes: 0,
        streak: 0,
        lastActiveDate: "",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      activeMissionId: "m-01-ip-repair",
      activeLabId: "lab-default-free",
      freeLabs: [
        {
          id: "lab-default-free",
          name: "Open Free Lab #1",
          description: "Custom sandbox with virtual routers, switches, and workstations",
          topology: {
            nodes: [
              { id: "node-r1", name: "Router-1", type: "router", ip: "192.168.1.1", x: 200, y: 160 },
              { id: "node-sw1", name: "Switch-1", type: "switch", ip: "192.168.1.2", x: 400, y: 160 },
              { id: "node-pc1", name: "PC-1", type: "pc", ip: "192.168.1.10", x: 600, y: 160 }
            ],
            links: [
              { id: "l1", source: "node-r1", target: "node-sw1", sourceInterface: "Gi0/0", targetInterface: "Gi0/1" },
              { id: "l2", source: "node-sw1", target: "node-pc1", sourceInterface: "Fa0/1", targetInterface: "eth0" }
            ]
          },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      ],
      rewardHistory: [],
      socTriage: {},
      solvedFlags: []
    };
  }

  function createInitialState(seedOverride) {
    const { clone, localIso } = getUtils();
    const seed = getSeedData(seedOverride);
    const todayStr = localIso();
    return {
      version: 1,
      _updatedAt: 0,
      settings: {
        language: "en",
        theme: "light",
        dailyHours: 2,
        sidebarCollapsed: false,
        labPreset: "networking",
        timerMuted: false,
        soundEnabled: true,
        geminiModel: "gemini-3.8-flash",
        weeklySchedule: {
          Saturday: "Networking theory",
          Sunday: "Packet Tracer practical labs",
          Monday: "Networking concepts and troubleshooting",
          Tuesday: "Windows Server and Active Directory",
          Wednesday: "Practical lab exercises",
          Thursday: "Review and mini-project",
          Friday: "Rest or optional revision"
        }
      },
      tasks: initialTasks(),
      projects: clone(seed.projects || []),
      labs: clone(seed.labs || []),
      subjects: initialSubjects(),
      notes: [
        {
          id: "n1", title: "TCP vs UDP", category: "Networking", subjectId: "subj-net-1",
          tags: ["OSI", "Transport"],
          content: "TCP provides ordered, reliable delivery with sequencing and acknowledgments. UDP is connectionless and is commonly used where speed or low overhead matters.",
          createdAt: todayStr, updatedAt: todayStr,
          notion: { pageId: "", url: "", syncStatus: "Pending", lastSyncedAt: "", lastError: "", contentHash: "" }
        },
        {
          id: "n2", title: "Useful Windows Network Commands", category: "PowerShell", subjectId: "subj-win-1",
          tags: ["Troubleshooting", "Windows"],
          content: "Essential Windows network diagnostics:\n\n```powershell\nipconfig /all\nGet-NetIPConfiguration\nTest-NetConnection <host> -TraceRoute\nResolve-DnsName <name>\n```",
          createdAt: todayStr, updatedAt: todayStr,
          notion: { pageId: "", url: "", syncStatus: "Pending", lastSyncedAt: "", lastError: "", contentHash: "" }
        },
        {
          id: "n3", title: "IPv4 Subnetting Quick Reference", category: "Cisco", subjectId: "subj-net-1",
          tags: ["Subnetting", "CIDR"],
          content: "Common CIDR prefixes:\n\n```text\n/24 = 255.255.255.0   (254 hosts)\n/25 = 255.255.255.128 (126 hosts)\n/26 = 255.255.255.192 (62 hosts)\n/27 = 255.255.255.224 (30 hosts)\n/30 = 255.255.255.252 (2 hosts - point-to-point)\n```",
          createdAt: todayStr, updatedAt: todayStr,
          notion: { pageId: "", url: "", syncStatus: "Pending", lastSyncedAt: "", lastError: "", contentHash: "" }
        }
      ],
      notion: {
        autoSync: true,
        workspaceName: "",
        workspaceId: "",
        parentPageId: "",
        parentPageTitle: "",
        rootPageId: "",
        rootPageUrl: "",
        databaseId: "",
        dataSourceId: "",
        databaseUrl: "",
        sectionPages: {},
        lastSyncAt: "",
        history: []
      },
      resources: clone(seed.resources || []),
      certifications: clone(seed.certifications || []),
      roadmapChecks: {},
      monthProgress: {},
      labReadiness: [false, false, false, false],
      studySessions: {},
      flashcardProgress: {},
      customFlashcards: [],
      skills: { Networking: 35, Switching: 18, Routing: 15, Security: 10, "Windows Server": 12, Virtualization: 8, Automation: 5, Monitoring: 7 },
      recent: [{ id: "r1", text: "Application initialized", date: todayStr }],
      ipamAddressSpaces: initialIpamSpaces(),
      ipam_spaces: initialIpamSpaces(),
      ipamVlans: initialIpamVlans(),
      ipam_vlans: initialIpamVlans(),
      ipamNetworks: initialIpamNetworks(),
      ipam_networks: initialIpamNetworks(),
      ipamAddresses: initialIpamAddresses(todayStr),
      ipam_addresses: initialIpamAddresses(todayStr),
      ipamDevices: initialIpamDevices(),
      ipam_devices: initialIpamDevices(),
      serverRacks: initialServerRacks(),
      server_racks: initialServerRacks(),
      cmdbAssets: initialCmdbAssets(todayStr),
      cmdb_assets: initialCmdbAssets(todayStr),
      nocTargets: initialNocTargets(),
      noc_targets: initialNocTargets(),
      nocIncidents: initialNocIncidents(),
      noc_incidents: initialNocIncidents(),
      discoveryResults: [],
      firewallRules: initialFirewallRules(),
      firewall_rules: initialFirewallRules(),
      servicedeskTickets: initialServiceDeskTickets(),
      servicedesk_tickets: initialServiceDeskTickets(),
      troubleTicketProgress: {},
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
      dailyChallengeCompletedDate: "",
      workspaces: [
        { id: "ws-personal", name: "Personal Workspace", slug: "personal", role: "owner", isDefault: true }
      ],
      activeWorkspaceId: "ws-personal",
      simulator: initialSimulatorState()
    };
  }

  function normalizeState(raw, seedOverride) {
    const {
      LAB_PRESETS, STUDY_CATEGORIES, ALLOWED_GEMINI_MODELS,
      localIso, uid, clone, safeUrl, clampStr
    } = getUtils();
    const seed = getSeedData(seedOverride);
    const base = createInitialState(seed);
    if (!raw || typeof raw !== "object") return base;

    const rawSettings = raw.settings && typeof raw.settings === "object" ? raw.settings : {};
    const mergedSchedule = Object.assign(
      {},
      base.settings.weeklySchedule,
      rawSettings.weeklySchedule && typeof rawSettings.weeklySchedule === "object" ? rawSettings.weeklySchedule : {}
    );
    Object.keys(mergedSchedule).forEach(k => { mergedSchedule[k] = clampStr(mergedSchedule[k], 300); });

    const language = rawSettings.language === "ar" ? "ar" : "en";
    const theme = rawSettings.theme === "dark" ? "dark" : "light";
    const dailyHours = Math.max(1, Math.min(12, Number(rawSettings.dailyHours) || base.settings.dailyHours));
    const labPreset = LAB_PRESETS.some(p => p.id === rawSettings.labPreset) ? rawSettings.labPreset : base.settings.labPreset;
    const geminiModel = ALLOWED_GEMINI_MODELS.includes(rawSettings.geminiModel) ? rawSettings.geminiModel : base.settings.geminiModel;
    const seedResMap = Object.fromEntries((seed.resources || []).map(r => [r.id, r]));

    const cleanSessions = {};
    if (raw.studySessions && typeof raw.studySessions === "object") {
      Object.entries(raw.studySessions).forEach(([k, v]) => {
        const mins = Math.max(0, Math.min(1440, Number(v) || 0));
        if (/^\d{4}-\d{2}-\d{2}$/.test(k) && mins > 0) cleanSessions[k] = Math.round(mins);
      });
    }

    const cleanFcProgress = {};
    if (raw.flashcardProgress && typeof raw.flashcardProgress === "object") {
      Object.entries(raw.flashcardProgress).forEach(([k, v]) => {
        if (v === "mastered" || v === "review") cleanFcProgress[clampStr(k, 80)] = v;
      });
    }

    const normalized = {
      version: 1,
      _updatedAt: Number((raw && raw._updatedAt) || 0),
      settings: {
        language,
        theme,
        dailyHours,
        sidebarCollapsed: Boolean(rawSettings.sidebarCollapsed),
        labPreset,
        timerMuted: Boolean(rawSettings.timerMuted),
        soundEnabled: rawSettings.soundEnabled !== false,
        geminiModel,
        weeklySchedule: mergedSchedule
      },
      tasks: Array.isArray(raw.tasks) ? raw.tasks.slice(0, 1000).map(item => ({
        id: clampStr(item.id || uid("task"), 80),
        title: clampStr(item.title || "", 200),
        description: clampStr(item.description || "", 2000),
        date: /^\d{4}-\d{2}-\d{2}$/.test(String(item.date || "")) ? String(item.date) : localIso(),
        duration: Math.max(5, Math.min(480, Number(item.duration) || 30)),
        category: clampStr(item.category || "Networking", 80),
        priority: ["Low", "Medium", "High"].includes(item.priority) ? item.priority : "Medium",
        status: ["Pending", "In progress", "Completed"].includes(item.status) ? item.status : "Pending",
        notes: clampStr(item.notes || "", 4000),
        demo: Boolean(item.demo)
      })) : base.tasks,
      projects: Array.isArray(raw.projects) ? raw.projects.slice(0, 300).map(item => {
        let progress = Math.max(0, Math.min(100, Number(item.progress) || 0));
        let status = ["Not started", "In progress", "Completed"].includes(item.status) ? item.status : "Not started";
        if (status === "Completed" && progress < 100) progress = 100;
        if (progress === 100) status = "Completed";
        else if (progress > 0 && status === "Not started") status = "In progress";
        return {
          id: clampStr(item.id || uid("project"), 80),
          name: clampStr(item.name || "", 200),
          description: clampStr(item.description || "", 2000),
          technologies: Array.isArray(item.technologies) ? item.technologies.slice(0, 25).map(x => clampStr(x, 60)) : [],
          status,
          progress,
          start: clampStr(item.start || "", 20),
          target: clampStr(item.target || "", 20),
          steps: Array.isArray(item.steps) ? item.steps.slice(0, 50).map(x => clampStr(x, 300)) : [],
          notes: clampStr(item.notes || "", 4000)
        };
      }) : base.projects,
      labs: Array.isArray(raw.labs) ? raw.labs.slice(0, 300).map(item => ({
        id: clampStr(item.id || uid("lab"), 80),
        title: clampStr(item.title || "", 200),
        objective: clampStr(item.objective || "", 2000),
        software: Array.isArray(item.software) ? item.software.slice(0, 25).map(x => clampStr(x, 80)) : [],
        difficulty: ["Beginner", "Intermediate", "Advanced"].includes(item.difficulty) ? item.difficulty : "Beginner",
        topology: clampStr(item.topology || "", 2000),
        addressing: clampStr(item.addressing || "", 2000),
        steps: Array.isArray(item.steps) ? item.steps.slice(0, 60).map(x => clampStr(x, 300)) : [],
        checklist: Array.isArray(item.checklist) ? item.checklist.slice(0, 60).map(x => clampStr(x, 300)) : [],
        checkedItems: Array.isArray(item.checkedItems) ? item.checkedItems.map(Number).filter(n => Number.isInteger(n) && n >= 0) : [],
        expected: clampStr(item.expected || "", 2000),
        troubleshooting: clampStr(item.troubleshooting || "", 2000),
        notes: clampStr(item.notes || "", 4000)
      })) : base.labs,
      subjects: Array.isArray(raw.subjects) ? raw.subjects.slice(0, 300).map(item => {
        const nMeta = item.notion && typeof item.notion === "object" ? item.notion : {};
        const syncStatus = ["Synced", "Pending", "Failed"].includes(nMeta.syncStatus) ? nMeta.syncStatus : "Pending";
        let progress = Math.max(0, Math.min(100, Number(item.progress) || 0));
        let status = ["Not started", "In progress", "Completed", "Archived"].includes(item.status) ? item.status : "In progress";
        if (status === "Completed" && progress < 100) progress = 100;
        return {
          id: clampStr(item.id || uid("subj"), 80),
          name: clampStr(item.name || "", 200),
          category: clampStr(item.category || "IT & Networking", 80),
          description: clampStr(item.description || "", 3000),
          objectives: Array.isArray(item.objectives) ? item.objectives.slice(0, 40).map(x => clampStr(x, 300)).filter(Boolean) : [],
          technicalExplanations: clampStr(item.technicalExplanations || "", 12000),
          codeExamples: clampStr(item.codeExamples || "", 12000),
          practicalExercises: clampStr(item.practicalExercises || "", 8000),
          takeaways: clampStr(item.takeaways || "", 6000),
          questions: clampStr(item.questions || "", 6000),
          resources: clampStr(item.resources || "", 6000),
          tags: Array.isArray(item.tags) ? item.tags.slice(0, 20).map(x => clampStr(x, 40)).filter(Boolean) : [],
          status,
          priority: ["Low", "Medium", "High"].includes(item.priority) ? item.priority : "Medium",
          progress,
          createdAt: /^\d{4}-\d{2}-\d{2}/.test(String(item.createdAt || "")) ? clampStr(item.createdAt, 30) : localIso(),
          updatedAt: clampStr(item.updatedAt || localIso(), 40),
          notion: {
            pageId: clampStr(nMeta.pageId || "", 80),
            url: /^https?:\/\//i.test(String(nMeta.url || "")) ? clampStr(nMeta.url, 500) : "",
            syncStatus,
            lastSyncedAt: clampStr(nMeta.lastSyncedAt || "", 40),
            lastError: clampStr(nMeta.lastError || "", 400),
            contentHash: clampStr(nMeta.contentHash || "", 64)
          }
        };
      }) : base.subjects,
      notes: Array.isArray(raw.notes) ? raw.notes.slice(0, 500).map(item => {
        const nMeta = item.notion && typeof item.notion === "object" ? item.notion : {};
        const syncStatus = ["Synced", "Pending", "Failed"].includes(nMeta.syncStatus) ? nMeta.syncStatus : "Pending";
        return {
          id: clampStr(item.id || uid("note"), 80),
          title: clampStr(item.title || "", 200),
          category: clampStr(item.category || "Networking", 80),
          subjectId: clampStr(item.subjectId || "", 80),
          tags: Array.isArray(item.tags) ? item.tags.slice(0, 20).map(x => clampStr(x, 40)) : [],
          content: clampStr(item.content || "", 20000),
          createdAt: /^\d{4}-\d{2}-\d{2}/.test(String(item.createdAt || "")) ? clampStr(item.createdAt, 30) : localIso(),
          updatedAt: clampStr(item.updatedAt || localIso(), 40),
          notion: {
            pageId: clampStr(nMeta.pageId || "", 80),
            url: /^https?:\/\//i.test(String(nMeta.url || "")) ? clampStr(nMeta.url, 500) : "",
            syncStatus,
            lastSyncedAt: clampStr(nMeta.lastSyncedAt || "", 40),
            lastError: clampStr(nMeta.lastError || "", 400),
            contentHash: clampStr(nMeta.contentHash || "", 64)
          }
        };
      }) : base.notes,
      notion: (() => {
        const rn = raw.notion && typeof raw.notion === "object" ? raw.notion : {};
        const safeHttp = u => (/^https?:\/\//i.test(String(u || "")) ? clampStr(u, 500) : "");
        const cleanSections = {};
        if (rn.sectionPages && typeof rn.sectionPages === "object") {
          Object.entries(rn.sectionPages).slice(0, 20).forEach(([k, v]) => {
            if (v && typeof v === "object") {
              cleanSections[clampStr(k, 80)] = {
                id: clampStr(v.id || "", 80),
                url: safeHttp(v.url)
              };
            }
          });
        }
        return {
          autoSync: rn.autoSync !== undefined ? Boolean(rn.autoSync) : true,
          workspaceName: clampStr(rn.workspaceName || "", 150),
          workspaceId: clampStr(rn.workspaceId || "", 80),
          parentPageId: clampStr(rn.parentPageId || "", 80),
          parentPageTitle: clampStr(rn.parentPageTitle || "", 200),
          rootPageId: clampStr(rn.rootPageId || "", 80),
          rootPageUrl: safeHttp(rn.rootPageUrl),
          databaseId: clampStr(rn.databaseId || "", 80),
          dataSourceId: clampStr(rn.dataSourceId || "", 80),
          databaseUrl: safeHttp(rn.databaseUrl),
          sectionPages: cleanSections,
          lastSyncAt: clampStr(rn.lastSyncAt || "", 40),
          history: Array.isArray(rn.history) ? rn.history.slice(0, 60).map(h => ({
            id: clampStr(h.id || uid("sync"), 80),
            timestamp: clampStr(h.timestamp || "", 40),
            type: clampStr(h.type || "note", 30),
            target: clampStr(h.target || "", 200),
            status: h.status === "Synced" ? "Synced" : "Failed",
            message: clampStr(h.message || "", 300)
          })) : []
        };
      })(),
      resources: Array.isArray(raw.resources) ? raw.resources.slice(0, 500).map(item => {
        const seedItem = seedResMap[item.id] || {};
        const monthVal = Number(item.month || seedItem.month || 0);
        return {
          id: clampStr(item.id || uid("res"), 80),
          name: clampStr(item.name || "", 200),
          description: clampStr(item.description || "", 1500),
          category: clampStr(item.category || seedItem.category || "Networking", 80),
          month: monthVal >= 1 && monthVal <= 12 ? monthVal : 1,
          level: ["Beginner", "Intermediate", "Advanced"].includes(item.level) ? item.level : (seedItem.level || "Intermediate"),
          format: clampStr(item.format || seedItem.format || "Docs", 60),
          cost: clampStr(item.cost || seedItem.cost || "Free", 40),
          duration: clampStr(item.duration || seedItem.duration || "", 40),
          url: safeUrl(item.url),
          completed: Boolean(item.completed),
          notes: clampStr(item.notes || "", 2000)
        };
      }) : base.resources,
      certifications: Array.isArray(raw.certifications) ? raw.certifications.slice(0, 100).map(item => {
        let readiness = Math.max(0, Math.min(100, Number(item.readiness) || 0));
        let status = ["Not started", "In progress", "Ready", "Completed"].includes(item.status) ? item.status : "Not started";
        if (status === "Completed" && readiness < 100) readiness = 100;
        if (readiness === 100 && status === "Not started") status = "Completed";
        return {
          id: clampStr(item.id || uid("cert"), 80),
          name: clampStr(item.name || "", 200),
          provider: clampStr(item.provider || "", 100),
          status,
          readiness,
          target: clampStr(item.target || "", 20),
          resources: clampStr(item.resources || "", 2000),
          topics: Array.isArray(item.topics) ? item.topics.slice(0, 30).map(x => clampStr(x, 80)) : [],
          notes: clampStr(item.notes || "", 3000)
        };
      }) : base.certifications,
      roadmapChecks: raw.roadmapChecks && typeof raw.roadmapChecks === "object" ? clone(raw.roadmapChecks) : {},
      monthProgress: raw.monthProgress && typeof raw.monthProgress === "object" ? clone(raw.monthProgress) : {},
      labReadiness: Array.isArray(raw.labReadiness) ? [0, 1, 2, 3].map(i => Boolean(raw.labReadiness[i])) : base.labReadiness,
      studySessions: cleanSessions,
      flashcardProgress: cleanFcProgress,
      customFlashcards: Array.isArray(raw.customFlashcards) ? raw.customFlashcards.slice(0, 500).map(c => ({
        id: clampStr(c.id || uid("fc"), 80),
        category: clampStr(c.category || STUDY_CATEGORIES[0], 80),
        q: clampStr(c.q || "", 1000),
        a: clampStr(c.a || "", 2000)
      })).filter(c => c.q && c.a) : [],
      skills: raw.skills && typeof raw.skills === "object"
        ? Object.fromEntries(Object.entries(Object.assign({}, base.skills, raw.skills)).map(([k, v]) => [clampStr(k, 60), Math.max(0, Math.min(100, Number(v) || 0))]))
        : base.skills,
      recent: Array.isArray(raw.recent) ? raw.recent.slice(0, 50) : base.recent,
      ipamAddressSpaces: Array.isArray(raw.ipamAddressSpaces) ? raw.ipamAddressSpaces.slice(0, 100).map(s => ({
        id: clampStr(s.id || uid("sp"), 80),
        name: clampStr(s.name || "Default Space", 120),
        description: clampStr(s.description || "", 500),
        vrf: clampStr(s.vrf || "default", 80),
        ipVersion: s.ipVersion === "ipv6" ? "ipv6" : "ipv4"
      })) : base.ipamAddressSpaces,
      ipamVlans: Array.isArray(raw.ipamVlans) ? raw.ipamVlans.slice(0, 500).map(v => {
        const vid = Math.max(1, Math.min(4094, Number(v.vlanId) || 1));
        return {
          id: clampStr(v.id || uid("vlan"), 80),
          vlanId: vid,
          name: clampStr(v.name || `VLAN ${vid}`, 120),
          addressSpaceId: clampStr(v.addressSpaceId || (base.ipamAddressSpaces[0]?.id || "sp-corp"), 80),
          purpose: clampStr(v.purpose || "", 300),
          status: ["Active", "Reserved", "Deprecated"].includes(v.status) ? v.status : "Active"
        };
      }) : base.ipamVlans,
      ipamNetworks: Array.isArray(raw.ipamNetworks) ? raw.ipamNetworks.slice(0, 500).map(n => ({
        id: clampStr(n.id || uid("net"), 80),
        name: clampStr(n.name || "Subnet", 120),
        cidr: clampStr(n.cidr || "10.0.0.0/24", 40),
        addressSpaceId: clampStr(n.addressSpaceId || (base.ipamAddressSpaces[0]?.id || "sp-corp"), 80),
        vlanId: clampStr(n.vlanId || "", 80),
        gateway: clampStr(n.gateway || "", 40),
        dhcpStart: clampStr(n.dhcpStart || "", 40),
        dhcpEnd: clampStr(n.dhcpEnd || "", 40),
        dnsServers: clampStr(n.dnsServers || "", 120),
        location: clampStr(n.location || "", 120),
        description: clampStr(n.description || "", 500),
        status: ["Active", "Planned", "Reserved", "Deprecated"].includes(n.status) ? n.status : "Active"
      })) : base.ipamNetworks,
      ipamAddresses: Array.isArray(raw.ipamAddresses) ? raw.ipamAddresses.slice(0, 5000).map(a => ({
        id: clampStr(a.id || uid("ip"), 80),
        ip: clampStr(a.ip || "", 40),
        networkId: clampStr(a.networkId || "", 80),
        status: ["Available", "Assigned", "Reserved", "Excluded"].includes(a.status) ? a.status : "Assigned",
        hostname: clampStr(a.hostname || "", 120),
        deviceId: clampStr(a.deviceId || "", 80),
        interfaceId: clampStr(a.interfaceId || "", 80),
        mac: clampStr(a.mac || "", 40),
        description: clampStr(a.description || "", 500),
        date: /^\d{4}-\d{2}-\d{2}$/.test(String(a.date || "")) ? String(a.date) : localIso()
      })) : base.ipamAddresses,
      ipamDevices: Array.isArray(raw.ipamDevices) ? raw.ipamDevices.slice(0, 500).map(d => ({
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
      serverRacks: Array.isArray(raw.serverRacks) ? raw.serverRacks.slice(0, 100).map(r => ({
        id: clampStr(r.id || uid("rack"), 80),
        name: clampStr(r.name || "Cabinet", 100),
        location: clampStr(r.location || "", 150),
        totalUnits: Math.max(1, Math.min(52, Number(r.totalUnits) || 42)),
        maxPowerWatts: Math.max(0, Number(r.maxPowerWatts) || 5000),
        notes: clampStr(r.notes || "", 500)
      })) : (Array.isArray(raw.server_racks) ? raw.server_racks : base.serverRacks),
      cmdbAssets: Array.isArray(raw.cmdbAssets) ? raw.cmdbAssets.slice(0, 500).map(a => ({
        id: clampStr(a.id || uid("asset"), 80),
        assetTag: clampStr(a.assetTag || "", 50),
        serialNumber: clampStr(a.serialNumber || "", 100),
        name: clampStr(a.name || "Asset", 150),
        type: ["Server", "Switch", "Router", "Firewall", "Storage", "UPS", "PDU", "Workstation", "Other"].includes(a.type) ? a.type : "Other",
        status: ["Operational", "Maintenance", "Retired", "Provisioning", "Decommissioned"].includes(a.status) ? a.status : "Operational",
        vendor: clampStr(a.vendor || "", 100),
        model: clampStr(a.model || "", 150),
        location: clampStr(a.location || "", 150),
        rackId: clampStr(a.rackId || "", 80),
        rackUnit: Math.max(0, Math.min(52, Number(a.rackUnit) || 0)),
        rackHeight: Math.max(1, Math.min(10, Number(a.rackHeight) || 1)),
        powerWatts: Math.max(0, Number(a.powerWatts) || 0),
        ipAddress: clampStr(a.ipAddress || "", 60),
        macAddress: clampStr(a.macAddress || "", 50),
        owner: clampStr(a.owner || "", 100),
        purchaseDate: clampStr(a.purchaseDate || "", 30),
        warrantyExpiry: clampStr(a.warrantyExpiry || "", 30),
        notes: clampStr(a.notes || "", 500),
        dependencies: Array.isArray(a.dependencies) ? a.dependencies.map(d => clampStr(d, 80)) : []
      })) : (Array.isArray(raw.cmdb_assets) ? raw.cmdb_assets : base.cmdbAssets),
      nocTargets: Array.isArray(raw.nocTargets) ? raw.nocTargets.slice(0, 100).map(t => ({
        id: clampStr(t.id || uid("noc"), 80),
        name: clampStr(t.name || "Target", 120),
        ip: clampStr(t.ip || "", 60),
        port: Math.max(1, Math.min(65535, Number(t.port) || 80)),
        type: ["router", "switch", "firewall", "server", "cloud", "workstation", "other"].includes(t.type) ? t.type : "server",
        status: ["operational", "degraded", "down"].includes(t.status) ? t.status : "operational",
        latencies: Array.isArray(t.latencies) ? t.latencies.slice(-10).map(n => Math.round(Number(n) * 10) / 10) : [1.0],
        lastCheck: clampStr(t.lastCheck || "Just now", 50)
      })) : (Array.isArray(raw.noc_targets) ? raw.noc_targets : base.nocTargets),
      nocIncidents: Array.isArray(raw.nocIncidents) ? raw.nocIncidents.slice(0, 100).map(inc => ({
        id: clampStr(inc.id || uid("inc"), 80),
        targetId: clampStr(inc.targetId || "", 80),
        targetName: clampStr(inc.targetName || "Target", 120),
        title: clampStr(inc.title || "", 200),
        severity: ["critical", "warning", "info"].includes(inc.severity) ? inc.severity : "info",
        status: ["active", "acknowledged", "resolved"].includes(inc.status) ? inc.status : "resolved",
        time: clampStr(inc.time || "12:00:00", 30),
        duration: clampStr(inc.duration || "Active", 50)
      })) : (Array.isArray(raw.noc_incidents) ? raw.noc_incidents : base.nocIncidents),
      discoveryResults: Array.isArray(raw.discoveryResults) ? raw.discoveryResults.slice(0, 300) : [],
      firewallRules: Array.isArray(raw.firewallRules) ? raw.firewallRules.slice(0, 200).map(r => ({
        id: clampStr(r.id || uid("fw"), 80),
        name: clampStr(r.name || "Rule", 120),
        action: ["PERMIT", "DENY", "DROP"].includes(String(r.action).toUpperCase()) ? String(r.action).toUpperCase() : "PERMIT",
        protocol: ["ANY", "TCP", "UDP", "ICMP"].includes(String(r.protocol).toUpperCase()) ? String(r.protocol).toUpperCase() : "ANY",
        srcCidr: clampStr(r.srcCidr || r.source || "any", 80),
        dstCidr: clampStr(r.dstCidr || r.destination || "any", 80),
        dstPort: clampStr(String(r.dstPort || r.port || "any"), 50),
        enabled: r.enabled !== false,
        description: clampStr(r.description || "", 300)
      })) : (Array.isArray(raw.firewall_rules) ? raw.firewall_rules : base.firewallRules),
      servicedeskTickets: Array.isArray(raw.servicedeskTickets) ? raw.servicedeskTickets.slice(0, 500).map(t => ({
        id: clampStr(t.id || uid("inc"), 80),
        number: clampStr(t.number || "INC-" + Math.floor(100 + Math.random() * 900), 40),
        title: clampStr(t.title || "Incident", 150),
        priority: ["P1", "P2", "P3", "P4"].includes(t.priority) ? t.priority : "P3",
        category: clampStr(t.category || "General", 80),
        status: ["Open", "In progress", "Resolved", "Closed"].includes(t.status) ? t.status : "Open",
        affectedSystem: clampStr(t.affectedSystem || "N/A", 80),
        assignedTo: clampStr(t.assignedTo || "Unassigned", 80),
        createdAt: clampStr(t.createdAt || localIso(), 40),
        resolvedAt: t.resolvedAt ? clampStr(t.resolvedAt, 40) : null
      })) : (Array.isArray(raw.servicedesk_tickets) ? raw.servicedesk_tickets : base.servicedeskTickets),
      troubleTicketProgress: (raw.troubleTicketProgress && typeof raw.troubleTicketProgress === "object") ? raw.troubleTicketProgress : {},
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
        date: /^\d{4}-\d{2}-\d{2}/.test(String(a.date || "")) ? clampStr(a.date, 30) : localIso(),
        totalQuestions: Number(a.totalQuestions) || 0,
        correctCount: Number(a.correctCount) || 0,
        domainBreakdown: (a.domainBreakdown && typeof a.domainBreakdown === "object") ? a.domainBreakdown : {}
      })) : [],
      dailyChallengeCompletedDate: /^\d{4}-\d{2}-\d{2}/.test(String(raw.dailyChallengeCompletedDate || "")) ? clampStr(raw.dailyChallengeCompletedDate, 20) : "",
      workspaces: Array.isArray(raw.workspaces) && raw.workspaces.length ? raw.workspaces.slice(0, 20).map(w => ({
        id: clampStr(w.id || "ws-personal", 80),
        name: clampStr(w.name || "Personal Workspace", 100),
        slug: clampStr(w.slug || "personal", 80),
        role: ["owner", "admin", "member", "viewer"].includes(w.role) ? w.role : "owner",
        isDefault: Boolean(w.isDefault)
      })) : [{ id: "ws-personal", name: "Personal Workspace", slug: "personal", role: "owner", isDefault: true }],
      activeWorkspaceId: clampStr(raw.activeWorkspaceId || "ws-personal", 80),
      simulator: (raw.simulator && typeof raw.simulator === "object") ? {
        profile: (function () {
          const rawProf = raw.simulator.profile || {};
          const normProf = Object.assign({}, base.simulator.profile, rawProf);
          const resolveFn = (root.InfraApp && root.InfraApp.Simulator && root.InfraApp.Simulator.resolveAvatar)
            ? root.InfraApp.Simulator.resolveAvatar
            : function (v) {
                if (!v || v === "cyber-avatar-1" || typeof v !== "string") return "👨‍💻";
                if (v.includes("cyber-avatar") || v.includes("avatar-")) return "👨‍💻";
                return v;
              };
          const resolvedAv = resolveFn(normProf.avatarId || normProf.avatar);
          normProf.avatarId = resolvedAv;
          normProf.avatar = resolvedAv;
          return normProf;
        })(),
        activeMissionId: clampStr(raw.simulator.activeMissionId || "m-01-ip-repair", 80),
        activeLabId: clampStr(raw.simulator.activeLabId || "lab-default-free", 80),
        freeLabs: Array.isArray(raw.simulator.freeLabs) && raw.simulator.freeLabs.length ? raw.simulator.freeLabs : base.simulator.freeLabs,
        rewardHistory: Array.isArray(raw.simulator.rewardHistory) ? raw.simulator.rewardHistory : [],
        socTriage: (raw.simulator.socTriage && typeof raw.simulator.socTriage === "object") ? raw.simulator.socTriage : {},
        solvedFlags: Array.isArray(raw.simulator.solvedFlags) ? raw.simulator.solvedFlags : []
      } : base.simulator
    };
    normalized.ipam_spaces = normalized.ipamAddressSpaces;
    normalized.ipam_vlans = normalized.ipamVlans;
    normalized.ipam_networks = normalized.ipamNetworks;
    normalized.ipam_addresses = normalized.ipamAddresses;
    normalized.ipam_devices = normalized.ipamDevices;
    normalized.server_racks = normalized.serverRacks;
    normalized.cmdb_assets = normalized.cmdbAssets;
    normalized.noc_targets = normalized.nocTargets;
    normalized.noc_incidents = normalized.nocIncidents;
    normalized.firewall_rules = normalized.firewallRules;
    normalized.servicedesk_tickets = normalized.servicedeskTickets;
    return normalized;
  }

  function loadState(onCorrupt) {
    try {
      const raw = adapter.getLocal(STORAGE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 1) throw new Error("Unsupported or invalid backup");
      return normalizeState(parsed);
    } catch (_) {
      const fresh = createInitialState();
      adapter.setLocal(STORAGE_KEY, JSON.stringify(fresh));
      if (typeof onCorrupt === "function") onCorrupt();
      return fresh;
    }
  }

  function saveState(state) {
    if (state && typeof state === "object") {
      state._updatedAt = Date.now();
    }
    const json = JSON.stringify(state);
    const lsOk = adapter.setLocal(STORAGE_KEY, json);
    if (getStorageEngine() === "indexeddb") {
      saveStateToIDB(state).catch(err => {
        try { if (typeof console !== "undefined" && console.warn) console.warn("Async IDB persistence warning:", err); } catch (_) {}
      });
    }
    return lsOk;
  }

  const AUTO_BACKUP_SLOTS = 5;
  const AUTO_BACKUP_MANIFEST_KEY = "infraPathPro.v1.autobackup.manifest";

  function getAutoBackupSlotKey(slot) {
    return `${AUTO_BACKUP_KEY}.${slot}`;
  }

  function getAutoBackupManifest() {
    try {
      const raw = adapter.getLocal(AUTO_BACKUP_MANIFEST_KEY);
      if (!raw) return { slots: [] };
      const parsed = JSON.parse(raw);
      return (parsed && Array.isArray(parsed.slots)) ? parsed : { slots: [] };
    } catch (_) {
      return { slots: [] };
    }
  }

  function createAutoBackup(state) {
    // 1. Maintain primary key for 100% backwards compatibility
    adapter.setLocal(AUTO_BACKUP_KEY, JSON.stringify(state));

    // 2. Rotate through 5-slot snapshot ring buffer
    try {
      const manifest = getAutoBackupManifest();
      const timestamp = getUtils().localIso() + " " + new Date().toTimeString().slice(0, 8);
      const contentHash = (root.InfraApp.domain && typeof root.InfraApp.domain.computeContentHash === "function")
        ? root.InfraApp.domain.computeContentHash(state)
        : String(Date.now());

      const nextSlot = (manifest.slots.length % AUTO_BACKUP_SLOTS) + 1;
      const slotKey = getAutoBackupSlotKey(nextSlot);
      const payload = JSON.stringify(state);
      adapter.setLocal(slotKey, payload);

      const slotInfo = {
        slot: nextSlot,
        key: slotKey,
        timestamp,
        hash: contentHash,
        bytes: payload.length,
        taskCount: (state.tasks || []).length,
        assetCount: (state.cmdbAssets || []).length,
        ticketCount: (state.servicedeskTickets || []).length
      };

      const existingIdx = manifest.slots.findIndex(s => s.slot === nextSlot);
      if (existingIdx >= 0) {
        manifest.slots[existingIdx] = slotInfo;
      } else {
        manifest.slots.push(slotInfo);
      }
      manifest.slots.sort((a, b) => b.slot - a.slot);
      adapter.setLocal(AUTO_BACKUP_MANIFEST_KEY, JSON.stringify(manifest));
      return slotInfo;
    } catch (_) {
      return null;
    }
  }

  function listAutoBackupSlots() {
    return getAutoBackupManifest().slots;
  }

  function restoreAutoBackupSlot(slot) {
    try {
      const slotKey = getAutoBackupSlotKey(slot);
      const raw = adapter.getLocal(slotKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 1) return null;
      return normalizeState(parsed);
    } catch (_) {
      return null;
    }
  }

  function hasAutoBackup() {
    return Boolean(adapter.getLocal(AUTO_BACKUP_KEY));
  }

  function restoreAutoBackup() {
    try {
      const raw = adapter.getLocal(AUTO_BACKUP_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 1) return null;
      return normalizeState(parsed);
    } catch (_) {
      return null;
    }
  }

  function getStorageUsageKb() {
    const main = adapter.getLocal(STORAGE_KEY) || "";
    const auto = adapter.getLocal(AUTO_BACKUP_KEY) || "";
    const pre = adapter.getLocal(PRE_MIGRATION_BACKUP_KEY) || "";
    const restore = adapter.getLocal(PRE_RESTORE_BACKUP_KEY) || "";
    const bytes = (main.length + auto.length + pre.length + restore.length) * 2; // UTF-16 estimate
    return Math.max(1, Math.round(bytes / 1024));
  }

  // ==================== CANONICAL JSON & SHA-256 ====================
  function canonicalize(obj) {
    if (Array.isArray(obj)) return obj.map(canonicalize);
    if (obj !== null && typeof obj === "object") {
      const sorted = {};
      Object.keys(obj).sort().forEach(k => {
        sorted[k] = canonicalize(obj[k]);
      });
      return sorted;
    }
    return obj;
  }

  function canonicalJsonString(obj) {
    return JSON.stringify(canonicalize(obj));
  }

  function sha256Sync(inputStr) {
    var str = unescape(encodeURIComponent(String(inputStr || "")));
    function rightRotate(value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    }
    var mathPow = Math.pow;
    var maxWord = mathPow(2, 32);
    var lengthProperty = "length";
    var i, j;
    var result = "";
    var words = [];
    var asciiBitLength = str[lengthProperty] * 8;
    var hash = [];
    var k = [];
    var primeCounter = 0;
    var isComposite = {};
    for (var candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (i = 0; i < 313; i += candidate) {
          isComposite[i] = candidate;
        }
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    str += "\x80";
    while (str[lengthProperty] % 64 - 56) str += "\x00";
    for (i = 0; i < str[lengthProperty]; i++) {
      j = str.charCodeAt(i);
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words[lengthProperty]] = ((asciiBitLength / maxWord) | 0);
    words[words[lengthProperty]] = (asciiBitLength) | 0;
    for (j = 0; j < words[lengthProperty];) {
      var w = words.slice(j, j += 16);
      var oldHash = hash;
      hash = hash.slice(0, 8);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2];
        var a = hash[0], e = hash[4];
        var temp1 = hash[7]
          + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
          + ((e & hash[5]) ^ ((~e) & hash[6]))
          + k[i]
          + (w[i] = (i < 16) ? w[i] : (
              w[i - 16]
              + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
              + w[i - 7]
              + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
            ) | 0
          );
        var temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
          + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
      }
      for (i = 0; i < 8; i++) {
        hash[i] = (hash[i] + oldHash[i]) | 0;
      }
    }
    for (i = 0; i < 8; i++) {
      for (j = 3; j >= 0; j--) {
        var b = (hash[i] >> (j * 8)) & 255;
        result += ((b < 16) ? "0" : "") + b.toString(16);
      }
    }
    return result;
  }

  // ==================== INDEXEDDB ENGINE & DAL ====================
  const memIdbData = new Map();

  function getRawIndexedDB() {
    try {
      if (typeof indexedDB !== "undefined" && indexedDB) return indexedDB;
      if (typeof window !== "undefined" && window.indexedDB) return window.indexedDB;
    } catch (_) {}
    return null;
  }

  function isIndexedDBSupported() {
    return Boolean(getRawIndexedDB());
  }

  function getStorageEngine() {
    const pref = adapter.getLocal(STORAGE_ENGINE_KEY);
    if (pref === "localstorage") return "localstorage";
    if (pref === "indexeddb") return "indexeddb";
    return isIndexedDBSupported() ? "indexeddb" : "localstorage";
  }

  function isStorageMigrated() {
    return Boolean(adapter.getLocal(STORAGE_MIGRATED_KEY));
  }

  function openDatabase() {
    const idb = getRawIndexedDB();
    if (!idb) {
      // Memory fallback driver for Node / testing / restricted modes
      return Promise.resolve({
        isMock: true,
        transaction: (stores, mode) => ({
          mode,
          objectStore: (name) => ({
            clear: () => {
              memIdbData.set(name, []);
              const req = { onsuccess: null, onerror: null };
              setTimeout(() => { if (typeof req.onsuccess === "function") req.onsuccess(); }, 0);
              return req;
            },
            put: (item) => {
              const list = memIdbData.get(name) || [];
              const keyPath = name === "meta" ? "key" : name === "sync_queue" ? "queueId" : "id";
              const idx = list.findIndex(x => x[keyPath] === item[keyPath]);
              if (idx >= 0) list[idx] = item;
              else list.push(item);
              memIdbData.set(name, list);
              const req = { onsuccess: null, onerror: null };
              setTimeout(() => { if (typeof req.onsuccess === "function") req.onsuccess(); }, 0);
              return req;
            },
            getAll: () => {
              const req = { result: (memIdbData.get(name) || []).slice(), onsuccess: null, onerror: null };
              setTimeout(() => { if (typeof req.onsuccess === "function") req.onsuccess(); }, 0);
              return req;
            },
            count: () => {
              const req = { result: (memIdbData.get(name) || []).length, onsuccess: null, onerror: null };
              setTimeout(() => { if (typeof req.onsuccess === "function") req.onsuccess(); }, 0);
              return req;
            }
          }),
          oncomplete: null,
          onerror: null,
          onabort: null,
          abort: function () { if (typeof this.onabort === "function") this.onabort(); }
        })
      });
    }

    return new Promise((resolve, reject) => {
      try {
        const req = idb.open(IDB_NAME, IDB_VERSION);
        req.onupgradeneeded = (event) => {
          const db = event.target.result;
          IDB_STORES.forEach(name => {
            if (!db.objectStoreNames.contains(name)) {
              const keyPath = name === "meta" ? "key" : name === "sync_queue" ? "queueId" : "id";
              db.createObjectStore(name, { keyPath });
            }
          });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error("Failed to open IndexedDB"));
        req.onblocked = () => reject(new Error("IndexedDB database open blocked"));
      } catch (err) {
        reject(err);
      }
    });
  }

  function extractMetaRecords(state) {
    return [
      { key: "updatedAt", value: Number((state && state._updatedAt) || Date.now()) },
      { key: "roadmapChecks", value: state.roadmapChecks || {} },
      { key: "monthProgress", value: state.monthProgress || {} },
      { key: "labReadiness", value: state.labReadiness || [false, false, false, false] },
      { key: "studySessions", value: state.studySessions || {} },
      { key: "flashcardProgress", value: state.flashcardProgress || {} },
      { key: "customFlashcards", value: state.customFlashcards || [] },
      { key: "skills", value: state.skills || {} },
      { key: "recent", value: state.recent || [] },
      { key: "notion", value: state.notion || {} },
      { key: "simulator", value: state.simulator || initialSimulatorState() }
    ];
  }

  function assembleStateFromStores(results) {
    const rawSettings = (results.settings && results.settings[0]) || {};
    const settings = Object.assign({}, rawSettings);
    delete settings.id;

    const metaMap = {};
    (results.meta || []).forEach(m => {
      if (m && m.key) metaMap[m.key] = m.value;
    });

    return {
      version: 1,
      _updatedAt: Number(metaMap.updatedAt || 0),
      settings,
      tasks: results.tasks || [],
      projects: results.projects || [],
      labs: results.labs || [],
      subjects: results.subjects || [],
      notes: results.notes || [],
      certifications: results.certifications || [],
      resources: results.resources || [],
      ipamAddressSpaces: results.ipam_address_spaces || [],
      ipamVlans: results.ipam_vlans || [],
      ipamNetworks: results.ipam_networks || [],
      ipamAddresses: results.ipam_addresses || [],
      ipamDevices: results.ipam_devices || [],
      topologies: results.topologies || [],
      examAttempts: results.exam_attempts || [],
      workspaces: results.workspaces || [],
      activeWorkspaceId: metaMap.activeWorkspaceId || "ws-personal",
      roadmapChecks: metaMap.roadmapChecks || {},
      monthProgress: metaMap.monthProgress || {},
      labReadiness: metaMap.labReadiness || [false, false, false, false],
      studySessions: metaMap.studySessions || {},
      flashcardProgress: metaMap.flashcardProgress || {},
      customFlashcards: metaMap.customFlashcards || [],
      skills: metaMap.skills || {},
      recent: metaMap.recent || [],
      notion: metaMap.notion || {},
      simulator: metaMap.simulator || initialSimulatorState()
    };
  }

  function saveStateToIDB(state) {
    const { clone } = getUtils();
    const norm = normalizeState(state);
    return openDatabase().then(db => {
      if (db.isMock) {
        memIdbData.set("settings", [{ id: "current", ...norm.settings }]);
        memIdbData.set("tasks", clone(norm.tasks));
        memIdbData.set("projects", clone(norm.projects));
        memIdbData.set("labs", clone(norm.labs));
        memIdbData.set("subjects", clone(norm.subjects));
        memIdbData.set("notes", clone(norm.notes));
        memIdbData.set("certifications", clone(norm.certifications));
        memIdbData.set("resources", clone(norm.resources));
        memIdbData.set("ipam_address_spaces", clone(norm.ipamAddressSpaces));
        memIdbData.set("ipam_vlans", clone(norm.ipamVlans));
        memIdbData.set("ipam_networks", clone(norm.ipamNetworks));
        memIdbData.set("ipam_addresses", clone(norm.ipamAddresses));
        memIdbData.set("ipam_devices", clone(norm.ipamDevices));
        memIdbData.set("topologies", clone(norm.topologies || []));
        memIdbData.set("exam_attempts", clone(norm.examAttempts || []));
        memIdbData.set("workspaces", clone(norm.workspaces || []));
        memIdbData.set("meta", extractMetaRecords(norm));
        return { success: true };
      }
      return new Promise((resolve, reject) => {
        try {
          const stores = [
            "settings", "tasks", "projects", "labs", "subjects", "notes",
            "certifications", "resources", "meta",
            "ipam_address_spaces", "ipam_vlans", "ipam_networks", "ipam_addresses", "ipam_devices",
            "topologies", "exam_attempts", "workspaces"
          ];
          const tx = db.transaction(stores, "readwrite");
          tx.oncomplete = () => resolve({ success: true });
          tx.onerror = () => reject(tx.error || new Error("IDB save transaction failed"));
          tx.onabort = () => reject(new Error("IDB transaction aborted"));

          const stSettings = tx.objectStore("settings");
          stSettings.clear();
          stSettings.put({ id: "current", ...norm.settings });

          const collections = {
            tasks: norm.tasks,
            projects: norm.projects,
            labs: norm.labs,
            subjects: norm.subjects,
            notes: norm.notes,
            certifications: norm.certifications,
            resources: norm.resources,
            ipam_address_spaces: norm.ipamAddressSpaces,
            ipam_vlans: norm.ipamVlans,
            ipam_networks: norm.ipamNetworks,
            ipam_addresses: norm.ipamAddresses,
            ipam_devices: norm.ipamDevices,
            topologies: norm.topologies || [],
            exam_attempts: norm.examAttempts || [],
            workspaces: norm.workspaces || []
          };
          Object.entries(collections).forEach(([sName, items]) => {
            const st = tx.objectStore(sName);
            st.clear();
            (items || []).forEach(item => st.put(item));
          });

          const stMeta = tx.objectStore("meta");
          stMeta.clear();
          extractMetaRecords(norm).forEach(m => stMeta.put(m));
        } catch (err) {
          reject(err);
        }
      });
    });
  }

  function loadStateFromIDB() {
    return openDatabase().then(db => {
      if (db.isMock) {
        if (!memIdbData.has("tasks")) return null;
        const results = {
          settings: memIdbData.get("settings") || [],
          tasks: memIdbData.get("tasks") || [],
          projects: memIdbData.get("projects") || [],
          labs: memIdbData.get("labs") || [],
          subjects: memIdbData.get("subjects") || [],
          notes: memIdbData.get("notes") || [],
          certifications: memIdbData.get("certifications") || [],
          resources: memIdbData.get("resources") || [],
          ipam_address_spaces: memIdbData.get("ipam_address_spaces") || [],
          ipam_vlans: memIdbData.get("ipam_vlans") || [],
          ipam_networks: memIdbData.get("ipam_networks") || [],
          ipam_addresses: memIdbData.get("ipam_addresses") || [],
          ipam_devices: memIdbData.get("ipam_devices") || [],
          topologies: memIdbData.get("topologies") || [],
          exam_attempts: memIdbData.get("exam_attempts") || [],
          workspaces: memIdbData.get("workspaces") || [],
          meta: memIdbData.get("meta") || []
        };
        const raw = assembleStateFromStores(results);
        return normalizeState(raw);
      }
      return new Promise((resolve, reject) => {
        try {
          const stores = [
            "settings", "tasks", "projects", "labs", "subjects", "notes",
            "certifications", "resources", "meta",
            "ipam_address_spaces", "ipam_vlans", "ipam_networks", "ipam_addresses", "ipam_devices",
            "topologies", "exam_attempts", "workspaces"
          ];
          const tx = db.transaction(stores, "readonly");
          const results = {};
          tx.oncomplete = () => {
            try {
              const raw = assembleStateFromStores(results);
              resolve(normalizeState(raw));
            } catch (e) {
              reject(e);
            }
          };
          tx.onerror = () => reject(tx.error || new Error("IDB read transaction failed"));

          stores.forEach(sName => {
            const req = tx.objectStore(sName).getAll();
            req.onsuccess = () => { results[sName] = req.result; };
          });
        } catch (err) {
          reject(err);
        }
      });
    });
  }

  function verifyIdbCounts(expectedState) {
    return openDatabase().then(db => {
      if (db.isMock) {
        const counts = {
          tasks: (memIdbData.get("tasks") || []).length,
          projects: (memIdbData.get("projects") || []).length,
          labs: (memIdbData.get("labs") || []).length,
          subjects: (memIdbData.get("subjects") || []).length,
          notes: (memIdbData.get("notes") || []).length,
          certifications: (memIdbData.get("certifications") || []).length,
          resources: (memIdbData.get("resources") || []).length
        };
        let ok = counts.tasks === expectedState.tasks.length &&
                 counts.projects === expectedState.projects.length &&
                 counts.labs === expectedState.labs.length &&
                 counts.subjects === expectedState.subjects.length &&
                 counts.notes === expectedState.notes.length &&
                 counts.certifications === expectedState.certifications.length &&
                 counts.resources === expectedState.resources.length;
        if (expectedState.ipamAddressSpaces) {
          counts.ipam_address_spaces = (memIdbData.get("ipam_address_spaces") || []).length;
          counts.ipam_vlans = (memIdbData.get("ipam_vlans") || []).length;
          counts.ipam_networks = (memIdbData.get("ipam_networks") || []).length;
          counts.ipam_addresses = (memIdbData.get("ipam_addresses") || []).length;
          counts.ipam_devices = (memIdbData.get("ipam_devices") || []).length;
          ok = ok && counts.ipam_address_spaces === expectedState.ipamAddressSpaces.length &&
                     counts.ipam_vlans === expectedState.ipamVlans.length &&
                     counts.ipam_networks === expectedState.ipamNetworks.length &&
                     counts.ipam_addresses === expectedState.ipamAddresses.length &&
                     counts.ipam_devices === expectedState.ipamDevices.length;
        }
        return { ok, counts, reason: ok ? "" : "Count mismatch in mock IDB" };
      }
      return new Promise((resolve, reject) => {
        try {
          const stores = ["tasks", "projects", "labs", "subjects", "notes", "certifications", "resources"];
          if (expectedState.ipamAddressSpaces) {
            stores.push("ipam_address_spaces", "ipam_vlans", "ipam_networks", "ipam_addresses", "ipam_devices");
          }
          const tx = db.transaction(stores, "readonly");
          const counts = {};
          tx.oncomplete = () => {
            let ok = counts.tasks === expectedState.tasks.length &&
                     counts.projects === expectedState.projects.length &&
                     counts.labs === expectedState.labs.length &&
                     counts.subjects === expectedState.subjects.length &&
                     counts.notes === expectedState.notes.length &&
                     counts.certifications === expectedState.certifications.length &&
                     counts.resources === expectedState.resources.length;
            if (expectedState.ipamAddressSpaces) {
              ok = ok && counts.ipam_address_spaces === expectedState.ipamAddressSpaces.length &&
                         counts.ipam_vlans === expectedState.ipamVlans.length &&
                         counts.ipam_networks === expectedState.ipamNetworks.length &&
                         counts.ipam_addresses === expectedState.ipamAddresses.length &&
                         counts.ipam_devices === expectedState.ipamDevices.length;
            }
            resolve({ ok, counts, reason: ok ? "" : "Count mismatch in native IDB" });
          };
          tx.onerror = () => reject(tx.error || new Error("Count query failed"));

          stores.forEach(s => {
            const req = tx.objectStore(s).count();
            req.onsuccess = () => { counts[s] = req.result; };
          });
        } catch (err) {
          reject(err);
        }
      });
    });
  }

  async function migrateFromLocalStorage(options = {}) {
    if (isStorageMigrated() && !options.force) {
      return { ok: true, alreadyMigrated: true };
    }
    const raw = adapter.getLocal(STORAGE_KEY);
    if (!raw) {
      const fresh = createInitialState();
      await saveStateToIDB(fresh);
      adapter.setLocal(STORAGE_ENGINE_KEY, "indexeddb");
      adapter.setLocal(STORAGE_MIGRATED_KEY, new Date().toISOString());
      return { ok: true, initializedFresh: true };
    }

    adapter.setLocal(PRE_MIGRATION_BACKUP_KEY, raw);

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (_) {
      throw new Error("Legacy LocalStorage data is malformed; aborting migration");
    }
    const state = normalizeState(parsed);

    await saveStateToIDB(state);

    const verification = await verifyIdbCounts(state);
    if (!verification.ok) {
      throw new Error("Migration integrity verification failed: " + verification.reason);
    }

    adapter.setLocal(STORAGE_ENGINE_KEY, "indexeddb");
    adapter.setLocal(STORAGE_MIGRATED_KEY, new Date().toISOString());

    return {
      ok: true,
      migrated: true,
      counts: verification.counts
    };
  }

  let _isHydrated = false;
  let _hydrationPromise = null;

  function isHydrated() {
    return _isHydrated;
  }

  function whenHydrated() {
    return _hydrationPromise || Promise.resolve();
  }

  function rollbackToLocalStorage(options = {}) {
    try {
      if (options.restorePreMigrationSnapshot) {
        const pre = adapter.getLocal(PRE_MIGRATION_BACKUP_KEY);
        if (pre) adapter.setLocal(STORAGE_KEY, pre);
      }
      adapter.setLocal(STORAGE_ENGINE_KEY, "localstorage");
      adapter.removeLocal(STORAGE_MIGRATED_KEY);
      return { ok: true, engine: "localstorage" };
    } catch (err) {
      adapter.setLocal(STORAGE_ENGINE_KEY, "localstorage");
      return { ok: true, engine: "localstorage", warning: err.message };
    }
  }

  function initStorageAsync(options = {}) {
    const onHydrated = typeof options.onHydrated === "function" ? options.onHydrated : () => {};
    const onError = typeof options.onError === "function" ? options.onError : () => {};

    if (_isHydrated && !options.force) {
      const rawLs = adapter.getLocal(STORAGE_KEY);
      let s = null;
      if (rawLs) {
        try { s = normalizeState(JSON.parse(rawLs)); } catch (_) {}
      }
      if (s) onHydrated(s);
      return _hydrationPromise || Promise.resolve({ ok: true, hydrated: true, engine: getStorageEngine() });
    }

    if (_hydrationPromise && !options.force) {
      _hydrationPromise.then(() => {
        const rawLs = adapter.getLocal(STORAGE_KEY);
        let s = null;
        if (rawLs) {
          try { s = normalizeState(JSON.parse(rawLs)); } catch (_) {}
        }
        if (s) onHydrated(s);
      });
      return _hydrationPromise;
    }

    _hydrationPromise = (async () => {
      try {
        const isMigrated = isStorageMigrated();
        const rawLs = adapter.getLocal(STORAGE_KEY);
        let lsState = null;
        if (rawLs) {
          try { lsState = normalizeState(JSON.parse(rawLs)); } catch (_) {}
        }

        if (!isMigrated && lsState) {
          const migResult = await migrateFromLocalStorage();
          if (migResult.ok) {
            const idbState = await loadStateFromIDB();
            const finalState = idbState || lsState;
            adapter.setLocal(STORAGE_KEY, JSON.stringify(finalState));
            _isHydrated = true;
            onHydrated(finalState);
            return { ok: true, migrated: true, engine: "indexeddb" };
          }
        } else if (isMigrated) {
          const idbState = await loadStateFromIDB();
          if (idbState) {
            // Reconcile timestamps: Ensure fallback never silently overwrites newer data
            const lsTime = Number(lsState && lsState._updatedAt) || 0;
            const idbTime = Number(idbState && idbState._updatedAt) || 0;

            let authoritativeState = idbState;
            if (lsState && lsTime > idbTime) {
              // LocalStorage has newer unpersisted edits: sync to IndexedDB
              authoritativeState = lsState;
              await saveStateToIDB(lsState).catch(() => {});
            } else {
              // IndexedDB is newer or equal: sync to LocalStorage cache
              adapter.setLocal(STORAGE_KEY, JSON.stringify(idbState));
            }

            _isHydrated = true;
            onHydrated(authoritativeState);
            return { ok: true, hydrated: true, engine: "indexeddb" };
          }
        }

        _isHydrated = true;
        return { ok: true, engine: getStorageEngine() };
      } catch (err) {
        _isHydrated = true;
        onError(err);
        return { ok: false, error: err.message, engine: "localstorage" };
      }
    })();

    return _hydrationPromise;
  }

  // ==================== ENHANCED BACKUP & RESTORE ====================
  function exportCanonicalBackup(state) {
    const norm = normalizeState(state);
    const cleanData = {
      version: 2,
      settings: norm.settings,
      tasks: norm.tasks,
      projects: norm.projects,
      labs: norm.labs,
      subjects: norm.subjects,
      notes: norm.notes,
      certifications: norm.certifications,
      resources: norm.resources,
      roadmapChecks: norm.roadmapChecks,
      monthProgress: norm.monthProgress,
      labReadiness: norm.labReadiness,
      studySessions: norm.studySessions,
      flashcardProgress: norm.flashcardProgress,
      customFlashcards: norm.customFlashcards,
      skills: norm.skills,
      recent: norm.recent,
      notion: norm.notion,
      ipamAddressSpaces: norm.ipamAddressSpaces || [],
      ipamVlans: norm.ipamVlans || [],
      ipamNetworks: norm.ipamNetworks || [],
      ipamAddresses: norm.ipamAddresses || [],
      ipamDevices: norm.ipamDevices || []
    };

    const counts = {
      tasks: cleanData.tasks.length,
      projects: cleanData.projects.length,
      labs: cleanData.labs.length,
      subjects: cleanData.subjects.length,
      notes: cleanData.notes.length,
      certifications: cleanData.certifications.length,
      resources: cleanData.resources.length,
      ipamAddressSpaces: cleanData.ipamAddressSpaces.length,
      ipam_address_spaces: cleanData.ipamAddressSpaces.length,
      ipamVlans: cleanData.ipamVlans.length,
      ipam_vlans: cleanData.ipamVlans.length,
      ipamNetworks: cleanData.ipamNetworks.length,
      ipam_networks: cleanData.ipamNetworks.length,
      ipamAddresses: cleanData.ipamAddresses.length,
      ipam_addresses: cleanData.ipamAddresses.length,
      ipamDevices: cleanData.ipamDevices.length,
      ipam_devices: cleanData.ipamDevices.length
    };

    const canonical = canonicalJsonString(cleanData);
    const sha256 = sha256Sync(canonical);

    const backup = {
      manifest: {
        generator: "InfraPath Pro",
        version: 2,
        schemaVersion: "2.0.0",
        exportedAt: new Date().toISOString(),
        counts: counts,
        sha256: sha256,
        integrityNote: "SHA-256 verifies backup data integrity against corruption; it does not prove authenticity without digital signatures."
      },
      data: cleanData
    };

    const jsonStr = JSON.stringify(backup, null, 2);
    downloadFile("infra-path-backup.json", jsonStr, "application/json");
    return backup;
  }

  function validateImportJsonText(text, seedOverride) {
    if (typeof text !== "string" || text.length > MAX_IMPORT_BYTES) {
      return { ok: false, errorKey: "toastFileTooLarge" };
    }
    try {
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== "object") {
        return { ok: false, errorKey: "toastBackupInvalid" };
      }

      // Format V2 with Manifest & Canonical SHA-256 Check
      if (parsed.manifest && parsed.manifest.version === 2 && parsed.data) {
        const canonical = canonicalJsonString(parsed.data);
        const computedHash = sha256Sync(canonical);
        if (parsed.manifest.sha256 && computedHash !== parsed.manifest.sha256) {
          return {
            ok: false,
            errorKey: "toastBackupTampered",
            reason: "SHA-256 integrity checksum verification failed. The backup file may be corrupted or modified."
          };
        }
        return {
          ok: true,
          version: 2,
          state: normalizeState(parsed.data, seedOverride),
          manifest: parsed.manifest
        };
      }

      // Format V1 (Legacy) without Manifest
      if (parsed.version === 1 && Array.isArray(parsed.tasks) && Array.isArray(parsed.projects)) {
        return {
          ok: true,
          version: 1,
          state: normalizeState(parsed, seedOverride)
        };
      }

      return { ok: false, errorKey: "toastBackupInvalid" };
    } catch (_) {
      return { ok: false, errorKey: "toastBackupInvalid" };
    }
  }

  function getSessionApiKey() {
    return String(adapter.getSession(SESSION_KEY_STORAGE) || "").trim();
  }

  function setSessionApiKey(val) {
    adapter.setSession(SESSION_KEY_STORAGE, String(val || "").trim());
  }

  function downloadFile(filename, content, type) {
    if (typeof document === "undefined" || typeof Blob === "undefined") {
      return;
    }
    const blob = new Blob([content], { type });
    const url = (typeof URL !== "undefined" && URL.createObjectURL) ? URL.createObjectURL(blob) : "";
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    if (document.body) {
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
    if (typeof URL !== "undefined" && URL.revokeObjectURL && url) {
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }

  function exportJSON(state) {
    exportCanonicalBackup(state);
  }

  function exportCSV(state) {
    const rows = [["Type", "Name", "Status", "Progress", "Date"]];
    (state.tasks || []).forEach(item => rows.push(["Task", item.title, item.status, item.status === "Completed" ? "100" : "0", item.date]));
    (state.projects || []).forEach(p => rows.push(["Project", p.name, p.status, p.progress || 0, p.target || ""]));
    (state.certifications || []).forEach(c => rows.push(["Certification", c.name, c.status, c.readiness || 0, c.target || ""]));
    const csv = "\uFEFF" + rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\n");
    downloadFile("infra-path-progress.csv", csv, "text/csv;charset=utf-8");
  }

  function exportNoteMarkdown(note) {
    const slug = (note.title || "note").toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/gi, "-").replace(/^-|-$/g, "") || "note";
    const md = `# ${note.title}\n\n- **Category:** ${note.category}\n- **Tags:** ${(note.tags || []).map(x => "#" + x).join(" ") || "None"}\n\n---\n\n${note.content}\n`;
    downloadFile(`${slug}.md`, md, "text/markdown;charset=utf-8");
  }

  function exportIpamNetworksCSV(state) {
    const rows = [["Name", "CIDR", "AddressSpace", "VLAN", "Gateway", "DHCPStart", "DHCPEnd", "Location", "Status", "Description"]];
    const spaces = Object.fromEntries((state.ipamAddressSpaces || []).map(s => [s.id, s.name]));
    const vlans = Object.fromEntries((state.ipamVlans || []).map(v => [v.id, `VLAN ${v.vlanId} (${v.name})`]));

    (state.ipamNetworks || []).forEach(net => {
      rows.push([
        net.name,
        net.cidr,
        spaces[net.addressSpaceId] || net.addressSpaceId,
        vlans[net.vlanId] || net.vlanId || "",
        net.gateway || "",
        net.dhcpStart || "",
        net.dhcpEnd || "",
        net.location || "",
        net.status || "Active",
        net.description || ""
      ]);
    });
    const csv = "\uFEFF" + rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\n");
    downloadFile("infra-ipam-networks.csv", csv, "text/csv;charset=utf-8");
    return csv;
  }

  function exportIpamAddressesCSV(state) {
    const rows = [["IP", "Network", "Status", "Hostname", "MAC", "Device", "Interface", "Description", "Date"]];
    const netMap = Object.fromEntries((state.ipamNetworks || []).map(n => [n.id, `${n.name} (${n.cidr})`]));
    const devMap = Object.fromEntries((state.ipamDevices || []).map(d => [d.id, d.hostname]));

    (state.ipamAddresses || []).forEach(a => {
      rows.push([
        a.ip,
        netMap[a.networkId] || a.networkId,
        a.status,
        a.hostname || "",
        a.mac || "",
        devMap[a.deviceId] || a.deviceId || "",
        a.interfaceId || "",
        a.description || "",
        a.date || ""
      ]);
    });
    const csv = "\uFEFF" + rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\n");
    downloadFile("infra-ipam-addresses.csv", csv, "text/csv;charset=utf-8");
    return csv;
  }

  function exportIpamJSON(state) {
    const norm = normalizeState(state);
    const ipamData = {
      generator: "InfraPath Pro IPAM",
      version: 2,
      exportedAt: new Date().toISOString(),
      counts: {
        addressSpaces: norm.ipamAddressSpaces.length,
        vlans: norm.ipamVlans.length,
        networks: norm.ipamNetworks.length,
        addresses: norm.ipamAddresses.length,
        devices: norm.ipamDevices.length
      },
      data: {
        ipamAddressSpaces: norm.ipamAddressSpaces,
        ipamVlans: norm.ipamVlans,
        ipamNetworks: norm.ipamNetworks,
        ipamAddresses: norm.ipamAddresses,
        ipamDevices: norm.ipamDevices
      }
    };
    const jsonStr = JSON.stringify(ipamData, null, 2);
    downloadFile("infra-ipam-snapshot.json", jsonStr, "application/json");
    return ipamData;
  }

  function parseCSVRows(csvText) {
    const lines = String(csvText || "").replace(/^\uFEFF/, "").split(/\r?\n/).filter(l => l.trim().length > 0);
    if (!lines.length) return [];
    const parseLine = line => {
      const row = [];
      let inQuotes = false;
      let cur = "";
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (c === '"') {
          if (inQuotes && line[i + 1] === '"') {
            cur += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (c === ',' && !inQuotes) {
          row.push(cur.trim());
          cur = "";
        } else {
          cur += c;
        }
      }
      row.push(cur.trim());
      return row;
    };
    return lines.map(parseLine);
  }

  function importIpamFromCSV(csvText, type, state) {
    const { uid, localIso } = getUtils();
    const domain = (root.InfraApp && root.InfraApp.domain) || {};
    const rows = parseCSVRows(csvText);
    if (rows.length < 2) {
      return { ok: false, errorKey: "ipamErrEmptyCsv", importedCount: 0, skippedCount: 0, errors: ["Empty CSV"] };
    }

    const headers = rows[0].map(h => h.toLowerCase().replace(/[^a-z0-9]/g, ""));
    const imported = [];
    const errors = [];
    let skipped = 0;

    const defaultSpaceId = (state.ipamAddressSpaces && state.ipamAddressSpaces[0]?.id) || "sp-corp";

    if (type === "networks") {
      const idxName = headers.findIndex(h => h.includes("name"));
      const idxCidr = headers.findIndex(h => h.includes("cidr") || h.includes("subnet") || h.includes("network"));
      const idxGw = headers.findIndex(h => h.includes("gateway") || h.includes("gw"));
      const idxLoc = headers.findIndex(h => h.includes("loc"));
      const idxDesc = headers.findIndex(h => h.includes("desc"));

      if (idxCidr === -1) {
        return { ok: false, errorKey: "ipamErrInvalidCsvHeaders", importedCount: 0, skippedCount: 0, errors: ["Missing CIDR column"] };
      }

      for (let i = 1; i < rows.length; i++) {
        const r = rows[i];
        const cidr = r[idxCidr];
        const name = (idxName !== -1 ? r[idxName] : "") || `Subnet ${cidr}`;
        const gw = idxGw !== -1 ? r[idxGw] : "";
        const location = idxLoc !== -1 ? r[idxLoc] : "";
        const description = idxDesc !== -1 ? r[idxDesc] : "";

        if (!domain.parseCIDR || !domain.parseCIDR(cidr)) {
          errors.push(`Row ${i + 1}: Invalid CIDR "${cidr}"`);
          skipped++;
          continue;
        }

        const existingList = [...(state.ipamNetworks || []), ...imported];
        const overlap = domain.findOverlappingNetwork ? domain.findOverlappingNetwork(cidr, existingList, null, defaultSpaceId) : null;
        if (overlap) {
          errors.push(`Row ${i + 1}: Subnet ${cidr} overlaps with ${overlap.name} (${overlap.cidr})`);
          skipped++;
          continue;
        }

        imported.push({
          id: uid("net"),
          name,
          cidr,
          addressSpaceId: defaultSpaceId,
          vlanId: "",
          gateway: gw,
          dhcpStart: "",
          dhcpEnd: "",
          dnsServers: "",
          location,
          description,
          status: "Active"
        });
      }
    } else if (type === "addresses") {
      const idxIp = headers.findIndex(h => h === "ip" || h.includes("address") || h.includes("ipaddress"));
      const idxHost = headers.findIndex(h => h.includes("host") || h.includes("name"));
      const idxMac = headers.findIndex(h => h.includes("mac"));
      const idxStatus = headers.findIndex(h => h.includes("status"));
      const idxDesc = headers.findIndex(h => h.includes("desc"));

      if (idxIp === -1) {
        return { ok: false, errorKey: "ipamErrInvalidCsvHeaders", importedCount: 0, skippedCount: 0, errors: ["Missing IP column"] };
      }

      for (let i = 1; i < rows.length; i++) {
        const r = rows[i];
        const ip = r[idxIp];
        const hostname = idxHost !== -1 ? r[idxHost] : "";
        const mac = idxMac !== -1 ? r[idxMac] : "";
        const status = idxStatus !== -1 && ["Assigned", "Reserved", "Excluded"].includes(r[idxStatus]) ? r[idxStatus] : "Assigned";
        const description = idxDesc !== -1 ? r[idxDesc] : "";

        if (!domain.parseIPv4 || domain.parseIPv4(ip) === null) {
          errors.push(`Row ${i + 1}: Invalid IP "${ip}"`);
          skipped++;
          continue;
        }

        const ipInt = domain.parseIPv4(ip);
        const matchingNet = (state.ipamNetworks || []).find(n => {
          const sub = domain.parseCIDR ? domain.parseCIDR(n.cidr) : null;
          return sub && ipInt >= sub.network && ipInt <= sub.broadcast;
        });

        if (!matchingNet) {
          errors.push(`Row ${i + 1}: IP ${ip} does not match any configured subnet`);
          skipped++;
          continue;
        }

        const allAddrs = [...(state.ipamAddresses || []), ...imported];
        if (allAddrs.some(a => a.ip === ip && a.networkId === matchingNet.id)) {
          errors.push(`Row ${i + 1}: Duplicate IP assignment for ${ip}`);
          skipped++;
          continue;
        }

        imported.push({
          id: uid("ip"),
          ip,
          networkId: matchingNet.id,
          status,
          hostname,
          deviceId: "",
          interfaceId: "",
          mac,
          description,
          date: localIso()
        });
      }
    }

    return {
      ok: true,
      importedCount: imported.length,
      skippedCount: skipped,
      errors,
      records: imported
    };
  }

  const storeModule = {
    STORAGE_KEY,
    AUTO_BACKUP_KEY,
    STORAGE_ENGINE_KEY,
    STORAGE_MIGRATED_KEY,
    PRE_MIGRATION_BACKUP_KEY,
    PRE_RESTORE_BACKUP_KEY,
    MAX_IMPORT_BYTES,
    IDB_NAME,
    IDB_VERSION,
    IDB_STORES,
    adapter,
    sha256Sync,
    canonicalize,
    canonicalJsonString,
    isIndexedDBSupported,
    getStorageEngine,
    isStorageMigrated,
    isHydrated,
    whenHydrated,
    openDatabase,
    loadStateFromIDB,
    saveStateToIDB,
    verifyIdbCounts,
    migrateFromLocalStorage,
    rollbackToLocalStorage,
    initStorageAsync,
    exportCanonicalBackup,
    initialTasks,
    initialIpamSpaces,
    initialIpamVlans,
    initialIpamNetworks,
    initialIpamAddresses,
    initialIpamDevices,
    createInitialState,
    initialSimulatorState,
    normalizeState,
    loadState,
    saveState,
    createAutoBackup,
    hasAutoBackup,
    restoreAutoBackup,
    listAutoBackupSlots,
    restoreAutoBackupSlot,
    getStorageUsageKb,
    validateImportJsonText,
    getSessionApiKey,
    setSessionApiKey,
    downloadFile,
    exportJSON,
    exportCSV,
    exportNoteMarkdown,
    exportIpamNetworksCSV,
    exportIpamAddressesCSV,
    exportIpamJSON,
    importIpamFromCSV
  };

  root.InfraApp.store = storeModule;
  root.InfraApp.storage = storeModule;
})(typeof globalThis !== "undefined" ? globalThis : window);
