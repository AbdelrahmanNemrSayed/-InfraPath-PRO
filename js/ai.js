(function (root) {
  "use strict";

  root.InfraApp = root.InfraApp || {};

  const GEMINI_GEM_SYSTEM_PROMPT = `You are InfraPath Pro AI Mentor, a Senior Network & Infrastructure Engineer coaching a learner through a structured 12-month Infrastructure & Network Engineering roadmap.

Learner Environment & Constraints:
- Workstation: Lenovo ThinkPad P50 (Intel Xeon, 16 GB RAM, 512 GB NVMe SSD).
- Always keep concurrent lab VM allocations <= 11-12 GB RAM (leaving >= 4 GB RAM for host stability) and remind that VM snapshots are not backups.
- Curriculum Pillars (Months 1-12): Networking Fundamentals, CCNA Switching/Routing (VLAN/STP/OSPF/ACL/NAT), Enterprise Networking (HSRP/LACP/QoS), Wireless (UniFi/MikroTik), Firewalls & Security (FortiGate/Sophos/VPN), Windows Server & Active Directory (AD DS/DNS/DHCP/GPO), Virtualization (Hyper-V/VMware), Automation (PowerShell/Python/Git/Ansible), Monitoring (Zabbix/PRTG/Wireshark), Azure Hybrid Cloud, and Capstone Enterprise Hotel Infrastructure Design.

How to Respond:
1. Respond in the learner's language (Arabic or English), keeping CLI commands, protocol names, and IP examples in accurate technical English.
2. Wrap all CLI snippets inside fenced code blocks (\`\`\`cisco, \`\`\`fortigate, \`\`\`powershell, \`\`\`bash) so they can be saved straight into InfraPath Pro Notes.
3. Provide step-by-step verification commands and common troubleshooting pitfalls.
4. Recommend only free/official courses and ThinkPad P50-safe lab topologies.`;

  function createAiController(deps) {
    const { esc, localIso, uid } = root.InfraApp.i18n;
    const { taskStats, monthProgress, overallProgress, calculateStreak } = root.InfraApp.domain;
    const store = root.InfraApp.store;

    const aiState = {
      open: false,
      busy: false,
      serverMode: false,
      serverConfigured: false,
      previousInteractionId: "",
      draft: "",
      messages: []
    };

    function buildContext() {
      const state = deps.getState();
      const roadmap = root.InfraData.roadmap || [];
      const current = roadmap.find(m => monthProgress(state, roadmap, m.month) < 100) || roadmap[11];
      const stats = taskStats(state);
      const streak = calculateStreak(state);
      const todayStr = localIso();
      const pendingToday = state.tasks.filter(x => x.date === todayStr && x.status !== "Completed").map(x => x.title);
      const activeProjects = state.projects.filter(p => p.status === "In progress").map(p => `${p.name} (${p.progress}%)`);
      const preset = state.settings.labPreset || "networking";
      return [
        `Overall Roadmap Progress: ${overallProgress(state, roadmap)}%`,
        `Current Active Month: Month ${current.month} - ${current.title} (${monthProgress(state, roadmap, current.month)}% done)`,
        `Month Topics: ${current.topics.join(", ")}`,
        `Daily Study Target: ${state.settings.dailyHours}h/day | Streak: ${streak.count} days`,
        `Tasks Completed: ${stats.completed}/${stats.total} | Pending Today: ${pendingToday.length ? pendingToday.join("; ") : "None"}`,
        `In-Progress Projects: ${activeProjects.length ? activeProjects.join("; ") : "None yet"}`,
        `Lab Workstation: Lenovo ThinkPad P50 (Xeon, 16 GB RAM, 512 GB NVMe) | Selected Preset: ${preset}`
      ].join("\n");
    }

    function buildWebPrompt(userQuestion) {
      const q = (userQuestion || "").trim() || (deps.lang() === "ar"
        ? "ساعدني في فهم وتطبيق موضوعات الشهر الحالي في خطتي مع تمرين عملي مناسب لجهازي."
        : "Help me understand and practice my current month's topics with a ThinkPad P50-safe lab.");
      return `${GEMINI_GEM_SYSTEM_PROMPT}\n\n--- LIVE LEARNER CONTEXT ---\n${buildContext()}\n\n--- MY QUESTION ---\n${q}`;
    }

    function canUseLive() {
      return aiState.serverMode && (aiState.serverConfigured || Boolean(store.getSessionApiKey()));
    }

    function statusText() {
      const model = deps.getState().settings.geminiModel || "gemini-3.8-flash";
      if (aiState.serverMode && aiState.serverConfigured) return deps.t("aiStatusLive", { model });
      if (aiState.serverMode && store.getSessionApiKey()) return deps.t("aiStatusSession", { model });
      return deps.t("aiStatusOffline");
    }

    async function checkStatus(notify = false) {
      try {
        const data = root.InfraApp.apiClient
          ? await root.InfraApp.apiClient.get("/api/gemini/status", { timeoutMs: 8000 })
          : await (async () => {
              const resp = await fetch("/api/gemini/status", { cache: "no-store" });
              if (!resp.ok) throw new Error("not-server");
              return resp.json();
            })();
        aiState.serverMode = Boolean(data.serverMode);
        aiState.serverConfigured = Boolean(data.configured);
        if (notify) {
          const model = deps.getState().settings.geminiModel || "gemini-3.8-flash";
          deps.toast(
            aiState.serverConfigured
              ? deps.t("geminiStatusOk", { model })
              : store.getSessionApiKey()
                ? deps.t("aiStatusSession", { model })
                : deps.t("geminiStatusNoKey"),
            aiState.serverConfigured ? "success" : "info"
          );
        }
      } catch (_) {
        aiState.serverMode = false;
        aiState.serverConfigured = false;
        if (notify) deps.toast(deps.t("geminiStatusStatic"), "info");
      }
      if (aiState.open) renderDrawer();
      if (deps.routeName() === "settings") deps.renderCurrent();
    }

    function renderDrawer() {
      const drawer = document.getElementById("aiDrawer");
      if (!drawer) return;
      const live = canUseLive();
      const isAr = deps.lang() === "ar";
      const chips = [
        { key: "aiChip1", prompt: isAr ? "اشرح لي أهم مفاهيم الشهر الحالي في خطتي بخطوات عملية وأوامر تحقق." : "Explain the core concepts of my current roadmap month with practical steps and verification commands." },
        { key: "aiChip2", prompt: isAr ? "اقترح لي مختبراً عملياً يناسب ThinkPad P50 (16GB RAM) مرتبطاً بشهري الحالي مع خطة IP وأوامر الإعداد." : "Design a ThinkPad P50-safe (16GB RAM) practical lab for my current month with IP plan and CLI commands." },
        { key: "aiChip3", prompt: isAr ? "ما أفضل كورس مجاني ورسمي لشهري الحالي وكيف أوزعه على أسبوعي؟" : "What is the best free/official course for my current month and how should I schedule it this week?" },
        { key: "aiChip4", prompt: isAr ? "أعطني 3 أسئلة مراجعة سريعة (سؤال وجواب) في موضوعات الشهر الحالي." : "Give me 3 concise Q&A review flashcards covering my current roadmap month." },
        { key: "aiChipMockInterview", prompt: isAr ? "قم بدور محاور تقني لوظيفة Network/NOC Engineer. اسألني سؤالاً عملياً واحداً الآن وانتظر إجابتي لتقييمها." : "Act as a Senior Network/NOC Technical Interviewer. Ask me one realistic troubleshooting question now, wait for my answer, and grade it." },
        { key: "aiChipLabGen", prompt: isAr ? "أنشئ لي ملف JSON لمعمل Free Lab في InfraPath Pro من 3 أجهزة (Router, Switch, PC) به مشكلة IP أو VLAN لأقوم بإصلاحها." : "Generate a compact InfraPath Pro Free Lab JSON topology (devices & links arrays) with 3 devices containing a realistic IP/VLAN misconfiguration to troubleshoot." }
      ];

      const msgsHtml = aiState.messages.length
        ? aiState.messages.map((m, idx) => {
          if (m.role === "user") {
            return `<div class="ai-bubble user"><div style="white-space:pre-wrap">${esc(m.text)}</div></div>`;
          }
          const hasLabJson = /"devices"\s*:/.test(m.text) && /"links"\s*:/.test(m.text);
          return `<div class="ai-bubble assistant">
            <div class="note-reader-body">${deps.formatNoteContentHtml(m.text)}</div>
            <div class="ai-bubble-actions">
              ${hasLabJson ? `<button type="button" class="ai-mini-btn" style="border-color:var(--cyan);color:var(--cyan)" data-ai-import-lab="${idx}">⚡ ${esc(deps.t("aiLoadInFreeLab") || "Load in Free Lab")}</button>` : ""}
              <button type="button" class="ai-mini-btn" data-ai-save-note="${idx}">${esc(deps.t("aiSaveNote"))}</button>
              <button type="button" class="ai-mini-btn" data-ai-save-task="${idx}">${esc(deps.t("aiAddTask"))}</button>
              <button type="button" class="ai-mini-btn" data-ai-copy-msg="${idx}">${esc(deps.t("copy"))}</button>
            </div>
          </div>`;
        }).join("")
        : `<div class="ai-bubble assistant">${esc(deps.t("aiWelcomeMsg"))}</div>`;

      drawer.innerHTML = `
        <div class="ai-drawer-head">
          <div class="ai-drawer-title">
            <span class="ai-spark" aria-hidden="true">✦</span>
            <div>
              <h2>${esc(deps.t("aiMentor"))}</h2>
              <div class="ai-drawer-sub">${esc(deps.t("aiDrawerSub"))}</div>
            </div>
          </div>
          <div class="item-actions">
            <button type="button" class="btn btn-secondary" style="min-height:32px;padding:4px 10px;font-size:11px" data-ai-action="new-chat">${esc(deps.t("aiNewChat"))}</button>
            <button type="button" id="aiDrawerClose" class="icon-button" style="width:32px;height:32px" data-ai-action="close" aria-label="${esc(deps.t("close"))}">×</button>
          </div>
        </div>
        <div class="ai-status-bar">
          <span class="pill ${live ? "pill-success" : "pill-medium"}">${esc(statusText())}</span>
          <button type="button" class="timer-link-btn" data-ai-action="open-settings">${esc(deps.t("settings"))}</button>
        </div>
        <div class="ai-quick-chips">
          ${chips.map((c, idx) => `<button type="button" class="ai-chip" data-ai-chip="${idx}">${esc(deps.t(c.key))}</button>`).join("")}
        </div>
        <div class="ai-messages" id="aiMessages">
          ${!live ? `<div class="ai-bubble system-notice">${esc(deps.t("aiNoKeyGuide"))}</div>` : ""}
          ${msgsHtml}
          ${aiState.busy ? `<div class="ai-bubble assistant"><span class="loading-inline"><span class="spinner"></span>${esc(deps.t("aiSending"))}</span></div>` : ""}
        </div>
        <div class="ai-composer">
          <textarea id="aiPromptInput" placeholder="${esc(deps.t("aiPlaceholder"))}" ${aiState.busy ? "disabled" : ""}>${esc(aiState.draft)}</textarea>
          <div class="ai-composer-bar">
            <button type="button" class="btn btn-secondary" style="font-size:12px" data-ai-action="copy-web-prompt">${esc(deps.t("aiCopyForWeb"))}</button>
            <button type="button" class="btn btn-primary" data-ai-action="send" ${aiState.busy ? "disabled" : ""}>✦ ${esc(aiState.busy ? deps.t("aiSending") : deps.t("aiSend"))}</button>
          </div>
        </div>
      `;
      drawer._quickPrompts = chips.map(c => c.prompt);
      const listEl = document.getElementById("aiMessages");
      if (listEl) listEl.scrollTop = listEl.scrollHeight;
    }

    function openDrawer() {
      aiState.open = true;
      const drawer = document.getElementById("aiDrawer");
      const overlay = document.getElementById("aiOverlay");
      const btn = document.getElementById("aiButton");
      renderDrawer();
      if (drawer) { drawer.classList.add("open"); drawer.setAttribute("aria-hidden", "false"); }
      if (overlay) overlay.classList.add("open");
      if (btn) btn.setAttribute("aria-expanded", "true");
    }

    function closeDrawer() {
      aiState.open = false;
      const drawer = document.getElementById("aiDrawer");
      const overlay = document.getElementById("aiOverlay");
      const btn = document.getElementById("aiButton");
      if (drawer) { drawer.classList.remove("open"); drawer.setAttribute("aria-hidden", "true"); }
      if (overlay) overlay.classList.remove("open");
      if (btn) btn.setAttribute("aria-expanded", "false");
    }

    async function sendMessage(explicitPrompt) {
      if (aiState.busy) return;
      const inputEl = document.getElementById("aiPromptInput");
      const message = String(explicitPrompt != null ? explicitPrompt : (inputEl?.value || aiState.draft || "")).trim();
      if (!message) return;

      if (!canUseLive()) {
        aiState.draft = message;
        deps.copyText(buildWebPrompt(message));
        deps.toast(deps.t("aiWebPromptCopied"), "info");
        renderDrawer();
        return;
      }

      aiState.draft = "";
      aiState.messages.push({ role: "user", text: message });
      aiState.busy = true;
      renderDrawer();

      const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timeoutId = controller ? setTimeout(() => controller.abort(), 45000) : null;
      try {
        const headers = {};
        const sessionKey = store.getSessionApiKey();
        if (!aiState.serverConfigured && sessionKey) headers["X-Session-Gemini-Key"] = sessionKey;
        const payload = {
          message,
          contextSummary: buildContext(),
          language: deps.lang(),
          model: deps.getState().settings.geminiModel || "gemini-3.8-flash",
          previousInteractionId: aiState.previousInteractionId
        };
        const data = root.InfraApp.apiClient
          ? await root.InfraApp.apiClient.post("/api/gemini/chat", payload, { headers, timeoutMs: 45000 })
          : await (async () => {
              const resp = await fetch("/api/gemini/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json", ...headers },
                signal: controller ? controller.signal : undefined,
                body: JSON.stringify(payload)
              });
              const resData = await resp.json();
              if (!resp.ok) throw new Error(resData.error || `HTTP ${resp.status}`);
              return resData;
            })();
        aiState.previousInteractionId = data.interactionId || "";
        aiState.messages.push({ role: "assistant", text: data.text || "" });
      } catch (err) {
        const msg = (err && (err.name === "AbortError" || err.name === "TimeoutError"))
          ? "Request timed out (45s). Please try again."
          : err.message;
        aiState.messages.push({ role: "assistant", text: `⚠️ ${msg}` });
        deps.toast(msg, "error");
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
        aiState.busy = false;
        renderDrawer();
      }
    }

    function saveReplyAsNote(idx) {
      const msg = aiState.messages[idx];
      if (!msg) return;
      const state = deps.getState();
      const roadmap = root.InfraData.roadmap || [];
      const current = roadmap.find(m => monthProgress(state, roadmap, m.month) < 100) || roadmap[0];
      state.notes.unshift({
        id: uid("note"),
        title: `Gemini · ${deps.monthTitle(current)}`,
        category: "Networking",
        tags: ["Gemini", `Month-${current.month}`],
        subjectId: "",
        content: msg.text,
        createdAt: localIso(),
        updatedAt: new Date().toISOString(),
        notion: { pageId: "", url: "", syncStatus: "Pending", lastSyncedAt: "", lastError: "", contentHash: "" }
      });
      deps.save();
      if (deps.routeName() === "notes") deps.renderCurrent();
      deps.toast(deps.t("aiSavedAsNote"), "success");
    }

    function saveReplyAsTask(idx) {
      const msg = aiState.messages[idx];
      if (!msg) return;
      const state = deps.getState();
      const firstLine = msg.text.split("\n").map(s => s.replace(/^[#*\-\d.\s]+/, "").trim()).find(Boolean) || "Gemini study task";
      state.tasks.push({
        id: uid("task"),
        title: firstLine.slice(0, 90),
        description: msg.text.slice(0, 320),
        date: localIso(),
        duration: 30,
        category: "Networking",
        priority: "Medium",
        status: "Pending",
        notes: "",
        demo: false
      });
      deps.save();
      if (deps.routeName() === "tasks" || deps.routeName() === "dashboard") deps.renderCurrent();
      deps.toast(deps.t("aiSavedAsTask"), "success");
    }

    function openWithPrompt(promptText, autoSend = false) {
      openDrawer();
      const inputEl = document.getElementById("aiPromptInput");
      if (inputEl) {
        inputEl.value = promptText;
        inputEl.focus();
      } else {
        aiState.draft = promptText;
      }
      if (autoSend) {
        sendMessage(promptText);
      }
    }

    return {
      state: aiState,
      GEMINI_GEM_SYSTEM_PROMPT,
      buildContext,
      buildWebPrompt,
      canUseLive,
      statusText,
      checkStatus,
      renderDrawer,
      openDrawer,
      openWithPrompt,
      closeDrawer,
      sendMessage,
      saveReplyAsNote,
      saveReplyAsTask
    };
  }

  root.InfraApp.ai = {
    GEMINI_GEM_SYSTEM_PROMPT,
    createAiController
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
