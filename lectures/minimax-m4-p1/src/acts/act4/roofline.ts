// Act 4.1–4.3: Refined 3Blue1Brown Cinema Roofline, 3D Eq 11–12 Intensity & G=128 MMA Tile, 3D SFU Wall & d_h=256.
import {drawAxes3D, drawCurve3D, drawGrid3D, drawSurfaces3D, makeCam3D, type Cam3D, type Vec3} from '../../cinema3d';
import {
  Clock, Stage, P, at, braceV, clamp, dial, dimTo, grad, ink, intervals, lin, matte, mix, off, on, ramp, surround,
  tex, texW, trace, vB, vD, vDh, vF, vG, vIO, vNexp, vS, type XY,
} from './kit';

const proj = (cam:Cam3D, p:Vec3):XY => { const q = cam.project(p); return [q.x, q.y]; };

// ── 4.1: Fewer Tokens ≠ Faster (Luminous 2D Roofline + MMA Tile + 4 Knobs) ──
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

  // Top centered concept equation floating directly on pure black.
  const eqIn = ramp(f, 198, 30), neqIn = ramp(f, 342, 26), fastIn = ramp(f, 430, 26);
  ink(g, 'Fewer Tokens', 884, 96, 40, eqIn, P.white, 'right');
  tex(g, '\\neq', 936, 96, 44, {a:neqIn, color:P.coral});
  ink(g, 'Faster', 988, 96, 40, fastIn, P.coral, 'left');
  ink(g, '选得少不等于更快', 960, 144, 24, fastIn, P.gloss);

  // Token strip directly underneath: luminous blue→lightCyan base, cyan→green active cells; 19 of 20 fade away.
  const barA = clamp(f/18)*dimTo(1-ramp(f, 762, 60), .42);
  const prune = ramp(f, 288, 90);
  intervals(g, [280, 186, 1360, 38], 20, barA, {
    baseColor:P.blue, baseColor2:P.lightCyan, hiColor:P.cyan, hiColor2:P.green, base:.18,
    lit:i => i === 12 ? 1 : 1-prune,
  });

  // Main 2D Roofline plot with luminous vertical gradient curtains under slope & compute roof.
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

  g.poly([[RX0, RFLOOR], [RX0, RLOW], [rX(RU), RTOP], [rX(RU), RFLOOR]], {fill:P.coral, fill2:P.bg, a:slope, fillAlpha:.22, main:true});
  g.poly([[rX(RU), RFLOOR], [rX(RU), RTOP], [RX1, RTOP], [RX1, RFLOOR]], {fill:P.green, fill2:P.bg, a:roof, fillAlpha:.16, main:true});
  g.path(trace(roofPts(0, RU, 10), slope), P.coral, 4, slope > 0 ? 1 : 0, true);
  g.path(trace(roofPts(RU, 1, 10), roof), P.green, 4, roof > 0 ? 1 : 0, true);
  g.line([rX(RU), RTOP, rX(RU), RFLOOR], P.axis, 1.4, .55*roof, false, false, true);
  ink(g, 'Memory-Bound', RX0+22, 308, 24, ramp(f, 762, 30), P.coral, 'left');
  ink(g, 'Compute Roof', RX1, 308, 24, ramp(f, 816, 30)*(1-ramp(f, 1494, 30)), P.green, 'right');

  // Dense reference point resting calmly on the green compute roof.
  const dense = ramp(f, 648, 30);
  g.dot(rX(.82), RTOP, 8.5, P.white, dense, true);
  ink(g, 'Dense', rX(.82)-18, RTOP-28, 22, dense*(1-ramp(f, 1494, 30)), P.white, 'right');

  // Sparse point drops physically down the slope, then climbs back step by step with focal glow = 6.
  const fall = ramp(f, 888, 220);
  let u = mix(.82, .16, fall);
  KNOBS.forEach(({cue}) => { u += (.82-.16)/4*ramp(f, at(b, cue), 48); });
  const sp = ramp(f, 888, 24), sx = rX(u), sy = rY(u);
  const healed = clamp((u-.16)/.66)*ramp(f, at(b, 'ratio'), 18);
  if (sp > 0) {
    g.path(roofPts(Math.min(u, .82), .82, 30), P.coral, 2, .5*sp*(1-healed), false, true);
    if (sy > RTOP+26) g.line([sx, RTOP+8, sx, sy-16], P.gold, 2.2, sp*(1-healed), true, false, true);
    g.line([sx, sy+14, sx, RFLOOR], P.axis, 1.3, .55*sp, false, false, true);
    if (sy > RTOP+12) g.line([RX0, sy, sx-14, sy], P.axis, 1.2, .42*sp*(1-healed), false, false, true);
    g.dot(sx, sy, 11.5, P.coral, sp*(1-healed), true, 6);
    g.dot(sx, sy, 11.5, P.green, sp*healed, true, 6);
    g.dot(sx, sy, 4, P.white, sp);
    ink(g, 'Sparse', sx-20, sy-26, 24, sp*clamp((.50-u)/.08)*clamp(1-4*healed), P.coral, 'right');
    ink(g, 'MSA2', sx, RTOP-32, 24, sp*clamp((u-.62)/.06)*clamp(4*healed-1), P.green, 'center');
  }
  ink(g, 'Low KV Reuse → Low Intensity', RX1, 254, 22,
    ramp(f, 960, 30)*(1-ramp(f, 1494, 30)), P.gold, 'right');

  // Right side Phase 1: Luminous gradient MMA Tile showing wasted padding & causal mask.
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
      if (r < 2) grad(g, [TX+3, y+3, TW-6, rh-6], P.cyan, P.green, ins, {line:P.white, st:1});
      else g.rect([TX+3, y+3, TW-6, rh-6], P.coral, 1.4, ins*padA*.8, false, true);
    }
    const maskA = ramp(f, 1362, 30)*ins;
    g.poly([[TX+TW*.36, TY], [TX+TW, TY], [TX+TW, TY+rows*rh*.64]], {fill:P.purple, fill2:P.magenta, a:maskA, fillAlpha:.34, line:P.purple, st:1.5});
    ink(g, 'Mask', TX+TW+18, TY+48, 22, maskA, P.purple, 'left');
    ink(g, 'Padding', TX+TW+18, TY+196, 22, ins*padA, P.coral, 'left');
    const gain = mix(1, .12, ramp(f, 1416, 65));
    grad(g, [TX, 656, TW*gain, 24], P.green, P.cyan, ins, {line:P.white, st:1});
    g.rect([TX, 656, TW, 24], P.axis, 1.2, ins);
    ink(g, '稀疏红利', TX+TW/2, 706, 22, ins, P.gloss);
  }

  // Right side Phase 2: MSA2 calibrates 4 hardware knobs in sequence.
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

// ── 4.2: Iconic 3D Perspective Roofline Surface + Clean Eq 11–12 + Luminous MMA Tile Strip ──
const ZR = 1.35;
const I2 = (u:number, v:number) => .72*u+.28*v;
const zRoof = (u:number, v:number) => Math.min(ZR, .15+2*I2(u, v));
const gX = (u:number) => -2+4*u, gY = (v:number) => -1.5+3*v;
const V_D = .5;

export function intensity(g:Stage, b:Clock) {
  const f = b.frame, base = clamp(f/18), surf = on(b, 'ratio', 68);

  // Operating point G climbs 1 → 16 → 128 in log₂ space.
  const lg = mix(mix(0, 4, ramp(f, at(b, 'reuse'), 90)), 7, ramp(f, at(b, 'setting'), 85));
  const uG = lg/7, pa = on(b, 'ratio', 36);

  // ── Right half: Iconic 3D Perspective Roofline Surface (teal-to-emerald folded plane) ──
  const yaw = mix(-.78, -.50, lin(f, 0, b.row.frames));
  const cam = makeCam3D({yaw, pitch:.36, dist:7.4, cx:1385, cy:468, scale:1020, target:[0, 0, .62]});

  // Subtle 3D floor grid + crisp 3D coordinate axes.
  drawGrid3D(g, cam, {
    xRange:[-2, 2], yRange:[-1.5, 1.5], stepX:4/7, stepY:.5,
    color:P.blue, borderColor:P.cyan, a:.19*base, borderAlpha:.68*base,
  });
  // Crisp 3D coordinate axes: X (G) & Y (d_k+d_v) along front floor edges, Z (TFLOP/s) rising cleanly at far-left corner.
  const axSeg = (pA:Vec3, pB:Vec3) => {
    const a = cam.project(pA), c = cam.project(pB);
    if (a.visible && c.visible) g.line([a.x, a.y, c.x, c.y], P.white, 2.1, .88*base, false, true);
  };
  axSeg([-2, -1.5, 0], [2.25, -1.5, 0]);
  axSeg([-2, -1.5, 0], [-2, 1.75, 0]);
  axSeg([-2, 1.5, 0], [-2, 1.5, 1.82]);

  // Painter-sorted folded Roofline surface: teal-cyan memory slope folding into emerald compute plateau.
  const roofFn = (u:number, v:number):Vec3 => [gX(u), gY(v), zRoof(u, v)];
  drawSurfaces3D(g, cam, [
    {fn:roofFn, uRange:[0, 1], vRange:[0, 1], opts:{
      nu:18, nv:16, color:P.blue, color2:P.cyan, wireColor:P.lightCyan, wireSt:.6, yMaxScreen:860,
      opacityFn:(_u, _v, z, shade) => z < ZR-1e-3 ? .68*surf*shade : 0,
    }},
    {fn:roofFn, uRange:[0, 1], vRange:[0, 1], opts:{
      nu:18, nv:16, color:P.cyan, color2:P.green, wireColor:P.green, wireSt:.6, yMaxScreen:860,
      opacityFn:(_u, _v, z, shade) => z >= ZR-1e-3 ? .64*surf*shade : 0,
    }},
  ]);

  // Crisp dashed white ridge line where the slope folds onto the compute plateau.
  const ridge:Vec3[] = Array.from({length:21}, (_, i) => {
    const v = i/20;
    return [gX((.6-.28*v)/.72), gY(v), ZR+.005] as Vec3;
  });
  drawCurve3D(g, cam, ridge, P.white, {st:2.2, a:.78*surf, dashed:true});

  // 3D axis labels & log₂ G ticks (carefully offset into clean open space, zero line hits!).
  const ta = base*.95;
  ([[1, 0], [8, 3/7], [16, 4/7], [128, 1]] as const).forEach(([n, u]) => {
    const [x, y] = proj(cam, [gX(u), -1.5-.42, 0]);
    ink(g, String(n), x, y, 22, ta, n === 128 ? P.gold : P.gloss, 'center', 'number');
  });
  {
    const [x, y] = proj(cam, [.95, -2.55, 0]);
    const gAx = `${vG} = H_{q}/H_{kv}`, gw = texW(gAx, 28);
    tex(g, gAx, Math.min(1884-gw/2, x), Math.min(846, y), 28, {a:ta});
  }
  {
    const [x, y] = proj(cam, [-2, 2.08, 0]);
    tex(g, vD, x-12, y-12, 28, {a:ta, align:'right'});
  }
  {
    const [x, y] = proj(cam, [-2, 1.5, 2.04]);
    ink(g, 'TFLOP/s', x, y-16, 22, ta, P.gloss);
  }

  // Bright gold trajectory climbing the ramp onto the emerald plateau + dashed vertical drop-line + focal glow=7 bead!
  const trail:Vec3[] = Array.from({length:29}, (_, i) => {
    const u = uG*i/28;
    return [gX(u), gY(V_D), zRoof(u, V_D)+.02] as Vec3;
  });
  drawCurve3D(g, cam, trail, P.gold, {st:3.8, a:pa, glow:0, main:true});
  const pt = proj(cam, [gX(uG), gY(V_D), zRoof(uG, V_D)+.02]);
  const ft = proj(cam, [gX(uG), gY(V_D), 0]);
  g.line([pt[0], pt[1]+12, ft[0], ft[1]], P.gold, 1.5, .72*pa, false, false, true);
  g.dot(ft[0], ft[1], 4.8, P.gold, .85*pa);
  g.dot(pt[0], pt[1], 12, P.gold, pa, true, 7);
  g.dot(pt[0], pt[1], 4.2, P.white, pa);
  const gLblX = Math.min(1820, pt[0]+mix(22, 12, uG));
  const gLblY = pt[1]-mix(72, 42, uG);
  ink(g, 'G = '+String(Math.round(2**lg)), gLblX, gLblY, 26, pa, P.gold, 'center', 'number');

  // ── Left half: Ultra-clean floating Eq 11–12 derivation + luminous blue→cyan→green MMA Tile Rows ──
  const L = 104;
  const rA = on(b, 'ratio', 20);
  const gDef = `${vG} = \\frac{H_{q}}{H_{kv}}`, gW = texW(gDef, 46);
  tex(g, gDef, L, 132, 46, {align:'left', a:rA, write:on(b, 'ratio', 48)});
  surround(g, [L-12, 82, gW+24, 100], P.gold, on(b, 'ratio', 36)*(1-on(b, 'eq11', 28)), 1.5);
  ink(g, 'Q/KV 头比', L+gW+26, 132, 24, on(b, 'ratio', 30), P.gloss, 'left');

  // Compact symbol definitions.
  tex(g, 'N', L, 224, 32, {align:'left', a:on(b, 'seq', 16), write:on(b, 'seq', 30)});
  ink(g, '序列长度', L+texW('N', 32)+14, 224, 21, on(b, 'seq', 24), P.gloss, 'left');
  tex(g, `k\\,${vB}`, 280, 224, 32, {align:'left', a:on(b, 'blocks', 16), write:on(b, 'blocks', 30)});
  ink(g, '选中词元', 280+texW(`k\\,${vB}`, 32)+14, 224, 21, on(b, 'blocks', 24), P.gloss, 'left');
  tex(g, `${vD}`, 516, 224, 32, {align:'left', a:on(b, 'dims', 16), write:on(b, 'dims', 30)});
  ink(g, '键/值维度', 516+texW(vD, 32)+14, 224, 21, on(b, 'dims', 24), P.gloss, 'left');

  // Quiet vertical Manim brace tying Eq 11 & Eq 12 together.
  const e11 = on(b, 'eq11', 16), e12 = on(b, 'eq12', 16);
  const domF = at(b, 'dominate');
  // Strict >= 8-frame zero-overlap separation between IO = ... and IO ≈ ...!
  const domOut = 1-ramp(f, domF, 12);
  const domIn = ramp(f, domF+20, 16);
  braceV(g, L-24, 302, 502, -1, P.axis, base*mix(.35, .85, e11), 14, 1.5, true);

  ink(g, 'Eq 11', L, 294, 18, e11*.65, P.gloss, 'left', 'source');
  const lhs11 = `${vF} =`;
  tex(g, lhs11, L, 348, 40, {align:'left', a:e11, write:on(b, 'eq11', 48)});
  tex(g, `2\\,H_{q}\\,N\\,k\\,${vB}\\,${vD}`, L+texW(lhs11, 40)+16, 348, 40,
    {align:'left', a:on(b, 'rhs11', 16), write:on(b, 'rhs11', 48)});

  ink(g, 'Eq 12', L, 420, 18, e12*.65, P.gloss, 'left', 'source');
  tex(g, `${vIO} = H_{q}N(s_{Q}+s_{O}) + H_{kv}\\,N\\,k\\,${vB}\\,${vS}`, L, 472, 34,
    {align:'left', a:e12*domOut, write:on(b, 'eq12', 48)});
  tex(g, `${vIO} \\approx \\textcolor{${P.axis}}{H_{q}N(s_{Q}+s_{O})} + H_{kv}\\,N\\,k\\,${vB}\\,${vS}`, L, 472, 34,
    {align:'left', a:e12*domIn});
  ink(g, '查询头沿行打包复用 KV', L, 524, 20, on(b, 'rows', 30), P.gloss, 'left');

  // Cancellation → clean hero arithmetic intensity framed by thin gold SurroundingRectangle.
  const res = on(b, 'simplify', 16), resLit = on(b, 'result', 30);
  const heroTex = `\\frac{${vF}}{${vIO}} \\approx \\frac{2\\,${vG}\\,${vD}}{${vS}}`;
  const heroW = texW(heroTex, 48);
  tex(g, heroTex, L+14, 634, 48, {align:'left', a:res, write:on(b, 'simplify', 56)});
  surround(g, [L-4, 574, heroW+36, 120], P.gold, resLit, 1.5, true);
  ink(g, '算术强度', L+heroW+48, 634, 22, resLit, P.gold, 'left');

  // Luminous continuous blue → cyan → green MMA Tile Rows strip underneath (8 groups of 16 rows = 128).
  const rowsA = base*mix(.30, 1, on(b, 'rows', 30)), fill = 2**lg/128;
  const SW = 720, SY = 780, SH = 36, fw = SW*fill;
  ink(g, 'MMA Tile Rows', L, SY-26, 22, rowsA, P.white, 'left');
  ink(g, 'G = '+String(Math.round(2**lg)), L+SW, SY-26, 24, rowsA, P.gold, 'right', 'number');
  matte(g, [L, SY, SW, SH], P.blue, rowsA, {fill2:P.lightCyan, fillAlpha:.16, line:P.white, st:1});
  const fw1 = Math.min(fw, SW/2), fw2 = Math.max(0, fw-SW/2);
  if (fw1 > 1) grad(g, [L, SY, fw1, SH], P.blue, P.cyan, rowsA, {line:P.white, st:.9});
  if (fw2 > 1) grad(g, [L+SW/2, SY, fw2, SH], P.cyan, P.green, rowsA, {line:P.white, st:.9});
  if (SW-fw > 4) g.rect([L+fw, SY, SW-fw, SH], P.coral, 1.3, rowsA*clamp((1-fill)*6)*.75, false, true);
  for (let i = 1; i < 8; i++) g.line([L+SW*i/8, SY, L+SW*i/8, SY+SH], P.white, 1, .55*rowsA);
  g.rect([L, SY, SW, SH], P.white, 1.35, rowsA, true);
  ink(g, '零填充', L+SW, SY+SH+30, 24, on(b, 'padding', 30), P.green, 'right');
}

// ── 4.3: SFU Exponential Wall & 3D Dual-Surface d_h = 256 Golden Valley (Eq 13) ──
const sfu3 = (u:number) => .10+1.35*Math.exp(-3.5*u);
const chip3 = (u:number) => .05+.180*Math.exp(6*(u-2/3));
const wv3 = (v:number) => .90+.20*v;
const hX = (u:number) => -2.3+4.6*u, hY = (v:number) => -1.2+2.4*v;
const ZC = 1.42;

export function sfuWall(g:Stage, b:Clock) {
  const f = b.frame;
  const A = off(b, 'wider', 38), B = on(b, 'wider', 50);

  // Eq 13 ratio persists cleanly from Phase A into Phase B as the centered floating hero equation.
  const eqShift = ramp(f, at(b, 'wider'), 65);
  const eq13Ratio = `\\frac{${vF}}{${vNexp}} = 2\\,${vD}`;
  tex(g, eq13Ratio, mix(1420, 960, eqShift), mix(376, 98, eqShift), mix(54, 46, eqShift),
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
      g.poly([...cm, [cm[cm.length-1][0], CY+CH], [CX, CY+CH]], {fill:P.cyan, fill2:P.bg, a:A, fillAlpha:.22, main:true});
      g.poly([...cs, [cs[cs.length-1][0], CY+CH], [CX, CY+CH]], {fill:P.coral, fill2:P.bg, a:A, fillAlpha:.26, main:true});
      g.path(cm, P.cyan, 4, A, true);
      g.path(cs, P.coral, 4, A, true);
    }
    ink(g, 'Tensor Core / MMA', CX+CW-24, CY+28, 24, grow*A, P.cyan, 'right');
    ink(g, 'SFU exp()', CX+CW-14, CY+CH-82, 24, grow*A, P.coral, 'right');

    // FP8 and FP4 milestones along MMA curve.
    const dotAt = (u:number, label:string, a:number, gLit=0) => {
      if (a <= .002) return;
      const py = CY+CH-(CH-22)*(Math.exp(3.1*u)-1)/(Math.exp(3.1)-1), px = CX+CW*u;
      g.dot(px, py, 8, P.gold, a, true, gLit);
      g.dot(px, py, 3, P.white, a);
      ink(g, label, px-16, py-24, 22, a, P.gold, 'right', 'number');
    };
    dotAt(.62, 'FP8', on(b, 'fp8', 24)*A, 5);
    dotAt(.88, 'FP4', ramp(f, at(b, 'fp8')+54, 24)*A, 5);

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

    // d_h preview ruler along bottom of Phase A with luminous coral→bg SFU wall zone.
    const RU0 = 260, RU1 = 1660, RY = 790;
    grad(g, [RU0, RY-14, (RU1-RU0)*.34, 28], P.coral, P.bg, on(b, 'wall', 36)*A*.75, {line:P.bg, st:0});
    g.line([RU0, RY, RU1, RY], P.axis, 2, ax, false, true);
    ([[64, 0], [128, 1/3], [256, 2/3], [512, 1]] as const).forEach(([v, u]) => {
      const x = mix(RU0, RU1, u);
      g.line([x, RY-8, x, RY+8], P.white, 1.6, ax);
      ink(g, String(v), x, RY+34, 22, ax, P.gloss, 'center', 'number');
    });
    tex(g, vDh, RU0-28, RY, 32, {a:ax, align:'right'});
  }

  if (B <= .002) return;

  // Phase B: Enriched 3D Dual-Surface Trade-Off Landscape (SFU Coral-Orange Wall vs Backward Purple-Magenta SRAM)
  // paired with a crisp luminous On-Chip SRAM buffer stack on the right!
  const yaw = mix(-.54, -.28, lin(f, at(b, 'wider'), b.row.frames-at(b, 'wider')));
  const cam = makeCam3D({yaw, pitch:.42, dist:7.9, cx:810, cy:468, scale:1240, target:[0, 0, .58]});
  drawGrid3D(g, cam, {
    xRange:[-2.3, 2.3], yRange:[-1.2, 1.2], stepX:4.6/3, stepY:.6,
    color:P.blue, borderColor:P.cyan, a:.18*B, borderAlpha:.62*B,
  });
  drawAxes3D(g, cam, {
    xRange:[-2.3, 2.65], yRange:[-1.2, 1.2], zRange:[0, 1.55], origin:[-2.3, -1.2, 0],
    ticks:0, color:P.white, a:.85*B,
  });

  const chipOn = on(b, 'backward', 55);
  drawSurfaces3D(g, cam, [
    {fn:(u, v) => [hX(u), hY(v), sfu3(u)*wv3(v)], uRange:[0, 1], vRange:[0, 1], opts:{
      nu:18, nv:14, color:P.coral, color2:P.orange, wireColor:P.coral, wireSt:.55, zClip:[0, ZC], yMaxScreen:860, a:.62*B,
    }},
    {fn:(u, v) => [hX(u), hY(v), chip3(u)*wv3(v)], uRange:[0, 1], vRange:[0, 1], opts:{
      nu:18, nv:14, color:P.purple, color2:P.magenta, wireColor:P.purple, wireSt:.55, zClip:[0, ZC], yMaxScreen:860, a:.60*B*chipOn,
    }},
  ]);

  // Axis ticks & labels clear of all 3D lines, borders, and surfaces.
  ([[64, 0], [128, 1/3], [256, 2/3], [512, 1]] as const).forEach(([v, u]) => {
    const [x, y] = proj(cam, [hX(u), -1.2-.36, 0]);
    ink(g, String(v), x, y, 22, B, v === 256 ? P.gold : P.gloss, 'center', 'number');
  });
  { const [x, y] = proj(cam, [2.92, -1.2, 0]); tex(g, vDh, x+10, y+6, 32, {a:B, align:'left'}); }
  { const [x, y] = proj(cam, [-2.3, -1.2, 1.96]); ink(g, 'Bottleneck Pressure', Math.max(110, x-160), Math.min(258, y-22), 20, B, P.gloss, 'left'); }
  ink(g, 'SFU Softmax Wall', 450, 214, 24, B, P.coral, 'left');
  ink(g, 'Backward On-Chip SRAM', 1430, 214, 24, B*chipOn, P.purple, 'right');

  // Golden valley seam at d_h = 256 + dashed floor projection.
  const set = on(b, 'setting', 40), d256 = on(b, 'd256', 30);
  const valley:Vec3[] = Array.from({length:17}, (_, i) => {
    const v = i/16;
    return [hX(2/3), hY(v), sfu3(2/3)*wv3(v)+.015] as Vec3;
  });
  drawCurve3D(g, cam, valley, P.gold, {st:4, a:set, main:true});
  drawCurve3D(g, cam, valley.map(([x, y]) => [x, y, 0] as Vec3), P.gold, {st:1.8, a:.68*set, dashed:true});

  // Operating bead sweeps right from 64 → 512 (hits backward overflow) → settles in golden valley at d_h = 256!
  const wide = ramp(f, at(b, 'wider'), 220);
  const back = ramp(f, at(b, 'shrink'), 95);
  const settle = ramp(f, at(b, 'setting'), 90);
  const u = mix(mix(mix(.06, .93, wide), .82, back), 2/3, settle);
  const z = Math.max(sfu3(u), mix(0, chip3(u), chipOn))*wv3(.5)+.02;
  const pt = proj(cam, [hX(u), hY(.5), z]), ft = proj(cam, [hX(u), hY(.5), 0]);
  g.line([pt[0], pt[1]+10, ft[0], ft[1]], P.gold, 1.5, .68*B, false, false, true);
  g.dot(ft[0], ft[1], 4.5, P.gold, .8*B);
  g.dot(pt[0], pt[1], 11.5, P.gold, B, true, 6);
  g.dot(pt[0], pt[1], 4, P.white, B);

  // Sweet-spot callout floating cleanly in open black sky directly above the golden valley.
  const tag = `${vDh} = 256`, tw = texW(tag, 44);
  const tagX = 870, tagY = 198;
  tex(g, tag, tagX, tagY, 44, {a:on(b, 'setting', 16), write:on(b, 'setting', 48)});
  surround(g, [tagX-tw/2-18, tagY-34, tw+36, 66], P.gold, d256, 1.5);
  ink(g, '双向甜点', tagX, tagY+56, 22, d256, P.gold);

  // Luminous On-Chip SRAM buffer stack on the right showing operands + intermediates + accumulators.
  if (chipOn > .002) {
    const BX = 1600, BW = 176, BY0 = 660;
    const shrink = ramp(f, at(b, 'shrink'), 70), settleS = ramp(f, at(b, 'setting'), 70);
    const load = mix(mix(.48, 1.15, shrink), .72, settleS);
    ink(g, 'On-Chip SRAM', BX+BW/2, 268, 20, B*chipOn, P.gloss);
    g.rect([BX, 294, BW, 366], P.axis, 1.4, B*chipOn, true);
    const segH = 360*Math.min(load, 1)/3;
    grad(g, [BX+4, BY0-segH, BW-8, segH-3], P.blue, P.cyan, B*chipOn, {dir:'y', line:P.white, st:1});
    grad(g, [BX+4, BY0-2*segH, BW-8, segH-3], P.purple, P.magenta, B*chipOn, {dir:'y', line:P.white, st:1});
    grad(g, [BX+4, BY0-3*segH, BW-8, segH-3], P.gold, P.orange, B*chipOn, {dir:'y', line:P.white, st:1});
    ink(g, 'Q, K, V', BX+BW/2, BY0-segH*.5, 20, B*chipOn, P.bg);
    ink(g, 'P, S', BX+BW/2, BY0-segH*1.5, 20, B*chipOn, P.bg);
    ink(g, 'dQ, dK, dV', BX+BW/2, BY0-segH*2.5, 20, B*chipOn, P.bg);
    const over = shrink*(1-settleS);
    ink(g, 'Tiles Shrink', BX+BW/2, 694, 20, B*over, P.coral);
  }
}
