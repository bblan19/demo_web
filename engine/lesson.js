/* engine/lesson.js: khung trang học dùng chung cho 9 bài.
 *
 * Khung dựng toàn bộ trang học: thanh trên, lộ trình 9 bài, tab chọn thuật toán, hình mô phỏng,
 * hàng nút điều khiển, câu giải thích, khung code 2 tab (Mã giả | Python), bảng biến, ô nhập dữ liệu,
 * mục "Xem thêm", câu hỏi củng cố và bảng thuật ngữ. Mỗi bài chỉ cần viết hàm sinh bước.
 *
 * Nội dung bài đọc từ data/ (theo docs/dinh-dang-du-lieu.md):
 *   data/modules/<mã-bài>.json   tên bài, mã giả, Python, độ phức tạp, dữ liệu mặc định
 *   data/quiz/<mã-bài>.json      câu hỏi củng cố
 *   data/glossary.json           thuật ngữ (lọc theo danh sách glossary của bài)
 * Không tải được file nào (chưa có, hoặc mở trang trực tiếp bằng file://) thì dùng phần fallback
 * mà trang bài đưa vào.
 *
 * Cần nạp trước: engine/khung.js (thanh điều hướng, chân trang dùng chung), engine/player.js,
 * engine/render-array.js; css/giao-dien.css. Thiếu khung.js thì trang tự dựng thanh trên kiểu cũ.
 *
 * Cách dùng trong modules/<mã-bài>/index.html:
 *   Lesson.mount({
 *     id: "sap-xep",                    // mã bài
 *     root: "../../",                   // đường từ trang bài về gốc repo
 *     algorithms: {                     // hàm sinh bước, theo id thuật toán trong data/modules
 *       bubble: { gen(input) { return steps; } }
 *     },
 *     parseInput(text, rule) {},        // không bắt buộc: chuỗi người dùng gõ → dữ liệu, hoặc chuỗi báo lỗi
 *     formatInput(input, algo) {},      // không bắt buộc: dữ liệu → chuỗi hiện trong ô nhập
 *     randomInput(rule) {},             // không bắt buộc: sinh dữ liệu ngẫu nhiên
 *     inputLabel: "Dãy số",             // không bắt buộc, có thể là hàm (thuật toán) => chuỗi
 *     inputFits(input, algo) {},        // không bắt buộc: đổi tab mà dữ liệu đang dùng không hợp thì trả về false để về mặc định
 *     render: HINH,                     // không bắt buộc: hình vẽ riêng của bài, viết trong ve.js bằng engine/hinh.js
 *     legend: [["cmp", "Đang chạy"]],   // không bắt buộc: chú thích màu riêng, [trạng thái, chữ], hoặc hàm (thuật toán) => danh sách
 *     onCanvasClick(x, y, input) {},    // không bắt buộc: bấm vào hình (x, y từ 0 đến 1) → dữ liệu mới, hoặc null nếu bỏ qua
 *     exampleLabel: "Ví dụ mẫu",        // không bắt buộc: chữ trên nút nạp dữ liệu mặc định
 *     fallback: { module, quiz, glossary }   // nội dung dự phòng, cùng định dạng với file trong data/
 *   });
 *
 * Mỗi bước dùng các trường ở docs/dinh-dang-du-lieu.md; khung đọc thêm linePy (dòng Python đang chạy).
 *
 * Có render thì vẽ bằng hình riêng của bài. Không có render thì vẽ bằng cần cẩu nếu trang có nạp engine/robot.js, không nạp thì vẽ dạng ô (render-array.js).
 * Thêm trong cấu hình: found: true  → ô trong done hiện màu xanh ngọc "Tìm thấy" (bài Tìm kiếm).
 *
 * Mỗi thuật toán trong data/modules/<mã-bài>.json có thể có thêm:
 *   theory    khung Lý thuyết: định nghĩa, ví dụ đời thường, các bước hoạt động
 *   practice  khung Thực hành viết code Python, chấm tự động ngay trên trình duyệt (tải Pyodide khi bấm chạy)
 * Định dạng hai phần này: docs/dinh-dang-du-lieu.md, mục 3.
 */
(function (global) {
  "use strict";

  /* Lộ trình 9 bài. Bài nào làm xong thì đổi ready thành true. */
  const LESSONS = [
    { id: "mang", title: "Mảng", ready: true },
    { id: "sap-xep", title: "Sắp xếp", ready: true },
    { id: "tim-kiem", title: "Tìm kiếm", ready: true },
    { id: "de-quy", title: "Đệ quy", ready: true },
    { id: "chia-de-tri", title: "Chia để trị", ready: true },
    { id: "cay-nhi-phan", title: "Cây nhị phân", ready: true },
    { id: "do-thi", title: "Đồ thị & Mê cung", ready: true },
    { id: "ngan-xep", title: "Ngăn xếp", ready: true },
    { id: "hang-doi", title: "Hàng đợi", ready: true }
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

  function skeleton(mod, current, root, exampleLabel) {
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
${global.Khung ? "" : `<header class="topbar">
  <a class="brand" href="${root}" style="color:inherit;text-decoration:none">Mô phỏng thuật toán Mảng</a>
  <button class="link" id="btnGlossary" type="button">Tra thuật ngữ</button>
  <button class="link" id="btnPresent" type="button" aria-pressed="false">Chế độ trình chiếu</button>
  <button class="btn-outline" id="btnLogin" type="button">Đăng nhập</button>
</header>`}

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

    <div class="card theory" id="theory" hidden></div>

    <div class="pair">
      <div class="col">
        <div class="card stage">
          <canvas id="cv" ${global.RenderRobot ? 'class="robot" ' : ""}role="img" aria-label="Hình mô phỏng"></canvas>
          <div class="legend" id="legend" aria-label="Chú thích màu"></div>
          <div class="ml" id="ml" aria-hidden="true"></div>
        </div>
        <div class="card controls">
          <button id="btnReset" type="button" title="Làm lại (R)">↺ Làm lại</button>
          <button id="btnBack" type="button" title="Lùi 1 bước (←)">◀ Lùi</button>
          <button id="btnPlay" type="button" class="primary" title="Phát / Tạm dừng (Space)">▶ Phát</button>
          <button id="btnNext" type="button" title="Tới 1 bước (→)">Tới ▶</button>
          <label class="speed">Tốc độ
            <input id="speed" type="range" min="1" max="5" value="3" aria-label="Tốc độ mô phỏng">
            <output id="speedOut" for="speed">1×</output>
          </label>
        </div>
        <div class="card explain">
          <span class="stepno" id="stepNo">Bước 1/1</span>
          <p id="explain" aria-live="polite"></p>
        </div>
      </div>
      <div class="col">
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
        <div class="card" id="varCard">
          <h2>Bảng biến <button class="collapse-btn" type="button" data-target="varCard">Thu gọn</button></h2>
          <table class="vars" id="vars"></table>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="input-row">
        <label for="dataInput" id="inputLabel"></label>
        <input id="dataInput">
        <button id="btnUse" type="button">Dùng dữ liệu này</button>
        <button id="btnRandom" type="button">Ngẫu nhiên</button>
        <button id="btnDefault" type="button">${esc(exampleLabel || "Ví dụ SGK")}</button>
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

    <div class="card practice" id="practice" hidden>
      <div class="task"><h2>Thực hành viết code</h2><div id="task"></div><div id="taskHint"></div></div>
      <div class="ed">
        <div class="edh"><span id="fname">bai_tap.py</span><span id="pyState">Python chạy ngay trên trình duyệt</span></div>
        <div class="edb"><div class="gut" id="gut" aria-hidden="true">1</div><textarea id="src" spellcheck="false" aria-label="Khung viết code Python"></textarea></div>
        <div class="edf">
          <button type="button" class="btn teal" id="btnRun">▶ Chạy thử</button>
          <button type="button" class="btn lime" id="btnSubmit">Nộp bài</button>
          <button type="button" class="btn dim" id="btnStarter">Khôi phục code mẫu</button>
          <button type="button" class="btn dim" id="btnHint">Gợi ý</button>
        </div>
        <pre id="out">Kết quả chạy code sẽ hiện ở đây.</pre>
      </div>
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
    if (glossJson && Array.isArray(mod.glossary)) {      // thuật ngữ nào glossary.json chưa có thì lấy ở phần fallback của trang bài
      terms = terms.concat((fb.glossary || []).filter((t) => !terms.some((x) => x.id === t.id))).filter((t) => mod.glossary.includes(t.id));
    }

    // Chỉ giữ thuật toán vừa có nội dung trong data vừa có hàm sinh bước trong trang bài
    const algos = (mod.algorithms || []).filter((a) => cfg.algorithms && cfg.algorithms[a.id]);
    if (!algos.length) {
      app.innerHTML = `<p style="padding:24px">Bài này chưa có thuật toán nào chạy được.</p>`;
      return;
    }

    document.title = `Bài ${LESSONS.findIndex((l) => l.id === cfg.id) + 1}. ${mod.title} – Mô phỏng thuật toán Mảng`;
    app.innerHTML = skeleton(mod, cfg.id, root, cfg.exampleLabel);
    if (global.Khung) {
      Khung.mount({ root, active: "lo-trinh", actions: [
        { id: "btnGlossary", label: "Tra thuật ngữ" },
        { id: "btnPresent", label: "Chế độ trình chiếu", pressed: false }
      ] });
    }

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
    const inputLabel = (a) => (typeof cfg.inputLabel === "function" ? cfg.inputLabel(a) : cfg.inputLabel) ||
      `Dãy số (${rule.minLength || 2}–${rule.maxLength || 10} số, ${rule.minValue == null ? 0 : rule.minValue}–${rule.maxValue == null ? 99 : rule.maxValue}):`;

    /* ----- Vẽ một bước ----- */
    function render(step, info) {
      if (state.anim) state.anim.cancel();
      const present = document.body.classList.contains("present");
      const R = cfg.render || global.RenderRobot || RenderArray;
      state.anim = R.animate(cv, step, info.animate ? info.prev : null, global.RenderRobot
        ? { present, found: !!cfg.found, duration: Math.max(step.ms || 0, Math.min(1500, info.delay * 0.85)) }
        : { present, duration: Math.min(450, info.delay * 0.6) });

      $("explain").textContent = step.explain || "";
      const shown = Array.isArray(step.array) ? step.array.join(", ") : "";
      cv.setAttribute("aria-label", (shown ? "Dữ liệu hiện tại: " + shown + ". " : "") + (step.explain || ""));
      $("stepNo").textContent = `Bước ${info.k + 1}/${info.total}`;

      const hl = state.view === "python" ? step.linePy : step.line;
      [...$("code").children].forEach((li, idx) => li.classList.toggle("hl", idx === hl));
      const src = state.view === "python" ? state.algo.python : state.algo.pseudocode;
      $("ml").innerHTML = hl >= 0 && src && src[hl] != null
        ? `<b class="${state.view === "python" ? "py" : ""}">${state.view === "python" ? "Python" : "Mã giả"} · ${hl + 1}</b>${esc(String(src[hl]).trim())}`
        : `<span>Dòng code đang chạy sẽ hiện ở đây</span>`;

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
      $("codeCard").classList.toggle("py", state.view === "python");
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
      if (state.custom && cfg.inputFits && !cfg.inputFits(state.input, a)) state.custom = false;
      $("inputErr").textContent = "";
      load(a, state.custom ? state.input : defaultFor(a));
    });

    function load(algo, input) {
      state.algo = algo;
      state.input = input;
      $("inputLabel").textContent = inputLabel(algo);
      $("dataInput").value = format(input, algo);
      $("bigO").textContent = algo.complexity || "Chưa có nội dung.";
      showLegend();
      showCode();
      renderQuiz();
      showTheory();
      showPractice();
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

    if (cfg.onCanvasClick) {
      cv.style.cursor = "pointer";
      cv.addEventListener("click", (e) => {
        const b = cv.getBoundingClientRect(), next = cfg.onCanvasClick((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height, state.input);
        if (!next) return;
        $("inputErr").textContent = "";
        state.custom = true;
        load(state.algo, next);
      });
    }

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
    $("btnGlossary").onclick = () => { $("glossary").showModal(); $("glossary").scrollTop = 0; };   // trình duyệt tự cuộn tới nút Đóng, kéo về đầu bảng

    /* ----- Tiện ích ----- */
    function toast(msg) {
      const t = $("toast"); t.textContent = msg; t.classList.add("show");
      setTimeout(() => t.classList.remove("show"), 2600);
    }
    function markDone() {          // Học sinh Vãng lai: tiến trình lưu trên trình duyệt
      store.set("progress." + cfg.id, "done");
      store.set("progress." + cfg.id + "." + state.algo.id, "done");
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
    /* ----- Chú thích màu và ô số tốc độ ----- */
    function showLegend() {
      const own = typeof cfg.legend === "function" ? cfg.legend(state.algo) : cfg.legend;
      const items = own || (cfg.found ? [["idle", "Chưa xét"], ["cmp", "Đang so sánh"], ["swap", "Tìm thấy"]]
        : [["idle", "Chưa xét"], ["cmp", "Đang so sánh"], ["swap", "Đổi chỗ / ghi"], ["done", "Đã cố định (dấu ✓)"]]);
      $("legend").innerHTML = items.map(([k, t]) => `<span><i class="sw" style="background:var(--st-${k});border-color:var(--st-${k}-b)"></i>${esc(t)}</span>`).join("") +
        (cfg.found ? `<span><i class="sw" style="background:var(--st-idle);border-color:var(--st-idle-b);opacity:.35"></i>Đã loại</span>` : "");
    }
    const DEL = (global.Player && Player.DELAYS) || [1600, 1100, 700, 400, 180];
    const showSpeed = () => {
      const d = DEL[Math.max(1, Math.min(DEL.length, Number($("speed").value))) - 1];
      $("speedOut").textContent = (Math.round(700 / d * 10) / 10).toString().replace(".", ",") + "×";
    };
    $("speed").addEventListener("input", showSpeed);
    showSpeed();

    /* ----- Khung Lý thuyết ----- */
    const fmt = (t) => esc(t).replace(/`([^`]+)`/g, (m, c) => `<code${c.length <= 16 ? ' class="nb"' : ""}>${c}</code>`);
    function showTheory() {
      const th = state.algo.theory, box = $("theory");
      if (!th) { box.hidden = true; return; }
      box.hidden = false;
      const nm = String(state.algo.name).replace(/^Bài tập:\s*/i, "");
      box.innerHTML = `<div class="def"><h2>${esc(nm.charAt(0).toUpperCase() + nm.slice(1))} là gì?</h2><p>${fmt(th.what || "")}</p>` +
        (th.idea ? `<p class="idea">${fmt(th.idea)}</p>` : "") +
        (th.tags || []).map((x) => `<span class="pill">${esc(x)}</span>`).join("") +
        `</div><div class="how"><h2>Cách hoạt động</h2><ol>${(th.steps || []).map((x) => `<li><span>${fmt(x)}</span></li>`).join("")}</ol></div>`;
    }

    /* ----- Khung Thực hành viết code ----- */
    const PYODIDE = cfg.pyodide || "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js";
    const codeKey = () => `code.${cfg.id}.${state.algo.id}`;
    const starterOf = (pr) => (Array.isArray(pr.starter) ? pr.starter.join("\n") : (pr.starter || "")) + "\n";
    const gut = () => {
      const n = $("src").value.split("\n").length;
      $("gut").textContent = Array.from({ length: n }, (_, i) => i + 1).join("\n");
      $("gut").scrollTop = $("src").scrollTop;
    };
    function showPractice() {
      const pr = state.algo.practice, box = $("practice");
      if (!pr) { box.hidden = true; return; }
      box.hidden = false;
      $("fname").textContent = pr.fn + ".py";
      const passed = store.get(`practice.${cfg.id}.${state.algo.id}`) === "done";
      $("task").innerHTML = `<p>${fmt(pr.task || "")}</p>` + (pr.example ? `<p>Ví dụ: <code>${esc(pr.example)}</code></p>` : "") +
        `<p class="note">${(pr.forbid || []).length ? `Không dùng ${pr.forbid.map((x) => `<code>${esc(x.trim().replace("(", "()"))}</code>`).join(", ")}. ` : ""}<b>Chạy thử</b> in kết quả với ví dụ; <b>Nộp bài</b> chấm với ${(pr.tests || []).length} bộ dữ liệu.</p>` +
        (passed ? `<p><span class="pill ok">Đã nộp đạt ✓</span></p>` : "");
      $("taskHint").innerHTML = "";
      $("src").value = store.get(codeKey()) || starterOf(pr);
      $("out").textContent = "Kết quả chạy code sẽ hiện ở đây.";
      gut();
    }
    $("src").addEventListener("input", () => { gut(); store.set(codeKey(), $("src").value); });
    $("src").addEventListener("scroll", () => { $("gut").scrollTop = $("src").scrollTop; });
    $("src").addEventListener("keydown", (e) => {
      const t = e.target, a = t.selectionStart, b = t.selectionEnd, v = t.value;
      if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); t.setRangeText("    ", a, b, "end"); t.dispatchEvent(new Event("input")); }
      else if (e.key === "Enter") {
        const ls = v.lastIndexOf("\n", a - 1) + 1, cur = v.slice(ls, a);
        const ind = cur.match(/^ */)[0] + (/:\s*$/.test(cur) ? "    " : "");
        e.preventDefault(); t.setRangeText("\n" + ind, a, b, "end"); t.dispatchEvent(new Event("input"));
      }
    });
    $("btnStarter").onclick = () => { $("src").value = starterOf(state.algo.practice); store.set(codeKey(), ""); gut(); };
    $("btnHint").onclick = () => { $("taskHint").innerHTML = `<div class="hint">${fmt(state.algo.practice.hint || "Chưa có gợi ý.")}</div>`; };

    /* Python chạy trong Web Worker để code của học sinh lặp vô hạn cũng không làm treo trang (quá 6 giây thì dừng). */
    const WORKER = `importScripts(${JSON.stringify(PYODIDE)});
const ready = loadPyodide();
ready.then(() => postMessage({ ready: true }), (e) => postMessage({ fatal: String(e) }));
const last = (e) => String((e && e.message) || e).trim().split("\\n").slice(-1)[0];
onmessage = async (e) => {
  const { code, mode, fn, tests, inPlace } = e.data, P = await ready;
  let out = "";
  P.setStdout({ batched: (s) => { out += s + "\\n"; } }); P.setStderr({ batched: (s) => { out += s + "\\n"; } });
  const ns = P.globals.get("dict")();
  try { P.runPython("import copy", { globals: ns }); P.runPython(code, { globals: ns }); }
  catch (err) { postMessage({ out, err: last(err) }); return; }
  if (!ns.has(fn)) { postMessage({ out, err: "Chưa có hàm " + fn + "." }); return; }
  const call = "_a = copy.deepcopy(list(_args))\\n_r = " + fn + "(*_a)\\n" +
    (inPlace == null ? "_r" : "_r if _r is not None else _a[" + inPlace + "]");
  const res = [];
  for (const t of (mode === "run" ? tests.slice(0, 1) : tests)) {
    try {
      ns.set("_args", P.toPy(t.args));
      const r = P.runPython(call, { globals: ns });
      const got = r && r.toJs ? r.toJs() : r;
      if (r && r.destroy) r.destroy();
      res.push({ args: t.args, got: got === undefined ? null : got, expect: t.expect });
    } catch (err) { res.push({ args: t.args, err: last(err), expect: t.expect }); }
  }
  postMessage({ out, res });
};`;
    let wk = null, wkP = null, job = null, busy = false;
    function worker() {
      if (wkP) return wkP;
      $("pyState").textContent = "Đang tải Python…";
      wkP = new Promise((ok, fail) => {
        wk = new Worker(URL.createObjectURL(new Blob([WORKER], { type: "text/javascript" })));
        const lt = setTimeout(() => { wk.terminate(); wkP = null; fail("timeout"); }, 60000);
        wk.onmessage = (e) => {
          const d = e.data;
          if (d.ready) { clearTimeout(lt); $("pyState").textContent = "Python sẵn sàng"; ok(wk); }
          else if (d.fatal) { clearTimeout(lt); wkP = null; fail(d.fatal); }
          else if (job) { const j = job; job = null; clearTimeout(j.t); j.res(d); }
        };
        wk.onerror = (e) => { clearTimeout(lt); wkP = null; fail(e.message || "error"); };
      });
      return wkP;
    }
    async function runPy(msg) {
      let w;
      try { w = await worker(); }
      catch (e) { $("pyState").textContent = "Chưa tải được Python"; return { err: "Không tải được trình chạy Python. Kiểm tra kết nối mạng rồi thử lại." }; }
      return new Promise((res) => {
        const t = setTimeout(() => { w.terminate(); wkP = null; job = null; $("pyState").textContent = "Đã dừng code";
          res({ err: "Code chạy quá 6 giây, có thể bị vòng lặp vô hạn. Kiểm tra lại điều kiện dừng." }); }, 6000);
        job = { res, t };
        w.postMessage(msg);
      });
    }
    const show = (x) => (Array.isArray(x) ? "[" + x.map(show).join(", ") + "]" : x == null ? "None" : x === true ? "True" : x === false ? "False" : typeof x === "string" ? `"${x}"` : String(x));
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    async function grade(mode) {
      if (busy) return;
      const pr = state.algo.practice, code = $("src").value, bare = code.replace(/#.*/g, "");   // bare: bỏ chú thích khi tìm đoạn code bị cấm
      /* "max(" chỉ tính khi là lời gọi hàm riêng, không tính khi nằm trong tên khác như tim_max( */
      const used = (f) => /^[A-Za-z_]/.test(f)
        ? new RegExp("(^|[^\\w.])" + f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(bare) : bare.includes(f);
      if (mode === "test" && (pr.forbid || []).some(used)) {
        $("out").innerHTML = `<span class="fail">Bài này cần tự viết thuật toán, không dùng ${pr.forbid.map((x) => esc(x.trim())).join(", ")}.</span>`; return;
      }
      busy = true;
      $("out").textContent = wkP ? (mode === "run" ? "Đang chạy…" : "Đang chấm…") : "Đang tải Python (lần đầu khoảng 5–15 giây)…";
      const r = await runPy({ code, mode, fn: pr.fn, tests: pr.tests || [], inPlace: pr.inPlace == null ? null : pr.inPlace });
      busy = false;
      if (r.err && !r.res) { $("out").innerHTML = (r.out ? esc(r.out) : "") + `<span class="fail">Lỗi: ${esc(r.err)}</span>`; return; }
      const call = (t) => `${pr.fn}(${t.args.map(show).join(", ")})`;
      if (mode === "run") {
        const t = r.res[0];
        $("out").innerHTML = (r.out ? esc(r.out) : "") + (t.err ? `<span class="fail">Lỗi: ${esc(t.err)}</span>` : `${esc(call(t))} → ${esc(show(t.got))}`);
        return;
      }
      const ok = r.res.filter((t) => !t.err && same(t.got, t.expect)).length;
      $("out").innerHTML = r.res.map((t) => (!t.err && same(t.got, t.expect))
        ? `<span class="pass">✓ ${esc(call(t))} → ${esc(show(t.got))}</span>`
        : `<span class="fail">✗ ${esc(call(t))} → ${t.err ? "lỗi: " + esc(t.err) : esc(show(t.got))}   (cần ${esc(show(t.expect))})</span>`).join("\n") +
        `\n\n<b class="${ok === r.res.length ? "pass" : "fail"}">Đạt ${ok}/${r.res.length} bộ dữ liệu</b>`;
      if (ok === r.res.length) {
        store.set(`practice.${cfg.id}.${state.algo.id}`, "done");
        (global.Khung ? Khung.toast : toast)("Bài thực hành đạt ✓");
      }
    }
    $("btnRun").onclick = () => grade("run");
    $("btnSubmit").onclick = () => grade("test");

    new ResizeObserver(() => player.redraw()).observe(cv);
    global.addEventListener("khung:theme", () => player.redraw());   // đổi sáng/tối: vẽ lại bằng màu mới
    if (document.fonts) document.fonts.addEventListener("loadingdone", () => player.redraw());   // phông chữ tải xong: vẽ lại bằng phông đúng

    load(algos[0], defaultFor(algos[0]));
    return { player, state };
  }

  global.Lesson = { mount, LESSONS, defaultParse, defaultRandom };
})(typeof window !== "undefined" ? window : globalThis);
