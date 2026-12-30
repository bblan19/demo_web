/* modules/tim-kiem/ve.js: hình của bài Tìm kiếm.
 * Mỗi phần tử nằm trong một hộp đóng nắp. Robot cầm số K, xét tới hộp nào mới mở hộp đó, nên thấy được vì sao phải so sánh
 * từng ô và vì sao tìm nhị phân không cần mở những hộp đã loại.
 * Đọc từ mỗi bước: array, compare, done, dim, ptr (i | left, mid, right), vars.K, open (các hộp đã mở). Cách vẽ: engine/hinh.js. */
const HINH = Hinh.create((step, S) => {
  "use strict";
  const A = step.array, n = A.length, K = step.vars.K, p = step.ptr, open = step.open || [], range = p.left !== undefined;
  const dx = Math.min(52, 400 / n), x = (k) => 210 + (k - (n - 1) / 2) * dx, w = dx - 6;
  const TOP = 144, H = 34, clamp = (v, r) => Math.max(r, Math.min(420 - r, v));
  const rel = (a) => (a === K ? "=" : !range ? "≠" : a < K ? "<" : ">");

  A.forEach((a, k) => {
    const st = step.done.includes(k) ? "swap" : step.compare.includes(k) ? "cmp" : "idle", seen = open.includes(k);
    S.add("hop" + k, (v, o) => {
      const { c, P } = v, [fill, line] = P[o.st], l = o.x - w / 2;
      c.save(); c.translate(l - 2 + 4 * o.open, TOP); c.rotate(-1.5 * o.open);              // nắp hộp, bản lề ở góc trái
      v.rect(0, -7, (w + 4) * (1 - .5 * o.open), 7, 2.5, fill, line, 1.8); c.restore();
      if (o.open > .02) v.box({ x: o.x, y: TOP + 4 - 30 * o.open, w: w - 6, h: 30, label: "", st: o.st, flat: true });
      if (o.open > .4) v.text(o.label, o.x, TOP + 17 - 30 * o.open, { mono: 1, size: Math.min(17, w * .46), weight: 700, color: P.ink });
      v.rect(l, TOP, w, H, 4, fill, line, 1.8);
      if (o.open < .5) v.text("?", o.x, TOP + H / 2 + 1, { size: 16, weight: 700 });
      else v.text(o.rel + " K", o.x, TOP + H / 2 + 1, { mono: 1, size: 12.5, weight: 700, color: o.st === "idle" ? P.quiet : line, max: w - 5 });
    }, { x: x(k), label: a, rel: rel(a), st, open: seen ? 1 : 0, alpha: !step.dim.includes(k) || st !== "idle" ? 1 : seen ? .55 : .34, t0: .3, t1: .7 });
    S.add("so" + k, (v, o) => v.text(o.label, o.x, TOP + H + 13, { mono: 1, size: 12 }), { x: x(k), label: k });
  });

  /* Con trỏ bên dưới. Tìm nhị phân có thêm thanh chỉ đoạn left..right đang tìm */
  const Y = TOP + H + 41, side = (key, at) => S.add(key, (v, o) => v.text(o.label, o.x, Y, { mono: 1, size: 13, weight: 700, color: v.P.cmp[1] }), { x: at, label: key });
  if (range) {
    const { left: l, right: r } = p, some = l <= r, gap = Math.max(0, 48 - Math.abs(r - l) * dx) / 2, s = some ? 1 : -1;
    let a = clamp(x(l) - s * gap, 18), b = clamp(x(r) + s * gap, 22);
    if (s * (b - a) < 44) { if (Math.min(a, b) < 60) { if (some) b = a + 44; else a = b + 44; } else if (some) a = b - 44; else b = a - 44; }   // sát mép thì vẫn không đè chữ
    S.add("doan", (v, o) => v.rect(o.a, Y - 18, o.b - o.a, 6, 3, v.P.cmp[1]), some ? { a: x(l) - w / 2, b: x(r) + w / 2 } : { a: x(l) - dx / 2, b: x(l) - dx / 2, alpha: 0 });
    side("left", a); side("right", b);
    if (p.mid !== undefined) S.add("mid", (v, o) => v.tag(o), { x: x(p.mid), y: Y + 23, label: "mid" });
  } else if (p.i !== undefined) S.add("i", (v, o) => v.tag(o), { x: x(p.i), y: TOP + H + 34, label: "i" });

  /* Robot cầm tấm thẻ K, bay tới hộp đang xét */
  const all = step.dim.length === n, at = p.i !== undefined ? x(p.i) : p.mid !== undefined ? x(p.mid) : range ? 210 : x(all ? n - 1 : 0);
  S.add("robot", (v, o) => {
    const y = o.y + Math.sin(o.t * 6.28) * 1.5;
    [-1, 1].forEach((d) => v.line([{ x: o.x + d * 11, y: y - 8 }, { x: o.x + d * 17, y: y + 9 }], v.P.claw, 2.6));
    v.robot({ x: o.x, y, s: 26, fly: true, t: o.t });
    v.box({ x: o.x, y: y + 5, w: 60, h: 23, label: o.label, st: "swap", size: 14 });
  }, { x: clamp(at, 38), y: 47, label: `K = ${K}`, z: 20, t0: 0, t1: .35 });
  if (step.compare.length === 1) {
    const k = step.compare[0];
    S.add("bang" + k, (v, o) => v.badge(o), { x: clamp(x(k), 44), y: 86, label: `${A[k]} ${rel(A[k])} ${K}`, z: 30, t0: .7, t1: .9 });
  }
});
