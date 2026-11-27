(function (root) {
  "use strict";

  root.InfraApp = root.InfraApp || {};

  function createNotionController(ctx) {
    const domain = root.InfraApp.domain;
    const { uid } = root.InfraApp.i18n;

    const runtime = {
      serverMode: false,
      oauthConfigured: false,
      connected: false,
      structureReady: false,
      apiVersion: "2026-03-11",
      redirectUri: "http://127.0.0.1:4173/api/notion/oauth/callback",
      workspaceName: "",
      workspaceId: "",
      parentPageId: "",
      parentPageTitle: "",
      availablePages: [],
      loadingPages: false,
      busy: false,
      busyTarget: "",
      lastError: ""
    };

    function subjectHash(subject) {
      return domain.computeContentHash({
        name: subject.name,
        category: subject.category,
        description: subject.description,
        objectives: subject.objectives,
        technicalExplanations: subject.technicalExplanations,
        codeExamples: subject.codeExamples,
        practicalExercises: subject.practicalExercises,
        takeaways: subject.takeaways,
        questions: subject.questions,
        resources: subject.resources,
        tags: subject.tags,
        status: subject.status,
        priority: subject.priority,
        progress: subject.progress
      });
    }

    function noteHash(note) {
      return domain.computeContentHash({
        title: note.title,
        category: note.category,
        subjectId: note.subjectId || "",
        tags: note.tags || [],
        content: note.content || ""
      });
    }

    function recordHistory(type, target, status, message) {
      const state = ctx.getState();
      if (!state.notion) return;
      state.notion.history = state.notion.history || [];
      state.notion.history.unshift({
        id: uid("sync"),
        timestamp: new Date().toISOString(),
        type,
        target: String(target || "").slice(0, 200),
        status: status === "Synced" ? "Synced" : "Failed",
        message: String(message || "").slice(0, 300)
      });
      state.notion.history = state.notion.history.slice(0, 50);
    }

    function applyServerStatusToState(data) {
      const state = ctx.getState();
      runtime.serverMode = Boolean(data.serverMode);
      runtime.oauthConfigured = Boolean(data.oauthConfigured);
      runtime.connected = Boolean(data.connected);
      runtime.structureReady = Boolean(data.structureReady);
      runtime.apiVersion = data.apiVersion || "2026-03-11";
      runtime.redirectUri = data.redirectUri || runtime.redirectUri;
      runtime.workspaceName = data.workspaceName || "";
      runtime.workspaceId = data.workspaceId || "";
      runtime.parentPageId = data.parentPageId || "";
      runtime.parentPageTitle = data.parentPageTitle || "";

      if (state && state.notion) {
        if (runtime.connected) {
          const st = data.structure || {};
          state.notion.workspaceName = runtime.workspaceName;
          state.notion.workspaceId = runtime.workspaceId;
          state.notion.parentPageId = runtime.parentPageId;
          state.notion.parentPageTitle = runtime.parentPageTitle;
          state.notion.rootPageId = st.rootPageId || "";
          state.notion.rootPageUrl = st.rootPageUrl || "";
          state.notion.databaseId = st.databaseId || "";
          state.notion.dataSourceId = st.dataSourceId || "";
          state.notion.databaseUrl = st.databaseUrl || "";
          state.notion.sectionPages = st.sectionPages || {};
        } else {
          state.notion.workspaceName = "";
          state.notion.workspaceId = "";
          state.notion.parentPageId = "";
          state.notion.parentPageTitle = "";
          state.notion.rootPageId = "";
          state.notion.rootPageUrl = "";
          state.notion.databaseId = "";
          state.notion.dataSourceId = "";
          state.notion.databaseUrl = "";
          state.notion.sectionPages = {};
        }
        ctx.save();
      }
    }

    function rerenderIfRelevant() {
      const r = ctx.routeName();
      if (r === "notion" || r === "notes" || r === "settings") {
        ctx.renderCurrent();
      }
    }

    async function fetchJson(url, options = {}, timeoutMs = 45000) {
      if (root.InfraApp.apiClient) {
        try {
          return await root.InfraApp.apiClient.request(url, { ...options, timeoutMs });
        } catch (err) {
          if (err && (err.name === "TimeoutError" || err.name === "AbortError")) {
            const tErr = new Error("Request timed out while contacting Notion.");
            tErr.code = "TIMEOUT";
            throw tErr;
          }
          throw err;
        }
      }
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const resp = await fetch(url, { ...options, signal: ctrl.signal });
        let data = {};
        try {
          data = await resp.json();
        } catch (_) {}
        if (!resp.ok) {
          const err = new Error(data.error || `HTTP ${resp.status}`);
          err.status = resp.status;
          err.code = data.code || "HTTP_ERROR";
          throw err;
        }
        return data;
      } catch (err) {
        if (err && err.name === "AbortError") {
          const tErr = new Error("Request timed out while contacting Notion.");
          tErr.code = "TIMEOUT";
          throw tErr;
        }
        throw err;
      } finally {
        clearTimeout(timer);
      }
    }

    async function checkStatus(loadPagesIfConnected = false) {
      try {
        const data = await fetchJson("/api/notion/status", { method: "GET" }, 8000);
        runtime.lastError = "";
        applyServerStatusToState(data);
        if (loadPagesIfConnected && runtime.connected) {
          await loadAvailablePages(true);
        }
      } catch (_) {
        runtime.serverMode = false;
        runtime.connected = false;
      }
      rerenderIfRelevant();
      return runtime;
    }

    async function handleOAuthReturnParams() {
      if (typeof window === "undefined" || !window.location) return;
      const params = new URLSearchParams(window.location.search);
      const connectedFlag = params.get("notion_connected");
      const errMsg = params.get("notion_error");
      if (!connectedFlag && !errMsg) return;

      // Clean query string while preserving #notion hash
      const cleanUrl = window.location.pathname + (window.location.hash || "#notion");
      try {
        window.history.replaceState({}, document.title, cleanUrl);
      } catch (_) {}

      await checkStatus(true);
      if (connectedFlag) {
        ctx.toast(ctx.t("toastNotionConnected"), "success");
      } else if (errMsg) {
        runtime.lastError = errMsg;
        ctx.toast(errMsg, "error");
        rerenderIfRelevant();
      }
    }

    async function connect() {
      if (!runtime.serverMode) {
        ctx.toast(ctx.t("notionStatusStatic"), "error");
        return;
      }
      try {
        const data = await fetchJson("/api/notion/oauth/start", { method: "GET" }, 10000);
        if (data && data.authUrl) {
          window.location.assign(data.authUrl);
        }
      } catch (err) {
        runtime.lastError = err.message;
        ctx.toast(err.message, "error");
        rerenderIfRelevant();
      }
    }

    async function disconnect() {
      runtime.busy = true;
      runtime.busyTarget = "disconnect";
      rerenderIfRelevant();
      try {
        const res = await fetchJson("/api/notion/disconnect", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }, 15000);
        runtime.availablePages = [];
        runtime.lastError = "";
        if (res && res.status) applyServerStatusToState(res.status);
        else await checkStatus(false);
        recordHistory("workspace", "Notion Account", "Synced", res.tokenRevoked ? "Disconnected and OAuth token revoked" : "Disconnected locally");
        ctx.save();
        ctx.toast(ctx.t("toastNotionDisconnected"), "info");
      } catch (err) {
        ctx.toast(err.message, "error");
      } finally {
        runtime.busy = false;
        runtime.busyTarget = "";
        rerenderIfRelevant();
      }
    }

    async function loadAvailablePages(silent = false) {
      if (!runtime.connected) return [];
      runtime.loadingPages = true;
      rerenderIfRelevant();
      try {
        const res = await fetchJson("/api/notion/pages", { method: "GET" }, 20000);
        runtime.availablePages = Array.isArray(res.pages) ? res.pages : [];
        runtime.lastError = "";
      } catch (err) {
        runtime.lastError = err.message;
        if (!silent) ctx.toast(err.message, "error");
      } finally {
        runtime.loadingPages = false;
        rerenderIfRelevant();
      }
      return runtime.availablePages;
    }

    async function setupWorkspace(parentPageId, parentPageTitle) {
      if (!runtime.connected) {
        ctx.toast(ctx.t("notionAuthRequiredHint"), "error");
        return false;
      }
      runtime.busy = true;
      runtime.busyTarget = "workspace";
      rerenderIfRelevant();
      try {
        const res = await fetchJson("/api/notion/setup-workspace", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ parentPageId: parentPageId || "", parentPageTitle: parentPageTitle || "" })
        }, 60000);
        if (res.status) applyServerStatusToState(res.status);
        const createdCount = (res.created || []).length;
        const reusedCount = (res.reused || []).length;
        recordHistory("workspace", "MY LEARNING KNOWLEDGE BASE", "Synced", `${createdCount} created, ${reusedCount} reused`);
        ctx.save();
        ctx.toast(ctx.t("toastNotionWorkspaceReady", { created: createdCount, reused: reusedCount }), "success");
        return true;
      } catch (err) {
        runtime.lastError = err.message;
        recordHistory("workspace", "MY LEARNING KNOWLEDGE BASE", "Failed", err.message);
        ctx.save();
        ctx.toast(ctx.t("toastNotionSyncFailed", { error: err.message }), "error");
        return false;
      } finally {
        runtime.busy = false;
        runtime.busyTarget = "";
        rerenderIfRelevant();
      }
    }

    function markItemModified(item, type) {
      if (!item) return;
      item.notion = item.notion || { pageId: "", url: "", syncStatus: "Pending", lastSyncedAt: "", lastError: "", contentHash: "" };
      const currentHash = type === "subject" ? subjectHash(item) : noteHash(item);
      if (item.notion.contentHash !== currentHash || item.notion.syncStatus !== "Synced") {
        item.notion.syncStatus = "Pending";
        item.notion.lastError = "";
      }
    }

    async function syncSubject(subjectId, options = {}) {
      const state = ctx.getState();
      const subject = (state.subjects || []).find(s => s.id === subjectId);
      if (!subject) return false;

      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        subject.notion.syncStatus = "Pending";
        subject.notion.lastError = "Offline";
        ctx.save();
        if (!options.silent) ctx.toast(ctx.t("toastNotionOfflineSaved"), "info");
        rerenderIfRelevant();
        return false;
      }
      if (!runtime.connected) {
        if (!options.silent) ctx.toast(ctx.t("notionAuthRequiredHint"), "info");
        return false;
      }

      const linkedNotes = (state.notes || []).filter(n => n.subjectId === subject.id).map(n => ({
        ...n,
        contentHash: noteHash(n)
      }));
      const sHash = subjectHash(subject);

      runtime.busy = true;
      runtime.busyTarget = subject.id;
      rerenderIfRelevant();
      try {
        const res = await fetchJson("/api/notion/sync/subject", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subject: { ...subject, contentHash: sHash }, notes: linkedNotes })
        }, 60000);

        subject.notion = {
          pageId: res.notionPageId || subject.notion?.pageId || "",
          url: res.notionUrl || subject.notion?.url || "",
          syncStatus: "Synced",
          lastSyncedAt: res.syncedAt || new Date().toISOString(),
          lastError: "",
          contentHash: sHash
        };
        const syncedSet = new Set(res.syncedNoteIds || []);
        (state.notes || []).forEach(n => {
          if (syncedSet.has(n.id)) {
            n.notion = {
              pageId: subject.notion.pageId,
              url: subject.notion.url,
              syncStatus: "Synced",
              lastSyncedAt: res.syncedAt || new Date().toISOString(),
              lastError: "",
              contentHash: noteHash(n)
            };
          }
        });
        state.notion.lastSyncAt = res.syncedAt || new Date().toISOString();
        recordHistory("subject", subject.name, "Synced", `${res.action || "synced"} (${linkedNotes.length} notes)`);
        ctx.save();
        if (!options.silent) ctx.toast(ctx.t("toastNotionSyncSuccess"), "success");
        return true;
      } catch (err) {
        subject.notion.syncStatus = "Failed";
        subject.notion.lastError = err.message;
        recordHistory("subject", subject.name, "Failed", err.message);
        ctx.save();
        if (!options.silent) ctx.toast(ctx.t("toastNotionSyncFailed", { error: err.message }), "error");
        return false;
      } finally {
        runtime.busy = false;
        runtime.busyTarget = "";
        rerenderIfRelevant();
      }
    }

    async function syncNote(noteId, options = {}) {
      const state = ctx.getState();
      const note = (state.notes || []).find(n => n.id === noteId);
      if (!note) return false;

      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        note.notion.syncStatus = "Pending";
        note.notion.lastError = "Offline";
        ctx.save();
        if (!options.silent) ctx.toast(ctx.t("toastNotionOfflineSaved"), "info");
        rerenderIfRelevant();
        return false;
      }
      if (!runtime.connected) {
        if (!options.silent) ctx.toast(ctx.t("notionAuthRequiredHint"), "info");
        return false;
      }

      const subject = (state.subjects || []).find(s => s.id === note.subjectId) || null;
      const nHash = noteHash(note);

      runtime.busy = true;
      runtime.busyTarget = note.id;
      rerenderIfRelevant();
      try {
        const res = await fetchJson("/api/notion/sync/note", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            note: { ...note, contentHash: nHash },
            subject: subject ? { ...subject, contentHash: subjectHash(subject) } : null
          })
        }, 60000);

        const syncedAt = res.syncedAt || new Date().toISOString();
        note.notion = {
          pageId: res.notionPageId || note.notion?.pageId || "",
          url: res.notionUrl || note.notion?.url || "",
          syncStatus: "Synced",
          lastSyncedAt: syncedAt,
          lastError: "",
          contentHash: nHash
        };
        if (subject) {
          subject.notion = {
            ...subject.notion,
            pageId: res.notionPageId || subject.notion?.pageId || "",
            url: res.notionUrl || subject.notion?.url || "",
            syncStatus: "Synced",
            lastSyncedAt: syncedAt,
            lastError: ""
          };
        }
        state.notion.lastSyncAt = syncedAt;
        recordHistory("note", note.title, "Synced", subject ? `Synced to ${subject.name}` : "Synced to Notion");
        ctx.save();
        if (!options.silent) ctx.toast(ctx.t("toastNotionSyncSuccess"), "success");
        return true;
      } catch (err) {
        note.notion.syncStatus = "Failed";
        note.notion.lastError = err.message;
        recordHistory("note", note.title, "Failed", err.message);
        ctx.save();
        if (!options.silent) ctx.toast(ctx.t("toastNotionSyncFailed", { error: err.message }), "error");
        return false;
      } finally {
        runtime.busy = false;
        runtime.busyTarget = "";
        rerenderIfRelevant();
      }
    }

    async function syncAll(onlyFailed = false) {
      const state = ctx.getState();
      if (!runtime.connected) {
        ctx.toast(ctx.t("notionAuthRequiredHint"), "info");
        return;
      }
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        ctx.toast(ctx.t("toastNotionOfflineSaved"), "info");
        return;
      }

      const subjectsToSync = (state.subjects || []).filter(s => {
        if (onlyFailed) return s.notion?.syncStatus === "Failed";
        return s.notion?.syncStatus !== "Synced" || s.notion?.contentHash !== subjectHash(s);
      });
      const notesToSync = (state.notes || []).filter(n => {
        if (onlyFailed) return n.notion?.syncStatus === "Failed";
        return n.notion?.syncStatus !== "Synced" || n.notion?.contentHash !== noteHash(n);
      });

      if (onlyFailed && !subjectsToSync.length && !notesToSync.length) {
        ctx.toast(ctx.t("toastNotionNoFailed"), "info");
        return;
      }

      // If syncing all and everything is already synced, perform a full verification pass
      const finalSubjects = (!onlyFailed && !subjectsToSync.length && !notesToSync.length)
        ? (state.subjects || [])
        : (subjectsToSync.length ? subjectsToSync : (state.subjects || []).filter(s => notesToSync.some(n => n.subjectId === s.id)));
      const finalNotes = (!onlyFailed && !subjectsToSync.length && !notesToSync.length)
        ? (state.notes || [])
        : notesToSync;

      runtime.busy = true;
      runtime.busyTarget = "all";
      rerenderIfRelevant();
      try {
        const res = await fetchJson("/api/notion/sync/all", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            subjects: finalSubjects.map(s => ({ ...s, contentHash: subjectHash(s) })),
            notes: finalNotes.map(n => ({ ...n, contentHash: noteHash(n) }))
          })
        }, 120000);

        const syncedAt = res.syncedAt || new Date().toISOString();
        const subjMap = Object.fromEntries((state.subjects || []).map(s => [s.id, s]));
        const noteMap = Object.fromEntries((state.notes || []).map(n => [n.id, n]));

        (res.subjects || []).forEach(r => {
          const s = subjMap[r.subjectId];
          if (!s) return;
          if (r.ok === false) {
            s.notion.syncStatus = "Failed";
            s.notion.lastError = r.error || "Sync failed";
          } else {
            s.notion = {
              pageId: r.notionPageId || s.notion.pageId,
              url: r.notionUrl || s.notion.url,
              syncStatus: "Synced",
              lastSyncedAt: r.syncedAt || syncedAt,
              lastError: "",
              contentHash: subjectHash(s)
            };
          }
        });

        (res.notes || []).forEach(r => {
          const n = noteMap[r.noteId];
          if (!n) return;
          if (r.ok === false) {
            n.notion.syncStatus = "Failed";
            n.notion.lastError = r.error || "Sync failed";
          } else {
            n.notion = {
              pageId: r.notionPageId || n.notion.pageId,
              url: r.notionUrl || n.notion.url,
              syncStatus: "Synced",
              lastSyncedAt: r.syncedAt || syncedAt,
              lastError: "",
              contentHash: noteHash(n)
            };
          }
        });

        const errCount = (res.errors || []).length;
        state.notion.lastSyncAt = syncedAt;
        recordHistory(
          "full",
          onlyFailed ? "Retry Failed Syncs" : "Full Synchronization",
          errCount ? "Failed" : "Synced",
          errCount ? `Completed with ${errCount} error(s)` : `${(res.subjects || []).length} subjects, ${(res.notes || []).length} notes synced`
        );
        ctx.save();
        if (errCount) {
          ctx.toast(ctx.t("toastNotionSyncFailed", { error: res.errors[0].error }), "error");
        } else {
          ctx.toast(ctx.t("toastNotionSyncSuccess"), "success");
        }
      } catch (err) {
        recordHistory("full", "Full Synchronization", "Failed", err.message);
        ctx.save();
        ctx.toast(ctx.t("toastNotionSyncFailed", { error: err.message }), "error");
      } finally {
        runtime.busy = false;
        runtime.busyTarget = "";
        rerenderIfRelevant();
      }
    }

    function onSubjectSaved(subject) {
      markItemModified(subject, "subject");
      ctx.save();
      const state = ctx.getState();
      if (state.notion?.autoSync && runtime.connected) {
        syncSubject(subject.id, { silent: false });
      }
    }

    function onNoteSaved(note) {
      markItemModified(note, "note");
      ctx.save();
      const state = ctx.getState();
      if (state.notion?.autoSync && runtime.connected) {
        syncNote(note.id, { silent: false });
      }
    }

    async function handleOnlineRetry() {
      const state = ctx.getState();
      if (!state.notion?.autoSync) return;
      await checkStatus(false);
      if (!runtime.connected) return;
      const hasQueued = (state.subjects || []).some(s => s.notion?.syncStatus !== "Synced") ||
        (state.notes || []).some(n => n.notion?.syncStatus !== "Synced");
      if (hasQueued) {
        syncAll(false);
      }
    }

    function toggleAutoSync(enabled) {
      const state = ctx.getState();
      state.notion.autoSync = Boolean(enabled);
      ctx.save();
      ctx.toast(state.notion.autoSync ? ctx.t("toastNotionAutoSyncOn") : ctx.t("toastNotionAutoSyncOff"), "info");
      rerenderIfRelevant();
    }

    function getSummaryCounts() {
      const state = ctx.getState();
      const subjects = state.subjects || [];
      const notes = state.notes || [];
      const syncedSubjects = subjects.filter(s => s.notion?.syncStatus === "Synced").length;
      const syncedNotes = notes.filter(n => n.notion?.syncStatus === "Synced").length;
      const failedCount = subjects.filter(s => s.notion?.syncStatus === "Failed").length +
        notes.filter(n => n.notion?.syncStatus === "Failed").length;
      const pendingCount = subjects.filter(s => !s.notion || s.notion.syncStatus === "Pending").length +
        notes.filter(n => !n.notion || n.notion.syncStatus === "Pending").length;
      return {
        totalSubjects: subjects.length,
        totalNotes: notes.length,
        syncedSubjects,
        syncedNotes,
        failedCount,
        pendingCount
      };
    }

    return {
      runtime,
      subjectHash,
      noteHash,
      checkStatus,
      handleOAuthReturnParams,
      connect,
      disconnect,
      loadAvailablePages,
      setupWorkspace,
      syncSubject,
      syncNote,
      syncAll,
      retryFailed: () => syncAll(true),
      onSubjectSaved,
      onNoteSaved,
      handleOnlineRetry,
      toggleAutoSync,
      getSummaryCounts
    };
  }

  root.InfraApp.notion = { createNotionController };
})(typeof globalThis !== "undefined" ? globalThis : window);
