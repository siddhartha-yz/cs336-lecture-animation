// Stanford CS229 L10 · Act 6 (Convexity, Jensen's Inequality & The EM Lower-Bound Architecture, s51–s60)
// TRUE 3Blue1Brown v4 Pure-English Gold Standard:
//   1) ZERO CJK characters anywhere on canvas (pure math notation + sparse 1–3 word English labels).
//   2) ZERO jitter: locked 2D camera, zero idle sine oscillation -> 60-frame static-shimmer = 0.
//   3) Minimalist pure geometry: zero PPT headers, zero bottom banners, zero g.glass(), zero bilingualAnchor().
//   4) Museum-grade 300gsm archival cotton-paper + watercolor + fountain-pen Plate #3 on s56!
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
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  on,
  onAt,
  safeText,
  windowAt,
  type Axes2D,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  EM_C0,
  EM_C1,
  EM_GLOBAL_PEAK,
  EM_LOCAL_PEAK,
  EM_TH0,
  EM_TH1,
  EM_TH2,
  L0,
  L1,
  S51_DISK_A,
  S51_DISK_B,
  S51_DISK_CENTER,
  S51_DISK_POLY,
  S51_DISK_R,
  S51_DISK_SWEEP_CHORDS,
  S51_KIDNEY_IN_A,
  S51_KIDNEY_IN_B,
  S51_KIDNEY_OUT_A,
  S51_KIDNEY_OUT_B,
  S51_KIDNEY_POLY,
  S53_PROBE_UV,
  S53_TANGENT_UV,
  S54_A,
  S54_B,
  S60_GMM_DOTS_A,
  S60_GMM_DOTS_B,
  S60_GMM_DOTS_MID,
  S60_KM_CENTERS,
  S60_KM_CLUSTERS,
  ell,
  fConcaveArch,
  fConvexArch,
  fJensen,
  fLog,
  fParabola,
  fQuartic,
  lowerBound,
  paraboloidSliceCurve,
  paraboloidZ,
  tangentPlaneZ,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local Pure-Geometry Helpers (100% PALETTE / PAPER_INK compliant, zero shimmer)
// ---------------------------------------------------------------------------

function drawEllipse(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  {
    rot = 0,
    fill,
    fill2,
    line,
    st = 2.4,
    a = 1,
    fillAlpha = 0,
    glow = 0,
    segs = 64,
    main = false,
  }: {
    rot?: number;
    fill?: string;
    fill2?: string;
    line?: string;
    st?: number;
    a?: number;
    fillAlpha?: number;
    glow?: number;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || rx <= 0.5 || ry <= 0.5) return;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const pts: Point[] = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const lx = Math.cos(th) * rx;
    const ly = Math.sin(th) * ry;
    pts.push([cx + lx * cr - ly * sr, cy + lx * sr + ly * cr]);
  }
  g.poly(pts, {fill, fill2, line, st, a, fillAlpha, glow, main});
}

function drawDashedCircle(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {st = 1.8, a = 1, glow = 0, segs = 56, main = false}: {
    st?: number;
    a?: number;
    glow?: number;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || r <= 0.5) return;
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.path(pts, color, st, a, main, true, glow);
}

// Filled arch polygon beneath a concave curve clipped above yFloor
function drawArchFill(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xMin: number,
  xMax: number,
  yFloor: number,
  {
    fill,
    fill2,
    a = 1,
    fillAlpha = 0.16,
    steps = 64,
    main = false,
  }: {
    fill: string;
    fill2?: string;
    a?: number;
    fillAlpha?: number;
    steps?: number;
    main?: boolean;
  },
): void {
  if (a <= 0.005) return;
  const pts: Point[] = [];
  let firstX: number | null = null;
  let lastX: number | null = null;
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xMin, xMax, i / steps);
    const yv = fn(xv);
    if (yv >= yFloor) {
      const sx = ax.px(xv);
      const sy = Math.max(ax.y1, Math.min(ax.y0, ax.py(yv)));
      if (firstX === null) firstX = sx;
      lastX = sx;
      pts.push([sx, sy]);
    }
  }
  if (pts.length >= 2 && firstX !== null && lastX !== null) {
    const floorPy = Math.min(ax.y0, ax.py(yFloor));
    pts.push([lastX, floorPy], [firstX, floorPy]);
    g.poly(pts, {fill, fill2, a, fillAlpha, main});
  }
}

// ===========================================================================
// s51 · Convex vs. Non-Convex Sets in R^2 (3146f)
// ===========================================================================
function paintS51(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tDisk = on(b, 'disk', 46);
  const tKidney = on(b, 'kidney', 48);
  const tPair = on(b, 'pairAB', 48);
  const tInside = on(b, 'inside', 48);
  const wForm = on(b, 'formula', 54);
  const tSweep = on(b, 'diskChords', 140);
  const tDentIn = on(b, 'dentedIn', 48);
  const tOut = on(b, 'outside', 60);
  const tNonConv = on(b, 'nonConvex', 48);

  // Floating Hero Convexity Definition (single-call g.tex, 0 stitching)
  if (wForm > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{\\lambda a + (1-\\lambda)b} \\in \\textcolor{${P.cyan}}{\\Omega}, \\qquad \\lambda \\in [0, 1]`,
      960,
      118,
      38,
      'formula',
      {a: clamp(wForm * 1.8), write: wForm, glow: 8},
    );
  }

  // --- Left Stage: Solid Glowing Cyan Disk (Convex \Omega) ---
  const diskA = Math.max(intro * 0.85, tDisk);
  g.poly([...S51_DISK_POLY], {
    fill: P.blue,
    fill2: P.cyan,
    line: P.lightCyan,
    st: 3.2,
    a: diskA,
    fillAlpha: 0.22,
    glow: 10,
    main: true,
  });
  drawDashedCircle(g, S51_DISK_CENTER[0], S51_DISK_CENTER[1], S51_DISK_R - 22, P.cyan, {
    st: 1.3,
    a: diskA * 0.24,
  });

  // Sweeping chord fan during "every possible chord stays inside" (settles gently after tSweep = 1)
  if (tSweep > 0.005) {
    for (let i = 0; i < S51_DISK_SWEEP_CHORDS.length; i++) {
      const [pA, pB] = S51_DISK_SWEEP_CHORDS[i];
      const segT = ease(clamp((tSweep - i * 0.16) / 0.36));
      if (segT > 0.005) {
        const endX = mix(pA[0], pB[0], segT);
        const endY = mix(pA[1], pB[1], segT);
        g.line([pA[0], pA[1], endX, endY], P.lightCyan, 1.8, segT * 0.36, false, false, true, 4);
      }
    }
  }

  // Primary Disk Chord (a, b) + sliding convex combination point
  if (tPair > 0.005) {
    const [ax, ay] = S51_DISK_A;
    const [bx, by] = S51_DISK_B;
    const lineProg = Math.max(tPair * 0.65, tInside);
    const ex = mix(ax, bx, lineProg);
    const ey = mix(ay, by, lineProg);
    g.line([ax, ay, ex, ey], P.gold, 3.6, tPair * 0.96, false, false, false, 12);
    drawGlowDot(g, ax, ay, 7.5, P.white, {a: tPair * 0.96, glow: 10});
    drawGlowDot(g, bx, by, 7.5, P.white, {a: tPair * 0.96, glow: 10});
    g.tex(`\\textcolor{${P.white}}{a}`, ax - 24, ay + 24, 28, 'formula', {a: tPair * 0.96});
    g.tex(`\\textcolor{${P.white}}{b}`, bx + 26, by - 18, 28, 'formula', {a: tPair * 0.96});

    // Convex combination point slides smoothly from 0.22 -> 0.54 and locks
    const lam = mix(0.24, 0.52, Math.max(tInside * 0.5, wForm * 0.5));
    const mx = mix(ax, bx, lam);
    const my = mix(ay, by, lam);
    drawRing(g, mx, my, 12, P.gold, {st: 2.2, a: tInside * 0.92, glow: 10});
    drawGlowDot(g, mx, my, 5.2, P.gold, {a: tInside * 0.98, glow: 12});
  }

  g.tex(`\\text{Convex }\\textcolor{${P.cyan}}{\\Omega}`, S51_DISK_CENTER[0], 796, 32, 'formula', {
    color: P.white,
    a: diskA * 0.96,
  });

  // Subtle vertical center divider
  g.line([960, 232, 960, 770], P.axis, 1.4, intro * 0.34, false, false, true);

  // --- Right Stage: Dented Kidney-Shaped Region (Non-Convex) ---
  const kidA = Math.max(intro * 0.72, tKidney);
  g.poly([...S51_KIDNEY_POLY], {
    fill: P.purple,
    fill2: P.coral,
    line: P.coral,
    st: 3.2,
    a: kidA,
    fillAlpha: 0.20,
    glow: 10,
    main: true,
  });

  // Green interior chord inside lower lobe ("plenty of chords happen to stay inside")
  if (tDentIn > 0.005) {
    const [iaX, iaY] = S51_KIDNEY_IN_A;
    const [ibX, ibY] = S51_KIDNEY_IN_B;
    const ex = mix(iaX, ibX, tDentIn);
    const ey = mix(iaY, ibY, tDentIn);
    // Dim gently once the exterior counterexample takes focus
    const inFade = mix(0.92, 0.42, tOut);
    g.line([iaX, iaY, ex, ey], P.green, 3.0, tDentIn * inFade, false, false, false, 8);
    drawGlowDot(g, iaX, iaY, 6.0, P.green, {a: tDentIn * inFade, glow: 8});
    drawGlowDot(g, ibX, ibY, 6.0, P.green, {a: tDentIn * inFade, glow: 8});
  }

  // Counterexample coral chord stretching across the exterior concave bay!
  if (tOut > 0.005) {
    const [oaX, oaY] = S51_KIDNEY_OUT_A;
    const [obX, obY] = S51_KIDNEY_OUT_B;
    const ex = mix(oaX, obX, tOut);
    const ey = mix(oaY, obY, tOut);
    g.line([oaX, oaY, ex, ey], P.coral, 4.0, tOut * 0.98, false, false, false, 14);
    drawGlowDot(g, oaX, oaY, 7.5, P.white, {a: tOut * 0.98, glow: 10});
    drawGlowDot(g, obX, obY, 7.5, P.white, {a: tOut * 0.98, glow: 10});
    g.tex(`\\textcolor{${P.white}}{a}`, oaX - 28, oaY - 22, 28, 'formula', {a: tOut * 0.96});
    g.tex(`\\textcolor{${P.white}}{b}`, obX + 28, obY - 22, 28, 'formula', {a: tOut * 0.96});

    // Exterior witness dot & crisp \notin \Omega callout cleanly above the bay
    const midX = (oaX + obX) * 0.5;
    const midY = (oaY + obY) * 0.5;
    const witnessA = ease(clamp((tOut - 0.35) / 0.65));
    if (witnessA > 0.005) {
      drawRing(g, midX, midY, 13, P.coral, {st: 2.6, a: witnessA * 0.96, glow: 12});
      drawGlowDot(g, midX, midY, 5.2, P.coral, {a: witnessA, glow: 12});
      g.line([midX, midY - 16, midX, midY - 70], P.coral, 2.0, witnessA * 0.85, false, false, true);
      g.tex(`\\textcolor{${P.coral}}{\\notin \\Omega}`, midX, midY - 94, 30, 'formula', {
        a: Math.max(witnessA * 0.92, tNonConv),
        glow: 8,
      });
    }
  }

  safeText(g, 'Non-Convex', 1415, 796, 32, 'anchor', {
    color: P.coral,
    a: Math.max(kidA * 0.88, tNonConv),
    weight: 700,
  });
}

// ===========================================================================
// s52 · Epigraph & Convex Functions: f(x) = x^2 (2658f)
// ===========================================================================
const S52_AX = createAxes2D({
  x0: 250,
  y0: 786,
  x1: 1670,
  y1: 214,
  xRange: [-2.6, 2.6],
  yRange: [-0.25, 5.75],
});

function paintS52(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tBowl = on(b, 'parabola', 52);
  const tShade = on(b, 'shadeEpi', 58);
  const tEpi = on(b, 'epigraph', 48);
  const tChord = on(b, 'chord', 56);
  const tInEpi = on(b, 'insideEpi', 48);
  const tBelow = on(b, 'below', 52);
  const wForm = on(b, 'formula', 54);

  // Top Hero Inequality (single-call g.tex, 0 stitching)
  if (wForm > 0.005) {
    g.tex(
      `\\textcolor{${P.cyan}}{f(\\lambda a + (1-\\lambda)b)} \\;\\le\\; \\textcolor{${P.gold}}{\\lambda f(a) + (1-\\lambda)f(b)}`,
      960,
      114,
      38,
      'formula',
      {a: clamp(wForm * 1.8), write: wForm, glow: 8},
    );
  }

  // Primary 2D Coordinate Plane (x-axis at y=0, y-axis at x=0)
  drawAxes2D(g, S52_AX, {
    a: intro * 0.88,
    xTicks: [-2, -1, 0, 1, 2],
    yTicks: [1, 2, 3, 4, 5],
    gridAlpha: 0.12,
    main: true,
  });
  // Central vertical y-axis reference line at x = 0
  g.line([S52_AX.px(0), S52_AX.y0, S52_AX.px(0), S52_AX.y1 - 12], P.gloss, 2.0, intro * 0.55, true);
  g.tex(`x`, S52_AX.x1 + 36, S52_AX.y0 + 2, 26, 'formula', {color: P.gloss, a: intro * 0.9});
  g.tex(`y`, S52_AX.px(0) + 28, S52_AX.y1 - 6, 26, 'formula', {color: P.gloss, a: intro * 0.9});

  // Shaded Epigraph region { (x, y) : y >= x^2 } inside plot bounds
  if (tShade > 0.005) {
    const epiPts: Point[] = [];
    const xLim = Math.sqrt(5.55);
    const steps = 72;
    for (let i = 0; i <= steps; i++) {
      const xv = mix(-xLim, xLim, i / steps);
      epiPts.push([S52_AX.px(xv), S52_AX.py(fParabola(xv))]);
    }
    const topY = mix(S52_AX.py(5.55), S52_AX.py(5.55), 1);
    epiPts.push([S52_AX.px(xLim), topY], [S52_AX.px(-xLim), topY]);
    g.poly(epiPts, {
      fill: P.blue,
      fill2: P.cyan,
      a: tShade * 0.95,
      fillAlpha: 0.17,
      main: false,
    });
  }

  // Smooth cyan parabola f(x) = x^2
  drawCurve2D(g, S52_AX, fParabola, {
    steps: 108,
    color: P.cyan,
    st: 4.2,
    a: intro * 0.98,
    t: Math.max(0.28 * intro, tBowl),
    glow: 12,
    xMin: -Math.sqrt(5.6),
    xMax: Math.sqrt(5.6),
    main: true,
  });

  // Epigraph label tucked cleanly inside upper-left bowl interior
  if (tShade > 0.01) {
    safeText(g, 'Epigraph', S52_AX.px(-0.72), S52_AX.py(4.78), 27, 'anchor', {
      color: P.lightCyan,
      a: Math.max(tShade * 0.78, tEpi),
      weight: 700,
    });
    g.tex(`\\textcolor{${P.lightCyan}}{y \\ge f(x)}`, S52_AX.px(-0.72), S52_AX.py(4.22), 26, 'formula', {
      a: Math.max(tShade * 0.72, tEpi),
    });
  }

  // f(x) = x^2 label on right side of bowl
  g.tex(`\\textcolor{${P.cyan}}{f(x) = x^2}`, S52_AX.px(2.18), S52_AX.py(2.85), 32, 'formula', {
    a: Math.max(intro * 0.75, tBowl),
    glow: 8,
  });

  // Two points (a, f(a)) and (b, f(b)) + golden chord strictly above the bowl
  const aVal = -1.72;
  const bVal = 2.02;
  const fa = fParabola(aVal);
  const fb = fParabola(bVal);
  const pax = S52_AX.px(aVal);
  const pay = S52_AX.py(fa);
  const pbx = S52_AX.px(bVal);
  const pby = S52_AX.py(fb);

  if (tChord > 0.005) {
    const cxEnd = mix(pax, pbx, tChord);
    const cyEnd = mix(pay, pby, tChord);
    g.line([pax, pay, cxEnd, cyEnd], P.gold, 3.6, tChord * 0.98, false, false, false, 12);
    // Dashed drops to x-axis for a and b
    g.line([pax, pay, pax, S52_AX.y0], P.gloss, 1.5, tChord * 0.45, false, false, true);
    g.line([pbx, pby, pbx, S52_AX.y0], P.gloss, 1.5, tChord * 0.45, false, false, true);
    drawGlowDot(g, pax, pay, 7.2, P.gold, {a: tChord * 0.98, glow: 12});
    drawGlowDot(g, pbx, pby, 7.2, P.gold, {a: tChord * 0.98, glow: 12});
    g.tex(`\\textcolor{${P.white}}{a}`, pax, S52_AX.y0 + 54, 26, 'formula', {a: tChord * 0.94});
    g.tex(`\\textcolor{${P.white}}{b}`, pbx, S52_AX.y0 + 54, 26, 'formula', {a: tChord * 0.94});
    safeText(g, 'Chord Above', S52_AX.px(0.55), S52_AX.py(4.02), 25, 'anchor', {
      color: P.gold,
      a: Math.max(tChord * 0.78, tInEpi),
      weight: 700,
    });
  }

  // Vertical marker at z = lambda a + (1-lambda) b highlighting the gap from f(z) up to the chord
  const lam = 0.40;
  const zVal = lam * aVal + (1 - lam) * bVal; // ≈ 0.524
  const fz = fParabola(zVal); // ≈ 0.275
  const chordZ = lam * fa + (1 - lam) * fb; // ≈ 3.633
  const pzx = S52_AX.px(zVal);
  const pzyCurve = S52_AX.py(fz);
  const pzyChord = S52_AX.py(chordZ);

  const gapA = Math.max(tInEpi * 0.5, tBelow);
  if (gapA > 0.005) {
    // Dashed drop from f(z) to x-axis
    g.line([pzx, S52_AX.y0, pzx, pzyCurve], P.cyan, 1.8, gapA * 0.65, false, false, true);
    // Glowing vertical Jensen gap bar between curve f(z) and chord height
    const topBarY = mix(pzyCurve, pzyChord, gapA);
    g.line([pzx, pzyCurve, pzx, topBarY], P.green, 4.2, gapA * 0.96, true, false, false, 12);
    drawGlowDot(g, pzx, pzyCurve, 7.2, P.cyan, {a: gapA * 0.98, glow: 12});
    drawGlowDot(g, pzx, pzyChord, 7.2, P.gold, {a: gapA * 0.98, glow: 12});
    g.tex(`\\textcolor{${P.green}}{z}`, pzx, S52_AX.y0 + 54, 26, 'formula', {a: gapA * 0.96});
    g.tex(`\\textcolor{${P.cyan}}{f(z)}`, pzx + 52, pzyCurve + 8, 25, 'formula', {a: gapA * 0.94});
  }
}

// ===========================================================================
// s53 · Non-Convex Quartic vs. 3D Paraboloid Bowl & Curvature Test (2688f)
// ===========================================================================
const S53_LEFT_AX = createAxes2D({
  x0: 112,
  y0: 760,
  x1: 838,
  y1: 244,
  xRange: [-2.3, 2.3],
  yRange: [-0.25, 2.85],
});

function paintS53(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tQuart = on(b, 'quartic', 50);
  const tChord = on(b, 'coralChord', 54);
  const tNonC = on(b, 'nonConvex', 46);
  const wFpp = on(b, 'fpp', 54);
  const tHess = on(b, 'hessian', 52);
  const tTay = on(b, 'taylor', 56);
  const tQuad = on(b, 'quadErr', 54);

  // Top Hero Curvature Test (single-call g.tex, 0 stitching)
  if (wFpp > 0.005) {
    g.tex(
      `\\textcolor{${P.cyan}}{f''(x) \\ge 0} \\qquad \\bigl(\\textcolor{${P.gold}}{H \\succeq 0}\\bigr)`,
      960,
      110,
      40,
      'formula',
      {a: clamp(wFpp * 1.8), write: wFpp, glow: 10},
    );
  }

  // --- Left Stage: Wavy Double-Well Quartic Polynomial (Non-Convex) ---
  drawAxes2D(g, S53_LEFT_AX, {
    a: intro * 0.86,
    xTicks: [-2, -1, 0, 1, 2],
    yTicks: [1, 2],
    gridAlpha: 0.11,
    main: true,
  });
  safeText(g, 'Quartic', 475, 206, 28, 'anchor', {
    color: P.purple,
    a: Math.max(intro * 0.78, tQuart),
    weight: 700,
  });

  drawCurve2D(g, S53_LEFT_AX, fQuartic, {
    steps: 104,
    color: P.purple,
    st: 4.0,
    a: intro * 0.96,
    t: Math.max(0.35 * intro, tQuart),
    glow: 10,
    xMin: -2.2,
    xMax: 2.2,
    main: true,
  });

  // Coral chord connecting the two valleys, diving strictly below the central peak
  if (tChord > 0.005) {
    const xa = -1.42;
    const xb = 1.42;
    const ya = fQuartic(xa); // ≈ 0.360
    const yb = fQuartic(xb); // ≈ 0.360
    const pax = S53_LEFT_AX.px(xa);
    const pay = S53_LEFT_AX.py(ya);
    const pbx = S53_LEFT_AX.px(xb);
    const pby = S53_LEFT_AX.py(yb);

    g.line([pax, pay, mix(pax, pbx, tChord), mix(pay, pby, tChord)], P.coral, 3.6, tChord * 0.98, false, false, false, 12);
    drawGlowDot(g, pax, pay, 6.8, P.coral, {a: tChord * 0.96, glow: 10});
    drawGlowDot(g, pbx, pby, 6.8, P.coral, {a: tChord * 0.96, glow: 10});

    // Highlight violation gap where the central peak rises above the chord!
    const peakX = S53_LEFT_AX.px(0);
    const peakY = S53_LEFT_AX.py(fQuartic(0));
    const chordY = S53_LEFT_AX.py(ya);
    const violA = ease(clamp((tChord - 0.35) / 0.65));
    if (violA > 0.005) {
      g.line([peakX, chordY, peakX, peakY], P.coral, 3.6, violA * 0.92, true, false, true, 10);
      drawGlowDot(g, peakX, peakY, 6.5, P.gold, {a: violA * 0.96, glow: 10});
    }
  }

  safeText(g, 'Non-Convex', 475, 822, 26, 'anchor', {
    color: P.coral,
    a: Math.max(intro * 0.45, tNonC),
    weight: 700,
  });

  // --- Right Stage: cinema3d.ts 3D Paraboloid Bowl + Tangent Plane Beneath ---
  // Deterministic early yaw settle over frames 0..180, then 100% LOCKED (zero static shimmer!)
  const camSettle = ease(clamp(b.frame / 180));
  const yaw = mix(-0.74, -0.58, camSettle);
  const rightA = Math.max(intro * 0.72, wFpp, tHess);
  const cam = makeCam3D({
    yaw,
    pitch: 0.42,
    dist: 5.3,
    cx: 1395,
    cy: 472,
    scale: 690,
    target: [0, 0, 0.95],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.42, 1.42],
    yRange: [-1.42, 1.42],
    z: 0,
    color: P.blue,
    borderColor: P.cyan,
    a: rightA * 0.28,
    borderAlpha: rightA * 0.72,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.42, 1.42],
    yRange: [-1.42, 1.42],
    zRange: [0, 2.2],
    color: P.gloss,
    a: rightA * 0.62,
    ticks: 4,
    main: true,
  });

  // Painter-sorted 3D paraboloid bowl + tangent plane resting strictly beneath it!
  const surfaces: Surface3DSpec[] = [
    {
      fn: paraboloidZ,
      uRange: [-1.35, 1.35],
      vRange: [-1.35, 1.35],
      opts: {
        nu: 18,
        nv: 18,
        color: P.blue,
        color2: P.cyan,
        wireColor: P.lightCyan,
        wireSt: 0.72,
        a: rightA * 0.72,
        shadeStrength: 0.48,
        main: true,
      },
    },
  ];
  if (tTay > 0.01) {
    surfaces.push({
      fn: tangentPlaneZ,
      uRange: [-1.22, 1.05],
      vRange: [-1.18, 1.02],
      opts: {
        nu: 8,
        nv: 8,
        color: P.gold,
        color2: P.orange,
        wireColor: P.gold,
        wireSt: 0.65,
        a: tTay * 0.44,
        shadeStrength: 0.30,
        zClip: [0.02, 2.2],
        main: false,
      },
    });
  }
  drawSurfaces3D(g, cam, surfaces);

  // Subtle glowing slice meridian across the bowl
  drawCurve3D(g, cam, paraboloidSliceCurve(0, 36), P.lightCyan, {
    st: 2.2,
    a: rightA * 0.76,
    glow: 8,
  });

  // Tangent contact point on the paraboloid
  if (tTay > 0.01) {
    const [tu, tv] = S53_TANGENT_UV;
    const tp = cam.project([tu, tv, paraboloidZ(tu, tv)]);
    if (tp.visible) {
      drawGlowDot(g, tp.x, tp.y, 6.8, P.gold, {a: tTay * 0.96, glow: 12});
      drawRing(g, tp.x, tp.y, 14, P.gold, {st: 2.0, a: tTay * 0.85, glow: 8});
    }
  }

  // Positive-curvature quadratic remainder gap rising from tangent plane up to the bowl!
  if (tQuad > 0.005) {
    const [pu, pv] = S53_PROBE_UV;
    const zPlane = Math.max(0.05, tangentPlaneZ(pu, pv));
    const zBowl = paraboloidZ(pu, pv);
    const pBot = cam.project([pu, pv, zPlane]);
    const pTop = cam.project([pu, pv, zBowl]);
    if (pBot.visible && pTop.visible) {
      const curX = mix(pBot.x, pTop.x, tQuad);
      const curY = mix(pBot.y, pTop.y, tQuad);
      g.line([pBot.x, pBot.y, curX, curY], P.green, 4.0, tQuad * 0.98, true, false, false, 12);
      drawGlowDot(g, pBot.x, pBot.y, 5.8, P.gold, {a: tQuad * 0.95, glow: 10});
      drawGlowDot(g, pTop.x, pTop.y, 6.4, P.green, {a: tQuad * 0.98, glow: 12});
    }
    g.tex(`\\textcolor{${P.green}}{\\tfrac{1}{2} f''(\\xi)(x - z)^2 \\ge 0}`, 1395, 822, 28, 'formula', {
      a: tQuad * 0.96,
      glow: 6,
    });
  } else {
    safeText(g, 'Convex Bowl', 1395, 206, 28, 'anchor', {
      color: P.cyan,
      a: rightA * 0.92,
      weight: 700,
    });
  }
  if (tQuad > 0.005) {
    safeText(g, 'Convex Bowl', 1395, 206, 28, 'anchor', {
      color: P.cyan,
      a: rightA * 0.92,
      weight: 700,
    });
  }
}

// ===========================================================================
// s54 · Jensen's Inequality: Faithful Notes p. 153 Diagram (2772f)
// ===========================================================================
const S54_AX = createAxes2D({
  x0: 360,
  y0: 774,
  x1: 1640,
  y1: 214,
  xRange: [0, 5.2],
  yRange: [0, 5.1],
});

function paintS54(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const wForm = on(b, 'formula', 54);
  const tTwo = on(b, 'twoPt', 50);
  const tProb = on(b, 'probA', 48);
  const tExpX = on(b, 'expX', 52);
  const tExpFX = on(b, 'expFX', 52);

  // Smooth deterministic lambda glide during "Induction extends..." (2310..2510), then 100% LOCKED at 0.42!
  const g1 = ease(clamp((b.frame - 2310) / 95));
  const g2 = ease(clamp((b.frame - 2415) / 95));
  const lam = 0.45 + 0.25 * g1 - 0.28 * g2; // 0.45 -> 0.70 -> 0.42 (settled at frame 2510!)

  // Hero Jensen's Inequality (single-call g.tex)
  if (wForm > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{\\mathbb{E}[f(X)]} \\;\\ge\\; \\textcolor{${P.cyan}}{f(\\mathbb{E}[X])}`,
      960,
      110,
      44,
      'formula',
      {a: clamp(wForm * 1.8), write: wForm, glow: 10},
    );
  }

  // Primary 2D Coordinate Plane
  drawAxes2D(g, S54_AX, {
    a: intro * 0.92,
    xTicks: [],
    yTicks: [],
    gridAlpha: 0,
    main: true,
  });
  g.tex(`x`, S54_AX.x1 + 36, S54_AX.y0 + 2, 26, 'formula', {color: P.gloss, a: intro * 0.88});

  // Smooth convex curve f(x)
  drawCurve2D(g, S54_AX, fJensen, {
    steps: 104,
    color: P.cyan,
    st: 4.4,
    a: intro * 0.98,
    t: ease(clamp(b.frame / 72)),
    glow: 12,
    xMin: 0.2,
    xMax: 5.0,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{f}`, S54_AX.px(4.92), S54_AX.py(fJensen(4.92)) - 26, 34, 'formula', {
    a: intro * 0.96,
    glow: 8,
  });

  // Endpoints a and b on curve + chord
  const fa = fJensen(S54_A);
  const fb = fJensen(S54_B);
  const pax = S54_AX.px(S54_A);
  const pay = S54_AX.py(fa);
  const pbx = S54_AX.px(S54_B);
  const pby = S54_AX.py(fb);

  const ptsA = Math.max(intro * 0.45, tTwo);
  // Dashed vertical & horizontal guides for a and b
  g.line([pax, S54_AX.y0, pax, pay], P.axis, 1.6, ptsA * 0.72, false, false, true);
  g.line([S54_AX.x0, pay, pax, pay], P.axis, 1.6, ptsA * 0.72, false, false, true);
  g.line([pbx, S54_AX.y0, pbx, pby], P.axis, 1.6, ptsA * 0.72, false, false, true);
  g.line([S54_AX.x0, pby, pbx, pby], P.axis, 1.6, ptsA * 0.72, false, false, true);

  // Golden chord connecting (a, f(a)) and (b, f(b))
  const chordProg = Math.max(intro * 0.55, tProb);
  g.line([pax, pay, mix(pax, pbx, chordProg), mix(pay, pby, chordProg)], P.gold, 3.6, ptsA * 0.96, false, false, false, 12);
  drawGlowDot(g, pax, pay, 7.2, P.white, {a: ptsA * 0.98, glow: 10});
  drawGlowDot(g, pbx, pby, 7.2, P.white, {a: ptsA * 0.98, glow: 10});

  // Axis labels for a, b, f(a), f(b)
  g.dot(pax, S54_AX.y0, 4.8, P.white, ptsA * 0.9);
  g.dot(pbx, S54_AX.y0, 4.8, P.white, ptsA * 0.9);
  g.tex(`\\textcolor{${P.white}}{a}`, pax, S54_AX.y0 + 34, 28, 'formula', {a: ptsA * 0.96});
  g.tex(`\\textcolor{${P.white}}{b}`, pbx, S54_AX.y0 + 34, 28, 'formula', {a: ptsA * 0.96});
  g.dot(S54_AX.x0, pay, 4.8, P.gloss, ptsA * 0.85);
  g.dot(S54_AX.x0, pby, 4.8, P.gloss, ptsA * 0.85);
  g.tex(`\\textcolor{${P.gloss}}{f(a)}`, S54_AX.x0 - 24, pay, 26, 'formula', {align: 'right', a: ptsA * 0.92});
  g.tex(`\\textcolor{${P.gloss}}{f(b)}`, S54_AX.x0 - 24, pby, 26, 'formula', {align: 'right', a: ptsA * 0.92});

  // E[X] = lambda*a + (1-lambda)*b, f(E[X]) on curve, E[f(X)] on chord
  const xE = lam * S54_A + (1 - lam) * S54_B;
  const fEx = fJensen(xE);
  const eFx = lam * fa + (1 - lam) * fb;
  const pex = S54_AX.px(xE);
  const pyCurve = S54_AX.py(fEx);
  const pyChord = S54_AX.py(eFx);

  const expA = Math.max(tProb * 0.45, tExpX);
  if (expA > 0.005) {
    // Vertical dashed stem from E[X] up to curve
    g.line([pex, S54_AX.y0, pex, pyCurve], P.cyan, 2.2, expA * 0.86, false, false, true, 6);
    g.dot(pex, S54_AX.y0, 6.0, P.gold, expA * 0.96, false, 8);
    g.tex(`\\textcolor{${P.gold}}{\\mathbb{E}[X]}`, pex, S54_AX.y0 + 38, 28, 'formula', {a: expA * 0.98, glow: 6});

    // Horizontal dashed readout to f(E[X]) on y-axis
    g.line([pex, pyCurve, S54_AX.x0, pyCurve], P.cyan, 2.2, expA * 0.86, false, false, true, 6);
    g.dot(S54_AX.x0, pyCurve, 5.5, P.cyan, expA * 0.96, false, 8);
    drawGlowDot(g, pex, pyCurve, 7.6, P.cyan, {a: expA * 0.98, glow: 12});
    g.tex(`\\textcolor{${P.cyan}}{f(\\mathbb{E}[X])}`, S54_AX.x0 - 24, pyCurve, 28, 'formula', {
      align: 'right',
      a: expA * 0.98,
    });
  }

  // Chord point E[f(X)] strictly above f(E[X]) + luminous Jensen gap arrow
  const chordPtA = Math.max(tExpX * 0.35, tExpFX);
  if (chordPtA > 0.005) {
    // Glowing vertical Jensen gap bar
    g.line([pex, pyCurve, pex, mix(pyCurve, pyChord, chordPtA)], P.green, 4.4, chordPtA * 0.96, true, false, false, 14);
    // Horizontal dashed readout to E[f(X)] on y-axis
    g.line([pex, pyChord, S54_AX.x0, pyChord], P.gold, 2.2, chordPtA * 0.86, false, false, true, 6);
    g.dot(S54_AX.x0, pyChord, 5.5, P.gold, chordPtA * 0.96, false, 8);
    drawGlowDot(g, pex, pyChord, 7.8, P.gold, {a: chordPtA * 0.98, glow: 14});
    g.tex(`\\textcolor{${P.gold}}{\\mathbb{E}[f(X)]}`, S54_AX.x0 - 24, pyChord, 28, 'formula', {
      align: 'right',
      a: chordPtA * 0.98,
    });
  }
}

// ===========================================================================
// s55 · Concave Reflection & Natural Logarithm Reversal (2568f)
// ===========================================================================
const S55_AX = createAxes2D({
  x0: 330,
  y0: 774,
  x1: 1650,
  y1: 214,
  xRange: [0, 6.2],
  yRange: [-1.35, 2.35],
});

function paintS55(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tConc = on(b, 'concave', 76);
  const tLog = on(b, 'logFunc', 72);
  const tSecD = on(b, 'secDeriv', 50);
  const tFlip = on(b, 'flip', 56);
  const tRev = on(b, 'reverse', 50);
  const wLogJ = on(b, 'logJensen', 54);
  const tLin = on(b, 'linear', 56);

  // Top Hero Concave Log Jensen Inequality (single-call g.tex)
  if (wLogJ > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{\\mathbb{E}[\\log X]} \\;\\le\\; \\textcolor{${P.green}}{\\log(\\mathbb{E}[X])}`,
      960,
      110,
      44,
      'formula',
      {a: clamp(wLogJ * 1.8), write: wLogJ, glow: 10},
    );
  }

  // Primary 2D Coordinate Plane + horizontal y=0 line
  drawAxes2D(g, S55_AX, {
    a: intro * 0.88,
    xTicks: [1, 2, 3, 4, 5, 6],
    yTicks: [-1, 0, 2],
    gridAlpha: 0.11,
    main: true,
  });
  // Highlight y = 0 zero axis subtly
  g.line([S55_AX.x0, S55_AX.py(0), S55_AX.x1, S55_AX.py(0)], P.axis, 1.5, intro * 0.55, false, false, true);

  // Continuous 3-phase morph: convex bowl -> downward concave arch -> emerald log(x)!
  const morphedFn = (x: number): number => {
    const bowlToArch = mix(fConvexArch(x), fConcaveArch(x), tConc);
    return mix(bowlToArch, fLog(x), tLog);
  };
  const [aCyan, aGreen] = crossfade(tLog);
  const xMinCurve = mix(0.65, 0.30, tLog);
  if (aCyan > 0.01) {
    drawCurve2D(g, S55_AX, morphedFn, {
      steps: 108,
      color: P.cyan,
      st: 4.2,
      a: intro * aCyan * 0.96,
      glow: 12,
      xMin: xMinCurve,
      xMax: 5.95,
      main: true,
    });
  }
  if (aGreen > 0.01) {
    drawCurve2D(g, S55_AX, morphedFn, {
      steps: 108,
      color: P.green,
      st: 4.4,
      a: intro * aGreen * 0.98,
      glow: 12,
      xMin: xMinCurve,
      xMax: 5.95,
      main: true,
    });
  }

  // Concave log x & second derivative annotations
  if (tLog > 0.02) {
    g.tex(`\\text{Concave }\\textcolor{${P.green}}{\\log x}`, S55_AX.px(5.15), S55_AX.py(2.04), 30, 'formula', {
      color: P.white,
      a: tLog * 0.96,
      glow: 6,
    });
  }
  if (tSecD > 0.01) {
    g.tex(`\\textcolor{${P.coral}}{f''(x) = -\\frac{1}{x^2} < 0}`, S55_AX.px(4.75), S55_AX.py(-0.78), 32, 'formula', {
      a: tSecD * 0.96,
      glow: 8,
    });
  }

  // Golden chord lying strictly BELOW log(x), reversing Jensen's inequality!
  const aVal = 0.65;
  const bVal = 5.35;
  const fa = fLog(aVal); // -0.431
  const fb = fLog(bVal); // +1.677
  const pax = S55_AX.px(aVal);
  const pay = S55_AX.py(fa);
  const pbx = S55_AX.px(bVal);
  const pby = S55_AX.py(fb);

  if (tFlip > 0.005) {
    g.line([pax, pay, mix(pax, pbx, tFlip), mix(pay, pby, tFlip)], P.gold, 3.6, tFlip * 0.98, false, false, false, 12);
    drawGlowDot(g, pax, pay, 7.0, P.gold, {a: tFlip * 0.98, glow: 10});
    drawGlowDot(g, pbx, pby, 7.0, P.gold, {a: tFlip * 0.98, glow: 10});
    g.tex(`\\textcolor{${P.white}}{a}`, pax, S55_AX.y0 + 54, 26, 'formula', {a: tFlip * 0.92});
    g.tex(`\\textcolor{${P.white}}{b}`, pbx, S55_AX.y0 + 54, 26, 'formula', {a: tFlip * 0.92});
  }

  // Reversed vertical gap at E[X]: log(E[X]) sits ABOVE E[log X]
  const lam = 0.45;
  const xE = lam * aVal + (1 - lam) * bVal; // 3.235
  const logEx = fLog(xE); // 1.174
  const eLogX = lam * fa + (1 - lam) * fb; // 0.728
  const pex = S55_AX.px(xE);
  const pyCurve = S55_AX.py(logEx);
  const pyChord = S55_AX.py(eLogX);

  const revA = Math.max(tFlip * 0.35, tRev);
  if (revA > 0.005) {
    // Dashed stem down to x-axis
    g.line([pex, S55_AX.y0, pex, pyChord], P.gold, 2.0, revA * 0.75, false, false, true);
    // Glowing vertical gap from chord (gold, lower) UP to curve (emerald, higher)
    g.line([pex, pyChord, pex, mix(pyChord, pyCurve, revA)], P.green, 4.4, revA * 0.96, true, false, false, 14);
    // Horizontal readouts to y-axis
    g.line([pex, pyCurve, S55_AX.x0, pyCurve], P.green, 2.0, revA * 0.85, false, false, true);
    g.line([pex, pyChord, S55_AX.x0, pyChord], P.gold, 2.0, revA * 0.85, false, false, true);
    drawGlowDot(g, pex, pyCurve, 7.6, P.green, {a: revA * 0.98, glow: 12});
    drawGlowDot(g, pex, pyChord, 7.6, P.gold, {a: revA * 0.98, glow: 12});

    g.tex(`\\textcolor{${P.green}}{\\log(\\mathbb{E}[X])}`, S55_AX.x0 - 22, pyCurve - 6, 25, 'formula', {
      align: 'right',
      a: revA * 0.96,
    });
    g.tex(`\\textcolor{${P.gold}}{\\mathbb{E}[\\log X]}`, S55_AX.x0 - 22, pyChord + 10, 25, 'formula', {
      align: 'right',
      a: revA * 0.96,
    });
    g.tex(`\\textcolor{${P.gold}}{\\mathbb{E}[X]}`, pex, S55_AX.y0 + 54, 26, 'formula', {a: revA * 0.96});
  }

  // Linear tangent sanity check (f'' = 0): crisp cyan tangent line at xE
  if (tLin > 0.005) {
    const slope = 1 / xE;
    const tx0 = 1.05;
    const tx1 = 5.65;
    const ty0 = logEx + slope * (tx0 - xE);
    const ty1 = logEx + slope * (tx1 - xE);
    g.line(
      [S55_AX.px(tx0), S55_AX.py(ty0), mix(S55_AX.px(tx0), S55_AX.px(tx1), tLin), mix(S55_AX.py(ty0), S55_AX.py(ty1), tLin)],
      P.cyan,
      2.6,
      tLin * 0.82,
      false,
      false,
      true,
      8,
    );
    g.tex(`\\textcolor{${P.cyan}}{f'' = 0}`, S55_AX.px(2.05), S55_AX.py(1.78), 26, 'formula', {
      a: tLin * 0.92,
    });
  }
}

// ===========================================================================
// s56 · COTTON-PAPER PLATE #3 · Jensen's Inequality & EM Lower Bound (2508f)
// Archival 300gsm cotton rag + watercolor washes + fountain-pen ink (0 CJK!)
// ===========================================================================
function paintS56(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tEm = on(b, 'emFramework', 48);
  const wConv = on(b, 'convexJ', 52);
  const wConc = on(b, 'concaveJ', 52);
  const tAxioms = on(b, 'axioms', 48);
  const wGlob = on(b, 'globalBound', 50);
  const wLoc = on(b, 'localEq', 50);

  // Tactile physical cotton-sheet settle over first 48f, then 100% locked identity (0 jitter!)
  const settle = ease(clamp(b.frame / 48));
  if (settle < 0.9999) {
    g.camera(mix(1.015, 1.0, settle), 0, mix(-8, 0, settle), [960, 470]);
  }

  // 300gsm Arches archival cotton rag sheet (x in [140, 1780], y in [96, 848]; 85.4% W, 84.5% H)
  const px = 140;
  const py = 96;
  const pw = 1640;
  const ph = 752;
  g.paper([px, py, pw, ph], intro, 22960);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;
  const prus = PAPER_INK.prussian;
  const emer = PAPER_INK.emerald;
  const verm = PAPER_INK.vermilion;
  const ochr = PAPER_INK.ochre;

  // --- Masthead + Double Booktabs Rule ---
  safeText(g, "Jensen's Inequality & EM Lower Bound", 960, 146, 31, 'anchor', {
    color: ink,
    a: intro * 0.96,
    weight: 700,
  });
  g.booktabsRule(208, 1712, 182, ruleInk, {
    a: intro * 0.86,
    t: ease(clamp(b.frame / 48)),
    double: true,
    seed: 601,
  });

  // =========================================================================
  // UPPER REGISTER: Convex Jensen (Left) & Concave Log Reversal (Right)
  // =========================================================================
  // Left Panel: Convex Jensen (Prussian blue watercolor wash)
  const convBoxA = Math.max(intro * 0.68, tEm * 0.85, wConv);
  g.watercolor([226, 206, 712, 198], PAPER_INK.prussianWash, {
    a: convBoxA * mix(0.28, 0.46, wConv),
    t: ease(clamp((b.frame - 12) / 48)),
    style: 'wash',
    seed: 613,
    pooling: 0.72,
  });
  g.watercolor([216, 208, 7.5, 194], prus, {
    a: convBoxA * 0.94,
    t: 1,
    style: 'bar',
    seed: 617,
    pooling: 0.86,
  });
  safeText(g, "Jensen's Inequality", 246, 240, 23, 'anchor', {
    color: prus,
    a: convBoxA * 0.96,
    align: 'left',
    weight: 700,
  });
  if (wConv > 0.005) {
    g.tex(
      `\\textcolor{${ochr}}{\\mathbb{E}[f(X)]} \\;\\ge\\; \\textcolor{${prus}}{f(\\mathbb{E}[X])}`,
      582,
      308,
      38,
      'formula',
      {color: ink, a: clamp(wConv * 2.0), write: wConv, ink: 'fountain'},
    );
  }
  g.tex(`\\text{Convex } f:\\quad f''(x) \\ge 0`, 582, 372, 24, 'formula', {
    color: sepia,
    a: Math.max(convBoxA * 0.55, wConv * 0.92),
    ink: 'fountain',
  });

  // Right Panel: Concave Log Reversal (Sage / Emerald watercolor wash)
  const concBoxA = Math.max(intro * 0.56, tEm * 0.75, wConc);
  g.watercolor([984, 206, 712, 198], PAPER_INK.emeraldWash, {
    a: concBoxA * mix(0.26, 0.46, wConc),
    t: ease(clamp((b.frame - 22) / 48)),
    style: 'wash',
    seed: 631,
    pooling: 0.72,
  });
  g.watercolor([974, 208, 7.5, 194], emer, {
    a: concBoxA * 0.94,
    t: 1,
    style: 'bar',
    seed: 641,
    pooling: 0.86,
  });
  safeText(g, 'Concave Log Reversal', 1004, 240, 23, 'anchor', {
    color: emer,
    a: concBoxA * 0.96,
    align: 'left',
    weight: 700,
  });
  if (wConc > 0.005) {
    g.tex(
      `\\textcolor{${ochr}}{\\mathbb{E}[\\log X]} \\;\\le\\; \\textcolor{${emer}}{\\log(\\mathbb{E}[X])}`,
      1340,
      308,
      38,
      'formula',
      {color: ink, a: clamp(wConc * 2.0), write: wConc, ink: 'fountain'},
    );
  }
  g.tex(`\\text{Concave } \\log x:\\quad (\\log x)'' = -\\frac{1}{x^2} < 0`, 1340, 372, 23, 'formula', {
    color: sepia,
    a: Math.max(concBoxA * 0.50, wConc * 0.92),
    ink: 'fountain',
  });

  // Mid Horizontal Booktabs Rule
  g.booktabsRule(208, 1712, 430, ruleInk, {
    a: intro * 0.78,
    t: ease(clamp((b.frame - 24) / 48)),
    double: false,
    seed: 647,
  });

  // =========================================================================
  // LOWER REGISTER: EM Lower-Bound Axioms (Left) + Ink Tangent Arch (Right)
  // =========================================================================
  const lowerA = Math.max(intro * 0.48, tAxioms);
  safeText(g, 'EM Lower Bound', 224, 468, 25, 'anchor', {
    color: ink,
    a: lowerA * 0.96,
    align: 'left',
    weight: 700,
  });

  // Axiom 1: Global Lower Bound
  const ax1A = Math.max(lowerA * 0.58, wGlob);
  g.watercolor([226, 496, 822, 118], PAPER_INK.prussianWash, {
    a: ax1A * mix(0.24, 0.48, wGlob),
    t: Math.max(0.35 * intro, tAxioms),
    style: 'wash',
    seed: 653,
    pooling: 0.72,
  });
  g.watercolor([216, 498, 7.5, 114], prus, {
    a: ax1A * 0.94,
    t: 1,
    style: 'bar',
    seed: 659,
    pooling: 0.88,
  });
  safeText(g, 'Global Lower Bound', 246, 524, 21, 'anchor', {
    color: prus,
    a: ax1A * 0.94,
    align: 'left',
    weight: 700,
  });
  if (wGlob > 0.005) {
    g.tex(`\\textcolor{${prus}}{L_t(\\theta)} \\;\\le\\; \\textcolor{${emer}}{\\ell(\\theta)} \\qquad \\forall\\,\\theta`, 636, 572, 35, 'formula', {
      color: ink,
      a: clamp(wGlob * 2.0),
      write: wGlob,
      ink: 'fountain',
    });
  }

  // Axiom 2: Exact Tangency at Current Iterate
  const ax2A = Math.max(lowerA * 0.48, wLoc);
  g.watercolor([226, 638, 822, 118], PAPER_INK.goldWash, {
    a: ax2A * mix(0.24, 0.52, wLoc),
    t: Math.max(0.35 * intro, tAxioms),
    style: 'wash',
    seed: 661,
    pooling: 0.74,
  });
  g.watercolor([216, 640, 7.5, 114], verm, {
    a: ax2A * 0.94,
    t: 1,
    style: 'bar',
    seed: 673,
    pooling: 0.88,
  });
  safeText(g, 'Exact Tangency', 246, 666, 21, 'anchor', {
    color: verm,
    a: ax2A * 0.94,
    align: 'left',
    weight: 700,
  });
  if (wLoc > 0.005) {
    g.tex(`\\textcolor{${prus}}{L_t(\\theta^{(t)})} \\;=\\; \\textcolor{${emer}}{\\ell(\\theta^{(t)})}`, 636, 714, 35, 'formula', {
      color: ink,
      a: clamp(wLoc * 2.0),
      write: wLoc,
      ink: 'fountain',
    });
  }

  // Vertical Hand-Ruled Divider between Axioms and Tangent Arch Sketch
  g.inkLine([1092, 454, 1092, 774], ruleInk, {
    st: 1.2,
    a: intro * 0.56,
    t: ease(clamp((b.frame - 28) / 52)),
    wobble: 0.4,
    wetTip: false,
    seed: 677,
  });

  // --- Lower-Right: Hand-Inked Archival Tangent Arch Diagram (x: 1134..1696, y: 464..774) ---
  const diagA = Math.max(intro * 0.65, tAxioms);
  g.watercolor([1136, 476, 558, 286], PAPER_INK.emeraldWash, {
    a: diagA * 0.22,
    t: ease(clamp((b.frame - 32) / 56)),
    style: 'wash',
    seed: 683,
    pooling: 0.60,
  });

  // Hand-inked axes inside sketch box
  const axL = 1168;
  const axR = 1676;
  const axB = 738;
  const axT = 492;
  g.inkLine([axL, axB, axR, axB], sepia, {
    st: 1.8,
    a: diagA * 0.85,
    t: ease(clamp((b.frame - 24) / 48)),
    arrow: true,
    wobble: 0.45,
    wetTip: false,
    seed: 691,
  });
  g.inkLine([axL, axB, axL, axT], sepia, {
    st: 1.8,
    a: diagA * 0.85,
    t: ease(clamp((b.frame - 24) / 48)),
    arrow: true,
    wobble: 0.45,
    wetTip: false,
    seed: 701,
  });

  // Non-convex true log-likelihood ell(theta) drawn in botanical emerald fountain-pen ink
  const ellDraw = Math.max(0.35 * intro, tAxioms);
  g.inkBezier([1188, 692], [1285, 598], [1375, 496], [1480, 526], emer, {
    st: 3.0,
    a: diagA * 0.96,
    t: ellDraw,
    wobble: 0.65,
    wetTip: true,
    seed: 709,
  });
  g.inkBezier([1480, 526], [1542, 544], [1602, 560], [1660, 504], emer, {
    st: 3.0,
    a: diagA * 0.96,
    t: ellDraw,
    wobble: 0.65,
    wetTip: true,
    seed: 719,
  });
  g.tex(`\\textcolor{${emer}}{\\ell(\\theta)}`, 1622, 486, 26, 'formula', {
    a: diagA * 0.96,
    ink: 'fountain',
  });

  // Concave lower bound L_t(theta) kissing ell(theta) tangentially at (1296, 608)!
  const archDraw = Math.max(0.25 * intro, wGlob);
  // Left branch of L_t from (1222, 726) up through tangency (1296, 608) to peak (1418, 560) and down to (1578, 726)
  g.inkBezier([1222, 726], [1274, 604], [1346, 560], [1418, 560], prus, {
    st: 2.8,
    a: Math.max(diagA * 0.55, wGlob) * 0.96,
    t: archDraw,
    wobble: 0.55,
    wetTip: true,
    seed: 727,
  });
  g.inkBezier([1418, 560], [1484, 560], [1534, 626], [1578, 726], prus, {
    st: 2.8,
    a: Math.max(diagA * 0.55, wGlob) * 0.96,
    t: archDraw,
    wobble: 0.55,
    wetTip: true,
    seed: 733,
  });
  g.tex(`\\textcolor{${prus}}{L_t(\\theta)}`, 1604, 648, 25, 'formula', {
    a: Math.max(diagA * 0.55, wGlob) * 0.96,
    ink: 'fountain',
  });

  // Tangency point (1296, 608) drop line & vermilion dot
  const tanX = 1296;
  const tanY = 608;
  const tanA = Math.max(diagA * 0.5, wLoc);
  g.inkLine([tanX, axB, tanX, tanY], verm, {
    st: 1.8,
    a: tanA * 0.85,
    t: Math.max(0.4, wLoc),
    dashed: true,
    wobble: 0.4,
    wetTip: false,
    seed: 739,
  });
  g.dot(tanX, tanY, 6.2, verm, tanA * 0.98, false, 0);
  drawRing(g, tanX, tanY, 12, verm, {st: 2.0, a: tanA * 0.85, glow: 0});
  g.tex(`\\textcolor{${verm}}{\\theta^{(t)}}`, tanX, axB + 26, 24, 'formula', {
    a: tanA * 0.96,
    ink: 'fountain',
  });

  // Archival bottom-right citation (strictly inside cotton sheet, y = 822 << 890)
  safeText(g, 'Ma & Ng, CS229 Notes, Ch. 11.2–11.3, pp. 153–156', px + pw - 52, py + ph - 26, 19, 'source', {
    color: sepia,
    a: intro * 0.90,
    align: 'right',
  });
}

// ===========================================================================
// s57 · Universal Latent-Variable Log-Likelihood Objective (2536f)
// ===========================================================================
function paintS57(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tBundle = on(b, 'bundle', 70);
  const tTheta = on(b, 'theta', 56);
  const tIid = on(b, 'iid', 52);
  const wLik = on(b, 'logLik', 54);
  const wMarg = on(b, 'marginal', 54);
  const tCont = on(b, 'continuous', 52);

  // --- Upper Parameter Convergence Stage: (phi, mu, Sigma) -> theta ---
  const medY = 178;
  const phiX = mix(520, 868, tBundle);
  const muX = 960;
  const sigX = mix(1400, 1052, tBundle);

  // Delicate outer convergence rails (main: true, spanning wide horizontal stage)
  g.bezier([260, 290], [420, 178], [640, 178], [740, 178], P.cyan, {
    st: 1.8,
    a: intro * 0.34,
    t: Math.max(0.45, tBundle),
    dashed: true,
    main: true,
  });
  g.bezier([1660, 290], [1500, 178], [1280, 178], [1180, 178], P.magenta, {
    st: 1.8,
    a: intro * 0.34,
    t: Math.max(0.45, tBundle),
    dashed: true,
    main: true,
  });

  // Individual parameter rings fade smoothly as they merge into golden vector theta
  const [aIndiv, aMerged] = crossfade(tTheta);
  if (aIndiv > 0.01) {
    drawRing(g, phiX, medY, 44, P.cyan, {st: 2.8, a: intro * aIndiv * 0.92, glow: 10, main: true});
    g.tex(`\\textcolor{${P.cyan}}{\\phi}`, phiX, medY, 36, 'formula', {a: intro * aIndiv * 0.98});

    drawRing(g, muX, medY, 44, P.green, {st: 2.8, a: intro * aIndiv * 0.92, glow: 10, main: true});
    g.tex(`\\textcolor{${P.green}}{\\mu}`, muX, medY, 36, 'formula', {a: intro * aIndiv * 0.98});

    drawRing(g, sigX, medY, 44, P.magenta, {st: 2.8, a: intro * aIndiv * 0.92, glow: 10, main: true});
    g.tex(`\\textcolor{${P.magenta}}{\\Sigma}`, sigX, medY, 36, 'formula', {a: intro * aIndiv * 0.98});
  }

  if (aMerged > 0.01) {
    // Luminous golden envelope around unified theta = (phi, mu, Sigma)
    drawEllipse(g, 960, medY, 248, 52, {
      fill: P.gold,
      line: P.gold,
      st: 2.4,
      a: aMerged * 0.94,
      fillAlpha: 0.09,
      glow: 12,
      main: true,
    });
    g.tex(
      `\\textcolor{${P.gold}}{\\theta} = (\\textcolor{${P.cyan}}{\\phi},\\; \\textcolor{${P.green}}{\\mu},\\; \\textcolor{${P.magenta}}{\\Sigma})`,
      960,
      medY,
      38,
      'formula',
      {a: aMerged * 0.98, glow: 8},
    );
  }

  // --- i.i.d. Sample Constellation Feeding the Sum ---
  const iidA = Math.max(intro * 0.42, tIid);
  const sampleXs = [260, 420, 580, 740, 1180, 1340, 1500, 1660];
  const sampleY = 332;
  g.line([230, sampleY, 1690, sampleY], P.axis, 1.4, iidA * 0.36, false, true, true);
  for (let i = 0; i < sampleXs.length; i++) {
    const sx = sampleXs[i];
    drawGlowDot(g, sx, sampleY, 6.2, P.lightCyan, {a: iidA * 0.92, glow: 10});
    // Delicate feeding Bezier filament toward centerpiece objective
    g.bezier([sx, sampleY + 10], [sx, 396], [960, 388], [960, 434], P.blue, {
      st: 1.5,
      a: iidA * 0.34,
      t: Math.max(0.4, wLik),
    });
  }
  safeText(g, 'i.i.d. Sum', 960, sampleY, 26, 'anchor', {
    color: P.gold,
    a: iidA * 0.96,
    weight: 700,
  });
  g.tex(`\\textcolor{${P.gloss}}{x^{(1)}}`, 260, sampleY - 34, 24, 'formula', {a: iidA * 0.85});
  g.tex(`\\textcolor{${P.gloss}}{x^{(n)}}`, 1660, sampleY - 34, 24, 'formula', {a: iidA * 0.85});

  // --- Centerpiece Log-Likelihood & Latent-Variable Expansion ---
  // Clean horizontal structural rails framing the universal objective (main: true for apparatus height!)
  const frameA = Math.max(intro * 0.35, wLik);
  g.line([230, 436, 1690, 436], P.axis, 1.4, frameA * 0.42, false, true);
  g.line([230, 686, 1690, 686], P.axis, 1.4, frameA * 0.42, false, true);

  if (wLik > 0.005) {
    g.tex(
      `\\textcolor{${P.green}}{\\ell(\\theta)} = \\sum_{i=1}^{n} \\log p\\bigl(x^{(i)};\\, \\textcolor{${P.gold}}{\\theta}\\bigr)`,
      960,
      504,
      42,
      'formula',
      {a: clamp(wLik * 1.8), write: wLik, glow: 8},
    );
  }
  if (wMarg > 0.005) {
    g.tex(
      `= \\sum_{i=1}^{n} \\log \\textcolor{${P.cyan}}{\\sum_{z^{(i)}}} p\\bigl(x^{(i)},\\, \\textcolor{${P.cyan}}{z^{(i)}};\\, \\textcolor{${P.gold}}{\\theta}\\bigr)`,
      960,
      622,
      42,
      'formula',
      {a: clamp(wMarg * 1.8), write: wMarg, glow: 8},
    );
  }

  // Subtle visual toggle below showing discrete sum <-> continuous integral over z
  if (tCont > 0.005) {
    g.line([960, 694, 960, 738], P.purple, 2.0, tCont * 0.72, true, false, true);
    g.tex(
      `\\textcolor{${P.cyan}}{\\sum_{z^{(i)}}} \\;\\longleftrightarrow\\; \\textcolor{${P.purple}}{\\int dz^{(i)}}`,
      960,
      790,
      36,
      'formula',
      {a: tCont * 0.96, glow: 10},
    );
    safeText(g, 'Discrete', 762, 790, 23, 'anchor', {color: P.cyan, a: tCont * 0.88, align: 'right'});
    safeText(g, 'Continuous', 1158, 790, 23, 'anchor', {color: P.purple, a: tCont * 0.88, align: 'left'});
  }
}

// ===========================================================================
// s58 · Chris Re's Signature EM Tangent-Arch Climbing Hero Animation (2600f)
// ===========================================================================
const S58_AX = createAxes2D({
  x0: 176,
  y0: 774,
  x1: 1744,
  y1: 204,
  xRange: [0.2, 9.8],
  yRange: [0, 6.25],
});

function paintS58(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tLand = on(b, 'landscape', 54);
  const tTh0 = on(b, 'theta0', 48);
  const tE0 = on(b, 'eStep0', 52);
  const tArch0 = on(b, 'arch0', 60);
  const tTan0 = on(b, 'tangent0', 48);
  const tM0 = on(b, 'mStep0', 52);
  const tPeak0 = on(b, 'peak0', 58);
  const tLift1 = on(b, 'lift1', 54);
  const tArch1 = on(b, 'arch1', 64);
  const tClimb1 = onAt(b, 2350, 72); // climbs cleanly to theta^(2) and settles by frame 2422!

  // Top Floating Iterate Progression (single-call g.tex)
  const progA = Math.max(tTh0 * 0.85, tPeak0, tClimb1);
  if (progA > 0.005) {
    g.tex(
      `\\textcolor{${P.cyan}}{\\theta^{(0)}} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{\\theta^{(1)}} \\;\\longrightarrow\\; \\textcolor{${P.magenta}}{\\theta^{(2)}}`,
      960,
      108,
      38,
      'formula',
      {a: progA * 0.96, glow: 8},
    );
  }

  // Primary 2D Coordinate Plane
  drawAxes2D(g, S58_AX, {
    a: intro * 0.90,
    xTicks: [],
    yTicks: [],
    gridAlpha: 0,
    main: true,
  });
  g.tex(`\\theta`, S58_AX.x1 + 38, S58_AX.y0 + 2, 28, 'formula', {color: P.gloss, a: intro * 0.92});

  // Luminous Emerald Non-Convex Log-Likelihood Landscape ell(theta)
  drawCurve2D(g, S58_AX, ell, {
    steps: 140,
    color: P.green,
    st: 4.6,
    a: intro * 0.98,
    t: Math.max(0.28 * intro, tLand),
    glow: 14,
    xMin: 0.4,
    xMax: 9.65,
    main: true,
  });
  g.tex(`\\textcolor{${P.green}}{\\ell(\\theta)}`, S58_AX.px(8.98), S58_AX.py(ell(8.98)) - 34, 34, 'formula', {
    a: Math.max(intro * 0.72, tLand),
    glow: 10,
  });

  // --- Step 0: Initial Guess theta^(0) & E-Step Concave Arch L_0(theta) ---
  const x0 = S58_AX.px(EM_TH0);
  const y0 = S58_AX.py(ell(EM_TH0));

  if (tArch0 > 0.005) {
    // Subtle translucent cyan fill under L_0(theta)
    drawArchFill(g, S58_AX, L0, 0.55, 6.2, 0.02, {
      fill: P.blue,
      fill2: P.cyan,
      a: tArch0 * 0.92,
      fillAlpha: 0.14,
    });
    drawCurve2D(g, S58_AX, L0, {
      steps: 96,
      color: P.cyan,
      st: 3.6,
      a: tArch0 * 0.98,
      t: tArch0,
      glow: 12,
      xMin: 0.55,
      xMax: 6.2,
      main: false,
    });
    g.tex(`\\textcolor{${P.cyan}}{L_0(\\theta)}`, S58_AX.px(5.05), S58_AX.py(0.68), 30, 'formula', {
      a: tArch0 * 0.96,
      glow: 8,
    });
  }

  if (tTh0 > 0.005) {
    g.line([x0, S58_AX.y0, x0, mix(S58_AX.y0, y0, tTh0)], P.cyan, 2.4, tTh0 * 0.88, false, false, true, 6);
    g.dot(x0, S58_AX.y0, 5.5, P.cyan, tTh0 * 0.96);
    drawGlowDot(g, x0, y0, 7.6, P.cyan, {a: tTh0 * 0.98, glow: 14});
    if (tTan0 > 0.01) {
      drawRing(g, x0, y0, 15, P.gold, {st: 2.4, a: tTan0 * 0.92, glow: 10});
    }
    g.tex(`\\textcolor{${P.cyan}}{\\theta^{(0)}}`, x0, S58_AX.y0 + 38, 28, 'formula', {a: tTh0 * 0.98});
  }

  // Sparse E-Step callout above L_0 tangency
  const eBadgeA = windowAt(b, 846, 1560, 32, 36);
  if (eBadgeA > 0.005) {
    safeText(g, 'E-Step', x0 - 18, y0 - 76, 26, 'anchor', {
      color: P.cyan,
      a: eBadgeA * 0.96,
      weight: 700,
    });
  }

  // --- M-Step 0: Jump to Peak of L_0 at theta^(1), then lift straight up to ell(theta^(1)) ---
  const x1 = S58_AX.px(EM_TH1);
  const y1Low = S58_AX.py(L0(EM_TH1));
  const y1High = S58_AX.py(ell(EM_TH1));

  if (tPeak0 > 0.005) {
    // Horizontal golden sweep along x-axis from theta^(0) -> theta^(1)
    g.line([x0, S58_AX.y0 - 4, mix(x0, x1, tPeak0), S58_AX.y0 - 4], P.gold, 3.0, tPeak0 * 0.85, true, false, false, 10);
    // Golden vertical beam rising to L_0's exact peak!
    g.line([x1, S58_AX.y0, x1, mix(S58_AX.y0, y1Low, tPeak0)], P.gold, 2.8, tPeak0 * 0.94, false, false, true, 8);
    g.dot(x1, S58_AX.y0, 5.8, P.gold, tPeak0 * 0.98);
    drawGlowDot(g, x1, y1Low, 7.6, P.gold, {a: tPeak0 * 0.98, glow: 14});
    g.tex(`\\textcolor{${P.gold}}{\\theta^{(1)}}`, x1, S58_AX.y0 + 38, 28, 'formula', {a: tPeak0 * 0.98});
  }

  const mBadgeA = windowAt(b, 1554, 2140, 32, 36);
  if (mBadgeA > 0.005) {
    safeText(g, 'M-Step', x1, y1Low - 68, 26, 'anchor', {
      color: P.gold,
      a: mBadgeA * 0.96,
      weight: 700,
    });
  }

  // Straight vertical lift from L_0(theta^(1)) up to ell(theta^(1))
  if (tLift1 > 0.005) {
    g.line([x1, y1Low, x1, mix(y1Low, y1High, tLift1)], P.gold, 3.8, tLift1 * 0.98, true, false, false, 14);
    drawGlowDot(g, x1, y1High, 7.8, P.magenta, {a: tLift1 * 0.98, glow: 14});
    drawRing(g, x1, y1High, 15, P.magenta, {st: 2.2, a: tLift1 * 0.90, glow: 10});
  }

  // --- Step 1: Fresh Tight Magenta Arch L_1(theta) Tangent at theta^(1) & Climb to theta^(2) ---
  if (tArch1 > 0.005) {
    drawArchFill(g, S58_AX, L1, 1.55, 6.85, 0.02, {
      fill: P.purple,
      fill2: P.magenta,
      a: tArch1 * 0.92,
      fillAlpha: 0.14,
    });
    drawCurve2D(g, S58_AX, L1, {
      steps: 96,
      color: P.magenta,
      st: 3.8,
      a: tArch1 * 0.98,
      t: tArch1,
      glow: 12,
      xMin: 1.55,
      xMax: 6.85,
      main: false,
    });
    g.tex(`\\textcolor{${P.magenta}}{L_1(\\theta)}`, S58_AX.px(6.48), S58_AX.py(2.22), 30, 'formula', {
      a: tArch1 * 0.96,
      glow: 8,
    });
  }

  // Climb to theta^(2) = argmax L_1(theta) and up to ell(theta^(2))
  if (tClimb1 > 0.005) {
    const x2 = S58_AX.px(EM_TH2);
    const y2Low = S58_AX.py(L1(EM_TH2));
    const y2High = S58_AX.py(ell(EM_TH2));
    const leg1 = ease(clamp(tClimb1 / 0.55));
    const leg2 = ease(clamp((tClimb1 - 0.50) / 0.50));
    g.line([x2, S58_AX.y0, x2, mix(S58_AX.y0, y2Low, leg1)], P.magenta, 2.6, leg1 * 0.92, false, false, true, 8);
    g.dot(x2, S58_AX.y0, 5.8, P.magenta, leg1 * 0.98);
    drawGlowDot(g, x2, y2Low, 7.2, P.magenta, {a: leg1 * 0.96, glow: 12});
    if (leg2 > 0.005) {
      g.line([x2, y2Low, x2, mix(y2Low, y2High, leg2)], P.gold, 3.6, leg2 * 0.98, true, false, false, 12);
      drawGlowDot(g, x2, y2High, 7.8, P.green, {a: leg2 * 0.98, glow: 14});
      drawRing(g, x2, y2High, 15, P.gold, {st: 2.4, a: leg2 * 0.92, glow: 10});
    }
    g.tex(`\\textcolor{${P.magenta}}{\\theta^{(2)}}`, x2, S58_AX.y0 + 38, 28, 'formula', {a: leg1 * 0.98});
  }
}

// ===========================================================================
// s59 · Monotone Ascent Proof & Local vs. Global Peak (2412f)
// ===========================================================================
function paintS59(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const wChain = on(b, 'ineq1', 56);
  const tStep1 = on(b, 'ineq1', 48);
  const tStep2 = on(b, 'ineq2', 48);
  const tStep3 = on(b, 'ineq3', 48);
  const tNever = on(b, 'neverDec', 50);
  const tPan = on(b, 'notGlobal', 110); // smooth horizontal viewport pan revealing taller distant peak!
  const tLocal = on(b, 'localMax', 48);

  // Smooth internal plot-window pan: starts zoomed on [0.6, 5.8] for crisp proof geometry,
  // then pans smoothly to [1.1, 9.7] during notGlobal (1926..2036, settled well before 2320!)
  const ax = createAxes2D({
    x0: 108,
    y0: 768,
    x1: 1030,
    y1: 218,
    xRange: [mix(0.6, 1.15, tPan), mix(5.85, 9.75, tPan)],
    yRange: [0, 6.35],
  });

  // --- Left Stage: EM Tangent Arch Proof & Landscape Pan ---
  drawAxes2D(g, ax, {
    a: intro * 0.90,
    xTicks: [],
    yTicks: [],
    gridAlpha: 0,
    main: true,
  });
  g.tex(`\\theta`, ax.x1 + 30, ax.y0 + 2, 26, 'formula', {color: P.gloss, a: intro * 0.9});

  // Non-convex landscape ell(theta) clipped cleanly to live viewport xRange
  const [vxMin, vxMax] = ax.xRange;
  drawCurve2D(g, ax, ell, {
    steps: 132,
    color: P.green,
    st: 4.4,
    a: intro * 0.98,
    glow: 12,
    xMin: vxMin + 0.05,
    xMax: vxMax - 0.05,
    main: true,
  });

  // Tangent lower bound L_t(theta) (using EM_TH0 -> EM_TH1 pair for maximally legible vertical gaps!)
  const archXMin = Math.max(vxMin + 0.05, 0.75);
  const archXMax = Math.min(vxMax - 0.05, 6.28);
  drawArchFill(g, ax, L0, archXMin, archXMax, 0.02, {
    fill: P.blue,
    fill2: P.cyan,
    a: intro * 0.85,
    fillAlpha: 0.14,
  });
  drawCurve2D(g, ax, L0, {
    steps: 88,
    color: P.cyan,
    st: 3.6,
    a: intro * 0.96,
    glow: 10,
    xMin: archXMin,
    xMax: archXMax,
    main: false,
  });

  // Key coordinates for theta^(t) = EM_TH0 and theta^(t+1) = EM_TH1
  const xt = ax.px(EM_TH0);
  const yt = ax.py(ell(EM_TH0));
  const xt1 = ax.px(EM_TH1);
  const yL1 = ax.py(L0(EM_TH1));
  const yEll1 = ax.py(ell(EM_TH1));

  // Vertical guides & axis labels
  g.line([xt, ax.y0, xt, yt], P.white, 2.0, intro * 0.65, false, false, true);
  g.line([xt1, ax.y0, xt1, yL1], P.cyan, 2.0, intro * 0.65, false, false, true);
  g.tex(`\\textcolor{${P.white}}{\\theta^{(t)}}`, xt, ax.y0 + 36, 25, 'formula', {a: intro * 0.94});
  g.tex(`\\textcolor{${P.gold}}{\\theta^{(t+1)}}`, xt1, ax.y0 + 36, 25, 'formula', {a: intro * 0.94});

  // Proof Step 3: Tangency halo at (theta^(t), ell(theta^(t)))
  drawGlowDot(g, xt, yt, 7.2, P.white, {a: intro * 0.96, glow: 10});
  if (tStep3 > 0.005) {
    drawRing(g, xt, yt, 16, P.white, {st: 2.6, a: tStep3 * 0.96, glow: 12});
  }

  // Proof Step 2: M-step climb from L_t(theta^(t)) up to peak L_t(theta^(t+1))
  drawGlowDot(g, xt1, yL1, 7.2, P.cyan, {a: intro * 0.96, glow: 10});
  if (tStep2 > 0.005) {
    // Horizontal reference dashed line at height L_t(theta^(t)) across to xt1 + glowing gold vertical rise arrow
    g.line([xt, yt, xt1, yt], P.gold, 1.8, tStep2 * 0.70, false, false, true);
    g.line([xt1 - 14, yt, xt1 - 14, mix(yt, yL1, tStep2)], P.gold, 4.0, tStep2 * 0.96, true, false, false, 12);
  }

  // Proof Step 1: Global lower-bound lift from L_t(theta^(t+1)) up to ell(theta^(t+1))
  drawGlowDot(g, xt1, yEll1, 7.6, P.green, {a: intro * 0.96, glow: 12});
  if (tStep1 > 0.005) {
    g.line([xt1, yL1, xt1, mix(yL1, yEll1, tStep1)], P.green, 4.2, tStep1 * 0.98, true, false, false, 14);
  }

  // Local peak crown & distant taller global peak revealed as viewport pans right!
  const locX = ax.px(EM_LOCAL_PEAK);
  const locY = ax.py(ell(EM_LOCAL_PEAK));
  const locMarkA = Math.max(tPan * 0.75, tLocal);
  if (locMarkA > 0.01 && locX < ax.x1 - 20) {
    drawGlowDot(g, locX, locY, 7.4, P.gold, {a: locMarkA * 0.96, glow: 12});
    drawRing(g, locX, locY, 15, P.gold, {st: 2.2, a: locMarkA * 0.9, glow: 10});
    safeText(g, 'Local Peak', locX, locY - 38, 24, 'anchor', {
      color: P.gold,
      a: locMarkA * 0.96,
      weight: 700,
    });
  }

  if (tPan > 0.45) {
    const globA = ease(clamp((tPan - 0.45) / 0.55));
    const globX = ax.px(EM_GLOBAL_PEAK);
    const globY = ax.py(ell(EM_GLOBAL_PEAK));
    if (globX <= ax.x1 + 4) {
      drawGlowDot(g, globX, globY, 8.2, P.coral, {a: globA * 0.98, glow: 14});
      drawRing(g, globX, globY, 17, P.coral, {st: 2.4, a: globA * 0.92, glow: 12});
      // Dashed horizontal comparison bar showing global peak strictly exceeds local peak
      g.line([locX, locY, globX, locY], P.axis, 1.5, globA * 0.55, false, false, true);
      g.line([globX, locY, globX, globY], P.coral, 2.8, globA * 0.85, true, false, true, 8);
      safeText(g, 'Higher Peak', globX - 18, globY - 36, 24, 'anchor', {
        color: P.coral,
        a: globA * 0.96,
        weight: 700,
      });
    }
  }

  // --- Right Proof Column: Exact Monotone Ascent Chain (x: 1090..1860) ---
  // Clean subtle structural accent rail (main: true for balanced horizontal visual span)
  g.line([1106, 250, 1844, 250], P.axis, 1.4, intro * 0.42, false, true);
  g.line([1106, 738, 1844, 738], P.axis, 1.4, intro * 0.42, false, true);

  safeText(g, 'Monotone Ascent', 1475, 206, 30, 'anchor', {
    color: P.green,
    a: Math.max(intro * 0.72, tNever),
    weight: 700,
  });

  if (wChain > 0.005) {
    g.tex(`\\textcolor{${P.green}}{\\ell(\\theta^{(t+1)})} \\ge \\textcolor{${P.cyan}}{L_t(\\theta^{(t+1)})} \\ge \\textcolor{${P.gold}}{L_t(\\theta^{(t)})} = \\textcolor{${P.white}}{\\ell(\\theta^{(t)})}`, 1475, 336, 30, 'formula', {
      a: clamp(wChain * 1.8),
      write: wChain,
      glow: 8,
    });
  }

  // Three sparse, color-coded step justifications stacked cleanly below with generous spacing
  if (tStep1 > 0.005) {
    g.dot(1136, 436, 6.2, P.green, tStep1 * 0.96, false, 10);
    safeText(g, 'Lower bound', 1160, 436, 23, 'anchor', {color: P.green, a: tStep1 * 0.94, align: 'left', weight: 700});
    g.tex(`\\textcolor{${P.green}}{\\ell(\\theta^{(t+1)}) \\ge L_t(\\theta^{(t+1)})}`, 1830, 436, 25, 'formula', {
      align: 'right',
      a: tStep1 * 0.96,
    });
  }
  if (tStep2 > 0.005) {
    g.dot(1136, 510, 6.2, P.gold, tStep2 * 0.96, false, 10);
    safeText(g, 'M-step max', 1160, 510, 23, 'anchor', {color: P.gold, a: tStep2 * 0.94, align: 'left', weight: 700});
    g.tex(`\\textcolor{${P.cyan}}{L_t(\\theta^{(t+1)})} \\ge \\textcolor{${P.gold}}{L_t(\\theta^{(t)})}`, 1830, 510, 25, 'formula', {
      align: 'right',
      a: tStep2 * 0.96,
    });
  }
  if (tStep3 > 0.005) {
    g.dot(1136, 584, 6.2, P.white, tStep3 * 0.96, false, 10);
    safeText(g, 'Tangency', 1160, 584, 23, 'anchor', {color: P.white, a: tStep3 * 0.94, align: 'left', weight: 700});
    g.tex(`\\textcolor{${P.gold}}{L_t(\\theta^{(t)})} = \\textcolor{${P.white}}{\\ell(\\theta^{(t)})}`, 1830, 584, 25, 'formula', {
      align: 'right',
      a: tStep3 * 0.96,
    });
  }

  // Final boxed-free glowing monotonic summary
  if (tNever > 0.005) {
    g.tex(
      `\\textcolor{${P.green}}{\\ell(\\theta^{(t+1)}) \\;\\ge\\; \\ell(\\theta^{(t)})}`,
      1475,
      684,
      38,
      'formula',
      {a: tNever * 0.98, glow: 12},
    );
  }
}

// ===========================================================================
// s60 · Grand Synthesis Panorama & Preview of ELBO (2853f + 90f hold)
// ===========================================================================
function paintS60(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tKm = on(b, 'kmeans', 56);
  const tGmm = on(b, 'gmm', 56);
  const tEm = on(b, 'em', 56);
  const tVarQ = on(b, 'varQ', 52);
  const wElbo = on(b, 'elbo', 60);
  const wTight = on(b, 'tight', 52);

  // --- Top Centered Hero Preview Equation: ELBO ---
  if (wElbo > 0.005) {
    g.tex(
      `\\textcolor{${P.green}}{\\log p(x; \\theta)} \\;\\ge\\; \\sum_{z} \\textcolor{${P.gold}}{Q(z)} \\log \\frac{p(x, z; \\theta)}{\\textcolor{${P.gold}}{Q(z)}}`,
      960,
      146,
      42,
      'formula',
      {a: clamp(wElbo * 1.8), write: wElbo, glow: 10},
    );
    safeText(g, 'ELBO', 1485, 146, 26, 'anchor', {
      color: P.gold,
      a: wElbo * 0.94,
      align: 'left',
      weight: 700,
    });
  }

  // Exact posterior tightness identity beneath ELBO
  if (wTight > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{Q(z)} = p\\bigl(z \\mid x;\\, \\theta^{(t)}\\bigr)`,
      960,
      244,
      32,
      'formula',
      {a: clamp(wTight * 1.8), write: wTight, glow: 8},
    );
  }

  // --- Three Luminous Geometric Emblems Aligned Left-to-Right (y = 548, r = 186) ---
  const cy = 548;
  const R = 186;
  const cx1 = 360;
  const cx2 = 960;
  const cx3 = 1560;

  // Upward golden convergence filaments sweeping into the floating ELBO theorem
  const convA = Math.max(tVarQ * 0.55, wElbo);
  if (convA > 0.005) {
    g.bezier([cx1, cy - R - 10], [cx1 + 80, 290], [640, 250], [740, 212], P.cyan, {
      st: 2.0,
      a: convA * 0.48,
      t: convA,
      dashed: true,
      main: true,
    });
    g.bezier([cx2, cy - R - 10], [cx2, 315], [cx2, 290], [cx2, 274], P.magenta, {
      st: 2.0,
      a: convA * 0.48,
      t: convA,
      dashed: true,
      main: true,
    });
    g.bezier([cx3, cy - R - 10], [cx3 - 80, 290], [1280, 250], [1180, 212], P.green, {
      st: 2.0,
      a: convA * 0.48,
      t: convA,
      dashed: true,
      main: true,
    });
  }

  // =========================================================================
  // Emblem 1 (Left · cx=360): Crisp Voronoi Cells (k-Means)
  // =========================================================================
  const kmA = Math.max(intro * 0.72, tKm);
  drawEllipse(g, cx1, cy, R, R, {
    fill: P.blue,
    line: P.cyan,
    st: 2.6,
    a: kmA * 0.95,
    fillAlpha: 0.06,
    glow: 10,
    main: true,
  });
  // Crisp 3-way Voronoi boundary rays meeting at center (cx1, cy)
  const vRays: readonly Point[] = [
    [cx1, cy - R + 6],
    [cx1 - R * 0.85, cy + R * 0.48],
    [cx1 + R * 0.85, cy + R * 0.48],
  ];
  for (const [rx, ry] of vRays) {
    g.line([cx1, cy, rx, ry], P.gold, 2.4, kmA * 0.86, false, false, true, 8);
  }
  const kmCols = [P.cyan, P.coral, P.gold] as const;
  for (let c = 0; c < 3; c++) {
    for (const [ox, oy] of S60_KM_CLUSTERS[c]) {
      drawGlowDot(g, cx1 + ox, cy + oy, 5.2, kmCols[c], {a: kmA * 0.94, glow: 8});
    }
    const [mx, my] = S60_KM_CENTERS[c];
    drawRing(g, cx1 + mx, cy + my, 13, kmCols[c], {st: 2.4, a: kmA * 0.96, glow: 10});
    g.dot(cx1 + mx, cy + my, 4.0, P.white, kmA * 0.96);
  }
  safeText(g, 'k-Means', cx1, 796, 30, 'anchor', {
    color: P.cyan,
    a: kmA * 0.98,
    weight: 700,
  });

  // Spine Connector 1 -> 2
  const conn1A = Math.max(intro * 0.42, tGmm);
  g.bezier([cx1 + R + 18, cy], [610, cy - 34], [710, cy - 34], [cx2 - R - 18, cy], P.gold, {
    st: 3.0,
    a: conn1A * 0.92,
    t: Math.max(0.45, tGmm),
    arrow: true,
    glow: 10,
  });

  // =========================================================================
  // Emblem 2 (Center · cx=960): Soft Tilted Gaussian Ellipses (GMM)
  // =========================================================================
  const gmmA = Math.max(intro * 0.56, tGmm);
  drawEllipse(g, cx2, cy, R, R, {
    fill: P.purple,
    line: P.magenta,
    st: 2.6,
    a: gmmA * 0.95,
    fillAlpha: 0.06,
    glow: 10,
    main: true,
  });
  // Nested tilted Gaussian density contours (Component A: cyan/blue, Component B: magenta/purple)
  const shells = [1.0, 0.68, 0.38] as const;
  for (let s = 0; s < shells.length; s++) {
    const k = shells[s];
    drawEllipse(g, cx2 - 58, cy - 36, 94 * k, 52 * k, {
      rot: -0.44,
      fill: P.blue,
      fill2: P.cyan,
      line: P.lightCyan,
      st: 1.8,
      a: gmmA * 0.88,
      fillAlpha: 0.13 + s * 0.06,
      glow: s === 2 ? 10 : 4,
    });
    drawEllipse(g, cx2 + 56, cy + 40, 96 * k, 54 * k, {
      rot: 0.36,
      fill: P.purple,
      fill2: P.magenta,
      line: P.pink,
      st: 1.8,
      a: gmmA * 0.88,
      fillAlpha: 0.13 + s * 0.06,
      glow: s === 2 ? 10 : 4,
    });
  }
  for (const [ox, oy] of S60_GMM_DOTS_A) {
    drawGlowDot(g, cx2 + ox, cy + oy, 4.8, P.cyan, {a: gmmA * 0.92, glow: 6});
  }
  for (const [ox, oy] of S60_GMM_DOTS_B) {
    drawGlowDot(g, cx2 + ox, cy + oy, 4.8, P.magenta, {a: gmmA * 0.92, glow: 6});
  }
  // Soft overlap responsibility points ringed in gold
  for (const [ox, oy] of S60_GMM_DOTS_MID) {
    drawRing(g, cx2 + ox, cy + oy, 8.5, P.gold, {st: 2.0, a: gmmA * 0.9, glow: 8});
    drawGlowDot(g, cx2 + ox, cy + oy, 4.2, P.white, {a: gmmA * 0.95, glow: 6});
  }
  safeText(g, 'GMM', cx2, 796, 30, 'anchor', {
    color: P.magenta,
    a: gmmA * 0.98,
    weight: 700,
  });

  // Spine Connector 2 -> 3
  const conn2A = Math.max(intro * 0.42, tEm);
  g.bezier([cx2 + R + 18, cy], [1210, cy - 34], [1310, cy - 34], [cx3 - R - 18, cy], P.gold, {
    st: 3.0,
    a: conn2A * 0.92,
    t: Math.max(0.45, tEm),
    arrow: true,
    glow: 10,
  });

  // =========================================================================
  // Emblem 3 (Right · cx=1560): Climbing EM Tangent Lower Bounds (EM · ELBO)
  // =========================================================================
  const emA = Math.max(intro * 0.56, tEm);
  drawEllipse(g, cx3, cy, R, R, {
    fill: P.green,
    line: P.green,
    st: 2.6,
    a: emA * 0.95,
    fillAlpha: 0.06,
    glow: 10,
    main: true,
  });

  // Miniature exact EM tangent-arch graph inside Emblem 3
  const miniAx = createAxes2D({
    x0: cx3 - 134,
    y0: cy + 104,
    x1: cx3 + 134,
    y1: cy - 114,
    xRange: [0.8, 6.0],
    yRange: [0.2, 5.2],
  });
  drawCurve2D(g, miniAx, ell, {
    steps: 64,
    color: P.green,
    st: 3.6,
    a: emA * 0.98,
    glow: 10,
    xMin: 0.9,
    xMax: 5.9,
    main: false,
  });
  drawCurve2D(g, miniAx, (t) => lowerBound(t, EM_TH0, EM_C0), {
    steps: 48,
    color: P.cyan,
    st: 2.8,
    a: emA * 0.94,
    glow: 8,
    xMin: 1.0,
    xMax: 5.4,
    main: false,
  });
  drawCurve2D(g, miniAx, (t) => lowerBound(t, EM_TH1, EM_C1), {
    steps: 48,
    color: P.magenta,
    st: 2.8,
    a: emA * 0.94,
    glow: 8,
    xMin: 1.9,
    xMax: 5.7,
    main: false,
  });
  // Climbing golden vertical arrows inside Emblem 3
  const m1x = miniAx.px(EM_TH1);
  g.line([m1x, miniAx.py(L0(EM_TH1)), m1x, miniAx.py(ell(EM_TH1))], P.gold, 2.8, emA * 0.96, true, false, false, 10);
  const m2x = miniAx.px(EM_TH2);
  g.line([m2x, miniAx.py(L1(EM_TH2)), m2x, miniAx.py(ell(EM_TH2))], P.gold, 2.8, emA * 0.96, true, false, false, 10);
  drawGlowDot(g, miniAx.px(EM_TH0), miniAx.py(ell(EM_TH0)), 5.0, P.cyan, {a: emA * 0.96, glow: 8});
  drawGlowDot(g, m1x, miniAx.py(ell(EM_TH1)), 5.2, P.magenta, {a: emA * 0.96, glow: 8});
  drawGlowDot(g, m2x, miniAx.py(ell(EM_TH2)), 5.6, P.gold, {a: emA * 0.98, glow: 10});

  safeText(g, 'EM · ELBO', cx3, 796, 30, 'anchor', {
    color: P.green,
    a: emA * 0.98,
    weight: 700,
  });
}

// ===========================================================================
// Exported Act 6 Scene Dispatcher
// ===========================================================================
const scenes: Record<string, Draw> = {
  s51: paintS51,
  s52: paintS52,
  s53: paintS53,
  s54: paintS54,
  s55: paintS55,
  s56: paintS56,
  s57: paintS57,
  s58: paintS58,
  s59: paintS59,
  s60: paintS60,
};

export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
