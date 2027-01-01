/* engine/khung.js: thanh điều hướng, chân trang và nút sáng/tối dùng chung cho mọi trang.
 *
 * Cách dùng (sau khi nạp css/giao-dien.css):
 *   <script src="<gốc>/engine/khung.js"></script>
 *   Khung.mount({
 *     root: "../../",                 // đường từ trang hiện tại về gốc repo ("./" nếu là trang chủ)
 *     active: "lo-trinh",             // mục đang sáng trên thanh: "trang-chu" | "cach-hoc" | "lo-trinh"
 *     actions: [                      // không bắt buộc: nút riêng của trang, hiện bên trái nút sáng/tối
 *       { id: "btnGlossary", label: "Tra thuật ngữ" }
 *     ],
 *     footer: true                    // có chân trang hay không (mặc định có)
 *   });
 *
 * Vạch xanh dưới thanh trượt theo mục đang xem: ở trang chủ nó đổi khi bấm hoặc cuộn tới mục,
 * ở trang bài học nó đứng ở mục "active".
 *
 * Thanh có sẵn nút Đăng nhập (id="btnLogin"). Trang nào cần xử lý riêng thì gán lại onclick cho nút này.
 * Khi đổi chế độ sáng/tối, khung phát sự kiện "khung:theme" trên window để trang vẽ lại hình (canvas).
 * Chế độ đã chọn được lưu trong localStorage (khoá "theme") và áp dụng ngay khi nạp file này.
 */
(function (global) {
  "use strict";

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* bỏ qua */ } }
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* Áp dụng chế độ đã lưu càng sớm càng tốt để trang không bị chớp màu */
  const saved = store.get("theme");
  if (saved === "dark" || saved === "light") document.documentElement.dataset.theme = saved;

  const media = global.matchMedia ? global.matchMedia("(prefers-color-scheme: dark)") : null;
  function isDark() {
    const t = document.documentElement.dataset.theme;
    return t ? t === "dark" : !!(media && media.matches);
  }

  const LOGO = `<svg width="28" height="28" viewBox="0 0 30 30" aria-hidden="true"><rect x="2" y="4" width="26" height="3" rx="1.5" fill="#fff"/><line x1="15" y1="7" x2="15" y2="14" stroke="#fff" stroke-width="1.5"/><path d="M9 18 L11 14 H19 L21 18" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><rect x="9" y="19" width="12" height="9" rx="2" fill="#87DF2C"/></svg>`;
  const SUN = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`;
  const MOON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>`;

  const NAV = [
    { id: "trang-chu", label: "Trang chủ", hash: "" },
    { id: "cach-hoc", label: "Cách học", hash: "#cach-hoc" },
    { id: "lo-trinh", label: "Lộ trình", hash: "#lo-trinh" }
  ];

  function header(o) {
    const nav = NAV.map((n) => `<a href="${o.root}${n.hash}" data-nav="${n.id}" class="${n.id === o.active ? "on" : ""}"${n.id === o.active ? ' aria-current="page"' : ""}>${n.label}</a>`).join("");
    const acts = (o.actions || []).map((a) => `<button type="button" class="link" id="${esc(a.id)}"${a.pressed != null ? ` aria-pressed="${a.pressed}"` : ""}>${esc(a.label)}</button>`).join("");
    return `<header class="site-top"><div class="in">
  <a class="logo" href="${o.root}">${LOGO}<span>Mô phỏng Mảng</span></a>
  <nav aria-label="Điều hướng chính">${nav}<i class="bar" aria-hidden="true"></i></nav>
  ${acts}
  <button type="button" class="icon" id="btnTheme" aria-label="Chuyển chế độ sáng tối" title="Chế độ sáng / tối"></button>
  <button type="button" class="login" id="btnLogin">Đăng nhập</button>
</div></header>`;
  }

  function footer(o) {
    return `<footer class="site-foot"><div class="in">
  <div class="cols">
    <div><div class="logo">${LOGO}Mô phỏng Mảng</div>Website mô phỏng thuật toán trên mảng và cấu trúc dữ liệu cho học sinh THPT, bám sát SGK Tin học 11.</div>
    <div><h4>Liên kết</h4><a href="${o.root}">Trang chủ</a><a href="${o.root}#cach-hoc">Cách học</a><a href="${o.root}#lo-trinh">Lộ trình</a></div>
    <div><h4>Đề tài</h4>Nghiên cứu khoa học sinh viên<br>Trường Đại học Sư phạm TP. Hồ Chí Minh<br>GVHD: ThS. Lương Trần Ngọc Khiết<br>Năm học 2026–2027</div>
  </div>
  <div class="bot"><span>© 2026 Nhóm nghiên cứu đề tài</span></div>
</div></footer>`;
  }

  let toastTimer = null;
  function toast(msg) {
    let t = document.getElementById("khungToast");
    if (!t) { t = document.createElement("div"); t.id = "khungToast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
  }

  function setThemeIcon() {
    const b = document.getElementById("btnTheme");
    if (b) b.innerHTML = isDark() ? SUN : MOON;
  }
  function changed() { setThemeIcon(); global.dispatchEvent(new CustomEvent("khung:theme", { detail: { dark: isDark() } })); }

  /* Vạch xanh dưới mục đang xem */
  function navBar(o) {
    const nav = document.querySelector(".site-top nav"), bar = nav && nav.querySelector(".bar");
    if (!bar) return;
    const links = [...nav.querySelectorAll("a")];
    let cur = o.active;

    function place() {
      const a = links.find((x) => x.dataset.nav === cur);
      if (!a || !a.offsetWidth) { bar.style.width = "0"; return; }
      bar.style.width = a.offsetWidth - 22 + "px";                       // 22 = lề trái + phải của chữ
      bar.style.transform = `translateX(${a.offsetLeft + 11}px)`;
    }
    function set(id) {
      if (id === cur) return;
      cur = id;
      links.forEach((a) => {
        const on = a.dataset.nav === id;
        a.classList.toggle("on", on);
        if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
      });
      bar.classList.add("go");                                           // chỉ trượt khi đổi mục, không trượt lúc mới mở trang
      place();
    }
    new ResizeObserver(() => { bar.classList.remove("go"); place(); }).observe(nav);
    place();

    /* Trang chủ: các mục nằm ngay trong trang nên theo dõi vị trí cuộn */
    const secs = NAV.filter((n) => n.hash && document.querySelector(n.hash)).map((n) => ({ id: n.id, el: document.querySelector(n.hash) }));
    if (o.active !== "trang-chu" || !secs.length) return;
    let pin = null;                                                      // mục vừa bấm: giữ nguyên tới khi người dùng cuộn đi chỗ khác

    function spy() {
      if (pin) {
        if (pin.y == null || Math.abs(scrollY - pin.y) < 2) return;
        pin = null;
      }
      const atEnd = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      const seen = atEnd ? secs : secs.filter((s) => s.el.getBoundingClientRect().top <= innerHeight * .35);
      set(seen.length ? seen[seen.length - 1].id : "trang-chu");
    }
    function pick(id) {
      const p = pin = { y: null };
      set(id);
      setTimeout(() => { p.y = scrollY; }, 120);                         // chờ trình duyệt nhảy tới mục rồi mới ghi vị trí
    }
    document.addEventListener("click", (e) => {
      const a = e.target.closest && e.target.closest("a[href]");
      if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      if (a.origin !== location.origin || a.pathname !== location.pathname) return;
      const s = secs.find((x) => "#" + x.el.id === a.hash);
      if (s) pick(s.id);
      else if (!a.hash) {                                                // Trang chủ: cuộn lên đầu, không tải lại trang
        e.preventDefault();
        if (location.hash) history.pushState(null, "", a.pathname);
        scrollTo(0, 0);
        pick("trang-chu");
      }
    });
    global.addEventListener("scroll", spy, { passive: true });
    global.addEventListener("resize", spy);
    global.addEventListener("load", () => {
      const s = secs.find((x) => "#" + x.el.id === location.hash);
      if (s) pick(s.id); else spy();
    });
  }

  function mount(opts) {
    const o = Object.assign({ root: "./", active: "", actions: [], footer: true }, opts);
    if (!document.querySelector(".site-top")) document.body.insertAdjacentHTML("afterbegin", header(o));
    if (o.footer && !document.querySelector(".site-foot")) document.body.insertAdjacentHTML("beforeend", footer(o));
    navBar(o);
    setThemeIcon();
    document.getElementById("btnTheme").onclick = () => {
      const t = isDark() ? "light" : "dark";
      document.documentElement.dataset.theme = t;
      store.set("theme", t);
      changed();
    };
    document.getElementById("btnLogin").onclick = () => toast("Đăng nhập dành cho tài khoản do giáo viên cấp. Bạn vẫn học đầy đủ mà không cần đăng nhập.");
    if (media && media.addEventListener) media.addEventListener("change", () => { if (!document.documentElement.dataset.theme) changed(); });
  }

  global.Khung = { mount, toast, isDark };
})(window);
