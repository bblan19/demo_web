/* modules/mang/ve.js: hình của bài Mảng.
 * Robot bay dọc dãy ô và rọi đèn đọc từng ô. Số đọc được bay lên màn hình, còn các ô trong mảng không bị dời đi đâu.
 * Đọc từ mỗi bước: array, compare, swap, done, ptr.i và vars (total | Max | Min | d). Cách vẽ: engine/hinh.js. */
const HINH = Hinh.create((step, S) => {
  "use strict";
  const A = step.array, n = A.length, V = step.vars, i = step.ptr.i;
  const dx = Math.min(54, 396 / n), x = (k) => 210 + (k - (n - 1) / 2) * dx, w = dx - 4;
  const ROW = 152, H = 42;                                     // mép trên và chiều cao của dãy ô
  const name = ["total", "Max", "Min", "d"].find((k) => V[k] !== undefined);
  const cmp = step.compare.length > 0, big = name === "Max" || name === "Min", best = big ? step.swap[0] : undefined;
  const yes = (ok) => (ok ? ": đúng" : ": sai");

  /* Vế phải màn hình: phép tính hoặc điều kiện của dòng code đang chạy, đã thay số vào */
  let cap = "", exp = "";
  if (name === "total" && cmp) [cap, exp] = [`total + A[${i}]`, `${V.total - A[i]} + ${A[i]}`];
  else if (name === "total" && V["total / n"] !== undefined) [cap, exp] = ["total / n", V["total / n"]];
  else if (big && cmp) [cap, exp] = [`${name} ${name === "Max" ? "<" : ">"} A[${i}] ?`, `${V[name]} ${name === "Max" ? "<" : ">"} ${A[i]}` + yes(name === "Max" ? V.Max < A[i] : V.Min > A[i])];
  else if (big) [cap, exp] = i === undefined && step.line < 0 ? ["ở vị trí", best] : [`${name} ← A[${best}]`, A[best]];
  else if (name === "d") [cap, exp] = cmp ? [`A[${i}] > k ?`, `${A[i]} > ${V.k}` + yes(A[i] > V.k)] : i !== undefined ? ["d ← d + 1", V.d] : ["k", V.k];

  /* Màn hình nền sáng: bên trái là ô nhớ của biến, bên phải là phép tính hoặc điều kiện */
  S.add("man-hinh", (v, o) => {
    const { P } = v;
    v.rect(o.x - 5, 75, 10, 7, 0, P.rail); v.rect(o.x - 27, 80, 54, 5, 2.5, P.rail);
    v.rect(o.x - 138, 5, 276, 71, 12, P.panel, P.rail, 2.4);
    v.line([{ x: o.x - 34, y: 16 }, { x: o.x - 34, y: 65 }], P.floor, 2);
    v.text(o.name, o.x - 86, 21, { mono: 1, size: 14, color: P.ink });
    v.rect(o.x - 118, 33, 64, 34, 8, P.swap[0], P.swap[1], 1.8);
    v.text(o.val, o.x - 86, 50.5, { mono: 1, size: 24, weight: 700, color: P.ink });
  }, { x: 210, name, val: String(V[name]), textAt: .72 });
  if (cap) S.add(`ve-phai ${cap}`, (v, o) => v.text(o.cap, o.x, 21, { mono: 1, size: 14, color: v.P.ink }), { x: 262, cap, t0: .1, t1: .4 });
  if (exp !== "") S.add(`ket-qua ${cap}`, (v, o) => {
    v.rect(o.x - 70, 33, 140, 34, 8, v.P[o.st][0]);
    v.text(o.label, o.x, 50.5, { mono: 1, size: 18, weight: 700, color: v.P.ink, max: 130 });
  }, { x: 262, label: exp, st: cmp ? "cmp" : "swap", t0: .7, t1: .8 });

  /* Dãy ô liền nhau, chỉ số bên dưới */
  A.forEach((a, k) => {
    const st = step.swap.includes(k) ? "swap" : step.compare.includes(k) ? "cmp" : step.done.includes(k) ? "done" : "idle";
    S.add("o" + k, (v, o) => v.box(o), { x: x(k), y: ROW, w, h: H, label: a, st, size: Math.min(18, w * .44), textAt: st === "swap" ? .5 : 0 });
    S.add("so" + k, (v, o) => v.text(o.label, o.x, o.y, { mono: 1, size: 12 }), { x: x(k), y: ROW + H + 14, label: k });
  });
  if (x(0) - w / 2 > 34) S.add("ten", (v, o) => v.text("A", o.x, o.y, { mono: 1, size: 16, weight: 700 }), { x: x(0) - w / 2 - 16, y: ROW + H / 2 });
  if (i !== undefined) S.add("con-tro-i", (v, o) => v.tag(o), { x: x(i), y: ROW + H + 34, label: "i" });
  if (best !== undefined) S.add("con-tro-max", (v, o) => v.tag(o), { x: x(best), y: ROW + H + 57, label: name, st: "swap" });

  /* Robot đọc ô i; bước cuối của bài tìm Max, Min thì bay về ô tìm được */
  const at = i !== undefined ? i : best !== undefined ? best : step.done.length ? n - 1 : 0, on = i !== undefined || best !== undefined;
  S.add("robot", (v, o) => {
    const { c, P } = v, y = o.y + Math.sin(o.t * 6.28) * 1.5, col = P[o.st][1];
    if (o.on > .01) {                                           // chùm đèn từ robot xuống ô
      c.save(); c.globalAlpha = .3 * o.on; c.fillStyle = col; c.beginPath();
      c.moveTo(o.x - 5, y - 2); c.lineTo(o.x + 5, y - 2); c.lineTo(o.x + w / 2, ROW - 3); c.lineTo(o.x - w / 2, ROW - 3); c.fill(); c.restore();
    }
    v.robot({ x: o.x, y, s: 29, fly: true, t: o.t });
  }, { x: x(at), y: 122, on: on ? 1 : 0, st: cmp ? "cmp" : "swap", z: 20, t0: 0, t1: .3 });
  if (i !== undefined && (cmp || big)) S.fx((v, o) => v.text(o.label, o.x, o.y, { mono: 1, size: 18, weight: 700, color: v.P[cmp ? "cmp" : "swap"][1] }),
    { label: String(A[i]), from: { x: x(i), y: ROW + H / 2 }, to: { x: cmp ? 262 : 124, y: 50 }, t0: .3, t1: .72 });
});
