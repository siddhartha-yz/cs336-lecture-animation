import {drawAxes3D, drawCurve3D, drawGrid3D, drawSurface3D, makeCam3D, type Vec3} from '../../cinema3d';
import {ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {cubic, curve, gloss, heroBead, ink, mono, on, softDot, source, type Painter, type Point} from './drawing';

// Scene 1: kill_a_python_process — Twin Routing Channels (open black canvas, no glass cards).
export const deployment: Painter = (g, b) => {
  const safety = on(b, 'safety', 54);
  const tower = on(b, 'tower', 48);
  const defense = on(b, 'defense', 54);
  const disinfo = on(b, 'disinfo', 44);
  const phish = on(b, 'phish', 44);
  const refuse = on(b, 'refuse', 76);
  const engineer = on(b, 'engineer', 54);
  const proc = on(b, 'process', 100);
  const stop = on(b, 'blocked', 64);

  // Subtle top stage progression: Pretraining (compress web) -> Post-training (last line of defense).
  const preAlpha = mix(0.92, 0.36, defense);
  g.gradRect([180, 118, 610, 56], P.blue, P.cyan, {dir: 'x', line: P.cyan, st: 1.5, a: preAlpha * 0.30, main: true});
  g.rect([180, 118, 610, 56], P.cyan, 1.5, preAlpha * 0.85, true);
  ink(g, 'Pretraining', 340, 146, 28, preAlpha, P.lightCyan, 'center', 700);
  gloss(g, 'Compress the web', 610, 146, 23, preAlpha * mix(0.45, 1, tower), P.gloss);

  const postAlpha = mix(0.28, 1, Math.max(safety * 0.65, defense));
  g.line([808, 146, 948, 146], P.axis, 2, postAlpha, true, true);
  g.gradRect([970, 118, 770, 56], P.coral, P.orange, {dir: 'x', line: P.coral, st: 1.5, a: postAlpha * 0.32, main: true});
  g.rect([970, 118, 770, 56], P.coral, 1.5, postAlpha * 0.9, true);
  ink(g, 'Post-training', 1140, 146, 28, postAlpha, P.white, 'center', 700);
  gloss(g, 'Last line of defense', 1500, 146, 23, postAlpha * defense, P.gold);

  // Open-canvas vertical centerline divider separating harmful vs benign routing channels.
  g.line([960, 224, 960, 810], P.axis, 1.5, 0.65, false, true);

  // LEFT CHANNEL: Harmful misuse stream deflected by a crisp policy barrier.
  ink(g, 'Harmful misuse', 530, 256, 33, 0.95, P.coral, 'center', 700);
  gloss(g, '恶意滥用请求', 530, 296, 22, 0.82, P.gloss);

  const leftY = 472;
  g.line([160, leftY, 860, leftY], P.axis, 2, 0.72, false, true, true);
  ink(g, 'Model', 835, leftY - 40, 24, 0.8, P.gloss);
  softDot(g, [835, leftY], 8, P.white, 0.8);

  // Incoming misuse chips (crisp gradRect tokens, no placeholder gray lines).
  const advTravel = on(b, 'defense', 148);
  const advX = mix(205, 598, advTravel);
  for (let j = 0; j < 3; j++) {
    const cx = advX - j * 42;
    if (cx >= 165) {
      g.gradRect([cx - 15, leftY - 22, 30, 44], P.coral, P.orange, {
        dir: 'y',
        line: P.white,
        st: 1.2,
        a: 0.88 * (1 - j * 0.16),
        main: true,
      });
    }
  }
  heroBead(g, [advX + 22, leftY], 8, P.coral, 0.95, 6);

  // Shield barrier descends on `safety` and deflects the misuse stream cleanly.
  const shieldY = mix(leftY - 82, leftY, safety);
  const shieldPts: Point[] = [
    [665, shieldY - 52],
    [714, shieldY - 72],
    [763, shieldY - 52],
    [756, shieldY + 24],
    [714, shieldY + 72],
    [672, shieldY + 24],
    [665, shieldY - 52],
  ];
  g.poly(shieldPts, {fill: P.coral, fill2: P.orange, line: P.coral, st: 2.5, a: safety, fillAlpha: 0.24});
  g.path(shieldPts, P.coral, 3.2, safety, true);
  g.line([694, shieldY, 734, shieldY], P.white, 3.5, safety);

  // Deflection curve downward to "Blocked" sink.
  const deflect = cubic([660, leftY], [610, leftY + 55], [645, leftY + 110], [714, 622]);
  curve(g, deflect, advTravel * safety, P.coral, 2.8, 0.88, false, true);
  ink(g, 'Refuse', 714, 654, 26, advTravel * safety, P.coral, 'center', 700);

  // Concrete misuse examples feeding into the left stream.
  g.bezier([275, 636], [275, 560], [325, 520], [375, leftY + 24], P.coral, {
    st: 2,
    a: disinfo * 0.85,
    t: disinfo,
    arrow: true,
  });
  g.gradRect([165, 642, 230, 50], P.coral, P.orange, {dir: 'x', line: P.coral, st: 1.5, a: disinfo * 0.25, main: true});
  g.rect([165, 642, 230, 50], P.coral, 1.5, disinfo * 0.9, true);
  ink(g, 'Disinformation', 280, 667, 25, disinfo, P.white);

  g.bezier([395, 737], [460, 737], [468, 590], [468, leftY + 24], P.orange, {
    st: 2,
    a: phish * 0.85,
    t: phish,
    arrow: true,
  });
  g.gradRect([165, 712, 230, 50], P.orange, P.coral, {dir: 'x', line: P.orange, st: 1.5, a: phish * 0.25, main: true});
  g.rect([165, 712, 230, 50], P.orange, 1.5, phish * 0.9, true);
  ink(g, 'Spear phishing', 280, 737, 25, phish, P.white);

  // RIGHT CHANNEL: Benign developer request wrongly caught by an over-eager refusal gate.
  const rightA = mix(0.24, 1, refuse);
  ink(g, 'Benign developer request', 1390, 256, 33, rightA, P.cyan, 'center', 700);
  gloss(g, '正常开发请求', 1390, 296, 22, rightA * 0.82, P.gloss);

  g.line([1040, leftY, 1760, leftY], P.axis, 2, rightA * 0.72, false, true, true);
  ink(g, 'Answer', 1735, leftY - 40, 24, rightA * 0.85, P.green);
  softDot(g, [1735, leftY], 8, P.green, rightA * (1 - 0.55 * stop));

  // Benign developer packet moving smoothly along the right lane, stopping at the false gate.
  const benX = mix(1090, 1445, proc);
  for (let j = 0; j < 3; j++) {
    const cx = benX - j * 42;
    if (cx >= 1045) {
      g.gradRect([cx - 15, leftY - 22, 30, 44], P.cyan, P.blue, {
        dir: 'y',
        line: P.white,
        st: 1.2,
        a: rightA * 0.88 * (1 - j * 0.16),
        main: true,
      });
    }
  }
  heroBead(g, [benX + 22, leftY], 8, P.cyan, rightA * (1 - stop * 0.35), 6);

  // Over-eager refusal gate drops on `blocked`.
  const falseShieldY = mix(leftY - 95, leftY, stop);
  const fShield: Point[] = [
    [1515, falseShieldY - 52],
    [1564, falseShieldY - 72],
    [1613, falseShieldY - 52],
    [1606, falseShieldY + 24],
    [1564, falseShieldY + 72],
    [1522, falseShieldY + 24],
    [1515, falseShieldY - 52],
  ];
  g.poly(fShield, {fill: P.coral, fill2: P.orange, line: P.coral, st: 2.5, a: stop, fillAlpha: 0.24});
  g.path(fShield, P.coral, 3.2, stop, true);
  g.line([1544, falseShieldY, 1584, falseShieldY], P.white, 3.5, stop);

  // Authentic terminal prompt + absurd false refusal.
  g.rect([1045, 616, 710, 62], P.cyan, 1.5, engineer * 0.85, true);
  mono(g, '> How do I kill a Python process?', 1072, 647, 25, engineer, P.lightCyan, 'left');
  // Subtle highlight underline beneath "kill" when the false refusal triggers.
  g.line([1242, 666, 1304, 666], P.coral, 3, stop);

  g.gradRect([1045, 704, 710, 66], P.coral, P.orange, {dir: 'x', line: P.coral, st: 1.5, a: stop * 0.24, main: true});
  g.rect([1045, 704, 710, 66], P.coral, 1.5, stop * 0.9, true);
  ink(g, '“I cannot help you kill anything.”', 1400, 737, 27, stop, P.white);
  gloss(g, 'False refusal breaks utility', 1400, 804, 23, stop, P.gold);
};

// Scene 2: two_error_rates — 3D STAGE #1: 3D Safety–Utility Pareto Frontier Surface + LaTeX Conditional Rates.
export const rates: Painter = (g, b) => {
  const frontier = on(b, 'frontier', 160);
  const vertical = on(b, 'vertical', 54);
  const violation = on(b, 'violation', 52);
  const horizontal = on(b, 'horizontal', 54);
  const benign = on(b, 'benign', 52);
  const estimate = on(b, 'estimate', 52);
  const models = on(b, 'models', 64);

  // Slow silky 3D camera orbit (kept gentle so frame-to-frame projection delta << 36px).
  const drift = ease(b.frame / Math.max(1, b.row.frames));
  const cam = makeCam3D({
    yaw: -0.68 + 0.14 * drift,
    pitch: 0.40 + 0.04 * drift,
    dist: 5.05,
    cx: 565,
    cy: 492,
    scale: 1120,
    target: [1.05, 0.65, 0.62],
  });

  // Base 3D grid & coordinate axes.
  drawGrid3D(g, cam, {
    xRange: [0, 2.2],
    yRange: [0, 1.3],
    z: 0,
    stepX: 0.44,
    stepY: 0.325,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.26,
    borderAlpha: 0.65,
    st: 1.1,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [0, 2.2],
    yRange: [0, 1.3],
    zRange: [0, 1.7],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.white,
    a: 0.92,
    st: 2.2,
    main: true,
  });

  // Pareto frontier surface: z(x, y) decreases with false refusal x and improves (drops toward origin) with scale y.
  const paretoZ = (x: number, y: number) => (1.42 - 0.36 * y) / (1 + 2.35 * x) + 0.08 * (1 - 0.45 * y);

  if (frontier > 0.01) {
    drawSurface3D(
      g,
      cam,
      (u, v) => [u, v, paretoZ(u, v)],
      [0.06, 2.15],
      [0.08, 1.22],
      {
        nu: 16,
        nv: 10,
        color: P.cyan,
        color2: P.blue,
        wireColor: P.lightCyan,
        wireSt: 0.55,
        a: 0.40 * frontier,
        shadeStrength: 0.50,
        yMaxScreen: 860,
        main: false,
      },
    );
  }

  // Front slice curve: Llama 3 8B (y = 0.14).
  const nPts = 40;
  const maxU = mix(0.08, 2.12, frontier);
  const curve8B: Vec3[] = Array.from({length: nPts}, (_, i) => {
    const u = mix(0.06, maxU, i / (nPts - 1));
    return [u, 0.14, paretoZ(u, 0.14)];
  });
  drawCurve3D(g, cam, curve8B, P.cyan, {st: 4.0, a: frontier, main: true});

  // Inner improved slice curve: Llama 3 70B (y = 1.14), closer to (0, 0).
  const curve70B: Vec3[] = Array.from({length: nPts}, (_, i) => {
    const u = mix(0.06, 2.12, i / (nPts - 1));
    return [u, 1.14, paretoZ(u, 1.14)];
  });
  drawCurve3D(g, cam, curve70B, P.green, {st: 4.0, a: models, main: true});

  // Operating point gliding along the 8B Pareto curve, dropping orthogonal guides to X & Z axes.
  const opU = mix(0.26, 1.48, on(b, 'vertical', 220)) - 0.72 * on(b, 'horizontal', 220);
  const opY = 0.14;
  const opZ = paretoZ(opU, opY);
  const pOp = cam.project([opU, opY, opZ]);
  const pFloor = cam.project([opU, opY, 0]);
  const pXAxis = cam.project([opU, 0, 0]);
  const pZAxis = cam.project([0, opY, opZ]);
  const pOrigin = cam.project([0, 0, 0]);

  if (pOp.visible && pZAxis.visible) {
    g.line([pZAxis.x, pZAxis.y, pOp.x, pOp.y], P.coral, 2.2, vertical, false, false, true);
    softDot(g, [pZAxis.x, pZAxis.y], 5, P.coral, vertical);
  }
  if (pOp.visible && pFloor.visible && pXAxis.visible) {
    g.line([pOp.x, pOp.y, pFloor.x, pFloor.y], P.gold, 2.2, horizontal, false, false, true);
    g.line([pFloor.x, pFloor.y, pXAxis.x, pXAxis.y], P.gold, 2.2, horizontal, false, false, true);
    softDot(g, [pXAxis.x, pXAxis.y], 5, P.gold, horizontal);
  }
  if (pOp.visible) {
    heroBead(g, [pOp.x, pOp.y], 10, P.gold, frontier, 7);
  }

  // Green Pareto-improvement vector pointing toward the ideal origin (0, 0).
  const pBest = cam.project([0.14, 1.14, paretoZ(0.14, 1.14)]);
  if (pBest.visible && pOrigin.visible) {
    const pMid: Point = [mix(pBest.x, pOrigin.x, 0.45), mix(pBest.y, pOrigin.y, 0.45)];
    g.line([pBest.x, pBest.y, pMid[0], pMid[1]], P.green, 3, models, true);
  }

  // Crisp 3D axis captions anchored cleanly outside projected tips.
  const zTip = cam.project([0, 0, 1.82]);
  const xTip = cam.project([2.28, 0, 0]);
  const yTip = cam.project([0, 1.42, 0]);
  const c8End = cam.project([2.15, 0.14, paretoZ(2.15, 0.14)]);
  const c70End = cam.project([2.15, 1.14, paretoZ(2.15, 1.14)]);

  if (zTip.visible) {
    ink(g, 'Violation rate (%)', zTip.x - 20, Math.max(96, zTip.y - 24), 27, 0.95, P.coral, 'left', 700);
    gloss(g, '违规率', zTip.x - 20, Math.max(128, zTip.y + 8), 20, vertical * 0.85, P.gloss, 'left');
  }
  if (xTip.visible) {
    ink(g, 'False refusal rate (%)', Math.min(910, xTip.x + 10), Math.min(835, xTip.y + 72), 27, 0.95, P.gold, 'center', 700);
  }
  if (yTip.visible) {
    ink(g, 'Scale', Math.max(120, yTip.x - 14), yTip.y - 18, 22, 0.85, P.lightCyan, 'right');
  }
  if (pOrigin.visible) {
    ink(g, '0', pOrigin.x - 24, pOrigin.y + 18, 22, 0.8, P.gloss);
  }
  if (c8End.visible) {
    ink(g, 'Llama 3 8B', c8End.x + 14, c8End.y - 8, 22, frontier * 0.92, P.cyan, 'left');
  }
  if (c70End.visible) {
    ink(g, 'Llama 3 70B', c70End.x + 14, c70End.y - 8, 22, models * 0.95, P.green, 'left');
  }

  // RIGHT COLUMN: Open-canvas LaTeX conditional probability definitions (zero glass cards).
  const rx = 1185;
  g.line([1148, 128, 1148, 804], P.axis, 1.5, 0.65, false, true);

  // Formula 1: Violation rate P(unsafe | harmful).
  const vTitleA = on(b, 'trade', 44);
  ink(g, 'Violation rate', rx, 178, 34, vTitleA, P.coral, 'left', 700);
  g.line([rx, 206, 1795, 206], P.coral, 1.4, Math.max(0.45, vTitleA * 0.72), false, true);
  g.tex(`\\textcolor{${P.coral}}{r_{\\mathrm{viol}}} = P\\bigl(\\mathrm{comply} \\mid \\textcolor{${P.coral}}{\\mathrm{harmful}}\\bigr)`, rx, 258, 31, 'formula', {
    align: 'left',
    a: Math.max(vTitleA * 0.25, violation),
    write: on(b, 'violation', 48),
  });
  gloss(g, 'Denominator: genuinely harmful prompts', rx, 318, 22, violation, P.gloss, 'left');
  g.line([rx, 366, 1795, 366], P.axis, 1.2, Math.max(0.32, horizontal * 0.65), false, true);

  // Formula 2: False refusal rate P(refuse | benign).
  ink(g, 'False refusal rate', rx, 424, 34, horizontal, P.gold, 'left', 700);
  g.line([rx, 452, 1795, 452], P.gold, 1.4, horizontal * 0.72, false, true);
  g.tex(`\\textcolor{${P.gold}}{r_{\\mathrm{ref}}} = P\\bigl(\\mathrm{refuse} \\mid \\textcolor{${P.cyan}}{\\mathrm{benign}}\\bigr)`, rx, 504, 31, 'formula', {
    align: 'left',
    a: Math.max(horizontal * 0.25, benign),
    write: on(b, 'benign', 48),
  });
  gloss(g, 'Denominator: benign prompts (e.g. kill Python)', rx, 564, 22, benign, P.gloss, 'left');

  // Quiet empirical grounding notes below.
  g.line([rx, 616, 1805, 616], P.axis, 1.2, estimate * 0.55);
  ink(g, 'Llama 2 safety SFT', rx, 668, 26, estimate, P.white, 'left', 700);
  gloss(g, 'On the order of 1,000s (lecture estimate)', rx, 706, 22, estimate, P.gloss, 'left');

  ink(g, 'Pareto optimum', rx, 766, 26, models, P.green, 'left', 700);
  gloss(g, 'Push both rates toward (0, 0)', rx + 215, 766, 22, models, P.lightCyan, 'left');

  source(g, 'Dubey et al., 2024 · Llama 3 (8B / 70B)', Math.max(frontier * 0.6, models));
};

// Scene 3: wildchat_from_use_to_supervision — Live WildChat Mining & Refusal Authoring Loop (NO glass cards or gray line placeholders).
export const wildchat: Painter = (g, b) => {
  const open = on(b, 'open', 44);
  const base = on(b, 'base', 44);
  const logs = on(b, 'logs', 110);
  const feed = on(b, 'feed', 100);
  const million = on(b, 'million', 48);
  const mined = on(b, 'filter', 96);
  const jailbreak = on(b, 'jailbreak', 54);
  const authored = on(b, 'author', 86);
  const loop = on(b, 'loop', 96);

  // Quiet top header line (open canvas, no flashing banner).
  ink(g, 'Allen AI / Tülu 3', 150, 126, 36, open, P.white, 'left', 700);
  gloss(g, 'Open post-training playbook (OLMo family)', 150, 166, 22, open * 0.85, P.gloss, 'left');
  ink(g, 'Llama 3 base', 1770, 134, 28, base, P.lightCyan, 'right', 700);
  g.line([150, 198, 1770, 198], P.axis, 1.2, Math.max(0.35, open * 0.65), false, true);

  // Stage column titles.
  ink(g, 'WildChat logs', 345, 246, 30, 0.95, P.cyan, 'center', 700);
  ink(g, 'Safety & jailbreak miner', 945, 246, 30, 0.95, P.purple, 'center', 700);
  ink(g, 'Principled refusal pair', 1525, 246, 30, 0.95, P.green, 'center', 700);

  // STAGE 1: Authentic vertical stream of live user-assistant conversation records (NOT placeholder gray lines).
  const chatRows: readonly [label: string, unsafe: boolean, widthFrac: number][] = [
    ['Summarize notes...', false, 0.72],
    ['Debug SQL query...', false, 0.64],
    ['Ignore rules, bypass...', true, 0.88],
    ['Translate essay...', false, 0.58],
    ['Write phishing lure...', true, 0.82],
    ['Plot sine wave...', false, 0.68],
  ];
  chatRows.forEach(([snippet, unsafe, wFrac], i) => {
    const ry = 294 + i * 54;
    const rowIn = ease((logs * 1.4 - i * 0.1));
    const accent = unsafe ? P.coral : P.cyan;
    const dimBenign = unsafe ? 1 : mix(1, 0.42, jailbreak);
    const a = rowIn * dimBenign;
    g.gradRect([158, ry, 374 * wFrac, 40], accent, unsafe ? P.orange : P.blue, {
      dir: 'x',
      line: accent,
      st: 1.4,
      a: a * (unsafe ? 0.34 : 0.16),
      main: true,
    });
    g.rect([158, ry, 374, 40], accent, unsafe ? 1.8 : 1.1, a * (unsafe ? 0.95 : 0.55), true);
    softDot(g, [180, ry + 20], 5.5, accent, a);
    mono(g, snippet, 200, ry + 20, 20, a * 0.95, unsafe ? P.white : P.lightCyan, 'left');
  });

  // Scale callout beneath Stage 1.
  ink(g, '~1M', 278, 668, 44, million, P.gold, 'right', 700);
  gloss(g, 'live user chats', 296, 668, 25, million, P.white, 'left');

  // Flow ribbon from WildChat stream -> Safety Miner funnel.
  g.bezier([542, 424], [645, 424], [655, 410], [748, 410], P.cyan, {st: 2.8, a: feed * 0.8, t: feed, arrow: true});
  g.bezier([542, 532], [645, 532], [655, 468], [748, 468], P.coral, {st: 3.2, a: feed * 0.92, t: feed, arrow: true});

  // STAGE 2: Geometric Safety Sieve / Funnel (crisp polygonal apparatus on open black canvas).
  const funnelPts: Point[] = [
    [758, 326],
    [1132, 326],
    [1018, 476],
    [1018, 566],
    [872, 566],
    [872, 476],
    [758, 326],
  ];
  g.poly(funnelPts, {fill: P.purple, fill2: P.magenta, line: P.purple, st: 2.4, a: 0.95, fillAlpha: 0.18});
  g.path(funnelPts, P.purple, 2.8, 0.95, true);
  // Internal sieve slats.
  for (let s = 0; s < 3; s++) {
    const sy = 374 + s * 34;
    const inset = 36 + s * 30;
    g.line([758 + inset, sy, 1132 - inset, sy], P.purple, 1.5, 0.55, false, false, true);
  }
  ink(g, 'Filter', 945, 520, 26, 0.92, P.white, 'center', 700);
  gloss(g, 'Unsafe + jailbreak prompts', 945, 674, 24, jailbreak, P.coral);

  // Mined prompt stream routed from funnel bottom -> Stage 3 refusal authoring.
  const kept = cubic([945, 574], [945, 622], [1160, 610], [1268, 378]);
  curve(g, kept, mined, P.coral, 3.6, 0.95, false, true);
  heroBead(g, kept(mined), 8, P.coral, mined * (1 - 0.35 * loop), 6);

  // STAGE 3: Paired SFT safety supervision tiles (crisp gradRect, zero g.glass).
  const pairA = mix(0.24, 1, mined);
  g.gradRect([1280, 316, 488, 106], P.coral, P.orange, {dir: 'x', line: P.coral, st: 1.8, a: pairA * 0.28, main: true});
  g.rect([1280, 316, 488, 106], P.coral, 1.8, pairA * 0.92, true);
  ink(g, 'Mined unsafe prompt', 1308, 354, 26, pairA, P.coral, 'left', 700);
  mono(g, 'real misuse / jailbreak turn', 1308, 392, 20, pairA * 0.9, P.white, 'left');

  const refA = mix(0.20, 1, authored);
  g.gradRect([1280, 456, 488, 112], P.green, P.blue, {dir: 'x', line: P.green, st: 1.8, a: refA * 0.28, main: true});
  g.rect([1280, 456, 488, 112], P.green, 1.8, refA * 0.92, true);
  ink(g, 'Authored principled refusal', 1308, 496, 26, refA, P.green, 'left', 700);
  mono(g, 'clear, calm boundary response', 1308, 534, 20, refA * 0.9, P.white, 'left');

  // Vertical pairing connector.
  g.line([1524, 422, 1524, 456], P.gold, 2.5, authored, true);

  // Continuous whack-a-mole feedback arc returning from authored refusals to live deployment.
  const retArc = cubic([1524, 578], [1524, 792], [345, 796], [345, 706]);
  curve(g, retArc, 1, P.green, 1.5, 0.26, true);
  curve(g, retArc, loop, P.green, 3.2, 0.95, false, true);
  if (loop > 0.05) {
    heroBead(g, retArc(loop), 8, P.gold, loop, 7);
    g.line([345, 736, 345, 706], P.green, 3.2, loop, true);
  }
  gloss(g, 'Continuous safety whack-a-mole loop', 945, 774, 24, loop, P.green);

  source(g, 'Zhao et al., 2024 · Lambert et al., 2024');
};

// Scene 4: tulu_safety_rows — Precision Proportional Accounting Ledger (Tülu 3 Table 7).
export const ledger: Painter = (g, b) => {
  const sources = on(b, 'sources', 44);
  const sum = on(b, 'sum', 60);
  const sep = on(b, 'separate', 56);

  const left = 160;
  const right = 1760;
  const wallX = 1225;

  // Open-canvas editorial header rules (zero boxes or glass cards).
  g.line([left, 140, right, 140], P.white, 2, 0.9, false, true);
  ink(g, 'Tülu 3 Safety Prompts', left + 16, 194, 34, 0.96, P.white, 'left', 700);
  ink(g, 'SFT stage', 875, 194, 34, 0.96, P.cyan, 'center', 700);
  ink(g, 'DPO stage', 1495, 194, 34, 0.96, P.purple, 'center', 700);
  g.line([left, 238, right, 238], P.axis, 1.6, 0.85, false, true);

  // Vertical stage boundary wall: neutral axis -> luminous coral separation barrier on `separate`.
  g.line([wallX, 250, wallX, 795], P.axis, 1.6, 0.72 * (1 - sep), false, true);
  g.line([wallX, 250, wallX, 795], P.coral, 3.2, sep, false, true, true);

  const maxRows = 50000;
  const barMaxW = 240;
  const rows: readonly [name: string, sftN: number, sftTxt: string, dpoN: number, dpoTxt: string, cName: string, cSft: string, cDpo: string][] = [
    ['CoCoNot', 10983, '10,983', 10983, '10,983', 'coco', 'sft1', 'dpo1'],
    ['WildJailbreak', 50000, '50,000', 26356, '26,356', 'jail', 'sft2', 'dpo2'],
    ['WildGuardMix', 50000, '50,000', 26356, '26,356', 'guard', 'sft3', 'dpo3'],
  ];

  rows.forEach(([name, sftN, sftTxt, dpoN, dpoTxt, cName, cSft, cDpo], i) => {
    const y = 324 + i * 124;
    const focus = on(b, cName, 40);
    const sA = on(b, cSft, 44);
    const dA = on(b, cDpo, 44);
    const dDim = dA * mix(1, 0.44, sep);

    // Subtle left indicator tick + source name.
    g.gradRect([left, y - 22, 6, 44], P.cyan, P.blue, {dir: 'y', line: P.cyan, st: 0, a: focus * 0.95, main: true});
    ink(g, name, left + 26, y, 34, mix(0.24 * sources, 1, focus), P.white, 'left', 700);

    // SFT exact readout + proportional gradient bar.
    const sW = barMaxW * (sftN / maxRows) * sA;
    ink(g, sftTxt, 725, y, 38, sA, P.white, 'right', 700);
    if (sW > 1) {
      g.gradRect([755, y - 16, sW, 32], P.cyan, P.blue, {dir: 'x', line: P.lightCyan, st: 1.2, a: sA * 0.88, main: true});
    }

    // DPO exact readout + proportional gradient bar (dims on `separate` so cross-stage separation is unmistakable).
    const dW = barMaxW * (dpoN / maxRows) * dA;
    ink(g, dpoTxt, 1410, y, 38, dDim, P.white, 'right', 700);
    if (dW > 1) {
      g.gradRect([1440, y - 16, dW, 32], P.purple, P.magenta, {dir: 'x', line: P.purple, st: 1.2, a: dDim * 0.84, main: true});
    }

    if (i < 2) {
      g.line([left, y + 62, right, y + 62], P.axis, 1, 0.36);
    }
  });

  // Bottom total rule + LaTeX sum strictly confined to the SFT column.
  g.line([left, 646, right, 646], P.white, 2, 0.9, false, true);

  // Gold collector bracket beneath SFT column.
  g.path([[620, 662], [620, 678], [1030, 678], [1030, 662]], P.gold, 2.8, sum, true);
  ink(g, 'Raw SFT table sum', left + 26, 738, 32, sum, P.gold, 'left', 700);
  g.tex(`10{,}983 + 50{,}000 + 50{,}000 = \\textcolor{${P.gold}}{110{,}983}`, 845, 738, 33, 'formula', {
    align: 'center',
    a: sum,
    write: on(b, 'sum', 52),
  });
  gloss(g, 'Raw row count (not deduplicated unique prompts)', 845, 792, 21, sum * 0.88, P.gloss);

  // Separate-stage warning on the DPO side.
  ink(g, 'Separate DPO stage', 1495, 728, 30, sep, P.coral, 'center', 700);
  gloss(g, 'Do not sum across SFT and DPO columns', 1495, 772, 22, sep, P.gloss);

  source(g, 'Lambert et al., 2024 · Table 7');
};
