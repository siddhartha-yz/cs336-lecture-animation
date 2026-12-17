// Act 4 · Scenes s36..s40 — Representation Learning, Domain-Specific to Omni, Linear Probing,
// Full Finetuning Question #3, and 3D Millions of Global Minima Landscape (cinema3d.ts).
// True 3B1B v4 Gold: 100% pure English canvas, zero CJK, zero camera jitter, zero g.glass(), zero clutter.
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {PALETTE as P} from '../../theme/palette';
import {
  drawCornerBrackets,
  drawNeuralNet,
  drawPadlock,
  drawRadiantHub,
  hash01,
} from './helpers';

type Draw = (g: Stage, b: Clock) => void;

// ===========================================================================
// s36 · Representation Learning: Fixed Architecture phi_theta -> Embedding in R^m
// frames = 2764, stableFrames = [1288, 2349]
// ===========================================================================
const s36_representation_learning_phi: Draw = (g, b) => {
  const f = b.frame;
  const intro = b.intro(0.55);

  // Swap from abstract \phi_\theta to pretrained numerical weights \phi_{\hat{\theta}}
  // Completes smoothly by 2320 (< stableFrames[1] = 2349)
  const fixLockT = onAt(b, 1980, 56); // fix@1992 architecture@2046
  const weightsT = onAt(b, 2180, 90); // L_pre@2196 -> weights@2334 theta hat@2358
  const [rawPhiA, hatPhiA] = phaseSwap(onAt(b, 2240, 72));

  // ---- LEFT: Raw input x (4x4 geometric patch grid, x=115..335, y=340..560) ----
  const inA = intro * onAt(b, 70, 36);
  const gx0 = 118;
  const gy0 = 345;
  const cell = 52;
  g.rect([gx0 - 10, gy0 - 10, cell * 4 + 20, cell * 4 + 20], P.cyan, 1.8, inA * 0.75, true);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const v = 0.22 + 0.68 * hash01(r * 13 + c * 7 + 5);
      const col = (r + c) % 3 === 0 ? P.lightCyan : P.blue;
      g.data([gx0 + c * cell + 3, gy0 + r * cell + 3, cell - 6, cell - 6], col, inA * v * 0.85);
    }
  }
  g.tex('x', gx0 + cell * 2, gy0 + cell * 4 + 48, 36, 'formula', {color: P.lightCyan, a: inA});
  g.text('Raw Input', gx0 + cell * 2, gy0 - 38, 23, 'anchor', {color: P.gloss, a: inA});

  // Flow arrow x -> backbone
  const flowInA = intro * onAt(b, 750, 42);
  g.line([355, 450, 488, 450], P.cyan, 3.0, Math.max(inA * 0.4, flowInA), true, false, false, 8 * flowInA);

  // ---- CENTER: Deep Neural Architecture \phi_\theta -> \phi_{\hat{\theta}} (x=505..1055, y=215..685) ----
  const archBox: [number, number, number, number] = [505, 215, 550, 470];
  const pulse = weightsT > 0.05 && weightsT < 0.99 ? weightsT : -1;
  drawNeuralNet(g, archBox, [5, 7, 7, 5], {
    a: intro,
    edgeColor: P.blue,
    nodeColor: P.cyan,
    activeColor: P.gold,
    activeT: weightsT,
    edgeAlpha: 0.36,
    nodeR: 8,
    glow: 10,
    main: true,
    frameColor: P.axis,
    frameAlpha: 0.55,
    pulsePhase: pulse,
  });

  // Fixed-architecture corner lock brackets appearing at "fix the neural architecture first"
  if (fixLockT > 0.01) {
    drawCornerBrackets(g, [archBox[0] - 8, archBox[1] - 8, archBox[2] + 16, archBox[3] + 16], P.white, {
      len: 28,
      st: 3.0,
      a: fixLockT * 0.95,
      glow: 8,
    });
    g.text('Fixed Architecture', 780, 725, 23, 'anchor', {color: P.white, a: fixLockT});
  }

  // Equation above backbone: \phi_\theta -> \phi_{\hat{\theta}} (phaseSwap, zero overlap)
  if (rawPhiA > 0.01) {
    g.tex('\\phi_{\\textcolor{' + P.cyan + '}{\\theta}}', 780, 152, 46, 'formula', {
      color: P.white,
      a: intro * rawPhiA,
    });
  }
  if (hatPhiA > 0.01) {
    g.tex('\\phi_{\\textcolor{' + P.gold + '}{\\hat{\\theta}}}', 780, 152, 46, 'formula', {
      color: P.white,
      a: intro * hatPhiA,
      glow: 6,
    });
  }

  // Minimization readout below backbone during weights beat (2140..2764)
  const minA = onAt(b, 2140, 42);
  if (minA > 0.01) {
    g.tex(`\\min_{\\theta} L_{\\mathrm{pre}}(\\theta) \\;\\longrightarrow\\; \\textcolor{${P.gold}}{\\hat{\\theta}}`, 780, 780, 30, 'formula', {
      color: P.gloss,
      a: minA,
    });
  }

  // Flow arrow backbone -> output vector
  const embIn = onAt(b, 1080, 48); // maps@1050 m-dimensional@1188
  const [arrC, arrG] = crossfade(weightsT);
  if (arrC > 0.01) {
    g.line([1072, 450, 1188, 450], P.cyan, 3.0, intro * Math.max(0.35, embIn) * arrC, true, false, false, 6);
  }
  if (arrG > 0.01) {
    g.line([1072, 450, 1188, 450], P.gold, 3.4, intro * Math.max(0.35, embIn) * arrG, true, false, false, 10);
  }

  // ---- RIGHT: Column Vector [m-dim] + Semantic Cluster Space (x=1205..1815, y=215..685) ----
  const vecA = intro * Math.max(0.28, embIn);
  const vx = 1218;
  const vy0 = 242;
  const vy1 = 658;
  drawBracket(g, vx, vy0, vy1, 'left', {color: P.white, st: 2.8, a: vecA, hook: 16, main: true});
  drawBracket(g, vx + 114, vy0, vy1, 'right', {color: P.white, st: 2.8, a: vecA, hook: 16, main: true});

  const barVals = [0.84, 0.35, 0.92, 0.52, 0.24, 0.78, 0.64, 0.88];
  const barCols = [P.gold, P.cyan, P.green, P.lightCyan, P.purple, P.gold, P.cyan, P.green];
  for (let i = 0; i < barVals.length; i++) {
    const by = mix(vy0 + 22, vy1 - 44, i / (barVals.length - 1));
    const bw = barVals[i] * 78 * Math.max(0.35, embIn);
    g.gradRect([vx + 18, by, bw, 24], barCols[i], P.white, {
      dir: 'x',
      line: barCols[i],
      st: 1.0,
      a: vecA * 0.88,
      glow: 4 * weightsT,
      main: false,
    });
  }

  // Semantic embedding space scatter (x=1395..1810, y=245..655)
  const spX = 1405;
  const spY = 245;
  const spW = 405;
  const spH = 410;
  g.rect([spX, spY, spW, spH], P.axis, 1.6, vecA * 0.65, true);
  const origX = spX + 46;
  const origY = spY + spH - 46;
  g.line([origX, origY, spX + spW - 22, origY], P.axis, 1.6, vecA * 0.7, true);
  g.line([origX, origY, origX, spY + 22], P.axis, 1.6, vecA * 0.7, true);

  // Three clean semantic clusters
  const clusters: readonly [number, number, string][] = [
    [spX + 145, spY + 115, P.cyan],
    [spX + 315, spY + 135, P.green],
    [spX + 275, spY + 295, P.magenta],
  ];
  for (let c = 0; c < clusters.length; c++) {
    const [cx, cy, col] = clusters[c];
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2 + c * 0.7;
      const rad = 14 + hash01(c * 31 + k * 13) * 32;
      g.dot(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, 5.2, col, vecA * 0.82, false, 4);
    }
  }
  // Golden embedding vector arrow pointing directly into cluster 2
  const tipX = spX + 305;
  const tipY = spY + 142;
  const vecGrow = ease(Math.max(0.25, embIn));
  g.line(
    [origX, origY, mix(origX, tipX, vecGrow), mix(origY, tipY, vecGrow)],
    P.gold,
    3.6,
    vecA,
    true,
    false,
    false,
    12,
  );
  if (vecGrow > 0.85) {
    drawGlowDot(g, tipX, tipY, 7.5, P.gold, {a: vecA, glow: 12});
  }

  // Output LaTeX formula above right stage (phaseSwap raw -> hat)
  if (rawPhiA > 0.01) {
    g.tex(`\\phi_{\\textcolor{${P.cyan}}{\\theta}}(x) \\in \\mathbb{R}^m`, 1515, 152, 38, 'formula', {
      color: P.white,
      a: vecA * rawPhiA,
    });
  }
  if (hatPhiA > 0.01) {
    g.tex(`\\phi_{\\textcolor{${P.gold}}{\\hat{\\theta}}}(x) \\in \\mathbb{R}^m`, 1515, 152, 38, 'formula', {
      color: P.white,
      a: vecA * hatPhiA,
      glow: 5,
    });
  }

  // Three synonymous terms appearing in exact spoken order: representation@1614, feature@1704, embedding@1764
  const synY = 740;
  const tRep = onAt(b, 1600, 36);
  const tFeat = onAt(b, 1690, 36);
  const tEmb = onAt(b, 1755, 36);
  if (tRep > 0.01) {
    g.text('Representation', 1295, synY, 23, 'anchor', {color: P.cyan, a: tRep});
  }
  if (tFeat > 0.01) {
    g.text('·', 1412, synY, 23, 'gloss', {color: P.axis, a: tFeat});
    g.text('Feature', 1490, synY, 23, 'anchor', {color: P.gold, a: tFeat});
  }
  if (tEmb > 0.01) {
    g.text('·', 1568, synY, 23, 'gloss', {color: P.axis, a: tEmb});
    g.text('Embedding', 1668, synY, 23, 'anchor', {color: P.green, a: tEmb});
  }

  // Subtle idle animation pulse along vector dot (zero camera jitter)
  void f;
};

// ===========================================================================
// s37 · Domain-Specific Pipelines (2021–2023) -> Unified Omni Models (2026)
// frames = 2698, stableFrames = [1252, 2293]
// ===========================================================================
const s37_domain_specific_to_omni: Draw = (g, b) => {
  const intro = b.intro(0.55);

  const medFocus = onAt(b, 1060, 48); // medical@1086 imaging@1104
  const omniIn = onAt(b, 1660, 66); // twenty-six@1701..omni@2148
  const returnFocus = onAt(b, 2310, 54); // clean domain-specific@2382

  // Vertical transition bridge at x = 945
  g.line([945, 130, 945, 810], P.axis, 1.5, intro * 0.55, false, false, true);
  g.line([915, 470, 975, 470], P.gold, 2.8, intro * Math.max(0.3, omniIn), true, false, false, 8 * omniIn);

  // ---- LEFT PANEL: 2021–2023 Domain-Specific Pipelines (x=95..885, y=145..780) ----
  const leftA = intro * mix(1, 0.58, omniIn * (1 - returnFocus));
  g.text('2021–2023 · Domain-Specific', 490, 128, 25, 'anchor', {
    color: P.lightCyan,
    a: leftA,
    weight: 700,
  });

  // Top Branch: Medical Imaging -> Visual Encoder -> 3 Linear Classifiers
  const visY = 205;
  const visH = 248;
  g.rect([98, visY, 785, visH], P.cyan, mix(1.6, 2.4, medFocus), leftA * mix(0.45, 0.85, medFocus), true);

  // Abstract medical scan cross-section (concentric anatomical rings + subtle scan crosshair)
  const scX = 186;
  const scY = visY + visH * 0.5;
  drawRing(g, scX, scY, 54, P.cyan, {st: 2.2, a: leftA * 0.9, glow: 6 * medFocus});
  drawRing(g, scX, scY, 34, P.lightCyan, {st: 1.8, a: leftA * 0.75});
  drawRing(g, scX + 10, scY - 8, 12, P.coral, {st: 2.2, a: leftA * medFocus, glow: 8 * medFocus});
  g.line([scX - 62, scY, scX + 62, scY], P.axis, 1.0, leftA * 0.55, false, false, true);
  g.line([scX, scY - 62, scX, scY + 62], P.axis, 1.0, leftA * 0.55, false, false, true);
  g.text('Medical Imaging', scX, visY + visH - 22, 20, 'gloss', {color: P.lightCyan, a: leftA});

  g.line([256, scY, 314, scY], P.cyan, 2.4, leftA, true);

  // Visual Encoder box
  drawNeuralNet(g, [322, visY + 34, 248, 180], [4, 6, 5, 4], {
    a: leftA,
    edgeColor: P.blue,
    nodeColor: P.cyan,
    activeColor: P.gold,
    activeT: medFocus * 0.35,
    nodeR: 5.5,
    glow: 6,
    main: false,
    frameColor: P.cyan,
    frameAlpha: 0.65,
  });
  g.tex('\\phi_{\\mathrm{vis}}', 446, visY + 18, 28, 'formula', {color: P.cyan, a: leftA});

  // Fan out to 3 small linear classifiers (classifiers@1362)
  const clsA = leftA * Math.max(0.3, onAt(b, 1300, 48));
  const headYs = [visY + 56, visY + 124, visY + 192];
  for (let i = 0; i < headYs.length; i++) {
    const hy = headYs[i];
    g.bezier([576, scY], [625, scY], [635, hy], [692, hy], P.gold, {st: 2.0, a: clsA, arrow: true, glow: 4});
    g.rect([700, hy - 20, 158, 40], P.gold, 1.6, clsA * 0.9);
    g.text(`Linear Head ${i + 1}`, 779, hy, 20, 'gloss', {color: P.gold, a: clsA});
  }

  // Bottom Branch: Language -> Language Encoder -> Language Head (y=505..750)
  const langY = 515;
  const langH = 225;
  g.rect([98, langY, 785, langH], P.blue, 1.6, leftA * 0.55, true);

  // Token sequence bars on left
  const tokX = 128;
  const tokY = langY + 66;
  for (let i = 0; i < 4; i++) {
    const wBar = 68 + (i % 2) * 34;
    g.gradRect([tokX, tokY + i * 24, wBar, 14], P.blue, P.lightCyan, {
      dir: 'x',
      line: P.blue,
      st: 1,
      a: leftA * 0.75,
      main: false,
    });
  }
  g.text('Language', 186, langY + langH - 24, 21, 'gloss', {color: P.blue, a: leftA});
  g.line([256, langY + 112, 314, langY + 112], P.blue, 2.4, leftA, true);

  drawNeuralNet(g, [322, langY + 32, 248, 160], [4, 5, 5, 4], {
    a: leftA * 0.9,
    edgeColor: P.blue,
    nodeColor: P.lightCyan,
    nodeR: 5.5,
    glow: 4,
    main: false,
    frameColor: P.blue,
    frameAlpha: 0.6,
  });
  g.tex('\\phi_{\\mathrm{lang}}', 446, langY + 18, 28, 'formula', {color: P.lightCyan, a: leftA});
  g.line([576, langY + 112, 692, langY + 112], P.lightCyan, 2.2, leftA * 0.85, true);
  g.rect([700, langY + 88, 158, 48], P.lightCyan, 1.6, leftA * 0.8);
  g.text('Task Head', 779, langY + 112, 21, 'gloss', {color: P.lightCyan, a: leftA});

  // Return highlight outline on Left for "clean domain-specific representation frameworks"
  if (returnFocus > 0.01) {
    drawCornerBrackets(g, [84, 188, 814, 568], P.gold, {len: 28, st: 3.0, a: returnFocus * 0.95, glow: 10});
  }

  // ---- RIGHT PANEL: 2026 Unified Omni / Multimodal Core (x=1005..1830, y=145..780) ----
  const rightA = intro * mix(0.28, 1, omniIn) * mix(1, 0.52, returnFocus);
  g.text('2026 · Omni Models', 1425, 128, 26, 'anchor', {
    color: P.gold,
    a: rightA,
    weight: 700,
  });

  const coreX = 1565;
  const coreY = 470;
  const modalities: readonly {label: string; y: number; color: string; cue: number}[] = [
    {label: 'Image', y: 235, color: P.cyan, cue: 1850},
    {label: 'Text', y: 392, color: P.gold, cue: 1900},
    {label: 'Audio', y: 548, color: P.green, cue: 1940},
    {label: 'Video', y: 705, color: P.magenta, cue: 1980},
  ];

  for (const m of modalities) {
    const mBoost = onAt(b, m.cue, 42);
    const ma = rightA * mix(0.65, 1, mBoost);
    const sx = 1095;
    drawGlowDot(g, sx, m.y, 11, m.color, {a: ma, glow: 10 * mBoost, main: m.label === 'Image' || m.label === 'Video'});
    g.text(m.label, sx - 22, m.y, 23, 'anchor', {color: m.color, a: ma, align: 'right', weight: 700});
    // Graceful luminous bezier stream converging into the unified Omni Core
    g.bezier(
      [sx + 14, m.y],
      [sx + 190, m.y],
      [coreX - 210, coreY],
      [coreX - 118, coreY],
      m.color,
      {st: 3.2, a: ma * 0.92, t: Math.max(0.35, omniIn), arrow: false, glow: 10 * mBoost, main: true},
    );
  }

  // Unified pure-white + cyan + gold crystalline Omni Core (generous octagon radius around Multimodal)
  drawRadiantHub(g, coreX, coreY, 118, P.white, {a: rightA, glow: 18 * omniIn, rings: 3, main: true});
  drawRing(g, coreX, coreY, 96, P.cyan, {st: 2.4, a: rightA * 0.85, glow: 10 * omniIn, segs: 8});
  drawRing(g, coreX, coreY, 76, P.gold, {st: 2.2, a: rightA * 0.9, glow: 10 * omniIn, segs: 8});
  g.text('Omni', coreX, coreY - 12, 32, 'anchor', {color: P.white, a: rightA, weight: 700});
  g.text('Multimodal', coreX, coreY + 24, 20, 'gloss', {color: P.gold, a: rightA * 0.95});
};

// ===========================================================================
// s38 · Linear Probing: Frozen Backbone \hat{\theta} + Linear Head w (Eq. 15.2)
// frames = 2864, stableFrames = [1324, 2434]
// ===========================================================================
const s38_linear_probing_formulation: Draw = (g, b) => {
  const intro = b.intro(0.55);

  // Top Eq. 15.2 writes smoothly at 1170..1270 (100% COMPLETE before stableFrames[0] = 1324!)
  const eqWrite = onAt(b, 1170, 100);
  if (eqWrite > 0.005) {
    g.tex(`\\min_{\\textcolor{${P.gold}}{w} \\in \\mathbb{R}^m}\\;\\frac{1}{n_{\\mathrm{task}}}\\sum_{i=1}^{n_{\\mathrm{task}}}\\!\\left(y_{\\mathrm{task}}^{(i)} - \\textcolor{${P.gold}}{w}^\\top \\textcolor{${P.cyan}}{\\phi_{\\hat{\\theta}}}\\!\\left(x_{\\mathrm{task}}^{(i)}\\right)\\right)^2`, 960, 116, 36, 'formula', {
      color: P.white,
      a: clamp(eqWrite * 2.5),
      write: eqWrite,
      glow: 4,
    });
  }

  // ---- LEFT: Frozen Backbone \phi_{\hat{\theta}} (x=95..585, y=260..715) ----
  const freezeT = onAt(b, 410, 56); // freeze@426 theta@462 hat@486
  const bbBox: [number, number, number, number] = [95, 260, 490, 445];

  drawNeuralNet(g, bbBox, [4, 6, 6, 4], {
    a: intro,
    edgeColor: P.blue,
    nodeColor: P.lightCyan,
    activeColor: P.cyan,
    activeT: freezeT * 0.5,
    nodeR: 7,
    glow: 6,
    main: true,
    frameColor: P.lightCyan,
    frameAlpha: mix(0.45, 0.92, freezeT),
  });

  // Ice-blue crystalline lock rails + geometric padlock snapping shut
  if (freezeT > 0.01) {
    g.gradRect(bbBox, P.lightCyan, P.blue, {
      dir: 'y',
      line: P.lightCyan,
      st: 2.2,
      a: freezeT * 0.14,
      glow: 10 * freezeT,
      main: false,
    });
    // Subtle diagonal frost hash lines in corners
    for (let k = 0; k < 3; k++) {
      const off = 14 + k * 14;
      g.line([bbBox[0] + off, bbBox[1], bbBox[0], bbBox[1] + off], P.lightCyan, 1.5, freezeT * 0.55);
      g.line([bbBox[0] + bbBox[2] - off, bbBox[1] + bbBox[3], bbBox[0] + bbBox[2], bbBox[1] + bbBox[3] - off], P.lightCyan, 1.5, freezeT * 0.55);
    }
    drawPadlock(g, bbBox[0] + bbBox[2] - 46, bbBox[1] + 50, 32, P.lightCyan, {
      a: freezeT,
      closed: freezeT,
      glow: 10,
    });
  }
  g.tex('\\phi_{\\hat{\\theta}}', 340, 224, 34, 'formula', {color: P.lightCyan, a: intro});
  g.text('Frozen Backbone', 340, 748, 24, 'anchor', {color: P.lightCyan, a: intro * Math.max(0.5, freezeT), weight: 700});

  // ---- CENTER: Single Trainable Linear Head w (x=615..960, y=310..660) ----
  const headIn = onAt(b, 520, 54); // attach@540 linear@630 head@666
  const headA = intro * Math.max(0.25, headIn);
  const featX = 638;
  const outX = 876;
  const outY = 482;
  const featYs = [338, 434, 530, 626];

  // Connect backbone output -> feature vector -> golden linear head node
  for (let i = 0; i < featYs.length; i++) {
    const fy = featYs[i];
    g.line([585, fy, featX - 10, fy], P.lightCyan, 1.8, headA * 0.7);
    drawGlowDot(g, featX, fy, 6.5, P.cyan, {a: headA, glow: 6});
    g.line([featX + 8, fy, outX - 24, outY], P.gold, 2.8, headA * 0.92, false, true, false, 10 * headIn);
  }
  drawRadiantHub(g, outX, outY, 28, P.gold, {a: headA, glow: 14 * headIn, rings: 1, main: true});
  g.tex('w', outX, outY, 28, 'formula', {color: P.gold, a: headA});
  g.tex('w \\in \\mathbb{R}^m', 756, 300, 30, 'formula', {color: P.gold, a: headA});
  g.tex('w^\\top \\phi_{\\hat{\\theta}}(x)', 825, 650, 30, 'formula', {color: P.white, a: onAt(b, 790, 48)});

  // Softmax badge for classification (softmax@1092, clean clearance from golden w halo)
  const smA = onAt(b, 1070, 42);
  if (smA > 0.01) {
    g.line([outX + 38, outY, outX + 104, outY], P.gold, 2.4, smA, true);
    g.text('Softmax', outX + 78, outY - 30, 20, 'gloss', {color: P.gold, a: smA});
  }
  g.text('Linear Head', 756, 748, 24, 'anchor', {color: P.gold, a: headA, weight: 700});

  // ---- RIGHT: Feature Space Unrolling to Linearly Separable + Rotating Hyperplane w ----
  const spAx = createAxes2D({
    x0: 1045,
    y0: 710,
    x1: 1810,
    y1: 255,
    xRange: [-1.2, 1.2],
    yRange: [-1.2, 1.2],
  });
  drawAxes2D(g, spAx, {
    a: intro * 0.9,
    xTicks: [],
    yTicks: [],
    gridAlpha: 0.14,
    axisColor: P.axis,
    main: true,
  });
  g.text('Embedding Space', 1428, 224, 24, 'anchor', {color: P.gloss, a: intro});

  // Smooth morph from intertwined rings (t=0) to linearly separable clusters (t=1) at shape@2060..2360
  // Starts already partially separated by 1324, then demonstrates the clean linear separation & hyperplane alignment
  const unrollT = onAt(b, 1980, 140);
  const sepT = mix(0.32, 1.0, unrollT);

  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    // Class +1 (cyan dots): inner ring -> upper-right cluster
    const rawX = Math.cos(ang) * 0.34;
    const rawY = Math.sin(ang) * 0.34;
    const linX = 0.56 + Math.cos(ang) * (0.22 + 0.14 * hash01(i * 11 + 3));
    const linY = 0.44 + Math.sin(ang) * (0.22 + 0.14 * hash01(i * 17 + 7));
    drawGlowDot(g, spAx.px(mix(rawX, linX, sepT)), spAx.py(mix(rawY, linY, sepT)), 6.2, P.cyan, {
      a: intro * 0.92,
      glow: 7,
    });

    // Class -1 (coral crosses): outer ring -> lower-left cluster
    const rawX2 = Math.cos(ang + 0.2) * 0.84;
    const rawY2 = Math.sin(ang + 0.2) * 0.84;
    const linX2 = -0.56 + Math.cos(ang + 0.2) * (0.24 + 0.14 * hash01(i * 23 + 5));
    const linY2 = -0.44 + Math.sin(ang + 0.2) * (0.24 + 0.14 * hash01(i * 29 + 9));
    drawCross(g, spAx.px(mix(rawX2, linX2, sepT)), spAx.py(mix(rawY2, linY2, sepT)), 7.5, P.coral, {
      st: 2.8,
      a: intro * 0.92,
      glow: 6,
    });
  }

  // Golden linear hyperplane rotating smoothly into optimal margin!
  const hypA = onAt(b, 840, 48);
  const rotT = onAt(b, 2040, 140);
  const angle = mix(-0.18, -0.84, rotT); // rotates cleanly from near-horizontal to diagonal separator
  if (hypA > 0.01) {
    const dx = Math.cos(angle) * 1.12;
    const dy = Math.sin(angle) * 1.12;
    g.line(
      [spAx.px(-dx), spAx.py(-dy), spAx.px(dx), spAx.py(dy)],
      P.gold,
      3.8,
      hypA,
      false,
      true,
      false,
      14,
    );
    // Normal vector w perpendicular to hyperplane pointing into +1 cluster
    const nx = -Math.sin(angle) * 0.46;
    const ny = Math.cos(angle) * 0.46;
    g.line([spAx.px(0), spAx.py(0), spAx.px(nx), spAx.py(ny)], P.gold, 3.2, hypA, true, false, false, 10);
    g.tex('w', spAx.px(nx * 1.24), spAx.py(ny * 1.24), 30, 'formula', {color: P.gold, a: hypA});
  }

  // Minimalist corner badge for Mechanistic Interpretability (2710..2864)
  const mechA = onAt(b, 2680, 48);
  if (mechA > 0.01) {
    drawRing(g, 1390, 818, 12, P.gold, {st: 2.2, a: mechA, glow: 6});
    g.line([1399, 827, 1410, 838], P.gold, 2.4, mechA);
    g.text('Mechanistic Interpretability', 1428, 822, 23, 'anchor', {
      color: P.gold,
      a: mechA,
      align: 'left',
    });
  }
};

// ===========================================================================
// s39 · QUESTION #3: Why Does Finetuning from \hat{\theta} Beat Random Init
//       Under the EXACT SAME Task Loss? (holdFrames = 180, keep y <= 758!)
// frames = 2742, holdFrames = 180, stableFrames = [1258, 2331]
// ===========================================================================
const s39_finetuning_same_loss_question: Draw = (g, b) => {
  const intro = b.intro(0.55);

  // Top shared Eq. 15.3 (writes at 560..665 -> 100% done long before stableFrames[0]=1258!)
  const eqWrite = onAt(b, 560, 105);
  const eqA = intro * clamp(eqWrite * 2.5);
  if (eqWrite > 0.005) {
    g.tex(`\\min_{\\textcolor{${P.gold}}{w},\\,\\textcolor{${P.cyan}}{\\theta}}\\;\\frac{1}{n_{\\mathrm{task}}}\\sum_{i=1}^{n_{\\mathrm{task}}}\\ell_{\\mathrm{task}}\\!\\left(y_{\\mathrm{task}}^{(i)},\\; \\textcolor{${P.gold}}{w}^\\top \\phi_{\\textcolor{${P.cyan}}{\\theta}}\\!\\left(x_{\\mathrm{task}}^{(i)}\\right)\\right)`, 960, 106, 36, 'formula', {
      color: P.white,
      a: eqA,
      write: eqWrite,
      glow: 4,
    });
  }

  // Highlight "Identical Task Loss" (zero pretraining terms) at zero@1680
  const zeroTermA = onAt(b, 1650, 48);
  if (zeroTermA > 0.01) {
    g.line([560, 152, 1360, 152], P.gold, 2.4, zeroTermA * 0.9, false, false, false, 8);
    g.text('Identical Task Loss · Zero Pretraining Terms', 960, 180, 23, 'anchor', {
      color: P.gold,
      a: zeroTermA,
      weight: 700,
    });
  }

  // Two symmetrical tracks strictly bounded within y = 225..750 (leaving y = 770..885 spotless for gold countdown arc!)
  const trackY0 = 225;
  const trackH = 520; // bottom = 745 <= 758!

  const leftBox: [number, number, number, number] = [115, trackY0, 755, trackH];
  const rightBox: [number, number, number, number] = [1050, trackY0, 755, trackH];

  const randIn = onAt(b, 920, 48);
  const preIn = onAt(b, 1020, 48);
  const leftA = intro * Math.max(0.45, randIn);
  const rightA = intro * Math.max(0.45, preIn);

  // Outer symmetrical bench rails
  g.rect(leftBox, P.coral, 2.0, leftA * 0.72, true);
  g.rect(rightBox, P.green, 2.0, rightA * 0.78, true);

  // Headers inside tracks
  g.text('Random Init', 370, trackY0 + 34, 25, 'anchor', {color: P.coral, a: leftA, weight: 700});
  g.tex('(\\theta_0,\\, w_0)', 560, trackY0 + 34, 28, 'formula', {color: P.coral, a: leftA});

  g.text('Pretrained Init', 1295, trackY0 + 34, 25, 'anchor', {color: P.gold, a: rightA, weight: 700});
  g.tex('(\\hat{\\theta},\\, w_0)', 1500, trackY0 + 34, 28, 'formula', {color: P.gold, a: rightA});

  // Compact unfrozen networks at top of each track (y=282..374)
  drawNeuralNet(g, [355, trackY0 + 62, 275, 92], [3, 5, 5, 3], {
    a: leftA,
    edgeColor: P.coral,
    nodeColor: P.coral,
    nodeR: 4.5,
    glow: 4,
    main: false,
    frameColor: P.coral,
    frameAlpha: 0.45,
  });
  drawNeuralNet(g, [1290, trackY0 + 62, 275, 92], [3, 5, 5, 3], {
    a: rightA,
    edgeColor: P.gold,
    nodeColor: P.gold,
    activeColor: P.green,
    activeT: onAt(b, 2260, 60) * 0.5,
    nodeR: 4.5,
    glow: 6,
    main: false,
    frameColor: P.gold,
    frameAlpha: 0.55,
  });

  // Optimization progress animating both curves smoothly at drive@2240..2460 (fully settled by 2560, frozen during hold!)
  const trainProg = onAt(b, 2120, 180);
  const testProg = onAt(b, 2450, 170);

  // ---- PLOT LEFT (Random Init): Train Loss -> 0, Test Accuracy flat low ----
  const axL = createAxes2D({
    x0: 195,
    y0: 702,
    x1: 825,
    y1: 425,
    xRange: [0, 1],
    yRange: [0, 1],
  });
  drawAxes2D(g, axL, {
    a: leftA,
    xTicks: [],
    yTicks: [0, 0.5, 1],
    yFmt: (v) => (v === 0 ? '0' : v === 0.5 ? '0.5' : '1.0'),
    gridAlpha: 0.14,
    axisColor: P.axis,
    main: true,
  });

  // Train Loss curve (drops to 0)
  drawCurve2D(g, axL, (x) => 0.92 * Math.exp(-5.4 * x), {
    color: P.cyan,
    st: 3.4,
    a: leftA,
    t: Math.max(0.18, trainProg),
    dashed: true,
    glow: 8,
    main: true,
  });
  // Test Accuracy curve (low ~0.38)
  drawCurve2D(g, axL, (x) => 0.14 + 0.25 * (1 - Math.exp(-4.0 * x)), {
    color: P.coral,
    st: 3.8,
    a: leftA,
    t: Math.max(0.18, testProg),
    glow: 10,
    main: true,
  });

  const endTrainA = onAt(b, 2320, 40);
  if (endTrainA > 0.01) {
    drawGlowDot(g, axL.px(1), axL.py(0.005), 6.5, P.cyan, {a: endTrainA, glow: 10});
    g.text('Train Loss -> 0', axL.px(0.66), axL.py(0.12), 21, 'number', {color: P.cyan, a: endTrainA});
  }
  const endTestA = onAt(b, 2550, 45);
  if (endTestA > 0.01) {
    drawGlowDot(g, axL.px(1), axL.py(0.385), 7, P.coral, {a: endTestA, glow: 10});
    g.text('Test Acc: Low', axL.px(0.68), axL.py(0.50), 22, 'anchor', {color: P.coral, a: endTestA, weight: 700});
  }

  // ---- PLOT RIGHT (Pretrained Init): Train Loss -> 0, Test Accuracy SOARS! ----
  const axR = createAxes2D({
    x0: 1130,
    y0: 702,
    x1: 1760,
    y1: 425,
    xRange: [0, 1],
    yRange: [0, 1],
  });
  drawAxes2D(g, axR, {
    a: rightA,
    xTicks: [],
    yTicks: [0, 0.5, 1],
    yFmt: (v) => (v === 0 ? '0' : v === 0.5 ? '0.5' : '1.0'),
    gridAlpha: 0.14,
    axisColor: P.axis,
    main: true,
  });

  // Train Loss curve (also drops smoothly to 0)
  drawCurve2D(g, axR, (x) => 0.88 * Math.exp(-6.2 * x), {
    color: P.cyan,
    st: 3.4,
    a: rightA,
    t: Math.max(0.18, trainProg),
    dashed: true,
    glow: 8,
    main: true,
  });
  // Test Accuracy curve (soars high to ~0.94!)
  drawCurve2D(g, axR, (x) => 0.42 + 0.52 * (1 - Math.exp(-5.0 * x)), {
    color: P.green,
    st: 4.0,
    a: rightA,
    t: Math.max(0.18, testProg),
    glow: 12,
    main: true,
  });

  if (endTrainA > 0.01) {
    drawGlowDot(g, axR.px(1), axR.py(0.004), 6.5, P.cyan, {a: endTrainA, glow: 10});
    g.text('Train Loss -> 0', axR.px(0.66), axR.py(0.12), 21, 'number', {color: P.cyan, a: endTrainA});
  }
  if (endTestA > 0.01) {
    drawGlowDot(g, axR.px(1), axR.py(0.935), 7.5, P.green, {a: endTestA, glow: 12});
    g.text('Test Acc: High', axR.px(0.64), axR.py(0.84), 22, 'anchor', {color: P.green, a: endTestA, weight: 700});
  }

  // Center bridge highlighting Vast Test Gap (split arrow cleanly around text; zero line-through-text, clear of y=831!)
  if (endTestA > 0.01) {
    const gapYTop = axR.py(0.935);
    const gapYBot = axL.py(0.385);
    const gapMid = (gapYTop + gapYBot) * 0.5;
    g.line([960, gapYBot, 960, gapMid + 38], P.gold, 3.0, endTestA, false, false, false, 10);
    g.line([960, gapMid - 38, 960, gapYTop], P.gold, 3.0, endTestA, true, false, false, 10);
    g.line([942, gapYBot, 978, gapYBot], P.coral, 2.2, endTestA * 0.9);
    g.line([942, gapYTop, 978, gapYTop], P.green, 2.2, endTestA * 0.9);
    g.text('Vast', 960, gapMid - 14, 22, 'anchor', {color: P.gold, a: endTestA, weight: 700});
    g.text('Gap?', 960, gapMid + 14, 22, 'anchor', {color: P.gold, a: endTestA, weight: 700});
  }
};

// ===========================================================================
// s40 · CINEMA 3D: Millions of Global Minima (Overparameterized Loss Landscape)
// frames = 3043, stableFrames = [1390, 2587]
// ===========================================================================

// Multi-basin overparameterized training loss landscape:
// Every basin bottoms out cleanly at z = 0 (Train Loss = 0), separated by smooth ridges.
// Wide emerald basin sits at (0.85, 0.30); target continued-pretraining basin at (1.58, 1.12);
// multiple sharp coral basins scatter across the rest of the plane.
const CORAL_BASINS: readonly [u: number, v: number, r: number][] = [
  [-1.42, -0.78, 0.54],
  [-1.65, 0.72, 0.50],
  [-0.36, -1.18, 0.46],
  [-0.58, 1.05, 0.50],
  [0.25, 1.15, 0.46],
  [-2.05, -0.05, 0.44],
  [-0.42, 0.05, 0.44],
  [2.12, -1.08, 0.44],
];

// Wide emerald basin positioned in the open front-right foreground so it glows unobstructed!
const GOOD_BASIN = {u: 0.92, v: -0.35, r: 0.94};
const CONT_BASIN = {u: 1.72, v: 0.52, r: 0.64};

function basinDepth(u: number, v: number, cu: number, cv: number, r: number): number {
  const d2 = ((u - cu) ** 2 + (v - cv) ** 2) / (r * r);
  // Flat-bottomed super-Gaussian well so each minimum has a visible zero-loss floor
  return Math.exp(-Math.pow(d2, 1.45));
}

function lossHeight(u: number, v: number): number {
  let maxWell = basinDepth(u, v, GOOD_BASIN.u, GOOD_BASIN.v, GOOD_BASIN.r);
  maxWell = Math.max(maxWell, basinDepth(u, v, CONT_BASIN.u, CONT_BASIN.v, CONT_BASIN.r));
  for (const [cu, cv, cr] of CORAL_BASINS) {
    const w = basinDepth(u, v, cu, cv, cr);
    if (w > maxWell) maxWell = w;
  }
  const ridgeMod = 0.88 + 0.22 * Math.sin(u * 1.4) * Math.cos(v * 1.3);
  const raw = Math.max(0, 1 - maxWell) * 1.16 * ridgeMod;
  // Softly flatten the bottom floor so every global minimum sits cleanly at z = 0
  return raw < 0.05 ? 0 : (raw - 0.05) * 1.05;
}

function emeraldRegionMask(u: number, v: number): number {
  const dGood = Math.hypot((u - GOOD_BASIN.u) / 1.08, (v - GOOD_BASIN.v) / 1.02);
  const dCont = Math.hypot((u - CONT_BASIN.u) / 0.78, (v - CONT_BASIN.v) / 0.78);
  const d = Math.min(dGood, dCont);
  return 1 - ease((d - 0.76) / 0.30);
}

const s40_millions_of_global_minima: Draw = (g, b) => {
  const f = b.frame;
  const intro = b.intro(0.65);

  // Smooth strictly-monotonic 3D camera orbit (higher pitch opens wide view straight into all zero-loss basins!)
  const orbitT = ease(f / 2600);
  const cam = makeCam3D({
    yaw: mix(-0.42, -0.26, orbitT),
    pitch: mix(0.45, 0.42, orbitT),
    dist: 6.7,
    cx: 960,
    cy: 432,
    scale: 1320,
    target: [0, 0, 0.34],
  });

  // Ground reference plane at z = 0 (Train Loss = 0)
  drawGrid3D(g, cam, {
    xRange: [-2.65, 2.65],
    yRange: [-1.65, 1.65],
    z: 0,
    stepX: 0.53,
    stepY: 0.4125,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.24,
    borderAlpha: intro * 0.65,
    st: 1.1,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [-2.65, 2.65],
    yRange: [-1.65, 1.65],
    zRange: [0, 1.35],
    origin: [-2.65, -1.65, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.8,
    st: 2.0,
    main: true,
  });

  // Unified painter-sorted 3D landscape:
  // Surface A: Coral/Purple poor-generalization basins & ridges
  // Surface B: Emerald/Cyan wide good-generalization pretrained basin & target sub-basin
  const surfIn = intro * onAt(b, 40, 70);
  const colorSplitT = onAt(b, 1180, 90); // generalization@1314 varies@1350
  if (surfIn > 0.01) {
    drawSurfaces3D(g, cam, [
      {
        fn: (u, v) => lossHeight(u, v),
        uRange: [-2.6, 2.6],
        vRange: [-1.6, 1.6],
        opts: {
          nu: 28,
          nv: 22,
          color: P.coral,
          color2: P.purple,
          wireColor: P.axis,
          wireSt: 0.65,
          shadeStrength: 0.52,
          yMaxScreen: 855,
          main: true,
          opacityFn: (u, v, z, shade) => {
            const em = emeraldRegionMask(u, v) * colorSplitT;
            const keep = 1 - em;
            if (keep <= 0.04) return 0;
            const floorBoost = z < 0.08 ? 0.92 : 0.78;
            return surfIn * keep * floorBoost * shade;
          },
        },
      },
      {
        fn: (u, v) => lossHeight(u, v) + 0.003,
        uRange: [-0.25, 2.6],
        vRange: [-1.55, 1.55],
        opts: {
          nu: 18,
          nv: 18,
          color: P.green,
          color2: P.cyan,
          wireColor: P.lightCyan,
          wireSt: 0.74,
          shadeStrength: 0.42,
          yMaxScreen: 855,
          main: true,
          opacityFn: (u, v, z, shade) => {
            const em = emeraldRegionMask(u, v) * colorSplitT;
            if (em <= 0.04) return 0;
            const floorBoost = z < 0.08 ? 0.98 : 0.86;
            return surfIn * em * floorBoost * shade;
          },
        },
      },
    ]);
  }

  // Highlight zero-loss rings inside basins when "near-zero training loss" arrives (1080..1450)
  const zeroRingsA = onAt(b, 1080, 54) * mix(1, 0.55, onAt(b, 1500, 60));
  if (zeroRingsA > 0.01) {
    const drawBasinRing3D = (cu: number, cv: number, r: number, col: string) => {
      const pts: Vec3[] = [];
      for (let i = 0; i <= 24; i++) {
        const th = (i / 24) * Math.PI * 2;
        pts.push([cu + Math.cos(th) * r, cv + Math.sin(th) * r, 0.025]);
      }
      drawCurve3D(g, cam, pts, col, {st: 2.0, a: zeroRingsA * 0.75, glow: 6});
    };
    for (let i = 0; i < 4; i++) {
      const [cu, cv] = CORAL_BASINS[i];
      drawBasinRing3D(cu, cv, 0.24, P.coral);
    }
    drawBasinRing3D(GOOD_BASIN.u, GOOD_BASIN.v, 0.46, P.green);
  }

  // ---- TRAJECTORY 1: Random Init White Ball -> Sharp Coral Zero-Loss Basin (1470..1800) ----
  const randT = onAt(b, 1470, 270);
  if (randT > 0.005) {
    const randPts: Vec3[] = [];
    const steps = 42;
    const maxI = Math.max(2, Math.floor(steps * randT));
    for (let i = 0; i <= maxI; i++) {
      const s = i / steps;
      const u = mix(-1.92, -1.42, ease(s)) + 0.12 * Math.sin(s * Math.PI);
      const v = mix(-1.32, -0.78, ease(s)) - 0.10 * Math.sin(s * Math.PI);
      randPts.push([u, v, lossHeight(u, v) + 0.045]);
    }
    drawCurve3D(g, cam, randPts, P.white, {st: 3.4, a: clamp(randT * 3), glow: 10, main: false});
    const tip = randPts[randPts.length - 1];
    const pr = cam.project(tip);
    if (pr.visible) {
      drawGlowDot(g, pr.x, pr.y, 11, P.white, {a: clamp(randT * 3), glow: 14});
      // Clean callout pointer into open black velvet left of basin (zero overlap with curve!)
      const lx = pr.x - 95;
      const ly = pr.y + 68;
      g.line([pr.x - 10, pr.y + 10, lx + 8, ly - 10], P.white, 1.6, clamp(randT * 2.5) * 0.75);
      safeText(g, 'Random Init', lx, ly, 23, 'anchor', {
        color: P.white,
        a: clamp(randT * 2.5),
        align: 'right',
        weight: 700,
      });
      const badLblA = onAt(b, 1710, 42);
      if (badLblA > 0.01) {
        safeText(g, 'Poor Generalization', lx, ly + 30, 21, 'gloss', {
          color: P.coral,
          a: badLblA,
          align: 'right',
        });
      }
    }
  }

  // ---- TRAJECTORY 2: Pretrained \hat{\theta} Golden Ball -> Wide Emerald Basin (1850..2290) ----
  const preT = onAt(b, 1850, 310);
  if (preT > 0.005) {
    const prePts: Vec3[] = [];
    const steps = 48;
    const maxI = Math.max(2, Math.floor(steps * preT));
    for (let i = 0; i <= maxI; i++) {
      const s = i / steps;
      const u = mix(0.28, GOOD_BASIN.u, ease(s)) - 0.08 * Math.sin(s * Math.PI);
      const v = mix(-0.85, GOOD_BASIN.v, ease(s)) + 0.12 * Math.sin(s * Math.PI);
      prePts.push([u, v, lossHeight(u, v) + 0.05]);
    }
    drawCurve3D(g, cam, prePts, P.gold, {st: 4.0, a: clamp(preT * 3), glow: 14, main: false});
    // Mark start point \hat{\theta}
    const startPr = cam.project([0.28, -0.85, lossHeight(0.28, -0.85) + 0.05]);
    if (startPr.visible) {
      drawRing(g, startPr.x, startPr.y, 13, P.gold, {st: 2.6, a: clamp(preT * 2.5), glow: 10});
      g.tex('\\hat{\\theta}', startPr.x - 22, startPr.y - 26, 32, 'formula', {
        color: P.gold,
        a: clamp(preT * 2.5),
        align: 'right',
      });
    }
    const tip = prePts[prePts.length - 1];
    const pr = cam.project(tip);
    if (pr.visible) {
      drawGlowDot(g, pr.x, pr.y, 12.5, P.gold, {a: clamp(preT * 3), glow: 16});
      const goodLblA = onAt(b, 2180, 48);
      if (goodLblA > 0.01) {
        // Clean callout leader down-right into open black velvet below front edge!
        const lx = pr.x + 120;
        const ly = Math.min(770, pr.y + 150);
        g.line([pr.x + 12, pr.y + 12, lx - 10, ly - 14], P.green, 1.8, goodLblA * 0.85);
        safeText(g, 'Pretrained Basin', lx, ly, 24, 'anchor', {
          color: P.green,
          a: goodLblA,
          align: 'left',
          weight: 700,
        });
        safeText(g, 'Superior Test Accuracy', lx, ly + 30, 20, 'gloss', {
          color: P.lightCyan,
          a: goodLblA,
          align: 'left',
        });
      }
    }
  }

  // ---- TRAJECTORY 3: Continued Pretraining gentle shift toward closer-domain basin (2440..2940) ----
  const contT = onAt(b, 2440, 360);
  if (contT > 0.005) {
    const contPts: Vec3[] = [];
    const steps = 36;
    const maxI = Math.max(2, Math.floor(steps * contT));
    for (let i = 0; i <= maxI; i++) {
      const s = i / steps;
      const u = mix(GOOD_BASIN.u, CONT_BASIN.u, ease(s));
      const v = mix(GOOD_BASIN.v, CONT_BASIN.v, ease(s));
      contPts.push([u, v, lossHeight(u, v) + 0.065]);
    }
    drawCurve3D(g, cam, contPts, P.cyan, {st: 3.6, a: clamp(contT * 3), dashed: true, glow: 12});
    const tip = contPts[contPts.length - 1];
    const pr = cam.project(tip);
    if (pr.visible) {
      drawGlowDot(g, pr.x, pr.y, 10, P.cyan, {a: clamp(contT * 3), glow: 14});
    }
    // Minimalist bottom-right badge
    safeText(g, 'Continued Pretraining', 1825, 842, 24, 'anchor', {
      color: P.cyan,
      a: clamp(contT * 2.5),
      align: 'right',
      weight: 700,
    });
  }

  // Axis & floor labels projected cleanly in 3D screen space
  const zTopPr = cam.project([-2.65, -1.65, 1.42]);
  if (zTopPr.visible) {
    safeText(g, 'Train Loss', zTopPr.x - 12, Math.max(92, zTopPr.y - 22), 22, 'anchor', {
      color: P.gloss,
      a: intro * 0.9,
      align: 'right',
    });
  }
  const floorPr = cam.project([-2.65, -1.65, 0.0]);
  if (floorPr.visible) {
    safeText(g, 'Train Loss = 0', floorPr.x - 14, Math.min(845, floorPr.y + 8), 22, 'number', {
      color: P.cyan,
      a: intro * 0.9,
      align: 'right',
    });
  }

  // Sparse top-center headline + clean 2-dot color key (upper right, well clear of 3D mesh)
  const titleA = onAt(b, 560, 48);
  g.text('Millions of Global Minima', 960, 88, 34, 'anchor', {
    color: P.white,
    a: intro * Math.max(0.35, titleA),
    weight: 700,
  });

  if (colorSplitT > 0.01) {
    g.dot(1480, 128, 7, P.coral, colorSplitT, false, 8);
    g.text('High Test Error', 1500, 128, 21, 'gloss', {color: P.coral, a: colorSplitT, align: 'left'});
    g.dot(1480, 162, 7, P.green, colorSplitT, false, 8);
    g.text('Low Test Error', 1500, 162, 21, 'gloss', {color: P.green, a: colorSplitT, align: 'left'});
  }
};

export const scenes36to40: Record<string, Draw> = {
  s36_representation_learning_phi,
  s37_domain_specific_to_omni,
  s38_linear_probing_formulation,
  s39_finetuning_same_loss_question,
  s40_millions_of_global_minima,
};
