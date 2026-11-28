(function () {
  "use strict";
  var QB = window.QB, CH = window.CHAPTERS;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var app = $("#app");
  var LETTERS = ["A", "B", "C", "D"];
  var COLORS = ["#c4552d", "#d68a1f", "#2c8a57", "#2f7fa8", "#7b5ea7", "#b83e6f", "#5d7d2e", "#8a5a3c"];

  /* ---------- tiện ích ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function rng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function shuffle(arr, seed) { var r = rng(seed == null ? (Math.random() * 4294967296) : seed), a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function fmtTime(s) { s = Math.max(0, Math.round(s)); var m = Math.floor(s / 60), x = s % 60; return (m < 10 ? "0" : "") + m + ":" + (x < 10 ? "0" : "") + x; }
  function chOf(t) { return +t.split(".")[0]; }

  /* ---------- lưu trữ cục bộ (an toàn) ---------- */
  var KEY = "brandquiz.v1", mem = { best: {}, wrong: {}, theme: null, mode: "practice", shuffleQ: true, done: 0, answered: 0, correct: 0 };
  function load() { try { var r = localStorage.getItem(KEY); if (r) { var o = JSON.parse(r); for (var k in o) mem[k] = o[k]; } } catch (e) {} }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} }
  load();

  /* ---------- xây dựng bộ đề ---------- */
  var byTopic = {}, byCh = {};
  QB.forEach(function (x, i) { x.id = i; (byTopic[x.t] = byTopic[x.t] || []).push(i); (byCh[chOf(x.t)] = byCh[chOf(x.t)] || []).push(i); });
  var SETS = [];
  CH.forEach(function (c, ci) {
    var ids = shuffle(byCh[c.id], 1000 + c.id).slice(0, 20);
    SETS.push({ id: "c" + c.id, kind: "chapter", color: COLORS[ci % 8], tag: "Đề chương " + c.id, title: c.short || c.title, sub: c.title, ids: ids });
  });
  function pool(chs) { var a = []; chs.forEach(function (c) { a = a.concat(byCh[c]); }); return a; }
  var all = shuffle(QB.map(function (x) { return x.id; }), 777);
  var half = Math.floor(all.length / 2);
  SETS.push({ id: "m1", kind: "combo", color: "#7b5ea7", tag: "Đề tổng hợp", title: "Giữa kỳ – Chương 1 đến 4", sub: "40 câu trộn từ 4 chương đầu: thương hiệu, mô hình, nhận diện, kiến trúc.", ids: shuffle(pool([1, 2, 3, 4]), 31).slice(0, 40) });
  SETS.push({ id: "m2", kind: "combo", color: "#b83e6f", tag: "Đề tổng hợp", title: "Cuối kỳ – Chương 5 đến 8", sub: "40 câu trộn từ 4 chương sau: danh mục, marketing, đo lường, quản trị.", ids: shuffle(pool([5, 6, 7, 8]), 32).slice(0, 40) });
  SETS.push({ id: "fa", kind: "combo", color: "#2f7fa8", tag: "Đề tổng hợp", title: "Tổng hợp toàn môn – Đề A", sub: "50 câu bao quát toàn bộ 8 chương.", ids: all.slice(0, half).slice(0, 50) });
  SETS.push({ id: "fb", kind: "combo", color: "#2c8a57", tag: "Đề tổng hợp", title: "Tổng hợp toàn môn – Đề B", sub: "50 câu bao quát toàn bộ 8 chương (không trùng đề A).", ids: all.slice(half).slice(0, 50) });
  var tcolor = {};
  CH.forEach(function (c, ci) { c.topics.forEach(function (t) { tcolor[t.id] = COLORS[ci % 8]; }); });
  CH.forEach(function (c) { c.topics.forEach(function (t) {
    SETS.push({ id: "t" + t.id, kind: "topic", color: tcolor[t.id], tag: "Chủ đề " + t.id, title: t.title, sub: "Ôn riêng chủ đề " + t.id + " – toàn bộ câu hỏi của chủ đề.", ids: shuffle(byTopic[t.id] || [], 5000 + c.id), topicSet: true });
  }); });
  SETS = SETS.filter(function (s) { return s.ids.length > 0; });
  var SETMAP = {}; SETS.forEach(function (s) { SETMAP[s.id] = s; });
  var topicTitle = {}; CH.forEach(function (c) { c.topics.forEach(function (t) { topicTitle[t.id] = t.title; }); });

  /* ---------- trạng thái ---------- */
  var S = null, tab = "all", timerId = null;

  /* ---------- hiệu ứng ---------- */
  var cv = $("#fx"), ctx = cv.getContext("2d"), parts = [], raf = 0;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function fit() { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; }
  addEventListener("resize", fit); fit();
  function burst(x, y, n, big) {
    if (reduce) return;
    var cols = ["#c4552d", "#e8a13a", "#2c8a57", "#2f7fa8", "#b83e6f", "#f5d58a"];
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, v = (big ? 6 : 3.5) + Math.random() * (big ? 9 : 5);
      parts.push({ x: x * devicePixelRatio, y: y * devicePixelRatio, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (big ? 4 : 2), g: .22, s: (3 + Math.random() * 5) * devicePixelRatio, c: cols[i % cols.length], r: Math.random() * 6, vr: (Math.random() - .5) * .4, life: 70 + Math.random() * 40 });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    parts = parts.filter(function (p) { return p.life > 0 && p.y < cv.height + 40; });
    parts.forEach(function (p) { p.vy += p.g; p.x += p.vx; p.y += p.vy; p.vx *= .99; p.r += p.vr; p.life--; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.globalAlpha = Math.min(1, p.life / 25); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .6); ctx.restore(); });
    raf = parts.length ? requestAnimationFrame(tick) : 0;
    if (!raf) ctx.clearRect(0, 0, cv.width, cv.height);
  }
  function rain() { for (var i = 0; i < 6; i++) setTimeout(function () { burst(Math.random() * innerWidth, innerHeight * .25, 40, true); }, i * 160); }
  var toastT;
  function toast(msg) { var t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("show"); }, 1700); }
  function dialog(title, msg, yes, no, onYes) {
    var m = $("#modal"); m.hidden = false;
    m.innerHTML = '<div class="dialog" role="dialog" aria-modal="true"><h3>' + esc(title) + '</h3><p>' + esc(msg) + '</p><div class="row"><button class="btn ghost" id="dNo" type="button">' + esc(no) + '</button><button class="btn" id="dYes" type="button">' + esc(yes) + '</button></div></div>';
    $("#dYes").focus();
    $("#dNo").onclick = function () { m.hidden = true; };
    $("#dYes").onclick = function () { m.hidden = true; onYes(); };
  }

  /* ---------- giao diện sáng/tối ---------- */
  function applyTheme(t) { document.documentElement.setAttribute("data-theme", t); }
  var sysDark = window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(mem.theme || (sysDark ? "dark" : "light"));
  $("#themeBtn").onclick = function () { var t = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark"; mem.theme = t; save(); applyTheme(t); };
  $("#brand").onclick = function (e) { e.preventDefault(); goHome(); };

  /* ---------- trang chủ ---------- */
  function wrongIds() { return Object.keys(mem.wrong).filter(function (k) { return mem.wrong[k] > 0 && QB[+k]; }).map(Number); }
  function goHome() {
    clearInterval(timerId); S = null;
    var pct = mem.answered ? Math.round(mem.correct / mem.answered * 100) : 0;
    var h = '<div class="view">';
    h += '<section class="hero"><div><h1>Ôn thi <em>Quản trị thương hiệu</em><br>chắc kiến thức, tự tin điểm cao</h1><p>' + SETS.length + ' bộ đề, ' + QB.length + ' câu trắc nghiệm bám sát 16 chủ đề của bài giảng. Mỗi câu đều có giải thích và chỉ rõ nằm ở chủ đề nào để bạn xem lại.</p></div>';
    h += '<div class="stats"><div class="stat"><b>' + SETS.length + '</b><span>bộ đề thi</span></div><div class="stat"><b>' + QB.length + '</b><span>câu hỏi</span></div><div class="stat"><b>' + mem.done + '</b><span>lượt đã hoàn thành</span></div><div class="stat"><b>' + pct + '%</b><span>tỉ lệ đúng tích lũy</span></div></div></section>';
    h += '<section class="panel"><div class="seg" role="group" aria-label="Chế độ làm bài"><button type="button" data-mode="practice" aria-pressed="' + (mem.mode === "practice") + '">Luyện tập</button><button type="button" data-mode="exam" aria-pressed="' + (mem.mode === "exam") + '">Thi thử</button></div>';
    h += '<label class="opt-lbl"><input type="checkbox" id="shq" ' + (mem.shuffleQ ? "checked" : "") + '> Xáo thứ tự câu hỏi</label>';
    h += '<div class="hint" id="modeHint"></div></section>';
    var wr = wrongIds();
    h += '<div class="row" style="margin-bottom:6px"><button class="btn" id="rnd" type="button">🎲 Ngẫu nhiên 30 câu</button><button class="btn ghost" id="wrg" type="button" ' + (wr.length ? "" : "disabled") + '>🔁 Ôn lại câu đã sai (' + wr.length + ')</button></div>';
    h += '<h2 class="sec-title">Chọn bộ đề</h2><div class="tabs" role="group" aria-label="Lọc bộ đề">';
    [["all", "Tất cả (" + SETS.length + ")"], ["chapter", "Theo chương"], ["combo", "Tổng hợp"], ["topic", "Theo chủ đề"]].forEach(function (t) { h += '<button class="tab" type="button" data-tab="' + t[0] + '" aria-pressed="' + (tab === t[0]) + '">' + t[1] + '</button>'; });
    h += '</div><div class="grid" id="grid"></div></div>';
    app.innerHTML = h;
    function hint() { $("#modeHint").textContent = mem.mode === "practice" ? "Luyện tập: biết đúng/sai ngay sau mỗi câu, kèm giải thích." : "Thi thử: có tính giờ, chọn đáp án tự do rồi nộp bài; xem kết quả và giải thích ở cuối."; }
    hint();
    app.querySelectorAll("[data-mode]").forEach(function (b) { b.onclick = function () { mem.mode = b.dataset.mode; save(); app.querySelectorAll("[data-mode]").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); hint(); }; });
    $("#shq").onchange = function (e) { mem.shuffleQ = e.target.checked; save(); };
    app.querySelectorAll("[data-tab]").forEach(function (b) { b.onclick = function () { tab = b.dataset.tab; app.querySelectorAll("[data-tab]").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); drawGrid(); }; });
    $("#rnd").onclick = function () { start({ id: "rnd", title: "Ngẫu nhiên 30 câu", ids: shuffle(QB.map(function (x) { return x.id; }), null).slice(0, 30), random: true }); };
    $("#wrg").onclick = function () { var w = wrongIds(); if (w.length) start({ id: "wrg", title: "Ôn lại câu đã sai", ids: w, random: true }); };
    drawGrid();
    app.focus({ preventScroll: true });
  }
  function drawGrid() {
    var g = $("#grid"), h = "", n = 0;
    SETS.forEach(function (s) {
      if (tab !== "all" && s.kind !== tab) return;
      var b = mem.best[s.id], cls = b == null ? "" : b >= 80 ? "" : b >= 50 ? " mid" : " low";
      h += '<button class="card-set" type="button" data-set="' + s.id + '" style="--c:' + s.color + ';animation-delay:' + Math.min(n * 25, 400) + 'ms"><span class="tag">' + esc(s.tag) + '</span><h3>' + esc(s.title) + '</h3><p>' + esc(s.sub) + '</p><span class="meta"><span>' + s.ids.length + ' câu · ' + Math.ceil(s.ids.length * 0.75) + ' phút</span>' + (b != null ? '<span class="badge-best' + cls + '">Tốt nhất ' + b + '%</span>' : '<span>Chưa làm</span>') + '</span></button>';
      n++;
    });
    g.innerHTML = h || '<div class="empty">Không có bộ đề.</div>';
    g.querySelectorAll("[data-set]").forEach(function (b) { b.onclick = function () { start(SETMAP[b.dataset.set]); }; });
  }

  /* ---------- bắt đầu làm bài ---------- */
  function start(set) {
    var seed = Math.floor(Math.random() * 1e9);
    var ids = (mem.shuffleQ || set.random) ? shuffle(set.ids, seed) : set.ids.slice();
    var qs = ids.map(function (id, k) {
      var x = QB[id], opts = x.o.map(function (t, i) { return { t: t, ok: i === 0 }; });
      return { id: id, t: x.t, q: x.q, e: x.e, x: x.x, opts: shuffle(opts, seed + k * 7 + 3) };
    });
    S = { set: set, mode: set.id === "wrg" ? "practice" : mem.mode, qs: qs, idx: 0, ans: qs.map(function () { return -1; }), lock: qs.map(function () { return false; }), streak: 0, best: 0, t0: Date.now(), total: Math.ceil(qs.length * 45), left: Math.ceil(qs.length * 45), dir: 1 };
    if (set.id === "rnd") S.mode = mem.mode;
    clearInterval(timerId);
    if (S.mode === "exam") timerId = setInterval(function () { S.left--; var el = $("#tm"); if (el) { el.textContent = fmtTime(S.left); el.parentNode.classList.toggle("low", S.left <= 60); } if (S.left <= 0) { clearInterval(timerId); toast("Hết giờ! Hệ thống tự nộp bài."); finish(); } }, 1000);
    renderQ(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------- màn hình câu hỏi ---------- */
  function renderQ(animate) {
    var q = S.qs[S.idx], n = S.qs.length, ex = S.mode === "exam", locked = S.lock[S.idx], sel = S.ans[S.idx];
    var done = S.ans.filter(function (a) { return a >= 0; }).length;
    var prog = ex ? done : S.lock.filter(Boolean).length;
    var h = '<div class="view"><div class="qhead"><span class="title">' + esc(S.set.title) + '</span>';
    if (ex) h += '<span class="pill timer ' + (S.left <= 60 ? "low" : "") + '">⏱ <span id="tm">' + fmtTime(S.left) + '</span></span>';
    else h += '<span class="pill streak" id="stk" title="Chuỗi trả lời đúng liên tiếp">🔥 <span id="stkn">' + S.streak + '</span></span>';
    h += '<span class="pill">' + (S.idx + 1) + ' / ' + n + '</span></div>';
    h += '<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + n + '" aria-valuenow="' + prog + '"><i style="width:' + (prog / n * 100) + '%"></i></div>';
    h += '<article class="qcard ' + (animate ? (S.dir > 0 ? "in" : "in-back") : "") + '" id="qc"><div class="qmeta"><span class="chip">Chủ đề ' + q.t + '</span><span>' + esc(topicTitle[q.t] || "") + '</span></div><h2 class="qtext">' + esc(q.q) + '</h2><div class="opts" role="group" aria-label="Các đáp án">';
    q.opts.forEach(function (o, i) {
      var c = "opt";
      if (!ex && locked) { if (o.ok) c += " ok"; else if (i === sel) c += " bad"; else c += " dim"; }
      else if (i === sel) c += " sel";
      h += '<button type="button" class="' + c + '" data-i="' + i + '" style="animation-delay:' + (i * 60) + 'ms" ' + (!ex && locked ? "disabled" : "") + '><span class="k">' + LETTERS[i] + '</span><span class="t">' + esc(o.t) + '</span>' + (!ex && locked ? '<span class="mark">' + (o.ok ? "✓" : i === sel ? "✗" : "") + '</span>' : "") + '</button>';
    });
    h += '</div>';
    if (!ex && locked) h += explainHTML(q, sel);
    h += '</article>';
    h += '<div class="qfoot"><div class="kbd"><kbd>1</kbd>–<kbd>4</kbd> hoặc <kbd>A</kbd>–<kbd>D</kbd> chọn · <kbd>Enter</kbd> ' + (ex ? "câu sau" : "tiếp tục") + (ex ? " · <kbd>←</kbd> câu trước" : "") + '</div><div class="row">';
    if (ex) {
      h += '<button class="btn ghost" id="prev" type="button" ' + (S.idx === 0 ? "disabled" : "") + '>← Trước</button>';
      if (S.idx < n - 1) h += '<button class="btn ghost" id="next" type="button">Sau →</button>';
      h += '<button class="btn" id="submit" type="button">Nộp bài (' + done + '/' + n + ')</button>';
    } else {
      h += '<button class="btn" id="next" type="button" ' + (locked ? "" : "disabled") + '>' + (S.idx === n - 1 ? "Xem kết quả" : "Câu tiếp theo →") + '</button>';
    }
    h += '</div></div>';
    if (ex) { h += '<div class="qmap" aria-label="Bản đồ câu hỏi">'; for (var k = 0; k < n; k++) h += '<button type="button" data-go="' + k + '" class="' + (k === S.idx ? "cur" : S.ans[k] >= 0 ? "done" : "") + '" aria-label="Câu ' + (k + 1) + '">' + (k + 1) + '</button>'; h += '</div>'; }
    h += '</div>';
    app.innerHTML = h;
    app.querySelectorAll(".opt").forEach(function (b) { b.onclick = function () { pick(+b.dataset.i, b); }; });
    var nx = $("#next"); if (nx) nx.onclick = next;
    var pv = $("#prev"); if (pv) pv.onclick = function () { go(S.idx - 1); };
    var sb = $("#submit"); if (sb) sb.onclick = function () { var un = S.ans.filter(function (a) { return a < 0; }).length; dialog("Nộp bài?", un ? "Bạn còn " + un + " câu chưa trả lời. Nộp bài ngay bây giờ?" : "Bạn đã trả lời tất cả các câu. Nộp bài để xem kết quả?", "Nộp bài", "Làm tiếp", finish); };
    app.querySelectorAll("[data-go]").forEach(function (b) { b.onclick = function () { go(+b.dataset.go); }; });
  }
  function explainHTML(q, sel) {
    var good = q.opts[sel] && q.opts[sel].ok;
    var corr = q.opts.filter(function (o) { return o.ok; })[0];
    var h = '<div class="explain ' + (good ? "good" : "wrong") + '" aria-live="polite"><h4>' + (good ? "✔ Chính xác!" : "✘ Chưa đúng") + '</h4>';
    if (!good) h += '<div><b>Đáp án đúng:</b> ' + esc(corr.t) + '</div>';
    h += '<div style="margin-top:6px">' + esc(q.e) + '</div>';
    if (q.x) h += '<div class="extra"><b>Kiến thức mở rộng</b>' + esc(q.x) + '</div>';
    h += '<div class="src">📖 Xem lại: chủ đề ' + q.t + ' – ' + esc(topicTitle[q.t] || "") + '</div></div>';
    return h;
  }
  function pick(i, el) {
    var q = S.qs[S.idx];
    if (S.mode === "exam") { S.ans[S.idx] = i; renderQ(false); return; }
    if (S.lock[S.idx]) return;
    S.ans[S.idx] = i; S.lock[S.idx] = true;
    var ok = q.opts[i].ok;
    mem.answered++; if (ok) mem.correct++;
    var w = mem.wrong[q.id] || 0;
    if (ok) { if (w > 0) mem.wrong[q.id] = w - 1; S.streak++; if (S.streak > S.best) S.best = S.streak; } else { mem.wrong[q.id] = Math.min(5, w + 1); S.streak = 0; }
    save();
    var r = el.getBoundingClientRect();
    renderQ(false);
    var qc = $("#qc");
    if (ok) {
      var okEl = app.querySelector(".opt.ok"); if (okEl) { var rr = okEl.getBoundingClientRect(); burst(rr.left + rr.width / 2, rr.top + rr.height / 2, 34); }
      var st = $("#stk"); if (st) { st.classList.add("bump"); }
      if ([3, 5, 8, 12, 20].indexOf(S.streak) >= 0) { toast("🔥 Chuỗi " + S.streak + " câu đúng liên tiếp!"); burst(innerWidth / 2, innerHeight / 3, 70, true); }
    } else { qc.classList.add("shake"); }
    var ex = $(".explain"); if (ex && ex.scrollIntoView) ex.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
  }
  function go(k) { if (k < 0 || k >= S.qs.length) return; S.dir = k >= S.idx ? 1 : -1; S.idx = k; renderQ(true); }
  function next() {
    if (S.mode === "exam") { if (S.idx < S.qs.length - 1) go(S.idx + 1); return; }
    if (!S.lock[S.idx]) return;
    if (S.idx === S.qs.length - 1) finish(); else go(S.idx + 1);
  }
  document.addEventListener("keydown", function (e) {
    if (!S || !$("#qc") || !$("#modal").hidden) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key.toLowerCase(), i = "1234".indexOf(k);
    if (i < 0) i = "abcd".indexOf(k);
    if (i >= 0 && i < 4) { var b = app.querySelectorAll(".opt")[i]; if (b && !b.disabled) { e.preventDefault(); pick(i, b); } return; }
    if (e.key === "Enter" || e.key === "ArrowRight") { var nx = $("#next"); if (nx && !nx.disabled) { e.preventDefault(); next(); } }
    if (e.key === "ArrowLeft" && S.mode === "exam") go(S.idx - 1);
  });

  /* ---------- kết quả ---------- */
  function finish() {
    clearInterval(timerId);
    var n = S.qs.length, correct = 0, per = {};
    S.qs.forEach(function (q, k) {
      var ok = S.ans[k] >= 0 && q.opts[S.ans[k]].ok;
      if (ok) correct++;
      var p = per[q.t] = per[q.t] || { c: 0, n: 0 }; p.n++; if (ok) p.c++;
      if (S.mode === "exam") {
        mem.answered++; if (ok) mem.correct++;
        var w = mem.wrong[q.id] || 0;
        if (ok) { if (w > 0) mem.wrong[q.id] = w - 1; } else mem.wrong[q.id] = Math.min(5, w + 1);
      }
    });
    var pct = Math.round(correct / n * 100), sc = Math.round(correct / n * 100) / 10;
    var prev = mem.best[S.set.id];
    if (S.set.id !== "rnd" && S.set.id !== "wrg") { if (prev == null || pct > prev) mem.best[S.set.id] = pct; }
    mem.done++; save();
    var used = S.mode === "exam" ? S.total - S.left : (Date.now() - S.t0) / 1000;
    var grade = sc >= 9 ? ["Xuất sắc! 🏆", "Bạn nắm rất chắc kiến thức bộ đề này."] : sc >= 8 ? ["Giỏi! 🎉", "Chỉ còn vài chi tiết nhỏ cần xem lại."] : sc >= 6.5 ? ["Khá tốt 👍", "Hãy xem lại các câu sai để lên mức giỏi."] : sc >= 5 ? ["Đạt yêu cầu", "Nên ôn thêm các chủ đề còn yếu bên dưới."] : ["Cần ôn thêm 📚", "Đừng nản – xem phần giải thích và thử lại nhé!"];
    var R = 74, C = 2 * Math.PI * R;
    var h = '<div class="view result"><section class="score-card"><div class="ring"><svg width="170" height="170" viewBox="0 0 170 170"><circle class="bg" cx="85" cy="85" r="' + R + '" fill="none" stroke-width="14"/><circle class="fg" id="rg" cx="85" cy="85" r="' + R + '" fill="none" stroke-width="14" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '"/></svg><div class="num"><b id="sc">0</b><span>/ 10 điểm</span></div></div>';
    h += '<div><h2>' + grade[0] + '</h2><p>' + grade[1] + '</p><div class="kpis"><div class="kpi"><b>' + correct + '/' + n + '</b>câu đúng</div><div class="kpi"><b>' + pct + '%</b>tỉ lệ đúng</div><div class="kpi"><b>' + fmtTime(used) + '</b>thời gian</div>' + (S.mode === "practice" ? '<div class="kpi"><b>' + S.best + '</b>chuỗi đúng dài nhất</div>' : '') + '</div>';
    h += '<div class="row"><button class="btn" id="again" type="button">Làm lại bộ đề</button>' + (correct < n ? '<button class="btn ghost" id="redo" type="button">Chỉ làm lại câu sai</button>' : '') + '<button class="btn ghost" id="home" type="button">Về trang chủ</button></div></div></section>';
    h += '<section class="box"><h3>Kết quả theo chủ đề</h3>';
    Object.keys(per).sort(function (a, b) { return a.localeCompare(b, "en", { numeric: true }); }).forEach(function (t) { var p = per[t], v = Math.round(p.c / p.n * 100); h += '<div class="tbar"><span>' + t + ' · ' + esc(topicTitle[t] || "") + '</span><span class="tr"><i class="' + (v >= 80 ? "" : v >= 50 ? "mid" : "low") + '" data-w="' + v + '"></i></span><span>' + p.c + '/' + p.n + '</span></div>'; });
    h += '</section><section class="box"><h3>Xem lại từng câu</h3><div class="filters"><button class="tab" type="button" data-f="all" aria-pressed="false">Tất cả</button><button class="tab" type="button" data-f="bad" aria-pressed="true">Câu sai / bỏ trống</button></div><div id="rvl"></div></section></div>';
    app.innerHTML = h;
    window.scrollTo({ top: 0 });
    var ring = $("#rg"); requestAnimationFrame(function () { requestAnimationFrame(function () { ring.style.strokeDashoffset = C * (1 - pct / 100); app.querySelectorAll(".tr i").forEach(function (i) { i.style.width = i.dataset.w + "%"; }); }); });
    var t0 = performance.now(), sEl = $("#sc"); (function cnt(t) { var k = Math.min(1, (t - t0) / 1200); sEl.textContent = (sc * (1 - Math.pow(1 - k, 3))).toFixed(1); if (k < 1) requestAnimationFrame(cnt); })(t0);
    if (pct >= 80) setTimeout(rain, 400);
    function review(f) {
      var hh = "";
      S.qs.forEach(function (q, k) {
        var a = S.ans[k], ok = a >= 0 && q.opts[a].ok;
        if (f === "bad" && ok) return;
        hh += '<details class="rv ' + (ok ? "good" : "") + '"><summary><span class="n">' + (k + 1) + '</span><span>' + esc(q.q) + '</span></summary><div class="body">';
        q.opts.forEach(function (o, i) { var c = o.ok ? "ok" : i === a ? "bad" : ""; hh += '<div class="a ' + c + '">' + LETTERS[i] + '. ' + esc(o.t) + (o.ok ? " ✓" : i === a ? " ✗ (bạn chọn)" : "") + '</div>'; });
        if (a < 0) hh += '<div class="a bad">Bạn chưa trả lời câu này.</div>';
        hh += '<div style="margin-top:8px">' + esc(q.e) + '</div>' + (q.x ? '<div class="extra"><b>Kiến thức mở rộng</b>' + esc(q.x) + '</div>' : '') + '<div class="src" style="margin-top:8px;font-size:12.5px;color:var(--muted)">📖 Chủ đề ' + q.t + ' – ' + esc(topicTitle[q.t] || "") + '</div></div></details>';
      });
      $("#rvl").innerHTML = hh || '<div class="empty">🎉 Không có câu sai – bạn trả lời đúng tất cả!</div>';
    }
    review("bad");
    app.querySelectorAll("[data-f]").forEach(function (b) { b.onclick = function () { app.querySelectorAll("[data-f]").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); review(b.dataset.f); }; });
    $("#again").onclick = function () { var s = S.set; start(s.id === "wrg" ? { id: "wrg", title: s.title, ids: wrongIds().length ? wrongIds() : s.ids, random: true } : s.random ? { id: s.id, title: s.title, ids: shuffle(QB.map(function (x) { return x.id; }), null).slice(0, s.ids.length), random: true } : s); };
    var rd = $("#redo"); if (rd) rd.onclick = function () { var ids = []; S.qs.forEach(function (q, k) { if (!(S.ans[k] >= 0 && q.opts[S.ans[k]].ok)) ids.push(q.id); }); start({ id: "wrg", title: "Làm lại câu sai – " + S.set.title, ids: ids, random: true }); };
    $("#home").onclick = goHome;
  }

  goHome();
  window.__bq = { SETS: SETS, QB: QB, get S() { return S; } };
})();
