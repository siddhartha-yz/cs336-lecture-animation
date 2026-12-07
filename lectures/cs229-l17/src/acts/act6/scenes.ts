import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  SAFE,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

function gauss(x: number, mu: number, sigma: number): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

function cubicPoint(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
    u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1],
  ];
}

// ---------------------------------------------------------------------------
// s51: Monte Carlo Rollouts vs. Exponential Trajectory Enumeration
// ---------------------------------------------------------------------------
function drawS51(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tExp = on(b, 'expTree', 52);
  const tFocus = on(b, 'focus', 52);
  const tSample = on(b, 'sample', 60);
  const tMean = on(b, 'mean', 54);
  const tVar = on(b, 'variance', 48);

  // Subtle vertical stage divider separating Enumeration (left) vs Monte Carlo (right)
  g.line([920, 96, 920, 744], P.axis, 1.5, intro * 0.45, false, false, true);

  // LEFT STAGE: Exponential branching tree (2^T / |V|^T) that dims & retracts at "never"
  const treeBaseA = intro * mix(0.92, 0.22, tFocus);
  const treeRoot: Point = [132, 420];
  const levelXs = [132, 275, 445, 630, 820];
  const levelCounts = [1, 3, 9, 21, 36];
  const levelSpreads = [0, 145, 225, 272, 294];

  const levelPts: Point[][] = [];
  for (let lv = 0; lv < levelXs.length; lv++) {
    const n = levelCounts[lv];
    const spread = levelSpreads[lv];
    const pts: Point[] = [];
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 0.5 : i / (n - 1);
      const y = 420 + (u - 0.5) * 2 * spread;
      pts.push([levelXs[lv], y]);
    }
    levelPts.push(pts);
  }

  for (let lv = 0; lv < levelPts.length - 1; lv++) {
    const lvReveal = lv === 0 ? intro : ease((tExp - (lv - 1) * 0.18) / 0.35);
    if (lvReveal <= 0) continue;
    const fromPts = levelPts[lv];
    const toPts = levelPts[lv + 1];
    const edgeA = treeBaseA * lvReveal * mix(0.82, 0.26, lv / 3);
    const col = lv >= 2 ? P.coral : P.purple;
    for (let j = 0; j < toPts.length; j++) {
      const parentIdx = Math.min(fromPts.length - 1, Math.floor((j * fromPts.length) / toPts.length));
      const p0 = fromPts[parentIdx];
      const p1 = toPts[j];
      const ex = mix(p0[0], p1[0], lvReveal);
      const ey = mix(p0[1], p1[1], lvReveal);
      g.line([p0[0], p0[1], ex, ey], col, lv === 0 ? 2.4 : 1.35, edgeA, false, lv === 0 || lv === 3);
    }
  }
  for (let lv = 0; lv < levelPts.length; lv++) {
    const lvReveal = lv === 0 ? intro : ease((tExp - (lv - 1) * 0.18) / 0.35);
    if (lvReveal <= 0) continue;
    for (const [nx, ny] of levelPts[lv]) {
      const r = lv === 0 ? 7.5 : lv === 1 ? 5 : lv === 2 ? 3.5 : 2.3;
      g.dot(nx, ny, r, lv >= 2 ? P.coral : P.purple, treeBaseA * lvReveal, lv === 0 || lv === 4, lv === 0 ? 10 : 0);
    }
  }

  // Diagonal prohibition slash across the dimmed exponential tree at "never"
  if (tFocus > 0) {
    const sx0 = 210;
    const sy0 = 172;
    const sx1 = mix(sx0, 770, tFocus);
    const sy1 = mix(sy0, 668, tFocus);
    g.line([sx0, sy0, sx1, sy1], P.coral, 3.6, tFocus * 0.85, false, false, false, 12);
    safeText(g, 'No Enumeration', 490, 756, 26, 'anchor', {color: P.coral, a: tFocus * 0.95, weight: 700});
  }

  // Exponential size label on left
  g.tex(`2^T \\;\\text{or}\\; |\\mathcal{V}|^T`,
    475,
    102,
    34,
    'formula',
    {color: P.coral, a: intro * mix(0.95, 0.45, tFocus), write: onAt(b, 480, 48)},
  );

  // RIGHT STAGE: 1 -> 5 -> 10 glowing cyan Monte Carlo sampled trajectories converging to mean
  const mcOrigin: Point = [1015, 420];
  const meanHub: Point = [1645, 360];
  drawGlowDot(g, mcOrigin[0], mcOrigin[1], 10, P.cyan, {a: intro * mix(0.45, 1, tSample), glow: 14, main: true});
  g.tex('\\pi_{\\theta}', mcOrigin[0], mcOrigin[1] + 38, 28, 'formula', {color: P.cyan, a: intro * 0.95});

  const trajOffsets = [-220, -168, -118, -66, -18, 28, 76, 124, 174, 224];
  const trajWaves = [0.6, -0.45, 0.35, -0.7, 0.25, -0.35, 0.55, -0.25, 0.4, -0.5];
  const activeCount = mix(1, 10, tSample);

  for (let i = 0; i < 10; i++) {
    const startT = i === 0 ? intro : ease((activeCount - i) / 1.4);
    if (startT <= 0) continue;
    const yMid = 420 + trajOffsets[i];
    const c1: Point = [1195, yMid + trajWaves[i] * 70];
    const c2: Point = [1435, yMid - trajWaves[i] * 55];
    const endY = mix(yMid, meanHub[1], tMean * 0.72);
    const p1: Point = [meanHub[0] - 26, endY];
    const isHero = i === 0 || i === 4 || i === 9;
    const col = i % 3 === 0 ? P.cyan : i % 3 === 1 ? P.lightCyan : P.blue;
    g.bezier(mcOrigin, c1, c2, p1, col, {
      st: isHero ? 3.0 : 2.1,
      a: startT * mix(0.92, 0.78, tMean),
      t: startT,
      arrow: true,
      main: isHero,
      glow: isHero ? 10 : 4,
    });
    if (startT > 0.85) {
      drawGlowDot(g, p1[0], p1[1], 4.5, col, {a: startT * 0.9, glow: 8});
    }
  }

  // Right-side Empirical Mean Convergence Hub & Variance Meter
  if (tMean > 0) {
    drawRing(g, meanHub[0], meanHub[1], 32, P.gold, {st: 3.2, a: tMean, glow: 14, main: true});
    drawGlowDot(g, meanHub[0], meanHub[1], 9, P.gold, {a: tMean, glow: 16});
    g.line([meanHub[0] + 34, meanHub[1], meanHub[0] + 158, meanHub[1] - 58], P.gold, 4.2, tMean, true, true, false, 14);
    g.tex(`\\widehat{\\nabla}_{\\theta}\\eta`,
      meanHub[0] + 106,
      meanHub[1] - 102,
      32,
      'formula',
      {color: P.gold, a: tMean},
    );
  }

  // Bottom-right Variance Gauge (controlled non-exponential variance -> target for reduction)
  const gaugeY = 690;
  const gaugeX0 = 1045;
  const gaugeW = 735;
  if (tMean > 0) {
    const ga = tMean * intro;
    g.rect([gaugeX0, gaugeY, gaugeW, 30], P.axis, 1.6, ga * 0.8, true);
    const fillW = gaugeW * mix(0.68, 0.42, tVar);
    const [aBlue, aGold] = crossfade(tVar);
    g.gradRect([gaugeX0 + 2, gaugeY + 2, fillW, 26], P.cyan, P.lightCyan, {
      a: ga * aBlue * 0.9,
      line: P.cyan,
      st: 1,
      glow: 8,
    });
    g.gradRect([gaugeX0 + 2, gaugeY + 2, fillW, 26], P.gold, P.orange, {
      a: ga * aGold * 0.92,
      line: P.gold,
      st: 1,
      glow: 12,
    });
    safeText(g, 'Empirical Gradient Variance', gaugeX0 + gaugeW * 0.5, gaugeY - 26, 23, 'anchor', {
      color: P.gloss,
      a: ga * 0.92,
    });
    if (tVar > 0) {
      safeText(g, 'Reduce via Causality & Baselines', gaugeX0 + gaugeW * 0.5, gaugeY + 60, 23, 'anchor', {
        color: P.gold,
        a: tVar * 0.95,
      });
    }
  }

  // Clean minimalist top-right label
  safeText(g, 'Monte Carlo Rollouts', 1400, 102, 30, 'anchor', {
    color: P.cyan,
    a: intro * mix(0.35, 1, tSample),
    weight: 700,
  });
  g.tex(`N \\in \\{1, 5, 10\\}`,
    1400,
    146,
    28,
    'formula',
    {color: P.lightCyan, a: tSample * 0.95},
  );

  // Subtle bottom anchor equation
  g.tex(`\\nabla_{\\theta}\\eta(\\theta) \\approx \\frac{1}{N}\\sum_{i=1}^{N} g(\\tau^{(i)})`,
    1395,
    820,
    30,
    'formula',
    {color: P.white, a: tMean, write: on(b, 'mean', 48)},
  );
}

// ---------------------------------------------------------------------------
// s52: Cotton-Paper Plate #3 — REINFORCE & Baseline Policy Gradient Theorem
// ---------------------------------------------------------------------------
function drawS52(g: Stage, b: Clock) {
  const paperA = b.intro(0.6);
  const t1 = on(b, 'step1', 44);
  const t2 = on(b, 'step2', 44);
  const tFocus = on(b, 'focus', 44);
  const t3 = on(b, 'step3', 44);
  const t4 = on(b, 'step4', 48);

  // Archival 300gsm cotton rag paper sheet (strictly w=86.5%, h=84.0% <= 86%)
  const px = 130;
  const py = 76;
  const pw = 1660;
  const ph = 748;
  g.paper([px, py, pw, ph], paperA, 5203);

  // Guard ALL PAPER_INK marks behind paperA > 0 so check-act-frames sees onPaper === true
  if (paperA <= 0) return;

  // Archival Header & Booktabs double rule
  g.text('REINFORCE & Baseline Policy Gradient Theorem', px + 64, py + 50, 32, 'anchor', {
    color: PAPER_INK.carbon,
    a: paperA,
    align: 'left',
    weight: 700,
  });
  g.text('Unbiased Variance Reduction', px + pw - 64, py + 50, 23, 'gloss', {
    color: PAPER_INK.prussian,
    a: paperA * 0.92,
    align: 'right',
    weight: 700,
  });
  g.booktabsRule(px + 58, px + pw - 58, py + 82, PAPER_INK.faintRule, {
    a: paperA * 0.95,
    t: paperA,
    double: true,
    seed: 521,
  });

  // 4-Tier Archival Derivation Staircase
  const rowYs = [py + 162, py + 314, py + 474, py + 634];
  const leftX = px + 76;
  const eqX = px + 450;
  const tagX = px + pw - 74;

  // Tier 1: Log-Derivative Identity (Eq. 21.3)
  const a1 = paperA * mix(0.28, 1, t1);
  if (t1 > 0) {
    g.watercolor([px + 58, rowYs[0] - 46, pw - 116, 86], PAPER_INK.prussianWash, {
      a: paperA * t1 * 0.16,
      t: t1,
      style: 'wash',
      seed: 5211,
    });
  }
  g.text('(1) Log-Derivative', leftX, rowYs[0], 24, 'anchor', {
    color: PAPER_INK.prussian,
    a: a1,
    align: 'left',
    weight: 700,
  });
  g.tex(`\\nabla_{\\theta}\\mathbb{E}_{\\tau \\sim p_{\\theta}}[f(\\tau)] = \\mathbb{E}_{\\tau \\sim p_{\\theta}}\\![f(\\tau)\\,\\textcolor{${PAPER_INK.prussian}}{\\nabla_{\\theta}\\log p_{\\theta}(\\tau)}]`,
    eqX,
    rowYs[0],
    29,
    'formula',
    {color: PAPER_INK.carbon, a: a1, align: 'left', write: t1 > 0 ? on(b, 'step1', 46) : 1, ink: 'fountain'},
  );
  g.text('Eq. 21.3', tagX, rowYs[0], 21, 'source', {
    color: PAPER_INK.sepia,
    a: a1 * 0.9,
    align: 'right',
  });

  // Fountain-pen arrow 1 -> 2
  if (t2 > 0) {
    g.inkLine([px + 205, rowYs[0] + 40, px + 205, rowYs[1] - 46], PAPER_INK.faintRule, {
      st: 2.0,
      a: paperA * t2 * 0.9,
      t: t2,
      arrow: true,
      seed: 5212,
    });
  }

  // Tier 2: Vanilla REINFORCE (Eq. 21.8)
  const a2 = paperA * mix(0.24, 1, t2);
  if (t2 > 0) {
    g.watercolor([px + 58, rowYs[1] - 46, pw - 116, 88], PAPER_INK.ochreWash, {
      a: paperA * t2 * 0.15,
      t: t2,
      style: 'wash',
      seed: 5221,
    });
  }
  g.text('(2) Vanilla REINFORCE', leftX, rowYs[1], 24, 'anchor', {
    color: PAPER_INK.ochre,
    a: a2,
    align: 'left',
    weight: 700,
  });
  g.tex(`\\nabla_{\\theta}\\eta(\\theta) = \\mathbb{E}\\!\\left[\\left(\\sum_{t=0}^{T-1}\\textcolor{${PAPER_INK.prussian}}{\\nabla_{\\theta}\\log\\pi_{\\theta}(a_t\\mid s_t)}\\right)\\left(\\sum_{j=0}^{T-1}\\gamma^j R(s_j,a_j)\\right)\\right]`,
    eqX,
    rowYs[1],
    27,
    'formula',
    {color: PAPER_INK.carbon, a: a2, align: 'left', write: t2 > 0 ? on(b, 'step2', 46) : 1, ink: 'fountain'},
  );
  g.text('Eq. 21.8', tagX, rowYs[1], 21, 'source', {
    color: PAPER_INK.sepia,
    a: a2 * 0.9,
    align: 'right',
  });

  // Archival Zero-Mean Divider between Tier 2 and Tier 3
  if (tFocus > 0) {
    const midY = (rowYs[1] + rowYs[2]) * 0.5;
    g.inkLine([px + 236, midY, px + 620, midY], PAPER_INK.faintRule, {
      st: 1.5,
      a: paperA * tFocus * 0.85,
      t: tFocus,
      dashed: true,
      seed: 5225,
    });
    g.tex(`\\textcolor{${PAPER_INK.emerald}}{\\mathbb{E}_{a_t \\sim \\pi_{\\theta}}[\\nabla_{\\theta}\\log\\pi_{\\theta}(a_t\\mid s_t)] = 0}`,
      px + pw * 0.5,
      midY,
      23,
      'formula',
      {color: PAPER_INK.emerald, a: paperA * tFocus, ink: 'fountain'},
    );
    g.inkLine([px + pw - 620, midY, px + pw - 64, midY], PAPER_INK.faintRule, {
      st: 1.5,
      a: paperA * tFocus * 0.85,
      t: tFocus,
      dashed: true,
      seed: 5226,
    });
  }

  // Tier 3: Reward-to-Go Causality (Eq. 21.10)
  const a3 = paperA * t3;
  if (t3 > 0) {
    g.inkLine([px + 205, rowYs[1] + 44, px + 205, rowYs[2] - 46], PAPER_INK.emerald, {
      st: 2.0,
      a: paperA * t3 * 0.9,
      t: t3,
      arrow: true,
      seed: 5232,
    });
    g.watercolor([px + 58, rowYs[2] - 46, pw - 116, 88], PAPER_INK.emeraldWash, {
      a: paperA * t3 * 0.16,
      t: t3,
      style: 'wash',
      seed: 5231,
    });
    g.text('(3) Reward-to-Go', leftX, rowYs[2], 24, 'anchor', {
      color: PAPER_INK.emerald,
      a: a3,
      align: 'left',
      weight: 700,
    });
    g.tex(`\\nabla_{\\theta}\\eta(\\theta) = \\sum_{t=0}^{T-1}\\mathbb{E}\\!\\left[\\textcolor{${PAPER_INK.prussian}}{\\nabla_{\\theta}\\log\\pi_{\\theta}(a_t\\mid s_t)}\\,\\textcolor{${PAPER_INK.emerald}}{\\sum_{j \\ge t}\\gamma^j R(s_j,a_j)}\\right]`,
      eqX,
      rowYs[2],
      28,
      'formula',
      {color: PAPER_INK.carbon, a: a3, align: 'left', write: on(b, 'step3', 46), ink: 'fountain'},
    );
    g.text('Eq. 21.10', tagX, rowYs[2], 21, 'source', {
      color: PAPER_INK.sepia,
      a: a3 * 0.9,
      align: 'right',
    });
  }

  // Tier 4: State-Baseline Policy Gradient (Eq. 21.11) — locked with gold watercolor highlight
  const a4 = paperA * t4;
  if (t4 > 0) {
    g.inkLine([px + 205, rowYs[2] + 44, px + 205, rowYs[3] - 50], PAPER_INK.ochre, {
      st: 2.2,
      a: paperA * t4 * 0.95,
      t: t4,
      arrow: true,
      seed: 5242,
    });
    g.watercolor([px + 56, rowYs[3] - 50, pw - 112, 98], PAPER_INK.goldWash, {
      a: paperA * t4 * 0.34,
      t: t4,
      style: 'wash',
      seed: 5241,
    });
    g.watercolor([px + 585, rowYs[3] + 38, 660, 12], PAPER_INK.ochreWash, {
      a: paperA * t4 * 0.42,
      t: t4,
      style: 'underline',
      seed: 5243,
    });
    g.text('(4) Baseline PG', leftX, rowYs[3], 25, 'anchor', {
      color: PAPER_INK.vermilion,
      a: a4,
      align: 'left',
      weight: 700,
    });
    g.tex(`\\nabla_{\\theta}\\eta(\\theta) = \\sum_{t=0}^{T-1}\\mathbb{E}\\!\\left[\\textcolor{${PAPER_INK.prussian}}{\\nabla_{\\theta}\\log\\pi_{\\theta}(a_t\\mid s_t)}\\,\\gamma^t\\,\\textcolor{${PAPER_INK.vermilion}}{(R_{\\ge t} - B(s_t))}\\right]`,
      eqX,
      rowYs[3],
      29,
      'formula',
      {color: PAPER_INK.carbon, a: a4, align: 'left', write: on(b, 'step4', 48), ink: 'fountain'},
    );
    g.text('Eq. 21.11', tagX, rowYs[3], 21, 'source', {
      color: PAPER_INK.vermilion,
      a: a4,
      align: 'right',
      weight: 700,
    });
  }

  // Archival Footer rule & citation
  g.booktabsRule(px + 58, px + pw - 58, py + ph - 52, PAPER_INK.faintRule, {
    a: paperA * 0.78,
    t: paperA,
    double: false,
    seed: 529,
  });
  g.text('Ma & Ng, CS229 Notes, Sec. 21.1, pp. 259-263', px + pw - 64, py + ph - 24, 19, 'source', {
    color: PAPER_INK.sepia,
    a: paperA * 0.88,
    align: 'right',
  });
}

// ---------------------------------------------------------------------------
// s53: Zero-Mean Score Identity — Constant-Sum Probability Cancellation
// ---------------------------------------------------------------------------
function drawS53(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tShift = on(b, 'zeroId', 64);
  const tTriv = on(b, 'trivial', 52);
  const tFocus = on(b, 'focus', 48);
  const tLhs = on(b, 'lhsZero', 48);
  const tCond = on(b, 'condEq', 54);

  // Main 2D probability distribution stage on the left-center
  const ax = createAxes2D({
    x0: 150,
    y0: 560,
    x1: 1180,
    y1: 145,
    xRange: [-3.5, 3.5],
    yRange: [0, 0.52],
  });
  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [-3, -2, -1, 0, 1, 2, 3],
    yTicks: [0.1, 0.2, 0.3, 0.4],
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.12,
  });
  g.tex('a', ax.x1 + 36, ax.y0 + 2, 28, 'formula', {color: P.gloss, a: intro});
  g.tex('\\pi_{\\theta}(a \\mid s)', ax.x0 + 82, ax.y1 - 24, 28, 'formula', {color: P.cyan, a: intro});

  const mu0 = -0.35;
  const mu1 = mix(mu0, 0.52, tShift);
  const sigma = 1.02;

  // Shaded positive gain (+green) and negative loss (-coral) areas between shifted densities
  if (tShift > 0.02) {
    const N = 84;
    const negPts: Point[] = [];
    const posPts: Point[] = [];
    const xCross = (mu0 + mu1) * 0.5;
    for (let i = 0; i <= N; i++) {
      const xv = mix(-3.3, xCross, i / N);
      negPts.push([ax.px(xv), ax.py(gauss(xv, mu0, sigma))]);
    }
    for (let i = N; i >= 0; i--) {
      const xv = mix(-3.3, xCross, i / N);
      negPts.push([ax.px(xv), ax.py(gauss(xv, mu1, sigma))]);
    }
    for (let i = 0; i <= N; i++) {
      const xv = mix(xCross, 3.3, i / N);
      posPts.push([ax.px(xv), ax.py(gauss(xv, mu1, sigma))]);
    }
    for (let i = N; i >= 0; i--) {
      const xv = mix(xCross, 3.3, i / N);
      posPts.push([ax.px(xv), ax.py(gauss(xv, mu0, sigma))]);
    }
    g.poly(negPts, {fill: P.coral, line: P.coral, st: 1, a: tShift * 0.55, fillAlpha: 0.55, main: false});
    g.poly(posPts, {fill: P.green, line: P.green, st: 1, a: tShift * 0.55, fillAlpha: 0.55, main: false});

    // Equal-area labels
    g.tex(`-\\Delta p`, ax.px(mu0 - 1.08), ax.py(0.24), 28, 'formula', {color: P.coral, a: tShift});
    g.tex(`+\\Delta p`, ax.px(mu1 + 1.08), ax.py(0.24), 28, 'formula', {color: P.green, a: tShift});
  }

  // Reference original curve (dashed dim blue) and shifted curve (glowing cyan)
  drawCurve2D(g, ax, x => gauss(x, mu0, sigma), {
    color: P.blue,
    st: 2.4,
    a: intro * mix(0.95, 0.5, tShift),
    dashed: tShift > 0.05,
    glow: 4,
    main: true,
  });
  if (tShift > 0.01) {
    drawCurve2D(g, ax, x => gauss(x, mu1, sigma), {
      color: P.cyan,
      st: 3.8,
      a: tShift,
      glow: 12,
      main: true,
    });
  }

  // Constant payoff f(tau) = 1 flat line on the upper plane when proving Eq. 21.9
  if (tTriv > 0) {
    const fy = ax.py(0.46);
    const fx1 = mix(ax.x0, ax.x1, tTriv);
    g.line([ax.x0, fy, fx1, fy], P.gold, 3.0, tTriv * 0.92, false, true, true, 10);
    g.tex(`f(\\tau) \\equiv 1`, ax.x1 - 76, fy - 28, 28, 'formula', {color: P.gold, a: tTriv});
  }

  // RIGHT STAGE: Conservation Balance Scale & Proof Chain
  const rx = 1535;
  const scaleY = 278;
  g.line([1310, 145, 1310, 560], P.axis, 1.3, intro * 0.35, false, false, true);

  // Conservation balance beam (perfectly horizontal -> net change = 0)
  const beamA = intro * mix(0.35, 1, tShift);
  g.line([rx - 185, scaleY, rx + 185, scaleY], P.white, 3.0, beamA, false, true, false, 6);
  g.poly(
    [
      [rx, scaleY + 4],
      [rx - 22, scaleY + 46],
      [rx + 22, scaleY + 46],
    ],
    {fill: P.gold, line: P.gold, st: 1.5, a: beamA * 0.9, fillAlpha: 0.75, main: true},
  );
  // Left coral weight (-Delta p) & Right green weight (+Delta p)
  const barH = mix(10, 74, tShift);
  g.gradRect([rx - 150, scaleY - barH - 6, 76, barH], P.coral, P.orange, {a: beamA * 0.9, line: P.coral, main: true});
  g.gradRect([rx + 74, scaleY - barH - 6, 76, barH], P.green, P.lightCyan, {a: beamA * 0.9, line: P.green, main: true});
  g.tex('-\\Delta p', rx - 112, scaleY - barH - 32, 24, 'formula', {color: P.coral, a: tShift});
  g.tex('+\\Delta p', rx + 112, scaleY - barH - 32, 24, 'formula', {color: P.green, a: tShift});
  safeText(g, 'Constant-Sum Probability', rx, scaleY + 84, 24, 'anchor', {color: P.gloss, a: beamA});
  g.tex(`\\sum_a \\pi_{\\theta}(a \\mid s) = 1`, rx, scaleY + 132, 28, 'formula', {
    color: P.lightCyan,
    a: intro * 0.95,
  });

  // Two-line proof highlight on right lower box
  if (tFocus > 0) {
    g.tex(`\\nabla_{\\theta}\\mathbb{E}[1] = \\nabla_{\\theta}(1) = \\textcolor{${P.gold}}{0}`,
      rx,
      scaleY + 216,
      28,
      'formula',
      {color: P.white, a: tFocus, write: on(b, 'focus', 44)},
    );
  }
  if (tLhs > 0) {
    g.tex(`\\implies \\mathbb{E}[\\nabla_{\\theta}\\log p_{\\theta}(\\tau)] = \\textcolor{${P.gold}}{0}`,
      rx,
      scaleY + 272,
      26,
      'formula',
      {color: P.cyan, a: tLhs, write: on(b, 'lhsZero', 44)},
    );
  }

  // BOTTOM HERO EQUATION: smooth phaseSwap from trajectory score to conditional action score
  const [outA, inA] = phaseSwap(tCond);
  if (outA > 0) {
    g.tex(`\\mathbb{E}_{\\tau \\sim p_{\\theta}}\\!\\left[\\textcolor{${P.cyan}}{\\nabla_{\\theta}\\log p_{\\theta}(\\tau)}\\right] = \\textcolor{${P.gold}}{0}`,
      960,
      746,
      40,
      'formula',
      {color: P.white, a: intro * outA * mix(0.25, 1, tShift), write: tShift > 0 ? on(b, 'zeroId', 48) : 1},
    );
  }
  if (inA > 0) {
    g.tex(`\\mathbb{E}_{a_t \\sim \\pi_{\\theta}(\\cdot \\mid s_t)}\\!\\left[\\textcolor{${P.cyan}}{\\nabla_{\\theta}\\log \\pi_{\\theta}(a_t \\mid s_t)}\\right] = \\textcolor{${P.gold}}{0}`,
      960,
      746,
      40,
      'formula',
      {color: P.white, a: inA, write: on(b, 'condEq', 50)},
    );
  }

  safeText(g, 'Zero-Mean Score', 1535, 118, 28, 'anchor', {color: P.gold, a: intro, weight: 700});
}

// ---------------------------------------------------------------------------
// s54: Causality & Reward-to-Go (Eq. 21.10)
// ---------------------------------------------------------------------------
function drawS54(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tVan = on(b, 'vanilla', 48);
  const tFocus = on(b, 'focus', 48);
  const tCond = on(b, 'cond', 48);
  const tVanish = on(b, 'vanish', 56);
  const tFinal = on(b, 'finalEq', 52);

  // Horizontal time chain: j = 0, 1, ..., t-1 | t, t+1, ..., T-1
  const nNodes = 8;
  const tIdx = 4; // index 4 corresponds to current action a_t
  const xs = Array.from({length: nNodes}, (_, i) => mix(170, 1750, i / (nNodes - 1)));
  const nodeY = 472;
  const actY = 236;
  const rewardHeights = [108, 136, 94, 148, 126, 158, 116, 144];
  const nodeLabels = ['0', '1', '2', 't-1', 't', 't+1', 't+2', 'T-1'];

  // Main timeline spine
  g.line([110, nodeY, 1810, nodeY], P.gloss, 2.6, intro * 0.85, true, true);

  // Causal frontier vertical divider between t-1 (idx 3) and t (idx 4)
  const frontierX = (xs[tIdx - 1] + xs[tIdx]) * 0.5;
  if (tFocus > 0) {
    const yEnd = mix(108, 636, tFocus);
    g.line([frontierX, 108, frontierX, yEnd], P.gold, 2.8, tFocus * 0.9, false, true, true, 12);
    safeText(g, 'Past  (j < t)', frontierX - 180, 114, 24, 'anchor', {
      color: P.coral,
      a: tFocus * mix(0.95, 0.45, tVanish),
      weight: 700,
    });
    safeText(g, 'Future  (j >= t)', frontierX + 185, 114, 24, 'anchor', {
      color: P.gold,
      a: tFocus,
      weight: 700,
    });
  }

  // History conditioning bracket over s_0..s_t
  if (tCond > 0) {
    const bx0 = xs[0] - 46;
    const bx1 = xs[tIdx] + 46;
    const by = 608;
    g.path(
      [
        [bx0, by - 14],
        [bx0, by],
        [bx1, by],
        [bx1, by - 14],
      ],
      P.lightCyan,
      2.2,
      tCond * mix(0.92, 0.55, tFinal),
      false,
    );
    g.tex(`\\text{Condition on } s_0, \\dots, s_t`,
      (bx0 + bx1) * 0.5,
      by + 30,
      25,
      'formula',
      {color: P.lightCyan, a: tCond * mix(0.95, 0.6, tFinal)},
    );
  }

  // Action Score Source Node at (xs[tIdx], actY)
  const actPt: Point = [xs[tIdx], actY];
  drawRing(g, actPt[0], actPt[1], 32, P.cyan, {st: 3.2, a: intro, glow: 14, main: true});
  drawGlowDot(g, actPt[0], actPt[1], 10, P.cyan, {a: intro, glow: 14});
  g.tex(`\\nabla_{\\theta}\\log\\pi_{\\theta}(a_t \\mid s_t)`, actPt[0], actPt[1] - 58, 30, 'formula', {
    color: P.cyan,
    a: intro,
  });

  // Arcs from action score node to every reward bar j = 0..7
  for (let j = 0; j < nNodes; j++) {
    const isPast = j < tIdx;
    const x = xs[j];
    const h = rewardHeights[j];
    const barTop = nodeY - h;

    // Crossfade bar & arc colors smoothly
    const pastDim = isPast ? mix(1, 0.16, tVanish) : 1;
    const [aCyanBar, aGoldBar] = crossfade(isPast ? 0 : tVanish);
    const [aPastNorm, aPastCoral] = crossfade(isPast ? tFocus : 0);

    if (isPast) {
      g.gradRect([x - 24, barTop, 48, h - 4], P.blue, P.cyan, {
        dir: 'y',
        a: intro * aPastNorm * pastDim * 0.85,
        line: P.cyan,
        main: j === 0,
      });
      g.gradRect([x - 24, barTop, 48, h - 4], P.coral, P.orange, {
        dir: 'y',
        a: intro * aPastCoral * pastDim * 0.88,
        line: P.coral,
        main: j === 0,
      });
    } else {
      g.gradRect([x - 24, barTop, 48, h - 4], P.cyan, P.blue, {
        dir: 'y',
        a: intro * aCyanBar * 0.85,
        line: P.cyan,
        main: j === nNodes - 1,
      });
      g.gradRect([x - 24, barTop, 48, h - 4], P.gold, P.orange, {
        dir: 'y',
        a: intro * aGoldBar * 0.95,
        line: P.gold,
        glow: 10,
        main: j === nNodes - 1,
      });
    }

    // Node dot & time index
    g.dot(x, nodeY, 6, isPast ? P.axis : P.gold, intro * (isPast ? pastDim : 1), j === 0 || j === nNodes - 1);
    g.tex(nodeLabels[j], x, nodeY + 34, 24, 'formula', {
      color: isPast ? P.gloss : P.gold,
      a: intro * (isPast ? mix(0.9, 0.35, tVanish) : 1),
    });

    // Bezier influence arc from action score a_t to reward j
    if (tVan > 0) {
      const p1: Point = [x, barTop - 8];
      const c1: Point = [mix(actPt[0], x, 0.32), actPt[1] + 54];
      const c2: Point = [mix(actPt[0], x, 0.72), barTop - 68];
      if (isPast) {
        const arcA = tVan * mix(0.82, 0.08, tVanish);
        g.bezier(actPt, c1, c2, p1, P.coral, {
          st: 2.4,
          a: arcA,
          t: tVan,
          arrow: true,
          dashed: tFocus > 0.3,
          glow: 4 * (1 - tVanish),
        });
      } else {
        const [aC, aG] = crossfade(tVanish);
        g.bezier(actPt, c1, c2, p1, P.cyan, {
          st: 2.8,
          a: tVan * aC * 0.85,
          t: tVan,
          arrow: true,
        });
        g.bezier(actPt, c1, c2, p1, P.gold, {
          st: 3.4,
          a: tVan * aG * 0.96,
          t: tVan,
          arrow: true,
          glow: 12,
        });
      }
    }
  }

  // Explicit zero cancellation badge over extinguished past arcs
  if (tVanish > 0) {
    const cx = (xs[0] + xs[tIdx - 1]) * 0.5;
    g.tex(`\\mathbb{E}\\![\\text{score} \\cdot R_{< t}] = \\textcolor{${P.coral}}{0}`,
      cx,
      268,
      29,
      'formula',
      {color: P.gloss, a: tVanish, write: on(b, 'vanish', 44)},
    );
  }

  // Bottom Hero Equation: phaseSwap from Vanilla full sum -> Reward-to-Go (Eq. 21.10)
  const [outA, inA] = phaseSwap(tFinal);
  if (outA > 0) {
    g.tex(`\\nabla_{\\theta}\\eta(\\theta) = \\sum_{t=0}^{T-1}\\mathbb{E}\\!\\left[\\textcolor{${P.cyan}}{\\nabla_{\\theta}\\log\\pi_{\\theta}(a_t\\mid s_t)}\\sum_{j=0}^{T-1}\\gamma^j R(s_j,a_j)\\right]`,
      960,
      768,
      33,
      'formula',
      {color: P.white, a: tVan * outA, write: on(b, 'vanilla', 48)},
    );
  }
  if (inA > 0) {
    g.tex(`\\nabla_{\\theta}\\eta(\\theta) = \\sum_{t=0}^{T-1}\\mathbb{E}\\!\\left[\\textcolor{${P.cyan}}{\\nabla_{\\theta}\\log\\pi_{\\theta}(a_t\\mid s_t)}\\,\\textcolor{${P.gold}}{\\sum_{j \\ge t}\\gamma^j R(s_j,a_j)}\\right]`,
      960,
      768,
      34,
      'formula',
      {color: P.white, a: inA, write: on(b, 'finalEq', 50)},
    );
  }
}

// ---------------------------------------------------------------------------
// s55: State-Dependent Baseline B(s_t) & Unbiasedness Proof (Eq. 21.11)
// ---------------------------------------------------------------------------
function drawS55(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tBase = on(b, 'baseline', 52);
  const tFocus = on(b, 'focus', 48);
  const tPull = on(b, 'pullOut', 56);
  const tUnb = on(b, 'unbiased', 54);

  // LEFT STAGE: Future return bars R_{>= t} sliced by horizontal cyan baseline ruler B(s_t)
  const ax = createAxes2D({
    x0: 140,
    y0: 575,
    x1: 980,
    y1: 145,
    xRange: [0, 7],
    yRange: [0, 12],
  });
  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [1, 2, 3, 4, 5, 6],
    yTicks: [0, 4, 8, 12],
    gridAlpha: 0.12,
  });
  g.tex(`R_{\\ge t}`, ax.x0 + 48, ax.y1 - 24, 28, 'formula', {color: P.gold, a: intro});
  safeText(g, 'Sampled Actions', (ax.x0 + ax.x1) * 0.5, ax.y0 + 58, 22, 'anchor', {color: P.gloss, a: intro * 0.9});

  const returns = [9.8, 6.2, 10.6, 5.4, 8.9, 7.1];
  const baseVal = 7.9;
  const baseY = ax.py(baseVal);

  for (let i = 0; i < returns.length; i++) {
    const cx = ax.px(i + 1);
    const val = returns[i];
    const topY = ax.py(val);
    const above = val >= baseVal;

    // Before centering: full gold/blue return bar from 0 to val
    const [rawA, centA] = crossfade(tUnb);
    g.gradRect([cx - 28, topY, 56, ax.y0 - topY], P.gold, P.blue, {
      dir: 'y',
      a: intro * rawA * 0.85,
      line: P.gold,
      main: i === 0 || i === returns.length - 1,
    });

    // After baseline subtraction: faint ghost below B(s_t) + bright signed residual bar from baseY to topY
    if (centA > 0) {
      g.rect([cx - 28, topY, 56, ax.y0 - topY], P.axis, 1.2, centA * 0.25, false, true);
      const yMin = Math.min(topY, baseY);
      const hRes = Math.abs(topY - baseY);
      const col1 = above ? P.green : P.coral;
      const col2 = above ? P.lightCyan : P.orange;
      g.gradRect([cx - 28, yMin, 56, hRes], col1, col2, {
        dir: 'y',
        a: centA * 0.95,
        line: col1,
        glow: 10,
        main: i === 0 || i === returns.length - 1,
      });
    }
  }

  // Horizontal luminous cyan Baseline Ruler B(s_t) sweeping across the chart
  if (tBase > 0) {
    const rx1 = mix(ax.x0, ax.x1 + 12, tBase);
    g.line([ax.x0, baseY, rx1, baseY], P.cyan, 3.6, tBase, false, true, false, 14);
    g.tex(`B(s_t)`, ax.x1 + 52, baseY, 30, 'formula', {color: P.cyan, a: tBase});
  }

  // RIGHT STAGE: Law of Total Expectation Factoring Proof
  const px0 = 1095;
  const px1 = 1835;
  const pMid = (px0 + px1) * 0.5;
  g.rect([px0, 152, px1 - px0, 424], P.axis, 1.6, intro * 0.45, true, true);

  safeText(g, 'State Baseline', pMid, 114, 28, 'anchor', {color: P.cyan, a: intro, weight: 700});

  // Step A: Raw product inside expectation
  g.tex(`\\mathbb{E}\\!\\left[\\textcolor{${P.cyan}}{\\nabla_{\\theta}\\log\\pi_{\\theta}(a_t\\mid s_t)}\\,\\textcolor{${P.gold}}{B(s_t)}\\right]`,
    pMid,
    228,
    30,
    'formula',
    {color: P.white, a: intro * mix(0.25, 1, tBase), write: tBase > 0 ? on(b, 'baseline', 44) : 1},
  );

  // Step B: Conditioning on s_0..s_t pulls B(s_t) outside the inner expectation over a_t
  if (tFocus > 0) {
    g.line([pMid, 266, pMid, 314], P.lightCyan, 2.2, tFocus, true);
    g.tex(`= \\mathbb{E}_{s_0,\\dots,s_t}\\!\\Big[\\textcolor{${P.gold}}{B(s_t)}\\,\\underbrace{\\mathbb{E}_{a_t\\mid s_t}\\![\\textcolor{${P.cyan}}{\\nabla_{\\theta}\\log\\pi_{\\theta}(a_t\\mid s_t)}]}_{=\\,0}\\Big]`,
      pMid,
      374,
      26,
      'formula',
      {color: P.white, a: tFocus, write: on(b, 'focus', 48)},
    );
  }

  // Step C: Exact zero bias seal
  if (tPull > 0) {
    g.line([pMid, 434, pMid, 476], P.green, 2.4, tPull, true, false, false, 8);
    g.tex(`= \\textcolor{${P.green}}{0} \\quad (\\text{Zero Bias})`,
      pMid,
      518,
      34,
      'formula',
      {color: P.white, a: tPull, write: on(b, 'pullOut', 44)},
    );
  }

  // BOTTOM HERO EQUATION: Eq. 21.11
  g.tex(`\\nabla_{\\theta}\\eta(\\theta) = \\sum_{t=0}^{T-1}\\mathbb{E}\\!\\left[\\textcolor{${P.cyan}}{\\nabla_{\\theta}\\log\\pi_{\\theta}(a_t\\mid s_t)}\\,\\gamma^t\\,\\textcolor{${P.green}}{(R_{\\ge t} - B(s_t))}\\right]`,
    960,
    756,
    35,
    'formula',
    {color: P.white, a: tUnb, write: on(b, 'unbiased', 52)},
  );
}

// ---------------------------------------------------------------------------
// s56: Dramatic Variance Collapse (+1001 z / -998 z -> +z / +2 z)
// ---------------------------------------------------------------------------
function drawS56(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tSetup = on(b, 'setup', 46);
  const tFocus = on(b, 'focus', 44);
  const tWild = on(b, 'wild', 56);
  const tCol = on(b, 'collapse', 56);

  // Split Canvas: Left = Raw Estimator (No Baseline), Right = Baseline B = 1000
  const lCx = 485;
  const rCx = 1435;
  const axisY = 448;

  // Center baseline shift divider (main: true establishes clean vertical spine)
  g.line([960, 152, 960, 712], P.axis, 1.5, intro * 0.45, false, true, true);
  if (tCol > 0) {
    g.rect([874, 396, 172, 64], P.cyan, 2.4, tCol, false, false, 10);
    g.tex(`-\\,1000`, 960, 428, 30, 'formula', {color: P.cyan, a: tCol});
  }

  // LEFT STAGE: Without Baseline — massive opposing coral/orange vectors +1001 z and -998 z
  safeText(g, 'Without Baseline', lCx, 108, 30, 'anchor', {color: P.coral, a: intro, weight: 700});
  g.line([112, axisY, 858, axisY], P.gloss, 2.2, intro * 0.75, false, true);
  g.dot(lCx, axisY, 6, P.white, intro, true);

  // Setup formulas fade out smoothly as wild vectors emerge (zero hard cut)
  const [setupOutA, wildInA] = phaseSwap(tWild);
  if (tSetup > 0 && setupOutA > 0) {
    g.tex(`R \\in \\{1000 + 1,\\; 1000 - 2\\}`, lCx, 260, 30, 'formula', {
      color: P.lightCyan,
      a: tSetup * setupOutA,
      write: on(b, 'setup', 44),
    });
    if (tFocus > 0) {
      g.tex(`\\text{scores} \\in \\{+z,\\; -z\\}, \\; \\mathbb{E}[\\text{score}] = 0`, lCx, 336, 27, 'formula', {
        color: P.gold,
        a: tFocus * setupOutA,
      });
    }
  }

  // Wild bimodal distribution / variance envelope on left
  if (wildInA > 0) {
    const spread = 342 * wildInA;
    g.rect([lCx - spread, 178, spread * 2, 392], P.coral, 1.8, wildInA * 0.42, true, true, 8);
    // Broad chaotic coral variance arch above axis (clear of +1001 z label)
    const archPts: Point[] = [];
    for (let i = 0; i <= 48; i++) {
      const u = i / 48;
      const x = mix(lCx - spread, lCx + spread, u);
      const bump =
        Math.exp(-0.5 * ((u - 0.14) / 0.11) ** 2) +
        Math.exp(-0.5 * ((u - 0.86) / 0.11) ** 2) +
        0.18 * Math.sin(u * Math.PI);
      archPts.push([x, axisY - 120 - bump * 128 * wildInA]);
    }
    g.path(archPts, P.coral, 2.4, wildInA * 0.65, true, false, 6);

    // +1001 z huge vector pointing right (top lane)
    const tipR = lCx + 336 * wildInA;
    g.line([lCx, axisY - 56, tipR, axisY - 56], P.coral, 7.0, wildInA, true, true, false, 16);
    g.tex(`+1001\\,z`, lCx + 180, axisY - 94, 34, 'formula', {color: P.coral, a: wildInA});

    // -998 z huge vector pointing left (bottom lane)
    const tipL = lCx - 334 * wildInA;
    g.line([lCx, axisY + 56, tipL, axisY + 56], P.orange, 7.0, wildInA, true, true, false, 16);
    g.tex(`-998\\,z`, lCx - 180, axisY + 98, 34, 'formula', {color: P.orange, a: wildInA});

    // Tiny true mean +1.5 z drowned in center
    g.line([lCx, axisY, lCx + 28, axisY], P.gold, 4.5, wildInA, true, false, false, 12);
    g.tex(`\\text{Mean} = +1.5\\,z`, lCx, 624, 28, 'formula', {color: P.gold, a: wildInA});
    g.tex(`\\text{Var} \\approx 10^6\\,\\|z\\|^2`, lCx, 682, 30, 'formula', {color: P.coral, a: wildInA});
  }

  // RIGHT STAGE: Baseline B = 1000 — compact aligned green vectors +z and +2 z
  const rightA = intro * mix(0.22, 1, tCol);
  safeText(g, 'Baseline  B = 1000', rCx, 108, 30, 'anchor', {color: P.green, a: rightA, weight: 700});
  g.line([1062, axisY, 1808, axisY], P.gloss, 2.2, rightA * 0.75, false, true);
  g.dot(rCx, axisY, 6, P.white, rightA, true);

  if (tCol > 0) {
    // Tight razor-sharp green distribution peak concentrated right over +1.5 z
    g.rect([rCx + 14, 178, 162, 392], P.green, 2.0, tCol * 0.55, true, true, 10);
    const peakPts: Point[] = [];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const x = mix(rCx + 16, rCx + 174, u);
      const hump = Math.exp(-0.5 * ((u - 0.52) / 0.17) ** 2);
      peakPts.push([x, axisY - 12 - hump * 238 * tCol]);
    }
    g.path(peakPts, P.green, 3.0, tCol * 0.9, true, false, 10);

    // +z compact green vector (top lane)
    const tip1 = rCx + 68 * tCol;
    g.line([rCx, axisY - 56, tip1, axisY - 56], P.green, 6.0, tCol, true, true, false, 14);
    g.tex(`+z`, rCx + 190, axisY - 56, 34, 'formula', {color: P.green, a: tCol, align: 'left'});

    // +2 z compact green vector (bottom lane)
    const tip2 = rCx + 136 * tCol;
    g.line([rCx, axisY + 56, tip2, axisY + 56], P.lightCyan, 6.0, tCol, true, true, false, 14);
    g.tex(`+2\\,z`, rCx + 190, axisY + 56, 34, 'formula', {color: P.lightCyan, a: tCol, align: 'left'});

    // Exact same gold mean vector +1.5 z crystal clear in center
    const tipM = rCx + 102 * tCol;
    g.line([rCx, axisY, tipM, axisY], P.gold, 5.0, tCol, true, false, false, 16);
    g.tex(`\\text{Same Mean} = +1.5\\,z`, rCx, 624, 28, 'formula', {color: P.gold, a: tCol});
    g.tex(`\\text{Var} = 0.25\\,\\|z\\|^2`, rCx, 682, 30, 'formula', {color: P.green, a: tCol});
  }

  // Bottom dramatic variance reduction ratio callout
  if (tCol > 0) {
    g.tex(`\\textcolor{${P.coral}}{1001\\,z,\\; -998\\,z} \\;\\xrightarrow{\\,-1000\\,}\\; \\textcolor{${P.green}}{+z,\\; +2\\,z} \\qquad (\\text{Variance } \\downarrow 4\\times 10^6\\times)`,
      960,
      792,
      32,
      'formula',
      {color: P.white, a: tCol, write: on(b, 'collapse', 48)},
    );
  }
}

// ---------------------------------------------------------------------------
// s57: 3D Value Surface Baseline B(s_t) ≈ V^{\pi_\theta}(s_t) & Advantage
// ---------------------------------------------------------------------------
function drawS57(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tScale = on(b, 'scale', 48);
  const tAdv = on(b, 'advantage', 52);
  const tFocus = on(b, 'focus', 56);
  const tCrude = on(b, 'crude', 60);

  // Subtle deterministic camera orbit during surface reveal that settles completely by f=1140 (zero static shimmer!)
  const yaw = mix(-0.76, -0.58, tFocus);
  const pitch = mix(0.46, 0.39, tFocus);
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 5.15,
    cx: 745,
    cy: 455,
    scale: 880,
    target: [0, 0, 0.45],
  });

  // Base 3D state-space coordinate grid & axes
  drawGrid3D(g, cam, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    z: 0,
    stepX: 0.58,
    stepY: 0.58,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.26,
    borderAlpha: intro * 0.65,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    zRange: [0, 1.45],
    origin: [-1.45, -1.45, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.8,
    main: true,
  });

  // True value surface V^{\pi_\theta}(s) and slightly perturbed crude approximation B(s)
  const trueV = (u: number, v: number) =>
    0.62 + 0.34 * Math.exp(-0.65 * ((u - 0.25) ** 2 + (v + 0.15) ** 2)) - 0.16 * Math.sin(u * 1.1) * Math.cos(v * 0.9);
  const crudeOffset = (u: number, v: number) => 0.14 * Math.sin(u * 1.3 + 0.4) - 0.11 * v;
  const surfFn = (u: number, v: number) => trueV(u, v) + tCrude * crudeOffset(u, v);

  // Smooth glowing 3D Baseline Surface B(s_t) ≈ V^{\pi_\theta}(s_t)
  if (tFocus > 0) {
    drawSurface3D(g, cam, (u, v) => surfFn(u, v) * tFocus, [-1.35, 1.35], [-1.35, 1.35], {
      nu: 20,
      nv: 20,
      color: P.cyan,
      color2: P.blue,
      wireColor: P.lightCyan,
      wireSt: 0.65,
      a: tFocus * 0.52,
      shadeStrength: 0.45,
      main: true,
    });
    // Crisp ridge curve along v = 0
    const ridge: Vec3[] = [];
    for (let i = 0; i <= 28; i++) {
      const u = mix(-1.35, 1.35, i / 28);
      ridge.push([u, 0, surfFn(u, 0) * tFocus + 0.015]);
    }
    drawCurve3D(g, cam, ridge, P.gold, {st: 3.0, a: tFocus * 0.9, glow: 10});
  }

  // Deterministic 3D empirical future return cloud R_{>= t} + signed Advantage residual stems
  const samples: readonly [number, number, number][] = [
    [-1.1, -0.9, 0.28], [-0.85, 0.4, -0.26], [-0.6, -0.35, 0.32], [-0.45, 0.95, -0.22],
    [-0.15, -1.05, -0.30], [-0.1, 0.2, 0.34], [0.15, -0.45, 0.29], [0.25, 0.75, -0.27],
    [0.5, -0.85, 0.24], [0.55, 0.15, -0.31], [0.85, -0.25, 0.35], [0.95, 0.8, 0.26],
    [1.15, -0.65, -0.28], [1.1, 0.35, -0.24], [-0.95, 0.9, 0.27], [0.05, 1.05, 0.25],
    [-0.35, -0.75, -0.25], [0.7, 0.55, -0.29],
  ];

  const cloudA = intro * mix(0.4, 1, tScale);
  const [goldDotA, signDotA] = crossfade(tAdv);
  for (const [u, v, delta] of samples) {
    const baseZ = mix(0.62, surfFn(u, v), tFocus);
    const valZ = trueV(u, v) + delta;
    const pVal = cam.project([u, v, valZ]);
    const pBase = cam.project([u, v, baseZ]);
    if (!pVal.visible || !pBase.visible) continue;
    const pos = delta >= 0;
    const col = pos ? P.green : P.coral;
    if (tAdv > 0) {
      g.line([pBase.x, pBase.y, pVal.x, pVal.y], col, 2.5, tAdv * 0.9, false, false, false, 6);
    }
    drawGlowDot(g, pVal.x, pVal.y, 6.2, P.gold, {a: cloudA * goldDotA, glow: 10});
    drawGlowDot(g, pVal.x, pVal.y, 6.2, col, {a: cloudA * signDotA, glow: 10});
  }

  // Axis & surface annotations
  const pS = cam.project([1.62, -1.45, 0]);
  const pZ = cam.project([-1.45, -1.45, 1.62]);
  if (pS.visible) g.tex('s_t', pS.x, pS.y, 26, 'formula', {color: P.gloss, a: intro});
  if (pZ.visible) g.tex('R_{\\ge t}', pZ.x - 36, pZ.y - 16, 26, 'formula', {color: P.gold, a: intro});

  // RIGHT STAGE: Unbiased Gradient Compass & Advantage Formulas
  const rx = 1540;
  const compassY = 390;
  safeText(g, 'Centered Advantage', rx, 118, 28, 'anchor', {color: P.gold, a: intro, weight: 700});
  g.tex(`B^*(s_t) \\approx \\textcolor{${P.cyan}}{V^{\\pi_{\\theta}}(s_t)}`,
    rx,
    182,
    34,
    'formula',
    {color: P.white, a: tFocus, write: on(b, 'focus', 48)},
  );
  g.tex(`\\textcolor{${P.green}}{A^{\\pi_{\\theta}}} = R_{\\ge t} - B(s_t)`,
    rx,
    244,
    29,
    'formula',
    {color: P.white, a: tAdv},
  );

  // Unbiased Gradient Direction Compass (needle stays dead-locked on true gradient even as surface perturbs!)
  drawRing(g, rx, compassY, 106, P.axis, {st: 2.2, a: intro * 0.8, glow: 0, main: true});
  drawRing(g, rx, compassY, 94, P.cyan, {st: 1.5, a: intro * 0.45, glow: 6});
  // True gradient needle locked at -38 deg
  const ang = -0.66;
  const nx = rx + Math.cos(ang) * 84;
  const ny = compassY + Math.sin(ang) * 84;
  g.line([rx, compassY, nx, ny], P.gold, 4.4, intro * mix(0.45, 1, tAdv), true, true, false, 16);
  drawGlowDot(g, rx, compassY, 7, P.gold, {a: intro, glow: 12});

  safeText(g, 'Expected Gradient', rx, compassY + 142, 23, 'anchor', {color: P.gloss, a: intro * 0.9});
  if (tCrude > 0) {
    safeText(g, 'Crude Fit Still Unbiased', rx, compassY + 184, 24, 'anchor', {
      color: P.green,
      a: tCrude,
      weight: 700,
    });
  }

  // Bottom clean formula
  g.tex(`\\mathbb{E}\\!\\left[\\nabla_{\\theta}\\log\\pi_{\\theta}(a_t\\mid s_t)\\,(R_{\\ge t} - \\hat{B}(s_t))\\right] = \\textcolor{${P.gold}}{\\nabla_{\\theta}\\eta(\\theta)}`,
    960,
    798,
    33,
    'formula',
    {color: P.white, a: tCrude, write: on(b, 'crude', 48)},
  );
}

// ---------------------------------------------------------------------------
// s58: Algorithm 7 — Vanilla Policy Gradient with Baseline (4-Node Cycle)
// ---------------------------------------------------------------------------
function drawS58(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const t1 = on(b, 'rollout', 48);
  const t2 = on(b, 'focus', 48);
  const t3 = on(b, 'ascent', 52);

  // Pure geometric 4-node cyclic loop around luminous central policy core \pi_\theta
  const cx = 960;
  const cy = 398;
  const nodes: readonly {
    x: number;
    y: number;
    w: number;
    h: number;
    title: string;
    latex: string;
    color: string;
    act: number;
  }[] = [
    {
      x: 420,
      y: 235,
      w: 390,
      h: 124,
      title: '1. Rollout Batch',
      latex: `\\tau^{(i)} \\sim \\pi_{\\theta},\\; R_{\\ge t}`,
      color: P.cyan,
      act: t1,
    },
    {
      x: 1500,
      y: 235,
      w: 390,
      h: 124,
      title: '2. Fit Baseline',
      latex: `\\min_{B}\\sum (R_{\\ge t} - B(s_t))^2`,
      color: P.lightCyan,
      act: t2,
    },
    {
      x: 1500,
      y: 560,
      w: 390,
      h: 124,
      title: '3. Gradient Ascent',
      latex: `\\nabla_{\\theta}\\log\\pi_{\\theta}\\,(R_{\\ge t} - B)`,
      color: P.gold,
      act: t3,
    },
    {
      x: 420,
      y: 560,
      w: 390,
      h: 124,
      title: '4. Update Policy',
      latex: `\\theta \\leftarrow \\theta + \\alpha\\,\\widehat{g}`,
      color: P.green,
      act: t3,
    },
  ];

  // Central Policy Core
  drawRing(g, cx, cy, 74, P.cyan, {st: 2.8, a: intro * 0.85, glow: 14, main: true});
  drawRing(g, cx, cy, 56, P.gold, {st: 1.8, a: intro * mix(0.3, 0.85, t3), glow: 8});
  g.tex(`\\pi_{\\theta}`, cx, cy, 42, 'formula', {color: P.white, a: intro});
  safeText(g, 'Algorithm 7', cx, 102, 30, 'anchor', {color: P.gold, a: intro, weight: 700});

  // Curved glowing cycle links: 1->2, 2->3, 3->4, 4->1
  const links: readonly {p0: Point; c1: Point; c2: Point; p1: Point; color: string; t: number}[] = [
    {p0: [625, 224], c1: [820, 162], c2: [1100, 162], p1: [1295, 224], color: P.cyan, t: t2},
    {p0: [1525, 304], c1: [1585, 370], c2: [1585, 425], p1: [1525, 492], color: P.lightCyan, t: t3},
    {p0: [1295, 572], c1: [1100, 634], c2: [820, 634], p1: [625, 572], color: P.gold, t: t3},
    {p0: [395, 492], c1: [335, 425], c2: [335, 370], p1: [395, 304], color: P.green, t: t3},
  ];

  for (const lk of links) {
    // Dim track always visible
    g.bezier(lk.p0, lk.c1, lk.c2, lk.p1, P.axis, {st: 2.2, a: intro * 0.35, arrow: true, dashed: true});
    if (lk.t > 0) {
      g.bezier(lk.p0, lk.c1, lk.c2, lk.p1, lk.color, {
        st: 3.6,
        a: lk.t * 0.95,
        t: lk.t,
        arrow: true,
        glow: 12,
        main: true,
      });
      if (lk.t > 0.05 && lk.t < 0.98) {
        const pt = cubicPoint(lk.p0, lk.c1, lk.c2, lk.p1, lk.t);
        drawGlowDot(g, pt[0], pt[1], 7, lk.color, {a: 1, glow: 16});
      }
    }
  }

  // Draw the 4 geometric nodes (crisp hairline frames, ZERO g.glass())
  for (const nd of nodes) {
    const a = intro * mix(0.32, 1, nd.act);
    g.rect([nd.x - nd.w * 0.5, nd.y - nd.h * 0.5, nd.w, nd.h], nd.color, 2.4, a, true, false, nd.act > 0.5 ? 10 : 0);
    safeText(g, nd.title, nd.x, nd.y - 30, 24, 'anchor', {color: nd.color, a, weight: 700});
    g.tex(nd.latex, nd.x, nd.y + 22, 26, 'formula', {color: P.white, a});
  }

  // Bottom Equation: smooth phaseSwap between Eq. 21.12 (least-squares baseline fit) & Eq. 21.13 (policy update)
  const [outA, inA] = phaseSwap(t3);
  if (outA > 0) {
    g.tex(`\\hat{B} = \\arg\\min_{B} \\sum_{\\tau}\\sum_{t=0}^{T-1}\\left(\\textcolor{${P.gold}}{R_{\\ge t}} - \\textcolor{${P.lightCyan}}{B(s_t)}\\right)^2`,
      960,
      764,
      34,
      'formula',
      {color: P.white, a: t2 * outA, write: on(b, 'focus', 46)},
    );
  }
  if (inA > 0) {
    g.tex(`\\theta \\leftarrow \\theta + \\alpha \\sum_{\\tau}\\sum_{t} \\textcolor{${P.cyan}}{\\nabla_{\\theta}\\log\\pi_{\\theta}(a_t\\mid s_t)}\\,\\textcolor{${P.gold}}{(R_{\\ge t} - B(s_t))}`,
      960,
      764,
      34,
      'formula',
      {color: P.white, a: inA, write: on(b, 'ascent', 50)},
    );
  }
}

// ---------------------------------------------------------------------------
// s59: On-Policy Bottleneck (Stale After 1 Step) & Bridge to PPO
// ---------------------------------------------------------------------------
function drawS59(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tOn = on(b, 'onPolicy', 52);
  const tStep = on(b, 'focus', 48);
  const tDisc = on(b, 'discard', 56);
  const tPpo = on(b, 'ppo', 56);

  // LEFT: Expensive Rollout Sampling Factory
  const facX = 128;
  const facY = 232;
  const facW = 310;
  const facH = 368;
  g.rect([facX, facY, facW, facH], P.cyan, 2.4, intro * 0.9, true, false, 10);
  safeText(g, 'Rollout Generator', facX + facW * 0.5, facY + 46, 25, 'anchor', {
    color: P.cyan,
    a: intro,
    weight: 700,
  });
  g.tex(`\\tau^{(i)} \\sim \\pi_{\\theta}`, facX + facW * 0.5, facY + 114, 30, 'formula', {
    color: P.white,
    a: intro,
  });
  // Cost bars representing slow robotics / long-CoT token generation
  const costRows = [
    {label: 'Robot Rollouts', frac: 0.72, y: facY + 206},
    {label: 'Long CoT LLM', frac: 0.92, y: facY + 292},
  ];
  for (const cr of costRows) {
    safeText(g, cr.label, facX + 26, cr.y - 24, 21, 'anchor', {color: P.gloss, a: intro * 0.9, align: 'left'});
    g.rect([facX + 26, cr.y, facW - 52, 22], P.axis, 1.2, intro * 0.7);
    g.gradRect([facX + 28, cr.y + 2, (facW - 56) * cr.frac * tOn, 18], P.orange, P.coral, {
      a: intro * tOn * 0.9,
      line: P.coral,
    });
  }

  // CENTER: Fresh Trajectory Batch -> 1 Gradient Step -> Immediately Stale & Discarded
  const batchX0 = 515;
  const batchX1 = 1045;
  const [freshA, staleA] = crossfade(tDisc);

  for (let i = 0; i < 6; i++) {
    const y = 250 + i * 64;
    const wave = (i % 2 === 0 ? -1 : 1) * 18;
    const p0: Point = [facX + facW + 12, y];
    const p1: Point = [batchX1, y];
    const c1: Point = [mix(p0[0], p1[0], 0.35), y + wave];
    const c2: Point = [mix(p0[0], p1[0], 0.7), y - wave];
    // Luminous cyan fresh trajectory batch
    g.bezier(p0, c1, c2, p1, P.cyan, {
      st: 3.2,
      a: tOn * freshA * 0.92,
      t: tOn,
      arrow: true,
      glow: 10,
      main: i === 0 || i === 5,
    });
    // Dim dead ash trajectory after 1 step
    g.bezier(p0, c1, c2, p1, P.axis, {
      st: 2.2,
      a: tOn * staleA * 0.48,
      t: tOn,
      dashed: true,
      main: i === 0 || i === 5,
    });
  }

  // Bold coral discard crosses over the stale batch
  if (tDisc > 0) {
    drawCross(g, 780, 410, 74, P.coral, {st: 4.4, a: tDisc * 0.9, glow: 14});
    safeText(g, 'Stale After 1 Step', 780, 650, 26, 'anchor', {
      color: P.coral,
      a: tDisc,
      weight: 700,
    });
  } else if (tOn > 0) {
    safeText(g, 'Fresh On-Policy Batch', 780, 650, 24, 'anchor', {
      color: P.cyan,
      a: tOn,
    });
  }

  // Single gradient step node (\theta -> \theta')
  const stepX = 1145;
  const stepY = 410;
  const [rCyanA, rGoldA] = crossfade(tStep);
  drawRing(g, stepX, stepY, 66, P.cyan, {st: 3.0, a: intro * rCyanA, glow: 6, main: true});
  drawRing(g, stepX, stepY, 66, P.gold, {st: 3.0, a: intro * rGoldA, glow: 14, main: true});
  const [tOldA, tNewA] = phaseSwap(tStep);
  if (tOldA > 0) g.tex(`\\theta`, stepX, stepY, 36, 'formula', {color: P.cyan, a: intro * tOldA});
  if (tNewA > 0) g.tex(`\\theta'`, stepX, stepY, 36, 'formula', {color: P.gold, a: tNewA});
  if (tStep > 0) {
    safeText(g, '1 Gradient Step', stepX, stepY - 98, 24, 'anchor', {color: P.gold, a: tStep, weight: 700});
  }

  // RIGHT: Bridge to PPO Multi-Step Data Reuse Ring
  const ppoX = 1585;
  const ppoY = 410;
  if (tPpo > 0) {
    g.bezier([stepX + 76, stepY], [1310, stepY - 65], [1390, stepY - 65], [ppoX - 148, stepY], P.gold, {
      st: 3.4,
      a: tPpo,
      t: tPpo,
      arrow: true,
      glow: 12,
      main: true,
    });

    // Multi-pass circular reuse loops
    drawRing(g, ppoX, ppoY, 136, P.green, {st: 3.2, a: tPpo * 0.9, glow: 14, main: true});
    drawRing(g, ppoX, ppoY, 108, P.gold, {st: 2.2, a: tPpo * 0.72, glow: 8});
    // 4 directional reuse arrowheads around the ring
    for (let k = 0; k < 4; k++) {
      const a0 = k * (Math.PI / 2) + 0.3;
      const a1 = a0 + 0.55;
      const r = 136;
      g.line(
        [ppoX + Math.cos(a0) * r, ppoY + Math.sin(a0) * r, ppoX + Math.cos(a1) * r, ppoY + Math.sin(a1) * r],
        P.gold,
        3.2,
        tPpo,
        true,
        false,
        false,
        10,
      );
    }
    safeText(g, 'PPO', ppoX, ppoY - 14, 42, 'anchor', {color: P.gold, a: tPpo, weight: 700});
    safeText(g, 'Multi-Step Reuse', ppoX, ppoY + 34, 23, 'anchor', {color: P.green, a: tPpo});
  }

  safeText(g, 'On-Policy Bottleneck', 780, 114, 30, 'anchor', {color: P.coral, a: intro, weight: 700});
  g.tex(`\\text{On-Policy: } \\tau \\sim \\pi_{\\theta} \\implies \\text{1 update per batch}`,
    960,
    784,
    31,
    'formula',
    {color: P.gloss, a: tStep},
  );
}

// ---------------------------------------------------------------------------
// s60: Grand Finale Constellation — MDPs -> Bellman -> REINFORCE -> PPO & LLM RL
// ---------------------------------------------------------------------------
function drawS60(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const tMdp = on(b, 'mdp', 52);
  const tBell = on(b, 'bellman', 54);
  const tFocus = on(b, 'focus', 48);
  const tPg = on(b, 'pg', 56);
  const tBridge = on(b, 'bridge', 58);

  const pillars = [
    {x: 270, y: 416, col: P.cyan, title: 'MDP Five-Tuple', a: intro * mix(0.25, 1, tMdp)},
    {x: 725, y: 342, col: P.purple, title: 'Bellman & Value', a: intro * mix(0.2, 1, tBell)},
    {x: 1195, y: 342, col: P.gold, title: 'REINFORCE + B(s)', a: intro * mix(0.2, 1, tPg)},
    {x: 1650, y: 416, col: P.magenta, title: 'PPO & LLM RL', a: intro * mix(0.15, 1, tBridge)},
  ];

  // Sweeping constellation horizon line & pedestal markers (cleanly broken around labels: zero line-over-text!)
  g.line([110, 678, 1810, 678], P.axis, 1.5, intro * 0.45, false, true);
  for (let i = 0; i < pillars.length; i++) {
    const p = pillars[i];
    const stemTop = p.y + 132;
    const stemBreak = i === 1 || i === 2 ? 514 : 566;
    if (stemBreak > stemTop + 8) {
      g.line([p.x, stemTop, p.x, stemBreak], p.col, 1.8, p.a * 0.48, false, true, true);
    }
    const stubStart = i === 3 ? 658 : 630;
    g.line([p.x, stubStart, p.x, 678], p.col, 1.8, p.a * 0.48, false, true, true);
    g.dot(p.x, 678, 6.5, p.col, p.a * 0.9, true, 8);
  }

  // Golden luminous river bridges connecting the 4 pillars left-to-right along the arch
  const bridgeTs = [tBell, tPg, tBridge];
  for (let i = 0; i < 3; i++) {
    const pA = pillars[i];
    const pB = pillars[i + 1];
    const t = bridgeTs[i];
    const p0: Point = [pA.x + 142, pA.y];
    const p1: Point = [pB.x - 142, pB.y];
    const c1: Point = [mix(pA.x, pB.x, 0.42), Math.min(pA.y, pB.y) - 66];
    const c2: Point = [mix(pA.x, pB.x, 0.58), Math.max(pA.y, pB.y) + 28];
    g.bezier(p0, c1, c2, p1, P.axis, {st: 2.0, a: intro * 0.3, dashed: true});
    if (t > 0) {
      g.bezier(p0, c1, c2, p1, i === 2 ? P.magenta : P.gold, {
        st: 3.4,
        a: t * 0.92,
        t,
        arrow: true,
        glow: 12,
        main: true,
      });
    }
  }

  // PILLAR 1: MDP Five-Tuple + 4-State Cycle Lattice
  {
    const p = pillars[0];
    drawRing(g, p.x, p.y, 128, P.cyan, {st: 2.2, a: p.a * 0.65, glow: 8, main: true});
    const mPts: Point[] = [
      [p.x - 58, p.y - 42],
      [p.x + 58, p.y - 42],
      [p.x + 58, p.y + 42],
      [p.x - 58, p.y + 42],
    ];
    for (let i = 0; i < 4; i++) {
      const a0 = mPts[i];
      const a1 = mPts[(i + 1) % 4];
      g.line([a0[0], a0[1], a1[0], a1[1]], P.lightCyan, 2.2, p.a * 0.85, true);
      drawGlowDot(g, a0[0], a0[1], 8.5, i === 1 ? P.gold : P.cyan, {a: p.a, glow: 10});
    }
    safeText(g, p.title, p.x, p.y - 166, 25, 'anchor', {color: p.col, a: p.a, weight: 700});
    g.tex(`(S, A, P_{sa}, \\gamma, R)`, p.x, 598, 26, 'formula', {color: P.lightCyan, a: p.a});
  }

  // PILLAR 2: Bellman Optimality + Miniature Glowing 3D Value Surface (cinema3d)
  {
    const p = pillars[1];
    drawRing(g, p.x, p.y, 128, P.purple, {st: 2.2, a: p.a * 0.65, glow: 8, main: true});
    const miniCam = makeCam3D({
      yaw: -0.62,
      pitch: 0.44,
      dist: 5.0,
      cx: p.x,
      cy: p.y + 24,
      scale: 280,
      target: [0, 0, 0.35],
    });
    drawSurface3D(
      g,
      miniCam,
      (u, v) => 0.48 + 0.42 * Math.exp(-0.9 * (u * u + v * v)) + 0.12 * Math.sin(u * 1.4),
      [-1.1, 1.1],
      [-1.1, 1.1],
      {
        nu: 12,
        nv: 12,
        color: P.purple,
        color2: P.cyan,
        wireColor: P.lightCyan,
        wireSt: 0.6,
        a: p.a * 0.72,
        shadeStrength: 0.45,
        main: true,
      },
    );
    safeText(g, p.title, p.x, p.y - 166, 25, 'anchor', {color: p.col, a: p.a, weight: 700});
    g.tex(`V^*(s) = R + \\gamma \\max_a \\mathbb{E}[V^*]`, p.x, 548, 23, 'formula', {color: P.purple, a: p.a});
    if (tFocus > 0) {
      safeText(g, 'Exact & Fitted V', p.x, 598, 21, 'anchor', {color: P.gloss, a: tFocus * 0.9});
    }
  }

  // PILLAR 3: Stochastic Policy Gradient & REINFORCE Hub
  {
    const p = pillars[2];
    drawRing(g, p.x, p.y, 128, P.gold, {st: 2.4, a: p.a * 0.78, glow: 14, main: true});
    const hubStart: Point = [p.x - 84, p.y];
    const fanYs = [-66, -33, 0, 33, 66];
    for (let i = 0; i < fanYs.length; i++) {
      const endPt: Point = [p.x + 82, p.y + fanYs[i]];
      const col = i === 1 || i === 2 ? P.green : i === 3 ? P.gold : P.cyan;
      g.bezier(hubStart, [p.x - 24, p.y + fanYs[i] * 0.6], [p.x + 28, p.y + fanYs[i]], endPt, col, {
        st: i === 2 ? 3.2 : 2.2,
        a: p.a * 0.92,
        arrow: true,
        glow: i === 2 ? 10 : 4,
      });
    }
    drawGlowDot(g, hubStart[0], hubStart[1], 8.5, P.gold, {a: p.a, glow: 14});
    safeText(g, p.title, p.x, p.y - 166, 25, 'anchor', {color: p.col, a: p.a, weight: 700});
    g.tex(`\\nabla_{\\theta}\\log\\pi_{\\theta}\\,(R_{\\ge t} - B)`, p.x, 548, 24, 'formula', {color: P.gold, a: p.a});
    if (tPg > 0) {
      safeText(g, 'Causality & Baselines', p.x, 598, 21, 'anchor', {color: P.green, a: tPg * 0.92});
    }
  }

  // PILLAR 4: PPO Multi-Step Reuse & Long Chain-of-Thought LLM Reasoning
  {
    const p = pillars[3];
    drawRing(g, p.x, p.y, 128, P.magenta, {st: 2.4, a: p.a * 0.8, glow: 14, main: true});
    // Luminous chain-of-thought reasoning token sequence with PPO recycle arc
    const tokXs = [p.x - 82, p.x - 41, p.x, p.x + 41, p.x + 82];
    for (let i = 0; i < tokXs.length; i++) {
      const tx = tokXs[i];
      const ty = p.y - 12 + (i % 2 === 0 ? -12 : 12);
      if (i < tokXs.length - 1) {
        const ntx = tokXs[i + 1];
        const nty = p.y - 12 + ((i + 1) % 2 === 0 ? -12 : 12);
        g.line([tx, ty, ntx, nty], P.pink, 2.4, p.a * 0.9, true);
      }
      drawGlowDot(g, tx, ty, i === tokXs.length - 1 ? 9 : 6.5, i === tokXs.length - 1 ? P.gold : P.magenta, {
        a: p.a,
        glow: 12,
      });
    }
    // Curved PPO reuse feedback arc below token chain
    g.bezier([p.x + 76, p.y + 28], [p.x + 36, p.y + 84], [p.x - 36, p.y + 84], [p.x - 76, p.y + 28], P.gold, {
      st: 2.6,
      a: p.a * 0.92,
      arrow: true,
      glow: 10,
    });
    safeText(g, p.title, p.x, p.y - 166, 25, 'anchor', {color: p.col, a: p.a, weight: 700});
    safeText(g, 'Long Chain-of-Thought', p.x, 598, 23, 'anchor', {color: P.pink, a: p.a, weight: 700});
    if (tBridge > 0) {
      safeText(g, 'Multi-Step Reuse', p.x, 640, 21, 'anchor', {color: P.gold, a: tBridge * 0.92});
    }
  }

  // Grand synthesis arc formula along bottom (pure math + minimal English, zero clutter)
  g.tex(`\\textcolor{${P.cyan}}{\\text{MDP}} \\;\\longrightarrow\\; \\textcolor{${P.purple}}{\\text{Bellman}} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{\\text{REINFORCE}} \\;\\longrightarrow\\; \\textcolor{${P.magenta}}{\\text{PPO \\& LLM RL}}`,
    960,
    776,
    34,
    'formula',
    {color: P.white, a: intro * mix(0.28, 1, tBridge)},
  );
}

const scenes: Record<string, Draw> = {
  s51: drawS51,
  s52: drawS52,
  s53: drawS53,
  s54: drawS54,
  s55: drawS55,
  s56: drawS56,
  s57: drawS57,
  s58: drawS58,
  s59: drawS59,
  s60: drawS60,
};

export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
