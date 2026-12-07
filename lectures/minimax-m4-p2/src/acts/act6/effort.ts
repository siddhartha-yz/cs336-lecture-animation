// Scenes 8–9 · Refined 3B1B Cinema Effort Elasticity Question (kind=question) & Seamless Fig 28 Reveal.
import {
  P, arc, clamp, col, gradBar, ink, lin, mix, mono, monoCross, ramp, spotlight, surround,
  tex, trace, xAxisTicks, yAxisTicks,
  type Draw, type Ink, type Stage, type XY,
} from './kit';

// Shared exact axis geometry across Scene 8 (blank axes) and Scene 9 (live Fig 28 curves)
const AXIS_OX: readonly number[] = [190, 752, 1314];
const AXIS_OY = 466;
const AXIS_PW = 416;
const AXIS_PH = 276;

// ── Scene 8 · reasoning_effort_elasticity_question (kind=question, frames = 1808, holdFrames = 180, stableFrames = [846, 1536]) ──
// CRITICAL: Keep (960, 831..843) countdown zone and y = 890..1080 100% CLEAR!
const EFFORT_LEVELS: readonly [label: string, startF: number][] = [
  ['low', 414],
  ['medium', 450],
  ['high', 480],
  ['xhigh', 510],
  ['max', 564],
];

const BLANK_AXES: readonly [title: string, color: Ink, st: number, en: number, curvePow: number][] = [
  ['Code++', P.cyan, 1110, 1185, 0.45],
  ['OSWorld v2.1', P.green, 1188, 1280, 0.85],
  ['Frontier Finance', P.gold, 1290, 1365, 1.55],
];

export const effortQuestion: Draw = (g, b) => {
  const f = b.frame;
  const intro = ramp(f, 0, 26);
  const allOn = ramp(f, 1360, 36);

  // Quiet top centered concept label (no header rule, no pill)
  ink(g, 'Test-Time Reasoning Effort · 五档推理力度', 960, 76, 28, intro, P.white, 'center', 'anchor', 700);

  // ── 3 Clean Minimalist Blank Axes directly on Velvet Black (zero outer boxes!) ──
  BLANK_AXES.forEach(([title, color, st, en, pwr], idx) => {
    const ox = AXIS_OX[idx];
    const oy = AXIS_OY;
    const pw = AXIS_PW;
    const ph = AXIS_PH;
    const hi = spotlight(f, st, en, {low: 0.46, pad: 24, restore: allOn});
    const a = intro * mix(0.62, 1, hi);

    // Axis title cleanly above y-axis
    ink(g, title, ox + pw * 0.5, oy - ph - 34, 24, a, color, 'center', 'anchor', 700);

    // Pure 3B1B crisp matte L-axes with subtle left y-axis ticks (zero gridline clutter behind mystery spline!)
    g.line([ox, oy, ox + pw, oy], P.white, 1.8, 0.88 * a, true, true);
    yAxisTicks(g, ox, oy, ph, [1, 2, 3, 4], 4, a, {arrow: true, main: true, showLabels: false});
    ink(g, 'Score', ox + 12, oy - ph - 12, 20, 0.72 * a, P.gloss, 'left');
    ink(g, 'Output Tokens', ox + pw * 0.5, oy + 32, 20, 0.72 * a, P.gloss, 'center');

    // Subtle breathing dashed mystery spline (pure matte, glow = 0)
    const breathe = 0.5 + 0.5 * Math.sin(f * 0.04 + idx * 1.4);
    const pts: XY[] = Array.from({length: 25}, (_, k) => {
      const u = k / 24;
      const yNorm = 0.16 + 0.66 * Math.pow(u, mix(pwr, 1.0, 0.35 * breathe));
      return [ox + 20 + u * (pw - 40), oy - yNorm * ph];
    });
    g.path(pts, color, 2.2, 0.42 * a, false, true);

    // Minimalist floating '?' inside empty plot
    const qA = Math.max(0.32 * a, ramp(f, 1356, 34));
    ink(g, '?', ox + pw * 0.5, oy - ph * 0.52, 46, qA, P.gold, 'center', 'question', 700);
  });

  // ── ONE Crisp Matte 5-Notch Slider directly on Pure Black (x = 300..1620, y = 594, ZERO box!) ──
  const sliderA = Math.max(intro * 0.45, ramp(f, 312, 30));
  const sweepT = ramp(f, 888, 126); // smooth continuous sweep low -> max over 2.1s
  const tx0 = 300;
  const tx1 = 1620;
  const ty = 594;
  const puckX = mix(tx0, tx1, sweepT);

  g.line([tx0, ty, tx1, ty], P.axis, 3, 0.65 * sliderA, false, true);
  if (puckX > tx0 + 2) {
    gradBar(g, tx0, ty - 2.5, puckX - tx0, 5, P.gold, P.orange, 0.95 * sliderA, {dir: 'x', st: 0, main: false});
  }

  EFFORT_LEVELS.forEach(([lbl, st], i) => {
    const nx = mix(tx0, tx1, i / 4);
    const na = Math.max(sliderA * 0.35, ramp(f, st, 24));
    const passed = clamp((puckX - nx + 48) / 72);
    // Smooth dual-layer dot & label cross-fade (zero threshold color ternary!)
    g.dot(nx, ty, 6.5, P.axis, 0.75 * na * (1 - passed));
    g.dot(nx, ty, 7.5, P.gold, na * passed);
    monoCross(g, lbl, nx, ty + 36, 22, na, P.white, P.gold, passed, 'center', 700);
  });

  // Single moving hero slider puck with restrained focal accent glow (glow = 7, solely on this moving dot!)
  g.dot(puckX, ty, 13, P.gold, sliderA, false, 7);
  g.dot(puckX, ty, 5, P.white, sliderA);

  // ── Floating Question Text well ABOVE countdown zone (y = 696..732 << timer top 778!) ──
  const askA = ramp(f, 1356, 38);
  if (askA > 0.004) {
    ink(
      g,
      'Uniform token multiplier, or task-dependent elasticity?',
      960,
      696,
      26,
      askA,
      P.gold,
      'center',
      'question',
      700,
    );
    ink(
      g,
      '算力弹性是否跨领域一致？',
      960,
      732,
      22,
      0.86 * askA,
      P.gloss,
      'center',
      'question',
      400,
    );
  }
  // Countdown arc at (960, 831) is painted automatically by src/story.ts during holdFrames (f >= 1808).
};

// ── Scene 9 · five_effort_curves_fig28_reveal (frames = 2255, stableFrames = [1061, 1917]) ──
type CurveSpec = {
  title: string;
  color: Ink;
  yMin: number;
  yMax: number;
  yTicks: readonly number[];
  xs: readonly number[];
  ys: readonly number[];
  xEndLabel: string;
  deltaTex: string;
  multTex: string;
  startF: number;
  endF: number;
  badgeF: number; // NEVER straddles stableFrames 1061 or 1917!
};

const FIG28_CURVES: readonly CurveSpec[] = [
  {
    title: 'Code++',
    color: P.cyan,
    yMin: 28,
    yMax: 56,
    yTicks: [30, 40, 50],
    xs: [0.06, 0.24, 0.48, 0.72, 0.92],
    ys: [32.0, 40.0, 47.0, 49.0, 50.3],
    xEndLabel: '1.5x',
    deltaTex: '+18.3',
    multTex: '1.5\\times',
    startF: 432,
    endF: 1180,
    badgeF: 948, // writes 948..988 << stableFrame 1061!
  },
  {
    title: 'OSWorld v2.1',
    color: P.green,
    yMin: 66,
    yMax: 83,
    yTicks: [68, 74, 80],
    xs: [0.06, 0.26, 0.44, 0.72, 0.92],
    ys: [69.4, 74.6, 75.0, 78.4, 80.0],
    xEndLabel: '1.9x',
    deltaTex: '+10.6',
    multTex: '1.9\\times',
    startF: 1242,
    endF: 1700,
    badgeF: 1518, // writes 1518..1558 (between 1061 and 1917!)
  },
  {
    title: 'Frontier Finance',
    color: P.gold,
    yMin: 54,
    yMax: 67,
    yTicks: [56, 60, 64],
    xs: [0.05, 0.19, 0.38, 0.64, 0.94],
    ys: [56.7, 59.9, 61.5, 62.6, 64.1],
    xEndLabel: '5.7x',
    deltaTex: '+7.4',
    multTex: '5.7\\times',
    startF: 1728,
    endF: 2260,
    badgeF: 1990, // writes 1990..2030 > stableFrame 1917!
  },
];

const NOTCH_SHORT = ['low', 'med', 'high', 'xhigh', 'max'] as const;

function drawFig28Axis(
  g: Stage,
  ox: number,
  spec: CurveSpec,
  f: number,
  intro: number,
  restoreAll: number,
  heroMaxGlow: boolean,
) {
  const oy = AXIS_OY;
  const pw = AXIS_PW;
  const ph = AXIS_PH;
  const sp = spotlight(f, spec.startF - 20, spec.endF, {low: 0.24, pad: 26, restore: restoreAll});
  const a = intro * mix(0.42, 1, sp);
  const drawT = ramp(f, spec.startF, 120);
  const badgeT = ramp(f, spec.badgeF, 40);

  // Axis title cleanly above y-axis (exact match to Scene 8!)
  ink(g, spec.title, ox + pw * 0.5, oy - ph - 34, 24, a, spec.color, 'center', 'anchor', 700);

  // Pure 3B1B crisp matte L-axes with subtle outward y-ticks (zero horizontal gridlines slicing through numbers/LaTeX!)
  g.line([ox, oy, ox + pw, oy], P.white, 1.8, 0.9 * a, true, true);
  yAxisTicks(g, ox, oy, ph, spec.yTicks, spec.yMax, a, {
    minVal: spec.yMin,
    labelX: ox - 14,
    labelSize: 20,
    arrow: true,
    main: true,
  });
  mono(g, '1.0x', ox + 14, oy + 28, 20, 0.68 * a, P.gloss, 'center');
  ink(g, 'Tokens', ox + pw * 0.5, oy + 28, 20, 0.65 * a, P.gloss, 'center');
  mono(g, spec.xEndLabel, ox + pw - 16, oy + 28, 20, Math.max(0.35 * a, a * drawT), spec.color, 'center', 700);

  // Map 5 exact Fig 28 data points
  const pts: XY[] = spec.xs.map((u, i) => [
    ox + u * pw,
    oy - ((spec.ys[i] - spec.yMin) / (spec.yMax - spec.yMin)) * ph,
  ]);

  // Crisp traced curve (glow = 0)
  if (drawT > 0.005) {
    const seg = trace(pts, drawT);
    g.path(seg, spec.color, 3.6, a, true);
  }

  // Crisp data dots & non-overlapping milestone scores (restrained focal glow = 6 ONLY on 2 hero max-effort endpoints)
  pts.forEach(([px, py], i) => {
    const ptT = clamp((drawT * 5 - i * 0.85) * 1.4);
    if (ptT <= 0.01) return;
    const endGlow = i === 4 && heroMaxGlow ? 6 * ptT : 0;
    if (i === 4) {
      g.path(arc(px, py, 12, 0, Math.PI * 2, 32), P.gold, 1.4, 0.78 * a * ptT);
    }
    g.dot(px, py, i === 4 ? 7.5 : 5.5, i === 4 ? P.gold : spec.color, a * ptT, false, endGlow);
    g.dot(px, py, 2.4, P.white, a * ptT);
    if (i === 0 || i === 2 || i === 4) {
      const yOff = i === 0 ? 24 : -24;
      const xShift = i === 0 ? 18 : i === 4 ? -12 : 0;
      mono(g, spec.ys[i].toFixed(1), px + xShift, py + yOff, i === 4 ? 22 : 20, a * ptT, i === 4 ? P.gold : P.white, 'center', 700);
    }
    if (i === 0 || i === 4) {
      mono(g, NOTCH_SHORT[i], px + (i === 0 ? 14 : -10), py + (i === 0 ? -22 : 24), 20, 0.68 * a * ptT, P.gloss, 'center');
    }
  });

  // Floating matte LaTeX gain/multiplier callout tucked cleanly in bottom-right of plot (NO box!)
  if (badgeT > 0.005) {
    const bx = ox + pw - 22;
    tex(g, `${col(P.gold, spec.deltaTex)}\\;\\mathrm{pts}`, bx, oy - 68, 24, {
      a: a * badgeT,
      write: badgeT,
      align: 'right',
    });
    tex(g, `${col(spec.color, spec.multTex)}\\;\\mathrm{tokens}`, bx, oy - 30, 21, {
      a: a * badgeT,
      write: badgeT,
      align: 'right',
    });
  }
}

export const fig28Reveal: Draw = (g, b) => {
  const f = b.frame;
  const intro = ramp(f, 0, 24);
  const restoreAll = ramp(f, 2120, 40);
  g.camera(mix(1, 1.006, lin(f, 0, b.row.frames)), 0, 0, [960, 445]);

  // Subtle quiet citation (no pill, no box)
  ink(g, 'Fig 28', 1730, 74, 18, 0.4 * intro, P.gloss, 'right', 'source');

  // Floating centered anchor
  ink(g, 'Monotonic Gains, Divergent Token Elasticity · 算力弹性分化', 960, 76, 28, intro, P.white, 'center', 'anchor', 700);

  // ── Top 3 Live Fig 28 Axes (EXACT same coordinates as Scene 8!) ──
  FIG28_CURVES.forEach((spec, i) => {
    drawFig28Axis(g, AXIS_OX[i], spec, f, intro, restoreAll, i === 0 || i === 2);
  });

  // ── Bottom 3 Proportional Luminous Token-Multiplier Bars directly on Pure Black (ZERO outer card!) ──
  const barStageA = Math.max(intro * 0.25, ramp(f, 1020, 32));
  ink(g, 'Output Token Multiplier (low → max)', 440, 560, 21, barStageA, P.gloss, 'left', 'anchor', 700);
  ink(g, '词元倍率', 1400, 560, 20, 0.8 * barStageA, P.gloss, 'right', 'gloss');

  const mx = 440;
  const mw = 960;
  // Pure 3B1B matte baseline + crisp bottom x-axis ticks (zero vertical gridlines slicing through 5.7x!)
  g.line([mx, 586, mx, 774], P.white, 1.5, 0.78 * barStageA, false, true);
  xAxisTicks(g, mx, mx + mw, 774, [1, 2, 3, 4, 5, 6], 6, barStageA, {
    labelY: 800,
    fmtTick: (v) => `${v}x`,
  });

  const multRows: readonly [name: string, mult: number, pts: string, c1: Ink, c2: Ink, accent: Ink, st: number][] = [
    ['Code++', 1.5, '+18.3 pts', P.blue, P.lightCyan, P.cyan, 1062],
    ['OSWorld v2.1', 1.9, '+10.6 pts', P.blue, P.green, P.green, 1590],
    ['Frontier Finance', 5.7, '+7.4 pts', P.gold, P.orange, P.gold, 2046],
  ];

  multRows.forEach(([name, mult, pts, c1, c2, accent, st], i) => {
    const ry = 600 + i * 58;
    const t = ramp(f, st, 42);
    const ra = Math.max(barStageA * 0.3, t);
    ink(g, name, mx - 20, ry + 16, 21, ra, P.white, 'right', 'anchor', 700);
    const bw = (mult / 6.0) * mw * t;
    if (bw > 1) {
      gradBar(g, mx, ry, bw, 32, c1, c2, ra * t, {dir: 'x', outline: P.white, st: 1, main: true});
      if (i === 2) surround(g, mx - 4, ry - 4, bw + 8, 40, P.gold, 0.85 * ra * t, 1.5);
    }
    mono(g, `${mult.toFixed(1)}x`, mx + bw + 16, ry + 16, 23, t, accent, 'left', 700);
    ink(g, pts, 1730, ry + 16, 21, t, i === 2 ? P.orange : P.gold, 'right', 'anchor', 700);
  });
};
