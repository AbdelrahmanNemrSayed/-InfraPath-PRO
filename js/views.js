(function (root) {
  "use strict";

  root.InfraApp = root.InfraApp || {};

  function createViews(ctx) {
    const i18n = root.InfraApp.i18n;
    const domain = root.InfraApp.domain;
    const store = root.InfraApp.store;
    const {
      DAYS_ORDER, NOTE_CATEGORIES, STUDY_CATEGORIES, LAB_PRESETS, ICONS,
      esc, safeClass, safeUrl, localIso, shiftDate, dayName
    } = i18n;

    let activeCodeBlocks = [];

    function getActiveCodeBlock(idx) { return activeCodeBlocks[idx]; }

    function formatNoteContentHtml(content) {
      activeCodeBlocks = [];
      const text = String(content || "");
      const parts = [];
      const regex = /```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g;
      let lastIndex = 0;
      let match;
      while ((match = regex.exec(text)) !== null) {
        const before = text.slice(lastIndex, match.index).trim();
        if (before) parts.push(`<p class="note-text-block">${esc(before)}</p>`);
        const langLabel = match[1] || "CLI";
        const code = match[2].replace(/\n$/, "");
        const idx = activeCodeBlocks.push(code) - 1;
        parts.push(`<div class="code-block-wrap">
          <div class="code-block-bar"><span>${esc(langLabel)}</span><button type="button" class="code-copy-btn" data-copy-block="${idx}">${esc(ctx.t("copy"))}</button></div>
          <pre class="code-pre">${esc(code)}</pre>
        </div>`);
        lastIndex = regex.lastIndex;
      }
      const rest = text.slice(lastIndex).trim();
      if (rest) {
        const lines = rest.split("\n").map(l => l.trim()).filter(Boolean);
        const looksLikeCli = lines.length >= 2 && lines.every(l => /^(ipconfig|ping|tracert|show |get-|set-|new-|test-|resolve-|diagnose |configure |sudo |ss |snmp|tcpdump|repadmin|dcdiag|gpupdate|gpresult|\/[0-9]{1,2}\s*=)/i.test(l));
        if (looksLikeCli) {
          const idx = activeCodeBlocks.push(rest) - 1;
          parts.push(`<div class="code-block-wrap">
            <div class="code-block-bar"><span>CLI</span><button type="button" class="code-copy-btn" data-copy-block="${idx}">${esc(ctx.t("copy"))}</button></div>
            <pre class="code-pre">${esc(rest)}</pre>
          </div>`);
        } else {
          parts.push(`<p class="note-text-block">${esc(rest)}</p>`);
        }
      }
      return parts.join("") || `<p class="task-meta">-</p>`;
    }

    function statCard(label, value, meta, iconSvg, variant = "") {
      return `<div class="card stat-card"><div><div class="stat-label">${esc(label)}</div><div class="stat-value">${esc(value)}</div><div class="stat-meta">${esc(meta)}</div></div><div class="stat-icon ${variant}" aria-hidden="true">${iconSvg}</div></div>`;
    }

    function taskRow(task) {
      const prioClass = safeClass(task.priority, ["high", "medium", "low"], "medium");
      const pillClass = task.status === "Completed" ? "pill-success" : `pill-${prioClass}`;
      return `<div class="task-row ${task.status === "Completed" ? "done" : ""}">
        <input class="task-check" type="checkbox" data-toggle-task="${esc(task.id)}" ${task.status === "Completed" ? "checked" : ""} aria-label="${esc(task.title)}">
        <div>
          <div class="task-title">${esc(task.title)}</div>
          <div class="task-meta">${esc(task.category)} · ${task.duration} ${esc(ctx.t("minUnit"))} · ${esc(ctx.t(task.priority))}</div>
        </div>
        <span class="pill ${pillClass}">${esc(ctx.t(task.status))}</span>
      </div>`;
    }

    function dashboard() {
      const state = ctx.getState();
      const roadmap = root.InfraData.roadmap || [];
      const todayStr = localIso();
      const stats = domain.taskStats(state);
      const progress = domain.overallProgress(state, roadmap);
      const streak = domain.calculateStreak(state);
      const current = roadmap.find(m => domain.monthProgress(state, roadmap, m.month) < 100) || roadmap[11];
      const todays = state.tasks.filter(item => item.date === todayStr);
      const doneProjects = state.projects.filter(p => p.status === "Completed" || Number(p.progress) >= 100).length;
      const next = domain.getSmartNextAction(state, roadmap, ctx.t, ctx.monthTitle);

      return `
        <div class="page-header">
          <div><h1>${esc(ctx.t("welcome"))}</h1><p>${esc(ctx.t("overview"))}</p></div>
          <div class="header-actions">
            <button class="btn btn-secondary" type="button" data-action="goto-toolkit">${esc(ctx.t("toolkit"))}</button>
            <button class="btn btn-primary" type="button" data-action="add-task">+ ${esc(ctx.t("addTask"))}</button>
          </div>
        </div>
        <section class="next-action-card">
          <div>
            <span class="next-action-badge">⚡ ${esc(ctx.t("nextActionBadge"))}</span>
            <h2>${esc(next.title)}</h2>
            <p>${esc(next.desc)}</p>
          </div>
          <div>
            ${next.labId
              ? `<button class="btn btn-primary" type="button" data-open-lab="${esc(next.labId)}">${esc(next.btn)}</button>`
              : `<button class="btn btn-primary" type="button" data-action="${esc(next.action)}">${esc(next.btn)}</button>`}
          </div>
        </section>
        <section class="stats-grid">
          ${statCard(ctx.t("progress"), progress + "%", ctx.t("ofRoadmap"), ICONS.analytics)}
          ${statCard(ctx.t("currentMonth"), `${ctx.t("monthLabel")} ${current.month}`, ctx.monthTitle(current), ICONS.roadmap)}
          ${statCard(ctx.t("completed"), `${stats.completed}/${stats.total}`, `${stats.pending} ${ctx.t("pending")}`, ICONS.tasks, "emerald")}
          ${statCard(ctx.t("streak"), `${streak.count} ${ctx.t("daysUnit")}`, streak.activeToday ? ctx.t("activeToday") : ctx.t("keepGoing"), ICONS.flame, "emerald")}
        </section>
        <section class="dashboard-grid">
          <div class="card">
            <div class="card-header"><h2>${esc(ctx.t("today"))}</h2><button class="btn btn-secondary" type="button" data-action="goto-tasks">${esc(ctx.t("tasks"))}</button></div>
            <div class="card-body">${todays.length ? todays.map(taskRow).join("") : `<p class="task-meta">${esc(ctx.t("noTasksToday"))}</p>`}</div>
          </div>
          <div class="card">
            <div class="card-header"><h2>${esc(ctx.t("progress"))}</h2></div>
            <div class="card-body dashboard-progress-wrap">
              <div class="progress-ring-wrap"><div class="progress-ring" style="--value:${progress}"><span>${progress}%</span></div></div>
              <div>
                <div class="stat-label">${esc(ctx.t("projectsDone"))}</div>
                <div class="stat-value">${doneProjects}/${state.projects.length}</div>
                <div class="stat-meta" style="margin-top:6px">${state.settings.dailyHours * 7} ${esc(ctx.t("hoursPlannedWeek"))}</div>
              </div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>${esc(ctx.t("weeklyObjectives"))}</h2><button class="btn btn-secondary" type="button" data-action="goto-planner">${esc(ctx.t("planner"))}</button></div>
            <div class="card-body">${DAYS_ORDER.slice(0, 5).map(day => `
              <div class="task-row check-only" style="cursor:default">
                <span class="nav-icon flip-rtl" aria-hidden="true">›</span>
                <div><div class="task-title">${esc(ctx.t(day))}</div><div class="task-meta">${esc(state.settings.weeklySchedule[day] || "")}</div></div>
              </div>`).join("")}</div>
          </div>
          <div class="card">
            <div class="card-header"><h2>${esc(ctx.t("upcomingMilestones"))}</h2><button class="btn btn-secondary" type="button" data-action="goto-roadmap">${esc(ctx.t("roadmap"))}</button></div>
            <div class="card-body">${roadmap.slice(current.month - 1, Math.min(current.month + 2, 12)).map(m => {
              const mp = domain.monthProgress(state, roadmap, m.month);
              return `<div class="task-row">
                <span class="nav-icon" aria-hidden="true">${ICONS.roadmap}</span>
                <div><div class="task-title">${esc(ctx.monthTitle(m))}</div><div class="task-meta">${esc(ctx.t("monthLabel"))} ${m.month} · ${m.hours} ${esc(ctx.t("studyHoursUnit"))}</div></div>
                <span class="pill ${mp === 100 ? "pill-success" : "pill-info"}">${mp}%</span>
              </div>`;
            }).join("")}</div>
          </div>
        </section>`;
    }

    function roadmap() {
      const state = ctx.getState();
      const rm = root.InfraData.roadmap || [];
      return `
        <div class="page-header"><div><h1>${esc(ctx.t("roadmap"))}</h1><p>${esc(ctx.t("roadmapSub"))}</p></div></div>
        <div class="roadmap-grid">${rm.map(m => {
          const pct = domain.monthProgress(state, rm, m.month);
          const checkedSet = new Set(state.roadmapChecks[m.month] || []);
          const isOpen = ctx.openMonths.has(m.month);
          const renderCheckGroup = (items, prefix) => items.map((item, idx) => {
            const key = `${prefix}${idx}`;
            const checked = checkedSet.has(key);
            return `<li><label class="check-item ${checked ? "checked" : ""}"><input type="checkbox" data-roadmap-month="${m.month}" data-roadmap-key="${key}" ${checked ? "checked" : ""}><span>${esc(item)}</span></label></li>`;
          }).join("");

          return `<article class="card month-card ${isOpen ? "open" : ""}">
            <button class="month-summary" type="button" data-toggle-month="${m.month}" aria-expanded="${isOpen}">
              <span class="month-number">${m.month}</span>
              <div><div class="month-title">${esc(ctx.monthTitle(m))}</div><div class="month-hours">${m.hours} ${esc(ctx.t("studyHoursUnit"))}</div></div>
              <div class="month-progress"><div class="month-progress-text"><span>${esc(ctx.t("progressLabel"))}</span><strong>${pct}%</strong></div><div class="progress-line"><span style="width:${pct}%"></span></div></div>
              <span class="month-chevron" aria-hidden="true">⌄</span>
            </button>
            <div class="month-details">
              <div><strong>${esc(ctx.t("learningObjectives"))}</strong><ul class="check-list">${renderCheckGroup(m.objectives, "o")}</ul></div>
              <div><strong>${esc(ctx.t("topics"))}</strong><ul class="detail-list">${m.topics.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>
              <div><strong>${esc(ctx.t("practicalExercises"))}</strong><ul class="check-list">${renderCheckGroup(m.practical, "p")}</ul></div>
              <div><strong>${esc(ctx.t("projectAssessment"))}</strong><div class="task-meta" style="margin:6px 0 8px"><b>${esc(m.project)}</b></div><ul class="check-list">${renderCheckGroup(m.assessment, "a")}</ul></div>
            </div>
          </article>`;
        }).join("")}</div>`;
    }

    function taskList() {
      const state = ctx.getState();
      const f = ctx.filters;
      const search = f.taskSearch.toLowerCase();
      const filtered = state.tasks.filter(x =>
        (!search || (x.title + " " + x.description + " " + x.category).toLowerCase().includes(search)) &&
        (!f.taskStatus || x.status === f.taskStatus) &&
        (!f.taskCategory || x.category === f.taskCategory)
      );
      if (!filtered.length) return `<p class="task-meta">${esc(ctx.t("noTasksMatch"))}</p>`;
      return filtered.map(task => `<div class="task-row ${task.status === "Completed" ? "done" : ""}">
        <input class="task-check" type="checkbox" data-toggle-task="${esc(task.id)}" ${task.status === "Completed" ? "checked" : ""} aria-label="${esc(task.title)}">
        <div>
          <div class="task-title">${esc(task.title)}</div>
          <div class="task-meta">${esc(task.date)} · ${esc(task.category)} · ${task.duration} ${esc(ctx.t("minUnit"))} · ${esc(ctx.t(task.priority))} · ${esc(ctx.t(task.status))}</div>
        </div>
        <div class="item-actions">
          <button class="icon-button" type="button" data-edit-task="${esc(task.id)}" title="${esc(ctx.t("edit"))}" aria-label="${esc(ctx.t("edit"))}">✎</button>
          <button class="icon-button danger-icon" type="button" data-delete-task="${esc(task.id)}" title="${esc(ctx.t("delete"))}" aria-label="${esc(ctx.t("delete"))}">×</button>
        </div>
      </div>`).join("");
    }

    function tasks() {
      const state = ctx.getState();
      const f = ctx.filters;
      const mins = state.settings.dailyHours * 60;
      const categories = [...new Set(state.tasks.map(x => x.category).filter(Boolean))];
      return `
        <div class="page-header">
          <div><h1>${esc(ctx.t("tasks"))}</h1><p>${esc(ctx.t("tasksSub", { mins }))}</p></div>
          <div class="header-actions"><button class="btn btn-primary" type="button" data-action="add-task">+ ${esc(ctx.t("addTask"))}</button></div>
        </div>
        <div class="toolbar">
          <input id="taskSearch" type="search" value="${esc(f.taskSearch)}" placeholder="${esc(ctx.t("searchTasks"))}">
          <select id="taskStatus">
            <option value="">${esc(ctx.t("allStatuses"))}</option>
            <option value="Pending" ${f.taskStatus === "Pending" ? "selected" : ""}>${esc(ctx.t("Pending"))}</option>
            <option value="In progress" ${f.taskStatus === "In progress" ? "selected" : ""}>${esc(ctx.t("In progress"))}</option>
            <option value="Completed" ${f.taskStatus === "Completed" ? "selected" : ""}>${esc(ctx.t("Completed"))}</option>
          </select>
          <select id="taskCategory">
            <option value="">${esc(ctx.t("allCategories"))}</option>
            ${categories.map(c => `<option value="${esc(c)}" ${f.taskCategory === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
          </select>
        </div>
        <div class="card">
          <div class="card-header"><h2>${esc(ctx.t("taskList"))}</h2><span class="pill pill-success" id="taskRateBadge">${domain.taskStats(state).rate}${esc(ctx.t("completeSuffix"))}</span></div>
          <div class="card-body" id="taskList">${taskList()}</div>
        </div>`;
    }

    function planner() {
      const state = ctx.getState();
      const hours = state.settings.dailyHours;
      const mins = hours * 60;
      const b1 = Math.round(mins * 0.25);
      const b2 = Math.round(mins * 0.35);
      const b3 = Math.round(mins * 0.25);
      const b4 = Math.max(5, mins - b1 - b2 - b3);
      const currentDay = dayName();

      return `
        <div class="page-header">
          <div><h1>${esc(ctx.t("planner"))}</h1><p>${esc(ctx.t("plannerSub", { hours, mins }))}</p></div>
          <div class="header-actions"><button class="btn btn-primary" type="button" data-action="edit-planner">${esc(ctx.t("editSchedule"))}</button></div>
        </div>
        <div class="week-grid">${DAYS_ORDER.map(day => {
          const isToday = day === currentDay;
          return `<div class="day-column ${isToday ? "today" : ""}">
            <div class="day-name"><span>${esc(ctx.t(day))}</span>${isToday ? `<span class="pill pill-success">${esc(ctx.t("todayBadge"))}</span>` : ""}</div>
            <div class="day-plan">${esc(state.settings.weeklySchedule[day] || "")}</div>
            <div class="task-meta">${esc(ctx.t("minutesPerDay", { mins }))}<br>${esc(ctx.t("studyBlocks", { b1, b2, b3, b4 }))}</div>
          </div>`;
        }).join("")}</div>`;
    }

    function projects() {
      const state = ctx.getState();
      return `
        <div class="page-header">
          <div><h1>${esc(ctx.t("projects"))}</h1><p>${esc(ctx.t("projectsSub"))}</p></div>
          <div class="header-actions"><button class="btn btn-primary" type="button" data-action="add-project">+ ${esc(ctx.t("addProject"))}</button></div>
        </div>
        <div class="project-grid">${state.projects.map(p => {
          const pct = Math.max(0, Math.min(100, Number(p.progress) || 0));
          const badgeClass = p.status === "Completed" ? "pill-success" : p.status === "In progress" ? "pill-info" : "pill-medium";
          return `<article class="card item-card">
            <div><span class="pill ${badgeClass}">${esc(ctx.t(p.status))}</span></div>
            <h3>${esc(p.name)}</h3>
            <p>${esc(p.description)}</p>
            <div class="tag-row">${(p.technologies || []).map(x => `<span class="tag">${esc(x)}</span>`).join("")}</div>
            <div style="margin:12px 0 8px" class="progress-line"><span style="width:${pct}%"></span></div>
            <div class="item-meta">
              <span>${pct}${esc(ctx.t("completeSuffix"))}</span>
              <div class="item-actions">
                <button class="icon-button" type="button" data-edit-project="${esc(p.id)}" title="${esc(ctx.t("edit"))}" aria-label="${esc(ctx.t("edit"))}">✎</button>
                <button class="icon-button danger-icon" type="button" data-delete-project="${esc(p.id)}" title="${esc(ctx.t("delete"))}" aria-label="${esc(ctx.t("delete"))}">×</button>
              </div>
            </div>
          </article>`;
        }).join("")}</div>`;
    }

    function labs() {
      const state = ctx.getState();
      return `
        <div class="page-header">
          <div><h1>${esc(ctx.t("labs"))}</h1><p>${esc(ctx.t("labsSub"))}</p></div>
          <div class="header-actions"><button class="btn btn-primary" type="button" data-action="add-lab">+ ${esc(ctx.t("addLab"))}</button></div>
        </div>
        <div class="lab-grid">${state.labs.map(l => {
          const diffClass = safeClass(l.difficulty, ["beginner", "intermediate", "advanced"], "beginner");
          const total = (l.checklist || []).length;
          const done = (l.checkedItems || []).filter(idx => idx >= 0 && idx < total).length;
          const pct = total ? Math.round((done / total) * 100) : 0;
          return `<article class="card item-card">
            <div><span class="pill pill-${diffClass}">${esc(ctx.t(l.difficulty))}</span></div>
            <h3>${esc(l.title)}</h3>
            <p>${esc(l.objective)}</p>
            <div class="tag-row">${(l.software || []).map(x => `<span class="tag">${esc(x)}</span>`).join("")}</div>
            <div style="margin:12px 0 8px" class="progress-line"><span style="width:${pct}%"></span></div>
            <div class="item-meta">
              <span>${esc(ctx.t("checklistItems", { done, total }))}</span>
              <div class="item-actions">
                <button class="icon-button" type="button" data-open-lab="${esc(l.id)}" title="${esc(ctx.t("openLab"))}" aria-label="${esc(ctx.t("openLab"))}"><span class="flip-rtl">›</span></button>
                <button class="icon-button" type="button" data-edit-lab="${esc(l.id)}" title="${esc(ctx.t("editLab"))}" aria-label="${esc(ctx.t("editLab"))}">✎</button>
                <button class="icon-button danger-icon" type="button" data-delete-lab="${esc(l.id)}" title="${esc(ctx.t("delete"))}" aria-label="${esc(ctx.t("delete"))}">×</button>
              </div>
            </div>
          </article>`;
        }).join("")}</div>`;
    }

    function labenv() {
      const state = ctx.getState();
      const activePreset = LAB_PRESETS.find(p => p.id === state.settings.labPreset) || LAB_PRESETS[1];
      const freeRam = Math.max(0, 16 - activePreset.ramGb);
      const presetMeta = [
        { id: "lightweight", title: ctx.t("presetLightweight"), desc: ctx.t("presetLightweightDesc") },
        { id: "networking", title: ctx.t("presetNetworking"), desc: ctx.t("presetNetworkingDesc") },
        { id: "windows", title: ctx.t("presetWindows"), desc: ctx.t("presetWindowsDesc") },
        { id: "advanced", title: ctx.t("presetAdvanced"), desc: ctx.t("presetAdvancedDesc") }
      ];
      const readinessKeys = ["readiness0", "readiness1", "readiness2", "readiness3"];

      return `
        <div class="page-header"><div><h1>${esc(ctx.t("labenv"))}</h1><p>${esc(ctx.t("labEnvSub"))}</p></div></div>
        <div class="lab-env-grid">
          <div class="card">
            <div class="card-header"><h2>${esc(ctx.t("virtReadiness"))}</h2><span class="pill pill-success">${state.labReadiness.filter(Boolean).length}/4</span></div>
            <div class="card-body">
              ${readinessKeys.map((k, idx) => `
                <label class="task-row check-only ${state.labReadiness[idx] ? "done" : ""}">
                  <input type="checkbox" class="task-check" data-toggle-readiness="${idx}" ${state.labReadiness[idx] ? "checked" : ""}>
                  <span class="task-title">${esc(ctx.t(k))}</span>
                </label>`).join("")}
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>${esc(ctx.t("labPresets"))}</h2></div>
            <div class="card-body">
              <div class="preset-grid">
                ${presetMeta.map(p => `
                  <button type="button" class="preset ${p.id === activePreset.id ? "active" : ""}" data-select-preset="${p.id}" aria-pressed="${p.id === activePreset.id}">
                    <strong>${esc(p.title)}</strong>
                    <span>${esc(p.desc)}</span>
                  </button>`).join("")}
              </div>
              <div class="warning-box">
                ${esc(activePreset.ramGb >= 12
                  ? ctx.t("presetBudgetWarn", { ram: activePreset.ramGb })
                  : ctx.t("presetBudgetOk", { ram: activePreset.ramGb, free: freeRam, disk: activePreset.storageGb }))}
                <br><br>${esc(ctx.t("labWarning"))}
              </div>
            </div>
          </div>
        </div>
        <div class="card" style="margin-top:14px">
          <div class="card-header"><h2>${esc(ctx.t("vmAllocations"))}</h2></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>${esc(ctx.t("vmRole"))}</th><th>${esc(ctx.t("vmVcpu"))}</th><th>${esc(ctx.t("vmRam"))}</th><th>${esc(ctx.t("vmGuidance"))}</th></tr></thead>
              <tbody>
                <tr><td>${esc(ctx.t("vmServer"))}</td><td>2</td><td>4 GB</td><td>${esc(ctx.t("vmServerGuide"))}</td></tr>
                <tr><td>${esc(ctx.t("vmClient"))}</td><td>2</td><td>3 GB</td><td>${esc(ctx.t("vmClientGuide"))}</td></tr>
                <tr><td>${esc(ctx.t("vmLinux"))}</td><td>1–2</td><td>2 GB</td><td>${esc(ctx.t("vmLinuxGuide"))}</td></tr>
                <tr><td>${esc(ctx.t("vmFirewall"))}</td><td>1–2</td><td>1–2 GB</td><td>${esc(ctx.t("vmFirewallGuide"))}</td></tr>
              </tbody>
            </table>
          </div>
        </div>`;
    }

    function subnetCalc() {
      const tk = ctx.toolkitState;
      const res = domain.computeSubnet(tk.subnetIp, tk.subnetCidr);
      const splitRowsArr = domain.computeSubnetSplit(res, tk.subnetSplit);
      const splitHtml = splitRowsArr.length
        ? `<div class="table-wrap"><table class="data-table">
            <thead><tr><th>${esc(ctx.t("subnetColIdx"))}</th><th>${esc(ctx.t("subnetColCidr"))}</th><th>${esc(ctx.t("subnetColRange"))}</th><th>${esc(ctx.t("subnetColBroadcast"))}</th></tr></thead>
            <tbody>${splitRowsArr.map(r => `<tr><td>${r.index}</td><td class="mono">${r.cidr}</td><td class="mono">${r.range}</td><td class="mono">${r.broadcast}</td></tr>`).join("")}</tbody>
          </table></div>`
        : `<p class="task-meta">${esc(ctx.t("subnetSplitNone"))}</p>`;

      return `<div class="card">
        <div class="card-body">
          <div class="subnet-controls">
            <div class="form-field">
              <label for="subnetIpInput">${esc(ctx.t("subnetIpLabel"))}</label>
              <input class="form-control mono" id="subnetIpInput" value="${esc(tk.subnetIp)}" placeholder="192.168.10.45" dir="ltr">
            </div>
            <div class="form-field">
              <label for="subnetCidrInput">${esc(ctx.t("subnetCidrLabel"))}</label>
              <select class="form-select mono" id="subnetCidrInput" dir="ltr">
                ${Array.from({ length: 33 }, (_, i) => `<option value="${i}" ${i === tk.subnetCidr ? "selected" : ""}>/${i} (${domain.intToIPv4(i === 0 ? 0 : ((0xffffffff << (32 - i)) >>> 0))})</option>`).join("")}
              </select>
            </div>
            <button type="button" class="btn btn-secondary" data-action="copy-subnet" ${!res ? "disabled" : ""}>${esc(ctx.t("subnetCopySummary"))}</button>
          </div>
          <div id="subnetOutput">
            ${!res ? `<div class="warning-box">${esc(ctx.t("subnetInvalidIp"))}</div>` : `
              <div class="subnet-grid">
                <div class="subnet-stat"><span>${esc(ctx.t("subnetNetwork"))}</span><strong>${res.networkStr}/${res.prefix}</strong></div>
                <div class="subnet-stat"><span>${esc(ctx.t("subnetBroadcast"))}</span><strong>${res.broadcastStr}</strong></div>
                <div class="subnet-stat"><span>${esc(ctx.t("subnetFirstHost"))}</span><strong>${res.firstHost}</strong></div>
                <div class="subnet-stat"><span>${esc(ctx.t("subnetLastHost"))}</span><strong>${res.lastHost}</strong></div>
                <div class="subnet-stat"><span>${esc(ctx.t("subnetUsable"))}</span><strong>${res.usable}</strong></div>
                <div class="subnet-stat"><span>${esc(ctx.t("subnetTotal"))}</span><strong>${res.total}</strong></div>
                <div class="subnet-stat"><span>${esc(ctx.t("subnetMask"))}</span><strong>${res.maskStr}</strong></div>
                <div class="subnet-stat"><span>${esc(ctx.t("subnetWildcard"))}</span><strong>${res.wildcardStr}</strong></div>
              </div>
              <div class="task-meta" style="margin-bottom:8px"><strong>${esc(ctx.t("subnetScope"))}:</strong> ${esc(res.scope)}</div>
              <div class="binary-box">
                <div>IP:      ${domain.intToBinary(res.ipInt)}</div>
                <div>Mask:    ${domain.intToBinary(res.mask)}</div>
                <div>Network: ${domain.intToBinary(res.network)}</div>
              </div>
              <div class="card" style="box-shadow:none">
                <div class="card-header">
                  <h3>${esc(ctx.t("subnetSplitTitle"))}</h3>
                  <div class="item-actions">
                    ${[2, 4, 8].map(n => `<button type="button" class="btn ${tk.subnetSplit === n ? "btn-primary" : "btn-secondary"}" data-subnet-split="${n}">÷${n}</button>`).join("")}
                  </div>
                </div>
                <div class="card-body">${splitHtml}</div>
              </div>
            `}
          </div>
        </div>
      </div>`;
    }

    function cliCards() {
      const f = ctx.filters;
      const q = f.cliSearch.toLowerCase();
      const plat = f.cliPlatform;
      const list = (root.InfraData.cliReference || []).filter(c =>
        (!plat || c.category === plat) &&
        (!q || `${c.title} ${c.command} ${c.description} ${c.category}`.toLowerCase().includes(q))
      );
      if (!list.length) return `<p class="task-meta">${esc(ctx.t("noCliFound"))}</p>`;
      return list.map(c => `
        <article class="card cli-card">
          <div class="cli-card-head"><h3>${esc(c.title)}</h3><span class="pill pill-info">${esc(c.category)}</span></div>
          <p>${esc(c.description)}</p>
          <div class="code-block-wrap">
            <div class="code-block-bar"><span>${esc(c.category)}</span><button type="button" class="code-copy-btn" data-copy-cli="${esc(c.id)}">${esc(ctx.t("copy"))}</button></div>
            <pre class="code-pre">${esc(c.command)}</pre>
          </div>
        </article>`).join("");
    }

    function cliReference() {
      const f = ctx.filters;
      const platforms = [...new Set((root.InfraData.cliReference || []).map(c => c.category))];
      return `
        <div class="toolbar">
          <input id="cliSearch" type="search" value="${esc(f.cliSearch)}" placeholder="${esc(ctx.t("cliSearchPlaceholder"))}">
          <select id="cliPlatform">
            <option value="">${esc(ctx.t("allPlatforms"))}</option>
            ${platforms.map(p => `<option value="${esc(p)}" ${f.cliPlatform === p ? "selected" : ""}>${esc(p)}</option>`).join("")}
          </select>
        </div>
        <div class="cli-grid" id="cliGrid">${cliCards()}</div>`;
    }

    function studyDeck() {
      const state = ctx.getState();
      const tk = ctx.toolkitState;
      const mode = tk.studyMode;
      const header = `
        <div class="study-mode-bar">
          <div class="header-actions">
            <button type="button" class="btn ${mode === "flashcards" ? "btn-primary" : "btn-secondary"}" data-study-mode="flashcards">${esc(ctx.t("modeFlashcards"))}</button>
            <button type="button" class="btn ${mode === "quiz" ? "btn-primary" : "btn-secondary"}" data-study-mode="quiz">${esc(ctx.t("modeQuiz"))}</button>
          </div>
          <div class="header-actions">
            <select id="studyCategorySelect" class="form-select" style="width:auto">
              <option value="">${esc(ctx.t("allCategories"))}</option>
              ${STUDY_CATEGORIES.map(c => `<option value="${esc(c)}" ${tk.studyCategory === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
            </select>
            ${mode === "flashcards" ? `<button type="button" class="btn btn-primary" data-action="add-flashcard">+ ${esc(ctx.t("addFlashcard"))}</button>` : ""}
          </div>
        </div>`;

      if (mode === "quiz") {
        const questions = ctx.filteredQuizQuestions();
        if (!questions.length) return `${header}<p class="task-meta">${esc(ctx.t("quizNoQuestions"))}</p>`;
        if (tk.quizFinished) {
          const pct = Math.round((tk.quizScore / questions.length) * 100);
          return `${header}
            <div class="card quiz-card" style="text-align:center">
              <span class="pill ${pct >= 70 ? "pill-success" : "pill-medium"}">${pct}%</span>
              <h2 style="margin:12px 0 8px">${esc(ctx.t("quizCompleteTitle"))}</h2>
              <p class="task-meta" style="font-size:14px;margin-bottom:18px">${esc(ctx.t("quizCompleteDesc", { score: tk.quizScore, total: questions.length, pct }))}</p>
              <button type="button" class="btn btn-primary" data-quiz-action="restart">${esc(ctx.t("quizRestart"))}</button>
            </div>`;
        }
        const qIdx = Math.min(tk.quizIndex, questions.length - 1);
        const q = questions[qIdx];
        const answered = tk.quizSelected !== null;
        return `${header}
          <div class="card quiz-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <span class="pill pill-info">${esc(q.category)}</span>
              <span class="task-meta"><strong>${esc(ctx.t("quizQuestionOf", { current: qIdx + 1, total: questions.length }))}</strong> · ${esc(ctx.t("quizScore", { score: tk.quizScore }))}</span>
            </div>
            <div class="quiz-question">${esc(q.question)}</div>
            <div class="quiz-options">
              ${q.options.map((opt, idx) => {
                let cls = "";
                if (answered) {
                  if (idx === q.answer) cls = "correct";
                  else if (idx === tk.quizSelected) cls = "wrong";
                }
                return `<button type="button" class="quiz-option ${cls}" data-quiz-answer="${idx}" ${answered ? "disabled" : ""}>${esc(opt)}</button>`;
              }).join("")}
            </div>
            ${answered ? `
              <div class="quiz-explanation">${esc(q.explanation)}</div>
              <div style="display:flex;justify-content:flex-end;margin-top:14px">
                <button type="button" class="btn btn-primary" data-quiz-action="next">${esc(qIdx + 1 < questions.length ? ctx.t("quizNext") : ctx.t("quizFinish"))}</button>
              </div>` : ""}
          </div>`;
      }

      const cards = ctx.filteredFlashcards();
      if (!cards.length) return `${header}<p class="task-meta">${esc(ctx.t("noFlashcards"))}</p>`;
      const idx = ((tk.fcIndex % cards.length) + cards.length) % cards.length;
      tk.fcIndex = idx;
      const card = cards[idx];
      const masteredTotal = cards.filter(c => state.flashcardProgress[c.id] === "mastered").length;
      const status = state.flashcardProgress[card.id] || "";
      const pct = Math.round((masteredTotal / cards.length) * 100);

      return `${header}
        <div style="max-width:720px;margin:0 auto 14px">
          <div class="month-progress-text"><span>${esc(ctx.t("masteredCount", { done: masteredTotal, total: cards.length }))}</span><strong>${idx + 1} / ${cards.length}</strong></div>
          <div class="progress-line"><span style="width:${pct}%"></span></div>
        </div>
        <div class="flashcard-stage">
          <div class="flashcard ${tk.fcFlipped ? "flipped" : ""}" data-fc-action="flip" role="button" tabindex="0" aria-label="${esc(ctx.t("flipCard"))}">
            <div class="flashcard-face">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span class="pill pill-info">${esc(card.category)}</span>
                ${status === "mastered" ? `<span class="pill pill-success">${esc(ctx.t("markMastered"))}</span>` : status === "review" ? `<span class="pill pill-medium">${esc(ctx.t("markReview"))}</span>` : `<span class="task-meta">${esc(ctx.t("questionLabel"))}</span>`}
              </div>
              <div class="flashcard-q">${esc(card.q)}</div>
              <div class="task-meta" style="text-align:center">${esc(ctx.t("clickToFlip"))}</div>
            </div>
            <div class="flashcard-face flashcard-back">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span class="pill pill-success">${esc(ctx.t("answerLabel"))}</span>
                <span class="tag">${esc(card.category)}</span>
              </div>
              <div class="flashcard-a">${esc(card.a)}</div>
              <div class="task-meta" style="text-align:center">${esc(ctx.t("clickToFlip"))}</div>
            </div>
          </div>
        </div>
        <div class="flashcard-actions">
          <div class="header-actions">
            <button type="button" class="btn btn-secondary" data-fc-action="prev">${esc(ctx.t("prevCard"))}</button>
            <button type="button" class="btn btn-secondary" data-fc-action="flip">${esc(ctx.t("flipCard"))}</button>
            <button type="button" class="btn btn-secondary" data-fc-action="next">${esc(ctx.t("nextCard"))}</button>
          </div>
          <div class="header-actions">
            <button type="button" class="btn ${status === "review" ? "btn-primary" : "btn-secondary"}" data-fc-mark="review">${esc(ctx.t("markReview"))}</button>
            <button type="button" class="btn btn-emerald" data-fc-mark="mastered">✓ ${esc(ctx.t("markMastered"))}</button>
          </div>
        </div>`;
    }

    function toolkit() {
      const tab = ctx.toolkitState.tab;
      return `
        <div class="page-header"><div><h1>${esc(ctx.t("toolkit"))}</h1><p>${esc(ctx.t("toolkitSub"))}</p></div></div>
        <div class="toolkit-tabs" role="tablist">
          <button type="button" class="toolkit-tab ${tab === "subnet" ? "active" : ""}" data-toolkit-tab="subnet" role="tab" aria-selected="${tab === "subnet"}">${esc(ctx.t("tabSubnet"))}</button>
          <button type="button" class="toolkit-tab ${tab === "cli" ? "active" : ""}" data-toolkit-tab="cli" role="tab" aria-selected="${tab === "cli"}">${esc(ctx.t("tabCli"))}</button>
          <button type="button" class="toolkit-tab ${tab === "study" ? "active" : ""}" data-toolkit-tab="study" role="tab" aria-selected="${tab === "study"}">${esc(ctx.t("tabStudy"))}</button>
        </div>
        <div id="toolkitBody">${tab === "subnet" ? subnetCalc() : tab === "cli" ? cliReference() : studyDeck()}</div>`;
    }

    function noteCards() {
      const state = ctx.getState();
      const f = ctx.filters;
      const search = f.noteSearch.toLowerCase();
      const list = state.notes.filter(n =>
        (!f.noteCategory || n.category === f.noteCategory) &&
        (!search || (n.title + " " + n.content + " " + (n.tags || []).join(" ")).toLowerCase().includes(search))
      );
      if (!list.length) return `<p class="task-meta">${esc(ctx.t("noNotesFound"))}</p>`;
      return list.map(n => `
        <article class="card item-card note-card">
          <div><span class="tag">${esc(n.category)}</span></div>
          <h3>${esc(n.title)}</h3>
          <div class="note-content">${esc(n.content.replace(/```[a-z]*\n?/gi, ""))}</div>
          <div class="tag-row" style="margin:10px 0">${(n.tags || []).map(tag => `<span class="tag">#${esc(tag)}</span>`).join("")}</div>
          <div class="item-meta">
            <button class="btn btn-secondary" type="button" data-read-note="${esc(n.id)}">${esc(ctx.t("readNote"))}</button>
            <div class="item-actions">
              <button class="icon-button" type="button" data-export-note="${esc(n.id)}" title="${esc(ctx.t("exportMd"))}" aria-label="${esc(ctx.t("exportMd"))}">⬇</button>
              <button class="icon-button" type="button" data-edit-note="${esc(n.id)}" title="${esc(ctx.t("edit"))}" aria-label="${esc(ctx.t("edit"))}">✎</button>
              <button class="icon-button danger-icon" type="button" data-delete-note="${esc(n.id)}" title="${esc(ctx.t("delete"))}" aria-label="${esc(ctx.t("delete"))}">×</button>
            </div>
          </div>
        </article>`).join("");
    }

    function notes() {
      const f = ctx.filters;
      return `
        <div class="page-header">
          <div><h1>${esc(ctx.t("notes"))}</h1><p>${esc(ctx.t("notesSub"))}</p></div>
          <div class="header-actions"><button class="btn btn-primary" type="button" data-action="add-note">+ ${esc(ctx.t("addNote"))}</button></div>
        </div>
        <div class="toolbar">
          <input id="noteSearch" type="search" value="${esc(f.noteSearch)}" placeholder="${esc(ctx.t("searchNotes"))}">
          <select id="noteCategory">
            <option value="">${esc(ctx.t("allCategories"))}</option>
            ${NOTE_CATEGORIES.map(c => `<option value="${esc(c)}" ${f.noteCategory === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
          </select>
        </div>
        <div class="card-grid" id="noteGrid">${noteCards()}</div>`;
    }

    function certs() {
      const state = ctx.getState();
      return `
        <div class="page-header"><div><h1>${esc(ctx.t("certs"))}</h1><p>${esc(ctx.t("certsSub"))}</p></div></div>
        <div class="card-grid">${state.certifications.map(c => {
          const pct = Math.max(0, Math.min(100, Number(c.readiness) || 0));
          return `<article class="card item-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <span class="tag">${esc(c.provider)}</span>
              <span class="pill ${c.status === "Completed" || c.status === "Ready" ? "pill-success" : "pill-info"}">${esc(ctx.t(c.status))}</span>
            </div>
            <h3>${esc(c.name)}</h3>
            <div class="tag-row" style="margin-bottom:12px">${(c.topics || []).map(tp => `<span class="tag">${esc(tp)}</span>`).join("")}</div>
            <div class="month-progress-text"><span>${esc(ctx.t("readiness"))}</span><strong>${pct}%</strong></div>
            <div class="progress-line" style="margin-bottom:12px"><span style="width:${pct}%"></span></div>
            <div class="item-meta">
              <span>${esc(ctx.t("target"))}: ${esc(c.target || ctx.t("notSet"))}</span>
              <button class="icon-button" type="button" data-edit-cert="${esc(c.id)}" title="${esc(ctx.t("edit"))}" aria-label="${esc(ctx.t("edit"))}">✎</button>
            </div>
          </article>`;
        }).join("")}</div>`;
    }

    function resourceCards() {
      const state = ctx.getState();
      const f = ctx.filters;
      const search = f.resourceSearch.toLowerCase();
      const list = state.resources.filter(r =>
        (!f.resourceCategory || r.category === f.resourceCategory) &&
        (!f.resourceMonth || String(r.month || 1) === String(f.resourceMonth)) &&
        (!f.resourceLevel || r.level === f.resourceLevel) &&
        (!search || `${r.name} ${r.description} ${r.category} ${r.format || ""}`.toLowerCase().includes(search))
      );
      if (!list.length) return `<p class="task-meta">${esc(ctx.t("noResourcesFound"))}</p>`;
      return list.map(r => {
        const lvlClass = safeClass(r.level || "Intermediate", ["beginner", "intermediate", "advanced"], "intermediate");
        return `<article class="card item-card">
          <div class="course-badges">
            <span class="pill pill-info">${esc(ctx.t("monthLabel"))} ${r.month || 1}</span>
            <span class="pill pill-${lvlClass}">${esc(ctx.t(r.level || "Intermediate"))}</span>
            <span class="tag">${esc(r.category)}</span>
            ${r.format ? `<span class="tag">${esc(r.format)}</span>` : ""}
            ${r.duration ? `<span class="tag">${esc(r.duration)}</span>` : ""}
          </div>
          <h3>${esc(r.name)}</h3>
          <p>${esc(r.description)}</p>
          <div class="item-meta">
            <a class="btn btn-secondary" href="${esc(safeUrl(r.url))}" target="_blank" rel="noopener noreferrer">${esc(ctx.t("openResource"))}</a>
            <div class="item-actions">
              <button class="icon-button ${r.completed ? "active-check" : ""}" type="button" data-toggle-resource="${esc(r.id)}" title="${esc(r.completed ? ctx.t("markIncomplete") : ctx.t("markCompleted"))}" aria-label="${esc(r.completed ? ctx.t("markIncomplete") : ctx.t("markCompleted"))}">${r.completed ? "✓" : "○"}</button>
              <button class="icon-button danger-icon" type="button" data-delete-resource="${esc(r.id)}" title="${esc(ctx.t("delete"))}" aria-label="${esc(ctx.t("delete"))}">×</button>
            </div>
          </div>
        </article>`;
      }).join("");
    }

    function resources() {
      const state = ctx.getState();
      const f = ctx.filters;
      const categories = [...new Set(state.resources.map(r => r.category).filter(Boolean))];
      const total = state.resources.length;
      const done = state.resources.filter(r => r.completed).length;
      const pct = total ? Math.round((done / total) * 100) : 0;
      return `
        <div class="page-header">
          <div><h1>${esc(ctx.t("resources"))}</h1><p>${esc(ctx.t("resourcesSub"))}</p></div>
          <div class="header-actions"><button class="btn btn-primary" type="button" data-action="add-resource">+ ${esc(ctx.t("addResource"))}</button></div>
        </div>
        <div class="card course-progress-bar">
          <div class="course-progress-track">
            <div class="month-progress-text"><span>${esc(ctx.t("coursesCompletedCount", { done, total }))}</span><strong>${pct}%</strong></div>
            <div class="progress-line"><span style="width:${pct}%"></span></div>
          </div>
          <span class="pill pill-success">${esc(ctx.t("freeTag"))} · 12 ${esc(ctx.t("monthLabel"))}</span>
        </div>
        <div class="toolbar">
          <input id="resourceSearch" type="search" value="${esc(f.resourceSearch)}" placeholder="${esc(ctx.t("searchResources"))}">
          <select id="resourceMonth">
            <option value="">${esc(ctx.t("allMonths"))}</option>
            ${(root.InfraData.roadmap || []).map(m => `<option value="${m.month}" ${String(f.resourceMonth) === String(m.month) ? "selected" : ""}>${esc(ctx.t("monthLabel"))} ${m.month} · ${esc(ctx.monthTitle(m))}</option>`).join("")}
          </select>
          <select id="resourceCategory">
            <option value="">${esc(ctx.t("allCategories"))}</option>
            ${categories.map(c => `<option value="${esc(c)}" ${f.resourceCategory === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
          </select>
          <select id="resourceLevel">
            <option value="">${esc(ctx.t("allLevels"))}</option>
            <option value="Beginner" ${f.resourceLevel === "Beginner" ? "selected" : ""}>${esc(ctx.t("Beginner"))}</option>
            <option value="Intermediate" ${f.resourceLevel === "Intermediate" ? "selected" : ""}>${esc(ctx.t("Intermediate"))}</option>
            <option value="Advanced" ${f.resourceLevel === "Advanced" ? "selected" : ""}>${esc(ctx.t("Advanced"))}</option>
          </select>
        </div>
        <div class="resource-grid" id="resourceGrid">${resourceCards()}</div>`;
    }

    function analytics() {
      const state = ctx.getState();
      const rm = root.InfraData.roadmap || [];
      const stats = domain.taskStats(state);
      const monthBars = rm.map(m => ({ label: String(m.month), value: domain.monthProgress(state, rm, m.month) }));
      const projectAvg = state.projects.length
        ? Math.round(state.projects.reduce((a, p) => a + Math.max(0, Math.min(100, Number(p.progress) || 0)), 0) / state.projects.length)
        : 0;
      const totalMins = domain.totalLoggedMinutesAllTime(state);
      const completedHours = Number((totalMins / 60).toFixed(1));
      const cells = [];
      for (let ago = 83; ago >= 0; ago--) {
        const dateStr = shiftDate(ago);
        const mins = domain.dayActivityMinutes(state, dateStr);
        const level = mins >= 120 ? "level-4" : mins >= 60 ? "level-3" : mins >= 30 ? "level-2" : mins > 0 ? "level-1" : "";
        const tip = ctx.t("heatmapDayTooltip", { date: dateStr, mins });
        cells.push(`<div class="heatmap-cell ${level}" title="${esc(tip)}" aria-label="${esc(tip)}"></div>`);
      }

      return `
        <div class="page-header">
          <div><h1>${esc(ctx.t("analytics"))}</h1><p>${esc(ctx.t("analyticsSub"))}</p></div>
          <div class="header-actions">
            <button class="btn btn-secondary" type="button" data-action="export-json">${esc(ctx.t("exportJson"))}</button>
            <button class="btn btn-secondary" type="button" data-action="export-csv">${esc(ctx.t("exportCsv"))}</button>
            <button class="btn btn-primary" type="button" data-action="print">${esc(ctx.t("print"))}</button>
          </div>
        </div>
        <section class="stats-grid">
          ${statCard(ctx.t("progress"), domain.overallProgress(state, rm) + "%", ctx.t("weightedMilestones"), ICONS.analytics)}
          ${statCard(ctx.t("completed"), stats.rate + "%", ctx.t("taskCompletion"), ICONS.tasks, "emerald")}
          ${statCard(ctx.t("projects"), projectAvg + "%", ctx.t("projectCompletion"), ICONS.projects)}
          ${statCard(ctx.t("studyHours"), `${completedHours} ${ctx.t("hoursUnit")}`, ctx.t("completedFocusedTime"), ICONS.clock, "emerald")}
        </section>
        <div class="analytics-grid">
          <div class="card">
            <div class="card-header"><h2>${esc(ctx.t("monthlyProgress"))}</h2></div>
            <div class="card-body">
              <div class="chart-bars">
                ${monthBars.map(b => `
                  <div class="chart-bar-wrap" title="${esc(ctx.t("monthLabel"))} ${b.label}: ${b.value}%">
                    <span class="chart-value">${b.value}%</span>
                    <div class="chart-bar" style="height:${Math.max(4, Math.round(b.value * 1.35))}px"></div>
                    <div class="chart-label">${b.label}</div>
                  </div>`).join("")}
              </div>
            </div>
          </div>
          <div class="card">
            <div class="card-header">
              <h2>${esc(ctx.t("skillsDevelopment"))}</h2>
              <button class="btn btn-secondary" type="button" data-action="edit-skills">${esc(ctx.t("updateSkills"))}</button>
            </div>
            <div class="card-body">
              ${Object.entries(state.skills).map(([name, value]) => `
                <div style="margin:10px 0">
                  <div class="month-progress-text"><span>${esc(name)}</span><strong>${value}%</strong></div>
                  <div class="progress-line"><span style="width:${value}%"></span></div>
                </div>`).join("")}
            </div>
          </div>
        </div>
        <div class="card heatmap-card">
          <div class="card-header">
            <h2>${esc(ctx.t("activityHeatmap"))}</h2>
            <span class="pill pill-info">${esc(ctx.t("totalFocusLogged", { mins: totalMins }))}</span>
          </div>
          <div class="card-body">
            <div class="heatmap-scroll"><div class="heatmap-grid">${cells.join("")}</div></div>
            <div class="heatmap-legend">
              <span>${esc(ctx.t("heatmapLess"))}</span>
              <span class="heatmap-cell"></span><span class="heatmap-cell level-1"></span>
              <span class="heatmap-cell level-2"></span><span class="heatmap-cell level-3"></span>
              <span class="heatmap-cell level-4"></span>
              <span>${esc(ctx.t("heatmapMore"))}</span>
            </div>
          </div>
        </div>`;
    }

    function settings() {
      const state = ctx.getState();
      const aiState = ctx.ai.state;
      const model = state.settings.geminiModel || "gemini-3.8-flash";
      const sessionKey = store.getSessionApiKey();
      const storageKb = store.getStorageUsageKb();
      const isStandalone = window.matchMedia && (window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true);

      const statusPill = aiState.serverConfigured
        ? `<span class="pill pill-success">${esc(ctx.t("geminiStatusOk", { model }))}</span>`
        : aiState.serverMode && sessionKey
          ? `<span class="pill pill-success">${esc(ctx.t("aiStatusSession", { model }))}</span>`
          : aiState.serverMode
            ? `<span class="pill pill-medium">${esc(ctx.t("geminiStatusNoKey"))}</span>`
            : `<span class="pill pill-info">${esc(ctx.t("geminiStatusStatic"))}</span>`;

      return `
        <div class="page-header"><div><h1>${esc(ctx.t("settings"))}</h1><p>${esc(ctx.t("settingsSub"))}</p></div></div>
        <div class="settings-grid">
          <div class="card">
            <div class="card-header"><h2>${esc(ctx.t("preferences"))}</h2></div>
            <div class="card-body">
              <div class="form-grid">
                <div class="form-field">
                  <label for="languageSetting">${esc(ctx.t("language"))}</label>
                  <select class="form-select" id="languageSetting">
                    <option value="en" ${ctx.lang() === "en" ? "selected" : ""}>English</option>
                    <option value="ar" ${ctx.lang() === "ar" ? "selected" : ""}>العربية</option>
                  </select>
                </div>
                <div class="form-field">
                  <label for="themeSetting">${esc(ctx.t("theme"))}</label>
                  <select class="form-select" id="themeSetting">
                    <option value="light" ${state.settings.theme === "light" ? "selected" : ""}>${esc(ctx.t("light"))}</option>
                    <option value="dark" ${state.settings.theme === "dark" ? "selected" : ""}>${esc(ctx.t("dark"))}</option>
                  </select>
                </div>
                <div class="form-field">
                  <label for="hoursSetting">${esc(ctx.t("dailyStudyHours"))}</label>
                  <input class="form-control" id="hoursSetting" type="number" min="1" max="12" value="${state.settings.dailyHours}">
                </div>
              </div>
              <button class="btn btn-primary" type="button" style="margin-top:14px" data-action="save-settings">${esc(ctx.t("savePreferences"))}</button>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2>${esc(ctx.t("dataSafety"))}</h2></div>
            <div class="card-body">
              <p class="task-meta" style="margin-bottom:8px">${esc(ctx.t("dataSafetyDesc"))}</p>
              <p class="task-meta" style="margin-bottom:14px"><strong>${esc(ctx.t("storageUsage", { kb: storageKb }))}</strong></p>
              <div class="header-actions">
                <button class="btn btn-secondary" type="button" data-action="export-json">${esc(ctx.t("backupJson"))}</button>
                <button class="btn btn-secondary" type="button" data-action="import-json">${esc(ctx.t("restoreJson"))}</button>
                ${store.hasAutoBackup() ? `<button class="btn btn-secondary" type="button" data-action="restore-auto">${esc(ctx.t("restoreAutoBackup"))}</button>` : ""}
                <button class="btn btn-danger" type="button" data-action="reset-data">${esc(ctx.t("resetData"))}</button>
              </div>
              <input id="restoreFile" type="file" accept=".json,application/json" hidden>
            </div>
          </div>
          <div class="card" style="grid-column:1 / -1">
            <div class="card-header">
              <h2>${esc(ctx.t("installAppTitle"))}</h2>
              <span class="pill ${isStandalone ? "pill-success" : "pill-info"}">${esc(isStandalone ? ctx.t("installInstalled") : ctx.t("installReady"))}</span>
            </div>
            <div class="card-body">
              <p class="task-meta" style="margin-bottom:10px">${esc(ctx.t("installAppDesc"))}</p>
              <div class="task-meta" style="display:grid;gap:6px;margin-bottom:12px">
                <div>• ${esc(ctx.t("installDesktopHint"))}</div>
                <div>• ${esc(ctx.t("installIosHint"))}</div>
              </div>
              ${ctx.canPromptInstall() ? `<button class="btn btn-primary" type="button" data-action="install-pwa">${esc(ctx.t("installNow"))}</button>` : ""}
            </div>
          </div>
          <div class="card" style="grid-column:1 / -1">
            <div class="card-header"><h2>✦ ${esc(ctx.t("geminiSettingsTitle"))}</h2>${statusPill}</div>
            <div class="card-body">
              <p class="task-meta" style="margin-bottom:14px">${esc(ctx.t("geminiSettingsDesc"))}</p>
              <div class="form-grid">
                <div class="form-field">
                  <label for="geminiModelSetting">${esc(ctx.t("geminiModelLabel"))}</label>
                  <select class="form-select mono" id="geminiModelSetting" dir="ltr">
                    <option value="gemini-3.8-flash" ${model === "gemini-3.8-flash" ? "selected" : ""}>gemini-3.8-flash (Recommended)</option>
                    <option value="gemini-4-argon" ${model === "gemini-4-argon" ? "selected" : ""}>gemini-4-argon (Deep Reasoning)</option>
                    <option value="gemini-3.5-flash-lite" ${model === "gemini-3.5-flash-lite" ? "selected" : ""}>gemini-3.5-flash-lite (Fast)</option>
                  </select>
                </div>
                <div class="form-field">
                  <label for="geminiSessionKeyInput">${esc(ctx.t("geminiSessionKeyLabel"))}</label>
                  <input class="form-control mono" id="geminiSessionKeyInput" type="password" value="${esc(sessionKey)}" placeholder="${esc(ctx.t("geminiSessionKeyPlaceholder"))}" autocomplete="off" dir="ltr">
                </div>
              </div>
              <div class="header-actions" style="margin-top:14px">
                <button class="btn btn-primary" type="button" data-action="save-gemini">${esc(ctx.t("geminiSaveBtn"))}</button>
                <button class="btn btn-secondary" type="button" data-action="test-gemini">${esc(ctx.t("geminiTestBtn"))}</button>
                <button class="btn btn-secondary" type="button" data-action="copy-gem-prompt">${esc(ctx.t("geminiCopyGemBtn"))}</button>
              </div>
            </div>
          </div>
        </div>`;
    }

    // ==================== DIALOG FORM TEMPLATES ====================
    function formErrorBox() {
      return `<div class="form-error-banner" id="dialogFormError" role="alert" hidden></div>`;
    }

    function taskForm(task) {
      task = task || { title: "", description: "", date: localIso(), duration: 30, category: "Networking", priority: "Medium", status: "Pending", notes: "" };
      return `${formErrorBox()}<div class="form-grid">
        <div class="form-field full"><label>${esc(ctx.t("taskTitle"))}</label><input class="form-control" name="title" value="${esc(task.title)}" minlength="2" maxlength="200" required></div>
        <div class="form-field full"><label>${esc(ctx.t("description"))}</label><textarea class="form-control" name="description" maxlength="2000">${esc(task.description)}</textarea></div>
        <div class="form-field"><label>${esc(ctx.t("date"))}</label><input class="form-control" type="date" name="date" value="${esc(task.date)}"></div>
        <div class="form-field"><label>${esc(ctx.t("durationMin"))}</label><input class="form-control" type="number" name="duration" min="5" max="480" value="${task.duration}"></div>
        <div class="form-field"><label>${esc(ctx.t("category"))}</label><input class="form-control" name="category" value="${esc(task.category)}" maxlength="80"></div>
        <div class="form-field"><label>${esc(ctx.t("priority"))}</label><select class="form-select" name="priority">
          <option value="Low" ${task.priority === "Low" ? "selected" : ""}>${esc(ctx.t("Low"))}</option>
          <option value="Medium" ${task.priority === "Medium" ? "selected" : ""}>${esc(ctx.t("Medium"))}</option>
          <option value="High" ${task.priority === "High" ? "selected" : ""}>${esc(ctx.t("High"))}</option>
        </select></div>
        <div class="form-field"><label>${esc(ctx.t("status"))}</label><select class="form-select" name="status">
          <option value="Pending" ${task.status === "Pending" ? "selected" : ""}>${esc(ctx.t("Pending"))}</option>
          <option value="In progress" ${task.status === "In progress" ? "selected" : ""}>${esc(ctx.t("In progress"))}</option>
          <option value="Completed" ${task.status === "Completed" ? "selected" : ""}>${esc(ctx.t("Completed"))}</option>
        </select></div>
        <div class="form-field full"><label>${esc(ctx.t("notesField"))}</label><textarea class="form-control" name="notes" maxlength="4000">${esc(task.notes || "")}</textarea></div>
      </div>`;
    }

    function projectForm(project) {
      project = project || { name: "", description: "", technologies: [], status: "Not started", progress: 0, start: "", target: "", steps: [], notes: "" };
      return `${formErrorBox()}<div class="form-grid">
        <div class="form-field full"><label>${esc(ctx.t("projectName"))}</label><input class="form-control" name="name" value="${esc(project.name)}" minlength="2" maxlength="200" required></div>
        <div class="form-field full"><label>${esc(ctx.t("description"))}</label><textarea class="form-control" name="description" maxlength="2000">${esc(project.description || "")}</textarea></div>
        <div class="form-field full"><label>${esc(ctx.t("technologies"))}</label><input class="form-control" name="technologies" value="${esc((project.technologies || []).join(", "))}"></div>
        <div class="form-field"><label>${esc(ctx.t("status"))}</label><select class="form-select" name="status" id="projectStatusInput">
          <option value="Not started" ${project.status === "Not started" ? "selected" : ""}>${esc(ctx.t("Not started"))}</option>
          <option value="In progress" ${project.status === "In progress" ? "selected" : ""}>${esc(ctx.t("In progress"))}</option>
          <option value="Completed" ${project.status === "Completed" ? "selected" : ""}>${esc(ctx.t("Completed"))}</option>
        </select></div>
        <div class="form-field"><label>${esc(ctx.t("completionPct"))}</label><input class="form-control" type="number" name="progress" id="projectProgressInput" min="0" max="100" value="${project.progress || 0}"></div>
        <div class="form-field"><label>${esc(ctx.t("startDate"))}</label><input class="form-control" type="date" name="start" value="${esc(project.start || "")}"></div>
        <div class="form-field"><label>${esc(ctx.t("targetDate"))}</label><input class="form-control" type="date" name="target" value="${esc(project.target || "")}"></div>
        <div class="form-field full"><label>${esc(ctx.t("implSteps"))}</label><textarea class="form-control" name="steps">${esc((project.steps || []).join("\n"))}</textarea></div>
        <div class="form-field full"><label>${esc(ctx.t("notesEvidence"))}</label><textarea class="form-control" name="notes">${esc(project.notes || "")}</textarea></div>
      </div>`;
    }

    function labGuideHtml(lab) {
      const checkedSet = new Set(lab.checkedItems || []);
      return `
        <div class="lab-detail-section"><h4>${esc(ctx.t("objective"))}</h4><div class="lab-detail-box">${esc(lab.objective || "-")}</div></div>
        <div class="form-grid" style="margin-bottom:14px">
          <div class="lab-detail-section" style="margin:0"><h4>${esc(ctx.t("topology"))}</h4><div class="lab-detail-box">${esc(lab.topology || "-")}</div></div>
          <div class="lab-detail-section" style="margin:0"><h4>${esc(ctx.t("addressing"))}</h4><div class="lab-detail-box">${esc(lab.addressing || "-")}</div></div>
        </div>
        <div class="lab-detail-section"><h4>${esc(ctx.t("configSteps"))}</h4><ol class="detail-list" style="margin-top:4px">${(lab.steps || []).map(s => `<li>${esc(s)}</li>`).join("")}</ol></div>
        <div class="lab-detail-section"><h4>${esc(ctx.t("completionChecklist"))}</h4>
          <ul class="check-list">${(lab.checklist || []).map((item, idx) => {
            const checked = checkedSet.has(idx);
            return `<li><label class="check-item ${checked ? "checked" : ""}"><input type="checkbox" data-lab-check-id="${esc(lab.id)}" data-lab-check-idx="${idx}" ${checked ? "checked" : ""}><span>${esc(item)}</span></label></li>`;
          }).join("")}</ul>
        </div>
        ${lab.expected ? `<div class="lab-detail-section"><h4>${esc(ctx.t("expectedResults"))}</h4><div class="lab-detail-box">${esc(lab.expected)}</div></div>` : ""}
        ${lab.troubleshooting ? `<div class="lab-detail-section"><h4>${esc(ctx.t("troubleshootingScenarios"))}</h4><div class="lab-detail-box">${esc(lab.troubleshooting)}</div></div>` : ""}
        ${lab.notes ? `<div class="lab-detail-section"><h4>${esc(ctx.t("notesField"))}</h4><div class="lab-detail-box">${esc(lab.notes)}</div></div>` : ""}`;
    }

    function labForm(lab) {
      lab = lab || { title: "", objective: "", software: [], difficulty: "Beginner", topology: "", addressing: "", steps: [], checklist: [], checkedItems: [], expected: "", troubleshooting: "", notes: "" };
      return `${formErrorBox()}<div class="form-grid">
        <div class="form-field full"><label>${esc(ctx.t("labTitle"))}</label><input class="form-control" name="title" value="${esc(lab.title)}" minlength="2" maxlength="200" required></div>
        <div class="form-field full"><label>${esc(ctx.t("objective"))}</label><textarea class="form-control" name="objective">${esc(lab.objective || "")}</textarea></div>
        <div class="form-field"><label>${esc(ctx.t("reqSoftware"))}</label><input class="form-control" name="software" value="${esc((lab.software || []).join(", "))}"></div>
        <div class="form-field"><label>${esc(ctx.t("difficulty"))}</label><select class="form-select" name="difficulty">
          <option value="Beginner" ${lab.difficulty === "Beginner" ? "selected" : ""}>${esc(ctx.t("Beginner"))}</option>
          <option value="Intermediate" ${lab.difficulty === "Intermediate" ? "selected" : ""}>${esc(ctx.t("Intermediate"))}</option>
          <option value="Advanced" ${lab.difficulty === "Advanced" ? "selected" : ""}>${esc(ctx.t("Advanced"))}</option>
        </select></div>
        <div class="form-field full"><label>${esc(ctx.t("topology"))}</label><textarea class="form-control" name="topology">${esc(lab.topology || "")}</textarea></div>
        <div class="form-field full"><label>${esc(ctx.t("addressing"))}</label><textarea class="form-control" name="addressing">${esc(lab.addressing || "")}</textarea></div>
        <div class="form-field full"><label>${esc(ctx.t("configSteps"))}</label><textarea class="form-control" name="steps">${esc((lab.steps || []).join("\n"))}</textarea></div>
        <div class="form-field full"><label>${esc(ctx.t("completionChecklist"))}</label><textarea class="form-control" name="checklist">${esc((lab.checklist || []).join("\n"))}</textarea></div>
        <div class="form-field full"><label>${esc(ctx.t("expectedResults"))}</label><textarea class="form-control" name="expected">${esc(lab.expected || "")}</textarea></div>
        <div class="form-field full"><label>${esc(ctx.t("troubleshootingScenarios"))}</label><textarea class="form-control" name="troubleshooting">${esc(lab.troubleshooting || "")}</textarea></div>
        <div class="form-field full"><label>${esc(ctx.t("notesField"))}</label><textarea class="form-control" name="notes">${esc(lab.notes || "")}</textarea></div>
      </div>`;
    }

    function noteForm(note) {
      note = note || { title: "", category: "Networking", tags: [], content: "" };
      return `${formErrorBox()}<div class="form-grid">
        <div class="form-field full"><label>${esc(ctx.t("title"))}</label><input class="form-control" name="title" value="${esc(note.title)}" minlength="2" maxlength="200" required></div>
        <div class="form-field"><label>${esc(ctx.t("category"))}</label><select class="form-select" name="category">${NOTE_CATEGORIES.map(c => `<option value="${esc(c)}" ${note.category === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></div>
        <div class="form-field"><label>${esc(ctx.t("tags"))}</label><input class="form-control" name="tags" value="${esc((note.tags || []).join(", "))}"></div>
        <div class="form-field full"><label>${esc(ctx.t("noteContent"))}</label><textarea class="form-control mono" name="content" style="min-height:180px">${esc(note.content || "")}</textarea></div>
      </div>`;
    }

    function resourceForm() {
      return `${formErrorBox()}<div class="form-grid">
        <div class="form-field full"><label>${esc(ctx.t("resourceName"))}</label><input class="form-control" name="name" minlength="2" maxlength="200" required></div>
        <div class="form-field full"><label>${esc(ctx.t("description"))}</label><textarea class="form-control" name="description"></textarea></div>
        <div class="form-field"><label>${esc(ctx.t("category"))}</label><input class="form-control" name="category" value="Networking" required></div>
        <div class="form-field"><label>${esc(ctx.t("courseMonthField"))}</label><select class="form-select" name="month">${(root.InfraData.roadmap || []).map(m => `<option value="${m.month}">${esc(ctx.t("monthLabel"))} ${m.month} · ${esc(ctx.monthTitle(m))}</option>`).join("")}</select></div>
        <div class="form-field"><label>${esc(ctx.t("courseLevelField"))}</label><select class="form-select" name="level">
          <option value="Beginner">${esc(ctx.t("Beginner"))}</option>
          <option value="Intermediate" selected>${esc(ctx.t("Intermediate"))}</option>
          <option value="Advanced">${esc(ctx.t("Advanced"))}</option>
        </select></div>
        <div class="form-field"><label>${esc(ctx.t("courseFormatField"))}</label><input class="form-control" name="format" value="Official Path"></div>
        <div class="form-field full"><label>${esc(ctx.t("resourceUrl"))}</label><input class="form-control" type="url" name="url" placeholder="https://..." required></div>
      </div>`;
    }

    function certForm(cert) {
      return `${formErrorBox()}<div class="form-grid">
        <div class="form-field full"><label>${esc(ctx.t("certification"))}</label><input class="form-control" name="name" value="${esc(cert.name)}" minlength="2" required></div>
        <div class="form-field"><label>${esc(ctx.t("learningStatus"))}</label><select class="form-select" name="status" id="certStatusInput">
          <option value="Not started" ${cert.status === "Not started" ? "selected" : ""}>${esc(ctx.t("Not started"))}</option>
          <option value="In progress" ${cert.status === "In progress" ? "selected" : ""}>${esc(ctx.t("In progress"))}</option>
          <option value="Ready" ${cert.status === "Ready" ? "selected" : ""}>${esc(ctx.t("Ready"))}</option>
          <option value="Completed" ${cert.status === "Completed" ? "selected" : ""}>${esc(ctx.t("Completed"))}</option>
        </select></div>
        <div class="form-field"><label>${esc(ctx.t("examReadiness"))}</label><input class="form-control" type="number" name="readiness" id="certReadinessInput" min="0" max="100" value="${cert.readiness || 0}"></div>
        <div class="form-field"><label>${esc(ctx.t("targetExamDate"))}</label><input class="form-control" type="date" name="target" value="${esc(cert.target || "")}"></div>
        <div class="form-field full"><label>${esc(ctx.t("studyResources"))}</label><textarea class="form-control" name="resources">${esc(cert.resources || "")}</textarea></div>
        <div class="form-field full"><label>${esc(ctx.t("personalNotes"))}</label><textarea class="form-control" name="notes">${esc(cert.notes || "")}</textarea></div>
      </div>`;
    }

    function flashcardForm() {
      return `${formErrorBox()}<div class="form-grid">
        <div class="form-field full"><label>${esc(ctx.t("category"))}</label><select class="form-select" name="category">${STUDY_CATEGORIES.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}</select></div>
        <div class="form-field full"><label>${esc(ctx.t("fcQuestion"))}</label><textarea class="form-control" name="q" required></textarea></div>
        <div class="form-field full"><label>${esc(ctx.t("fcAnswer"))}</label><textarea class="form-control" name="a" required></textarea></div>
      </div>`;
    }

    return {
      dashboard, roadmap, tasks, taskList, planner, projects, labs, labenv,
      toolkit, subnetCalc, cliReference, cliCards, studyDeck,
      notes, noteCards, certs, resources, resourceCards, analytics, settings,
      formatNoteContentHtml, getActiveCodeBlock,
      taskForm, projectForm, labGuideHtml, labForm, noteForm, resourceForm, certForm, flashcardForm
    };
  }

  root.InfraApp.views = { createViews };
})(typeof globalThis !== "undefined" ? globalThis : window);
