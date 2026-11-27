(function (root) {
  "use strict";

  root.InfraApp = root.InfraApp || {};

  function formatTime(secs) {
    const s = Math.max(0, Math.floor(secs));
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  }

  function playChime(muted) {
    if (muted) return;
    if (root.InfraApp?.audio?.playSuccessChime) {
      root.InfraApp.audio.playSuccessChime();
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      [587.33, 880].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const start = ctx.currentTime + idx * 0.16;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.14, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.38);
      });
    } catch (_) {}
  }

  function createTimerController(deps) {
    const { TIMER_PRESETS, esc, localIso } = root.InfraApp.i18n;
    const state = {
      presetId: "focus",
      totalSeconds: 25 * 60,
      remainingSeconds: 25 * 60,
      running: false,
      intervalId: null,
      popoverOpen: false
    };

    function presetLabel(id) {
      const map = {
        focus: "timerPresetFocus", theory: "timerPresetTheory", lab: "timerPresetLab",
        revision: "timerPresetRevision", break: "timerPresetBreak"
      };
      return deps.t(map[id] || "timerPresetFocus");
    }

    function stopInterval() {
      if (state.intervalId) {
        clearInterval(state.intervalId);
        state.intervalId = null;
      }
      state.running = false;
    }

    function renderPopover() {
      const pop = document.getElementById("timerPopover");
      if (!pop) return;
      const appState = deps.getState();
      const preset = TIMER_PRESETS.find(p => p.id === state.presetId) || TIMER_PRESETS[0];
      const loggedToday = appState.studySessions[localIso()] || 0;
      const elapsedMins = Math.max(1, Math.round((state.totalSeconds - state.remainingSeconds) / 60)) || preset.minutes;
      const logMins = state.remainingSeconds < state.totalSeconds ? elapsedMins : preset.minutes;

      pop.innerHTML = `
        <div class="timer-pop-head">
          <strong>${esc(deps.t("focusTimer"))}</strong>
          <button type="button" class="timer-link-btn" data-timer-action="toggle-mute">${esc(appState.settings.timerMuted ? deps.t("timerUnmute") : deps.t("timerMute"))}</button>
        </div>
        <div class="timer-display">${formatTime(state.remainingSeconds)}</div>
        <div class="timer-presets">
          ${TIMER_PRESETS.map(p => `<button type="button" class="timer-preset-btn ${p.id === state.presetId ? "active" : ""}" data-timer-preset="${p.id}">${esc(presetLabel(p.id))}</button>`).join("")}
        </div>
        <div class="timer-controls">
          <button type="button" class="btn ${state.running ? "btn-secondary" : "btn-emerald"}" data-timer-action="toggle-run">${esc(state.running ? deps.t("timerPause") : deps.t("timerStart"))}</button>
          <button type="button" class="btn btn-secondary" data-timer-action="reset">${esc(deps.t("timerReset"))}</button>
        </div>
        <div class="timer-footer">
          <span>${esc(deps.t("timerLoggedToday", { mins: loggedToday }))}</span>
          ${!preset.isBreak ? `<button type="button" class="timer-link-btn" data-timer-action="log-now">+ ${esc(deps.t("timerLogNow", { mins: logMins }))}</button>` : ""}
        </div>
      `;
    }

    function updateUI() {
      const label = document.getElementById("timerLabel");
      const btn = document.getElementById("timerButton");
      if (label) label.textContent = formatTime(state.remainingSeconds);
      if (btn) {
        btn.classList.toggle("running", state.running);
        btn.title = deps.t("focusTimer");
        btn.setAttribute("aria-expanded", String(state.popoverOpen));
      }
      const pop = document.getElementById("timerPopover");
      if (pop && state.popoverOpen) renderPopover();
    }

    function start() {
      if (state.running) return;
      if (state.remainingSeconds <= 0) {
        const preset = TIMER_PRESETS.find(p => p.id === state.presetId) || TIMER_PRESETS[0];
        state.remainingSeconds = preset.minutes * 60;
      }
      state.running = true;
      state.intervalId = setInterval(() => {
        state.remainingSeconds -= 1;
        if (state.remainingSeconds <= 0) {
          state.remainingSeconds = 0;
          stopInterval();
          const preset = TIMER_PRESETS.find(p => p.id === state.presetId) || TIMER_PRESETS[0];
          playChime(deps.getState().settings.timerMuted);
          const pill = document.getElementById("timerButton");
          if (pill) {
            pill.classList.add("timer-finished-flash");
            setTimeout(() => pill.classList.remove("timer-finished-flash"), 3000);
          }
          if (preset.isBreak) {
            deps.toast(deps.t("toastBreakDone"), "info");
          } else {
            deps.logStudyMinutes(preset.minutes);
            deps.toast(deps.t("toastTimerDone", { mins: preset.minutes }), "success");
          }
        }
        updateUI();
      }, 1000);
      updateUI();
    }

    function selectPreset(presetId) {
      const preset = TIMER_PRESETS.find(p => p.id === presetId);
      if (!preset) return;
      stopInterval();
      state.presetId = preset.id;
      state.totalSeconds = preset.minutes * 60;
      state.remainingSeconds = preset.minutes * 60;
      updateUI();
    }

    function togglePopover() {
      state.popoverOpen = !state.popoverOpen;
      const pop = document.getElementById("timerPopover");
      if (pop) pop.hidden = !state.popoverOpen;
      updateUI();
    }

    function closePopover() {
      if (!state.popoverOpen) return;
      state.popoverOpen = false;
      const pop = document.getElementById("timerPopover");
      if (pop) pop.hidden = true;
      updateUI();
    }

    function handleAction(action) {
      const preset = TIMER_PRESETS.find(p => p.id === state.presetId) || TIMER_PRESETS[0];
      const appState = deps.getState();
      if (action === "toggle-run") {
        if (state.running) { stopInterval(); updateUI(); }
        else start();
      } else if (action === "reset") {
        stopInterval();
        state.remainingSeconds = preset.minutes * 60;
        state.totalSeconds = preset.minutes * 60;
        updateUI();
      } else if (action === "toggle-mute") {
        appState.settings.timerMuted = !appState.settings.timerMuted;
        deps.save();
        renderPopover();
      } else if (action === "log-now") {
        const elapsedMins = Math.max(1, Math.round((state.totalSeconds - state.remainingSeconds) / 60));
        const mins = state.remainingSeconds < state.totalSeconds ? elapsedMins : preset.minutes;
        stopInterval();
        state.remainingSeconds = preset.minutes * 60;
        deps.logStudyMinutes(mins);
        updateUI();
        deps.toast(deps.t("toastManualLog", { mins }), "success");
      }
    }

    return {
      state,
      updateUI,
      renderPopover,
      selectPreset,
      togglePopover,
      closePopover,
      handleAction
    };
  }

  root.InfraApp.timer = {
    formatTime,
    playChime,
    createTimerController
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
