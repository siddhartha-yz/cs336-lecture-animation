import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {texWithGloss} from '../../instruments';
import {Clock, Stage, clamp, ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {along, arcPoints, areaUnder, credit, trace, type Point} from './drawing';

// Published human preference shares for freelance writers vs Instruct Davinci (Zhang et al., 2023 Fig. 5).
// Index 0 = overall aggregate (50.4% vs 49.6%); indices 1..6 = 6 individual raters (43.0%..56.9%).
const WRITER_SHARES = [50.4, 43.0, 45.2, 49.4, 54.7, 55.1, 56.9] as const;

// Scene 5: writers_prefer_another_summary — Luminous Blind Arena -> Diverging Head-to-Head Split.
export function writers(g: Stage, b: Clock) {
  const demos = b.fade('demos', 0.9);
  const study = b.fade('study', 0.95);
  const blind = b.fade('blind', 0.85);
  const chart = b.fade('overall', 0.95);
  const shares = b.fade('shares', 0.8);
  const raters = b.fade('raters', 1.25);
  const own = b.fade('own', 0.9);
  const interview = b.fade('interview', 0.85);
  const skills = b.fade('skills', 0.85);

  const arenaA = 1 - chart;

  // Phase 1: Luminous Blind Head-to-Head Arena (replaces legacy empty grey-line glass boxes!).
  if (arenaA > 0) {
    // Left & right cadence waveform ribbons representing human vs AI summary phrasing.
    const leftCadence = [0.74, 0.92, 0.61, 0.86, 0.55, 0.80];
    const rightCadence = [0.85, 0.68, 0.94, 0.72, 0.88, 0.64];
    const rowY0 = 290;
    const rowStep = 52;

    leftCadence.forEach((len, k) => {
      const y = rowY0 + k * rowStep;
      const w = 310 * len * (0.45 + 0.55 * Math.max(demos, study));
      g.gradRect([555 - w, y, w, 24], P.blue, P.cyan, {
        dir: 'x',
        line: P.lightCyan,
        st: 0.9,
        a: 0.82 * arenaA,
        main: true,
      });
    });

    rightCadence.forEach((len, k) => {
      const y = rowY0 + k * rowStep;
      const w = 310 * len * (0.45 + 0.55 * study);
      g.gradRect([1365, y, w, 24], P.purple, P.magenta, {
        dir: 'x',
        line: P.pink,
        st: 0.9,
        a: 0.82 * arenaA,
        main: true,
      });
    });

    // Converging optical ribbons feeding into the central blind comparison fulcrum.
    g.zoomRibbon([570, 570, 290], [920, 920, 415], P.cyan, {
      fill2: P.blue,
      line: P.lightCyan,
      st: 1.5,
      a: 0.65 * arenaA * study,
      fillAlpha: 0.16,
      t: study,
      main: false,
    });
    g.bezier([565, 315], [720, 315], [760, 445], [918, 445], P.cyan, {
      st: 2.6,
      a: 0.78 * arenaA * study,
      t: study,
      arrow: true,
    });
    g.bezier([565, 550], [720, 550], [760, 445], [918, 445], P.blue, {
      st: 2.2,
      a: 0.58 * arenaA * study,
      t: study,
    });
    g.bezier([1355, 315], [1200, 315], [1160, 445], [1002, 445], P.purple, {
      st: 2.6,
      a: 0.78 * arenaA * study,
      t: study,
      arrow: true,
    });
    g.bezier([1355, 550], [1200, 550], [1160, 445], [1002, 445], P.magenta, {
      st: 2.2,
      a: 0.58 * arenaA * study,
      t: study,
    });

    // Central luminous blind equilibrium fulcrum (hovering near 50/50!).
    const tilt = 0.04 * Math.sin(b.frame * 0.05) * (1 - 0.6 * blind);
    const beamL: Point = [960 - 115 * Math.cos(tilt), 445 - 115 * Math.sin(tilt)];
    const beamR: Point = [960 + 115 * Math.cos(tilt), 445 + 115 * Math.sin(tilt)];
    g.line([960, 445, 960, 625], P.gloss, 2.2, 0.7 * arenaA, false, true);
    g.line([885, 625, 1035, 625], P.white, 2.4, 0.78 * arenaA, false, true);
    g.path([beamL, beamR], P.white, 4, 0.9 * arenaA, true);
    g.dot(960, 445, 9, P.gold, arenaA, false, 6);

    // Distinct identity register -> smooth non-overlapping handoff to anonymous A / B at `blind`.
    const idA = arenaA * (1 - blind);
    const maskA = arenaA * blind;
    g.text('自由撰稿人', 400, 200, 30, 'anchor', {color: P.cyan, a: idA});
    g.text('Freelance writers', 400, 238, 22, 'gloss', {font: 'math', color: P.gloss, a: idA});
    g.text('Instruct Davinci', 1520, 200, 30, 'anchor', {font: 'math', color: P.purple, a: idA * study});
    g.text('AI 摘要模型', 1520, 238, 22, 'gloss', {color: P.gloss, a: idA * study});

    g.tex('\\text{A}', 400, 212, 42, 'formula', {color: P.lightCyan, a: maskA});
    g.tex('\\text{B}', 1520, 212, 42, 'formula', {color: P.pink, a: maskA});
    g.text('盲测对比', 960, 212, 28, 'anchor', {color: P.gold, a: maskA});
    g.text('新闻摘要实证研究', 960, 148, 28, 'anchor', {color: P.white, a: arenaA * study});
  }

  // Phase 2: Cinema Diverging Head-to-Head Preference Chart (50.4% vs 49.6% + 6 raters).
  if (chart > 0) {
    const barL = 470;
    const barR = 1450;
    const barW = barR - barL;
    const midX = (barL + barR) / 2;

    // Clean top column anchors (no middot spam).
    g.line([470, 142, 502, 142], P.cyan, 4, chart);
    g.text('自由撰稿人', 518, 142, 28, 'anchor', {align: 'left', color: P.lightCyan, a: chart});
    g.text('Instruct Davinci', 1402, 142, 28, 'anchor', {
      align: 'right',
      font: 'math',
      color: P.purple,
      a: chart,
    });
    g.line([1418, 142, 1450, 142], P.purple, 4, chart);

    // Subtle divider between overall hero row and the 6 individual raters.
    g.line([230, 294, 1690, 294], P.axis, 1.2, 0.72 * chart, false, true);

    WRITER_SHARES.forEach((share, i) => {
      const isOverall = i === 0;
      const y = isOverall ? 228 : 284 + i * 68;
      const rowA = chart * (isOverall ? 1 : raters);
      const figA = isOverall ? chart * shares : rowA;
      const frac = share / 100;
      const seamX = barL + barW * frac;
      const h = isOverall ? 56 : 34;

      // Row title on far left.
      g.text(isOverall ? '综合评审' : `评审 ${i}`, 235, y, isOverall ? 28 : 24, 'anchor', {
        align: 'left',
        color: isOverall ? P.white : P.gloss,
        a: rowA,
      });

      // Luminous adjacent-hue gradient head-to-head bars.
      g.gradRect([barL, y - h / 2, seamX - barL, h], P.blue, P.cyan, {
        dir: 'x',
        line: P.lightCyan,
        st: isOverall ? 1.6 : 0.9,
        a: 0.9 * rowA,
        main: true,
      });
      g.gradRect([seamX, y - h / 2, barR - seamX, h], P.purple, P.magenta, {
        dir: 'x',
        line: P.pink,
        st: isOverall ? 1.6 : 0.9,
        a: 0.88 * rowA,
        main: true,
      });

      // Numeric share readouts (natural Arabic numerals, tabular alignment).
      g.text(`${share.toFixed(1)}%`, 444, y, isOverall ? 34 : 24, 'number', {
        align: 'right',
        font: 'math',
        color: isOverall ? P.lightCyan : P.white,
        a: figA,
      });
      g.text(`${(100 - share).toFixed(1)}%`, 1476, y, isOverall ? 34 : 24, 'number', {
        align: 'left',
        font: 'math',
        color: isOverall ? P.pink : P.white,
        a: figA,
      });

      if (isOverall) {
        g.dot(seamX, y, 8, P.gold, figA, false, 6);
      }
    });

    // Crisp 50% equilibrium spine spanning full height of chart.
    g.line([midX, 184, midX, 728], P.white, 1.8, 0.82 * chart, false, true, true);
    g.text('50%', midX, 756, 24, 'number', {font: 'math', color: P.gloss, a: chart});

    // Highlight raters 1..3 (AI share > 50%) where writers even preferred AI over their own summaries.
    if (own > 0) {
      const bx = 1582;
      g.path(
        [
          [bx - 12, 336],
          [bx, 336],
          [bx, 504],
          [bx - 12, 504],
        ],
        P.gold,
        2.2,
        own,
        false,
      );
      g.text('偏爱 AI 摘要', bx + 18, 408, 24, 'anchor', {align: 'left', color: P.gold, a: own});
      g.text('胜过自己稿件', bx + 18, 440, 22, 'gloss', {align: 'left', color: P.gloss, a: own});
    }

    // Bottom synthesis: Generating != Recognizing (cleanly separated at y=818).
    const synthA = Math.max(interview * 0.4, skills);
    g.text('亲手写出好稿', 640, 818, 26, 'anchor', {align: 'right', color: P.lightCyan, a: synthA});
    g.tex(
      `\\textcolor{${P.cyan}}{\\text{Generate}} \\;\\ne\\; \\textcolor{${P.purple}}{\\text{Recognize}}`,
      960,
      818,
      32,
      'formula',
      {a: skills, write: skills},
    );
    g.text('慧眼挑出好稿', 1280, 818, 26, 'anchor', {align: 'left', color: P.pink, a: synthA});
  }

  credit(g, 'Zhang et al., 2023 — Fig. 5', study);
}

// Scene 6: verification_and_generation — Expressive Dual 3D Complexity Terrain (Stage #3).
export function balance(g: Stage, b: Clock) {
  const asymA = b.fade('asymmetry', 0.85);
  const genA = b.fade('generate', 1.2);
  const verA = b.fade('verify', 1.4);
  const easierA = b.fade('easier', 0.9);
  const searchA = b.fade('search', 1.1);
  const selfA = b.fade('self', 0.95);
  const gradeA = b.fade('grade', 0.85);

  const prog = clamp(b.frame / Math.max(1, b.row.frames));
  const yawL = mix(-0.66, -0.52, ease(prog));
  const yawR = mix(-0.52, -0.66, ease(prog));

  const camL = makeCam3D({
    yaw: yawL,
    pitch: 0.40,
    dist: 5.3,
    cx: 505,
    cy: 425,
    scale: 940,
    target: [0, 0, 0.60],
  });
  const camR = makeCam3D({
    yaw: yawR,
    pitch: 0.40,
    dist: 5.3,
    cx: 1415,
    cy: 425,
    scale: 940,
    target: [0, 0, 0.60],
  });

  // Top hero inequality formula (unified 3B1B color-coded LaTeX Write).
  g.tex(
    `\\text{Cost}\\!\\big(\\textcolor{${P.cyan}}{\\text{Generate}}\\big) \\;\\gg\\; \\text{Cost}\\!\\big(\\textcolor{${P.green}}{\\text{Verify}}\\big)`,
    960,
    114,
    38,
    'formula',
    {a: asymA, write: asymA},
  );

  // LEFT 3D STAGE: Rugged combinatorial proof-search terrain.
  drawGrid3D(g, camL, {
    xRange: [-1.4, 1.4],
    yRange: [-1.2, 1.2],
    z: 0,
    stepX: 0.7,
    stepY: 0.6,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.25,
    borderAlpha: 0.72,
    st: 1.1,
    main: true,
  });
  drawAxes3D(g, camL, {
    xRange: [-1.4, 1.4],
    yRange: [-1.2, 1.2],
    zRange: [0, 1.75],
    origin: [-1.4, -1.2, 0],
    ticks: 3,
    color: P.gloss,
    a: 0.68,
    st: 1.6,
    main: true,
  });

  const mazeFn = (u: number, v: number) =>
    0.34 +
    0.26 * Math.sin(2.5 * u) * Math.cos(2.3 * v) +
    0.42 * Math.exp(-((u - 0.88) ** 2 + (v - 0.68) ** 2) / 0.28) +
    0.22 * Math.exp(-((u + 0.65) ** 2 + (v - 0.45) ** 2) / 0.22);

  drawSurface3D(g, camL, mazeFn, [-1.32, 1.32], [-1.12, 1.12], {
    nu: 16,
    nv: 14,
    color: P.blue,
    color2: P.purple,
    wireColor: P.cyan,
    wireSt: 0.6,
    a: 0.54,
    shadeStrength: 0.46,
    yMaxScreen: 840,
    main: false,
  });

  // Branching 3D search attempts (multiple dead-end branches in coral/cyan, 1 narrow winding path).
  const liftMaze = (u: number, v: number): Vec3 => [u, v, mazeFn(u, v) + 0.04];
  const sampleBranch = (pts: readonly (readonly [number, number])[], t: number): Vec3[] => {
    if (t <= 0) return [];
    const totalSegs = pts.length - 1;
    const out: Vec3[] = [liftMaze(pts[0][0], pts[0][1])];
    const maxS = t * totalSegs;
    for (let i = 0; i < totalSegs; i++) {
      const segT = clamp(maxS - i);
      if (segT <= 0) break;
      const u = mix(pts[i][0], pts[i + 1][0], segT);
      const v = mix(pts[i][1], pts[i + 1][1], segT);
      out.push(liftMaze(u, v));
    }
    return out;
  };

  const dead1: readonly (readonly [number, number])[] = [
    [-1.05, -0.85],
    [-0.55, -0.35],
    [-0.78, 0.42],
    [-0.45, 0.86],
  ];
  const dead2: readonly (readonly [number, number])[] = [
    [-1.05, -0.85],
    [-0.35, -0.58],
    [0.42, -0.78],
    [0.98, -0.45],
  ];
  const dead3: readonly (readonly [number, number])[] = [
    [-1.05, -0.85],
    [-0.45, -0.25],
    [0.12, -0.15],
    [0.05, 0.72],
  ];
  const successPath: readonly (readonly [number, number])[] = [
    [-1.05, -0.85],
    [-0.45, -0.25],
    [0.18, 0.12],
    [0.58, 0.46],
    [0.88, 0.68],
  ];

  drawCurve3D(g, camL, sampleBranch(dead1, genA), P.coral, {st: 2.2, a: 0.78 * genA, dashed: true});
  drawCurve3D(g, camL, sampleBranch(dead2, genA), P.coral, {st: 2.2, a: 0.72 * genA, dashed: true});
  drawCurve3D(g, camL, sampleBranch(dead3, searchA), P.orange, {st: 2.2, a: 0.75 * searchA, dashed: true});
  const mainTrace = sampleBranch(successPath, clamp(genA * 0.65 + searchA * 0.35));
  drawCurve3D(g, camL, mainTrace, P.cyan, {st: 3.4, a: 0.95 * genA});
  if (mainTrace.length > 0 && genA > 0) {
    const tip = camL.project(mainTrace[mainTrace.length - 1]);
    if (tip.visible) g.dot(tip.x, tip.y, 7, P.cyan, genA, false, 5);
  }

  // RIGHT 3D STAGE: Smooth direct verification ridge.
  drawGrid3D(g, camR, {
    xRange: [-1.4, 1.4],
    yRange: [-1.2, 1.2],
    z: 0,
    stepX: 0.7,
    stepY: 0.6,
    color: P.green,
    borderColor: P.lightCyan,
    a: 0.25,
    borderAlpha: 0.72,
    st: 1.1,
    main: true,
  });
  drawAxes3D(g, camR, {
    xRange: [-1.4, 1.4],
    yRange: [-1.2, 1.2],
    zRange: [0, 1.75],
    origin: [-1.4, -1.2, 0],
    ticks: 3,
    color: P.gloss,
    a: 0.68,
    st: 1.6,
    main: true,
  });

  const ridgeFn = (u: number, v: number) =>
    0.26 + 0.56 * Math.exp(-((v - 0.52 * u) ** 2) / 0.55) * (0.65 + 0.35 * (u + 1.4) / 2.8);

  drawSurface3D(g, camR, ridgeFn, [-1.32, 1.32], [-1.12, 1.12], {
    nu: 16,
    nv: 14,
    color: P.green,
    color2: P.blue,
    wireColor: P.green,
    wireSt: 0.6,
    a: 0.56,
    shadeStrength: 0.42,
    yMaxScreen: 840,
    main: false,
  });

  // Supplied candidate proof path along the smooth ridge; verifier glides straight across it.
  const verifySteps = 5;
  const ridgePts: Vec3[] = Array.from({length: 36}, (_, i) => {
    const u = mix(-1.05, 1.05, i / 35);
    const v = 0.52 * u;
    return [u, v, ridgeFn(u, v) + 0.05];
  });
  drawCurve3D(g, camR, ridgePts, P.white, {st: 2.2, a: 0.45, dashed: true});

  const verU = mix(-1.05, 1.05, verA);
  const checkedPts: Vec3[] = Array.from({length: 36}, (_, i) => {
    const u = mix(-1.05, verU, i / 35);
    const v = 0.52 * u;
    return [u, v, ridgeFn(u, v) + 0.06];
  });
  if (verA > 0.01) {
    drawCurve3D(g, camR, checkedPts, P.green, {st: 4.0, a: 0.96 * verA});
  }
  for (let k = 0; k < verifySteps; k++) {
    const frac = k / (verifySteps - 1);
    const u = mix(-1.05, 1.05, frac);
    const v = 0.52 * u;
    const pr = camR.project([u, v, ridgeFn(u, v) + 0.06]);
    if (pr.visible) {
      const lit = clamp((verA - frac * 0.85) / 0.15);
      g.dot(pr.x, pr.y, 6, P.white, 0.55);
      g.dot(pr.x, pr.y, 7.5, P.green, lit);
    }
  }
  if (verA > 0) {
    const curV = 0.52 * verU;
    const head = camR.project([verU, curV, ridgeFn(verU, curV) + 0.06]);
    if (head.visible) g.dot(head.x, head.y, 9, P.gold, Math.max(verA, easierA), false, 7);
  }

  // Clean stage labels below the two 3D terrains.
  g.text('从零生成证明', 520, 728, 30, 'anchor', {color: P.cyan, a: 0.95});
  g.text('指数级搜索空间', 520, 766, 22, 'gloss', {color: P.gloss, a: genA});
  g.text('核验现成证明', 1400, 728, 30, 'anchor', {color: P.green, a: 0.95});
  g.text('逐步验证真伪', 1400, 766, 22, 'gloss', {color: P.gloss, a: Math.max(verA, easierA)});

  // Self-verification closed feedback arc from Verify back to Generate (DeepSeekMath-V2).
  g.bezier([1230, 770], [1080, 845], [840, 845], [690, 770], P.gold, {
    st: 3.0,
    a: 0.9 * selfA,
    t: selfA,
    arrow: true,
  });
  g.text('DeepSeekMath-V2', 960, 804, 28, 'anchor', {font: 'math', color: P.gold, a: selfA});
  g.text('自验证闭环', 960, 842, 22, 'gloss', {color: P.gloss, a: Math.max(selfA * 0.7, gradeA)});
  credit(g, 'Shao et al., 2025 — DeepSeekMath-V2', selfA);
}

// Scene 7: sample_at_temperature_one — Luminous Pipeline Flow (ZERO g.glass, ZERO grey placeholder lines).
export function sample(g: Stage, b: Clock) {
  const modelA = b.fade('model', 0.8);
  const promptA = b.fade('prompt', 0.7);
  const sampleA = b.fade('sample', 1.45);
  const tempA = b.fade('temperature', 1.2);
  const distinctA = b.fade('distinct', 0.85);
  const raterA = b.fade('rater', 0.9);
  const choiceA = b.fade('choice', 0.8);

  // 1. Prompt orb x feeding smoothly into Post-SFT policy engine.
  g.dot(186, 455, 28, P.blue, 0.28 * promptA, false);
  g.path(arcPoints(186, 455, 28, 0, 2 * Math.PI, 40), P.lightCyan, 2.2, promptA, true);
  g.tex('x', 186, 455, 38, 'formula', {color: P.white, a: promptA});
  g.bezier([218, 455], [248, 455], [262, 455], [292, 455], P.lightCyan, {
    st: 2.6,
    a: promptA,
    t: promptA,
    arrow: true,
  });

  // 2. Open luminous Post-SFT Policy Engine (Softmax Distribution + Temperature Dial, NO glass card!).
  const engCx = 435;
  const engTop = 240;
  const engBot = 670;
  g.text('SFT 策略模型', engCx, 194, 28, 'anchor', {color: P.cyan, a: 0.55 + 0.45 * modelA});
  // Clean open technical bracket framing the engine vertically.
  g.path(
    [
      [318, engTop],
      [300, engTop],
      [300, engBot],
      [318, engBot],
    ],
    P.cyan,
    2.4,
    0.72 + 0.28 * modelA,
    true,
  );
  g.path(
    [
      [552, engTop],
      [570, engTop],
      [570, engBot],
      [552, engBot],
    ],
    P.cyan,
    2.4,
    0.72 + 0.28 * modelA,
    true,
  );

  // Live softmax probability bars (sharper at low T -> smoothly non-uniform plausible distribution at T=1.0).
  const sharpW = [0.07, 0.72, 0.14, 0.07];
  const temp1W = [0.17, 0.37, 0.27, 0.19];
  const barColors: readonly [string, string][] = [
    [P.cyan, P.blue],
    [P.green, P.cyan],
    [P.lightCyan, P.blue],
    [P.purple, P.blue],
  ];
  for (let i = 0; i < 4; i++) {
    const prob = mix(sharpW[i], temp1W[i], tempA);
    const bh = 148 * prob;
    const bx = 335 + i * 54;
    const by = 415 - bh;
    g.gradRect([bx, by, 38, bh], barColors[i][0], barColors[i][1], {
      dir: 'y',
      line: barColors[i][0],
      st: 1.0,
      a: 0.9,
      main: true,
    });
  }
  g.line([324, 415, 546, 415], P.gloss, 1.5, 0.78);

  // Semicircular temperature dial at lower half of engine.
  const dialC: Point = [engCx, 576];
  const dialR = 88;
  g.path(arcPoints(dialC[0], dialC[1], dialR, Math.PI, 2 * Math.PI, 44), P.gloss, 2.4, 0.88, true);
  for (let k = 0; k <= 8; k++) {
    const ang = Math.PI + (Math.PI * k) / 8;
    const pOut: Point = [dialC[0] + dialR * Math.cos(ang), dialC[1] + dialR * Math.sin(ang)];
    const pIn: Point = [dialC[0] + (dialR - 11) * Math.cos(ang), dialC[1] + (dialR - 11) * Math.sin(ang)];
    g.line([pIn[0], pIn[1], pOut[0], pOut[1]], P.white, 1.8, 0.8);
  }
  const needleAng = Math.PI + Math.PI * mix(0.16, 0.56, tempA);
  const needleTip: Point = [
    dialC[0] + (dialR - 16) * Math.cos(needleAng),
    dialC[1] + (dialR - 16) * Math.sin(needleAng),
  ];
  g.line([dialC[0], dialC[1], needleTip[0], needleTip[1]], P.gold, 3.6, 0.95);
  g.dot(dialC[0], dialC[1], 7, P.gold, 0.95);
  g.tex('T = 1.0', engCx, 624, 30, 'formula', {color: P.gold, a: tempA, write: tempA});

  // 3. Four probability-weighted flow ribbons & distinct candidate strips (NO empty grey lines!).
  const ys = [232, 380, 528, 676] as const;
  const profiles: readonly (readonly number[])[] = [
    [0.82, 0.44, 0.68, 0.52],
    [0.95, 0.88, 0.76, 0.91],
    [0.64, 0.92, 0.58, 0.79],
    [0.52, 0.74, 0.86, 0.48],
  ];
  const stripGrads: readonly [string, string][] = [
    [P.blue, P.cyan],
    [P.green, P.cyan],
    [P.cyan, P.lightCyan],
    [P.blue, P.purple],
  ];

  ys.forEach((cy, i) => {
    const p0: Point = [576, 455];
    const p1: Point = [892, cy];
    const c1: Point = [710, 455];
    const c2: Point = [760, cy];
    const w = temp1W[i];
    const strokeW = 1.6 + w * 11;
    g.bezier(p0, c1, c2, p1, stripGrads[i][1], {
      st: strokeW,
      a: 0.25 + 0.62 * sampleA,
      t: Math.max(0.08, sampleA),
      main: true,
    });

    // Traveling sampling pulse dot along each curve during `sample`.
    const pulseA = sampleA * (1 - sampleA) * 4;
    if (pulseA > 0.01) {
      const u = sampleA;
      const mu = 1 - u;
      const pxPos =
        mu ** 3 * p0[0] + 3 * mu ** 2 * u * c1[0] + 3 * mu * u ** 2 * c2[0] + u ** 3 * p1[0];
      const pyPos =
        mu ** 3 * p0[1] + 3 * mu ** 2 * u * c1[1] + 3 * mu * u ** 2 * c2[1] + u ** 3 * p1[1];
      g.dot(pxPos, pyPos, 6.5, P.gold, pulseA, false, i === 1 ? 6 : 0);
    }

    // Articulated candidate semantic-feature strip (vibrant color bars + probability badge).
    const cardA = 0.22 + 0.78 * sampleA;
    const sx = 910;
    const isWin = i === 1;
    const isLose = i === 2;
    const highlightA = isWin ? choiceA : 0;

    // Left accent spine of candidate strip.
    g.gradRect([sx, cy - 42, 8, 84], stripGrads[i][0], stripGrads[i][1], {
      dir: 'y',
      line: stripGrads[i][1],
      st: 0,
      a: cardA,
      main: true,
    });
    // Subtle luminous horizontal profile tracks showing distinct stylistic signatures.
    profiles[i].forEach((len, j) => {
      const ty = cy - 30 + j * 18;
      g.gradRect([sx + 74, ty, 198 * len, 9], stripGrads[i][0], stripGrads[i][1], {
        dir: 'x',
        line: stripGrads[i][1],
        st: 0.4,
        a: (0.45 + 0.42 * distinctA) * cardA,
        main: false,
      });
    });

    // Probability share readout on right of candidate strip.
    g.text(w.toFixed(2), sx + 300, cy, 22, 'number', {
      align: 'left',
      font: 'math',
      color: isWin ? P.gold : P.gloss,
      a: cardA * (0.5 + 0.5 * distinctA),
    });

    // Subtle winning gold crown ring around y_2 when chosen by rater.
    if (highlightA > 0) {
      g.rect([sx - 6, cy - 48, 366, 96], P.gold, 2.2, highlightA, false);
    }

    // Route y_2 and y_3 smoothly to the side-by-side human rater lens.
    if (isWin || isLose) {
      const targetY = isWin ? 404 : 514;
      g.bezier([1288, cy], [1365, cy], [1380, targetY], [1462, targetY], isWin ? P.green : P.purple, {
        st: isWin ? 3.4 : 2.6,
        a: raterA,
        t: raterA,
        arrow: true,
      });
    }
  });

  // Direct g.tex candidate labels (zero [TEX-RAW] array literals).
  const lblA = 0.25 + 0.75 * sampleA;
  g.tex('y_{1}', 948, ys[0], 28, 'formula', {color: P.white, a: lblA});
  g.tex('y_{2}', 948, ys[1], 28, 'formula', {color: P.green, a: lblA});
  g.tex('y_{3}', 948, ys[2], 28, 'formula', {color: P.lightCyan, a: lblA});
  g.tex('y_{4}', 948, ys[3], 28, 'formula', {color: P.white, a: lblA});

  g.text('合理且各异的候选回复', 1090, 772, 26, 'anchor', {color: P.lightCyan, a: distinctA});

  // 4. Open Luminous Human Preference Comparator (NO glass box!).
  const rCx = 1615;
  g.text('人类评审', rCx, 286, 28, 'anchor', {color: P.purple, a: 0.25 + 0.75 * raterA});
  g.path(arcPoints(rCx, 462, 134, 0, 2 * Math.PI, 64), P.purple, 2.4, 0.20 + 0.62 * raterA, true);
  g.path(arcPoints(rCx, 462, 122, 0, 2 * Math.PI, 64), P.magenta, 1.2, 0.12 + 0.28 * raterA, false);

  // Unified LaTeX preference relations (zero hand-stitched fragments!).
  g.tex(`\\textcolor{${P.green}}{y_{2}} \\;\\succ\\; \\textcolor{${P.gloss}}{y_{3}}`, rCx, 434, 42, 'formula', {
    a: choiceA,
    write: choiceA,
  });
  g.tex(`\\textcolor{${P.green}}{y_{w}} \\;\\succ\\; \\textcolor{${P.coral}}{y_{l}}`, rCx, 510, 34, 'formula', {
    a: choiceA,
  });
  g.dot(1466, 404, 8, P.gold, choiceA, false, 7);
}

// Scene 8: ranking_becomes_a_score — Discrete Preference Bridge -> Bradley-Terry Sigmoid Curve.
export function ranking(g: Stage, b: Clock) {
  const clicksA = b.fade('clicks', 0.85);
  const winA = b.fade('winner', 0.8);
  const modelA = b.fade('model', 0.9);
  const inferA = b.fade('infer', 0.95);
  const sigA = b.fade('sigmoid', 1.65);
  const tieA = b.fade('tie', 0.85);
  const trainedA = b.fade('trained', 0.85);
  const climbA = b.fade('climb', 1.65);

  // Left side: Discrete pairwise human clicks (NO glass cards, NO grey placeholder lines).
  g.text('离散胜负比较', 378, 198, 28, 'anchor', {color: P.purple, a: 0.7 + 0.3 * clicksA});

  const pairYs = [292, 412, 532] as const;
  const winLens = [175, 198, 162];
  const loseLens = [125, 146, 118];
  pairYs.forEach((pyRow, idx) => {
    const active = idx === 1 ? 1 : 0.62;
    const rowA = (0.35 + 0.65 * clicksA) * active;
    // Winner luminous bar (green -> cyan).
    g.gradRect([186, pyRow - 28, winLens[idx], 24], P.green, P.cyan, {
      dir: 'x',
      line: P.green,
      st: 1.0,
      a: rowA,
      main: true,
    });
    // Loser luminous bar (coral -> purple).
    g.gradRect([186, pyRow + 6, loseLens[idx], 22], P.coral, P.purple, {
      dir: 'x',
      line: P.coral,
      st: 0.9,
      a: rowA * 0.82,
      main: true,
    });
    // Crisp preference comparison badge on right of each pair.
    g.tex(`\\textcolor{${P.green}}{y_{w}} \\succ \\textcolor{${P.coral}}{y_{l}}`, 484, pyRow, 28, 'formula', {
      a: rowA * (idx === 1 ? Math.max(0.45, winA) : 0.75),
    });
  });

  // Hero discrete preference summary beneath the stack.
  g.tex(`\\textcolor{${P.green}}{y_{w}} \\;\\succ\\; \\textcolor{${P.coral}}{y_{l}}`, 378, 668, 42, 'formula', {
    a: winA,
    write: winA,
  });

  // Optical statistical bridge ribbon (discrete clicks -> continuous Bradley-Terry curve).
  g.zoomRibbon([595, 595, 310], [820, 820, 455], P.purple, {
    fill2: P.cyan,
    line: P.purple,
    st: 1.6,
    a: 0.55 * inferA,
    fillAlpha: 0.2,
    t: inferA,
    main: false,
  });
  g.bezier([595, 455], [685, 455], [735, 455], [820, 455], P.purple, {
    st: 3.4,
    a: inferA,
    t: inferA,
    arrow: true,
  });

  // Right stage: Bradley-Terry Sigmoid Coordinate Plane (main apparatus).
  const x0 = 885;
  const x1 = 1715;
  const bottom = 702;
  const top = 236;
  const sigmoid = (u: number) => 1 / (1 + Math.exp(-8.2 * (u - 0.5)));
  const at = (u: number): Point => [mix(x0, x1, u), mix(bottom, top, sigmoid(u))];
  const mid = at(0.5);

  g.line([x0, bottom, x1 + 26, bottom], P.white, 2.0, 0.92, true, true);
  g.line([x0, bottom, x0, top - 22], P.white, 2.0, 0.92, true, true);
  g.line([x0, top, x1, top], P.axis, 1.1, 0.35, false, false, true);
  g.tex('1', x0 - 24, top, 24, 'formula', {color: P.gloss, align: 'right'});

  // Top hero Bradley-Terry equation.
  g.tex(
    `P(y_{1} \\succ y_{2} \\mid x) = \\sigma\\!\\big(\\textcolor{${P.gold}}{r_{\\phi}(x, y_{1}) - r_{\\phi}(x, y_{2})}\\big)`,
    1300,
    124,
    35,
    'formula',
    {a: modelA, write: modelA},
  );
  g.tex('P(y_{1} \\succ y_{2} \\mid x)', x0 + 8, 198, 25, 'formula', {color: P.gloss, align: 'left'});
  g.tex('r_{1} - r_{2}', x1 + 12, bottom + 44, 28, 'formula', {color: P.gold, align: 'right'});

  // Ghost guide curve + luminous animated sigmoid ribbon & fill.
  g.path(trace(at, 1, 90), P.purple, 2.0, 0.22 * modelA, false);
  if (sigA > 0.02) {
    const activePts = trace(at, sigA, 90);
    g.poly(areaUnder(activePts, bottom - 1), {
      fill: P.purple,
      fill2: P.blue,
      a: 0.22 * sigA,
      fillAlpha: 0.78,
      main: false,
    });
    g.path(activePts, P.purple, 4.6, sigA, true);
  }

  // Tie equilibrium crosshairs at (0, 1/2) cleanly spaced from axes.
  g.line([x0, mid[1], mid[0], mid[1]], P.gloss, 1.6, 0.75 * tieA, false, false, true);
  g.line([mid[0], mid[1], mid[0], bottom], P.gloss, 1.6, 0.75 * tieA, false, false, true);
  g.tex('\\frac{1}{2}', x0 - 28, mid[1], 28, 'formula', {color: P.white, align: 'right', a: tieA});
  g.tex('0', mid[0], bottom + 42, 26, 'formula', {color: P.white, a: tieA});

  // Hero gold dot pauses at tie (0, 1/2), then climbs smoothly up the reward slope.
  const uDot = 0.5 + 0.34 * climbA;
  const pDot = at(uDot);
  if (climbA > 0.02) {
    const climbPts = trace(t => at(mix(0.5, uDot, t)), 1, 40);
    g.path(climbPts, P.gold, 3.6, climbA, false);
  }
  g.dot(pDot[0], pDot[1], 9, P.gold, tieA, false, 8);

  // Clean bottom-right continuous reward model readout.
  texWithGloss(g, '连续奖励打分器', 'r_{\\phi}(x, y)', 1730, 822, 28, {
    align: 'right',
    glossColor: P.gloss,
    texColor: P.gold,
    a: trainedA,
  });
}
