/* engine/hinh.js: đồ nghề vẽ hình mô phỏng, dùng chung cho các bài.
 *
 * Mỗi bài có một kiểu hình riêng, nằm trong modules/<mã-bài>/ve.js. File này lo phần giống nhau: chuyển động giữa
 * hai bước, màu theo trạng thái, và các nét hay dùng (khối, chữ, bảng so sánh, chú robot, cần cẩu).
 * Riêng bài Sắp xếp và dải đầu trang chủ dùng engine/robot.js.
 *
 * Nạp sau engine/robot.js (lấy bảng màu từ RenderRobot.kit), trước ve.js của bài. Trong ve.js:
 *   const HINH = Hinh.create((step, S) => {
 *     S.add("o0", (v, o) => v.box(o), { x: 100, y: 50, w: 40, h: 30, label: 5, st: "idle" });
 *   });
 * rồi trang bài truyền render: HINH cho Lesson.mount.
 *
 * Khung vẽ rộng 420, cao 262 (đơn vị riêng, tự co giãn theo màn hình). x là tâm, y là mép trên của vật.
 *
 * S.add(mã, hàm vẽ, thuộc tính): đặt một vật vào hình. Vật cùng mã ở hai bước liền nhau được xem là một vật:
 * mọi thuộc tính là số (x, y, w, h, alpha, góc quay, ...) chạy dần từ giá trị cũ sang giá trị mới.
 *   st             màu trạng thái: idle | cmp | swap | done | way | water (biến --st-... trong css/giao-dien.css)
 *   z              thứ tự vẽ, số lớn nằm trên (mặc định 0)
 *   t0, t1         chuyển động bắt đầu và kết thúc lúc nào trong bước, từ 0 đến 1 (mặc định .1 và .85)
 *   textAt         từ lúc nào thì chữ và màu đổi sang bước mới (mặc định 0: đổi ngay)
 *   path(a, b, m)  đường đi riêng từ a tới b, trả về { x, y }; không có thì đi thẳng
 *   enter, exit    thuộc tính lúc mới xuất hiện, lúc biến mất; không có thì hiện dần, mờ dần
 *   claw           mã cần cẩu mang vật này đi (xem S.claw); hi: nhấc lên tới độ cao này rồi mới đi ngang
 * Hàm vẽ nhận lại thuộc tính ở thời điểm đang vẽ, thêm t (0..1 của cả bước), m (0..1 của riêng vật), go (đang di chuyển).
 * Thuộc tính là mảng, hàm hoặc true/false thì không chạy dần.
 * S.fx(hàm vẽ, { from, to, t0, t1, ... }): vật chỉ thấy trong lúc chuyển động, đi từ from tới to.
 * S.claw(mã, { x, y, w }): cần cẩu, đứng chờ ở (x, y), kẹp được vật rộng w.
 * S.chips(danh sách { label, st }, { x, y, per, w, dx, dy }): các lệnh hoặc kí tự sẽ xử lí, mỗi hàng per ô.
 */
(function (global) {
  "use strict";

  const { palette, rrect, seg, lerp, LW, LH } = global.RenderRobot.kit;
  const LIME = "#87DF2C", FACE = "#17302D";
  const KEEP = { z: 1, t0: 1, t1: 1, textAt: 1, hi: 1 };       // các số không chạy dần
  const or = (x, d) => (x === undefined ? d : x);

  /* Phần đầu của đường gấp khúc pts, dài bằng m (0..1) của cả đường */
  function cut(pts, m) {
    const len = pts.slice(1).map((q, i) => Math.hypot(q.x - pts[i].x, q.y - pts[i].y)), out = [pts[0]];
    let left = len.reduce((a, b) => a + b, 0) * m;
    for (let i = 0; i < len.length; i++) {
      const k = len[i] ? Math.min(1, left / len[i]) : 1;
      out.push({ x: lerp(pts[i].x, pts[i + 1].x, k), y: lerp(pts[i].y, pts[i + 1].y, k) });
      left -= len[i];
      if (left <= 0) break;
    }
    return out;
  }
  const along = (pts, m) => { const p = cut(pts, m); return p[p.length - 1]; };      // điểm ở phần m của đường

  /* ---------- Bút vẽ ---------- */
  function pen(c, P) {
    const v = { c, P, LIME, FACE };

    v.text = (s, x, y, o) => {
      o = o || {};
      const font = (z) => `${o.weight || 600} ${z}px ${o.mono ? P.mono : P.font}`, size = o.size || 12;
      s = String(s); c.font = font(size);
      const w = c.measureText(s).width;
      if (o.max && w > o.max) c.font = font(size * o.max / w);                  // dài quá thì thu nhỏ cho vừa
      c.fillStyle = o.color || P.quiet; c.textAlign = o.align || "center"; c.textBaseline = "middle";
      c.fillText(s, x, y);
    };
    /* Hình chữ nhật bo góc; ở đây x là mép trái */
    v.rect = (x, y, w, h, r, fill, line, lw) => {
      if (w <= 0 || h <= 0) return;
      rrect(c, x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
      if (fill) { c.fillStyle = fill; c.fill(); }
      if (line) { c.strokeStyle = line; c.lineWidth = lw || 1.8; c.stroke(); }
    };
    v.line = (pts, color, lw, dash) => {
      if (pts.length < 2) return;
      c.save(); if (dash) c.setLineDash(dash);
      c.strokeStyle = color; c.lineWidth = lw || 2; c.beginPath();
      pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.stroke(); c.restore();
    };
    v.dot = (x, y, r, fill, line, lw) => {
      c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7);
      if (fill) { c.fillStyle = fill; c.fill(); }
      if (line) { c.strokeStyle = line; c.lineWidth = lw || 1.8; c.stroke(); }
    };
    v.floor = (a, b, y) => v.rect(a, y, b - a, 7, 3.5, P.floor);

    /* Khối có chữ: { x, y, w, h, label, sub, st, size, dash, flat } */
    v.box = (o) => {
      const [fill, line] = P[o.st] || P.idle, x = o.x - o.w / 2, r = Math.min(8, o.h / 3), size = o.size || 12.5;
      if (o.st === "cmp" && !o.flat) { c.save(); c.globalAlpha *= .3; v.rect(x - 3, o.y - 3, o.w + 6, o.h + 6, r + 3, null, line, 4); c.restore(); }
      c.save(); if (o.dash) c.setLineDash([4, 3]);
      v.rect(x, o.y, o.w, o.h, o.flat ? 3 : r, fill, line, o.flat ? 1.3 : 1.8); c.restore();
      const t = { mono: 1, weight: 700, size, max: o.w - 5, color: P.ink };
      if (o.sub !== undefined) { v.text(o.label, o.x, o.y + o.h * .3, Object.assign({}, t, { weight: 600 })); v.text(o.sub || "…", o.x, o.y + o.h * .74, t); }
      else if (o.label !== undefined) v.text(o.label, o.x, o.y + o.h / 2 + .5, t);
    };
    /* Tên con trỏ có mũi nhọn chỉ lên, hoặc chỉ xuống nếu down; tx: đẩy chữ lệch sang bên: { x, y, label, st, down, tx } */
    v.tag = (o) => {
      const col = P[o.st || "cmp"][1], d = o.down ? -1 : 1;
      v.line([{ x: o.x - 4, y: o.y - 9 * d }, { x: o.x, y: o.y - 13 * d }, { x: o.x + 4, y: o.y - 9 * d }], col, 1.8);
      v.text(o.label, o.x + (o.tx || 0), o.y, { mono: 1, size: 13, weight: 700, color: col });
    };
    /* Bảng so sánh: chữ vàng trên nền tối */
    v.badge = (o) => {
      c.font = `600 ${o.size || 13}px ${P.mono}`;
      const w = Math.max(50, c.measureText(o.label).width + 20);
      v.rect(o.x - w / 2, o.y, w, 21, 10.5, P.badge);
      v.text(o.label, o.x, o.y + 11, { mono: 1, size: o.size || 13, color: "#FFD27A" });
    };
    /* Chú robot nhỏ: (x, y) là chỗ đặt chân, s là bề rộng; fly: có cánh quạt; dir -1/1: nhìn sang trái/phải */
    v.robot = (o) => {
      const s = o.s, x = o.x, y = o.y, look = (o.dir || 0) * s * .07;
      if (!o.fly) [-1, 1].forEach((d) => v.rect(x + d * s * .24 - s * .13, y - s * .16, s * .26, s * .16, s * .06, P.claw2));
      c.strokeStyle = P.claw; c.lineWidth = Math.max(1.4, s * .08); c.beginPath(); c.moveTo(x, y - s * .85); c.lineTo(x, y - s * 1.06); c.stroke();
      if (o.fly) { const b = s * (.35 + .35 * Math.abs(Math.cos((o.t || 0) * 30))); v.rect(x - b, y - s * 1.14, 2 * b, s * .1, s * .05, P.claw2); }
      else v.dot(x, y - s * 1.1, s * .1, LIME);
      v.rect(x - s / 2, y - s * .88, s, s * .76, s * .24, P.claw);
      v.rect(x - s * .37, y - s * .74, s * .74, s * .46, s * .14, FACE);
      [-1, 1].forEach((d) => v.dot(x + d * s * .17 + look, y - s * .51, s * .1, LIME));
    };
    /* Càng cẩu: (x, y) là tâm và mép trên của vật được kẹp; open từ 0 (kẹp) tới 1 (mở) */
    v.claw = (o) => {
      const s = o.w / 2 + 2, sp = s + 6 * o.open;
      v.line([{ x: o.x, y: 26 }, { x: o.x, y: Math.max(26, o.y - 12) }], P.cable, 1.6);
      v.rect(o.x - s - 3, o.y - 10, 2 * s + 6, 6, 3, P.claw);
      [-1, 1].forEach((d) => v.line([{ x: o.x + d * s, y: o.y - 6 }, { x: o.x + d * sp, y: o.y + 2 }, { x: o.x + d * (sp - 1 - 3 * (1 - o.open)), y: o.y + 9 }], P.claw, 2.6));
      v.rect(o.x - 17, 10, 34, 16, 5, P.claw);
      [[-9, "#8A90A3"], [9, "#8A90A3"], [0, o.busy ? LIME : "#5D6378"]].forEach(([dx, k]) => v.dot(o.x + dx, 18, 2.5, k));
    };
    v.rail = (a, b, y) => v.line([{ x: a, y: or(y, 18) }, { x: b, y: or(y, 18) }], P.rail, 4);
    return v;
  }

  /* ---------- Tính vị trí mọi vật ở thời điểm t (0..1) khi chuyển từ bước trước sang bước này ---------- */
  function mix(a, b, m, t) {
    const o = Object.assign({}, b), old = t < or(b.textAt, 0);
    for (const k in b) {
      if (typeof b[k] === "number") { if (typeof a[k] === "number" && !KEEP[k]) o[k] = lerp(a[k], b[k], m); }
      else if (old && typeof b[k] === "string" && typeof a[k] === "string") o[k] = a[k];
    }
    if (b.path && (a.x !== b.x || a.y !== b.y)) Object.assign(o, b.path(a, b, m));
    return o;
  }

  function lift(p, q, hi, t) {                 // đường đi của vật được cẩu: nhấc lên, đi ngang, hạ xuống
    if (hi === undefined || p.x === q.x) { const m = seg(t, .15, .88); return { x: lerp(p.x, q.x, m), y: lerp(p.y, q.y, m) }; }
    const up = seg(t, .15, .38), dn = seg(t, .65, .88);
    return { x: lerp(p.x, q.x, seg(t, .38, .65)), y: up < 1 ? lerp(p.y, hi, up) : lerp(hi, q.y, dn) };
  }

  function create(layout) {
    function lay(step) {
      const S = { items: new Map(), claws: new Map(), fxs: [] };
      S.add = (key, draw, o) => { ["label", "sub"].forEach((k) => { if (typeof o[k] === "number") o[k] = String(o[k]); }); S.items.set(key, Object.assign({ alpha: 1, z: 0 }, o, { draw })); };
      S.fx = (draw, o) => S.fxs.push(Object.assign({ alpha: 1, z: 80 }, o, { draw }));
      S.claw = (key, o) => S.claws.set(key, o);
      S.chips = (list, g) => list.forEach((c, i) => S.add("lenh" + i, (v, o) => v.box(o), { x: g.x + (i % g.per) * g.dx, y: g.y + Math.floor(i / g.per) * g.dy,
        w: g.w, h: g.dy - 5, label: c.label, st: c.st, flat: true, alpha: c.st === "done" ? .55 : 1 }));
      layout(step, S);
      return S;
    }

    function scene(step, prev, t) {
      const B = lay(step), A = prev && t < 1 ? lay(prev) : null, out = [], claws = new Map();
      B.claws.forEach((g, k) => { const f = (A && A.claws.get(k)) || g, m = seg(t, 0, .7); claws.set(k, { x: lerp(f.x, g.x, m), y: lerp(f.y, g.y, m), w: lerp(f.w, g.w, m), open: 1 }); });

      /* Cần cẩu k tới chỗ p kẹp vật, mang tới q, nhả ra rồi về chỗ chờ */
      const carry = (o, k, p, q) => {
        const g = B.claws.get(k);
        if (!g) return;
        const f = A.claws.get(k) || g, r = lift(p, q, o.hi, t);
        o.x = r.x; o.y = r.y; o.z = 60;
        if (t < .15) { const m = seg(t, 0, .15); claws.set(k, { x: lerp(f.x, p.x, m), y: lerp(f.y, p.y, m), w: lerp(f.w, o.w, m), open: 1 - m }); }
        else if (t < .88) claws.set(k, { x: r.x, y: r.y, w: o.w, open: 0, busy: true });
        else { const m = seg(t, .88, 1); claws.set(k, { x: lerp(q.x, g.x, m), y: lerp(q.y, g.y, m), w: lerp(o.w, g.w, m), open: m }); }
      };

      B.items.forEach((b, key) => {
        const a = A && A.items.get(key), m = seg(t, or(b.t0, .1), or(b.t1, .85));
        let o;
        if (!A) o = Object.assign({}, b);
        else if (a) { o = mix(a, b, m, t); if (b.claw && (a.x !== b.x || a.y !== b.y)) carry(o, b.claw, a, b); }
        else if (b.enter) { const e = Object.assign({}, b, b.enter); o = mix(e, b, m, 1); if (b.claw) { carry(o, b.claw, e, b); o.alpha = seg(t, 0, .15); } }
        else o = Object.assign({}, b, { alpha: b.alpha * seg(t, or(b.t0, .3), or(b.t1, .8)) });
        o.t = t; o.m = m; o.go = !!A && m > 0 && m < 1 && (a || b.enter || b).x !== b.x; out.push(o);
      });
      if (A) A.items.forEach((a, key) => {
        if (B.items.has(key)) return;
        let o;
        if (a.exit) {
          const e = Object.assign({}, a, { alpha: 0 }, a.exit);
          o = mix(a, Object.assign({}, e, { textAt: 0 }), seg(t, or(e.t0, 0), or(e.t1, .7)), t);
          if (a.claw) { carry(o, a.claw, a, e); o.alpha = 1 - seg(t, .7, .86); }
        } else o = Object.assign({}, a, { alpha: a.alpha * (1 - seg(t, .05, .5)) });
        o.t = t; o.m = 1; out.push(o);
      });
      if (A) B.fxs.forEach((f) => {
        if (t < f.t0 || t > f.t1) return;
        const m = seg(t, f.t0, f.t1), o = mix(Object.assign({}, f, f.from), Object.assign({}, f, f.to), m, 1);
        o.t = t; o.m = m; out.push(o);
      });
      claws.forEach((k) => out.push(Object.assign({ alpha: 1, z: 50, draw: (v, o) => v.claw(o) }, k)));
      return out.map((o, i) => [o, i]).sort((p, q) => p[0].z - q[0].z || p[1] - q[1]).map((p) => p[0]);
    }

    function paint(canvas, list) {
      const dpr = global.devicePixelRatio || 1, W = canvas.clientWidth || LW, H = W * LH / LW, cw = Math.round(W * dpr), ch = Math.round(H * dpr);
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      const c = canvas.getContext("2d"), P = palette(canvas), cs = getComputedStyle(canvas), get = (n, d) => cs.getPropertyValue(n).trim() || d, k = W / LW * dpr;
      P.way = [get("--st-way", "#DDF6BF"), get("--st-way-b", "#6DB91F")];
      P.water = [get("--st-water", "#8FD9CC"), get("--st-water-b", "#21A691")];
      P.wall = get("--st-wall", "#3D5A57");
      P.panel = get("--panel", "#FFFFFF");
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cw, ch); c.setTransform(k, 0, 0, k, 0, 0);
      c.lineCap = "round"; c.lineJoin = "round";
      const v = pen(c, P);
      list.forEach((o) => { if (o.alpha <= .004) return; c.save(); c.globalAlpha = Math.min(1, o.alpha); o.draw(v, o); c.restore(); });
    }

    const draw = (canvas, step) => paint(canvas, scene(step, null, 1));
    function animate(canvas, step, prev, opt) {
      if (!prev || !opt || !opt.duration) { draw(canvas, step); return { cancel() {} }; }
      const t0 = performance.now(), D = Math.max(120, opt.duration);
      let id = 0, stopped = false;
      const frame = (now) => {
        if (stopped) return;
        const t = Math.max(0, Math.min(1, (now - t0) / D));
        if (t >= 1) { stopped = true; draw(canvas, step); return; }
        paint(canvas, scene(step, prev, t));
        id = requestAnimationFrame(frame);
      };
      id = requestAnimationFrame(frame);
      return { cancel() { if (!stopped) { stopped = true; cancelAnimationFrame(id); draw(canvas, step); } } };
    }
    /* still: vẽ đúng thời điểm t của hiệu ứng, dùng khi kiểm tra hình */
    return { draw, animate, still: (canvas, step, prev, t) => paint(canvas, scene(step, prev, t)) };
  }

  global.Hinh = { create, cut, along, lerp };
})(window);
