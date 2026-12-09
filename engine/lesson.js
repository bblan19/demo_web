/* engine/lesson.js: khung trang học dùng chung cho 9 bài.
 *
 * Khung dựng toàn bộ trang học: thanh trên, lộ trình 9 bài, tab chọn thuật toán, hình mô phỏng,
 * khung code 2 tab (Mã giả | Python), câu giải thích, bảng biến, thanh điều khiển, ô nhập dữ liệu,
 * mục "Xem thêm", câu hỏi củng cố và bảng thuật ngữ. Mỗi bài chỉ cần viết hàm sinh bước.
 *
 * Nội dung bài đọc từ data/ (theo docs/dinh-dang-du-lieu.md):
 *   data/modules/<mã-bài>.json   tên bài, mã giả, Python, độ phức tạp, dữ liệu mặc định
 *   data/quiz/<mã-bài>.json      câu hỏi củng cố
 *   data/glossary.json           thuật ngữ (lọc theo danh sách glossary của bài)
 * Không tải được file nào (chưa có, hoặc mở trang trực tiếp bằng file://) thì dùng phần fallback
 * mà trang bài đưa vào.
 *
 * Cần nạp trước: engine/player.js, engine/render-array.js; css/giao-dien.css.
 *
 * Cách dùng trong modules/<mã-bài>/index.html:
 *   Lesson.mount({
 *     id: "sap-xep",                    // mã bài
 *     root: "../../",                   // đường từ trang bài về gốc repo
 *     algorithms: {                     // hàm sinh bước, theo id thuật toán trong data/modules
 *       bubble: { gen(input) { return steps; } }
 *     },
 *     parseInput(text, rule) {},        // không bắt buộc: chuỗi người dùng gõ → dữ liệu, hoặc chuỗi báo lỗi
 *     formatInput(input) {},            // không bắt buộc: dữ liệu → chuỗi hiện trong ô nhập
 *     randomInput(rule) {},             // không bắt buộc: sinh dữ liệu ngẫu nhiên
 *     inputLabel: "Dãy số",             // không bắt buộc
 *     fallback: { module, quiz, glossary }   // nội dung dự phòng, cùng định dạng với file trong data/
 *   });
 *
 * Mỗi bước dùng các trường ở docs/dinh-dang-du-lieu.md; khung đọc thêm linePy (dòng Python đang chạy).
 */
(function (global) {
  "use strict";

  /* Lộ trình 9 bài. Bài nào làm xong thì đổi ready thành true. */
  const LESSONS = [
    { id: "mang", title: "Mảng", ready: false },
    { id: "sap-xep", title: "Sắp xếp", ready: true },
    { id: "tim-kiem", title: "Tìm kiếm", ready: false },
    { id: "de-quy", title: "Đệ quy", ready: false },
    { id: "chia-de-tri", title: "Chia để trị", ready: false },
    { id: "cay-nhi-phan", title: "Cây nhị phân", ready: false },
    { id: "do-thi", title: "Đồ thị & Mê cung", ready: false },
    { id: "ngan-xep", title: "Ngăn xếp", ready: false },
    { id: "hang-doi", title: "Hàng đợi", ready: false }
  ];

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* localStorage có thể bị chặn (cửa sổ ẩn danh, trình duyệt cấu hình chặt) nên luôn bọc try/catch. */
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* bỏ qua */ } }
  };

  async function loadJson(url) {
    if (location.protocol === "file:") return null;      // mở trực tiếp bằng file://: trình duyệt chặn fetch, dùng fallback
    try {
      const res = await fetch(url, { cache: "no-cache" });
      if (!res.ok) return null;
      return await res.json();
    } catch (e) { return null; }
  }

  function defaultParse(text, rule) {
    const r = Object.assign({ minLength: 2, maxLength: 10, minValue: 0, maxValue: 99 }, rule);
    const parts = String(text).split(/[\s,;]+/).filter(Boolean);
    if (parts.length < r.minLength || parts.length > r.maxLength) return `Cần từ ${r.minLength} đến ${r.maxLength} số.`;
    const nums = parts.map(Number);
    if (nums.some((v) => !Number.isInteger(v) || v < r.minValue || v > r.maxValue)) {
      return `Chỉ dùng số nguyên từ ${r.minValue} đến ${r.maxValue}, cách nhau bằng dấu phẩy.`;
    }
    return nums;
  }

  function defaultRandom(rule) {
    const r = Object.assign({ minLength: 2, maxLength: 10, minValue: 0, maxValue: 99 }, rule);
    const lo = Math.max(r.minLength, 6), hi = Math.min(r.maxLength, 8);
    const n = lo + Math.floor(Math.random() * (hi - lo + 1));
    const top = Math.min(r.maxValue, 30);
    return Array.from({ length: n }, () => r.minValue + 1 + Math.floor(Math.random() * (top - r.minValue)));
  }

  function skeleton(mod, current, root) {
    const order = LESSONS.findIndex((l) => l.id === current) + 1;
    const road = LESSONS.map((l, i) => {
      const done = store.get("progress." + l.id) === "done";
      const tag = done ? "✓ đã học" : (l.ready ? "" : "sắp có");
      const name = `${i + 1}. ${esc(l.title)}`;
      const label = l.ready && l.id !== current ? `<a href="${root}modules/${l.id}/">${name}</a>` : name;
      const cls = [l.id === current ? "current" : "", l.ready ? "" : "soon"].join(" ").trim();
      return `<li class="${cls}"${l.id === current ? ' aria-current="page"' : ""}>${label} <span class="tag" data-tag="${l.id}">${tag}</span></li>`;
    }).join("");

    return `
<header class="topbar">
  <a class="brand" href="${root}" style="color:inherit;text-decoration:none">Mô phỏng thuật toán Mảng</a>
  <button class="link" id="btnGlossary" type="button">Tra thuật ngữ</button>
  <button class="link" id="btnPresent" type="button" aria-pressed="false">Chế độ trình chiếu</button>
  <button class="btn-outline" id="btnLogin" type="button">Đăng nhập</button>
</header>

<main class="layout">
  <nav class="card roadmap" aria-label="Lộ trình">
    <h2>Lộ trình 9 bài</h2>
    <ol>${road}</ol>
  </nav>

  <section class="center">
    <div class="lesson-head">
      <h1>Bài ${order || mod.order || ""}. ${esc(mod.title)}</h1>
      <div class="tabs" role="tablist" aria-label="Chọn thuật toán" id="algoTabs"></div>
    </div>
    ${mod.intro ? `<p class="intro" style="margin:0;color:var(--quiet)">${esc(mod.intro)}</p>` : ""}

    <div class="pair">
      <div class="card stage">
        <canvas id="cv" role="img" aria-label="Hình mô phỏng"></canvas>
        <div class="legend" aria-label="Chú thích màu">
          <span><i class="sw" style="background:var(--st-idle);border-color:var(--st-idle-b)"></i>Chưa xét</span>
          <span><i class="sw" style="background:var(--st-cmp);border-color:var(--st-cmp-b)"></i>Đang so sánh (viền đậm)</span>
          <span><i class="sw" style="background:var(--st-swap);border-color:var(--st-swap-b);border-style:dashed"></i>Đang đổi chỗ / ghi (viền đứt)</span>
          <span><i class="sw" style="background:var(--st-done);border-color:var(--st-done-b)"></i>Đã xong (dấu ✓)</span>
        </div>
      </div>
      <div class="card" id="codeCard">
        <div class="code-head">
          <h2>Thuật toán</h2>
          <div class="code-tabs" role="tablist" aria-label="Cách viết thuật toán">
            <button type="button" role="tab" data-view="pseudo" aria-selected="true">Mã giả</button>
            <button type="button" role="tab" data-view="python" aria-selected="false">Python</button>
          </div>
          <button class="collapse-btn" type="button" data-target="codeCard">Thu gọn</button>
        </div>
        <ol class="code" id="code"></ol>
      </div>
    </div>

    <div class="pair" style="align-items:start">
      <div class="card explain">
        <span class="stepno" id="stepNo">Bước 1/1</span>
        <p id="explain" aria-live="polite"></p>
      </div>
      <div class="card" id="varCard">
        <h2>Bảng biến <button class="collapse-btn" type="button" data-target="varCard">Thu gọn</button></h2>
        <table class="vars" id="vars"></table>
      </div>
    </div>

    <div class="card">
      <div class="controls">
        <button id="btnReset" type="button" title="Làm lại (R)">↺ Làm lại</button>
        <button id="btnBack" type="button" title="Lùi 1 bước (←)">◀ Lùi</button>
        <button id="btnPlay" type="button" class="primary" title="Phát / Tạm dừng (Space)">▶ Phát</button>
        <button id="btnNext" type="button" title="Tới 1 bước (→)">Tới ▶</button>
        <label class="speed">Tốc độ
          <input id="speed" type="range" min="1" max="5" value="3" aria-label="Tốc độ mô phỏng">
        </label>
      </div>
    </div>

    <div class="card">
      <div class="input-row">
        <label for="dataInput" id="inputLabel"></label>
        <input id="dataInput">
        <button id="btnUse" type="button">Dùng dữ liệu này</button>
        <button id="btnRandom" type="button">Ngẫu nhiên</button>
        <button id="btnDefault" type="button">Ví dụ SGK</button>
        <div class="err" id="inputErr" role="alert"></div>
      </div>
      <details class="more">
        <summary>Xem thêm: độ phức tạp</summary>
        <p id="bigO" style="margin:8px 0 0"></p>
      </details>
    </div>

    <div class="card quiz">
      <h2>Câu hỏi củng cố</h2>
      <div id="quiz"></div>
    </div>
  </section>
</main>

<dialog id="glossary">
  <h3 style="margin-top:0">Bảng thuật ngữ Việt – Anh</h3>
  <table id="glossaryTable"></table>
  <form method="dialog" style="text-align:right;margin-top:12px"><button class="btn-outline">Đóng</button></form>
</dialog>
<div class="toast" id="toast"></div>`;
  }

  async function mount(cfg) {
    const root = cfg.root || "../../";
    const fb = cfg.fallback || {};
    const app = document.getElementById(cfg.mountId || "app") || document.body;

    const [modJson, quizJson, glossJson] = await Promise.all([
      loadJson(`${root}data/modules/${cfg.id}.json`),
      loadJson(`${root}data/quiz/${cfg.id}.json`),
      loadJson(`${root}data/glossary.json`)
    ]);
    const mod = modJson || fb.module;
    if (!mod) {
      app.innerHTML = `<p style="padding:24px">Chưa có nội dung cho bài này (thiếu data/modules/${esc(cfg.id)}.json).</p>`;
      return;
    }
    const quiz = (quizJson && quizJson.questions) || (fb.quiz && fb.quiz.questions) || [];
    let terms = (glossJson && glossJson.terms) || fb.glossary || [];
    if (glossJson && Array.isArray(mod.glossary)) terms = terms.filter((t) => mod.glossary.includes(t.id));

    // Chỉ giữ thuật toán vừa có nội dung trong data vừa có hàm sinh bước trong trang bài
    const algos = (mod.algorithms || []).filter((a) => cfg.algorithms && cfg.algorithms[a.id]);
    if (!algos.length) {
      app.innerHTML = `<p style="padding:24px">Bài này chưa có thuật toán nào chạy được.</p>`;
      return;
    }

    document.title = `Bài ${LESSONS.findIndex((l) => l.id === cfg.id) + 1}. ${mod.title} – Mô phỏng thuật toán Mảng`;
    app.innerHTML = skeleton(mod, cfg.id, root);

    const $ = (id) => document.getElementById(id);
    const cv = $("cv");
    const parse = cfg.parseInput || defaultParse;
    const format = cfg.formatInput || ((v) => (Array.isArray(v) ? v.join(", ") : JSON.stringify(v)));
    const random = cfg.randomInput || defaultRandom;
    const rule = mod.inputRule || {};

    const state = {
      algo: algos[0],
      input: null,
      custom: false,               // người dùng đã tự nhập dữ liệu chưa
      view: store.get("lesson.codeView") === "python" ? "python" : "pseudo",
      anim: null
    };

    const defaultFor = (a) => (a.defaultInput !== undefined ? a.defaultInput : mod.defaultInput);
    $("inputLabel").textContent = cfg.inputLabel ||
      `Dãy số (${rule.minLength || 2}–${rule.maxLength || 10} số, ${rule.minValue == null ? 0 : rule.minValue}–${rule.maxValue == null ? 99 : rule.maxValue}):`;

    /* ----- Vẽ một bước ----- */
    function render(step, info) {
      if (state.anim) state.anim.cancel();
      const present = document.body.classList.contains("present");
      state.anim = RenderArray.animate(cv, step, info.animate ? info.prev : null,
        { present, duration: Math.min(450, info.delay * 0.6) });

      $("explain").textContent = step.explain || "";
      const shown = Array.isArray(step.array) ? step.array.join(", ") : "";
      cv.setAttribute("aria-label", (shown ? "Dữ liệu hiện tại: " + shown + ". " : "") + (step.explain || ""));
      $("stepNo").textContent = `Bước ${info.k + 1}/${info.total}`;

      const hl = state.view === "python" ? step.linePy : step.line;
      [...$("code").children].forEach((li, idx) => li.classList.toggle("hl", idx === hl));

      const labels = state.algo.counterLabels || {};
      const rows = Object.entries(step.vars || {}).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`);
      if (Array.isArray(step.array)) rows.push(`<tr><td>n</td><td>${step.array.length}</td></tr>`);
      if (labels.cmp && step.cmp != null) rows.push(`<tr><td>${esc(labels.cmp)}</td><td>${step.cmp}</td></tr>`);
      if (labels.sw && step.sw != null) rows.push(`<tr><td>${esc(labels.sw)}</td><td>${step.sw}</td></tr>`);
      $("vars").innerHTML = rows.join("");
    }

    const player = Player.create({
      render,
      onFinish: markDone,
      buttons: { play: $("btnPlay"), back: $("btnBack"), next: $("btnNext"), reset: $("btnReset") },
      speed: $("speed"),
      ignoreKey: () => $("glossary").open
    });

    /* ----- Khung code 2 tab ----- */
    function showCode() {
      const a = state.algo;
      const hasPy = Array.isArray(a.python) && a.python.length > 0;
      const hasPseudo = Array.isArray(a.pseudocode) && a.pseudocode.length > 0;
      if (state.view === "python" && !hasPy) state.view = "pseudo";
      if (state.view === "pseudo" && !hasPseudo && hasPy) state.view = "python";
      document.querySelectorAll(".code-tabs button").forEach((b) => {
        const v = b.dataset.view, ok = v === "python" ? hasPy : hasPseudo;
        b.disabled = !ok;
        b.title = ok ? "" : "Chưa có cách viết này";
        b.setAttribute("aria-selected", String(v === state.view));
      });
      const lines = (state.view === "python" ? a.python : a.pseudocode) || [];
      $("code").innerHTML = lines.map((l, i) => `<li><span class="ln">${i + 1}</span>${esc(l)}</li>`).join("");
    }

    document.querySelectorAll(".code-tabs button").forEach((b) => b.onclick = () => {
      state.view = b.dataset.view;
      store.set("lesson.codeView", state.view);
      showCode();
      player.redraw();
    });

    /* ----- Chọn thuật toán ----- */
    $("algoTabs").innerHTML = algos.map((a, i) =>
      `<button type="button" role="tab" data-algo="${esc(a.id)}" aria-selected="${i === 0}">${esc(a.name)}</button>`).join("");
    $("algoTabs").querySelectorAll("button").forEach((b) => b.onclick = () => {
      $("algoTabs").querySelectorAll("button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
      const a = algos.find((x) => x.id === b.dataset.algo);
      load(a, state.custom ? state.input : defaultFor(a));
    });

    function load(algo, input) {
      state.algo = algo;
      state.input = input;
      $("dataInput").value = format(input);
      $("bigO").textContent = algo.complexity || "Chưa có nội dung.";
      showCode();
      renderQuiz();
      player.setSteps(cfg.algorithms[algo.id].gen(input));
    }

    /* ----- Nhập dữ liệu ----- */
    $("btnUse").onclick = () => {
      const r = parse($("dataInput").value, rule, state.algo);
      if (typeof r === "string") { $("inputErr").textContent = r; return; }
      $("inputErr").textContent = "";
      state.custom = true;
      load(state.algo, r);
    };
    $("dataInput").addEventListener("keydown", (e) => { if (e.key === "Enter") $("btnUse").click(); });
    $("btnRandom").onclick = () => {
      $("inputErr").textContent = "";
      state.custom = true;
      load(state.algo, random(rule, state.algo));
    };
    $("btnDefault").onclick = () => {
      $("inputErr").textContent = "";
      state.custom = false;
      load(state.algo, defaultFor(state.algo));
    };

    /* ----- Câu hỏi củng cố ----- */
    function renderQuiz() {
      const qs = quiz.filter((q) => q.algorithm == null || q.algorithm === state.algo.id);
      if (!qs.length) { $("quiz").innerHTML = `<p style="margin:0;color:var(--quiet)">Chưa có câu hỏi cho thuật toán này.</p>`; return; }
      $("quiz").innerHTML = qs.map((q, qi) => `
        <div class="q"><p>${qi + 1}. ${esc(q.question)}</p>
          ${q.options.map((o, oi) => `<label><input type="radio" name="q${qi}" value="${oi}"> ${esc(o)}</label>`).join("")}
          <div class="fb" id="fb${qi}" aria-live="polite"></div></div>`).join("");
      qs.forEach((q, qi) => {
        document.querySelectorAll(`input[name="q${qi}"]`).forEach((inp) => inp.onchange = () => {
          inp.closest(".q").querySelectorAll("label").forEach((l) => l.classList.remove("right-ans", "wrong-ans"));
          const ok = Number(inp.value) === q.answer;
          inp.parentElement.classList.add(ok ? "right-ans" : "wrong-ans");
          $("fb" + qi).textContent = (ok ? "✓ Đúng rồi. " : "✗ Chưa đúng. ") + (q.explain || "");
        });
      });
    }

    /* ----- Thuật ngữ ----- */
    $("glossaryTable").innerHTML = `<tr><th>Tiếng Việt</th><th>Tiếng Anh</th><th>Nghĩa ngắn</th></tr>` +
      (terms.length ? terms.map((t) => `<tr><td>${esc(t.vi)}</td><td>${esc(t.en)}</td><td>${esc(t.definition)}</td></tr>`).join("")
        : `<tr><td colspan="3">Chưa có thuật ngữ cho bài này.</td></tr>`);
    $("btnGlossary").onclick = () => $("glossary").showModal();

    /* ----- Tiện ích ----- */
    function toast(msg) {
      const t = $("toast"); t.textContent = msg; t.classList.add("show");
      setTimeout(() => t.classList.remove("show"), 2600);
    }
    function markDone() {          // Học sinh Vãng lai: tiến trình lưu trên trình duyệt
      store.set("progress." + cfg.id, "done");
      const tag = document.querySelector(`[data-tag="${cfg.id}"]`);
      if (tag) tag.textContent = "✓ đã học";
    }
    $("btnLogin").onclick = () => toast("Chức năng đăng nhập đang được làm. Bạn vẫn học đầy đủ mà không cần đăng nhập.");
    $("btnPresent").onclick = () => {
      const on = document.body.classList.toggle("present");
      $("btnPresent").setAttribute("aria-pressed", String(on));
      $("btnPresent").textContent = on ? "Thoát trình chiếu" : "Chế độ trình chiếu";
      player.redraw();
    };
    document.querySelectorAll(".collapse-btn").forEach((b) => b.onclick = () => {
      const card = $(b.dataset.target); card.classList.toggle("collapsed");
      b.textContent = card.classList.contains("collapsed") ? "Mở" : "Thu gọn";
    });
    new ResizeObserver(() => player.redraw()).observe(cv);

    load(algos[0], defaultFor(algos[0]));
    return { player, state };
  }

  global.Lesson = { mount, LESSONS, defaultParse, defaultRandom };
})(typeof window !== "undefined" ? window : globalThis);
