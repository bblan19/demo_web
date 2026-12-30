/* engine/robot-khoi.js: bộ vẽ cho các bài không phải mảng một chiều (bài 4 đến 9), cùng phong cách nhà kho robot.
 *
 * Nạp sau engine/robot.js (dùng chung bảng màu và hàm vẽ qua RenderRobot.kit).
 * API giống RenderRobot: RenderKhoi.animate(canvas, step, prev, { duration }) và RenderKhoi.draw(canvas, step).
 * Trang bài truyền render: RenderKhoi cho Lesson.mount.
 *
 * Mỗi bước có trường kind cho biết cách vẽ (chi tiết: docs/dinh-dang-du-lieu.md, mục 2):
 *   "goi"       cây lời gọi + ngăn xếp lời gọi       nodes, depth, leaves, wide, stack, cap
 *   "hanoi"     tháp Hà Nội + ngăn xếp lời gọi       rods, carry, stack, cap
 *   "tron"      chia đôi và trộn                     n, depth, segs, cells, compare, badge, carry, hand
 *   "cay"       cây nhị phân lưu bằng mảng T         size, nodes, cur, key, bot, row, rowName, badge
 *   "me-cung"   mê cung trên mảng hai chiều          maze, st, txt, from, to, bot, wait, waitName, waitEnd
 *   "ngan-xep"  thùng xếp chồng                      stack, out, chips, perRow, badge
 *   "hang-doi"  hàng đợi                             queue, out, chips
 *   "vong"      hàng đợi trong mảng vòng             size, slots, front, count, out, chips
 *
 * Trạng thái màu st: "idle" | "cmp" | "swap" | "done" | "way" (biến --st-... trong css/giao-dien.css).
 *
 * Cách làm hiệu ứng: mỗi bước đổi thành danh sách khối có mã (key). Khối cùng mã ở hai bước liền nhau trượt từ chỗ cũ
 * sang chỗ mới; khối có claw thì do cần cẩu mang đi.
 */
(function (global) {
  "use strict";

  const { palette, rrect, seg, lerp, LW, LH } = global.RenderRobot.kit;
  const FLOOR = 218;
  const memo = new WeakMap();                 // canvas -> vị trí các càng của lần vẽ trước

  /* ---------- Sắp chỗ cho từng loại bước ---------- */

  function callStack(step, L, add) {          // ngăn xếp lời gọi ở bên trái
    const h = Math.min(26, 160 / Math.max(1, step.cap));
    step.stack.forEach((f, i) => add({ key: "f" + f.id, x: 70, y: FLOOR - (i + 1) * h, w: 94, h: h - 2, label: f.label, st: f.st,
      claw: 0, enter: { x: 70, y: 44 }, exit: { x: 70, y: 40 } }));
    L.floors.push([14, 126, FLOOR]);
    L.texts.push({ t: "Ngăn xếp lời gọi", x: 70, y: FLOOR + 24 });
    L.claws.push({ x: 70, y: Math.max(44, FLOOR - step.stack.length * h - 16), w: 94 });
  }

  function chips(step, L, add, x0, y0, perRow, w, dx, dy) {     // các lệnh hoặc kí tự sẽ xử lí
    step.chips.forEach((c, i) => add({ key: "h" + i, chip: true, x: x0 + (i % perRow) * dx, y: y0 + Math.floor(i / perRow) * dy, w, h: dy - 5, label: c.label, st: c.st }));
  }

  function outRow(step, L, add, x0, y, dx, w, h) {              // các thùng đã lấy ra
    step.out.forEach((b, i) => add({ key: "b" + b.id, x: x0 + i * dx, y: y - h, w, h, label: b.v, st: step.carry === b.id ? "swap" : "done", size: 13, claw: step.carry === b.id ? 0 : undefined, hi: step.kind === "ngan-xep" ? 36 : undefined }));
  }

  const LAYOUT = {
    goi(step, L, add) {
      callStack(step, L, add);
      L.rail = [12, 128];
      const x0 = 142, x1 = 408, h = step.wide ? 21 : 29, dy = Math.min(44, (FLOOR - 36 - h) / Math.max(1, step.depth));
      const w = step.wide ? 170 : Math.max(31, Math.min(50, (x1 - x0) / step.leaves - 3)), at = new Map();
      step.nodes.forEach((n) => {
        const x = lerp(x0, x1, n.x), y = 36 + n.d * dy, p = at.get(n.p);
        at.set(n.id, { x, y });
        add({ key: "n" + n.id, x, y, w, h, label: n.label, sub: n.sub, st: n.st, size: step.wide ? 13 : Math.min(12.5, w / 2.9) });
        if (p) L.lines.push({ key: "n" + n.id, x1: p.x, y1: p.y + h, x2: x, y2: y, on: n.st === "cmp" || n.st === "swap" });
      });
    },

    hanoi(step, L, add) {
      callStack(step, L, add);
      L.rail = [12, 408];
      L.floors.push([144, 408, FLOOR]);
      const xs = [190, 276, 362];
      step.rods.forEach((r, i) => {
        L.rods.push(xs[i]);
        L.texts.push({ t: "Cọc " + "ABC"[i], x: xs[i], y: FLOOR + 24 });
        r.forEach((s, k) => add({ key: "d" + s, x: xs[i], y: FLOOR - (k + 1) * 20, w: 26 + s * 13, h: 18, label: s, size: 12,
          st: step.carry === s ? "swap" : "idle", claw: step.carry === s ? 1 : undefined, hi: 88 }));
      });
      L.claws.push({ x: step.carry != null ? L.items.get("d" + step.carry).x : null, y: 82, w: 40, start: 276 });
    },

    tron(step, L, add) {
      L.rail = [12, 408];
      const col = Math.min(56, 384 / step.n), p = Math.min(36, col), w = p - 5, dy = Math.min(48, 135 / Math.max(1, step.depth));
      const px = (s, k) => LW / 2 + ((s.l + s.r) / 2 - step.n / 2) * col + (k - (s.r - s.l - 1) / 2) * p, py = (d) => 58 + d * dy;
      step.segs.forEach((s) => {
        const a = px(s, 0) - p / 2 - 1, b = px(s, s.r - s.l - 1) + p / 2 + 1;
        L.trays.push({ key: `${s.l}-${s.r}-${s.d}`, x: a, y: py(s.d) - 4, w: b - a, h: 36 });
      });
      step.cells.forEach((c) => add({ key: "c" + c.id, x: px(c, c.k), y: py(c.d), w, h: 28, label: c.v, size: Math.min(15, w * .5), st: c.st, claw: step.carry === c.id ? step.hand || 0 : undefined }));
      const cmp = (step.compare || []).map((id) => L.items.get("c" + id)), c = step.carry != null ? L.items.get("c" + step.carry) : null;
      if (cmp.length === 2) {
        cmp.forEach((k) => L.claws.push({ x: k.x, y: k.y - 8, w: k.w }));
        L.badge = { t: step.badge, x: (cmp[0].x + cmp[1].x) / 2, y: cmp[0].y + 35 };
      } else {                                // càng trái lấy từ L, càng phải lấy từ R; càng rảnh đứng né sang bên
        const h = step.hand || 0, x = c ? c.x : null;
        L.claws.push({ x: h ? null : x, y: 44, w: 30, start: 40, max: x != null ? Math.max(24, x - 48) : null },
          { x: h ? x : null, y: 44, w: 30, start: LW - 40, min: x != null ? Math.min(LW - 24, x + 48) : null });
      }
    },

    cay(step, L, add) {
      const pos = (i) => { const d = Math.floor(Math.log2(i + 1)), k = i + 1 - Math.pow(2, d); return { x: 14 + (2 * k + 1) / Math.pow(2, d + 1) * 392, y: 50 + d * 37 }; };
      const has = new Map(step.nodes.map((n) => [n.i, n]));
      step.nodes.forEach((n) => {
        const q = pos(n.i);
        add({ key: "v" + n.id, x: q.x, y: q.y, w: 32, h: 22, label: n.v, st: n.st, size: 14, claw: step.placed === n.id ? 0 : undefined });
        if (n.i > 0 && has.has((n.i - 1) >> 1)) { const p = pos((n.i - 1) >> 1); L.lines.push({ key: "e" + n.i, x1: p.x, y1: p.y + 22, x2: q.x, y2: q.y, on: n.st === "cmp" }); }
      });
      if (step.cur != null && !has.has(step.cur)) { const q = pos(step.cur); L.trays.push({ key: "cur" + step.cur, x: q.x - 18, y: q.y - 3, w: 36, h: 28 }); }
      // Mảng T bên dưới cây
      const w = Math.min(38, 372 / step.size), x0 = LW / 2 - w * (step.size - 1) / 2 + 8;
      L.texts.push({ t: "T", x: x0 - w / 2 - 12, y: 207, mono: true });
      for (let i = 0; i < step.size; i++) {
        const n = has.get(i);
        add({ key: "a" + i, flat: true, x: x0 + i * w, y: 194, w: w - 3, h: 18, label: n ? n.v : "", size: Math.min(13, w * .48), st: i === step.cur ? "cmp" : "idle" });
        L.texts.push({ t: String(i), x: x0 + i * w, y: 223, mono: true, size: 10.5 });
      }
      // Hàng cuối: dãy đầu vào hoặc kết quả duyệt
      if (step.row) {
        L.texts.push({ t: step.rowName, x: 12, y: 246, left: true });
        step.row.forEach((r) => { const y = 233, x = 92 + r.k * 33; add({ key: r.key, x, y, w: 29, h: 18, label: r.v, st: r.st || "idle", enter: r.fromNode != null ? pos(r.fromNode) : null }); });
      }
      if (step.key) {
        const q = step.key.at != null ? pos(step.key.at) : { x: LW / 2, y: 50 }, k = { x: q.x, y: q.y - 20 };
        add({ key: step.key.id, x: k.x, y: k.y, w: 30, h: 17, label: step.key.v, st: "swap", claw: 0 });
        L.claws.push({ x: k.x, y: k.y, w: 30, hold: true });
        L.rail = [12, 408];
      } else if (step.crane) { L.claws.push({ x: null, y: 40, w: 30, start: 40 }); L.rail = [12, 408]; }
      if (step.badge) { const q = pos(step.cur); L.badge = { t: step.badge, x: q.x + (q.x > 330 ? -62 : 62), y: 27 }; }
      if (step.bot != null) { const q = pos(step.bot); L.bot = { x: q.x, y: q.y - 11, s: 15 }; }
    },

    "me-cung"(step, L, add) {
      const S = 34, x0 = 22, y0 = 20;
      L.grid = { S, x0, y0, step };
      if (step.bot) L.bot = { x: x0 + (step.bot[1] + .5) * S, y: y0 + (step.bot[0] + .5) * S, s: 21, far: S * 1.5 };
      // Hàng đợi hoặc ngăn xếp các ô chờ, chỉ vẽ tối đa 7 ô gần đầu lấy ra
      const W = step.wait, stack = step.waitEnd === "top", show = stack ? W.slice(-7) : W.slice(0, 7), more = W.length - show.length;
      show.forEach((c, i) => add({ key: "q" + c.join("-"), x: 356, y: FLOOR - (i + 1) * 24, w: 74, h: 22, label: `(${c.join(", ")})`, st: "swap", size: 13 }));
      L.floors.push([312, 400, FLOOR]);
      L.texts.push({ t: step.waitName, x: 356, y: FLOOR + 24 });
      L.texts.push({ t: more && stack ? `còn ${more} ô bên dưới` : stack ? "đỉnh ở trên cùng" : "đầu hàng ở dưới cùng", x: 356, y: FLOOR + 39, size: 10 });
      if (more && !stack) L.texts.push({ t: `còn ${more} ô phía sau`, x: 356, y: 42, size: 10 });
      if (!W.length) L.texts.push({ t: "(rỗng)", x: 356, y: FLOOR - 12 });
    },

    "ngan-xep"(step, L, add) {
      L.rail = [12, 408];
      const h = 27;
      step.stack.forEach((b, i) => {
        add({ key: "b" + b.id, x: 96, y: FLOOR - (i + 1) * h, w: 66, h: h - 2, label: b.v, st: b.st || "idle", size: 14, claw: 0, enter: { x: 96, y: 40 }, exit: { x: 96, y: 38 } });
        L.texts.push({ t: String(i), x: 50, y: FLOOR - i * h - 9, mono: true });
      });
      const n = step.stack.length;
      if (n) L.texts.push({ t: "← top", x: 154, y: FLOOR - (n - 1) * h - 9, mono: true, on: true });
      L.trays.push({ key: "bin", x: 59, y: FLOOR - 6 * h - 4, w: 74, h: 6 * h + 4 });
      L.floors.push([40, 150, FLOOR]);
      L.texts.push({ t: "Ngăn xếp S", x: 96, y: FLOOR + 24 });
      chips(step, L, add, step.perRow === 3 ? 226 : 206, 48, step.perRow, step.perRow === 3 ? 68 : 30, step.perRow === 3 ? 74 : 37, 27);
      if (step.out) { outRow(step, L, add, 210, FLOOR, 38, 33, 25); L.floors.push([188, 408, FLOOR]); L.texts.push({ t: "Đã lấy ra, theo thứ tự", x: 298, y: FLOOR + 24 }); }
      if (step.badge) L.badge = { t: step.badge, x: 290, y: 128 };
      L.claws.push({ x: 96, y: Math.max(40, FLOOR - n * h - 14), w: 66 });
    },

    "hang-doi"(step, L, add) {
      L.rail = [12, 408];
      const q = step.queue, x = (i) => 92 + i * 52;
      q.forEach((b, i) => add({ key: "b" + b.id, x: x(i), y: 94, w: 44, h: 28, label: b.v, st: b.st || "idle", size: 14, claw: step.fresh === b.id ? 1 : undefined, enter: { x: 392, y: 46 } }));
      L.floors.push([60, 384, 122]);
      L.texts.push({ t: "Q", x: 36, y: 113, mono: true, size: 14 });
      if (q.length === 1) L.texts.push({ t: "đầu, cuối", x: x(0), y: 142, on: true, mono: true });
      else if (q.length) { L.texts.push({ t: "đầu", x: x(0), y: 142, on: true, mono: true }, { t: "cuối", x: x(q.length - 1), y: 142, on: true, mono: true }); }
      this.tail(step, L, add);
    },

    vong(step, L, add) {
      L.rail = [12, 408];
      const dx = 300 / step.size, x = (i) => 92 + i * dx, w = Math.min(46, dx - 10);
      for (let i = 0; i < step.size; i++) {
        L.trays.push({ key: "o" + i, x: x(i) - w / 2 - 3, y: 91, w: w + 6, h: 34 });
        L.texts.push({ t: String(i), x: x(i), y: 139, mono: true });
      }
      step.slots.forEach((b, i) => { if (b) add({ key: "b" + b.id, x: x(i), y: 94, w, h: 28, label: b.v, st: b.st || "idle", size: 14, claw: step.fresh === b.id ? 1 : undefined, enter: { x: 392, y: 46 } }); });
      const rear = (step.front + step.count) % step.size;
      L.texts.push({ t: "Q", x: 36, y: 113, mono: true, size: 14 });
      if (rear === step.front) L.texts.push({ t: "front, rear", x: Math.max(80, x(rear)), y: 153, on: true, mono: true });
      else L.texts.push({ t: "front", x: x(step.front), y: 153, on: true, mono: true }, { t: "rear", x: x(rear), y: 153, on: true, mono: true });
      this.tail(step, L, add);
    },

    tail(step, L, add) {                      // phần chung của hai cách làm hàng đợi
      outRow(step, L, add, 92, 190, 42, 37, 24);
      L.floors.push([60, 384, 190]);
      L.texts.push({ t: "Đã ra", x: 32, y: 182 });
      chips(step, L, add, 50, 210, 5, 76, 80, 24);
      const c = step.carry != null ? L.items.get("b" + step.carry) : null;
      L.claws.push({ x: c ? c.x : 92, y: 66, w: 44 }, { x: 384, y: 46, w: 44 });
    }
  };

  function layout(step) {
    const L = { items: new Map(), lines: [], trays: [], texts: [], rods: [], floors: [], claws: [], rail: null, badge: null, grid: null, bot: null };
    LAYOUT[step.kind](step, L, (o) => L.items.set(o.key, Object.assign({ alpha: 1, st: "idle", size: 12.5 }, o)));
    return L;
  }

  /* ---------- Cảnh ở thời điểm t (0..1) khi chuyển từ bước trước sang bước này ---------- */

  function route(p, q, hi, t) {               // đường đi của khối được cần cẩu mang
    if (hi == null || p.x === q.x) { const m = seg(t, .15, .88); return { x: lerp(p.x, q.x, m), y: lerp(p.y, q.y, m) }; }
    const up = seg(t, .15, .38), dn = seg(t, .65, .88);
    return { x: lerp(p.x, q.x, seg(t, .38, .65)), y: up < 1 ? lerp(p.y, hi, up) : lerp(hi, q.y, dn) };
  }

  function scene(step, prev, t, from) {
    const B = layout(step), A = prev && prev.kind === step.kind ? layout(prev) : null, items = [];
    const rest = (g, f) => Math.min(g.max != null ? g.max : Infinity, Math.max(g.min != null ? g.min : -Infinity, f ? f.x : g.start));
    const goal = B.claws.map((g, i) => ({ x: g.x != null ? g.x : rest(g, from[i]), y: g.y, w: g.w, o: g.hold ? 0 : 1, busy: !!g.hold }));
    const claws = goal.map((g, i) => { const f = from[i] || g, a = seg(t, 0, .7); return Object.assign({}, g, { x: lerp(f.x, g.x, a), y: lerp(f.y, g.y, a), w: lerp(f.w, g.w, a) }); });

    /* Càng k: đi tới khối ở p, kẹp và mang tới q, rồi nhả ra và về chỗ đứng */
    const carry = (it, k, p, q, w) => {
      const r = route(p, q, it.hi, t), f = from[k] || goal[k], g = goal[k];
      it.x = r.x; it.y = r.y; it.front = true;
      if (!g) return;
      if (t < .15) { const a = seg(t, 0, .15); claws[k] = { x: lerp(f.x, p.x, a), y: lerp(f.y, p.y, a), w: lerp(f.w, w, a), o: 1 - a }; }
      else if (t < .88 || B.claws[k].hold) claws[k] = { x: r.x, y: r.y, w, o: 0, busy: true };
      else { const a = seg(t, .88, 1); claws[k] = { x: lerp(q.x, g.x, a), y: lerp(q.y, g.y, a), w: lerp(w, g.w, a), o: a }; }
    };

    B.items.forEach((b, key) => {
      const a = A && A.items.get(key), it = Object.assign({}, b), m = seg(t, .1, .85);
      if (a) {
        const moved = Math.abs(a.x - b.x) + Math.abs(a.y - b.y) > .5;
        it.w = lerp(a.w, b.w, m); it.h = lerp(a.h, b.h, m);
        if (moved && b.claw != null) carry(it, b.claw, a, b, it.w);
        else { it.x = lerp(a.x, b.x, m); it.y = lerp(a.y, b.y, m); }
      } else if (A && b.enter) {
        it.alpha = seg(t, 0, .15);
        if (b.claw != null) carry(it, b.claw, b.enter, b, b.w);
        else { it.x = lerp(b.enter.x, b.x, m); it.y = lerp(b.enter.y, b.y, m); it.front = true; }
      } else if (A) it.alpha = seg(t, .3, .8);
      items.push(it);
    });
    if (A && t < 1) A.items.forEach((a, key) => {
      if (B.items.has(key)) return;
      const it = Object.assign({}, a);
      if (a.exit) { carry(it, a.claw, a, a.exit, a.w); it.alpha = 1 - seg(t, .7, .86); }
      else it.alpha = 1 - seg(t, .1, .6);
      items.push(it);
    });

    let bot = B.bot;
    if (bot && A && A.bot) {
      const far = bot.far && Math.abs(A.bot.x - bot.x) + Math.abs(A.bot.y - bot.y) > bot.far, m = seg(t, 0, .8);
      bot = far ? Object.assign({}, t < .4 ? A.bot : bot, { alpha: t < .4 ? 1 - seg(t, 0, .4) : seg(t, .4, .8) })      // nhảy xa: mờ đi rồi hiện ở chỗ mới
        : Object.assign({}, bot, { x: lerp(A.bot.x, bot.x, m), y: lerp(A.bot.y, bot.y, m) });
    }
    const old = (name) => (A ? new Set(A[name].map((o) => o.key)) : null);
    return { L: B, items, claws, goal, bot, fade: A ? seg(t, .3, .8) : 1, oldLines: old("lines"), oldTrays: old("trays") };
  }

  /* ---------- Vẽ ---------- */

  function block(ctx, it, P) {
    const [fill, line] = P[it.st] || P.idle, x = it.x - it.w / 2, r = Math.min(8, it.h / 3);
    ctx.save(); ctx.globalAlpha = it.alpha * (it.chip && it.st === "done" ? .55 : 1);
    if (it.st === "cmp" && !it.chip && !it.flat) { const a = ctx.globalAlpha; ctx.globalAlpha = a * .3; rrect(ctx, x - 3, it.y - 3, it.w + 6, it.h + 6, r + 3); ctx.strokeStyle = line; ctx.lineWidth = 4; ctx.stroke(); ctx.globalAlpha = a; }
    rrect(ctx, x, it.y, it.w, it.h, it.flat ? 3 : r); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = it.flat || it.chip ? 1.3 : 1.8; ctx.stroke();
    ctx.fillStyle = P.ink; ctx.textBaseline = "middle";
    const text = (s, y, weight) => {          // chữ dài quá thì thu nhỏ cho vừa khối
      s = String(s); ctx.font = `${weight} ${it.size}px ${P.mono}`;
      const w = ctx.measureText(s).width, max = it.w - 5;
      if (w > max) ctx.font = `${weight} ${it.size * max / w}px ${P.mono}`;
      ctx.fillText(s, it.x, y);
    };
    if (it.sub !== undefined) { text(it.label, it.y + it.h * .3, 600); text(it.sub || "…", it.y + it.h * .74, 700); }
    else text(it.label, it.y + it.h / 2 + .5, it.chip ? 600 : 700);
    ctx.restore();
  }

  function claw(ctx, k, q, P) {
    const s = k.w / 2 + 2, sp = s + 6 * k.o;
    ctx.strokeStyle = P.cable; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(k.x, 26); ctx.lineTo(k.x, Math.max(26, k.y - 12)); ctx.stroke();
    ctx.fillStyle = P.claw; rrect(ctx, k.x - s - 3, k.y - 10, 2 * s + 6, 6, 3); ctx.fill();
    ctx.strokeStyle = P.claw; ctx.lineWidth = 2.6;
    [-1, 1].forEach((d) => { ctx.beginPath(); ctx.moveTo(k.x + d * s, k.y - 6); ctx.lineTo(k.x + d * sp, k.y + 2); ctx.lineTo(k.x + d * (sp - 1 - 3 * (1 - k.o)), k.y + 9); ctx.stroke(); });
    ctx.fillStyle = q ? P.claw2 : P.claw; rrect(ctx, k.x - 17, 10, 34, 16, 5); ctx.fill();
    [[-9, "#8A90A3"], [9, "#8A90A3"], [0, k.busy ? "#87DF2C" : "#5D6378"]].forEach(([dx, c]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(k.x + dx, 18, 2.5, 0, 7); ctx.fill(); });
  }

  function robot(ctx, b, P) {                 // chú robot nhỏ đi trong mê cung và trên cây
    const s = b.s;
    ctx.save(); ctx.globalAlpha = b.alpha == null ? 1 : b.alpha;
    ctx.strokeStyle = P.claw; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(b.x, b.y - s * .4); ctx.lineTo(b.x, b.y - s * .62); ctx.stroke();
    ctx.fillStyle = "#87DF2C"; ctx.beginPath(); ctx.arc(b.x, b.y - s * .66, s * .1, 0, 7); ctx.fill();
    ctx.fillStyle = P.claw; rrect(ctx, b.x - s / 2, b.y - s * .4, s, s * .84, s * .24); ctx.fill();
    ctx.fillStyle = "#87DF2C"; [-1, 1].forEach((d) => { ctx.beginPath(); ctx.arc(b.x + d * s * .2, b.y - s * .02, s * .11, 0, 7); ctx.fill(); });
    ctx.restore();
  }

  function maze(ctx, g, P) {
    const { S, x0, y0, step } = g, M = step.maze;
    ctx.textBaseline = "middle";
    ctx.font = `11px ${P.mono}`; ctx.fillStyle = P.quiet;
    M[0].forEach((_, c) => ctx.fillText(String(c), x0 + (c + .5) * S, y0 - 8));
    M.forEach((_, r) => ctx.fillText(String(r), x0 - 9, y0 + (r + .5) * S));
    M.forEach((row, r) => row.forEach((wall, c) => {
      const x = x0 + c * S, y = y0 + r * S;
      if (wall) { ctx.fillStyle = P.wall; rrect(ctx, x + 1.5, y + 1.5, S - 3, S - 3, 6); ctx.fill(); return; }
      const [f, s] = P[step.st[r][c]] || P.idle;
      rrect(ctx, x + 1.5, y + 1.5, S - 3, S - 3, 6); ctx.fillStyle = f; ctx.fill(); ctx.strokeStyle = s; ctx.lineWidth = step.st[r][c] === "idle" ? 1 : 1.8; ctx.stroke();
      const here = step.bot && step.bot[0] === r && step.bot[1] === c, name = r === step.from[0] && c === step.from[1] ? "X" : r === step.to[0] && c === step.to[1] ? "Đ" : "";
      ctx.fillStyle = P.ink;
      if (!here && name) { ctx.font = `800 14px ${P.font}`; ctx.fillText(name, x + S / 2, y + S / 2 + 1); }
      else if (!here && step.txt[r][c] !== "") { ctx.font = `600 13px ${P.mono}`; ctx.fillText(String(step.txt[r][c]), x + S / 2, y + S / 2 + 1); }
    }));
    ctx.textBaseline = "alphabetic";
  }

  function paint(canvas, S) {
    const dpr = global.devicePixelRatio || 1, W = canvas.clientWidth || LW, H = W * LH / LW, cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    const ctx = canvas.getContext("2d"), P = palette(canvas), cs = getComputedStyle(canvas), sc = W / LW * dpr, L = S.L;
    P.way = [cs.getPropertyValue("--st-way").trim() || "#DDF6BF", cs.getPropertyValue("--st-way-b").trim() || "#6DB91F"];
    P.wall = cs.getPropertyValue("--st-wall").trim() || "#3D5A57";
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cw, ch); ctx.setTransform(sc, 0, 0, sc, 0, 0);
    ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";

    if (L.rail) { ctx.strokeStyle = P.rail; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(L.rail[0], 18); ctx.lineTo(L.rail[1], 18); ctx.stroke(); }
    L.rods.forEach((x) => { ctx.strokeStyle = P.rail; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, 126); ctx.lineTo(x, FLOOR); ctx.stroke(); });
    ctx.fillStyle = P.floor; L.floors.forEach(([a, b, y]) => { rrect(ctx, a, y, b - a, 7, 3.5); ctx.fill(); });
    if (L.grid) maze(ctx, L.grid, P);
    L.trays.forEach((s) => {
      ctx.save(); ctx.globalAlpha = S.oldTrays && !S.oldTrays.has(s.key) ? S.fade : 1;
      ctx.setLineDash([4, 4]); ctx.strokeStyle = P.rail; ctx.lineWidth = 1.3; rrect(ctx, s.x, s.y, s.w, s.h, 9); ctx.stroke(); ctx.restore();
    });
    L.lines.forEach((e) => {
      ctx.save(); ctx.globalAlpha = S.oldLines && !S.oldLines.has(e.key) ? S.fade : 1;
      ctx.strokeStyle = e.on ? P.cmp[1] : P.rail; ctx.lineWidth = e.on ? 2.2 : 1.6; ctx.beginPath(); ctx.moveTo(e.x1, e.y1); ctx.lineTo(e.x2, e.y2); ctx.stroke(); ctx.restore();
    });
    L.texts.forEach((o) => {
      ctx.font = `600 ${o.size || 12}px ${o.mono ? P.mono : P.font}`; ctx.fillStyle = o.on ? P.cmp[1] : P.quiet; ctx.textAlign = o.left ? "left" : "center";
      ctx.fillText(o.t, o.x, o.y);
    });
    ctx.textAlign = "center";

    S.items.filter((i) => !i.front).forEach((i) => block(ctx, i, P));
    S.claws.forEach((k, q) => claw(ctx, k, q, P));
    S.items.filter((i) => i.front).forEach((i) => block(ctx, i, P));
    if (S.bot) robot(ctx, S.bot, P);

    if (L.badge && S.fade > .01) {
      ctx.save(); ctx.globalAlpha = S.fade; ctx.font = `600 13px ${P.mono}`; ctx.textBaseline = "middle";
      const w = Math.max(54, ctx.measureText(L.badge.t).width + 20), y = Math.max(27, L.badge.y);
      ctx.fillStyle = P.badge; rrect(ctx, L.badge.x - w / 2, y, w, 21, 10.5); ctx.fill();
      ctx.fillStyle = "#FFD27A"; ctx.fillText(L.badge.t, L.badge.x, y + 11); ctx.restore();
    }
  }

  function settle(canvas, step, from) {
    const S = scene(step, null, 1, from);
    S.claws = S.goal;
    memo.set(canvas, { kind: step.kind, claws: S.goal });
    paint(canvas, S);
  }
  const fromOf = (canvas, step) => { const m = memo.get(canvas); return m && m.kind === step.kind ? m.claws : []; };
  function draw(canvas, step) { settle(canvas, step, fromOf(canvas, step)); }

  function animate(canvas, step, prev, opt) {
    if (!prev || !opt || !opt.duration) { draw(canvas, step); return { cancel() {} }; }
    const from = fromOf(canvas, step), t0 = performance.now(), D = Math.max(120, opt.duration);
    let id = 0, stopped = false;
    const end = () => { stopped = true; settle(canvas, step, from); };
    const frame = (now) => {
      if (stopped) return;
      const t = Math.max(0, Math.min(1, (now - t0) / D));
      if (t >= 1) { end(); return; }
      paint(canvas, scene(step, prev, t, from));
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return { cancel() { if (!stopped) { cancelAnimationFrame(id); end(); } } };
  }

  global.RenderKhoi = { draw, animate };
})(window);
