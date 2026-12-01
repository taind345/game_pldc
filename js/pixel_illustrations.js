window.PixelIllustrations = (function () {
  const CARD_TO_SCENE = {
    // Chương 1: Nhà nước & Pháp luật
    "1-0-0": { key: "state_origin", label: "NGUỒN GỐC NHÀ NƯỚC", accent: "#60a5fa" },
    "1-0-1": { key: "state_features", label: "5 DẤU HIỆU ĐẶC TRƯNG", accent: "#93c5fd" },
    "1-0-2": { key: "state_forms", label: "KIỂU & HÌNH THỨC NN", accent: "#60a5fa" },
    "1-1-0": { key: "vn_state", label: "NHÀ NƯỚC CHXHCN VN", accent: "#fbbf24" },
    "1-1-1": { key: "vn_state", label: "HỆ THỐNG CHÍNH TRỊ", accent: "#f87171" },
    "1-2-0": { key: "law_nature", label: "THUỘC TÍNH PHÁP LUẬT", accent: "#38bdf8" },
    "1-2-1": { key: "law_nature", label: "CHỨC NĂNG & VAI TRÒ", accent: "#60a5fa" },

    // Chương 2: Quy phạm, Văn bản & Quan hệ PL
    "2-0-0": { key: "law_nature", label: "QUY PHẠM PHÁP LUẬT", accent: "#2dd4bf" },
    "2-0-1": { key: "norm_structure", label: "GIẢ ĐỊNH • QĐ • CHẾ TÀI", accent: "#5eead4" },
    "2-1-0": { key: "legal_docs", label: "VĂN BẢN QPPL", accent: "#2dd4bf" },
    "2-1-1": { key: "legal_docs", label: "THẨM QUYỀN & HIỆU LỰC", accent: "#fbbf24" },
    "2-2-0": { key: "legal_relation", label: "QUAN HỆ PHÁP LUẬT", accent: "#5eead4" },
    "2-2-1": { key: "legal_relation", label: "CHỦ THỂ • KHÁCH THỂ", accent: "#2dd4bf" },

    // Chương 3: Vi phạm PL & Trách nhiệm pháp lý
    "3-0-0": { key: "violation", label: "3 DẤU HIỆU VI PHẠM", accent: "#f87171" },
    "3-1-0": { key: "violation", label: "4 YẾU TỐ CẤU THÀNH", accent: "#fb923c" },
    "3-1-1": { key: "violation", label: "CHỦ THỂ & KHÁCH THỂ", accent: "#f87171" },
    "3-2-0": { key: "criminal_law", label: "5 LOẠI TRÁCH NHIỆM PL", accent: "#fbbf24" },

    // Chương 4: Luật Hiến pháp
    "4-0-0": { key: "constitution", label: "LUẬT HIẾN PHÁP", accent: "#f87171" },
    "4-0-1": { key: "vn_state", label: "CHẾ ĐỘ CHÍNH TRỊ", accent: "#fbbf24" },
    "4-1-0": { key: "admin_anticorrupt", label: "QUYỀN CON NGƯỜI • CD", accent: "#fde047" },
    "4-1-1": { key: "business_law", label: "KINH TẾ • VH • KHCN", accent: "#4ade80" },
    "4-2-0": { key: "constitution", label: "6 NGUYÊN TẮC BỘ MÁY", accent: "#fbbf24" },
    "4-2-1": { key: "constitution", label: "5 NHÁNH CƠ QUAN NN", accent: "#f87171" },

    // Chương 5: Luật Hành chính & Chống tham nhũng
    "5-0-0": { key: "admin_anticorrupt", label: "CHẤP HÀNH • ĐIỀU HÀNH", accent: "#818cf8" },
    "5-0-1": { key: "state_forms", label: "CƠ QUAN HÀNH CHÍNH", accent: "#a5b4fc" },
    "5-1-0": { key: "legal_docs", label: "CÔNG CHỨC NHÀ NƯỚC", accent: "#818cf8" },
    "5-2-0": { key: "violation", label: "VI PHẠM HÀNH CHÍNH", accent: "#fb923c" },
    "5-2-1": { key: "legal_docs", label: "XỬ PHẠT & XỬ LÝ HC", accent: "#a5b4fc" },
    "5-3-0": { key: "admin_anticorrupt", label: "7 TỘI THAM NHŨNG", accent: "#f87171" },
    "5-3-1": { key: "admin_anticorrupt", label: "PHÒNG CHỐNG THAM NHŨNG", accent: "#2dd4bf" },

    // Chương 6: Luật Dân sự & Tố tụng DS
    "6-0-0": { key: "legal_relation", label: "TÀI SẢN & NHÂN THÂN", accent: "#4ade80" },
    "6-0-1": { key: "civil_property", label: "3 QUYỀN SỞ HỮU", accent: "#86efac" },
    "6-1-0": { key: "civil_contract", label: "THỪA KẾ THEO DI CHÚC", accent: "#fbbf24" },
    "6-1-1": { key: "civil_property", label: "3 HÀNG THỪA KẾ • 2/3", accent: "#4ade80" },
    "6-2-0": { key: "civil_contract", label: "HỢP ĐỒNG & NGHĨA VỤ", accent: "#86efac" },
    "6-2-1": { key: "criminal_law", label: "5 BƯỚC TỐ TỤNG DS", accent: "#4ade80" },

    // Chương 7: Luật Hình sự & Tố tụng HS
    "7-0-0": { key: "criminal_law", label: "LUẬT HÌNH SỰ • QUYỀN UY", accent: "#c084fc" },
    "7-0-1": { key: "violation", label: "4 DẤU HIỆU TỘI PHẠM", accent: "#e879f9" },
    "7-1-0": { key: "criminal_law", label: "HÌNH PHẠT CÁ NHÂN", accent: "#c084fc" },
    "7-1-1": { key: "business_law", label: "HÌNH PHẠT PHÁP NHÂN", accent: "#a855f7" },
    "7-2-0": { key: "admin_anticorrupt", label: "7 LOẠI TRỪ & MIỄN TNHS", accent: "#2dd4bf" },
    "7-2-1": { key: "norm_structure", label: "GIAI ĐOẠN TỐ TỤNG HS", accent: "#c084fc" },

    // Chương 8: Luật Lao động & BHXH
    "8-0-0": { key: "labor_law", label: "QUAN HỆ LAO ĐỘNG", accent: "#fb923c" },
    "8-0-1": { key: "civil_contract", label: "HỢP ĐỒNG LAO ĐỘNG", accent: "#fdba74" },
    "8-1-0": { key: "violation", label: "KỶ LUẬT & SA THẢI", accent: "#f87171" },
    "8-1-1": { key: "labor_law", label: "5 CHẾ ĐỘ BHXH", accent: "#2dd4bf" },
    "8-2-0": { key: "legal_relation", label: "TRANH CHẤP 7–10 NGÀY", accent: "#fb923c" },
    "8-2-1": { key: "labor_law", label: "ĐÌNH CÔNG HỢP PHÁP", accent: "#fbbf24" },

    // Chương 9: Luật Kinh doanh
    "9-0-0": { key: "business_law", label: "LUẬT KINH DOANH", accent: "#38bdf8" },
    "9-0-1": { key: "state_forms", label: "7 LOẠI DOANH NGHIỆP", accent: "#7dd3fc" },
    "9-1-0": { key: "civil_contract", label: "4 CÁCH GIẢI QUYẾT TC", accent: "#38bdf8" },
    "9-1-1": { key: "business_law", label: "PHÁ SẢN 4 BƯỚC", accent: "#fbbf24" },
    "9-2-0": { key: "norm_structure", label: "TỔNG HỢP 6 NGÀNH LUẬT", accent: "#fde047" }
  };

  function getTopicMeta(chId, stageIdx, cardIdx, isGate) {
    if (isGate) {
      return { key: "portal", label: "CỔNG KIỂM TRA NHANH", accent: "#38bdf8" };
    }
    return CARD_TO_SCENE[`${chId}-${stageIdx}-${cardIdx}`] || {
      key: "law_nature",
      label: `CHƯƠNG ${chId} • TRI THỨC`,
      accent: "#fbbf24"
    };
  }

  function px(ctx, x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawStar(ctx, cx, cy, col) {
    px(ctx, cx - 2, cy - 8, 4, 16, col);
    px(ctx, cx - 8, cy - 2, 16, 4, col);
    px(ctx, cx - 5, cy - 5, 10, 10, col);
    px(ctx, cx - 6, cy + 4, 4, 4, col);
    px(ctx, cx + 2, cy + 4, 4, 4, col);
  }

  function drawShowcase(ctx, meta, tick, x, y, w, h) {
    const key = meta.key || "law_nature";
    const accent = meta.accent || "#fbbf24";

    // Ornate 16-bit RPG double frame
    px(ctx, x, y, w, h, "rgba(8, 13, 24, 0.92)");
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    ctx.strokeStyle = "rgba(251, 191, 36, 0.5)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);

    // Subtle inner radial glow
    const cx = x + w / 2;
    const cy = y + (h - 16) / 2 + 2;
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 56);
    glow.addColorStop(0, "rgba(59, 130, 246, 0.25)");
    glow.addColorStop(1, "rgba(15, 23, 42, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x + 4, y + 4, w - 8, h - 20);

    // Draw scene artwork inside (x+6, y+6, w-12, h-24)
    const bob = Math.round(Math.sin(tick * 0.08) * 2);

    if (key === "state_origin") {
      // Private property chest + opposing clashing figures -> rising citadel
      px(ctx, cx - 62, cy + 16, 124, 4, "#475569");
      // Left: Gold chest (Tư hữu)
      px(ctx, cx - 52, cy + 2, 22, 14, "#92400e");
      px(ctx, cx - 52, cy - 2, 22, 5, "#d97706");
      px(ctx, cx - 43, cy + 4, 4, 5, "#fde047");
      // Center: Rising citadel with columns
      const rise = Math.round(Math.sin(tick * 0.05) * 2);
      px(ctx, cx - 18, cy - 16 + rise, 36, 32 - rise, "#1e293b");
      px(ctx, cx - 22, cy - 21 + rise, 44, 5, "#60a5fa");
      for (let i = 0; i < 4; i++) px(ctx, cx - 14 + i * 8, cy - 13 + rise, 4, 24, "#cbd5e1");
      // Right: Two clashing silhouettes + animated spark
      const clash = Math.floor(tick / 12) % 2;
      px(ctx, cx + 24 + clash * 2, cy + 2, 7, 14, "#ef4444");
      px(ctx, cx + 42 - clash * 2, cy + 2, 7, 14, "#3b82f6");
      px(ctx, cx + 34, cy - 3 - clash * 3, 4, 4, "#fde047");
    } else if (key === "state_features") {
      // Territory map + flag + tax coins + law scroll around state pillar
      px(ctx, cx - 30, cy - 16, 60, 34, "#1e3a8a");
      px(ctx, cx - 26, cy - 12, 52, 26, "#0284c7");
      // Map silhouette
      px(ctx, cx - 14, cy - 8, 18, 16, "#22c55e");
      px(ctx, cx - 6, cy - 12, 10, 8, "#4ade80");
      // Waving flag
      px(ctx, cx + 10, cy - 24, 2, 22, "#f8fafc");
      const wv = Math.sin(tick * 0.16) > 0 ? 1 : 0;
      px(ctx, cx + 12, cy - 24 + wv, 16, 10, "#dc2626");
      px(ctx, cx + 18, cy - 21 + wv, 4, 4, "#fde047");
      // Orbiting tax coins
      const ox = Math.round(Math.cos(tick * 0.08) * 44);
      const oy = Math.round(Math.sin(tick * 0.08) * 14);
      px(ctx, cx + ox - 4, cy + oy - 4, 8, 8, "#fbbf24");
      px(ctx, cx - ox - 4, cy - oy - 4, 8, 8, "#38bdf8");
    } else if (key === "state_forms") {
      // 4 Historical arches lighting in sequence + crown/republic emblems
      const activeArch = Math.floor(tick / 18) % 4;
      const cols = ["#94a3b8", "#f59e0b", "#3b82f6", "#ef4444"];
      for (let i = 0; i < 4; i++) {
        const ax = cx - 58 + i * 31;
        const lit = i === activeArch;
        px(ctx, ax, cy - 14, 24, 30, lit ? "#1e293b" : "#0f172a");
        px(ctx, ax - 2, cy - 18, 28, 5, lit ? cols[i] : "#475569");
        px(ctx, ax + 5, cy - 6, 14, 22, lit ? cols[i] : "#334155");
      }
      px(ctx, cx - 62, cy + 16, 124, 4, "#cbd5e1");
    } else if (key === "vn_state") {
      // Radiant crimson-gold banner + 3 connected political system orbs
      px(ctx, cx - 22, cy - 26, 44, 28, "#b91c1c");
      ctx.strokeStyle = "#fbbf24";
      ctx.strokeRect(cx - 21.5, cy - 25.5, 43, 27);
      drawStar(ctx, cx, cy - 12, Math.floor(tick / 10) % 2 ? "#fde047" : "#fbbf24");
      // 3 pillars below (Đảng - Nhà nước - MTTQ)
      const nodes = [[cx - 42, cy + 16, "#ef4444"], [cx, cy + 16, "#fbbf24"], [cx + 42, cy + 16, "#38bdf8"]];
      ctx.strokeStyle = "rgba(253, 224, 71, 0.6)";
      ctx.beginPath();
      ctx.moveTo(cx, cy + 2); ctx.lineTo(cx - 42, cy + 16);
      ctx.moveTo(cx, cy + 2); ctx.lineTo(cx, cy + 16);
      ctx.moveTo(cx, cy + 2); ctx.lineTo(cx + 42, cy + 16);
      ctx.stroke();
      nodes.forEach(([nx, ny, nc], idx) => {
        const pulse = (Math.floor(tick / 12) % 3) === idx ? 2 : 0;
        px(ctx, nx - 8 - pulse, ny - 6 - pulse, 16 + pulse * 2, 12 + pulse * 2, nc);
      });
    } else if (key === "law_nature") {
      // Glowing open law codex + 3 pulsing rings + sparkles
      const ringR = 14 + (tick % 24);
      ctx.strokeStyle = `rgba(56, 189, 248, ${Math.max(0, 1 - (tick % 24) / 24)})`;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
      ctx.stroke();
      px(ctx, cx - 24, cy - 12 + bob, 23, 26, "#1d4ed8");
      px(ctx, cx + 1, cy - 12 + bob, 23, 26, "#2563eb");
      px(ctx, cx - 20, cy - 9 + bob, 18, 20, "#f8fafc");
      px(ctx, cx + 2, cy - 9 + bob, 18, 20, "#e2e8f0");
      for (let i = 0; i < 3; i++) {
        px(ctx, cx - 17, cy - 4 + i * 5 + bob, 12, 2, "#64748b");
        px(ctx, cx + 5, cy - 4 + i * 5 + bob, 12, 2, "#64748b");
      }
      px(ctx, cx - 3, cy - 22 - (tick % 10), 4, 4, "#fde047");
    } else if (key === "norm_structure") {
      // 3-part rule sequence: Giả định -> Quy định -> Chế tài
      const lit = Math.floor(tick / 16) % 3;
      const items = [
        { x: cx - 54, col: "#38bdf8", lbl: "GĐ" },
        { x: cx - 15, col: "#22c55e", lbl: "QĐ" },
        { x: cx + 24, col: "#ef4444", lbl: "CT" }
      ];
      items.forEach((it, idx) => {
        const active = idx === lit;
        px(ctx, it.x, cy - 14 + (active ? -3 : 0), 30, 26, active ? it.col : "#1e293b");
        ctx.strokeStyle = it.col;
        ctx.strokeRect(it.x + 0.5, cy - 13.5 + (active ? -3 : 0), 29, 25);
        ctx.fillStyle = active ? "#0f172a" : "#e2e8f0";
        ctx.font = "bold 9px monospace";
        ctx.textAlign = "center";
        ctx.fillText(it.lbl, it.x + 15, cy + 2 + (active ? -3 : 0));
      });
      // Flowing arrows
      px(ctx, cx - 23, cy - 2, 7, 3, "#fbbf24");
      px(ctx, cx + 16, cy - 2, 7, 3, "#fbbf24");
    } else if (key === "legal_docs") {
      // Official Scroll + descending Royal Seal stamp + ticking clock
      px(ctx, cx - 44, cy - 20, 48, 38, "#fef3c7");
      px(ctx, cx - 48, cy - 22, 56, 5, "#d97706");
      px(ctx, cx - 48, cy + 15, 56, 5, "#d97706");
      for (let i = 0; i < 4; i++) px(ctx, cx - 36, cy - 12 + i * 6, 30, 2, "#78350f");
      const stampY = Math.floor(tick / 16) % 2 === 0 ? cy + 1 : cy - 10;
      px(ctx, cx - 18, stampY, 14, 10, "#dc2626");
      px(ctx, cx - 14, stampY - 6, 6, 6, "#fbbf24");
      // Ticking clock on right
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx + 34, cy - 2, 16, 0, Math.PI * 2);
      ctx.stroke();
      const ang = tick * 0.09;
      ctx.beginPath();
      ctx.moveTo(cx + 34, cy - 2);
      ctx.lineTo(cx + 34 + Math.cos(ang) * 11, cy - 2 + Math.sin(ang) * 11);
      ctx.stroke();
    } else if (key === "legal_relation") {
      // Two citizens linked by glowing golden bridge under a Khách thể jewel
      px(ctx, cx - 48, cy + 12, 26, 8, "#334155");
      px(ctx, cx + 22, cy + 12, 26, 8, "#334155");
      // Left figure
      px(ctx, cx - 40, cy - 10, 10, 10, "#fcd5b5");
      px(ctx, cx - 42, cy, 14, 12, "#2563eb");
      // Right figure
      px(ctx, cx + 30, cy - 10, 10, 10, "#fcd5b5");
      px(ctx, cx + 28, cy, 14, 12, "#16a34a");
      // Bridge + moving energy packet
      px(ctx, cx - 24, cy + 4, 48, 3, "#fbbf24");
      const pkt = ((tick * 1.5) % 44) - 22;
      px(ctx, cx + pkt - 3, cy + 2, 6, 7, "#fde047");
      // Khách thể crystal above
      px(ctx, cx - 6, cy - 24 + bob, 12, 12, "#2dd4bf");
      px(ctx, cx - 3, cy - 27 + bob, 6, 18, "#5eead4");
    } else if (key === "violation") {
      // Blinking warning triangle + 4 orbiting constitution orbs + gavel
      const flash = Math.floor(tick / 10) % 2 === 0;
      px(ctx, cx - 4, cy - 22, 8, 8, flash ? "#ef4444" : "#f59e0b");
      px(ctx, cx - 10, cy - 14, 20, 8, flash ? "#ef4444" : "#f59e0b");
      px(ctx, cx - 18, cy - 6, 36, 12, flash ? "#ef4444" : "#f59e0b");
      px(ctx, cx - 2, cy - 16, 4, 12, "#ffffff");
      px(ctx, cx - 2, cy - 1, 4, 4, "#ffffff");
      // 4 orbiting element dots (KQ-CQ-CT-KT)
      for (let i = 0; i < 4; i++) {
        const a = tick * 0.05 + (i * Math.PI) / 2;
        const ox = Math.round(cx + Math.cos(a) * 46);
        const oy = Math.round(cy - 2 + Math.sin(a) * 18);
        px(ctx, ox - 4, oy - 4, 8, 8, ["#38bdf8", "#f472b6", "#fbbf24", "#4ade80"][i]);
      }
    } else if (key === "constitution") {
      // Constitution Book + 5-pillar State Apparatus
      px(ctx, cx - 16, cy - 26 + bob, 32, 24, "#dc2626");
      drawStar(ctx, cx, cy - 14 + bob, "#fde047");
      // 5 illuminated pillars underneath
      const lit = Math.floor(tick / 12) % 5;
      for (let i = 0; i < 5; i++) {
        const pxX = cx - 46 + i * 21;
        px(ctx, pxX, cy + 4, 10, 16, i === lit ? "#fbbf24" : "#cbd5e1");
        px(ctx, pxX - 2, cy + 1, 14, 3, "#f8fafc");
      }
      px(ctx, cx - 52, cy + 20, 104, 4, "#991b1b");
    } else if (key === "admin_anticorrupt") {
      // Integrity shield deflecting dark orbs + rotating gear
      const pxG = cx - 42;
      const pyG = cy;
      px(ctx, pxG - 10, pyG - 10, 20, 20, "#6366f1");
      if (Math.floor(tick / 8) % 2 === 0) {
        px(ctx, pxG - 14, pyG - 4, 28, 8, "#818cf8");
        px(ctx, pxG - 4, pyG - 14, 8, 28, "#818cf8");
      } else {
        px(ctx, pxG - 12, pyG - 12, 24, 24, "#a5b4fc");
      }
      px(ctx, pxG - 4, pyG - 4, 8, 8, "#0f172a");

      // Shield in center
      px(ctx, cx + 2, cy - 16, 28, 22, "#14b8a6");
      px(ctx, cx + 6, cy + 6, 20, 8, "#0f766e");
      px(ctx, cx + 11, cy + 14, 10, 5, "#0f766e");
      px(ctx, cx + 14, cy - 11, 4, 16, "#fde047");
      px(ctx, cx + 8, cy - 5, 16, 4, "#fde047");
      // Deflected corruption spark on right
      const orbX = cx + 52 - (tick % 20);
      px(ctx, orbX, cy - 4, 7, 7, (tick % 20) > 15 ? "#fde047" : "#ef4444");
    } else if (key === "civil_property") {
      // Pixel house + spinning key + 3-tier heritage tree
      px(ctx, cx - 50, cy - 4, 30, 22, "#bbf7d0");
      px(ctx, cx - 54, cy - 12, 38, 8, "#16a34a");
      px(ctx, cx - 39, cy + 6, 8, 12, "#78350f");
      // Key
      px(ctx, cx - 10, cy - 12 + bob, 10, 10, "#fbbf24");
      px(ctx, cx - 6, cy - 2 + bob, 3, 14, "#fbbf24");
      // 3-tier Heritage Tree on right
      px(ctx, cx + 24, cy - 22, 18, 8, "#fde047");
      px(ctx, cx + 14, cy - 8, 16, 8, "#4ade80");
      px(ctx, cx + 36, cy - 8, 16, 8, "#4ade80");
      px(ctx, cx + 10, cy + 6, 46, 8, "#22c55e");
    } else if (key === "civil_contract") {
      // Animated quill writing on parchment + handshake
      px(ctx, cx - 44, cy - 20, 42, 36, "#ffffff");
      for (let i = 0; i < 4; i++) {
        const lw = i === 3 ? (tick % 24) : 28;
        px(ctx, cx - 38, cy - 14 + i * 7, lw, 3, "#475569");
      }
      const penX = cx - 36 + (tick % 24);
      px(ctx, penX, cy + 3, 10, 4, "#f59e0b");
      px(ctx, penX + 6, cy - 4, 6, 8, "#fde047");
      // Wax seal + handshake
      px(ctx, cx + 14, cy - 8 + bob, 30, 18, "#22c55e");
      px(ctx, cx + 22, cy - 3 + bob, 14, 8, "#fde047");
    } else if (key === "criminal_law") {
      // Courtroom podium + striking gavel + scales
      px(ctx, cx - 48, cy + 8, 96, 12, "#78350f");
      const strike = (tick % 30) > 20 ? 5 : -4;
      px(ctx, cx - 28, cy - 12 + strike, 22, 11, "#d97706");
      px(ctx, cx - 8, cy - 8 + strike, 18, 4, "#fbbf24");
      if (strike > 0) {
        px(ctx, cx - 34, cy + 2, 5, 3, "#fde047");
        px(ctx, cx - 2, cy + 2, 5, 3, "#fde047");
      }
      // Glowing scales on right
      const tilt = Math.round(Math.sin(tick * 0.08) * 2);
      px(ctx, cx + 30, cy - 22, 3, 30, "#fde047");
      px(ctx, cx + 16, cy - 18 + tilt, 30, 3, "#fbbf24");
      px(ctx, cx + 14, cy - 8 + tilt, 10, 5, "#c084fc");
      px(ctx, cx + 38, cy - 8 - tilt, 10, 5, "#c084fc");
    } else if (key === "labor_law") {
      // Worker helmet under protective BHXH umbrella + smoke factory
      px(ctx, cx - 54, cy - 4, 28, 22, "#7c2d12");
      px(ctx, cx - 36, cy - 18, 6, 14, "#9a3412");
      px(ctx, cx - 36, cy - 24 - (tick % 10), 7, 5, "rgba(254, 215, 170, 0.7)");
      // Protective Teal Umbrella (BHXH)
      px(ctx, cx - 6, cy - 22 + bob, 44, 10, "#14b8a6");
      px(ctx, cx + 2, cy - 28 + bob, 28, 6, "#2dd4bf");
      px(ctx, cx + 15, cy - 12 + bob, 3, 20, "#cbd5e1");
      // Orange Hard Hat safe underneath
      px(ctx, cx + 4, cy + 6, 26, 8, "#f97316");
      px(ctx, cx + 8, cy + 0, 18, 6, "#fb923c");
    } else if (key === "business_law") {
      // Skyscraper + rising animated Bar Chart + briefcase
      px(ctx, cx - 54, cy - 22, 26, 40, "#0f172a");
      for (let wy = 0; wy < 4; wy++) {
        px(ctx, cx - 49, cy - 17 + wy * 8, 6, 4, "#38bdf8");
        px(ctx, cx - 39, cy - 17 + wy * 8, 6, 4, "#fbbf24");
      }
      // Rising bars
      const bars = [10 + (Math.floor(tick / 8) % 4), 18 + (Math.floor(tick / 10) % 5), 28 + (Math.floor(tick / 6) % 5)];
      bars.forEach((bh, i) => {
        px(ctx, cx - 12 + i * 16, cy + 16 - bh, 11, bh, i === 2 ? "#fbbf24" : "#38bdf8");
      });
      // Briefcase
      px(ctx, cx + 38, cy + 2, 18, 14, "#1d4ed8");
      px(ctx, cx + 43, cy - 3, 8, 5, "#93c5fd");
    } else {
      // Dimensional Portal Gate
      const r1 = 18 + Math.round(Math.sin(tick * 0.12) * 3);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(6, r1 - 7), 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = tick * 0.1 + (i * Math.PI) / 3;
        px(ctx, cx + Math.cos(a) * 24 - 2, cy + Math.sin(a) * 18 - 2, 4, 4, "#fde047");
      }
    }

    // Bottom pixel caption strip
    px(ctx, x + 2, y + h - 16, w - 4, 14, "rgba(15, 23, 42, 0.96)");
    ctx.fillStyle = "#fde68a";
    ctx.font = "bold 9px monospace";
    ctx.textAlign = "center";
    ctx.fillText(meta.label || "", cx, y + h - 6);
  }

  return { getTopicMeta, drawShowcase };
})();
