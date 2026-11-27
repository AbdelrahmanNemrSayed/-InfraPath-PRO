(function (root) {
  "use strict";

  const i18n = root.InfraApp.i18n;
  const store = root.InfraApp.store;
  const domain = root.InfraApp.domain;
  const { DAYS_ORDER, ALLOWED_GEMINI_MODELS, ICONS, esc, localIso, uid } = i18n;

  const navItems = [
    "dashboard", "learn", "roadmap", "tasks", "planner", "projects",
    "labs", "labenv", "simulator", "toolkit", "ipam", "cmdb", "discovery", "noc", "firewall", "automation", "servicedesk", "topology", "sshVerifier", "exams", "workspaces", "notes", "notion", "certs", "resources",
    "analytics", "settings"
  ];
  const mobileBottomRoutes = [
    { key: "dashboard", labelKey: "navShortHome", icon: "dashboard" },
    { key: "roadmap", labelKey: "navShortRoadmap", icon: "roadmap" },
    { key: "tasks", labelKey: "navShortTasks", icon: "tasks" },
    { key: "toolkit", labelKey: "navShortToolkit", icon: "toolkit" }
  ];

  let state = store.loadState(() => setTimeout(() => toast(t("toastCorruptData"), "error"), 60));
  let dialogCallback = null;
  let deferredInstallPrompt = null;
  let currentSearchResults = [];

  // Controllers & Runtime State for Advanced Modules
  let topoSelected = null;
  let topoZoom = 1.0;
  let topoPan = { x: 0, y: 0 };
  let justDraggedTopoNode = false;
  let examTimerInterval = null;

  if (!state.topologies || !state.topologies.length) {
    state.topologies = [{ id: "topo-default", name: "Default Topology", layoutData: { nodes: [], links: [] } }];
  }
  if (!state.examAttempts) state.examAttempts = [];
  if (!state.workspaces || !state.workspaces.length) {
    state.workspaces = [{ id: "ws-personal", name: "Personal Workspace", role: "owner", isDefault: true }];
  }
  if (!state.activeWorkspaceId) state.activeWorkspaceId = "ws-personal";
  if (!state.sshDevices) state.sshDevices = [];

  const openMonths = new Set([1]);
  const filters = {
    taskSearch: "", taskStatus: "", taskCategory: "",
    noteSearch: "", noteCategory: "", noteSubject: "",
    resourceSearch: "", resourceCategory: "", resourceMonth: "", resourceLevel: "",
    cliSearch: "", cliPlatform: ""
  };
  const toolkitState = {
    tab: "subnet",
    subnetIp: "192.168.10.45",
    subnetCidr: 24,
    subnetSplit: 4,
    studyMode: "flashcards",
    studyCategory: "",
    fcIndex: 0,
    fcFlipped: false,
    quizIndex: 0,
    quizScore: 0,
    quizSelected: null,
    quizFinished: false
  };
  const ipamState = {
    tab: "overview",
    spaceFilter: "",
    vlanFilter: "",
    netFilter: "",
    search: "",
    statusFilter: "",
    typeFilter: "",
    allocParent: "",
    ipv6Ip: "2001:db8:acad:1::1",
    ipv6Prefix: 64,
    eui64Mac: "00:1A:2B:3C:4D:5E",
    challengeDifficulty: "all",
    challengeActive: null,
    challengeAnswered: false,
    challengeSelected: "",
    challengeResult: null,
    challengeScore: 0,
    challengeStreak: 0
  };
  const cmdbState = {
    tab: "inventory",
    typeFilter: "",
    statusFilter: "",
    rackFilter: "",
    search: "",
    selectedAssetId: "",
    selectedRackId: ""
  };
  const discoveryState = {
    cidr: "192.168.10.0/24",
    simulate: false,
    isScanning: false,
    lastSweep: null,
    activePortScan: null
  };
  const nocState = {
    isAutoPolling: false,
    pollTimer: null,
    isPolling: false,
    selectedTargetId: null
  };
  const firewallState = {
    tab: "policy",
    testSrcIp: "192.168.10.50",
    testDstIp: "10.10.30.10",
    testProto: "TCP",
    testDstPort: 443,
    testResult: null,
    auditConfigText: "",
    auditResult: null
  };
  const automationState = {
    tab: "sizing",
    selectedVms: ["dc-primary", "firewall-vm", "linux-server"],
    catalogFilter: "",
    activeScriptId: "ps-ad-bulk-users",
    switchName: "InfraLab-Internal-Switch",
    natSubnet: "192.168.100.0/24",
    gatewayIp: "192.168.100.1",
    labPath: "C:\\HyperV-Labs"
  };
  const servicedeskState = {
    tab: "tickets",
    activeMissionId: "tt-101",
    selectedOptionIndex: null,
    lastResult: null
  };

  function lang() { return state?.settings?.language === "ar" ? "ar" : "en"; }
  function t(key, vars) { return i18n.translate(lang(), key, vars); }
  function monthTitle(m) { return i18n.monthTitle(lang(), m); }
  function save() {
    if (typeof store.isHydrated === "function" && !store.isHydrated()) {
      store.whenHydrated().then(() => {
        if (!store.saveState(state)) toast("LocalStorage quota exceeded.", "error");
      });
      return;
    }
    if (!store.saveState(state)) toast("LocalStorage quota exceeded.", "error");
  }

  function toast(message, variant = "info") {
    const region = document.getElementById("toastRegion");
    if (!region) return;
    const el = document.createElement("div");
    el.className = `toast toast-${variant}`;
    el.textContent = message;
    region.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error("fallback");
      }
    } catch (_) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    toast(t("copied"), "success");
  }

  const simulatorRoutes = [
    "simulator", "simulator-dashboard", "simulator-profile", "simulator-career",
    "simulator-missions", "simulator-freelab", "simulator-network-lab",
    "simulator-firewall-lab", "simulator-server-lab", "simulator-soc",
    "simulator-cyber-lab", "simulator-ctf", "simulator-achievements", "simulator-history"
  ];

  function routeName() {
    const raw = location.hash.replace("#", "");
    const base = raw.split("?")[0].replace(/^\/+|\/+$/g, "");
    if (base === "learn") return "learn";
    if (base === "certifications") return "certs";
    if (simulatorRoutes.includes(base)) return base === "simulator-dashboard" ? "simulator" : base;

    // Support slash routes like simulator/missions, simulator/mission/m-01-ip-repair, simulator/freelab
    if (base.startsWith("simulator/")) {
      const sub = base.slice("simulator/".length);
      if (sub === "dashboard" || sub === "") return "simulator";
      if (sub.startsWith("mission/")) {
        const mId = sub.slice("mission/".length);
        if (mId && root.InfraApp?.Simulator?.createViews) {
          const simViews = root.InfraApp.Simulator.createViews();
          if (simViews && simViews.uiState) {
            simViews.uiState.activeMissionId = mId;
          }
        }
        return "simulator-missions";
      }
      const mapped = "simulator-" + sub.replace(/\//g, "-");
      if (simulatorRoutes.includes(mapped)) return mapped;
      return "simulator";
    }

    return navItems.includes(base) ? base : "dashboard";
  }

  function allFlashcards() {
    return [...(root.InfraData.flashcards || []), ...(state.customFlashcards || [])];
  }

  function filteredFlashcards() {
    const cat = toolkitState.studyCategory;
    return allFlashcards().filter(c => !cat || c.category === cat);
  }

  function filteredQuizQuestions() {
    const cat = toolkitState.studyCategory;
    return (root.InfraData.quizQuestions || []).filter(q => !cat || q.category === cat);
  }

  function logStudyMinutes(minutes) {
    const mins = Math.max(1, Math.round(minutes));
    const key = localIso();
    state.studySessions[key] = (Number(state.studySessions[key]) || 0) + mins;
    save();
    const r = routeName();
    if (r === "dashboard" || r === "analytics") renderCurrent();
  }

  // Instantiate modular controllers
  const timerCtrl = root.InfraApp.timer.createTimerController({
    getState: () => state,
    t,
    save,
    toast,
    logStudyMinutes
  });

  let views = null;

  const aiCtrl = root.InfraApp.ai.createAiController({
    getState: () => state,
    lang,
    t,
    monthTitle,
    save,
    toast,
    copyText,
    routeName,
    renderCurrent: () => renderCurrent(),
    formatNoteContentHtml: (txt) => views.formatNoteContentHtml(txt)
  });

  const notionCtrl = root.InfraApp.notion.createNotionController({
    getState: () => state,
    t,
    save,
    toast,
    routeName,
    renderCurrent: () => renderCurrent()
  });

  views = root.InfraApp.views.createViews({
    getState: () => state,
    lang,
    t,
    monthTitle,
    openMonths,
    filters,
    toolkitState,
    ipamState,
    cmdbState,
    discoveryState,
    nocState,
    firewallState,
    automationState,
    servicedeskState,
    filteredFlashcards,
    filteredQuizQuestions,
    ai: aiCtrl,
    notion: notionCtrl,
    canPromptInstall: () => Boolean(deferredInstallPrompt)
  });

  if (root.InfraApp.Simulator && typeof root.InfraApp.Simulator.createViews === "function") {
    const simViews = root.InfraApp.Simulator.createViews({
      getState: () => state,
      lang,
      t,
      save,
      toast,
      renderCurrent: () => renderCurrent()
    });
    views._simViews = simViews;
    Object.assign(views, simViews);
  }

  // ==================== SHELL, NAV, PWA & OFFLINE ====================
  function updateSidebarCollapseUI() {
    const collapsed = Boolean(state.settings.sidebarCollapsed);
    const isRtl = lang() === "ar";
    document.getElementById("appShell")?.classList.toggle("sidebar-collapsed", collapsed);
    document.getElementById("sidebar")?.classList.toggle("collapsed", collapsed);
    const btn = document.getElementById("sidebarCollapse");
    if (btn) {
      btn.textContent = collapsed ? (isRtl ? "‹" : "›") : (isRtl ? "›" : "‹");
      const label = collapsed ? t("expandSidebar") : t("collapseSidebar");
      btn.title = label;
      btn.setAttribute("aria-label", label);
      btn.setAttribute("aria-expanded", String(!collapsed));
    }
  }

  function updateOfflineBanner() {
    const banner = document.getElementById("offlineBanner");
    if (!banner) return;
    const offline = typeof navigator !== "undefined" && navigator.onLine === false;
    banner.hidden = !offline;
    if (offline) banner.textContent = t("offlineBanner");
  }

  function updateInstallButtonUI() {
    const btn = document.getElementById("installAppBtn");
    if (!btn) return;
    btn.hidden = !deferredInstallPrompt;
    btn.title = t("installApp");
    const lbl = document.getElementById("installAppLabel");
    if (lbl) lbl.textContent = t("installApp");
  }

  async function triggerPwaInstall() {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    try {
      const choice = await deferredInstallPrompt.userChoice;
      if (choice && choice.outcome === "accepted") toast(t("installSuccess"), "success");
    } catch (_) {}
    deferredInstallPrompt = null;
    updateInstallButtonUI();
    if (routeName() === "settings") renderCurrent();
  }

  function applyPreferences() {
    const isRtl = lang() === "ar";
    document.documentElement.setAttribute("data-theme", state.settings.theme);
    document.documentElement.setAttribute("lang", lang());
    document.documentElement.setAttribute("dir", isRtl ? "rtl" : "ltr");
    const themeBtn = document.getElementById("themeToggle");
    if (themeBtn) {
      themeBtn.title = t("toggleTheme");
      themeBtn.setAttribute("aria-label", t("toggleTheme"));
    }
    const soundBtn = document.getElementById("soundToggle");
    if (soundBtn) {
      const isSound = state.settings.soundEnabled !== false;
      const onIcon = document.getElementById("soundIconOn");
      const offIcon = document.getElementById("soundIconOff");
      if (onIcon) {
        if (isSound) {
          onIcon.removeAttribute("hidden");
          onIcon.style.display = "block";
        } else {
          onIcon.setAttribute("hidden", "");
          onIcon.style.display = "none";
        }
      }
      if (offIcon) {
        if (!isSound) {
          offIcon.removeAttribute("hidden");
          offIcon.style.display = "block";
        } else {
          offIcon.setAttribute("hidden", "");
          offIcon.style.display = "none";
        }
      }
      const soundLabel = isSound ? (lang() === "ar" ? "كتم الصوت" : "Mute audio") : (lang() === "ar" ? "تشغيل الصوت" : "Enable audio");
      soundBtn.title = soundLabel;
      soundBtn.setAttribute("aria-label", soundLabel);
      if (root.InfraApp?.audio?.setSoundEnabled) {
        root.InfraApp.audio.setSoundEnabled(isSound);
      }
    }
    const notifBtn = document.getElementById("notificationButton");
    if (notifBtn) {
      notifBtn.title = t("notifications");
      notifBtn.setAttribute("aria-label", t("notifications"));
    }
    const mobileBtn = document.getElementById("mobileMenu");
    if (mobileBtn) mobileBtn.setAttribute("aria-label", t("openMenu"));
    const skipLink = document.getElementById("skipLink");
    if (skipLink) skipLink.textContent = t("skipToContent");
    const searchInput = document.getElementById("globalSearch");
    if (searchInput) searchInput.placeholder = t("searchPlaceholder");
    const profileName = document.getElementById("profileName");
    if (profileName) profileName.textContent = t("learner");
    const profileAvatarEl = document.querySelector("#profileButton .avatar");
    if (profileAvatarEl) {
      const resolveFn = root.InfraApp?.Simulator?.resolveAvatar;
      const currentAvatar = (state.simulator && state.simulator.profile) ? (state.simulator.profile.avatar || state.simulator.profile.avatarId) : "";
      let av = resolveFn ? resolveFn(currentAvatar) : (currentAvatar || "UE");
      if (!av || typeof av !== "string" || av.length > 4 || av.includes("-") || av.includes("avatar")) {
        av = "👨‍💻";
      }
      profileAvatarEl.textContent = av;
    }
    const dialogClose = document.getElementById("dialogClose");
    if (dialogClose) dialogClose.setAttribute("aria-label", t("close"));
    const dialogCancel = document.getElementById("dialogCancel");
    if (dialogCancel) dialogCancel.textContent = t("cancel");
    const dialogSave = document.getElementById("dialogSave");
    if (dialogSave) dialogSave.textContent = t("save");
    const aiBtn = document.getElementById("aiButton");
    if (aiBtn) aiBtn.title = t("aiMentor");
    const aiLabel = document.getElementById("aiButtonLabel");
    if (aiLabel) aiLabel.textContent = t("aiButtonShort");
    updateSidebarCollapseUI();
    updateOfflineBanner();
    updateInstallButtonUI();
    timerCtrl.updateUI();
    if (aiCtrl.state.open) aiCtrl.renderDrawer();
  }

  function renderNav() {
    document.getElementById("navList").innerHTML = navItems.map(key =>
      `<a class="nav-item" href="#${key}" data-route="${key}" title="${esc(t(key))}"><span class="nav-icon" aria-hidden="true">${ICONS[key] || ""}</span><span class="nav-label">${esc(t(key))}</span></a>`
    ).join("");

    const bottomNav = document.getElementById("mobileBottomNav");
    if (bottomNav) {
      bottomNav.innerHTML = mobileBottomRoutes.map(item =>
        `<a class="bottom-nav-item" href="#${item.key}" data-bottom-route="${item.key}"><span class="nav-icon" aria-hidden="true">${ICONS[item.icon]}</span><span>${esc(t(item.labelKey))}</span></a>`
      ).join("") +
      `<button type="button" class="bottom-nav-item" data-action="open-mobile-menu"><span class="nav-icon" aria-hidden="true">${ICONS.more}</span><span>${esc(t("navShortMore"))}</span></button>`;
    }
  }

  function setRouteActive(route) {
    const mainNavRoute = route.startsWith("simulator") ? "simulator" : route;
    document.querySelectorAll(".nav-item").forEach(el => {
      const active = el.dataset.route === mainNavRoute;
      el.classList.toggle("active", active);
      if (active) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    });
    document.querySelectorAll("[data-bottom-route]").forEach(el => {
      const active = el.dataset.bottomRoute === mainNavRoute;
      el.classList.toggle("active", active);
      if (active) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    });
    const bc = document.getElementById("breadcrumb");
    if (bc) {
      const bcKey = route.includes("-")
        ? route.replace(/-([a-z])/g, (_, ch) => ch.toUpperCase())
        : route;
      bc.innerHTML = `<a href="#dashboard">${esc(t("brand"))}</a> <span>/</span> <strong>${esc(t(bcKey))}</strong>`;
    }
  }


  // ==================== TOPOLOGY CONTROLLER HELPERS ====================
  function addTopoNodeDialog(node = null) {
    const cur = state.topologies[0] || { id: "topo-default", name: "Default Topology", layoutData: { nodes: [], links: [] } };
    state.topologies[0] = cur;
    cur.layoutData = cur.layoutData || { nodes: [], links: [] };

    const body = `
      <div class="form-grid">
        <div class="form-group">
          <label class="form-label">${esc(t("nodeName"))}</label>
          <input type="text" id="topoNodeName" class="form-control" value="${esc(node ? node.name : "")}" required autofocus>
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("nodeType"))}</label>
          <select id="topoNodeType" class="form-control">
            <option value="router" ${node && node.type === "router" ? "selected" : ""}>Router</option>
            <option value="switch" ${node && node.type === "switch" ? "selected" : ""}>Switch</option>
            <option value="firewall" ${node && node.type === "firewall" ? "selected" : ""}>Firewall</option>
            <option value="server" ${node && node.type === "server" ? "selected" : ""}>Server</option>
            <option value="ap" ${node && node.type === "ap" ? "selected" : ""}>Access Point</option>
            <option value="pc" ${node && node.type === "pc" ? "selected" : ""}>Workstation</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("ipAddress"))}</label>
          <input type="text" id="topoNodeIp" class="form-control" value="${esc(node ? (node.ip || "") : "")}" placeholder="192.168.1.1">
        </div>
        <div class="form-group">
          <label class="form-label">VLAN</label>
          <input type="text" id="topoNodeVlan" class="form-control" value="${esc(node ? (node.vlan || "") : "")}" placeholder="10">
        </div>
      </div>
      <div id="dialogFormError" class="form-error" hidden></div>
    `;

    openDialog(node ? t("editNode") : t("addNode"), body, () => {
      const name = document.getElementById("topoNodeName").value.trim();
      const type = document.getElementById("topoNodeType").value;
      const ip = document.getElementById("topoNodeIp").value.trim();
      const vlan = document.getElementById("topoNodeVlan").value.trim();
      if (!name) { showDialogError("requiredField"); return false; }

      if (node) {
        node.name = name; node.type = type; node.ip = ip; node.vlan = vlan;
        toast(t("nodeSaved"), "success");
      } else {
        const newNode = {
          id: uid("node"),
          name,
          type,
          ip,
          vlan,
          x: 120 + Math.floor(Math.random() * 320),
          y: 90 + Math.floor(Math.random() * 220)
        };
        cur.layoutData.nodes.push(newNode);
        toast(t("nodeSaved"), "success");
      }
      save();
      renderCurrent();
      return true;
    });
  }

  function addTopoLinkDialog() {
    const cur = state.topologies[0] || { layoutData: { nodes: [], links: [] } };
    const nodes = cur.layoutData.nodes || [];
    if (nodes.length < 2) {
      toast("At least 2 nodes required to connect a link", "error");
      return;
    }

    const body = `
      <div class="form-grid">
        <div class="form-group">
          <label class="form-label">${esc(t("sourceNode"))}</label>
          <select id="topoLinkSrc" class="form-control">
            ${nodes.map(n => `<option value="${esc(n.id)}">${esc(n.name)} (${esc(n.type)})</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("targetNode"))}</label>
          <select id="topoLinkTgt" class="form-control">
            ${nodes.map((n, i) => `<option value="${esc(n.id)}" ${i === 1 ? "selected" : ""}>${esc(n.name)} (${esc(n.type)})</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("sourceInterface"))}</label>
          <input type="text" id="topoLinkSrcInt" class="form-control" placeholder="Gi0/0" value="Gi0/0">
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("targetInterface"))}</label>
          <input type="text" id="topoLinkTgtInt" class="form-control" placeholder="Gi0/1" value="Gi0/1">
        </div>
        <div class="form-group">
          <label class="form-label">VLAN</label>
          <input type="text" id="topoLinkVlan" class="form-control" placeholder="10">
        </div>
      </div>
      <div id="dialogFormError" class="form-error" hidden></div>
    `;

    openDialog(t("addLink"), body, () => {
      const src = document.getElementById("topoLinkSrc").value;
      const tgt = document.getElementById("topoLinkTgt").value;
      const srcInt = document.getElementById("topoLinkSrcInt").value.trim();
      const tgtInt = document.getElementById("topoLinkTgtInt").value.trim();
      const vlan = document.getElementById("topoLinkVlan").value.trim();

      if (src === tgt) {
        showDialogError("invalidTargetNode");
        return false;
      }

      cur.layoutData.links = cur.layoutData.links || [];
      cur.layoutData.links.push({
        id: uid("link"),
        source: src,
        target: tgt,
        sourceInterface: srcInt,
        targetInterface: tgtInt,
        vlan,
        status: "up"
      });
      save();
      renderCurrent();
      toast(t("linkSaved"), "success");
      return true;
    });
  }

  function placeIpamDeviceOnTopo(deviceId) {
    const devList = state.ipam_devices || state.ipamDevices || [];
    const dev = devList.find(d => d.id === deviceId);
    if (!dev) return;

    const cur = state.topologies[0] || { id: "topo-default", name: "Default Topology", layoutData: { nodes: [], links: [] } };
    state.topologies[0] = cur;
    cur.layoutData = cur.layoutData || { nodes: [], links: [] };

    const exists = cur.layoutData.nodes.some(n => n.ipamDeviceId === dev.id || n.name === dev.hostname);
    if (exists) {
      toast(t("deviceAlreadyLinked"), "info");
      return;
    }

    const typeMap = {
      Router: "router",
      Switch: "switch",
      Firewall: "firewall",
      Server: "server",
      AccessPoint: "ap",
      Workstation: "pc"
    };

    const count = cur.layoutData.nodes.length;
    const newNode = {
      id: uid("node"),
      ipamDeviceId: dev.id,
      name: dev.hostname || "Device",
      type: typeMap[dev.type] || "server",
      ip: dev.ipAddress || "",
      vlan: dev.vlanId || "",
      x: 120 + (count % 4) * 120,
      y: 90 + Math.floor(count / 4) * 110
    };

    cur.layoutData.nodes.push(newNode);
    save();
    renderCurrent();
    toast(t("devicePlaced"), "success");
  }

  function exportTopo() {
    const cur = state.topologies[0] || { layoutData: { nodes: [], links: [] } };
    const jsonStr = JSON.stringify(cur, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `topology-${cur.name || "default"}-${localIso(new Date())}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast(t("copied"), "info");
  }

  function runTopoPingSimulation(srcId, dstId) {
    const cur = state.topologies[0] || { layoutData: { nodes: [], links: [] } };
    const nodes = cur.layoutData.nodes || [];
    const links = cur.layoutData.links || [];
    const srcNode = nodes.find(n => n.id === srcId);
    const dstNode = nodes.find(n => n.id === dstId);
    if (!srcNode || !dstNode) return;

    const consoleEl = document.getElementById("topoPingConsole");
    if (consoleEl) {
      consoleEl.style.display = "block";
      consoleEl.textContent = `PING ${srcNode.ip || srcNode.name} -> ${dstNode.ip || dstNode.name} (56 data bytes)...\n`;
    }

    // BFS shortest path (only over UP links)
    const queue = [[srcId]];
    const visited = new Set([srcId]);
    let shortestPath = null;

    while (queue.length > 0) {
      const path = queue.shift();
      const current = path[path.length - 1];
      if (current === dstId) {
        shortestPath = path;
        break;
      }
      for (const l of links) {
        if (l.status === "down") continue;
        let neighbor = null;
        if (l.source === current) neighbor = l.target;
        else if (l.target === current) neighbor = l.source;
        if (neighbor && !visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push([...path, neighbor]);
        }
      }
    }

    const pingLayer = document.getElementById("topoPingLayer");
    if (!pingLayer) return;

    if (!shortestPath) {
      setTimeout(() => {
        if (consoleEl) {
          consoleEl.textContent += `From ${srcNode.ip || srcNode.name}: Destination Host Unreachable\n`;
          consoleEl.textContent += `--- ${dstNode.ip || dstNode.name} ping statistics ---\n`;
          consoleEl.textContent += `4 packets transmitted, 0 received, 100% packet loss\n`;
        }
        root.InfraApp?.audio?.playAlertTone?.();
        toast(t("pingFail"), "warning");
      }, 350);
      return;
    }

    const pathNodes = shortestPath.map(id => nodes.find(n => n.id === id));
    let seq = 1;
    const totalPackets = 4;

    function sendNextPacket() {
      if (seq > totalPackets) {
        if (consoleEl) {
          consoleEl.textContent += `\n--- ${dstNode.ip || dstNode.name} ping statistics ---\n`;
          consoleEl.textContent += `${totalPackets} packets transmitted, ${totalPackets} received, 0% packet loss, rtt avg 1.48 ms\n`;
        }
        root.InfraApp?.audio?.playSuccessChime?.();
        toast(t("pingSuccess"), "success");
        return;
      }

      let forwardD = `M ${pathNodes[0].x} ${pathNodes[0].y}`;
      for (let i = 1; i < pathNodes.length; i++) {
        forwardD += ` L ${pathNodes[i].x} ${pathNodes[i].y}`;
      }
      let returnD = `M ${pathNodes[pathNodes.length - 1].x} ${pathNodes[pathNodes.length - 1].y}`;
      for (let i = pathNodes.length - 2; i >= 0; i--) {
        returnD += ` L ${pathNodes[i].x} ${pathNodes[i].y}`;
      }

      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.innerHTML = `<circle r="5.5" fill="#38bdf8" filter="url(#topoPingGlow)"><animateMotion path="${forwardD}" dur="0.42s" fill="freeze" /></circle>`;
      pingLayer.appendChild(g);

      setTimeout(() => {
        try { pingLayer.removeChild(g); } catch (_) {}
        const replyG = document.createElementNS("http://www.w3.org/2000/svg", "g");
        replyG.innerHTML = `<circle r="5.5" fill="#10b981" filter="url(#topoPingGlow)"><animateMotion path="${returnD}" dur="0.42s" fill="freeze" /></circle>`;
        pingLayer.appendChild(replyG);

        setTimeout(() => {
          try { pingLayer.removeChild(replyG); } catch (_) {}
          const rtt = (1.1 + Math.random() * 0.9).toFixed(2);
          if (consoleEl) {
            consoleEl.textContent += `64 bytes from ${dstNode.ip || dstNode.name}: icmp_seq=${seq} ttl=64 time=${rtt} ms\n`;
          }
          root.InfraApp?.audio?.playCheckTick?.();
          seq++;
          setTimeout(sendNextPacket, 220);
        }, 430);
      }, 430);
    }

    sendNextPacket();
  }

  function setupTopoCanvasEvents() {
    const wrap = document.getElementById("topoCanvasWrap");
    const svg = document.getElementById("topoCanvasSvg");
    const grp = document.getElementById("topoTransformGroup");
    if (!wrap || !svg || !grp) return;

    let draggingNode = null;
    let dragNodeEl = null;
    let dragOffset = { x: 0, y: 0 };
    let connectedLinks = [];
    let hasMoved = false;
    let startClientX = 0, startClientY = 0;
    let isPanning = false;
    let panStart = { x: 0, y: 0 };
    let rafPending = false;
    let targetX = 0, targetY = 0;

    // Apply current pan & zoom transform
    grp.setAttribute("transform", `translate(${topoPan.x}, ${topoPan.y}) scale(${topoZoom})`);

    // Mouse Down handler on SVG canvas
    svg.addEventListener("mousedown", (e) => {
      // 1. Node dragging
      const nodeEl = e.target.closest(".topology-node");
      if (nodeEl && nodeEl.dataset.nodeId) {
        e.stopPropagation();
        const cur = state.topologies[0] || { layoutData: { nodes: [], links: [] } };
        const node = (cur.layoutData.nodes || []).find(n => n.id === nodeEl.dataset.nodeId);
        if (node) {
          hasMoved = false;
          startClientX = e.clientX;
          startClientY = e.clientY;
          draggingNode = node;
          dragNodeEl = nodeEl;
          const rect = svg.getBoundingClientRect();
          const canvasX = (e.clientX - rect.left - topoPan.x) / topoZoom;
          const canvasY = (e.clientY - rect.top - topoPan.y) / topoZoom;
          dragOffset.x = canvasX - node.x;
          dragOffset.y = canvasY - node.y;

          // Pre-cache connected links DOM elements to guarantee 60fps drag
          connectedLinks = [];
          (cur.layoutData.links || []).forEach(l => {
            if (l.source === node.id || l.target === node.id) {
              const linkWrap = svg.querySelector(`[data-link-id="${l.id}"]`);
              const otherId = l.source === node.id ? l.target : l.source;
              const otherNode = (cur.layoutData.nodes || []).find(n => n.id === otherId);
              if (linkWrap && otherNode) {
                connectedLinks.push({
                  link: l,
                  isSource: l.source === node.id,
                  otherNode,
                  lineEl: linkWrap.querySelector(".topology-link"),
                  hitEl: linkWrap.querySelector(".topology-link-hit"),
                  vlanBgEl: linkWrap.querySelector(".topo-vlan-bg"),
                  vlanTxtEl: linkWrap.querySelector(".topo-vlan-txt"),
                  srcIfaceEl: linkWrap.querySelector(".topo-src-iface"),
                  tgtIfaceEl: linkWrap.querySelector(".topo-tgt-iface"),
                  pulseAnimEl: linkWrap.querySelector(".topo-pulse-anim")
                });
              }
            }
          });
        }
        return;
      }

      // 2. Background canvas panning
      isPanning = true;
      panStart.x = e.clientX - topoPan.x;
      panStart.y = e.clientY - topoPan.y;
      wrap.style.cursor = "grabbing";
    });

    // Window-level Mouse Move for seamless drag without border freezing
    window.addEventListener("mousemove", (e) => {
      if (draggingNode) {
        const dx = Math.abs(e.clientX - startClientX);
        const dy = Math.abs(e.clientY - startClientY);
        if (dx > 4 || dy > 4) hasMoved = true;

        const rect = svg.getBoundingClientRect();
        const canvasX = (e.clientX - rect.left - topoPan.x) / topoZoom;
        const canvasY = (e.clientY - rect.top - topoPan.y) / topoZoom;
        targetX = Math.max(30, Math.min(Math.round(canvasX - dragOffset.x), 1600));
        targetY = Math.max(30, Math.min(Math.round(canvasY - dragOffset.y), 1100));
        draggingNode.x = targetX;
        draggingNode.y = targetY;

        if (!rafPending) {
          rafPending = true;
          requestAnimationFrame(() => {
            rafPending = false;
            if (dragNodeEl) {
              dragNodeEl.setAttribute("transform", `translate(${targetX}, ${targetY})`);
            }
            connectedLinks.forEach(conn => {
              const x1 = conn.isSource ? targetX : conn.otherNode.x;
              const y1 = conn.isSource ? targetY : conn.otherNode.y;
              const x2 = conn.isSource ? conn.otherNode.x : targetX;
              const y2 = conn.isSource ? conn.otherNode.y : targetY;

              if (conn.lineEl) {
                conn.lineEl.setAttribute("x1", x1);
                conn.lineEl.setAttribute("y1", y1);
                conn.lineEl.setAttribute("x2", x2);
                conn.lineEl.setAttribute("y2", y2);
              }
              if (conn.hitEl) {
                conn.hitEl.setAttribute("x1", x1);
                conn.hitEl.setAttribute("y1", y1);
                conn.hitEl.setAttribute("x2", x2);
                conn.hitEl.setAttribute("y2", y2);
              }
              const midX = (x1 + x2) / 2;
              const midY = (y1 + y2) / 2;
              if (conn.vlanBgEl) {
                conn.vlanBgEl.setAttribute("x", midX - 35);
                conn.vlanBgEl.setAttribute("y", midY - 10);
              }
              if (conn.vlanTxtEl) {
                conn.vlanTxtEl.setAttribute("x", midX);
                conn.vlanTxtEl.setAttribute("y", midY + 4);
              }
              if (conn.srcIfaceEl) {
                conn.srcIfaceEl.setAttribute("x", x1 + (x2 - x1) * 0.2);
                conn.srcIfaceEl.setAttribute("y", y1 + (y2 - y1) * 0.2);
              }
              if (conn.tgtIfaceEl) {
                conn.tgtIfaceEl.setAttribute("x", x1 + (x2 - x1) * 0.8);
                conn.tgtIfaceEl.setAttribute("y", y1 + (y2 - y1) * 0.8);
              }
              if (conn.pulseAnimEl) {
                conn.pulseAnimEl.setAttribute("path", `M ${x1} ${y1} L ${x2} ${y2}`);
              }
            });
          });
        }
      } else if (isPanning) {
        topoPan.x = Math.round(e.clientX - panStart.x);
        topoPan.y = Math.round(e.clientY - panStart.y);
        grp.setAttribute("transform", `translate(${topoPan.x}, ${topoPan.y}) scale(${topoZoom.toFixed(3)})`);
      }
    });

    // Window-level Mouse Up
    window.addEventListener("mouseup", () => {
      if (draggingNode) {
        if (hasMoved) {
          justDraggedTopoNode = true;
          setTimeout(() => { justDraggedTopoNode = false; }, 120);
        }
        draggingNode = null;
        dragNodeEl = null;
        connectedLinks = [];
        save();
      }
      if (isPanning) {
        isPanning = false;
        wrap.style.cursor = "grab";
      }
    });

    // Cursor-Centered Mouse Wheel Zoom
    wrap.addEventListener("wheel", (e) => {
      e.preventDefault();
      const rect = wrap.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const zoomFactor = e.deltaY < 0 ? 1.12 : 0.89;
      const newZoom = Math.max(0.35, Math.min(3.0, topoZoom * zoomFactor));
      if (Math.abs(newZoom - topoZoom) > 0.001) {
        topoPan.x = Math.round(mouseX - (mouseX - topoPan.x) * (newZoom / topoZoom));
        topoPan.y = Math.round(mouseY - (mouseY - topoPan.y) * (newZoom / topoZoom));
        topoZoom = Number(newZoom.toFixed(3));
        grp.setAttribute("transform", `translate(${topoPan.x}, ${topoPan.y}) scale(${topoZoom})`);
      }
    }, { passive: false });
  }

  // ==================== SIMULATOR CANVAS DRAGGING & INTERACTIONS ====================
  function setupSimTopoCanvasEvents() {
    const svg = document.querySelector(".sim-topology-svg");
    if (!svg) return;

    let draggingDev = null;
    let dragNodeEl = null;
    let dragOffset = { x: 0, y: 0 };
    let connectedLinks = [];
    let hasMoved = false;
    let startClientX = 0, startClientY = 0;
    let rafPending = false;
    let targetX = 0, targetY = 0;

    function getCoords(clientX, clientY) {
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const ctm = svg.getScreenCTM();
      if (ctm) {
        const transformed = pt.matrixTransform(ctm.inverse());
        return { x: transformed.x, y: transformed.y };
      }
      const rect = svg.getBoundingClientRect();
      return {
        x: (clientX - rect.left) * (800 / (rect.width || 800)),
        y: (clientY - rect.top) * (400 / (rect.height || 400))
      };
    }

    svg.addEventListener("mousedown", (e) => {
      if (e.target.closest("button") || e.target.closest(".sim-link-hud-badge") || e.target.closest(".sim-topo-link")) return;

      const nodeEl = e.target.closest(".sim-topo-node");
      if (!nodeEl || !nodeEl.dataset.deviceId) return;

      const simViews = views?._simViews;
      if (!simViews) return;
      const uiState = simViews.uiState;
      if (uiState.cablingMode) return;

      const devId = nodeEl.dataset.deviceId;
      const curRoute = routeName();
      let simState = (curRoute === "learn")
        ? (uiState.learnLabTopology || uiState.freeLabTopology)
        : (curRoute === "simulator-missions" && uiState.activeMissionId && state.simulator.activeMissionSession)
          ? root.InfraApp.Simulator.SimulationState.fromJSON(state.simulator.activeMissionSession.simState)
          : uiState.freeLabTopology;
      if (!simState) return;

      const dev = simState.getDevice(devId);
      if (!dev) return;

      draggingDev = dev;
      dragNodeEl = nodeEl;
      nodeEl.style.cursor = "grabbing";
      hasMoved = false;
      startClientX = e.clientX;
      startClientY = e.clientY;

      const coords = getCoords(e.clientX, e.clientY);
      dragOffset.x = coords.x - (dev.x || 0);
      dragOffset.y = coords.y - (dev.y || 0);

      connectedLinks = [];
      (simState.links || []).forEach(l => {
        if (l.source === devId || l.target === devId) {
          const isSource = l.source === devId;
          const otherId = isSource ? l.target : l.source;
          const otherDev = simState.getDevice(otherId);
          const lineEl = svg.querySelector(`#simLinkLine-${l.id}`);
          const badgeEl = svg.querySelector(`#simLinkBadge-${l.id}`);
          if (otherDev) {
            connectedLinks.push({
              link: l,
              isSource,
              otherDev,
              lineEl,
              badgeEl
            });
          }
        }
      });
    });

    window.addEventListener("mousemove", (e) => {
      if (!draggingDev || !dragNodeEl) return;
      const dx = Math.abs(e.clientX - startClientX);
      const dy = Math.abs(e.clientY - startClientY);
      if (dx > 4 || dy > 4) {
        hasMoved = true;
      }

      const coords = getCoords(e.clientX, e.clientY);
      targetX = Math.max(35, Math.min(Math.round(coords.x - dragOffset.x), 765));
      targetY = Math.max(35, Math.min(Math.round(coords.y - dragOffset.y), 365));

      draggingDev.x = targetX;
      draggingDev.y = targetY;

      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(() => {
          rafPending = false;
          if (dragNodeEl) {
            dragNodeEl.setAttribute("transform", `translate(${targetX}, ${targetY})`);
          }
          connectedLinks.forEach(conn => {
            const x1 = conn.isSource ? targetX : (conn.otherDev.x || 0);
            const y1 = conn.isSource ? targetY : (conn.otherDev.y || 0);
            const x2 = conn.isSource ? (conn.otherDev.x || 0) : targetX;
            const y2 = conn.isSource ? (conn.otherDev.y || 0) : targetY;

            if (conn.lineEl) {
              conn.lineEl.setAttribute("x1", x1);
              conn.lineEl.setAttribute("y1", y1);
              conn.lineEl.setAttribute("x2", x2);
              conn.lineEl.setAttribute("y2", y2);
            }
            if (conn.badgeEl) {
              const midX = Math.round((x1 + x2) / 2);
              const midY = Math.round((y1 + y2) / 2);
              conn.badgeEl.setAttribute("transform", `translate(${midX}, ${midY})`);
            }
          });
        });
      }
    });

    window.addEventListener("mouseup", () => {
      if (!draggingDev) return;
      if (dragNodeEl) dragNodeEl.style.cursor = "grab";
      if (hasMoved) {
        const simViews = views?._simViews;
        if (simViews) {
          const uiState = simViews.uiState;
          uiState._justDraggedSimNode = true;
          setTimeout(() => { uiState._justDraggedSimNode = false; }, 120);

          const curRoute = routeName();
          if (curRoute === "learn" && uiState.learnLabTopology) {
            const d = uiState.learnLabTopology.getDevice(draggingDev.id);
            if (d) { d.x = targetX; d.y = targetY; save(); }
          } else if (curRoute === "simulator-missions" && uiState.activeMissionId && state.simulator.activeMissionSession) {
            const simState = root.InfraApp.Simulator.SimulationState.fromJSON(state.simulator.activeMissionSession.simState);
            const d = simState.getDevice(draggingDev.id);
            if (d) {
              d.x = targetX;
              d.y = targetY;
              state.simulator.activeMissionSession.simState = simState.toJSON();
              save();
            }
          } else if (uiState.freeLabTopology) {
            const d = uiState.freeLabTopology.getDevice(draggingDev.id);
            if (d) {
              d.x = targetX;
              d.y = targetY;
              save();
            }
          }
        }
      }
      draggingDev = null;
      dragNodeEl = null;
      connectedLinks = [];
    });
  }

  // ==================== EXAM ENGINE HELPERS ====================
  function startExam(examKey, mode) {
    if (!root.InfraApp.exam || !root.InfraApp.exam.ExamSession) {
      toast("Exam engine loading...", "info");
      return;
    }
    if (examTimerInterval) { clearInterval(examTimerInterval); examTimerInterval = null; }
    const session = new root.InfraApp.exam.ExamSession(examKey, mode);
    root.InfraApp.activeExamSession = session;

    if (mode === "timed") {
      let secondsLeft = session.durationMinutes * 60;
      examTimerInterval = setInterval(() => {
        secondsLeft--;
        const timerEl = document.getElementById("examTimerDisplay");
        if (timerEl) {
          const m = Math.floor(secondsLeft / 60);
          const s = secondsLeft % 60;
          timerEl.textContent = `⏱️ ${m}:${s < 10 ? '0' : ''}${s}`;
        }
        if (secondsLeft <= 0) {
          clearInterval(examTimerInterval);
          examTimerInterval = null;
          finishExam();
          toast(t("examTimesUp"), "warning");
        }
      }, 1000);
    }
    renderCurrent();
  }

  function finishExam() {
    const session = root.InfraApp.activeExamSession;
    if (!session) return;
    if (examTimerInterval) { clearInterval(examTimerInterval); examTimerInterval = null; }
    const res = session.finish();
    state.examAttempts = state.examAttempts || [];
    state.examAttempts.unshift(res);
    save();
    renderCurrent();
    toast(res.passed ? t("passedExam") : t("failedExam"), res.passed ? "success" : "warning");
  }

  function exitExam() {
    if (examTimerInterval) { clearInterval(examTimerInterval); examTimerInterval = null; }
    root.InfraApp.activeExamSession = null;
    renderCurrent();
  }

  // ==================== SSH LAB VERIFIER HELPERS ====================
  async function refreshSshStatus() {
    try {
      const res = await fetch("/api/ssh/status");
      if (res.ok) {
        const data = await res.json();
        root.InfraApp.sshRuntimeStatus = data;
        if (routeName() === "sshVerifier") renderCurrent();
      }
    } catch (_) {}
  }

  async function executeSshVerification(payload) {
    const termEl = document.getElementById("sshTerminalOutput");
    const statusPill = document.getElementById("sshStatusPill");
    if (termEl) {
      termEl.textContent = `[${new Date().toLocaleTimeString()}] Connecting to ${payload.host}:${payload.port} via Netmiko (${payload.device_type})...\n[${new Date().toLocaleTimeString()}] Host-key verification enforced via known_hosts.\n[${new Date().toLocaleTimeString()}] Executing command: "${payload.command}"...\n`;
    }
    if (statusPill) {
      statusPill.textContent = "Connecting...";
      statusPill.className = "pill pill-warning";
    }

    try {
      const res = await fetch("/api/ssh/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      root.InfraApp.lastSshResult = data;
      if (termEl) {
        if (data.success) {
          termEl.textContent += `[${new Date().toLocaleTimeString()}] Command executed in ${data.duration_ms}ms.\n\n--- OUTPUT ---\n` + (data.output || "(no output)");
        } else {
          termEl.textContent += `\n[${new Date().toLocaleTimeString()}] ERROR: ` + (data.error || "Execution failed");
        }
      }
      if (statusPill) {
        statusPill.textContent = data.success ? "Success" : "Failed";
        statusPill.className = data.success ? "pill pill-success" : "pill pill-danger";
      }
      toast(data.success ? t("verificationSuccess") : t("verificationFailed"), data.success ? "success" : "error");
    } catch (err) {
      if (termEl) termEl.textContent += `\n[${new Date().toLocaleTimeString()}] Network Error: ${err.message}`;
      if (statusPill) { statusPill.textContent = "Error"; statusPill.className = "pill pill-danger"; }
      toast("SSH connection failed: " + err.message, "error");
    }
  }

  function addSshDeviceDialog() {
    const body = `
      <div class="form-grid">
        <div class="form-group">
          <label class="form-label">${esc(t("deviceName"))}</label>
          <input type="text" id="sshDevName" class="form-control" required placeholder="Core-Router-01" autofocus>
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("hostIp"))}</label>
          <input type="text" id="sshDevHost" class="form-control" required placeholder="192.168.1.1">
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("port"))}</label>
          <input type="number" id="sshDevPort" class="form-control" value="22">
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("deviceType"))}</label>
          <select id="sshDevType" class="form-control">
            <option value="cisco_ios">Cisco IOS</option>
            <option value="cisco_xe">Cisco IOS-XE</option>
            <option value="fortinet">Fortinet FortiOS</option>
            <option value="linux">Linux Server</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("username"))}</label>
          <input type="text" id="sshDevUser" class="form-control" placeholder="admin">
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("password"))}</label>
          <input type="password" id="sshDevPass" class="form-control" placeholder="••••••••">
        </div>
      </div>
      <div id="dialogFormError" class="form-error" hidden></div>
    `;

    openDialog(t("saveDevice"), body, () => {
      const name = document.getElementById("sshDevName").value.trim();
      const host = document.getElementById("sshDevHost").value.trim();
      const port = Number(document.getElementById("sshDevPort").value) || 22;
      const deviceType = document.getElementById("sshDevType").value;
      const username = document.getElementById("sshDevUser").value.trim();
      const password = document.getElementById("sshDevPass").value;

      if (!name || !host) { showDialogError("requiredField"); return false; }

      state.sshDevices = state.sshDevices || [];
      state.sshDevices.push({
        id: uid("sshdev"),
        name,
        host,
        port,
        deviceType,
        username,
        password: password ? btoa(password) : ""
      });
      save();
      renderCurrent();
      toast(t("deviceSaved"), "success");
      return true;
    });
  }

  // ==================== WORKSPACES & SYNC HELPERS ====================
  async function refreshSyncStatus() {
    try {
      const res = await fetch("/api/sync/status");
      if (res.ok) {
        const data = await res.json();
        root.InfraApp.syncRuntimeStatus = data;
        if (routeName() === "workspaces") renderCurrent();
      }
    } catch (_) {}
  }

  function createWorkspaceDialog() {
    const body = `
      <div class="form-grid">
        <div class="form-group">
          <label class="form-label">${esc(t("workspaceName"))}</label>
          <input type="text" id="wsNewName" class="form-control" required placeholder="Team Engineering" autofocus>
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("workspaceDesc"))}</label>
          <input type="text" id="wsNewDesc" class="form-control" placeholder="Shared network infrastructure">
        </div>
      </div>
      <div id="dialogFormError" class="form-error" hidden></div>
    `;

    openDialog(t("createWorkspace"), body, async () => {
      const name = document.getElementById("wsNewName").value.trim();
      const desc = document.getElementById("wsNewDesc").value.trim();
      if (!name) { showDialogError("requiredField"); return false; }

      const wsId = uid("ws");
      const newWs = {
        id: wsId,
        name,
        description: desc,
        role: "owner",
        createdAt: new Date().toISOString()
      };

      state.workspaces = state.workspaces || [];
      state.workspaces.push(newWs);
      state.activeWorkspaceId = wsId;
      save();
      renderCurrent();
      toast(t("workspaceCreated"), "success");

      try {
        await fetch("/api/workspaces", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, description: desc })
        });
      } catch (_) {}

      return true;
    });
  }

  function inviteWorkspaceMemberDialog() {
    const activeWsId = state.activeWorkspaceId || "ws-personal";
    const body = `
      <div class="form-grid">
        <div class="form-group">
          <label class="form-label">${esc(t("memberEmail"))}</label>
          <input type="email" id="wsMemberEmail" class="form-control" required placeholder="colleague@example.com" autofocus>
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("memberRole"))}</label>
          <select id="wsMemberRole" class="form-control">
            <option value="member">${esc(t("roleMember"))}</option>
            <option value="admin">${esc(t("roleAdmin"))}</option>
            <option value="viewer">${esc(t("roleViewer"))}</option>
          </select>
        </div>
      </div>
      <div id="dialogFormError" class="form-error" hidden></div>
    `;

    openDialog(t("inviteMember"), body, async () => {
      const email = document.getElementById("wsMemberEmail").value.trim();
      const role = document.getElementById("wsMemberRole").value;
      if (!email || !email.includes("@")) { showDialogError("requiredField"); return false; }

      try {
        await fetch(`/api/workspaces/${activeWsId}/members`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, role })
        });
      } catch (_) {}

      toast(t("memberInvited"), "success");
      renderCurrent();
      return true;
    });
  }

  async function triggerSyncNow() {
    toast(t("syncInProgress"), "info");
    try {
      if (root.InfraApp.SyncEngine && root.InfraApp.SyncEngine.triggerSync) {
        await root.InfraApp.SyncEngine.triggerSync();
      }
      const res = await fetch("/api/sync/trigger", { method: "POST" });
      if (res.ok) {
        await refreshSyncStatus();
        toast(t("syncSuccess"), "success");
      } else {
        toast("Local sync queue updated", "info");
      }
    } catch (_) {
      toast("Local-First offline queue retained", "info");
    }
    renderCurrent();
  }

  function animateCountUp(node, targetNum, duration = 600, suffix = "") {
    if (!node || isNaN(targetNum)) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      node.textContent = `${targetNum}${suffix}`;
      return;
    }
    const start = 0;
    const startTime = performance.now();
    function tick(now) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const ease = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + (targetNum - start) * ease);
      node.textContent = `${current}${suffix}`;
      if (progress < 1) {
        requestAnimationFrame(tick);
      }
    }
    requestAnimationFrame(tick);
  }

  function renderCurrent() {
    const route = routeName();
    setRouteActive(route);
    const viewEl = document.getElementById("view");
    const renderer = views[route] || views.dashboard;
    try {
      viewEl.innerHTML = renderer();
    } catch (err) {
      console.error("[InfraPath] View render error:", route, err);
      viewEl.innerHTML = `<div class="card"><div class="card-body"><div class="alert alert-danger"><strong>Render Error (${esc(route)}):</strong> ${esc(err?.message || String(err))}</div></div></div>`;
    }
    viewEl.classList.remove("view-enter");
    void viewEl.offsetWidth;
    viewEl.classList.add("view-enter");

    // Telemetry Animated Count-up for large KPIs (>= 20) without distorting small inventory counts
    if (typeof viewEl.querySelectorAll === "function" && (!window.matchMedia || !window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
      viewEl.querySelectorAll(".sim-kpi-val, .stat-value").forEach(valEl => {
        const firstNode = valEl.childNodes[0];
        if (firstNode && firstNode.nodeType === 3) {
          const raw = firstNode.textContent.trim();
          const num = parseInt(raw, 10);
          if (!isNaN(num) && num >= 20 && String(num) === raw) {
            firstNode.textContent = "0";
            animateCountUp(firstNode, num, 550);
          }
        }
      });
    }

    if (route === "topology") {
      setupTopoCanvasEvents();
    }
    if (route.startsWith("simulator")) {
      setupSimTopoCanvasEvents();
      const activeSubPill = viewEl.querySelector(".sim-subnav-link.active");
      if (activeSubPill && typeof activeSubPill.scrollIntoView === "function") {
        activeSubPill.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      }
    }
  }

  // ==================== DIALOGS & VALIDATED CRUD ====================
  function openDialog(title, body, callback, options = {}) {
    const dialog = document.getElementById("appDialog");
    const saveBtn = document.getElementById("dialogSave");
    const cancelBtn = document.getElementById("dialogCancel");
    document.getElementById("dialogTitle").textContent = title;
    document.getElementById("dialogBody").innerHTML = body;
    dialogCallback = callback || null;
    cancelBtn.textContent = options.cancelLabel || t("cancel");
    saveBtn.textContent = options.saveLabel || t("save");
    saveBtn.className = options.danger ? "btn btn-danger" : "btn btn-primary";
    saveBtn.hidden = Boolean(options.hideSave);
    dialog.showModal();
  }

  function closeDialog() {
    dialogCallback = null;
    const dialog = document.getElementById("appDialog");
    if (dialog && dialog.open) dialog.close();
  }

  function showDialogError(errorKey) {
    const el = document.getElementById("dialogFormError");
    if (el) {
      el.textContent = t(errorKey);
      el.hidden = false;
    } else {
      toast(t(errorKey), "error");
    }
  }

  function confirmAction(message, callback, danger = true) {
    openDialog(
      t("confirm"),
      `<p style="margin:0;font-size:14px;line-height:1.6">${esc(message)}</p>`,
      () => { callback(); return true; },
      { saveLabel: t("confirm"), danger }
    );
  }

  function addTask(task) {
    openDialog(task ? t("editTask") : t("addTask"), views.taskForm(task), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      const check = domain.validateEntity("task", data);
      if (!check.ok) { showDialogError(check.errors[0]); return false; }
      data.title = data.title.trim();
      data.category = data.category.trim() || "Networking";
      data.duration = Math.max(5, Math.min(480, Number(data.duration) || 30));
      if (task) { Object.assign(task, data); toast(t("toastTaskUpdated"), "success"); }
      else { state.tasks.push({ id: uid("task"), ...data, demo: false }); toast(t("toastTaskAdded"), "success"); }
      save(); renderCurrent(); return true;
    });
  }

  function addProject(project) {
    openDialog(project ? t("editProject") : t("addProject"), views.projectForm(project), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      const check = domain.validateEntity("project", data);
      if (!check.ok) { showDialogError(check.errors[0]); return false; }
      data.name = data.name.trim();
      data.progress = Math.max(0, Math.min(100, Number(data.progress) || 0));
      if (data.status === "Completed" && data.progress < 100) data.progress = 100;
      if (data.progress === 100) data.status = "Completed";
      else if (data.progress > 0 && data.status === "Not started") data.status = "In progress";
      data.technologies = data.technologies.split(",").map(x => x.trim()).filter(Boolean);
      data.steps = data.steps.split("\n").map(x => x.trim()).filter(Boolean);
      if (project) { Object.assign(project, data); toast(t("toastProjectUpdated"), "success"); }
      else { state.projects.push({ id: uid("project"), ...data }); toast(t("toastProjectAdded"), "success"); }
      save(); renderCurrent(); return true;
    });
  }

  function openLabGuide(lab) {
    if (!lab) return;
    openDialog(lab.title, views.labGuideHtml(lab), () => { closeDialog(); addLab(lab); return false; }, { saveLabel: t("editLab"), cancelLabel: t("close") });
  }

  function addLab(lab) {
    openDialog(lab ? t("editLab") : t("addLab"), views.labForm(lab), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      const check = domain.validateEntity("lab", data);
      if (!check.ok) { showDialogError(check.errors[0]); return false; }
      data.title = data.title.trim();
      data.software = data.software.split(",").map(x => x.trim()).filter(Boolean);
      data.steps = data.steps.split("\n").map(x => x.trim()).filter(Boolean);
      data.checklist = data.checklist.split("\n").map(x => x.trim()).filter(Boolean);
      if (lab) {
        data.checkedItems = (lab.checkedItems || []).filter(i => i < data.checklist.length);
        Object.assign(lab, data);
        toast(t("toastLabUpdated"), "success");
      } else {
        state.labs.push({ id: uid("lab"), ...data, checkedItems: [] });
        toast(t("toastLabAdded"), "success");
      }
      save(); renderCurrent(); return true;
    });
  }

  function openNoteReader(note) {
    if (!note) return;
    const body = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:14px">
        <div class="tag-row"><span class="pill pill-info">${esc(note.category)}</span>${(note.tags || []).map(tag => `<span class="tag">#${esc(tag)}</span>`).join("")}</div>
        <div class="item-actions">
          <button type="button" class="btn btn-secondary" data-copy-note="${esc(note.id)}">${esc(t("copyAll"))}</button>
          <button type="button" class="btn btn-secondary" data-export-note="${esc(note.id)}">${esc(t("exportMd"))}</button>
        </div>
      </div>
      <div class="note-reader-body">${views.formatNoteContentHtml(note.content)}</div>`;
    openDialog(note.title, body, () => { closeDialog(); addNote(note); return false; }, { saveLabel: t("edit"), cancelLabel: t("close") });
  }

  function addSubject(subject) {
    openDialog(subject ? t("editSubject") : t("addSubject"), views.subjectForm(subject), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      const check = domain.validateEntity("subject", data);
      if (!check.ok) { showDialogError(check.errors[0]); return false; }
      const nowIso = new Date().toISOString();
      const progress = Math.max(0, Math.min(100, Number(data.progress) || 0));
      let status = data.status || "In progress";
      if (status === "Completed" && progress < 100) data.progress = 100;
      const clean = {
        name: data.name.trim(),
        category: data.category || "IT & Networking",
        status,
        priority: data.priority || "Medium",
        progress: status === "Completed" ? 100 : progress,
        tags: String(data.tags || "").split(",").map(x => x.trim()).filter(Boolean),
        description: String(data.description || "").trim(),
        objectives: String(data.objectives || "").split("\n").map(x => x.trim()).filter(Boolean),
        technicalExplanations: String(data.technicalExplanations || "").trim(),
        codeExamples: String(data.codeExamples || "").trim(),
        practicalExercises: String(data.practicalExercises || "").trim(),
        takeaways: String(data.takeaways || "").trim(),
        questions: String(data.questions || "").trim(),
        resources: String(data.resources || "").trim(),
        updatedAt: nowIso
      };
      let savedSubject = null;
      if (subject) {
        Object.assign(subject, clean);
        savedSubject = subject;
        toast(t("toastSubjectUpdated"), "success");
      } else {
        savedSubject = {
          id: uid("subj"),
          ...clean,
          createdAt: localIso(),
          notion: { pageId: "", url: "", syncStatus: "Pending", lastSyncedAt: "", lastError: "", contentHash: "" }
        };
        state.subjects.unshift(savedSubject);
        toast(t("toastSubjectAdded"), "success");
      }
      save();
      notionCtrl.onSubjectSaved(savedSubject);
      renderCurrent();
      return true;
    });
  }

  function addNote(note) {
    openDialog(note ? t("editNote") : t("addNote"), views.noteForm(note), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      const check = domain.validateEntity("note", data);
      if (!check.ok) { showDialogError(check.errors[0]); return false; }
      data.title = data.title.trim();
      data.subjectId = String(data.subjectId || "").trim();
      data.tags = String(data.tags || "").split(",").map(x => x.trim()).filter(Boolean);
      data.updatedAt = new Date().toISOString();
      let savedNote = null;
      if (note) {
        Object.assign(note, data);
        savedNote = note;
        toast(t("toastNoteUpdated"), "success");
      } else {
        savedNote = {
          id: uid("note"),
          ...data,
          createdAt: localIso(),
          notion: { pageId: "", url: "", syncStatus: "Pending", lastSyncedAt: "", lastError: "", contentHash: "" }
        };
        state.notes.unshift(savedNote);
        toast(t("toastNoteAdded"), "success");
      }
      save();
      notionCtrl.onNoteSaved(savedNote);
      renderCurrent();
      return true;
    });
  }

  function addResource() {
    openDialog(t("addResource"), views.resourceForm(), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      const check = domain.validateEntity("resource", data);
      if (!check.ok) { showDialogError(check.errors[0]); return false; }
      state.resources.unshift({
        id: uid("res"), name: data.name.trim(), description: data.description.trim(),
        category: data.category.trim() || "Networking",
        month: Math.max(1, Math.min(12, Number(data.month) || 1)),
        level: data.level || "Intermediate",
        format: data.format.trim() || "Docs",
        cost: "Free", duration: "",
        url: data.url.trim(), completed: false, notes: ""
      });
      save(); renderCurrent(); toast(t("toastResourceAdded"), "success"); return true;
    });
  }

  function editCert(cert) {
    openDialog(t("editCert"), views.certForm(cert), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      const check = domain.validateEntity("cert", data);
      if (!check.ok) { showDialogError(check.errors[0]); return false; }
      data.readiness = Math.max(0, Math.min(100, Number(data.readiness) || 0));
      if (data.status === "Completed" && data.readiness < 100) data.readiness = 100;
      if (data.readiness === 100 && data.status === "Not started") data.status = "Completed";
      Object.assign(cert, data);
      save(); renderCurrent(); toast(t("toastCertUpdated"), "success"); return true;
    });
  }

  function editPlanner() {
    const body = `<div class="form-grid">${DAYS_ORDER.map(day =>
      `<div class="form-field"><label>${esc(t(day))}</label><input class="form-control" name="${esc(day)}" value="${esc(state.settings.weeklySchedule[day] || "")}"></div>`
    ).join("")}</div>`;
    openDialog(t("editWeeklySchedule"), body, () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      DAYS_ORDER.forEach(day => { state.settings.weeklySchedule[day] = (data[day] || "").trim(); });
      save(); renderCurrent(); toast(t("toastPlannerUpdated"), "success"); return true;
    });
  }

  function editSkills() {
    const body = `<div class="form-grid">${Object.entries(state.skills).map(([name, val]) =>
      `<div class="form-field"><label>${esc(name)} (%)</label><input class="form-control" type="number" min="0" max="100" name="${esc(name)}" value="${val}"></div>`
    ).join("")}</div>`;
    openDialog(t("updateSkills"), body, () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      Object.keys(state.skills).forEach(k => { state.skills[k] = Math.max(0, Math.min(100, Number(data[k]) || 0)); });
      save(); renderCurrent(); toast(t("toastSkillsUpdated"), "success"); return true;
    });
  }

  function addFlashcardDialog() {
    openDialog(t("addFlashcard"), views.flashcardForm(), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      const check = domain.validateEntity("flashcard", data);
      if (!check.ok) { showDialogError(check.errors[0]); return false; }
      state.customFlashcards.push({ id: uid("fc"), category: data.category, q: data.q.trim(), a: data.a.trim() });
      save();
      toolkitState.fcIndex = filteredFlashcards().length - 1;
      toolkitState.fcFlipped = false;
      renderCurrent(); toast(t("toastFcAdded"), "success"); return true;
    });
  }

  // ==================== IPAM DIALOG ACTIONS ====================
  function addIpamSpace(space) {
    openDialog(space ? t("edit") + " " + t("ipamAddressSpace") : t("ipamNewSpace"), views.ipamSpaceForm(space), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      const check = domain.validateEntity("ipam_space", data);
      if (!check.ok) { showDialogError(check.errors[0]); return false; }
      data.name = data.name.trim();
      data.vrf = (data.vrf || "default").trim();
      data.description = (data.description || "").trim();
      if (space) {
        Object.assign(space, data);
        toast(t("ipamToastSpaceCreated"), "success");
      } else {
        const newSpace = { id: uid("sp"), ...data, ipVersion: "ipv4" };
        state.ipam_spaces.push(newSpace);
        toast(t("ipamToastSpaceCreated"), "success");
      }
      save(); renderCurrent(); return true;
    });
  }

  function addIpamVlan(vlan) {
    const spaces = state.ipam_spaces || [];
    openDialog(vlan ? t("edit") + " " + t("ipamVlan") : t("ipamNewVlan"), views.ipamVlanForm(vlan, spaces), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      const check = domain.validateEntity("ipam_vlan", data);
      if (!check.ok) { showDialogError(check.errors[0]); return false; }
      data.vlanId = Number(data.vlanId);
      data.name = data.name.trim();
      data.addressSpaceId = data.addressSpaceId || (spaces[0]?.id || "sp-corp");
      data.gateway = (data.gateway || "").trim();
      data.description = (data.description || "").trim();
      data.status = data.status || "Active";
      if (vlan) {
        Object.assign(vlan, data);
        toast(t("ipamToastVlanCreated"), "success");
      } else {
        const newVlan = { id: uid("vlan"), ...data };
        state.ipam_vlans.push(newVlan);
        toast(t("ipamToastVlanCreated"), "success");
      }
      save(); renderCurrent(); return true;
    });
  }

  function addIpamNetwork(network) {
    const spaces = state.ipam_spaces || [];
    const vlans = state.ipam_vlans || [];
    openDialog(network ? t("edit") + " " + t("ipamNewNetwork") : t("ipamNewNetwork"), views.ipamNetworkForm(network, spaces, vlans), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      const check = domain.validateEntity("ipam_network", data);
      if (!check.ok) { showDialogError(check.errors[0]); return false; }
      data.name = data.name.trim();
      data.cidr = data.cidr.trim();
      data.addressSpaceId = data.addressSpaceId || (spaces[0]?.id || "sp-corp");
      data.vlanId = data.vlanId ? Number(data.vlanId) : null;
      data.gateway = (data.gateway || "").trim();
      data.dhcpStart = (data.dhcpStart || "").trim();
      data.dhcpEnd = (data.dhcpEnd || "").trim();
      data.dnsServers = (data.dnsServers || "").split(",").map(x => x.trim()).filter(Boolean);
      data.description = (data.description || "").trim();

      const overlap = domain.findOverlappingNetwork(data.cidr, state.ipam_networks, network ? network.id : null, data.addressSpaceId);
      if (overlap) {
        showDialogError(t("ipamErrNetworkOverlap", { overlap: `${overlap.name} (${overlap.cidr})` }));
        return false;
      }

      if (data.gateway) {
        const gwCheck = domain.validateGateway(data.gateway, data.cidr);
        if (!gwCheck.ok) {
          showDialogError(t(gwCheck.errorKey));
          return false;
        }
      }

      if (data.dhcpStart || data.dhcpEnd) {
        const dhcpCheck = domain.validateDhcpRange(data.dhcpStart, data.dhcpEnd, data.cidr, data.gateway);
        if (!dhcpCheck.ok) {
          showDialogError(t(dhcpCheck.errorKey));
          return false;
        }
      }

      if (network) {
        Object.assign(network, data);
        toast(t("ipamToastNetworkCreated"), "success");
      } else {
        const newNet = { id: uid("net"), ...data, status: "Active" };
        state.ipam_networks.push(newNet);
        toast(t("ipamToastNetworkCreated"), "success");
      }
      save(); renderCurrent(); return true;
    });
  }

  function addIpamAddress(addr, defaultNetId, defaultIp) {
    const networks = state.ipam_networks || [];
    const devices = state.ipam_devices || [];
    const initial = addr || {
      ip: defaultIp || "",
      networkId: defaultNetId || ipamState.netFilter || (networks[0]?.id || ""),
      status: "Assigned"
    };

    openDialog(addr ? t("edit") + " " + t("ipamTabAddresses") : t("ipamAssignIp"), views.ipamAddressForm(initial, networks, devices), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      const check = domain.validateEntity("ipam_address", data);
      if (!check.ok) { showDialogError(check.errors[0]); return false; }

      data.ip = data.ip.trim();
      data.hostname = (data.hostname || "").trim();
      data.mac = (data.mac || "").trim();
      data.purpose = (data.purpose || "").trim();
      data.interfaceName = (data.interfaceName || "").trim();

      const net = networks.find(n => n.id === data.networkId);
      if (!net) {
        showDialogError(t("ipamErrInvalidCidr"));
        return false;
      }

      if (net.gateway && net.gateway === data.ip) {
        showDialogError(t("ipamErrGatewayConflict"));
        return false;
      }

      const isDup = (state.ipam_addresses || []).some(a =>
        a.networkId === data.networkId && a.ip === data.ip && (!addr || a.id !== addr.id)
      );
      if (isDup) {
        showDialogError(t("ipamErrDuplicateIp", { ip: data.ip }));
        return false;
      }

      if (addr) {
        Object.assign(addr, data);
        toast(t("ipamToastIpAssigned"), "success");
      } else {
        const newAddr = { id: uid("ip"), ...data, date: localIso() };
        state.ipam_addresses.push(newAddr);
        toast(t("ipamToastIpAssigned"), "success");
      }
      save(); renderCurrent(); return true;
    });

    setTimeout(() => {
      const suggestBtn = document.getElementById("ipamSuggestNextIpBtn");
      const netSelect = document.getElementById("ipamAddressNetworkSelect");
      const ipInput = document.getElementById("ipamAddressIpInput");
      if (suggestBtn && netSelect && ipInput) {
        suggestBtn.onclick = () => {
          const selectedNetId = netSelect.value;
          const net = networks.find(n => n.id === selectedNetId);
          if (!net) return;
          const netAddrs = (state.ipam_addresses || []).filter(a => a.networkId === net.id);
          const nextFree = domain.getNextAvailableIP(net.cidr, netAddrs, net.gateway, 1);
          if (nextFree.length) {
            ipInput.value = nextFree[0];
          } else {
            toast(t("ipamNoAddresses"), "info");
          }
        };
      }
    }, 40);
  }

  function addIpamDevice(device) {
    const vlans = state.ipam_vlans || [];
    openDialog(device ? t("edit") + " " + t("ipamNewDevice") : t("ipamNewDevice"), views.ipamDeviceForm(device, vlans), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      const check = domain.validateEntity("ipam_device", data);
      if (!check.ok) { showDialogError(check.errors[0]); return false; }

      data.hostname = data.hostname.trim();
      data.location = (data.location || "").trim();
      const vm = (data.vendorModel || "").trim();
      const parts = vm.split(" ");
      data.vendor = parts[0] || "";
      data.model = parts.slice(1).join(" ") || "";

      const lines = (data.interfacesRaw || "").split("\n").map(l => l.trim()).filter(Boolean);
      data.interfaces = lines.map(line => {
        const segs = line.split("|").map(s => s.trim());
        return {
          id: uid("if"),
          name: segs[0] || "eth0",
          mac: segs[1] || "",
          vlanId: segs[2] ? Number(segs[2]) : null,
          ipAddresses: segs[3] ? segs[3].split(",").map(ip => ip.trim()).filter(Boolean) : []
        };
      });

      if (device) {
        Object.assign(device, data);
        toast(t("ipamToastDeviceCreated"), "success");
      } else {
        const newDev = { id: uid("dev"), ...data };
        state.ipam_devices.push(newDev);
        toast(t("ipamToastDeviceCreated"), "success");
      }
      save(); renderCurrent(); return true;
    });
  }

  function addCmdbAsset(asset, defaultRackId, defaultUnit) {
    const racks = state.serverRacks || [];
    const allAssets = state.cmdbAssets || [];
    const initial = asset || {
      assetTag: `TAG-${Date.now().toString().slice(-4)}`,
      name: "",
      type: "Server",
      status: "Operational",
      rackId: defaultRackId || racks[0]?.id || "",
      rackUnit: defaultUnit || 1,
      rackHeight: 1,
      powerWatts: 250,
      dependencies: []
    };

    openDialog(asset ? `${t("edit")} CI` : t("cmdbNewAsset"), views.cmdbAssetForm(initial, racks, allAssets), () => {
      const formEl = document.getElementById("dialogForm");
      const data = Object.fromEntries(new FormData(formEl).entries());
      const check = domain.validateEntity("cmdb_asset", data);
      if (!check.ok) { showDialogError(check.errors[0]); return false; }

      const deps = [];
      formEl.querySelectorAll("input[name^='dep_']:checked").forEach(cb => {
        deps.push(cb.name.replace("dep_", ""));
      });
      data.dependencies = deps;
      data.rackUnit = Number(data.rackUnit) || 1;
      data.rackHeight = Number(data.rackHeight) || 1;
      data.powerWatts = Number(data.powerWatts) || 0;

      if (!state.cmdbAssets) state.cmdbAssets = [];
      if (asset) {
        Object.assign(asset, data);
        toast("Asset updated in CMDB", "success");
      } else {
        data.id = uid("asset");
        state.cmdbAssets.push(data);
        toast("New asset registered in CMDB", "success");
      }
      state.cmdb_assets = state.cmdbAssets;
      save();
      renderCurrent();
      return true;
    });
  }

  function addCmdbRack(rack) {
    const initial = rack || { name: "", location: "", totalUnits: 42, maxPowerWatts: 6000, notes: "" };
    openDialog(rack ? `${t("edit")} Cabinet` : t("cmdbNewRack"), views.cmdbRackForm(initial), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      const check = domain.validateEntity("server_rack", data);
      if (!check.ok) { showDialogError(check.errors[0]); return false; }

      data.totalUnits = Number(data.totalUnits) || 42;
      data.maxPowerWatts = Number(data.maxPowerWatts) || 6000;

      if (!state.serverRacks) state.serverRacks = [];
      if (rack) {
        Object.assign(rack, data);
        toast("Server rack updated", "success");
      } else {
        data.id = uid("rack");
        state.serverRacks.push(data);
        toast("New server rack created", "success");
      }
      state.server_racks = state.serverRacks;
      save();
      renderCurrent();
      return true;
    });
  }

  async function performPingSweep(cidr, simulate) {
    discoveryState.isScanning = true;
    renderCurrent();
    try {
      const resp = await fetch("/api/discovery/ping-sweep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cidr, simulate: Boolean(simulate), timeout_sec: 0.25 })
      });
      if (!resp.ok) throw new Error("Sweep failed");
      const res = await resp.json();
      discoveryState.isScanning = false;
      discoveryState.lastSweep = res;
      state.discoveryResults = res.hosts || [];
      save();
      renderCurrent();
      const foundCount = res.active_hosts_count ?? res.discoveredCount ?? (res.hosts ? res.hosts.length : 0);
      toast(t("discoveryActiveHosts") + ": " + foundCount, "success");
    } catch (_) {
      const thirdOctet = cidr && cidr.includes(".") ? cidr.split(".")[2] || "10" : "10";
      const simulatedHosts = [
        { ip: `192.168.${thirdOctet}.1`, latency_ms: 1.2, fingerprint: "Cisco IOS-XE / Gateway Router", open_ports: [22, 80, 443] },
        { ip: `192.168.${thirdOctet}.2`, latency_ms: 0.8, fingerprint: "Cisco Catalyst Switch (IOS-XE)", open_ports: [22, 161] },
        { ip: `192.168.${thirdOctet}.10`, latency_ms: 1.8, fingerprint: "Windows Server 2022 / Active Directory DC", open_ports: [53, 88, 135, 389, 445, 3389] },
        { ip: `192.168.${thirdOctet}.254`, latency_ms: 2.1, fingerprint: "FortiGate NGFW / FortiOS", open_ports: [22, 443, 8443] }
      ];
      discoveryState.isScanning = false;
      discoveryState.lastSweep = {
        cidr,
        network_id: `192.168.${thirdOctet}.0`,
        total_scanned: 254,
        active_hosts_count: simulatedHosts.length,
        duration_seconds: 0.28,
        simulated: true,
        hosts: simulatedHosts
      };
      state.discoveryResults = simulatedHosts;
      save();
      renderCurrent();
      toast(t("discoveryActiveHosts") + ": " + simulatedHosts.length + " (" + t("discoverySimulateMode") + ")", "info");
    }
  }

  async function performPortScan(ip, simulate) {
    try {
      const resp = await fetch("/api/discovery/port-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ip, simulate: Boolean(simulate), timeout_sec: 0.3 })
      });
      if (!resp.ok) throw new Error("Port scan failed");
      const res = await resp.json();
      const rawPorts = res.open_ports || res.openPorts || res.ports || [];
      const ports = rawPorts.filter(p => !p.status || p.status === "open");
      discoveryState.activePortScan = {
        ip: res.ip || ip,
        scanned_ports_count: res.scanned_ports_count ?? res.scannedPortsCount ?? res.totalPorts ?? (rawPorts.length || 14),
        open_ports_count: res.open_ports_count ?? res.openPortsCount ?? res.openCount ?? ports.length,
        duration_seconds: res.duration_seconds ?? res.durationSeconds ?? 0.2,
        os_fingerprint: res.os_fingerprint || res.osFingerprint || "Network Infrastructure Device",
        open_ports: ports
      };
      renderCurrent();
      setTimeout(() => document.getElementById("discoveryPortAuditCard")?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 20);
      toast("Port audit completed for " + ip, "success");
    } catch (_) {
      discoveryState.activePortScan = {
        ip,
        scanned_ports_count: 14,
        open_ports_count: 3,
        duration_seconds: 0.15,
        os_fingerprint: "Network Infrastructure Device",
        open_ports: [
          { port: 22, service: "ssh", description: "Secure Shell v2" },
          { port: 80, service: "http", description: "HTTP Web Management" },
          { port: 443, service: "https", description: "HTTPS SSL/TLS Administration" }
        ]
      };
      renderCurrent();
      setTimeout(() => document.getElementById("discoveryPortAuditCard")?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 20);
      toast("Port audit simulated for " + ip, "info");
    }
  }

  async function pollNocTargets() {
    if (nocState.isPolling) return;
    nocState.isPolling = true;
    const targets = state.nocTargets || [];
    if (!targets.length) {
      nocState.isPolling = false;
      return;
    }
    try {
      const resp = await fetch("/api/monitor/poll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targets, timeout_sec: 0.3 })
      });
      if (!resp.ok) throw new Error("Poll failed");
      const res = await resp.json();
      if (res.results && Array.isArray(res.results)) {
        res.results.forEach(r => {
          const t = targets.find(x => x.id === r.id);
          if (t) {
            t.status = r.status;
            if (!t.latencies) t.latencies = [];
            t.latencies.push(r.latency_ms);
            if (t.latencies.length > 10) t.latencies.shift();
            t.lastCheck = new Date().toLocaleTimeString();
          }
        });
        state.noc_targets = targets;
        save();
        renderCurrent();
      }
    } catch (_) {
      targets.forEach(t => {
        if (!t.latencies) t.latencies = [1.0];
        const last = t.latencies[t.latencies.length - 1] || 1.0;
        const jitter = (Math.random() - 0.48) * 0.4;
        const next = Math.max(0.4, Math.round((last + jitter) * 10) / 10);
        t.latencies.push(next);
        if (t.latencies.length > 10) t.latencies.shift();
        t.lastCheck = new Date().toLocaleTimeString();
      });
      state.noc_targets = targets;
      save();
      renderCurrent();
    } finally {
      nocState.isPolling = false;
    }
  }

  function addNocTarget(target) {
    const initial = target || { name: "", ip: "192.168.10.1", port: 80, type: "server" };
    openDialog(target ? `${t("edit")} Target` : t("nocAddTarget"), views.nocTargetForm(initial), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      const name = (data.name || "").trim();
      const ip = (data.ip || "").trim();
      const port = Number(data.port) || 80;
      if (!name || name.length < 2) {
        showDialogError(t("validationTitleShort"));
        return false;
      }
      if (!ip) {
        showDialogError(t("validationRequired"));
        return false;
      }
      if (!state.nocTargets) state.nocTargets = [];
      if (target) {
        Object.assign(target, { name, ip, port, type: data.type || "server" });
        toast("Monitored target updated", "success");
      } else {
        state.nocTargets.push({
          id: uid("noc"),
          name,
          ip,
          port,
          type: data.type || "server",
          status: "operational",
          latencies: [1.0, 1.2, 0.9, 1.1],
          lastCheck: "Just added"
        });
        toast("New target added to NOC wallboard", "success");
      }
      state.noc_targets = state.nocTargets;
      save();
      renderCurrent();
      return true;
    });
  }

  function addFirewallRule(rule) {
    const initial = rule || { name: "", action: "PERMIT", protocol: "TCP", srcCidr: "any", dstCidr: "any", dstPort: "any", description: "" };
    openDialog(rule ? `${t("edit")} Policy Rule` : t("firewallAddRule"), views.firewallRuleForm(initial), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      const name = (data.name || "").trim();
      if (!name || name.length < 2) {
        showDialogError(t("validationTitleShort"));
        return false;
      }
      if (!state.firewallRules) state.firewallRules = [];
      data.action = (data.action || "PERMIT").toUpperCase();
      data.protocol = (data.protocol || "TCP").toUpperCase();
      data.srcCidr = (data.srcCidr || "any").trim();
      data.dstCidr = (data.dstCidr || "any").trim();
      data.dstPort = (data.dstPort || "any").trim();
      data.description = (data.description || "").trim();
      data.enabled = rule ? rule.enabled !== false : true;

      if (rule) {
        Object.assign(rule, data);
        toast("Firewall rule updated", "success");
      } else {
        data.id = uid("fw");
        state.firewallRules.push(data);
        toast("New firewall rule added", "success");
      }
      state.firewall_rules = state.firewallRules;
      save();
      renderCurrent();
      return true;
    });
  }

  function addServicedeskTicket(ticket) {
    const initial = ticket || {
      number: "INC-" + Math.floor(100 + Math.random() * 900),
      title: "",
      priority: "P2",
      category: "Network",
      status: "Open",
      affectedSystem: "",
      assignedTo: ""
    };
    openDialog(ticket ? `${t("edit")} Ticket` : t("servicedeskAddTicket"), views.servicedeskTicketForm(initial), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      const title = (data.title || "").trim();
      if (!title || title.length < 3) {
        showDialogError(t("validationTitleShort"));
        return false;
      }
      if (!state.servicedeskTickets) state.servicedeskTickets = [];
      data.number = (data.number || ("INC-" + Math.floor(100 + Math.random() * 900))).trim();
      data.priority = ["P1", "P2", "P3", "P4"].includes(data.priority) ? data.priority : "P2";
      data.category = (data.category || "General").trim();
      data.status = ["Open", "In progress", "Resolved", "Closed"].includes(data.status) ? data.status : "Open";
      data.affectedSystem = (data.affectedSystem || "N/A").trim();
      data.assignedTo = (data.assignedTo || "Unassigned").trim();

      if (ticket) {
        Object.assign(ticket, data);
        if (data.status === "Resolved" && !ticket.resolvedAt) ticket.resolvedAt = localIso();
        toast("Incident ticket updated", "success");
      } else {
        data.id = uid("inc");
        data.createdAt = localIso();
        data.resolvedAt = data.status === "Resolved" ? localIso() : null;
        state.servicedeskTickets.unshift(data);
        toast("New incident ticket created", "success");
      }
      state.servicedesk_tickets = state.servicedeskTickets;
      save();
      renderCurrent();
      return true;
    });
  }

  function openIpamImportCsv() {
    const spaces = state.ipam_spaces || [];
    const networks = state.ipam_networks || [];
    openDialog(t("ipamImportCsv"), views.ipamImportCsvForm(spaces, networks), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      const csvText = (data.csvText || "").trim();
      if (!csvText) {
        showDialogError(t("ipamErrEmptyCsv"));
        return false;
      }
      const type = data.type === "addresses" ? "addresses" : "networks";
      const result = store.importIpamFromCSV(csvText, type, state);
      if (!result.ok) {
        showDialogError(t(result.errorKey || "ipamErrEmptyCsv"));
        return false;
      }

      if (type === "networks") {
        (result.records || []).forEach(r => {
          r.addressSpaceId = data.addressSpaceId || (spaces[0]?.id || "sp-corp");
          state.ipam_networks.push(r);
        });
      } else {
        (result.records || []).forEach(r => {
          state.ipam_addresses.push(r);
        });
      }

      save(); renderCurrent();
      toast(t("ipamToastImportSuccess", { imported: result.importedCount, skipped: result.skippedCount }), "success");
      return true;
    });

    setTimeout(() => {
      const typeSel = document.getElementById("ipamImportTypeSelect");
      const spaceWrap = document.getElementById("ipamImportSpaceWrap");
      const netWrap = document.getElementById("ipamImportNetWrap");
      const fileInp = document.getElementById("ipamCsvFileInput");
      const txtArea = document.getElementById("ipamCsvTextArea");

      if (typeSel && spaceWrap && netWrap) {
        typeSel.onchange = () => {
          const isNet = typeSel.value === "networks";
          spaceWrap.hidden = !isNet;
          netWrap.hidden = isNet;
          if (txtArea) {
            txtArea.placeholder = isNet
              ? "name,cidr,vlanId,gateway,dhcpStart,dhcpEnd,description\nServers,10.0.1.0/24,10,10.0.1.1,10.0.1.50,10.0.1.200,Production Servers"
              : "ip,hostname,status,mac,description\n192.168.10.15,srv-dc01,Assigned,00:1A:2B:3C:4D:5E,Domain Controller";
          }
        };
      }

      if (fileInp && txtArea) {
        fileInp.onchange = (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => { txtArea.value = String(reader.result); };
          reader.readAsText(file);
        };
      }
    }, 40);
  }

  function importJSON(file, inputEl) {
    if (!file) return;
    if (file.size > store.MAX_IMPORT_BYTES) {
      if (inputEl) inputEl.value = "";
      toast(t("toastFileTooLarge"), "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (inputEl) inputEl.value = "";
      const result = store.validateImportJsonText(String(reader.result));
      if (!result.ok) { toast(t(result.errorKey), "error"); return; }
      confirmAction(t("confirmRestore"), () => {
        store.createAutoBackup(state);
        state = result.state;
        save(); applyPreferences(); renderNav(); renderCurrent();
        toast(t("toastBackupRestored"), "success");
      }, false);
    };
    reader.onerror = () => {
      if (inputEl) inputEl.value = "";
      toast(t("toastBackupInvalid"), "error");
    };
    reader.readAsText(file);
  }

  // ==================== GLOBAL SEARCH ====================
  function hideSearchResults() {
    const box = document.getElementById("globalSearchResults");
    if (box) box.hidden = true;
  }

  function executeSearchResult(item) {
    hideSearchResults();
    document.getElementById("globalSearch").value = "";
    if (item.month) openMonths.add(item.month);
    if (item.toolkitTab) toolkitState.tab = item.toolkitTab;
    if (item.route === "toolkit" && item.toolkitTab === "cli" && item.filter) filters.cliSearch = item.filter;
    if (item.route === "tasks" && item.filter) filters.taskSearch = item.filter;
    if (item.route === "notes" && item.filter) filters.noteSearch = item.filter;
    if (item.route === "notes" && item.subjectId) filters.noteSubject = item.subjectId;
    if (item.route === "resources" && item.filter) filters.resourceSearch = item.filter;
    if (location.hash.replace("#", "") === item.route) renderCurrent();
    else location.hash = item.route;
    if (item.labId) {
      const lab = state.labs.find(l => l.id === item.labId);
      if (lab) setTimeout(() => openLabGuide(lab), 40);
    }
  }

  function renderSearchDropdown(term) {
    const box = document.getElementById("globalSearchResults");
    if (!box) return;
    if (!term.trim()) { box.hidden = true; currentSearchResults = []; return; }
    currentSearchResults = domain.collectSearchResults(state, root.InfraData, navItems, t, monthTitle, i18n.translations.en, term);
    box.innerHTML = currentSearchResults.length
      ? currentSearchResults.map((item, idx) => `<button type="button" class="search-result-item" data-search-idx="${idx}"><span>${esc(item.label)}</span><span class="search-result-type">${esc(item.type)}</span></button>`).join("")
      : `<div class="search-empty">${esc(t("noSearchMatches"))}</div>`;
    box.hidden = false;
  }

  function openMobileDrawer() {
    document.getElementById("sidebar")?.classList.add("mobile-open");
    document.getElementById("sidebarOverlay")?.classList.add("open");
  }

  function closeMobileDrawer() {
    document.getElementById("sidebar")?.classList.remove("mobile-open");
    document.getElementById("sidebarOverlay")?.classList.remove("open");
  }

  // ==================== EVENT LISTENERS ====================
  document.addEventListener("change", (event) => {
    const el = event.target;
    const simViews = views?._simViews;
    if (simViews) {
      if (el.dataset.simAction === "switch-terminal-device") {
        simViews.uiState.activeTerminalDeviceId = el.value;
        renderCurrent();
        return;
      }
      if (el.dataset.simAction === "freelab-switch-device") {
        simViews.uiState.freeLabSelectedDeviceId = el.value;
        renderCurrent();
        return;
      }
      if (el.dataset.simAction === "learn-switch-device") {
        simViews.uiState.learnSelectedDeviceId = el.value;
        simViews.uiState.activeTerminalDeviceId = el.value;
        renderCurrent();
        return;
      }
      if (el.dataset.simAction === "switch-split-device") {
        simViews.uiState.splitSecondaryDevId = el.value;
        renderCurrent();
        return;
      }
      if (el.dataset.simAction === "switch-learn-lesson") {
        const lessonId = el.value || el.dataset.lessonId;
        if (lessonId) {
          simViews.uiState.activeLearnLessonId = lessonId;
          simViews.uiState.learnVerificationResult = null;
          simViews.uiState.learnQuizResult = null;
          location.hash = "learn?id=" + encodeURIComponent(lessonId);
          renderCurrent();
        }
        return;
      }
      if (el.dataset.simFilter) {
        simViews.uiState.missionFilters[el.dataset.simFilter] = el.value;
        renderCurrent();
        return;
      }
    }

    if (el && el.dataset && el.dataset.autoToggleVm) {
      const vmId = el.dataset.autoToggleVm;
      if (!automationState.selectedVms) automationState.selectedVms = [];
      const idx = automationState.selectedVms.indexOf(vmId);
      if (idx >= 0) automationState.selectedVms.splice(idx, 1);
      else automationState.selectedVms.push(vmId);
      renderCurrent();
      return;
    }

    if (el && el.id === "workspaceSelect") {
      state.activeWorkspaceId = el.value;
      save();
      renderCurrent();
      toast(t("workspaceSwitched"), "info");
      return;
    }
    if (el && el.id === "sdMissionSelect") {
      servicedeskState.activeMissionId = el.value;
      servicedeskState.selectedOptionIndex = null;
      servicedeskState.lastResult = null;
      renderCurrent();
      return;
    }
    if (el && el.name === "sdDiagnosticChoice") {
      servicedeskState.selectedOptionIndex = Number(el.value);
      return;
    }
    if (el.matches("[data-toggle-task]")) {
      const task = state.tasks.find(item => item.id === el.dataset.toggleTask);
      if (task) {
        task.status = el.checked ? "Completed" : "Pending";
        if (el.checked) root.InfraApp?.audio?.playCheckTick?.();
        save(); renderCurrent();
        toast(task.status === "Completed" ? t("toastTaskDone") : t("toastTaskReopened"), "success");
      }
      return;
    }
    if (el.matches("[data-roadmap-month]")) {
      const month = Number(el.dataset.roadmapMonth);
      const list = new Set(state.roadmapChecks[month] || []);
      if (el.checked) {
        list.add(el.dataset.roadmapKey);
        root.InfraApp?.audio?.playCheckTick?.();
      } else {
        list.delete(el.dataset.roadmapKey);
      }
      state.roadmapChecks[month] = [...list];
      save(); renderCurrent(); return;
    }
    if (el.matches("[data-toggle-readiness]")) {
      const idx = Number(el.dataset.toggleReadiness);
      if (idx >= 0 && idx < 4) {
        state.labReadiness[idx] = el.checked;
        if (el.checked) root.InfraApp?.audio?.playCheckTick?.();
        save(); renderCurrent();
      }
      return;
    }
    if (el.matches("[data-lab-check-id]")) {
      const lab = state.labs.find(l => l.id === el.dataset.labCheckId);
      const idx = Number(el.dataset.labCheckIdx);
      if (lab) {
        const set = new Set(lab.checkedItems || []);
        if (el.checked) {
          set.add(idx);
          root.InfraApp?.audio?.playCheckTick?.();
        } else {
          set.delete(idx);
        }
        lab.checkedItems = [...set].sort((a, b) => a - b);
        el.closest(".check-item")?.classList.toggle("checked", el.checked);
        save(); renderCurrent();
      }
      return;
    }
    if (el.id === "subnetCidrInput") {
      toolkitState.subnetCidr = Number(el.value);
      const body = document.getElementById("toolkitBody");
      if (body) body.innerHTML = views.subnetCalc();
      return;
    }
    if (el.id === "studyCategorySelect") {
      toolkitState.studyCategory = el.value;
      Object.assign(toolkitState, { fcIndex: 0, fcFlipped: false, quizIndex: 0, quizScore: 0, quizSelected: null, quizFinished: false });
      const body = document.getElementById("toolkitBody");
      if (body) body.innerHTML = views.studyDeck();
      return;
    }
    if (el.id === "cliSearch" || el.id === "cliPlatform") {
      filters.cliSearch = document.getElementById("cliSearch")?.value || "";
      filters.cliPlatform = document.getElementById("cliPlatform")?.value || "";
      const grid = document.getElementById("cliGrid");
      if (grid) grid.innerHTML = views.cliCards();
      return;
    }
    if (el.id === "projectStatusInput") {
      const progInput = document.getElementById("projectProgressInput");
      if (progInput) {
        if (el.value === "Completed") progInput.value = "100";
        else if (el.value === "Not started") progInput.value = "0";
        else if (el.value === "In progress" && (Number(progInput.value) === 0 || Number(progInput.value) === 100)) progInput.value = "25";
      }
      return;
    }
    if (el.id === "certStatusInput") {
      const readInput = document.getElementById("certReadinessInput");
      if (readInput) {
        if (el.value === "Completed") readInput.value = "100";
        else if (el.value === "Not started") readInput.value = "0";
        else if (el.value === "Ready" && Number(readInput.value) < 80) readInput.value = "85";
      }
      return;
    }
    if (el.id === "restoreFile") { importJSON(el.files[0], el); return; }
    if (["taskSearch", "taskStatus", "taskCategory"].includes(el.id)) {
      filters.taskSearch = document.getElementById("taskSearch")?.value || "";
      filters.taskStatus = document.getElementById("taskStatus")?.value || "";
      filters.taskCategory = document.getElementById("taskCategory")?.value || "";
      const list = document.getElementById("taskList");
      if (list) list.innerHTML = views.taskList();
      return;
    }
    if (["noteSearch", "noteCategory", "noteSubject"].includes(el.id)) {
      filters.noteSearch = document.getElementById("noteSearch")?.value || "";
      filters.noteCategory = document.getElementById("noteCategory")?.value || "";
      filters.noteSubject = document.getElementById("noteSubject")?.value || "";
      const grid = document.getElementById("noteGrid");
      if (grid) grid.innerHTML = views.noteCards();
      return;
    }
    if (el.id === "notionAutoSyncToggle") {
      notionCtrl.toggleAutoSync(el.checked);
      return;
    }
    if (["resourceSearch", "resourceCategory", "resourceMonth", "resourceLevel"].includes(el.id)) {
      filters.resourceSearch = document.getElementById("resourceSearch")?.value || "";
      filters.resourceCategory = document.getElementById("resourceCategory")?.value || "";
      filters.resourceMonth = document.getElementById("resourceMonth")?.value || "";
      filters.resourceLevel = document.getElementById("resourceLevel")?.value || "";
      const grid = document.getElementById("resourceGrid");
      if (grid) grid.innerHTML = views.resourceCards();
      return;
    }
    if (["ipamSpaceFilter", "ipamVlanFilter", "ipamNetworkFilter", "ipamStatusFilter", "ipamTypeFilter"].includes(el.id)) {
      if (document.getElementById("ipamSpaceFilter")) ipamState.spaceFilter = document.getElementById("ipamSpaceFilter").value;
      if (document.getElementById("ipamVlanFilter")) ipamState.vlanFilter = document.getElementById("ipamVlanFilter").value;
      if (document.getElementById("ipamNetworkFilter")) ipamState.netFilter = document.getElementById("ipamNetworkFilter").value;
      if (document.getElementById("ipamStatusFilter")) ipamState.statusFilter = document.getElementById("ipamStatusFilter").value;
      if (document.getElementById("ipamTypeFilter")) ipamState.typeFilter = document.getElementById("ipamTypeFilter").value;
      renderCurrent();
      return;
    }
    if (el.id === "ipamIpv6Prefix") {
      ipamState.ipv6Prefix = Number(el.value);
      renderCurrent();
      return;
    }
    if (el.id === "cmdbRackSelect") {
      cmdbState.selectedRackId = el.value;
      renderCurrent();
      return;
    }
    if (el.id === "cmdbDependencyAssetSelect") {
      cmdbState.selectedAssetId = el.value;
      renderCurrent();
      return;
    }
    if (["cmdbTypeFilter", "cmdbStatusFilter", "cmdbRackFilter"].includes(el.id)) {
      if (document.getElementById("cmdbTypeFilter")) cmdbState.typeFilter = document.getElementById("cmdbTypeFilter").value;
      if (document.getElementById("cmdbStatusFilter")) cmdbState.statusFilter = document.getElementById("cmdbStatusFilter").value;
      if (document.getElementById("cmdbRackFilter")) cmdbState.rackFilter = document.getElementById("cmdbRackFilter").value;
      renderCurrent();
      return;
    }
  });

  document.addEventListener("input", (event) => {
    const el = event.target;
    if (el.id === "aiPromptInput") { aiCtrl.state.draft = el.value; return; }
    if (el.id === "globalSearch") { renderSearchDropdown(el.value); return; }
    if (el.id === "ipamSearchInput") {
      ipamState.search = el.value;
      renderCurrent();
      return;
    }
    if (el.id === "ipamAllocParentInput") {
      ipamState.allocParent = el.value.trim();
      renderCurrent();
      return;
    }
    if (el.id === "ipamIpv6Input") {
      ipamState.ipv6Ip = el.value.trim();
      renderCurrent();
      return;
    }
    if (el.id === "ipamEui64MacInput") {
      ipamState.eui64Mac = el.value.trim();
      renderCurrent();
      return;
    }
    if (el.id === "cmdbSearchInput") {
      cmdbState.search = el.value;
      renderCurrent();
      return;
    }
    if (el.id === "subnetIpInput") {
      toolkitState.subnetIp = el.value;
      const out = document.getElementById("subnetOutput");
      if (out) {
        const temp = document.createElement("div");
        temp.innerHTML = views.subnetCalc();
        const freshOut = temp.querySelector("#subnetOutput");
        if (freshOut) out.innerHTML = freshOut.innerHTML;
      }
      return;
    }
    if (el.id === "projectProgressInput") {
      const statusInput = document.getElementById("projectStatusInput");
      if (statusInput) {
        const val = Number(el.value);
        if (val >= 100) statusInput.value = "Completed";
        else if (val <= 0) statusInput.value = "Not started";
        else statusInput.value = "In progress";
      }
      return;
    }
    if (el.id === "certReadinessInput") {
      const statusInput = document.getElementById("certStatusInput");
      if (statusInput) {
        const val = Number(el.value);
        if (val >= 100) statusInput.value = "Completed";
        else if (val <= 0) statusInput.value = "Not started";
        else if (statusInput.value === "Not started" || statusInput.value === "Completed") statusInput.value = "In progress";
      }
      return;
    }
    if (["taskSearch", "noteSearch", "resourceSearch", "cliSearch"].includes(el.id)) {
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });

  function downloadTextFile(content, filename, mimeType = "text/plain") {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handleSimulatorAction(el, event) {
    const action = el.dataset.simAction;
    const simViews = views?._simViews;
    if (!simViews) return;
    const uiState = simViews.uiState;
    const sim = state.simulator;
    const SimModels = root.InfraApp.Simulator;
    const SimData = root.InfraApp.Simulator;
    const SimEngines = root.InfraApp.Simulator;

    if (action === "start-mission" || action === "open-mission") {
      uiState.activeMissionId = el.dataset.missionId;
      uiState.missionHintIndex = 0;
      location.hash = "simulator-missions";
      renderCurrent();
      return;
    }
    if (action === "close-active-mission") {
      uiState.activeMissionId = null;
      renderCurrent();
      return;
    }
    if (action === "validate-mission") {
      const missionId = el.dataset.missionId;
      const mission = (SimData.MISSIONS || []).find(m => m.id === missionId);
      if (mission && sim.activeMissionSession) {
        const simState = SimModels.SimulationState.fromJSON(sim.activeMissionSession.simState);
        const results = SimEngines.ValidationEngine.validateMission(mission, simState);
        uiState.missionTaskResults[missionId] = results;
        const allPassed = (mission.tasks || []).every(t => results[t.id]);
        if (allPassed) {
          root.InfraApp?.audio?.playSuccessChime?.();
          toast(t("simAllPassed"), "success");
        } else {
          toast(t("simSomeFailed"), "info");
        }
        renderCurrent();
      }
      return;
    }
    if (action === "get-mission-hint") {
      uiState.missionHintIndex = (uiState.missionHintIndex || 0) + 1;
      renderCurrent();
      return;
    }
    if (action === "reset-mission-topology") {
      const missionId = el.dataset.missionId;
      const mission = (SimData.MISSIONS || []).find(m => m.id === missionId);
      if (mission) {
        const simState = SimModels.SimulationState.fromJSON(mission.initialTopology);
        sim.activeMissionSession = { missionId: mission.id, simState: simState.toJSON() };
        save();
        toast("Mission topology reset to initial state.", "info");
        renderCurrent();
      }
      return;
    }
    if (action === "claim-mission-reward") {
      const missionId = el.dataset.missionId;
      const mission = (SimData.MISSIONS || []).find(m => m.id === missionId);
      if (mission && sim.activeMissionSession) {
        const profile = new SimModels.PlayerProfile(sim.profile);
        const simState = SimModels.SimulationState.fromJSON(sim.activeMissionSession.simState);
        const res = SimEngines.ProgressionEngine.completeMission(profile, mission, simState, state);
        if (res.success) {
          root.InfraApp?.audio?.playSuccessChime?.();
          save();
          toast(t("simRewardClaimed", { xp: res.xpAwarded, coins: res.coinsAwarded }), "success");
          if (res.leveledUp) {
            toast(`🎉 LEVEL UP! You reached ${res.newLevel.titleEn}!`, "success");
          }
          renderCurrent();
        }
      }
      return;
    }
    if (action === "clear-terminal") {
      const devId = el.dataset.deviceId;
      if (devId) {
        uiState.terminalHistory[devId] = [];
        renderCurrent();
      }
      return;
    }
    if (action === "select-avatar") {
      const resolveFn = root.InfraApp?.Simulator?.resolveAvatar;
      let av = resolveFn ? resolveFn(el.dataset.avatar) : el.dataset.avatar;
      if (!av || typeof av !== "string" || av.length > 4 || av.includes("-") || av.includes("avatar")) {
        av = "👨‍💻";
      }
      sim.profile.avatar = av;
      sim.profile.avatarId = av;
      save();
      applyPreferences();
      toast("Avatar updated!", "success");
      renderCurrent();
      return;
    }
    if (action === "reset-simulator-profile") {
      if (confirm(t("simResetConfirm"))) {
        state.simulator = root.InfraApp.store.initialSimulatorState();
        save();
        toast("Simulator reset to factory defaults.", "info");
        renderCurrent();
      }
      return;
    }
    if (action === "select-topology-node") {
      if (uiState._justDraggedSimNode) return;
      const devId = el.dataset.deviceId;
      if (devId) {
        if (uiState.cablingMode) {
          const lab = uiState.freeLabTopology;
          if (!uiState.cablingSourceDeviceId) {
            uiState.cablingSourceDeviceId = devId;
            toast(t("simCablingSelectDst") || `Selected ${lab?.getDevice(devId)?.hostname || devId}. Click destination device.`, "info");
            renderCurrent();
            return;
          } else {
            const srcId = uiState.cablingSourceDeviceId;
            const dstId = devId;
            if (srcId === dstId) {
              toast(t("simCablingSelfError") || "Cannot cable a device to itself.", "warning");
              return;
            }
            if (lab) {
              const link = lab.addLink(srcId, dstId);
              if (link) {
                if (SimEngines.SpanningTreeEngine) SimEngines.SpanningTreeEngine.computeRstp(lab);
                if (SimEngines.OspfEngine) SimEngines.OspfEngine.computeRouting(lab);
                save();
                toast(t("simCablingConnected") || `Connected ${lab.getDevice(srcId)?.hostname} to ${lab.getDevice(dstId)?.hostname}! Link negotiated.`, "success");
              }
            }
            uiState.cablingMode = false;
            uiState.cablingSourceDeviceId = null;
            renderCurrent();
            return;
          }
        }

        if (routeName() === "learn") uiState.learnSelectedDeviceId = devId;
        else if (routeName() === "simulator-freelab") uiState.freeLabSelectedDeviceId = devId;
        else uiState.activeTerminalDeviceId = devId;
        renderCurrent();
      }
      return;
    }
    if (action === "open-wireshark") {
      uiState.activeWiresharkLinkId = el.dataset.linkId;
      uiState.activeWiresharkFrameNumber = 1;
      renderCurrent();
      return;
    }
    if (action === "close-wireshark") {
      uiState.activeWiresharkLinkId = null;
      renderCurrent();
      return;
    }
    if (action === "select-wireshark-frame") {
      uiState.activeWiresharkFrameNumber = Number(el.dataset.frameNumber) || 1;
      renderCurrent();
      return;
    }
    if (action === "apply-wireshark-filter") {
      const input = document.getElementById("simWiresharkFilterInput");
      uiState.wiresharkFilter = input ? input.value.trim().toLowerCase() : "";
      renderCurrent();
      return;
    }
    if (action === "clear-wireshark-capture") {
      const linkId = el.dataset.linkId;
      let activeState = null;
      if (uiState.activeMissionId && sim.activeMissionSession) {
        activeState = SimModels.SimulationState.fromJSON(sim.activeMissionSession.simState);
      } else {
        activeState = uiState.freeLabTopology;
      }
      const link = activeState?.links?.find(l => l.id === linkId);
      if (link) {
        link.capturedPackets = [];
        if (uiState.activeMissionId && sim.activeMissionSession) {
          sim.activeMissionSession.simState = activeState.toJSON();
        }
        save();
        toast("Packet capture buffer cleared.", "info");
        renderCurrent();
      }
      return;
    }
    if (action === "sniff-test-ping") {
      const linkId = el.dataset.linkId;
      let activeState = null;
      if (uiState.activeMissionId && sim.activeMissionSession) {
        activeState = SimModels.SimulationState.fromJSON(sim.activeMissionSession.simState);
      } else {
        activeState = uiState.freeLabTopology;
      }
      const link = activeState?.links?.find(l => l.id === linkId);
      if (link && activeState) {
        const srcDev = activeState.getDevice(link.source);
        const tgtDev = activeState.getDevice(link.target);
        if (srcDev && tgtDev) {
          const tgtIp = tgtDev.getPrimaryIp() || "10.0.0.2";
          SimEngines.ConnectivityEngine.ping(srcDev, tgtIp, activeState);
          if (uiState.activeMissionId && sim.activeMissionSession) {
            sim.activeMissionSession.simState = activeState.toJSON();
          }
          save();
          toast(`Captured ICMP Echo frames across ${srcDev.hostname} ↔ ${tgtDev.hostname}`, "success");
          renderCurrent();
        }
      }
      return;
    }
    if (action === "freelab-connect-cable") {
      uiState.cablingMode = !uiState.cablingMode;
      uiState.cablingSourceDeviceId = null;
      if (uiState.cablingMode) {
        toast(t("simCablingSelectSrc") || "Cabling Mode Active: Click source device on canvas.", "info");
      } else {
        toast(t("simCablingCancelled") || "Cabling mode cancelled.", "info");
      }
      renderCurrent();
      return;
    }
    if (action === "cancel-cabling") {
      uiState.cablingMode = false;
      uiState.cablingSourceDeviceId = null;
      renderCurrent();
      return;
    }
    if (action === "evaluate-firewall-packet") {
      const lab = uiState.freeLabTopology;
      const fwDev = lab?.deviceList?.find(d => d.type === "firewall");
      if (fwDev) {
        const srcIp = document.getElementById("fwTestSrc")?.value.trim() || "192.168.1.50";
        const dstIp = document.getElementById("fwTestDst")?.value.trim() || "8.8.8.8";
        const proto = document.getElementById("fwTestProto")?.value || "TCP";
        const port = Number(document.getElementById("fwTestPort")?.value) || 80;
        uiState.firewallTestResult = SimEngines.FirewallEvaluationEngine.evaluate(fwDev, srcIp, dstIp, proto, port);
        renderCurrent();
      }
      return;
    }
    if (action === "add-firewall-rule") {
      const name = prompt("Enter rule name:", "Allow-Custom-Port");
      if (name) {
        const lab = uiState.freeLabTopology;
        const fwDev = lab?.deviceList?.find(d => d.type === "firewall");
        if (fwDev) {
          fwDev.addFirewallRule(new SimModels.VirtualFirewallRule({
            id: "rule-" + Date.now(),
            name,
            action: "ALLOW",
            src: "0.0.0.0/0",
            dst: "0.0.0.0/0",
            protocol: "TCP",
            port: "8080"
          }));
          save();
          renderCurrent();
        }
      }
      return;
    }
    if (action === "move-rule-up" || action === "move-rule-down") {
      const idx = Number(el.dataset.ruleIdx);
      const lab = uiState.freeLabTopology;
      const fwDev = lab?.deviceList?.find(d => d.type === "firewall");
      if (fwDev) {
        const targetIdx = action === "move-rule-up" ? idx - 1 : idx + 1;
        if (targetIdx >= 0 && targetIdx < fwDev.firewallRules.length) {
          const tmp = fwDev.firewallRules[targetIdx];
          fwDev.firewallRules[targetIdx] = fwDev.firewallRules[idx];
          fwDev.firewallRules[idx] = tmp;
          save();
          renderCurrent();
        }
      }
      return;
    }
    if (action === "delete-rule") {
      const ruleId = el.dataset.ruleId;
      const lab = uiState.freeLabTopology;
      const fwDev = lab?.deviceList?.find(d => d.type === "firewall");
      if (fwDev) {
        fwDev.firewallRules = fwDev.firewallRules.filter(r => r.id !== ruleId);
        save();
        renderCurrent();
      }
      return;
    }
    if (action === "select-soc-incident") {
      uiState.activeSocIncidentId = el.dataset.incidentId;
      uiState.socTriageResult = null;
      renderCurrent();
      return;
    }
    if (action === "submit-soc-triage") {
      const incId = el.dataset.incidentId;
      const scen = (SimData.SOC_SCENARIOS || []).find(s => s.id === incId);
      const attackerIp = document.getElementById("socTriageAttackerIp")?.value.trim();
      const containAction = document.getElementById("socTriageAction")?.value;
      if (scen) {
        const isIpCorrect = !scen.expectedAttackerIp || attackerIp === scen.expectedAttackerIp;
        const isActionCorrect = containAction === "BLOCK_IP" || containAction === "ISOLATE_HOST" || containAction === scen.expectedAction;
        const success = isIpCorrect && isActionCorrect;
        uiState.socTriageResult = {
          success,
          message: success
            ? "Threat contained! Source IP isolated at boundary firewall. Alert triaged as TRUE POSITIVE."
            : "Review the raw SIEM logs. Look closely at repeat authentication failures and abnormal traffic bursts."
        };
        if (success) {
          const profile = new SimModels.PlayerProfile(sim.profile);
          profile.addXp(scen.xpReward || 200);
          profile.addCoins(50);
          sim.profile = profile.toJSON();
          save();
        }
        renderCurrent();
      }
      return;
    }
    if (action === "select-ctf-challenge") {
      uiState.activeCtfId = el.dataset.challengeId;
      uiState.ctfSubmissionResult = null;
      renderCurrent();
      return;
    }
    if (action === "ctf-run-hint") {
      const challengeId = el.dataset.challengeId;
      const challenges = SimData.CTF_CHALLENGES || [];
      const c = challenges.find(x => x.id === challengeId);
      if (c) {
        uiState.ctfTerminalHistory = uiState.ctfTerminalHistory || {};
        uiState.ctfTerminalHistory[c.id] = uiState.ctfTerminalHistory[c.id] || [];
        uiState.ctfTerminalHistory[c.id].push({
          input: `inspect --target ${c.targetHost}`,
          output: `[ARTIFACT INSPECTOR]\nTarget: ${c.targetHost} (${c.category})\nRecovered Config / Log Snippet:\n  auth_token=${c.flag}\nStatus: Flag exposed in cleartext artifact.`
        });
        renderCurrent();
      }
      return;
    }
    if (action === "cyber-apply-hardening" || action === "cyber-run-audit") {
      const target = el.dataset.target || "port-security";
      if (action === "cyber-apply-hardening") {
        uiState.cyberHardeningApplied = uiState.cyberHardeningApplied || {};
        uiState.cyberHardeningApplied[target] = true;
        toast(lang() === "ar" ? "تم تطبيق قواعد التحصين الأمني بنجاح" : `Hardening baseline applied for ${target}.`, "success");
      } else {
        const applied = Boolean(uiState.cyberHardeningApplied && uiState.cyberHardeningApplied[target]);
        uiState.cyberAuditResult = {
          target,
          passed: applied,
          message: applied
            ? (lang() === "ar" ? "نجح التدقيق الأمني: الإعدادات محصّنة بالكامل." : `Audit Passed: ${target} complies with enterprise hardening baseline.`)
            : (lang() === "ar" ? "تنبيه: يرجى تطبيق التحصين أولاً قبل التدقيق." : `Audit Warning: Apply ${target} hardening baseline first to remediate exposure.`)
        };
        if (applied) {
          sim.trainingHistory = sim.trainingHistory || [];
          sim.trainingHistory.push({ date: localIso(), title: `Cyber Hardening Audit: ${target}`, type: "CYBER", xp: 75, coins: 25 });
          save();
        }
      }
      renderCurrent();
      return;
    }
    if (action === "submit-ctf-flag") {
      const ctfId = el.dataset.challengeId;
      const chal = (SimData.CTF_CHALLENGES || []).find(c => c.id === ctfId);
      const inputFlag = document.getElementById("ctfFlagInput")?.value.trim();
      if (chal) {
        const success = inputFlag === chal.flag;
        uiState.ctfSubmissionResult = { success };
        if (success) {
          const profile = new SimModels.PlayerProfile(sim.profile);
          profile.addXp(250);
          profile.addCoins(100);
          sim.profile = profile.toJSON();
          sim.trainingHistory = sim.trainingHistory || [];
          sim.trainingHistory.push({ date: localIso(), title: chal.titleEn || chal.id, type: "CTF", xp: 250, coins: 100 });
          save();
          toast(t("simFlagSuccess"), "success");
        } else {
          toast(t("simFlagInvalid"), "error");
        }
        renderCurrent();
      }
      return;
    }
    if (action === "filter-achievements") {
      uiState.achievementFilter = el.dataset.filter;
      renderCurrent();
      return;
    }
    if (action === "toggle-zen-mode") {
      const active = document.body.classList.toggle("zen-lab-mode");
      toast(active
        ? (lang() === "ar" ? "وضع التركيز مفعل — اضغط Esc للخروج" : "Zen Lab Mode active — press Esc to exit")
        : (lang() === "ar" ? "تم إغلاق وضع التركيز" : "Exited Zen Lab Mode"), "info");
      return;
    }
    if (action === "freelab-add-device") {
      const defaultName = "Router-" + Math.floor(Math.random() * 900 + 100);
      openDialog(
        t("simAddDevice") || "Add Device",
        `<div class="form-grid">
          <div class="form-field full">
            <label for="freelabDevName">${esc(t("nodeName") || "Device Hostname")}</label>
            <input id="freelabDevName" class="form-control" type="text" required value="${esc(defaultName)}">
          </div>
          <div class="form-field full">
            <label for="freelabDevType">${esc(t("nodeType") || "Device Type")}</label>
            <select id="freelabDevType" class="form-select">
              <option value="router">Router (Cisco IOS)</option>
              <option value="switch_l2">Switch L2 (VLAN / STP)</option>
              <option value="switch_l3">Switch L3 (SVI / Routing)</option>
              <option value="firewall">Firewall (Stateful Policy)</option>
              <option value="server_win">Windows Server</option>
              <option value="server_linux">Linux Server</option>
              <option value="workstation_win">Workstation PC</option>
            </select>
          </div>
        </div>`,
        () => {
          const name = document.getElementById("freelabDevName")?.value.trim();
          const type = document.getElementById("freelabDevType")?.value || "router";
          if (!name) return false;
          const count = uiState.freeLabTopology.deviceList.length;
          const spawnX = 120 + ((count * 160) % 560);
          const spawnY = 100 + ((Math.floor(count / 3) * 120) % 220);
          uiState.freeLabTopology.addDevice(new SimModels.VirtualDevice({
            id: "dev-" + Date.now(),
            hostname: name,
            type,
            x: spawnX,
            y: spawnY
          }));
          save();
          renderCurrent();
          return true;
        },
        { saveLabel: t("add") || "Add" }
      );
      return;
    }
    if (action === "freelab-clear-lab") {
      if (confirm(t("confirm") + ": " + t("simClearLab") + "?")) {
        uiState.freeLabTopology = new SimModels.SimulationState();
        save();
        renderCurrent();
      }
      return;
    }
    if (action === "freelab-save-topology") {
      const name = prompt("Name this topology snapshot:", "Lab Topology " + localIso());
      if (name) {
        sim.customTopologies = sim.customTopologies || [];
        sim.customTopologies.push({
          id: "topo-" + Date.now(),
          name,
          date: localIso(),
          state: uiState.freeLabTopology.toJSON()
        });
        save();
        toast("Topology snapshot saved!", "success");
      }
      return;
    }
    if (action === "freelab-snapshot") {
      if (uiState.freeLabTopology) {
        uiState.freeLabSnapshot = uiState.freeLabTopology.toJSON();
        renderCurrent();
        toast(lang() === "ar" ? "تم حفظ لقطة الإعدادات بنجاح" : "Lab snapshot captured! You can rollback anytime.", "success");
      }
      return;
    }
    if (action === "freelab-rollback") {
      if (uiState.freeLabSnapshot) {
        uiState.freeLabTopology = SimModels.SimulationState.fromJSON(uiState.freeLabSnapshot);
        uiState.freeLabPacketTrace = null;
        renderCurrent();
        toast(lang() === "ar" ? "تم التراجع إلى آخر لقطة محفوظة" : "Rolled back to saved lab snapshot!", "info");
      }
      return;
    }
    if (action === "freelab-send-packet") {
      const srcDevId = document.getElementById("simTrafficSrc")?.value;
      const dstIp = document.getElementById("simTrafficDstIp")?.value.trim();
      uiState.freeLabTrafficSrc = srcDevId;
      uiState.freeLabTrafficDstIp = dstIp;
      const lab = uiState.freeLabTopology;
      const srcDev = lab?.getDevice(srcDevId);
      if (srcDev && dstIp) {
        const traceRes = SimEngines.ConnectivityEngine.ping(srcDev, dstIp, lab);
        uiState.freeLabPacketTrace = traceRes;
        uiState.animatingPacket = {
          srcDevId,
          dstIp,
          hops: traceRes.hops || [],
          success: traceRes.success,
          timestamp: Date.now()
        };
        if (traceRes.success) {
          root.InfraApp?.audio?.playCheckTick?.();
        } else {
          root.InfraApp?.audio?.playAlertTone?.();
        }
        renderCurrent();
        setTimeout(() => {
          uiState.animatingPacket = null;
          renderCurrent();
        }, 2400);
      }
      return;
    }
    if (action === "freelab-export-json") {
      const lab = uiState.freeLabTopology;
      if (!lab) { toast("No active topology to export", "warning"); return; }
      const json = JSON.stringify(lab.toJSON(), null, 2);
      downloadTextFile(json, `topology-${lab.name || "freelab"}-${Date.now()}.json`, "application/json");
      toast(lang() === "ar" ? "تم تصدير هيكل الشبكة كملف JSON" : "Topology exported as JSON", "success");
      return;
    }
    if (action === "freelab-import-json") {
      const fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = ".json";
      fileInput.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (re) => {
          try {
            const data = JSON.parse(re.target.result);
            const SimModels = root.InfraApp.Simulator;
            uiState.freeLabTopology = SimModels.SimulationState.fromJSON(data);
            const devs = Object.values(uiState.freeLabTopology.devices || {});
            uiState.freeLabSelectedDeviceId = devs[0] ? devs[0].id : null;
            uiState.activeTerminalDeviceId = uiState.freeLabSelectedDeviceId;
            renderCurrent();
            toast(lang() === "ar" ? "تم استيراد هيكل الشبكة بنجاح!" : "Topology imported successfully!", "success");
          } catch (err) {
            toast("Failed to parse topology JSON: " + err.message, "error");
          }
        };
        reader.readAsText(file);
      };
      fileInput.click();
      return;
    }
    if (action === "load-preset-lab") {
      const presetKey = el.dataset.preset || "vlan-trunk";
      const SimData = root.InfraApp.Simulator;
      const SimModels = root.InfraApp.Simulator;
      const presetData = SimData.PRESET_TOPOLOGIES?.[presetKey];

      if (presetData) {
        const newSimState = new SimModels.SimulationState({
          mode: "free_lab",
          name: presetData.name
        });

        (presetData.devices || []).forEach(d => {
          newSimState.addDevice(new SimModels.VirtualDevice(d));
        });

        (presetData.links || []).forEach(l => {
          newSimState.addLink(l.source, l.target, {
            id: l.id,
            sourceInterface: l.sourceInterface,
            targetInterface: l.targetInterface,
            cableType: l.cableType || "straight"
          });
        });

        uiState.freeLabTopology = newSimState;
        uiState.freeLabSelectedDeviceId = (presetData.devices && presetData.devices[0]) ? presetData.devices[0].id : null;
        uiState.activeTerminalDeviceId = uiState.freeLabSelectedDeviceId;
        toast(lang() === "ar" ? `تم تحميل نموذج المختبر: ${presetData.nameAr || presetData.name}` : `Loaded lab blueprint: ${presetData.name}`, "success");
      }
      location.hash = "simulator-freelab";
      renderCurrent();
      return;
    }
    if (action === "open-win-server-cli" || action === "open-linux-server-cli") {
      location.hash = "simulator-freelab";
      renderCurrent();
      return;
    }
    if (action === "export-sim-history-md") {
      const history = sim.trainingHistory || [];
      const lines = [
        "# InfraPath Pro — Simulator Transcript",
        `Generated: ${localIso()}`,
        `Learner Rank: ${sim.profile.rankTitle} (Level ${sim.profile.level})`,
        `Total XP: ${sim.profile.totalXp} | Coins: ${sim.profile.coins}`,
        "",
        "## Training History",
        "| Date | Activity | Type | XP | Coins |",
        "| --- | --- | --- | --- | --- |"
      ];
      history.forEach(h => {
        lines.push(`| ${h.date || "-"} | ${h.title || "-"} | ${h.type || "LAB"} | ${h.xp || 0} | ${h.coins || 0} |`);
      });
      downloadTextFile(lines.join("\n"), "simulator-transcript.md", "text/markdown");
      toast("Transcript exported as Markdown", "success");
      return;
    }
    if (action === "export-sim-history-json") {
      downloadTextFile(JSON.stringify(sim, null, 2), "simulator-data.json", "application/json");
      toast("Simulator data exported as JSON", "success");
      return;
    }
    if (action === "set-terminal-layout") {
      const layout = el.dataset.layout || "single";
      uiState.terminalLayout = layout;
      renderCurrent();
      return;
    }
    if (action === "switch-split-device") {
      uiState.splitSecondaryDevId = el.value;
      renderCurrent();
      return;
    }
    if (action === "toggle-broadcast-mode") {
      uiState.broadcastMode = !uiState.broadcastMode;
      renderCurrent();
      toast(uiState.broadcastMode ? (lang() === "ar" ? "تم تفعيل نمط البث للأجهزة المفتوحة" : "Broadcast mode enabled") : (lang() === "ar" ? "تم تعطيل نمط البث" : "Broadcast mode disabled"), "info");
      return;
    }
    if (action === "use-suggested-cmd") {
      const cmd = el.dataset.cmd;
      const targetInput = document.getElementById("simTerminalInput");
      if (targetInput && cmd) {
        targetInput.value = cmd;
        targetInput.focus();
      }
      return;
    }
    if (action === "export-terminal-session-md") {
      const devId = el.dataset.deviceId;
      const history = uiState.terminalHistory[devId] || [];
      const lines = [
        "# InfraPath Pro — Virtual Terminal Session Log",
        `Device ID: ${devId}`,
        `Exported: ${localIso()}`,
        `Total Commands Executed: ${history.length}`,
        "",
        "## Session Execution Transcript",
        ""
      ];
      if (history.length === 0) {
        lines.push("_No commands recorded in this terminal session._");
      } else {
        history.forEach((h, idx) => {
          lines.push(`### [${idx + 1}] \`${h.prompt || "#"} ${h.input}\``);
          lines.push("");
          if (h.output) {
            lines.push("```text");
            lines.push(h.output);
            lines.push("```");
            lines.push("");
          }
        });
      }
      downloadTextFile(lines.join("\n"), `terminal-session-${devId}-${Date.now()}.md`, "text/markdown");
      toast(lang() === "ar" ? "تم تصدير سجل الجلسة بنجاح" : "Terminal session exported as Markdown", "success");
      return;
    }
    if (action === "set-soc-tab") {
      uiState.socTab = el.dataset.tab || "incidents";
      renderCurrent();
      return;
    }
    if (action === "select-mitre-technique") {
      uiState.mitreSelectedTechniqueId = el.dataset.techniqueId;
      renderCurrent();
      return;
    }
    if (action === "run-siem-correlation") {
      const SimData = root.InfraApp.Simulator;
      const SimEngines = root.InfraApp.Simulator;
      const scenarios = SimData.SOC_SCENARIOS || [];
      const events = scenarios.flatMap(sc => (sc.evidenceLogs || sc.logs || []).map(log => ({
        eventId: log.includes("4625") ? 4625 : log.includes("4740") ? 4740 : 550,
        category: sc.category || "Authentication",
        raw: log,
        sourceIp: sc.sourceIp || "185.220.101.5",
        destIp: sc.destIp || "192.168.1.105",
        timestamp: new Date().toISOString()
      })));
      if (SimEngines.SiemEngine) {
        uiState.siemCorrelationAlerts = SimEngines.SiemEngine.correlateEvents(events);
        toast(lang() === "ar" ? `اكتمل تحليل SIEM: تم رصد ${uiState.siemCorrelationAlerts.length} تنبيهات ترابط` : `SIEM correlation complete: ${uiState.siemCorrelationAlerts.length} threat alerts triggered`, "warning");
      }
      renderCurrent();
      return;
    }
    if (action === "switch-learn-lesson") {
      const lessonId = el.value || el.dataset.lessonId;
      if (lessonId) {
        uiState.activeLearnLessonId = lessonId;
        uiState.learnVerificationResult = null;
        uiState.learnQuizResult = null;
        location.hash = "learn?id=" + encodeURIComponent(lessonId);
        renderCurrent();
      }
      return;
    }
    if (action === "send-step-to-terminal") {
      const cmd = el.dataset.cmd;
      const devId = el.dataset.deviceId;
      if (devId) {
        uiState.activeTerminalDeviceId = devId;
        uiState.freeLabSelectedDeviceId = devId;
        uiState.learnSelectedDeviceId = devId;
      }
      renderCurrent();
      setTimeout(() => {
        const inputEl = document.getElementById("simTerminalInput");
        if (inputEl && cmd) {
          inputEl.value = cmd;
          inputEl.focus();
        }
      }, 15);
      toast(lang() === "ar" ? `تم تحميل الأمر إلى الطرفية (${devId || "الجهاز"})` : `Loaded command for ${devId || 'device'} into terminal.`, "info");
      return;
    }
    if (action === "verify-learn-lab") {
      const lessonId = el.dataset.lessonId || uiState.activeLearnLessonId;
      const lesson = (root.InfraData?.getLessonById ? root.InfraData.getLessonById(lessonId) : null);
      if (lesson && SimEngines.ValidationEngine) {
        const simState = uiState.learnLabTopology || uiState.freeLabTopology;
        const res = SimEngines.ValidationEngine.validateLessonLab(lesson, simState);
        uiState.learnVerificationResult = res;
        if (res.success || res.allPassed) {
          sim.trainingHistory = sim.trainingHistory || [];
          sim.trainingHistory.push({
            date: localIso(),
            title: `${lesson.month}.${lesson.week} ${lesson.titleEn || lesson.id}`,
            type: "LEARN",
            xp: 100,
            coins: 30
          });
          save();
          root.InfraApp?.audio?.playSuccessChime?.();
          toast(t("allChecksPassed") || "All lab checks passed!", "success");
        } else {
          root.InfraApp?.audio?.playAlertTone?.();
          toast(t("someChecksFailed") || "Some lab checks require attention.", "info");
        }
        renderCurrent();
      }
      return;
    }
  }

  document.addEventListener("click", (event) => {
    if (!event.target.closest("#globalSearchWrap")) hideSearchResults();
    if (!event.target.closest("#timerWrap")) timerCtrl.closePopover();

    const fcCard = event.target.closest("[data-fc-action='flip']");
    if (fcCard && fcCard.classList.contains("flashcard")) {
      toolkitState.fcFlipped = !toolkitState.fcFlipped;
      fcCard.classList.toggle("flipped", toolkitState.fcFlipped);
      return;
    }

    // Topology node selection
    const topoNodeEl = event.target.closest(".topology-node");
    if (topoNodeEl && topoNodeEl.dataset.nodeId) {
      if (justDraggedTopoNode) return;
      const cur = state.topologies[0] || { layoutData: { nodes: [], links: [] } };
      const node = (cur.layoutData.nodes || []).find(n => n.id === topoNodeEl.dataset.nodeId);
      if (node) {
        topoSelected = { type: "node", data: node };
        document.querySelectorAll(".topology-node").forEach(n => n.classList.remove("selected"));
        document.querySelectorAll(".topology-link").forEach(l => l.classList.remove("selected"));
        topoNodeEl.classList.add("selected");

        const otherNodes = (cur.layoutData.nodes || []).filter(n => n.id !== node.id);
        const connectedNeighborLinks = (cur.layoutData.links || []).filter(l => l.source === node.id || l.target === node.id);

        const propsEl = document.getElementById("topoSelectedProps");
        if (propsEl) {
          const typeIcon = node.type === "router" ? "🌐" : node.type === "switch" ? "🔀" : node.type === "firewall" ? "🛡️" : node.type === "server" ? "🖥️" : node.type === "ap" ? "📡" : "💻";
          propsEl.innerHTML = `
            <div style="display:flex;flex-direction:column;gap:12px">
              <div style="display:flex;align-items:center;gap:10px">
                <span style="font-size:24px">${typeIcon}</span>
                <div>
                  <div style="font-weight:800;font-size:15px">${esc(node.name)}</div>
                  <div class="task-meta">${esc(node.type.toUpperCase())} · <span class="pill pill-success" style="font-size:10px;padding:1px 6px">ONLINE</span></div>
                </div>
              </div>
              <div style="background:var(--surface-2);padding:10px;border-radius:6px;border:1px solid var(--border);font-size:12px">
                <div><strong>IP:</strong> <code>${esc(node.ip || "192.168.1.1")}</code></div>
                <div style="margin-top:4px"><strong>VLAN:</strong> ${esc(node.vlan || "Default (10)")}</div>
                <div style="margin-top:4px"><strong>Interfaces:</strong> ${connectedNeighborLinks.length} connected links</div>
              </div>

              <!-- Live Ping Simulator Box -->
              ${otherNodes.length > 0 ? `
                <div class="topo-ping-box" style="padding:10px;background:var(--surface-2);border-radius:6px;border:1px solid var(--border)">
                  <div style="font-weight:700;font-size:11.5px;margin-bottom:6px;display:flex;align-items:center;gap:5px">
                    <span>📡</span> <span>${esc(t("simulatePing"))}</span>
                  </div>
                  <div style="display:flex;gap:6px;margin-bottom:8px">
                    <select id="topoPingTargetSelect" style="flex:1;height:32px;font-size:11.5px">
                      ${otherNodes.map(o => `<option value="${esc(o.id)}">${esc(o.name)} (${esc(o.ip || o.type)})</option>`).join("")}
                    </select>
                    <button type="button" class="btn btn-primary btn-sm" data-action="topo-run-ping" data-src-id="${esc(node.id)}">${esc(t("runPing"))}</button>
                  </div>
                  <div id="topoPingConsole" style="background:var(--code-bg);color:var(--code-text);padding:8px;border-radius:6px;font-family:var(--font-mono);font-size:10.5px;min-height:50px;line-height:1.4;white-space:pre-wrap;display:none"></div>
                </div>
              ` : ""}

              <div style="display:flex;gap:8px;margin-top:4px">
                <button type="button" class="btn btn-secondary btn-sm" data-action="topo-edit-selected" data-node-id="${esc(node.id)}">Edit</button>
                <button type="button" class="btn btn-danger btn-sm" data-action="topo-delete-selected" data-node-id="${esc(node.id)}">Delete</button>
              </div>
            </div>
          `;
        }
      }
      return;
    }

    // Topology link selection
    const topoLinkWrapEl = event.target.closest(".topology-link-wrap") || event.target.closest(".topology-link") || event.target.closest(".topology-link-hit");
    if (topoLinkWrapEl) {
      const linkId = topoLinkWrapEl.dataset.linkId || topoLinkWrapEl.closest("[data-link-id]")?.dataset.linkId;
      if (linkId) {
        const cur = state.topologies[0] || { layoutData: { nodes: [], links: [] } };
        const link = (cur.layoutData.links || []).find(l => l.id === linkId);
        if (link) {
          topoSelected = { type: "link", data: link };
          document.querySelectorAll(".topology-node").forEach(n => n.classList.remove("selected"));
          document.querySelectorAll(".topology-link").forEach(l => l.classList.remove("selected"));
          const lineEl = document.querySelector(`[data-link-id="${link.id}"] .topology-link`);
          if (lineEl) lineEl.classList.add("selected");

          const srcNode = (cur.layoutData.nodes || []).find(n => n.id === link.source);
          const tgtNode = (cur.layoutData.nodes || []).find(n => n.id === link.target);
          const isDown = link.status === "down";

          const propsEl = document.getElementById("topoSelectedProps");
          if (propsEl) {
            propsEl.innerHTML = `
              <div style="display:flex;flex-direction:column;gap:12px">
                <div style="display:flex;align-items:center;gap:8px">
                  <span style="font-size:22px">🔌</span>
                  <div>
                    <div style="font-weight:800;font-size:14px">${esc(t("linkProperties"))}</div>
                    <div class="task-meta">${esc(srcNode?.name || "Dev1")} ↔ ${esc(tgtNode?.name || "Dev2")}</div>
                  </div>
                </div>
                <div style="background:var(--surface-2);padding:10px;border-radius:6px;border:1px solid var(--border);font-size:12px">
                  <div><strong>Status:</strong> <span class="pill ${isDown ? "pill-danger" : "pill-success"}">${isDown ? esc(t("linkDown")) : esc(t("linkUp"))}</span></div>
                  <div style="margin-top:4px"><strong>Endpoints:</strong> ${esc(srcNode?.name)} [${esc(link.sourceInterface || "eth0")}] ↔ ${esc(tgtNode?.name)} [${esc(link.targetInterface || "eth0")}]</div>
                  <div style="margin-top:4px"><strong>Speed:</strong> ${esc(link.speed || "1 Gbps")} · <strong>VLAN:</strong> ${esc(link.vlan || "Default")}</div>
                </div>
                <div style="display:flex;gap:8px;margin-top:4px">
                  <button type="button" class="btn ${isDown ? "btn-emerald" : "btn-secondary"} btn-sm" data-action="topo-toggle-link" data-link-id="${esc(link.id)}">
                    ${isDown ? "⚡ " + esc(t("linkUp")) : "⚠️ " + esc(t("toggleLinkState"))}
                  </button>
                  <button type="button" class="btn btn-danger btn-sm" data-action="topo-delete-link" data-link-id="${esc(link.id)}">Delete Link</button>
                </div>
              </div>
            `;
          }
        }
        return;
      }
    }

    const el = event.target.closest("button,a,[data-sim-action],[data-action]");
    if (!el) return;

    // Do NOT trigger click actions on <select> dropdowns; they must open natively and fire 'change'
    if (event.target.closest("select") || el.tagName === "SELECT") {
      return;
    }

    if (el.dataset.simAction) {
      handleSimulatorAction(el, event);
      return;
    }

    // Gemini AI Mentor
    if (el.id === "aiButton") { if (aiCtrl.state.open) aiCtrl.closeDrawer(); else aiCtrl.openDrawer(); return; }
    if (el.dataset.aiChip != null) {
      const prompt = document.getElementById("aiDrawer")?._quickPrompts?.[Number(el.dataset.aiChip)];
      if (prompt) {
        if (aiCtrl.canUseLive()) aiCtrl.sendMessage(prompt);
        else { aiCtrl.state.draft = prompt; aiCtrl.renderDrawer(); document.getElementById("aiPromptInput")?.focus(); }
      }
      return;
    }
    if (el.dataset.aiAction) {
      const a = el.dataset.aiAction;
      if (a === "close") aiCtrl.closeDrawer();
      else if (a === "new-chat") { Object.assign(aiCtrl.state, { messages: [], previousInteractionId: "", draft: "" }); aiCtrl.renderDrawer(); }
      else if (a === "open-settings") { aiCtrl.closeDrawer(); location.hash = "settings"; }
      else if (a === "send") aiCtrl.sendMessage();
      else if (a === "copy-web-prompt") {
        const val = document.getElementById("aiPromptInput")?.value || aiCtrl.state.draft;
        copyText(aiCtrl.buildWebPrompt(val));
        toast(t("aiWebPromptCopied"), "info");
      }
      return;
    }
    if (el.dataset.aiSaveNote != null) { aiCtrl.saveReplyAsNote(Number(el.dataset.aiSaveNote)); return; }
    if (el.dataset.aiSaveTask != null) { aiCtrl.saveReplyAsTask(Number(el.dataset.aiSaveTask)); return; }
    if (el.dataset.aiCopyMsg != null) { const m = aiCtrl.state.messages[Number(el.dataset.aiCopyMsg)]; if (m) copyText(m.text); return; }
    if (el.dataset.aiImportLab != null) {
      const m = aiCtrl.state.messages[Number(el.dataset.aiImportLab)];
      if (m && m.text) {
        try {
          const match = m.text.match(/\{[\s\S]*"devices"[\s\S]*\}/);
          if (match) {
            const parsed = JSON.parse(match[0]);
            const simViews = views?._simViews;
            if (simViews && root.InfraApp?.Simulator?.SimulationState) {
              simViews.uiState.freeLabTopology = root.InfraApp.Simulator.SimulationState.fromJSON(parsed);
              aiCtrl.closeDrawer();
              location.hash = "simulator-freelab";
              renderCurrent();
              toast(lang() === "ar" ? "تم تحميل المعمل في المعمل الحر!" : "AI Lab loaded into Free Lab!", "success");
              return;
            }
          }
        } catch (_) {}
        toast(lang() === "ar" ? "تعذر قراءة JSON الخاص بالمعمل" : "Could not parse Lab JSON from response.", "warning");
      }
      return;
    }

    // Timer
    if (el.id === "timerButton") { timerCtrl.togglePopover(); return; }
    if (el.dataset.timerPreset) { timerCtrl.selectPreset(el.dataset.timerPreset); return; }
    if (el.dataset.timerAction) { timerCtrl.handleAction(el.dataset.timerAction); return; }

    // Search
    if (el.dataset.searchIdx != null) { const item = currentSearchResults[Number(el.dataset.searchIdx)]; if (item) executeSearchResult(item); return; }

    // Toolkit
    if (el.dataset.toolkitTab) { toolkitState.tab = el.dataset.toolkitTab; renderCurrent(); return; }
    if (el.dataset.subnetSplit) { toolkitState.subnetSplit = Number(el.dataset.subnetSplit); const b = document.getElementById("toolkitBody"); if (b) b.innerHTML = views.subnetCalc(); return; }
    if (el.dataset.copyCli) { const c = (root.InfraData.cliReference || []).find(x => x.id === el.dataset.copyCli); if (c) copyText(c.command); return; }
    if (el.dataset.studyMode) { toolkitState.studyMode = el.dataset.studyMode; toolkitState.fcFlipped = false; const b = document.getElementById("toolkitBody"); if (b) b.innerHTML = views.studyDeck(); return; }
    if (el.dataset.fcAction) {
      const cards = filteredFlashcards();
      if (!cards.length) return;
      if (el.dataset.fcAction === "flip") { toolkitState.fcFlipped = !toolkitState.fcFlipped; document.querySelector(".flashcard")?.classList.toggle("flipped", toolkitState.fcFlipped); return; }
      if (el.dataset.fcAction === "next") { toolkitState.fcIndex = (toolkitState.fcIndex + 1) % cards.length; toolkitState.fcFlipped = false; }
      if (el.dataset.fcAction === "prev") { toolkitState.fcIndex = (toolkitState.fcIndex - 1 + cards.length) % cards.length; toolkitState.fcFlipped = false; }
      const b = document.getElementById("toolkitBody"); if (b) b.innerHTML = views.studyDeck(); return;
    }
    if (el.dataset.fcMark) {
      const cards = filteredFlashcards();
      const card = cards[toolkitState.fcIndex];
      if (card) {
        state.flashcardProgress[card.id] = el.dataset.fcMark;
        save();
        toolkitState.fcIndex = (toolkitState.fcIndex + 1) % cards.length;
        toolkitState.fcFlipped = false;
        const b = document.getElementById("toolkitBody"); if (b) b.innerHTML = views.studyDeck();
      }
      return;
    }
    if (el.dataset.quizAnswer != null) {
      if (toolkitState.quizSelected !== null) return;
      const qs = filteredQuizQuestions();
      const q = qs[toolkitState.quizIndex];
      if (!q) return;
      const choice = Number(el.dataset.quizAnswer);
      toolkitState.quizSelected = choice;
      if (choice === q.answer) toolkitState.quizScore += 1;
      const b = document.getElementById("toolkitBody"); if (b) b.innerHTML = views.studyDeck(); return;
    }
    if (el.dataset.quizAction) {
      const qs = filteredQuizQuestions();
      if (el.dataset.quizAction === "next") {
        if (toolkitState.quizIndex + 1 < qs.length) { toolkitState.quizIndex += 1; toolkitState.quizSelected = null; }
        else toolkitState.quizFinished = true;
      } else if (el.dataset.quizAction === "restart") {
        Object.assign(toolkitState, { quizIndex: 0, quizScore: 0, quizSelected: null, quizFinished: false });
      }
      const b = document.getElementById("toolkitBody"); if (b) b.innerHTML = views.studyDeck(); return;
    }

    // Notes helpers
    if (el.dataset.copyBlock != null) { const code = views.getActiveCodeBlock(Number(el.dataset.copyBlock)); if (code != null) copyText(code); return; }
    if (el.dataset.copyNote) { const n = state.notes.find(x => x.id === el.dataset.copyNote); if (n) copyText(n.content); return; }
    if (el.dataset.readNote) return openNoteReader(state.notes.find(n => n.id === el.dataset.readNote));
    if (el.dataset.exportNote) { const n = state.notes.find(x => x.id === el.dataset.exportNote); if (n) { store.exportNoteMarkdown(n); toast(t("toastMdExported"), "success"); } return; }

    // Roadmap & Lab Presets
    if (el.matches("[data-toggle-month]")) {
      const month = Number(el.dataset.toggleMonth);
      const card = el.closest(".month-card");
      const nowOpen = card.classList.toggle("open");
      el.setAttribute("aria-expanded", String(nowOpen));
      if (nowOpen) openMonths.add(month); else openMonths.delete(month);
      return;
    }
    if (el.dataset.selectPreset) { state.settings.labPreset = el.dataset.selectPreset; save(); renderCurrent(); return; }

    // CRUD triggers
    if (el.dataset.editTask) return addTask(state.tasks.find(item => item.id === el.dataset.editTask));
    if (el.dataset.deleteTask) return confirmAction(t("confirmDeleteTask"), () => { state.tasks = state.tasks.filter(item => item.id !== el.dataset.deleteTask); save(); renderCurrent(); toast(t("toastTaskDeleted"), "info"); });
    if (el.dataset.editProject) return addProject(state.projects.find(p => p.id === el.dataset.editProject));
    if (el.dataset.deleteProject) return confirmAction(t("confirmDeleteProject"), () => { state.projects = state.projects.filter(p => p.id !== el.dataset.deleteProject); save(); renderCurrent(); toast(t("toastProjectDeleted"), "info"); });
    if (el.dataset.openLab) return openLabGuide(state.labs.find(l => l.id === el.dataset.openLab));
    if (el.dataset.editLab) return addLab(state.labs.find(l => l.id === el.dataset.editLab));
    if (el.dataset.deleteLab) return confirmAction(t("confirmDeleteLab"), () => { state.labs = state.labs.filter(l => l.id !== el.dataset.deleteLab); save(); renderCurrent(); toast(t("toastLabDeleted"), "info"); });
    if (el.dataset.editNote) return addNote(state.notes.find(n => n.id === el.dataset.editNote));
    if (el.dataset.deleteNote) return confirmAction(t("confirmDeleteNote"), () => { state.notes = state.notes.filter(n => n.id !== el.dataset.deleteNote); save(); renderCurrent(); toast(t("toastNoteDeleted"), "info"); });
    if (el.dataset.editSubject) return addSubject((state.subjects || []).find(s => s.id === el.dataset.editSubject));
    if (el.dataset.deleteSubject) return confirmAction(t("confirmDeleteSubject"), () => {
      const sid = el.dataset.deleteSubject;
      state.subjects = (state.subjects || []).filter(s => s.id !== sid);
      state.notes.forEach(n => { if (n.subjectId === sid) n.subjectId = ""; });
      if (filters.noteSubject === sid) filters.noteSubject = "";
      save(); renderCurrent(); toast(t("toastSubjectDeleted"), "info");
    });
    if (el.dataset.filterSubject) {
      filters.noteSubject = filters.noteSubject === el.dataset.filterSubject ? "" : el.dataset.filterSubject;
      renderCurrent();
      return;
    }
    if (el.dataset.syncSubject) { notionCtrl.syncSubject(el.dataset.syncSubject); return; }
    if (el.dataset.syncNote) { notionCtrl.syncNote(el.dataset.syncNote); return; }
    if (el.dataset.editCert) return editCert(state.certifications.find(c => c.id === el.dataset.editCert));
    if (el.dataset.toggleResource) {
      const r = state.resources.find(item => item.id === el.dataset.toggleResource);
      if (r) { r.completed = !r.completed; save(); renderCurrent(); toast(r.completed ? t("toastResourceDone") : t("toastResourceUndone"), "success"); }
      return;
    }
    if (el.dataset.deleteResource) return confirmAction(t("confirmDeleteResource"), () => { state.resources = state.resources.filter(r => r.id !== el.dataset.deleteResource); save(); renderCurrent(); toast(t("toastResourceDeleted"), "info"); });

    // IPAM Actions & Sub-tabs
    if (el.dataset.ipamTab) {
      ipamState.tab = el.dataset.ipamTab;
      renderCurrent();
      return;
    }
    if (el.dataset.ipv6Preset) {
      ipamState.ipv6Prefix = Number(el.dataset.ipv6Preset);
      renderCurrent();
      return;
    }
    if (el.dataset.challengeDifficulty) {
      ipamState.challengeDifficulty = el.dataset.challengeDifficulty;
      ipamState.challengeActive = domain.generateSubnetChallenge(ipamState.challengeDifficulty);
      ipamState.challengeAnswered = false;
      ipamState.challengeSelected = "";
      ipamState.challengeResult = null;
      renderCurrent();
      return;
    }
    if (el.dataset.challengeNext) {
      ipamState.challengeActive = domain.generateSubnetChallenge(ipamState.challengeDifficulty);
      ipamState.challengeAnswered = false;
      ipamState.challengeSelected = "";
      ipamState.challengeResult = null;
      renderCurrent();
      return;
    }
    if (el.dataset.subnetAnswer) {
      if (!ipamState.challengeAnswered && ipamState.challengeActive) {
        ipamState.challengeAnswered = true;
        ipamState.challengeSelected = el.dataset.subnetAnswer;
        const res = domain.validateSubnetAnswer(ipamState.challengeActive, el.dataset.subnetAnswer);
        ipamState.challengeResult = res;
        if (res.correct) {
          ipamState.challengeScore = (ipamState.challengeScore || 0) + res.points;
          ipamState.challengeStreak = (ipamState.challengeStreak || 0) + 1;
        } else {
          ipamState.challengeStreak = 0;
        }
        renderCurrent();
      }
      return;
    }

    // CMDB Actions & Sub-tabs
    if (el.dataset.cmdbTab) {
      cmdbState.tab = el.dataset.cmdbTab;
      renderCurrent();
      return;
    }
    if (el.dataset.cmdbAction) {
      if (el.dataset.cmdbAction === "new-asset") addCmdbAsset();
      else if (el.dataset.cmdbAction === "new-rack") addCmdbRack();
      else if (el.dataset.cmdbAction === "mount-device") addCmdbAsset(null, el.dataset.rackId);
      return;
    }
    if (el.dataset.cmdbQuickMount) {
      addCmdbAsset(null, el.dataset.rackId, Number(el.dataset.cmdbQuickMount));
      return;
    }
    if (el.dataset.cmdbEditAsset) {
      const a = (state.cmdbAssets || []).find(x => x.id === el.dataset.cmdbEditAsset);
      if (a) addCmdbAsset(a);
      return;
    }
    if (el.dataset.cmdbDeleteAsset) {
      confirmAction(t("cmdbConfirmDelete"), () => {
        state.cmdbAssets = (state.cmdbAssets || []).filter(x => x.id !== el.dataset.cmdbDeleteAsset);
        state.cmdb_assets = state.cmdbAssets;
        save();
        renderCurrent();
        toast("Asset removed from CMDB", "info");
      });
      return;
    }
    if (el.dataset.cmdbImpact) {
      cmdbState.tab = "dependencies";
      cmdbState.selectedAssetId = el.dataset.cmdbImpact;
      renderCurrent();
      return;
    }
    const cmdbInspectEl = el.closest("[data-cmdb-inspect]");
    if (cmdbInspectEl) {
      const a = (state.cmdbAssets || []).find(x => x.id === cmdbInspectEl.dataset.cmdbInspect);
      if (a) {
        const tree = domain.buildCiDependencyTree(a.id, state.cmdbAssets || []);
        const inspectorBody = document.getElementById("cmdbCiInspectorBody");
        if (inspectorBody) {
          inspectorBody.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px">
              <div>
                <span class="pill pill-primary">${esc(a.type)}</span>
                <h3 style="font-size:16px;margin:6px 0 2px">${esc(a.name)}</h3>
                <span class="mono" style="font-size:12px;color:var(--cyan)">${esc(a.assetTag)}</span>
              </div>
              <span class="pill ${a.status === "Operational" ? "pill-success" : "pill-high"}">${esc(t(a.status) || a.status)}</span>
            </div>
            <table class="data-table" style="font-size:12px">
              <tr><td>Vendor / Model</td><td>${esc(a.vendor + " " + a.model)}</td></tr>
              <tr><td>Serial Number</td><td class="mono">${esc(a.serialNumber || "-")}</td></tr>
              <tr><td>Rack Position</td><td class="mono">Unit ${a.rackUnit} (${a.rackHeight}U) · ${a.powerWatts || 0}W</td></tr>
              <tr><td>IP Address</td><td class="mono">${esc(a.ipAddress || "-")}</td></tr>
              <tr><td>MAC Address</td><td class="mono">${esc(a.macAddress || "-")}</td></tr>
              <tr><td>Warranty Expiry</td><td class="mono">${esc(a.warrantyExpiry || "-")}</td></tr>
              <tr><td>Owner</td><td>${esc(a.owner || "-")}</td></tr>
              <tr><td>Impact Severity</td><td><span class="pill pill-sm ${tree.impactSeverity === "Critical" ? "pill-high" : "pill-info"}">${tree.impactSeverity} (${tree.impactCount} Downstream)</span></td></tr>
            </table>
            <div style="margin-top:12px;display:flex;gap:8px">
              <button type="button" class="btn btn-secondary btn-sm" data-cmdb-impact="${esc(a.id)}">⚡ Open Dependency Graph</button>
              <button type="button" class="btn btn-secondary btn-sm" data-cmdb-edit-asset="${esc(a.id)}">${esc(t("edit"))}</button>
            </div>
          `;
        }
      }
      return;
    }

    // Network Discovery Actions
    const sweepBtn = el.closest("#discoverySweepBtn");
    if (sweepBtn) {
      const cidrInput = document.getElementById("discoveryCidrInput");
      const simCheck = document.getElementById("discoverySimulateCheck");
      const cidr = cidrInput ? cidrInput.value.trim() : "192.168.10.0/24";
      const sim = simCheck ? simCheck.checked : false;
      discoveryState.cidr = cidr;
      discoveryState.simulate = sim;
      performPingSweep(cidr, sim);
      return;
    }
    if (el.dataset.discoveryAction === "port-scan") {
      performPortScan(el.dataset.ip, discoveryState.simulate);
      return;
    }
    if (el.dataset.discoveryAction === "close-port-scan") {
      discoveryState.activePortScan = null;
      renderCurrent();
      return;
    }
    if (el.dataset.discoveryAction === "import-ipam") {
      const ip = el.dataset.ip;
      const role = el.dataset.role || "Discovered Device";
      if (!state.ipamAddresses) state.ipamAddresses = [];
      if (!state.ipamAddresses.some(a => a.ip === ip)) {
        state.ipamAddresses.push({
          id: uid("ip"),
          ip,
          networkId: state.ipamNetworks?.[0]?.id || "",
          status: "Assigned",
          hostname: role.replace(/\s+/g, "-").toLowerCase(),
          deviceId: "",
          interfaceId: "eth0",
          mac: "",
          description: `Imported from Network Discovery (${role})`,
          date: localIso()
        });
        state.ipam_addresses = state.ipamAddresses;
        save();
        toast(t("discoveryImportSuccess").replace("{ip}", ip).replace("{target}", "IPAM"), "success");
      } else {
        toast(`IP ${ip} already exists in IPAM`, "info");
      }
      return;
    }
    if (el.dataset.discoveryAction === "import-cmdb") {
      const ip = el.dataset.ip;
      const role = el.dataset.role || "Discovered Asset";
      if (!state.cmdbAssets) state.cmdbAssets = [];
      if (!state.cmdbAssets.some(a => a.ipAddress === ip)) {
        state.cmdbAssets.push({
          id: uid("asset"),
          assetTag: `TAG-DISC-${Date.now().toString().slice(-4)}`,
          serialNumber: `SN-DISC-${Math.floor(100000 + Math.random() * 900000)}`,
          name: role,
          type: role.toLowerCase().includes("switch") ? "Switch" : role.toLowerCase().includes("router") ? "Router" : role.toLowerCase().includes("firewall") ? "Firewall" : "Server",
          status: "Operational",
          vendor: "Discovered Device",
          model: role,
          location: "Discovered Subnet",
          rackId: state.serverRacks?.[0]?.id || "",
          rackUnit: 1,
          rackHeight: 1,
          powerWatts: 150,
          ipAddress: ip,
          macAddress: "",
          owner: "IT Operations",
          purchaseDate: localIso(),
          warrantyExpiry: "",
          notes: "Zero-touch imported from automated network discovery sweep",
          dependencies: []
        });
        state.cmdb_assets = state.cmdbAssets;
        save();
        toast(t("discoveryImportSuccess").replace("{ip}", ip).replace("{target}", "CMDB"), "success");
      } else {
        toast(`Asset with IP ${ip} already exists in CMDB`, "info");
      }
      return;
    }
    if (el.dataset.discoveryCopy) {
      copyText(el.dataset.discoveryCopy);
      return;
    }

    // NOC Monitoring Actions
    if (el.dataset.nocAction === "toggle-auto") {
      nocState.isAutoPolling = !nocState.isAutoPolling;
      if (nocState.isAutoPolling) {
        pollNocTargets();
        if (!nocState.pollTimer) nocState.pollTimer = setInterval(pollNocTargets, 5000);
        toast(t("nocAutoPoll") + " active", "success");
      } else {
        if (nocState.pollTimer) { clearInterval(nocState.pollTimer); nocState.pollTimer = null; }
        toast(t("nocAutoPoll") + " paused", "info");
      }
      renderCurrent();
      return;
    }
    if (el.dataset.nocAction === "poll-now") {
      pollNocTargets();
      toast(t("nocPollNow"), "info");
      return;
    }
    if (el.dataset.nocAction === "new-target") {
      addNocTarget();
      return;
    }
    if (el.dataset.nocDeleteTarget) {
      state.nocTargets = (state.nocTargets || []).filter(x => x.id !== el.dataset.nocDeleteTarget);
      state.noc_targets = state.nocTargets;
      save();
      renderCurrent();
      toast("Target removed from monitoring", "info");
      return;
    }
    if (el.dataset.nocAction === "ack-incident") {
      const inc = (state.nocIncidents || []).find(x => x.id === el.dataset.incId);
      if (inc) {
        inc.status = "resolved";
        state.noc_incidents = state.nocIncidents;
        save();
        renderCurrent();
        toast("Incident acknowledged and resolved", "success");
      }
      return;
    }

    if (el.dataset.ipamViewIps) {
      ipamState.tab = "addresses";
      ipamState.netFilter = el.dataset.ipamViewIps;
      renderCurrent();
      return;
    }
    if (el.dataset.ipamQuickAssign) {
      addIpamAddress(null, el.dataset.networkId, el.dataset.ipamQuickAssign);
      return;
    }
    if (el.dataset.ipamExport) {
      const expType = el.dataset.ipamExport;
      if (expType === "networks") store.exportIpamNetworksCSV(state);
      else if (expType === "addresses") store.exportIpamAddressesCSV(state);
      else if (expType === "json") store.exportIpamJSON(state);
      toast(t("copied"), "info");
      return;
    }
    if (el.dataset.ipamAction) {
      switch (el.dataset.ipamAction) {
        case "new-space": addIpamSpace(); break;
        case "new-vlan": addIpamVlan(); break;
        case "new-network": addIpamNetwork(); break;
        case "assign-ip": addIpamAddress(); break;
        case "new-device": addIpamDevice(); break;
        case "import-csv": openIpamImportCsv(); break;
      }
      return;
    }
    if (el.dataset.ipamEditSpace) return addIpamSpace(state.ipam_spaces.find(s => s.id === el.dataset.ipamEditSpace));
    if (el.dataset.ipamDeleteSpace) return confirmAction(t("ipamConfirmDelete"), () => {
      state.ipam_spaces = state.ipam_spaces.filter(s => s.id !== el.dataset.ipamDeleteSpace);
      save(); renderCurrent(); toast(t("ipamToastSpaceDeleted"), "info");
    });
    if (el.dataset.ipamEditVlan) return addIpamVlan(state.ipam_vlans.find(v => v.id === el.dataset.ipamEditVlan));
    if (el.dataset.ipamDeleteVlan) return confirmAction(t("ipamConfirmDelete"), () => {
      state.ipam_vlans = state.ipam_vlans.filter(v => v.id !== el.dataset.ipamDeleteVlan);
      save(); renderCurrent(); toast(t("ipamToastVlanDeleted"), "info");
    });
    if (el.dataset.ipamEditNetwork) return addIpamNetwork(state.ipam_networks.find(n => n.id === el.dataset.ipamEditNetwork));
    if (el.dataset.ipamDeleteNetwork) return confirmAction(t("ipamConfirmDelete"), () => {
      state.ipam_networks = state.ipam_networks.filter(n => n.id !== el.dataset.ipamDeleteNetwork);
      save(); renderCurrent(); toast(t("ipamToastNetworkDeleted"), "info");
    });
    if (el.dataset.ipamEditAddress) return addIpamAddress(state.ipam_addresses.find(a => a.id === el.dataset.ipamEditAddress));
    if (el.dataset.ipamReleaseAddress) return confirmAction(t("ipamConfirmDelete"), () => {
      state.ipam_addresses = state.ipam_addresses.filter(a => a.id !== el.dataset.ipamReleaseAddress);
      save(); renderCurrent(); toast(t("ipamToastIpReleased"), "info");
    });
    if (el.dataset.ipamEditDevice) return addIpamDevice(state.ipam_devices.find(d => d.id === el.dataset.ipamEditDevice));
    if (el.dataset.ipamDeleteDevice) return confirmAction(t("ipamConfirmDelete"), () => {
      state.ipam_devices = state.ipam_devices.filter(d => d.id !== el.dataset.ipamDeleteDevice);
      save(); renderCurrent(); toast(t("ipamToastDeviceDeleted"), "info");
    });

    // Firewall Actions & Tabs
    if (el.dataset.fwTab) {
      firewallState.tab = el.dataset.fwTab;
      renderCurrent();
      return;
    }
    if (el.dataset.fwAction === "new-rule") {
      addFirewallRule();
      return;
    }
    if (el.dataset.fwEditRule) {
      const r = (state.firewallRules || []).find(x => x.id === el.dataset.fwEditRule);
      if (r) addFirewallRule(r);
      return;
    }
    if (el.dataset.fwDeleteRule) {
      state.firewallRules = (state.firewallRules || []).filter(x => x.id !== el.dataset.fwDeleteRule);
      state.firewall_rules = state.firewallRules;
      save();
      renderCurrent();
      toast("Firewall rule removed", "info");
      return;
    }
    if (el.dataset.fwToggleRule) {
      const r = (state.firewallRules || []).find(x => x.id === el.dataset.fwToggleRule);
      if (r) {
        r.enabled = r.enabled === false;
        state.firewall_rules = state.firewallRules;
        save();
        renderCurrent();
        toast(`Rule ${r.enabled ? "enabled" : "disabled"}`, "info");
      }
      return;
    }
    if (el.dataset.fwMoveRule) {
      const idx = Number(el.dataset.ruleIdx);
      const dir = el.dataset.fwMoveRule;
      const targetIdx = dir === "up" ? idx - 1 : idx + 1;
      if (targetIdx >= 0 && targetIdx < (state.firewallRules || []).length) {
        const temp = state.firewallRules[idx];
        state.firewallRules[idx] = state.firewallRules[targetIdx];
        state.firewallRules[targetIdx] = temp;
        state.firewall_rules = state.firewallRules;
        save();
        renderCurrent();
      }
      return;
    }
    if (el.dataset.fwAction === "eval-packet") {
      const srcIp = document.getElementById("fwTestSrcIp") ? document.getElementById("fwTestSrcIp").value.trim() : "192.168.10.50";
      const dstIp = document.getElementById("fwTestDstIp") ? document.getElementById("fwTestDstIp").value.trim() : "10.10.30.10";
      const proto = document.getElementById("fwTestProto") ? document.getElementById("fwTestProto").value : "TCP";
      const dstPort = document.getElementById("fwTestDstPort") ? Number(document.getElementById("fwTestDstPort").value) : 443;
      firewallState.testSrcIp = srcIp;
      firewallState.testDstIp = dstIp;
      firewallState.testProto = proto;
      firewallState.testDstPort = dstPort;
      firewallState.testResult = domain.simulateFirewallDecision({ srcIp, dstIp, protocol: proto, dstPort }, state.firewallRules || []);
      renderCurrent();
      toast("Packet evaluation complete", "success");
      return;
    }
    if (el.dataset.fwAction === "load-sample-config") {
      const sample = `hostname Edge-R1\n!\nenable secret 9 $9$XyZ1234567890abcdef\nservice password-encryption\n!\naaa new-model\naaa authentication login default local\n!\nno ip http server\nip http secure-server\nip ssh version 2\n!\nntp server 10.10.10.1\nlogging host 10.10.10.50\n!\nbanner motd ^C Authorized Access Only. Violators Will Be Prosecuted. ^C\n!\nip access-list standard VTY-ADMIN\n permit 10.10.10.0 0.0.0.255\n!\nline vty 0 4\n transport input ssh\n access-class VTY-ADMIN in\n login local\n!\nend`;
      firewallState.auditConfigText = sample;
      const inputEl = document.getElementById("fwConfigInput");
      if (inputEl) inputEl.value = sample;
      renderCurrent();
      toast("Sample Cisco IOS config loaded", "info");
      return;
    }
    if (el.dataset.fwAction === "run-audit") {
      const inputEl = document.getElementById("fwConfigInput");
      const cfgText = inputEl ? inputEl.value : (firewallState.auditConfigText || "");
      firewallState.auditConfigText = cfgText;
      firewallState.auditResult = domain.auditDeviceConfig(cfgText, "cisco_ios");
      renderCurrent();
      toast(`Security audit complete · Score: ${firewallState.auditResult.score}/100`, "success");
      return;
    }

    // Automation & ThinkPad P50 Lab Actions
    if (el.dataset.autoTab) {
      automationState.tab = el.dataset.autoTab;
      renderCurrent();
      return;
    }
    if (el.dataset.autoToggleVm) {
      const vmId = el.dataset.autoToggleVm;
      if (!automationState.selectedVms) automationState.selectedVms = [];
      const idx = automationState.selectedVms.indexOf(vmId);
      if (idx >= 0) automationState.selectedVms.splice(idx, 1);
      else automationState.selectedVms.push(vmId);
      renderCurrent();
      return;
    }
    if (el.dataset.autoAction === "preset-baseline") {
      automationState.selectedVms = ["dc-primary", "firewall-vm", "linux-server"];
      renderCurrent();
      toast("Loaded recommended baseline lab (5 GB)", "info");
      return;
    }
    if (el.dataset.autoAction === "clear-vms") {
      automationState.selectedVms = [];
      renderCurrent();
      return;
    }
    if (el.dataset.autoCatFilter !== undefined) {
      automationState.catalogFilter = el.dataset.autoCatFilter;
      const allScripts = (root.InfraData && root.InfraData.automationScripts) || [];
      const filteredScripts = allScripts.filter(s => !automationState.catalogFilter || s.category === automationState.catalogFilter);
      if (filteredScripts.length && !filteredScripts.some(s => s.id === automationState.activeScriptId)) {
        automationState.activeScriptId = filteredScripts[0].id;
      }
      renderCurrent();
      return;
    }
    if (el.dataset.autoSelectScript) {
      automationState.activeScriptId = el.dataset.autoSelectScript;
      renderCurrent();
      return;
    }
    if (el.dataset.autoCopyActive) {
      const scr = ((root.InfraData && root.InfraData.automationScripts) || []).find(s => s.id === el.dataset.autoCopyActive);
      if (scr) copyText(scr.code);
      return;
    }
    const copyScriptBtn = el.closest("[data-auto-copy-script]");
    if (copyScriptBtn) {
      const scriptOutput = document.getElementById("autoScriptOutput");
      if (scriptOutput) copyText(scriptOutput.textContent);
      return;
    }
    const downloadScriptBtn = el.closest("[data-auto-download-script]");
    if (downloadScriptBtn) {
      const scriptOutput = document.getElementById("autoScriptOutput");
      const content = scriptOutput ? scriptOutput.textContent : "";
      const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "Setup-HyperVLab.ps1";
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast("Setup-HyperVLab.ps1 downloaded", "success");
      return;
    }

    if (el.dataset.action === "copy-runbook") {
      const rbId = el.dataset.runbookId;
      const rb = (root.InfraData?.engineeringRunbooks || []).find(r => r.id === rbId);
      if (rb) {
        let md = `# ${rb.title}\n**Category:** ${rb.category} | **Severity:** ${rb.severity} | **Target:** ${rb.targetSystems} | **Est:** ${rb.estimatedMinutes}m\n\n${rb.summary}\n\n## Standard Operating Procedure Steps\n\n`;
        rb.steps.forEach(s => {
          md += `### Step ${s.stepNum}: ${s.title}\n\`\`\`bash\n${s.command}\n\`\`\`\n- **Verification:** ${s.validation}\n\n`;
        });
        copyText(md);
        toast(`Runbook "${rb.title}" copied to clipboard as Markdown`, "success");
      }
      return;
    }

    // Service Desk & Troubleshooting Missions
    if (el.dataset.sdTab) {
      servicedeskState.tab = el.dataset.sdTab;
      renderCurrent();
      return;
    }
    if (el.dataset.servicedeskResolve) {
      const ticketId = el.dataset.servicedeskResolve;
      const tItem = (state.servicedeskTickets || []).find(item => item.id === ticketId);
      if (tItem) {
        tItem.status = "Resolved";
        tItem.resolvedAt = localIso();
        state.servicedesk_tickets = state.servicedeskTickets;
        save();
        toast(`Ticket ${tItem.number} resolved successfully`, "success");
        renderCurrent();
      }
      return;
    }
    if (el.dataset.action === "open-add-servicedesk-ticket") {
      addServicedeskTicket();
      return;
    }
    if (el.dataset.action === "delete-servicedesk-ticket") {
      const ticketId = el.dataset.id;
      if (confirm(t("confirmDelete") || "Are you sure you want to delete this ticket?")) {
        state.servicedeskTickets = (state.servicedeskTickets || []).filter(item => item.id !== ticketId);
        state.servicedesk_tickets = state.servicedeskTickets;
        save();
        toast("Ticket deleted", "info");
        renderCurrent();
      }
      return;
    }
    if (el.dataset.servicedeskGradeMission) {
      const missionId = el.dataset.servicedeskGradeMission;
      const missions = domain.REAL_WORLD_TROUBLE_TICKETS || [];
      const mission = missions.find(m => m.id === missionId);
      if (!mission) return;
      if (servicedeskState.selectedOptionIndex === null || servicedeskState.selectedOptionIndex === undefined || Number.isNaN(Number(servicedeskState.selectedOptionIndex))) {
        toast("Please select a Root Cause diagnosis", "warning");
        return;
      }
      const result = domain.evaluateTroubleTicketSolution(mission.id, servicedeskState.selectedOptionIndex);
      servicedeskState.lastResult = result;
      if (result.isCorrect) {
        if (!state.troubleTicketProgress) state.troubleTicketProgress = {};
        if (!state.troubleTicketProgress[mission.id]?.solved) {
          state.troubleTicketProgress[mission.id] = { solved: true, solvedAt: localIso() };
          if (!state.simulator) state.simulator = { profile: { xp: 0 } };
          if (!state.simulator.profile) state.simulator.profile = { xp: 0 };
          state.simulator.profile.xp = (state.simulator.profile.xp || 0) + result.xpReward;
          save();
          toast(`🎉 Mission Resolved! +${result.xpReward} XP`, "success");
        }
        root.InfraApp?.audio?.playSuccessChime?.();
      } else {
        toast("Root Cause diagnosis incorrect. Review logs and retry.", "danger");
      }
      renderCurrent();
      return;
    }
    if (el.dataset.servicedeskAiDiagnose) {
      const missionId = el.dataset.servicedeskAiDiagnose;
      const missions = domain.REAL_WORLD_TROUBLE_TICKETS || [];
      const mission = missions.find(m => m.id === missionId);
      if (mission) {
        const prompt = `Act as an expert Senior Infrastructure & Network Troubleshooting Engineer. Analyze this active outage incident:\n\n**Incident:** ${mission.title}\n**Category:** ${mission.category}\n**Symptoms:** ${mission.symptom}\n\n**Diagnostic CLI Logs:**\n\`\`\`text\n${mission.logs || ""}\n\`\`\`\n\nProvide a systematic 4-step diagnostic root-cause analysis (RCA), explain the exact mechanism of failure, and provide the exact commands to restore service.`;
        if (typeof aiCtrl.openWithPrompt === "function") {
          aiCtrl.openWithPrompt(prompt);
        } else {
          aiCtrl.openDrawer();
          const inputEl = document.getElementById("aiPromptInput");
          if (inputEl) inputEl.value = prompt;
        }
      }
      return;
    }

    // Daily NOC Challenge answer
    if (el.dataset.dailyNocChoice != null) {
      const chosen = Number(el.dataset.dailyNocChoice);
      const ans = Number(el.dataset.dailyNocAns);
      if (chosen === ans) {
        const today = localIso();
        if (state.dailyChallengeCompletedDate !== today) {
          state.dailyChallengeCompletedDate = today;
          const profile = new root.InfraApp.Simulator.PlayerProfile(state.simulator.profile);
          profile.addXp(50);
          profile.addCoins(15);
          state.simulator.profile = profile.toJSON();
          state.simulator.trainingHistory = state.simulator.trainingHistory || [];
          state.simulator.trainingHistory.push({ date: today, title: "Daily 5-Min NOC Challenge", type: "NOC", xp: 50, coins: 15 });
          save();
        }
        root.InfraApp?.audio?.playSuccessChime?.();
        toast(lang() === "ar" ? "إجابة صحيحة! +50 XP" : "Correct diagnosis! +50 XP awarded.", "success");
        renderCurrent();
      } else {
        root.InfraApp?.audio?.playAlertTone?.();
        toast(lang() === "ar" ? "إجابة غير دقيقة، راجع التحدي وحاول مجدداً" : "Not quite — review the network symptoms and try again.", "warning");
      }
      return;
    }

    // Exam choice selection
    if (el.dataset.choiceIdx != null) {
      const session = root.InfraApp.activeExamSession;
      if (session) {
        session.selectAnswer(Number(el.dataset.choiceIdx));
        renderCurrent();
      }
      return;
    }

    // Named actions
    switch (el.dataset.action) {
      // Topology actions
      case "topo-run-ping": {
        const srcId = el.dataset.srcId;
        const targetSelect = document.getElementById("topoPingTargetSelect");
        const dstId = targetSelect ? targetSelect.value : null;
        if (srcId && dstId) {
          runTopoPingSimulation(srcId, dstId);
        }
        break;
      }
      case "topo-toggle-link": {
        const linkId = el.dataset.linkId;
        const cur = state.topologies[0] || { layoutData: { nodes: [], links: [] } };
        const link = (cur.layoutData.links || []).find(l => l.id === linkId);
        if (link) {
          link.status = link.status === "down" ? "up" : "down";
          save();
          renderCurrent();
          root.InfraApp?.audio?.playCheckTick?.();
          toast(link.status === "down" ? "Link toggled DOWN (Traffic severed)" : "Link restored UP (Traffic flowing)", link.status === "down" ? "warning" : "success");
        }
        break;
      }
      case "topo-delete-link": {
        const linkId = el.dataset.linkId;
        confirmAction(t("confirmDelete"), () => {
          const cur = state.topologies[0] || { layoutData: { nodes: [], links: [] } };
          cur.layoutData.links = (cur.layoutData.links || []).filter(l => l.id !== linkId);
          save();
          renderCurrent();
          toast("Link deleted", "info");
        });
        break;
      }
      case "topo-add-node": addTopoNodeDialog(); break;
      case "topo-add-link": addTopoLinkDialog(); break;
      case "topo-export": exportTopo(); break;
      case "topo-clear":
        confirmAction(t("confirmClearTopology"), () => {
          const cur = state.topologies[0] || { layoutData: { nodes: [], links: [] } };
          cur.layoutData.nodes = [];
          cur.layoutData.links = [];
          save(); renderCurrent(); toast("Topology cleared", "info");
        });
        break;
      case "topo-save":
        save();
        fetch("/api/topology", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(state.topologies[0] || {})
        }).then(() => toast(t("topologySaved"), "success")).catch(() => toast(t("topologySaved"), "success"));
        break;
      case "place-ipam-device":
        placeIpamDeviceOnTopo(el.dataset.deviceId);
        break;
      case "topo-zoom-in": {
        topoZoom = Math.min(2.5, topoZoom * 1.2);
        const grp = document.getElementById("topoTransformGroup");
        if (grp) grp.setAttribute("transform", `translate(${topoPan.x}, ${topoPan.y}) scale(${topoZoom})`);
        break;
      }
      case "topo-zoom-out": {
        topoZoom = Math.max(0.4, topoZoom * 0.8);
        const grp = document.getElementById("topoTransformGroup");
        if (grp) grp.setAttribute("transform", `translate(${topoPan.x}, ${topoPan.y}) scale(${topoZoom})`);
        break;
      }
      case "topo-zoom-reset": {
        topoZoom = 1.0; topoPan = { x: 0, y: 0 };
        const grp = document.getElementById("topoTransformGroup");
        if (grp) grp.setAttribute("transform", "translate(0, 0) scale(1)");
        break;
      }
      case "topo-edit-selected": {
        const cur = state.topologies[0] || { layoutData: { nodes: [], links: [] } };
        const node = (cur.layoutData.nodes || []).find(n => n.id === el.dataset.nodeId);
        if (node) addTopoNodeDialog(node);
        break;
      }
      case "topo-delete-selected": {
        const nodeId = el.dataset.nodeId;
        confirmAction(t("confirmDelete"), () => {
          const cur = state.topologies[0] || { layoutData: { nodes: [], links: [] } };
          cur.layoutData.nodes = (cur.layoutData.nodes || []).filter(n => n.id !== nodeId);
          cur.layoutData.links = (cur.layoutData.links || []).filter(l => l.source !== nodeId && l.target !== nodeId);
          save(); renderCurrent(); toast(t("nodeDeleted"), "info");
        });
        break;
      }

      // Exam actions
      case "start-exam":
        startExam(el.dataset.examKey || (el.dataset.exam === "nse4" ? "NSE4" : "CCNA"), el.dataset.mode || "study");
        break;
      case "exam-select-opt": {
        const session = root.InfraApp.activeExamSession;
        if (session && el.dataset.optionIdx != null) {
          session.selectAnswer(Number(el.dataset.optionIdx));
          renderCurrent();
        }
        break;
      }
      case "exam-prev": {
        const session = root.InfraApp.activeExamSession;
        if (session) { session.prevQuestion(); renderCurrent(); }
        break;
      }
      case "exam-next": {
        const session = root.InfraApp.activeExamSession;
        if (session) { session.nextQuestion(); renderCurrent(); }
        break;
      }
      case "exam-toggle-flag":
      case "exam-flag": {
        const session = root.InfraApp.activeExamSession;
        if (session) { session.toggleFlag(); renderCurrent(); }
        break;
      }
      case "exam-jump": {
        const session = root.InfraApp.activeExamSession;
        if (session && el.dataset.idx != null) { session.goToQuestion(Number(el.dataset.idx)); renderCurrent(); }
        break;
      }
      case "exam-finish":
      case "exam-submit":
        confirmAction(t("confirmSubmitExam"), () => { finishExam(); });
        break;
      case "exam-restart": {
        const session = root.InfraApp.activeExamSession;
        if (session) startExam(session.examKey, session.mode);
        break;
      }
      case "exam-exit":
        exitExam();
        break;

      // SSH Verifier actions
      case "run-ssh-verify": {
        const host = document.getElementById("sshTargetHost")?.value.trim() || document.getElementById("sshHostInput")?.value.trim();
        const port = Number(document.getElementById("sshTargetPort")?.value || document.getElementById("sshPortInput")?.value) || 22;
        const device_type = document.getElementById("sshPlatform")?.value || document.getElementById("sshTypeSelect")?.value || "cisco_ios";
        const command = document.getElementById("sshCommand")?.value.trim() || document.getElementById("sshCommandInput")?.value.trim() || "show version";
        const expected = document.getElementById("sshExpected")?.value.trim() || "";
        const matchType = document.getElementById("sshMatchType")?.value || "contains";
        const simulate = Boolean(document.getElementById("sshSimulateToggle")?.checked);
        if (!host) { toast("Host IP required", "error"); break; }
        executeSshVerification({ host, port, device_type, command, expected, matchType, simulate });
        break;
      }
      case "ssh-add-device":
        addSshDeviceDialog();
        break;
      case "ssh-delete-device":
        confirmAction(t("confirmDelete"), () => {
          state.sshDevices = (state.sshDevices || []).filter(d => d.id !== el.dataset.deviceId);
          save(); renderCurrent(); toast(t("deviceDeleted"), "info");
        });
        break;
      case "ssh-load-profile": {
        const dev = (state.sshDevices || []).find(d => d.id === el.dataset.deviceId);
        if (dev) {
          const hostIn = document.getElementById("sshTargetHost") || document.getElementById("sshHostInput");
          const portIn = document.getElementById("sshTargetPort") || document.getElementById("sshPortInput");
          const userIn = document.getElementById("sshUserInput");
          const typeIn = document.getElementById("sshPlatform") || document.getElementById("sshTypeSelect");
          if (hostIn) hostIn.value = dev.host;
          if (portIn) portIn.value = dev.port || 22;
          if (userIn) userIn.value = dev.username || "";
          if (typeIn) typeIn.value = dev.deviceType || "cisco_ios";
          toast(`Loaded ${dev.name}`, "info");
        }
        break;
      }

      // Workspaces & Sync actions
      case "ws-create":
        createWorkspaceDialog();
        break;
      case "ws-switch":
        state.activeWorkspaceId = el.dataset.wsId;
        save();
        renderCurrent();
        toast(t("workspaceSwitched"), "info");
        break;
      case "ws-invite-member":
      case "ws-invite":
        inviteWorkspaceMemberDialog();
        break;
      case "sync-trigger-now":
        triggerSyncNow();
        break;
      case "open-mobile-menu": openMobileDrawer(); break;
      case "install-pwa": triggerPwaInstall(); break;
      case "add-task": addTask(); break;
      case "goto-tasks": location.hash = "tasks"; break;
      case "goto-planner": location.hash = "planner"; break;
      case "goto-roadmap": location.hash = "roadmap"; break;
      case "goto-projects": location.hash = "projects"; break;
      case "goto-toolkit": location.hash = "toolkit"; break;
      case "goto-quiz":
        toolkitState.tab = "study"; toolkitState.studyMode = "quiz";
        if (location.hash === "#toolkit") renderCurrent(); else location.hash = "toolkit";
        break;
      case "copy-subnet": {
        const res = domain.computeSubnet(toolkitState.subnetIp, toolkitState.subnetCidr);
        if (res) copyText(`Network: ${res.networkStr}/${res.prefix}\nMask: ${res.maskStr} (Wildcard: ${res.wildcardStr})\nUsable Range: ${res.firstHost} - ${res.lastHost} (${res.usable} hosts)\nBroadcast: ${res.broadcastStr}\nScope: ${res.scope}`);
        break;
      }
      case "add-flashcard": addFlashcardDialog(); break;
      case "add-project": addProject(); break;
      case "add-lab": addLab(); break;
      case "add-subject": addSubject(); break;
      case "add-note": addNote(); break;
      case "notion-connect": notionCtrl.connect(); break;
      case "notion-disconnect": confirmAction(t("notionConfirmDisconnect"), () => notionCtrl.disconnect()); break;
      case "notion-refresh-pages": notionCtrl.loadAvailablePages(false); break;
      case "notion-setup-workspace": {
        const sel = document.getElementById("notionParentPageSelect");
        const pageId = sel ? sel.value : "";
        const pageTitle = sel && sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex].text : "";
        notionCtrl.setupWorkspace(pageId, pageId ? pageTitle : "");
        break;
      }
      case "notion-sync-all": notionCtrl.syncAll(false); break;
      case "notion-retry-failed": notionCtrl.retryFailed(); break;
      case "copy-notion-redirect": copyText(notionCtrl.runtime.redirectUri); break;
      case "add-resource": addResource(); break;
      case "edit-planner": editPlanner(); break;
      case "edit-skills": editSkills(); break;
      case "export-json": store.exportJSON(state); toast(t("toastJsonExported"), "success"); break;
      case "export-csv": store.exportCSV(state); toast(t("toastCsvExported"), "success"); break;
      case "print": window.print(); break;
      case "import-json": document.getElementById("restoreFile")?.click(); break;
      case "export-portfolio": {
        const html = domain.generateEngineeringPortfolioHtml(state, { esc, localIso });
        store.downloadFile("InfraPath-Engineering-Portfolio-CV.html", html, "text/html;charset=utf-8");
        toast("Engineering Portfolio & CV exported successfully", "success");
        break;
      }
      case "restore-auto-slot": {
        const slot = Number(el.dataset.slot);
        confirmAction(`Restore state from Auto-Backup Slot #${slot}?`, () => {
          const restored = store.restoreAutoBackupSlot(slot);
          if (restored) {
            state = restored;
            save(); applyPreferences(); renderNav(); renderCurrent();
            toast(`State restored successfully from Slot #${slot}`, "success");
          }
        }, false);
        break;
      }
      case "restore-auto":
        confirmAction(t("confirmAutoRestore"), () => {
          const restored = store.restoreAutoBackup();
          if (restored) {
            state = restored;
            save(); applyPreferences(); renderNav(); renderCurrent();
            toast(t("toastAutoRestored"), "success");
          }
        }, false);
        break;
      case "reset-data":
        confirmAction(t("confirmReset"), () => {
          store.createAutoBackup(state);
          state = store.createInitialState();
          save(); applyPreferences(); renderNav(); renderCurrent();
          toast(t("toastDataReset"), "info");
        });
        break;
      case "save-settings":
        state.settings.language = document.getElementById("languageSetting").value === "ar" ? "ar" : "en";
        state.settings.theme = document.getElementById("themeSetting").value === "dark" ? "dark" : "light";
        state.settings.dailyHours = Math.max(1, Math.min(12, Number(document.getElementById("hoursSetting").value) || 2));
        save(); applyPreferences(); renderNav(); renderCurrent();
        toast(t("toastPrefsSaved"), "success");
        break;
      case "save-gemini": {
        const selModel = document.getElementById("geminiModelSetting")?.value;
        if (ALLOWED_GEMINI_MODELS.includes(selModel)) state.settings.geminiModel = selModel;
        store.setSessionApiKey(document.getElementById("geminiSessionKeyInput")?.value || "");
        save(); renderCurrent();
        if (aiCtrl.state.open) aiCtrl.renderDrawer();
        toast(t("toastPrefsSaved"), "success");
        break;
      }
      case "test-gemini": aiCtrl.checkStatus(true); break;
      case "copy-gem-prompt": copyText(aiCtrl.GEMINI_GEM_SYSTEM_PROMPT); toast(t("aiGemPromptCopied"), "success"); break;
      case "export-servicedesk-rca": {
        const tId = el.dataset.id;
        const ticket = (state.servicedeskTickets || []).find(x => x.id === tId);
        if (ticket) {
          const md = [
            `# Incident Post-Mortem & RCA Report — ${ticket.number || ticket.id}`,
            ``,
            `- **Title:** ${ticket.title}`,
            `- **Priority:** ${ticket.priority} | **Category:** ${ticket.category}`,
            `- **Affected System:** \`${ticket.affectedSystem || "N/A"}\``,
            `- **Assigned Engineer:** ${ticket.assignedTo || "InfraPath Engineer"}`,
            `- **Status:** ${ticket.status}`,
            `- **Created:** ${ticket.createdAt || localIso()} | **Resolved:** ${ticket.resolvedAt || localIso()}`,
            ``,
            `## Root Cause Analysis & Remediation`,
            ticket.resolutionNotes || ticket.description || "Verified connectivity, isolated fault domain, and restored service within SLA.",
            ``,
            `---`,
            `*Generated by InfraPath Pro Service Desk*`
          ].join("\n");
          downloadTextFile(md, `${(ticket.number || ticket.id).toLowerCase()}-postmortem.md`, "text/markdown");
          toast(lang() === "ar" ? "تم تصدير تقرير العطل (Post-Mortem)" : "Post-Mortem RCA report exported!", "success");
        }
        break;
      }
      case "check-pbq-drill": {
        const val = (document.getElementById("pbqAnswerInput")?.value || "").trim().toLowerCase();
        const expected = (el.dataset.pbqAns || "0.0.0.63").trim().toLowerCase();
        if (val && val === expected) {
          const profile = new root.InfraApp.Simulator.PlayerProfile(state.simulator.profile);
          profile.addXp(40);
          state.simulator.profile = profile.toJSON();
          save();
          root.InfraApp?.audio?.playSuccessChime?.();
          toast(lang() === "ar" ? `إجابة PBQ صحيحة! (${expected}) +40 XP` : `Correct PBQ answer! (${expected}) +40 XP`, "success");
        } else {
          root.InfraApp?.audio?.playAlertTone?.();
          toast(lang() === "ar" ? "إجابة غير صحيحة — راجع الحساب أو صيغة الأمر" : "Incorrect — double check your calculation or syntax.", "warning");
        }
        break;
      }
      case "next-pbq-drill": {
        root.InfraApp.pbqIndex = ((root.InfraApp.pbqIndex || 0) + 1) % 4;
        renderCurrent();
        break;
      }
    }
  });

  // Dialog form handling
  document.getElementById("dialogForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const cb = dialogCallback;
    if (!cb) { closeDialog(); return; }
    const ok = cb();
    if (ok !== false) closeDialog();
  });

  document.addEventListener("submit", (event) => {
    if (event.target && (event.target.id === "simTerminalForm" || event.target.id === "simTerminalForm-sec")) {
      event.preventDefault();
      const isSec = event.target.id === "simTerminalForm-sec";
      const inputEl = document.getElementById(isSec ? "simTerminalInput-sec" : "simTerminalInput");
      const cmdText = inputEl?.value.trim();
      if (!cmdText) return;
      const devId = event.target.dataset.deviceId;
      const simViews = views?._simViews;
      if (!simViews) return;
      const uiState = simViews.uiState;
      const SimModels = root.InfraApp.Simulator;
      const SimEngines = root.InfraApp.Simulator;

      const curRoute = routeName();
      let simState = null;
      if (curRoute === "learn") {
        simState = uiState.learnLabTopology || uiState.freeLabTopology;
      } else if (curRoute === "simulator-missions" && uiState.activeMissionId && state.simulator.activeMissionSession) {
        simState = SimModels.SimulationState.fromJSON(state.simulator.activeMissionSession.simState);
      } else {
        simState = uiState.freeLabTopology;
      }

      const devicesToExec = [];
      const primaryDev = simState?.getDevice(devId);
      if (primaryDev) devicesToExec.push(primaryDev);

      if (uiState.broadcastMode && uiState.terminalLayout === "dual") {
        const secId = uiState.splitSecondaryDevId;
        if (secId && secId !== devId) {
          const secDev = simState?.getDevice(secId);
          if (secDev) devicesToExec.push(secDev);
        }
      }

      devicesToExec.forEach(dev => {
        const prompt = dev.getPrompt ? dev.getPrompt() : `${dev.hostname}#`;
        const output = SimEngines.CommandInterpreter.execute(cmdText, dev, simState);
        uiState.terminalHistory[dev.id] = uiState.terminalHistory[dev.id] || [];
        uiState.terminalHistory[dev.id].push({ prompt, input: cmdText, output });
        state.simulator.profile.commandsRun = (state.simulator.profile.commandsRun || 0) + 1;
      });

      // Hook CLI ping / traceroute / tracert to network topology packet flight animation
      const lowCmd = cmdText.toLowerCase();
      if (lowCmd.startsWith("ping ") || lowCmd.startsWith("tracert ") || lowCmd.startsWith("traceroute ")) {
        const parts = cmdText.trim().split(/\s+/);
        const targetIp = parts[1];
        if (primaryDev && targetIp && SimEngines.ConnectivityEngine) {
          const traceRes = SimEngines.ConnectivityEngine.ping(primaryDev, targetIp, simState);
          uiState.animatingPacket = {
            srcDevId: primaryDev.id,
            dstIp: targetIp,
            hops: traceRes.hops || [],
            success: Boolean(traceRes.success),
            timestamp: Date.now()
          };
          if (traceRes.success) {
            root.InfraApp?.audio?.playCheckTick?.();
          } else {
            root.InfraApp?.audio?.playAlertTone?.();
          }
          setTimeout(() => {
            uiState.animatingPacket = null;
            renderCurrent();
          }, 2400);
        }
      }

      if (curRoute === "simulator-missions" && uiState.activeMissionId && state.simulator.activeMissionSession) {
        state.simulator.activeMissionSession.simState = simState.toJSON();
      }
      save();
      renderCurrent();

      setTimeout(() => {
        const inp = document.getElementById(isSec ? "simTerminalInput-sec" : "simTerminalInput");
        if (inp) inp.focus();
        const out = document.getElementById(isSec ? "simTerminalOutput-sec" : "simTerminalOutput");
        if (out) out.scrollTop = out.scrollHeight;
      }, 10);
      return;
    }

    if (event.target && event.target.id === "ctfTerminalForm") {
      event.preventDefault();
      const inputEl = document.getElementById("ctfTerminalInput");
      const cmdText = inputEl?.value.trim();
      if (!cmdText) return;
      const challengeId = event.target.dataset.challengeId;
      const simViews = views?._simViews;
      const SimData = root.InfraApp.Simulator;
      const c = (SimData?.CTF_CHALLENGES || []).find(x => x.id === challengeId);
      if (simViews && c) {
        const uiState = simViews.uiState;
        uiState.ctfTerminalHistory = uiState.ctfTerminalHistory || {};
        uiState.ctfTerminalHistory[c.id] = uiState.ctfTerminalHistory[c.id] || [];
        const low = cmdText.toLowerCase();
        let out = "";
        if (low === "help" || low === "?") {
          out = "Available recon commands: help, ls, cat config.bak, cat /var/log/auth.log, curl /api/users/profile?id=1, tcpdump, strings artifact.bin";
        } else if (low === "ls" || low.startsWith("ls ")) {
          out = "drwxr-xr-x  config.bak\n-rw-r--r--  /var/log/auth.log\n-rw-r--r--  capture.pcap\n-rwxr-xr-x  artifact.bin";
        } else if (low.includes("cat") || low.includes("curl") || low.includes("tcpdump") || low.includes("strings") || low.includes("ping")) {
          out = `[${c.targetHost}] Output:\n  Found exposed credential/flag: ${c.flag}`;
        } else {
          out = `Executed '${cmdText}' on ${c.targetHost}. Type 'help' or click 'Inspect Artifacts' for available recon commands.`;
        }
        uiState.ctfTerminalHistory[c.id].push({ input: cmdText, output: out });
        renderCurrent();
        setTimeout(() => {
          const inp = document.getElementById("ctfTerminalInput");
          if (inp) inp.focus();
          const outBox = document.getElementById("ctfTerminalOutput");
          if (outBox) outBox.scrollTop = outBox.scrollHeight;
        }, 10);
      }
      return;
    }

    if (event.target && event.target.id === "simLearnQuizForm") {
      event.preventDefault();
      const lessonId = event.target.dataset.lessonId;
      const lesson = (root.InfraData?.getLessonById ? root.InfraData.getLessonById(lessonId) : null);
      if (!lesson) return;
      const simViews = views?._simViews;
      if (!simViews) return;
      const uiState = simViews.uiState;

      const formData = new FormData(event.target);
      const answers = {};
      let score = 0;
      (lesson.knowledgeCheck || []).forEach((q, qIdx) => {
        const val = formData.get(`quiz_q_${qIdx}`);
        if (val != null) {
          const selectedIdx = Number(val);
          answers[qIdx] = selectedIdx;
          if (selectedIdx === q.correctIndex) {
            score++;
          }
        }
      });
      uiState.learnQuizAnswers = uiState.learnQuizAnswers || {};
      uiState.learnQuizAnswers[lesson.id] = answers;
      uiState.learnQuizResult = {
        checked: true,
        score: score,
        total: (lesson.knowledgeCheck || []).length,
        allCorrect: score === (lesson.knowledgeCheck || []).length
      };

      if (!state.simulator.profile.completedLessons) {
        state.simulator.profile.completedLessons = [];
      }
      if (score >= 2 && !state.simulator.profile.completedLessons.includes(lesson.id)) {
        state.simulator.profile.completedLessons.push(lesson.id);
        state.simulator.profile.totalXp = (Number(state.simulator.profile.totalXp) || 0) + 150;
        state.simulator.profile.availableCoins = (Number(state.simulator.profile.availableCoins) || 0) + 50;

        // Advance streak and study time
        const todayIso = localIso();
        state.studySessions[todayIso] = (Number(state.studySessions[todayIso]) || 0) + (lesson.estimatedMinutes || 35);

        save();
        toast(t("lessonCompletedToast", { xp: 150 }) || "Lesson completed! +150 XP awarded", "success");
      } else {
        toast(`Knowledge check graded: ${score} / ${(lesson.knowledgeCheck || []).length}`, "info");
      }
      renderCurrent();
      return;
    }

    if (event.target && event.target.id === "sshVerifyForm") {
      event.preventDefault();
      const host = document.getElementById("sshHostInput")?.value.trim();
      const port = Number(document.getElementById("sshPortInput")?.value) || 22;
      const device_type = document.getElementById("sshTypeSelect")?.value || "cisco_ios";
      const username = document.getElementById("sshUserInput")?.value.trim() || "";
      const password = document.getElementById("sshPasswordInput")?.value || "";
      const command = document.getElementById("sshCommandInput")?.value.trim() || "show version";

      if (!host) { toast("Host IP required", "error"); return; }
      executeSshVerification({ host, port, device_type, username, password, command });
    }
  });

  document.addEventListener("change", (event) => {
    const el = event.target.closest("[data-sim-action]");
    if (el) {
      handleSimulatorAction(el, event);
    }
  });
  document.getElementById("dialogClose").addEventListener("click", closeDialog);
  document.getElementById("dialogCancel").addEventListener("click", closeDialog);
  document.getElementById("appDialog").addEventListener("cancel", () => { dialogCallback = null; });

  // Shell controls
  document.getElementById("themeToggle").addEventListener("click", () => {
    state.settings.theme = state.settings.theme === "dark" ? "light" : "dark";
    save(); applyPreferences();
    if (routeName() === "settings") renderCurrent();
  });
  document.getElementById("soundToggle")?.addEventListener("click", () => {
    const isNowOn = root.InfraApp?.audio ? root.InfraApp.audio.toggleSound() : !(state.settings.soundEnabled !== false);
    state.settings.soundEnabled = isNowOn;
    save();
    applyPreferences();
    if (isNowOn && root.InfraApp?.audio?.playSuccessChime) {
      root.InfraApp.audio.playSuccessChime();
    }
    toast(isNowOn ? (lang() === "ar" ? "تم تفعيل الصوت" : "Sound Enabled") : (lang() === "ar" ? "تم كتم الصوت" : "Sound Muted"), "info");
  });
  document.getElementById("sidebarCollapse").addEventListener("click", () => {
    state.settings.sidebarCollapsed = !state.settings.sidebarCollapsed;
    save(); updateSidebarCollapseUI();
  });
  document.getElementById("mobileMenu").addEventListener("click", openMobileDrawer);
  document.getElementById("sidebarOverlay").addEventListener("click", closeMobileDrawer);
  document.getElementById("aiOverlay").addEventListener("click", () => aiCtrl.closeDrawer());
  document.getElementById("installAppBtn")?.addEventListener("click", triggerPwaInstall);
  document.getElementById("notificationButton").addEventListener("click", () => {
    const todayPending = state.tasks.filter(item => item.date === localIso() && item.status !== "Completed").length;
    toast(todayPending ? t("toastNotifPending", { count: todayPending }) : t("toastNotifClear"), "info");
  });
  document.getElementById("profileButton").addEventListener("click", () => { location.hash = "settings"; });

  document.getElementById("globalSearch").addEventListener("keydown", (event) => {
    if (event.key === "Escape") { hideSearchResults(); event.target.blur(); return; }
    if (event.key === "Enter") {
      event.preventDefault();
      const term = event.target.value.trim();
      if (!term) return;
      const matches = domain.collectSearchResults(state, root.InfraData, navItems, t, monthTitle, i18n.translations.en, term);
      if (matches.length) executeSearchResult(matches[0]);
      else toast(t("noSearchMatches"), "info");
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && document.body.classList.contains("zen-lab-mode")) {
      document.body.classList.remove("zen-lab-mode");
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      const quickRoutes = [
        { label: `⊞ ${t("dashboard")}`, hash: "dashboard" },
        { label: `⚡ ${t("learn")}`, hash: "learn" },
        { label: `🖧 ${t("simulatorFreelab")}`, hash: "simulator-freelab" },
        { label: `🌐 ${t("topology")}`, hash: "topology" },
        { label: `🔢 ${t("ipam")} (Subnet / VLSM)`, hash: "ipam" },
        { label: `🛡️ ${t("firewall")}`, hash: "firewall" },
        { label: `🎫 ${t("servicedesk")}`, hash: "servicedesk" },
        { label: `📝 ${t("exams")}`, hash: "exams" },
        { label: `⚙️ ${t("settings")}`, hash: "settings" }
      ];
      openDialog(
        t("cmdPaletteTitle") || "Command Palette (Ctrl+K)",
        `<div style="display:flex;flex-direction:column;gap:8px">
          <input id="cmdPaletteFilter" class="form-control" type="search" placeholder="${esc(t("searchPlaceholder"))}" autofocus>
          <div id="cmdPaletteList" style="display:flex;flex-direction:column;gap:6px;max-height:260px;overflow-y:auto">
            ${quickRoutes.map(r => `<button type="button" class="btn btn-secondary" style="justify-content:flex-start" data-cmd-jump="${r.hash}">${esc(r.label)}</button>`).join("")}
          </div>
        </div>`,
        () => true,
        { hideSave: true, cancelLabel: t("close") }
      );
      setTimeout(() => {
        const inp = document.getElementById("cmdPaletteFilter");
        const list = document.getElementById("cmdPaletteList");
        if (inp && list) {
          inp.focus();
          inp.addEventListener("input", () => {
            const q = inp.value.trim().toLowerCase();
            list.querySelectorAll("[data-cmd-jump]").forEach(btn => {
              btn.hidden = Boolean(q && !btn.textContent.toLowerCase().includes(q));
            });
          });
          list.addEventListener("click", (ev) => {
            const btn = ev.target.closest("[data-cmd-jump]");
            if (btn) {
              closeDialog();
              location.hash = btn.dataset.cmdJump;
            }
          });
        }
      }, 20);
      return;
    }
    if (event.key === "Escape" && aiCtrl.state.open) { aiCtrl.closeDrawer(); return; }
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && document.activeElement?.id === "aiPromptInput") {
      event.preventDefault(); aiCtrl.sendMessage(); return;
    }
    if (event.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
      event.preventDefault(); document.getElementById("globalSearch").focus();
    }
    if ((event.key === "Enter" || event.key === " ") && document.activeElement?.classList.contains("flashcard")) {
      event.preventDefault();
      toolkitState.fcFlipped = !toolkitState.fcFlipped;
      document.activeElement.classList.toggle("flipped", toolkitState.fcFlipped);
    }
    if (event.key === "Tab" && document.activeElement?.classList.contains("sim-terminal-input")) {
      event.preventDefault();
      const inputEl = document.activeElement;
      const devId = inputEl.dataset.deviceId;
      const simViews = views?._simViews;
      if (simViews && devId) {
        const curRoute = routeName();
        let simState = (curRoute === "learn")
          ? (simViews.uiState.learnLabTopology || simViews.uiState.freeLabTopology)
          : (curRoute === "simulator-missions" && simViews.uiState.activeMissionId && state.simulator.activeMissionSession)
            ? root.InfraApp.Simulator.SimulationState.fromJSON(state.simulator.activeMissionSession.simState)
            : simViews.uiState.freeLabTopology;
        const dev = simState?.getDevice(devId);
        if (dev && root.InfraApp.Simulator.CliCompletionEngine) {
          const res = root.InfraApp.Simulator.CliCompletionEngine.complete(inputEl.value, dev);
          if (res && res.completed) {
            inputEl.value = res.completed;
          }
        }
      }
      return;
    }
  });

  window.addEventListener("hashchange", () => {
    closeDialog();
    closeMobileDrawer();
    hideSearchResults();
    if (views?._simViews?.uiState) {
      views._simViews.uiState.cablingMode = false;
      views._simViews.uiState.cablingSourceDeviceId = null;
    }
    renderCurrent();
    if (routeName() === "notion" && notionCtrl.runtime.connected && !notionCtrl.runtime.availablePages.length) {
      notionCtrl.loadAvailablePages(true);
    }
    if (routeName() === "sshVerifier") {
      refreshSshStatus();
    }
    if (routeName() === "workspaces") {
      refreshSyncStatus();
    }
    if (routeName() === "noc") {
      pollNocTargets();
      if (nocState.isAutoPolling && !nocState.pollTimer) {
        nocState.pollTimer = setInterval(pollNocTargets, 5000);
      }
    } else {
      if (nocState.pollTimer) {
        clearInterval(nocState.pollTimer);
        nocState.pollTimer = null;
      }
    }
  });
  window.addEventListener("online", () => {
    updateOfflineBanner();
    toast(t("onlineRestored"), "success");
    notionCtrl.handleOnlineRetry();
  });
  window.addEventListener("offline", updateOfflineBanner);

  // PWA Install Prompt & Service Worker registration
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    updateInstallButtonUI();
    if (routeName() === "settings") renderCurrent();
  });
  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    updateInstallButtonUI();
    toast(t("installSuccess"), "success");
  });

  if ("serviceWorker" in navigator && (location.protocol === "http:" || location.protocol === "https:")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  // Bootstrap
  applyPreferences();
  renderNav();
  renderCurrent();
  aiCtrl.checkStatus(false);
  notionCtrl.handleOAuthReturnParams().then(() => notionCtrl.checkStatus(routeName() === "notion"));

  // Storage Foundation Hydration & Background Migration (IndexedDB)
  const viewEl = document.getElementById("view");
  if (viewEl && typeof store.isHydrated === "function" && !store.isHydrated()) {
    viewEl.setAttribute("aria-busy", "true");
  }

  if (typeof store.initStorageAsync === "function") {
    store.initStorageAsync({
      onHydrated: (idbState) => {
        state = idbState;
        if (viewEl) viewEl.removeAttribute("aria-busy");
        applyPreferences();
        renderNav();
        renderCurrent();
      },
      onError: (err) => {
        if (viewEl) viewEl.removeAttribute("aria-busy");
        try { if (typeof console !== "undefined" && console.warn) console.warn("Storage fallback to LocalStorage:", err); } catch (_) {}
      }
    }).then(() => {
      if (viewEl) viewEl.removeAttribute("aria-busy");
    });
  } else {
    if (viewEl) viewEl.removeAttribute("aria-busy");
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
