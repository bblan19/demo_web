/* modules/de-quy/ve.js: hình của bài Đệ quy, mỗi thuật toán một kiểu. Trường kind của bước cho biết vẽ kiểu nào:
 *   "khung"   giai thừa: lời gọi nằm trong lời gọi, vẽ thành khung lồng trong khung    n, frames, result, up
 *   "cay-goi" Fibonacci: cây lời gọi mọc dần, kết quả đi ngược lên nút cha             nodes, depth, leaves, up
 *   "ha-noi"  Tháp Hà Nội: cần cẩu chuyển đĩa, bên trái là ngăn xếp lời gọi             rods, at, carry, stack, cap
 * Cách vẽ: engine/hinh.js. */
const HINH = Hinh.create((step, S) => {
  "use strict";
  const { lerp } = Hinh, robot = (v, o) => v.robot(o);

  if (step.kind === "khung") {
    const n = step.n, dy = Math.min(42, 228 / (n + 1)), f = step.frames;
    const at = (d) => ({ l: 12 + d * 11, r: 408 - d * 11, t: 10 + d * dy, b: 252 - d * Math.min(7, 20 / n) });
    const gate = (d) => { const q = at(Math.max(0, d)); return { x: q.l + 150, y: q.t + 6, w: 60, h: dy - 14 }; };
    f.forEach((g, d) => {
      const q = at(d), door = Object.assign({ alpha: 0 }, gate(d - 1));       // khung con mở ra, rồi đóng lại, ở chỗ GT(k−1) của khung cha
      S.add("k" + g.id, (v, o) => {
        const [fill, line] = v.P[o.st], x = o.x - o.w / 2, bar = Math.min(dy - 4, o.h);
        v.rect(x, o.y, o.w, o.h, 10, v.P.panel);
        v.rect(x, o.y, o.w, bar, 10, fill); if (o.h > bar + 10) v.rect(x, o.y + bar - 10, o.w, 10, 0, fill);      // thanh tiêu đề tô theo trạng thái
        v.rect(x, o.y, o.w, o.h, 10, null, line, 2.2);
        if (o.w > (q.r - q.l) * .8) v.text(o.label, x + 14, o.y + bar / 2 + 1, { mono: 1, size: Math.min(17, dy * .46), weight: 700, align: "left", color: v.P.ink });
      }, { x: (q.l + q.r) / 2, y: q.t, w: q.r - q.l, h: q.b - q.t, z: d, label: g.label, st: g.st, textAt: step.up !== undefined ? .55 : 0, t0: 0, t1: .6, enter: door, exit: Object.assign({ t0: 0, t1: .5 }, door) });
    });
    if (step.up !== undefined && f.length) {                    // kết quả của khung con bay về chỗ GT(k−1)
      const c = at(f.length), g = gate(f.length - 1);
      S.fx((v, o) => { v.dot(o.x, o.y, 13, v.P.swap[0], v.P.swap[1], 2); v.text(o.label, o.x, o.y + .5, { mono: 1, size: 14, weight: 700, color: v.P.ink, max: 22 }); },
        { label: String(step.up), from: { x: c.l + 130, y: c.t + dy / 2 }, to: { x: g.x, y: g.y + g.h / 2 }, t0: .1, t1: .56 });
    }
    if (step.result) S.add("kq", (v, o) => v.box(o), { x: 210, y: 104, w: 210, h: 58, label: step.result, st: f.length || step.line === 0 ? "idle" : "swap", size: 26 });
    const q = at(Math.max(0, f.length - 1));
    S.add("robot", robot, { x: f.length ? q.r - 24 : 350, y: f.length ? Math.min(q.t + dy, q.b) - 6 : 162, s: Math.min(24, dy * .6), z: 20, t0: 0, t1: .6 });
    return;
  }

  if (step.kind === "cay-goi") {
    const h = 34, top = 26, dy = Math.min(58, (252 - top - h) / Math.max(1, step.depth)), w = Math.min(60, 408 / step.leaves - 4), at = new Map();
    const branch = (a, b) => (m) => ({ x: lerp(a.x, b.x, m * m * (3 - 2 * m)), y: lerp(a.y + h, b.y, m) });   // cành cong từ nút cha xuống nút con
    step.nodes.forEach((g) => {
      const q = { x: 6 + g.x * 408, y: top + g.d * dy }, p = at.get(g.p);
      at.set(g.id, q);
      if (p) {
        const f = branch(p, q);
        S.add("c" + g.id, (v, o) => v.line(Array.from({ length: 13 }, (_, i) => f(i / 12 * o.len)), o.on ? v.P.cmp[1] : v.P.rail, o.on ? 3 : 2.4), { len: 1, on: g.st === "cmp" || g.st === "swap", z: -1, enter: { len: 0 }, t0: 0, t1: .45 });
      }
      S.add("n" + g.id, (v, o) => { if (o.w > 14) v.box(o); }, { x: q.x, y: q.y, w, h, label: g.label, sub: g.sub, st: g.st, size: Math.min(13.5, w / 3.1),
        textAt: step.up && step.up.to === g.id ? .55 : 0, t0: .4, t1: .75, enter: { w: 6, h: 4, alpha: 0 } });
    });
    const now = step.nodes.find((g) => g.st === "cmp" || g.st === "swap") || step.nodes[0];
    if (now) { const q = at.get(now.id); S.add("robot", robot, { x: q.x, y: q.y - 1, s: 17, z: 20, t0: 0, t1: .6 }); }
    else {
      S.add("goc", (v, o) => v.box(o), { x: 210, y: 104, w: 210, h: 58, label: step.result, size: 26 });
      S.add("robot", robot, { x: 350, y: 162, s: 24 });
    }
    if (step.up) {                                              // kết quả của lời gọi con đi ngược cành lên nút cha
      const f = branch(at.get(step.up.to), at.get(step.up.from));
      S.fx((v, o) => { const p = f(1 - o.m); v.dot(p.x, p.y, 11, v.P.swap[0], v.P.swap[1], 2); v.text(o.label, p.x, p.y + .5, { mono: 1, size: 13, weight: 700, color: v.P.ink }); }, { label: String(step.up.v), t0: .05, t1: .6 });
    }
    return;
  }

  /* Tháp Hà Nội */
  const FLOOR = 218, xs = [190, 276, 362], h = Math.min(26, 160 / step.cap), note = (s, x) => S.add("chu" + x, (v) => v.text(s, x, FLOOR + 20, { size: 12.5 }), {});
  S.add("nen", (v) => {
    v.rail(12, 408); v.floor(14, 126, FLOOR);
    xs.forEach((x) => v.line([{ x, y: 122 }, { x, y: FLOOR }], v.P.rail, 5));
    v.floor(144, 408, FLOOR);
  }, { z: -5 });
  note("Ngăn xếp lời gọi", 70); xs.forEach((x, i) => note("Cọc " + "ABC"[i], x));
  step.stack.forEach((g, i) => S.add("f" + g.id, (v, o) => v.box(o), { x: 70, y: FLOOR - (i + 1) * h, w: 98, h: h - 2, label: g.label, st: g.st, claw: "goi", enter: { x: 70, y: 44 }, exit: { x: 70, y: 40 } }));
  step.rods.forEach((r, i) => r.forEach((s, k) => S.add("d" + s, (v, o) => v.box(o), { x: xs[i], y: FLOOR - (k + 1) * 21, w: 26 + s * 13, h: 19, label: s, st: step.carry === s ? "swap" : "idle", claw: "dia", hi: 84 })));
  S.claw("goi", { x: 70, y: Math.max(44, FLOOR - step.stack.length * h - 16), w: 98 });
  S.claw("dia", { x: xs[step.at], y: 78, w: 40 });
});
