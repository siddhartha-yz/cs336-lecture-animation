// Stanford CS229 Lecture 6 (cs229-l06) — Act 6 (Scenes 51–60)
// KKT Conditions, 3D Saddle Point Locking, Complementary Slackness, Support Vectors & Kernel Gateway.
// True 3Blue1Brown v4 Pure-English Gold Standard (VISUAL_CONSTITUTION_v4.md):
// - Zero CJK on canvas, zero top slide headers, zero bottom 3-column banners, zero prose sentences.
// - Zero idle camera oscillation (breatheCam / Math.sin removed); bounded 3D orbital glides settle to maxDelta=0.
// - Pure #000000 velvet canvas + 16+1 palette + monumental living 2D/3D geometry + color-synced g.tex().
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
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
// Local True 3B1B v4 geometric helpers (zero raw hex, zero hard cuts, zero \boxed)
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
// Scene 51: l06_51_kkt_five_conditions_overview (3512f)
// Karush-Kuhn-Tucker Five Necessary & Sufficient Conditions (Eqs. 6.3–6.7)
// ---------------------------------------------------------------------------
function s51_kkt_five_conditions_overview(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const kktT = on(b, 'kktIntro', 44);
  const c1T = on(b, 'c1', 54);
  const c2T = on(b, 'focus', 54);
  const c3T = on(b, 'c3', 54);
  const c4T = on(b, 'c4', 54);
  const c5T = on(b, 'c5', 54);
  const iffT = on(b, 'iff', 56);

  // Five KKT conditions with sequential spotlighting + full harmony at `iff`
  const rows: readonly {
    num: string;
    eqTag: string;
    latex: string;
    label: string;
    color: string;
    appear: number;
    nextAppear: number;
    highlightGold?: boolean;
  }[] = [
    {
      num: '1',
      eqTag: '(6.3)',
      latex: `\\frac{\\partial}{\\partial \\textcolor{${P.cyan}}{w_i}}\\mathcal{L}(\\textcolor{${P.cyan}}{w^*},\\textcolor{${P.purple}}{\\alpha^*},\\textcolor{${P.gold}}{\\beta^*}) = 0,\\quad i=1,\\dots,n`,
      label: 'Stationarity',
      color: P.cyan,
      appear: c1T,
      nextAppear: c2T,
    },
    {
      num: '2',
      eqTag: '(6.4)',
      latex: `\\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\beta_i}}\\mathcal{L}(\\textcolor{${P.cyan}}{w^*},\\textcolor{${P.purple}}{\\alpha^*},\\textcolor{${P.gold}}{\\beta^*}) = 0,\\quad i=1,\\dots,l`,
      label: 'Stationarity',
      color: P.lightCyan,
      appear: c2T,
      nextAppear: c3T,
    },
    {
      num: '3',
      eqTag: '(6.5)',
      latex: `\\textcolor{${P.gold}}{\\alpha_i^*\\, g_i(w^*) = 0},\\quad i=1,\\dots,k`,
      label: 'Complementarity',
      color: P.gold,
      appear: c3T,
      nextAppear: c4T,
      highlightGold: true,
    },
    {
      num: '4',
      eqTag: '(6.6)',
      latex: `\\textcolor{${P.green}}{g_i(w^*) \\le 0},\\quad i=1,\\dots,k`,
      label: 'Primal Feasible',
      color: P.green,
      appear: c4T,
      nextAppear: c5T,
    },
    {
      num: '5',
      eqTag: '(6.7)',
      latex: `\\textcolor{${P.purple}}{\\alpha_i^* \\ge 0},\\quad i=1,\\dots,k`,
      label: 'Dual Feasible',
      color: P.purple,
      appear: c5T,
      nextAppear: iffT,
    },
  ];

  // Monumental vertical spine anchoring the 5 KKT rails cleanly inside y = 115..810
  const spineX = 148;
  const rowYs = [156, 304, 452, 600, 748];
  g.line([spineX, 118, spineX, 786], P.axis, 2.2, intro * 0.52, false, true);

  // Right-side Duality Equivalence Portal
  const hubX = 1368;
  const hubY = 452;
  const primalOrb: Point = [1668, 272];
  const dualOrb: Point = [1668, 632];

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const y = rowYs[i];
    // Spotlight active row at 1.0, dim previous rows softly to 0.26, unify harmoniously at `iff`
    const activeWindow = r.appear * (1 - r.nextAppear * 0.74);
    const rowIntensity = clamp(
      Math.max(activeWindow, r.appear * mix(0.26, r.highlightGold ? 1.0 : 0.90, iffT)),
    );
    const beamA = r.appear * (1 - r.nextAppear) * 0.15;

    if (beamA > 0.005) {
      g.gradRect([164, y - 50, 1005, 100], r.color, P.bg, {
        dir: 'x',
        line: P.bg,
        st: 0,
        a: beamA,
        main: false,
      });
    }

    // Standby dormant ring before cue arrives
    const standbyA = intro * 0.28 * (1 - r.appear);
    if (standbyA > 0.005) {
      drawRing(g, spineX, y, 18, P.axis, {st: 1.8, a: standbyA, glow: 0, main: true});
      g.text(r.num, spineX, y, 20, 'number', {color: P.axis, a: standbyA});
    }

    if (r.appear > 0.005) {
      const accentA = rowIntensity * 0.96;
      g.line([spineX, y - 32, spineX, y + 32], r.color, 4.6, accentA, false, true, false, 8);
      drawGlowDot(g, spineX, y, 18, r.color, {
        a: accentA * 0.28,
        glow: 10,
        coreRatio: 0,
      });
      drawRing(g, spineX, y, 18, r.color, {st: 2.4, a: accentA, glow: 6, main: true});
      g.text(r.num, spineX, y, 21, 'number', {color: P.white, a: accentA, weight: 700});

      // Quiet archival equation number to left of spine
      g.text(r.eqTag, spineX - 32, y, 19, 'source', {
        color: P.gloss,
        a: rowIntensity * 0.72,
        align: 'right',
        font: 'mono',
      });

      // Unified color-synced LaTeX equation
      const eqX = 202;
      g.tex(r.latex, eqX, y, 34, 'formula', {
        color: P.white,
        a: rowIntensity,
        align: 'left',
        write: r.appear,
        glow: r.highlightGold ? 6 * rowIntensity : 0,
      });

      // Hollow dashed golden emphasis frame around Eq. (6.5) Complementary Slackness
      if (r.highlightGold) {
        const frameA = r.appear * clamp(mix(0.88, 0.96, iffT) * (1 - r.nextAppear * 0.55 + iffT * 0.55));
        drawTexFrame(g, r.latex, eqX, y, 34, 'left', P.gold, frameA, {
          padX: 18,
          padY: 11,
          st: 2.2,
          dashed: true,
          glow: 10,
        });
      }

      // Ultra-sparse 1–2 word English entity label
      safeText(g, r.label, 1146, y, 22, 'anchor', {
        color: r.color,
        a: rowIntensity * 0.94,
        align: 'right',
      });

      // Delicate Bezier convergence filament into the KKT lock ring
      g.bezier(
        [1168, y],
        [1250, y],
        [1278, hubY],
        [hubX - 68, hubY],
        r.color,
        {
          st: r.highlightGold ? 3.0 : 2.0,
          a: rowIntensity * 0.74,
          t: r.appear,
          glow: r.highlightGold ? 8 : 3,
          main: true,
        },
      );
    }
  }

  // Central KKT lock ring
  const portalA = clamp(intro * 0.52 + kktT * 0.48);
  drawRing(g, hubX, hubY, 64, P.gold, {
    st: 2.8,
    a: portalA * mix(0.45, 1.0, iffT),
    glow: 6 + iffT * 12,
    main: true,
  });
  drawRing(g, hubX, hubY, 53, P.cyan, {
    st: 1.4,
    a: portalA * 0.55,
    glow: 0,
  });
  safeText(g, 'KKT', hubX, hubY - 12, 28, 'anchor', {
    color: P.gold,
    a: portalA,
    weight: 700,
  });
  safeText(g, '6.3–6.7', hubX, hubY + 19, 19, 'source', {
    color: P.gloss,
    a: portalA * 0.88,
    font: 'mono',
  });

  // Bidirectional equivalence arcs from KKT hub to Primal w* and Dual (alpha*, beta*)
  const arcT = clamp(kktT * 0.45 + iffT * 0.55);
  g.bezier([hubX + 48, hubY - 44], [1488, 336], [1538, 284], [primalOrb[0] - 88, primalOrb[1]], P.cyan, {
    st: 2.8,
    a: portalA * mix(0.42, 0.98, iffT),
    t: arcT,
    arrow: true,
    glow: 8 * iffT,
    main: true,
  });
  g.bezier([hubX + 48, hubY + 44], [1488, 568], [1538, 620], [dualOrb[0] - 88, dualOrb[1]], P.purple, {
    st: 2.8,
    a: portalA * mix(0.42, 0.98, iffT),
    t: arcT,
    arrow: true,
    glow: 8 * iffT,
    main: true,
  });

  if (iffT > 0.01) {
    g.line([primalOrb[0], primalOrb[1] + 86, dualOrb[0], dualOrb[1] - 86], P.gold, 2.8, iffT * 0.92, true, true, false, 10);
    g.line([dualOrb[0], dualOrb[1] - 86, primalOrb[0], primalOrb[1] + 86], P.gold, 2.8, iffT * 0.92, true, false, false, 10);
    g.tex(`\\textcolor{${P.gold}}{\\Longleftrightarrow}`, 1524, hubY, 36, 'formula', {
      a: iffT,
      write: iffT,
      glow: 10,
    });
  }

  // Primal optimal orb
  drawGlowDot(g, primalOrb[0], primalOrb[1], 76, P.cyan, {
    a: portalA * 0.14,
    glow: 16,
    coreRatio: 0,
  });
  drawRing(g, primalOrb[0], primalOrb[1], 76, P.cyan, {
    st: 2.8,
    a: portalA * 0.94,
    glow: 8,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{w^*}`, primalOrb[0], primalOrb[1] - 12, 38, 'formula', {
    a: portalA,
    write: 1,
    glow: 4,
  });
  safeText(g, 'Primal', primalOrb[0], primalOrb[1] + 30, 21, 'anchor', {
    color: P.gloss,
    a: portalA * 0.9,
  });

  // Dual optimal orb
  drawGlowDot(g, dualOrb[0], dualOrb[1], 76, P.purple, {
    a: portalA * 0.14,
    glow: 16,
    coreRatio: 0,
  });
  drawRing(g, dualOrb[0], dualOrb[1], 76, P.purple, {
    st: 2.8,
    a: portalA * 0.94,
    glow: 8,
    main: true,
  });
  g.tex(`\\textcolor{${P.purple}}{\\alpha^*},\\,\\textcolor{${P.gold}}{\\beta^*}`, dualOrb[0], dualOrb[1] - 12, 34, 'formula', {
    a: portalA,
    write: 1,
    glow: 4,
  });
  safeText(g, 'Dual', dualOrb[0], dualOrb[1] + 30, 21, 'anchor', {
    color: P.gloss,
    a: portalA * 0.9,
  });
}

// ---------------------------------------------------------------------------
// Scene 52: l06_52_3d_saddle_point_locking (2773f)
// Flagship 3D Stage #4: Lagrangian Saddle Surface L(w, alpha) locking p* = d* at (w*, alpha*)
// ---------------------------------------------------------------------------
function s52_3d_saddle_point_locking(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const primalT = on(b, 'primalSlice', 72);
  const dualT = on(b, 'focus', 72);
  const gapCloseT = on(b, 'gapClose', 240);
  const [eqWeakA, eqStrongA] = phaseSwap(on(b, 'lockStar', 56));
  const eqStrongW = on(b, 'lockStar', 48, 32);
  const eqLockGlow = on(b, 'equilibrium', 52);

  // Top unified LaTeX equation: weak duality gap -> zero-gap strong duality lock
  if (eqWeakA > 0.01) {
    g.tex(
      `\\textcolor{${P.purple}}{d^*} \\;\\le\\; \\mathcal{L}(w, \\alpha) \\;\\le\\; \\textcolor{${P.cyan}}{p^*}`,
      960,
      82,
      40,
      'formula',
      {a: intro * eqWeakA, write: 1, glow: 4},
    );
  }
  if (eqStrongA > 0.01) {
    const strongEq = `\\textcolor{${P.purple}}{d^*} \\;=\\; \\textcolor{${P.gold}}{\\mathcal{L}(w^*, \\alpha^*)} \\;=\\; \\textcolor{${P.cyan}}{p^*}`;
    g.tex(strongEq, 960, 82, 42, 'formula', {
      a: eqStrongA,
      write: eqStrongW,
      glow: 8 + eqLockGlow * 8,
    });
    drawTexFrame(g, strongEq, 960, 82, 42, 'center', P.gold, eqStrongA * eqLockGlow * 0.88, {
      padX: 24,
      padY: 12,
      st: 2.2,
      dashed: true,
      glow: 10,
    });
  }

  // Smooth bounded 3D orbital glide that settles to rock-steady maxDelta=0 by f=2380
  const orbitT = ease(b.frame / 2380);
  const yaw = mix(-0.66, -0.46, orbitT);
  const pitch = mix(0.41, 0.37, orbitT);
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 6.1,
    cx: 855,
    cy: 476,
    scale: 1020,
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
    borderAlpha: 0.64 * intro,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [-1.7, 1.7],
    yRange: [0, 2.2],
    zRange: [0, 2.35],
    origin: [-1.7, 0, 0],
    ticks: 4,
    color: P.gloss,
    a: 0.74 * intro,
    st: 2.0,
    main: true,
  });

  // 3D Axis math labels
  const wEnd = cam.project([1.95, 0, 0]);
  const aEnd = cam.project([-1.7, 2.48, 0]);
  const zEnd = cam.project([-1.7, 0, 2.55]);
  if (wEnd.visible) {
    g.tex(`\\textcolor{${P.cyan}}{w}`, wEnd.x, wEnd.y, 30, 'formula', {a: intro * 0.96});
  }
  if (aEnd.visible) {
    g.tex(`\\textcolor{${P.purple}}{\\alpha \\ge 0}`, aEnd.x, aEnd.y, 28, 'formula', {a: intro * 0.96});
  }
  if (zEnd.visible) {
    g.tex(`\\mathcal{L}(w,\\alpha)`, zEnd.x - 16, zEnd.y - 6, 28, 'formula', {
      color: P.white,
      a: intro * 0.94,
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
      nu: 26,
      nv: 24,
      color: P.cyan,
      color2: P.purple,
      wireColor: P.lightCyan,
      wireSt: 0.65,
      a: 0.64 * intro,
      shadeStrength: 0.50,
      zClip: [0.08, 2.35],
      yMaxScreen: 860,
      main: true,
    },
  );

  // Primal convex valley slice along w (alpha = alpha*)
  const primalPts: Vec3[] = [];
  for (let i = 0; i <= 48; i++) {
    const w = mix(-1.55, 1.55, i / 48);
    primalPts.push([w, SADDLE_A_STAR, saddleZ(w, SADDLE_A_STAR) + 0.02]);
  }
  drawCurve3D(g, cam, primalPts, P.cyan, {
    st: 4.2,
    a: intro * mix(0.32, 0.98, primalT),
    glow: 10 * primalT,
    main: true,
  });

  // Dual concave arch slice along alpha >= 0 (w = w*)
  const dualPts: Vec3[] = [];
  for (let j = 0; j <= 48; j++) {
    const al = mix(0.05, 2.15, j / 48);
    dualPts.push([SADDLE_W_STAR, al, saddleZ(SADDLE_W_STAR, al) + 0.02]);
  }
  drawCurve3D(g, cam, dualPts, P.purple, {
    st: 4.2,
    a: intro * mix(0.32, 0.98, dualT),
    glow: 10 * dualT,
    main: true,
  });

  // Gliding beads along primal valley & dual arch + collapsing duality gap
  const wBead = mix(-1.25, SADDLE_W_STAR, primalT);
  const aBead = mix(0.18, SADDLE_A_STAR, dualT);
  const gapHalf = mix(0.46, 0, gapCloseT);

  const pOrbPos: Vec3 = [wBead, SADDLE_A_STAR, saddleZ(wBead, SADDLE_A_STAR) + gapHalf];
  const dOrbPos: Vec3 = [SADDLE_W_STAR, aBead, saddleZ(SADDLE_W_STAR, aBead) - gapHalf];
  const saddlePos: Vec3 = [SADDLE_W_STAR, SADDLE_A_STAR, SADDLE_Z_STAR];

  const pProj = cam.project(pOrbPos);
  const dProj = cam.project(dOrbPos);
  const sProj = cam.project(saddlePos);
  const baseProj = cam.project([SADDLE_W_STAR, SADDLE_A_STAR, 0]);

  if (sProj.visible && baseProj.visible) {
    g.line([baseProj.x, baseProj.y, sProj.x, sProj.y], P.gold, 1.8, intro * 0.45, false, false, true);
    drawGlowDot(g, baseProj.x, baseProj.y, 5, P.gold, {a: intro * 0.65, glow: 6, coreRatio: 0});
  }

  const gapVisible = intro * primalT * dualT * (1 - gapCloseT * 0.95);
  if (pProj.visible && dProj.visible && gapVisible > 0.01) {
    g.line([pProj.x, pProj.y, dProj.x, dProj.y], P.gold, 2.6, gapVisible * 0.9, false, false, true, 8);
  }

  // Smooth crossfade from separate orbs (p*, d*) into fused Golden Saddle Star (w*, alpha*)
  const [orbsA, starA] = crossfade(on(b, 'lockStar', 52));

  if (pProj.visible && orbsA > 0.01) {
    drawGlowDot(g, pProj.x, pProj.y, 11.5, P.cyan, {a: intro * orbsA, glow: 14});
    g.tex(`\\textcolor{${P.cyan}}{p^*}`, pProj.x + 18, pProj.y - 18, 30, 'formula', {
      a: intro * orbsA * clamp(0.35 + primalT * 0.65),
      align: 'left',
    });
  }
  if (dProj.visible && orbsA > 0.01) {
    drawGlowDot(g, dProj.x, dProj.y, 11.5, P.purple, {a: intro * orbsA, glow: 14});
    g.tex(`\\textcolor{${P.purple}}{d^*}`, dProj.x - 24, dProj.y - 12, 30, 'formula', {
      a: intro * orbsA * clamp(0.35 + dualT * 0.65),
      align: 'right',
    });
  }

  // Level tangent bars along both slices at the Golden Saddle Star (rock-steady, zero idle pulse)
  if (sProj.visible && starA > 0.01) {
    const tanSpan = mix(0.35, 0.78, eqLockGlow);
    const twL = cam.project([SADDLE_W_STAR - tanSpan, SADDLE_A_STAR, SADDLE_Z_STAR]);
    const twR = cam.project([SADDLE_W_STAR + tanSpan, SADDLE_A_STAR, SADDLE_Z_STAR]);
    const taL = cam.project([SADDLE_W_STAR, SADDLE_A_STAR - tanSpan, SADDLE_Z_STAR]);
    const taR = cam.project([SADDLE_W_STAR, SADDLE_A_STAR + tanSpan, SADDLE_Z_STAR]);
    if (twL.visible && twR.visible) {
      g.line([twL.x, twL.y, twR.x, twR.y], P.gold, 3.0, starA * 0.94, false, false, false, 10);
    }
    if (taL.visible && taR.visible) {
      g.line([taL.x, taL.y, taR.x, taR.y], P.gold, 3.0, starA * 0.94, false, false, false, 10);
    }
    drawRing(g, sProj.x, sProj.y, 26, P.gold, {st: 2.6, a: starA * 0.9, glow: 14});
    drawRing(g, sProj.x, sProj.y, 38, P.gold, {st: 1.4, a: starA * eqLockGlow * 0.45, glow: 8});
    drawGlowDot(g, sProj.x, sProj.y, 13, P.gold, {a: starA, glow: 20, coreRatio: 0.45});
    g.tex(`\\textcolor{${P.gold}}{(w^*,\\,\\alpha^*)}`, sProj.x + 12, sProj.y - 68, 32, 'formula', {
      a: starA,
      align: 'center',
      glow: 8,
    });
  }

  // Right-side minimalist vertical Duality Gap gauge (pure English, borderless)
  const gx = 1630;
  const gTop = 232;
  const gBot = 672;
  const midY = (gTop + gBot) * 0.5;
  const halfSpan = mix(165, 0, gapCloseT);
  const pMeterY = midY - halfSpan;
  const dMeterY = midY + halfSpan;

  safeText(g, 'Zero Gap', gx, 194, 22, 'anchor', {color: P.gold, a: starA});
  safeText(g, 'Duality Gap', gx, 194, 22, 'anchor', {color: P.gloss, a: intro * orbsA * 0.92});

  g.line([gx, gTop, gx, gBot], P.axis, 2.0, intro * 0.55, false, true);
  if (halfSpan > 1.5) {
    g.gradRect([gx - 11, pMeterY, 22, halfSpan * 2], P.cyan, P.purple, {
      dir: 'y',
      line: P.gold,
      st: 1.4,
      a: intro * 0.64,
      glow: 6,
      main: true,
    });
  }
  drawGlowDot(g, gx, pMeterY, 9.5, P.cyan, {a: intro * orbsA, glow: 10});
  drawGlowDot(g, gx, dMeterY, 9.5, P.purple, {a: intro * orbsA, glow: 10});
  g.tex(`\\textcolor{${P.cyan}}{p^*}`, gx + 30, pMeterY, 28, 'formula', {
    a: intro * orbsA,
    align: 'left',
  });
  g.tex(`\\textcolor{${P.purple}}{d^*}`, gx + 30, dMeterY, 28, 'formula', {
    a: intro * orbsA,
    align: 'left',
  });

  if (starA > 0.01) {
    drawRing(g, gx, midY, 22, P.gold, {st: 2.6, a: starA, glow: 12});
    drawGlowDot(g, gx, midY, 9.5, P.gold, {a: starA, glow: 14});
    g.tex(`\\textcolor{${P.gold}}{p^* - d^* = 0}`, gx, gBot + 42, 28, 'formula', {
      a: starA,
      align: 'center',
      glow: 6,
    });
  } else {
    g.tex(`p^* - d^* \\ge 0`, gx, gBot + 42, 28, 'formula', {
      color: P.gloss,
      a: intro * orbsA * 0.88,
      align: 'center',
    });
  }

  // Zero-slope equilibrium readout below gauge
  g.tex(`\\nabla_w \\mathcal{L} = 0`, gx, 768, 24, 'formula', {
    color: P.cyan,
    a: intro * primalT * 0.88,
  });
  if (eqLockGlow > 0.01) {
    safeText(g, 'Minimax Lock', gx, 814, 21, 'anchor', {
      color: P.gold,
      a: eqLockGlow * 0.94,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 53: l06_53_complementary_slackness_spotlight (2807f)
// Eq. (6.5) alpha_i* g_i(w*) = 0 Spotlight & Monumental Kinetic Seesaw Balance
// ---------------------------------------------------------------------------
function s53_complementary_slackness_spotlight(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const eq65T = on(b, 'eq65', 44);
  const formulaT = on(b, 'formula', 48);
  const arithT = on(b, 'focus', 48);
  const eitherT = on(b, 'eitherOr', 44);
  const caseAT = on(b, 'caseA', 56);
  const caseBT = on(b, 'caseB', 56);

  // Ghosted sibling KKT conditions softly receding as Eq. (6.5) claims center spotlight
  const ghostA = intro * (1 - eq65T) * 0.24;
  if (ghostA > 0.005) {
    g.tex(`\\frac{\\partial \\mathcal{L}}{\\partial w_i} = 0`, 340, 118, 25, 'formula', {color: P.gloss, a: ghostA});
    g.tex(`\\frac{\\partial \\mathcal{L}}{\\partial \\beta_i} = 0`, 1580, 118, 25, 'formula', {color: P.gloss, a: ghostA});
    g.tex(`g_i(w^*) \\le 0`, 340, 204, 25, 'formula', {color: P.gloss, a: ghostA});
    g.tex(`\\alpha_i^* \\ge 0`, 1580, 204, 25, 'formula', {color: P.gloss, a: ghostA});
  }

  // Hero spotlight equation Eq. (6.5)
  const hero = {latex: `\\textcolor{${P.purple}}{\\alpha_i^*} \\cdot \\textcolor{${P.cyan}}{g_i(w^*)} \\;=\\; \\textcolor{${P.gold}}{0}`};
  const heroY = 140;
  g.tex(hero.latex, 960, heroY, 58, 'formula', {
    a: intro,
    write: 1,
    glow: 6 + eq65T * 10,
  });
  drawTexFrame(g, hero.latex, 960, heroY, 58, 'center', P.gold, intro * clamp(0.35 + eq65T * 0.65), {
    padX: 32,
    padY: 16,
    st: 2.4,
    dashed: true,
    glow: 12,
    main: true,
  });
  safeText(g, 'Eq. (6.5)', 960, 68, 21, 'source', {
    color: P.gold,
    a: intro * clamp(0.45 + eq65T * 0.55),
    font: 'mono',
  });

  // Arithmetic zero-product rule emerging below the hero formula
  const arithEq = `a \\cdot b = 0 \\;\\;\\Longrightarrow\\;\\; \\textcolor{${P.purple}}{a = 0} \\;\\;\\text{or}\\;\\; \\textcolor{${P.cyan}}{b = 0}`;
  if (arithT > 0.005) {
    g.bezier([848, 200], [848, 246], [886, 260], [910, 282], P.purple, {
      st: 2.2,
      a: arithT * 0.82,
      t: arithT,
      arrow: true,
      glow: 6,
    });
    g.bezier([1026, 200], [1026, 246], [992, 260], [972, 282], P.cyan, {
      st: 2.2,
      a: arithT * 0.82,
      t: arithT,
      arrow: true,
      glow: 6,
    });
    g.tex(arithEq, 960, 314, 33, 'formula', {
      color: P.white,
      a: arithT,
      write: arithT,
    });
  }

  // Monumental Kinetic 3B1B Seesaw Balance Beam (y = 390..835, main: true)
  const pivotX = 960;
  const pivotY = 678;
  const beamHalf = 500;
  // Smooth continuous tilt: 0 -> -0.15 rad (Case A left) -> +0.15 rad (Case B right)
  const tilt = -0.15 * caseAT + 0.30 * caseBT;
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);
  const leftTip: Point = [pivotX - beamHalf * cosT, pivotY - beamHalf * sinT];
  const rightTip: Point = [pivotX + beamHalf * cosT, pivotY + beamHalf * sinT];

  const beamVis = clamp(intro * 0.45 + formulaT * 0.35 + eitherT * 0.20);
  g.poly(
    [
      [pivotX, pivotY + 4],
      [pivotX - 50, pivotY + 86],
      [pivotX + 50, pivotY + 86],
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
  g.line([pivotX - 96, pivotY + 88, pivotX + 96, pivotY + 88], P.axis, 2.4, beamVis * 0.78, false, true);

  // Pivoting balance beam
  g.line([leftTip[0], leftTip[1], rightTip[0], rightTip[1]], P.white, 4.4, beamVis * 0.96, false, true, false, 6);
  drawGlowDot(g, pivotX, pivotY, 9.5, P.gold, {a: beamVis, glow: 12});

  // Left Pan: Inactive / Slack (alpha_i* = 0, g_i(w*) < 0)
  const leftActive = clamp(caseAT * (1 - caseBT * 0.48));
  const leftA = clamp(beamVis * 0.45 + leftActive * 0.55);
  const lx = leftTip[0];
  const ly = leftTip[1];
  const panLift = 44;
  g.line([lx, ly, lx, ly - panLift], P.cyan, 2.6, leftA, false, true);
  g.line([lx - 165, ly - panLift, lx + 165, ly - panLift], P.cyan, 3.4, leftA, false, true, false, 8 * leftActive);
  if (leftActive > 0.02) {
    g.gradRect([lx - 160, ly - panLift - 164, 320, 160], P.cyan, P.bg, {
      dir: 'y',
      line: P.bg,
      st: 0,
      a: leftActive * 0.14,
      main: false,
    });
  }
  g.tex(`\\textcolor{${P.purple}}{\\alpha_i^* = 0}`, lx, ly - panLift - 124, 36, 'formula', {
    a: leftA,
    write: 1,
    glow: 6 * leftActive,
  });
  g.tex(`\\textcolor{${P.cyan}}{g_i(w^*) < 0}`, lx, ly - panLift - 70, 30, 'formula', {
    a: leftA * 0.92,
    write: 1,
  });
  g.line([lx - 92, ly - panLift - 22, lx + 92, ly - panLift - 22], P.axis, 2.0, leftA * 0.82, false, false, true);
  drawGlowDot(g, lx + 12, ly - panLift - 40, 7, P.cyan, {a: leftA, glow: 6 * leftActive});
  safeText(g, 'Inactive', lx, ly + 42, 23, 'anchor', {
    color: P.cyan,
    a: leftA,
  });

  // Right Pan: Active / Tight Boundary (g_i(w*) = 0, alpha_i* > 0)
  const rightActive = caseBT;
  const rightA = clamp(beamVis * 0.45 + rightActive * 0.55);
  const rx = rightTip[0];
  const ry = rightTip[1];
  g.line([rx, ry, rx, ry - panLift], P.gold, 2.6, rightA, false, true);
  g.line([rx - 165, ry - panLift, rx + 165, ry - panLift], P.gold, 3.4, rightA, false, true, false, 10 * rightActive);
  if (rightActive > 0.02) {
    g.gradRect([rx - 160, ry - panLift - 164, 320, 160], P.gold, P.bg, {
      dir: 'y',
      line: P.bg,
      st: 0,
      a: rightActive * 0.16,
      main: false,
    });
  }
  g.tex(`\\textcolor{${P.gold}}{g_i(w^*) = 0}`, rx, ry - panLift - 124, 36, 'formula', {
    a: rightA,
    write: 1,
    glow: 8 * rightActive,
  });
  g.tex(`\\textcolor{${P.purple}}{\\alpha_i^* > 0}`, rx, ry - panLift - 70, 30, 'formula', {
    a: rightA * 0.92,
    write: 1,
  });
  g.line([rx - 92, ry - panLift - 26, rx + 92, ry - panLift - 26], P.gold, 2.8, rightA * 0.96, false, false, false, 8 * rightActive);
  drawRing(g, rx, ry - panLift - 26, 12, P.gold, {st: 2.4, a: rightA, glow: 8 * rightActive});
  drawGlowDot(g, rx, ry - panLift - 26, 6, P.white, {a: rightA, glow: 6});
  safeText(g, 'Active Boundary', rx, ry + 42, 23, 'anchor', {
    color: P.gold,
    a: rightA,
  });
}

// ---------------------------------------------------------------------------
// Scene 54: l06_54_complementary_slackness_question (2774f + 180f hold, kind="question")
// CRITICAL: Keep (960, 831) r~75px halo 100% SPOTLESS EMPTY for the 3.0s gold countdown ring!
// All artwork strictly ends <= y=755; zero idle oscillation so hold is rock-steady maxDelta=0!
// ---------------------------------------------------------------------------
function s54_complementary_slackness_question(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const eq1T = on(b, 'constraintEq', 48);
  const spotT = on(b, 'focus', 48);
  const gt1T = on(b, 'strictGt1', 48);
  const lt0T = on(b, 'strictLt0', 48);
  const pauseT = on(b, 'pausePrompt', 48);
  const askT = on(b, 'askAlpha', 44);

  // Left Hero 2D SVM Margin Street (strictly inside y = 92..724 so y >= 760 is spotless!)
  const ax = createAxes2D({
    x0: 132,
    y0: 710,
    x1: 992,
    y1: 108,
    xRange: [-1.0, 3.4],
    yRange: [-0.8, 3.2],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.92,
    xTicks: [0, 1, 2, 3],
    yTicks: [0, 1, 2, 3],
    gridAlpha: 0.12,
    main: true,
  });
  g.tex('x_1', ax.x1 + 36, ax.y0 + 2, 25, 'formula', {color: P.gloss, a: intro * 0.92});
  g.tex('x_2', ax.x0 - 6, ax.y1 - 30, 25, 'formula', {color: P.gloss, a: intro * 0.92});

  drawSvmStreet2D(g, ax, {a: intro});

  // Clean rail equation labels positioned in open corners of the 2D stage
  g.tex(`w^{*T}x + b^* = +1`, ax.px(0.30), ax.py(3.04), 23, 'formula', {
    color: P.cyan,
    a: intro * 0.92,
    align: 'left',
  });
  g.tex(`w^{*T}x + b^* = 0`, ax.px(2.42), ax.py(-0.22), 23, 'formula', {
    color: P.gold,
    a: intro * 0.96,
    align: 'left',
  });
  g.tex(`w^{*T}x + b^* = -1`, ax.px(-0.85), ax.py(1.98), 23, 'formula', {
    color: P.coral,
    a: intro * 0.90,
    align: 'left',
  });

  // Plot all SVM training points
  for (const pt of SVM_POINTS_2D) {
    const sx = ax.px(pt.x);
    const sy = ax.py(pt.y);
    const dimOther = pt.spotlight ? 1 : mix(0.88, 0.38, spotT);
    if (pt.label === 1) {
      drawGlowDot(g, sx, sy, pt.spotlight ? 10.5 : 7.5, P.cyan, {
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

  // Spotlight deep-interior positive point x^(i) = (2.75, 2.45) — rock-steady rings, zero pulse
  const spotPt = SVM_POINTS_2D.find(p => p.spotlight)!;
  const spx = ax.px(spotPt.x);
  const spy = ax.py(spotPt.y);
  const excess = (spotPt.x + spotPt.y - 3) / 2;
  const footX = ax.px(spotPt.x - excess);
  const footY = ax.py(spotPt.y - excess);

  if (spotT > 0.01) {
    drawRing(g, spx, spy, 19, P.gold, {st: 2.8, a: spotT * 0.96, glow: 12});
    drawRing(g, spx, spy, 30, P.cyan, {st: 1.6, a: spotT * 0.56, glow: 6});
    g.line([spx, spy, mix(spx, footX, spotT), mix(spy, footY, spotT)], P.gold, 2.4, spotT * 0.92, false, false, true, 6);
    g.tex(`\\textcolor{${P.gold}}{x^{(i)}}`, spx + 36, spy - 24, 30, 'formula', {
      a: spotT,
      align: 'left',
      glow: 6,
    });
    safeText(g, 'Interior', spx + 36, spy + 10, 21, 'anchor', {
      color: P.cyan,
      a: spotT * 0.94,
      align: 'left',
    });
  }

  // Right Reasoning Column (x = 1090..1850, y = 138..745 — strictly above y = 760!)
  const rx = 1468;

  if (eq1T > 0.005) {
    g.tex(`g_i(w,b) = 1 - y^{(i)}(w^T x^{(i)} + b) \\le 0`, rx, 168, 32, 'formula', {
      color: P.white,
      a: eq1T,
      write: eq1T,
    });
  }

  if (gt1T > 0.005) {
    g.line([rx, 212, rx, 260], P.cyan, 2.4, gt1T * 0.88, true, true);
    g.tex(`y^{(i)}\\big(w^{*T} x^{(i)} + b^*\\big) \\;>\\; \\textcolor{${P.cyan}}{1}`, rx, 308, 34, 'formula', {
      color: P.white,
      a: gt1T,
      write: gt1T,
      glow: 4,
    });
  }

  if (lt0T > 0.005) {
    g.line([rx, 354, rx, 404], P.cyan, 2.4, lt0T * 0.92, true, true);
    g.tex(`\\textcolor{${P.cyan}}{g_i(w^*, b^*) < 0}\\quad (\\neq 0)`, rx, 454, 36, 'formula', {
      color: P.white,
      a: lt0T,
      write: lt0T,
      glow: 6,
    });
  }

  // Mystery complementary slackness box [ ? ] * g_i(w*, b*) = 0
  if (pauseT > 0.005) {
    g.line([rx, 498, rx, 544], P.gold, 2.6, pauseT * 0.96, true, true, false, 6);

    const boxX = 1234;
    const boxY = 568;
    const boxSize = 58;
    g.rect([boxX, boxY, boxSize, boxSize], P.gold, 3.0, pauseT, true, false, 12);
    g.text('?', boxX + boxSize * 0.5, boxY + boxSize * 0.5, 38, 'question', {
      color: P.gold,
      a: pauseT,
      weight: 700,
    });
    g.tex(`\\cdot\\; \\textcolor{${P.cyan}}{g_i(w^*, b^*)} \\;=\\; 0`, boxX + boxSize + 18, boxY + boxSize * 0.5, 36, 'formula', {
      color: P.white,
      a: pauseT,
      align: 'left',
      write: pauseT,
    });
  }

  // Clear question prompt safely at y = 696 (well above y = 766 countdown halo!)
  if (askT > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\alpha_i^* \\;=\\; ?}`, rx, 696, 44, 'formula', {
      a: askT,
      write: askT,
      glow: 10,
    });
    safeText(g, 'Pause & Think', rx, 744, 20, 'anchor', {
      color: P.gold,
      a: askT * 0.85,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 55: l06_55_only_boundary_points_survive (2427f)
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
  const sweepT = on(b, 'railSweep', 124);

  // Left 2D Margin Street (seamless continuity from Scene 54, expanded cleanly without bottom banner)
  const ax = createAxes2D({
    x0: 132,
    y0: 800,
    x1: 992,
    y1: 112,
    xRange: [-1.0, 3.4],
    yRange: [-0.8, 3.2],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.92,
    xTicks: [0, 1, 2, 3],
    yTicks: [0, 1, 2, 3],
    gridAlpha: 0.12,
    main: true,
  });
  g.tex('x_1', ax.x1 + 36, ax.y0 + 2, 25, 'formula', {color: P.gloss, a: intro * 0.92});
  g.tex('x_2', ax.x0 - 6, ax.y1 - 30, 25, 'formula', {color: P.gloss, a: intro * 0.92});

  drawSvmStreet2D(g, ax, {
    a: intro,
    railAlpha: mix(0.76, 1.0, exactOneT),
    railGlow: 6 + sweepT * 10,
  });

  // Golden laser sweeping continuously along both +1 and -1 guardrails, settling cleanly by f=2242
  const posRail = clipSumLine(ax, 3);
  const negRail = clipSumLine(ax, 1);
  if (sweepT > 0.01 && posRail && negRail) {
    const drawSweep = (rail: [Point, Point], prog: number) => {
      const headX = mix(rail[0][0], rail[1][0], prog);
      const headY = mix(rail[0][1], rail[1][1], prog);
      const tailP = Math.max(0, prog - 0.34);
      const tailX = mix(rail[0][0], rail[1][0], tailP);
      const tailY = mix(rail[0][1], rail[1][1], tailP);
      g.line([tailX, tailY, headX, headY], P.gold, 5.2, intro * (1 - prog * 0.38), false, false, false, 16);
      drawGlowDot(g, headX, headY, 8, P.gold, {a: intro * (1 - prog * 0.85), glow: 16});
    };
    drawSweep(posRail, sweepT);
    drawSweep(negRail, sweepT);
  }

  // Interior points dim to 0.20; the 3 boundary SVs ignite in radiant gold
  for (const pt of SVM_POINTS_2D) {
    const sx = ax.px(pt.x);
    const sy = ax.py(pt.y);
    if (pt.sv) {
      const svGlowT = clamp(exactOneT * 0.45 + sweepT * 0.55);
      if (pt.label === 1) {
        drawGlowDot(g, sx, sy, mix(8, 11, svGlowT), P.cyan, {a: intro, glow: 8 + svGlowT * 12});
      } else {
        drawCross(g, sx, sy, mix(8.5, 11, svGlowT), P.coral, {st: 3.2, a: intro, glow: 8 + svGlowT * 12});
      }
      if (svGlowT > 0.01) {
        drawRing(g, sx, sy, 19, P.gold, {st: 2.8, a: svGlowT, glow: 14, main: true});
        drawRing(g, sx, sy, 28, P.gold, {st: 1.4, a: svGlowT * 0.45, glow: 6});
      }
    } else {
      const dimA = intro * mix(0.84, 0.20, sinceT);
      if (pt.label === 1) {
        drawGlowDot(g, sx, sy, 7, P.cyan, {a: dimA, glow: 2});
      } else {
        drawCross(g, sx, sy, 7, P.coral, {st: 2.2, a: dimA, glow: 0});
      }
      if (pt.spotlight) {
        g.tex(`\\alpha_i^* = 0`, sx + 18, sy - 22, 24, 'formula', {
          color: P.gloss,
          a: ansT * mix(0.95, 0.55, revT),
          align: 'left',
        });
      }
    }
  }

  // Sparse boundary math callouts off the rails
  if (exactOneT > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\alpha_i^* > 0}`, ax.px(1.0) + 34, ax.py(2.0) - 24, 25, 'formula', {
      a: exactOneT,
      align: 'left',
      glow: 6,
    });
    g.tex(`\\textcolor{${P.gold}}{\\alpha_i^* > 0}`, ax.px(0.5) - 30, ax.py(0.5) + 38, 25, 'formula', {
      a: exactOneT,
      align: 'right',
      glow: 6,
    });
  }

  // Right Deduction Stage (x = 1080..1850)
  const rx = 1466;
  const p1A = intro * mix(1.0, 0.52, revT);

  safeText(g, 'Interior Point', rx, 134, 22, 'anchor', {
    color: P.cyan,
    a: p1A * 0.92,
  });

  // Resolved golden 0 box smoothly crossfading from "?"
  const boxX = 1238;
  const boxY = 172;
  const boxSize = 56;
  g.rect([boxX, boxY, boxSize, boxSize], P.gold, 2.8, p1A, true, false, 10 * ansT);
  const [qOut, zIn] = crossfade(ansT);
  if (qOut > 0.01) {
    g.text('?', boxX + boxSize * 0.5, boxY + boxSize * 0.5, 36, 'question', {color: P.gold, a: p1A * qOut, weight: 700});
  }
  if (zIn > 0.01) {
    g.text('0', boxX + boxSize * 0.5, boxY + boxSize * 0.5, 38, 'number', {color: P.gold, a: p1A * zIn, weight: 700});
  }
  g.tex(`\\cdot\\; \\textcolor{${P.cyan}}{g_i(w^*, b^*)} = 0`, boxX + boxSize + 18, boxY + boxSize * 0.5, 34, 'formula', {
    color: P.white,
    a: p1A,
    align: 'left',
  });
  if (sinceT > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{g_i < 0} \\;\\;\\Longrightarrow\\;\\; \\textcolor{${P.gold}}{\\alpha_i^* = 0}`, rx, 290, 36, 'formula', {
      a: sinceT * p1A,
      write: sinceT,
      glow: 4,
    });
  }

  // Subtle divider into Contrapositive chain
  if (revT > 0.01) {
    g.line([1120, 366, 1812, 366], P.axis, 1.4, revT * 0.55, false, true, true);
    safeText(g, 'Contrapositive', rx, 408, 23, 'anchor', {
      color: P.gold,
      a: revT * 0.95,
    });
  }

  if (posAlphaT > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\alpha_i^* > 0}`, rx, 482, 40, 'formula', {
      a: posAlphaT,
      write: posAlphaT,
      glow: 8,
    });
  }
  if (forcesZeroT > 0.005) {
    g.line([rx, 524, rx, 572], P.gold, 2.6, forcesZeroT * 0.92, true, true, false, 6);
    g.tex(`\\textcolor{${P.cyan}}{g_i(w^*, b^*) = 0}`, rx, 616, 38, 'formula', {
      a: forcesZeroT,
      write: forcesZeroT,
      glow: 6,
    });
  }
  if (exactOneT > 0.005) {
    g.line([rx, 658, rx, 706], P.green, 2.6, exactOneT * 0.92, true, true, false, 6);
    const marginOneEq = `\\textcolor{${P.green}}{y^{(i)}\\big(w^{*T} x^{(i)} + b^*\\big) = 1}`;
    g.tex(marginOneEq, rx, 756, 36, 'formula', {
      a: exactOneT,
      write: exactOneT,
      glow: 8,
    });
    drawTexFrame(g, marginOneEq, rx, 756, 36, 'center', P.gold, exactOneT * clamp(0.42 + sweepT * 0.58), {
      padX: 20,
      padY: 12,
      st: 2.2,
      dashed: true,
      glow: 10,
      main: true,
    });
    safeText(g, 'On the Wall', rx, 822, 22, 'anchor', {
      color: P.gold,
      a: sweepT * 0.95,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 56: l06_56_support_vectors_revealed (2498f)
// Flagship 3D Stage #2: 3D Margin Street + Deleting Non-SVs Leaves Hyperplane Unchanged!
// ---------------------------------------------------------------------------
function s56_support_vectors_revealed(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const dimT = on(b, 'dimCrowd', 60);
  const svT = on(b, 'focus', 56);
  const titleT = on(b, 'svTitle', 48);
  const delT = on(b, 'deleteTest', 140);
  const stillT = on(b, 'planeStill', 52);

  // Top pure math criterion + sparse gold label when revealed
  if (svT > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{\\alpha_i^* > 0} \\;\\;\\Longleftrightarrow\\;\\; y^{(i)}\\big(w^{*T} x^{(i)} + b^*\\big) = \\textcolor{${P.cyan}}{1}`,
      960,
      78,
      34,
      'formula',
      {a: svT, write: svT, glow: 6},
    );
  }
  if (titleT > 0.01) {
    safeText(g, 'Support Vectors', 960, 134, 26, 'anchor', {
      color: P.gold,
      a: titleT,
      weight: 700,
    });
  }

  // Smooth bounded 3D orbital glide that settles to exact maxDelta=0 by f=2240
  const orbitT = ease(b.frame / 2240);
  const yaw = mix(-0.44, -0.24, orbitT);
  const pitch = mix(0.35, 0.31, orbitT);
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 6.1,
    cx: 960,
    cy: 432,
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
    borderAlpha: 0.66 * intro,
    main: true,
  });

  // Three parallel translucent 3D planes (Coral -1, Gold 0 hyperplane, Cyan +1) sorted together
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
        yMaxScreen: 865,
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
        yMaxScreen: 865,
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
        yMaxScreen: 865,
        main: true,
      },
    },
  ]);

  // Glowing top edge rails on the three 3D planes
  drawCurve3D(g, cam, [[-0.78, -1.35, 1.88], [-0.78, 1.35, 1.88]], P.coral, {
    st: 2.2,
    a: intro * 0.85,
    dashed: true,
    glow: 6,
  });
  drawCurve3D(g, cam, [[0, -1.38, 1.96], [0, 1.38, 1.96]], P.gold, {
    st: 3.6,
    a: intro,
    glow: 10 + stillT * 8,
  });
  drawCurve3D(g, cam, [[0.78, -1.35, 1.88], [0.78, 1.35, 1.88]], P.cyan, {
    st: 2.2,
    a: intro * 0.85,
    dashed: true,
    glow: 6,
  });

  // Depth-sort all 3D points & draw structural golden support struts for the 3 SVs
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
    const alpha = pt.sv ? intro : intro * mix(0.88, 0.16, dimT) * (1 - delT);
    if (alpha <= 0.008) continue;
    projPts.push({proj, pos, label: pt.label, sv: pt.sv, alpha});
  }
  projPts.sort((a, c) => c.proj.depth - a.proj.depth);

  for (const p of projPts) {
    const col = p.label === 1 ? P.cyan : P.coral;
    const depthScale = clamp(6.0 / Math.max(2.5, p.proj.depth));
    if (p.sv) {
      const floorP = cam.project([p.pos[0], p.pos[1], 0]);
      const braceP = cam.project([0, p.pos[1], p.pos[2]]);
      if (floorP.visible) {
        g.line([floorP.x, floorP.y, p.proj.x, p.proj.y], P.gold, 2.2, svT * 0.65, false, false, true, 6);
        drawGlowDot(g, floorP.x, floorP.y, 4.5, P.gold, {a: svT * 0.7, glow: 6, coreRatio: 0});
      }
      if (braceP.visible && svT > 0.01) {
        const bx = mix(p.proj.x, braceP.x, svT);
        const by = mix(p.proj.y, braceP.y, svT);
        g.line([p.proj.x, p.proj.y, bx, by], P.gold, 3.8, svT * 0.96, true, true, false, 14);
        drawGlowDot(g, braceP.x, braceP.y, 6.5, P.gold, {a: svT * 0.92, glow: 12});
      }

      const r = mix(9.5, 13, svT) * mix(0.82, 1.15, depthScale);
      if (svT > 0.01) {
        drawRing(g, p.proj.x, p.proj.y, r * 1.9, P.gold, {st: 2.8, a: svT, glow: 16, main: true});
        drawRing(g, p.proj.x, p.proj.y, r * 2.6, P.gold, {st: 1.4, a: svT * 0.45, glow: 8});
      }
      drawGlowDot(g, p.proj.x, p.proj.y, r, col, {a: p.alpha, glow: 12 + svT * 12});
    } else {
      const r = 7.4 * mix(0.75, 1.1, depthScale);
      drawGlowDot(g, p.proj.x, p.proj.y, r, col, {a: p.alpha, glow: 3 * (1 - dimT)});
    }
  }

  // Ultra-sparse pure-English telemetry in open margins
  const leftStatusA = intro * clamp(dimT * 0.5 + delT * 0.5);
  if (leftStatusA > 0.01) {
    safeText(g, 'Interior Points', 120, 326, 22, 'anchor', {color: P.gloss, a: leftStatusA, align: 'left'});
    g.tex(`\\alpha_i^* = 0`, 120, 382, 30, 'formula', {color: P.gloss, a: leftStatusA, align: 'left'});
    const removedPct = Math.round(delT * 99);
    safeText(g, `Removed: ${removedPct}%`, 120, 434, 21, 'number', {
      color: P.coral,
      a: delT * 0.94,
      align: 'left',
      font: 'mono',
    });
  }

  if (stillT > 0.01) {
    safeText(g, 'Plane Unchanged', 1800, 326, 22, 'anchor', {color: P.gold, a: stillT, align: 'right'});
    g.tex(`\\textcolor{${P.green}}{\\Delta w^* = 0,\\;\\Delta b^* = 0}`, 1800, 382, 28, 'formula', {
      a: stillT,
      align: 'right',
      glow: 8,
    });
    safeText(g, 'Active SVs: 3', 1800, 434, 21, 'number', {
      color: P.gold,
      a: stillT * 0.95,
      align: 'right',
      font: 'mono',
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 57: l06_57_preview_w_as_linear_combination (2805f)
// SVM Lagrangian Stationarity => w* = sum(alpha_i* y^(i) x^(i)) + Exact Tip-to-Tail Vector Sum
// ---------------------------------------------------------------------------
function s57_preview_w_as_linear_combination(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const lagT = on(b, 'lagrangian', 64);
  const gradWT = on(b, 'gradW', 56);
  const gradBT = on(b, 'gradB', 54);
  const comboT = on(b, 'svCombo', 72);

  // Top unified SVM Generalized Lagrangian Eq. (6.9)
  safeText(g, 'Eq. (6.9)', 118, 102, 20, 'source', {
    color: P.gloss,
    a: intro * 0.8,
    align: 'left',
    font: 'mono',
  });
  g.tex(`\\mathcal{L}(\\textcolor{${P.cyan}}{w},\\textcolor{${P.gold}}{b},\\textcolor{${P.purple}}{\\alpha}) = \\frac{1}{2}\\|\\textcolor{${P.cyan}}{w}\\|^2 - \\sum_{i=1}^{m} \\textcolor{${P.purple}}{\\alpha_i}\\!\\left[y^{(i)}(\\textcolor{${P.cyan}}{w}^T x^{(i)} + \\textcolor{${P.gold}}{b}) - 1\\right]`, 960, 102, 37, 'formula', {
    color: P.white,
    a: clamp(intro * 0.25 + lagT * 0.75),
    write: lagT > 0.005 ? lagT : 1,
    glow: 4,
  });

  // Left Derivation Stage (x = 95..1025)
  if (gradWT > 0.005) {
    g.zoomRibbon([530, 648, 148], [290, 434, 256], P.gold, {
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
    g.tex(wEq, 540, 320, 36, 'formula', {
      color: P.white,
      a: gradWT,
      write: gradWT,
      glow: 6,
    });
    drawTexFrame(g, wEq, 540, 320, 36, 'center', P.gold, gradWT * 0.84, {
      padX: 18,
      padY: 12,
      st: 2.0,
      dashed: true,
      glow: 8,
      main: true,
    });
    safeText(g, 'Eq. (6.10)', 118, 320, 19, 'source', {
      color: P.gold,
      a: gradWT * 0.8,
      align: 'left',
      font: 'mono',
    });
  }

  // Sparse SV collapse right underneath w*
  if (comboT > 0.005) {
    g.line([540, 382, 540, 434], P.gold, 2.6, comboT * 0.92, true, false, false, 6);
    g.tex(
      `\\textcolor{${P.gold}}{w^*} = \\sum_{i \\in \\text{SV}} \\textcolor{${P.purple}}{\\alpha_i^*} y^{(i)} x^{(i)} = \\textcolor{${P.cyan}}{0.5\\,x^{(1)}} + \\textcolor{${P.lightCyan}}{0.5\\,x^{(2)}} - \\textcolor{${P.coral}}{1.0\\,x^{(3)}}`,
      540,
      484,
      28,
      'formula',
      {color: P.white, a: comboT, write: comboT, glow: 6},
    );
  }

  // Second stationarity equation: dL/db = 0 (Eq. 6.11)
  if (gradBT > 0.005) {
    g.bezier([862, 148], [945, 300], [960, 540], [890, 636], P.cyan, {
      st: 2.4,
      a: gradBT * 0.84,
      t: gradBT,
      arrow: true,
      glow: 6,
      main: true,
    });
    const bEq = `\\frac{\\partial \\mathcal{L}}{\\partial \\textcolor{${P.gold}}{b}} = 0 \\;\\;\\Longrightarrow\\;\\; \\textcolor{${P.cyan}}{\\sum_{i=1}^{m} \\alpha_i^* y^{(i)} = 0}`;
    g.tex(bEq, 540, 676, 36, 'formula', {
      color: P.white,
      a: gradBT,
      write: gradBT,
      glow: 4,
    });
    safeText(g, 'Eq. (6.11)', 118, 676, 19, 'source', {
      color: P.cyan,
      a: gradBT * 0.8,
      align: 'left',
      font: 'mono',
    });
  }

  // Right Geometric Tip-to-Tail Vector Sum Stage (x = 1120..1820, y = 212..800, main: true)
  const ax = createAxes2D({
    x0: 1136,
    y0: 786,
    x1: 1815,
    y1: 222,
    xRange: [-0.8, 2.5],
    yRange: [-0.8, 2.3],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.9,
    xTicks: [0, 1, 2],
    yTicks: [0, 1, 2],
    gridAlpha: 0.14,
    main: true,
  });
  g.tex('x_1', ax.x1 + 32, ax.y0 + 2, 23, 'formula', {color: P.gloss, a: intro * 0.92});
  g.tex('x_2', ax.x0 - 4, ax.y1 - 28, 23, 'formula', {color: P.gloss, a: intro * 0.92});

  const hyp = clipSumLine(ax, 2);
  if (hyp) {
    g.line([hyp[0][0], hyp[0][1], hyp[1][0], hyp[1][1]], P.axis, 2.0, intro * 0.72, false, true, true);
  }

  const O: Point = [ax.px(0), ax.py(0)];
  drawGlowDot(g, O[0], O[1], 5, P.white, {a: intro * 0.9, glow: 4, coreRatio: 0});

  const sv1 = SVM_POINTS_2D[0];
  const sv2 = SVM_POINTS_2D[1];
  const sv3 = SVM_POINTS_2D.find(p => p.id === 'sv3')!;

  for (const p of [sv1, sv2, sv3]) {
    const px = ax.px(p.x);
    const py = ax.py(p.y);
    drawRing(g, px, py, 13, P.gold, {st: 2.2, a: intro * 0.82, glow: 6});
    drawGlowDot(g, px, py, 6.5, p.label === 1 ? P.cyan : P.coral, {a: intro * 0.95, glow: 8});
  }
  g.tex(`x^{(1)}`, ax.px(sv1.x) - 18, ax.py(sv1.y) - 18, 23, 'formula', {color: P.cyan, a: intro * 0.92, align: 'right'});
  g.tex(`x^{(2)}`, ax.px(sv2.x) + 18, ax.py(sv2.y) - 16, 23, 'formula', {color: P.lightCyan, a: intro * 0.92, align: 'left'});
  g.tex(`x^{(3)}`, ax.px(sv3.x) + 18, ax.py(sv3.y) + 16, 23, 'formula', {color: P.coral, a: intro * 0.92, align: 'left'});

  // Exact analytical tip-to-tail sum: (0.5,1.0) + (1.0,0.5) + (-0.5,-0.5) = (1.0,1.0) = w*
  const chainT = clamp(gradWT * 0.35 + comboT * 0.65);
  const v1T = ease(chainT / 0.38);
  const v2T = ease((chainT - 0.25) / 0.38);
  const v3T = ease((chainT - 0.50) / 0.38);
  const resT = ease((chainT - 0.68) / 0.32);

  const P1: Point = [ax.px(0.5), ax.py(1.0)];
  const P2: Point = [ax.px(1.5), ax.py(1.5)];
  const P3: Point = [ax.px(1.0), ax.py(1.0)];

  drawVector2D(g, O, P1, P.cyan, {st: 3.6, a: 0.96, t: v1T, glow: 8, main: true});
  drawVector2D(g, P1, P2, P.lightCyan, {st: 3.6, a: 0.96, t: v2T, glow: 8, main: true});
  drawVector2D(g, P2, P3, P.coral, {st: 3.6, a: 0.96, t: v3T, glow: 8, main: true});

  if (v1T > 0.6) {
    g.tex(`\\alpha_1^* x^{(1)}`, ax.px(0.18), ax.py(0.68), 22, 'formula', {color: P.cyan, a: v1T, align: 'right'});
  }
  if (v2T > 0.6) {
    g.tex(`+\\alpha_2^* x^{(2)}`, ax.px(1.02), ax.py(1.44), 22, 'formula', {color: P.lightCyan, a: v2T, align: 'center'});
  }
  if (v3T > 0.6) {
    g.tex(`-\\alpha_3^* x^{(3)}`, ax.px(1.42), ax.py(1.16), 22, 'formula', {color: P.coral, a: v3T, align: 'left'});
  }

  if (resT > 0.01) {
    drawVector2D(g, O, P3, P.gold, {st: 5.0, a: 1, t: resT, glow: 16, main: true});
    g.tex(`\\textcolor{${P.gold}}{w^*}`, ax.px(0.76), ax.py(0.56), 36, 'formula', {
      a: resT,
      align: 'left',
      glow: 10,
    });
    safeText(g, 'SV Combination', 1480, 846, 22, 'anchor', {
      color: P.gold,
      a: resT * 0.94,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 58: l06_58_inner_product_gateway_to_kernels (2499f)
// Substitute w* into Test Prediction => Pure Inner Product <x^(i), x> + Gateway to Kernels & SMO
// ---------------------------------------------------------------------------
function s58_inner_product_gateway_to_kernels(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const subT = on(b, 'subIn', 44);
  const [eq1A, eq2A] = phaseSwap(on(b, 'rewrite', 52));
  const eq2W = on(b, 'rewrite', 48, 28);
  const ipFocusT = on(b, 'focus', 48);
  const beamsT = on(b, 'noHighDimW', 72);
  const smoT = on(b, 'smoHint', 52);

  // Top Hero Equation Rewrite: w*^T x + b* -> sum_{i in SV} alpha_i* y^(i) <x^(i), x> + b*
  if (eq1A > 0.01) {
    g.tex(
      `\\textcolor{${P.gold}}{w^{*T}} x + b^*`,
      960,
      106,
      46,
      'formula',
      {color: P.white, a: clamp(intro * 0.4 + subT * 0.6) * eq1A, write: 1, glow: 6},
    );
  }
  if (eq2A > 0.01) {
    const predEq = `w^{*T} x + b^* = \\sum_{i \\in \\text{SV}} \\textcolor{${P.gold}}{\\alpha_i^*} y^{(i)} \\textcolor{${P.purple}}{\\langle x^{(i)},\\, x \\rangle} + b^*`;
    g.tex(predEq, 960, 106, 42, 'formula', {
      color: P.white,
      a: eq2A,
      write: eq2W,
      glow: 6 + ipFocusT * 8,
    });
    drawTexFrame(g, predEq, 960, 106, 42, 'center', P.purple, eq2A * ipFocusT * 0.85, {
      padX: 24,
      padY: 12,
      st: 2.2,
      dashed: true,
      glow: 10,
      main: true,
    });
    safeText(g, 'Eq. (6.15)', 124, 106, 20, 'source', {
      color: P.purple,
      a: eq2A * 0.82,
      align: 'left',
      font: 'mono',
    });
  }

  // Left-Center 2D Test-Point Inference Stage (x = 128..1105, y = 206..815, main: true)
  const ax = createAxes2D({
    x0: 132,
    y0: 804,
    x1: 1096,
    y1: 212,
    xRange: [-1.0, 3.4],
    yRange: [-0.8, 3.1],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.9,
    xTicks: [0, 1, 2, 3],
    yTicks: [0, 1, 2, 3],
    gridAlpha: 0.12,
    main: true,
  });
  g.tex('x_1', ax.x1 + 32, ax.y0 + 2, 23, 'formula', {color: P.gloss, a: intro * 0.92});
  g.tex('x_2', ax.x0 - 4, ax.y1 - 26, 23, 'formula', {color: P.gloss, a: intro * 0.92});

  drawSvmStreet2D(g, ax, {a: intro * 0.92, bandAlpha: 0.12});

  // Interior points quiet; 3 Support Vectors radiant gold
  for (const pt of SVM_POINTS_2D) {
    const sx = ax.px(pt.x);
    const sy = ax.py(pt.y);
    if (pt.sv) {
      drawRing(g, sx, sy, 17, P.gold, {st: 2.6, a: intro, glow: 12});
      if (pt.label === 1) {
        drawGlowDot(g, sx, sy, 9.5, P.cyan, {a: intro, glow: 10});
      } else {
        drawCross(g, sx, sy, 9.5, P.coral, {st: 3.0, a: intro, glow: 10});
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

  // Fire 3 glowing purple inner-product rays exclusively to the 3 SVs
  const svList = SVM_POINTS_2D.filter(p => p.sv);
  const ipLabels = ['\\langle x^{(1)}, x \\rangle = 6.6', '\\langle x^{(2)}, x \\rangle = 6.9', '\\langle x^{(3)}, x \\rangle = 2.25'];
  const ctrlOffsets: readonly [number, number][] = [
    [-40, -58],
    [54, 26],
    [-68, 44],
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
          st: 3.4,
          a: bi * 0.95,
          t: bi,
          arrow: true,
          glow: 12,
          main: true,
        });
        g.tex(ipLabels[idx], lblPositions[idx][0][0], lblPositions[idx][0][1], 22, 'formula', {
          color: P.purple,
          a: bi * 0.96,
          align: lblPositions[idx][1],
          glow: 4,
        });
      }
    });
  }

  // Test point on top of beams (rock-steady ring, zero idle pulse)
  if (testIn > 0.01) {
    drawRing(g, tx, ty, 18, P.white, {st: 2.2, a: testIn * 0.92, glow: 12});
    drawGlowDot(g, tx, ty, 8.5, P.white, {a: testIn, glow: 18, coreRatio: 0});
    g.tex(`\\text{Test } x`, tx + 24, ty - 22, 25, 'formula', {
      color: P.white,
      a: testIn,
      align: 'left',
      glow: 6,
    });
    if (beamsT > 0.65) {
      const scoreA = ease((beamsT - 0.65) / 0.35);
      g.tex(`\\textcolor{${P.green}}{+2.50 > 0 \\;\\Rightarrow\\; \\hat{y}=+1}`, tx + 24, ty + 14, 22, 'formula', {
        a: scoreA,
        align: 'left',
        glow: 6,
      });
    }
  }

  // Right-Side Ultra-Clean Future Portals (zero prose sentences; sparse 2–3 word titles + LaTeX)
  const portalX = 1236;

  // Portal 1: Gateway to Kernels
  const p1A = clamp(ipFocusT * 0.6 + beamsT * 0.4);
  if (p1A > 0.01) {
    g.line([portalX, 286, portalX, 466], P.purple, 4.6, p1A, false, true, false, 10);
    g.gradRect([portalX + 2, 286, 580, 180], P.purple, P.bg, {
      dir: 'x',
      line: P.bg,
      st: 0,
      a: p1A * 0.14,
      main: false,
    });
    safeText(g, 'Gateway to Kernels', portalX + 28, 326, 24, 'anchor', {
      color: P.purple,
      a: p1A,
      align: 'left',
      weight: 700,
    });
    g.tex(`\\langle x^{(i)},\\, x \\rangle \\;\\longrightarrow\\; \\textcolor{${P.purple}}{K(x^{(i)},\\, x)}`, portalX + 28, 408, 34, 'formula', {
      color: P.white,
      a: p1A,
      align: 'left',
      glow: 8,
    });
  }

  // Portal 2: SMO Stopping Criterion
  if (smoT > 0.01) {
    g.line([portalX, 548, portalX, 728], P.gold, 4.6, smoT, false, true, false, 10);
    g.gradRect([portalX + 2, 548, 580, 180], P.gold, P.bg, {
      dir: 'x',
      line: P.bg,
      st: 0,
      a: smoT * 0.14,
      main: false,
    });
    safeText(g, 'Only Support Vectors', portalX + 28, 588, 24, 'anchor', {
      color: P.gold,
      a: smoT,
      align: 'left',
      weight: 700,
    });
    g.tex(`\\textcolor{${P.gold}}{\\alpha_i^* g_i(w^*, b^*) = 0} \\;\\longrightarrow\\; \\text{SMO}`, portalX + 28, 668, 32, 'formula', {
      color: P.white,
      a: smoT,
      align: 'left',
      write: smoT,
      glow: 6,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 59: l06_59_lecture_six_grand_synthesis (2773f)
// Panoramic Dual-Thread Dark Star-Map Constellation (Generative -> Max-Margin SVM)
// ---------------------------------------------------------------------------
function s59_lecture_six_grand_synthesis(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const lapT = on(b, 'leftLaplace', 50);
  const multT = on(b, 'leftMult', 50);
  const engT = on(b, 'focus', 50);
  const svmT = on(b, 'rightSVM', 46);
  const funcT = on(b, 'rightFunc', 48);
  const geomT = on(b, 'rightGeom', 48);
  const qpT = on(b, 'rightQP', 48);
  const dualT = on(b, 'rightDual', 50);

  // Upper Constellation Thread: Generative Finale (y = 266)
  const topY = 266;
  const topNodes: readonly {
    x: number;
    latex: string;
    label: string;
    color: string;
    t: number;
  }[] = [
    {
      x: 340,
      latex: `\\frac{1 + \\text{count}}{|V| + \\sum n_i}`,
      label: 'Laplace +1/|V|',
      color: P.cyan,
      t: lapT,
    },
    {
      x: 960,
      latex: `p(y)\\prod_{j=1}^{n_i} p(x_j \\mid y)`,
      label: 'Multinomial Counts',
      color: P.lightCyan,
      t: multT,
    },
    {
      x: 1580,
      latex: `\\text{Baseline} \\;\\longrightarrow\\; \\text{Error Analysis}`,
      label: 'Quick Baseline',
      color: P.green,
      t: engT,
    },
  ];

  safeText(g, 'Generative Finale', 112, 118, 23, 'anchor', {
    color: P.cyan,
    a: intro * 0.94,
    align: 'left',
    weight: 700,
  });

  // Upper glowing star-map filaments
  g.bezier([366, topY], [560, topY - 28], [740, topY + 28], [934, topY], P.cyan, {
    st: 3.2,
    a: clamp(intro * 0.22 + multT * 0.76),
    t: clamp(0.15 + multT * 0.85),
    arrow: true,
    glow: 8 * multT,
    main: true,
  });
  g.bezier([986, topY], [1180, topY - 28], [1360, topY + 28], [1554, topY], P.green, {
    st: 3.2,
    a: clamp(intro * 0.18 + engT * 0.78),
    t: clamp(0.15 + engT * 0.85),
    arrow: true,
    glow: 8 * engT,
    main: true,
  });

  for (const n of topNodes) {
    const na = clamp(intro * 0.24 + n.t * 0.76);
    drawRing(g, n.x, topY, 22, n.color, {st: 2.6, a: na, glow: 10 * n.t, main: true});
    drawGlowDot(g, n.x, topY, 9.5, n.color, {a: na, glow: 12 * n.t});
    if (n.t > 0.005) {
      g.tex(n.latex, n.x, topY - 72, 28, 'formula', {
        color: P.white,
        a: n.t,
        write: n.t,
        glow: 4 * n.t,
      });
    }
    safeText(g, n.label, n.x, topY + 52, 22, 'anchor', {color: n.color, a: na});
  }

  // Subtle horizon line separating the two paradigms
  g.line([112, 434, 1808, 434], P.axis, 1.2, intro * 0.44, false, true, true);
  safeText(g, 'Max-Margin Geometry', 112, 480, 23, 'anchor', {
    color: P.gold,
    a: clamp(intro * 0.42 + svmT * 0.58),
    align: 'left',
    weight: 700,
  });

  // Lower Constellation Thread: 5 Milestones of SVM (y = 656)
  const botY = 656;
  const botNodes: readonly {
    x: number;
    latex: string;
    label: string;
    color: string;
    t: number;
    star?: boolean;
  }[] = [
    {
      x: 224,
      latex: `\\hat{\\gamma}^{(i)} = y^{(i)}(w^T x^{(i)}+b)`,
      label: 'Functional Margin',
      color: P.cyan,
      t: funcT,
    },
    {
      x: 592,
      latex: `\\gamma^{(i)} = \\hat{\\gamma}^{(i)} / \\|w\\|`,
      label: 'Geometric Margin',
      color: P.lightCyan,
      t: geomT,
    },
    {
      x: 960,
      latex: `\\min\\;\\tfrac{1}{2}\\|w\\|^2`,
      label: 'Convex QP',
      color: P.green,
      t: qpT,
    },
    {
      x: 1328,
      latex: `d^* = \\mathcal{L}(w^*,\\alpha^*) = p^*`,
      label: '3D Saddle',
      color: P.purple,
      t: dualT,
    },
    {
      x: 1696,
      latex: `\\alpha_i^* g_i(w^*) = 0`,
      label: 'Support Vectors',
      color: P.gold,
      t: dualT,
      star: true,
    },
  ];

  for (let i = 0; i < botNodes.length - 1; i++) {
    const aNode = botNodes[i];
    const bNode = botNodes[i + 1];
    const segT = bNode.t;
    const wave = i % 2 === 0 ? -24 : 24;
    g.bezier(
      [aNode.x + 26, botY],
      [(aNode.x + bNode.x) * 0.5, botY + wave],
      [(aNode.x + bNode.x) * 0.5, botY - wave],
      [bNode.x - 26, botY],
      bNode.color,
      {
        st: 3.0,
        a: clamp(intro * 0.18 + segT * 0.80),
        t: clamp(0.15 + segT * 0.85),
        arrow: true,
        glow: 8 * segT,
        main: true,
      },
    );
  }

  for (const n of botNodes) {
    const na = clamp(intro * 0.24 + n.t * 0.76);
    drawRing(g, n.x, botY, n.star ? 26 : 19, n.color, {
      st: n.star ? 3.2 : 2.4,
      a: na,
      glow: (n.star ? 16 : 10) * n.t,
      main: true,
    });
    if (n.star && n.t > 0.01) {
      drawRing(g, n.x, botY, 36, P.gold, {st: 1.4, a: n.t * 0.45, glow: 8});
    }
    drawGlowDot(g, n.x, botY, n.star ? 11.5 : 9, n.color, {a: na, glow: (n.star ? 18 : 10) * n.t});
    if (n.t > 0.005) {
      g.tex(n.latex, n.x, botY - 74, 24, 'formula', {
        color: n.star ? P.gold : P.white,
        a: n.t,
        write: n.t,
        glow: (n.star ? 8 : 3) * n.t,
      });
    }
    safeText(g, n.label, n.x, botY + 54, 21, 'anchor', {color: n.color, a: na});
  }
}

// ---------------------------------------------------------------------------
// Scene 60: l06_60_bridge_to_kernels_and_soft_margin (2773f + 90f hold)
// Grand Finale: 2D Non-Separable Rings Lifting into a 3D Purple Paraboloid + Soft Margin
// ---------------------------------------------------------------------------
function s60_bridge_to_kernels_and_soft_margin(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const foundT = on(b, 'foundation', 48);
  const [ipOut, kernIn] = phaseSwap(on(b, 'focus', 56));
  const kernW = on(b, 'focus', 50, 32);
  const liftT = on(b, 'focus', 140);
  const infT = on(b, 'infDim', 54);
  const softT = on(b, 'softMargin', 58);
  const smoT = on(b, 'smo', 54);

  // Top Morphing Hero Formula: <x^(i), x> -> K(x^(i), x)
  if (ipOut > 0.01) {
    g.tex(
      `\\sum_{i \\in \\text{SV}} \\alpha_i^* y^{(i)} \\textcolor{${P.cyan}}{\\langle x^{(i)},\\, x \\rangle} + b^*`,
      960,
      86,
      42,
      'formula',
      {color: P.white, a: clamp(intro * 0.4 + foundT * 0.6) * ipOut, write: 1, glow: 6},
    );
  }
  if (kernIn > 0.01) {
    const kEq = `\\sum_{i \\in \\text{SV}} \\alpha_i^* y^{(i)} \\textcolor{${P.purple}}{K(x^{(i)},\\, x)} + b^*`;
    g.tex(kEq, 960, 86, 44, 'formula', {
      color: P.white,
      a: kernIn,
      write: kernW,
      glow: 10 + infT * 6,
    });
    drawTexFrame(g, kEq, 960, 86, 44, 'center', P.purple, kernIn * 0.85, {
      padX: 24,
      padY: 12,
      st: 2.2,
      dashed: true,
      glow: 12,
    });
  }

  // Smooth bounded 3D Camera glide settling completely by f=2480 (so late reading + 90f hold = maxDelta=0!)
  const orbitT = ease(b.frame / 2480);
  const yaw = mix(-0.48, -0.26, orbitT);
  const pitch = mix(0.45, 0.30, liftT);
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 6.1,
    cx: 960,
    cy: 428,
    scale: 1010,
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
    borderAlpha: 0.64 * intro,
    main: true,
  });

  // Painter-sorted 3D Purple Paraboloid Bowl z = liftT * 0.56(x^2 + y^2) + Golden Separating Plane z = 0.62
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
          a: liftT * 0.38,
          shadeStrength: 0.45,
          yMaxScreen: 865,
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
          yMaxScreen: 865,
          main: true,
        },
      },
    ]);
  }

  // Depth-sort all ring points lifting onto the paraboloid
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
      const sA = intro * clamp(0.18 + softT * 0.82);
      const planeAnchor = cam.project([pt.x, pt.y, 0.62 * liftT]);
      if (planeAnchor.visible && softT > 0.01) {
        g.line([pr.x, pr.y, planeAnchor.x, planeAnchor.y], P.orange, 3.2, softT * 0.96, false, false, true, 10);
        g.tex(`\\textcolor{${P.orange}}{\\xi_i}`, pr.x + 24, (pr.y + planeAnchor.y) * 0.5, 28, 'formula', {
          a: softT,
          align: 'left',
          glow: 8,
        });
      }
      drawRing(g, pr.x, pr.y, 17, P.orange, {st: 2.8, a: softT, glow: 14});
      drawGlowDot(g, pr.x, pr.y, 10 * mix(0.85, 1.1, depthScale), P.coral, {a: sA, glow: 14});
    } else {
      if (liftT > 0.05 && z > 0.05) {
        const base = cam.project([pt.x, pt.y, 0]);
        if (base.visible) {
          g.line([base.x, base.y, pr.x, pr.y], col, 1.0, intro * liftT * 0.28, false, false);
        }
      }
      drawGlowDot(g, pr.x, pr.y, 8.6 * mix(0.78, 1.12, depthScale), col, {
        a: intro * 0.95,
        glow: 8 + liftT * 6,
      });
    }
  }

  // Ultra-sparse pure-English Next-Lecture callouts in clean margins
  if (infT > 0.01) {
    safeText(g, 'Kernels K(x, z)', 116, 304, 23, 'anchor', {color: P.purple, a: infT, align: 'left', weight: 700});
    g.tex(`\\mathbb{R}^2 \\;\\longrightarrow\\; \\mathbb{R}^{100{,}000} \\;\\cdots\\; \\mathbb{R}^{\\infty}`, 116, 362, 26, 'formula', {
      color: P.white,
      a: infT,
      align: 'left',
      write: infT,
      glow: 6,
    });
  }

  if (softT > 0.01) {
    safeText(g, 'Soft Margin', 1804, 304, 23, 'anchor', {color: P.orange, a: softT, align: 'right', weight: 700});
    g.tex(`\\min\\;\\frac{1}{2}\\|w\\|^2 + C\\sum_{i=1}^{m} \\textcolor{${P.orange}}{\\xi_i}`, 1804, 362, 28, 'formula', {
      color: P.white,
      a: softT,
      align: 'right',
      write: softT,
      glow: 6,
    });
  }

  if (smoT > 0.01) {
    g.tex(
      `\\textcolor{${P.purple}}{\\text{Kernels}} \\;\\cdot\\; \\textcolor{${P.orange}}{\\text{Soft Margin}} \\;\\cdot\\; \\textcolor{${P.gold}}{\\text{SMO Solver}}`,
      960,
      826,
      28,
      'formula',
      {
        a: smoT,
        write: smoT,
        glow: 8,
      },
    );
  }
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
