// Stanford CS229 L01 · Act 3 (ML Strategy, Learning Theory & Deep Learning)
// Refined 3B1B Cinema v3 — 8 scenes matching Act 2 benchmark quality & VISUAL_CONSTITUTION_v3.
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurfaces3D,
  makeCam3D,
  type Surface3DSpec,
  type Vec3,
} from '../../cinema3d';
import {
  bilingualAnchor,
  breatheCam,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  on,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  BLIND_LOOPS,
  CPP_LINES,
  ERROR_PARETO,
  FLAME_SEGMENTS,
  LABELED_ISLAND,
  MAGIC_TO_GRID,
  NEBULA_CLUSTERS,
  SYSTEMATIC_PIVOTS,
  UNLABELED_NEBULA,
  blindTrajectory,
  mlDiagnosedCurve,
  mlRun1Curve,
  optimalCapacityU,
  paperTestError,
  paperTrainLoss,
  sampleTestError,
  sampleTrainLoss,
  systematicTrajectory,
  testSurface3D,
  trainSurface3D,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ===========================================================================
// s01 (#17) · same_algo_different_fate (1598f)
// Twin diverging 6-month trajectories from the exact same algorithm core
// ===========================================================================
const FATE_AX = createAxes2D({
  x0: 275,
  y0: 748,
  x1: 1715,
  y1: 185,
  xRange: [0, 6],
  yRange: [0, 100],
});

function sameAlgoDifferentFate(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.55);
  const tCore = on(b, 'algoCore', 44);
  const tTeams = on(b, 'twoTeams', 42);
  const tSame = on(b, 'sameAlgo', 38);
  const tDiv = on(b, 'diverge', 140);
  const tSix = on(b, 'sixMonths', 56);
  const tStall = on(b, 'stalled', 46);
  const tVet = on(b, 'veteran', 50);
  const tDay1 = on(b, 'dayOne', 48);

  // Understated floating bilingual anchor (zero PPT header/rule/pill)
  bilingualAnchor(g, 'Same Algorithm', '同一算法 · 两条截然不同的 6 个月轨迹', 960, 96, intro * 0.94, {
    size: 25,
    enColor: P.lightCyan,
    zhColor: P.gloss,
  });

  // Coordinate plane: Time (0 -> 6 Months) vs System Performance (0 -> 100%)
  drawAxes2D(g, FATE_AX, {
    a: intro,
    xTicks: [0, 1, 2, 3, 4, 5, 6],
    yTicks: [20, 40, 60, 80, 100],
    xFmt: v => `${v}m`,
    yFmt: v => `${v}%`,
    gridAlpha: 0.13,
    main: true,
  });

  safeText(g, 'Time · 时间（0 → 6 Months）', (FATE_AX.x0 + FATE_AX.x1) * 0.5, FATE_AX.y0 + 58, 22, 'gloss', {
    color: P.gloss,
    a: intro * 0.88,
  });
  safeText(g, 'System Performance · 系统真实表现', FATE_AX.x0 + 18, FATE_AX.y1 - 36, 21, 'gloss', {
    color: P.gloss,
    a: intro * 0.88,
    align: 'left',
  });

  // Shared Luminous Algorithm Core at (Month 0, 34%)
  const originX = FATE_AX.px(0);
  const originY = FATE_AX.py(34);
  const corePulse = 0.5 + 0.5 * Math.sin(b.frame * 0.06);
  const coreA = Math.max(intro * 0.75, tCore);
  drawRing(g, originX, originY, 34 + 3 * corePulse, P.cyan, {
    st: 2.6,
    a: coreA * 0.92,
    glow: 12 + 4 * tSame,
    main: true,
  });
  drawRing(g, originX, originY, 48 + 4 * corePulse, P.blue, {
    st: 1.4,
    a: coreA * 0.48,
    glow: 6,
  });
  g.tex(`\\textcolor{${P.cyan}}{h_\\theta(x)}`, originX - 96, originY, 30, 'formula', {
    a: coreA,
    align: 'center',
    glow: 8,
  });
  safeText(g, '同一算法起点', originX - 96, originY + 46, 20, 'gloss', {
    color: P.lightCyan,
    a: Math.max(tCore * 0.85, tSame),
  });

  // Smooth progression along [0, 6] months (starts gentle at twoTeams, sweeps full on diverge)
  const sweepProg = clamp(tTeams * 0.16 + tDiv * 0.84);

  // Team A (Upper emerald trajectory: systematic error diagnosis & steady climb)
  if (sweepProg > 0.005) {
    drawCurve2D(g, FATE_AX, systematicTrajectory, {
      steps: 110,
      color: P.green,
      st: 4.2,
      a: clamp(sweepProg * 1.4),
      t: sweepProg,
      glow: 14,
      main: true,
    });

    // Moving luminous tip on Team A
    const mTip = mix(0, 6, sweepProg);
    const yTip = systematicTrajectory(mTip);
    drawGlowDot(g, FATE_AX.px(mTip), FATE_AX.py(yTip), 7.5, P.green, {
      a: clamp(sweepProg * 1.5),
      glow: 14,
    });

    // Three golden diagnostic pivot beacons along Team A's ascent (aligned above-left for generous clearance off rising curve!)
    for (const pv of SYSTEMATIC_PIVOTS) {
      const pReach = ease((mTip - pv.month) / 0.35);
      if (pReach <= 0.005) continue;
      const sx = FATE_AX.px(pv.month);
      const sy = FATE_AX.py(systematicTrajectory(pv.month));
      drawRing(g, sx, sy, mix(18, 12, pReach), P.gold, {
        st: 2.4,
        a: pReach * 0.9,
        glow: 10,
      });
      g.dot(sx, sy, 4.5, P.white, pReach, false, 6);
      safeText(g, pv.label, sx - 16, sy - 30, 20, 'gloss', {
        color: P.gold,
        a: pReach * 0.92,
        align: 'right',
      });
    }

    // Team A endpoint readout
    if (sweepProg > 0.86) {
      const endA = ease((sweepProg - 0.86) / 0.14);
      const ex = FATE_AX.px(6);
      const ey = FATE_AX.py(systematicTrajectory(6));
      safeText(g, 'Team A · 系统诊断', ex - 12, ey - 42, 22, 'anchor', {
        color: P.green,
        a: endA,
        align: 'right',
        weight: 700,
      });
      safeText(g, '93%', ex + 18, ey, 26, 'number', {
        color: P.green,
        a: endA,
        align: 'left',
        weight: 700,
      });
    }
  }

  // Team B (Lower coral trajectory: blind trial-and-error spiral stalling for 6 months)
  if (sweepProg > 0.005) {
    // Translucent dead-end stagnation corridor around 22%..42%
    const corrA = tSix * 0.16;
    if (corrA > 0.003) {
      const yTopC = FATE_AX.py(43);
      const yBotC = FATE_AX.py(21);
      g.gradRect(
        [FATE_AX.x0 + 4, yTopC, (FATE_AX.x1 - FATE_AX.x0) * tSix, yBotC - yTopC],
        P.coral,
        P.orange,
        {dir: 'x', line: P.coral, st: 1.0, a: corrA, main: false},
      );
    }

    // Wasteful circular trial-and-error loops along the coral track
    for (const lp of BLIND_LOOPS) {
      const mTip = mix(0, 6, sweepProg);
      const reach = ease((mTip - lp.month) / 0.45);
      if (reach <= 0.005) continue;
      const pts: Point[] = [];
      const cy = blindTrajectory(lp.month);
      const segs = 32;
      for (let i = 0; i <= segs; i++) {
        const th = lp.phase + (i / segs) * Math.PI * 2 * reach;
        const lm = lp.month + Math.cos(th) * lp.rx;
        const ly = cy + Math.sin(th) * lp.ry;
        pts.push([FATE_AX.px(lm), FATE_AX.py(ly)]);
      }
      g.path(pts, P.coral, 2.0, reach * 0.52, false, true, 6);
    }

    drawCurve2D(g, FATE_AX, blindTrajectory, {
      steps: 120,
      color: P.coral,
      st: 3.8,
      a: clamp(sweepProg * 1.4),
      t: sweepProg,
      glow: 12,
      main: true,
    });

    const mTip = mix(0, 6, sweepProg);
    const yTipB = blindTrajectory(mTip);
    drawGlowDot(g, FATE_AX.px(mTip), FATE_AX.py(yTipB), 7.5, P.coral, {
      a: clamp(sweepProg * 1.5),
      glow: 12,
    });

    if (sweepProg > 0.86) {
      const endA = ease((sweepProg - 0.86) / 0.14);
      const ex = FATE_AX.px(6);
      const ey = FATE_AX.py(blindTrajectory(6));
      safeText(g, 'Team B · 盲目试错', ex - 12, ey + 44, 22, 'anchor', {
        color: P.coral,
        a: endA,
        align: 'right',
        weight: 700,
      });
      safeText(g, '31%', ex + 18, ey, 26, 'number', {
        color: P.coral,
        a: endA,
        align: 'left',
        weight: 700,
      });
    }
  }

  // 6 Months Lost horizontal bracket + outcome gap vertical span
  if (tSix > 0.005) {
    const bx0 = FATE_AX.px(0.12);
    const bx1 = FATE_AX.px(5.88);
    const by = FATE_AX.py(13);
    g.line([bx0, by, mix(bx0, bx1, tSix), by], P.coral, 2.2, tSix * 0.85, true, false, false, 6);
    g.line([bx0, by - 9, bx0, by + 9], P.coral, 2.2, tSix * 0.85);
    safeText(g, '6 Months Lost · 耗费 6 个月依然停滞', (bx0 + bx1) * 0.5, by - 24, 21, 'anchor', {
      color: P.coral,
      a: tSix * 0.95,
    });
  }

  if (tStall > 0.005) {
    const gx = FATE_AX.px(5.78);
    const gyTop = FATE_AX.py(systematicTrajectory(5.78)) + 18;
    const gyBot = FATE_AX.py(blindTrajectory(5.78)) - 18;
    const gyCur = mix(gyBot, gyTop, tStall);
    g.line([gx, gyBot, gx, gyCur], P.gold, 2.2, tStall * 0.82, true, false, true, 8);
    safeText(g, '+62% 差距', gx - 24, (gyTop + gyBot) * 0.5, 22, 'number', {
      color: P.gold,
      a: ease((tStall - 0.3) / 0.7),
      align: 'right',
      weight: 700,
    });
  }

  // Golden Diagnostic Magnifying Lens at Month 0.35 ("Day 1 可判死胡同")
  if (tVet > 0.005) {
    const lx = FATE_AX.px(0.45);
    const ly = FATE_AX.py(33.5);
    const lr = mix(46, 36, tVet);
    // Magnifying lens circle + precision crosshairs + diagonal handle
    drawRing(g, lx, ly, lr, P.gold, {st: 3.4, a: tVet, glow: 14, main: true});
    drawRing(g, lx, ly, lr * 0.55, P.yellow, {st: 1.4, a: tVet * 0.55, glow: 6});
    g.line([lx - lr * 0.42, ly, lx + lr * 0.42, ly], P.gold, 1.5, tVet * 0.65);
    g.line([lx, ly - lr * 0.42, lx, ly + lr * 0.42], P.gold, 1.5, tVet * 0.65);
    g.line([lx + lr * 0.72, ly + lr * 0.72, lx + lr * 1.45, ly + lr * 1.45], P.gold, 5.2, tVet, false, false, false, 10);

    // Diagnostic sightline rays forecasting the dead-end corridor from Day 1
    if (tDay1 > 0.01) {
      const rayEnd = mix(lx + 42, FATE_AX.px(2.4), tDay1);
      g.line([lx + lr + 8, ly - 10, rayEnd, FATE_AX.py(42)], P.gold, 1.6, tDay1 * 0.45, false, false, true);
      g.line([lx + lr + 8, ly + 10, rayEnd, FATE_AX.py(23)], P.gold, 1.6, tDay1 * 0.45, false, false, true);
    }

    // Crisp vertical golden pointer rising into clean upper-left breathing space (zero overlap with pivot #1!)
    const callY = FATE_AX.py(75);
    g.line([lx, ly - lr - 8, lx, callY + 24], P.gold, 2.0, tVet * 0.78, false, false, true, 6);
    safeText(g, 'Day 1 · 起点可判死胡同', lx, callY, 22, 'anchor', {
      color: P.gold,
      a: Math.max(tVet * 0.75, tDay1),
      align: 'left',
      weight: 700,
    });
  }
}

// ===========================================================================
// s02 (#18) · practitioner_decision_tree (1647f)
// Luminous 4-branch engineering decision space + systematic diagnostic beam
// ===========================================================================
function practitionerDecisionTree(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.55);
  const tCross = on(b, 'crossroads', 44);
  const tLow = on(b, 'lowPerf', 42);
  const tData = on(b, 'moreData', 46);
  const tTypes = on(b, 'dataTypes', 46);
  const tAlgo = on(b, 'switchAlgo', 46);
  const tGpu = on(b, 'fasterGpu', 46);
  const tArch = on(b, 'arch', 48);
  const tMaster = on(b, 'mastery', 64);

  bilingualAnchor(g, 'ML Strategy', '机器学习工程决策树 · Decision Space', 960, 88, intro * 0.94, {
    size: 25,
    enColor: P.gold,
    zhColor: P.gloss,
  });

  // Left Root Node: Low Performance Diagnostic Trigger
  const rootX = 245;
  const rootY = 472;
  const alertPulse = 0.5 + 0.5 * Math.sin(b.frame * 0.075);
  const rootR = 54;

  // Dual-layer smooth crossfade of root halo from coral alert -> golden clarity on mastery
  const [coralA, goldA] = crossfade(tMaster);
  if (coralA > 0.01) {
    drawRing(g, rootX, rootY, rootR + 4 * alertPulse, P.coral, {
      st: 3.4,
      a: intro * coralA,
      glow: 12 + 4 * tLow,
      main: true,
    });
    drawRing(g, rootX, rootY, rootR + 18 + 6 * alertPulse, P.coral, {
      st: 1.4,
      a: intro * 0.42 * coralA,
      glow: 6,
    });
  }
  if (goldA > 0.01) {
    drawRing(g, rootX, rootY, rootR + 2 * alertPulse, P.gold, {
      st: 3.6,
      a: intro * goldA,
      glow: 16,
      main: true,
    });
  }
  safeText(g, '62%', rootX, rootY, 32, 'number', {
    color: P.white,
    a: intro,
    weight: 700,
  });
  safeText(g, 'Low Accuracy', rootX, rootY + 90, 21, 'anchor', {
    color: P.gloss,
    a: intro * 0.9,
  });
  safeText(g, '效果不理想', rootX, rootY + 118, 20, 'gloss', {
    color: P.coral,
    a: intro * (0.45 + 0.55 * coralA),
  });

  // 4 Primary Engineering Branches
  const branches: readonly {
    id: string;
    y: number;
    color: string;
    en: string;
    zh: string;
    t: number;
    isOptimal: boolean;
    leaves: readonly {dy: number; label: string; t: number; isWinner?: boolean}[];
  }[] = [
    {
      id: 'data',
      y: 204,
      color: P.cyan,
      en: 'More Data',
      zh: '采集更多数据',
      t: tData,
      isOptimal: true,
      leaves: [
        {dy: -54, label: '长尾难例 · Edge Cases', t: tTypes, isWinner: true},
        {dy: 0, label: '均衡分布 · Balanced', t: tTypes},
        {dy: 54, label: '去噪清洗 · Clean Labels', t: tTypes},
      ],
    },
    {
      id: 'algo',
      y: 386,
      color: P.purple,
      en: 'Switch Algorithm',
      zh: '更换学习算法',
      t: tAlgo,
      isOptimal: false,
      leaves: [
        {dy: -32, label: '正则化 · Regularization', t: tAlgo},
        {dy: 32, label: '特征工程 · Features', t: tAlgo},
      ],
    },
    {
      id: 'gpu',
      y: 562,
      color: P.gold,
      en: 'Faster GPUs',
      zh: '更强算力与时长',
      t: tGpu,
      isOptimal: false,
      leaves: [
        {dy: -32, label: '延长训练 · Longer Run', t: tGpu},
        {dy: 32, label: '扩大批大小 · Batch Size', t: tGpu},
      ],
    },
    {
      id: 'arch',
      y: 740,
      color: P.green,
      en: 'Architecture',
      zh: '切换模型架构',
      t: tArch,
      isOptimal: false,
      leaves: [
        {dy: -50, label: 'Neural Net · 神经网络', t: tArch},
        {dy: 0, label: 'SVM · 支持向量机', t: tArch},
        {dy: 50, label: 'Logistic Reg · 逻辑回归', t: tArch},
      ],
    },
  ];

  const midX = 875;
  const leafX = 1480;

  // Dim base tree skeleton visible gently once crossroads arrives, then each branch blooms on cue
  for (let bi = 0; bi < branches.length; bi++) {
    const br = branches[bi];
    const baseVis = Math.max(intro * 0.25, tCross * 0.42, br.t);
    // 3B1B spotlighting on mastery: winning branch stays blazing 1.0, others gracefully recede to 0.24
    const spot = br.isOptimal ? 1 : mix(1, 0.24, tMaster);
    const a = baseVis * spot;

    // Sweeping cubic Bezier curve from Root -> Primary Engineering Node
    const p0: Point = [rootX + rootR + 8, rootY];
    const c1: Point = [rootX + 230, rootY];
    const c2: Point = [midX - 240, br.y];
    const p1: Point = [midX - 18, br.y];

    const growT = clamp(0.28 * intro + 0.72 * Math.max(tCross, br.t));
    g.bezier(p0, c1, c2, p1, br.color, {
      st: br.isOptimal ? mix(3.0, 4.6, tMaster) : 2.8,
      a: a * 0.92,
      t: growT,
      arrow: true,
      glow: br.isOptimal ? mix(6, 16, Math.max(br.t, tMaster)) : 6 * br.t * spot,
      main: true,
    });

    // Travelling pulse particle along active Bezier branch (pure floating-point cubic eval)
    if (br.t > 0.2) {
      const u = ((b.frame * 0.015 + bi * 0.27) % 1);
      const mu = 1 - u;
      const px = mu * mu * mu * p0[0] + 3 * mu * mu * u * c1[0] + 3 * mu * u * u * c2[0] + u * u * u * p1[0];
      const py = mu * mu * mu * p0[1] + 3 * mu * mu * u * c1[1] + 3 * mu * u * u * c2[1] + u * u * u * p1[1];
      g.dot(px, py, br.isOptimal ? 5.2 : 3.8, br.color, a * Math.sin(u * Math.PI), false, 10);
    }

    // Clean geometric branch node (glowing dot + ring, ZERO card boxes!)
    drawGlowDot(g, midX, br.y, 10, br.color, {a, glow: 10 * spot, main: true});
    drawRing(g, midX, br.y, 18, br.color, {st: 2.0, a: a * 0.75, glow: 6 * spot});
    safeText(g, br.en, midX + 32, br.y - 14, 24, 'anchor', {
      color: br.color,
      a,
      align: 'left',
      weight: 700,
    });
    safeText(g, br.zh, midX + 32, br.y + 18, 20, 'gloss', {
      color: P.gloss,
      a: a * 0.92,
      align: 'left',
    });

    // Sub-branches radiating cleanly to the right (x = 1110 -> 1480)
    const subStart = midX + 235;
    for (let li = 0; li < br.leaves.length; li++) {
      const lf = br.leaves[li];
      const lVis = Math.max(tCross * 0.25, lf.t);
      if (lVis <= 0.005) continue;
      const ly = br.y + lf.dy;
      const lSpot = lf.isWinner ? 1 : mix(1, 0.22, tMaster);
      const la = lVis * lSpot;

      g.bezier(
        [subStart, br.y],
        [subStart + 72, br.y],
        [leafX - 88, ly],
        [leafX - 16, ly],
        lf.isWinner && tMaster > 0.3 ? P.gold : br.color,
        {
          st: lf.isWinner ? mix(2.2, 3.6, tMaster) : 1.9,
          a: la * 0.85,
          t: clamp(0.35 + 0.65 * lf.t),
          arrow: false,
          dashed: !lf.isWinner && tMaster > 0.2,
          glow: lf.isWinner ? 12 * tMaster : 4 * lSpot,
          main: li === 0 || li === br.leaves.length - 1,
        },
      );
      drawGlowDot(g, leafX, ly, lf.isWinner ? mix(6, 8.5, tMaster) : 5.5, lf.isWinner && tMaster > 0.4 ? P.gold : br.color, {
        a: la,
        glow: lf.isWinner ? 12 : 4,
      });
      safeText(g, lf.label, leafX + 22, ly, 20, 'gloss', {
        color: lf.isWinner && tMaster > 0.4 ? P.gold : P.white,
        a: la * 0.94,
        align: 'left',
      });
    }
  }

  // Golden Systematic Diagnosis Beam callout on mastery
  if (tMaster > 0.05) {
    const ma = ease((tMaster - 0.05) / 0.7);
    safeText(g, '系统诊断锁准主枝 · Systematic Choice', 1350, 826, 22, 'anchor', {
      color: P.gold,
      a: ma * 0.96,
      weight: 700,
    });
  }
}

// ===========================================================================
// s03 (#19) · delete_syntax_errors_analogy (1629f)
// Authentic C++ Delete-Syntax-Error Collapse vs ML Run-1 Reality & Diagnosis
// ===========================================================================
const RUN1_AX = createAxes2D({
  x0: 1085,
  y0: 742,
  x1: 1800,
  y1: 218,
  xRange: [0, 500],
  yRange: [0, 100],
});

function deleteSyntaxErrorsAnalogy(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.7});
  const intro = b.intro(0.55);
  const tCpp = on(b, 'cppStory', 40);
  const tErr = on(b, 'syntaxErr', 46);
  const tDel = on(b, 'deleteLines', 56);
  const tCol = on(b, 'collapse', 48);
  const tRun1 = on(b, 'firstRun', 82);
  const tRare = on(b, 'rarelyWorks', 44);
  const tDiag = on(b, 'diagnose', 74);

  bilingualAnchor(g, 'Blind Debugging vs Systematic Diagnosis', '盲目删错 vs 系统诊断', 960, 88, intro * 0.94, {
    size: 25,
    enColor: P.lightCyan,
    zhColor: P.gloss,
  });

  // --- LEFT ZONE: Authentic Monospace C++ Code Panel (ZERO glass, ZERO gray placeholder bars!) ---
  const edX = 96;
  const edY = 175;
  const edW = 820;
  const edH = 445;

  // Subtle clean hairline boundary (not a card, sharp 0px geometric frame)
  const leftDim = mix(1, 0.56, tDiag);
  g.rect([edX, edY, edW, edH], P.axis, 1.6, intro * 0.72 * leftDim, true);
  g.line([edX, edY + 42, edX + edW, edY + 42], P.axis, 1.2, intro * 0.55 * leftDim);
  safeText(g, 'trainModel.cpp', edX + 24, edY + 21, 20, 'gloss', {
    color: P.lightCyan,
    a: intro * 0.9 * leftDim,
    align: 'left',
    font: 'mono',
  });

  // Compiler status indicator right-aligned in code header (strict phaseSwap: clean -> 3 errors -> 0 errors broken)
  const [e0Out, e1In] = phaseSwap(tErr);
  const [e1Out, e2In] = phaseSwap(tCol);
  if (intro * e0Out > 0.01) {
    safeText(g, 'g++ -O2 trainModel.cpp', edX + edW - 22, edY + 21, 20, 'gloss', {
      color: P.gloss,
      a: intro * 0.72 * e0Out * leftDim,
      align: 'right',
      font: 'mono',
    });
  }
  if (e1In * e1Out > 0.01) {
    safeText(g, '3 syntax errors', edX + edW - 22, edY + 21, 20, 'anchor', {
      color: P.coral,
      a: e1In * e1Out * leftDim,
      align: 'right',
      font: 'mono',
      weight: 700,
    });
  }
  if (e2In > 0.01) {
    safeText(g, '0 errors · Logic Destroyed', edX + edW - 22, edY + 21, 20, 'anchor', {
      color: P.orange,
      a: e2In * leftDim,
      align: 'right',
      font: 'mono',
      weight: 700,
    });
  }

  // Render all 9 authentic C++ lines (font: 'mono' required for code identifiers!)
  const lineStartY = edY + 74;
  const lineStep = 40;
  for (let i = 0; i < CPP_LINES.length; i++) {
    const row = CPP_LINES[i];
    const ly = lineStartY + i * lineStep;
    const appear = Math.max(intro * 0.65, ease((tCpp - i * 0.04) / 0.5));
    if (appear <= 0.005) continue;

    // Erased error lines strike through then gracefully vanish!
    const vanish = row.hasError ? ease((tDel - 0.45) / 0.55) : 0;
    const rowA = appear * (1 - vanish) * leftDim;

    // Subtle coral highlight strip behind error lines during syntaxErr
    if (row.hasError && tErr > 0.01 && rowA > 0.01) {
      g.gradRect([edX + 4, ly - 16, edW - 8, 32], P.coral, P.orange, {
        dir: 'x',
        line: P.coral,
        st: 0.8,
        a: tErr * 0.18 * (1 - vanish) * leftDim,
        main: false,
      });
    }

    if (rowA > 0.01) {
      // Line number
      g.text(String(row.ln), edX + 34, ly, 20, 'number', {
        color: P.axis,
        a: rowA * 0.85,
        align: 'right',
        font: 'mono',
      });
      // Smooth dual-layer color crossfade white -> coral on error lines
      const [normA, errA] = row.hasError ? crossfade(tErr) : [1, 0];
      if (normA > 0.01) {
        g.text(row.code, edX + 54, ly, 20, 'sample', {
          color: P.white,
          a: rowA * normA,
          align: 'left',
          font: 'mono',
        });
      }
      if (errA > 0.01) {
        g.text(row.code, edX + 54, ly, 20, 'sample', {
          color: P.coral,
          a: rowA * errA,
          align: 'left',
          font: 'mono',
        });
      }
      // Inline compiler error diagnostic note
      if (row.hasError && row.errNote && tErr > 0.15) {
        g.text(`// ${row.errNote}`, edX + edW - 20, ly, 20, 'gloss', {
          color: P.orange,
          a: ease((tErr - 0.15) / 0.5) * (1 - vanish) * leftDim,
          align: 'right',
          font: 'mono',
        });
      }
    }

    // Animated coral strikethrough beam slashing across deleted lines
    if (row.hasError && tDel > 0.01) {
      const slashProg = ease(tDel / 0.52);
      const slashFade = 1 - ease((tDel - 0.72) / 0.28);
      const sx0 = edX + 48;
      const sx1 = mix(sx0, edX + edW - 28, slashProg);
      g.line([sx0, ly, sx1, ly], P.coral, 3.6, slashFade * leftDim, false, false, false, 10);
    }
  }

  // Bottom-Left Collapse Readout Meter (drops from 100% logic -> 0% on deleteLines/collapse)
  const mX = edX;
  const mY = 678;
  const mW = edW;
  const mH = 26;
  const aliveFrac = 1 - 0.96 * tCol;
  g.rect([mX, mY, mW, mH], P.axis, 1.4, intro * 0.7 * leftDim, true);
  const [gA, cA] = crossfade(tCol);
  if (gA > 0.01) {
    g.gradRect([mX + 2, mY + 2, (mW - 4) * aliveFrac, mH - 4], P.cyan, P.green, {
      dir: 'x',
      line: P.cyan,
      st: 0.8,
      a: intro * 0.82 * gA * leftDim,
      main: false,
    });
  }
  if (cA > 0.01) {
    g.gradRect([mX + 2, mY + 2, Math.max(12, (mW - 4) * aliveFrac), mH - 4], P.coral, P.orange, {
      dir: 'x',
      line: P.coral,
      st: 0.8,
      a: intro * 0.9 * cA * leftDim,
      main: false,
    });
  }
  safeText(g, 'Program Integrity · 程序完整度', mX, mY - 24, 20, 'gloss', {
    color: P.gloss,
    a: intro * 0.85 * leftDim,
    align: 'left',
  });
  safeText(g, `${Math.round(aliveFrac * 100)}%`, mX + mW, mY - 24, 22, 'number', {
    color: tCol > 0.5 ? P.coral : P.cyan,
    a: intro * 0.92 * leftDim,
    align: 'right',
    weight: 700,
  });
  if (tCol > 0.25) {
    safeText(g, '删掉报错行 → 程序彻底崩塌', edX + edW * 0.5, mY + 58, 21, 'anchor', {
      color: P.coral,
      a: ease((tCol - 0.25) / 0.55) * leftDim,
    });
  }

  // --- RIGHT ZONE: Authentic ML First-Run Curve vs Diagnosed Run ---
  const rightVis = Math.max(intro * 0.35, tRun1);
  drawAxes2D(g, RUN1_AX, {
    a: rightVis,
    xTicks: [0, 100, 200, 300, 400, 500],
    yTicks: [20, 40, 60, 80, 100],
    xFmt: v => String(v),
    yFmt: v => `${v}%`,
    gridAlpha: 0.13,
    main: true,
  });
  safeText(g, 'Training Iterations · 训练迭代', (RUN1_AX.x0 + RUN1_AX.x1) * 0.5, RUN1_AX.y0 + 56, 21, 'gloss', {
    color: P.gloss,
    a: rightVis * 0.88,
  });
  safeText(g, 'Validation Accuracy · 验证准确率', RUN1_AX.x0 + 16, RUN1_AX.y1 - 36, 21, 'gloss', {
    color: P.gloss,
    a: rightVis * 0.88,
    align: 'left',
  });

  // Target 90% horizontal dashed threshold line (label left-aligned cleanly clear of Diagnosed curve!)
  const y90 = RUN1_AX.py(90);
  g.line([RUN1_AX.x0, y90, RUN1_AX.x1, y90], P.cyan, 1.8, rightVis * 0.58, false, false, true);
  safeText(g, 'Target 90%', RUN1_AX.x0 + 18, y90 - 20, 20, 'number', {
    color: P.lightCyan,
    a: rightVis * 0.85,
    align: 'left',
  });

  // Run 1 curve (flatlines at 51%)
  if (tRun1 > 0.005) {
    drawCurve2D(g, RUN1_AX, mlRun1Curve, {
      steps: 100,
      color: P.coral,
      st: 3.8,
      a: clamp(tRun1 * 1.4),
      t: tRun1,
      glow: 10,
      main: true,
    });
    const curIter = mix(0, 500, tRun1);
    drawGlowDot(g, RUN1_AX.px(curIter), RUN1_AX.py(mlRun1Curve(curIter)), 7, P.coral, {
      a: clamp(tRun1 * 1.4),
      glow: 10,
    });
  }

  if (tRare > 0.05) {
    const ra = ease((tRare - 0.05) / 0.55);
    safeText(g, 'Run 1: 51% · 首次极少奏效', RUN1_AX.px(355), RUN1_AX.py(51) + 46, 21, 'anchor', {
      color: P.coral,
      a: ra * 0.95,
    });
  }

  // Systematic Diagnostic Branch climbing smoothly to 92%!
  if (tDiag > 0.005) {
    drawCurve2D(g, RUN1_AX, mlDiagnosedCurve, {
      steps: 96,
      color: P.green,
      st: 4.2,
      a: clamp(tDiag * 1.4),
      t: tDiag,
      xMin: 140,
      xMax: 500,
      glow: 14,
      main: true,
    });
    const pivotX = RUN1_AX.px(140);
    const pivotY = RUN1_AX.py(mlRun1Curve(140));
    drawRing(g, pivotX, pivotY, 13, P.gold, {st: 2.8, a: tDiag, glow: 12});
    const endIter = mix(140, 500, tDiag);
    drawGlowDot(g, RUN1_AX.px(endIter), RUN1_AX.py(mlDiagnosedCurve(endIter)), 7.5, P.green, {
      a: clamp(tDiag * 1.4),
      glow: 14,
    });
    if (tDiag > 0.6) {
      const da = ease((tDiag - 0.6) / 0.4);
      safeText(g, 'Diagnosed · 系统诊断 92%', RUN1_AX.px(365), RUN1_AX.py(92) - 28, 22, 'anchor', {
        color: P.green,
        a: da,
        weight: 700,
      });
    }
  }
}

// ===========================================================================
// s04 (#20) · profiler_not_assembly (1730f)
// Live CPU Flame-Bar Profiler (85% Bottleneck vs 2% Blind Assembly) +
// Black Magic -> Systematic Engineering Particle Lattice Metamorphosis
// ===========================================================================
function profilerNotAssembly(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.7});
  const intro = b.intro(0.55);
  const tPerf = on(b, 'perfOpt', 40);
  const tAsm = on(b, 'blindAsm', 68);
  const tProf = on(b, 'profiler', 76);
  const tHot = on(b, 'bottleneck', 46);
  const tOpt = on(b, 'optimizeHot', 88);
  const tMagic = on(b, 'blackMagic', 58);
  const tEng = on(b, 'sysEng', 82);

  bilingualAnchor(g, 'Profiler Mindset', '先剖析 85% 主瓶颈，而非盲改 2% 汇编', 960, 86, intro * 0.94, {
    size: 25,
    enColor: P.gold,
    zhColor: P.gloss,
  });

  // --- LEFT-CENTER DUAL-TRACK CPU FLAME-BAR PROFILER (x in [108..1260], >= 48px clearance!) ---
  const barX = 110;
  const barW = 1040; // 100% runtime = 1040px
  const barH = 78;
  const topY = 235;
  const botY = 545;

  const segColors: readonly [string, string][] = [
    [P.green, P.cyan],
    [P.cyan, P.blue],
    [P.blue, P.lightCyan],
    [P.lightCyan, P.cyan],
    [P.coral, P.orange],
  ];

  // Track 1 (Top): Blind Assembly Rewrite (re-writing 2% log_fmt leaf -> total 98.5%)
  const topDim = mix(1, 0.72, tOpt);
  safeText(g, 'Blind Assembly Rewrite · 盲目手工改写汇编', barX, topY - 40, 22, 'anchor', {
    color: P.coral,
    a: intro * mix(0.75, 1, tAsm) * topDim,
    align: 'left',
    weight: 700,
  });

  // Subtle 100% baseline frame behind Top Track
  g.rect([barX, topY, barW, barH], P.axis, 1.4, intro * 0.45 * topDim, true, true);
  let curXTop = barX;
  let leafMidX = barX;
  for (let i = 0; i < FLAME_SEGMENTS.length; i++) {
    const seg = FLAME_SEGMENTS[i];
    const pctCur = mix(seg.pct, seg.blindPct, tAsm);
    const wPx = (pctCur / 100) * barW;
    const [c1, c2] = segColors[i];
    g.gradRect([curXTop + 1, topY + 2, Math.max(3, wPx - 2), barH - 4], c1, c2, {
      dir: 'x',
      line: seg.isHot ? P.coral : c1,
      st: seg.isHot ? 2.0 : 1.2,
      a: intro * (seg.isHot ? 0.92 : 0.78) * topDim,
      glow: seg.isHot ? 10 * topDim : 0,
      main: true,
    });
    if (seg.isTargetLeaf) {
      leafMidX = curXTop + wPx * 0.5;
    }
    if (seg.isHot) {
      safeText(g, 'matmulKernel()', curXTop + wPx * 0.5, topY + barH * 0.5 - 12, 24, 'anchor', {
        color: P.white,
        a: intro * topDim,
        font: 'mono',
        weight: 700,
      });
      safeText(g, '85% CPU · Untouched', curXTop + wPx * 0.5, topY + barH * 0.5 + 18, 20, 'number', {
        color: P.white,
        a: intro * 0.92 * topDim,
      });
    }
    curXTop += wPx;
  }
  // Sub-flame decorative leaf stack underneath the 5 tiny segments (real flame-graph silhouette!)
  const tinySpan = ((3 + 4 + mix(2, 0.5, tAsm) + 6) / 100) * barW;
  g.gradRect([barX + 1, topY + barH + 6, tinySpan - 2, 24], P.blue, P.cyan, {
    dir: 'x',
    line: P.lightCyan,
    st: 1,
    a: intro * 0.58 * topDim,
    main: false,
  });
  g.gradRect([barX + tinySpan + 2, topY + barH + 6, (0.85 * barW) - 4, 24], P.orange, P.coral, {
    dir: 'x',
    line: P.coral,
    st: 1,
    a: intro * 0.65 * topDim,
    main: false,
  });
  safeText(g, '98.5%', curXTop + 18, topY + barH * 0.5, 24, 'number', {
    color: P.coral,
    a: intro * mix(0.55, 1, tAsm) * topDim,
    align: 'left',
    weight: 700,
  });

  // Frantic blind rewrite pointer on the tiny 2% leaf function
  if (tAsm > 0.05) {
    const asmA = ease((tAsm - 0.05) / 0.5) * topDim;
    g.line([leafMidX, topY + barH + 66, leafMidX, topY + barH + 34], P.orange, 2.4, asmA, true, false, false, 8);
    safeText(g, 'logFmt() 2% → 0.5% · 徒劳改汇编', barX + 10, topY + barH + 86, 20, 'gloss', {
      color: P.orange,
      a: asmA,
      align: 'left',
      font: 'mono',
    });
  }

  // Track 2 (Bottom): Profiler-Guided Optimization (Laser scan locks 85% -> compresses to 17% = 1/5!)
  const botVis = Math.max(intro * 0.45, tPerf * 0.7, tProf);
  safeText(g, 'Profiler-Guided Optimization · 性能分析器精准定位', barX, botY - 40, 22, 'anchor', {
    color: P.gold,
    a: botVis * 0.96,
    align: 'left',
    weight: 700,
  });

  // 100% original ghost frame showing massive runtime saved!
  g.rect([barX, botY, barW, barH], P.axis, 1.4, botVis * 0.5, true, true);
  let curXBot = barX;
  let hotStartX = barX;
  let hotW = 0;
  const [hotCoralA, hotGreenA] = crossfade(tOpt);

  for (let i = 0; i < FLAME_SEGMENTS.length; i++) {
    const seg = FLAME_SEGMENTS[i];
    const pctCur = mix(seg.pct, seg.optPct, tOpt);
    const wPx = (pctCur / 100) * barW;
    const [c1, c2] = segColors[i];

    if (seg.isHot) {
      hotStartX = curXBot;
      hotW = wPx;
      // Smooth dual-layer crossfade: Coral 85% bottleneck -> Emerald 17% optimized!
      if (hotCoralA > 0.01) {
        g.gradRect([curXBot + 1, botY + 2, Math.max(6, wPx - 2), barH - 4], P.coral, P.orange, {
          dir: 'x',
          line: P.gold,
          st: mix(1.8, 3.0, tHot),
          a: botVis * 0.94 * hotCoralA,
          glow: 12 * Math.max(0.4, tHot) * hotCoralA,
          main: true,
        });
      }
      if (hotGreenA > 0.01) {
        g.gradRect([curXBot + 1, botY + 2, Math.max(6, wPx - 2), barH - 4], P.green, P.cyan, {
          dir: 'x',
          line: P.green,
          st: 2.4,
          a: botVis * 0.96 * hotGreenA,
          glow: 14 * hotGreenA,
          main: true,
        });
      }
      // Inside label (cleanly switches via phaseSwap so it never overflows compressed 17% bar!)
      const [wideLblOut, compLblIn] = phaseSwap(tOpt);
      if (wideLblOut > 0.01) {
        safeText(g, 'matmulKernel() · 85%', curXBot + wPx * 0.5, botY + barH * 0.5, 24, 'anchor', {
          color: P.white,
          a: botVis * wideLblOut,
          font: 'mono',
          weight: 700,
        });
      }
      if (compLblIn > 0.01) {
        safeText(g, '17%', curXBot + wPx * 0.5, botY + barH * 0.5, 24, 'number', {
          color: P.white,
          a: botVis * compLblIn,
          weight: 700,
        });
      }
    } else {
      g.gradRect([curXBot + 1, botY + 2, Math.max(3, wPx - 2), barH - 4], c1, c2, {
        dir: 'x',
        line: c1,
        st: 1.2,
        a: botVis * 0.78,
        main: true,
      });
    }
    curXBot += wPx;
  }

  // Golden Profiler Laser Scanner sweeping cleanly left -> right across Track 2
  const scanWindow = tProf * (1 - ease((tOpt - 0.1) / 0.3));
  if (scanWindow > 0.01) {
    const scanX = mix(barX, barX + barW * 0.92, ease(tProf));
    g.line([scanX, botY - 18, scanX, botY + barH + 18], P.gold, 3.6, scanWindow, false, false, false, 16);
    g.dot(scanX, botY - 18, 5, P.gold, scanWindow, false, 10);
    g.dot(scanX, botY + barH + 18, 5, P.gold, scanWindow, false, 10);
  }

  // Golden Target Lock Bracket around the 85% Hotspot
  if (tHot > 0.05) {
    const ha = ease((tHot - 0.05) / 0.45);
    g.rect([hotStartX - 3, botY - 5, hotW + 6, barH + 10], P.gold, 2.6, ha * mix(1, 0.45, tOpt), false, false, 10);
  }

  // Massive Saved Time Span + 3.1x Speedup Callout cleanly inside the freed bar space!
  if (tOpt > 0.25) {
    const oa = ease((tOpt - 0.25) / 0.55);
    const savedX0 = curXBot + 20;
    const savedX1 = barX + barW - 8;
    const midSavedY = botY + barH * 0.5;
    g.line([savedX1, midSavedY, savedX0, midSavedY], P.green, 2.8, oa * 0.9, true, false, true, 10);
    safeText(g, '85% → 17% (1/5)', (savedX0 + savedX1) * 0.5, midSavedY - 24, 24, 'number', {
      color: P.gold,
      a: oa,
      weight: 700,
    });
    safeText(g, 'Total: 32% · 3.1× Speedup', (savedX0 + savedX1) * 0.5, midSavedY + 22, 22, 'anchor', {
      color: P.green,
      a: oa,
      weight: 700,
    });
  }

  // Subtle horizontal time ticks below bottom flame bar
  for (const p of [0, 25, 50, 75, 100]) {
    const tx = barX + (p / 100) * barW;
    g.line([tx, botY + barH + 6, tx, botY + barH + 15], P.axis, 1.5, botVis * 0.7);
    safeText(g, `${p}%`, tx, botY + barH + 34, 20, 'number', {color: P.gloss, a: botVis * 0.8});
  }

  // --- RIGHT ZONE (x in [1365..1845]): Black Magic -> Systematic Engineering Lattice Morph! ---
  const rightA = Math.max(intro * 0.2, tMagic);
  if (rightA > 0.01) {
    const morphT = tEng;
    const [mA, eA] = crossfade(morphT);

    // Subtle crystalline lattice edges fading in as particles snap smoothly into engineering order!
    if (eA > 0.02) {
      for (let r = 0; r < 6; r++) {
        const y = mix(285, 655, r / 5);
        g.line([1420, y, 1790, y], P.cyan, 1.3, rightA * 0.42 * eA, false, r === 0 || r === 5);
      }
      for (let c = 0; c < 6; c++) {
        const x = mix(1420, 1790, c / 5);
        g.line([x, 285, x, 655], P.cyan, 1.3, rightA * 0.42 * eA, false, c === 0 || c === 5);
      }
    }

    // Chaotic swirling purple filaments fading out during Black Magic -> Systematic Engineering
    if (mA > 0.02) {
      for (let k = 0; k < 10; k++) {
        const pA = MAGIC_TO_GRID[k * 3];
        const pB = MAGIC_TO_GRID[(k * 3 + 7) % 36];
        const wobA = Math.sin(b.frame * 0.04 + pA.seed) * 14 * (1 - morphT);
        const wobB = Math.cos(b.frame * 0.04 + pB.seed) * 14 * (1 - morphT);
        g.line(
          [pA.chaos[0] + wobA, pA.chaos[1] - wobA, pB.chaos[0] + wobB, pB.chaos[1] + wobB],
          P.purple,
          1.4,
          rightA * 0.4 * mA,
          false,
          false,
          true,
        );
      }
    }

    // 36 smoothly gliding particles (pure floating-point mix, ZERO snapping!)
    for (let i = 0; i < MAGIC_TO_GRID.length; i++) {
      const pt = MAGIC_TO_GRID[i];
      const swirlX = Math.cos(b.frame * 0.032 + pt.seed) * 16 * (1 - morphT);
      const swirlY = Math.sin(b.frame * 0.038 + pt.seed * 1.3) * 16 * (1 - morphT);
      const px = mix(pt.chaos[0] + swirlX, pt.grid[0], morphT);
      const py = mix(pt.chaos[1] + swirlY, pt.grid[1], morphT);
      if (mA > 0.01) {
        drawGlowDot(g, px, py, 5.2, P.purple, {a: rightA * mA * 0.9, glow: 10});
      }
      if (eA > 0.01) {
        drawGlowDot(g, px, py, 5.4, i % 7 === 0 ? P.gold : P.cyan, {a: rightA * eA * 0.95, glow: 8, main: i === 0 || i === 35});
      }
    }

    // Strictly mutually-exclusive phaseSwap caption below constellation
    const [magicCapOut, engCapIn] = phaseSwap(tEng);
    if (magicCapOut > 0.01) {
      safeText(g, 'Black Magic · 直觉黑魔法', 1605, 742, 22, 'anchor', {
        color: P.purple,
        a: rightA * magicCapOut,
        weight: 700,
      });
    }
    if (engCapIn > 0.01) {
      safeText(g, 'Systematic Engineering', 1605, 728, 22, 'anchor', {
        color: P.cyan,
        a: rightA * engCapIn,
        weight: 700,
      });
      safeText(g, '严谨可复现的系统工程', 1605, 760, 20, 'gloss', {
        color: P.gloss,
        a: rightA * engCapIn * 0.92,
      });
    }
  }
}

// ===========================================================================
// s05 (#21) · train_loss_vs_test_error (1943f) — WARM PAPER CARD #2 (#F2F1EC)
// Ma & Ng, CS229 Notes, Ch. 8, p. 115 · Eq. 8.1 J(theta) vs L(theta)
// ===========================================================================
const PAPER_CAP_AX = createAxes2D({
  x0: 270,
  y0: 750,
  x1: 870,
  y1: 500,
  xRange: [0, 1],
  yRange: [0, 0.95],
});

const PAPER_N_AX = createAxes2D({
  x0: 1030,
  y0: 750,
  x1: 1650,
  y1: 500,
  xRange: [0, 1],
  yRange: [0, 0.95],
});

function trainLossVsTestError(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.4});
  const intro = b.intro(0.55);
  const tCh8 = on(b, 'ch8', 40);
  const wTrain = on(b, 'trainJ', 48);
  const tTrain = on(b, 'trainJ', 36);
  const tDist = on(b, 'testDist', 40);
  const wTest = on(b, 'testL', 48);
  const tTest = on(b, 'testL', 36);
  const tEq = on(b, 'eqBody', 44);
  const tGap = on(b, 'gapPlot', 72);

  // Scholarly Warm Paper Plate (#F2F1EC, 1px #C8C6BE edge via g.paper(), y <= 844 << 890!)
  g.paper([150, 96, 1620, 748], intro);

  const ink = P.bg; // Crisp black academic ink on warm paper

  // Running book-page header rule (authentic scholarly plate typography, NOT a PPT slide header)
  safeText(g, 'Chapter 8 · Generalization & Learning Theory', 210, 142, 21, 'source', {
    color: P.axis,
    a: intro * Math.max(0.65, tCh8),
    align: 'left',
  });
  safeText(g, 'Eq. 8.1', 1710, 142, 21, 'source', {
    color: P.axis,
    a: intro * Math.max(0.65, tCh8),
    align: 'right',
  });
  g.line([210, 168, 1710, 168], P.axis, 1.2, intro * 0.55);

  // --- UPPER SECTION: Unified Single-Call Color-Coded g.tex Equations ---
  // Row 1: Empirical Training Loss J(theta) (finishes writing at 594+48 = 642 << stableFrame 940!)
  if (wTrain > 0.005) {
    safeText(g, 'Empirical Training Loss', 216, 232, 22, 'anchor', {
      color: P.blue,
      a: tTrain,
      align: 'left',
      weight: 700,
    });
    safeText(g, '训练集经验代价函数（手段）', 216, 266, 20, 'gloss', {
      color: P.axis,
      a: tTrain * 0.92,
      align: 'left',
    });
    g.tex(`\\textcolor{${P.blue}}{J(\\theta)} = \\frac{1}{n} \\sum_{i=1}^{n} \\bigl(\\textcolor{${ink}}{y^{(i)}} - \\textcolor{${P.blue}}{h_\\theta(x^{(i)})}\\bigr)^2`, 1130, 250, 36, 'formula', {color: ink, a: clamp(wTrain * 1.6), write: wTrain});
  }

  // Row 2: Expected Test Error L(theta) Eq. 8.1 (finishes writing at 1182+48 = 1230 << stableFrame 1740!)
  if (wTest > 0.005) {
    safeText(g, 'Expected Test Error', 216, 352, 22, 'anchor', {
      color: P.coral,
      a: tTest,
      align: 'left',
      weight: 700,
    });
    safeText(g, '未知分布 D 上的期望泛化误差', 216, 386, 20, 'gloss', {
      color: P.axis,
      a: Math.max(tDist * 0.5, tTest) * 0.94,
      align: 'left',
    });
    g.tex(`\\textcolor{${P.coral}}{L(\\theta)} = \\mathbb{E}_{(x,y)\\sim\\mathcal{D}} \\bigl[\\bigl(\\textcolor{${ink}}{y} - \\textcolor{${P.coral}}{h_\\theta(x)}\\bigr)^2\\bigr]`, 1130, 370, 36, 'formula', {color: ink, a: clamp(wTest * 1.6), write: wTest});
    // Subtle crimson emphasis underline beneath expected distribution D when eqBody arrives
    if (tEq > 0.05) {
      g.line([832, 412, 1430, 412], P.coral, 2.0, tEq * 0.45);
    }
  }

  // Clean hairline divider between equations and dual diagnostic plots
  g.line([210, 442, 1710, 442], P.axis, 1.1, intro * 0.45);

  // --- LOWER LEFT PLOT: Capacity vs Training Loss J(theta) & Test Error L(theta) ---
  const plotA = Math.max(intro * 0.35, tTrain * 0.7, tGap);
  // Crisp paper axes
  g.line([PAPER_CAP_AX.x0, PAPER_CAP_AX.y0, PAPER_CAP_AX.x1 + 14, PAPER_CAP_AX.y0], ink, 2.0, plotA * 0.85, true);
  g.line([PAPER_CAP_AX.x0, PAPER_CAP_AX.y0, PAPER_CAP_AX.x0, PAPER_CAP_AX.y1 - 12], ink, 2.0, plotA * 0.85, true);
  safeText(g, 'Model Capacity · 模型复杂度', (PAPER_CAP_AX.x0 + PAPER_CAP_AX.x1) * 0.5, PAPER_CAP_AX.y0 + 34, 20, 'gloss', {
    color: P.axis,
    a: plotA * 0.92,
  });
  safeText(g, 'Error', PAPER_CAP_AX.x0 - 16, PAPER_CAP_AX.y1 - 4, 20, 'gloss', {
    color: P.axis,
    a: plotA * 0.9,
    align: 'right',
  });

  // Shaded translucent Generalization Gap region between L(theta) and J(theta)
  if (tGap > 0.05) {
    const gapPoly: Point[] = [];
    const segs = 36;
    const cEnd = mix(0.35, 0.96, tGap);
    for (let i = 0; i <= segs; i++) {
      const c = mix(0.35, cEnd, i / segs);
      gapPoly.push([PAPER_CAP_AX.px(c), PAPER_CAP_AX.py(paperTestError(c))]);
    }
    for (let i = segs; i >= 0; i--) {
      const c = mix(0.35, cEnd, i / segs);
      gapPoly.push([PAPER_CAP_AX.px(c), PAPER_CAP_AX.py(paperTrainLoss(c))]);
    }
    g.poly(gapPoly, {fill: P.coral, a: tGap * 0.9, fillAlpha: 0.16, main: false});
  }

  // Training Loss Curve J(theta) (Blue, monotonically approaches 0)
  const trSweep = clamp(0.25 * intro + 0.75 * Math.max(tTrain, tGap));
  drawCurve2D(g, PAPER_CAP_AX, paperTrainLoss, {
    steps: 80,
    color: P.blue,
    st: 3.4,
    a: plotA,
    t: trSweep,
    glow: 0,
    xMin: 0.04,
    xMax: 0.96,
    main: false,
  });
  if (trSweep > 0.75) {
    g.tex(`\\textcolor{${P.blue}}{J(\\theta)}`, PAPER_CAP_AX.px(0.96) + 12, PAPER_CAP_AX.py(paperTrainLoss(0.96)), 24, 'formula', {
      a: ease((trSweep - 0.75) / 0.25) * plotA,
      align: 'left',
    });
  }

  // Expected Test Error Curve L(theta) (Coral U-curve)
  const teSweep = clamp(Math.max(tTest * 0.55, tGap));
  if (teSweep > 0.01) {
    drawCurve2D(g, PAPER_CAP_AX, paperTestError, {
      steps: 80,
      color: P.coral,
      st: 3.6,
      a: clamp(teSweep * 1.4),
      t: teSweep,
      glow: 0,
      xMin: 0.04,
      xMax: 0.96,
      main: false,
    });
    if (teSweep > 0.75) {
      g.tex(`\\textcolor{${P.coral}}{L(\\theta)}`, PAPER_CAP_AX.px(0.96) + 12, PAPER_CAP_AX.py(paperTestError(0.96)), 24, 'formula', {
        a: ease((teSweep - 0.75) / 0.25),
        align: 'left',
      });
    }
  }

  // Optimal sweet-spot emerald marker + Vertical Generalization Gap Callout
  if (tGap > 0.35) {
    const ga = ease((tGap - 0.35) / 0.55);
    const optC = 0.44;
    const ox = PAPER_CAP_AX.px(optC);
    const oy = PAPER_CAP_AX.py(paperTestError(optC));
    g.dot(ox, oy, 6, P.green, ga);
    drawRing(g, ox, oy, 11, P.green, {st: 2.2, a: ga, glow: 0});
    safeText(g, '最优泛化', ox, oy - 28, 20, 'anchor', {color: P.green, a: ga, weight: 700});

    // Vertical Generalization Gap double arrow at c = 0.89 (maximum clearance from both curves!)
    const gx = PAPER_CAP_AX.px(0.89);
    const gyTop = PAPER_CAP_AX.py(paperTestError(0.89)) + 6;
    const gyBot = PAPER_CAP_AX.py(paperTrainLoss(0.89)) - 6;
    g.line([gx, gyBot, gx, gyTop], P.coral, 2.4, ga, true);
    g.line([gx, gyTop, gx, gyBot], P.coral, 2.4, ga, true);
    safeText(g, 'Generalization Gap', gx - 16, (gyTop + gyBot) * 0.5 - 10, 20, 'anchor', {
      color: P.coral,
      a: ga,
      align: 'right',
      weight: 700,
    });
    safeText(g, '泛化差距', gx - 16, (gyTop + gyBot) * 0.5 + 18, 20, 'gloss', {
      color: P.coral,
      a: ga * 0.9,
      align: 'right',
    });
  }

  // --- LOWER RIGHT PLOT: Sample Complexity n -> Squeezing the Gap Shut! ---
  g.line([PAPER_N_AX.x0, PAPER_N_AX.y0, PAPER_N_AX.x1 + 14, PAPER_N_AX.y0], ink, 2.0, plotA * 0.85, true);
  g.line([PAPER_N_AX.x0, PAPER_N_AX.y0, PAPER_N_AX.x0, PAPER_N_AX.y1 - 12], ink, 2.0, plotA * 0.85, true);
  safeText(g, 'Sample Size n · 训练样本规模 (50 → 5,000)', (PAPER_N_AX.x0 + PAPER_N_AX.x1) * 0.5, PAPER_N_AX.y0 + 34, 20, 'gloss', {
    color: P.axis,
    a: plotA * 0.92,
  });
  safeText(g, 'Error', PAPER_N_AX.x0 - 16, PAPER_N_AX.y1 - 4, 20, 'gloss', {
    color: P.axis,
    a: plotA * 0.9,
    align: 'right',
  });

  if (tGap > 0.08) {
    const na = ease((tGap - 0.08) / 0.72);
    // Converging translucent gap envelope
    const envPoly: Point[] = [];
    const segs = 32;
    const sEnd = mix(0.05, 0.96, na);
    for (let i = 0; i <= segs; i++) {
      const s = mix(0.05, sEnd, i / segs);
      envPoly.push([PAPER_N_AX.px(s), PAPER_N_AX.py(sampleTestError(s))]);
    }
    for (let i = segs; i >= 0; i--) {
      const s = mix(0.05, sEnd, i / segs);
      envPoly.push([PAPER_N_AX.px(s), PAPER_N_AX.py(sampleTrainLoss(s))]);
    }
    g.poly(envPoly, {fill: P.blue, a: na * 0.85, fillAlpha: 0.12, main: false});

    drawCurve2D(g, PAPER_N_AX, sampleTrainLoss, {
      steps: 72,
      color: P.blue,
      st: 3.4,
      a: na,
      t: na,
      glow: 0,
      xMin: 0.05,
      xMax: 0.96,
      main: false,
    });
    drawCurve2D(g, PAPER_N_AX, sampleTestError, {
      steps: 72,
      color: P.coral,
      st: 3.6,
      a: na,
      t: na,
      glow: 0,
      xMin: 0.05,
      xMax: 0.96,
      main: false,
    });

    if (na > 0.72) {
      const la = ease((na - 0.72) / 0.28);
      // Bayes asymptote hairline
      const yBay = PAPER_N_AX.py(0.215);
      g.line([PAPER_N_AX.x0, yBay, PAPER_N_AX.x1, yBay], P.axis, 1.4, la * 0.6, false, false, true);
      g.tex(`\\textcolor{${P.coral}}{L(\\theta)}`, PAPER_N_AX.px(0.24), PAPER_N_AX.py(sampleTestError(0.24)) - 28, 24, 'formula', {
        a: la,
      });
      g.tex(`\\textcolor{${P.blue}}{J(\\theta)}`, PAPER_N_AX.px(0.32), PAPER_N_AX.py(sampleTrainLoss(0.32)) - 28, 24, 'formula', {
        a: la,
      });
      safeText(g, '样本增多 → 差距收敛', PAPER_N_AX.px(0.72), PAPER_N_AX.py(0.42), 20, 'anchor', {
        color: P.green,
        a: la,
        weight: 700,
      });
    }
  }

  // Academic Citation Credit strictly inside bottom-right of warm paper (y = 816 << 890!)
  safeText(g, 'Ma & Ng, CS229 Notes, Ch. 8, p. 115', 1710, 816, 20, 'source', {
    color: P.axis,
    a: intro * 0.86,
    align: 'right',
  });
}

// ===========================================================================
// s06 (#22) · ml_yearning_systematic_craft (1662f)
// Diamond 4-Instrument Diagnostic Loop + Machine Learning Yearning Centerpiece
// ===========================================================================
function mlYearningSystematicCraft(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.55);
  const tBV = on(b, 'biasVar', 44);
  const tCV = on(b, 'crossVal', 44);
  const tEA = on(b, 'errAnal', 44);
  const tWF = on(b, 'workflow', 48);
  const tBook = on(b, 'book', 56);
  const tPrinc = on(b, 'principles', 46);
  const tSpot = on(b, 'spotDeadEnd', 52);

  bilingualAnchor(g, 'Engineering Craft', '系统化机器学习诊断闭环', 960, 74, intro * 0.94, {
    size: 25,
    enColor: P.gold,
    zhColor: P.gloss,
  });

  // 4 Diamond Instrument Centers
  const topC: Point = [960, 212];
  const rightC: Point = [1525, 476];
  const botC: Point = [960, 728];
  const leftC: Point = [395, 476];

  // Curved glowing cycle arcs connecting the 4 diagnostic instruments clockwise
  const arcA = Math.max(intro * 0.3, tWF * 0.95);
  const cycleArcs: readonly [Point, Point, Point, Point, string, number][] = [
    [[1135, 224], [1375, 240], [1500, 320], [1518, 376], P.cyan, Math.max(tBV, tWF)],
    [[1518, 578], [1495, 650], [1375, 718], [1165, 728], P.gold, Math.max(tCV, tWF)],
    [[755, 728], [545, 718], [425, 650], [402, 578], P.coral, Math.max(tEA, tWF)],
    [[402, 376], [425, 310], [555, 236], [785, 224], P.green, tWF],
  ];

  for (let i = 0; i < cycleArcs.length; i++) {
    const [p0, c1, c2, p1, col, act] = cycleArcs[i];
    const a = Math.max(arcA * 0.45, act * 0.88);
    g.bezier(p0, c1, c2, p1, col, {
      st: mix(2.6, 3.8, tSpot),
      a,
      t: clamp(0.25 + 0.75 * act),
      arrow: true,
      glow: mix(6, 14, tSpot),
      main: true,
    });
    // Travelling harmonic pulse along the closed diagnostic loop
    if (act > 0.25) {
      const u = ((b.frame * 0.014 + i * 0.25) % 1);
      const mu = 1 - u;
      const px = mu * mu * mu * p0[0] + 3 * mu * mu * u * c1[0] + 3 * mu * u * u * c2[0] + u * u * u * p1[0];
      const py = mu * mu * mu * p0[1] + 3 * mu * mu * u * c1[1] + 3 * mu * u * u * c2[1] + u * u * u * p1[1];
      g.dot(px, py, 4.8, col, a * Math.sin(u * Math.PI), false, 12);
    }
  }

  // --- INSTRUMENT 1 (TOP): Bias / Variance Bullseye Target ---
  const bvA = Math.max(intro * 0.6, tBV);
  const bx = topC[0] - 88;
  const by = topC[1];
  for (const [rr, op] of [[42, 0.5], [27, 0.7], [13, 0.92]] as const) {
    drawRing(g, bx, by, rr, P.cyan, {st: 1.8, a: bvA * op, glow: rr === 13 ? 8 : 3, main: rr === 42});
  }
  // Tight vs scattered shot dots on the bullseye
  const shots: readonly [number, number, string][] = [
    [-4, -3, P.green], [5, 2, P.green], [1, -6, P.green], [-3, 5, P.green],
    [22, -16, P.coral], [-26, 14, P.coral], [18, 22, P.coral], [-18, -22, P.coral],
  ];
  for (const [dx, dy, col] of shots) {
    g.dot(bx + dx, by + dy, 3.6, col, bvA * 0.92, false, 6);
  }
  safeText(g, 'Bias / Variance', topC[0] - 18, by - 14, 24, 'anchor', {
    color: P.cyan,
    a: bvA,
    align: 'left',
    weight: 700,
  });
  safeText(g, '偏差与方差分析', topC[0] - 18, by + 18, 20, 'gloss', {
    color: P.gloss,
    a: bvA * 0.92,
    align: 'left',
  });

  // --- INSTRUMENT 2 (RIGHT): K = 5 Sliding Cross-Validation Folds ---
  const cvA = Math.max(intro * 0.45, tCV);
  const cvX = rightC[0] - 135;
  const cvY = rightC[1] - 18;
  const foldW = 48;
  const foldGap = 8;
  // Continuous floating-point sliding gold validation window across 5 folds!
  const slidePos = ((b.frame * 0.012) % 5);
  for (let k = 0; k < 5; k++) {
    const fx = cvX + k * (foldW + foldGap);
    const dist = Math.min(Math.abs(k - slidePos), 5 - Math.abs(k - slidePos));
    const isVal = clamp(1 - dist * 1.15);
    const [trA, valA] = crossfade(isVal);
    if (trA > 0.01) {
      g.gradRect([fx, cvY, foldW, 38], P.blue, P.cyan, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.4,
        a: cvA * 0.62 * trA,
        main: k === 0 || k === 4,
      });
    }
    if (valA > 0.01) {
      g.gradRect([fx, cvY - 4, foldW, 46], P.gold, P.orange, {
        dir: 'y',
        line: P.gold,
        st: 2.0,
        a: cvA * 0.96 * valA,
        glow: 10 * valA,
        main: true,
      });
    }
    g.text(String(k + 1), fx + foldW * 0.5, cvY + 19, 20, 'number', {
      color: P.white,
      a: cvA * 0.9,
      weight: 700,
    });
  }
  safeText(g, 'Cross-Validation', rightC[0], cvY - 40, 24, 'anchor', {
    color: P.gold,
    a: cvA,
    weight: 700,
  });
  safeText(g, 'K = 5 交叉验证', rightC[0], cvY + 66, 20, 'gloss', {
    color: P.gloss,
    a: cvA * 0.92,
  });

  // --- INSTRUMENT 3 (BOTTOM): Error Analysis Pareto Bar Funnel ---
  const eaA = Math.max(intro * 0.45, tEA);
  const eaX = botC[0] - 185;
  const eaY = botC[1] - 42;
  safeText(g, 'Error Analysis · 误差归因分析', botC[0], eaY - 22, 23, 'anchor', {
    color: P.coral,
    a: eaA,
    weight: 700,
  });
  for (let i = 0; i < ERROR_PARETO.length; i++) {
    const item = ERROR_PARETO[i];
    const ry = eaY + 14 + i * 28;
    const maxW = 220;
    const bw = (item.pct / 50) * maxW * clamp(0.35 + 0.65 * tEA);
    g.gradRect([eaX + 115, ry - 9, bw, 18], i === 0 ? P.coral : P.orange, i === 0 ? P.orange : P.gold, {
      dir: 'x',
      line: i === 0 ? P.coral : P.gold,
      st: 1.2,
      a: eaA * (i === 0 ? 0.94 : 0.72),
      glow: i === 0 ? 8 : 0,
      main: i === 0 || i === ERROR_PARETO.length - 1,
    });
    safeText(g, item.label, eaX + 104, ry, 20, 'gloss', {
      color: P.gloss,
      a: eaA * 0.9,
      align: 'right',
    });
    safeText(g, `${item.pct}%`, eaX + 125 + bw, ry, 20, 'number', {
      color: i === 0 ? P.coral : P.gold,
      a: eaA * 0.95,
      align: 'left',
      weight: i === 0 ? 700 : 400,
    });
  }

  // --- INSTRUMENT 4 (LEFT): Actionable Fix Precision Tuning Dial ---
  const fixA = Math.max(intro * 0.45, tWF);
  const fx = leftC[0];
  const fy = leftC[1] - 4;
  drawRing(g, fx, fy, 48, P.green, {st: 3.0, a: fixA * 0.88, glow: 10, main: true});
  drawRing(g, fx, fy, 34, P.cyan, {st: 1.5, a: fixA * 0.5});
  // Precision upward gain arrow inside emerald dial
  g.line([fx, fy + 18, fx, fy - 18], P.green, 3.6, fixA, true, false, false, 10);
  safeText(g, 'Actionable Fix', fx, fy - 76, 24, 'anchor', {
    color: P.green,
    a: fixA,
    weight: 700,
  });
  safeText(g, '精准工程修正 · +14.2%', fx, fy + 76, 20, 'gloss', {
    color: P.lightCyan,
    a: fixA * 0.92,
  });

  // --- CENTERPIECE: Minimalist Open-Book Architectural Emblem · Machine Learning Yearning ---
  if (tBook > 0.005) {
    const cx = 960;
    const bookY = 414;
    const bw = 96 * tBook;
    const bh = 54;
    // Compact open-book vector emblem perched cleanly ABOVE the title (zero spine crossing text!)
    const leftPage: Point[] = [
      [cx - 3, bookY - bh * 0.44],
      [cx - bw * 0.55, bookY - bh * 0.58],
      [cx - bw, bookY - bh * 0.42],
      [cx - bw, bookY + bh * 0.46],
      [cx - bw * 0.52, bookY + bh * 0.34],
      [cx - 3, bookY + bh * 0.48],
    ];
    const rightPage: Point[] = [
      [cx + 3, bookY - bh * 0.44],
      [cx + bw * 0.55, bookY - bh * 0.58],
      [cx + bw, bookY - bh * 0.42],
      [cx + bw, bookY + bh * 0.46],
      [cx + bw * 0.52, bookY + bh * 0.34],
      [cx + 3, bookY + bh * 0.48],
    ];
    g.poly(leftPage, {fill: P.gold, fill2: P.orange, line: P.gold, st: 2.2, a: tBook * 0.92, fillAlpha: 0.14, glow: 8, main: true});
    g.poly(rightPage, {fill: P.gold, fill2: P.orange, line: P.gold, st: 2.2, a: tBook * 0.92, fillAlpha: 0.14, glow: 8, main: true});
    g.line([cx, bookY - bh * 0.46, cx, bookY + bh * 0.5], P.gold, 2.8, tBook, false, false, false, 12);

    // Book Title & Author floating cleanly beneath the glowing open-book emblem (zero overlap!)
    safeText(g, 'Machine Learning Yearning', cx, 488, 28, 'anchor', {
      color: P.gold,
      a: ease((tBook - 0.15) / 0.75),
      weight: 700,
    });
    safeText(g, 'Andrew Ng · 2018', cx, 524, 21, 'source', {
      color: P.white,
      a: ease((tBook - 0.25) / 0.7) * 0.92,
    });
    if (tPrinc > 0.05) {
      safeText(g, '把实战直觉沉淀为可复现的方法论', cx, 566, 21, 'gloss', {
        color: P.lightCyan,
        a: ease((tPrinc - 0.05) / 0.65) * 0.95,
      });
    }
  }
}

// ===========================================================================
// s07 (#23) · deep_learning_in_toolkit (1841f)
// 3D Generalization / Bias-Variance Capacity Surface (cinema3d.ts) +
// Luminous 3-Layer Neural Net Crown + Balanced 6-Pillar CS229 Toolkit Constellation
// ===========================================================================
function deepLearningInToolkit(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.4});
  const intro = b.intro(0.55);
  const tDL = on(b, 'dlIntro', 46);
  const tDom = on(b, 'domains', 42);
  const tBP = on(b, 'backprop', 50);
  const tOne = on(b, 'oneTool', 46);
  const tLin = on(b, 'linearM', 38);
  const tGen = on(b, 'genM', 38);
  const tKern = on(b, 'kernelM', 38);
  const tThy = on(b, 'theoryM', 38);
  const tBroad = on(b, 'broadView', 56);

  bilingualAnchor(g, 'Deep Learning in the CS229 Toolkit', '深度学习与宽广算法工具箱', 960, 76, intro * 0.95, {
    size: 25,
    enColor: P.gold,
    zhColor: P.gloss,
  });

  // --- LEFT STAGE: 3D Generalization / Bias-Variance Capacity Surface (cinema3d.ts) ---
  // Smooth continuous orbital rotation (zero snapping!)
  const yaw = -0.68 + 0.14 * Math.sin(b.frame * 0.0042) + 0.16 * tOne;
  const pitch = 0.44 + 0.04 * Math.cos(b.frame * 0.0035);
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 5.55,
    cx: 525,
    cy: 565,
    scale: 820,
    target: [0, 0, 0.55],
    lightDir: [0.38, -0.52, 0.76],
  });

  // Floor perspective grid & 3D axes
  drawGrid3D(g, cam, {
    xRange: [-1.2, 1.2],
    yRange: [-1.2, 1.2],
    z: 0,
    stepX: 0.4,
    stepY: 0.4,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.28,
    borderAlpha: intro * 0.65,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.2, 1.2],
    yRange: [-1.2, 1.2],
    zRange: [0, 1.65],
    origin: [-1.2, -1.2, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.72,
    st: 2.0,
    main: true,
  });

  // Painter-sorted Dual 3D Surfaces: Lower Cyan Training Loss J(theta) + Upper Coral-Gold Test Error L(theta)
  const surfaces: Surface3DSpec[] = [
    {
      fn: (u, v): Vec3 => [u, v, trainSurface3D(u, v)],
      uRange: [-1.2, 1.2],
      vRange: [-1.2, 1.2],
      opts: {
        nu: 16,
        nv: 16,
        color: P.cyan,
        color2: P.blue,
        wireColor: P.lightCyan,
        wireSt: 0.6,
        a: intro * 0.36,
        shadeStrength: 0.48,
        zClip: [0, 1.65],
        yMaxScreen: 855,
        main: true,
      },
    },
    {
      fn: (u, v): Vec3 => [u, v, testSurface3D(u, v)],
      uRange: [-1.2, 1.2],
      vRange: [-1.2, 1.2],
      opts: {
        nu: 16,
        nv: 16,
        color: P.coral,
        color2: P.gold,
        wireColor: P.gold,
        wireSt: 0.65,
        a: intro * mix(0.28, 0.42, Math.max(tDL, tThy)),
        shadeStrength: 0.52,
        zClip: [0, 1.65],
        yMaxScreen: 855,
        main: true,
      },
    },
  ];
  drawSurfaces3D(g, cam, surfaces);

  // Optimal Generalization Valley Ridge Curve (emerald glow sweeping across Data Scale v)
  const ridgePts: Vec3[] = [];
  for (let i = 0; i <= 28; i++) {
    const v = mix(-1.15, 1.15, i / 28);
    const uStar = optimalCapacityU(v);
    ridgePts.push([uStar, v, testSurface3D(uStar, v) + 0.025]);
  }
  drawCurve3D(g, cam, ridgePts, P.green, {st: 3.6, a: intro * 0.94, glow: 12, main: true});

  // Vertical Golden Generalization-Gap Filaments at High-Capacity / Small-Data Variance Cliff
  for (const [u, v] of [[0.95, -0.9], [0.55, -0.75], [0.95, 0.85]] as const) {
    const pLo = cam.project([u, v, trainSurface3D(u, v)]);
    const pHi = cam.project([u, v, testSurface3D(u, v)]);
    if (pLo.visible && pHi.visible && pLo.y <= 855 && pHi.y <= 855) {
      g.line([pLo.x, pLo.y, pHi.x, pHi.y], P.gold, 2.0, intro * 0.72, false, false, true, 8);
      g.dot(pHi.x, pHi.y, 4.5, P.gold, intro * 0.9, false, 8);
    }
  }

  // Deep Learning Sweet-Spot Beacon on the High-Capacity + Massive-Data Valley (u = 0.92, v = 0.95)
  const dlAnchor3D = cam.project([0.92, 0.95, testSurface3D(0.92, 0.95)]);
  if (dlAnchor3D.visible && dlAnchor3D.y <= 855) {
    drawRing(g, dlAnchor3D.x, dlAnchor3D.y, 13, P.gold, {st: 2.8, a: Math.max(intro * 0.6, tDL), glow: 14});
    g.dot(dlAnchor3D.x, dlAnchor3D.y, 5.5, P.white, Math.max(intro * 0.6, tDL), false, 10);
  }

  // Clean 3D Axis Annotations (generous breathing clearance away from gridlines & surface edges!)
  const capTip = cam.project([1.42, -1.36, 0]);
  if (capTip.visible && capTip.y <= 840) {
    safeText(g, 'Capacity · 模型容量', capTip.x + 12, capTip.y + 22, 20, 'gloss', {
      color: P.lightCyan,
      a: intro * 0.92,
      align: 'left',
    });
  }
  const dataTip = cam.project([-1.32, 1.52, 0]);
  if (dataTip.visible && dataTip.y <= 840) {
    safeText(g, 'Data Scale n', dataTip.x - 16, dataTip.y + 8, 20, 'gloss', {
      color: P.green,
      a: intro * 0.92,
      align: 'right',
    });
  }
  const errTip = cam.project([-1.2, -1.2, 1.98]);
  if (errTip.visible && errTip.y >= 110) {
    g.tex(`\\textcolor{${P.coral}}{L(\\theta)}\\;/\\;\\textcolor{${P.cyan}}{J(\\theta)}`, errTip.x - 8, errTip.y - 18, 24, 'formula', {
      a: intro * 0.94,
      align: 'left',
    });
  }

  // --- UPPER-LEFT HOLOGRAPHIC 3-LAYER NEURAL NETWORK (x in [145..520], y in [140..295]) ---
  const nnA = Math.max(intro * 0.55, tDL);
  const layerXs = [195, 330, 465];
  const layerNs = [4, 5, 3];
  const nnNode = (l: number, i: number): Point => {
    const n = layerNs[l];
    const y = mix(155, 290, i / Math.max(1, n - 1));
    return [layerXs[l], y];
  };
  for (let l = 0; l < 2; l++) {
    for (let i = 0; i < layerNs[l]; i++) {
      const pA = nnNode(l, i);
      for (let j = 0; j < layerNs[l + 1]; j++) {
        const pB = nnNode(l + 1, j);
        g.line([pA[0], pA[1], pB[0], pB[1]], P.blue, 1.3, nnA * 0.44);
        // Cyan forward activation pulse
        if ((i + j) % 2 === 0) {
          const fp = ((b.frame * 0.018 + i * 0.21 + j * 0.29) % 1);
          g.dot(mix(pA[0], pB[0], fp), mix(pA[1], pB[1], fp), 3.0, P.cyan, nnA * 0.85 * Math.sin(fp * Math.PI), false, 8);
        }
        // Golden backpropagation gradient wave (right -> left!) on backprop
        if (tBP > 0.02 && (i + j) % 2 === 1) {
          const bp = ((b.frame * 0.022 + i * 0.17 + j * 0.23) % 1);
          g.dot(mix(pB[0], pA[0], bp), mix(pB[1], pA[1], bp), 3.6, P.gold, tBP * 0.92 * Math.sin(bp * Math.PI), false, 10);
        }
      }
    }
  }
  const nnCols = [P.cyan, P.purple, P.gold];
  for (let l = 0; l < 3; l++) {
    for (let i = 0; i < layerNs[l]; i++) {
      const [nx, ny] = nnNode(l, i);
      drawGlowDot(g, nx, ny, 7.2, nnCols[l], {a: nnA * 0.95, glow: 8, main: l === 0 && i === 0});
    }
  }
  // Delicate golden tether connecting the 3-layer Neural Net down to the high-capacity valley on the 3D surface
  if (dlAnchor3D.visible && dlAnchor3D.y <= 855 && tDL > 0.1) {
    g.bezier([480, 230], [640, 230], [dlAnchor3D.x + 18, dlAnchor3D.y - 115], [dlAnchor3D.x, dlAnchor3D.y - 18], P.gold, {
      st: 1.8,
      a: tDL * 0.65,
      dashed: true,
      arrow: true,
      glow: 6,
    });
  }
  // Vision · Speech · Language micro-strip cleanly beneath Neural Net
  if (tDom > 0.05) {
    safeText(g, 'Vision · Speech · Language', 330, 326, 20, 'gloss', {
      color: P.lightCyan,
      a: ease((tDom - 0.05) / 0.55) * 0.92,
    });
  }

  // --- RIGHT STAGE (x in [1095..1845]): Balanced 6-Pillar CS229 Toolkit Constellation ---
  const hubX = 1465;
  const hubY = 472;
  const radX = 248;
  const radY = 250;

  // Central CS229 luminous core (generous inner radius r=68 so bilingual label floats cleanly!)
  const hubA = Math.max(intro * 0.55, tOne);
  drawRing(g, hubX, hubY, 68, P.white, {st: 2.2, a: hubA * 0.85, glow: 10, main: true});
  drawRing(g, hubX, hubY, 82, P.cyan, {st: 1.2, a: hubA * 0.42, glow: 6});
  safeText(g, 'CS229', hubX, hubY - 12, 26, 'anchor', {color: P.white, a: hubA, weight: 700});
  safeText(g, '宽广工具箱', hubX, hubY + 20, 20, 'gloss', {color: P.lightCyan, a: hubA * 0.9});

  // Subtle orbital ring linking all 6 pillars equally
  const orbitPts: Point[] = [];
  for (let i = 0; i <= 64; i++) {
    const th = (i / 64) * Math.PI * 2;
    orbitPts.push([hubX + Math.cos(th) * radX, hubY + Math.sin(th) * radY]);
  }
  g.path(orbitPts, P.axis, 1.3, hubA * mix(0.28, 0.58, tBroad), false, true);

  const pillars: readonly {
    ang: number;
    color: string;
    en: string;
    zh: string;
    t: number;
  }[] = [
    {ang: -Math.PI / 2, color: P.gold, en: 'Deep Learning', zh: '深度学习', t: Math.max(intro * 0.8, tDL)},
    {ang: -Math.PI / 6, color: P.cyan, en: 'Linear Models', zh: '线性模型', t: Math.max(tOne * 0.35, tLin)},
    {ang: Math.PI / 6, color: P.purple, en: 'Generative', zh: '生成模型', t: Math.max(tOne * 0.35, tGen)},
    {ang: Math.PI / 2, color: P.lightCyan, en: 'Kernels & SVM', zh: '核方法', t: Math.max(tOne * 0.35, tKern)},
    {ang: (5 * Math.PI) / 6, color: P.coral, en: 'Learning Theory', zh: '学习理论', t: Math.max(tOne * 0.35, tThy)},
    {ang: -(5 * Math.PI) / 6, color: P.green, en: 'Unsupervised & RL', zh: '无监督与强化', t: Math.max(tOne * 0.35, tBroad)},
  ];

  for (let i = 0; i < pillars.length; i++) {
    const p = pillars[i];
    const px = hubX + Math.cos(p.ang) * radX;
    const py = hubY + Math.sin(p.ang) * radY;
    const vis = clamp(Math.max(intro * 0.22, p.t, tBroad * 0.96));
    const glowBoost = i === 0 ? mix(14, 11, tBroad) : mix(4, 12, p.t);

    // Spoke from central hub to pillar node
    const dx = Math.cos(p.ang);
    const dy = Math.sin(p.ang);
    g.line([hubX + dx * 82, hubY + dy * 82, px - dx * 26, py - dy * 26], p.color, 2.0, vis * 0.65, false, false, false, glowBoost * 0.5);

    // Pillar jewel emblem (concentric glowing ring + core dot)
    drawRing(g, px, py, 20, p.color, {st: 2.8, a: vis * 0.95, glow: glowBoost, main: i === 0 || i === 3});
    drawGlowDot(g, px, py, 7.5, p.color, {a: vis, glow: glowBoost});

    // Clean outward-aligned text labels with zero overlap or clipping!
    const isTop = i === 0;
    const isBot = i === 3;
    const isRight = Math.cos(p.ang) > 0.2;
    const lx = isTop || isBot ? px : isRight ? px + 32 : px - 32;
    const ly = isTop ? py - 58 : isBot ? py + 44 : py - 12;
    const align: 'left' | 'center' | 'right' = isTop || isBot ? 'center' : isRight ? 'left' : 'right';

    safeText(g, p.en, lx, ly, 21, 'anchor', {
      color: p.color,
      a: vis,
      align,
      weight: 700,
    });
    safeText(g, p.zh, lx, ly + 26, 20, 'gloss', {
      color: P.gloss,
      a: vis * 0.92,
      align,
    });
  }
}

// ===========================================================================
// s08 (#24) · beyond_labels_transition (1708f)
// Labeled Island {(x, y)} vs Vast Unlabeled Nebula {x} + Golden Label Dissolution
// Zero explicit "Next Act" or "Act 4" text — pure mathematical transition!
// ===========================================================================
function beyondLabelsTransition(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.6});
  const intro = b.intro(0.55);
  const tRecap = on(b, 'recap', 42);
  const wLabelY = on(b, 'labelY', 48);
  const tNoLab = on(b, 'noLabels', 64);
  const tDomains = on(b, 'newsGene', 58);
  const wRawX = on(b, 'rawX', 48);
  const tStrip = on(b, 'stripY', 96);
  const tStruct = on(b, 'structure', 68);
  const tUnsup = on(b, 'unsup', 52);

  // Subtle vertical translucent boundary separating Labeled Island vs Unlabeled Sea
  // Dissolves cleanly all the way to 0 once labels y are stripped away!
  const divX = 672;
  const divA = intro * (1 - tStrip);
  if (divA > 0.01) {
    g.line([divX, 148, divX, 780], P.axis, 1.6, divA * 0.65, false, false, true);
  }

  // --- LEFT ISLAND: Labeled Supervised Pairs {(x^(i), y^(i))} ---
  // Formula smoothly strips away y^(i) via strict phaseSwap when stripY runs!
  const [supEqOut, strippedEqIn] = phaseSwap(tStrip);
  if (wLabelY > 0.005 && supEqOut > 0.005) {
    g.tex(`\\left\\{\\,(\\textcolor{${P.cyan}}{x^{(i)}},\\, \\textcolor{${P.gold}}{y^{(i)}})\\,\\right\\}`, 365, 142, 38, 'formula', {a: clamp(wLabelY * 1.6) * supEqOut, write: wLabelY, glow: 8});
  }
  if (strippedEqIn > 0.005) {
    g.tex(`\\left\\{\\,\\textcolor{${P.white}}{x^{(i)}}\\,\\right\\}`, 365, 142, 38, 'formula', {a: strippedEqIn, glow: 8});
  }

  // Gentle enclosure ring around the compact supervised island (fades as labels dissolve)
  if (divA > 0.01) {
    drawRing(g, 365, 455, 225, P.blue, {st: 1.4, a: divA * 0.4, glow: 4, main: true});
  }

  // Golden Sweeping Dissolution Wave moving right -> left across the labeled island at stripY!
  const waveX = mix(645, 95, tStrip);
  const waveVis = tStrip * (1 - tStrip) * 4;
  if (waveVis > 0.01) {
    g.line([waveX, 175, waveX, 755], P.gold, 4.2, clamp(waveVis), false, false, false, 18);
    g.gradRect([waveX - 24, 175, 48, 580], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 0,
      a: clamp(waveVis) * 0.14,
      main: false,
    });
  }

  // Render the 18 supervised points: dissolve from colored O / x -> pure white unlabeled dots as golden wave passes!
  for (let i = 0; i < LABELED_ISLAND.length; i++) {
    const pt = LABELED_ISLAND[i];
    const appear = Math.max(intro * 0.7, ease((tRecap - i * 0.025) / 0.45));
    const localStrip = tStrip <= 0.001 ? 0 : ease((pt.x - waveX + 45) / 90);
    const [labA, rawA] = crossfade(localStrip);

    // Subtle breathing drift once freed into unlabeled space
    const driftX = Math.sin(b.frame * 0.025 + i * 0.9) * 5 * localStrip;
    const driftY = Math.cos(b.frame * 0.022 + i * 1.1) * 5 * localStrip;
    const px = pt.x + driftX;
    const py = pt.y + driftY;

    if (labA > 0.01) {
      if (pt.cls === 0) {
        drawRing(g, px, py, 12, P.cyan, {st: 3.0, a: appear * labA, glow: 10, main: i === 0});
      } else {
        drawRing(g, px, py, 12, P.coral, {st: 3.0, a: appear * labA * 0.35, glow: 6});
        g.line([px - 9, py - 9, px + 9, py + 9], P.coral, 3.2, appear * labA, false, false, false, 8);
        g.line([px + 9, py - 9, px - 9, py + 9], P.coral, 3.2, appear * labA, false, false, false, 8);
      }
    }
    if (rawA > 0.01) {
      drawGlowDot(g, px, py, 5.8, P.white, {a: appear * rawA * 0.9, glow: 8, main: i === 0});
    }
  }

  // Subtle supervised domain micro-caption beneath left island (fades smoothly as labels disappear)
  if (divA > 0.02) {
    safeText(g, '房价 · 肿瘤 · 驾驶 · 神经网络', 365, 736, 20, 'gloss', {
      color: P.lightCyan,
      a: Math.max(intro * 0.65, tRecap) * divA,
    });
    safeText(g, 'Labeled Pairs (x, y) · 人工标注', 365, 772, 21, 'anchor', {
      color: P.gold,
      a: Math.max(intro * 0.65, wLabelY) * divA,
    });
  }

  // --- RIGHT SEA: Vast Living Unlabeled Data Nebula {x^(i)} ---
  if (wRawX > 0.005) {
    g.tex(`\\left\\{\\,\\textcolor{${P.white}}{x^{(i)}}\\,\\right\\}_{i=1}^{n}`, 1285, 142, 40, 'formula', {a: clamp(wRawX * 1.6), write: wRawX, glow: 10});
  }

  const nebA = Math.max(intro * 0.32, tNoLab);
  const clusterColors = [P.cyan, P.green, P.purple, P.gold];

  // Emergent natural cluster contours & inner micro-structures
  for (let c = 0; c < NEBULA_CLUSTERS.length; c++) {
    const cl = NEBULA_CLUSTERS[c];
    const domVis = ease((tDomains - c * 0.14) / 0.55);
    const col = clusterColors[c];

    // Authentic miniature Genomics Heatmap inside Cluster 1 (ZERO gray placeholder lines!)
    if (c === 1 && domVis > 0.02) {
      const gx0 = cl.cx - 48;
      const gy0 = cl.cy - 34;
      for (let r = 0; r < 5; r++) {
        for (let k = 0; k < 6; k++) {
          const val = 0.5 + 0.5 * Math.sin(r * 1.3 + k * 0.9 + b.frame * 0.02);
          const cellCol = val > 0.68 ? P.gold : val > 0.35 ? P.green : P.blue;
          g.data([gx0 + k * 16, gy0 + r * 14, 13, 11], cellCol, domVis * mix(0.25, 0.72, val));
        }
      }
    }

    // Authentic miniature Social Graph edges inside Cluster 2
    if (c === 2 && domVis > 0.02) {
      const pts: Point[] = [];
      for (let k = 0; k < 6; k++) {
        const th = (k / 6) * Math.PI * 2 + 0.2;
        pts.push([cl.cx + Math.cos(th) * 58, cl.cy + Math.sin(th) * 38]);
      }
      for (let k = 0; k < 6; k++) {
        const pA = pts[k];
        const pB = pts[(k + 1) % 6];
        const pC = pts[(k + 2) % 6];
        g.line([pA[0], pA[1], pB[0], pB[1]], P.purple, 1.4, domVis * 0.45);
        if (k % 2 === 0) g.line([pA[0], pA[1], pC[0], pC[1]], P.lightCyan, 1.1, domVis * 0.3);
      }
    }

    // Emergent organic cluster contour halos glowing at `structure@1428`!
    if (tStruct > 0.01) {
      const sa = ease((tStruct - c * 0.1) / 0.65);
      const hullPts: Point[] = [];
      for (let k = 0; k <= 40; k++) {
        const th = (k / 40) * Math.PI * 2;
        const wob = 1 + 0.06 * Math.sin(th * 3 + c);
        hullPts.push([cl.cx + Math.cos(th) * cl.rx * 0.92 * wob, cl.cy + Math.sin(th) * cl.ry * 0.92 * wob]);
      }
      g.path(hullPts, col, 2.4, sa * 0.82, c === 0 || c === 3, true, 10);
      drawRing(g, cl.cx, cl.cy, 8, col, {st: 2.2, a: sa * 0.9, glow: 10});
    }

    // Clean domain label anchored beneath each cluster
    if (domVis > 0.05) {
      safeText(g, `${cl.en} · ${cl.zh}`, cl.cx, cl.cy + cl.ry + 22, 20, 'gloss', {
        color: tStruct > 0.4 ? col : P.gloss,
        a: domVis * 0.92,
      });
    }
  }

  // 88 softly breathing unlabeled white/light-cyan data particles in the vast right cosmos
  for (let i = 0; i < UNLABELED_NEBULA.length; i++) {
    const pt = UNLABELED_NEBULA[i];
    const px = pt.x + Math.cos(b.frame * 0.02 + pt.phase) * 5.5;
    const py = pt.y + Math.sin(b.frame * 0.024 + pt.phase * 1.2) * 5.5;
    const col = clusterColors[pt.cluster];
    const [wA, cA] = crossfade(tStruct * 0.85);
    if (wA > 0.01) {
      drawGlowDot(g, px, py, pt.r, P.white, {
        a: nebA * 0.82 * wA,
        glow: 6,
        main: i === 0 || i === UNLABELED_NEBULA.length - 1,
      });
    }
    if (cA > 0.01) {
      drawGlowDot(g, px, py, pt.r * 1.12, col, {
        a: nebA * 0.92 * cA,
        glow: 8,
        main: i === 0 || i === UNLABELED_NEBULA.length - 1,
      });
    }
  }

  // Understated floating anchor at bottom center (strictly y = 836 <= 868, ZERO "Next Act" text!)
  if (tUnsup > 0.02) {
    bilingualAnchor(g, 'Unsupervised Learning', '无监督学习 · 从原始数据发掘结构', 960, 836, tUnsup, {
      size: 25,
      enColor: P.gold,
      zhColor: P.white,
      weight: 700,
    });
  }
}

// ===========================================================================
// Exported Act 3 Painter Map
// ===========================================================================
const scenes: Record<string, Draw> = {
  same_algo_different_fate: sameAlgoDifferentFate,
  practitioner_decision_tree: practitionerDecisionTree,
  delete_syntax_errors_analogy: deleteSyntaxErrorsAnalogy,
  profiler_not_assembly: profilerNotAssembly,
  train_loss_vs_test_error: trainLossVsTestError,
  ml_yearning_systematic_craft: mlYearningSystematicCraft,
  deep_learning_in_toolkit: deepLearningInToolkit,
  beyond_labels_transition: beyondLabelsTransition,
};

export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
