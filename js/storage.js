window.GameStorage = (function () {
  const KEY = "pldc_game_save_v1";

  function defaultState() {
    return {
      xp: 0,
      unlockedChapter: 1,
      freeMode: false,
      completedStages: {},
      chapterScores: {},
      wrongQuestions: [],
      v2AutoReadMigrated: true,
      ttsPrefs: {
        engine: "auto",
        rate: 1.0,
        autoRead: true,
        autoAdvance: false,
        voiceURI: "",
        sfxMuted: false,
        bgmMuted: false
      }
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const base = defaultState();
      const merged = {
        ...base,
        ...parsed,
        completedStages: { ...base.completedStages, ...(parsed.completedStages || {}) },
        chapterScores: { ...base.chapterScores, ...(parsed.chapterScores || {}) },
        wrongQuestions: Array.isArray(parsed.wrongQuestions) ? parsed.wrongQuestions : [],
        ttsPrefs: { ...base.ttsPrefs, ...(parsed.ttsPrefs || {}) }
      };
      if (!parsed.v2AutoReadMigrated) {
        merged.ttsPrefs.autoRead = true;
        merged.v2AutoReadMigrated = true;
      }
      return merged;
    } catch (_) {
      return defaultState();
    }
  }

  function save(state) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage quota errors
    }
  }

  function reset() {
    const fresh = defaultState();
    save(fresh);
    return fresh;
  }

  return { load, save, reset, defaultState };
})();
