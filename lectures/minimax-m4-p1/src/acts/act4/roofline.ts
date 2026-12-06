// Act 4.1–4.3: Pure 3Blue1Brown Matte Roofline, Eq 11–12 Intensity & G=128 MMA Tile, Eq 13 SFU Wall & d_h=256.
import {
  Clock, Stage, P, at, braceV, clamp, dial, dimTo, ink, intervals, matte, mix, off, on, ramp, surround, tex, texW,
  trace, vB, vD, vDh, vF, vG, vIO, vNexp, vS, type XY,
} from './kit';

// ── 4.1: Fewer Tokens ≠ Faster (Living 2D Roofline + MMA Tile + 4 Knobs) ────
// Uses exact spoken audio timestamps from Act 4 word-timings so visual beats lock 1:1 with voice.
const RX0 = 240, RX1 = 1160, RFLOOR = 780, RTOP = 340, RLOW = 750, RU = .56;
const rX = (u:number) => RX0+(RX1-RX0)*u;
const rY = (u:number) => u < RU ? mix(RLOW, RTOP, u/RU) : RTOP;
const roofPts = (u0:number, u1:number, n=40):XY[] =>
  Array.from({length:n+1}, (_, i) => { const u = mix(u0, u1, i/n); return [rX(u), rY(u)] as XY; });
const KNOBS = [
  {cue:'ratio', color:P.gold},
  {cue:'head', color:P.green},
  {cue:'shared', color:P.cyan},
  {cue:'block', color:P.purple},
] as const;

export function myth(g:Stage, b:Clock) {
  const f = b.frame;
  g.camera(mix(1, 1.025, ramp(f, 516, 1300)), 0, 0, [960, 480]);

  // Top centered concept equation floating directly on pure black (no slide header, no card).
  const eqIn = ramp(f, 198, 30), neqIn = ramp(f, 342, 26), fastIn = ramp(f, 430, 26);
  ink(g, 'Fewer Tokens', 884, 96, 40, eqIn, P.white, 'right');
  tex(g, '\\neq', 936, 96, 44, {a:neqIn, color:P.coral});
  ink(g, 'Faster', 988, 96, 40, fastIn, P.coral, 'left');
  ink(g, '选得少不等于更快', 960, 144, 24, fastIn, P.gloss);

  // Token strip directly underneath: enters cleanly from frame 0, then 19 of 20 tokens fade away (95% pruned).
  const barA = clamp(f/18)*dimTo(1-ramp(f, 762, 60), .42);
  const prune = ramp(f, 288, 90);
  intervals(g, [280, 186, 1360, 38], 20, barA, {
    baseColor:P.blue, hiColor:P.cyan, base:.16, lit:i => i === 12 ? 1 : 1-prune,
  });

  // Main 2D Roofline plot (crisp white axes, whisper-quiet P.axis horizontal gridlines, flat matte slope & plateau).
  const ax = clamp(f/24)*mix(.45, 1, ramp(f, 444, 48));
  const slope = ramp(f, 680, 75), roof = ramp(f, 762, 75);
  for (let k = 1; k <= 3; k++) {
    const gy = mix(RFLOOR, RTOP, k/4);
    g.line([RX0, gy, RX1, gy], P.axis, 1, .18*ax);
  }
  g.line([RX0, RFLOOR, RX1+18, RFLOOR], P.white, 2, ax, true, true);
  g.line([RX0, RFLOOR, RX0, 276], P.white, 2, ax, true, true);
  ink(g, 'Achieved TFLOP/s', RX0, 254, 22, ax, P.gloss, 'left');
  ink(g, 'Arithmetic Intensity (FLOPs/Byte)', (RX0+RX1)/2, 828, 22, ax, P.gloss);

  g.poly([[RX0, RFLOOR], [RX0, RLOW], [rX(RU), RTOP], [rX(RU), RFLOOR]], {fill:P.coral, a:slope, fillAlpha:.10, main:true});
  g.poly([[rX(RU), RFLOOR], [rX(RU), RTOP], [RX1, RTOP], [RX1, RFLOOR]], {fill:P.green, a:roof, fillAlpha:.08, main:true});
  g.path(trace(roofPts(0, RU, 10), slope), P.coral, 4, slope > 0 ? 1 : 0, true);
  g.path(trace(roofPts(RU, 1, 10), roof), P.green, 4, roof > 0 ? 1 : 0, true);
  g.line([rX(RU), RTOP, rX(RU), RFLOOR], P.axis, 1.4, .55*roof, false, false, true);
  ink(g, 'Memory-Bound', RX0+22, 308, 24, ramp(f, 762, 30), P.coral, 'left');
  ink(g, 'Compute Roof', RX1, 308, 24, ramp(f, 816, 30)*(1-ramp(f, 1494, 30)), P.green, 'right');

  // Dense reference point resting calmly on the green compute roof.
  const dense = ramp(f, 648, 30);
  g.dot(rX(.82), RTOP, 8.5, P.white, dense, true);
  ink(g, 'Dense', rX(.82)-18, RTOP-28, 22, dense*(1-ramp(f, 1494, 30)), P.white, 'right');

  // Sparse point drops physically down the slope (weak KV reuse), then climbs back step by step with the 4 knobs.
  const fall = ramp(f, 888, 220);
  let u = mix(.82, .16, fall);
  KNOBS.forEach(({cue}) => { u += (.82-.16)/4*ramp(f, at(b, cue), 48); });
  const sp = ramp(f, 888, 24), sx = rX(u), sy = rY(u);
  const healed = clamp((u-.16)/.66)*ramp(f, at(b, 'ratio'), 18);
  if (sp > 0) {
    g.path(roofPts(Math.min(u, .82), .82, 30), P.coral, 2, .5*sp*(1-healed), false, true);
    if (sy > RTOP+26) g.line([sx, RTOP+8, sx, sy-16], P.gold, 2.2, sp*(1-healed), true, false, true);
    // Crisp 3B1B dashed coordinate projection lines onto both axes (strictly clear of labels).
    g.line([sx, sy+14, sx, RFLOOR], P.axis, 1.3, .55*sp, false, false, true);
    if (sy > RTOP+12) g.line([RX0, sy, sx-14, sy], P.axis, 1.2, .42*sp*(1-healed), false, false, true);
    g.dot(sx, sy, 11, P.coral, sp*(1-healed), true);
    g.dot(sx, sy, 11, P.green, sp*healed, true);
    g.dot(sx, sy, 4, P.white, sp);
    // Offset labels cleanly into pure open black space (never touching drop-lines or ridge line).
    ink(g, 'Sparse', sx-20, sy-26, 24, sp*clamp((.50-u)/.08)*clamp(1-4*healed), P.coral, 'right');
    ink(g, 'MSA2', sx, RTOP-32, 24, sp*clamp((u-.62)/.06)*clamp(4*healed-1), P.green, 'center');
  }
  ink(g, 'Low KV Reuse → Low Intensity', RX1, 254, 22,
    ramp(f, 960, 30)*(1-ramp(f, 1494, 30)), P.gold, 'right');

  // Right side Phase 1: Clean matte MMA Tile showing wasted padding & causal mask.
  const ins = ramp(f, 1230, 36)*(1-ramp(f, 1494, 36));
  if (ins > .002) {
    const TX = 1300, TY = 330, TW = 270, rows = 8, rh = 34;
    g.bezier([sx+16, sy-4], [sx+220, sy-140], [TX-180, TY+260], [TX-8, TY+136], P.lightCyan,
      {st:1.6, a:.65*ins, t:ramp(f, 1230, 42), dashed:true, arrow:true});
    ink(g, 'MMA Tile', TX+TW/2, 296, 24, ins, P.white);
    g.rect([TX, TY, TW, rows*rh], P.white, 1.5, ins, true);
    const padA = ramp(f, 1314, 26);
    for (let r = 0; r < rows; r++) {
      const y = TY+r*rh;
      if (r < 2) matte(g, [TX+3, y+3, TW-6, rh-6], P.cyan, ins, {fillAlpha:.88, line:P.white, st:1});
      else g.rect([TX+3, y+3, TW-6, rh-6], P.coral, 1.4, ins*padA*.8, false, true);
    }
    const maskA = ramp(f, 1362, 30)*ins;
    g.poly([[TX+TW*.36, TY], [TX+TW, TY], [TX+TW, TY+rows*rh*.64]], {fill:P.purple, a:maskA, fillAlpha:.34, line:P.purple, st:1.5});
    ink(g, 'Mask', TX+TW+18, TY+48, 22, maskA, P.purple, 'left');
    ink(g, 'Padding', TX+TW+18, TY+196, 22, ins*padA, P.coral, 'left');
    const gain = mix(1, .12, ramp(f, 1416, 65));
    matte(g, [TX, 656, TW*gain, 24], P.green, ins, {fillAlpha:.85, line:P.white, st:1});
    g.rect([TX, 656, TW, 24], P.axis, 1.2, ins);
    ink(g, '稀疏红利', TX+TW/2, 706, 22, ins, P.gloss);
  }

  // Right side Phase 2: MSA2 calibrates 4 minimalist matte hardware knobs in sequence.
  const kn = ramp(f, 1510, 36);
  if (kn > .002) {
    ink(g, 'MSA2 4 Hardware Knobs', 1530, 296, 24, kn*mix(.55, 1, ramp(f, 1620, 30)), P.white);
    const labels = [
      () => tex(g, `${vG} = H_{q}/H_{kv}`, 1384, 374-14, 30, {a:kn, align:'left', write:on(b, 'ratio', 42)}),
      () => tex(g, `${vDh}`, 1384, 486-14, 34, {a:kn, align:'left', write:on(b, 'head', 42)}),
      () => ink(g, 'Shared-KV / Q-outer', 1384, 598-14, 28, kn*on(b, 'shared', 28), P.cyan, 'left'),
      () => tex(g, `${vB}`, 1384, 710-14, 34, {a:kn, align:'left', write:on(b, 'block', 42)}),
    ];
    const gloss = ['Q/KV 头比', '头维度', '反向遍历', 'KV 块大小'];
    KNOBS.forEach(({cue, color}, i) => {
      const y = 374+112*i, t = on(b, cue, 46);
      dial(g, 1330, y, 22, t, color, kn, t);
      labels[i]();
      ink(g, gloss[i], 1384, y+26, 20, kn*mix(.38, 1, t), P.gloss, 'left');
    });
  }
}

// ── 4.2: Eq 11–12 Derivation + Living 2D Roofline + G=128 MMA Tile Packing ──
const R2X0 = 960, R2X1 = 1780, R2BOT = 446, R2TOP = 148, R2LOW = 426, R2U = .62;
const r2X = (u:number) => mix(R2X0, R2X1, u);
const r2Y = (u:number) => u < R2U ? mix(R2LOW, R2TOP, u/R2U) : R2TOP;
const roof2Pts = (u0:number, u1:number, n=36):XY[] =>
  Array.from({length:n+1}, (_, i) => { const u = mix(u0, u1, i/n); return [r2X(u), r2Y(u)] as XY; });

export function intensity(g:Stage, b:Clock) {
  const f = b.frame, base = clamp(f/18);

  // Left half: crisp floating blackboard algebra on pure #000000 (zero boxes, zero cards).
  const L = 118;
  const rA = on(b, 'ratio', 20);
  const gDef = `${vG} = \\frac{H_{q}}{H_{kv}}`, gW = texW(gDef, 48);
  tex(g, gDef, L, 146, 48, {align:'left', a:rA, write:on(b, 'ratio', 48)});
  surround(g, [L-12, 92, gW+24, 108], P.gold, on(b, 'ratio', 36)*(1-on(b, 'eq11', 28)), 1.5);
  ink(g, 'Q/KV 头比', L+gW+26, 146, 24, on(b, 'ratio', 30), P.gloss, 'left');

  // Compact symbol definitions.
  tex(g, 'N', L, 244, 34, {align:'left', a:on(b, 'seq', 16), write:on(b, 'seq', 30)});
  ink(g, '序列长度', L+texW('N', 34)+16, 244, 22, on(b, 'seq', 24), P.gloss, 'left');
  tex(g, `k\\,${vB}`, 296, 244, 34, {align:'left', a:on(b, 'blocks', 16), write:on(b, 'blocks', 30)});
  ink(g, '选中词元', 296+texW(`k\\,${vB}`, 34)+16, 244, 22, on(b, 'blocks', 24), P.gloss, 'left');
  tex(g, `${vD}`, 536, 244, 34, {align:'left', a:on(b, 'dims', 16), write:on(b, 'dims', 30)});
  ink(g, '键/值维度', 536+texW(vD, 34)+16, 244, 22, on(b, 'dims', 24), P.gloss, 'left');

  // Quiet vertical Manim brace tying Eq 11 & Eq 12 together.
  const e11 = on(b, 'eq11', 16), e12 = on(b, 'eq12', 16);
  const domF = at(b, 'dominate');
  // Strictly complete old formula fade-out >= 8f BEFORE new formula fades in (zero dual-equation overlap).
  const domOut = 1-ramp(f, domF, 12);
  const domIn = ramp(f, domF+20, 16);
  braceV(g, L-26, 332, 536, -1, P.axis, base*mix(.35, .85, e11), 14, 1.5, true);

  ink(g, 'Eq 11', L, 326, 18, e11*.65, P.gloss, 'left', 'source');
  const lhs11 = `${vF} =`;
  tex(g, lhs11, L, 382, 42, {align:'left', a:e11, write:on(b, 'eq11', 48)});
  tex(g, `2\\,H_{q}\\,N\\,k\\,${vB}\\,${vD}`, L+texW(lhs11, 42)+18, 382, 42,
    {align:'left', a:on(b, 'rhs11', 16), write:on(b, 'rhs11', 48)});

  ink(g, 'Eq 12', L, 456, 18, e12*.65, P.gloss, 'left', 'source');
  tex(g, `${vIO} = H_{q}N(s_{Q}+s_{O}) + H_{kv}\\,N\\,k\\,${vB}\\,${vS}`, L, 512, 36,
    {align:'left', a:e12*domOut, write:on(b, 'eq12', 48)});
  tex(g, `${vIO} \\approx \\textcolor{${P.axis}}{H_{q}N(s_{Q}+s_{O})} + H_{kv}\\,N\\,k\\,${vB}\\,${vS}`, L, 512, 36,
    {align:'left', a:e12*domIn});
  ink(g, '查询头沿行打包复用 KV', L, 566, 20, on(b, 'rows', 30), P.gloss, 'left');

  // Cancellation → clean hero arithmetic intensity framed by a thin gold SurroundingRectangle.
  const res = on(b, 'simplify', 16), resLit = on(b, 'result', 30);
  const heroTex = `\\frac{${vF}}{${vIO}} \\approx \\frac{2\\,${vG}\\,${vD}}{${vS}}`;
  const heroW = texW(heroTex, 52);
  tex(g, heroTex, L+16, 686, 52, {align:'left', a:res, write:on(b, 'simplify', 56)});
  surround(g, [L-4, 618, heroW+40, 134], P.gold, resLit, 1.5, true);
  ink(g, '算术强度', L+16, 786, 22, resLit, P.gold, 'left');

  // Right upper: Living 2D Roofline where arithmetic intensity slides up the ramp as G scales 1 → 16 → 128.
  for (let k = 1; k <= 2; k++) {
    const gy = mix(R2BOT, R2TOP, k/3);
    g.line([R2X0, gy, R2X1, gy], P.axis, 1, .18*base);
  }
  g.line([R2X0, R2BOT, R2X1+16, R2BOT], P.white, 1.8, base, true, true);
  g.line([R2X0, R2BOT, R2X0, R2TOP-36], P.white, 1.8, base, true, true);
  ink(g, 'TFLOP/s', R2X0, R2TOP-54, 20, base, P.gloss, 'left');

  g.poly([[R2X0, R2BOT], [R2X0, R2LOW], [r2X(R2U), R2TOP], [r2X(R2U), R2BOT]], {fill:P.coral, a:base, fillAlpha:.09, main:true});
  g.poly([[r2X(R2U), R2BOT], [r2X(R2U), R2TOP], [R2X1, R2TOP], [R2X1, R2BOT]], {fill:P.green, a:base, fillAlpha:.08, main:true});
  g.path(roof2Pts(0, R2U, 10), P.coral, 3.5, base, true);
  g.path(roof2Pts(R2U, 1, 10), P.green, 3.5, base, true);
  g.line([r2X(R2U), R2TOP, r2X(R2U), R2BOT], P.axis, 1.2, .5*base, false, false, true);
  ink(g, 'Ridge', r2X(R2U), R2TOP-66, 20, base*.75, P.gloss);

  // Log₂ G ticks directly beneath Roofline axis.
  ([[1, .06], [8, .36], [16, .48], [64, .70], [128, .86]] as const).forEach(([n, u]) => {
    const tx = r2X(u);
    g.line([tx, R2BOT-6, tx, R2BOT+6], P.white, 1.4, base);
    ink(g, String(n), tx, R2BOT+28, 20, base, n === 128 ? P.gold : P.gloss, 'center', 'number');
  });
  tex(g, vG, R2X1+24, R2BOT, 26, {a:base, align:'left'});

  // Moving matte gold bead climbing the ramp onto the green plateau as G: 1 → 16 → 128.
  const lg = mix(mix(0, 4, ramp(f, at(b, 'reuse'), 90)), 7, ramp(f, at(b, 'setting'), 85));
  const uG = mix(.06, .86, lg/7), pa = on(b, 'ratio', 36);
  const px = r2X(uG), py = r2Y(uG);
  g.path(roof2Pts(.06, uG, 28), P.gold, 3.5, pa, true);
  g.line([px, py+12, px, R2BOT], P.gold, 1.4, .65*pa, false, false, true);
  if (py > R2TOP+6) g.line([R2X0, py, px-12, py], P.gold, 1.1, .38*pa, false, false, true);
  g.dot(px, py, 9.5, P.gold, pa, true);
  g.dot(px, py, 3.6, P.white, pa);
  // Smoothly shift G readout offset so it stays strictly clear of Y-axis, ridge line, ceiling, and drop-line.
  const gOx = mix(mix(56, -58, ramp(uG, .22, .14)), 0, ramp(uG, .62, .10));
  const gY = py-30;
  ink(g, 'G = '+String(Math.round(2**lg)), px+gOx, gY, 26, pa, P.gold, 'center', 'number');

  // Right lower: Living MMA Tile Matrix (8 groups of 16 query heads = 128 rows) sharing 1 KV strip!
  const MX = 1040, MY = 588, MW = 700, MH = 192;
  const rowsA = base*mix(.32, 1, on(b, 'rows', 30)), fill = 2**lg/128;
  // Shared KV vector bar on top of the tile.
  matte(g, [MX, MY-38, MW, 22], P.lightCyan, rowsA, {fillAlpha:.85, line:P.white, st:1.1});
  ink(g, '复用同一份 KV', MX+MW/2, MY-60, 20, rowsA, P.lightCyan);

  // Tile frame + 8 row-groups smoothly filling with crisp matte cyan, pushing out dashed coral padding.
  g.rect([MX, MY, MW, MH], P.white, 1.5, rowsA, true);
  const rh = MH/8;
  for (let i = 0; i < 8; i++) {
    const l = clamp(fill*8-i);
    if (l > .01) matte(g, [MX+2, MY+i*rh+2, MW-4, rh-4], P.cyan, rowsA*l, {fillAlpha:.84, line:P.white, st:1});
    const empty = clamp(1-l);
    if (empty > .02) g.rect([MX+4, MY+i*rh+4, MW-8, rh-8], P.coral, 1.2, rowsA*empty*.65, false, true);
  }
  braceV(g, MX-14, MY, MY+MH, -1, P.gold, rowsA, 12, 1.5);
  ink(g, 'G = '+String(Math.round(2**lg)), MX-34, MY+MH/2, 24, rowsA, P.gold, 'right', 'number');
  ink(g, 'MMA Tile Rows', MX, MY+MH+30, 22, rowsA, P.gloss, 'left');
  ink(g, '零填充', MX+MW, MY+MH+30, 24, on(b, 'padding', 30), P.green, 'right');
}

// ── 4.3: SFU Exponential Wall & d_h = 256 Golden Sweet Spot (Eq 13) ─────────
// Pure 2D 3B1B curves: Phase A = MMA vs SFU asymmetric scaling; Phase B = dual-cost trade-off valley at d_h = 256.
const sfuCost = (u:number) => .12+.84*Math.exp(-3.4*u);
const sramCost = (u:number) => .06+.15*Math.exp(5.6*(u-2/3));

export function sfuWall(g:Stage, b:Clock) {
  const f = b.frame;
  const A = off(b, 'wider', 38), B = on(b, 'wider', 50);

  // Eq 13 ratio persists cleanly from Phase A into Phase B as the centered floating hero equation.
  const eqShift = ramp(f, at(b, 'wider'), 65);
  const eq13Ratio = `\\frac{${vF}}{${vNexp}} = 2\\,${vD}`;
  tex(g, eq13Ratio, mix(1420, 960, eqShift), mix(376, 106, eqShift), mix(54, 48, eqShift),
    {a:on(b, 'flops', 16), write:on(b, 'flops', 54)});

  // Phase A: Asymmetric scaling (Tensor Core / MMA rockets up while SFU exp() crawls).
  if (A > .002) {
    const CX = 160, CY = 180, CW = 820, CH = 430, ax = clamp(f/18)*A;
    for (let k = 1; k <= 4; k++) {
      const gy = mix(CY+CH, CY, k/4);
      g.line([CX, gy, CX+CW, gy], P.axis, 1, .18*ax);
    }
    g.line([CX, CY+CH, CX+CW+16, CY+CH], P.white, 2, ax, true, true);
    g.line([CX, CY+CH, CX, CY-24], P.white, 2, ax, true, true);
    ink(g, 'Throughput', CX, CY-46, 22, ax, P.gloss, 'left');
    ink(g, 'GPU Generations', CX+CW/2-60, CY+CH+36, 22, ax, P.gloss);
    ink(g, 'Zadouri et al., 2026', CX+CW, CY+CH+36, 18, ax*.55, P.gloss, 'right', 'source');

    const mma:XY[] = [], sf:XY[] = [];
    for (let i = 0; i <= 48; i++) {
      const u = i/48;
      mma.push([CX+CW*u, CY+CH-(CH-22)*(Math.exp(3.1*u)-1)/(Math.exp(3.1)-1)]);
      sf.push([CX+CW*u, CY+CH-(CH-22)*.14*u]);
    }
    const grow = ramp(f, at(b, 'matrix'), 145);
    if (grow > .002) {
      const cm = trace(mma, grow), cs = trace(sf, grow);
      g.poly([...cm, [cm[cm.length-1][0], CY+CH], [CX, CY+CH]], {fill:P.cyan, a:A, fillAlpha:.10, main:true});
      g.poly([...cs, [cs[cs.length-1][0], CY+CH], [CX, CY+CH]], {fill:P.coral, a:A, fillAlpha:.16, main:true});
      g.path(cm, P.cyan, 4, A, true);
      g.path(cs, P.coral, 4, A, true);
    }
    ink(g, 'Tensor Core / MMA', CX+CW-24, CY+28, 24, grow*A, P.cyan, 'right');
    ink(g, 'SFU exp()', CX+CW-14, CY+CH-82, 24, grow*A, P.coral, 'right');

    // FP8 and FP4 milestones along MMA curve.
    const dotAt = (u:number, label:string, a:number) => {
      if (a <= .002) return;
      const py = CY+CH-(CH-22)*(Math.exp(3.1*u)-1)/(Math.exp(3.1)-1), px = CX+CW*u;
      g.dot(px, py, 7.5, P.gold, a, true);
      g.dot(px, py, 3, P.white, a);
      ink(g, label, px-16, py-24, 22, a, P.gold, 'right', 'number');
    };
    dotAt(.62, 'FP8', on(b, 'fp8', 24)*A);
    dotAt(.88, 'FP4', ramp(f, at(b, 'fp8')+54, 24)*A);

    const gap = on(b, 'lowprec', 40)*A, gx = CX+CW+28;
    const topY = mma[48][1], botY = sf[48][1];
    g.line([gx, botY-6, gx, mix(botY-6, topY+6, gap)], P.gold, 2.5, gap, true, true);
    ink(g, 'Gap Widens', gx+16, (topY+botY)/2-14, 20, gap, P.gold, 'left');
    ink(g, '差距扩大', gx+16, (topY+botY)/2+16, 20, gap, P.gloss, 'left');
    ink(g, 'Bottleneck → Softmax exp()', CX+CW/2, 700, 26, on(b, 'shifting', 36)*A, P.coral);

    // Eq 13 right column.
    ink(g, 'Eq 13', 1420, 210, 18, on(b, 'eq13', 24)*A*.65, P.gloss, 'center', 'source');
    tex(g, `${vNexp} = H_{q}\\,N\\,k\\,${vB}`, 1420, 272, 42, {a:on(b, 'eq13', 16)*A, write:on(b, 'eq13', 48)});
    ink(g, '每次指数分摊算力', 1420, 474, 22, on(b, 'ratio', 30)*A, P.gloss);

    // Subtle d_h preview ruler along bottom of Phase A.
    const RU0 = 260, RU1 = 1660, RY = 790;
    g.line([RU0, RY, RU1, RY], P.axis, 2, ax, false, true);
    ([[64, 0], [128, 1/3], [256, 2/3], [512, 1]] as const).forEach(([v, u]) => {
      const x = mix(RU0, RU1, u);
      g.line([x, RY-8, x, RY+8], P.white, 1.6, ax);
      ink(g, String(v), x, RY+34, 22, ax, P.gloss, 'center', 'number');
    });
    tex(g, vDh, RU0-28, RY, 32, {a:ax, align:'right'});
  }

  if (B <= .002) return;

  // Phase B: Pure 2D 3B1B Trade-Off Curves — SFU Wall (coral) vs Backward On-Chip SRAM (purple) → Valley at d_h = 256!
  const GX0 = 260, GX1 = 1520, GTOP = 228, GBOT = 736;
  const xU = (u:number) => mix(GX0, GX1, u);
  const yZ = (z:number) => mix(GBOT, GTOP, clamp(z));

  for (let k = 1; k <= 4; k++) {
    const gy = mix(GBOT, GTOP, k/4);
    g.line([GX0, gy, GX1, gy], P.axis, 1, .18*B);
  }
  g.line([GX0, GBOT, GX1+20, GBOT], P.white, 2, B, true, true);
  g.line([GX0, GBOT, GX0, GTOP-28], P.white, 2, B, true, true);
  ink(g, 'Bottleneck Pressure', GX0, GTOP-46, 22, B, P.gloss, 'left');

  ([[64, 0], [128, 1/3], [256, 2/3], [512, 1]] as const).forEach(([v, u]) => {
    const x = xU(u);
    g.line([x, GBOT-8, x, GBOT+8], P.white, 1.8, B);
    ink(g, String(v), x, GBOT+34, 24, B, v === 256 ? P.gold : P.gloss, 'center', 'number');
  });
  tex(g, vDh, GX1+34, GBOT, 34, {a:B, align:'left'});

  const nPts = 64;
  const sfuPts:XY[] = Array.from({length:nPts+1}, (_, i) => { const u = i/nPts; return [xU(u), yZ(sfuCost(u))]; });
  const sramPts:XY[] = Array.from({length:nPts+1}, (_, i) => { const u = i/nPts; return [xU(u), yZ(sramCost(u))]; });

  // Coral curve: SFU Softmax Wall falls steeply with wider heads.
  g.poly([...sfuPts, [GX1, GBOT], [GX0, GBOT]], {fill:P.coral, a:B, fillAlpha:.09, main:true});
  g.path(sfuPts, P.coral, 4, B, true);
  ink(g, 'SFU Softmax Wall', xU(.04), yZ(.88)-26, 24, B, P.coral, 'left');

  // Purple curve: Backward on-chip SRAM / register overflow spikes past 256 (label cleanly >= 20px above GTOP!).
  const chipOn = on(b, 'backward', 55);
  if (chipOn > .002) {
    const cTrace = trace(sramPts, chipOn);
    g.poly([...cTrace, [cTrace[cTrace.length-1][0], GBOT], [GX0, GBOT]], {fill:P.purple, a:B*chipOn, fillAlpha:.10, main:true});
    g.path(cTrace, P.purple, 4, B*chipOn, true);
    ink(g, 'Backward On-Chip SRAM', xU(.98), GTOP-34, 24, B*chipOn, P.purple, 'right');

    // Minimalist on-chip buffer stack beside x = 1600 showing operands + intermediates + accumulators overflowing.
    const BX = 1580, BW = 180, BY0 = 660;
    const shrink = ramp(f, at(b, 'shrink'), 70), settle = ramp(f, at(b, 'setting'), 70);
    const load = mix(mix(.48, 1.15, shrink), .72, settle);
    ink(g, 'On-Chip SRAM', BX+BW/2, 268, 20, B*chipOn, P.gloss);
    g.rect([BX, 294, BW, 366], P.axis, 1.4, B*chipOn, true);
    const segH = 360*Math.min(load, 1)/3;
    matte(g, [BX+4, BY0-segH, BW-8, segH-3], P.cyan, B*chipOn, {fillAlpha:.82, line:P.white, st:1});
    matte(g, [BX+4, BY0-2*segH, BW-8, segH-3], P.purple, B*chipOn, {fillAlpha:.82, line:P.white, st:1});
    matte(g, [BX+4, BY0-3*segH, BW-8, segH-3], P.gold, B*chipOn, {fillAlpha:.82, line:P.white, st:1});
    ink(g, 'Q, K, V', BX+BW/2, BY0-segH*.5, 20, B*chipOn, P.bg);
    ink(g, 'P, S', BX+BW/2, BY0-segH*1.5, 20, B*chipOn, P.bg);
    ink(g, 'dQ, dK, dV', BX+BW/2, BY0-segH*2.5, 20, B*chipOn, P.bg);
    const over = shrink*(1-settle);
    ink(g, 'Tiles Shrink', BX+BW/2, 694, 20, B*over, P.coral);
  }

  // Operating bead sweeps right from 64 → 512 (hits backward overflow) → settles cleanly in the valley at d_h = 256!
  const wide = ramp(f, at(b, 'wider'), 220);
  const back = ramp(f, at(b, 'shrink'), 95);
  const settle = ramp(f, at(b, 'setting'), 90);
  const u = mix(mix(mix(.06, .93, wide), .82, back), 2/3, settle);
  const z = Math.max(sfuCost(u), mix(0, sramCost(u), chipOn));
  const px = xU(u), py = yZ(z);

  const set = on(b, 'setting', 40), d256 = on(b, 'd256', 30);
  const vx = xU(2/3), vy = yZ(sfuCost(2/3));
  g.line([vx, vy, vx, GBOT], P.gold, 1.8, set, false, false, true);
  g.line([GX0, vy, vx-14, vy], P.gold, 1.2, .45*set, false, false, true);
  g.line([px, py, px, GBOT], P.gold, 1.4, .55*B, false, false, true);
  g.dot(px, py, 10, P.gold, B, true);
  g.dot(px, py, 3.8, P.white, B);

  // Sweet-spot callout framed by a thin Manim SurroundingRectangle.
  const tag = `${vDh} = 256`, tw = texW(tag, 46);
  tex(g, tag, vx, vy-132, 46, {a:on(b, 'setting', 16), write:on(b, 'setting', 48)});
  surround(g, [vx-tw/2-18, vy-166, tw+36, 68], P.gold, d256, 1.5);
  ink(g, '双向甜点', vx, vy-68, 24, d256, P.gold);
}
