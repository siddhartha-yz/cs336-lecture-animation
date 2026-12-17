// Stanford CS229 L07 · Act 5 (Model Selection: Hold-Out Validation, k-Fold CV & Hyperband)
// TRUE 3Blue1Brown v4 Pure-English Gold Standard:
//   1) ZERO CJK characters on canvas: pure geometric choreography, single-call colored g.tex, ultra-sparse EN labels.
//   2) ZERO jitter: 100% locked 2D camera (zero breatheCam), zero idle sine wobble -> 60-frame static-shimmer = 0.
//   3) Question #4 (s46) holds cleanly after speechEnd with spotless velvet clearance around (960, 831) r=34.
//   4) NO cotton-paper plates in Act 5 (plates live in Acts 1, 3, and 6).
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCross,
  drawGlowDot,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  ALLOC_CANDIDATES,
  COMPLEXITY_BARS,
  HALVING_CONFIGS,
  HOLDOUT_CHIPS,
  HOLDOUT_SCORES,
  KFOLD_ERRORS,
  KFOLD_MEAN,
  LOO_LOSSES,
  LOO_MEAN,
  LOO_N,
  WHITEN_CLOUD,
  evalConfigLoss,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared Pure-Geometry Helpers (100% PALETTE compliant, zero jitter)
// ---------------------------------------------------------------------------

/** Draw a smooth vector circular arc between angles a0 and a1 (radians). */
function drawArcBand(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  a0: number,
  a1: number,
  color: string,
  {st = 28, a = 1, glow = 0, segs = 40, main = true}: {
    st?: number;
    a?: number;
    glow?: number;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || Math.abs(a1 - a0) <= 0.003) return;
  const n = Math.max(6, Math.round(segs * (Math.abs(a1 - a0) / (Math.PI * 2))));
  const pts: Point[] = [];
  for (let i = 0; i <= n; i++) {
    const th = mix(a0, a1, i / n);
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.path(pts, color, st, a, main, false, glow);
}

/** Draw a closed rotated ellipse contour around (cx, cy). */
function drawEllipse(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angle: number,
  color: string,
  {st = 2.6, a = 1, dashed = false, glow = 8, segs = 56, main = true}: {
    st?: number;
    a?: number;
    dashed?: boolean;
    glow?: number;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const lx = Math.cos(th) * rx;
    const ly = Math.sin(th) * ry;
    pts.push([cx + lx * ca - ly * sa, cy + lx * sa + ly * ca]);
  }
  g.path(pts, color, st, a, main, dashed, glow);
}

/** Draw a crisp shield icon (pure vector polygon) representing a sacred locked partition. */
function drawShieldIcon(
  g: Stage,
  cx: number,
  cy: number,
  s: number,
  color: string,
  a: number,
  glow = 10,
): void {
  if (a <= 0.005) return;
  const pts: Point[] = [
    [cx, cy - s * 1.05],
    [cx + s * 0.86, cy - s * 0.68],
    [cx + s * 0.78, cy + s * 0.18],
    [cx, cy + s * 1.08],
    [cx - s * 0.78, cy + s * 0.18],
    [cx - s * 0.86, cy - s * 0.68],
  ];
  g.poly(pts, {fill: color, line: color, st: 2.4, a, fillAlpha: 0.18, glow, main: false});
}

// ===========================================================================
// s41 · s41_sacred_test_set_and_splits (2925f)
// Candidate model queue M_1..M_d above; dataset strip cleanly splitting into
// Cyan Train, Green Dev, and Gold Sacred Test with a protective shield ring.
// Closed Train <-> Dev loop, single one-way golden gate into Test, coral Leak block.
// ===========================================================================
function s41SacredTestSetAndSplits(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tCand = on(b, 'candidates', 42);
  const tPoly = on(b, 'poly', 38);
  const tRidge = on(b, 'ridge', 38);
  const tLwr = on(b, 'lwr', 38);
  const tSvm = on(b, 'focus', 38);
  const tNn = on(b, 'nn', 38);
  const tThree = on(b, 'three', 52);
  const tTrain = on(b, 'train', 44);
  const tDev = on(b, 'dev', 44);
  const tSacred = on(b, 'sacred', 48);
  const tLeak = on(b, 'leak', 44);

  // --- Upper Arena: Competing Candidate Models M_1 .. M_d (y = 130..310) ---
  const candXs = [270, 595, 920, 1245, 1590] as const;
  const candCy = 215;
  const candCols = [P.cyan, P.lightCyan, P.purple, P.orange, P.green] as const;
  const candSubs = ['1', '2', '3', '4', 'd'] as const;
  const candSyms = ['k', '\\rho', '\\tau', 'C', '\\mathrm{NN}'] as const;
  const candTs = [tPoly, tRidge, tLwr, tSvm, tNn] as const;
  const queueA = Math.max(intro * 0.65, tCand);

  if (tCand > 0.005) {
    g.tex(`\\text{Candidates } \\;\\textcolor{${P.cyan}}{M_1},\\, \\textcolor{${P.lightCyan}}{M_2},\\, \\dots,\\, \\textcolor{${P.green}}{M_d}`, 960, 88, 34, 'formula', {
      a: clamp(tCand * 1.4),
      write: tCand,
      glow: 6,
    });
  }

  for (let i = 0; i < 5; i++) {
    const cx = candXs[i];
    const col = candCols[i];
    const lit = candTs[i];
    const baseA = queueA * mix(0.45, 0.98, lit);
    const gl = mix(0, 12, lit);

    // Minimalist circular halo (no gray boxes!)
    drawRing(g, cx, candCy, 56, col, {st: mix(1.6, 2.8, lit), a: baseA * 0.78, glow: gl, main: true});

    if (i === 0) {
      // Polynomial curve glyph
      const pts: Point[] = [];
      for (let k = 0; k <= 24; k++) {
        const u = (k / 24) * 2 - 1;
        pts.push([cx + u * 38, candCy + 14 - (0.65 * u * u * u - 0.35 * u) * 44]);
      }
      g.path(pts, col, 3.0, baseA, false, false, gl);
    } else if (i === 1) {
      // Ridge eigenvalue bar spectrum
      const hs = [46, 34, 24, 16];
      hs.forEach((h, j) => {
        const bx = cx - 28 + j * 18;
        g.gradRect([bx - 5, candCy + 24 - h, 10, h], P.blue, col, {
          dir: 'y',
          line: col,
          st: 1.0,
          a: baseA * 0.92,
          main: false,
        });
      });
    } else if (i === 2) {
      // LWR Gaussian kernel bell
      const pts: Point[] = [];
      for (let k = 0; k <= 28; k++) {
        const u = (k / 28) * 2 - 1;
        pts.push([cx + u * 38, candCy + 22 - Math.exp(-3.6 * u * u) * 48]);
      }
      g.path(pts, col, 3.0, baseA, false, false, gl);
    } else if (i === 3) {
      // SVM margin parallel lines + support dots
      g.line([cx - 32, candCy + 24, cx + 32, candCy - 24], col, 3.0, baseA, false, false, false, gl);
      g.line([cx - 34, candCy + 8, cx + 22, candCy - 34], col, 1.6, baseA * 0.65, false, false, true);
      g.line([cx - 22, candCy + 34, cx + 34, candCy - 8], col, 1.6, baseA * 0.65, false, false, true);
      drawGlowDot(g, cx - 10, candCy - 14, 4.5, P.cyan, {a: baseA, glow: 5});
      drawGlowDot(g, cx + 10, candCy + 14, 4.5, P.coral, {a: baseA, glow: 5});
    } else {
      // Tiny 2-3-1 neural network glyph
      const l0: Point[] = [[cx - 28, candCy - 16], [cx - 28, candCy + 16]];
      const l1: Point[] = [[cx, candCy - 24], [cx, candCy], [cx, candCy + 24]];
      const l2: Point[] = [[cx + 28, candCy]];
      for (const a0 of l0) for (const a1 of l1) g.line([a0[0], a0[1], a1[0], a1[1]], col, 1.4, baseA * 0.55);
      for (const a1 of l1) for (const a2 of l2) g.line([a1[0], a1[1], a2[0], a2[1]], col, 1.4, baseA * 0.55);
      for (const p of [...l0, ...l1, ...l2]) g.dot(p[0], p[1], 4.2, col, baseA, false, 4);
    }

    g.tex(`M_{${candSubs[i]}}:\\, ${candSyms[i]}`, cx, candCy + 88, 25, 'formula', {
      color: col,
      a: baseA,
    });
  }

  // Ellipsis dot trio between M_4 and M_d
  for (let d = 0; d < 3; d++) {
    g.dot(1402 + d * 18, candCy, 3.2, P.gloss, queueA * 0.72);
  }

  // --- Lower Arena: Unified Data Strip -> Three Partitions (Train / Dev / Sacred Test) ---
  const stripY = 605;
  const stripH = 104;
  const fullX0 = 150;
  const fullW = 1620;

  // Before split: unified cyan-blue dataset strip S; at `three`, smoothly separates into 3 bands!
  const gapSplit = mix(0, 26, tThree);
  const trW = 910;
  const devW = 340;
  const testW = fullW - trW - devW - gapSplit * 2;
  const trX = fullX0;
  const devX = trX + trW + gapSplit;
  const testX = devX + devW + gapSplit;

  // Train segment (Cyan)
  const trGlow = mix(4, 14, tTrain);
  g.gradRect([trX, stripY, trW, stripH], P.blue, P.cyan, {
    dir: 'x',
    line: P.cyan,
    st: 2.2,
    a: intro * mix(0.75, 0.94, tTrain),
    glow: trGlow,
    main: true,
  });

  // Dev segment (crossfades from cyan-blue to bright green at tThree)
  const [devOldA, devNewA] = crossfade(tThree);
  if (devOldA > 0.005) {
    g.gradRect([devX, stripY, devW, stripH], P.blue, P.cyan, {
      dir: 'x',
      line: P.cyan,
      st: 2.0,
      a: intro * devOldA * 0.78,
      main: true,
    });
  }
  if (devNewA > 0.005) {
    g.gradRect([devX, stripY, devW, stripH], P.green, P.lightCyan, {
      dir: 'x',
      line: P.green,
      st: 2.4,
      a: intro * devNewA * mix(0.78, 0.96, tDev),
      glow: mix(4, 14, tDev),
      main: true,
    });
  }

  // Sacred Test segment (crossfades from cyan-blue to radiant gold at tThree)
  const [testOldA, testNewA] = crossfade(tThree);
  if (testOldA > 0.005) {
    g.gradRect([testX, stripY, testW, stripH], P.blue, P.cyan, {
      dir: 'x',
      line: P.cyan,
      st: 2.0,
      a: intro * testOldA * 0.78,
      main: true,
    });
  }
  if (testNewA > 0.005) {
    g.gradRect([testX, stripY, testW, stripH], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 2.6,
      a: intro * testNewA * mix(0.74, 0.95, tSacred),
      glow: mix(6, 18, tSacred),
      main: true,
    });
  }

  // Labels on strip (phaseSwap from "Dataset S" to "Train / Dev / Sacred Test")
  const [preLabA, postLabA] = phaseSwap(tThree);
  if (preLabA > 0.005) {
    g.tex(`\\text{Dataset } \\; S`, 960, stripY + stripH * 0.5, 34, 'formula', {
      color: P.white,
      a: intro * preLabA * 0.95,
    });
  }
  if (postLabA > 0.005) {
    safeText(g, 'Train', trX + trW * 0.5, stripY + stripH * 0.5, 32, 'anchor', {
      color: P.white,
      a: postLabA * 0.98,
      weight: 700,
    });
    safeText(g, 'Dev', devX + devW * 0.5, stripY + stripH * 0.5, 32, 'anchor', {
      color: P.white,
      a: postLabA * 0.98,
      weight: 700,
    });
    safeText(g, 'Sacred Test', testX + testW * 0.5, stripY + stripH * 0.5, 30, 'anchor', {
      color: P.white,
      a: postLabA * 0.98,
      weight: 700,
    });
  }

  // Under-strip crisp role captions (sparse 2-word EN labels, strictly y <= 765)
  if (tTrain > 0.005) {
    safeText(g, 'Fit Parameters', trX + trW * 0.5, stripY + stripH + 42, 24, 'gloss', {
      color: P.lightCyan,
      a: tTrain * 0.92,
    });
  }
  if (tDev > 0.005) {
    safeText(g, 'Select Models', devX + devW * 0.5, stripY + stripH + 42, 24, 'gloss', {
      color: P.green,
      a: tDev * 0.95,
    });
  }
  if (tSacred > 0.005) {
    safeText(g, 'Final Eval Only', testX + testW * 0.5, stripY + stripH + 42, 24, 'gloss', {
      color: P.gold,
      a: tSacred * 0.95,
    });
  }

  // --- Protective Golden Shield Barrier around Sacred Test ---
  if (tSacred > 0.005) {
    const barrierX = testX - 14;
    g.line([barrierX, 494, barrierX, stripY + stripH + 22], P.gold, 2.6, tSacred * 0.85, false, false, true, 10);
    g.rect([testX - 10, stripY - 10, testW + 20, stripH + 20], P.gold, 2.0, tSacred * 0.72, false, true, 8);
    drawShieldIcon(g, testX + testW * 0.5, stripY - 46, 22, P.gold, tSacred * 0.95, 10);
  }

  // --- Closed Evaluation Loop: Train -> Candidates -> Dev -> Select ---
  if (tTrain > 0.005) {
    g.bezier(
      [trX + trW * 0.44, stripY - 10],
      [trX + trW * 0.40, 445],
      [560, 410],
      [595, 326],
      P.cyan,
      {st: 3.4, a: tTrain * 0.92, t: tTrain, arrow: true, glow: 10, main: true},
    );
    safeText(g, 'Fit', 475, 455, 24, 'anchor', {color: P.cyan, a: tTrain * 0.92, weight: 700});
  }

  if (tDev > 0.005) {
    // Candidates -> Dev evaluation arrow
    g.bezier(
      [960, 326],
      [1060, 425],
      [devX + devW * 0.38, 460],
      [devX + devW * 0.44, stripY - 10],
      P.green,
      {st: 3.4, a: tDev * 0.94, t: tDev, arrow: true, glow: 10, main: true},
    );
    // Feedback loop Dev -> Candidates
    g.bezier(
      [devX + devW * 0.24, stripY - 10],
      [devX - 45, 475],
      [810, 435],
      [870, 326],
      P.lightCyan,
      {st: 2.2, a: tDev * 0.75, t: tDev, arrow: true, dashed: true, glow: 6},
    );
    safeText(g, 'Tune & Pick', 1192, 412, 24, 'anchor', {color: P.green, a: tDev * 0.94, weight: 700});
  }

  // --- Single One-Way Golden Passage: Winner -> Sacred Test ---
  if (tSacred > 0.005) {
    g.bezier(
      [devX + devW * 0.76, stripY - 10],
      [devX + devW + 10, 495],
      [testX + 40, 495],
      [testX + testW * 0.28, stripY - 10],
      P.gold,
      {st: 3.6, a: tSacred * 0.96, t: tSacred, arrow: true, glow: 14, main: true},
    );
    safeText(g, 'Winner Once', devX + devW + 18, 464, 23, 'anchor', {
      color: P.gold,
      a: tSacred * 0.94,
      weight: 700,
    });
  }

  // --- Blocked Coral Leak Arrow from Test back to Candidates ---
  if (tLeak > 0.005) {
    g.bezier(
      [testX + testW * 0.72, stripY - 14],
      [testX + testW * 0.72, 395],
      [1485, 360],
      [1315, 326],
      P.coral,
      {st: 2.6, a: tLeak * 0.85, t: tLeak, arrow: true, dashed: true, glow: 8},
    );
    drawCross(g, 1545, 385, 18, P.coral, {st: 4.0, a: tLeak * 0.98, glow: 12});
    safeText(g, 'Leakage', 1650, 385, 24, 'anchor', {color: P.coral, a: tLeak * 0.96, weight: 700});
  }
}

// ===========================================================================
// s42 · s42_data_allocation_tension (2888f)
// Upper: Dynamic split slider (95%/5% noisy error bars -> 70%/30% tight classical default).
// Lower: ImageNet 1M radiant strip with 5% green sliver zoomed via g.zoomRibbon -> 50,000 samples!
// ===========================================================================
function s42DataAllocationTension(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tMore = on(b, 'moreTrain', 64);
  const tShrink = on(b, 'shrinkVal', 54);
  const tNoisy = on(b, 'noisy', 48);
  const tClassic = on(b, 'classic', 64);
  const tThirty = on(b, 'thirty', 44);
  const tEnormous = on(b, 'enormous', 52);
  const tAbs = on(b, 'absolute', 46);
  const tImgNet = on(b, 'imagenet', 52);
  const tFiftyK = on(b, 'fiftyK', 48);

  // Smooth deterministic train fraction: 0.70 -> 0.95 (moreTrain/shrinkVal) -> 0.70 (classic)
  const pushTo95 = ease(clamp(tMore * 0.55 + tShrink * 0.45));
  const trainFrac = mix(mix(0.70, 0.95, pushTo95), 0.70, tClassic);
  const devFrac = 1 - trainFrac;

  // --- Upper Split Scale Bar (x = 150..1770, y = 370..448) ---
  const barX = 150;
  const barW = 1620;
  const barY = 372;
  const barH = 74;
  const splitX = barX + barW * trainFrac;

  g.gradRect([barX, barY, Math.max(8, splitX - barX), barH], P.blue, P.cyan, {
    dir: 'x',
    line: P.cyan,
    st: 2.2,
    a: intro * 0.9,
    glow: 6,
    main: true,
  });
  g.gradRect([splitX, barY, Math.max(8, barX + barW - splitX), barH], P.green, P.lightCyan, {
    dir: 'x',
    line: P.green,
    st: 2.2,
    a: intro * 0.92,
    glow: 6,
    main: true,
  });

  // Classical 25%..33% sweet-spot bracket on bar
  if (tClassic > 0.005) {
    const sLeft = barX + barW * 0.67;
    const sRight = barX + barW * 0.75;
    g.line([sLeft, barY - 12, sRight, barY - 12], P.gold, 3.0, tClassic * 0.88, false, false, false, 8);
    g.line([sLeft, barY - 18, sLeft, barY - 4], P.gold, 2.2, tClassic * 0.88);
    g.line([sRight, barY - 18, sRight, barY - 4], P.gold, 2.2, tClassic * 0.88);
  }

  // Sliding golden split handle
  g.line([splitX, barY - 14, splitX, barY + barH + 14], P.gold, 4.0, intro * 0.96, false, true, false, 12);
  drawGlowDot(g, splitX, barY + barH * 0.5, 8.5, P.gold, {a: intro, glow: 12});

  const trPct = Math.round(trainFrac * 100);
  const devPct = 100 - trPct;
  safeText(g, `Train ${trPct}%`, barX + (splitX - barX) * 0.5, barY + barH * 0.5, 28, 'anchor', {
    color: P.white,
    a: intro * 0.96,
    weight: 700,
  });
  if (barX + barW - splitX > 140) {
    safeText(g, `Dev ${devPct}%`, splitX + (barX + barW - splitX) * 0.5, barY + barH * 0.5, 26, 'anchor', {
      color: P.white,
      a: intro * 0.96,
      weight: 700,
    });
  } else {
    safeText(g, `Dev ${devPct}%`, barX + barW - 18, barY - 28, 24, 'anchor', {
      color: P.coral,
      a: intro * 0.96,
      align: 'right',
      weight: 700,
    });
  }

  // Readout badge above right side
  if (tThirty > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{70\\%} \\;/\\; \\textcolor{${P.green}}{30\\%}`, 1650, 122, 34, 'formula', {
      a: clamp(tThirty * 1.4),
      write: tThirty,
      glow: 8,
    });
    safeText(g, 'Standard Default', 1650, 166, 22, 'gloss', {color: P.gold, a: tThirty * 0.92});
  }

  // --- Upper Confidence Gauge (y = 95..320, x = 230..1360) ---
  // Shows how validation error bars blow up when Dev shrinks to 5% on a small dataset (n=200),
  // and settle tightly at 70%/30%! Zero residual oscillation after f = 1560!
  const gaugeAx = createAxes2D({
    x0: 250,
    x1: 1260,
    y0: 318,
    y1: 112,
    xRange: [0.5, 4.5],
    yRange: [0, 0.52],
  });
  drawAxes2D(g, gaugeAx, {
    a: intro * 0.85,
    yTicks: [0.1, 0.3, 0.5],
    yFmt: (v) => v.toFixed(1),
    gridAlpha: 0.12,
    main: true,
  });
  g.tex(`\\hat{\\varepsilon}_{\\mathrm{dev}}`, 250, 74, 28, 'formula', {color: P.green, a: intro * 0.92});

  // Finite-window smooth turbulence during noisy phase [1060..1560], identically 0 outside!
  const noiseEnv = onAt(b, 1060, 48) * (1 - onAt(b, 1510, 50));
  const noisePhase = clamp((b.frame - 1060) / 500) * Math.PI * 4;
  // Standard error scales as 1 / sqrt(devFrac)
  const seHalf = 0.022 * Math.sqrt(0.30 / Math.max(0.04, devFrac));
  const barCoralMix = clamp((seHalf - 0.03) / 0.024);

  ALLOC_CANDIDATES.forEach((cand, idx) => {
    const sx = gaugeAx.px(idx + 1);
    const wobble = noiseEnv * Math.sin(noisePhase + idx * 1.8) * seHalf * 0.82 * cand.noiseScale;
    const est = clamp(cand.trueErr + wobble);
    const yLo = Math.min(gaugeAx.y0 - 4, gaugeAx.py(Math.max(0.02, est - seHalf)));
    const yHi = Math.max(gaugeAx.y1 + 4, gaugeAx.py(Math.min(0.50, est + seHalf)));
    const yPt = gaugeAx.py(est);

    const [okA, badA] = crossfade(barCoralMix);
    if (okA > 0.005) {
      g.line([sx, yLo, sx, yHi], P.green, 3.2, intro * okA * 0.92, false, false, false, 6);
      g.line([sx - 12, yLo, sx + 12, yLo], P.green, 2.4, intro * okA * 0.9);
      g.line([sx - 12, yHi, sx + 12, yHi], P.green, 2.4, intro * okA * 0.9);
    }
    if (badA > 0.005) {
      g.line([sx, yLo, sx, yHi], P.coral, 3.6, intro * badA * 0.95, false, false, false, 10);
      g.line([sx - 14, yLo, sx + 14, yLo], P.coral, 2.6, intro * badA * 0.92);
      g.line([sx - 14, yHi, sx + 14, yHi], P.coral, 2.6, intro * badA * 0.92);
    }
    const isTrueBest = idx === 1;
    const ptCol = isTrueBest && tClassic > 0.5 ? P.gold : barCoralMix > 0.5 ? P.coral : P.cyan;
    drawGlowDot(g, sx, yPt, isTrueBest && tClassic > 0.5 ? 8.5 : 6.5, ptCol, {a: intro, glow: 10});
    g.tex(`M_${cand.id}`, sx, gaugeAx.y0 + 26, 24, 'formula', {
      color: isTrueBest && tClassic > 0.5 ? P.gold : P.gloss,
      a: intro * 0.92,
    });
  });

  if (tNoisy > 0.005 && tClassic < 0.98) {
    const warnA = tNoisy * (1 - tClassic);
    safeText(g, 'High Variance', 1530, 210, 28, 'anchor', {color: P.coral, a: warnA * 0.96, weight: 700});
    safeText(g, '95% / 5% (Small n)', 1530, 250, 23, 'gloss', {color: P.orange, a: warnA * 0.9});
  }

  // --- Lower Arena: ImageNet 1M Strip + Magnified 5% = 50,000 Sliver (y = 535..845) ---
  if (tEnormous > 0.005) {
    const imgY = 555;
    const imgH = 68;
    const imgX = 150;
    const imgW = 1620;
    const sliverW = imgW * 0.05; // exact 5% = 81px
    const trainImgW = imgW - sliverW;
    const barReveal = Math.max(tEnormous * 0.55, tImgNet);

    safeText(g, 'ImageNet  1,000,000', imgX, imgY - 26, 25, 'anchor', {
      color: P.lightCyan,
      a: barReveal * 0.95,
      align: 'left',
      weight: 700,
    });

    g.gradRect([imgX, imgY, trainImgW * barReveal, imgH], P.blue, P.cyan, {
      dir: 'x',
      line: P.cyan,
      st: 2.0,
      a: barReveal * 0.88,
      main: true,
    });

    if (tImgNet > 0.005) {
      const sX = imgX + trainImgW;
      g.gradRect([sX, imgY, sliverW, imgH], P.green, P.lightCyan, {
        dir: 'x',
        line: P.green,
        st: 2.4,
        a: tImgNet * 0.96,
        glow: 14,
        main: true,
      });
      safeText(g, '5%', sX + sliverW * 0.5, imgY - 26, 24, 'anchor', {
        color: P.green,
        a: tImgNet * 0.96,
        weight: 700,
      });

      // Zoom ribbon magnifying the 5% sliver downward into a rock-solid 50,000-sample lens!
      const lensX0 = 1040;
      const lensX1 = 1770;
      const lensY = 730;
      const lensH = 92;
      if (tFiftyK > 0.005) {
        g.zoomRibbon([sX, sX + sliverW, imgY + imgH], [lensX0, lensX1, lensY], P.green, {
          fill2: P.lightCyan,
          line: P.green,
          st: 2.0,
          a: tFiftyK * 0.9,
          fillAlpha: 0.22,
          t: tFiftyK,
          glow: 8,
          main: true,
        });
        g.gradRect([lensX0, lensY, lensX1 - lensX0, lensH], P.green, P.blue, {
          dir: 'x',
          line: P.green,
          st: 2.4,
          a: tFiftyK * 0.94,
          glow: 12,
          main: true,
        });
        safeText(g, '50,000 Val Images', lensX0 + 205, lensY + 46, 29, 'anchor', {
          color: P.white,
          a: tFiftyK * 0.98,
          weight: 700,
        });

        // Razor-tight confidence bar inside the 50,000 lens
        const tightCx = lensX0 + 560;
        const tightCy = lensY + 46;
        g.line([tightCx - 22, tightCy, tightCx + 22, tightCy], P.gold, 3.6, tFiftyK, false, false, false, 10);
        g.line([tightCx - 22, tightCy - 10, tightCx - 22, tightCy + 10], P.gold, 2.4, tFiftyK);
        g.line([tightCx + 22, tightCy - 10, tightCx + 22, tightCy + 10], P.gold, 2.4, tFiftyK);
        drawGlowDot(g, tightCx, tightCy, 6.5, P.gold, {a: tFiftyK, glow: 10});

        g.tex(`\\sigma \\propto \\textcolor{${P.gold}}{\\frac{1}{\\sqrt{50{,}000}}}`, 600, 775, 34, 'formula', {
          a: clamp(tFiftyK * 1.4),
          write: tFiftyK,
          glow: 8,
        });
        safeText(g, 'Absolute Count Matters', 600, 706, 25, 'anchor', {
          color: P.gold,
          a: Math.max(tAbs * 0.7, tFiftyK) * 0.95,
          weight: 700,
        });
      } else if (tAbs > 0.005) {
        safeText(g, 'Absolute Count Matters', 600, 706, 25, 'anchor', {
          color: P.gold,
          a: tAbs * 0.95,
          weight: 700,
        });
      }
    }
  }
}

// ===========================================================================
// s43 · s43_holdout_cross_validation_algo (2787f)
// Crisp 3-stage left-to-right flow (NO banned "Step 1" text!):
//   Left: Random split S -> S_train (70%) + S_cv (30%) via 20 migrating data chips
//   Center: Train M_1..M_5 exclusively on S_train -> hypotheses h_1..h_5
//   Right: Score h_1..h_5 on unseen S_cv -> highlight winner h_3 (0.12) -> Retrain on 100% S!
// ===========================================================================
function s43HoldoutCrossValidationAlgo(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tSplit = on(b, 'split', 56);
  const tSTrain = on(b, 'sTrain', 40);
  const tSCv = on(b, 'sCv', 40);
  const tTrain = on(b, 'train', 48);
  const tHyp = on(b, 'hyp', 44);
  const tScore = on(b, 'score', 52);
  const tPick = on(b, 'pick', 44);
  const tEps = on(b, 'eps', 44);
  const tRetrain = on(b, 'retrain', 52);

  // Subtle column divider hairlines (NO boxes!)
  g.line([585, 118, 585, 795], P.axis, 1.2, intro * 0.35, false, false, true);
  g.line([1185, 118, 1185, 795], P.axis, 1.2, intro * 0.35, false, false, true);

  // Column top labels (short EN, zero banned Step/Stage words)
  safeText(g, '1. Random Split', 330, 92, 27, 'anchor', {color: P.cyan, a: intro * 0.94, weight: 700});
  safeText(g, '2. Fit Models', 885, 92, 27, 'anchor', {color: P.lightCyan, a: Math.max(intro * 0.45, tTrain) * 0.95, weight: 700});
  safeText(g, '3. Validate & Pick', 1515, 92, 27, 'anchor', {color: P.green, a: Math.max(intro * 0.45, tScore) * 0.95, weight: 700});

  // --- Column 1: 20 Data Chips Shuffling & Splitting into S_train (14) + S_cv (6) ---
  const chipW = 48;
  const chipH = 26;
  const origStartX = 152;
  const origStartY = 235;

  HOLDOUT_CHIPS.forEach((chip) => {
    // Original 4x5 unified grid of Dataset S
    const oCol = chip.origIdx % 5;
    const oRow = Math.floor(chip.origIdx / 5);
    const ox = origStartX + oCol * 74;
    const oy = origStartY + oRow * 46;

    // Destination: S_train (top 2x7 cyan grid) vs S_cv (bottom 2x3 green grid)
    let dx: number;
    let dy: number;
    if (!chip.isCv) {
      const col = chip.destIdx % 5;
      const row = Math.floor(chip.destIdx / 5);
      dx = 152 + col * 74;
      dy = 220 + row * 46;
    } else {
      const col = chip.destIdx % 3;
      const row = Math.floor(chip.destIdx / 3);
      dx = 218 + col * 80;
      dy = 540 + row * 50;
    }

    const cx = mix(ox, dx, tSplit);
    const cy = mix(oy, dy, tSplit);

    if (chip.isCv) {
      const [cOld, cNew] = crossfade(tSplit);
      if (cOld > 0.005) {
        g.gradRect([cx, cy, chipW, chipH], P.blue, P.cyan, {
          dir: 'x',
          line: P.cyan,
          st: 1.2,
          a: intro * cOld * 0.85,
          main: true,
        });
      }
      if (cNew > 0.005) {
        g.gradRect([cx, cy, chipW, chipH], P.green, P.lightCyan, {
          dir: 'x',
          line: P.green,
          st: 1.4,
          a: intro * cNew * 0.94,
          glow: 6,
          main: true,
        });
      }
    } else {
      g.gradRect([cx, cy, chipW, chipH], P.blue, P.cyan, {
        dir: 'x',
        line: P.cyan,
        st: 1.2,
        a: intro * 0.9,
        main: true,
      });
    }
  });

  if (tSTrain > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{S_{\\mathrm{train}}} \\; (70\\%)`, 326, 174, 28, 'formula', {
      a: clamp(tSTrain * 1.4),
      write: tSTrain,
    });
  }
  if (tSCv > 0.005) {
    g.tex(`\\textcolor{${P.green}}{S_{\\mathrm{cv}}} \\; (30\\%)`, 326, 492, 28, 'formula', {
      a: clamp(tSCv * 1.4),
      write: tSCv,
    });
  }

  // --- Column 2: 5 Parallel Candidate Tracks M_1..M_5 -> h_1..h_5 ---
  const rowYs = [215, 322, 429, 536, 643] as const;
  const col2A = Math.max(intro * 0.45, tTrain);

  HOLDOUT_SCORES.forEach((row, i) => {
    const ry = rowYs[i];
    const isWin = row.winner;
    const rowFade = isWin ? 1 : mix(1, 0.34, tPick);

    // Feed bezier from S_train -> M_i
    if (tTrain > 0.005) {
      g.bezier(
        [524, 285],
        [605, 285],
        [610, ry],
        [668, ry],
        P.cyan,
        {st: 2.0, a: tTrain * rowFade * 0.72, t: tTrain, arrow: true},
      );
    }

    // Candidate M_i ring + label
    const ringCol = isWin && tPick > 0.5 ? P.gold : P.cyan;
    drawRing(g, 718, ry, 32, ringCol, {
      st: isWin && tPick > 0.5 ? 3.2 : 2.2,
      a: col2A * rowFade,
      glow: isWin ? mix(4, 14, tPick) : 4,
      main: true,
    });
    g.tex(`M_${row.id}`, 718, ry, 25, 'formula', {
      color: ringCol,
      a: col2A * rowFade,
    });

    // Arrow M_i -> fitted hypothesis h_i
    if (tHyp > 0.005) {
      g.line([756, ry, 922, ry], P.lightCyan, 2.2, tHyp * rowFade * 0.85, true);
      // Mini hypothesis curve icon
      const pts: Point[] = [];
      for (let k = 0; k <= 16; k++) {
        const u = (k / 16) * 2 - 1;
        const amp = 10 + i * 3.5;
        pts.push([990 + u * 36, ry + Math.sin(u * (1.2 + i * 0.55)) * amp]);
      }
      g.path(pts, isWin && tPick > 0.5 ? P.gold : P.lightCyan, 2.8, tHyp * rowFade, true, false, isWin ? 10 * tPick : 4);
      g.tex(`h_${row.id}`, 1085, ry, 26, 'formula', {
        color: isWin && tPick > 0.5 ? P.gold : P.white,
        a: tHyp * rowFade,
      });
    }

    // --- Column 3: Validation Error Bars on S_cv ---
    const barStartX = 1265;
    const barMaxW = 430;
    // Subtle validation track baseline present from intro so the 3-column stage feels grounded
    g.line([barStartX, ry, barStartX + barMaxW, ry], P.axis, 1.4, intro * 0.32, false, true);

    if (tScore > 0.005) {
      const bw = (row.cvErr / 0.42) * barMaxW * tScore;
      const [normA, winA] = crossfade(isWin ? tPick : 0);

      // Subtle dashed evaluation link from h_i -> score bar
      g.line([1126, ry, barStartX - 16, ry], P.green, 1.6, tScore * rowFade * 0.65, true, false, true);

      if (normA > 0.005) {
        g.gradRect([barStartX, ry - 18, Math.max(4, bw), 36], P.green, P.lightCyan, {
          dir: 'x',
          line: P.green,
          st: 1.5,
          a: tScore * normA * rowFade * 0.88,
          main: true,
        });
      }
      if (winA > 0.005) {
        g.gradRect([barStartX, ry - 20, Math.max(4, bw), 40], P.gold, P.orange, {
          dir: 'x',
          line: P.gold,
          st: 2.6,
          a: tScore * winA * 0.98,
          glow: 16,
          main: true,
        });
      }

      safeText(g, row.cvErr.toFixed(2), barStartX + bw + 18, ry, 25, 'number', {
        color: isWin && tPick > 0.5 ? P.gold : P.gloss,
        a: tScore * rowFade * 0.96,
        align: 'left',
        weight: isWin ? 700 : 400,
      });
    }
  });

  // Validation error formula written cleanly above right column
  if (tEps > 0.005) {
    g.tex(`\\hat{\\varepsilon}_{S_{\\mathrm{cv}}}(h_i)`, 1515, 148, 32, 'formula', {
      color: P.gold,
      a: clamp(tEps * 1.4),
      write: tEps,
      glow: 8,
    });
  }

  // --- Bottom Golden Return Flow: Retrain Winner on 100% S ---
  if (tRetrain > 0.005) {
    g.bezier(
      [326, 652],
      [326, 785],
      [1120, 785],
      [1350, 755],
      P.gold,
      {st: 3.4, a: tRetrain * 0.94, t: tRetrain, arrow: true, glow: 12, main: true},
    );
    g.gradRect([1368, 720, 390, 68], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 2.4,
      a: tRetrain * 0.92,
      glow: 14,
      main: true,
    });
    g.tex(`\\text{Retrain } M_3 \\text{ on } 100\\%\\, S`, 1563, 754, 26, 'formula', {
      color: P.bg,
      a: tRetrain * 0.98,
    });
  }
}

// ===========================================================================
// s44 · s44_kfold_cross_validation (2490f)
// Phase 1: Scarce n=20 dataset wasting 30% in hold-out (0.7n active).
// Phase 2: Iconic k=5 rotating fold matrix (green validation diagonal, cyan train folds)
//          feeding 5 fold scores into right-side average error line + 100% S retrain.
// ===========================================================================
function s44KfoldCrossValidation(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tWaste = on(b, 'waste', 44);
  const tScarce = on(b, 'scarce', 42);
  const tSevenN = on(b, 'sevenN', 40);
  const tKfold = on(b, 'kfold', 44);
  const tFolds5 = on(b, 'folds5', 46);
  const tTrainK = on(b, 'trainK', 52);
  const tScoreJ = on(b, 'scoreJ', 48);
  const tAvg = on(b, 'avg', 44);
  const tRetrain = on(b, 'retrain', 44);

  const [holdOutA, matrixA] = phaseSwap(tKfold);

  // --- Phase 1: Scarce n = 20 Hold-Out Waste Visualization ---
  if (holdOutA > 0.005) {
    const a1 = intro * holdOutA;
    const dotY = 445;
    for (let i = 0; i < 20; i++) {
      const sx = mix(220, 1700, i / 19);
      const isHeld = i >= 14;
      const col = isHeld ? (tWaste > 0.3 ? P.coral : P.green) : P.cyan;
      const ptA = isHeld ? a1 * mix(0.88, 0.34, tWaste) : a1 * 0.95;
      drawGlowDot(g, sx, dotY, 15, col, {a: ptA, glow: isHeld ? 4 : 10, main: true});
      if (isHeld && tWaste > 0.05) {
        drawCross(g, sx, dotY, 17, P.coral, {st: 2.6, a: a1 * tWaste * 0.9, glow: 6});
      }
    }
    // Brackets showing 0.7n vs 30% wasted
    const splitX = mix(220, 1700, 13.5 / 19);
    g.line([splitX, 340, splitX, 550], P.coral, 2.4, a1 * tWaste * 0.85, false, false, true);

    if (tScarce > 0.005) {
      g.tex(`n = 20 \\text{ samples}`, 960, 240, 36, 'formula', {
        color: P.white,
        a: a1 * tScarce * 0.95,
      });
    }
    if (tSevenN > 0.005) {
      g.tex(`\\textcolor{${P.cyan}}{0.7n = 14} \\quad\\text{vs}\\quad \\textcolor{${P.coral}}{30\\% \\text{ unused}}`, 960, 625, 34, 'formula', {
        a: a1 * clamp(tSevenN * 1.4),
        write: tSevenN,
      });
    }
  }

  // --- Phase 2: Iconic k = 5 Fold Matrix (Left) + Average Error Axis (Right) ---
  if (matrixA > 0.005) {
    // Top formula header
    g.tex(`\\textcolor{${P.cyan}}{k}\\text{-Fold CV} \\quad (k = 5 \\text{ or } 10)`, 680, 102, 34, 'formula', {
      a: matrixA * 0.96,
      glow: 6,
    });

    const matX = 165;
    const matY = 185;
    const cellW = 198;
    const cellH = 82;
    const gapX = 12;
    const gapY = 24;

    // Column headers S_1 .. S_5
    for (let c = 0; c < 5; c++) {
      g.tex(`S_${c + 1}`, matX + c * (cellW + gapX) + cellW * 0.5, matY - 26, 25, 'formula', {
        color: P.gloss,
        a: matrixA * 0.92,
      });
    }

    // 5 rows x 5 folds
    for (let r = 0; r < 5; r++) {
      const rowReveal = clamp((matrixA * 1.4) - r * 0.08);
      const rowY = matY + r * (cellH + gapY);

      safeText(g, `Fit ${r + 1}`, matX - 24, rowY + cellH * 0.5, 23, 'anchor', {
        color: P.gloss,
        a: rowReveal * 0.9,
        align: 'right',
      });

      for (let c = 0; c < 5; c++) {
        const cx = matX + c * (cellW + gapX);
        const isVal = r === c;
        if (isVal) {
          g.gradRect([cx, rowY, cellW, cellH], P.green, P.lightCyan, {
            dir: 'x',
            line: P.green,
            st: 2.6,
            a: rowReveal * 0.96,
            glow: 12,
            main: true,
          });
          safeText(g, 'Val', cx + cellW * 0.5, rowY + cellH * 0.5, 24, 'anchor', {
            color: P.white,
            a: rowReveal * 0.98,
            weight: 700,
          });
        } else {
          g.gradRect([cx, rowY, cellW, cellH], P.blue, P.cyan, {
            dir: 'x',
            line: P.cyan,
            st: 1.5,
            a: rowReveal * 0.8,
            main: true,
          });
          safeText(g, 'Train', cx + cellW * 0.5, rowY + cellH * 0.5, 22, 'gloss', {
            color: P.white,
            a: rowReveal * 0.85,
          });
        }
      }

      // Smooth bezier score beam from row -> right error plot
      const rowScoreT = clamp((tScoreJ * 1.35) - r * 0.09);
      const errAxX0 = 1365;
      const errAxX1 = 1790;
      const errX = mix(errAxX0, errAxX1, (KFOLD_ERRORS[r] - 0.06) / 0.14);
      const dotY = rowY + cellH * 0.5;

      if (tTrainK > 0.005) {
        g.line(
          [matX + 5 * cellW + 4 * gapX + 12, dotY, errAxX0 - 18, dotY],
          P.green,
          2.0,
          Math.max(tTrainK * 0.45, rowScoreT) * matrixA * 0.78,
          true,
          false,
          true,
        );
      }

      if (rowScoreT > 0.005) {
        drawGlowDot(g, errX, dotY, 8.5, P.green, {a: rowScoreT * matrixA, glow: 10, main: true});
        const onLeft = KFOLD_ERRORS[r] < KFOLD_MEAN;
        safeText(g, KFOLD_ERRORS[r].toFixed(2), onLeft ? errX - 18 : errX + 18, dotY, 22, 'number', {
          color: P.lightCyan,
          a: rowScoreT * matrixA * 0.92,
          align: onLeft ? 'right' : 'left',
        });
      }
    }

    // Right Error Axis frame
    const errAxX0 = 1365;
    const errAxX1 = 1790;
    const errYTop = matY;
    const errYBot = matY + 5 * cellH + 4 * gapY;
    const errA = matrixA * Math.max(tFolds5 * 0.45, tTrainK);
    if (errA > 0.005) {
      g.line([errAxX0, errYBot + 16, errAxX1 + 16, errYBot + 16], P.gloss, 2.2, errA, true, true);
      safeText(g, '0.08', mix(errAxX0, errAxX1, 0.02 / 0.14), errYBot + 42, 20, 'number', {color: P.gloss, a: errA * 0.85});
      safeText(g, '0.14', mix(errAxX0, errAxX1, 0.08 / 0.14), errYBot + 42, 20, 'number', {color: P.gloss, a: errA * 0.85});
      safeText(g, '0.20', mix(errAxX0, errAxX1, 0.14 / 0.14), errYBot + 42, 20, 'number', {color: P.gloss, a: errA * 0.85});
      safeText(g, 'Fold Error', (errAxX0 + errAxX1) * 0.5, errYTop - 26, 24, 'anchor', {
        color: P.green,
        a: errA * 0.94,
        weight: 700,
      });
    }

    // Average Error Gold Vertical Mean Line
    if (tAvg > 0.005) {
      const meanX = mix(errAxX0, errAxX1, (KFOLD_MEAN - 0.06) / 0.14);
      g.line([meanX, errYTop - 6, meanX, errYBot + 14], P.gold, 3.6, tAvg * matrixA, false, true, false, 14);
      g.tex(`\\bar{\\varepsilon}(M_i) = \\frac{1}{k}\\sum_{j=1}^k \\hat{\\varepsilon}_{S_j}`, 1565, 102, 30, 'formula', {
        color: P.gold,
        a: matrixA * clamp(tAvg * 1.4),
        write: tAvg,
        glow: 8,
      });
    }

    // Bottom zero-waste retrain highlight bar
    if (tRetrain > 0.005) {
      const barY = 776;
      g.gradRect([matX, barY, 5 * cellW + 4 * gapX, 54], P.gold, P.orange, {
        dir: 'x',
        line: P.gold,
        st: 2.2,
        a: tRetrain * matrixA * 0.9,
        glow: 12,
        main: true,
      });
      safeText(g, 'Retrain Winner on 100% S', matX + (5 * cellW + 4 * gapX) * 0.5, barY + 27, 25, 'anchor', {
        color: P.bg,
        a: tRetrain * matrixA * 0.98,
        weight: 700,
      });
    }
  }
}

// ===========================================================================
// s45 · s45_leave_one_out_cv (2457f)
// Left: 20x20 fine-grained Leave-One-Out matrix (cyan n-1 train, green diagonal singleton)
//       with a finite-duration golden scan beam sweeping cleanly across all 20 rounds.
// Right: LOO mean loss formula + twin trade-off gauges (Held-out 1/n vs Compute n x).
// ===========================================================================
function s45LeaveOneOutCv(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tExt = on(b, 'extreme', 42);
  const tLoocv = on(b, 'loocv', 44);
  const tRound = on(b, 'round', 44);
  const tAvg = on(b, 'average', 44);
  const tSliver = on(b, 'sliver', 46);
  const tSteep = on(b, 'steep', 46);
  const tUnbiased = on(b, 'unbiased', 44);

  // Top Header Formula (k = n)
  if (tExt > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{k = n} \\quad (n = ${LOO_N})`, 460, 96, 36, 'formula', {
      a: clamp(tExt * 1.4),
      write: tExt,
      glow: 8,
    });
  }
  if (tLoocv > 0.005) {
    safeText(g, 'Leave-One-Out CV', 845, 96, 32, 'anchor', {
      color: P.green,
      a: tLoocv * 0.96,
      weight: 700,
    });
  }

  // --- Left Hero: 20x20 Leave-One-Out Matrix (x = 135..1075, y = 165..785) ---
  const matX = 135;
  const matY = 165;
  const matW = 940;
  const matH = 620;
  const cellW = matW / LOO_N;
  const cellH = matH / LOO_N;

  // Scan progress sweeps cleanly from 0 -> 1 over frames [798..1520], then parks at 1.0 (0 shimmer!)
  const scanProg = ease((b.frame - 798) / 722);
  const activeFloat = scanProg * (LOO_N - 1);
  const scanVisible = onAt(b, 798, 28) * (1 - onAt(b, 1520, 40));

  for (let r = 0; r < LOO_N; r++) {
    const ry = matY + r * cellH;
    const isScanned = scanProg > 0.001 && r <= Math.floor(activeFloat + 0.001);
    const dist = Math.abs(r - activeFloat);
    const nearBeam = scanVisible * clamp(1 - dist * 0.55);

    // Draw contiguous cyan train strips left & right of diagonal cell for crispness & speed
    const diagX = matX + r * cellW;
    const trainAlpha = intro * mix(0.42, 0.68, isScanned ? 1 : 0) + nearBeam * 0.24;

    if (r > 0) {
      g.data([matX, ry + 2, r * cellW - 2, cellH - 4], P.cyan, clamp(trainAlpha));
    }
    if (r < LOO_N - 1) {
      const rx = diagX + cellW + 2;
      g.data([rx, ry + 2, (LOO_N - 1 - r) * cellW - 2, cellH - 4], P.cyan, clamp(trainAlpha));
    }

    // Single held-out green point on the diagonal (r, r)
    const diagGlow = nearBeam > 0.2 ? 14 : isScanned ? 8 : 4;
    g.gradRect([diagX + 1, ry + 1, cellW - 2, cellH - 2], P.green, P.lightCyan, {
      dir: 'x',
      line: nearBeam > 0.3 ? P.gold : P.green,
      st: nearBeam > 0.3 ? 2.4 : 1.5,
      a: intro * mix(0.75, 1.0, Math.max(isScanned ? 0.85 : 0, nearBeam)),
      glow: diagGlow,
      main: true,
    });
  }

  // Sweeping horizontal golden scan beam (vanishes smoothly after row 20 completes)
  if (scanVisible > 0.005) {
    const beamY = matY + (activeFloat + 0.5) * cellH;
    g.line([matX - 18, beamY, matX + matW + 18, beamY], P.gold, 3.0, scanVisible * 0.92, false, false, false, 12);
    drawRing(g, matX + (activeFloat + 0.5) * cellW, beamY, 16, P.gold, {st: 2.6, a: scanVisible, glow: 12});
  }

  // Matrix axis annotations
  g.tex(`\\textcolor{${P.cyan}}{n - 1 \\text{ train}} \\quad + \\quad \\textcolor{${P.green}}{1 \\text{ test}}`, 605, 825, 28, 'formula', {
    a: Math.max(intro * 0.65, tRound) * 0.96,
  });

  // --- Right Stage: 20 Loss Ticks + Mean Readout + Trade-off Gauges (x = 1175..1825) ---
  const distX0 = 1200;
  const distX1 = 1795;
  const distY = 338;

  // Mean loss formula (clean separation above distribution strip)
  if (tAvg > 0.005) {
    g.tex(`\\bar{\\varepsilon}_{\\mathrm{LOO}} = \\frac{1}{n}\\sum_{j=1}^n \\ell_j`, 1495, 148, 32, 'formula', {
      color: P.gold,
      a: clamp(tAvg * 1.4),
      write: tAvg,
      glow: 8,
    });
  }

  // Horizontal loss distribution strip showing all n=20 validation losses
  const stripA = Math.max(intro * 0.4, tRound);
  g.line([distX0, distY, distX1, distY], P.gloss, 2.2, stripA * 0.85, true, true);
  safeText(g, '0.05', distX0, distY + 34, 20, 'number', {color: P.gloss, a: stripA * 0.8});
  safeText(g, '0.20', distX1, distY + 34, 20, 'number', {color: P.gloss, a: stripA * 0.8});

  for (let j = 0; j < LOO_N; j++) {
    const ptReveal = clamp(scanProg * LOO_N - j);
    if (ptReveal <= 0.01) continue;
    const lx = mix(distX0, distX1, (LOO_LOSSES[j] - 0.05) / 0.16);
    const ly = distY - 22 - (j % 3) * 14;
    drawGlowDot(g, lx, ly, 5.5, P.green, {a: ptReveal * 0.92, glow: 6});
  }

  if (tAvg > 0.005) {
    const mx = mix(distX0, distX1, (LOO_MEAN - 0.05) / 0.16);
    g.line([mx, distY - 72, mx, distY + 14], P.gold, 3.4, tAvg, false, true, false, 12);
    safeText(g, LOO_MEAN.toFixed(3), mx, distY + 38, 23, 'number', {
      color: P.gold,
      a: tAvg * 0.98,
      weight: 700,
    });
  }

  // Twin Trade-Off Gauges (Held-out sliver 1/n vs Compute fits n x)
  const gX = 1200;
  const gMaxW = 560;

  if (tSliver > 0.005) {
    const y1 = 468;
    safeText(g, 'Held-Out Sliver', gX, y1 - 30, 24, 'anchor', {color: P.green, a: tSliver * 0.95, align: 'left', weight: 700});
    g.line([gX, y1 + 42, gX + gMaxW, y1 + 42], P.axis, 1.4, tSliver * 0.5);
    g.gradRect([gX, y1, Math.max(8, gMaxW * (1 / LOO_N) * tSliver), 38], P.green, P.lightCyan, {
      dir: 'x',
      line: P.green,
      st: 2.0,
      a: tSliver * 0.96,
      glow: 10,
      main: true,
    });
    g.tex(`\\textcolor{${P.green}}{\\frac{1}{n}} = 5\\%`, gX + gMaxW * 0.05 + 78, y1 + 19, 28, 'formula', {
      a: tSliver * 0.96,
    });
  }

  if (tSteep > 0.005) {
    const y2 = 608;
    safeText(g, 'Training Fits', gX, y2 - 30, 24, 'anchor', {color: P.coral, a: tSteep * 0.95, align: 'left', weight: 700});
    g.line([gX, y2 + 42, gX + gMaxW, y2 + 42], P.axis, 1.4, tSteep * 0.5);
    g.gradRect([gX, y2, Math.max(8, gMaxW * 0.92 * tSteep), 38], P.orange, P.coral, {
      dir: 'x',
      line: P.coral,
      st: 2.2,
      a: tSteep * 0.94,
      glow: 12,
      main: true,
    });
    g.tex(`\\textcolor{${P.coral}}{n\\times}`, gX + gMaxW * 0.92 + 34, y2 + 19, 30, 'formula', {
      a: tSteep * 0.96,
    });
  }

  if (tUnbiased > 0.005) {
    g.line([gX, 718, gX + gMaxW, 718], P.gold, 1.8, tUnbiased * 0.55, false, false, true);
    safeText(g, 'Unbiased Algorithm Eval', gX + gMaxW * 0.5, 762, 26, 'anchor', {
      color: P.gold,
      a: tUnbiased * 0.96,
      weight: 700,
    });
  }
}

// ===========================================================================
// s46 · s46_why_not_pick_on_train_question (2101f + 180f Q#4 HOLD)
// CRITICAL: Keep (960, 831) r=34 100% spotless black velvet! All marks y <= 750!
// Monotonically falling Train Error bars (k = 1..10 -> 0.00) with golden pointer
// hovering over k = 10 (Train = 0.00). Hands off seamlessly to s47!
// ===========================================================================
function s46WhyNotPickOnTrainQuestion(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tFamily = on(b, 'family', 42);
  const tPoly = on(b, 'poly', 46);
  const tFocus = on(b, 'focus', 44);
  const tWhy = on(b, 'whyNot', 56);
  const tSmall = on(b, 'smallest', 40);

  // Top Header Formula (y = 92)
  if (tFamily > 0.005) {
    g.tex(`M_1, \\dots, M_d \\quad (\\textcolor{${P.cyan}}{k = 1 \\dots 10}, \\;\\; \\textcolor{${P.lightCyan}}{\\rho \\to 0})`, 960, 94, 34, 'formula', {
      a: clamp(tFamily * 1.4),
      write: tFamily,
      glow: 6,
    });
  }

  // Centered Hero Axes (strictly y0 = 678, bottom ticks at 708 <= 745 -> spotless clearance around (960, 831)!)
  const ax = createAxes2D({
    x0: 245,
    x1: 1685,
    y0: 678,
    y1: 205,
    xRange: [0.4, 10.6],
    yRange: [0, 0.72],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.92,
    xTicks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    yTicks: [0, 0.2, 0.4, 0.6],
    xFmt: (v) => String(v),
    yFmt: (v) => v.toFixed(1),
    gridAlpha: 0.14,
    main: true,
  });

  // Axis labels (strictly y <= 742)
  g.tex(`\\hat{\\varepsilon}_{S}(h_i)`, 172, 198, 30, 'formula', {color: P.cyan, a: intro * 0.94});
  safeText(g, 'Model Complexity', 1685, 738, 22, 'gloss', {
    color: P.gloss,
    a: intro * 0.9,
    align: 'right',
  });

  // 10 monotonically descending cyan Training Error bars
  const barW = 78;
  const curvePts: Point[] = [];
  COMPLEXITY_BARS.forEach((item, idx) => {
    const barGrow = Math.max(intro * 0.55, clamp(tPoly * 1.35 - idx * 0.06));
    const sx = ax.px(item.deg);
    const val = item.trainErr * barGrow;
    const topY = ax.py(val);
    const bh = Math.max(4, ax.y0 - topY);
    const isRightmost = idx === COMPLEXITY_BARS.length - 1;

    curvePts.push([sx, topY]);

    if (bh > 5) {
      g.gradRect([sx - barW * 0.5, topY, barW, bh], P.blue, P.cyan, {
        dir: 'y',
        line: P.cyan,
        st: 1.8,
        a: intro * mix(0.84, 0.46, isRightmost ? 0 : tWhy * 0.55),
        glow: 6,
        main: true,
      });
    } else {
      // Zero-loss floor gleam at k = 10
      g.line([sx - barW * 0.5, ax.y0 - 2, sx + barW * 0.5, ax.y0 - 2], P.gold, 4.2, intro * Math.max(0.5, tWhy), false, true, false, 14);
    }

    if (tFocus > 0.005 && (idx === 0 || idx === 2 || idx === 5 || idx === 9)) {
      safeText(g, item.trainErr.toFixed(2), sx, isRightmost ? ax.y0 - 44 : Math.min(ax.y0 - 24, topY - 22), 21, 'number', {
        color: isRightmost ? P.gold : P.lightCyan,
        a: tFocus * 0.92,
        weight: isRightmost ? 700 : 400,
      });
    }
  });

  // Smooth cyan envelope connecting bar tops
  g.path(curvePts, P.lightCyan, 3.0, intro * 0.88, true, false, 10);

  // Golden Selector Pointer gliding across bars and hovering over k = 10 (Train = 0.00)
  if (tWhy > 0.005) {
    const ptrDeg = mix(3.0, 10.0, tWhy);
    const ptrX = ax.px(ptrDeg);
    const ptrYTop = 408;
    const ptrYTip = 568;

    g.line([ptrX, ptrYTop, ptrX, ptrYTip], P.gold, 4.2, tWhy * 0.98, true, true, false, 16);
    drawRing(g, ptrX, ax.y0 - 4, 24, P.gold, {st: 3.0, a: tSmall * 0.96, glow: 14});
    safeText(g, '?', ptrX, ptrYTop - 42, 54, 'question', {
      color: P.gold,
      a: tWhy * 0.98,
      weight: 700,
    });
  }

  if (tSmall > 0.005) {
    g.tex(`\\text{Pick } \\arg\\min_i \\, \\textcolor{${P.cyan}}{\\hat{\\varepsilon}_S(h_i)} = \\textcolor{${P.gold}}{0} \\;?`, 1255, 295, 34, 'formula', {
      a: clamp(tSmall * 1.4),
      write: tSmall,
      glow: 10,
    });
  }
}

// ===========================================================================
// s47 · s47_compute_bottleneck_and_hyperband (2503f)
// Left Half: Direct reveal of s46 trap -> k=10 zero training error explodes into coral Test Error!
// Right Half: Modern compute wall -> 8 parallel GPU tracks x 2 Days = 16 Compute-Days,
//             sliced early by a cyan shear line introducing Successive Halving & Hyperband.
// ===========================================================================
function s47ComputeBottleneckAndHyperband(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tRew = on(b, 'rewards', 42);
  const tMem = on(b, 'memorize', 44);
  const tHighVar = on(b, 'highVar', 56);
  const tWall = on(b, 'wall', 48);
  const tFocus = on(b, 'focus', 48);
  const tEight = on(b, 'eight', 48);
  const tSixteen = on(b, 'sixteen', 44);
  const tSolve = on(b, 'solve', 50);
  const tHalv = on(b, 'halving', 48);

  // Subtle vertical divider between Left (Statistical Trap) and Right (Compute Wall)
  if (tWall > 0.005) {
    g.line([868, 125, 868, 825], P.axis, 1.5, tWall * 0.45, false, false, true);
  }

  // --- Left Half: Statistical Trap Reveal (x = 120..815, y = 175..755) ---
  const leftAx = createAxes2D({
    x0: 138,
    x1: 810,
    y0: 745,
    y1: 215,
    xRange: [0.4, 10.6],
    yRange: [0, 1.05],
  });
  drawAxes2D(g, leftAx, {
    a: intro * 0.92,
    xTicks: [1, 3, 5, 7, 10],
    yTicks: [0, 0.5, 1.0],
    xFmt: (v) => String(v),
    yFmt: (v) => v.toFixed(1),
    gridAlpha: 0.12,
    main: true,
  });

  safeText(g, 'Statistical Trap', 474, 105, 30, 'anchor', {
    color: P.coral,
    a: Math.max(intro * 0.7, tHighVar) * 0.96,
    weight: 700,
  });
  safeText(g, 'Complexity k', 810, 804, 21, 'gloss', {color: P.gloss, a: intro * 0.88, align: 'right'});

  const trainCurve: Point[] = [];
  const testCurve: Point[] = [];
  const bw = 24;

  COMPLEXITY_BARS.forEach((item, idx) => {
    const sx = leftAx.px(item.deg);
    const trTop = leftAx.py(item.trainErr);
    const teVal = item.testErr * tHighVar;
    const teTop = leftAx.py(teVal);
    trainCurve.push([sx - bw * 0.45, trTop]);
    testCurve.push([sx + bw * 0.45, teTop]);

    // Cyan Train bar (left of pair)
    const trH = Math.max(3, leftAx.y0 - trTop);
    if (trH > 4) {
      g.gradRect([sx - bw, trTop, bw - 2, trH], P.blue, P.cyan, {
        dir: 'y',
        line: P.cyan,
        st: 1.2,
        a: intro * 0.84,
        main: true,
      });
    } else {
      g.line([sx - bw, leftAx.y0 - 2, sx - 2, leftAx.y0 - 2], P.cyan, 3.6, intro * Math.max(0.7, tMem), false, false, false, 10);
    }

    // Coral Test Error bar (right of pair, rises dramatically on tHighVar!)
    if (tHighVar > 0.01) {
      const teH = Math.max(4, leftAx.y0 - teTop);
      const isOpt = idx === 2; // k = 3 optimal test error
      const isTrap = idx === 9; // k = 10 memorized noise!
      g.gradRect([sx + 2, teTop, bw - 2, teH], isOpt ? P.green : P.orange, isOpt ? P.lightCyan : P.coral, {
        dir: 'y',
        line: isOpt ? P.green : P.coral,
        st: isTrap ? 2.4 : 1.4,
        a: tHighVar * (isTrap ? 0.98 : isOpt ? 0.94 : 0.82),
        glow: isTrap ? 16 : isOpt ? 10 : 4,
        main: true,
      });
    }
  });

  g.path(trainCurve, P.cyan, 2.6, intro * 0.85, false, false, 6);
  if (tHighVar > 0.02) {
    g.path(testCurve, P.coral, 3.0, tHighVar * 0.92, true, false, 10);
    safeText(g, 'Train Error', 355, 222, 24, 'anchor', {color: P.cyan, a: Math.max(tRew, tMem) * 0.96, weight: 700});
    safeText(g, 'Test Error', 645, 222, 24, 'anchor', {color: P.coral, a: tHighVar * 0.96, weight: 700});
    // Green optimal ring at k = 3
    drawRing(g, leftAx.px(3) + bw * 0.45, leftAx.py(0.21), 13, P.green, {st: 2.6, a: tHighVar * 0.94, glow: 8});
  }

  // --- Right Half: Compute Wall (8 Configs x 2 Days = 16 Compute-Days) + Cyan Shear Line ---
  if (tWall > 0.005) {
    safeText(g, 'Compute Wall', 1365, 105, 30, 'anchor', {
      color: P.gold,
      a: tWall * 0.96,
      weight: 700,
    });

    const trackX = 975;
    const trackW = 735;
    const trackY0 = 205;
    const rowStep = 64;
    const barH = 38;
    const shearX = trackX + trackW * 0.28; // early cut at 28%

    HALVING_CONFIGS.forEach((cfg, idx) => {
      const ry = trackY0 + idx * rowStep;
      const rowReveal = idx === 0 ? Math.max(tWall * 0.5, tFocus) : clamp(tEight * 1.65 - idx * 0.07);
      if (rowReveal <= 0.005) return;

      safeText(g, cfg.id, trackX - 28, ry + barH * 0.5, 24, 'anchor', {
        color: P.gloss,
        a: rowReveal * 0.94,
        align: 'right',
        weight: 700,
      });

      const fullRunW = trackW * rowReveal;
      const isWeak = !cfg.surviveR1;
      const headW = Math.min(fullRunW, shearX - trackX);
      const tailW = Math.max(0, fullRunW - headW);
      const [cyanA, coralFlareA] = crossfade(tSixteen);
      const [preHalvA, greenWinA] = crossfade(tHalv);

      // Always keep head & tail geometry continuous so early-cut dim has ZERO hard switch!
      if (isWeak) {
        const tailAlpha = rowReveal * mix(0.9, 0.14, tSolve);
        // Head segment (0..28%): cyan -> coral flare -> stays cyan after shear
        const headCoral = coralFlareA * (1 - tSolve);
        const headCyan = 1 - headCoral;
        if (headCyan > 0.005) {
          g.gradRect([trackX, ry, Math.max(4, headW), barH], P.blue, P.cyan, {
            dir: 'x',
            line: P.cyan,
            st: 1.6,
            a: rowReveal * headCyan * 0.9,
            main: true,
          });
        }
        if (headCoral > 0.005) {
          g.gradRect([trackX, ry, Math.max(4, headW), barH], P.orange, P.coral, {
            dir: 'x',
            line: P.coral,
            st: 1.6,
            a: rowReveal * headCoral * 0.9,
            glow: 6,
            main: true,
          });
        }
        // Tail segment (28%..100%): smoothly dims away once shear line cuts!
        if (tailW > 2) {
          if (cyanA > 0.005) {
            g.gradRect([shearX, ry, tailW, barH], P.blue, P.cyan, {
              dir: 'x',
              line: P.cyan,
              st: 1.4,
              a: tailAlpha * cyanA,
              main: true,
            });
          }
          if (coralFlareA > 0.005) {
            g.gradRect([shearX, ry, tailW, barH], P.orange, P.coral, {
              dir: 'x',
              line: P.coral,
              st: 1.4,
              a: tailAlpha * coralFlareA,
              glow: 6 * (1 - tSolve),
              main: true,
            });
          }
        }
      } else {
        // Surviving configs (A, C, E, G): smooth crossfade cyan -> coral flare -> green survivor
        const baseCyanA = cyanA * preHalvA;
        const midCoralA = coralFlareA * preHalvA;
        if (baseCyanA > 0.005) {
          g.gradRect([trackX, ry, Math.max(4, fullRunW), barH], P.blue, P.cyan, {
            dir: 'x',
            line: P.cyan,
            st: 1.8,
            a: rowReveal * baseCyanA * 0.9,
            main: true,
          });
        }
        if (midCoralA > 0.005) {
          g.gradRect([trackX, ry, Math.max(4, fullRunW), barH], P.orange, P.coral, {
            dir: 'x',
            line: P.coral,
            st: 1.8,
            a: rowReveal * midCoralA * 0.92,
            glow: 8,
            main: true,
          });
        }
        if (greenWinA > 0.005) {
          g.gradRect([trackX, ry, Math.max(4, fullRunW), barH], P.green, P.lightCyan, {
            dir: 'x',
            line: P.green,
            st: 2.0,
            a: rowReveal * greenWinA * 0.94,
            glow: 10,
            main: true,
          });
        }
      }

      if (idx === 0 && tFocus > 0.25) {
        safeText(g, '2 Days', trackX + trackW + 18, ry + barH * 0.5, 22, 'number', {
          color: P.gold,
          a: tFocus * 0.94,
          align: 'left',
          weight: 700,
        });
      }
    });

    // 8 x 2 = 16 Compute-Days readout
    if (tSixteen > 0.005) {
      g.tex(`8 \\times 2\\text{ days} = \\textcolor{${P.coral}}{16\\text{ compute-days}}`, 1345, 762, 30, 'formula', {
        a: clamp(tSixteen * 1.4) * mix(1, 0.42, tHalv),
        write: tSixteen,
        glow: 8,
      });
    }

    // Cyan Early-Termination Shear Line + Successive Halving / Hyperband reveal
    if (tSolve > 0.005) {
      const cutY0 = trackY0 - 22;
      const cutY1 = trackY0 + 8 * rowStep - 10;
      g.line([shearX, cutY0, shearX, mix(cutY0, cutY1, tSolve)], P.cyan, 4.0, tSolve, false, true, false, 16);
      safeText(g, 'Early Cut', shearX, cutY0 - 22, 23, 'anchor', {
        color: P.cyan,
        a: tSolve * 0.96,
        weight: 700,
      });
    }

    if (tHalv > 0.005) {
      safeText(g, 'Successive Halving  &  Hyperband', 1355, 824, 28, 'anchor', {
        color: P.gold,
        a: tHalv * 0.98,
        weight: 700,
      });
    }
  }
}

// ===========================================================================
// s48 · s48_successive_halving_tournament (2055f)
// Chris Re's classic 8-config tournament (A..H):
//   Round 1: 8 tracks x 1x budget -> score on dev -> eliminate worst half (B, D, F, H)
//   Round 2: 4 survivors (A, C, E, G) extend 2x budget -> equal-area proof 8 x 1 = 4 x 2!
// ===========================================================================
function s48SuccessiveHalvingTournament(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tEight = on(b, 'eight', 42);
  const tRho = on(b, 'rho', 40);
  const tR1 = on(b, 'round1', 56);
  const tScore = on(b, 'scoreDev', 42);
  const tElim = on(b, 'elim', 44);
  const tDrop = on(b, 'drop', 44);
  const tR2 = on(b, 'round2', 64);
  const tEqual = on(b, 'equal', 44);
  const tExp = on(b, 'exp', 40);

  const trackX0 = 265;
  const r1W = 390; // 1x budget width
  const r2W = 780; // 2x budget width (exact double!)
  const r1X1 = trackX0 + r1W;
  const r2X1 = r1X1 + r2W;
  const topY = 148;
  const rowStep = 64;
  const barH = 38;

  // Round zone headers & vertical checkpoint dividers
  safeText(g, 'Round 1  (1x)', trackX0 + r1W * 0.5, 96, 26, 'anchor', {
    color: P.cyan,
    a: Math.max(intro * 0.55, tR1) * 0.96,
    weight: 700,
  });
  g.line([r1X1, topY - 22, r1X1, topY + 8 * rowStep - 12], P.gold, 2.2, Math.max(intro * 0.35, tScore) * 0.85, false, false, true);

  if (tR2 > 0.005) {
    safeText(g, 'Round 2  (2x Budget)', r1X1 + r2W * 0.5, 96, 26, 'anchor', {
      color: P.green,
      a: tR2 * 0.98,
      weight: 700,
    });
    g.line([r2X1, topY - 22, r2X1, topY + 8 * rowStep - 12], P.green, 2.0, tR2 * 0.65, false, false, true);
  }

  // 8 horizontal tracks A..H
  HALVING_CONFIGS.forEach((cfg, idx) => {
    const ry = topY + idx * rowStep;
    const rowA = Math.max(intro * 0.55, clamp(tEight * 1.4 - idx * 0.06));
    const surv = cfg.surviveR1;
    const elimDim = surv ? 1 : mix(1, 0.28, Math.max(tElim * 0.65, tDrop));

    // Left config ID + rho_i
    safeText(g, cfg.id, trackX0 - 95, ry + barH * 0.5, 27, 'anchor', {
      color: surv && tElim > 0.4 ? P.green : P.white,
      a: rowA * elimDim,
      weight: 700,
    });
    if (tRho > 0.005) {
      g.tex(`\\rho_${cfg.idx}`, trackX0 - 42, ry + barH * 0.5, 23, 'formula', {
        color: P.gloss,
        a: tRho * elimDim * 0.88,
      });
    }

    // Subtle track baseline spanning Round 1 + Round 2 tournament lane
    g.line([trackX0, ry + barH * 0.5, r2X1, ry + barH * 0.5], P.axis, 1.2, rowA * 0.32, false, true);

    // Round 1 bar (crossfade cyan -> green for survivors, cyan -> muted coral for eliminated)
    const curR1W = Math.max(6, r1W * Math.max(intro * 0.14, tR1));
    const [baseA, postA] = crossfade(tElim);
    if (baseA > 0.005) {
      g.gradRect([trackX0, ry, curR1W, barH], P.blue, P.cyan, {
        dir: 'x',
        line: P.cyan,
        st: 1.6,
        a: rowA * baseA * 0.9,
        main: true,
      });
    }
    if (postA > 0.005) {
      if (surv) {
        g.gradRect([trackX0, ry, curR1W, barH], P.green, P.lightCyan, {
          dir: 'x',
          line: P.green,
          st: 2.0,
          a: rowA * postA * 0.95,
          glow: 8,
          main: true,
        });
      } else {
        g.gradRect([trackX0, ry, curR1W, barH], P.axis, P.coral, {
          dir: 'x',
          line: P.coral,
          st: 1.2,
          a: rowA * postA * elimDim * 0.85,
          main: true,
        });
      }
    }

    // Dev loss readout at Round 1 checkpoint
    if (tScore > 0.005) {
      const scoreFade = surv ? mix(1, 0.25, tR2) : elimDim;
      if (scoreFade > 0.02) {
        safeText(g, cfg.r1Loss.toFixed(2), r1X1 + 22, ry + barH * 0.5, 22, 'number', {
          color: surv ? P.green : P.coral,
          a: tScore * scoreFade * 0.95,
          align: 'left',
          weight: surv ? 700 : 400,
        });
      }
    }

    // Stop cross for eliminated configs B, D, F, H
    if (!surv && tDrop > 0.005) {
      drawCross(g, r1X1 + 98, ry + barH * 0.5, 11, P.coral, {st: 2.8, a: tDrop * 0.88, glow: 6});
    }

    // Round 2 bar (2x budget!) for survivors A, C, E, G
    if (surv && tR2 > 0.005) {
      const curR2W = Math.max(4, r2W * tR2);
      g.gradRect([r1X1, ry, curR2W, barH], P.green, P.gold, {
        dir: 'x',
        line: P.gold,
        st: 2.2,
        a: tR2 * 0.94,
        glow: 10,
        main: true,
      });
      if (tR2 > 0.85) {
        safeText(g, '3x total', r2X1 + 22, ry + barH * 0.5, 22, 'number', {
          color: P.gold,
          a: ease((tR2 - 0.85) / 0.15) * 0.94,
          align: 'left',
        });
      }
    }
  });

  // --- Bottom Equal-Compute Area Comparison: 8 x 1 = 4 x 2 ---
  if (tEqual > 0.005) {
    const eqY = 708;
    // Block 1: 8 tall x 1 wide
    g.gradRect([295, eqY, 96, 128], P.blue, P.cyan, {
      dir: 'y',
      line: P.cyan,
      st: 2.0,
      a: tEqual * 0.9,
      main: true,
    });
    for (let k = 1; k < 8; k++) {
      g.line([295, eqY + k * 16, 391, eqY + k * 16], P.bg, 1.2, tEqual * 0.7);
    }
    safeText(g, '8 x 1', 343, eqY + 148, 22, 'number', {color: P.cyan, a: tEqual * 0.95});

    g.tex(`=`, 465, eqY + 64, 40, 'formula', {color: P.white, a: tEqual});

    // Block 2: 4 tall x 2 wide (exact equal area!)
    g.gradRect([535, eqY + 32, 192, 64], P.green, P.gold, {
      dir: 'x',
      line: P.gold,
      st: 2.0,
      a: tEqual * 0.92,
      glow: 8,
      main: true,
    });
    for (let k = 1; k < 4; k++) {
      g.line([535, eqY + 32 + k * 16, 727, eqY + 32 + k * 16], P.bg, 1.2, tEqual * 0.7);
    }
    g.line([631, eqY + 32, 631, eqY + 96], P.bg, 1.2, tEqual * 0.7);
    safeText(g, '4 x 2', 631, eqY + 148, 22, 'number', {color: P.gold, a: tEqual * 0.95});

    // Exact mathematical conservation formula
    g.tex(`\\textcolor{${P.cyan}}{8 \\times 1} \\;=\\; \\textcolor{${P.green}}{4 \\times 2} \\;=\\; \\textcolor{${P.gold}}{\\text{Equal Round Compute}}`, 1245, eqY + 52, 32, 'formula', {
      a: clamp(tEqual * 1.4),
      write: tEqual,
      glow: 8,
    });

    if (tExp > 0.005) {
      safeText(g, '2x Budget per Round', 1245, eqY + 106, 25, 'anchor', {
        color: P.gold,
        a: tExp * 0.96,
        weight: 700,
      });
    }
  }
}

// ===========================================================================
// s49 · s49_continuing_runs_and_compute_budget (2454f)
// Left-Center: Monotonic validation loss curves resuming from saved checkpoints (0 -> 1u -> 3u -> 7u),
//              highlighting 3x compute on A vs B, eliminating E/G at 3u, crowning Winner A at 7u!
// Right: Exact compute-share donut ring (24u total -> A:7u, C:7u, E/G:6u, B/D/F/H:4u).
// ===========================================================================
function s49ContinuingRunsAndComputeBudget(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tCont = on(b, 'continue', 58);
  const tMono = on(b, 'mono', 44);
  const tThreeX = on(b, 'threeX', 42);
  const tAcWin = on(b, 'acWin', 44);
  const tEgDrop = on(b, 'egDrop', 44);
  const tR3 = on(b, 'round3', 64);
  const tWinA = on(b, 'winnerA', 48);
  const tShare = on(b, 'share', 54);

  // --- Left-Center Continuous Loss Curve Plot (x = 135..1210, y = 165..745) ---
  const ax = createAxes2D({
    x0: 145,
    x1: 1195,
    y0: 740,
    y1: 165,
    xRange: [0, 7.2],
    yRange: [0, 0.95],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.92,
    xTicks: [0, 1, 3, 7],
    yTicks: [0.2, 0.4, 0.6, 0.8],
    xFmt: (v) => (v === 0 ? '0' : `${v}u`),
    yFmt: (v) => v.toFixed(1),
    gridAlpha: 0.12,
    main: true,
  });

  safeText(g, 'Val Loss', 145, 118, 25, 'anchor', {color: P.lightCyan, a: intro * 0.94, weight: 700});
  safeText(g, 'Cumulative Compute', 1195, 796, 22, 'gloss', {color: P.gloss, a: intro * 0.9, align: 'right'});

  // Vertical checkpoint lines at x = 1u (R1), x = 3u (R2), x = 7u (R3)
  const x1u = ax.px(1);
  const x3u = ax.px(3);
  const x7u = ax.px(7);
  g.line([x1u, ax.y1, x1u, ax.y0], P.cyan, 1.8, intro * 0.6, false, false, true);
  g.line([x3u, ax.y1, x3u, ax.y0], P.green, 1.8, tCont * 0.65, false, false, true);
  g.line([x7u, ax.y1, x7u, ax.y0], P.gold, 2.0, tR3 * 0.72, false, false, true);

  safeText(g, 'R1', x1u, ax.y1 - 24, 22, 'anchor', {color: P.cyan, a: intro * 0.88, weight: 700});
  if (tCont > 0.05) {
    safeText(g, 'R2', x3u, ax.y1 - 24, 22, 'anchor', {color: P.green, a: tCont * 0.92, weight: 700});
  }
  if (tR3 > 0.05) {
    safeText(g, 'R3', x7u, ax.y1 - 24, 22, 'anchor', {color: P.gold, a: tR3 * 0.95, weight: 700});
  }

  // Smoothly animated monotonic curves (zero restart!)
  HALVING_CONFIGS.forEach((cfg) => {
    let maxPlotStep = 1.0 * Math.max(intro, 0.2);
    if (cfg.surviveR1) {
      maxPlotStep = mix(1.0, 3.0, tCont);
    }
    if (cfg.surviveR2) {
      maxPlotStep = mix(maxPlotStep, 7.0, tR3);
    }

    const pts: Point[] = [];
    const steps = Math.max(12, Math.round(maxPlotStep * 14));
    for (let k = 0; k <= steps; k++) {
      const s = (k / steps) * maxPlotStep;
      pts.push([ax.px(s), ax.py(evalConfigLoss(cfg, s))]);
    }

    // Color & prominence hierarchy
    let col: string = P.axis;
    let alpha = intro * 0.45;
    let st = 2.0;
    let gl = 0;

    if (cfg.winner) {
      col = tWinA > 0.4 ? P.gold : P.green;
      alpha = intro * 0.98;
      st = mix(3.2, 4.4, tWinA);
      gl = mix(8, 18, tWinA);
    } else if (cfg.surviveR2) {
      col = P.cyan;
      alpha = intro * mix(0.9, 0.76, tWinA);
      st = 3.0;
      gl = 8;
    } else if (cfg.surviveR1) {
      col = P.blue;
      alpha = intro * mix(0.84, 0.34, tEgDrop);
      st = 2.4;
      gl = mix(6, 0, tEgDrop);
    } else {
      col = cfg.id === 'B' && tThreeX > 0.2 ? P.coral : P.axis;
      alpha = intro * (cfg.id === 'B' ? mix(0.45, 0.85, tThreeX * (1 - tR3)) : 0.38);
      st = cfg.id === 'B' ? 2.4 : 1.8;
    }

    g.path(pts, col, st, alpha, cfg.surviveR1, false, gl);

    // Saved checkpoint rings at x = 1u (showing seamless continuation!)
    if (cfg.surviveR1 && tCont > 0.02) {
      drawRing(g, x1u, ax.py(cfg.r1Loss), 8, P.gold, {st: 2.2, a: tCont * mix(0.95, 0.45, tR3), glow: 8});
    }
    if (cfg.surviveR2 && tR3 > 0.02) {
      drawRing(g, x3u, ax.py(cfg.r2Loss), 8, P.gold, {st: 2.2, a: tR3 * 0.85, glow: 8});
    }

    // Terminal dots & clean labels (spaced cleanly with zero collision)
    const endX = ax.px(maxPlotStep);
    const endY = ax.py(evalConfigLoss(cfg, maxPlotStep));
    if (cfg.id === 'B' && tThreeX > 0.05) {
      drawGlowDot(g, x1u, ax.py(cfg.r1Loss), 6.5, P.coral, {a: tThreeX * 0.95, glow: 8});
      safeText(g, 'B (1u)', x1u + 16, ax.py(cfg.r1Loss) - 14, 21, 'anchor', {
        color: P.coral,
        a: tThreeX * (1 - tR3 * 0.4) * 0.95,
        align: 'left',
      });
    }
    if (cfg.id === 'E' && tEgDrop > 0.05) {
      drawCross(g, x3u, ax.py(cfg.r2Loss), 8, P.coral, {st: 2.4, a: tEgDrop * 0.85});
      safeText(g, 'E, G', x3u + 18, ax.py(cfg.r2Loss) - 20, 21, 'anchor', {
        color: P.gloss,
        a: tEgDrop * 0.88,
        align: 'left',
      });
    }
    if (cfg.id === 'G' && tEgDrop > 0.05) {
      drawCross(g, x3u, ax.py(cfg.r2Loss), 8, P.coral, {st: 2.4, a: tEgDrop * 0.85});
    }
    if (cfg.id === 'C' && tAcWin > 0.05) {
      drawGlowDot(g, endX, endY, 6.5, P.cyan, {a: tAcWin * 0.95, glow: 8});
      safeText(g, 'C', endX + 24, endY - 14, 24, 'anchor', {color: P.cyan, a: tAcWin * 0.96, align: 'left', weight: 700});
    }
    if (cfg.winner) {
      drawGlowDot(g, endX, endY, mix(6.5, 9.5, tWinA), tWinA > 0.4 ? P.gold : P.green, {a: intro, glow: 14});
      if (tWinA > 0.05) {
        drawRing(g, endX, endY, 18, P.gold, {st: 2.8, a: tWinA * 0.96, glow: 14});
        safeText(g, 'Winner A', endX + 26, endY + 4, 26, 'anchor', {
          color: P.gold,
          a: tWinA * 0.98,
          align: 'left',
          weight: 700,
        });
      }
    }
  });

  if (tMono > 0.005 && tWinA < 0.95) {
    safeText(g, 'Checkpoint Resume', 485, 225, 26, 'anchor', {
      color: P.gold,
      a: tMono * (1 - tWinA * 0.45) * 0.94,
      weight: 700,
    });
  }

  // 3x Compute Bracket comparing A (3u at end of R2) vs B (1u at end of R1)
  if (tThreeX > 0.005) {
    const brY = 816;
    const brA = tThreeX * mix(1, 0.55, tR3);
    g.line([ax.px(0), brY, x1u, brY], P.coral, 4.0, brA);
    g.line([ax.px(0), brY + 14, x3u, brY + 14], P.gold, 4.5, brA, false, false, false, 10);
    g.tex(`A = \\textcolor{${P.gold}}{3\\times} B \\;\\text{by R2}`, x3u + 125, brY + 4, 26, 'formula', {
      a: clamp(tThreeX * 1.4) * mix(1, 0.65, tR3),
      write: tThreeX,
    });
  }

  // --- Right Stage: Radial Compute-Share Donut Ring (cx = 1560, cy = 445, r = 165) ---
  // Exact total = 24u: Winner A = 7u (29.2%), C = 7u (29.2%), E+G = 6u (25.0%), B+D+F+H = 4u (16.7%)
  if (tShare > 0.005) {
    const dCx = 1565;
    const dCy = 415;
    const dR = 162;
    const startA = -Math.PI * 0.5;
    const shares: readonly {label: string; units: number; color: string}[] = [
      {label: 'Winner A: 7u', units: 7, color: P.gold},
      {label: 'Runner-up C: 7u', units: 7, color: P.cyan},
      {label: 'R2 Exits E,G: 6u', units: 6, color: P.blue},
      {label: 'R1 Exits: 4u', units: 4, color: P.axis},
    ];

    safeText(g, 'Compute Share', dCx, 156, 28, 'anchor', {
      color: P.white,
      a: tShare * 0.96,
      weight: 700,
    });

    let accAngle = startA;
    shares.forEach((seg, idx) => {
      const span = (seg.units / 24) * Math.PI * 2 * tShare;
      drawArcBand(g, dCx, dCy, dR, accAngle + 0.03, accAngle + Math.max(0.04, span - 0.03), seg.color, {
        st: 38,
        a: tShare * (idx === 0 ? 0.98 : 0.88),
        glow: idx === 0 ? 14 : 4,
        main: true,
      });
      accAngle += span;
    });

    // Center readout inside donut
    safeText(g, '58%', dCx, dCy - 12, 42, 'number', {color: P.gold, a: tShare * 0.98, weight: 700});
    safeText(g, 'to Top 2', dCx, dCy + 28, 22, 'gloss', {color: P.gloss, a: tShare * 0.92});

    // Clean legend list below donut (strictly y <= 795, zero boxes!)
    shares.forEach((seg, idx) => {
      const ly = 648 + idx * 38;
      drawGlowDot(g, 1425, ly, 7, seg.color, {a: tShare, glow: idx === 0 ? 8 : 3});
      safeText(g, seg.label, 1448, ly, 22, 'anchor', {
        color: idx === 0 ? P.gold : P.white,
        a: tShare * 0.94,
        align: 'left',
        weight: idx === 0 ? 700 : 400,
      });
    });
  }
}

// ===========================================================================
// s50 · s50_data_vs_compute_efficiency_map (2684f)
// Left-Center: 2D Decision Compass (Data Scarcity -> Abundance vs Compute Cheap -> Expensive)
//              anchoring k-Fold/LOOCV (Data Efficiency) & Successive Halving/Hyperband (Compute Efficiency).
// Right: Geometric Feature Whitening stage transforming a tilted anisotropic ellipse
//        smoothly into an isotropic unit circle -> bridging cleanly to Learning Theory!
// ===========================================================================
function s50DataVsComputeEfficiencyMap(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tHalves = on(b, 'halves', 44);
  const tKfold = on(b, 'kfold', 48);
  const tDataEff = on(b, 'dataEff', 44);
  const tHalv = on(b, 'halving', 48);
  const tCompEff = on(b, 'compEff', 44);
  const tSubtle = on(b, 'subtle', 46);
  const tScales = on(b, 'scales', 48);
  const tWhiten = on(b, 'whiten', 58);
  const tLoop = on(b, 'loop', 46);

  // --- Left-Center 2D Decision Compass (x = 155..1105, y = 165..745, ZERO boxes!) ---
  const cX0 = 155;
  const cX1 = 1105;
  const cY0 = 740;
  const cY1 = 165;
  const cMidX = (cX0 + cX1) * 0.5;
  const cMidY = (cY0 + cY1) * 0.5;

  // Main compass axes
  g.line([cX0, cY0, cX1 + 22, cY0], P.gloss, 2.8, intro * 0.92, true, true);
  g.line([cX0, cY0, cX0, cY1 - 22], P.gloss, 2.8, intro * 0.92, true, true);
  // Subtle quadrant crosshair
  g.line([cMidX, cY1 + 10, cMidX, cY0], P.axis, 1.4, intro * 0.45, false, false, true);
  g.line([cX0, cMidY, cX1, cMidY], P.axis, 1.4, intro * 0.45, false, false, true);

  // Axis captions (strictly y <= 795)
  safeText(g, 'Scarce Data', cX0 + 85, cY0 + 36, 23, 'gloss', {color: P.cyan, a: intro * 0.92});
  safeText(g, 'Abundant Data', cX1 - 95, cY0 + 36, 23, 'gloss', {color: P.gold, a: intro * 0.92});
  safeText(g, 'Expensive GPU', cX0 + 8, cY1 - 44, 23, 'gloss', {color: P.gold, a: intro * 0.92, align: 'left'});
  safeText(g, 'Cheap', cX0 - 20, cY0 - 22, 21, 'gloss', {color: P.cyan, a: intro * 0.85, align: 'right'});

  // Diagonal dashed complementarity frontier (subtle between the two halos)
  if (tHalves > 0.005) {
    g.line([560, 495, 695, 415], P.white, 2.0, tHalves * 0.42, false, false, true);
  }

  // Lower-Left Region: k-Fold / LOOCV (Data Efficiency, Cyan)
  if (tKfold > 0.005) {
    const q1x = 415;
    const q1y = 585;
    // Translucent luminous cyan halo polygon (no rectangular box!)
    drawEllipse(g, q1x, q1y, 185, 118, 0, P.cyan, {st: 2.4, a: tKfold * 0.72, dashed: true, glow: 10, main: true});
    // Miniature 4-fold diagonal icon inside region
    const mX = q1x - 76;
    const mY = q1y - 78;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        g.data([mX + c * 39, mY + r * 14, 34, 10], r === c ? P.green : P.cyan, tKfold * 0.88);
      }
    }
    safeText(g, 'k-Fold / LOOCV', q1x, q1y + 18, 28, 'anchor', {color: P.white, a: tKfold * 0.98, weight: 700});
    if (tDataEff > 0.005) {
      safeText(g, 'Data Efficiency', q1x, q1y + 56, 24, 'anchor', {color: P.cyan, a: tDataEff * 0.96, weight: 700});
    }
  }

  // Upper-Right Region: Successive Halving / Hyperband (Compute Efficiency, Gold)
  if (tHalv > 0.005) {
    const q2x = 855;
    const q2y = 320;
    drawEllipse(g, q2x, q2y, 200, 122, 0, P.gold, {st: 2.4, a: tHalv * 0.78, dashed: true, glow: 12, main: true});
    // Miniature tournament halving bars inside region
    const bX = q2x - 86;
    const bY = q2y - 78;
    const lens = [172, 42, 172, 42, 92, 42];
    lens.forEach((len, idx) => {
      const col = idx === 0 ? P.gold : idx === 2 ? P.green : idx === 4 ? P.cyan : P.axis;
      g.data([bX, bY + idx * 10, len, 6], col, tHalv * 0.9);
    });
    safeText(g, 'Hyperband', q2x, q2y + 18, 28, 'anchor', {color: P.white, a: tHalv * 0.98, weight: 700});
    if (tCompEff > 0.005) {
      safeText(g, 'Compute Efficiency', q2x, q2y + 56, 24, 'anchor', {color: P.gold, a: tCompEff * 0.96, weight: 700});
    }
  }

  // --- Right Stage: Feature Scaling & Data Whitening Geometry (x = 1235..1835, y = 175..785) ---
  if (tSubtle > 0.005) {
    g.line([1195, 130, 1195, 795], P.axis, 1.4, tSubtle * 0.42, false, false, true);

    const wCx = 1525;
    const wCy = 415;
    const wRad = 185;

    // Crossed feature axes (x_1, x_2)
    g.line([wCx - wRad - 24, wCy, wCx + wRad + 28, wCy], P.gloss, 2.0, tSubtle * 0.8, true, true);
    g.line([wCx, wCy + wRad + 16, wCx, wCy - wRad - 24], P.gloss, 2.0, tSubtle * 0.8, true, true);
    g.tex(`x_1`, wCx + wRad + 44, wCy, 24, 'formula', {color: P.gloss, a: tSubtle * 0.9});
    g.tex(`x_2`, wCx, wCy - wRad - 40, 24, 'formula', {color: P.gloss, a: tSubtle * 0.9});

    // Morphing covariance contour: tilted coral ellipse -> isotropic cyan/green unit circle!
    const rx = mix(205, 118, tWhiten);
    const ry = mix(46, 118, tWhiten);
    const ang = mix(-0.48, 0, tWhiten);

    const [rawA, whiteA] = crossfade(tWhiten);
    if (rawA > 0.005) {
      drawEllipse(g, wCx, wCy, rx, ry, ang, P.coral, {st: 2.8, a: tSubtle * rawA * 0.92, glow: 10, main: true});
    }
    if (whiteA > 0.005) {
      drawEllipse(g, wCx, wCy, rx, ry, ang, P.green, {st: 3.0, a: tSubtle * whiteA * 0.96, glow: 14, main: true});
    }

    // 28 data points smoothly transforming under whitening Sigma^{-1/2}(x - mu)
    WHITEN_CLOUD.forEach((pt) => {
      const px = wCx + mix(pt.rawX, pt.whiteX, tWhiten) * 168;
      const py = wCy - mix(pt.rawY, pt.whiteY, tWhiten) * 168;
      if (rawA > 0.005) {
        drawGlowDot(g, px, py, 5.2, P.orange, {a: tSubtle * rawA * 0.9, glow: 6});
      }
      if (whiteA > 0.005) {
        drawGlowDot(g, px, py, 5.4, P.cyan, {a: tSubtle * whiteA * 0.94, glow: 8});
      }
    });

    // Clean phaseSwap label above whitening stage
    const [scLabA, whLabA] = phaseSwap(tWhiten);
    if (scLabA > 0.005) {
      safeText(g, 'Unscaled Features', wCx, 118, 27, 'anchor', {
        color: P.coral,
        a: Math.max(tSubtle * 0.75, tScales) * scLabA * 0.96,
        weight: 700,
      });
    }
    if (whLabA > 0.005) {
      safeText(g, 'Whitened Features', wCx, 118, 27, 'anchor', {
        color: P.green,
        a: whLabA * 0.98,
        weight: 700,
      });
    }

    // Whitening formula
    if (tWhiten > 0.005) {
      g.tex(`\\tilde{x} = \\textcolor{${P.green}}{\\Sigma^{-1/2}}(x - \\mu)`, wCx, 658, 30, 'formula', {
        a: clamp(tWhiten * 1.4),
        write: tWhiten,
        glow: 8,
      });
    }
  }

  // --- Bottom-Right Theoretical Bridge to Act 6 (Learning Theory / Generalization Bounds) ---
  if (tLoop > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{\\hat{\\varepsilon}(h)} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{\\varepsilon(h)}`, 1525, 765, 34, 'formula', {
      a: clamp(tLoop * 1.4),
      write: tLoop,
      glow: 10,
    });
    safeText(g, 'Generalization Theory', 1525, 818, 23, 'anchor', {
      color: P.gold,
      a: tLoop * 0.94,
      weight: 700,
    });
  }
}

// ===========================================================================
// Export Act 5 Scene Dispatch Table
// ===========================================================================
const scenes: Record<string, Draw> = {
  s41_sacred_test_set_and_splits: s41SacredTestSetAndSplits,
  s42_data_allocation_tension: s42DataAllocationTension,
  s43_holdout_cross_validation_algo: s43HoldoutCrossValidationAlgo,
  s44_kfold_cross_validation: s44KfoldCrossValidation,
  s45_leave_one_out_cv: s45LeaveOneOutCv,
  s46_why_not_pick_on_train_question: s46WhyNotPickOnTrainQuestion,
  s47_compute_bottleneck_and_hyperband: s47ComputeBottleneckAndHyperband,
  s48_successive_halving_tournament: s48SuccessiveHalvingTournament,
  s49_continuing_runs_and_compute_budget: s49ContinuingRunsAndComputeBudget,
  s50_data_vs_compute_efficiency_map: s50DataVsComputeEfficiencyMap,
};

export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
