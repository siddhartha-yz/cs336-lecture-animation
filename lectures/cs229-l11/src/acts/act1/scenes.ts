// Stanford CS229 L11 · Act 1 (Latent Structure, Jensen's Inequality & the EM Surrogate Principle)
// True 3Blue1Brown v4 Pure-English Gold Standard:
//   - Zero CJK characters anywhere on the 1920x1080 canvas (including 300gsm cotton-paper plate s06)
//   - Zero jitter: locked 2D camera (zero idle sine wobble), all motions settle cleanly for 60f static-shimmer = 0
//   - Zero clutter: zero PPT headers/pills, zero bottom banners, zero g.glass(), zero bilingualAnchor()
//   - Archival 300gsm cotton-paper Plate #1 on s06_jensen_inequality_proof (Ma & Ng, Ch. 11.2, pp. 153-154)
//   - cinema3d.ts 3D mathematical stages on s01 (tilted PCA eigenvector frame) and s07 (non-convex likelihood ridge)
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
  on,
  phaseSwap,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
import {
  ASTRO_SOURCES,
  COMPARE_CLUSTERS,
  COMPARE_POINTS,
  EM_CURV_0,
  EM_CURV_1,
  EM_THETA_0,
  EM_THETA_1,
  EM_THETA_2,
  FEATURED_INTERIOR,
  FEATURED_MIDPOINT,
  PHOTON_IMPACTS,
  ROADMAP_CLOUD_2D,
  ROADMAP_PCA_CLOUD_3D,
  TANGLED_Z_NODES,
  emLandscape3D,
  emLikelihood,
  emSurrogate,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local True 3B1B v4 Geometric Primitives (100% PALETTE / PAPER_INK compliant)
// ---------------------------------------------------------------------------

function drawRotatedEllipse(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angle: number,
  {
    fill,
    fill2,
    line,
    st = 2.4,
    a = 1,
    fillAlpha = 0,
    glow = 0,
    dashed = false,
    segs = 56,
    main = false,
  }: {
    fill?: string;
    fill2?: string;
    line?: string;
    st?: number;
    a?: number;
    fillAlpha?: number;
    glow?: number;
    dashed?: boolean;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || rx <= 0.5 || ry <= 0.5) return;
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const pts: Point[] = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const ex = Math.cos(th) * rx;
    const ey = Math.sin(th) * ry;
    pts.push([cx + ex * ca - ey * sa, cy + ex * sa + ey * ca]);
  }
  if (fill && fillAlpha > 0) {
    g.poly(pts, {fill, fill2, line: dashed ? undefined : line, st, a, fillAlpha, glow: dashed ? 0 : glow, main});
    if (dashed && line) {
      pts.push(pts[0]);
      g.path(pts, line, st, a, main, true, glow);
    }
  } else if (line) {
    pts.push(pts[0]);
    g.path(pts, line, st, a, main, dashed, glow);
  }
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
    st = 2.8,
    a = 1,
    segs = 44,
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

// Shared locked 2D coordinate stage for s07, s08, s09 (identical geometry -> rock-steady transitions!)
const EM_AX = createAxes2D({
  x0: 210,
  y0: 765,
  x1: 1710,
  y1: 155,
  xRange: [0, 10],
  yRange: [0.6, 5.2],
});

function drawLockedEmAxesAndCurve(
  g: Stage,
  aAxes: number,
  aCurve: number,
  curveT: number,
  curveGlow = 12,
): void {
  if (aAxes > 0.005) {
    drawAxes2D(g, EM_AX, {
      a: aAxes,
      axisColor: P.gloss,
      gridAlpha: 0.11,
      xTicks: [2, 4, 6, 8],
      yTicks: [2, 3, 4],
      xFmt: () => '',
      yFmt: () => '',
      main: true,
    });
    g.tex(`\\textcolor{${P.gloss}}{\\theta}`, EM_AX.x1 + 38, EM_AX.y0 + 2, 32, 'formula', {
      a: aAxes * 0.94,
    });
    g.tex(`\\textcolor{${P.cyan}}{\\ell}(\\theta)`, EM_AX.x0 - 18, EM_AX.y1 - 32, 32, 'formula', {
      a: aAxes * 0.94,
      align: 'right',
    });
  }
  if (aCurve > 0.005 && curveT > 0.005) {
    drawCurve2D(g, EM_AX, emLikelihood, {
      steps: 140,
      color: P.cyan,
      st: 4.0,
      a: aCurve,
      t: curveT,
      glow: curveGlow,
      main: true,
    });
  }
}

// ===========================================================================
// s01 · s01_unsupervised_roadmap (2827f)
// Two luminous geometric streams emerge from an unlabeled cloud:
//   Upper cyan/gold probabilistic stream (GMM -> EM -> ELBO -> VAE)
//   Lower emerald geometric stream (PCA with rotating 3D eigenvector frame via cinema3d.ts)
// ===========================================================================
function s01UnsupervisedRoadmap(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tUnsup = on(b, 'unsup', 48);
  const tGmm = on(b, 'gmm', 48);
  const tEm = on(b, 'em', 52);
  const tElbo = on(b, 'elbo', 48);
  const tVae = on(b, 'vae', 48);
  const tPca = on(b, 'pca', 54);
  const tPcaWork = on(b, 'pcaWork', 48);

  // --- Left Origin: Unlabeled Data Cloud (x: 170..470, y: 310..630) ---
  const cloudCx = 315;
  const cloudCy = 470;
  const clusterCols = [P.cyan, P.gold, P.lightCyan];

  // Subtle dashed origin halo around unlabeled point cloud
  drawRotatedEllipse(g, cloudCx, cloudCy, 152, 162, 0, {
    line: P.axis,
    st: 1.4,
    a: intro * 0.45,
    dashed: true,
    main: true,
  });

  // 60 glowing points smoothly gaining faint latent tint as GMM/EM arrives
  const tintT = clamp(tGmm * 0.55 + tEm * 0.45);
  const [aWhite, aTint] = crossfade(tintT);
  for (let i = 0; i < ROADMAP_CLOUD_2D.length; i++) {
    const pt = ROADMAP_CLOUD_2D[i];
    const appear = ease(clamp((b.frame - i * 2.2) / 30));
    const pa = intro * appear;
    if (pa <= 0.005) continue;
    if (aWhite > 0.01) {
      drawGlowDot(g, pt.x, pt.y, pt.r, P.white, {a: pa * aWhite * 0.9, glow: 5, coreRatio: 0.3});
    }
    if (aTint > 0.01) {
      drawGlowDot(g, pt.x, pt.y, pt.r, clusterCols[pt.cluster], {a: pa * aTint * 0.92, glow: 7, coreRatio: 0.32});
    }
  }
  g.tex(`\\{x^{(i)}\\}_{i=1}^{n}`, cloudCx, 678, 30, 'formula', {
    color: P.gloss,
    a: Math.max(intro * 0.72, tUnsup),
  });

  // --- Upper Probabilistic Branch (y ~ 230): GMM -> EM -> ELBO -> VAE ---
  const upperStart: Point = [460, 412];
  const nodeGmm: Point = [725, 250];
  const nodeEm: Point = [1045, 250];
  const nodeElbo: Point = [1365, 250];
  const nodeVae: Point = [1645, 250];

  // Flowing bezier conduit from cloud to upper probabilistic track
  const upBranchT = Math.max(tUnsup * 0.35, tGmm);
  if (upBranchT > 0.005) {
    g.bezier(upperStart, [540, 315], [600, 250], [nodeGmm[0] - 88, nodeGmm[1]], P.cyan, {
      st: 3.0,
      a: upBranchT * 0.88,
      t: upBranchT,
      arrow: true,
      glow: 10,
      main: true,
    });
  }

  // Node 1: GMM concentric Gaussian contour rings
  if (tGmm > 0.005) {
    drawRotatedEllipse(g, nodeGmm[0] - 18, nodeGmm[1] - 8, 52, 28, -0.32, {
      fill: P.cyan,
      line: P.cyan,
      st: 2.0,
      a: tGmm * 0.88,
      fillAlpha: 0.14,
      glow: 8,
      main: true,
    });
    drawRotatedEllipse(g, nodeGmm[0] + 22, nodeGmm[1] + 12, 46, 26, 0.38, {
      fill: P.gold,
      line: P.gold,
      st: 2.0,
      a: tGmm * 0.86,
      fillAlpha: 0.14,
      glow: 8,
      main: true,
    });
    drawRotatedEllipse(g, nodeGmm[0] - 18, nodeGmm[1] - 8, 24, 13, -0.32, {
      line: P.lightCyan,
      st: 1.5,
      a: tGmm * 0.85,
    });
    safeText(g, 'GMM', nodeGmm[0], nodeGmm[1] - 66, 24, 'anchor', {
      color: P.lightCyan,
      a: tGmm * 0.94,
      weight: 700,
    });
  }

  // Link GMM -> EM
  if (tEm > 0.005) {
    g.bezier([nodeGmm[0] + 82, nodeGmm[1]], [855, 250], [910, 250], [nodeEm[0] - 82, nodeEm[1]], P.gold, {
      st: 3.0,
      a: tEm * 0.92,
      t: tEm,
      arrow: true,
      glow: 10,
      main: true,
    });
    // Mini concave arch + true likelihood curve icon inside EM stage
    const emPtsTrue: Point[] = [];
    const emPtsLow: Point[] = [];
    for (let i = 0; i <= 28; i++) {
      const u = i / 28;
      const sx = mix(nodeEm[0] - 66, nodeEm[0] + 66, u);
      const syT = nodeEm[1] + 28 - 44 * Math.exp(-Math.pow((u - 0.58) / 0.34, 2)) - 14 * Math.exp(-Math.pow((u - 0.18) / 0.18, 2));
      const syL = nodeEm[1] + 32 - 36 * (1 - Math.pow((u - 0.52) / 0.56, 2));
      emPtsTrue.push([sx, syT]);
      if (syL <= nodeEm[1] + 44) emPtsLow.push([sx, syL]);
    }
    g.path(emPtsTrue, P.cyan, 2.8, tEm * 0.95, true, false, 8);
    g.path(emPtsLow, P.green, 2.4, tEm * 0.92, false, false, 8);
    drawGlowDot(g, nodeEm[0] - 20, nodeEm[1] + 10, 5.0, P.gold, {a: tEm, glow: 10});

    safeText(g, 'EM Algorithm', nodeEm[0], nodeEm[1] - 66, 25, 'anchor', {
      color: P.gold,
      a: tEm * 0.96,
      weight: 700,
    });
    g.tex(`\\textcolor{${P.cyan}}{\\ell}(\\theta) \\ge \\textcolor{${P.green}}{L_t}(\\theta)`, nodeEm[0], nodeEm[1] + 82, 26, 'formula', {
      a: clamp(tEm * 1.4),
      write: tEm,
    });
  }

  // Link EM -> ELBO
  if (tElbo > 0.005) {
    g.bezier([nodeEm[0] + 82, nodeEm[1]], [1175, 250], [1230, 250], [nodeElbo[0] - 88, nodeElbo[1]], P.cyan, {
      st: 3.0,
      a: tElbo * 0.9,
      t: tElbo,
      arrow: true,
      glow: 10,
      main: true,
    });
    g.tex(`\\textcolor{${P.gold}}{\\mathrm{ELBO}}(Q, \\theta)`, nodeElbo[0], nodeElbo[1], 29, 'formula', {
      a: clamp(tElbo * 1.4),
      write: tElbo,
      glow: 8,
    });
    safeText(g, 'ELBO & VAE', (nodeElbo[0] + nodeVae[0]) * 0.5, nodeElbo[1] - 66, 24, 'anchor', {
      color: P.cyan,
      a: Math.max(tElbo * 0.72, tVae * 0.96),
      weight: 700,
    });
  }

  // Link ELBO -> VAE (minimalist encoder -> latent z -> decoder bowtie)
  if (tVae > 0.005) {
    g.bezier([nodeElbo[0] + 106, nodeElbo[1]], [1500, 250], [1525, 250], [nodeVae[0] - 80, nodeVae[1]], P.purple, {
      st: 2.8,
      a: tVae * 0.92,
      t: tVae,
      arrow: true,
      glow: 10,
      main: true,
    });
    // Geometric hourglass VAE emblem
    const vx = nodeVae[0];
    const vy = nodeVae[1];
    g.poly(
      [
        [vx - 68, vy - 38],
        [vx - 14, vy - 14],
        [vx - 14, vy + 14],
        [vx - 68, vy + 38],
      ],
      {fill: P.blue, line: P.cyan, st: 1.8, a: tVae * 0.85, fillAlpha: 0.24, main: true},
    );
    g.poly(
      [
        [vx + 14, vy - 14],
        [vx + 68, vy - 38],
        [vx + 68, vy + 38],
        [vx + 14, vy + 14],
      ],
      {fill: P.purple, line: P.magenta, st: 1.8, a: tVae * 0.85, fillAlpha: 0.24, main: true},
    );
    drawGlowDot(g, vx, vy, 6.2, P.gold, {a: tVae, glow: 12});
    g.tex(`z \\sim q_{\\phi}`, vx, vy + 82, 26, 'formula', {
      color: P.purple,
      a: clamp(tVae * 1.4),
      write: tVae,
    });
  }

  // --- Lower Geometric Branch (y ~ 635): PCA with 3D Tilted Data Cloud & Orthogonal Eigenvector Frame ---
  const lowerStart: Point = [460, 535];
  const pcaBoxCx = 1235;
  const pcaBoxCy = 635;
  const lowBranchT = Math.max(tUnsup * 0.25, tPca);

  if (lowBranchT > 0.005) {
    g.bezier(lowerStart, [580, 635], [720, 645], [895, 635], P.green, {
      st: 3.2,
      a: lowBranchT * 0.9,
      t: lowBranchT,
      arrow: true,
      glow: 10,
      main: true,
    });
  }

  if (tPca > 0.005) {
    // Bounded 3D rotation settles cleanly by frame 2520 (100f before stableFrame 2620 -> maxDelta = 0!)
    const rotProgress = ease(clamp((b.frame - cueFrame(b, 'pca')) / 360));
    const yaw = mix(-0.85, -0.34, rotProgress);
    const cam = makeCam3D({
      yaw,
      pitch: 0.36,
      dist: 4.8,
      cx: pcaBoxCx,
      cy: pcaBoxCy,
      scale: 610,
      target: [0, 0, 0],
    });

    drawGrid3D(g, cam, {
      xRange: [-1.25, 1.25],
      yRange: [-1.25, 1.25],
      z: -0.78,
      stepX: 0.625,
      stepY: 0.625,
      color: P.green,
      borderColor: P.green,
      a: tPca * 0.22,
      borderAlpha: tPca * 0.58,
      st: 1.1,
      main: true,
    });
    drawAxes3D(g, cam, {
      xRange: [-1.25, 1.25],
      yRange: [-1.25, 1.25],
      zRange: [-0.78, 0.92],
      origin: [-1.25, -1.25, -0.78],
      ticks: 3,
      color: P.axis,
      a: tPca * 0.55,
      st: 1.5,
      main: false,
    });

    // Project & depth-sort 3D tilted point cloud
    const projPts = ROADMAP_PCA_CLOUD_3D.map((p) => cam.project(p)).sort((a1, a2) => a2.depth - a1.depth);
    for (const pr of projPts) {
      if (!pr.visible || pr.y > 855) continue;
      const rad = mix(5.2, 3.1, clamp((pr.depth - 3.6) / 2.6));
      drawGlowDot(g, pr.x, pr.y, rad, P.lightCyan, {a: tPca * 0.84, glow: 5, coreRatio: 0.3});
    }

    // Orthogonal principal eigenvector arrows u_1 (emerald), u_2 (gold)
    const o2 = cam.project([0, 0, 0]);
    const u1End = cam.project([0.78 * 1.38, 0.48 * 1.38, 0.40 * 1.38]);
    const u1Neg = cam.project([-0.78 * 1.2, -0.48 * 1.2, -0.40 * 1.2]);
    const u2End = cam.project([-0.52 * 0.85, 0.85 * 0.85, 0.08 * 0.85]);

    if (o2.visible && u1End.visible && u1Neg.visible) {
      g.line([u1Neg.x, u1Neg.y, u1End.x, u1End.y], P.green, 3.8, tPca * 0.96, true, true, false, 14);
    }
    if (o2.visible && u2End.visible) {
      g.line([o2.x, o2.y, u2End.x, u2End.y], P.gold, 2.8, Math.max(tPca * 0.65, tPcaWork) * 0.94, true, false, false, 10);
    }

    // Sparse English label + eigenvector math
    safeText(g, 'PCA', 1620, 560, 34, 'anchor', {
      color: P.green,
      a: Math.max(tPca * 0.85, tPcaWork),
      weight: 700,
    });
    g.tex(`\\textcolor{${P.green}}{\\Sigma} u_1 = \\textcolor{${P.gold}}{\\lambda_1} u_1`, 1620, 636, 30, 'formula', {
      a: clamp(tPcaWork * 1.4),
      write: tPcaWork,
      glow: 8,
    });
  }
}

// ===========================================================================
// s02 · s02_photon_plate_recap (2343f)
// Dark astronomical detector plane x in [180, 1180], y in [120, 820].
// Glowing white-gold photon impacts x^(i) from 3 hidden elliptical sources.
// Right: clean single g.tex("z^{(i)} \\in \\{1, \\dots, k\\}") + dashed latent rays.
// ===========================================================================
function s02PhotonPlateRecap(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tPlate = on(b, 'plate', 42);
  const tSky = on(b, 'sky', 44);
  const tScatter = on(b, 'scatter', 56);
  const tPointX = on(b, 'pointX', 44);
  const tSources = on(b, 'sources', 48);
  const tNoLab = on(b, 'noLabels', 44);
  const tCenter = on(b, 'center', 44);
  const tSpread = on(b, 'spread', 48);
  const tLatentZ = on(b, 'latentZ', 42);

  // Detector plate rectangle x in [180, 1180], y in [120, 820]
  const px0 = 180;
  const py0 = 120;
  const pw = 1000;
  const ph = 700;
  const plateA = Math.max(intro * 0.72, tPlate);

  // Subtle calibration ticks around astronomical detector frame (NOT g.glass!)
  g.rect([px0, py0, pw, ph], P.gloss, 2.0, plateA * 0.72, true, false, 6 * tSky);
  for (let i = 1; i <= 4; i++) {
    const tx = mix(px0, px0 + pw, i / 5);
    g.line([tx, py0, tx, py0 + 10], P.axis, 1.4, plateA * 0.55);
    g.line([tx, py0 + ph - 10, tx, py0 + ph], P.axis, 1.4, plateA * 0.55);
  }
  for (let j = 1; j <= 3; j++) {
    const ty = mix(py0, py0 + ph, j / 4);
    g.line([px0, ty, px0 + 10, ty], P.axis, 1.4, plateA * 0.55);
    g.line([px0 + pw - 10, ty, px0 + pw, ty], P.axis, 1.4, plateA * 0.55);
  }
  safeText(g, 'Photon Plate', px0 + 16, py0 - 28, 24, 'anchor', {
    color: P.lightCyan,
    a: plateA * 0.92,
    align: 'left',
    weight: 700,
  });

  // 3 hidden elliptical astronomical sources (faint pulsing outline -> settles cleanly before stableFrame!)
  const srcColors = [P.cyan, P.gold, P.purple];
  const srcA = Math.max(tSources * 0.45, tSpread * 0.88);
  if (srcA > 0.005) {
    ASTRO_SOURCES.forEach((src, idx) => {
      const col = srcColors[idx];
      // Outer 2-sigma contour
      drawRotatedEllipse(g, src.cx, src.cy, src.rx * 1.28, src.ry * 1.28, src.angle, {
        fill: col,
        line: col,
        st: 1.8,
        a: srcA * 0.52,
        fillAlpha: 0.07,
        dashed: true,
        main: false,
      });
      // Inner 1-sigma contour
      drawRotatedEllipse(g, src.cx, src.cy, src.rx * 0.78, src.ry * 0.78, src.angle, {
        line: col,
        st: 2.2,
        a: srcA * 0.75,
        dashed: true,
        glow: 6,
      });
      // Unknown center crosshairs when "center of each source" is spoken
      if (tCenter > 0.005) {
        const cr = 11;
        g.line([src.cx - cr, src.cy, src.cx + cr, src.cy], col, 2.0, tCenter * 0.9, false, false, false, 6);
        g.line([src.cx, src.cy - cr, src.cx, src.cy + cr], col, 2.0, tCenter * 0.9, false, false, false, 6);
        g.tex(`\\textcolor{${col}}{\\mu_${src.id}}`, src.cx + 26, src.cy - 20, 26, 'formula', {
          a: tCenter * 0.92,
        });
      }
    });
  }

  // Individual glowing white-gold photon impacts x^(i) arriving smoothly across scatter window
  const scatterStart = cueFrame(b, 'scatter');
  const arrivalSpan = 260;
  let featuredPhoton: {x: number; y: number; source: number} | null = null;
  const featuredList: {x: number; y: number; source: number}[] = [];

  for (const pt of PHOTON_IMPACTS) {
    const startF = scatterStart - 160 + pt.appear * arrivalSpan;
    const pa = ease(clamp((b.frame - startF) / 28)) * intro;
    if (pa <= 0.005) continue;
    const isBright = pt.r > 4.0;
    drawGlowDot(g, pt.x, pt.y, pt.r, isBright ? P.gold : P.white, {
      a: pa * 0.92,
      glow: isBright ? 10 : 6,
      core: P.white,
      coreRatio: 0.45,
      main: false,
    });
    if (pt.featured) {
      featuredList.push({x: pt.x, y: pt.y, source: pt.source});
      if (pt.source === 1) featuredPhoton = {x: pt.x, y: pt.y, source: pt.source};
    }
  }

  // Highlight one featured photon x^(i) on pointX cue
  if (featuredPhoton && tPointX > 0.005) {
    drawRing(g, featuredPhoton.x, featuredPhoton.y, 16, P.gold, {
      st: 2.4,
      a: tPointX * 0.95,
      glow: 10,
    });
    g.tex(`\\textcolor{${P.gold}}{x^{(i)}}`, featuredPhoton.x + 42, featuredPhoton.y - 26, 30, 'formula', {
      a: clamp(tPointX * 1.4),
      write: tPointX,
      glow: 8,
    });
  }

  // Dashed latent source rays linking featured photons to hidden centers on noLabels / latentZ
  const rayA = Math.max(tNoLab * 0.55, tLatentZ * 0.95);
  if (rayA > 0.005) {
    for (const fp of featuredList) {
      const src = ASTRO_SOURCES[fp.source];
      const col = srcColors[fp.source];
      g.line([fp.x, fp.y, src.cx, src.cy], col, 2.2, rayA * 0.85, true, false, true, 6);
    }
  }

  // --- Right Stage (x: 1245..1855): Clean Mathematical Summary ---
  const rx = 1545;

  safeText(g, 'Latent Source', rx, 224, 28, 'anchor', {
    color: P.gold,
    a: Math.max(tSources * 0.78, tLatentZ),
    weight: 700,
  });

  // Unknowns checklist as clean minimal math rows (no cards, no sentences)
  if (tCenter > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{\\mu_j} \\;:\\; \\text{center}`, rx, 336, 30, 'formula', {
      color: P.white,
      a: clamp(tCenter * 1.4),
      write: tCenter,
    });
  }
  if (tSpread > 0.005) {
    g.tex(`\\textcolor{${P.purple}}{\\Sigma_j} \\;:\\; \\text{spread}`, rx, 424, 30, 'formula', {
      color: P.white,
      a: clamp(tSpread * 1.4),
      write: tSpread,
    });
    g.tex(`\\textcolor{${P.gold}}{\\phi_j} \\;:\\; \\text{weight}`, rx, 512, 30, 'formula', {
      color: P.white,
      a: clamp(tSpread * 1.4),
      write: tSpread,
    });
  }

  // Hero latent variable formula
  if (tLatentZ > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{z^{(i)}} \\in \\{1, \\dots, k\\}`, rx, 650, 42, 'formula', {
      color: P.white,
      a: clamp(tLatentZ * 1.4),
      write: tLatentZ,
      glow: 10,
    });
  }
}

// ===========================================================================
// s03 · s03_soft_vs_hard_clustering (2793f)
// Split geometric comparison without boxes:
//   Left: k-means Voronoi hard boundary snapping every point to one color (c^(i))
//   Right: overlapping translucent multivariate Gaussian ellipses + eigenvector axes
//          with 0.50/0.50 split midpoint photon & 0.98 deep interior photon
//          and clean g.tex("(\phi_j, \mu_j, \Sigma_j)") floating above right.
// ===========================================================================
function s03SoftVsHardClustering(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tKm = on(b, 'kmeans', 44);
  const tHard = on(b, 'hard', 46);
  const tSoft = on(b, 'soft', 52);
  const tMid = on(b, 'split50', 48);
  const tDeep = on(b, 'deep98', 48);
  const tRefit = on(b, 'refit', 48);
  const tCov = on(b, 'cov', 46);
  const tEll = on(b, 'ellipses', 48);
  const tPhi = on(b, 'phi', 36);

  // Subtle vertical divider line between Left (Hard) and Right (Soft)
  g.line([960, 145, 960, 815], P.axis, 1.5, intro * 0.55, false, false, true);

  // Coordinate mappers for Left panel (cx=490, cy=505, r=320) & Right panel (cx=1430, cy=505, r=320)
  const lCx = 490;
  const rCx = 1430;
  const cy = 505;
  const radX = 330;
  const radY = 265;
  const mapL = (u: number, v: number): Point => [lCx + u * radX, cy - v * radY];
  const mapR = (u: number, v: number): Point => [rCx + u * radX, cy - v * radY];

  // --- LEFT SIDE: Hard Assignment (k-means Voronoi) ---
  const leftA = Math.max(intro * 0.78, tKm);
  safeText(g, 'Hard Assignment', lCx, 134, 28, 'anchor', {
    color: P.gloss,
    a: leftA * 0.95,
    weight: 700,
  });
  if (tHard > 0.005) {
    g.tex(`\\textcolor{${P.coral}}{c^{(i)}} \\in \\{1, 2\\}`, lCx, 198, 32, 'formula', {
      a: clamp(tHard * 1.4),
      write: tHard,
    });
  }

  // Perpendicular bisector (Voronoi boundary) between c1 and c2
  const c1L = mapL(COMPARE_CLUSTERS.c1.u, COMPARE_CLUSTERS.c1.v);
  const c2L = mapL(COMPARE_CLUSTERS.c2.u, COMPARE_CLUSTERS.c2.v);
  const mxL = (c1L[0] + c2L[0]) * 0.5;
  const myL = (c1L[1] + c2L[1]) * 0.5;
  const dxL = c2L[0] - c1L[0];
  const dyL = c2L[1] - c1L[1];
  const lenL = Math.hypot(dxL, dyL) || 1;
  const nxL = -dyL / lenL;
  const nyL = dxL / lenL;
  const bHalf = 250 * Math.max(leftA * 0.5, tHard);

  g.line(
    [mxL - nxL * bHalf, myL - nyL * bHalf, mxL + nxL * bHalf, myL + nyL * bHalf],
    P.coral,
    2.8,
    Math.max(leftA * 0.55, tHard) * 0.92,
    false,
    true,
    true,
    8 * tHard,
  );

  // Left points snapping sharply to cyan (cluster 0) or gold (cluster 1)
  const [aPreHard, aPostHard] = crossfade(tHard);
  for (const pt of COMPARE_POINTS) {
    const [sx, sy] = mapL(pt.u, pt.v);
    if (aPreHard > 0.01) {
      drawGlowDot(g, sx, sy, pt.r, P.white, {a: leftA * aPreHard * 0.85, glow: 4});
    }
    if (aPostHard > 0.01) {
      const col = pt.hard === 0 ? P.gold : P.cyan;
      drawGlowDot(g, sx, sy, pt.r, col, {a: leftA * aPostHard * 0.92, glow: 6});
    }
  }
  // Left centroids
  const drawCentroidX = (pt: Point, col: string, a: number) => {
    if (a <= 0.005) return;
    const d = 11;
    g.line([pt[0] - d, pt[1] - d, pt[0] + d, pt[1] + d], col, 3.4, a, false, true, false, 10);
    g.line([pt[0] + d, pt[1] - d, pt[0] - d, pt[1] + d], col, 3.4, a, false, true, false, 10);
  };
  drawCentroidX(c1L, P.gold, leftA);
  drawCentroidX(c2L, P.cyan, leftA);

  // --- RIGHT SIDE: Soft Assignment (Multivariate Gaussian Ellipses) ---
  const rightA = Math.max(intro * 0.35, tSoft);
  safeText(g, 'Soft Assignment', rCx, 134, 28, 'anchor', {
    color: P.cyan,
    a: rightA * 0.96,
    weight: 700,
  });

  // Floating parameter tuple above right
  const paramA = Math.max(tRefit * 0.5, tPhi);
  if (tRefit > 0.005) {
    g.tex(
      `(\\textcolor{${P.gold}}{\\phi_j},\\; \\textcolor{${P.cyan}}{\\mu_j},\\; \\textcolor{${P.green}}{\\Sigma_j})`,
      rCx,
      198,
      34,
      'formula',
      {
        a: clamp(Math.max(tRefit, paramA) * 1.4),
        write: tRefit,
        glow: 8 * tPhi,
      },
    );
  }

  // Translucent multivariate Gaussian level-set ellipses + glowing eigenvector axes
  const ellA = Math.max(rightA * 0.65, tEll);
  const c1R = mapR(COMPARE_CLUSTERS.c1.u, COMPARE_CLUSTERS.c1.v);
  const c2R = mapR(COMPARE_CLUSTERS.c2.u, COMPARE_CLUSTERS.c2.v);

  const drawGaussianContour = (
    center: Point,
    rxNorm: number,
    ryNorm: number,
    ang: number,
    col: string,
    a: number,
    showAxes: number,
  ) => {
    if (a <= 0.005) return;
    const rx = rxNorm * radX;
    const ry = ryNorm * radY;
    // Screen y is flipped relative to v -> negate angle for screen coordinates
    const screenAng = -ang;
    // Outer 2.1-sigma translucent level set
    drawRotatedEllipse(g, center[0], center[1], rx * 1.45, ry * 1.45, screenAng, {
      fill: col,
      line: col,
      st: 1.8,
      a: a * 0.65,
      fillAlpha: 0.11,
      main: true,
    });
    // Mid 1.4-sigma level set
    drawRotatedEllipse(g, center[0], center[1], rx * 0.98, ry * 0.98, screenAng, {
      fill: col,
      line: col,
      st: 2.2,
      a: a * 0.82,
      fillAlpha: 0.14,
      glow: 6,
      main: true,
    });
    // Core 0.65-sigma level set
    drawRotatedEllipse(g, center[0], center[1], rx * 0.52, ry * 0.52, screenAng, {
      line: col,
      st: 2.0,
      a: a * 0.9,
      glow: 8,
    });
    // Eigenvector axes of Sigma_j
    if (showAxes > 0.005) {
      const ca = Math.cos(screenAng);
      const sa = Math.sin(screenAng);
      const aLen = rx * 1.15 * showAxes;
      const bLen = ry * 1.15 * showAxes;
      g.line(
        [center[0], center[1], center[0] + ca * aLen, center[1] + sa * aLen],
        P.green,
        2.8,
        showAxes * 0.95,
        true,
        false,
        false,
        10,
      );
      g.line(
        [center[0], center[1], center[0] - sa * bLen, center[1] + ca * bLen],
        P.lightCyan,
        2.2,
        showAxes * 0.88,
        true,
        false,
        false,
        8,
      );
    }
    drawGlowDot(g, center[0], center[1], 5.5, col, {a, glow: 10});
  };

  const eigA = Math.max(tCov * 0.6, tEll);
  drawGaussianContour(c1R, COMPARE_CLUSTERS.c1.rx, COMPARE_CLUSTERS.c1.ry, COMPARE_CLUSTERS.c1.ang, P.gold, ellA, eigA);
  drawGaussianContour(c2R, COMPARE_CLUSTERS.c2.rx, COMPARE_CLUSTERS.c2.ry, COMPARE_CLUSTERS.c2.ang, P.cyan, ellA, eigA);

  if (tEll > 0.005) {
    safeText(g, 'Level Sets', rCx + 245, 760, 22, 'anchor', {
      color: P.green,
      a: tEll * 0.92,
    });
  }

  // Right soft-blended points (dual-layer crossfade gold/cyan by exact posterior p2!)
  for (const pt of COMPARE_POINTS) {
    const [sx, sy] = mapR(pt.u, pt.v);
    const w1 = 1 - pt.p2;
    const w2 = pt.p2;
    if (w1 > 0.04) {
      g.dot(sx, sy, pt.r, P.gold, rightA * w1 * 0.9, false, 4);
    }
    if (w2 > 0.04) {
      g.dot(sx, sy, pt.r, P.cyan, rightA * w2 * 0.9, false, 4);
    }
    g.dot(sx, sy, pt.r * 0.34, P.white, rightA * 0.65);
  }

  // Featured Midpoint Photon: Split 0.50 / 0.50 cyan-gold halo
  const midPt = mapR(FEATURED_MIDPOINT.u, FEATURED_MIDPOINT.v);
  if (tMid > 0.005) {
    drawArcPath(g, midPt[0], midPt[1], 18, Math.PI * 0.5, Math.PI * 1.5, P.gold, {
      st: 4.0,
      a: tMid * 0.96,
      glow: 12,
    });
    drawArcPath(g, midPt[0], midPt[1], 18, -Math.PI * 0.5, Math.PI * 0.5, P.cyan, {
      st: 4.0,
      a: tMid * 0.96,
      glow: 12,
    });
    drawGlowDot(g, midPt[0], midPt[1], 5.5, P.white, {a: tMid, glow: 10});
    g.line([midPt[0], midPt[1] - 20, midPt[0] - 42, midPt[1] - 115], P.gold, 1.8, tMid * 0.82, false, false, true);
    safeText(g, '0.50 / 0.50', midPt[0] - 48, midPt[1] - 142, 24, 'number', {
      color: P.gold,
      a: tMid * 0.96,
      weight: 700,
    });
  }

  // Featured Deep Interior Photon: Solid 0.98 cyan halo
  const deepPt = mapR(FEATURED_INTERIOR.u, FEATURED_INTERIOR.v);
  if (tDeep > 0.005) {
    drawRing(g, deepPt[0], deepPt[1], 18, P.cyan, {st: 4.0, a: tDeep * 0.96, glow: 14});
    drawGlowDot(g, deepPt[0], deepPt[1], 6.0, P.cyan, {a: tDeep, glow: 12});
    g.line([deepPt[0] + 10, deepPt[1] + 18, deepPt[0] + 46, deepPt[1] + 92], P.cyan, 1.8, tDeep * 0.82, false, false, true);
    safeText(g, '0.98', deepPt[0] + 54, deepPt[1] + 118, 25, 'number', {
      color: P.cyan,
      a: tDeep * 0.96,
      weight: 700,
    });
  }
}

// ===========================================================================
// s04 · s04_intractable_marginal_likelihood (2779f)
// Pure black derivation stage:
//   Top: Generative model z^(i) ~ Multinomial(phi), x^(i)|z^(i)=j ~ N(mu_j, Sigma_j)
//   Center hero: l(theta) = sum_i log( sum_{z^(i)=1}^k p(x^(i), z^(i); theta) )
//     with gold \log and coral trapped inner sum lock!
//   Bottom contrasting ghosted observed-z additive split in emerald.
// ===========================================================================
function s04IntractableMarginalLikelihood(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tGen = on(b, 'gen', 46);
  const tMulti = on(b, 'multinom', 48);
  const tGauss = on(b, 'gauss', 48);
  const tMarg = on(b, 'marginal', 52);
  const tInner = on(b, 'innerSum', 44);
  const tTrap = on(b, 'trapped', 48);
  const tNoClosed = on(b, 'noClosed', 32);

  // Subtle geometric framing rails (pure 3B1B minimalist lines, main=true for stage bounds)
  g.line([210, 128, 1710, 128], P.axis, 1.4, intro * 0.42, false, true);
  g.line([210, 775, 1710, 775], P.axis, 1.4, intro * 0.42, false, true);

  // --- Tier 1 (y = 215): Generative Model from Ma & Ng Ch. 11 ---
  const genDim = mix(1.0, 0.55, tMarg);
  const genA = Math.max(intro * 0.5, tGen) * genDim;

  // Compact graphical model diagram z^(i) -> x^(i) on far left of Tier 1
  const gCx1 = 300;
  const gCx2 = 468;
  const gCy = 218;
  drawRing(g, gCx1, gCy, 34, P.gold, {st: 2.6, a: genA * 0.92, glow: 8 * (1 - tMarg), main: true});
  g.tex(`\\textcolor{${P.gold}}{z^{(i)}}`, gCx1, gCy, 28, 'formula', {a: genA});
  g.line([gCx1 + 38, gCy, gCx2 - 38, gCy], P.gloss, 2.4, genA * 0.85, true);
  drawRotatedEllipse(g, gCx2, gCy, 34, 34, 0, {
    fill: P.cyan,
    line: P.cyan,
    st: 2.6,
    a: genA * 0.92,
    fillAlpha: 0.22,
    main: true,
  });
  g.tex(`\\textcolor{${P.white}}{x^{(i)}}`, gCx2, gCy, 28, 'formula', {a: genA});

  // Multinomial & Gaussian equations
  if (tMulti > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{z^{(i)}} \\sim \\mathrm{Multinomial}(\\textcolor{${P.gold}}{\\phi})`,
      835,
      218,
      33,
      'formula',
      {
        a: clamp(tMulti * 1.4) * genDim,
        write: tMulti,
      },
    );
  }
  if (tGauss > 0.005) {
    g.tex(
      `\\textcolor{${P.cyan}}{x^{(i)}} \\mid z^{(i)} = j \\sim \\mathcal{N}(\\textcolor{${P.cyan}}{\\mu_j},\\; \\textcolor{${P.green}}{\\Sigma_j})`,
      1410,
      218,
      33,
      'formula',
      {
        a: clamp(tGauss * 1.4) * genDim,
        write: tGauss,
      },
    );
  }

  // --- Tier 2 (y = 435): Hero Marginal Log-Likelihood with Trapped Sum Highlight ---
  const heroY = 435;
  const heroTex =
    `\\ell(\\theta) = \\sum_{i=1}^{n} \\textcolor{${P.gold}}{\\log} \\!\\left(` +
    `\\textcolor{${P.coral}}{\\sum_{z^{(i)}=1}^{k}} p(x^{(i)}, z^{(i)}; \\theta)\\right)`;
  const heroSize = 46;

  if (tMarg > 0.005) {
    g.tex(heroTex, 960, heroY, heroSize, 'formula', {
      color: P.white,
      a: clamp(tMarg * 1.4),
      write: tMarg,
      glow: 8 * tTrap,
    });
  }

  // Coral parenthesis lock bracket highlighting the trapped inner sum under log
  const lockA = Math.max(tInner * 0.45, tTrap);
  if (lockA > 0.005) {
    const heroM = measureTex(heroTex, heroSize);
    // Cleanly frame (\sum_{z^(i)=1}^k p(x^(i), z^(i); \theta)) to the right of gold \log
    const boxX = 960 - heroM.width * 0.5 + heroM.width * 0.438;
    const boxW = heroM.width * 0.585;
    const boxY = heroY - 78;
    const boxH = 156;
    g.rect([boxX, boxY, boxW, boxH], P.coral, 2.8, lockA * 0.92, true, true, 12 * tTrap);

    // Callout arrow & sparse label "Trapped Sum"
    const lblX = boxX + boxW * 0.5;
    safeText(g, 'Trapped Sum', lblX, boxY - 28, 24, 'anchor', {
      color: P.coral,
      a: tTrap * 0.96,
      weight: 700,
    });
  }

  // No closed-form MLE indicator on noClosed cue
  if (tNoClosed > 0.005) {
    g.tex(`\\nabla_{\\theta} \\ell(\\theta) = 0 \\;\\;\\not\\Longrightarrow\\;\\; \\text{closed form}`, 960, 574, 32, 'formula', {
      color: P.coral,
      a: clamp(tNoClosed * 1.4),
      write: tNoClosed,
      glow: 8,
    });
  }

  // --- Tier 3 (y = 695): Contrasting Ghosted Observed-z Additive Split in Emerald ---
  const obsA = Math.max(intro * 0.25, tGauss * 0.42, tTrap * 0.85);
  safeText(g, 'Observed z', 310, 695, 24, 'anchor', {
    color: P.green,
    a: obsA * 0.88,
    weight: 700,
  });
  g.tex(
    `\\sum_{i=1}^{n} \\Bigl(\\textcolor{${P.green}}{\\log p(x^{(i)} \\mid z^{(i)}; \\theta)} + \\textcolor{${P.green}}{\\log p(z^{(i)}; \\theta)}\\Bigr)`,
    1075,
    695,
    34,
    'formula',
    {
      color: P.gloss,
      a: obsA * 0.84,
      write: 1,
    },
  );
}

// ===========================================================================
// s05 · s05_concave_log_chord (2472f)
// Crisp 2D Cartesian axes (x > 0) centered on canvas.
// Luminous cyan curve f(x) = log x; markers a, b on x-axis rising to (a, log a), (b, log b);
// bright emerald secant chord; sliding gold bead lambda*a + (1-lambda)*b glides along chord,
// projecting vertically up to log(lambda*a + (1-lambda)*b), illuminating strict vertical gap.
// ===========================================================================
const LOG_AX = createAxes2D({
  x0: 270,
  y0: 750,
  x1: 1650,
  y1: 145,
  xRange: [0, 7.6],
  yRange: [-0.8, 2.35],
});

function s05ConcaveLogChord(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tAdd = on(b, 'additive', 42);
  const tBridge = on(b, 'bridge', 46);
  const tJensen = on(b, 'jensen', 44);
  const tCurve = on(b, 'logCurve', 58);
  const tAB = on(b, 'ptsAB', 48);
  const tChord = on(b, 'chord', 48);
  const tLam = on(b, 'lam', 44);
  const tGap = on(b, 'gap', 48);

  // Brief opening contrast (0..1128) cleanly swapped out via phaseSwap before log curve takes full stage!
  const bridgeStart = cueFrame(b, 'bridge');
  const swapT = ease(clamp((b.frame - (bridgeStart - 20)) / 70));
  const [aIntroEq, aPlot] = phaseSwap(swapT);

  // Phase 1 (0..~1000): Clean observed-z product -> additive split -> bridge transition
  if (aIntroEq > 0.005) {
    // Minimalist structural bracket so main apparatus bounds stay full-width during early frames
    g.line([250, 210, 1670, 210], P.axis, 1.4, intro * aIntroEq * 0.45, false, true);
    g.line([250, 720, 1670, 720], P.axis, 1.4, intro * aIntroEq * 0.45, false, true);

    g.tex(
      `\\log\\bigl(\\textcolor{${P.cyan}}{p(x^{(i)} \\mid z^{(i)})}\\cdot\\textcolor{${P.gold}}{p(z^{(i)})}\\bigr)`,
      960,
      340,
      44,
      'formula',
      {a: intro * aIntroEq},
    );
    if (tAdd > 0.005) {
      g.line([960, 405, 960, 495], P.green, 3.0, tAdd * aIntroEq * 0.92, true, false, false, 10);
      g.tex(
        `\\textcolor{${P.green}}{\\log p(x^{(i)} \\mid z^{(i)}) + \\log p(z^{(i)})}`,
        960,
        565,
        44,
        'formula',
        {a: clamp(tAdd * 1.4) * aIntroEq, write: tAdd, glow: 8},
      );
    }
  }

  // Phase 2 (~1000..2472): Concave f(x) = log x Cartesian Plot & Sliding Chord Geometry
  if (aPlot > 0.005) {
    drawAxes2D(g, LOG_AX, {
      a: aPlot,
      axisColor: P.gloss,
      gridAlpha: 0.12,
      xTicks: [1, 2, 3, 4, 5, 6, 7],
      yTicks: [0, 1, 2],
      xFmt: (v) => String(v),
      yFmt: (v) => String(v),
      main: true,
    });
    // Zero horizontal baseline y = 0
    const yZero = LOG_AX.py(0);
    g.line([LOG_AX.x0, yZero, LOG_AX.x1, yZero], P.axis, 1.4, aPlot * 0.65, false, false, true);
    g.tex(`\\textcolor{${P.gloss}}{x > 0}`, LOG_AX.x1 - 24, LOG_AX.y0 + 54, 24, 'formula', {
      a: aPlot * 0.88,
    });

    // Concave f(x) = log x draws smoothly left-to-right
    const curveDrawT = Math.max(tJensen * 0.25, tCurve);
    if (curveDrawT > 0.005) {
      drawCurve2D(g, LOG_AX, (x) => Math.log(x), {
        xMin: 0.48,
        xMax: 7.35,
        steps: 120,
        color: P.cyan,
        st: 4.0,
        a: aPlot * 0.96,
        t: curveDrawT,
        glow: 12,
        main: true,
      });
      safeText(g, 'Concave Curve', 540, 224, 25, 'anchor', {
        color: P.cyan,
        a: aPlot * curveDrawT * 0.94,
        weight: 700,
      });
      g.tex(`\\textcolor{${P.cyan}}{f(x) = \\log x}`, 540, 284, 34, 'formula', {
        a: aPlot * clamp(tCurve * 1.4),
        write: tCurve,
      });
    }

    // Anchor points a = 1.15 and b = 6.25
    const xa = 1.15;
    const xb = 6.25;
    const ya = Math.log(xa);
    const yb = Math.log(xb);
    const pAx = LOG_AX.px(xa);
    const pAy = LOG_AX.py(ya);
    const pBx = LOG_AX.px(xb);
    const pBy = LOG_AX.py(yb);

    if (tAB > 0.005) {
      // Vertical stems rising from x-axis to curve
      g.line([pAx, LOG_AX.y0, pAx, mix(LOG_AX.y0, pAy, tAB)], P.lightCyan, 2.0, aPlot * tAB * 0.78, false, false, true);
      g.line([pBx, LOG_AX.y0, pBx, mix(LOG_AX.y0, pBy, tAB)], P.lightCyan, 2.0, aPlot * tAB * 0.78, false, false, true);
      drawGlowDot(g, pAx, pAy, 6.5, P.cyan, {a: aPlot * tAB, glow: 10});
      drawGlowDot(g, pBx, pBy, 6.5, P.cyan, {a: aPlot * tAB, glow: 10});
      g.tex(`\\textcolor{${P.lightCyan}}{a}`, pAx, LOG_AX.y0 + 54, 28, 'formula', {a: aPlot * tAB});
      g.tex(`\\textcolor{${P.lightCyan}}{b}`, pBx, LOG_AX.y0 + 54, 28, 'formula', {a: aPlot * tAB});
      g.tex(`(a, \\log a)`, pAx + 20, pAy + 44, 24, 'formula', {
        color: P.gloss,
        a: aPlot * tAB * 0.9,
        align: 'left',
      });
      g.tex(`(b, \\log b)`, pBx, pBy - 44, 24, 'formula', {
        color: P.gloss,
        a: aPlot * tAB * 0.9,
        align: 'center',
      });
    }

    // Bright emerald secant chord connecting (a, log a) and (b, log b)
    if (tChord > 0.005) {
      const cxEnd = mix(pAx, pBx, tChord);
      const cyEnd = mix(pAy, pBy, tChord);
      g.line([pAx, pAy, cxEnd, cyEnd], P.green, 3.6, aPlot * tChord * 0.96, false, true, false, 12);
      safeText(g, 'Secant Chord', mix(pAx, pBx, 0.72), mix(pAy, pBy, 0.72) + 48, 24, 'anchor', {
        color: P.green,
        a: aPlot * tChord * 0.94,
        weight: 700,
      });
    }

    // Sliding gold bead x_lam = lam*a + (1-lam)*b gliding smoothly and settling cleanly at lam = 0.54 by frame 2295!
    if (tLam > 0.005) {
      const lamStart = cueFrame(b, 'lam');
      // Smooth deterministic sweep: 0.78 -> 0.25 -> 0.54 (settles completely by frame 2300 << 2360!)
      const u1 = ease(clamp((b.frame - lamStart) / 180));
      const u2 = ease(clamp((b.frame - (lamStart + 180)) / 170));
      const lam = mix(mix(0.78, 0.24, u1), 0.54, u2);

      const xMid = lam * xa + (1 - lam) * xb;
      const yChord = lam * ya + (1 - lam) * yb;
      const yCurve = Math.log(xMid);
      const sXm = LOG_AX.px(xMid);
      const sYc = LOG_AX.py(yChord);
      const sYf = LOG_AX.py(yCurve);

      // Vertical projection stem from x-axis to chord
      g.line([sXm, LOG_AX.y0, sXm, sYc], P.gold, 1.8, aPlot * tLam * 0.65, false, false, true);

      // Illuminated strict vertical gap segment between chord and curve above it
      const gapT = Math.max(tLam * 0.45, tGap);
      g.line([sXm, sYc, sXm, mix(sYc, sYf, gapT)], P.gold, 4.4, aPlot * gapT * 0.98, false, true, false, 16);

      // Chord bead (green-gold) & Curve bead (radiant gold)
      drawGlowDot(g, sXm, sYc, 7.2, P.green, {a: aPlot * tLam, glow: 12});
      drawRing(g, sXm, sYc, 11.5, P.gold, {st: 2.2, a: aPlot * tLam * 0.85, glow: 8});
      if (gapT > 0.5) {
        const topA = ease((gapT - 0.5) / 0.5);
        drawGlowDot(g, sXm, sYf, 7.6, P.gold, {a: aPlot * topA, glow: 14});
      }

      // Clean formula readout above/below the gap (zero overlap with curve!)
      g.tex(
        `\\textcolor{${P.gold}}{\\log(\\lambda a + (1-\\lambda) b)} \\;>\\; \\textcolor{${P.green}}{\\lambda \\log a + (1-\\lambda)\\log b}`,
        960,
        104,
        33,
        'formula',
        {
          a: aPlot * clamp(tGap * 1.4),
          write: tGap,
          glow: 8,
        },
      );
      g.tex(`\\lambda a + (1-\\lambda)b`, sXm, LOG_AX.y0 + 54, 24, 'formula', {
        color: P.gold,
        a: aPlot * tLam * 0.94,
      });
    }
  }
}

// ===========================================================================
// s06 · s06_jensen_inequality_proof (3096f) — ARCHIVAL 300gsm COTTON-PAPER PLATE #1
// Ma & Ng, CS229 Notes, Ch. 11.2, pp. 153-154
// Top band: Convex Jensen E[f(X)] >= f(E[X]) (f''(x) >= 0, H >= 0) + strict equality box
// Bottom band: Strictly Concave log x (f''(x) = -1/x^2 < 0) -> E[log X] <= log E[X]
// ZERO CJK characters anywhere on plate!
// ===========================================================================
function s06JensenInequalityProof(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tTitle = on(b, 'title', 42);
  const tConv = on(b, 'convex', 48);
  const tHess = on(b, 'hessian', 44);
  const tIneq = on(b, 'ineq', 50);
  const tStrict = on(b, 'strict', 48);
  const tConst = on(b, 'constX', 44);
  const tLogC = on(b, 'logConcave', 48);
  const tRev = on(b, 'reverses', 48);

  // Tactile cotton-rag physical settle over first 44f, then 100% locked identity (0 shimmer!)
  const settle = ease(clamp(b.frame / 44));
  if (settle < 0.9999) {
    g.camera(mix(1.012, 1.0, settle), 0, mix(-6, 0, settle), [960, 466]);
  }

  // 300gsm Arches archival cotton rag sheet: x in [148, 1772] (84.6% W), y in [96, 836] (83.1% ART_BOTTOM)
  const px = 148;
  const py = 96;
  const pw = 1624;
  const ph = 740;
  g.paper([px, py, pw, ph], intro, 22911);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;
  const prussian = PAPER_INK.prussian;
  const emerald = PAPER_INK.emerald;
  const ochre = PAPER_INK.ochre;
  const vermilion = PAPER_INK.vermilion;

  // --- Masthead + Double Booktabs Rule ---
  safeText(g, "Jensen's Inequality", 960, 144, 34, 'anchor', {
    color: ink,
    a: Math.max(intro * 0.85, tTitle),
    weight: 700,
  });
  g.booktabsRule(228, 1692, 178, ruleInk, {
    a: intro * 0.85,
    t: ease(clamp(b.frame / 48)),
    double: true,
    seed: 601,
  });

  // =========================================================================
  // TOP SECTION (y = 196..478): CONVEX CASE
  // =========================================================================
  const topA = Math.max(intro * 0.45, tConv);

  // Left: Hand-inked Convex Bowl Diagram (x: 235..670, y: 215..458)
  const cX0 = 250;
  const cY0 = 442;
  const cX1 = 650;
  const cY1 = 228;
  // Soft Prussian watercolor wash behind convex bowl diagram
  g.watercolor([cX0 - 12, cY1 - 6, cX1 - cX0 + 24, cY0 - cY1 + 22], PAPER_INK.prussianWash, {
    a: topA * 0.24,
    t: topA,
    style: 'wash',
    seed: 607,
    pooling: 0.65,
  });
  g.inkLine([cX0, cY0, cX1, cY0], sepia, {st: 1.8, a: topA * 0.82, t: topA, arrow: true, seed: 611, wobble: 0.45, wetTip: false});
  g.inkLine([cX0 + 18, cY0 + 8, cX0 + 18, cY1], sepia, {st: 1.8, a: topA * 0.82, t: topA, arrow: true, seed: 613, wobble: 0.45, wetTip: false});

  // Convex U-curve f(x)
  const p0C: Point = [295, 260];
  const c1C: Point = [375, 452];
  const c2C: Point = [525, 452];
  const p1C: Point = [615, 250];
  g.inkBezier(p0C, c1C, c2C, p1C, prussian, {st: 3.0, a: topA * 0.96, t: topA, seed: 617, wobble: 0.6, wetTip: true});

  // Secant chord above convex curve & midpoint gap (E[f(X)] > f(E[X]))
  const qA: Point = [322, 304];
  const qB: Point = [590, 294];
  const qMidX = 456;
  const qChordY = 299;
  const qCurveY = 402;
  if (tIneq > 0.005) {
    g.inkLine([qA[0], qA[1], qB[0], qB[1]], ochre, {st: 2.2, a: tIneq * 0.88, t: tIneq, dashed: true, seed: 619, wobble: 0.4, wetTip: false});
    g.inkLine([qMidX, qCurveY, qMidX, qChordY], vermilion, {st: 2.8, a: tIneq * 0.92, t: tIneq, seed: 623, wobble: 0.3, wetTip: true});
    g.dot(qMidX, qChordY, 5.2, ochre, tIneq);
    g.dot(qMidX, qCurveY, 5.2, prussian, tIneq);
    g.tex(`\\textcolor{${ochre}}{\\mathbb{E}[f(X)]}`, qMidX + 14, qChordY - 22, 20, 'formula', {
      a: tIneq * 0.94,
      align: 'left',
      ink: 'fountain',
    });
    g.tex(`\\textcolor{${prussian}}{f(\\mathbb{E}[X])}`, qMidX + 14, qCurveY + 18, 20, 'formula', {
      a: tIneq * 0.94,
      align: 'left',
      ink: 'fountain',
    });
  }

  // Right of Top Band (x: 720..1690): Convex Statement + Strict Equality Box
  g.watercolor([725, 206, 7.5, 42], prussian, {a: topA * 0.94, t: topA, style: 'bar', seed: 629});
  safeText(g, 'Convex', 748, 226, 26, 'anchor', {
    color: prussian,
    a: topA * 0.96,
    align: 'left',
    weight: 700,
  });
  if (tConv > 0.005) {
    g.tex(
      `f''(x) \\ge 0 \\quad (\\text{or } H \\succeq 0)`,
      1275,
      226,
      27,
      'formula',
      {
        color: sepia,
        a: Math.max(tConv * 0.72, tHess) * 0.95,
        write: tConv,
        ink: 'fountain',
      },
    );
  }

  // Hero Convex Jensen Inequality with Prussian watercolor wash
  if (tIneq > 0.005) {
    g.watercolor([745, 278, 910, 74], PAPER_INK.prussianWash, {
      a: tIneq * 0.42,
      t: tIneq,
      style: 'wash',
      seed: 631,
      pooling: 0.72,
    });
    g.tex(
      `\\textcolor{${prussian}}{\\mathbb{E}\\bigl[f(X)\\bigr]} \\;\\ge\\; \\textcolor{${ink}}{f\\bigl(\\mathbb{E}[X]\\bigr)}`,
      1200,
      316,
      44,
      'formula',
      {
        color: ink,
        a: clamp(tIneq * 1.4),
        write: tIneq,
        ink: 'fountain',
      },
    );
  }

  // Highlighted Strict Equality Box: X = E[X] a.s. (constant w.p. 1)
  const eqBoxA = Math.max(tStrict * 0.85, tConst);
  if (eqBoxA > 0.005) {
    g.watercolor([745, 386, 910, 72], PAPER_INK.goldWash, {
      a: eqBoxA * 0.58,
      t: eqBoxA,
      style: 'wash',
      seed: 641,
      pooling: 0.78,
    });
    g.watercolor([735, 388, 7.5, 68], ochre, {a: eqBoxA * 0.94, t: eqBoxA, style: 'bar', seed: 643});
    g.tex(
      `\\text{Strictly convex: equality} \\;\\iff\\; \\textcolor{${vermilion}}{X = \\mathbb{E}[X] \\text{ a.s.}}`,
      1200,
      422,
      28,
      'formula',
      {
        color: ink,
        a: clamp(eqBoxA * 1.4),
        write: tStrict,
        ink: 'fountain',
      },
    );
  }

  // --- Middle Booktabs Rule separating Convex & Strictly Concave ---
  g.booktabsRule(228, 1692, 488, ruleInk, {
    a: intro * 0.65,
    t: ease(clamp((b.frame - 24) / 56)),
    double: false,
    seed: 647,
  });

  // =========================================================================
  // BOTTOM SECTION (y = 510..792): STRICTLY CONCAVE log x CASE
  // =========================================================================
  const botA = Math.max(tLogC * 0.82, tRev);

  // Left: Hand-inked Concave log x Diagram (x: 235..670, y: 525..768)
  const lX0 = 250;
  const lY0 = 752;
  const lX1 = 650;
  const lY1 = 532;
  if (botA > 0.005) {
    g.watercolor([lX0 - 12, lY1 - 6, lX1 - lX0 + 24, lY0 - lY1 + 22], PAPER_INK.emeraldWash, {
      a: botA * 0.25,
      t: botA,
      style: 'wash',
      seed: 653,
      pooling: 0.65,
    });
    g.inkLine([lX0, lY0, lX1, lY0], sepia, {st: 1.8, a: botA * 0.82, t: botA, arrow: true, seed: 659, wobble: 0.45, wetTip: false});
    g.inkLine([lX0 + 18, lY0 + 8, lX0 + 18, lY1], sepia, {st: 1.8, a: botA * 0.82, t: botA, arrow: true, seed: 661, wobble: 0.45, wetTip: false});

    // Concave log x arch
    const p0L: Point = [292, 728];
    const c1L: Point = [345, 588];
    const c2L: Point = [475, 558];
    const p1L: Point = [620, 548];
    g.inkBezier(p0L, c1L, c2L, p1L, emerald, {st: 3.0, a: botA * 0.96, t: botA, seed: 673, wobble: 0.6, wetTip: true});

    // Secant chord BELOW concave log curve
    const rA: Point = [312, 682];
    const rB: Point = [600, 552];
    const rMidX = 456;
    const rChordY = 617;
    const rCurveY = 574;
    g.inkLine([rA[0], rA[1], rB[0], rB[1]], ochre, {st: 2.2, a: botA * 0.88, t: botA, dashed: true, seed: 677, wobble: 0.4, wetTip: false});
    g.inkLine([rMidX, rChordY, rMidX, rCurveY], vermilion, {st: 2.8, a: botA * 0.94, t: botA, seed: 683, wobble: 0.3, wetTip: true});
    g.dot(rMidX, rChordY, 5.2, ochre, botA);
    g.dot(rMidX, rCurveY, 5.2, emerald, botA);
    g.tex(`\\textcolor{${emerald}}{\\log \\mathbb{E}[X]}`, rMidX - 16, rCurveY - 24, 20, 'formula', {
      a: botA * 0.94,
      align: 'right',
      ink: 'fountain',
    });
    g.tex(`\\textcolor{${ochre}}{\\mathbb{E}[\\log X]}`, rMidX + 16, rChordY + 26, 20, 'formula', {
      a: botA * 0.94,
      align: 'left',
      ink: 'fountain',
    });
  }

  // Right of Bottom Band: Strictly Concave Statement + Reversed Inequality
  if (tLogC > 0.005) {
    g.watercolor([725, 522, 7.5, 42], emerald, {a: tLogC * 0.94, t: tLogC, style: 'bar', seed: 691});
    safeText(g, 'Strictly Concave', 748, 542, 26, 'anchor', {
      color: emerald,
      a: tLogC * 0.96,
      align: 'left',
      weight: 700,
    });
    g.tex(`f(x) = \\log x,\\quad f''(x) = -\\frac{1}{x^2} < 0`, 1330, 542, 27, 'formula', {
      color: sepia,
      a: clamp(tLogC * 1.4) * 0.95,
      write: tLogC,
      ink: 'fountain',
    });
  }

  if (tRev > 0.005) {
    g.watercolor([745, 622, 910, 82], PAPER_INK.emeraldWash, {
      a: tRev * 0.44,
      t: tRev,
      style: 'wash',
      seed: 701,
      pooling: 0.78,
    });
    g.tex(
      `\\textcolor{${emerald}}{\\mathbb{E}\\bigl[\\log X\\bigr]} \\;\\textcolor{${vermilion}}{\\le}\\; \\textcolor{${ink}}{\\log\\bigl(\\mathbb{E}[X]\\bigr)}`,
      1200,
      664,
      46,
      'formula',
      {
        color: ink,
        a: clamp(tRev * 1.4),
        write: tRev,
        ink: 'fountain',
      },
    );
  }

  // Provenance Footer strictly inside archival paper (y = 812 <= 836 << 890)
  safeText(g, 'Ma & Ng, CS229 Notes, Ch. 11.2, pp. 153–154', px + pw - 52, py + ph - 24, 19, 'source', {
    color: sepia,
    a: intro * 0.9,
    align: 'right',
  });
}

// ===========================================================================
// s07 · s07_em_landscape_sketch (2817f)
// Dramatic cinema3d.ts 3D non-convex multi-peak likelihood ridge l(theta)
// rotates smoothly into the locked 2D profile slice l(theta) over theta = (phi, mu, Sigma),
// then drops glowing gold marker theta^(t) rising to l(theta^(t)) on the left flank.
// ===========================================================================
function s07EmLandscapeSketch(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tParams = on(b, 'params', 48);
  const tAxis = on(b, 'axisTheta', 60);
  const tPeaks = on(b, 'peaks', 48);
  const tNonConv = on(b, 'nonConvex', 48);
  const tNoGlob = on(b, 'noGlobal', 46);
  const tGuess = on(b, 'guess', 48);
  const tHeight = on(b, 'height', 48);

  // Smooth handoff from 3D multi-peak ridge (0..1080) into locked 2D profile slice (1026..2817)
  const [a3D, a2D] = crossfade(tAxis);

  // --- Phase 1: Dramatic cinema3d.ts 3D Non-Convex Likelihood Surface ---
  if (a3D > 0.005) {
    // Bounded orbital rotation into side-on slice alignment (zero idle jitter!)
    const rotU = ease(clamp(b.frame / 940));
    const yaw = mix(-0.58, -0.14, rotU);
    const pitch = mix(0.34, 0.20, rotU);
    const cam = makeCam3D({
      yaw,
      pitch,
      dist: 5.4,
      cx: 960,
      cy: 458,
      scale: 1260,
      target: [0, 0, 0.55],
      lightDir: [0.42, -0.52, 0.74],
    });

    drawGrid3D(g, cam, {
      xRange: [-1.85, 1.85],
      yRange: [-1.15, 1.15],
      z: 0,
      stepX: 0.616,
      stepY: 0.575,
      color: P.blue,
      borderColor: P.cyan,
      a: intro * a3D * 0.34,
      borderAlpha: intro * a3D * 0.78,
      st: 1.2,
      main: true,
    });
    drawAxes3D(g, cam, {
      xRange: [-1.85, 1.85],
      yRange: [-1.15, 1.15],
      zRange: [0, 1.45],
      origin: [-1.85, -1.15, 0],
      ticks: 4,
      color: P.gloss,
      a: intro * a3D * 0.75,
      main: true,
    });

    const surfaces: Surface3DSpec[] = [
      {
        fn: (u, v): Vec3 => [u, v, emLandscape3D(u, v)],
        uRange: [-1.78, 1.78],
        vRange: [-1.1, 1.1],
        opts: {
          nu: 22,
          nv: 18,
          color: P.cyan,
          color2: P.blue,
          wireColor: P.lightCyan,
          wireSt: 0.65,
          a: intro * a3D * 0.66,
          shadeStrength: 0.52,
          yMaxScreen: 865,
          main: true,
        },
      },
    ];
    drawSurfaces3D(g, cam, surfaces);

    // Highlighted central slice ridge along v = 0 that foreshadows the 2D profile!
    const ridgePts: Vec3[] = [];
    for (let i = 0; i <= 52; i++) {
      const u = mix(-1.78, 1.78, i / 52);
      ridgePts.push([u, 0, emLandscape3D(u, 0) + 0.02]);
    }
    drawCurve3D(g, cam, ridgePts, P.gold, {st: 3.4, a: intro * a3D * 0.92, glow: 12, main: true});

    safeText(g, 'Non-Convex Landscape', 960, 108, 28, 'anchor', {
      color: P.cyan,
      a: intro * a3D * 0.94,
      weight: 700,
    });
    if (tParams > 0.005) {
      g.tex(`\\theta = (\\textcolor{${P.gold}}{\\phi},\\; \\textcolor{${P.cyan}}{\\mu},\\; \\textcolor{${P.green}}{\\Sigma})`, 960, 825, 32, 'formula', {
        a: clamp(tParams * 1.4) * a3D,
        write: tParams,
      });
    }
  }

  // --- Phase 2: Locked 2D Profile Slice l(theta) (identical axes/curve to s08 & s09!) ---
  if (a2D > 0.005) {
    drawLockedEmAxesAndCurve(g, a2D, a2D, 1, 12);

    // Sparse English label in upper-left negative space
    safeText(g, 'Non-Convex Landscape', 420, 118, 26, 'anchor', {
      color: P.cyan,
      a: a2D * Math.max(0.55, tNonConv) * 0.94,
      weight: 700,
    });

    // Parameter axis tuple readout
    g.tex(`\\theta = (\\phi, \\mu, \\Sigma)`, EM_AX.x1 - 140, EM_AX.y0 + 48, 26, 'formula', {
      color: P.gloss,
      a: a2D * 0.88,
    });

    // Highlight multiple unequal peaks when "multiple peaks and valleys" is spoken
    const peakList: readonly [number, string][] = [
      [2.25, P.lightCyan],
      [6.25, P.gold],
      [8.75, P.lightCyan],
    ];
    if (tPeaks > 0.005) {
      // Fade peak halos gently once we zoom focus onto theta^(t)
      const peakA = tPeaks * mix(1, 0.35, tGuess);
      for (const [pkTh, pkCol] of peakList) {
        const px = EM_AX.px(pkTh);
        const py = EM_AX.py(emLikelihood(pkTh));
        drawRing(g, px, py, 13, pkCol, {st: 2.2, a: a2D * peakA * 0.85, glow: 8});
      }
    }

    // Subtle coral cross-out over global scan when "cannot guarantee global maximum" is spoken
    if (tNoGlob > 0.005) {
      const gPx = EM_AX.px(6.25);
      const gPy = EM_AX.py(emLikelihood(6.25));
      const noGA = tNoGlob * mix(1, 0.25, tGuess);
      drawRing(g, gPx, gPy, 22, P.coral, {st: 2.2, a: a2D * noGA * 0.8, glow: 8});
    }

    // Glowing gold initial guess theta^(t) dropping on x-axis & rising vertically to l(theta^(t))
    if (tGuess > 0.005) {
      const gx = EM_AX.px(EM_THETA_0);
      const gy = EM_AX.py(emLikelihood(EM_THETA_0));
      const stemTop = mix(EM_AX.y0, gy, tHeight);

      drawGlowDot(g, gx, EM_AX.y0, 6.8, P.gold, {a: a2D * tGuess, glow: 12});
      g.tex(`\\textcolor{${P.gold}}{\\theta^{(t)}}`, gx, EM_AX.y0 + 48, 30, 'formula', {
        a: a2D * clamp(tGuess * 1.4),
        write: tGuess,
      });

      if (tHeight > 0.005) {
        g.line([gx, EM_AX.y0, gx, stemTop], P.gold, 2.6, a2D * tHeight * 0.92, false, false, true, 8);
        if (tHeight > 0.8) {
          const hitA = ease((tHeight - 0.8) / 0.2);
          drawRing(g, gx, gy, 13, P.gold, {st: 2.8, a: a2D * hitA, glow: 12});
          drawGlowDot(g, gx, gy, 5.5, P.white, {a: a2D * hitA, glow: 10});
          g.tex(`\\textcolor{${P.gold}}{\\ell(\\theta^{(t)})}`, gx - 24, gy - 28, 28, 'formula', {
            a: a2D * hitA,
            align: 'right',
          });
        }
      }

      safeText(g, 'Local Search', 1520, 118, 26, 'anchor', {
        color: P.gold,
        a: a2D * tHeight * 0.94,
        weight: 700,
      });
    }
  }
}

// ===========================================================================
// s08 · s08_tight_lower_bound_surrogate (2609f)
// Continues locked 2D curve l(theta) from s07.
// Smooth emerald concave arch L_t(theta) unfurls cleanly underneath l(theta).
// Faint vertical coral gap ticks verify L_t(theta) <= l(theta) everywhere;
// radiant gold tangency ring pulses at (theta^(t), l(theta^(t))).
// Two compact g.tex equations sit cleanly in upper right negative space.
// ===========================================================================
function s08TightLowerBoundSurrogate(g: Stage, b: Clock) {
  const tSurr = on(b, 'surrogate', 56);
  const tAnchor = on(b, 'anchor', 46);
  const tLower = on(b, 'lowerBound', 52);
  const tTight = on(b, 'tight', 48);
  const tEqTight = on(b, 'eqTight', 48);
  const tTangent = on(b, 'tangent', 48);
  const tConcave = on(b, 'concave', 44);

  // Identical locked axes + true log-likelihood l(theta) from s07 (zero jump!)
  drawLockedEmAxesAndCurve(g, 1, 1, 1, 12);

  // Persistent anchor theta^(t) on x-axis and curve
  const gx = EM_AX.px(EM_THETA_0);
  const gy = EM_AX.py(emLikelihood(EM_THETA_0));
  g.line([gx, EM_AX.y0, gx, gy], P.gold, 2.4, 0.85, false, false, true, 6);
  drawGlowDot(g, gx, EM_AX.y0, 6.8, P.gold, {a: 1, glow: 10});
  g.tex(`\\textcolor{${P.gold}}{\\theta^{(t)}}`, gx, EM_AX.y0 + 48, 30, 'formula', {a: 1});

  // Smooth emerald concave surrogate arch L_t(theta) unfurling outward from theta^(t)
  if (tSurr > 0.005) {
    const xMin = mix(EM_THETA_0, 2.45, tSurr);
    const xMax = mix(EM_THETA_0, 7.65, tSurr);
    drawCurve2D(g, EM_AX, (th) => emSurrogate(th, EM_THETA_0, EM_CURV_0), {
      xMin,
      xMax,
      steps: 100,
      color: P.green,
      st: 4.0,
      a: clamp(tSurr * 1.3),
      t: 1,
      glow: mix(10, 16, tConcave),
      main: true,
    });
    // Subtle translucent emerald fill underneath the arch (only where above axis)
    const archPts: Point[] = [];
    for (let i = 0; i <= 56; i++) {
      const th = mix(xMin, xMax, i / 56);
      const val = emSurrogate(th, EM_THETA_0, EM_CURV_0);
      if (val >= EM_AX.yRange[0]) {
        archPts.push([EM_AX.px(th), EM_AX.py(val)]);
      }
    }
    if (archPts.length >= 3) {
      const firstX = archPts[0][0];
      const lastX = archPts[archPts.length - 1][0];
      g.poly([...archPts, [lastX, EM_AX.y0], [firstX, EM_AX.y0]], {
        fill: P.green,
        a: tSurr * 0.45,
        fillAlpha: 0.16,
        main: false,
      });
    }

    // Label L_t(theta) cleanly right of emerald arch flank
    g.tex(`\\textcolor{${P.green}}{L_t(\\theta)}`, EM_AX.px(6.85) + 32, EM_AX.py(emSurrogate(6.85, EM_THETA_0, EM_CURV_0)) + 24, 30, 'formula', {
      a: tSurr * 0.95,
      align: 'left',
    });
  }

  // Faint vertical coral gap ticks verifying L_t(theta) <= l(theta) everywhere
  if (tLower > 0.005) {
    const sampleThetas = [3.15, 3.65, 4.15, 5.25, 5.75, 6.25, 6.75];
    for (let i = 0; i < sampleThetas.length; i++) {
      const th = sampleThetas[i];
      const yLow = emSurrogate(th, EM_THETA_0, EM_CURV_0);
      if (yLow < EM_AX.yRange[0] + 0.05) continue;
      const tickT = ease(clamp((tLower * 1.35) - i * 0.06));
      if (tickT <= 0.005) continue;
      const sx = EM_AX.px(th);
      const syTop = EM_AX.py(emLikelihood(th));
      const syBot = EM_AX.py(yLow);
      g.line([sx, syTop, sx, mix(syTop, syBot, tickT)], P.coral, 2.0, tickT * 0.65, false, false, true);
      g.dot(sx, syTop, 3.2, P.coral, tickT * 0.6);
      g.dot(sx, mix(syTop, syBot, tickT), 3.2, P.green, tickT * 0.7);
    }
  }

  // Radiant gold tangency ring + tangent line segment at (theta^(t), l(theta^(t)))
  const ringR = mix(13, 18, tTight);
  drawRing(g, gx, gy, ringR, P.gold, {
    st: mix(2.8, 3.6, tTight),
    a: 0.96,
    glow: mix(10, 18, tTight),
  });
  drawGlowDot(g, gx, gy, 5.8, P.white, {a: 1, glow: 12});

  if (tTangent > 0.005) {
    // Crisp short shared tangent ray kissing both curves at theta^(t)
    const dTh = 0.72 * tTangent;
    const slope = (emSurrogate(EM_THETA_0 + 0.001, EM_THETA_0, EM_CURV_0) - emLikelihood(EM_THETA_0)) / 0.001;
    const x1 = EM_AX.px(EM_THETA_0 - dTh);
    const y1 = EM_AX.py(emLikelihood(EM_THETA_0) - slope * dTh);
    const x2 = EM_AX.px(EM_THETA_0 + dTh);
    const y2 = EM_AX.py(emLikelihood(EM_THETA_0) + slope * dTh);
    g.line([x1, y1, x2, y2], P.gold, 2.4, tTangent * 0.88, false, false, false, 10);
  }

  // Upper-right negative space: two compact g.tex properties + sparse labels
  const eqX = 1485;
  if (tLower > 0.005) {
    safeText(g, 'Lower Bound', eqX, 118, 24, 'anchor', {
      color: P.green,
      a: tLower * 0.94,
      weight: 700,
    });
    g.tex(`\\textcolor{${P.green}}{L_t(\\theta)} \\;\\le\\; \\textcolor{${P.cyan}}{\\ell(\\theta)} \\quad \\forall\\,\\theta`, eqX, 172, 32, 'formula', {
      a: clamp(tLower * 1.4),
      write: tLower,
    });
  }
  if (tEqTight > 0.005) {
    g.tex(`\\textcolor{${P.green}}{L_t(\\theta^{(t)})} \\;=\\; \\textcolor{${P.gold}}{\\ell(\\theta^{(t)})}`, eqX, 250, 32, 'formula', {
      a: clamp(tEqTight * 1.4),
      write: tEqTight,
      glow: 8 * tTangent,
    });
  }
  if (tAnchor > 0.005 && tTight > 0.005) {
    safeText(g, 'Tight Tangency', gx - 24, gy - 46, 22, 'anchor', {
      color: P.gold,
      a: tTight * 0.94,
      align: 'right',
      weight: 700,
    });
  }
}

// ===========================================================================
// s09 · s09_alternating_em_climb (2559f)
// Locked coordinate view of l(theta) identical to s08.
// Choreography:
//   (1) E-step: illuminates arch L_t(theta) touching at theta^(t)
//   (2) M-step: slides glowing cyan bead up arch to peak theta^(t+1) = argmax L_t(theta)
//   (3) Elevator: vertical ray shoots up from L_t(theta^(t+1)) to true curve l(theta^(t+1))
//   (4) Repeat: second emerald arch L_{t+1}(theta) blooms tangentially and climbs to theta^(t+2)
// ===========================================================================
function s09AlternatingEmClimb(g: Stage, b: Clock) {
  const tEstep = on(b, 'estep', 44);
  const tArch1 = on(b, 'arch1', 48);
  const tMstep = on(b, 'mstep', 56);
  const tArgmax = on(b, 'argmax', 48);
  const tElev = on(b, 'elevate', 54);
  const tArch2 = on(b, 'arch2', 52);
  const tClimb2 = on(b, 'climb2', 64);

  // Identical locked axes + true log-likelihood l(theta)
  drawLockedEmAxesAndCurve(g, 1, 1, 1, 12);

  const x0 = EM_AX.px(EM_THETA_0);
  const y0 = EM_AX.py(emLikelihood(EM_THETA_0));
  const x1 = EM_AX.px(EM_THETA_1);
  const y1Low = EM_AX.py(emSurrogate(EM_THETA_1, EM_THETA_0, EM_CURV_0));
  const y1True = EM_AX.py(emLikelihood(EM_THETA_1));
  const x2 = EM_AX.px(EM_THETA_2);
  const y2Low = EM_AX.py(emSurrogate(EM_THETA_2, EM_THETA_1, EM_CURV_1));
  const y2True = EM_AX.py(emLikelihood(EM_THETA_2));

  // --- First Arch L_t(theta) (dims gracefully once second arch blooms!) ---
  const arch1Alpha = mix(1.0, 0.28, tArch2);
  drawCurve2D(g, EM_AX, (th) => emSurrogate(th, EM_THETA_0, EM_CURV_0), {
    xMin: 2.55,
    xMax: 7.55,
    steps: 96,
    color: P.green,
    st: mix(3.8, 2.4, tArch2),
    a: arch1Alpha * Math.max(0.75, tArch1),
    t: 1,
    glow: mix(14, 2, tArch2),
    main: true,
  });

  // Base anchor theta^(t)
  g.line([x0, EM_AX.y0, x0, y0], P.gold, 2.2, arch1Alpha * 0.85, false, false, true);
  drawGlowDot(g, x0, EM_AX.y0, 6.2, P.gold, {a: arch1Alpha, glow: 8});
  drawRing(g, x0, y0, 12, P.gold, {st: 2.6, a: arch1Alpha * 0.92, glow: 10});
  g.tex(`\\textcolor{${P.gold}}{\\theta^{(t)}}`, x0, EM_AX.y0 + 48, 28, 'formula', {a: Math.max(0.48, arch1Alpha)});

  // --- M-Step 1: Glowing cyan bead climbs smoothly along L_t(theta) from theta^(t) to peak theta^(t+1) ---
  if (tMstep > 0.005) {
    const curTh = mix(EM_THETA_0, EM_THETA_1, tMstep);
    const curX = EM_AX.px(curTh);
    const curY = EM_AX.py(emSurrogate(curTh, EM_THETA_0, EM_CURV_0));

    // Highlighted climbed arc from theta^(t) -> curTh
    drawCurve2D(g, EM_AX, (th) => emSurrogate(th, EM_THETA_0, EM_CURV_0), {
      xMin: EM_THETA_0,
      xMax: Math.max(EM_THETA_0 + 0.02, curTh),
      steps: 36,
      color: P.lightCyan,
      st: 4.8,
      a: arch1Alpha * 0.95,
      t: 1,
      glow: 14,
    });
    drawGlowDot(g, curX, curY, 7.6, P.cyan, {a: arch1Alpha, glow: 14});

    // Drop line to theta^(t+1) on x-axis
    if (tMstep > 0.72) {
      const a1 = ease((tMstep - 0.72) / 0.28);
      g.line([x1, EM_AX.y0, x1, y1Low], P.cyan, 2.2, a1 * 0.85, false, false, true);
      drawGlowDot(g, x1, EM_AX.y0, 6.4, P.cyan, {a: a1, glow: 10});
      g.tex(`\\textcolor{${P.cyan}}{\\theta^{(t+1)}}`, x1, EM_AX.y0 + 48, 28, 'formula', {a: a1});
    }
  }

  // --- Vertical Elevator Ray: L_t(theta^(t+1)) -> l(theta^(t+1)) ---
  if (tElev > 0.005) {
    const elevY = mix(y1Low, y1True, tElev);
    g.line([x1, y1Low, x1, elevY], P.gold, 3.8, tElev * 0.96, true, true, false, 14);
    if (tElev > 0.75) {
      const hit1A = ease((tElev - 0.75) / 0.25);
      drawRing(g, x1, y1True, 13, P.gold, {st: 2.8, a: hit1A, glow: 14});
      drawGlowDot(g, x1, y1True, 5.6, P.white, {a: hit1A, glow: 10});
    }
  }

  // --- Second Tight Arch L_{t+1}(theta) blooming at theta^(t+1) & climbing to theta^(t+2) ---
  if (tArch2 > 0.005) {
    const x2Min = mix(EM_THETA_1, 3.65, tArch2);
    const x2Max = mix(EM_THETA_1, 7.75, tArch2);
    drawCurve2D(g, EM_AX, (th) => emSurrogate(th, EM_THETA_1, EM_CURV_1), {
      xMin: x2Min,
      xMax: x2Max,
      steps: 96,
      color: P.green,
      st: 4.0,
      a: clamp(tArch2 * 1.3),
      t: 1,
      glow: 14,
      main: true,
    });
    g.tex(`\\textcolor{${P.green}}{L_{t+1}(\\theta)}`, EM_AX.px(7.05) + 34, EM_AX.py(emSurrogate(7.05, EM_THETA_1, EM_CURV_1)) + 22, 28, 'formula', {
      a: tArch2 * 0.94,
      align: 'left',
    });
  }

  if (tClimb2 > 0.005) {
    const c2Phase1 = ease(clamp(tClimb2 / 0.55));
    const c2Phase2 = ease(clamp((tClimb2 - 0.55) / 0.45));
    const curTh2 = mix(EM_THETA_1, EM_THETA_2, c2Phase1);
    const curX2 = EM_AX.px(curTh2);
    const curY2 = EM_AX.py(emSurrogate(curTh2, EM_THETA_1, EM_CURV_1));

    drawCurve2D(g, EM_AX, (th) => emSurrogate(th, EM_THETA_1, EM_CURV_1), {
      xMin: EM_THETA_1,
      xMax: Math.max(EM_THETA_1 + 0.02, curTh2),
      steps: 32,
      color: P.lightCyan,
      st: 4.6,
      a: 0.96,
      t: 1,
      glow: 14,
    });
    drawGlowDot(g, curX2, curY2, 7.4, P.cyan, {a: 1, glow: 14});

    if (c2Phase2 > 0.005) {
      g.line([x2, y2Low, x2, mix(y2Low, y2True, c2Phase2)], P.gold, 3.6, c2Phase2 * 0.96, true, true, false, 14);
      g.line([x2, EM_AX.y0, x2, y2Low], P.gold, 2.0, c2Phase2 * 0.72, false, false, true);
      drawGlowDot(g, x2, EM_AX.y0, 6.2, P.gold, {a: c2Phase2, glow: 10});
      g.tex(`\\textcolor{${P.gold}}{\\theta^{(t+2)}}`, x2 + 24, EM_AX.y0 + 48, 28, 'formula', {a: c2Phase2});
      if (c2Phase2 > 0.78) {
        const hit2A = ease((c2Phase2 - 0.78) / 0.22);
        drawRing(g, x2, y2True, 13, P.gold, {st: 2.8, a: hit2A, glow: 14});
        drawGlowDot(g, x2, y2True, 5.6, P.white, {a: hit2A, glow: 12});
      }
    }
  }

  // --- Clean Upper-Left / Upper-Right Two-Step Choreography Readouts ---
  if (tEstep > 0.005) {
    safeText(g, 'E-Step', 340, 118, 27, 'anchor', {
      color: P.green,
      a: tEstep * 0.96,
      weight: 700,
    });
    g.tex(`\\textcolor{${P.green}}{L_t}(\\theta) \\le \\ell(\\theta)`, 340, 174, 28, 'formula', {
      a: clamp(tEstep * 1.4),
      write: tEstep,
    });
  }

  if (tMstep > 0.005) {
    safeText(g, 'M-Step', 1470, 118, 27, 'anchor', {
      color: P.cyan,
      a: tMstep * 0.96,
      weight: 700,
    });
    if (tArgmax > 0.005) {
      g.tex(`\\textcolor{${P.cyan}}{\\theta^{(t+1)}} = \\arg\\max_{\\theta} \\textcolor{${P.green}}{L_t(\\theta)}`, 1470, 174, 30, 'formula', {
        a: clamp(tArgmax * 1.4),
        write: tArgmax,
        glow: 8,
      });
    }
  }
}

// ===========================================================================
// s10 · s10_why_not_direct_sgd (2530f)
// Side-by-side geometric flow on black canvas:
//   Left: dense tangled web of latent states z jammed inside a single
//         \nabla_\theta \log \sum_z gradient bottleneck (coral glow)
//   Right: clean alternating two-node harmonic cycle between Q and \theta,
//          echoing a subtle ghosted k-means assignment-centroid loop below.
// ===========================================================================
function s10WhyNotDirectSgd(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tGrad = on(b, 'grad', 46);
  const tEval = on(b, 'evalL', 48);
  const tMarg = on(b, 'marg', 52);
  const tEm = on(b, 'emStruct', 52);
  const tFact = on(b, 'factor', 48);
  const tKm = on(b, 'kmeansEcho', 48);
  const tDec = on(b, 'decouple', 48);

  // Subtle vertical separator
  g.line([960, 145, 960, 815], P.axis, 1.5, intro * 0.52, false, false, true);

  // --- LEFT SIDE: Direct Marginalization Bottleneck ---
  const leftA = Math.max(intro * 0.72, tGrad);
  const leftDim = mix(1.0, 0.72, tDec);
  safeText(g, 'Direct Marginalization', 480, 128, 27, 'anchor', {
    color: P.coral,
    a: leftA * leftDim * 0.96,
    weight: 700,
  });

  // Bottleneck throat node on right of Left panel
  const neckX = 720;
  const neckY = 472;

  // Dense tangled combinatorial mesh of latent z configurations feeding into the bottleneck
  const webA = leftA * leftDim * Math.max(0.45, tMarg);
  for (let i = 0; i < TANGLED_Z_NODES.length; i++) {
    const n1 = TANGLED_Z_NODES[i];
    // Connect every tier-0 node to tier-1, tier-1 to tier-2, tier-2 into bottleneck throat
    for (let j = 0; j < TANGLED_Z_NODES.length; j++) {
      const n2 = TANGLED_Z_NODES[j];
      if (n2.tier === n1.tier + 1) {
        g.line([n1.x, n1.y, n2.x, n2.y], P.coral, 1.15, webA * 0.34, false, false);
      }
    }
    if (n1.tier === 2) {
      g.bezier(
        [n1.x, n1.y],
        [n1.x + 76, n1.y],
        [neckX - 185, neckY],
        [neckX - 128, neckY],
        P.coral,
        {st: 1.8, a: webA * 0.65, t: Math.max(0.35, tMarg), glow: 6 * tMarg},
      );
    }
  }
  for (const nd of TANGLED_Z_NODES) {
    drawGlowDot(g, nd.x, nd.y, 4.8, P.orange, {a: webA * 0.88, glow: 6, main: true});
  }
  g.tex(`\\textcolor{${P.orange}}{z \\in \\mathcal{Z}}`, 295, 748, 28, 'formula', {
    a: webA * 0.92,
  });

  // Glowing coral gradient bottleneck ring
  const neckA = leftA * leftDim * Math.max(0.55, tEval);
  drawRotatedEllipse(g, neckX, neckY, 126, 62, 0, {
    fill: P.coral,
    line: P.coral,
    st: 2.8,
    a: neckA * 0.94,
    fillAlpha: 0.16,
    glow: 14 * tMarg,
    main: true,
  });
  g.tex(`\\textcolor{${P.coral}}{\\nabla_{\\theta}\\log\\!\\sum_{z}}`, neckX, neckY, 31, 'formula', {
    a: neckA,
    glow: 10 * tMarg,
  });

  // --- RIGHT SIDE: Clean Alternating Structure (Q <-> theta) + Ghosted k-means Echo ---
  const rightA = Math.max(intro * 0.22, tEm);
  safeText(g, 'Alternating Structure', 1440, 128, 27, 'anchor', {
    color: P.cyan,
    a: rightA * 0.96,
    weight: 700,
  });

  // Joint factorization formula floating cleanly above the harmonic loop
  if (tFact > 0.005) {
    g.tex(
      `\\textcolor{${P.lightCyan}}{p(x, z; \\theta)} = p(x \\mid z; \\theta)\\, p(z; \\theta)`,
      1440,
      206,
      29,
      'formula',
      {
        a: clamp(tFact * 1.4),
        write: tFact,
      },
    );
  }

  // Primary two-node harmonic cycle: Q (gold, left) <-> theta (cyan, right)
  const qNode: Point = [1210, 425];
  const thNode: Point = [1670, 425];
  const loopR = 64;

  if (rightA > 0.005) {
    // Upper arc: E-step (theta -> Q)
    const eArcT = Math.max(rightA * 0.6, tDec);
    g.bezier(
      [thNode[0] - 46, thNode[1] - 54],
      [1545, 290],
      [1335, 290],
      [qNode[0] + 46, qNode[1] - 54],
      P.green,
      {st: 3.6, a: rightA * 0.94, t: eArcT, arrow: true, glow: 12, main: true},
    );
    safeText(g, 'E-Step', 1440, 292, 23, 'anchor', {
      color: P.green,
      a: rightA * 0.94,
      weight: 700,
    });

    // Lower arc: M-step (Q -> theta)
    g.bezier(
      [qNode[0] + 46, qNode[1] + 54],
      [1335, 560],
      [1545, 560],
      [thNode[0] - 46, thNode[1] + 54],
      P.cyan,
      {st: 3.6, a: rightA * 0.94, t: eArcT, arrow: true, glow: 12, main: true},
    );
    safeText(g, 'M-Step', 1440, 560, 23, 'anchor', {
      color: P.cyan,
      a: rightA * 0.94,
      weight: 700,
    });

    // Node Q
    drawRotatedEllipse(g, qNode[0], qNode[1], loopR, loopR, 0, {
      fill: P.gold,
      line: P.gold,
      st: 3.0,
      a: rightA * 0.96,
      fillAlpha: 0.16,
      glow: 12,
      main: true,
    });
    g.tex(`\\textcolor{${P.gold}}{Q(z)}`, qNode[0], qNode[1], 36, 'formula', {a: rightA});

    // Node theta
    drawRotatedEllipse(g, thNode[0], thNode[1], loopR, loopR, 0, {
      fill: P.cyan,
      line: P.cyan,
      st: 3.0,
      a: rightA * 0.96,
      fillAlpha: 0.16,
      glow: 12,
      main: true,
    });
    g.tex(`\\textcolor{${P.cyan}}{\\theta}`, thNode[0], thNode[1], 40, 'formula', {a: rightA});
  }

  // Subtle ghosted k-means echo loop underneath: c^(i) <-> mu_j (y ~ 725)
  if (tKm > 0.005) {
    const kmY = 725;
    const kmLeft: Point = [1255, kmY];
    const kmRight: Point = [1625, kmY];
    const kmA = tKm * 0.62;

    g.bezier([kmRight[0] - 34, kmY - 26], [1515, kmY - 72], [1365, kmY - 72], [kmLeft[0] + 34, kmY - 26], P.gloss, {
      st: 2.0,
      a: kmA,
      t: tKm,
      arrow: true,
      dashed: true,
    });
    g.bezier([kmLeft[0] + 34, kmY + 26], [1365, kmY + 72], [1515, kmY + 72], [kmRight[0] - 34, kmY + 26], P.gloss, {
      st: 2.0,
      a: kmA,
      t: tKm,
      arrow: true,
      dashed: true,
    });
    drawRing(g, kmLeft[0], kmLeft[1], 34, P.gloss, {st: 2.0, a: kmA, glow: 0});
    drawRing(g, kmRight[0], kmRight[1], 34, P.gloss, {st: 2.0, a: kmA, glow: 0});
    g.tex(`c^{(i)}`, kmLeft[0], kmLeft[1], 24, 'formula', {color: P.gloss, a: kmA * 1.15});
    g.tex(`\\mu_j`, kmRight[0], kmRight[1], 24, 'formula', {color: P.gloss, a: kmA * 1.15});
    safeText(g, 'k-means', 1440, kmY, 21, 'gloss', {color: P.gloss, a: kmA * 1.1});
  }
}

// ---------------------------------------------------------------------------
// Export Act 1 Scene Registry
// ---------------------------------------------------------------------------
const scenes: Record<string, Draw> = {
  s01_unsupervised_roadmap: s01UnsupervisedRoadmap,
  s02_photon_plate_recap: s02PhotonPlateRecap,
  s03_soft_vs_hard_clustering: s03SoftVsHardClustering,
  s04_intractable_marginal_likelihood: s04IntractableMarginalLikelihood,
  s05_concave_log_chord: s05ConcaveLogChord,
  s06_jensen_inequality_proof: s06JensenInequalityProof,
  s07_em_landscape_sketch: s07EmLandscapeSketch,
  s08_tight_lower_bound_surrogate: s08TightLowerBoundSurrogate,
  s09_alternating_em_climb: s09AlternatingEmClimb,
  s10_why_not_direct_sgd: s10WhyNotDirectSgd,
};

export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
