/**
 * InfraPath Pro — Zero-Dependency Web Audio Synthesizer
 * Offline-first, lightweight audio feedback for milestones, focus timer, and network events.
 */

(function (root) {
  "use strict";

  root.InfraApp = root.InfraApp || {};

  let audioCtx = null;
  let soundEnabled = true;

  function getAudioContext() {
    if (!audioCtx && (typeof window !== "undefined" || typeof globalThis !== "undefined")) {
      const AudioContextClass = (typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext)) ||
                                (typeof globalThis !== "undefined" && (globalThis.AudioContext || globalThis.webkitAudioContext));
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function isSoundEnabled() {
    return soundEnabled;
  }

  function setSoundEnabled(enabled) {
    soundEnabled = Boolean(enabled);
  }

  function toggleSound() {
    soundEnabled = !soundEnabled;
    return soundEnabled;
  }

  /**
   * Synthesize an ascending pentatonic chord chime for milestone & mission completion.
   */
  function playSuccessChime() {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      // Notes: C5, E5, G5, C6 (Harmonic crystal chord)
      const freqs = [523.25, 659.25, 783.99, 1046.50];

      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.07);

        gain.gain.setValueAtTime(0, now + idx * 0.07);
        gain.gain.linearRampToValueAtTime(0.12, now + idx * 0.07 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.07 + 0.55);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.6);
      });
    } catch (_) {}
  }

  /**
   * Very soft, subtle tactile tick for clicking checklist items.
   */
  function playCheckTick() {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1760, now + 0.025);

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.04);
    } catch (_) {}
  }

  /**
   * Gentle dual-tone alert for error or warning events.
   */
  function playAlertTone() {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(330, now + 0.12);

      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.3);
    } catch (_) {}
  }

  root.InfraApp.audio = {
    isSoundEnabled,
    setSoundEnabled,
    toggleSound,
    playSuccessChime,
    playCheckTick,
    playAlertTone
  };

})(typeof window !== "undefined" ? window : globalThis);
