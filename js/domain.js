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
    if (Array.isArray(checks)) {
      const validDone = checks.filter(k => items.some(it => it.key === k)).length;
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
    return Math.round(monthAvg * 0.40 + projectAvg * 0.25 + taskRate * 0.20 + certAvg * 0.15);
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
    } else if (type === "resource") {
      if (str(data.name).length < 2) errors.push("validationTitleShort");
      if (!/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(str(data.url))) errors.push("validationInvalidUrl");
    } else if (type === "cert") {
      if (str(data.name).length < 2) errors.push("validationTitleShort");
      const r = Number(data.readiness);
      if (!Number.isFinite(r) || r < 0 || r > 100) errors.push("validationInvalidNumber");
    } else if (type === "flashcard") {
      if (str(data.q).length < 2 || str(data.a).length < 1) errors.push("validationRequired");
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
    return results.slice(0, 10);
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
    validateEntity,
    collectSearchResults
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
