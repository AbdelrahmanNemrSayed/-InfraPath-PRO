(function (root) {
  "use strict";

  root.InfraApp = root.InfraApp || {};

  function createViews(ctx) {
    const i18n = root.InfraApp.i18n;
    const domain = root.InfraApp.domain;
    const store = root.InfraApp.store;
    const {
      DAYS_ORDER, NOTE_CATEGORIES, SUBJECT_CATEGORIES, NOTION_SECTIONS, STUDY_CATEGORIES, LAB_PRESETS, ICONS,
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
      const isAr = state.settings?.lang === "ar";
      const completedLessons = state.simulator?.profile?.completedLessons || [];
      const getNextLesson = root.InfraData?.getNextIncompleteLesson || (() => (root.InfraData?.CURRICULUM?.[0]));
      const activeLesson = getNextLesson(completedLessons) || (root.InfraData?.CURRICULUM?.[0]);
      const activeLessonId = activeLesson ? activeLesson.id : "lesson-1-1";
      const isLessonDone = completedLessons.includes(activeLessonId);
      const lessonTitle = activeLesson ? (isAr ? activeLesson.titleAr : activeLesson.titleEn) : "Networking Fundamentals";
      const lessonSummary = activeLesson ? (isAr ? activeLesson.summaryAr : activeLesson.summaryEn) : "";
      const lessonDomain = activeLesson ? (ctx.t(activeLesson.domain) || activeLesson.domain) : ctx.t("Networking");
      const lessonMinutes = activeLesson ? activeLesson.estimatedMinutes : 35;
      const lessonMonth = activeLesson ? activeLesson.month : 1;

      return `
        <div class="page-header">
          <div><h1>${esc(ctx.t("welcome"))}</h1><p>${esc(ctx.t("overview"))}</p></div>
          <div class="header-actions">
            <button class="btn btn-secondary" type="button" data-action="goto-toolkit">${esc(ctx.t("toolkit"))}</button>
            <button class="btn btn-primary" type="button" data-action="add-task">+ ${esc(ctx.t("addTask"))}</button>
          </div>
        </div>
        <section class="sim-learn-hero-card">
          <div class="sim-hero-glow"></div>
          <div class="sim-hero-content">
            <div class="sim-hero-header">
              <div class="sim-hero-badge-row">
                <span class="sim-hero-station-badge"><span class="nav-icon" aria-hidden="true" style="display:inline-flex;width:14px;height:14px;margin-inline-end:4px">${ICONS.spark || ""}</span>${esc(ctx.t("todayStudyStation"))}</span>
                <span class="pill pill-info">${esc(ctx.t("monthLabel"))} ${lessonMonth} · ${esc(lessonDomain)}</span>
                <span class="sim-hero-time-pill"><span class="nav-icon" aria-hidden="true" style="display:inline-flex;width:13px;height:13px;margin-inline-end:4px">${ICONS.clock || ""}</span>${lessonMinutes} ${esc(ctx.t("minutesUnit") || "min")}</span>
                ${isLessonDone ? `<span class="pill pill-success">${esc(ctx.t("completed"))}</span>` : ""}
              </div>
              <h2 class="sim-hero-title">${esc(lessonTitle)}</h2>
              <p class="sim-hero-desc">${esc(lessonSummary)}</p>
            </div>
            
            <div class="sim-hero-stages-row">
              <div class="sim-stage-pill ${isLessonDone ? 'is-complete' : 'is-active'}">
                <span class="sim-stage-num">1</span>
                <span class="sim-stage-name">${esc(ctx.t("conceptGuide"))}</span>
              </div>
              <span class="sim-stage-arrow flip-rtl" aria-hidden="true">${ICONS.chevronRight || "›"}</span>
              <div class="sim-stage-pill ${isLessonDone ? 'is-complete' : 'is-active'}">
                <span class="sim-stage-num">2</span>
                <span class="sim-stage-name">${esc(ctx.t("practicalSteps"))}</span>
              </div>
              <span class="sim-stage-arrow flip-rtl" aria-hidden="true">${ICONS.chevronRight || "›"}</span>
              <div class="sim-stage-pill ${isLessonDone ? 'is-complete' : 'is-pending'}">
                <span class="sim-stage-num">3</span>
                <span class="sim-stage-name">${esc(ctx.t("knowledgeCheck"))}</span>
              </div>
            </div>
          </div>
          
          <div class="sim-hero-actions">
            <a href="#learn?id=${encodeURIComponent(activeLessonId)}" class="btn btn-primary sim-hero-cta">
              <span>${isLessonDone ? esc(ctx.t("continueLesson")) : esc(ctx.t("startTodaySession"))}</span>
              <span class="flip-rtl" aria-hidden="true" style="display:inline-flex;width:14px;height:14px">${ICONS.chevronRight || "›"}</span>
            </a>
            <div class="sim-hero-sublinks">
              <a href="#simulator" class="btn btn-secondary btn-sm">${esc(ctx.t("simulator"))}</a>
              <a href="#roadmap" class="btn btn-secondary btn-sm">${esc(ctx.t("roadmap"))}</a>
            </div>
          </div>
        </section>
        <section class="next-action-card">
          <div>
            <span class="next-action-badge"><span class="nav-icon" aria-hidden="true" style="display:inline-flex;width:13px;height:13px;margin-inline-end:4px">${ICONS.activity || ""}</span>${esc(ctx.t("nextActionBadge"))}</span>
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
        </section>
        ${(() => {
          const dailyPool = [
            {
              qEn: "A host on 192.168.10.50/24 cannot ping 10.20.0.10, even though it can ping 192.168.10.1. What is the most likely root cause?",
              qAr: "جهاز بعنوان 192.168.10.50/24 لا يستطيع عمل Ping على 10.20.0.10 رغم نجاحه مع 192.168.10.1. ما السبب الأرجح؟",
              optsEn: ["Missing or wrong Default Gateway", "Duplicate MAC on VLAN 10", "DNS server offline", "STP blocking port"],
              optsAr: ["عدم ضبط أو خطأ في البوابة الافتراضية (Default Gateway)", "تعارض MAC في VLAN 10", "توقف خادم DNS", "حجب المنفذ عبر STP"],
              ans: 0
            },
            {
              qEn: "Which subnet mask provides exactly 62 usable host IPv4 addresses per subnet?",
              qAr: "أي قناع شبكة يوفر 62 عنوان IPv4 صالحاً للأجهزة في الشبكة الفرعية الواحدة؟",
              optsEn: ["255.255.255.128 (/25)", "255.255.255.192 (/26)", "255.255.255.224 (/27)", "255.255.255.240 (/28)"],
              optsAr: ["255.255.255.128 (/25)", "255.255.255.192 (/26)", "255.255.255.224 (/27)", "255.255.255.240 (/28)"],
              ans: 1
            },
            {
              qEn: "On a Cisco switch, which command verifies 802.1Q trunking status and native VLAN?",
              qAr: "على سويتش Cisco، أي أمر يتحقق من حالة الـ Trunk 802.1Q والـ Native VLAN؟",
              optsEn: ["show ip route", "show interfaces trunk", "show arp", "show version"],
              optsAr: ["show ip route", "show interfaces trunk", "show arp", "show version"],
              ans: 1
            }
          ];
          const todayIso = localIso();
          const dayNum = parseInt(todayIso.replace(/-/g, ""), 10) || 0;
          const dc = dailyPool[dayNum % dailyPool.length];
          const doneToday = state.dailyChallengeCompletedDate === todayIso;
          const opts = isAr ? dc.optsAr : dc.optsEn;
          return `
            <section class="card" style="margin-top:16px;border-inline-start:4px solid var(--cyan)">
              <div class="card-header">
                <div style="display:flex;align-items:center;gap:8px">
                  <span>⚡</span>
                  <h2 style="margin:0">${esc(ctx.t("dailyNocChallengeTitle"))}</h2>
                  <span class="pill ${doneToday ? "pill-success" : "pill-info"}">${doneToday ? esc(ctx.t("completed")) : "+50 XP"}</span>
                </div>
                <span class="task-meta">${esc(todayIso)}</span>
              </div>
              <div class="card-body">
                <p style="font-weight:600;margin:0 0 12px">${esc(isAr ? dc.qAr : dc.qEn)}</p>
                <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(220px, 1fr));gap:8px">
                  ${opts.map((o, idx) => `
                    <button type="button" class="btn ${doneToday && idx === dc.ans ? "btn-emerald" : "btn-secondary"}" style="justify-content:flex-start;text-align:start;height:auto;padding:8px 12px" data-daily-noc-choice="${idx}" data-daily-noc-ans="${dc.ans}" ${doneToday ? "disabled" : ""}>
                      ${esc(o)}
                    </button>
                  `).join("")}
                </div>
              </div>
            </section>
          `;
        })()}`;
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

    function syncStatusPill(status) {
      if (status === "Synced") return `<span class="pill pill-success">${esc(ctx.t("notionSynced"))}</span>`;
      if (status === "Failed") return `<span class="pill pill-high">${esc(ctx.t("notionFailed"))}</span>`;
      return `<span class="pill pill-medium">${esc(ctx.t("notionPending"))}</span>`;
    }

    function formatSyncTime(isoStr) {
      if (!isoStr) return ctx.t("notionNeverSynced");
      try {
        const d = new Date(isoStr);
        if (Number.isNaN(d.getTime())) return isoStr;
        return d.toLocaleString(ctx.lang() === "ar" ? "ar-EG" : "en-US", {
          year: "numeric", month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit"
        });
      } catch (_) {
        return isoStr;
      }
    }

    function noteCards() {
      const state = ctx.getState();
      const f = ctx.filters;
      const search = f.noteSearch.toLowerCase();
      const subjMap = Object.fromEntries((state.subjects || []).map(s => [s.id, s]));
      const notionRt = ctx.notion?.runtime || {};
      const list = state.notes.filter(n =>
        (!f.noteCategory || n.category === f.noteCategory) &&
        (!f.noteSubject || (f.noteSubject === "__none__" ? !n.subjectId : n.subjectId === f.noteSubject)) &&
        (!search || (n.title + " " + n.content + " " + (n.tags || []).join(" ")).toLowerCase().includes(search))
      );
      if (!list.length) return `<p class="task-meta">${esc(ctx.t("noNotesFound"))}</p>`;
      return list.map(n => {
        const subj = n.subjectId ? subjMap[n.subjectId] : null;
        const nMeta = n.notion || { syncStatus: "Pending", url: "", lastError: "" };
        const isSyncing = notionRt.busy && notionRt.busyTarget === n.id;
        return `
        <article class="card item-card note-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:6px">
            <div class="tag-row">
              <span class="tag">${esc(n.category)}</span>
              ${subj ? `<span class="pill pill-info">${esc(subj.name)}</span>` : ""}
            </div>
            ${syncStatusPill(nMeta.syncStatus)}
          </div>
          <h3>${esc(n.title)}</h3>
          <div class="note-content">${esc(n.content.replace(/```[a-z]*\n?/gi, ""))}</div>
          <div class="tag-row" style="margin:10px 0">${(n.tags || []).map(tag => `<span class="tag">#${esc(tag)}</span>`).join("")}</div>
          ${nMeta.syncStatus === "Failed" && nMeta.lastError ? `<p class="sync-err-inline">${esc(nMeta.lastError)}</p>` : ""}
          <div class="item-meta">
            <div class="item-actions">
              <button class="btn btn-secondary" type="button" data-read-note="${esc(n.id)}">${esc(ctx.t("readNote"))}</button>
              ${notionRt.connected ? `<button class="btn btn-secondary" type="button" data-sync-note="${esc(n.id)}" ${isSyncing ? "disabled" : ""}>${esc(isSyncing ? ctx.t("notionSyncing") : (nMeta.syncStatus === "Failed" ? ctx.t("notionRetryItemBtn") : ctx.t("notionSyncItemBtn")))}</button>` : ""}
              ${nMeta.url ? `<a class="btn btn-secondary" href="${esc(safeUrl(nMeta.url))}" target="_blank" rel="noopener noreferrer" title="${esc(ctx.t("notionOpenPageBtn"))}">↗</a>` : ""}
            </div>
            <div class="item-actions">
              <button class="icon-button" type="button" data-export-note="${esc(n.id)}" title="${esc(ctx.t("exportMd"))}" aria-label="${esc(ctx.t("exportMd"))}">⬇</button>
              <button class="icon-button" type="button" data-edit-note="${esc(n.id)}" title="${esc(ctx.t("edit"))}" aria-label="${esc(ctx.t("edit"))}">✎</button>
              <button class="icon-button danger-icon" type="button" data-delete-note="${esc(n.id)}" title="${esc(ctx.t("delete"))}" aria-label="${esc(ctx.t("delete"))}">×</button>
            </div>
          </div>
        </article>`;
      }).join("");
    }

    function subjectCards() {
      const state = ctx.getState();
      const subjects = state.subjects || [];
      const notionRt = ctx.notion?.runtime || {};
      if (!subjects.length) {
        return `<p class="task-meta">${esc(ctx.t("noSubjectsYet"))}</p>`;
      }
      return subjects.map(s => {
        const linkedCount = (state.notes || []).filter(n => n.subjectId === s.id).length;
        const pct = Math.max(0, Math.min(100, Number(s.progress) || 0));
        const sMeta = s.notion || { syncStatus: "Pending", url: "", lastError: "" };
        const isSyncing = notionRt.busy && notionRt.busyTarget === s.id;
        return `
        <article class="card item-card subject-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px">
            <div class="tag-row">
              <span class="tag">${esc(s.category)}</span>
              <span class="pill pill-${safeClass(s.priority || "Medium", ["low", "medium", "high"], "medium")}">${esc(ctx.t(s.priority || "Medium"))}</span>
            </div>
            ${syncStatusPill(sMeta.syncStatus)}
          </div>
          <h3>${esc(s.name)}</h3>
          <p>${esc(s.description || "-")}</p>
          <div class="month-progress-text">
            <span>${esc(ctx.t("linkedNotesCount", { count: linkedCount }))} · ${esc(ctx.t(s.status || "In progress"))}</span>
            <strong>${pct}%</strong>
          </div>
          <div class="progress-line" style="margin-bottom:10px"><span style="width:${pct}%"></span></div>
          <div class="tag-row" style="margin-bottom:10px">${(s.tags || []).map(tag => `<span class="tag">#${esc(tag)}</span>`).join("")}</div>
          ${sMeta.syncStatus === "Failed" && sMeta.lastError ? `<p class="sync-err-inline">${esc(sMeta.lastError)}</p>` : ""}
          <div class="item-meta">
            <div class="item-actions">
              <button class="btn btn-secondary" type="button" data-filter-subject="${esc(s.id)}">${esc(ctx.t("linkedNotesCount", { count: linkedCount }))}</button>
              ${notionRt.connected ? `<button class="btn btn-secondary" type="button" data-sync-subject="${esc(s.id)}" ${isSyncing ? "disabled" : ""}>${esc(isSyncing ? ctx.t("notionSyncing") : ctx.t("notionSyncItemBtn"))}</button>` : ""}
              ${sMeta.url ? `<a class="btn btn-secondary" href="${esc(safeUrl(sMeta.url))}" target="_blank" rel="noopener noreferrer">${esc(ctx.t("notionOpenPageBtn"))}</a>` : ""}
            </div>
            <div class="item-actions">
              <button class="icon-button" type="button" data-edit-subject="${esc(s.id)}" title="${esc(ctx.t("edit"))}" aria-label="${esc(ctx.t("edit"))}">✎</button>
              <button class="icon-button danger-icon" type="button" data-delete-subject="${esc(s.id)}" title="${esc(ctx.t("delete"))}" aria-label="${esc(ctx.t("delete"))}">×</button>
            </div>
          </div>
        </article>`;
      }).join("");
    }

    function notes() {
      const state = ctx.getState();
      const f = ctx.filters;
      const notionRt = ctx.notion?.runtime || {};
      const notionBadge = notionRt.connected
        ? `<span class="pill pill-success">${esc(ctx.t("notionStatusConnected"))}</span>`
        : `<span class="pill pill-medium">${esc(ctx.t("notionStatusDisconnected"))}</span>`;
      return `
        <div class="page-header">
          <div><h1>${esc(ctx.t("learningJournalTitle"))}</h1><p>${esc(ctx.t("notesSub"))}</p></div>
          <div class="header-actions">
            <a class="btn btn-secondary" href="#notion">${esc(ctx.t("notion"))} ${notionBadge}</a>
            <button class="btn btn-secondary" type="button" data-action="add-subject">+ ${esc(ctx.t("addSubject"))}</button>
            <button class="btn btn-primary" type="button" data-action="add-note">+ ${esc(ctx.t("addNote"))}</button>
          </div>
        </div>
        <section style="margin-bottom:20px">
          <div class="section-subheader">
            <h2>${esc(ctx.t("subjectsSectionTitle"))}</h2>
            <span class="task-meta">${(state.subjects || []).length}</span>
          </div>
          <div class="card-grid" id="subjectGrid">${subjectCards()}</div>
        </section>

        <section style="margin-bottom:24px">
          <div class="section-subheader">
            <h2>📚 ${esc(ctx.t("runbooksTitle"))}</h2>
            <span class="task-meta">${(root.InfraData?.engineeringRunbooks || []).length} Runbooks</span>
          </div>
          <div class="card-grid" style="grid-template-columns:repeat(auto-fit, minmax(320px, 1fr))">
            ${(root.InfraData?.engineeringRunbooks || []).map(rb => {
              const lang = state.settings.language === "ar" ? "ar" : "en";
              const title = lang === "ar" && rb.titleAr ? rb.titleAr : rb.title;
              const summary = lang === "ar" && rb.summaryAr ? rb.summaryAr : rb.summary;
              const sevClass = rb.severity.includes("P1") ? "pill-danger" : "pill-warning";
              return `
                <div class="card" style="margin-bottom:0;display:flex;flex-direction:column;justify-content:space-between">
                  <div class="card-body">
                    <div style="display:flex;justify-content:space-between;margin-bottom:8px">
                      <span class="pill pill-sm ${sevClass}">${esc(rb.severity)}</span>
                      <span style="font-size:11px;color:var(--muted)">⏱ ${rb.estimatedMinutes}m · ${esc(rb.category)}</span>
                    </div>
                    <h3 style="font-size:15px;margin:6px 0">${esc(title)}</h3>
                    <p style="font-size:12px;color:var(--muted);line-height:1.5;margin-bottom:12px">${esc(summary)}</p>
                    <details style="font-size:12px;margin-top:10px;background:var(--surface-2);padding:10px;border-radius:6px">
                      <summary style="cursor:pointer;font-weight:600;color:var(--primary)">View Step-by-Step SOP (${rb.steps.length} Steps)</summary>
                      <ol style="margin:10px 0 0 16px;padding:0;line-height:1.6">
                        ${rb.steps.map(st => `
                          <li style="margin-bottom:8px">
                            <strong>${esc(lang === "ar" && st.titleAr ? st.titleAr : st.title)}:</strong>
                            <pre class="mono" style="background:#0d1117;color:#38bdf8;padding:6px;border-radius:4px;font-size:11px;margin:4px 0;overflow-x:auto">${esc(st.command)}</pre>
                            <span style="font-size:11px;color:var(--muted)">✓ ${esc(st.validation)}</span>
                          </li>
                        `).join("")}
                      </ol>
                    </details>
                  </div>
                  <div class="card-footer" style="padding:10px 16px;background:var(--surface-2);border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:center">
                    <span style="font-size:11px;color:var(--muted)">${esc(rb.targetSystems)}</span>
                    <button type="button" class="btn btn-sm btn-secondary" data-action="copy-runbook" data-runbook-id="${esc(rb.id)}">
                      📋 Copy Markdown
                    </button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </section>
        <div class="toolbar">
          <input id="noteSearch" type="search" value="${esc(f.noteSearch)}" placeholder="${esc(ctx.t("searchNotes"))}">
          <select id="noteSubject">
            <option value="">${esc(ctx.t("allSubjects"))}</option>
            <option value="__none__" ${f.noteSubject === "__none__" ? "selected" : ""}>${esc(ctx.t("unassignedSubject"))}</option>
            ${(state.subjects || []).map(s => `<option value="${esc(s.id)}" ${f.noteSubject === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
          </select>
          <select id="noteCategory">
            <option value="">${esc(ctx.t("allCategories"))}</option>
            ${NOTE_CATEGORIES.map(c => `<option value="${esc(c)}" ${f.noteCategory === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
          </select>
        </div>
        <div class="card-grid" id="noteGrid">${noteCards()}</div>`;
    }

    function notion() {
      const state = ctx.getState();
      const rt = ctx.notion?.runtime || {};
      const nState = state.notion || {};
      const counts = ctx.notion ? ctx.notion.getSummaryCounts() : {
        totalSubjects: 0, totalNotes: 0, syncedSubjects: 0, syncedNotes: 0, failedCount: 0, pendingCount: 0
      };

      const statusBadge = rt.connected
        ? `<span class="pill pill-success">${esc(ctx.t("notionStatusConnected"))}</span>`
        : !rt.serverMode
          ? `<span class="pill pill-info">${esc(ctx.t("notionStatusStatic"))}</span>`
          : !rt.oauthConfigured
            ? `<span class="pill pill-medium">${esc(ctx.t("notionStatusOauthMissing"))}</span>`
            : `<span class="pill pill-medium">${esc(ctx.t("notionStatusDisconnected"))}</span>`;

      const wsSections = nState.sectionPages || {};
      const rows = [
        ...(state.subjects || []).map(s => ({
          type: "subject",
          id: s.id,
          title: s.name,
          category: s.category,
          notion: s.notion || { syncStatus: "Pending", url: "", lastSyncedAt: "", lastError: "" }
        })),
        ...(state.notes || []).map(n => ({
          type: "note",
          id: n.id,
          title: n.title,
          category: n.category,
          notion: n.notion || { syncStatus: "Pending", url: "", lastSyncedAt: "", lastError: "" }
        }))
      ];

      return `
        <div class="page-header">
          <div>
            <h1>${esc(ctx.t("notion"))}</h1>
            <p>${esc(ctx.t("notionSub"))}</p>
          </div>
          <div class="header-actions">
            ${statusBadge}
            ${rt.connected
              ? `<button class="btn btn-primary" type="button" data-action="notion-sync-all" ${rt.busy ? "disabled" : ""}>${esc(rt.busy && rt.busyTarget === "all" ? ctx.t("notionSyncing") : ctx.t("notionSyncNowBtn"))}</button>
                 <button class="btn btn-secondary" type="button" data-action="notion-retry-failed" ${rt.busy || !counts.failedCount ? "disabled" : ""}>${esc(ctx.t("notionRetryFailedBtn"))} (${counts.failedCount})</button>
                 ${nState.rootPageUrl ? `<a class="btn btn-secondary" href="${esc(safeUrl(nState.rootPageUrl))}" target="_blank" rel="noopener noreferrer">${esc(ctx.t("notionOpenWorkspaceBtn"))}</a>` : ""}
                 <button class="btn btn-danger" type="button" data-action="notion-disconnect" ${rt.busy ? "disabled" : ""}>${esc(ctx.t("notionDisconnectBtn"))}</button>`
              : `<button class="btn btn-primary" type="button" data-action="notion-connect" ${!rt.serverMode || !rt.oauthConfigured ? "disabled" : ""}>${esc(ctx.t("notionConnectBtn"))}</button>`
            }
          </div>
        </div>

        <section class="stats-grid">
          ${statCard(ctx.t("notionWorkspaceLabel"), rt.connected ? (rt.workspaceName || "Notion") : ctx.t("notionStatusDisconnected"), rt.connected ? `API ${rt.apiVersion}` : ctx.t("notionAuthRequiredHint"), ICONS.notion, rt.connected ? "emerald" : "")}
          ${statCard(ctx.t("notionSyncedSubjects"), `${counts.syncedSubjects} / ${counts.totalSubjects}`, ctx.t("subjectsSectionTitle"), ICONS.projects)}
          ${statCard(ctx.t("notionSyncedNotes"), `${counts.syncedNotes} / ${counts.totalNotes}`, ctx.t("notes"), ICONS.notes, "emerald")}
          ${statCard(ctx.t("notionPendingCount"), `${counts.pendingCount} / ${counts.failedCount}`, `${ctx.t("notionPendingCount")} · ${ctx.t("notionFailedCount")}`, ICONS.clock)}
        </section>

        ${(!rt.serverMode || !rt.oauthConfigured) ? `
          <div class="card" style="margin-bottom:16px">
            <div class="card-header">
              <h2>${esc(ctx.t("notionSetupGuideTitle"))}</h2>
              ${statusBadge}
            </div>
            <div class="card-body">
              <p class="task-meta" style="margin-bottom:12px">${esc(ctx.t("notionSetupGuideDesc"))}</p>
              <div class="form-grid">
                <div class="form-field full">
                  <label>${esc(ctx.t("notionRedirectUriLabel"))}</label>
                  <div style="display:flex;gap:8px;align-items:center">
                    <input class="form-control mono" value="${esc(rt.redirectUri)}" readonly dir="ltr">
                    <button type="button" class="btn btn-secondary" data-action="copy-notion-redirect">${esc(ctx.t("copy"))}</button>
                  </div>
                </div>
                <div class="form-field full">
                  <label>${esc(ctx.t("notionEnvVarsLabel"))}</label>
                  <div class="code-block-wrap" style="margin:0">
                    <pre class="code-pre" dir="ltr">NOTION_CLIENT_ID=your-public-integration-client-id
NOTION_CLIENT_SECRET=your-public-integration-client-secret
NOTION_REDIRECT_URI=${esc(rt.redirectUri)}</pre>
                  </div>
                </div>
              </div>
            </div>
          </div>` : ""}

        <div class="analytics-grid" style="margin-bottom:16px">
          <div class="card">
            <div class="card-header">
              <h2>${esc(ctx.t("notionWorkspaceStructureTitle"))}</h2>
              <span class="pill ${rt.structureReady ? "pill-success" : "pill-medium"}">${esc(rt.structureReady ? ctx.t("notionStructureReady") : ctx.t("notionStructurePending"))}</span>
            </div>
            <div class="card-body">
              ${rt.connected ? `
                <div class="form-field" style="margin-bottom:12px">
                  <label for="notionParentPageSelect">${esc(ctx.t("notionParentPageLabel"))}</label>
                  <div style="display:flex;gap:8px;flex-wrap:wrap">
                    <select class="form-select" id="notionParentPageSelect" style="flex:1;min-width:200px">
                      <option value="">${esc(ctx.t("notionParentPagePlaceholder"))}</option>
                      ${rt.availablePages.map(p => `<option value="${esc(p.id)}" ${p.id === (nState.parentPageId || rt.parentPageId) ? "selected" : ""}>${esc(p.title)}</option>`).join("")}
                      ${(nState.parentPageId && !rt.availablePages.some(p => p.id === nState.parentPageId))
                        ? `<option value="${esc(nState.parentPageId)}" selected>${esc(nState.parentPageTitle || nState.parentPageId)}</option>`
                        : ""}
                    </select>
                    <button type="button" class="btn btn-secondary" data-action="notion-refresh-pages" ${rt.loadingPages ? "disabled" : ""}>${esc(ctx.t("notionRefreshPagesBtn"))}</button>
                    <button type="button" class="btn btn-primary" data-action="notion-setup-workspace" ${rt.busy ? "disabled" : ""}>${esc(rt.busy && rt.busyTarget === "workspace" ? ctx.t("notionSyncing") : ctx.t("notionSetupWorkspaceBtn"))}</button>
                  </div>
                  <p class="task-meta" style="margin-top:6px">${esc(ctx.t("notionParentPageHint"))}</p>
                </div>` : `<p class="task-meta" style="margin-bottom:12px">${esc(ctx.t("notionAuthRequiredHint"))}</p>`}

              <div class="notion-links-row">
                <div>
                  <span class="task-meta">${esc(ctx.t("notionRootPageLabel"))}</span>
                  <div>${nState.rootPageUrl
                    ? `<a href="${esc(safeUrl(nState.rootPageUrl))}" target="_blank" rel="noopener noreferrer"><strong>MY LEARNING KNOWLEDGE BASE ↗</strong></a>`
                    : `<strong>MY LEARNING KNOWLEDGE BASE</strong>`}</div>
                </div>
                <div>
                  <span class="task-meta">${esc(ctx.t("notionDatabaseLabel"))}</span>
                  <div>${nState.databaseUrl
                    ? `<a href="${esc(safeUrl(nState.databaseUrl))}" target="_blank" rel="noopener noreferrer"><strong>MY LEARNING DATABASE ↗</strong></a>`
                    : `<strong>MY LEARNING DATABASE</strong>`}</div>
                </div>
                <div>
                  <span class="task-meta">${esc(ctx.t("notionLastSyncLabel"))}</span>
                  <div><strong>${esc(formatSyncTime(nState.lastSyncAt))}</strong></div>
                </div>
              </div>

              <div class="notion-sections-grid">
                ${NOTION_SECTIONS.map(sec => {
                  const info = wsSections[sec];
                  const ready = Boolean(info && info.id);
                  return `<div class="notion-sec-chip ${ready ? "ready" : ""}">
                    <span>${ready ? "✓" : "○"}</span>
                    ${ready && info.url
                      ? `<a href="${esc(safeUrl(info.url))}" target="_blank" rel="noopener noreferrer">${esc(sec)}</a>`
                      : `<span>${esc(sec)}</span>`}
                  </div>`;
                }).join("")}
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header"><h2>${esc(ctx.t("notionAutoSyncLabel"))}</h2></div>
            <div class="card-body">
              <label class="notion-toggle-row">
                <input type="checkbox" id="notionAutoSyncToggle" ${nState.autoSync ? "checked" : ""}>
                <div>
                  <strong>${esc(ctx.t("notionAutoSyncLabel"))}</strong>
                  <p class="task-meta" style="margin-top:2px">${esc(ctx.t("notionAutoSyncHint"))}</p>
                </div>
              </label>
              <div style="margin-top:16px">
                <h3 style="font-size:14px;margin-bottom:8px">${esc(ctx.t("notionSyncHistoryTitle"))}</h3>
                ${(nState.history || []).length ? `
                  <div class="notion-history-list">
                    ${nState.history.slice(0, 12).map(h => `
                      <div class="notion-history-item">
                        <div>
                          <strong>${esc(h.target)}</strong>
                          <div class="task-meta">${esc(h.message)} · ${esc(formatSyncTime(h.timestamp))}</div>
                        </div>
                        ${syncStatusPill(h.status)}
                      </div>`).join("")}
                  </div>` : `<p class="task-meta">${esc(ctx.t("notionNoHistory"))}</p>`}
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2>${esc(ctx.t("notionSyncQueueTitle"))}</h2>
            <span class="task-meta">${rows.length}</span>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>${esc(ctx.t("notionTableType"))}</th>
                  <th>${esc(ctx.t("notionTableItem"))}</th>
                  <th>${esc(ctx.t("notionTableStatus"))}</th>
                  <th>${esc(ctx.t("notionTableUpdated"))}</th>
                  <th>${esc(ctx.t("notionTableActions"))}</th>
                </tr>
              </thead>
              <tbody>
                ${rows.map(r => {
                  const isBusy = rt.busy && rt.busyTarget === r.id;
                  return `<tr>
                    <td><span class="tag">${esc(r.type === "subject" ? ctx.t("notionTypeSubject") : ctx.t("notionTypeNote"))}</span></td>
                    <td>
                      <strong>${esc(r.title)}</strong>
                      <div class="task-meta">${esc(r.category)}${r.notion.lastError ? ` · <span class="sync-err-inline">${esc(r.notion.lastError)}</span>` : ""}</div>
                    </td>
                    <td>${syncStatusPill(r.notion.syncStatus)}</td>
                    <td class="task-meta">${esc(formatSyncTime(r.notion.lastSyncedAt))}</td>
                    <td>
                      <div class="item-actions">
                        <button type="button" class="btn btn-secondary" ${r.type === "subject" ? `data-sync-subject="${esc(r.id)}"` : `data-sync-note="${esc(r.id)}"`} ${!rt.connected || isBusy ? "disabled" : ""}>${esc(isBusy ? ctx.t("notionSyncing") : (r.notion.syncStatus === "Failed" ? ctx.t("notionRetryItemBtn") : ctx.t("notionSyncItemBtn")))}</button>
                        ${r.notion.url ? `<a class="btn btn-secondary" href="${esc(safeUrl(r.notion.url))}" target="_blank" rel="noopener noreferrer">${esc(ctx.t("open"))} ↗</a>` : ""}
                      </div>
                    </td>
                  </tr>`;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>`;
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
            <button class="btn btn-primary" type="button" data-action="export-portfolio">📄 ${esc(ctx.t("exportPortfolioBtn"))}</button>
            <button class="btn btn-secondary" type="button" data-action="export-json">${esc(ctx.t("exportJson"))}</button>
            <button class="btn btn-secondary" type="button" data-action="export-csv">${esc(ctx.t("exportCsv"))}</button>
            <button class="btn btn-secondary" type="button" data-action="print">${esc(ctx.t("print"))}</button>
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
            <div class="card-header">
              <h2>${esc(ctx.t("dataSafety"))}</h2>
              <span class="pill pill-success">✓ ${esc(ctx.t("stateIntegrityVerified"))}</span>
            </div>
            <div class="card-body">
              <p class="task-meta" style="margin-bottom:8px">${esc(ctx.t("dataSafetyDesc"))}</p>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:14px">
                <strong>${esc(ctx.t("storageUsage", { kb: storageKb }))}</strong> · <span class="pill pill-info">${esc(typeof store.getStorageEngine === "function" && store.getStorageEngine() === "indexeddb" ? ctx.t("storageEngineIdb") : ctx.t("storageEngineLs"))}</span>
                <span class="mono" style="font-size:11px;color:var(--muted);word-break:break-all">SHA-256 [${domain.computeContentHash(state)}]</span>
              </div>
              <div class="header-actions" style="margin-bottom:16px">
                <button class="btn btn-secondary" type="button" data-action="export-json">${esc(ctx.t("backupJson"))}</button>
                <button class="btn btn-secondary" type="button" data-action="import-json">${esc(ctx.t("restoreJson"))}</button>
                ${store.hasAutoBackup() ? `<button class="btn btn-secondary" type="button" data-action="restore-auto">${esc(ctx.t("restoreAutoBackup"))}</button>` : ""}
                <button class="btn btn-danger" type="button" data-action="reset-data">${esc(ctx.t("resetData"))}</button>
              </div>
              <input id="restoreFile" type="file" accept=".json,application/json" hidden>

              <!-- Rotating 5-Slot Autobackup Buffer -->
              <div style="border-top:1px solid var(--border);padding-top:14px;margin-top:14px">
                <h4 style="font-size:13px;margin:0 0 8px 0">🔄 ${esc(ctx.t("rotatingBackupsTitle"))}</h4>
                <div class="table-responsive">
                  <table class="data-table" style="font-size:12px">
                    <thead>
                      <tr>
                        <th>${esc(ctx.t("backupSlot"))}</th>
                        <th>${esc(ctx.t("backupTimestamp"))}</th>
                        <th>${esc(ctx.t("backupSize"))}</th>
                        <th>${esc(ctx.t("backupHash"))}</th>
                        <th>${esc(ctx.t("actions"))}</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${(typeof store.listAutoBackupSlots === "function" ? store.listAutoBackupSlots() : []).length === 0 ? `
                        <tr><td colspan="5" style="text-align:center;color:var(--muted)">${esc(ctx.t("backupEmptyNote"))}</td></tr>
                      ` : (store.listAutoBackupSlots()).map(s => `
                        <tr>
                          <td><strong>Slot #${s.slot}</strong></td>
                          <td>${esc(s.timestamp)}</td>
                          <td class="mono">${Math.round(s.bytes / 1024)} KB</td>
                          <td class="mono" style="color:var(--cyan)">[${esc(s.hash)}]</td>
                          <td>
                            <button type="button" class="btn btn-sm btn-secondary" data-action="restore-auto-slot" data-slot="${s.slot}">
                              ↺ ${esc(ctx.t("restoreSlotBtn"))}
                            </button>
                          </td>
                        </tr>
                      `).join("")}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
          <div class="card" style="grid-column:1 / -1">
            <div class="card-header">
              <div style="display:flex;align-items:center;gap:12px">
                <img src="assets/icons/brand-mark.png" alt="InfraPath Pro" style="width:36px;height:36px;border-radius:8px;border:1px solid var(--border);object-fit:cover">
                <div>
                  <h2 style="margin:0">${esc(ctx.t("installAppTitle"))}</h2>
                  <small style="color:var(--muted)">InfraPath Pro PWA</small>
                </div>
              </div>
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
          <div class="card" style="grid-column:1 / -1;text-align:center;padding:24px 16px;background:var(--surface)">
            <img src="assets/icons/logo.png" alt="InfraPath Pro" style="max-width:340px;width:100%;height:auto;border-radius:12px;margin:0 auto 12px;display:block;box-shadow:0 8px 24px rgba(0,0,0,0.35);border:1px solid var(--border)">
            <p class="task-meta" style="margin:0;font-weight:700;color:var(--text);letter-spacing:1px">DISCOVER • MANAGE • MONITOR • OPTIMIZE</p>
            <p class="task-meta" style="margin:6px 0 0;font-size:12px">InfraPath Pro — 12-Month Infrastructure &amp; Network Engineer Learning Workspace</p>
          </div>
        </div>`;
    }

    // ==================== IPAM (IP ADDRESS MANAGEMENT) ====================
    function ipam() {
      const state = ctx.getState();
      const ipamState = ctx.ipamState || { tab: "overview", spaceFilter: "", vlanFilter: "", netFilter: "", search: "", statusFilter: "", typeFilter: "" };
      const tab = ipamState.tab || "overview";

      const spaces = state.ipam_spaces || [];
      const vlans = state.ipam_vlans || [];
      const networks = state.ipam_networks || [];
      const addresses = state.ipam_addresses || [];
      const devices = state.ipam_devices || [];

      // Compute Global Stats
      const totalSpaces = spaces.length;
      const totalNetworks = networks.length;
      const totalVlans = vlans.length;
      const totalAssigned = addresses.length;

      let globalCapacity = 0;
      let globalAvailable = 0;
      const netStatsMap = new Map();

      networks.forEach(net => {
        const netAddrs = addresses.filter(a => a.networkId === net.id);
        const util = domain.computeIpamUtilization(net, netAddrs);
        netStatsMap.set(net.id, util);
        globalCapacity += util.totalHosts;
        globalAvailable += util.availableHosts;
      });

      const overallUtilPct = globalCapacity > 0
        ? Math.min(100, Math.round(((globalCapacity - globalAvailable) / globalCapacity) * 100))
        : 0;

      // Filtered subsets
      const sFilter = ipamState.spaceFilter || "";
      const vFilter = ipamState.vlanFilter || "";
      const nFilter = ipamState.netFilter || "";
      const q = (ipamState.search || "").toLowerCase().trim();

      const filteredSpaces = spaces.filter(s =>
        !q || (s.name + " " + (s.description || "") + " " + (s.vrf || "")).toLowerCase().includes(q)
      );

      const filteredVlans = vlans.filter(v =>
        (!sFilter || v.addressSpaceId === sFilter) &&
        (!q || (v.name + " " + v.vlanId + " " + (v.description || "")).toLowerCase().includes(q))
      );

      const filteredNetworks = networks.filter(n =>
        (!sFilter || n.addressSpaceId === sFilter) &&
        (!vFilter || n.vlanId === Number(vFilter)) &&
        (!q || (n.name + " " + n.cidr + " " + (n.description || "") + " " + (n.gateway || "")).toLowerCase().includes(q))
      );

      const filteredAddresses = addresses.filter(a => {
        if (nFilter && a.networkId !== nFilter) return false;
        if (sFilter) {
          const net = networks.find(n => n.id === a.networkId);
          if (!net || net.addressSpaceId !== sFilter) return false;
        }
        if (ipamState.statusFilter && a.status !== ipamState.statusFilter) return false;
        if (q) {
          const hay = (a.ip + " " + (a.hostname || "") + " " + (a.mac || "") + " " + (a.purpose || "")).toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const filteredDevices = devices.filter(d => {
        if (ipamState.typeFilter && d.type !== ipamState.typeFilter) return false;
        if (q) {
          const hay = (d.hostname + " " + d.type + " " + (d.vendor || "") + " " + (d.model || "") + " " + (d.location || "")).toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const spaceMap = Object.fromEntries(spaces.map(s => [s.id, s.name]));
      const netMap = Object.fromEntries(networks.map(n => [n.id, n]));
      const devMap = Object.fromEntries(devices.map(d => [d.id, d.hostname]));

      // Sub-tab content rendering
      let tabContent = "";

      if (tab === "overview") {
        tabContent = `
          <div class="stats-grid" style="margin-bottom:18px">
            ${statCard(ctx.t("ipamTotalSpaces"), totalSpaces, ctx.t("ipamVrf"), ICONS.ipam || "", "cyan")}
            ${statCard(ctx.t("ipamTotalNetworks"), totalNetworks, `${globalCapacity} ${ctx.t("ipamUsableRange")}`, ICONS.toolkit || "", "primary")}
            ${statCard(ctx.t("ipamAssignedIps"), totalAssigned, `${globalAvailable} ${ctx.t("ipamAvailable")}`, ICONS.projects || "", "emerald")}
            ${statCard(ctx.t("ipamOverallUtilization"), `${overallUtilPct}%`, `${globalCapacity - globalAvailable} / ${globalCapacity}`, ICONS.analytics || "", overallUtilPct > 85 ? "high" : "cyan")}
          </div>

          <div class="card" style="margin-bottom:18px">
            <div class="card-header">
              <h2>${esc(ctx.t("ipamSubnets"))} &amp; ${esc(ctx.t("ipamUtilization"))}</h2>
              <div class="header-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-ipam-export="networks">${esc(ctx.t("ipamExportCsv"))}</button>
                <button type="button" class="btn btn-primary btn-sm" data-ipam-action="new-network">+ ${esc(ctx.t("ipamNewNetwork"))}</button>
              </div>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>${esc(ctx.t("name"))}</th>
                    <th>${esc(ctx.t("ipamCidr"))}</th>
                    <th>${esc(ctx.t("ipamAddressSpace"))}</th>
                    <th>${esc(ctx.t("ipamVlan"))}</th>
                    <th>${esc(ctx.t("ipamGateway"))}</th>
                    <th>${esc(ctx.t("ipamAssigned"))}</th>
                    <th>${esc(ctx.t("ipamAvailable"))}</th>
                    <th>${esc(ctx.t("ipamUtilization"))}</th>
                    <th>${esc(ctx.t("actions"))}</th>
                  </tr>
                </thead>
                <tbody>
                  ${networks.length ? networks.map(net => {
                    const util = netStatsMap.get(net.id) || { totalHosts: 0, assignedCount: 0, availableHosts: 0, utilizationPct: 0 };
                    const barClass = util.utilizationPct >= 90 ? "full" : util.utilizationPct >= 70 ? "high" : "";
                    return `<tr>
                      <td><strong>${esc(net.name)}</strong></td>
                      <td><span class="mono">${esc(net.cidr)}</span></td>
                      <td>${esc(spaceMap[net.addressSpaceId] || net.addressSpaceId)}</td>
                      <td>${net.vlanId ? `<span class="pill pill-info">VLAN ${net.vlanId}</span>` : "-"}</td>
                      <td><span class="mono">${esc(net.gateway || "-")}</span></td>
                      <td>${util.assignedCount}</td>
                      <td>${util.availableHosts}</td>
                      <td style="min-width:120px">
                        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700"><span>${util.utilizationPct}%</span><span>${util.assignedCount}/${util.totalHosts}</span></div>
                        <div class="ipam-util-bar-wrap"><div class="ipam-util-bar ${barClass}" style="width:${util.utilizationPct}%"></div></div>
                      </td>
                      <td>
                        <button type="button" class="btn btn-secondary btn-sm" data-ipam-view-ips="${esc(net.id)}">${esc(ctx.t("ipamViewIps"))}</button>
                      </td>
                    </tr>`;
                  }).join("") : `<tr><td colspan="9" style="text-align:center;padding:24px;color:var(--muted)">${esc(ctx.t("ipamNoNetworks"))}</td></tr>`}
                </tbody>
              </table>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h2>${esc(ctx.t("ipamAssignedAddresses"))}</h2>
              <div class="header-actions">
                <button type="button" class="btn btn-primary btn-sm" data-ipam-action="assign-ip">+ ${esc(ctx.t("ipamAssignIp"))}</button>
              </div>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>${esc(ctx.t("ipamTabAddresses"))}</th>
                    <th>${esc(ctx.t("ipamHostname"))}</th>
                    <th>${esc(ctx.t("ipamSubnets"))}</th>
                    <th>${esc(ctx.t("status"))}</th>
                    <th>${esc(ctx.t("ipamMac"))}</th>
                    <th>${esc(ctx.t("ipamDeviceType"))}</th>
                    <th>${esc(ctx.t("ipamPurpose"))}</th>
                  </tr>
                </thead>
                <tbody>
                  ${addresses.slice(0, 10).map(a => {
                    const net = netMap[a.networkId];
                    const dev = a.deviceId ? devMap[a.deviceId] : null;
                    const pillClass = a.status === "Assigned" ? "pill-success" : a.status === "Reserved" ? "pill-medium" : "pill-high";
                    return `<tr>
                      <td><strong class="mono">${esc(a.ip)}</strong></td>
                      <td>${esc(a.hostname || "-")}</td>
                      <td><span class="mono">${esc(net ? net.cidr : "-")}</span></td>
                      <td><span class="pill ${pillClass}">${esc(ctx.t(a.status))}</span></td>
                      <td><span class="mono" style="font-size:11px">${esc(a.mac || "-")}</span></td>
                      <td>${dev ? `<span class="ipam-device-badge">${esc(dev)}${a.interfaceName ? ` / ${esc(a.interfaceName)}` : ""}</span>` : "-"}</td>
                      <td style="color:var(--muted)">${esc(a.purpose || "-")}</td>
                    </tr>`;
                  }).join("") || `<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--muted)">${esc(ctx.t("ipamNoAddresses"))}</td></tr>`}
                </tbody>
              </table>
            </div>
          </div>
        `;
      } else if (tab === "spaces") {
        tabContent = `
          <div class="card">
            <div class="card-header">
              <h2>${esc(ctx.t("ipamTabSpaces"))}</h2>
              <div class="header-actions">
                <button type="button" class="btn btn-primary btn-sm" data-ipam-action="new-space">+ ${esc(ctx.t("ipamNewSpace"))}</button>
              </div>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>${esc(ctx.t("name"))}</th>
                    <th>${esc(ctx.t("ipamVrf"))}</th>
                    <th>${esc(ctx.t("description"))}</th>
                    <th>${esc(ctx.t("ipamSubnets"))}</th>
                    <th>${esc(ctx.t("ipamTotalVlans"))}</th>
                    <th>${esc(ctx.t("actions"))}</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredSpaces.length ? filteredSpaces.map(sp => {
                    const spNets = networks.filter(n => n.addressSpaceId === sp.id).length;
                    const spVlans = vlans.filter(v => v.addressSpaceId === sp.id).length;
                    return `<tr>
                      <td><strong>${esc(sp.name)}</strong></td>
                      <td><span class="pill pill-info">${esc(sp.vrf || "default")}</span></td>
                      <td style="color:var(--muted)">${esc(sp.description || "-")}</td>
                      <td>${spNets}</td>
                      <td>${spVlans}</td>
                      <td>
                        <div class="item-actions">
                          <button type="button" class="btn btn-secondary btn-sm" data-ipam-edit-space="${esc(sp.id)}">${esc(ctx.t("edit"))}</button>
                          <button type="button" class="btn btn-danger btn-sm" data-ipam-delete-space="${esc(sp.id)}">${esc(ctx.t("delete"))}</button>
                        </div>
                      </td>
                    </tr>`;
                  }).join("") : `<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--muted)">${esc(ctx.t("ipamNoAddressSpaces"))}</td></tr>`}
                </tbody>
              </table>
            </div>
          </div>
        `;
      } else if (tab === "vlans") {
        tabContent = `
          <div class="card">
            <div class="card-header">
              <h2>${esc(ctx.t("ipamTabVlans"))}</h2>
              <div class="header-actions">
                <button type="button" class="btn btn-primary btn-sm" data-ipam-action="new-vlan">+ ${esc(ctx.t("ipamNewVlan"))}</button>
              </div>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>VLAN ID</th>
                    <th>${esc(ctx.t("name"))}</th>
                    <th>${esc(ctx.t("ipamAddressSpace"))}</th>
                    <th>${esc(ctx.t("ipamGateway"))}</th>
                    <th>${esc(ctx.t("status"))}</th>
                    <th>${esc(ctx.t("description"))}</th>
                    <th>${esc(ctx.t("actions"))}</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredVlans.length ? filteredVlans.map(v => {
                    const pillClass = v.status === "Active" ? "pill-success" : v.status === "Reserved" ? "pill-medium" : "pill-high";
                    return `<tr>
                      <td><strong class="mono" style="font-size:14px;color:var(--cyan)">${v.vlanId}</strong></td>
                      <td><strong>${esc(v.name)}</strong></td>
                      <td>${esc(spaceMap[v.addressSpaceId] || v.addressSpaceId)}</td>
                      <td><span class="mono">${esc(v.gateway || "-")}</span></td>
                      <td><span class="pill ${pillClass}">${esc(ctx.t(v.status || "Active"))}</span></td>
                      <td style="color:var(--muted)">${esc(v.description || "-")}</td>
                      <td>
                        <div class="item-actions">
                          <button type="button" class="btn btn-secondary btn-sm" data-ipam-edit-vlan="${esc(v.id)}">${esc(ctx.t("edit"))}</button>
                          <button type="button" class="btn btn-danger btn-sm" data-ipam-delete-vlan="${esc(v.id)}">${esc(ctx.t("delete"))}</button>
                        </div>
                      </td>
                    </tr>`;
                  }).join("") : `<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--muted)">${esc(ctx.t("ipamNoVlans"))}</td></tr>`}
                </tbody>
              </table>
            </div>
          </div>
        `;
      } else if (tab === "networks") {
        tabContent = `
          <div class="card">
            <div class="card-header">
              <h2>${esc(ctx.t("ipamTabNetworks"))}</h2>
              <div class="header-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-ipam-export="networks">${esc(ctx.t("ipamExportCsv"))}</button>
                <button type="button" class="btn btn-secondary btn-sm" data-ipam-action="import-csv">${esc(ctx.t("ipamImportCsv"))}</button>
                <button type="button" class="btn btn-primary btn-sm" data-ipam-action="new-network">+ ${esc(ctx.t("ipamNewNetwork"))}</button>
              </div>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>${esc(ctx.t("name"))}</th>
                    <th>${esc(ctx.t("ipamCidr"))}</th>
                    <th>${esc(ctx.t("ipamAddressSpace"))}</th>
                    <th>${esc(ctx.t("ipamVlan"))}</th>
                    <th>${esc(ctx.t("ipamGateway"))}</th>
                    <th>${esc(ctx.t("ipamDhcpRange"))}</th>
                    <th>${esc(ctx.t("ipamAssigned"))}</th>
                    <th>${esc(ctx.t("ipamAvailable"))}</th>
                    <th>${esc(ctx.t("ipamUtilization"))}</th>
                    <th>${esc(ctx.t("actions"))}</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredNetworks.length ? filteredNetworks.map(net => {
                    const util = netStatsMap.get(net.id) || { totalHosts: 0, assignedCount: 0, availableHosts: 0, utilizationPct: 0 };
                    const barClass = util.utilizationPct >= 90 ? "full" : util.utilizationPct >= 70 ? "high" : "";
                    const dhcp = (net.dhcpStart && net.dhcpEnd) ? `${net.dhcpStart} - ${net.dhcpEnd}` : "-";
                    return `<tr>
                      <td><strong>${esc(net.name)}</strong></td>
                      <td><span class="mono">${esc(net.cidr)}</span></td>
                      <td>${esc(spaceMap[net.addressSpaceId] || net.addressSpaceId)}</td>
                      <td>${net.vlanId ? `<span class="pill pill-info">VLAN ${net.vlanId}</span>` : "-"}</td>
                      <td><span class="mono">${esc(net.gateway || "-")}</span></td>
                      <td><span class="mono" style="font-size:11px">${esc(dhcp)}</span></td>
                      <td>${util.assignedCount}</td>
                      <td>${util.availableHosts}</td>
                      <td style="min-width:110px">
                        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700"><span>${util.utilizationPct}%</span><span>${util.assignedCount}/${util.totalHosts}</span></div>
                        <div class="ipam-util-bar-wrap"><div class="ipam-util-bar ${barClass}" style="width:${util.utilizationPct}%"></div></div>
                      </td>
                      <td>
                        <div class="item-actions">
                          <button type="button" class="btn btn-secondary btn-sm" data-ipam-view-ips="${esc(net.id)}">${esc(ctx.t("ipamViewIps"))}</button>
                          <button type="button" class="btn btn-secondary btn-sm" data-ipam-edit-network="${esc(net.id)}">${esc(ctx.t("edit"))}</button>
                          <button type="button" class="btn btn-danger btn-sm" data-ipam-delete-network="${esc(net.id)}">${esc(ctx.t("delete"))}</button>
                        </div>
                      </td>
                    </tr>`;
                  }).join("") : `<tr><td colspan="10" style="text-align:center;padding:24px;color:var(--muted)">${esc(ctx.t("ipamNoNetworks"))}</td></tr>`}
                </tbody>
              </table>
            </div>
          </div>
        `;
      } else if (tab === "addresses") {
        const activeNetId = ipamState.netFilter || (networks[0] ? networks[0].id : "");
        const activeNet = networks.find(n => n.id === activeNetId);
        let nextIpsHtml = "";
        if (activeNet) {
          const netAddrs = addresses.filter(a => a.networkId === activeNet.id);
          const nextFree = domain.getNextAvailableIP(activeNet.cidr, netAddrs, activeNet.gateway, 3);
          if (nextFree.length) {
            nextIpsHtml = `
              <div class="ipam-quick-finder">
                <span style="font-size:12px;font-weight:700;color:var(--muted)">${esc(ctx.t("ipamNextAvailableIps"))} (${esc(activeNet.name)}):</span>
                ${nextFree.map(ip => `
                  <button type="button" class="btn btn-secondary btn-sm mono" data-ipam-quick-assign="${esc(ip)}" data-network-id="${esc(activeNet.id)}">+ ${esc(ip)}</button>
                `).join("")}
              </div>`;
          }
        }

        tabContent = `
          ${nextIpsHtml}
          <div class="card">
            <div class="card-header">
              <h2>${esc(ctx.t("ipamTabAddresses"))}</h2>
              <div class="header-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-ipam-export="addresses">${esc(ctx.t("ipamExportCsv"))}</button>
                <button type="button" class="btn btn-secondary btn-sm" data-ipam-action="import-csv">${esc(ctx.t("ipamImportCsv"))}</button>
                <button type="button" class="btn btn-primary btn-sm" data-ipam-action="assign-ip">+ ${esc(ctx.t("ipamAssignIp"))}</button>
              </div>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>${esc(ctx.t("ipamTabAddresses"))}</th>
                    <th>${esc(ctx.t("ipamHostname"))}</th>
                    <th>${esc(ctx.t("ipamSubnets"))}</th>
                    <th>${esc(ctx.t("status"))}</th>
                    <th>${esc(ctx.t("ipamMac"))}</th>
                    <th>${esc(ctx.t("ipamDeviceType"))}</th>
                    <th>${esc(ctx.t("ipamPurpose"))}</th>
                    <th>${esc(ctx.t("actions"))}</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredAddresses.length ? filteredAddresses.map(a => {
                    const net = netMap[a.networkId];
                    const dev = a.deviceId ? devMap[a.deviceId] : null;
                    const pillClass = a.status === "Assigned" ? "pill-success" : a.status === "Reserved" ? "pill-medium" : "pill-high";
                    return `<tr>
                      <td><strong class="mono" style="font-size:13px">${esc(a.ip)}</strong></td>
                      <td><strong>${esc(a.hostname || "-")}</strong></td>
                      <td><span class="mono">${esc(net ? net.cidr : "-")}</span></td>
                      <td><span class="pill ${pillClass}">${esc(ctx.t(a.status))}</span></td>
                      <td><span class="mono" style="font-size:11px">${esc(a.mac || "-")}</span></td>
                      <td>${dev ? `<span class="ipam-device-badge">${esc(dev)}${a.interfaceName ? ` / ${esc(a.interfaceName)}` : ""}</span>` : "-"}</td>
                      <td style="color:var(--muted)">${esc(a.purpose || "-")}</td>
                      <td>
                        <div class="item-actions">
                          <button type="button" class="btn btn-secondary btn-sm" data-ipam-edit-address="${esc(a.id)}">${esc(ctx.t("edit"))}</button>
                          <button type="button" class="btn btn-danger btn-sm" data-ipam-release-address="${esc(a.id)}">${esc(ctx.t("ipamReleaseIp"))}</button>
                        </div>
                      </td>
                    </tr>`;
                  }).join("") : `<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--muted)">${esc(ctx.t("ipamNoAddresses"))}</td></tr>`}
                </tbody>
              </table>
            </div>
          </div>
        `;
      } else if (tab === "devices") {
        tabContent = `
          <div class="card">
            <div class="card-header">
              <h2>${esc(ctx.t("ipamTabDevices"))}</h2>
              <div class="header-actions">
                <button type="button" class="btn btn-primary btn-sm" data-ipam-action="new-device">+ ${esc(ctx.t("ipamNewDevice"))}</button>
              </div>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>${esc(ctx.t("ipamHostname"))}</th>
                    <th>${esc(ctx.t("ipamDeviceType"))}</th>
                    <th>${esc(ctx.t("ipamVendorModel"))}</th>
                    <th>${esc(ctx.t("ipamLocation"))}</th>
                    <th>${esc(ctx.t("ipamInterfaces"))}</th>
                    <th>${esc(ctx.t("actions"))}</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredDevices.length ? filteredDevices.map(d => {
                    return `<tr>
                      <td><strong style="font-size:13px">${esc(d.hostname)}</strong></td>
                      <td><span class="pill pill-info">${esc(d.type)}</span></td>
                      <td>${esc((d.vendor || "") + (d.model ? " " + d.model : "") || "-")}</td>
                      <td>${esc(d.location || "-")}</td>
                      <td>
                        ${(d.interfaces || []).length ? d.interfaces.map(iface => `
                          <div class="ipam-interface-row">
                            <span class="mono" style="font-weight:700">${esc(iface.name)}</span>
                            <span>${iface.vlanId ? `<span class="pill pill-sm pill-info">VLAN ${iface.vlanId}</span>` : ""}</span>
                            <span class="mono" style="color:var(--muted)">${esc(iface.mac || "")}</span>
                            <span class="mono" style="color:var(--cyan)">${(iface.ipAddresses || []).map(esc).join(", ")}</span>
                          </div>
                        `).join("") : "-"}
                      </td>
                      <td>
                        <div class="item-actions">
                          <button type="button" class="btn btn-secondary btn-sm" data-ipam-edit-device="${esc(d.id)}">${esc(ctx.t("edit"))}</button>
                          <button type="button" class="btn btn-danger btn-sm" data-ipam-delete-device="${esc(d.id)}">${esc(ctx.t("delete"))}</button>
                        </div>
                      </td>
                    </tr>`;
                  }).join("") : `<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--muted)">${esc(ctx.t("ipamNoDevices"))}</td></tr>`}
                </tbody>
              </table>
            </div>
          </div>
        `;
      } else if (tab === "allocation") {
        const defaultParent = ipamState.allocParent || (networks[0]?.cidr ? `${networks[0].cidr.split("/")[0]}/24` : "10.0.0.0/24");
        const map = domain.generateSubnetAllocationMap(defaultParent, networks);
        tabContent = `
          <div class="card" style="margin-bottom:18px">
            <div class="card-header">
              <div>
                <h2>${esc(ctx.t("ipamAllocTitle"))}</h2>
                <p style="font-size:12px;color:var(--muted);margin:0">${esc(ctx.t("ipamAllocSub"))}</p>
              </div>
              <div class="header-actions">
                <div style="display:flex;align-items:center;gap:8px">
                  <label for="ipamAllocParentInput" style="font-size:12px;font-weight:700">${esc(ctx.t("ipamAllocSelectParent"))}:</label>
                  <input class="form-control mono" id="ipamAllocParentInput" value="${esc(defaultParent)}" style="width:160px;height:36px;padding:4px 8px" placeholder="10.0.0.0/24" dir="ltr">
                </div>
              </div>
            </div>
            <div class="card-body">
              ${map ? `
                <div class="stats-grid" style="margin-bottom:18px">
                  ${statCard(ctx.t("ipamAllocUtilization"), `${map.utilizationPct}%`, `${map.allocatedHosts} / ${map.totalHosts} ${ctx.t("ipamAssignedIps")}`, ICONS.analytics || "", map.utilizationPct > 80 ? "high" : "cyan")}
                  ${statCard(ctx.t("ipamAllocUsedSpace"), map.allocatedHosts, `${esc(map.parentCidr)}`, ICONS.projects || "", "primary")}
                  ${statCard(ctx.t("ipamAllocFreeSpace"), map.freeHosts, `${100 - map.utilizationPct}% ${ctx.t("ipamAvailable")}`, ICONS.toolkit || "", "emerald")}
                  ${statCard(ctx.t("ipamTotalNetworks"), map.blocks.filter(b => b.type === "allocated").length, `${map.blocks.filter(b => b.type === "free").length} Free Blocks`, ICONS.ipam || "", "cyan")}
                </div>

                <h3 style="font-size:14px;margin-bottom:8px">${esc(ctx.t("ipamAllocTitle"))}</h3>
                <div class="ipam-alloc-strip-wrap" style="display:flex;flex-wrap:wrap;gap:4px;background:var(--surface-2);padding:10px;border-radius:8px;border:1px solid var(--border);margin-bottom:18px">
                  ${map.blocks.map(b => {
                    const isAlloc = b.type === "allocated";
                    const bg = isAlloc ? "var(--primary)" : "var(--surface)";
                    const border = isAlloc ? "1px solid var(--primary)" : "1px dashed var(--border)";
                    const textColor = isAlloc ? "#ffffff" : "var(--muted)";
                    return `
                      <div class="alloc-block" style="flex:1 1 max(80px, ${Math.max(6, b.pct)}%);background:${bg};border:${border};color:${textColor};padding:8px;border-radius:6px;min-height:64px;display:flex;flex-direction:column;justify-content:space-between" title="${esc(b.name)}: ${b.startIp} - ${b.endIp} (${b.hostCount} hosts, ${b.pct}%)">
                        <div style="font-size:11px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                          ${isAlloc ? `● ${esc(b.name)}` : `○ ${esc(b.name)}`}
                        </div>
                        <div class="mono" style="font-size:10px;opacity:0.9">${isAlloc ? esc(b.cidr) : `${b.startIp}–${b.endIp}`}</div>
                        <div style="display:flex;justify-content:space-between;font-size:10px;font-weight:600">
                          <span>${b.hostCount} hosts</span>
                          <span>${b.pct}%</span>
                        </div>
                      </div>
                    `;
                  }).join("")}
                </div>

                <div class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>${esc(ctx.t("type"))}</th>
                        <th>${esc(ctx.t("name"))}</th>
                        <th>${esc(ctx.t("range"))}</th>
                        <th>${esc(ctx.t("ipamCidr"))}</th>
                        <th>${esc(ctx.t("count"))}</th>
                        <th>%</th>
                        <th>${esc(ctx.t("ipamVlan"))}</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${map.blocks.map(b => `
                        <tr>
                          <td><span class="pill ${b.type === "allocated" ? "pill-info" : "pill-medium"}">${b.type === "allocated" ? esc(ctx.t("ipamAssigned")) : esc(ctx.t("ipamAvailable"))}</span></td>
                          <td><strong>${esc(b.name)}</strong></td>
                          <td class="mono">${b.startIp} – ${b.endIp}</td>
                          <td class="mono">${b.cidr ? esc(b.cidr) : "-"}</td>
                          <td>${b.hostCount}</td>
                          <td>${b.pct}%</td>
                          <td>${b.vlanId ? `<span class="pill pill-sm pill-info">VLAN ${b.vlanId}</span>` : "-"}</td>
                        </tr>
                      `).join("")}
                    </tbody>
                  </table>
                </div>
              ` : `<div style="text-align:center;padding:24px;color:var(--status-down)">Invalid CIDR Prefix for parent space. Example: 10.0.0.0/24 or 192.168.1.0/24</div>`}
            </div>
          </div>
        `;
      } else if (tab === "ipv6") {
        const curIp = ipamState.ipv6Ip || "2001:db8:acad:1::1";
        const curPrefix = Number(ipamState.ipv6Prefix || 64);
        const calcRes = domain.computeIPv6Subnet(curIp, curPrefix);

        const curMac = ipamState.eui64Mac || "00:1A:2B:3C:4D:5E";
        const curPrefixStr = `${calcRes?.networkStr || "2001:db8:acad:1::"}/64`;
        const euiRes = domain.eui64(curMac, curPrefixStr);

        tabContent = `
          <div class="lab-env-grid" style="margin-bottom:18px">
            <div class="card">
              <div class="card-header">
                <div>
                  <h2>${esc(ctx.t("ipamIpv6Title"))}</h2>
                  <p style="font-size:12px;color:var(--muted);margin:0">${esc(ctx.t("ipamIpv6Sub"))}</p>
                </div>
              </div>
              <div class="card-body">
                <div class="subnet-controls" style="grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px">
                  <div class="form-field">
                    <label for="ipamIpv6Input">${esc(ctx.t("ipamIpv6InputLabel"))}</label>
                    <input class="form-control mono" id="ipamIpv6Input" value="${esc(curIp)}" placeholder="2001:db8:acad:1::1" dir="ltr">
                  </div>
                  <div class="form-field">
                    <label for="ipamIpv6Prefix">${esc(ctx.t("ipamIpv6PrefixLabel"))} (/${curPrefix})</label>
                    <select class="form-select mono" id="ipamIpv6Prefix" dir="ltr">
                      ${[128, 127, 126, 120, 112, 96, 64, 56, 48, 32, 16, 8].map(p => `
                        <option value="${p}" ${p === curPrefix ? "selected" : ""}>/${p} ${p === 64 ? "(Standard SLAAC LAN)" : p === 48 ? "(Site Prefix)" : p === 56 ? "(SOHO Prefix)" : p === 127 ? "(Point-to-Point)" : ""}</option>
                      `).join("")}
                    </select>
                  </div>
                </div>

                <div style="display:flex;gap:6px;margin-bottom:16px;flex-wrap:wrap">
                  <button type="button" class="btn btn-secondary btn-sm" data-ipv6-preset="48">/48 Enterprise Site</button>
                  <button type="button" class="btn btn-secondary btn-sm" data-ipv6-preset="56">/56 Branch SOHO</button>
                  <button type="button" class="btn btn-secondary btn-sm" data-ipv6-preset="64">/64 Standard LAN</button>
                  <button type="button" class="btn btn-secondary btn-sm" data-ipv6-preset="127">/127 PtP Link</button>
                  <button type="button" class="btn btn-secondary btn-sm" data-ipv6-preset="128">/128 Loopback</button>
                </div>

                ${calcRes ? `
                  <div class="stats-grid" style="margin-bottom:14px">
                    ${statCard(ctx.t("ipamIpv6Scope"), calcRes.scope, "Scope Classification", ICONS.ipam || "", "cyan")}
                    ${statCard(ctx.t("ipamIpv6Total"), calcRes.totalCount, `${calcRes.hostBits} host bits`, ICONS.analytics || "", "emerald")}
                  </div>

                  <div class="table-wrap">
                    <table class="data-table">
                      <tbody>
                        <tr><td><strong>${esc(ctx.t("ipamCidr"))}</strong></td><td class="mono"><span class="pill pill-info" style="font-size:13px">${esc(calcRes.canonicalCidr)}</span></td></tr>
                        <tr><td><strong>${esc(ctx.t("ipamIpv6Net"))}</strong></td><td class="mono" style="color:var(--cyan);font-weight:700">${esc(calcRes.networkStr)}</td></tr>
                        <tr><td><strong>${esc(ctx.t("ipamIpv6First"))}</strong></td><td class="mono">${esc(calcRes.firstHost)}</td></tr>
                        <tr><td><strong>${esc(ctx.t("ipamIpv6Last"))}</strong></td><td class="mono">${esc(calcRes.lastHost)}</td></tr>
                        <tr><td><strong>Recommendation</strong></td><td><span class="pill pill-success">${esc(calcRes.recommendation)}</span></td></tr>
                      </tbody>
                    </table>
                  </div>
                ` : `<div class="warning-box">${esc(ctx.t("ipamErrInvalidIp"))}</div>`}
              </div>
            </div>

            <div class="card">
              <div class="card-header">
                <div>
                  <h2>${esc(ctx.t("ipamEui64Title"))}</h2>
                  <p style="font-size:12px;color:var(--muted);margin:0">RFC 4291 Modified EUI-64 SLAAC Identifier</p>
                </div>
              </div>
              <div class="card-body">
                <div class="form-field" style="margin-bottom:14px">
                  <label for="ipamEui64MacInput">${esc(ctx.t("ipamEui64MacLabel"))}</label>
                  <input class="form-control mono" id="ipamEui64MacInput" value="${esc(curMac)}" placeholder="00:1A:2B:3C:4D:5E" dir="ltr">
                  <small style="color:var(--muted)">Supports colon (00:1A:2B:3C:4D:5E), hyphen (00-1A-2B-3C-4D-5E), or Cisco dot format (001a.2b3c.4d5e)</small>
                </div>

                ${euiRes && euiRes.ok ? `
                  <div class="table-wrap">
                    <table class="data-table">
                      <tbody>
                        <tr><td><strong>${esc(ctx.t("ipamMac"))}</strong></td><td class="mono">${esc(euiRes.macNormalized)}</td></tr>
                        <tr><td><strong>${esc(ctx.t("ipamEui64Iid"))}</strong></td><td class="mono" style="color:var(--cyan);font-weight:700">${esc(euiRes.interfaceId)}</td></tr>
                        <tr><td><strong>${esc(ctx.t("ipamEui64Full"))}</strong></td><td class="mono"><span class="pill pill-info" style="font-size:12px">${esc(euiRes.slaacCidr)}</span></td></tr>
                        <tr><td><strong>${esc(ctx.t("ipamEui64LinkLocal"))}</strong></td><td class="mono" style="color:var(--emerald)">${esc(euiRes.linkLocal)}</td></tr>
                      </tbody>
                    </table>
                  </div>
                  <div class="warning-box" style="margin-top:14px;font-size:11px">
                    <strong>EUI-64 Rule:</strong> 1) Split MAC into 2 halves. 2) Insert 0xFFFE in the middle. 3) Invert bit 7 of the first byte (Universal/Local bit).
                  </div>
                ` : `<div class="warning-box" style="color:var(--status-down)">${esc(euiRes ? euiRes.error : "Invalid MAC Address")}</div>`}
              </div>
            </div>
          </div>
        `;
      } else if (tab === "challenge") {
        if (!ipamState.challengeActive) {
          ipamState.challengeActive = domain.generateSubnetChallenge(ipamState.challengeDifficulty || "all");
        }
        const ch = ipamState.challengeActive;
        const answered = ipamState.challengeAnswered || false;
        const res = ipamState.challengeResult;
        const score = ipamState.challengeScore || 0;
        const streak = ipamState.challengeStreak || 0;
        const isAr = ctx.lang() === "ar";

        tabContent = `
          <div class="card" style="max-width:820px;margin:0 auto 18px">
            <div class="card-header">
              <div>
                <h2>${esc(ctx.t("ipamChallengeTitle"))}</h2>
                <p style="font-size:12px;color:var(--muted);margin:0">${esc(ctx.t("ipamChallengeSub"))}</p>
              </div>
              <div class="header-actions">
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  ${["all", "easy", "medium", "hard"].map(d => `
                    <button type="button" class="btn btn-sm ${ipamState.challengeDifficulty === d ? "btn-primary" : "btn-secondary"}" data-challenge-difficulty="${d}">
                      ${esc(ctx.t("diff_" + d) || d.toUpperCase())}
                    </button>
                  `).join("")}
                </div>
              </div>
            </div>
            <div class="card-body">
              <div class="stats-grid stats-grid-3" style="margin-bottom:18px">
                ${statCard(ctx.t("ipamChallengeScore"), score, ctx.t("ipamXpPoints"), ICONS.analytics || "", "cyan")}
                ${statCard(ctx.t("ipamChallengeStreak"), `${streak} 🔥`, ctx.t("ipamConsecutiveCorrect"), ICONS.projects || "", "emerald")}
                ${statCard(ctx.t("ipamChallengeDifficulty"), esc(ctx.t("diff_" + (ch.difficulty || "medium").toLowerCase()) || (ch.difficulty || "medium").toUpperCase()), `${ch.points || 50} ${ctx.t("ipamPtsAvailable")}`, ICONS.toolkit || "", "primary")}
              </div>

              <div class="challenge-stage" style="background:var(--surface-2);border:1px solid var(--border);border-radius:8px;padding:20px;margin-bottom:18px">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
                  <span class="pill pill-info mono">CCNA / Enterprise Subnetting</span>
                  <span class="pill pill-warning">+${ch.points} pts</span>
                </div>
                <h3 style="font-size:18px;margin-bottom:12px;line-height:1.4">
                  ${esc(isAr ? (ch.questionAr || ch.question) : ch.question)}
                </h3>

                <div class="options-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px">
                  ${ch.options.map(opt => {
                    let btnStyle = "border:1px solid var(--border);padding:14px;border-radius:6px;font-size:15px;cursor:pointer;background:var(--surface);text-align:center";
                    let extraClass = "";
                    if (answered) {
                      if (opt === ch.answer) {
                        btnStyle = "border:2px solid var(--emerald);background:rgba(16, 185, 129, 0.15);padding:14px;border-radius:6px;font-size:15px;font-weight:700;color:var(--emerald)";
                      } else if (opt === ipamState.challengeSelected) {
                        btnStyle = "border:2px solid var(--status-down);background:rgba(239, 68, 68, 0.15);padding:14px;border-radius:6px;font-size:15px;color:var(--status-down)";
                      } else {
                        btnStyle += ";opacity:0.6";
                      }
                    }
                    return `
                      <button type="button" class="mono ${extraClass}" style="${btnStyle}" data-subnet-answer="${esc(opt)}" ${answered ? "disabled" : ""}>
                        ${esc(opt)}
                      </button>
                    `;
                  }).join("")}
                </div>

                ${answered ? `
                  <div style="margin-top:18px;padding:14px;border-radius:6px;background:${res?.correct ? "rgba(16, 185, 129, 0.1)" : "rgba(239, 68, 68, 0.1)"};border:1px solid ${res?.correct ? "var(--emerald)" : "var(--status-down)"}">
                    <div style="font-weight:700;font-size:15px;color:${res?.correct ? "var(--emerald)" : "var(--status-down)"};margin-bottom:6px">
                      ${res?.correct ? `✓ ${esc(ctx.t("ipamChallengeCorrect"))}` : `✗ ${esc(ctx.t("ipamChallengeIncorrect"))}`}
                    </div>
                    <div style="font-size:13px;line-height:1.5;color:var(--text)">
                      <strong>${isAr ? "الشرح الهندسي خطوة بخطوة:" : "Step-by-Step Engineering Derivation:"}</strong><br>
                      ${esc(isAr ? (ch.explanationAr || ch.explanation) : ch.explanation)}
                    </div>
                  </div>
                  <div style="margin-top:16px;text-align:center">
                    <button type="button" class="btn btn-primary" data-challenge-next="true" style="padding:10px 24px;font-weight:700">
                      ${esc(ctx.t("ipamChallengeNext"))} →
                    </button>
                  </div>
                ` : ""}
              </div>
            </div>
          </div>
        `;
      }

      return `
        <div class="page-header">
          <div>
            <h1>${esc(ctx.t("ipamTitle"))}</h1>
            <p>${esc(ctx.t("ipamSubtitle"))}</p>
          </div>
          <div class="header-actions">
            <button type="button" class="btn btn-secondary" data-ipam-export="json">${esc(ctx.t("ipamExportJson"))}</button>
            <button type="button" class="btn btn-primary" data-ipam-action="assign-ip">+ ${esc(ctx.t("ipamAssignIp"))}</button>
          </div>
        </div>

        <div class="ipam-tabs" role="tablist">
          <button type="button" class="ipam-tab ${tab === "overview" ? "active" : ""}" data-ipam-tab="overview" role="tab">${esc(ctx.t("ipamTabOverview"))}</button>
          <button type="button" class="ipam-tab ${tab === "spaces" ? "active" : ""}" data-ipam-tab="spaces" role="tab">${esc(ctx.t("ipamTabSpaces"))} (${spaces.length})</button>
          <button type="button" class="ipam-tab ${tab === "vlans" ? "active" : ""}" data-ipam-tab="vlans" role="tab">${esc(ctx.t("ipamTabVlans"))} (${vlans.length})</button>
          <button type="button" class="ipam-tab ${tab === "networks" ? "active" : ""}" data-ipam-tab="networks" role="tab">${esc(ctx.t("ipamTabNetworks"))} (${networks.length})</button>
          <button type="button" class="ipam-tab ${tab === "addresses" ? "active" : ""}" data-ipam-tab="addresses" role="tab">${esc(ctx.t("ipamTabAddresses"))} (${addresses.length})</button>
          <button type="button" class="ipam-tab ${tab === "devices" ? "active" : ""}" data-ipam-tab="devices" role="tab">${esc(ctx.t("ipamTabDevices"))} (${devices.length})</button>
          <button type="button" class="ipam-tab ${tab === "allocation" ? "active" : ""}" data-ipam-tab="allocation" role="tab">${esc(ctx.t("ipamTabAllocation"))}</button>
          <button type="button" class="ipam-tab ${tab === "ipv6" ? "active" : ""}" data-ipam-tab="ipv6" role="tab">${esc(ctx.t("ipamTabIpv6"))}</button>
          <button type="button" class="ipam-tab ${tab === "challenge" ? "active" : ""}" data-ipam-tab="challenge" role="tab">${esc(ctx.t("ipamTabChallenge"))}</button>
        </div>

        <div class="toolbar" style="margin-bottom:14px">
          <input type="search" id="ipamSearchInput" placeholder="${esc(ctx.t("searchPlaceholder"))}" value="${esc(ipamState.search || "")}">
          ${tab === "vlans" || tab === "networks" || tab === "addresses" ? `
            <select class="form-select" id="ipamSpaceFilter" style="max-width:180px">
              <option value="">${esc(ctx.t("ipamAllSpaces"))}</option>
              ${spaces.map(s => `<option value="${esc(s.id)}" ${sFilter === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
            </select>
          ` : ""}
          ${tab === "networks" ? `
            <select class="form-select" id="ipamVlanFilter" style="max-width:140px">
              <option value="">${esc(ctx.t("ipamAllVlans"))}</option>
              ${vlans.map(v => `<option value="${v.vlanId}" ${vFilter === String(v.vlanId) ? "selected" : ""}>VLAN ${v.vlanId}</option>`).join("")}
            </select>
          ` : ""}
          ${tab === "addresses" ? `
            <select class="form-select" id="ipamNetworkFilter" style="max-width:200px">
              <option value="">${esc(ctx.t("ipamSubnets"))}</option>
              ${networks.map(n => `<option value="${esc(n.id)}" ${nFilter === n.id ? "selected" : ""}>${esc(n.name)} (${esc(n.cidr)})</option>`).join("")}
            </select>
            <select class="form-select" id="ipamStatusFilter" style="max-width:140px">
              <option value="">${esc(ctx.t("ipamAllStatuses"))}</option>
              <option value="Assigned" ${ipamState.statusFilter === "Assigned" ? "selected" : ""}>${esc(ctx.t("ipamAssigned"))}</option>
              <option value="Reserved" ${ipamState.statusFilter === "Reserved" ? "selected" : ""}>${esc(ctx.t("ipamReserved"))}</option>
              <option value="Excluded" ${ipamState.statusFilter === "Excluded" ? "selected" : ""}>${esc(ctx.t("ipamExcluded"))}</option>
            </select>
          ` : ""}
          ${tab === "devices" ? `
            <select class="form-select" id="ipamTypeFilter" style="max-width:160px">
              <option value="">${esc(ctx.t("ipamAllTypes"))}</option>
              ${["Router", "Switch", "Firewall", "Server", "Hypervisor", "Access Point", "Other"].map(t =>
                `<option value="${t}" ${ipamState.typeFilter === t ? "selected" : ""}>${t}</option>`
              ).join("")}
            </select>
          ` : ""}
        </div>

        <div id="ipamTabBody">${tabContent}</div>
      `;
    }

    // ==================== CMDB & 42U RACK CABINETS ====================
    function cmdb() {
      const state = ctx.getState();
      const cmdbState = ctx.cmdbState || { tab: "inventory", typeFilter: "", statusFilter: "", rackFilter: "", search: "", selectedAssetId: "", selectedRackId: "" };
      const tab = cmdbState.tab || "inventory";

      const assets = state.cmdbAssets || [];
      const racks = state.serverRacks || [];

      // Global Stats
      const totalAssets = assets.length;
      const operationalCount = assets.filter(a => a.status === "Operational").length;
      const maintenanceCount = assets.filter(a => a.status === "Maintenance").length;
      const totalRacks = racks.length;

      // Filtered Assets
      const q = (cmdbState.search || "").toLowerCase().trim();
      const tFilter = cmdbState.typeFilter || "";
      const sFilter = cmdbState.statusFilter || "";
      const rFilter = cmdbState.rackFilter || "";

      const filteredAssets = assets.filter(a => {
        if (tFilter && a.type !== tFilter) return false;
        if (sFilter && a.status !== sFilter) return false;
        if (rFilter && a.rackId !== rFilter) return false;
        if (q) {
          const hay = (a.name + " " + a.assetTag + " " + (a.serialNumber || "") + " " + (a.vendor || "") + " " + (a.model || "") + " " + (a.ipAddress || "")).toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const rackMap = Object.fromEntries(racks.map(r => [r.id, r]));
      const assetMap = Object.fromEntries(assets.map(a => [a.id, a]));

      let tabContent = "";

      if (tab === "inventory") {
        tabContent = `
          <div class="stats-grid" style="margin-bottom:18px">
            ${statCard(ctx.t("cmdbTotalAssets"), totalAssets, `${operationalCount} ${ctx.t("cmdbOperational")}`, ICONS.cmdb || "", "cyan")}
            ${statCard(ctx.t("cmdbOperational"), `${totalAssets ? Math.round((operationalCount / totalAssets) * 100) : 100}%`, `${maintenanceCount} In Maintenance`, ICONS.projects || "", "emerald")}
            ${statCard(ctx.t("cmdbTotalRacks"), totalRacks, "Datacenter Cabinets", ICONS.ipam || "", "primary")}
            ${statCard("Critical Systems", assets.filter(a => ["UPS", "Switch", "Firewall"].includes(a.type)).length, "Core Infrastructure", ICONS.toolkit || "", "high")}
          </div>

          <div class="card">
            <div class="card-header">
              <h2>${esc(ctx.t("cmdbTabInventory"))}</h2>
              <div class="header-actions">
                <button type="button" class="btn btn-primary btn-sm" data-cmdb-action="new-asset">+ ${esc(ctx.t("cmdbNewAsset"))}</button>
              </div>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>${esc(ctx.t("cmdbAssetTag"))}</th>
                    <th>${esc(ctx.t("name"))}</th>
                    <th>${esc(ctx.t("type"))}</th>
                    <th>${esc(ctx.t("status"))}</th>
                    <th>${esc(ctx.t("cmdbModel"))}</th>
                    <th>${esc(ctx.t("cmdbRackPosition"))}</th>
                    <th>IP / MAC</th>
                    <th>${esc(ctx.t("cmdbWarranty"))}</th>
                    <th>${esc(ctx.t("actions"))}</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredAssets.length ? filteredAssets.map(a => {
                    const statusClass = a.status === "Operational" ? "pill-success" : a.status === "Maintenance" ? "pill-high" : "pill-medium";
                    const r = rackMap[a.rackId];
                    const rackText = r ? `${esc(r.name)} (U${a.rackUnit}${a.rackHeight > 1 ? `–${a.rackUnit + a.rackHeight - 1}` : ""})` : "-";
                    return `<tr>
                      <td><span class="mono" style="font-weight:700;color:var(--cyan)">${esc(a.assetTag)}</span></td>
                      <td><strong>${esc(a.name)}</strong></td>
                      <td><span class="pill pill-info">${esc(a.type)}</span></td>
                      <td><span class="pill ${statusClass}">${esc(ctx.t(a.status) || a.status)}</span></td>
                      <td>${esc((a.vendor || "") + (a.model ? " " + a.model : "") || "-")}</td>
                      <td><span style="font-size:12px">${rackText}</span></td>
                      <td>
                        <div class="mono" style="font-size:11px">${esc(a.ipAddress || "-")}</div>
                        <div class="mono" style="font-size:10px;color:var(--muted)">${esc(a.macAddress || "")}</div>
                      </td>
                      <td><span class="mono" style="font-size:12px">${esc(a.warrantyExpiry || "-")}</span></td>
                      <td>
                        <div class="item-actions">
                          <button type="button" class="btn btn-secondary btn-sm" data-cmdb-impact="${esc(a.id)}" title="Impact Analysis">⚡</button>
                          <button type="button" class="btn btn-secondary btn-sm" data-cmdb-edit-asset="${esc(a.id)}">${esc(ctx.t("edit"))}</button>
                          <button type="button" class="btn btn-danger btn-sm" data-cmdb-delete-asset="${esc(a.id)}">${esc(ctx.t("delete"))}</button>
                        </div>
                      </td>
                    </tr>`;
                  }).join("") : `<tr><td colspan="9" style="text-align:center;padding:24px;color:var(--muted)">${esc(ctx.t("cmdbNoAssets"))}</td></tr>`}
                </tbody>
              </table>
            </div>
          </div>
        `;
      } else if (tab === "racks") {
        const activeRack = racks.find(r => r.id === (cmdbState.selectedRackId || racks[0]?.id)) || racks[0];
        const rackUtil = activeRack ? domain.calculateRackUtilization(activeRack, assets) : null;

        tabContent = `
          <div class="card" style="margin-bottom:18px">
            <div class="card-header">
              <div style="display:flex;align-items:center;gap:12px">
                <h2>${esc(ctx.t("cmdbTabRacks"))}</h2>
                ${racks.length ? `
                  <select class="form-select" id="cmdbRackSelect" style="max-width:240px;font-weight:700">
                    ${racks.map(r => `<option value="${esc(r.id)}" ${r.id === activeRack?.id ? "selected" : ""}>${esc(r.name)} (${r.totalUnits}U)</option>`).join("")}
                  </select>
                ` : ""}
              </div>
              <div class="header-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-cmdb-action="new-rack">+ ${esc(ctx.t("cmdbNewRack"))}</button>
                <button type="button" class="btn btn-primary btn-sm" data-cmdb-action="mount-device" data-rack-id="${esc(activeRack?.id || "")}">+ ${esc(ctx.t("cmdbMountDevice"))}</button>
              </div>
            </div>
            <div class="card-body">
              ${activeRack && rackUtil ? `
                <div class="stats-grid" style="margin-bottom:18px">
                  ${statCard(ctx.t("cmdbRackOccupancy"), `${rackUtil.utilizationPct}%`, `${rackUtil.occupiedUnits} / ${rackUtil.totalUnits} Units (${rackUtil.freeUnits} Free)`, ICONS.cmdb || "", rackUtil.utilizationPct > 80 ? "high" : "cyan")}
                  ${statCard(ctx.t("cmdbPowerConsumption"), `${rackUtil.totalPower} W`, `${rackUtil.powerPct}% of ${rackUtil.maxPower}W limit`, ICONS.toolkit || "", rackUtil.powerPct > 85 ? "high" : "emerald")}
                  ${statCard("Cabinet Location", esc(activeRack.location || "Datacenter"), "Physical Location", ICONS.ipam || "", "primary")}
                  ${statCard("Installed Devices", assets.filter(a => a.rackId === activeRack.id).length, "Mounted CIs", ICONS.projects || "", "cyan")}
                </div>

                <div class="rack-cabinet-wrapper" style="display:grid;grid-template-columns:320px 1fr;gap:24px;align-items:start">
                  <!-- 42U Vertical Rack Elevation -->
                  <div class="rack-elevation-frame" style="background:#0b1120;border:4px solid #1e293b;border-radius:10px;padding:8px;box-shadow:inset 0 0 20px rgba(0,0,0,0.8)">
                    <div style="text-align:center;color:#64748b;font-size:11px;font-weight:700;letter-spacing:1px;padding:4px 0;border-bottom:1px solid #1e293b;margin-bottom:6px">
                      ▲ ${esc(activeRack.name)} (42U TOP) ▲
                    </div>
                    <div class="rack-units-stack" style="display:flex;flex-direction:column;gap:2px">
                      ${rackUtil.unitMap.map(slot => {
                        if (slot.occupied && !slot.isTop) {
                          return "";
                        }
                        if (slot.occupied && slot.isTop) {
                          const a = slot.asset;
                          const h = Math.max(1, Number(a.rackHeight) || 1);
                          const pixelHeight = Math.max(32, h * 28);
                          const borderClass = a.type === "Server" ? "#0284c7" : a.type === "Switch" ? "#10b981" : a.type === "Firewall" ? "#f59e0b" : "#6366f1";
                          return `
                            <div class="rack-mounted-ci" style="height:${pixelHeight}px;background:#1e293b;border-inline-start:4px solid ${borderClass};border-radius:4px;display:flex;align-items:center;justify-content:space-between;padding:0 8px;color:#f8fafc;cursor:pointer;margin-bottom:2px" data-cmdb-inspect="${esc(a.id)}" title="${esc(a.name)} (${esc(a.type)}, ${h}U, ${a.powerWatts}W)">
                              <div style="display:flex;align-items:center;gap:6px;overflow:hidden">
                                <span class="mono" style="font-size:10px;color:#94a3b8;min-width:26px">U${slot.unit}</span>
                                <span style="font-size:10px;color:${borderClass}">●</span>
                                <strong style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(a.name)}</strong>
                              </div>
                              <div style="display:flex;align-items:center;gap:4px">
                                <span class="pill pill-sm" style="background:#0f172a;color:#94a3b8;font-size:9px">${h}U</span>
                                <span class="pill pill-sm" style="background:#0f172a;color:#38bdf8;font-size:9px">${a.powerWatts || 0}W</span>
                              </div>
                            </div>
                          `;
                        }
                        return `
                          <div class="rack-free-slot" style="height:22px;border:1px dashed #334155;border-radius:3px;display:flex;align-items:center;justify-content:space-between;padding:0 6px;color:#475569;font-size:10px;background:rgba(15, 23, 42, 0.4)">
                            <span class="mono" style="color:#64748b">U${slot.unit}</span>
                            <span style="font-size:9px;color:#475569">${esc(ctx.t("cmdbEmptySlot"))}</span>
                            <button type="button" class="btn btn-secondary btn-sm" style="font-size:8px;padding:1px 4px;height:16px;line-height:1" data-cmdb-quick-mount="${slot.unit}" data-rack-id="${esc(activeRack.id)}">+</button>
                          </div>
                        `;
                      }).join("")}
                    </div>
                    <div style="text-align:center;color:#64748b;font-size:11px;font-weight:700;letter-spacing:1px;padding:6px 0;border-top:1px solid #1e293b;margin-top:6px">
                      ▼ 42U BASE / FLOOR ▼
                    </div>
                  </div>

                  <!-- Details & Selected CI Inspection Column -->
                  <div class="rack-side-details">
                    <div class="card" id="cmdbCiInspectorCard" style="margin-bottom:18px">
                      <div class="card-header">
                        <h2>Configuration Item (CI) Details</h2>
                      </div>
                      <div class="card-body" id="cmdbCiInspectorBody">
                        <p style="color:var(--muted);font-size:13px">Click any mounted hardware device in the 42U rack elevation on the left to inspect its hardware profile, network interfaces, power consumption, and upstream/downstream dependency chain.</p>
                      </div>
                    </div>

                    <div class="card">
                      <div class="card-header">
                        <h2>Cabinet Equipment Inventory (${assets.filter(a => a.rackId === activeRack.id).length})</h2>
                      </div>
                      <div class="table-wrap">
                        <table class="data-table">
                          <thead>
                            <tr>
                              <th>Unit</th>
                              <th>Name</th>
                              <th>Type</th>
                              <th>Model</th>
                              <th>Power</th>
                            </tr>
                          </thead>
                          <tbody>
                            ${assets.filter(a => a.rackId === activeRack.id).sort((a, b) => b.rackUnit - a.rackUnit).map(a => `
                              <tr>
                                <td><span class="mono" style="color:var(--cyan);font-weight:700">U${a.rackUnit}${a.rackHeight > 1 ? `–${a.rackUnit + a.rackHeight - 1}` : ""}</span></td>
                                <td><strong>${esc(a.name)}</strong></td>
                                <td><span class="pill pill-info">${esc(a.type)}</span></td>
                                <td>${esc(a.vendor + " " + a.model)}</td>
                                <td class="mono">${a.powerWatts || 0} W</td>
                              </tr>
                            `).join("")}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              ` : `<div style="text-align:center;padding:24px;color:var(--muted)">${esc(ctx.t("cmdbNoRacks"))}</div>`}
            </div>
          </div>
        `;
      } else if (tab === "dependencies") {
        const selAsset = assets.find(a => a.id === (cmdbState.selectedAssetId || assets[0]?.id)) || assets[0];
        const tree = selAsset ? domain.buildCiDependencyTree(selAsset.id, assets) : null;

        tabContent = `
          <div class="card" style="margin-bottom:18px">
            <div class="card-header">
              <div style="display:flex;align-items:center;gap:12px">
                <h2>${esc(ctx.t("cmdbTabDependencies"))}</h2>
                ${assets.length ? `
                  <select class="form-select" id="cmdbDependencyAssetSelect" style="max-width:280px;font-weight:700">
                    ${assets.map(a => `<option value="${esc(a.id)}" ${a.id === selAsset?.id ? "selected" : ""}>${esc(a.name)} (${esc(a.type)})</option>`).join("")}
                  </select>
                ` : ""}
              </div>
            </div>
            <div class="card-body">
              ${selAsset && tree ? `
                <div class="stats-grid" style="margin-bottom:18px">
                  ${statCard(ctx.t("cmdbImpactSeverity"), tree.impactSeverity.toUpperCase(), `${tree.impactCount} Downstream Systems At Risk`, ICONS.toolkit || "", tree.impactSeverity === "Critical" ? "high" : tree.impactSeverity === "High" ? "high" : "cyan")}
                  ${statCard("Upstream Feeds", tree.upstream.length, "Prerequisites & Power", ICONS.ipam || "", "emerald")}
                  ${statCard("Impacted Services", tree.downstream.length, "Dependent Systems", ICONS.projects || "", "primary")}
                  ${statCard("Target Status", esc(selAsset.status), esc(selAsset.type), ICONS.cmdb || "", selAsset.status === "Operational" ? "emerald" : "high")}
                </div>

                <div class="dependency-graph-grid" style="display:grid;grid-template-columns:1fr 40px 1.2fr 40px 1.2fr;align-items:center;gap:12px;margin:24px 0">
                  <!-- Upstream -->
                  <div class="card" style="padding:14px;background:var(--surface)">
                    <h3 style="font-size:13px;color:var(--muted);margin-bottom:10px">${esc(ctx.t("cmdbDependencies"))}</h3>
                    ${tree.upstream.length ? tree.upstream.map(u => `
                      <div class="dep-node" style="padding:8px;background:var(--surface-2);border-radius:6px;border:1px solid var(--border);margin-bottom:6px">
                        <strong>${esc(u.name)}</strong>
                        <div style="font-size:11px;color:var(--muted)">${esc(u.type)} · ${esc(u.ipAddress || "")}</div>
                      </div>
                    `).join("") : `<div style="color:var(--muted);font-size:12px">None (Independent Root CI)</div>`}
                  </div>

                  <div style="text-align:center;font-size:18px;color:var(--muted)">→</div>

                  <!-- Target CI -->
                  <div class="card" style="padding:16px;background:var(--surface-2);border:2px solid var(--primary);text-align:center">
                    <span class="pill pill-primary" style="margin-bottom:6px">${esc(selAsset.type)}</span>
                    <h3 style="font-size:16px;margin:4px 0">${esc(selAsset.name)}</h3>
                    <div class="mono" style="font-size:12px;color:var(--cyan)">${esc(selAsset.assetTag)} · ${esc(selAsset.ipAddress || "")}</div>
                    <div style="font-size:12px;color:var(--muted);margin-top:6px">${esc(selAsset.vendor + " " + selAsset.model)}</div>
                  </div>

                  <div style="text-align:center;font-size:18px;color:var(--muted)">→</div>

                  <!-- Downstream -->
                  <div class="card" style="padding:14px;background:var(--surface)">
                    <h3 style="font-size:13px;color:var(--muted);margin-bottom:10px">${esc(ctx.t("cmdbImpacted"))}</h3>
                    ${tree.downstream.length ? tree.downstream.map(d => `
                      <div class="dep-node" style="padding:8px;background:${tree.impactSeverity === "Critical" ? "rgba(239, 68, 68, 0.1)" : "var(--surface-2)"};border-radius:6px;border:1px solid ${tree.impactSeverity === "Critical" ? "var(--status-down)" : "var(--border)"};margin-bottom:6px">
                        <strong>${esc(d.name)}</strong>
                        <div style="font-size:11px;color:var(--muted)">${esc(d.type)} · ${esc(d.ipAddress || "")}</div>
                      </div>
                    `).join("") : `<div style="color:var(--muted);font-size:12px">No downstream systems depend on this CI.</div>`}
                  </div>
                </div>
              ` : `<div style="text-align:center;padding:24px;color:var(--muted)">No assets available for dependency mapping.</div>`}
            </div>
          </div>
        `;
      } else if (tab === "lifecycle") {
        const today = new Date().toISOString().slice(0, 10);
        const expiringSoon = assets.filter(a => {
          if (!a.warrantyExpiry) return false;
          const diffDays = (new Date(a.warrantyExpiry) - new Date(today)) / (1000 * 60 * 60 * 24);
          return diffDays >= 0 && diffDays <= 180;
        });
        const expired = assets.filter(a => a.warrantyExpiry && a.warrantyExpiry < today);

        tabContent = `
          <div class="card" style="margin-bottom:18px">
            <div class="card-header">
              <h2>${esc(ctx.t("cmdbTabLifecycle"))}</h2>
            </div>
            <div class="card-body">
              <div class="stats-grid" style="margin-bottom:18px">
                ${statCard("Expiring Warranties", expiringSoon.length, "Within 180 Days", ICONS.clock || "", expiringSoon.length ? "high" : "cyan")}
                ${statCard("Expired Warranties", expired.length, "Requires Renewal / Replacement", ICONS.toolkit || "", expired.length ? "high" : "emerald")}
                ${statCard("Active Contracts", assets.filter(a => a.warrantyExpiry && a.warrantyExpiry >= today).length, "Hardware Protected", ICONS.projects || "", "emerald")}
                ${statCard("Retired / EOL", assets.filter(a => a.status === "Retired" || a.status === "Decommissioned").length, "Decommissioned Assets", ICONS.ipam || "", "primary")}
              </div>

              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>${esc(ctx.t("cmdbAssetTag"))}</th>
                      <th>${esc(ctx.t("name"))}</th>
                      <th>${esc(ctx.t("type"))}</th>
                      <th>${esc(ctx.t("cmdbModel"))}</th>
                      <th>${esc(ctx.t("cmdbWarranty"))}</th>
                      <th>Warranty Status</th>
                      <th>${esc(ctx.t("owner"))}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${assets.map(a => {
                      let wPill = `<span class="pill pill-success">Active</span>`;
                      if (!a.warrantyExpiry) wPill = `<span class="pill pill-medium">No Expiry Date</span>`;
                      else if (a.warrantyExpiry < today) wPill = `<span class="pill pill-high">EXPIRED</span>`;
                      else {
                        const diffDays = (new Date(a.warrantyExpiry) - new Date(today)) / (1000 * 60 * 60 * 24);
                        if (diffDays <= 180) wPill = `<span class="pill pill-high">Expiring Soon (${Math.round(diffDays)}d)</span>`;
                      }
                      return `<tr>
                        <td><span class="mono" style="font-weight:700;color:var(--cyan)">${esc(a.assetTag)}</span></td>
                        <td><strong>${esc(a.name)}</strong></td>
                        <td><span class="pill pill-info">${esc(a.type)}</span></td>
                        <td>${esc(a.vendor + " " + a.model)}</td>
                        <td><span class="mono">${esc(a.warrantyExpiry || "-")}</span></td>
                        <td>${wPill}</td>
                        <td>${esc(a.owner || "-")}</td>
                      </tr>`;
                    }).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        `;
      }

      return `
        <div class="page-header">
          <div>
            <h1>${esc(ctx.t("cmdbTitle"))}</h1>
            <p>${esc(ctx.t("cmdbSubtitle"))}</p>
          </div>
          <div class="header-actions">
            <button type="button" class="btn btn-secondary" data-cmdb-action="new-rack">+ ${esc(ctx.t("cmdbNewRack"))}</button>
            <button type="button" class="btn btn-primary" data-cmdb-action="new-asset">+ ${esc(ctx.t("cmdbNewAsset"))}</button>
          </div>
        </div>

        <div class="ipam-tabs" role="tablist">
          <button type="button" class="ipam-tab ${tab === "inventory" ? "active" : ""}" data-cmdb-tab="inventory" role="tab">${esc(ctx.t("cmdbTabInventory"))} (${assets.length})</button>
          <button type="button" class="ipam-tab ${tab === "racks" ? "active" : ""}" data-cmdb-tab="racks" role="tab">${esc(ctx.t("cmdbTabRacks"))} (${racks.length})</button>
          <button type="button" class="ipam-tab ${tab === "dependencies" ? "active" : ""}" data-cmdb-tab="dependencies" role="tab">${esc(ctx.t("cmdbTabDependencies"))}</button>
          <button type="button" class="ipam-tab ${tab === "lifecycle" ? "active" : ""}" data-cmdb-tab="lifecycle" role="tab">${esc(ctx.t("cmdbTabLifecycle"))}</button>
        </div>

        ${tab === "inventory" ? `
          <div class="toolbar" style="margin-bottom:14px">
            <input type="search" id="cmdbSearchInput" placeholder="${esc(ctx.t("searchPlaceholder"))}" value="${esc(cmdbState.search || "")}">
            <select class="form-select" id="cmdbTypeFilter" style="max-width:160px">
              <option value="">${esc(ctx.t("cmdbAllTypes"))}</option>
              ${["Server", "Switch", "Router", "Firewall", "Storage", "UPS", "PDU", "Workstation", "Other"].map(t =>
                `<option value="${t}" ${tFilter === t ? "selected" : ""}>${t}</option>`
              ).join("")}
            </select>
            <select class="form-select" id="cmdbStatusFilter" style="max-width:160px">
              <option value="">${esc(ctx.t("cmdbAllStatuses"))}</option>
              ${["Operational", "Maintenance", "Retired", "Provisioning", "Decommissioned"].map(s =>
                `<option value="${s}" ${sFilter === s ? "selected" : ""}>${esc(ctx.t(s) || s)}</option>`
              ).join("")}
            </select>
            <select class="form-select" id="cmdbRackFilter" style="max-width:200px">
              <option value="">${esc(ctx.t("cmdbAllRacks"))}</option>
              ${racks.map(r => `<option value="${esc(r.id)}" ${rFilter === r.id ? "selected" : ""}>${esc(r.name)}</option>`).join("")}
            </select>
          </div>
        ` : ""}

        <div id="cmdbTabBody">${tabContent}</div>
      `;
    }

    function renderSparklineSvg(latencies, color = "var(--cyan)") {
      const data = (latencies && latencies.length) ? latencies : [1.0];
      const w = 110;
      const h = 28;
      const min = Math.min(...data);
      const max = Math.max(...data);
      const range = max - min || 1;
      const pts = data.map((val, idx) => {
        const x = (idx / (Math.max(1, data.length - 1))) * (w - 12) + 6;
        const y = h - 6 - ((val - min) / range) * (h - 12);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(" ");
      const lastVal = data[data.length - 1];
      const lastX = (w - 6).toFixed(1);
      const lastY = (h - 6 - ((lastVal - min) / range) * (h - 12)).toFixed(1);

      return `
        <svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="overflow:visible;vertical-align:middle">
          <polyline fill="none" stroke="${color}" stroke-width="2" points="${pts}" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="${lastX}" cy="${lastY}" r="3" fill="${color}"/>
        </svg>
      `;
    }

    function discovery() {
      const state = ctx.getState();
      const discState = ctx.discoveryState || {
        cidr: "192.168.10.0/24",
        simulate: false,
        isScanning: false,
        lastSweep: null,
        activePortScan: null
      };
      const sweep = discState.lastSweep;
      const hosts = sweep ? (sweep.hosts || []) : (state.discoveryResults || []);

      return `
        <div class="page-header">
          <div>
            <h1>${esc(ctx.t("discoveryTitle"))}</h1>
            <p>${esc(ctx.t("discoverySubtitle"))}</p>
          </div>
          <div class="header-actions">
            <span class="pill pill-info mono">Engine: Python Socket Multi-Thread / Simulator</span>
          </div>
        </div>

        <div class="card" style="margin-bottom:18px">
          <div class="card-header">
            <h2>${esc(ctx.t("discoveryCidr"))}</h2>
          </div>
          <div class="card-body">
            <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center">
              <div style="flex:1 1 240px">
                <input type="text" id="discoveryCidrInput" class="form-control mono" value="${esc(discState.cidr || "192.168.10.0/24")}" placeholder="192.168.10.0/24">
              </div>
              <label style="display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer">
                <input type="checkbox" id="discoverySimulateCheck" ${discState.simulate ? "checked" : ""}>
                <span>${esc(ctx.t("discoverySimulateMode"))}</span>
              </label>
              <button type="button" id="discoverySweepBtn" class="btn btn-primary" ${discState.isScanning ? "disabled" : ""}>
                ${discState.isScanning ? `<span>${esc(ctx.t("discoveryScanning"))}</span>` : `${ICONS.discovery || ""} ${esc(ctx.t("discoverySweepBtn"))}`}
              </button>
            </div>
            ${discState.isScanning ? `
              <div style="margin-top:14px;padding:12px;background:var(--surface-2);border-radius:6px;border:1px solid var(--border);display:flex;align-items:center;gap:12px">
                <div class="spinner" style="width:20px;height:20px;border:2px solid var(--primary);border-top-color:transparent;border-radius:50%;animation:spin 0.8s linear infinite"></div>
                <div style="font-size:13px;color:var(--text)">${esc(ctx.t("discoveryScanning"))} Concurrent scan across threads...</div>
              </div>
            ` : ""}
          </div>
        </div>

        ${sweep ? `
          <div class="stats-grid" style="margin-bottom:18px">
            ${statCard(ctx.t("discoveryTotalScanned"), sweep.total_scanned || sweep.scannedCount || 254, `Network: ${sweep.network_id || sweep.cidr || ""}`, ICONS.toolkit || "", "cyan")}
            ${statCard(ctx.t("discoveryActiveHosts"), sweep.active_hosts_count || sweep.discoveredCount || (sweep.hosts ? sweep.hosts.length : 0), `${Math.round(((sweep.active_hosts_count || sweep.discoveredCount || (sweep.hosts ? sweep.hosts.length : 0)) / (sweep.total_scanned || sweep.scannedCount || 1)) * 100)}% Responded`, ICONS.discovery || "", "emerald")}
            ${statCard(ctx.t("discoveryScanTime"), `${sweep.duration_seconds || sweep.durationSeconds || 0.2}s`, `Subnet /${sweep.cidr ? sweep.cidr.split("/")[1] : "24"}`, ICONS.clock || "", "primary")}
            ${statCard("Scan Mode", (sweep.simulated || sweep.isSimulated) ? "Simulated" : "Live Socket", (sweep.simulated || sweep.isSimulated) ? "Demo Network" : "Local Subnet Sweep", ICONS.ipam || "", (sweep.simulated || sweep.isSimulated) ? "cyan" : "emerald")}
          </div>
        ` : ""}

        <div class="card">
          <div class="card-header">
            <h2>${esc(ctx.t("discoveryActiveHosts"))} (${hosts.length})</h2>
          </div>
          <div class="card-body">
            ${hosts.length ? `
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>IP Address</th>
                      <th>Latency</th>
                      <th>Probable Role / OS</th>
                      <th>Open Ports</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${hosts.map(h => `
                      <tr>
                        <td>
                          <div style="display:flex;align-items:center;gap:8px">
                            <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--emerald)"></span>
                            <span class="mono" style="font-weight:700">${esc(h.ip)}</span>
                            <button type="button" class="btn-icon" data-discovery-copy="${esc(h.ip)}" title="Copy IP">${ICONS.copy || "📋"}</button>
                          </div>
                        </td>
                        <td><span class="mono">${h.latency_ms != null ? h.latency_ms + " ms" : (h.responseTimeMs != null ? h.responseTimeMs + " ms" : "< 1 ms")}</span></td>
                        <td>
                          <span class="pill pill-info">${esc(h.fingerprint || h.device_role || h.model || (h.vendor ? `${h.vendor} ${h.model || ""}` : h.suggestedType) || "Generic Host")}</span>
                        </td>
                        <td>
                          <span class="mono" style="font-size:12px">${h.open_ports && h.open_ports.length ? h.open_ports.map(p => typeof p === "object" ? `${p.port}/${p.service}` : p).join(", ") : (h.openPort ? `${h.openPort} (${h.service || ""})` : "Not audited yet")}</span>
                        </td>
                        <td>
                          <div style="display:flex;gap:6px;flex-wrap:wrap">
                            <button type="button" class="btn btn-secondary btn-sm" data-discovery-action="port-scan" data-ip="${esc(h.ip)}">
                              🔍 ${esc(ctx.t("discoveryPortScanBtn"))}
                            </button>
                            <button type="button" class="btn btn-sm btn-ghost" data-discovery-action="import-ipam" data-ip="${esc(h.ip)}" data-role="${esc(h.fingerprint || h.device_role || h.model || h.suggestedType || "Discovered Host")}">
                              + ${esc(ctx.t("discoveryImportIpam"))}
                            </button>
                            <button type="button" class="btn btn-sm btn-ghost" data-discovery-action="import-cmdb" data-ip="${esc(h.ip)}" data-role="${esc(h.fingerprint || h.device_role || h.model || h.suggestedType || "Discovered Host")}">
                              + ${esc(ctx.t("discoveryImportCmdb"))}
                            </button>
                          </div>
                        </td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            ` : `
              <div style="text-align:center;padding:32px;color:var(--muted)">
                <div style="width:44px;height:44px;margin:0 auto;color:var(--muted);opacity:0.75">${ICONS.discovery || ""}</div>
                <p style="margin-top:10px">${esc(ctx.t("discoveryNoHosts"))}</p>
                <p style="font-size:12px">Click <strong>${esc(ctx.t("discoverySweepBtn"))}</strong> above to discover live hosts on your subnet.</p>
              </div>
            `}
          </div>
        </div>

        ${discState.activePortScan ? `
          <div id="discoveryPortAuditCard" class="card" style="margin-top:18px;border-color:var(--primary)">
            <div class="card-header" style="background:var(--surface-2)">
              <div>
                <h2>${esc(ctx.t("discoveryPortModalTitle").replace("{ip}", discState.activePortScan.ip))}</h2>
                <span class="mono" style="font-size:12px;color:var(--muted)">Audited ${discState.activePortScan.scanned_ports_count} ports in ${discState.activePortScan.duration_seconds}s</span>
              </div>
              <button type="button" class="btn btn-sm btn-secondary" data-discovery-action="close-port-scan">Close</button>
            </div>
            <div class="card-body">
              <div class="stats-grid" style="margin-bottom:14px">
                ${statCard(ctx.t("discoveryPortsFound"), discState.activePortScan.open_ports_count, "Listening TCP Sockets", ICONS.toolkit || "", "emerald")}
                ${statCard(ctx.t("discoveryOsFingerprint"), discState.activePortScan.os_fingerprint, "Heuristic Detection", ICONS.ipam || "", "cyan")}
              </div>
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Port</th>
                      <th>Service Name</th>
                      <th>Transport</th>
                      <th>Standard Role</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${(discState.activePortScan.open_ports || []).map(p => `
                      <tr>
                        <td><span class="mono" style="font-weight:700;color:var(--cyan)">${p.port}</span></td>
                        <td><strong>${esc(p.service)}</strong></td>
                        <td><span class="pill pill-info">TCP</span></td>
                        <td>${esc(p.description || "Active Service")}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ` : ""}
      `;
    }

    function noc() {
      const state = ctx.getState();
      const nocState = ctx.nocState || { isAutoPolling: false, isPolling: false };
      const targets = state.nocTargets || [];
      const incidents = state.nocIncidents || [];

      const healthyCount = targets.filter(t => t.status === "operational").length;
      const degradedCount = targets.filter(t => t.status === "degraded").length;
      const downCount = targets.filter(t => t.status === "down").length;
      const availabilityPct = targets.length ? Math.round(((healthyCount + degradedCount * 0.5) / targets.length) * 100) : 100;
      const avgLat = targets.length
        ? (targets.reduce((acc, t) => acc + ((t.latencies && t.latencies.length) ? t.latencies[t.latencies.length - 1] : 1), 0) / targets.length).toFixed(1)
        : "0.0";
      const activeAlerts = incidents.filter(i => i.status === "active").length;

      return `
        <div class="page-header">
          <div>
            <h1>${esc(ctx.t("nocTitle"))}</h1>
            <p>${esc(ctx.t("nocSubtitle"))}</p>
          </div>
          <div class="header-actions">
            <button type="button" class="btn ${nocState.isAutoPolling ? "btn-primary" : "btn-secondary"}" data-noc-action="toggle-auto">
              ${nocState.isAutoPolling ? "🟢 " + esc(ctx.t("nocAutoPoll")) : "⏸ " + esc(ctx.t("nocAutoPoll"))}
            </button>
            <button type="button" class="btn btn-secondary" data-noc-action="poll-now" ${nocState.isPolling ? "disabled" : ""}>
              🔄 ${esc(ctx.t("nocPollNow"))}
            </button>
            <button type="button" class="btn btn-primary" data-noc-action="new-target">
              + ${esc(ctx.t("nocAddTarget"))}
            </button>
          </div>
        </div>

        <div class="stats-grid" style="margin-bottom:18px">
          ${statCard(ctx.t("nocOverallHealth"), `${availabilityPct}%`, `${healthyCount}/${targets.length} Operational`, ICONS.noc || "", availabilityPct >= 95 ? "emerald" : "high")}
          ${statCard(ctx.t("nocTargetsMonitored"), targets.length, `${degradedCount} Degraded · ${downCount} Down`, ICONS.ipam || "", "cyan")}
          ${statCard(ctx.t("nocAvgLatency"), `${avgLat} ms`, "Fleet Average Response Time", ICONS.clock || "", "primary")}
          ${statCard(ctx.t("nocActiveAlerts"), activeAlerts, activeAlerts === 0 ? "Normal NOC Status" : "Requires Investigation", ICONS.toolkit || "", activeAlerts === 0 ? "emerald" : "high")}
        </div>

        <div class="card" style="margin-bottom:18px">
          <div class="card-header">
            <h2>${esc(ctx.t("nocWallboard"))} (${targets.length})</h2>
          </div>
          <div class="card-body">
            <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(290px, 1fr));gap:14px">
              ${targets.map(t => {
                const statusColor = t.status === "operational" ? "var(--emerald)" : t.status === "degraded" ? "var(--warning)" : "var(--error)";
                const statusLabel = t.status === "operational" ? ctx.t("nocStatusOperational") : t.status === "degraded" ? ctx.t("nocStatusDegraded") : ctx.t("nocStatusDown");
                const currentLat = (t.latencies && t.latencies.length) ? t.latencies[t.latencies.length - 1] : 0;
                return `
                  <div class="noc-target-card" style="background:var(--surface-2);border:1px solid var(--border);border-left:4px solid ${statusColor};border-radius:8px;padding:14px;display:flex;flex-direction:column;gap:10px">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start">
                      <div>
                        <div style="font-weight:700;font-size:14px">${esc(t.name)}</div>
                        <div class="mono" style="font-size:12px;color:var(--muted)">${esc(t.ip)}:${t.port}</div>
                      </div>
                      <span class="pill pill-sm" style="background:${statusColor};color:#fff;font-weight:700">${statusLabel}</span>
                    </div>

                    <div style="display:flex;justify-content:space-between;align-items:center;background:var(--surface);padding:8px 10px;border-radius:6px;border:1px solid var(--border)">
                      <div>
                        <div style="font-size:10px;color:var(--muted);text-transform:uppercase">${esc(ctx.t("nocLatencySparkline"))}</div>
                        <div class="mono" style="font-size:15px;font-weight:700">${currentLat} ms</div>
                      </div>
                      <div>
                        ${renderSparklineSvg(t.latencies, statusColor)}
                      </div>
                    </div>

                    <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;color:var(--muted)">
                      <span>Type: <strong style="color:var(--text)">${esc(t.type || "server")}</strong></span>
                      <span>Checked: ${esc(t.lastCheck || "Just now")}</span>
                      <button type="button" class="btn-icon" data-noc-delete-target="${esc(t.id)}" title="Remove Target" style="color:var(--muted)">✕</button>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2>${esc(ctx.t("nocIncidents"))}</h2>
          </div>
          <div class="card-body">
            ${incidents.length ? `
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Severity</th>
                      <th>Target</th>
                      <th>Alert Details</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${incidents.map(inc => {
                      const sevClass = inc.severity === "critical" ? "pill-high" : inc.severity === "warning" ? "pill-medium" : "pill-info";
                      return `
                        <tr>
                          <td class="mono">${esc(inc.time)}</td>
                          <td><span class="pill ${sevClass}">${esc(inc.severity.toUpperCase())}</span></td>
                          <td><strong>${esc(inc.targetName)}</strong></td>
                          <td>${esc(inc.title)}</td>
                          <td><span class="pill ${inc.status === "active" ? "pill-high" : "pill-success"}">${esc(inc.status)}</span></td>
                          <td>
                            ${inc.status === "active" ? `
                              <button type="button" class="btn btn-sm btn-secondary" data-noc-action="ack-incident" data-inc-id="${esc(inc.id)}">
                                ${esc(ctx.t("nocAcknowledge"))}
                              </button>
                            ` : `<span style="color:var(--muted);font-size:12px">Resolved</span>`}
                          </td>
                        </tr>
                      `;
                    }).join("")}
                  </tbody>
                </table>
              </div>
            ` : `
              <div style="text-align:center;padding:24px;color:var(--muted)">
                ${esc(ctx.t("nocNoIncidents"))}
              </div>
            `}
          </div>
        </div>
      `;
    }

    function firewall() {
      const state = ctx.getState();
      const fwState = ctx.firewallState || {
        tab: "policy",
        testSrcIp: "192.168.10.50",
        testDstIp: "10.10.30.10",
        testProto: "TCP",
        testDstPort: 443,
        testResult: null,
        auditConfigText: "",
        auditResult: null
      };
      const rules = state.firewallRules || [];
      const tab = fwState.tab || "policy";
      const shadowingAudit = domain.auditFirewallPolicyShadowing ? domain.auditFirewallPolicyShadowing(rules) : { shadowedRules: [], redundantRules: [], anomaliesCount: 0 };

      let tabContent = "";

      if (tab === "policy") {
        tabContent = `
          <div class="card" style="margin-bottom:18px">
            <div class="card-header">
              <h2>${esc(ctx.t("firewallTabPolicy"))} (${rules.length})</h2>
            </div>
            <div class="card-body" style="padding:0">
              <div class="table-wrap" style="border:0;border-radius:0">
                <table class="data-table compact-table">
                  <thead>
                    <tr>
                      <th style="width:48px">#</th>
                      <th>${esc(ctx.t("firewallRuleName"))}</th>
                      <th>${esc(ctx.t("firewallAction"))}</th>
                      <th>${esc(ctx.t("firewallProtocol"))}</th>
                      <th>${esc(ctx.t("firewallSource"))}</th>
                      <th>${esc(ctx.t("firewallDestination"))}</th>
                      <th>${esc(ctx.t("firewallPort"))}</th>
                      <th>State</th>
                      <th>Order</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${rules.map((r, idx) => `
                      <tr style="${r.enabled === false ? "opacity:0.5;background:var(--surface-2)" : ""}">
                        <td class="mono" style="font-weight:700">${idx + 1}</td>
                        <td>
                          <strong>${esc(r.name)}</strong>
                          ${r.description ? `<div style="font-size:11px;color:var(--muted)">${esc(r.description)}</div>` : ""}
                        </td>
                        <td>
                          <span class="pill ${r.action === "PERMIT" ? "pill-success" : "pill-high"}" style="font-weight:700">
                            ${r.action}
                          </span>
                        </td>
                        <td><span class="mono">${esc(r.protocol)}</span></td>
                        <td><span class="mono">${esc(r.srcCidr || "any")}</span></td>
                        <td><span class="mono">${esc(r.dstCidr || "any")}</span></td>
                        <td><span class="mono">${esc(String(r.dstPort || "any"))}</span></td>
                        <td>
                          <button type="button" class="btn btn-sm ${r.enabled !== false ? "btn-secondary" : "btn-ghost"}" data-fw-toggle-rule="${esc(r.id)}">
                            ${r.enabled !== false ? "Enabled" : "Disabled"}
                          </button>
                        </td>
                        <td>
                          <div style="display:flex;gap:4px">
                            <button type="button" class="btn-icon" data-fw-move-rule="up" data-rule-idx="${idx}" ${idx === 0 ? "disabled" : ""} title="Move Up">▲</button>
                            <button type="button" class="btn-icon" data-fw-move-rule="down" data-rule-idx="${idx}" ${idx === rules.length - 1 ? "disabled" : ""} title="Move Down">▼</button>
                          </div>
                        </td>
                        <td>
                          <div style="display:flex;gap:6px">
                            <button type="button" class="btn btn-sm btn-secondary" data-fw-edit-rule="${esc(r.id)}">${esc(ctx.t("edit"))}</button>
                            <button type="button" class="btn btn-sm btn-ghost" data-fw-delete-rule="${esc(r.id)}" style="color:var(--error)">${esc(ctx.t("delete"))}</button>
                          </div>
                        </td>
                      </tr>
                    `).join("")}
                    <tr style="background:var(--surface-2);border-top:2px solid var(--border)">
                      <td class="mono">∞</td>
                      <td><strong>${esc(ctx.t("firewallImplicitDeny"))}</strong><div style="font-size:11px;color:var(--muted)">Standard firewall clean-up rule</div></td>
                      <td><span class="pill pill-high" style="font-weight:700">DENY</span></td>
                      <td class="mono">ANY</td>
                      <td class="mono">any</td>
                      <td class="mono">any</td>
                      <td class="mono">any</td>
                      <td><span class="pill pill-sm pill-info">Always Active</span></td>
                      <td>-</td>
                      <td>-</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        `;
      } else if (tab === "packetTest") {
        const res = fwState.testResult;
        tabContent = `
          <div class="card" style="margin-bottom:18px">
            <div class="card-header">
              <h2>${esc(ctx.t("firewallTabPacketTest"))}</h2>
            </div>
            <div class="card-body">
              <div class="form-grid" style="margin-bottom:16px">
                <div class="form-field">
                  <label>Source IP Address</label>
                  <input class="form-control mono" id="fwTestSrcIp" value="${esc(fwState.testSrcIp || "192.168.10.50")}" placeholder="192.168.10.50">
                </div>
                <div class="form-field">
                  <label>Destination IP Address</label>
                  <input class="form-control mono" id="fwTestDstIp" value="${esc(fwState.testDstIp || "10.10.30.10")}" placeholder="10.10.30.10">
                </div>
                <div class="form-field">
                  <label>Protocol</label>
                  <select class="form-select" id="fwTestProto">
                    <option value="TCP" ${(fwState.testProto || "TCP") === "TCP" ? "selected" : ""}>TCP</option>
                    <option value="UDP" ${fwState.testProto === "UDP" ? "selected" : ""}>UDP</option>
                    <option value="ICMP" ${fwState.testProto === "ICMP" ? "selected" : ""}>ICMP (Ping)</option>
                  </select>
                </div>
                <div class="form-field">
                  <label>Destination Port</label>
                  <input class="form-control mono" type="number" id="fwTestDstPort" min="1" max="65535" value="${fwState.testDstPort || 443}" placeholder="443">
                </div>
              </div>
              <button type="button" class="btn btn-primary" data-fw-action="eval-packet">
                ⚡ ${esc(ctx.t("firewallTestPacket"))}
              </button>

              ${res ? `
                <div style="margin-top:20px;padding:16px;border-radius:8px;border:1px solid ${res.action === "PERMIT" ? "var(--emerald)" : "var(--error)"};background:var(--surface-2)">
                  <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px">
                    <span class="pill ${res.action === "PERMIT" ? "pill-success" : "pill-high"}" style="font-size:16px;padding:6px 14px;font-weight:700">
                      ${res.action}
                    </span>
                    <span style="font-size:16px;font-weight:700">${esc(res.reason)}</span>
                  </div>
                  <div style="font-size:13px;color:var(--text);margin-top:8px">
                    Evaluated <strong>${res.evaluatedRulesCount}</strong> rules before matching.
                    ${res.matchedRule ? `Rule definition: <span class="mono">${res.matchedRule.srcCidr} → ${res.matchedRule.dstCidr}:${res.matchedRule.dstPort} (${res.matchedRule.protocol})</span>` : "Fell through to default Implicit Drop policy."}
                  </div>
                </div>
              ` : ""}
            </div>
          </div>
        `;
      } else if (tab === "shadowing") {
        tabContent = `
          <div class="card" style="margin-bottom:18px">
            <div class="card-header">
              <h2>${esc(ctx.t("firewallTabShadowing"))}</h2>
            </div>
            <div class="card-body">
              <div class="stats-grid" style="margin-bottom:18px">
                ${statCard(ctx.t("firewallShadowedCount"), shadowingAudit.shadowedRules.length, "Unreachable Rules (Dead Code)", ICONS.shield || "", shadowingAudit.shadowedRules.length ? "high" : "emerald")}
                ${statCard(ctx.t("firewallRedundantCount"), shadowingAudit.redundantRules.length, "Duplicated Rules (Optimization)", ICONS.toolkit || "", shadowingAudit.redundantRules.length ? "cyan" : "emerald")}
                ${statCard("Policy Health", shadowingAudit.anomaliesCount === 0 ? "Optimized" : "Anomalies Detected", `${shadowingAudit.anomaliesCount} Total Findings`, ICONS.firewall || "", shadowingAudit.anomaliesCount === 0 ? "emerald" : "high")}
              </div>

              ${shadowingAudit.anomaliesCount === 0 ? `
                <div style="text-align:center;padding:32px;color:var(--emerald);background:var(--surface-2);border-radius:8px;border:1px dashed var(--emerald)">
                  <h3>✓ ${esc(ctx.t("firewallCleanStatus"))}</h3>
                  <p style="color:var(--text);font-size:13px;margin-top:4px">All configured rules are completely reachable and in deterministic sequential order.</p>
                </div>
              ` : `
                <div class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>Type</th>
                        <th>Affected Rule</th>
                        <th>Superseded By</th>
                        <th>Technical Detail</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${shadowingAudit.shadowedRules.map(s => `
                        <tr>
                          <td><span class="pill pill-high">SHADOWED (CRITICAL)</span></td>
                          <td><strong>Rule #${s.ruleIndex + 1}: ${esc(s.rule.name)}</strong></td>
                          <td>Rule #${s.supersededByIndex + 1}: ${esc(s.shadowedBy.name)}</td>
                          <td style="font-size:12px;color:var(--error)">${esc(s.reason)}</td>
                        </tr>
                      `).join("")}
                      ${shadowingAudit.redundantRules.map(r => `
                        <tr>
                          <td><span class="pill pill-medium">REDUNDANT</span></td>
                          <td><strong>Rule #${r.ruleIndex + 1}: ${esc(r.rule.name)}</strong></td>
                          <td>Rule #${r.supersededByIndex + 1}: ${esc(r.supersededBy.name)}</td>
                          <td style="font-size:12px;color:var(--muted)">${esc(r.reason)}</td>
                        </tr>
                      `).join("")}
                    </tbody>
                  </table>
                </div>
              `}
            </div>
          </div>
        `;
      } else if (tab === "configAudit") {
        const audit = fwState.auditResult;
        tabContent = `
          <div class="card" style="margin-bottom:18px">
            <div class="card-header">
              <h2>${esc(ctx.t("firewallTabConfigAudit"))}</h2>
              <button type="button" class="btn btn-secondary btn-sm" data-fw-action="load-sample-config">
                📄 ${esc(ctx.t("firewallSampleConfigBtn"))}
              </button>
            </div>
            <div class="card-body">
              <label style="font-weight:600;font-size:13px;margin-bottom:6px;display:block">Paste Router / Switch / Firewall Running Configuration</label>
              <textarea id="fwConfigInput" class="form-control mono" rows="8" placeholder="hostname Edge-R1\nenable secret ...\nline vty 0 4\ntransport input ssh...">${esc(fwState.auditConfigText || "")}</textarea>
              <div style="margin-top:12px">
                <button type="button" class="btn btn-primary" data-fw-action="run-audit">
                  🛡️ ${esc(ctx.t("firewallRunAudit"))}
                </button>
              </div>

              ${audit ? `
                <div style="margin-top:20px">
                  <div class="stats-grid" style="margin-bottom:18px">
                    ${statCard(ctx.t("firewallAuditScore"), `${audit.score} / 100`, `Grade: ${audit.grade}`, ICONS.shield || "", audit.score >= 80 ? "emerald" : audit.score >= 60 ? "cyan" : "high")}
                    ${statCard("Passed Hardening Checks", audit.passCount, "Compliant controls", ICONS.check || "", "emerald")}
                    ${statCard("Failed Security Checks", audit.failCount, "Vulnerabilities detected", ICONS.toolkit || "", audit.failCount === 0 ? "emerald" : "high")}
                  </div>

                  <h3 style="font-size:15px;margin-bottom:10px">${esc(ctx.t("firewallAuditResultsTitle"))}</h3>
                  <div class="table-wrap">
                    <table class="data-table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Category</th>
                          <th>Security Control</th>
                          <th>Severity</th>
                          <th>Status</th>
                          <th>Observation & Remediation</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${audit.checks.map(c => `
                          <tr>
                            <td class="mono">${esc(c.id)}</td>
                            <td><span class="pill pill-sm pill-info">${esc(c.category)}</span></td>
                            <td><strong>${esc(c.title)}</strong></td>
                            <td>
                              <span class="pill pill-sm ${c.severity === "CRITICAL" ? "pill-high" : c.severity === "HIGH" ? "pill-high" : "pill-medium"}">
                                ${esc(c.severity)}
                              </span>
                            </td>
                            <td>
                              <span class="pill ${c.status === "PASS" ? "pill-success" : "pill-high"}">
                                ${esc(c.status)}
                              </span>
                            </td>
                            <td style="font-size:12px">
                              <div>${esc(c.detail)}</div>
                              ${c.status === "FAIL" && c.remediation ? `
                                <div style="margin-top:6px;background:var(--surface-2);padding:6px;border-radius:4px;border:1px solid var(--border)">
                                  <strong>Remediation:</strong>
                                  <pre class="mono" style="margin:2px 0 0;font-size:11px">${esc(c.remediation)}</pre>
                                </div>
                              ` : ""}
                            </td>
                          </tr>
                        `).join("")}
                      </tbody>
                    </table>
                  </div>
                </div>
              ` : ""}
            </div>
          </div>
        `;
      }

      return `
        <div class="page-header">
          <div>
            <h1>${esc(ctx.t("firewallTitle"))}</h1>
            <p>${esc(ctx.t("firewallSubtitle"))}</p>
          </div>
          <div class="header-actions">
            <button type="button" class="btn btn-primary" data-fw-action="new-rule">+ ${esc(ctx.t("firewallAddRule"))}</button>
          </div>
        </div>

        <div class="ipam-tabs" role="tablist">
          <button type="button" class="ipam-tab ${tab === "policy" ? "active" : ""}" data-fw-tab="policy" role="tab">${esc(ctx.t("firewallTabPolicy"))} (${rules.length})</button>
          <button type="button" class="ipam-tab ${tab === "packetTest" ? "active" : ""}" data-fw-tab="packetTest" role="tab">⚡ ${esc(ctx.t("firewallTabPacketTest"))}</button>
          <button type="button" class="ipam-tab ${tab === "shadowing" ? "active" : ""}" data-fw-tab="shadowing" role="tab">
            ${esc(ctx.t("firewallTabShadowing"))} ${shadowingAudit.anomaliesCount ? `(${shadowingAudit.anomaliesCount})` : ""}
          </button>
          <button type="button" class="ipam-tab ${tab === "configAudit" ? "active" : ""}" data-fw-tab="configAudit" role="tab">🛡️ ${esc(ctx.t("firewallTabConfigAudit"))}</button>
        </div>

        <div id="firewallTabBody">${tabContent}</div>
      `;
    }

    function automation() {
      const state = ctx.getState();
      const autoState = ctx.automationState || {
        tab: "sizing",
        selectedVms: ["dc-primary", "firewall-vm", "linux-server"],
        catalogFilter: "",
        activeScriptId: "ps-ad-bulk-users",
        switchName: "InfraLab-Internal-Switch",
        natSubnet: "192.168.100.0/24",
        gatewayIp: "192.168.100.1",
        labPath: "C:\\HyperV-Labs"
      };
      const tab = autoState.tab || "sizing";
      const plan = domain.calculateP50LabBudget(autoState.selectedVms, 16);
      const scripts = (root.InfraData && root.InfraData.automationScripts) || [];
      const roles = domain.P50_VM_ROLES || {};

      let tabContent = "";

      if (tab === "sizing") {
        const hostPct = Math.round((plan.hostReservedRamGb / plan.hostRamGb) * 100);
        const labPct = Math.round((plan.allocatedRamGb / plan.hostRamGb) * 100);
        const freePct = Math.max(0, 100 - hostPct - labPct);

        tabContent = `
          <div class="card" style="margin-bottom:18px">
            <div class="card-header">
              <h2>${esc(ctx.t("automationTabSizing"))}</h2>
              <span class="pill ${plan.isSafe ? "pill-success" : "pill-high"}">
                ${plan.isSafe ? esc(ctx.t("automationSafeStatus")) : esc(ctx.t("automationOverLimitWarn"))}
              </span>
            </div>
            <div class="card-body">
              <div class="stats-grid" style="margin-bottom:18px">
                ${statCard(ctx.t("automationAllocatedRam"), `${plan.allocatedRamGb} GB`, `${plan.vms.length} Virtual Machines Active`, ICONS.automation || "", plan.isSafe ? "cyan" : "high")}
                ${statCard(ctx.t("automationRemainingRam"), `${plan.remainingLabRamGb} GB`, "Free for Host & Additional VMs", ICONS.clock || "", plan.isSafe ? "emerald" : "high")}
                ${statCard(ctx.t("automationHostReserved"), `${plan.hostReservedRamGb} GB`, "ThinkPad P50 OS Guarantee", ICONS.toolkit || "", "primary")}
                ${statCard(ctx.t("automationTotalDisks"), `${plan.totalDiskGb} GB`, `${plan.totalVCpus} Total vCPUs Allocated`, ICONS.ipam || "", "emerald")}
              </div>

              <!-- Multi-Segment Memory Usage Bar -->
              <div style="margin-bottom:18px">
                <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:6px;font-weight:600">
                  <span>Host Memory Allocation Map (16 GB Total RAM)</span>
                  <span>${plan.allocatedRamGb + plan.hostReservedRamGb} GB / 16 GB (${Math.min(100, hostPct + labPct)}%)</span>
                </div>
                <div style="height:24px;border-radius:6px;background:var(--surface-2);display:flex;overflow:hidden;border:1px solid var(--border)">
                  <div style="width:${hostPct}%;background:var(--primary);color:#fff;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center" title="Host OS Reserved: 4.5 GB">
                    Host (4.5G)
                  </div>
                  <div style="width:${labPct}%;background:${plan.isSafe ? "var(--cyan)" : "var(--danger, #ef4444)"};color:#fff;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;white-space:nowrap;overflow:hidden" title="Lab VMs: ${plan.allocatedRamGb} GB">
                    ${labPct >= 10 ? `Lab (${plan.allocatedRamGb}G)` : ""}
                  </div>
                  <div style="width:${freePct}%;background:var(--surface);color:var(--muted);font-size:10px;font-weight:600;display:flex;align-items:center;justify-content:center;white-space:nowrap;overflow:hidden" title="Free: ${plan.remainingLabRamGb} GB">
                    ${freePct >= 10 ? `Free (${plan.remainingLabRamGb}G)` : ""}
                  </div>
                </div>
              </div>

              ${plan.warning ? `
                <div class="alert alert-error" style="margin-bottom:18px;display:flex;align-items:center;gap:10px">
                  <span>⚠️</span>
                  <div><strong>Safety Warning:</strong> ${esc(plan.warning)}</div>
                </div>
              ` : ""}

              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
                <h3 style="font-size:15px">${esc(ctx.t("automationSelectVms"))}</h3>
                <div style="display:flex;gap:8px">
                  <button type="button" class="btn btn-secondary btn-sm" data-auto-action="preset-baseline">Recommended Baseline (5 GB)</button>
                  <button type="button" class="btn btn-ghost btn-sm" data-auto-action="clear-vms">Clear All</button>
                </div>
              </div>

              <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(300px, 1fr));gap:12px;margin-bottom:18px">
                ${Object.keys(roles).map(roleId => {
                  const role = roles[roleId];
                  const isChecked = (autoState.selectedVms || []).includes(roleId);
                  return `
                    <label class="card" style="margin-bottom:0;cursor:pointer;border:2px solid ${isChecked ? "var(--primary)" : "var(--border)"};background:${isChecked ? "var(--surface-2)" : "var(--surface)"}">
                      <div class="card-body" style="padding:14px;display:flex;gap:12px;align-items:flex-start">
                        <input type="checkbox" data-auto-toggle-vm="${esc(roleId)}" ${isChecked ? "checked" : ""} style="margin-top:4px">
                        <div style="flex:1">
                          <div style="font-weight:700;font-size:14px;margin-bottom:2px">${esc(role.name)}</div>
                          <div style="font-size:11px;color:var(--muted);margin-bottom:6px">${esc(role.os)} · <span class="pill pill-sm pill-info">${esc(role.roleCategory)}</span></div>
                          <div style="display:flex;gap:8px;font-size:12px" class="mono">
                            <span style="color:var(--cyan);font-weight:700">${role.ramGb} GB RAM</span>
                            <span>·</span>
                            <span>${role.vCpu} vCPU</span>
                            <span>·</span>
                            <span>${role.diskGb} GB Disk</span>
                          </div>
                        </div>
                      </div>
                    </label>
                  `;
                }).join("")}
              </div>

              <button type="button" class="btn btn-primary" data-auto-tab="scriptGen">
                Generate Hyper-V Setup Script →
              </button>
            </div>
          </div>
        `;
      } else if (tab === "scriptGen") {
        const script = domain.generateHyperVLabScript(plan, {
          switchName: autoState.switchName || "InfraLab-Internal-Switch",
          natSubnet: autoState.natSubnet || "192.168.100.0/24",
          gatewayIp: autoState.gatewayIp || "192.168.100.1",
          labPath: autoState.labPath || "C:\\HyperV-Labs"
        });

        tabContent = `
          <div class="card" style="margin-bottom:18px">
            <div class="card-header">
              <h2>${esc(ctx.t("automationTabScriptGen"))}</h2>
              <div class="header-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-auto-copy-script>
                  📋 ${esc(ctx.t("automationCopyScript"))}
                </button>
                <button type="button" class="btn btn-primary btn-sm" data-auto-download-script>
                  ⬇️ ${esc(ctx.t("automationDownloadScript"))}
                </button>
              </div>
            </div>
            <div class="card-body">
              <div class="form-grid" style="margin-bottom:16px">
                <div class="form-field">
                  <label>Virtual Switch Name</label>
                  <input class="form-control mono" id="autoSwitchName" value="${esc(autoState.switchName || "InfraLab-Internal-Switch")}">
                </div>
                <div class="form-field">
                  <label>NAT Subnet (CIDR)</label>
                  <input class="form-control mono" id="autoNatSubnet" value="${esc(autoState.natSubnet || "192.168.100.0/24")}">
                </div>
                <div class="form-field">
                  <label>Host Gateway IP</label>
                  <input class="form-control mono" id="autoGatewayIp" value="${esc(autoState.gatewayIp || "192.168.100.1")}">
                </div>
                <div class="form-field">
                  <label>Lab Storage Directory</label>
                  <input class="form-control mono" id="autoLabPath" value="${esc(autoState.labPath || "C:\\HyperV-Labs")}">
                </div>
              </div>

              <div style="background:#0d1117;color:#e6edf3;border-radius:8px;padding:16px;border:1px solid var(--border);position:relative">
                <pre class="mono" style="margin:0;font-size:12px;overflow-x:auto;line-height:1.6;white-space:pre" id="autoScriptOutput">${esc(script)}</pre>
              </div>
            </div>
          </div>
        `;
      } else if (tab === "catalog") {
        const catFilter = autoState.catalogFilter || "";
        const filtered = scripts.filter(s => !catFilter || s.category === catFilter);
        const activeScript = filtered.find(s => s.id === autoState.activeScriptId) || filtered[0] || scripts[0];
        const categories = Array.from(new Set(scripts.map(s => s.category)));

        tabContent = `
          <div class="card" style="margin-bottom:18px">
            <div class="card-header">
              <h2>${esc(ctx.t("automationTabCatalog"))}</h2>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="btn btn-sm ${catFilter === "" ? "btn-primary" : "btn-secondary"}" data-auto-cat-filter="">All</button>
                ${categories.map(c => `
                  <button type="button" class="btn btn-sm ${catFilter === c ? "btn-primary" : "btn-secondary"}" data-auto-cat-filter="${esc(c)}">${esc(c)}</button>
                `).join("")}
              </div>
            </div>
            <div class="card-body">
              <div class="auto-catalog-grid" style="display:grid;grid-template-columns:minmax(240px, 320px) minmax(0, 1fr);gap:18px">
                <!-- Left: Script Cards -->
                <div style="display:flex;flex-direction:column;gap:10px">
                  ${filtered.map(s => {
                    const isSelected = activeScript && activeScript.id === s.id;
                    const langBadge = s.language === "powershell" ? "PowerShell" : s.language === "python" ? "Python" : "Bash";
                    const badgeClass = s.language === "powershell" ? "pill-info" : s.language === "python" ? "pill-success" : "pill-medium";
                    return `
                      <div class="card" style="margin-bottom:0;cursor:pointer;border-left:4px solid ${isSelected ? "var(--primary)" : "var(--border)"};background:${isSelected ? "var(--surface-2)" : "var(--surface)"}" data-auto-select-script="${esc(s.id)}">
                        <div class="card-body" style="padding:12px">
                          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                            <span class="pill pill-sm ${badgeClass}">${langBadge}</span>
                            <span style="font-size:11px;color:var(--muted)">${esc(s.category)}</span>
                          </div>
                          <h4 style="font-size:13px;margin:4px 0">${esc(s.title)}</h4>
                          <p style="font-size:12px;color:var(--muted);margin:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(s.description)}</p>
                        </div>
                      </div>
                    `;
                  }).join("")}
                </div>

                <!-- Right: Active Script Viewer -->
                <div style="min-width:0">
                  ${activeScript ? `
                    <div class="card" style="margin-bottom:0">
                      <div class="card-header" style="background:var(--surface-2)">
                        <div>
                          <h3 style="font-size:16px;margin:0 0 2px">${esc(activeScript.title)}</h3>
                          <span style="font-size:12px;color:var(--muted)">${esc(activeScript.category)} · Language: ${activeScript.language.toUpperCase()}</span>
                        </div>
                        <button type="button" class="btn btn-secondary btn-sm" data-auto-copy-active="${esc(activeScript.id)}">
                          📋 ${esc(ctx.t("copy"))}
                        </button>
                      </div>
                      <div class="card-body">
                        <p style="font-size:13px;color:var(--text);margin-top:0">${esc(activeScript.description)}</p>
                        <div style="background:#0d1117;color:#e6edf3;border-radius:8px;padding:16px;border:1px solid var(--border)">
                          <pre class="mono" style="margin:0;font-size:12px;overflow-x:auto;line-height:1.6;white-space:pre">${esc(activeScript.code)}</pre>
                        </div>
                      </div>
                    </div>
                  ` : ""}
                </div>
              </div>
            </div>
          </div>
        `;
      }

      return `
        <div class="page-header">
          <div>
            <h1>${esc(ctx.t("automationTitle"))}</h1>
            <p>${esc(ctx.t("automationSubtitle"))}</p>
          </div>
        </div>

        <div class="ipam-tabs" role="tablist">
          <button type="button" class="ipam-tab ${tab === "sizing" ? "active" : ""}" data-auto-tab="sizing" role="tab">💻 ${esc(ctx.t("automationTabSizing"))}</button>
          <button type="button" class="ipam-tab ${tab === "scriptGen" ? "active" : ""}" data-auto-tab="scriptGen" role="tab">⚡ ${esc(ctx.t("automationTabScriptGen"))}</button>
          <button type="button" class="ipam-tab ${tab === "catalog" ? "active" : ""}" data-auto-tab="catalog" role="tab">📜 ${esc(ctx.t("automationTabCatalog"))} (${scripts.length})</button>
        </div>

        <div id="automationTabBody">${tabContent}</div>
      `;
    }

    function servicedesk() {
      const state = ctx.getState();
      const sdState = ctx.servicedeskState || {
        tab: "tickets",
        activeMissionId: "tt-101",
        selectedOptionIndex: null,
        lastResult: null
      };
      const tab = sdState.tab || "tickets";
      const tickets = state.servicedeskTickets || [];
      const missions = domain.REAL_WORLD_TROUBLE_TICKETS || [];
      const activeMission = missions.find(m => m.id === sdState.activeMissionId) || missions[0];
      const progress = state.troubleTicketProgress || {};

      let tabContent = "";

      if (tab === "tickets") {
        const totalCount = tickets.length;
        const openCount = tickets.filter(t => t.status === "Open" || t.status === "In progress").length;
        const p1Count = tickets.filter(t => t.priority === "P1").length;
        const resolvedCount = tickets.filter(t => t.status === "Resolved" || t.status === "Closed").length;

        tabContent = `
          <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(190px, 1fr));gap:14px;margin-bottom:18px">
            <div class="stat-card">
              <div class="stat-label">${esc(ctx.t("servicedeskTotalIncidents"))}</div>
              <div class="stat-value">${totalCount}</div>
              <div class="stat-meta">${esc(ctx.t("servicedeskEnterpriseTracked"))}</div>
            </div>
            <div class="stat-card">
              <div class="stat-label">${esc(ctx.t("servicedeskActiveTickets"))}</div>
              <div class="stat-value" style="color:var(--cyan)">${openCount}</div>
              <div class="stat-meta">${esc(ctx.t("servicedeskAwaitingResolution"))}</div>
            </div>
            <div class="stat-card">
              <div class="stat-label">${esc(ctx.t("servicedeskP1Outages"))}</div>
              <div class="stat-value" style="color:var(--danger)">${p1Count}</div>
              <div class="stat-meta">${esc(ctx.t("servicedeskCriticalSeverity"))}</div>
            </div>
            <div class="stat-card">
              <div class="stat-label">${esc(ctx.t("servicedeskResolved"))}</div>
              <div class="stat-value" style="color:var(--success)">${resolvedCount}</div>
              <div class="stat-meta">${esc(ctx.t("servicedeskClosedWithinSla"))}</div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h2>${esc(ctx.t("servicedeskTabTickets"))}</h2>
              <button type="button" class="btn btn-primary btn-sm" data-action="open-add-servicedesk-ticket">
                + ${esc(ctx.t("servicedeskAddTicket"))}
              </button>
            </div>
            <div class="card-body" style="padding:0">
              <div class="table-wrap" style="border:0;border-radius:0">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>${esc(ctx.t("servicedeskTicketNumber"))}</th>
                      <th>${esc(ctx.t("title"))}</th>
                      <th>${esc(ctx.t("servicedeskPriority"))}</th>
                      <th>${esc(ctx.t("servicedeskCategory"))}</th>
                      <th>${esc(ctx.t("status"))}</th>
                      <th>${esc(ctx.t("servicedeskAffected"))}</th>
                      <th>${esc(ctx.t("servicedeskAssignee"))}</th>
                      <th>${esc(ctx.t("servicedeskSlaRemaining"))}</th>
                      <th>${esc(ctx.t("actions"))}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${tickets.length === 0 ? `
                      <tr><td colspan="9" style="text-align:center;padding:24px;color:var(--muted)">No tickets registered yet.</td></tr>
                    ` : tickets.map(t => {
                      const sla = domain.calculateTicketSla(t);
                      const pClass = t.priority === "P1" ? "pill-danger" : t.priority === "P2" ? "pill-warning" : t.priority === "P3" ? "pill-info" : "pill-medium";
                      const sClass = t.status === "Resolved" || t.status === "Closed" ? "pill-success" : t.status === "In progress" ? "pill-info" : "pill-warning";
                      
                      let slaBadge = "";
                      if (sla.isResolved) {
                        slaBadge = `<span class="pill pill-sm pill-success">✓ ${esc(ctx.t(t.status || "Resolved"))}</span>`;
                      } else if (sla.slaStatus === "breached") {
                        slaBadge = `<span class="pill pill-sm pill-danger">🚨 ${esc(ctx.t("servicedeskSlaBreached"))}</span>`;
                      } else if (sla.slaStatus === "warning") {
                        slaBadge = `<span class="pill pill-sm pill-warning">⚠️ ${sla.remainingMinutes}m</span>`;
                      } else {
                        slaBadge = `<span class="pill pill-sm pill-success">✓ ${sla.remainingMinutes}m</span>`;
                      }

                      return `
                        <tr>
                          <td class="mono" style="font-weight:700">${esc(t.number || t.id)}</td>
                          <td style="font-weight:600">${esc(t.title)}</td>
                          <td><span class="pill pill-sm ${pClass}">${esc(t.priority)}</span></td>
                          <td><span style="font-size:12px;color:var(--muted)">${esc(t.category)}</span></td>
                          <td><span class="pill pill-sm ${sClass}">${esc(ctx.t(t.status))}</span></td>
                          <td class="mono" style="font-size:12px">${esc(t.affectedSystem || "N/A")}</td>
                          <td>${esc(t.assignedTo || "Unassigned")}</td>
                          <td>${slaBadge}</td>
                          <td>
                            <div style="display:flex;gap:4px">
                              ${t.status !== "Resolved" && t.status !== "Closed" ? `
                                <button type="button" class="btn btn-sm btn-secondary" data-servicedesk-resolve="${esc(t.id)}">
                                  ✓ ${esc(ctx.t("servicedeskResolveBtn"))}
                                </button>
                              ` : `
                                <span style="font-size:11px;color:var(--muted)">${esc(ctx.t("Resolved"))}</span>
                                <button type="button" class="btn btn-sm btn-secondary" data-action="export-servicedesk-rca" data-id="${esc(t.id)}" title="${esc(ctx.t("exportPostMortem"))}">📄 RCA</button>
                              `}
                              <button type="button" class="btn btn-sm btn-ghost" data-action="delete-servicedesk-ticket" data-id="${esc(t.id)}" title="${esc(ctx.t("delete"))}">🗑️</button>
                            </div>
                          </td>
                        </tr>
                      `;
                    }).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        `;
      } else if (tab === "troubleshoot") {
        const isSolved = progress && progress[activeMission.id] && progress[activeMission.id].solved;
        const lastResult = sdState.lastResult;

        tabContent = `
          <div class="card" style="margin-bottom:18px">
            <div class="card-header">
              <div>
                <h2>${esc(ctx.t("servicedeskMissionsTitle"))}</h2>
                <span style="font-size:13px;color:var(--muted)">${esc(ctx.t("servicedeskMissionsSubtitle"))}</span>
              </div>
              <div style="display:flex;gap:8px;align-items:center">
                <label style="font-size:13px;font-weight:600">${esc(ctx.t("servicedeskSelectMission"))}:</label>
                <select class="form-select" id="sdMissionSelect" style="width:auto;min-width:240px">
                  ${missions.map(m => `
                    <option value="${esc(m.id)}" ${m.id === activeMission.id ? "selected" : ""}>
                      ${progress[m.id]?.solved ? "✓ " : ""}${esc(m.title)} (${m.xpReward} XP)
                    </option>
                  `).join("")}
                </select>
              </div>
            </div>
            <div class="card-body">
              <!-- Mission Banner -->
              <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;background:var(--surface-2);padding:14px;border-radius:8px;margin-bottom:16px;border:1px solid var(--border)">
                <div>
                  <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:4px">
                    <span class="pill pill-sm pill-danger">${esc(activeMission.number || activeMission.id)} · ${esc(activeMission.priority || "P2")}</span>
                    <span class="pill pill-sm pill-info">${esc(activeMission.category)}</span>
                    ${activeMission.affectedSystem ? `<span class="pill pill-sm pill-medium mono">${esc(activeMission.affectedSystem)}</span>` : ""}
                    <span class="pill pill-sm pill-warning">⚡ +${activeMission.xpReward} XP</span>
                    ${isSolved ? `<span class="pill pill-sm pill-success">✓ SOLVED</span>` : ""}
                  </div>
                  <h3 style="margin:4px 0">${esc(activeMission.title)}</h3>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" data-servicedesk-ai-diagnose="${esc(activeMission.id)}">
                  🤖 ${esc(ctx.t("servicedeskAiDiagnoseBtn"))}
                </button>
              </div>

              <!-- Symptoms Box -->
              <div style="background:rgba(239, 68, 68, 0.08);border:1px solid rgba(239, 68, 68, 0.25);border-radius:8px;padding:14px;margin-bottom:16px">
                <div style="font-weight:700;color:var(--danger);margin-bottom:6px">🚨 ${esc(ctx.t("servicedeskMissionSymptom"))}:</div>
                <div style="font-size:13px;line-height:1.6">${esc(activeMission.symptom)}</div>
              </div>

              <!-- CLI Diagnostic Logs Box -->
              <div style="margin-bottom:20px">
                <div style="font-weight:700;margin-bottom:6px">💻 ${esc(ctx.t("servicedeskMissionLogs"))}:</div>
                <div style="background:#0d1117;color:#3fb950;border-radius:8px;padding:14px;border:1px solid var(--border)">
                  <pre class="mono" style="margin:0;font-size:12px;overflow-x:auto;line-height:1.6;white-space:pre">${esc(activeMission.logs || "")}</pre>
                </div>
              </div>

              ${lastResult ? `
                <div class="alert ${lastResult.isCorrect ? "alert-success" : "alert-danger"}" style="margin-bottom:18px;border-radius:8px">
                  <div style="font-weight:700;font-size:15px;margin-bottom:4px">
                    ${lastResult.isCorrect ? "🎉 " + esc(ctx.t("servicedeskSolvedBanner")) : "❌ " + esc(ctx.t("servicedeskFailedBanner"))}
                  </div>
                  <div style="font-size:13px">${esc(lastResult.explanation)}</div>
                </div>
              ` : (isSolved ? `
                <div class="alert alert-success" style="margin-bottom:18px;border-radius:8px">
                  <div style="font-weight:700;font-size:15px;margin-bottom:4px">✓ Mission Completed!</div>
                  <div style="font-size:13px"><strong>${esc(ctx.t("servicedeskRcaLabel"))}:</strong> ${esc(activeMission.remediationSteps || "")}</div>
                </div>
              ` : "")}

              <!-- Interactive Decision Workbench -->
              <div class="card" style="margin:0 0 20px 0">
                <div class="card-header">
                  <h4>🔍 ${esc(ctx.t("servicedeskChooseRca"))}</h4>
                </div>
                <div class="card-body" style="display:flex;flex-direction:column;gap:10px">
                  ${(activeMission.diagnosticOptions || []).map((opt, idx) => `
                    <label style="display:flex;gap:10px;align-items:flex-start;padding:10px;border-radius:6px;border:1px solid var(--border);cursor:pointer;background:var(--surface)">
                      <input type="radio" name="sdDiagnosticChoice" value="${idx}" style="margin-top:3px" ${sdState.selectedOptionIndex !== null && Number(sdState.selectedOptionIndex) === idx ? "checked" : ""}>
                      <span style="font-size:13px;line-height:1.4">${esc(opt)}</span>
                    </label>
                  `).join("")}
                </div>
              </div>

              <div style="display:flex;gap:12px">
                <button type="button" class="btn btn-primary" data-servicedesk-grade-mission="${esc(activeMission.id)}">
                  ⚡ ${esc(ctx.t("servicedeskSubmitSolution"))}
                </button>
              </div>
            </div>
          </div>
        `;
      } else if (tab === "sla") {
        tabContent = `
          <div class="card" style="margin-bottom:18px">
            <div class="card-header">
              <h2>${esc(ctx.t("servicedeskTabSla"))}</h2>
            </div>
            <div class="card-body">
              <div class="table-responsive" style="margin-bottom:20px">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Priority Tier</th>
                      <th>Target Initial Response</th>
                      <th>Target Resolution SLA</th>
                      <th>Impact Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><span class="pill pill-sm pill-danger">P1 - Critical</span></td>
                      <td class="mono">15 minutes</td>
                      <td class="mono" style="font-weight:700;color:var(--danger)">1 hour (60m)</td>
                      <td>Complete service outage, core infrastructure down, revenue impact.</td>
                    </tr>
                    <tr>
                      <td><span class="pill pill-sm pill-warning">P2 - High</span></td>
                      <td class="mono">30 minutes</td>
                      <td class="mono" style="font-weight:700;color:var(--warning)">2 hours (120m)</td>
                      <td>Severe degradation, department offline, redundant failover running.</td>
                    </tr>
                    <tr>
                      <td><span class="pill pill-sm pill-info">P3 - Medium</span></td>
                      <td class="mono">2 hours</td>
                      <td class="mono" style="font-weight:700;color:var(--cyan)">4 hours (240m)</td>
                      <td>Single user issue, non-critical workstation or peripheral malfunction.</td>
                    </tr>
                    <tr>
                      <td><span class="pill pill-sm pill-medium">P4 - Low</span></td>
                      <td class="mono">4 hours</td>
                      <td class="mono" style="font-weight:700">8 hours (480m)</td>
                      <td>General inquiry, scheduled maintenance, standard service request.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        `;
      }

      return `
        <div class="page-header">
          <div>
            <h1>${esc(ctx.t("servicedeskTitle"))}</h1>
            <p>${esc(ctx.t("servicedeskSubtitle"))}</p>
          </div>
        </div>

        <div class="ipam-tabs" role="tablist">
          <button type="button" class="ipam-tab ${tab === "tickets" ? "active" : ""}" data-sd-tab="tickets" role="tab">🎫 ${esc(ctx.t("servicedeskTabTickets"))} (${tickets.length})</button>
          <button type="button" class="ipam-tab ${tab === "troubleshoot" ? "active" : ""}" data-sd-tab="troubleshoot" role="tab">🎯 ${esc(ctx.t("servicedeskTabTroubleshoot"))} (${missions.length})</button>
          <button type="button" class="ipam-tab ${tab === "sla" ? "active" : ""}" data-sd-tab="sla" role="tab">⏱️ ${esc(ctx.t("servicedeskTabSla"))}</button>
        </div>

        <div id="servicedeskTabBody">${tabContent}</div>
      `;
    }

    function servicedeskTicketForm(ticket) {
      ticket = ticket || {
        number: "INC-" + Math.floor(100 + Math.random() * 900),
        title: "",
        priority: "P2",
        category: "Network",
        status: "Open",
        affectedSystem: "",
        assignedTo: ""
      };
      return `${formErrorBox()}<div class="form-grid">
        <div class="form-field"><label>${esc(ctx.t("servicedeskTicketNumber"))}</label><input class="form-control mono" name="number" value="${esc(ticket.number)}" required></div>
        <div class="form-field"><label>${esc(ctx.t("servicedeskPriority"))}</label><select class="form-select" name="priority">
          <option value="P1" ${ticket.priority === "P1" ? "selected" : ""}>P1 - Critical (60m SLA)</option>
          <option value="P2" ${ticket.priority === "P2" ? "selected" : ""}>P2 - High (120m SLA)</option>
          <option value="P3" ${ticket.priority === "P3" ? "selected" : ""}>P3 - Medium (240m SLA)</option>
          <option value="P4" ${ticket.priority === "P4" ? "selected" : ""}>P4 - Low (480m SLA)</option>
        </select></div>
        <div class="form-field full"><label>${esc(ctx.t("title"))}</label><input class="form-control" name="title" value="${esc(ticket.title)}" required minlength="3"></div>
        <div class="form-field"><label>${esc(ctx.t("servicedeskCategory"))}</label><input class="form-control" name="category" value="${esc(ticket.category)}" placeholder="e.g. Network, Firewall, Windows, Storage"></div>
        <div class="form-field"><label>${esc(ctx.t("status"))}</label><select class="form-select" name="status">
          <option value="Open" ${ticket.status === "Open" ? "selected" : ""}>Open</option>
          <option value="In progress" ${ticket.status === "In progress" ? "selected" : ""}>In progress</option>
          <option value="Resolved" ${ticket.status === "Resolved" ? "selected" : ""}>Resolved</option>
          <option value="Closed" ${ticket.status === "Closed" ? "selected" : ""}>Closed</option>
        </select></div>
        <div class="form-field"><label>${esc(ctx.t("servicedeskAffected"))}</label><input class="form-control mono" name="affectedSystem" value="${esc(ticket.affectedSystem)}" placeholder="e.g. Core-SW1, FW01"></div>
        <div class="form-field"><label>${esc(ctx.t("servicedeskAssignee"))}</label><input class="form-control" name="assignedTo" value="${esc(ticket.assignedTo)}" placeholder="e.g. Helpdesk Lead"></div>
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

    function subjectForm(subject) {
      subject = subject || {
        name: "", category: "IT & Networking", description: "", objectives: [],
        technicalExplanations: "", codeExamples: "", practicalExercises: "",
        takeaways: "", questions: "", resources: "", tags: [],
        status: "In progress", priority: "Medium", progress: 0
      };
      return `${formErrorBox()}<div class="form-grid">
        <div class="form-field full"><label>${esc(ctx.t("subjectName"))}</label><input class="form-control" name="name" value="${esc(subject.name)}" minlength="2" maxlength="200" required></div>
        <div class="form-field"><label>${esc(ctx.t("category"))}</label><select class="form-select" name="category">${SUBJECT_CATEGORIES.map(c => `<option value="${esc(c)}" ${subject.category === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></div>
        <div class="form-field"><label>${esc(ctx.t("status"))}</label><select class="form-select" name="status">
          <option value="Not started" ${subject.status === "Not started" ? "selected" : ""}>${esc(ctx.t("Not started"))}</option>
          <option value="In progress" ${subject.status === "In progress" ? "selected" : ""}>${esc(ctx.t("In progress"))}</option>
          <option value="Completed" ${subject.status === "Completed" ? "selected" : ""}>${esc(ctx.t("Completed"))}</option>
          <option value="Archived" ${subject.status === "Archived" ? "selected" : ""}>${esc(ctx.t("Archived"))}</option>
        </select></div>
        <div class="form-field"><label>${esc(ctx.t("priority"))}</label><select class="form-select" name="priority">
          <option value="Low" ${subject.priority === "Low" ? "selected" : ""}>${esc(ctx.t("Low"))}</option>
          <option value="Medium" ${subject.priority === "Medium" ? "selected" : ""}>${esc(ctx.t("Medium"))}</option>
          <option value="High" ${subject.priority === "High" ? "selected" : ""}>${esc(ctx.t("High"))}</option>
        </select></div>
        <div class="form-field"><label>${esc(ctx.t("subjectProgress"))}</label><input class="form-control" type="number" name="progress" min="0" max="100" value="${subject.progress || 0}"></div>
        <div class="form-field full"><label>${esc(ctx.t("tags"))}</label><input class="form-control" name="tags" value="${esc((subject.tags || []).join(", "))}"></div>
        <div class="form-field full"><label>${esc(ctx.t("subjectDescription"))}</label><textarea class="form-control" name="description">${esc(subject.description || "")}</textarea></div>
        <div class="form-field full"><label>${esc(ctx.t("learningObjectives"))}</label><textarea class="form-control" name="objectives">${esc((subject.objectives || []).join("\n"))}</textarea></div>
        <div class="form-field full"><label>${esc(ctx.t("technicalExplanations"))}</label><textarea class="form-control" name="technicalExplanations">${esc(subject.technicalExplanations || "")}</textarea></div>
        <div class="form-field full"><label>${esc(ctx.t("codeExamples"))}</label><textarea class="form-control mono" name="codeExamples">${esc(subject.codeExamples || "")}</textarea></div>
        <div class="form-field full"><label>${esc(ctx.t("practicalExercises"))}</label><textarea class="form-control" name="practicalExercises">${esc(subject.practicalExercises || "")}</textarea></div>
        <div class="form-field full"><label>${esc(ctx.t("importantTakeaways"))}</label><textarea class="form-control" name="takeaways">${esc(subject.takeaways || "")}</textarea></div>
        <div class="form-field full"><label>${esc(ctx.t("questionsResearch"))}</label><textarea class="form-control" name="questions">${esc(subject.questions || "")}</textarea></div>
        <div class="form-field full"><label>${esc(ctx.t("resourcesReferences"))}</label><textarea class="form-control" name="resources">${esc(subject.resources || "")}</textarea></div>
      </div>`;
    }

    function noteForm(note) {
      const state = ctx.getState();
      note = note || { title: "", category: "Networking", subjectId: "", tags: [], content: "" };
      return `${formErrorBox()}<div class="form-grid">
        <div class="form-field full"><label>${esc(ctx.t("title"))}</label><input class="form-control" name="title" value="${esc(note.title)}" minlength="2" maxlength="200" required></div>
        <div class="form-field"><label>${esc(ctx.t("noteSubjectField"))}</label><select class="form-select" name="subjectId">
          <option value="">${esc(ctx.t("unassignedSubject"))}</option>
          ${(state.subjects || []).map(s => `<option value="${esc(s.id)}" ${note.subjectId === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
        </select></div>
        <div class="form-field"><label>${esc(ctx.t("category"))}</label><select class="form-select" name="category">${NOTE_CATEGORIES.map(c => `<option value="${esc(c)}" ${note.category === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></div>
        <div class="form-field full"><label>${esc(ctx.t("tags"))}</label><input class="form-control" name="tags" value="${esc((note.tags || []).join(", "))}"></div>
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

    function ipamSpaceForm(space) {
      space = space || { name: "", vrf: "default", description: "" };
      return `${formErrorBox()}<div class="form-grid">
        <div class="form-field full"><label>${esc(ctx.t("name"))}</label><input class="form-control" name="name" value="${esc(space.name)}" minlength="2" maxlength="100" required></div>
        <div class="form-field full"><label>${esc(ctx.t("ipamVrf"))}</label><input class="form-control mono" name="vrf" value="${esc(space.vrf || "default")}" placeholder="e.g. default, corp-internal, lab-vrf" required></div>
        <div class="form-field full"><label>${esc(ctx.t("description"))}</label><textarea class="form-control" name="description" maxlength="1000">${esc(space.description || "")}</textarea></div>
      </div>`;
    }

    function ipamVlanForm(vlan, spaces) {
      spaces = spaces || [];
      vlan = vlan || { vlanId: 10, name: "", addressSpaceId: (spaces[0] ? spaces[0].id : ""), gateway: "", status: "Active", description: "" };
      return `${formErrorBox()}<div class="form-grid">
        <div class="form-field"><label>VLAN ID (1-4094)</label><input class="form-control mono" type="number" name="vlanId" min="1" max="4094" value="${vlan.vlanId}" required></div>
        <div class="form-field"><label>${esc(ctx.t("name"))}</label><input class="form-control" name="name" value="${esc(vlan.name)}" minlength="2" maxlength="100" required></div>
        <div class="form-field"><label>${esc(ctx.t("ipamAddressSpace"))}</label><select class="form-select" name="addressSpaceId" required>
          ${spaces.map(s => `<option value="${esc(s.id)}" ${vlan.addressSpaceId === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
        </select></div>
        <div class="form-field"><label>${esc(ctx.t("ipamGateway"))}</label><input class="form-control mono" name="gateway" value="${esc(vlan.gateway || "")}" placeholder="192.168.10.1"></div>
        <div class="form-field"><label>${esc(ctx.t("status"))}</label><select class="form-select" name="status">
          <option value="Active" ${vlan.status === "Active" ? "selected" : ""}>Active</option>
          <option value="Reserved" ${vlan.status === "Reserved" ? "selected" : ""}>Reserved</option>
          <option value="Deprecated" ${vlan.status === "Deprecated" ? "selected" : ""}>Deprecated</option>
        </select></div>
        <div class="form-field full"><label>${esc(ctx.t("description"))}</label><textarea class="form-control" name="description" maxlength="1000">${esc(vlan.description || "")}</textarea></div>
      </div>`;
    }

    function ipamNetworkForm(network, spaces, vlans) {
      spaces = spaces || [];
      vlans = vlans || [];
      network = network || { name: "", cidr: "192.168.10.0/24", addressSpaceId: (spaces[0] ? spaces[0].id : ""), vlanId: "", gateway: "", dhcpStart: "", dhcpEnd: "", dnsServers: "1.1.1.1, 8.8.8.8", description: "" };
      return `${formErrorBox()}<div class="form-grid">
        <div class="form-field full"><label>${esc(ctx.t("name"))}</label><input class="form-control" name="name" value="${esc(network.name)}" minlength="2" maxlength="100" required></div>
        <div class="form-field"><label>${esc(ctx.t("ipamCidr"))}</label><input class="form-control mono" name="cidr" id="ipamFormCidr" value="${esc(network.cidr)}" placeholder="192.168.10.0/24" required></div>
        <div class="form-field"><label>${esc(ctx.t("ipamAddressSpace"))}</label><select class="form-select" name="addressSpaceId" required>
          ${spaces.map(s => `<option value="${esc(s.id)}" ${network.addressSpaceId === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
        </select></div>
        <div class="form-field"><label>${esc(ctx.t("ipamVlan"))}</label><select class="form-select" name="vlanId">
          <option value="">${esc(ctx.t("none"))}</option>
          ${vlans.map(v => `<option value="${v.vlanId}" ${network.vlanId === v.vlanId ? "selected" : ""}>VLAN ${v.vlanId} · ${esc(v.name)}</option>`).join("")}
        </select></div>
        <div class="form-field"><label>${esc(ctx.t("ipamGateway"))}</label><input class="form-control mono" name="gateway" value="${esc(network.gateway || "")}" placeholder="192.168.10.1"></div>
        <div class="form-field"><label>DHCP Start IP</label><input class="form-control mono" name="dhcpStart" value="${esc(network.dhcpStart || "")}" placeholder="192.168.10.50"></div>
        <div class="form-field"><label>DHCP End IP</label><input class="form-control mono" name="dhcpEnd" value="${esc(network.dhcpEnd || "")}" placeholder="192.168.10.200"></div>
        <div class="form-field full"><label>${esc(ctx.t("ipamDnsServers"))}</label><input class="form-control mono" name="dnsServers" value="${esc(Array.isArray(network.dnsServers) ? network.dnsServers.join(", ") : (network.dnsServers || ""))}" placeholder="1.1.1.1, 8.8.8.8"></div>
        <div class="form-field full"><label>${esc(ctx.t("description"))}</label><textarea class="form-control" name="description" maxlength="1000">${esc(network.description || "")}</textarea></div>
      </div>`;
    }

    function ipamAddressForm(addr, networks, devices) {
      networks = networks || [];
      devices = devices || [];
      addr = addr || { ip: "", hostname: "", networkId: (networks[0] ? networks[0].id : ""), status: "Assigned", mac: "", deviceId: "", interfaceName: "", purpose: "" };
      return `${formErrorBox()}<div class="form-grid">
        <div class="form-field"><label>${esc(ctx.t("ipamSubnets"))}</label><select class="form-select" name="networkId" id="ipamAddressNetworkSelect" required>
          ${networks.map(n => `<option value="${esc(n.id)}" ${addr.networkId === n.id ? "selected" : ""}>${esc(n.name)} (${esc(n.cidr)})</option>`).join("")}
        </select></div>
        <div class="form-field">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px">
            <label>${esc(ctx.t("ipamTabAddresses"))}</label>
            <button type="button" class="btn btn-secondary btn-sm" id="ipamSuggestNextIpBtn" style="padding:2px 8px;font-size:11px">${esc(ctx.t("ipamFindNextIp"))}</button>
          </div>
          <input class="form-control mono" name="ip" id="ipamAddressIpInput" value="${esc(addr.ip)}" placeholder="192.168.10.15" required>
        </div>
        <div class="form-field"><label>${esc(ctx.t("ipamHostname"))}</label><input class="form-control" name="hostname" value="${esc(addr.hostname || "")}" placeholder="srv-dc01"></div>
        <div class="form-field"><label>${esc(ctx.t("status"))}</label><select class="form-select" name="status">
          <option value="Assigned" ${addr.status === "Assigned" ? "selected" : ""}>${esc(ctx.t("ipamAssigned"))}</option>
          <option value="Reserved" ${addr.status === "Reserved" ? "selected" : ""}>${esc(ctx.t("ipamReserved"))}</option>
          <option value="Excluded" ${addr.status === "Excluded" ? "selected" : ""}>${esc(ctx.t("ipamExcluded"))}</option>
        </select></div>
        <div class="form-field"><label>${esc(ctx.t("ipamMac"))}</label><input class="form-control mono" name="mac" value="${esc(addr.mac || "")}" placeholder="00:1A:2B:3C:4D:5E"></div>
        <div class="form-field"><label>${esc(ctx.t("ipamDeviceType"))}</label><select class="form-select" name="deviceId">
          <option value="">${esc(ctx.t("none"))}</option>
          ${devices.map(d => `<option value="${esc(d.id)}" ${addr.deviceId === d.id ? "selected" : ""}>${esc(d.hostname)} (${d.type})</option>`).join("")}
        </select></div>
        <div class="form-field"><label>${esc(ctx.t("ipamInterfaceName"))}</label><input class="form-control mono" name="interfaceName" value="${esc(addr.interfaceName || "")}" placeholder="eth0 / Gi0/1"></div>
        <div class="form-field full"><label>${esc(ctx.t("ipamPurpose"))}</label><textarea class="form-control" name="purpose" maxlength="1000">${esc(addr.purpose || "")}</textarea></div>
      </div>`;
    }

    function ipamDeviceForm(device, vlans) {
      device = device || { hostname: "", type: "Server", vendor: "", model: "", location: "", interfaces: [] };
      const ifacesText = (device.interfaces || []).map(i => `${i.name || ""} | ${i.mac || ""} | ${i.vlanId || ""} | ${(i.ipAddresses || []).join(",")}`).join("\n");
      return `${formErrorBox()}<div class="form-grid">
        <div class="form-field"><label>${esc(ctx.t("ipamHostname"))}</label><input class="form-control" name="hostname" value="${esc(device.hostname)}" minlength="2" maxlength="100" required></div>
        <div class="form-field"><label>${esc(ctx.t("ipamDeviceType"))}</label><select class="form-select" name="type">
          ${["Router", "Switch", "Firewall", "Server", "Hypervisor", "Access Point", "Other"].map(t =>
            `<option value="${t}" ${device.type === t ? "selected" : ""}>${t}</option>`
          ).join("")}
        </select></div>
        <div class="form-field"><label>${esc(ctx.t("ipamVendorModel"))}</label><input class="form-control" name="vendorModel" value="${esc((device.vendor || "") + (device.model ? " " + device.model : ""))}" placeholder="Cisco Catalyst 2960"></div>
        <div class="form-field"><label>${esc(ctx.t("ipamLocation"))}</label><input class="form-control" name="location" value="${esc(device.location || "")}" placeholder="ThinkPad P50 / Rack 1"></div>
        <div class="form-field full">
          <label>${esc(ctx.t("ipamInterfaces"))} (Format: Name | MAC | VLAN ID | IP1,IP2)</label>
          <textarea class="form-control mono" name="interfacesRaw" placeholder="eth0 | 00:1A:2B:3C:4D:5E | 10 | 192.168.10.15">${esc(ifacesText)}</textarea>
          <small class="task-meta" style="margin-top:4px">One interface per line.</small>
        </div>
      </div>`;
    }

    function ipamImportCsvForm(spaces, networks) {
      spaces = spaces || [];
      networks = networks || [];
      return `${formErrorBox()}<div class="form-grid">
        <div class="form-field"><label>Import Entity Type</label><select class="form-select" name="type" id="ipamImportTypeSelect">
          <option value="networks">Networks (Subnets)</option>
          <option value="addresses">IP Addresses</option>
        </select></div>
        <div class="form-field" id="ipamImportSpaceWrap"><label>${esc(ctx.t("ipamAddressSpace"))}</label><select class="form-select" name="addressSpaceId">
          ${spaces.map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join("")}
        </select></div>
        <div class="form-field full" id="ipamImportNetWrap" hidden><label>${esc(ctx.t("ipamSubnets"))}</label><select class="form-select" name="networkId">
          ${networks.map(n => `<option value="${esc(n.id)}">${esc(n.name)} (${esc(n.cidr)})</option>`).join("")}
        </select></div>
        <div class="form-field full">
          <label>CSV Data (Paste CSV or upload file below)</label>
          <textarea class="form-control mono" name="csvText" id="ipamCsvTextArea" style="min-height:140px" placeholder="name,cidr,vlanId,gateway,dhcpStart,dhcpEnd,description&#10;Servers,10.0.1.0/24,10,10.0.1.1,10.0.1.50,10.0.1.200,Production Servers"></textarea>
        </div>
        <div class="form-field full">
          <label>Or select a CSV file from disk</label>
          <input type="file" id="ipamCsvFileInput" accept=".csv,text/csv">
        </div>
      </div>`;
    }

    function cmdbAssetForm(asset, racks, allAssets) {
      racks = racks || [];
      allAssets = allAssets || [];
      asset = asset || {
        assetTag: `TAG-${Date.now().toString().slice(-4)}`,
        serialNumber: "",
        name: "",
        type: "Server",
        status: "Operational",
        vendor: "",
        model: "",
        location: "",
        rackId: racks[0]?.id || "",
        rackUnit: 1,
        rackHeight: 1,
        powerWatts: 250,
        ipAddress: "",
        macAddress: "",
        owner: "",
        warrantyExpiry: "",
        notes: "",
        dependencies: []
      };
      const depSet = new Set(asset.dependencies || []);
      const otherAssets = (allAssets || []).filter(a => a.id !== asset.id);

      return `${formErrorBox()}<div class="form-grid">
        <div class="form-field"><label>${esc(ctx.t("name"))}</label><input class="form-control" name="name" value="${esc(asset.name)}" minlength="2" maxlength="150" required placeholder="e.g. hv-host01.corp.local"></div>
        <div class="form-field"><label>${esc(ctx.t("cmdbAssetTag"))}</label><input class="form-control mono" name="assetTag" value="${esc(asset.assetTag)}" minlength="2" maxlength="50" required placeholder="TAG-SRV-001"></div>
        <div class="form-field"><label>${esc(ctx.t("cmdbSerial"))}</label><input class="form-control mono" name="serialNumber" value="${esc(asset.serialNumber || "")}" maxlength="100" placeholder="e.g. 8G2H9P2"></div>
        <div class="form-field"><label>${esc(ctx.t("type"))}</label>
          <select class="form-select" name="type" required>
            ${["Server", "Switch", "Router", "Firewall", "Storage", "UPS", "PDU", "Workstation", "Other"].map(t =>
              `<option value="${t}" ${t === asset.type ? "selected" : ""}>${t}</option>`
            ).join("")}
          </select>
        </div>
        <div class="form-field"><label>${esc(ctx.t("status"))}</label>
          <select class="form-select" name="status" required>
            ${["Operational", "Maintenance", "Retired", "Provisioning", "Decommissioned"].map(s =>
              `<option value="${s}" ${s === asset.status ? "selected" : ""}>${esc(ctx.t(s) || s)}</option>`
            ).join("")}
          </select>
        </div>
        <div class="form-field"><label>${esc(ctx.t("vendor"))}</label><input class="form-control" name="vendor" value="${esc(asset.vendor || "")}" placeholder="e.g. Dell EMC, Cisco, Fortinet"></div>
        <div class="form-field"><label>${esc(ctx.t("model"))}</label><input class="form-control" name="model" value="${esc(asset.model || "")}" placeholder="e.g. PowerEdge R740 2U"></div>
        <div class="form-field"><label>${esc(ctx.t("cmdbTotalRacks"))}</label>
          <select class="form-select" name="rackId">
            <option value="">-- No Rack --</option>
            ${racks.map(r => `<option value="${esc(r.id)}" ${r.id === asset.rackId ? "selected" : ""}>${esc(r.name)} (${r.totalUnits}U)</option>`).join("")}
          </select>
        </div>
        <div class="form-field"><label>${esc(ctx.t("cmdbRackPosition"))} (Unit 1–42)</label><input class="form-control mono" type="number" name="rackUnit" min="1" max="52" value="${asset.rackUnit || 1}"></div>
        <div class="form-field"><label>Height (RU: 1U–10U)</label><input class="form-control mono" type="number" name="rackHeight" min="1" max="10" value="${asset.rackHeight || 1}"></div>
        <div class="form-field"><label>${esc(ctx.t("cmdbPowerWatts"))}</label><input class="form-control mono" type="number" name="powerWatts" min="0" max="20000" value="${asset.powerWatts || 0}"></div>
        <div class="form-field"><label>IP Address</label><input class="form-control mono" name="ipAddress" value="${esc(asset.ipAddress || "")}" placeholder="10.10.10.10"></div>
        <div class="form-field"><label>MAC Address</label><input class="form-control mono" name="macAddress" value="${esc(asset.macAddress || "")}" placeholder="00:1A:2B:3C:4D:5E"></div>
        <div class="form-field"><label>${esc(ctx.t("owner"))}</label><input class="form-control" name="owner" value="${esc(asset.owner || "")}" placeholder="e.g. Infrastructure Team"></div>
        <div class="form-field"><label>${esc(ctx.t("cmdbWarranty"))}</label><input class="form-control mono" type="date" name="warrantyExpiry" value="${esc(asset.warrantyExpiry || "")}"></div>
        <div class="form-field full"><label>${esc(ctx.t("cmdbDependencies"))}</label>
          <div style="max-height:120px;overflow-y:auto;border:1px solid var(--border);border-radius:6px;padding:8px;background:var(--surface)">
            ${otherAssets.length ? otherAssets.map(oa => `
              <label style="display:flex;align-items:center;gap:8px;font-size:12px;margin-bottom:4px;cursor:pointer">
                <input type="checkbox" name="dep_${esc(oa.id)}" ${depSet.has(oa.id) ? "checked" : ""}>
                <span class="mono" style="color:var(--cyan)">[${esc(oa.assetTag)}]</span>
                <strong>${esc(oa.name)}</strong>
                <span class="pill pill-sm pill-info">${esc(oa.type)}</span>
              </label>
            `).join("") : `<span style="color:var(--muted);font-size:12px">No other assets to link.</span>`}
          </div>
        </div>
        <div class="form-field full"><label>${esc(ctx.t("notes"))}</label><textarea class="form-control" name="notes" maxlength="1000">${esc(asset.notes || "")}</textarea></div>
      </div>`;
    }

    function cmdbRackForm(rack) {
      rack = rack || { name: "", location: "", totalUnits: 42, maxPowerWatts: 6000, notes: "" };
      return `${formErrorBox()}<div class="form-grid">
        <div class="form-field full"><label>${esc(ctx.t("name"))}</label><input class="form-control" name="name" value="${esc(rack.name)}" minlength="2" maxlength="100" required placeholder="e.g. Rack DC1-A01"></div>
        <div class="form-field"><label>${esc(ctx.t("location"))}</label><input class="form-control" name="location" value="${esc(rack.location || "")}" placeholder="Primary Datacenter - Row A"></div>
        <div class="form-field"><label>Total Height (Units)</label><input class="form-control mono" type="number" name="totalUnits" min="1" max="52" value="${rack.totalUnits || 42}" required></div>
        <div class="form-field"><label>Max Power Budget (Watts)</label><input class="form-control mono" type="number" name="maxPowerWatts" min="500" max="50000" value="${rack.maxPowerWatts || 6000}" required></div>
        <div class="form-field full"><label>${esc(ctx.t("notes"))}</label><textarea class="form-control" name="notes" maxlength="1000">${esc(rack.notes || "")}</textarea></div>
      </div>`;
    }

    function nocTargetForm(target) {
      target = target || { name: "", ip: "192.168.10.1", port: 80, type: "server" };
      return `${formErrorBox()}<div class="form-grid">
        <div class="form-field full"><label>${esc(ctx.t("name"))}</label><input class="form-control" name="name" value="${esc(target.name)}" required minlength="2" placeholder="e.g. Core Switch Gi0/1"></div>
        <div class="form-field"><label>IP Address / Hostname</label><input class="form-control mono" name="ip" value="${esc(target.ip)}" required placeholder="192.168.10.1"></div>
        <div class="form-field"><label>Port</label><input class="form-control mono" type="number" name="port" min="1" max="65535" value="${target.port || 80}" required></div>
        <div class="form-field full"><label>${esc(ctx.t("type"))}</label><select class="form-select" name="type">
          ${["router", "switch", "firewall", "server", "cloud", "workstation", "other"].map(tp => `<option value="${tp}" ${target.type === tp ? "selected" : ""}>${tp.toUpperCase()}</option>`).join("")}
        </select></div>
      </div>`;
    }

    function firewallRuleForm(rule) {
      rule = rule || { name: "", action: "PERMIT", protocol: "TCP", srcCidr: "any", dstCidr: "any", dstPort: "any", description: "" };
      return `${formErrorBox()}<div class="form-grid">
        <div class="form-field full"><label>${esc(ctx.t("firewallRuleName"))}</label><input class="form-control" name="name" value="${esc(rule.name)}" required minlength="2" placeholder="e.g. Allow Web DMZ"></div>
        <div class="form-field"><label>${esc(ctx.t("firewallAction"))}</label><select class="form-select" name="action">
          <option value="PERMIT" ${rule.action === "PERMIT" ? "selected" : ""}>PERMIT (Allow)</option>
          <option value="DENY" ${rule.action === "DENY" ? "selected" : ""}>DENY (Block)</option>
        </select></div>
        <div class="form-field"><label>${esc(ctx.t("firewallProtocol"))}</label><select class="form-select" name="protocol">
          <option value="ANY" ${rule.protocol === "ANY" ? "selected" : ""}>ANY</option>
          <option value="TCP" ${rule.protocol === "TCP" ? "selected" : ""}>TCP</option>
          <option value="UDP" ${rule.protocol === "UDP" ? "selected" : ""}>UDP</option>
          <option value="ICMP" ${rule.protocol === "ICMP" ? "selected" : ""}>ICMP</option>
        </select></div>
        <div class="form-field"><label>${esc(ctx.t("firewallSource"))}</label><input class="form-control mono" name="srcCidr" value="${esc(rule.srcCidr || "any")}" placeholder="any or 192.168.10.0/24"></div>
        <div class="form-field"><label>${esc(ctx.t("firewallDestination"))}</label><input class="form-control mono" name="dstCidr" value="${esc(rule.dstCidr || "any")}" placeholder="any or 10.10.30.0/24"></div>
        <div class="form-field"><label>${esc(ctx.t("firewallPort"))}</label><input class="form-control mono" name="dstPort" value="${esc(String(rule.dstPort || "any"))}" placeholder="any or 80,443 or 1024-2000"></div>
        <div class="form-field full"><label>${esc(ctx.t("description"))}</label><textarea class="form-control" name="description" maxlength="300">${esc(rule.description || "")}</textarea></div>
      </div>`;
    }


    // ==================== TOPOLOGY CANVAS ====================
    function topology() {
      const state = ctx.getState();
      const topos = state.topologies || [];
      const currentTopo = topos[0] || {
        id: "topo-default",
        name: "Default Topology",
        layoutData: { nodes: [], links: [] }
      };
      const nodes = (currentTopo.layoutData && currentTopo.layoutData.nodes) || [];
      const links = (currentTopo.layoutData && currentTopo.layoutData.links) || [];
      const ipamDevices = state.ipamDevices || [];

      return `
        <div class="page-header">
          <div>
            <h1>${esc(ctx.t("topologyTitle"))}</h1>
            <p>${esc(ctx.t("topologySub"))}</p>
          </div>
          <div class="header-actions">
            <button type="button" class="btn btn-secondary" data-action="topo-import-ipam">${esc(ctx.t("ipamLinkDevice"))}</button>
            <button type="button" class="btn btn-secondary" data-action="topo-export">${esc(ctx.t("exportTopology"))}</button>
            <button type="button" class="btn btn-primary" data-action="topo-add-node">+ ${esc(ctx.t("addNode"))}</button>
          </div>
        </div>

        <div class="topology-toolbar">
          <div style="display:flex;align-items:center;gap:8px">
            <button type="button" class="btn btn-secondary btn-sm" data-action="topo-zoom-in">${esc(ctx.t("zoomIn"))} +</button>
            <button type="button" class="btn btn-secondary btn-sm" data-action="topo-zoom-out">${esc(ctx.t("zoomOut"))} -</button>
            <button type="button" class="btn btn-secondary btn-sm" data-action="topo-zoom-reset">${esc(ctx.t("resetZoom"))}</button>
            <button type="button" class="btn btn-secondary btn-sm" data-action="topo-add-link">+ ${esc(ctx.t("addLink"))}</button>
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="task-meta">${nodes.length} ${esc(ctx.t("topoDevicesCount"))} · ${links.length} ${esc(ctx.t("topoLinksCount"))}</span>
            <button type="button" class="btn btn-primary btn-sm" data-action="topo-save">${esc(ctx.t("saveTopology"))}</button>
            <button type="button" class="btn btn-danger btn-sm" data-action="topo-clear">${esc(ctx.t("clearTopology"))}</button>
          </div>
        </div>

        <div class="topology-workspace-wrapper" style="margin-top:14px">
          <div class="topology-canvas-wrap" id="topoCanvasWrap" style="position:relative;cursor:grab;">
            <svg id="topoCanvasSvg" class="topology-canvas-svg" viewBox="0 0 680 420" preserveAspectRatio="xMidYMid meet">
              <defs>
                <pattern id="topoGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="var(--border)" stroke-width="0.7" opacity="0.6"/>
                </pattern>
                <filter id="topoPulseGlow" x="-50%" y="-50%" width="200%" height="200%">
                  <feDropShadow dx="0" dy="0" stdDeviation="3" flood-color="#06b6d4" flood-opacity="0.9"/>
                </filter>
                <filter id="topoPingGlow" x="-50%" y="-50%" width="200%" height="200%">
                  <feDropShadow dx="0" dy="0" stdDeviation="5" flood-color="#38bdf8" flood-opacity="1"/>
                </filter>
              </defs>
              <rect width="100%" height="100%" fill="url(#topoGrid)" />
              <g id="topoTransformGroup" transform="translate(0, 0) scale(1)">
                <!-- Links Layer with Active Traffic Pulses -->
                <g id="topoLinksGroup">
                  ${links.map(l => {
                    const src = nodes.find(n => n.id === l.source);
                    const tgt = nodes.find(n => n.id === l.target);
                    if (!src || !tgt) return "";
                    const midX = (src.x + tgt.x) / 2;
                    const midY = (src.y + tgt.y) / 2;
                    const isDown = l.status === "down";
                    return `
                      <g class="topology-link-wrap ${isDown ? "is-down" : "is-up"}" data-link-id="${esc(l.id)}">
                        <!-- Hit area for easy selection -->
                        <line class="topology-link-hit" x1="${src.x}" y1="${src.y}" x2="${tgt.x}" y2="${tgt.y}" stroke="transparent" stroke-width="14" cursor="pointer"/>
                        <!-- Visible Link Line -->
                        <line class="topology-link ${isDown ? "down" : "up"}" x1="${src.x}" y1="${src.y}" x2="${tgt.x}" y2="${tgt.y}"
                              stroke="${isDown ? "var(--danger, #ef4444)" : "var(--cyan, #06b6d4)"}"
                              stroke-width="${isDown ? "2" : "2.5"}"
                              stroke-dasharray="${isDown ? "6,4" : "none"}"
                              cursor="pointer"/>
                        <!-- Telemetry Packet Pulse if UP -->
                        ${!isDown ? `
                          <circle r="3.5" fill="var(--cyan, #06b6d4)" filter="url(#topoPulseGlow)" class="topo-link-pulse">
                            <animateMotion class="topo-pulse-anim" path="M ${src.x} ${src.y} L ${tgt.x} ${tgt.y}" dur="${2.4 + ((l.id || '').charCodeAt(0) % 3) * 0.5}s" repeatCount="indefinite" />
                          </circle>
                        ` : ""}
                        <!-- Midpoint VLAN Badge -->
                        ${l.vlan ? `
                          <rect class="topo-vlan-bg" x="${midX - 35}" y="${midY - 10}" width="70" height="20" rx="4" fill="var(--surface)" stroke="var(--border)" stroke-width="1" cursor="pointer"/>
                          <text class="topo-vlan-txt" x="${midX}" y="${midY + 4}" text-anchor="middle" font-size="10" font-weight="700" fill="var(--text)" cursor="pointer">VLAN ${esc(l.vlan)}</text>
                        ` : ""}
                        <!-- Endpoint Interface Labels -->
                        ${l.sourceInterface ? `
                          <text class="topo-src-iface" x="${Math.round(src.x + (tgt.x - src.x) * 0.28) + (Math.abs(tgt.x - src.x) < 40 ? 22 : 0)}" y="${Math.round(src.y + (tgt.y - src.y) * 0.28) - 8}" text-anchor="middle" font-size="9" font-family="monospace" fill="var(--muted)">${esc(l.sourceInterface)}</text>
                        ` : ""}
                        ${l.targetInterface ? `
                          <text class="topo-tgt-iface" x="${Math.round(src.x + (tgt.x - src.x) * 0.72) + (Math.abs(tgt.x - src.x) < 40 ? 22 : 0)}" y="${Math.round(src.y + (tgt.y - src.y) * 0.72) - 8}" text-anchor="middle" font-size="9" font-family="monospace" fill="var(--muted)">${esc(l.targetInterface)}</text>
                        ` : ""}
                      </g>`;
                  }).join("")}
                </g>
                <!-- Nodes Layer with Blinking NIC Status LEDs -->
                <g id="topoNodesGroup">
                  ${nodes.map(n => {
                    const typeIcon = n.type === "router" ? "🌐" : n.type === "switch" ? "🔀" : n.type === "firewall" ? "🛡️" : n.type === "server" ? "🖥️" : n.type === "ap" ? "📡" : "💻";
                    const color = n.type === "router" ? "var(--primary)" : n.type === "switch" ? "var(--cyan)" : n.type === "firewall" ? "var(--danger)" : n.type === "server" ? "var(--warning)" : "var(--muted)";
                    return `
                      <g class="topology-node" data-node-id="${esc(n.id)}" transform="translate(${n.x}, ${n.y})" role="button" tabindex="0" aria-label="${esc(n.name)} (${esc(n.type)})">
                        <circle r="26" class="topo-node-circle" fill="var(--surface)" stroke="${color}" stroke-width="2.5" />
                        <!-- Blinking Hardware NIC Status LED -->
                        <circle cx="18" cy="-18" r="4" class="topo-nic-led" fill="var(--status-up, #10b981)">
                          <animate attributeName="opacity" values="1;0.35;1" dur="${1.6 + ((n.id || '').charCodeAt((n.id || '').length - 1) % 5) * 0.3}s" repeatCount="indefinite" />
                        </circle>
                        <text y="6" text-anchor="middle" font-size="18">${typeIcon}</text>
                        <text y="42" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">${esc(n.name)}</text>
                        <text y="56" text-anchor="middle" font-size="10" font-family="var(--font-mono, monospace)" fill="var(--muted)">${esc(n.ip || "")}</text>
                      </g>`;
                  }).join("")}
                </g>
                <!-- Live Ping Animation Layer -->
                <g id="topoPingLayer" pointer-events="none"></g>
              </g>
            </svg>
          </div>

          <div class="topology-side-panel">
            <div class="card">
              <div class="card-header">
                <h2>${esc(ctx.t("nodeProperties"))}</h2>
              </div>
              <div class="card-body" id="topoSelectedProps">
                <p class="task-meta" style="text-align:center;padding:24px 0">${esc(ctx.t("topoClickHint"))}</p>
              </div>
            </div>

            <div class="card" style="margin-top:14px">
              <div class="card-header">
                <h2>${esc(ctx.t("ipamLinkDevice"))}</h2>
              </div>
              <div class="card-body">
                <p class="task-meta" style="margin-bottom:10px">${esc(ctx.t("topoIpamHint"))}</p>
                <div style="display:flex;flex-direction:column;gap:6px;max-height:220px;overflow-y:auto">
                  ${ipamDevices.length ? ipamDevices.map(d => `
                    <div class="task-row" style="padding:8px 10px;cursor:pointer" data-action="place-ipam-device" data-device-id="${esc(d.id)}">
                      <div style="font-size:16px">${d.type === "Router" ? "🌐" : d.type === "Switch" ? "🔀" : d.type === "Firewall" ? "🛡️" : "🖥️"}</div>
                      <div style="flex:1">
                        <div style="font-weight:600;font-size:12px">${esc(d.hostname)}</div>
                        <div class="task-meta" style="font-size:10px">${esc(d.vendor || "")} ${esc(d.model || "")} · ${esc(d.type)}</div>
                      </div>
                      <button type="button" class="btn btn-secondary btn-sm" style="font-size:11px" data-action="place-ipam-device" data-device-id="${esc(d.id)}">+</button>
                    </div>
                  `).join("") : `<p class="task-meta">No IPAM devices yet. Create devices in the IPAM tab first.</p>`}
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // ==================== CERTIFICATION EXAM SIMULATOR ====================
    function exams() {
      const state = ctx.getState();
      const attempts = state.examAttempts || [];
      const session = root.InfraApp.activeExamSession;

      if (session) {
        if (session.finished) {
          // Render Scorecard
          const res = session.result;
          return `
            <div class="page-header">
              <div>
                <h1>${esc(ctx.t("examResults"))}</h1>
                <p>${esc(session.config.titleEn)} (${session.mode === "timed" ? esc(ctx.t("timedExam")) : esc(ctx.t("studyMode"))})</p>
              </div>
              <div class="header-actions">
                <button type="button" class="btn btn-primary" data-action="exam-restart">${esc(ctx.t("retakeExam"))}</button>
                <button type="button" class="btn btn-secondary" data-action="exam-exit">Back to Overview</button>
              </div>
            </div>

            <div class="card ${res.passed ? "banner-success" : "banner-danger"}" style="padding:24px;margin-bottom:16px;text-align:center">
              <h2 style="font-size:28px;margin-bottom:8px">${res.passed ? "🎉 " + esc(ctx.t("passedExam")) : "⚠️ " + esc(ctx.t("failedExam"))}</h2>
              <div style="font-size:42px;font-weight:800;color:${res.passed ? "var(--success)" : "var(--danger)"}">${res.score}%</div>
              <p class="task-meta">${esc(ctx.t("passingThreshold"))}: ${res.passingThreshold}% · ${res.correctCount} / ${res.totalQuestions} Questions Correct</p>
            </div>

            <div class="card" style="margin-bottom:16px">
              <div class="card-header"><h2>${esc(ctx.t("domainBreakdown"))}</h2></div>
              <div class="card-body">
                <div style="display:flex;flex-direction:column;gap:12px">
                  ${Object.entries(res.domainBreakdown || {}).map(([dom, d]) => `
                    <div>
                      <div style="display:flex;justify-content:space-between;margin-bottom:4px;font-size:13px;font-weight:600">
                        <span>${esc(dom)}</span>
                        <span>${d.correct} / ${d.total} (${d.percentage}%)</span>
                      </div>
                      <div class="progress-bar-wrap" style="height:8px;background:var(--surface-3);border-radius:4px;overflow:hidden">
                        <div style="height:100%;width:${d.percentage}%;background:${d.percentage >= 80 ? "var(--success)" : d.percentage >= 60 ? "var(--warning)" : "var(--danger)"}"></div>
                      </div>
                    </div>
                  `).join("")}
                </div>
              </div>
            </div>

            <div class="card">
              <div class="card-header"><h2>Question Review</h2></div>
              <div class="card-body">
                <div style="display:flex;flex-direction:column;gap:16px">
                  ${session.questions.map((q, idx) => {
                    const ans = session.answers[idx];
                    const isCorrect = ans && (Array.isArray(ans) ? ans.sort().join(",") === q.correctAnswer.sort().join(",") : ans === q.correctAnswer);
                    const lang = state.settings.language === "ar" ? "ar" : "en";
                    const prompt = lang === "ar" && q.promptAr ? q.promptAr : q.promptEn;
                    const explanation = lang === "ar" && q.explanationAr ? q.explanationAr : q.explanationEn;
                    return `
                      <div class="card" style="padding:16px;background:var(--surface-2);border-left:4px solid ${isCorrect ? "var(--success)" : "var(--danger)"}">
                        <div style="display:flex;justify-content:space-between;margin-bottom:8px">
                          <strong>Q${idx + 1}. ${esc(q.domain)}</strong>
                          <span class="pill ${isCorrect ? "pill-success" : "pill-danger"}">${isCorrect ? "Correct" : "Incorrect"}</span>
                        </div>
                        <p style="font-weight:600;margin-bottom:12px">${esc(prompt)}</p>
                        <div class="exam-explanation-box">
                          <strong>${esc(ctx.t("explanation"))}:</strong>
                          <p style="margin-top:6px;font-size:13px;line-height:1.5">${esc(explanation)}</p>
                        </div>
                      </div>
                    `;
                  }).join("")}
                </div>
              </div>
            </div>
          `;
        }

        // Active Session Screen
        const currentQ = session.getCurrentQuestion();
        const currentIdx = session.currentIndex;
        const total = session.totalQuestions;
        const lang = state.settings.language === "ar" ? "ar" : "en";
        const prompt = lang === "ar" && currentQ.promptAr ? currentQ.promptAr : currentQ.promptEn;
        const explanation = lang === "ar" && currentQ.explanationAr ? currentQ.explanationAr : currentQ.explanationEn;
        const options = (lang === "ar" && currentQ.optionsAr) ? currentQ.optionsAr : currentQ.optionsEn;
        const selectedOption = session.answers[currentIdx];
        const isFlagged = session.flagged.has(currentIdx);

        return `
          <div class="page-header">
            <div>
              <h1>${esc(session.config.titleEn)}</h1>
              <p>${session.mode === "timed" ? esc(ctx.t("timedExam")) : esc(ctx.t("studyMode"))} · ${esc(ctx.t("questionNum", { current: currentIdx + 1, total: total }))}</p>
            </div>
            <div class="header-actions">
              ${session.mode === "timed" ? `
                <div class="exam-timer-pill" id="examTimerDisplay">⏱ 00:00</div>
              ` : ""}
              <button type="button" class="btn ${isFlagged ? "btn-warning" : "btn-secondary"}" data-action="exam-toggle-flag">
                ${isFlagged ? "★ " + esc(ctx.t("unflagQuestion")) : "☆ " + esc(ctx.t("flagQuestion"))}
              </button>
              <button type="button" class="btn btn-danger" data-action="exam-finish">${esc(ctx.t("submitExam"))}</button>
            </div>
          </div>

          <div class="exam-layout">
            <div class="exam-question-card">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span class="pill pill-primary">${esc(currentQ.domain)}</span>
                <span class="task-meta">Question ${currentIdx + 1} of ${total}</span>
              </div>
              <h2 style="font-size:18px;line-height:1.5">${esc(prompt)}</h2>

              <div style="display:flex;flex-direction:column;gap:10px;margin-top:10px">
                ${options.map((opt, oIdx) => {
                  const isChecked = selectedOption === oIdx;
                  return `
                    <label class="exam-option-item ${isChecked ? "selected" : ""}" data-action="exam-select-opt" data-option-idx="${oIdx}">
                      <input type="radio" name="exam_q_opt" value="${oIdx}" ${isChecked ? "checked" : ""} style="margin-top:3px">
                      <span style="font-size:14px;line-height:1.4">${esc(opt)}</span>
                    </label>
                  `;
                }).join("")}
              </div>

              ${session.mode === "study" && selectedOption !== undefined ? `
                <div class="exam-explanation-box" style="margin-top:16px">
                  <div style="font-weight:700;margin-bottom:6px;color:var(--primary)">${esc(ctx.t("explanation"))}</div>
                  <p style="font-size:13px;line-height:1.5">${esc(explanation)}</p>
                </div>
              ` : ""}

              <div style="display:flex;justify-content:space-between;margin-top:16px">
                <button type="button" class="btn btn-secondary" data-action="exam-prev" ${currentIdx === 0 ? "disabled" : ""}>‹ ${esc(ctx.t("prevQuestion"))}</button>
                <button type="button" class="btn btn-primary" data-action="exam-next">${currentIdx + 1 === total ? esc(ctx.t("submitExam")) : esc(ctx.t("nextQuestion")) + " ›"}</button>
              </div>
            </div>

            <div class="card">
              <div class="card-header"><h2>Question Palette</h2></div>
              <div class="card-body">
                <div class="exam-palette-grid">
                  ${Array.from({ length: total }, (_, i) => {
                    const isAns = session.answers[i] !== undefined;
                    const isFlg = session.flagged.has(i);
                    const isCur = session.currentIndex === i;
                    let cls = "exam-palette-btn";
                    if (isCur) cls += " current";
                    if (isFlg) cls += " flagged";
                    else if (isAns) cls += " answered";
                    return `<button type="button" class="${cls}" data-action="exam-jump" data-target-idx="${i}">${i + 1}</button>`;
                  }).join("")}
                </div>
              </div>
            </div>
          </div>
        `;
      }

      // Default Overview Screen
      return `
        <div class="page-header">
          <div>
            <h1>${esc(ctx.t("examSimulatorTitle"))}</h1>
            <p>${esc(ctx.t("examSimulatorSub"))}</p>
          </div>
        </div>

        <div class="exam-selector-cards">
          <div class="exam-card">
            <span class="pill pill-primary" style="align-self:flex-start">Cisco Systems</span>
            <h2>200-301 CCNA</h2>
            <p class="task-meta">60 Questions · 6 Knowledge Domains · Network Fundamentals, IP Connectivity, Security, Automation.</p>
            <div style="display:flex;gap:10px;margin-top:auto">
              <button type="button" class="btn btn-primary" style="flex:1" data-action="start-exam" data-exam-key="CCNA" data-mode="timed">Timed Exam</button>
              <button type="button" class="btn btn-secondary" style="flex:1" data-action="start-exam" data-exam-key="CCNA" data-mode="study">Study Mode</button>
            </div>
          </div>

          <div class="exam-card">
            <span class="pill pill-danger" style="align-self:flex-start">Fortinet Network Security</span>
            <h2>NSE 4 (FortiOS 7.x)</h2>
            <p class="task-meta">40 Questions · 5 Domains · Firewall Policies, IPsec VPN, Security Fabric, NAT, Routing & HA.</p>
            <div style="display:flex;gap:10px;margin-top:auto">
              <button type="button" class="btn btn-primary" style="flex:1" data-action="start-exam" data-exam-key="NSE4" data-mode="timed">Timed Exam</button>
              <button type="button" class="btn btn-secondary" style="flex:1" data-action="start-exam" data-exam-key="NSE4" data-mode="study">Study Mode</button>
            </div>
          </div>

          <div class="exam-card">
            <span class="pill pill-warning" style="align-self:flex-start">CompTIA Cybersecurity</span>
            <h2>Security+ (SY0-701)</h2>
            <p class="task-meta">5 Core Practice Questions · 4 Domains · Threats, ZTA Architecture, Cryptography & SecOps.</p>
            <div style="display:flex;gap:10px;margin-top:auto">
              <button type="button" class="btn btn-primary" style="flex:1" data-action="start-exam" data-exam-key="SECPLUS" data-mode="timed">Timed Exam</button>
              <button type="button" class="btn btn-secondary" style="flex:1" data-action="start-exam" data-exam-key="SECPLUS" data-mode="study">Study Mode</button>
            </div>
          </div>

          <div class="exam-card">
            <span class="pill pill-info" style="align-self:flex-start">Microsoft Cloud</span>
            <h2>Azure Fundamentals (AZ-900)</h2>
            <p class="task-meta">5 Core Practice Questions · 3 Domains · Cloud Concepts, Architecture, VNet Peering & Governance.</p>
            <div style="display:flex;gap:10px;margin-top:auto">
              <button type="button" class="btn btn-primary" style="flex:1" data-action="start-exam" data-exam-key="AZ900" data-mode="timed">Timed Exam</button>
              <button type="button" class="btn btn-secondary" style="flex:1" data-action="start-exam" data-exam-key="AZ900" data-mode="study">Study Mode</button>
            </div>
          </div>
        </div>

        <!-- Performance-Based Question (PBQ) Hands-On Drill -->
        ${(() => {
          const pbqs = [
            {
              qEn: "Scenario: You need to match subnet 192.168.10.0/26 in a Cisco IOS ACL. Enter the exact Wildcard Mask:",
              qAr: "السيناريو: مطلوب مطابقة شبكة 192.168.10.0/26 في قائمة ACL على Cisco IOS. ما هو الـ Wildcard Mask الصحيح؟",
              placeholder: "e.g. 0.0.0.63",
              ans: "0.0.0.63"
            },
            {
              qEn: "Scenario: A server has IP 10.20.4.15/22. Enter the exact Broadcast IPv4 address for this subnet:",
              qAr: "السيناريو: خادم بعنوان 10.20.4.15/22. أدخل عنوان البث (Broadcast) الدقيق لهذه الشبكة:",
              placeholder: "e.g. 10.20.7.255",
              ans: "10.20.7.255"
            },
            {
              qEn: "Scenario: Configure a Cisco IOS default static route pointing to next-hop 172.16.1.1 (exact command):",
              qAr: "السيناريو: اكتب أمر Cisco IOS لإضافة مسار افتراضي (Default Static Route) عبر البوابة 172.16.1.1:",
              placeholder: "ip route 0.0.0.0 0.0.0.0 172.16.1.1",
              ans: "ip route 0.0.0.0 0.0.0.0 172.16.1.1"
            },
            {
              qEn: "Scenario: What is the first usable host IPv4 address in subnet 192.168.50.128/25?",
              qAr: "السيناريو: ما هو أول عنوان IPv4 صالح لجهاز مضيف في الشبكة 192.168.50.128/25؟",
              placeholder: "e.g. 192.168.50.129",
              ans: "192.168.50.129"
            }
          ];
          const pIdx = (root.InfraApp.pbqIndex || 0) % pbqs.length;
          const pbq = pbqs[pIdx];
          const isAr = ctx.lang() === "ar";
          return `
            <div class="card" id="pbqDrillCard" style="margin-top:20px;border-inline-start:4px solid var(--primary)">
              <div class="card-header">
                <div>
                  <h2>🛠️ ${esc(ctx.t("pbqDrillTitle"))} (${pIdx + 1}/${pbqs.length})</h2>
                  <small style="color:var(--muted)">${esc(ctx.t("pbqDrillSub"))}</small>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" data-action="next-pbq-drill">${esc(ctx.t("pbqNextBtn"))} →</button>
              </div>
              <div class="card-body">
                <p style="font-weight:600;margin:0 0 10px">${esc(isAr ? pbq.qAr : pbq.qEn)}</p>
                <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
                  <input type="text" id="pbqAnswerInput" class="form-control mono" style="max-width:320px" placeholder="${esc(pbq.placeholder)}">
                  <button type="button" class="btn btn-primary" data-action="check-pbq-drill" data-pbq-ans="${esc(pbq.ans)}">${esc(ctx.t("pbqCheckBtn"))}</button>
                </div>
              </div>
            </div>
          `;
        })()}

        <div class="card" style="margin-top:20px">
          <div class="card-header">
            <h2>${esc(ctx.t("examHistory"))}</h2>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Exam</th>
                  <th>Mode</th>
                  <th>Score</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Duration</th>
                </tr>
              </thead>
              <tbody>
                ${attempts.length ? attempts.map(a => `
                  <tr>
                    <td><strong>${esc(a.examKey)}</strong> (${esc(a.examTitle || "")})</td>
                    <td><span class="pill pill-sm ${a.mode === "timed" ? "pill-primary" : "pill-secondary"}">${esc(a.mode)}</span></td>
                    <td><strong style="color:${a.passed ? "var(--success)" : "var(--danger)"}">${a.score}%</strong></td>
                    <td><span class="pill pill-sm ${a.passed ? "pill-success" : "pill-danger"}">${a.passed ? "PASSED" : "FAILED"}</span></td>
                    <td>${esc(a.date)}</td>
                    <td>${Math.round((a.durationSeconds || 0) / 60)} min</td>
                  </tr>
                `).join("") : `<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--muted)">${esc(ctx.t("noAttemptsYet"))}</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    // ==================== SSH LAB VERIFIER ====================
    function sshVerifier() {
      const state = ctx.getState();
      const sshStatus = root.InfraApp.sshRuntimeStatus || { dpapiAvailable: true, netmikoAvailable: true, devices: [] };
      const lastResult = root.InfraApp.lastSshResult;

      return `
        <div class="page-header">
          <div>
            <h1>${esc(ctx.t("sshVerifierTitle"))}</h1>
            <p>${esc(ctx.t("sshVerifierSub"))}</p>
          </div>
          <div class="header-actions">
            <button type="button" class="btn btn-primary" data-action="ssh-add-device">+ ${esc(ctx.t("saveDevice"))}</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;margin-bottom:16px;flex-wrap:wrap">
          <span class="pill pill-success">🛡️ ${esc(ctx.t("dpapiProtected"))}</span>
          <span class="pill pill-primary">⚡ ${esc(ctx.t("netmikoEngine"))}</span>
          <span class="pill pill-info">🔒 RFC 1918 Pinned IP Guard</span>
        </div>

        <div class="card" style="margin-bottom:20px">
          <div class="card-header">
            <h2>${esc(ctx.t("verifyTarget"))}</h2>
          </div>
          <div class="card-body">
            <form id="sshVerifyForm" class="form-grid">
              <div class="form-field">
                <label>${esc(ctx.t("targetHost"))}</label>
                <input class="form-control" name="host" id="sshTargetHost" value="192.168.1.1" required placeholder="192.168.1.1 or lab-r1.local">
              </div>
              <div class="form-field">
                <label>${esc(ctx.t("targetPort"))}</label>
                <input class="form-control" name="port" id="sshTargetPort" type="number" value="22" required>
              </div>
              <div class="form-field">
                <label>${esc(ctx.t("devicePlatform"))}</label>
                <select class="form-select" name="platform" id="sshPlatform">
                  <option value="cisco_ios">Cisco IOS</option>
                  <option value="fortios">Fortinet FortiOS</option>
                  <option value="linux">Linux Server</option>
                </select>
              </div>
              <div class="form-field">
                <label>${esc(ctx.t("inspectionCommand"))}</label>
                <input class="form-control mono" name="command" id="sshCommand" value="show ip interface brief" required placeholder="show ip interface brief">
              </div>
              <div class="form-field">
                <label>${esc(ctx.t("expectedOutput"))}</label>
                <input class="form-control" name="expected" id="sshExpected" value="up" required placeholder="up, GigabitEthernet, or regex">
              </div>
              <div class="form-field">
                <label>${esc(ctx.t("matchType"))}</label>
                <select class="form-select" name="matchType" id="sshMatchType">
                  <option value="contains">${esc(ctx.t("matchContains"))}</option>
                  <option value="regex">${esc(ctx.t("matchRegex"))}</option>
                  <option value="status">${esc(ctx.t("matchStatus"))}</option>
                  <option value="not_contains">${esc(ctx.t("matchNotContains"))}</option>
                </select>
              </div>
              <div class="form-field full" style="display:flex;align-items:center;justify-content:space-between;margin-top:8px">
                <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
                  <input type="checkbox" id="sshSimulateToggle" checked>
                  <span>${esc(ctx.t("isSimulated"))}</span>
                </label>
                <button type="button" class="btn btn-primary" data-action="run-ssh-verify">⚡ ${esc(ctx.t("verifyTarget"))}</button>
              </div>
            </form>

            ${lastResult ? `
              <div style="margin-top:20px">
                <div class="card ${lastResult.passed ? "banner-success" : "banner-danger"}" style="padding:14px;margin-bottom:12px">
                  <div style="display:flex;justify-content:space-between;align-items:center">
                    <strong>${lastResult.passed ? "✓ " + esc(ctx.t("verificationPassed")) : "✗ " + esc(ctx.t("verificationFailed"))}</strong>
                    <span class="task-meta">${lastResult.durationMs}ms · Target: ${esc(lastResult.pinnedIp || lastResult.device)}:${lastResult.port}</span>
                  </div>
                </div>
                <div style="font-weight:700;margin-bottom:6px">${esc(ctx.t("actualOutput"))}:</div>
                <pre class="terminal-output">${esc(lastResult.actualOutput)}</pre>
              </div>
            ` : ""}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2>${esc(ctx.t("savedDevices"))}</h2>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Host / IP</th>
                  <th>Port</th>
                  <th>Platform</th>
                  <th>Mode</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="sshDevicesTbody">
                ${(() => {
                  const devs = (state.sshDevices && state.sshDevices.length) ? state.sshDevices : (sshStatus.devices || []);
                  if (!devs.length) return `<tr><td colspan="6" style="text-align:center;padding:20px;color:var(--muted)">No saved SSH devices yet.</td></tr>`;
                  return devs.map(d => `
                    <tr>
                      <td><strong>${esc(d.name || d.hostname)}</strong></td>
                      <td><span class="mono">${esc(d.host || d.ip)}</span></td>
                      <td>${d.port || 22}</td>
                      <td><span class="pill pill-sm pill-primary">${esc(d.deviceType || d.platform || "cisco_ios")}</span></td>
                      <td><span class="pill pill-sm pill-success">DPAPI</span></td>
                      <td>
                        <div style="display:flex;gap:6px">
                          <button type="button" class="btn btn-secondary btn-sm" data-action="ssh-load-profile" data-device-id="${esc(d.id)}">Load</button>
                          <button type="button" class="btn btn-danger btn-sm" data-action="ssh-delete-device" data-device-id="${esc(d.id)}">Delete</button>
                        </div>
                      </td>
                    </tr>
                  `).join("");
                })()}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    // ==================== WORKSPACES & COLLABORATION ====================
    function workspaces() {
      const state = ctx.getState();
      const wsList = state.workspaces || [{ id: "ws-personal", name: "Personal Workspace", role: "owner", isDefault: true }];
      const activeId = state.activeWorkspaceId || "ws-personal";
      const activeWs = wsList.find(w => w.id === activeId) || wsList[0];
      const syncStatus = root.InfraApp.syncRuntimeStatus || { online: true, historyCount: 0 };

      return `
        <div class="page-header">
          <div>
            <h1>${esc(ctx.t("workspacesTitle"))}</h1>
            <p>${esc(ctx.t("workspacesSub"))}</p>
          </div>
          <div class="header-actions">
            <button type="button" class="btn btn-primary" data-action="ws-create">+ ${esc(ctx.t("createWorkspace"))}</button>
          </div>
        </div>

        <div class="card" style="margin-bottom:20px">
          <div class="card-header">
            <h2>${esc(ctx.t("activeWorkspace"))}</h2>
            <span class="pill pill-primary">${esc(activeWs.role || "owner").toUpperCase()}</span>
          </div>
          <div class="card-body">
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px">
              <div>
                <h3 style="font-size:20px;margin-bottom:4px">${esc(activeWs.name)}</h3>
                <p class="task-meta">Slug: <span class="mono">${esc(activeWs.slug || "personal")}</span> · Workspace ID: <span class="mono">${esc(activeWs.id)}</span></p>
              </div>
              <div style="display:flex;align-items:center;gap:10px">
                <label style="font-weight:600">${esc(ctx.t("switchWorkspace"))}:</label>
                <select class="form-select" id="workspaceSelect" style="min-width:180px">
                  ${wsList.map(w => `<option value="${esc(w.id)}" ${w.id === activeId ? "selected" : ""}>${esc(w.name)} (${esc(w.role || "member")})</option>`).join("")}
                </select>
              </div>
            </div>
          </div>
        </div>

        <div class="card" style="margin-bottom:20px">
          <div class="card-header">
            <h2>${esc(ctx.t("members"))}</h2>
            <button type="button" class="btn btn-secondary btn-sm" data-action="ws-invite-member">+ ${esc(ctx.t("inviteMember"))}</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>User / Email</th>
                  <th>Role</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="wsMembersTbody">
                <tr>
                  <td><strong>learner@infrapath.local</strong> (Personal Learner)</td>
                  <td><span class="pill pill-success">Owner</span></td>
                  <td>Initial</td>
                  <td>-</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2>${esc(ctx.t("cloudSyncTitle"))}</h2>
            <button type="button" class="btn btn-primary btn-sm" data-action="sync-trigger-now">⚡ ${esc(ctx.t("syncTrigger"))}</button>
          </div>
          <div class="card-body">
            <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(200px, 1fr));gap:14px;margin-bottom:16px">
              <div class="stat-card">
                <div class="stat-label">${esc(ctx.t("syncStatus"))}</div>
                <div class="stat-value" style="color:var(--success)">Online</div>
                <div class="stat-meta">Local-First Engine Active</div>
              </div>
              <div class="stat-card">
                <div class="stat-label">Cloud Backend</div>
                <div class="stat-value">${syncStatus.cloudConfigured ? "Connected" : "Standalone"}</div>
                <div class="stat-meta">${syncStatus.cloudUrl ? esc(syncStatus.cloudUrl) : "Local Storage Primary"}</div>
              </div>
              <div class="stat-card">
                <div class="stat-label">Sync Events</div>
                <div class="stat-value">${syncStatus.historyCount || 0}</div>
                <div class="stat-meta">Deterministic HLC Order</div>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    return {
      dashboard, roadmap, tasks, taskList, planner, projects, labs, labenv,
      topology, exams, sshVerifier, workspaces,
      toolkit, subnetCalc, cliReference, cliCards, studyDeck,
      notes, noteCards, subjectCards, notion, certs, resources, resourceCards, analytics, settings,
      ipam, cmdb, discovery, noc, firewall, automation, servicedesk,
      formatNoteContentHtml, getActiveCodeBlock,
      taskForm, projectForm, labGuideHtml, labForm, subjectForm, noteForm, resourceForm, certForm, flashcardForm,
      ipamSpaceForm, ipamVlanForm, ipamNetworkForm, ipamAddressForm, ipamDeviceForm, ipamImportCsvForm,
      cmdbAssetForm, cmdbRackForm, nocTargetForm, firewallRuleForm, servicedeskTicketForm
    };
  }

  root.InfraApp.views = { createViews };
})(typeof globalThis !== "undefined" ? globalThis : window);
