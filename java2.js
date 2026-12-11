// ==========================================
// CẤU HÌNH KẾT NỐI FIREBASE REALTIME DATABASE
// ==========================================
const DB_URL = "https://chrimast-a14c4-default-rtdb.asia-southeast1.firebasedatabase.app";

// ==========================================
// 1. MÀN HÌNH LOADING (CHẠY NGAY LẬP TỨC)
// ==========================================
(function initLoader() {
  const loader = document.getElementById("loader");
  const bar = document.getElementById("loader-bar");
  const percentText = document.getElementById("loader-percent");
  const statusText = document.getElementById("loader-text");
  if (!loader) return;

  const messages = [
    "Đang gom tuyết đầu mùa...",
    "Đang thắp đèn cây thông 2026...",
    "Đang gói những lời chúc ấm áp...",
    "Sẵn sàng đón Giáng Sinh!"
  ];

  let progress = 0;
  const timer = setInterval(() => {
    progress += Math.floor(Math.random() * 14) + 10;
    if (progress >= 100) {
      progress = 100;
      clearInterval(timer);
      setTimeout(() => loader.classList.add("hidden-loader"), 300);
    }
    if (bar) bar.style.width = progress + "%";
    if (percentText) percentText.textContent = progress + "%";
    if (statusText) {
      const idx = Math.min(messages.length - 1, Math.floor((progress / 100) * messages.length));
      statusText.textContent = messages[idx];
    }
  }, 150);

  // Bảo hiểm tự đóng tối đa sau 2.4 giây
  setTimeout(() => {
    clearInterval(timer);
    if (bar) bar.style.width = "100%";
    if (percentText) percentText.textContent = "100%";
    loader.classList.add("hidden-loader");
  }, 2400);
})();

// ==========================================
// 2. HIỆU ỨNG TUYẾT RƠI CANVAS
// ==========================================
(function initSnow() {
  const canvas = document.getElementById("snow-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  window.addEventListener("resize", () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  const flakes = Array.from({ length: 75 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: Math.random() * 2.6 + 1,
    speedY: Math.random() * 1.1 + 0.45,
    speedX: (Math.random() - 0.5) * 0.6,
    opacity: Math.random() * 0.65 + 0.25
  }));

  function draw() {
    ctx.clearRect(0, 0, width, height);
    for (const f of flakes) {
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${f.opacity})`;
      ctx.fill();

      f.y += f.speedY;
      f.x += f.speedX;
      if (f.y > height) {
        f.y = -5;
        f.x = Math.random() * width;
      }
      if (f.x > width) f.x = 0;
      if (f.x < 0) f.x = width;
    }
    requestAnimationFrame(draw);
  }
  draw();
})();

// ==========================================
// 3. TRẠNG THÁI "MỘT MÌNH / ẤM RỒI" (KHỞI TẠO = 0)
// ==========================================
let stats = { alone: 0, warm: 0 };
let currentMood = localStorage.getItem("gs2026_user_mood_v2") || null;

const btnAlone = document.getElementById("btn-alone");
const btnWarm = document.getElementById("btn-warm");
const aloneCountEl = document.getElementById("alone-count");
const warmCountEl = document.getElementById("warm-count");
const statusMsgEl = document.getElementById("status-message");
const syncBadge = document.getElementById("sync-badge");

function applyMoodTheme(mood) {
  document.body.classList.remove("theme-alone", "theme-warm");
  btnAlone.classList.remove("ring-2", "ring-sky-400", "bg-sky-500/25");
  btnWarm.classList.remove("ring-2", "ring-amber-400", "bg-amber-500/25");

  if (mood === "alone") {
    document.body.classList.add("theme-alone");
    btnAlone.classList.add("ring-2", "ring-sky-400", "bg-sky-500/25");
    statusMsgEl.textContent = "❄️ Đã đánh dấu: Giáng sinh năm nay một mình — Nhưng bạn không hề cô đơn đâu nhé!";
  } else if (mood === "warm") {
    document.body.classList.add("theme-warm");
    btnWarm.classList.add("ring-2", "ring-amber-400", "bg-amber-500/25");
    statusMsgEl.textContent = "🔥 Đã đánh dấu: Giáng sinh năm nay ấm rồi — Chúc niềm vui này luôn ở lại thật lâu!";
  }
}

function renderStats() {
  aloneCountEl.textContent = Math.max(0, Number(stats.alone) || 0);
  warmCountEl.textContent = Math.max(0, Number(stats.warm) || 0);
}

async function fetchStatsFromDB() {
  try {
    const res = await fetch(`${DB_URL}/stats.json`);
    if (!res.ok) throw new Error("Network error");
    const data = await res.json();
    if (data && typeof data === "object") {
      stats.alone = Math.max(0, Number(data.alone) || 0);
      stats.warm = Math.max(0, Number(data.warm) || 0);
    } else {
      stats = { alone: 0, warm: 0 };
    }
    renderStats();
    if (syncBadge) {
      syncBadge.textContent = "● Đồng bộ thời gian thực";
      syncBadge.className = "text-emerald-300";
    }
  } catch (err) {
    if (syncBadge) {
      syncBadge.textContent = "● Chế độ ngoại tuyến";
      syncBadge.className = "text-amber-300";
    }
  }
}

async function selectMood(newMood) {
  if (currentMood === newMood) return;

  // Lấy số mới nhất từ server trước khi cộng/trừ
  await fetchStatsFromDB();

  if (currentMood === "alone" && stats.alone > 0) stats.alone -= 1;
  if (currentMood === "warm" && stats.warm > 0) stats.warm -= 1;

  stats[newMood] = (Number(stats[newMood]) || 0) + 1;
  currentMood = newMood;
  localStorage.setItem("gs2026_user_mood_v2", newMood);

  applyMoodTheme(newMood);
  renderStats();

  // Đồng bộ lựa chọn mood sang form gửi điều ước
  const wishMoodSelect = document.getElementById("wish-mood");
  if (wishMoodSelect) wishMoodSelect.value = newMood;

  try {
    await fetch(`${DB_URL}/stats.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(stats)
    });
  } catch (e) {
    console.warn("Không thể lưu stats lên Firebase:", e);
  }
}

btnAlone.addEventListener("click", () => selectMood("alone"));
btnWarm.addEventListener("click", () => selectMood("warm"));

if (currentMood) {
  applyMoodTheme(currentMood);
}

// ==========================================
// 4. 3 CÂY THÔNG TƯƠNG TÁC
// ==========================================
const treeThemes = {
  classic: ["#34d399", "#059669", "#064e3b"],
  arctic: ["#bae6fd", "#38bdf8", "#0c4a6e"],
  starlight: ["#fef08a", "#f59e0b", "#78350f"]
};

const ornamentColors = ["#ef4444", "#fbbf24", "#38bdf8", "#f472b6", "#a78bfa", "#ffffff"];
const svgEl = document.getElementById("interactive-tree-svg");
const foliageEl = document.getElementById("tree-foliage");
const ornamentsLayer = document.getElementById("ornaments-layer");
const ornamentCountEl = document.getElementById("ornament-count");
const treeStarEl = document.getElementById("tree-star");

document.querySelectorAll(".tree-tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.dataset.tree;
    const colors = treeThemes[key];
    if (!colors) return;

    document.getElementById("tree-stop-1").setAttribute("stop-color", colors[0]);
    document.getElementById("tree-stop-2").setAttribute("stop-color", colors[1]);
    document.getElementById("tree-stop-3").setAttribute("stop-color", colors[2]);

    document.querySelectorAll(".tree-tab").forEach((b) => {
      b.className = "tree-tab px-3.5 py-1.5 rounded-xl text-xs font-medium bg-white/5 border border-white/15 text-slate-300 hover:bg-white/10";
    });
    btn.className = "tree-tab px-3.5 py-1.5 rounded-xl text-xs font-medium bg-emerald-500/25 border border-emerald-400/50 text-emerald-100";
  });
});

foliageEl.addEventListener("click", (e) => {
  const rect = svgEl.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * 320;
  const y = ((e.clientY - rect.top) / rect.height) * 380;

  const color = ornamentColors[Math.floor(Math.random() * ornamentColors.length)];
  const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  circle.setAttribute("cx", x.toFixed(1));
  circle.setAttribute("cy", y.toFixed(1));
  circle.setAttribute("r", "7");
  circle.setAttribute("fill", color);
  circle.setAttribute("stroke", "rgba(255,255,255,0.75)");
  circle.setAttribute("stroke-width", "1.5");
  circle.classList.add("ornament-pop");

  ornamentsLayer.appendChild(circle);
  ornamentCountEl.textContent = ornamentsLayer.children.length;
});

document.getElementById("clear-ornaments").addEventListener("click", () => {
  ornamentsLayer.innerHTML = "";
  ornamentCountEl.textContent = "0";
});

treeStarEl.addEventListener("click", (e) => {
  e.stopPropagation();
  for (let i = 0; i < 14; i++) {
    const spark = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    const angle = (Math.PI * 2 * i) / 14;
    const dist = 25 + Math.random() * 45;
    spark.setAttribute("cx", (160 + Math.cos(angle) * dist).toFixed(1));
    spark.setAttribute("cy", (34 + Math.sin(angle) * dist).toFixed(1));
    spark.setAttribute("r", (Math.random() * 2.5 + 1.5).toFixed(1));
    spark.setAttribute("fill", "#fef08a");
    ornamentsLayer.appendChild(spark);
    setTimeout(() => spark.remove(), 700);
  }
});

// ==========================================
// 5. HỘP QUÀ LỜI CHÚC
// ==========================================
const wishesData = {
  alone: [
    "Giáng sinh một mình không phải là thiếu thốn, mà là khoảng lặng dịu dàng để bạn ôm lấy chính mình sau một năm dài cố gắng.",
    "Chúc bạn một đêm Noel thật bình yên: có nhạc hay để nghe, có món ngon để thưởng thức và một trái tim luôn nhẹ nhõm.",
    "Dù ngoài trời có se lạnh, mong bạn vẫn luôn tự thắp lên ngọn lửa ấm áp cho riêng mình trong mùa đông 2026 này.",
    "Một mình đón Giáng sinh cũng rất tuyệt — bạn tự do làm điều mình thích và chuẩn bị sẵn sàng cho những điều rực rỡ nhất năm mới.",
    "Gửi một cái ôm từ xa đến bạn: cảm ơn vì suốt năm qua đã kiên cường và tử tế với cuộc đời này.",
    "Chúc bạn mùa Noel an nhiên, mọi muộn phiền cũ khép lại và năm 2027 sẽ mang đến thật nhiều cơ duyên dịu dàng."
  ],
  warm: [
    "Chúc mùa Giáng sinh ấm áp của bạn và người thương luôn ngập tràn tiếng cười, những cái nắm tay thật chặt và thật nhiều kỷ niệm đẹp.",
    "Giáng sinh năm nay ấm rồi! Mong ngọn lửa yêu thương hiện tại sẽ sưởi ấm cả hai đi qua thật nhiều mùa đông nữa.",
    "Chúc bạn và những người thân yêu có một đêm Noel trọn vẹn, bình an và luôn trân trọng từng khoảnh khắc bên nhau.",
    "Hạnh phúc nhất của mùa đông là có người để sẻ chia một ly cacao nóng — chúc niềm vui ấy luôn ở bên bạn suốt năm mới.",
    "Cầu chúc mọi điều ước của hai bạn dưới ánh đèn Giáng sinh 2026 đều sớm trở thành hiện thực.",
    "Mùa đông có thể lạnh, nhưng trái tim có người thương thì lúc nào cũng như nắng xuân. Merry Christmas!"
  ]
};

const giftColors = [
  "from-rose-500/25 to-red-600/15 border-rose-400/35",
  "from-amber-400/25 to-orange-500/15 border-amber-300/35",
  "from-sky-400/25 to-blue-600/15 border-sky-300/35",
  "from-emerald-400/25 to-teal-600/15 border-emerald-300/35",
  "from-purple-400/25 to-indigo-600/15 border-purple-300/35",
  "from-pink-400/25 to-rose-500/15 border-pink-300/35"
];

const giftGrid = document.getElementById("gift-grid");
const openedBox = document.getElementById("opened-wish-box");
const openedText = document.getElementById("opened-wish-text");
const openedTag = document.getElementById("opened-wish-tag");

function openGiftWish(index) {
  const mode = currentMood === "warm" ? "warm" : "alone";
  const pool = wishesData[mode];
  const text = pool[index % pool.length];

  openedTag.textContent = mode === "warm" ? "🔥 Lời chúc cho mùa đông ấm áp" : "❄️ Lời chúc gửi bạn mùa Noel";
  openedText.textContent = text;
  openedBox.classList.remove("hidden");
  openedBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

for (let i = 0; i < 6; i++) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = `group p-5 rounded-2xl bg-gradient-to-br ${giftColors[i]} border text-center hover:-translate-y-1 transition-all`;
  card.innerHTML = `
    <div class="text-3xl mb-2 group-hover:scale-110 transition-transform">🎁</div>
    <div class="text-xs font-semibold text-white">Hộp quà #${i + 1}</div>
    <div class="text-[11px] text-slate-300 mt-0.5">Chạm để mở</div>
  `;
  card.addEventListener("click", () => openGiftWish(i));
  giftGrid.appendChild(card);
}

document.getElementById("random-wish-btn").addEventListener("click", () => {
  openGiftWish(Math.floor(Math.random() * 6));
});

document.getElementById("copy-wish-btn").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(openedText.textContent);
    const btn = document.getElementById("copy-wish-btn");
    btn.textContent = "✅ Đã chép!";
    setTimeout(() => (btn.textContent = "📋 Sao chép"), 1600);
  } catch (e) {}
});

// ==========================================
// 6. TƯỜNG ĐIỀU ƯỚC LƯU TRỮ FIREBASE REALTIME
// ==========================================
let allWishes = [];
let activeFilter = "all";
const likedIds = new Set(JSON.parse(localStorage.getItem("gs2026_liked_ids") || "[]"));

const wishesListEl = document.getElementById("wishes-list");
const wishTotalBadge = document.getElementById("wish-total-badge");

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderWishes() {
  const filtered = allWishes.filter((w) => activeFilter === "all" || w.mood === activeFilter);
  wishTotalBadge.textContent = `${allWishes.length} lời nhắn`;

  if (filtered.length === 0) {
    wishesListEl.innerHTML = `
      <div class="col-span-full text-center py-8 text-sm text-slate-400">
        Chưa có lời nhắn nào ở mục này. Hãy là người đầu tiên gửi điều ước Giáng Sinh 2026 nhé! ✨
      </div>
    `;
    return;
  }

  wishesListEl.innerHTML = filtered
    .map((item) => {
      const isWarm = item.mood === "warm";
      const badge = isWarm
        ? `<span class="text-[11px] px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/30">🔥 Ấm rồi</span>`
        : `<span class="text-[11px] px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-200 border border-sky-400/30">❄️ Một mình</span>`;
      const isLiked = likedIds.has(item.id);
      const likes = Number(item.likes) || 0;

      return `
        <article class="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-col justify-between gap-3">
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              <strong class="text-sm text-white truncate">${escapeHTML(item.name || "Ẩn danh")}</strong>
              ${badge}
            </div>
            <p class="text-sm text-slate-200 leading-relaxed whitespace-pre-line">${escapeHTML(item.content)}</p>
          </div>
          <div class="flex items-center justify-between pt-2 border-t border-white/5 text-xs text-slate-400">
            <span>${escapeHTML(item.time || "Giáng Sinh 2026")}</span>
            <button type="button" onclick="toggleHeart('${item.id}')" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg ${isLiked ? "bg-rose-500/25 text-rose-300 border border-rose-400/40" : "bg-white/5 text-slate-300 hover:bg-white/10"} transition">
              <span>${isLiked ? "❤️" : "🤍"}</span>
              <span>${likes}</span>
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

async function fetchWishesFromDB() {
  try {
    const res = await fetch(`${DB_URL}/wishes.json`);
    if (!res.ok) throw new Error("Fetch wishes failed");
    const data = await res.json();

    if (data && typeof data === "object") {
      allWishes = Object.entries(data)
        .map(([id, val]) => ({ id, ...val }))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    } else {
      allWishes = [];
    }
    renderWishes();
  } catch (err) {
    console.warn("Lỗi tải lời chúc:", err);
  }
}

window.toggleHeart = async function (id) {
  const target = allWishes.find((w) => w.id === id);
  if (!target) return;

  const alreadyLiked = likedIds.has(id);
  const newLikes = Math.max(0, (Number(target.likes) || 0) + (alreadyLiked ? -1 : 1));

  if (alreadyLiked) likedIds.delete(id);
  else likedIds.add(id);

  localStorage.setItem("gs2026_liked_ids", JSON.stringify([...likedIds]));
  target.likes = newLikes;
  renderWishes();

  try {
    await fetch(`${DB_URL}/wishes/${id}.json`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ likes: newLikes })
    });
  } catch (e) {}
};

document.getElementById("wish-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const nameInput = document.getElementById("wish-name");
  const moodInput = document.getElementById("wish-mood");
  const contentInput = document.getElementById("wish-content");
  const submitBtn = document.getElementById("submit-wish-btn");
  const feedbackEl = document.getElementById("form-feedback");

  const content = contentInput.value.trim();
  if (!content) return;

  submitBtn.disabled = true;
  submitBtn.textContent = "Đang gửi...";

  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")} • ${now.getDate()}/${now.getMonth() + 1}/2026`;

  const payload = {
    name: nameInput.value.trim() || "Ẩn danh",
    mood: moodInput.value,
    content,
    likes: 0,
    time: timeStr,
    createdAt: Date.now()
  };

  try {
    const res = await fetch(`${DB_URL}/wishes.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error("Post failed");

    contentInput.value = "";
    feedbackEl.textContent = "✨ Đã gửi lời chúc lên tường chung!";
    setTimeout(() => (feedbackEl.textContent = ""), 3000);
    await fetchWishesFromDB();
  } catch (err) {
    feedbackEl.textContent = "⚠️ Chưa gửi được, hãy kiểm tra tab Quy tắc trên Firebase!";
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Gửi lên tường ✨";
  }
});

document.querySelectorAll(".filter-tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    activeFilter = btn.dataset.filter;
    document.querySelectorAll(".filter-tab").forEach((b) => {
      b.className = "filter-tab px-3.5 py-1.5 rounded-full text-xs font-medium bg-white/5 text-slate-300 border border-white/10 hover:bg-white/10";
    });
    btn.className = "filter-tab px-3.5 py-1.5 rounded-full text-xs font-medium bg-white/15 text-white border border-white/25";
    renderWishes();
  });
});

// Tải dữ liệu ban đầu và tự động đồng bộ mỗi 4 giây
fetchStatsFromDB();
fetchWishesFromDB();
setInterval(() => {
  fetchStatsFromDB();
  fetchWishesFromDB();
}, 4000);

// ==========================================
// 7. TRÌNH PHÁT NHẠC "CHẲNG GIỐNG GIÁNG SINH"
// ==========================================
const musicBody = document.getElementById("music-body");
const togglePlayerBtn = document.getElementById("toggle-player-btn");
const vinylDisc = document.getElementById("vinyl-disc");
const playerBadge = document.getElementById("player-status-badge");

const tabYt = document.getElementById("tab-yt");
const tabLofi = document.getElementById("tab-lofi");
const panelYt = document.getElementById("panel-yt");
const panelLofi = document.getElementById("panel-lofi");

let isCollapsed = false;
togglePlayerBtn.addEventListener("click", () => {
  isCollapsed = !isCollapsed;
  musicBody.classList.toggle("hidden", isCollapsed);
  togglePlayerBtn.textContent = isCollapsed ? "⌃" : "⌄";
});

tabYt.addEventListener("click", () => {
  tabYt.className = "py-1.5 rounded-lg font-medium bg-white/15 text-white";
  tabLofi.className = "py-1.5 rounded-lg font-medium text-slate-400 hover:text-white";
  panelYt.classList.remove("hidden");
  panelLofi.classList.add("hidden");
  playerBadge.textContent = "NHẠC GỐC";
});

tabLofi.addEventListener("click", () => {
  tabLofi.className = "py-1.5 rounded-lg font-medium bg-white/15 text-white";
  tabYt.className = "py-1.5 rounded-lg font-medium text-slate-400 hover:text-white";
  panelLofi.classList.remove("hidden");
  panelYt.classList.add("hidden");
  playerBadge.textContent = "LO-FI CHILL";
});

// Bộ tổng hợp giai điệu Lo-fi Giáng sinh (Web Audio API)
let audioCtx = null;
let lofiTimer = null;
let lofiPlaying = false;
let masterGain = null;

const lofiNotes = [261.63, 329.63, 392.0, 493.88, 523.25, 392.0, 329.63, 293.66];
let noteStep = 0;

function playBellNote(freq) {
  if (!audioCtx || !masterGain) return;
  const osc = audioCtx.createOscillator();
  const noteGain = audioCtx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

  noteGain.gain.setValueAtTime(0.001, audioCtx.currentTime);
  noteGain.gain.exponentialRampToValueAtTime(0.25, audioCtx.currentTime + 0.06);
  noteGain.gain.exponentialRampToValueAtTime(0.0008, audioCtx.currentTime + 1.4);

  osc.connect(noteGain);
  noteGain.connect(masterGain);

  osc.start();
  osc.stop(audioCtx.currentTime + 1.45);
}

const lofiPlayBtn = document.getElementById("lofi-play-btn");
const lofiStateEl = document.getElementById("lofi-state");
const lofiVolumeEl = document.getElementById("lofi-volume");

lofiPlayBtn.addEventListener("click", () => {
  if (!lofiPlaying) {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = Number(lofiVolumeEl.value);
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") audioCtx.resume();

    lofiPlaying = true;
    lofiPlayBtn.textContent = "⏸ Tạm dừng Lo-fi";
    lofiStateEl.textContent = "Đang phát...";
    vinylDisc.classList.remove("vinyl-paused");

    playBellNote(lofiNotes[noteStep % lofiNotes.length]);
    noteStep++;
    lofiTimer = setInterval(() => {
      playBellNote(lofiNotes[noteStep % lofiNotes.length]);
      noteStep++;
    }, 850);
  } else {
    lofiPlaying = false;
    clearInterval(lofiTimer);
    lofiPlayBtn.textContent = "▶ Phát giai điệu êm dịu";
    lofiStateEl.textContent = "Đang tạm dừng";
    vinylDisc.classList.add("vinyl-paused");
  }
});

lofiVolumeEl.addEventListener("input", () => {
  if (masterGain) masterGain.gain.value = Number(lofiVolumeEl.value);
});