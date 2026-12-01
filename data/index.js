window.PLDC_CHAPTERS = [].concat(
  window.PLDC_CH1_3 || [],
  window.PLDC_CH4_6 || [],
  window.PLDC_CH7_9 || []
);

window.PLDC_CHAPTERS.forEach((ch) => {
  if (!Array.isArray(ch.quiz)) ch.quiz = [];
  ch.quiz = ch.quiz.map((q) => ({ category: q.category || "Lý thuyết", ...q }));
  const extra = (window.PLDC_EXTRA_QUESTIONS && window.PLDC_EXTRA_QUESTIONS[ch.id]) || [];
  ch.quiz = ch.quiz.concat(extra);
});

window.PLDC_RANKS = [
  { minXp: 0, title: "Tập sự Pháp lý", badge: "📜" },
  { minXp: 180, title: "Sinh viên Luật ưu tú", badge: "📘" },
  { minXp: 420, title: "Thư ký Tòa án", badge: "🖋️" },
  { minXp: 750, title: "Điều tra viên Pháp chế", badge: "🔎" },
  { minXp: 1150, title: "Kiểm sát viên Công tâm", badge: "🛡️" },
  { minXp: 1600, title: "Luật sư Biện hộ", badge: "⚖️" },
  { minXp: 2100, title: "Chánh án Tối cao", badge: "👑" }
];
