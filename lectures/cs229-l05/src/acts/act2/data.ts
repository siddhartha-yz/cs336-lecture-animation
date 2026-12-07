// Mathematical engine & Cinema v3 visual primitives for Act 2: Multivariate Gaussian N(mu, Sigma).
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  type Cam3D,
  type Vec3,
} from '../../cinema3d';
import {
  createAxes2D,
  drawBracket,
  drawGlowDot,
  drawRing,
  type Axes2D,
} from '../../kit';
import {Stage, clamp, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export type Cov2 = readonly [s11: number, s12: number, s22: number];

export type Eigen2 = {
  l1: number;
  l2: number;
  v1: readonly [number, number];
  v2: readonly [number, number];
  theta: number;
  det: number;
};

/** Exact symmetric 2x2 eigendecomposition (l1 >= l2, right-handed orthonormal v1, v2). */
export function eigen2x2(cov: Cov2): Eigen2 {
  const [a, b, d] = cov;
  const tr = a + d;
  const diff = a - d;
  const disc = Math.sqrt(diff * diff * 0.25 + b * b);
  const l1 = Math.max(1e-4, tr * 0.5 + disc);
  const l2 = Math.max(1e-4, tr * 0.5 - disc);
  const theta = Math.abs(b) < 1e-7 && Math.abs(diff) < 1e-7 ? 0 : 0.5 * Math.atan2(2 * b, diff);
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return {
    l1,
    l2,
    v1: [c, s],
    v2: [-s, c],
    theta,
    det: Math.max(1e-5, a * d - b * b),
  };
}

/** Exact 2D bivariate Gaussian PDF p(z1, z2; mu, Sigma). */
export function gaussian2D(
  z1: number,
  z2: number,
  mu: readonly [number, number],
  cov: Cov2,
): number {
  const [s11, s12, s22] = cov;
  const det = Math.max(1e-5, s11 * s22 - s12 * s12);
  const dx = z1 - mu[0];
  const dy = z2 - mu[1];
  const q = (s22 * dx * dx - 2 * s12 * dx * dy + s11 * dy * dy) / det;
  return Math.exp(-0.5 * q) / (2 * Math.PI * Math.sqrt(det));
}

/** Generate closed Mahalanobis contour ellipse points at radius r in data space. */
export function ellipsePoints(
  mu: readonly [number, number],
  cov: Cov2,
  radius: number,
  segs = 72,
): [number, number][] {
  const {l1, l2, v1, v2} = eigen2x2(cov);
  const r1 = radius * Math.sqrt(l1);
  const r2 = radius * Math.sqrt(l2);
  const pts: [number, number][] = [];
  for (let i = 0; i <= segs; i++) {
    const phi = (i / segs) * Math.PI * 2;
    const cp = Math.cos(phi);
    const sp = Math.sin(phi);
    pts.push([
      mu[0] + r1 * cp * v1[0] + r2 * sp * v2[0],
      mu[1] + r1 * cp * v1[1] + r2 * sp * v2[1],
    ]);
  }
  return pts;
}

export type GaussianBell3DOpts = {
  mu?: readonly [number, number];
  cov?: Cov2;
  domain?: readonly [number, number];
  zScale?: number;
  zAxisMax?: number;
  nu?: number;
  nv?: number;
  color?: string;
  color2?: string;
  wireColor?: string;
  contourColor?: string;
  ridgeColor?: string;
  a?: number;
  surfaceAlpha?: number;
  showContours?: boolean;
  showRidges?: boolean;
  showAxisLabels?: boolean;
  showPeak?: boolean;
  axisColor?: string;
  gridColor?: string;
  main?: boolean;
  yMaxScreen?: number;
};

/**
 * Hero 3B1B Cinema v3 3D Multivariate Gaussian Bell on a perspective coordinate stage:
 * - Translucent base grid + 3D axes + projected Mahalanobis contour rings on z=0
 * - Painter-sorted Lambert-shaded translucent surface with peak luminosity
 * - Principal eigenvector meridian ridges + glowing summit beacon
 */
export function drawGaussianBell3D(
  g: Stage,
  cam: Cam3D,
  opts: GaussianBell3DOpts = {},
): void {
  const {
    mu = [0, 0],
    cov = [1, 0, 1],
    domain = [-3.0, 3.0],
    zScale = 12.2,
    zAxisMax = 3.2,
    nu = 24,
    nv = 24,
    color = P.cyan,
    color2 = P.blue,
    wireColor = P.lightCyan,
    contourColor = P.gold,
    ridgeColor = P.gold,
    a = 1,
    surfaceAlpha = 0.82,
    showContours = true,
    showRidges = true,
    showAxisLabels = true,
    showPeak = true,
    axisColor = P.gloss,
    gridColor = P.blue,
    main = true,
    yMaxScreen = 864,
  } = opts;
  if (a <= 0.005) return;

  const [dMin, dMax] = domain;
  const span = dMax - dMin;

  // 1. Base grid on z = 0
  drawGrid3D(g, cam, {
    xRange: domain,
    yRange: domain,
    z: 0,
    stepX: span / 6,
    stepY: span / 6,
    color: gridColor,
    borderColor: color,
    a: 0.24 * a,
    borderAlpha: 0.52 * a,
    st: 1.1,
    main,
  });

  // 2. Centered 3D axes through origin (0, 0, 0)
  drawAxes3D(g, cam, {
    xRange: [dMin, dMax + 0.35],
    yRange: [dMin, dMax + 0.35],
    zRange: [0, zAxisMax],
    origin: [0, 0, 0],
    ticks: 6,
    tickSize: 0.14,
    color: axisColor,
    a: 0.65 * a,
    st: 1.9,
    main,
  });

  // 3. Projected Mahalanobis contour rings on the base plane z = 0
  if (showContours) {
    const radii = [0.9, 1.55, 2.2];
    radii.forEach((r, idx) => {
      const pts2 = ellipsePoints(mu, cov, r, 64);
      const pts3: Vec3[] = [];
      for (const [x, y] of pts2) {
        const cx = Math.max(dMin + 0.03, Math.min(dMax - 0.03, x));
        const cy = Math.max(dMin + 0.03, Math.min(dMax - 0.03, y));
        pts3.push([cx, cy, 0.015]);
      }
      const ringA = a * (idx === 0 ? 0.85 : idx === 1 ? 0.56 : 0.32);
      drawCurve3D(g, cam, pts3, idx === 0 ? contourColor : color, {
        st: idx === 0 ? 2.4 : 1.7,
        a: ringA,
        glow: idx === 0 ? 8 : 0,
        main: false,
      });
    });
  }

  // 4. Painter-sorted translucent 3D Gaussian surface
  const peakVal = gaussian2D(mu[0], mu[1], mu, cov) * zScale;
  drawSurface3D(
    g,
    cam,
    (u, v) => gaussian2D(u, v, mu, cov) * zScale,
    domain,
    domain,
    {
      nu,
      nv,
      color,
      color2,
      wireColor,
      wireSt: 0.65,
      a: surfaceAlpha * a,
      shadeStrength: 0.52,
      zClip: [0, zAxisMax + 0.5],
      yMaxScreen,
      opacityFn: (_u, _v, z, shade) => {
        const rel = clamp(z / Math.max(0.3, peakVal));
        const baseFade = 0.09 + 0.91 * Math.pow(rel, 0.48);
        return clamp(surfaceAlpha * a * shade * baseFade);
      },
      main,
    },
  );

  // 5. Principal eigenvector meridian ridges draped over the 3D bell
  if (showRidges) {
    const {v1, v2} = eigen2x2(cov);
    const buildRidge = (dir: readonly [number, number]): Vec3[] => {
      const pts: Vec3[] = [];
      const steps = 48;
      for (let i = 0; i <= steps; i++) {
        const s = mix(-2.75, 2.75, i / steps);
        const x = mu[0] + s * dir[0];
        const y = mu[1] + s * dir[1];
        if (x >= dMin && x <= dMax && y >= dMin && y <= dMax) {
          pts.push([x, y, gaussian2D(x, y, mu, cov) * zScale + 0.025]);
        }
      }
      return pts;
    };
    drawCurve3D(g, cam, buildRidge(v1), ridgeColor, {
      st: 2.6,
      a: 0.88 * a,
      glow: 9,
      main: false,
    });
    drawCurve3D(g, cam, buildRidge(v2), P.lightCyan, {
      st: 2.0,
      a: 0.62 * a,
      glow: 5,
      main: false,
    });
  }

  // 6. Peak beacon
  if (showPeak) {
    const pTop = cam.project([mu[0], mu[1], Math.min(zAxisMax + 0.45, peakVal + 0.04)]);
    if (pTop.visible && pTop.y < yMaxScreen) {
      drawGlowDot(g, pTop.x, pTop.y, 5.2, ridgeColor, {a: 0.92 * a, glow: 12});
    }
  }

  // 7. Crisp 3D axis labels
  if (showAxisLabels) {
    const pX = cam.project([dMax + 0.58, 0, 0]);
    const pY = cam.project([0, dMax + 0.58, 0]);
    const pZ = cam.project([0, 0, zAxisMax + 0.25]);
    if (pX.visible && pX.y < yMaxScreen) {
      g.tex('z_1', pX.x, pX.y, 26, 'formula', {color: P.gloss, a: 0.92 * a});
    }
    if (pY.visible && pY.y < yMaxScreen) {
      g.tex('z_2', pY.x, pY.y, 26, 'formula', {color: P.gloss, a: 0.92 * a});
    }
    if (pZ.visible && pZ.y > 46 && pZ.y < yMaxScreen) {
      g.tex('p(z)', pZ.x, pZ.y, 24, 'formula', {color: P.lightCyan, a: 0.88 * a});
    }
  }
}

export type ContourPlot2DOpts = {
  cx: number;
  cy: number;
  halfSize: number;
  range?: readonly [number, number];
  mu?: readonly [number, number];
  cov?: Cov2;
  color?: string;
  innerColor?: string;
  a?: number;
  showAxes?: boolean;
  showEllipses?: boolean;
  radii?: readonly number[];
  showTicks?: boolean;
  main?: boolean;
};

/**
 * Crisp 2D centered coordinate stage for Multivariate Gaussian contours (z1, z2).
 * Returns the Axes2D coordinate mapper for overlaying vectors, lines, and samples.
 */
export function drawContourPlot2D(
  g: Stage,
  opts: ContourPlot2DOpts,
): Axes2D {
  const {
    cx,
    cy,
    halfSize,
    range = [-3.2, 3.2],
    mu = [0, 0],
    cov = [1, 0, 1],
    color = P.cyan,
    innerColor = P.gold,
    a = 1,
    showAxes = true,
    showEllipses = true,
    radii = [2.4, 1.85, 1.35, 0.9, 0.5],
    showTicks = true,
    main = true,
  } = opts;

  const ax = createAxes2D({
    x0: cx - halfSize,
    x1: cx + halfSize,
    y0: cy + halfSize,
    y1: cy - halfSize,
    xRange: range,
    yRange: range,
  });

  if (a <= 0.005) return ax;

  const ox = ax.px(0);
  const oy = ax.py(0);

  // Subtle dark-velvet gridlines
  const ticks = [-3, -2, -1, 1, 2, 3].filter((v) => v > range[0] + 0.05 && v < range[1] - 0.05);
  if (showAxes) {
    for (const t of ticks) {
      const gx = ax.px(t);
      const gy = ax.py(t);
      g.line([gx, ax.y1, gx, ax.y0], P.axis, 1, 0.16 * a, false, false);
      g.line([ax.x0, gy, ax.x1, gy], P.axis, 1, 0.16 * a, false, false);
    }

    // Centered axes through (0, 0)
    g.line([ax.x0, oy, ax.x1 + 14, oy], P.gloss, 2.2, 0.85 * a, true, main);
    g.line([ox, ax.y0, ox, ax.y1 - 14], P.gloss, 2.2, 0.85 * a, true, main);

    if (showTicks) {
      for (const t of [-2, -1, 1, 2]) {
        if (t <= range[0] || t >= range[1]) continue;
        const tx = ax.px(t);
        const ty = ax.py(t);
        g.line([tx, oy - 4, tx, oy + 5], P.gloss, 1.5, 0.65 * a);
        g.line([ox - 5, ty, ox + 4, ty], P.gloss, 1.5, 0.65 * a);
        if (Math.abs(t) === 2) {
          g.text(String(t), tx, oy + 22, 20, 'number', {color: P.gloss, a: 0.74 * a});
          g.text(String(t), ox - 16, ty, 20, 'number', {color: P.gloss, a: 0.74 * a, align: 'right'});
        }
      }
    }

    g.tex('z_1', ax.x1 + 32, oy, 26, 'formula', {color: P.white, a: 0.92 * a});
    g.tex('z_2', ox, ax.y1 - 32, 26, 'formula', {color: P.white, a: 0.92 * a});
  }

  // Nested translucent Mahalanobis contour ellipses (outer -> inner)
  if (showEllipses) {
    radii.forEach((r, i) => {
      const ptsData = ellipsePoints(mu, cov, r, 76);
      const ptsScreen: Point[] = ptsData.map(([x, y]) => [
        Math.max(ax.x0 - 4, Math.min(ax.x1 + 4, ax.px(x))),
        Math.max(ax.y1 - 4, Math.min(ax.y0 + 4, ax.py(y))),
      ]);
      const frac = i / Math.max(1, radii.length - 1);
      const strokeCol = i >= radii.length - 2 ? innerColor : color;
      const fillCol = i === radii.length - 1 ? innerColor : color;
      const fillA = mix(0.055, 0.19, frac) * a;
      const strokeA = mix(0.32, 0.96, frac) * a;
      g.poly(ptsScreen, {
        fill: fillCol,
        line: strokeCol,
        st: mix(1.4, 2.8, frac),
        a: strokeA,
        fillAlpha: fillA / Math.max(0.05, strokeA),
        glow: i >= radii.length - 2 ? 7 : 0,
        main: i === 0 ? main : false,
      });
    });

    // Center dot at mu
    const mx = ax.px(mu[0]);
    const my = ax.py(mu[1]);
    drawGlowDot(g, mx, my, 4.5, innerColor, {a: 0.95 * a, glow: 8});
  }

  return ax;
}

export type Matrix2x2Opts = {
  cx: number;
  cy: number;
  entries: readonly [string, string, string, string];
  cellW?: number;
  cellH?: number;
  gap?: number;
  diagColor?: string;
  offColor?: string;
  diagFillAlpha?: number;
  offFillAlpha?: number;
  offGlow?: number;
  offTint?: number;
  diagGlow?: number;
  bracketColor?: string;
  labelLatex?: string;
  a?: number;
  fontSize?: number;
  main?: boolean;
};

/**
 * Sculptural 3B1B 2x2 covariance matrix with crisp mathematical square brackets,
 * luminous gradRect heat cells, and measured numeric entries (zero g.glass()).
 */
export function drawCovMatrix2x2(g: Stage, opts: Matrix2x2Opts): void {
  const {
    cx,
    cy,
    entries,
    cellW = 92,
    cellH = 54,
    gap = 12,
    diagColor = P.cyan,
    offColor = P.gold,
    diagFillAlpha = 0.22,
    offFillAlpha = 0.24,
    offGlow = 0,
    offTint = 0,
    diagGlow = 0,
    bracketColor = P.white,
    labelLatex,
    a = 1,
    fontSize = 28,
    main = true,
  } = opts;
  if (a <= 0.005) return;

  const totalW = cellW * 2 + gap;
  const totalH = cellH * 2 + gap;
  const x0 = cx - totalW * 0.5;
  const y0 = cy - totalH * 0.5;

  const cells: {r: number; c: number; val: string; isDiag: boolean}[] = [
    {r: 0, c: 0, val: entries[0], isDiag: true},
    {r: 0, c: 1, val: entries[1], isDiag: false},
    {r: 1, c: 0, val: entries[2], isDiag: false},
    {r: 1, c: 1, val: entries[3], isDiag: true},
  ];
  const tint = clamp(offTint);

  for (const cell of cells) {
    const bx = x0 + cell.c * (cellW + gap);
    const by = y0 + cell.r * (cellH + gap);
    const col = cell.isDiag ? diagColor : offColor;
    const col2 = cell.isDiag ? P.blue : offColor;
    const fA = (cell.isDiag ? diagFillAlpha : offFillAlpha) * a;
    const gl = cell.isDiag ? diagGlow : offGlow;

    if (fA > 0.01) {
      g.gradRect([bx, by, cellW, cellH], col, col2, {
        dir: 'y',
        line: col,
        st: cell.isDiag ? 1.4 : mix(1.2, 2.2, tint),
        a: fA,
        glow: gl,
        main,
      });
    }
    const tx = bx + cellW * 0.5;
    const ty = by + cellH * 0.5 + 1;
    if (cell.isDiag) {
      g.text(cell.val, tx, ty, fontSize, 'number', {
        color: P.white,
        a,
        weight: 700,
      });
    } else {
      if (1 - tint > 0.01) {
        g.text(cell.val, tx, ty, fontSize, 'number', {
          color: P.white,
          a: a * (1 - tint),
          weight: 700,
        });
      }
      if (tint > 0.01) {
        g.text(cell.val, tx, ty, fontSize, 'number', {
          color: offColor,
          a: a * tint,
          weight: 700,
        });
      }
    }
  }

  const padX = 16;
  const padY = 8;
  drawBracket(g, x0 - padX, y0 - padY, y0 + totalH + padY, 'left', {
    color: bracketColor,
    st: 2.8,
    a: 0.92 * a,
    hook: 14,
    main,
  });
  drawBracket(g, x0 + totalW + padX, y0 - padY, y0 + totalH + padY, 'right', {
    color: bracketColor,
    st: 2.8,
    a: 0.92 * a,
    hook: 14,
    main,
  });

  if (labelLatex) {
    g.tex(labelLatex, x0 - padX - 24, cy, fontSize + 6, 'formula', {
      color: P.gold,
      a,
      align: 'right',
    });
  }
}

/** Format a number cleanly with natural Arabic numerals and proper Unicode minus sign. */
export function fmtNum(v: number, digits = 2): string {
  const clean = Math.abs(v) < 1e-4 ? 0 : v;
  const s = clean.toFixed(digits);
  return s.startsWith('-') ? '−' + s.slice(1) : s;
}

/** Draw a subtle glowing coordinate target reticle (used for mu controls). */
export function drawCrosshair(
  g: Stage,
  x: number,
  y: number,
  r: number,
  color: string,
  a = 1,
  glow = 8,
): void {
  if (a <= 0.005) return;
  drawRing(g, x, y, r, color, {st: 2.4, a, glow});
  g.line([x - r * 1.45, y, x - r * 0.42, y], color, 2.0, a * 0.9, false, false, false, glow * 0.5);
  g.line([x + r * 0.42, y, x + r * 1.45, y], color, 2.0, a * 0.9, false, false, false, glow * 0.5);
  g.line([x, y - r * 1.45, x, y - r * 0.42], color, 2.0, a * 0.9, false, false, false, glow * 0.5);
  g.line([x, y + r * 0.42, x, y + r * 1.45], color, 2.0, a * 0.9, false, false, false, glow * 0.5);
  drawGlowDot(g, x, y, 4.2, color, {a, glow});
}
