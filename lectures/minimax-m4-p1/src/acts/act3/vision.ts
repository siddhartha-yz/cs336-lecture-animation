// Act 3.1–3.4: the native vision pathway — 28px alignment, segment mask, 3D RoPE, 4×/8× compression.
import {Clock, Stage, P, at, arrow, chip, clamp, cross, cycle, grid, ink, lin, mix, on, off, packet,
  plaque, ramp, strike, type Bounds, type XY} from './kit';

/** Smooth staircase: integer plateaus joined by eased steps (continuous, no rounding). */
const stairs = (u:number) => u-Math.sin(2*Math.PI*u)/(2*Math.PI);

// ── 3.1 ─────────────────────────────────────────────────────────────────────
// Three inputs keep their aspect ratio, then snap to integer multiples of 28 screen pixels.
type Img = {x:number; y:number; w0:number; h0:number; w:number; h:number; color:string};
const LAND:Img = {x:190, y:300, w0:463, h0:271, w:476, h:280, color:P.cyan};
const PORT:Img = {x:730, y:300, w0:157, h0:239, w:168, h:252, color:P.blue};
const VID:Img = {x:190, y:650, w0:300, h0:150, w:308, h:168, color:P.purple};
function image(g:Stage, m:Img, k:number, snap:number, a:number, dx=0, dy=0, grid28=0, grid14=0) {
  const w = mix(m.w0*k, m.w, snap), h = mix(m.h0*k, m.h, snap), x = m.x+dx, y = m.y+dy;
  g.data([x, y, w, h], m.color, .5*a);
  // Horizon line: content inside the frame, so a resize reads as the same picture.
  g.line([x+.06*w, y+.62*h, x+.94*w, y+.62*h], P.white, 1.5, .35*a);
  grid(g, [x, y, w, h], 28, P.white, 1, .55*grid28*a);
  if (grid14 > 0) {
    for (let u = 14; u < w; u += 28) g.line([x+u, y, x+u, y+h], P.gloss, .8, .4*grid14*a);
    for (let v = 14; v < h; v += 28) g.line([x, y+v, x+w, y+v], P.gloss, .8, .4*grid14*a);
  }
}
export function pathway(g:Stage, b:Clock) {
  const f = b.frame;
  // Chapter card (≈ 4 s), retiring as Figure 4 assembles.
  const card = ramp(f, 0, 30)*(1-ramp(f, at(b, 'fig')-10, 40));
  ink(g, 'Act 3 · 第 3 幕', 960, 300, 34, card, P.gold);
  g.line([700, 348, 1220, 348], P.gold, 2, card);
  ink(g, 'Native Multimodality · 10-Step Muon · Modality-Separated MoE', 960, 420, 44, card);
  ink(g, '原生多模态、10 步 Muon、视觉路由与 FP4 QAT', 960, 496, 36, card, P.gloss);
  ink(g, 'MiniMax-M4 · §2.2–§2.4 · pp. 7–11', 960, 572, 22, card, P.gloss, 'center', 'source');
  // Top row: bolted-on vision is struck; text, images and videos share one frame from day 1.
  const bolt = on(b, 'bolt');
  chip(g, [1430, 144, 340, 68], P.coral, 'Bolt-On Vision · 外挂视觉', bolt, 24, .3);
  cross(g, 1806, 178, 13, P.coral, bolt, on(b, 'm4'));
  const mods:[string, string, string, number][] = [
    ['text', 'Text · 文本', P.gloss, 160], ['images', 'Image · 图像', P.cyan, 350], ['videos', 'Video · 视频', P.purple, 540]];
  for (const [cue, s, c, x] of mods) chip(g, [x-8, 144, 186, 68], c, s, on(b, cue), 24, .4);
  arrow(g, [726, 178], [790, 178], ramp(f, at(b, 'videos'), 30), P.white, 1, 2.5);
  chip(g, [800, 144, 580, 68], P.green, 'Unified Space-Time Training · 统一时空联合训练', on(b, 'videos', 40), 24, .4);
  // Figure 4, left half: arbitrary inputs → resize under the pixel budget → snap to 28 px.
  const fig = ramp(f, at(b, 'fig'), 40), shown = fig;
  const k = mix(1.07, 1, ramp(f, at(b, 'resized'), 60));
  const snap = ramp(f, at(b, 'align'), 60), g28 = on(b, 'px28', 40), g14 = on(b, 'p14', 40);
  for (let s = 2; s >= 0; s--) image(g, VID, k, snap, shown*(s ? .55 : 1), 16*s, -16*s, s ? 0 : g28, s ? 0 : g14);
  image(g, LAND, k, snap, shown, 0, 0, g28, g14);
  image(g, PORT, k, snap, shown, 0, 0, g28, g14);
  // Target boxes appear just before the snap.
  for (const m of [LAND, PORT, VID]) g.rect([m.x, m.y, m.w, m.h], P.gold, 1.5, on(b, 'align', 20)*(1-snap*.7), false, true);
  ink(g, 'Dynamic 28px Alignment · 动态分辨率对齐 28px', 190, 262, 26, on(b, 'align'), P.white, 'left');
  ink(g, 'Keep Aspect · 保持长宽比', 814, 620, 24, on(b, 'aspect'), P.gloss);
  ink(g, 'Pixel Budget · 像素预算', 814, 664, 24, on(b, 'budget'), P.gloss);
  ink(g, 'H, W = n × 28 px', 580, 732, 30, g28, P.gold, 'left', 'formula');
  ink(g, '14×14 Patch × 2×2 Merge', 580, 780, 24, g14, P.white, 'left', 'formula');
  ink(g, '图像块 14×14 · 合并窗 2×2', 580, 820, 22, on(b, 'm22'), P.gloss, 'left');
  // The 2×2 merge window steps cell by cell across one row of the landscape frame.
  const mw = on(b, 'm22');
  if (mw > 0) {
    const v = (f-at(b, 'm22'))/45, tri = 14-Math.abs(14-v%28);
    const wx = LAND.x+28*(1+stairs(tri)), wy = LAND.y+28*3;
    g.data([wx, wy, 28, 28], P.gold, .55*mw);
    g.rect([wx, wy, 28, 28], P.gold, 2.5, mw, true);
  }
  // ViT-H backbone: 32 layers, 631M parameters.
  const vit = on(b, 'patches', 40), lay = on(b, 'layers', 30);
  g.glass([1080, 290, 280, 520], P.green, .36*vit);
  ink(g, 'MiniMax ViT', 1220, 252, 30, vit, P.white);
  for (let i = 0; i < 32; i++) {
    const y = 320+i*14.6;
    g.data([1110, y, 220, 8], P.green, .85*ramp(f, at(b, 'layers')+4*i, 20));
  }
  arrow(g, [930, 520], [1060, 520], on(b, 'patches', 30), P.white, 1, 2.5);
  for (let j = 0; j < 3; j++) {
    const u = cycle(f, 90, j/3);
    packet(g, [[930, 520], [1060, 520]], u, P.gold, vit*ramp(f, at(b, 'patches')+20, 20), 6);
  }
  ink(g, '32 Layers · 32 层', 1400, 330, 28, lay, P.white, 'left', 'number');
  ink(g, '631M Params · 631M 参数', 1400, 380, 28, on(b, 'params'), P.gold, 'left', 'number');
  ink(g, 'ViT-H Dims · ViT-H 维度', 1400, 430, 24, on(b, 'vith'), P.gloss, 'left');
  chip(g, [1400, 466, 400, 64], P.green, 'Pre-LN · 预归一化', on(b, 'preln'), 24);
  chip(g, [1400, 546, 400, 64], P.green, 'GELU', on(b, 'gelu'), 24);
  chip(g, [1400, 626, 400, 64], P.green, 'Biased Linear · 带偏置线性层', on(b, 'biased'), 24);
  const abs = on(b, 'absolute'), cls = on(b, 'cls');
  chip(g, [1400, 708, 400, 62], P.coral, 'Abs Pos Embed · 绝对位置编码', abs, 24, .28, P.gloss);
  cross(g, 1834, 739, 12, P.coral, abs, ramp(f, at(b, 'absolute')+30, 30));
  chip(g, [1400, 788, 400, 62], P.coral, 'CLS Token · 分类词元', cls, 24, .28, P.gloss);
  cross(g, 1834, 819, 12, P.coral, cls, ramp(f, at(b, 'cls')+24, 30));
  ink(g, 'MiniMax-M4 · Fig 4 (pp. 7–8)', 1220, 856, 20, fig, P.gloss, 'center', 'source');
}

// ── 3.2 ─────────────────────────────────────────────────────────────────────
// 12 sampled frames → 6 compressed frames → Segment 1 (4) + Segment 2 (2); one image = one segment.
const SX = 520, SP = 64, CP = 128, CW = 120;
const MX = 330, MY = 400, MC = 72;
const segOf = (i:number) => i < 4 ? 0 : 1;
export function segments(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 40);
  const vid = on(b, 'videos', 40), c4 = on(b, 'c4', 40), s8 = on(b, 's8', 40);
  // Packed sequence: text · image · video segments · text.
  ink(g, 'Sampled Frames · 采样帧', SX-24, 160, 22, vid, P.gloss, 'right');
  for (let i = 0; i < 12; i++) {
    const a = vid*ramp(f, at(b, 'videos')+5*i, 20);
    g.data([SX+i*SP, 140, 56, 40], segOf(i/2) ? P.coral : P.cyan, .45*a);
  }
  for (let c = 0; c < 6; c++) {
    const x = SX+c*CP, a = ramp(f, at(b, 'c4')+12*c, 24);
    g.line([x+28, 184, x+CW/2, 226], P.axis, 1.5, a);
    g.line([x+SP+28, 184, x+CW/2, 226], P.axis, 1.5, a);
    g.data([x, 230, CW, 44], c < 4 ? P.cyan : P.coral, .86*a);
  }
  for (let t = 0; t < 3; t++) {
    g.data([180+t*40, 236, 32, 32], P.gloss, .8*intro);
    g.data([1310+t*40, 236, 32, 32], P.gloss, .8*intro);
  }
  ink(g, 'Text', 240, 318, 22, intro, P.gloss);
  ink(g, 'Text', 1370, 318, 22, intro, P.gloss);
  const img = on(b, 'static');
  g.data([330, 230, 120, 44], P.blue, .86*img);
  ink(g, 'Image · 单图成段', 390, 318, 22, img, P.white);
  // Segment brackets.
  const br = (x0:number, x1:number, color:string, s:string, a:number) => {
    g.path([[x0, 286], [x0, 294], [x1, 294], [x1, 286]], color, 2, a);
    ink(g, s, (x0+x1)/2, 328, 22, a, color);
  };
  br(SX, SX+3*CP+CW, P.cyan, 'Segment 1 · 4 压缩帧 = 8 采样帧', c4);
  br(SX+4*CP, SX+5*CP+CW, P.coral, 'Segment 2', c4);
  ink(g, 'F_max = 4', 1610, 190, 40, s8, P.gold, 'center', 'formula');
  ink(g, '≤ 4 Compressed · 8 Sampled', 1610, 246, 22, s8, P.gloss);
  // Never across text or image boundaries.
  const nv = on(b, 'never');
  for (const x of [311, 485, SX+4*CP-4, 1295]) g.line([x, 222, x, 282], P.gold, 2.5, nv);
  // Mask matrix: 6 compressed frames on both axes.
  const mk = on(b, 'vit', 40), bi = on(b, 'bidir', 40);
  ink(g, 'Seg 1', MX+2*MC, MY-29, 22, mk, P.cyan);
  ink(g, 'Seg 2', MX+5*MC, MY-29, 22, mk, P.coral);
  ink(g, 'Seg 1', MX-20, MY+2*MC, 22, mk, P.cyan, 'right');
  ink(g, 'Seg 2', MX-20, MY+5*MC, 22, mk, P.coral, 'right');
  const sweep = on(b, 'patches', 30)*off(b, 'explicit', 30);
  const v = (f-at(b, 'patches'))/50, row = stairs(5-Math.abs(5-v%10));
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
    const x = MX+c*MC, y = MY+r*MC, same = segOf(r) === segOf(c);
    g.rect([x+3, y+3, MC-6, MC-6], P.axis, 1, mk*.6, true);
    if (same) {
      const a = bi*ramp(f, at(b, 'bidir')+6*(r+c), 24);
      g.data([x+3, y+3, MC-6, MC-6], segOf(r) ? P.coral : P.cyan, .86*a);
      const hit = clamp(1-Math.abs(row-r)*1.6);
      g.rect([x+3, y+3, MC-6, MC-6], P.white, 2.5, sweep*hit, true);
    }
  }
  // Explicit boundaries: zero attention outside the diagonal blocks.
  const wall = on(b, 'explicit');
  g.line([MX+4*MC, MY, MX+4*MC, MY+6*MC], P.gold, 3, wall, false, true);
  g.line([MX, MY+4*MC, MX+6*MC, MY+4*MC], P.gold, 3, wall, false, true);
  for (const [cx, cy] of [[MX+5*MC, MY+2*MC], [MX+2*MC, MY+5*MC]] as XY[]) cross(g, cx, cy, 22, P.coral, wall, ramp(f, at(b, 'block'), 30));
  // Right panel.
  ink(g, 'Within-Segment Bidirectional', 1330, 420, 30, on(b, 'within'), P.white);
  ink(g, '段内跨帧双向注意', 1330, 467, 26, on(b, 'within'), P.gloss);
  ink(g, 'Space × Time, Both Directions · 段内全时空互看', 1330, 512, 24, on(b, 'space'), P.cyan);
  ink(g, 'Zero Cross-Boundary · 段间注意力为 0', 1330, 566, 26, wall, P.coral);
  // Padded batch vs packed variable-length batch.
  const pk = on(b, 'packed', 40), vl = on(b, 'varlen', 40), zp = on(b, 'zero');
  const seqs:[string, number][] = [[P.cyan, 4], [P.coral, 2], [P.blue, 1]];
  ink(g, 'Padded · 补 0', 1150, 664, 22, pk, P.gloss, 'right');
  seqs.forEach(([c, n], s) => {
    for (let i = 0; i < 4; i++) {
      const x = 1180+s*176+i*40;
      if (i < n) g.data([x, 646, 34, 36], c, .8*pk);
      else g.rect([x, 646, 34, 36], P.axis, 1.5, pk, true, true);
    }
  });
  strike(g, 1170, 1702, 664, ramp(f, at(b, 'varlen'), 30), pk*.9);
  ink(g, 'Packed Varlen · 变长打包', 1150, 748, 22, vl, P.white, 'right');
  let x = 1180;
  seqs.forEach(([c, n], s) => {
    for (let i = 0; i < n; i++, x += 40) g.data([x, 730, 34, 36], c, .86*vl*ramp(f, at(b, 'varlen')+8*s, 24));
    if (s < 2) g.line([x-3, 722, x-3, 774], P.gold, 2.5, vl);
  });
  ink(g, 'No Padding · 无填充', 1500, 748, 24, zp, P.green, 'left');
  ink(g, 'MiniMax-M4 · Fig 4 (pp. 7–8)', 1840, 852, 20, intro, P.gloss, 'right', 'source');
}

// ── 3.3 ─────────────────────────────────────────────────────────────────────
// One 80-dim head, 18 px per dimension: 26 t + 26 h + 26 w + 2 unchanged.
const BX = 240, DPX = 18, BY = 540;
const SEGS:[string, string, number, number, string][] = [
  ['t (Time) · 时间', 'n26t', 0, 26, P.purple], ['h (Height) · 高度', 'n26h', 26, 26, P.cyan],
  ['w (Width) · 宽度', 'n26w', 52, 26, P.green], ['Unchanged · 不变', 'two', 78, 2, P.gloss]];
export function rope(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 40);
  // Patch lattice: h down, w across; columns grow later to show arbitrary aspect ratios.
  const lat = on(b, 'each', 40), wide = on(b, 'variable', 60);
  const cols = 6+2*wide;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
    const a = lat*clamp(cols-c)*ramp(f, at(b, 'each')+3*(r+c), 20);
    g.rect([200+c*40, 140+r*40, 34, 34], P.white, 1.2, .7*a, true);
  }
  const pick = on(b, 'coord');
  g.data([200+3*40, 140+40, 34, 34], P.gold, .85*pick);
  ink(g, 'w →', 200, 113, 22, lat, P.green, 'left');
  ink(g, 'h ↓', 180, 220, 22, lat, P.cyan, 'right');
  // Coordinate readout.
  const tval = on(b, 'zero') > .5 && f < at(b, 'restart') ? '0' : '2';
  ink(g, '(t, h, w)', 560, 153, 30, pick, P.white, 'left', 'formula');
  ink(g, '= (' + tval + ', 1, 3)', 560, 206, 30, on(b, 'w'), P.gold, 'left', 'formula');
  // Time index: 0 1 2 3 | 0 1 — restarts at each video segment boundary; images have t = 0.
  const tr = on(b, 'images', 40), rs = on(b, 'restart', 40);
  g.line([560, 290, 1000, 290], P.axis, 2, tr);
  const ticks:[number, string, number][] = [[600, '0', 0], [680, '1', 1], [760, '2', 1], [840, '3', 1], [920, '0', 2], [980, '1', 2]];
  for (const [x, s, grp] of ticks) {
    const a = grp === 0 ? tr : grp === 1 ? rs : on(b, 'boundary');
    g.dot(x, 290, 6, grp === 2 ? P.coral : P.purple, a, true);
    ink(g, s, x, 253, 22, a, P.white, 'center', 'number');
  }
  g.line([880, 248, 880, 304], P.coral, 2.5, on(b, 'segment'), false, true);
  ink(g, 'Image: t = 0 · Restart at Boundary · 段边界重启', 560, 336, 22, on(b, 'boundary'), P.gloss, 'left');
  // Eq 7.
  const eq = on(b, 'freq', 40);
  g.glass([1120, 130, 620, 150], P.gold, .3*eq);
  ink(g, 'θ_j = 10000^(−2j/26)', 1430, 186, 40, eq, P.gold, 'center', 'formula');
  ink(g, 'j = 0, 1, …, 12 · Eq 7 · 各轴共用频率', 1430, 244, 22, on(b, 'base', 40), P.white);
  // Dials: each axis rotates by (coordinate × θ); the 2 spare dims never rotate.
  const dial = on(b, 'd80', 40), turn = ramp(f, at(b, 'compute'), 150);
  SEGS.forEach(([, cue, d0, n, color], i) => {
    const cx = BX+DPX*(d0+n/2), cy = 420, r = i < 3 ? 52 : 30, a = dial*on(b, cue, 30);
    g.path(Array.from({length:49}, (_, k) => [cx+r*Math.cos(k*Math.PI/24), cy+r*Math.sin(k*Math.PI/24)] as XY), P.axis, 1.5, a);
    const q = i < 3 ? -Math.PI/2+[2, 1, 3][i]*.9*turn+.15*i*on(b, 'coords', 60) : -Math.PI/2;
    g.line([cx, cy, cx+r*Math.cos(q), cy+r*Math.sin(q)], color, 3, a, true);
    g.dot(cx, cy, 5, P.white, a);
  });
  // The head bar.
  const head = on(b, 'd80', 40);
  ink(g, '80-dim Attention Head · 80 维注意力头', BX, 510, 24, head, P.white, 'left');
  g.rect([BX, BY, 80*DPX, 68], P.white, 1.5, head, true);
  SEGS.forEach(([s, cue, d0, n, color]) => {
    const a = on(b, cue, 30), x = BX+DPX*d0;
    g.data([x+2, BY+2, Math.max(0, DPX*n*a-4), 64], color, .88*a);
    if (n > 2) ink(g, String(n), x+DPX*n/2, BY+34, 30, a, P.white, 'center', 'number');
    else ink(g, '2', x+DPX*n/2, 510, 24, a, P.gloss, 'center', 'number');
    ink(g, s, x+DPX*n/2, 646, 22, a, color);
  });
  ink(g, '26 + 26 + 26 + 2 = 80', 960, 720, 44, on(b, 'unchanged'), P.gold, 'center', 'formula');
  ink(g, 'Arbitrary Aspect Ratios · No Interpolation · 任意长宽比免插值', 960, 800, 26, on(b, 'variable'), P.green);
  ink(g, 'MiniMax-M4 · Fig 4 & Eq 7 (p. 8)', 1840, 852, 20, intro, P.gloss, 'right', 'source');
}

// ── 3.4 ─────────────────────────────────────────────────────────────────────
// Input: frame pairs → 2×14×14 bias-free 3D conv. Output: 2×2 window → MLP_proj ×4 → MLP_merge → 1 token.
export function compress(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 40);
  ink(g, 'Input · Temporal 2× · 时域压缩', 355, 136, 24, on(b, 'input'), P.white);
  ink(g, 'Output · Spatial 4× · 空域融合', 1240, 136, 24, on(b, 'output'), P.white);
  // Video frames: 5 real + duplicated final odd frame → 3 pairs.
  const pr = on(b, 'pair', 40), odd = on(b, 'odd', 30);
  for (let i = 0; i < 6; i++) {
    const x = 170+i*64, a = i < 5 ? on(b, 'input', 30)*ramp(f, at(b, 'input')+6*i, 20) : odd;
    if (i < 5) g.data([x, 220, 52, 44], P.purple, .7*a);
    else g.rect([x, 220, 52, 44], P.purple, 2, a, true, true);
  }
  ink(g, 'Odd → Copy Last · 奇数补末帧', 542, 188, 22, odd, P.gloss, 'right');
  for (let p = 0; p < 3; p++) {
    const x0 = 170+p*128, a = pr*ramp(f, at(b, 'pair')+10*p, 20);
    g.path([[x0, 272], [x0, 280], [x0+116, 280], [x0+116, 272]], P.white, 1.5, a);
    arrow(g, [x0+58, 284], [x0+58, 326], ramp(f, at(b, 'flatten')+10*p, 24), P.white, a, 2);
    g.data([x0, 336, 116, 44], P.purple, .88*ramp(f, at(b, 'cframes')+8*p, 24));
  }
  // Static image: copied onto itself.
  const st = on(b, 'static', 30);
  g.data([170, 440, 116, 44], P.cyan, .7*st);
  g.rect([298, 440, 116, 44], P.cyan, 2, on(b, 'static', 40)*ramp(f, at(b, 'static')+20, 20), true, true);
  ink(g, 'Image → Self-Copy · 静图自复制', 170, 410, 22, st, P.gloss, 'left');
  g.path([[170, 492], [170, 500], [414, 500], [414, 492]], P.white, 1.5, st);
  arrow(g, [292, 504], [292, 534], ramp(f, at(b, 'flatten')+30, 24), P.white, st, 2);
  g.data([234, 544, 116, 44], P.cyan, .88*ramp(f, at(b, 'cframes')+30, 24));
  plaque(g, [150, 620, 420, 100], P.orange, '2×14×14 Bias-Free 3D Conv', '无偏置 3D 卷积 = 线性投影', on(b, 'vol'), [26, 22], .4);
  ink(g, 'RGB Volume → Compressed Frame', 360, 752, 22, on(b, 'conv'), P.gloss);
  // ViT trunk.
  const vit = on(b, 'ends', 40);
  g.glass([680, 200, 220, 560], P.green, .36*vit);
  ink(g, 'MiniMax ViT', 790, 240, 26, vit);
  ink(g, '32 Layers · 32 层', 790, 280, 22, vit, P.gloss, 'center', 'number');
  for (let i = 0; i < 32; i++) g.data([700, 316+i*13.4, 180, 7], P.green, .8*vit*ramp(f, at(b, 'ends')+3*i, 20));
  arrow(g, [580, 470], [668, 470], on(b, 'cframes'), P.white, 1, 2.5);
  arrow(g, [912, 470], [972, 470], on(b, 'output'), P.white, 1, 2.5);
  for (let j = 0; j < 3; j++) packet(g, [[580, 470], [668, 470]], cycle(f, 80, j/3), P.purple, on(b, 'cframes')*off(b, 'interleave', 40), 6);
  // 2×2 window: four patches h_4m … h_4m+3.
  const w4 = on(b, 'four', 30), proj = on(b, 'projects', 30), mg = on(b, 'merge', 30);
  const PZ:XY[] = [[1000, 300], [1064, 300], [1000, 364], [1064, 364]];
  PZ.forEach(([x, y], i) => {
    g.data([x, y, 56, 56], P.purple, .8*on(b, 'output', 30)*ramp(f, at(b, 'output')+6*i, 20));
    ink(g, 'h' + i, x+28, y+28, 20, on(b, 'output', 30), P.white, 'center', 'formula');
  });
  g.rect([994, 294, 132, 132], P.gold, 2.5, on(b, 'win'), true);
  ink(g, '2×2 Window', 1060, 262, 22, w4, P.gold);
  // Per-patch GELU MLP_proj → z_i, then concatenated into MLP_merge → one token e_m.
  for (let i = 0; i < 4; i++) {
    const y = 224+i*72, a = proj*ramp(f, at(b, 'projects')+10*i, 20);
    arrow(g, [1132, mix(328, 392, i > 1 ? 1 : 0)], [1176, y+24], a, P.white, a, 1.5);
    g.glass([1180, y-5, 110, 58], P.lightCyan, .4*a);
    ink(g, 'z' + i, 1235, y+24, 22, a, P.white, 'center', 'formula');
    arrow(g, [1294, y+24], [1338, 430], mg*ramp(f, at(b, 'merge')+6*i, 20), P.white, mg, 1.5);
  }
  ink(g, 'GELU MLP_proj', 1235, 532, 22, on(b, 'gelu'), P.lightCyan);
  g.glass([1340, 400, 174, 64], P.gold, .4*mg);
  ink(g, 'MLP_merge', 1427, 432, 22, mg, P.white, 'center', 'formula');
  arrow(g, [1427, 466], [1427, 520], ramp(f, at(b, 'merge')+30, 24), P.gold, 1, 2.5);
  g.data([1402, 528, 50, 50], P.gold, .9*ramp(f, at(b, 'merge')+45, 24));
  ink(g, 'e_m', 1474, 553, 24, ramp(f, at(b, 'merge')+45, 24), P.gold, 'left', 'formula');
  // Eq 8.
  const e8 = on(b, 'eq8', 40);
  ink(g, 'z_i = MLP_proj(h_i)', 1240, 640, 26, e8, P.white, 'center', 'formula');
  ink(g, 'e_m = MLP_merge([z_4m, …, z_4m+3])', 1240, 690, 26, on(b, 'fuses', 40), P.white, 'center', 'formula');
  ink(g, 'Eq 8 · 2 级 GELU MLP', 1240, 740, 22, e8, P.gloss);
  // Reduction counters.
  ink(g, 'Image 4×', 1690, 250, 56, on(b, 'x4'), P.gold, 'center', 'number');
  ink(g, '图像词元缩减', 1690, 304, 22, on(b, 'x4'), P.gloss);
  ink(g, 'Video 8×', 1690, 410, 56, on(b, 'x8'), P.gold, 'center', 'number');
  ink(g, '视频词元缩减 = 2 × 4', 1690, 464, 22, on(b, 'pairs'), P.gloss);
  // Interleaving with text tokens into the unified 1D-RoPE backbone.
  const il = on(b, 'interleave', 40);
  const kinds = [0, 0, 1, 1, 1, 0, 1, 1, 0];
  kinds.forEach((v, i) => g.data([1566+i*28, 600, 22, 22], v ? P.gold : P.gloss, .88*il*ramp(f, at(b, 'interleave')+6*i, 20)));
  g.glass([1550, 648, 270, 114], P.lightCyan, .36*on(b, 'rope1d'));
  ink(g, '1D-RoPE Backbone', 1685, 684, 24, on(b, 'rope1d'));
  ink(g, '统一 1D-RoPE 主干', 1685, 730, 22, on(b, 'rope1d'), P.gloss);
  ink(g, 'MiniMax-M4 · Fig 4 & Eq 8 (pp. 8–9)', 1840, 852, 20, intro, P.gloss, 'right', 'source');
}
