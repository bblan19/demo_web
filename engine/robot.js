/* engine/robot.js: vẽ mảng dạng "nhà kho robot" trên canvas.
 *
 * Mỗi phần tử là một thùng hàng trên băng chuyền; hai cần cẩu chạy trên ray phía trên:
 *   - compare: hai càng hạ xuống sát hai thùng đang so sánh, giữa hai thùng hiện bảng so sánh (ví dụ 5 > 3).
 *   - swap + anim "swap": hai càng kẹp hai thùng, nhấc lên ở hai độ cao khác nhau, bay chéo qua nhau rồi đặt xuống.
 *   - swap không có anim (ghi giá trị, ví dụ dịch phần tử của sắp xếp chèn): càng mang một thùng mới từ ô nguồn
 *     sang ô đích, thùng cũ ở ô đích mờ dần.
 *   - vars.value (sắp xếp chèn): càng thứ nhất giữ thùng "value" lơ lửng phía trên chỗ trống.
 *   - done: thùng xám có dấu ✓ (hoặc xanh ngọc "tìm thấy" nếu truyền opt.found = true).
 *   - dim: thùng bị loại, vẽ mờ.  ptr: tên con trỏ vẽ dưới băng chuyền.
 *
 * Dùng giống RenderArray (engine/render-array.js), không cần sửa hàm sinh bước:
 *   const h = RenderRobot.animate(canvas, step, prevStep, { duration: 900, found: false });
 *   h.cancel();                       // dừng hiệu ứng (khi người dùng bấm bước khác)
 *   RenderRobot.draw(canvas, step);   // vẽ tĩnh
 * Màu thùng đọc từ biến CSS --st-idle, --st-cmp, --st-swap, --st-done (và viền -b) trong css/giao-dien.css.
 * Canvas nên có class "robot" để giữ tỉ lệ khung hình 420 × 262.
 */
(function (global) {
  "use strict";

  const LW = 420, LH = 262;          // kích thước vẽ logic, co giãn theo bề rộng canvas
  const FT = 172, CH = 46;           // mép trên thùng khi đặt trên băng chuyền, chiều cao thùng
  const REST = 64, HELD = 70;        // độ cao càng khi nghỉ, độ cao thùng "value" đang được giữ
  const memo = new WeakMap();        // canvas -> vị trí càng của lần vẽ trước

  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const seg = (t, a, b) => ease(Math.max(0, Math.min(1, (t - a) / (b - a))));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rel = (a, b) => (a < b ? "<" : a > b ? ">" : "=");

  function isDark() {
    if (global.Khung) return global.Khung.isDark();
    const t = document.documentElement.dataset.theme;
    return t ? t === "dark" : !!(global.matchMedia && global.matchMedia("(prefers-color-scheme: dark)").matches);
  }

  function palette(canvas) {
    const cs = getComputedStyle(canvas), v = (n, d) => cs.getPropertyValue(n).trim() || d;
    const dark = isDark();
    return {
      idle: [v("--st-idle", "#F4F6F5"), v("--st-idle-b", "#B4B4B2")],
      cmp: [v("--st-cmp", "#FFE7B0"), v("--st-cmp-b", "#F29F05")],
      swap: [v("--st-swap", "#CDEFE9"), v("--st-swap-b", "#21A691")],
      done: [v("--st-done", "#E6E6E4"), v("--st-done-b", "#8E8E8C")],
      ink: v("--ink", "#1E2B2A"), quiet: v("--quiet", "#62706C"),
      font: v("--font", "sans-serif"), mono: v("--mono", "monospace"),
      rail: dark ? "#55706C" : "#B4B4B2", post: dark ? "#3A4F4C" : "#D3D9D7", floor: dark ? "#2E403E" : "#E3E8E6",
      roll: dark ? "#4C6461" : "#C7CFCC", claw: dark ? "#D9E6E3" : "#27403E", claw2: dark ? "#A9C2BD" : "#3C5A57",
      cable: "#7C8296", badge: dark ? "#35524F" : "#27403E", check: dark ? "#3CCBB3" : "#27403E"
    };
  }

  function geo(n) {
    const gap = Math.min(74, 372 / Math.max(1, n));
    const x0 = LW / 2 - gap * (n - 1) / 2;
    const cw = Math.max(18, Math.min(50, gap - 10));
    return { gap, cw, sx: (i) => x0 + i * gap };
  }

  /* Trạng thái màu của ô i. Ưu tiên: swap > compare > done (theo docs/dinh-dang-du-lieu.md). */
  function stOf(step, i, found) {
    if ((step.swap || []).includes(i)) return "swap";
    if ((step.compare || []).includes(i)) return "cmp";
    if ((step.done || []).includes(i)) return found ? "swap" : "done";
    return "idle";
  }

  /* Chữ trên bảng so sánh, tính từ giá trị thật của bước. */
  function badgeOf(step) {
    const A = step.array || [], c = step.compare || [], v = step.vars || {}, p = step.ptr || {};
    if (c.length >= 2) return `${A[c[0]]} ${rel(A[c[0]], A[c[1]])} ${A[c[1]]}`;
    if (c.length !== 1) return null;
    const x = A[c[0]];
    if (v.value !== undefined) return `${x} ${rel(x, v.value)} ${v.value}`;
    if (v.K !== undefined) return p.mid !== undefined ? `${x} ${rel(x, v.K)} ${v.K}` : `${x} ${x === v.K ? "=" : "≠"} ${v.K}`;
    if (v.Max !== undefined) return `${v.Max} ${rel(v.Max, x)} ${x}`;
    if (v.Min !== undefined) return `${v.Min} ${rel(v.Min, x)} ${x}`;
    if (v.k !== undefined) return `${x} ${rel(x, v.k)} ${v.k}`;
    return null;
  }

  const idsOf = (s) => (s && (s.ids || (s.array || []).map((_, i) => i))) || [];

  /* Tính mọi thứ cần vẽ ở thời điểm t (0..1) của hiệu ứng chuyển từ prev sang step. */
  function scene(step, prev, t, from, opt) {
    const A = step.array || [], n = A.length, g = geo(n), v = step.vars || {};
    const ids = idsOf(step), pids = prev ? idsOf(prev) : [];
    const pslot = new Map(pids.map((id, i) => [id, i]));
    const crates = [], ghosts = [];
    const claws = [{ x: 0, y: REST, o: 1, carry: null }, { x: 0, y: REST, o: 1, carry: null }];
    const dims = new Set(step.dim || []);

    // Thùng "value" đang được giữ (sắp xếp chèn)
    let held = null, place = null, shiftFrom = null;
    if (v.value !== undefined && v.j !== undefined && n) {
      const tgt = v.j + 1, sw = step.swap || [];
      if (sw.includes(tgt) && A[tgt] === v.value && !pslot.has(ids[tgt])) place = tgt;           // đặt value xuống
      else if (sw.includes(tgt) && v.j >= 0 && A[tgt] === A[v.j]) { shiftFrom = v.j; held = v.j; } // dịch A[j] sang phải
      else held = Math.max(0, Math.min(n - 1, tgt));
    }

    for (let i = 0; i < n; i++) {
      const id = ids[i], st = stOf(step, i, opt.found);
      const c = { v: A[i], x: g.sx(i), y: FT, st, dim: dims.has(i) && st === "idle", alpha: 1, done: st === "done", ring: st === "cmp" };
      if (prev && step.anim === "swap" && pslot.has(id) && pslot.get(id) !== i) c.from = pslot.get(id);
      else if (prev && !pslot.has(id)) c.fresh = true;                 // thùng mới được ghi vào ô i
      crates.push(c);
    }
    // Thùng cũ bị ghi đè: mờ dần ở ô cũ
    if (prev && t < 1) pids.forEach((id, i) => { if (!ids.includes(id) && i < n) ghosts.push({ v: (prev.array || [])[i], x: g.sx(i), y: FT, st: "idle", alpha: 1 - seg(t, 0, .45) }); });

    const movers = crates.map((c, i) => (c.from !== undefined ? i : -1)).filter((i) => i >= 0);
    const cmp = step.compare || [];

    if (movers.length === 2) {
      // Đổi chỗ: hai càng kẹp, nhấc ở hai độ cao, bay chéo, đặt xuống
      movers.forEach((i, q) => {
        const c = crates[i], fx = g.sx(c.from), tx = g.sx(i), lift = q === 0 ? 62 : 112;
        const up = seg(t, .18, .34), down = seg(t, .76, .92), move = seg(t, .34, .76);
        c.x = lerp(fx, tx, move); c.y = FT - lift * (up - down);
        const k = claws[q];
        if (t < .18) { const a = seg(t, 0, .18); k.x = lerp(from[q].x, fx, a); k.y = lerp(from[q].y, FT, a); k.o = 1; }
        else if (t < .92) { k.x = c.x; k.y = c.y; k.o = t < .22 ? 1 - seg(t, .18, .22) : 0; k.carry = i; }
        else { const a = seg(t, .92, 1); k.x = tx; k.y = lerp(FT, REST, a); k.o = a; }
      });
    } else {
      // Vị trí càng mặc định: giữ chỗ cũ, nâng lên
      claws[0].x = from[0].x; claws[1].x = from[1].x;
      const aim = (q, x, y, o) => { const a = seg(t, 0, .6); claws[q].x = lerp(from[q].x, x, a); claws[q].y = lerp(from[q].y, y, a); claws[q].o = o; };
      let used0 = false;
      if (held !== null) { used0 = true; aim(0, g.sx(held), HELD, 0); claws[0].held = true; }
      if (place !== null) {
        used0 = true;
        const c = crates[place], a = seg(t, .1, .75);
        c.y = lerp(HELD, FT, a); c.fresh = false;
        claws[0].x = lerp(from[0].x, c.x, seg(t, 0, .1)); claws[0].y = c.y; claws[0].o = t < .8 ? 0 : seg(t, .8, .9); claws[0].carry = place;
        if (t >= .9) { claws[0].y = lerp(FT, REST, seg(t, .9, 1)); claws[0].carry = null; }
      }
      const fresh = crates.map((c, i) => (c.fresh ? i : -1)).filter((i) => i >= 0);
      if (fresh.length) {
        const i = fresh[0], c = crates[i], sx = g.sx(shiftFrom !== null ? shiftFrom : i);
        const k = claws[used0 ? 1 : 0];
        if (t < .2) { const a = seg(t, 0, .2); k.x = lerp(from[used0 ? 1 : 0].x, sx, a); k.y = lerp(from[used0 ? 1 : 0].y, FT - 40, a); c.x = sx; c.y = FT - 40; c.alpha = seg(t, .05, .2); k.o = 0; }
        else if (t < .8) { const a = seg(t, .2, .8); c.x = lerp(sx, g.sx(i), a); c.y = FT - 40 * (1 - seg(t, .6, .8)); k.x = c.x; k.y = c.y; k.o = 0; }
        else { k.x = g.sx(i); k.y = lerp(FT, REST, seg(t, .85, 1)); k.o = seg(t, .8, .9); }
        if (t < .85) k.carry = i;
        if (shiftFrom !== null && used0) aim(0, g.sx(held), HELD, 0);
        fresh.slice(1).forEach((j) => { crates[j].alpha = seg(t, 0, .6); });
      } else if (cmp.length) {
        if (used0) aim(1, g.sx(cmp[0]), FT - 8, 1);
        else {
          aim(0, g.sx(cmp[0]), FT - 8, 1);
          if (cmp.length > 1) aim(1, g.sx(cmp[1]), FT - 8, 1);
          else aim(1, from[1].x, REST, 1);
        }
      } else if (place === null) {
        if (!used0) aim(0, from[0].x, REST, 1);
        aim(1, from[1].x, REST, 1);
      }
    }
    // Càng thứ hai không được đi qua mép ray
    claws.forEach((k) => { k.x = Math.max(30, Math.min(LW - 30, k.x)); });

    const badge = cmp.length ? badgeOf(step) : null;
    let bx = 0;
    if (badge) bx = cmp.length > 1 ? (g.sx(cmp[0]) + g.sx(cmp[1])) / 2 : (held !== null ? (g.sx(held) + g.sx(cmp[0])) / 2 : g.sx(cmp[0]));
    return { g, crates, ghosts, claws, held: held !== null ? { v: v.value, x: claws[0].x, y: claws[0].y } : null,
      badge, bx, ba: seg(t, .45, .8), ptr: step.ptr || {}, n };
  }

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function crate(ctx, c, cw, P, label) {
    const [f, s] = P[c.st] || P.idle, h = cw / 2;
    ctx.save();
    ctx.globalAlpha = (c.dim ? .35 : 1) * (c.alpha == null ? 1 : c.alpha);
    if (c.ring) { rrect(ctx, c.x - h - 5, c.y - 5, cw + 10, CH + 10, 12); ctx.strokeStyle = s; ctx.globalAlpha *= .3; ctx.lineWidth = 5; ctx.stroke(); ctx.globalAlpha /= .3; }
    rrect(ctx, c.x - h, c.y, cw, CH, 8); ctx.fillStyle = f; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = s; ctx.stroke();
    ctx.globalAlpha *= .45; ctx.beginPath(); ctx.moveTo(c.x - h, c.y + 11); ctx.lineTo(c.x + h, c.y + 11); ctx.lineWidth = 1.5; ctx.stroke(); ctx.globalAlpha /= .45;
    ctx.fillStyle = s; [-1, 1].forEach((d) => { ctx.beginPath(); ctx.arc(c.x + d * (h - 7), c.y + 5.5, 1.6, 0, 7); ctx.fill(); });
    ctx.fillStyle = P.ink; ctx.font = `700 ${Math.max(12, Math.min(18, cw * .4))}px ${P.font}`; ctx.textAlign = "center";
    ctx.fillText(String(c.v), c.x, c.y + 36);
    if (c.done) {
      ctx.beginPath(); ctx.arc(c.x + h - 3, c.y + 2, 7, 0, 7); ctx.fillStyle = P.check; ctx.fill();
      ctx.beginPath(); ctx.moveTo(c.x + h - 6.5, c.y + 2); ctx.lineTo(c.x + h - 4, c.y + 4.5); ctx.lineTo(c.x + h, c.y); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.8; ctx.stroke();
    }
    if (label) {
      ctx.fillStyle = s; rrect(ctx, c.x - 24, c.y + CH + 5, 48, 16, 8); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = `600 10.5px ${P.mono}`; ctx.fillText(label, c.x, c.y + CH + 16.5);
    }
    ctx.restore();
  }

  function paint(canvas, S) {
    const dpr = global.devicePixelRatio || 1, W = canvas.clientWidth || LW, H = W * LH / LW;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    if (!canvas.style.height || canvas.dataset.robotH !== String(Math.round(H))) { canvas.style.height = Math.round(H) + "px"; canvas.dataset.robotH = String(Math.round(H)); }
    const ctx = canvas.getContext("2d"), P = palette(canvas), sc = W / LW * dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.setTransform(sc, 0, 0, sc, 0, 0);
    ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.textAlign = "center";

    // Ray, cột, băng chuyền
    ctx.strokeStyle = P.rail; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(12, 18); ctx.lineTo(408, 18); ctx.stroke();
    ctx.strokeStyle = P.post; ctx.lineWidth = 3; [16, 404].forEach((x) => { ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x, FT + CH); ctx.stroke(); });
    ctx.fillStyle = P.floor; rrect(ctx, 22, FT + CH, 376, 8, 4); ctx.fill();
    ctx.fillStyle = P.roll; for (let x = 30; x < 396; x += 14) { ctx.beginPath(); ctx.arc(x, FT + CH + 4, 2.2, 0, 7); ctx.fill(); }

    const cw = S.g.cw, carried = new Set(S.claws.map((k) => k.carry).filter((i) => i !== null && i !== undefined));
    S.ghosts.forEach((c) => crate(ctx, c, cw, P));
    S.crates.forEach((c, i) => { if (!carried.has(i)) crate(ctx, c, cw, P); });

    // Cần cẩu
    S.claws.forEach((k, q) => {
      const sw = cw / 2 + 2, sp = sw + 7 * k.o;
      ctx.strokeStyle = P.cable; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(k.x, 26); ctx.lineTo(k.x, k.y - 17); ctx.stroke();
      if (k.carry !== null && k.carry !== undefined) crate(ctx, S.crates[k.carry], cw, P);
      if (q === 0 && k.held && S.held) crate(ctx, { v: S.held.v, x: k.x, y: k.y, st: "swap" }, cw, P, "value");
      ctx.fillStyle = P.claw; rrect(ctx, k.x - sw - 4, k.y - 18, 2 * sw + 8, 7, 3); ctx.fill();
      ctx.strokeStyle = P.claw; ctx.lineWidth = 3;
      [-1, 1].forEach((d) => { ctx.beginPath(); ctx.moveTo(k.x + d * (sw - 4), k.y - 12); ctx.lineTo(k.x + d * sp, k.y + 2); ctx.lineTo(k.x + d * (sp - 2 - 4 * (1 - k.o)), k.y + 14); ctx.stroke(); });
      ctx.fillStyle = q ? P.claw2 : P.claw; rrect(ctx, k.x - 17, 10, 34, 16, 5); ctx.fill();
      const busy = (k.carry !== null && k.carry !== undefined) || k.held;
      [[-9, "#8A90A3"], [9, "#8A90A3"], [0, busy ? "#87DF2C" : (k.y > REST + 10 ? "#FFB020" : "#5D6378")]].forEach(([dx, col]) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(k.x + dx, 18, 2.5, 0, 7); ctx.fill(); });
    });

    // Bảng so sánh
    if (S.badge && S.ba > .01) {
      ctx.save(); ctx.globalAlpha = S.ba; ctx.font = `600 14px ${P.mono}`;
      const w = Math.max(60, ctx.measureText(S.badge).width + 24), y = 112 - 8 * S.ba;
      ctx.fillStyle = P.badge; rrect(ctx, S.bx - w / 2, y, w, 26, 13); ctx.fill();
      ctx.fillStyle = "#FFD27A"; ctx.fillText(S.badge, S.bx, y + 18); ctx.restore();
    }

    // Chỉ số và con trỏ dưới băng chuyền
    ctx.font = `11px ${P.mono}`; ctx.fillStyle = P.quiet;
    for (let i = 0; i < S.n; i++) ctx.fillText(String(i), S.g.sx(i), FT + CH + 24);
    const names = {};
    Object.entries(S.ptr).forEach(([name, i]) => { if (Number.isInteger(i) && i >= 0 && i < S.n) (names[i] = names[i] || []).push(name); });
    ctx.font = `600 11.5px ${P.mono}`; ctx.fillStyle = "#C27C00";
    Object.entries(names).forEach(([i, ns]) => ctx.fillText(ns.join(","), S.g.sx(+i), FT + CH + 40));
  }

  function restClaws(n) {
    const g = geo(Math.max(1, n));
    return [{ x: g.sx(0) + 10, y: REST, o: 1 }, { x: g.sx(Math.max(0, n - 1)) - 10, y: REST, o: 1 }];
  }

  function draw(canvas, step, opt) {
    opt = opt || {};
    const m = memo.get(canvas), from = m && m.n === (step.array || []).length ? m.claws : restClaws((step.array || []).length);
    const S = scene(step, null, 1, from, opt);
    memo.set(canvas, { n: S.n, claws: S.claws.map((k) => ({ x: k.x, y: k.y, o: k.o })) });
    paint(canvas, S);
  }

  function animate(canvas, step, prev, opt) {
    opt = opt || {};
    if (!prev || !opt.duration) { draw(canvas, step, opt); return { cancel() {} }; }
    const m = memo.get(canvas), n = (step.array || []).length;
    const from = m && m.n === n ? m.claws : restClaws(n);
    const t0 = performance.now(), D = Math.max(120, opt.duration);
    let id = 0, stopped = false;
    const finish = () => { const S = scene(step, prev, 1, from, opt); memo.set(canvas, { n, claws: S.claws.map((k) => ({ x: k.x, y: k.y, o: k.o })) }); paint(canvas, S); };
    const frame = (now) => {
      if (stopped) return;
      const t = Math.min(1, (now - t0) / D);
      if (t >= 1) { finish(); if (opt.onDone) opt.onDone(); return; }
      paint(canvas, scene(step, prev, t, from, opt));
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return { cancel() { if (!stopped) { stopped = true; cancelAnimationFrame(id); finish(); } } };
  }

  global.RenderRobot = { draw, animate, badgeOf, geo, kit: { palette, rrect, seg, lerp, LW, LH } };   // kit: engine/robot-khoi.js dùng chung
})(window);
