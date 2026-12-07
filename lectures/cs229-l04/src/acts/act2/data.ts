// Act 2 shared mathematical curves, 3D optical crystal & Softplus primitives, and constants.
// 100% PALETTE compliant; zero raw colors, zero g.glass() cards, zero hard cuts.
import {
  drawCurve3D,
  drawSurfaces3D,
  type Cam3D,
  type Surface3DSpec,
  type Vec3,
} from '../../cinema3d';
import {clamp, mix, type Point, type Stage} from '../../stage';
import {type Axes2D} from '../../kit';
import {PALETTE as P} from '../../theme/palette';

export const BERN_PHI = 0.68;

/** Standard normal density (unnormalized or normalized). */
export function gaussianPdf(y: number, mu = 0, sigma = 1): number {
  const z = (y - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

/** Smooth bimodal / skewed continuous density used for visual variety in PDF panels. */
export function expFamilyDensity(y: number, eta = 0): number {
  // Exponential-tilted Gaussian: N(eta, 0.85^2)
  return gaussianPdf(y, eta, 0.85);
}

/** Unnormalized density for Scene 13 (area = 2.64 before dividing by Z(eta)). */
export const NORM_Z = 2.64;
export function unnormalizedDensity(y: number): number {
  return NORM_Z * gaussianPdf(y, 0.25, 0.95);
}

/** Logistic Sigmoid function g(eta) = 1 / (1 + exp(-eta)). */
export function sigmoid(eta: number): number {
  return 1 / (1 + Math.exp(-eta));
}

/** Bernoulli log-partition (Softplus) a(eta) = log(1 + exp(eta)), numerically stable. */
export function softplus(eta: number): number {
  if (eta > 20) return eta;
  if (eta < -20) return Math.exp(eta);
  return Math.log(1 + Math.exp(eta));
}

/** Discrete Poisson PMF for y = 0..5 with lambda = 2.1 (clean visual bars). */
export const POISSON_BARS: readonly {y: number; p: number}[] = (() => {
  const lam = 2.1;
  const out: {y: number; p: number}[] = [];
  let fact = 1;
  for (let k = 0; k <= 5; k++) {
    if (k > 1) fact *= k;
    out.push({y: k, p: (Math.pow(lam, k) * Math.exp(-lam)) / fact});
  }
  return out;
})();

/** Fill the area between a 2D curve fn(x) and baseline y=0 smoothly from xMin to mix(xMin, xMax, t). */
export function drawAreaUnderCurve2D(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  {
    steps = 72,
    fill = P.cyan,
    fill2 = P.bg,
    a = 1,
    fillAlpha = 0.22,
    t = 1,
    xMin = ax.xRange[0],
    xMax = ax.xRange[1],
    main = false,
  }: {
    steps?: number;
    fill?: string;
    fill2?: string;
    a?: number;
    fillAlpha?: number;
    t?: number;
    xMin?: number;
    xMax?: number;
    main?: boolean;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0 || u <= 0.005) return;
  const xEnd = mix(xMin, xMax, u);
  const pts: Point[] = [[ax.px(xMin), ax.y0]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xMin, xEnd, i / steps);
    const yv = Math.max(ax.yRange[0], fn(xv));
    pts.push([ax.px(xv), Math.max(ax.y1, Math.min(ax.y0, ax.py(yv)))]);
  }
  pts.push([ax.px(xEnd), ax.y0]);
  g.poly(pts, {fill, fill2, a, fillAlpha, st: 0, main});
}

/**
 * Draw a smooth horizontal S-curve tapered flow ribbon connecting
 * left vertical interval [y0a, y0b] at x0 to right vertical interval [y1a, y1b] at x1.
 */
export function drawHorizontalRibbon(
  g: Stage,
  x0: number,
  y0a: number,
  y0b: number,
  x1: number,
  y1a: number,
  y1b: number,
  color: string,
  {
    fill2,
    line = color,
    st = 2.2,
    a = 1,
    fillAlpha = 0.2,
    t = 1,
    glow = 8,
    steps = 32,
    main = true,
  }: {
    fill2?: string;
    line?: string;
    st?: number;
    a?: number;
    fillAlpha?: number;
    t?: number;
    glow?: number;
    steps?: number;
    main?: boolean;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0 || u <= 0.01) return;
  const xm = (x0 + x1) * 0.5;
  const evalCubic = (
    p0: Point,
    c1: Point,
    c2: Point,
    p1: Point,
    s: number,
  ): Point => {
    const r = 1 - s;
    return [
      r * r * r * p0[0] + 3 * r * r * s * c1[0] + 3 * r * s * s * c2[0] + s * s * s * p1[0],
      r * r * r * p0[1] + 3 * r * r * s * c1[1] + 3 * r * s * s * c2[1] + s * s * s * p1[1],
    ];
  };

  const topPts: Point[] = [];
  const botPts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const s = (i / steps) * u;
    topPts.push(evalCubic([x0, y0a], [xm, y0a], [xm, y1a], [x1, y1a], s));
    botPts.push(evalCubic([x0, y0b], [xm, y0b], [xm, y1b], [x1, y1b], s));
  }
  const polyPts: Point[] = [...topPts, ...botPts.slice().reverse()];
  g.poly(polyPts, {fill: color, fill2, a, fillAlpha, st: 0, main});
  if (st > 0) {
    g.path(topPts, line, st, a * 0.9, main, false, glow);
    g.path(botPts, line, st, a * 0.9, main, false, glow);
  }
}

/**
 * Draw a luminous 3D triangular optical crystal (Exponential Family light-splitter)
 * rendered via cinema3d painter-sorted translucent facets + glowing crystalline edges.
 * Centered at [0, 0, zCenter], height `height`, equilateral base radius `radius`.
 */
export function drawOpticalCrystal3D(
  g: Stage,
  cam: Cam3D,
  {
    radius = 0.95,
    height = 1.65,
    zCenter = 0.1,
    spin = 0,
    a = 1,
    glow = 10,
    main = true,
  }: {
    radius?: number;
    height?: number;
    zCenter?: number;
    spin?: number;
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.01) return;
  const zBot = zCenter - height * 0.5;
  const zTop = zCenter + height * 0.5;

  // 3 equilateral vertices in XY plane rotated by `spin`
  const verts: [number, number][] = [0, 1, 2].map(k => {
    const th = spin + (k * Math.PI * 2) / 3 + Math.PI / 6;
    return [Math.cos(th) * radius, Math.sin(th) * radius];
  });

  const makeQuadSurface = (
    p00: Vec3,
    p10: Vec3,
    p11: Vec3,
    p01: Vec3,
    color: string,
    color2: string,
    alpha: number,
  ): Surface3DSpec => ({
    fn: (u: number, v: number): Vec3 => {
      const ax = mix(p00[0], p10[0], u);
      const ay = mix(p00[1], p10[1], u);
      const az = mix(p00[2], p10[2], u);
      const bx = mix(p01[0], p11[0], u);
      const by = mix(p01[1], p11[1], u);
      const bz = mix(p01[2], p11[2], u);
      return [mix(ax, bx, v), mix(ay, by, v), mix(az, bz, v)];
    },
    uRange: [0, 1],
    vRange: [0, 1],
    opts: {
      nu: 4,
      nv: 4,
      color,
      color2,
      wireColor: P.lightCyan,
      wireSt: 0.45,
      a: alpha * a,
      shadeStrength: 0.55,
      main,
    },
  });

  const faces: Surface3DSpec[] = [];
  const faceColors: readonly [string, string][] = [
    [P.cyan, P.blue],
    [P.lightCyan, P.purple],
    [P.blue, P.cyan],
  ];

  // 3 lateral rectangular crystal faces
  for (let k = 0; k < 3; k++) {
    const [x0, y0] = verts[k];
    const [x1, y1] = verts[(k + 1) % 3];
    const [c1, c2] = faceColors[k];
    faces.push(
      makeQuadSurface(
        [x0, y0, zBot],
        [x1, y1, zBot],
        [x1, y1, zTop],
        [x0, y0, zTop],
        c1,
        c2,
        0.34,
      ),
    );
  }

  // Top & bottom triangular caps (degenerate quad with v=1 collapsing to centroid for smooth shading)
  const capSurface = (z: number, col: string, col2: string, alpha: number): Surface3DSpec => ({
    fn: (u: number, v: number): Vec3 => {
      // Map u in [0,3] along the 3 edges, v in [0,1] from edge to center
      const seg = Math.min(2, Math.floor(u * 3));
      const f = u * 3 - seg;
      const [x0, y0] = verts[seg];
      const [x1, y1] = verts[(seg + 1) % 3];
      const ex = mix(x0, x1, f);
      const ey = mix(y0, y1, f);
      return [ex * (1 - v), ey * (1 - v), z];
    },
    uRange: [0, 1],
    vRange: [0, 1],
    opts: {
      nu: 6,
      nv: 2,
      color: col,
      color2: col2,
      a: alpha * a,
      shadeStrength: 0.45,
      main,
    },
  });

  faces.push(capSurface(zBot, P.blue, P.purple, 0.26));
  faces.push(capSurface(zTop, P.lightCyan, P.white, 0.36));

  drawSurfaces3D(g, cam, faces);

  // Crisp glowing crystalline edges
  const botRing: Vec3[] = [
    [verts[0][0], verts[0][1], zBot],
    [verts[1][0], verts[1][1], zBot],
    [verts[2][0], verts[2][1], zBot],
    [verts[0][0], verts[0][1], zBot],
  ];
  const topRing: Vec3[] = [
    [verts[0][0], verts[0][1], zTop],
    [verts[1][0], verts[1][1], zTop],
    [verts[2][0], verts[2][1], zTop],
    [verts[0][0], verts[0][1], zTop],
  ];
  drawCurve3D(g, cam, botRing, P.lightCyan, {st: 2.0, a: a * 0.85, glow: glow * 0.7, main});
  drawCurve3D(g, cam, topRing, P.white, {st: 2.4, a: a * 0.95, glow, main});
  for (let k = 0; k < 3; k++) {
    drawCurve3D(
      g,
      cam,
      [
        [verts[k][0], verts[k][1], zBot],
        [verts[k][0], verts[k][1], zTop],
      ],
      P.lightCyan,
      {st: 2.0, a: a * 0.88, glow: glow * 0.8, main},
    );
  }
}

/** Shared color-coded Exponential Family master formula string (all palette hexes). */
export const MASTER_EQ = {
  latex: `p(\\textcolor{${P.cyan}}{y};\\textcolor{${P.gold}}{\\eta}) = \\textcolor{${P.green}}{b(y)}\\,\\exp\\!\\left(\\textcolor{${P.gold}}{\\eta}^T\\textcolor{${P.cyan}}{T(y)} - \\textcolor{${P.purple}}{a(\\eta)}\\right)`,
} as const;

export const MASTER_FRAC_EQ = {
  latex: `p(\\textcolor{${P.cyan}}{y};\\textcolor{${P.gold}}{\\eta}) = \\frac{\\textcolor{${P.green}}{b(y)}\\,\\exp\\!\\left(\\textcolor{${P.gold}}{\\eta}^T\\textcolor{${P.cyan}}{T(y)}\\right)}{\\textcolor{${P.purple}}{\\exp\\!\\big(a(\\eta)\\big)}}`,
} as const;

export const MASTER_SHORT_EQ = {
  latex: `\\textcolor{${P.green}}{b(y)}\\,\\exp\\!\\left(\\textcolor{${P.gold}}{\\eta}^T\\textcolor{${P.cyan}}{T(y)} - \\textcolor{${P.purple}}{a(\\eta)}\\right)`,
} as const;

export const PARTITION_Z_EQ = {
  latex: `\\textcolor{${P.purple}}{Z(\\eta)} = \\int b(y)e^{\\eta^T T(y)}\\,dy = \\textcolor{${P.purple}}{e^{a(\\eta)}}`,
} as const;

export const MASTER_TOKENS = [
  {
    prefix: {latex: `p(\\textcolor{${P.cyan}}{y};\\textcolor{${P.gold}}{\\eta}) = \\textcolor{${P.green}}{b(y)}\\,\\exp\\!\\big(`},
    token: {latex: `\\textcolor{${P.gold}}{\\eta}^T`},
    halfW: 25,
  },
  {
    prefix: {latex: `p(\\textcolor{${P.cyan}}{y};\\textcolor{${P.gold}}{\\eta}) = \\textcolor{${P.green}}{b(y)}\\,\\exp\\!\\big(\\textcolor{${P.gold}}{\\eta}^T`},
    token: {latex: `\\textcolor{${P.cyan}}{T(y)}`},
    halfW: 41,
  },
  {
    prefix: {latex: `p(\\textcolor{${P.cyan}}{y};\\textcolor{${P.gold}}{\\eta}) = `},
    token: {latex: `\\textcolor{${P.green}}{b(y)}`},
    halfW: 40,
  },
  {
    prefix: {latex: `p(\\textcolor{${P.cyan}}{y};\\textcolor{${P.gold}}{\\eta}) = \\textcolor{${P.green}}{b(y)}\\,\\exp\\!\\big(\\textcolor{${P.gold}}{\\eta}^T\\textcolor{${P.cyan}}{T(y)} - `},
    token: {latex: `\\textcolor{${P.purple}}{a(\\eta)}`},
    halfW: 48,
  },
] as const;

export const ETA_VEC_CELLS = [
  {latex: `\\eta_1`},
  {latex: `\\eta_2`},
  {latex: `\\eta_3`},
  {latex: `\\eta_k`},
] as const;

export const T_VEC_CELLS = [
  {latex: `T_1`},
  {latex: `T_2`},
  {latex: `T_3`},
  {latex: `T_k`},
] as const;

export const BERN_MATCH_TOP = {
  latex: `p(y;\\phi) = \\textcolor{${P.green}}{1}\\cdot\\exp\\!\\left(\\textcolor{${P.gold}}{\\log\\frac{\\phi}{1 - \\phi}}\\,\\textcolor{${P.cyan}}{y} - \\textcolor{${P.purple}}{\\big(-\\log(1 - \\phi)\\big)}\\right)`,
} as const;

export const BERN_MATCH_MID = {
  latex: `p(y;\\eta) = \\textcolor{${P.green}}{b(y)}\\cdot\\exp\\!\\left(\\textcolor{${P.gold}}{\\eta}^T\\,\\textcolor{${P.cyan}}{T(y)} - \\textcolor{${P.purple}}{a(\\eta)}\\right)`,
} as const;

export const BERN_MATCH_TOKENS = [
  {
    topPre: {latex: `p(y;\\phi) = `},
    topTok: {latex: `\\textcolor{${P.green}}{1}`},
    midPre: {latex: `p(y;\\eta) = `},
    midTok: {latex: `\\textcolor{${P.green}}{b(y)}`},
    color: P.green,
    hw0: 18,
    hw1: 38,
  },
  {
    topPre: {latex: `p(y;\\phi) = \\textcolor{${P.green}}{1}\\cdot\\exp\\!\\Bigg(\\textcolor{${P.gold}}{\\log\\frac{\\phi}{1 - \\phi}}\\,`},
    topTok: {latex: `\\textcolor{${P.cyan}}{y}`},
    midPre: {latex: `p(y;\\eta) = \\textcolor{${P.green}}{b(y)}\\cdot\\exp\\!\\big(\\textcolor{${P.gold}}{\\eta}^T\\,`},
    midTok: {latex: `\\textcolor{${P.cyan}}{T(y)}`},
    color: P.cyan,
    hw0: 18,
    hw1: 42,
  },
  {
    topPre: {latex: `p(y;\\phi) = \\textcolor{${P.green}}{1}\\cdot\\exp\\!\\Bigg(`},
    topTok: {latex: `\\textcolor{${P.gold}}{\\log\\frac{\\phi}{1 - \\phi}}`},
    midPre: {latex: `p(y;\\eta) = \\textcolor{${P.green}}{b(y)}\\cdot\\exp\\!\\big(`},
    midTok: {latex: `\\textcolor{${P.gold}}{\\eta}^T`},
    color: P.gold,
    hw0: 76,
    hw1: 28,
  },
  {
    topPre: {latex: `p(y;\\phi) = \\textcolor{${P.green}}{1}\\cdot\\exp\\!\\Bigg(\\textcolor{${P.gold}}{\\log\\frac{\\phi}{1 - \\phi}}\\,\\textcolor{${P.cyan}}{y} - `},
    topTok: {latex: `\\textcolor{${P.purple}}{\\big(-\\log(1 - \\phi)\\big)}`},
    midPre: {latex: `p(y;\\eta) = \\textcolor{${P.green}}{b(y)}\\cdot\\exp\\!\\big(\\textcolor{${P.gold}}{\\eta}^T\\,\\textcolor{${P.cyan}}{T(y)} - `},
    midTok: {latex: `\\textcolor{${P.purple}}{a(\\eta)}`},
    color: P.purple,
    hw0: 112,
    hw1: 46,
  },
] as const;

/** Four building-block specs for Scene 12. */
export const FOUR_BLOCKS = [
  {
    key: 'eta',
    color: P.gold,
    latex: `\\textcolor{${P.gold}}{\\eta}`,
    en: 'Natural Parameter',
    zh: '自然参数',
    subLatex: `\\text{controls shape}`,
    noteZh: '控制分布形态',
    x: 315,
    y: 355,
    align: 'left' as const,
  },
  {
    key: 'ty',
    color: P.cyan,
    latex: `\\textcolor{${P.cyan}}{T(y)}`,
    en: 'Sufficient Statistic',
    zh: '充分统计量',
    subLatex: `T(y) = y`,
    noteZh: '纯 y 函数 · 不含 η',
    x: 315,
    y: 635,
    align: 'left' as const,
  },
  {
    key: 'by',
    color: P.green,
    latex: `\\textcolor{${P.green}}{b(y)}`,
    en: 'Base Measure',
    zh: '基础测度',
    subLatex: `b(y)\\;\\perp\\;\\eta`,
    noteZh: '仅依赖 y · 不含 η',
    x: 1605,
    y: 355,
    align: 'right' as const,
  },
  {
    key: 'aeta',
    color: P.purple,
    latex: `\\textcolor{${P.purple}}{a(\\eta)}`,
    en: 'Log-Partition',
    zh: '对数配分函数',
    subLatex: `a(\\eta)\\;\\perp\\;y`,
    noteZh: '仅依赖 η · 不含 y',
    x: 1605,
    y: 635,
    align: 'right' as const,
  },
] as const;

/** Scene 17 pattern-match readout columns (ordered left-to-right to match formula visually: zero crossed filaments!). */
export const BERN_MATCH_COLS = [
  {
    cue: 'matchB',
    color: P.green,
    latex: `\\textcolor{${P.green}}{b(y)} = 1`,
    en: 'Base Measure',
    zh: '基础测度',
    x: 255,
  },
  {
    cue: 'matchEta',
    color: P.gold,
    latex: `\\textcolor{${P.gold}}{\\eta} = \\log\\frac{\\phi}{1-\\phi}`,
    en: 'Log-Odds',
    zh: '对数几率',
    x: 715,
  },
  {
    cue: 'matchT',
    color: P.cyan,
    latex: `\\textcolor{${P.cyan}}{T(y)} = y`,
    en: 'Sufficient Stat',
    zh: '充分统计量',
    x: 1185,
  },
  {
    cue: 'matchA',
    color: P.purple,
    latex: `\\textcolor{${P.purple}}{a(\\eta)} = -\\log(1-\\phi)`,
    en: 'Log-Partition',
    zh: '对数配分',
    x: 1645,
  },
] as const;
