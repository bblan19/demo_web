/* modules/hang-doi/ve.js: hình của bài Hàng đợi, theo trường kind của bước:
 *   "hang-doi"  hàng người chờ mua vé: người mới đứng vào cuối, robot bán vé cho người đứng đầu, những người sau bước lên    queue
 *   "vong"      mảng vòng vẽ thành vòng tròn, ô cuối nối liền ô 0; front và rear chạy quanh vòng, không ai phải bước lên      slots, count
 * Dùng chung: out (đã lấy ra), carry (vừa lấy ra), chips (các lệnh). Cách vẽ: engine/hinh.js. */
const HINH = Hinh.create((step, S) => {
  "use strict";

  if (step.kind === "hang-doi") {
    const G = 124, G2 = 192, x = (i) => 110 + i * 51, n = step.queue.length;       // G, G2: mặt đất của hàng chờ và của hàng đã mua vé
    const nguoi = (v, o) => {
      const { P } = v, [fill, line] = P[o.st], k = o.k, w = o.go ? Math.sin(o.m * 25) : 0, y = o.y - Math.abs(w) * 1.6;
      [-1, 1].forEach((d) => v.line([{ x: o.x + d * 5 * k, y: y - 12 * k }, { x: o.x + d * 5 * k + w * d * 4, y: o.y - 1 }], P.claw, 3.8 * k));
      v.rect(o.x - 15 * k, y - 38 * k, 30 * k, 27 * k, 9 * k, fill, line, 2);
      v.text(o.label, o.x, y - 24 * k, { mono: 1, size: 15.5 * k, weight: 700, color: P.ink });
      v.dot(o.x, y - 47 * k, 9.5 * k, P.panel, line, 2);
      [-5.5, .5].forEach((d) => v.dot(o.x + d * k, y - 48 * k, 1.4 * k, P.ink));
      if (o.ve > .5) { v.rect(o.x + 12 * k, y - 32 * k, 11, 8, 2, v.LIME, P.claw, 1.2); }                                // tấm vé cầm trên tay
    };
    S.add("nen", (v) => {
      const { P } = v;
      v.floor(6, 414, G); v.floor(80, 414, G2);
      v.rect(12, 62, 62, G - 62, 5, P.panel, P.claw, 2.2); v.rect(19, 68, 48, 32, 5, P.accent || P.swap[0]);
      v.robot({ x: 43, y: 100, s: 24, dir: 1 });
      v.rect(8, 97, 70, 8, 3, P.claw);
      for (let i = 0; i < 6; i++) v.rect(7 + i * 12, 46, 12, 16, 3, i % 2 ? P.panel : P.swap[1], P.claw, 1.2);            // mái che của quầy vé
      v.text("QUẦY VÉ", 43, 36, { size: 11.5, weight: 700 });
      v.text("Đã ra", 42, G2 - 12, { size: 12.5 });
    }, { z: -5 });
    step.queue.forEach((b, i) => S.add("b" + b.id, nguoi, { x: x(i), y: G, k: 1, ve: 0, label: b.v, st: b.st, enter: { x: 448 }, t0: 0, t1: .85 }));
    step.out.forEach((b, i) => S.add("b" + b.id, nguoi, { x: 104 + i * 46, y: G2, k: .76, ve: 1, label: b.v, st: step.carry === b.id ? "swap" : "done", t0: 0, t1: .8, z: 5 }));
    const tag = (key, label, at, tx) => S.add(key, (v, o) => v.tag(o), { x: at, y: G - 73, label, down: true, tx });
    if (n === 1) tag("dau", "đầu, cuối", x(0), 9); else if (n) { tag("dau", "đầu", x(0), 0); tag("cuoi", "cuối", x(n - 1), 0); }
    if (!n) S.add("rong", (v) => v.text("Chưa có ai xếp hàng", 246, G - 26, { size: 13 }), {});
    S.chips(step.chips, { x: 50, y: 208, per: 5, w: 77, dx: 80, dy: 26 });
    return;
  }

  /* Mảng vòng: bên trái vẽ thành vòng tròn, bên phải là chính mảng Q đó khi trải thẳng */
  const N = step.size, C = { x: 140, y: 104 }, R1 = 78, R0 = 43, turn = 2 * Math.PI / N, on = (a, r) => ({ x: C.x + r * Math.sin(a), y: C.y - r * Math.cos(a) });   // a = 0 ở trên cùng, tăng theo chiều kim đồng hồ
  const box = (v, o) => v.box(o), flat = (i) => 291 + i * 27.5;
  S.add("vong", (v) => {
    const { P } = v;
    v.dot(C.x, C.y, R1, P.idle[0], P.idle[1], 2); v.dot(C.x, C.y, R0, P.panel, P.idle[1], 2);
    for (let i = 0; i < N; i++) {
      const q = on(i * turn, R0 - 10);
      v.line([on((i + .5) * turn, R0), on((i + .5) * turn, R1)], P.idle[1], 2);
      v.text(i, q.x, q.y, { mono: 1, size: 12.5 }); v.text(i, flat(i), 142, { mono: 1, size: 12 });
    }
    v.text("Đã ra, theo thứ tự", 346, 20, { size: 12.5 }); v.text("Mảng Q", 346, 90, { size: 12.5 });
  }, { z: -5 });
  S.add("dem", (v, o) => { v.text("count", C.x, C.y - 8, { mono: 1, size: 11 }); v.text(o.label, C.x, C.y + 8, { mono: 1, size: 19, weight: 700, color: v.P.ink }); }, { label: step.count, textAt: .6 });
  S.add("robot", (v, o) => v.robot(o), { x: 346, y: 194, s: 30 });
  S.chips(step.chips, { x: 50, y: 208, per: 5, w: 77, dx: 80, dy: 26 });
  const now = Math.max(0, step.chips.findIndex((c) => c.st === "cmp")), from = { x: 50 + now % 5 * 80, y: 208 + Math.floor(now / 5) * 26, w: 77, h: 21 };      // phần tử mới đi từ ô lệnh vào vòng
  step.slots.forEach((b, i) => {
    S.add("Q" + i, box, { x: flat(i), y: 101, w: 26.5, h: 27, label: b ? b.v : "", st: b ? b.st : "idle", size: 14, flat: true, textAt: .7 });
    if (b) { const q = on(i * turn, (R0 + R1) / 2); S.add("b" + b.id, box, { x: q.x, y: q.y - 13, w: 33, h: 26, label: b.v, st: b.st, size: 15, enter: from, z: 10 }); }
  });
  step.out.forEach((b, i) => S.add("b" + b.id, box, { x: flat(i), y: 32, w: 25.5, h: 25, label: b.v, st: step.carry === b.id ? "swap" : "done", size: 14, z: 10 }));
  /* front, rear: a là góc đã quay từ đầu, tính theo số lần lấy ra và thêm vào nên luôn quay một chiều */
  const hand = (key, st, k, lean) => S.add(key, (v, o) => {
    const p = on(o.a, R1 + 2), q = on(o.a - .08, R1 + 11), r = on(o.a + .08, R1 + 11), s = Math.sin(o.a), k0 = Math.cos(o.a), col = v.P[st][1];
    const d = R1 + 13 + key.length * 3.6 * Math.abs(s) + 5 * Math.abs(k0);                     // đẩy chữ ra vừa đủ để không chạm mũi tên
    v.c.beginPath(); v.c.moveTo(p.x, p.y); v.c.lineTo(q.x, q.y); v.c.lineTo(r.x, r.y); v.c.closePath(); v.c.fillStyle = col; v.c.fill();
    v.text(key, C.x + s * d, Math.max(9.5, Math.min(199, C.y - k0 * d)), { mono: 1, size: 12, weight: 700, color: col });
  }, { a: k * turn + lean, z: 20 });
  hand("front", "swap", step.out.length, -.27); hand("rear", "cmp", step.out.length + step.count, .27);
});
