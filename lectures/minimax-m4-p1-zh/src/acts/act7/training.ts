// Act 7 · Scenes s08–s10 (§4 Pre-Training & §5 Mid-Training 24K -> 192K -> 1M SFT).
// Refined 3B1B Cinema v3: 3D executable environment + luminous adjacent-hue gradients on #000000 black.
// Strictly glow = 0 on all rect & text; restrained focal glow (5..6) only on hero dots/stars.
import {drawAxes3D, drawGrid3D, makeCam3D, type Cam3D, type Vec3} from '../../cinema3d';
import {
  P,
  at,
  bezPts,
  braceV,
  clamp,
  col,
  dimTo,
  gridH,
  ink,
  lin,
  lume,
  mix,
  mono,
  on,
  ramp,
  stream,
  surround,
  tex,
  trace,
  type Scene,
  type XY,
} from './kit';

const proj = (cam: Cam3D, p: Vec3): XY => {
  const q = cam.project(p);
  return [q.x, q.y];
};

// ── s08: Pre-Training Blueprint (68 Layers, 384 Top-4 + 1 Shared, WSD 24K) ─
export const pretraining: Scene = (g, b) => {
  const f = b.frame;
  const intro = b.intro(0.5);
  const pCorp = on(b, 'corpus', 32);
  const pBack = on(b, 'backbone', 36);
  const pHidden = on(b, 'hidden', 30);
  const pDense = on(b, 'dense', 32);
  const pMoe = on(b, 'moe', 32);
  const pExp = on(b, 'experts', 38);
  const pTop = on(b, 'top', 34);
  const pShared = on(b, 'shared', 30);
  const pMsa = on(b, 'msa', 32);
  const pNorm = on(b, 'norm', 30);
  const pDecay = on(b, 'decay', 30);
  const pWsd = on(b, 'wsd', 42);
  const pPeak = on(b, 'peak', 32);
  const pTrans = on(b, 'transfer', 36);
  const pVit = on(b, 'vit', 32);
  const pCtx = on(b, 'context', 32);

  // Top centered mathematical specification floating cleanly on pure black
  const specEq = `68\\;\\text{Layers} = ${col(P.cyan, '4\\;\\text{Dense}')} + ${col(P.gold, '64\\;\\text{MoE}')} \\quad\\cdot\\quad h = 7{,}168,\\; f = 5{,}120`;
  tex(g, specEq, 960, 82, 34, {a: clamp(0.45 * intro + 0.55 * pHidden), color: P.white});
  ink(g, '384 路由专家 (Top-4) + 1 共享专家，24K 上下文起步', 960, 128, 21, intro * 0.85, P.gloss, 'center', 'gloss');

  // ── Left Zone: Day-1 Unified Multimodal Corpus Streams (x: 145..520) ────
  const modalities: Array<{label: string; cue: string; color: string}> = [
    {label: 'Web Docs', cue: 'web', color: P.lightCyan},
    {label: 'Books', cue: 'books', color: P.cyan},
    {label: 'Papers', cue: 'papers', color: P.blue},
    {label: 'PDFs', cue: 'pdf', color: P.lightCyan},
    {label: 'Code', cue: 'code', color: P.green},
    {label: 'Video', cue: 'video', color: P.gold},
    {label: 'OCR', cue: 'ocr', color: P.orange},
    {label: 'GUI', cue: 'gui', color: P.purple},
    {label: 'Visual Coding', cue: 'visual', color: P.magenta},
  ];
  const corpDim = dimTo(1 - pWsd * 0.52, 0.38);
  ink(g, 'Day-1 多模态语料', 310, 186, 22, clamp(0.35 * intro + 0.65 * pCorp) * corpDim, P.white);

  for (let i = 0; i < modalities.length; i++) {
    const m = modalities[i];
    const ma = on(b, m.cue, 24);
    const y = 232 + i * 62;
    const vis = clamp(0.24 * intro + 0.76 * ma) * corpDim;
    g.dot(310, y, 4.5, m.color, vis);
    ink(g, m.label, 294, y + 1, 21, vis, m.color, 'right');
    const path = bezPts([318, y], [430, y], [455, 480], [566, 480], 24);
    g.path(trace(path, clamp(0.25 * intro + 0.75 * ma)), m.color, 1.6, vis * 0.75);
    if (ma > 0.1) stream(g, f, at(b, m.cue), path, 110 + i * 7, 1, m.color, vis * 0.88, 3.8);
  }

  // ── Center Zone: 68-Layer Backbone Tower + 384-Expert Micro-Grid ────────
  const towerX = 576;
  const towerW = 148;
  const towerBot = 746;
  const towerA = clamp(0.35 * intro + 0.65 * pBack);
  const towerDim = dimTo(1 - pWsd * 0.3, 0.55);

  // Bottom 4 Dense layers (2 luminous blue -> lightCyan slabs, each = 2 layers)
  for (let i = 0; i < 2; i++) {
    const ly = towerBot - (i + 1) * 26;
    lume(g, [towerX, ly, towerW, 20], P.blue, P.lightCyan, towerA * towerDim * clamp(0.4 + 0.6 * pDense), {
      dir: 'x',
      line: P.lightCyan,
      st: 1.1,
      fillAlpha: 0.9,
    });
  }
  // Upper 64 MoE layers (32 crisp luminous gold -> orange slices, each = 2 layers)
  const moeBaseY = towerBot - 60;
  for (let i = 0; i < 32; i++) {
    const ly = moeBaseY - (i + 1) * 14.8;
    const isHighlight = i === 18;
    const sliceA = towerA * towerDim * clamp(0.3 + 0.7 * pMoe) * (isHighlight ? 1 : 0.78);
    lume(
      g,
      [towerX, ly, towerW, 11.2],
      isHighlight ? P.yellow : P.gold,
      isHighlight ? P.gold : P.orange,
      sliceA,
      {
        dir: 'x',
        line: isHighlight ? P.white : P.gold,
        st: isHighlight ? 1.3 : 0.65,
        fillAlpha: isHighlight ? 0.96 : 0.8,
        main: i === 0 || i === 31,
      },
    );
  }
  // Vertical braces & labels for 4 Dense + 64 MoE
  braceV(g, towerX - 10, towerBot - 52, towerBot - 6, -1, P.cyan, towerA * pDense, 9);
  ink(g, '4 Dense', towerX - 24, towerBot - 29, 20, towerA * pDense, P.cyan, 'right');
  braceV(g, towerX - 10, moeBaseY - 32 * 14.8, moeBaseY - 4, -1, P.gold, towerA * pMoe, 10);
  ink(g, '64 MoE', towerX - 24, moeBaseY - 235, 21, towerA * pMoe, P.gold, 'right');
  ink(g, '全层 MSA2 稀疏注意力', towerX + towerW * 0.5, towerBot + 32, 20, towerA * pMsa * 0.95, P.lightCyan);

  // 384-Expert 24x16 Micro-Lattice right of highlighted MoE layer (x: 785..1125, y: 270..540)
  const gx0 = 795;
  const gy0 = 282;
  const cols = 24;
  const rows = 16;
  const dx = 13.5;
  const dy = 14.5;
  const expA = clamp(0.18 * intro + 0.82 * pExp) * towerDim;
  const activeExperts = new Set([42, 137, 251, 338]); // Top-4 routed experts

  // Clean connector from highlighted MoE layer (i=18) into the 384-expert lattice
  const hiY = moeBaseY - 19 * 14.8 + 5;
  g.line([towerX + towerW + 4, hiY, gx0 - 12, gy0 + 110], P.gold, 1.5, expA * 0.78);
  ink(g, '384 Routed Experts (Top-4)', gx0 + (cols * dx) * 0.5 - 6, gy0 - 26, 21, expA, P.gold);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const px = gx0 + c * dx;
      const py = gy0 + r * dy;
      const isTop4 = activeExperts.has(idx);
      const dotA = isTop4 ? expA * clamp(0.45 + 0.55 * pTop) : expA * mix(0.42, 0.22, pTop);
      g.dot(px, py, isTop4 ? 4.8 : 2.6, isTop4 ? P.gold : P.blue, dotA, isTop4, isTop4 ? 5 * pTop : 0);
      if (isTop4 && pTop > 0.05) {
        g.dot(px, py, 2.0, P.white, expA * pTop);
      }
    }
  }
  // + 1 Shared Expert luminous cyan -> green block directly underneath the 384-expert lattice
  const shY = gy0 + rows * dy + 34;
  if (pShared > 0.01) {
    lume(g, [gx0, shY, 175, 44], P.cyan, P.green, expA * pShared, {
      dir: 'x',
      line: P.white,
      st: 1.15,
      fillAlpha: 0.9,
    });
    ink(g, '+ 1 Shared Expert', gx0 + 88, shY + 22, 20, expA * pShared, P.bg, 'center', 'anchor', 700);
    tex(g, 'f = 5{,}120', gx0 + 198, shY + 22, 23, {a: expA * pShared, color: P.white, align: 'left'});
  }

  // ── Right Zone: WSD Learning Rate Trapezoid + 0.1x ViT (x: 1215..1765) ──
  const wx0 = 1235;
  const wx1 = 1755;
  const wyTop = 250;
  const wyBot = 625;
  const wsdA = clamp(0.28 * intro + 0.72 * pWsd);

  gridH(g, wx0, wx1, [305, 385, 465, 545], wsdA, 0.3);
  g.line([wx0, wyTop, wx0, wyBot], P.white, 1.5, wsdA * 0.88, false, true);
  g.line([wx0, wyBot, wx1, wyBot], P.white, 1.5, wsdA * 0.88, false, true);
  ink(g, 'WSD Learning Rate', (wx0 + wx1) * 0.5, wyTop - 26, 22, wsdA, P.white);
  ink(g, 'LR', wx0 - 16, wyTop + 12, 20, wsdA * 0.85, P.gloss, 'right');

  // Peak LR horizontal dashed reference (2 x 10^-5) + crisp knee coordinate projection drop-lines
  const yPeak = 305;
  const knee1X = wx0 + 68;
  const knee2X = wx1 - 120;
  g.line([wx0, yPeak, wx1, yPeak], P.gold, 1.3, wsdA * pPeak * 0.78, false, false, true);
  g.line([knee1X, yPeak, knee1X, wyBot], P.axis, 1.3, wsdA * pWsd * 0.55, false, false, true);
  g.line([knee2X, yPeak, knee2X, wyBot], P.axis, 1.3, wsdA * pWsd * 0.55, false, false, true);
  tex(g, '2 \\times 10^{-5}', wx1 - 12, yPeak - 22, 24, {a: wsdA * pPeak, color: P.gold, align: 'right'});

  // Main WSD trapezoid path + smooth luminous cyan -> bg gradient area fill
  const wsdPts: XY[] = [
    [wx0, wyBot],
    [knee1X, yPeak],
    [knee2X, yPeak],
    [wx1 - 12, wyBot - 24],
  ];
  const wsdTr = trace(wsdPts, clamp(0.2 * intro + 0.8 * pWsd));
  if (wsdTr.length >= 2) {
    const lastPt = wsdTr[wsdTr.length - 1];
    g.poly([...wsdTr, [lastPt[0], wyBot], [wx0, wyBot]], {
      fill: P.cyan,
      fill2: P.bg,
      a: wsdA * pWsd,
      fillAlpha: 0.18,
      main: false,
    });
    g.path(wsdTr, P.cyan, 3.2, wsdA, true);
  }
  if (pWsd > 0.2) {
    g.dot(knee1X, yPeak, 5.2, P.gold, wsdA * pWsd, false, 5 * pPeak);
    g.dot(knee2X, yPeak, 5.2, P.gold, wsdA * pWsd, false, 5 * pPeak);
    g.dot(knee1X, yPeak, 2.2, P.white, wsdA * pWsd);
    g.dot(knee2X, yPeak, 2.2, P.white, wsdA * pWsd);
  }
  ink(g, 'Warmup', wx0 + 34, wyBot + 24, 18, wsdA * 0.78, P.gloss, 'center', 'source');
  ink(g, 'Stable', (knee1X + knee2X) * 0.5, wyBot + 24, 20, wsdA * 0.85, P.cyan);
  ink(g, 'Decay', wx1 - 66, wyBot + 24, 18, wsdA * 0.78, P.gloss, 'center', 'source');

  // Parallel 0.1x LR curve for CoCa -> VLM transferred ViT
  const vitY = wyBot - 36;
  if (pTrans > 0.01) {
    const vitPts: XY[] = [
      [wx0, wyBot],
      [knee1X, vitY],
      [knee2X, vitY],
      [wx1 - 12, wyBot - 6],
    ];
    g.path(trace(vitPts, pTrans), P.purple, 2.4, wsdA * pTrans, false, true);
    mono(g, '0.1×', wx0 - 14, vitY, 20, wsdA * pVit, P.purple, 'right');
    ink(g, 'CoCa → VLM ViT (0.1× LR)', (knee1X + knee2X) * 0.5, vitY - 22, 20, wsdA * pVit, P.purple);
  }

  // Quiet optimization & 24K base notes floating cleanly below axes
  ink(g, 'Zero-Centered RMSNorm, QK-Norm WD 0.1', wx0, 694, 20, clamp(pNorm * 0.5 + pDecay * 0.5) * 0.92, P.white, 'left');
  ink(g, '24K Sparse Pre-Training', wx0, 738, 21, pCtx * 0.96, P.gold, 'left');

  // Gliding 1.5px gold SurroundingRectangle: Peak LR (2x10^-5) -> 24K Sparse Pre-Training
  if (pPeak > 0.01) {
    const sx = mix(wx1 - 134, wx0 - 10, pCtx);
    const sy = mix(yPeak - 42, 718, pCtx);
    const sw = mix(132, 266, pCtx);
    const sh = mix(38, 40, pCtx);
    surround(g, [sx, sy, sw, sh], P.gold, wsdA * pPeak * 0.92, 1.5);
  }
};

// ── s09: Mid-Training Trajectory Refinement, 3D Env Space, 6 Verticals & 5 Efforts ──
export const trajectories: Scene = (g, b) => {
  const f = b.frame;
  const intro = b.intro(0.5);
  const pFilt = on(b, 'filter', 28);
  const pDedup = on(b, 'dedup', 28);
  const pClean = on(b, 'clean', 28);
  const pTurn = on(b, 'turn', 32);
  const pRew = on(b, 'rewrite', 36);
  const pMask = on(b, 'mask', 36);
  const pEnv = on(b, 'env', 32);
  const pTask = on(b, 'task', 26);
  const pFile = on(b, 'file', 26);
  const pOs = on(b, 'os', 26);
  const pVert = on(b, 'verticals', 30);
  const pExp = on(b, 'expert', 30);
  const pHarn = on(b, 'harness', 32);
  const pEff = on(b, 'efforts', 34);
  const pLow = on(b, 'low', 26);
  const pMax = on(b, 'max', 32);

  // Top centered concept floating cleanly on pure black
  ink(g, 'Mid-Training Agentic Trajectory Engine', 960, 78, 33, intro, P.white);
  ink(g, '智能体轨迹精炼  6 大垂类  5 档显式推理力度', 960, 120, 22, intro * 0.85, P.gloss, 'center', 'gloss');

  // ── Upper Apparatus: 4 Purification Gates + 10-Turn Trajectory Strip (y: 168..355) ──
  const stripDim = dimTo(1 - pEnv * 0.38, 0.56);
  const gates: Array<[string, number, number]> = [
    ['1. Filter', 290, pFilt],
    ['2. Dedup', 670, pDedup],
    ['3. Decontam', 1075, pClean],
    ['4. Turn Refine', 1495, pTurn],
  ];
  for (let i = 0; i < gates.length; i++) {
    const [lbl, gx, ga] = gates[i];
    const vis = clamp(0.28 * intro + 0.72 * ga) * stripDim;
    ink(g, lbl, gx, 178, 21, vis, i === 3 ? P.gold : P.lightCyan);
    if (i < 3) g.line([gx + 105, 178, gates[i + 1][1] - 110, 178], P.axis, 1.4, vis * 0.7, true);
  }

  // 10 crisp luminous conversation turns T1..T10
  const tx0 = 205;
  const tw = 138;
  const tGap = 14;
  const ty = 224;
  const th = 68;
  for (let i = 0; i < 10; i++) {
    const x = tx0 + i * (tw + tGap);
    const isRewrite = i === 3; // T4: weak segment rewritten -> luminous cyan -> green
    const isMasked = i === 6; // T7: flawed turn -> loss masked (dimmed + diagonal slash)
    if (isRewrite) {
      // Smooth dual-layer cross-fade coral->orange -> cyan->green (zero ternary!)
      lume(g, [x, ty, tw, th], P.coral, P.orange, intro * stripDim * (1 - pRew), {
        dir: 'x',
        line: P.coral,
        st: 1.15,
        fillAlpha: 0.84,
      });
      lume(g, [x, ty, tw, th], P.cyan, P.green, intro * stripDim * pRew, {
        dir: 'x',
        line: P.white,
        st: 1.2,
        fillAlpha: 0.9,
      });
      ink(g, 'T4', x + tw * 0.5, ty + 26, 20, intro * stripDim, P.white);
      ink(g, 'Rewrite', x + tw * 0.5, ty + 52, 18, intro * stripDim * pRew, P.bg, 'center', 'source', 700);
    } else if (isMasked) {
      const mAlpha = intro * stripDim * mix(0.84, 0.24, pMask);
      lume(g, [x, ty, tw, th], P.coral, P.orange, mAlpha, {
        dir: 'x',
        line: P.coral,
        st: 1.1,
        fillAlpha: 0.72,
      });
      ink(g, 'T7', x + tw * 0.5, ty + 26, 20, intro * stripDim * mix(1, 0.45, pMask), P.white);
      if (pMask > 0.02) {
        g.line([x + 12, ty + th - 10, x + tw - 12, ty + 10], P.coral, 2.4, pMask * stripDim);
        ink(g, 'Loss = 0', x + tw * 0.5, ty + th + 24, 18, pMask * stripDim, P.coral, 'center', 'source');
      }
    } else {
      lume(g, [x, ty, tw, th], P.blue, P.lightCyan, intro * stripDim * 0.86, {
        dir: 'x',
        line: P.lightCyan,
        st: 1.1,
        fillAlpha: 0.8,
      });
      if (i === 0 || i === 9) {
        mono(g, `T${i + 1}`, x + tw * 0.5, ty + th * 0.5 + 1, 20, intro * stripDim, P.white);
      }
    }
  }

  // ── Middle Left: Restored 3D Perspective Executable Environment Space (x: 110..610, y: 385..685) ──
  const envA = clamp(0.18 * intro + 0.82 * pEnv);
  const verticals: Array<{name: string; zh: string; cue: string; c1: string; c2: string; line: string; p: Vec3}> = [
    {name: 'Coding', zh: '编程', cue: 'coding', c1: P.blue, c2: P.lightCyan, line: P.lightCyan, p: [0.76, -0.4, 0.45]},
    {name: 'Cowork', zh: '协作', cue: 'cowork', c1: P.blue, c2: P.cyan, line: P.cyan, p: [-0.36, 0.56, 0.48]},
    {name: 'CUA', zh: '电脑操作', cue: 'cua', c1: P.blue, c2: P.green, line: P.green, p: [0.6, 0.65, 0.88]},
    {name: 'Design', zh: '设计', cue: 'design', c1: P.gold, c2: P.orange, line: P.gold, p: [-0.6, -0.36, 0.74]},
    {name: 'RSI', zh: '递归自改进', cue: 'rsi', c1: P.purple, c2: P.magenta, line: P.purple, p: [0.18, 0.1, 1.0]},
    {name: 'Cyber', zh: '网络安全', cue: 'cyber', c1: P.coral, c2: P.orange, line: P.coral, p: [0.54, -0.68, 0.84]},
  ];

  const yaw = mix(-0.7, -0.38, lin(f, at(b, 'env'), Math.max(1, b.row.frames - at(b, 'env'))));
  const envCam = makeCam3D({
    yaw,
    pitch: 0.39,
    dist: 6.3,
    cx: 356,
    cy: 562,
    scale: 590,
    target: [0, 0, 0.5],
  });
  // Crisp subtle perspective floor grid + 3 orthogonal 3D axes
  drawGrid3D(g, envCam, {
    xRange: [-1.0, 1.0],
    yRange: [-1.0, 1.0],
    stepX: 0.5,
    stepY: 0.5,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.19 * envA,
    borderAlpha: 0.56 * envA,
    st: 1.1,
  });
  drawAxes3D(g, envCam, {
    xRange: [-1.0, 1.18],
    yRange: [-1.0, 1.18],
    zRange: [0, 1.18],
    origin: [-1.0, -1.0, 0],
    ticks: 0,
    color: P.white,
    a: 0.84 * envA,
    st: 2.0,
    main: true,
  });

  // 6 Vertical 3D star pins rising from the perspective floor grid with focal star tips (glow = 5)
  for (const v of verticals) {
    const va = on(b, v.cue, 24);
    if (va <= 0.01) continue;
    const top = proj(envCam, v.p);
    const foot = proj(envCam, [v.p[0], v.p[1], 0]);
    g.line([top[0], top[1], foot[0], foot[1]], v.line, 1.3, 0.62 * va * envA, false, false, true);
    g.dot(foot[0], foot[1], 3.2, v.line, 0.65 * va * envA);
    g.dot(top[0], top[1], 6.8, v.line, va * envA, true, 5 * va);
    g.dot(top[0], top[1], 2.6, P.white, va * envA);
  }

  // Axis labels anchored cleanly OUTSIDE the 3D grid & axis perimeter (0 line-through-text!)
  const osTip = proj(envCam, [-1.0, -1.0, 1.22]);
  ink(g, 'OS', osTip[0], osTip[1] - 24, 21, envA * pOs, P.gold, 'center');
  ink(g, 'File System', 132, 672, 20, envA * pFile, P.green, 'left');
  ink(g, 'Task', 524, 672, 21, envA * pTask, P.lightCyan, 'center');

  // ── Middle Right: 6 Verticals in clean open 3x2 luminous tile grid (NO outer card!) ──
  const vx0 = 640;
  const vy0 = 416;
  const vw = 344;
  const vh = 88;
  const vGapX = 28;
  const vGapY = 24;
  const vertBaseA = clamp(0.14 * intro + 0.86 * pVert);

  for (let i = 0; i < verticals.length; i++) {
    const v = verticals[i];
    const va = on(b, v.cue, 24);
    const colIdx = i % 3;
    const rowIdx = Math.floor(i / 3);
    const x = vx0 + colIdx * (vw + vGapX);
    const y = vy0 + rowIdx * (vh + vGapY);
    const aTile = vertBaseA * mix(0.28, 1, va);
    lume(g, [x, y, vw, vh], v.c1, v.c2, aTile, {
      dir: 'x',
      line: v.line,
      st: 1.2,
      fillAlpha: 0.86,
    });
    const textInk = v.name === 'RSI' || v.name === 'Cyber' ? P.white : P.bg;
    ink(g, v.name, x + vw * 0.5, y + 32, 25, aTile, textInk, 'center', 'anchor', 700);
    ink(g, v.zh, x + vw * 0.5, y + 64, 20, aTile, textInk, 'center', 'gloss', 700);
  }
  ink(g, '数百回合专家长程规划轨迹', vx0 + (3 * vw + 2 * vGapX) * 0.5, 648, 21, pExp * 0.94, P.white);

  // ── Bottom Strip: External Harnesses + 5 Explicit Reasoning Efforts (y: 705..825) ──
  const hY = 768;
  const harnesses: Array<[string, string]> = [
    ['Claude Code', 'claude'],
    ['Codex', 'codex'],
    ['OpenCode', 'open'],
    ['Pi', 'pi'],
    ['WorkBuddy', 'buddy'],
    ['MiniMax Code', 'native'],
  ];
  if (pHarn > 0.01) {
    ink(g, 'Agent Harnesses', 190, 722, 20, pHarn * 0.82, P.gloss, 'left', 'gloss');
    const hXs = [190, 385, 510, 680, 755, 938];
    for (let i = 0; i < harnesses.length; i++) {
      const [label, cue] = harnesses[i];
      const ha = on(b, cue, 22);
      const isNative = i === 5;
      ink(
        g,
        label,
        hXs[i],
        hY,
        22,
        pHarn * mix(0.32, 1, ha),
        isNative ? P.gold : P.lightCyan,
        'left',
        'anchor',
        isNative ? 700 : 400,
      );
    }
  }

  // Right: 5 Explicit Reasoning Efforts Luminous Staircase (low -> max)
  if (pEff > 0.01) {
    const ex0 = 1230;
    const eBaseY = 796;
    const levels: Array<[string, number, string, string, string]> = [
      ['low', 26, P.blue, P.cyan, P.lightCyan],
      ['medium', 42, P.blue, P.lightCyan, P.lightCyan],
      ['high', 58, P.cyan, P.green, P.green],
      ['xhigh', 74, P.gold, P.orange, P.gold],
      ['max', 92, P.coral, P.orange, P.gold],
    ];
    ink(g, '5 Reasoning Efforts', ex0 + 255, 696, 20, pEff * 0.9, P.white);
    for (let i = 0; i < levels.length; i++) {
      const [lbl, bh, c1, c2, ln] = levels[i];
      const stepOn = ramp(b.frame, at(b, 'low') + i * 11, 22);
      const curH = bh * clamp(0.3 * pEff + 0.7 * stepOn);
      const bx = ex0 + i * 106;
      lume(g, [bx, eBaseY - curH, 86, curH], c2, c1, pEff * mix(0.4, 1, stepOn), {
        dir: 'y',
        line: ln,
        st: 1.15,
        fillAlpha: 0.88,
        main: i === 4,
      });
      ink(g, lbl, bx + 43, eBaseY + 24, 20, pEff * clamp(0.45 + 0.55 * (i === 4 ? pMax : pLow)), i === 4 ? P.gold : P.white);
    }
  }
};

// ── s10: Mid-Training Three-Phase 24K -> 192K -> 1M SFT Staircase + LR ────
export const contextExtension: Scene = (g, b) => {
  const intro = b.intro(0.5);
  const pReset = on(b, 'reset', 32);
  const pYarn = on(b, 'yarn', 38);
  const pBase = on(b, 'base', 32);
  const p1 = on(b, 'first', 36);
  const p192 = on(b, 'k192', 36);
  const pLin = on(b, 'linear', 34);
  const pNat = on(b, 'natural', 30);
  const p2 = on(b, 'second', 36);
  const p1m = on(b, 'm1', 36);
  const pRate = on(b, 'rate', 34);
  const pBuck = on(b, 'buckets', 30);
  const pQat = on(b, 'qat', 32);
  const pDraft = on(b, 'draft', 30);
  const p3 = on(b, 'third', 36);
  const pSft = on(b, 'sft', 34);
  const pCos = on(b, 'cosine', 36);
  const pCold = on(b, 'cold', 36);

  // Top centered identity floating cleanly on pure black (NO Stage N banned copy!)
  const topEq = `\\text{YaRN}(L)\\;\\text{relative to}\\;${col(P.gold, '24\\text{K Base}')}\\;(\\text{no compounding}) \\quad\\cdot\\quad \\text{Optimizer Reset}`;
  tex(g, topEq, 960, 84, 33, {a: clamp(0.4 * intro + 0.6 * pYarn), color: P.white});
  ink(g, '始终相对 24K 预训练基线缩放，每阶段重置优化器状态', 960, 128, 21, clamp(0.35 * intro + 0.65 * pBase) * 0.88, P.gloss, 'center', 'gloss');

  // ── Upper Apparatus: Context Length Staircase (x: 180..1745, y: 195..530) ──
  const xAxis = 185;
  const yFloor = 515;
  g.line([xAxis, 195, xAxis, yFloor], P.white, 1.5, intro * 0.85, false, true);
  g.line([xAxis, yFloor, 1745, yFloor], P.white, 1.5, intro * 0.85, false, true);
  ink(g, 'Context', xAxis - 16, 208, 20, intro * 0.8, P.gloss, 'right');

  // Step 0: 24K Base Pedestal (x: 205..420, luminous blue -> cyan gradient)
  const baseH = 68;
  const baseA = clamp(0.4 * intro + 0.6 * pBase);
  lume(g, [205, yFloor - baseH, 215, baseH], P.cyan, P.blue, baseA, {
    dir: 'y',
    line: P.lightCyan,
    st: 1.2,
    fillAlpha: 0.86,
  });
  ink(g, '24K Base', 312, yFloor - baseH * 0.5 + 2, 24, baseA, P.white, 'center', 'number', 700);
  ink(g, '预训练基线', 312, yFloor + 26, 20, baseA * 0.85, P.gloss, 'center', 'gloss');

  // Phase I: 24K -> 192K (x: 475..855, luminous lightCyan -> blue gradient)
  const s1H = 166 * clamp(0.18 * intro + 0.82 * p192);
  const s1A = clamp(0.24 * intro + 0.76 * p1);
  lume(g, [475, yFloor - s1H, 380, s1H], P.lightCyan, P.blue, s1A, {
    dir: 'y',
    line: P.lightCyan,
    st: 1.2,
    fillAlpha: 0.88,
  });
  ink(g, '192K', 665, yFloor - s1H + 42, 34, s1A * p192, P.bg, 'center', 'number', 700);
  ink(g, '24K → 192K', 665, yFloor - s1H + 84, 21, s1A * p1, P.bg, 'center', 'anchor', 700);
  ink(g, 'Long Docs + Traces', 665, yFloor - s1H + 118, 20, s1A * pNat, P.bg, 'center', 'gloss', 700);

  // Phase II: 192K -> 1M + FP4/FP8 QAT + 5-Layer DSpark (x: 910..1295, luminous green -> blue gradient)
  const s2H = 262 * clamp(0.14 * intro + 0.86 * p1m);
  const s2A = clamp(0.2 * intro + 0.8 * p2);
  lume(g, [910, yFloor - s2H, 385, s2H], P.green, P.blue, s2A, {
    dir: 'y',
    line: P.green,
    st: 1.2,
    fillAlpha: 0.88,
  });
  ink(g, '1M Context', 1102, yFloor - s2H + 46, 34, s2A * p1m, P.bg, 'center', 'number', 700);
  ink(g, '1M 长度桶', 1102, yFloor - s2H + 92, 21, s2A * pBuck, P.bg, 'center', 'anchor', 700);
  ink(g, 'FP4 / FP8 QAT', 1102, yFloor - s2H + 134, 22, s2A * pQat, P.bg, 'center', 'anchor', 700);
  ink(g, '5-Layer DSpark', 1102, yFloor - s2H + 170, 22, s2A * pDraft, P.bg, 'center', 'anchor', 700);

  // Phase III: 1M ChatML SFT Cold-Start Policy (x: 1350..1735, luminous gold -> orange gradient)
  const s3H = 262 * clamp(0.14 * intro + 0.86 * p3);
  const s3A = clamp(0.2 * intro + 0.8 * p3);
  lume(g, [1350, yFloor - s3H, 385, s3H], P.gold, P.orange, s3A, {
    dir: 'y',
    line: P.gold,
    st: 1.25,
    fillAlpha: 0.9,
  });
  ink(g, '1M ChatML SFT', 1542, yFloor - s3H + 46, 30, s3A * pSft, P.bg, 'center', 'anchor', 700);
  ink(g, '轨迹主导微调', 1542, yFloor - s3H + 92, 21, s3A * pSft, P.bg, 'center', 'gloss', 700);
  ink(g, 'Cold-Start Policy', 1542, yFloor - s3H + 140, 23, s3A * pCold, P.bg, 'center', 'anchor', 700);
  ink(g, '后训练冷启动策略就位', 1542, yFloor - s3H + 174, 20, s3A * pCold, P.bg, 'center', 'gloss', 700);

  // Non-Compounding YaRN Arcs BOTH anchored at 24K Base (312, 441)!
  const arc1 = bezPts([312, yFloor - baseH - 6], [360, 290], [520, 285], [625, yFloor - 166 - 10], 30);
  const arc2 = bezPts([312, yFloor - baseH - 6], [340, 175], [870, 165], [1075, yFloor - 262 - 10], 36);
  if (pYarn > 0.01) {
    const a1Prog = clamp(pYarn * 0.55 + p192 * 0.45);
    g.path(trace(arc1, a1Prog), P.gold, 2.2, a1Prog * 0.92);
    // Cleanly right of x=448 boundary (20px clearance) and above arc1
    ink(g, 'YaRN ×8 (from 24K)', 468, 270, 20, a1Prog * 0.95, P.gold, 'left');
  }
  if (p1m > 0.01) {
    g.path(trace(arc2, p1m), P.gold, 2.5, p1m * 0.95);
    ink(g, 'YaRN ×42 (from 24K)', 760, 192, 20, p1m, P.gold);
  }

  // Vertical dashed Optimizer Reset boundaries (labels cleanly offset right by 18px)
  if (pReset > 0.01) {
    for (const rx of [448, 882, 1322]) {
      g.line([rx, 245, rx, 752], P.gold, 1.4, pReset * 0.65, false, false, true);
      ink(g, 'Opt Reset', rx + 18, 544, 18, pReset * 0.88, P.gold, 'left', 'source');
    }
  }

  // ── Lower Apparatus: Synchronized Learning Rate Schedule (y: 590..775) ──
  const lrTop = 602;
  const lrBot = 746;
  gridH(g, xAxis, 1745, [632, 688], intro * 0.85, 0.25);
  g.line([xAxis, lrTop, xAxis, lrBot], P.white, 1.5, intro * 0.85, false, true);
  g.line([xAxis, lrBot, 1745, lrBot], P.white, 1.5, intro * 0.85, false, true);
  ink(g, 'LR', xAxis - 16, lrTop + 14, 20, intro * 0.85, P.gloss, 'right');

  // Phase I LR: Linear warmup + linear decay (475..855) + gradient area fill
  const lr1Pts: XY[] = [
    [475, lrBot],
    [535, lrTop + 16],
    [855, lrTop + 82],
  ];
  const lr1A = clamp(0.25 * intro + 0.75 * pLin);
  const lr1Tr = trace(lr1Pts, clamp(0.15 * intro + 0.85 * pLin));
  g.line([535, lrTop + 16, 535, lrBot], P.cyan, 1.2, lr1A * pLin * 0.55, false, false, true);
  if (lr1Tr.length >= 2) {
    const end1 = lr1Tr[lr1Tr.length - 1];
    g.poly([...lr1Tr, [end1[0], lrBot], [475, lrBot]], {
      fill: P.cyan,
      fill2: P.bg,
      a: lr1A * pLin,
      fillAlpha: 0.18,
      main: false,
    });
    g.path(lr1Tr, P.cyan, 3.0, lr1A, true);
  }
  g.dot(535, lrTop + 16, 4.8, P.cyan, lr1A * pLin, false, 5 * pLin);
  ink(g, 'Linear Warmup → Decay', 665, lrBot + 26, 20, pLin * 0.92, P.cyan);

  // Phase II LR: Constant hold at Phase I final LR (910..1295) + gradient area fill
  const lr2Pts: XY[] = [
    [910, lrTop + 82],
    [1295, lrTop + 82],
  ];
  const lr2Tr = trace(lr2Pts, pRate);
  g.line([855, lrTop + 82, 910, lrTop + 82], P.green, 1.3, pRate * 0.65, false, false, true);
  if (lr2Tr.length >= 2) {
    const end2 = lr2Tr[lr2Tr.length - 1];
    g.poly([...lr2Tr, [end2[0], lrBot], [910, lrBot]], {
      fill: P.green,
      fill2: P.bg,
      a: pRate,
      fillAlpha: 0.18,
      main: false,
    });
    g.path(lr2Tr, P.green, 3.0, pRate, true);
  }
  g.dot(910, lrTop + 82, 4.5, P.green, pRate, false, 5 * pRate);
  ink(g, 'Constant Final LR', 1102, lrBot + 26, 20, pRate * 0.94, P.green);

  // Phase III LR: Short warmup + smooth cosine decay (1350..1735) + gradient area fill
  const lr3Pts: XY[] = [
    [1350, lrBot],
    [1395, lrTop + 42],
  ];
  for (let i = 1; i <= 24; i++) {
    const u = i / 24;
    const x = mix(1395, 1735, u);
    const y = mix(lrTop + 42, lrBot - 6, 0.5 * (1 - Math.cos(Math.PI * u)));
    lr3Pts.push([x, y]);
  }
  const lr3Tr = trace(lr3Pts, pCos);
  g.line([1395, lrTop + 42, 1395, lrBot], P.gold, 1.2, pCos * 0.55, false, false, true);
  if (lr3Tr.length >= 2) {
    const end3 = lr3Tr[lr3Tr.length - 1];
    g.poly([...lr3Tr, [end3[0], lrBot], [1350, lrBot]], {
      fill: P.gold,
      fill2: P.bg,
      a: pCos,
      fillAlpha: 0.18,
      main: false,
    });
    g.path(lr3Tr, P.gold, 3.0, pCos, true);
  }
  g.dot(1395, lrTop + 42, 4.8, P.gold, pCos, false, 5 * pCos);
  ink(g, 'Short Warmup + Cosine', 1542, lrBot + 26, 20, pCos * 0.95, P.gold);

  // Gliding 1.5px gold SurroundingRectangle tracking active phase: 24K -> 192K -> 1M -> 1M ChatML SFT
  const frameA = clamp(pBase * 0.72 + pCold * 0.28);
  if (frameA > 0.01) {
    const gx = mix(mix(mix(199, 469, p1), 904, p2), 1344, p3);
    const gy = mix(mix(mix(yFloor - baseH - 6, yFloor - 166 - 6, p1), yFloor - 262 - 6, p2), yFloor - 262 - 6, p3);
    const gw = mix(mix(mix(227, 392, p1), 397, p2), 397, p3);
    const gh = mix(mix(mix(baseH + 12, 166 + 12, p1), 262 + 12, p2), 262 + 12, p3);
    surround(g, [gx, gy, gw, gh], P.gold, frameA * 0.92, mix(1.5, 1.75, pCold));
  }
};
