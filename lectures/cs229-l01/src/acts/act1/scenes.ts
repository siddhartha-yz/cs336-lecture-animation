// Stanford CS229 L01 · Act 1 (What is Machine Learning?) — TRUE 3Blue1Brown v4 Pure-English Gold Standard.
// Principles:
//   1) ZERO Chinese characters on canvas: pure mathematical notation + ultra-sparse 1-3 word English labels.
//   2) ZERO jitter: 100% locked 2D camera (zero breatheCam), zero idle sine wobble on text/axes/rings/reticles.
//   3) TRUE 3B1B ultra-minimal typography: ZERO PPT headers, ZERO bottom banners, ZERO bilingualAnchor calls.
//   4) Museum-grade 300gsm archival cotton-paper + watercolor wash + fountain-pen ink plate on s07!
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
  cueFrame,
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  offAt,
  on,
  phaseSwap,
  safeText,
  windowAt,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
import {
  CHECKERS_PIECES,
  CS229_MODULES,
  GO_STONES,
  INDUSTRY_BRANCHES,
  algoGrowthCurve,
  checkersPolicyPath,
  checkersValueSurface,
  dataGrowthCurve,
  ecgWave,
  gaussianPdf,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local Cinema v4 Geometric Helpers (100% PALETTE / PAPER_INK compliant)
// ---------------------------------------------------------------------------

function drawEllipse(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  {
    fill,
    fill2,
    line,
    st = 2.6,
    a = 1,
    fillAlpha = 0,
    glow = 0,
    segs = 64,
    main = false,
  }: {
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
  const pts: Point[] = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
  }
  g.poly(pts, {fill, fill2, line, st, a, fillAlpha, glow, main});
}

function drawArcPath(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  ang0: number,
  ang1: number,
  color: string,
  {
    st = 3.0,
    a = 1,
    segs = 48,
    dashed = false,
    glow = 0,
    main = false,
  }: {
    st?: number;
    a?: number;
    segs?: number;
    dashed?: boolean;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || r <= 0.5 || Math.abs(ang1 - ang0) < 0.004) return;
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(ang0, ang1, i / segs);
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.path(pts, color, st, a, main, dashed, glow);
}

function drawGear(
  g: Stage,
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  teeth: number,
  angle: number,
  color: string,
  a: number,
  glow = 8,
): void {
  if (a <= 0.005) return;
  const pts: Point[] = [];
  const total = teeth * 4;
  for (let i = 0; i < total; i++) {
    const th = angle + (i / total) * Math.PI * 2;
    const phase = i % 4;
    const r = phase === 1 || phase === 2 ? rOuter : rInner;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.poly(pts, {fill: color, line: color, st: 1.8, a, fillAlpha: 0.14, glow, main: false});
  drawRing(g, cx, cy, rInner * 0.44, color, {st: 1.8, a: a * 0.9, glow: glow * 0.5});
}

function drawIndustryGlyph(
  g: Stage,
  id: string,
  cx: number,
  cy: number,
  frame: number,
  color: string,
  a: number,
): void {
  if (a <= 0.005) return;
  if (id === 'tech') {
    // Minimalist 3-layer luminous neural mesh
    const xs = [cx - 24, cx, cx + 24];
    const ys0 = [cy - 14, cy + 14];
    const ys1 = [cy - 18, cy, cy + 18];
    const ys2 = [cy - 12, cy + 12];
    for (const yA of ys0) {
      for (const yB of ys1) {
        g.line([xs[0], yA, xs[1], yB], color, 1.2, a * 0.55);
      }
    }
    for (const yB of ys1) {
      for (const yC of ys2) {
        g.line([xs[1], yB, xs[2], yC], color, 1.2, a * 0.55);
      }
    }
    for (const yA of ys0) drawGlowDot(g, xs[0], yA, 3.6, color, {a, glow: 6});
    for (const yB of ys1) drawGlowDot(g, xs[1], yB, 3.6, P.lightCyan, {a, glow: 6});
    for (const yC of ys2) drawGlowDot(g, xs[2], yC, 3.6, P.gold, {a, glow: 6});
  } else if (id === 'med') {
    // Live scrolling green ECG waveform
    const pts: Point[] = [];
    const phase = (frame * 0.012) % 1;
    for (let i = 0; i <= 32; i++) {
      const u = i / 32;
      const sx = mix(cx - 32, cx + 32, u);
      const sy = cy - ecgWave(u - phase * 0.4 + 0.15) * 24;
      pts.push([sx, sy]);
    }
    g.path(pts, color, 2.4, a, false, false, 8);
    drawGlowDot(g, pts[pts.length - 1][0], pts[pts.length - 1][1], 3.4, P.white, {a, glow: 8});
  } else if (id === 'auto') {
    // Sleek perspective lane curves + golden lidar arc
    g.bezier([cx - 24, cy + 20], [cx - 10, cy + 2], [cx - 6, cy - 10], [cx - 3, cy - 20], color, {
      st: 2.2,
      a,
      glow: 6,
    });
    g.bezier([cx + 24, cy + 20], [cx + 10, cy + 2], [cx + 6, cy - 10], [cx + 3, cy - 20], color, {
      st: 2.2,
      a,
      glow: 6,
    });
    const sweep = 0.65 + 0.35 * Math.sin(frame * 0.05);
    drawArcPath(g, cx, cy + 16, 26, -Math.PI * 0.78, -Math.PI * 0.22, P.gold, {
      st: 2.0,
      a: a * sweep,
      glow: 8,
    });
    drawGlowDot(g, cx, cy + 14, 4.2, P.gold, {a, glow: 8});
  } else if (id === 'mfg') {
    // Rotating vector precision gear
    drawGear(g, cx, cy, 22, 16, 8, frame * 0.016, color, a, 8);
  } else if (id === 'logi') {
    // Connected routing graph with traveling gold packet dot
    const nodes: Point[] = [
      [cx - 26, cy + 8],
      [cx - 6, cy - 16],
      [cx + 6, cy + 16],
      [cx + 26, cy - 8],
    ];
    const edges: [number, number][] = [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 3],
      [1, 2],
    ];
    for (const [i, j] of edges) {
      g.line([nodes[i][0], nodes[i][1], nodes[j][0], nodes[j][1]], color, 1.6, a * 0.65);
    }
    for (const [nx, ny] of nodes) drawGlowDot(g, nx, ny, 3.8, color, {a, glow: 6});
    const p = (frame * 0.016) % 1;
    const px = mix(nodes[0][0], nodes[1][0], p);
    const py = mix(nodes[0][1], nodes[1][1], p);
    drawGlowDot(g, px, py, 3.6, P.gold, {a, glow: 8});
  } else {
    // History & Law: balanced scale beam
    const tilt = Math.sin(frame * 0.024) * 0.12;
    const dx = Math.cos(tilt) * 24;
    const dy = Math.sin(tilt) * 24;
    g.line([cx, cy - 18, cx, cy + 18], color, 2.0, a * 0.85);
    g.line([cx - 12, cy + 18, cx + 12, cy + 18], color, 2.0, a * 0.85);
    g.line([cx - dx, cy - 12 - dy, cx + dx, cy - 12 + dy], P.lightCyan, 2.2, a, false, false, false, 6);
    drawArcPath(g, cx - dx, cy - 2 - dy, 8, 0.1, Math.PI - 0.1, color, {st: 1.8, a});
    drawArcPath(g, cx + dx, cy - 2 + dy, 8, 0.1, Math.PI - 0.1, color, {st: 1.8, a});
  }
}

function drawMiniCheckersEmblem(
  g: Stage,
  cx: number,
  cy: number,
  size: number,
  a: number,
  glow = 8,
  frame = 0,
): void {
  if (a <= 0.005) return;
  const cells = 4;
  const step = size / cells;
  const x0 = cx - size * 0.5;
  const y0 = cy - size * 0.5;
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const dark = (r + c) % 2 === 1;
      g.data(
        [x0 + c * step + 1, y0 + r * step + 1, step - 2, step - 2],
        dark ? P.blue : P.axis,
        a * (dark ? 0.36 : 0.12),
      );
    }
  }
  g.rect([x0, y0, size, size], P.cyan, 2.0, a * 0.9, true, false, glow);
  const hop = 0.5 + 0.5 * Math.sin(frame * 0.04);
  const discR = step * 0.30;
  drawGlowDot(g, x0 + 1.5 * step, y0 + 0.5 * step, discR, P.white, {a, glow: 6, coreRatio: 0});
  drawGlowDot(g, x0 + 3.5 * step, y0 + 0.5 * step, discR, P.white, {a, glow: 6, coreRatio: 0});
  drawGlowDot(
    g,
    x0 + mix(1.5, 2.5, hop) * step,
    y0 + mix(2.5, 1.5, hop) * step,
    discR,
    P.coral,
    {a, glow: 8, coreRatio: 0.3},
  );
  drawGlowDot(g, x0 + 0.5 * step, y0 + 3.5 * step, discR, P.coral, {a, glow: 6, coreRatio: 0.3});
  drawGlowDot(g, x0 + 2.5 * step, y0 + 3.5 * step, discR, P.coral, {a, glow: 6, coreRatio: 0.3});
}

// ===========================================================================
// s01 · ai_new_electricity (2935f)
// ===========================================================================
function aiNewElectricity(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tCs = on(b, 'cs229', 40);
  const tElec = on(b, 'elecQuote', 44);
  const t100 = on(b, 'hundredYr', 52);
  const tToday = on(b, 'today', 64);
  const tMl = on(b, 'mlAi', 44);

  const coreX = 815;
  const coreY = 444;
  const leftStartX = 112;

  // --- Left: Luminous AC Electrical Power Grid Trunk morphing into Neural Core ---
  const trunkProgress = ease((b.frame + 18) / 84);
  const [goldPhase, cyanPhase] = crossfade(tToday);

  // Subtle historical 100-yr calibration arc behind the golden current trunk
  if (t100 > 0.005) {
    const arcCx = 465;
    const arcCy = 665;
    const arcR = 325;
    drawArcPath(g, arcCx, arcCy, arcR, -Math.PI * 0.78, mix(-Math.PI * 0.78, -Math.PI * 0.22, t100), P.gold, {
      st: 1.8,
      a: t100 * 0.55,
      dashed: true,
      glow: 6,
      main: true,
    });
    safeText(g, '100 yr', 465, 305, 24, 'number', {
      color: P.gold,
      a: t100 * 0.94,
      weight: 700,
    });
    safeText(g, '1920s', 194, 386, 20, 'number', {color: P.gloss, a: t100 * 0.8});
  }

  // Twin graceful golden harmonic current filaments entering the transformer core
  const wavePts: Point[] = [];
  const waveSteps = 64;
  const xEnd = mix(leftStartX + 12, coreX - 42, trunkProgress);
  for (let i = 0; i <= waveSteps; i++) {
    const u = i / waveSteps;
    const sx = mix(leftStartX, xEnd, u);
    const env = Math.sin(u * Math.PI);
    const amp = 46 * env * mix(1, 0.72, tToday);
    const sy = coreY + Math.sin(u * Math.PI * 5.2 - b.frame * 0.1) * amp;
    wavePts.push([sx, sy]);
  }
  g.path(wavePts, P.gold, 3.6, intro * mix(0.95, 0.78, tToday), true, false, 14);

  const wavePts2: Point[] = [];
  for (let i = 0; i <= waveSteps; i++) {
    const u = i / waveSteps;
    const sx = mix(leftStartX, xEnd, u);
    const env = Math.sin(u * Math.PI);
    const sy = coreY + Math.sin(u * Math.PI * 5.2 - b.frame * 0.1 + Math.PI * 0.85) * 28 * env;
    wavePts2.push([sx, sy]);
  }
  g.path(wavePts2, P.orange, 2.0, intro * 0.58, false, false, 8);

  // Main spine guide & flowing golden current sparks
  g.bezier([leftStartX, coreY], [360, coreY - 22], [580, coreY + 22], [coreX - 46, coreY], P.gold, {
    st: 2.2,
    a: intro * 0.65,
    t: trunkProgress,
    glow: 10,
    main: true,
  });
  for (let k = 0; k < 5; k++) {
    const u = ((b.frame * 0.01 + k / 5) % 1) * trunkProgress;
    const sx = mix(leftStartX, coreX - 48, u);
    const sy = coreY + Math.sin(u * Math.PI * 5.2 - b.frame * 0.1) * 44 * Math.sin(u * Math.PI);
    drawGlowDot(g, sx, sy, 4.8, P.gold, {a: intro * Math.sin(u * Math.PI) * 0.95, glow: 12});
  }

  // --- Center Core Transformer Node (smooth gold -> cyan induction crossfade, zero idle jitter) ---
  const coreBloom = mix(0.92, 1.0, Math.max(intro, tToday));
  if (goldPhase > 0.01) {
    drawRing(g, coreX, coreY, 48 * coreBloom, P.gold, {st: 2.8, a: intro * goldPhase * 0.92, glow: 14, main: true});
    drawRing(g, coreX, coreY, 72 * coreBloom, P.orange, {st: 1.6, a: intro * goldPhase * 0.45, glow: 8});
    drawGlowDot(g, coreX, coreY, 15, P.gold, {a: intro * goldPhase, glow: 16, main: true});
  }
  if (cyanPhase > 0.01) {
    drawRing(g, coreX, coreY, 48 * coreBloom, P.cyan, {st: 3.0, a: intro * cyanPhase * 0.96, glow: 16, main: true});
    drawRing(g, coreX, coreY, 74 * coreBloom, P.lightCyan, {st: 1.6, a: intro * cyanPhase * 0.5, glow: 10});
    drawGlowDot(g, coreX, coreY, 15, P.cyan, {a: intro * cyanPhase, glow: 16, main: true});
  }

  // Sparse pure-English entity identity above core (ZERO PPT header bar, ZERO Chinese)
  if (tCs > 0.005) {
    const csA = tCs * mix(1, 0.78, tMl);
    g.text('CS229', coreX, coreY - 122, 36, 'anchor', {
      color: P.lightCyan,
      a: csA,
      weight: 700,
    });
  }
  if (tMl > 0.005) {
    safeText(g, 'Machine Learning', coreX, 260, 25, 'anchor', {
      color: P.cyan,
      a: tMl * 0.95,
      weight: 700,
    });
  }

  // --- Right: Six Sweeping Luminous Neural Industry Arcs + Bespoke Vector Glyphs ---
  const accentMap: Record<string, string> = {
    cyan: P.cyan,
    green: P.green,
    lightCyan: P.lightCyan,
    gold: P.gold,
    blue: P.blue,
    purple: P.purple,
  };
  const glyphX = 1455;
  const labelX = 1526;

  INDUSTRY_BRANCHES.forEach((br, idx) => {
    const col = accentMap[br.accent];
    const elecFan = ease((t100 - idx * 0.05) / 0.55);
    const aiFan = ease((tToday - idx * 0.06) / 0.55);
    const spot = on(b, br.cue, 38);
    const branchT = Math.max(elecFan, aiFan, spot);
    if (branchT <= 0.005) return;

    const p0: Point = [coreX + 44, coreY + (idx - 2.5) * 14];
    const c1: Point = [coreX + 215, coreY + (idx - 2.5) * 32];
    const c2: Point = [glyphX - 240, br.y];
    const p1: Point = [glyphX - 54, br.y];

    const elecBranchA = elecFan * goldPhase * 0.58;
    const aiBranchA = Math.max(aiFan * 0.48, spot) * cyanPhase;
    if (elecBranchA > 0.005) {
      g.bezier(p0, c1, c2, p1, P.gold, {
        st: 2.2,
        a: elecBranchA,
        t: elecFan,
        glow: 8,
        main: true,
      });
    }
    if (aiBranchA > 0.005) {
      g.bezier(p0, c1, c2, p1, col, {
        st: mix(2.2, 3.4, spot),
        a: aiBranchA * 0.94,
        t: Math.max(elecFan, aiFan, spot),
        glow: mix(6, 14, spot),
        main: true,
      });
    }

    const pulseA = Math.max(elecBranchA, aiBranchA);
    if (pulseA > 0.15) {
      const tp = ((b.frame * 0.012 + idx * 0.17) % 1) * branchT;
      const u = 1 - tp;
      const px = u ** 3 * p0[0] + 3 * u ** 2 * tp * c1[0] + 3 * u * tp ** 2 * c2[0] + tp ** 3 * p1[0];
      const py = u ** 3 * p0[1] + 3 * u ** 2 * tp * c1[1] + 3 * u * tp ** 2 * c2[1] + tp ** 3 * p1[1];
      if (goldPhase > 0.01) {
        drawGlowDot(g, px, py, 3.8, P.gold, {a: elecBranchA * Math.sin(tp * Math.PI), glow: 10});
      }
      if (cyanPhase > 0.01) {
        drawGlowDot(g, px, py, mix(3.4, 4.8, spot), P.white, {a: aiBranchA * Math.sin(tp * Math.PI), glow: 10});
      }
    }

    if (elecBranchA > 0.01) {
      drawIndustryGlyph(g, br.id, glyphX, br.y, b.frame + idx * 23, P.gold, elecBranchA * 0.68);
    }
    if (aiBranchA > 0.01) {
      drawIndustryGlyph(g, br.id, glyphX, br.y, b.frame + idx * 23, col, aiBranchA);
    }

    // Crisp single 1-2 word English label centered next to glyph
    const lblA = Math.max(aiFan * 0.52, spot) * cyanPhase;
    if (lblA > 0.005) {
      safeText(g, br.label, labelX, br.y, 24, 'anchor', {
        color: spot > 0.5 ? P.white : col,
        a: lblA * mix(0.68, 0.98, spot),
        align: 'left',
        maxX: 1868,
        weight: spot > 0.5 ? 700 : 400,
      });
    }
  });

  // Clean floating gold focal phrase below the AC trunk (pure English, y = 746 << 890)
  if (tElec > 0.005) {
    safeText(g, 'New Electricity', 465, 746, 30, 'anchor', {
      color: P.gold,
      a: tElec * 0.96,
      weight: 700,
    });
  }
}

// ===========================================================================
// s02 · why_now_and_math_scope (2629f)
// ===========================================================================
const GROWTH_AX = createAxes2D({
  x0: 128,
  y0: 718,
  x1: 815,
  y1: 210,
  xRange: [0, 12],
  yRange: [0, 105],
});

function whyNowAndMathScope(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tToday = on(b, 'today', 48);
  const tSix = on(b, 'sixMo', 42);
  const tOne = on(b, 'oneYr', 42);
  const tData = on(b, 'dataWave', 58);
  const tAlgo = on(b, 'algoWave', 58);
  const tNet20 = on(b, 'internet20', 44);
  const tAI = on(b, 'ringAI', 52);
  const tML = on(b, 'ringML', 52);
  const tDL = on(b, 'ringDL', 52);
  const wScope = on(b, 'ringDL', 48);
  const t229a = on(b, 'cs229a', 40);
  const t230 = on(b, 'cs230', 40);
  const t229 = on(b, 'cs229Core', 54);

  const leftDim = mix(1, 0.6, tAI * 0.78);

  // --- Left Zone: Dual-Stream Exponential Adoption Chart (-12m -> -6m -> Now) ---
  drawAxes2D(g, GROWTH_AX, {
    a: intro * leftDim,
    xTicks: [0, 6, 12],
    yTicks: [],
    xFmt: v => (v === 0 ? '-12m' : v === 6 ? '-6m' : 'Now'),
    gridAlpha: 0.14,
    main: true,
  });
  safeText(g, 'Adoption', GROWTH_AX.x0 + 18, GROWTH_AX.y1 - 32, 22, 'gloss', {
    color: P.lightCyan,
    a: intro * leftDim * 0.9,
    align: 'left',
  });

  const drawArea = (fn: (x: number) => number, tProg: number, c1: string, c2: string, alpha: number) => {
    if (tProg <= 0.02 || alpha <= 0.005) return;
    const pts: Point[] = [[GROWTH_AX.px(0), GROWTH_AX.y0]];
    const steps = 40;
    const xEnd = mix(0, 12, tProg);
    for (let i = 0; i <= steps; i++) {
      const xv = mix(0, xEnd, i / steps);
      pts.push([GROWTH_AX.px(xv), GROWTH_AX.py(fn(xv))]);
    }
    pts.push([GROWTH_AX.px(xEnd), GROWTH_AX.y0]);
    g.poly(pts, {fill: c1, fill2: c2, a: alpha, fillAlpha: 0.16, main: false});
  };

  const dataProg = Math.max(intro * 0.25, tToday * 0.55, tData);
  drawArea(dataGrowthCurve, dataProg, P.cyan, P.blue, intro * leftDim);
  drawCurve2D(g, GROWTH_AX, dataGrowthCurve, {
    color: P.cyan,
    st: 3.4,
    a: intro * leftDim * 0.95,
    t: dataProg,
    glow: 12,
    main: true,
  });

  drawArea(algoGrowthCurve, tAlgo, P.gold, P.orange, intro * leftDim);
  drawCurve2D(g, GROWTH_AX, algoGrowthCurve, {
    color: P.gold,
    st: 3.8,
    a: intro * leftDim * tAlgo,
    t: tAlgo,
    glow: 14,
    main: true,
  });

  // Milestone comparison dots at -12m, -6m, Now
  const marks: readonly [number, number][] = [
    [0, tOne],
    [6, tSix],
    [12, tToday],
  ];
  for (const [tx, ta] of marks) {
    if (ta <= 0.01) continue;
    const sx = GROWTH_AX.px(tx);
    const sy = GROWTH_AX.py(dataGrowthCurve(tx));
    g.line([sx, GROWTH_AX.y0, sx, sy], P.cyan, 1.4, ta * leftDim * 0.48, false, false, true);
    drawGlowDot(g, sx, sy, 6.5, P.lightCyan, {a: ta * leftDim, glow: 10});
  }

  // Ultra-sparse 1-word curve labels
  if (tData > 0.35) {
    safeText(g, 'Data', 525, 365, 22, 'anchor', {
      color: P.cyan,
      a: ease((tData - 0.35) / 0.5) * leftDim,
      align: 'right',
    });
  }
  if (tAlgo > 0.35) {
    safeText(g, 'Tools', 775, 232, 22, 'anchor', {
      color: P.gold,
      a: ease((tAlgo - 0.35) / 0.5) * leftDim,
      align: 'right',
    });
  }

  // Clean historical analogy marker below x-axis (y = 794 << 890)
  if (tNet20 > 0.005) {
    safeText(g, '20 yr · Internet Wave', 472, 794, 22, 'number', {
      color: P.gold,
      a: tNet20 * leftDim * 0.92,
    });
  }

  // --- Right Zone: Luminous Concentric Inclusion Ellipses (AI ⊃ ML ⊃ DL) ---
  const cx = 1385;
  const cy = 456;

  if (wScope > 0.005) {
    g.tex(
      `\\textcolor{${P.blue}}{\\mathrm{AI}} \\;\\supset\\; \\textcolor{${P.cyan}}{\\mathrm{ML}} \\;\\supset\\; \\textcolor{${P.green}}{\\mathrm{DL}}`,
      cx,
      126,
      46,
      'formula',
      {a: clamp(wScope * 1.6), write: wScope, glow: 10},
    );
  }

  // Outer Ellipse: Artificial Intelligence
  if (tAI > 0.005) {
    const sAI = mix(0.84, 1, tAI);
    drawEllipse(g, cx, cy, 378 * sAI, 248 * sAI, {
      fill: P.blue,
      line: P.blue,
      st: 2.8,
      a: tAI * 0.92,
      fillAlpha: 0.09,
      glow: 10,
      main: true,
    });
    safeText(g, 'Artificial Intelligence', cx, cy - 196, 23, 'anchor', {
      color: P.lightCyan,
      a: tAI * 0.95,
    });
  }

  // Middle Ellipse: Machine Learning
  if (tML > 0.005) {
    const sML = mix(0.82, 1, tML);
    drawEllipse(g, cx, cy + 20, 266 * sML, 174 * sML, {
      fill: P.cyan,
      line: P.cyan,
      st: 3.2,
      a: tML * 0.96,
      fillAlpha: 0.12,
      glow: 12,
      main: true,
    });
    safeText(g, 'Machine Learning', cx, cy - 102, 24, 'anchor', {
      color: P.cyan,
      a: tML,
      weight: 700,
    });
  }

  // Inner Ellipse: Deep Learning
  if (tDL > 0.005) {
    const sDL = mix(0.80, 1, tDL);
    drawEllipse(g, cx + 22, cy + 54, 146 * sDL, 92 * sDL, {
      fill: P.green,
      line: P.green,
      st: 3.2,
      a: tDL * 0.96,
      fillAlpha: 0.16,
      glow: 12,
      main: true,
    });
    safeText(g, 'Deep Learning', cx + 22, cy + 54, 24, 'anchor', {
      color: P.green,
      a: tDL,
      weight: 700,
    });
  }

  // CS229a pointer (Applied ML)
  if (t229a > 0.005) {
    const ax = 1045;
    const ay = 724;
    g.bezier([ax + 42, ay - 22], [1108, 670], [1135, 610], [1175, 566], P.lightCyan, {
      st: 2.0,
      a: t229a * 0.85,
      t: t229a,
      arrow: true,
      dashed: true,
    });
    safeText(g, 'CS229a', ax, ay, 24, 'anchor', {color: P.lightCyan, a: t229a, weight: 700});
    safeText(g, 'Applied', ax, ay + 28, 20, 'gloss', {color: P.gloss, a: t229a * 0.86});
  }

  // CS230 pointer (Deep Learning)
  if (t230 > 0.005) {
    const bx = 1720;
    const by = 724;
    g.bezier([bx - 42, by - 22], [1645, 650], [1595, 595], [1545, 558], P.green, {
      st: 2.0,
      a: t230 * 0.85,
      t: t230,
      arrow: true,
      dashed: true,
    });
    safeText(g, 'CS230', bx, by, 24, 'anchor', {color: P.green, a: t230, weight: 700});
    safeText(g, 'Deep Learning', bx, by + 28, 20, 'gloss', {color: P.gloss, a: t230 * 0.86});
  }

  // CS229 Golden Target Reticle locking cleanly onto ML core (crisp one-way settle, 0 idle jitter!)
  if (t229 > 0.005) {
    const retRx = 278;
    const retRy = 186;
    const retCy = cy + 20;
    const rot = mix(-0.18, 0, t229);
    for (let q = 0; q < 4; q++) {
      const a0 = q * Math.PI * 0.5 + 0.18 + rot;
      const a1 = a0 + 0.34;
      const pts: Point[] = [];
      for (let i = 0; i <= 14; i++) {
        const th = mix(a0, a1, i / 14);
        pts.push([cx + Math.cos(th) * retRx, retCy + Math.sin(th) * retRy]);
      }
      g.path(pts, P.gold, 4.0, t229 * 0.96, true, false, 14);
    }
    g.line([cx - retRx - 16, retCy, cx - retRx + 8, retCy], P.gold, 2.6, t229, false, false, false, 10);
    g.line([cx + retRx - 8, retCy, cx + retRx + 16, retCy], P.gold, 2.6, t229, false, false, false, 10);

    safeText(g, 'CS229 · Mathematical Core', cx, 794, 25, 'anchor', {
      color: P.gold,
      a: t229,
      weight: 700,
    });
  }
}

// ===========================================================================
// s03 · three_math_pillars (3482f)
// ===========================================================================
function threeMathPillars(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tPillars = on(b, 'pillars', 48);
  const tCs = on(b, 'csBase', 48);
  const wBigO = on(b, 'bigO', 48);
  const tBst = on(b, 'bst', 40);
  const tProb = on(b, 'probBase', 48);
  const wExp = on(b, 'expVar', 52);
  const tVar = on(b, 'focus', 48);
  const tLa = on(b, 'laBase', 48);
  const tMat = on(b, 'matVec', 68);
  const wEig = on(b, 'eigen', 52);
  const tEco = on(b, 'eco', 52);
  const tMatl = on(b, 'matlab', 40);
  const tPy = on(b, 'python', 56);

  const hubX = 960;
  const hubY = 678;

  // --- Pillar 1 (Left · cx=355): CS Fundamentals (Glowing BST + O(n log n) curve) ---
  const p1A = Math.max(intro * 0.25, tPillars * 0.42, tCs);
  const c1x = 355;
  const c1y = 260;
  if (p1A > 0.005) {
    const nodes: Point[] = [
      [c1x, c1y - 72],
      [c1x - 86, c1y + 8],
      [c1x + 86, c1y + 8],
      [c1x - 130, c1y + 88],
      [c1x - 42, c1y + 88],
      [c1x + 42, c1y + 88],
      [c1x + 130, c1y + 88],
    ];
    const edges: [number, number][] = [
      [0, 1],
      [0, 2],
      [1, 3],
      [1, 4],
      [2, 5],
      [2, 6],
    ];
    for (const [u, v] of edges) {
      g.line([nodes[u][0], nodes[u][1], nodes[v][0], nodes[v][1]], P.blue, 2.4, p1A * 0.78, false, true, false, 6);
    }
    const trav = (b.frame * 0.014) % 1;
    const leg = trav < 0.5 ? trav * 2 : (trav - 0.5) * 2;
    const fromN = trav < 0.5 ? nodes[0] : nodes[2];
    const toN = trav < 0.5 ? nodes[2] : nodes[5];
    drawGlowDot(g, mix(fromN[0], toN[0], leg), mix(fromN[1], toN[1], leg), 5.2, P.gold, {
      a: p1A * mix(0.4, 1, tBst),
      glow: 12,
    });

    nodes.forEach(([nx, ny], idx) => {
      const r = idx === 0 ? 12 : 9.5;
      drawRing(g, nx, ny, r, P.cyan, {st: 2.6, a: p1A, glow: 8, main: true});
      drawGlowDot(g, nx, ny, 4.2, P.lightCyan, {a: p1A * 0.9, glow: 6});
    });

    // Complexity growth curves
    const cx0 = c1x - 120;
    const cx1 = c1x + 120;
    const cy0 = 468;
    g.line([cx0, cy0, cx1, cy0], P.axis, 1.8, p1A * 0.75, true, true);
    g.line([cx0, cy0, cx0, cy0 - 82], P.axis, 1.8, p1A * 0.75, true);
    const n2Pts: Point[] = [];
    const nlogPts: Point[] = [];
    for (let i = 0; i <= 28; i++) {
      const u = i / 28;
      const px = mix(cx0, cx1 - 8, u);
      n2Pts.push([px, cy0 - 76 * u * u]);
      nlogPts.push([px, cy0 - 44 * u * Math.log2(1 + 3 * u) / 2]);
    }
    g.path(n2Pts, P.coral, 2.0, p1A * 0.52, false, true);
    g.path(nlogPts, P.cyan, 3.0, p1A * 0.95, false, false, 10);

    if (wBigO > 0.005) {
      g.tex(`\\textcolor{${P.cyan}}{\\mathcal{O}(n \\log n)}`, c1x, 526, 38, 'formula', {
        a: clamp(wBigO * 1.6),
        write: wBigO,
        glow: 8,
      });
    }
    safeText(g, 'CS Fundamentals', c1x, 586, 23, 'anchor', {
      color: P.cyan,
      a: p1A * 0.95,
      weight: 700,
    });
  }

  // --- Pillar 2 (Center-Top · cx=960): Probability (Gaussian Bell Curve, smooth one-way spread) ---
  const p2A = Math.max(intro * 0.2, tPillars * 0.38, tProb);
  const c2x = 960;
  const gBaseY = 408;
  const gSpanX = 215;
  const gHeight = 195;
  if (p2A > 0.005) {
    g.line([c2x - gSpanX - 18, gBaseY, c2x + gSpanX + 18, gBaseY], P.axis, 2.0, p2A * 0.8, true, true);
    // Clean deterministic variance spread (no endless jitter wobble)
    const sigmaVal = mix(0.84, 1.06, tVar);
    const bellPts: Point[] = [];
    const fillPts: Point[] = [[c2x - gSpanX, gBaseY]];
    for (let i = 0; i <= 64; i++) {
      const u = mix(-3.1, 3.1, i / 64);
      const sx = c2x + (u / 3.1) * gSpanX;
      const sy = gBaseY - gaussianPdf(u, 0, sigmaVal) * gHeight;
      bellPts.push([sx, sy]);
      fillPts.push([sx, sy]);
    }
    fillPts.push([c2x + gSpanX, gBaseY]);
    g.poly(fillPts, {fill: P.gold, fill2: P.orange, a: p2A, fillAlpha: 0.22, main: true});
    g.path(bellPts, P.gold, 3.6, p2A, true, false, 12);

    // Mean vertical dashed line & Variance +/- sigma double-headed arrow
    g.line([c2x, gBaseY, c2x, gBaseY - gHeight - 14], P.white, 1.8, p2A * 0.72, false, false, true);
    const sigPx = (sigmaVal / 3.1) * gSpanX;
    const varY = gBaseY - gHeight * 0.606;
    g.line([c2x - sigPx, varY, c2x + sigPx, varY], P.orange, 2.6, p2A * mix(0.6, 0.96, tVar), true, false, false, 8);
    g.line([c2x + sigPx, varY, c2x - sigPx, varY], P.orange, 2.6, p2A * mix(0.6, 0.96, tVar), true, false, false, 8);
    drawGlowDot(g, c2x, gBaseY - gHeight, 5.2, P.gold, {a: p2A, glow: 10});

    if (wExp > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{\\mathbb{E}[X]},\\;\\textcolor{${P.orange}}{\\mathrm{Var}(X)}`,
        c2x,
        472,
        38,
        'formula',
        {a: clamp(wExp * 1.6), write: wExp, glow: 8},
      );
    }
    safeText(g, 'Probability', c2x, 532, 23, 'anchor', {
      color: P.gold,
      a: p2A * 0.95,
      weight: 700,
    });
  }

  // --- Pillar 3 (Right · cx=1565): Linear Algebra (3D Basis Transform & Eigenvector) ---
  const p3A = Math.max(intro * 0.2, tPillars * 0.38, tLa);
  const c3x = 1565;
  const c3y = 335;
  if (p3A > 0.005) {
    const laStart = cueFrame(b, 'laBase');
    const orbitT = ease(clamp((b.frame - laStart) / 620));
    const cam = makeCam3D({
      yaw: mix(-0.76, -0.44, orbitT),
      pitch: 0.42,
      dist: 4.8,
      cx: c3x,
      cy: c3y,
      scale: 520,
      target: [0, 0, 0.25],
    });
    drawGrid3D(g, cam, {
      xRange: [-1.1, 1.1],
      yRange: [-1.1, 1.1],
      z: 0,
      stepX: 0.55,
      stepY: 0.55,
      color: P.blue,
      borderColor: P.cyan,
      a: p3A * 0.24,
      borderAlpha: p3A * 0.65,
      main: true,
    });
    drawAxes3D(g, cam, {
      xRange: [-1.1, 1.1],
      yRange: [-1.1, 1.1],
      zRange: [0, 1.35],
      origin: [0, 0, 0],
      ticks: 2,
      color: P.axis,
      a: p3A * 0.72,
      main: true,
    });

    // Smooth one-way linear transformation of basis vectors (e1, e2) vs invariant eigenvector v
    const shear = tMat * 0.54;
    const orig = cam.project([0, 0, 0]);
    const e1 = cam.project([1.05 + 0.22 * shear, 0.35 * shear, 0.18 * shear]);
    const e2 = cam.project([-0.32 * shear, 1.05 + 0.18 * shear, 0.28 * shear]);
    const eigScale = mix(0.84, 1.42, on(b, 'eigen', 54));
    const eigTip = cam.project([0.92 * eigScale, 0.36 * eigScale, 0.72 * eigScale]);
    const eigBase = cam.project([0.92, 0.36, 0.72]);

    if (orig.visible && e1.visible) {
      g.line([orig.x, orig.y, e1.x, e1.y], P.cyan, 3.0, p3A * 0.9, true, true, false, 8);
    }
    if (orig.visible && e2.visible) {
      g.line([orig.x, orig.y, e2.x, e2.y], P.purple, 3.0, p3A * 0.9, true, true, false, 8);
    }
    if (orig.visible && eigTip.visible) {
      g.line([orig.x, orig.y, eigTip.x, eigTip.y], P.gold, 4.0, p3A, true, true, false, 14);
      if (eigBase.visible) {
        drawGlowDot(g, eigBase.x, eigBase.y, 4.8, P.lightCyan, {a: p3A * 0.85, glow: 8});
      }
      drawGlowDot(g, eigTip.x, eigTip.y, 5.6, P.gold, {a: p3A, glow: 12});
    }

    if (wEig > 0.005) {
      g.tex(
        `\\textcolor{${P.green}}{A}\\textcolor{${P.lightCyan}}{v} = \\textcolor{${P.gold}}{\\lambda}\\textcolor{${P.lightCyan}}{v}`,
        c3x,
        526,
        38,
        'formula',
        {a: clamp(wEig * 1.6), write: wEig, glow: 10},
      );
    }
    safeText(g, 'Linear Algebra', c3x, 586, 23, 'anchor', {
      color: P.green,
      a: p3A * 0.95,
      weight: 700,
    });
  }

  // --- Converging Pillar Conduits -> Central CS229 Core Node ---
  const convA = Math.max(tCs * 0.45, tProb * 0.65, tLa * 0.9);
  if (convA > 0.01) {
    g.bezier([c1x, 616], [c1x + 80, 678], [hubX - 180, hubY], [hubX - 42, hubY], P.cyan, {
      st: 2.2,
      a: convA * 0.72,
      t: tCs,
      glow: 6,
    });
    g.bezier([c2x, 562], [c2x, 610], [hubX, 622], [hubX, hubY - 26], P.gold, {
      st: 2.2,
      a: convA * 0.78,
      t: tProb,
      glow: 6,
    });
    g.bezier([c3x, 616], [c3x - 80, 678], [hubX + 180, hubY], [hubX + 42, hubY], P.green, {
      st: 2.2,
      a: convA * 0.78,
      t: tLa,
      glow: 6,
    });
    drawRing(g, hubX, hubY, 24, P.gold, {st: 2.4, a: convA * 0.9, glow: 10, main: true});
    drawGlowDot(g, hubX, hubY, 8, P.white, {a: convA, glow: 10});
  }

  // --- Bottom Slim Ecosystem Evolution Ribbon: MATLAB / Octave ---> Python · NumPy ---
  if (tEco > 0.005) {
    const ry = 782;
    const xL = 560;
    const xR = 1360;
    const matA = Math.max(tEco * 0.72, tMatl) * mix(1, 0.52, tPy);
    const pyA = Math.max(tEco * 0.42, tPy);

    safeText(g, 'MATLAB / Octave', xL, ry, 25, 'anchor', {
      color: P.gloss,
      a: matA,
      align: 'right',
    });

    const barX0 = xL + 42;
    const barW = xR - xL - 84;
    const flowT = clamp(0.28 * tEco + 0.24 * tMatl + 0.48 * tPy);
    g.gradRect([barX0, ry - 4, barW * flowT, 8], P.axis, P.cyan, {
      dir: 'x',
      line: P.lightCyan,
      st: 1.0,
      a: tEco * 0.88,
      glow: 10 * Math.max(tMatl * 0.5, tPy),
      main: true,
    });
    g.line([barX0, ry, mix(barX0 + 10, barX0 + barW, flowT), ry], P.lightCyan, 2.4, tEco * 0.9, true, false, false, 8);

    safeText(g, 'Python · NumPy', xR, ry, 28, 'anchor', {
      color: P.cyan,
      a: pyA,
      align: 'left',
      weight: 700,
    });
  }
}

// ===========================================================================
// s04 · meaningful_superpowers (2737f)
// ===========================================================================
function meaningfulSuperpowers(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tHype = on(b, 'hype', 46);
  const tMean = on(b, 'meaning', 56);
  const tEth = on(b, 'ethics', 48);
  const tHeal = on(b, 'health', 58);
  const tTut = on(b, 'tutor', 58);
  const tCalm = on(b, 'calm', 70);
  const tDef = on(b, 'defPrep', 56);

  // Subtle ambient noise particles early (media hype) that smoothly dissolve as principled core emerges
  const noiseFade = intro * (1 - tMean * 0.85) * (1 - tCalm);
  if (noiseFade > 0.01) {
    for (let k = 0; k < 24; k++) {
      const ang = k * 2.39996 + b.frame * 0.005;
      const rad = 160 + (k % 6) * 95 + Math.sin(b.frame * 0.025 + k) * 16;
      const sx = 960 + Math.cos(ang) * rad * 1.45;
      const sy = 445 + Math.sin(ang) * rad * 0.62;
      if (sy > 855 || sy < 70) continue;
      g.dot(sx, sy, 2.6 + (k % 3) * 0.9, k % 2 === 0 ? P.gloss : P.gold, noiseFade * (0.25 + 0.35 * tHype), false, 4);
    }
  }

  const soft = mix(1, 0.24, tCalm);

  // --- Center Top: Radiant Cyan-Gold Principled Core Ring (rock-solid, 0 idle jitter) ---
  const coreX = 960;
  const coreY = 236;
  const coreScale = mix(0.88, 1.0, Math.max(tMean, tEth));
  const coreA = intro * mix(0.55, 1, tMean) * mix(1, 0.55, tCalm);
  drawRing(g, coreX, coreY, 56 * coreScale, P.cyan, {st: 3.0, a: coreA, glow: 14, main: true});
  drawRing(g, coreX, coreY, 78 * coreScale, P.gold, {st: 2.0, a: coreA * mix(0.4, 0.9, tEth), glow: 12, main: true});
  drawGlowDot(g, coreX, coreY, 13, P.gold, {a: coreA, glow: 16});

  if (tEth > 0.005 || tMean > 0.25) {
    const ethA = Math.max(ease((tMean - 0.25) / 0.5) * 0.72, tEth) * soft;
    safeText(g, 'Principled Impact', coreX, 118, 26, 'anchor', {
      color: P.gold,
      a: ethA,
      weight: 700,
    });
  }

  // --- Left Twin zoomRibbon -> Live Green Healthcare ECG Cardiac Waveform ---
  const leftStream = Math.max(tMean * 0.45, tHeal);
  if (leftStream > 0.01) {
    const la = leftStream * soft;
    g.zoomRibbon([coreX - 48, coreX - 10, coreY + 54], [250, 610, 442], P.green, {
      fill2: P.cyan,
      line: P.green,
      st: 1.8,
      a: la * 0.9,
      fillAlpha: 0.16,
      t: leftStream,
      glow: 8,
      main: true,
    });

    const ecgX0 = 195;
    const ecgX1 = 680;
    const ecgY = 556;
    g.line([ecgX0, ecgY, ecgX1, ecgY], P.axis, 1.4, la * 0.45, false, true, true);
    const ecgPts: Point[] = [];
    const ecgSteps = 84;
    const phase = (b.frame * 0.008) % 1;
    for (let i = 0; i <= ecgSteps; i++) {
      const u = i / ecgSteps;
      const sx = mix(ecgX0, ecgX1, u);
      const sy = ecgY - ecgWave(u * 2.0 - phase) * 92;
      ecgPts.push([sx, sy]);
    }
    g.path(ecgPts, P.green, 3.4, la, true, false, 14);
    // Pure floating-point traveling lead dot (zero Math.floor snap!)
    const leadU = (b.frame * 0.011) % 1;
    const leadX = mix(ecgX0, ecgX1, leadU);
    const leadY = ecgY - ecgWave(leadU * 2.0 - phase) * 92;
    drawGlowDot(g, leadX, leadY, 6.0, P.white, {a: la, glow: 12});

    safeText(g, 'Healthcare', 438, 668, 25, 'anchor', {
      color: P.green,
      a: la * 0.96,
      weight: 700,
    });
  }

  // --- Right Twin zoomRibbon -> Adaptive Growing Golden Knowledge Tree ---
  const rightStream = Math.max(tMean * 0.45, tTut);
  if (rightStream > 0.01) {
    const ra = rightStream * soft;
    g.zoomRibbon([coreX + 10, coreX + 48, coreY + 54], [1310, 1670, 442], P.gold, {
      fill2: P.orange,
      line: P.gold,
      st: 1.8,
      a: ra * 0.9,
      fillAlpha: 0.16,
      t: rightStream,
      glow: 8,
      main: true,
    });

    const tx = 1490;
    const root: Point = [tx, 622];
    const lvl1: Point[] = [
      [tx - 92, 542],
      [tx, 532],
      [tx + 92, 542],
    ];
    const lvl2: Point[] = [
      [tx - 154, 474],
      [tx - 64, 466],
      [tx - 16, 456],
      [tx + 34, 462],
      [tx + 92, 466],
      [tx + 154, 474],
    ];
    const g1 = ease(rightStream / 0.6);
    const g2 = ease((rightStream - 0.32) / 0.68);

    for (const p of lvl1) {
      g.line([root[0], root[1], mix(root[0], p[0], g1), mix(root[1], p[1], g1)], P.gold, 2.6, ra * 0.9, false, true, false, 8);
    }
    const parents = [0, 0, 1, 1, 2, 2];
    lvl2.forEach((p, idx) => {
      const pr = lvl1[parents[idx]];
      if (g2 > 0.02) {
        g.line([pr[0], pr[1], mix(pr[0], p[0], g2), mix(pr[1], p[1], g2)], P.orange, 2.0, ra * 0.85, false, false, false, 6);
        drawGlowDot(g, mix(pr[0], p[0], g2), mix(pr[1], p[1], g2), 5.2 * g2, idx % 2 === 0 ? P.gold : P.lightCyan, {
          a: ra,
          glow: 10,
        });
      }
    });
    for (const p of lvl1) drawGlowDot(g, p[0], p[1], 6.4 * g1, P.gold, {a: ra, glow: 10});
    drawGlowDot(g, root[0], root[1], 8.0, P.white, {a: ra, glow: 12, main: true});

    safeText(g, 'Personalized Tutor', tx, 668, 25, 'anchor', {
      color: P.gold,
      a: ra * 0.96,
      weight: 700,
    });
  }

  // --- Quiet Convergence into Clean Scientific Definition Horizon Ruler (y = 762) ---
  if (tCalm > 0.01) {
    const convY = 762;
    const span = 410 * tCalm;
    g.bezier([438, 686], [560, 755], [760, convY], [960 - span * 0.4, convY], P.cyan, {
      st: 2.2,
      a: tCalm * 0.72,
      t: tCalm,
      glow: 8,
    });
    g.bezier([1490, 686], [1360, 755], [1160, convY], [960 + span * 0.4, convY], P.gold, {
      st: 2.2,
      a: tCalm * 0.72,
      t: tCalm,
      glow: 8,
    });
    g.line([960 - span, convY, 960 + span, convY], P.white, 2.4, tCalm * 0.92, false, true, false, 10);
    for (let k = -4; k <= 4; k++) {
      const tx = 960 + (k / 4) * span;
      const th = k === 0 ? 14 : 7;
      g.line([tx, convY - th, tx, convY + th], P.white, 1.8, tCalm * 0.75);
    }
    if (tDef > 0.005) {
      safeText(g, 'Scientific Definition', 960, 818, 28, 'anchor', {
        color: P.gold,
        a: tDef,
        weight: 700,
      });
    }
  }
}

// ===========================================================================
// s05 · arthur_samuel_checkers (2756f) — ACT 1 3D CINEMA v4 SHOWPIECE!
// ===========================================================================
function arthurSamuelCheckers(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tSam = on(b, 'samuel', 42);
  const tChk = on(b, 'checkers', 52);
  const tExp = on(b, 'explicit', 44);
  const tSelf = on(b, 'selfPlay', 78);
  const tWin = on(b, 'winVal', 72);
  const tLose = on(b, 'loseVal', 48);
  const tSurp = on(b, 'surpass', 64);

  // Smooth ease-out orbital 3D camera settling gracefully before final stableFrame=2680!
  const yawT = ease(clamp(b.frame / 2520));
  const yaw = mix(-0.70, -0.22, yawT);
  const pitch = mix(0.48, 0.36, tSelf);
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 5.5,
    cx: 655,
    cy: 492,
    scale: 825,
    target: [0, 0, mix(0.12, 0.56, tWin)],
    lightDir: [0.42, -0.54, 0.74],
  });

  // --- 1. Low-elevation 8x8 3D Perspective Checkers Board on z = 0 ---
  const boardA = intro * mix(0.45, 1, tChk);
  const half = 1.56;
  const tileStep = (half * 2) / 8;

  type TileQuad = {pts: Point[]; depth: number; dark: boolean};
  const tiles: TileQuad[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const u0 = -half + c * tileStep;
      const u1 = u0 + tileStep;
      const v0 = -half + r * tileStep;
      const v1 = v0 + tileStep;
      const p00 = cam.project([u0, v0, 0]);
      const p10 = cam.project([u1, v0, 0]);
      const p11 = cam.project([u1, v1, 0]);
      const p01 = cam.project([u0, v1, 0]);
      if (!p00.visible || !p10.visible || !p11.visible || !p01.visible) continue;
      if (p00.y > 855 || p10.y > 855 || p11.y > 855 || p01.y > 855) continue;
      tiles.push({
        pts: [
          [p00.x, p00.y],
          [p10.x, p10.y],
          [p11.x, p11.y],
          [p01.x, p01.y],
        ],
        depth: (p00.depth + p10.depth + p11.depth + p01.depth) * 0.25,
        dark: (r + c) % 2 === 1,
      });
    }
  }
  tiles.sort((a, c) => c.depth - a.depth);
  for (const t of tiles) {
    g.poly(t.pts, {
      fill: t.dark ? P.blue : P.axis,
      line: P.cyan,
      st: 0.7,
      a: boardA * (t.dark ? 0.36 : 0.14),
      fillAlpha: 0.85,
      main: true,
    });
  }

  drawGrid3D(g, cam, {
    xRange: [-half, half],
    yRange: [-half, half],
    z: 0.005,
    stepX: half * 2,
    stepY: half * 2,
    color: P.cyan,
    borderColor: P.lightCyan,
    a: 0,
    borderAlpha: boardA * 0.92,
    st: 2.0,
    main: true,
  });
  const axes3DA = Math.max(boardA * 0.42, tSelf * 0.82);
  if (axes3DA > 0.05) {
    drawAxes3D(g, cam, {
      xRange: [-half, half],
      yRange: [-half, half],
      zRange: [0, 1.62],
      origin: [-half, -half, 0],
      ticks: 4,
      color: P.gloss,
      a: axes3DA,
      main: true,
    });
  }

  // --- 2. 12 Luminous 3D Checkers Pieces with Smooth Floating-Point Self-Play Arcs ---
  const playSpeed = mix(0.014, 0.042, tSelf);
  const hopWave = 0.5 - 0.5 * Math.cos(b.frame * playSpeed);
  const pieceDepths = CHECKERS_PIECES.map((pc, idx) => {
    let u = -half + (pc.col + 0.5) * tileStep;
    let v = -half + (pc.row + 0.5) * tileStep;
    let z = 0.04;
    if (pc.active) {
      const dir = pc.side === 'coral' ? 1 : -1;
      const localPhase = pc.side === 'coral' ? hopWave : 1 - hopWave;
      u += dir * tileStep * 0.92 * localPhase;
      v -= dir * tileStep * 0.92 * localPhase;
      z += 0.34 * Math.sin(localPhase * Math.PI);
    }
    const pr = cam.project([u, v, z]);
    const prShadow = cam.project([u, v, 0.01]);
    return {pc, idx, pr, prShadow, z};
  }).sort((a, c) => c.pr.depth - a.pr.depth);

  for (const item of pieceDepths) {
    if (!item.pr.visible || item.pr.y > 852) continue;
    const col = item.pc.side === 'coral' ? P.coral : P.white;
    const rad = mix(11.5, 8.2, clamp((item.pr.depth - 3.8) / 3.0));
    if (item.z > 0.08 && item.prShadow.visible && item.prShadow.y <= 852) {
      g.line([item.prShadow.x, item.prShadow.y, item.pr.x, item.pr.y], P.gold, 1.4, boardA * 0.55, false, false, true);
      g.dot(item.prShadow.x, item.prShadow.y, rad * 0.55, P.gold, boardA * 0.35);
    }
    drawGlowDot(g, item.pr.x, item.pr.y, rad, col, {
      a: boardA * 0.95,
      glow: item.pc.active ? 12 : 6,
      core: item.pc.side === 'coral' ? P.gold : P.lightCyan,
      coreRatio: 0.35,
      main: true,
    });
  }

  // --- 3. Translucent 3D Self-Play Value Surface V(s) hovering above the Checkers Board ---
  const surfLift = Math.max(tSelf * 0.52, tWin);
  if (surfLift > 0.02) {
    const surfaces: Surface3DSpec[] = [
      {
        fn: (u, v): Vec3 => [u, v, 0.24 + surfLift * checkersValueSurface(u, v)],
        uRange: [-1.42, 1.42],
        vRange: [-1.42, 1.42],
        opts: {
          nu: 16,
          nv: 16,
          color: P.green,
          color2: P.cyan,
          wireColor: P.lightCyan,
          wireSt: 0.65,
          a: surfLift * 0.36,
          shadeStrength: 0.5,
          zClip: [0.18, 1.85],
          yMaxScreen: 845,
          opacityFn: (u, v, _z, shade) => {
            const val = checkersValueSurface(u, v);
            const winWeight = ease((val - 0.52) / 0.32);
            return surfLift * 0.42 * shade * winWeight;
          },
          main: true,
        },
      },
      {
        fn: (u, v): Vec3 => [u, v, 0.24 + surfLift * checkersValueSurface(u, v)],
        uRange: [-1.42, 1.42],
        vRange: [-1.42, 1.42],
        opts: {
          nu: 16,
          nv: 16,
          color: P.coral,
          color2: P.purple,
          wireColor: P.coral,
          wireSt: 0.65,
          a: surfLift * mix(0.28, 0.44, tLose),
          shadeStrength: 0.48,
          zClip: [0.18, 1.85],
          yMaxScreen: 845,
          opacityFn: (u, v, _z, shade) => {
            const val = checkersValueSurface(u, v);
            const loseWeight = 1 - ease((val - 0.52) / 0.32);
            return surfLift * mix(0.26, 0.44, tLose) * shade * loseWeight;
          },
          main: true,
        },
      },
    ];
    drawSurfaces3D(g, cam, surfaces);

    // Pure floating-point optimal self-play policy ridge curve (zero discrete vertex snapping!)
    const activePath = checkersPolicyPath(ease(surfLift), 48, surfLift);
    drawCurve3D(g, cam, activePath, P.gold, {st: 3.6, a: surfLift * 0.96, glow: 14, main: true});
    const tip3 = activePath[activePath.length - 1];
    const tip2 = cam.project(tip3);
    if (tip2.visible && tip2.y <= 845) {
      drawGlowDot(g, tip2.x, tip2.y, 7.2, P.gold, {a: surfLift, glow: 14});
    }

    const peak2 = cam.project([0.56, 0.42, 0.24 + surfLift * checkersValueSurface(0.56, 0.42) + 0.16]);
    if (peak2.visible && peak2.y > 72 && peak2.y < 840) {
      safeText(g, 'Win Peak', peak2.x + 18, peak2.y - 16, 22, 'anchor', {
        color: P.green,
        a: tWin * 0.96,
        align: 'left',
        weight: 700,
      });
    }
    const valley2 = cam.project([-0.68, -0.48, 0.24 + surfLift * checkersValueSurface(-0.68, -0.48) - 0.04]);
    if (tLose > 0.1 && valley2.visible && valley2.y > 72 && valley2.y < 840) {
      const lblX = 258;
      const lblY = 588;
      g.bezier([valley2.x - 10, valley2.y + 4], [valley2.x - 70, valley2.y + 24], [lblX + 44, lblY], [lblX + 10, lblY], P.coral, {
        st: 1.8,
        a: tLose * 0.78,
        dashed: true,
      });
      drawGlowDot(g, valley2.x, valley2.y, 4.4, P.coral, {a: tLose * 0.9, glow: 8});
      safeText(g, 'Defeat Valley', lblX, lblY, 22, 'anchor', {
        color: P.coral,
        a: tLose * 0.95,
        align: 'right',
        minX: 52,
      });
    }

    g.tex(`\\textcolor{${P.green}}{V}(\\textcolor{${P.cyan}}{s}) \\in [0, 1]`, 285, 134, 36, 'formula', {
      a: tWin,
      glow: 8,
    });
  }

  // --- 4. Right Stage: 1959 Identity, Self-Play Counter & Skill Bar Surpassing Samuel ---
  const rx0 = 1235;
  const rxCenter = 1530;

  if (tSam > 0.005) {
    safeText(g, '1959', rxCenter, 146, 48, 'number', {
      color: P.gold,
      a: tSam,
      weight: 700,
    });
    safeText(g, 'Arthur Samuel', rxCenter, 206, 26, 'anchor', {
      color: P.white,
      a: tSam * 0.95,
      weight: 700,
    });
  }

  if (tExp > 0.005) {
    safeText(g, 'No Explicit Rules', rxCenter, 274, 24, 'anchor', {
      color: P.lightCyan,
      a: tExp * 0.94,
    });
  }

  // Self-Play Games Counter bound dynamically to selfPlay cue
  if (tSelf > 0.01) {
    const selfStart = cueFrame(b, 'selfPlay');
    const games = Math.round(10000 * ease(clamp((b.frame - selfStart) / 560)));
    safeText(g, `Self-Play: ${games.toLocaleString('en-US')} Games`, rxCenter, 368, 25, 'number', {
      color: P.cyan,
      a: tSelf * 0.96,
      weight: 700,
    });
  }

  // Horizontal Skill Level Comparison Bars
  const barX = rx0 + 25;
  const barMaxW = 540;
  const samuelW = 355;
  const benchX = barX + samuelW;
  const bar1Y = 474;
  const bar2Y = 588;
  const barH = 38;
  const meterA = Math.max(tChk * 0.68, tSelf);

  if (meterA > 0.01) {
    safeText(g, 'Arthur Samuel', barX, bar1Y - 24, 22, 'gloss', {
      color: P.gloss,
      a: meterA * 0.94,
      align: 'left',
    });
    g.gradRect([barX, bar1Y, samuelW * ease(meterA), barH], P.axis, P.gloss, {
      dir: 'x',
      line: P.gloss,
      st: 1.4,
      a: meterA * 0.82,
      main: true,
    });

    g.line([benchX, bar1Y - 10, benchX, bar2Y + barH + 14], P.gold, 2.2, meterA * 0.88, false, true, true, 8 * tSurp);

    safeText(g, 'Checkers Program', barX, bar2Y - 24, 22, 'anchor', {
      color: P.cyan,
      a: meterA * 0.96,
      align: 'left',
      weight: 700,
    });
    const progW = mix(52, mix(332, barMaxW * 0.94, tSurp), tSelf);
    const [aCyanBar, aGoldBar] = crossfade(tSurp);
    if (aCyanBar > 0.01) {
      g.gradRect([barX, bar2Y, progW, barH], P.blue, P.cyan, {
        dir: 'x',
        line: P.lightCyan,
        st: 1.6,
        a: meterA * 0.92 * aCyanBar,
        glow: 10 * aCyanBar,
        main: true,
      });
    }
    if (aGoldBar > 0.01) {
      g.gradRect([barX, bar2Y, progW, barH], P.green, P.gold, {
        dir: 'x',
        line: P.gold,
        st: 1.8,
        a: meterA * 0.96 * aGoldBar,
        glow: 14 * aGoldBar,
        main: true,
      });
    }

    if (tSurp > 0.25) {
      const sa = ease((tSurp - 0.25) / 0.5);
      safeText(g, 'Surpassed Creator', barX + progW, bar2Y + barH + 48, 23, 'anchor', {
        color: P.gold,
        a: sa,
        align: 'right',
        maxX: 1865,
        weight: 700,
      });
    }
  }
}

// ===========================================================================
// s06 · narrow_tasks_to_go (2526f)
// ===========================================================================
const TIMELINE_AX = createAxes2D({
  x0: 175,
  y0: 515,
  x1: 1745,
  y1: 155,
  xRange: [0, 100],
  yRange: [0, 100],
});

function narrowTasksToGo(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tToday = on(b, 'today', 52);
  const tBeyond = on(b, 'beyondHuman', 50);
  const tNarrow = on(b, 'narrow', 46);
  const tSpeech = on(b, 'speech', 52);
  const tGo = on(b, 'goGame', 56);
  const tComp = on(b, 'compute', 56);
  const tSelf = on(b, 'selfPlay', 48);
  const tMile = on(b, 'milestone', 48);

  // --- Central Timeline Spine & Narrow-Task Performance Curve ---
  const spineT = ease(Math.max(intro * 0.35, tToday));
  const spineEnd = mix(TIMELINE_AX.x0 + 180, TIMELINE_AX.x1, spineT);
  g.line([TIMELINE_AX.x0, TIMELINE_AX.y0, spineEnd, TIMELINE_AX.y0], P.cyan, 3.0, intro * 0.9, true, true, false, 10);

  // Dashed golden Human Level benchmark across canvas
  const humanY = TIMELINE_AX.py(54);
  if (tToday > 0.05 || intro > 0.1) {
    const hA = Math.max(intro * 0.45, tBeyond);
    g.line([TIMELINE_AX.x0, humanY, TIMELINE_AX.x1, humanY], P.gold, 2.2, hA * 0.85, false, true, true, 8 * tBeyond);
    safeText(g, 'Human Level', TIMELINE_AX.x1, humanY + 28, 22, 'anchor', {
      color: P.gold,
      a: hA * 0.95,
      align: 'right',
      weight: 700,
    });
  }

  // Smooth ascending performance curve crossing above Human Level
  const perfFn = (x: number) => 22 + 64 * (1 / (1 + Math.exp(-(x - 42) / 14)));
  const curveT = Math.max(intro * 0.25, tBeyond * 0.55 + tGo * 0.45);
  drawCurve2D(g, TIMELINE_AX, perfFn, {
    color: P.green,
    st: 3.6,
    a: intro * 0.94,
    t: clamp(curveT),
    glow: 12,
    main: true,
  });

  // --- Milestone 1 (Left · x = 375): 1959 Arthur Samuel Checkers Emblem ---
  const m1X = 375;
  const m1Glow = mix(8, 16, tMile);
  drawMiniCheckersEmblem(g, m1X, 232, 122, intro * mix(0.85, 1, tMile), m1Glow, b.frame);
  g.line([m1X, 304, m1X, TIMELINE_AX.y0], P.cyan, 1.8, intro * 0.65, false, false, true);
  const [m1Cyan, m1Gold] = crossfade(tMile);
  if (m1Cyan > 0.01) drawGlowDot(g, m1X, TIMELINE_AX.y0, 7.5, P.cyan, {a: intro * m1Cyan, glow: m1Glow});
  if (m1Gold > 0.01) drawGlowDot(g, m1X, TIMELINE_AX.y0, 7.5, P.gold, {a: intro * m1Gold, glow: m1Glow});
  safeText(g, '1959 · Checkers', m1X, TIMELINE_AX.y0 + 34, 24, 'number', {
    color: P.lightCyan,
    a: intro * 0.95,
    weight: 700,
  });
  if (tMile > 0.05) {
    drawRing(g, m1X, 232, 86, P.gold, {st: 2.6, a: tMile * 0.9, glow: 14});
    safeText(g, 'Origin Milestone', m1X, 118, 22, 'anchor', {color: P.gold, a: tMile * 0.95, weight: 700});
  }

  // --- Milestone 2 (Center · x = 960): Speech Recognition Spectrogram Envelope ---
  const m2X = 960;
  const spA = Math.max(tNarrow * 0.35, tSpeech);
  if (spA > 0.01) {
    const specW = 240;
    const specY = 230;
    const barsN = 25;
    const bStep = specW / barsN;
    const envTop: Point[] = [];
    const envBot: Point[] = [];
    for (let i = 0; i < barsN; i++) {
      const u = i / (barsN - 1);
      const env = Math.sin(u * Math.PI);
      const amp =
        (16 + 48 * Math.abs(Math.sin(u * 8.2 + b.frame * 0.06)) * Math.abs(Math.cos(u * 4.5 - b.frame * 0.036))) *
        env;
      const bx = m2X - specW * 0.5 + i * bStep;
      g.gradRect([bx + 1.5, specY - amp, bStep - 3, amp * 2], P.lightCyan, P.cyan, {
        dir: 'y',
        line: P.cyan,
        st: 0.8,
        a: spA * 0.72,
        glow: 6,
        main: i === 0 || i === barsN - 1,
      });
      envTop.push([bx + bStep * 0.5, specY - amp - 4]);
      envBot.push([bx + bStep * 0.5, specY + amp + 4]);
    }
    g.path(envTop, P.lightCyan, 2.0, spA * 0.9, false, false, 8);
    g.path(envBot, P.lightCyan, 2.0, spA * 0.9, false, false, 8);
    g.line([m2X, 304, m2X, TIMELINE_AX.y0], P.lightCyan, 1.8, spA * 0.65, false, false, true);
    drawGlowDot(g, m2X, TIMELINE_AX.y0, 7.5, P.lightCyan, {a: spA, glow: 10});
    safeText(g, 'Speech Recognition', m2X, TIMELINE_AX.y0 + 34, 23, 'anchor', {
      color: P.lightCyan,
      a: spA * 0.95,
      weight: 700,
    });
  }

  // --- Milestone 3 (Right · x = 1525): 19x19 Go Board Focal Grid & Winning Stone Ripple ---
  const m3X = 1525;
  const goA = Math.max(tNarrow * 0.3, tGo);
  if (goA > 0.01) {
    const gSize = 148;
    const gx0 = m3X - gSize * 0.5;
    const gy0 = 148;
    const lines = 8;
    const step = gSize / lines;
    for (let i = 0; i <= lines; i++) {
      const p = i * step;
      g.line([gx0 + p, gy0, gx0 + p, gy0 + gSize], P.gold, 1.2, goA * 0.45);
      g.line([gx0, gy0 + p, gx0 + gSize, gy0 + p], P.gold, 1.2, goA * 0.45);
    }
    g.rect([gx0, gy0, gSize, gSize], P.gold, 2.0, goA * 0.88, true, false, 8);

    for (const [r, c, side] of GO_STONES) {
      const sx = gx0 + c * step;
      const sy = gy0 + r * step;
      if (side === 'light') {
        drawGlowDot(g, sx, sy, 7.2, P.white, {a: goA * 0.96, glow: 8, coreRatio: 0});
      } else {
        g.dot(sx, sy, 7.2, P.bg, goA, false, 0);
        drawRing(g, sx, sy, 7.2, P.cyan, {st: 2.2, a: goA * 0.95, glow: 8});
      }
    }
    const rippleP = (b.frame * 0.016) % 1;
    drawRing(g, gx0 + 4 * step, gy0 + 4 * step, 8 + rippleP * 44, P.gold, {
      st: 2.0,
      a: goA * (1 - rippleP) * 0.85,
      glow: 10,
    });

    g.line([m3X, gy0 + gSize + 10, m3X, TIMELINE_AX.y0], P.gold, 1.8, goA * 0.65, false, false, true);
    drawGlowDot(g, m3X, TIMELINE_AX.y0, 7.5, P.gold, {a: goA, glow: 12});
    safeText(g, 'Go (19×19)', m3X, TIMELINE_AX.y0 + 34, 24, 'anchor', {
      color: P.gold,
      a: goA * 0.96,
      weight: 700,
    });
  }

  // --- Bottom Full-Width Compute & Self-Play Intensity Jewel Bar ---
  const barA = Math.max(intro * 0.42, tNarrow * 0.65, tComp);
  if (barA > 0.01) {
    const bx = 240;
    const bw = 1440;
    const by = 684;
    const bh = 24;
    const fillProg = clamp(0.14 + 0.14 * tToday + 0.38 * tComp + 0.34 * tSelf);

    g.rect([bx, by, bw, bh], P.axis, 1.4, barA * 0.55, true);
    g.gradRect([bx, by, bw * fillProg, bh], P.cyan, P.gold, {
      dir: 'x',
      line: P.gold,
      st: 1.5,
      a: barA * 0.92,
      glow: 12 * Math.max(tComp, tSelf),
      main: true,
    });
    safeText(g, 'Compute & Self-Play', 960, 646, 24, 'anchor', {
      color: P.gold,
      a: barA * 0.95,
      weight: 700,
    });
  }
}

// ===========================================================================
// s07 · tom_mitchell_etp (2409f) — 300gsm ARCHIVAL COTTON PAPER + WATERCOLOR + INK PLATE #1!
// ===========================================================================
function tomMitchellEtp(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tSam = on(b, 'samuelRef', 42);
  const tMit = on(b, 'mitchell', 44);
  const tWP = on(b, 'wellPosed', 44);
  const tE = on(b, 'expE', 42);
  const tT = on(b, 'taskT', 42);
  const tP = on(b, 'perfP', 42);
  const wImp = on(b, 'improve', 52);
  const tImp = on(b, 'improve', 44);
  const rhymeStart = cueFrame(b, 'rhyme');
  const tRhy = windowAt(b, rhymeStart, rhymeStart + 210, 24, 28);
  const tTrE = on(b, 'triadE', 34);
  const tTrT = on(b, 'triadT', 34);
  const tTrP = on(b, 'triadP', 34);
  const tRul = on(b, 'goldRuler', 48);

  // Tactile 300gsm cotton sheet physical settle over first 48f, then 100% locked identity (0 jitter!)
  const settle = ease(clamp(b.frame / 48));
  if (settle < 0.9999) {
    g.camera(mix(1.015, 1.0, settle), 0, mix(-8, 0, settle), [960, 457]);
  }

  // 300gsm Arches archival cotton rag sheet (84.2% wide, 83.4% high, ends at y=828 << 890)
  const px = 152;
  const py = 86;
  const pw = 1616;
  const ph = 742;
  g.paper([px, py, pw, ph], intro, 22901);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;
  const colE = PAPER_INK.prussian;
  const colT = PAPER_INK.emerald;
  const colP = PAPER_INK.ochre;

  // --- Refined Scholarly Masthead + Hand-Ruled Double Booktabs Rule ---
  const headA = Math.max(intro * 0.72, tMit * 0.85, tWP);
  safeText(g, 'Well-Posed Learning Problem', 960, 138, 30, 'anchor', {
    color: ink,
    a: headA,
    weight: 700,
  });
  g.booktabsRule(248, 1672, 174, ruleInk, {
    a: intro * 0.84,
    t: ease(clamp(b.frame / 48)),
    double: true,
    seed: 101,
  });

  // --- Hero Band (y = 252): Strictly mutually exclusive Samuel Epigraph -> Mitchell Master Theorem ---
  const impStart = cueFrame(b, 'improve');
  const samOut = offAt(b, impStart - 34, 28); // reaches exact 0 at impStart - 6!
  const samHeroA = Math.max(intro * 0.82, tSam) * samOut;
  if (samHeroA > 0.005) {
    g.watercolor([545, 222, 830, 58], PAPER_INK.goldWash, {
      a: samHeroA * 0.42,
      t: Math.max(intro * 0.7, tSam),
      style: 'wash',
      seed: 107,
      pooling: 0.75,
    });
    safeText(g, '"Learn without being explicitly programmed."', 960, 246, 28, 'sample', {
      color: ink,
      a: samHeroA * 0.96,
    });
    safeText(g, '— Arthur Samuel, 1959', 960, 288, 20, 'source', {
      color: sepia,
      a: samHeroA * 0.88,
    });
  }

  // Hero Fountain-Pen Master Formalism + Organic Watercolor Highlighter Washes
  const heroTex = `\\textcolor{${colE}}{E} \\;\\uparrow \\;\\Longrightarrow\\; \\textcolor{${colP}}{P}(\\textcolor{${colT}}{T}) \\;\\uparrow`;
  const heroSize = 54;
  const heroY = 252;
  const heroM = measureTex(heroTex, heroSize);
  const heroLeft = 960 - heroM.width * 0.5;
  const wLhs = measureTex(`E \\;\\uparrow`, heroSize).width;
  const wRhs = measureTex(`P(T) \\;\\uparrow`, heroSize).width;

  if (tImp > 0.005 && wImp > 0.55) {
    const washProg = ease((wImp - 0.55) / 0.45);
    g.watercolor([heroLeft - 14, heroY - 34, wLhs + 28, 68], PAPER_INK.prussianWash, {
      a: 0.72,
      t: washProg,
      style: 'wash',
      seed: 113,
      pooling: 0.88,
    });
    g.watercolor([960 + heroM.width * 0.5 - wRhs - 14, heroY - 34, wRhs + 28, 68], PAPER_INK.ochreWash, {
      a: 0.76,
      t: washProg,
      style: 'wash',
      seed: 127,
      pooling: 0.9,
    });
  }
  if (wImp > 0.005) {
    g.tex(heroTex, 960, heroY, heroSize, 'formula', {
      color: ink,
      a: clamp(wImp * 2.2),
      write: wImp,
      ink: 'fountain',
    });
  }

  // Subtle single booktabs rule separating master theorem from twin archival plates
  g.booktabsRule(248, 1672, 330, ruleInk, {
    a: intro * 0.58,
    t: ease(clamp((b.frame - 20) / 52)),
    double: false,
    seed: 131,
  });

  // --- Lower-Left Plate (x: 215..925, y: 350..790): Hand-Inked Triangular (E, T, P) Feedback Loop ---
  const tNode: Point = [575, 444];
  const eNode: Point = [385, 670];
  const pNode: Point = [765, 670];
  const nodeR = 46;

  const actE = Math.max(tWP * 0.35, tE, tTrE);
  const actT = Math.max(tWP * 0.35, tT, tTrT);
  const actP = Math.max(tWP * 0.35, tP, tTrP);

  // Hand-drafted clockwise fountain-pen arrows sweep cleanly as E, T, P & improve are spoken
  if (tE > 0.005) {
    // E -> T (Prussian fountain-pen curve)
    g.inkBezier(
      [eNode[0] + 18, eNode[1] - 52],
      [428, 520],
      [482, 472],
      [tNode[0] - 50, tNode[1] + 16],
      colE,
      {st: 2.8, a: tE * 0.92, t: tE, arrow: true, seed: 137, wobble: 0.9, wetTip: true},
    );
  }
  if (tT > 0.005) {
    // T -> P (Botanical emerald fountain-pen curve)
    g.inkBezier(
      [tNode[0] + 50, tNode[1] + 16],
      [668, 472],
      [722, 520],
      [pNode[0] - 18, pNode[1] - 52],
      colT,
      {st: 2.8, a: tT * 0.92, t: tT, arrow: true, seed: 139, wobble: 0.9, wetTip: true},
    );
  }
  const retArrowT = Math.max(tP * 0.0, wImp);
  if (retArrowT > 0.005) {
    // P -> E (Burnt ochre return curve)
    g.inkBezier(
      [pNode[0] - 56, pNode[1] + 12],
      [635, 720],
      [515, 720],
      [eNode[0] + 56, eNode[1] + 12],
      colP,
      {st: 2.8, a: retArrowT * 0.92, t: retArrowT, arrow: true, seed: 149, wobble: 0.9, wetTip: true},
    );
  }

  // Playful vermilion dotted rhyme resonance arc inside triangle when Andrew jokes about "E, T, P" rhyming!
  if (tRhy > 0.01) {
    g.inkBezier([458, 636], [516, 540], [634, 540], [692, 636], PAPER_INK.vermilion, {
      st: 2.1,
      a: tRhy * 0.85,
      t: tRhy,
      dashed: true,
      seed: 151,
      wobble: 0.7,
      wetTip: false,
    });
    safeText(g, 'E · T · P', 575, 594, 22, 'anchor', {
      color: PAPER_INK.vermilion,
      a: tRhy * 0.92,
      weight: 700,
    });
  }

  const paintArchivalNode = (
    pt: Point,
    letter: string,
    label: string,
    inkCol: string,
    washCol: string,
    act: number,
    seed: number,
    labelPos: 'topRight' | 'bottom',
  ) => {
    if (act <= 0.005) return;
    g.watercolor([pt[0] - 32, pt[1] - 30, 64, 60], washCol, {
      a: act * 0.52,
      t: 1,
      style: 'wash',
      seed,
      pooling: 0.7,
    });
    drawRing(g, pt[0], pt[1], nodeR, inkCol, {st: 2.8, a: act * 0.96, glow: 0});
    drawRing(g, pt[0], pt[1], nodeR + 5, ruleInk, {st: 1.0, a: act * 0.34, glow: 0});
    g.tex(`\\textcolor{${inkCol}}{${letter}}`, pt[0], pt[1], 38, 'formula', {
      a: act,
      ink: 'fountain',
    });
    if (labelPos === 'topRight') {
      safeText(g, label, pt[0] + 72, pt[1] - 2, 23, 'anchor', {
        color: ink,
        a: act * 0.92,
        align: 'left',
      });
    } else {
      safeText(g, label, pt[0], pt[1] + 72, 23, 'anchor', {
        color: ink,
        a: act * 0.92,
      });
    }
  };

  paintArchivalNode(tNode, 'T', 'Task', colT, PAPER_INK.emeraldWash, actT, 157, 'topRight');
  paintArchivalNode(eNode, 'E', 'Experience', colE, PAPER_INK.prussianWash, actE, 163, 'bottom');
  paintArchivalNode(pNode, 'P', 'Performance', colP, PAPER_INK.ochreWash, actP, 167, 'bottom');

  // Subtle vertical hand-ruled margin separating left diagram & right scholarly key
  g.inkLine([952, 362, 952, 780], ruleInk, {
    st: 1.2,
    a: intro * 0.55,
    t: ease(clamp((b.frame - 36) / 60)),
    wobble: 0.45,
    wetTip: false,
    seed: 173,
  });

  // --- Lower-Right Plate (x: 1015..1680, y: 365..780): Archival Triad Key + Yardstick Ribbon ---
  const keyRows: readonly [string, string, string, string, number, number, number][] = [
    ['E', 'Experience', colE, PAPER_INK.prussianWash, 424, Math.max(tE, tTrE), 179],
    ['T', 'Task', colT, PAPER_INK.emeraldWash, 520, Math.max(tT, tTrT), 181],
    ['P', 'Performance', colP, PAPER_INK.ochreWash, 616, Math.max(tP, tTrP), 191],
  ];
  for (const [ltr, desc, col, wash, ry, ra, seed] of keyRows) {
    if (ra <= 0.005) continue;
    g.watercolor([1022, ry - 26, 7.5, 52], col, {
      a: ra * 0.94,
      t: ra,
      style: 'bar',
      seed,
      pooling: 0.88,
    });
    g.watercolor([1036, ry - 28, 608, 56], wash, {
      a: ra * 0.46,
      t: ra,
      style: 'wash',
      seed: seed + 3,
      pooling: 0.55,
    });
    g.tex(`\\textcolor{${col}}{${ltr}}`, 1084, ry, 34, 'formula', {
      a: ra,
      ink: 'fountain',
    });
    safeText(g, desc, 1142, ry, 26, 'anchor', {
      color: ink,
      a: ra * 0.96,
      align: 'left',
      weight: 700,
    });
  }

  // Bottom-right scholarly yardstick ribbon (sweeps cleanly 0 -> 1 on goldRuler!)
  if (tRul > 0.01) {
    g.watercolor([1022, 706, 7.5, 54], PAPER_INK.iris, {
      a: tRul * 0.94,
      t: tRul,
      style: 'bar',
      seed: 193,
      pooling: 0.9,
    });
    g.watercolor([1036, 704, 608, 58], PAPER_INK.goldWash, {
      a: tRul * 0.62,
      t: tRul,
      style: 'wash',
      seed: 197,
      pooling: 0.65,
    });
    g.tex(
      `\\Delta P(T) > 0 \\quad\\text{with}\\quad E`,
      1340,
      733,
      30,
      'formula',
      {color: ink, a: tRul, ink: 'fountain'},
    );
  }

  // Archival attribution at bottom-right of 300gsm cotton sheet (y = 804 <= 828)
  safeText(g, 'Samuel 1959 · Mitchell 1997', px + pw - 54, py + ph - 24, 19, 'source', {
    color: sepia,
    a: intro * 0.88,
    align: 'right',
  });
}

// ===========================================================================
// s08 · checkers_through_etp (2623f)
// ===========================================================================
function checkersThroughEtp(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tMapE = on(b, 'mapE', 50);
  const tMapT = on(b, 'mapT', 50);
  const tMapP = on(b, 'mapP', 50);
  const tGrow = on(b, 'growEP', 96);
  const tWP = on(b, 'wellPosed', 46);
  const tFive = on(b, 'fiveModules', 84);
  const tStar = on(b, 'fiveStar', 56);
  const tSup = on(b, 'supervised', 48);

  const [phase1A, phase2A] = phaseSwap(tFive);

  // --- Left Persistent Hub: Luminous (E, T, P) Triangle gliding smoothly into Starburst Center ---
  const hubCx = mix(360, 335, tFive);
  const hubCy = 445;
  const triScale = mix(1.0, 0.86, tFive);

  const ptE: Point = [hubCx - 110 * triScale, hubCy - 152 * triScale];
  const ptT: Point = [hubCx + 110 * triScale, hubCy];
  const ptP: Point = [hubCx - 110 * triScale, hubCy + 152 * triScale];

  g.bezier([ptE[0] + 40, ptE[1] + 18], [hubCx + 10, hubCy - 96], [hubCx + 68, hubCy - 62], [ptT[0] - 32, ptT[1] - 34], P.cyan, {
    st: 2.4,
    a: intro * 0.72,
    arrow: true,
    glow: 6,
    main: true,
  });
  g.bezier([ptT[0] - 32, ptT[1] + 34], [hubCx + 68, hubCy + 62], [hubCx + 10, hubCy + 96], [ptP[0] + 40, ptP[1] - 18], P.green, {
    st: 2.4,
    a: intro * 0.72,
    arrow: true,
    glow: 6,
    main: true,
  });
  g.bezier([ptP[0], ptP[1] - 44], [ptP[0] - 30, hubCy], [ptE[0] - 30, hubCy], [ptE[0], ptE[1] + 44], P.gold, {
    st: 2.4,
    a: intro * 0.72,
    arrow: true,
    glow: 6,
    main: true,
  });

  const paintDarkNode = (pt: Point, letter: string, col: string, glowVal: number) => {
    drawEllipse(g, pt[0], pt[1], 40 * triScale, 40 * triScale, {
      fill: col,
      line: col,
      st: 3.0,
      a: intro,
      fillAlpha: 0.14,
      glow: glowVal,
      main: true,
    });
    g.tex(`\\textcolor{${col}}{${letter}}`, pt[0], pt[1], 36 * triScale, 'formula', {a: intro, glow: 6});
  };
  paintDarkNode(ptE, 'E', P.cyan, mix(8, 15, tMapE));
  paintDarkNode(ptT, 'T', P.green, mix(8, 15, tMapT));
  paintDarkNode(ptP, 'P', P.gold, mix(8, 15, tMapP));

  // --- Phase 1 (Right · x: 960..1820): Checkers Instantiation of (E, T, P) ---
  if (phase1A > 0.005) {
    const mA = intro * phase1A;
    const row1Y = 206;
    const row2Y = 445;
    const row3Y = 684;
    const targetX = 1045;

    // 1. E -> Self-Play Counter & Trajectory Spark Stream
    const eA = mA * tMapE;
    if (eA > 0.005) {
      g.bezier([ptE[0] + 46, ptE[1]], [640, ptE[1]], [760, row1Y], [targetX - 18, row1Y], P.cyan, {
        st: 3.0,
        a: eA * 0.92,
        t: tMapE,
        arrow: true,
        glow: 10,
        main: true,
      });
      const count = Math.round(mix(1200, 50000, tGrow));
      safeText(g, `${count.toLocaleString('en-US')}+ Games`, 1255, row1Y - 22, 34, 'number', {
        color: P.cyan,
        a: eA,
        weight: 700,
      });
      const wavePts: Point[] = [];
      for (let i = 0; i <= 32; i++) {
        const u = i / 32;
        const sx = mix(1090, 1420, u);
        const sy = row1Y + 26 + Math.sin(u * Math.PI * 4 - b.frame * 0.09) * 10;
        wavePts.push([sx, sy]);
      }
      g.path(wavePts, P.lightCyan, 2.2, eA * 0.85, false, false, 8);
      safeText(g, 'Self-Play Games', 1485, row1Y, 25, 'anchor', {
        color: P.white,
        a: eA,
        align: 'left',
        maxX: 1865,
        weight: 700,
      });
    }

    // 2. T -> Playing Checkers Stylized Luminous Board
    const tA = mA * tMapT;
    if (tA > 0.005) {
      g.bezier([ptT[0] + 46, ptT[1]], [640, ptT[1]], [760, row2Y], [targetX - 18, row2Y], P.green, {
        st: 3.0,
        a: tA * 0.92,
        t: tMapT,
        arrow: true,
        glow: 10,
        main: true,
      });
      drawMiniCheckersEmblem(g, 1255, row2Y, 122, tA, 10, b.frame);
      safeText(g, 'Playing Checkers', 1485, row2Y, 25, 'anchor', {
        color: P.white,
        a: tA,
        align: 'left',
        maxX: 1865,
        weight: 700,
      });
    }

    // 3. P -> Smoothly Climbing Win Probability Circular Dial (48% -> 89%)
    const pA = mA * tMapP;
    if (pA > 0.005) {
      g.bezier([ptP[0] + 46, ptP[1]], [705, ptP[1]], [785, row3Y], [targetX - 18, row3Y], P.gold, {
        st: 3.0,
        a: pA * 0.92,
        t: tMapP,
        arrow: true,
        glow: 10,
        main: true,
      });
      const dialCx = 1255;
      const dialCy = row3Y;
      const dialR = 62;
      const winPct = mix(0.48, 0.89, tGrow);
      drawRing(g, dialCx, dialCy, dialR, P.axis, {st: 6.0, a: pA * 0.42, main: true});
      drawArcPath(g, dialCx, dialCy, dialR, -Math.PI * 0.5, -Math.PI * 0.5 + winPct * Math.PI * 2, P.gold, {
        st: 7.0,
        a: pA,
        glow: 14,
        main: true,
      });
      safeText(g, `${Math.round(winPct * 100)}%`, dialCx, dialCy, 32, 'number', {
        color: P.gold,
        a: pA,
        weight: 700,
      });
      safeText(g, 'Win Probability', 1485, row3Y, 25, 'anchor', {
        color: P.white,
        a: pA,
        align: 'left',
        maxX: 1865,
        weight: 700,
      });
    }

    if (tWP > 0.05) {
      g.tex(`\\textcolor{${P.cyan}}{E} \\uparrow \\;\\Longrightarrow\\; \\textcolor{${P.gold}}{P} \\uparrow`, 1430, 804, 34, 'formula', {
        a: mA * tWP,
        glow: 8,
      });
    }
  }

  // --- Phase 2: Five CS229 Core Starburst Beams radiating from (E, T, P) Hub ---
  if (phase2A > 0.005) {
    const startX = hubCx + 150;
    const endX = 1190;
    const labelX = 1235;

    CS229_MODULES.forEach((mod, idx) => {
      const stagger = ease((Math.max(phase2A, tStar) - idx * 0.08) / 0.55);
      if (stagger <= 0.005) return;
      const isFirst = Boolean(mod.active);
      const beamAlpha = isFirst
        ? phase2A * mix(0.85, 1.0, tSup)
        : phase2A * mix(0.52, 0.38, tSup);
      const col = isFirst ? P.cyan : P.gloss;

      g.bezier([startX, hubCy], [startX + 210, hubCy], [endX - 230, mod.y], [endX, mod.y], col, {
        st: isFirst ? mix(3.2, 4.6, tSup) : 2.0,
        a: beamAlpha * stagger,
        t: stagger,
        arrow: true,
        glow: isFirst ? mix(10, 18, tSup) : 0,
        main: true,
      });

      drawGlowDot(g, endX + 12, mod.y, isFirst ? 8.5 : 5.0, isFirst ? P.lightCyan : P.gloss, {
        a: beamAlpha * stagger,
        glow: isFirst ? 14 : 0,
        main: true,
      });

      if (isFirst) {
        g.line([labelX, mod.y + 30, labelX + 350 * stagger, mod.y + 30], P.cyan, 2.4, beamAlpha * stagger * 0.78, false, true, false, 10);
      }

      safeText(g, mod.label, labelX, mod.y, isFirst ? 30 : 24, 'anchor', {
        color: isFirst ? P.white : P.gloss,
        a: beamAlpha * stagger,
        align: 'left',
        maxX: 1865,
        weight: isFirst ? 700 : 400,
      });
    });

    safeText(g, 'CS229 · 10 Weeks', hubCx, 742, 23, 'number', {
      color: P.gold,
      a: phase2A * 0.88,
      weight: 700,
    });
  }
}

// ===========================================================================
// Exported Act 1 Painter Map
// ===========================================================================
const scenes: Record<string, Draw> = {
  ai_new_electricity: aiNewElectricity,
  why_now_and_math_scope: whyNowAndMathScope,
  three_math_pillars: threeMathPillars,
  meaningful_superpowers: meaningfulSuperpowers,
  arthur_samuel_checkers: arthurSamuelCheckers,
  narrow_tasks_to_go: narrowTasksToGo,
  tom_mitchell_etp: tomMitchellEtp,
  checkers_through_etp: checkersThroughEtp,
};

export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
