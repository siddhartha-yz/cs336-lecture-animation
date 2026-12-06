// Act 7.8–7.10: §4 pre-training blueprint (68L + WSD), §5.1 trajectory engine & 6 verticals, §5.2 24K→192K→1M staircase.
import {drawAxes3D, drawGrid3D, makeCam3D, type Cam3D, type Vec3} from '../../cinema3d';
import {
  Clock, Stage, P, along, arc, at, bezPts, clamp, col, dimTo, ease, ink, intervals, lin, mix, on, ramp, seg, stream,
  tex, trace, type XY,
} from './kit';

const proj = (cam:Cam3D, p:Vec3):XY => { const q = cam.project(p); return [q.x, q.y]; };

// ── 7.8 · Pre-training blueprint (68-layer backbone + WSD schedule) ─────────
const SOURCES = [
  {name:'Web · 网页', cue:'web', color:P.cyan},
  {name:'Books · 书籍', cue:'books', color:P.cyan},
  {name:'Papers · 文献', cue:'papers', color:P.blue},
  {name:'PDFs · 文档', cue:'pdf', color:P.blue},
  {name:'Code · 代码', cue:'code', color:P.green},
  {name:'Video · 视频', cue:'video', color:P.purple},
  {name:'OCR · 文字', cue:'ocr', color:P.lightCyan},
  {name:'GUI · 交互', cue:'gui', color:P.orange},
  {name:'Visual Coding · 视觉编程', cue:'visual', color:P.gold},
] as const;

const WSD_PTS:XY[] = [
  [1292, 440], [1364, 266], [1632, 266], [1778, 424],
];
const VIT_PTS:XY[] = [
  [1292, 440], [1364, 418], [1632, 418], [1778, 438],
];

export function pretraining(g:Stage, b:Clock) {
  const f = b.frame, intro = clamp(f/18);
  g.camera(mix(1, 1.02, lin(f, 0, b.row.frames)), 0, 0, [960, 460]);

  // Top header.
  ink(g, 'Pre-Training Blueprint · 预训练规格与配方', 110, 74, 34, intro, P.white, 'left');
  ink(g, '§4 · 2.74T Multimodal MoE', 1810, 74, 22, on(b, 'section', 24), P.gold, 'right', 'source');
  g.line([110, 106, 1810, 106], P.axis, 1.2, .45*intro);

  // Focus envelopes: data lake → backbone → WSD & VLM transfer.
  const lakeDim = dimTo(1-on(b, 'backbone', 50)+on(b, 'context', 40)*.35, .44);
  const stackDim = dimTo(on(b, 'backbone', 30)*(1-on(b, 'wsd', 50)*.42)+on(b, 'context', 36)*.35, .36);
  const wsdDim = dimTo(on(b, 'norm', 36), .30);

  // ── Left Zone · Multimodal Data Lake ──────────────────────────────────────
  ink(g, 'Multimodal Data Lake · 多模态数据湖', 110, 146, 23, intro*mix(.5, 1, on(b, 'corpus', 24))*lakeDim, P.lightCyan, 'left');
  const filterA = on(b, 'day', 26)*lakeDim;
  g.line([486, 186, 486, 738], P.lightCyan, 2, .45*filterA, false, false, true, 8*filterA);
  ink(g, 'Perceptual Filter · 感知过滤打分', 340, 788, 22, filterA, P.gloss);

  SOURCES.forEach(({name, cue, color}, i) => {
    const sy = 196+i*64;
    const ty = 258+((i+0.5)/SOURCES.length)*220;
    const lit = on(b, cue, 22);
    const lane = bezPts([388, sy], [500, sy], [528, ty], [634, ty], 22);
    g.path(lane, color, mix(1.2, 2.2, lit), intro*mix(.14, .65, lit)*lakeDim);
    g.dot(118, sy, 6, color, intro*mix(.25, 1, lit)*lakeDim, true, 8*lit);
    ink(g, name, 136, sy, 22, intro*mix(.22, 1, lit)*lakeDim, lit > .2 ? P.white : P.gloss, 'left');
    stream(g, f, at(b, cue), lane, 96+(i%3)*12, 2, color, lakeDim*mix(.5, .95, lit), 'dot', 6);
  });

  // ── Center Zone · 68-Layer Backbone (4 Dense + 64 MoE) ───────────────────
  const bbA = on(b, 'backbone', 28);
  ink(g, '68-Layer Backbone · 68 层骨干', 905, 146, 25, intro*mix(.35, 1, bbA)*stackDim, P.white);
  tex(g, `h = ${col(P.lightCyan, '7{,}168')}`, 905, 194, 34,
    {a:on(b, 'hidden', 16)*stackDim, write:on(b, 'hidden', 42)});

  // Outer skeleton frame (visible early for continuity).
  g.rect([636, 232, 538, 252], P.axis, 1.4, intro*.55*stackDim, true);

  // 17 columns × 4 rows = 68 layers: col 0 = 4 Dense cyan, cols 1..16 = 64 MoE gold.
  const denseOn = on(b, 'dense', 28), moeStart = at(b, 'moe');
  for (let c = 0; c < 17; c++) {
    for (let r = 0; r < 4; r++) {
      const x = 648+(c === 0 ? 0 : 40+(c-1)*29.5);
      const w = c === 0 ? 28 : 22;
      const y = 244+r*58;
      g.rect([x, y, w, 46], P.axis, 1, intro*.28*stackDim);
      if (c === 0) {
        const rev = ramp(f, at(b, 'dense')+r*5, 22);
        if (rev > 0) g.gradRect([x, y, w, 46], P.cyan, P.blue, {dir:'y', a:rev*stackDim, line:P.white, st:1.2, glow:8*denseOn});
      } else {
        const rev = ramp(f, moeStart+(c-1)*3+r*3, 22);
        if (rev > 0) g.gradRect([x, y, w, 46], P.gold, P.orange, {dir:'y', a:rev*stackDim*.92, line:P.white, st:1, glow:6*rev});
      }
    }
  }
  ink(g, '4 Dense · 稠密', 648, 504, 22, denseOn*stackDim, P.cyan, 'left');
  ink(g, '64 MoE · 混合专家', 1166, 504, 22, on(b, 'moe', 26)*stackDim, P.gold, 'right');

  // Zoom-ribbon expanding one MoE layer into 384 routed (top-4) + 1 shared (starts cleanly below labels).
  const expA = on(b, 'experts', 28), topA = on(b, 'top', 28), shA = on(b, 'shared', 28);
  if (expA > 0) {
    g.zoomRibbon([860, 948, 520], [648, 1166, 562], P.gold,
      {fill2:P.bg, line:P.gold, st:1.2, a:.65*expA*stackDim, fillAlpha:.12, t:ramp(f, at(b, 'experts'), 44)});
    intervals(g, [648, 562, 392, 36], 24, expA*stackDim, {
      c1:P.blue, c2:P.purple, hi1:P.gold, hi2:P.orange, base:.28,
      lit:i => (i === 3 || i === 9 || i === 15 || i === 20) ? topA : 0, glow:10,
    });
    g.gradRect([1056, 562, 110, 36], P.green, P.cyan, {a:shA*stackDim*.92, line:P.white, st:1.4, glow:10*shA});
    ink(g, '1 Shared', 1111, 580, 20, shA*stackDim, P.bg, 'center', 'anchor', 700);
  }
  ink(g, '384 Routed · Top-4 路由', 648, 626, 22, expA*mix(.6, 1, topA)*stackDim, P.gold, 'left');
  ink(g, '1 共享专家', 1166, 626, 22, shA*stackDim, P.green, 'right');
  tex(g, `f = ${col(P.white, '5{,}120')}`, 905, 676, 32,
    {a:on(b, 'size', 16)*stackDim, write:on(b, 'size', 40)});

  // All-layer MSA2 strip beneath the MoE detail.
  const msaA = on(b, 'msa', 28);
  if (msaA > 0) {
    intervals(g, [648, 728, 518, 28], 17, msaA*stackDim, {
      c1:P.blue, c2:P.cyan, hi1:P.cyan, hi2:P.green, base:.24,
      lit:i => i >= 1 ? .85 : 0, glow:8,
    });
    ink(g, 'All-Layer MSA2 · 全层稀疏（前 2 层无前瞻）', 907, 788, 22, msaA*stackDim, P.lightCyan);
  }

  // ── Right Zone · WSD LR Schedule, Regularization & 24K Launch ─────────────
  const wsdA = on(b, 'wsd', 26);
  ink(g, 'WSD Schedule · 学习率调度', 1535, 146, 25, intro*wsdDim, P.green);

  // Axes (visible faintly from intro).
  g.line([1282, 444, 1790, 444], P.white, 2, intro*wsdDim, true, true);
  g.line([1282, 444, 1282, 232], P.white, 2, intro*wsdDim, true, true);
  ink(g, 'LR', 1272, 240, 22, intro*wsdDim, P.gloss, 'right');

  // Main WSD curve (shape-only, peak 2 × 10^{-5}).
  const wsdTrace = ramp(f, at(b, 'wsd'), 96);
  if (wsdTrace > 0) {
    const pts = trace(WSD_PTS, wsdTrace);
    if (pts.length >= 2) {
      g.poly([...pts, [pts[pts.length-1][0], 444], [pts[0][0], 444]],
        {fill:P.green, fill2:P.bg, a:wsdA, fillAlpha:.22});
      g.path(pts, P.green, 4.5, wsdA, true, false, 12);
    }
  }
  const peakA = on(b, 'peak', 24);
  g.line([1282, 266, 1632, 266], P.gold, 1.4, .55*peakA, false, false, true);
  g.dot(1496, 266, 7.5, P.gold, peakA, true, 12);
  g.dot(1496, 266, 3, P.white, peakA);
  tex(g, `\\text{Peak } ${col(P.gold, '2 \\times 10^{-5}')}`, 1510, 212, 32,
    {a:on(b, 'peak', 16), write:on(b, 'peak', 46), glow:8*peakA});
  ink(g, 'Warmup · Stable · Decay', 1536, 474, 21, wsdA, P.gloss);

  // ViT 0.1× LR lower trace on CoCa → VLM transfer (label centered cleanly over flat plateau, clear of green decay).
  const vitA = on(b, 'vit', 26);
  if (vitA > 0) {
    g.path(trace(VIT_PTS, ramp(f, at(b, 'vit'), 54)), P.purple, 3, vitA, true, false, 10);
    tex(g, `\\text{ViT } ${col(P.purple, '0.1\\times')}`, 1498, 390, 26,
      {a:on(b, 'vit', 16), align:'center', write:on(b, 'vit', 36)});
  }

  // Optimization & VLM rules (clean accent-bar anchors, zero heavy card grid).
  const normA = on(b, 'norm', 24), decA = on(b, 'decay', 24), trA = on(b, 'transfer', 24);
  g.data([1282, 522, 6, 34], P.cyan, normA);
  ink(g, 'Zero-Centered RMSNorm · 零中心归一化', 1304, 539, 22, normA, P.white, 'left');
  g.data([1282, 584, 6, 34], P.orange, decA);
  ink(g, 'Weight Decay 0.1 · 含 QK-Norm 权重衰减', 1304, 601, 22, decA, P.orange, 'left');
  g.data([1282, 646, 6, 34], P.purple, trA);
  ink(g, 'CoCa → VLM · 视觉编码器迁移', 1304, 663, 22, trA, P.lightCyan, 'left');

  // 24K sparse pre-training start pill.
  const ctxA = on(b, 'context', 28);
  g.gradRect([1282, 728, 508, 56], P.cyan, P.green, {a:ctxA*.92, line:P.white, st:1.6, glow:14*ctxA});
  ink(g, '24K Sparse Pre-Training · 24K 稀疏起步', 1536, 756, 24, ctxA, P.bg, 'center', 'anchor', 700);
}

// ── 7.9 · Mid-training trajectory pipeline, 3-axis env, 6 verticals & 5-notch dial ─
const GATES = [
  {label:'Filter · 敏感低质过滤', cue:'filter', x:160, w:260, color:P.blue},
  {label:'Exact/Fuzzy Dedup · 去重', cue:'dedup', x:516, w:290, color:P.cyan},
  {label:'Decontaminate · 去污染', cue:'clean', x:902, w:260, color:P.purple},
  {label:'Turn Rewrite & Mask · 精炼', cue:'turn', x:1258, w:490, color:P.green},
] as const;

const VERTICALS = [
  {name:'Coding · 编程', cue:'coding', color:P.cyan, p:[.78, -.42, .45] as Vec3},
  {name:'Cowork · 协作', cue:'cowork', color:P.blue, p:[-.35, .58, .48] as Vec3},
  {name:'CUA · 电脑操作', cue:'cua', color:P.green, p:[.62, .68, .92] as Vec3},
  {name:'Design · 设计', cue:'design', color:P.purple, p:[-.62, -.38, .76] as Vec3},
  {name:'RSI · 递归自改进', cue:'rsi', color:P.gold, p:[.18, .08, 1.05] as Vec3},
  {name:'Cyber · 网络安全', cue:'cyber', color:P.coral, p:[.56, -.72, .88] as Vec3},
] as const;

const HARNESSES = [
  {name:'Claude Code', cue:'claude', color:P.cyan},
  {name:'Codex', cue:'codex', color:P.blue},
  {name:'OpenCode', cue:'open', color:P.green},
  {name:'Pi', cue:'pi', color:P.purple},
  {name:'WorkBuddy', cue:'buddy', color:P.orange},
  {name:'MiniMax Code', cue:'native', color:P.gold},
] as const;

const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'] as const;

export function trajectories(g:Stage, b:Clock) {
  const f = b.frame, intro = clamp(f/18);

  // Header.
  ink(g, 'Mid-Training Trajectory Engine · 中训轨迹精炼与环境', 110, 68, 34, intro, P.white, 'left');
  ink(g, '§5.1 · Pre-training → Post-training Bridge', 1810, 68, 22, on(b, 'bridge', 24), P.gold, 'right', 'source');
  g.line([110, 98, 1810, 98], P.axis, 1.2, .45*intro);

  // Upper band gently dims once the 3-axis environment takes focus.
  const pipeDim = dimTo(1-on(b, 'env', 45), .48);

  // ── Upper Band · 4-Gate Trajectory Stream + Turn Strip ───────────────────
  const pipePath = seg([120, 174], [1790, 174], 32);
  g.line([120, 174, 1790, 174], P.axis, 2, intro*.55*pipeDim, true, true);
  stream(g, f, at(b, 'trace'), pipePath, 140, 5, P.cyan, pipeDim*.9, 'dot', 7);

  GATES.forEach(({label, cue, x, w, color}, i) => {
    const a = on(b, cue, 22);
    const vis = intro*mix(.26, 1, a)*pipeDim;
    g.gradRect([x, 152, w, 44], color, P.bg, {a:vis*.55, line:color, st:1.8, glow:10*a*pipeDim});
    ink(g, label, x+w/2, 128, 22, vis, a > .2 ? P.white : P.gloss);
    if (i < 3) {
      const nx = GATES[i+1].x;
      g.line([x+w+10, 174, nx-10, 174], color, 2.5, a*pipeDim, true);
    }
  });

  // Turn-level sequence: 20 turns; turn 7 rewrites green, turns 13 & 16 mask to GREY (not deleted).
  const trA = on(b, 'trace', 24)*pipeDim;
  const rwA = on(b, 'rewrite', 28), mskA = on(b, 'mask', 28);
  ink(g, 'Turn Sequence · 回合序列', 160, 228, 21, intro*mix(.25, 1, on(b, 'trace', 24))*pipeDim, P.gloss, 'left');
  for (let i = 0; i < 20; i++) {
    const x = 160+i*80, y = 254, w = 66, h = 36;
    const isRw = i === 7, isMsk = i === 13 || i === 16;
    g.rect([x, y, w, h], P.axis, 1.2, intro*.35*pipeDim, i === 0 || i === 19);
    if (trA <= 0) continue;
    if (isRw) {
      g.data([x+3, y+3, w-6, h-6], P.orange, trA*(1-rwA)*.88);
      g.gradRect([x+3, y+3, w-6, h-6], P.green, P.cyan, {a:trA*rwA*.95, line:P.white, st:1.4, glow:10*rwA});
    } else if (isMsk) {
      g.data([x+3, y+3, w-6, h-6], P.coral, trA*(1-mskA)*.88);
      // Flawed turns turn GREY (retained in context, excluded from loss — never deleted!).
      g.data([x+3, y+3, w-6, h-6], P.axis, trA*mskA*.68);
      g.rect([x+3, y+3, w-6, h-6], P.gloss, 1.6, trA*mskA*.9, false, true);
    } else {
      g.gradRect([x+3, y+3, w-6, h-6], P.blue, P.cyan, {a:trA*.76, line:P.white, st:1});
    }
  }
  // Turn refinement callouts below the strip (y = 324).
  if (rwA > 0) {
    g.line([753, 294, 753, 310], P.green, 2, rwA*pipeDim);
    ink(g, 'Rewrite · 改写低质回合', 753, 326, 22, rwA*pipeDim, P.green);
  }
  if (mskA > 0) {
    g.line([1233, 294, 1348, 310], P.gloss, 1.8, mskA*pipeDim, false, false, true);
    g.line([1473, 294, 1368, 310], P.gloss, 1.8, mskA*pipeDim, false, false, true);
    ink(g, 'Loss Mask (Kept Grey) · 掩码保留不丢弃', 1358, 326, 22, mskA*pipeDim, P.gloss);
  }

  // Divider between pipeline and lower 3-column stage.
  g.line([110, 360, 1810, 360], P.axis, 1, .38*on(b, 'env', 24));

  // ── Lower Left · 3-Axis Executable Environment (Task, File System, OS) ───
  const envA = on(b, 'env', 28);
  ink(g, 'Executable Environment · 三轴环境', 360, 392, 24, envA, P.lightCyan);
  if (envA > 0) {
    const yaw = mix(-.72, -.34, lin(f, at(b, 'env'), Math.max(1, b.row.frames-at(b, 'env'))));
    const cam = makeCam3D({yaw, pitch:.38, dist:6.0, cx:365, cy:625, scale:680, target:[0, 0, .52]});
    drawGrid3D(g, cam, {xRange:[-1.0, 1.0], yRange:[-1.0, 1.0], stepX:.5, stepY:.5, a:.28*envA, borderAlpha:.72*envA});
    drawAxes3D(g, cam, {xRange:[-1.0, 1.28], yRange:[-1.0, 1.28], zRange:[0, 1.28], origin:[-1.0, -1.0, 0], ticks:0, a:.88*envA, main:true});

    // Axis labels anchored near tips, safely clamped inside [84..640] × [436..845].
    const tPos = proj(cam, [1.34, -1.0, 0]);
    ink(g, 'Task · 任务', Math.min(540, Math.max(260, tPos[0]+14)), Math.min(842, tPos[1]+14), 21, on(b, 'task', 22), P.cyan, 'left');
    const fPos = proj(cam, [-1.0, 1.38, 0]);
    ink(g, 'File System · 文件系统', Math.max(84, Math.min(200, fPos[0]-40)), Math.min(800, Math.max(500, fPos[1]-14)), 21, on(b, 'file', 22), P.green, 'left');
    const oPos = proj(cam, [-1.0, -1.0, 1.38]);
    ink(g, 'OS · 操作系统', Math.max(160, oPos[0]), Math.max(436, oPos[1]-18), 21, on(b, 'os', 22), P.gold, 'center');

    // Six vertical stars inside the 3D environment space.
    VERTICALS.forEach(({cue, color, p}) => {
      const va = on(b, cue, 22);
      if (va <= 0) return;
      const top = proj(cam, p), foot = proj(cam, [p[0], p[1], 0]);
      g.line([top[0], top[1], foot[0], foot[1]], color, 1.5, .65*va, false, false, true);
      g.dot(foot[0], foot[1], 4, color, .7*va);
      g.dot(top[0], top[1], 10, color, va, true, 14*va);
      g.dot(top[0], top[1], 3.8, P.white, va);
    });
  }

  // ── Lower Center · 6 Verticals + Multi-Harness Chips ─────────────────────
  const vertA = on(b, 'verticals', 24);
  ink(g, '6 Agent Verticals · 6 大智能体垂类', 1005, 392, 24, vertA, P.white);
  VERTICALS.forEach(({name, cue, color}, i) => {
    const colIdx = i%2, rowIdx = (i-colIdx)/2;
    const x = 708+colIdx*308, y = 434+rowIdx*68, w = 286, h = 50;
    const va = on(b, cue, 22);
    g.rect([x, y, w, h], P.axis, 1.2, vertA*.45);
    if (va > 0) {
      g.gradRect([x, y, w, h], color, P.bg, {a:va*.42, line:color, st:1.6, glow:8*va});
      g.data([x, y, 7, h], color, va, 6*va);
      ink(g, name, x+24, y+25, 22, va, P.white, 'left');
    }
  });
  ink(g, 'Expert Multi-Hundred-Turn Traces · 数百回合长程规划', 1005, 652, 21, on(b, 'expert', 24), P.gloss);

  // Harness chips (3 × 2).
  const harA = on(b, 'harness', 24);
  ink(g, 'Dozens of Harnesses · 数十套外部与原生脚手架', 1005, 698, 22, harA, P.lightCyan);
  HARNESSES.forEach(({name, cue, color}, i) => {
    const ci = i%3, ri = (i-ci)/3;
    const x = 708+ci*202, y = 730+ri*60, w = 188, h = 44;
    const ha = on(b, cue, 20), isNative = i === 5;
    g.rect([x, y, w, h], P.axis, 1, harA*.35);
    if (ha > 0) {
      g.gradRect([x, y, w, h], color, P.bg, {a:ha*(isNative ? .62 : .36), line:color, st:isNative ? 2 : 1.4, glow:isNative ? 12*ha : 6*ha});
      ink(g, name, x+w/2, y+22, 20, ha, P.white);
    }
  });

  // ── Lower Right · 5-Notch Reasoning-Effort Dial ──────────────────────────
  const effA = on(b, 'efforts', 24);
  ink(g, 'Reasoning Effort · 5 档推理力度', 1605, 392, 24, effA, P.gold);
  if (effA > 0) {
    const cx = 1605, cy = 612, r = 116;
    const a0 = -205*Math.PI/180, a1 = 25*Math.PI/180;
    // Track arc.
    g.path(arc(cx, cy, r, a0, a1, 56), P.axis, 7, .7*effA, true);
    // Continuous needle sweep from low to max.
    const sweep = ease(lin(f, at(b, 'efforts')+16, Math.max(1, at(b, 'max')-at(b, 'efforts')-10)));
    const qNow = mix(a0, a1, sweep);
    if (sweep > .005) g.path(arc(cx, cy, r, a0, qNow, 56), P.gold, 8, effA, true, false, 14);

    // Five discrete notch ticks + labels outside the arc.
    EFFORTS.forEach((label, i) => {
      const frac = i/4, q = mix(a0, a1, frac);
      const reached = clamp((sweep-frac+.14)/.14);
      const tx = cx+r*Math.cos(q), ty = cy+r*Math.sin(q);
      const rOut = r+16;
      g.line([cx+(r-10)*Math.cos(q), cy+(r-10)*Math.sin(q), cx+rOut*Math.cos(q), cy+rOut*Math.sin(q)],
        reached > .5 ? P.gold : P.gloss, 2.4, effA);
      g.dot(tx, ty, 6.5, reached > .5 ? P.gold : P.axis, effA, true, 10*reached);

      const lx = cx+(r+30)*Math.cos(q), ly = cy+(r+30)*Math.sin(q);
      const align = i < 2 ? 'right' : i > 2 ? 'left' : 'center';
      const dy = i === 2 ? -14 : (i === 0 || i === 4) ? 10 : -4;
      ink(g, label, lx, ly+dy, 22, effA*mix(.45, 1, reached), reached > .5 ? P.gold : P.gloss, align);
    });

    // Needle + center hub.
    const nx = cx+(r-20)*Math.cos(qNow), ny = cy+(r-20)*Math.sin(qNow);
    g.line([cx, cy, nx, ny], P.white, 3.5, effA, false, false, false, 8);
    g.dot(cx, cy, 10, P.gold, effA, true, 10);
    g.dot(cx, cy, 4, P.white, effA);

    // 5-cell interval bar under the dial.
    intervals(g, [1445, 756, 320, 34], 5, effA, {
      c1:P.blue, c2:P.purple, hi1:P.gold, hi2:P.orange, base:.28,
      lit:i => clamp((sweep*4.2-i+.6)/.6), glow:10,
    });
    ink(g, 'low → medium → high → xhigh → max', 1605, 822, 20, on(b, 'low', 20), P.white);
  }
}

// ── 7.10 · Three-stage context extension (24K → 192K → 1M) ──────────────────
const STAGES = [
  {x:256, y:396, label:'I · 24K → 192K', cue:'first', lenCue:'k192', cells:12, c1:P.blue, c2:P.cyan, hi1:P.cyan, hi2:P.green, accent:P.cyan},
  {x:778, y:248, label:'II · 192K → 1M', cue:'second', lenCue:'m1', cells:16, c1:P.cyan, c2:P.green, hi1:P.green, hi2:P.cyan, accent:P.green},
  {x:1300, y:248, label:'III · 1M ChatML SFT', cue:'third', lenCue:'sft', cells:16, c1:P.orange, c2:P.gold, hi1:P.gold, hi2:P.orange, accent:P.gold},
] as const;

export function contextExtension(g:Stage, b:Clock) {
  const f = b.frame, intro = clamp(f/18);
  const Y_BASE = 582, Y_192K = 396, Y_1M = 248, BAR_W = 442, BAR_H = 42;
  const LR_TOP = 648, LR_MID = 724, LR_BOT = 768;

  // Header & top invariants.
  ink(g, 'Three-Stage Context Extension · 三阶段上下文扩展', 110, 68, 34, intro, P.white, 'left');
  ink(g, '§5.2 · Mid-Training Recipe', 1810, 68, 22, on(b, 'mid', 24), P.gold, 'right', 'source');
  g.line([110, 98, 1810, 98], P.axis, 1.2, .45*intro);

  const yarnA = on(b, 'yarn', 26), resetA = on(b, 'reset', 26), baseA = on(b, 'base', 26);
  ink(g, 'YaRN Relative to Base 24K · 相对 24K 基准（不叠乘）', 110, 134, 24, yarnA, P.lightCyan, 'left');
  ink(g, 'Optimizer Reset at Transitions · 阶段重置优化器', 1810, 134, 23, resetA, P.gold, 'right');

  // ── Log-Scale Vertical Axis & Base-24K YaRN Reference Rail ───────────────
  g.line([204, Y_BASE+22, 204, 198], P.white, 2, intro, true, true);
  ink(g, 'Context (log) · 上下文', 204, 182, 21, intro, P.gloss, 'left');

  // Horizontal dashed context guides (exact log2 spacing: 24K → 192K → 1M).
  ([[Y_1M+BAR_H/2, '1M', on(b, 'm1', 24), P.green],
    [Y_192K+BAR_H/2, '192K', on(b, 'k192', 24), P.cyan]] as const).forEach(([y, lbl, a, c]) => {
    g.line([196, y, 212, y], c, 2, intro*mix(.4, 1, a));
    g.line([212, y, 1756, y], P.axis, 1, intro*.28);
    ink(g, lbl, 184, y, 22, intro*mix(.4, 1, a), a > .2 ? c : P.gloss, 'right', 'number');
  });

  // Glowing Base-24K YaRN Reference Rail across the whole width.
  const railA = intro*mix(.45, 1, baseA);
  g.line([196, Y_BASE, 1760, Y_BASE], P.lightCyan, mix(2, 3.2, baseA), railA, false, true, false, 10*baseA);
  ink(g, '24K', 184, Y_BASE, 23, railA, P.lightCyan, 'right', 'number');
  ink(g, 'Base 24K Reference Rail · 24K 基准线', 1756, Y_BASE-24, 20, baseA, P.lightCyan, 'right');

  // Optimizer reset vertical dividers between transitions (x = 738 and x = 1260).
  const stageA = on(b, 'stages', 26);
  [738, 1260].forEach(rx => {
    g.line([rx, 202, rx, 826], P.gold, 1.8, .65*resetA, false, false, true);
    g.path(arc(rx, 186, 11, -Math.PI*.8, Math.PI*.65, 24), P.gold, 2.2, resetA);
    ink(g, 'Reset', rx+18, 186, 20, resetA, P.gold, 'left');
  });

  // Subtle staircase skeleton visible early so frame 0..20 is rich.
  g.path([[256, Y_BASE], [256, Y_192K+BAR_H], [700, Y_192K+BAR_H], [778, Y_1M+BAR_H], [1742, Y_1M+BAR_H]],
    P.axis, 1.5, intro*mix(.22, .45, stageA), true, true);

  // ── 3 Staircase Stages with Part-3 intervals Bars + Direct Base-24K YaRN ─
  STAGES.forEach((st, i) => {
    const sa = on(b, st.cue, 26), la = on(b, st.lenCue, 28);
    // Direct upward YaRN beam from Base-24K rail (never compounding from previous stage).
    const beamX = st.x+16;
    const beamT = ramp(f, at(b, st.cue), 40);
    if (beamT > 0) {
      const topY = mix(Y_BASE, st.y+BAR_H+4, beamT);
      g.line([beamX, Y_BASE, beamX, topY], P.lightCyan, 2.2, sa*mix(.6, 1, yarnA), true, false, false, 8*yarnA);
      g.dot(beamX, Y_BASE, 5.5, P.lightCyan, sa, true, 8);
    }

    // Zoom-ribbon climb on Stage 1 (24K→192K) and Stage 2 (192K→1M).
    if (i === 0 && sa > 0) {
      g.zoomRibbon([st.x+24, st.x+110, Y_BASE], [st.x+24, st.x+BAR_W, st.y+BAR_H], P.cyan,
        {fill2:P.bg, line:P.cyan, st:1, a:.45*sa, fillAlpha:.11, t:ramp(f, at(b, 'first'), 54)});
    }
    if (i === 1 && sa > 0) {
      g.zoomRibbon([STAGES[0].x+BAR_W-40, STAGES[0].x+BAR_W, Y_192K+BAR_H/2], [st.x, st.x+80, st.y+BAR_H], P.green,
        {fill2:P.bg, line:P.green, st:1, a:.45*sa, fillAlpha:.10, t:ramp(f, at(b, 'second'), 54)});
    }

    // Smooth volumetric gradient bar (no vertical cell lines slicing through centered stage labels).
    const litProg = ramp(f, at(b, st.lenCue), 52);
    const barBaseA = intro*mix(.16, 1, sa);
    g.gradRect([st.x, st.y, BAR_W, BAR_H], st.c1, st.c2, {a:barBaseA*.36, line:P.white, st:1.2});
    if (litProg > .005) {
      g.gradRect([st.x, st.y, BAR_W*litProg, BAR_H], st.hi1, st.hi2, {a:barBaseA*.94, line:P.white, st:1.5, glow:10*la});
    }
    ink(g, st.label, st.x+BAR_W/2, st.y+BAR_H/2, 22, sa, P.bg, 'center', 'anchor', 700);
  });

  // Stage-specific callouts nestled in the clean open space under each bar (indented right of beamX).
  // Stage 1: natural long docs + trajectories.
  const natA = on(b, 'natural', 26);
  g.data([296, 472, 5, 32], P.cyan, natA);
  ink(g, 'Natural Long Docs · 自然长文档', 314, 488, 22, natA, P.white, 'left');
  ink(g, '+ Agent Trajectories · 防通用遗忘', 314, 530, 21, natA, P.gloss, 'left');

  // Stage 2: 1M buckets + FP4/FP8 QAT + 5-layer DSpark.
  const bktA = on(b, 'buckets', 26), qatA = on(b, 'qat', 26), drfA = on(b, 'draft', 26);
  g.data([818, 326, 5, 32], P.lightCyan, bktA);
  ink(g, 'Re-tuned 1M Buckets · 重调 1M 桶', 836, 342, 22, bktA, P.lightCyan, 'left');
  g.data([818, 396, 5, 36], P.green, qatA);
  ink(g, 'FP4 / FP8 QAT · 量化感知训练', 836, 414, 23, qatA, P.white, 'left');
  g.data([818, 466, 5, 36], P.cyan, drfA);
  ink(g, '5-Layer DSpark · 5 层草稿模型', 836, 484, 23, drfA, P.cyan, 'left');

  // Stage 3: 1M YaRN fixed + ChatML SFT cold-start policy.
  const fixA = on(b, 'fixed', 26), cldA = on(b, 'cold', 28);
  g.data([1340, 326, 5, 32], P.lightCyan, fixA);
  ink(g, '1M YaRN (Fixed) · 沿用 1M YaRN', 1358, 342, 22, fixA, P.lightCyan, 'left');
  g.gradRect([1340, 412, 390, 52], P.gold, P.orange, {a:cldA*.92, line:P.white, st:1.6, glow:14*cldA});
  ink(g, 'ChatML SFT · Cold-Start Policy', 1535, 438, 22, cldA, P.bg, 'center', 'anchor', 700);
  ink(g, '轨迹主导微调 · 冷启动策略', 1535, 496, 21, cldA, P.gold);

  // ── Lower Synchronized LR Schedule Strip (y = 636..830) ──────────────────
  const lrVis = intro*mix(.25, 1, on(b, 'first', 28));
  g.line([204, LR_BOT, 1760, LR_BOT], P.axis, 1.8, lrVis, true, true);
  g.line([204, LR_BOT, 204, 636], P.axis, 1.8, lrVis, true, true);
  ink(g, 'LR', 184, 650, 22, lrVis, P.gloss, 'right');

  // Stage 1 LR: Warm-up + linear decay.
  const lr1T = ramp(f, at(b, 'linear'), 72), lr1A = on(b, 'linear', 22);
  if (lr1T > 0) {
    const pts1 = trace([[270, LR_BOT-4], [352, LR_TOP], [686, LR_MID]], lr1T);
    if (pts1.length >= 2) {
      g.poly([...pts1, [pts1[pts1.length-1][0], LR_BOT], [pts1[0][0], LR_BOT]],
        {fill:P.cyan, fill2:P.bg, a:lr1A, fillAlpha:.22});
      g.path(pts1, P.cyan, 4, lr1A, true, false, 10);
      const end1 = along(pts1, 1);
      g.dot(end1[0], end1[1], 5.5, P.cyan, lr1A, true, 8);
    }
  }
  ink(g, 'Warmup + Linear Decay · 升温线性衰减', 478, 812, 21, lr1A, P.cyan);

  // Stage 2 LR: Constant at Stage 1's final LR.
  const lr2T = ramp(f, at(b, 'rate'), 72), lr2A = on(b, 'rate', 22);
  if (lr2T > 0) {
    g.line([686, LR_MID, 792, LR_MID], P.gloss, 1.4, lr2A*.55, false, false, true);
    const pts2 = trace([[792, LR_MID], [1208, LR_MID]], lr2T);
    if (pts2.length >= 2) {
      g.poly([...pts2, [pts2[pts2.length-1][0], LR_BOT], [pts2[0][0], LR_BOT]],
        {fill:P.green, fill2:P.bg, a:lr2A, fillAlpha:.20});
      g.path(pts2, P.green, 4, lr2A, true, false, 10);
      const end2 = along(pts2, 1);
      g.dot(end2[0], end2[1], 5.5, P.green, lr2A, true, 8);
    }
  }
  ink(g, 'Constant Final LR · 恒定末期学习率', 1000, 812, 21, lr2A, P.green);

  // Stage 3 LR: Short warm-up + cosine decay.
  const lr3T = ramp(f, at(b, 'cosine'), 76), lr3A = on(b, 'cosine', 22);
  if (lr3T > 0) {
    const cosPts:XY[] = Array.from({length:41}, (_, k) => {
      const u = k/40;
      const x = mix(1314, 1730, u);
      const y = u < .16 ? mix(LR_BOT-4, LR_TOP+16, u/.16)
        : mix(LR_TOP+16, LR_BOT-4, (1-Math.cos(Math.PI*(u-.16)/.84))/2);
      return [x, y] as XY;
    });
    const pts3 = trace(cosPts, lr3T);
    if (pts3.length >= 2) {
      g.poly([...pts3, [pts3[pts3.length-1][0], LR_BOT], [pts3[0][0], LR_BOT]],
        {fill:P.gold, fill2:P.bg, a:lr3A, fillAlpha:.22});
      g.path(pts3, P.gold, 4, lr3A, true, false, 10);
      const end3 = along(pts3, 1);
      g.dot(end3[0], end3[1], 5.5, P.gold, lr3A, true, 8);
    }
  }
  ink(g, 'Short Warmup + Cosine · 短升温余弦衰减', 1522, 812, 21, lr3A, P.gold);
}
