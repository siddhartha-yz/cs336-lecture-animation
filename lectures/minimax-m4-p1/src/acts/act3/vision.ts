// Act 3.1–3.4 · Cinema v3: native 28px pathway, within-segment bidirectional mask, 3D RoPE lattice & Eq 7, 4×/8× compression & Eq 8.
import {drawAxes3D, drawGrid3D, drawSurface3D, makeCam3D, type Cam3D, type Vec3} from '../../cinema3d';
import {
  Clock, Stage, P, at, arc, check, clamp, col, cross, cycle, dimTo, hCtl, hPath, ink, intervals, lin, mix, off, on,
  packet, ramp, strike, tex, texW, vEm, vH, vHi, vT, vTheta, vW, vZ, type XY,
} from './kit';

/** Smooth staircase: integer plateaus joined by eased steps (continuous, no rounding). */
const stairs = (u:number) => u-Math.sin(2*Math.PI*u)/(2*Math.PI);
const proj = (cam:Cam3D, p:Vec3):XY => { const q = cam.project(p); return [q.x, q.y]; };

// ── 3.1 ─────────────────────────────────────────────────────────────────────
// Three inputs keep aspect ratio under a pixel budget, then snap cleanly to multiples of 28 px.
type FrameBox = {x:number; y:number; w0:number; h0:number; w:number; h:number; c1:string; c2:string};
const LAND:FrameBox = {x:150, y:248, w0:463, h0:271, w:476, h:280, c1:P.blue, c2:P.cyan};
const PORT:FrameBox = {x:672, y:248, w0:157, h0:239, w:168, h:252, c1:P.blue, c2:P.lightCyan};
const VID:FrameBox = {x:150, y:584, w0:300, h0:150, w:308, h:168, c1:P.purple, c2:P.magenta};

function mediaFrame(g:Stage, m:FrameBox, k:number, snap:number, a:number, dx=0, dy=0, g28=0, g14=0) {
  if (a <= .002) return;
  const w = mix(m.w0*k, m.w, snap), h = mix(m.h0*k, m.h, snap), x = m.x+dx, y = m.y+dy;
  g.gradRect([x, y, w, h], m.c1, m.c2, {a:.42*a, line:P.white, st:1.5, main:true});
  // Minimal internal horizon + peak silhouette so scaling reads as an intact frame.
  g.path([
    [x+.06*w, y+.68*h], [x+.32*w, y+.42*h], [x+.56*w, y+.62*h], [x+.78*w, y+.34*h], [x+.94*w, y+.68*h],
  ], P.white, 1.4, .34*a);
  if (g28 > .005) {
    for (let u = 28; u < w-.5; u += 28) g.line([x+u, y, x+u, y+h], P.white, 1, .52*g28*a);
    for (let v = 28; v < h-.5; v += 28) g.line([x, y+v, x+w, y+v], P.white, 1, .52*g28*a);
  }
  if (g14 > .005) {
    for (let u = 14; u < w-.5; u += 28) g.line([x+u, y, x+u, y+h], P.gloss, .8, .35*g14*a);
    for (let v = 14; v < h-.5; v += 28) g.line([x, y+v, x+w, y+v], P.gloss, .8, .35*g14*a);
  }
}

export function pathway(g:Stage, b:Clock) {
  const f = b.frame;
  g.camera(mix(1, 1.02, ramp(f, at(b, 'every'), 1400)), 0, 0, [960, 460]);

  // A · Chapter card (clean Act 4.1 idiom).
  const card = clamp(f/16)*off(b, 'fig', 36);
  if (card > .002) {
    const L = 440*ramp(f, 0, 50);
    g.line([960-L, 470, 960+L, 470], P.gold, 2.5, card, false, true, false, 10);
    ink(g, 'ACT 3', 960, 330, 104, card*ramp(f, 4, 30), P.white);
    ink(g, '§2.2–§2.4 · pp. 7–11', 960, 410, 30, card*on(b, 'act', 30), P.gold, 'center', 'source');
    ink(g, '原生多模态、10 步 Muon、视觉路由与 FP4 QAT', 960, 530, 44, card*on(b, 'act', 30), P.white);
    ink(g, 'Native Multimodality · 10-Step Muon · Modality-Separated MoE', 960, 600, 28, card*on(b, 'act', 40), P.gloss);
  }

  // B · Top modality convergence bar vs struck-out Bolt-On vision.
  const topFade = dimTo(1-on(b, 'every', 54), .42);
  const bolt = on(b, 'bolt', 30)*topFade;
  if (bolt > .002) {
    ink(g, 'Bolt-On Vision · 外挂视觉', 1536, 118, 24, bolt, P.coral, 'center');
    strike(g, 1378, 1694, 118, on(b, 'm4', 32), bolt, P.coral);
    cross(g, 1730, 118, 12, P.coral, bolt, on(b, 'm4', 32));
  }
  const mods:[string, string, string, number][] = [
    ['text', 'Text · 文本', P.gloss, 76],
    ['images', 'Image · 图像', P.cyan, 118],
    ['videos', 'Video · 视频', P.purple, 160],
  ];
  const barOn = on(b, 'videos', 36)*topFade;
  mods.forEach(([cue, label, color, y]) => {
    const m = on(b, cue, 28)*topFade;
    if (m <= .002) return;
    ink(g, label, 300, y, 22, m, color, 'right');
    g.dot(322, y, 5, color, m, false, 8);
    const [p0, c1, c2, p1] = hCtl([328, y], [514, 118]);
    g.bezier(p0, c1, c2, p1, color, {st:2.2, a:.85*m, t:on(b, cue, 38), glow:6});
  });
  intervals(g, [518, 102, 620, 32], 12, barOn, {
    c1:P.blue, c2:P.green, hi1:P.cyan, hi2:P.green, base:.42,
    lit:i => clamp(ramp(f, at(b, 'videos')+4*i, 28))*.75, glow:8,
  });
  ink(g, 'Unified Space-Time Training · 统一时空联合训练', 828, 76, 24, barOn, P.white);

  // C · Left-center Figure 4 dynamic 28px alignment.
  const fig = on(b, 'fig', 40);
  const k = mix(1.07, 1, ramp(f, at(b, 'resized'), 60));
  const snap = ramp(f, at(b, 'align'), 60);
  const g28 = on(b, 'px28', 40), g14 = on(b, 'p14', 40);
  for (let s = 2; s >= 0; s--) {
    mediaFrame(g, VID, k, snap, fig*(s ? .48 : 1), 16*s, -16*s, s ? 0 : g28, s ? 0 : g14);
  }
  mediaFrame(g, LAND, k, snap, fig, 0, 0, g28, g14);
  mediaFrame(g, PORT, k, snap, fig, 0, 0, g28, g14);

  // Gold target boxes flash softly just before snapping to integer multiples of 28 px.
  const tgt = on(b, 'align', 20)*(1-.65*snap);
  for (const m of [LAND, PORT, VID]) g.rect([m.x, m.y, m.w, m.h], P.gold, 1.6, tgt, false, true);

  ink(g, 'Dynamic 28px Alignment · 动态分辨率对齐', 150, 214, 26, on(b, 'align', 30), P.white, 'left');
  ink(g, 'Keep Aspect · 保持长宽比', 672, 526, 22, on(b, 'aspect', 28), P.gloss, 'left');
  ink(g, 'Pixel Budget · 像素预算', 672, 564, 22, on(b, 'budget', 28), P.gloss, 'left');

  // LaTeX alignment rule + patch/merge product (placed cleanly below the video intake lane with wide clearance).
  tex(g, `H,\\,W = n \\times ${col(P.gold, '28\\,\\text{px}')}`, 532, 700, 34, {
    align:'left', a:on(b, 'px28', 16), write:on(b, 'px28', 48), glow:8*g28,
  });
  tex(g, `14\\times 14\\;\\text{Patch} \\;\\cdot\\; ${col(P.cyan, '2\\times 2\\;\\text{Merge}')}`, 532, 760, 28, {
    align:'left', a:on(b, 'p14', 16), write:on(b, 'p14', 44),
  });
  ink(g, '图像块 14×14 · 空域合并窗 2×2', 532, 808, 22, on(b, 'm22', 28), P.gloss, 'left');

  // Smooth gliding 2×2 merge window scanning one row of the landscape image.
  const mw = on(b, 'm22', 30);
  if (mw > .002) {
    const v = (f-at(b, 'm22'))/44, tri = 14-Math.abs(14-v%28);
    const wx = LAND.x+28*(1+stairs(tri)), wy = LAND.y+28*3;
    g.gradRect([wx, wy, 28, 28], P.gold, P.orange, {a:.55*mw, line:P.gold, st:2.4, glow:12, main:false});
  }

  // D · Right-side 32-layer MiniMax ViT luminous stack + glowing intake lanes.
  const ghost = fig*.22, vit = on(b, 'patches', 40);
  const railA = Math.max(ghost, vit);
  const VX = 1072, VW = 200, VY = 234, VH = 532;
  g.line([VX, VY, VX, VY+VH], P.green, 2, railA, false, true, false, 6*vit);
  g.line([VX+VW, VY, VX+VW, VY+VH], P.green, 2, railA, false, true, false, 6*vit);
  g.rect([VX, VY, VW, VH], P.green, 1, .3*railA, true, true);
  ink(g, 'MiniMax ViT', VX+VW/2, 204, 28, vit, P.white);

  for (let i = 0; i < 32; i++) {
    const y = VY+VH-14-i*16.2;
    const la = vit*ramp(f, at(b, 'layers')+4*i, 22);
    if (la > .005) {
      g.gradRect([VX+12, y, VW-24, 9.5], P.blue, P.green, {a:.88*la, line:P.white, st:.7, glow:4*la, main:true});
    }
  }

  // Glowing S-lanes from the three aligned inputs into the ViT stack.
  const lanes:[XY, XY, string][] = [
    [[LAND.x+LAND.w+4, LAND.y+LAND.h/2], [VX-6, 430], P.cyan],
    [[PORT.x+PORT.w+4, PORT.y+PORT.h/2], [VX-6, 480], P.lightCyan],
    [[VID.x+VID.w+36, VID.y+32], [VX-6, 604], P.purple],
  ];
  lanes.forEach(([p0, p1, color], i) => {
    const [a0, c1, c2, d0] = hCtl(p0, p1);
    const lt = ramp(f, at(b, 'patches')+10*i, 44);
    g.bezier(a0, c1, c2, d0, color, {st:2.2, a:.8*vit, t:lt, arrow:lt > .96, glow:8});
    if (vit > .2) {
      const path = hPath(p0, p1, 24);
      packet(g, path, cycle(f, 84, i/3), P.gold, vit*ramp(f, at(b, 'patches')+36, 24), 6);
    }
  });

  // E · Right specification column (typographic + vector marks, zero cards).
  const SX = 1350;
  const accent = (y:number, c:string, a:number) => g.data([SX-20, y-20, 5, 40], c, a);

  const lay = on(b, 'layers', 24);
  accent(260, P.green, lay);
  tex(g, `${col(P.green, '32')}\\;\\text{Layers}`, SX, 260, 36, {align:'left', a:lay, write:on(b, 'layers', 42)});
  ink(g, '32 层骨干', SX+texW('32\\;\\text{Layers}', 36)+24, 260, 24, lay, P.gloss, 'left');

  const par = on(b, 'params', 24);
  accent(332, P.gold, par);
  tex(g, `${col(P.gold, '631\\text{M}')}\\;\\text{Params}`, SX, 332, 36, {align:'left', a:par, write:on(b, 'params', 42)});
  ink(g, 'ViT-H 维度', SX+texW('631\\text{M}\\;\\text{Params}', 36)+24, 332, 24, on(b, 'vith', 28), P.gloss, 'left');

  g.line([SX-20, 384, 1810, 384], P.axis, 1.2, on(b, 'vith', 30));

  const kept:[string, string, number][] = [
    ['preln', 'Pre-LN · 预归一化', 432],
    ['gelu', 'GELU', 494],
    ['biased', 'Biased Linear · 带偏置线性层', 556],
  ];
  for (const [cue, label, y] of kept) {
    const a = on(b, cue, 28);
    check(g, SX+4, y, 22, P.green, a);
    ink(g, label, SX+34, y, 24, a, P.white, 'left');
  }

  const dropped:[string, string, number][] = [
    ['absolute', 'Abs Pos Embed · 绝对位置编码', 640],
    ['cls', 'CLS Token · 分类词元', 704],
  ];
  for (const [cue, label, y] of dropped) {
    const a = on(b, cue, 28), xT = ramp(f, at(b, cue)+24, 30);
    cross(g, SX+4, y, 11, P.coral, a, xT);
    ink(g, label, SX+34, y, 24, a*mix(1, .52, xT), P.gloss, 'left');
    strike(g, SX+30, SX+390, y, xT, a*.9, P.coral);
  }

  ink(g, 'MiniMax-M4 · Fig 4 (pp. 7–8)', 1830, 856, 18, fig, P.gloss, 'right', 'source');
}

// ── 3.2 ─────────────────────────────────────────────────────────────────────
// 12 sampled frames → S zoom-ribbons → 6 compressed frames (Seg 1: 4, Seg 2: 2) → block-diagonal mask & packed varlen.
const FX = 490, FW = 744, CW = FW/6;
const MX = 230, MY = 396, MC = 68;
const segOf = (i:number) => i < 4 ? 0 : 1;

export function segments(g:Stage, b:Clock) {
  const f = b.frame, intro = clamp(f/18);
  const vid = on(b, 'videos', 36), c4 = on(b, 'c4', 36), s8 = on(b, 's8', 36);

  // Top strip · sampled frames (12 cells) funneling via S-ribbons into 6 compressed frames.
  ink(g, 'Sampled · 采样帧', FX-20, 116, 22, vid, P.gloss, 'right');
  intervals(g, [FX, 98, FW, 36], 12, vid, {
    c1:P.blue, c2:P.cyan, hi1:P.coral, hi2:P.orange, base:.52,
    lit:i => i >= 8 ? .78 : 0, glow:6,
  });

  // 6 S zoom-ribbons collapsing 2 sampled frames → 1 compressed frame.
  for (let c = 0; c < 6; c++) {
    const x0 = FX+c*CW, ra = ramp(f, at(b, 'c4')+10*c, 28);
    const col1 = c < 4 ? P.cyan : P.coral, col2 = c < 4 ? P.blue : P.orange;
    g.zoomRibbon([x0+4, x0+CW-4, 136], [x0+12, x0+CW-12, 200], col1, {
      fill2:col2, line:col1, st:1.2, a:.65*ra, fillAlpha:.22, t:ra, main:false,
    });
    g.gradRect([x0+4, 202, CW-8, 42], c < 4 ? P.blue : P.coral, c < 4 ? P.cyan : P.orange, {
      a:.9*ra, line:P.white, st:1.4, glow:6*ra, main:true,
    });
  }

  // Neighbouring text tokens + static image forming its own segment.
  intervals(g, [140, 204, 120, 38], 3, intro, {c1:P.axis, c2:P.gloss, base:.55});
  intervals(g, [1274, 204, 120, 38], 3, intro, {c1:P.axis, c2:P.gloss, base:.55});
  ink(g, 'Text · 文本', 200, 286, 20, intro, P.gloss);
  ink(g, 'Text · 文本', 1334, 286, 20, intro, P.gloss);

  const img = on(b, 'static', 30);
  g.gradRect([298, 202, 148, 42], P.blue, P.lightCyan, {a:.9*img, line:P.white, st:1.4, glow:8*img, main:true});
  ink(g, 'Image · 单图', 372, 286, 20, img, P.lightCyan);

  // Explicit gold boundaries (never cross text or image boundaries).
  const nv = on(b, 'never', 30);
  for (const x of [278, 466, FX+4*CW, 1254]) {
    g.line([x, 192, x, 256], P.gold, 2.8, nv, false, false, false, 10);
  }

  // Segment brackets beneath the compressed row.
  const br = (x0:number, x1:number, color:string, s:string, a:number) => {
    if (a <= .002) return;
    g.path([[x0, 254], [x0, 262], [x1, 262], [x1, 254]], color, 2, a);
    ink(g, s, (x0+x1)/2, 294, 22, a, color);
  };
  br(FX+4, FX+4*CW-4, P.cyan, 'Segment 1 · 4 压缩帧 (8 采样帧)', c4);
  br(FX+4*CW+4, FX+6*CW-4, P.coral, 'Segment 2 · 2 帧', c4);

  // Right-top F_max = 4 LaTeX callout.
  tex(g, `F_{\\max} = ${col(P.gold, '4')}`, 1630, 148, 48, {
    a:on(b, 'c4', 16), write:on(b, 'c4', 44), glow:10*s8,
  });
  ink(g, '≤ 4 Compressed · 8 Sampled', 1630, 214, 22, s8, P.gloss);

  // Bottom-left · 6×6 Cross-Frame Attention mask matrix (diagonal blocks glowing, outside pure void).
  const mk = Math.max(intro*.35, on(b, 'vit', 36)), bi = on(b, 'bidir', 36);
  ink(g, 'Seg 1', MX+2*MC, MY-26, 22, mk, P.cyan);
  ink(g, 'Seg 2', MX+5*MC, MY-26, 22, mk, P.coral);
  ink(g, 'Seg 1', MX-18, MY+2*MC, 22, mk, P.cyan, 'right');
  ink(g, 'Seg 2', MX-18, MY+5*MC, 22, mk, P.coral, 'right');

  const sweep = on(b, 'patches', 30)*off(b, 'explicit', 30);
  const sv = (f-at(b, 'patches'))/48, row = stairs(5-Math.abs(5-sv%10));
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
    const x = MX+c*MC, y = MY+r*MC, same = segOf(r) === segOf(c);
    g.rect([x+3, y+3, MC-6, MC-6], P.axis, 1, .45*mk, true);
    if (same) {
      const a = bi*ramp(f, at(b, 'bidir')+5*(r+c), 24);
      const c1 = segOf(r) ? P.coral : P.blue, c2 = segOf(r) ? P.orange : P.cyan;
      g.gradRect([x+3, y+3, MC-6, MC-6], c1, c2, {a:.88*a, line:P.white, st:1.2, main:true});
      const hit = clamp(1-Math.abs(row-r)*1.6);
      if (sweep*hit > .01) g.rect([x+3, y+3, MC-6, MC-6], P.white, 2.6, sweep*hit, false, false, 10);
    }
  }
  const wall = on(b, 'explicit', 30);
  g.line([MX+4*MC, MY-4, MX+4*MC, MY+6*MC+4], P.gold, 3, wall, false, true, false, 10);
  g.line([MX-4, MY+4*MC, MX+6*MC+4, MY+4*MC], P.gold, 3, wall, false, true, false, 10);
  const blk = on(b, 'block', 30);
  for (const [cx, cy] of [[MX+5*MC, MY+2*MC], [MX+2*MC, MY+5*MC]] as XY[]) {
    cross(g, cx, cy, 22, P.coral, wall, blk);
  }

  // Bottom-right · Insights + Padded → Packed Variable-Length S-ribbon compaction.
  const RX = 920;
  g.data([RX-20, 396, 5, 42], P.cyan, on(b, 'within', 30));
  ink(g, 'Within-Segment Bidirectional · 段内跨帧双向注意', RX, 417, 26, on(b, 'within', 30), P.white, 'left');
  ink(g, 'Space × Time, Both Directions · 全时空互看', RX, 468, 22, on(b, 'space', 30), P.cyan, 'left');
  g.data([RX-20, 506, 5, 34], P.coral, on(b, 'cross', 30));
  ink(g, 'Zero Cross-Boundary · 段间严格零关注', RX, 523, 24, on(b, 'cross', 30), P.coral, 'left');

  const pk = on(b, 'packed', 36), vl = on(b, 'varlen', 36), zp = on(b, 'zero', 30);
  const seqs:[string, string, number][] = [[P.blue, P.cyan, 4], [P.coral, P.orange, 2], [P.blue, P.lightCyan, 1]];
  const PX = 1130, U = 44;

  // Padded row (y = 602..640): 3 fixed slots of 4 cells, wasted cells dashed.
  ink(g, 'Padded · 补 0', PX-20, 621, 22, pk, P.gloss, 'right');
  seqs.forEach(([c1, c2, n], s) => {
    const sx = PX+s*(4*U+24);
    for (let i = 0; i < 4; i++) {
      const x = sx+i*U;
      if (i < n) g.gradRect([x, 602, U-6, 38], c1, c2, {a:.85*pk*mix(1, .36, vl), line:P.white, st:1, main:true});
      else g.rect([x, 602, U-6, 38], P.axis, 1.4, pk*mix(.8, .25, vl), false, true);
    }
  });
  strike(g, PX-8, PX+3*(4*U+24)-24, 621, vl, pk*.9, P.coral);

  // S zoom-ribbons compacting active spans directly into the packed varlen bar (y = 724..766).
  ink(g, 'Packed Varlen · 变长打包', PX-20, 745, 22, vl, P.white, 'right');
  let cursor = PX;
  seqs.forEach(([c1, c2, n], s) => {
    const sx = PX+s*(4*U+24), sw = n*U-6;
    const ra = vl*ramp(f, at(b, 'varlen')+10*s, 32);
    g.zoomRibbon([sx, sx+sw, 642], [cursor, cursor+sw, 722], c2, {
      fill2:c1, line:c2, st:1.2, a:.62*ra, fillAlpha:.18, t:ra, main:false,
    });
    for (let i = 0; i < n; i++) {
      g.gradRect([cursor+i*U, 724, U-6, 42], c1, c2, {a:.92*ra, line:P.white, st:1.3, glow:6*ra, main:true});
    }
    cursor += n*U;
    if (s < 2) g.line([cursor-3, 714, cursor-3, 774], P.gold, 2.8, ra, false, false, false, 8);
  });

  check(g, cursor+28, 745, 22, P.green, zp);
  ink(g, 'No Padding · 无填充', cursor+58, 745, 24, zp, P.green, 'left');
  ink(g, 'MiniMax-M4 · Fig 4 (pp. 7–8)', 1830, 856, 18, intro, P.gloss, 'right', 'source');
}

// ── 3.3 ─────────────────────────────────────────────────────────────────────
// 3D (t, h, w) patch-space lattice + Eq 7 in colour-linked LaTeX + 80-dim head bar (26t+26h+26w+2) with phase dials.
const HX = 180, DPX = 19.5, HY = 584;
const BANDS:[string, string, number, number, string, string][] = [
  ['t (Time) · 时间', 'n26t', 0, 26, P.purple, P.magenta],
  ['h (Height) · 高度', 'n26h', 26, 26, P.blue, P.cyan],
  ['w (Width) · 宽度', 'n26w', 52, 26, P.cyan, P.green],
  ['不变', 'two', 78, 2, P.axis, P.gloss],
];

export function rope(g:Stage, b:Clock) {
  const f = b.frame, intro = clamp(f/18);

  // A · Top-left 3D (t, h, w) spacetime patch lattice.
  const yaw = mix(-.76, -.48, lin(f, 0, b.row.frames));
  const cam = makeCam3D({yaw, pitch:.38, dist:6.6, cx:356, cy:262, scale:720, target:[0, 0, .55]});
  const lat = Math.max(intro*.45, on(b, 'each', 36));
  const wide = on(b, 'variable', 64);
  const xSpan = mix(1.35, 1.9, wide);

  drawGrid3D(g, cam, {xRange:[-xSpan, xSpan], yRange:[-1.2, 1.2], stepX:xSpan/2, stepY:.6, a:.28*lat, borderAlpha:.7*lat});
  drawAxes3D(g, cam, {xRange:[-xSpan, xSpan+.35], yRange:[-1.2, 1.55], zRange:[0, 1.45], origin:[-xSpan, -1.2, 0], ticks:0, a:.88*lat});

  // Two spacetime image planes at t=0 and t=1 (plus segment-reset boundary plane on boundary@846).
  const sliceA = on(b, 'each', 36);
  const tSlices = [
    {y:-.7, c:P.cyan, a:.22*sliceA},
    {y:.15, c:P.purple, a:.24*on(b, 'restart', 36)},
    {y:.95, c:P.coral, a:.24*on(b, 'boundary', 36)},
  ];
  for (const sl of tSlices) {
    if (sl.a <= .005) continue;
    drawSurface3D(g, cam, (u, v) => [mix(-xSpan, xSpan, u), sl.y, mix(.08, 1.15, v)], [0, 1], [0, 1], {
      nu:6, nv:4, color:sl.c, wireColor:sl.c, wireSt:.7, a:sl.a, yMaxScreen:410, main:true,
    });
  }

  // Highlighted patch coordinate (t, h, w) with 3 coloured axis drop-lines.
  const pick = on(b, 'coord', 30);
  const px3:Vec3 = [mix(.2, .65, wide), mix(-.7, .15, on(b, 'restart', 40)), .78];
  if (pick > .005) {
    const p = proj(cam, px3);
    const pW = proj(cam, [px3[0], -1.2, 0]);
    const pT = proj(cam, [-xSpan, px3[1], 0]);
    const pH = proj(cam, [-xSpan, -1.2, px3[2]]);
    const pFloor = proj(cam, [px3[0], px3[1], 0]);
    g.line([p[0], p[1], pFloor[0], pFloor[1]], P.cyan, 1.6, .8*pick, false, false, true);
    g.line([pFloor[0], pFloor[1], pW[0], pW[1]], P.green, 1.6, .8*pick, false, false, true);
    g.line([pFloor[0], pFloor[1], pT[0], pT[1]], P.purple, 1.6, .8*pick, false, false, true);
    g.dot(pH[0], pH[1], 4.5, P.cyan, pick);
    g.dot(pW[0], pW[1], 4.5, P.green, pick);
    g.dot(pT[0], pT[1], 4.5, P.purple, pick);
    g.dot(p[0], p[1], 10, P.gold, pick, true, 16);
    g.dot(p[0], p[1], 3.8, P.white, pick);
  }

  // Axis symbol labels projected at tips (clamped well inside safe zone).
  { const [x, y] = proj(cam, [xSpan+.48, -1.2, 0]); tex(g, vW, x+6, Math.min(395, y), 28, {a:lat, align:'left'}); }
  { const [x, y] = proj(cam, [-xSpan, 1.72, 0]); tex(g, vT, x-4, Math.min(395, y-6), 28, {a:lat, align:'right'}); }
  { const [x, y] = proj(cam, [-xSpan, -1.2, 1.62]); tex(g, vH, x, Math.max(76, y-12), 28, {a:lat}); }

  // B · Center-top coordinate readout & time-index segment reset track (cleanly separated from 3D prism).
  const coordA = on(b, 'coord', 24);
  tex(g, `(${vT},\\, ${vH},\\, ${vW})`, 764, 134, 42, {align:'left', a:coordA, write:on(b, 'coord', 40)});
  ink(g, 'Patch Coordinate · 块时空坐标', 764, 188, 22, coordA, P.gloss, 'left');

  const tr = on(b, 'images', 36), rs = on(b, 'restart', 36), bd = on(b, 'boundary', 30);
  g.line([764, 266, 1112, 266], P.axis, 2, tr);
  const ticks:[number, string, number][] = [
    [790, '0', 0], [852, '1', 1], [914, '2', 1], [976, '3', 1], [1042, '0', 2], [1096, '1', 2],
  ];
  for (const [x, s, grp] of ticks) {
    const a = grp === 0 ? tr : grp === 1 ? rs : bd;
    g.dot(x, 266, 6, grp === 2 ? P.coral : P.purple, a, true, 6*a);
    ink(g, s, x, 232, 22, a, P.white, 'center', 'number');
  }
  g.line([1010, 226, 1010, 290], P.coral, 2.8, on(b, 'segment', 30), false, true, false, 8);
  ink(g, 'Image t=0 · 段边界归零重启', 764, 320, 22, bd, P.gloss, 'left');

  // C · Top-right Eq (7) in colour-linked LaTeX (no glass box).
  const eqTitle = on(b, 'eq', 28);
  g.data([1174, 114, 5, 198], P.gold, on(b, 'freq', 30));
  ink(g, 'Eq 7 · 3D RoPE Frequency', 1200, 126, 22, eqTitle, P.gloss, 'left');
  tex(g, `${vTheta} = 10000^{-2j/26}`, 1200, 196, 52, {
    align:'left', a:on(b, 'freq', 16), write:on(b, 'freq', 48), glow:10*on(b, 'j2', 30),
  });
  tex(g, 'j = 0,\\, 1,\\, \\ldots,\\, 12', 1200, 266, 28, {
    align:'left', a:on(b, 'j2', 16), write:on(b, 'j2', 36), color:P.gloss,
  });
  ink(g, '各轴共用网格直算频率', 1200, 312, 22, on(b, 'j2', 28), P.gloss, 'left');

  // D · Rotating rotary phase dials over each axis band of the 80-dim head.
  const head = Math.max(intro*.25, on(b, 'd80', 36));
  const turn = ramp(f, at(b, 'compute'), 140);
  BANDS.forEach(([, cue, d0, n, , c2], i) => {
    const cx = HX+DPX*(d0+n/2), cy = 458, r = i < 3 ? 44 : 22;
    const a = head*on(b, cue, 30);
    if (a <= .005) return;
    g.path(arc(cx, cy, r, 0, 2*Math.PI, 48), P.axis, 2, .75*a);
    const q = i < 3 ? -Math.PI/2+[2, 1, 3][i]*.95*turn+.18*i*on(b, 'coords', 50) : -Math.PI/2;
    if (i < 3 && turn > .01) {
      g.path(arc(cx, cy, r, -Math.PI/2, q, 32), c2, 4.5, a, false, false, 10);
    }
    g.line([cx, cy, cx+r*Math.cos(q), cy+r*Math.sin(q)], c2, 3, a, true, false, false, 8);
    g.dot(cx, cy, 4.5, P.white, a);
  });

  // E · 80-dim Attention Head Part-3 gradient interval bar (26 + 26 + 26 + 2).
  ink(g, '80-Dim Attention Head · 80 维注意力头', HX, 550, 24, head, P.white, 'left');
  g.rect([HX, HY, 80*DPX, 64], P.white, 1.5, head, true);
  BANDS.forEach(([label, cue, d0, n, c1, c2], i) => {
    const a = on(b, cue, 30), x = HX+DPX*d0, w = DPX*n;
    if (a <= .005) return;
    intervals(g, [x, HY, w*a, 64], i < 3 ? 13 : 2, a, {
      c1, c2, hi1:c1, hi2:c2, base:.86, lit:() => 0, edge:P.white,
    });
    if (i < 3) {
      ink(g, String(n), x+w/2, HY+32, 32, a, P.bg, 'center', 'number', 700);
      ink(g, label, x+w/2, HY+94, 22, a, c2);
    } else {
      ink(g, '2', x+w/2, 550, 22, a, P.gloss, 'center', 'number');
      ink(g, label, HX+80*DPX, HY+94, 22, a, P.gloss, 'right');
    }
  });

  // F · Colour-linked sum equation + arbitrary aspect ratio conclusion.
  tex(g, `${col(P.purple, '26')} + ${col(P.cyan, '26')} + ${col(P.green, '26')} + ${col(P.gloss, '2')} = ${col(P.gold, '80')}`,
    960, 748, 44, {a:on(b, 'unchanged', 16), write:on(b, 'unchanged', 48), glow:10*on(b, 'unchanged', 40)});
  ink(g, 'Arbitrary Aspect Ratios · No Interpolation · 任意长宽比免插值', 960, 818, 26, on(b, 'variable', 30), P.green);
  ink(g, 'MiniMax-M4 · Fig 4 & Eq 7 (p. 8)', 1830, 856, 18, intro, P.gloss, 'right', 'source');
}

// ── 3.4 ─────────────────────────────────────────────────────────────────────
// Two-stage compression funnel: 2× temporal (S-ribbons + 2×14×14 3D Conv) → 32-layer ViT → 4× spatial (Eq 8) → 4× / 8× cut.
export function compress(g:Stage, b:Clock) {
  const f = b.frame, intro = clamp(f/18);

  // A · Left stage: input 2× temporal merge.
  const inp = on(b, 'input', 30), pr = on(b, 'pair', 36), odd = on(b, 'odd', 30), cf = on(b, 'cframes', 36);
  ink(g, 'Input · Temporal 2× · 时域压缩', 330, 98, 24, Math.max(intro*.4, inp), P.white);

  // 5 video frames + 6th duplicated odd frame.
  for (let i = 0; i < 6; i++) {
    const x = 114+i*72, a = i < 5 ? inp*ramp(f, at(b, 'input')+5*i, 20) : odd;
    if (i < 5) g.gradRect([x, 168, 60, 42], P.purple, P.magenta, {a:.78*a, line:P.white, st:1.2, main:true});
    else g.rect([x, 168, 60, 42], P.purple, 2, a, true, true);
  }
  ink(g, 'Odd → Copy Last · 奇数补末帧', 534, 138, 20, odd, P.gloss, 'right');

  // 3 purple S-ribbons merging 6 frames → 3 compressed frames.
  for (let p = 0; p < 3; p++) {
    const x0 = 114+p*144, ra = pr*ramp(f, at(b, 'pair')+10*p, 28);
    g.zoomRibbon([x0+2, x0+130, 212], [x0+18, x0+114, 280], P.purple, {
      fill2:P.magenta, line:P.purple, st:1.2, a:.62*ra, fillAlpha:.22, t:ra, main:false,
    });
    const ca = cf*ramp(f, at(b, 'cframes')+8*p, 24);
    g.gradRect([x0+14, 282, 104, 44], P.purple, P.magenta, {a:.92*ca, line:P.white, st:1.4, glow:8*ca, main:true});
  }

  // Static image self-copy → 1 compressed frame.
  const st = on(b, 'static', 30);
  ink(g, 'Image → Self-Copy · 静图自复制', 114, 382, 20, st, P.gloss, 'left');
  g.gradRect([114, 410, 128, 42], P.blue, P.cyan, {a:.8*st, line:P.white, st:1.2, main:true});
  g.rect([254, 410, 128, 42], P.cyan, 2, st*ramp(f, at(b, 'static')+18, 22), true, true);
  g.zoomRibbon([116, 380, 454], [184, 312, 514], P.cyan, {
    fill2:P.blue, line:P.cyan, st:1.2, a:.6*on(b, 'flatten', 32), fillAlpha:.22, t:on(b, 'flatten', 32), main:false,
  });
  g.gradRect([182, 516, 132, 44], P.blue, P.cyan, {
    a:.92*ramp(f, at(b, 'cframes')+24, 24), line:P.white, st:1.4, glow:8*cf, main:true,
  });

  // 2×14×14 bias-free 3D conv LaTeX specification (no plaque box).
  const vol = on(b, 'vol', 24);
  g.data([114, 608, 5, 130], P.orange, vol);
  tex(g, `${col(P.orange, '2\\times 14\\times 14')}\\;\\text{RGB}\\;\\text{3D Conv}`, 136, 634, 30, {
    align:'left', a:vol, write:on(b, 'vol', 44),
  });
  ink(g, 'Bias-Free Linear Proj · 无偏置线性投影', 136, 684, 21, on(b, 'biasfree', 28), P.gloss, 'left');
  ink(g, '2× Temporal Cut · 时域 2 倍压缩', 136, 728, 21, on(b, 'conv', 28), P.purple, 'left');

  // B · Center pillar: 32-layer MiniMax ViT tower (visible from frame 18 as dim skeleton).
  const VX = 610, VW = 152, VY = 176, VH = 550;
  const vit = Math.max(intro*.35, on(b, 'ends', 36));
  g.line([VX, VY, VX, VY+VH], P.green, 2, vit, false, true, false, 6*on(b, 'ends', 36));
  g.line([VX+VW, VY, VX+VW, VY+VH], P.green, 2, vit, false, true, false, 6*on(b, 'ends', 36));
  g.rect([VX, VY, VW, VH], P.green, 1, .28*vit, true, true);
  ink(g, 'MiniMax ViT · 32 层', VX+VW/2, 148, 22, vit, P.white);
  for (let i = 0; i < 32; i++) {
    const la = on(b, 'ends', 24)*ramp(f, at(b, 'ends')+3*i, 20);
    if (la > .005) g.gradRect([VX+10, VY+VH-14-i*16.8, VW-20, 9.5], P.blue, P.green, {a:.86*la, line:P.white, st:.6, main:true});
  }

  // Glowing intake & output lanes across the ViT tower.
  const inLane = hPath([544, 304], [VX-6, 400], 22);
  const inLane2 = hPath([322, 538], [VX-6, 510], 22);
  g.bezier(...hCtl([544, 304], [VX-6, 400]), P.purple, {st:2.2, a:.85*cf, t:cf, arrow:cf > .95, glow:8});
  g.bezier(...hCtl([322, 538], [VX-6, 510]), P.cyan, {st:2.2, a:.85*cf, t:cf, arrow:cf > .95, glow:8});
  const flowEnv = cf*off(b, 'interleave', 36);
  for (let j = 0; j < 2; j++) {
    packet(g, inLane, cycle(f, 84, j/2), P.purple, flowEnv, 5.5);
    packet(g, inLane2, cycle(f, 84, j/2+.25), P.cyan, flowEnv, 5.5);
  }

  // C · Center-right stage: 2×2 window → 4 GELU MLP_proj → MLP_merge → 1 token e_m + Eq (8).
  const out = on(b, 'output', 36), prj = on(b, 'projects', 36), mg = on(b, 'merge', 36);
  ink(g, 'Output · Spatial 4× · 空域融合', 1140, 98, 24, out, P.white);
  g.bezier(...hCtl([VX+VW+6, 300], [856, 300]), P.green, {st:2.2, a:.85*out, t:out, arrow:out > .95, glow:8});

  const PZ:XY[] = [[866, 232], [932, 232], [866, 298], [932, 298]];
  PZ.forEach(([x, y], i) => {
    const pa = out*ramp(f, at(b, 'output')+6*i, 20);
    g.gradRect([x, y, 58, 58], P.blue, P.cyan, {a:.88*pa, line:P.white, st:1.2, main:true});
    tex(g, `h_{${i}}`, x+29, y+29, 24, {a:pa, color:P.bg});
  });
  g.rect([858, 224, 140, 140], P.gold, 2.5, on(b, 'win', 28), true, false, 10);
  ink(g, '2×2 Window · 合并窗', 928, 194, 21, on(b, 'four', 28), P.gold);

  // 4 glowing bezier lanes through MLP_proj (z_0..z_3) into MLP_merge → single gold token e_m.
  const emX = 1368, emY = 294;
  for (let i = 0; i < 4; i++) {
    const y = 178+i*74, a = prj*ramp(f, at(b, 'projects')+8*i, 24);
    const p0:XY = [1004, i < 2 ? 261 : 327], pMid:XY = [1102, y+20];
    g.bezier(...hCtl(p0, pMid), P.lightCyan, {st:1.8, a:.8*a, t:a, glow:6});
    g.gradRect([1106, y, 88, 40], P.blue, P.lightCyan, {a:.88*a, line:P.white, st:1.2, main:true});
    tex(g, `z_{${i}}`, 1150, y+20, 24, {a, color:P.bg});

    const ma = mg*ramp(f, at(b, 'merge')+6*i, 26);
    g.bezier(...hCtl([1198, y+20], [1328, emY]), P.gold, {st:2, a:.85*ma, t:ma, glow:8});
    if (ma > .4) packet(g, hPath([1198, y+20], [1328, emY], 20), cycle(f, 72, i/4), P.gold, ma, 4.5);
  }
  ink(g, 'GELU MLP', 1150, 474, 21, on(b, 'gelu', 28), P.lightCyan);
  ink(g, 'Merge MLP', 1368, 360, 21, mg, P.gold);
  const emA = ramp(f, at(b, 'merge')+30, 26);
  g.gradRect([1336, emY-30, 64, 60], P.gold, P.orange, {a:.95*emA, line:P.white, st:1.8, glow:16*emA, main:true});
  tex(g, 'e_{m}', 1368, emY, 28, {a:emA, color:P.bg});

  // Eq (8) written in colour-linked LaTeX below the spatial funnel.
  const e8 = on(b, 'eq8', 24);
  g.data([856, 534, 5, 174], P.gold, e8);
  ink(g, 'Eq 8 · Two-Stage GELU MLP · 双级空域融合', 878, 544, 22, e8, P.gloss, 'left');
  tex(g, `${vZ} = \\mathrm{MLP}_{\\text{proj}}(${vHi})`, 878, 606, 36, {
    align:'left', a:on(b, 'projects', 16), write:on(b, 'projects', 48),
  });
  tex(g, `${vEm} = \\mathrm{MLP}_{\\text{merge}}([\\,${col(P.lightCyan, 'z_{4m}')},\\ldots,${col(P.lightCyan, 'z_{4m+3}')}\\,])`,
    878, 682, 34, {align:'left', a:on(b, 'fuses', 16), write:on(b, 'fuses', 52), glow:8*mg});

  // D · Right-side 4× / 8× reduction counters & interleaved 1D-RoPE backbone stream.
  const RX = 1690;
  tex(g, `${col(P.cyan, '4\\times')}`, RX, 224, 60, {
    a:on(b, 'x4', 16), write:on(b, 'x4', 40), glow:10*on(b, 'x4', 30),
  });
  ink(g, 'Image · 图像 4× 缩减', RX, 282, 22, on(b, 'x4', 28), P.gloss);

  tex(g, `${col(P.gold, '8\\times')}`, RX, 384, 60, {
    a:on(b, 'x8', 16), write:on(b, 'x8', 40), glow:12*on(b, 'pairs', 30),
  });
  ink(g, 'Video · 视频 8× (2×4)', RX, 442, 22, on(b, 'pairs', 28), P.gloss);

  // Interleaved text + merged visual token sequence → 1D-RoPE backbone rail.
  const il = on(b, 'interleave', 36), r1 = on(b, 'rope1d', 36);
  const kinds = [0, 0, 1, 1, 1, 0, 1, 1, 0];
  kinds.forEach((v, i) => {
    const a = il*ramp(f, at(b, 'interleave')+5*i, 20);
    g.gradRect([1540+i*33, 558, 27, 30], v ? P.gold : P.axis, v ? P.orange : P.gloss, {
      a:.9*a, line:P.white, st:1, glow:v ? 6*a : 0, main:true,
    });
  });
  g.zoomRibbon([1540, 1831, 590], [1540, 1831, 668], P.lightCyan, {
    fill2:P.blue, line:P.lightCyan, st:1.2, a:.55*r1, fillAlpha:.16, t:r1, main:false,
  });
  g.gradRect([1540, 670, 291, 44], P.blue, P.lightCyan, {a:.9*r1, line:P.white, st:1.5, glow:10*r1, main:true});
  ink(g, '1D-RoPE', 1686, 692, 26, r1, P.bg, 'center', 'anchor', 700);
  ink(g, '统一 1D-RoPE 主干', 1686, 748, 22, r1, P.lightCyan);

  ink(g, 'MiniMax-M4 · Fig 4 & Eq 8 (pp. 8–9)', 1830, 856, 18, intro, P.gloss, 'right', 'source');
}
