import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawGlowDot,
  drawRing,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

// Deterministic semantic cluster generator shared by s42 (distortion) and s44 (LP-FT preservation).
type SemPt = {
  x: number;
  y: number;
  cls: 'idA' | 'idB' | 'ood1' | 'ood2';
  // Distortion displacement under random-head full finetuning
  dxRand: number;
  dyRand: number;
  // Gentle refinement displacement under LP-FT
  dxLpft: number;
  dyLpft: number;
};

function makeSemanticClusters(): SemPt[] {
  const pts: SemPt[] = [];
  const pushCluster = (
    cx: number,
    cy: number,
    count: number,
    cls: SemPt['cls'],
    rx: number,
    ry: number,
    seed: number,
  ) => {
    for (let i = 0; i < count; i++) {
      const a = seed + i * 2.399963229728653;
      const rad = Math.sqrt((i + 0.65) / (count + 0.5));
      const x = cx + Math.cos(a) * rx * rad;
      const y = cy + Math.sin(a) * ry * rad;
      let dxRand = 0;
      let dyRand = 0;
      let dxLpft = 0;
      let dyLpft = 0;
      if (cls === 'idA') {
        // Pulled violently toward upper-right to fight random head
        dxRand = 1.45 + 0.52 * Math.sin(a * 1.7);
        dyRand = -0.82 + 0.45 * Math.cos(a * 2.1);
        dxLpft = -0.16 + 0.08 * Math.cos(a);
        dyLpft = 0.14 + 0.07 * Math.sin(a);
      } else if (cls === 'idB') {
        // Pulled violently toward lower-left
        dxRand = -1.35 + 0.48 * Math.cos(a * 1.9);
        dyRand = 0.88 + 0.42 * Math.sin(a * 1.5);
        dxLpft = 0.16 + 0.08 * Math.sin(a);
        dyLpft = -0.14 + 0.07 * Math.cos(a);
      } else if (cls === 'ood1') {
        // OOD cluster 1 torn apart & smeared across origin under random head
        dxRand = -1.65 + 1.15 * Math.cos(a * 2.7);
        dyRand = -1.45 + 1.10 * Math.sin(a * 2.3);
        dxLpft = 0.06 * Math.cos(a);
        dyLpft = 0.05 * Math.sin(a);
      } else {
        // OOD cluster 2 shattered & collided with ood1 under random head
        dxRand = 1.55 + 1.12 * Math.sin(a * 2.5);
        dyRand = 1.38 + 1.05 * Math.cos(a * 2.9);
        dxLpft = -0.05 * Math.sin(a);
        dyLpft = -0.06 * Math.cos(a);
      }
      pts.push({x, y, cls, dxRand, dyRand, dxLpft, dyLpft});
    }
  };
  pushCluster(-1.42, 1.08, 12, 'idA', 0.68, 0.56, 0.4);
  pushCluster(1.42, -1.08, 12, 'idB', 0.68, 0.56, 1.7);
  pushCluster(1.38, 1.32, 10, 'ood1', 0.55, 0.46, 2.9);
  pushCluster(-1.38, -1.32, 10, 'ood2', 0.55, 0.46, 4.1);
  return pts;
}

const SEM_PTS = makeSemanticClusters();

/** Draw a crisp vector padlock icon (closed when openT=0, shackle smoothly lifts & pivots when openT=1). */
function drawPadlock(
  g: Stage,
  cx: number,
  cy: number,
  size: number,
  color: string,
  a: number,
  openT = 0,
): void {
  if (a <= 0.01) return;
  const bw = size * 0.86;
  const bh = size * 0.62;
  const bx = cx - bw * 0.5;
  const by = cy - bh * 0.12;
  // Lock body
  g.rect([bx, by, bw, bh], color, 2.4, a, false, false, 6);
  g.dot(cx, by + bh * 0.48, size * 0.08, color, a, false, 4);
  // Shackle U-arch (shifts right & lifts up when unlocking)
  const sr = size * 0.25;
  const lift = ease(openT) * size * 0.24;
  const shiftX = ease(openT) * sr * 1.45;
  const shPts: Point[] = [];
  const segs = 14;
  const archCy = by - size * 0.14 - lift;
  const archCx = cx + shiftX;
  shPts.push([archCx - sr, by + 1 - lift * 0.8]);
  for (let i = 0; i <= segs; i++) {
    const th = Math.PI + (i / segs) * Math.PI;
    shPts.push([archCx + Math.cos(th) * sr, archCy + Math.sin(th) * sr]);
  }
  shPts.push([archCx + sr, by + 1]);
  g.path(shPts, color, 2.6, a, false, false, 4);
}

/** Draw a warped or clean 2D background coordinate grid clipped cleanly inside an Axes2D region. */
function drawSemanticGrid(
  g: Stage,
  ax: ReturnType<typeof createAxes2D>,
  warp: number,
  a: number,
  color: string,
): void {
  if (a <= 0.01) return;
  const w = clamp(warp);
  const clipX = (x: number) => Math.max(ax.x0 + 4, Math.min(ax.x1 - 4, x));
  const clipY = (y: number) => Math.max(ax.y1 + 4, Math.min(ax.y0 - 4, y));
  const distort = (ux: number, uy: number): Point => {
    const wx = ux + w * (0.38 * Math.sin(uy * 1.15) - 0.18 * ux * uy * 0.35);
    const wy = uy + w * (0.34 * Math.cos(ux * 1.05) + 0.2 * (ux * ux - 1.5) * 0.18);
    return [clipX(ax.px(wx)), clipY(ax.py(wy))];
  };
  const hVals = [-1.8, -0.9, 0, 0.9, 1.8];
  const vVals = [-2.0, -1.0, 0, 1.0, 2.0];
  const steps = 24;
  for (const v of hVals) {
    const hPts: Point[] = [];
    for (let i = 0; i <= steps; i++) {
      hPts.push(distort(mix(-2.55, 2.55, i / steps), v));
    }
    const st = v === 0 ? 1.8 : 1.1;
    const al = v === 0 ? a * 0.42 : a * 0.22;
    g.path(hPts, color, st, al, false);
  }
  for (const v of vVals) {
    const vPts: Point[] = [];
    for (let i = 0; i <= steps; i++) {
      vPts.push(distort(v, mix(-2.15, 2.15, i / steps)));
    }
    const st = v === 0 ? 1.8 : 1.1;
    const al = v === 0 ? a * 0.42 : a * 0.22;
    g.path(vPts, color, st, al, false);
  }
}

// ===========================================================================
// s41: Joint Optimization Nonlinearity — Convex Linear Probe vs Coupled FT
// ===========================================================================
const s41: Draw = (g, b) => {
  const intro = b.intro(0.5);
  const lpFocus = onAt(b, 816, 48);
  const ftFocus = onAt(b, 1638, 54);
  const nonlinReveal = onAt(b, 2190, 60);
  const convexProgress = onAt(b, 1020, 420);
  const warpProgress = onAt(b, 1740, 360);
  const coupledProgress = onAt(b, 2060, 680);

  // Subtle vertical stage separator
  g.line([960, 110, 960, 820], P.axis, 1.5, intro * 0.55, false, false, true);

  // --- LEFT STAGE: Linear Probing (Convex 3D Bowl in w) ---
  const leftA = intro * mix(0.86, 1, lpFocus) * mix(1, 0.72, ftFocus);
  safeText(g, 'Linear Probe', 495, 92, 30, 'anchor', {color: P.cyan, a: leftA, weight: 700});
  g.tex(`\\min_{\\textcolor{${P.gold}}{w}} L(\\textcolor{${P.gold}}{w},\\, \\textcolor{${P.lightCyan}}{\\hat{\\theta}})`, 495, 152, 34, 'formula', {
    a: leftA * onAt(b, 260, 40),
    write: onAt(b, 260, 56),
  });

  const camL = makeCam3D({
    cx: 495,
    cy: 488,
    scale: 650,
    yaw: -0.62,
    pitch: 0.46,
    dist: 5.9,
    target: [0, 0, 0.45],
  });
  drawGrid3D(g, camL, {
    xRange: [-1.8, 1.8],
    yRange: [-1.8, 1.8],
    z: 0,
    stepX: 0.6,
    stepY: 0.6,
    color: P.blue,
    borderColor: P.cyan,
    a: leftA * 0.26,
    borderAlpha: leftA * 0.65,
    main: true,
  });
  drawAxes3D(g, camL, {
    xRange: [-1.8, 1.8],
    yRange: [-1.8, 1.8],
    zRange: [0, 1.75],
    origin: [-1.8, -1.8, 0],
    ticks: 4,
    color: P.gloss,
    a: leftA * 0.75,
    main: true,
  });
  const convexFn = (u: number, v: number) => 0.26 * (u * u + v * v);
  drawSurface3D(g, camL, convexFn, [-1.65, 1.65], [-1.65, 1.65], {
    nu: 18,
    nv: 18,
    color: P.cyan,
    color2: P.blue,
    wireColor: P.lightCyan,
    wireSt: 0.65,
    a: leftA * 0.62,
    shadeStrength: 0.52,
    yMaxScreen: 750,
    main: true,
  });

  // Smooth gradient descent curve into the unique global minimum (0,0,0)
  if (convexProgress > 0.02) {
    const nPts = 36;
    const trail: Vec3[] = [];
    const curT = ease(convexProgress);
    for (let i = 0; i <= nPts; i++) {
      const s = (i / nPts) * curT;
      const u = mix(1.42, 0, s);
      const v = mix(-1.25, 0, s);
      trail.push([u, v, convexFn(u, v) + 0.04]);
    }
    drawCurve3D(g, camL, trail, P.gold, {st: 3.4, a: leftA, glow: 8});
    const head3 = trail[trail.length - 1];
    const headP = camL.project(head3);
    if (headP.visible) {
      drawGlowDot(g, headP.x, headP.y, 9, P.gold, {a: leftA, glow: 14});
    }
  }

  // Frozen backbone badge below left bowl
  const frozenA = leftA * onAt(b, 870, 36);
  drawPadlock(g, 370, 772, 34, P.lightCyan, frozenA, 0);
  g.tex(`\\hat{\\theta}`, 420, 772, 28, 'formula', {color: P.lightCyan, a: frozenA, align: 'left'});
  safeText(g, 'Frozen · Convex in w', 462, 772, 24, 'gloss', {
    color: P.green,
    a: frozenA * onAt(b, 1340, 36),
    align: 'left',
  });

  // --- RIGHT STAGE: Full Finetuning (Non-Convex Coupled 3D Landscape) ---
  const rightA = intro * mix(0.42, 1, ftFocus);
  safeText(g, 'Full Finetuning', 1425, 92, 30, 'anchor', {color: P.coral, a: rightA, weight: 700});
  g.tex(`\\min_{\\textcolor{${P.gold}}{w},\\, \\textcolor{${P.coral}}{\\theta}} L(\\textcolor{${P.gold}}{w},\\, \\textcolor{${P.coral}}{\\theta})`, 1425, 152, 34, 'formula', {
    a: rightA * onAt(b, 1650, 36),
    write: onAt(b, 1650, 54),
  });

  const camR = makeCam3D({
    cx: 1425,
    cy: 488,
    scale: 650,
    yaw: -0.56 + 0.14 * ease(warpProgress),
    pitch: 0.45,
    dist: 5.9,
    target: [0, 0, 0.5],
  });
  drawGrid3D(g, camR, {
    xRange: [-1.8, 1.8],
    yRange: [-1.8, 1.8],
    z: 0,
    stepX: 0.6,
    stepY: 0.6,
    color: P.purple,
    borderColor: P.coral,
    a: rightA * 0.24,
    borderAlpha: rightA * 0.62,
    main: true,
  });
  drawAxes3D(g, camR, {
    xRange: [-1.8, 1.8],
    yRange: [-1.8, 1.8],
    zRange: [0, 1.75],
    origin: [-1.8, -1.8, 0],
    ticks: 4,
    color: P.gloss,
    a: rightA * 0.75,
    main: true,
  });

  const wAmt = ease(warpProgress);
  const nonConvexFn = (u: number, v: number) => {
    const base = 0.22 * (u * u + v * v) + 0.32;
    const ripple =
      0.34 * Math.sin(1.65 * u) * Math.cos(1.55 * v) +
      0.21 * Math.sin(1.85 * u * v) +
      0.14 * Math.cos(2.1 * (u - v));
    return Math.max(0.06, base + wAmt * ripple);
  };
  drawSurface3D(g, camR, nonConvexFn, [-1.65, 1.65], [-1.65, 1.65], {
    nu: 20,
    nv: 20,
    color: P.coral,
    color2: P.purple,
    wireColor: P.orange,
    wireSt: 0.65,
    a: rightA * 0.64,
    shadeStrength: 0.54,
    yMaxScreen: 750,
    main: true,
  });

  // Coupled curved optimization trajectory winding through the non-convex ravine
  if (coupledProgress > 0.02) {
    const nPts = 44;
    const trail: Vec3[] = [];
    const curT = ease(coupledProgress);
    for (let i = 0; i <= nPts; i++) {
      const s = (i / nPts) * curT;
      const u = mix(1.45, -0.58, s) + 0.36 * Math.sin(s * Math.PI * 2.1);
      const v = mix(-1.32, 0.72, s) - 0.32 * Math.sin(s * Math.PI * 1.6);
      trail.push([u, v, nonConvexFn(u, v) + 0.05]);
    }
    drawCurve3D(g, camR, trail, P.yellow, {st: 3.4, a: rightA, glow: 8});
    const head3 = trail[trail.length - 1];
    const headP = camR.project(head3);
    if (headP.visible) {
      drawGlowDot(g, headP.x, headP.y, 9, P.orange, {a: rightA, glow: 14});
    }
  }

  // Bottom nonlinear product callout (w^T phi_theta(x))
  g.tex(`\\textcolor{${P.gold}}{w}^{\\top} \\textcolor{${P.coral}}{\\phi_{\\theta}(x)}`, 1340, 772, 32, 'formula', {
    a: rightA * nonlinReveal,
    write: onAt(b, 2190, 52),
    align: 'right',
  });
  safeText(g, 'Nonlinear Coupling', 1366, 772, 24, 'gloss', {
    color: P.orange,
    a: rightA * onAt(b, 2490, 36),
    align: 'left',
  });
};

// ===========================================================================
// s42: Random Head Distorts Pretrained Features (OOD Shattering)
// ===========================================================================
const s42: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const randIn = onAt(b, 930, 52);
  const errIn = onAt(b, 1340, 48);
  const shockT = onAt(b, 1554, 48);
  const warpT = ease(onAt(b, 1750, 520));
  const oodFocus = onAt(b, 2280, 48);

  // Left main 2D semantic feature space
  const ax = createAxes2D({
    x0: 140,
    y0: 790,
    x1: 1180,
    y1: 140,
    xRange: [-2.8, 2.8],
    yRange: [-2.35, 2.35],
  });

  // Outer stage frame (main apparatus)
  g.rect([130, 130, 1060, 670], P.axis, 1.8, intro * 0.65, true);
  drawSemanticGrid(g, ax, warpT, intro, P.blue);

  // Clean coordinate label top-left
  g.tex(`\\phi_{\\theta}(x)`, 172, 96, 34, 'formula', {color: P.cyan, a: intro, align: 'left'});
  safeText(g, 'Semantic Feature Space', 298, 96, 24, 'gloss', {
    color: P.gloss,
    a: intro * 0.9,
    align: 'left',
  });

  // Subtle ideal semantic separator (dashed cyan-green) that fades as distortion strikes
  const idealA = intro * mix(0.65, 0.16, warpT);
  g.line([ax.px(-1.95), ax.py(-1.95), ax.px(1.95), ax.py(1.95)], P.green, 2.0, idealA, false, false, true);

  // Origin center
  const ox = ax.px(0);
  const oy = ax.py(0);

  // Random head w_rand arrow & wrong decision hyperplane
  if (randIn > 0.01) {
    // Points toward absurd angle ~2.35 rad (upper-left/lower-right wrong alignment)
    const ang = mix(2.38, 1.98, warpT * 0.35);
    const rLen = 195 * ease(randIn);
    const wx = ox + Math.cos(ang) * rLen;
    const wy = oy - Math.sin(ang) * rLen;
    // Wrong decision boundary orthogonal to w_rand
    const bx = -Math.sin(ang);
    const by = -Math.cos(ang);
    const bSpan = 265 * ease(randIn);
    g.line(
      [ox - bx * bSpan, oy - by * bSpan, ox + bx * bSpan, oy + by * bSpan],
      P.coral,
      2.6,
      randIn * 0.8,
      false,
      false,
      true,
      6,
    );
    // Bold w_rand vector
    g.line([ox, oy, wx, wy], P.coral, 4.2, randIn, true, true, false, 12);
    g.tex(`w_{\\mathrm{rand}}`, wx - 22, wy - 28, 30, 'formula', {
      color: P.coral,
      a: randIn,
      align: 'right',
    });

    // Expanding backprop shockwave rings radiating from w_rand
    if (shockT > 0.01) {
      const pulsePhase = clamp((b.frame - 1554) / 680);
      for (let k = 0; k < 3; k++) {
        const u = (pulsePhase * 2.2 + k * 0.33) % 1;
        const rad = 28 + u * 290;
        const ra = shockT * (1 - u) * 0.65 * (1 - oodFocus * 0.35);
        drawRing(g, ox, oy, rad, P.coral, {st: 2.4, a: ra, glow: 8, segs: 36});
      }
    }
  }

  // Draw semantic data points with smooth distortion trails
  for (const pt of SEM_PTS) {
    const x0 = ax.px(pt.x);
    const y0 = ax.py(pt.y);
    const cx = ax.px(pt.x + pt.dxRand * warpT);
    const cy = ax.py(pt.y + pt.dyRand * warpT);
    const isOod = pt.cls === 'ood1' || pt.cls === 'ood2';
    const col = pt.cls === 'idA' ? P.cyan : pt.cls === 'idB' ? P.green : P.purple;

    // Ghost trail showing how far features got dragged from pretrained positions
    if (warpT > 0.04) {
      g.dot(x0, y0, isOod ? 4.5 : 4, col, intro * 0.25 * warpT, false);
      g.line([x0, y0, cx, cy], isOod ? P.coral : P.orange, isOod ? 1.9 : 1.5, intro * 0.55 * warpT, false, false, true);
    }

    // Error bars before warping starts (showing huge prediction errors on ID points)
    if (!isOod && errIn > 0.01 && warpT < 0.85) {
      const eA = errIn * (1 - warpT) * 0.48;
      g.line([cx, cy, ox, oy], P.coral, 1.3, eA, false, false, true);
    }

    if (isOod) {
      drawRing(g, cx, cy, 9.5, P.purple, {st: 2.8, a: intro, glow: 6 + 6 * oodFocus});
      g.dot(cx, cy, 3.6, P.pink, intro * 0.85, false);
    } else {
      drawGlowDot(g, cx, cy, 8.2, col, {a: intro, glow: 9});
    }
  }

  // Sparse cluster legends inside clean corners of the feature plot
  safeText(g, 'ID +', ax.px(-2.22), ax.py(1.98), 22, 'anchor', {color: P.cyan, a: intro});
  safeText(g, 'ID −', ax.px(2.22), ax.py(-1.98), 22, 'anchor', {color: P.green, a: intro});
  safeText(g, 'OOD', ax.px(2.18), ax.py(1.98), 22, 'anchor', {color: P.purple, a: intro});

  // --- RIGHT SIDE: Backbone <-> Random Head Backprop Shock Schematic ---
  const rx = 1545;
  // Top random head slab
  g.gradRect([1345, 195, 400, 128], P.coral, P.orange, {
    dir: 'x',
    line: P.coral,
    st: 2.2,
    a: intro * mix(0.35, 1, randIn),
    glow: 10 * shockT,
    main: true,
  });
  safeText(g, 'Random Head', rx, 238, 25, 'anchor', {color: P.white, a: intro * mix(0.45, 1, randIn), weight: 700});
  g.tex(`w_{\\mathrm{rand}}`, rx, 286, 30, 'formula', {color: P.yellow, a: intro * randIn});

  // Bottom pretrained backbone slab
  const [bbBlue, bbCoral] = crossfade(warpT);
  g.gradRect([1345, 515, 400, 175], P.blue, P.cyan, {
    dir: 'x',
    line: P.cyan,
    st: 2.2,
    a: intro * (0.28 + 0.72 * bbBlue),
    main: true,
  });
  g.gradRect([1345, 515, 400, 175], P.coral, P.purple, {
    dir: 'x',
    line: P.coral,
    st: 2.2,
    a: intro * 0.85 * bbCoral,
    glow: 10 * bbCoral,
    main: false,
  });
  safeText(g, 'Backbone', rx, 574, 26, 'anchor', {color: P.white, a: intro, weight: 700});
  g.tex(`\\phi_{\\theta}(x)`, rx, 634, 34, 'formula', {color: P.white, a: intro});

  // Forward arrow (left side) & huge coral backprop shock arrow (right side)
  g.line([1455, 505, 1455, 336], P.cyan, 2.6, intro * 0.8, true);
  g.line([1635, 336, 1635, 505], P.coral, 4.4, shockT, true, true, false, 14);
  safeText(g, 'Gradient Shock', 1658, 420, 22, 'gloss', {
    color: P.coral,
    a: shockT,
    align: 'left',
  });

  // Bottom right verdict
  safeText(g, 'Feature Distortion', rx, 758, 28, 'anchor', {
    color: P.coral,
    a: oodFocus,
    weight: 700,
  });
  safeText(g, 'OOD Geometry Broken', rx, 804, 23, 'gloss', {
    color: P.purple,
    a: onAt(b, 2500, 40),
  });
};

// ===========================================================================
// s43: LP-FT Two-Stage Protocol (Kumar et al. 2022)
// ===========================================================================
const s43: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const lossA = onAt(b, 834, 42);
  const lpIn = onAt(b, 1068, 48);
  const alignT = ease(onAt(b, 1260, 480));
  const handoffT = onAt(b, 1938, 60);
  const unlockT = onAt(b, 2090, 56);
  const ftTrajT = ease(onAt(b, 2200, 380));

  // Subtle top attribution & objective definition (no Stage 1 / Stage 2 banned strings!)
  safeText(g, 'LP-FT · Kumar et al. (2022)', 960, 82, 24, 'gloss', {color: P.gloss, a: intro * 0.9});
  g.tex(`L(\\textcolor{${P.gold}}{w},\\, \\textcolor{${P.cyan}}{\\theta})`, 960, 136, 38, 'formula', {
    a: lossA,
    write: onAt(b, 834, 52),
  });

  // --- LEFT ARENA: I. Linear Probe (Freeze theta_hat, align w -> w_0) ---
  const leftA = intro * mix(0.68, 1, lpIn) * mix(1, 0.78, handoffT);
  g.rect([110, 195, 760, 620], P.blue, 2.0, leftA * 0.55, true);
  safeText(g, 'I. Linear Probe', 490, 232, 28, 'anchor', {color: P.cyan, a: leftA, weight: 700});
  g.tex(`\\textcolor{${P.gold}}{w_0} = \\arg\\min_{\\textcolor{${P.gold}}{w}} L(\\textcolor{${P.gold}}{w},\\, \\textcolor{${P.lightCyan}}{\\hat{\\theta}})`, 490, 292, 32, 'formula', {
    a: leftA * lpIn,
    write: onAt(b, 1110, 54),
  });

  // Alignment compass inside left arena (w smoothly rotates from random coral -> aligned gold w_0)
  const ccx = 490;
  const ccy = 468;
  const cr = 104;
  drawRing(g, ccx, ccy, cr, P.axis, {st: 1.8, a: leftA * 0.65, glow: 0, segs: 40});
  // Ideal semantic target ray
  const targetAng = 0.42;
  g.line(
    [ccx, ccy, ccx + Math.cos(targetAng) * (cr + 22), ccy - Math.sin(targetAng) * (cr + 22)],
    P.green,
    2.2,
    leftA * 0.75,
    false,
    false,
    true,
  );
  // Rotating head vector (crossfade coral -> gold)
  const curAng = mix(2.35, targetAng, alignT);
  const vx = ccx + Math.cos(curAng) * cr;
  const vy = ccy - Math.sin(curAng) * cr;
  const [cRand, cAlign] = crossfade(alignT);
  g.line([ccx, ccy, vx, vy], P.coral, 4.0, leftA * cRand, true, false, false, 10);
  g.line([ccx, ccy, vx, vy], P.gold, 4.2, leftA * cAlign, true, false, false, 12);
  // Swept alignment arc
  if (alignT > 0.03) {
    const arcPts: Point[] = [];
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const th = mix(2.35, curAng, i / steps);
      arcPts.push([ccx + Math.cos(th) * (cr * 0.56), ccy - Math.sin(th) * (cr * 0.56)]);
    }
    g.path(arcPts, P.gold, 2.4, leftA * 0.72, false, true);
  }
  g.tex(`w_0`, ccx + Math.cos(targetAng) * (cr + 48), ccy - Math.sin(targetAng) * (cr + 42), 30, 'formula', {
    color: P.gold,
    a: leftA * onAt(b, 1650, 42),
  });

  // Frozen Backbone slab at bottom of left arena
  g.gradRect([185, 622, 610, 145], P.blue, P.cyan, {
    dir: 'x',
    line: P.lightCyan,
    st: 2.2,
    a: leftA * 0.88,
    main: true,
  });
  drawPadlock(g, 285, 694, 46, P.white, leftA, 0);
  g.tex(`\\hat{\\theta}`, 490, 694, 42, 'formula', {color: P.white, a: leftA});
  safeText(g, 'Frozen', 680, 694, 26, 'anchor', {color: P.white, a: leftA, weight: 700});

  // --- CENTER HANDOFF BRIDGE ---
  g.bezier([876, 515], [924, 515], [996, 515], [1044, 515], P.gold, {
    st: 3.6,
    a: handoffT,
    t: handoffT,
    arrow: true,
    glow: 10,
  });
  g.tex(`(w_0, \\hat{\\theta})`, 960, 468, 26, 'formula', {color: P.gold, a: handoffT});

  // --- RIGHT ARENA: II. Full Finetune (Unfreeze & Jointly Optimize from (w_0, theta_hat)) ---
  const rightA = intro * mix(0.28, 1, handoffT);
  g.rect([1050, 195, 760, 620], P.green, 2.0, rightA * 0.58, true);
  safeText(g, 'II. Full Finetune', 1430, 232, 28, 'anchor', {color: P.green, a: rightA, weight: 700});
  g.tex(`\\min_{\\textcolor{${P.gold}}{w},\\, \\textcolor{${P.green}}{\\theta}} L(\\textcolor{${P.gold}}{w},\\, \\textcolor{${P.green}}{\\theta})`, 1430, 292, 32, 'formula', {
    a: rightA * onAt(b, 2110, 36),
    write: onAt(b, 2110, 52),
  });

  // Joint contour plot inside right arena
  const rAx = createAxes2D({
    x0: 1135,
    y0: 575,
    x1: 1735,
    y1: 372,
    xRange: [-2.2, 2.2],
    yRange: [-1.5, 1.5],
  });
  drawAxes2D(g, rAx, {a: rightA * 0.72, gridAlpha: 0.14, main: false});
  g.tex(`\\theta`, 1756, 575, 24, 'formula', {color: P.gloss, a: rightA * 0.85, align: 'left'});
  g.tex(`w`, 1118, 376, 24, 'formula', {color: P.gloss, a: rightA * 0.85, align: 'right'});

  // Concentric loss contours around joint optimum (0.45, 0.35)
  const optX = rAx.px(0.45);
  const optY = rAx.py(0.35);
  for (let k = 1; k <= 4; k++) {
    const pts: Point[] = [];
    const rx = 44 * k;
    const ry = 22 * k;
    for (let i = 0; i <= 32; i++) {
      const th = (i / 32) * Math.PI * 2;
      const ex = Math.cos(th) * rx;
      const ey = Math.sin(th) * ry;
      pts.push([optX + ex * 0.92 - ey * 0.38, optY + ex * 0.38 + ey * 0.92]);
    }
    g.path(pts, P.blue, 1.4, rightA * (0.48 - k * 0.08), false);
  }

  // Calm short green trajectory from clean init (w_0, theta_hat) -> (w*, theta*)
  const startX = rAx.px(0.0);
  const startY = rAx.py(0.12);
  drawGlowDot(g, startX, startY, 7.5, P.gold, {a: rightA, glow: 10});
  if (ftTrajT > 0.02) {
    const curX = mix(startX, optX, ftTrajT);
    const curY = mix(startY, optY, ftTrajT);
    g.line([startX, startY, curX, curY], P.green, 3.8, rightA, true, false, false, 10);
    drawGlowDot(g, curX, curY, 8.5, P.green, {a: rightA, glow: 12});
  }
  // Faint coral ghost path from distant random init (for contrast)
  g.bezier(
    [rAx.px(-1.75), rAx.py(-1.15)],
    [rAx.px(-0.9), rAx.py(1.15)],
    [rAx.px(1.25), rAx.py(-0.8)],
    [optX, optY],
    P.coral,
    {st: 1.8, a: rightA * 0.32, dashed: true},
  );

  // Unfrozen Backbone slab at bottom of right arena (blue -> green crossfade + unlocking padlock)
  const [uBlue, uGreen] = crossfade(unlockT);
  g.gradRect([1125, 622, 610, 145], P.blue, P.cyan, {
    dir: 'x',
    line: P.lightCyan,
    st: 2.2,
    a: rightA * 0.85 * uBlue,
    main: true,
  });
  g.gradRect([1125, 622, 610, 145], P.cyan, P.green, {
    dir: 'x',
    line: P.green,
    st: 2.2,
    a: rightA * 0.9 * uGreen,
    glow: 10 * uGreen,
    main: true,
  });
  drawPadlock(g, 1225, 694, 46, P.white, rightA, unlockT);
  g.tex(`\\theta`, 1430, 694, 42, 'formula', {color: P.white, a: rightA});
  safeText(g, 'Unfrozen', 1620, 694, 26, 'anchor', {color: P.white, a: rightA * uGreen, weight: 700});
};

// ===========================================================================
// s44: Why LP-FT Preserves OOD Geometry (Side-by-Side Comparison)
// ===========================================================================
const s44: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const lpAlignT = ease(onAt(b, 530, 520));
  const ftAdaptT = ease(onAt(b, 1260, 540));
  const driftA = onAt(b, 1840, 48);

  // Subtle center separator
  g.line([960, 110, 960, 845], P.axis, 1.5, intro * 0.55, false, false, true);

  // --- LEFT PLOT: Random-Head FT (Large Drift, Shattered OOD) ---
  const axL = createAxes2D({
    x0: 100,
    y0: 715,
    x1: 890,
    y1: 155,
    xRange: [-2.8, 2.8],
    yRange: [-2.35, 2.35],
  });
  safeText(g, 'Random-Head FT', 495, 102, 28, 'anchor', {color: P.coral, a: intro, weight: 700});
  g.rect([92, 148, 806, 574], P.coral, 1.8, intro * 0.58, true);
  drawSemanticGrid(g, axL, 1.0, intro * 0.85, P.coral);

  for (const pt of SEM_PTS) {
    const x0 = axL.px(pt.x);
    const y0 = axL.py(pt.y);
    const cx = axL.px(pt.x + pt.dxRand);
    const cy = axL.py(pt.y + pt.dyRand);
    const isOod = pt.cls === 'ood1' || pt.cls === 'ood2';
    const col = pt.cls === 'idA' ? P.cyan : pt.cls === 'idB' ? P.green : P.purple;
    g.line([x0, y0, cx, cy], isOod ? P.coral : P.orange, 1.6, intro * 0.58, true);
    if (isOod) {
      drawRing(g, cx, cy, 8.2, P.purple, {st: 2.5, a: intro, glow: 5});
    } else {
      drawGlowDot(g, cx, cy, 7.2, col, {a: intro, glow: 7});
    }
  }
  safeText(g, 'OOD Shattered', 495, 686, 22, 'gloss', {color: P.coral, a: intro * 0.9});

  // Left large drift meter
  g.gradRect([140, 756, 690 * ease(intro), 26], P.coral, P.orange, {
    dir: 'x',
    line: P.coral,
    st: 1.4,
    a: intro * (0.45 + 0.55 * driftA),
    main: true,
  });
  g.tex(`\\|\\theta - \\hat{\\theta}\\|`, 245, 818, 26, 'formula', {color: P.coral, a: intro * driftA});
  safeText(g, 'Large Feature Drift', 515, 818, 24, 'gloss', {color: P.coral, a: intro * driftA});

  // --- RIGHT PLOT: LP-FT (Aligned w_0 -> Small Drift, Preserved OOD) ---
  const axR = createAxes2D({
    x0: 1030,
    y0: 715,
    x1: 1820,
    y1: 155,
    xRange: [-2.8, 2.8],
    yRange: [-2.35, 2.35],
  });
  safeText(g, 'LP-FT', 1425, 102, 28, 'anchor', {color: P.green, a: intro, weight: 700});
  g.rect([1022, 148, 806, 574], P.green, 1.8, intro * 0.65, true);
  drawSemanticGrid(g, axR, 0.08 * ftAdaptT, intro * 0.9, P.blue);

  // Rotating aligned head w_0 and clean decision boundary
  const rox = axR.px(0);
  const roy = axR.py(0);
  const headAng = mix(2.32, 0.72, lpAlignT);
  const hLen = 148;
  const [hCoral, hGold] = crossfade(lpAlignT);
  g.line(
    [rox, roy, rox + Math.cos(headAng) * hLen, roy - Math.sin(headAng) * hLen],
    P.coral,
    3.6,
    intro * hCoral,
    true,
  );
  g.line(
    [rox, roy, rox + Math.cos(headAng) * hLen, roy - Math.sin(headAng) * hLen],
    P.gold,
    3.8,
    intro * hGold,
    true,
    false,
    false,
    10,
  );
  // Orthogonal linear decision boundary smoothly rotating into alignment
  const bx = -Math.sin(headAng);
  const by = -Math.cos(headAng);
  g.line(
    [rox - bx * 215, roy - by * 215, rox + bx * 215, roy + by * 215],
    P.gold,
    2.4,
    intro * 0.85,
    false,
    false,
    true,
  );
  g.tex(`w_0`, rox + Math.cos(headAng) * 116 + 26, roy - Math.sin(headAng) * 116 + 32, 26, 'formula', {
    color: P.gold,
    a: intro * hGold,
  });

  // Semantic points move ONLY tiny aligned amounts — OOD clusters remain pristine!
  for (const pt of SEM_PTS) {
    const x0 = axR.px(pt.x);
    const y0 = axR.py(pt.y);
    const cx = axR.px(pt.x + pt.dxLpft * ftAdaptT);
    const cy = axR.py(pt.y + pt.dyLpft * ftAdaptT);
    const isOod = pt.cls === 'ood1' || pt.cls === 'ood2';
    const col = pt.cls === 'idA' ? P.cyan : pt.cls === 'idB' ? P.green : P.purple;
    if (ftAdaptT > 0.05 && !isOod) {
      g.line([x0, y0, cx, cy], P.green, 2.0, intro * 0.78 * ftAdaptT, true);
    }
    if (isOod) {
      drawRing(g, cx, cy, 8.2, P.purple, {st: 2.6, a: intro, glow: 8});
      g.dot(cx, cy, 3.2, P.lightCyan, intro * 0.8, false);
    } else {
      drawGlowDot(g, cx, cy, 7.2, col, {a: intro, glow: 8});
    }
  }
  // Subtle protective green halos around the two preserved OOD clusters
  if (ftAdaptT > 0.1) {
    drawRing(g, axR.px(1.38), axR.py(1.32), 78, P.green, {st: 1.8, a: intro * ftAdaptT * 0.55, glow: 6});
    drawRing(g, axR.px(-1.38), axR.py(-1.32), 78, P.green, {st: 1.8, a: intro * ftAdaptT * 0.55, glow: 6});
  }
  safeText(g, 'OOD Preserved', 1425, 686, 22, 'gloss', {color: P.green, a: intro * (0.35 + 0.65 * ftAdaptT)});

  // Right small drift meter (~18% of left width)
  g.gradRect([1070, 756, 128 * ease(ftAdaptT + 0.15), 26], P.cyan, P.green, {
    dir: 'x',
    line: P.green,
    st: 1.4,
    a: intro * (0.45 + 0.55 * driftA),
    glow: 8 * driftA,
    main: true,
  });
  g.tex(`\\|\\theta - \\hat{\\theta}\\|`, 1175, 818, 26, 'formula', {color: P.green, a: intro * driftA});
  safeText(g, 'Small Drift · Strong OOD', 1470, 818, 24, 'gloss', {color: P.green, a: intro * driftA});
};

// ===========================================================================
// s45: Why Changing Billions of Parameters Is Overkill
// ===========================================================================
const s45: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const monoIn = onAt(b, 680, 54);
  const dataIn = onAt(b, 1250, 54);
  const closeIn = onAt(b, 1580, 52);
  const overkillT = onAt(b, 1780, 64);
  const overfitA = onAt(b, 2460, 48);

  // --- LEFT STAGE: 3D Towering Billions-of-Parameters Monolith ---
  safeText(g, 'Billions of Parameters', 525, 96, 28, 'anchor', {color: P.cyan, a: intro, weight: 700});
  g.tex(`\\theta \\in \\mathbb{R}^{10^9+}`, 525, 148, 34, 'formula', {
    color: P.lightCyan,
    a: intro * onAt(b, 920, 36),
    write: onAt(b, 920, 52),
  });

  const cam = makeCam3D({
    cx: 525,
    cy: 438,
    scale: 660,
    yaw: -0.66 + 0.12 * ease(monoIn),
    pitch: 0.38,
    dist: 5.9,
    target: [0, 0, 0.85],
  });
  const [mCyan, mCoral] = crossfade(overkillT * 0.72);
  const layers = [0.0, 0.56, 1.12, 1.68];
  for (const z of layers) {
    drawGrid3D(g, cam, {
      xRange: [-1.45, 1.45],
      yRange: [-1.45, 1.45],
      z,
      stepX: 0.48,
      stepY: 0.48,
      color: P.blue,
      borderColor: P.cyan,
      a: intro * 0.45 * mCyan,
      borderAlpha: intro * 0.9 * mCyan,
      st: 1.4,
      main: true,
    });
    if (mCoral > 0.01) {
      drawGrid3D(g, cam, {
        xRange: [-1.45, 1.45],
        yRange: [-1.45, 1.45],
        z,
        stepX: 0.48,
        stepY: 0.48,
        color: P.coral,
        borderColor: P.orange,
        a: intro * 0.48 * mCoral,
        borderAlpha: intro * 0.92 * mCoral,
        st: 1.5,
        main: false,
      });
    }
  }
  // Vertical corner pillars linking the stacked dense weight matrices
  const corners: readonly [number, number][] = [
    [-1.45, -1.45],
    [1.45, -1.45],
    [1.45, 1.45],
    [-1.45, 1.45],
  ];
  for (const [cx3, cy3] of corners) {
    const pBot = cam.project([cx3, cy3, 0]);
    const pTop = cam.project([cx3, cy3, 1.68]);
    if (pBot.visible && pTop.visible) {
      g.line([pBot.x, pBot.y, pTop.x, pTop.y], P.cyan, 2.0, intro * 0.65 * mCyan, false, true);
      if (mCoral > 0.01) {
        g.line([pBot.x, pBot.y, pTop.x, pTop.y], P.coral, 2.2, intro * 0.78 * mCoral, false, false, false, 6);
      }
    }
  }

  // --- CENTER SCALE BALANCE BEAM ---
  const tilt = mix(0.0, 0.24, ease(onAt(b, 720, 120)));
  const fx = 960;
  const fy = 688;
  // Fulcrum triangle
  g.poly(
    [
      [fx, fy],
      [fx - 34, fy + 52],
      [fx + 34, fy + 52],
    ],
    {fill: P.axis, line: P.gloss, st: 1.8, a: intro * 0.85, fillAlpha: 0.45, main: true},
  );
  const beamHalf = 360;
  const lx = fx - Math.cos(tilt) * beamHalf;
  const ly = fy + Math.sin(tilt) * beamHalf;
  const rx = fx + Math.cos(tilt) * beamHalf;
  const ry = fy - Math.sin(tilt) * beamHalf;
  g.line([lx, ly, rx, ry], P.gloss, 3.6, intro * 0.9, false, true);
  g.dot(fx, fy, 7, P.gold, intro, false, 6);

  // --- RIGHT STAGE: Tiny Downstream Data & Model Proximity ---
  safeText(g, 'Small Task Data', 1415, 96, 28, 'anchor', {color: P.gold, a: intro * mix(0.35, 1, dataIn), weight: 700});
  // Delicate 7-point downstream constellation
  const dCx = 1415;
  const dCy = 250;
  drawRing(g, dCx, dCy, 86, P.gold, {st: 2.0, a: intro * dataIn * 0.58, glow: 8});
  const sampleOffsets: readonly [number, number][] = [
    [-38, -24],
    [32, -32],
    [48, 12],
    [12, 42],
    [-42, 22],
    [-8, -4],
    [14, -10],
  ];
  for (let i = 0; i < sampleOffsets.length; i++) {
    const [dx, dy] = sampleOffsets[i];
    const pa = intro * onAt(b, 1290 + i * 24, 30);
    drawGlowDot(g, dCx + dx, dCy + dy, 6.2, i % 2 === 0 ? P.gold : P.green, {a: pa, glow: 10});
  }

  // Model-space proximity orbit: theta* sits very close to pretrained theta_hat
  const pCx = 1415;
  const pCy = 490;
  drawRing(g, pCx, pCy, 118, P.blue, {st: 1.8, a: intro * closeIn * 0.45, glow: 0});
  drawRing(g, pCx, pCy, 56, P.green, {st: 2.2, a: intro * closeIn * 0.75, glow: 6});
  drawGlowDot(g, pCx - 16, pCy + 6, 9, P.cyan, {a: intro * closeIn, glow: 12});
  drawGlowDot(g, pCx + 24, pCy - 14, 8, P.gold, {a: intro * closeIn, glow: 12});
  g.line([pCx - 8, pCy + 2, pCx + 16, pCy - 10], P.green, 2.8, intro * closeIn, true);
  g.tex(`\\hat{\\theta}`, pCx - 44, pCy + 28, 26, 'formula', {color: P.cyan, a: intro * closeIn});
  g.tex(`\\theta^{\\star}`, pCx + 52, pCy - 30, 26, 'formula', {color: P.gold, a: intro * closeIn});
  g.tex(`\\theta^{\\star} \\approx \\hat{\\theta} + \\textcolor{${P.green}}{\\Delta\\theta}`, 1415, 648, 30, 'formula', {
    a: intro * onAt(b, 2040, 42),
    write: onAt(b, 2040, 52),
  });

  // Overfitting warning arc below fulcrum
  if (overkillT > 0.02) {
    const warnPts: Point[] = [];
    for (let i = 0; i <= 32; i++) {
      const th = mix(Math.PI * 0.14, Math.PI * 0.86, i / 32);
      warnPts.push([fx + Math.cos(th) * 230, fy + 26 + Math.sin(th) * 58]);
    }
    g.path(warnPts, P.coral, 3.2, overkillT * 0.85, false, true, 10);
    safeText(g, 'Overkill & Overfitting', fx, 822, 28, 'anchor', {
      color: P.coral,
      a: overfitA,
      weight: 700,
    });
  }
};

export const part1Scenes: Record<string, Draw> = {
  s41_joint_optimization_nonlinearity: s41,
  s42_random_head_distorts_features: s42,
  s43_lp_ft_two_stage_protocol: s43,
  s44_why_lp_ft_preserves_ood: s44,
  s45_why_change_billions_overkill: s45,
};
