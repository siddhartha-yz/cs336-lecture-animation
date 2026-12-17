// MIT 6.041 Chapter 3 — Act 3 (s17..s24): Joint PDFs, Expectations, Marginals, 2D Uniform, Romeo & Juliet, Joint CDF & Factorization.
// True 3B1B v4 Gold Standard: ZERO rectangle-box slop, ZERO CJK, 16+1 palette only, zero idle camera drift, zero overlaps.
import {
  Clock,
  PALETTE as P,
  Stage,
  clamp,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawAxes3D,
  drawBrace,
  drawCalloutArc,
  drawCurve2D,
  drawCurve3D,
  drawGlowDot,
  drawGrid3D,
  drawRing,
  drawSurface3D,
  ease,
  makeCam3D,
  mix,
  on,
  phaseSwap,
  safeText,
  type Cam3D,
  type Point,
  type Shot,
  type Table,
  type Vec3,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ---------------------------------------------------------------------------
// Shared Mathematical & 3D Geometric Helpers (100% pure geometry & polygons)
// ---------------------------------------------------------------------------

/** Smooth correlated bivariate Gaussian density surface for 3D probability stages. */
function bivGauss(x: number, y: number, peak = 1.55, sx = 0.82, sy = 0.82, rho = 0.28): number {
  const u = x / sx;
  const v = y / sy;
  const q = (u * u - 2 * rho * u * v + v * v) / (2 * (1 - rho * rho));
  return peak * Math.exp(-q);
}

/** Bimodal asymmetric joint density for Tsitsiklis's marginal shadow proof (s20). */
function bimodalJoint(x: number, y: number): number {
  const g1 = 1.32 * Math.exp(-0.95 * ((x + 0.42) * (x + 0.42) + (y + 0.28) * (y + 0.28)));
  const g2 = 1.02 * Math.exp(-1.15 * ((x - 0.52) * (x - 0.52) + (y - 0.36) * (y - 0.36)));
  return g1 + g2;
}

/** Exact analytical y-marginal of bimodalJoint (scaled cleanly to [0, 1.5] display height). */
function bimodalMarginalX(x: number): number {
  const m1 = 1.32 * Math.sqrt(Math.PI / 0.95) * Math.exp(-0.95 * (x + 0.42) * (x + 0.42));
  const m2 = 1.02 * Math.sqrt(Math.PI / 1.15) * Math.exp(-1.15 * (x - 0.52) * (x - 0.52));
  return (m1 + m2) * 0.46;
}

/** Factorizable tensor-product marginals for Act 3 -> Act 4 independence bridge (s24). */
function indepFx(x: number): number {
  return 1.24 * Math.exp(-0.88 * x * x);
}

function indepFy(y: number): number {
  return (
    1.18 *
    (0.82 * Math.exp(-3.4 * (y + 0.56) * (y + 0.56)) +
      0.72 * Math.exp(-3.4 * (y - 0.56) * (y - 0.56)))
  );
}

/** Organic lobed 2D footprint S for 2D uniform plateau (s21). */
function organicRadius(th: number): number {
  return 1.06 + 0.17 * Math.cos(2 * th - 0.4) + 0.11 * Math.sin(3 * th + 0.6);
}

/** Project a 3D polygon onto the 2D canvas and draw via g.poly (clamped cleanly above subtitle band). */
function drawPoly3D(
  g: Stage,
  cam: Cam3D,
  pts3: readonly Vec3[],
  opts: {
    fill?: string;
    fill2?: string;
    line?: string;
    st?: number;
    a?: number;
    fillAlpha?: number;
    glow?: number;
    main?: boolean;
  },
): void {
  const a = opts.a ?? 1;
  if (a <= 0.008 || pts3.length < 3) return;
  const pts2: Point[] = [];
  for (const p of pts3) {
    const pr = cam.project(p);
    if (!pr.visible || pr.y > 865) return;
    pts2.push([pr.x, pr.y]);
  }
  if (pts2.length >= 3) g.poly(pts2, opts);
}

/** Crisp 3D coordinate axis labels projected safely outside the 3D grid perimeter. */
function drawAxesLabels3D(
  g: Stage,
  cam: Cam3D,
  a: number,
  {
    xLabel = 'x',
    yLabel = 'y',
    zLabel = 'f_{X,Y}',
    xColor = P.cyan as string,
    yColor = P.green as string,
    zColor = P.gold as string,
    zTop = 1.94,
  } = {},
): void {
  if (a <= 0.01) return;
  const pX = cam.project([1.72, -1.5, 0]);
  const pY = cam.project([-1.5, 1.72, 0]);
  const pZ = cam.project([-1.5, -1.5, zTop]);
  if (pX.visible && pX.y <= 850) {
    g.tex(`\\textcolor{${xColor}}{${xLabel}}`, pX.x, pX.y, 24, 'formula', {a});
  }
  if (pY.visible && pY.y <= 850) {
    g.tex(`\\textcolor{${yColor}}{${yLabel}}`, pY.x, pY.y, 24, 'formula', {a});
  }
  if (pZ.visible && pZ.y <= 850) {
    g.tex(`\\textcolor{${zColor}}{${zLabel}}`, pZ.x, pZ.y, 24, 'formula', {a});
  }
}

/** Illuminated 3D vertical rectangular prism rising from z=0 to z=height (100% g.poly + drawCurve3D). */
function drawPrism3D(
  g: Stage,
  cam: Cam3D,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  height: number,
  color: string,
  a: number,
): void {
  if (a <= 0.01 || height <= 0.005) return;
  const b0: Vec3 = [x0, y0, 0.01];
  const b1: Vec3 = [x1, y0, 0.01];
  const b2: Vec3 = [x1, y1, 0.01];
  const b3: Vec3 = [x0, y1, 0.01];
  const t0: Vec3 = [x0, y0, height];
  const t1: Vec3 = [x1, y0, height];
  const t2: Vec3 = [x1, y1, height];
  const t3: Vec3 = [x0, y1, height];

  // Floor footprint glow
  drawPoly3D(g, cam, [b0, b1, b2, b3], {fill: color, fillAlpha: 0.42, line: color, st: 1.8, a, glow: 6, main: false});

  // Painter-sorted 4 vertical faces + roof cap
  const faces: {pts: Vec3[]; fillAlpha: number}[] = [
    {pts: [b0, b1, t1, t0], fillAlpha: 0.34},
    {pts: [b1, b2, t2, t1], fillAlpha: 0.28},
    {pts: [b2, b3, t3, t2], fillAlpha: 0.26},
    {pts: [b3, b0, t0, t3], fillAlpha: 0.32},
    {pts: [t0, t1, t2, t3], fillAlpha: 0.62},
  ];
  const sorted = faces
    .map((f) => {
      const ds = f.pts.map((p) => cam.project(p).depth);
      const depth = ds.reduce((s, d) => s + d, 0) / ds.length;
      return {...f, depth};
    })
    .sort((u, v) => v.depth - u.depth);

  for (const f of sorted) {
    drawPoly3D(g, cam, f.pts, {fill: color, fillAlpha: f.fillAlpha, line: color, st: 1.6, a, glow: 6, main: true});
  }
}

/** Extrude a vertical translucent curtain wall from z=0 up to z=zFn(x,y) along a 2D curve in the xy-plane. */
function drawCurtainWall3D(
  g: Stage,
  cam: Cam3D,
  xyPts: readonly [number, number][],
  zFn: (x: number, y: number) => number,
  color: string,
  {a = 1, fillAlpha = 0.28, edgeSt = 2.4, glow = 8}: {a?: number; fillAlpha?: number; edgeSt?: number; glow?: number} = {},
): void {
  if (a <= 0.01 || xyPts.length < 2) return;
  const quads: {pts: Vec3[]; depth: number}[] = [];
  const topCurve: Vec3[] = [];
  const botCurve: Vec3[] = [];
  for (let i = 0; i < xyPts.length; i++) {
    const [x, y] = xyPts[i];
    const z = Math.max(0.01, zFn(x, y));
    botCurve.push([x, y, 0.01]);
    topCurve.push([x, y, z]);
    if (i > 0) {
      const [px, py] = xyPts[i - 1];
      const pz = Math.max(0.01, zFn(px, py));
      const pts: Vec3[] = [
        [px, py, 0.01],
        [x, y, 0.01],
        [x, y, z],
        [px, py, pz],
      ];
      const d = pts.reduce((s, p) => s + cam.project(p).depth, 0) * 0.25;
      quads.push({pts, depth: d});
    }
  }
  quads.sort((u, v) => v.depth - u.depth);
  for (const q of quads) {
    drawPoly3D(g, cam, q.pts, {fill: color, fillAlpha, a, st: 0, main: false});
  }
  drawCurve3D(g, cam, botCurve, color, {st: edgeSt * 0.75, a: a * 0.78, glow: glow * 0.5});
  drawCurve3D(g, cam, topCurve, color, {st: edgeSt, a: a * 0.96, glow});
}

/** Draw a subtle shaded 2D area polygon beneath a 2D curve on Axes2D. */
function drawAreaUnderCurve2D(
  g: Stage,
  ax: ReturnType<typeof createAxes2D>,
  fn: (x: number) => number,
  xStart: number,
  xEnd: number,
  color: string,
  {steps = 64, fillAlpha = 0.26, a = 1}: {steps?: number; fillAlpha?: number; a?: number} = {},
): void {
  if (a <= 0.01 || xEnd <= xStart + 1e-4) return;
  const pts: Point[] = [[ax.px(xStart), ax.py(0)]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xStart, xEnd, i / steps);
    pts.push([ax.px(xv), Math.max(48, Math.min(865, ax.py(fn(xv))))]);
  }
  pts.push([ax.px(xEnd), ax.py(0)]);
  g.poly(pts, {fill: color, fillAlpha, a, st: 0, main: false});
}

// ---------------------------------------------------------------------------
// Act 3 Scenes (s17 .. s24)
// ---------------------------------------------------------------------------

const SCENES: Record<string, Draw> = {
  // -------------------------------------------------------------------------
  // s17: Lifting 1D Density into a 3D Joint PDF Mountain + Infinitesimal delta^2 Pillar
  // -------------------------------------------------------------------------
  s17_lift_to_multivariate: (g, b) => {
    const intro = b.intro(0.5);
    const tPlane = on(b, 'planeLift', 54);
    const tDarts = on(b, 'darts', 60);
    const tCurve1d = on(b, 'curve1d', 52);
    const tSurf = on(b, 'surface3d', 72);
    const tHeight = on(b, 'heightRate', 48);
    const tPillar = on(b, 'deltaPillar', 60);

    // Deterministic yaw glide only during 3D surface emergence (zero idle drift)
    const cam = makeCam3D({
      cx: 670,
      cy: 565,
      scale: 775,
      yaw: mix(-0.82, -0.54, ease(tSurf)),
      pitch: 0.48,
    });

    // Top Hero Equation: smooth phaseSwap from 1D density to 2D Joint PDF
    const [out1d, in2d] = phaseSwap(on(b, 'surface3d', 54));
    if (tCurve1d > 0.005 && out1d > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{f_X(x)} \\quad \\text{(probability per unit length)}`,
        960,
        92,
        36,
        'formula',
        {a: clamp(tCurve1d * 1.5) * out1d, write: tCurve1d, glow: 8},
      );
    }
    if (in2d > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{f_{X,Y}(x,y)} \\quad \\text{(Joint PDF: probability per unit area)}`,
        960,
        92,
        36,
        'formula',
        {a: in2d, glow: 8},
      );
    }

    // 1D baseline along x-axis on intro, expanding into 3D grid & axes at planeLift
    drawGrid3D(g, cam, {
      xRange: [-1.5, 1.5],
      yRange: [-1.5, 1.5],
      z: 0,
      stepX: 0.5,
      stepY: 0.5,
      color: P.axis,
      borderColor: P.blue,
      a: intro * tPlane * 0.3,
      borderAlpha: intro * tPlane * 0.72,
    });
    drawAxes3D(g, cam, {
      xRange: [-1.5, 1.5],
      yRange: [-1.5, 1.5],
      zRange: [0, 1.75],
      a: intro * (0.28 + 0.62 * tPlane),
      main: true,
    });
    drawAxesLabels3D(g, cam, intro * tPlane * 0.92, {zTop: 1.92});

    // Scattered dart landings on xy-floor (fading out smoothly as mountain rises)
    const dartFade = tDarts * (1 - ease(tSurf * 1.2));
    if (dartFade > 0.01) {
      const dartPts: readonly [number, number][] = [
        [-0.42, 0.35],
        [0.58, -0.22],
        [0.12, 0.64],
        [-0.75, -0.45],
        [0.34, 0.28],
        [-0.18, -0.62],
        [0.82, 0.44],
        [-0.64, 0.72],
        [0.05, -0.12],
        [-0.28, 0.14],
        [0.45, -0.58],
        [-0.92, 0.18],
      ];
      dartPts.forEach(([dx, dy], idx) => {
        const dp = ease(clamp(tDarts * 1.8 - idx * 0.07)) * (1 - ease(tSurf * 1.2));
        if (dp <= 0.01) return;
        const pr = cam.project([dx, dy, 0.02]);
        if (pr.visible && pr.y <= 855) {
          drawGlowDot(g, pr.x, pr.y, 5.2, idx % 3 === 0 ? P.gold : P.lightCyan, {a: dp * 0.9, glow: 8});
        }
      });
    }

    // 1D Gaussian curve standing vertically along y=0 (lifted into 3D mountain at surface3d)
    const a1dCurve = tCurve1d * (1 - ease(tSurf * 1.15));
    if (a1dCurve > 0.01) {
      const curvePts: Vec3[] = [];
      const fillPts: Vec3[] = [[-1.45, 0, 0.01]];
      for (let i = 0; i <= 56; i++) {
        const xv = mix(-1.45, 1.45, i / 56);
        const zv = 1.35 * Math.exp(-0.85 * xv * xv);
        curvePts.push([xv, 0, zv]);
        fillPts.push([xv, 0, zv]);
      }
      fillPts.push([1.45, 0, 0.01]);
      drawPoly3D(g, cam, fillPts, {fill: P.cyan, fillAlpha: 0.24, a: a1dCurve, main: false});
      drawCurve3D(g, cam, curvePts, P.cyan, {st: 3.4, a: a1dCurve, glow: 10, main: true});
    }

    // 3D Bivariate Gaussian Mountain rising smoothly from floor
    const zScale = ease(tSurf);
    if (zScale > 0.01) {
      drawSurface3D(
        g,
        cam,
        (u, v) => bivGauss(u, v, 1.56, 0.78, 0.78, 0.3) * zScale,
        [-1.45, 1.45],
        [-1.45, 1.45],
        {
          nu: 20,
          nv: 20,
          color: P.blue,
          color2: P.cyan,
          wireColor: P.lightCyan,
          wireSt: 0.75,
          a: tSurf * 0.68,
          yMaxScreen: 860,
          main: true,
        },
      );
    }

    // Glowing infinitesimal delta x delta pillar at (0.36, 0.26) rising to height f(x,y)
    const px0 = 0.22;
    const px1 = 0.52;
    const py0 = 0.12;
    const py1 = 0.42;
    const xc = (px0 + px1) * 0.5;
    const yc = (py0 + py1) * 0.5;
    const hVal = bivGauss(xc, yc, 1.56, 0.78, 0.78, 0.3);

    if (tPillar > 0.01) {
      const hCur = hVal * ease(tPillar);
      drawPrism3D(g, cam, px0, px1, py0, py1, hCur, P.gold, tPillar * 0.96);

      // Callout arc from top of golden pillar to right-side volume formula
      const pTop = cam.project([px1, yc, hCur]);
      if (pTop.visible) {
        drawCalloutArc(g, [pTop.x + 8, pTop.y - 4], [1268, 520], {
          bend: -0.18,
          color: P.gold,
          st: 2.2,
          a: tPillar * 0.9,
          t: ease(tPillar),
          glow: 8,
        });
      }
    }

    // Right-side clean geometric annotations (strictly sparse, y <= 840)
    if (tHeight > 0.01) {
      safeText(g, 'Height = Local Density', 1500, 290, 24, 'anchor', {
        color: P.lightCyan,
        a: tHeight,
        weight: 700,
      });
      g.tex(`\\textcolor{${P.cyan}}{f_{X,Y}(x,y)} \\ge 0`, 1500, 360, 34, 'formula', {
        a: clamp(tHeight * 1.5),
        write: tHeight,
        glow: 6,
      });
    }

    if (tPillar > 0.01) {
      safeText(g, 'Infinitesimal Patch', 1500, 480, 24, 'anchor', {
        color: P.gold,
        a: tPillar,
        weight: 700,
      });
      g.tex(
        `\\text{Volume} \\approx \\textcolor{${P.cyan}}{f_{X,Y}(x,y)}\\,\\textcolor{${P.gold}}{\\delta^2}`,
        1500,
        556,
        34,
        'formula',
        {a: clamp(tPillar * 1.5), write: tPillar, glow: 8},
      );
      drawBrace(g, 1300, 1700, 614, {dir: 'down', depth: 16, color: P.gold, a: tPillar * 0.85});
      g.tex(`\\text{Base}\\; \\textcolor{${P.gold}}{\\delta \\times \\delta}`, 1500, 672, 26, 'formula', {
        color: P.gloss,
        a: tPillar * 0.92,
      });
    }
  },

  // -------------------------------------------------------------------------
  // s18: Events as 3D Volumes Under the Joint Surface + Axioms + Zero-Area Curve
  // -------------------------------------------------------------------------
  s18_joint_pdf_volume: (g, b) => {
    const intro = b.intro(0.5);
    const tReg = on(b, 'regionB', 54);
    const tRibs = on(b, 'volumeRibs', 64);
    const tEq = on(b, 'doubleInt', 52);
    const tAx1 = on(b, 'axioms', 48);
    const tTot = on(b, 'totalVol', 52);
    const tZero = on(b, 'zeroCurve', 56);

    const cam = makeCam3D({
      cx: 660,
      cy: 565,
      scale: 775,
      yaw: mix(-0.78, -0.48, ease(tRibs)),
      pitch: 0.48,
    });

    // Hero double-integral formula at top
    if (tEq > 0.005) {
      g.tex(
        `P\\bigl((X,Y)\\in \\textcolor{${P.gold}}{B}\\bigr) = \\iint_{\\textcolor{${P.gold}}{B}} \\textcolor{${P.cyan}}{f_{X,Y}(x,y)}\\,dx\\,dy`,
        960,
        92,
        40,
        'formula',
        {a: clamp(tEq * 1.5), write: tEq, glow: 8},
      );
    }

    // 3D base grid + axes
    drawGrid3D(g, cam, {
      xRange: [-1.5, 1.5],
      yRange: [-1.5, 1.5],
      z: 0,
      stepX: 0.5,
      stepY: 0.5,
      color: P.axis,
      borderColor: P.blue,
      a: intro * 0.28,
      borderAlpha: intro * 0.72,
    });
    drawAxes3D(g, cam, {
      xRange: [-1.5, 1.5],
      yRange: [-1.5, 1.5],
      zRange: [0, 1.75],
      a: intro * 0.88,
      main: true,
    });
    drawAxesLabels3D(g, cam, intro * 0.92, {zTop: 1.92});

    // 3D joint surface (softly brightens during totalVol normalization)
    const fSurf = (u: number, v: number) => bivGauss(u, v, 1.55, 0.8, 0.8, 0.26);
    const [aBlue, aGoldBoost] = crossfade(tTot * (1 - tZero));
    drawSurface3D(g, cam, fSurf, [-1.45, 1.45], [-1.45, 1.45], {
      nu: 18,
      nv: 18,
      color: P.blue,
      color2: P.cyan,
      wireColor: P.lightCyan,
      wireSt: 0.75,
      a: intro * (0.48 * aBlue + 0.68 * aGoldBoost),
      yMaxScreen: 860,
      main: true,
    });

    // Glowing elliptical floor patch B + vertical golden volume ribs + golden roof
    const regDim = mix(1, 0.22, ease(tZero));
    const bx = 0.28;
    const by = 0.22;
    const rx = 0.56;
    const ry = 0.44;
    if (tReg > 0.01) {
      const segs = 36;
      const floorPts: Vec3[] = [];
      const xyPts: [number, number][] = [];
      const roofPts: Vec3[] = [];
      for (let i = 0; i <= segs; i++) {
        const th = (i / segs) * Math.PI * 2;
        const x = bx + Math.cos(th) * rx;
        const y = by + Math.sin(th) * ry;
        xyPts.push([x, y]);
        floorPts.push([x, y, 0.015]);
        roofPts.push([x, y, fSurf(x, y) + 0.015]);
      }

      // Floor region B
      drawPoly3D(g, cam, floorPts, {
        fill: P.gold,
        fillAlpha: 0.34,
        line: P.gold,
        st: 2.4,
        a: tReg * regDim,
        glow: 8,
        main: false,
      });

      // Region B label on floor
      const pB = cam.project([bx, by, 0.02]);
      if (pB.visible && pB.y <= 850) {
        g.tex(`\\textcolor{${P.gold}}{B}`, pB.x, pB.y, 26, 'formula', {a: tReg * regDim, glow: 6});
      }

      // Vertical golden volume ribs + translucent wall + golden roof cap
      if (tRibs > 0.01) {
        const ribA = tRibs * regDim;
        const ribH = ease(tRibs);
        drawCurtainWall3D(g, cam, xyPts, (x, y) => fSurf(x, y) * ribH, P.gold, {
          a: ribA * 0.72,
          fillAlpha: 0.22,
          edgeSt: 2.2,
          glow: 8,
        });

        // 12 vertical glowing ribs connecting B up to surface
        for (let k = 0; k < 12; k++) {
          const th = (k / 12) * Math.PI * 2;
          const x = bx + Math.cos(th) * rx;
          const y = by + Math.sin(th) * ry;
          const z = fSurf(x, y) * ribH;
          drawCurve3D(g, cam, [[x, y, 0.015], [x, y, z]], P.gold, {
            st: 2.0,
            a: ribA * 0.88,
            glow: 6,
          });
        }

        // Translucent golden roof cap on surface above B
        const roofScaled: Vec3[] = roofPts.map(([x, y, z]) => [x, y, z * ribH]);
        drawPoly3D(g, cam, roofScaled, {
          fill: P.gold,
          fillAlpha: 0.36,
          line: P.gold,
          st: 2.2,
          a: ribA * 0.92,
          glow: 8,
          main: true,
        });
      }
    }

    // Zero-area 1D coral curve & single dot on floor with razor-thin curtain
    if (tZero > 0.01) {
      const cPts: [number, number][] = [];
      for (let i = 0; i <= 32; i++) {
        const xv = mix(-1.15, 0.95, i / 32);
        const yv = -0.78 + 0.32 * xv * xv;
        cPts.push([xv, yv]);
      }
      drawCurtainWall3D(g, cam, cPts, (x, y) => fSurf(x, y) * ease(tZero), P.coral, {
        a: tZero * 0.9,
        fillAlpha: 0.18,
        edgeSt: 2.6,
        glow: 10,
      });
      const pDot = cam.project([-0.1, -0.78, 0.02]);
      if (pDot.visible) {
        drawGlowDot(g, pDot.x, pDot.y, 6, P.coral, {a: tZero, glow: 12});
        drawCalloutArc(g, [pDot.x + 12, pDot.y + 4], [1265, 675], {
          bend: 0.16,
          color: P.coral,
          st: 2.0,
          a: tZero * 0.88,
          t: ease(tZero),
          glow: 6,
        });
      }
    }

    // Right column: Axioms & Zero-Area Sets (well-spaced, y <= 760)
    if (tAx1 > 0.01) {
      safeText(g, 'Joint PDF Axioms', 1500, 260, 24, 'anchor', {
        color: P.gloss,
        a: tAx1,
        weight: 700,
      });
      g.tex(`\\textcolor{${P.green}}{f_{X,Y}(x,y) \\ge 0}`, 1500, 340, 32, 'formula', {
        a: clamp(tAx1 * 1.5),
        write: tAx1,
        glow: 6,
      });
    }

    if (tTot > 0.01) {
      g.tex(
        `\\iint_{\\mathbb{R}^2} \\textcolor{${P.cyan}}{f_{X,Y}(x,y)}\\,dx\\,dy = \\textcolor{${P.gold}}{1}`,
        1500,
        465,
        32,
        'formula',
        {a: clamp(tTot * 1.5), write: tTot, glow: 8},
      );
    }

    if (tZero > 0.01) {
      safeText(g, 'Zero 2D Area', 1500, 610, 24, 'anchor', {
        color: P.coral,
        a: tZero,
        weight: 700,
      });
      g.tex(
        `P\\bigl((X,Y)\\in \\text{1D curve}\\bigr) = \\textcolor{${P.coral}}{0}`,
        1500,
        680,
        28,
        'formula',
        {a: clamp(tZero * 1.5), write: tZero, glow: 6},
      );
    }
  },

  // -------------------------------------------------------------------------
  // s19: Joint Expectation & Linearity (3D Surface + Floating Luminous Equations + Braces)
  // -------------------------------------------------------------------------
  s19_joint_expectation: (g, b) => {
    const intro = b.intro(0.5);
    const tEv = on(b, 'evRule', 48);
    const tEx = on(b, 'examples', 48);
    const tSum = on(b, 'exSum', 42);
    const tProd = on(b, 'exProd', 42);
    const tRad = on(b, 'exRad', 42);
    const tInt = on(b, 'integralEq', 54);
    const tLin = on(b, 'linearity', 54);
    const tLinEq = on(b, 'linFormula', 54);
    const tMir = on(b, 'discreteMirror', 52);

    const cam = makeCam3D({
      cx: 560,
      cy: 575,
      scale: 730,
      yaw: mix(-0.76, -0.52, ease(tLin)),
      pitch: 0.47,
    });

    // Top Hero Equation: clean phaseSwap from anchor title to grand 2D Expected Value Rule
    const [outTop, inTop] = phaseSwap(tInt);
    if (tEv > 0.005 && outTop > 0.005) {
      safeText(g, '2D Expected Value Rule', 960, 96, 34, 'anchor', {
        color: P.gold,
        a: tEv * outTop,
        weight: 700,
      });
    }
    if (inTop > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{\\mathbb{E}[g(X,Y)]} = \\iint_{\\mathbb{R}^2} \\textcolor{${P.green}}{g(x,y)}\\,\\textcolor{${P.cyan}}{f_{X,Y}(x,y)}\\,dx\\,dy`,
        960,
        96,
        40,
        'formula',
        {a: inTop, glow: 8},
      );
    }

    // Left 3D Stage: joint density surface + weighted radial floor rings + center-of-mass plumb line
    drawGrid3D(g, cam, {
      xRange: [-1.5, 1.5],
      yRange: [-1.5, 1.5],
      z: 0,
      stepX: 0.5,
      stepY: 0.5,
      color: P.axis,
      borderColor: P.blue,
      a: intro * 0.28,
      borderAlpha: intro * 0.7,
    });
    drawAxes3D(g, cam, {
      xRange: [-1.5, 1.5],
      yRange: [-1.5, 1.5],
      zRange: [0, 1.75],
      a: intro * 0.88,
      main: true,
    });
    drawAxesLabels3D(g, cam, intro * 0.9, {zTop: 1.92});

    const fSurf = (u: number, v: number) => bivGauss(u - 0.15, v - 0.1, 1.52, 0.82, 0.82, 0.22);
    drawSurface3D(g, cam, fSurf, [-1.45, 1.45], [-1.45, 1.45], {
      nu: 18,
      nv: 18,
      color: P.blue,
      color2: P.cyan,
      wireColor: P.lightCyan,
      wireSt: 0.72,
      a: intro * 0.62,
      yMaxScreen: 860,
      main: true,
    });

    // Radial weighting rings on floor illustrating g(x,y) weighting across R^2
    if (tRad > 0.01) {
      const radii = [0.45, 0.9, 1.32];
      radii.forEach((r, idx) => {
        const ring: Vec3[] = [];
        for (let i = 0; i <= 40; i++) {
          const th = (i / 40) * Math.PI * 2;
          ring.push([Math.cos(th) * r, Math.sin(th) * r, 0.015]);
        }
        drawCurve3D(g, cam, ring, idx === 1 ? P.purple : P.green, {
          st: idx === 1 ? 2.2 : 1.5,
          a: tRad * (idx === 1 ? 0.82 : 0.48),
          dashed: idx !== 1,
          glow: idx === 1 ? 6 : 0,
        });
      });
    }

    // Center-of-mass plumb line dropping from peak (0.15, 0.10) to floor centroid
    if (tInt > 0.01) {
      const zPeak = fSurf(0.15, 0.1);
      drawCurve3D(g, cam, [[0.15, 0.1, 0.015], [0.15, 0.1, zPeak]], P.gold, {
        st: 2.8,
        a: tInt * 0.92,
        dashed: true,
        glow: 8,
      });
      const pFloor = cam.project([0.15, 0.1, 0.015]);
      const pTop = cam.project([0.15, 0.1, zPeak]);
      if (pFloor.visible) drawGlowDot(g, pFloor.x, pFloor.y, 6.5, P.gold, {a: tInt, glow: 12});
      if (pTop.visible) drawGlowDot(g, pTop.x, pTop.y, 5.5, P.gold, {a: tInt, glow: 12});
    }

    // Right Stage (ZERO boxes!): phaseSwap between g(X,Y) examples and Linearity + Discrete Mirror
    const [outEx, inLin] = phaseSwap(tLin);

    if (tEx > 0.005 && outEx > 0.005) {
      safeText(g, 'Functions of (X, Y)', 1420, 250, 26, 'anchor', {
        color: P.green,
        a: tEx * outEx,
        weight: 700,
      });

      if (tSum > 0.005) {
        drawGlowDot(g, 1215, 345, 5.5, P.green, {a: tSum * outEx, glow: 10});
        g.tex(`g(X,Y) = \\textcolor{${P.green}}{X + Y}`, 1245, 345, 32, 'formula', {
          align: 'left',
          a: clamp(tSum * 1.5) * outEx,
          write: tSum,
          glow: 6,
        });
      }
      if (tProd > 0.005) {
        drawGlowDot(g, 1215, 445, 5.5, P.gold, {a: tProd * outEx, glow: 10});
        g.tex(`g(X,Y) = \\textcolor{${P.gold}}{X \\cdot Y}`, 1245, 445, 32, 'formula', {
          align: 'left',
          a: clamp(tProd * 1.5) * outEx,
          write: tProd,
          glow: 6,
        });
      }
      if (tRad > 0.005) {
        drawGlowDot(g, 1215, 550, 5.5, P.purple, {a: tRad * outEx, glow: 10});
        g.tex(`g(X,Y) = \\textcolor{${P.purple}}{\\sqrt{X^2 + Y^2}}`, 1245, 550, 32, 'formula', {
          align: 'left',
          a: clamp(tRad * 1.5) * outEx,
          write: tRad,
          glow: 6,
        });
      }

      // Golden brace & callout arc linking examples to g(x,y) in top integral
      if (tInt > 0.01) {
        drawBrace(g, 1200, 1650, 625, {dir: 'down', depth: 16, color: P.gold, a: tInt * outEx * 0.85});
        safeText(g, 'Weight Each Point', 1425, 682, 22, 'anchor', {
          color: P.gloss,
          a: tInt * outEx,
        });
        drawCalloutArc(g, [1045, 138], [1235, 250], {
          bend: 0.22,
          color: P.green,
          st: 2.0,
          a: tInt * outEx * 0.82,
          t: ease(tInt),
          glow: 6,
        });
      }
    }

    if (inLin > 0.005) {
      safeText(g, 'Linearity of Expectation', 1420, 275, 26, 'anchor', {
        color: P.gold,
        a: inLin,
        weight: 700,
      });

      if (tLinEq > 0.005) {
        g.tex(
          `\\mathbb{E}[\\textcolor{${P.cyan}}{aX} + \\textcolor{${P.green}}{bY} + \\textcolor{${P.purple}}{c}]`,
          1420,
          365,
          34,
          'formula',
          {a: clamp(tLinEq * 1.5) * inLin, write: tLinEq, glow: 8},
        );
        g.tex(
          `= \\textcolor{${P.cyan}}{a\\,\\mathbb{E}[X]} + \\textcolor{${P.green}}{b\\,\\mathbb{E}[Y]} + \\textcolor{${P.purple}}{c}`,
          1420,
          450,
          34,
          'formula',
          {a: clamp(tLinEq * 1.5) * inLin, write: tLinEq, glow: 8},
        );
        drawBrace(g, 1175, 1665, 505, {dir: 'down', depth: 16, color: P.gold, a: tLinEq * inLin * 0.88});
        safeText(g, 'No Independence Required', 1420, 562, 22, 'anchor', {
          color: P.gold,
          a: tLinEq * inLin,
          weight: 700,
        });
      }

      if (tMir > 0.005) {
        g.tex(
          `\\sum_x \\sum_y \\;\\longrightarrow\\; \\iint_{\\mathbb{R}^2} dx\\,dy`,
          1420,
          705,
          34,
          'formula',
          {color: P.lightCyan, a: clamp(tMir * 1.5) * inLin, write: tMir, glow: 8},
        );
        drawCalloutArc(g, [920, 585], [1165, 705], {
          bend: -0.18,
          color: P.lightCyan,
          st: 2.0,
          a: tMir * inLin * 0.85,
          t: ease(tMir),
          glow: 6,
        });
      }
    }
  },

  // -------------------------------------------------------------------------
  // s20: Tsitsiklis's Thin Delta-Strip Marginal Proof (3D Slab -> Live 2D Shadow Curve)
  // -------------------------------------------------------------------------
  s20_marginal_strip_proof: (g, b) => {
    const intro = b.intro(0.5);
    const tOne = on(b, 'oneHand', 50);
    const tStrip = on(b, 'strip2d', 56);
    const tInt = on(b, 'integrateStrip', 56);
    const tCancel = on(b, 'cancelDelta', 54);
    const tReset = on(b, 'marginalEq', 160);
    const tSweep = on(b, 'shadowSweep', 380);

    // Smooth continuous slab position: holds at -0.35 during proof, glides to -1.50, then sweeps -1.50 -> +1.50
    const xSlice = mix(mix(-0.35, -1.5, ease(tReset)), 1.5, ease(tSweep));
    const deltaW = 0.14;

    // 3-step mutually exclusive phaseSwap at top for Tsitsiklis's board derivation
    const [out1, in2] = phaseSwap(tInt);
    const [out2, in3] = phaseSwap(tCancel);

    if (tOne > 0.005 && out1 > 0.005) {
      g.tex(
        `P(x \\le X \\le x + \\delta) \\approx \\textcolor{${P.gold}}{f_X(x)}\\,\\textcolor{${P.cyan}}{\\delta}`,
        960,
        92,
        40,
        'formula',
        {a: clamp(tOne * 1.5) * out1, write: tOne, glow: 8},
      );
    }
    if (in2 > 0.005 && out2 > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{f_X(x)}\\,\\textcolor{${P.cyan}}{\\delta} \\approx \\textcolor{${P.cyan}}{\\delta}\\int_{-\\infty}^{\\infty} \\textcolor{${P.lightCyan}}{f_{X,Y}(x,y)}\\,dy`,
        960,
        92,
        40,
        'formula',
        {a: in2 * out2, glow: 8},
      );
    }
    if (in3 > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{f_X(x)} = \\int_{-\\infty}^{\\infty} \\textcolor{${P.cyan}}{f_{X,Y}(x,y)}\\,dy`,
        960,
        92,
        44,
        'formula',
        {a: in3, glow: 10},
      );
    }

    // LEFT STAGE: 3D Joint Surface + Glowing Cyan Vertical Delta-Slab
    const cam = makeCam3D({
      cx: 540,
      cy: 585,
      scale: 720,
      yaw: mix(-0.78, -0.58, ease(tStrip)),
      pitch: 0.46,
    });

    drawGrid3D(g, cam, {
      xRange: [-1.5, 1.5],
      yRange: [-1.5, 1.5],
      z: 0,
      stepX: 0.5,
      stepY: 0.5,
      color: P.axis,
      borderColor: P.blue,
      a: intro * 0.28,
      borderAlpha: intro * 0.72,
    });
    drawAxes3D(g, cam, {
      xRange: [-1.5, 1.5],
      yRange: [-1.5, 1.5],
      zRange: [0, 1.75],
      a: intro * 0.88,
      main: true,
    });
    drawAxesLabels3D(g, cam, intro * 0.9, {zTop: 1.92});

    drawSurface3D(g, cam, bimodalJoint, [-1.48, 1.48], [-1.48, 1.48], {
      nu: 18,
      nv: 18,
      color: P.blue,
      color2: P.cyan,
      wireColor: P.lightCyan,
      wireSt: 0.7,
      a: intro * 0.52,
      yMaxScreen: 860,
      main: true,
    });

    // Glowing cyan vertical delta-strip on floor + rising cross-sectional wall along y in [-1.48, 1.48]
    if (tStrip > 0.01) {
      const ySpan = 1.48 * ease(tStrip);
      const xL = Math.max(-1.5, xSlice - deltaW * 0.5);
      const xR = Math.min(1.5, xSlice + deltaW * 0.5);

      // Floor strip [xL, xR] x [-ySpan, +ySpan]
      drawPoly3D(
        g,
        cam,
        [
          [xL, -ySpan, 0.018],
          [xR, -ySpan, 0.018],
          [xR, ySpan, 0.018],
          [xL, ySpan, 0.018],
        ],
        {fill: P.cyan, fillAlpha: 0.42, line: P.cyan, st: 2.0, a: tStrip * 0.95, glow: 8, main: false},
      );

      // Vertical glowing cross-sectional wall rising from floor up to bimodalJoint(xSlice, y)
      const wallGrow = Math.max(ease(tStrip) * 0.35, ease(tInt));
      const sliceXY: [number, number][] = [];
      for (let i = 0; i <= 36; i++) {
        sliceXY.push([xSlice, mix(-ySpan, ySpan, i / 36)]);
      }
      drawCurtainWall3D(g, cam, sliceXY, (x, y) => bimodalJoint(x, y) * wallGrow, P.gold, {
        a: tStrip * 0.92,
        fillAlpha: 0.36,
        edgeSt: 3.0,
        glow: 10,
      });

      // Second thin parallel slice edge to emphasize slab thickness delta
      const sliceXY2: [number, number][] = sliceXY.map(([, y]) => [xR, y]);
      const topEdge2: Vec3[] = sliceXY2.map(([x, y]) => [x, y, bimodalJoint(x, y) * wallGrow]);
      drawCurve3D(g, cam, topEdge2, P.cyan, {st: 1.8, a: tStrip * 0.72, glow: 6});
    }

    // RIGHT STAGE: 2D Projected Marginal Shadow Curve f_X(x) building live!
    const ax = createAxes2D({
      x0: 1150,
      x1: 1805,
      y0: 765,
      y1: 300,
      xRange: [-1.6, 1.6],
      yRange: [0, 1.6],
    });

    if (tOne > 0.01) {
      drawAxes2D(g, ax, {
        a: tOne * 0.92,
        xTicks: [-1, 0, 1],
        yTicks: [0.5, 1.0, 1.5],
        xFmt: (v) => String(v),
        yFmt: (v) => v.toFixed(1),
        gridAlpha: 0.14,
        axisColor: P.gloss,
      });
      g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 36, ax.y0, 24, 'formula', {a: tOne * 0.92});
      g.tex(`\\textcolor{${P.gold}}{f_X(x)}`, ax.x0, ax.y1 - 36, 26, 'formula', {a: tOne * 0.92, glow: 6});

      // Subtle ghost outline of full marginal once derivation completes (before sweep finishes)
      const ghostA = tCancel * 0.22;
      if (ghostA > 0.01) {
        drawCurve2D(g, ax, bimodalMarginalX, {
          color: P.gold,
          st: 1.8,
          a: ghostA,
          dashed: true,
          glow: 0,
          xMin: -1.5,
          xMax: 1.5,
        });
      }

      // Highlighted infinitesimal strip f_X(x)*delta at active xSlice (drawn with g.poly)
      const hMarg = bimodalMarginalX(xSlice);
      const sx0 = ax.px(xSlice - deltaW * 0.5);
      const sx1 = ax.px(xSlice + deltaW * 0.5);
      const sy0 = ax.py(0);
      const sy1 = ax.py(hMarg);
      const stripBarA = tOne * (1 - ease(tSweep) * 0.15);
      g.poly(
        [
          [sx0, sy0],
          [sx1, sy0],
          [sx1, sy1],
          [sx0, sy1],
        ],
        {fill: P.gold, fillAlpha: 0.36, line: P.gold, st: 2.0, a: stripBarA, glow: 8, main: true},
      );
      drawGlowDot(g, ax.px(xSlice), sy1, 6.5, P.gold, {a: tOne, glow: 12});

      // Live swept marginal curve f_X(x) building left-to-right synced 1-to-1 with 3D slab sweep!
      if (tSweep > 0.008) {
        drawAreaUnderCurve2D(g, ax, bimodalMarginalX, -1.5, xSlice, P.gold, {
          steps: 56,
          fillAlpha: 0.22,
          a: tSweep,
        });
        drawCurve2D(g, ax, bimodalMarginalX, {
          color: P.gold,
          st: 3.8,
          a: 0.96,
          t: ease(tSweep),
          glow: 10,
          xMin: -1.5,
          xMax: 1.5,
        });
      }

      // Label above right plot
      safeText(g, 'Projected Shadow', 1478, 240, 24, 'anchor', {
        color: P.gold,
        a: tOne,
        weight: 700,
      });

      // Luminous projection arc connecting 3D cross-section wall to active 2D point
      if (tStrip > 0.05) {
        const pWall = cam.project([xSlice, 0, bimodalJoint(xSlice, 0) * 0.7]);
        if (pWall.visible) {
          drawCalloutArc(g, [pWall.x + 10, pWall.y], [ax.px(xSlice) - 10, sy1], {
            bend: -0.14,
            color: P.gold,
            st: 2.0,
            a: tStrip * 0.75,
            dashed: true,
            glow: 6,
          });
        }
      }
    }
  },

  // -------------------------------------------------------------------------
  // s21: 2D Uniform Plateau over Organic Footprint S & Area Ratios
  // -------------------------------------------------------------------------
  s21_uniform_2d_area_ratios: (g, b) => {
    const intro = b.intro(0.5);
    const tPlat = on(b, 'plateau', 60);
    const tHeight = on(b, 'heightC', 52);
    const tSub = on(b, 'subsetB', 60);
    const tRatio = on(b, 'areaRatio', 54);
    const tShapes = on(b, 'shapes', 54);

    const cam = makeCam3D({
      cx: 660,
      cy: 565,
      scale: 770,
      yaw: mix(-0.8, -0.48, ease(tSub)),
      pitch: 0.48,
    });

    // Top Hero Equation: phaseSwap from height normalization to Area(B)/Area(S)
    const [outC, inRatio] = phaseSwap(tRatio);
    if (tHeight > 0.005 && outC > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{c} \\cdot \\operatorname{Area}(\\textcolor{${P.cyan}}{S}) = 1 \\;\\Longrightarrow\\; \\textcolor{${P.gold}}{c} = \\frac{1}{\\operatorname{Area}(\\textcolor{${P.cyan}}{S})}`,
        960,
        92,
        38,
        'formula',
        {a: clamp(tHeight * 1.5) * outC, write: tHeight, glow: 8},
      );
    }
    if (inRatio > 0.005) {
      g.tex(
        `P\\bigl((X,Y)\\in \\textcolor{${P.green}}{B}\\bigr) = \\frac{\\operatorname{Area}(\\textcolor{${P.green}}{B})}{\\operatorname{Area}(\\textcolor{${P.cyan}}{S})}`,
        960,
        92,
        42,
        'formula',
        {a: inRatio, glow: 10},
      );
    }

    drawGrid3D(g, cam, {
      xRange: [-1.5, 1.5],
      yRange: [-1.5, 1.5],
      z: 0,
      stepX: 0.5,
      stepY: 0.5,
      color: P.axis,
      borderColor: P.blue,
      a: intro * 0.28,
      borderAlpha: intro * 0.72,
    });
    drawAxes3D(g, cam, {
      xRange: [-1.5, 1.5],
      yRange: [-1.5, 1.5],
      zRange: [0, 1.7],
      a: intro * 0.88,
      main: true,
    });
    drawAxesLabels3D(g, cam, intro * 0.9, {zLabel: 'c', zColor: P.gold, zTop: 1.88});

    // Organic footprint S on xy-floor + flat plateau at constant height c = 1.08
    const segs = 48;
    const sXY: [number, number][] = [];
    const sFloor: Vec3[] = [];
    const cMax = 1.08;
    const cCur = cMax * ease(tPlat);
    const sRoof: Vec3[] = [];
    for (let i = 0; i <= segs; i++) {
      const th = (i / segs) * Math.PI * 2;
      const r = organicRadius(th);
      const x = Math.cos(th) * r;
      const y = Math.sin(th) * r;
      sXY.push([x, y]);
      sFloor.push([x, y, 0.015]);
      sRoof.push([x, y, cCur]);
    }

    // Floor footprint S
    drawPoly3D(g, cam, sFloor, {
      fill: P.cyan,
      fillAlpha: 0.2,
      line: P.cyan,
      st: 2.4,
      a: intro * 0.94,
      glow: 8,
      main: false,
    });
    const pSLabel = cam.project([-0.72, 0.55, 0.02]);
    if (pSLabel.visible && pSLabel.y <= 850) {
      g.tex(`\\textcolor{${P.cyan}}{S}`, pSLabel.x, pSLabel.y, 26, 'formula', {a: intro * 0.92, glow: 6});
    }

    // Extruded cyan plateau wall + flat roof
    if (tPlat > 0.01) {
      drawCurtainWall3D(g, cam, sXY, () => cCur, P.cyan, {
        a: tPlat * 0.78,
        fillAlpha: 0.16,
        edgeSt: 2.2,
        glow: 6,
      });
      drawPoly3D(g, cam, sRoof, {
        fill: P.blue,
        fillAlpha: 0.34,
        line: P.lightCyan,
        st: 2.4,
        a: tPlat * 0.9,
        glow: 6,
        main: true,
      });

      // Subtle inner concentric rings on flat roof so 3D plane tilt reads immediately
      for (const frac of [0.4, 0.7]) {
        const innerRing: Vec3[] = sXY.map(([x, y]) => [x * frac, y * frac, cCur + 0.005]);
        drawCurve3D(g, cam, innerRing, P.lightCyan, {st: 1.0, a: tPlat * 0.26});
      }
    }

    // Glowing emerald sub-patch B inside S rising to exact plateau height c
    if (tSub > 0.01) {
      const bXY: [number, number][] = [];
      const bFloor: Vec3[] = [];
      const bRoof: Vec3[] = [];
      const bH = cCur * ease(tSub);
      for (let i = 0; i <= 32; i++) {
        const th = (i / 32) * Math.PI * 2;
        const x = 0.28 + Math.cos(th) * 0.44;
        const y = -0.14 + Math.sin(th) * 0.34;
        bXY.push([x, y]);
        bFloor.push([x, y, 0.02]);
        bRoof.push([x, y, bH + 0.012]);
      }
      drawPoly3D(g, cam, bFloor, {
        fill: P.green,
        fillAlpha: 0.42,
        line: P.green,
        st: 2.4,
        a: tSub,
        glow: 8,
        main: false,
      });
      drawCurtainWall3D(g, cam, bXY, () => bH, P.green, {
        a: tSub * 0.9,
        fillAlpha: 0.28,
        edgeSt: 2.4,
        glow: 8,
      });
      drawPoly3D(g, cam, bRoof, {
        fill: P.green,
        fillAlpha: 0.48,
        line: P.green,
        st: 2.4,
        a: tSub,
        glow: 10,
        main: true,
      });
      const pBLabel = cam.project([0.28, -0.14, bH + 0.04]);
      if (pBLabel.visible && pBLabel.y <= 850) {
        g.tex(`\\textcolor{${P.white}}{B}`, pBLabel.x, pBLabel.y, 26, 'formula', {a: tSub, glow: 8});
      }
    }

    // Vertical golden height marker along plateau rim
    if (tHeight > 0.01) {
      const rimX = organicRadius(0);
      const pBot = cam.project([rimX + 0.14, 0, 0]);
      const pTop = cam.project([rimX + 0.14, 0, cCur]);
      if (pBot.visible && pTop.visible) {
        g.line([pBot.x, pBot.y, pTop.x, pTop.y], P.gold, 2.6, tHeight * 0.95, true, false, false, 8);
        g.tex(`\\textcolor{${P.gold}}{c}`, pTop.x + 22, (pBot.y + pTop.y) * 0.5, 26, 'formula', {
          a: tHeight,
          glow: 6,
        });
      }
    }

    // Right Column: Uniform Density, Sub-region Volume & Pure Geometry Icons
    if (tHeight > 0.01) {
      safeText(g, 'Flat Plateau', 1500, 270, 24, 'anchor', {color: P.gold, a: tHeight, weight: 700});
      g.tex(`f_{X,Y}(x,y) = \\frac{1}{\\operatorname{Area}(S)}`, 1500, 355, 32, 'formula', {
        color: P.cyan,
        a: clamp(tHeight * 1.5),
        write: tHeight,
        glow: 6,
      });
    }

    if (tSub > 0.01) {
      safeText(g, 'Sub-Region Volume', 1500, 485, 24, 'anchor', {color: P.green, a: tSub, weight: 700});
      g.tex(
        `\\text{Vol}(B) = \\textcolor{${P.gold}}{c} \\cdot \\operatorname{Area}(\\textcolor{${P.green}}{B})`,
        1500,
        560,
        30,
        'formula',
        {a: clamp(tSub * 1.5), write: tSub, glow: 6},
      );
    }

    if (tShapes > 0.01) {
      const sy = 710;
      const r = 34;
      // Square icon (pure g.poly)
      g.poly(
        [
          [1370 - r, sy - r],
          [1370 + r, sy - r],
          [1370 + r, sy + r],
          [1370 - r, sy + r],
        ],
        {fill: P.cyan, fillAlpha: 0.22, line: P.cyan, st: 2.2, a: tShapes, glow: 6},
      );
      // Triangle icon
      g.poly(
        [
          [1500, sy - r],
          [1500 + r * 1.15, sy + r],
          [1500 - r * 1.15, sy + r],
        ],
        {fill: P.green, fillAlpha: 0.22, line: P.green, st: 2.2, a: tShapes, glow: 6},
      );
      // Disc icon
      const discPts: Point[] = [];
      for (let i = 0; i <= 32; i++) {
        const th = (i / 32) * Math.PI * 2;
        discPts.push([1630 + Math.cos(th) * r, sy + Math.sin(th) * r]);
      }
      g.poly(discPts, {fill: P.gold, fillAlpha: 0.22, line: P.gold, st: 2.2, a: tShapes, glow: 6});
      safeText(g, 'Pure Area Geometry', 1500, 795, 22, 'anchor', {color: P.lightCyan, a: tShapes});
    }
  },

  // -------------------------------------------------------------------------
  // s22: Romeo & Juliet Diagonal Meeting Ribbon (Crisp 2D Unit Square via g.path/g.poly)
  // -------------------------------------------------------------------------
  s22_romeo_juliet_band: (g, b) => {
    const intro = b.intro(0.5);
    const tSq = on(b, 'unitSquare', 52);
    const tWait = on(b, 'waitQuarter', 48);
    const tBand = on(b, 'diagBand', 68);
    const tMiss = on(b, 'missTriangles', 58);
    const tMerge = on(b, 'mergeSquare', 62);
    const tFinal = on(b, 'finalProb', 54);

    // Crisp 600x600 2D Unit Square [0,1]^2 on the left
    const ax = createAxes2D({
      x0: 255,
      x1: 855,
      y0: 785,
      y1: 185,
      xRange: [0, 1],
      yRange: [0, 1],
    });

    const tickFmt = (v: number): string => {
      if (Math.abs(v) < 0.01) return '0';
      if (Math.abs(v - 0.25) < 0.01) return '1/4';
      if (Math.abs(v - 0.5) < 0.01) return '1/2';
      if (Math.abs(v - 0.75) < 0.01) return '3/4';
      return '1';
    };

    drawAxes2D(g, ax, {
      a: intro * 0.94,
      xTicks: [0, 0.25, 0.5, 0.75, 1],
      yTicks: [0, 0.25, 0.5, 0.75, 1],
      xFmt: tickFmt,
      yFmt: tickFmt,
      gridAlpha: 0.14,
      axisColor: P.gloss,
    });

    // Axis labels
    g.tex(`\\textcolor{${P.cyan}}{X}`, ax.x1 + 36, ax.y0, 28, 'formula', {a: intro});
    safeText(g, 'Romeo', ax.x1 + 52, ax.y0 + 36, 20, 'anchor', {color: P.cyan, a: intro * 0.85});
    g.tex(`\\textcolor{${P.gold}}{Y}`, ax.x0, ax.y1 - 44, 28, 'formula', {a: intro});
    safeText(g, 'Juliet', ax.x0 - 76, ax.y1 - 42, 20, 'anchor', {color: P.gold, a: intro * 0.85});

    // Outer unit square border drawn via g.path
    const sqPts: Point[] = [
      [ax.px(0), ax.py(0)],
      [ax.px(1), ax.py(0)],
      [ax.px(1), ax.py(1)],
      [ax.px(0), ax.py(1)],
      [ax.px(0), ax.py(0)],
    ];
    if (tSq > 0.01) {
      g.poly(sqPts.slice(0, 4), {fill: P.blue, fillAlpha: 0.07, a: tSq, st: 0, main: false});
      g.path(sqPts, P.lightCyan, 2.4, tSq * 0.92, true, false, 6);
    }

    // Reference diagonal y = x
    if (tWait > 0.01) {
      const p0: Point = [ax.px(0), ax.py(0)];
      const p1: Point = [ax.px(ease(tWait)), ax.py(ease(tWait))];
      g.line([p0[0], p0[1], p1[0], p1[1]], P.gloss, 1.8, tWait * 0.55, false, false, true);
    }

    // Glowing emerald diagonal meeting band |X - Y| <= 1/4 sweeping smoothly along diagonal
    if (tBand > 0.01) {
      const prog = ease(tBand);
      // Clip hexagon progressively along s = x + y in [0, 2*prog] using clean parametric strip polygon
      const upperPts: Point[] = [];
      const lowerPts: Point[] = [];
      const steps = 40;
      for (let i = 0; i <= steps; i++) {
        const s = mix(0, 2 * prog, i / steps);
        // On line x + y = s, |x - y| <= 0.25 and 0 <= x,y <= 1
        // Upper-left boundary: y = min(1, x + 0.25) with x + y = s => y = min(1, (s + 0.25)/2), x = s - y
        const yU = Math.min(1, Math.min(s, (s + 0.25) * 0.5));
        const xU = s - yU;
        // Lower-right boundary: x = min(1, y + 0.25) with x + y = s => x = min(1, (s + 0.25)/2), y = s - x
        const xL = Math.min(1, Math.min(s, (s + 0.25) * 0.5));
        const yL = s - xL;
        upperPts.push([ax.px(xU), ax.py(yU)]);
        lowerPts.push([ax.px(xL), ax.py(yL)]);
      }
      const bandPoly: Point[] = [...upperPts, ...lowerPts.reverse()];
      g.poly(bandPoly, {fill: P.green, fillAlpha: 0.3, a: tBand, st: 0, main: true});

      // Crisp glowing boundary lines y = x + 1/4 and y = x - 1/4
      const uLineEnd = mix(0, 0.75, prog);
      g.line(
        [ax.px(0), ax.py(0.25), ax.px(uLineEnd), ax.py(uLineEnd + 0.25)],
        P.green,
        3.2,
        tBand * 0.96,
        false,
        true,
        false,
        10,
      );
      g.line(
        [ax.px(0.25), ax.py(0), ax.px(0.25 + uLineEnd), ax.py(uLineEnd)],
        P.green,
        3.2,
        tBand * 0.96,
        false,
        true,
        false,
        10,
      );

      // Center band inequality
      const bandTxtA = ease(clamp((tBand - 0.35) / 0.45));
      if (bandTxtA > 0.01) {
        g.tex(`|X - Y| \\le \\frac{1}{4}`, ax.px(0.5), ax.py(0.5), 28, 'formula', {
          color: P.white,
          a: bandTxtA,
          glow: 8,
        });
      }
    }

    // Two coral miss-triangles (legs = 3/4, each area 9/32, combined area 9/16)
    if (tMiss > 0.01) {
      const triTop: Point[] = [
        [ax.px(0), ax.py(0.25)],
        [ax.px(0), ax.py(1)],
        [ax.px(0.75), ax.py(1)],
      ];
      const triBot: Point[] = [
        [ax.px(0.25), ax.py(0)],
        [ax.px(1), ax.py(0)],
        [ax.px(1), ax.py(0.75)],
      ];
      g.poly(triTop, {fill: P.coral, fillAlpha: 0.32, line: P.coral, st: 2.6, a: tMiss, glow: 8, main: true});
      g.poly(triBot, {fill: P.coral, fillAlpha: 0.32, line: P.coral, st: 2.6, a: tMiss, glow: 8, main: true});

      // Crisp interior area labels inside the wide-open triangle centroids
      g.tex(`\\frac{9}{32}`, ax.px(0.24), ax.py(0.76), 28, 'formula', {color: P.coral, a: tMiss, glow: 6});
      g.tex(`\\frac{9}{32}`, ax.px(0.76), ax.py(0.24), 28, 'formula', {color: P.coral, a: tMiss, glow: 6});

      // Top horizontal brace for leg = 3/4
      drawBrace(g, ax.px(0), ax.px(0.75), ax.py(1) - 10, {
        dir: 'up',
        depth: 14,
        color: P.coral,
        a: tMiss * 0.92,
      });
      g.tex(`\\frac{3}{4}`, ax.px(0.375), ax.py(1) - 52, 24, 'formula', {color: P.coral, a: tMiss});

      // Right vertical bracket line + label for leg = 3/4
      const rxLine = ax.px(1) + 18;
      g.line([rxLine, ax.py(0), rxLine, ax.py(0.75)], P.coral, 2.2, tMiss * 0.85, false, false, false, 6);
      g.tex(`\\frac{3}{4}`, rxLine + 34, ax.py(0.375), 24, 'formula', {color: P.coral, a: tMiss});
    }

    // RIGHT PANEL: Clean algebraic deduction + animated triangle-merge square
    safeText(g, 'Romeo & Juliet', 1435, 160, 32, 'anchor', {color: P.gold, a: intro, weight: 700});

    if (tSq > 0.01) {
      g.tex(`X, Y \\sim \\operatorname{Uniform}[0, 1]`, 1435, 248, 30, 'formula', {
        color: P.cyan,
        a: clamp(tSq * 1.5),
        write: tSq,
        glow: 6,
      });
    }

    if (tBand > 0.01) {
      g.tex(
        `y = x - \\frac{1}{4}, \\quad y = x + \\frac{1}{4}`,
        1435,
        345,
        30,
        'formula',
        {color: P.green, a: clamp(tBand * 1.5), write: tBand, glow: 6},
      );
    }

    // Animated merging of the two coral 3/4 right triangles into a single (3/4)^2 = 9/16 square!
    if (tMiss > 0.01) {
      const m = ease(tMerge);
      const cxM = 1190;
      const cyM = 515;
      const s = 92;
      const sep = mix(22, 0, m);
      // Upper-left right triangle sliding in
      g.poly(
        [
          [cxM - s * 0.5 - sep, cyM - s * 0.5 - sep],
          [cxM + s * 0.5 - sep, cyM - s * 0.5 - sep],
          [cxM - s * 0.5 - sep, cyM + s * 0.5 - sep],
        ],
        {fill: P.coral, fillAlpha: 0.38, line: P.coral, st: 2.2, a: tMiss, glow: 6, main: true},
      );
      // Lower-right right triangle sliding in
      g.poly(
        [
          [cxM + s * 0.5 + sep, cyM + s * 0.5 + sep],
          [cxM - s * 0.5 + sep, cyM + s * 0.5 + sep],
          [cxM + s * 0.5 + sep, cyM - s * 0.5 + sep],
        ],
        {fill: P.coral, fillAlpha: 0.38, line: P.coral, st: 2.2, a: tMiss, glow: 6, main: true},
      );

      g.tex(
        `\\text{Miss} = \\left(\\frac{3}{4}\\right)^2 = \\textcolor{${P.coral}}{\\frac{9}{16}}`,
        1525,
        515,
        32,
        'formula',
        {a: clamp(tMiss * 1.5), write: tMiss, glow: 6},
      );
    }

    if (tFinal > 0.01) {
      g.tex(
        `P(\\text{meet}) = 1 - \\textcolor{${P.coral}}{\\frac{9}{16}} = \\textcolor{${P.green}}{\\frac{7}{16}} = \\textcolor{${P.gold}}{43.75\\%}`,
        1435,
        690,
        34,
        'formula',
        {a: clamp(tFinal * 1.5), write: tFinal, glow: 10},
      );
      drawBrace(g, 1140, 1730, 745, {dir: 'down', depth: 16, color: P.gold, a: tFinal * 0.9});
      safeText(g, 'Exact Meeting Probability', 1435, 804, 22, 'anchor', {
        color: P.gold,
        a: tFinal,
        weight: 700,
      });
    }
  },

  // -------------------------------------------------------------------------
  // s23: Joint CDF Sweeping Southwest Quadrant & Mixed Partial Derivative
  // -------------------------------------------------------------------------
  s23_joint_cdf_quadrant: (g, b) => {
    const intro = b.intro(0.5);
    const tDef = on(b, 'defCdf', 54);
    const tSw = on(b, 'swQuadrant', 60);
    const tSwSweep = on(b, 'swQuadrant', 190, 50);
    const tMarg = on(b, 'marginalLimit', 120);
    const tPart = on(b, 'mixedPartial', 110);

    // Smooth C1 corner anchor (xc, yc): sweeps SW quadrant -> sends y->+inf -> settles for mixed partial
    const xc = mix(-1.15, 0.38, ease(tSwSweep));
    const yc = mix(mix(mix(-1.15, 0.28, ease(tSwSweep)), 1.44, ease(tMarg)), 0.28, ease(tPart));

    const cam = makeCam3D({
      cx: 660,
      cy: 565,
      scale: 775,
      yaw: mix(-0.78, -0.52, ease(tPart)),
      pitch: 0.48,
    });

    // Top Hero Equation: 3-phase mutually exclusive phaseSwap
    const [out1, in2] = phaseSwap(on(b, 'marginalLimit', 54));
    const [out2, in3] = phaseSwap(on(b, 'mixedPartial', 54));

    if (tDef > 0.005 && out1 > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{F_{X,Y}(x,y)} = P(X \\le x,\\; Y \\le y) = \\int_{-\\infty}^{x}\\!\\int_{-\\infty}^{y} \\textcolor{${P.cyan}}{f_{X,Y}(u,v)}\\,dv\\,du`,
        960,
        92,
        34,
        'formula',
        {a: clamp(tDef * 1.5) * out1, write: tDef, glow: 8},
      );
    }
    if (in2 > 0.005 && out2 > 0.005) {
      g.tex(
        `\\lim_{y \\to +\\infty} \\textcolor{${P.gold}}{F_{X,Y}(x,y)} = \\textcolor{${P.green}}{F_X(x)}`,
        960,
        92,
        42,
        'formula',
        {a: in2 * out2, glow: 8},
      );
    }
    if (in3 > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{f_{X,Y}(x,y)} = \\frac{\\partial^2 \\textcolor{${P.gold}}{F_{X,Y}(x,y)}}{\\partial x\\,\\partial y}`,
        960,
        92,
        44,
        'formula',
        {a: in3, glow: 10},
      );
    }

    drawGrid3D(g, cam, {
      xRange: [-1.5, 1.5],
      yRange: [-1.5, 1.5],
      z: 0,
      stepX: 0.5,
      stepY: 0.5,
      color: P.axis,
      borderColor: P.blue,
      a: intro * 0.28,
      borderAlpha: intro * 0.72,
    });
    drawAxes3D(g, cam, {
      xRange: [-1.5, 1.5],
      yRange: [-1.5, 1.5],
      zRange: [0, 1.75],
      a: intro * 0.88,
      main: true,
    });
    drawAxesLabels3D(g, cam, intro * 0.9, {zTop: 1.92});

    // Full joint density mountain (translucent cool blue)
    const fSurf = (u: number, v: number) => bivGauss(u, v, 1.52, 0.82, 0.82, 0.24);
    drawSurface3D(g, cam, fSurf, [-1.45, 1.45], [-1.45, 1.45], {
      nu: 18,
      nv: 18,
      color: P.blue,
      color2: P.cyan,
      wireColor: P.lightCyan,
      wireSt: 0.65,
      a: intro * 0.42,
      yMaxScreen: 860,
      main: true,
    });

    // Luminous Southwest Quadrant [-1.45, xc] x [-1.45, yc] on floor + highlighted sub-volume above it!
    if (tSw > 0.01) {
      const quadDim = mix(1, 0.55, ease(tPart));
      drawPoly3D(
        g,
        cam,
        [
          [-1.45, -1.45, 0.016],
          [xc, -1.45, 0.016],
          [xc, yc, 0.016],
          [-1.45, yc, 0.016],
        ],
        {fill: P.gold, fillAlpha: 0.34, line: P.gold, st: 2.2, a: tSw * quadDim, glow: 8, main: false},
      );

      // Highlighted volume roof above the southwest quadrant
      if (xc > -1.35 && yc > -1.35) {
        drawSurface3D(g, cam, (u, v) => fSurf(u, v) + 0.018, [-1.45, xc], [-1.45, yc], {
          nu: 12,
          nv: 12,
          color: P.gold,
          color2: P.yellow,
          wireColor: P.gold,
          wireSt: 0.8,
          a: tSw * quadDim * 0.58,
          yMaxScreen: 860,
          main: true,
        });

        // Two golden vertical cut-walls along u = xc and v = yc
        const wallX: [number, number][] = [];
        const wallY: [number, number][] = [];
        for (let i = 0; i <= 20; i++) {
          wallX.push([xc, mix(-1.45, yc, i / 20)]);
          wallY.push([mix(-1.45, xc, i / 20), yc]);
        }
        drawCurtainWall3D(g, cam, wallX, fSurf, P.gold, {a: tSw * quadDim * 0.85, fillAlpha: 0.24, edgeSt: 2.2});
        drawCurtainWall3D(g, cam, wallY, fSurf, P.gold, {a: tSw * quadDim * 0.85, fillAlpha: 0.24, edgeSt: 2.2});
      }

      // Anchored corner dot (x,y) on floor
      const pCorner = cam.project([xc, yc, 0.025]);
      if (pCorner.visible && pCorner.y <= 855) {
        drawGlowDot(g, pCorner.x, pCorner.y, 7.5, P.gold, {a: tSw, glow: 14});
        drawRing(g, pCorner.x, pCorner.y, 14, P.white, {st: 1.8, a: tSw * 0.85, glow: 6});
      }

      // At mixedPartial: differential dx x dy cyan pillar right at corner (xc, yc)
      if (tPart > 0.01) {
        const d = 0.22;
        const hCorner = fSurf(xc, yc) * ease(tPart);
        drawPrism3D(g, cam, xc - d, xc, yc - d, yc, hCorner, P.cyan, tPart * 0.96);
      }
    }

    // Right Column: 3-phase companion callout synchronized with top equations
    if (tSw > 0.005 && out1 > 0.005) {
      safeText(g, 'Southwest Quadrant', 1500, 340, 26, 'anchor', {
        color: P.gold,
        a: tSw * out1,
        weight: 700,
      });
      g.tex(`(-\\infty, x] \\times (-\\infty, y]`, 1500, 425, 32, 'formula', {
        color: P.lightCyan,
        a: clamp(tSw * 1.5) * out1,
        write: tSw,
        glow: 6,
      });
      drawBrace(g, 1300, 1700, 485, {dir: 'down', depth: 16, color: P.gold, a: tSw * out1 * 0.85});
      safeText(g, 'Cumulative 3D Volume', 1500, 544, 22, 'anchor', {
        color: P.gloss,
        a: tSw * out1,
      });
    }

    if (in2 > 0.005 && out2 > 0.005) {
      safeText(g, 'Sweep All of y', 1500, 340, 26, 'anchor', {
        color: P.green,
        a: in2 * out2,
        weight: 700,
      });
      g.tex(`y \\to +\\infty \\;\\Longrightarrow\\; \\textcolor{${P.green}}{F_X(x)}`, 1500, 430, 34, 'formula', {
        a: in2 * out2,
        glow: 8,
      });
      safeText(g, 'Marginal CDF', 1500, 515, 22, 'anchor', {color: P.gloss, a: in2 * out2});
    }

    if (in3 > 0.005) {
      safeText(g, '2D Fundamental Theorem', 1500, 340, 26, 'anchor', {
        color: P.cyan,
        a: in3,
        weight: 700,
      });
      g.tex(
        `\\frac{\\partial}{\\partial y}\\!\\left(\\frac{\\partial F_{X,Y}}{\\partial x}\\right) = \\textcolor{${P.cyan}}{f_{X,Y}(x,y)}`,
        1500,
        445,
        32,
        'formula',
        {a: in3, glow: 8},
      );
      const pPeakCorner = cam.project([xc, yc, fSurf(xc, yc)]);
      if (pPeakCorner.visible) {
        drawCalloutArc(g, [pPeakCorner.x + 12, pPeakCorner.y - 4], [1235, 445], {
          bend: -0.16,
          color: P.cyan,
          st: 2.2,
          a: in3 * 0.9,
          t: in3,
          glow: 8,
        });
      }
    }
  },

  // -------------------------------------------------------------------------
  // s24: Factorizable Tensor-Product Surface f_{X,Y}(x,y) = f_X(x) f_Y(y) -> Act 4 Bridge
  // -------------------------------------------------------------------------
  s24_act3_recap_bridge: (g, b) => {
    const intro = b.intro(0.5);
    const tVol = on(b, 'recapVolume', 48);
    const tMarg = on(b, 'recapMarginals', 50);
    const tCdf = on(b, 'recapCdf', 50);
    const tIndep = on(b, 'indepQuestion', 52);
    const tFac = on(b, 'factorEq', 56);
    const tCross = on(b, 'crossSections', 68);

    const cam = makeCam3D({
      cx: 650,
      cy: 565,
      scale: 765,
      yaw: mix(-0.82, -0.44, ease(tCross)),
      pitch: 0.47,
    });

    // Top Hero Equation: phaseSwap from toolkit header to Independent Factorization Law
    const [outHead, inFac] = phaseSwap(tFac);
    if (intro > 0.005 && outHead > 0.005) {
      safeText(g, 'Multivariate Continuous Toolkit', 960, 92, 34, 'anchor', {
        color: P.lightCyan,
        a: intro * outHead,
        weight: 700,
      });
    }
    if (inFac > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{f_{X,Y}(x,y)} = \\textcolor{${P.gold}}{f_X(x)} \\cdot \\textcolor{${P.green}}{f_Y(y)}`,
        960,
        92,
        44,
        'formula',
        {a: inFac, glow: 10},
      );
    }

    drawGrid3D(g, cam, {
      xRange: [-1.5, 1.5],
      yRange: [-1.5, 1.5],
      z: 0,
      stepX: 0.5,
      stepY: 0.5,
      color: P.axis,
      borderColor: P.blue,
      a: intro * 0.28,
      borderAlpha: intro * 0.72,
    });
    drawAxes3D(g, cam, {
      xRange: [-1.5, 1.5],
      yRange: [-1.5, 1.5],
      zRange: [0, 1.75],
      a: intro * 0.88,
      main: true,
    });
    drawAxesLabels3D(g, cam, intro * 0.9, {zTop: 1.92});

    // Factorizable Tensor-Product 3D Surface: f_X(x) * f_Y(y)
    const fTensor = (u: number, v: number) => indepFx(u) * indepFy(v);
    drawSurface3D(g, cam, fTensor, [-1.45, 1.45], [-1.45, 1.45], {
      nu: 20,
      nv: 20,
      color: P.blue,
      color2: P.cyan,
      wireColor: P.lightCyan,
      wireSt: 0.65,
      a: intro * mix(0.62, 0.44, ease(tCross)),
      yMaxScreen: 860,
      main: true,
    });

    // Brief recap highlights on the 3D floor before indepQuestion (fading out cleanly!)
    const recapFade = 1 - ease(tIndep);
    if (tVol > 0.01 && recapFade > 0.01) {
      const bPts: Vec3[] = [];
      for (let i = 0; i <= 28; i++) {
        const th = (i / 28) * Math.PI * 2;
        bPts.push([0.35 + Math.cos(th) * 0.42, 0.28 + Math.sin(th) * 0.34, 0.018]);
      }
      drawPoly3D(g, cam, bPts, {
        fill: P.gold,
        fillAlpha: 0.3,
        line: P.gold,
        st: 2.0,
        a: tVol * recapFade,
        main: false,
      });
    }
    if (tCdf > 0.01 && recapFade > 0.01) {
      drawPoly3D(
        g,
        cam,
        [
          [-1.45, -1.45, 0.015],
          [0.2, -1.45, 0.015],
          [0.2, 0.15, 0.015],
          [-1.45, 0.15, 0.015],
        ],
        {fill: P.purple, fillAlpha: 0.26, line: P.purple, st: 1.8, a: tCdf * recapFade, main: false},
      );
    }

    // Back-wall marginal silhouettes f_X(x) (gold along y=1.5) and f_Y(y) (emerald along x=-1.5)
    const margWallA = Math.max(tMarg * 0.85, tFac * 0.96);
    if (margWallA > 0.01) {
      const fxWall: Vec3[] = [];
      const fyWall: Vec3[] = [];
      for (let i = 0; i <= 40; i++) {
        const t = mix(-1.45, 1.45, i / 40);
        fxWall.push([t, 1.48, indepFx(t) * 1.05]);
        fyWall.push([-1.48, t, indepFy(t) * 1.15]);
      }
      drawCurve3D(g, cam, fxWall, P.gold, {st: 3.2, a: margWallA, glow: 10});
      drawCurve3D(g, cam, fyWall, P.green, {st: 3.2, a: margWallA, glow: 10});
    }

    // Climax: Identical scaled cross-sectional profiles slicing across BOTH axes!
    if (tCross > 0.01) {
      const xSlices = [-0.95, -0.45, 0.0, 0.45, 0.95];
      xSlices.forEach((xs, idx) => {
        const sp = ease(clamp(tCross * 1.6 - idx * 0.12));
        if (sp <= 0.01) return;
        const pts: Vec3[] = [];
        for (let i = 0; i <= 36; i++) {
          const yv = mix(-1.45, 1.45, i / 36);
          pts.push([xs, yv, fTensor(xs, yv) + 0.025]);
        }
        drawCurve3D(g, cam, pts, P.green, {
          st: idx === 2 ? 3.4 : 2.5,
          a: sp * 0.95,
          glow: idx === 2 ? 12 : 7,
        });
      });

      const ySlices = [-0.52, 0.0, 0.48];
      ySlices.forEach((ys, idx) => {
        const sp = ease(clamp(tCross * 1.5 - 0.25 - idx * 0.12));
        if (sp <= 0.01) return;
        const pts: Vec3[] = [];
        for (let i = 0; i <= 36; i++) {
          const xv = mix(-1.45, 1.45, i / 36);
          pts.push([xv, ys, fTensor(xv, ys) + 0.025]);
        }
        drawCurve3D(g, cam, pts, P.gold, {st: 2.6, a: sp * 0.9, glow: 8});
      });
    }

    // RIGHT PANEL: phaseSwap between Act 3 Recap Pillars and Scaled Cross-Section Overlay Plot!
    const [outRecap, inIndep] = phaseSwap(tFac);

    if (intro > 0.005 && outRecap > 0.005) {
      safeText(g, 'Four Core Tools', 1475, 250, 26, 'anchor', {
        color: P.gloss,
        a: intro * outRecap,
        weight: 700,
      });
      drawGlowDot(g, 1290, 340, 5.5, P.cyan, {a: intro * outRecap, glow: 8});
      g.tex(`\\textcolor{${P.cyan}}{f_{X,Y}(x,y)}`, 1320, 340, 30, 'formula', {
        align: 'left',
        a: intro * outRecap,
      });

      if (tVol > 0.005) {
        drawGlowDot(g, 1290, 440, 5.5, P.gold, {a: tVol * outRecap, glow: 8});
        g.tex(`\\iint_{\\textcolor{${P.gold}}{B}} f_{X,Y}\\,dx\\,dy`, 1320, 440, 30, 'formula', {
          align: 'left',
          a: clamp(tVol * 1.5) * outRecap,
          write: tVol,
        });
      }
      if (tMarg > 0.005) {
        drawGlowDot(g, 1290, 540, 5.5, P.green, {a: tMarg * outRecap, glow: 8});
        g.tex(`\\textcolor{${P.gold}}{f_X(x)},\\;\\;\\textcolor{${P.green}}{f_Y(y)}`, 1320, 540, 30, 'formula', {
          align: 'left',
          a: clamp(tMarg * 1.5) * outRecap,
          write: tMarg,
        });
      }
      if (tCdf > 0.005) {
        drawGlowDot(g, 1290, 640, 5.5, P.purple, {a: tCdf * outRecap, glow: 8});
        g.tex(`\\textcolor{${P.purple}}{F_{X,Y}(x,y)}`, 1320, 640, 30, 'formula', {
          align: 'left',
          a: clamp(tCdf * 1.5) * outRecap,
          write: tCdf,
        });
      }
    }

    if (inIndep > 0.005) {
      safeText(g, 'Scaled Cross-Sections', 1495, 250, 26, 'anchor', {
        color: P.green,
        a: inIndep,
        weight: 700,
      });

      // Miniature 2D overlay plot showing proportional slices f(x_k, y) = f_X(x_k) * f_Y(y)
      const axMini = createAxes2D({
        x0: 1215,
        x1: 1775,
        y0: 610,
        y1: 315,
        xRange: [-1.5, 1.5],
        yRange: [0, 1.25],
      });
      drawAxes2D(g, axMini, {
        a: inIndep * 0.88,
        xTicks: [-1, 0, 1],
        yTicks: [],
        xFmt: (v) => String(v),
        gridAlpha: 0.1,
        axisColor: P.gloss,
      });
      g.tex(`\\textcolor{${P.green}}{y}`, axMini.x1 + 34, axMini.y0, 22, 'formula', {a: inIndep});

      const sliceXs = [0.0, 0.55, 0.95];
      const sliceCols = [P.green, P.lightCyan, P.cyan];
      sliceXs.forEach((xs, idx) => {
        const sp = Math.max(inIndep * (idx === 0 ? 1 : 0.35), ease(tCross));
        drawCurve2D(g, axMini, (y) => fTensor(xs, y), {
          color: sliceCols[idx],
          st: idx === 0 ? 3.4 : 2.4,
          a: inIndep * sp * (idx === 0 ? 0.98 : 0.82),
          t: Math.max(inIndep, tCross),
          glow: idx === 0 ? 10 : 5,
        });
      });

      if (tCross > 0.01) {
        g.tex(
          `f_{X,Y}(x_0, y) = \\textcolor{${P.gold}}{f_X(x_0)}\\,\\textcolor{${P.green}}{f_Y(y)}`,
          1495,
          715,
          30,
          'formula',
          {a: clamp(tCross * 1.5) * inIndep, write: tCross, glow: 8},
        );
        safeText(g, 'Independence & Buffon Ahead', 1495, 792, 22, 'anchor', {
          color: P.gold,
          a: tCross * inIndep,
          weight: 700,
        });
      }
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
