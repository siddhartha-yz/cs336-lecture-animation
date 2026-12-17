import {drawAxes3D, drawCurve3D, drawGrid3D, drawSurface3D, makeCam3D, type Vec3} from '../../cinema3d';
import {
  Clock,
  Stage,
  P,
  bracket,
  checkMark,
  clamp,
  crossMark,
  fadeOutBefore,
  framePanel,
  label,
  mathLabel,
  mix,
  mono,
  tile,
  travel,
  type Point,
} from './drawing';

export function selection(g: Stage, b: Clock) {
  const bed = b.fade('bedrock', 0.45);
  const skip = b.fade('skip', 0.45) * fadeOutBefore(b, 'broad', 0.45);
  const empty = b.fade('empty', 0.45) * fadeOutBefore(b, 'broad', 0.45);
  const broad = travel(b, 'broad', 'post');
  const soup = b.fade('soup', 0.45);
  const post = b.fade('post', 0.45);
  const extract = travel(b, 'extract', 'want');
  const steer = travel(b, 'steer', 'tidy');
  const orbit = travel(b, 'before', 'tidy');

  // 3D Primordial Soup & Post-Training Selection Manifold (cinema3d.ts).
  const cam = makeCam3D({
    yaw: -0.72 + 0.18 * orbit,
    pitch: 0.41,
    dist: 5.5,
    cx: 860,
    cy: 475,
    scale: 940,
    target: [0, 0, 0.58],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.7, 1.7],
    yRange: [-1.3, 1.3],
    z: 0,
    stepX: 0.56,
    stepY: 0.52,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.28 * mix(0.65, 1, bed),
    borderAlpha: 0.72 * mix(0.65, 1, bed),
    st: 1.2,
  });

  drawAxes3D(g, cam, {
    xRange: [-1.7, 1.7],
    yRange: [-1.3, 1.3],
    zRange: [0, 2.05],
    origin: [-1.7, -1.3, 0],
    ticks: 4,
    color: P.gloss,
    a: 0.72,
    st: 2,
    main: true,
  });

  // Rich multimodal pretraining surface ("primordial soup of latent behaviors").
  const soupHeight = (u: number, v: number) =>
    0.16 +
    0.58 * Math.exp(-1.1 * ((u + 0.75) ** 2 + (v + 0.35) ** 2)) +
    0.66 * Math.exp(-1.3 * ((u - 0.15) ** 2 + (v - 0.15) ** 2)) +
    0.48 * Math.exp(-1.0 * ((u - 0.95) ** 2 + (v + 0.45) ** 2)) +
    0.34 * Math.exp(-1.5 * ((u + 0.25) ** 2 + (v - 0.78) ** 2)) +
    0.07 * Math.sin(u * 2.4 + broad * 1.4) * Math.cos(v * 2.1);

  const surfAlpha = mix(0.36, 0.62, clamp(0.4 * bed + 0.6 * broad));
  drawSurface3D(g, cam, soupHeight, [-1.62, 1.62], [-1.22, 1.22], {
    nu: 20,
    nv: 16,
    color: P.blue,
    color2: P.cyan,
    wireColor: P.lightCyan,
    wireSt: 0.6,
    a: surfAlpha,
    shadeStrength: 0.48,
    main: false,
  });

  // Elevated selection ring & 3 golden extraction trajectories lifting target behaviors upward.
  if (post > 0.01) {
    const ringPts: Vec3[] = Array.from({length: 41}, (_, i) => {
      const th = (i / 40) * 2 * Math.PI;
      return [0.15 + 0.62 * Math.cos(th), -0.05 + 0.52 * Math.sin(th), 1.85];
    });
    drawCurve3D(g, cam, ringPts, P.gold, {st: 2.2, a: post * 0.78, dashed: true});

    const origins: readonly [number, number][] = [
      [-0.65, -0.3],
      [0.18, 0.12],
      [0.88, -0.35],
    ];
    origins.forEach(([ou, ov], idx) => {
      const targetU = mix(-0.18, 0.48, idx / 2);
      const targetV = mix(-0.22, 0.16, idx / 2);
      const z0 = soupHeight(ou, ov) + 0.04;
      const pts: Vec3[] = [];
      const steps = 32;
      const frac = clamp(0.1 + 0.9 * extract);
      for (let k = 0; k <= steps; k++) {
        const t = (k / steps) * frac;
        const u = mix(ou, targetU, t) + 0.12 * Math.sin(t * Math.PI) * (idx - 1);
        const v = mix(ov, targetV, t);
        const z = mix(z0, 1.86, Math.pow(t, 0.85));
        pts.push([u, v, z]);
      }
      drawCurve3D(g, cam, pts, idx === 1 ? P.gold : P.green, {st: 3.1, a: post * 0.92, main: idx === 1});

      // Restrained hero glow only on the center and right lifted beads.
      if (extract > 0.05 && idx < 2) {
        const tip = pts[pts.length - 1];
        const pr = cam.project(tip);
        if (pr.visible) {
          g.dot(pr.x, pr.y, 6.8, idx === 1 ? P.gold : P.green, post, false, 7);
        }
      }
    });
  }

  // Right-side clean explanatory equations & counterfactual column (x = 1320..1800, open black canvas).
  g.line([1310, 165, 1310, 765], P.axis, 1.3, 0.52, false, true);

  // Pretraining bedrock anchor.
  label(g, 'Pretraining Bedrock', 1350, 185, 32, mix(0.65, 1, bed), 'left', P.cyan, 700);
  label(g, '预训练地基 原始行为汤', 1350, 232, 24, mix(0.55, 1, soup), 'left', P.lightCyan);
  tile(g, [1350, 265, 420, 10], P.blue, P.cyan, {a: mix(0.5, 1, bed), main: true});

  // Skip-pretraining warning (cross-fades cleanly out when broad soup arrives).
  if (skip > 0.01) {
    crossMark(g, 1372, 344, 15, skip, P.coral);
    label(g, 'Skip pretraining', 1404, 344, 26, skip, 'left', P.coral);
    g.tex(`\\textcolor{${P.coral}}{p_{\\text{base}} \\approx 0} \\;\\Longrightarrow\\; \\textcolor{${P.coral}}{\\text{Capability} = 0}`, 1350, 412, 25, 'formula', {
      align: 'left',
      a: empty,
      write: b.fade('empty', 0.55),
    });
  }

  // Post-training extraction & steering formulation (fades in smoothly after broad).
  if (post > 0.01) {
    label(g, 'Post-Training Steering', 1350, 355, 32, post, 'left', P.gold, 700);
    label(g, '显式抽取与行为引导', 1350, 402, 24, post * 0.92, 'left', P.gloss);
    g.tex(`p_{\\text{post}}(\\textcolor{${P.green}}{y}\\mid x) \\propto p_{\\text{base}}(\\textcolor{${P.cyan}}{y}\\mid x)\\cdot \\textcolor{${P.gold}}{S(x,y)}`, 1350, 478, 24, 'formula', {
      align: 'left',
      a: post,
      write: b.fade('extract', 0.7),
    });

    // Three steered target capability strips.
    const targets = ['Instruction following', 'Helpful dialogue', 'Safe boundaries'];
    targets.forEach((txt, i) => {
      const ty = 556 + i * 64;
      const w = mix(60, 410, clamp(steer * 1.4 - i * 0.18));
      tile(g, [1350, ty, w, 38], P.green, P.cyan, {a: post * 0.85, main: i === 2});
      label(g, txt, 1368, ty + 19, 21, post * steer, 'left', P.bg, 700);
    });
  }

  // Bottom-left caption on the 3D bedrock.
  label(g, 'Primordial soup of latent behaviors', 210, 795, 26, mix(0.35, 1, soup), 'left', P.lightCyan);
}

export function disclosure(g: Stage, b: Clock) {
  const docs = b.fade('docs', 0.45);
  const boom = b.fade('boom', 0.45);
  const divide = travel(b, 'boom', 'rivalry');
  const app = b.fade('appendix', 0.45);
  const hh = b.fade('hh', 0.45);
  const rivalry = b.fade('rivalry', 0.5);
  const secret = b.fade('secret', 0.5);
  const leak = b.fade('leak', 0.45) * fadeOutBefore(b, 'open', 0.45);
  const bard = b.fade('bard', 0.45) * fadeOutBefore(b, 'open', 0.45);
  const open = b.fade('open', 0.5);
  const distill = travel(b, 'open', 'distill');

  // Center chronological inflection curtain: 2022-2023 ChatGPT boundary.
  g.line([960, 140, 960, mix(210, 785, divide)], P.coral, 2.6, mix(0.35, 0.95, boom), false, true, true);
  label(g, '2022–2023', 960, 110, 26, mix(0.55, 1, b.fade('sparse', 0.4)), 'center', P.gold);
  label(g, 'ChatGPT Boom', 960, 822, 24, boom, 'center', P.coral);

  // LEFT SIDE (x = 135..895): Pre-ChatGPT Open Documentation (NO glass, NO fake ruleLines).
  label(g, 'Pre-ChatGPT Open Docs', 150, 148, 34, 1, 'left', P.cyan, 700);
  label(g, '公开标注附录与准则', 150, 192, 22, mix(0.55, 1, docs), 'left', P.gloss);

  // Document 1: Stiennon et al. (2020) Summarization Appendix.
  const a1 = mix(0.45, 1, clamp(0.35 * docs + 0.65 * app));
  framePanel(g, [150, 238, 348, 498], P.blue, P.cyan, a1, true);
  label(g, '2020', 178, 282, 22, a1, 'left', P.lightCyan);
  label(g, 'Stiennon et al.', 178, 326, 30, a1, 'left', P.white, 700);
  label(g, 'Summarization Appendix', 178, 366, 22, a1 * 0.9, 'left', P.gloss);
  g.line([178, 396, 470, 396], P.axis, 1.2, a1 * 0.6);

  // Concrete rubric axes from Stiennon et al. appendix (replacing placeholder lines!).
  const stiennonAxes = [
    ['Accuracy', 0.88, P.cyan],
    ['Coverage', 0.74, P.lightCyan],
    ['Coherence', 0.81, P.green],
    ['1–7 Likert Rubric', 0.92, P.gold],
  ] as const;
  stiennonAxes.forEach(([name, frac, col], idx) => {
    const ry = 432 + idx * 70;
    label(g, name, 178, ry, 20, a1 * 0.92, 'left', P.white);
    tile(g, [178, ry + 18, 280 * frac, 14], P.blue, col, {a: a1 * 0.88, main: false});
  });

  // Document 2: Anthropic (2022) HH Paper.
  const a2 = mix(0.42, 1, clamp(0.35 * docs + 0.65 * hh));
  framePanel(g, [534, 238, 348, 498], P.blue, P.green, a2, true);
  label(g, '2022', 562, 282, 22, a2, 'left', P.green);
  label(g, 'Anthropic', 562, 326, 30, a2, 'left', P.white, 700);
  label(g, 'HH Paper', 562, 366, 22, a2 * 0.9, 'left', P.gloss);
  g.line([562, 396, 854, 396], P.axis, 1.2, a2 * 0.6);

  const hhItems = [
    ['Helpful', 'Pairwise preference', P.cyan],
    ['Harmless', 'Red-team refusal', P.green],
    ['Rater UI', 'Public split logs', P.lightCyan],
  ] as const;
  hhItems.forEach(([k, v, col], idx) => {
    const ry = 440 + idx * 92;
    tile(g, [562, ry - 14, 8, 52], col, col, {a: a2, main: false});
    label(g, k, 586, ry, 23, a2, 'left', col, 700);
    label(g, v, 586, ry + 32, 20, a2 * 0.85, 'left', P.gloss);
  });

  // RIGHT SIDE (x = 1025..1790): Commercial Trade Secret + Open Distillation Bypass.
  label(g, 'Commercial Rivalry', 1030, 148, 34, mix(0.4, 1, rivalry), 'left', P.coral, 700);
  label(g, '商业绝密与开源蒸馏', 1030, 192, 22, mix(0.4, 1, rivalry), 'left', P.gloss);

  // Upper-right: Trade Secret Vault.
  const vaultA = mix(0.35, 1, rivalry);
  framePanel(g, [1030, 238, 745, 224], P.coral, P.orange, vaultA, true);
  // Crisp geometric lock shackle & body.
  const lockDrop = mix(0, 14, travel(b, 'rivalry', 'secret'));
  g.path(
    [
      [1100, 342],
      [1100, 300 + lockDrop],
      [1116, 282 + lockDrop],
      [1156, 282 + lockDrop],
      [1172, 300 + lockDrop],
      [1172, 342],
    ],
    P.gloss,
    4.5,
    vaultA,
  );
  tile(g, [1082, 342, 108, 74], P.coral, P.orange, {a: vaultA * 0.92, main: false});
  g.dot(1136, 376, 8, P.bg, vaultA);
  g.line([1136, 382, 1136, 398], P.bg, 3.5, vaultA);

  label(g, 'Frontier Human Data = Trade Secret', 1226, 314, 28, mix(0.5, 1, secret), 'left', P.white, 700);
  label(g, 'Intense, messy, and strictly private', 1226, 360, 22, mix(0.4, 1, secret), 'left', P.gloss);
  tile(g, [1226, 396, 510, 28], P.coral, P.orange, {a: secret * 0.72, main: false});
  mono(g, '[ REDACTED FRONTIER MIX ]', 1481, 410, 20, secret, 'center', P.bg);

  // Lower-right Phase A (leak..open): 2023 Scale AI Memo (GPT-4 vs Google Bard).
  if (leak > 0.01) {
    framePanel(g, [1030, 500, 745, 236], P.gold, P.coral, leak, false);
    label(g, 'Leaked Scale AI Memo (2023)', 1062, 548, 26, leak, 'left', P.gold, 700);
    label(g, 'Reverse-engineering why GPT-4 crushed Bard', 1062, 588, 21, bard, 'left', P.gloss);
    // Crisp visual contrast bars.
    label(g, 'GPT-4', 1062, 646, 23, bard, 'left', P.cyan, 700);
    tile(g, [1190, 632, 520, 28], P.blue, P.cyan, {a: bard * 0.92, main: false});
    label(g, 'Bard', 1062, 696, 23, bard, 'left', P.coral, 700);
    tile(g, [1190, 682, 235, 28], P.coral, P.orange, {a: bard * 0.85, main: false});
  }

  // Lower-right Phase B (open..distill): Open-Source Teacher Distillation Bridge.
  if (open > 0.01) {
    framePanel(g, [1030, 500, 745, 236], P.purple, P.gold, open, true);
    label(g, 'Open-Source Recipe: Teacher Distillation', 1062, 546, 25, open, 'left', P.purple, 700);

    // Teacher node -> zoomRibbon -> Distilled (x, y) tiles.
    tile(g, [1062, 594, 186, 102], P.purple, P.magenta, {a: open * 0.92, main: false});
    label(g, 'Strong', 1155, 628, 22, open, 'center', P.white, 700);
    label(g, 'Teacher', 1155, 660, 22, open, 'center', P.white, 700);

    // Curved distillation trajectories + 1 glowing golden hero bead.
    const bx0 = 1258;
    const bx1 = 1525;
    g.bezier([bx0, 622], [1345, 592], [1435, 592], [bx1, 616], P.gold, {st: 2.6, a: open * 0.9, arrow: true});
    g.bezier([bx0, 646], [1345, 646], [1435, 646], [bx1, 646], P.purple, {st: 2.6, a: open * 0.85, arrow: true});
    g.bezier([bx0, 670], [1345, 698], [1435, 698], [bx1, 676], P.cyan, {st: 2.6, a: open * 0.85, arrow: true});

    const beadX = mix(bx0 + 10, bx1 - 12, distill);
    g.dot(beadX, 646, 7.5, P.gold, open, false, 7);

    // Concrete distilled (x, y) output tiles.
    for (let i = 0; i < 3; i++) {
      const ty = 594 + i * 36;
      tile(g, [1542, ty, 202, 28], P.blue, P.cyan, {a: open * 0.9, main: false});
      mono(g, `(x_${i + 1}, y_${i + 1})`, 1643, ty + 14, 20, open, 'center', P.white);
    }
  }
}

export function blueprint(g: Stage, b: Clock) {
  const leverage = travel(b, 'leverage', 'pipeline');
  const pipeline = b.fade('pipeline', 0.45);
  const sft = b.fade('sft', 0.45);
  const ref = b.fade('reference', 0.45);
  const tokens = b.fade('tokens', 0.45);
  const rlhf = b.fade('rlhf', 0.45);
  const compare = b.fade('compare', 0.45);
  const align = b.fade('align', 0.45);
  const acts = b.fade('acts', 0.5);

  // LEFT ENGINE (x = 150..880, y = 135..510): 1. SFT (Supervised Fine-Tuning).
  const sftA = mix(0.52, 1, sft);
  framePanel(g, [150, 140, 730, 368], P.blue, P.cyan, sftA, true);
  label(g, '1. SFT', 186, 194, 42, sftA, 'left', P.cyan, 700);
  label(g, '监督微调 Supervised Fine-Tuning', 352, 196, 23, sftA * 0.88, 'left', P.gloss);

  // Concrete next-token demonstration chips.
  const seq = [
    ['x', P.blue, P.cyan],
    ['y₁', P.green, P.cyan],
    ['y₂', P.green, P.cyan],
    ['y₃', P.green, P.cyan],
    ['y₄', P.green, P.cyan],
  ] as const;
  seq.forEach(([tok, c1, c2], i) => {
    const tx = 186 + i * 130;
    const chipA = mix(0.4, 1, ref);
    tile(g, [tx, 250, 108, 62], c1, c2, {a: chipA * 0.9, main: i === 0 || i === 4});
    mathLabel(g, tok, tx + 54, 281, 30, chipA, 'center', P.white);
    if (i < seq.length - 1) {
      g.line([tx + 112, 281, tx + 126, 281], P.gloss, 2, chipA * 0.75, true);
    }
  });

  // Smooth sliding next-token loss cursor + 1 glowing gold bead.
  const scan = travel(b, 'tokens', 'rlhf');
  const activeX = mix(370, 760, scan);
  g.line([activeX - 48, 330, activeX + 48, 330], P.gold, 3.5, tokens);
  g.dot(activeX, 330, 6.5, P.gold, tokens, false, 7);

  // Complete color-coded SFT next-token cross-entropy formula via g.tex.
  g.tex(`\\mathcal{L}_{\\text{SFT}}(\\theta) = -\\sum_{t} \\log p_{\\theta}(\\textcolor{${P.green}}{y_{t}} \\mid \\textcolor{${P.cyan}}{x}, y_{<t})`, 515, 432, 27, 'formula', {
    align: 'center',
    a: mix(0.35, 1, tokens),
    write: b.fade('reference', 0.75),
  });

  // Center pipeline handoff arrow.
  g.bezier([894, 324], [940, 324], [980, 324], [1024, 324], P.white, {
    st: 3,
    a: pipeline,
    arrow: true,
  });

  // RIGHT ENGINE (x = 1040..1770, y = 140..508): 2. RLHF (Preference Comparison).
  const rlA = mix(0.45, 1, rlhf);
  framePanel(g, [1040, 140, 730, 368], P.purple, P.pink, rlA, true);
  label(g, '2. RLHF', 1076, 194, 42, rlA, 'left', P.purple, 700);
  label(g, '偏好对齐 Preference Alignment', 1272, 196, 23, rlA * 0.88, 'left', P.gloss);

  // Prompt x forking cleanly into candidate A (preferred) vs candidate B (rejected).
  tile(g, [1076, 276, 82, 58], P.blue, P.cyan, {a: rlA * 0.88, main: false});
  mathLabel(g, 'x', 1117, 305, 30, rlA, 'center', P.white);

  const compA = mix(0.35, 1, compare);
  g.bezier([1162, 296], [1225, 296], [1235, 266], [1302, 266], P.green, {st: 3, a: compA, arrow: true});
  g.bezier([1162, 314], [1225, 314], [1235, 346], [1302, 346], P.purple, {st: 3, a: compA, arrow: true});

  tile(g, [1316, 240, 336, 50], P.green, P.cyan, {a: compA * 0.9, main: false});
  label(g, 'Candidate A  (preferred)', 1336, 265, 21, compA, 'left', P.bg, 700);
  checkMark(g, 1694, 265, 15, align, P.gold);

  tile(g, [1316, 320, 336, 50], P.purple, P.magenta, {a: compA * 0.62, main: false});
  label(g, 'Candidate B  (rejected)', 1336, 345, 21, compA * 0.88, 'left', P.white);

  bracket(g, 1304, 230, 424, 70, P.gold, align);

  g.tex(`\\textcolor{${P.green}}{y_{w}} \\succ \\textcolor{${P.purple}}{y_{l}} \\;\\Longrightarrow\\; \\nabla_{\\theta} J(\\pi_{\\theta})`, 1405, 432, 29, 'formula', {
    align: 'center',
    a: compA,
    write: b.fade('rlhf', 0.75),
  });

  // LOWER STAGE (y = 575..835): Precision Off-Center Data-vs-Algorithm Fulcrum Lever.
  const pivotX = 1290;
  const pivotY = 720;
  const tilt = mix(0, -0.056, leverage);
  const beamY = (x: number) => pivotY + (x - pivotX) * tilt;

  // Fulcrum triangle & base line.
  const triPts: Point[] = [
    [pivotX - 42, 790],
    [pivotX, pivotY + 6],
    [pivotX + 42, 790],
  ];
  g.poly(triPts, {fill: P.axis, line: P.white, st: 2, a: 0.9, fillAlpha: 0.32, main: false});
  g.path([...triPts, triPts[0]], P.white, 2.2, 0.9, true);
  g.line([230, beamY(230), 1690, beamY(1690)], P.gold, 4.2, 0.95, false, true);
  g.dot(pivotX, pivotY, 8, P.gold, 1);

  // Heavy Data Leverage block on long left arm.
  const dataY = beamY(380);
  tile(g, [260, dataY - 64, 260, 56], P.gold, P.orange, {a: 0.94, main: true});
  label(g, 'Data Leverage', 390, dataY - 36, 25, 1, 'center', P.bg, 700);
  label(g, '核心杠杆在数据', 390, dataY + 34, 23, mix(0.45, 1, leverage), 'center', P.gold);

  // Compact Algorithm block on short right arm.
  const algY = beamY(1560);
  tile(g, [1460, algY - 50, 200, 44], P.blue, P.cyan, {a: 0.85, main: true});
  label(g, 'Algorithm', 1560, algY - 28, 23, 0.95, 'center', P.white, 700);

  // Golden spotlight bracket on SFT Data when speaker shifts focus to SFT data.
  bracket(g, 130, 122, 770, 404, P.gold, acts);
  label(g, 'Spotlight: SFT Data', 515, 558, 26, acts, 'center', P.gold, 700);
}
