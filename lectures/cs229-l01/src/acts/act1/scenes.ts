// Stanford CS229 L01 · Act 1 (What is Machine Learning?) — Refined 3B1B Cinema v3.
// 8 scenes: AI = New Electricity, AI ⊃ ML ⊃ DL & Growth, Three Math Pillars, Meaningful Superpowers,
// Arthur Samuel 1959 3D Checkers Value Surface, Narrow Tasks to Go, Tom Mitchell (E,T,P) Paper Card,
// Checkers via (E,T,P) & Five CS229 Core Modules.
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
  onAt,
  phaseSwap,
  safeText,
  windowAt,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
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
// Local Cinema v3 Geometric Helpers (100% PALETTE compliant, zero glass cards)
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
    // Live pulsing green ECG waveform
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
    // Sleek perspective lane curves + golden lidar sweep arc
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
    const sweep = 0.65 + 0.35 * Math.sin(frame * 0.06);
    drawArcPath(g, cx, cy + 16, 26, -Math.PI * 0.78, -Math.PI * 0.22, P.gold, {
      st: 2.0,
      a: a * sweep,
      glow: 8,
    });
    drawGlowDot(g, cx, cy + 14, 4.2, P.gold, {a, glow: 8});
  } else if (id === 'mfg') {
    // Rotating vector precision gear
    drawGear(g, cx, cy, 22, 16, 8, frame * 0.018, color, a, 8);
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
    const p = (frame * 0.018) % 1;
    const px = mix(nodes[0][0], nodes[1][0], p);
    const py = mix(nodes[0][1], nodes[1][1], p);
    drawGlowDot(g, px, py, 3.6, P.gold, {a, glow: 8});
  } else {
    // History & Law: twin harmonic corpus curve + crisp balance scale beam
    const tilt = Math.sin(frame * 0.03) * 0.14;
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
  // Subtle smoothly gliding checkers discs
  const hop = 0.5 + 0.5 * Math.sin(frame * 0.045);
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
// s01 · ai_new_electricity (1666f)
// ===========================================================================
function aiNewElectricity(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.55);
  const tCs = on(b, 'cs229', 40);
  const tElec = on(b, 'elecQuote', 44);
  const t100 = on(b, 'hundredYr', 52);
  const tToday = on(b, 'today', 60);
  const tMl = on(b, 'mlAi', 42);

  // Core transformation node coordinates (center-left balanced with 6 right-hand branches)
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
    safeText(g, '100 yr · 电力变革', 465, 305, 22, 'anchor', {
      color: P.gold,
      a: t100 * 0.92,
    });
    safeText(g, '1920s', 228, 412, 20, 'number', {color: P.gloss, a: t100 * 0.78});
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
    const sy = coreY + Math.sin(u * Math.PI * 5.2 - b.frame * 0.11) * amp;
    wavePts.push([sx, sy]);
  }
  g.path(wavePts, P.gold, 3.6, intro * mix(0.95, 0.78, tToday), true, false, 14);

  // Secondary warm orange harmonic counter-wave
  const wavePts2: Point[] = [];
  for (let i = 0; i <= waveSteps; i++) {
    const u = i / waveSteps;
    const sx = mix(leftStartX, xEnd, u);
    const env = Math.sin(u * Math.PI);
    const sy = coreY + Math.sin(u * Math.PI * 5.2 - b.frame * 0.11 + Math.PI * 0.85) * 28 * env;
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
    const u = ((b.frame * 0.011 + k / 5) % 1) * trunkProgress;
    const sx = mix(leftStartX, coreX - 48, u);
    const sy = coreY + Math.sin(u * Math.PI * 5.2 - b.frame * 0.11) * 44 * Math.sin(u * Math.PI);
    drawGlowDot(g, sx, sy, 4.8, P.gold, {a: intro * Math.sin(u * Math.PI) * 0.95, glow: 12});
  }

  // --- Center Core Transformer Node (smooth gold -> cyan induction crossfade) ---
  const pulse = 1 + 0.07 * Math.sin(b.frame * 0.07);
  if (goldPhase > 0.01) {
    drawRing(g, coreX, coreY, 48 * pulse, P.gold, {st: 2.8, a: intro * goldPhase * 0.9, glow: 14, main: true});
    drawRing(g, coreX, coreY, 72 * pulse, P.orange, {st: 1.6, a: intro * goldPhase * 0.45, glow: 8});
    drawGlowDot(g, coreX, coreY, 15, P.gold, {a: intro * goldPhase, glow: 16, main: true});
  }
  if (cyanPhase > 0.01) {
    drawRing(g, coreX, coreY, 48 * pulse, P.cyan, {st: 3.0, a: intro * cyanPhase * 0.95, glow: 16, main: true});
    drawRing(g, coreX, coreY, 74 * pulse, P.lightCyan, {st: 1.6, a: intro * cyanPhase * 0.5, glow: 10});
    drawGlowDot(g, coreX, coreY, 15, P.cyan, {a: intro * cyanPhase, glow: 16, main: true});
  }

  // Understated floating CS229 & ML identity above core (NO PPT header bar!)
  if (tCs > 0.005) {
    const csA = tCs * mix(1, 0.72, tMl);
    g.text('CS229', coreX, coreY - 122, 34, 'anchor', {
      color: P.lightCyan,
      a: csA,
      weight: 700,
    });
  }
  if (tMl > 0.005) {
    bilingualAnchor(g, 'Machine Learning', '机器学习', coreX, 152, tMl * 0.94, {
      size: 24,
      enColor: P.cyan,
      zhColor: P.gloss,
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
  const labelX = 1522;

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

    // Dual-layer smooth crossfade: 100-yr golden electrical grid arcs -> modern cyan/green AI arcs!
    const elecBranchA = elecFan * goldPhase * 0.58;
    const aiBranchA = Math.max(aiFan * 0.52, spot) * cyanPhase;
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
        st: mix(2.2, 3.3, spot),
        a: aiBranchA * 0.94,
        t: Math.max(elecFan, aiFan, spot),
        glow: mix(6, 14, spot),
        main: true,
      });
    }

    // Traveling light pulse along each active conduit (gold in 1920s phase -> white/cyan in AI phase)
    const pulseA = Math.max(elecBranchA, aiBranchA);
    if (pulseA > 0.15) {
      const tp = ((b.frame * 0.013 + idx * 0.17) % 1) * branchT;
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

    // Bespoke minimalist geometric symbol (ZERO boxes, smooth dual-layer color crossfade!)
    if (elecBranchA > 0.01) {
      drawIndustryGlyph(g, br.id, glyphX, br.y, b.frame + idx * 23, P.gold, elecBranchA * 0.68);
    }
    if (aiBranchA > 0.01) {
      drawIndustryGlyph(g, br.id, glyphX, br.y, b.frame + idx * 23, col, aiBranchA);
    }

    // Crisp right-aligned bilingual industry label with guaranteed right safety margin
    const lblA = Math.max(aiFan * 0.55, spot) * cyanPhase;
    if (lblA > 0.005) {
      safeText(g, br.en, labelX, br.y - 12, 22, 'anchor', {
        color: P.white,
        a: lblA * mix(0.68, 0.98, spot),
        align: 'left',
        maxX: 1868,
        weight: spot > 0.5 ? 700 : 400,
      });
      safeText(g, br.zh, labelX, br.y + 16, 20, 'gloss', {
        color: col,
        a: lblA * mix(0.6, 0.94, spot),
        align: 'left',
        maxX: 1868,
      });
    }
  });

  // Lower-left floating anchor (clean balance under electrical trunk, strictly y <= 795)
  if (tElec > 0.005) {
    bilingualAnchor(g, 'AI = New Electricity', '人工智能是新时代电力', 465, 768, tElec, {
      size: 27,
      enColor: P.gold,
      zhColor: P.white,
      weight: 700,
    });
  }
}

// ===========================================================================
// s02 · why_now_and_math_scope (1876f)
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
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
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
  const t229 = on(b, 'cs229Core', 52);

  // Subtle spotlight dimming of left chart once right Venn diagram takes focus
  const leftDim = mix(1, 0.62, tAI * 0.75);

  // --- Left Zone: Dual-Stream Exponential Adoption Chart (-12m -> -6m -> Now) ---
  drawAxes2D(g, GROWTH_AX, {
    a: intro * leftDim,
    xTicks: [0, 6, 12],
    yTicks: [],
    xFmt: v => (v === 0 ? '-12m' : v === 6 ? '-6m' : 'Now'),
    gridAlpha: 0.14,
    main: true,
  });
  safeText(g, 'Active ML Projects · 机器学习项目热潮', (GROWTH_AX.x0 + GROWTH_AX.x1) * 0.5, 168, 22, 'anchor', {
    color: P.lightCyan,
    a: intro * leftDim * 0.92,
  });

  // Translucent area-under-curve gradient fill for Data & Algo streams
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

  const dataProg = Math.max(tToday * 0.45, tData);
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
  const marks: readonly [number, number, string][] = [
    [0, tOne, '-12m'],
    [6, tSix, '-6m'],
    [12, tToday, 'Now'],
  ];
  for (const [tx, ta] of marks) {
    if (ta <= 0.01) continue;
    const sx = GROWTH_AX.px(tx);
    const sy = GROWTH_AX.py(dataGrowthCurve(tx));
    g.line([sx, GROWTH_AX.y0, sx, sy], P.cyan, 1.4, ta * leftDim * 0.48, false, false, true);
    drawGlowDot(g, sx, sy, 6.5, P.lightCyan, {a: ta * leftDim, glow: 10});
  }

  // Clean curve labels inside left stage
  if (tData > 0.35) {
    safeText(g, 'Data Scale · 海量数据', 525, 365, 20, 'gloss', {
      color: P.cyan,
      a: ease((tData - 0.35) / 0.5) * leftDim,
      align: 'right',
    });
  }
  if (tAlgo > 0.35) {
    safeText(g, 'Algorithms · 算法工具', 775, 232, 20, 'gloss', {
      color: P.gold,
      a: ease((tAlgo - 0.35) / 0.5) * leftDim,
      align: 'right',
    });
  }

  // Historical 20-year internet wave echo below x-axis (y = 796 <= 868)
  if (tNet20 > 0.005) {
    bilingualAnchor(g, '20 yr · Internet Wave Analogy', '堪比 20 年前互联网浪潮', 472, 796, tNet20 * leftDim, {
      size: 21,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }

  // --- Right Zone: Luminous Concentric Inclusion Ellipses (AI ⊃ ML ⊃ DL) ---
  const cx = 1385;
  const cy = 456;

  // Unified single-call g.tex above the concentric ellipses (ZERO split calls!)
  if (wScope > 0.005) {
    g.tex(
      `\\textcolor{${P.blue}}{\\mathrm{AI}} \\;\\supset\\; \\textcolor{${P.cyan}}{\\mathrm{ML}} \\;\\supset\\; \\textcolor{${P.green}}{\\mathrm{DL}}`,
      cx,
      126,
      44,
      'formula',
      {a: clamp(wScope * 1.6), write: wScope, glow: 10},
    );
  }

  // Outer Ellipse: Artificial Intelligence (AI)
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
    safeText(g, 'Artificial Intelligence · 人工智能', cx, cy - 196, 22, 'anchor', {
      color: P.lightCyan,
      a: tAI * 0.94,
    });
  }

  // Middle Ellipse: Machine Learning (ML)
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
    safeText(g, 'Machine Learning · 机器学习', cx, cy - 102, 22, 'anchor', {
      color: P.cyan,
      a: tML,
      weight: 700,
    });
  }

  // Inner Ellipse: Deep Learning (DL)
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
    safeText(g, 'Deep Learning', cx + 22, cy + 40, 22, 'anchor', {color: P.green, a: tDL, weight: 700});
    safeText(g, '深度学习', cx + 22, cy + 72, 20, 'gloss', {color: P.white, a: tDL * 0.9});
  }

  // CS229a pointer (applied ML side, lower-left of ML ring)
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
    safeText(g, '偏工程应用', ax, ay + 28, 20, 'gloss', {color: P.gloss, a: t229a * 0.88});
  }

  // CS230 pointer (Deep Learning inner ring, lower-right)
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
    safeText(g, '专注深度学习', bx, by + 28, 20, 'gloss', {color: P.gloss, a: t230 * 0.88});
  }

  // CS229 Golden Target Reticle locking onto the full Machine Learning mathematical core!
  if (t229 > 0.005) {
    const retRx = 278;
    const retRy = 186;
    const retCy = cy + 20;
    const rot = Math.sin((b.frame - 1422) * 0.025) * 0.08;
    // Four glowing golden corner reticle arcs around the ML ellipse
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
    // Crosshair ticks
    g.line([cx - retRx - 16, retCy, cx - retRx + 8, retCy], P.gold, 2.6, t229, false, false, false, 10);
    g.line([cx + retRx - 8, retCy, cx + retRx + 16, retCy], P.gold, 2.6, t229, false, false, false, 10);

    bilingualAnchor(g, 'CS229 · Mathematical Core', '数学推导核心', cx, 796, t229, {
      size: 25,
      enColor: P.gold,
      zhColor: P.white,
      weight: 700,
    });
  }
}

// ===========================================================================
// s03 · three_math_pillars (1618f)
// ===========================================================================
function threeMathPillars(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.5);
  const tCs = on(b, 'csBase', 44);
  const wBigO = on(b, 'bigO', 48);
  const tBst = on(b, 'bst', 38);
  const tProb = on(b, 'probBase', 44);
  const wExp = on(b, 'expVar', 48);
  const tLa = on(b, 'laBase', 44);
  const tMat = on(b, 'matVec', 64);
  const wEig = on(b, 'eigen', 48);
  const tEco = on(b, 'eco', 48);
  const tMatl = on(b, 'matlab', 36);
  const tPy = on(b, 'python', 44);

  // Subtle convergence hub linking all three pillars downward to CS229 engine
  const hubX = 960;
  const hubY = 678;

  // --- Pillar 1 (Left · cx=355): CS Fundamentals (Glowing BST + O(n log n) curve) ---
  const p1A = Math.max(intro * 0.35, tCs);
  const c1x = 355;
  const c1y = 260;
  if (p1A > 0.005) {
    // Glowing 7-node Binary Search Tree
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
    // Smooth traversal glow pulse gliding down root -> right -> left leaf
    const trav = (b.frame * 0.015) % 1;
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

    // Subtle miniature complexity growth curves beside/below tree (y=390..465)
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
      g.tex(`\\textcolor{${P.cyan}}{\\mathcal{O}(n \\log n)}`, c1x, 526, 36, 'formula', {
        a: clamp(wBigO * 1.6),
        write: wBigO,
        glow: 8,
      });
    }
    bilingualAnchor(g, 'CS Fundamentals', '计算机基础', c1x, 586, p1A * 0.94, {
      size: 22,
      enColor: P.cyan,
      zhColor: P.gloss,
    });
  }

  // --- Pillar 2 (Center-Top · cx=960): Probability & Statistics (Gaussian Bell Curve) ---
  const p2A = Math.max(intro * 0.28, tProb);
  const c2x = 960;
  const gBaseY = 408;
  const gSpanX = 215;
  const gHeight = 195;
  if (p2A > 0.005) {
    // Baseline & translucent gradient bell fill
    g.line([c2x - gSpanX - 18, gBaseY, c2x + gSpanX + 18, gBaseY], P.axis, 2.0, p2A * 0.8, true, true);
    const sigmaBreath = 1 + 0.06 * Math.sin(b.frame * 0.035);
    const bellPts: Point[] = [];
    const fillPts: Point[] = [[c2x - gSpanX, gBaseY]];
    for (let i = 0; i <= 60; i++) {
      const u = mix(-3.1, 3.1, i / 60);
      const sx = c2x + (u / 3.1) * gSpanX;
      const sy = gBaseY - gaussianPdf(u, 0, sigmaBreath) * gHeight;
      bellPts.push([sx, sy]);
      fillPts.push([sx, sy]);
    }
    fillPts.push([c2x + gSpanX, gBaseY]);
    g.poly(fillPts, {fill: P.gold, fill2: P.orange, a: p2A, fillAlpha: 0.22, main: true});
    g.path(bellPts, P.gold, 3.6, p2A, true, false, 12);

    // Mean vertical dashed line & Variance +/- sigma double-headed arrow
    g.line([c2x, gBaseY, c2x, gBaseY - gHeight - 14], P.white, 1.8, p2A * 0.72, false, false, true);
    const sigPx = (sigmaBreath / 3.1) * gSpanX;
    const varY = gBaseY - gHeight * 0.606;
    g.line([c2x - sigPx, varY, c2x + sigPx, varY], P.orange, 2.6, p2A * 0.92, true, false, false, 8);
    g.line([c2x + sigPx, varY, c2x - sigPx, varY], P.orange, 2.6, p2A * 0.92, true, false, false, 8);
    drawGlowDot(g, c2x, gBaseY - gHeight, 5.2, P.gold, {a: p2A, glow: 10});

    if (wExp > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{\\mathbb{E}[X]},\\;\\textcolor{${P.orange}}{\\mathrm{Var}(X)}`,
        c2x,
        472,
        36,
        'formula',
        {a: clamp(wExp * 1.6), write: wExp, glow: 8},
      );
    }
    bilingualAnchor(g, 'Probability', '概率统计', c2x, 532, p2A * 0.94, {
      size: 22,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }

  // --- Pillar 3 (Right · cx=1565): Linear Algebra (3D Basis Transform & Eigenvector) ---
  const p3A = Math.max(intro * 0.28, tLa);
  const c3x = 1565;
  const c3y = 335;
  if (p3A > 0.005) {
    const cam = makeCam3D({
      yaw: -0.62 + Math.sin(b.frame * 0.015) * 0.16,
      pitch: 0.42,
      dist: 4.8,
      cx: c3x,
      cy: c3y,
      scale: 520,
      target: [0, 0, 0.25],
    });
    // Base grid & 3D axes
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

    // Smoothly animating linear transformation of basis vectors (e1, e2) vs invariant eigenvector v!
    const shear = tMat * (0.42 + 0.16 * Math.sin((b.frame - 954) * 0.04));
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
    // Invariant eigenvector ray (dashed guide + luminous gold stretched vector Av = lambda v!)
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
        36,
        'formula',
        {a: clamp(wEig * 1.6), write: wEig, glow: 10},
      );
    }
    bilingualAnchor(g, 'Linear Algebra', '线性代数', c3x, 586, p3A * 0.94, {
      size: 22,
      enColor: P.green,
      zhColor: P.gloss,
    });
  }

  // --- Converging Pillar Conduits -> Central CS229 Core Node ---
  const convA = Math.max(tCs * 0.4, tProb * 0.6, tLa * 0.9);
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
    const pyA = Math.max(tEco * 0.45, tPy);

    safeText(g, 'MATLAB / Octave', xL, ry, 25, 'anchor', {
      color: P.gloss,
      a: matA,
      align: 'right',
    });

    // Sleek glowing transition bar & arrow sweeping cleanly from MATLAB/Octave -> Python · NumPy
    const barX0 = xL + 42;
    const barW = xR - xL - 84;
    const flowT = Math.max(tEco * 0.45, onAt(b, 1482, 92));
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
// s04 · meaningful_superpowers (1910f)
// ===========================================================================
function meaningfulSuperpowers(g: Stage, b: Clock) {
  const push = ease(b.frame / 420) * 0.014;
  breatheCam(g, b, {scale: 1 + push, ampScale: 0.004, ampY: 1.6});
  const intro = b.intro(0.5);
  const tHype = on(b, 'hype', 46);
  const tMean = on(b, 'meaning', 56);
  const tEth = on(b, 'ethics', 46);
  const tHeal = on(b, 'health', 58);
  const tTut = on(b, 'tutor', 58);
  const tCalm = on(b, 'calm', 70);
  const tDef = on(b, 'defPrep', 56);

  // Subtle ambient noise particles early (media hype) that smoothly fade as principled core emerges
  const noiseFade = intro * (1 - tMean * 0.85) * (1 - tCalm);
  if (noiseFade > 0.01) {
    for (let k = 0; k < 24; k++) {
      const ang = k * 2.39996 + b.frame * 0.006;
      const rad = 160 + (k % 6) * 95 + Math.sin(b.frame * 0.03 + k) * 18;
      const sx = 960 + Math.cos(ang) * rad * 1.45;
      const sy = 445 + Math.sin(ang) * rad * 0.62;
      if (sy > 855 || sy < 70) continue;
      g.dot(sx, sy, 2.6 + (k % 3) * 0.9, k % 2 === 0 ? P.gloss : P.gold, noiseFade * (0.25 + 0.35 * tHype), false, 4);
    }
  }

  // Softening factor during quiet convergence to scientific definition
  const soft = mix(1, 0.24, tCalm);

  // --- Center Top: Radiant Cyan-Gold Principled Core Ring ---
  const coreX = 960;
  const coreY = 236;
  const pulse = 1 + 0.05 * Math.sin(b.frame * 0.055);
  const coreA = intro * mix(0.55, 1, tMean) * mix(1, 0.55, tCalm);
  drawRing(g, coreX, coreY, 56 * pulse, P.cyan, {st: 3.0, a: coreA, glow: 14, main: true});
  drawRing(g, coreX, coreY, 78 * pulse, P.gold, {st: 2.0, a: coreA * mix(0.4, 0.9, tEth), glow: 12, main: true});
  drawGlowDot(g, coreX, coreY, 13, P.gold, {a: coreA, glow: 16});

  if (tEth > 0.005 || tMean > 0.25) {
    const ethA = Math.max(ease((tMean - 0.25) / 0.5) * 0.72, tEth) * soft;
    bilingualAnchor(g, 'Principled Impact', '伦理与原则', coreX, 118, ethA, {
      size: 25,
      enColor: P.gold,
      zhColor: P.white,
    });
  }

  // --- Left Twin zoomRibbon -> Live Green Healthcare ECG Cardiac Waveform ---
  const leftStream = Math.max(tMean * 0.45, tHeal);
  if (leftStream > 0.01) {
    const la = leftStream * soft;
    // Exact zoomRibbon signature: [xLeft, xRight, y] -> [XLeft, XRight, y1]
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

    // Live scrolling green ECG cardiac monitor waveform (ZERO glass card!)
    const ecgX0 = 195;
    const ecgX1 = 680;
    const ecgY = 556;
    g.line([ecgX0, ecgY, ecgX1, ecgY], P.axis, 1.4, la * 0.45, false, true, true);
    const ecgPts: Point[] = [];
    const ecgSteps = 84;
    const phase = (b.frame * 0.0085) % 1;
    for (let i = 0; i <= ecgSteps; i++) {
      const u = i / ecgSteps;
      const sx = mix(ecgX0, ecgX1, u);
      const sy = ecgY - ecgWave(u * 2.0 - phase) * 92;
      ecgPts.push([sx, sy]);
    }
    g.path(ecgPts, P.green, 3.4, la, true, false, 14);
    const leadIdx = Math.floor(((b.frame * 0.012) % 1) * ecgSteps);
    const leadPt = ecgPts[Math.min(ecgSteps, Math.max(0, leadIdx))];
    drawGlowDot(g, leadPt[0], leadPt[1], 6.0, P.white, {a: la, glow: 12});

    bilingualAnchor(g, 'Healthcare', '改善医疗体系', 438, 668, la * 0.95, {
      size: 23,
      enColor: P.green,
      zhColor: P.gloss,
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

    // Organic glowing knowledge tree blooming upward from root (1490, 622)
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

    bilingualAnchor(g, 'Personalized Tutor', '个性化辅导', tx, 668, ra * 0.95, {
      size: 23,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }

  // --- Quiet Convergence into Clean Scientific Definition Horizon Ruler (y = 768) ---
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
    // Crisp glowing white calibration ruler bar
    g.line([960 - span, convY, 960 + span, convY], P.white, 2.4, tCalm * 0.92, false, true, false, 10);
    for (let k = -4; k <= 4; k++) {
      const tx = 960 + (k / 4) * span;
      const th = k === 0 ? 14 : 7;
      g.line([tx, convY - th, tx, convY + th], P.white, 1.8, tCalm * 0.75);
    }
    if (tDef > 0.005) {
      bilingualAnchor(g, 'Scientific Definition', '机器学习的科学定义', 960, 818, tDef, {
        size: 26,
        enColor: P.white,
        zhColor: P.gold,
        weight: 700,
      });
    }
  }
}

// ===========================================================================
// s05 · arthur_samuel_checkers (1838f) — ACT 1 3D CINEMA v3 SHOWPIECE!
// ===========================================================================
function arthurSamuelCheckers(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tSam = on(b, 'samuel', 42);
  const tExp = on(b, 'explicit', 44);
  const tChk = on(b, 'checkers', 52);
  const tSelf = on(b, 'selfPlay', 78);
  const tWin = on(b, 'winVal', 72);
  const tLose = on(b, 'loseVal', 48);
  const tSurp = on(b, 'surpass', 64);

  // Smooth orbital 3D camera gliding around the Checkers board & floating value surface!
  const yaw = -0.66 + (b.frame / 1838) * 0.46;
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

  // Painter-sort the 64 board tiles back-to-front so perspective looks crisp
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

  // Crisp glowing outer board border + 3D evaluation Z-axis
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
  const playSpeed = mix(0.014, 0.048, tSelf);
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
  const surfLift = Math.max(tSelf * 0.45, tWin);
  if (surfLift > 0.02) {
    const surfaces: Surface3DSpec[] = [
      // Emerald winning ridges (upper topography V >= 0.70)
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
      // Coral losing valleys (lower basin V < 0.72, highlighted on loseVal!)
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

    // Golden Optimal Self-Play Policy Ridge Curve ascending to the emerald victory peak!
    const fullPath = checkersPolicyPath(44, surfLift);
    const drawnCount = Math.max(2, Math.floor(fullPath.length * ease(surfLift)));
    const activePath = fullPath.slice(0, drawnCount);
    drawCurve3D(g, cam, activePath, P.gold, {st: 3.6, a: surfLift * 0.96, glow: 14, main: true});
    const tip3 = activePath[activePath.length - 1];
    const tip2 = cam.project(tip3);
    if (tip2.visible && tip2.y <= 845) {
      drawGlowDot(g, tip2.x, tip2.y, 7.2, P.gold, {a: surfLift, glow: 14});
    }

    // Crisp 3D surface callouts (zero overlap, clamped safely)
    const peak2 = cam.project([0.56, 0.42, 0.24 + surfLift * checkersValueSurface(0.56, 0.42) + 0.16]);
    if (peak2.visible && peak2.y > 72 && peak2.y < 840) {
      safeText(g, '高胜率脊线 · Win Peak', peak2.x + 18, peak2.y - 16, 20, 'gloss', {
        color: P.green,
        a: tWin * 0.95,
        align: 'left',
      });
    }
    const valley2 = cam.project([-0.68, -0.48, 0.24 + surfLift * checkersValueSurface(-0.68, -0.48) - 0.04]);
    if (tLose > 0.1 && valley2.visible && valley2.y > 72 && valley2.y < 840) {
      // Crisp coral leader from valley basin out into clean left velvet margin (zero axis overlap!)
      const lblX = 278;
      const lblY = 588;
      g.bezier([valley2.x - 10, valley2.y + 4], [valley2.x - 70, valley2.y + 24], [lblX + 44, lblY], [lblX + 10, lblY], P.coral, {
        st: 1.8,
        a: tLose * 0.78,
        dashed: true,
      });
      drawGlowDot(g, valley2.x, valley2.y, 4.4, P.coral, {a: tLose * 0.9, glow: 8});
      safeText(g, '败势谷底 · Defeat', lblX, lblY, 20, 'gloss', {
        color: P.coral,
        a: tLose * 0.94,
        align: 'right',
        minX: 52,
      });
    }

    g.tex(`\\textcolor{${P.green}}{V}(\\textcolor{${P.cyan}}{s}) \\in [0, 1]`, 285, 134, 34, 'formula', {
      a: tWin,
      glow: 8,
    });
  }

  // --- 4. Right Stage: 1959 Identity, Self-Play Counter & Skill Bar Surpassing Samuel ---
  const rx0 = 1235;
  const rxCenter = 1530;

  if (tSam > 0.005) {
    safeText(g, '1959', rxCenter, 138, 46, 'number', {
      color: P.gold,
      a: tSam,
      weight: 700,
    });
    bilingualAnchor(g, 'Arthur Samuel', '亚瑟·塞缪尔', rxCenter, 198, tSam * 0.94, {
      size: 24,
      enColor: P.white,
      zhColor: P.gloss,
    });
  }

  if (tExp > 0.005) {
    safeText(g, 'Without Explicit Programming', rxCenter, 268, 22, 'anchor', {
      color: P.lightCyan,
      a: tExp * 0.92,
    });
    safeText(g, '非显式编程 · 自主学习', rxCenter, 300, 21, 'gloss', {
      color: P.gloss,
      a: tExp * 0.88,
    });
  }

  // Self-Play Games Counter (continuous smooth climb: 0 -> 10,000+ games)
  if (tSelf > 0.01) {
    const games = Math.round(10000 * ease(Math.min(1, (b.frame - 1284) / 460)));
    safeText(g, `Self-Play: ${games.toLocaleString('en-US')} Games`, rxCenter, 368, 24, 'number', {
      color: P.cyan,
      a: tSelf * 0.96,
      weight: 700,
    });
  }

  // Horizontal Skill Level Comparison Bars (Checkers Program surpassing Arthur Samuel!)
  const barX = rx0 + 25;
  const barMaxW = 540;
  const samuelW = 355;
  const benchX = barX + samuelW; // x = 1615
  const bar1Y = 468;
  const bar2Y = 580;
  const barH = 36;
  const meterA = Math.max(tChk * 0.72, tSelf);

  if (meterA > 0.01) {
    // Creator baseline bar: Arthur Samuel
    safeText(g, 'Arthur Samuel · 作者本人', barX, bar1Y - 24, 21, 'gloss', {
      color: P.gloss,
      a: meterA * 0.92,
      align: 'left',
    });
    g.gradRect([barX, bar1Y, samuelW * ease(meterA), barH], P.axis, P.gloss, {
      dir: 'x',
      line: P.gloss,
      st: 1.4,
      a: meterA * 0.82,
      main: true,
    });

    // Vertical golden benchmark threshold line at Arthur Samuel's skill level
    g.line([benchX, bar1Y - 10, benchX, bar2Y + barH + 22], P.gold, 2.2, meterA * 0.88, false, true, true, 8 * tSurp);

    // Checkers Program bar: smoothly grows past Arthur Samuel's line!
    safeText(g, 'Checkers Program · 跳棋程序', barX, bar2Y - 24, 21, 'anchor', {
      color: P.cyan,
      a: meterA * 0.96,
      align: 'left',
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
      safeText(g, '超越作者 · Surpassed', barX + progW, bar2Y + barH + 36, 22, 'anchor', {
        color: P.gold,
        a: sa,
        align: 'right',
        maxX: 1865,
        weight: 700,
      });
    }
  }

  // Bottom-right understated anchor (strictly y <= 786)
  bilingualAnchor(g, 'Self-Play', '自我对弈 · 价值评估', rxCenter, 782, Math.max(intro * 0.6, tSelf), {
    size: 23,
    enColor: P.green,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s06 · narrow_tasks_to_go (1733f)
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
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.6});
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

  // Dashed golden Human Level benchmark across canvas (y = 335, label cleanly below right with zero Go overlap!)
  const humanY = TIMELINE_AX.py(54);
  if (tToday > 0.05 || intro > 0.1) {
    const hA = Math.max(intro * 0.45, tBeyond);
    g.line([TIMELINE_AX.x0, humanY, TIMELINE_AX.x1, humanY], P.gold, 2.2, hA * 0.85, false, true, true, 8 * tBeyond);
    safeText(g, 'Human Level · 人类水准', TIMELINE_AX.x1, humanY + 28, 21, 'anchor', {
      color: P.gold,
      a: hA * 0.95,
      align: 'right',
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
  safeText(g, '1959 · Checkers', m1X, TIMELINE_AX.y0 + 34, 23, 'number', {
    color: P.lightCyan,
    a: intro * 0.95,
    weight: 700,
  });
  if (tMile > 0.05) {
    drawRing(g, m1X, 232, 86, P.gold, {st: 2.6, a: tMile * 0.9, glow: 14});
    safeText(g, '历史里程碑 · First Milestone', m1X, 118, 21, 'anchor', {color: P.gold, a: tMile * 0.95});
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
        (16 + 48 * Math.abs(Math.sin(u * 8.2 + b.frame * 0.065)) * Math.abs(Math.cos(u * 4.5 - b.frame * 0.04))) *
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
    safeText(g, 'Speech Recognition · 语音识别', m2X, TIMELINE_AX.y0 + 34, 22, 'anchor', {
      color: P.lightCyan,
      a: spA * 0.95,
    });
  }

  // --- Milestone 3 (Right · x = 1525): 19x19 Go Board Focal Grid & Winning Stone Ripple ---
  const m3X = 1525;
  const goA = Math.max(tNarrow * 0.3, tGo);
  if (goA > 0.01) {
    const gSize = 148;
    const gx0 = m3X - gSize * 0.5;
    const gy0 = 148;
    const lines = 8; // 9x9 grid intersections representing 19x19 star-point region
    const step = gSize / lines;
    for (let i = 0; i <= lines; i++) {
      const p = i * step;
      g.line([gx0 + p, gy0, gx0 + p, gy0 + gSize], P.gold, 1.2, goA * 0.45);
      g.line([gx0, gy0 + p, gx0 + gSize, gy0 + p], P.gold, 1.2, goA * 0.45);
    }
    g.rect([gx0, gy0, gSize, gSize], P.gold, 2.0, goA * 0.88, true, false, 8);

    // Go stones + expanding golden ripple at center star point (4, 4)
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
    const rippleP = (b.frame * 0.018) % 1;
    drawRing(g, gx0 + 4 * step, gy0 + 4 * step, 8 + rippleP * 44, P.gold, {
      st: 2.0,
      a: goA * (1 - rippleP) * 0.85,
      glow: 10,
    });

    g.line([m3X, gy0 + gSize + 10, m3X, TIMELINE_AX.y0], P.gold, 1.8, goA * 0.65, false, false, true);
    drawGlowDot(g, m3X, TIMELINE_AX.y0, 7.5, P.gold, {a: goA, glow: 12});
    safeText(g, 'Go (19×19) · 围棋', m3X, TIMELINE_AX.y0 + 34, 22, 'anchor', {
      color: P.gold,
      a: goA * 0.96,
      weight: 700,
    });
  }

  // --- Bottom Full-Width Compute & Self-Play Intensity Jewel Bar (y = 656..684) ---
  const barA = Math.max(intro * 0.42, tNarrow * 0.65, tComp);
  if (barA > 0.01) {
    const bx = 240;
    const bw = 1440;
    const by = 660;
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
    bilingualAnchor(g, 'Compute & Self-Play', '庞大算力 × 自我对弈', 960, 624, barA * 0.95, {
      size: 23,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }

  // Bottom anchor (strictly y <= 786 << 890)
  bilingualAnchor(g, 'Narrow Tasks', '边界明确的窄任务突破', 960, 782, Math.max(intro * 0.6, tNarrow), {
    size: 25,
    enColor: P.white,
    zhColor: P.lightCyan,
  });
}

// ===========================================================================
// s07 · tom_mitchell_etp (1986f) — WARM PAPER CARD #1 (#F2F1EC)
// Crisp high-contrast scholarly ink (P.bg, P.axis, P.blue, P.green, P.orange)
// ===========================================================================
function tomMitchellEtp(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.2});
  const intro = b.intro(0.55);
  const tSam = on(b, 'samuelRef', 42);
  const tMit = on(b, 'mitchell', 44);
  const tWP = on(b, 'wellPosed', 44);
  const tT = on(b, 'taskT', 40);
  const tP = on(b, 'perfP', 40);
  const tE = on(b, 'expE', 40);
  const wImp = on(b, 'improve', 48);
  const tRhy = windowAt(b, 1440, 1610, 26, 26);
  const tTrE = on(b, 'triadE', 34);
  const tTrT = on(b, 'triadT', 34);
  const tTrP = on(b, 'triadP', 34);
  const tRul = on(b, 'goldRuler', 42);

  // Warm archival paper sheet (#F2F1EC with 1px #C8C6BE edge, bottom y = 848 << 890)
  const px = 148;
  const py = 86;
  const pw = 1624;
  const ph = 762;
  g.paper([px, py, pw, ph], intro);

  const ink = P.bg; // #000000 razor-sharp ink on warm paper
  const muted = P.axis; // #666666 carbon gray for secondary text & rules
  const colE = P.blue; // #29ABCA crisp scholarly teal-blue
  const colT = P.green; // #2EC492 crisp emerald
  const colP = P.orange; // #F25C3B rich vermilion (high contrast on #F2F1EC!)

  // Delicate archival header & footer hairlines inside the paper margin
  g.line([px + 72, py + 42, px + pw - 72, py + 42], muted, 1.2, intro * 0.38);

  // --- Upper Section: Samuel (1959) Epigraph -> Mitchell (1997) Well-Posed Definition ---
  const samDim = mix(1, 0.48, tMit);
  if (tSam > 0.005 || intro > 0.1) {
    const sa = Math.max(intro * 0.85, tSam) * samDim;
    safeText(
      g,
      '"Field of study that gives computers the ability to learn without being explicitly programmed."',
      960,
      166,
      23,
      'sample',
      {color: ink, a: sa},
    );
    safeText(g, '— Arthur Samuel, 1959', px + pw - 86, 202, 19, 'source', {
      color: muted,
      a: sa * 0.9,
      align: 'right',
    });
  }

  g.line([px + 72, 232, px + pw - 72, 232], muted, 1.2, intro * 0.35);

  // Tom Mitchell Well-Posed Learning Problem title & crisp quote
  if (tMit > 0.005) {
    const titleA = Math.max(tMit * 0.85, tWP);
    bilingualAnchor(g, 'Well-Posed Learning Problem', '良定学习问题', 960, 276, titleA, {
      size: 29,
      enColor: ink,
      zhColor: muted,
      weight: 700,
    });
  }

  if (tWP > 0.05) {
    const qA = ease((tWP - 0.05) / 0.55);
    safeText(
      g,
      '"A computer program is said to learn from experience E with respect to task T and performance P,',
      960,
      328,
      22,
      'sample',
      {color: ink, a: qA * 0.94},
    );
    safeText(
      g,
      'if its performance at tasks in T, as measured by P, improves with experience E."',
      960,
      362,
      22,
      'sample',
      {color: ink, a: qA * 0.94},
    );
    // Subtle playful rhyme arc when Andrew Ng jokes about "E, T, P" rhyming
    if (tRhy > 0.01) {
      g.bezier([855, 384], [910, 404], [1005, 404], [1060, 384], colP, {
        st: 2.0,
        a: tRhy * 0.78,
        dashed: true,
      });
    }
  }

  // --- Lower-Left: Crisp Triangular (E, T, P) Feedback Loop on Warm Paper ---
  const tNode: Point = [605, 472];
  const eNode: Point = [415, 696];
  const pNode: Point = [795, 696];
  const nodeR = 44;

  // Individual triad highlights (initial intro -> final triad recap pulse)
  const boostE = Math.max(tE, tTrE);
  const boostT = Math.max(tT, tTrT);
  const boostP = Math.max(tP, tTrP);

  // Clockwise curved feedback arrows connecting E -> T -> P -> E
  const loopA = Math.max(tT * 0.45, tP * 0.65, tE);
  if (loopA > 0.01) {
    // E -> T (left-up)
    g.bezier([eNode[0] + 12, eNode[1] - 50], [452, 545], [510, 495], [tNode[0] - 48, tNode[1] + 16], colE, {
      st: 3.0,
      a: loopA * 0.9,
      t: tE,
      arrow: true,
      main: true,
    });
    // T -> P (right-down)
    g.bezier([tNode[0] + 48, tNode[1] + 16], [700, 495], [758, 545], [pNode[0] - 12, pNode[1] - 50], colT, {
      st: 3.0,
      a: loopA * 0.9,
      t: tP,
      arrow: true,
      main: true,
    });
    // P -> E (bottom return)
    g.bezier([pNode[0] - 54, pNode[1] + 14], [665, 742], [545, 742], [eNode[0] + 54, eNode[1] + 14], colP, {
      st: 3.0,
      a: loopA * 0.9,
      t: wImp,
      arrow: true,
      main: true,
    });
  }

  const paintPaperNode = (pt: Point, letter: string, subEn: string, subZh: string, accent: string, act: number, labelSide: 'top' | 'left' | 'right') => {
    if (act <= 0.005) return;
    drawEllipse(g, pt[0], pt[1], nodeR, nodeR, {
      fill: accent,
      line: accent,
      st: 3.2,
      a: act,
      fillAlpha: 0.14,
      main: true,
    });
    // Crisp dark ink ring accent for scholarly contrast
    drawRing(g, pt[0], pt[1], nodeR + 5, ink, {st: 1.0, a: act * 0.25});
    g.tex(`\\textcolor{${ink}}{${letter}}`, pt[0], pt[1], 38, 'formula', {a: act});
    if (labelSide === 'top') {
      safeText(g, `${subEn} · ${subZh}`, pt[0] - 66, pt[1] - 2, 21, 'anchor', {
        color: ink,
        a: act * 0.92,
        align: 'right',
      });
    } else if (labelSide === 'left') {
      safeText(g, `${subEn} · ${subZh}`, pt[0], pt[1] + 72, 21, 'anchor', {
        color: ink,
        a: act * 0.92,
      });
    } else {
      safeText(g, `${subEn} · ${subZh}`, pt[0], pt[1] + 72, 21, 'anchor', {
        color: ink,
        a: act * 0.92,
      });
    }
  };

  paintPaperNode(tNode, 'T', 'Task', '任务', colT, Math.max(tWP * 0.35, boostT), 'top');
  paintPaperNode(eNode, 'E', 'Experience', '经验', colE, Math.max(tWP * 0.35, boostE), 'left');
  paintPaperNode(pNode, 'P', 'Performance', '性能', colP, Math.max(tWP * 0.35, boostP), 'right');

  // --- Lower-Right: Unified Single-Call LaTeX Formalization & Scholarly Key ---
  const rx = 1320;
  // Vertical subtle divider separating diagram & formalization
  g.line([968, 428, 968, 760], muted, 1.1, Math.max(tWP * 0.35, wImp * 0.45));

  if (wImp > 0.005) {
    g.tex(
      `\\textcolor{${colE}}{E} \\uparrow \\;\\Longrightarrow\\; \\textcolor{${colP}}{P}(\\textcolor{${colT}}{T}) \\uparrow`,
      rx,
      504,
      46,
      'formula',
      {color: ink, a: clamp(wImp * 1.6), write: wImp},
    );
  }

  // Three clean scholarly rows below the formula (high contrast ink on #F2F1EC)
  const keyRows: readonly [string, string, string, number, number][] = [
    ['E', 'Experience · 经验积累', colE, 600, Math.max(tE, tTrE)],
    ['T', 'Task · 目标任务', colT, 654, Math.max(tT, tTrT)],
    ['P', 'Performance · 性能指标', colP, 708, Math.max(tP, tTrP)],
  ];
  for (const [ltr, desc, col, ry, ra] of keyRows) {
    if (ra <= 0.005) continue;
    drawGlowDot(g, 1085, ry, 7, col, {a: ra, glow: 0, coreRatio: 0});
    g.tex(`\\textcolor{${col}}{${ltr}}`, 1126, ry, 28, 'formula', {a: ra});
    safeText(g, desc, 1168, ry, 23, 'anchor', {
      color: ink,
      a: ra * 0.94,
      align: 'left',
      maxX: px + pw - 60,
    });
  }

  // Final subtle underline glow accent when "golden benchmark / 黄金标尺" is spoken
  if (tRul > 0.01) {
    g.line([1072, 746, 1555, 746], colP, 2.4, tRul * 0.82);
  }

  // Archival attribution at bottom-right of warm paper card (y = 816 <= 848)
  safeText(g, 'Samuel 1959 · Mitchell 1997', px + pw - 54, py + ph - 32, 19, 'source', {
    color: muted,
    a: intro * 0.88,
    align: 'right',
  });
}

// ===========================================================================
// s08 · checkers_through_etp (1982f)
// ===========================================================================
function checkersThroughEtp(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.6});
  const intro = b.intro(0.5);
  const tMapE = on(b, 'mapE', 50);
  const tMapT = on(b, 'mapT', 50);
  const tMapP = on(b, 'mapP', 50);
  const tGrow = on(b, 'growEP', 96);
  const tWP = on(b, 'wellPosed', 46);
  const tFive = on(b, 'fiveModules', 84);
  const tStar = on(b, 'fiveStar', 56);
  const tSup = on(b, 'supervised', 48);

  // Strict mutually exclusive phaseSwap between Phase 1 (Checkers mapping) & Phase 2 (5 CS229 Starburst)
  const [phase1A, phase2A] = phaseSwap(tFive);

  // --- Left Persistent Hub: Luminous (E, T, P) Triangle gliding smoothly into Starburst Center ---
  const hubCx = mix(360, 335, tFive);
  const hubCy = 445;
  const triScale = mix(1.0, 0.86, tFive);

  // Arrange E (top-left), T (mid-right), P (bottom-left) so all 3 rightward mapping streams flow with ZERO crossings!
  const ptE: Point = [hubCx - 110 * triScale, hubCy - 152 * triScale];
  const ptT: Point = [hubCx + 110 * triScale, hubCy];
  const ptP: Point = [hubCx - 110 * triScale, hubCy + 152 * triScale];

  // Clockwise E -> T -> P -> E feedback triangle filaments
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
      // Live counter & trajectory sparks
      const count = Math.round(mix(1200, 50000, tGrow));
      safeText(g, `${count.toLocaleString('en-US')}+ Games`, 1255, row1Y - 22, 34, 'number', {
        color: P.cyan,
        a: eA,
        weight: 700,
      });
      // Animated trajectory pulse stream underneath counter
      const wavePts: Point[] = [];
      for (let i = 0; i <= 32; i++) {
        const u = i / 32;
        const sx = mix(1090, 1420, u);
        const sy = row1Y + 26 + Math.sin(u * Math.PI * 4 - b.frame * 0.1) * 10;
        wavePts.push([sx, sy]);
      }
      g.path(wavePts, P.lightCyan, 2.2, eA * 0.85, false, false, 8);
      safeText(g, 'Self-Play Games', 1485, row1Y - 12, 23, 'anchor', {color: P.white, a: eA, align: 'left', maxX: 1865});
      safeText(g, '连续数天自我对弈棋局', 1485, row1Y + 20, 21, 'gloss', {color: P.gloss, a: eA * 0.9, align: 'left', maxX: 1865});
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
      safeText(g, 'Playing Checkers', 1485, row2Y - 12, 23, 'anchor', {color: P.white, a: tA, align: 'left', maxX: 1865});
      safeText(g, '下西洋跳棋任务本身', 1485, row2Y + 20, 21, 'gloss', {color: P.gloss, a: tA * 0.9, align: 'left', maxX: 1865});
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
      // Background track ring & luminous climbing progress arc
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
      safeText(g, 'Win Probability', 1485, row3Y - 12, 23, 'anchor', {color: P.white, a: pA, align: 'left', maxX: 1865});
      safeText(g, '面对新对手的获胜概率', 1485, row3Y + 20, 21, 'gloss', {color: P.gloss, a: pA * 0.9, align: 'left', maxX: 1865});
    }

    if (tWP > 0.05) {
      bilingualAnchor(g, 'Win Probability P', '经验 E 增加 → 胜率 P 稳步提升', 1430, 804, mA * tWP, {
        size: 22,
        enColor: P.gold,
        zhColor: P.green,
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
        : phase2A * mix(0.45, 0.22, tSup);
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

      // Subtle glowing vector underline accent beneath the blazing active Supervised Learning beam
      if (isFirst) {
        g.line([labelX, mod.y + 40, labelX + 350 * stagger, mod.y + 40], P.cyan, 2.2, beamAlpha * stagger * 0.72, false, true, false, 10);
      }

      safeText(g, mod.en, labelX, mod.y - 12, isFirst ? 28 : 23, 'anchor', {
        color: isFirst ? P.white : P.gloss,
        a: beamAlpha * stagger,
        align: 'left',
        maxX: 1865,
        weight: isFirst ? 700 : 400,
      });
      safeText(g, mod.zh, labelX, mod.y + 20, isFirst ? 22 : 20, 'gloss', {
        color: isFirst ? P.cyan : P.gloss,
        a: beamAlpha * stagger * 0.92,
        align: 'left',
        maxX: 1865,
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
