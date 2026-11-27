/**
 * InfraPath Pro 2.0 — Network & Cyber Security Simulator
 * Modular View Renderers (13 Views) & Interactive Controller
 */

(function (root) {
  "use strict";

  root.InfraApp = root.InfraApp || {};
  root.InfraApp.Simulator = root.InfraApp.Simulator || {};

  function createViews(ctx) {
    const SimModels = root.InfraApp.Simulator;
    const SimData = root.InfraApp.Simulator;
    const SimEngines = root.InfraApp.Simulator;

    const { esc } = root.InfraApp.i18n || { esc: s => String(s || "") };
    const ICONS = (ctx && ctx.ICONS) || root.InfraApp.ICONS || (typeof window !== "undefined" && window.ICONS) || {};

    // Runtime state for simulator UI controller
    const uiState = {
      activeTab: "dashboard",
      activeMissionId: null,
      activeTerminalDeviceId: null,
      missionTaskResults: {},
      missionHintIndex: 0,
      activeFirewallDeviceId: null,
      firewallTestResult: null,
      activeSocIncidentId: "soc-01-bruteforce",
      socTriageAnswer: {},
      socTriageResult: null,
      activeCtfId: "ctf-01-dir-traversal",
      ctfSubmissionResult: null,
      terminalHistory: {}, // deviceId -> Array of { input, output }
      terminalInputBuffer: {}, // deviceId -> string
      freeLabTopology: null,
      freeLabSelectedDeviceId: null,
      freeLabConnectSource: null,
      freeLabPacketTrace: null,
      freeLabSnapshot: null,
      freeLabTrafficSrc: null,
      freeLabTrafficDstIp: "",
      learnLabTopology: null,
      learnSelectedDeviceId: null,
      ctfTerminalHistory: {},
      missionFilters: { level: "", domain: "", status: "" },
      achievementFilter: "all",
      terminalLayout: "single", // "single" | "dual"
      splitSecondaryDevId: null,
      broadcastMode: false,
      socTab: "incidents", // "incidents" | "mitre" | "siem"
      mitreSelectedTechniqueId: null,
      siemCorrelationAlerts: null,
      activeLearnLessonId: null,
      learnLabLoadedFor: null,
      learnVerificationResult: null,
      learnQuizResult: null,
      learnQuizAnswers: {}
    };

    function getState() {
      return ctx.getState();
    }

    function getSimState() {
      const state = getState();
      if (!state.simulator) {
        state.simulator = root.InfraApp.store.initialSimulatorState();
      }
      const sim = state.simulator;
      sim.profile = sim.profile || {};
      sim.missionProgress = sim.missionProgress || {};
      sim.customTopologies = sim.customTopologies || sim.freeLabs || [];
      sim.unlockedAchievements = sim.unlockedAchievements || sim.profile.achievements || [];
      sim.trainingHistory = sim.trainingHistory || [];
      return sim;
    }

    function getProfile() {
      const sim = getSimState();
      return new SimModels.PlayerProfile(sim.profile);
    }

    function lang() {
      return ctx.lang ? ctx.lang() : "en";
    }

    function t(key, vars) {
      return ctx.t(key, vars);
    }

    function safeAvatar(val) {
      if (!val || typeof val !== "string") return "👨‍💻";
      const resolved = SimModels.resolveAvatar ? SimModels.resolveAvatar(val) : val;
      if (!resolved || typeof resolved !== "string") return "👨‍💻";
      const clean = resolved.trim();
      if (clean.length > 4 || clean.includes("-") || clean.includes("avatar")) return "👨‍💻";
      return clean;
    }

    // Helper to get localized mission title/desc
    function loc(item, keyEn, keyAr) {
      const isAr = lang() === "ar";
      return isAr && item[keyAr] ? item[keyAr] : item[keyEn] || "";
    }

    // Common Navigation Sub-bar for Simulator Views
    function renderSubNav(activeRoute) {
      const navLinks = [
        { route: "simulator", labelKey: "simulatorDashboard", icon: ICONS.dashboard || "⊞" },
        { route: "simulator-profile", labelKey: "simulatorProfile", icon: ICONS.certs || "👤" },
        { route: "simulator-career", labelKey: "simulatorCareer", icon: ICONS.roadmap || "🎖️" },
        { route: "simulator-missions", labelKey: "simulatorMissions", icon: ICONS.tasks || "🎯" },
        { route: "simulator-freelab", labelKey: "simulatorFreelab", icon: ICONS.toolkit || "⚡" },
        { route: "simulator-network-lab", labelKey: "simulatorNetworkLab", icon: ICONS.topology || "🖧" },
        { route: "simulator-firewall-lab", labelKey: "simulatorFirewallLab", icon: ICONS.shield || "🛡️" },
        { route: "simulator-server-lab", labelKey: "simulatorServerLab", icon: ICONS.labenv || "🖥️" },
        { route: "simulator-soc", labelKey: "simulatorSoc", icon: ICONS.activity || "🚨" },
        { route: "simulator-cyber-lab", labelKey: "simulatorCyberLab", icon: ICONS.shield || "🔒" },
        { route: "simulator-ctf", labelKey: "simulatorCtf", icon: ICONS.flame || "🚩" },
        { route: "simulator-achievements", labelKey: "simulatorAchievements", icon: ICONS.certs || "🏆" },
        { route: "simulator-history", labelKey: "simulatorHistory", icon: ICONS.clock || "📜" }
      ];

      return `
        <div class="sim-subnav-wrap" role="navigation" aria-label="Simulator Navigation">
          <div class="sim-subnav-bar">
            ${navLinks.map(n => {
              const isActive = activeRoute === n.route || (activeRoute === "simulator" && n.route === "simulator");
              return `
                <a href="#${n.route}" class="sim-subnav-link ${isActive ? "active" : ""}" data-route="${n.route}">
                  <span class="sim-nav-icon" aria-hidden="true" style="display:inline-flex;width:15px;height:15px">${n.icon}</span>
                  <span class="sim-nav-text">${esc(t(n.labelKey))}</span>
                </a>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }

    // =========================================================================
    // 1. SIMULATOR DASHBOARD VIEW
    // =========================================================================
    function dashboard() {
      const sim = getSimState();
      const profile = getProfile();
      const currLevel = profile.getCurrentLevel();
      const nextLevel = profile.getNextLevel();
      const levelProgress = profile.getLevelProgress();
      const missions = SimData.MISSIONS || [];
      const completedCount = Object.keys(sim.missionProgress || {}).filter(k => sim.missionProgress[k] && sim.missionProgress[k].completed).length || (sim.profile.completedMissions || []).length;
      const achievementsCount = (sim.unlockedAchievements || []).length;
      const totalAchievements = (SimData.ACHIEVEMENTS || []).length;
      const labsCount = (sim.customTopologies || []).length;

      // Find next available mission to continue
      let nextMission = missions.find(m => !((sim.missionProgress[m.id] && sim.missionProgress[m.id].completed) || (sim.profile.completedMissions || []).includes(m.id)));
      if (!nextMission) nextMission = missions[0];

      return `
        <div class="sim-view-container">
          ${renderSubNav("simulator")}

          <!-- Top Hero & Profile Card -->
          <div class="sim-hero-card">
            <div class="sim-hero-profile">
              <div class="sim-avatar-badge" aria-label="Learner Avatar">${esc(safeAvatar(profile.avatar))}</div>
              <div class="sim-hero-info">
                <div class="sim-hero-badge-row">
                  <span class="sim-pill sim-pill-primary">${esc(loc(currLevel, "titleEn", "titleAr"))}</span>
                  <span class="sim-pill sim-pill-warning">⚡ ${profile.coins} ${esc(t("simCoins"))}</span>
                  <span class="sim-pill sim-pill-emerald">🔥 ${profile.streakDays || 1} ${esc(t("simStreak"))}</span>
                </div>
                <h1 class="sim-hero-title">${esc(loc(currLevel, "titleEn", "titleAr") || profile.rankTitle)}</h1>
                <div class="sim-progress-block">
                  <div class="sim-progress-header">
                    <span>${esc(t("simLevel"))} ${currLevel.level} — ${profile.totalXp} / ${nextLevel ? nextLevel.minXp : "MAX"} ${esc(t("simXp"))}</span>
                    <span>${levelProgress}%</span>
                  </div>
                  <div class="sim-progress-track">
                    <div class="sim-progress-fill" style="width: ${levelProgress}%"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- KPI Metrics Grid -->
          <div class="sim-kpi-grid">
            <div class="sim-kpi-card">
              <div class="sim-kpi-icon">🎯</div>
              <div class="sim-kpi-content">
                <div class="sim-kpi-val">${completedCount} <small>/ ${missions.length}</small></div>
                <div class="sim-kpi-label">${esc(t("simMissionsCompleted"))}</div>
              </div>
            </div>
            <div class="sim-kpi-card">
              <div class="sim-kpi-icon">⚡</div>
              <div class="sim-kpi-content">
                <div class="sim-kpi-val">${labsCount}</div>
                <div class="sim-kpi-label">${esc(t("simLabsCreated"))}</div>
              </div>
            </div>
            <div class="sim-kpi-card">
              <div class="sim-kpi-icon">💻</div>
              <div class="sim-kpi-content">
                <div class="sim-kpi-val">${profile.commandsRun || 0}</div>
                <div class="sim-kpi-label">${esc(t("simCommandsRun"))}</div>
              </div>
            </div>
            <div class="sim-kpi-card">
              <div class="sim-kpi-icon">🏆</div>
              <div class="sim-kpi-content">
                <div class="sim-kpi-val">${achievementsCount} <small>/ ${totalAchievements}</small></div>
                <div class="sim-kpi-label">${esc(t("simBadgesUnlocked"))}</div>
              </div>
            </div>
          </div>

          <!-- Quick Action Launchpads -->
          <h2 class="sim-section-title">${esc(t("simQuickActions"))}</h2>
          <div class="sim-launchpad-grid">
            <!-- Next Mission Card -->
            <div class="sim-action-card">
              <div class="sim-card-header">
                <span class="sim-card-tag">${esc(t("simulatorMissions"))}</span>
                <span class="sim-reward-pill">+${nextMission ? nextMission.xpReward : 150} XP</span>
              </div>
              <h3 class="sim-card-title">${esc(nextMission ? loc(nextMission, "titleEn", "titleAr") : "Guided Lab Mission")}</h3>
              <p class="sim-card-desc">${esc(nextMission ? loc(nextMission, "descEn", "descAr") : "Master enterprise infrastructure hands-on.")}</p>
              <div class="sim-card-footer">
                <a href="#simulator-missions" class="btn btn-primary sim-btn" data-sim-action="start-mission" data-mission-id="${nextMission ? nextMission.id : ""}">
                  ${esc(t("simContinueMission"))} →
                </a>
              </div>
            </div>

            <!-- Free Lab Sandbox -->
            <div class="sim-action-card">
              <div class="sim-card-header">
                <span class="sim-card-tag">${esc(t("simulatorFreelab"))}</span>
                <span class="sim-pill sim-pill-cyan">${esc(t("simBadgeSandbox"))}</span>
              </div>
              <h3 class="sim-card-title">${esc(t("simLaunchFreeLab"))}</h3>
              <p class="sim-card-desc">${esc(lang() === "ar" ? "ابنِ شبكتك بحرية كاملة، وقم بتوصيل الراوترات والسويتشات والجدران النارية وفحص المسارات." : "Design custom multi-tier networks, configure virtual interfaces, and test live packet flows.")}</p>
              <div class="sim-card-footer">
                <a href="#simulator-freelab" class="btn btn-secondary sim-btn">${esc(t("simLaunchFreeLab"))} ⚡</a>
              </div>
            </div>

            <!-- SOC Operations -->
            <div class="sim-action-card">
              <div class="sim-card-header">
                <span class="sim-card-tag">${esc(t("simulatorSoc"))}</span>
                <span class="sim-pill sim-pill-danger">${esc(t("simBadgeCritical"))}</span>
              </div>
              <h3 class="sim-card-title">${esc(t("simInvestigateAlert"))}</h3>
              <p class="sim-card-desc">${esc(lang() === "ar" ? "تحقيق مباشر في تنبيه هجوم تخمين كلمات مرور عبر SSH مع تحليل السجلات وعزل المهاجم." : "Triage live SIEM incidents, identify brute force attacks, and enforce firewall perimeter blocks.")}</p>
              <div class="sim-card-footer">
                <a href="#simulator-soc" class="btn btn-danger sim-btn">${esc(t("simInvestigateAlert"))} 🚨</a>
              </div>
            </div>

            <!-- Ethical Hacking CTF -->
            <div class="sim-action-card">
              <div class="sim-card-header">
                <span class="sim-card-tag">${esc(t("simulatorCtf"))}</span>
                <span class="sim-pill sim-pill-warning">${esc(t("simBadgeCtf"))}</span>
              </div>
              <h3 class="sim-card-title">${esc(t("simCaptureFlag"))}</h3>
              <p class="sim-card-desc">${esc(lang() === "ar" ? "تحديات أمنية واقعية لاكتشاف ثغرات الويب والتحكم بالوصول واستخراج رايات الأمان." : "Exploit misconfigurations in isolated target environments and extract security validation flags.")}</p>
              <div class="sim-card-footer">
                <a href="#simulator-ctf" class="btn btn-secondary sim-btn">${esc(t("simCaptureFlag"))} 🚩</a>
              </div>
            </div>
          </div>

          <!-- Career Ladder Preview -->
          <div class="sim-career-preview-section">
            <div class="sim-section-header">
              <h2>${esc(t("simulatorCareer"))}</h2>
              <a href="#simulator-career" class="sim-link-btn">${esc(t("open"))} →</a>
            </div>
            <div class="sim-ladder-mini">
              ${(SimModels.CAREER_LEVELS || []).map(lvl => {
                const isPassed = profile.totalXp >= lvl.minXp;
                const isCurrent = currLevel.level === lvl.level;
                return `
                  <div class="sim-ladder-mini-step ${isPassed ? "completed" : ""} ${isCurrent ? "current" : ""}">
                    <div class="sim-ladder-step-marker">${isPassed ? "✓" : lvl.level}</div>
                    <div class="sim-ladder-step-info">
                      <strong>${esc(loc(lvl, "titleEn", "titleAr"))}</strong>
                      <small>${lvl.minXp} XP</small>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          </div>

          <!-- Recent Training History -->
          <div class="sim-history-preview-section">
            <h2 class="sim-section-title">${esc(t("simRecentActivity"))}</h2>
            ${renderRecentActivityList(sim)}
          </div>
        </div>
      `;
    }

    function renderRecentActivityList(sim) {
      const history = sim.trainingHistory || [];
      if (!history.length) {
        return `
          <div class="sim-empty-state">
            <span class="sim-empty-icon">📜</span>
            <p>${esc(t("simNoHistory"))}</p>
          </div>
        `;
      }

      const recent = history.slice(-5).reverse();
      return `
        <div class="sim-history-list">
          ${recent.map(h => `
            <div class="sim-history-item">
              <span class="sim-history-badge">${esc(h.type || "MISSION")}</span>
              <div class="sim-history-info">
                <strong>${esc(h.title || "Activity")}</strong>
                <small>${esc(h.date || "")} — +${h.xp || 0} XP, +${h.coins || 0} Coins</small>
              </div>
            </div>
          `).join("")}
        </div>
      `;
    }

    // =========================================================================
    // 2. MY PROFILE VIEW
    // =========================================================================
    function profileView() {
      const sim = getSimState();
      const profile = getProfile();
      const currLevel = profile.getCurrentLevel();
      const nextLevel = profile.getNextLevel();
      const levelProgress = profile.getLevelProgress();
      const avatars = ["👨‍💻", "👩‍💻", "🛡️", "🕵️‍♂️", "⚡", "🧙‍♂️"];

      return `
        <div class="sim-view-container">
          ${renderSubNav("simulator-profile")}

          <div class="sim-profile-card">
            <div class="sim-profile-header">
              <div class="sim-profile-avatar-large" aria-label="Learner Avatar">${esc(safeAvatar(profile.avatar))}</div>
              <div class="sim-profile-meta">
                <h2>${esc(profile.username || "Engineer")}</h2>
                <div class="sim-badge-row">
                  <span class="sim-pill sim-pill-primary">${esc(loc(currLevel, "titleEn", "titleAr"))}</span>
                  <span class="sim-pill sim-pill-warning">⚡ ${profile.coins} ${esc(t("simCoins"))}</span>
                </div>
              </div>
            </div>

            <!-- Avatar Selector -->
            <div class="sim-avatar-picker-section">
              <label class="sim-label">${esc(t("simSelectAvatar"))}</label>
              <div class="sim-avatar-options">
                ${avatars.map(av => {
                  const currentAv = safeAvatar(profile.avatar);
                  return `
                  <button type="button" class="sim-avatar-opt ${currentAv === av ? "selected" : ""}" data-sim-action="select-avatar" data-avatar="${av}" title="${av}" aria-label="Avatar ${av}">
                    ${av}
                  </button>
                `;}).join("")}
              </div>
            </div>

            <!-- Rank Progress -->
            <div class="sim-progress-block">
              <div class="sim-progress-header">
                <strong>${esc(t("simProgressToNext"))}: ${nextLevel ? loc(nextLevel, "titleEn", "titleAr") : "Maximum Rank Reached"}</strong>
                <span>${profile.totalXp} / ${nextLevel ? nextLevel.minXp : profile.totalXp} XP (${levelProgress}%)</span>
              </div>
              <div class="sim-progress-track">
                <div class="sim-progress-fill" style="width: ${levelProgress}%"></div>
              </div>
            </div>

            <!-- Detailed Stats Table -->
            <h3 class="sim-section-subtitle">${esc(t("analytics"))}</h3>
            <div class="sim-stats-table">
              <div class="sim-stat-row">
                <span>${esc(t("simMissionsCompleted"))}</span>
                <strong>${Object.keys(sim.missionProgress || {}).filter(k => sim.missionProgress[k].completed).length}</strong>
              </div>
              <div class="sim-stat-row">
                <span>${esc(t("simCommandsRun"))}</span>
                <strong>${profile.commandsRun || 0}</strong>
              </div>
              <div class="sim-stat-row">
                <span>${esc(t("simBadgesUnlocked"))}</span>
                <strong>${(sim.unlockedAchievements || []).length}</strong>
              </div>
              <div class="sim-stat-row">
                <span>${esc(t("simStreak"))}</span>
                <strong>${profile.streakDays || 1} Days</strong>
              </div>
            </div>

            <!-- Danger Zone -->
            <div class="sim-danger-zone">
              <h4>${esc(lang() === "ar" ? "منطقة إعادة الضبط" : "Danger Zone")}</h4>
              <p>${esc(lang() === "ar" ? "إعادة تعيين كافة البيانات ونقاط الخبرة والعملات والمهام المكتملة في المحاكي." : "Reset all simulator stats, XP, unlocked missions, and custom labs to initial factory state.")}</p>
              <button type="button" class="btn btn-danger" data-sim-action="reset-simulator-profile">
                ${esc(t("reset"))}
              </button>
            </div>
          </div>
        </div>
      `;
    }

    // =========================================================================
    // 3. CAREER PATH VIEW
    // =========================================================================
    function career() {
      const profile = getProfile();
      const currLevel = profile.getCurrentLevel();
      const levels = SimModels.CAREER_LEVELS || [];

      return `
        <div class="sim-view-container">
          ${renderSubNav("simulator-career")}

          <div class="sim-page-header">
            <h1>${esc(t("simulatorCareer"))}</h1>
            <p>${esc(lang() === "ar" ? "خريطة ارتقاء مهني واقعية من مبتدئ دعم فني حتى كبير معماريي الأمن السيبراني." : "A realistic engineering career progression path spanning Enterprise Networking, Security Operations, and Cyber Architecture.")}</p>
          </div>

          <div class="sim-career-timeline">
            ${levels.map(lvl => {
              const isUnlocked = profile.totalXp >= lvl.minXp;
              const isCurrent = currLevel.level === lvl.level;
              return `
                <div class="sim-career-card ${isUnlocked ? "unlocked" : "locked"} ${isCurrent ? "current" : ""}">
                  <div class="sim-career-level-badge">
                    <span>${lvl.level}</span>
                  </div>
                  <div class="sim-career-body">
                    <div class="sim-career-header">
                      <h3>${esc(loc(lvl, "titleEn", "titleAr"))}</h3>
                      <span class="sim-pill ${isUnlocked ? "sim-pill-emerald" : "sim-pill-muted"}">${lvl.minXp} XP Required</span>
                    </div>
                    <div class="sim-career-perks">
                      <strong>${esc(lang() === "ar" ? "المميزات والأدوات المتاحة:" : "Unlocked Capabilities & Missions:")}</strong>
                      <ul>
                        ${(lvl.unlockedMissions || []).map(mId => `<li>🎯 ${esc(mId)}</li>`).join("")}
                        ${(lvl.perks || []).map(p => `<li>⭐ ${esc(p)}</li>`).join("")}
                      </ul>
                    </div>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }

    // =========================================================================
    // 4. GUIDED MISSIONS VIEW
    // =========================================================================
    function missions() {
      const sim = getSimState();
      const profile = getProfile();
      const allMissions = SimData.MISSIONS || [];

      // If active mission is open, render mission workspace!
      if (uiState.activeMissionId) {
        const activeMission = allMissions.find(m => m.id === uiState.activeMissionId);
        if (activeMission) {
          return renderActiveMissionWorkspace(activeMission, sim, profile);
        }
      }

      // Catalog mode
      const { level, domain, status } = uiState.missionFilters;
      const filtered = allMissions.filter(m => {
        if (level && String(m.level) !== String(level)) return false;
        if (domain && m.domain !== domain) return false;
        const isDone = Boolean((sim.missionProgress[m.id] && sim.missionProgress[m.id].completed) || (sim.profile.completedMissions || []).includes(m.id));
        if (status === "completed" && !isDone) return false;
        if (status === "available" && isDone) return false;
        return true;
      });

      return `
        <div class="sim-view-container">
          ${renderSubNav("simulator-missions")}

          <div class="sim-page-header">
            <h1>${esc(t("simulatorMissions"))}</h1>
            <p>${esc(lang() === "ar" ? "20 مهمة تدريبية تفاعلية تحاكي بيئات حقيقية في الشركات." : "20 hands-on enterprise lab missions with live validation, hints, and XP rewards.")}</p>
          </div>

          <!-- Filter Toolbar -->
          <div class="sim-filter-bar">
            <select class="form-control" data-sim-filter="level">
              <option value="">${esc(t("simAllLevels"))}</option>
              <option value="1" ${level === "1" ? "selected" : ""}>Level 1: IT Support</option>
              <option value="2" ${level === "2" ? "selected" : ""}>Level 2: Network Engineer</option>
              <option value="3" ${level === "3" ? "selected" : ""}>Level 3: Security Analyst</option>
            </select>

            <select class="form-control" data-sim-filter="domain">
              <option value="">${esc(t("simAllDomains"))}</option>
              <option value="Routing" ${domain === "Routing" ? "selected" : ""}>Routing</option>
              <option value="Switching" ${domain === "Switching" ? "selected" : ""}>Switching</option>
              <option value="Firewall" ${domain === "Firewall" ? "selected" : ""}>Firewall</option>
              <option value="Systems" ${domain === "Systems" ? "selected" : ""}>Systems</option>
              <option value="Security" ${domain === "Security" ? "selected" : ""}>Security</option>
            </select>

            <select class="form-control" data-sim-filter="status">
              <option value="">${esc(t("simFilterStatus"))}: All</option>
              <option value="available" ${status === "available" ? "selected" : ""}>${esc(t("simStatusAvailable"))}</option>
              <option value="completed" ${status === "completed" ? "selected" : ""}>${esc(t("simStatusCompleted"))}</option>
            </select>
          </div>

          <!-- Missions Grid -->
          <div class="sim-missions-grid">
            ${filtered.map(m => {
              const progress = sim.missionProgress[m.id];
              const isCompleted = progress && progress.completed;
              const domainText = m.domain || (m.category ? m.category.toUpperCase() : "NETWORKING");
              const descText = loc(m, "briefingEn", "briefingAr") || loc(m, "descEn", "descAr") || m.briefing || m.description || "";
              return `
                <div class="sim-mission-card ${isCompleted ? "completed" : ""}">
                  <div class="sim-mission-card-top">
                    <span class="sim-domain-pill">${esc(domainText)}</span>
                    <span class="sim-reward-pill">+${m.xpReward} XP / +${m.coinReward} ⚡</span>
                  </div>
                  <h3 class="sim-mission-title">${esc(loc(m, "titleEn", "titleAr"))}</h3>
                  <p class="sim-mission-desc">${esc(descText)}</p>
                  <div class="sim-mission-card-footer">
                    <span class="sim-diff-badge ${m.difficulty.toLowerCase()}">${esc(m.difficulty)}</span>
                    <button type="button" class="btn ${isCompleted ? "btn-secondary" : "btn-primary"} sim-btn" data-sim-action="open-mission" data-mission-id="${m.id}">
                      ${isCompleted ? "Review Lab ✓" : esc(t("simStartMission")) + " →"}
                    </button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }

    function renderActiveMissionWorkspace(mission, sim, profile) {
      // Ensure we have an instantiated SimulationState for this mission
      let simState = sim.activeMissionSession && sim.activeMissionSession.missionId === mission.id
        ? SimModels.SimulationState.fromJSON(sim.activeMissionSession.simState)
        : null;

      if (!simState) {
        simState = SimModels.SimulationState.fromJSON(mission.initialTopology);
        sim.activeMissionSession = {
          missionId: mission.id,
          simState: simState.toJSON()
        };
        ctx.save();
      }

      // Default active terminal device
      if (!uiState.activeTerminalDeviceId || !simState.getDevice(uiState.activeTerminalDeviceId)) {
        uiState.activeTerminalDeviceId = simState.devices[0] ? simState.devices[0].id : null;
      }

      const activeDev = simState.getDevice(uiState.activeTerminalDeviceId);
      const isCompleted = sim.missionProgress[mission.id] && sim.missionProgress[mission.id].completed;
      const tasks = mission.tasks || [];
      const taskResults = uiState.missionTaskResults[mission.id] || {};
      const allPassed = tasks.length > 0 && tasks.every(t => taskResults[t.id]);

      return `
        <div class="sim-view-container sim-workspace-layout">
          <!-- Mission Navigation Bar -->
          <div class="sim-workspace-topbar">
            <button type="button" class="btn btn-secondary sim-btn" data-sim-action="close-active-mission">
              ← ${esc(t("simulatorMissions"))}
            </button>
            <div class="sim-workspace-title-box">
              <h2>${esc(loc(mission, "titleEn", "titleAr"))}</h2>
              <span class="sim-diff-badge ${mission.difficulty.toLowerCase()}">${esc(mission.difficulty)}</span>
              <span class="sim-domain-pill">${esc(mission.domain || (mission.category ? mission.category.toUpperCase() : "NETWORKING"))}</span>
            </div>
            <div class="sim-workspace-rewards">
              <span class="sim-reward-pill">+${mission.xpReward} XP</span>
              <span class="sim-reward-pill">+${mission.coinReward} ⚡</span>
            </div>
          </div>

          <!-- Split Workspace: Sidebar (Briefing + Checklist) and Main (Topology + Terminal) -->
          <div class="sim-workspace-split">
            <!-- Left Pane: Briefing & Verification Tasks -->
            <div class="sim-workspace-sidebar">
              <div class="sim-pane-card">
                <h3>${esc(t("simMissionBriefing"))}</h3>
                <p class="sim-briefing-text">${esc(loc(mission, "briefingEn", "briefingAr") || loc(mission, "scenarioEn", "scenarioAr") || loc(mission, "descEn", "descAr") || mission.briefing || mission.description || "")}</p>
              </div>

              <div class="sim-pane-card">
                <h3>${esc(t("simMissionObjectives"))}</h3>
                <div class="sim-task-checklist">
                  ${tasks.map((task, idx) => {
                    const passed = Boolean(taskResults[task.id]);
                    const taskLabel = loc(task, "textEn", "textAr") || loc(task, "descEn", "descAr") || task.text || task.description || task.title || `Task ${idx + 1}`;
                    return `
                      <div class="sim-task-row ${passed ? "passed" : "pending"}">
                        <span class="sim-task-status-icon">${passed ? "✓" : (idx + 1)}</span>
                        <div class="sim-task-desc">${esc(taskLabel)}</div>
                      </div>
                    `;
                  }).join("")}
                </div>

                <div class="sim-task-actions">
                  <button type="button" class="btn btn-primary sim-btn w-100" data-sim-action="validate-mission" data-mission-id="${mission.id}">
                    ${esc(t("simValidate"))} 🔍
                  </button>
                  <button type="button" class="btn btn-secondary sim-btn" data-sim-action="get-mission-hint" data-mission-id="${mission.id}">
                    💡 ${esc(t("simHint"))}
                  </button>
                  <button type="button" class="btn btn-secondary sim-btn" data-sim-action="reset-mission-topology" data-mission-id="${mission.id}">
                    ↺ ${esc(t("reset"))}
                  </button>
                </div>

                ${(function () {
                  if (uiState.missionHintIndex <= 0) return "";
                  const hintsList = (lang() === "ar" ? mission.hintsAr : mission.hintsEn) || mission.hintsEn || mission.hintsAr || mission.hints || [];
                  if (!hintsList || !hintsList.length) return "";
                  const hIdx = Math.min(uiState.missionHintIndex - 1, hintsList.length - 1);
                  const hItem = hintsList[hIdx];
                  const hText = typeof hItem === "object" ? loc(hItem, "hintEn", "hintAr") : String(hItem || "");
                  return `
                    <div class="sim-hint-box">
                      <strong>💡 ${esc(t("simHint"))}:</strong>
                      <p>${esc(hText)}</p>
                    </div>
                  `;
                })()}

                ${allPassed && !isCompleted ? `
                  <div class="sim-claim-reward-banner">
                    <h4>🎉 ${esc(t("simAllPassed"))}</h4>
                    <button type="button" class="btn btn-emerald sim-btn w-100" data-sim-action="claim-mission-reward" data-mission-id="${mission.id}">
                      ${esc(t("simClaimReward"))} 🏆
                    </button>
                  </div>
                ` : ""}

                ${isCompleted ? `
                  <div class="sim-explanation-box">
                    <h4>🎓 Technical Takeaway</h4>
                    <p>${esc(loc(mission, "explanationEn", "explanationAr"))}</p>
                  </div>
                ` : ""}
              </div>
            </div>

            <!-- Right Pane: Interactive Topology Canvas & Virtual Terminal -->
            <div class="sim-workspace-main">
              <!-- Network Canvas Card -->
              <div class="sim-pane-card sim-canvas-card">
                <div class="sim-canvas-header">
                  <span class="sim-canvas-title">🖧 ${esc(t("simTopology"))}</span>
                  <small>${simState.deviceList.length} Devices, ${simState.links.length} Active Links</small>
                </div>
                ${renderTopologySvg(simState, uiState.activeTerminalDeviceId)}
                ${renderWiresharkDrawer(simState, uiState)}
              </div>

              <!-- Virtual Terminal Console -->
              <div class="sim-pane-card sim-terminal-card">
                <div class="sim-terminal-header">
                  <div class="sim-terminal-dev-select">
                    <label>🖥️ Device:</label>
                    <select class="form-control" data-sim-action="switch-terminal-device">
                      ${simState.deviceList.map(d => `
                        <option value="${d.id}" ${activeDev && activeDev.id === d.id ? "selected" : ""}>
                          ${esc(d.hostname)} (${esc(d.type)})
                        </option>
                      `).join("")}
                    </select>
                  </div>
                  <button type="button" class="btn btn-secondary sim-btn btn-sm" data-sim-action="clear-terminal" data-device-id="${activeDev ? activeDev.id : ""}">
                    ${esc(t("simClearTerminal"))}
                  </button>
                </div>

                ${renderTerminalConsole(activeDev, uiState, simState.deviceList)}
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // =========================================================================
    // 5. FREE LAB SANDBOX VIEW
    // =========================================================================
    function freelab() {
      const sim = getSimState();

      if (!uiState.freeLabTopology) {
        // Load default free lab or saved custom lab
        if (sim.customTopologies && sim.customTopologies.length > 0) {
          uiState.freeLabTopology = SimModels.SimulationState.fromJSON(sim.customTopologies[0].state);
        } else {
          // Initialize fresh blank lab
          const blankLab = new SimModels.SimulationState();
          const r1 = new SimModels.VirtualDevice({ id: "dev-r1", hostname: "Core-R1", type: "router" });
          r1.addInterface(new SimModels.VirtualInterface({ name: "Gi0/0", ip: "192.168.1.1", mask: "255.255.255.0" }));
          const s1 = new SimModels.VirtualDevice({ id: "dev-s1", hostname: "Access-SW1", type: "switch_l2" });
          const pc1 = new SimModels.VirtualDevice({ id: "dev-pc1", hostname: "Workstation-01", type: "workstation_win" });
          pc1.addInterface(new SimModels.VirtualInterface({ name: "eth0", ip: "192.168.1.10", mask: "255.255.255.0", gateway: "192.168.1.1" }));

          blankLab.addDevice(r1);
          blankLab.addDevice(s1);
          blankLab.addDevice(pc1);
          blankLab.addLink(new SimModels.VirtualLink({ source: "dev-r1", target: "dev-s1" }));
          blankLab.addLink(new SimModels.VirtualLink({ source: "dev-pc1", target: "dev-s1" }));
          uiState.freeLabTopology = blankLab;
        }
      }

      const lab = uiState.freeLabTopology;
      const activeDevId = uiState.freeLabSelectedDeviceId || (lab.devices[0] ? lab.devices[0].id : null);
      const activeDev = lab.getDevice(activeDevId);

      return `
        <div class="sim-view-container">
          ${renderSubNav("simulator-freelab")}

          <div class="sim-page-header">
            <h1>${esc(t("simulatorFreelab"))}</h1>
            <p>${esc(lang() === "ar" ? "مختبر حر بالكامل لبناء شبكات مخصصة وفحص تدفق الحزم وعزل المشاكل." : "Build custom enterprise network designs with zero constraints, simulate live ping/trace packet paths, and test configurations.")}</p>
          </div>

          <!-- Sandbox Toolbar -->
          <div class="sim-freelab-toolbar">
            <button type="button" class="btn btn-primary sim-btn" data-sim-action="freelab-add-device">
              + ${esc(t("simAddDevice"))}
            </button>
            <button type="button" class="btn btn-secondary sim-btn" data-sim-action="freelab-connect-cable">
              🔗 ${esc(t("simConnectDevices"))}
            </button>
            <button type="button" class="btn btn-secondary sim-btn" data-sim-action="freelab-save-topology">
              💾 ${esc(t("simSaveTopology"))}
            </button>
            <button type="button" class="btn btn-secondary sim-btn" data-sim-action="freelab-snapshot">
              📸 ${esc(t("simSnapshot"))}
            </button>
            <button type="button" class="btn btn-secondary sim-btn" data-sim-action="freelab-rollback" ${uiState.freeLabSnapshot ? "" : "disabled"}>
              ↩️ ${esc(t("simRollback"))}
            </button>
            <button type="button" class="btn btn-secondary sim-btn" data-sim-action="freelab-export-json" title="Export Topology as JSON">
              ⬇️ ${esc(lang() === "ar" ? "تصدير JSON" : "Export JSON")}
            </button>
            <button type="button" class="btn btn-secondary sim-btn" data-sim-action="freelab-import-json" title="Import Topology from JSON">
              ⬆️ ${esc(lang() === "ar" ? "استيراد JSON" : "Import JSON")}
            </button>
            <button type="button" class="btn btn-secondary sim-btn" data-sim-action="toggle-zen-mode" title="Zen Lab Mode">
              ⛶ ${esc(t("zenLabMode"))}
            </button>
            <button type="button" class="btn btn-danger sim-btn" data-sim-action="freelab-clear-lab">
              🗑️ ${esc(t("simClearLab"))}
            </button>
          </div>

          <!-- Canvas & Interactive Terminal Grid -->
          <div class="sim-freelab-grid">
            <div class="sim-pane-card sim-canvas-card">
              <div class="sim-canvas-header">
                <strong>🖧 Topology Canvas</strong>
                <small>Click device to select for terminal inspection</small>
              </div>
              ${renderTopologySvg(lab, activeDevId)}
              ${renderWiresharkDrawer(lab, uiState)}
            </div>

            <div class="sim-pane-card sim-terminal-card">
              <div class="sim-terminal-header">
                <div class="sim-terminal-dev-select">
                  <label>Selected Device:</label>
                  <select class="form-control" data-sim-action="freelab-switch-device">
                    ${lab.deviceList.map(d => `
                      <option value="${d.id}" ${activeDev && activeDev.id === d.id ? "selected" : ""}>
                        ${esc(d.hostname)} (${esc(d.type)})
                      </option>
                    `).join("")}
                  </select>
                </div>
              </div>
              ${renderTerminalConsole(activeDev, uiState, lab.deviceList)}
            </div>
          </div>

          <!-- Traffic Generator & Packet Flow Inspector -->
          <div class="sim-traffic-tester-card">
            <h3>⚡ ${esc(t("simSendTraffic"))}</h3>
            <div class="sim-traffic-form">
              <div class="form-group">
                <label>${esc(t("simSource"))}</label>
                <select class="form-control" id="simTrafficSrc">
                  ${lab.deviceList.map(d => `
                    <option value="${d.id}" ${uiState.freeLabTrafficSrc === d.id ? "selected" : ""}>${esc(d.hostname)}</option>
                  `).join("")}
                </select>
              </div>
              <div class="form-group">
                <label>${esc(t("simDestination"))}</label>
                <input type="text" class="form-control" id="simTrafficDstIp" placeholder="e.g. 192.168.1.1" value="${esc(uiState.freeLabTrafficDstIp || "")}">
              </div>
              <div class="form-group">
                <label>${esc(t("simProtocol"))}</label>
                <select class="form-control" id="simTrafficProto">
                  <option value="ICMP">ICMP (Ping)</option>
                  <option value="TCP">TCP (HTTP 80)</option>
                  <option value="SSH">SSH (22)</option>
                  <option value="DNS">DNS (53)</option>
                </select>
              </div>
              <button type="button" class="btn btn-primary sim-btn" data-sim-action="freelab-send-packet">
                ${esc(t("simSend"))} →
              </button>
            </div>

            ${uiState.freeLabPacketTrace ? `
              <div class="sim-packet-trace-result ${uiState.freeLabPacketTrace.success ? "success" : "failure"}">
                <h4>${esc(t("simTraceResult"))}: ${uiState.freeLabPacketTrace.success ? "DELIVERED ✓" : "UNREACHABLE ✗"}</h4>
                <div class="sim-trace-hops">
                  ${uiState.freeLabPacketTrace.hops.map((hop, i) => `
                    <div class="sim-trace-hop-item">
                      <span>Hop ${i + 1}: ${esc(hop.node)} (${esc(hop.ip)})</span>
                      <small>${hop.latency}ms — Status: ${esc(hop.status)}</small>
                    </div>
                  `).join("")}
                </div>
              </div>
            ` : ""}

            <!-- Interactive NAT / PAT Session Translator -->
            <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border)">
              <h4 style="margin:0 0 8px;font-size:13px">🔀 ${esc(t("simNatPatTitle"))}</h4>
              <div class="table-wrap">
                <table class="data-table compact-table">
                  <thead>
                    <tr>
                      <th>${esc(t("simNatProto"))}</th>
                      <th>Inside Local</th>
                      <th>Inside Global</th>
                      <th>Outside Global</th>
                      <th>State</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${(() => {
                      const trace = uiState.freeLabPacketTrace;
                      const srcDev = lab.getDevice(uiState.freeLabTrafficSrc) || lab.deviceList[0];
                      const srcIp = (srcDev && srcDev.getPrimaryIp && srcDev.getPrimaryIp()) || "192.168.10.50";
                      const dstIp = uiState.freeLabTrafficDstIp || "8.8.8.8";
                      const proto = document.getElementById("simTrafficProto")?.value || "ICMP";
                      const fw = lab.deviceList.find(d => d.type === "firewall" || d.type === "router");
                      const pubIp = (fw && fw.interfaces && fw.interfaces[1] && fw.interfaces[1].ip) || "203.0.113.10";
                      const patPort = 49152 + ((srcIp.split(".").pop() | 0) % 1000);
                      return `
                        <tr>
                          <td><span class="pill pill-info">${esc(proto)}</span></td>
                          <td class="mono">${esc(srcIp)}:${patPort}</td>
                          <td class="mono" style="color:var(--cyan);font-weight:700">${esc(pubIp)}:${patPort}</td>
                          <td class="mono">${esc(dstIp)}</td>
                          <td><span class="pill ${trace && !trace.success ? "pill-danger" : "pill-success"}">${trace && !trace.success ? "DROPPED / TIMEOUT" : "TRANSLATED"}</span></td>
                        </tr>
                      `;
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // =========================================================================
    // 6. NETWORK LAB VIEW (VLANs, Trunks, OSPF, HSRP)
    // =========================================================================
    function networkLab() {
      return `
        <div class="sim-view-container">
          ${renderSubNav("simulator-network-lab")}

          <div class="sim-page-header">
            <h1>${esc(t("simulatorNetworkLab"))}</h1>
            <p>${esc(lang() === "ar" ? "مختبرات شبكات متقدمة: تقسيم VLANs، بروتوكول OSPF، وراوتر HSRP الاحتياطي." : "Enterprise Switching and Routing Lab: 802.1Q Trunks, Router-on-a-Stick, Multi-Area OSPF, and First-Hop Redundancy (HSRP).")}</p>
          </div>

          <div class="sim-preset-grid">
            <div class="sim-preset-card">
              <div class="sim-preset-badge">Switching</div>
              <h3>VLAN Segmentation & Trunking</h3>
              <p>Configure access ports for VLAN 10 (Sales) and VLAN 20 (Engineering), with 802.1Q trunking between switches.</p>
              <button type="button" class="btn btn-primary sim-btn" data-sim-action="load-preset-lab" data-preset="vlan-trunk">
                Load Preset Lab ⚡
              </button>
            </div>

            <div class="sim-preset-card">
              <div class="sim-preset-badge">Routing</div>
              <h3>Router-on-a-Stick (ROAS)</h3>
              <p>Create subinterfaces Gi0/0.10 and Gi0/0.20 on a Cisco router with dot1Q encapsulation for inter-VLAN routing.</p>
              <button type="button" class="btn btn-primary sim-btn" data-sim-action="load-preset-lab" data-preset="roas">
                Load Preset Lab ⚡
              </button>
            </div>

            <div class="sim-preset-card">
              <div class="sim-preset-badge">Dynamic Routing</div>
              <h3>Multi-Area OSPF Enterprise</h3>
              <p>Establish OSPF Area 0 backbone neighbor adjacencies across dual routers with wildcard mask network statements.</p>
              <button type="button" class="btn btn-primary sim-btn" data-sim-action="load-preset-lab" data-preset="ospf">
                Load Preset Lab ⚡
              </button>
            </div>

            <div class="sim-preset-card">
              <div class="sim-preset-badge">High Availability</div>
              <h3>HSRP Gateway Redundancy</h3>
              <p>Configure Active/Standby default gateway redundancy with virtual IP 10.0.0.1 and priority preemption.</p>
              <button type="button" class="btn btn-primary sim-btn" data-sim-action="load-preset-lab" data-preset="hsrp">
                Load Preset Lab ⚡
              </button>
            </div>

            <div class="sim-preset-card">
              <div class="sim-preset-badge">Hybrid Cloud</div>
              <h3>Hybrid Cloud IPsec VPN</h3>
              <p>Simulate site-to-site IPsec tunnel bridging on-premises FortiGate perimeter firewall to Azure Virtual Network Gateway.</p>
              <button type="button" class="btn btn-primary sim-btn" data-sim-action="load-preset-lab" data-preset="hybrid-vpn">
                Load Preset Lab ⚡
              </button>
            </div>

            <div class="sim-preset-card">
              <div class="sim-preset-badge">Cyber Range</div>
              <h3>Cyber Defense SOC Incident Range</h3>
              <p>Active Directory Domain Controller, corporate workstation, perimeter firewall, and centralized Linux SIEM event collector.</p>
              <button type="button" class="btn btn-primary sim-btn" data-sim-action="load-preset-lab" data-preset="soc-range">
                Load Preset Lab ⚡
              </button>
            </div>
          </div>
        </div>
      `;
    }

    // =========================================================================
    // 7. FIREWALL LAB VIEW
    // =========================================================================
    function firewallLab() {
      const sim = getSimState();
      const lab = uiState.freeLabTopology || new SimModels.SimulationState();

      // Find or create default firewall device
      let fwDev = lab.deviceList.find(d => d.type === "firewall");
      if (!fwDev) {
        fwDev = new SimModels.VirtualDevice({
          id: "fw-perimeter",
          hostname: "FortiGate-Perimeter",
          type: "firewall"
        });
        fwDev.addFirewallRule(new SimModels.VirtualFirewallRule({
          id: "rule-10",
          name: "Allow-Outbound-Web",
          action: "ALLOW",
          src: "192.168.1.0/24",
          dst: "0.0.0.0/0",
          protocol: "TCP",
          port: "80,443"
        }));
        fwDev.addFirewallRule(new SimModels.VirtualFirewallRule({
          id: "rule-20",
          name: "Allow-Outbound-DNS",
          action: "ALLOW",
          src: "192.168.1.0/24",
          dst: "8.8.8.8/32",
          protocol: "UDP",
          port: "53"
        }));
        lab.addDevice(fwDev);
      }

      const rules = fwDev.firewallRules || [];

      return `
        <div class="sim-view-container">
          ${renderSubNav("simulator-firewall-lab")}

          <div class="sim-page-header">
            <h1>${esc(t("simulatorFirewallLab"))}</h1>
            <p>${esc(lang() === "ar" ? "إدارة وتدقيق سياسات الجدار الناري واختبار تدفق الحزم وفق تسلسل القواعد." : "Visual Next-Gen Firewall Policy Builder: configure Access Control Lists (ACLs), reorder evaluation priority, and test traffic acceptance.")}</p>
          </div>

          <!-- Rules Table Card -->
          <div class="sim-pane-card">
            <div class="sim-card-header">
              <h3>${esc(t("simFirewallRules"))} (${fwDev.hostname})</h3>
              <button type="button" class="btn btn-primary sim-btn btn-sm" data-sim-action="add-firewall-rule">
                + ${esc(t("simAddRule"))}
              </button>
            </div>

            <div class="sim-table-wrap">
              <table class="sim-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Name</th>
                    <th>${esc(t("simRuleSrc"))}</th>
                    <th>${esc(t("simRuleDst"))}</th>
                    <th>${esc(t("simProtocol"))}</th>
                    <th>${esc(t("simRulePort"))}</th>
                    <th>${esc(t("simRuleAction"))}</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${rules.map((rule, idx) => `
                    <tr>
                      <td>${idx + 1}</td>
                      <td><strong>${esc(rule.name)}</strong></td>
                      <td><code>${esc(rule.src)}</code></td>
                      <td><code>${esc(rule.dst)}</code></td>
                      <td>${esc(rule.protocol)}</td>
                      <td>${esc(rule.port)}</td>
                      <td>
                        <span class="sim-action-pill ${rule.action.toLowerCase()}">${esc(rule.action)}</span>
                      </td>
                      <td>
                        <button type="button" class="btn btn-sm" data-sim-action="move-rule-up" data-rule-idx="${idx}" title="${esc(t("simMoveUp"))}">↑</button>
                        <button type="button" class="btn btn-sm" data-sim-action="move-rule-down" data-rule-idx="${idx}" title="${esc(t("simMoveDown"))}">↓</button>
                        <button type="button" class="btn btn-danger btn-sm" data-sim-action="delete-rule" data-rule-id="${rule.id}">×</button>
                      </td>
                    </tr>
                  `).join("")}
                  <tr class="sim-implicit-deny-row">
                    <td>*</td>
                    <td><em>Implicit Deny All</em></td>
                    <td><code>0.0.0.0/0</code></td>
                    <td><code>0.0.0.0/0</code></td>
                    <td>ANY</td>
                    <td>ANY</td>
                    <td><span class="sim-action-pill drop">DROP</span></td>
                    <td><small>Default Policy</small></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Policy Tester Card -->
          <div class="sim-pane-card sim-firewall-tester">
            <h3>🔍 ${esc(t("simPacketTest"))}</h3>
            <div class="sim-traffic-form">
              <div class="form-group">
                <label>Packet Source IP</label>
                <input type="text" class="form-control" id="fwTestSrc" value="192.168.1.50">
              </div>
              <div class="form-group">
                <label>Packet Destination IP</label>
                <input type="text" class="form-control" id="fwTestDst" value="8.8.8.8">
              </div>
              <div class="form-group">
                <label>${esc(t("simProtocol"))}</label>
                <select class="form-control" id="fwTestProto">
                  <option value="TCP">TCP</option>
                  <option value="UDP" selected>UDP</option>
                  <option value="ICMP">ICMP</option>
                </select>
              </div>
              <div class="form-group">
                <label>Destination Port</label>
                <input type="text" class="form-control" id="fwTestPort" value="53">
              </div>
              <button type="button" class="btn btn-primary sim-btn" data-sim-action="evaluate-firewall-packet" data-fw-id="${fwDev.id}">
                Evaluate Policy →
              </button>
            </div>

            ${uiState.firewallTestResult ? `
              <div class="sim-firewall-eval-box ${uiState.firewallTestResult.action === "ALLOW" ? "allowed" : "denied"}">
                <h4>${esc(t("simTestResult"))}: <strong>${uiState.firewallTestResult.action}</strong></h4>
                <p>${esc(uiState.firewallTestResult.reason)}</p>
                ${uiState.firewallTestResult.matchedRule ? `<small>Matched Rule: <strong>${esc(uiState.firewallTestResult.matchedRule.name)}</strong></small>` : ""}
              </div>
            ` : ""}
          </div>
        </div>
      `;
    }

    // =========================================================================
    // 8. SERVER LAB VIEW (Windows AD DS + Linux Services)
    // =========================================================================
    function serverLab() {
      return `
        <div class="sim-view-container">
          ${renderSubNav("simulator-server-lab")}

          <div class="sim-page-header">
            <h1>${esc(t("simulatorServerLab"))}</h1>
            <p>${esc(lang() === "ar" ? "بيئة إدارة الخوادم: Active Directory، DNS، DHCP وخدمات لينكس systemd وSSH." : "Hands-on Systems Administration: Active Directory Domain Services, DNS zones, DHCP scopes, and Linux systemd/SSH daemon management.")}</p>
          </div>

          <div class="sim-server-grid">
            <!-- Windows Server Card -->
            <div class="sim-server-card">
              <div class="sim-server-header win">
                <span class="sim-os-icon">🪟</span>
                <h3>DC-01.corp.infrapath.local</h3>
                <span class="sim-pill sim-pill-primary">Windows Server 2022</span>
              </div>
              <div class="sim-server-body">
                <div class="sim-service-item">
                  <span>Active Directory Domain Services</span>
                  <span class="sim-status-dot running">Running</span>
                </div>
                <div class="sim-service-item">
                  <span>DNS Server Service (Zone corp.infrapath.local)</span>
                  <span class="sim-status-dot running">Running</span>
                </div>
                <div class="sim-service-item">
                  <span>DHCP Server Scope (10.0.10.0/24)</span>
                  <span class="sim-status-dot running">Running</span>
                </div>
              </div>
              <div class="sim-server-footer">
                <button type="button" class="btn btn-secondary sim-btn" data-sim-action="open-win-server-cli">
                  Open PowerShell Console →
                </button>
              </div>
            </div>

            <!-- Linux Server Card -->
            <div class="sim-server-card">
              <div class="sim-server-header linux">
                <span class="sim-os-icon">🐧</span>
                <h3>srv-app01.infrapath.local</h3>
                <span class="sim-pill sim-pill-cyan">Ubuntu 24.04 LTS</span>
              </div>
              <div class="sim-server-body">
                <div class="sim-service-item">
                  <span>OpenSSH Server (sshd.service :22)</span>
                  <span class="sim-status-dot running">Running</span>
                </div>
                <div class="sim-service-item">
                  <span>Nginx Reverse Proxy (nginx.service :80/443)</span>
                  <span class="sim-status-dot running">Running</span>
                </div>
                <div class="sim-service-item">
                  <span>Uncomplicated Firewall (ufw status: active)</span>
                  <span class="sim-status-dot running">Running</span>
                </div>
              </div>
              <div class="sim-server-footer">
                <button type="button" class="btn btn-secondary sim-btn" data-sim-action="open-linux-server-cli">
                  Open Bash Terminal →
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // =========================================================================
    // 9. SOC OPERATIONS VIEW (INCIDENTS, MITRE ATT&CK & SIEM)
    // =========================================================================
    function soc() {
      const scenarios = SimData.SOC_SCENARIOS || [];
      const activeScen = scenarios.find(s => s.id === uiState.activeSocIncidentId) || scenarios[0];
      const triageResult = uiState.socTriageResult;
      const currentTab = uiState.socTab || "incidents";
      const mitreTactics = SimData.MITRE_ATTACK_TACTICS || [];
      const selectedTechniqueId = uiState.mitreSelectedTechniqueId;

      return `
        <div class="sim-view-container">
          ${renderSubNav("simulator-soc")}

          <div class="sim-page-header">
            <h1>${esc(t("simulatorSoc"))}</h1>
            <p>${esc(lang() === "ar" ? "مركز العمليات الأمنية: استلام التنبيهات الحية، فحص سجلات SIEM، مصفوفة MITRE ATT&CK ومناورات الطوارئ." : "Security Operations Center: investigate live intrusion alerts, triage raw SIEM telemetry, navigate MITRE ATT&CK, and execute incident containment.")}</p>
          </div>

          <!-- SOC Sub-Tabs -->
          <div class="sim-soc-subtabs-bar">
            <button type="button" class="sim-tab-btn ${currentTab === "incidents" ? "active" : ""}" data-sim-action="set-soc-tab" data-tab="incidents">
              🚨 Active Incidents & Drills
            </button>
            <button type="button" class="sim-tab-btn ${currentTab === "mitre" ? "active" : ""}" data-sim-action="set-soc-tab" data-tab="mitre">
              🛡️ MITRE ATT&CK Matrix
            </button>
            <button type="button" class="sim-tab-btn ${currentTab === "siem" ? "active" : ""}" data-sim-action="set-soc-tab" data-tab="siem">
              📡 Live SIEM & Correlation Engine
            </button>
          </div>

          ${currentTab === "incidents" ? `
            <div class="sim-soc-grid">
              <!-- Incidents Queue -->
              <div class="sim-pane-card sim-soc-queue">
                <h3>🚨 ${esc(t("simSocIncidents"))}</h3>
                <div class="sim-incident-list">
                  ${scenarios.map(sc => {
                    const isActive = sc.id === activeScen.id;
                    return `
                      <div class="sim-incident-item ${isActive ? "active" : ""}" data-sim-action="select-soc-incident" data-incident-id="${sc.id}">
                        <div class="sim-incident-top">
                          <span class="sim-pill sim-pill-danger">${esc(sc.severity)}</span>
                          <small>ID: ${esc(sc.id)}</small>
                        </div>
                        <strong>${esc(loc(sc, "titleEn", "titleAr"))}</strong>
                      </div>
                    `;
                  }).join("")}
                </div>
              </div>

              <!-- Incident Workspace -->
              <div class="sim-pane-card sim-soc-workspace">
                <div class="sim-incident-header">
                  <h2>${esc(loc(activeScen, "titleEn", "titleAr"))}</h2>
                  <div class="sim-badge-row">
                    <span class="sim-pill sim-pill-danger">${esc(activeScen.severity)}</span>
                    <span class="sim-pill sim-pill-primary">Host: ${esc(activeScen.targetHost || activeScen.destIp || "10.0.1.50")}</span>
                  </div>
                </div>

                <p class="sim-incident-desc">${esc(loc(activeScen, "descEn", "descAr") || loc(activeScen, "descriptionEn", "descriptionAr"))}</p>

                <!-- Raw Logs Box -->
                <div class="sim-evidence-box">
                  <h4>📜 ${esc(t("simEvidenceLogs"))}</h4>
                  <pre class="sim-raw-logs">${esc((activeScen.logs || activeScen.evidenceLogs || []).join("\n"))}</pre>
                </div>

                <!-- Triage Questions -->
                <div class="sim-triage-card">
                  <h4>🛡️ ${esc(t("simTriageQuestions"))}</h4>
                  <div class="form-group">
                    <label>Identified Attack Vector / Source IP:</label>
                    <input type="text" class="form-control" id="socTriageAttackerIp" placeholder="e.g. 185.220.101.5" value="${esc(uiState.socTriageAnswer?.attackerIp || "")}">
                  </div>
                  <div class="form-group">
                    <label>Recommended Immediate Containment Action:</label>
                    <select class="form-control" id="socTriageAction">
                      <option value="BLOCK_IP">Block Source IP at Perimeter Firewall</option>
                      <option value="ISOLATE_HOST">Isolate Host VLAN at Core Switch</option>
                      <option value="RESET_CREDS">Revoke and Force Reset User Credentials</option>
                      <option value="IGNORE">False Positive — Dismiss Alert</option>
                    </select>
                  </div>
                  <button type="button" class="btn btn-primary sim-btn" data-sim-action="submit-soc-triage" data-incident-id="${activeScen.id}">
                    ${esc(t("simSubmitTriage"))} →
                  </button>
                </div>

                ${triageResult ? `
                  <div class="sim-triage-feedback ${triageResult.success ? "success" : "failure"}">
                    <h4>${triageResult.success ? "Incident Successfully Contained ✓" : "Incorrect Containment Strategy ✗"}</h4>
                    <p>${esc(triageResult.message)}</p>
                    ${triageResult.success ? `<div class="sim-reward-pill">+${activeScen.xpReward || 200} XP Awarded</div>` : ""}
                  </div>
                ` : ""}
              </div>
            </div>
          ` : currentTab === "mitre" ? `
            <!-- MITRE ATT&CK Matrix Navigator -->
            <div class="sim-mitre-container">
              <div class="sim-mitre-header">
                <h3>🛡️ Enterprise MITRE ATT&CK Matrix</h3>
                <p>Explore cyber adversary Tactics & Techniques, inspect SIEM event correlation rules, and practice hardening mitigations.</p>
              </div>

              <div class="sim-mitre-matrix-grid">
                ${mitreTactics.map(tac => `
                  <div class="sim-mitre-tactic-col">
                    <div class="sim-mitre-tactic-header">
                      <strong>${esc(loc(tac, "nameEn", "nameAr"))}</strong>
                      <small>${esc(tac.id)}</small>
                    </div>
                    <div class="sim-mitre-technique-list">
                      ${(tac.techniques || []).map(tech => {
                        const isSel = selectedTechniqueId === tech.id;
                        return `
                          <button type="button" class="sim-mitre-tech-btn ${isSel ? "active" : ""}"
                                  data-sim-action="select-mitre-technique"
                                  data-technique-id="${tech.id}">
                            <span class="sim-tech-id">${esc(tech.id)}</span>
                            <span class="sim-tech-name">${esc(loc(tech, "nameEn", "nameAr"))}</span>
                          </button>
                        `;
                      }).join("")}
                    </div>
                  </div>
                `).join("")}
              </div>

              <!-- Technique Inspection Details Card -->
              ${renderMitreTechniqueDetails(selectedTechniqueId, mitreTactics)}
            </div>
          ` : `
            <!-- Live SIEM & Correlation Engine View -->
            <div class="sim-siem-container">
              <div class="sim-siem-header-card">
                <div class="sim-siem-header-left">
                  <h3>📡 Live SIEM Event Stream & Behavioral Correlator</h3>
                  <p>In-memory telemetry event ingestion, threat rule evaluation, and automated incident alert triggering.</p>
                </div>
                <button type="button" class="btn btn-primary sim-btn" data-sim-action="run-siem-correlation">
                  ⚡ Run Correlation Analysis
                </button>
              </div>

              <!-- Correlation Alerts Banner -->
              ${uiState.siemCorrelationAlerts ? `
                <div class="sim-siem-alerts-box">
                  <h4>🚨 Triggered Correlation Alerts (${uiState.siemCorrelationAlerts.length})</h4>
                  <div class="sim-alerts-grid">
                    ${uiState.siemCorrelationAlerts.map(alt => `
                      <div class="sim-alert-card ${alt.severity.toLowerCase()}">
                        <div class="sim-alert-top">
                          <span class="sim-pill sim-pill-danger">${esc(alt.severity)}</span>
                          <span class="sim-pill sim-pill-primary">${esc(alt.ruleId)}</span>
                        </div>
                        <h4>${esc(alt.name)}</h4>
                        <div class="sim-alert-meta">
                          <span>🎯 Tactic: ${esc(alt.mitreTactic)}</span>
                          <span>🔧 Technique: ${esc(alt.mitreTechnique)}</span>
                          <span>🌐 Source IP: ${esc(alt.sourceIp)} → Target: ${esc(alt.targetIp)}</span>
                          <span>📊 Event Count: ${alt.eventCount} occurrences</span>
                        </div>
                        <div class="sim-alert-mitigation">
                          <strong>Mitigation:</strong> ${esc(alt.recommendedMitigation)}
                        </div>
                      </div>
                    `).join("")}
                  </div>
                </div>
              ` : ""}

              <!-- Raw SIEM Telemetry Stream -->
              <div class="sim-pane-card sim-siem-logs-card">
                <div class="sim-siem-logs-header">
                  <strong>Live Ingestion Log Queue</strong>
                  <small>Recent Security Event Records</small>
                </div>
                <div class="sim-siem-log-table-wrap">
                  <table class="sim-siem-table">
                    <thead>
                      <tr>
                        <th>Timestamp</th>
                        <th>Event ID</th>
                        <th>Severity</th>
                        <th>Category</th>
                        <th>Source IP</th>
                        <th>Target IP</th>
                        <th>Message</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${scenarios.flatMap(sc => (sc.evidenceLogs || sc.logs || []).map(log => `
                        <tr>
                          <td>${new Date().toISOString().slice(11, 19)}</td>
                          <td><code>${log.includes("4625") ? "4625" : log.includes("4740") ? "4740" : "550"}</code></td>
                          <td><span class="sim-pill ${sc.severity === "Critical" ? "sim-pill-danger" : "sim-pill-warning"}">${esc(sc.severity)}</span></td>
                          <td>${esc(sc.category || "Security")}</td>
                          <td>${esc(sc.sourceIp || "185.220.101.5")}</td>
                          <td>${esc(sc.destIp || "192.168.1.105")}</td>
                          <td class="sim-log-msg">${esc(log)}</td>
                        </tr>
                      `)).slice(0, 15).join("")}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          `}
        </div>
      `;
    }

    function renderMitreTechniqueDetails(techId, tactics) {
      if (!techId) {
        return `<div class="sim-mitre-empty">Select any technique from the matrix above to view threat behavior, detection logic, and hardening guidance.</div>`;
      }
      let foundTech = null;
      let parentTactic = null;
      for (const tac of tactics) {
        const t = (tac.techniques || []).find(x => x.id === techId);
        if (t) {
          foundTech = t;
          parentTactic = tac;
          break;
        }
      }
      if (!foundTech) return "";

      return `
        <div class="sim-mitre-detail-card">
          <div class="sim-mitre-detail-top">
            <div class="sim-mitre-title-block">
              <span class="sim-pill sim-pill-primary">${esc(foundTech.id)}</span>
              <h2>${esc(loc(foundTech, "nameEn", "nameAr"))}</h2>
              <small>Parent Tactic: ${esc(loc(parentTactic, "nameEn", "nameAr"))} (${esc(parentTactic.id)})</small>
            </div>
            ${foundTech.missionId ? `
              <button type="button" class="btn btn-primary sim-btn" data-sim-action="open-mission" data-mission-id="${foundTech.missionId}">
                🎯 Practice in Mission
              </button>
            ` : ""}
          </div>

          <p class="sim-mitre-desc">${esc(loc(foundTech, "descriptionEn", "descriptionAr"))}</p>

          <div class="sim-mitre-meta-grid">
            <div class="sim-mitre-meta-box">
              <h4>🔍 Detection Logic (SIEM / EDR)</h4>
              <p>${esc(foundTech.detection || "Inspect auth failure logs, process execution telemetry, and anomalous network connections.")}</p>
            </div>
            <div class="sim-mitre-meta-box">
              <h4>🛡️ Mitigation & Defense Strategy</h4>
              <p>${esc(foundTech.mitigation || "Enforce least privilege, multi-factor authentication, and host-based intrusion prevention.")}</p>
            </div>
          </div>
        </div>
      `;
    }

    // =========================================================================
    // 10. CYBERSECURITY LAB VIEW (Hardening & Auditing)
    // =========================================================================
    function cyberLab() {
      const auditRes = uiState.cyberAuditResult;
      const appliedMap = uiState.cyberHardeningApplied || {};
      return `
        <div class="sim-view-container">
          ${renderSubNav("simulator-cyber-lab")}

          <div class="sim-page-header">
            <h1>${esc(t("simulatorCyberLab"))}</h1>
            <p>${esc(lang() === "ar" ? "مختبر الدفاع والتحصين السيبراني: تأمين منافذ السويتش، تشديد إعدادات SSH، وتدقيق الثغرات." : "Defense-in-Depth and Hardening Lab: Switch Port-Security, SSH Bastion Hardening, and Automated Vulnerability Auditing.")}</p>
          </div>

          ${auditRes ? `
            <div class="sim-triage-feedback ${auditRes.passed ? "success" : "failure"}" style="margin-bottom:16px">
              <strong>${auditRes.passed ? "✓" : "⚠️"} ${esc(auditRes.message)}</strong>
            </div>
          ` : ""}

          <div class="sim-cyber-grid">
            <div class="sim-pane-card">
              <h3>🔒 Switch Port-Security Hardening</h3>
              <p>Prevent rogue device insertions and MAC flooding attacks on Cisco Catalyst switches.</p>
              <div class="sim-code-preview">
                <code>switchport mode access</code><br>
                <code>switchport port-security</code><br>
                <code>switchport port-security maximum 2</code><br>
                <code>switchport port-security mac-address sticky</code><br>
                <code>switchport port-security violation shutdown</code>
              </div>
              <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
                <button type="button" class="btn ${appliedMap["port-security"] ? "btn-emerald" : "btn-primary"} sim-btn btn-sm" data-sim-action="cyber-apply-hardening" data-target="port-security">
                  ${appliedMap["port-security"] ? "✓ Hardening Applied" : "🛡️ Apply Port-Security"}
                </button>
                <button type="button" class="btn btn-secondary sim-btn btn-sm" data-sim-action="cyber-run-audit" data-target="port-security">
                  🔍 Run Security Audit
                </button>
              </div>
            </div>

            <div class="sim-pane-card">
              <h3>🔑 SSH Daemon Hardening</h3>
              <p>Disable root login, eliminate password authentication, and enforce Ed25519 public key auth.</p>
              <div class="sim-code-preview">
                <code>PermitRootLogin no</code><br>
                <code>PasswordAuthentication no</code><br>
                <code>PubkeyAuthentication yes</code><br>
                <code>MaxAuthTries 3</code>
              </div>
              <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
                <button type="button" class="btn ${appliedMap["ssh-bastion"] ? "btn-emerald" : "btn-primary"} sim-btn btn-sm" data-sim-action="cyber-apply-hardening" data-target="ssh-bastion">
                  ${appliedMap["ssh-bastion"] ? "✓ Hardening Applied" : "🔐 Apply SSH Hardening"}
                </button>
                <button type="button" class="btn btn-secondary sim-btn btn-sm" data-sim-action="cyber-run-audit" data-target="ssh-bastion">
                  🔍 Run Security Audit
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // =========================================================================
    // 11. ETHICAL HACKING / CTF CHALLENGES VIEW
    // =========================================================================
    function ctf() {
      const challenges = SimData.CTF_CHALLENGES || [];
      const activeCtf = challenges.find(c => c.id === uiState.activeCtfId) || challenges[0];
      const result = uiState.ctfSubmissionResult;

      return `
        <div class="sim-view-container">
          ${renderSubNav("simulator-ctf")}

          <div class="sim-page-header">
            <h1>${esc(t("simulatorCtf"))}</h1>
            <p>${esc(lang() === "ar" ? "تحديات الاختراق الأخلاقي واستخراج الرايات الأمنية لاختبار مهارات الحماية والتحليل." : "Isolated educational Capture-The-Flag challenges: perform legal reconnaissance, identify design flaws, and extract verification flags.")}</p>
          </div>

          <div class="sim-soc-grid">
            <!-- Challenges List -->
            <div class="sim-pane-card sim-soc-queue">
              <h3>🚩 Challenges</h3>
              <div class="sim-incident-list">
                ${challenges.map(c => {
                  const isActive = c.id === activeCtf.id;
                  return `
                    <div class="sim-incident-item ${isActive ? "active" : ""}" data-sim-action="select-ctf-challenge" data-challenge-id="${c.id}">
                      <div class="sim-incident-top">
                        <span class="sim-pill sim-pill-warning">${esc(c.difficulty)}</span>
                        <small>Level ${c.level}</small>
                      </div>
                      <strong>${esc(loc(c, "titleEn", "titleAr"))}</strong>
                    </div>
                  `;
                }).join("")}
              </div>
            </div>

            <!-- Challenge Workspace -->
            <div class="sim-pane-card sim-soc-workspace">
              <div class="sim-incident-header">
                <h2>${esc(loc(activeCtf, "titleEn", "titleAr"))}</h2>
                <div class="sim-badge-row">
                  <span class="sim-pill sim-pill-primary">${esc(t("simCtfTarget"))}: ${esc(activeCtf.targetHost)}</span>
                  <span class="sim-diff-badge ${activeCtf.difficulty.toLowerCase()}">${esc(activeCtf.difficulty)}</span>
                </div>
              </div>

              <p class="sim-incident-desc">${esc(loc(activeCtf, "descEn", "descAr"))}</p>

              <!-- Interactive CTF Reconnaissance Terminal & Artifact Viewer -->
              <div class="sim-terminal-card" style="margin-bottom:16px">
                <div class="sim-terminal-header">
                  <div class="sim-terminal-dev-select">
                    <span class="sim-status-dot online"></span>
                    <strong>🖥️ ${esc(lang() === "ar" ? "طرفية الفحص والاستطلاع" : "Recon Terminal & Log Inspector")} (${esc(activeCtf.targetHost)})</strong>
                  </div>
                  <div class="sim-badge-row">
                    <button type="button" class="btn btn-secondary sim-btn btn-sm" data-sim-action="ctf-run-hint" data-challenge-id="${activeCtf.id}">
                      💡 ${esc(lang() === "ar" ? "فحص تلقائي / تلميح" : "Inspect Artifacts")}
                    </button>
                  </div>
                </div>
                <div class="sim-terminal-body" style="height:210px">
                  <div class="sim-terminal-output" id="ctfTerminalOutput">
                    <div class="sim-terminal-line system">Connected to isolated sandbox target: ${esc(activeCtf.targetHost)} [${esc(activeCtf.category)}]</div>
                    <div class="sim-terminal-line system">Type 'help', 'ls', 'cat config.bak', 'curl /api/users/profile?id=1', or 'tcpdump' to investigate.</div>
                    ${((uiState.ctfTerminalHistory && uiState.ctfTerminalHistory[activeCtf.id]) || []).map(item => `
                      <div class="sim-terminal-block">
                        <div class="sim-terminal-line input"><span class="sim-prompt-sym">secops@kali:~#</span> ${esc(item.input)}</div>
                        ${item.output ? `<pre class="sim-terminal-line output">${esc(item.output)}</pre>` : ""}
                      </div>
                    `).join("")}
                  </div>
                  <form class="sim-terminal-input-bar" id="ctfTerminalForm" data-challenge-id="${activeCtf.id}">
                    <span class="sim-terminal-prompt-label">secops@kali:~#</span>
                    <input type="text" class="sim-terminal-input" id="ctfTerminalInput" placeholder="help / ls / cat / curl / tcpdump..." autocomplete="off" spellcheck="false">
                    <button type="submit" class="btn btn-primary sim-btn btn-sm">Run</button>
                  </form>
                </div>
              </div>

              <!-- Flag Submission Box -->
              <div class="sim-triage-card">
                <h4>🚩 ${esc(t("simCtfFlag"))}</h4>
                <div class="sim-traffic-form">
                  <input type="text" class="form-control" id="ctfFlagInput" placeholder="FLAG{...}">
                  <button type="button" class="btn btn-emerald sim-btn" data-sim-action="submit-ctf-flag" data-challenge-id="${activeCtf.id}">
                    ${esc(t("simSubmitFlag"))} →
                  </button>
                </div>
              </div>

              ${result ? `
                <div class="sim-triage-feedback ${result.success ? "success" : "failure"}">
                  <h4>${result.success ? esc(t("simFlagSuccess")) : esc(t("simFlagInvalid"))}</h4>
                  ${result.success ? `
                    <div class="sim-remediation-box">
                      <strong>🛡️ Remediation Advice:</strong>
                      <p>${esc(loc(activeCtf, "remediationEn", "remediationAr"))}</p>
                    </div>
                  ` : ""}
                </div>
              ` : ""}
            </div>
          </div>
        </div>
      `;
    }

    // =========================================================================
    // 12. ACHIEVEMENTS & BADGES VIEW
    // =========================================================================
    function achievements() {
      const sim = getSimState();
      const allAchievements = SimData.ACHIEVEMENTS || [];
      const unlockedIds = new Set(sim.unlockedAchievements || []);
      const filter = uiState.achievementFilter;

      const filtered = allAchievements.filter(a => {
        if (filter === "all") return true;
        if (filter === "unlocked") return unlockedIds.has(a.id);
        if (filter === "locked") return !unlockedIds.has(a.id);
        return a.category.toLowerCase() === filter.toLowerCase();
      });

      return `
        <div class="sim-view-container">
          ${renderSubNav("simulator-achievements")}

          <div class="sim-page-header">
            <h1>${esc(t("simulatorAchievements"))}</h1>
            <p>${esc(lang() === "ar" ? "أوسمة وإنجازات توثق إتقانك العملي للشبكات والأمن السيبراني." : "16 unlockable career badges spanning Network Engineering, Security Analysis, and Virtual Lab Mastery.")}</p>
          </div>

          <!-- Filter Pills -->
          <div class="sim-filter-bar">
            ${["all", "unlocked", "locked", "Networking", "Security", "Systems", "CTF"].map(f => `
              <button type="button" class="sim-filter-btn ${filter === f ? "active" : ""}" data-sim-action="filter-achievements" data-filter="${f}">
                ${f}
              </button>
            `).join("")}
          </div>

          <!-- Badges Grid -->
          <div class="sim-achievements-grid">
            ${filtered.map(ach => {
              const isUnlocked = unlockedIds.has(ach.id);
              return `
                <div class="sim-ach-card ${isUnlocked ? "unlocked" : "locked"}">
                  <div class="sim-ach-icon">${isUnlocked ? ach.icon : "🔒"}</div>
                  <div class="sim-ach-content">
                    <div class="sim-ach-top">
                      <span class="sim-tier-pill ${(ach.tier || "bronze").toLowerCase()}">${esc(ach.tier || "Badge")}</span>
                      <span class="sim-reward-pill">+${ach.xpReward || ach.xp || 100} XP</span>
                    </div>
                    <h3 class="sim-ach-title">${esc(loc(ach, "titleEn", "titleAr"))}</h3>
                    <p class="sim-ach-desc">${esc(loc(ach, "descEn", "descAr"))}</p>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }

    // =========================================================================
    // 13. TRAINING HISTORY VIEW
    // =========================================================================
    function history() {
      const sim = getSimState();
      const historyList = sim.trainingHistory || [];

      return `
        <div class="sim-view-container">
          ${renderSubNav("simulator-history")}

          <div class="sim-page-header">
            <h1>${esc(t("simulatorHistory"))}</h1>
            <p>${esc(lang() === "ar" ? "سجل تاريخي دقيق لكافة المهام والمختبرات والأوامر المنفذة في المحاكي." : "Auditable chronological transcript of all completed lab missions, command runs, and security certifications.")}</p>
          </div>

          <div class="sim-history-actions">
            <button type="button" class="btn btn-secondary sim-btn" data-sim-action="export-sim-history-md">
              📄 Export Markdown Transcript
            </button>
            <button type="button" class="btn btn-secondary sim-btn" data-sim-action="export-sim-history-json">
              💾 Export JSON
            </button>
          </div>

          <div class="sim-pane-card">
            ${historyList.length ? `
              <div class="sim-history-table-wrap">
                <table class="sim-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Activity</th>
                      <th>Type</th>
                      <th>Reward</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${historyList.slice().reverse().map(item => `
                      <tr>
                        <td><small>${esc(item.date || "")}</small></td>
                        <td><strong>${esc(item.title || "")}</strong></td>
                        <td><span class="sim-domain-pill">${esc(item.type || "LAB")}</span></td>
                        <td>+${item.xp || 0} XP, +${item.coins || 0} ⚡</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            ` : `
              <div class="sim-empty-state">
                <span class="sim-empty-icon">📜</span>
                <p>${esc(t("simNoHistory"))}</p>
              </div>
            `}
          </div>
        </div>
      `;
    }

    // =========================================================================
    // VIRTUAL WIRESHARK PACKET DISSECTOR HUD
    // =========================================================================
    function renderWiresharkDrawer(simState, uiState) {
      if (!uiState.activeWiresharkLinkId) return "";

      const link = (simState.links || []).find(l => l.id === uiState.activeWiresharkLinkId) || (simState.links || [])[0];
      if (!link) return "";

      const srcDev = simState.getDevice(link.source);
      const tgtDev = simState.getDevice(link.target);
      let packets = (link.capturedPackets || []).slice();

      if (uiState.wiresharkFilter) {
        const f = uiState.wiresharkFilter.toLowerCase();
        packets = packets.filter(p =>
          (p.protocol && p.protocol.toLowerCase().includes(f)) ||
          (p.source && p.source.toLowerCase().includes(f)) ||
          (p.destination && p.destination.toLowerCase().includes(f)) ||
          (p.info && p.info.toLowerCase().includes(f))
        );
      }

      const activeFrameNum = uiState.activeWiresharkFrameNumber || (packets.length ? packets[packets.length - 1].frameNumber : 1);
      const activeFrame = packets.find(p => p.frameNumber === activeFrameNum) || packets[packets.length - 1] || null;

      return `
        <div class="sim-wireshark-hud-drawer" id="simWiresharkDrawer">
          <div class="sim-wireshark-header">
            <div class="sim-wireshark-title-box">
              <span class="sim-wireshark-logo">🦈</span>
              <strong>Virtual Wireshark Packet Dissector</strong>
              <span class="sim-wireshark-link-badge">Link: ${esc(srcDev?.hostname || link.source)} ↔ ${esc(tgtDev?.hostname || link.target)} (${packets.length} captured)</span>
            </div>
            <div class="sim-wireshark-ctrls">
              <div class="sim-ws-filter-wrap">
                <span class="sim-ws-filter-icon">🔍</span>
                <input type="text" id="simWiresharkFilterInput" class="sim-ws-filter-input" placeholder="Display filter: icmp, tcp, ospf, ip.addr..." value="${esc(uiState.wiresharkFilter || "")}">
                <button type="button" class="btn btn-secondary btn-sm" data-sim-action="apply-wireshark-filter">Apply</button>
              </div>
              <button type="button" class="btn btn-primary btn-sm" data-sim-action="sniff-test-ping" data-link-id="${link.id}" title="Send ICMP ping across this link to generate traffic">⚡ Sniff Ping</button>
              <button type="button" class="btn btn-secondary btn-sm" data-sim-action="clear-wireshark-capture" data-link-id="${link.id}">Clear</button>
              <button type="button" class="sim-ws-close-btn" data-sim-action="close-wireshark" aria-label="Close Sniffer">✕</button>
            </div>
          </div>

          <div class="sim-wireshark-panes">
            <!-- Top Pane: Packet List Table -->
            <div class="sim-ws-pane sim-ws-table-pane">
              <table class="sim-ws-table">
                <thead>
                  <tr>
                    <th style="width: 50px;">No.</th>
                    <th style="width: 100px;">Time</th>
                    <th style="width: 120px;">Source</th>
                    <th style="width: 120px;">Destination</th>
                    <th style="width: 80px;">Protocol</th>
                    <th style="width: 60px;">Length</th>
                    <th>Info</th>
                  </tr>
                </thead>
                <tbody>
                  ${packets.length === 0 ? `
                    <tr>
                      <td colspan="7" class="sim-ws-empty-row">
                        No packets captured on this link yet. Click <strong>⚡ Sniff Ping</strong> or run commands in terminal to inspect live traffic.
                      </td>
                    </tr>
                  ` : packets.map(p => {
                    const isSel = activeFrame && activeFrame.frameNumber === p.frameNumber;
                    const protoClass = (p.protocol || "icmp").toLowerCase();
                    return `
                      <tr class="sim-ws-row ${protoClass} ${isSel ? "selected" : ""}" data-sim-action="select-wireshark-frame" data-frame-number="${p.frameNumber}">
                        <td>${p.frameNumber}</td>
                        <td>${esc(p.time || "0.000")}</td>
                        <td>${esc(p.source || "0.0.0.0")}</td>
                        <td>${esc(p.destination || "0.0.0.0")}</td>
                        <td><span class="sim-ws-proto-badge ${protoClass}">${esc(p.protocol)}</span></td>
                        <td>${p.length || 64}</td>
                        <td class="sim-ws-info-cell">${esc(p.info || "")}</td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>

            <!-- Bottom Split Panes: Protocol Tree View & Raw Hex Dump -->
            <div class="sim-ws-split-bottom">
              <!-- Middle Pane: Dissection Details -->
              <div class="sim-ws-pane sim-ws-tree-pane">
                <div class="sim-ws-pane-header">Protocol Packet Dissection</div>
                ${!activeFrame ? `<div class="sim-ws-empty-tree">Select a packet from the table above to dissect layers.</div>` : `
                  <div class="sim-ws-tree-content">
                    <details open class="sim-ws-tree-item">
                      <summary><strong>${esc(activeFrame.layers?.frame?.label || `Frame ${activeFrame.frameNumber}`)}</strong></summary>
                      <ul class="sim-ws-tree-sublist">
                        ${(activeFrame.layers?.frame?.details || []).map(d => `<li>${esc(d)}</li>`).join("")}
                      </ul>
                    </details>
                    <details open class="sim-ws-tree-item">
                      <summary><strong>${esc(activeFrame.layers?.ethernet?.label || "Ethernet II")}</strong></summary>
                      <ul class="sim-ws-tree-sublist">
                        ${(activeFrame.layers?.ethernet?.details || []).map(d => `<li>${esc(d)}</li>`).join("")}
                      </ul>
                    </details>
                    <details open class="sim-ws-tree-item">
                      <summary><strong>${esc(activeFrame.layers?.ipv4?.label || "Internet Protocol Version 4")}</strong></summary>
                      <ul class="sim-ws-tree-sublist">
                        ${(activeFrame.layers?.ipv4?.details || []).map(d => `<li>${esc(d)}</li>`).join("")}
                      </ul>
                    </details>
                    <details open class="sim-ws-tree-item">
                      <summary><strong>${esc(activeFrame.layers?.l4?.label || `${activeFrame.protocol} Header`)}</strong></summary>
                      <ul class="sim-ws-tree-sublist">
                        ${(activeFrame.layers?.l4?.details || []).map(d => `<li>${esc(d)}</li>`).join("")}
                      </ul>
                    </details>
                  </div>
                `}
              </div>

              <!-- Right Pane: Hex & ASCII Dump -->
              <div class="sim-ws-pane sim-ws-hex-pane">
                <div class="sim-ws-pane-header">Packet Hex & ASCII Stream</div>
                <pre class="sim-ws-hexdump">${esc(activeFrame?.hexDump || "0000   00 00 00 00 00 00 00 00  00 00 00 00 00 00 00 00   ................")}</pre>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // =========================================================================
    // SVG NETWORK TOPOLOGY RENDERER 2.0 (LIVE RSTP, SNIFFER HUDS & CABLING)
    // =========================================================================
    function renderTopologySvg(simState, activeDevId) {
      const devList = simState?.deviceList || Object.values(simState?.devices || {});
      if (!devList.length) {
        return `<div class="sim-canvas-empty">No devices in current lab topology.</div>`;
      }

      // Automatically evaluate RSTP spanning tree state for switches
      if (root.InfraApp.Simulator.SpanningTreeEngine) {
        root.InfraApp.Simulator.SpanningTreeEngine.computeRstp(simState);
      }

      const width = 800;
      const height = 400;
      const devCount = devList.length;

      // Assign deterministic positions in a ring/grid layout if not set
      const positions = {};
      devList.forEach((dev, i) => {
        if (dev.x && dev.y) {
          positions[dev.id] = { x: dev.x, y: dev.y };
        } else {
          const angle = (i / devCount) * 2 * Math.PI - Math.PI / 2;
          const radiusX = width * 0.38;
          const radiusY = height * 0.35;
          positions[dev.id] = {
            x: Math.round(width / 2 + radiusX * Math.cos(angle)),
            y: Math.round(height / 2 + radiusY * Math.sin(angle))
          };
        }
      });

      // SVG Device Icon Map
      function getDeviceGlyph(type) {
        switch (type) {
          case "router": return "🌐";
          case "switch_l2":
          case "switch_l3": return "🔀";
          case "firewall": return "🛡️";
          case "server_win":
          case "server_linux": return "🖥️";
          default: return "💻";
        }
      }

      return `
        <div class="sim-svg-wrap">
          ${uiState.cablingMode ? `
            <div class="sim-cabling-active-banner">
              <span>🔌 <strong>Cabling Tool Active:</strong> ${uiState.cablingSourceDeviceId ? `Source: <strong>${esc(simState.getDevice(uiState.cablingSourceDeviceId)?.hostname)}</strong>. Click destination device.` : "Click source device on canvas."}</span>
              <button type="button" class="btn btn-secondary sim-btn btn-sm" data-sim-action="cancel-cabling">Cancel</button>
            </div>
          ` : ""}

          <svg class="sim-topology-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid meet">
            <defs>
              <linearGradient id="simActiveNodeGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#0284c7"/>
                <stop offset="100%" stop-color="#06b6d4"/>
              </linearGradient>
              <linearGradient id="simRootBridgeGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#f59e0b"/>
                <stop offset="100%" stop-color="#d97706"/>
              </linearGradient>
              <filter id="simPacketGlow" x="-50%" y="-50%" width="200%" height="200%">
                <feDropShadow dx="0" dy="0" stdDeviation="4" flood-color="#38bdf8" flood-opacity="0.9"/>
              </filter>
              <filter id="simPacketGlowSuccess" x="-50%" y="-50%" width="200%" height="200%">
                <feDropShadow dx="0" dy="0" stdDeviation="4" flood-color="#10b981" flood-opacity="0.95"/>
              </filter>
              <filter id="simPacketGlowFail" x="-50%" y="-50%" width="200%" height="200%">
                <feDropShadow dx="0" dy="0" stdDeviation="5" flood-color="#ef4444" flood-opacity="0.95"/>
              </filter>
            </defs>

            <!-- Render Links -->
            <g class="sim-links-layer">
              ${(simState.links || []).map(link => {
                const src = positions[link.source];
                const dst = positions[link.target];
                if (!src || !dst) return "";
                const isUp = link.status === "UP" || link.status === "up";

                const devA = simState.devices[link.source];
                const devB = simState.devices[link.target];
                const ifaceA = devA?.getInterface(link.sourceInterface);
                const ifaceB = devB?.getInterface(link.targetInterface);
                const isDiscarding = (ifaceA && ifaceA.stpState === "DISCARDING") || (ifaceB && ifaceB.stpState === "DISCARDING");
                const isSniffing = uiState.activeWiresharkLinkId === link.id;

                const strokeColor = !isUp ? "var(--status-down, #ef4444)" : (isDiscarding ? "var(--status-warn, #f59e0b)" : "var(--status-up, #10b981)");
                const strokeDash = !isUp ? "4,4" : (isDiscarding ? "6,4" : "none");

                const midX = Math.round((src.x + dst.x) / 2);
                const midY = Math.round((src.y + dst.y) / 2);
                const pktCount = link.capturedPackets ? link.capturedPackets.length : 0;

                return `
                  <line id="simLinkLine-${link.id}"
                        x1="${src.x}" y1="${src.y}" x2="${dst.x}" y2="${dst.y}"
                        class="sim-topo-link ${isUp ? "up" : "down"} ${isDiscarding ? "discarding" : ""} ${isSniffing ? "sniffing" : ""}"
                        stroke="${strokeColor}"
                        stroke-width="${isSniffing ? "3.5" : "2"}"
                        stroke-dasharray="${strokeDash}"
                        data-sim-action="open-wireshark"
                        data-link-id="${link.id}"
                        data-source-id="${link.source}"
                        data-target-id="${link.target}"
                        cursor="pointer"/>

                  <!-- Animated Link Telemetry Data Pulse when Link is Active -->
                  ${isUp && !isDiscarding ? `
                    <circle r="2.5" fill="var(--primary, #0284c7)" opacity="0.65" filter="url(#simPacketGlow)" class="sim-link-telemetry-dot">
                      <animateMotion path="M ${src.x} ${src.y} L ${dst.x} ${dst.y}" dur="${2.5 + ((link.id || '').charCodeAt(0) % 4) * 0.4}s" repeatCount="indefinite" />
                    </circle>
                  ` : ""}

                  <!-- Midpoint Interactive Sniffer Badge -->
                  <g id="simLinkBadge-${link.id}" class="sim-link-hud-badge" transform="translate(${midX}, ${midY})"
                     data-sim-action="open-wireshark"
                     data-link-id="${link.id}"
                     cursor="pointer">
                    <rect x="-34" y="-11" width="68" height="22" rx="4"
                          fill="var(--surface)" stroke="${isDiscarding ? "var(--status-warn)" : (isSniffing ? "var(--primary)" : "var(--border)")}"
                          stroke-width="${isSniffing ? "2" : "1"}"/>
                    <text y="4" text-anchor="middle" font-size="9" font-weight="700" font-family="var(--font-mono, monospace)"
                          fill="${isDiscarding ? "var(--status-warn)" : (isSniffing ? "var(--primary)" : "var(--text)")}">
                      ${isDiscarding ? "BLK" : `CAP: ${pktCount}`}
                    </text>
                  </g>
                `;
              }).join("")}
            </g>

            <!-- Render Animated Packet Flight (Deterministic Path-Aware Simulation) -->
            ${(() => {
              if (!uiState.animatingPacket) return "";
              const animPkt = uiState.animatingPacket;
              const findDev = (identifier) => {
                if (!identifier) return null;
                if (simState.devices[identifier]) return simState.devices[identifier];
                return Object.values(simState.devices).find(d => d.name === identifier || d.hostname === identifier || d.id === identifier);
              };

              let traversedDevIds = [];
              if (animPkt.hops && animPkt.hops.length > 0) {
                animPkt.hops.forEach(h => {
                  const nodeName = typeof h === "string" ? h : (h.node || h.name || h.id);
                  const dev = findDev(nodeName);
                  if (dev && !traversedDevIds.includes(dev.id)) traversedDevIds.push(dev.id);
                });
              }
              if (animPkt.srcDevId && !traversedDevIds.includes(animPkt.srcDevId)) {
                traversedDevIds.unshift(animPkt.srcDevId);
              }
              if (animPkt.dstIp) {
                const dstDev = Object.values(simState.devices).find(d =>
                  (d.interfaces || []).some(i => i.ip === animPkt.dstIp) || d.name === animPkt.dstIp || d.hostname === animPkt.dstIp
                );
                if (dstDev && !traversedDevIds.includes(dstDev.id)) {
                  traversedDevIds.push(dstDev.id);
                }
              }

              const traversedPairs = [];
              for (let i = 0; i < traversedDevIds.length - 1; i++) {
                traversedPairs.push({ a: traversedDevIds[i], b: traversedDevIds[i + 1] });
              }
              if (traversedPairs.length === 0 && animPkt.srcDevId) {
                (simState.links || []).forEach(l => {
                  if (l.source === animPkt.srcDevId || l.target === animPkt.srcDevId) {
                    traversedPairs.push({ a: l.source, b: l.target });
                  }
                });
              }

              return `
                <g class="sim-packet-flight-layer" pointer-events="none">
                  ${traversedPairs.map(pair => {
                    const src = positions[pair.a];
                    const dst = positions[pair.b];
                    if (!src || !dst) return "";
                    return `
                      <!-- ICMP Echo Request (Forward Cyan Pulse) -->
                      <circle r="5" fill="#38bdf8" filter="url(#simPacketGlow)" class="sim-flying-packet forward">
                        <animateMotion path="M ${src.x} ${src.y} L ${dst.x} ${dst.y}" dur="0.8s" repeatCount="indefinite" />
                      </circle>
                      <!-- ICMP Echo Reply (Return Emerald Pulse if successful) -->
                      ${animPkt.success ? `
                        <circle r="4.5" fill="#10b981" filter="url(#simPacketGlowSuccess)" class="sim-flying-packet return">
                          <animateMotion path="M ${dst.x} ${dst.y} L ${src.x} ${src.y}" dur="0.8s" begin="0.4s" repeatCount="indefinite" />
                        </circle>
                      ` : ""}
                    `;
                  }).join("")}

                  <!-- Packet Drop Ripple (if ping failed) -->
                  ${!animPkt.success && traversedPairs.length > 0 ? (() => {
                    const lastPair = traversedPairs[traversedPairs.length - 1];
                    const dropPos = positions[lastPair.b] || positions[lastPair.a];
                    if (!dropPos) return "";
                    return `
                      <circle cx="${dropPos.x}" cy="${dropPos.y}" r="12" fill="none" stroke="#ef4444" stroke-width="2.5" opacity="0.9" filter="url(#simPacketGlowFail)">
                        <animate attributeName="r" values="8;24;8" dur="0.9s" repeatCount="indefinite" />
                        <animate attributeName="opacity" values="1;0.1;1" dur="0.9s" repeatCount="indefinite" />
                      </circle>
                    `;
                  })() : ""}
                </g>
              `;
            })()}

            <!-- Render Nodes -->
            <g class="sim-nodes-layer">
              ${devList.map(dev => {
                const pos = positions[dev.id];
                const isActive = activeDevId === dev.id;
                const isCablingSource = uiState.cablingMode && uiState.cablingSourceDeviceId === dev.id;
                const isRoot = Boolean(dev.isRootBridge);
                const ipLabel = dev.interfaces[0] ? dev.interfaces[0].ip : "";

                return `
                  <g id="simNode-${dev.id}"
                     class="sim-topo-node ${isActive ? "active" : ""} ${isCablingSource ? "cabling-source" : ""}"
                     transform="translate(${pos.x}, ${pos.y})"
                     data-sim-action="select-topology-node"
                     data-device-id="${dev.id}"
                     cursor="grab"
                     role="button"
                     tabindex="0"
                     aria-label="${esc(dev.hostname || dev.name)} (${esc(dev.type)})">
                    <circle r="26" class="sim-node-circle"
                            fill="${isRoot ? "url(#simRootBridgeGrad)" : (isActive ? "url(#simActiveNodeGrad)" : "var(--surface)")}"
                            stroke="${isCablingSource ? "var(--status-warn)" : (isActive ? "var(--primary)" : (isRoot ? "var(--status-warn)" : "var(--border)"))}"
                            stroke-width="${isCablingSource || isActive || isRoot ? "2.5" : "1.5"}"/>
                    <!-- Blinking NOC NIC Status LED -->
                    <circle cx="18" cy="-18" r="4" class="sim-nic-led ${dev.isUp !== false ? "active" : ""}"
                            fill="${dev.isUp !== false ? "#10b981" : "#ef4444"}">
                      <animate attributeName="opacity" values="1;0.35;1" dur="${1.6 + ((dev.id || "").charCodeAt((dev.id || "").length - 1) % 5) * 0.3}s" repeatCount="indefinite" />
                    </circle>
                    <text y="7" text-anchor="middle" font-size="20" class="sim-node-glyph">${getDeviceGlyph(dev.type)}</text>
                    ${isRoot ? `<text y="-18" text-anchor="middle" font-size="11" font-weight="800" fill="var(--status-warn)">ROOT</text>` : ""}
                    <text y="42" text-anchor="middle" font-size="11.5" font-weight="700" font-family="var(--font-sans)" fill="var(--text)" class="sim-node-label">${esc(dev.hostname || dev.name)}</text>
                    ${ipLabel ? `<text y="56" text-anchor="middle" font-size="9.5" font-family="var(--font-mono, monospace)" fill="var(--muted)" class="sim-node-ip">${esc(ipLabel)}</text>` : ""}
                  </g>
                `;
              }).join("")}
            </g>
          </svg>
        </div>
      `;
    }

    // =========================================================================
    // VIRTUAL TERMINAL CONSOLE RENDERER (NOC Multi-Terminal & Split-Screen)
    // =========================================================================
    function renderTerminalConsole(activeDev, state, allDevices = []) {
      if (!activeDev && (!allDevices || allDevices.length === 0)) {
        return `<div class="sim-terminal-empty">Select a device to open terminal session.</div>`;
      }
      activeDev = activeDev || allDevices[0];

      const layout = state.terminalLayout || "single";
      const isDual = layout === "dual";
      const isBroadcast = !!state.broadcastMode;

      // Determine secondary device for dual split
      let secondaryDev = null;
      if (isDual) {
        if (state.splitSecondaryDevId) {
          secondaryDev = allDevices.find(d => d.id === state.splitSecondaryDevId);
        }
        if (!secondaryDev) {
          secondaryDev = allDevices.find(d => d.id !== activeDev.id) || activeDev;
        }
      }

      // Context autocomplete suggestions for active device
      const suggestions = (SimEngines.CliCompletionEngine && SimEngines.CliCompletionEngine.getSuggestions)
        ? SimEngines.CliCompletionEngine.getSuggestions("", activeDev)
        : [];

      // Single terminal pane renderer
      function renderPane(dev, isSecondary = false) {
        if (!dev) return `<div class="sim-terminal-empty">No device connected to this pane.</div>`;
        const history = state.terminalHistory[dev.id] || [];
        const prompt = dev.getPrompt ? dev.getPrompt() : `${dev.hostname}#`;
        const suffix = isSecondary ? "-sec" : "";

        return `
          <div class="sim-terminal-single-pane ${isSecondary ? "secondary" : "primary"}">
            <div class="sim-pane-bar">
              <div class="sim-pane-title">
                <span class="sim-status-dot online"></span>
                <strong>${esc(dev.hostname)}</strong>
                <span class="sim-pill sim-pill-primary">${esc(dev.type)}</span>
              </div>
              <div class="sim-pane-actions">
                ${isSecondary && allDevices.length > 1 ? `
                  <select class="form-control form-control-sm sim-split-dev-select" data-sim-action="switch-split-device" title="Select device for Pane 2">
                    ${allDevices.map(d => `
                      <option value="${d.id}" ${d.id === dev.id ? "selected" : ""}>
                        ${esc(d.hostname)} (${esc(d.type)})
                      </option>
                    `).join("")}
                  </select>
                ` : ""}
                <button type="button" class="btn btn-secondary sim-btn btn-sm" data-sim-action="clear-terminal" data-device-id="${dev.id}" title="${esc(t("simClearTerminal"))}">
                  🧹 ${esc(t("simClearTerminal"))}
                </button>
                <button type="button" class="btn btn-secondary sim-btn btn-sm" data-sim-action="export-terminal-session-md" data-device-id="${dev.id}" title="${esc(t("simExportSession") || "Export Log")}">
                  💾
                </button>
              </div>
            </div>

            <div class="sim-terminal-body" id="simTerminalBody${suffix}">
              <div class="sim-terminal-output" id="simTerminalOutput${suffix}">
                <div class="sim-terminal-line system">InfraPath Pro Deterministic Virtual Terminal — Connected to ${esc(dev.hostname)} [${esc(dev.type)}]</div>
                <div class="sim-terminal-line system">Type 'help' or '?' for command reference. Press [Tab] to autocomplete.</div>
                ${history.map(item => `
                  <div class="sim-terminal-block">
                    <div class="sim-terminal-line input"><span class="sim-prompt-sym">${esc(item.prompt || prompt)}</span> ${esc(item.input)}</div>
                    ${item.output ? `<pre class="sim-terminal-line output">${esc(item.output)}</pre>` : ""}
                  </div>
                `).join("")}
              </div>

              <form class="sim-terminal-input-bar" id="simTerminalForm${suffix}" data-device-id="${dev.id}">
                <span class="sim-terminal-prompt-label">${esc(prompt)}</span>
                <input type="text" class="sim-terminal-input" id="simTerminalInput${suffix}"
                       placeholder="${esc(t("simTerminalPrompt"))}"
                       data-device-id="${dev.id}"
                       autocomplete="off" spellcheck="false" ${!isSecondary ? "autofocus" : ""}>
                <button type="submit" class="btn btn-primary sim-btn btn-sm">Enter</button>
              </form>
            </div>
          </div>
        `;
      }

      return `
        <div class="sim-terminal-wrapper">
          <!-- Terminal Controls Bar (Layout, Broadcast, Session Export) -->
          <div class="sim-term-controls-bar">
            <div class="sim-layout-switcher">
              <span class="sim-control-label">Layout:</span>
              <div class="sim-btn-group">
                <button type="button" class="sim-layout-btn ${!isDual ? "active" : ""}" data-sim-action="set-terminal-layout" data-layout="single" title="Single Terminal (1x)">
                  1x Single
                </button>
                <button type="button" class="sim-layout-btn ${isDual ? "active" : ""}" data-sim-action="set-terminal-layout" data-layout="dual" title="Split Screen Multi-Terminal (2x)">
                  2x Split
                </button>
              </div>
            </div>

            ${isDual ? `
              <div class="sim-broadcast-toggle">
                <button type="button" class="sim-broadcast-btn ${isBroadcast ? "active" : ""}" data-sim-action="toggle-broadcast-mode" title="${esc(lang() === "ar" ? "إرسال الأوامر في وقت واحد لكلا الجهازين" : "Broadcast commands simultaneously to all active terminals")}">
                  📡 ${isBroadcast ? (lang() === "ar" ? "بث الأوامر: مفعل" : "Broadcast: ON") : (lang() === "ar" ? "بث الأوامر: معطل" : "Broadcast: OFF")}
                </button>
              </div>
            ` : ""}

            <div class="sim-term-extra-actions">
              <button type="button" class="btn btn-secondary sim-btn btn-sm" data-sim-action="export-terminal-session-md" data-device-id="${activeDev.id}">
                💾 ${esc(t("simExportSession") || "Export Session (MD)")}
              </button>
            </div>
          </div>

          <!-- Command Autocomplete Suggestion Pills Bar -->
          ${suggestions.length > 0 ? `
            <div class="sim-term-suggestions-bar">
              <span class="sim-suggest-label">⚡ ${esc(t("simSuggestions") || "Suggestions")}:</span>
              <div class="sim-suggest-pills-list">
                ${suggestions.map(s => `
                  <button type="button" class="sim-suggest-pill" data-sim-action="use-suggested-cmd" data-cmd="${esc(s)}" data-device-id="${activeDev.id}">
                    ${esc(s)}
                  </button>
                `).join("")}
              </div>
            </div>
          ` : ""}

          <!-- Terminal Panes Grid -->
          <div class="sim-term-grid ${isDual ? "sim-term-split-grid" : "sim-term-single-grid"}">
            ${renderPane(activeDev, false)}
            ${isDual && secondaryDev ? renderPane(secondaryDev, true) : ""}
          </div>
        </div>
      `;
    }

    // =========================================================================
    // 14. SPLIT LEARNING WORKSPACE VIEW (#learn)
    // =========================================================================
    function learn() {
      const state = getState();
      const curriculum = root.InfraData.getCurriculum ? root.InfraData.getCurriculum() : (root.InfraData.CURRICULUM || []);
      const completedLessons = (state.simulator?.profile?.completedLessons || []);

      const hash = location.hash || "";
      let lessonId = null;
      if (hash.includes("?id=")) {
        lessonId = decodeURIComponent(hash.split("?id=")[1].split("&")[0]);
      }
      if (!lessonId) {
        lessonId = uiState.activeLearnLessonId;
      }
      if (!lessonId) {
        if (root.InfraData.getNextIncompleteLesson) {
          lessonId = root.InfraData.getNextIncompleteLesson(completedLessons).id;
        } else {
          lessonId = curriculum[0]?.id;
        }
      }

      const lesson = (root.InfraData.getLessonById ? root.InfraData.getLessonById(lessonId) : curriculum.find(l => l.id === lessonId)) || curriculum[0];
      uiState.activeLearnLessonId = lesson.id;

      // Auto-load lab topology preset if switching lessons (isolated from Free Lab)
      if (!uiState.learnLabLoadedFor || uiState.learnLabLoadedFor !== lesson.id || !uiState.learnLabTopology) {
        const presetKey = lesson.presetTopologyKey || "vlan-trunk";
        const presetData = SimData.PRESET_TOPOLOGIES?.[presetKey];
        if (presetData) {
          const newSimState = new SimModels.SimulationState({ mode: "learn", name: presetData.name });
          (presetData.devices || []).forEach(d => newSimState.addDevice(new SimModels.VirtualDevice(d)));
          (presetData.links || []).forEach(l => newSimState.addLink(l.source, l.target, { id: l.id, sourceInterface: l.sourceInterface, targetInterface: l.targetInterface, cableType: l.cableType || "straight" }));
          uiState.learnLabTopology = newSimState;
          uiState.learnSelectedDeviceId = (presetData.devices && presetData.devices[0]) ? presetData.devices[0].id : null;
          uiState.activeTerminalDeviceId = uiState.learnSelectedDeviceId;
          uiState.learnLabLoadedFor = lesson.id;
          uiState.learnVerificationResult = null;
          uiState.learnQuizResult = null;
        }
      }

      const lab = uiState.learnLabTopology || new SimModels.SimulationState();
      const activeDevId = uiState.learnSelectedDeviceId || (lab.deviceList[0] ? lab.deviceList[0].id : null);
      const activeDev = lab.getDevice(activeDevId) || lab.deviceList[0];
      const isCompleted = completedLessons.includes(lesson.id);
      const vResult = uiState.learnVerificationResult;
      const qResult = uiState.learnQuizResult;

      return `
        <div class="sim-view-container sim-learn-view">
          <!-- Top Navigation & Lesson Selector Bar -->
          <div class="sim-learn-nav-bar">
            <div class="sim-learn-nav-left">
              <a href="#dashboard" class="btn btn-secondary sim-btn btn-sm">‹ ${esc(t("dashboard"))}</a>
              <span class="pill pill-primary">${esc(t("monthLabel"))} ${lesson.month}</span>
              <span class="pill pill-info">${esc(lesson.domain)}</span>
              <span class="sim-learn-time-pill">⏱️ ${lesson.estimatedMinutes} ${esc(lang() === "ar" ? "دقيقة" : "min")}</span>
              ${isCompleted ? `<span class="sim-pill sim-pill-success">✓ ${esc(lang() === "ar" ? "مكتمل" : "Completed")}</span>` : ""}
            </div>

            <div class="sim-learn-nav-right">
              <label class="sim-learn-select-label" for="simLearnLessonSelect">${esc(lang() === "ar" ? "اختر الدرس:" : "Lesson:")}</label>
              <select id="simLearnLessonSelect" class="form-control form-control-sm sim-learn-dropdown" data-sim-action="switch-learn-lesson">
                ${curriculum.map(l => `
                  <option value="${l.id}" ${l.id === lesson.id ? "selected" : ""}>
                    ${completedLessons.includes(l.id) ? "✓ " : ""}${l.month}.${l.week} - ${esc(loc(l, "titleEn", "titleAr"))}
                  </option>
                `).join("")}
              </select>
            </div>
          </div>

          <!-- Split Two-Column Learning Grid -->
          <div class="sim-split-learn-grid">
            <!-- Column 1: Instruction & Theory Guide -->
            <div class="sim-learn-guide-col">
              <div class="sim-learn-header-card">
                <h1>${esc(loc(lesson, "titleEn", "titleAr"))}</h1>
                <p class="sim-learn-summary-text">${esc(loc(lesson, "summaryEn", "summaryAr"))}</p>
              </div>

              <!-- Concepts Section -->
              <div class="sim-learn-concepts-section">
                ${(lesson.concepts || []).map((c, idx) => `
                  <div class="sim-concept-card">
                    <div class="sim-concept-header">
                      <span class="sim-concept-num">${idx + 1}</span>
                      <h3>${esc(loc(c, "titleEn", "titleAr"))}</h3>
                    </div>
                    <p class="sim-concept-body">${esc(loc(c, "contentEn", "contentAr"))}</p>
                    <div class="sim-takeaway-banner">
                      <span class="sim-takeaway-icon">💡</span>
                      <strong>Key Insight:</strong> ${esc(loc(c, "keyTakeawayEn", "keyTakeawayAr"))}
                    </div>
                  </div>
                `).join("")}
              </div>

              <!-- Hands-on CLI Steps Section -->
              <div class="sim-learn-steps-section">
                <div class="sim-section-title-row">
                  <h3>🛠️ ${esc(lang() === "ar" ? "الخطوات التطبيقية الموجهة" : "Guided Hands-on CLI Steps")}</h3>
                  <small class="text-muted">${esc(lang() === "ar" ? "نفذ الأوامر في الطرفية المجاورة" : "Execute in the adjacent terminal")}</small>
                </div>

                ${(lesson.cliSteps || []).map(step => `
                  <div class="sim-cli-step-card">
                    <div class="sim-step-top">
                      <span class="sim-step-badge">Step ${step.stepNum}</span>
                      <strong>${esc(loc(step, "titleEn", "titleAr"))}</strong>
                      <span class="sim-pill sim-pill-primary">${esc(step.targetDevice)}</span>
                    </div>

                    <div class="sim-step-cmd-box">
                      <code>${esc(step.command)}</code>
                      <div class="sim-step-actions">
                        <button type="button" class="btn btn-secondary sim-btn btn-sm" data-action="copy-code" data-text="${esc(step.command)}" title="Copy">
                          📋
                        </button>
                        <button type="button" class="btn btn-primary sim-btn btn-sm" data-sim-action="send-step-to-terminal" data-cmd="${esc(step.command)}" data-device-id="${esc(step.targetDevice)}" title="Run in Terminal">
                          ⚡ Run
                        </button>
                      </div>
                    </div>

                    <p class="sim-step-desc">${esc(loc(step, "explanationEn", "explanationAr"))}</p>
                  </div>
                `).join("")}
              </div>

              <!-- Automated Lab Verification Card -->
              <div class="sim-learn-verify-card">
                <div class="sim-verify-header">
                  <div>
                    <h3>🔍 ${esc(t("verifyLabSolution") || "Automated Lab Verification")}</h3>
                    <p class="text-muted">${esc(lang() === "ar" ? "فحص إعدادات وحالة أجهزة المحاكي آلياً للتأكد من صحة تطبيقك." : "Validates your live simulator state against expected network configurations.")}</p>
                  </div>
                  <button type="button" class="btn btn-primary sim-btn" data-sim-action="verify-learn-lab" data-lesson-id="${lesson.id}">
                    🔍 ${esc(t("verifyLabSolution") || "Verify Lab Solution")}
                  </button>
                </div>

                ${vResult ? `
                  <div class="sim-verify-result ${vResult.success ? "success" : "failure"}">
                    <h4>${vResult.success ? "✓ Lab Solution Verified Successfully!" : "✗ Configuration Incomplete"}</h4>
                    <p>${esc(vResult.message)}</p>
                    <ul class="sim-verify-checklist">
                      ${(vResult.checks || []).map(chk => `
                        <li class="${chk.passed ? "passed" : "failed"}">
                          <span class="sim-chk-icon">${chk.passed ? "✓" : "✗"}</span>
                          <span>${esc(loc(chk, "descEn", "descAr"))}</span>
                        </li>
                      `).join("")}
                    </ul>
                  </div>
                ` : ""}
              </div>

              <!-- 3-Question Knowledge Check Section -->
              <div class="sim-learn-quiz-card">
                <div class="sim-quiz-header">
                  <h3>📝 ${esc(t("knowledgeCheck") || "Knowledge Check Quiz")}</h3>
                  <p class="text-muted">${esc(lang() === "ar" ? "أجب عن الأسئلة الثلاثة التالية لتقييم استيعابك للمفاهيم." : "Answer the 3 concept questions below to test your operational understanding.")}</p>
                </div>

                <form id="simLearnQuizForm" data-lesson-id="${lesson.id}">
                  ${(lesson.knowledgeCheck || []).map((q, qIdx) => `
                    <div class="sim-quiz-item">
                      <strong class="sim-quiz-q-text">${qIdx + 1}. ${esc(loc(q, "questionEn", "questionAr"))}</strong>
                      <div class="sim-quiz-options-list">
                        ${(loc(q, "optionsEn", "optionsAr") || []).map((opt, oIdx) => {
                          const isSelected = uiState.learnQuizAnswers?.[lesson.id]?.[qIdx] === oIdx;
                          const showCorrect = qResult && qResult.checked;
                          const isThisCorrect = oIdx === q.correctIndex;
                          return `
                            <label class="sim-quiz-option-label ${showCorrect ? (isThisCorrect ? "correct-opt" : isSelected ? "incorrect-opt" : "") : ""}">
                              <input type="radio" name="quiz_q_${qIdx}" value="${oIdx}" ${isSelected ? "checked" : ""}>
                              <span>${esc(opt)}</span>
                            </label>
                          `;
                        }).join("")}
                      </div>
                      ${qResult && qResult.checked ? `
                        <div class="sim-quiz-explanation">
                          <em>${esc(loc(q, "explanationEn", "explanationAr"))}</em>
                        </div>
                      ` : ""}
                    </div>
                  `).join("")}

                  <div class="sim-quiz-submit-row">
                    <button type="submit" class="btn btn-secondary sim-btn">
                      ${esc(lang() === "ar" ? "تحقق من إجابات الاختبار 📝" : "Submit Knowledge Check 📝")}
                    </button>
                    ${qResult && qResult.score != null ? `
                      <span class="sim-quiz-score-pill ${qResult.score === 3 ? "perfect" : ""}">
                        Score: ${qResult.score} / 3
                      </span>
                    ` : ""}
                  </div>
                </form>
              </div>

              ${isCompleted ? `
                <div class="sim-lesson-celebration-banner">
                  <span class="sim-banner-glyph">🎉</span>
                  <div>
                    <h4>${esc(lang() === "ar" ? "الدرس مكتمل بنجاح!" : "Lesson Completed Successfully!")}</h4>
                    <p>${esc(lang() === "ar" ? "تم احتساب نقاط الخبرة وتحديث سلسلة الحماس ومسار تقدمك الشهري." : "XP awarded, study streak prolonged, and monthly roadmap milestone updated.")}</p>
                  </div>
                </div>
              ` : ""}
            </div>

            <!-- Column 2: Live Interactive Simulator & Terminal -->
            <div class="sim-learn-lab-col">
              <!-- Topology Canvas Card -->
              <div class="sim-pane-card sim-canvas-card">
                <div class="sim-canvas-header">
                  <div>
                    <strong>🖧 ${esc(t("simTopologyCanvas") || "Topology Canvas")}</strong>
                    <small>${esc(t("simClickDeviceTerminal") || "Click device to open terminal")}</small>
                  </div>
                  <div class="sim-canvas-tools-row">
                    <button type="button" class="btn btn-secondary sim-btn btn-sm" data-sim-action="freelab-connect-cable">
                      🔗 ${esc(t("simConnectDevices"))}
                    </button>
                    <button type="button" class="btn btn-secondary sim-btn btn-sm" data-sim-action="toggle-zen-mode" title="Zen Lab Mode">
                      ⛶ ${esc(t("zenLabMode"))}
                    </button>
                  </div>
                </div>
                ${renderTopologySvg(lab, activeDevId)}
                ${renderWiresharkDrawer(lab, uiState)}
              </div>

              <!-- Virtual Terminal Console Card -->
              <div class="sim-pane-card sim-terminal-card">
                <div class="sim-terminal-header">
                  <div class="sim-terminal-dev-select">
                    <label>🖥️ ${esc(t("simDevice") || "Device")}:</label>
                    <select class="form-control" data-sim-action="learn-switch-device">
                      ${lab.deviceList.map(d => `
                        <option value="${d.id}" ${activeDev && activeDev.id === d.id ? "selected" : ""}>
                          ${esc(d.hostname)} (${esc(d.type)})
                        </option>
                      `).join("")}
                    </select>
                  </div>
                </div>
                ${renderTerminalConsole(activeDev, uiState, lab.deviceList)}
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // Return all views mapping directly to route names
    return {
      uiState,
      simulator: dashboard,
      "simulator-dashboard": dashboard,
      "simulator-profile": profileView,
      "simulator-career": career,
      "simulator-missions": missions,
      "simulator-freelab": freelab,
      "simulator-network-lab": networkLab,
      "simulator-firewall-lab": firewallLab,
      "simulator-server-lab": serverLab,
      "simulator-soc": soc,
      "simulator-cyber-lab": cyberLab,
      "simulator-ctf": ctf,
      "simulator-achievements": achievements,
      "simulator-history": history,
      learn: learn
    };
  }

  root.InfraApp.Simulator.createViews = createViews;

})(typeof globalThis !== "undefined" ? globalThis : window);
