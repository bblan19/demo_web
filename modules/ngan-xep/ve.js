/* modules/ngan-xep/ve.js: hình của bài Ngăn xếp.
 * Ngăn xếp là một ống đựng chỉ hở miệng trên, cần cẩu thả thùng vào và chỉ với tới thùng trên cùng.
 * Đọc từ mỗi bước: stack, out (các thùng đã lấy ra), carry (thùng vừa lấy ra), chips (lệnh hoặc kí tự), perRow, badge. Cách vẽ: engine/hinh.js. */
const HINH = Hinh.create((step, S) => {
  "use strict";
  const FLOOR = 218, X = 100, HALF = 45, H = 27, TOP = FLOOR - 6 * H - 6, n = step.stack.length, y = (i) => FLOOR - 3 - (i + 1) * H;
  const box = (v, o) => v.box(o);

  /* Ống đựng: thành sau vẽ dưới các thùng, thành trước vẽ đè lên */
  S.add("ong-sau", (v) => {
    const { c, P } = v;
    v.rail(12, 408); v.floor(X - 62, X + 62, FLOOR);
    v.rect(X - HALF, TOP, 2 * HALF, FLOOR - TOP, 10, "rgba(33,166,145,.09)");
    c.beginPath(); c.ellipse(X, TOP, HALF, 6, 0, Math.PI, 2 * Math.PI); c.strokeStyle = P.rail; c.lineWidth = 2; c.stroke();
  }, { z: -5 });
  S.add("ong-truoc", (v) => {
    const { c, P } = v;
    c.beginPath(); c.moveTo(X - HALF, TOP); c.lineTo(X - HALF, FLOOR - 9); c.arcTo(X - HALF, FLOOR, X - HALF + 9, FLOOR, 9);
    c.lineTo(X + HALF - 9, FLOOR); c.arcTo(X + HALF, FLOOR, X + HALF, FLOOR - 9, 9); c.lineTo(X + HALF, TOP); c.strokeStyle = P.claw2; c.lineWidth = 3.4; c.stroke();
    c.beginPath(); c.ellipse(X, TOP, HALF, 6, 0, 0, Math.PI); c.lineWidth = 2; c.stroke();
    v.line([{ x: X + HALF - 7, y: TOP + 16 }, { x: X + HALF - 7, y: TOP + 74 }], "rgba(255,255,255,.55)", 4);      // vệt sáng trên thành ống
  }, { z: 70 });

  step.stack.forEach((b, i) => {
    S.add("b" + b.id, box, { x: X, y: y(i), w: 62, h: H - 2, label: b.v, st: b.st, size: 15, claw: "gap", enter: { x: X, y: 38 }, exit: { x: X, y: 36 } });
    S.add("so" + i, (v) => v.text(i, X - HALF - 14, y(i) + 13, { mono: 1, size: 12.5 }), {});
  });
  if (n) S.add("top", (v, o) => v.text("← top", o.x, o.y, { mono: 1, size: 13, weight: 700, color: v.P.cmp[1] }), { x: X + HALF + 28, y: y(n - 1) + 13 });
  S.add("ten", (v) => v.text("Ngăn xếp S", X, FLOOR + 21, { size: 12.5 }), {});
  S.claw("gap", { x: X, y: Math.max(38, y(n - 1) - 12), w: 62 });

  /* Các lệnh push, pop hoặc chuỗi dấu ngoặc */
  const wide = step.perRow === 3;
  S.chips(step.chips, wide ? { x: 230, y: 46, per: 3, w: 68, dx: 72, dy: 27 } : { x: 212, y: 52, per: 6, w: 31, dx: 36, dy: 30 });
  if (step.badge) S.add("bang " + step.badge, (v, o) => v.badge(o), { x: 302, y: 128, label: step.badge, size: 15, z: 30, t0: .4, t1: .7 });
  if (step.out) {
    S.add("ke", (v) => { v.floor(196, 408, FLOOR); v.text("Đã lấy ra, theo thứ tự", 302, FLOOR + 21, { size: 12.5 }); }, { z: -4 });
    step.out.forEach((b, i) => S.add("b" + b.id, box, { x: 216 + i * 38, y: FLOOR - 25, w: 34, h: 25, label: b.v, st: step.carry === b.id ? "swap" : "done", size: 15, claw: "gap", hi: 36 }));
  } else S.add("robot", (v, o) => v.robot(o), { x: 302, y: FLOOR, s: 34 });
});
