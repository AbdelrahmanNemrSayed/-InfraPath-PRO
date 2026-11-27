/**
 * InfraPath Pro 2.0 — Network & Cyber Security Simulator
 * Core Domain Models & Deterministic Virtual State Architecture
 * 
 * Defines:
 * - VirtualDevice (Router, Switch, Firewall, Server, PC, AP)
 * - VirtualInterface (IP, Mask, MAC, VLAN, Mode)
 * - VirtualLink (Source, Target, Interfaces, Status)
 * - VirtualRoute (Prefix, Mask, NextHop, Interface, Metric)
 * - VirtualFirewallRule (Action, Protocol, Src, Dst, Port, NAT)
 * - VirtualService (DNS, DHCP, HTTP, SSH, Active Directory)
 * - SimulationState (Isolated, deterministic virtual environment)
 * - PlayerProfile & CareerLevels (XP, Coins, Badges, Progression)
 */

(function (root) {
  "use strict";

  root.InfraApp = root.InfraApp || {};
  root.InfraApp.Simulator = root.InfraApp.Simulator || {};

  const DEVICE_TYPES = {
    ROUTER: "router",
    SWITCH_L2: "switch_l2",
    SWITCH_L3: "switch_l3",
    FIREWALL: "firewall",
    SERVER_WINDOWS: "server_win",
    SERVER_LINUX: "server_linux",
    WORKSTATION_WIN: "workstation_win",
    WORKSTATION_LINUX: "workstation_linux"
  };

  const CAREER_LEVELS = [
    {
      level: 1,
      titleEn: "IT Support Trainee",
      titleAr: "متدرب دعم فني",
      minXp: 0,
      unlockedMissions: ["m-01-ip-repair", "m-02-dns-dhcp-client", "m-03-gateway-troubleshoot"],
      perks: ["Access to Level 1 Guided Labs", "Basic CLI Tools (ping, ipconfig, tracert)"],
      badgeIcon: "🔰"
    },
    {
      level: 2,
      titleEn: "Junior Network Engineer",
      titleAr: "مهندس شبكات مبتدئ",
      minXp: 500,
      unlockedMissions: ["m-04-vlan-segmentation", "m-05-trunk-roas", "m-06-static-routing", "m-07-hsrp-gateway"],
      perks: ["Access to Switching & Routing Labs", "Cisco IOS Privileged Exec Mode", "Multi-hop Traceroute"],
      badgeIcon: "🔀"
    },
    {
      level: 3,
      titleEn: "Network Security Analyst",
      titleAr: "محلل أمن شبكات",
      minXp: 1500,
      unlockedMissions: ["m-08-perimeter-firewall", "m-09-nat-pat-gateway", "m-10-site-to-site-vpn", "m-11-switch-port-sec"],
      perks: ["Access to Firewall Rule Builder", "Stateful Inspection Inspector", "IPsec Tunnel Verification"],
      badgeIcon: "🛡️"
    },
    {
      level: 4,
      titleEn: "SOC Analyst L1/L2",
      titleAr: "محلل مركز العمليات الأمنية (SOC)",
      minXp: 3500,
      unlockedMissions: ["m-12-snort-ids-rules", "m-13-syslog-siem-triage", "m-14-brute-force-incident", "m-15-ransomware-containment"],
      perks: ["Access to Live SOC Alert Queue", "Raw SIEM Telemetry Viewer", "Automated Incident Containment"],
      badgeIcon: "🚨"
    },
    {
      level: 5,
      titleEn: "Ethical Hacker / Pentester",
      titleAr: "مختبر اختراق أخلاقي",
      minXp: 6500,
      unlockedMissions: ["m-16-recon-nmap", "m-17-web-admin-bypass", "m-18-insecure-snmp", "m-19-command-injection", "m-20-priv-esc"],
      perks: ["Access to Educational CTF Sandbox", "Vulnerability Scanner Simulator", "Flag Capture Rewards"],
      badgeIcon: "🚩"
    },
    {
      level: 6,
      titleEn: "Principal Security Architect",
      titleAr: "كبير معماريي الأمن والشبكات",
      minXp: 10500,
      unlockedMissions: ["m-all-mastery"],
      perks: ["Unrestricted Lab Creation", "Zero Trust Architecture Mode", "Architect Certification Badge"],
      badgeIcon: "🧙‍♂️"
    }
  ];

  class VirtualInterface {
    constructor(data = {}) {
      this.name = data.name || "eth0";
      this.ip = data.ip || "";
      this.mask = data.mask || (this.ip ? "255.255.255.0" : "");
      this.gateway = data.gateway || "";
      this.mac = data.mac || VirtualInterface.generateMac();
      this.vlan = data.vlan != null ? Number(data.vlan) : 1;
      this.mode = data.mode || "access"; // "access" | "trunk"
      this.allowedVlans = Array.isArray(data.allowedVlans) ? data.allowedVlans.slice() : [1];
      this.status = data.status || "up"; // "up" | "down"
      this.bandwidth = data.bandwidth != null ? Number(data.bandwidth) : 1000; // in Mbps
      this.ospfCost = data.ospfCost != null ? Number(data.ospfCost) : Math.max(1, Math.round(100000 / (this.bandwidth || 1000)));
      this.ospfPriority = data.ospfPriority != null ? Number(data.ospfPriority) : 1;
      this.stpRole = data.stpRole || "DP"; // "RP" | "DP" | "AP"
      this.stpState = data.stpState || "FORWARDING"; // "FORWARDING" | "DISCARDING" | "LEARNING"
    }

    static generateMac() {
      const hex = "0123456789ABCDEF";
      let mac = "52:54:00";
      for (let i = 0; i < 3; i++) {
        mac += ":" + hex[Math.floor(Math.random() * 16)] + hex[Math.floor(Math.random() * 16)];
      }
      return mac;
    }

    clone() {
      return new VirtualInterface({
        name: this.name,
        ip: this.ip,
        mask: this.mask,
        gateway: this.gateway,
        mac: this.mac,
        vlan: this.vlan,
        mode: this.mode,
        allowedVlans: this.allowedVlans.slice(),
        status: this.status,
        bandwidth: this.bandwidth,
        ospfCost: this.ospfCost,
        ospfPriority: this.ospfPriority,
        stpRole: this.stpRole,
        stpState: this.stpState
      });
    }
  }

  class VirtualRoute {
    constructor(data = {}) {
      this.destination = data.destination || "0.0.0.0";
      this.mask = data.mask || "0.0.0.0";
      this.nextHop = data.nextHop || "";
      this.interfaceName = data.interfaceName || "";
      this.metric = data.metric != null ? Number(data.metric) : 1;
      this.type = data.type || "static"; // "connected" | "static" | "ospf"
    }
  }

  class VirtualFirewallRule {
    constructor(data = {}) {
      this.id = data.id || ("fw-rule-" + Math.random().toString(36).slice(2, 8));
      this.name = data.name || "Rule";
      this.action = (data.action || "accept").toLowerCase(); // "accept" | "deny" | "drop"
      this.protocol = (data.protocol || "any").toLowerCase(); // "any" | "tcp" | "udp" | "icmp"
      this.srcZone = data.srcZone || "any";
      this.dstZone = data.dstZone || "any";
      this.srcIp = data.srcIp || data.src || "0.0.0.0/0";
      this.dstIp = data.dstIp || data.dst || "0.0.0.0/0";
      this.dstPort = data.dstPort != null ? String(data.dstPort) : (data.port != null ? String(data.port) : "any");
      this.nat = Boolean(data.nat);
      this.enabled = data.enabled !== false;
      this.comment = data.comment || "";
    }

    get src() { return this.srcIp; }
    get dst() { return this.dstIp; }
    get port() { return this.dstPort; }
  }

  class VirtualDevice {
    constructor(data = {}) {
      this.id = data.id || ("dev-" + Math.random().toString(36).slice(2, 9));
      this.name = data.name || data.hostname || "Device";
      this.type = data.type || DEVICE_TYPES.WORKSTATION_WIN;
      this.hostname = data.hostname || this.name.toLowerCase().replace(/[^a-z0-9\-]/g, "-");
      this.gateway = data.gateway || "";
      this.dns = data.dns || "1.1.1.1";
      this.interfaces = (data.interfaces || []).map(i => i instanceof VirtualInterface ? i : new VirtualInterface(i));

      // Ensure at least one default interface if none provided, initializing with top-level IP/mask/gateway
      if (this.interfaces.length === 0) {
        this.interfaces.push(new VirtualInterface({
          name: this.type.includes("switch") || this.type.includes("router") ? "Gi0/0" : "eth0",
          ip: data.ip || "",
          mask: data.mask || (data.ip ? "255.255.255.0" : ""),
          gateway: data.gateway || ""
        }));
      } else if (data.ip && !this.interfaces[0].ip) {
        this.interfaces[0].ip = data.ip;
        this.interfaces[0].mask = data.mask || "255.255.255.0";
        if (data.gateway && !this.interfaces[0].gateway) {
          this.interfaces[0].gateway = data.gateway;
        }
      }

      this.ip = (this.interfaces[0] && this.interfaces[0].ip) ? this.interfaces[0].ip : (data.ip || "");
      this.mask = (this.interfaces[0] && this.interfaces[0].mask) ? this.interfaces[0].mask : (data.mask || "");
      if (this.interfaces[0] && !this.gateway && this.interfaces[0].gateway) {
        this.gateway = this.interfaces[0].gateway;
      }
      this.routes = (data.routes || []).map(r => r instanceof VirtualRoute ? r : new VirtualRoute(r));
      this.firewallRules = (data.firewallRules || []).map(f => f instanceof VirtualFirewallRule ? f : new VirtualFirewallRule(f));
      this.services = Array.isArray(data.services) ? data.services.slice() : [];
      this.vlans = Array.isArray(data.vlans) ? data.vlans.slice() : [{ id: 1, name: "default" }];
      this.arpTable = Object.assign({}, data.arpTable || {});
      this.macTable = Object.assign({}, data.macTable || {});
      this.status = data.status || "up";
      this.x = typeof data.x === "number" ? data.x : 150;
      this.y = typeof data.y === "number" ? data.y : 150;
      this.osVersion = data.osVersion || (this.type.includes("win") ? "Windows 11 Pro" : this.type.includes("linux") ? "Debian 12" : "Cisco IOS 15.7");
      this.isSimulated = true;
      this.cliMode = data.cliMode || "user"; // "user" | "privileged" | "config" | "config-if"
      this.currentInterface = data.currentInterface || null;
      this.bridgePriority = data.bridgePriority != null ? Number(data.bridgePriority) : 32768;
      this.isRootBridge = Boolean(data.isRootBridge);
      this.ospfConfig = data.ospfConfig ? JSON.parse(JSON.stringify(data.ospfConfig)) : {
        enabled: false,
        processId: 1,
        routerId: data.routerId || (this.interfaces[0] && this.interfaces[0].ip) || "1.1.1.1",
        areas: { 0: { networks: [] } },
        neighbors: []
      };
      this.conntrack = Array.isArray(data.conntrack) ? data.conntrack.map(c => Object.assign({}, c)) : [];
    }

    get bridgeId() {
      const primaryMac = (this.interfaces[0] && this.interfaces[0].mac) ? this.interfaces[0].mac.replace(/:/g, "").toLowerCase() : "000000000000";
      return `${this.bridgePriority}.${primaryMac}`;
    }

    getInterface(name) {
      return this.interfaces.find(i => i.name.toLowerCase() === (name || "").toLowerCase()) || null;
    }

    getPrimaryIp() {
      const iface = this.interfaces.find(i => i.ip && i.status === "up");
      return iface ? iface.ip : "";
    }

    addInterface(iface) {
      const inst = iface instanceof VirtualInterface ? iface : new VirtualInterface(iface);
      const existingIdx = this.interfaces.findIndex(i => i.name.toLowerCase() === inst.name.toLowerCase());
      if (existingIdx >= 0) this.interfaces[existingIdx] = inst;
      else this.interfaces.push(inst);
      return inst;
    }

    addFirewallRule(rule) {
      const inst = rule instanceof VirtualFirewallRule ? rule : new VirtualFirewallRule(rule);
      this.firewallRules.push(inst);
      return inst;
    }

    getPrompt() {
      if (this.type && this.type.includes("win")) return `C:\\Users\\Learner>`;
      if (this.type && this.type.includes("linux")) return `root@${this.hostname || this.name}:~#`;
      if (this.cliMode === "config-if") return `${this.name || this.hostname}(config-if)#`;
      if (this.cliMode === "config") return `${this.name || this.hostname}(config)#`;
      return `${this.name || this.hostname}#`;
    }

    clone() {
      return new VirtualDevice({
        id: this.id,
        name: this.name,
        type: this.type,
        hostname: this.hostname,
        ip: this.ip,
        mask: this.mask,
        gateway: this.gateway,
        dns: this.dns,
        interfaces: this.interfaces.map(i => i.clone()),
        routes: this.routes.map(r => Object.assign({}, r)),
        firewallRules: this.firewallRules.map(f => Object.assign({}, f)),
        services: this.services.slice(),
        vlans: this.vlans.slice(),
        arpTable: Object.assign({}, this.arpTable),
        macTable: Object.assign({}, this.macTable),
        status: this.status,
        x: this.x,
        y: this.y,
        osVersion: this.osVersion,
        cliMode: this.cliMode,
        currentInterface: this.currentInterface,
        bridgePriority: this.bridgePriority,
        isRootBridge: this.isRootBridge,
        ospfConfig: JSON.parse(JSON.stringify(this.ospfConfig)),
        conntrack: this.conntrack.map(c => Object.assign({}, c))
      });
    }
  }

  class VirtualLink {
    constructor(data = {}) {
      this.id = data.id || ("link-" + Math.random().toString(36).slice(2, 8));
      this.source = data.source;
      this.target = data.target;
      this.sourceInterface = data.sourceInterface || "eth0";
      this.targetInterface = data.targetInterface || "eth0";
      this.status = data.status || "up"; // "up" | "down"
      this.vlan = data.vlan || "";
      this.latencyMs = data.latencyMs != null ? Number(data.latencyMs) : 1;
      this.bandwidth = data.bandwidth || "1Gbps";
      this.cableType = data.cableType || "straight"; // "straight" | "crossover" | "fiber" | "serial"
      this.capturedPackets = Array.isArray(data.capturedPackets) ? data.capturedPackets.slice(-100) : [];
    }

    addPacket(packet) {
      if (!this.capturedPackets) this.capturedPackets = [];
      const frame = Object.assign({
        frameNumber: this.capturedPackets.length + 1,
        timestamp: new Date().toISOString()
      }, packet);
      this.capturedPackets.push(frame);
      if (this.capturedPackets.length > 100) {
        this.capturedPackets.shift();
      }
      return frame;
    }

    clone() {
      return new VirtualLink({
        id: this.id,
        source: this.source,
        target: this.target,
        sourceInterface: this.sourceInterface,
        targetInterface: this.targetInterface,
        status: this.status,
        vlan: this.vlan,
        latencyMs: this.latencyMs,
        bandwidth: this.bandwidth,
        cableType: this.cableType,
        capturedPackets: this.capturedPackets.slice()
      });
    }
  }

  class SimulationState {
    constructor(data = {}) {
      this.sessionId = data.sessionId || ("sim-session-" + Math.random().toString(36).slice(2, 9));
      this.mode = data.mode || "free_lab"; // "mission" | "free_lab"
      this.missionId = data.missionId || null;
      this.devices = {};

      if (data.devices) {
        if (Array.isArray(data.devices)) {
          data.devices.forEach(dev => {
            const d = dev instanceof VirtualDevice ? dev : new VirtualDevice(dev);
            this.devices[d.id] = d;
          });
        } else if (typeof data.devices === "object") {
          Object.keys(data.devices).forEach(k => {
            const dev = data.devices[k];
            this.devices[k] = dev instanceof VirtualDevice ? dev : new VirtualDevice(dev);
          });
        }
      }

      this.links = Array.isArray(data.links)
        ? data.links.map(l => l instanceof VirtualLink ? l : new VirtualLink(l))
        : [];
      this.commandHistory = Array.isArray(data.commandHistory) ? data.commandHistory.slice() : [];
      this.packetLogs = Array.isArray(data.packetLogs) ? data.packetLogs.slice() : [];
      this.activeDeviceId = data.activeDeviceId || Object.keys(this.devices)[0] || null;
      this.completedTaskIds = Array.isArray(data.completedTaskIds) ? data.completedTaskIds.slice() : [];
      this.hintsUsed = data.hintsUsed || 0;
      this.startedAt = data.startedAt || new Date().toISOString();
      this.updatedAt = data.updatedAt || new Date().toISOString();
    }

    get deviceList() {
      return Object.values(this.devices || {});
    }

    getDevice(id) {
      if (!id) return null;
      if (this.devices[id]) return this.devices[id];
      for (const k in this.devices) {
        if (this.devices[k].hostname === id || this.devices[k].name === id || this.devices[k].id === id) {
          return this.devices[k];
        }
      }
      return null;
    }

    addDevice(devData) {
      const dev = devData instanceof VirtualDevice ? devData : new VirtualDevice(devData);
      this.devices[dev.id] = dev;
      if (!this.activeDeviceId) this.activeDeviceId = dev.id;
      this.updatedAt = new Date().toISOString();
      return dev;
    }

    removeDevice(devId) {
      delete this.devices[devId];
      this.links = this.links.filter(l => l.source !== devId && l.target !== devId);
      if (this.activeDeviceId === devId) {
        this.activeDeviceId = Object.keys(this.devices)[0] || null;
      }
      this.updatedAt = new Date().toISOString();
    }

    addLink(sourceOrLink, targetId, linkData = {}) {
      if (sourceOrLink instanceof VirtualLink || (sourceOrLink && typeof sourceOrLink === "object" && sourceOrLink.source && sourceOrLink.target)) {
        const link = sourceOrLink instanceof VirtualLink ? sourceOrLink : new VirtualLink(sourceOrLink);
        this.links.push(link);
        this.updatedAt = new Date().toISOString();
        return link;
      }
      const sourceId = sourceOrLink;
      if (!this.devices[sourceId] || !this.devices[targetId] || sourceId === targetId) return null;
      const existing = this.links.find(l =>
        (l.source === sourceId && l.target === targetId) ||
        (l.source === targetId && l.target === sourceId)
      );
      if (existing) return existing;
      const link = new VirtualLink(Object.assign({ source: sourceId, target: targetId }, linkData));
      this.links.push(link);
      this.updatedAt = new Date().toISOString();
      return link;
    }

    removeLink(linkId) {
      this.links = this.links.filter(l => l.id !== linkId);
      this.updatedAt = new Date().toISOString();
    }

    getConnectedDevices(devId) {
      const peers = [];
      this.links.forEach(l => {
        if (l.status !== "up" && l.status !== "UP") return;
        if (l.source === devId && this.devices[l.target]) {
          peers.push({ device: this.devices[l.target], localInterface: l.sourceInterface, remoteInterface: l.targetInterface, link: l });
        } else if (l.target === devId && this.devices[l.source]) {
          peers.push({ device: this.devices[l.source], localInterface: l.targetInterface, remoteInterface: l.sourceInterface, link: l });
        }
      });
      return peers;
    }

    toJSON() {
      const devMap = {};
      Object.keys(this.devices || {}).forEach(k => {
        const d = this.devices[k];
        devMap[k] = d && typeof d.clone === "function" ? d.clone() : Object.assign({}, d);
      });
      return {
        sessionId: this.sessionId,
        mode: this.mode,
        missionId: this.missionId,
        devices: devMap,
        links: (this.links || []).map(l => l && typeof l.clone === "function" ? l.clone() : Object.assign({}, l)),
        commandHistory: (this.commandHistory || []).slice(),
        packetLogs: (this.packetLogs || []).slice(),
        activeDeviceId: this.activeDeviceId,
        completedTaskIds: (this.completedTaskIds || []).slice(),
        hintsUsed: this.hintsUsed || 0,
        startedAt: this.startedAt,
        updatedAt: this.updatedAt
      };
    }

    static fromJSON(data) {
      if (!data) return new SimulationState();
      if (data instanceof SimulationState) return data.clone();
      return new SimulationState(data);
    }

    clone() {
      const clonedDevices = {};
      Object.keys(this.devices).forEach(id => {
        clonedDevices[id] = this.devices[id].clone();
      });
      return new SimulationState({
        sessionId: this.sessionId,
        mode: this.mode,
        missionId: this.missionId,
        devices: clonedDevices,
        links: (this.links || []).map(l => l && typeof l.clone === "function" ? l.clone() : Object.assign({}, l)),
        commandHistory: this.commandHistory.slice(),
        packetLogs: this.packetLogs.slice(),
        activeDeviceId: this.activeDeviceId,
        completedTaskIds: this.completedTaskIds.slice(),
        hintsUsed: this.hintsUsed,
        startedAt: this.startedAt,
        updatedAt: new Date().toISOString()
      });
    }
  }

  const AVATAR_MAP = {
    "cyber-avatar-1": "👨‍💻",
    "cyber-avatar-2": "👩‍💻",
    "cyber-avatar-3": "🛡️",
    "cyber-avatar-4": "🕵️‍♂️",
    "cyber-avatar-5": "⚡",
    "cyber-avatar-6": "🧙‍♂️",
    "avatar-1": "👨‍💻",
    "avatar-2": "👩‍💻",
    "avatar-3": "🛡️",
    "avatar-4": "🕵️‍♂️",
    "avatar-5": "⚡",
    "avatar-6": "🧙‍♂️"
  };

  const VALID_AVATARS = ["👨‍💻", "👩‍💻", "🛡️", "🕵️‍♂️", "⚡", "🧙‍♂️", "💻", "🚀", "🔧", "🌐", "🔒", "🤖"];

  function resolveAvatar(val) {
    if (!val || typeof val !== "string") return "👨‍💻";
    val = val.trim();
    if (AVATAR_MAP[val]) return AVATAR_MAP[val];
    if (VALID_AVATARS.includes(val)) return val;
    const normalized = val.toLowerCase().replace(/[^a-z0-9]/g, "");
    for (let i = 1; i <= 6; i++) {
      if (normalized.includes(`avatar${i}`)) {
        return AVATAR_MAP[`cyber-avatar-${i}`] || "👨‍💻";
      }
    }
    // Only accept valid unicode emoji or 1-2 char initials (no letters with dashes or digits)
    if ([...val].length <= 2 && !/[0-9\-_]/.test(val)) return val;
    return "👨‍💻";
  }

  class PlayerProfile {
    constructor(data = {}) {
      this.playerId = data.playerId || "player-learner";
      this.displayName = data.displayName || data.username || "Network Trainee";
      this.avatarId = resolveAvatar(data.avatarId || data.avatar);
      this.totalXp = Number(data.totalXp) || 0;
      this.availableCoins = Number(data.availableCoins || data.coins) || 0;
      this.skillPoints = Number(data.skillPoints) || 0;
      this.completedMissions = Array.isArray(data.completedMissions) ? data.completedMissions.slice() : [];
      this.completedLessons = Array.isArray(data.completedLessons) ? data.completedLessons.slice() : [];
      this.achievements = Array.isArray(data.achievements) ? data.achievements.slice() : [];
      this.trainingMinutes = Number(data.trainingMinutes) || 0;
      this.streak = Number(data.streak || data.streakDays) || 0;
      this.commandsRun = Number(data.commandsRun) || 0;
      this.lastActiveDate = data.lastActiveDate || "";
      this.createdAt = data.createdAt || new Date().toISOString();
      this.updatedAt = data.updatedAt || new Date().toISOString();
    }

    get coins() { return this.availableCoins; }
    set coins(val) { this.availableCoins = val; }
    get username() { return this.displayName; }
    set username(val) { this.displayName = val; }
    get rankTitle() { return this.getCurrentLevel().titleEn; }
    get avatar() { return resolveAvatar(this.avatarId); }
    set avatar(val) { this.avatarId = resolveAvatar(val); }
    get streakDays() { return this.streak || 1; }

    addXp(amount) {
      this.totalXp += Number(amount) || 0;
      this.updatedAt = new Date().toISOString();
    }

    addCoins(amount) {
      this.availableCoins += Number(amount) || 0;
      this.updatedAt = new Date().toISOString();
    }

    getCurrentLevel() {
      let current = CAREER_LEVELS[0];
      for (const lvl of CAREER_LEVELS) {
        if (this.totalXp >= lvl.minXp) {
          current = lvl;
        } else {
          break;
        }
      }
      return current;
    }

    getNextLevel() {
      const curr = this.getCurrentLevel();
      const nextIdx = CAREER_LEVELS.findIndex(l => l.level === curr.level) + 1;
      return nextIdx < CAREER_LEVELS.length ? CAREER_LEVELS[nextIdx] : null;
    }

    getLevelProgress() {
      const curr = this.getCurrentLevel();
      const next = this.getNextLevel();
      if (!next) return 100;
      const range = next.minXp - curr.minXp;
      const progress = this.totalXp - curr.minXp;
      return Math.max(0, Math.min(100, Math.round((progress / range) * 100)));
    }

    toJSON() {
      return {
        playerId: this.playerId,
        displayName: this.displayName,
        avatarId: this.avatarId,
        totalXp: this.totalXp,
        availableCoins: this.availableCoins,
        skillPoints: this.skillPoints,
        completedMissions: this.completedMissions.slice(),
        completedLessons: (this.completedLessons || []).slice(),
        achievements: this.achievements.slice(),
        trainingMinutes: this.trainingMinutes,
        streak: this.streak,
        commandsRun: this.commandsRun,
        lastActiveDate: this.lastActiveDate,
        createdAt: this.createdAt,
        updatedAt: this.updatedAt
      };
    }
  }

  // Export models to root namespace
  root.InfraApp.Simulator.DEVICE_TYPES = DEVICE_TYPES;
  root.InfraApp.Simulator.CAREER_LEVELS = CAREER_LEVELS;
  root.InfraApp.Simulator.VirtualInterface = VirtualInterface;
  root.InfraApp.Simulator.VirtualRoute = VirtualRoute;
  root.InfraApp.Simulator.VirtualFirewallRule = VirtualFirewallRule;
  root.InfraApp.Simulator.VirtualDevice = VirtualDevice;
  root.InfraApp.Simulator.VirtualLink = VirtualLink;
  root.InfraApp.Simulator.SimulationState = SimulationState;
  root.InfraApp.Simulator.PlayerProfile = PlayerProfile;
  root.InfraApp.Simulator.resolveAvatar = resolveAvatar;
  root.InfraApp.Simulator.AVATAR_MAP = AVATAR_MAP;
  root.InfraApp.Simulator.VALID_AVATARS = VALID_AVATARS;

})(typeof window !== "undefined" ? window : globalThis);
