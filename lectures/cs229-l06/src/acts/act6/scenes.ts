// Stanford CS229 Lecture 6 (cs229-l06) — Act 6 (Scenes 51–60)
// KKT Conditions, 3D Saddle Point Locking, Complementary Slackness, Support Vectors & Kernel Gateway.
// 100% Refined 3B1B Cinema v3 (VISUAL_CONSTITUTION_v3 compliant, 16+1 palette, zero flat PPT cards).
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {texWithGloss} from '../../instruments';
import {
  bilingualAnchor,
  breatheCam,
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
  type Axes2D,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {texBounds} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
import {
  KERNEL_RING_PTS,
  SADDLE_A_STAR,
  SADDLE_W_STAR,
  SADDLE_Z_STAR,
  SVM_POINTS_2D,
  SVM_POINTS_3D,
  SVM_TEST_PT,
  kernelParaboloidZ,
  saddleZ,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local Cinema v3 geometric helpers (zero raw hex, zero hard cuts, zero \boxed)
// ---------------------------------------------------------------------------

/** Draw a hollow canvas emphasis frame measured precisely around a LaTeX expression. */
function drawTexFrame(
  g: Stage,
  latex: string,
  x: number,
  y: number,
  size: number,
  align: 'left' | 'center' | 'right',
  color: string,
  a: number,
  {padX = 16, padY = 12, st = 2.2, dashed = true, glow = 8, main = false}: {
    padX?: number;
    padY?: number;
    st?: number;
    dashed?: boolean;
    glow?: number;
    main?: boolean;
  } = {},
): readonly [number, number, number, number] {
  const [x0, y0, x1, y1] = texBounds(latex, x, y, size, align);
  const bx = x0 - padX;
  const by = y0 - padY;
  const bw = x1 - x0 + padX * 2;
  const bh = y1 - y0 + padY * 2;
  if (a > 0.005) {
    g.rect([bx, by, bw, bh], color, st, a, main, dashed, glow);
  }
  return [bx, by, bw, bh];
}

/** Draw a bottom trio of understated borderless bilingual anchors safely above y=890. */
function drawBottomAnchors(
  g: Stage,
  items: readonly [en: string, zh: string, color: string, a: number][],
  y = 842,
): void {
  const xs = items.length === 2 ? [540, 1380] : [355, 960, 1565];
  items.forEach(([en, zh, col, a], i) => {
    if (a <= 0.01) return;
    bilingualAnchor(g, en, zh, xs[i], y, a, {
      size: 22,
      enColor: col,
      zhColor: P.gloss,
      align: 'center',
    });
  });
}

/** Clip the line x1 + x2 = c inside an Axes2D domain and return screen endpoints. */
function clipSumLine(ax: Axes2D, c: number): [Point, Point] | null {
  const [xMin, xMax] = ax.xRange;
  const [yMin, yMax] = ax.yRange;
  const pts: Point[] = [];
  const tryPush = (xv: number, yv: number) => {
    if (xv >= xMin - 1e-6 && xv <= xMax + 1e-6 && yv >= yMin - 1e-6 && yv <= yMax + 1e-6) {
      const p: Point = [ax.px(xv), ax.py(yv)];
      if (!pts.some(([px, py]) => Math.hypot(px - p[0], py - p[1]) < 1)) {
        pts.push(p);
      }
    }
  };
  tryPush(xMin, c - xMin);
  tryPush(xMax, c - xMax);
  tryPush(c - yMin, yMin);
  tryPush(c - yMax, yMax);
  pts.sort((a, b) => a[0] - b[0]);
  return pts.length >= 2 ? [pts[0], pts[1]] : null;
}

/** Paint the 2D linear SVM margin street (x1 + x2 = 2, rails at 3 and 1) shared across Scenes 54, 55, 58. */
function drawSvmStreet2D(
  g: Stage,
  ax: Axes2D,
  {
    a = 1,
    bandAlpha = 0.14,
    railAlpha = 0.85,
    hyperGlow = 12,
    railGlow = 6,
  }: {
    a?: number;
    bandAlpha?: number;
    railAlpha?: number;
    hyperGlow?: number;
    railGlow?: number;
  } = {},
): void {
  if (a <= 0.005) return;
  const posRail = clipSumLine(ax, 3);
  const negRail = clipSumLine(ax, 1);
  const centerLine = clipSumLine(ax, 2);

  if (posRail && negRail) {
    // Translucent margin street ribbon between +1 and -1 guardrails
    const polyPts: Point[] = [posRail[0], posRail[1], negRail[1], negRail[0]];
    g.poly(polyPts, {
      fill: P.cyan,
      fill2: P.coral,
      a: a * bandAlpha,
      fillAlpha: 1,
      main: true,
    });
    g.line(
      [posRail[0][0], posRail[0][1], posRail[1][0], posRail[1][1]],
      P.cyan,
      2.4,
      a * railAlpha,
      false,
      true,
      true,
      railGlow,
    );
    g.line(
      [negRail[0][0], negRail[0][1], negRail[1][0], negRail[1][1]],
      P.coral,
      2.4,
      a * railAlpha,
      false,
      true,
      true,
      railGlow,
    );
  }
  if (centerLine) {
    g.line(
      [centerLine[0][0], centerLine[0][1], centerLine[1][0], centerLine[1][1]],
      P.gold,
      3.8,
      a,
      false,
      true,
      false,
      hyperGlow,
    );
  }
}

/** Paint a glowing 2D arrow with crisp vector shaft and smooth growth progress t. */
function drawVector2D(
  g: Stage,
  p0: Point,
  p1: Point,
  color: string,
  {st = 3.2, a = 1, t = 1, glow = 8, dashed = false, main = false}: {
    st?: number;
    a?: number;
    t?: number;
    glow?: number;
    dashed?: boolean;
    main?: boolean;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0.005 || u <= 0.01) return;
  const ex = mix(p0[0], p1[0], u);
  const ey = mix(p0[1], p1[1], u);
  g.line([p0[0], p0[1], ex, ey], color, st, a, u > 0.22, main, dashed, glow);
}

// ---------------------------------------------------------------------------
// Scene 51: l06_51_kkt_five_conditions_overview (1948f)
// Karush-Kuhn-Tucker Five Necessary & Sufficient Conditions (Eqs. 6.3–6.7)
// ---------------------------------------------------------------------------
function s51_kkt_five_conditions_overview(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const kktT = on(b, 'kktIntro', 44);
  const c1T = on(b, 'c1', 48);
  const c2T = on(b, 'focus', 48);
  const c3T = on(b, 'c3', 48);
  const c4T = on(b, 'c4', 48);
  const c5T = on(b, 'c5', 48);
  const iffT = on(b, 'iff', 52);

  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8, periodSec: 15});

  // Top floating bilingual anchor
  bilingualAnchor(g, 'Karush–Kuhn–Tucker Conditions', 'KKT 五条充要条件', 520, 74, intro, {
    size: 28,
    enColor: P.white,
    zhColor: P.gold,
    align: 'center',
  });
  safeText(g, 'Eqs. (6.3)–(6.7)', 1790, 74, 22, 'anchor', {
    color: P.gloss,
    a: intro * 0.85,
    align: 'right',
    font: 'mono',
  });
  // Subtle top hairline divider
  g.line([110, 108, 1810, 108], P.axis, 1.2, intro * 0.45, false, true);

  // Five KKT conditions with sequential spotlight + final harmony at `iff`
  const rows: readonly {
    num: string;
    latex: string;
    en: string;
    zh: string;
    color: string;
    appear: number;
    nextAppear: number;
    highlightGold?: boolean;
  }[] = [
    {
      num: '1',
      latex: `\\frac{\\partial}{\\partial \\textcolor{${P.cyan}}{w_i}}\\mathcal{L}(\\textcolor{${P.cyan}}{w^*},\\textcolor{${P.purple}}{\\alpha^*},\\textcolor{${P.gold}}{\\beta^*}) = 0,\\quad i=1,\\dots,n`,
      en: 'Primal Stationarity',
      zh: '梯度驻点',
      color: P.cyan,
      appear: c1T,
      nextAppear: c2T,
    },
    {
      num: '2',
      latex: `\\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\beta_i}}\\mathcal{L}(\\textcolor{${P.cyan}}{w^*},\\textcolor{${P.purple}}{\\alpha^*},\\textcolor{${P.gold}}{\\beta^*}) = 0,\\quad i=1,\\dots,l`,
      en: 'Equality Stationarity',
      zh: '等式驻点',
      color: P.lightCyan,
      appear: c2T,
      nextAppear: c3T,
    },
    {
      num: '3',
      latex: `\\textcolor{${P.gold}}{\\alpha_i^*\\, g_i(w^*) = 0},\\quad i=1,\\dots,k`,
      en: 'Complementary Slackness',
      zh: '互补松弛',
      color: P.gold,
      appear: c3T,
      nextAppear: c4T,
      highlightGold: true,
    },
    {
      num: '4',
      latex: `\\textcolor{${P.cyan}}{g_i(w^*) \\le 0},\\quad i=1,\\dots,k`,
      en: 'Primal Feasibility',
      zh: '原可行',
      color: P.green,
      appear: c4T,
      nextAppear: c5T,
    },
    {
      num: '5',
      latex: `\\textcolor{${P.purple}}{\\alpha_i^* \\ge 0},\\quad i=1,\\dots,k`,
      en: 'Dual Feasibility',
      zh: '对偶可行',
      color: P.purple,
      appear: c5T,
      nextAppear: iffT,
    },
  ];

  // Vertical golden spine anchoring the 5 rails on the left
  const spineX = 128;
  const rowYs = [206, 336, 466, 596, 726];
  g.line([spineX, 174, spineX, 758], P.axis, 2.0, intro * 0.55, false, true);

  // Convergence portal center on the right
  const hubX = 1365;
  const hubY = 466;
  const primalOrb: Point = [1655, 295];
  const dualOrb: Point = [1655, 637];

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const y = rowYs[i];
    // Spotlight intensity: bright while active, softly dimmed to 0.30 when next enters, then rises to 0.92 at iff
    const activeWindow = r.appear * (1 - r.nextAppear * 0.70);
    const rowIntensity = clamp(
      Math.max(activeWindow, r.appear * mix(0.30, r.highlightGold ? 1.0 : 0.88, iffT)),
    );
    const beamA = r.appear * (1 - r.nextAppear) * 0.16;

    // Subtle dark-velvet horizontal spotlight wash (never a boxy card)
    if (beamA > 0.005) {
      g.gradRect([142, y - 46, 1020, 92], r.color, P.bg, {
        dir: 'x',
        line: P.bg,
        st: 0,
        a: beamA,
        main: false,
      });
    }

    // Left beacon dot & index numeral
    const standbyA = intro * 0.28 * (1 - r.appear);
    if (standbyA > 0.005) {
      drawRing(g, spineX, y, 16, P.axis, {st: 1.8, a: standbyA, glow: 0, main: true});
      g.text(r.num, spineX, y, 20, 'number', {color: P.axis, a: standbyA});
    }
    if (r.appear > 0.005) {
      const accentBarA = rowIntensity * 0.95;
      g.line([spineX, y - 28, spineX, y + 28], r.color, 4.5, accentBarA, false, true, false, 8);
      drawGlowDot(g, spineX, y, 16, r.color, {
        a: accentBarA * 0.30,
        glow: 10,
        coreRatio: 0,
      });
      drawRing(g, spineX, y, 16, r.color, {st: 2.2, a: accentBarA, glow: 6, main: true});
      g.text(r.num, spineX, y, 20, 'number', {color: P.white, a: accentBarA, weight: 700});

      // Unified single-call LaTeX formula
      const eqX = 178;
      g.tex(r.latex, eqX, y, 31, 'formula', {
        color: P.white,
        a: rowIntensity,
        align: 'left',
        write: r.appear,
        glow: r.highlightGold ? 6 * rowIntensity : 0,
      });

      // Hollow dashed golden frame around Eq. (6.5) Complementary Slackness
      if (r.highlightGold) {
        const frameA = r.appear * mix(0.88, 0.95, iffT) * (1 - r.nextAppear * 0.55 + iffT * 0.55);
        drawTexFrame(g, r.latex, eqX, y, 31, 'left', P.gold, clamp(frameA), {
          padX: 16,
          padY: 10,
          st: 2.2,
          dashed: true,
          glow: 10,
        });
      }

      // Concise bilingual tag aligned cleanly in column x=960..1155
      safeText(g, r.en, 1142, y - 12, 20, 'anchor', {
        color: r.color,
        a: rowIntensity * 0.92,
        align: 'right',
      });
      safeText(g, r.zh, 1142, y + 15, 20, 'gloss', {
        color: P.gloss,
        a: rowIntensity * 0.85,
        align: 'right',
      });

      // Delicate convergence thread into the KKT lock hub
      g.bezier(
        [1162, y],
        [1245, y],
        [1275, hubY],
        [hubX - 58, hubY],
        r.color,
        {
          st: r.highlightGold ? 2.8 : 1.9,
          a: rowIntensity * 0.72,
          t: r.appear,
          glow: r.highlightGold ? 8 : 3,
          main: true,
        },
      );
    }
  }

  // Right-side Duality Equivalence Portal
  const portalA = clamp(intro * 0.55 + kktT * 0.45);
  // Central KKT lock ring
  drawRing(g, hubX, hubY, 54, P.gold, {
    st: 2.6,
    a: portalA * mix(0.45, 1.0, iffT),
    glow: 6 + iffT * 12,
    main: true,
  });
  drawRing(g, hubX, hubY, 44, P.cyan, {
    st: 1.4,
    a: portalA * 0.55,
    glow: 0,
  });
  safeText(g, 'KKT', hubX, hubY - 10, 26, 'anchor', {
    color: P.gold,
    a: portalA,
    weight: 700,
  });
  safeText(g, '5 Rules', hubX, hubY + 18, 20, 'gloss', {
    color: P.gloss,
    a: portalA * 0.88,
  });

  // Bidirectional equivalence arcs from KKT hub to Primal w* and Dual (alpha*, beta*)
  const arcT = clamp(kktT * 0.45 + iffT * 0.55);
  g.bezier([hubX + 42, hubY - 36], [1480, 350], [1530, 305], [primalOrb[0] - 84, primalOrb[1]], P.cyan, {
    st: 2.8,
    a: portalA * mix(0.45, 0.98, iffT),
    t: arcT,
    arrow: true,
    glow: 8 * iffT,
    main: true,
  });
  g.bezier([hubX + 42, hubY + 36], [1480, 582], [1530, 627], [dualOrb[0] - 84, dualOrb[1]], P.purple, {
    st: 2.8,
    a: portalA * mix(0.45, 0.98, iffT),
    t: arcT,
    arrow: true,
    glow: 8 * iffT,
    main: true,
  });

  // Bidirectional equivalence symbol between primal and dual orbs at `iff`
  if (iffT > 0.01) {
    g.line([primalOrb[0], primalOrb[1] + 82, dualOrb[0], dualOrb[1] - 82], P.gold, 2.8, iffT * 0.92, true, true, false, 10);
    g.line([dualOrb[0], dualOrb[1] - 82, primalOrb[0], primalOrb[1] + 82], P.gold, 2.8, iffT * 0.92, true, false, false, 10);
    g.tex(`\\textcolor{${P.gold}}{\\Longleftrightarrow}`, 1518, hubY, 34, 'formula', {
      a: iffT,
      write: iffT,
      glow: 10,
    });
  }

  // Primal optimal orb
  drawGlowDot(g, primalOrb[0], primalOrb[1], 72, P.cyan, {
    a: portalA * 0.14,
    glow: 16,
    coreRatio: 0,
  });
  drawRing(g, primalOrb[0], primalOrb[1], 72, P.cyan, {
    st: 2.6,
    a: portalA * 0.92,
    glow: 8,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{w^*}`, primalOrb[0], primalOrb[1] - 12, 36, 'formula', {
    a: portalA,
    write: 1,
    glow: 4,
  });
  safeText(g, '原最优解', primalOrb[0], primalOrb[1] + 28, 20, 'gloss', {
    color: P.gloss,
    a: portalA * 0.9,
  });

  // Dual optimal orb
  drawGlowDot(g, dualOrb[0], dualOrb[1], 72, P.purple, {
    a: portalA * 0.14,
    glow: 16,
    coreRatio: 0,
  });
  drawRing(g, dualOrb[0], dualOrb[1], 72, P.purple, {
    st: 2.6,
    a: portalA * 0.92,
    glow: 8,
    main: true,
  });
  g.tex(`\\textcolor{${P.purple}}{\\alpha^*},\\,\\textcolor{${P.gold}}{\\beta^*}`, dualOrb[0], dualOrb[1] - 12, 32, 'formula', {
    a: portalA,
    write: 1,
    glow: 4,
  });
  safeText(g, '对偶最优解', dualOrb[0], dualOrb[1] + 28, 20, 'gloss', {
    color: P.gloss,
    a: portalA * 0.9,
  });

  drawBottomAnchors(g, [
    ['Stationarity', '梯度驻点', P.cyan, clamp(intro * 0.5 + c1T * 0.5)],
    ['Complementary Slackness', '互补松弛', P.gold, clamp(intro * 0.35 + c3T * 0.65)],
    ['Primal & Dual Feasibility', '原对偶可行', P.purple, clamp(intro * 0.35 + c4T * 0.65)],
  ]);
}

// ---------------------------------------------------------------------------
// Scene 52: l06_52_3d_saddle_point_locking (1754f)
// 3D Lagrangian Saddle Surface L(w, alpha) locking p* = d* at Golden Star (w*, alpha*)
// ---------------------------------------------------------------------------
function s52_3d_saddle_point_locking(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const primalT = on(b, 'primalSlice', 64);
  const dualT = on(b, 'focus', 64);
  const gapCloseT = on(b, 'gapClose', 110);
  const [eqWeakA, eqStrongA] = phaseSwap(on(b, 'lockStar', 56));
  const eqStrongW = on(b, 'lockStar', 44, 30);
  const eqLockGlow = on(b, 'equilibrium', 48);

  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.5, periodSec: 16});

  // Top unified LaTeX equation: weak duality gap -> zero-gap strong duality lock
  if (eqWeakA > 0.01) {
    g.tex(
      `\\textcolor{${P.purple}}{d^*} \\;\\le\\; \\mathcal{L}(w, \\alpha) \\;\\le\\; \\textcolor{${P.cyan}}{p^*}`,
      960,
      92,
      38,
      'formula',
      {a: intro * eqWeakA, write: 1, glow: 4},
    );
  }
  if (eqStrongA > 0.01) {
    const strongEq = `\\textcolor{${P.purple}}{d^*} \\;=\\; \\textcolor{${P.gold}}{\\mathcal{L}(w^*, \\alpha^*)} \\;=\\; \\textcolor{${P.cyan}}{p^*}`;
    g.tex(strongEq, 960, 92, 40, 'formula', {
      a: eqStrongA,
      write: eqStrongW,
      glow: 8 + eqLockGlow * 8,
    });
    drawTexFrame(g, strongEq, 960, 92, 40, 'center', P.gold, eqStrongA * eqLockGlow * 0.85, {
      padX: 22,
      padY: 11,
      st: 2.0,
      dashed: true,
      glow: 10,
    });
  }

  // Smooth orbiting 3D perspective camera
  const yaw = -0.58 + 0.16 * Math.sin((b.frame / 1400) * Math.PI * 2);
  const pitch = 0.40 + 0.03 * Math.cos((b.frame / 1200) * Math.PI * 2);
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 6.1,
    cx: 870,
    cy: 495,
    scale: 1040,
    target: [0, 1.1, 1.05],
  });

  // Ground grid in (w, alpha >= 0) plane
  drawGrid3D(g, cam, {
    xRange: [-1.7, 1.7],
    yRange: [0, 2.2],
    z: 0,
    stepX: 0.68,
    stepY: 0.55,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.24 * intro,
    borderAlpha: 0.62 * intro,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [-1.7, 1.7],
    yRange: [0, 2.2],
    zRange: [0, 2.35],
    origin: [-1.7, 0, 0],
    ticks: 4,
    color: P.gloss,
    a: 0.72 * intro,
    st: 2.0,
    main: true,
  });

  // 3D Axis labels
  const wEnd = cam.project([1.95, 0, 0]);
  const aEnd = cam.project([-1.7, 2.48, 0]);
  const zEnd = cam.project([-1.7, 0, 2.55]);
  if (wEnd.visible) {
    g.tex(`\\textcolor{${P.cyan}}{w}`, wEnd.x, wEnd.y, 28, 'formula', {a: intro * 0.95});
  }
  if (aEnd.visible) {
    g.tex(`\\textcolor{${P.purple}}{\\alpha \\ge 0}`, aEnd.x, aEnd.y, 26, 'formula', {a: intro * 0.95});
  }
  if (zEnd.visible) {
    g.tex(`\\mathcal{L}(w,\\alpha)`, zEnd.x - 16, zEnd.y - 6, 26, 'formula', {
      color: P.white,
      a: intro * 0.92,
      align: 'right',
    });
  }

  // Translucent 3D Lagrangian Saddle Surface with Lambertian shading
  drawSurface3D(
    g,
    cam,
    (w, al) => saddleZ(w, al),
    [-1.55, 1.55],
    [0.05, 2.15],
    {
      nu: 24,
      nv: 22,
      color: P.cyan,
      color2: P.purple,
      wireColor: P.lightCyan,
      wireSt: 0.65,
      a: 0.62 * intro,
      shadeStrength: 0.50,
      zClip: [0.08, 2.35],
      yMaxScreen: 840,
      main: true,
    },
  );

  // Primal convex valley slice along w (alpha = alpha*)
  const primalPts: Vec3[] = [];
  for (let i = 0; i <= 44; i++) {
    const w = mix(-1.55, 1.55, i / 44);
    primalPts.push([w, SADDLE_A_STAR, saddleZ(w, SADDLE_A_STAR) + 0.02]);
  }
  drawCurve3D(g, cam, primalPts, P.cyan, {
    st: 4.0,
    a: intro * mix(0.32, 0.98, primalT),
    glow: 10 * primalT,
    main: true,
  });

  // Dual concave arch slice along alpha >= 0 (w = w*)
  const dualPts: Vec3[] = [];
  for (let j = 0; j <= 44; j++) {
    const al = mix(0.05, 2.15, j / 44);
    dualPts.push([SADDLE_W_STAR, al, saddleZ(SADDLE_W_STAR, al) + 0.02]);
  }
  drawCurve3D(g, cam, dualPts, P.purple, {
    st: 4.0,
    a: intro * mix(0.32, 0.98, dualT),
    glow: 10 * dualT,
    main: true,
  });

  // Animated gliding beads along primal valley & dual arch, plus collapsing gap between p* and d*
  const wBead = mix(-1.25, SADDLE_W_STAR, primalT);
  const aBead = mix(0.18, SADDLE_A_STAR, dualT);
  const gapHalf = mix(0.46, 0, gapCloseT);

  // Upper primal orb p*
  const pOrbPos: Vec3 = [wBead, SADDLE_A_STAR, saddleZ(wBead, SADDLE_A_STAR) + gapHalf];
  // Lower dual orb d*
  const dOrbPos: Vec3 = [SADDLE_W_STAR, aBead, saddleZ(SADDLE_W_STAR, aBead) - gapHalf];
  const saddlePos: Vec3 = [SADDLE_W_STAR, SADDLE_A_STAR, SADDLE_Z_STAR];

  const pProj = cam.project(pOrbPos);
  const dProj = cam.project(dOrbPos);
  const sProj = cam.project(saddlePos);
  const baseProj = cam.project([SADDLE_W_STAR, SADDLE_A_STAR, 0]);

  // Subtle vertical plumb line from floor to saddle center
  if (sProj.visible && baseProj.visible) {
    g.line([baseProj.x, baseProj.y, sProj.x, sProj.y], P.gold, 1.8, intro * 0.45, false, false, true);
    drawGlowDot(g, baseProj.x, baseProj.y, 5, P.gold, {a: intro * 0.65, glow: 6, coreRatio: 0});
  }

  // Vertical duality gap bridge between p* and d* (shrinks to 0 as gapCloseT -> 1)
  const gapVisible = intro * primalT * dualT * (1 - gapCloseT * 0.95);
  if (pProj.visible && dProj.visible && gapVisible > 0.01) {
    g.line([pProj.x, pProj.y, dProj.x, dProj.y], P.gold, 2.6, gapVisible * 0.9, false, false, true, 8);
  }

  // Smooth crossfade from two separate orbs (p*, d*) into fused Golden Star (w*, alpha*)
  const [orbsA, starA] = crossfade(on(b, 'lockStar', 52));

  if (pProj.visible && orbsA > 0.01) {
    drawGlowDot(g, pProj.x, pProj.y, 11, P.cyan, {a: intro * orbsA, glow: 14});
    g.tex(`\\textcolor{${P.cyan}}{p^*}`, pProj.x + 18, pProj.y - 18, 28, 'formula', {
      a: intro * orbsA * clamp(0.35 + primalT * 0.65),
      align: 'left',
    });
  }
  if (dProj.visible && orbsA > 0.01) {
    drawGlowDot(g, dProj.x, dProj.y, 11, P.purple, {a: intro * orbsA, glow: 14});
    g.tex(`\\textcolor{${P.purple}}{d^*}`, dProj.x - 24, dProj.y - 12, 28, 'formula', {
      a: intro * orbsA * clamp(0.35 + dualT * 0.65),
      align: 'right',
    });
  }

  // Horizontal tangent vectors along both slices at the Golden Saddle Star!
  if (sProj.visible && starA > 0.01) {
    const twL = cam.project([SADDLE_W_STAR - 0.72, SADDLE_A_STAR, SADDLE_Z_STAR]);
    const twR = cam.project([SADDLE_W_STAR + 0.72, SADDLE_A_STAR, SADDLE_Z_STAR]);
    const taL = cam.project([SADDLE_W_STAR, SADDLE_A_STAR - 0.72, SADDLE_Z_STAR]);
    const taR = cam.project([SADDLE_W_STAR, SADDLE_A_STAR + 0.72, SADDLE_Z_STAR]);
    if (twL.visible && twR.visible) {
      g.line([twL.x, twL.y, twR.x, twR.y], P.gold, 2.8, starA * 0.92, false, false, false, 10);
    }
    if (taL.visible && taR.visible) {
      g.line([taL.x, taL.y, taR.x, taR.y], P.gold, 2.8, starA * 0.92, false, false, false, 10);
    }
    const pulse = 1 + 0.08 * Math.sin(b.frame * 0.09);
    drawRing(g, sProj.x, sProj.y, 26 * pulse, P.gold, {st: 2.4, a: starA * 0.85, glow: 14});
    drawGlowDot(g, sProj.x, sProj.y, 13, P.gold, {a: starA, glow: 20, coreRatio: 0.45});
    g.tex(`\\textcolor{${P.gold}}{(w^*,\\,\\alpha^*)}`, sProj.x + 28, sProj.y - 44, 30, 'formula', {
      a: starA,
      align: 'left',
      glow: 8,
    });
  }

  // Right-side minimalist vertical Duality Gap meter (borderless Cinema v3 instrument)
  const gx = 1615;
  const gTop = 250;
  const gBot = 675;
  const midY = (gTop + gBot) * 0.5;
  const halfSpan = mix(155, 0, gapCloseT);
  const pMeterY = midY - halfSpan;
  const dMeterY = midY + halfSpan;

  safeText(g, 'Duality Gap', gx, 198, 22, 'anchor', {color: P.white, a: intro * 0.92});
  safeText(g, '对偶间隙', gx, 226, 20, 'gloss', {color: P.gloss, a: intro * 0.85});

  g.line([gx, gTop, gx, gBot], P.axis, 2.0, intro * 0.55, false, true);
  // Collapsing vertical gradient gap ribbon
  if (halfSpan > 1.5) {
    g.gradRect([gx - 10, pMeterY, 20, halfSpan * 2], P.cyan, P.purple, {
      dir: 'y',
      line: P.gold,
      st: 1.4,
      a: intro * 0.62,
      glow: 6,
      main: true,
    });
  }
  drawGlowDot(g, gx, pMeterY, 9, P.cyan, {a: intro * orbsA, glow: 10});
  drawGlowDot(g, gx, dMeterY, 9, P.purple, {a: intro * orbsA, glow: 10});
  g.tex(`\\textcolor{${P.cyan}}{p^*}`, gx + 28, pMeterY, 26, 'formula', {
    a: intro * orbsA,
    align: 'left',
  });
  g.tex(`\\textcolor{${P.purple}}{d^*}`, gx + 28, dMeterY, 26, 'formula', {
    a: intro * orbsA,
    align: 'left',
  });

  if (starA > 0.01) {
    drawRing(g, gx, midY, 20, P.gold, {st: 2.6, a: starA, glow: 12});
    drawGlowDot(g, gx, midY, 9, P.gold, {a: starA, glow: 14});
    g.tex(`\\textcolor{${P.gold}}{p^* - d^* = 0}`, gx, gBot + 42, 26, 'formula', {
      a: starA,
      align: 'center',
      glow: 6,
    });
  } else {
    g.tex(`p^* - d^* \\ge 0`, gx, gBot + 42, 26, 'formula', {
      color: P.gloss,
      a: intro * orbsA * 0.88,
      align: 'center',
    });
  }

  // Stationarity gradient hints on the right below meter
  g.tex(`\\nabla_w \\mathcal{L} = 0`, 1615, 760, 22, 'formula', {
    color: P.cyan,
    a: intro * primalT * 0.85,
  });

  drawBottomAnchors(g, [
    ['Zero Duality Gap', '零对偶间隙', P.gold, clamp(intro * 0.4 + gapCloseT * 0.6)],
    ['Saddle Point', '金色鞍点', P.cyan, clamp(intro * 0.4 + starA * 0.6)],
    ['Minimax Equilibrium', '极小极大均衡', P.purple, clamp(intro * 0.4 + eqLockGlow * 0.6)],
  ]);
}

// ---------------------------------------------------------------------------
// Scene 53: l06_53_complementary_slackness_spotlight (1789f)
// Eq. (6.5) alpha_i* g_i(w*) = 0 Spotlight & Kinetic Seesaw Balance
// ---------------------------------------------------------------------------
function s53_complementary_slackness_spotlight(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const eq65T = on(b, 'eq65', 44);
  const formulaT = on(b, 'formula', 48);
  const arithT = on(b, 'focus', 48);
  const eitherT = on(b, 'eitherOr', 44);
  const caseAT = on(b, 'caseA', 52);
  const caseBT = on(b, 'caseB', 52);

  breatheCam(g, b, {ampScale: 0.004, ampY: 1.6, periodSec: 15});

  // Ghosted sibling KKT conditions softly fading out as Eq. (6.5) claims center spotlight
  const ghostA = intro * (1 - eq65T) * 0.24;
  if (ghostA > 0.005) {
    g.tex(`\\frac{\\partial \\mathcal{L}}{\\partial w_i} = 0`, 360, 128, 24, 'formula', {color: P.gloss, a: ghostA});
    g.tex(`\\frac{\\partial \\mathcal{L}}{\\partial \\beta_i} = 0`, 1560, 128, 24, 'formula', {color: P.gloss, a: ghostA});
    g.tex(`g_i(w^*) \\le 0`, 360, 210, 24, 'formula', {color: P.gloss, a: ghostA});
    g.tex(`\\alpha_i^* \\ge 0`, 1560, 210, 24, 'formula', {color: P.gloss, a: ghostA});
  }

  // Hero spotlight equation Eq. (6.5)
  const hero = {latex: `\\textcolor{${P.purple}}{\\alpha_i^*} \\cdot \\textcolor{${P.cyan}}{g_i(w^*)} \\;=\\; \\textcolor{${P.gold}}{0}`};
  const heroY = 152;
  g.tex(hero.latex, 960, heroY, 54, 'formula', {
    a: intro,
    write: 1,
    glow: 6 + eq65T * 10,
  });
  drawTexFrame(g, hero.latex, 960, heroY, 54, 'center', P.gold, intro * clamp(0.35 + eq65T * 0.65), {
    padX: 30,
    padY: 16,
    st: 2.4,
    dashed: true,
    glow: 12,
    main: true,
  });
  safeText(g, 'Eq. (6.5) · KKT Dual Complementary Slackness', 960, 72, 23, 'anchor', {
    color: P.gold,
    a: intro * clamp(0.45 + eq65T * 0.55),
  });

  // Arithmetic zero-product rule emerging below the hero formula
  const arithEq = `a \\cdot b = 0 \\;\\;\\Longrightarrow\\;\\; \\textcolor{${P.purple}}{a = 0} \\;\\;\\text{or}\\;\\; \\textcolor{${P.cyan}}{b = 0}`;
  if (arithT > 0.005) {
    g.bezier([855, 206], [855, 250], [890, 265], [912, 286], P.purple, {
      st: 2.2,
      a: arithT * 0.8,
      t: arithT,
      arrow: true,
      glow: 6,
    });
    g.bezier([1022, 206], [1022, 250], [990, 265], [972, 286], P.cyan, {
      st: 2.2,
      a: arithT * 0.8,
      t: arithT,
      arrow: true,
      glow: 6,
    });
    g.tex(arithEq, 960, 316, 31, 'formula', {
      color: P.white,
      a: arithT,
      write: arithT,
    });
  }

  // Kinetic 3B1B Seesaw Balance Beam (y = 390..780, main: true)
  const pivotX = 960;
  const pivotY = 635;
  const beamHalf = 470;
  // Smooth continuous tilt: 0 -> -0.16 rad (Case A left) -> +0.16 rad (Case B right)
  const tilt = -0.16 * caseAT + 0.32 * caseBT;
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);
  const leftTip: Point = [pivotX - beamHalf * cosT, pivotY - beamHalf * sinT];
  const rightTip: Point = [pivotX + beamHalf * cosT, pivotY + beamHalf * sinT];

  // Fulcrum base & luminous golden triangle
  const beamVis = clamp(intro * 0.45 + formulaT * 0.35 + eitherT * 0.20);
  g.poly(
    [
      [pivotX, pivotY + 4],
      [pivotX - 46, pivotY + 82],
      [pivotX + 46, pivotY + 82],
    ],
    {
      fill: P.gold,
      fill2: P.bg,
      line: P.gold,
      st: 2.4,
      a: beamVis * 0.88,
      fillAlpha: 0.22,
      glow: 8,
      main: true,
    },
  );
  g.line([pivotX - 88, pivotY + 84, pivotX + 88, pivotY + 84], P.axis, 2.4, beamVis * 0.75, false, true);

  // Pivoting balance beam
  g.line([leftTip[0], leftTip[1], rightTip[0], rightTip[1]], P.white, 4.2, beamVis * 0.94, false, true, false, 6);
  drawGlowDot(g, pivotX, pivotY, 9, P.gold, {a: beamVis, glow: 12});

  // Left Pan: Case 1 — Inactive / Slack (alpha_i* = 0, g_i(w*) < 0)
  const leftActive = clamp(caseAT * (1 - caseBT * 0.48));
  const leftA = clamp(beamVis * 0.45 + leftActive * 0.55);
  const lx = leftTip[0];
  const ly = leftTip[1];
  const panLift = 42;
  // Pan platform arc & vertical suspension stem (clean daylight above tilted beam)
  g.line([lx, ly, lx, ly - panLift], P.cyan, 2.6, leftA, false, true);
  g.line([lx - 155, ly - panLift, lx + 155, ly - panLift], P.cyan, 3.2, leftA, false, true, false, 8 * leftActive);
  // Subtle glow aura under left state
  if (leftActive > 0.02) {
    g.gradRect([lx - 150, ly - panLift - 152, 300, 148], P.cyan, P.bg, {
      dir: 'y',
      line: P.bg,
      st: 0,
      a: leftActive * 0.14,
      main: false,
    });
  }
  g.tex(`\\textcolor{${P.purple}}{\\alpha_i^* = 0}`, lx, ly - panLift - 116, 34, 'formula', {
    a: leftA,
    write: 1,
    glow: 6 * leftActive,
  });
  g.tex(`\\textcolor{${P.cyan}}{g_i(w^*) < 0}`, lx, ly - panLift - 66, 28, 'formula', {
    a: leftA * 0.92,
    write: 1,
  });
  // Mini geometric diagram on left pan: boundary line + dot safely detached (slack gap)
  g.line([lx - 86, ly - panLift - 22, lx + 86, ly - panLift - 22], P.axis, 2.0, leftA * 0.8, false, false, true);
  drawGlowDot(g, lx + 10, ly - panLift - 38, 6.5, P.cyan, {a: leftA, glow: 6 * leftActive});
  safeText(g, 'Inactive · 乘子归零', lx, ly + 40, 22, 'anchor', {
    color: P.cyan,
    a: leftA,
  });

  // Right Pan: Case 2 — Active / Tight (alpha_i* > 0, g_i(w*) = 0)
  const rightActive = caseBT;
  const rightA = clamp(beamVis * 0.45 + rightActive * 0.55);
  const rx = rightTip[0];
  const ry = rightTip[1];
  g.line([rx, ry, rx, ry - panLift], P.gold, 2.6, rightA, false, true);
  g.line([rx - 155, ry - panLift, rx + 155, ry - panLift], P.gold, 3.2, rightA, false, true, false, 10 * rightActive);
  if (rightActive > 0.02) {
    g.gradRect([rx - 150, ry - panLift - 152, 300, 148], P.gold, P.bg, {
      dir: 'y',
      line: P.bg,
      st: 0,
      a: rightActive * 0.16,
      main: false,
    });
  }
  g.tex(`\\textcolor{${P.gold}}{g_i(w^*) = 0}`, rx, ry - panLift - 116, 34, 'formula', {
    a: rightA,
    write: 1,
    glow: 8 * rightActive,
  });
  g.tex(`\\textcolor{${P.purple}}{\\alpha_i^* > 0}`, rx, ry - panLift - 66, 28, 'formula', {
    a: rightA * 0.92,
    write: 1,
  });
  // Mini geometric diagram on right pan: glowing boundary line with dot locked dead-on it!
  g.line([rx - 86, ry - panLift - 26, rx + 86, ry - panLift - 26], P.gold, 2.6, rightA * 0.95, false, false, false, 8 * rightActive);
  drawRing(g, rx, ry - panLift - 26, 11, P.gold, {st: 2.2, a: rightA, glow: 8 * rightActive});
  drawGlowDot(g, rx, ry - panLift - 26, 5.5, P.white, {a: rightA, glow: 6});
  safeText(g, 'Active · 边界紧绷激活', rx, ry + 40, 22, 'anchor', {
    color: P.gold,
    a: rightA,
  });

  drawBottomAnchors(g, [
    ['Complementary Slackness', '对偶互补松弛', P.gold, intro],
    ['Inactive Constraint', '乘子归零', P.cyan, clamp(intro * 0.35 + caseAT * 0.65)],
    ['Active Boundary', '边界激活', P.purple, clamp(intro * 0.35 + caseBT * 0.65)],
  ]);
}

// ---------------------------------------------------------------------------
// Scene 54: l06_54_complementary_slackness_question (1807f + 180f hold, kind="question")
// CRITICAL: Keep (960, 831) r~65px halo 100% SPOTLESS EMPTY for the 3.0s gold countdown ring!
// All artwork strictly ends <= y=755.
// ---------------------------------------------------------------------------
function s54_complementary_slackness_question(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const eq1T = on(b, 'constraintEq', 46);
  const spotT = on(b, 'focus', 48);
  const gt1T = on(b, 'strictGt1', 46);
  const lt0T = on(b, 'strictLt0', 46);
  const pauseT = on(b, 'pausePrompt', 48);

  breatheCam(g, b, {ampScale: 0.003, ampY: 1.4, periodSec: 16, pivot: [960, 410]});

  // Top floating bilingual anchor
  bilingualAnchor(g, 'Complementary Slackness in SVM', '间隔街道里的互补松弛', 560, 68, intro, {
    size: 26,
    enColor: P.white,
    zhColor: P.cyan,
  });
  safeText(g, 'Pause & Think · 思考题', 1790, 68, 22, 'anchor', {
    color: P.gold,
    a: intro * clamp(0.45 + pauseT * 0.55),
    align: 'right',
  });

  // Left Hero 2D SVM Margin Street (strictly inside y = 128..725 so y >= 760 is spotless!)
  const ax = createAxes2D({
    x0: 140,
    y0: 710,
    x1: 990,
    y1: 140,
    xRange: [-1.0, 3.4],
    yRange: [-0.8, 3.2],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.9,
    xTicks: [0, 1, 2, 3],
    yTicks: [0, 1, 2, 3],
    gridAlpha: 0.12,
    main: true,
  });
  g.tex('x_1', ax.x1 + 36, ax.y0 + 2, 24, 'formula', {color: P.gloss, a: intro * 0.9});
  g.tex('x_2', ax.x0 - 6, ax.y1 - 30, 24, 'formula', {color: P.gloss, a: intro * 0.9});

  drawSvmStreet2D(g, ax, {a: intro});

  // Clean rail equation labels positioned in open corners of the 2D stage
  g.tex(`w^{*T}x + b^* = +1`, ax.px(0.30), ax.py(3.04), 22, 'formula', {
    color: P.cyan,
    a: intro * 0.92,
    align: 'left',
  });
  g.tex(`w^{*T}x + b^* = 0`, ax.px(2.42), ax.py(-0.22), 22, 'formula', {
    color: P.gold,
    a: intro * 0.96,
    align: 'left',
  });
  g.tex(`w^{*T}x + b^* = -1`, ax.px(-0.85), ax.py(1.98), 22, 'formula', {
    color: P.coral,
    a: intro * 0.90,
    align: 'left',
  });

  // Plot all SVM training points
  for (const pt of SVM_POINTS_2D) {
    const sx = ax.px(pt.x);
    const sy = ax.py(pt.y);
    const dimOther = pt.spotlight ? 1 : mix(0.88, 0.42, spotT);
    if (pt.label === 1) {
      drawGlowDot(g, sx, sy, pt.spotlight ? 10 : 7.5, P.cyan, {
        a: intro * dimOther,
        glow: pt.spotlight ? 12 + spotT * 10 : 5,
      });
    } else {
      drawCross(g, sx, sy, 8, P.coral, {
        st: 2.8,
        a: intro * dimOther,
        glow: 5,
      });
    }
  }

  // Spotlight deep-interior positive point x^(i) = (2.75, 2.45)
  const spotPt = SVM_POINTS_2D.find(p => p.spotlight)!;
  const spx = ax.px(spotPt.x);
  const spy = ax.py(spotPt.y);
  // Perpendicular foot onto the +1 rail (x1 + x2 = 3): shift = (x1 + x2 - 3) / 2
  const excess = (spotPt.x + spotPt.y - 3) / 2;
  const footX = ax.px(spotPt.x - excess);
  const footY = ax.py(spotPt.y - excess);

  if (spotT > 0.01) {
    const pulse = 1 + 0.14 * Math.sin(b.frame * 0.11);
    drawRing(g, spx, spy, 18 * pulse, P.gold, {st: 2.6, a: spotT * 0.95, glow: 12});
    drawRing(g, spx, spy, 28 * pulse, P.cyan, {st: 1.6, a: spotT * 0.55, glow: 6});
    // Perpendicular excess clearance line to +1 rail
    g.line([spx, spy, mix(spx, footX, spotT), mix(spy, footY, spotT)], P.gold, 2.4, spotT * 0.9, false, false, true, 6);
    g.tex(`\\textcolor{${P.gold}}{x^{(i)}}`, spx + 24, spy - 24, 28, 'formula', {
      a: spotT,
      align: 'left',
      glow: 6,
    });
    safeText(g, '远离边界', spx + 24, spy + 6, 20, 'gloss', {
      color: P.cyan,
      a: spotT * 0.92,
      align: 'left',
    });
  }

  // Right Reasoning Column (x = 1090..1830, y = 160..735 — strictly above y = 760!)
  const rx = 1465;

  // Step 1: SVM inequality constraint in standard form g_i <= 0
  if (eq1T > 0.005) {
    safeText(g, 'SVM 样本约束 · Sample Constraint', rx, 160, 21, 'anchor', {
      color: P.gloss,
      a: eq1T * 0.9,
    });
    g.tex(`g_i(w,b) = 1 - y^{(i)}(w^T x^{(i)} + b) \\le 0`, rx, 212, 30, 'formula', {
      color: P.white,
      a: eq1T,
      write: eq1T,
    });
  }

  // Step 2: Deep interior sample has strict inequality > 1
  if (gt1T > 0.005) {
    g.line([rx, 248, rx, 288], P.cyan, 2.2, gt1T * 0.85, true, true);
    g.tex(`y^{(i)}\\big(w^{*T} x^{(i)} + b^*\\big) \\;>\\; \\textcolor{${P.cyan}}{1}`, rx, 334, 32, 'formula', {
      color: P.white,
      a: gt1T,
      write: gt1T,
      glow: 4,
    });
  }

  // Step 3: Implies g_i(w*, b*) < 0 (strictly negative, non-zero!)
  if (lt0T > 0.005) {
    g.line([rx, 374, rx, 418], P.cyan, 2.4, lt0T * 0.9, true, true);
    g.tex(`\\textcolor{${P.cyan}}{g_i(w^*, b^*) < 0}\\quad (\\neq 0)`, rx, 464, 34, 'formula', {
      color: P.white,
      a: lt0T,
      write: lt0T,
      glow: 6,
    });
  }

  // Step 4: Mystery complementary slackness box [ ? ] * g_i(w*, b*) = 0
  if (pauseT > 0.005) {
    g.line([rx, 506, rx, 550], P.gold, 2.6, pauseT * 0.95, true, true, false, 6);

    // Glowing hollow golden square (NOT \boxed!) on the left of * g_i(w*, b*) = 0
    const boxX = 1236;
    const boxY = 576;
    const boxSize = 56;
    g.rect([boxX, boxY, boxSize, boxSize], P.gold, 3.0, pauseT, true, false, 12);
    g.text('?', boxX + boxSize * 0.5, boxY + boxSize * 0.5, 36, 'question', {
      color: P.gold,
      a: pauseT,
      weight: 700,
    });
    g.tex(`\\cdot\\; \\textcolor{${P.cyan}}{g_i(w^*, b^*)} \\;=\\; 0`, boxX + boxSize + 18, boxY + boxSize * 0.5, 34, 'formula', {
      color: P.white,
      a: pauseT,
      align: 'left',
      write: pauseT,
    });

    // Clear question prompt safely at y = 696 (well above y = 766 countdown halo!)
    g.tex(`\\textcolor{${P.gold}}{\\alpha_i^* \\;=\\; ?}`, rx, 696, 40, 'formula', {
      a: pauseT,
      write: pauseT,
      glow: 10,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 55: l06_55_only_boundary_points_survive (1871f)
// Answer alpha_i* = 0 + Contrapositive alpha_i* > 0 => g_i = 0 => on ±1 rails
// ---------------------------------------------------------------------------
function s55_only_boundary_points_survive(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const ansT = on(b, 'answerZero', 44);
  const sinceT = on(b, 'sinceNeg', 46);
  const revT = on(b, 'focus', 48);
  const posAlphaT = on(b, 'posAlpha', 48);
  const forcesZeroT = on(b, 'forcesZero', 48);
  const exactOneT = on(b, 'exactOne', 50);
  const sweepT = on(b, 'railSweep', 120);

  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.5, periodSec: 15});

  bilingualAnchor(g, 'Only Boundary Points Survive', '唯独边界样本保有正乘子', 560, 68, intro, {
    size: 27,
    enColor: P.white,
    zhColor: P.gold,
  });

  // Left 2D Margin Street (seamless continuity from Scene 54)
  const ax = createAxes2D({
    x0: 136,
    y0: 760,
    x1: 990,
    y1: 140,
    xRange: [-1.0, 3.4],
    yRange: [-0.8, 3.2],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.9,
    xTicks: [0, 1, 2, 3],
    yTicks: [0, 1, 2, 3],
    gridAlpha: 0.12,
    main: true,
  });
  g.tex('x_1', ax.x1 + 36, ax.y0 + 2, 24, 'formula', {color: P.gloss, a: intro * 0.9});
  g.tex('x_2', ax.x0 - 6, ax.y1 - 30, 24, 'formula', {color: P.gloss, a: intro * 0.9});

  drawSvmStreet2D(g, ax, {
    a: intro,
    railAlpha: mix(0.75, 1.0, exactOneT),
    railGlow: 6 + sweepT * 10,
  });

  // Golden beam sweeping continuously along both +1 and -1 guardrails
  const posRail = clipSumLine(ax, 3);
  const negRail = clipSumLine(ax, 1);
  if (sweepT > 0.01 && posRail && negRail) {
    const drawSweep = (rail: [Point, Point], prog: number) => {
      const headX = mix(rail[0][0], rail[1][0], prog);
      const headY = mix(rail[0][1], rail[1][1], prog);
      const tailP = Math.max(0, prog - 0.32);
      const tailX = mix(rail[0][0], rail[1][0], tailP);
      const tailY = mix(rail[0][1], rail[1][1], tailP);
      g.line([tailX, tailY, headX, headY], P.gold, 5.2, intro * (1 - prog * 0.35), false, false, false, 16);
      drawGlowDot(g, headX, headY, 8, P.gold, {a: intro * (1 - prog * 0.8), glow: 16});
    };
    drawSweep(posRail, sweepT);
    drawSweep(negRail, sweepT);
  }

  // Paint points: interior points dim to 0.22; the 3 boundary SVs ignite in radiant gold!
  for (const pt of SVM_POINTS_2D) {
    const sx = ax.px(pt.x);
    const sy = ax.py(pt.y);
    if (pt.sv) {
      const svGlowT = clamp(exactOneT * 0.45 + sweepT * 0.55);
      if (pt.label === 1) {
        drawGlowDot(g, sx, sy, mix(8, 10.5, svGlowT), P.cyan, {a: intro, glow: 8 + svGlowT * 12});
      } else {
        drawCross(g, sx, sy, mix(8.5, 10.5, svGlowT), P.coral, {st: 3.2, a: intro, glow: 8 + svGlowT * 12});
      }
      if (svGlowT > 0.01) {
        drawRing(g, sx, sy, 18, P.gold, {st: 2.8, a: svGlowT, glow: 14, main: true});
        drawRing(g, sx, sy, 26, P.gold, {st: 1.4, a: svGlowT * 0.45, glow: 6});
      }
    } else {
      const dimA = intro * mix(0.82, 0.20, sinceT);
      if (pt.label === 1) {
        drawGlowDot(g, sx, sy, 7, P.cyan, {a: dimA, glow: 2});
      } else {
        drawCross(g, sx, sy, 7, P.coral, {st: 2.2, a: dimA, glow: 0});
      }
      if (pt.spotlight) {
        // Show resolved alpha_i* = 0 near the deep-interior point
        g.tex(`\\alpha_i^* = 0`, sx + 18, sy - 22, 23, 'formula', {
          color: P.gloss,
          a: ansT * mix(0.95, 0.55, revT),
          align: 'left',
        });
      }
    }
  }

  // Highlighted boundary label on the street at late stage (clean open space off the rails)
  if (exactOneT > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\alpha_i^* > 0}`, ax.px(1.0) + 32, ax.py(2.0) - 24, 24, 'formula', {
      a: exactOneT,
      align: 'left',
      glow: 6,
    });
    g.tex(`\\textcolor{${P.gold}}{\\alpha_i^* > 0}`, ax.px(0.5) - 28, ax.py(0.5) + 36, 24, 'formula', {
      a: exactOneT,
      align: 'right',
      glow: 6,
    });
  }

  // Right Deduction Stage (x = 1070..1845)
  const rx = 1460;

  // Phase 1: Resolved answer alpha_i* = 0 (softens slightly once Phase 2 contrapositive leads)
  const p1A = intro * mix(1.0, 0.52, revT);
  safeText(g, 'Interior Sample · 远离边界样本', rx, 162, 21, 'anchor', {
    color: P.cyan,
    a: p1A * 0.9,
  });
  // Resolved golden 0 box replacing the "?" from Scene 54
  const boxX = 1240;
  const boxY = 194;
  const boxSize = 54;
  g.rect([boxX, boxY, boxSize, boxSize], P.gold, 2.8, p1A, true, false, 10 * ansT);
  const [qOut, zIn] = crossfade(ansT);
  if (qOut > 0.01) {
    g.text('?', boxX + boxSize * 0.5, boxY + boxSize * 0.5, 34, 'question', {color: P.gold, a: p1A * qOut, weight: 700});
  }
  if (zIn > 0.01) {
    g.text('0', boxX + boxSize * 0.5, boxY + boxSize * 0.5, 36, 'number', {color: P.gold, a: p1A * zIn, weight: 700});
  }
  g.tex(`\\cdot\\; \\textcolor{${P.cyan}}{g_i(w^*, b^*)} = 0`, boxX + boxSize + 18, boxY + boxSize * 0.5, 32, 'formula', {
    color: P.white,
    a: p1A,
    align: 'left',
  });
  if (sinceT > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{g_i < 0} \\;\\;\\Longrightarrow\\;\\; \\textcolor{${P.gold}}{\\alpha_i^* = 0}`, rx, 300, 34, 'formula', {
      a: sinceT * p1A,
      write: sinceT,
      glow: 4,
    });
  }

  // Curved golden contrapositive flip ribbon connecting Phase 1 to Phase 2
  if (revT > 0.01) {
    g.line([1120, 362, 1800, 362], P.axis, 1.4, revT * 0.55, false, true, true);
    bilingualAnchor(g, 'Contrapositive Logic', '逆否命题洞察', rx, 404, revT, {
      size: 24,
      enColor: P.gold,
      zhColor: P.white,
    });
  }

  // Phase 2: Contrapositive Chain: alpha_i* > 0 => g_i = 0 => y^(i)(w*^T x^(i) + b*) = 1
  if (posAlphaT > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\alpha_i^* > 0}`, rx, 476, 38, 'formula', {
      a: posAlphaT,
      write: posAlphaT,
      glow: 8,
    });
  }
  if (forcesZeroT > 0.005) {
    g.line([rx, 514, rx, 558], P.gold, 2.6, forcesZeroT * 0.92, true, true, false, 6);
    g.tex(`\\textcolor{${P.cyan}}{g_i(w^*, b^*) = 0}`, rx, 598, 36, 'formula', {
      a: forcesZeroT,
      write: forcesZeroT,
      glow: 6,
    });
  }
  if (exactOneT > 0.005) {
    g.line([rx, 636, rx, 680], P.green, 2.6, exactOneT * 0.92, true, true, false, 6);
    const marginOneEq = `\\textcolor{${P.green}}{y^{(i)}\\big(w^{*T} x^{(i)} + b^*\\big) = 1}`;
    g.tex(marginOneEq, rx, 728, 34, 'formula', {
      a: exactOneT,
      write: exactOneT,
      glow: 8,
    });
    drawTexFrame(g, marginOneEq, rx, 728, 34, 'center', P.gold, exactOneT * clamp(0.4 + sweepT * 0.6), {
      padX: 18,
      padY: 11,
      st: 2.2,
      dashed: true,
      glow: 10,
      main: true,
    });
  }

  drawBottomAnchors(g, [
    ['Interior → α = 0', '远点乘子为零', P.cyan, clamp(intro * 0.4 + ansT * 0.6)],
    ['Positive α ⇒ Margin = 1', '正乘子必踩线', P.gold, clamp(intro * 0.35 + posAlphaT * 0.65)],
    ['On the Guardrails', '护栏锁定', P.green, clamp(intro * 0.35 + exactOneT * 0.65)],
  ]);
}

// ---------------------------------------------------------------------------
// Scene 56: l06_56_support_vectors_revealed (1947f)
// Cinema v3 3D Showpiece: 3D Margin Street + Deleting 99% Non-SVs Leaves Hyperplane Unchanged!
// ---------------------------------------------------------------------------
function s56_support_vectors_revealed(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const dimT = on(b, 'dimCrowd', 56);
  const svT = on(b, 'focus', 52);
  const titleT = on(b, 'svTitle', 48);
  const delT = on(b, 'deleteTest', 88);
  const stillT = on(b, 'planeStill', 52);

  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.5, periodSec: 16});

  // Top floating bilingual title + exact support vector criterion
  bilingualAnchor(g, 'Support Vectors', '支持向量', 960, 72, clamp(intro * 0.35 + titleT * 0.65), {
    size: 32,
    enColor: P.gold,
    zhColor: P.white,
    weight: 700,
  });
  if (svT > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{\\alpha_i^* > 0} \\;\\;\\Longleftrightarrow\\;\\; y^{(i)}\\big(w^{*T} x^{(i)} + b^*\\big) = \\textcolor{${P.cyan}}{1}`,
      960,
      128,
      30,
      'formula',
      {a: svT, write: svT, glow: 6},
    );
  }

  // Grand sweeping 3D camera orbiting the 3D Margin Street
  const yaw = -0.34 + 0.14 * Math.sin((b.frame / 1600) * Math.PI * 2);
  const pitch = 0.34 + 0.03 * Math.cos((b.frame / 1400) * Math.PI * 2);
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 6.1,
    cx: 960,
    cy: 424,
    scale: 1030,
    target: [0, 0, 0.78],
  });

  // 3D Floor Grid
  drawGrid3D(g, cam, {
    xRange: [-2.85, 2.85],
    yRange: [-1.20, 1.20],
    z: 0,
    stepX: 0.7125,
    stepY: 0.60,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.24 * intro,
    borderAlpha: 0.64 * intro,
    main: true,
  });

  // Three parallel translucent 3D planes (Coral -1, Gold 0 hyperplane, Cyan +1) sorted together!
  drawSurfaces3D(g, cam, [
    {
      fn: (u, v): Vec3 => [-0.78, u, v],
      uRange: [-1.35, 1.35],
      vRange: [0.05, 1.88],
      opts: {
        nu: 8,
        nv: 8,
        color: P.coral,
        wireColor: P.coral,
        wireSt: 0.6,
        a: intro * 0.22,
        shadeStrength: 0.35,
        yMaxScreen: 855,
        main: true,
      },
    },
    {
      fn: (u, v): Vec3 => [0, u, v],
      uRange: [-1.38, 1.38],
      vRange: [0.02, 1.96],
      opts: {
        nu: 10,
        nv: 10,
        color: P.gold,
        color2: P.yellow,
        wireColor: P.gold,
        wireSt: 0.8,
        a: intro * mix(0.36, 0.48, stillT),
        shadeStrength: 0.40,
        yMaxScreen: 855,
        main: true,
      },
    },
    {
      fn: (u, v): Vec3 => [0.78, u, v],
      uRange: [-1.35, 1.35],
      vRange: [0.05, 1.88],
      opts: {
        nu: 8,
        nv: 8,
        color: P.cyan,
        wireColor: P.lightCyan,
        wireSt: 0.6,
        a: intro * 0.22,
        shadeStrength: 0.35,
        yMaxScreen: 855,
        main: true,
      },
    },
  ]);

  // Crisp glowing top edge rails on the three 3D planes
  drawCurve3D(g, cam, [[-0.78, -1.35, 1.88], [-0.78, 1.35, 1.88]], P.coral, {
    st: 2.2,
    a: intro * 0.85,
    dashed: true,
    glow: 6,
  });
  drawCurve3D(g, cam, [[0, -1.38, 1.96], [0, 1.38, 1.96]], P.gold, {
    st: 3.4,
    a: intro,
    glow: 10 + stillT * 8,
  });
  drawCurve3D(g, cam, [[0.78, -1.35, 1.88], [0.78, 1.35, 1.88]], P.cyan, {
    st: 2.2,
    a: intro * 0.85,
    dashed: true,
    glow: 6,
  });

  // Depth-sort all 3D points & draw structural golden support struts for the 3 SVs!
  type ProjectedPt = {
    proj: ReturnType<typeof cam.project>;
    pos: Vec3;
    label: 1 | -1;
    sv: boolean;
    alpha: number;
  };
  const projPts: ProjectedPt[] = [];
  for (const pt of SVM_POINTS_3D) {
    const pos: Vec3 = pt.sv
      ? pt.pos
      : [
          pt.pos[0] + pt.drift[0] * delT,
          pt.pos[1] + pt.drift[1] * delT,
          pt.pos[2] + pt.drift[2] * delT,
        ];
    const proj = cam.project(pos);
    if (!proj.visible) continue;
    const alpha = pt.sv
      ? intro
      : intro * mix(0.88, 0.16, dimT) * (1 - delT);
    if (alpha <= 0.008) continue;
    projPts.push({proj, pos, label: pt.label, sv: pt.sv, alpha});
  }
  projPts.sort((a, c) => c.proj.depth - a.proj.depth);

  for (const p of projPts) {
    const col = p.label === 1 ? P.cyan : P.coral;
    const depthScale = clamp(6.0 / Math.max(2.5, p.proj.depth));
    if (p.sv) {
      // Floor plumb line + golden structural support strut bracing the central hyperplane!
      const floorP = cam.project([p.pos[0], p.pos[1], 0]);
      const braceP = cam.project([0, p.pos[1], p.pos[2]]);
      if (floorP.visible) {
        g.line([floorP.x, floorP.y, p.proj.x, p.proj.y], P.gold, 2.2, svT * 0.65, false, false, true, 6);
        drawGlowDot(g, floorP.x, floorP.y, 4.5, P.gold, {a: svT * 0.7, glow: 6, coreRatio: 0});
      }
      if (braceP.visible && svT > 0.01) {
        const bx = mix(p.proj.x, braceP.x, svT);
        const by = mix(p.proj.y, braceP.y, svT);
        g.line([p.proj.x, p.proj.y, bx, by], P.gold, 3.6, svT * 0.96, true, true, false, 14);
        drawGlowDot(g, braceP.x, braceP.y, 6, P.gold, {a: svT * 0.9, glow: 12});
      }

      const r = mix(9.5, 12.5, svT) * mix(0.82, 1.15, depthScale);
      const pulse = 1 + 0.10 * Math.sin(b.frame * 0.10);
      if (svT > 0.01) {
        drawRing(g, p.proj.x, p.proj.y, r * 1.9 * pulse, P.gold, {st: 2.8, a: svT, glow: 16, main: true});
        drawRing(g, p.proj.x, p.proj.y, r * 2.6 * pulse, P.gold, {st: 1.4, a: svT * 0.45, glow: 8});
      }
      drawGlowDot(g, p.proj.x, p.proj.y, r, col, {a: p.alpha, glow: 12 + svT * 12});
    } else {
      const r = 7.2 * mix(0.75, 1.1, depthScale);
      drawGlowDot(g, p.proj.x, p.proj.y, r, col, {a: p.alpha, glow: 3 * (1 - dimT)});
    }
  }

  // Left & Right floating status readouts (clean dark-velvet margins, zero overlap with 3D street)
  const leftStatusA = intro * clamp(dimT * 0.5 + delT * 0.5);
  if (leftStatusA > 0.01) {
    safeText(g, 'Non-Support Vectors', 132, 305, 22, 'anchor', {color: P.gloss, a: leftStatusA, align: 'left'});
    safeText(g, '非支持向量移除实验', 132, 336, 20, 'gloss', {color: P.axis, a: leftStatusA, align: 'left'});
    g.tex(`\\alpha_i^* = 0`, 132, 388, 28, 'formula', {color: P.gloss, a: leftStatusA, align: 'left'});
    const removedPct = Math.round(delT * 99);
    safeText(g, `Removed: ${removedPct}%`, 132, 434, 21, 'number', {
      color: P.coral,
      a: delT * 0.92,
      align: 'left',
      font: 'mono',
    });
  }

  if (stillT > 0.01) {
    safeText(g, 'Hyperplane Shift', 1788, 305, 22, 'anchor', {color: P.gold, a: stillT, align: 'right'});
    safeText(g, '超平面纹丝不动', 1788, 336, 20, 'gloss', {color: P.white, a: stillT, align: 'right'});
    g.tex(`\\textcolor{${P.green}}{\\Delta w^* = 0,\\;\\Delta b^* = 0}`, 1788, 392, 26, 'formula', {
      a: stillT,
      align: 'right',
      glow: 8,
    });
    safeText(g, 'Active SVs: 3', 1788, 438, 22, 'number', {
      color: P.gold,
      a: stillT * 0.95,
      align: 'right',
      font: 'mono',
    });
  }

  drawBottomAnchors(g, [
    ['Support Vectors', '支持向量', P.gold, clamp(intro * 0.4 + titleT * 0.6)],
    ['Sparse Active Set', '极度稀疏', P.cyan, clamp(intro * 0.4 + svT * 0.6)],
    ['Plane Unchanged', '删除余点不变', P.green, clamp(intro * 0.35 + stillT * 0.65)],
  ]);
}

// ---------------------------------------------------------------------------
// Scene 57: l06_57_preview_w_as_linear_combination (1735f)
// SVM Lagrangian Stationarity => w* = sum(alpha_i* y^(i) x^(i)) + Exact Tip-to-Tail Vector Sum
// ---------------------------------------------------------------------------
function s57_preview_w_as_linear_combination(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const lagT = on(b, 'lagrangian', 52);
  const gradWT = on(b, 'gradW', 50);
  const gradBT = on(b, 'gradB', 50);
  const comboT = on(b, 'svCombo', 68);

  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.5, periodSec: 15});

  // Top unified SVM Generalized Lagrangian
  g.tex(`\\mathcal{L}(\\textcolor{${P.cyan}}{w},\\textcolor{${P.gold}}{b},\\textcolor{${P.purple}}{\\alpha}) = \\frac{1}{2}\\|\\textcolor{${P.cyan}}{w}\\|^2 - \\sum_{i=1}^{m} \\textcolor{${P.purple}}{\\alpha_i}\\!\\left[y^{(i)}(\\textcolor{${P.cyan}}{w}^T x^{(i)} + \\textcolor{${P.gold}}{b}) - 1\\right]`, 960, 108, 36, 'formula', {
    color: P.white,
    a: clamp(intro * 0.3 + lagT * 0.7),
    write: lagT,
    glow: 4,
  });

  // Left Derivation Stage (x = 95..1020)
  // Two luminous golden derivation ribbons branching down from the Lagrangian
  if (gradWT > 0.005) {
    g.zoomRibbon([535, 650, 152], [295, 435, 250], P.gold, {
      fill2: P.cyan,
      line: P.gold,
      st: 1.8,
      a: gradWT * 0.85,
      fillAlpha: 0.22,
      t: gradWT,
      glow: 6,
      main: true,
    });
    const wEq = `\\nabla_{\\textcolor{${P.cyan}}{w}} \\mathcal{L} = 0 \\;\\;\\Longrightarrow\\;\\; \\textcolor{${P.gold}}{w^* = \\sum_{i=1}^{m} \\alpha_i^* y^{(i)} x^{(i)}}`;
    g.tex(wEq, 540, 310, 34, 'formula', {
      color: P.white,
      a: gradWT,
      write: gradWT,
      glow: 6,
    });
    drawTexFrame(g, wEq, 540, 310, 34, 'center', P.gold, gradWT * 0.82, {
      padX: 18,
      padY: 12,
      st: 2.0,
      dashed: true,
      glow: 8,
      main: true,
    });
  }

  // Sparse SV collapse right underneath w*
  if (comboT > 0.005) {
    g.line([540, 368, 540, 412], P.gold, 2.4, comboT * 0.9, true, false, false, 6);
    g.tex(
      `\\textcolor{${P.gold}}{w^*} = \\sum_{i \\in \\text{SV}} \\textcolor{${P.purple}}{\\alpha_i^*} y^{(i)} x^{(i)} = \\textcolor{${P.cyan}}{0.5\\,x^{(1)}} + \\textcolor{${P.lightCyan}}{0.5\\,x^{(2)}} - \\textcolor{${P.coral}}{1.0\\,x^{(3)}}`,
      540,
      456,
      27,
      'formula',
      {color: P.white, a: comboT, write: comboT, glow: 6},
    );
  }

  // Second stationarity equation: dL/db = 0
  if (gradBT > 0.005) {
    g.bezier([855, 152], [935, 290], [950, 505], [885, 585], P.cyan, {
      st: 2.4,
      a: gradBT * 0.82,
      t: gradBT,
      arrow: true,
      glow: 6,
      main: true,
    });
    const bEq = `\\frac{\\partial \\mathcal{L}}{\\partial \\textcolor{${P.gold}}{b}} = 0 \\;\\;\\Longrightarrow\\;\\; \\textcolor{${P.cyan}}{\\sum_{i=1}^{m} \\alpha_i^* y^{(i)} = 0}`;
    g.tex(bEq, 540, 628, 34, 'formula', {
      color: P.white,
      a: gradBT,
      write: gradBT,
      glow: 4,
    });
    safeText(g, 'Positive & negative multiplier weights balance to zero', 540, 696, 20, 'gloss', {
      color: P.gloss,
      a: gradBT * 0.85,
    });
  }

  // Right Geometric Tip-to-Tail Vector Sum Stage (x = 1120..1810, y = 215..755, main: true)
  const ax = createAxes2D({
    x0: 1140,
    y0: 735,
    x1: 1805,
    y1: 220,
    xRange: [-0.8, 2.5],
    yRange: [-0.8, 2.3],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.88,
    xTicks: [0, 1, 2],
    yTicks: [0, 1, 2],
    gridAlpha: 0.14,
    main: true,
  });
  g.tex('x_1', ax.x1 + 30, ax.y0 + 2, 22, 'formula', {color: P.gloss, a: intro * 0.9});
  g.tex('x_2', ax.x0 - 4, ax.y1 - 26, 22, 'formula', {color: P.gloss, a: intro * 0.9});

  // Subtle dashed hyperplane x1 + x2 = 2 so viewer sees w* is perpendicular!
  const hyp = clipSumLine(ax, 2);
  if (hyp) {
    g.line([hyp[0][0], hyp[0][1], hyp[1][0], hyp[1][1]], P.axis, 2.0, intro * 0.72, false, true, true);
  }

  // Origin O
  const O: Point = [ax.px(0), ax.py(0)];
  drawGlowDot(g, O[0], O[1], 5, P.white, {a: intro * 0.9, glow: 4, coreRatio: 0});

  // The 3 Support Vectors plotted as reference dots
  const sv1 = SVM_POINTS_2D[0]; // (1, 2), alpha=0.5, y=+1 -> v1 = (0.5, 1.0)
  const sv2 = SVM_POINTS_2D[1]; // (2, 1), alpha=0.5, y=+1 -> v2 = (1.0, 0.5)
  const sv3 = SVM_POINTS_2D.find(p => p.id === 'sv3')!; // (0.5, 0.5), alpha=1.0, y=-1 -> v3 = (-0.5, -0.5)

  for (const p of [sv1, sv2, sv3]) {
    const px = ax.px(p.x);
    const py = ax.py(p.y);
    drawRing(g, px, py, 12, P.gold, {st: 2.0, a: intro * 0.8, glow: 6});
    drawGlowDot(g, px, py, 6, p.label === 1 ? P.cyan : P.coral, {a: intro * 0.95, glow: 8});
  }
  g.tex(`x^{(1)}`, ax.px(sv1.x) - 18, ax.py(sv1.y) - 18, 22, 'formula', {color: P.cyan, a: intro * 0.9, align: 'right'});
  g.tex(`x^{(2)}`, ax.px(sv2.x) + 18, ax.py(sv2.y) - 16, 22, 'formula', {color: P.lightCyan, a: intro * 0.9, align: 'left'});
  g.tex(`x^{(3)}`, ax.px(sv3.x) + 18, ax.py(sv3.y) + 16, 22, 'formula', {color: P.coral, a: intro * 0.9, align: 'left'});

  // Exact analytical tip-to-tail chain:
  //   P0 = (0, 0)
  //   P1 = v1 = (0.5, 1.0)
  //   P2 = v1 + v2 = (1.5, 1.5)
  //   P3 = v1 + v2 + v3 = (1.0, 1.0) = w* !!
  const chainT = clamp(gradWT * 0.35 + comboT * 0.65);
  const v1T = ease(chainT / 0.38);
  const v2T = ease((chainT - 0.25) / 0.38);
  const v3T = ease((chainT - 0.50) / 0.38);
  const resT = ease((chainT - 0.68) / 0.32);

  const P1: Point = [ax.px(0.5), ax.py(1.0)];
  const P2: Point = [ax.px(1.5), ax.py(1.5)];
  const P3: Point = [ax.px(1.0), ax.py(1.0)];

  drawVector2D(g, O, P1, P.cyan, {st: 3.4, a: 0.95, t: v1T, glow: 8, main: true});
  drawVector2D(g, P1, P2, P.lightCyan, {st: 3.4, a: 0.95, t: v2T, glow: 8, main: true});
  drawVector2D(g, P2, P3, P.coral, {st: 3.4, a: 0.95, t: v3T, glow: 8, main: true});

  if (v1T > 0.6) {
    g.tex(`\\alpha_1^* x^{(1)}`, ax.px(0.18), ax.py(0.68), 21, 'formula', {color: P.cyan, a: v1T, align: 'right'});
  }
  if (v2T > 0.6) {
    g.tex(`+\\alpha_2^* x^{(2)}`, ax.px(1.02), ax.py(1.44), 21, 'formula', {color: P.lightCyan, a: v2T, align: 'center'});
  }
  if (v3T > 0.6) {
    g.tex(`-\\alpha_3^* x^{(3)}`, ax.px(1.42), ax.py(1.16), 21, 'formula', {color: P.coral, a: v3T, align: 'left'});
  }

  // Radiant golden resultant normal vector w* = (1, 1)
  if (resT > 0.01) {
    drawVector2D(g, O, P3, P.gold, {st: 4.8, a: 1, t: resT, glow: 16, main: true});
    g.tex(`\\textcolor{${P.gold}}{w^*}`, ax.px(0.76), ax.py(0.56), 34, 'formula', {
      a: resT,
      align: 'left',
      glow: 10,
    });
  }

  drawBottomAnchors(g, [
    ['Stationarity', '梯度归零', P.cyan, clamp(intro * 0.4 + gradWT * 0.6)],
    ['Linear Combination of SVs', '支持向量线性组合', P.gold, clamp(intro * 0.35 + comboT * 0.65)],
    ['Zero-Sum Weights', '权值和为零', P.purple, clamp(intro * 0.35 + gradBT * 0.65)],
  ]);
}

// ---------------------------------------------------------------------------
// Scene 58: l06_58_inner_product_gateway_to_kernels (1707f)
// Substitute w* into Test Prediction => Pure Inner Product <x^(i), x> + Gateway to Kernels & SMO
// ---------------------------------------------------------------------------
function s58_inner_product_gateway_to_kernels(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const subT = on(b, 'subIn', 44);
  const [eq1A, eq2A] = phaseSwap(on(b, 'rewrite', 52));
  const eq2W = on(b, 'rewrite', 46, 28);
  const ipFocusT = on(b, 'focus', 48);
  const beamsT = on(b, 'noHighDimW', 66);
  const smoT = on(b, 'smoHint', 50);

  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.5, periodSec: 15});

  // Top Hero Equation Rewrite: w*^T x + b* -> sum_{i in SV} alpha_i* y^(i) <x^(i), x> + b*
  if (eq1A > 0.01) {
    g.tex(
      `\\textcolor{${P.gold}}{w^{*T}} x + b^*`,
      960,
      118,
      44,
      'formula',
      {color: P.white, a: clamp(intro * 0.4 + subT * 0.6) * eq1A, write: 1, glow: 6},
    );
  }
  if (eq2A > 0.01) {
    const predEq = `w^{*T} x + b^* = \\sum_{i \\in \\text{SV}} \\textcolor{${P.gold}}{\\alpha_i^*} y^{(i)} \\textcolor{${P.purple}}{\\langle x^{(i)},\\, x \\rangle} + b^*`;
    g.tex(predEq, 960, 118, 40, 'formula', {
      color: P.white,
      a: eq2A,
      write: eq2W,
      glow: 6 + ipFocusT * 8,
    });
    drawTexFrame(g, predEq, 960, 118, 40, 'center', P.purple, eq2A * ipFocusT * 0.85, {
      padX: 22,
      padY: 12,
      st: 2.2,
      dashed: true,
      glow: 10,
      main: true,
    });
  }

  // Left-Center 2D Test-Point Inference Stage (x = 120..1120, y = 220..775, main: true)
  const ax = createAxes2D({
    x0: 132,
    y0: 760,
    x1: 1090,
    y1: 220,
    xRange: [-1.0, 3.4],
    yRange: [-0.8, 3.1],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.88,
    xTicks: [0, 1, 2, 3],
    yTicks: [0, 1, 2, 3],
    gridAlpha: 0.12,
    main: true,
  });
  g.tex('x_1', ax.x1 + 32, ax.y0 + 2, 22, 'formula', {color: P.gloss, a: intro * 0.9});
  g.tex('x_2', ax.x0 - 4, ax.y1 - 26, 22, 'formula', {color: P.gloss, a: intro * 0.9});

  drawSvmStreet2D(g, ax, {a: intro * 0.92, bandAlpha: 0.12});

  // Interior points quiet in background; 3 Support Vectors radiant gold
  for (const pt of SVM_POINTS_2D) {
    const sx = ax.px(pt.x);
    const sy = ax.py(pt.y);
    if (pt.sv) {
      drawRing(g, sx, sy, 16, P.gold, {st: 2.6, a: intro, glow: 12});
      if (pt.label === 1) {
        drawGlowDot(g, sx, sy, 9, P.cyan, {a: intro, glow: 10});
      } else {
        drawCross(g, sx, sy, 9, P.coral, {st: 3.0, a: intro, glow: 10});
      }
    } else {
      const dimA = intro * 0.18;
      if (pt.label === 1) drawGlowDot(g, sx, sy, 6, P.cyan, {a: dimA, glow: 0});
      else drawCross(g, sx, sy, 6, P.coral, {st: 1.8, a: dimA, glow: 0});
    }
  }

  // Gleaming white test query point x = (2.4, 2.1) gliding in from upper-right
  const testIn = on(b, 'gateway', 54);
  const tx = mix(ax.px(3.2), ax.px(SVM_TEST_PT[0]), testIn);
  const ty = mix(ax.py(2.85), ax.py(SVM_TEST_PT[1]), testIn);

  // Fire EXACTLY 3 glowing purple inner-product beams from x to the 3 SVs!
  const svList = SVM_POINTS_2D.filter(p => p.sv);
  const ipLabels = ['\\langle x^{(1)}, x \\rangle = 6.6', '\\langle x^{(2)}, x \\rangle = 6.9', '\\langle x^{(3)}, x \\rangle = 2.25'];
  const ctrlOffsets: readonly [number, number][] = [
    [-40, -56],
    [52, 26],
    [-68, 42],
  ];
  const lblPositions: readonly [Point, 'left' | 'center' | 'right'][] = [
    [[ax.px(1.66), ax.py(2.68)], 'center'],
    [[ax.px(2.58), ax.py(1.48)], 'left'],
    [[ax.px(1.38), ax.py(0.84)], 'left'],
  ];

  if (beamsT > 0.01) {
    svList.forEach((sv, idx) => {
      const sx = ax.px(sv.x);
      const sy = ax.py(sv.y);
      const midX = (tx + sx) * 0.5 + ctrlOffsets[idx][0];
      const midY = (ty + sy) * 0.5 + ctrlOffsets[idx][1];
      const bi = ease((beamsT - idx * 0.16) / 0.68);
      if (bi > 0.01) {
        g.bezier([tx, ty], [midX, midY], [midX, midY], [sx, sy], P.purple, {
          st: 3.2,
          a: bi * 0.94,
          t: bi,
          arrow: true,
          glow: 12,
          main: true,
        });
        g.tex(ipLabels[idx], lblPositions[idx][0][0], lblPositions[idx][0][1], 21, 'formula', {
          color: P.purple,
          a: bi * 0.95,
          align: lblPositions[idx][1],
          glow: 4,
        });
      }
    });
  }

  // Paint test point on top of beams
  if (testIn > 0.01) {
    const pulse = 1 + 0.12 * Math.sin(b.frame * 0.10);
    drawRing(g, tx, ty, 17 * pulse, P.white, {st: 2.2, a: testIn * 0.9, glow: 12});
    drawGlowDot(g, tx, ty, 8.5, P.white, {a: testIn, glow: 18, coreRatio: 0});
    g.tex(`\\text{Test } x`, tx + 24, ty - 20, 24, 'formula', {
      color: P.white,
      a: testIn,
      align: 'left',
      glow: 6,
    });
    if (beamsT > 0.65) {
      const scoreA = ease((beamsT - 0.65) / 0.35);
      g.tex(`\\textcolor{${P.green}}{+2.50 > 0 \\;\\Rightarrow\\; \\hat{y}=+1}`, tx + 24, ty + 14, 21, 'formula', {
        a: scoreA,
        align: 'left',
        glow: 6,
      });
    }
  }

  // Right-Side Future Portals (borderless left-accented luminous portals, x = 1230..1825)
  const portalX = 1240;

  // Portal 1: Gateway to Kernels
  const p1A = clamp(ipFocusT * 0.6 + beamsT * 0.4);
  if (p1A > 0.01) {
    g.line([portalX, 275, portalX, 465], P.purple, 4.5, p1A, false, true, false, 10);
    g.gradRect([portalX + 2, 275, 575, 190], P.purple, P.bg, {
      dir: 'x',
      line: P.bg,
      st: 0,
      a: p1A * 0.14,
      main: false,
    });
    bilingualAnchor(g, 'Gateway to Kernels', '核技巧入口', portalX + 28, 314, p1A, {
      size: 24,
      enColor: P.purple,
      zhColor: P.white,
      align: 'left',
    });
    g.tex(`\\langle x^{(i)},\\, x \\rangle \\;\\longrightarrow\\; \\textcolor{${P.purple}}{K(x^{(i)},\\, x)}`, portalX + 28, 384, 32, 'formula', {
      color: P.white,
      a: p1A,
      align: 'left',
      glow: 8,
    });
    safeText(g, 'No explicit high-D weight vector w needed', portalX + 28, 438, 20, 'gloss', {
      color: P.gloss,
      a: p1A * 0.88,
      align: 'left',
    });
  }

  // Portal 2: SMO Convergence Criterion
  if (smoT > 0.01) {
    g.line([portalX, 530, portalX, 720], P.gold, 4.5, smoT, false, true, false, 10);
    g.gradRect([portalX + 2, 530, 575, 190], P.gold, P.bg, {
      dir: 'x',
      line: P.bg,
      st: 0,
      a: smoT * 0.14,
      main: false,
    });
    bilingualAnchor(g, 'SMO Convergence', '高效求解收敛判据', portalX + 28, 569, smoT, {
      size: 24,
      enColor: P.gold,
      zhColor: P.white,
      align: 'left',
    });
    g.tex(`\\textcolor{${P.gold}}{\\alpha_i^* g_i(w^*, b^*) = 0} \\;\\longrightarrow\\; \\text{SMO}`, portalX + 28, 638, 30, 'formula', {
      color: P.white,
      a: smoT,
      align: 'left',
      write: smoT,
      glow: 6,
    });
    safeText(g, 'KKT slackness checks exact optimality in L07', portalX + 28, 692, 20, 'gloss', {
      color: P.gloss,
      a: smoT * 0.88,
      align: 'left',
    });
  }

  drawBottomAnchors(g, [
    ['Pure Inner Product', '纯内积预测', P.purple, clamp(intro * 0.35 + ipFocusT * 0.65)],
    ['Only Support Vectors', '仅靠支持向量', P.gold, clamp(intro * 0.35 + beamsT * 0.65)],
    ['Gateway to Kernels', '核技巧入口', P.cyan, clamp(intro * 0.35 + smoT * 0.65)],
  ]);
}

// ---------------------------------------------------------------------------
// Scene 59: l06_59_lecture_six_grand_synthesis (1857f)
// Panoramic Dual-Paradigm Constellation Star-Map (Generative Text -> Discriminative SVM)
// ---------------------------------------------------------------------------
function s59_lecture_six_grand_synthesis(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const lapT = on(b, 'leftLaplace', 46);
  const multT = on(b, 'leftMult', 46);
  const engT = on(b, 'focus', 46);
  const svmT = on(b, 'rightSVM', 44);
  const funcT = on(b, 'rightFunc', 44);
  const geomT = on(b, 'rightGeom', 44);
  const qpT = on(b, 'rightQP', 44);
  const dualT = on(b, 'rightDual', 46);

  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.5, periodSec: 16});

  bilingualAnchor(g, 'CS229 Lecture 6 Panorama', '两大范式全景回望', 960, 72, intro, {
    size: 28,
    enColor: P.white,
    zhColor: P.gold,
    weight: 700,
  });

  // Upper Constellation River: Generative Text Classification (y = 266)
  const topY = 266;
  const topNodes: readonly {
    x: number;
    latex: string;
    en: string;
    zh: string;
    color: string;
    t: number;
  }[] = [
    {
      x: 340,
      latex: `\\frac{1 + \\text{count}}{|V| + \\sum n_i}`,
      en: 'Laplace Smoothing',
      zh: '拉普拉斯平滑清零崩溃',
      color: P.cyan,
      t: lapT,
    },
    {
      x: 960,
      latex: `p(y)\\prod_{j=1}^{n_i} p(x_j \\mid y)`,
      en: 'Multinomial Event',
      zh: '变长词频多项事件模型',
      color: P.lightCyan,
      t: multT,
    },
    {
      x: 1580,
      latex: `\\text{Baseline} \\;\\longrightarrow\\; \\text{Error Analysis}`,
      en: 'Engineering Rule',
      zh: '快速基线与误差分析',
      color: P.green,
      t: engT,
    },
  ];

  // Track label on upper left
  safeText(g, 'Generative · 生成式收官', 110, 146, 22, 'anchor', {
    color: P.cyan,
    a: intro * 0.92,
    align: 'left',
  });

  // Upper glowing river filaments
  g.bezier([364, topY], [560, topY - 26], [740, topY + 26], [936, topY], P.cyan, {
    st: 3.0,
    a: clamp(intro * 0.25 + multT * 0.72),
    t: clamp(0.15 + multT * 0.85),
    arrow: true,
    glow: 8 * multT,
    main: true,
  });
  g.bezier([984, topY], [1180, topY - 26], [1360, topY + 26], [1556, topY], P.green, {
    st: 3.0,
    a: clamp(intro * 0.20 + engT * 0.76),
    t: clamp(0.15 + engT * 0.85),
    arrow: true,
    glow: 8 * engT,
    main: true,
  });

  for (const n of topNodes) {
    const na = clamp(intro * 0.26 + n.t * 0.74);
    drawRing(g, n.x, topY, 20, n.color, {st: 2.4, a: na, glow: 10 * n.t, main: true});
    drawGlowDot(g, n.x, topY, 9, n.color, {a: na, glow: 12 * n.t});
    g.tex(n.latex, n.x, topY - 64, 25, 'formula', {
      color: P.white,
      a: na,
      write: n.t > 0.005 ? n.t : 1,
      glow: 4 * n.t,
    });
    safeText(g, n.en, n.x, topY + 46, 21, 'anchor', {color: n.color, a: na});
    safeText(g, n.zh, n.x, topY + 74, 20, 'gloss', {color: P.gloss, a: na * 0.9});
  }

  // Horizon bridge dividing & uniting the two paradigms
  g.line([110, 412, 1810, 412], P.axis, 1.2, intro * 0.45, false, true, true);
  safeText(g, 'Discriminative · 判别式支持向量机', 110, 456, 22, 'anchor', {
    color: P.gold,
    a: clamp(intro * 0.45 + svmT * 0.55),
    align: 'left',
  });

  // Lower Constellation River: 5 Milestones of Maximum-Margin SVM (y = 592)
  const botY = 592;
  const botNodes: readonly {
    x: number;
    latex: string;
    en: string;
    zh: string;
    color: string;
    t: number;
    star?: boolean;
  }[] = [
    {
      x: 225,
      latex: `\\hat{\\gamma}^{(i)} = y^{(i)}(w^T x^{(i)}+b)`,
      en: 'Functional Margin',
      zh: '函数间隔与缩放',
      color: P.cyan,
      t: funcT,
    },
    {
      x: 592,
      latex: `\\gamma^{(i)} = \\hat{\\gamma}^{(i)} / \\|w\\|`,
      en: 'Geometric Margin',
      zh: '垂足几何间隔',
      color: P.lightCyan,
      t: geomT,
    },
    {
      x: 960,
      latex: `\\min\\;\\tfrac{1}{2}\\|w\\|^2`,
      en: 'Convex QP',
      zh: '固定 1 凸二次规划',
      color: P.green,
      t: qpT,
    },
    {
      x: 1328,
      latex: `d^* = \\mathcal{L}(w^*,\\alpha^*) = p^*`,
      en: 'Lagrange Duality',
      zh: '三维鞍面强对偶',
      color: P.purple,
      t: dualT,
    },
    {
      x: 1695,
      latex: `\\alpha_i^* g_i(w^*) = 0`,
      en: 'Support Vectors',
      zh: '稀疏支持向量',
      color: P.gold,
      t: dualT,
      star: true,
    },
  ];

  // Lower glowing river filaments connecting the 5 SVM stars
  for (let i = 0; i < botNodes.length - 1; i++) {
    const aNode = botNodes[i];
    const bNode = botNodes[i + 1];
    const segT = bNode.t;
    const wave = i % 2 === 0 ? -22 : 22;
    g.bezier(
      [aNode.x + 24, botY],
      [(aNode.x + bNode.x) * 0.5, botY + wave],
      [(aNode.x + bNode.x) * 0.5, botY - wave],
      [bNode.x - 24, botY],
      bNode.color,
      {
        st: 2.8,
        a: clamp(intro * 0.18 + segT * 0.78),
        t: clamp(0.15 + segT * 0.85),
        arrow: true,
        glow: 8 * segT,
        main: true,
      },
    );
  }

  for (const n of botNodes) {
    const na = clamp(intro * 0.24 + n.t * 0.76);
    const pulse = n.star ? 1 + 0.10 * Math.sin(b.frame * 0.09) : 1;
    drawRing(g, n.x, botY, (n.star ? 24 : 18) * pulse, n.color, {
      st: n.star ? 3.0 : 2.4,
      a: na,
      glow: (n.star ? 16 : 10) * n.t,
      main: true,
    });
    drawGlowDot(g, n.x, botY, n.star ? 11 : 8.5, n.color, {a: na, glow: (n.star ? 18 : 10) * n.t});
    g.tex(n.latex, n.x, botY - 66, 22, 'formula', {
      color: n.star ? P.gold : P.white,
      a: na,
      write: n.t > 0.005 ? n.t : 1,
      glow: (n.star ? 8 : 3) * n.t,
    });
    safeText(g, n.en, n.x, botY + 48, 20, 'anchor', {color: n.color, a: na});
    safeText(g, n.zh, n.x, botY + 76, 20, 'gloss', {color: P.gloss, a: na * 0.9});
  }

  drawBottomAnchors(g, [
    ['Generative Finale', '生成式收官', P.cyan, clamp(intro * 0.4 + engT * 0.6)],
    ['Maximum Margin', '判别式间隔', P.green, clamp(intro * 0.4 + qpT * 0.6)],
    ['Duality & Sparsity', '对偶与稀疏', P.gold, clamp(intro * 0.4 + dualT * 0.6)],
  ]);
}

// ---------------------------------------------------------------------------
// Scene 60: l06_60_bridge_to_kernels_and_soft_margin (1451f + 90f hold)
// Cinema v3 Grand Finale: 2D Non-Separable Rings Lifting into a 3D Purple Paraboloid + Soft Margin
// ---------------------------------------------------------------------------
function s60_bridge_to_kernels_and_soft_margin(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const foundT = on(b, 'foundation', 48);
  const [ipOut, kernIn] = phaseSwap(on(b, 'focus', 56));
  const kernW = on(b, 'focus', 48, 30);
  const liftT = on(b, 'focus', 110);
  const infT = on(b, 'infDim', 50);
  const softT = on(b, 'softMargin', 54);
  const smoT = on(b, 'smo', 50);

  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.5, periodSec: 16});

  // Top Morphing Hero Formula: <x^(i), x> -> K(x^(i), x)
  if (ipOut > 0.01) {
    g.tex(
      `\\sum_{i \\in \\text{SV}} \\alpha_i^* y^{(i)} \\textcolor{${P.cyan}}{\\langle x^{(i)},\\, x \\rangle} + b^*`,
      960,
      98,
      40,
      'formula',
      {color: P.white, a: clamp(intro * 0.4 + foundT * 0.6) * ipOut, write: 1, glow: 6},
    );
  }
  if (kernIn > 0.01) {
    const kEq = `\\sum_{i \\in \\text{SV}} \\alpha_i^* y^{(i)} \\textcolor{${P.purple}}{K(x^{(i)},\\, x)} + b^*`;
    g.tex(kEq, 960, 98, 42, 'formula', {
      color: P.white,
      a: kernIn,
      write: kernW,
      glow: 10 + infT * 6,
    });
    drawTexFrame(g, kEq, 960, 98, 42, 'center', P.purple, kernIn * 0.85, {
      padX: 24,
      padY: 12,
      st: 2.2,
      dashed: true,
      glow: 12,
    });
  }

  // Sweeping 3D Camera showcasing the 2D -> 3D Kernel Paraboloid Lifting
  const yaw = -0.38 + 0.16 * Math.sin((b.frame / 1450) * Math.PI * 2);
  const pitch = mix(0.46, 0.30, liftT);
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 6.1,
    cx: 960,
    cy: 422,
    scale: 1000,
    target: [0, 0, mix(0.18, 0.72, liftT)],
  });

  // Base 2D input space grid at z = 0
  drawGrid3D(g, cam, {
    xRange: [-2.55, 2.55],
    yRange: [-1.55, 1.55],
    z: 0,
    stepX: 0.85,
    stepY: 0.775,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.24 * intro,
    borderAlpha: 0.62 * intro,
    main: true,
  });

  // Painter-sorted 3D Purple Paraboloid Bowl z = liftT * 0.56(x^2 + y^2) + Golden Separating Plane z = 0.62!
  if (liftT > 0.02) {
    const planeZ = 0.62 * liftT;
    drawSurfaces3D(g, cam, [
      {
        fn: (u, v): Vec3 => {
          const r = u;
          const th = v;
          const x = r * Math.cos(th);
          const y = r * Math.sin(th);
          return [x, y, liftT * kernelParaboloidZ(x, y)];
        },
        uRange: [0.05, 1.72],
        vRange: [0, Math.PI * 2],
        opts: {
          nu: 14,
          nv: 28,
          color: P.purple,
          color2: P.blue,
          wireColor: P.pink,
          wireSt: 0.55,
          a: liftT * 0.36,
          shadeStrength: 0.45,
          yMaxScreen: 855,
          main: true,
        },
      },
      {
        fn: (u, v): Vec3 => [u, v, planeZ],
        uRange: [-1.62, 1.62],
        vRange: [-1.62, 1.62],
        opts: {
          nu: 8,
          nv: 8,
          color: P.gold,
          wireColor: P.gold,
          wireSt: 0.7,
          a: liftT * 0.34,
          shadeStrength: 0.30,
          yMaxScreen: 855,
          main: true,
        },
      },
    ]);
  }

  // Depth-sort all ring points as they gracefully lift onto the paraboloid!
  const sortedPts = KERNEL_RING_PTS.map(pt => {
    const zTarget = pt.slack ? 0.38 : kernelParaboloidZ(pt.x, pt.y);
    const z = liftT * zTarget;
    const pr = cam.project([pt.x, pt.y, z]);
    return {pt, z, pr};
  })
    .filter(item => item.pr.visible)
    .sort((a, c) => c.pr.depth - a.pr.depth);

  for (const {pt, z, pr} of sortedPts) {
    const col = pt.cls === 1 ? P.cyan : P.coral;
    const depthScale = clamp(6.0 / Math.max(2.5, pr.depth));
    if (pt.slack) {
      // Soft-margin slack sample glowing gently with a golden-orange slack tether xi_i to the plane!
      const sA = intro * clamp(0.18 + softT * 0.82);
      const planeAnchor = cam.project([pt.x, pt.y, 0.62 * liftT]);
      if (planeAnchor.visible && softT > 0.01) {
        g.line([pr.x, pr.y, planeAnchor.x, planeAnchor.y], P.orange, 3.0, softT * 0.95, false, false, true, 10);
        g.tex(`\\textcolor{${P.orange}}{\\xi_i}`, pr.x + 22, (pr.y + planeAnchor.y) * 0.5, 26, 'formula', {
          a: softT,
          align: 'left',
          glow: 8,
        });
      }
      drawRing(g, pr.x, pr.y, 16, P.orange, {st: 2.6, a: softT, glow: 14});
      drawGlowDot(g, pr.x, pr.y, 9.5 * mix(0.85, 1.1, depthScale), P.coral, {a: sA, glow: 14});
    } else {
      // Subtle vertical lifting thread during rise
      if (liftT > 0.05 && z > 0.05) {
        const base = cam.project([pt.x, pt.y, 0]);
        if (base.visible) {
          g.line([base.x, base.y, pr.x, pr.y], col, 1.0, intro * liftT * 0.28, false, false);
        }
      }
      drawGlowDot(g, pr.x, pr.y, 8.2 * mix(0.78, 1.12, depthScale), col, {
        a: intro * 0.94,
        glow: 8 + liftT * 6,
      });
    }
  }

  // Left & Right Next-Lecture Preview Callouts (clean borderless dark-velvet layout)
  if (infT > 0.01) {
    safeText(g, 'Feature-Space Lift', 124, 286, 22, 'anchor', {color: P.purple, a: infT, align: 'left'});
    safeText(g, '高维特征映射', 124, 316, 20, 'gloss', {color: P.gloss, a: infT, align: 'left'});
    g.tex(`\\mathbb{R}^2 \\;\\longrightarrow\\; \\mathbb{R}^{100{,}000} \\;\\cdots\\; \\mathbb{R}^{\\infty}`, 124, 370, 25, 'formula', {
      color: P.white,
      a: infT,
      align: 'left',
      write: infT,
      glow: 6,
    });
  }

  if (softT > 0.01) {
    safeText(g, 'Soft-Margin Regularization', 1796, 286, 22, 'anchor', {color: P.orange, a: softT, align: 'right'});
    safeText(g, '软间隔松弛与正则化', 1796, 316, 20, 'gloss', {color: P.gloss, a: softT, align: 'right'});
    g.tex(`\\min\\;\\frac{1}{2}\\|w\\|^2 + C\\sum_{i=1}^{m} \\textcolor{${P.orange}}{\\xi_i}`, 1796, 370, 26, 'formula', {
      color: P.white,
      a: softT,
      align: 'right',
      write: softT,
      glow: 6,
    });
  }

  if (smoT > 0.01) {
    texWithGloss(g, '下一讲 · Next: ', `\\textcolor{${P.gold}}{\\text{Kernels} + \\text{Soft Margin} + \\text{SMO}}`, 960, 774, 24, {
      glossColor: P.gloss,
      texColor: P.gold,
      a: smoT,
      write: smoT,
    });
  }

  drawBottomAnchors(g, [
    ['Kernels K(x, z)', '核技巧', P.purple, clamp(intro * 0.35 + kernIn * 0.65)],
    ['Soft-Margin Regularization', '软间隔正则', P.orange, clamp(intro * 0.35 + softT * 0.65)],
    ['SMO Algorithm', '高效求解', P.gold, clamp(intro * 0.35 + smoT * 0.65)],
  ]);
}

// ---------------------------------------------------------------------------
// Scene Registry
// ---------------------------------------------------------------------------
const scenes: Record<string, Draw> = {
  l06_51_kkt_five_conditions_overview: s51_kkt_five_conditions_overview,
  l06_52_3d_saddle_point_locking: s52_3d_saddle_point_locking,
  l06_53_complementary_slackness_spotlight: s53_complementary_slackness_spotlight,
  l06_54_complementary_slackness_question: s54_complementary_slackness_question,
  l06_55_only_boundary_points_survive: s55_only_boundary_points_survive,
  l06_56_support_vectors_revealed: s56_support_vectors_revealed,
  l06_57_preview_w_as_linear_combination: s57_preview_w_as_linear_combination,
  l06_58_inner_product_gateway_to_kernels: s58_inner_product_gateway_to_kernels,
  l06_59_lecture_six_grand_synthesis: s59_lecture_six_grand_synthesis,
  l06_60_bridge_to_kernels_and_soft_margin: s60_bridge_to_kernels_and_soft_margin,
};

export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
