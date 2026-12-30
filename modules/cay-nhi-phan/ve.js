/* modules/cay-nhi-phan/ve.js: hình của bài Cây nhị phân. Trường mode của bước:
 *   "dung"  mỗi số là một viên bi lăn từ máng xuống gốc, nhỏ thì rẽ trái, lớn thì rẽ phải, gặp chỗ trống thì nằm lại   wait, placed
 *   "tim"   viên bi K lăn theo đúng quy tắc đó, các nhánh đã bỏ thì mờ đi
 *   "duyet" robot đi theo các cành, tới lúc in nút nào thì số của nút đó rơi xuống hàng Kết quả                        bot, out
 * Dùng chung: size (số ô của mảng T), nodes, cur (ô đang xét), next (ô sẽ sang), key (số K đang lăn), badge. Cách vẽ: engine/hinh.js. */
const HINH = Hinh.create((step, S) => {
  "use strict";
  const R = 14, TOP = 54, levels = Math.log2(step.size + 1), dy = Math.min(52, 126 / Math.max(1, levels - 1)), up = (i) => (i - 1) >> 1;
  const pos = (i) => { const d = Math.floor(Math.log2(i + 1)); return { x: 12 + (2 * (i + 2 - Math.pow(2, d)) - 1) / Math.pow(2, d + 1) * 396, y: TOP + d * dy }; };
  const has = new Map(step.nodes.map((g) => [g.i, g]));

  const ball = (v, o) => {
    const [fill, line] = v.P[o.st];
    if (o.st === "cmp") { v.c.save(); v.c.globalAlpha *= .3; v.dot(o.x, o.y, o.r + 3.5, null, line, 4); v.c.restore(); }
    v.dot(o.x, o.y, o.r, fill, line, 2);
    if (o.roll) v.dot(o.x + Math.cos(o.x / o.r) * o.r, o.y + Math.sin(o.x / o.r) * o.r, 2.4, line);      // đốm trên vành xoay theo quãng đường lăn
    v.text(o.label, o.x, o.y + .5, { mono: 1, size: o.r * 1.03, weight: 700, color: v.P.ink });
  };
  const slide = (a, b, m) => Hinh.along(a.x === b.x ? [a, b] : [a, { x: a.x + Math.sign(b.x - a.x) * 22, y: a.y + 14 }, b], m);   // lăn qua vai nút rồi xuôi theo cành

  /* Cành, nút và ô trống sắp tới */
  step.nodes.forEach((g) => {
    const q = pos(g.i), p = g.i ? pos(up(g.i)) : null, on = step.cur != null && up(g.i) === step.cur && g.i === step.next;
    if (p) S.add("canh" + g.i, (v, o) => v.line([p, q], o.on ? v.P.cmp[1] : v.P.rail, o.on ? 3.2 : 2.2), { on, z: -3, t0: .7, t1: .95, alpha: step.mode === "tim" && g.st === "done" ? .4 : 1 });
    S.add("v" + g.id, ball, { x: q.x, y: q.y, r: R, label: g.v, st: g.st, alpha: step.mode === "tim" && g.st === "done" ? .5 : 1, path: slide, t0: 0, t1: .8, z: step.placed === g.id ? 30 : 0 });
  });
  const hole = step.next != null && !has.has(step.next) ? step.next : step.cur != null && !has.has(step.cur) ? step.cur : null;
  if (hole != null && hole < step.size) {
    const q = pos(hole), p = pos(up(hole));
    S.add("trong" + hole, (v) => {
      v.line([p, q], v.P.cmp[1], 2, [4, 5]); v.dot(q.x, q.y, R, v.P.panel);
      v.c.save(); v.c.setLineDash([4, 4]); v.dot(q.x, q.y, R, null, v.P.cmp[1], 1.8); v.c.restore();
    }, { z: -2, t0: .6, t1: .9 });
  }

  /* Viên bi K nằm trên nút đang xét, hoặc trong ô trống nếu không còn nút nào */
  if (step.key) { const q = pos(step.key.at); S.add(step.key.id, ball, { x: q.x, y: q.y - (has.has(step.key.at) ? R + 12.5 : 0), r: 12, label: step.key.v, st: "swap", roll: true, path: slide, z: 30, t0: 0, t1: .75 }); }
  if (step.badge) {                                              // tầng cuối của cây 4 tầng quá chật nên bảng nằm ở góc trên trái
    const q = pos(step.cur), side = (q.x > 100 && q.x <= 210) || q.x > 320 ? -1 : 1, tight = levels > 3;
    S.add("bang" + step.cur, (v, o) => v.badge(o), Object.assign(step.cur > 6 ? { x: 62, y: 14 } : { x: q.x + side * (tight ? 52 : 58), y: q.y - dy + R + 1 }, { label: step.badge, size: tight ? 12 : 13, z: 40, t0: .72, t1: .95 }));
  }

  /* Máng chứa các số đang chờ, dốc xuống phía gốc */
  if (step.wait) {
    const track = (x) => 43 - (x - 232) * .07, show = step.wait.slice(0, 7), more = step.wait.length - show.length;
    S.add("mang", (v) => { v.line([{ x: 232, y: track(232) }, { x: 412, y: track(412) }], v.P.rail, 4); v.line([{ x: 412, y: track(412) }, { x: 412, y: track(412) - 12 }], v.P.rail, 4); }, { z: -4 });
    show.forEach((b, k) => { const x = 246 + k * 25; S.add(b.id, ball, { x, y: track(x) - 13.5, r: 11.5, label: b.v, st: "idle", roll: true, t0: .1, t1: .7 }); });
    if (step.wait.length) S.add("day-A", (v, o) => v.text(o.label, 412, 48, { size: 12, align: "right" }), { label: more ? `Dãy A, còn ${more} số nữa` : "Dãy A" });
  }

  /* Mảng T: nút i của cây chính là ô T[i] */
  const w = Math.min(40, 376 / step.size), x0 = 216 - w * (step.size - 1) / 2;
  S.add("ten-T", (v) => v.text("T", x0 - w / 2 - 11, 212, { mono: 1, size: 14, weight: 700 }), {});
  for (let i = 0; i < step.size; i++) {
    const g = has.get(i);
    S.add("T" + i, (v, o) => v.box(o), { x: x0 + i * w, y: 203, w: w - 3, h: 18, label: g ? g.v : "", size: Math.min(13.5, w * .5), flat: true, st: i === step.cur ? "cmp" : "idle", textAt: g && g.id === step.placed ? .75 : 0 });
    S.add("chi-so" + i, (v) => v.text(i, x0 + i * w, 229, { mono: 1, size: 11 }), {});
  }

  if (step.mode === "duyet") {
    S.add("ket-qua", (v) => v.text("Kết quả", 12, 249, { align: "left", size: 12.5 }), {});
    step.out.forEach((r, k) => { const q = pos(r.i); S.add("in" + r.i, (v, o) => v.box(o), { x: 88 + k * 34, y: 239, w: 30, h: 20, label: r.v, st: k === step.out.length - 1 && r.i === step.cur ? "swap" : "done", size: 13.5, enter: { x: q.x, y: q.y - 10 }, t0: .4, t1: .95, z: 25 }); });
    const walk = (a, b, m) => {                                 // đi theo các cành: lùi về tổ tiên chung rồi mới xuống nút mới
      const go = [a.i], down = [b.i];
      while (go[go.length - 1] !== down[0]) if (go[go.length - 1] > down[0]) go.push(up(go[go.length - 1])); else down.unshift(up(down[0]));
      return Hinh.along(go.concat(down.slice(1)).map((i) => ({ x: pos(i).x, y: pos(i).y - R })), m);
    };
    const q = pos(step.bot); S.add("robot", (v, o) => v.robot(o), { x: q.x, y: q.y - R, i: step.bot, s: 19, path: walk, z: 35, t0: 0, t1: .6 });
  }
});
