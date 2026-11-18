(function (root) {
  "use strict";

  const i18n = root.InfraApp.i18n;
  const store = root.InfraApp.store;
  const domain = root.InfraApp.domain;
  const { DAYS_ORDER, ALLOWED_GEMINI_MODELS, ICONS, esc, localIso, uid } = i18n;

  const navItems = [
    "dashboard", "roadmap", "tasks", "planner", "projects",
    "labs", "labenv", "toolkit", "notes", "certs", "resources",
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

  const openMonths = new Set([1]);
  const filters = {
    taskSearch: "", taskStatus: "", taskCategory: "",
    noteSearch: "", noteCategory: "",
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

  function lang() { return state?.settings?.language === "ar" ? "ar" : "en"; }
  function t(key, vars) { return i18n.translate(lang(), key, vars); }
  function monthTitle(m) { return i18n.monthTitle(lang(), m); }
  function save() {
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

  function routeName() {
    const hash = location.hash.replace("#", "");
    return navItems.includes(hash) ? hash : "dashboard";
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

  views = root.InfraApp.views.createViews({
    getState: () => state,
    lang,
    t,
    monthTitle,
    openMonths,
    filters,
    toolkitState,
    filteredFlashcards,
    filteredQuizQuestions,
    ai: aiCtrl,
    canPromptInstall: () => Boolean(deferredInstallPrompt)
  });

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
      themeBtn.textContent = state.settings.theme === "dark" ? "☾" : "☀";
      themeBtn.title = t("toggleTheme");
      themeBtn.setAttribute("aria-label", t("toggleTheme"));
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
    document.querySelectorAll(".nav-item").forEach(el => {
      const active = el.dataset.route === route;
      el.classList.toggle("active", active);
      if (active) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    });
    document.querySelectorAll("[data-bottom-route]").forEach(el => {
      const active = el.dataset.bottomRoute === route;
      el.classList.toggle("active", active);
      if (active) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    });
    const bc = document.getElementById("breadcrumb");
    if (bc) bc.innerHTML = `<a href="#dashboard">${esc(t("brand"))}</a> <span>/</span> <strong>${esc(t(route))}</strong>`;
  }

  function renderCurrent() {
    const route = routeName();
    setRouteActive(route);
    const viewEl = document.getElementById("view");
    const renderer = views[route] || views.dashboard;
    viewEl.innerHTML = renderer();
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

  function addNote(note) {
    openDialog(note ? t("editNote") : t("addNote"), views.noteForm(note), () => {
      const data = Object.fromEntries(new FormData(document.getElementById("dialogForm")).entries());
      const check = domain.validateEntity("note", data);
      if (!check.ok) { showDialogError(check.errors[0]); return false; }
      data.title = data.title.trim();
      data.tags = data.tags.split(",").map(x => x.trim()).filter(Boolean);
      if (note) { Object.assign(note, data); toast(t("toastNoteUpdated"), "success"); }
      else { state.notes.unshift({ id: uid("note"), ...data }); toast(t("toastNoteAdded"), "success"); }
      save(); renderCurrent(); return true;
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
    if (el.matches("[data-toggle-task]")) {
      const task = state.tasks.find(item => item.id === el.dataset.toggleTask);
      if (task) {
        task.status = el.checked ? "Completed" : "Pending";
        save(); renderCurrent();
        toast(task.status === "Completed" ? t("toastTaskDone") : t("toastTaskReopened"), "success");
      }
      return;
    }
    if (el.matches("[data-roadmap-month]")) {
      const month = Number(el.dataset.roadmapMonth);
      const list = new Set(state.roadmapChecks[month] || []);
      if (el.checked) list.add(el.dataset.roadmapKey);
      else list.delete(el.dataset.roadmapKey);
      state.roadmapChecks[month] = [...list];
      save(); renderCurrent(); return;
    }
    if (el.matches("[data-toggle-readiness]")) {
      const idx = Number(el.dataset.toggleReadiness);
      if (idx >= 0 && idx < 4) { state.labReadiness[idx] = el.checked; save(); renderCurrent(); }
      return;
    }
    if (el.matches("[data-lab-check-id]")) {
      const lab = state.labs.find(l => l.id === el.dataset.labCheckId);
      const idx = Number(el.dataset.labCheckIdx);
      if (lab) {
        const set = new Set(lab.checkedItems || []);
        if (el.checked) set.add(idx); else set.delete(idx);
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
    if (["noteSearch", "noteCategory"].includes(el.id)) {
      filters.noteSearch = document.getElementById("noteSearch")?.value || "";
      filters.noteCategory = document.getElementById("noteCategory")?.value || "";
      const grid = document.getElementById("noteGrid");
      if (grid) grid.innerHTML = views.noteCards();
      return;
    }
    if (["resourceSearch", "resourceCategory", "resourceMonth", "resourceLevel"].includes(el.id)) {
      filters.resourceSearch = document.getElementById("resourceSearch")?.value || "";
      filters.resourceCategory = document.getElementById("resourceCategory")?.value || "";
      filters.resourceMonth = document.getElementById("resourceMonth")?.value || "";
      filters.resourceLevel = document.getElementById("resourceLevel")?.value || "";
      const grid = document.getElementById("resourceGrid");
      if (grid) grid.innerHTML = views.resourceCards();
    }
  });

  document.addEventListener("input", (event) => {
    const el = event.target;
    if (el.id === "aiPromptInput") { aiCtrl.state.draft = el.value; return; }
    if (el.id === "globalSearch") { renderSearchDropdown(el.value); return; }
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

  document.addEventListener("click", (event) => {
    if (!event.target.closest("#globalSearchWrap")) hideSearchResults();
    if (!event.target.closest("#timerWrap")) timerCtrl.closePopover();

    const fcCard = event.target.closest("[data-fc-action='flip']");
    if (fcCard && fcCard.classList.contains("flashcard")) {
      toolkitState.fcFlipped = !toolkitState.fcFlipped;
      fcCard.classList.toggle("flipped", toolkitState.fcFlipped);
      return;
    }

    const el = event.target.closest("button,a");
    if (!el) return;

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
    if (el.dataset.editCert) return editCert(state.certifications.find(c => c.id === el.dataset.editCert));
    if (el.dataset.toggleResource) {
      const r = state.resources.find(item => item.id === el.dataset.toggleResource);
      if (r) { r.completed = !r.completed; save(); renderCurrent(); toast(r.completed ? t("toastResourceDone") : t("toastResourceUndone"), "success"); }
      return;
    }
    if (el.dataset.deleteResource) return confirmAction(t("confirmDeleteResource"), () => { state.resources = state.resources.filter(r => r.id !== el.dataset.deleteResource); save(); renderCurrent(); toast(t("toastResourceDeleted"), "info"); });

    // Named actions
    switch (el.dataset.action) {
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
      case "add-note": addNote(); break;
      case "add-resource": addResource(); break;
      case "edit-planner": editPlanner(); break;
      case "edit-skills": editSkills(); break;
      case "export-json": store.exportJSON(state); toast(t("toastJsonExported"), "success"); break;
      case "export-csv": store.exportCSV(state); toast(t("toastCsvExported"), "success"); break;
      case "print": window.print(); break;
      case "import-json": document.getElementById("restoreFile")?.click(); break;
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
  document.getElementById("dialogClose").addEventListener("click", closeDialog);
  document.getElementById("dialogCancel").addEventListener("click", closeDialog);
  document.getElementById("appDialog").addEventListener("cancel", () => { dialogCallback = null; });

  // Shell controls
  document.getElementById("themeToggle").addEventListener("click", () => {
    state.settings.theme = state.settings.theme === "dark" ? "light" : "dark";
    save(); applyPreferences();
    if (routeName() === "settings") renderCurrent();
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
  });

  window.addEventListener("hashchange", () => { closeMobileDrawer(); hideSearchResults(); renderCurrent(); });
  window.addEventListener("online", () => { updateOfflineBanner(); toast(t("onlineRestored"), "success"); });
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
})(typeof globalThis !== "undefined" ? globalThis : window);
