window.TTSManager = (function () {
  let state = {
    status: "idle", // idle | loading | speaking | paused | error
    engine: "auto", // auto | webspeech | server_google | server_espeak
    rate: 1.0,
    autoRead: true,
    voiceURI: "",
    serverAvailable: false,
    serverCapabilities: { google: false, espeak: false },
    voices: [],
    lastError: ""
  };

  let playToken = 0;
  let currentAudio = null;
  let currentAudioUrl = null;
  let currentUtterance = null;
  let webKeepAliveTimer = null;
  const activeAborts = new Set();
  const listeners = new Set();

  function emit() {
    const snap = getState();
    listeners.forEach((cb) => {
      try {
        cb(snap);
      } catch (_) {}
    });
  }

  function getState() {
    return {
      ...state,
      voices: state.voices.slice(),
      serverCapabilities: { ...state.serverCapabilities }
    };
  }

  function onStateChange(cb) {
    listeners.add(cb);
    cb(getState());
    return () => listeners.delete(cb);
  }

  function loadWebVoices() {
    if (!("speechSynthesis" in window)) return;
    const list = window.speechSynthesis.getVoices() || [];
    // Sort Vietnamese voices first
    state.voices = list.slice().sort((a, b) => {
      const av = (a.lang || "").toLowerCase().startsWith("vi") ? 0 : 1;
      const bv = (b.lang || "").toLowerCase().startsWith("vi") ? 0 : 1;
      return av - bv;
    });
    if (!state.voiceURI && state.voices.length > 0) {
      const vi = state.voices.find((v) => (v.lang || "").toLowerCase().startsWith("vi"));
      if (vi) state.voiceURI = vi.voiceURI;
    }
    emit();
  }

  async function init(prefs) {
    if (prefs) {
      if (prefs.engine) state.engine = prefs.engine;
      if (prefs.rate) state.rate = Number(prefs.rate) || 1.0;
      if (typeof prefs.autoRead === "boolean") state.autoRead = prefs.autoRead;
      if (prefs.voiceURI) state.voiceURI = prefs.voiceURI;
    }

    loadWebVoices();
    if ("speechSynthesis" in window && typeof window.speechSynthesis.onvoiceschanged !== "undefined") {
      window.speechSynthesis.onvoiceschanged = loadWebVoices;
    }

    const host = (window.location.hostname || "").toLowerCase();
    const isKnownStaticHost =
      host.endsWith(".github.io") ||
      host.endsWith(".netlify.app") ||
      host.endsWith(".vercel.app") ||
      host.endsWith(".pages.dev");

    if (!isKnownStaticHost && (window.location.protocol === "http:" || window.location.protocol === "https:")) {
      try {
        const res = await fetch("/api/tts/status", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (data && data.ok) {
            state.serverAvailable = true;
            state.serverCapabilities = {
              google: !!data.google,
              espeak: !!data.espeak
            };
          }
        }
      } catch (_) {
        state.serverAvailable = false;
      }
    } else {
      state.serverAvailable = false;
    }
    emit();
    return getState();
  }

  function cleanTextForSpeech(raw) {
    if (!raw) return "";
    return String(raw)
      .replace(/&/g, " và ")
      .replace(/[•▪◦◆]/g, ". ")
      .replace(/→/g, ", dẫn đến ")
      .replace(/↔/g, " và ")
      .replace(/≤/g, " tối đa ")
      .replace(/≥/g, " tối thiểu ")
      .replace(/[—–]/g, ", ")
      .replace(/(^|[.!?;:]\s*)(\d{1,2})\.\s+/g, "$1Mục $2: ")
      .replace(/\.{2,}/g, ".")
      .replace(/([.!?;,])\s*[.!?;]+/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
  }

  function splitIntoChunks(rawText, maxLen = 140) {
    const clean = cleanTextForSpeech(rawText);
    if (!clean) return [];
    const sentences = clean.split(/(?<=[.!?;])\s+|\n+/);
    const chunks = [];
    const hasWord = (s) => /[a-zA-Z0-9\u00C0-\u1EF9]/.test(s);
    for (const s of sentences) {
      const t = s.trim();
      if (!t || !hasWord(t)) continue;
      if (t.length <= maxLen) {
        chunks.push(t);
        continue;
      }
      // Split long sentence by comma/colon or words
      const parts = t.split(/(?<=[,:])\s+/);
      let buf = "";
      for (const p of parts) {
        if ((buf + " " + p).trim().length <= maxLen) {
          buf = (buf + " " + p).trim();
        } else {
          if (buf && hasWord(buf)) chunks.push(buf);
          if (p.length <= maxLen) {
            buf = p;
          } else {
            const words = p.split(/\s+/);
            let wbuf = "";
            for (const w of words) {
              if ((wbuf + " " + w).trim().length <= maxLen) {
                wbuf = (wbuf + " " + w).trim();
              } else {
                if (wbuf && hasWord(wbuf)) chunks.push(wbuf);
                wbuf = w;
              }
            }
            buf = wbuf;
          }
        }
      }
      if (buf && hasWord(buf)) chunks.push(buf);
    }
    return chunks;
  }

  function cleanupAudio() {
    if (webKeepAliveTimer) {
      clearInterval(webKeepAliveTimer);
      webKeepAliveTimer = null;
    }
    currentUtterance = null;
    activeAborts.forEach((ctrl) => {
      try {
        ctrl.abort();
      } catch (_) {}
    });
    activeAborts.clear();
    if (currentAudio) {
      try {
        currentAudio.pause();
        currentAudio.src = "";
      } catch (_) {}
      currentAudio = null;
    }
    if (currentAudioUrl) {
      try {
        URL.revokeObjectURL(currentAudioUrl);
      } catch (_) {}
      currentAudioUrl = null;
    }
    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
  }

  function stop() {
    playToken += 1;
    cleanupAudio();
    if (state.status !== "idle") {
      state.status = "idle";
      state.lastError = "";
      emit();
    }
  }

  function pause() {
    if (state.status !== "speaking") return;
    if (currentAudio && !currentAudio.paused) {
      currentAudio.pause();
      state.status = "paused";
      emit();
      return;
    }
    if ("speechSynthesis" in window && window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
      state.status = "paused";
      emit();
    }
  }

  function resume() {
    if (state.status !== "paused") return;
    if (currentAudio && currentAudio.paused) {
      currentAudio.play().catch(() => {});
      state.status = "speaking";
      emit();
      return;
    }
    if ("speechSynthesis" in window && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      state.status = "speaking";
      emit();
    }
  }

  function resolveEffectiveEngine() {
    if (state.engine === "webspeech") return "webspeech";
    if (state.engine === "server_google") return state.serverAvailable ? "google" : "webspeech";
    if (state.engine === "server_espeak") return state.serverAvailable ? "espeak" : "webspeech";
    // auto
    if (state.serverAvailable) return "auto";
    return "webspeech";
  }

  async function fetchChunkBlob(chunk, serverEngine) {
    const ctrl = new AbortController();
    activeAborts.add(ctrl);
    try {
      const url = `/api/tts?engine=${encodeURIComponent(serverEngine)}&text=${encodeURIComponent(chunk)}`;
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) {
        throw new Error("Server TTS HTTP " + res.status);
      }
      const blob = await res.blob();
      if (!blob || blob.size < 200) {
        throw new Error("Empty server TTS audio");
      }
      return blob;
    } finally {
      activeAborts.delete(ctrl);
    }
  }

  function playAudioBlob(blob, token) {
    return new Promise((resolve, reject) => {
      currentAudioUrl = URL.createObjectURL(blob);
      const audio = new Audio(currentAudioUrl);
      currentAudio = audio;
      audio.playbackRate = state.rate;
      audio.onplay = () => {
        if (token === playToken) {
          state.status = "speaking";
          emit();
        }
      };
      audio.onended = () => {
        if (currentAudioUrl) {
          URL.revokeObjectURL(currentAudioUrl);
          currentAudioUrl = null;
        }
        currentAudio = null;
        resolve();
      };
      audio.onerror = () => {
        if (currentAudioUrl) {
          URL.revokeObjectURL(currentAudioUrl);
          currentAudioUrl = null;
        }
        currentAudio = null;
        reject(new Error("Audio playback failed"));
      };
      audio.play().catch((err) => {
        if (currentAudioUrl) {
          URL.revokeObjectURL(currentAudioUrl);
          currentAudioUrl = null;
        }
        currentAudio = null;
        reject(err);
      });
    });
  }

  async function speakServer(chunks, serverEngine, token) {
    state.status = "loading";
    state.lastError = "";
    emit();

    let nextPrefetch = chunks.length > 0 ? fetchChunkBlob(chunks[0], serverEngine) : null;

    for (let i = 0; i < chunks.length; i++) {
      if (token !== playToken) return;
      const currentFetch = nextPrefetch || fetchChunkBlob(chunks[i], serverEngine);
      nextPrefetch = i + 1 < chunks.length ? fetchChunkBlob(chunks[i + 1], serverEngine).catch(() => null) : null;

      let played = false;
      try {
        const blob = await currentFetch;
        if (token !== playToken) return;
        if (blob) {
          await playAudioBlob(blob, token);
          played = true;
        }
      } catch (_) {
        if (token !== playToken) return;
      }

      if (!played && serverEngine !== "espeak" && state.serverCapabilities.espeak) {
        try {
          const fallbackBlob = await fetchChunkBlob(chunks[i], "espeak");
          if (token !== playToken) return;
          await playAudioBlob(fallbackBlob, token);
          played = true;
        } catch (_) {
          if (token !== playToken) return;
        }
      }

      if (!played) {
        if (token !== playToken) return;
        state.lastError = "Chuyển phần còn lại sang giọng đọc trình duyệt";
        await speakWebSpeech(chunks.slice(i), token);
        return;
      }
    }

    if (token === playToken) {
      state.status = "idle";
      emit();
    }
  }

  async function speakWebSpeech(chunks, token) {
    if (!("speechSynthesis" in window)) {
      state.status = "error";
      state.lastError = "Trình duyệt không hỗ trợ Web Speech API. Hãy chạy ./start.sh để dùng Server TTS.";
      emit();
      return;
    }

    const voices = state.voices.length ? state.voices : window.speechSynthesis.getVoices();
    const chosenVoice =
      voices.find((v) => v.voiceURI === state.voiceURI) ||
      voices.find((v) => (v.lang || "").toLowerCase().startsWith("vi")) ||
      null;

    state.status = "speaking";
    state.lastError = "";
    emit();

    if (webKeepAliveTimer) {
      clearInterval(webKeepAliveTimer);
      webKeepAliveTimer = null;
    }
    webKeepAliveTimer = setInterval(() => {
      try {
        if ("speechSynthesis" in window && window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
          window.speechSynthesis.pause();
          window.speechSynthesis.resume();
        }
      } catch (_) {}
    }, 10000);

    try {
      for (let i = 0; i < chunks.length; i++) {
        if (token !== playToken) return;
        await new Promise((resolve) => {
          const utter = new SpeechSynthesisUtterance(chunks[i]);
          currentUtterance = utter;
          utter.lang = "vi-VN";
          utter.rate = state.rate;
          if (chosenVoice) utter.voice = chosenVoice;
          utter.onend = () => {
            if (currentUtterance === utter) currentUtterance = null;
            resolve();
          };
          utter.onerror = () => {
            if (currentUtterance === utter) currentUtterance = null;
            resolve();
          };
          window.speechSynthesis.speak(utter);
        });
      }
    } finally {
      if (webKeepAliveTimer) {
        clearInterval(webKeepAliveTimer);
        webKeepAliveTimer = null;
      }
      currentUtterance = null;
    }

    if (token === playToken) {
      state.status = "idle";
      emit();
    }
  }

  async function speak(text, opts) {
    const chunks = splitIntoChunks(text);
    if (chunks.length === 0) return;

    playToken += 1;
    const token = playToken;
    cleanupAudio();

    const mode = resolveEffectiveEngine();
    if (mode === "webspeech") {
      await speakWebSpeech(chunks, token);
    } else {
      try {
        await speakServer(chunks, mode, token);
      } catch (err) {
        if (token !== playToken) return;
        state.lastError = "Chuyển sang giọng đọc trình duyệt";
        await speakWebSpeech(chunks, token);
      }
    }

    if (token === playToken && opts && typeof opts.onComplete === "function") {
      opts.onComplete();
    }
  }

  function setRate(r) {
    state.rate = Number(r) || 1.0;
    if (currentAudio) currentAudio.playbackRate = state.rate;
    emit();
  }

  function setEngine(engineMode) {
    state.engine = engineMode || "auto";
    emit();
  }

  function setAutoRead(enabled) {
    state.autoRead = !!enabled;
    emit();
  }

  function setWebVoice(uri) {
    state.voiceURI = uri || "";
    emit();
  }

  return {
    init,
    speak,
    stop,
    pause,
    resume,
    setRate,
    setEngine,
    setAutoRead,
    setWebVoice,
    getState,
    onStateChange,
    splitIntoChunks
  };
})();
