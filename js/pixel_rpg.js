window.PixelRPG = (function () {
  const STOP_START_X = 95;
  const STOP_STEP_X = 165;
  const GROUND_Y = 234;

  const CH_COLORS = {
    1: { accent: "#60a5fa", glow: "rgba(96, 165, 250, 0.35)", particle: "#fde047" },
    2: { accent: "#2dd4bf", glow: "rgba(45, 212, 191, 0.35)", particle: "#5eead4" },
    3: { accent: "#f87171", glow: "rgba(248, 113, 113, 0.35)", particle: "#fb923c" },
    4: { accent: "#fbbf24", glow: "rgba(251, 191, 36, 0.40)", particle: "#fde047" },
    5: { accent: "#818cf8", glow: "rgba(129, 140, 248, 0.35)", particle: "#fde68a" },
    6: { accent: "#4ade80", glow: "rgba(74, 222, 128, 0.35)", particle: "#fbcfe8" },
    7: { accent: "#c084fc", glow: "rgba(192, 132, 252, 0.35)", particle: "#fde047" },
    8: { accent: "#fb923c", glow: "rgba(251, 146, 60, 0.35)", particle: "#fed7aa" },
    9: { accent: "#38bdf8", glow: "rgba(56, 189, 248, 0.35)", particle: "#bae6fd" }
  };

  const TOPIC_MAP = {
    "1-0-0": "building", "1-0-1": "scales", "1-0-2": "pillars",
    "1-1-0": "constitution", "1-1-1": "pillars",
    "1-2-0": "book", "1-2-1": "scales",
    "2-0-0": "book", "2-0-1": "pillars",
    "2-1-0": "stamp", "2-1-1": "pillars",
    "2-2-0": "handshake", "2-2-1": "handshake",
    "3-0-0": "warning",
    "3-1-0": "warning", "3-1-1": "gavel",
    "3-2-0": "gavel",
    "4-0-0": "constitution", "4-0-1": "constitution",
    "4-1-0": "shield", "4-1-1": "chart",
    "4-2-0": "pillars", "4-2-1": "building",
    "5-0-0": "building", "5-0-1": "building",
    "5-1-0": "stamp",
    "5-2-0": "warning", "5-2-1": "gavel",
    "5-3-0": "shield", "5-3-1": "shield",
    "6-0-0": "handshake", "6-0-1": "property",
    "6-1-0": "property", "6-1-1": "contract",
    "6-2-0": "contract", "6-2-1": "gavel",
    "7-0-0": "gavel", "7-0-1": "warning",
    "7-1-0": "gavel", "7-1-1": "building",
    "7-2-0": "shield", "7-2-1": "pillars",
    "8-0-0": "labor", "8-0-1": "contract",
    "8-1-0": "warning", "8-1-1": "shield",
    "8-2-0": "handshake", "8-2-1": "labor",
    "9-0-0": "chart", "9-0-1": "building",
    "9-1-0": "handshake", "9-1-1": "chart",
    "9-2-0": "scales"
  };

  // Coordinates of the 9 Chapter Citadels on the 480x270 Overworld Map
  const MAP_NODES = [
    { id: 1, x: 54,  y: 196, label: "CH.1" },
    { id: 2, x: 102, y: 138, label: "CH.2" },
    { id: 3, x: 158, y: 184, label: "CH.3" },
    { id: 4, x: 204, y: 108, label: "CH.4" },
    { id: 5, x: 256, y: 156, label: "CH.5" },
    { id: 6, x: 306, y: 88,  label: "CH.6" },
    { id: 7, x: 348, y: 168, label: "CH.7" },
    { id: 8, x: 396, y: 118, label: "CH.8" },
    { id: 9, x: 434, y: 186, label: "CH.9" }
  ];

  const IMG_CACHE = {};
  let preloaded = false;

  function getAsset(relPath) {
    if (!IMG_CACHE[relPath]) {
      const img = new Image();
      img.src = relPath;
      IMG_CACHE[relPath] = img;
    }
    return IMG_CACHE[relPath];
  }

  function preloadAssets() {
    if (preloaded) return;
    preloaded = true;
    for (let i = 1; i <= 9; i++) {
      getAsset(`assets/pixel/bg_ch${i}.png`);
    }
    getAsset("assets/pixel/hero_sheet.png");
    getAsset("assets/pixel/npc_scholar_sheet.png");
    getAsset("assets/pixel/boss_guardian_sheet.png");
    getAsset("assets/pixel/boss_gavel_sheet.png");
  }

  function imgReady(img) {
    return !!(img && img.complete && img.naturalWidth > 0);
  }

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawLpcFrame(ctx, sheetImg, row, col, dx, dy, size) {
    const x = Math.round(dx);
    const y = Math.round(dy);
    // Ground contact shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(x + size * 0.5, y + size - 3, size * 0.24, size * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();

    if (imgReady(sheetImg)) {
      ctx.drawImage(sheetImg, col * 64, row * 64, 64, 64, x, y, size, size);
    } else {
      // Crisp fallback silhouette while loading
      px(ctx, x + size * 0.34, y + size * 0.25, size * 0.32, size * 0.55, "#3b82f6");
      px(ctx, x + size * 0.38, y + size * 0.14, size * 0.24, size * 0.2, "#fcd5b5");
    }
  }

  function drawMirroredParallaxBg(ctx, bgImg, camX, W, H, parallaxFactor) {
    if (!imgReady(bgImg)) {
      px(ctx, 0, 0, W, H, "#1e293b");
      return;
    }
    const shift = Math.floor(camX * parallaxFactor);
    const span = W * 2;
    const cycle = ((shift % span) + span) % span;

    // Draw seamless alternating normal + horizontally mirrored background tiles
    for (let k = -1; k <= 2; k++) {
      const tileX = k * W - cycle;
      if (tileX + W < 0 || tileX > W) continue;
      const isMirrored = Math.abs(k) % 2 === 1;
      if (isMirrored) {
        ctx.save();
        ctx.translate(tileX + W, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(bgImg, 0, 0, W, H);
        ctx.restore();
      } else {
        ctx.drawImage(bgImg, tileX, 0, W, H);
      }
    }
  }

  function drawTopicIconBadge(ctx, key, tick, cx, cy, accent) {
    const x = Math.round(cx);
    const y = Math.round(cy + Math.sin(tick * 0.08) * 2.5);

    // Warm radial lantern aura
    const grad = ctx.createRadialGradient(x, y, 2, x, y, 28);
    grad.addColorStop(0, "rgba(251, 191, 36, 0.38)");
    grad.addColorStop(1, "rgba(251, 191, 36, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(x - 28, y - 28, 56, 56);

    // Ornate 16-bit pedestal badge
    px(ctx, x - 20, y - 18, 40, 34, "rgba(15, 23, 42, 0.88)");
    ctx.strokeStyle = accent || "#fbbf24";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 19.5, y - 17.5, 39, 33);

    if (key === "scales") {
      const tilt = Math.round(Math.sin(tick * 0.09) * 2);
      px(ctx, x - 1, y - 12, 2, 20, "#fbbf24");
      px(ctx, x - 7, y + 8, 14, 3, "#d97706");
      px(ctx, x - 13, y - 9 + tilt, 26, 2, "#fbbf24");
      px(ctx, x - 14, y - 2 + tilt, 7, 4, "#fde047");
      px(ctx, x + 7, y - 2 - tilt, 7, 4, "#fde047");
    } else if (key === "book") {
      px(ctx, x - 12, y - 10, 11, 16, "#2563eb");
      px(ctx, x + 1, y - 10, 11, 16, "#3b82f6");
      px(ctx, x - 10, y - 8, 8, 12, "#ffffff");
      px(ctx, x + 2, y - 8, 8, 12, "#f8fafc");
      const sy = y - 14 - ((tick * 0.25) % 6);
      px(ctx, x - 3, sy, 2, 2, "#fde047");
      px(ctx, x + 4, sy + 2, 2, 2, "#fde047");
    } else if (key === "pillars") {
      const lit = Math.floor(tick / 14) % 3;
      for (let i = 0; i < 3; i++) {
        px(ctx, x - 11 + i * 9, y - 8, 5, 15, i === lit ? "#fbbf24" : "#94a3b8");
      }
      px(ctx, x - 14, y - 12, 28, 4, "#e2e8f0");
      px(ctx, x - 14, y + 7, 28, 3, "#cbd5e1");
    } else if (key === "handshake") {
      const pulse = Math.floor(tick / 8) % 3;
      px(ctx, x - 12, y - 8, 5, 5, "#93c5fd");
      px(ctx, x - 13, y - 2, 7, 10, "#2563eb");
      px(ctx, x + 7, y - 8, 5, 5, "#86efac");
      px(ctx, x + 6, y - 2, 7, 10, "#16a34a");
      px(ctx, x - 5, y + 2, 10, 2, "#fbbf24");
      px(ctx, x - 3 + pulse * 3, y + 1, 2, 4, "#fde047");
    } else if (key === "gavel") {
      const strike = (tick % 32) > 20 ? 3 : -2;
      px(ctx, x - 9, y + 6, 18, 4, "#92400e");
      px(ctx, x - 7, y - 7 + strike, 10, 6, "#d97706");
      px(ctx, x + 2, y - 5 + strike, 9, 3, "#fbbf24");
      if (strike > 0) {
        px(ctx, x - 12, y + 2, 3, 2, "#fde047");
        px(ctx, x + 9, y + 2, 3, 2, "#fde047");
      }
    } else if (key === "warning") {
      const flash = Math.floor(tick / 10) % 2 === 0;
      px(ctx, x - 2, y - 11, 4, 4, flash ? "#ef4444" : "#fbbf24");
      px(ctx, x - 6, y - 7, 12, 4, flash ? "#ef4444" : "#fbbf24");
      px(ctx, x - 10, y - 2, 20, 8, flash ? "#ef4444" : "#fbbf24");
      px(ctx, x - 1, y - 6, 2, 6, "#ffffff");
      px(ctx, x - 1, y + 2, 2, 2, "#ffffff");
    } else if (key === "constitution") {
      px(ctx, x - 9, y - 12, 18, 21, "#dc2626");
      px(ctx, x - 7, y - 12, 2, 21, "#991b1b");
      const starCol = Math.floor(tick / 10) % 2 ? "#fde047" : "#fbbf24";
      px(ctx, x - 2, y - 5, 4, 4, starCol);
      px(ctx, x - 4, y - 3, 8, 2, starCol);
    } else if (key === "stamp") {
      const drop = Math.floor(tick / 15) % 2 === 0 ? 3 : -2;
      px(ctx, x - 10, y + 4, 20, 6, "#ffffff");
      px(ctx, x - 5, y - 10 + drop, 10, 4, "#4338ca");
      px(ctx, x - 3, y - 14 + drop, 6, 4, "#fbbf24");
      if (drop > 0) px(ctx, x - 4, y + 6, 8, 2, "#ef4444");
    } else if (key === "shield") {
      px(ctx, x - 8, y - 11, 16, 14, "#14b8a6");
      px(ctx, x - 5, y + 3, 10, 4, "#0f766e");
      px(ctx, x - 2, y + 7, 4, 3, "#0f766e");
      px(ctx, x - 2, y - 7, 4, 8, "#fef08a");
      px(ctx, x - 5, y - 4, 10, 2, "#fef08a");
    } else if (key === "property") {
      px(ctx, x - 12, y - 1, 14, 10, "#bbf7d0");
      px(ctx, x - 14, y - 5, 18, 4, "#16a34a");
      px(ctx, x + 5, y - 7, 5, 5, "#fbbf24");
      px(ctx, x + 7, y - 2, 2, 8, "#fbbf24");
    } else if (key === "contract") {
      px(ctx, x - 10, y - 10, 15, 19, "#ffffff");
      px(ctx, x - 8, y - 6, 10, 2, "#64748b");
      px(ctx, x - 8, y - 2, 8, 2, "#64748b");
      const penX = x + ((tick / 4) % 7) - 3;
      px(ctx, penX, y + 2, 7, 2, "#f59e0b");
    } else if (key === "labor") {
      px(ctx, x - 9, y - 3, 18, 5, "#f97316");
      px(ctx, x - 6, y - 8, 12, 5, "#fb923c");
      px(ctx, x - 11, y + 2, 22, 3, "#fed7aa");
      px(ctx, x - 3, y + 6, 6, 5, "#14b8a6");
    } else if (key === "chart") {
      const h1 = 5 + (Math.floor(tick / 8) % 3);
      const h2 = 10 + (Math.floor(tick / 10) % 4);
      const h3 = 15 + (Math.floor(tick / 6) % 4);
      px(ctx, x - 10, y + 9 - h1, 5, h1, "#38bdf8");
      px(ctx, x - 2, y + 9 - h2, 5, h2, "#22d3ee");
      px(ctx, x + 6, y + 9 - h3, 5, h3, "#fbbf24");
    } else {
      px(ctx, x - 12, y - 12, 24, 24, "#1e293b");
      px(ctx, x - 8, y - 8, 16, 16, "#38bdf8");
    }
  }

  let rafId = null;
  let state = null;
  let boundCanvas = null;
  let canvasClickHandler = null;

  function unmount() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (boundCanvas && canvasClickHandler) {
      try {
        boundCanvas.removeEventListener("click", canvasClickHandler);
      } catch (_) {}
    }
    boundCanvas = null;
    canvasClickHandler = null;
    state = null;
  }

  // 1. TITLE SCREEN SHOWCASE (480x270)
  function mountTitle(canvas) {
    unmount();
    if (!canvas) return;
    preloadAssets();
    const ctx = canvas.getContext("2d");
    const W = canvas.width || 480;
    const H = canvas.height || 270;
    const fireflies = Array.from({ length: 18 }, (_, i) => ({
      x: (i * 29) % W,
      y: 40 + ((i * 37) % 150),
      speed: 0.25 + (i % 4) * 0.12
    }));

    state = { mode: "title", tick: 0 };
    function loop() {
      if (!state || state.mode !== "title") return;
      state.tick += 1;
      const t = state.tick;
      ctx.imageSmoothingEnabled = false;
      drawMirroredParallaxBg(ctx, getAsset("assets/pixel/bg_ch1.png"), t * 0.4, W, H, 1);

      // Sunbeam glow
      const beam = ctx.createLinearGradient(0, 0, W * 0.6, H);
      beam.addColorStop(0, "rgba(253, 224, 71, 0.20)");
      beam.addColorStop(1, "rgba(253, 224, 71, 0)");
      ctx.fillStyle = beam;
      ctx.fillRect(0, 0, W, H);

      // Hero breathing on sunlit square
      const heroImg = getAsset("assets/pixel/hero_sheet.png");
      const breathe = Math.floor(t / 28) % 2;
      drawLpcFrame(ctx, heroImg, 0, 0, 86, GROUND_Y - 62 + breathe, 64);

      // Drifting golden fireflies
      fireflies.forEach((f, idx) => {
        const fx = (f.x + t * f.speed) % W;
        const fy = f.y + Math.sin(t * 0.05 + idx) * 6;
        px(ctx, fx, fy, 2, 2, (Math.floor(t / 12) + idx) % 2 === 0 ? "#fde047" : "#bae6fd");
      });

      rafId = requestAnimationFrame(loop);
    }
    rafId = requestAnimationFrame(loop);
  }

  // 2. OVERWORLD REGION MAP (480x270)
  function mountWorldMap(canvas, config) {
    unmount();
    if (!canvas) return;
    preloadAssets();
    const ctx = canvas.getContext("2d");
    const W = canvas.width || 480;
    const H = canvas.height || 270;

    const chapters = config.chapters || [];
    const selectedId = config.selectedId || 1;
    const startNode = MAP_NODES.find((n) => n.id === selectedId) || MAP_NODES[0];

    state = {
      mode: "map",
      chapters,
      selectedId,
      onSelectChapter: config.onSelectChapter || null,
      heroX: startNode.x,
      heroY: startNode.y + 10,
      targetX: startNode.x,
      targetY: startNode.y + 10,
      tick: 0
    };

    boundCanvas = canvas;
    canvasClickHandler = (e) => {
      if (!state || state.mode !== "map") return;
      const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
      if (!rect || !rect.width) return;
      const mx = ((e.clientX - rect.left) / rect.width) * W;
      const my = ((e.clientY - rect.top) / rect.height) * H;
      let best = null;
      let bestDist = 34;
      for (const n of MAP_NODES) {
        const d = Math.hypot(mx - n.x, my - n.y);
        if (d < bestDist) {
          bestDist = d;
          best = n;
        }
      }
      if (best) {
        selectMapChapter(best.id);
        if (state.onSelectChapter) state.onSelectChapter(best.id);
      }
    };
    try {
      canvas.addEventListener("click", canvasClickHandler);
    } catch (_) {}

    function loop() {
      if (!state || state.mode !== "map") return;
      state.tick += 1;
      const t = state.tick;
      const dx = state.targetX - state.heroX;
      const dy = state.targetY - state.heroY;
      const dist = Math.hypot(dx, dy);
      const moving = dist > 2;
      if (moving) {
        state.heroX += (dx / dist) * 2.6;
        state.heroY += (dy / dist) * 2.6;
      } else {
        state.heroX = state.targetX;
        state.heroY = state.targetY;
      }

      ctx.imageSmoothingEnabled = false;
      // 16-bit Ocean background
      px(ctx, 0, 0, W, H, "#0c4a6e");
      for (let wy = 14; wy < H; wy += 26) {
        for (let wx = ((t * 0.4 + wy) % 48) - 24; wx < W; wx += 48) {
          px(ctx, wx, wy, 14, 2, "rgba(186, 230, 253, 0.25)");
        }
      }

      // Painted Emerald Island Continent
      ctx.fillStyle = "#d97706"; // sandy beach rim
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(24, 34, W - 48, H - 56, 36) : ctx.rect(24, 34, W - 48, H - 56);
      ctx.fill();
      ctx.fillStyle = "#166534"; // dark grass rim
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(29, 39, W - 58, H - 66, 32) : ctx.rect(29, 39, W - 58, H - 66);
      ctx.fill();
      ctx.fillStyle = "#15803d"; // main meadow
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(34, 44, W - 68, H - 76, 28) : ctx.rect(34, 44, W - 68, H - 76);
      ctx.fill();

      // Decorative pixel mountain peaks & trees
      const peaks = [[76, 86], [134, 68], [262, 74], [362, 66], [418, 82]];
      peaks.forEach(([mx, my]) => {
        px(ctx, mx - 14, my + 12, 28, 8, "#475569");
        px(ctx, mx - 10, my + 4, 20, 8, "#64748b");
        px(ctx, mx - 5, my - 2, 10, 6, "#f8fafc");
      });
      const trees = [[54, 134], [122, 214], [198, 202], [292, 208], [392, 212], [234, 68]];
      trees.forEach(([tx, ty]) => {
        px(ctx, tx - 2, ty + 6, 4, 6, "#78350f");
        px(ctx, tx - 7, ty - 2, 14, 9, "#14532d");
        px(ctx, tx - 5, ty - 6, 10, 6, "#22c55e");
      });

      // Winding cobblestone road connecting Ch.1 -> Ch.9
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 10;
      ctx.beginPath();
      MAP_NODES.forEach((n, idx) => (idx === 0 ? ctx.moveTo(n.x, n.y) : ctx.lineTo(n.x, n.y)));
      ctx.stroke();

      ctx.strokeStyle = "#fde68a";
      ctx.lineWidth = 6;
      ctx.beginPath();
      MAP_NODES.forEach((n, idx) => (idx === 0 ? ctx.moveTo(n.x, n.y) : ctx.lineTo(n.x, n.y)));
      ctx.stroke();

      // Draw 9 Citadels
      MAP_NODES.forEach((n) => {
        const info = state.chapters.find((c) => c.id === n.id) || { unlocked: n.id === 1, completed: false };
        const isSel = state.selectedId === n.id;

        if (isSel) {
          const pulse = 18 + Math.sin(t * 0.14) * 3;
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(n.x, n.y - 4, pulse, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Citadel pixel structure
        const roofCol = info.completed ? "#fbbf24" : info.unlocked ? "#3b82f6" : "#475569";
        const wallCol = info.unlocked ? "#e2e8f0" : "#64748b";
        px(ctx, n.x - 11, n.y - 10, 22, 14, wallCol);
        px(ctx, n.x - 13, n.y - 15, 26, 6, roofCol);
        px(ctx, n.x - 7, n.y - 20, 14, 5, roofCol);
        px(ctx, n.x - 3, n.y - 3, 6, 7, "#0f172a");

        // Badge label
        px(ctx, n.x - 13, n.y + 8, 26, 11, isSel ? "#f59e0b" : "rgba(15, 23, 42, 0.85)");
        ctx.fillStyle = isSel ? "#0f172a" : "#f8fafc";
        ctx.font = "bold 8px monospace";
        ctx.textAlign = "center";
        ctx.fillText(n.label, n.x, n.y + 16);

        if (info.completed) {
          px(ctx, n.x + 8, n.y - 22, 5, 5, "#22c55e");
        } else if (!info.unlocked) {
          px(ctx, n.x + 8, n.y - 22, 5, 6, "#94a3b8");
        }
      });

      // Hero token on overworld
      const heroImg = getAsset("assets/pixel/hero_sheet.png");
      const walkRow = dx < -0.2 ? 1 : 0;
      const walkCol = moving ? 1 + (Math.floor(t / 5) % 8) : 0;
      drawLpcFrame(ctx, heroImg, walkRow, walkCol, state.heroX - 16, state.heroY - 26, 32);

      rafId = requestAnimationFrame(loop);
    }
    rafId = requestAnimationFrame(loop);
  }

  function selectMapChapter(chId) {
    if (!state || state.mode !== "map") return;
    const node = MAP_NODES.find((n) => n.id === chId);
    if (!node) return;
    state.selectedId = chId;
    state.targetX = node.x;
    state.targetY = node.y + 10;
  }

  // 3. SIDE-SCROLLING 16-BIT STAGE EXPLORATION (480x270)
  function mountStage(canvas, config) {
    unmount();
    if (!canvas) return;
    preloadAssets();
    const ctx = canvas.getContext("2d");
    const W = canvas.width || 480;
    const H = canvas.height || 270;
    const stopsCount = Math.max(1, config.stopsCount || 2);
    const activeStop = Math.min(stopsCount - 1, Math.max(0, config.activeStop || 0));
    const worldMaxX = STOP_START_X + (stopsCount - 1) * STOP_STEP_X + 120;

    state = {
      mode: "stage",
      canvas,
      ctx,
      W,
      H,
      chapterId: config.chapterId || 1,
      stageIdx: config.stageIdx || 0,
      stopsCount,
      activeStop,
      completedStops: new Set(config.completedStops || []),
      isSpeaking: !!config.isSpeaking,
      onReachStop: config.onReachStop || null,
      onFrameAnchors: config.onFrameAnchors || null,
      anchors: null,
      lastAnchorSig: "",
      heroX: STOP_START_X + activeStop * STOP_STEP_X - 68,
      targetX: STOP_START_X + activeStop * STOP_STEP_X - 68,
      heroYOffset: 0,
      heroVy: 0,
      autoWalking: false,
      autoTargetStop: activeStop,
      moveInput: 0,
      facingLeft: false,
      moving: false,
      camX: 0,
      tick: 0,
      celebrateTimer: 0,
      particles: [],
      popups: [],
      ambients: Array.from({ length: 16 }, (_, i) => ({
        x: (i * 47) % (worldMaxX + 120),
        y: 32 + ((i * 29) % 165),
        speed: 0.15 + (i % 3) * 0.1
      }))
    };

    state.camX = Math.max(0, Math.min(worldMaxX - W, state.heroX - W * 0.35));

    boundCanvas = canvas;
    canvasClickHandler = (e) => {
      if (!state || state.mode !== "stage") return;
      const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
      if (!rect || !rect.width) return;
      const clickWorldX = ((e.clientX - rect.left) / rect.width) * W + state.camX;
      let nearest = 0;
      let bestDist = Infinity;
      for (let i = 0; i < state.stopsCount; i++) {
        const sx = STOP_START_X + i * STOP_STEP_X;
        const d = Math.abs(clickWorldX - sx);
        if (d < bestDist) {
          bestDist = d;
          nearest = i;
        }
      }
      walkToStop(nearest);
    };
    try {
      canvas.addEventListener("click", canvasClickHandler);
    } catch (_) {}

    function loop() {
      if (!state || state.mode !== "stage") return;
      updateStage();
      renderStage();
      rafId = requestAnimationFrame(loop);
    }

    function updateStage() {
      state.tick += 1;
      const speed = 3.0;
      let moving = false;

      if (state.moveInput !== 0) {
        state.autoWalking = false;
        state.heroX += state.moveInput * speed;
        state.facingLeft = state.moveInput < 0;
        moving = true;
      } else if (state.autoWalking) {
        const dx = state.targetX - state.heroX;
        if (Math.abs(dx) <= speed) {
          state.heroX = state.targetX;
          state.autoWalking = false;
          if (state.autoTargetStop !== state.activeStop) {
            state.activeStop = state.autoTargetStop;
            if (state.onReachStop) state.onReachStop(state.activeStop);
          }
        } else {
          state.heroX += Math.sign(dx) * speed;
          state.facingLeft = dx < 0;
          moving = true;
        }
      }

      const minX = 10;
      const maxX = STOP_START_X + (state.stopsCount - 1) * STOP_STEP_X + 26;
      state.heroX = Math.max(minX, Math.min(maxX, state.heroX));

      if (state.moveInput !== 0) {
        for (let i = 0; i < state.stopsCount; i++) {
          const sx = STOP_START_X + i * STOP_STEP_X - 68;
          if (Math.abs(state.heroX - sx) < 16 && i !== state.activeStop) {
            state.activeStop = i;
            if (state.onReachStop) state.onReachStop(i);
            break;
          }
        }
      }

      // Jump physics
      if (state.heroYOffset < 0 || state.heroVy !== 0) {
        state.heroYOffset += state.heroVy;
        state.heroVy += 0.45;
        if (state.heroYOffset >= 0) {
          state.heroYOffset = 0;
          state.heroVy = 0;
        }
      }

      state.moving = moving;
      if (moving && state.heroYOffset === 0 && state.tick % 12 === 0) {
        if (window.AudioFX && window.AudioFX.playStep) window.AudioFX.playStep();
        state.particles.push({
          x: state.heroX + 26,
          y: GROUND_Y - 4,
          vx: state.facingLeft ? 0.6 : -0.6,
          vy: -0.35,
          life: 16,
          col: "rgba(226, 232, 240, 0.7)"
        });
      }

      const maxCam = Math.max(0, worldMaxX - W);
      const desiredCam = Math.max(0, Math.min(maxCam, state.heroX - W * 0.34));
      state.camX += (desiredCam - state.camX) * 0.14;

      if (state.celebrateTimer > 0) state.celebrateTimer -= 1;

      if (state.isSpeaking && state.tick % 14 === 0) {
        const npcWorldX = STOP_START_X + state.activeStop * STOP_STEP_X;
        state.particles.push({
          x: npcWorldX + 18,
          y: GROUND_Y - 56,
          vx: (Math.random() - 0.5) * 0.4,
          vy: -0.5,
          life: 30,
          col: "#38bdf8"
        });
      }

      state.particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 1;
      });
      state.particles = state.particles.filter((p) => p.life > 0);

      state.popups.forEach((p) => {
        p.y -= 0.45;
        p.life -= 1;
      });
      state.popups = state.popups.filter((p) => p.life > 0);
    }

    function renderStage() {
      const { ctx: c, W: width, H: height, camX, tick } = state;
      const chTheme = CH_COLORS[state.chapterId] || CH_COLORS[1];
      c.imageSmoothingEnabled = false;

      // 1. 16-bit Parallax Environment Background
      const bgImg = getAsset(`assets/pixel/bg_ch${state.chapterId}.png`);
      drawMirroredParallaxBg(c, bgImg, camX, width, height, 0.45);

      // Subtle atmospheric road shading so sprites anchor cleanly
      const roadGrad = c.createLinearGradient(0, GROUND_Y - 30, 0, height);
      roadGrad.addColorStop(0, "rgba(15, 23, 42, 0)");
      roadGrad.addColorStop(1, "rgba(15, 23, 42, 0.35)");
      c.fillStyle = roadGrad;
      c.fillRect(0, GROUND_Y - 30, width, height - (GROUND_Y - 30));

      // Ambient drifting particles
      state.ambients.forEach((a, idx) => {
        const ax = Math.round(((a.x - camX * 0.65 + tick * a.speed) % (width + 40)) - 20);
        const ay = Math.round(a.y + Math.sin(tick * 0.04 + idx) * 5);
        px(c, ax, ay, 2, 2, chTheme.particle);
      });

      const npcImg = getAsset("assets/pixel/npc_scholar_sheet.png");
      let activeScreenX = null;

      // 2. Waypoints, Guardian NPCs & Portal
      for (let i = 0; i < state.stopsCount; i++) {
        const sx = Math.round(STOP_START_X + i * STOP_STEP_X - camX);
        if (sx < -80 || sx > width + 80) continue;

        const isGate = i === state.stopsCount - 1;
        const isActive = i === state.activeStop;
        const isDone = state.completedStops.has(i);
        if (isActive) activeScreenX = sx + 22;

        // Glowing milestone marker on ground
        px(c, sx + 10, GROUND_Y - 3, 24, 5, isActive ? "#fbbf24" : isDone ? "#22c55e" : "#475569");

        if (isGate) {
          // Dimensional Quick-Check Portal
          const pGrad = c.createRadialGradient(sx + 22, GROUND_Y - 40, 4, sx + 22, GROUND_Y - 40, 46);
          pGrad.addColorStop(0, "rgba(56, 189, 248, 0.55)");
          pGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
          c.fillStyle = pGrad;
          c.fillRect(sx - 24, GROUND_Y - 86, 92, 92);

          px(c, sx + 4, GROUND_Y - 72, 36, 70, "#1e293b");
          px(c, sx + 8, GROUND_Y - 68, 28, 66, Math.floor(tick / 8) % 2 === 0 ? "#0284c7" : "#38bdf8");
          const ringY = GROUND_Y - 44 + Math.round(Math.sin(tick * 0.14) * 5);
          px(c, sx + 14, ringY, 16, 22, "#e0f2fe");
          c.fillStyle = "#fde047";
          c.font = "bold 9px monospace";
          c.textAlign = "center";
          c.fillText("CỔNG KT", sx + 22, GROUND_Y - 78);
        } else {
          // Guardian NPC using real multi-frame LPC sheet
          const npcRow = isActive && state.isSpeaking ? 2 : 1;
          const npcCol = isActive && state.isSpeaking ? Math.floor(tick / 8) % 7 : 0;
          drawLpcFrame(c, npcImg, npcRow, npcCol, sx - 6, GROUND_Y - 58, 58);

          // Quest indicator (! or ★)
          const bY = GROUND_Y - 66 + Math.round(Math.sin(tick * 0.12 + i) * 2);
          if (isDone) {
            px(c, sx + 19, bY, 6, 6, "#22c55e");
          } else {
            px(c, sx + 21, bY - 4, 3, 7, "#fbbf24");
            px(c, sx + 21, bY + 5, 3, 3, "#fbbf24");
          }
        }
      }

      // 3. Playable Hero (9-frame walk, idle, jump, celebrate cast)
      const heroImg = getAsset("assets/pixel/hero_sheet.png");
      const hx = Math.round(state.heroX - camX);
      const hy = Math.round(GROUND_Y - 58 + state.heroYOffset);
      let hRow = state.facingLeft ? 1 : 0;
      let hCol = 0;
      if (state.celebrateTimer > 0) {
        hRow = 2;
        hCol = Math.min(6, Math.floor((42 - state.celebrateTimer) / 6));
      } else if (state.moving) {
        hCol = 1 + (Math.floor(tick / 4) % 8);
      }
      drawLpcFrame(c, heroImg, hRow, hCol, hx, hy, 58);

      const activeStopX = STOP_START_X + state.activeStop * STOP_STEP_X - camX;
      const gateStopX = STOP_START_X + (state.stopsCount - 1) * STOP_STEP_X - camX;
      const anchors = {
        hero: { nx: (hx + 29) / width, ny: (hy + 4) / height },
        npc: { nx: (activeStopX + 22) / width, ny: (GROUND_Y - 62) / height },
        gate: { nx: (gateStopX + 22) / width, ny: (GROUND_Y - 76) / height },
        isGate: state.activeStop === state.stopsCount - 1
      };
      state.anchors = anchors;
      if (state.onFrameAnchors) {
        const sig = `${Math.round(anchors.hero.nx * 300)}:${Math.round(anchors.hero.ny * 300)}:${Math.round(anchors.npc.nx * 300)}:${state.activeStop}`;
        if (sig !== state.lastAnchorSig) {
          state.lastAnchorSig = sig;
          state.onFrameAnchors(anchors);
        }
      }

      // 4. Large Animated Topic Illustration Showcase in upper-right of game viewport
      if (window.PixelIllustrations) {
        const isGateStop = state.activeStop === state.stopsCount - 1;
        const meta = window.PixelIllustrations.getTopicMeta(
          state.chapterId,
          state.stageIdx,
          state.activeStop,
          isGateStop
        );
        const boxW = 166;
        const boxH = 98;
        const boxX = width - boxW - 12;
        const boxY = 12;

        if (activeScreenX !== null) {
          c.save();
          c.strokeStyle = "rgba(251, 191, 36, 0.35)";
          c.lineWidth = 1.5;
          c.setLineDash([4, 4]);
          c.beginPath();
          c.moveTo(activeScreenX, GROUND_Y - 68);
          c.lineTo(boxX + 18, boxY + boxH);
          c.stroke();
          c.restore();
        }
        window.PixelIllustrations.drawShowcase(c, meta, tick, boxX, boxY, boxW, boxH);
      }

      // Particles & Floating XP popups
      state.particles.forEach((p) => px(c, p.x - camX, p.y, 3, 3, p.col));
      state.popups.forEach((p) => {
        c.fillStyle = p.col;
        c.font = "bold 11px monospace";
        c.textAlign = "center";
        c.fillText(p.text, Math.round(p.x - camX), Math.round(p.y));
      });
    }

    rafId = requestAnimationFrame(loop);
  }

  function walkToStop(stopIdx) {
    if (!state || state.mode !== "stage") return;
    const clamped = Math.max(0, Math.min(state.stopsCount - 1, stopIdx));
    state.autoTargetStop = clamped;
    state.targetX = STOP_START_X + clamped * STOP_STEP_X - 68;
    state.autoWalking = true;
  }

  function syncActiveStop(stopIdx, completedStops) {
    if (!state || state.mode !== "stage") return;
    if (completedStops) state.completedStops = new Set(completedStops);
    walkToStop(stopIdx);
  }

  function setMoveInput(dir) {
    if (!state || state.mode !== "stage") return;
    state.moveInput = dir;
  }

  function triggerJump() {
    if (!state || state.mode !== "stage") return;
    if (state.heroYOffset === 0 && state.heroVy === 0) {
      state.heroVy = -5.2;
    }
  }

  function setSpeaking(flag) {
    if (!state) return;
    state.isSpeaking = !!flag;
  }

  function triggerCelebrate() {
    if (!state || state.mode !== "stage") return;
    state.celebrateTimer = 42;
    state.popups.push({
      x: state.heroX + 28,
      y: GROUND_Y - 68,
      text: "+30 XP!",
      col: "#fde047",
      life: 54
    });
    for (let i = 0; i < 20; i++) {
      state.particles.push({
        x: state.heroX + 28,
        y: GROUND_Y - 36,
        vx: (Math.random() - 0.5) * 3.0,
        vy: -1.4 - Math.random() * 1.8,
        life: 38,
        col: i % 2 === 0 ? "#fde047" : "#34d399"
      });
    }
  }

  // 4. 16-BIT JRPG BOSS BATTLE ARENA (480x200)
  function mountBoss(canvas, config) {
    unmount();
    if (!canvas) return;
    preloadAssets();
    const ctx = canvas.getContext("2d");
    const W = canvas.width || 480;
    const H = canvas.height || 200;

    state = {
      mode: "boss",
      canvas,
      ctx,
      W,
      H,
      chapterId: config.chapterId || 1,
      bossName: config.bossName || "Boss Chương",
      heroHp: config.heroHp ?? 5,
      heroMaxHp: config.heroMaxHp ?? 5,
      bossHpPct: config.bossHpPct ?? 100,
      isSpeaking: !!config.isSpeaking,
      finished: false,
      passed: false,
      tick: 0,
      shake: 0,
      heroFlash: 0,
      bossFlash: 0,
      heroCastTimer: 0,
      bossCastTimer: 0,
      bannerTimer: 0,
      bannerText: "",
      bannerCol: "#fde047",
      bolt: null,
      particles: [],
      popups: []
    };

    function loop() {
      if (!state || state.mode !== "boss") return;
      state.tick += 1;
      if (state.shake > 0) state.shake -= 1;
      if (state.heroFlash > 0) state.heroFlash -= 1;
      if (state.bossFlash > 0) state.bossFlash -= 1;
      if (state.heroCastTimer > 0) state.heroCastTimer -= 1;
      if (state.bossCastTimer > 0) state.bossCastTimer -= 1;
      if (state.bannerTimer > 0) state.bannerTimer -= 1;

      if (state.bolt) {
        state.bolt.x += state.bolt.vx;
        if (
          (state.bolt.vx > 0 && state.bolt.x >= 352) ||
          (state.bolt.vx < 0 && state.bolt.x <= 108)
        ) {
          if (state.bolt.vx > 0) {
            state.bossFlash = 18;
            state.popups.push({ x: 368, y: 82, text: "-150 DMG!", col: "#fde047", life: 42 });
          } else {
            state.heroFlash = 18;
            state.shake = 10;
            state.popups.push({ x: 108, y: 98, text: "-1 ❤️", col: "#f87171", life: 42 });
          }
          for (let i = 0; i < 16; i++) {
            state.particles.push({
              x: state.bolt.x,
              y: 122,
              vx: (Math.random() - 0.5) * 3.4,
              vy: (Math.random() - 0.5) * 2.8,
              life: 26,
              col: state.bolt.col
            });
          }
          state.bolt = null;
        }
      }

      if (state.finished && state.passed && state.tick % 6 === 0) {
        state.particles.push({
          x: 40 + Math.random() * 400,
          y: 12,
          vx: (Math.random() - 0.5) * 1.2,
          vy: 1.5,
          life: 64,
          col: state.tick % 12 === 0 ? "#fbbf24" : "#38bdf8"
        });
      }

      state.particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 1;
      });
      state.particles = state.particles.filter((p) => p.life > 0);

      state.popups.forEach((p) => {
        p.y -= 0.5;
        p.life -= 1;
      });
      state.popups = state.popups.filter((p) => p.life > 0);

      renderBoss();
      rafId = requestAnimationFrame(loop);
    }

    function renderBoss() {
      const { ctx: c, W: width, H: height, tick } = state;
      const chTheme = CH_COLORS[state.chapterId] || CH_COLORS[1];
      c.imageSmoothingEnabled = false;

      const sx = state.shake > 0 ? Math.round((Math.random() - 0.5) * 6) : 0;
      const sy = state.shake > 0 ? Math.round((Math.random() - 0.5) * 4) : 0;

      c.save();
      c.translate(sx, sy);

      // Chapter 16-bit background cropped into battle stage
      const bgImg = getAsset(`assets/pixel/bg_ch${state.chapterId}.png`);
      if (imgReady(bgImg)) {
        c.drawImage(bgImg, 0, 50, 480, 220, 0, 0, width, height);
      } else {
        px(c, 0, 0, width, height, "#0f172a");
      }

      // Dramatic spotlight battle vignette
      px(c, 0, 0, width, height, "rgba(11, 17, 32, 0.36)");
      const bAura = c.createRadialGradient(368, 126, 8, 368, 126, 72);
      bAura.addColorStop(0, chTheme.glow);
      bAura.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = bAura;
      c.fillRect(290, 50, 160, 150);

      // Hero (left)
      const heroImg = getAsset("assets/pixel/hero_sheet.png");
      let hRow = 0;
      let hCol = 0;
      let hX = 72;
      if (state.heroCastTimer > 0) {
        hRow = 2;
        hCol = Math.min(6, Math.floor((28 - state.heroCastTimer) / 4));
        hX += 14;
      } else if (state.heroFlash > 0) {
        hRow = 3;
        hCol = Math.min(3, Math.floor((18 - state.heroFlash) / 5));
        hX -= 6;
      }
      if (state.heroFlash % 4 < 2) {
        drawLpcFrame(c, heroImg, hRow, hCol, hX, 108, 70);
      }

      // Boss (right) - alternate Sentinel & Legal Golem sheets by chapter parity
      const bossImg = getAsset(
        state.chapterId % 2 === 1
          ? "assets/pixel/boss_guardian_sheet.png"
          : "assets/pixel/boss_gavel_sheet.png"
      );
      let bRow = 1;
      let bCol = 0;
      const bHover = Math.round(Math.sin(tick * 0.09) * 2.5);
      if (state.bossCastTimer > 0) {
        bRow = 2;
        bCol = Math.min(6, Math.floor((28 - state.bossCastTimer) / 4));
      } else if (state.bossFlash > 0) {
        bRow = 3;
        bCol = Math.min(5, Math.floor((18 - state.bossFlash) / 3));
      }
      if (!(state.finished && state.passed && tick % 8 < 4) && state.bossFlash % 4 < 2) {
        drawLpcFrame(c, bossImg, bRow, bCol, 326, 88 + bHover, 88);
      }

      // Energy Beam / Projectile
      if (state.bolt) {
        px(c, state.bolt.x - 10, 128, 20, 6, state.bolt.col);
        px(c, state.bolt.x - 5, 129, 10, 4, "#ffffff");
      }

      // Particles & Floating Damage Popups
      state.particles.forEach((p) => px(c, p.x, p.y, 3, 3, p.col));
      state.popups.forEach((p) => {
        c.fillStyle = p.col;
        c.font = "bold 12px monospace";
        c.textAlign = "center";
        c.fillText(p.text, Math.round(p.x), Math.round(p.y));
      });

      // Top On-Canvas JRPG HP Plates
      // Hero Plate
      px(c, 12, 10, 152, 30, "rgba(15, 23, 42, 0.85)");
      c.strokeStyle = "#3b82f6";
      c.lineWidth = 1.5;
      c.strokeRect(12.5, 10.5, 151, 29);
      c.fillStyle = "#fde68a";
      c.font = "bold 9px monospace";
      c.textAlign = "left";
      c.fillText("TẬP SỰ CÔNG LÝ", 20, 22);
      for (let h = 0; h < Math.min(5, state.heroMaxHp); h++) {
        px(c, 20 + h * 15, 27, 10, 8, h < state.heroHp ? "#ef4444" : "#334155");
      }

      // Boss Plate
      px(c, width - 196, 10, 184, 30, "rgba(15, 23, 42, 0.85)");
      c.strokeStyle = chTheme.accent;
      c.strokeRect(width - 195.5, 10.5, 183, 29);
      c.fillStyle = "#fca5a5";
      c.font = "bold 9px monospace";
      c.textAlign = "right";
      c.fillText(state.bossName.slice(0, 26), width - 18, 22);
      px(c, width - 188, 27, 170, 7, "#334155");
      px(c, width - 188, 27, Math.round(1.7 * state.bossHpPct), 7, "#ef4444");

      // Ace-Attorney style Dramatic Banner on hit
      if (state.bannerTimer > 0) {
        px(c, width / 2 - 74, 46, 148, 22, "rgba(15, 23, 42, 0.92)");
        c.strokeStyle = state.bannerCol;
        c.strokeRect(width / 2 - 73.5, 46.5, 147, 21);
        c.fillStyle = state.bannerCol;
        c.font = "bold 12px monospace";
        c.textAlign = "center";
        c.fillText(state.bannerText, width / 2, 61);
      }

      c.restore();
    }

    rafId = requestAnimationFrame(loop);
  }

  function triggerBossHit(isCorrect) {
    if (!state || state.mode !== "boss") return;
    if (isCorrect) {
      state.heroCastTimer = 28;
      state.bolt = { x: 112, vx: 9.0, col: "#fbbf24" };
      state.bannerText = "CHÍNH XÁC!";
      state.bannerCol = "#fde047";
      state.bannerTimer = 36;
      if (window.AudioFX && window.AudioFX.playSlash) window.AudioFX.playSlash();
    } else {
      state.bossCastTimer = 28;
      state.bolt = { x: 342, vx: -9.0, col: "#ef4444" };
      state.bannerText = "PHẢN ĐÒN!";
      state.bannerCol = "#f87171";
      state.bannerTimer = 36;
      if (window.AudioFX && window.AudioFX.playBossHit) window.AudioFX.playBossHit();
    }
  }

  function updateBossState(opts) {
    if (!state || state.mode !== "boss") return;
    if (typeof opts.heroHp === "number") state.heroHp = opts.heroHp;
    if (typeof opts.bossHpPct === "number") state.bossHpPct = opts.bossHpPct;
    if (typeof opts.finished === "boolean") state.finished = opts.finished;
    if (typeof opts.passed === "boolean") state.passed = opts.passed;
  }

  function getStageAnchors() {
    return state && state.mode === "stage" ? state.anchors : null;
  }

  return {
    mountTitle,
    mountWorldMap,
    selectMapChapter,
    mountStage,
    walkToStop,
    syncActiveStop,
    setMoveInput,
    triggerJump,
    setSpeaking,
    triggerCelebrate,
    getStageAnchors,
    mountBoss,
    triggerBossHit,
    updateBossState,
    unmount
  };
})();
