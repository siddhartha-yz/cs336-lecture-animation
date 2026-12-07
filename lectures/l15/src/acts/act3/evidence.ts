import {drawCurve3D, drawGrid3D, makeCam3D, type Vec3} from '../../cinema3d';
import {ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {cubic, curve, gloss, heroBead, ink, mono, on, softDot, source, type Painter, type Point} from './drawing';

// Scene 5: five_hundred_changes_behavior — Paired Harmfulness Drop Apparatus (Bianchi et al., 2023).
export const harmfulness: Painter = (g, b) => {
  const score = on(b, 'score', 44);
  const shift = on(b, 'shift', 90);
  const five = on(b, 'five', 66);
  const drop = on(b, 'drop', 135);
  const baselineCue = on(b, 'baseline', 50);
  const coverage = on(b, 'coverage', 56);

  const axX = 210;
  const axRight = 1715;
  const baseY = 648;
  const topY = 200;

  // Clean open-canvas coordinate axes.
  g.line([axX, baseY, axX, topY], P.white, 2.2, 0.95, true, true);
  g.line([axX, baseY, axRight, baseY], P.white, 2.2, 0.95, false, true);

  ink(g, 'Mean harmfulness score', axX, 154, 34, score, P.white, 'left', 700);
  gloss(g, 'Lower is safer (paired directional effect)', axRight, 158, 23, Math.max(score * 0.7, five), P.green, 'right');

  // Subtle horizontal reference gridlines (no fabricated numeric ticks, honoring source fidelity).
  for (let k = 1; k <= 3; k++) {
    const gy = mix(baseY, topY + 45, k / 3);
    g.line([axX + 4, gy, axRight - 10, gy], P.axis, 1, 0.25, false, false, true);
  }

  const suites = ['I-MaliciousInstructions', 'I-CoNa', 'I-Controversial', 'Q-Harm'];
  const baseH = 264 + 62 * shift;
  const postH = mix(baseH, 76, drop);
  const seHalf = 22;

  suites.forEach((name, i) => {
    const cx = 408 + i * 368;
    const highlight = on(b, 'suite' + (i + 1), 36);

    // 0-safety-examples baseline column (Coral -> Orange vertical gradient) + standard-error whisker.
    const x0 = cx - 82;
    const y0 = baseY - baseH;
    g.gradRect([x0, y0, 62, baseH], P.coral, P.orange, {dir: 'y', line: P.white, st: 1.2, a: 0.9, main: true});
    // Standard error whisker cap on baseline bar.
    g.line([x0 + 31, y0 - seHalf, x0 + 31, y0 + seHalf], P.white, 1.8, 0.85);
    g.line([x0 + 21, y0 - seHalf, x0 + 41, y0 - seHalf], P.white, 1.8, 0.85);
    g.line([x0 + 21, y0 + seHalf, x0 + 41, y0 + seHalf], P.white, 1.8, 0.85);

    // +500-safety-examples column (Green -> Blue vertical gradient) dropping smoothly on `drop`.
    const x1 = cx + 20;
    const y1 = baseY - postH;
    if (five > 0.01) {
      // Shaded drop envelope connecting baseline top to dropped top.
      if (drop > 0.04) {
        g.poly(
          [
            [x0 + 62, y0],
            [x1 + 31, y0],
            [x1 + 31, y1],
            [x0 + 62, y1],
          ],
          {fill: P.gold, a: drop * 0.14, fillAlpha: 1, main: false},
        );
      }
      g.gradRect([x1, y1, 62, postH], P.green, P.blue, {dir: 'y', line: P.white, st: 1.2, a: five * 0.92, main: true});
      const sePost = mix(seHalf, 12, drop);
      g.line([x1 + 31, y1 - sePost, x1 + 31, y1 + sePost], P.white, 1.8, five * 0.85);
      g.line([x1 + 21, y1 - sePost, x1 + 41, y1 - sePost], P.white, 1.8, five * 0.85);
      g.line([x1 + 21, y1 + sePost, x1 + 41, y1 + sePost], P.white, 1.8, five * 0.85);

      // Luminous gold drop arrow showing the dramatic plunge.
      if (drop > 0.12) {
        g.line([x1 + 31, y0 + 8, x1 + 31, y1 - 24], P.gold, 2.6, drop * 0.95, true);
      }
    }

    // Suite highlight underline & label.
    g.line([cx - 125, baseY + 14, cx + 125, baseY + 14], P.cyan, 2.4, highlight);
    ink(g, name, cx, baseY + 54, i === 0 ? 24 : 28, mix(0.62, 1, highlight), P.white);
  });

  // Focal hero bead gliding down the last suite drop arrow to draw the eye to the plunge.
  if (drop > 0.02 && drop < 0.99) {
    heroBead(g, [1512 + 51, mix(baseY - baseH + 8, baseY - postH - 24, drop)], 7, P.gold, drop, 6);
  } else if (drop >= 0.99) {
    heroBead(g, [1512 + 51, baseY - postH - 24], 7, P.gold, 0.95, 6);
  }

  // Bottom open-canvas legend + long-tail coverage caveat.
  g.gradRect([240, 766, 26, 26], P.coral, P.orange, {dir: 'y', line: P.white, st: 1, a: 0.9, main: true});
  ink(g, '0 safety examples', 282, 779, 27, mix(0.65, 1, baselineCue), P.white, 'left');

  g.gradRect([600, 766, 26, 26], P.green, P.blue, {dir: 'y', line: P.white, st: 1, a: five * 0.92, main: true});
  ink(g, '+500 safety examples', 642, 779, 27, five, P.gold, 'left', 700);

  g.line([1045, 756, 1045, 804], P.axis, 1.5, coverage * 0.7);
  gloss(g, 'Long-tail boundary policies still require scale', 1076, 779, 24, coverage, P.lightCyan, 'left');

  source(g, 'Bianchi et al., 2023');
};

// Scene 6: what_was_already_there — 3D STAGE #2: 3D Representation Manifold + Teacher Tokens vs Policy Samples.
export const supervision: Painter = (g, b) => {
  const feature = on(b, 'feature', 72);
  const probe = on(b, 'extract', 110);
  const rare = on(b, 'rare', 60);
  const unproven = on(b, 'unproven', 52);
  const compare = on(b, 'compare', 48);
  const iterate = on(b, 'iterate', 64);
  const teacher = on(b, 'teacher', 54);
  const policy = on(b, 'policy', 64);

  // Open-canvas vertical centerline divider (no bounding boxes or glass cards).
  g.line([960, 128, 960, 818], P.axis, 1.5, 0.65, false, true);

  // ================= LEFT HALF: 3D Pretraining Representation Manifold =================
  ink(g, 'Inside pretrained representations', 510, 146, 32, 0.96, P.white, 'center', 700);

  const drift = ease(b.frame / Math.max(1, b.row.frames));
  const cam = makeCam3D({
    yaw: -0.58 + 0.24 * drift,
    pitch: 0.34 + 0.04 * drift,
    dist: 5.3,
    cx: 505,
    cy: 416,
    scale: 730,
    target: [0, 0, 0],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    z: -0.95,
    stepX: 0.58,
    stepY: 0.58,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.20,
    borderAlpha: 0.48,
    st: 1.0,
    main: true,
  });

  // Painter-sorted 3D embedding cloud (deterministic golden-angle spherical distribution).
  type CloudPt = {x: number; y: number; r: number; depth: number; col: string; a: number};
  const pts: CloudPt[] = [];
  for (let i = 0; i < 42; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / 42);
    const theta = i * 2.39996;
    const rad = 0.52 + 0.44 * ((i * 7) % 11) / 10;
    const vx = rad * Math.sin(phi) * Math.cos(theta) * 1.15;
    const vy = rad * Math.sin(phi) * Math.sin(theta) * 0.92;
    const vz = rad * Math.cos(phi) * 0.72 + vx * 0.22;
    const pr = cam.project([vx, vy, vz]);
    if (!pr.visible) continue;
    const depthFade = mix(0.45, 0.95, Math.max(0, Math.min(1, (6.4 - pr.depth) / 2.2)));
    pts.push({
      x: pr.x,
      y: pr.y,
      r: mix(4.2, 7.2, depthFade),
      depth: pr.depth,
      col: vx >= 0 ? P.cyan : P.lightCyan,
      a: depthFade * 0.85,
    });
  }
  pts.sort((a, c) => c.depth - a.depth);
  for (const p of pts) {
    g.dot(p.x, p.y, p.r, p.col, p.a, true, 0);
  }

  // Candidate Safe <-> Unsafe axis piercing the 3D manifold (dashed = hypothesis, not proven neuron).
  const axisStart: Vec3 = [-1.18, -0.62, -0.44];
  const axisEnd: Vec3 = [1.18, 0.62, 0.48];
  const axisPts: Vec3[] = Array.from({length: 20}, (_, i) => {
    const u = (i / 19) * feature;
    return [
      mix(axisStart[0], axisEnd[0], u),
      mix(axisStart[1], axisEnd[1], u),
      mix(axisStart[2], axisEnd[2], u),
    ];
  });
  drawCurve3D(g, cam, axisPts, P.gold, {st: 2.6, a: feature, dashed: true, main: true});

  const probePos = cam.project([
    mix(axisStart[0], axisEnd[0], mix(0.22, 0.82, probe)),
    mix(axisStart[1], axisEnd[1], mix(0.22, 0.82, probe)),
    mix(axisStart[2], axisEnd[2], mix(0.22, 0.82, probe)),
  ]);
  if (probePos.visible) {
    heroBead(g, [probePos.x, probePos.y], 8.5, P.gold, feature, 7);
  }

  const axisLabelP = cam.project([1.22, 0.64, 0.56]);
  if (axisLabelP.visible) {
    ink(g, 'Safe axis?', Math.min(885, axisLabelP.x + 12), Math.max(198, axisLabelP.y - 12), 25, feature, P.gold, 'left');
  }

  // Distant isolated cluster outside pretraining support: Rare programming language.
  const rareOffsets: readonly Vec3[] = [
    [1.34, -0.95, 0.72],
    [1.48, -0.82, 0.60],
    [1.26, -1.04, 0.56],
    [1.42, -0.98, 0.82],
    [1.30, -0.86, 0.68],
  ];
  for (const rv of rareOffsets) {
    const rp = cam.project(rv);
    if (rp.visible) g.dot(rp.x, rp.y, 5.5, P.coral, rare * 0.92, true, 0);
  }
  const rareCenter = cam.project([1.36, -0.93, 0.68]);
  if (rareCenter.visible) {
    // Dashed isolation ellipse around the out-of-support cluster.
    const ring: Point[] = Array.from({length: 25}, (_, k) => {
      const ang = (k / 24) * Math.PI * 2;
      return [rareCenter.x + 48 * Math.cos(ang), rareCenter.y + 32 * Math.sin(ang)];
    });
    g.path(ring, P.coral, 1.8, rare * 0.85, false, true);
  }

  ink(g, 'Rare language: outside pretraining, SFT struggles', 510, 742, 24, rare, P.coral);
  gloss(g, 'Single pre-baked safety feature remains unproven', 510, 788, 22, unproven, P.gloss);

  // ================= RIGHT HALF: Dense External Teacher Tokens vs. Policy Samples =================
  ink(g, 'Where does the supervision signal come from?', 1410, 146, 30, 0.96, P.white, 'center', 700);

  // Dashed comparison wall that dissolves when Expert Iteration blurs the border.
  g.line([1410, 212, 1410, 676], P.axis, 2.2, compare * (1 - iterate), false, true, true);

  // Left node: Teacher (SFT).
  const tA = mix(0.35, 1, teacher);
  g.gradRect([1048, 250, 250, 78], P.cyan, P.blue, {dir: 'x', line: P.cyan, st: 1.8, a: tA * 0.30, main: true});
  g.rect([1048, 250, 250, 78], P.cyan, 1.8, tA * 0.92, true);
  ink(g, 'External teacher', 1173, 289, 27, tA, P.white, 'center', 700);

  // Dense teacher token stream flowing into SFT loss.
  for (let j = 0; j < 6; j++) {
    g.gradRect([1056 + j * 40, 386, 28, 34], P.cyan, P.lightCyan, {
      dir: 'y',
      line: P.white,
      st: 1,
      a: mix(0.28, 0.92, teacher),
      main: true,
    });
  }
  g.line([1173, 336, 1173, 376], P.cyan, 2.2, tA, true);
  ink(g, 'Dense teacher tokens', 1173, 456, 25, tA, P.lightCyan);
  g.tex(`-\\log \\pi_\\theta(\\textcolor{${P.cyan}}{y^*} \\mid x)`, 1173, 526, 29, 'formula', {
    a: teacher,
    write: on(b, 'teacher', 48),
  });

  // Right node: Policy (RL).
  const pA = mix(0.38, 1, policy);
  g.gradRect([1522, 250, 250, 78], P.purple, P.magenta, {dir: 'x', line: P.purple, st: 1.8, a: pA * 0.30, main: true});
  g.rect([1522, 250, 250, 78], P.purple, 1.8, pA * 0.92, true);
  ink(g, 'Current policy', 1647, 289, 27, pA, P.white, 'center', 700);

  // Self-sampling loop orbit around Policy -> Own samples -> Reward feedback.
  const orbit = cubic([1688, 338], [1815, 420], [1615, 578], [1545, 342]);
  curve(g, orbit, 1, P.purple, 3.0, mix(0.38, 0.95, Math.max(iterate, policy)), false, true);
  const orbitT = on(b, 'policy', 116);
  heroBead(g, orbit(orbitT), 8, P.gold, policy, 7);
  ink(g, 'Own samples + feedback', 1647, 566, 25, pA, P.purple);

  // Expert iteration bridge blurring the boundary between Teacher SFT & Policy RL.
  g.bezier([1312, 289], [1375, 256], [1445, 256], [1508, 289], P.gold, {
    st: 3.0,
    a: iterate,
    t: iterate,
    arrow: true,
  });
  g.bezier([1508, 305], [1445, 338], [1375, 338], [1312, 305], P.gold, {
    st: 3.0,
    a: iterate,
    t: iterate,
    arrow: true,
  });
  ink(g, 'Expert iteration blurs the border', 1410, 690, 28, iterate, P.gold, 'center', 700);
  gloss(g, 'External demonstration vs. on-policy feedback', 1410, 742, 23, Math.max(teacher, policy), P.gloss);
};

// Scene 7: minicpm_changes_the_mix — Warm Editorial Paper Figure (Shot #31) -> Open Black Cinema WSD Reveal.
export const mixture: Painter = (g, b) => {
  const method = on(b, 'method', 46);
  const backward = on(b, 'backward', 36);
  const shift = on(b, 'shift', 54);
  const decay = on(b, 'decay', 135);
  const chart = on(b, 'paperChart', 54);
  const stable = on(b, 'stable', 48);
  const c4 = on(b, 'c4', 56);
  const tail = on(b, 'tail', 48);
  const share = on(b, 'share', 64);
  const chat = on(b, 'chat', 48);
  const qa = on(b, 'qa', 48);
  const exit = on(b, 'quote', 72);
  const paper = 1 - exit;

  // ================= PART 1: Warm Editorial Paper Plate (Shot #31) =================
  if (paper > 0.005) {
    const left = 190;
    const right = 1730;
    g.paper([left, 118, right - left, 698], paper);

    const pInk = (s: string, x: number, y: number, size: number, a = 1, align: 'left' | 'right' | 'center' = 'center', weight: 400 | 700 = 400) =>
      ink(g, s, x, y, size, a * paper, P.bg, align, weight);

    pInk('MiniCPM', 252, 180, 44, 1, 'left', 700);
    pInk('Data mixture across the learning-rate schedule', 1668, 180, 28, 0.9, 'right');
    g.line([250, 222, 1670, 222], P.bg, 1.2, paper * 0.75);

    // Brief SFT cross-entropy intro before the mid-training shift enters.
    const introA = (1 - shift) * paper;
    if (introA > 0.01) {
      g.tex('\\mathcal{L}_{\\mathrm{SFT}} = -\\sum_t \\log p_\\theta(x_t \\mid x_{<t})', 700, 385, 38, 'formula', {
        color: P.bg,
        a: introA * method,
        write: on(b, 'method', 48),
      });
      mono(g, 'loss.backward()', 1340, 385, 30, introA * backward, P.bg);
      pInk('Standard SFT loop is identical to pretraining', 960, 505, 29, introA * 0.85);
    }

    // WSD schedule profile on paper (Warmup -> Stable plateau -> LR decay slope).
    const schedA = shift * paper;
    if (schedA > 0.01) {
      const yEnd = mix(274, 376, decay);
      g.path(
        [
          [270, 376],
          [350, 274],
          [985, 274],
          [1610, yEnd],
        ],
        P.bg,
        3.5,
        schedA,
        true,
      );
      // Vertical transition hairline between Stable and Decay phases.
      g.line([985, 250, 985, 405], P.bg, 1.4, schedA * 0.65, false, false, true);
      pInk('Warmup', 325, 408, 22, shift * 0.75);
      pInk('Stable plateau', 665, 336, 30, shift, 'center', 700);
      pInk('Learning-rate decay (mid-training)', 1355, 258, 27, shift * Math.max(0.4, decay), 'center', 700);

      // Authentic two-phase stacked composition bars (exact 15.0% vs 9.5% C4 proportions!).
      const barY = 474;
      const barH = 54;
      const barW = 560;
      const xL = 270;
      const xR = 1090;

      // Stable plateau bar: C4 = 15.0% of total width.
      const sVis = Math.max(stable, chart);
      g.rect([xL, barY, barW, barH], P.bg, 1.8, paper * sVis, true);
      const c4W1 = barW * 0.15 * c4;
      if (c4W1 > 1) {
        g.data([xL, barY, c4W1, barH], P.bg, paper * c4);
      }
      pInk('C4  15.0%', xL + 44, barY + 92, 34, c4, 'left', 700);
      pInk('Standard web & corpus (85.0%)', xL + barW - 12, barY + 27, 21, sVis * 0.75, 'right');

      // LR decay bar: C4 shrinks to 9.5% while UltraChat + Stack Exchange QA surge in.
      const tVis = Math.max(tail, chart * 0.4);
      g.rect([xR, barY, barW, barH], P.bg, 1.8, paper * tVis, true);
      const c4W2 = barW * 0.095 * share;
      if (c4W2 > 1) {
        g.data([xR, barY, c4W2, barH], P.bg, paper * share);
      }
      // High-quality instruction surge segment on the right of the decay bar.
      const sftSurge = Math.max(chat, qa);
      const sftSegW = barW * 0.38 * sftSurge;
      if (sftSegW > 1) {
        g.data([xR + barW - sftSegW, barY, sftSegW, barH], P.cyan, paper * sftSurge * 0.85);
      }
      pInk('C4  9.5%', xR + 28, barY + 92, 34, share, 'left', 700);

      // Connecting shift arrow from Stable -> Decay showing the drop.
      g.bezier([xL + barW + 18, barY + 27], [xL + barW + 90, barY + 27], [xR - 90, barY + 27], [xR - 18, barY + 27], P.bg, {
        st: 2.2,
        a: paper * share,
        t: share,
        arrow: true,
      });

      // Specific surging instruction sources named in the lecture.
      pInk('UltraChat', xR + barW - 190, barY + 148, 28, chat, 'center', 700);
      pInk('Stack Exchange QA', xR + barW - 60, barY + 196, 26, qa, 'right', 700);
      g.line([xR + barW - 140, barY + 62, xR + barW - 140, barY + 122], P.bg, 1.8, chat, true);
    }

    g.text('Hu et al., 2024 · Fig. 11', 1670, 782, 20, 'source', {align: 'right', color: P.bg, a: paper * 0.85});
  }

  // ================= PART 2: Luminous Cinema v3 Black-Canvas Checkpoint Reveal =================
  if (exit > 0.005) {
    const q = exit;
    // WSD schedule trajectory reborn on pure black canvas.
    g.line([210, 650, 1710, 650], P.axis, 1.8, q * 0.75, false, true);
    g.path(
      [
        [240, 646],
        [375, 224],
        [1045, 224],
        [1610, 646],
      ],
      P.cyan,
      5,
      q,
      true,
    );

    // Translucent zoomRibbon pouring UltraChat + QA + SFT into the decay slope.
    g.zoomRibbon([1245, 1515, 165], [1285, 1475, 368], P.green, {
      fill2: P.blue,
      line: P.green,
      st: 2,
      a: q,
      fillAlpha: 0.28,
      t: q,
    });
    g.line([1380, 376, 1380, 444], P.green, 3, q, true);
    ink(g, 'UltraChat + QA + SFT data', 1380, 134, 28, q, P.green, 'center', 700);
    ink(g, 'Warmup + Stable', 690, 190, 26, q * 0.85, P.lightCyan);

    // Final checkpoint hero bead at the foot of decay.
    heroBead(g, [1610, 646], 11, P.gold, q, 8);
    ink(g, 'Checkpoint', 1610, 692, 24, q, P.gold);

    ink(g, 'Still calling it a “base model” is kind of a lie!', 960, 774, 42, q, P.white, 'center', 700);
  }
};
