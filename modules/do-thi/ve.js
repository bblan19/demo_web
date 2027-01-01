/* modules/do-thi/ve.js: hình của bài Đồ thị và Mê cung. Hai cách tìm có hai kiểu hình, theo trường mode của bước:
 *   "bfs"  nước loang từ X ra từng vòng, số trong ô là số bước đi từ X; tìm xong robot mới đi theo đường ngắn nhất
 *   "dfs"  robot vừa đi vừa thả dây, gặp ngõ cụt thì lần theo dây quay lại; dây luôn nằm đúng trên các ô trong ngăn xếp S
 * Đọc từ mỗi bước: maze, st, txt, from, to, bot (ô u), wait (Q hoặc S), waitName, way (đường tìm được), back (đang quay lui). Cách vẽ: engine/hinh.js. */
const LUOI = { x: 22, y: 20, s: 34 };        // góc trên trái và cỡ ô của lưới; trang bài cũng dùng để biết người học bấm vào ô nào
const HINH = Hinh.create((step, S) => {
  "use strict";
  const { maze: M, from, to, bot: u, wait: W } = step, bfs = step.mode === "bfs", s = LUOI.s, a = s - 3;
  const at = ([r, c]) => ({ x: LUOI.x + (c + .5) * s, y: LUOI.y + (r + .5) * s }), same = (p, q) => p[0] === q[0] && p[1] === q[1];

  const cell = (v, o) => {
    const { c, P } = v, x = o.x - a / 2, y = o.y - a / 2, [fill, line] = P[o.st];
    if (o.wall) { v.rect(x, y, a, a, 6, P.wall); return; }
    v.rect(x, y, a, a, 6, P.idle[0], P.idle[1], 1);
    if (o.lv <= 0) return;
    c.save(); v.rect(x, y, a, a, 6, "transparent"); c.clip();                     // màu tràn vào từ phía ô u
    v.dot(o.x + o.org[0] * a / 2, o.y + o.org[1] * a / 2, o.lv * a * 1.2, fill);
    if (o.st === "water") [-7, 9].forEach((d) => { c.beginPath(); for (let k = 0; k <= 12; k++) c.lineTo(x + k * a / 12, o.y + d + Math.sin(k * 1.05 + o.t * 6.28) * 1.6); c.strokeStyle = line; c.globalAlpha = .35; c.lineWidth = 1.3; c.stroke(); });
    c.restore();
    if (o.lv > .9) v.rect(x, y, a, a, 6, null, line, 1.8);
  };
  M[0].forEach((_, c) => S.add("cot" + c, (v) => v.text(c, at([0, c]).x, LUOI.y - 9, { mono: 1, size: 11.5 }), {}));
  M.forEach((row, r) => {
    S.add("hang" + r, (v) => v.text(r, LUOI.x - 10, at([r, 0]).y, { mono: 1, size: 11.5 }), {});
    row.forEach((wall, c) => {
      const q = at([r, c]), st = step.st[r][c], near = u && Math.abs(u[0] - r) + Math.abs(u[1] - c) === 1;
      S.add(`o${r}-${c}`, cell, { x: q.x, y: q.y, wall: !!wall, st: bfs && st === "done" ? "water" : st, lv: st === "idle" ? 0 : 1, org: near ? [u[1] - c, u[0] - r] : [0, 0], t0: .05, t1: .8 });
      if (step.txt[r][c] !== "") S.add(`so${r}-${c}`, (v, o) => v.text(o.label, bfs ? q.x : q.x + 8.5, bfs ? q.y + (same([r, c], to) ? 6 : 1) : q.y + 9.5, { mono: 1, size: bfs ? 15 : 10.5, weight: 700, color: v.P.ink }), { label: step.txt[r][c], z: 2, t0: .55, t1: .85 });
    });
  });
  const X = at(from), D = at(to);
  const name = (key, q) => S.add(key, (v) => v.text(key, q.x - 8.5, q.y - 8, { size: 12.5, weight: 800, color: v.P.ink }), { z: 3 });
  name("X", X); name("Đ", D);
  S.add("co", (v) => {                                           // lá cờ ở ô đích
    v.line([{ x: D.x + 4.5, y: D.y - 4 }, { x: D.x + 4.5, y: D.y - 13 }], v.P.claw, 1.6);
    v.c.beginPath(); v.c.moveTo(D.x + 4.5, D.y - 13); v.c.lineTo(D.x + 12.5, D.y - 10); v.c.lineTo(D.x + 4.5, D.y - 7); v.c.fillStyle = v.P.way[1]; v.c.fill();
  }, { z: 3 });

  /* Robot và sợi dây */
  const robot = (v, o) => v.robot({ x: o.x, y: o.y + 11.5, s: 17.5 });
  if (bfs) {
    const way = step.way && step.way.map(at), q = way ? D : X;
    if (way) S.add("duong", (v, o) => way.slice(1).forEach((b, i) => {      // mũi tên giữa hai ô liền nhau, hiện dần theo bước chân robot
      const p = way[i], x = (p.x + b.x) / 2, y = (p.y + b.y) / 2, dx = Math.sign(b.x - p.x), dy = Math.sign(b.y - p.y);
      if (o.p * (way.length - 1) < i + .5) return;
      v.dot(x, y, 6.5, v.P.way[1]); v.line([{ x: x - dx * 1.8 - dy * 2.8, y: y - dy * 1.8 - dx * 2.8 }, { x: x + dx * 2, y: y + dy * 2 }, { x: x - dx * 1.8 + dy * 2.8, y: y - dy * 1.8 + dx * 2.8 }], "#fff", 2);
    }), { p: 1, enter: { p: 0 }, t0: .1, t1: 1, z: 10 });
    S.add("robot", robot, { x: q.x, y: q.y, z: 20, t0: .1, t1: 1, path: (p, r, m) => (way ? Hinh.along(way, m) : r) });
    if (u && !way) S.fx((v, o) => v.dot(o.x, o.y, 6 + o.m * 22, null, v.P.water[1], 3 * (1 - o.m) + .5), { x: at(u).x, y: at(u).y, t0: .05, t1: .9, z: 5 });     // gợn nước ở ô đang xét
  } else if (u) {
    const q = at(u), pts = W.map(at).slice(0, step.back ? W.length : -1);
    S.add("day", (v, o) => { const p = pts.concat({ x: o.x, y: o.y }); v.line(p, v.P.claw, 6); v.line(p, v.LIME, 3.4); }, { x: q.x, y: q.y, z: 10, t0: 0, t1: .75 });
    S.add("robot", robot, { x: q.x, y: q.y, z: 20, t0: 0, t1: .75 });
  }

  /* Hàng đợi Q lấy ra ở dưới, ngăn xếp S lấy ra ở trên; chỉ vẽ 7 ô gần đầu lấy ra */
  const FLOOR = 216, show = bfs ? W.slice(0, 7) : W.slice(-7), more = W.length - show.length, note = (key, t, y, size) => S.add(key, (v) => v.text(t, 356, y, { size }), {});
  S.add("san", (v) => v.floor(312, 400, FLOOR), {});
  show.forEach((c, i) => S.add("w" + c.join("-"), (v, o) => v.box(o), { x: 356, y: FLOOR - (i + 1) * 24, w: 74, h: 22, label: `(${c.join(", ")})`, st: u && same(c, u) ? "cmp" : "swap", size: 13.5, enter: { y: FLOOR - (i + 1) * 24 - 46, alpha: 0 }, exit: { y: FLOOR - (i + 1) * 24 + (bfs ? 20 : -46) } }));
  note("ten", step.waitName, FLOOR + 20, 12.5);
  note("huong" + (more > 0), !bfs && more > 0 ? `còn ${more} ô bên dưới` : bfs ? "lấy ra ở dưới" : "lấy ra ở trên", FLOOR + 36, 11);
  if (bfs && more > 0) note("sau" + more, `còn ${more} ô phía sau`, 38, 11);
  if (!W.length) note("rong", "(rỗng)", FLOOR - 14, 12);
});
