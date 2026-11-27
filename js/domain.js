(function (root) {
  "use strict";

  root.InfraApp = root.InfraApp || {};

  function getUtils() {
    return root.InfraApp.i18n;
  }

  // ==================== PROGRESS & ACTIVITY ====================
  function taskStats(state) {
    const tasks = Array.isArray(state?.tasks) ? state.tasks : [];
    const total = tasks.length;
    const completed = tasks.filter(x => x.status === "Completed").length;
    return {
      total,
      completed,
      pending: total - completed,
      rate: total ? Math.round((completed / total) * 100) : 0
    };
  }

  function monthChecklistItems(monthObj) {
    if (!monthObj) return [];
    return [
      ...(monthObj.objectives || []).map((text, idx) => ({ key: `o${idx}`, group: "objectives", text })),
      ...(monthObj.practical || []).map((text, idx) => ({ key: `p${idx}`, group: "practical", text })),
      ...(monthObj.assessment || []).map((text, idx) => ({ key: `a${idx}`, group: "assessment", text }))
    ];
  }

  function monthProgress(state, roadmap, month) {
    const monthObj = (roadmap || []).find(m => m.month === month);
    if (!monthObj) return 0;
    const items = monthChecklistItems(monthObj);
    const checks = state?.roadmapChecks?.[month];
    if (checks) {
      const checkList = Array.isArray(checks) ? checks : Object.keys(checks).filter(k => checks[k]);
      const validDone = checkList.filter(k => items.some(it => it.key === k)).length;
      return items.length ? Math.round((validDone / items.length) * 100) : 0;
    }
    if (state?.monthProgress && state.monthProgress[month] != null) {
      return Math.max(0, Math.min(100, Number(state.monthProgress[month]) || 0));
    }
    return 0;
  }

  function overallProgress(state, roadmap) {
    const rm = Array.isArray(roadmap) ? roadmap : [];
    const months = rm.map(m => monthProgress(state, rm, m.month));
    const monthAvg = months.length ? months.reduce((a, b) => a + b, 0) / months.length : 0;
    const projects = Array.isArray(state?.projects) ? state.projects : [];
    const projectAvg = projects.length
      ? projects.reduce((a, p) => a + Math.max(0, Math.min(100, Number(p.progress) || 0)), 0) / projects.length
      : 0;
    const taskRate = taskStats(state).rate;
    const certs = Array.isArray(state?.certifications) ? state.certifications : [];
    const certAvg = certs.length
      ? certs.reduce((a, c) => a + Math.max(0, Math.min(100, Number(c.readiness) || 0)), 0) / certs.length
      : 0;
    const raw = monthAvg * 0.40 + projectAvg * 0.25 + taskRate * 0.20 + certAvg * 0.15;
    if (raw > 0 && raw < 1) return 1;
    return Math.round(raw);
  }

  function dayActivityMinutes(state, dateStr) {
    const timerMins = Number(state?.studySessions?.[dateStr]) || 0;
    const tasks = Array.isArray(state?.tasks) ? state.tasks : [];
    const taskMins = tasks.reduce(
      (sum, item) => sum + (item.status === "Completed" && item.date === dateStr ? (Number(item.duration) || 0) : 0),
      0
    );
    return timerMins + taskMins;
  }

  function calculateStreak(state) {
    const { localIso, shiftDate } = getUtils();
    const todayStr = localIso();
    const activeToday = dayActivityMinutes(state, todayStr) > 0;
    let streak = 0;
    let offset = activeToday ? 0 : 1;
    while (offset < 365) {
      const dStr = shiftDate(offset);
      if (dayActivityMinutes(state, dStr) > 0) {
        streak++;
        offset++;
      } else {
        break;
      }
    }
    return { count: streak, activeToday };
  }

  function totalLoggedMinutesAllTime(state) {
    const sessions = state?.studySessions || {};
    const timerTotal = Object.values(sessions).reduce((a, b) => a + (Number(b) || 0), 0);
    const tasks = Array.isArray(state?.tasks) ? state.tasks : [];
    const taskTotal = tasks.reduce((a, x) => a + (x.status === "Completed" ? Number(x.duration) || 0 : 0), 0);
    return timerTotal + taskTotal;
  }

  function getSmartNextAction(state, roadmap, tFn, monthTitleFn) {
    const { localIso } = getUtils();
    const todayStr = localIso();
    const todayPending = (state.tasks || [])
      .filter(item => item.date === todayStr && item.status !== "Completed")
      .sort((a, b) => (b.priority === "High" ? 1 : 0) - (a.priority === "High" ? 1 : 0));
    if (todayPending.length) {
      const task = todayPending[0];
      return {
        title: tFn("nextActionTaskTitle", { title: task.title }),
        desc: tFn("nextActionTaskDesc", { duration: task.duration, category: task.category }),
        btn: tFn("nextActionTaskBtn"),
        action: "goto-tasks"
      };
    }
    const activeProject = (state.projects || []).find(p => p.status === "In progress" && Number(p.progress) < 100);
    if (activeProject) {
      return {
        title: tFn("nextActionProjTitle", { name: activeProject.name }),
        desc: tFn("nextActionProjDesc", { progress: activeProject.progress || 0 }),
        btn: tFn("nextActionProjBtn"),
        action: "goto-projects"
      };
    }
    const nextLab = (state.labs || []).find(l => (l.checkedItems || []).length < (l.checklist || []).length);
    if (nextLab) {
      return {
        title: tFn("nextActionLabTitle", { title: nextLab.title }),
        desc: tFn("nextActionLabDesc", { done: (nextLab.checkedItems || []).length, total: (nextLab.checklist || []).length }),
        btn: tFn("nextActionLabBtn"),
        labId: nextLab.id
      };
    }
    const nextMonth = (roadmap || []).find(m => monthProgress(state, roadmap, m.month) < 100);
    if (nextMonth) {
      return {
        title: tFn("nextActionMonthTitle", { month: nextMonth.month, title: monthTitleFn(nextMonth) }),
        desc: tFn("nextActionMonthDesc"),
        btn: tFn("nextActionMonthBtn"),
        action: "goto-roadmap"
      };
    }
    return {
      title: tFn("nextActionQuizTitle"),
      desc: tFn("nextActionQuizDesc"),
      btn: tFn("nextActionQuizBtn"),
      action: "goto-quiz"
    };
  }

  // ==================== IPV4 SUBNET ENGINE ====================
  function parseIPv4(ipStr) {
    const parts = String(ipStr || "").trim().split(".");
    if (parts.length !== 4) return null;
    const nums = parts.map(p => (/^\d+$/.test(p) ? Number(p) : -1));
    if (nums.some(n => n < 0 || n > 255)) return null;
    return (((nums[0] << 24) | (nums[1] << 16) | (nums[2] << 8) | nums[3]) >>> 0);
  }

  function intToIPv4(int) {
    return [(int >>> 24) & 255, (int >>> 16) & 255, (int >>> 8) & 255, int & 255].join(".");
  }

  function intToBinary(int) {
    return [24, 16, 8, 0].map(shift => ((int >>> shift) & 255).toString(2).padStart(8, "0")).join(".");
  }

  function classifyIPv4(ipInt) {
    const o1 = (ipInt >>> 24) & 255;
    const o2 = (ipInt >>> 16) & 255;
    const cls = o1 < 128 ? "Class A" : o1 < 192 ? "Class B" : o1 < 224 ? "Class C" : o1 < 240 ? "Class D (Multicast)" : "Class E";
    let scope = "Public";
    if (o1 === 10 || (o1 === 172 && o2 >= 16 && o2 <= 31) || (o1 === 192 && o2 === 168)) scope = "Private (RFC 1918)";
    else if (o1 === 127) scope = "Loopback";
    else if (o1 === 169 && o2 === 254) scope = "Link-Local (APIPA)";
    else if (o1 === 100 && o2 >= 64 && o2 <= 127) scope = "CGNAT (RFC 6598)";
    return `${cls} · ${scope}`;
  }

  function computeSubnet(ipStr, cidr) {
    const ipInt = parseIPv4(ipStr);
    if (ipInt === null) return null;
    const prefix = Math.max(0, Math.min(32, Number(cidr)));
    if (!Number.isFinite(prefix)) return null;
    const mask = prefix === 0 ? 0 : ((0xffffffff << (32 - prefix)) >>> 0);
    const wildcard = (~mask) >>> 0;
    const network = (ipInt & mask) >>> 0;
    const broadcast = (network | wildcard) >>> 0;
    const total = Math.pow(2, 32 - prefix);
    let usable, firstHost, lastHost;
    if (prefix === 32) {
      usable = 1; firstHost = intToIPv4(network); lastHost = intToIPv4(network);
    } else if (prefix === 31) {
      usable = 2; firstHost = intToIPv4(network); lastHost = intToIPv4(broadcast);
    } else {
      usable = Math.max(0, total - 2);
      firstHost = intToIPv4((network + 1) >>> 0);
      lastHost = intToIPv4((broadcast - 1) >>> 0);
    }
    return {
      ipInt, prefix, mask, wildcard, network, broadcast,
      networkStr: intToIPv4(network),
      broadcastStr: intToIPv4(broadcast),
      maskStr: intToIPv4(mask),
      wildcardStr: intToIPv4(wildcard),
      firstHost, lastHost,
      totalCount: total,
      usableCount: usable,
      total: total.toLocaleString(),
      usable: usable.toLocaleString(),
      scope: classifyIPv4(ipInt)
    };
  }

  function computeSubnetSplit(res, splitCount) {
    if (!res) return [];
    const splitBits = Math.log2(splitCount);
    if (!Number.isInteger(splitBits) || res.prefix + splitBits > 32) return [];
    const childPrefix = res.prefix + splitBits;
    const step = Math.pow(2, 32 - childPrefix);
    const rows = [];
    for (let i = 0; i < splitCount; i++) {
      const net = (res.network + i * step) >>> 0;
      const bcast = (net + step - 1) >>> 0;
      const first = childPrefix >= 31 ? intToIPv4(net) : intToIPv4((net + 1) >>> 0);
      const last = childPrefix >= 31 ? intToIPv4(bcast) : intToIPv4((bcast - 1) >>> 0);
      rows.push({
        index: i + 1,
        cidr: `${intToIPv4(net)}/${childPrefix}`,
        range: `${first} – ${last}`,
        broadcast: intToIPv4(bcast)
      });
    }
    return rows;
  }

  // ==================== IPAM DOMAIN ENGINE ====================
  function parseCIDR(cidrStr) {
    if (typeof cidrStr !== "string") return null;
    const parts = cidrStr.trim().split("/");
    if (parts.length !== 2) return null;
    const ipStr = parts[0].trim();
    const prefix = Number(parts[1].trim());
    if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) return null;
    const ipInt = parseIPv4(ipStr);
    if (ipInt === null) return null;
    const sub = computeSubnet(ipStr, prefix);
    if (!sub) return null;
    return {
      ipStr,
      prefix,
      ipInt,
      ...sub,
      usableHosts: sub.usableCount,
      firstUsableStr: sub.firstHost,
      lastUsableStr: sub.lastHost,
      canonicalCidr: `${sub.networkStr}/${prefix}`
    };
  }

  function checkSubnetOverlap(cidrA, cidrB) {
    const subA = typeof cidrA === "string" ? parseCIDR(cidrA) : cidrA;
    const subB = typeof cidrB === "string" ? parseCIDR(cidrB) : cidrB;
    if (!subA || !subB) return false;
    return Math.max(subA.network, subB.network) <= Math.min(subA.broadcast, subB.broadcast);
  }

  function findOverlappingNetwork(cidrStr, networksList, currentNetworkId = null, addressSpaceId = null) {
    const candidate = parseCIDR(cidrStr);
    if (!candidate) return null;
    for (const net of (networksList || [])) {
      if (currentNetworkId && net.id === currentNetworkId) continue;
      // Overlaps only apply within the same Address Space / VRF
      if (addressSpaceId && net.addressSpaceId && net.addressSpaceId !== addressSpaceId) continue;
      if (checkSubnetOverlap(candidate, net.cidr)) {
        return net;
      }
    }
    return null;
  }

  function validateGateway(gwIp, cidrStr) {
    const sub = parseCIDR(cidrStr);
    if (!sub) return { ok: false, reason: "invalidCidr", errorKey: "ipamErrInvalidCidr" };
    const str = String(gwIp || "").trim();
    if (!str) return { ok: true, gwIp: "" };
    const gwInt = parseIPv4(str);
    if (gwInt === null) return { ok: false, reason: "invalidGatewayIp", errorKey: "ipamErrInvalidGateway" };

    if (gwInt < sub.network || gwInt > sub.broadcast) {
      return { ok: false, reason: "gatewayOutsideSubnet", errorKey: "ipamErrGatewayOutsideSubnet" };
    }
    if (sub.prefix <= 30) {
      if (gwInt === sub.network) return { ok: false, reason: "gatewayCannotBeNetworkAddress", errorKey: "ipamErrGatewayCannotBeNetworkAddress" };
      if (gwInt === sub.broadcast) return { ok: false, reason: "gatewayCannotBeBroadcastAddress", errorKey: "ipamErrGatewayCannotBeBroadcastAddress" };
    }
    return { ok: true, gwInt, gwIp: intToIPv4(gwInt) };
  }

  function validateDhcpRange(startIp, endIp, cidrStr, gatewayIp = "") {
    const sStart = String(startIp || "").trim();
    const sEnd = String(endIp || "").trim();
    if (!sStart && !sEnd) return { ok: true, count: 0 };
    if ((sStart && !sEnd) || (!sStart && sEnd)) {
      return { ok: false, reason: "dhcpBothRequired", errorKey: "ipamErrDhcpInvalid" };
    }
    const sub = parseCIDR(cidrStr);
    if (!sub) return { ok: false, reason: "invalidCidr", errorKey: "ipamErrInvalidCidr" };

    const startInt = parseIPv4(sStart);
    const endInt = parseIPv4(sEnd);
    if (startInt === null || endInt === null) return { ok: false, reason: "invalidDhcpIp", errorKey: "ipamErrDhcpInvalid" };
    if (startInt > endInt) return { ok: false, reason: "dhcpStartGreaterThanEnd", errorKey: "ipamErrDhcpInvalid" };

    const firstInt = parseIPv4(sub.firstHost);
    const lastInt = parseIPv4(sub.lastHost);
    if (startInt < firstInt || endInt > lastInt) {
      return { ok: false, reason: "dhcpRangeOutsideUsable", errorKey: "ipamErrDhcpInvalid" };
    }

    if (gatewayIp) {
      const gwInt = parseIPv4(String(gatewayIp).trim());
      if (gwInt !== null && gwInt >= startInt && gwInt <= endInt) {
        return { ok: false, reason: "dhcpOverlapsGateway", errorKey: "ipamErrDhcpInvalid", count: (endInt - startInt + 1) };
      }
    }

    return { ok: true, startInt, endInt, count: (endInt - startInt + 1) };
  }

  function computeIpamUtilization(network, assignedAddressesList = []) {
    const sub = parseCIDR(network?.cidr);
    if (!sub) return { totalCount: 0, usableCount: 0, usedCount: 0, availableCount: 0, utilizationPercent: 0, totalHosts: 0, assignedCount: 0, availableHosts: 0, utilizationPct: 0 };

    const netId = network.id;
    const assignedSet = new Set();

    if (network.gateway) {
      const gw = String(network.gateway).trim();
      if (parseIPv4(gw) !== null) assignedSet.add(gw);
    }

    (assignedAddressesList || []).forEach(item => {
      if (item && item.networkId === netId && item.status !== "Available") {
        const ip = String(item.ip || "").trim();
        if (ip) assignedSet.add(ip);
      }
    });

    const usedCount = Math.min(sub.usableCount, assignedSet.size);
    const availableCount = Math.max(0, sub.usableCount - usedCount);
    const utilizationPercent = sub.usableCount > 0 ? Math.min(100, Math.round((usedCount / sub.usableCount) * 100)) : 100;

    return {
      totalCount: sub.totalCount,
      usableCount: sub.usableCount,
      usedCount,
      availableCount,
      utilizationPercent,
      firstHost: sub.firstHost,
      lastHost: sub.lastHost,
      totalHosts: sub.usableCount,
      assignedCount: usedCount,
      availableHosts: availableCount,
      utilizationPct: utilizationPercent
    };
  }

  function getNextAvailableIP(networkCidr, assignedAddressesList = [], gateway = "", count = 1) {
    const sub = parseCIDR(networkCidr);
    if (!sub || sub.usableCount <= 0) return [];

    const allocatedSet = new Set();
    if (gateway && parseIPv4(gateway) !== null) {
      allocatedSet.add(parseIPv4(String(gateway).trim()));
    }
    (assignedAddressesList || []).forEach(item => {
      const ipInt = parseIPv4(item.ip);
      if (ipInt !== null && item.status !== "Available") {
        allocatedSet.add(ipInt);
      }
    });

    const firstInt = parseIPv4(sub.firstHost);
    const lastInt = parseIPv4(sub.lastHost);
    const available = [];

    for (let cur = firstInt; cur <= lastInt && available.length < count; cur = (cur + 1) >>> 0) {
      if (!allocatedSet.has(cur)) {
        available.push(intToIPv4(cur));
      }
    }
    return available;
  }

  // ==================== INPUT VALIDATION ====================
  function validateEntity(type, data) {
    const errors = [];
    const str = v => String(v == null ? "" : v).trim();

    if (type === "task") {
      if (str(data.title).length < 2) errors.push("validationTitleShort");
      const dur = Number(data.duration);
      if (!Number.isFinite(dur) || dur < 5 || dur > 480) errors.push("validationInvalidNumber");
    } else if (type === "project") {
      if (str(data.name).length < 2) errors.push("validationTitleShort");
      const prog = Number(data.progress);
      if (!Number.isFinite(prog) || prog < 0 || prog > 100) errors.push("validationInvalidNumber");
    } else if (type === "lab") {
      if (str(data.title).length < 2) errors.push("validationTitleShort");
    } else if (type === "note") {
      if (str(data.title).length < 2) errors.push("validationTitleShort");
    } else if (type === "subject") {
      if (str(data.name).length < 2) errors.push("validationTitleShort");
      const prog = Number(data.progress ?? 0);
      if (!Number.isFinite(prog) || prog < 0 || prog > 100) errors.push("validationInvalidNumber");
    } else if (type === "resource") {
      if (str(data.name).length < 2) errors.push("validationTitleShort");
      if (!/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(str(data.url))) errors.push("validationInvalidUrl");
    } else if (type === "cert") {
      if (str(data.name).length < 2) errors.push("validationTitleShort");
      const r = Number(data.readiness);
      if (!Number.isFinite(r) || r < 0 || r > 100) errors.push("validationInvalidNumber");
    } else if (type === "flashcard") {
      if (str(data.q).length < 2 || str(data.a).length < 1) errors.push("validationRequired");
    } else if (type === "ipam_space") {
      if (str(data.name).length < 2) errors.push("validationTitleShort");
    } else if (type === "ipam_vlan") {
      const v = Number(data.vlanId);
      if (!Number.isInteger(v) || v < 1 || v > 4094) errors.push("ipamErrVlanRange");
      if (str(data.name).length < 2) errors.push("validationTitleShort");
    } else if (type === "ipam_network") {
      if (str(data.name).length < 2) errors.push("validationTitleShort");
      const sub = parseCIDR(data.cidr);
      if (!sub) errors.push("ipamErrInvalidCidr");
      if (data.gateway) {
        const gw = validateGateway(data.gateway, data.cidr);
        if (!gw.ok) errors.push("ipamErrInvalidGateway");
      }
      if (data.dhcpStart || data.dhcpEnd) {
        const dhcp = validateDhcpRange(data.dhcpStart, data.dhcpEnd, data.cidr, data.gateway);
        if (!dhcp.ok) errors.push("ipamErrDhcpInvalid");
      }
    } else if (type === "ipam_address") {
      if (parseIPv4(str(data.ip)) === null) errors.push("ipamErrInvalidIp");
      const status = data.status || "Assigned";
      if (!["Available", "Assigned", "Reserved", "Excluded"].includes(status)) errors.push("validationRequired");
    } else if (type === "ipam_device") {
      if (str(data.hostname).length < 2) errors.push("validationTitleShort");
    } else if (type === "cmdb_asset") {
      if (str(data.name).length < 2) errors.push("validationTitleShort");
      if (str(data.assetTag).length < 2) errors.push("validationRequired");
    } else if (type === "server_rack") {
      if (str(data.name).length < 2) errors.push("validationTitleShort");
      const u = Number(data.totalUnits);
      if (!Number.isInteger(u) || u < 1 || u > 52) errors.push("validationInvalidNumber");
    }
    return { ok: errors.length === 0, errors };
  }

  // ==================== GLOBAL SEARCH ====================
  function collectSearchResults(state, data, navItems, tFn, monthTitleFn, enDict, term) {
    const q = String(term || "").trim().toLowerCase();
    if (!q) return [];
    const results = [];
    navItems.forEach(key => {
      if (tFn(key).toLowerCase().includes(q) || (enDict[key] || "").toLowerCase().includes(q) || key.includes(q)) {
        results.push({ label: tFn(key), type: tFn("dashboard"), route: key });
      }
    });
    if ("subnet cidr ip mask wildcard".includes(q) || q.includes("subnet") || q.includes("حاسبة")) {
      results.push({ label: tFn("tabSubnet"), type: tFn("toolkit"), route: "toolkit", toolkitTab: "subnet" });
    }
    if ("quiz flashcard exam".includes(q) || q.includes("quiz") || q.includes("اختبار") || q.includes("بطاقات")) {
      results.push({ label: tFn("tabStudy"), type: tFn("toolkit"), route: "toolkit", toolkitTab: "study" });
    }
    (data.cliReference || []).forEach(c => {
      if (`${c.title} ${c.command} ${c.category} ${c.description}`.toLowerCase().includes(q)) {
        results.push({ label: `${c.title} (${c.category})`, type: "CLI", route: "toolkit", toolkitTab: "cli", filter: c.title });
      }
    });
    (data.roadmap || []).forEach(m => {
      const text = `${m.title} ${m.titleAr || ""} ${m.project} ${(m.topics || []).join(" ")}`.toLowerCase();
      if (text.includes(q)) {
        results.push({ label: `${tFn("monthLabel")} ${m.month}: ${monthTitleFn(m)}`, type: tFn("roadmap"), route: "roadmap", month: m.month });
      }
    });
    (state.tasks || []).forEach(item => {
      if (`${item.title} ${item.category} ${item.description}`.toLowerCase().includes(q)) {
        results.push({ label: item.title, type: tFn("tasks"), route: "tasks", filter: item.title });
      }
    });
    (state.projects || []).forEach(p => {
      if (`${p.name} ${p.description} ${(p.technologies || []).join(" ")}`.toLowerCase().includes(q)) {
        results.push({ label: p.name, type: tFn("projects"), route: "projects" });
      }
    });
    (state.labs || []).forEach(l => {
      if (`${l.title} ${l.objective} ${(l.software || []).join(" ")}`.toLowerCase().includes(q)) {
        results.push({ label: l.title, type: tFn("labs"), route: "labs", labId: l.id });
      }
    });
    (state.subjects || []).forEach(s => {
      if (`${s.name} ${s.description} ${s.category} ${(s.tags || []).join(" ")}`.toLowerCase().includes(q)) {
        results.push({ label: s.name, type: tFn("subjectsSectionTitle"), route: "notes", subjectId: s.id });
      }
    });
    (state.notes || []).forEach(n => {
      if (`${n.title} ${n.content} ${n.category} ${(n.tags || []).join(" ")}`.toLowerCase().includes(q)) {
        results.push({ label: n.title, type: tFn("notes"), route: "notes", filter: n.title });
      }
    });
    (state.certifications || []).forEach(c => {
      if (`${c.name} ${c.provider} ${(c.topics || []).join(" ")}`.toLowerCase().includes(q)) {
        results.push({ label: c.name, type: tFn("certs"), route: "certs" });
      }
    });
    (state.resources || []).forEach(r => {
      if (`${r.name} ${r.description} ${r.category}`.toLowerCase().includes(q)) {
        results.push({ label: r.name, type: tFn("resources"), route: "resources", filter: r.name });
      }
    });
    (state.ipamNetworks || []).forEach(net => {
      if (`${net.name} ${net.cidr} ${net.location || ""} ${net.description || ""}`.toLowerCase().includes(q)) {
        results.push({ label: `${net.name} (${net.cidr})`, type: "IPAM", route: "ipam", filter: net.name });
      }
    });
    (state.ipamAddresses || []).forEach(addr => {
      if (`${addr.ip} ${addr.hostname || ""} ${addr.mac || ""} ${addr.description || ""}`.toLowerCase().includes(q)) {
        results.push({ label: `${addr.ip} - ${addr.hostname || "IP"}`, type: "IPAM", route: "ipam", filter: addr.ip });
      }
    });
    (state.ipamDevices || []).forEach(dev => {
      if (`${dev.hostname} ${dev.vendor || ""} ${dev.model || ""} ${dev.location || ""}`.toLowerCase().includes(q)) {
        results.push({ label: `${dev.hostname} (${dev.type})`, type: "IPAM", route: "ipam", filter: dev.hostname });
      }
    });
    return results.slice(0, 10);
  }

  function computeContentHash(input) {
    const str = typeof input === "string" ? input : JSON.stringify(input || "");
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= ch + i;
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    return ((h1 >>> 0).toString(16).padStart(8, "0") + (h2 >>> 0).toString(16).padStart(8, "0"));
  }

  // ==================== IPV6 & EUI-64 ENGINE ====================
  function parseIPv6(ipStr) {
    if (typeof ipStr !== "string") return null;
    let s = ipStr.trim().split("%")[0].toLowerCase();
    if (!s) return null;
    const parts = s.split("::");
    if (parts.length > 2) return null;
    let left = parts[0] ? parts[0].split(":") : [];
    let right = parts.length === 2 && parts[1] ? parts[1].split(":") : [];
    const total = left.length + right.length;
    if (parts.length === 2) {
      if (total > 7) return null;
      const zeros = Array(8 - total).fill("0");
      left = [...left, ...zeros, ...right];
    } else {
      if (total !== 8) return null;
    }
    let val = 0n;
    for (const h of left) {
      if (!/^[0-9a-f]{1,4}$/.test(h)) return null;
      val = (val << 16n) | BigInt(parseInt(h, 16));
    }
    return val;
  }

  function formatIPv6(bigInt) {
    if (typeof bigInt !== "bigint") return "";
    const words = [];
    for (let i = 7; i >= 0; i--) {
      words.push(Number((bigInt >> BigInt(i * 16)) & 0xffffn));
    }
    let bestStart = -1, bestLen = 0, curStart = -1, curLen = 0;
    for (let i = 0; i < 8; i++) {
      if (words[i] === 0) {
        if (curStart === -1) { curStart = i; curLen = 1; }
        else curLen++;
        if (curLen > bestLen && curLen >= 2) {
          bestStart = curStart; bestLen = curLen;
        }
      } else {
        curStart = -1; curLen = 0;
      }
    }
    if (bestLen >= 2) {
      const left = words.slice(0, bestStart).map(w => w.toString(16)).join(":");
      const right = words.slice(bestStart + bestLen).map(w => w.toString(16)).join(":");
      return (left ? left : "") + "::" + (right ? right : "");
    }
    return words.map(w => w.toString(16)).join(":");
  }

  function classifyIPv6(bigInt) {
    if (typeof bigInt !== "bigint") return "Invalid";
    if (bigInt === 0n) return "Unspecified (::)";
    if (bigInt === 1n) return "Loopback (::1)";
    const fe80 = parseIPv6("fe80::");
    const febf = parseIPv6("febf:ffff:ffff:ffff:ffff:ffff:ffff:ffff");
    if (bigInt >= fe80 && bigInt <= febf) return "Link-Local (fe80::/10)";
    const fc00 = parseIPv6("fc00::");
    const fdff = parseIPv6("fdff:ffff:ffff:ffff:ffff:ffff:ffff:ffff");
    if (bigInt >= fc00 && bigInt <= fdff) return "Unique Local (ULA fc00::/7)";
    const ff00 = parseIPv6("ff00::");
    const ffff = parseIPv6("ffff:ffff:ffff:ffff:ffff:ffff:ffff:ffff");
    if (bigInt >= ff00 && bigInt <= ffff) return "Multicast (ff00::/8)";
    const docStart = parseIPv6("2001:db8::");
    const docEnd = parseIPv6("2001:db8:ffff:ffff:ffff:ffff:ffff:ffff");
    if (bigInt >= docStart && bigInt <= docEnd) return "Documentation (2001:db8::/32)";
    const guaStart = parseIPv6("2000::");
    const guaEnd = parseIPv6("3fff:ffff:ffff:ffff:ffff:ffff:ffff:ffff");
    if (bigInt >= guaStart && bigInt <= guaEnd) return "Global Unicast (GUA 2000::/3)";
    return "Special / Reserved";
  }

  function computeIPv6Subnet(ipStr, prefix = 64) {
    const bigInt = parseIPv6(ipStr);
    if (bigInt === null) return null;
    const p = Math.max(0, Math.min(128, Number(prefix)));
    if (!Number.isFinite(p)) return null;

    const mask = p === 0 ? 0n : (((1n << BigInt(p)) - 1n) << BigInt(128 - p));
    const network = bigInt & mask;
    const lastAddr = network | (p === 128 ? 0n : ((1n << BigInt(128 - p)) - 1n));
    const hostBits = 128 - p;
    let totalCount;
    if (hostBits === 0) totalCount = "1";
    else if (hostBits <= 62) totalCount = (1n << BigInt(hostBits)).toLocaleString();
    else totalCount = `2^${hostBits} (${(1n << BigInt(64)).toLocaleString()}×${(1n << BigInt(hostBits - 64)).toLocaleString()})`;

    return {
      ipStr,
      prefix: p,
      networkStr: formatIPv6(network),
      firstHost: formatIPv6(network),
      lastHost: formatIPv6(lastAddr),
      totalCount,
      hostBits,
      scope: classifyIPv6(bigInt),
      canonicalCidr: `${formatIPv6(network)}/${p}`,
      recommendation: p === 48 ? "Typical Enterprise Site (/48 = 65,536 /64 subnets)" :
                      p === 56 ? "Small Branch / SOHO (/56 = 256 /64 subnets)" :
                      p === 64 ? "Standard LAN Subnet (Required for SLAAC)" :
                      p === 127 ? "Point-to-Point Router Link (RFC 6164)" :
                      p === 128 ? "Loopback / Single Host" : "Custom Prefix"
    };
  }

  function eui64(macAddress, prefixStr = "2001:db8:1::/64") {
    const clean = String(macAddress || "").replace(/[^0-9a-fA-F]/g, "").toLowerCase();
    if (clean.length !== 12) return { ok: false, error: "Invalid MAC address (must be 12 hexadecimal characters)" };
    const bytes = [];
    for (let i = 0; i < 12; i += 2) {
      bytes.push(parseInt(clean.slice(i, i + 2), 16));
    }
    bytes[0] ^= 0x02; // Flip universal/local bit
    const iidWords = [
      (bytes[0] << 8) | bytes[1],
      (bytes[2] << 8) | 0xff,
      (0xfe << 8) | bytes[3],
      (bytes[4] << 8) | bytes[5]
    ];
    const iidBig = (BigInt(iidWords[0]) << 48n) | (BigInt(iidWords[1]) << 32n) | (BigInt(iidWords[2]) << 16n) | BigInt(iidWords[3]);
    const iidStr = iidWords.map(w => w.toString(16).padStart(4, "0")).join(":");

    const pIp = prefixStr.split("/")[0];
    const pBig = parseIPv6(pIp) || 0n;
    const pMask = ((1n << 64n) - 1n) << 64n;
    const net64 = pBig & pMask;
    const fullBig = net64 | iidBig;
    const linkLocalBig = (parseIPv6("fe80::") & pMask) | iidBig;

    return {
      ok: true,
      macNormalized: clean.match(/.{1,2}/g).join(":"),
      interfaceId: iidStr,
      fullIpv6: formatIPv6(fullBig),
      linkLocal: formatIPv6(linkLocalBig),
      slaacCidr: `${formatIPv6(fullBig)}/64`
    };
  }

  // ==================== VISUAL SUBNET ALLOCATION MAP ====================
  function generateSubnetAllocationMap(parentCidr, subnetsList = []) {
    const parent = parseCIDR(parentCidr);
    if (!parent) return null;

    const contained = (subnetsList || [])
      .map(s => {
        const parsed = parseCIDR(s.cidr);
        return parsed ? { ...s, parsed } : null;
      })
      .filter(s => s && s.parsed.network >= parent.network && s.parsed.broadcast <= parent.broadcast)
      .sort((a, b) => a.parsed.network - b.parsed.network);

    const blocks = [];
    let cur = parent.network;
    let allocatedHosts = 0;

    for (const item of contained) {
      if (item.parsed.network > cur) {
        const freeCount = (item.parsed.network - cur) >>> 0;
        blocks.push({
          type: "free",
          name: "Free / Available",
          startIp: intToIPv4(cur),
          endIp: intToIPv4((item.parsed.network - 1) >>> 0),
          hostCount: freeCount,
          pct: Number(((freeCount / parent.totalCount) * 100).toFixed(1))
        });
      }
      blocks.push({
        type: "allocated",
        id: item.id,
        name: item.name,
        cidr: item.cidr,
        startIp: item.parsed.networkStr,
        endIp: item.parsed.broadcastStr,
        hostCount: item.parsed.totalCount,
        pct: Number(((item.parsed.totalCount / parent.totalCount) * 100).toFixed(1)),
        vlanId: item.vlanId
      });
      allocatedHosts += item.parsed.totalCount;
      cur = (item.parsed.broadcast + 1) >>> 0;
    }

    if (cur <= parent.broadcast) {
      const trailingFree = (parent.broadcast - cur + 1) >>> 0;
      blocks.push({
        type: "free",
        name: "Free / Available",
        startIp: intToIPv4(cur),
        endIp: intToIPv4(parent.broadcast),
        hostCount: trailingFree,
        pct: Number(((trailingFree / parent.totalCount) * 100).toFixed(1))
      });
    }

    const freeHosts = Math.max(0, parent.totalCount - allocatedHosts);
    const utilizationPct = parent.totalCount > 0 ? Math.round((allocatedHosts / parent.totalCount) * 100) : 0;

    return {
      parentCidr,
      parentNetwork: parent.networkStr,
      totalHosts: parent.totalCount,
      allocatedHosts,
      freeHosts,
      utilizationPct,
      blocks
    };
  }

  // ==================== SPEED SUBNETTING CHALLENGE ====================
  const SUBNET_QUESTIONS_BANK = [
    {
      type: "network",
      difficulty: "easy",
      ip: "192.168.10.138",
      cidr: 26,
      question: "What is the Network ID for 192.168.10.138/26?",
      questionAr: "ما هو عنوان الشبكة (Network ID) لـ 192.168.10.138/26؟",
      answer: "192.168.10.128",
      options: ["192.168.10.128", "192.168.10.0", "192.168.10.64", "192.168.10.192"],
      explanation: "/26 has a block size of 64. Multiples of 64: 0, 64, 128, 192. 138 falls between 128 and 191, so the network address is 192.168.10.128.",
      explanationAr: "القناع /26 يعطي حجم كتلة (Block Size) قدره 64. مضاعفات 64 هي 0، 64، 128، 192. الرقم 138 يقع بين 128 و191، إذن عنوان الشبكة هو 192.168.10.128.",
      points: 50
    },
    {
      type: "broadcast",
      difficulty: "easy",
      ip: "172.16.50.45",
      cidr: 28,
      question: "What is the Broadcast Address for 172.16.50.45/28?",
      questionAr: "ما هو عنوان البث (Broadcast Address) لـ 172.16.50.45/28؟",
      answer: "172.16.50.47",
      options: ["172.16.50.47", "172.16.50.63", "172.16.50.31", "172.16.50.255"],
      explanation: "/28 has a block size of 16. Multiples of 16: 0, 16, 32, 48. Subnet is 172.16.50.32, so the broadcast address is 32 + 16 - 1 = 172.16.50.47.",
      explanationAr: "القناع /28 يعطي حجم كتلة 16. مضاعفات 16: 0، 16، 32، 48. الشبكة هي 172.16.50.32، إذن عنوان البث هو 32 + 16 - 1 = 172.16.50.47.",
      points: 50
    },
    {
      type: "usable_hosts",
      difficulty: "easy",
      cidr: 27,
      question: "How many usable host IP addresses are available in a /27 subnet?",
      questionAr: "كم عدد عناوين الأجهزة المتاحة (Usable Hosts) في شبكة /27؟",
      answer: "30",
      options: ["30", "32", "28", "62"],
      explanation: "32 - 27 = 5 host bits. 2^5 = 32 total addresses. Subtract 2 for network and broadcast = 30 usable hosts.",
      explanationAr: "32 - 27 = 5 بت للأجهزة. 2^5 = 32 عنواناً كلياً. نطرح 2 للشبكة والبث = 30 عنواناً متاحاً.",
      points: 50
    },
    {
      type: "mask",
      difficulty: "medium",
      cidr: 21,
      question: "What is the dotted-decimal subnet mask for a /21 prefix?",
      questionAr: "ما هو قناع الشبكة بالعلامة العشرية النقطية لسابقة /21؟",
      answer: "255.255.248.0",
      options: ["255.255.248.0", "255.255.252.0", "255.255.240.0", "255.255.254.0"],
      explanation: "/21 has 8 + 8 + 5 bits = 255.255.(256 - 2^(8-5)).0 = 255.255.248.0.",
      explanationAr: "السابقة /21 تتكون من 8 + 8 + 5 بت = 255.255.(256 - 8).0 = 255.255.248.0.",
      points: 100
    },
    {
      type: "first_usable",
      difficulty: "medium",
      ip: "10.20.30.0",
      cidr: 23,
      question: "What is the first usable host IP for 10.20.30.0/23?",
      questionAr: "ما هو أول عنوان متاح لجهاز في الشبكة 10.20.30.0/23؟",
      answer: "10.20.30.1",
      options: ["10.20.30.1", "10.20.30.0", "10.20.29.1", "10.20.31.1"],
      explanation: "Network is 10.20.30.0 (30 is even for block size 2 in octet 3). First usable is Network + 1 = 10.20.30.1.",
      explanationAr: "عنوان الشبكة هو 10.20.30.0 (العدد 30 زوجي لحجم كتلة 2 في الخانة الثالثة). أول جهاز هو الشبكة + 1 = 10.20.30.1.",
      points: 100
    },
    {
      type: "wildcard",
      difficulty: "medium",
      cidr: 22,
      question: "What is the wildcard mask for a /22 subnet?",
      questionAr: "ما هو قناع البدل (Wildcard Mask) لشبكة /22؟",
      answer: "0.0.3.255",
      options: ["0.0.3.255", "0.0.7.255", "0.0.1.255", "0.0.15.255"],
      explanation: "Subnet mask is 255.255.252.0. Subtract from 255.255.255.255: (255-255).(255-255).(255-252).(255-0) = 0.0.3.255.",
      explanationAr: "قناع الشبكة هو 255.255.252.0. بالطرح من 255.255.255.255 نحصل على: 0.0.3.255.",
      points: 100
    },
    {
      type: "eui64",
      difficulty: "hard",
      mac: "00:1A:2B:3C:4D:5E",
      prefix: "2001:db8:1::/64",
      question: "Given MAC 00:1A:2B:3C:4D:5E and prefix 2001:db8:1::/64, what is the EUI-64 generated IPv6 address?",
      questionAr: "بافتراض MAC 00:1A:2B:3C:4D:5E وسابقة 2001:db8:1::/64، ما هو عنوان IPv6 المولد بـ EUI-64؟",
      answer: "2001:db8:1:0:21a:2bff:fe3c:4d5e",
      options: [
        "2001:db8:1:0:21a:2bff:fe3c:4d5e",
        "2001:db8:1:0:1a:2bff:fe3c:4d5e",
        "2001:db8:1:0:21a:2bfe:ff3c:4d5e",
        "fe80::21a:2bff:fe3c:4d5e"
      ],
      explanation: "1) Split MAC: 00:1A:2B and 3C:4D:5E. 2) Insert FFFE in middle: 001A:2BFF:FE3C:4D5E. 3) Invert bit 7 of byte 0: 00 -> 02. Result: 2001:db8:1:0:21a:2bff:fe3c:4d5e.",
      explanationAr: "1) نقسم MAC: 00:1A:2B و 3C:4D:5E. 2) ندرج FFFE في المنتصف. 3) نعكس البت السابع في أول بايت: 00 تصبح 02. العنوان الناتج: 2001:db8:1:0:21a:2bff:fe3c:4d5e.",
      points: 150
    },
    {
      type: "vlsm",
      difficulty: "hard",
      question: "You need 55 usable host addresses for a server subnet. What is the most efficient CIDR prefix?",
      questionAr: "تحتاج إلى 55 عنوان جهاز متاح لشبكة خوادم. ما هي السابقة الأكثر كفاءة (CIDR)؟",
      answer: "/26",
      options: ["/26", "/25", "/27", "/24"],
      explanation: "2^5 - 2 = 30 (too small). 2^6 - 2 = 62 usable hosts. 32 - 6 = 26 bits for network. Therefore, /26 is the most efficient prefix.",
      explanationAr: "القناع /27 يوفر 30 جهازاً (غير كافٍ). القناع /26 يوفر 62 جهازاً (يكفي 55 مع أقل هدر). إذن /26 هو الاختيار الأمثل.",
      points: 150
    }
  ];

  function generateSubnetChallenge(difficulty = "all", index = -1) {
    let pool = SUBNET_QUESTIONS_BANK;
    if (difficulty && difficulty !== "all") {
      pool = SUBNET_QUESTIONS_BANK.filter(q => q.difficulty === difficulty);
      if (!pool.length) pool = SUBNET_QUESTIONS_BANK;
    }
    const idx = index >= 0 && index < pool.length ? index : Math.floor(Math.random() * pool.length);
    const item = pool[idx];
    // Return shuffled options
    const shuffled = [...item.options].sort(() => Math.random() - 0.5);
    return {
      id: `sc-${idx}-${Date.now()}`,
      index: idx,
      totalCount: pool.length,
      difficulty: item.difficulty,
      question: item.question,
      questionAr: item.questionAr,
      options: shuffled,
      answer: item.answer,
      explanation: item.explanation,
      explanationAr: item.explanationAr,
      points: item.points
    };
  }

  function validateSubnetAnswer(challenge, selectedAnswer) {
    if (!challenge) return { correct: false, points: 0 };
    const cleanUser = String(selectedAnswer || "").trim().toLowerCase();
    const cleanCorrect = String(challenge.answer || "").trim().toLowerCase();
    const isCorrect = cleanUser === cleanCorrect;
    return {
      correct: isCorrect,
      points: isCorrect ? (challenge.points || 50) : 0,
      explanation: challenge.explanation,
      explanationAr: challenge.explanationAr
    };
  }

  // ==================== CMDB & RACK ELEVATION ENGINE ====================
  function calculateRackUtilization(rack, assetsList = []) {
    const totalUnits = Number(rack?.totalUnits) || 42;
    const maxPower = Number(rack?.maxPowerWatts) || 5000;
    const rackAssets = (assetsList || []).filter(a => a && a.rackId === rack?.id);

    const unitMap = [];
    const occupiedSet = new Set();
    let totalPower = 0;

    const assetUnitMap = new Map();
    for (const a of rackAssets) {
      const startU = Number(a.rackUnit) || 0;
      const height = Math.max(1, Number(a.rackHeight) || 1);
      totalPower += Number(a.powerWatts) || 0;
      for (let u = startU; u < startU + height && u <= totalUnits; u++) {
        occupiedSet.add(u);
        assetUnitMap.set(u, {
          asset: a,
          isTop: u === (startU + height - 1),
          isBottom: u === startU,
          height
        });
      }
    }

    for (let u = totalUnits; u >= 1; u--) {
      const info = assetUnitMap.get(u) || null;
      unitMap.push({
        unit: u,
        occupied: Boolean(info),
        asset: info ? info.asset : null,
        isTop: info ? info.isTop : false,
        isBottom: info ? info.isBottom : false
      });
    }

    const occupiedUnits = occupiedSet.size;
    const freeUnits = Math.max(0, totalUnits - occupiedUnits);
    const utilizationPct = totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0;
    const powerPct = maxPower > 0 ? Math.round((totalPower / maxPower) * 100) : 0;

    return {
      rackId: rack?.id,
      rackName: rack?.name,
      totalUnits,
      occupiedUnits,
      freeUnits,
      utilizationPct,
      totalPower,
      maxPower,
      powerPct,
      unitMap
    };
  }

  function buildCiDependencyTree(assetId, assetsList = []) {
    const assetMap = new Map((assetsList || []).map(a => [a.id, a]));
    const target = assetMap.get(assetId);
    if (!target) return null;

    const upstream = (target.dependencies || []).map(id => assetMap.get(id)).filter(Boolean);
    const downstream = (assetsList || []).filter(a => a && a.id !== target.id && (a.dependencies || []).includes(target.id));

    let impactSeverity = "Low";
    if (downstream.length >= 3 || target.type === "UPS" || target.type === "Firewall" || target.type === "Switch") {
      impactSeverity = downstream.length >= 2 ? "Critical" : "High";
    } else if (downstream.length >= 1) {
      impactSeverity = "Medium";
    }

    return {
      target,
      upstream,
      downstream,
      impactCount: downstream.length,
      impactSeverity
    };
  }

  // ==================== FIREWALL POLICY & SECURITY AUDITOR ====================
  function parsePortSpec(portSpec) {
    if (portSpec == null || String(portSpec).trim().toLowerCase() === "any") {
      return { isAny: true, ports: new Set(), ranges: [] };
    }
    const ports = new Set();
    const ranges = [];
    const tokens = String(portSpec).split(",");
    for (const t of tokens) {
      const trimmed = t.trim();
      if (!trimmed) continue;
      if (trimmed.includes("-")) {
        const [minStr, maxStr] = trimmed.split("-");
        const min = Number(minStr);
        const max = Number(maxStr);
        if (Number.isInteger(min) && Number.isInteger(max) && min <= max) {
          ranges.push({ min, max });
        }
      } else {
        const p = Number(trimmed);
        if (Number.isInteger(p)) ports.add(p);
      }
    }
    return { isAny: false, ports, ranges };
  }

  function matchesPortSpec(port, portSpec) {
    const spec = typeof portSpec === "object" && portSpec.isAny !== undefined ? portSpec : parsePortSpec(portSpec);
    if (spec.isAny) return true;
    const p = Number(port);
    if (!Number.isInteger(p)) return false;
    if (spec.ports.has(p)) return true;
    for (const r of spec.ranges) {
      if (p >= r.min && p <= r.max) return true;
    }
    return false;
  }

  function isIpInScope(ip, scopeCidr) {
    if (!scopeCidr || scopeCidr.toLowerCase() === "any" || scopeCidr === "0.0.0.0/0") return true;
    const ipInt = parseIPv4(ip);
    if (ipInt === null) return false;
    const cidr = parseCIDR(scopeCidr);
    if (!cidr) {
      const singleIp = parseIPv4(scopeCidr);
      return singleIp !== null && ipInt === singleIp;
    }
    return ipInt >= cidr.network && ipInt <= cidr.broadcast;
  }

  function isCidrScopeContained(containerCidr, subsetCidr) {
    if (!containerCidr || containerCidr.toLowerCase() === "any" || containerCidr === "0.0.0.0/0") return true;
    if (!subsetCidr || subsetCidr.toLowerCase() === "any" || subsetCidr === "0.0.0.0/0") return false;

    const subA = parseCIDR(containerCidr) || (parseIPv4(containerCidr) !== null ? { network: parseIPv4(containerCidr), broadcast: parseIPv4(containerCidr) } : null);
    const subB = parseCIDR(subsetCidr) || (parseIPv4(subsetCidr) !== null ? { network: parseIPv4(subsetCidr), broadcast: parseIPv4(subsetCidr) } : null);
    if (!subA || !subB) return false;
    return subA.network <= subB.network && subA.broadcast >= subB.broadcast;
  }

  function isPortSpecContained(containerPort, subsetPort) {
    const specA = parsePortSpec(containerPort);
    const specB = parsePortSpec(subsetPort);
    if (specA.isAny) return true;
    if (specB.isAny) return false;
    for (const p of specB.ports) {
      if (!matchesPortSpec(p, specA)) return false;
    }
    for (const r of specB.ranges) {
      if (!matchesPortSpec(r.min, specA) || !matchesPortSpec(r.max, specA)) return false;
    }
    return true;
  }

  function simulateFirewallDecision(packet, ruleSet) {
    const pkt = {
      srcIp: packet.srcIp || "0.0.0.0",
      dstIp: packet.dstIp || "0.0.0.0",
      protocol: (packet.protocol || "TCP").toUpperCase(),
      dstPort: Number(packet.dstPort) || 80
    };
    const rules = Array.isArray(ruleSet) ? ruleSet.filter(r => r && r.enabled !== false) : [];

    for (let i = 0; i < rules.length; i++) {
      const r = rules[i];
      const protoMatch = !r.protocol || r.protocol.toUpperCase() === "ANY" || r.protocol.toUpperCase() === pkt.protocol;
      if (!protoMatch) continue;

      const srcMatch = isIpInScope(pkt.srcIp, r.srcCidr || r.source);
      if (!srcMatch) continue;

      const dstMatch = isIpInScope(pkt.dstIp, r.dstCidr || r.destination);
      if (!dstMatch) continue;

      const portMatch = pkt.protocol === "ICMP" || matchesPortSpec(pkt.dstPort, r.dstPort || r.port);
      if (!portMatch) continue;

      const action = (r.action || "PERMIT").toUpperCase();
      return {
        action: action === "ALLOW" ? "PERMIT" : action,
        matchedRule: r,
        ruleIndex: i,
        evaluatedRulesCount: i + 1,
        reason: `Matched Rule #${i + 1} (${r.name || r.id})`
      };
    }

    return {
      action: "DENY",
      matchedRule: null,
      ruleIndex: -1,
      evaluatedRulesCount: rules.length,
      reason: "Implicit Deny (Default policy at end of chain)"
    };
  }

  function auditFirewallPolicyShadowing(rules) {
    const list = Array.isArray(rules) ? rules.filter(r => r && r.enabled !== false) : [];
    const anomalies = [];
    const shadowed = [];
    const redundant = [];

    for (let i = 0; i < list.length; i++) {
      const ruleA = list[i];
      const actA = (ruleA.action || "PERMIT").toUpperCase();

      for (let j = i + 1; j < list.length; j++) {
        const ruleB = list[j];
        const actB = (ruleB.action || "PERMIT").toUpperCase();

        const protoContained = !ruleA.protocol || ruleA.protocol.toUpperCase() === "ANY" || ruleA.protocol.toUpperCase() === (ruleB.protocol || "ANY").toUpperCase();
        if (!protoContained) continue;

        const srcContained = isCidrScopeContained(ruleA.srcCidr || ruleA.source, ruleB.srcCidr || ruleB.source);
        if (!srcContained) continue;

        const dstContained = isCidrScopeContained(ruleA.dstCidr || ruleA.destination, ruleB.dstCidr || ruleB.destination);
        if (!dstContained) continue;

        const portContained = isPortSpecContained(ruleA.dstPort || ruleA.port, ruleB.dstPort || ruleB.port);
        if (!portContained) continue;

        if (actA === actB) {
          redundant.push({
            ruleIndex: j,
            rule: ruleB,
            supersededBy: ruleA,
            supersededByIndex: i,
            reason: `Rule #${j + 1} (${ruleB.name || ruleB.id}) is redundant; already fully permitted/denied by Rule #${i + 1} (${ruleA.name || ruleA.id}).`
          });
        } else {
          shadowed.push({
            ruleIndex: j,
            rule: ruleB,
            shadowedBy: ruleA,
            shadowedByIndex: i,
            reason: `Rule #${j + 1} (${ruleB.name || ruleB.id}) is shadowed and will NEVER execute; intercepted with opposite action by Rule #${i + 1} (${ruleA.name || ruleA.id}).`
          });
        }
      }
    }

    return {
      shadowedRules: shadowed,
      redundantRules: redundant,
      anomaliesCount: shadowed.length + redundant.length
    };
  }

  function auditDeviceConfig(rawConfig, platform = "cisco_ios") {
    const text = String(rawConfig || "");
    const lines = text.split(/\r?\n/).map(l => l.trim());
    const lower = text.toLowerCase();
    const checks = [];

    // Check 1: Enable Secret
    const hasSecret = lines.some(l => /^enable\s+secret/i.test(l));
    const hasWeakPass = lines.some(l => /^enable\s+password/i.test(l));
    checks.push({
      id: "CIS-01",
      category: "Authentication",
      title: "Strong Privileged Secret (enable secret)",
      severity: "CRITICAL",
      status: hasSecret ? "PASS" : "FAIL",
      detail: hasSecret
        ? "Cryptographic enable secret configured."
        : (hasWeakPass ? "Weak reversible 'enable password' found instead of 'enable secret'." : "No privileged enable secret found."),
      remediation: "configure terminal\nenable secret <StrongSecretKey>"
    });

    // Check 2: Password Encryption
    const hasPassEncrypt = lines.some(l => /^service\s+password-encryption/i.test(l));
    checks.push({
      id: "CIS-02",
      category: "Authentication",
      title: "Service Password Encryption",
      severity: "HIGH",
      status: hasPassEncrypt ? "PASS" : "FAIL",
      detail: hasPassEncrypt ? "service password-encryption active." : "Plaintext password storage allowed.",
      remediation: "service password-encryption"
    });

    // Check 3: Secure Management (No Telnet on VTY)
    const hasTelnet = lines.some(l => /transport\s+input\s+.*telnet/i.test(l) || /transport\s+input\s+all/i.test(l));
    const hasSshOnly = lines.some(l => /transport\s+input\s+ssh/i.test(l));
    checks.push({
      id: "CIS-03",
      category: "Management",
      title: "Enforce SSH and Disable Telnet on VTY",
      severity: "CRITICAL",
      status: (!hasTelnet && hasSshOnly) ? "PASS" : "FAIL",
      detail: hasTelnet ? "Insecure unencrypted Telnet management allowed on VTY." : (hasSshOnly ? "VTY lines restricted to SSH only." : "VTY lines transport input not explicitly restricted to SSH."),
      remediation: "line vty 0 4\ntransport input ssh\nlogin local"
    });

    // Check 4: SSH Version 2
    const hasSshV2 = lines.some(l => /^ip\s+ssh\s+version\s+2/i.test(l));
    checks.push({
      id: "CIS-04",
      category: "Management",
      title: "Enforce SSHv2 Protocol",
      severity: "HIGH",
      status: hasSshV2 ? "PASS" : "FAIL",
      detail: hasSshV2 ? "SSH version 2 enforced." : "SSHv2 not explicitly enforced (vulnerable to v1 downgrade).",
      remediation: "ip ssh version 2\nip ssh time-out 60\nip ssh authentication-retries 3"
    });

    // Check 5: Insecure HTTP Server Disabled
    const hasHttpServer = lines.some(l => /^ip\s+http\s+server\s*$/i.test(l)) && !lines.some(l => /^no\s+ip\s+http\s+server/i.test(l));
    checks.push({
      id: "CIS-05",
      category: "Services",
      title: "Disable Insecure HTTP Web Server",
      severity: "HIGH",
      status: !hasHttpServer ? "PASS" : "FAIL",
      detail: hasHttpServer ? "Insecure plaintext HTTP administration server is enabled." : "Insecure HTTP server disabled or absent.",
      remediation: "no ip http server"
    });

    // Check 6: AAA Framework
    const hasAaa = lines.some(l => /^aaa\s+new-model/i.test(l));
    checks.push({
      id: "CIS-06",
      category: "Authentication",
      title: "AAA New-Model Authentication",
      severity: "MEDIUM",
      status: hasAaa ? "PASS" : "FAIL",
      detail: hasAaa ? "AAA new-model architecture is enabled." : "Legacy per-line authentication used instead of centralized AAA.",
      remediation: "aaa new-model\naaa authentication login default local"
    });

    // Check 7: Default SNMP Strings
    const hasDefaultSnmp = lines.some(l => /snmp-server\s+community\s+(public|private)/i.test(l));
    checks.push({
      id: "CIS-07",
      category: "Management",
      title: "No Default SNMP Communities (public/private)",
      severity: "CRITICAL",
      status: !hasDefaultSnmp ? "PASS" : "FAIL",
      detail: hasDefaultSnmp ? "Default insecure SNMP community string 'public' or 'private' detected." : "No default SNMP community strings found.",
      remediation: "no snmp-server community public\nno snmp-server community private"
    });

    // Check 8: Centralized NTP Time Synchronization
    const hasNtp = lines.some(l => /^ntp\s+server/i.test(l));
    checks.push({
      id: "CIS-08",
      category: "Operations",
      title: "NTP Time Synchronization",
      severity: "MEDIUM",
      status: hasNtp ? "PASS" : "FAIL",
      detail: hasNtp ? "NTP time synchronization server configured." : "No NTP time server configured; log correlation will be unreliable.",
      remediation: "ntp server 192.168.10.10"
    });

    // Check 9: Centralized Syslog Logging
    const hasLogging = lines.some(l => /^logging\s+(host|server|\d+)/i.test(l));
    checks.push({
      id: "CIS-09",
      category: "Operations",
      title: "Centralized Remote Syslog Logging",
      severity: "HIGH",
      status: hasLogging ? "PASS" : "FAIL",
      detail: hasLogging ? "Remote Syslog logging server configured." : "No remote syslog host configured for SIEM audit trail.",
      remediation: "logging host 192.168.10.50\nlogging trap warnings"
    });

    // Check 10: Control Plane ACL on VTY
    const hasVtyAcl = lines.some(l => /access-class\s+\S+\s+in/i.test(l));
    checks.push({
      id: "CIS-10",
      category: "Hardening",
      title: "Management Plane Access-Class Filter on VTY",
      severity: "HIGH",
      status: hasVtyAcl ? "PASS" : "FAIL",
      detail: hasVtyAcl ? "VTY lines protected by access-class ACL." : "VTY lines lack management subnet IP restrictions (access-class).",
      remediation: "ip access-list standard MGMT-ONLY\n permit 10.10.10.0 0.0.0.255\nline vty 0 4\n access-class MGMT-ONLY in"
    });

    // Check 11: Security Warning Banner
    const hasBanner = lines.some(l => /^banner\s+(motd|login)/i.test(l));
    checks.push({
      id: "CIS-11",
      category: "Compliance",
      title: "Legal Notice / Warning Banner (MOTD)",
      severity: "LOW",
      status: hasBanner ? "PASS" : "FAIL",
      detail: hasBanner ? "Legal login / MOTD banner present." : "No legal notice or warning banner configured.",
      remediation: "banner motd ^C Authorized Access Only. Violators Will Be Prosecuted. ^C"
    });

    // Score calculation
    const totalWeight = checks.reduce((acc, c) => acc + (c.severity === "CRITICAL" ? 25 : c.severity === "HIGH" ? 15 : c.severity === "MEDIUM" ? 10 : 5), 0);
    const passedWeight = checks.filter(c => c.status === "PASS").reduce((acc, c) => acc + (c.severity === "CRITICAL" ? 25 : c.severity === "HIGH" ? 15 : c.severity === "MEDIUM" ? 10 : 5), 0);
    const score = Math.round((passedWeight / totalWeight) * 100);
    const grade = score >= 90 ? "A" : score >= 80 ? "B" : score >= 70 ? "C" : score >= 60 ? "D" : "F";

    return {
      platform,
      score,
      grade,
      passCount: checks.filter(c => c.status === "PASS").length,
      failCount: checks.filter(c => c.status === "FAIL").length,
      checks
    };
  }

  // ==================== THINKPAD P50 LAB SIZING & HYPER-V GENERATOR ====================
  const P50_VM_ROLES = {
    "dc-primary": { id: "dc-primary", name: "DC01 - Primary Domain Controller", roleCategory: "Windows Server", ramGb: 2.0, minRamGb: 1.5, vCpu: 2, diskGb: 40, os: "Windows Server 2022 Core" },
    "dc-secondary": { id: "dc-secondary", name: "DC02 - Replica Domain Controller", roleCategory: "Windows Server", ramGb: 2.0, minRamGb: 1.5, vCpu: 2, diskGb: 40, os: "Windows Server 2022 Core" },
    "firewall-vm": { id: "firewall-vm", name: "FW01 - Enterprise Firewall (pfSense / FortiOS)", roleCategory: "Security", ramGb: 1.0, minRamGb: 0.5, vCpu: 1, diskGb: 10, os: "FreeBSD / pfSense" },
    "linux-server": { id: "linux-server", name: "SRV-LNX - Ubuntu Server (Docker / Ansible)", roleCategory: "Linux / Automation", ramGb: 2.0, minRamGb: 1.0, vCpu: 2, diskGb: 25, os: "Ubuntu 24.04 LTS" },
    "win-client": { id: "win-client", name: "WS01 - Windows 11 Enterprise Workstation", roleCategory: "Client", ramGb: 3.5, minRamGb: 3.0, vCpu: 2, diskGb: 60, os: "Windows 11 Enterprise" },
    "monitoring-app": { id: "monitoring-app", name: "MON01 - Zabbix / Grafana Appliance", roleCategory: "Monitoring", ramGb: 1.5, minRamGb: 1.0, vCpu: 2, diskGb: 30, os: "Debian 12 / Zabbix" },
    "file-server": { id: "file-server", name: "FS01 - File & Storage Server (iSCSI / SMB)", roleCategory: "Windows Server", ramGb: 1.5, minRamGb: 1.0, vCpu: 2, diskGb: 40, os: "Windows Server 2022" }
  };

  function calculateP50LabBudget(selectedRoleIds, hostRamGb = 16) {
    const rolesList = Array.isArray(selectedRoleIds) ? selectedRoleIds : [];
    const vms = [];
    let allocatedRamGb = 0;
    let minAllocatedRamGb = 0;
    let totalDiskGb = 0;
    let totalVCpus = 0;

    for (const rId of rolesList) {
      const def = P50_VM_ROLES[rId];
      if (def) {
        vms.push(def);
        allocatedRamGb += def.ramGb;
        minAllocatedRamGb += def.minRamGb;
        totalDiskGb += def.diskGb;
        totalVCpus += def.vCpu;
      }
    }

    const hostReservedRamGb = 4.5;
    const maxLabRamGb = Math.max(0, hostRamGb - hostReservedRamGb);
    const isSafe = allocatedRamGb <= maxLabRamGb;
    const isMinSafe = minAllocatedRamGb <= maxLabRamGb;

    return {
      hostRamGb,
      hostReservedRamGb,
      maxLabRamGb,
      allocatedRamGb: Math.round(allocatedRamGb * 10) / 10,
      minAllocatedRamGb: Math.round(minAllocatedRamGb * 10) / 10,
      remainingLabRamGb: Math.max(0, Math.round((maxLabRamGb - allocatedRamGb) * 10) / 10),
      totalDiskGb,
      totalVCpus,
      isSafe,
      isMinSafe,
      availableRoles: P50_VM_ROLES,
      warning: !isSafe
        ? `Exceeds ThinkPad P50 safe ceiling (${allocatedRamGb} GB > ${maxLabRamGb} GB)! Host OS may run out of memory.`
        : null,
      vms
    };
  }

  function generateHyperVLabScript(labPlan, options = {}) {
    const switchName = options.switchName || "InfraLab-Internal-Switch";
    const natName = options.natName || "InfraLab-NAT";
    const natSubnet = options.natSubnet || "192.168.100.0/24";
    const gatewayIp = options.gatewayIp || "192.168.100.1";
    const labPath = options.labPath || "C:\\HyperV-Labs";
    const vms = (labPlan && labPlan.vms) || [];

    let script = `# ==============================================================================
# InfraPath Pro - Automated ThinkPad P50 Hyper-V Lab Setup Script
# Target: Windows 11 / Windows Server 2022 Hyper-V Host (16 GB Host Memory Model)
# Total Lab Memory: ${labPlan ? labPlan.allocatedRamGb : 0} GB (Host Reserved: 4.5 GB)
# ==============================================================================

#Requires -RunAsAdministrator
$ErrorActionPreference = "Stop"

Write-Host ">>> [1/5] Checking Administrator privileges and Hyper-V prerequisite..." -ForegroundColor Cyan
if (-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Throw "This script must be executed in an elevated PowerShell session (Run as Administrator)."
}

$labBaseDir = "${labPath}"
if (-not (Test-Path $labBaseDir)) {
    New-Item -ItemType Directory -Path $labBaseDir -Force | Out-Null
    Write-Host "Created lab directory at $labBaseDir" -ForegroundColor Green
}

Write-Host ">>> [2/5] Creating Internal Virtual Switch '$switchName'..." -ForegroundColor Cyan
$existingSwitch = Get-VMSwitch -Name "${switchName}" -ErrorAction SilentlyContinue
if (-not $existingSwitch) {
    New-VMSwitch -Name "${switchName}" -SwitchType Internal -Notes "InfraPath Pro Engineering Lab Switch" | Out-Null
    Write-Host "Internal Virtual Switch '${switchName}' created." -ForegroundColor Green
} else {
    Write-Host "Virtual Switch '${switchName}' already exists. Skipping." -ForegroundColor Yellow
}

Write-Host ">>> [3/5] Configuring Host NAT Gateway on $switchName ($gatewayIp)..." -ForegroundColor Cyan
$netAdapter = Get-NetAdapter "vEthernet (${switchName})" -ErrorAction SilentlyContinue
if ($netAdapter) {
    $existingIp = Get-NetIPAddress -InterfaceIndex $netAdapter.ifIndex -IPAddress "${gatewayIp}" -ErrorAction SilentlyContinue
    if (-not $existingIp) {
        New-NetIPAddress -InterfaceIndex $netAdapter.ifIndex -IPAddress "${gatewayIp}" -PrefixLength 24 | Out-Null
        Write-Host "Gateway IP ${gatewayIp} assigned to host virtual adapter." -ForegroundColor Green
    }
}

$existingNat = Get-NetNat -Name "${natName}" -ErrorAction SilentlyContinue
if (-not $existingNat) {
    New-NetNat -Name "${natName}" -InternalIPInterfaceAddressPrefix "${natSubnet}" | Out-Null
    Write-Host "NAT object '${natName}' created for subnet ${natSubnet}." -ForegroundColor Green
}

Write-Host ">>> [4/5] Provisioning Virtual Machines with ThinkPad P50 Memory Constraints..." -ForegroundColor Cyan
`;

    vms.forEach((vm) => {
      const vmSafeName = vm.name.split(" - ")[0].replace(/[^a-zA-Z0-9_-]/g, "");
      const startupBytes = Math.round(vm.ramGb * 1024 * 1024 * 1024);
      const minBytes = Math.round(vm.minRamGb * 1024 * 1024 * 1024);
      const maxBytes = Math.round(Math.min(4, vm.ramGb * 1.5) * 1024 * 1024 * 1024);
      const diskBytes = Math.round(vm.diskGb * 1024 * 1024 * 1024);

      script += `
# --- VM: ${vm.name} ---
$vmDir = Join-Path $labBaseDir "${vmSafeName}"
if (-not (Test-Path $vmDir)) { New-Item -ItemType Directory -Path $vmDir -Force | Out-Null }
$vhdPath = Join-Path $vmDir "${vmSafeName}.vhdx"

$existingVM = Get-VM -Name "${vmSafeName}" -ErrorAction SilentlyContinue
if (-not $existingVM) {
    Write-Host "Creating Generation 2 VM: ${vmSafeName} (${vm.ramGb} GB RAM)..." -ForegroundColor Cyan
    if (-not (Test-Path $vhdPath)) {
        New-VHD -Path $vhdPath -SizeBytes ${diskBytes} -Dynamic | Out-Null
    }
    New-VM -Name "${vmSafeName}" -Generation 2 -MemoryStartupBytes ${startupBytes} -VHDPath $vhdPath -SwitchName "${switchName}" -Path $vmDir | Out-Null
    Set-VMMemory -VMName "${vmSafeName}" -DynamicMemoryEnabled $true -MinimumBytes ${minBytes} -StartupBytes ${startupBytes} -MaximumBytes ${maxBytes}
    Set-VMProcessor -VMName "${vmSafeName}" -Count ${vm.vCpu}
    Set-VM -VMName "${vmSafeName}" -AutomaticStopAction ShutDown
    Write-Host "VM ${vmSafeName} provisioned successfully." -ForegroundColor Green
} else {
    Write-Host "VM ${vmSafeName} already exists. Skipping creation." -ForegroundColor Yellow
}
`;
    });

    script += `
Write-Host ">>> [5/5] Lab Provisioning Complete!" -ForegroundColor Green
Write-Host "Summary: ${vms.length} Virtual Machines configured on Switch '${switchName}' (Subnet ${natSubnet})"
Write-Host "Next step: Mount ISO installation media in Hyper-V Manager and boot the VMs."
`;

    return script;
  }

  // ==================== IT SERVICE DESK & TROUBLESHOOTING SIMULATOR ====================
  const SLA_TARGETS_MINUTES = {
    "P1": 60,    // 1 hour
    "P2": 240,   // 4 hours
    "P3": 1440,  // 24 hours
    "P4": 4320   // 72 hours
  };

  const REAL_WORLD_TROUBLE_TICKETS = [
    {
      id: "tt-101",
      number: "INC-101",
      title: "VLAN 20 Employees cannot reach ERP Database on 10.10.30.50",
      priority: "P1",
      category: "Routing & Switching",
      status: "Open",
      affectedSystem: "Core-SW1 / DB-ERP",
      symptom: "Ping from 192.168.20.15 to 10.10.30.50 returns 'Destination host unreachable'. Inter-VLAN routing is active for other subnets.",
      logs: `Core-SW1# show ip route 10.10.30.50\n% Network not in table\nCore-SW1# show ip interface brief | include Vlan\nVlan10                 192.168.10.1    YES NVRAM  up                    up      \nVlan20                 192.168.20.1    YES NVRAM  up                    up      \nVlan30                 unassigned      YES NVRAM  up                    down`,
      diagnosticOptions: [
        "VLAN 30 SVI interface is unassigned/down on Core Switch",
        "Ethernet cable to ERP server is physically disconnected",
        "DNS server on 10.10.30.10 crashed",
        "Spanning Tree protocol is in blocking state on port Gi0/1"
      ],
      correctOptionIndex: 0,
      remediationSteps: "Configure IP on SVI: interface Vlan30; ip address 10.10.30.1 255.255.255.0; no shutdown",
      xpReward: 75
    },
    {
      id: "tt-102",
      number: "INC-102",
      title: "Branch Office VoIP Calls Dropping after exactly 3 minutes",
      priority: "P2",
      category: "Network Security & Firewalls",
      status: "Open",
      affectedSystem: "FW01-Edge FortiGate",
      symptom: "All SIP/RTP desk phones register successfully, but active phone calls disconnect abruptly after 180 seconds.",
      logs: `FW01-Edge # diagnose sys session filter dport 5060\nFW01-Edge # diagnose sys session list\nsession info: proto=17 proto_state=01 duration=180 expire=0 timeout=180\nhelper: sip (SIP ALG active on port 5060)\nnat: snat act=snat ...`,
      diagnosticOptions: [
        "Carrier fiber cable is experiencing optical packet loss",
        "FortiOS SIP Application Layer Gateway (SIP ALG) session timer expired",
        "Phones are receiving duplicate DHCP IP addresses",
        "QoS DSCP markings are being stripped by ISP"
      ],
      correctOptionIndex: 1,
      remediationSteps: "Disable SIP ALG: config system settings; set sip-helper disable; set sip-nat-trace disable; end",
      xpReward: 50
    },
    {
      id: "tt-103",
      number: "INC-103",
      title: "Workstation receives 169.254.x.x APIPA IP address on Finance VLAN",
      priority: "P2",
      category: "DHCP & IPAM",
      status: "Open",
      affectedSystem: "DHCP-Corp / VLAN 20",
      symptom: "Finance workstation cannot connect to network. ipconfig shows Autoconfiguration IPv4: 169.254.88.12.",
      logs: `DHCP-Server EventLog:\nEvent ID 1063: The DHCP service has exhausted all IP addresses in scope 192.168.20.0/24.\nTotal addresses: 254, Leased: 254, Free: 0.`,
      diagnosticOptions: [
        "Network cable is wired with T568A instead of T568B",
        "Workstation network card driver is corrupted",
        "DHCP scope pool for VLAN 20 is 100% exhausted with 0 free leases",
        "Active Directory schema needs replication"
      ],
      correctOptionIndex: 2,
      remediationSteps: "Expand DHCP scope or reclaim inactive leases in IPAM / DHCP Manager: Set-DhcpServerv4Scope -ScopeId 192.168.20.0 -EndRange 192.168.20.250",
      xpReward: 50
    },
    {
      id: "tt-104",
      number: "INC-104",
      title: "Active Directory Replication Failure with Error 1722 (RPC Server Unavailable)",
      priority: "P2",
      category: "Windows Server & AD",
      status: "Open",
      affectedSystem: "DC02-Replica",
      symptom: "repadmin /syncall fails between primary DC01 and secondary DC02 with Win32 Error 1722.",
      logs: `C:\\> repadmin /replsummary\nSource DC       largest delta    fails/total %   error\nDC01            48m:12s          0 /   5    0\nDC02            24d:11h          5 /   5  100  (1722) The RPC server is unavailable.\n\nC:\\> Test-NetConnection -ComputerName DC01 -Port 135\nTcpTestSucceeded : True\nC:\\> Test-NetConnection -ComputerName DC01 -Port 49152\nTcpTestSucceeded : False (Filtered by intermediate firewall)`,
      diagnosticOptions: [
        "Kerberos tickets on client laptops expired",
        "Intermediate firewall is blocking Active Directory RPC dynamic port range (49152-65535)",
        "Hard drive on DC01 is out of space",
        "FSMO RID Master role was seized improperly"
      ],
      correctOptionIndex: 1,
      remediationSteps: "Allow RPC dynamic high ports (TCP 49152-65535) between DC01 and DC02 on firewall, or fix with static RPC port via HKLM\\SYSTEM\\CurrentControlSet\\Services\\NTDS\\Parameters",
      xpReward: 50
    }
  ];

  function calculateTicketSla(ticket, nowTimeMs) {
    const p = ticket.priority || "P3";
    const slaTargetMinutes = SLA_TARGETS_MINUTES[p] || 1440;
    const createdAtMs = ticket.createdAt ? new Date(ticket.createdAt).getTime() : ((nowTimeMs || Date.now()) - 15 * 60 * 1000);
    const resolvedAtMs = ticket.resolvedAt ? new Date(ticket.resolvedAt).getTime() : null;
    const currentMs = resolvedAtMs || (nowTimeMs || Date.now());

    const elapsedMinutes = Math.max(0, Math.round((currentMs - createdAtMs) / (60 * 1000)));
    const remainingMinutes = Math.round(slaTargetMinutes - elapsedMinutes);
    const isBreached = elapsedMinutes > slaTargetMinutes;
    const isResolved = ticket.status === "Resolved" || ticket.status === "Closed";

    let slaStatus = "safe";
    if (isBreached) slaStatus = "breached";
    else if (remainingMinutes <= slaTargetMinutes * 0.25) slaStatus = "warning";

    return {
      priority: p,
      slaTargetMinutes,
      elapsedMinutes,
      remainingMinutes,
      isBreached,
      isResolved,
      slaStatus,
      targetFormatted: slaTargetMinutes >= 60 ? `${slaTargetMinutes / 60}h` : `${slaTargetMinutes}m`,
      remainingFormatted: remainingMinutes > 0
        ? (remainingMinutes >= 60 ? `${Math.floor(remainingMinutes / 60)}h ${remainingMinutes % 60}m` : `${remainingMinutes}m`)
        : `Breached by ${Math.abs(remainingMinutes)}m`
    };
  }

  function evaluateTroubleTicketSolution(ticketId, selectedOptionIndex) {
    const ticket = REAL_WORLD_TROUBLE_TICKETS.find(t => t.id === ticketId);
    if (!ticket) return { ok: false, error: "Ticket not found" };

    const isCorrect = Number(selectedOptionIndex) === ticket.correctOptionIndex;
    return {
      ok: true,
      isCorrect,
      score: isCorrect ? 100 : 0,
      xpReward: isCorrect ? ticket.xpReward : 0,
      correctOptionIndex: ticket.correctOptionIndex,
      explanation: isCorrect
        ? `Correct Root Cause! ${ticket.remediationSteps}`
        : `Incorrect diagnosis. The actual root cause was: ${ticket.diagnosticOptions[ticket.correctOptionIndex]}. Remediation: ${ticket.remediationSteps}`
    };
  }

  function generateEngineeringPortfolioHtml(state, helpers = {}) {
    const escHtml = helpers.esc || (s => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"));
    const localIso = helpers.localIso || (() => new Date().toISOString().slice(0, 10));
    const lang = state?.settings?.language === "ar" ? "ar" : "en";
    const dir = lang === "ar" ? "rtl" : "ltr";

    const tasks = state.tasks || [];
    const completedTasks = tasks.filter(t => t.status === "Completed").length;
    const projects = state.projects || [];
    const certs = state.certifications || [];
    const assets = state.cmdbAssets || [];
    const tickets = state.servicedeskTickets || [];
    const resolvedTickets = tickets.filter(t => t.status === "Resolved" || t.status === "Closed").length;
    const rules = state.firewallRules || [];
    const hash = computeContentHash(state);

    return `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
  <meta charset="utf-8">
  <title>InfraPath Pro — Technical Engineering Portfolio & Readiness CV</title>
  <style>
    :root {
      --primary: #0284c7;
      --bg: #f8fafc;
      --surface: #ffffff;
      --border: #e2e8f0;
      --text: #0f172a;
      --muted: #64748b;
      --success: #16a34a;
      --cyan: #0891b2;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --primary: #38bdf8;
        --bg: #090d16;
        --surface: #111827;
        --border: #1f293d;
        --text: #f1f5f9;
        --muted: #94a3b8;
        --success: #22c55e;
        --cyan: #06b6d4;
      }
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.6;
      margin: 0;
      padding: 32px 20px;
    }
    .portfolio-container {
      max-width: 900px;
      margin: 0 auto;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 40px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.06);
    }
    .header {
      border-bottom: 2px solid var(--border);
      padding-bottom: 24px;
      margin-bottom: 32px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }
    .header h1 { margin: 0 0 6px 0; font-size: 28px; color: var(--primary); }
    .header p { margin: 0; color: var(--muted); font-size: 15px; }
    .badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      background: rgba(2, 132, 199, 0.12);
      color: var(--primary);
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 16px;
      margin-bottom: 32px;
    }
    .kpi-card {
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 16px;
      background: rgba(0,0,0,0.02);
    }
    .kpi-val { font-size: 24px; font-weight: 800; color: var(--primary); }
    .kpi-lbl { font-size: 13px; color: var(--muted); margin-top: 4px; }
    h2 { font-size: 20px; border-bottom: 1px solid var(--border); padding-bottom: 8px; margin-top: 32px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 14px; }
    th, td { text-align: left; padding: 10px; border-bottom: 1px solid var(--border); }
    [dir="rtl"] th, [dir="rtl"] td { text-align: right; }
    th { color: var(--muted); font-size: 12px; text-transform: uppercase; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .footer {
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px dashed var(--border);
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      color: var(--muted);
    }
    @media print {
      body { padding: 0; background: #fff; color: #000; }
      .portfolio-container { border: none; box-shadow: none; padding: 0; max-width: 100%; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="portfolio-container">
    <div class="header">
      <div>
        <h1>Infrastructure & Network Systems Engineer</h1>
        <p>Technical Engineering Portfolio & Professional Competency Record</p>
        <div style="margin-top:8px">
          <span class="badge">Lenovo ThinkPad P50 Lab Certified</span>
          <span class="badge" style="background:rgba(22,163,74,0.12);color:var(--success)">Active Directory · OSPF · NGFW · Cloud</span>
        </div>
      </div>
      <button class="no-print" onclick="window.print()" style="padding:8px 16px;background:var(--primary);color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:600">🖨️ Print / Save as PDF</button>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-val">${completedTasks} / ${tasks.length}</div>
        <div class="kpi-lbl">Milestone Tasks Completed</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-val">${projects.length}</div>
        <div class="kpi-lbl">Core Projects Designed</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-val">${assets.length} CIs</div>
        <div class="kpi-lbl">CMDB Managed Infrastructure</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-val">${resolvedTickets} / ${tickets.length}</div>
        <div class="kpi-lbl">Incident Tickets Resolved</div>
      </div>
    </div>

    <h2>1. Core Engineering Competencies</h2>
    <table>
      <thead>
        <tr>
          <th>Domain</th>
          <th>Technologies & Protocols</th>
          <th>Practical Deliverables</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Enterprise Networking</strong></td>
          <td>IPv4/IPv6, CIDR/VLSM, 802.1Q VLANs, Inter-VLAN Routing, OSPF Multi-Area, HSRP Redundancy</td>
          <td>Core campus dual-homed network topology, Subnet allocation map</td>
        </tr>
        <tr>
          <td><strong>Network Security & Firewalls</strong></td>
          <td>FortiGate / FortiOS 7.x, Cisco ASA, NAT/PAT, State Tables, IPS Sensors, IPsec VPN</td>
          <td>Enterprise firewall policy rulebase (${rules.length} active rules), Config hardening audit</td>
        </tr>
        <tr>
          <td><strong>Systems & Virtualization</strong></td>
          <td>Windows Server AD DS, DNS/DHCP, GPO Hardening, Linux Ubuntu Server, Hyper-V, VMware</td>
          <td>ThinkPad P50 16 GB isolated lab, automated PowerShell provisioning scripts</td>
        </tr>
        <tr>
          <td><strong>IT Operations & ITIL</strong></td>
          <td>ITIL Service Desk, SLA Tracking, Root Cause Analysis (RCA), CMDB CI Relationship Mapping</td>
          <td>42U Server Rack heat/power planning, real-world outage troubleshooting missions</td>
        </tr>
      </tbody>
    </table>

    <h2>2. Enterprise Infrastructure Projects</h2>
    <table>
      <thead>
        <tr>
          <th>Project</th>
          <th>Category</th>
          <th>Status</th>
          <th>Progress</th>
        </tr>
      </thead>
      <tbody>
        ${projects.map(p => `
          <tr>
            <td><strong>${escHtml(p.name)}</strong></td>
            <td>${escHtml(p.category || "Infrastructure")}</td>
            <td><span class="badge" style="background:${p.status === "Completed" ? "rgba(22,163,74,0.12)" : "rgba(2,132,199,0.12)"};color:${p.status === "Completed" ? "var(--success)" : "var(--primary)"}">${escHtml(p.status)}</span></td>
            <td>${p.progress || 0}%</td>
          </tr>
        `).join("")}
      </tbody>
    </table>

    <h2>3. Certification Exam Readiness</h2>
    <table>
      <thead>
        <tr>
          <th>Certification Track</th>
          <th>Provider</th>
          <th>Status</th>
          <th>Exam Readiness</th>
        </tr>
      </thead>
      <tbody>
        ${certs.map(c => `
          <tr>
            <td><strong>${escHtml(c.name)}</strong></td>
            <td>${escHtml(c.provider || "Standard")}</td>
            <td>${escHtml(c.status || "In progress")}</td>
            <td class="mono"><strong>${c.readiness || 0}%</strong></td>
          </tr>
        `).join("")}
      </tbody>
    </table>

    <h2>4. Operational Incident Resolution (Service Desk)</h2>
    <table>
      <thead>
        <tr>
          <th>Ticket #</th>
          <th>Summary</th>
          <th>Priority</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        ${tickets.slice(0, 5).map(t => `
          <tr>
            <td class="mono"><strong>${escHtml(t.number || t.id)}</strong></td>
            <td>${escHtml(t.title)}</td>
            <td><span class="badge" style="background:${t.priority === "P1" ? "rgba(239,68,68,0.12)" : "rgba(2,132,199,0.12)"};color:${t.priority === "P1" ? "#ef4444" : "var(--primary)"}">${escHtml(t.priority)}</span></td>
            <td>${escHtml(t.status)}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>

    <div class="footer">
      <div>Generated by <strong>InfraPath Pro 2.0 — Engineering Intelligence Workspace</strong></div>
      <div class="mono">Verification Fingerprint: SHA-256 [${hash}] · ${localIso()}</div>
    </div>
  </div>
</body>
</html>`;
  }

  root.InfraApp.domain = {
    taskStats,
    monthChecklistItems,
    monthProgress,
    overallProgress,
    dayActivityMinutes,
    calculateStreak,
    totalLoggedMinutesAllTime,
    getSmartNextAction,
    parseIPv4,
    intToIPv4,
    intToBinary,
    classifyIPv4,
    computeSubnet,
    computeSubnetSplit,
    parseCIDR,
    checkSubnetOverlap,
    findOverlappingNetwork,
    validateGateway,
    validateDhcpRange,
    computeIpamUtilization,
    getNextAvailableIP,
    validateEntity,
    collectSearchResults,
    computeContentHash,
    parseIPv6,
    formatIPv6,
    classifyIPv6,
    computeIPv6Subnet,
    eui64,
    generateSubnetAllocationMap,
    generateSubnetChallenge,
    validateSubnetAnswer,
    calculateRackUtilization,
    buildCiDependencyTree,
    parsePortSpec,
    matchesPortSpec,
    simulateFirewallDecision,
    auditFirewallPolicyShadowing,
    auditDeviceConfig,
    P50_VM_ROLES,
    calculateP50LabBudget,
    generateHyperVLabScript,
    SLA_TARGETS_MINUTES,
    REAL_WORLD_TROUBLE_TICKETS,
    calculateTicketSla,
    evaluateTroubleTicketSolution,
    generateEngineeringPortfolioHtml
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
