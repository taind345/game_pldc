(function () {
  const CHAPTERS = window.PLDC_CHAPTERS || [];
  const RANKS = window.PLDC_RANKS || [];
  const Storage = window.GameStorage;
  const FX = window.AudioFX;
  const TTS = window.TTSManager;

  let saveData = Storage.load();
  FX.setMuted(!!saveData.ttsPrefs.sfxMuted);
  if (FX.setBgmMuted) FX.setBgmMuted(!!saveData.ttsPrefs.bgmMuted);

  const ui = {
    view: "welcome", // welcome | map | chapter | stage | quiz
    chapterId: 1,
    mapSelectedId: Math.min(9, saveData.unlockedChapter || 1),
    stageIdx: 0,
    cardIdx: 0, // 0..cards.length-1, or cards.length => quickCheck
    pageIdx: 0, // 0..pages.length-1 within current card
    quickCheckAnswer: null,
    searchOpen: false,
    searchQuery: "",
    settingsOpen: false,
    codexOpen: false,
    quizState: null
  };

  let typewriterTimer = null;
  let typewriterFullText = "";
  let autoAdvanceTimer = null;

  function clearAutoAdvance() {
    if (autoAdvanceTimer !== null) {
      clearTimeout(autoAdvanceTimer);
      autoAdvanceTimer = null;
    }
  }

  function clearTypewriter() {
    if (typewriterTimer !== null) {
      clearInterval(typewriterTimer);
      typewriterTimer = null;
    }
  }

  function startTypewriter(fullText) {
    clearTypewriter();
    typewriterFullText = fullText || "";
    const el = document.getElementById("rpg-typewriter-text");
    if (!el) return;
    let idx = 0;
    el.textContent = "";
    typewriterTimer = setInterval(() => {
      idx += 2;
      if (idx >= typewriterFullText.length) {
        el.textContent = typewriterFullText;
        clearTypewriter();
        positionComicBubble();
      } else {
        el.textContent = typewriterFullText.slice(0, idx);
        if (idx % 14 === 0 && FX.playBlip) FX.playBlip();
        if (idx % 28 === 0) positionComicBubble();
      }
    }, 16);
  }

  function finishTypewriterNow() {
    clearTypewriter();
    const el = document.getElementById("rpg-typewriter-text");
    if (el && typewriterFullText) el.textContent = typewriterFullText;
    positionComicBubble();
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getRank(xp) {
    let cur = RANKS[0] || { minXp: 0, title: "Tập sự Pháp lý", badge: "📜" };
    let next = null;
    for (let i = 0; i < RANKS.length; i++) {
      if (xp >= RANKS[i].minXp) {
        cur = RANKS[i];
        next = RANKS[i + 1] || null;
      }
    }
    return { cur, next };
  }

  function getChapter(id) {
    return CHAPTERS.find((c) => c.id === id) || CHAPTERS[0];
  }

  function isChapterUnlocked(chId) {
    return saveData.freeMode || chId <= saveData.unlockedChapter;
  }

  function countCompletedStagesInChapter(ch) {
    return ch.stages.filter((s) => !!saveData.completedStages[s.id]).length;
  }

  function totalCompletedStages() {
    let done = 0;
    let total = 0;
    CHAPTERS.forEach((c) => {
      total += c.stages.length;
      done += countCompletedStagesInChapter(c);
    });
    return { done, total };
  }

  function totalQuizCount() {
    return CHAPTERS.reduce((sum, c) => sum + (Array.isArray(c.quiz) ? c.quiz.length : 0), 0);
  }

  function persist() {
    saveData.ttsPrefs = {
      engine: TTS.getState().engine,
      rate: TTS.getState().rate,
      autoRead: TTS.getState().autoRead,
      autoAdvance: !!saveData.ttsPrefs.autoAdvance,
      voiceURI: TTS.getState().voiceURI,
      sfxMuted: FX.isMuted(),
      bgmMuted: FX.isBgmMuted ? FX.isBgmMuted() : false
    };
    Storage.save(saveData);
  }

  function syncBgmForView() {
    if (!FX.startBgm) return;
    if (ui.view === "welcome") {
      if (FX.stopBgm) FX.stopBgm();
    } else if (ui.view === "quiz" && ui.quizState && !ui.quizState.finished) {
      FX.startBgm("battle");
    } else {
      FX.startBgm("explore");
    }
  }

  function addWrongQuestion(chapterId, questionId) {
    const exists = saveData.wrongQuestions.some(
      (w) => w.chapterId === chapterId && w.questionId === questionId
    );
    if (!exists) {
      saveData.wrongQuestions.push({ chapterId, questionId });
      persist();
    }
  }

  function removeWrongQuestion(chapterId, questionId) {
    saveData.wrongQuestions = saveData.wrongQuestions.filter(
      (w) => !(w.chapterId === chapterId && w.questionId === questionId)
    );
    persist();
  }

  function buildDialoguePages(ch, st, card, cardIdx) {
    const pages = [];
    const lead =
      cardIdx === 0
        ? `Hộ Vệ ${ch.shortTitle}: "${st.narrator} Tại trạm 1 (${card.slideRef}), hãy nắm vững ${card.title}."`
        : `Hộ Vệ ${ch.shortTitle}: "Lữ khách dừng bước tại trạm ${cardIdx + 1} (${card.slideRef}) — ${card.title}."`;

    const pts = Array.isArray(card.points) ? card.points : [];
    const firstBullet = pts.length > 0 && pts[0].length <= 150 ? pts[0] : null;
    const remaining = firstBullet ? pts.slice(1) : pts.slice(0);

    const cleanJoin = (...parts) =>
      parts
        .map((p) => String(p || "").trim().replace(/\.+$/, ""))
        .filter(Boolean)
        .join(". ") + ".";

    // Page 0: Story lead + Core summary (+ short first point if fits)
    pages.push({
      speaker: "npc",
      tag: `Tổng quan • ${card.slideRef}`,
      lead,
      highlight: card.summary,
      bullets: firstBullet ? [firstBullet] : [],
      keyNote: null,
      speechText: cleanJoin(cardIdx === 0 ? st.narrator : "", card.title, card.summary, firstBullet || "")
    });

    // Middle pages: Group remaining points (1 if > 175 chars, else up to 2 per page)
    let i = 0;
    while (i < remaining.length) {
      const p1 = remaining[i];
      const chunk = [p1];
      if (i + 1 < remaining.length && p1.length < 155 && remaining[i + 1].length < 155) {
        chunk.push(remaining[i + 1]);
        i += 2;
      } else {
        i += 1;
      }
      pages.push({
        speaker: "npc",
        tag: `Chi tiết (${pages.length + 1}) • ${card.title}`,
        lead: `Hộ Vệ ${ch.shortTitle} giảng giải chi tiết về ${card.title}:`,
        highlight: null,
        bullets: chunk,
        keyNote: null,
        speechText: chunk.join(". ")
      });
    }

    // Final page: Exam KeyNote (Hero summarizes exam tip!)
    if (card.keyNote) {
      pages.push({
        speaker: "hero",
        tag: `Bí kíp ghi nhớ • ${card.slideRef}`,
        lead: `Tập sự Công Lý ghi chú bí kíp thi:`,
        highlight: null,
        bullets: [],
        keyNote: card.keyNote,
        speechText: card.keyNote
      });
    }

    return pages;
  }

  function getActiveSpeechText() {
    if (ui.view === "chapter") {
      const ch = getChapter(ui.chapterId);
      return `${ch.title}. ${ch.introStory}`;
    }
    if (ui.view === "stage") {
      const ch = getChapter(ui.chapterId);
      const st = ch.stages[ui.stageIdx];
      if (!st) return "";
      if (ui.cardIdx < st.cards.length) {
        const card = st.cards[ui.cardIdx];
        const pages = buildDialoguePages(ch, st, card, ui.cardIdx);
        const page = pages[Math.min(ui.pageIdx, pages.length - 1)];
        return page ? page.speechText : "";
      } else if (st.quickCheck) {
        const qc = st.quickCheck;
        return `Cổng kiểm tra nhanh cuối chặng. ${qc.question}. Đáp án A: ${qc.options[0]}. Đáp án B: ${qc.options[1]}. Đáp án C: ${qc.options[2]}. Đáp án D: ${qc.options[3]}.`;
      }
    }
    if (ui.view === "quiz" && ui.quizState && !ui.quizState.finished) {
      const q = ui.quizState.questions[ui.quizState.index];
      if (!q) return "";
      return `Câu ${ui.quizState.index + 1}. ${q.question}. A: ${q.options[0]}. B: ${q.options[1]}. C: ${q.options[2]}. D: ${q.options[3]}.`;
    }
    return "Chào mừng bạn đến với Hành Trình Công Lý, trò chơi nhập vai pixel mười sáu bit ôn thi môn Pháp luật đại cương.";
  }

  function speakCurrent(allowAutoAdvance) {
    clearAutoAdvance();
    const txt = getActiveSpeechText();
    if (!txt) return;
    TTS.speak(txt, {
      onComplete: () => {
        if (!allowAutoAdvance) return;
        if (ui.view === "stage") {
          const ch = getChapter(ui.chapterId);
          const st = ch.stages[ui.stageIdx];
          if (st && ui.cardIdx < st.cards.length) {
            const card = st.cards[ui.cardIdx];
            const pages = buildDialoguePages(ch, st, card, ui.cardIdx);
            if (ui.pageIdx < pages.length - 1) {
              // Always continue reading through all pages of the current card
              autoAdvanceTimer = setTimeout(() => {
                advanceDialogueOrStop();
              }, 450);
            } else if (saveData.ttsPrefs.autoAdvance) {
              // Auto-walk to next stop only when autoAdvance preference is enabled
              autoAdvanceTimer = setTimeout(() => {
                advanceDialogueOrStop();
              }, 900);
            }
          }
        }
      }
    });
  }

  function stopSpeech() {
    clearAutoAdvance();
    TTS.stop();
  }

  function startChapterQuiz(chId) {
    const ch = getChapter(chId);
    const questions = ch.quiz.map((q) => ({ ...q, chapterId: ch.id, chapterTitle: ch.shortTitle }));
    const maxHp = Math.max(5, Math.ceil(questions.length * 0.4));
    ui.view = "quiz";
    ui.chapterId = ch.id;
    ui.quizState = {
      mode: "chapter",
      title: `Boss Chương ${ch.id}: ${ch.bossName}`,
      subtitle: ch.title,
      chapterId: ch.id,
      questions,
      index: 0,
      selected: null,
      score: 0,
      hp: maxHp,
      maxHp,
      combo: 0,
      maxCombo: 0,
      xpEarned: 0,
      finished: false,
      results: []
    };
    stopSpeech();
    render();
    if (TTS.getState().autoRead) speakCurrent(false);
  }

  function startComprehensiveExam() {
    const pool = [];
    CHAPTERS.forEach((ch) => {
      const shuffled = ch.quiz.slice().sort(() => Math.random() - 0.5);
      shuffled.slice(0, 3).forEach((q) => {
        pool.push({ ...q, chapterId: ch.id, chapterTitle: ch.shortTitle });
      });
    });
    const questions = pool.sort(() => Math.random() - 0.5).slice(0, 25);
    ui.view = "quiz";
    ui.quizState = {
      mode: "exam",
      title: "Thi Thử Tổng Hợp (9 Chương)",
      subtitle: `${questions.length} câu hỏi bao phủ 153 slide`,
      chapterId: null,
      questions,
      index: 0,
      selected: null,
      score: 0,
      hp: 99,
      maxHp: 99,
      combo: 0,
      maxCombo: 0,
      xpEarned: 0,
      finished: false,
      results: []
    };
    stopSpeech();
    render();
    if (TTS.getState().autoRead) speakCurrent(false);
  }

  function startPracticalQuiz() {
    const pool = [];
    CHAPTERS.forEach((ch) => {
      ch.quiz.forEach((q) => {
        if (q.category === "Tình huống thực tế" || q.category === "Tính toán pháp lý") {
          pool.push({ ...q, chapterId: ch.id, chapterTitle: ch.shortTitle });
        }
      });
    });
    const questions = pool.sort(() => Math.random() - 0.5).slice(0, 20);
    if (questions.length === 0) return;
    ui.view = "quiz";
    ui.quizState = {
      mode: "practical",
      title: "Đấu Trường Tình Huống Thực Tế (9 Chương)",
      subtitle: `${questions.length} tình huống & bài tập xử lý thực tế`,
      chapterId: null,
      questions,
      index: 0,
      selected: null,
      score: 0,
      hp: 99,
      maxHp: 99,
      combo: 0,
      maxCombo: 0,
      xpEarned: 0,
      finished: false,
      results: []
    };
    stopSpeech();
    render();
    if (TTS.getState().autoRead) speakCurrent(false);
  }

  function startWrongBankReview() {
    const questions = [];
    saveData.wrongQuestions.forEach((item) => {
      const ch = getChapter(item.chapterId);
      const q = ch && ch.quiz.find((qq) => qq.id === item.questionId);
      if (q) {
        questions.push({ ...q, chapterId: ch.id, chapterTitle: ch.shortTitle });
      }
    });
    if (questions.length === 0) return;
    ui.view = "quiz";
    ui.quizState = {
      mode: "wrong_review",
      title: "Ngân Hàng Câu Sai",
      subtitle: `Trả lời đúng để gỡ khỏi danh sách ôn (${questions.length} câu)`,
      chapterId: null,
      questions,
      index: 0,
      selected: null,
      score: 0,
      hp: 99,
      maxHp: 99,
      combo: 0,
      maxCombo: 0,
      xpEarned: 0,
      finished: false,
      results: []
    };
    stopSpeech();
    render();
    if (TTS.getState().autoRead) speakCurrent(false);
  }

  function openStage(chId, stageIdx) {
    ui.view = "stage";
    ui.chapterId = chId;
    ui.stageIdx = stageIdx;
    ui.cardIdx = 0;
    ui.pageIdx = 0;
    ui.quickCheckAnswer = null;
    ui.codexOpen = false;
    stopSpeech();
    render();
    if (TTS.getState().autoRead) speakCurrent(true);
  }

  function renderTopHud() {
    const { cur } = getRank(saveData.xp);
    const prog = totalCompletedStages();
    const t = TTS.getState();
    const isSpeaking = t.status === "speaking" || t.status === "loading";
    const isFs = !!document.fullscreenElement;

    return `
      <header class="game-top-hud">
        <div class="hud-left">
          <div class="brand-mini" id="btn-go-welcome" role="button" tabindex="0" title="Về màn hình chính">
            <img src="assets/pixel/hero_portrait.png" alt="PLDC" class="hud-avatar pixel-art" />
            <span class="hud-title">HÀNH TRÌNH CÔNG LÝ</span>
          </div>
          <span class="hud-chip rank-chip">${cur.badge} ${esc(cur.title)}</span>
          <span class="hud-chip xp-pill">⭐ ${saveData.xp} XP</span>
          <span class="hud-chip">📚 ${prog.done}/${prog.total}</span>
        </div>

        <div class="hud-right">
          <button class="btn-hud ${isSpeaking ? "is-speaking" : ""}" id="btn-tts-play" title="Bật/Dừng đọc TTS (Space)">
            ${isSpeaking ? "⏹ Dừng TTS" : "🔊 Đọc (Space)"}
          </button>
          <button class="btn-hud ${t.autoRead ? "is-active" : ""}" id="btn-toggle-autoread" title="Tự động đọc khi qua trạm / câu mới">
            ${t.autoRead ? "🎙 Tự đọc: BẬT" : "🎙 Tự đọc: TẮT"}
          </button>
          <button class="btn-hud" id="btn-open-search" title="Tra cứu từ khóa bài giảng">🔍 Tra cứu</button>
          <button class="btn-hud" id="btn-open-settings" title="Cài đặt giọng đọc & nhạc nền">⚙ Cài đặt</button>
          <button class="btn-hud" id="btn-toggle-fs" title="Toàn màn hình (F11)">${isFs ? "🗗 Thoát Full" : "⛶ Toàn màn hình"}</button>
          ${
            ui.view !== "welcome" && ui.view !== "map"
              ? `<button class="btn-hud btn-hud-gold" id="btn-go-map">🗺 Bản đồ</button>`
              : ""
          }
        </div>
      </header>
    `;
  }

  function renderWelcome() {
    const prog = totalCompletedStages();
    const t = TTS.getState();
    return `
      <section class="console-screen welcome-screen">
        <div class="pixel-title-viewport full-bleed">
          <canvas id="pixel-title-canvas" width="480" height="270"></canvas>
          <div class="title-overlay-crest">
            <span class="tag-gold">16-BIT PIXEL JRPG • AUTO-READ TEXT-TO-SPEECH</span>
            <h1>Hành Trình Công Lý:<br/>Vương Quốc Pháp Điển</h1>
            <p class="hero-desc">
              Du hành qua 9 vùng đất từ <strong>Chương 1 đến Chương 9</strong> (153 slide bài giảng Pháp luật đại cương).
              Mỗi trạm là một cảnh pixel động kèm <strong>Hộ Vệ Pháp Lý dẫn truyện</strong>, <strong>giọng đọc tự động</strong> và <strong>Đấu trường Boss ${totalQuizCount()} câu lý thuyết & tình huống thực tế</strong>.
            </p>
            <div class="hero-actions">
              <button class="btn btn-gold btn-lg" id="btn-start-journey">
                ${prog.done > 0 ? "▶ Tiếp tục hành trình" : "⚔️ Bắt đầu Chương 1"}
              </button>
              <button class="btn btn-tts btn-lg" id="btn-welcome-tts">
                🔊 Nghe giới thiệu
              </button>
            </div>
            <div class="hero-meta">
              <span>🗺 9 Chương • ${prog.total} Chặng RPG</span>
              <span>⚔️ ${totalQuizCount()} Câu Lý thuyết & Tình huống + Thi thử</span>
              <span>🎙️ ${t.serverAvailable ? "Server TTS tiếng Việt sẵn sàng" : "Google TTS Tiếng Việt Online sẵn sàng"}</span>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderMapQuestPanelInner() {
    const ch = getChapter(ui.mapSelectedId);
    const unlocked = isChapterUnlocked(ch.id);
    const doneStages = countCompletedStagesInChapter(ch);
    const totalStages = ch.stages.length;
    const bestScore = saveData.chapterScores[ch.id];
    const allDone = doneStages === totalStages && bestScore && bestScore.passed;

    return `
      <div class="quest-preview-wrap" style="--ch-color: ${ch.color}">
        <img src="assets/pixel/bg_ch${ch.id}.png" alt="${esc(ch.shortTitle)}" class="quest-bg-preview pixel-art" />
        <div class="quest-overlay-badge">${esc(ch.code)} • ${esc(ch.slides)}</div>
      </div>
      <div class="quest-panel-body">
        <div class="quest-status-row">
          <span class="node-badge">${allDone ? "✅ Đã chinh phục" : unlocked ? "🔓 Sẵn sàng" : "🔒 Chưa mở"}</span>
          <span class="muted">Boss: ${esc(ch.bossName)}</span>
        </div>
        <h3>${esc(ch.title)}</h3>
        <p class="muted">${esc(ch.introStory.slice(0, 145))}...</p>
        <div class="node-metrics">
          <span>Chặng: <strong>${doneStages}/${totalStages}</strong></span>
          <span>Boss: <strong>${bestScore ? `${bestScore.best}/${bestScore.total}` : "Chưa đấu"}</strong></span>
        </div>
        <div class="mini-progress">
          <div class="mini-progress-fill" style="width: ${Math.round((doneStages / totalStages) * 100)}%; background:${ch.color}"></div>
        </div>
        <button class="btn ${unlocked ? "btn-gold" : "btn-disabled"} btn-open-ch" data-ch="${ch.id}" style="width:100%;" ${unlocked ? "" : "disabled"}>
          ${unlocked ? `⚔️ Tiến vào Chương ${ch.id} →` : "Vượt Boss chương trước (≥60%) để mở"}
        </button>
      </div>
    `;
  }

  function renderMap() {
    const wrongCount = saveData.wrongQuestions.length;
    const quickBtns = CHAPTERS.map((ch) => {
      const unlocked = isChapterUnlocked(ch.id);
      const doneStages = countCompletedStagesInChapter(ch);
      const bestScore = saveData.chapterScores[ch.id];
      const allDone = doneStages === ch.stages.length && bestScore && bestScore.passed;
      const sel = ui.mapSelectedId === ch.id;
      return `
        <button class="map-chip-btn ${sel ? "active" : ""} ${allDone ? "done" : ""} ${unlocked ? "" : "locked"}" data-map-ch="${ch.id}" style="--ch-color: ${ch.color}">
          <span>${allDone ? "★" : unlocked ? "●" : "🔒"}</span>
          <span>${esc(ch.code)}: ${esc(ch.shortTitle)}</span>
        </button>
      `;
    }).join("");

    return `
      <section class="console-screen map-screen">
        <div class="overworld-layout full-height">
          <div class="pixel-map-frame">
            <canvas id="pixel-map-canvas" width="480" height="270"></canvas>
            <div class="pixel-map-caption">Nhấp lên thành trì CH.1 – CH.9 trên bản đồ để điều khiển nhân vật di chuyển</div>
          </div>
          <aside class="quest-panel" id="map-quest-panel">
            ${renderMapQuestPanelInner()}
          </aside>
        </div>

        <div class="map-bottom-dock">
          <div class="map-quick-strip" id="map-quick-strip">${quickBtns}</div>
          <div class="map-dock-actions">
            <label class="free-mode-toggle">
              <input type="checkbox" id="chk-free-mode" ${saveData.freeMode ? "checked" : ""} />
              <span>Mở tự do 9 chương</span>
            </label>
            <button class="btn btn-primary btn-sm" id="btn-practical-quiz">⚖️ Tình huống thực tế</button>
            <button class="btn btn-gold btn-sm" id="btn-comprehensive-exam">🏆 Thi thử 25 câu</button>
            <button class="btn btn-outline btn-sm ${wrongCount === 0 ? "btn-disabled" : ""}" id="btn-wrong-bank" ${wrongCount === 0 ? "disabled" : ""}>
              ♻️ Câu sai (${wrongCount})
            </button>
          </div>
        </div>
      </section>
    `;
  }

  function renderChapterHub() {
    const ch = getChapter(ui.chapterId);
    const doneCount = countCompletedStagesInChapter(ch);
    const bestScore = saveData.chapterScores[ch.id];

    const stagesHtml = ch.stages
      .map((st, idx) => {
        const done = !!saveData.completedStages[st.id];
        return `
          <div class="stage-item ${done ? "done" : ""}">
            <div class="stage-num">${done ? "✓" : idx + 1}</div>
            <div class="stage-meta">
              <h4>${esc(st.title)}</h4>
              <p>${esc(st.narrator)}</p>
            </div>
            <button class="btn btn-primary btn-sm btn-open-stage" data-stage="${idx}">
              ${done ? "Đi lại →" : "Vào chặng →"}
            </button>
          </div>
        `;
      })
      .join("");

    return `
      <section class="console-screen hub-screen" style="--ch-color: ${ch.color}">
        <div class="hub-hero">
          <img src="assets/pixel/bg_ch${ch.id}.png" alt="${esc(ch.shortTitle)}" class="hub-bg-img pixel-art" />
          <div class="hub-info">
            <div class="hub-tags">
              <span class="node-badge">${esc(ch.code)} • ${esc(ch.slides)}</span>
              <span class="chip">Đã xong ${doneCount}/${ch.stages.length} chặng</span>
              ${bestScore ? `<span class="chip">Boss: ${bestScore.best}/${bestScore.total}</span>` : ""}
            </div>
            <h2>${esc(ch.title)}</h2>
            <p class="story-box">${esc(ch.introStory)}</p>
            <div class="hub-cta">
              <button class="btn btn-tts btn-sm" id="btn-read-ch-intro">🔊 Nghe dẫn nhập</button>
              <button class="btn btn-primary" id="btn-continue-stage">
                ${doneCount < ch.stages.length ? `⚔️ Bắt đầu Chặng ${doneCount + 1}` : "▶ Ôn lại từ Chặng 1"}
              </button>
              <button class="btn btn-gold" id="btn-start-boss">👹 Đấu Boss: ${esc(ch.bossName)} (${ch.quiz.length} câu)</button>
            </div>
          </div>
        </div>

        <div class="stage-list scroll-panel">
          <h3>Các chặng hành trình trong chương</h3>
          ${stagesHtml}
        </div>
      </section>
    `;
  }

  function renderStageWaypointsHtml(ch, st) {
    const totalSteps = st.cards.length + 1;
    const dots = [];
    for (let i = 0; i < totalSteps; i++) {
      const isGate = i === st.cards.length;
      const active = i === ui.cardIdx;
      const done = i < ui.cardIdx || !!saveData.completedStages[st.id];
      dots.push(`
        <button class="waypoint-dot ${active ? "active" : ""} ${done ? "done" : ""} ${isGate ? "gate" : ""}" data-stop="${i}">
          ${isGate ? "⚡ Cổng KT" : `Trạm ${i + 1}`}
        </button>
      `);
    }
    return dots.join("");
  }

  function renderStageDialogueInner(ch, st) {
    const isQuickCheck = ui.cardIdx >= st.cards.length;
    const ttsSpeaking = TTS.getState().status === "speaking";
    const celebratePortrait = isQuickCheck && ui.quickCheckAnswer === st.quickCheck.correctIndex;

    if (!isQuickCheck) {
      const card = st.cards[ui.cardIdx];
      const pages = buildDialoguePages(ch, st, card, ui.cardIdx);
      const safePageIdx = Math.max(0, Math.min(pages.length - 1, ui.pageIdx));
      ui.pageIdx = safePageIdx;
      const page = pages[safePageIdx];
      const isLastPage = safePageIdx >= pages.length - 1;
      const isFirstGlobal = ui.cardIdx === 0 && safePageIdx === 0;
      const speaker = page.speaker || "npc";
      const portraitSrc = speaker === "hero" ? "assets/pixel/hero_portrait.png" : "assets/pixel/npc_portrait.png";
      const speakerLabel = speaker === "hero" ? "Tập sự Công Lý" : `Hộ Vệ ${ch.code}`;

      return `
        <article class="comic-bubble speaker-${speaker}" id="active-comic-bubble" data-speaker="${speaker}" style="--ch-color: ${ch.color}">
          <div class="comic-head">
            <div class="comic-speaker-left">
              <div class="comic-avatar ${ttsSpeaking ? "speaking" : ""}">
                <img src="${portraitSrc}" alt="${esc(speakerLabel)}" class="pixel-art" />
              </div>
              <div class="comic-title-wrap">
                <span class="comic-speaker-pill">${esc(speakerLabel)}</span>
                <span class="comic-card-title">${esc(card.title)} • <small>${esc(page.tag)}</small></span>
              </div>
            </div>
            <div class="comic-head-right">
              <button class="comic-mini-btn" id="btn-open-codex" title="Xem toàn bộ thẻ kiến thức này">📖 Toàn bộ</button>
              <span class="comic-status-pill ${ttsSpeaking ? "live" : ""}" id="rpg-speaking-badge">
                ${ttsSpeaking ? "🔊 Đang đọc..." : `${safePageIdx + 1}/${pages.length}`}
              </span>
            </div>
          </div>

          <div class="comic-body" id="rpg-typewriter-box" title="Nhấp để hiện hết chữ ngay">
            <p class="comic-lead">
              <span id="rpg-typewriter-text">${esc(page.lead)}</span>
            </p>
            ${
              page.highlight
                ? `<div class="comic-highlight">${esc(page.highlight)}</div>`
                : ""
            }
            ${
              page.bullets && page.bullets.length
                ? `<ul class="comic-bullets">
                    ${page.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}
                  </ul>`
                : ""
            }
            ${
              page.keyNote
                ? `<div class="comic-keynote">💡 ${esc(page.keyNote)}</div>`
                : ""
            }
          </div>

          <div class="comic-actions">
            <div class="comic-act-left">
              <button class="comic-btn comic-btn-ghost" id="btn-prev-page" ${isFirstGlobal ? "disabled" : ""}>← Lùi</button>
              <button class="comic-btn comic-btn-tts" id="btn-read-current-card">🔊 Đọc lại</button>
            </div>
            <button class="comic-btn comic-btn-next" id="btn-next-page">
              ${
                !isLastPage
                  ? `Tiếp thoại (${safePageIdx + 1}/${pages.length}) ▼`
                  : ui.cardIdx === st.cards.length - 1
                  ? "Tới Cổng KT →"
                  : "Trạm tiếp →"
              }
            </button>
          </div>
          <div class="comic-bubble-tail" aria-hidden="true"></div>
        </article>
      `;
    } else {
      const qc = st.quickCheck;
      const answered = ui.quickCheckAnswer !== null;
      const isRight = ui.quickCheckAnswer === qc.correctIndex;
      const speaker = celebratePortrait ? "hero" : "gate";
      const portraitSrc = celebratePortrait ? "assets/pixel/hero_portrait.png" : "assets/pixel/npc_portrait.png";
      const speakerLabel = celebratePortrait ? "Tập sự Công Lý" : `Cổng ${ch.code}`;
      const leadText = celebratePortrait
        ? `Tập sự Công Lý: "Tuyệt vời! Cổng Tri Thức đã mở khóa (+30 XP)!"`
        : `Hộ Vệ ${ch.shortTitle}: "Lữ khách đã tới Cổng Kiểm Tra Nhanh! Hãy chọn đáp án đúng để mở đường."`;

      return `
        <article class="comic-bubble is-quickcheck speaker-${speaker}" id="active-comic-bubble" data-speaker="${speaker}" style="--ch-color: ${ch.color}">
          <div class="comic-head">
            <div class="comic-speaker-left">
              <div class="comic-avatar ${ttsSpeaking ? "speaking" : ""}">
                <img src="${portraitSrc}" alt="${esc(speakerLabel)}" class="pixel-art" />
              </div>
              <div class="comic-title-wrap">
                <span class="comic-speaker-pill">${esc(speakerLabel)}</span>
                <span class="comic-card-title">⚡ CỔNG KIỂM TRA NHANH • +30 XP</span>
              </div>
            </div>
            <div class="comic-head-right">
              <span class="comic-status-pill ${ttsSpeaking ? "live" : ""}" id="rpg-speaking-badge">
                ${ttsSpeaking ? "🔊 Đang đọc..." : "Chọn 1 đáp án"}
              </span>
            </div>
          </div>

          <div class="comic-body" id="rpg-typewriter-box" title="Nhấp để hiện hết chữ ngay">
            <p class="comic-lead"><span id="rpg-typewriter-text">${esc(leadText)}</span></p>
            <div class="comic-qc-question">${esc(qc.question)}</div>
            <div class="options-grid jrpg-2x2">
              ${qc.options
                .map((opt, idx) => {
                  let cls = "option-btn";
                  if (answered) {
                    if (idx === qc.correctIndex) cls += " is-correct";
                    else if (idx === ui.quickCheckAnswer) cls += " is-wrong";
                  }
                  return `<button class="${cls} btn-qc-opt" data-idx="${idx}" ${answered ? "disabled" : ""}>
                    <span class="opt-key">${String.fromCharCode(65 + idx)}</span>
                    <span>${esc(opt)}</span>
                  </button>`;
                })
                .join("")}
            </div>
            ${
              answered
                ? `<div class="feedback-box ${isRight ? "ok" : "bad"}">
                    <div class="feedback-title">${isRight ? "🎉 Chính xác! +30 XP" : "❌ Chưa đúng"}</div>
                    <p>${esc(qc.explanation)}</p>
                  </div>`
                : ""
            }
          </div>

          <div class="comic-actions">
            <div class="comic-act-left">
              <button class="comic-btn comic-btn-ghost" id="btn-prev-page">← Trạm trước</button>
              <button class="comic-btn comic-btn-tts" id="btn-read-current-card">🔊 Đọc câu hỏi</button>
            </div>
            <button class="comic-btn comic-btn-next" id="btn-finish-stage" ${answered ? "" : "disabled"}>
              ${ui.stageIdx < ch.stages.length - 1 ? "Sang chặng tiếp →" : "Đấu Boss ⚔️"}
            </button>
          </div>
          <div class="comic-bubble-tail" aria-hidden="true"></div>
        </article>
      `;
    }
  }

  function renderStage() {
    const ch = getChapter(ui.chapterId);
    const st = ch.stages[ui.stageIdx];

    return `
      <section class="console-screen stage-screen" style="--ch-color: ${ch.color}">
        <div class="game-stage-viewport">
          <canvas id="pixel-stage-canvas" width="480" height="270"></canvas>

          <div class="viewport-top-overlay">
            <button class="btn-hud btn-sm" id="btn-back-ch-hub">← ${esc(ch.code)}</button>
            <span class="viewport-stage-pill">${esc(st.title)}</span>
            <div class="waypoint-bar" id="waypoint-bar-slot">
              ${renderStageWaypointsHtml(ch, st)}
            </div>
          </div>

          <div id="stage-dialogue-slot" class="comic-bubble-layer">
            ${renderStageDialogueInner(ch, st)}
          </div>

          <div class="viewport-dpad-overlay">
            <button class="btn-dpad" id="btn-dpad-left" title="Giữ ← hoặc A để đi lùi">◀</button>
            <button class="btn-dpad" id="btn-dpad-jump" title="Nhấn ↑ hoặc W để nhảy">⬆</button>
            <button class="btn-dpad" id="btn-dpad-right" title="Giữ → hoặc D để đi tới">▶</button>
          </div>

          <div class="viewport-hint-overlay">A/D hoặc ←/→ đi • Space đọc lại • Enter tiếp thoại</div>
        </div>
      </section>
    `;
  }

  function renderQuizDynamicInner(qs) {
    const q = qs.questions[qs.index];
    const answered = qs.selected !== null;
    const isRight = qs.selected === q.correctIndex;

    return `
      <article class="rpg-narrator-dock jrpg-command-window">
        <div class="rpg-speaker-bar">
          <span class="rpg-speaker-name">⚔️ ${esc(qs.title)} • Câu ${qs.index + 1}/${qs.questions.length} (${esc(q.chapterTitle || "")})</span>
          <div class="rpg-bar-right">
            ${qs.mode === "chapter" ? `<span class="hud-chip">❤️ ${qs.hp}/${qs.maxHp}</span>` : ""}
            <span class="hud-chip">🔥 Combo ${qs.combo}</span>
            <button class="btn btn-tts btn-sm" id="btn-read-quiz-q">🔊 Đọc câu hỏi</button>
            <button class="btn-hud btn-sm" id="btn-exit-quiz">Thoát</button>
          </div>
        </div>

        <div class="rpg-dialogue-scroll">
          <div class="quiz-cat-row">
            <span class="quiz-cat-badge ${(q.category === "Tình huống thực tế" || q.category === "Tính toán pháp lý") ? "is-case" : ""}">${esc(q.category || "Lý thuyết")}</span>
          </div>
          <div class="rpg-qc-question">${esc(q.question)}</div>
          <div class="options-grid jrpg-2x2">
            ${q.options
              .map((opt, idx) => {
                let cls = "option-btn";
                if (answered) {
                  if (idx === q.correctIndex) cls += " is-correct";
                  else if (idx === qs.selected) cls += " is-wrong";
                }
                return `<button class="${cls} btn-quiz-opt" data-idx="${idx}" ${answered ? "disabled" : ""}>
                  <span class="opt-key">${idx + 1} (${String.fromCharCode(65 + idx)})</span>
                  <span>${esc(opt)}</span>
                </button>`;
              })
              .join("")}
          </div>

          ${
            answered
              ? `<div class="feedback-box ${isRight ? "ok" : "bad"}">
                  <div class="feedback-title">${isRight ? "✅ Đòn đánh chuẩn xác!" : "❌ Boss phản đòn!"}</div>
                  <p>${esc(q.explanation)}</p>
                  <div class="feedback-actions">
                    <button class="btn btn-tts btn-sm" id="btn-read-quiz-exp">🔊 Nghe giải thích</button>
                    <button class="btn btn-gold btn-sm" id="btn-next-quiz">
                      ${qs.index < qs.questions.length - 1 ? "Câu tiếp theo (Enter) →" : "Xem kết quả tổng kết →"}
                    </button>
                  </div>
                </div>`
              : `<div class="keyboard-hint">Phím 1–4 để ra đòn • Space để nghe đọc • Enter để sang câu tiếp</div>`
          }
        </div>
      </article>
    `;
  }

  function renderQuiz() {
    const qs = ui.quizState;
    if (!qs) return "";

    if (qs.finished) {
      const total = qs.questions.length;
      const pct = Math.round((qs.score / total) * 100);
      const passed = qs.mode === "chapter" ? qs.score >= Math.ceil(total * 0.6) : pct >= 60;

      let breakdownHtml = "";
      if (qs.mode === "exam") {
        const byCh = {};
        qs.results.forEach((r) => {
          if (!byCh[r.chapterId]) byCh[r.chapterId] = { title: r.chapterTitle, ok: 0, total: 0 };
          byCh[r.chapterId].total += 1;
          if (r.correct) byCh[r.chapterId].ok += 1;
        });
        breakdownHtml = `
          <div class="exam-breakdown">
            <h4>Thống kê theo từng chương</h4>
            <div class="breakdown-list">
              ${Object.keys(byCh)
                .sort((a, b) => Number(a) - Number(b))
                .map((cid) => {
                  const b = byCh[cid];
                  const cpct = Math.round((b.ok / b.total) * 100);
                  return `<div class="bd-row">
                    <span>Ch.${cid}: ${esc(b.title)}</span>
                    <div class="bd-bar"><div class="bd-fill" style="width:${cpct}%"></div></div>
                    <strong>${b.ok}/${b.total}</strong>
                  </div>`;
                })
                .join("")}
            </div>
          </div>
        `;
      }

      const nextCh = qs.chapterId ? CHAPTERS.find((c) => c.id === qs.chapterId + 1) : null;

      return `
        <section class="console-screen result-screen">
          <div class="quiz-result-card">
            <div class="result-badge">${passed ? "🏆" : "📚"}</div>
            <h2>${passed ? "CHIẾN THẮNG XUẤT SẮC!" : "HÃY ÔN LẠI VÀ THỬ LẠI!"}</h2>
            <p class="muted">${esc(qs.title)}</p>
            <div class="result-stats">
              <div class="stat-box"><span>Số câu đúng</span><strong>${qs.score}/${total} (${pct}%)</strong></div>
              <div class="stat-box"><span>Combo tối đa</span><strong>🔥 ${qs.maxCombo}</strong></div>
              <div class="stat-box"><span>XP nhận được</span><strong>+${qs.xpEarned} XP</strong></div>
            </div>
            ${breakdownHtml}
            <div class="result-actions">
              <button class="btn btn-outline" id="btn-retry-quiz">↺ Đấu lại trận này</button>
              ${
                nextCh && (passed || saveData.freeMode)
                  ? `<button class="btn btn-gold" id="btn-next-chapter" data-ch="${nextCh.id}">Sang Chương ${nextCh.id}: ${esc(nextCh.shortTitle)} →</button>`
                  : ""
              }
              <button class="btn btn-ghost" id="btn-quiz-to-map">🗺 Về Bản đồ</button>
            </div>
          </div>
        </section>
      `;
    }

    return `
      <section class="console-screen quiz-screen">
        <div class="game-boss-viewport">
          <canvas id="pixel-boss-canvas" width="480" height="200"></canvas>
        </div>
        <div id="quiz-dynamic-slot" class="stage-dialogue-slot">
          ${renderQuizDynamicInner(qs)}
        </div>
      </section>
    `;
  }

  function renderCodexModal() {
    if (!ui.codexOpen || ui.view !== "stage") return "";
    const ch = getChapter(ui.chapterId);
    const st = ch.stages[ui.stageIdx];
    const card = st && st.cards[ui.cardIdx];
    if (!card) return "";

    return `
      <div class="modal-backdrop" id="codex-backdrop">
        <div class="modal-box rpg-modal">
          <div class="modal-head">
            <h3>📖 Toàn bộ thẻ: ${esc(card.title)} (${esc(card.slideRef)})</h3>
            <button class="btn-hud btn-sm" id="btn-close-codex">✕ Đóng</button>
          </div>
          <div class="codex-scroll">
            <div class="rpg-highlight-callout">${esc(card.summary)}</div>
            <ul class="rpg-bullets">
              ${card.points.map((p) => `<li><span class="diamond">◆</span> <span>${esc(p)}</span></li>`).join("")}
            </ul>
            ${card.keyNote ? `<div class="rpg-keynote">💡 ${esc(card.keyNote)}</div>` : ""}
          </div>
        </div>
      </div>
    `;
  }

  function renderSettingsModal() {
    if (!ui.settingsOpen) return "";
    const t = TTS.getState();
    const bgmMuted = FX.isBgmMuted ? FX.isBgmMuted() : false;
    const viVoices = t.voices.filter((v) => (v.lang || "").toLowerCase().startsWith("vi"));
    const voiceOptions = (viVoices.length ? viVoices : t.voices)
      .map(
        (v) =>
          `<option value="${esc(v.voiceURI)}" ${v.voiceURI === t.voiceURI ? "selected" : ""}>${esc(v.name)} (${esc(v.lang)})</option>`
      )
      .join("");

    return `
      <div class="modal-backdrop" id="settings-backdrop">
        <div class="modal-box rpg-modal">
          <div class="modal-head">
            <h3>⚙ Cài đặt Hệ thống Game & Giọng đọc TTS</h3>
            <button class="btn-hud btn-sm" id="btn-close-settings">✕ Đóng</button>
          </div>
          <div class="settings-grid">
            <label class="setting-row">
              <span>🎙 Tự động đọc TTS khi chuyển trạm/thoại</span>
              <input type="checkbox" id="chk-autoread" ${t.autoRead ? "checked" : ""} />
            </label>
            <label class="setting-row">
              <span>⏩ Tự động bước sang trạm tiếp sau khi đọc hết thẻ</span>
              <input type="checkbox" id="chk-autoadvance" ${saveData.ttsPrefs.autoAdvance ? "checked" : ""} />
            </label>
            <label class="setting-row">
              <span>⚡ Tốc độ giọng đọc</span>
              <select id="sel-tts-rate" class="tts-select">
                ${[0.85, 1.0, 1.15, 1.3, 1.5]
                  .map((r) => `<option value="${r}" ${Math.abs(t.rate - r) < 0.01 ? "selected" : ""}>${r}x</option>`)
                  .join("")}
              </select>
            </label>
            <label class="setting-row">
              <span>🔊 Nguồn TTS</span>
              <select id="sel-tts-engine" class="tts-select">
                <option value="auto" ${t.engine === "auto" ? "selected" : ""}>${t.serverAvailable ? "Tự động (Server VN)" : "Tự động (Google Tiếng Việt Online)"}</option>
                <option value="cloud_google" ${t.engine === "cloud_google" ? "selected" : ""}>Google Tiếng Việt Online (Trực tiếp)</option>
                <option value="webspeech" ${t.engine === "webspeech" ? "selected" : ""}>Trình duyệt (Web Speech API)</option>
                ${
                  t.serverAvailable
                    ? `<option value="server_google" ${t.engine === "server_google" ? "selected" : ""}>Server Google VN</option>
                       <option value="server_espeak" ${t.engine === "server_espeak" ? "selected" : ""}>Server Offline (espeak-ng)</option>`
                    : ""
                }
              </select>
            </label>
            ${
              (t.engine === "webspeech" || (!t.serverAvailable && t.engine === "auto")) && voiceOptions
                ? `<label class="setting-row">
                    <span>🗣 Giọng trình duyệt</span>
                    <select id="sel-web-voice" class="tts-select">${voiceOptions}</select>
                  </label>`
                : ""
            }
            <div class="setting-row">
              <span>🎵 Âm thanh & Nhạc nền 16-bit</span>
              <div style="display:flex; gap:8px;">
                <button class="btn btn-outline btn-sm" id="btn-bgm-toggle">${bgmMuted ? "🎵 Nhạc: Tắt" : "🎵 Nhạc: Bật"}</button>
                <button class="btn btn-outline btn-sm" id="btn-sfx-toggle">${FX.isMuted() ? "🔇 SFX: Tắt" : "🔔 SFX: Bật"}</button>
              </div>
            </div>
            <label class="setting-row">
              <span>🔓 Chế độ Ôn tập tự do (mở cả 9 chương)</span>
              <input type="checkbox" id="chk-free-mode-modal" ${saveData.freeMode ? "checked" : ""} />
            </label>
            <div class="setting-row">
              <span>↺ Đặt lại toàn bộ tiến độ</span>
              <button class="btn btn-outline btn-sm" id="btn-reset-save-modal">Xóa tiến độ</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderSearchModal() {
    if (!ui.searchOpen) return "";
    const q = ui.searchQuery.trim().toLowerCase();
    const matches = [];
    if (q.length >= 2) {
      CHAPTERS.forEach((ch) => {
        ch.stages.forEach((st, sIdx) => {
          st.cards.forEach((card, cIdx) => {
            const hay = `${card.title} ${card.summary} ${card.points.join(" ")} ${card.keyNote || ""}`.toLowerCase();
            if (hay.includes(q)) {
              matches.push({ ch, sIdx, cIdx, st, card });
            }
          });
        });
      });
    }

    return `
      <div class="modal-backdrop" id="search-backdrop">
        <div class="modal-box rpg-modal">
          <div class="modal-head">
            <h3>🔍 Tra cứu nhanh kiến thức 9 Chương</h3>
            <button class="btn-hud btn-sm" id="btn-close-search">✕ Đóng</button>
          </div>
          <input type="text" id="inp-search" class="search-input" placeholder="Nhập từ khóa (vd: thừa kế, tham nhũng, sa thải, đình công, phá sản...)" value="${esc(ui.searchQuery)}" autofocus />
          <div class="search-results">
            ${
              q.length < 2
                ? `<p class="muted">Nhập ít nhất 2 ký tự để tìm trên toàn bộ 153 slide bài giảng.</p>`
                : matches.length === 0
                ? `<p class="muted">Không tìm thấy thẻ nào khớp với "${esc(ui.searchQuery)}".</p>`
                : matches
                    .slice(0, 20)
                    .map(
                      (m) => `
                  <div class="search-item" data-ch="${m.ch.id}" data-stage="${m.sIdx}" data-card="${m.cIdx}">
                    <span class="node-badge">${esc(m.ch.code)} • ${esc(m.card.slideRef)}</span>
                    <strong>${esc(m.card.title)}</strong>
                    <p>${esc(m.card.summary)}</p>
                  </div>
                `
                    )
                    .join("")
            }
          </div>
        </div>
      </div>
    `;
  }

  function goToStageStop(targetIdx) {
    const ch = getChapter(ui.chapterId);
    const st = ch.stages[ui.stageIdx];
    const maxIdx = st.cards.length;
    const clamped = Math.max(0, Math.min(maxIdx, targetIdx));
    ui.cardIdx = clamped;
    ui.pageIdx = 0;
    ui.quickCheckAnswer = null;
    ui.codexOpen = false;
    stopSpeech();
    updateStageDialogueOnly(true);
    if (window.PixelRPG) {
      const doneArr = [];
      for (let i = 0; i < ui.cardIdx; i++) doneArr.push(i);
      window.PixelRPG.syncActiveStop(clamped, doneArr);
    }
    if (TTS.getState().autoRead) speakCurrent(true);
  }

  function advanceDialogueOrStop() {
    const ch = getChapter(ui.chapterId);
    const st = ch.stages[ui.stageIdx];
    if (!st) return;
    if (ui.cardIdx < st.cards.length) {
      const card = st.cards[ui.cardIdx];
      const pages = buildDialoguePages(ch, st, card, ui.cardIdx);
      if (ui.pageIdx < pages.length - 1) {
        FX.playClick();
        ui.pageIdx += 1;
        stopSpeech();
        updateStageDialogueOnly(true);
        if (TTS.getState().autoRead) speakCurrent(true);
        return;
      }
      FX.playClick();
      goToStageStop(ui.cardIdx + 1);
    } else if (ui.quickCheckAnswer !== null) {
      const btnFinish = document.getElementById("btn-finish-stage");
      if (btnFinish) btnFinish.click();
    }
  }

  function prevDialogueOrStop() {
    const ch = getChapter(ui.chapterId);
    const st = ch.stages[ui.stageIdx];
    if (!st) return;
    if (ui.cardIdx < st.cards.length && ui.pageIdx > 0) {
      FX.playClick();
      ui.pageIdx -= 1;
      stopSpeech();
      updateStageDialogueOnly(true);
      if (TTS.getState().autoRead) speakCurrent(true);
    } else if (ui.cardIdx > 0) {
      FX.playClick();
      goToStageStop(ui.cardIdx - 1);
    }
  }

  function bindHudEvents() {
    const goWelcome = document.getElementById("btn-go-welcome");
    if (goWelcome) {
      goWelcome.onclick = () => {
        FX.playClick();
        stopSpeech();
        ui.view = "welcome";
        render();
      };
    }
    const goMap = document.getElementById("btn-go-map");
    if (goMap) {
      goMap.onclick = () => {
        FX.playClick();
        stopSpeech();
        ui.view = "map";
        render();
      };
    }
    const btnTtsPlay = document.getElementById("btn-tts-play");
    if (btnTtsPlay) {
      btnTtsPlay.onclick = () => {
        const st = TTS.getState().status;
        if (st === "speaking" || st === "loading") stopSpeech();
        else speakCurrent(true);
      };
    }
    const btnToggleAuto = document.getElementById("btn-toggle-autoread");
    if (btnToggleAuto) {
      btnToggleAuto.onclick = () => {
        const next = !TTS.getState().autoRead;
        TTS.setAutoRead(next);
        persist();
        btnToggleAuto.classList.toggle("is-active", next);
        btnToggleAuto.textContent = next ? "🎙 Tự đọc: BẬT" : "🎙 Tự đọc: TẮT";
        if (next && TTS.getState().status === "idle") {
          speakCurrent(true);
        }
      };
    }
    const openSearch = document.getElementById("btn-open-search");
    if (openSearch) {
      openSearch.onclick = () => {
        FX.playClick();
        ui.searchOpen = true;
        ui.settingsOpen = false;
        renderOverlaySlots();
        const inp = document.getElementById("inp-search");
        if (inp) inp.focus();
      };
    }
    const openSettings = document.getElementById("btn-open-settings");
    if (openSettings) {
      openSettings.onclick = () => {
        FX.playClick();
        ui.settingsOpen = true;
        ui.searchOpen = false;
        renderOverlaySlots();
      };
    }
    const btnFs = document.getElementById("btn-toggle-fs");
    if (btnFs) {
      btnFs.onclick = () => {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {});
        } else {
          document.exitFullscreen && document.exitFullscreen().catch(() => {});
        }
      };
    }
  }

  function bindMapDynamicEvents() {
    document.querySelectorAll(".btn-open-ch").forEach((b) => {
      b.onclick = () => {
        const chId = Number(b.dataset.ch);
        if (!isChapterUnlocked(chId)) return;
        FX.playClick();
        stopSpeech();
        ui.chapterId = chId;
        ui.view = "chapter";
        render();
      };
    });
    document.querySelectorAll(".map-chip-btn").forEach((b) => {
      b.onclick = () => {
        const chId = Number(b.dataset.mapCh);
        FX.playClick();
        ui.mapSelectedId = chId;
        updateMapQuestPanelOnly();
        if (window.PixelRPG) window.PixelRPG.selectMapChapter(chId);
      };
    });
  }

  function updateMapQuestPanelOnly() {
    const panel = document.getElementById("map-quest-panel");
    if (panel) panel.innerHTML = renderMapQuestPanelInner();
    document.querySelectorAll(".map-chip-btn").forEach((b) => {
      b.classList.toggle("active", Number(b.dataset.mapCh) === ui.mapSelectedId);
    });
    bindMapDynamicEvents();
  }

  function bindStageDynamicEvents() {
    document.querySelectorAll(".waypoint-dot").forEach((dot) => {
      dot.onclick = () => {
        FX.playClick();
        goToStageStop(Number(dot.dataset.stop));
      };
    });

    const twBox = document.getElementById("rpg-typewriter-box");
    if (twBox) twBox.onclick = () => finishTypewriterNow();

    const btnCodex = document.getElementById("btn-open-codex");
    if (btnCodex) {
      btnCodex.onclick = () => {
        FX.playClick();
        ui.codexOpen = true;
        renderOverlaySlots();
      };
    }

    const btnPrev = document.getElementById("btn-prev-page");
    if (btnPrev) btnPrev.onclick = () => prevDialogueOrStop();

    const btnNext = document.getElementById("btn-next-page");
    if (btnNext) btnNext.onclick = () => advanceDialogueOrStop();

    const btnReadCard = document.getElementById("btn-read-current-card");
    if (btnReadCard) btnReadCard.onclick = () => speakCurrent(true);

    document.querySelectorAll(".btn-qc-opt").forEach((b) => {
      b.onclick = () => {
        const ch = getChapter(ui.chapterId);
        const st = ch.stages[ui.stageIdx];
        const idx = Number(b.dataset.idx);
        ui.quickCheckAnswer = idx;
        if (idx === st.quickCheck.correctIndex) {
          FX.playCorrect();
          if (!saveData.completedStages[st.id]) {
            saveData.xp += 30;
          }
          if (window.PixelRPG) window.PixelRPG.triggerCelebrate();
        } else {
          FX.playWrong();
        }
        saveData.completedStages[st.id] = true;
        persist();
        updateStageDialogueOnly(false);
        const xpEl = document.querySelector(".xp-pill");
        if (xpEl) xpEl.textContent = `⭐ ${saveData.xp} XP`;
        if (TTS.getState().autoRead) {
          TTS.speak(st.quickCheck.explanation);
        }
      };
    });

    const btnFinishStage = document.getElementById("btn-finish-stage");
    if (btnFinishStage) {
      btnFinishStage.onclick = () => {
        const ch = getChapter(ui.chapterId);
        const st = ch.stages[ui.stageIdx];
        saveData.completedStages[st.id] = true;
        persist();
        FX.playUnlock();
        if (ui.stageIdx < ch.stages.length - 1) {
          openStage(ui.chapterId, ui.stageIdx + 1);
        } else {
          startChapterQuiz(ui.chapterId);
        }
      };
    }
  }

  function positionComicBubble(anchors) {
    const bubble = document.getElementById("active-comic-bubble");
    const canvas = document.getElementById("pixel-stage-canvas");
    const viewport = document.querySelector(".game-stage-viewport");
    if (!bubble || !canvas || !viewport) return;

    const a =
      anchors ||
      (window.PixelRPG && window.PixelRPG.getStageAnchors && window.PixelRPG.getStageAnchors()) || {
        hero: { nx: 0.25, ny: 0.68 },
        npc: { nx: 0.35, ny: 0.68 },
        gate: { nx: 0.65, ny: 0.62 }
      };

    const speaker = bubble.dataset.speaker || "npc";
    const target = speaker === "hero" ? a.hero : speaker === "gate" ? a.gate : a.npc;
    const cRect = canvas.getBoundingClientRect();
    const vRect = viewport.getBoundingClientRect();
    if (!cRect.width || !cRect.height || !vRect.width || !vRect.height) return;

    const sx = cRect.left - vRect.left + target.nx * cRect.width;
    const sy = cRect.top - vRect.top + target.ny * cRect.height;
    const showLeft = cRect.left - vRect.left + (300 / 480) * cRect.width;
    const showBottom = cRect.top - vRect.top + (114 / 270) * cRect.height;

    const bw = bubble.offsetWidth;
    const bh = bubble.offsetHeight;

    let top = sy - bh - 18;
    top = Math.max(46, Math.min(vRect.height - bh - 54, top));

    let left = sx - bw * 0.5;
    const minLeft = Math.max(12, cRect.left - vRect.left + 10);
    const maxLeft = Math.min(vRect.width - bw - 12, cRect.left - vRect.left + cRect.width - bw - 10);
    left = Math.max(minLeft, Math.min(maxLeft, left));

    if (top < showBottom + 6 && left + bw > showLeft - 10) {
      const shifted = showLeft - bw - 12;
      if (shifted >= minLeft) left = shifted;
    }

    const tailX = Math.max(24, Math.min(bw - 24, sx - left));
    bubble.style.left = `${Math.round(left)}px`;
    bubble.style.top = `${Math.round(top)}px`;
    bubble.style.setProperty("--tail-x", `${Math.round(tailX)}px`);
    bubble.classList.add("is-positioned");
  }

  function updateStageDialogueOnly(runTypewriter) {
    const ch = getChapter(ui.chapterId);
    const st = ch.stages[ui.stageIdx];
    const slot = document.getElementById("stage-dialogue-slot");
    const wpSlot = document.getElementById("waypoint-bar-slot");
    if (!slot) {
      render();
      return;
    }
    clearTypewriter();
    slot.innerHTML = renderStageDialogueInner(ch, st);
    const twBox = document.getElementById("rpg-typewriter-box");
    if (twBox) twBox.scrollTop = 0;
    if (wpSlot) wpSlot.innerHTML = renderStageWaypointsHtml(ch, st);
    if (runTypewriter) {
      const twEl = document.getElementById("rpg-typewriter-text");
      if (twEl) startTypewriter(twEl.textContent);
    }
    bindStageDynamicEvents();
    requestAnimationFrame(() => positionComicBubble());
  }

  function bindQuizDynamicEvents() {
    const btnExitQuiz = document.getElementById("btn-exit-quiz");
    if (btnExitQuiz) {
      btnExitQuiz.onclick = () => {
        FX.playClick();
        stopSpeech();
        ui.view = ui.quizState && ui.quizState.mode === "chapter" ? "chapter" : "map";
        render();
      };
    }
    const btnReadQuizQ = document.getElementById("btn-read-quiz-q");
    if (btnReadQuizQ) btnReadQuizQ.onclick = () => speakCurrent(false);

    document.querySelectorAll(".btn-quiz-opt").forEach((b) => {
      b.onclick = () => handleQuizAnswer(Number(b.dataset.idx));
    });
    const btnReadQuizExp = document.getElementById("btn-read-quiz-exp");
    if (btnReadQuizExp) {
      btnReadQuizExp.onclick = () => {
        const q = ui.quizState.questions[ui.quizState.index];
        TTS.speak(q.explanation);
      };
    }
    const btnNextQuiz = document.getElementById("btn-next-quiz");
    if (btnNextQuiz) btnNextQuiz.onclick = () => advanceQuiz();

    const btnRetryQuiz = document.getElementById("btn-retry-quiz");
    if (btnRetryQuiz) {
      btnRetryQuiz.onclick = () => {
        FX.playClick();
        if (ui.quizState.mode === "chapter") startChapterQuiz(ui.quizState.chapterId);
        else if (ui.quizState.mode === "exam") startComprehensiveExam();
        else if (ui.quizState.mode === "practical") startPracticalQuiz();
        else startWrongBankReview();
      };
    }
    const btnNextCh = document.getElementById("btn-next-chapter");
    if (btnNextCh) {
      btnNextCh.onclick = () => {
        FX.playUnlock();
        stopSpeech();
        ui.chapterId = Number(btnNextCh.dataset.ch);
        ui.view = "chapter";
        render();
      };
    }
    const btnQuizToMap = document.getElementById("btn-quiz-to-map");
    if (btnQuizToMap) {
      btnQuizToMap.onclick = () => {
        FX.playClick();
        stopSpeech();
        ui.view = "map";
        render();
      };
    }
  }

  function updateQuizCardOnly() {
    const qs = ui.quizState;
    const slot = document.getElementById("quiz-dynamic-slot");
    if (!slot || !qs || qs.finished) {
      render();
      return;
    }
    slot.innerHTML = renderQuizDynamicInner(qs);
    const xpEl = document.querySelector(".xp-pill");
    if (xpEl) xpEl.textContent = `⭐ ${saveData.xp} XP`;
    bindQuizDynamicEvents();
  }

  function bindOverlayEvents() {
    const sBack = document.getElementById("search-backdrop");
    if (sBack) sBack.onclick = (e) => { if (e.target === sBack) { ui.searchOpen = false; renderOverlaySlots(); } };
    const sClose = document.getElementById("btn-close-search");
    if (sClose) sClose.onclick = () => { ui.searchOpen = false; renderOverlaySlots(); };
    const inpSearch = document.getElementById("inp-search");
    if (inpSearch) {
      inpSearch.oninput = (e) => {
        ui.searchQuery = e.target.value;
        const pos = e.target.selectionStart;
        renderOverlaySlots();
        const fresh = document.getElementById("inp-search");
        if (fresh) {
          fresh.focus();
          try { fresh.setSelectionRange(pos, pos); } catch (_) {}
        }
      };
    }
    document.querySelectorAll(".search-item").forEach((item) => {
      item.onclick = () => {
        FX.playClick();
        ui.searchOpen = false;
        ui.view = "stage";
        ui.chapterId = Number(item.dataset.ch);
        ui.stageIdx = Number(item.dataset.stage);
        ui.cardIdx = Number(item.dataset.card);
        ui.pageIdx = 0;
        ui.quickCheckAnswer = null;
        stopSpeech();
        render();
        if (TTS.getState().autoRead) speakCurrent(true);
      };
    });

    const cBack = document.getElementById("codex-backdrop");
    if (cBack) cBack.onclick = (e) => { if (e.target === cBack) { ui.codexOpen = false; renderOverlaySlots(); } };
    const cClose = document.getElementById("btn-close-codex");
    if (cClose) cClose.onclick = () => { ui.codexOpen = false; renderOverlaySlots(); };

    const stBack = document.getElementById("settings-backdrop");
    if (stBack) stBack.onclick = (e) => { if (e.target === stBack) { ui.settingsOpen = false; renderOverlaySlots(); } };
    const stClose = document.getElementById("btn-close-settings");
    if (stClose) stClose.onclick = () => { ui.settingsOpen = false; renderOverlaySlots(); };

    const chkAuto = document.getElementById("chk-autoread");
    if (chkAuto) {
      chkAuto.onchange = (e) => {
        TTS.setAutoRead(e.target.checked);
        persist();
        const hudBtn = document.getElementById("btn-toggle-autoread");
        if (hudBtn) {
          hudBtn.classList.toggle("is-active", e.target.checked);
          hudBtn.textContent = e.target.checked ? "🎙 Tự đọc: BẬT" : "🎙 Tự đọc: TẮT";
        }
      };
    }
    const chkAdv = document.getElementById("chk-autoadvance");
    if (chkAdv) {
      chkAdv.onchange = (e) => {
        saveData.ttsPrefs.autoAdvance = e.target.checked;
        persist();
      };
    }
    const selRate = document.getElementById("sel-tts-rate");
    if (selRate) {
      selRate.onchange = (e) => {
        TTS.setRate(Number(e.target.value));
        persist();
      };
    }
    const selEngine = document.getElementById("sel-tts-engine");
    if (selEngine) {
      selEngine.onchange = (e) => {
        stopSpeech();
        TTS.setEngine(e.target.value);
        persist();
        renderOverlaySlots();
      };
    }
    const selVoice = document.getElementById("sel-web-voice");
    if (selVoice) {
      selVoice.onchange = (e) => {
        TTS.setWebVoice(e.target.value);
        persist();
      };
    }
    const btnBgm = document.getElementById("btn-bgm-toggle");
    if (btnBgm && FX.setBgmMuted) {
      btnBgm.onclick = () => {
        FX.setBgmMuted(!FX.isBgmMuted());
        if (!FX.isBgmMuted()) syncBgmForView();
        persist();
        btnBgm.textContent = FX.isBgmMuted() ? "🎵 Nhạc: Tắt" : "🎵 Nhạc: Bật";
      };
    }
    const btnSfx = document.getElementById("btn-sfx-toggle");
    if (btnSfx) {
      btnSfx.onclick = () => {
        FX.setMuted(!FX.isMuted());
        persist();
        btnSfx.textContent = FX.isMuted() ? "🔇 SFX: Tắt" : "🔔 SFX: Bật";
      };
    }
    const chkFreeModal = document.getElementById("chk-free-mode-modal");
    if (chkFreeModal) {
      chkFreeModal.onchange = (e) => {
        saveData.freeMode = e.target.checked;
        persist();
        if (ui.view === "map") render();
      };
    }
    const btnResetModal = document.getElementById("btn-reset-save-modal");
    if (btnResetModal) {
      btnResetModal.onclick = () => {
        if (window.confirm("Bạn muốn xóa toàn bộ tiến độ XP và điểm số để chơi lại từ Chương 1?")) {
          saveData = Storage.reset();
          FX.setMuted(false);
          if (FX.setBgmMuted) FX.setBgmMuted(false);
          ui.mapSelectedId = 1;
          ui.settingsOpen = false;
          render();
        }
      };
    }
  }

  function renderOverlaySlots() {
    const slot = document.getElementById("overlay-modals-slot");
    if (!slot) return;
    slot.innerHTML = `${renderSearchModal()}${renderSettingsModal()}${renderCodexModal()}`;
    bindOverlayEvents();
  }

  function bindEvents() {
    bindHudEvents();

    const btnStart = document.getElementById("btn-start-journey");
    if (btnStart) {
      btnStart.onclick = () => {
        FX.playUnlock();
        stopSpeech();
        ui.view = "map";
        render();
      };
    }
    const btnWelcomeTts = document.getElementById("btn-welcome-tts");
    if (btnWelcomeTts) btnWelcomeTts.onclick = () => speakCurrent(false);

    const chkFree = document.getElementById("chk-free-mode");
    if (chkFree) {
      chkFree.onchange = (e) => {
        saveData.freeMode = e.target.checked;
        persist();
        render();
      };
    }
    const btnPractical = document.getElementById("btn-practical-quiz");
    if (btnPractical) {
      btnPractical.onclick = () => {
        FX.playClick();
        startPracticalQuiz();
      };
    }
    const btnExam = document.getElementById("btn-comprehensive-exam");
    if (btnExam) {
      btnExam.onclick = () => {
        FX.playClick();
        startComprehensiveExam();
      };
    }
    const btnWrong = document.getElementById("btn-wrong-bank");
    if (btnWrong) {
      btnWrong.onclick = () => {
        FX.playClick();
        startWrongBankReview();
      };
    }
    bindMapDynamicEvents();

    const btnReadIntro = document.getElementById("btn-read-ch-intro");
    if (btnReadIntro) btnReadIntro.onclick = () => speakCurrent(false);

    const btnContStage = document.getElementById("btn-continue-stage");
    if (btnContStage) {
      btnContStage.onclick = () => {
        FX.playClick();
        const ch = getChapter(ui.chapterId);
        const firstIncomplete = ch.stages.findIndex((s) => !saveData.completedStages[s.id]);
        openStage(ui.chapterId, firstIncomplete >= 0 ? firstIncomplete : 0);
      };
    }
    const btnBoss = document.getElementById("btn-start-boss");
    if (btnBoss) {
      btnBoss.onclick = () => {
        FX.playUnlock();
        startChapterQuiz(ui.chapterId);
      };
    }
    document.querySelectorAll(".btn-open-stage").forEach((b) => {
      b.onclick = () => {
        FX.playClick();
        openStage(ui.chapterId, Number(b.dataset.stage));
      };
    });

    const btnBackCh = document.getElementById("btn-back-ch-hub");
    if (btnBackCh) {
      btnBackCh.onclick = () => {
        FX.playClick();
        stopSpeech();
        ui.view = "chapter";
        render();
      };
    }

    const dpadLeft = document.getElementById("btn-dpad-left");
    const dpadRight = document.getElementById("btn-dpad-right");
    const dpadJump = document.getElementById("btn-dpad-jump");
    const bindDpad = (btn, dir) => {
      if (!btn || !window.PixelRPG) return;
      const start = (e) => {
        e.preventDefault();
        window.PixelRPG.setMoveInput(dir);
      };
      const stop = () => window.PixelRPG.setMoveInput(0);
      btn.onmousedown = start;
      btn.onmouseup = stop;
      btn.onmouseleave = stop;
      btn.ontouchstart = start;
      btn.ontouchend = stop;
      btn.ontouchcancel = stop;
    };
    bindDpad(dpadLeft, -1);
    bindDpad(dpadRight, 1);
    if (dpadJump && window.PixelRPG) {
      dpadJump.onclick = () => {
        FX.playClick();
        window.PixelRPG.triggerJump();
      };
    }

    bindStageDynamicEvents();
    bindQuizDynamicEvents();
    bindOverlayEvents();
  }

  function handleQuizAnswer(idx) {
    const qs = ui.quizState;
    if (!qs || qs.selected !== null || qs.finished) return;
    const q = qs.questions[qs.index];
    qs.selected = idx;
    const correct = idx === q.correctIndex;
    qs.results.push({ chapterId: q.chapterId, chapterTitle: q.chapterTitle, correct });

    if (correct) {
      FX.playCorrect();
      qs.score += 1;
      qs.combo += 1;
      if (qs.combo > qs.maxCombo) qs.maxCombo = qs.combo;
      const gain = 20 + Math.min(20, (qs.combo - 1) * 5);
      qs.xpEarned += gain;
      saveData.xp += gain;
      if (qs.mode === "wrong_review") {
        removeWrongQuestion(q.chapterId, q.id);
      }
    } else {
      FX.playWrong();
      qs.combo = 0;
      if (qs.mode === "chapter") {
        qs.hp = Math.max(0, qs.hp - 1);
      }
      addWrongQuestion(q.chapterId, q.id);
    }
    persist();
    if (window.PixelRPG) {
      const bossHpPct = Math.max(0, Math.round(((qs.questions.length - qs.score) / qs.questions.length) * 100));
      window.PixelRPG.triggerBossHit(correct);
      window.PixelRPG.updateBossState({ heroHp: qs.hp, bossHpPct });
    }
    updateQuizCardOnly();
    if (TTS.getState().autoRead) {
      TTS.speak(`${correct ? "Chính xác." : "Chưa chính xác."} ${q.explanation}`);
    }
  }

  function advanceQuiz() {
    const qs = ui.quizState;
    if (!qs || qs.finished) return;
    stopSpeech();

    if (qs.index < qs.questions.length - 1 && (qs.mode !== "chapter" || qs.hp > 0)) {
      FX.playClick();
      qs.index += 1;
      qs.selected = null;
      updateQuizCardOnly();
      if (TTS.getState().autoRead) speakCurrent(false);
      return;
    }

    qs.finished = true;
    const total = qs.questions.length;
    const passed = qs.score >= Math.ceil(total * 0.6);
    if (qs.mode === "chapter") {
      const prev = saveData.chapterScores[qs.chapterId] || { best: 0, total, passed: false };
      saveData.chapterScores[qs.chapterId] = {
        best: Math.max(prev.best, qs.score),
        total,
        passed: prev.passed || passed
      };
      if (passed && saveData.unlockedChapter <= qs.chapterId && qs.chapterId < CHAPTERS.length) {
        saveData.unlockedChapter = qs.chapterId + 1;
        saveData.xp += 60;
        qs.xpEarned += 60;
      }
      persist();
    }
    if (passed) FX.playVictory();
    else FX.playWrong();
    render();
  }

  function mountActiveCanvas() {
    if (!window.PixelRPG) return;
    if (ui.view === "welcome") {
      const c = document.getElementById("pixel-title-canvas");
      if (c && window.PixelRPG.mountTitle) window.PixelRPG.mountTitle(c);
    } else if (ui.view === "map") {
      const c = document.getElementById("pixel-map-canvas");
      if (c && window.PixelRPG.mountWorldMap) {
        const chData = CHAPTERS.map((ch) => {
          const doneStages = countCompletedStagesInChapter(ch);
          const bestScore = saveData.chapterScores[ch.id];
          return {
            id: ch.id,
            shortTitle: ch.shortTitle,
            unlocked: isChapterUnlocked(ch.id),
            completed: doneStages === ch.stages.length && bestScore && bestScore.passed
          };
        });
        window.PixelRPG.mountWorldMap(c, {
          chapters: chData,
          selectedId: ui.mapSelectedId,
          onSelectChapter: (chId) => {
            FX.playClick();
            ui.mapSelectedId = chId;
            updateMapQuestPanelOnly();
          }
        });
      }
    } else if (ui.view === "stage") {
      const canvas = document.getElementById("pixel-stage-canvas");
      const ch = getChapter(ui.chapterId);
      const st = ch.stages[ui.stageIdx];
      const doneArr = [];
      for (let i = 0; i < ui.cardIdx; i++) doneArr.push(i);
      window.PixelRPG.mountStage(canvas, {
        chapterId: ch.id,
        stageIdx: ui.stageIdx,
        stopsCount: st.cards.length + 1,
        activeStop: ui.cardIdx,
        completedStops: doneArr,
        isSpeaking: TTS.getState().status === "speaking",
        onFrameAnchors: (anchors) => positionComicBubble(anchors),
        onReachStop: (stopIdx) => {
          if (ui.cardIdx !== stopIdx) {
            FX.playClick();
            ui.cardIdx = stopIdx;
            ui.pageIdx = 0;
            ui.quickCheckAnswer = null;
            stopSpeech();
            updateStageDialogueOnly(true);
            if (TTS.getState().autoRead) speakCurrent(true);
          }
        }
      });
      requestAnimationFrame(() => positionComicBubble());
      const twEl = document.getElementById("rpg-typewriter-text");
      if (twEl) startTypewriter(twEl.textContent);
    } else if (ui.view === "quiz" && ui.quizState && !ui.quizState.finished) {
      const canvas = document.getElementById("pixel-boss-canvas");
      const qs = ui.quizState;
      const q = qs.questions[qs.index];
      const bossHpPct = Math.max(0, Math.round(((qs.questions.length - qs.score) / qs.questions.length) * 100));
      window.PixelRPG.mountBoss(canvas, {
        chapterId: qs.chapterId || (q && q.chapterId) || 1,
        bossName: qs.title,
        heroHp: qs.hp,
        heroMaxHp: qs.maxHp,
        bossHpPct,
        isSpeaking: TTS.getState().status === "speaking"
      });
    } else {
      window.PixelRPG.unmount();
    }
  }

  function render() {
    const app = document.getElementById("app");
    if (!app) return;

    clearTypewriter();
    clearAutoAdvance();
    if (window.PixelRPG) window.PixelRPG.unmount();

    let mainHtml = "";
    if (ui.view === "welcome") mainHtml = renderWelcome();
    else if (ui.view === "map") mainHtml = renderMap();
    else if (ui.view === "chapter") mainHtml = renderChapterHub();
    else if (ui.view === "stage") mainHtml = renderStage();
    else if (ui.view === "quiz") mainHtml = renderQuiz();

    app.innerHTML = `
      <div class="game-console">
        ${renderTopHud()}
        <main class="console-main">${mainHtml}</main>
      </div>
      <div id="overlay-modals-slot">${renderSearchModal()}${renderSettingsModal()}${renderCodexModal()}</div>
    `;
    bindEvents();
    mountActiveCanvas();
    syncBgmForView();
  }

  window.addEventListener("keydown", (e) => {
    if (ui.searchOpen || ui.settingsOpen || ui.codexOpen) {
      if (e.key === "Escape") {
        ui.searchOpen = false;
        ui.settingsOpen = false;
        ui.codexOpen = false;
        renderOverlaySlots();
      }
      return;
    }
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA")) {
      return;
    }
    if (e.code === "Space") {
      e.preventDefault();
      const st = TTS.getState().status;
      if (st === "speaking" || st === "loading") stopSpeech();
      else speakCurrent(true);
      return;
    }
    if (ui.view === "stage") {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        if (window.PixelRPG) window.PixelRPG.setMoveInput(-1);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        if (window.PixelRPG) window.PixelRPG.setMoveInput(1);
      } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        e.preventDefault();
        if (window.PixelRPG && window.PixelRPG.triggerJump) window.PixelRPG.triggerJump();
      } else if (e.key === "Enter") {
        advanceDialogueOrStop();
      }
      return;
    }
    if (ui.view === "quiz" && ui.quizState && !ui.quizState.finished) {
      if (["1", "2", "3", "4"].includes(e.key) && ui.quizState.selected === null) {
        handleQuizAnswer(Number(e.key) - 1);
      } else if (e.key === "Enter" && ui.quizState.selected !== null) {
        advanceQuiz();
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    if (ui.view === "stage" && window.PixelRPG) {
      if (["ArrowLeft", "ArrowRight", "a", "A", "d", "D"].includes(e.key)) {
        window.PixelRPG.setMoveInput(0);
      }
    }
  });

  document.addEventListener("fullscreenchange", () => {
    const btnFs = document.getElementById("btn-toggle-fs");
    if (btnFs) btnFs.textContent = document.fullscreenElement ? "🗗 Thoát Full" : "⛶ Toàn màn hình";
  });

  TTS.onStateChange((snap) => {
    if (window.PixelRPG) {
      window.PixelRPG.setSpeaking(snap.status === "speaking");
    }
    if (FX.setBgmDucked) {
      FX.setBgmDucked(snap.status === "speaking" || snap.status === "loading");
    }
    const badge = document.getElementById("rpg-speaking-badge");
    if (badge) {
      badge.classList.toggle("live", snap.status === "speaking");
      if (snap.status === "speaking") badge.textContent = "🔊 Đang đọc...";
    }
    const portFrame = document.querySelector(".rpg-portrait-frame");
    if (portFrame) {
      portFrame.classList.toggle("speaking", snap.status === "speaking");
    }
    const comicAvatar = document.querySelector(".comic-avatar");
    if (comicAvatar) {
      comicAvatar.classList.toggle("speaking", snap.status === "speaking");
    }
    const btnTts = document.getElementById("btn-tts-play");
    if (btnTts) {
      const isSp = snap.status === "speaking" || snap.status === "loading";
      btnTts.classList.toggle("is-speaking", isSp);
      btnTts.textContent = isSp ? "⏹ Dừng TTS" : "🔊 Đọc (Space)";
    }
  });

  window.addEventListener("resize", () => {
    if (ui.view === "stage") positionComicBubble();
  });

  document.addEventListener("DOMContentLoaded", async () => {
    render();
    await TTS.init(saveData.ttsPrefs);
    render();
  });
})();
