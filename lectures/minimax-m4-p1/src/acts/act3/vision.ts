// Act 3.1–3.4 · Refined 3Blue1Brown Cinema:
// dynamic 28px alignment & 631M ViT, within-segment bidirectional mask, enriched 3D RoPE (Eq 7), 4×/8× compression (Eq 8).
import {drawAxes3D, drawGrid3D, drawSurface3D, makeCam3D, type Cam3D, type Vec3} from '../../cinema3d';
import {
  Clock, Stage, P, at, arc, check, clamp, col, cross, cycle, dimTo, gradBox, gradIntervals,
  hBrace, hCtl, hPath, ink, lin, mix, off, on, packet, ramp, stairs, strike, surround, tex, texW,
  vEm, vH, vHi, vT, vTheta, vW, vZ, type XY,
} from './kit';

const proj = (cam:Cam3D, p:Vec3):XY => { const q = cam.project(p); return [q.x, q.y]; };

// ── 3.1 · Dynamic 28 px Alignment & 32-Layer 631M MiniMax ViT ───────────────
// Zero "ACT 3" card, zero slide header, zero rect glow: jewel-gradient frames snap to 28px grid → 32-slab ViT.
type FrameBox = {x:number; y:number; w0:number; h0:number; w:number; h:number; c1:string; c2:string};
const LAND:FrameBox = {x:164, y:268, w0:435, h0:255, w:448, h:252, c1:P.blue, c2:P.lightCyan};
const PORT:FrameBox = {x:656, y:268, w0:155, h0:236, w:168, h:252, c1:P.cyan, c2:P.lightCyan};
const VID:FrameBox = {x:164, y:568, w0:296, h0:152, w:308, h:168, c1:P.purple, c2:P.magenta};

function mediaFrame(g:Stage, m:FrameBox, k:number, snap:number, a:number, dx=0, dy=0, g28=0, g14=0) {
  if (a <= .002) return;
  const w = mix(m.w0*k, m.w, snap), h = mix(m.h0*k, m.h, snap), x = m.x+dx, y = m.y+dy;
  gradBox(g, [x, y, w, h], m.c1, m.c2, a, {dir:'y', line:P.white, st:1.4, fillAlpha:.38, main:true});
  // Clean geometric ridge silhouette so aspect preservation reads instantly.
  g.path([
    [x+.08*w, y+.70*h], [x+.34*w, y+.42*h], [x+.56*w, y+.62*h], [x+.78*w, y+.34*h], [x+.92*w, y+.70*h],
  ], P.white, 1.3, .38*a);
  if (g28 > .005) {
    for (let u = 28; u < w-.5; u += 28) g.line([x+u, y, x+u, y+h], P.white, 1, .45*g28*a);
    for (let v = 28; v < h-.5; v += 28) g.line([x, y+v, x+w, y+v], P.white, 1, .45*g28*a);
  }
  if (g14 > .005) {
    for (let u = 14; u < w-.5; u += 28) g.line([x+u, y, x+u, y+h], P.gloss, .8, .28*g14*a);
    for (let v = 14; v < h-.5; v += 28) g.line([x, y+v, x+w, y+v], P.gloss, .8, .28*g14*a);
  }
}

export function pathway(g:Stage, b:Clock) {
  const f = b.frame, intro = clamp(f/20);
  g.camera(mix(1, 1.014, ramp(f, at(b, 'every'), 1500)), 0, 0, [960, 450]);

  // A · Opening native multimodal convergence (dims gently to make space for the centered 28px formula).
  const topRetire = off(b, 'px28', 40);
  const topA = intro*topRetire;
  if (topA > .002) {
    const bolt = on(b, 'bolt', 28)*topRetire;
    if (bolt > .002) {
      ink(g, 'Bolt-On Vision', 1480, 114, 24, bolt, P.coral);
      strike(g, 1396, 1564, 114, on(b, 'm4', 32), bolt, P.coral);
      cross(g, 1592, 114, 11, P.coral, bolt, on(b, 'm4', 32));
    }
    const mods:[string, string, string, number][] = [
      ['text', 'Text', P.gloss, 76],
      ['images', 'Image', P.cyan, 114],
      ['videos', 'Video', P.purple, 152],
    ];
    mods.forEach(([cue, label, color, y]) => {
      const m = on(b, cue, 28)*topRetire;
      if (m <= .002) return;
      ink(g, label, 354, y, 22, m, color, 'right');
      g.dot(374, y, 4.5, color, m);
      const [p0, c1, c2, p1] = hCtl([380, y], [556, 114]);
      g.bezier(p0, c1, c2, p1, color, {st:2, a:.85*m, t:on(b, cue, 36)});
    });
    const barOn = on(b, 'videos', 36)*topRetire;
    gradIntervals(g, [560, 98, 560, 32], 10, barOn, {
      c1:P.blue, c2:P.lightCyan, hi1:P.cyan, hi2:P.green, base:.34, hi:.92,
      lit:i => clamp(ramp(f, at(b, 'videos')+4*i, 26))*.88, main:true,
    });
    ink(g, 'Unified Pre-Training · 联合预训练', 840, 70, 23, barOn, P.white);
  }

  // B · Centered floating mathematical alignment formula (pure black void, zero frame).
  const eq28 = on(b, 'px28', 22);
  tex(g, `H,\\,W = n \\times ${col(P.gold, '28\\,\\mathrm{px}')}`, 960, 92, 44, {
    a:eq28, write:on(b, 'px28', 48),
  });
  tex(g, `14\\times 14\\;\\text{Patch} \\;\\cdot\\; ${col(P.cyan, '2\\times 2\\;\\text{Merge}')}`, 960, 156, 28, {
    a:on(b, 'p14', 20), write:on(b, 'p14', 44),
  });

  // C · Left-center Figure 4 dynamic 28 px frames (always present softly from intro, spotlighted on `fig`).
  const fig = Math.max(intro*.45, on(b, 'fig', 38));
  const k = mix(1.07, 1, ramp(f, at(b, 'resized'), 60));
  const snap = ramp(f, at(b, 'align'), 56);
  const g28 = on(b, 'px28', 38), g14 = on(b, 'p14', 38);
  for (let s = 2; s >= 0; s--) {
    mediaFrame(g, VID, k, snap, fig*(s ? .38 : 1), 16*s, -16*s, s ? 0 : g28, s ? 0 : g14);
  }
  mediaFrame(g, LAND, k, snap, fig, 0, 0, g28, g14);
  mediaFrame(g, PORT, k, snap, fig, 0, 0, g28, g14);

  // Subtle gold target outline guiding the snap to 28px multiples.
  const tgt = on(b, 'align', 20)*(1-.75*snap);
  for (const m of [LAND, PORT, VID]) surround(g, [m.x, m.y, m.w, m.h], P.gold, tgt, {st:1.4, dashed:true});

  ink(g, '保持长宽比', 656, 558, 22, on(b, 'aspect', 28), P.gloss, 'left');
  ink(g, '像素预算', 656, 598, 22, on(b, 'budget', 28), P.gloss, 'left');
  ink(g, '28 px Grid · 28 像素网格', 164, 774, 22, g28, P.gold, 'left');

  // Crisp 1.5px Manim gold SurroundingRectangle gliding over 2×2 patch cells (= 28×28 px).
  const mw = on(b, 'm22', 28);
  if (mw > .002) {
    const v = (f-at(b, 'm22'))/44, tri = 13-Math.abs(13-v%26);
    const wx = LAND.x+28*(1+stairs(tri)), wy = LAND.y+28*3;
    gradBox(g, [wx, wy, 28, 28], P.gold, P.orange, mw, {dir:'y', line:P.gold, st:2, fillAlpha:.45, main:false});
    surround(g, [wx-2, wy-2, 32, 32], P.gold, mw, {st:1.8});
  }

  // D · Right-center 32-Layer 631M MiniMax ViT: 32 luminous blue→green gradient slabs directly on black.
  const vit = on(b, 'patches', 38);
  const VX = 1094, VW = 186, VY = 250, VH = 516;
  ink(g, 'MiniMax ViT', VX+VW/2, 220, 26, Math.max(intro*.22, vit), P.white);

  for (let i = 0; i < 32; i++) {
    const y = VY+VH-14-i*16;
    const la = Math.max(intro*.14, vit*ramp(f, at(b, 'layers')+4*i, 22));
    gradBox(g, [VX, y, VW, 10], P.blue, P.green, la, {dir:'x', line:P.white, st:.75, main:true});
  }

  // Clean Bezier trajectories carrying packets from the 3 aligned inputs into the ViT stack (1 hero glow bead on lane 0).
  const lanes:[XY, XY, string][] = [
    [[LAND.x+LAND.w+6, LAND.y+LAND.h/2], [VX-10, 412], P.cyan],
    [[PORT.x+PORT.w+6, PORT.y+PORT.h/2], [VX-10, 476], P.lightCyan],
    [[VID.x+VID.w+38, VID.y+36], [VX-10, 594], P.purple],
  ];
  lanes.forEach(([p0, p1, color], i) => {
    const [a0, c1, c2, d0] = hCtl(p0, p1);
    const lt = ramp(f, at(b, 'patches')+10*i, 42);
    g.bezier(a0, c1, c2, d0, color, {st:2, a:.82*vit, t:lt, arrow:lt > .96});
    if (vit > .25) {
      packet(g, hPath(p0, p1, 24), cycle(f, 84, i/3), P.gold, vit*ramp(f, at(b, 'patches')+36, 24), 5.5, i === 0 ? 6 : 0);
    }
  });

  // E · Right specification column floating directly on pure black (no boxes, no divider bars).
  const SX = 1358;
  const lay = on(b, 'layers', 24), par = on(b, 'params', 24);
  tex(g, `${col(P.green, '32')}\\;\\text{Layers}`, SX, 276, 36, {align:'left', a:lay, write:on(b, 'layers', 42)});
  ink(g, '32 层', SX+texW('32\\;\\text{Layers}', 36)+22, 276, 23, lay, P.gloss, 'left');

  tex(g, `${col(P.gold, '631\\mathrm{M}')}\\;\\text{Params}`, SX, 344, 36, {align:'left', a:par, write:on(b, 'params', 42)});
  ink(g, 'ViT-H', SX+texW('631\\mathrm{M}\\;\\text{Params}', 36)+22, 344, 23, on(b, 'vith', 26), P.gloss, 'left');

  const kept:[string, string, number][] = [
    ['preln', 'Pre-LN', 436],
    ['gelu', 'GELU', 494],
    ['biased', 'Biased Linear', 552],
  ];
  for (const [cue, label, y] of kept) {
    const a = on(b, cue, 28);
    check(g, SX+4, y, 20, P.green, a);
    ink(g, label, SX+34, y, 23, a, P.white, 'left');
  }

  const dropped:[string, string, number, number][] = [
    ['absolute', 'Abs Pos', 640, 88],
    ['cls', 'CLS Token', 698, 118],
  ];
  for (const [cue, label, y, w] of dropped) {
    const a = on(b, cue, 28), xT = ramp(f, at(b, cue)+22, 30);
    cross(g, SX+4, y, 10, P.coral, a, xT);
    ink(g, label, SX+34, y, 23, a*mix(1, .45, xT), P.gloss, 'left');
    strike(g, SX+28, SX+34+w+6, y, xT, a*.9, P.coral);
  }

  ink(g, 'Fig 4', 1840, 856, 18, fig*.4, P.gloss, 'right', 'source');
}

// ── 3.2 · Within-Segment Bidirectional Attention & Packed Varlen ────────────
const FX = 496, FW = 744, CW = FW/6;
const MX = 232, MY = 398, MC = 66;
const segOf = (i:number) => i < 4 ? 0 : 1;

export function segments(g:Stage, b:Clock) {
  const f = b.frame, intro = clamp(f/20);
  const vid = on(b, 'videos', 34), c4 = on(b, 'c4', 34), s8 = on(b, 's8', 34);

  // Centered floating capacity equation at top-right over pure black (no frame).
  tex(g, `F_{\\max} = ${col(P.gold, '4')}`, 1608, 128, 46, {a:on(b, 'c4', 18), write:on(b, 'c4', 44)});
  ink(g, '≤ 4 压缩帧 (8 采样帧)', 1608, 184, 21, s8, P.gloss);

  // Upper strip: 12 sampled frames → luminous two-tone ribbons → 6 compressed frames (Seg 1: 4, Seg 2: 2).
  ink(g, 'Sampled', FX-18, 92, 21, vid, P.gloss, 'right');
  gradIntervals(g, [FX, 74, FW, 34], 12, vid, {
    c1:P.blue, c2:P.lightCyan, hi1:P.coral, hi2:P.orange, base:.72, hi:.92,
    lit:i => i >= 8 ? 1 : 0, main:true,
  });

  for (let c = 0; c < 6; c++) {
    const x0 = FX+c*CW, ra = ramp(f, at(b, 'c4')+10*c, 28);
    const [c1, c2] = c < 4 ? [P.blue, P.lightCyan] : [P.coral, P.orange];
    g.zoomRibbon([x0+4, x0+CW-4, 110], [x0+10, x0+CW-10, 174], c1, {
      fill2:c2, line:c2, st:1, a:.58*ra, fillAlpha:.16, t:ra, main:false,
    });
    gradBox(g, [x0+4, 176, CW-8, 40], c1, c2, ra, {dir:'y', line:P.white, st:1.25, main:true});
  }

  // Surrounding Text + Static Image (1 independent segment).
  gradIntervals(g, [144, 178, 114, 36], 3, intro, {c1:P.axis, c2:P.gloss, base:.44, main:true});
  gradIntervals(g, [1278, 178, 114, 36], 3, intro, {c1:P.axis, c2:P.gloss, base:.44, main:true});
  ink(g, 'Text', 201, 246, 20, intro, P.gloss);
  ink(g, 'Text', 1335, 246, 20, intro, P.gloss);

  const img = on(b, 'static', 30);
  gradBox(g, [296, 176, 152, 40], P.blue, P.lightCyan, img, {dir:'y', line:P.white, st:1.25, main:true});
  ink(g, 'Image', 372, 246, 20, img, P.lightCyan);

  // Explicit gold boundary walls (never cross text or image boundaries).
  const nv = on(b, 'never', 30);
  for (const x of [276, 470, FX+4*CW, 1258]) {
    g.line([x, 166, x, 228], P.gold, 2.4, nv);
  }

  // Clean Manim curly braces beneath Segment 1 and Segment 2.
  hBrace(g, FX+4, FX+4*CW-4, 226, 1, 18, P.cyan, c4);
  ink(g, 'Segment 1 (4 帧)', FX+2*CW, 272, 22, c4, P.cyan);
  hBrace(g, FX+4*CW+4, FX+6*CW-4, 226, 1, 18, P.coral, c4);
  ink(g, 'Segment 2 (2 帧)', FX+5*CW, 272, 22, c4, P.coral);

  // Hero Apparatus 1 (Left): 6×6 Cross-Frame Attention Block-Diagonal Mask on pure black.
  const mk = Math.max(intro*.35, on(b, 'vit', 36)), bi = on(b, 'bidir', 36);
  ink(g, 'Seg 1', MX+2*MC, MY-24, 22, mk, P.cyan);
  ink(g, 'Seg 2', MX+5*MC, MY-24, 22, mk, P.coral);
  ink(g, 'Seg 1', MX-18, MY+2*MC, 22, mk, P.cyan, 'right');
  ink(g, 'Seg 2', MX-18, MY+5*MC, 22, mk, P.coral, 'right');

  const sweep = on(b, 'patches', 30)*off(b, 'explicit', 30);
  const sv = (f-at(b, 'patches'))/48, activeRow = stairs(5-Math.abs(5-sv%10));
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
    const x = MX+c*MC, y = MY+r*MC, same = segOf(r) === segOf(c);
    g.rect([x+3, y+3, MC-6, MC-6], P.axis, 1, .35*mk, true);
    if (same) {
      const a = bi*ramp(f, at(b, 'bidir')+5*(r+c), 24);
      const [c1, c2] = segOf(r) ? [P.coral, P.orange] : [P.blue, P.lightCyan];
      const hit = clamp(1-Math.abs(activeRow-r)*1.6);
      const dim = mix(1, dimTo(hit, .34), sweep);
      gradBox(g, [x+3, y+3, MC-6, MC-6], c1, c2, a*dim, {dir:'y', line:P.white, st:1.2, main:true});
      if (sweep*hit > .01) surround(g, [x+2, y+2, MC-4, MC-4], P.gold, sweep*hit, {st:1.8});
    }
  }
  const wall = on(b, 'explicit', 30);
  g.line([MX+4*MC, MY-4, MX+4*MC, MY+6*MC+4], P.gold, 2.4, wall, false, true);
  g.line([MX-4, MY+4*MC, MX+6*MC+4, MY+4*MC], P.gold, 2.4, wall, false, true);
  const blk = on(b, 'block', 30);
  for (const [cx, cy] of [[MX+5*MC, MY+2*MC], [MX+2*MC, MY+5*MC]] as XY[]) {
    cross(g, cx, cy, 20, P.coral, wall, blk);
  }

  // Hero Apparatus 2 (Right): Living Padded → Packed Variable-Length Compaction (blocks physically slide together!).
  const RX = 920;
  ink(g, 'Within-Segment Bidirectional · 段内跨帧双向', RX, 412, 26, on(b, 'within', 30), P.white, 'left');
  ink(g, '段间严格零关注', RX, 462, 23, on(b, 'cross', 30), P.coral, 'left');

  const pk = on(b, 'packed', 34), vl = on(b, 'varlen', 48), zp = on(b, 'zero', 30);
  const seqs:[string, string, number][] = [[P.blue, P.lightCyan, 4], [P.coral, P.orange, 2], [P.cyan, P.green, 1]];
  const PX = 1090, U = 44, PAD_GAP = 22;

  // Ghost padded slots stay faintly behind with dashed wasted cells cleanly crossed out.
  ink(g, 'Padded', PX-20, 588, 22, pk*mix(1, .38, vl), P.gloss, 'right');
  seqs.forEach(([c1, c2, n], s) => {
    const sx = PX+s*(4*U+PAD_GAP);
    for (let i = 0; i < 4; i++) {
      const x = sx+i*U;
      if (i < n) gradBox(g, [x, 568, U-6, 38], c1, c2, pk*mix(.88, .24, vl), {dir:'y', line:P.white, st:1, main:true});
      else g.rect([x, 568, U-6, 38], P.axis, 1.3, pk*mix(.75, .2, vl), false, true);
    }
  });
  strike(g, PX-6, PX+3*(4*U+PAD_GAP)-PAD_GAP, 588, vl, pk*.85, P.coral);

  // Active segments physically compact downward & leftward into edge-to-edge packed varlen sequence!
  ink(g, 'Packed Varlen', PX-20, 718, 22, vl, P.white, 'right');
  let cursor = PX;
  seqs.forEach(([c1, c2, n], s) => {
    const sx = PX+s*(4*U+PAD_GAP);
    const slide = ramp(f, at(b, 'varlen')+8*s, 46);
    for (let i = 0; i < n; i++) {
      const x = mix(sx+i*U, cursor+i*U, slide);
      const y = mix(568, 698, slide);
      gradBox(g, [x, y, U-6, 40], c1, c2, vl, {dir:'y', line:P.white, st:1.25, main:true});
    }
    cursor += n*U;
    if (s < 2) g.line([cursor-3, 690, cursor-3, 746], P.gold, 2.4, vl*slide);
  });
  surround(g, [PX-6, 692, cursor-PX+6, 52], P.green, zp, {st:1.6});

  check(g, cursor+26, 718, 20, P.green, zp);
  ink(g, 'Zero Padding · 无填充', cursor+54, 718, 23, zp, P.green, 'left');
  ink(g, 'Fig 4', 1840, 856, 18, intro*.4, P.gloss, 'right', 'source');
}

// ── 3.3 · 3D RoPE: 26t + 26h + 26w + 2 & Eq (7) ────────────────────────────
const HX = 180, DPX = 19.5, HY = 588;
const BANDS:[string, string, number, number, string, string, string][] = [
  ['Time', 'n26t', 0, 26, P.purple, P.purple, P.magenta],
  ['Height', 'n26h', 26, 26, P.cyan, P.blue, P.lightCyan],
  ['Width', 'n26w', 52, 26, P.green, P.cyan, P.green],
  ['Unchanged', 'two', 78, 2, P.gloss, P.axis, P.gloss],
];

export function rope(g:Stage, b:Clock) {
  const f = b.frame, intro = clamp(f/20);

  // A · Top-left enriched 3D (t, h, w) coordinate prism (dual-hue gradient facets + 1 focal hero point).
  const yaw = mix(-.76, -.48, lin(f, 0, b.row.frames));
  const cam = makeCam3D({yaw, pitch:.38, dist:6.6, cx:384, cy:266, scale:720, target:[0, 0, .55]});
  const lat = Math.max(intro*.45, on(b, 'each', 36));
  const wide = on(b, 'variable', 64);
  const xSpan = mix(1.35, 1.9, wide);

  drawGrid3D(g, cam, {
    xRange:[-xSpan, xSpan], yRange:[-1.2, 1.2], stepX:xSpan/2, stepY:.6,
    color:P.blue, borderColor:P.lightCyan, a:.28*lat, borderAlpha:.68*lat,
  });
  drawAxes3D(g, cam, {
    xRange:[-xSpan, xSpan+.35], yRange:[-1.2, 1.55], zRange:[0, 1.45],
    origin:[-xSpan, -1.2, 0], ticks:3, color:P.white, a:.88*lat, st:1.8,
  });
  // Color-linked triad arrows from origin matching the 26t + 26h + 26w bar below.
  {
    const o = proj(cam, [-xSpan, -1.2, 0]);
    const pw = proj(cam, [xSpan+.35, -1.2, 0]);
    const pt = proj(cam, [-xSpan, 1.55, 0]);
    const ph = proj(cam, [-xSpan, -1.2, 1.45]);
    g.line([o[0], o[1], pw[0], pw[1]], P.green, 2.2, .92*lat, true);
    g.line([o[0], o[1], pt[0], pt[1]], P.purple, 2.2, .92*lat, true);
    g.line([o[0], o[1], ph[0], ph[1]], P.cyan, 2.2, .92*lat, true);
  }

  const sliceA = on(b, 'each', 36);
  const tSlices = [
    {y:-.7, c1:P.blue, c2:P.lightCyan, w:P.lightCyan, a:.28*sliceA},
    {y:.15, c1:P.purple, c2:P.magenta, w:P.purple, a:.30*on(b, 'restart', 36)},
    {y:.95, c1:P.coral, c2:P.orange, w:P.coral, a:.30*on(b, 'boundary', 36)},
  ];
  for (const sl of tSlices) {
    if (sl.a <= .005) continue;
    drawSurface3D(g, cam, (u, v) => [mix(-xSpan, xSpan, u), sl.y, mix(.08, 1.15, v)], [0, 1], [0, 1], {
      nu:8, nv:5, color:sl.c1, color2:sl.c2, wireColor:sl.w, wireSt:.75, a:sl.a, yMaxScreen:415, main:true,
    });
  }

  // Highlighted patch coordinate (t, h, w) with crisp dashed drop-lines + 1 restrained hero focal glow dot.
  const pick = on(b, 'coord', 30);
  const px3:Vec3 = [mix(.2, .65, wide), mix(-.7, .15, on(b, 'restart', 40)), .78];
  if (pick > .005) {
    const p = proj(cam, px3);
    const pW = proj(cam, [px3[0], -1.2, 0]);
    const pT = proj(cam, [-xSpan, px3[1], 0]);
    const pH = proj(cam, [-xSpan, -1.2, px3[2]]);
    const pFloor = proj(cam, [px3[0], px3[1], 0]);
    g.line([p[0], p[1], pFloor[0], pFloor[1]], P.cyan, 1.5, .85*pick, false, false, true);
    g.line([pFloor[0], pFloor[1], pW[0], pW[1]], P.green, 1.5, .85*pick, false, false, true);
    g.line([pFloor[0], pFloor[1], pT[0], pT[1]], P.purple, 1.5, .85*pick, false, false, true);
    g.dot(pH[0], pH[1], 4.5, P.cyan, pick);
    g.dot(pW[0], pW[1], 4.5, P.green, pick);
    g.dot(pT[0], pT[1], 4.5, P.purple, pick);
    g.dot(p[0], p[1], 8.5, P.gold, pick, true, 7);
    g.dot(p[0], p[1], 3.2, P.white, pick);
  }
  { const [x, y] = proj(cam, [xSpan+.48, -1.2, 0]); tex(g, vW, x+6, Math.min(400, y), 28, {a:lat, align:'left'}); }
  { const [x, y] = proj(cam, [-xSpan, 1.72, 0]); tex(g, vT, x-4, Math.min(400, y-6), 28, {a:lat, align:'right'}); }
  { const [x, y] = proj(cam, [-xSpan, -1.2, 1.62]); tex(g, vH, x, Math.max(76, y-12), 28, {a:lat}); }

  // B · Center-top coordinate tuple + segment time-reset line (t = 0 | 0 1 2 3 | 0 1).
  const coordA = on(b, 'coord', 24);
  tex(g, `(${vT},\\, ${vH},\\, ${vW})`, 780, 124, 42, {align:'left', a:coordA, write:on(b, 'coord', 40)});

  const tr = on(b, 'images', 34), rs = on(b, 'restart', 34), bd = on(b, 'boundary', 30);
  g.line([780, 248, 1114, 248], P.axis, 1.6, tr);
  const ticks:[number, string, number][] = [
    [804, '0', 0], [864, '1', 1], [924, '2', 1], [984, '3', 1], [1048, '0', 2], [1100, '1', 2],
  ];
  for (const [x, s, grp] of ticks) {
    const a = grp === 0 ? tr : grp === 1 ? rs : bd;
    g.dot(x, 248, 5.5, grp === 2 ? P.coral : P.purple, a, true);
    ink(g, s, x, 214, 21, a, P.white, 'center', 'number');
  }
  g.line([1016, 208, 1016, 274], P.coral, 2.4, on(b, 'segment', 30), false, true);
  ink(g, '段边界归零重启', 780, 304, 21, bd, P.gloss, 'left');

  // C · Top-right Eq (7) floating cleanly directly on black (zero box, zero bar).
  tex(g, `${vTheta} = 10000^{-2j/26}`, 1216, 178, 50, {
    align:'left', a:on(b, 'freq', 16), write:on(b, 'freq', 48),
  });
  tex(g, 'j = 0,\\, 1,\\, \\ldots,\\, 12', 1216, 246, 26, {
    align:'left', a:on(b, 'j2', 16), write:on(b, 'j2', 36), color:P.gloss,
  });

  // D · Minimalist crisp rotary phase dials above each axis band (zero glow).
  const head = Math.max(intro*.24, on(b, 'd80', 36));
  const turn = ramp(f, at(b, 'compute'), 140);
  const activeBand = [
    on(b, 'n26t', 26)*off(b, 'n26h', 24),
    on(b, 'n26h', 26)*off(b, 'n26w', 24),
    on(b, 'n26w', 26)*off(b, 'two', 24),
    on(b, 'two', 26)*off(b, 'freq', 24),
  ];
  const allLit = on(b, 'unchanged', 32);

  BANDS.forEach(([, cue, d0, n, fill], i) => {
    const cx = HX+DPX*(d0+n/2), cy = 468, r = i < 3 ? 38 : 18;
    const a = head*on(b, cue, 30);
    if (a <= .005) return;
    g.path(arc(cx, cy, r, 0, 2*Math.PI, 48), P.axis, 1.5, .65*a);
    const q = i < 3 ? -Math.PI/2+[2, 1, 3][i]*.95*turn+.18*i*on(b, 'coords', 50) : -Math.PI/2;
    if (i < 3 && turn > .01) {
      g.path(arc(cx, cy, r, -Math.PI/2, q, 32), fill, 3.2, a);
    }
    g.line([cx, cy, cx+r*Math.cos(q), cy+r*Math.sin(q)], fill, 2.4, a, true);
    g.dot(cx, cy, 3.5, P.white, a);
  });

  // E · 80-Dim Attention Head Gradient Bar (26t + 26h + 26w + 2) with spotlight dimming.
  ink(g, '80-Dim Attention Head · 80 维注意力头', HX, 554, 23, head, P.white, 'left');
  g.rect([HX, HY, 80*DPX, 64], P.white, 1.4, head, true);
  BANDS.forEach(([label, cue, d0, n, fill, c1, c2], i) => {
    const a = on(b, cue, 30), x = HX+DPX*d0, w = DPX*n;
    if (a <= .005) return;
    const spot = dimTo(Math.max(activeBand[i], allLit), .36);
    gradIntervals(g, [x, HY, w*a, 64], i < 3 ? 13 : 2, a, {
      c1, c2, hi1:c1, hi2:c2, base:.92*spot, hi:.92*spot, lit:() => 0, edge:P.white, main:true,
    });
    if (activeBand[i] > .02) surround(g, [x-3, HY-3, w+6, 70], P.gold, activeBand[i], {st:1.6});
    if (i < 3) {
      ink(g, String(n), x+w/2, HY+32, 30, a*spot, P.bg, 'center', 'number', 700);
      ink(g, label, x+w/2, HY+92, 22, a*spot, fill);
    } else {
      ink(g, '2', x+w/2, 554, 22, a*spot, P.gloss, 'center', 'number');
      ink(g, label, HX+80*DPX, HY+92, 22, a*spot, P.gloss, 'right');
    }
  });

  // F · Centered color-linked sum equation + arbitrary aspect ratio note.
  tex(g, `${col(P.purple, '26')} + ${col(P.cyan, '26')} + ${col(P.green, '26')} + ${col(P.gloss, '2')} = ${col(P.gold, '80')}`,
    960, 748, 44, {a:on(b, 'unchanged', 16), write:on(b, 'unchanged', 48)});
  ink(g, 'Arbitrary Aspect Ratios · 任意长宽比免插值', 960, 814, 24, on(b, 'variable', 30), P.green);
  ink(g, 'Fig 4, Eq 7', 1840, 856, 18, intro*.4, P.gloss, 'right', 'source');
}

// ── 3.4 · Spatio-Temporal 4× Image / 8× Video Compression (Eq 8) ────────────
// Watch 8 raw patches (2 adjacent frames × 2×2 patches) physically merge cleanly into 1 single token e_m!
export function compress(g:Stage, b:Clock) {
  const f = b.frame, intro = clamp(f/20);

  // Centered floating Eq (8) at top on pure black.
  const eq8 = on(b, 'eq8', 22);
  tex(g, `${vZ} = \\mathrm{MLP}_{\\text{proj}}(${vHi}),\\qquad ${vEm} = \\mathrm{MLP}_{\\text{merge}}([\\,${col(P.lightCyan, 'z_{4m}')},\\ldots,${col(P.lightCyan, 'z_{4m+3}')}\\,])`,
    960, 96, 36, {a:eq8, write:on(b, 'projects', 52)});

  // Stage 1 (Left, x = 148..660): 2 adjacent video frames (each 2×2 patches = 8 patches!) physically merging into 1 compressed frame!
  const inp = Math.max(intro*.45, on(b, 'input', 30));
  const mergeT = ramp(f, at(b, 'pair'), 96);
  const convA = on(b, 'conv', 30), cf = on(b, 'cframes', 34);
  const SZ = 58, GAP = 6, GRID = 2*SZ+GAP; // 122px per 2×2 patch frame

  // Frame A (t) and Frame B (t+1) start separated, then physically slide & merge onto center x = 492!
  const f1X = mix(164, 492, mergeT), f2X = mix(332, 492, mergeT);
  const fY = 270;
  // Subtle dashed origin frames keep spatial anchor visible after frames fuse rightward.
  surround(g, [164, fY, GRID, GRID], P.purple, inp*.32, {st:1.1, dashed:true, main:true});
  surround(g, [332, fY, GRID, GRID], P.magenta, inp*.26, {st:1.1, dashed:true, main:false});
  for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
    const dx = c*(SZ+GAP), dy = r*(SZ+GAP);
    // Frame t (purple → magenta)
    gradBox(g, [f1X+dx, fY+dy, SZ, SZ], P.purple, P.magenta, inp*(1-.45*mergeT), {dir:'y', line:P.white, st:1.25, main:true});
    // Frame t+1 (magenta → pink, fades cleanly into unified compressed frame)
    gradBox(g, [f2X+dx, fY+dy, SZ, SZ], P.magenta, P.pink, inp*(1-mergeT*.85), {dir:'y', line:P.white, st:1.25, main:true});
    // Merged compressed patch (blue → lightCyan, emerges smoothly as the two frames fuse)
    gradBox(g, [492+dx, fY+dy, SZ, SZ], P.blue, P.lightCyan, cf, {dir:'y', line:P.white, st:1.35, main:true});
  }
  ink(g, 'Frame t', 164+GRID/2, fY-28, 21, inp*(1-mergeT), P.purple);
  ink(g, 'Frame t+1', 332+GRID/2, fY-28, 21, inp*(1-mergeT), P.magenta);
  ink(g, '8 Patches', 308, fY+GRID+32, 22, inp*(1-.65*mergeT), P.gloss);
  ink(g, '4 Compressed', 492+GRID/2, fY-28, 22, cf, P.cyan);

  // Subtle static-image / odd-frame duplication note below Stage 1.
  const dupA = on(b, 'dup', 28);
  ink(g, '静图与奇数帧自复制', 164, 520, 21, dupA, P.gloss, 'left');
  tex(g, `${col(P.orange, '2\\times 14\\times 14')}\\;\\text{Bias-Free 3D Conv}`, 164, 586, 28, {
    align:'left', a:on(b, 'vol', 20), write:on(b, 'vol', 44),
  });
  ink(g, '时域 2× 压缩', 164, 636, 22, convA, P.purple, 'left');

  // Stage 2 (Center-Left, x = 708..796): Slender 32-Layer ViT luminous blue→green pillar.
  const vit = Math.max(intro*.3, on(b, 'ends', 36));
  const VX = 716, VW = 84, VY = 204, VH = 370;
  ink(g, '32-Layer ViT', VX+VW/2, VY-26, 21, vit, P.green);
  for (let i = 0; i < 32; i++) {
    const la = vit*ramp(f, at(b, 'ends')+2.5*i, 18);
    gradBox(g, [VX, VY+VH-10-i*11.4, VW, 7], P.blue, P.green, la, {dir:'x', line:P.white, st:.6, main:true});
  }
  const inP = hPath([492+GRID+10, fY+GRID/2], [VX-10, fY+GRID/2], 20);
  g.bezier(...hCtl([492+GRID+10, fY+GRID/2], [VX-10, fY+GRID/2]), P.cyan, {st:2, a:.8*cf, t:cf, arrow:cf > .95});
  packet(g, inP, cycle(f, 76, 0), P.cyan, cf*off(b, 'interleave', 30), 5.5, 6);

  // Stage 3 (Center-Right, x = 880..1460): 2×2 window of 4 patches physically folds & merges into 1 gold token e_m!
  const out = on(b, 'output', 34), prj = on(b, 'projects', 36), fuse = ramp(f, at(b, 'fuses'), 72);
  const mg = on(b, 'merge', 36);
  g.bezier(...hCtl([VX+VW+10, fY+GRID/2], [892, fY+GRID/2]), P.green, {st:2, a:.8*out, t:out, arrow:out > .95});

  const emX = 1368, emY = fY+GRID/2;
  const P0:XY[] = [[906, fY], [906+SZ+GAP, fY], [906, fY+SZ+GAP], [906+SZ+GAP, fY+SZ+GAP]];
  const ZPOS:XY[] = [0, 1, 2, 3].map(i => [1114, 224+i*64] as XY);

  // 2×2 source patch window stays softly visible as ghost once projected.
  P0.forEach(([x, y], i) => {
    const pa = out*ramp(f, at(b, 'output')+6*i, 20);
    gradBox(g, [x, y, SZ, SZ], P.blue, P.cyan, pa*mix(1, .36, fuse), {dir:'y', line:P.white, st:1.25, main:true});
    tex(g, `h_{${i}}`, x+SZ/2, y+SZ/2, 22, {a:pa*mix(1, .36, fuse), color:P.bg});
  });
  surround(g, [898, fY-8, GRID+16, GRID+16], P.gold, on(b, 'win', 28)*mix(1, .38, fuse), {st:1.8});
  ink(g, '2×2 Window', 906+GRID/2, fY-28, 21, on(b, 'four', 28), P.gold);

  // 4 projected z_i tiles physically glide & converge right into the single gold token e_m!
  for (let i = 0; i < 4; i++) {
    const a = prj*ramp(f, at(b, 'projects')+8*i, 24);
    const [zx0, zy0] = ZPOS[i];
    const cx = mix(zx0, emX-34, mg), cy = mix(zy0, emY-30, mg);
    const bw = mix(78, 68, mg), bh = mix(42, 60, mg);
    g.bezier(...hCtl([906+GRID+10, i < 2 ? fY+SZ/2 : fY+SZ+GAP+SZ/2], [zx0-6, zy0+21]),
      P.lightCyan, {st:1.6, a:.72*a*(1-.6*mg), t:a});
    gradBox(g, [cx, cy, bw, bh], P.cyan, P.lightCyan, a*(1-.82*mg), {dir:'y', line:P.white, st:1.2, main:true});
    tex(g, `z_{${i}}`, cx+bw/2, cy+bh/2, 22, {a:a*(1-mg), color:P.bg});
    if (fuse > .05) {
      g.bezier(...hCtl([zx0+78, zy0+21], [emX-40, emY]), P.gold, {st:1.8, a:.72*fuse, t:fuse});
    }
  }
  tex(g, '\\mathrm{MLP}_{\\text{proj}}', 1153, 502, 22, {a:on(b, 'gelu', 28), color:P.lightCyan});

  // Target token slot outline appears on `fuses`, then fills solidly as the single merged token e_m!
  surround(g, [emX-36, emY-32, 72, 64], P.gold, fuse*.45, {st:1.3, dashed:true, main:true});
  const emA = ramp(f, at(b, 'merge')+20, 28);
  gradBox(g, [emX-36, emY-32, 72, 64], P.gold, P.orange, emA, {dir:'y', line:P.white, st:1.6, main:true});
  surround(g, [emX-42, emY-38, 84, 76], P.gold, emA*off(b, 'interleave', 24), {st:1.6});
  tex(g, 'e_{m}', emX, emY, 28, {a:emA, color:P.bg});
  ink(g, '1 Token', emX, emY+56, 21, emA, P.gold);

  // Stage 4 (Right, x = 1520..1800): Clean 4× Image / 8× Video counters + 1D-RoPE backbone stream.
  const RX = 1664;
  tex(g, col(P.cyan, '4\\times'), RX, 260, 58, {a:on(b, 'x4', 18), write:on(b, 'x4', 40)});
  ink(g, 'Image 图像', RX, 316, 22, on(b, 'x4', 28), P.gloss);

  tex(g, col(P.gold, '8\\times'), RX, 416, 58, {a:on(b, 'x8', 18), write:on(b, 'x8', 40)});
  ink(g, 'Video 视频 (2×4)', RX, 472, 22, on(b, 'pairs', 28), P.gloss);

  // Bottom interleaved 1D-RoPE backbone ribbon (spaciously clear of Eq 8 and Stage 1–3).
  const il = on(b, 'interleave', 34), r1 = on(b, 'rope1d', 34);
  const kinds = [0, 0, 1, 1, 1, 0, 1, 1, 0, 0, 1, 0];
  const SX = 906, SW = 46, SG = 8;
  kinds.forEach((v, i) => {
    const a = il*ramp(f, at(b, 'interleave')+4*i, 20);
    gradBox(g, [SX+i*(SW+SG), 690, SW, 34], v ? P.gold : P.axis, v ? P.orange : P.gloss, a, {
      dir:'y', line:P.white, st:1.1, fillAlpha:v ? 1 : .45, main:true,
    });
  });
  hBrace(g, SX, SX+12*(SW+SG)-SG, 732, 1, 16, P.lightCyan, r1);
  ink(g, 'Unified 1D-RoPE Backbone · 统一 1D-RoPE 主干', SX+6*(SW+SG), 776, 23, r1, P.lightCyan);

  ink(g, 'Fig 4, Eq 8', 1840, 856, 18, intro*.4, P.gloss, 'right', 'source');
}
