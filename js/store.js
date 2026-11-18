(function (root) {
  "use strict";

  root.InfraApp = root.InfraApp || {};

  const STORAGE_KEY = "infraPathPro.v1";
  const AUTO_BACKUP_KEY = "infraPathPro.v1.autobackup";
  const SESSION_KEY_STORAGE = "infraPathPro.geminiSessionKey";
  const MAX_IMPORT_BYTES = 2 * 1024 * 1024; // 2 MB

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

  function createInitialState(seedOverride) {
    const { clone, localIso } = getUtils();
    const seed = getSeedData(seedOverride);
    return {
      version: 1,
      settings: {
        language: "en",
        theme: "light",
        dailyHours: 2,
        sidebarCollapsed: false,
        labPreset: "networking",
        timerMuted: false,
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
      notes: [
        { id: "n1", title: "TCP vs UDP", category: "Networking", tags: ["OSI", "Transport"], content: "TCP provides ordered, reliable delivery with sequencing and acknowledgments. UDP is connectionless and is commonly used where speed or low overhead matters." },
        { id: "n2", title: "Useful Windows Network Commands", category: "PowerShell", tags: ["Troubleshooting", "Windows"], content: "Essential Windows network diagnostics:\n\n```powershell\nipconfig /all\nGet-NetIPConfiguration\nTest-NetConnection <host> -TraceRoute\nResolve-DnsName <name>\n```" },
        { id: "n3", title: "IPv4 Subnetting Quick Reference", category: "Cisco", tags: ["Subnetting", "CIDR"], content: "Common CIDR prefixes:\n\n```text\n/24 = 255.255.255.0   (254 hosts)\n/25 = 255.255.255.128 (126 hosts)\n/26 = 255.255.255.192 (62 hosts)\n/27 = 255.255.255.224 (30 hosts)\n/30 = 255.255.255.252 (2 hosts - point-to-point)\n```" }
      ],
      resources: clone(seed.resources || []),
      certifications: clone(seed.certifications || []),
      roadmapChecks: {},
      monthProgress: {},
      labReadiness: [false, false, false, false],
      studySessions: {},
      flashcardProgress: {},
      customFlashcards: [],
      skills: { Networking: 35, Switching: 18, Routing: 15, Security: 10, "Windows Server": 12, Virtualization: 8, Automation: 5, Monitoring: 7 },
      recent: [{ id: "r1", text: "Application initialized", date: localIso() }]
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

    return {
      version: 1,
      settings: {
        language,
        theme,
        dailyHours,
        sidebarCollapsed: Boolean(rawSettings.sidebarCollapsed),
        labPreset,
        timerMuted: Boolean(rawSettings.timerMuted),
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
      notes: Array.isArray(raw.notes) ? raw.notes.slice(0, 500).map(item => ({
        id: clampStr(item.id || uid("note"), 80),
        title: clampStr(item.title || "", 200),
        category: clampStr(item.category || "Networking", 80),
        tags: Array.isArray(item.tags) ? item.tags.slice(0, 20).map(x => clampStr(x, 40)) : [],
        content: clampStr(item.content || "", 20000)
      })) : base.notes,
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
      recent: Array.isArray(raw.recent) ? raw.recent.slice(0, 50) : base.recent
    };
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
    return adapter.setLocal(STORAGE_KEY, JSON.stringify(state));
  }

  function createAutoBackup(state) {
    return adapter.setLocal(AUTO_BACKUP_KEY, JSON.stringify(state));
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
    const bytes = (main.length + auto.length) * 2; // UTF-16 storage estimate
    return Math.max(1, Math.round(bytes / 1024));
  }

  function validateImportJsonText(text, seedOverride) {
    if (typeof text !== "string" || text.length > MAX_IMPORT_BYTES) {
      return { ok: false, errorKey: "toastFileTooLarge" };
    }
    try {
      const parsed = JSON.parse(text);
      if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.tasks) || !Array.isArray(parsed.projects)) {
        return { ok: false, errorKey: "toastBackupInvalid" };
      }
      return { ok: true, state: normalizeState(parsed, seedOverride) };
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
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportJSON(state) {
    downloadFile("infra-path-backup.json", JSON.stringify(state, null, 2), "application/json");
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

  root.InfraApp.store = {
    STORAGE_KEY,
    AUTO_BACKUP_KEY,
    MAX_IMPORT_BYTES,
    initialTasks,
    createInitialState,
    normalizeState,
    loadState,
    saveState,
    createAutoBackup,
    hasAutoBackup,
    restoreAutoBackup,
    getStorageUsageKb,
    validateImportJsonText,
    getSessionApiKey,
    setSessionApiKey,
    downloadFile,
    exportJSON,
    exportCSV,
    exportNoteMarkdown
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
