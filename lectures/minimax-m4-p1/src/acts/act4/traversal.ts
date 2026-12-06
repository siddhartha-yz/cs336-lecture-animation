// Act 4.4–4.6: Pure 3Blue1Brown Backward Traversal Question, Eq 14–16 (8× Reveal), Shared-KV Atomics (Eq 17).
import {
  Clock, Stage, P, along, arc, at, bez, braceV, clamp, col, cycle, dimTo, ink, matte, mix, on, packet, ramp, sPath,
  surround, tex, texW, vB, vD, vDk, vDv, vG, vIO, vT, type XY,
} from './kit';

/** Matte rectangular block riding a path (zero glow). */
function rider(g:Stage, path:XY[], u:number, color:string, a:number, w=26, h=16) {
  if (a <= .002 || u <= 0 || u >= 1) return;
  const env = clamp(u/.08)*clamp((1-u)/.08)*a;
  const [x, y] = along(path, u);
  matte(g, [x-w/2, y-h/2, w, h], color, env, {fillAlpha:.9, line:P.white, st:1, main:false});
}
/** A looping stream of matte packets along `path`, starting on frame `start`. */
function stream(g:Stage, f:number, start:number, path:XY[], period:number, count:number, color:string, a:number,
    kind:'dot'|'block'='dot', r=6) {
  if (f < start || a <= .002) return;
  const env = clamp((f-start)/24)*a;
  for (let k = 0; k < count; k++) {
    const age = f-start-k*period/count;
    if (age < 0) continue;
    const u = cycle(age, period);
    if (kind === 'dot') packet(g, path, u, color, env, r);
    else rider(g, path, u, color, env);
  }
}
const segPts = (p0:XY, p1:XY, n=24):XY[] =>
  Array.from({length:n+1}, (_, i) => [mix(p0[0], p1[0], i/n), mix(p0[1], p1[1], i/n)] as XY);

// ── 4.4 (Question Scene: keep (960, 831..843) & y = 760..890 completely clear!) ──
const LB = [220, 224, 420, 276] as const, RB = [1280, 224, 420, 276] as const;
export function question(g:Stage, b:Clock) {
  const f = b.frame, top = clamp(f/18);

  // Quiet HBM horizontal memory bus rail at top (no slide title, no filled gradient bar).
  g.line([180, 118, 1740, 118], P.axis, 1.8, .75*top, false, true);
  ink(g, 'Global Memory (HBM) · 全局显存', 960, 86, 24, top, P.gloss);

  const boxes = on(b, 'gpu', 30);
  // Spotlight dimming: Q-outer shines first, then KV-outer shines, then both balance for the question.
  const lf = dimTo(1-on(b, 'kvouter', 36)+on(b, 'gq', 36), .26);
  const rf = dimTo(on(b, 'kvouter', 36), .26);

  // Left · Q-outer / KV-inner: holds 128 query heads on chip, streams small KV blocks inside.
  const [lx, ly, lw, lh] = LB;
  g.rect([lx, ly, lw, lh], P.white, 1.5, boxes*lf, true);
  ink(g, 'Workgroup · 工作组', lx+16, ly+22, 20, boxes*lf, P.gloss, 'left');
  for (let i = 0; i < 8; i++) {
    const a = ramp(f, at(b, 'g128')+5*i, 22)*lf;
    matte(g, [lx+32, ly+44+24*i, 168, 18], P.cyan, a, {fillAlpha:.86, line:P.white, st:1});
  }
  tex(g, `${vG} = 128`, lx+116, ly+254, 24, {a:on(b, 'g128', 24)*lf});

  const acc = ramp(f, at(b, 'accum'), 240);
  g.rect([lx+304, ly+44, 56, 188], P.gold, 1.5, on(b, 'accum', 24)*lf);
  matte(g, [lx+307, ly+47+182*(1-acc), 50, 182*acc], P.gold, on(b, 'accum', 24)*lf, {fillAlpha:.86, line:P.white, st:1, main:false});
  tex(g, 'dQ', lx+332, ly+254, 24, {a:on(b, 'accum', 24)*lf, color:P.gold});

  const kvLane = [...sPath([280, 120], [lx, ly+142], 18), ...segPts([lx, ly+142], [lx+224, ly+142], 10).slice(1)];
  g.path(kvLane, P.purple, 1.5, .4*on(b, 'streams', 30)*lf, false, true);
  stream(g, f, at(b, 'streams'), kvLane, 72, 3, P.purple, lf, 'block');
  const atomL = sPath([lx+332, ly], [720, 120], 18);
  g.path(atomL, P.coral, 1.5, .42*on(b, 'writes', 30)*lf, false, true);
  stream(g, f, at(b, 'writes'), atomL, 68, 2, P.coral, lf);

  ink(g, 'Q-outer · KV-inner', lx+lw/2, 542, 32, on(b, 'loops', 30)*lf, P.cyan);
  ink(g, 'Hold Queries · 外层固定查询', lx+lw/2, 582, 22, on(b, 'qouter', 30)*lf, P.gloss);
  const ld = (cue:string) => on(b, cue, 30)*lf;
  tex(g, 'dQ', lx+42, 640, 28, {a:ld('accum'), color:P.gold, align:'left'});
  ink(g, '片上累加 · On-Chip', lx+42+texW('dQ', 28)+18, 640, 22, ld('accum'), P.white, 'left');
  tex(g, 'dK,\\,dV', lx+42, 686, 28, {a:ld('atomics'), color:P.coral, align:'left'});
  ink(g, '全局原子写 · Atomics', lx+42+texW('dK,\\,dV', 28)+18, 686, 22, ld('atomics'), P.white, 'left');

  // Right · KV-outer / Q-inner: holds 1 logical 16-token block, repeatedly reloads Q & dO.
  const [rx, ry, rw, rh] = RB;
  g.rect([rx, ry, rw, rh], P.white, 1.5, boxes*rf, true);
  ink(g, 'Workgroup · 工作组', rx+16, ry+22, 20, boxes*rf, P.gloss, 'left');
  const blk = on(b, 'blocks', 30);
  matte(g, [rx+230, ry+104, 124, 68], P.purple, blk*rf, {fillAlpha:.88, line:P.white, st:1.25});
  tex(g, `${vB} = 16`, rx+292, ry+254, 24, {a:blk*rf});

  const qLane = [...sPath([1220, 120], [rx, ry+138], 18), ...segPts([rx, ry+138], [rx+222, ry+138], 10).slice(1)];
  g.path(qLane, P.cyan, 1.5, .42*on(b, 'reloads', 30)*rf, false, true);
  stream(g, f, at(b, 'reloads'), qLane, 56, 7, P.cyan, rf, 'dot', 6.5);
  const atomR = sPath([rx+332, ry], [1680, 120], 18);
  g.path(atomR, P.coral, 1.5, .42*on(b, 'updates', 30)*rf, false, true);
  stream(g, f, at(b, 'updates'), atomR, 52, 4, P.coral, rf);

  ink(g, 'KV-outer · Q-inner', rx+rw/2, 542, 32, on(b, 'loops', 30)*rf, P.magenta);
  ink(g, 'Hold 1 KV Block · 外层固定 KV 块', rx+rw/2, 582, 22, on(b, 'kvouter', 30)*rf, P.gloss);
  const rd = (cue:string) => on(b, cue, 30)*rf;
  tex(g, 'Q,\\,dO', rx+42, 640, 28, {a:rd('reloads'), color:P.cyan, align:'left'});
  ink(g, '每块重读 · Reload per Block', rx+42+texW('Q,\\,dO', 28)+18, 640, 22, rd('reloads'), P.white, 'left');
  tex(g, 'dQ', rx+42, 686, 28, {a:rd('updates'), color:P.coral, align:'left'});
  ink(g, '全局原子写 · Atomics', rx+42+texW('dQ', 28)+18, 686, 22, rd('updates'), P.white, 'left');

  // Center floating parameters & question (all strictly above y = 730 so (960, 831) countdown is spaciously clear!).
  const hot = (cue:string) => mix(.55, 1, on(b, cue, 30));
  ink(g, 'vs', 960, 316, 36, boxes, P.gloss);
  tex(g, `${vG} = 128`, 960, 396, 38, {a:on(b, 'g128', 24)*hot('gq')});
  tex(g, `${vB} = 16`, 960, 456, 38, {a:on(b, 'blocks', 24)*hot('bk')});

  const qLatex = '\\frac{\\text{read}_{\\,\\text{KV-outer}}}{\\text{read}_{\\,\\text{Q-outer}}} = \\;?';
  const qw = texW(qLatex, 38), qIn = on(b, 'inner', 16), qHi = on(b, 'wrong', 30);
  tex(g, qLatex, 960, 668, 38, {a:qIn, write:on(b, 'inner', 48), color:P.gold});
  surround(g, [960-qw/2-22, 616, qw+44, 104], P.gold, qHi, 1.6);
}

// ── 4.5: Eq 14–16 Blackboard Algebra + Matte 1× vs 8× Bar Expansion ─────────
const QX = 220, UNIT = 140;
export function reveal(g:Stage, b:Clock) {
  const f = b.frame, L = 176, put = clamp(f/18);

  // Top floating definitions & Eq 14–15 tied by a crisp vertical Manim curly brace.
  const tA = on(b, 'let', 16);
  tex(g, `${vT} = k\\,${vB}`, L, 92, 38, {align:'left', a:tA, write:on(b, 'let', 40)});
  ink(g, '每个查询选中的总词元数 · Selected Tokens', L+texW(`${vT} = k\\,${vB}`, 38)+22, 92, 22, tA, P.gloss, 'left');

  const e14 = on(b, 'eq14', 16), e15 = on(b, 'eq15', 16);
  braceV(g, L-24, 152, 326, -1, P.axis, put*mix(.35, .85, e14), 14, 1.5, true);

  ink(g, 'Eq 14', L-48, 186, 18, put*.65, P.gloss, 'right', 'source');
  const q14 = `${vIO}^{\\text{Q-outer}}_{\\text{read}\\,K,V} = 2\\,H_{kv}\\,N\\,${vT}\\,${vD}`;
  tex(g, q14, L, 186, 40, {align:'left', a:e14, write:on(b, 'eq14', 48)});
  const dp = on(b, 'depend', 30), dx = L+texW(q14, 40)+36;
  ink(g, '与', dx, 186, 24, dp, P.green, 'left');
  tex(g, vB, dx+40, 186, 30, {a:dp, align:'left'});
  ink(g, '完全无关 · Independent', dx+40+texW(vB, 30)+18, 186, 24, dp, P.green, 'left');

  ink(g, 'Eq 15', L-48, 290, 18, put*.65, P.gloss, 'right', 'source');
  const tb = `\\frac{${vT}}{${vB}}`;
  const k15 = `${vIO}^{\\text{KV-outer}}_{\\text{read}\\,Q,dO} = 2\\,H_{q}\\,N\\,${tb}\\,${vD}`;
  tex(g, k15, L, 290, 40, {align:'left', a:e15, write:on(b, 'eq15', 48)});
  tex(g, `+\\;\\text{atomic } dQ \\propto ${tb}`, L+texW(k15, 40)+24, 290, 34,
    {align:'left', a:on(b, 'atomically', 16), write:on(b, 'atomically', 40)});

  // Eq 16 hero ratio floating cleanly in the center with a razor-thin gold SurroundingRectangle on 8×.
  const e16 = on(b, 'eq16', 16), fullA = on(b, 'full', 30);
  const r16 = `\\frac{${vIO}^{\\text{KV-outer}}_{\\text{read}\\,Q,dO}}{${vIO}^{\\text{Q-outer}}_{\\text{read}\\,K,V}} = \\frac{${vG}}{${vB}}`;
  const n16 = `= \\frac{128}{16} =`;
  const r8x = col(P.gold, '8\\times');
  const w1 = texW(r16, 48), w2 = texW(n16, 48), w3 = texW(r8x, 54);
  const x16 = 960-(w1+18+w2+18+w3)/2;
  ink(g, 'Eq 16', x16-26, 444, 18, e16*.65, P.gloss, 'right', 'source');
  tex(g, r16, x16, 444, 48, {align:'left', a:e16, write:on(b, 'eq16', 54)});
  tex(g, n16, x16+w1+18, 444, 48, {align:'left', a:on(b, 'n128', 16), write:on(b, 'n128', 42)});
  const x8 = x16+w1+18+w2+18;
  tex(g, r8x, x8, 444, 54, {align:'left', a:on(b, 'full', 16), write:on(b, 'full', 36)});
  surround(g, [x8-14, 404, w3+28, 78], P.gold, fullA, 1.6);

  // Lower matte bar comparison: 1× Q-outer vs 8× KV-outer stretching smoothly as B_k drops 128 → 16.
  const lb = mix(7, 4, ramp(f, at(b, 'scaling'), 165)), ratio = 2**(7-lb);
  const qa = on(b, 'eq14', 30), ka = on(b, 'eq15', 30);
  g.line([QX, 742, QX+8*UNIT+20, 742], P.axis, 1.4, put, false, true);
  for (let k = 0; k <= 8; k++) g.line([QX+k*UNIT, 560, QX+k*UNIT, 742], P.axis, .9, .22*put);

  matte(g, [QX, 574, UNIT, 42], P.cyan, qa, {fillAlpha:.86, line:P.white, st:1.25});
  ink(g, 'Q-outer', QX-18, 595, 24, qa, P.cyan, 'right');

  // 8× matte bar drawn in crisp 1× units with 1.25px white borders (zero gradients).
  matte(g, [QX, 678, UNIT*ratio, 42], P.coral, ka, {fillAlpha:.86, line:P.white, st:1.25});
  for (let k = 1; k < 8; k++) {
    if (k < ratio-.02) g.line([QX+k*UNIT, 678, QX+k*UNIT, 720], P.white, 1.25, ka*clamp(ratio-k));
  }
  ink(g, 'KV-outer', QX-18, 699, 24, ka, P.coral, 'right');

  // Delicate matte zoomRibbon fans connecting the single 1× Q-outer load onto all 8 KV-outer repeats.
  const kk = 8*ramp(f, at(b, 'ratio'), 240);
  for (let j = 0; j < 8; j++) {
    const lj = clamp(kk-j);
    if (lj <= .002) continue;
    g.zoomRibbon([QX, QX+UNIT, 616], [QX+j*UNIT, QX+(j+1)*UNIT, 678], P.lightCyan,
      {line:P.white, st:1, a:.45*lj, fillAlpha:.07, t:lj});
    ink(g, String(j+1)+'×', QX+(j+.5)*UNIT, 699, 20, lj, P.bg, 'center', 'number', 700);
  }
  tex(g, '8\\times', QX+8*UNIT+24, 699, 44, {align:'left', a:on(b, 'full', 16), write:on(b, 'full', 38), color:P.gold});

  // Clean B_k log₂ slider on the right (128 → 64 → 32 → 16).
  const sl = on(b, 'kvouter', 30), SX0 = 1480, SX1 = 1760, SY = 602;
  g.line([SX0, SY, SX1, SY], P.white, 2, sl, false, true);
  [128, 64, 32, 16].forEach((v, i) => {
    const x = mix(SX0, SX1, i/3);
    g.line([x, SY-8, x, SY+8], P.white, 1.4, sl);
    ink(g, String(v), x, SY+34, 20, sl, v === 16 ? P.purple : P.gloss, 'center', 'number');
  });
  const kx = mix(SX0, SX1, (7-lb)/3);
  g.dot(kx, SY, 9, P.purple, sl, true);
  g.dot(kx, SY, 3.5, P.white, sl);
  tex(g, `${vB} =`, SX0, SY-42, 30, {a:sl, align:'left'});
  ink(g, String(Math.round(2**lb)), SX0+texW(`${vB} =`, 30)+16, SY-42, 30, sl, P.purple, 'left', 'number');

  tex(g, `\\propto 1/${vB}`, QX, 792, 32, {align:'left', a:on(b, 'scaling', 24), color:P.coral});
  ink(g, '随块缩小反比暴涨 · Grows as Blocks Shrink', QX+texW(`\\propto 1/${vB}`, 32)+18, 792, 22, on(b, 'scaling', 30), P.coral, 'left');

  // Bottom-right: Q-outer packs scattered small blocks into one crisp matte green MMA tile.
  const pk = on(b, 'packs', 30);
  if (pk > .002) {
    const TX = 1480, TY = 766, TW = 280, TH = 80;
    ink(g, 'Large MMA Tile · 大瓦片', TX-20, TY+TH/2, 22, pk, P.green, 'right');
    g.rect([TX, TY, TW, TH], P.green, 1.8, pk, true);
    for (let i = 0; i < 4; i++) {
      const t = ramp(f, at(b, 'packs')+12*i, 60);
      const p0:XY = [QX+(1.5+2*i)*UNIT, 699], p1:XY = [TX+TW/2, TY+10+20*i];
      const [x, y] = bez(p0, [p0[0], p0[1]+100], [p1[0]-220, p1[1]], p1, t);
      const bw = mix(54, TW-6, t);
      matte(g, [x-bw/2, y-7.5, bw, 15], P.green, pk, {fillAlpha:.86, line:P.white, st:1, main:false});
    }
  }
}

// ── 4.6: Shared-KV On-Chip Gradient Merge & Eq 17 (57.1% Atomic Cut) ────────
const AX = 310, AL = 270;
export function atomics(g:Stage, b:Clock) {
  const f = b.frame, rd = clamp(f/18), grow = ramp(f, at(b, 'eq14'), 68);

  // Upper matte bar comparison: 1× K/V Read vs 4× FP32 Atomics → splits into d_k (57.1%) | d_v (42.9%) → d_v peels away!
  for (let k = 0; k <= 4; k++) g.line([AX+k*AL, 118, AX+k*AL, 286], P.axis, 1, .24*rd);
  g.line([AX, 118, AX, 286], P.white, 1.8, rd, false, true);

  matte(g, [AX, 134, AL, 42], P.cyan, rd, {fillAlpha:.88, line:P.white, st:1.25});
  ink(g, 'K/V Read · 内循环读', AX-18, 155, 22, rd, P.cyan, 'right');
  ink(g, 'FP32 Atomics · 原子写', AX-18, 236, 22, rd, P.coral, 'right');

  const split = on(b, 'traffic', 38), dn = ramp(f, at(b, 'down'), 85);
  const W4 = 4*AL, WK = W4*256/448, WV = W4-WK;

  // Before split: 4× coral bar with 1× white dividers.
  matte(g, [AX, 215, W4*grow, 42], P.coral, rd*(1-split), {fillAlpha:.86, line:P.white, st:1.25});
  for (let k = 1; k < 4; k++) g.line([AX+k*AL, 215, AX+k*AL, 257], P.white, 1.25, rd*clamp(grow*4-k)*(1-split));

  // After split: matte green d_k = 256 stays solid while matte magenta d_v = 192 shrinks away leaving a dashed ghost!
  matte(g, [AX, 215, WK, 42], P.green, split, {fillAlpha:.88, line:P.white, st:1.25});
  g.rect([AX+WK, 215, WV, 42], P.axis, 1.3, split*dn*.55, false, true);
  if (1-dn > .005) matte(g, [AX+WK, 215, WV*(1-dn), 42], P.magenta, split*(1-.2*dn), {fillAlpha:.84, line:P.white, st:1.25});

  tex(g, 'd_{k} = 256', AX+WK/2, 236, 24, {a:split, color:P.bg});
  tex(g, 'd_{v} = 192', AX+WK+WV/2, 236, 24, {a:split*(1-on(b, 'down', 28)), color:P.bg});
  tex(g, '4\\times', AX+W4+22, 236, 42, {align:'left', a:on(b, 'four', 16)*(1-split), write:on(b, 'four', 36), color:P.gold});
  tex(g, '57.1\\%', AX+WK+22, 236, 42, {align:'left', a:on(b, 'p571', 16), write:on(b, 'p571', 36), color:P.gold});
  tex(g, `8\\,H_{kv}\\,N\\,${vT}\\,${vD}`, AX+W4, 300, 30, {align:'right', a:on(b, 'eq14', 16)*(1-split), write:on(b, 'eq14', 46)});

  // Middle apparatus: 3 concurrent query tiles merge dK + dV on chip into ONE shared atomic stream.
  const merged = on(b, 'atomic', 48), lit = on(b, 'chip', 38);
  const NX = 900, NY = 500, SKX = 1490;
  ink(g, 'Query Tiles · 查询瓦片', 250, 362, 22, rd, P.gloss);
  [414, 500, 586].forEach((cy, i) => {
    g.rect([200, cy-21, 100, 42], P.cyan, 1.6, rd, true);
    tex(g, `Q_{${i+1}}`, 250, cy, 24, {a:rd, color:P.cyan});
    for (const [dy, c] of [[-7, P.coral], [7, P.magenta]] as const) {
      const p0:XY = [300, cy+dy], p1:XY = [NX-44, NY+dy];
      const pts = Array.from({length:21}, (_, k) => bez(p0, [560, cy+dy], [700, NY+dy], p1, k/20));
      g.path(pts, c, 1.8, .48*rd);
      stream(g, f, at(b, 'concurrent')+10*i, pts, 80, 2, c, rd, 'dot', 6);
    }
  });

  // Crisp matte register merge circle (zero glow).
  g.path(arc(NX, NY, 42, 0, 2*Math.PI, 60), P.gold, 2.4, rd*mix(.38, 1, lit), true);
  tex(g, '+', NX, NY, 38, {a:lit, color:P.gold});
  ink(g, 'On-Chip Merge · 片上合并', NX, 578, 24, lit, P.gold);
  tex(g, 'K \\equiv V', NX, 404, 32, {a:on(b, 'because', 16), write:on(b, 'because', 40), color:P.lightCyan});
  ink(g, 'Shared Tensor · 共享张量', NX, 358, 22, on(b, 'tensor', 30), P.lightCyan);

  // Outgoing atomic lanes: dual-layer smooth cross-fade from 2 streams (dK, dV) to 1 stream (dK + dV).
  const outK = Array.from({length:21}, (_, k) => bez([NX+42, NY-8], [1150, NY-8], [1250, 452], [SKX, 452], k/20));
  const outV = Array.from({length:21}, (_, k) => bez([NX+42, NY+8], [1150, NY+8], [1250, 548], [SKX, 548], k/20));
  const outM = Array.from({length:21}, (_, k) => bez([NX+42, NY], [1150, NY], [1250, 500], [SKX, 500], k/20));
  g.path(outK, P.coral, 2, .55*rd*(1-merged));
  g.path(outV, P.magenta, 2, .55*rd*(1-merged));
  g.path(outM, P.green, 2.8, .85*merged);
  stream(g, f, at(b, 'concurrent')+30, outK, 70, 3, P.coral, rd*(1-merged), 'dot', 6);
  stream(g, f, at(b, 'concurrent')+30, outV, 70, 3, P.magenta, rd*(1-merged), 'dot', 6);
  stream(g, f, at(b, 'atomic'), outM, 70, 3, P.green, merged, 'dot', 8);

  g.rect([SKX, 412, 270, 176], P.lightCyan, 1.5, rd, true);
  tex(g, 'dK', SKX+135, 452, 28, {a:rd*(1-merged), color:P.coral});
  tex(g, 'dV', SKX+135, 548, 28, {a:rd*(1-merged), color:P.magenta});
  tex(g, 'dK + dV', SKX+135, 500, 30, {a:merged, color:P.green});
  ink(g, 'Global Atomic · 全局原子累加', SKX+135, 616, 22, rd, P.gloss);

  // Bottom Eq 17 floating cleanly on pure black.
  const e17 = on(b, 'eq17', 16);
  ink(g, 'Eq 17', 188, 704, 18, e17*.65, P.gloss, 'right', 'source');
  const lhs = `8\\,H_{kv}\\,N\\,${vT}\\,(${vDk}+${vDv})`;
  tex(g, lhs, 212, 704, 38, {align:'left', a:e17, write:on(b, 'eq17', 46)});
  tex(g, `\\longrightarrow\\; 8\\,H_{kv}\\,N\\,${vT}\\,${vDk}`, 212+texW(lhs, 38)+18, 704, 38,
    {align:'left', a:on(b, 'down', 16), write:on(b, 'down', 46)});

  const frL = `\\frac{${vDk}}{${vDk}+${vDv}} = \\frac{256}{448} \\approx`;
  const frR = col(P.gold, '57.1\\%');
  const wL = texW(frL, 42), wR = texW(frR, 44);
  tex(g, frL, 212, 812, 42, {align:'left', a:on(b, 'shrinking', 16), write:on(b, 'shrinking', 52)});
  tex(g, frR, 212+wL+16, 812, 44, {align:'left', a:on(b, 'p571', 16), write:on(b, 'p571', 36)});
  surround(g, [212+wL+4, 778, wR+24, 68], P.gold, on(b, 'p571', 30), 1.6);
  ink(g, '−42.9% Atomic Contention · 原子争用', 1760, 812, 26, on(b, 'p571', 30), P.coral, 'right');
}
