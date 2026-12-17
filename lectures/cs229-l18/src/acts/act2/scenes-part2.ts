// Act 2 (Part 2): s16_value_function_baseline_algo .. s20_ppo_humble_scientific_framing
// True 3B1B v4 Gold Standard: cinema3d 3D value surface & stability mesh, zero camera jitter, pure-English labels.
import {
  Clock,
  Stage,
  clamp,
  ease,
  mix,
  type Point,
} from '../../stage';
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  crossfade,
  drawCross,
  drawGlowDot,
  drawRing,
  on,
  safeText,
} from '../../kit';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

/** Deterministic pseudo-random in [0, 1) from an integer seed. */
function hash01(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

// ===========================================================================
// s16_value_function_baseline_algo (frames: 2498)
// HERO 3D SCENE #1: cinema3d.ts Value Function surface V^{\pi_\theta}(s) with
// observed R_{\ge t} scatter points & vertical least-squares residual segments.
// Right side: Minimalist 3-node circular flow ring for Algorithm 7.
// ===========================================================================
const s16_value_function_baseline_algo: Draw = (g, b) => {
  const intro = b.intro(0.55);
  const tVal = on(b, 'valFn', 48);
  const tUnb = on(b, 'unbiased', 44);
  const tFocus = on(b, 'focus', 44);
  const tAlgo = on(b, 'algo7', 46);
  const tCol = on(b, 'collect', 42);
  const tFit = on(b, 'fitB', 42);
  const tSq = on(b, 'sqErr', 44);
  const tUpd = on(b, 'updTheta', 42);
  const tDrop = on(b, 'dropGamma', 44);

  // Top hero equation (glides left smoothly with 3D surface when Algorithm 7 enters)
  const tAlgoSlide = on(b, 'algo7', 64);
  const surfCx = mix(960, 585, tAlgoSlide);
  const surfScale = mix(1060, 800, tAlgoSlide);

  g.tex(`B^*(s_t) \\approx \\textcolor{${P.cyan}}{V^{\\pi_\\theta}(s_t)} = \\mathbb{E}_{\\pi_\\theta}[R_{\\ge t} \\mid s_t]`,
    surfCx, 98, 36, 'formula', {color: P.white, a: intro * mix(0.25, 1, tVal), write: tVal});

  // Left/Center 3D Value Surface V^{\pi_\theta}(s_1, s_2)
  // Smooth monotonic yaw drift that settles cleanly before end (ZERO periodic oscillation!)
  const yawSweep = mix(-0.74, -0.48, ease(b.frame / 2100));
  const cam = makeCam3D({
    yaw: yawSweep,
    pitch: 0.40,
    dist: 5.5,
    cx: surfCx,
    cy: 468,
    scale: surfScale,
    target: [0, 0, 0.34],
  });

  const valSurface = (u: number, v: number): number =>
    0.52 + 0.34 * Math.exp(-0.48 * ((u - 0.35) ** 2 + (v + 0.2) ** 2))
    - 0.22 * Math.exp(-0.85 * ((u + 0.65) ** 2 + (v - 0.55) ** 2))
    + 0.14 * Math.sin(u * 1.1) * Math.cos(v * 0.9);

  // Base state-space grid & axes
  drawGrid3D(g, cam, {
    xRange: [-2.1, 2.1],
    yRange: [-1.45, 1.45],
    z: 0,
    stepX: 0.84,
    stepY: 0.58,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.34,
    borderAlpha: intro * 0.78,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-2.1, 2.1],
    yRange: [-1.45, 1.45],
    zRange: [0, 1.25],
    origin: [-2.1, -1.45, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.85,
    main: true,
  });

  // Translucent shaded Value Function surface (nu=15, nv=15 keeps mark count ~225)
  const surfA = intro * mix(0.22, 0.84, tVal);
  drawSurface3D(g, cam, (u, v) => valSurface(u, v) * mix(0.15, 1, tVal), [-2.1, 2.1], [-1.45, 1.45], {
    nu: 15,
    nv: 15,
    color: P.cyan,
    color2: P.gold,
    wireColor: P.lightCyan,
    wireSt: 0.65,
    a: surfA,
    shadeStrength: 0.48,
    yMaxScreen: 855,
    main: true,
  });

  // 3D Axis labels (generous offset outside grid & surface)
  const pX = cam.project([2.35, -1.45, 0]);
  const pY = cam.project([-2.1, 1.82, 0]);
  const pZ = cam.project([-2.1, -1.45, 1.62]);
  if (pX.visible && pX.y < 855) g.tex('s_1', pX.x + 10, pX.y + 4, 24, 'formula', {color: P.gloss, a: intro * 0.9, align: 'left'});
  if (pY.visible && pY.y < 855) g.tex('s_2', pY.x - 18, pY.y - 4, 24, 'formula', {color: P.gloss, a: intro * 0.9, align: 'right'});
  if (pZ.visible && pZ.y < 855) g.tex('V^{\\pi_\\theta}(s)', pZ.x - 14, pZ.y - 26, 26, 'formula', {color: P.cyan, a: intro * tVal, align: 'left'});

  // Observed reward-to-go samples R_{\ge t} with vertical least-squares residual segments
  const scatterA = Math.max(tUnb, tFocus * 0.5);
  if (scatterA > 0.01) {
    const N_PTS = 24;
    for (let i = 0; i < N_PTS; i++) {
      const u = mix(-1.82, 1.82, hash01(i * 3 + 1));
      const v = mix(-1.22, 1.22, hash01(i * 3 + 2));
      const baseZ = valSurface(u, v);
      const err = (hash01(i * 3 + 3) - 0.5) * 0.58;
      const obsZ = Math.max(0.06, Math.min(1.22, baseZ + err));
      const pSurf = cam.project([u, v, baseZ]);
      const pObs = cam.project([u, v, obsZ]);
      const ptA = scatterA * ease((b.frame - (960 + i * 7)) / 24);
      if (ptA > 0.01 && pSurf.visible && pObs.visible && pObs.y < 840 && pSurf.y < 840) {
        const col = err >= 0 ? P.gold : P.coral;
        // Vertical residual segment highlights brightly during squared-error fitting
        const resGlow = 10 * tSq;
        g.line([pSurf.x, pSurf.y, pObs.x, pObs.y], col, mix(1.8, 2.8, tSq), ptA * 0.88, false, false, false, resGlow);
        drawGlowDot(g, pObs.x, pObs.y, 5.2, col, {a: ptA, glow: 8, main: true});
      }
    }
  }

  // Right Zone: Algorithm 7 — Minimalist 3-Node Circular Flow Ring (x = 1230..1830)
  const algoA = tAlgo;
  if (algoA > 0.005) {
    const rcx = 1525;
    const rcy = 435;
    const ringR = 165;

    safeText(g, 'Algorithm 7', rcx, 128, 30, 'anchor', {color: P.gold, a: algoA, weight: 700});

    // Subtle circular guide halo
    drawRing(g, rcx, rcy, ringR, P.axis, {st: 1.6, a: algoA * 0.45, main: true});

    // 3 Node positions on circle (top, bottom-right, bottom-left)
    const pA: Point = [rcx, rcy - ringR]; // Collect Rollouts
    const pB: Point = [rcx + ringR * 0.88, rcy + ringR * 0.52]; // Fit B(s_t)
    const pC: Point = [rcx - ringR * 0.88, rcy + ringR * 0.52]; // Ascend theta

    // Curved connecting flow arcs between A -> B -> C -> A
    g.bezier([pA[0] + 46, pA[1] + 10], [rcx + 178, rcy - 110], [pB[0] + 18, pB[1] - 66], [pB[0] + 4, pB[1] - 34], P.cyan, {
      st: 3.2,
      a: algoA * mix(0.4, 1, tCol),
      t: clamp(algoA * 1.15),
      arrow: true,
      glow: 10 * tCol,
      main: true,
    });
    g.bezier([pB[0] - 34, pB[1] + 14], [rcx + 48, rcy + 195], [rcx - 48, rcy + 195], [pC[0] + 34, pC[1] + 14], P.gold, {
      st: 3.2,
      a: algoA * mix(0.4, 1, tFit),
      t: clamp(algoA * 1.15),
      arrow: true,
      glow: 10 * tFit,
      main: true,
    });
    g.bezier([pC[0] - 4, pC[1] - 34], [pC[0] - 18, pC[1] - 66], [rcx - 178, rcy - 110], [pA[0] - 46, pA[1] + 10], P.green, {
      st: 3.2,
      a: algoA * mix(0.4, 1, tUpd),
      t: clamp(algoA * 1.15),
      arrow: true,
      glow: 10 * tUpd,
      main: true,
    });

    // Node A: Collect Rollouts
    const aCol = algoA * mix(0.5, 1, tCol);
    drawRing(g, pA[0], pA[1], 32, P.cyan, {st: 3.0, a: aCol, glow: 12 * tCol, main: true});
    g.dot(pA[0], pA[1], 26, P.bg, aCol, false, 0);
    g.tex(`\\tau`, pA[0], pA[1] + 2, 30, 'formula', {color: P.cyan, a: aCol});
    safeText(g, 'Collect Rollouts', pA[0], pA[1] - 52, 23, 'anchor', {color: P.cyan, a: aCol});

    // Node B: Fit B(s_t)
    const aFit = algoA * mix(0.5, 1, tFit);
    drawRing(g, pB[0], pB[1], 32, P.gold, {st: 3.0, a: aFit, glow: 12 * tFit, main: true});
    g.dot(pB[0], pB[1], 26, P.bg, aFit, false, 0);
    g.tex(`B`, pB[0], pB[1] + 2, 30, 'formula', {color: P.gold, a: aFit});
    safeText(g, 'Fit Value Baseline', pB[0] + 44, pB[1] + 54, 22, 'anchor', {color: P.gold, a: aFit, maxX: 1862});

    // Node C: Ascend theta
    const aUpd = algoA * mix(0.5, 1, tUpd);
    drawRing(g, pC[0], pC[1], 32, P.green, {st: 3.0, a: aUpd, glow: 12 * tUpd, main: true});
    g.dot(pC[0], pC[1], 26, P.bg, aUpd, false, 0);
    g.tex(`\\theta`, pC[0], pC[1] + 2, 30, 'formula', {color: P.green, a: aUpd});
    safeText(g, 'Ascend Policy', pC[0] - 44, pC[1] + 54, 22, 'anchor', {color: P.green, a: aUpd});

    // Bottom-right least-squares objective & empirical gamma^t note
    if (tSq > 0.01) {
      g.tex(`\\min_B \\sum_{\\tau, t} \\bigl(R_{\\ge t} - \\textcolor{${P.gold}}{B(s_t)}\\bigr)^2`,
        rcx, 708, 30, 'formula', {color: P.white, a: tSq, write: on(b, 'sqErr', 44)});
    }
    if (tDrop > 0.01) {
      g.tex(`\\gamma^t \\;\\text{often dropped empirically}`,
        rcx, 782, 24, 'formula', {color: P.gloss, a: tDrop * 0.9});
    }
  }
};

// ===========================================================================
// s17_vanilla_pg_training_loop (frames: 2586)
// Precision 3-station clockwork training cycle:
//   Left: Policy Wheel \pi_\theta emitting 120 rollout particle streams
//   Center: Sample-Mean Aggregator collapsing 120 rollouts -> \widehat{\nabla}_\theta \eta(\theta)
//   Right: Contour terrain where \theta takes one ascent step \theta + \alpha \hat{g}
// ===========================================================================
const s17_vanilla_pg_training_loop: Draw = (g, b) => {
  const intro = b.intro(0.55);
  const tRhythm = on(b, 'rhythm', 44);
  const tPi = on(b, 'piTheta', 44);
  const tRoll = on(b, 'roll120', 54);
  const tSec = on(b, 'second', 44);
  const tMean = on(b, 'empMean', 48);
  const tGrad = on(b, 'gradEst', 48);
  const tThird = on(b, 'third', 44);
  const tAsc = on(b, 'ascent', 52);
  const tUpdEq = on(b, 'updateEq', 46);
  const tFree = on(b, 'modelFree', 44);

  // Top equation: Empirical Policy Gradient Estimator
  g.tex(`\\textcolor{${P.gold}}{\\widehat{\\nabla}_\\theta \\eta(\\theta)} = \\frac{1}{120}\\sum_{i=1}^{120}\\sum_{t=0}^{T} \\nabla_\\theta \\log \\pi_\\theta(a_t^{(i)} \\mid s_t^{(i)})\\,A_t^{(i)}`,
    960, 102, 33, 'formula', {color: P.white, a: intro * mix(0.18, 1, tMean), write: tGrad});

  // Station centers
  const s1x = 345;
  const s2x = 960;
  const s3x = 1565;
  const cy = 465;

  // -------------------------------------------------------------------------
  // Station 1 (Left): Policy Wheel \pi_\theta emitting rollout trajectories
  // -------------------------------------------------------------------------
  const a1 = intro * mix(0.45, 1, tPi);
  drawRing(g, s1x, cy, 118, P.cyan, {st: 3.2, a: a1, glow: 12 * tPi, main: true});
  drawRing(g, s1x, cy, 78, P.blue, {st: 1.8, a: a1 * 0.7, glow: 0, main: true});
  g.dot(s1x, cy, 46, P.bg, a1, false, 0);
  g.tex(`\\pi_\\theta`, s1x, cy + 4, 46, 'formula', {color: P.cyan, a: a1});
  safeText(g, 'Sample 120 Rollouts', s1x, cy - 154, 24, 'anchor', {
    color: P.cyan,
    a: a1 * mix(0.5, 1, tRoll),
    weight: 700,
  });

  // Stream of 28 luminous trajectory curves flowing from Station 1 -> Station 2
  if (tRoll > 0.01) {
    const N_STREAMS = 28;
    for (let i = 0; i < N_STREAMS; i++) {
      const u = (i / (N_STREAMS - 1)) * 2 - 1; // [-1, 1]
      const yStart = cy + u * 96;
      const yMid1 = cy + u * 155;
      const yMid2 = cy + u * 86;
      const yEnd = cy + u * 28;
      const col = i % 3 === 0 ? P.lightCyan : P.cyan;
      const streamT = clamp(tRoll * 1.25 - Math.abs(u) * 0.25);
      if (streamT > 0.01) {
        g.bezier(
          [s1x + 116, yStart],
          [s1x + 250, yMid1],
          [s2x - 245, yMid2],
          [s2x - 102, yEnd],
          col,
          {st: 1.7, a: 0.56 * streamT, t: streamT, glow: 4, main: i % 4 === 0},
        );
      }
    }
    g.tex(`\\tau^{(1)},\\dots,\\tau^{(120)}`, (s1x + s2x) * 0.5, cy - 160, 26, 'formula', {
      color: P.lightCyan,
      a: tRoll,
    });
  }

  // -------------------------------------------------------------------------
  // Station 2 (Center): Empirical Mean Aggregator Lens -> Single Golden Vector
  // -------------------------------------------------------------------------
  const a2 = intro * mix(0.28, 1, tSec);
  drawRing(g, s2x, cy, 104, P.gold, {st: 3.2, a: a2, glow: 12 * tMean, main: true});
  drawRing(g, s2x, cy, 66, P.axis, {st: 1.5, a: a2 * 0.6, main: false});
  g.dot(s2x, cy, 44, P.bg, a2, false, 0);
  g.tex(`\\frac{1}{N}\\sum`, s2x, cy + 2, 34, 'formula', {color: P.gold, a: a2});
  safeText(g, 'Empirical Mean', s2x, cy - 144, 24, 'anchor', {
    color: P.gold,
    a: a2 * mix(0.5, 1, tMean),
    weight: 700,
  });

  // Output golden gradient arrow from Station 2 -> Station 3
  if (tGrad > 0.01) {
    g.bezier(
      [s2x + 108, cy],
      [s2x + 205, cy],
      [s3x - 245, cy],
      [s3x - 158, cy],
      P.gold,
      {st: 4.8, a: tGrad, t: tGrad, arrow: true, glow: 14, main: true},
    );
    g.tex(`\\widehat{\\nabla}_\\theta \\eta(\\theta)`, (s2x + s3x) * 0.5 - 12, cy - 42, 28, 'formula', {
      color: P.gold,
      a: tGrad,
    });
  }

  // -------------------------------------------------------------------------
  // Station 3 (Right): Parameter Objective Contours & Gradient Ascent Step
  // -------------------------------------------------------------------------
  const a3 = intro * mix(0.28, 1, tThird);
  const peakX = s3x + 56;
  const peakY = cy - 46;
  // Elliptical objective contours of \eta(\theta)
  for (let k = 1; k <= 4; k++) {
    const rx = k * 42;
    const ry = k * 33;
    const pts: Point[] = [];
    for (let j = 0; j <= 36; j++) {
      const th = (j / 36) * Math.PI * 2;
      pts.push([peakX + Math.cos(th) * rx, peakY + Math.sin(th) * ry]);
    }
    g.path(pts, k === 1 ? P.gold : P.blue, k === 1 ? 2.2 : 1.6, a3 * (0.75 - k * 0.12), k === 4);
  }
  drawGlowDot(g, peakX, peakY, 5, P.gold, {a: a3, glow: 10});

  // Parameter point \theta stepping uphill to \theta'
  const th0X = s3x - 74;
  const th0Y = cy + 64;
  const th1X = s3x + 4;
  const th1Y = cy + 2;
  drawGlowDot(g, th0X, th0Y, 8, P.cyan, {a: a3, glow: 10, main: true});
  g.tex(`\\theta`, th0X - 24, th0Y + 26, 26, 'formula', {color: P.cyan, a: a3});

  if (tAsc > 0.01) {
    const curX = mix(th0X, th1X, tAsc);
    const curY = mix(th0Y, th1Y, tAsc);
    g.line([th0X, th0Y, curX, curY], P.green, 4.4, tAsc, true, true, false, 12);
    drawGlowDot(g, curX, curY, 9, P.green, {a: tAsc, glow: 14, main: true});
    g.tex(`\\theta'`, th1X + 26, th1Y - 12, 26, 'formula', {color: P.green, a: tAsc});
  }
  safeText(g, 'Ascent Step', s3x, cy - 178, 24, 'anchor', {
    color: P.green,
    a: a3 * mix(0.5, 1, tAsc),
    weight: 700,
  });

  // Lower feedback return arc closing the 3-stage cycle back into \pi_\theta
  const loopBackA = Math.max(tRhythm * 0.25, tUpdEq);
  g.bezier(
    [s3x - 16, cy + 145],
    [1380, 745],
    [540, 745],
    [s1x + 16, cy + 128],
    P.green,
    {st: 3.4, a: loopBackA * 0.85, t: clamp(mix(0.25, 1, tUpdEq)), arrow: true, glow: 10 * tUpdEq, main: true},
  );

  // Bottom update rule equation
  if (tUpdEq > 0.01) {
    g.tex(
      `\\theta \\;\\leftarrow\\; \\theta + \\alpha\\,\\textcolor{${P.gold}}{\\widehat{\\nabla}_\\theta \\eta(\\theta)}`,
      960,
      748,
      36,
      'formula',
      {color: P.white, a: tUpdEq, write: 1},
    );
  }
  if (tFree > 0.01) {
    safeText(g, 'Model-Free & Unbiased', 960, 816, 24, 'anchor', {
      color: P.lightCyan,
      a: tFree,
    });
  }
};

// ===========================================================================
// s18_on_policy_data_waste (frames: 2391)
// Distribution subscript \tau \sim P_\theta locks rollouts to \theta_old.
// The instant \theta steps forward, all 120 cyan trajectories fade to stale gray
// (P_{\theta_old} != P_\theta). A 2nd reuse attempt hits a coral red blocking gate,
// and the batch drops into a single-use discard funnel.
// ===========================================================================
const s18_on_policy_data_waste: Draw = (g, b) => {
  const intro = b.intro(0.55);
  const tOnPol = on(b, 'onPolicy', 44);
  const tSub = on(b, 'subscript', 44);
  const tExact = on(b, 'exactPi', 44);
  const tStep = on(b, 'oneStep', 54);
  const tNew = on(b, 'newParam', 48);
  const tSec = on(b, 'secondStep', 46);
  const tInv = on(b, 'invalid', 44);
  const tOlder = on(b, 'olderPi', 44);
  const tThrow = on(b, 'thrownAway', 68);

  // Top equation highlighting the strict distribution subscript \tau \sim P_\theta
  g.tex(`\\nabla_\\theta \\eta(\\theta) = \\mathbb{E}_{\\textcolor{${P.cyan}}{\\tau \\sim P_\\theta}}\\!\\left[\\sum_t \\nabla_\\theta \\log \\pi_\\theta(a_t \\mid s_t)\\,A_t\\right]`,
    960, 102, 38, 'formula', {color: P.white, a: intro * mix(0.3, 1, tOnPol), write: tSub});
  // Luminous cyan emphasis underline beneath subscript \tau \sim P_\theta
  if (tExact > 0.01) {
    g.line([684, 146, 804, 146], P.cyan, 3.2, tExact, false, false, false, 12);
  }

  // Left Zone (x = 150..850): Batch of 26 sampled trajectories
  // Crossfades from bright P.cyan -> stale P.axis when \theta steps to new parameters,
  // then glides smoothly downward into the single-use discard funnel at tThrow!
  const [freshA, staleA] = crossfade(tNew);
  const dropY = mix(0, 175, tThrow);
  const fadeOutTrash = 1 - tThrow * 0.72;
  const bx0 = 175;
  const bx1 = 815;
  const batchTop = 242;
  const batchBot = 570;

  const N_TRAJ = 24;
  for (let i = 0; i < N_TRAJ; i++) {
    const frac = i / (N_TRAJ - 1);
    const yBase = mix(batchTop, batchBot, frac);
    // Funnel convergence horizontally as trajectories drop into the discard chute
    const squeezeX = mix(1, 0.36, tThrow);
    const midX = (bx0 + bx1) * 0.5;
    const sx0 = mix(midX, bx0, squeezeX);
    const sx1 = mix(midX, bx1, squeezeX);
    const wave = (hash01(i * 7 + 2) - 0.5) * 44;
    const cy1 = yBase + wave + dropY;
    const cy2 = yBase - wave * 0.7 + dropY;
    if (freshA > 0.01) {
      g.bezier([sx0, yBase + dropY], [mix(sx0, sx1, 0.35), cy1], [mix(sx0, sx1, 0.65), cy2], [sx1, yBase + dropY], P.cyan, {
        st: 2.0,
        a: intro * freshA * 0.78 * fadeOutTrash,
        t: 1,
        glow: 6,
        main: i % 4 === 0,
      });
    }
    if (staleA > 0.01) {
      g.bezier([sx0, yBase + dropY], [mix(sx0, sx1, 0.35), cy1], [mix(sx0, sx1, 0.65), cy2], [sx1, yBase + dropY], P.axis, {
        st: 1.8,
        a: intro * staleA * 0.65 * fadeOutTrash,
        t: 1,
        main: i % 4 === 0,
      });
    }
  }

  // Batch status label (crossfades cleanly from fresh batch to mismatch badge)
  const batchCx = (bx0 + bx1) * 0.5;
  if (freshA > 0.01) {
    g.tex(`120\\;\\text{rollouts} \\sim P_{\\theta_{\\text{old}}}`, batchCx, 202, 28, 'formula', {
      color: P.cyan,
      a: intro * freshA,
    });
  }
  if (staleA > 0.01) {
    g.tex(`\\textcolor{${P.coral}}{P_{\\theta_{\\text{old}}} \\neq P_\\theta}`, batchCx, 202, 34, 'formula', {
      color: P.coral,
      a: staleA,
    });
    safeText(g, 'Stale On-Policy Batch', batchCx, 604, 23, 'anchor', {
      color: P.coral,
      a: staleA * (1 - tThrow * 0.6),
    });
  }

  // Right Zone (x = 1170..1770, cy = 420): Parameter Landscape & Distribution Shift
  const pcx = 1480;
  const pcy = 420;
  const oldX = pcx - 140;
  const oldY = pcy + 40;
  const newX = pcx + 120;
  const newY = pcy - 55;

  // Old policy distribution ring P_{\theta_old}
  drawRing(g, oldX, oldY, 152, P.cyan, {st: 2.4, a: intro * mix(0.85, 0.32, tNew), glow: 6 * freshA, main: true});
  drawGlowDot(g, oldX, oldY, 8.5, P.cyan, {a: intro, glow: 10, main: true});
  g.tex(`\\theta_{\\text{old}}`, oldX - 18, oldY + 34, 28, 'formula', {color: P.cyan, a: intro});

  // First gradient ascent step arrow from \theta_old -> \theta
  if (tStep > 0.01) {
    const curX = mix(oldX, newX, tStep);
    const curY = mix(oldY, newY, tStep);
    g.line([oldX, oldY, curX, curY], P.gold, 4.4, tStep, true, true, false, 12);
    drawGlowDot(g, curX, curY, 9.5, P.gold, {a: tStep, glow: 14, main: true});
    // Shifted new distribution ring P_\theta
    drawRing(g, curX, curY, 152, P.gold, {st: 2.8, a: tNew * 0.9, glow: 10, main: true});
    g.tex(`\\theta`, newX + 26, newY - 22, 32, 'formula', {color: P.gold, a: tNew});
  }

  // Used-once valid bridge (upper channel: Batch -> Step 1)
  g.bezier([bx1 + 18, 360], [980, 320], [1120, 320], [oldX - 36, oldY - 16], P.green, {
    st: 3.4,
    a: intro * mix(0.75, 0.35, tInv),
    t: clamp(intro * 1.1),
    arrow: true,
    glow: 6,
    main: true,
  });
  safeText(g, '1st Update (Valid)', 1015, 294, 22, 'anchor', {
    color: P.green,
    a: intro * mix(0.9, 0.45, tInv),
  });

  // Attempted 2nd update bridge (lower channel) -> BLOCKED by coral red barrier gate!
  if (tSec > 0.01) {
    const gateX = 1030;
    const gateY = 495;
    g.bezier([bx1 + 18, 465], [940, 515], [1120, 515], [newX - 42, newY + 62], P.coral, {
      st: 3.4,
      a: tSec * mix(0.9, 0.55, tInv),
      t: tSec,
      arrow: true,
      dashed: true,
      glow: 8,
      main: true,
    });
    safeText(g, '2nd Update?', gateX, 558, 22, 'anchor', {
      color: P.coral,
      a: tSec * (1 - tInv * 0.7),
    });

    // Coral blocking gate slams cleanly across the reuse channel at tInv
    if (tInv > 0.01) {
      const gateHalfH = 56 * tInv;
      g.line([gateX, gateY - gateHalfH, gateX, gateY + gateHalfH], P.coral, 5.5, tInv, false, true, false, 16);
      drawCross(g, gateX, gateY, 26 * tInv, P.coral, {st: 4.5, a: tInv, glow: 14, main: true});
      safeText(g, 'Invalid Reuse', gateX, 578, 24, 'anchor', {
        color: P.coral,
        a: tInv,
        weight: 700,
      });
    }
  }

  // Bottom-Left Single-Use Discard Funnel (appears smoothly as olderPi -> thrownAway)
  const funnelA = Math.max(tOlder * 0.55, tThrow);
  if (funnelA > 0.01) {
    const fTopY = 640;
    const fBotY = 790;
    const fCx = batchCx;
    g.path(
      [
        [fCx - 230, fTopY],
        [fCx - 76, fBotY],
      ],
      P.coral,
      2.8,
      funnelA * 0.85,
      true,
      false,
      8 * tThrow,
    );
    g.path(
      [
        [fCx + 230, fTopY],
        [fCx + 76, fBotY],
      ],
      P.coral,
      2.8,
      funnelA * 0.85,
      true,
      false,
      8 * tThrow,
    );
    safeText(g, 'Used Once, Discarded', fCx, 822, 25, 'anchor', {
      color: P.coral,
      a: funnelA,
      weight: 700,
    });
  }

  // Bottom-Right concise anchor
  safeText(g, 'Strictly On-Policy', pcx, 792, 26, 'anchor', {
    color: P.gold,
    a: tOnPol * mix(0.6, 1, tInv),
    weight: 700,
  });
};

// ===========================================================================
// s19_sampling_cost_in_practice (frames: 2564)
// Full-width proportion ribbons (g.gradRect, ZERO SaaS cards):
//   Upper track: Huge slow golden Rollout Sampling bar -> tiny cyan 1-Step sliver
//                -> coral hardware-switch overhead -> huge golden Rollout again.
//   Lower track: Same Rollout batch projected via zoomRibbon -> K consecutive
//                cyan-emerald gradient step cluster (Multi-Step Reuse / PPO vision).
// ===========================================================================
const s19_sampling_cost_in_practice: Draw = (g, b) => {
  const intro = b.intro(0.5);
  const tSingle = on(b, 'singleStep', 44);
  const tSamp = on(b, 'sampling', 58);
  const tExp = on(b, 'expensive', 44);
  const tSwitch = on(b, 'switchGap', 46);
  const tOver = on(b, 'overhead', 44);
  const tPaid = on(b, 'paidBill', 46);
  const tSqueeze = on(b, 'squeeze', 48);
  const tMulti = on(b, 'multiStep', 60);
  const tPpo = on(b, 'ppoMotiv', 48);

  const trackL = 155;
  const trackR = 1765;
  const topY = 235;
  const barH = 92;
  const botY = 535;
  const rolloutW = 685;
  const stepW = 28;
  const switchW = 46;

  // Top label for Vanilla On-Policy Timeline
  safeText(g, 'Vanilla On-Policy Timeline', trackL, topY - 40, 26, 'anchor', {
    color: P.gloss,
    a: intro,
    align: 'left',
    weight: 700,
  });

  // Subtle baseline track rail
  g.line([trackL, topY + barH + 14, trackR + 18, topY + barH + 14], P.axis, 2.0, intro * 0.75, true, true);
  safeText(g, 'Wall-Clock Compute Time', trackR, topY + barH + 40, 20, 'anchor', {
    color: P.axis,
    a: intro * 0.85,
    align: 'right',
  });

  // Cycle 1: Huge Expensive Rollout Ribbon (fills smoothly left-to-right)
  const c1Fill = clamp(mix(0.28, 1, tSamp));
  g.gradRect([trackL, topY, rolloutW * c1Fill, barH], P.gold, P.orange, {
    dir: 'x',
    line: P.gold,
    st: 2.0,
    a: intro * 0.88,
    glow: 10 * tExp,
    main: true,
  });
  safeText(g, 'Expensive Rollouts', trackL + rolloutW * 0.5, topY + barH * 0.5, 26, 'anchor', {
    color: P.bg,
    a: intro * clamp((c1Fill - 0.35) / 0.3),
    weight: 700,
  });

  // Cycle 1: Razor-thin 1 Gradient Step sliver
  const c1StepX = trackL + rolloutW + 8;
  if (tSingle > 0.01) {
    g.gradRect([c1StepX, topY, stepW, barH], P.cyan, P.green, {
      dir: 'y',
      line: P.cyan,
      st: 1.8,
      a: tSingle * 0.95,
      glow: 12,
      main: true,
    });
    // Callout leader pointing down to the tiny sliver
    g.line([c1StepX + stepW * 0.5, topY - 8, c1StepX + stepW * 0.5, topY - 44], P.cyan, 2.0, tSingle, false, false);
    safeText(g, '1 Step', c1StepX + stepW * 0.5, topY - 64, 22, 'anchor', {
      color: P.cyan,
      a: tSingle,
      weight: 700,
    });
  }

  // Hardware Mode-Switch Overhead Gap (coral hatched bracket)
  const swX = c1StepX + stepW + 6;
  if (tSwitch > 0.01) {
    g.gradRect([swX, topY + 10, switchW, barH - 20], P.coral, P.orange, {
      dir: 'y',
      line: P.coral,
      st: 1.6,
      a: tSwitch * 0.45,
      glow: 8 * tOver,
      main: true,
    });
    // Overhead callout
    g.line([swX + switchW * 0.5, topY + barH + 22, swX + switchW * 0.5, topY + barH + 62], P.coral, 2.0, tOver, false, false);
    safeText(g, 'Hardware Switch Overhead', swX + switchW * 0.5, topY + barH + 86, 22, 'anchor', {
      color: P.coral,
      a: tOver,
    });
  }

  // Cycle 2: Another massive rollout ribbon + tiny 1-step sliver
  const c2X = swX + switchW + 8;
  const c2Fill = clamp(on(b, 'sampling', 54, 42));
  if (c2Fill > 0.01) {
    g.gradRect([c2X, topY, rolloutW * c2Fill, barH], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 2.0,
      a: 0.72 * c2Fill,
      glow: 6 * tExp,
      main: true,
    });
    safeText(g, 'Sample Fresh Batch Again', c2X + rolloutW * 0.5, topY + barH * 0.5, 24, 'anchor', {
      color: P.bg,
      a: clamp((c2Fill - 0.5) / 0.4) * 0.9,
      weight: 700,
    });
    if (c2Fill > 0.9) {
      const c2StepX = c2X + rolloutW + 8;
      g.gradRect([c2StepX, topY, stepW, barH], P.cyan, P.green, {
        dir: 'y',
        line: P.cyan,
        st: 1.8,
        a: ease((c2Fill - 0.9) / 0.1) * 0.9,
        main: true,
      });
    }
  }

  // -------------------------------------------------------------------------
  // Projection Ribbon: Same paid rollout batch flows down into PPO Multi-Step Reuse
  // -------------------------------------------------------------------------
  if (tPaid > 0.01) {
    g.zoomRibbon(
      [trackL, trackL + rolloutW, topY + barH + 6],
      [trackL, trackL + rolloutW, botY - 6],
      P.gold,
      {
        fill2: P.orange,
        line: P.gold,
        st: 1.6,
        a: tPaid * 0.72,
        fillAlpha: 0.18,
        t: tPaid,
        main: true,
      },
    );
  }

  // -------------------------------------------------------------------------
  // Lower Track: Multi-Step Reuse Target Vision (1 Rollout -> K Gradient Updates)
  // -------------------------------------------------------------------------
  if (tPaid > 0.01) {
    safeText(g, 'Multi-Step Reuse (PPO Motivation)', trackL, botY - 40, 26, 'anchor', {
      color: P.green,
      a: tPaid * mix(0.5, 1, tSqueeze),
      align: 'left',
      weight: 700,
    });

    // Same paid golden rollout ribbon
    g.gradRect([trackL, botY, rolloutW, barH], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 2.0,
      a: tPaid * 0.88,
      glow: 8,
      main: true,
    });
    safeText(g, 'Pay Rollout Bill Once', trackL + rolloutW * 0.5, botY + barH * 0.5, 26, 'anchor', {
      color: P.bg,
      a: tPaid,
      weight: 700,
    });

    // K consecutive luminous cyan-to-emerald gradient step blocks!
    const K = 12;
    const blockW = 58;
    const blockGap = 8;
    const startX = trackL + rolloutW + 14;
    for (let k = 0; k < K; k++) {
      const kProgress = clamp(tMulti * 1.4 - (k / K) * 0.55);
      if (kProgress > 0.01) {
        const bx = startX + k * (blockW + blockGap);
        const curH = barH * kProgress;
        const by = botY + (barH - curH) * 0.5;
        g.gradRect([bx, by, blockW, curH], P.cyan, P.green, {
          dir: 'y',
          line: k === K - 1 ? P.gold : P.green,
          st: 1.8,
          a: 0.92 * kProgress,
          glow: 8 + 8 * tPpo,
          main: true,
        });
        if (k < 4 || k === K - 1) {
          const sym = k === K - 1 ? 'K' : String(k + 1);
          g.tex(sym, bx + blockW * 0.5, botY + barH * 0.5 + 2, 22, 'number', {
            color: P.bg,
            a: kProgress,
          });
        }
      }
    }

    // Bottom rail & concise formula
    g.line([trackL, botY + barH + 14, trackR + 18, botY + barH + 14], P.axis, 2.0, tPaid * 0.75, true, true);
    if (tMulti > 0.01) {
      g.tex(
        `1\\;\\text{Rollout Batch} \\;\\longrightarrow\\; \\textcolor{${P.green}}{K}\\;\\text{Gradient Updates}\\;\\;(\\theta_0 \\to \\theta_1 \\to \\cdots \\to \\theta_K)`,
        960,
        748,
        34,
        'formula',
        {color: P.white, a: tMulti, write: on(b, 'multiStep', 48)},
      );
    }
    if (tPpo > 0.01) {
      safeText(g, 'Proximal Policy Optimization', 960, 816, 26, 'anchor', {
        color: P.gold,
        a: tPpo,
        weight: 700,
      });
    }
  }
};

// ===========================================================================
// s20_ppo_humble_scientific_framing (frames: 2616)
// HERO ARCHITECTURAL + 3D FINALE OF ACT 2:
//   Center: Luminous geometric PPO Archway (Schulman et al., 2017)
//   Left Wing: Solid crystalline geometry (Exact Zero-Score Identity)
//   Right Wing: cinema3d.ts shimmering open-research stability mesh + competing vectors
//   Bottom Bridge: Importance ratio r_t(\theta) setting up Act 3
// ===========================================================================
const s20_ppo_humble_scientific_framing: Draw = (g, b) => {
  const intro = b.intro(0.55);
  const tTitle = on(b, 'ppoTitle', 48);
  const tSchul = on(b, 'schulman', 44);
  const tZero = on(b, 'zeroId', 48);
  const tMyst = on(b, 'mysterious', 48);
  const tJust = on(b, 'justif', 48);
  const tAir = on(b, 'airtight', 44);
  const tStab = on(b, 'stability', 48);
  const tLabs = on(b, 'labs', 44);
  const tImp = on(b, 'impSamp', 52);

  // -------------------------------------------------------------------------
  // Center: Grand Luminous PPO Geometric Archway (x = 640..1280, y = 165..670)
  // -------------------------------------------------------------------------
  const archCx = 960;
  const archBaseY = 665;
  const archHalfW = 290;
  const archTopY = 175;
  const archRise = clamp(mix(0.2, 1, tTitle));

  // Outer & inner parabolic arch ribs
  const outerPts: Point[] = [];
  const innerPts: Point[] = [];
  const N_ARCH = 44;
  for (let i = 0; i <= N_ARCH; i++) {
    const s = (i / N_ARCH) * 2 - 1; // [-1, 1]
    const ox = archCx + s * archHalfW;
    const oy = mix(archTopY, archBaseY, s * s);
    outerPts.push([ox, mix(archBaseY, oy, archRise)]);

    const ix = archCx + s * (archHalfW - 44);
    const iy = mix(archTopY + 46, archBaseY, s * s);
    innerPts.push([ix, mix(archBaseY, iy, archRise)]);
  }
  g.path(outerPts, P.gold, 3.8, intro * 0.92, true, false, 12);
  g.path(innerPts, P.cyan, 2.2, intro * 0.72, true, false, 6);

  // Radial architectural ribs bridging inner and outer arch
  for (let k = 2; k <= N_ARCH - 2; k += 4) {
    const pOut = outerPts[k];
    const pIn = innerPts[k];
    g.line([pIn[0], pIn[1], pOut[0], pOut[1]], P.gold, 1.4, intro * 0.45 * archRise, false, false);
  }
  // Golden keystone diamond at crown
  const ky = mix(archBaseY, archTopY + 23, archRise);
  g.poly(
    [
      [archCx, ky - 24],
      [archCx + 22, ky],
      [archCx, ky + 24],
      [archCx - 22, ky],
    ],
    {fill: P.gold, line: P.white, st: 1.8, a: intro * archRise * 0.9, fillAlpha: 0.35, glow: 14, main: true},
  );
  // Base threshold line
  g.line([archCx - archHalfW - 30, archBaseY, archCx + archHalfW + 30, archBaseY], P.axis, 2.2, intro * 0.85, false, true);

  // Archway Crown Title & Citation (kept cleanly inside arch width with generous side clearance)
  g.tex(`\\text{PPO}`, archCx, 344, 60, 'formula', {
    color: P.gold,
    a: intro * tTitle,
    glow: 12,
  });
  safeText(g, 'Proximal Policy Optimization', archCx, 434, 24, 'anchor', {
    color: P.white,
    a: intro * tTitle,
    weight: 700,
  });
  safeText(g, 'Schulman et al., 2017', archCx, 474, 21, 'source', {
    color: P.gloss,
    a: tSchul,
  });

  // -------------------------------------------------------------------------
  // Left Wing (x = 115..565): Exact Theory — Airtight Crystalline Geometry
  // -------------------------------------------------------------------------
  const leftA = intro * mix(0.22, 1, tZero);
  const lcx = 340;
  const lcy = 430;
  const crR = 138;
  // Crisp symmetric hexagonal crystal + inner star lattice (exact & immutable)
  const hexPts: Point[] = [];
  const innerHex: Point[] = [];
  for (let i = 0; i < 6; i++) {
    const th = (i / 6) * Math.PI * 2 - Math.PI / 2;
    hexPts.push([lcx + Math.cos(th) * crR, lcy + Math.sin(th) * crR]);
    innerHex.push([lcx + Math.cos(th) * (crR * 0.54), lcy + Math.sin(th) * (crR * 0.54)]);
  }
  g.poly(hexPts, {fill: P.cyan, line: P.cyan, st: 2.8, a: leftA, fillAlpha: 0.12, glow: 10, main: true});
  g.poly(innerHex, {fill: P.blue, line: P.white, st: 1.8, a: leftA * 0.88, fillAlpha: 0.16, main: true});
  for (let i = 0; i < 6; i++) {
    g.line([lcx, lcy, hexPts[i][0], hexPts[i][1]], P.lightCyan, 1.4, leftA * 0.55, false, false);
    drawGlowDot(g, hexPts[i][0], hexPts[i][1], 5, P.cyan, {a: leftA, glow: 8});
  }
  drawGlowDot(g, lcx, lcy, 7, P.white, {a: leftA, glow: 12});

  safeText(g, 'Exact Theory', lcx, 240, 26, 'anchor', {color: P.cyan, a: leftA, weight: 700});
  g.tex(`\\mathbb{E}[\\nabla_\\theta \\log \\pi_\\theta \\cdot B(s_t)] = 0`,
    lcx, 622, 25, 'formula', {color: P.lightCyan, a: leftA});
  safeText(g, 'Airtight Proof', lcx, 666, 22, 'anchor', {color: P.gloss, a: leftA * tZero});

  // -------------------------------------------------------------------------
  // Right Wing (x = 1355..1825): Open Stability Craft — 3D Shimmering Mesh
  // -------------------------------------------------------------------------
  const rightA = intro * mix(0.22, 1, tMyst);
  const rcx = 1580;
  const rcy = 445;

  // Monotonic slow yaw rotation (zero periodic jitter!)
  const yawR = mix(0.55, 0.88, ease(b.frame / 2400));
  const camR = makeCam3D({
    yaw: yawR,
    pitch: 0.42,
    dist: 4.8,
    cx: rcx,
    cy: rcy,
    scale: 520,
    target: [0, 0, 0.15],
  });

  drawSurface3D(
    g,
    camR,
    (u, v) => 0.25 * (u * u - v * v) + 0.14 * Math.sin(u * 2.2) * Math.cos(v * 2.2),
    [-1.15, 1.15],
    [-1.15, 1.15],
    {
      nu: 12,
      nv: 12,
      color: P.purple,
      color2: P.gold,
      wireColor: P.magenta,
      wireSt: 0.85,
      a: rightA * 0.82,
      shadeStrength: 0.5,
      yMaxScreen: 760,
      main: true,
    },
  );

  // Competing theoretical justification curves converging loosely on the 3D saddle
  if (tJust > 0.01) {
    const curve1: Vec3[] = [];
    const curve2: Vec3[] = [];
    for (let i = 0; i <= 18; i++) {
      const s = mix(-1.1, 1.1, i / 18);
      curve1.push([s, 0.45 * Math.sin(s * 1.5), 0.25 * (s * s - 0.2) + 0.18]);
      curve2.push([0.45 * Math.cos(s * 1.5), s, 0.25 * (0.2 - s * s) + 0.22]);
    }
    drawCurve3D(g, camR, curve1, P.gold, {st: 2.6, a: tJust * 0.9, dashed: true, glow: 8, main: true});
    drawCurve3D(g, camR, curve2, P.coral, {st: 2.6, a: tJust * mix(0.7, 1, tAir), dashed: true, glow: 8, main: true});
  }

  safeText(g, 'Open Stability Craft', rcx, 240, 26, 'anchor', {
    color: P.purple,
    a: rightA,
    weight: 700,
  });
  safeText(g, 'Competing Justifications', rcx, 622, 22, 'anchor', {
    color: P.gold,
    a: tJust,
  });
  safeText(g, 'Active LLM Tuning', rcx, 666, 22, 'anchor', {
    color: P.coral,
    a: Math.max(tStab, tLabs),
  });

  // -------------------------------------------------------------------------
  // Center Inside Archway: Stability Corridor & Bridge to Act 3 Importance Sampling
  // -------------------------------------------------------------------------
  if (tStab > 0.01) {
    // Subtle stability wave inside lower arch (x = 770..1150, y = 520..610)
    const wL = 775;
    const wR = 1145;
    const wMid = 565;
    g.line([wL, wMid - 34, wR, wMid - 34], P.green, 1.6, tStab * 0.65, false, false, true);
    g.line([wL, wMid + 34, wR, wMid + 34], P.green, 1.6, tStab * 0.65, false, false, true);
    const wavePts: Point[] = [];
    for (let i = 0; i <= 48; i++) {
      const u = i / 48;
      const damp = Math.exp(-u * 1.6);
      const wy = wMid + Math.sin(u * Math.PI * 5) * 44 * damp;
      wavePts.push([mix(wL, wR, u), wy]);
    }
    g.path(wavePts, P.cyan, 2.8, tStab * 0.92, true, false, 8);
  }

  // Bottom Bridge Formula into Act 3: Importance Ratio r_t(\theta)
  if (tImp > 0.01) {
    g.tex(`\\text{Importance Sampling Ratio:} \\quad r_t(\\theta) = \\frac{\\textcolor{${P.cyan}}{\\pi_\\theta(a_t \\mid s_t)}}{\\textcolor{${P.gold}}{\\pi_{\\theta_{\\text{old}}}(a_t \\mid s_t)}}`,
      960, 768, 36, 'formula', {color: P.white, a: tImp, write: on(b, 'impSamp', 48)});
  }
};

export const act2Part2: Record<string, Draw> = {
  s16_value_function_baseline_algo,
  s17_vanilla_pg_training_loop,
  s18_on_policy_data_waste,
  s19_sampling_cost_in_practice,
  s20_ppo_humble_scientific_framing,
};
