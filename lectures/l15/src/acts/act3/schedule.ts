import {drawAxes3D, drawCurve3D, drawGrid3D, drawSurface3D, makeCam3D, type Vec3} from '../../cinema3d';
import {ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {cubic, curve, gloss, heroBead, ink, on, softDot, type Painter, type Point} from './drawing';

// Scene 10: why_quality_arrives_late — 3D STAGE #3: 3D WSD Learning-Rate Annealing & Quality-Landing Stage.
export const lateQuality: Painter = (g, b) => {
  const sched = on(b, 'schedule', 46);
  const decay = on(b, 'decay', 110);
  const finite = on(b, 'finite', 60);
  const drain = on(b, 'drain', 220);
  const deploy = on(b, 'deploy', 92);
  const low = on(b, 'low', 80);
  const land = on(b, 'land', 115);

  // Silky slow 3D camera orbit over the WSD learning-rate & data-purity trajectory.
  const drift = ease(b.frame / Math.max(1, b.row.frames));
  const cam = makeCam3D({
    yaw: -0.34 + 0.12 * drift,
    pitch: 0.32 + 0.04 * drift,
    dist: 4.85,
    cx: 930,
    cy: 418,
    scale: 1240,
    target: [1.75, 0.62, 0.52],
  });

  drawGrid3D(g, cam, {
    xRange: [0, 3.6],
    yRange: [0, 1.3],
    z: 0,
    stepX: 0.72,
    stepY: 0.325,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.24,
    borderAlpha: 0.58,
    st: 1.1,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [0, 3.6],
    yRange: [0, 1.3],
    zRange: [0, 1.35],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.white,
    a: 0.90,
    st: 2.2,
    main: true,
  });

  // WSD learning-rate profile eta(x) and data purity shift y(x).
  const wsdEta = (x: number) => {
    if (x < 0.42) return mix(0.08, 1.15, x / 0.42);
    if (x < 2.50) return 1.15;
    return mix(1.15, 0.06, ease((x - 2.50) / (3.55 - 2.50)));
  };
  const wsdPurity = (x: number) => {
    if (x < 2.50) return 0.24;
    return mix(0.24, 1.12, ease((x - 2.50) / (3.55 - 2.50)));
  };

  // Translucent 3D WSD curtain surface under the stable trunk (Cyan/Blue).
  drawSurface3D(
    g,
    cam,
    (u, v) => [u, wsdPurity(u), v * wsdEta(u)],
    [0.02, 2.50],
    [0, 1],
    {
      nu: 14,
      nv: 6,
      color: P.cyan,
      color2: P.blue,
      wireColor: P.lightCyan,
      wireSt: 0.45,
      a: 0.30 * sched,
      shadeStrength: 0.40,
      yMaxScreen: 860,
      main: false,
    },
  );

  // Translucent 3D decay-tail curtain curving into high-purity data space (Gold/Green).
  if (decay > 0.01) {
    const xEnd = mix(2.52, 3.55, decay);
    drawSurface3D(
      g,
      cam,
      (u, v) => [u, wsdPurity(u), v * wsdEta(u)],
      [2.50, xEnd],
      [0, 1],
      {
        nu: 10,
        nv: 6,
        color: P.gold,
        color2: P.green,
        wireColor: P.gold,
        wireSt: 0.55,
        a: 0.42 * decay,
        shadeStrength: 0.42,
        yMaxScreen: 860,
        main: false,
      },
    );
  }

  // Bold 3D trajectory curves (Warmup + Stable in Cyan, Decay annealing tail in Gold).
  const trunkCurve: Vec3[] = Array.from({length: 36}, (_, i) => {
    const x = mix(0.02, 2.50, i / 35);
    return [x, wsdPurity(x), wsdEta(x)];
  });
  drawCurve3D(g, cam, trunkCurve, P.cyan, {st: 4.2, a: sched, main: true});

  const decayCurve: Vec3[] = Array.from({length: 28}, (_, i) => {
    const x = mix(2.50, mix(2.50, 3.55, decay), i / 27);
    return [x, wsdPurity(x), wsdEta(x)];
  });
  drawCurve3D(g, cam, decayCurve, P.gold, {st: 4.5, a: decay, main: true});

  // 3D Axis labels.
  const zTip = cam.project([0, 0, 1.46]);
  const xTip = cam.project([3.68, 0, 0]);
  const yTip = cam.project([0, 1.42, 0]);
  const pWarm = cam.project([0.26, 0.24, 0.72]);
  const pStab = cam.project([1.42, 0.24, 1.24]);
  const pDec = cam.project([2.98, 0.72, 0.92]);

  if (zTip.visible) ink(g, 'Learning rate', Math.max(120, zTip.x - 16), Math.max(96, zTip.y - 16), 27, sched, P.white, 'left', 700);
  if (xTip.visible) ink(g, 'Training tokens', Math.min(1650, xTip.x - 40), Math.min(680, xTip.y + 38), 26, sched, P.gloss);
  if (yTip.visible) ink(g, 'Data purity', yTip.x + 12, yTip.y - 8, 24, Math.max(sched * 0.6, decay), P.green, 'left');
  if (pWarm.visible) gloss(g, 'Warmup', pWarm.x - 56, pWarm.y, 21, sched * 0.85, P.lightCyan, 'right');
  if (pStab.visible) ink(g, 'Stable', pStab.x, pStab.y - 16, 26, sched, P.cyan, 'center', 700);
  if (pDec.visible) ink(g, 'Decay tail', pDec.x - 24, pDec.y - 34, 26, decay, P.gold, 'right', 700);

  // Reason 2: Vertical Deployment beacon right at the end of the decay tail.
  const pLand = cam.project([3.55, 1.12, 0.06]);
  const pBeaconTop = cam.project([3.55, 1.12, 1.15]);
  if (pLand.visible && pBeaconTop.visible) {
    g.line([pLand.x, pLand.y, pBeaconTop.x, pBeaconTop.y], P.green, 2.4, deploy, false, true, true);
    softDot(g, [pLand.x, pLand.y], 8, P.green, deploy, true);
    ink(g, '2. Closest to deployment', Math.min(1820, pBeaconTop.x + 14), Math.max(118, pBeaconTop.y - 14), 25, deploy, P.green, 'right', 700);
  }

  // Reason 3: Gentle low-LR landing hero bead gliding smoothly down the 3D decay curve.
  const landX = mix(2.74, 3.51, land);
  const pHero = cam.project([landX, wsdPurity(landX), wsdEta(landX)]);
  if (pHero.visible) {
    heroBead(g, [pHero.x, pHero.y], 10, P.gold, low, 8);
  }
  g.tex(`\\eta(t) \\downarrow \\;\\Rightarrow\\; \\textcolor{${P.gold}}{\\mathrm{gentle\\;landing}}`, 1810, 268, 28, 'formula', {
    align: 'right',
    a: low,
    write: on(b, 'low', 48),
  });
  gloss(g, '3. Lowest LR amplifies clean signal', 1810, 314, 22, low, P.gloss, 'right');

  // Reason 1: Finite pristine corpus reservoir depleting along the long stable phase (bottom open canvas).
  g.line([170, 706, 1750, 706], P.axis, 1.2, finite * 0.55, false, true);
  ink(g, '1. Finite pristine stock', 180, 756, 26, finite, P.green, 'left', 700);
  gloss(g, 'Wikipedia + curated textbooks', 180, 796, 22, finite, P.gloss, 'left');

  const nCells = 12;
  for (let i = 0; i < nCells; i++) {
    const bx = 560 + i * 54;
    const rem = Math.max(0, Math.min(1, nCells * (1 - drain) - i));
    g.rect([bx, 740, 38, 52], P.green, 1.5, finite * 0.72, true);
    if (rem > 0.01) {
      const fh = 50 * rem;
      g.gradRect([bx + 1, 791 - fh, 36, fh], P.green, P.blue, {
        dir: 'y',
        line: P.green,
        st: 0,
        a: finite * 0.9,
        main: true,
      });
    }
  }
  gloss(g, 'Exhausted early if spent across full trunk', 1245, 766, 23, drain, P.coral, 'left');
};

// Scene 11: ten_tails_one_prefix — 1 Shared Stable Pretraining Trunk -> ~10 Parallel Decay-Mix Ablation Tails.
export const branches: Painter = (g, b) => {
  const trunk = on(b, 'mix', 320);
  const trial = on(b, 'trial', 90);
  const tail = on(b, 'tail', 54);
  const branch = on(b, 'branch', 98);
  const checkpoint = on(b, 'checkpoint', 50);
  const ten = on(b, 'ten', 135);
  const cost = on(b, 'cost', 54);
  const affordable = on(b, 'affordable', 54);
  const scale = on(b, 'scale', 54);

  const startX = 160;
  const joint: Point = [1015, 446];

  // Shared long pretraining trunk rendered as a luminous horizontal compute ribbon.
  ink(g, '1 shared pretraining trunk', 585, 290, 34, 0.96, P.cyan, 'center', 700);
  gloss(g, 'Pay the heavy stable pretraining cost once', 585, 334, 23, Math.max(0.55, cost), P.gloss);

  // Subtle full-trunk baseline rail.
  g.path(
    [
      [startX, 558],
      [275, 446],
      joint,
    ],
    P.axis,
    2,
    0.45,
    true,
    true,
  );
  // Animated growing WSD trunk ribbon.
  const curX = mix(startX, joint[0], trunk);
  const rampEnd = Math.min(curX, 275);
  const rampY = mix(558, 446, (rampEnd - startX) / (275 - startX));
  g.path(
    [
      [startX, 558],
      [rampEnd, rampY],
      ...(curX > 275 ? ([[curX, 446]] as Point[]) : []),
    ],
    P.cyan,
    6,
    0.96,
    true,
  );
  if (curX > 280) {
    g.gradRect([275, 434, curX - 275, 24], P.blue, P.cyan, {
      dir: 'x',
      line: P.cyan,
      st: 1.4,
      a: 0.34,
      main: true,
    });
  }

  // Shared checkpoint hub.
  g.line([joint[0], 170, joint[0], 710], P.axis, 1.4, Math.max(0.28, checkpoint * 0.65), false, true, true);
  softDot(g, joint, 12, P.cyan, 1, true);
  ink(g, 'Shared checkpoint', joint[0] - 24, 536, 27, checkpoint, P.white, 'right', 700);

  // Fan of 10 competing decay-mix ablation branches from the shared checkpoint.
  ink(g, 'Competing decay-mix tails', 1390, 124, 32, tail, P.gold, 'center', 700);
  const branchPalette = [P.gold, P.green, P.lightCyan, P.purple, P.gold, P.cyan, P.green, P.lightCyan, P.purple, P.gold];

  for (let i = 0; i < 10; i++) {
    const endY = 178 + i * 58;
    const p = cubic(joint, [1175, 446], [1320, endY], [1575, endY]);
    curve(g, p, 1, P.axis, 1.4, 0.16 + 0.28 * trial, true, i === 0 || i === 9);
    const t = branch * (i === 4 ? 1 : ten);
    const col = branchPalette[i];
    curve(g, p, t, col, i === 4 ? 3.8 : 2.6, 0.92, false, i === 0 || i === 4 || i === 9);
    if (t > 0.05) {
      if (i === 4) {
        heroBead(g, p(t), 8, P.gold, t, 7);
      } else {
        softDot(g, p(t), 4.8, col, t);
      }
    }
  }

  // Right bracket summarizing ~10 short trials.
  g.path(
    [
      [1605, 178],
      [1625, 178],
      [1625, 700],
      [1605, 700],
    ],
    P.gold,
    2.4,
    ten,
    true,
  );
  ink(g, '~10', 1715, 418, 46, ten, P.gold, 'center', 700);
  gloss(g, 'short trials', 1715, 466, 25, ten, P.white);

  // Bottom cost intuition formula + scale takeaway.
  g.line([170, 742, 1750, 742], P.axis, 1.2, cost * 0.55);
  g.tex(`\\textcolor{${P.cyan}}{1\\;\\mathrm{trunk}} + \\textcolor{${P.gold}}{10 \\times \\mathrm{short\\;decay}} \\;\\ll\\; 10 \\times \\mathrm{full\\;pretrain}`, 720, 804, 30, 'formula', {
    a: Math.max(cost, affordable),
    write: on(b, 'cost', 48),
  });
  gloss(g, 'Test mixes empirically at real model scale', 1485, 804, 24, scale, P.lightCyan, 'center');
};

// Scene 12: ablations_inform_the_front — Closed-Loop Domain Ablation Feedback -> Clean Visual RLHF Handoff (NO signposts, NO glass).
export const feedback: Painter = (g, b) => {
  const backward = on(b, 'backward', 175);
  const guide = on(b, 'guide', 86);
  const ablate = on(b, 'ablate', 84);
  const rank = on(b, 'rank', 92);
  const metrics = on(b, 'metrics', 54);
  const court = on(b, 'court', 52);
  const books = on(b, 'books', 52);
  const fadeOut = ease((b.frame - (b.row.cues.close + 26)) / 42);
  const data = 1 - fadeOut;
  const gate = ease((b.frame - (b.row.cues.close + 72)) / 48);
  const open = on(b, 'enter', 64);

  // ================= PART 1: Closed-Loop Domain Ablation Feedback =================
  if (data > 0.005) {
    // Overhead backward feedback arc from Decay Ablations -> Next-Gen Pretraining Mix.
    const backArc = cubic([1420, 316], [1420, 128], [450, 128], [450, 316]);
    curve(g, backArc, 1, P.axis, 1.5, data * 0.55, true);
    curve(g, backArc, backward, P.gold, 3.8, data, false, true);
    if (backward > 0.04) {
      heroBead(g, backArc(backward), 8.5, P.gold, backward * data, 7);
    }
    // Arrowhead landing on Next-gen Pretraining Mix.
    g.path(
      [
        [440, 298],
        [450, 316],
        [460, 298],
      ],
      P.gold,
      3,
      guide * data,
      true,
    );
    ink(g, 'Decay ablations feed back to next pretraining mix', 935, 134, 29, Math.max(0.4, backward) * data, P.gold, 'center', 700);

    // LEFT: Next-Gen Pretraining Mixture (dynamic stacked composition bar adjusting on `guide`).
    ink(g, 'Next-gen pretraining mix', 450, 356, 32, data, P.white, 'center', 700);
    const mixX = 175;
    const mixW = 550;
    const mixY = 414;
    const mixH = 68;
    // Domain weights gently re-proportion when ablation feedback arrives.
    const wWeb = mix(0.36, 0.28, guide);
    const wCode = mix(0.24, 0.27, guide);
    const wBooks = mix(0.22, 0.28, guide);
    const wQA = 1 - wWeb - wCode - wBooks;
    const segs: readonly [name: string, frac: number, c1: string, c2: string][] = [
      ['Web', wWeb, P.cyan, P.blue],
      ['Code', wCode, P.green, P.blue],
      ['Books', wBooks, P.purple, P.magenta],
      ['QA', wQA, P.gold, P.orange],
    ];
    let curX = mixX;
    segs.forEach(([label, frac, c1, c2]) => {
      const sw = mixW * frac;
      g.gradRect([curX, mixY, sw - 4, mixH], c1, c2, {
        dir: 'x',
        line: c1,
        st: 1.4,
        a: data * 0.85,
        main: true,
      });
      ink(g, label, curX + (sw - 4) / 2, mixY + mixH / 2, 22, data, P.bg, 'center', 700);
      curX += sw;
    });
    gloss(g, 'Weights updated from decay-run utility', 450, 524, 23, guide * data, P.lightCyan);

    // Forward arrow to short decay ablations.
    g.line([752, 448, 1085, 448], P.cyan, 3, data, true, true);
    gloss(g, 'Short decay runs', 918, 488, 24, data, P.cyan);

    // RIGHT: Open-canvas Leave-One-Domain-Out Ablation Matrix (no glass boxes).
    const rx = 1120;
    ink(g, 'Domain ablation matrix', 1435, 356, 32, data, P.white, 'center', 700);
    g.line([rx, 386, 1755, 386], P.axis, 1.4, data * 0.7, false, true);

    const domainColors = [P.cyan, P.green, P.purple, P.gold];
    // Row 1: Full mix.
    ink(g, 'Full mix', rx + 10, 444, 25, data, P.white, 'left');
    domainColors.forEach((c, j) => {
      g.gradRect([rx + 210 + j * 64, 428, 44, 32], c, c, {dir: 'x', line: P.white, st: 1, a: data * 0.9, main: true});
    });

    // Row 2: Omit one domain (Books chip smoothly empties to dashed outline on `ablate`).
    ink(g, 'Omit subset', rx + 10, 526, 25, data, P.white, 'left');
    domainColors.forEach((c, j) => {
      const cx = rx + 210 + j * 64;
      const omit = j === 2;
      g.rect([cx, 510, 44, 32], c, 1.6, data * (omit ? 0.95 : 0.7), false, omit);
      const fillA = omit ? (1 - ablate) * 0.9 : 0.9;
      if (fillA > 0.01) {
        g.gradRect([cx, 510, 44, 32], c, c, {dir: 'x', line: P.white, st: 1, a: data * fillA, main: true});
      }
    });

    // Row 3: Measure downstream delta & rank domain utility.
    g.line([rx, 574, 1755, 574], P.axis, 1.2, data * 0.55);
    ink(g, 'Downstream utility', rx + 10, 628, 25, metrics * data, P.gold, 'left', 700);
    g.tex(`\\textcolor{${P.gold}}{\\Delta\\,\\mathrm{metric}}`, rx + 310, 628, 30, 'formula', {
      a: metrics * data,
      write: on(b, 'metrics', 44),
    });

    // Ranked utility mini-bars rising on `rank`.
    const rankWidths = [156, 124, 92, 60];
    const rankColors = [P.purple, P.green, P.gold, P.cyan];
    rankWidths.forEach((rw, idx) => {
      const by = 602 + idx * 16;
      g.gradRect([rx + 430, by, rw * rank, 10], rankColors[idx], P.blue, {
        dir: 'x',
        line: rankColors[idx],
        st: 0,
        a: rank * data * 0.9,
        main: true,
      });
    });

    // Bottom empirical evidence note (Meta unsealed court docs on book subsets).
    g.line([175, 728, 1755, 728], P.axis, 1.2, court * data * 0.55);
    ink(g, 'Unsealed Meta court documents', 920, 780, 27, court * data, P.white, 'right', 700);
    g.line([950, 760, 950, 800], P.axis, 1.6, books * data);
    ink(g, 'Domain ablations on book subsets', 980, 780, 27, books * data, P.purple, 'left', 700);
  }

  // ================= PART 2: Clean Visual Handoff into RLHF (NO signpost banners, NO glass) =================
  if (gate > 0.005) {
    const dx = 185 * open;
    // Two sleek luminous parting panels (gradRect, zero glass).
    g.gradRect([200, 210, 720 - dx, 480], P.purple, P.magenta, {
      dir: 'x',
      line: P.purple,
      st: 2,
      a: gate * 0.24,
      main: true,
    });
    g.rect([200, 210, 720 - dx, 480], P.purple, 2, gate * 0.9, true);

    g.gradRect([1000 + dx, 210, 720 - dx, 480], P.blue, P.cyan, {
      dir: 'x',
      line: P.cyan,
      st: 2,
      a: gate * 0.24,
      main: true,
    });
    g.rect([1000 + dx, 210, 720 - dx, 480], P.cyan, 2, gate * 0.9, true);

    const leftCx = 200 + (720 - dx) / 2;
    const rightCx = 1000 + dx + (720 - dx) / 2;
    ink(g, 'Preferences', leftCx, 412, 38, gate, P.white, 'center', 700);
    g.tex(`\\textcolor{${P.purple}}{y_w} \\succ \\textcolor{${P.gloss}}{y_l}`, leftCx, 486, 34, 'formula', {
      a: gate,
      write: gate,
    });

    ink(g, 'Rewards', rightCx, 412, 38, gate, P.white, 'center', 700);
    g.tex(`\\textcolor{${P.cyan}}{r_\\phi(x, y)}`, rightCx, 486, 34, 'formula', {
      a: gate,
      write: gate,
    });

    // Clean central RLHF emergence.
    ink(g, 'RLHF', 960, 448, 62, open, P.gold, 'center', 700);
    heroBead(g, [960, 518], 7, P.gold, open, 7);
  }
};
