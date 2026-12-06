// Act 4.4–4.6: the backward traversal question, the Eq 14–16 reveal (8×), Shared-KV atomics (Eq 17).
import {
  Clock, Stage, P, along, at, bez, clamp, col, cycle, dimTo, ink, intervals, mix, off, on, packet, ramp, sPath, tex, texW,
  vB, vD, vDk, vDv, vG, vIO, vT, type XY,
} from './kit';

/** Rectangular block riding a path. */
function rider(g:Stage, path:XY[], u:number, color:string, a:number, w=28, h=18) {
  if (a <= 0 || u <= 0 || u >= 1) return;
  const env = clamp(u/.08)*clamp((1-u)/.08)*a;
  const [x, y] = along(path, u);
  g.data([x-w/2, y-h/2, w, h], color, env, 6*env);
}
/** A looping stream of packets along `path`, starting on frame `start`. */
function stream(g:Stage, f:number, start:number, path:XY[], period:number, count:number, color:string, a:number,
    kind:'dot'|'block'='dot', r=7) {
  if (f < start || a <= 0) return;
  const env = clamp((f-start)/24)*a;
  for (let k = 0; k < count; k++) {
    const age = f-start-k*period/count;
    if (age < 0) continue;
    const u = cycle(age, period);
    if (kind === 'dot') packet(g, path, u, color, env, r);
    else rider(g, path, u, color, env);
  }
}
const line = (p0:XY, p1:XY, n=24):XY[] => Array.from({length:n+1}, (_, i) => [mix(p0[0], p1[0], i/n), mix(p0[1], p1[1], i/n)] as XY);

// ── 4.4 ─────────────────────────────────────────────────────────────────────
const LB = [250, 280, 420, 290] as const, RB = [1250, 280, 420, 290] as const;
export function question(g:Stage, b:Clock) {
  const f = b.frame, top = clamp(f/18);
  ink(g, 'Backward Traversal Order · 反向遍历顺序', 960, 84, 34, on(b, 'backward', 30), P.white);
  g.gradRect([120, 128, 1680, 46], P.blue, P.purple, {a:.5*top, line:P.lightCyan, st:1.5});
  ink(g, 'Global Memory (HBM) · 全局显存', 960, 151, 24, top, P.white);
  const boxes = on(b, 'gpu', 30);
  const lf = dimTo(1-on(b, 'kvouter', 40)+on(b, 'gq', 40), .32);
  const rf = dimTo(on(b, 'kvouter', 40), .42);
  // Left · Q-outer: the workgroup keeps all 128 query heads on chip.
  const [lx, ly, lw, lh] = LB;
  g.rect([lx, ly, lw, lh], P.white, 1.5, boxes*lf, true);
  ink(g, 'Workgroup · 工作组', lx+18, ly+22, 20, boxes*lf, P.gloss, 'left');
  for (let i = 0; i < 8; i++) {
    const a = ramp(f, at(b, 'g128')+5*i, 22)*lf;
    g.gradRect([lx+34, ly+44+25*i, 170, 19], P.cyan, P.green, {a, glow:4});
  }
  tex(g, `${vG} = 128`, lx+119, ly+262, 26, {a:on(b, 'g128', 24)*lf});
  const acc = ramp(f, at(b, 'accum'), 260);
  g.rect([lx+300, ly+44, 60, 194], P.gold, 1.5, on(b, 'accum', 24)*lf);
  g.gradRect([lx+304, ly+48+186*(1-acc), 52, 186*acc], P.gold, P.orange, {dir:'y', a:on(b, 'accum', 24)*lf, glow:8});
  tex(g, 'dQ', lx+330, ly+262, 26, {a:on(b, 'accum', 24)*lf, color:P.gold});
  // KV blocks stream in from HBM and past the query heads; dK, dV leave as global atomics.
  const kvLane = [...sPath([180, 176], [lx, ly+150], 18), ...line([lx, ly+150], [lx+230, ly+150], 10).slice(1)];
  g.path(kvLane, P.purple, 1.5, .35*on(b, 'streams', 30)*lf, false, true);
  stream(g, f, at(b, 'streams'), kvLane, 72, 3, P.purple, lf, 'block');
  const atomL = sPath([lx+330, ly], [760, 176], 18);
  g.path(atomL, P.coral, 1.5, .4*on(b, 'writes', 30)*lf, false, true);
  stream(g, f, at(b, 'writes'), atomL, 66, 2, P.coral, lf);
  ink(g, 'Q-outer · KV-inner', lx+lw/2, 612, 34, on(b, 'loops', 30)*lf, P.cyan);
  ink(g, 'Hold Queries · 外层固定查询', lx+lw/2, 652, 22, on(b, 'qouter', 30)*lf, P.gloss);
  const ld = (cue:string) => on(b, cue, 30)*lf;
  tex(g, 'dQ', lx+40, 712, 30, {a:ld('accum'), color:P.gold, align:'left'});
  ink(g, '片上累加 · On-Chip', lx+40+texW('dQ', 30)+20, 712, 24, ld('accum'), P.white, 'left');
  tex(g, 'dK,\\,dV', lx+40, 758, 30, {a:ld('atomics'), color:P.coral, align:'left'});
  ink(g, '全局原子写 · Atomics', lx+40+texW('dK,\\,dV', 30)+20, 758, 24, ld('atomics'), P.white, 'left');

  // Right · KV-outer: one 16-token block is held; Q and dO reload for every block.
  const [rx, ry, rw, rh] = RB;
  g.rect([rx, ry, rw, rh], P.white, 1.5, boxes*rf, true);
  ink(g, 'Workgroup · 工作组', rx+18, ry+22, 20, boxes*rf, P.gloss, 'left');
  const blk = on(b, 'blocks', 30);
  g.data([rx+230, ry+110, 120, 70], P.purple, blk*rf, 10);
  tex(g, `${vB} = 16`, rx+290, ry+262, 26, {a:blk*rf});
  const qLane = [...sPath([1180, 176], [rx, ry+145], 18), ...line([rx, ry+145], [rx+222, ry+145], 10).slice(1)];
  g.path(qLane, P.cyan, 1.5, .35*on(b, 'reloads', 30)*rf, false, true);
  stream(g, f, at(b, 'reloads'), qLane, 60, 6, P.cyan, rf, 'dot', 8);
  const atomR = sPath([rx+330, ry], [1760, 176], 18);
  g.path(atomR, P.coral, 1.5, .4*on(b, 'updates', 30)*rf, false, true);
  stream(g, f, at(b, 'updates'), atomR, 54, 4, P.coral, rf);
  ink(g, 'KV-outer · Q-inner', rx+rw/2, 612, 34, on(b, 'loops', 30)*rf, P.magenta);
  ink(g, 'Hold a KV Block · 外层固定 KV 块', rx+rw/2, 652, 22, on(b, 'kvouter', 30)*rf, P.gloss);
  const rd = (cue:string) => on(b, cue, 30)*rf;
  tex(g, 'Q,\\,dO', rx+40, 712, 30, {a:rd('reloads'), color:P.cyan, align:'left'});
  ink(g, '每块重读 · Reload per Block', rx+40+texW('Q,\\,dO', 30)+20, 712, 24, rd('reloads'), P.white, 'left');
  tex(g, 'dQ', rx+40, 758, 30, {a:rd('updates'), color:P.coral, align:'left'});
  ink(g, '全局原子写 · Atomics', rx+40+texW('dQ', 30)+20, 758, 24, rd('updates'), P.white, 'left');

  // Centre: the balance point and the question (clear of the countdown below y = 765).
  const hot = (cue:string) => mix(.55, 1, on(b, cue, 30));
  ink(g, 'vs', 960, 425, 40, boxes, P.gloss);
  tex(g, `${vG} = 128`, 960, 500, 40, {a:on(b, 'g128', 24)*hot('gq'), glow:10*on(b, 'gq', 30)});
  tex(g, `${vB} = 16`, 960, 560, 40, {a:on(b, 'blocks', 24)*hot('bk'), glow:10*on(b, 'bk', 30)});
  tex(g, '\\frac{\\text{read}_{\\,\\text{KV-outer}}}{\\text{read}_{\\,\\text{Q-outer}}} = \\;?', 960, 668, 38,
    {a:on(b, 'inner', 16), write:on(b, 'inner', 48), color:P.gold, glow:12*on(b, 'wrong', 30)});
}

// ── 4.5 ─────────────────────────────────────────────────────────────────────
const QX = 200, UNIT = 150;
export function reveal(g:Stage, b:Clock) {
  const f = b.frame, L = 150;
  const put = clamp(f/18);
  const accent = (y:number, c:string, a:number) => g.data([L-26, y-24, 6, 48], c, put*mix(.4, 1, a));
  // T = k·B_k.
  const tA = on(b, 'let', 16);
  tex(g, `${vT} = k\\,${vB}`, L, 100, 40, {align:'left', a:tA, write:on(b, 'let', 40)});
  ink(g, '每个查询选中的总词元数 · Selected Tokens', L+texW(`${vT} = k\\,${vB}`, 40)+24, 100, 24, tA, P.gloss, 'left');
  // Eq 14: Q-outer reads do not depend on B_k.
  const e14 = on(b, 'eq14', 16);
  accent(196, P.cyan, e14);
  ink(g, 'Eq 14', L-40, 196, 22, put, P.gloss, 'right');
  const q14 = `${vIO}^{\\text{Q-outer}}_{\\text{read}\\,K,V} = 2\\,H_{kv}\\,N\\,${vT}\\,${vD}`;
  tex(g, q14, L, 196, 42, {align:'left', a:e14, write:on(b, 'eq14', 48)});
  const dp = on(b, 'depend', 30), dx = L+texW(q14, 42)+44;
  ink(g, '与', dx, 196, 26, dp, P.green, 'left');
  tex(g, vB, dx+46, 196, 32, {a:dp, align:'left'});
  ink(g, '完全无关 · Independent', dx+46+texW(vB, 32)+22, 196, 26, dp, P.green, 'left');
  // Eq 15: KV-outer reloads Q, dO and updates dQ once per block → T / B_k.
  const e15 = on(b, 'eq15', 16);
  accent(300, P.magenta, e15);
  ink(g, 'Eq 15', L-40, 300, 22, put, P.gloss, 'right');
  const tb = `\\frac{${vT}}{${vB}}`;
  const k15 = `${vIO}^{\\text{KV-outer}}_{\\text{read}\\,Q,dO} = 2\\,H_{q}\\,N\\,${tb}\\,${vD}`;
  tex(g, k15, L, 300, 42, {align:'left', a:e15, write:on(b, 'eq15', 48), glow:10*on(b, 'scaling', 30)*off(b, 'dividing', 30)});
  tex(g, `+\\;\\text{atomic } dQ \\propto ${tb}`, L+texW(k15, 42)+30, 300, 36,
    {align:'left', a:on(b, 'atomically', 16), write:on(b, 'atomically', 40)});
  // Eq 16: the ratio, then the numbers.
  const e16 = on(b, 'eq16', 16);
  const r16 = `\\frac{${vIO}^{\\text{KV-outer}}_{\\text{read}\\,Q,dO}}{${vIO}^{\\text{Q-outer}}_{\\text{read}\\,K,V}} = \\frac{${vG}}{${vB}}`;
  const n16 = `= \\frac{128}{16} = ${col(P.gold, '8\\times')}`;
  const w1 = texW(r16, 50), w2 = texW(n16, 50), x16 = 960-(w1+18+w2)/2;
  ink(g, 'Eq 16', x16-24, 470, 22, e16, P.gloss, 'right');
  tex(g, r16, x16, 470, 50, {align:'left', a:e16, write:on(b, 'eq16', 56)});
  tex(g, n16, x16+w1+18, 470, 50, {align:'left', a:on(b, 'n128', 16), write:on(b, 'n128', 48), glow:14*on(b, 'full', 30)});
  // Part-3 traffic bars: the KV-outer bar stretches as B_k shrinks, until it is 8 Q-outer units long.
  const lb = mix(7, 4, ramp(f, at(b, 'scaling'), 170)), ratio = 2**(7-lb);
  const qa = on(b, 'eq14', 30), ka = on(b, 'eq15', 30);
  g.line([QX, 760, QX+8*UNIT+30, 760], P.axis, 1.5, put, false, true);
  intervals(g, [QX, 590, UNIT, 40], 1, qa, {base:1, c1:P.cyan, c2:P.green});
  ink(g, 'Q-outer', QX-16, 610, 26, qa, P.cyan, 'right');
  g.gradRect([QX, 700, UNIT*ratio, 40], P.coral, P.magenta, {a:ka, glow:8*on(b, 'full', 30)});
  for (let k = 1; k < 8; k++) if (k < ratio-.02) g.line([QX+k*UNIT, 700, QX+k*UNIT, 740], P.white, 1.5, ka*clamp(ratio-k));
  ink(g, 'KV-outer', QX-16, 720, 26, ka, P.magenta, 'right');
  const kk = 8*ramp(f, at(b, 'ratio'), 250);
  for (let j = 0; j < 8; j++) {
    const lj = clamp(kk-j);
    if (lj <= 0) continue;
    g.zoomRibbon([QX, QX+UNIT, 630], [QX+j*UNIT, QX+(j+1)*UNIT, 700], P.lightCyan,
      {fill2:P.cyan, line:P.white, st:1.2, a:.55*lj, fillAlpha:.12, t:lj});
    ink(g, String(j+1)+'×', QX+(j+.5)*UNIT, 720, 22, lj, P.white, 'center', 'number');
  }
  tex(g, '8\\times', QX+8*UNIT+30, 720, 48, {align:'left', a:on(b, 'full', 16), write:on(b, 'full', 40), color:P.gold, glow:14});
  // B_k slider (log₂ scale, 128 → 16).
  const sl = on(b, 'kvouter', 30), SX0 = 1500, SX1 = 1780, SY = 616;
  g.line([SX0, SY, SX1, SY], P.white, 2.5, sl, false, true);
  [128, 64, 32, 16].forEach((v, i) => {
    const x = mix(SX0, SX1, i/3);
    g.line([x, SY-10, x, SY+10], P.white, 1.5, sl);
    ink(g, String(v), x, SY+38, 22, sl, v === 16 ? P.purple : P.gloss, 'center', 'number');
  });
  const kx = mix(SX0, SX1, (7-lb)/3);
  g.dot(kx, SY, 11, P.purple, sl, true, 10);
  tex(g, `${vB} =`, SX0, SY-46, 32, {a:sl, align:'left'});
  ink(g, String(Math.round(2**lb)), SX0+texW(`${vB} =`, 32)+20, SY-46, 32, sl, P.purple, 'left', 'number');
  tex(g, `\\propto 1/${vB}`, QX, 800, 34, {align:'left', a:on(b, 'scaling', 24), color:P.coral});
  ink(g, '随块缩小反比暴涨 · Grows as Blocks Shrink', QX+texW(`\\propto 1/${vB}`, 34)+20, 800, 24, on(b, 'scaling', 30), P.coral, 'left');
  // Q-outer packs scattered small blocks into one large MMA tile.
  const pk = on(b, 'packs', 30);
  if (pk > 0) {
    const TX = 1500, TY = 780, TW = 280, TH = 84;
    ink(g, 'Large MMA Tile · 大瓦片', TX-20, TY+TH/2, 22, pk, P.green, 'right');
    g.rect([TX, TY, TW, TH], P.green, 2, pk, true, false, 10);
    for (let i = 0; i < 4; i++) {
      const t = ramp(f, at(b, 'packs')+12*i, 60);
      const p0:XY = [QX+(1.5+2*i)*UNIT, 720], p1:XY = [TX+TW/2, TY+10.5+21*i];
      const [x, y] = bez(p0, [p0[0], p0[1]+120], [p1[0]-260, p1[1]], p1, t);
      g.gradRect([x-mix(30, TW/2-4, t), y-8, mix(60, TW-8, t), 16], P.purple, P.cyan, {a:pk, glow:6});
    }
  }
}

// ── 4.6 ─────────────────────────────────────────────────────────────────────
const AX = 300, AL = 280;
export function atomics(g:Stage, b:Clock) {
  const f = b.frame;
  // Bars: inner-loop K/V reads vs FP32 dK, dV atomics (4×), later split d_k | d_v and cut to d_k.
  const rd = clamp(f/18), grow = ramp(f, at(b, 'eq14'), 70);
  g.gradRect([AX, 150, AL, 40], P.cyan, P.blue, {a:rd});
  ink(g, 'K/V Read · 内循环读', AX-16, 170, 24, rd, P.cyan, 'right');
  ink(g, 'FP32 Atomics · 原子写', AX-16, 250, 24, rd, P.coral, 'right');
  const split = on(b, 'traffic', 40), dn = ramp(f, at(b, 'down'), 90);
  const W4 = 4*AL, WK = W4*256/448, WV = W4-WK;
  g.gradRect([AX, 230, W4*grow, 40], P.coral, P.magenta, {a:rd*(1-split), glow:6});
  for (let k = 1; k < 4; k++) g.line([AX+k*AL, 230, AX+k*AL, 270], P.white, 1.5, rd*clamp(grow*4-k)*(1-split));
  g.gradRect([AX, 230, WK, 40], P.green, P.cyan, {a:split, glow:10*dn});
  g.gradRect([AX+WK, 230, WV*(1-dn), 40], P.magenta, P.coral, {a:split*(1-.3*dn)});
  // Labels inside the bright bars use black ink for contrast.
  tex(g, 'd_{k} = 256', AX+WK/2, 250, 26, {a:split, color:P.bg});
  tex(g, 'd_{v} = 192', AX+WK+WV/2, 250, 26, {a:split*(1-on(b, 'down', 30)), color:P.bg});
  tex(g, '4\\times', AX+W4+24, 250, 44, {align:'left', a:on(b, 'four', 16)*(1-split), write:on(b, 'four', 36), color:P.gold, glow:10});
  tex(g, '57.1\\%', AX+WK+24, 250, 44, {align:'left', a:on(b, 'p571', 16), write:on(b, 'p571', 36), color:P.gold, glow:12});
  tex(g, `8\\,H_{kv}\\,N\\,${vT}\\,${vD}`, AX+W4, 308, 32, {align:'right', a:on(b, 'eq14', 16)*(1-split), write:on(b, 'eq14', 48)});
  // Merge diagram: three concurrent query tiles push dK and dV toward global memory.
  const md = clamp(f/18), merged = on(b, 'atomic', 50), lit = on(b, 'chip', 40);
  const NX = 900, NY = 510, SKX = 1500;
  ink(g, 'Query Tiles · 查询瓦片', 250, 368, 22, md, P.gloss);
  [422, 510, 598].forEach((cy, i) => {
    g.rect([200, cy-22, 100, 44], P.cyan, 2, md, true);
    tex(g, `Q_{${i+1}}`, 250, cy, 26, {a:md, color:P.cyan});
    for (const [dy, c] of [[-7, P.coral], [7, P.magenta]] as const) {
      const p0:XY = [300, cy+dy], p1:XY = [NX-46, NY+dy];
      const pts = Array.from({length:21}, (_, k) => bez(p0, [560, cy+dy], [700, NY+dy], p1, k/20));
      g.path(pts, c, 2, .45*md, false);
      stream_(g, f, at(b, 'concurrent')+10*i, pts, 80, 2, c, md);
    }
  });
  g.path(arcPts(NX, NY, 44), P.gold, 3, md*mix(.4, 1, lit), true, false, 16*lit);
  tex(g, '+', NX, NY, 40, {a:lit, color:P.gold});
  ink(g, 'On-Chip Merge · 片上合并', NX, 590, 26, lit, P.gold);
  const tA = on(b, 'tensor', 30);
  tex(g, 'K \\equiv V', NX, 410, 34, {a:on(b, 'because', 16)*1, write:on(b, 'because', 40), color:P.lightCyan});
  ink(g, 'Shared Tensor · 共享张量', NX, 362, 22, tA, P.lightCyan);
  // Out of the node: two atomic streams before the merge, one after.
  const outK = Array.from({length:21}, (_, k) => bez([NX+44, NY-8], [1150, NY-8], [1250, 460], [SKX, 460], k/20));
  const outV = Array.from({length:21}, (_, k) => bez([NX+44, NY+8], [1150, NY+8], [1250, 560], [SKX, 560], k/20));
  const outM = Array.from({length:21}, (_, k) => bez([NX+44, NY], [1150, NY], [1250, 510], [SKX, 510], k/20));
  g.path(outK, P.coral, 2, .5*md*(1-merged));
  g.path(outV, P.magenta, 2, .5*md*(1-merged));
  g.path(outM, P.green, 3, .7*merged, false, false, 8);
  stream_(g, f, at(b, 'concurrent')+30, outK, 70, 3, P.coral, md*(1-merged));
  stream_(g, f, at(b, 'concurrent')+30, outV, 70, 3, P.magenta, md*(1-merged));
  stream_(g, f, at(b, 'atomic'), outM, 70, 3, P.green, merged, 10);
  g.rect([SKX, 420, 280, 180], P.lightCyan, 1.5, md, true);
  tex(g, 'dK', SKX+140, 460, 30, {a:md*(1-merged), color:P.coral});
  tex(g, 'dV', SKX+140, 560, 30, {a:md*(1-merged), color:P.magenta});
  tex(g, 'dK + dV', SKX+140, 510, 32, {a:merged, color:P.green, glow:8});
  ink(g, 'Global Atomic · 全局原子累加', SKX+140, 630, 22, md, P.gloss);
  // Eq 17 and the exact cut.
  const e17 = on(b, 'eq17', 16);
  ink(g, 'Eq 17', 190, 712, 22, e17, P.gloss, 'right');
  const lhs = `8\\,H_{kv}\\,N\\,${vT}\\,(${vDk}+${vDv})`;
  tex(g, lhs, 214, 712, 40, {align:'left', a:e17, write:on(b, 'eq17', 48)});
  tex(g, `\\longrightarrow\\; 8\\,H_{kv}\\,N\\,${vT}\\,${vDk}`, 214+texW(lhs, 40)+20, 712, 40,
    {align:'left', a:on(b, 'down', 16), write:on(b, 'down', 48), glow:8*on(b, 'shrinking', 30)});
  const fr = `\\frac{${vDk}}{${vDk}+${vDv}} = \\frac{256}{448} \\approx ${col(P.gold, '57.1\\%')}`;
  tex(g, fr, 214, 820, 44, {align:'left', a:on(b, 'shrinking', 16), write:on(b, 'shrinking', 56), glow:12*on(b, 'p571', 30)});
  ink(g, '−42.9% 原子争用 · Atomic Contention', 1780, 820, 28, on(b, 'p571', 30), P.coral, 'right');
}
function stream_(g:Stage, f:number, start:number, path:XY[], period:number, count:number, color:string, a:number, r=7) {
  stream(g, f, start, path, period, count, color, a, 'dot', r);
}
function arcPts(cx:number, cy:number, r:number):XY[] {
  return Array.from({length:61}, (_, i) => [cx+r*Math.cos(i/60*2*Math.PI), cy+r*Math.sin(i/60*2*Math.PI)] as XY);
}
