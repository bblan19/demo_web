/* modules/chia-de-tri/ve.js: hình của bài Chia để trị (sắp xếp trộn).
 * Mỗi đoạn là một khay, xếp thành cây: khay của cả dãy ở trên cùng, mỗi lần chia đôi thì xuống một tầng.
 * Chia: các số rơi xuống hai khay ở tầng dưới, khay trên để trống. Trộn: so hai số đứng đầu của hai khay dưới,
 * số nhỏ hơn bay lên lấp chỗ trống kế tiếp của khay trên. Robot đi thang máy tới tầng đang làm.
 * Đọc từ mỗi bước: n, depth, segs, cells, at, phase, head, badge. Cách vẽ: engine/hinh.js. */
const HINH = Hinh.create((step, S) => {
  "use strict";
  const { n, depth, at, phase, head } = step;
  const GAP = [[], [24], [32, 22], [48, 22, 16]][depth] || [];                      // khoảng tách giữa hai nửa, theo tầng
  const dx = Math.min(44, (334 - GAP.reduce((a, b) => a + b, 0)) / n), w = dx - 5, h = depth > 2 ? 30 : 34, dy = depth > 2 ? 54 : 64;
  const top = (262 - depth * dy - h - 51) / 2, khe = dy - h - 8;                       // khe: khoảng hở giữa hai tầng khay

  /* Vị trí mọi khay của cây, kể cả khay chưa dùng tới (vẽ mờ) */
  const khay = new Map();
  (function xep(l, r, d, x, side) {
    const mid = (r - l) >> 1, g = (GAP[d] || 0) / 2;
    khay.set(l + "-" + r, { l, r, d, x, side, end: x + (r - l) * dx, cx: x + (r - l) * dx / 2, y: top + d * dy });
    if (mid) { xep(l, l + mid, d + 1, x - g, -1); xep(l + mid, r, d + 1, x + mid * dx + g, 1); }
  })(0, n, 0, 236 - n * dx / 2, -1);

  const now = khay.get(at.l + "-" + at.r), mid = at.l + ((at.r - at.l) >> 1), hai = phase === "chia" || phase === "tron";
  const L = hai ? khay.get(at.l + "-" + mid) : null, R = hai ? khay.get(mid + "-" + at.r) : null;
  const used = new Set(step.segs.map((s) => s.l + "-" + s.r)), tint = (P) => (phase === "tron" ? P.swap[1] : phase === "xong" ? P.done[1] : P.claw2);
  const within = (q) => !phase || (q.l >= at.l && q.r <= at.r);                       // thuộc đoạn đang làm thì vẽ rõ, còn lại làm mờ
  const inside = (q) => step.cells.filter((c) => c.l === q.l && c.r === q.r);          // các số đang nằm trong khay
  /* Khay chưa dùng tới thì vẽ mờ để thấy trước cả cây, khay đã trộn xong thì ẩn đi. Bước cuối hiện lại cả cây */
  const later = (q) => {
    if (phase === "xong" && at.r - at.l === n) return true;
    const own = inside(step.segs.filter((s) => s.l <= q.l && s.r >= q.r).reduce((a, b) => (b.r - b.l < a.r - a.l ? b : a)));
    return own.length > 0 && own.every((c) => c.st === "idle");
  };

  khay.forEach((q, k) => {
    const on = q === now, live = used.has(k), hot = q === L || q === R, ghost = !live && later(q) ? .3 : 0;
    const full = new Set(inside(q).map((c) => c.k));
    S.add("khay" + k, (v) => {
      v.rect(q.x - 2, q.y - 4, q.end - q.x + 4, h + 8, 10, live ? v.P.panel : null, on ? tint(v.P) : v.P.rail, on ? 2.4 : 1.3);
      if (!live) return;
      v.c.setLineDash([3, 3]);
      for (let i = 0; i < q.r - q.l; i++) if (!full.has(i)) v.rect(q.x + i * dx + 2.5, q.y, w, h, 7, null, v.P.rail, 1);     // chỗ trống
      v.c.setLineDash([]);
      if (on && phase === "chia") v.line([{ x: q.x + (mid - at.l) * dx, y: q.y - 4 }, { x: q.x + (mid - at.l) * dx, y: q.y + h + 4 }], tint(v.P), 2, [4, 4]);   // cắt tại mid
    }, { z: -3, alpha: !live ? ghost : within(q) ? 1 : .55 });
    if (q.d) S.add("noi" + k, (v) => {                                                 // mũi tên giữa hai tầng: chia thì chỉ xuống, trộn thì chỉ lên
      const a = q.y - 4 - khe + 3, b = q.y - 7, col = hot ? tint(v.P) : v.P.rail, tip = phase === "tron" ? a : b, s = phase === "tron" ? 5 : -5;
      v.line([{ x: q.cx, y: a }, { x: q.cx, y: b }], col, hot ? 2.6 : 1.3);
      if (hot) v.line([{ x: q.cx - 5, y: tip + s }, { x: q.cx, y: tip }, { x: q.cx + 5, y: tip + s }], col, 2.6);
    }, { z: -4, alpha: hot ? 1 : live ? .3 : ghost });
  });

  /* Các số. Khi trộn thì bay thẳng lên rồi mới trượt vào chỗ, không băng qua số khác */
  const spot = new Map(), bay = (a, b, m) => (b.y < a.y ? { x: Hinh.lerp(a.x, b.x, m * m), y: Hinh.lerp(b.y, a.y, (1 - m) * (1 - m)) } : { x: Hinh.lerp(a.x, b.x, m), y: Hinh.lerp(a.y, b.y, m) });
  step.cells.forEach((c) => {
    const q = khay.get(c.l + "-" + c.r), p = { x: q.x + (c.k + .5) * dx, y: q.y };
    spot.set(c.id, p);
    S.add("so" + c.id, (v, o) => v.box(o), { x: p.x, y: p.y, w, h, label: c.v, st: c.st, size: Math.min(17, w * .5), alpha: within(q) ? 1 : .5, z: c.st === "swap" ? 10 : 1, t0: .05, t1: .65, path: bay });
  });

  /* Tên khay như trong mã giả: A chia thành L và R; L và R trộn vào B */
  const ten = (s, q, x, y) => S.add(`ten${s}${q.l}-${q.r}`, (v) => v.text(s, x, y, { mono: 1, size: 15, weight: 700, color: v.P.ink }), { t0: .1, t1: .4 });
  if (hai || !phase) ten(phase === "tron" ? "B" : "A", now, now.side < 0 ? now.x - 13 : now.end + 13, now.y + h / 2 + .5);
  if (hai) { ten("L", L, L.cx - 14, L.y - 3.5 - khe / 2); ten("R", R, R.cx + 14, R.y - 3.5 - khe / 2); }

  if (head) {
    const y = L.y + h + 4, x = {};
    ["i", "j"].forEach((k) => {
      if (head[k] === undefined) return;
      x[k] = spot.get(head[k]).x;
      S.add("tro-" + k, (v, o) => v.tag(o), { x: x[k], y: y + 17, label: k });
    });
    if (step.badge) {                                                                  // dây nối hai số đang so với bảng so sánh
      const cho = now.x + (inside(now).length + .5) * dx;
      S.add("cho" + cho, (v, o) => { v.c.setLineDash([4, 3]); v.rect(o.x - w / 2, now.y, w, h, 7, v.P.swap[0], v.P.swap[1], 1.8); v.c.setLineDash([]); }, { x: cho, t0: .4, t1: .7 });
      S.add("day" + step.compare.join("-"), (v) => v.line([{ x: x.i, y: y + 26 }, { x: x.i, y: y + 39 }, { x: x.j, y: y + 39 }, { x: x.j, y: y + 26 }], v.P.cmp[1], 2), { z: 28, t0: .35, t1: .55 });
      S.add("bang" + step.compare.join("-"), (v, o) => v.badge(o), { x: (x.i + x.j) / 2, y: y + 28, label: step.badge, size: 14, z: 30, t0: .4, t1: .6 });
    }
  }

  /* Thang máy bên trái: sàn thang ghi việc đang làm */
  S.add("ray", (v) => v.line([{ x: 32, y: top + 12 }, { x: 32, y: top + depth * dy + h + 6 }], v.P.floor, 5), { z: -5 });
  S.add("robot", (v, o) => {
    const [fill, line] = o.st === "chia" ? [v.P.panel, v.P.claw2] : v.P[o.st];
    v.robot({ x: o.x, y: o.y, s: 26, dir: 1 });
    v.rect(o.x - 27, o.y, 54, 19, 6, fill, line, 1.8); v.text(o.label, o.x, o.y + 10, { size: 12, weight: 700, color: v.P.ink });
  }, { x: 32, y: now.y + h - 6, st: { chia: "chia", tron: "swap", xong: "done" }[phase] || "idle", label: { chia: "Chia", tron: "Trộn", xong: "Xong" }[phase] || "Bắt đầu", z: 5, t0: 0, t1: .4 });
});
