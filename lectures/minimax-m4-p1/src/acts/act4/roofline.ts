// Act 4.1–4.3: the sparse-speed myth, Eq 11–12 on a 3D roofline surface, Eq 13 and the SFU wall.
import {drawAxes3D, drawCurve3D, drawGrid3D, drawSurfaces3D, makeCam3D, type Cam3D, type Vec3} from '../../cinema3d';
import {
  Clock, Stage, P, at, clamp, dial, dimTo, ink, intervals, lin, mix, off, on, ramp, tex, texW, trace,
  vB, vD, vDh, vF, vG, vIO, vNexp, vS, type XY,
} from './kit';

const proj = (cam:Cam3D, p:Vec3):XY => { const q = cam.project(p); return [q.x, q.y]; };

// ── 4.1 ─────────────────────────────────────────────────────────────────────
// Log–log roofline: x ∈ [0,1] is log intensity, the ridge sits at RU.
const RX0 = 300, RX1 = 1240, RFLOOR = 800, RTOP = 350, RLOW = 770, RU = .56;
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
  g.camera(mix(1, 1.03, ramp(f, at(b, 'sparsity'), 1100)), 0, 0, [960, 520]);
  // A · chapter card.
  const card = clamp(f/16)*off(b, 'selecting', 36);
  if (card > 0) {
    const L = 430*ramp(f, 0, 50);
    g.line([960-L, 470, 960+L, 470], P.gold, 2.5, card, false, false, false, 10);
    ink(g, 'ACT 4', 960, 330, 104, card*ramp(f, 4, 30), P.white, 'center', 'anchor');
    ink(g, 'MSA2 硬件 Roofline 与 4 KiB SSD 页对齐', 960, 530, 44, card*on(b, 'act', 30), P.white);
    ink(g, 'MSA2 Hardware Roofline & 4 KiB SSD Alignment', 960, 600, 30, card*on(b, 'act', 40), P.gloss);
    ink(g, '§3.1 · pp. 11–14', 960, 410, 30, card*on(b, 'section', 30), P.gold, 'center', 'source');
  }
  // B · fewer tokens: a Part-3 interval bar keeps 1 of 20 cells lit.
  const bar = on(b, 'selecting', 30)*dimTo(1-on(b, 'sparsity', 60), .55);
  const cut = ramp(f, at(b, 'selecting')+54, 50);
  intervals(g, [260, 128, 1400, 46], 20, bar, {lit:i => i === 12 ? 1 : 1-cut, base:.3});
  ink(g, 'Fewer Tokens · 选得少', 260, 92, 30, on(b, 'selecting', 30), P.white, 'left');
  ink(g, '≠ Faster · 不等于更快', 1660, 92, 30, on(b, 'faster', 24), P.coral, 'right');
  // C · roofline.
  const ax = on(b, 'sparsity', 40), slope = ramp(f, at(b, 'memory')-10, 60), roof = ramp(f, at(b, 'matrix'), 60);
  g.line([RX0, RFLOOR, RX1+14, RFLOOR], P.white, 2, ax, false, true);
  g.line([RX0, RFLOOR, RX0, 288], P.white, 2, ax, false, true);
  g.path([[RX1+14, RFLOOR], [RX1, RFLOOR-7], [RX1, RFLOOR+7], [RX1+14, RFLOOR]], P.white, 2, ax);
  g.path([[RX0, 288], [RX0-7, 302], [RX0+7, 302], [RX0, 288]], P.white, 2, ax);
  ink(g, 'TFLOP/s · 实测吞吐', RX0, 270, 24, ax, P.gloss, 'left');
  ink(g, 'Arithmetic Intensity · 算术强度 (FLOPs/Byte)', 770, 838, 24, ax, P.gloss);
  g.poly([[RX0, RFLOOR], [RX0, RLOW], [rX(RU), RTOP], [rX(RU), RFLOOR]], {fill:P.coral, fill2:P.bg, a:slope, fillAlpha:.22});
  g.poly([[rX(RU), RFLOOR], [rX(RU), RTOP], [RX1, RTOP], [RX1, RFLOOR]], {fill:P.green, fill2:P.bg, a:roof, fillAlpha:.16});
  g.path(trace(roofPts(0, RU, 8), slope), P.coral, 5, slope > 0 ? 1 : 0, true, false, 12);
  g.path(trace(roofPts(RU, 1, 8), roof), P.green, 5, roof > 0 ? 1 : 0, true, false, 12);
  g.line([rX(RU), RTOP, rX(RU), RFLOOR], P.axis, 1.5, .7*roof, false, false, true);
  ink(g, 'Memory-Bound Slope · 内存受限', 560, 765, 26, on(b, 'memory', 30), P.coral, 'left');
  ink(g, 'Compute Roof · 算力平台', 1236, 316, 26, on(b, 'matrix', 30)*off(b, 'msa2', 30), P.green, 'right');
  // Dense reference sits on the roof.
  const dense = on(b, 'latency', 30);
  g.dot(rX(.8), RTOP, 10, P.white, dense, true, 8);
  ink(g, 'Dense · 稠密', rX(.8), 392, 24, dense*off(b, 'msa2', 30), P.white);
  // The sparse point slides down into the memory-bound slope, then four knobs lift it back.
  const fall = ramp(f, at(b, 'weak'), 230);
  let u = mix(.8, .17, fall);
  KNOBS.forEach(({cue}) => { u += (.8-.17)/4*ramp(f, at(b, cue), 54); });
  const sp = on(b, 'weak', 20), sx = rX(u), sy = rY(u), healed = clamp((u-.17)/.63)*on(b, 'ratio', 10);
  if (sp > 0) {
    g.path(roofPts(Math.min(u, .8), .8, 30), P.coral, 2, .55*sp*(1-healed), false, true);
    if (sy > RTOP+24) g.line([sx, RTOP+6, sx, sy-16], P.gold, 2.5, sp*(1-healed), true, false, true);
    g.dot(sx, sy, 13, P.coral, sp*(1-healed), true, 14);
    g.dot(sx, sy, 13, P.green, sp*healed, true, 14);
    g.dot(sx, sy, 4.5, P.white, sp);
    ink(g, 'Sparse · 稀疏', sx+22, sy+38, 26, sp*clamp((.5-u)/.06)*clamp(1-4*healed), P.coral, 'left');
    ink(g, 'MSA2', sx+22, sy+38, 26, sp*clamp(4*healed-1), P.green, 'left');
  }
  ink(g, 'Low KV Reuse → Low Intensity · 复用不足拖垮算术强度', 770, 220, 26,
    on(b, 'weak', 30)*off(b, 'msa2', 30), P.gold);
  // D · MMA tile inset: few useful rows, padding and masks swallow the gain.
  const ins = on(b, 'mma', 36)*off(b, 'msa2', 34);
  if (ins > 0) {
    const TX = 1340, TY = 330, TW = 280, rows = 8, rh = 35;
    g.bezier([sx+16, sy-6], [sx+260, sy-180], [TX-220, TY+300], [TX-6, TY+140], P.lightCyan,
      {st:2, a:.8*ins, t:ramp(f, at(b, 'mma'), 40), dashed:true, arrow:true});
    ink(g, 'MMA Tile · 矩阵瓦片', TX+TW/2, 296, 26, ins, P.white);
    g.rect([TX, TY, TW, rows*rh], P.white, 1.5, ins, true);
    for (let r = 0; r < rows; r++) {
      const y = TY+r*rh;
      if (r < 2) g.gradRect([TX+4, y+4, TW-8, rh-8], P.cyan, P.green, {a:ins, glow:6});
      else g.rect([TX+4, y+4, TW-8, rh-8], P.coral, 1.5, ins*on(b, 'padding', 24)*.85, false, true);
    }
    const mask = on(b, 'masking', 30)*ins;
    g.poly([[TX+TW*.35, TY], [TX+TW, TY], [TX+TW, TY+rows*rh*.65]], {fill:P.purple, a:mask, fillAlpha:.38, line:P.purple, st:1.5});
    ink(g, 'Mask · 掩码', TX+TW+20, TY+50, 26, mask, P.purple, 'left');
    ink(g, 'Padding · 填充', TX+TW+20, TY+200, 26, ins*on(b, 'padding', 24), P.coral, 'left');
    const gain = mix(1, .12, ramp(f, at(b, 'wipe'), 70));
    g.gradRect([TX, 660, TW*gain, 26], P.green, P.cyan, {a:ins*on(b, 'mma', 30)});
    g.rect([TX, 660, TW, 26], P.axis, 1, ins);
    ink(g, 'Sparse Gain · 稀疏红利', TX+TW/2, 712, 24, ins, P.gloss);
  }
  // E · MSA2 calibrates four knobs in order.
  const kn = on(b, 'msa2', 36);
  if (kn > 0) {
    ink(g, 'MSA2 · 4 Hardware Knobs · 4 个硬件旋钮', 1590, 296, 26, kn*mix(.6, 1, on(b, 'knobs', 30)), P.white, 'center');
    const labels = [
      () => tex(g, `${vG} = H_{q}/H_{kv}`, 1430, 372-16, 32, {a:kn, align:'left', write:on(b, 'ratio', 48)}),
      () => tex(g, `${vDh}`, 1430, 490-16, 36, {a:kn, align:'left', write:on(b, 'head', 48)}),
      () => ink(g, 'Shared-KV · Q-outer', 1430, 608-16, 30, kn*on(b, 'shared', 30), P.cyan, 'left'),
      () => tex(g, `${vB}`, 1430, 726-16, 36, {a:kn, align:'left', write:on(b, 'block', 48)}),
    ];
    const gloss = ['Q/KV 头比 · Head Ratio', '头维度 · Head Dimension', '反向遍历 · Traversal', 'KV 块大小 · Block Size'];
    KNOBS.forEach(({cue, color}, i) => {
      const y = 372+118*i, t = on(b, cue, 50);
      dial(g, 1378, y, 22, t, color, kn, t);
      labels[i]();
      ink(g, gloss[i], 1430, y+30, 22, kn*mix(.45, 1, t), P.gloss, 'left');
    });
  }
}

// ── 4.2 ─────────────────────────────────────────────────────────────────────
// Roofline surface over (log₂ G, d_k + d_v): a cyan slope folds into a green compute plateau.
const ZR = 1.35;
const I2 = (u:number, v:number) => .72*u+.28*v;
const zRoof = (u:number, v:number) => Math.min(ZR, .15+2*I2(u, v));
const gX = (u:number) => -2+4*u, gY = (v:number) => -1.5+3*v;
const V_D = .5;

export function intensity(g:Stage, b:Clock) {
  const f = b.frame;
  const yaw = mix(-.78, -.5, lin(f, 0, b.row.frames));
  const cam = makeCam3D({yaw, pitch:.36, dist:7.4, cx:1370, cy:500, scale:1050, target:[0, 0, .62]});
  const base = clamp(f/18), surf = on(b, 'ratio', 70);
  drawGrid3D(g, cam, {xRange:[-2, 2], yRange:[-1.5, 1.5], stepX:4/7, stepY:.5, a:.26*base, borderAlpha:.7*base});
  drawAxes3D(g, cam, {xRange:[-2, 2.25], yRange:[-1.5, 1.75], zRange:[0, 1.75], origin:[-2, -1.5, 0], ticks:0, a:.85*base});
  const fn = (u:number, v:number):Vec3 => [gX(u), gY(v), zRoof(u, v)];
  drawSurfaces3D(g, cam, [
    {fn, uRange:[0, 1], vRange:[0, 1], opts:{nu:18, nv:16, color:P.cyan, wireColor:P.lightCyan, wireSt:.6, yMaxScreen:860,
      opacityFn:(_u, _v, z, shade) => z < ZR-1e-3 ? .62*surf*shade : 0}},
    {fn, uRange:[0, 1], vRange:[0, 1], opts:{nu:18, nv:16, color:P.green, wireColor:P.green, wireSt:.6, yMaxScreen:860,
      opacityFn:(_u, _v, z, shade) => z >= ZR-1e-3 ? .55*surf*shade : 0}},
  ]);
  // Ridge where the slope meets the roof.
  const ridge:Vec3[] = Array.from({length:21}, (_, i) => { const v = i/20; return [gX((.6-.28*v)/.72), gY(v), ZR] as Vec3; });
  drawCurve3D(g, cam, ridge, P.white, {st:2.5, a:.75*surf, dashed:true});
  // Axis labels and G ticks.
  const ta = base*.95;
  ([[1, 0], [8, 3/7], [16, 4/7], [128, 1]] as const).forEach(([n, u]) => {
    const [x, y] = proj(cam, [gX(u), -1.5-.32, 0]);
    ink(g, String(n), x, y, 24, ta, n === 128 ? P.gold : P.gloss, 'center', 'number');
  });
  { const [x, y] = proj(cam, [1.25, -2.5, 0]), w = texW(`${vG} = H_{q}/H_{kv}`, 30); tex(g, `${vG} = H_{q}/H_{kv}`, Math.min(1890-w/2, x), y, 30, {a:ta}); }
  { const [x, y] = proj(cam, [-2, 1.95, 0]); tex(g, vD, x-6, y-6, 30, {a:ta, align:'right'}); }
  { const [x, y] = proj(cam, [-2, -1.5, 1.95]); ink(g, 'TFLOP/s', x, y-14, 24, ta, P.gloss); }
  // The operating point climbs as G grows: 1 → 16 → 128 (log₂ space).
  const lg = mix(mix(0, 4, ramp(f, at(b, 'reuse'), 90)), 7, ramp(f, at(b, 'setting'), 80));
  const uG = lg/7, pa = on(b, 'ratio', 40);
  const trail:Vec3[] = Array.from({length:25}, (_, i) => { const u = uG*i/24; return [gX(u), gY(V_D), zRoof(u, V_D)+.02] as Vec3; });
  drawCurve3D(g, cam, trail, P.gold, {st:3.5, a:pa, glow:10, main:true});
  const pt = proj(cam, [gX(uG), gY(V_D), zRoof(uG, V_D)+.02]), ft = proj(cam, [gX(uG), gY(V_D), 0]);
  g.line([pt[0], pt[1], ft[0], ft[1]], P.gold, 1.5, .7*pa, false, false, true);
  g.dot(ft[0], ft[1], 5, P.gold, .8*pa);
  g.dot(pt[0], pt[1], 13, P.gold, pa, true, 18);
  g.dot(pt[0], pt[1], 4.5, P.white, pa);
  ink(g, 'G = '+String(Math.round(2**lg)), pt[0]+24, pt[1]-34, 30, pa, P.gold, 'left', 'number');

  // Left column: the derivation, written beat by beat.
  const L = 96;
  const accent = (y:number, c:string, a:number) => g.data([L-26, y-26, 6, 52], c, a);
  accent(150, P.gold, on(b, 'ratio', 30));
  tex(g, `${vG} = \\frac{H_{q}}{H_{kv}}`, L, 150, 48, {align:'left', write:on(b, 'ratio', 48), a:on(b, 'ratio', 16)});
  ink(g, 'Q/KV 头比 · Head Ratio', L+texW(`${vG} = \\frac{H_{q}}{H_{kv}}`, 48)+28, 150, 26, on(b, 'ratio', 30), P.gloss, 'left');
  // Symbols.
  tex(g, 'N', L, 250, 36, {align:'left', a:on(b, 'seq', 16), write:on(b, 'seq', 30)});
  ink(g, '序列长度', L+texW('N', 36)+20, 250, 24, on(b, 'seq', 24), P.gloss, 'left');
  tex(g, `k \\times ${vB}`, 290, 250, 36, {align:'left', a:on(b, 'blocks', 16), write:on(b, 'blocks', 30)});
  ink(g, '选中词元', 290+texW(`k \\times ${vB}`, 36)+20, 250, 24, on(b, 'blocks', 24), P.gloss, 'left');
  tex(g, `${vD}`, 560, 250, 36, {align:'left', a:on(b, 'dims', 16), write:on(b, 'dims', 30)});
  ink(g, '键/值维度', 560+texW(vD, 36)+20, 250, 24, on(b, 'dims', 24), P.gloss, 'left');
  // Eq 11.
  const e11 = on(b, 'eq11', 16);
  accent(372, P.cyan, e11);
  ink(g, 'Eq 11', L, 314, 22, e11, P.gloss, 'left');
  const lhs11 = `${vF} =`;
  tex(g, lhs11, L, 376, 46, {align:'left', a:e11, write:on(b, 'eq11', 48)});
  tex(g, `2\\,H_{q}\\,N\\,k\\,${vB}\\,${vD}`, L+texW(lhs11, 46)+22, 376, 46,
    {align:'left', a:on(b, 'rhs11', 16), write:on(b, 'rhs11', 48)});
  // Eq 12, then the KV read dominates (the Q/O term greys out).
  const e12 = on(b, 'eq12', 16), dom = on(b, 'dominate', 36);
  accent(500, P.orange, e12);
  ink(g, 'Eq 12', L, 442, 22, e12, P.gloss, 'left');
  tex(g, `${vIO} = H_{q}N(s_{Q}+s_{O}) + H_{kv}\\,N\\,k\\,${vB}\\,${vS}`, L, 504, 40,
    {align:'left', a:e12*(1-dom), write:on(b, 'eq12', 48)});
  tex(g, `${vIO} \\approx \\textcolor{${P.axis}}{H_{q}N(s_{Q}+s_{O})} + H_{kv}\\,N\\,k\\,${vB}\\,${vS}`, L, 504, 40,
    {align:'left', a:e12*dom});
  ink(g, 'Query Heads Pack Along Rows · 查询头沿行打包复用 KV', L, 556, 22, on(b, 'rows', 30), P.gloss, 'left');
  // The cancellation: F/IO collapses to the clean intensity.
  const res = on(b, 'simplify', 16);
  tex(g, `\\frac{${vF}}{${vIO}} \\approx \\frac{2\\,${vG}\\,${vD}}{${vS}}`, L, 668, 54,
    {align:'left', a:res, write:on(b, 'simplify', 56), glow:12*on(b, 'result', 30)});
  g.line([L, 742, L+texW(`\\frac{${vF}}{${vIO}} \\approx \\frac{2\\,${vG}\\,${vD}}{${vS}}`, 54), 742], P.gold, 2.5,
    on(b, 'result', 30), false, true, false, 10);
  // MMA tile rows: G query heads fill 8 groups of 16 rows; G = 128 leaves zero padding.
  const rows = on(b, 'rows', 36), fill = 2**lg/128;
  ink(g, 'MMA Tile Rows · 瓦片行', L, 766, 24, rows, P.white, 'left');
  intervals(g, [L, 790, 740, 38], 8, rows, {base:.18, lit:i => clamp(fill*8-i)});
  g.rect([L+740*fill, 790, 740*(1-fill), 38], P.coral, 1.5, rows*clamp((1-fill)*6), false, true);
  ink(g, 'G = '+String(Math.round(2**lg)), L+740, 764, 26, rows, P.gold, 'right', 'number');
  ink(g, 'Zero Padding · 零填充', L+740, 856, 26, on(b, 'padding', 30), P.green, 'right');
}

// ── 4.3 ─────────────────────────────────────────────────────────────────────
// Exponential pressure s(u) falls with head dimension; on-chip pressure c(u) rises; they cross at d_h = 256.
const sfu = (u:number) => .10+1.4*Math.exp(-3.5*u);
const chip = (u:number) => .05+.186*Math.exp(6*(u-2/3));
const wv = (v:number) => .9+.2*v;
const hX = (u:number) => -2.4+4.8*u, hY = (v:number) => -1.3+2.6*v;
const ZC = 1.45;

export function sfuWall(g:Stage, b:Clock) {
  const f = b.frame;
  const A = off(b, 'wider', 40), B = on(b, 'wider', 60);
  // A · asymmetric scaling (Zadouri et al., 2026): shapes only, no invented values.
  if (A > 0) {
    const CX = 120, CY = 170, CW = 780, CH = 370, ax = clamp(f/18)*A;
    g.line([CX, CY+CH, CX+CW, CY+CH], P.white, 2, ax, false, true);
    g.line([CX, CY+CH, CX, CY-12], P.white, 2, ax, false, true);
    ink(g, 'GPU Generations · 硬件世代', CX+CW/2-120, CY+CH+32, 22, ax, P.gloss);
    ink(g, 'Throughput · 吞吐', CX, CY-36, 22, ax, P.gloss, 'left');
    ink(g, 'Zadouri et al., 2026', CX+CW, CY+CH+32, 18, ax, P.gloss, 'right', 'source');
    const mma:XY[] = [], sf:XY[] = [];
    for (let i = 0; i <= 40; i++) {
      const u = i/40;
      mma.push([CX+CW*u, CY+CH-(CH-20)*(Math.exp(3*u)-1)/(Math.exp(3)-1)]);
      sf.push([CX+CW*u, CY+CH-(CH-20)*.14*u]);
    }
    const grow = ramp(f, at(b, 'matrix'), 150);
    if (grow > 0) {
      const cm = trace(mma, grow), cs = trace(sf, grow);
      g.poly([...cm, [cm[cm.length-1][0], CY+CH], [CX, CY+CH]], {fill:P.cyan, fill2:P.bg, a:A, fillAlpha:.24});
      g.poly([...cs, [cs[cs.length-1][0], CY+CH], [CX, CY+CH]], {fill:P.coral, fill2:P.bg, a:A, fillAlpha:.3});
      g.path(cm, P.cyan, 5, A, true, false, 12);
      g.path(cs, P.coral, 5, A, true, false, 12);
    }
    ink(g, 'Tensor Core / MMA', CX+CW-50, CY+30, 26, grow*A, P.cyan, 'right');
    ink(g, 'SFU exp()', CX+CW-10, CY+CH-84, 26, grow*A, P.coral, 'right');
    // FP8 / FP4 push the MMA curve further away.
    const mark = (u:number, s:string, a:number) => {
      const p = mma[Math.round(u*40)];
      g.dot(p[0], p[1], 9, P.gold, a, true, 10);
      ink(g, s, p[0]-18, p[1]-26, 24, a, P.gold, 'right', 'number');
    };
    mark(.625, 'FP8', on(b, 'fp8', 24)*A);
    mark(.875, 'FP4', ramp(f, at(b, 'fp8')+54, 24)*A);
    const gap = on(b, 'lowprec', 40)*A, gx = CX+CW+24, top = mma[40][1], bot = sf[40][1];
    g.line([gx, bot-8, gx, mix(bot-8, top+8, gap)], P.gold, 3, gap, true, true, false, 8);
    ink(g, 'Gap Widens · 差距扩大', gx+16, CY+170, 22, gap, P.gold, 'left');
    ink(g, 'Bottleneck → Softmax exp() · 瓶颈转向指数', CX+CW/2, 630, 28, on(b, 'shifting', 36)*A, P.coral);
    // Eq 13 column.
    ink(g, 'Eq 13', 1480, 215, 24, on(b, 'eq13', 24)*A, P.gloss);
    tex(g, `${vNexp} = H_{q}\\,N\\,k\\,${vB}`, 1480, 300, 46, {a:on(b, 'eq13', 16)*A, write:on(b, 'eq13', 48)});
    ink(g, '每次指数分摊的矩阵算力 · MMA FLOPs per exp()', 1480, 545, 24, on(b, 'ratio', 30)*A, P.gloss);
    // d_h ruler: the head-dimension axis of the trade-off.
    const ru = clamp(f/18)*A, RU0 = 300, RU1 = 1620, RY = 760;
    const xOf = (u:number) => mix(RU0, RU1, u);
    g.gradRect([RU0, RY-18, (RU1-RU0)*.36, 36], P.coral, P.bg, {a:on(b, 'wall', 40)*A*.85, line:P.coral, st:0});
    g.line([RU0, RY, RU1, RY], P.white, 2.5, ru, false, true);
    ([[64, 0], [128, 1/3], [256, 2/3], [512, 1]] as const).forEach(([v, u]) => {
      g.line([xOf(u), RY-12, xOf(u), RY+12], P.white, 2, ru);
      ink(g, String(v), xOf(u), RY+42, 24, ru, P.gloss, 'center', 'number');
    });
    tex(g, vDh, RU0-34, RY, 36, {a:ru, align:'right'});
    ink(g, 'SFU Softmax Wall · 指数墙', RU0+12, RY-48, 24, on(b, 'wall', 40)*A, P.coral, 'left');
    g.dot(xOf(.12), RY, 11, P.gold, ru*on(b, 'sfu', 30), true, 10);
  }
  // The Eq 13 ratio survives the cut and docks top-left.
  {
    const m = ramp(f, at(b, 'wider'), 70);
    const latex = `\\frac{${vF}}{${vNexp}} = 2\\,${vD}`;
    tex(g, latex, mix(1480, 96+texW(latex, 40)/2, m), mix(425, 118, m), mix(62, 40, m),
      {a:on(b, 'flops', 16), write:on(b, 'flops', 56), glow:mix(12, 6, m)*on(b, 'ratio', 30)});
  }
  if (B <= 0) return;
  // B · the trade-off landscape.
  const yaw = mix(-.56, -.26, lin(f, at(b, 'wider'), b.row.frames-at(b, 'wider')));
  const cam = makeCam3D({yaw, pitch:.42, dist:7.6, cx:960, cy:425, scale:1450, target:[0, 0, .6]});
  drawGrid3D(g, cam, {xRange:[-2.4, 2.4], yRange:[-1.3, 1.3], stepX:1.6, stepY:.65, a:.28*B, borderAlpha:.7*B});
  drawAxes3D(g, cam, {xRange:[-2.4, 2.75], yRange:[-1.3, 1.3], zRange:[0, 1.65], origin:[-2.4, -1.3, 0], ticks:0, a:.85*B});
  const chipOn = on(b, 'backward', 60);
  drawSurfaces3D(g, cam, [
    {fn:(u, v) => [hX(u), hY(v), sfu(u)*wv(v)], uRange:[0, 1], vRange:[0, 1],
      opts:{nu:18, nv:16, color:P.coral, wireColor:P.coral, wireSt:.6, zClip:[0, ZC], yMaxScreen:860, a:.62*B}},
    {fn:(u, v) => [hX(u), hY(v), chip(u)*wv(v)], uRange:[0, 1], vRange:[0, 1],
      opts:{nu:18, nv:16, color:P.purple, wireColor:P.purple, wireSt:.6, zClip:[0, ZC], yMaxScreen:860, a:.6*B*chipOn}},
  ]);
  ([[64, 0], [128, 1/3], [256, 2/3], [512, 1]] as const).forEach(([v, u]) => {
    const [x, y] = proj(cam, [hX(u), -1.3-.34, 0]);
    ink(g, String(v), x, y, 24, B, v === 256 ? P.gold : P.gloss, 'center', 'number');
  });
  { const [x, y] = proj(cam, [3.0, -1.3, 0]); tex(g, vDh, x+6, y+4, 36, {a:B, align:'left'}); }
  { const [x, y] = proj(cam, [hX(.02), hY(.9), ZC]); ink(g, 'SFU Softmax Wall · 指数墙', Math.max(250, x), y-40, 26, ramp(f, at(b, 'wider')+70, 40), P.coral); }
  { const [x, y] = proj(cam, [hX(.98), hY(.9), ZC]); ink(g, 'On-Chip Overflow · 片上缓存爆仓', Math.min(1690, x), y-40, 26, chipOn, P.purple); }
  // The gold valley: where the two pressures cross, for every row of the landscape.
  const set = on(b, 'setting', 50);
  const valley:Vec3[] = Array.from({length:17}, (_, i) => { const v = i/16; return [hX(2/3), hY(v), sfu(2/3)*wv(v)+.01] as Vec3; });
  drawCurve3D(g, cam, valley, P.gold, {st:5, a:set, glow:16, main:true});
  drawCurve3D(g, cam, valley.map(([x, y]) => [x, y, 0] as Vec3), P.gold, {st:2, a:.7*set, dashed:true});
  // Pointer: wide heads first, the backward pass pushes back, then it settles at 256.
  const wide = ramp(f, at(b, 'wider'), 230), back = ramp(f, at(b, 'shrink'), 100), settle = ramp(f, at(b, 'setting'), 90);
  const u = mix(mix(mix(.08, .93, wide), .8, back), 2/3, settle);
  const z = Math.max(sfu(u), mix(0, chip(u), chipOn))*wv(.5)+.02;
  const pt = proj(cam, [hX(u), hY(.5), z]), ft = proj(cam, [hX(u), hY(.5), 0]);
  g.line([pt[0], pt[1], ft[0], ft[1]], P.gold, 1.5, .7*B, false, false, true);
  g.dot(pt[0], pt[1], 13, P.gold, B, true, 16);
  g.dot(pt[0], pt[1], 4.5, P.white, B);
  const top = proj(cam, [hX(2/3), hY(1), sfu(2/3)*wv(1)]);
  tex(g, `${vDh} = 256`, top[0]+40, top[1]-118, 54, {a:on(b, 'setting', 16), write:on(b, 'setting', 48), glow:14*on(b, 'd256', 30), align:'left'});
  ink(g, 'Sweet Spot · 双向甜点', top[0]+40, top[1]-62, 26, on(b, 'd256', 30), P.gold, 'left');
}
