window.AudioFX = (function () {
  let ctx = null;
  let muted = false;
  let bgmMuted = false;
  let bgmDucked = false;
  let bgmMode = null; // null | "explore" | "battle"
  let bgmTimer = null;
  let bgmStep = 0;
  let bgmGain = null;

  // Gentle 16-bit SNES/GBA style melodies (MIDI note numbers, 0 = rest)
  const EXPLORE_MELODY = [
    72, 0, 76, 79, 84, 0, 79, 76,
    77, 0, 81, 79, 76, 0, 74, 0,
    72, 0, 74, 76, 79, 0, 81, 79,
    76, 74, 72, 0, 72, 0, 0, 0
  ];
  const EXPLORE_BASS = [
    48, 0, 55, 0, 48, 0, 55, 0,
    53, 0, 60, 0, 55, 0, 50, 0,
    45, 0, 52, 0, 53, 0, 55, 0,
    48, 0, 55, 0, 48, 0, 0, 0
  ];

  const BATTLE_MELODY = [
    62, 62, 69, 0, 67, 65, 64, 0,
    62, 65, 69, 74, 72, 0, 69, 0,
    67, 67, 70, 0, 69, 67, 65, 64,
    62, 64, 65, 69, 62, 0, 0, 0
  ];
  const BATTLE_BASS = [
    38, 50, 38, 50, 38, 50, 38, 50,
    41, 53, 41, 53, 43, 55, 43, 55,
    43, 55, 46, 58, 45, 57, 45, 57,
    38, 50, 45, 57, 38, 0, 38, 0
  ];

  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function ensureCtx() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) {
        ctx = new AudioCtx();
        bgmGain = ctx.createGain();
        bgmGain.gain.setValueAtTime(bgmDucked ? 0.018 : 0.075, ctx.currentTime);
        bgmGain.connect(ctx.destination);
      }
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    } catch (_) {
      return null;
    }
  }

  function tone(freq, duration, type, volume, delay, destNode) {
    if (muted && !destNode) return;
    const c = ensureCtx();
    if (!c) return;
    try {
      const now = c.currentTime + (delay || 0);
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(volume || 0.08, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(destNode || c.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (_) {}
  }

  function updateBgmGain() {
    if (!ctx || !bgmGain) return;
    try {
      const target = bgmMuted ? 0.0001 : bgmDucked ? 0.018 : 0.075;
      bgmGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
    } catch (_) {}
  }

  function tickBgm() {
    if (bgmMuted || !bgmMode) return;
    const c = ensureCtx();
    if (!c || c.state !== "running") return;

    const lead = bgmMode === "battle" ? BATTLE_MELODY : EXPLORE_MELODY;
    const bass = bgmMode === "battle" ? BATTLE_BASS : EXPLORE_BASS;
    const idx = bgmStep % lead.length;
    const dur = bgmMode === "battle" ? 0.16 : 0.22;

    if (lead[idx] > 0) {
      tone(midiToFreq(lead[idx]), dur * 0.9, "square", 0.22, 0, bgmGain);
    }
    if (bass[idx] > 0) {
      tone(midiToFreq(bass[idx]), dur * 0.95, "triangle", 0.38, 0, bgmGain);
    }
    bgmStep += 1;
  }

  function startBgm(mode) {
    const nextMode = mode === "battle" ? "battle" : "explore";
    if (bgmMode === nextMode && bgmTimer !== null) {
      updateBgmGain();
      return;
    }
    stopBgm();
    bgmMode = nextMode;
    bgmStep = 0;
    if (!bgmMuted) {
      ensureCtx();
      updateBgmGain();
    }
    const intervalMs = nextMode === "battle" ? 175 : 235;
    bgmTimer = setInterval(tickBgm, intervalMs);
  }

  function stopBgm() {
    if (bgmTimer !== null) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
    bgmMode = null;
  }

  function setBgmMuted(m) {
    bgmMuted = !!m;
    updateBgmGain();
  }

  function isBgmMuted() {
    return bgmMuted;
  }

  function setBgmDucked(ducked) {
    bgmDucked = !!ducked;
    updateBgmGain();
  }

  function playClick() {
    tone(520, 0.055, "triangle", 0.05, 0);
  }

  function playStep() {
    tone(140, 0.035, "triangle", 0.025, 0);
  }

  function playBlip() {
    tone(740, 0.025, "square", 0.015, 0);
  }

  function playSlash() {
    tone(587.33, 0.07, "square", 0.06, 0);
    tone(880, 0.09, "square", 0.06, 0.05);
    tone(1174.66, 0.14, "triangle", 0.07, 0.1);
  }

  function playBossHit() {
    tone(160, 0.14, "sawtooth", 0.06, 0);
    tone(110, 0.22, "sawtooth", 0.06, 0.08);
  }

  function playCorrect() {
    tone(523.25, 0.12, "sine", 0.08, 0);
    tone(659.25, 0.14, "sine", 0.08, 0.09);
    tone(783.99, 0.22, "triangle", 0.09, 0.18);
  }

  function playWrong() {
    tone(240, 0.16, "sawtooth", 0.05, 0);
    tone(185, 0.24, "sawtooth", 0.05, 0.12);
  }

  function playUnlock() {
    tone(440, 0.12, "triangle", 0.07, 0);
    tone(554.37, 0.12, "triangle", 0.07, 0.09);
    tone(659.25, 0.18, "triangle", 0.08, 0.18);
  }

  function playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => tone(f, 0.22, "triangle", 0.08, idx * 0.11));
  }

  function setMuted(m) {
    muted = !!m;
  }

  function isMuted() {
    return muted;
  }

  return {
    playClick,
    playStep,
    playBlip,
    playSlash,
    playBossHit,
    playCorrect,
    playWrong,
    playUnlock,
    playVictory,
    setMuted,
    isMuted,
    startBgm,
    stopBgm,
    setBgmMuted,
    isBgmMuted,
    setBgmDucked
  };
})();
