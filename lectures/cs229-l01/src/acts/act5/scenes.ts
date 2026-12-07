// Stanford CS229 L01 · Act 5 (Reinforcement Learning, 5-Pillar Synthesis & Bridge to Linear Regression).
// Refined 3B1B Cinema v3 standard matching Act 2 benchmark: zero PPT chrome, zero g.glass(), zero write-floors.
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurfaces3D,
  makeCam3D,
  type Cam3D,
  type Surface3DSpec,
  type Vec3,
} from '../../cinema3d';
import {
  SAFE,
  bilingualAnchor,
  breatheCam,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  GO_STONES,
  HELI_REWARD_US,
  PORTLAND_47,
  TERRAIN_STEPS,
  costBowlZ,
  gradientDescentPt,
  heliLoopFrame,
  heliLoopPos,
  heliTrialPoint,
  housingLinear,
  sampleHeliLoop,
  solveLegIK,
  stick1XY,
  stick2XY,
  terrainYAt,
  type HeliFrame3D,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared 3D Luminous Vector Autonomous Helicopter (used across s01, s02, s03)
// ---------------------------------------------------------------------------
function drawHelicopter3D(
  g: Stage,
  cam: Cam3D,
  hf: HeliFrame3D,
  rotorPhase: number,
  {
    scale = 0.44,
    a = 1,
    bodyColor = P.lightCyan,
    accentColor = P.cyan,
    rotorColor = P.white,
    glow = 10,
    yMax = 860,
  }: {
    scale?: number;
    a?: number;
    bodyColor?: string;
    accentColor?: string;
    rotorColor?: string;
    glow?: number;
    yMax?: number;
  } = {},
): void {
  if (a <= 0.005) return;
  const toWorld = (lx: number, ly: number, lz: number): Vec3 => [
    hf.pos[0] + scale * (lx * hf.fwd[0] + ly * hf.right[0] + lz * hf.up[0]),
    hf.pos[1] + scale * (lx * hf.fwd[1] + ly * hf.right[1] + lz * hf.up[1]),
    hf.pos[2] + scale * (lx * hf.fwd[2] + ly * hf.right[2] + lz * hf.up[2]),
  ];
  const proj = (lx: number, ly: number, lz: number): Point | null => {
    const pr = cam.project(toWorld(lx, ly, lz));
    if (!pr.visible || pr.y > yMax || pr.y < 36 || pr.x < 30 || pr.x > 1890) return null;
    return [pr.x, pr.y];
  };
  const seg = (
    p0: readonly [number, number, number],
    p1: readonly [number, number, number],
    col: string,
    st: number,
    al = a,
    gl = 0,
    main = true,
  ) => {
    const a2 = proj(p0[0], p0[1], p0[2]);
    const b2 = proj(p1[0], p1[1], p1[2]);
    if (a2 && b2) g.line([a2[0], a2[1], b2[0], b2[1]], col, st, al, false, main, false, gl);
  };

  // Landing skids & vertical struts (below fuselage at -up)
  for (const side of [-0.30, 0.30]) {
    seg([-0.46, side, -0.34], [0.58, side, -0.34], P.gloss, 2.2, a * 0.85, 0, false);
    seg([0.58, side, -0.34], [0.70, side, -0.26], P.gloss, 2.0, a * 0.8, 0, false);
    seg([-0.22, side, -0.34], [-0.14, side * 0.72, -0.10], P.gloss, 1.8, a * 0.75, 0, false);
    seg([0.28, side, -0.34], [0.22, side * 0.72, -0.10], P.gloss, 1.8, a * 0.75, 0, false);
  }

  // Sleek tapered tail boom + vertical fin + spinning tail rotor
  seg([-0.38, 0, 0.04], [-1.52, 0, 0.08], accentColor, 3.2, a * 0.95, glow * 0.5);
  seg([-1.34, 0, 0.08], [-1.62, 0, 0.38], bodyColor, 2.4, a * 0.9, glow * 0.4);
  seg([-1.46, 0, 0.08], [-1.58, 0, -0.14], bodyColor, 2.0, a * 0.75);
  const trAng = rotorPhase * 2.2;
  const trR = 0.24;
  seg(
    [-1.54 + Math.cos(trAng) * trR, 0.06, 0.14 + Math.sin(trAng) * trR],
    [-1.54 - Math.cos(trAng) * trR, 0.06, 0.14 - Math.sin(trAng) * trR],
    P.gold,
    2.2,
    a * 0.92,
    glow * 0.6,
    false,
  );

  // Fuselage aerodynamic pod (side silhouette + canopy nose)
  const podPts: Point[] = [];
  const podLocal: readonly (readonly [number, number, number])[] = [
    [0.86, 0, -0.06],
    [0.52, 0, 0.24],
    [-0.18, 0, 0.26],
    [-0.48, 0, 0.06],
    [-0.34, 0, -0.16],
    [0.44, 0, -0.18],
  ];
  for (const [lx, ly, lz] of podLocal) {
    const p2 = proj(lx, ly, lz);
    if (p2) podPts.push(p2);
  }
  if (podPts.length >= 4) {
    g.poly(podPts, {
      fill: accentColor,
      fill2: P.blue,
      line: bodyColor,
      st: 2.6,
      a: a * 0.95,
      fillAlpha: 0.34,
      glow: glow * 0.7,
      main: true,
    });
  }
  // Cockpit crown highlight
  seg([0.82, 0, -0.02], [0.46, 0, 0.22], P.white, 2.2, a * 0.85, glow * 0.5, false);

  // Rotor mast + translucent spinning main rotor disc + 2 glowing counter-rotating blade streaks
  seg([0.04, 0, 0.22], [0.04, 0, 0.48], P.white, 3.0, a * 0.95, glow * 0.4, false);
  const discPts: Point[] = [];
  const rMain = 1.24;
  for (let i = 0; i <= 28; i++) {
    const th = (i / 28) * Math.PI * 2;
    const p2 = proj(0.04 + Math.cos(th) * rMain, Math.sin(th) * rMain, 0.48);
    if (p2) discPts.push(p2);
  }
  if (discPts.length >= 4) {
    g.poly(discPts, {
      fill: accentColor,
      line: bodyColor,
      st: 1.5,
      a: a * 0.36,
      fillAlpha: 0.22,
      glow: glow * 0.4,
      main: true,
    });
  }
  for (let k = 0; k < 2; k++) {
    const ang = rotorPhase + k * Math.PI * 0.5;
    seg(
      [0.04 - Math.cos(ang) * rMain, -Math.sin(ang) * rMain, 0.48],
      [0.04 + Math.cos(ang) * rMain, Math.sin(ang) * rMain, 0.48],
      k === 0 ? rotorColor : accentColor,
      k === 0 ? 2.8 : 2.0,
      a * (k === 0 ? 0.92 : 0.65),
      glow * 0.7,
      false,
    );
  }
  const hub = proj(0.04, 0, 0.48);
  if (hub) drawGlowDot(g, hub[0], hub[1], 4.5, P.gold, {a: a * 0.95, glow: 8});
}

/** Draws a dashed hollow circle cleanly as dashed short arcs (zero solid artifacts). */
function drawDashedRing(
  g: Stage,
  x: number,
  y: number,
  r: number,
  color: string,
  {st = 2.4, a = 1, glow = 6, segs = 28}: {st?: number; a?: number; glow?: number; segs?: number} = {},
): void {
  if (a <= 0.005 || r <= 1) return;
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([x + Math.cos(th) * r, y + Math.sin(th) * r]);
  }
  g.path(pts, color, st, a, false, true, glow);
}

// ===========================================================================
// s01 · autonomous_helicopter_keys (1458f) — Cinema v3 3D Inverted Loop Showpiece!
// ===========================================================================
function autonomousHelicopterKeys(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.6);
  const tRL = on(b, 'rlPillar', 42);
  const tKeys = on(b, 'heliKeys', 48);
  const tProg = on(b, 'program', 48);
  const tLoop = on(b, 'stuntLoop', 56);
  const tInv = on(b, 'inverted', 48);
  const tCam = on(b, 'cameraMan', 44);

  // Smooth continuous flight parameter u along the 3D aerobatic loop
  // 0..336f: gentle hover entry -> 336..888f: climbs into loop -> 1056..1260f: dramatic inverted apex! -> 1458f: smooth glide
  const uEntry = 0.12 * ease(b.frame / 360);
  const uClimb = 0.36 * ease((b.frame - 340) / 680);
  const uLoopFinish = 0.42 * ease((b.frame - 980) / 480);
  const uCur = clamp(uEntry + uClimb + uLoopFinish);

  // Smooth orbital 3D sky camera following the aerobatic spectacle
  const yaw = -0.52 + 0.34 * ease(b.frame / 1458) - 0.14 * Math.sin(b.frame * 0.003);
  const pitch = mix(0.28, 0.21, tLoop);
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 6.4,
    cx: 960,
    cy: 405,
    scale: 880,
    target: [0, 0, 0.45],
  });

  // Minimalist 3D horizon ground plane (z = -0.95, 55%+ deep pure black sky space)
  drawGrid3D(g, cam, {
    xRange: [-3.0, 3.0],
    yRange: [-1.25, 1.25],
    z: -0.95,
    stepX: 0.60,
    stepY: 0.50,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.26,
    borderAlpha: intro * 0.72,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-3.0, 3.0],
    yRange: [-1.25, 1.25],
    zRange: [-0.95, 2.05],
    origin: [-3.0, -1.25, -0.95],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.55,
    main: true,
  });

  // Faint preview of full loop sky corridor once `stuntLoop` triggers
  if (tLoop > 0.01) {
    const fullLoop = sampleHeliLoop(100, 1);
    drawCurve3D(g, cam, fullLoop, P.blue, {st: 1.6, a: tLoop * 0.34, dashed: true, main: true});
  }

  // Luminous cyan flight ribbon traced up to uCur (pure floating point, zero snap!)
  const trail = sampleHeliLoop(96, Math.max(0.02, uCur));
  drawCurve3D(g, cam, trail, P.cyan, {st: 4.4, a: intro * 0.94, glow: 14, main: true});
  drawCurve3D(g, cam, trail, P.white, {st: 1.6, a: intro * 0.65, glow: 4});

  // Altitude shadow projection on the z = -0.95 ground grid for unmistakable 3D spatial depth
  const groundTrail: Vec3[] = trail.map(([x, y]) => [x, y, -0.94]);
  drawCurve3D(g, cam, groundTrail, P.blue, {st: 1.6, a: intro * 0.42, dashed: true});
  // Periodic vertical altitude stems from ribbon to ground shadow
  for (let k = 1; k <= 7; k++) {
    const uk = (k / 8) * uCur;
    if (uk <= 0.02) continue;
    const pSky = heliLoopPos(uk);
    const pa = cam.project(pSky);
    const pb = cam.project([pSky[0], pSky[1], -0.94]);
    if (pa.visible && pb.visible && pa.y <= 855 && pb.y <= 855) {
      g.line([pa.x, pa.y, pb.x, pb.y], P.cyan, 1.1, intro * 0.24, false, false, true);
    }
  }

  // The Stanford Autonomous Helicopter flying smoothly along the 3D trajectory!
  const hf = heliLoopFrame(uCur);
  const rotorPhase = b.frame * 0.52;
  drawHelicopter3D(g, cam, hf, rotorPhase, {
    scale: 0.50,
    a: intro,
    bodyColor: P.lightCyan,
    accentColor: P.cyan,
    rotorColor: P.white,
    glow: 12,
  });

  // Inverted apex luminous highlight ring + attitude vector when helicopter flips upside down (`inverted@1056`)
  if (tInv > 0.01) {
    const apexPr = cam.project(heliLoopPos(0.50));
    if (apexPr.visible && apexPr.y >= 115 && apexPr.y <= 780) {
      drawRing(g, apexPr.x, apexPr.y, mix(26, 44, tInv), P.gold, {
        st: 2.2,
        a: tInv * 0.72 * (1 - 0.35 * tCam),
        glow: 12,
      });
      safeText(g, 'Inverted Flight · 倒飞悬停', apexPr.x - 195, Math.max(158, apexPr.y - 24), 22, 'anchor', {
        color: P.gold,
        a: tInv * 0.95,
        align: 'right',
        weight: 700,
      });
    }
  }

  // Clean 6-DOF control state vector floating delicately on the top-right velvet sky at `program@684`
  if (tProg > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{s_t} = (x, y, z, \\textcolor{${P.gold}}{\\phi, \\theta, \\psi})`, 1545, 195, 30, 'formula', {
      a: clamp(tProg * 1.5),
      write: tProg,
      glow: 8,
    });
    safeText(g, '6-DOF 姿态状态 · Autonomous Control', 1545, 245, 20, 'gloss', {
      color: P.gloss,
      a: tProg * 0.85,
    });
  }

  // Understated centered bilingual anchor (pure floating typography, zero PPT banner!)
  if (tRL > 0.005) {
    bilingualAnchor(g, 'Reinforcement Learning', '强化学习 · 自主直升机', 960, 96, tRL, {
      size: 28,
      enColor: P.cyan,
      zhColor: P.white,
      weight: 700,
    });
  }

  // Subtle bottom-right provenance anchor (y = 838 <= 868)
  if (tKeys > 0.01) {
    safeText(g, 'Stanford Autonomous Helicopter', 1848, 838, 20, 'source', {
      color: P.gloss,
      a: tKeys * 0.76,
      align: 'right',
    });
  }
}

// ===========================================================================
// s02 · why_no_step_supervision (1831f + 180f Q#2 hold)
// CRITICAL: Keep (960, 831) r=34 completely spotless for 180f #FFD43B countdown ring!
// ===========================================================================
function whyNoStepSupervision(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.5});
  const intro = b.intro(0.45);
  const tSticks = on(b, 'twoSticks', 42);
  const tNonlin = on(b, 'nonlinear', 46);
  const tSup = on(b, 'recallSup', 42);
  const tHouse = on(b, 'housingY', 38);
  const tCancer = on(b, 'cancerY', 38);
  const tAlvinn = on(b, 'focus', 38);
  const tNoLbl = on(b, 'noLabels', 54);
  const tMissY = on(b, 'missingY', 48);
  const tQ = on(b, 'question', 42);

  // Spotlight balances smoothly: left column highlights during supervised recall, right+timeline during noLabels
  const leftDim = mix(1, 0.44, tNoLbl);

  // --- Upper-Center: 3D Helicopter Frozen in Critical High-Bank Roll + Nonlinear Airflow ---
  const cam = makeCam3D({
    yaw: -0.44 + 0.06 * Math.sin(b.frame * 0.008),
    pitch: 0.24,
    dist: 4.5,
    cx: 895,
    cy: 278,
    scale: 660,
    target: [0, 0, 0.15],
  });
  const critFrame = heliLoopFrame(0.46); // steep inverted roll entry
  const centeredHeli: HeliFrame3D = {
    pos: [0, 0, 0.15],
    fwd: critFrame.fwd,
    up: critFrame.up,
    right: critFrame.right,
  };
  drawHelicopter3D(g, cam, centeredHeli, b.frame * 0.48, {
    scale: 0.62,
    a: intro,
    bodyColor: P.lightCyan,
    accentColor: P.cyan,
    rotorColor: P.white,
    glow: 12,
    yMax: 475,
  });

  // Nonlinear aerodynamic vortex ribbons around helicopter (`nonlinear@318`)
  if (tNonlin > 0.01) {
    const [aCalm, aAlert] = crossfade(tNonlin * 0.85);
    for (let k = -1; k <= 1; k++) {
      const cy = 278 + k * 56;
      const sway = Math.sin(b.frame * 0.08 + k * 1.4) * 22;
      const p0: Point = [655, cy + sway * 0.4];
      const c1: Point = [760, cy - 38 + sway];
      const c2: Point = [1010, cy + 38 - sway];
      const p1: Point = [1135, cy - sway * 0.4];
      if (aCalm > 0.01) {
        g.bezier(p0, c1, c2, p1, P.cyan, {st: 2.0, a: tNonlin * aCalm * 0.48, dashed: true});
      }
      if (aAlert > 0.01) {
        g.bezier(p0, c1, c2, p1, P.coral, {st: 2.2, a: tNonlin * aAlert * 0.56, dashed: true, glow: 6});
      }
    }
    safeText(g, '非线性空气动力学 · Nonlinear Dynamics', 895, 434, 20, 'gloss', {
      color: P.coral,
      a: tNonlin * 0.88,
    });
  }

  // --- Upper-Right: Two Live 2D Control-Stick Gimbals (Stick 1 & Stick 2) ---
  const [s1x, s1y] = stick1XY(b.frame);
  const [s2x, s2y] = stick2XY(b.frame);
  const gimbals: readonly {
    cx: number;
    cy: number;
    sx: number;
    sy: number;
    title: string;
    sub: string;
    col: string;
  }[] = [
    {cx: 1385, cy: 262, sx: s1x, sy: s1y, title: 'Stick 1', sub: '俯仰 · 滚转', col: P.cyan},
    {cx: 1685, cy: 262, sx: s2x, sy: s2y, title: 'Stick 2', sub: '升力 · 偏航', col: P.gold},
  ];
  const gHalf = 86;
  if (tSticks > 0.005) {
    for (const gm of gimbals) {
      const gx = gm.cx - gHalf;
      const gy = gm.cy - gHalf;
      // Clean square gimbal frame (0px radius, NO glass!)
      g.rect([gx, gy, gHalf * 2, gHalf * 2], gm.col, 2.2, tSticks * 0.86, true, false, 6);
      // Orthogonal crosshair axes
      g.line([gx + 12, gm.cy, gx + gHalf * 2 - 12, gm.cy], P.axis, 1.4, tSticks * 0.55, false, false, true);
      g.line([gm.cx, gy + 12, gm.cx, gy + gHalf * 2 - 12], P.axis, 1.4, tSticks * 0.55, false, false, true);
      // Center reference ring
      drawRing(g, gm.cx, gm.cy, 38, P.axis, {st: 1.2, a: tSticks * 0.45, glow: 0});

      // Trailing continuous stick path (last 28 frames)
      const hist: Point[] = [];
      for (let h = 28; h >= 0; h -= 2) {
        const [hx, hy] = gm.title === 'Stick 1' ? stick1XY(b.frame - h) : stick2XY(b.frame - h);
        hist.push([gm.cx + hx * (gHalf - 16), gm.cy - hy * (gHalf - 16)]);
      }
      g.path(hist, gm.col, 2.2, tSticks * 0.55, false, false, 6);

      // Live stick lever & luminous handle dot
      const px = gm.cx + gm.sx * (gHalf - 16);
      const py = gm.cy - gm.sy * (gHalf - 16);
      g.line([gm.cx, gm.cy, px, py], gm.col, 2.8, tSticks * 0.92, false, false, false, 6);
      drawGlowDot(g, px, py, 9.5, gm.col, {a: tSticks, glow: 12, main: true});

      // Clean labels above & below gimbal
      safeText(g, gm.title, gm.cx, gy - 26, 23, 'anchor', {color: gm.col, a: tSticks, weight: 700});
      safeText(g, gm.sub, gm.cx, gy + gHalf * 2 + 28, 20, 'gloss', {color: P.gloss, a: tSticks * 0.9});
    }
    bilingualAnchor(g, 'Two Control Sticks', '双操纵杆连续控制', 1535, 434, tSticks * 0.92, {
      size: 21,
      enColor: P.lightCyan,
      zhColor: P.gloss,
    });
  }

  // --- Upper-Left: Supervised Learning Reference Column (borderless, crisp mini-glyphs + explicit labels) ---
  if (tSup > 0.005) {
    safeText(g, 'Supervised · 监督学习有明确标签', 330, 128, 21, 'anchor', {
      color: P.green,
      a: tSup * leftDim * 0.95,
      weight: 700,
    });
    const rows: readonly {
      y: number;
      a: number;
      en: string;
      tex: string;
      kind: 'house' | 'cancer' | 'alvinn';
    }[] = [
      {y: 205, a: tHouse, en: '房价 · 成交价', tex: `(\\textcolor{${P.cyan}}{x},\\, \\textcolor{${P.green}}{y})`, kind: 'house'},
      {y: 300, a: tCancer, en: '肿瘤 · 良恶性', tex: `\\textcolor{${P.green}}{y} \\in \\{0, 1\\}`, kind: 'cancer'},
      {y: 395, a: tAlvinn, en: '驾驶 · 方向盘角', tex: `(\\text{img},\\, \\textcolor{${P.green}}{\\alpha})`, kind: 'alvinn'},
    ];
    for (const r of rows) {
      const ra = r.a * leftDim;
      if (ra <= 0.005) continue;
      // Subtle horizontal separator rail (NO glass box!)
      g.line([100, r.y + 42, 565, r.y + 42], P.axis, 1, ra * 0.25);

      // Authentic micro-visual glyph at x = 115..195
      if (r.kind === 'house') {
        g.line([115, r.y + 20, 195, r.y + 20], P.axis, 1.5, ra * 0.8);
        g.line([115, r.y + 20, 115, r.y - 24], P.axis, 1.5, ra * 0.8);
        g.line([120, r.y + 14, 190, r.y - 18], P.cyan, 2.2, ra * 0.9);
        for (const [dx, dy] of [[18, 8], [34, -2], [52, -6], [68, -15]]) {
          g.dot(115 + dx, r.y + dy, 3.2, P.lightCyan, ra, false, 4);
        }
      } else if (r.kind === 'cancer') {
        drawRing(g, 132, r.y + 6, 8, P.cyan, {st: 2.2, a: ra, glow: 4});
        drawRing(g, 152, r.y + 10, 8, P.cyan, {st: 2.2, a: ra, glow: 4});
        drawCross(g, 174, r.y - 10, 8, P.coral, {st: 2.4, a: ra, glow: 4});
        drawCross(g, 192, r.y - 4, 8, P.coral, {st: 2.4, a: ra, glow: 4});
        g.line([145, r.y + 22, 178, r.y - 24], P.gold, 1.8, ra * 0.8);
      } else {
        // ALVINN mini steering wheel arc
        drawRing(g, 155, r.y, 20, P.lightCyan, {st: 2.2, a: ra, glow: 4});
        g.line([155, r.y, 141, r.y - 13], P.gold, 2.4, ra * 0.95);
        g.line([155, r.y, 171, r.y + 7], P.lightCyan, 1.8, ra * 0.8);
        g.line([155, r.y, 139, r.y + 7], P.lightCyan, 1.8, ra * 0.8);
      }

      // Unified g.tex label + Chinese gloss + emerald verified check dot
      g.tex(r.tex, 290, r.y, 25, 'formula', {a: ra});
      safeText(g, r.en, 390, r.y, 21, 'gloss', {color: P.gloss, a: ra * 0.92, align: 'left'});
      drawGlowDot(g, 550, r.y, 6, P.green, {a: ra, glow: 8});
    }
  }

  // --- Lower Stage: High-Density Millisecond Timeline (y = 505..678) ---
  const tlA = Math.max(tSticks * 0.5, tNoLbl);
  if (tlA > 0.005) {
    const xStart = 145;
    const xEnd = 1775;
    const railY = 638;
    const slotY = 568;

    bilingualAnchor(g, 'No Step Labels', '无逐毫秒标准答案', 960, 504, tNoLbl, {
      size: 24,
      enColor: P.gold,
      zhColor: P.white,
      weight: 700,
    });

    // Horizontal millisecond timeline rail
    g.line([xStart, railY, xEnd + 22, railY], P.gloss, 2.4, tlA * 0.9, true, true);
    safeText(g, 't (ms)', xEnd + 46, railY, 21, 'number', {color: P.gloss, a: tlA * 0.9, align: 'left'});

    // 9 millisecond ticks (0 ms .. 8 ms) with pulsing hollow missing y_t label slots!
    const nTicks = 9;
    const [slotCalm, slotAlert] = crossfade(tMissY);
    for (let i = 0; i < nTicks; i++) {
      const tx = mix(xStart + 45, xEnd - 45, i / (nTicks - 1));
      const pulse = 0.65 + 0.35 * Math.sin(b.frame * 0.08 - i * 0.65);

      g.line([tx, railY - 8, tx, railY + 8], P.gloss, 2.0, tlA * 0.9);
      g.line([tx, slotY + 26, tx, railY - 12], P.axis, 1.4, tlA * 0.45, false, false, true);
      safeText(g, `${i} ms`, tx, railY + 30, 20, 'number', {color: P.gloss, a: tlA * 0.9});

      // Empty dashed golden/coral ring slot representing absent per-millisecond ground-truth y_t!
      const ringR = 23;
      if (slotCalm > 0.01) {
        drawDashedRing(g, tx, slotY, ringR, P.gold, {st: 2.2, a: tlA * pulse * slotCalm * 0.9, glow: 8});
      }
      if (slotAlert > 0.01) {
        drawDashedRing(g, tx, slotY, ringR, P.coral, {st: 2.5, a: tlA * pulse * slotAlert, glow: 10});
      }
      g.tex(`\\textcolor{${P.gold}}{y_{${i}}}`, tx, slotY, 21, 'formula', {
        a: tlA * mix(0.72, 0.62, tMissY) * (0.72 + 0.28 * pulse),
      });
    }
  }

  // --- Concise Question Prompt at y = 744 (>= 40px clean velvet above (960, 831) r=34 countdown ring!) ---
  if (tQ > 0.005) {
    safeText(g, '没有逐毫秒标准答案，如何教会直升机自己飞起来？', 960, 744, 29, 'question', {
      color: P.gold,
      a: tQ,
      weight: 700,
    });
  }
}

// ===========================================================================
// s03 · good_dog_reward_signal (2153f) — Geometric Dog -> 3D +R / -R Helicopter Beacons!
// ===========================================================================
function drawGeometricDog(
  g: Stage,
  x: number,
  y: number,
  phase: number,
  mood: number, // +1 happy tail wag & perked ears, -1 drooping head
  a: number,
  col: string,
  glow = 8,
): void {
  if (a <= 0.005) return;
  const s = 1.0;
  // Torso polygon (sleek origami-like 3B1B vector silhouette)
  const torso: Point[] = [
    [x - 42 * s, y - 6],
    [x + 28 * s, y - 14],
    [x + 36 * s, y + 6],
    [x - 34 * s, y + 10],
  ];
  g.poly(torso, {fill: col, line: col, st: 2.4, a: a * 0.92, fillAlpha: 0.22, glow, main: true});
  // Neck & head
  const headY = y - 28 - mood * 6;
  const head: Point[] = [
    [x + 22, y - 10],
    [x + 42, headY - 8],
    [x + 68, headY + 2],
    [x + 56, headY + 14],
    [x + 34, y + 2],
  ];
  g.poly(head, {fill: col, line: P.white, st: 2.2, a: a * 0.95, fillAlpha: 0.28, glow: glow * 0.7, main: false});
  // Ear (perked when happy, drooped when scolded)
  g.line([x + 42, headY - 7, x + 36, headY - 22 - mood * 6], col, 2.8, a, false, false, false, glow * 0.5);
  // Wagging tail
  const wag = Math.sin(phase * 3.6) * (mood >= 0 ? 14 : 3);
  g.line([x - 40, y - 4, x - 64, y - 24 - mood * 8 + wag], col, 2.8, a * 0.95, false, false, false, glow * 0.5);
  // 4 animated trotting legs
  const legOffsets = [-28, -16, 16, 26];
  legOffsets.forEach((lx, idx) => {
    const swing = Math.sin(phase + idx * Math.PI * 0.5) * 10;
    g.line([x + lx, y + 8, x + lx + swing * 0.5, y + 24], col, 2.4, a * 0.9);
    g.line([x + lx + swing * 0.5, y + 24, x + lx + swing, y + 40], col, 2.4, a * 0.9);
  });
}

function goodDogRewardSignal(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.5);
  const tDog = on(b, 'petDog', 44);
  const tTry = on(b, 'freeTry', 46);
  const tGoodDog = on(b, 'goodDog', 48);
  const tBadDog = on(b, 'focus', 48);
  const tConv = on(b, 'convergeDog', 56);
  const tRL = on(b, 'rlMap', 56);
  const wRew = on(b, 'rewardFn', 48);
  const tGoodH = on(b, 'goodHeli', 56);
  const tBadH = on(b, 'badHeli', 52);
  const tCum = on(b, 'cumReward', 48);

  const leftFocus = mix(1, 0.42, tRL);

  // --- LEFT STAGE: Minimalist Geometric Dog Exploration & +R / -R Convergence ---
  // Gracefully commands center theater during pet-dog intuition, then glides smoothly left as 3D helicopter blooms!
  if (intro > 0.01) {
    const la = intro * leftFocus;
    const xStart = mix(280, 108, tRL);
    const xEnd = mix(1640, 755, tRL);
    const xMid = (xStart + xEnd) * 0.5;
    const yMid = 465;

    // Ground horizon line
    g.line([xStart - 20, yMid + 195, xEnd + 20, yMid + 195], P.axis, 1.8, la * 0.48, false, true);

    // Upper optimal emerald path (Good Dog)
    const pGood0: Point = [xStart, yMid + 35];
    const pGoodC1: Point = [mix(xStart, xEnd, 0.34), yMid - 155];
    const pGoodC2: Point = [mix(xStart, xEnd, 0.68), yMid - 145];
    const pGood1: Point = [xEnd, yMid - 90];
    g.bezier(pGood0, pGoodC1, pGoodC2, pGood1, P.green, {
      st: mix(2.4, 4.2, Math.max(tGoodDog, tConv)),
      a: la * mix(0.32, 0.95, Math.max(tTry * 0.45, tGoodDog)),
      t: Math.max(0.18, tTry),
      glow: 10 * tGoodDog,
      main: true,
    });

    // Lower straying coral path (Bad Dog)
    const pBad0: Point = [xStart, yMid + 35];
    const pBadC1: Point = [mix(xStart, xEnd, 0.32), yMid + 150];
    const pBadC2: Point = [mix(xStart, xEnd, 0.66), yMid + 195];
    const pBad1: Point = [xEnd - 40, yMid + 145];
    g.bezier(pBad0, pBadC1, pBadC2, pBad1, P.coral, {
      st: 2.8,
      a: la * tTry * mix(0.88, 0.32, tConv),
      t: tTry,
      dashed: true,
      glow: 8 * tBadDog * (1 - tConv),
      main: true,
    });

    // Converging trial traces bending steadily from lower straying path -> upper optimal emerald path!
    if (tConv > 0.01) {
      for (let k = 1; k <= 3; k++) {
        const blend = clamp((k / 4) * (1 - tConv * 0.65));
        g.bezier(
          pGood0,
          [mix(pGoodC1[0], pBadC1[0], blend), mix(pGoodC1[1], pBadC1[1], blend)],
          [mix(pGoodC2[0], pBadC2[0], blend), mix(pGoodC2[1], pBadC2[1], blend)],
          [mix(pGood1[0], pBad1[0], blend), mix(pGood1[1], pBad1[1], blend)],
          P.lightCyan,
          {st: 1.6, a: la * tConv * 0.34},
        );
      }
    }

    // Animated geometric dog moving smoothly along the good/bad exploration cycle
    const uDog = clamp(0.18 + 0.66 * ease((b.frame - 220) / 960));
    const badDip = tBadDog * (1 - tConv);
    const dogX = mix(xStart + 90, xEnd - 120, uDog);
    const dogYGood = yMid - 102 - 22 * Math.sin(uDog * Math.PI);
    const dogYBad = yMid + 108;
    const dogY = mix(dogYGood, dogYBad, badDip * 0.85);
    const [dogGreenA, dogCoralA] = crossfade(badDip);
    if (dogGreenA > 0.01) {
      drawGeometricDog(g, dogX, dogY, b.frame * 0.14, 1, la * Math.max(0.4, tDog) * dogGreenA, P.green, 10);
    }
    if (dogCoralA > 0.01) {
      drawGeometricDog(g, dogX, dogY, b.frame * 0.14, -1, la * Math.max(0.4, tDog) * dogCoralA, P.coral, 10);
    }

    // Glowing +R halo (Good Dog) & -R ripple (Bad Dog)
    if (tGoodDog > 0.01) {
      const gx = mix(xStart, xEnd, 0.64);
      const gy = 278;
      const rp = ((b.frame - 762) / 72) % 1;
      drawRing(g, gx, gy, 24 + rp * 34, P.green, {st: 2.2, a: la * tGoodDog * (1 - rp) * 0.72, glow: 8, main: true});
      g.tex(`\\textcolor{${P.green}}{+R}`, gx, gy, 38, 'formula', {a: la * tGoodDog, glow: 12});
      safeText(g, 'Good Dog · 好狗', gx, gy - 54, 22, 'anchor', {color: P.green, a: la * tGoodDog, weight: 700});
    }
    if (tBadDog > 0.01) {
      const bx = mix(xStart, xEnd, 0.56);
      const by = 602;
      const rp = ((b.frame - 954) / 72) % 1;
      const bFade = la * tBadDog * mix(1, 0.55, tConv);
      drawRing(g, bx, by, 20 + rp * 28, P.coral, {st: 2.2, a: bFade * (1 - rp) * 0.72, glow: 8, main: true});
      g.tex(`\\textcolor{${P.coral}}{-R}`, bx, by, 36, 'formula', {a: bFade, glow: 10});
      safeText(g, 'Bad Dog · 坏狗', bx, 704, 22, 'anchor', {color: P.coral, a: bFade, weight: 700});
    }

    bilingualAnchor(g, 'Delayed Feedback', '延迟奖励反馈', xMid, 830, la * Math.max(0.4, tGoodDog), {
      size: 22,
      enColor: P.lightCyan,
      zhColor: P.gloss,
    });
  }

  // --- Center Analogy Energy Conduit from Left +R/-R -> Right 3D Helicopter ---
  if (tRL > 0.01) {
    g.bezier([765, 420], [835, 420], [860, 420], [920, 420], P.gold, {
      st: 3.0,
      a: tRL * 0.82,
      t: tRL,
      arrow: true,
      glow: 10,
    });
  }

  // --- RIGHT STAGE: 3D Autonomous Helicopter Loop with Sparse Glowing +R / -R Beacons! ---
  if (tRL > 0.005) {
    const yaw = -0.58 + (b.frame - 1206) * 0.00055;
    const cam = makeCam3D({
      yaw,
      pitch: 0.25,
      dist: 6.4,
      cx: 1385,
      cy: 452,
      scale: 730,
      target: [0, 0, 0.35],
    });

    // 3D Ground Plane Grid (z = -1.05)
    drawGrid3D(g, cam, {
      xRange: [-2.4, 2.4],
      yRange: [-1.4, 1.4],
      z: -1.05,
      stepX: 0.6,
      stepY: 0.56,
      color: P.blue,
      borderColor: P.cyan,
      a: tRL * 0.24,
      borderAlpha: tRL * 0.68,
      main: true,
    });

    // Crimson -R Crash Hazard Zone on the Ground Grid (`badHeli@1818`)
    const hazardA = Math.max(tRL * 0.35, tBadH);
    const hazardRing: Vec3[] = [];
    for (let i = 0; i <= 32; i++) {
      const th = (i / 32) * Math.PI * 2;
      hazardRing.push([0.35 + Math.cos(th) * 0.72, -0.75 + Math.sin(th) * 0.48, -1.03]);
    }
    drawCurve3D(g, cam, hazardRing, P.coral, {
      st: 3.0,
      a: hazardA * 0.88,
      glow: 12 * tBadH,
      main: true,
    });
    const hazCenter = cam.project([0.35, -0.75, -1.03]);
    if (hazCenter.visible && hazCenter.y <= 825 && tBadH > 0.05) {
      g.tex(`\\textcolor{${P.coral}}{-R}`, hazCenter.x, hazCenter.y - 6, 26, 'formula', {
        a: tBadH,
        glow: 10,
      });
      safeText(g, 'Bad Helicopter · 坠毁惩罚', 1435, 764, 21, 'gloss', {
        color: P.coral,
        a: tBadH * 0.94,
      });
    }

    // Early Trial Trajectories (0 = crash dive, 1 = wobbly dip, 2 = near-loop) -> morphing into mastery!
    for (let tr = 0; tr < 3; tr++) {
      const trPts: Vec3[] = [];
      for (let s = 0; s <= 56; s++) trPts.push(heliTrialPoint(tr, s / 56));
      const trCol = tr === 0 ? P.coral : tr === 1 ? P.orange : P.blue;
      const trA = tr === 0 ? tRL * mix(0.55, 0.72, tBadH) * (1 - 0.35 * tCum) : tRL * (0.28 - tr * 0.04);
      drawCurve3D(g, cam, trPts, trCol, {st: tr === 0 ? 2.4 : 1.7, a: trA, dashed: tr < 2});
    }

    // Converged Optimal 3D Aerobatic Loop Ribbon (brightening as +R beacons ignite!)
    const optPts = sampleHeliLoop(96, 1);
    const optBright = Math.max(tRL * 0.55, tGoodH);
    drawCurve3D(g, cam, optPts, P.cyan, {st: 4.2, a: optBright * 0.95, glow: 14, main: true});
    drawCurve3D(g, cam, optPts, P.white, {st: 1.5, a: optBright * 0.65, glow: 4});

    // Sparse Glowing +R / Gold Beacons along the 3D Aerobatic Loop!
    const beaconA = Math.max(tRL * 0.35, wRew, tGoodH);
    HELI_REWARD_US.forEach((bu, idx) => {
      const ba = ease((beaconA - idx * 0.08) / 0.55);
      if (ba <= 0.01) return;
      const p3 = heliLoopPos(bu);
      const pr = cam.project(p3);
      if (!pr.visible || pr.y > 830 || pr.y < 140) return;
      const pulse = 0.78 + 0.22 * Math.sin(b.frame * 0.09 - idx * 1.1);
      drawRing(g, pr.x, pr.y, 17 + 4 * pulse, idx === 2 ? P.gold : P.green, {
        st: 2.6,
        a: ba * 0.92,
        glow: 12,
        main: true,
      });
      drawGlowDot(g, pr.x, pr.y, 5.5, idx === 2 ? P.gold : P.green, {a: ba, glow: 10});
      if (idx === 1 || idx === 2 || idx === 3) {
        g.tex(
          `\\textcolor{${idx === 2 ? P.gold : P.green}}{+R}`,
          pr.x + (idx === 1 ? -46 : idx === 3 ? 46 : 44),
          pr.y + (idx === 2 ? -6 : -22),
          24,
          'formula',
          {a: ba * Math.max(0.55, tGoodH), glow: 8},
        );
      }
    });

    if (tGoodH > 0.05) {
      safeText(g, 'Good Helicopter · 正奖励信标', 1660, 272, 22, 'anchor', {
        color: P.green,
        a: tGoodH * 0.95,
        weight: 700,
      });
    }

    // Live 3D Helicopter cruising cleanly through the +R beacons!
    const uHeli = clamp(0.14 + 0.74 * ease((b.frame - 1220) / 880));
    drawHelicopter3D(g, cam, heliLoopFrame(uHeli), b.frame * 0.54, {
      scale: 0.44,
      a: tRL,
      bodyColor: P.lightCyan,
      accentColor: P.cyan,
      rotorColor: P.white,
      glow: 12,
    });

    // Top-right unified single-call color-coded cumulative reward equation (`rewardFn@1518`)
    if (wRew > 0.005) {
      g.tex(`\\max\\; \\mathbb{E}\\left[\\sum_{t=0}^{\\infty} \\textcolor{${P.gold}}{\\gamma^t}\\, \\textcolor{${P.green}}{R}(s_t, a_t)\\right]`, 1385, 128, 36, 'formula', {
        a: clamp(wRew * 1.6),
        write: wRew,
        glow: 10,
      });
    }

    bilingualAnchor(g, 'Reward Signal', '奖励信号 · 最大化累积回报', 1385, 830, tRL, {
      size: 22,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }
}

// ===========================================================================
// s04 · mdp_formalism_and_robot_dog (2198f) — #3 Warm Scholarly Paper Card (.paper())!
// HIGH-CONTRAST ARCHIVAL INKS ON #F2F1EC: P.bg, P.axis, P.blue, P.orange, P.purple, P.magenta, P.green, P.coral.
// ===========================================================================
function mdpFormalismAndRobotDog(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0025, ampY: 1.2});
  const intro = b.intro(0.55);
  const tDog = on(b, 'robotDog', 44);
  const tJoints = on(b, 'joints', 46);
  const tClimb = on(b, 'climb', 58);
  const tRew = on(b, 'dogReward', 48);
  const tSteady = on(b, 'steadyGait', 56);
  const tCh19 = on(b, 'ch19', 46);
  const wMdp = on(b, 'mdpTuple', 48);
  const tS = on(b, 'symS', 30);
  const tA = on(b, 'symA', 30);
  const tP = on(b, 'symP', 30);
  const tG = on(b, 'symGamma', 30);
  const tR = on(b, 'symR', 30);

  // Warm Scholarly #F2F1EC Paper Sheet (x: 150..1770, y: 96..846, 1px #C8C6BE border)
  g.paper([150, 96, 1620, 750], intro);

  // Subtle vertical hairline dividing Quadruped Plate (left) & MDP Formalism (right)
  g.line([902, 142, 902, 790], P.axis, 1.2, intro * 0.28);

  // --- LEFT PAPER PANEL (x: 205..865): Articulated Multi-Joint Quadruped Climbing Stepped Terrain ---
  // Technical stepped obstacle profile in archival black & graphite ink
  const stepPts: Point[] = TERRAIN_STEPS.map(([sx, sy]) => [sx, sy]);
  const terrainPoly: Point[] = [...stepPts, [855, 725], [215, 725]];
  g.poly(terrainPoly, {fill: P.axis, line: P.bg, st: 2.2, a: intro * 0.9, fillAlpha: 0.10, main: true});
  g.path(stepPts, P.bg, 2.8, intro * 0.95, true);

  // Subtle engineering elevation ticks under the steps
  for (const [sx, sy] of [[380, 622], [545, 560], [715, 502]]) {
    g.line([sx, sy, sx, 725], P.axis, 1.0, intro * 0.35, false, false, true);
  }

  // Continuous kinematic quadruped robot climbing the stairs (jittering early -> smooth steady gait after `steadyGait`)
  const climbProg = clamp(0.10 + 0.72 * ease((b.frame - 160) / 1450));
  const bodyCenterX = mix(345, 675, climbProg);
  const rearGroundY = terrainYAt(bodyCenterX - 64);
  const frontGroundY = terrainYAt(bodyCenterX + 64);
  const jitter = (1 - tSteady) * Math.sin(b.frame * 0.24) * 6.5 * tClimb;
  const bodyTilt = Math.atan2(frontGroundY - rearGroundY, 128) * 0.78;
  const bodyY = (rearGroundY + frontGroundY) * 0.5 - 122 + jitter * 0.4 + Math.sin(b.frame * 0.11) * 3.5;

  const cosT = Math.cos(bodyTilt);
  const sinT = Math.sin(bodyTilt);
  const bodyPt = (lx: number, ly: number): Point => [
    bodyCenterX + lx * cosT - ly * sinT,
    bodyY + lx * sinT + ly * cosT,
  ];

  // Articulated 4 legs with 2-link IK (2 far legs in graphite, 2 near legs in crisp black/blue)
  const legSpecs: readonly {hipLx: number; phaseOff: number; isFront: boolean; isNear: boolean}[] = [
    {hipLx: -66, phaseOff: Math.PI, isFront: false, isNear: false},
    {hipLx: 66, phaseOff: 0, isFront: true, isNear: false},
    {hipLx: -66, phaseOff: 0, isFront: false, isNear: true},
    {hipLx: 66, phaseOff: Math.PI, isFront: true, isNear: true},
  ];
  const gaitPhase = b.frame * 0.085;
  const jointCoords: Point[] = [];

  for (const leg of legSpecs) {
    const hip = bodyPt(leg.hipLx, 14);
    const cycle = (gaitPhase + leg.phaseOff) % (Math.PI * 2);
    const swing = Math.sin(cycle);
    const lift = Math.max(0, Math.cos(cycle)) * (22 + 8 * tClimb);
    const footX = clamp((bodyCenterX + leg.hipLx + swing * 28 - 225) / 615) * 615 + 225;
    const footY = terrainYAt(footX) - lift;
    const [kx, ky] = solveLegIK(hip[0], hip[1], footX, footY, 74, 74, leg.isFront ? -1 : 1);

    const legCol = leg.isNear ? P.bg : P.axis;
    const legSt = leg.isNear ? 4.4 : 3.0;
    const legA = intro * Math.max(0.35, tDog) * (leg.isNear ? 0.96 : 0.58);
    g.line([hip[0], hip[1], kx, ky], legCol, legSt, legA, false, leg.isNear);
    g.line([kx, ky, footX, footY], legCol, legSt * 0.85, legA, false, leg.isNear);
    g.dot(footX, footY, leg.isNear ? 5.2 : 3.8, leg.isNear ? P.blue : P.axis, legA);
    if (leg.isNear) {
      jointCoords.push(hip, [kx, ky]);
    }
  }

  // Quadruped Chassis Body + Sensor Head (crisp technical drawing on warm paper!)
  const chassis: Point[] = [
    bodyPt(-88, -16),
    bodyPt(84, -18),
    bodyPt(96, 8),
    bodyPt(76, 22),
    bodyPt(-76, 22),
    bodyPt(-92, 6),
  ];
  g.poly(chassis, {
    fill: P.blue,
    line: P.bg,
    st: 2.8,
    a: intro * Math.max(0.35, tDog),
    fillAlpha: 0.16,
    main: true,
  });
  // Sensor head visor
  const headCenter = bodyPt(102, -8);
  drawRing(g, headCenter[0], headCenter[1], 11, P.bg, {st: 2.4, a: intro * Math.max(0.35, tDog), glow: 0});
  g.dot(headCenter[0] + 3, headCenter[1], 4, P.blue, intro * Math.max(0.35, tDog));

  // Highlighted DOF joint actuators (`joints@474`) in crisp archival blue & orange
  if (tJoints > 0.01) {
    jointCoords.forEach(([jx, jy], idx) => {
      const col = idx % 2 === 0 ? P.blue : P.orange;
      drawRing(g, jx, jy, 11.5, col, {st: 2.4, a: intro * tJoints * 0.95, glow: 0});
      g.dot(jx, jy, 4.2, col, intro * tJoints);
    });
    safeText(g, '多自由度关节 · High-DOF Joints', 535, 225, 21, 'anchor', {
      color: P.blue,
      a: intro * tJoints * 0.92,
      weight: 700,
    });
  }

  // Positive / Negative reward pulses above the climbing robot dog (`dogReward@936`)
  if (tRew > 0.01) {
    const px = bodyCenterX;
    const py = Math.max(275, bodyY - 62);
    g.tex(`\\textcolor{${P.green}}{+R}`, px - 42, py, 30, 'formula', {color: P.bg, a: intro * tRew});
    g.tex(`\\textcolor{${P.coral}}{-R}`, px + 44, py, 30, 'formula', {
      color: P.bg,
      a: intro * tRew * mix(0.95, 0.58, tSteady),
    });
  }

  // Left figure scholarly bilingual caption (dark archival ink on #F2F1EC!)
  bilingualAnchor(g, 'Quadruped Locomotion', '四足越障 · 奖励驱动步态', 535, 782, intro * 0.94, {
    size: 22,
    enColor: P.bg,
    zhColor: P.axis,
    weight: 700,
  });

  // --- RIGHT PAPER PANEL (x: 935..1735): Formal MDP 5-Tuple & Agent-Environment Loop ---
  const rx = 1335;
  bilingualAnchor(g, 'Markov Decision Process', '马尔可夫决策过程', rx, 162, intro * Math.max(0.45, tCh19), {
    size: 25,
    enColor: P.bg,
    zhColor: P.axis,
    weight: 700,
  });

  // Unified single-call color-coded MDP 5-Tuple (`mdpTuple@1644`, explicit color: P.bg so parens/commas are dark ink!)
  if (wMdp > 0.005) {
    g.tex(
      `\\bigl(\\,\\textcolor{${P.blue}}{S},\\; \\textcolor{${P.orange}}{A},\\; \\textcolor{${P.purple}}{\\{P_{sa}\\}},\\; \\textcolor{${P.magenta}}{\\gamma},\\; \\textcolor{${P.green}}{R}\\,\\bigr)`,
      rx,
      250,
      46,
      'formula',
      {color: P.bg, a: clamp(wMdp * 1.6), write: wMdp},
    );
  } else {
    // Clean faint archival placeholder formula before `mdpTuple`? NO! Leave graceful breathing paper space or preview loop!
  }

  // Five Crisp Archival Legend Rows (staggered highlight as each symbol S, A, P, gamma, R is spoken!)
  const mdpTerms: readonly {sym: string; en: string; zh: string; col: string; active: number}[] = [
    {sym: `\\textcolor{${P.blue}}{S}`, en: 'States', zh: '状态集合', col: P.blue, active: tS},
    {sym: `\\textcolor{${P.orange}}{A}`, en: 'Actions', zh: '动作集合', col: P.orange, active: tA},
    {sym: `\\textcolor{${P.purple}}{\\{P_{sa}\\}}`, en: 'Transition Probabilities', zh: '状态转移概率', col: P.purple, active: tP},
    {sym: `\\textcolor{${P.magenta}}{\\gamma \\in [0, 1)}`, en: 'Discount Factor', zh: '折扣因子', col: P.magenta, active: tG},
    {sym: `\\textcolor{${P.green}}{R(s, a)}`, en: 'Reward Function', zh: '奖励函数', col: P.green, active: tR},
  ];
  const listBaseA = Math.max(tCh19 * 0.45, wMdp * 0.85);
  if (listBaseA > 0.01) {
    mdpTerms.forEach((item, idx) => {
      const ly = 336 + idx * 46;
      const hi = item.active;
      const rowA = intro * Math.max(listBaseA * 0.72, hi);
      g.dot(972, ly, mix(4.0, 6.2, hi), item.col, rowA);
      g.tex(item.sym, 1068, ly, 25, 'formula', {color: P.bg, a: rowA});
      safeText(g, item.en, 1175, ly, 21, 'anchor', {
        color: P.bg,
        a: rowA * mix(0.75, 1, hi),
        align: 'left',
        weight: hi > 0.5 ? 700 : 400,
      });
      safeText(g, `· ${item.zh}`, 1445, ly, 21, 'gloss', {
        color: P.axis,
        a: rowA * mix(0.75, 1, hi),
        align: 'left',
      });
    });
  }

  // Clean Agent <-> Environment Closed Interaction Loop (`y = 602..752`) in crisp archival vector lines
  const loopA = intro * Math.max(0.55, tCh19);
  const agBox: [number, number, number, number] = [975, 640, 220, 74];
  const envBox: [number, number, number, number] = [1475, 640, 220, 74];
  g.rect(agBox, P.bg, 2.2, loopA * 0.92, true);
  g.rect(envBox, P.bg, 2.2, loopA * 0.92, true);
  safeText(g, 'Agent · 智能体', agBox[0] + agBox[2] * 0.5, agBox[1] + 37, 21, 'anchor', {
    color: P.bg,
    a: loopA,
    weight: 700,
  });
  safeText(g, 'Environment · 环境', envBox[0] + envBox[2] * 0.5, envBox[1] + 37, 21, 'anchor', {
    color: P.bg,
    a: loopA,
    weight: 700,
  });

  // Upper action arrow a_t (Agent -> Environment)
  g.bezier([1198, 655], [1270, 598], [1400, 598], [1472, 655], P.orange, {
    st: 2.6,
    a: loopA * 0.92,
    arrow: true,
  });
  g.tex(`\\textcolor{${P.orange}}{a_t}`, rx, 594, 26, 'formula', {color: P.bg, a: loopA});

  // Lower state + reward return arrow (Environment -> Agent)
  g.bezier([1472, 699], [1400, 756], [1270, 756], [1198, 699], P.blue, {
    st: 2.6,
    a: loopA * 0.92,
    arrow: true,
  });
  g.tex(`\\textcolor{${P.blue}}{s_{t+1}},\\; \\textcolor{${P.green}}{r_t}`, rx, 760, 26, 'formula', {
    color: P.bg,
    a: loopA,
  });

  // Scholarly bottom-right provenance citation inside the warm paper margin
  safeText(g, 'Ma & Ng, CS229 Notes, Ch. 19, pp. 227–228', 1742, 822, 18, 'source', {
    color: P.axis,
    a: intro * 0.85,
    align: 'right',
  });
}

// ===========================================================================
// s05 · games_to_robotics_logistics (1944f) — Dual-Wing RL Landscape (Games -> Real Systems)
// ===========================================================================
function gamesToRoboticsLogistics(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.6});
  const intro = b.intro(0.5);
  const tGames = on(b, 'gamesLead', 42);
  const tAtari = on(b, 'atari', 44);
  const tGo = on(b, 'alphago', 48);
  const tReal = on(b, 'realWorld', 56);
  const tRob = on(b, 'robotics', 40);
  const tLog = on(b, 'logistics', 40);
  const tTel = on(b, 'telecom', 40);
  const tMkt = on(b, 'marketing', 40);
  const tFac = on(b, 'factory', 40);
  const tWeb = on(b, 'webIndex', 40);

  // Smooth spotlight handoff from Left Games Wing -> Right Real-World Physical & Engineering Wing
  const leftSpot = mix(1, 0.36, tReal);
  const leftA = intro * leftSpot;

  // --- LEFT WING: Games Proving Ground (Atari Breakout + AlphaGo 9x9) ---
  // Starts as a centered side-by-side showcase, then glides gracefully into left column as Real-World RL blooms!
  // 1) Live Minimalist Atari Breakout Simulation
  const atA = leftA * Math.max(0.25, tAtari);
  const bx0 = mix(255, 155, tReal);
  const by0 = mix(248, 152, tReal);
  const bw = mix(600, 560, tReal);
  const bh = mix(356, 262, tReal);
  g.rect([bx0, by0, bw, bh], P.cyan, 2.0, atA * 0.76, true);

  // 4 jewel-toned brick rows
  const brickCols = [P.coral, P.orange, P.gold, P.cyan];
  const brickCols2 = [P.orange, P.gold, P.green, P.blue];
  const nBrickX = 10;
  const brW = (bw - 44) / nBrickX;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < nBrickX; c++) {
      // A few cleared bricks to look genuinely mid-game
      if ((r === 3 && (c === 4 || c === 5 || c === 6)) || (r === 2 && c === 5)) continue;
      g.gradRect([bx0 + 22 + c * brW + 2, by0 + 22 + r * 22, brW - 5, 14], brickCols[r], brickCols2[r], {
        dir: 'x',
        line: brickCols[r],
        st: 0.8,
        a: atA * 0.86,
        main: false,
      });
    }
  }
  // Smooth bouncing ball & tracking paddle
  const ballT = (b.frame * 0.017) % 2;
  const ping = ballT < 1 ? ballT : 2 - ballT;
  const ballX = mix(bx0 + 60, bx0 + bw - 60, 0.5 + 0.45 * Math.sin(b.frame * 0.038));
  const ballY = mix(by0 + 124, by0 + bh - 34, ease(ping));
  const padW = 94;
  const padX = clamp((ballX - padW * 0.5 - (bx0 + 18)) / (bw - 36 - padW)) * (bw - 36 - padW) + bx0 + 18;
  g.gradRect([padX, by0 + bh - 24, padW, 10], P.cyan, P.lightCyan, {
    dir: 'x',
    line: P.white,
    st: 1,
    a: atA * 0.96,
    glow: 10,
    main: false,
  });
  drawGlowDot(g, ballX, ballY, 6.5, P.gold, {a: atA, glow: 12});
  safeText(g, 'Atari · 雅达利电子游戏', bx0 + bw * 0.5, by0 - 24, 21, 'anchor', {
    color: P.lightCyan,
    a: leftA * Math.max(0.3, tAtari),
  });

  // 2) Minimalist AlphaGo 9x9 Board & Stone Influence Ripples
  const goA = leftA * Math.max(0.25, tGo);
  const gx0 = mix(1185, 295, tReal);
  const gy0 = mix(248, 496, tReal);
  const gSize = mix(356, 272, tReal);
  const cell = gSize / 8;
  g.rect([gx0 - 16, gy0 - 16, gSize + 32, gSize + 32], P.gold, 1.8, goA * 0.62, true);
  for (let i = 0; i <= 8; i++) {
    const p = i * cell;
    g.line([gx0 + p, gy0, gx0 + p, gy0 + gSize], P.axis, 1.2, goA * 0.65);
    g.line([gx0, gy0 + p, gx0 + gSize, gy0 + p], P.axis, 1.2, goA * 0.65);
  }
  GO_STONES.forEach(([sc, sr, kind], idx) => {
    const sa = goA * ease((tGo * 1.4 - idx * 0.06) / 0.35);
    if (sa <= 0.01) return;
    const sx = gx0 + sc * cell;
    const sy = gy0 + sr * cell;
    if (kind === 0) {
      g.dot(sx, sy, 10.5, P.blue, sa * 0.95, false, 6);
      drawRing(g, sx, sy, 10.5, P.lightCyan, {st: 1.6, a: sa, glow: 4});
    } else {
      g.dot(sx, sy, 10.5, P.white, sa * 0.96, false, 6);
    }
    if (idx === 8) {
      const rp = ((b.frame - 558) / 80) % 1;
      drawRing(g, sx, sy, 14 + rp * 30, P.gold, {st: 2.0, a: sa * (1 - rp) * 0.8, glow: 8});
    }
  });
  safeText(g, 'AlphaGo · 围棋博弈', gx0 + gSize * 0.5, gy0 - 34, 21, 'anchor', {
    color: P.gold,
    a: leftA * Math.max(0.25, tGo),
  });

  bilingualAnchor(g, 'Games', 'Atari & AlphaGo 博弈高光', mix(960, 435, tReal), 830, leftA * Math.max(0.45, tGames), {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });

  // --- CENTER LUMINOUS FLOW BRIDGE (x: 750..895) ---
  if (tReal > 0.01) {
    for (const dy of [-115, 0, 115]) {
      g.bezier([755, 455 + dy * 0.6], [815, 455 + dy * 0.8], [845, 455 + dy], [912, 455 + dy], P.cyan, {
        st: 2.4,
        a: tReal * 0.62,
        t: tReal,
        arrow: dy === 0,
        glow: 8,
      });
    }
  }

  // --- RIGHT WING (x: 945..1845): 6 Real-World Physical & Engineering RL Systems (3x2 Constellation) ---
  const sysBase = tReal * 0.32;
  const colXs = [1080, 1390, 1700];
  const rowYs = [275, 595];

  // 1) Robotics (0,0): Articulated 3-link robotic arm tracing cyan arc
  {
    const a = Math.max(sysBase, tRob);
    if (a > 0.01) {
      const cx = colXs[0];
      const cy = rowYs[0];
      const base: Point = [cx - 55, cy + 52];
      const th1 = -1.15 + 0.25 * Math.sin(b.frame * 0.045);
      const th2 = th1 + 0.88 + 0.22 * Math.cos(b.frame * 0.055);
      const j1: Point = [base[0] + Math.cos(th1) * 68, base[1] + Math.sin(th1) * 68];
      const j2: Point = [j1[0] + Math.cos(th2) * 64, j1[1] + Math.sin(th2) * 64];
      g.line([base[0] - 28, base[1], base[0] + 28, base[1]], P.gloss, 3, a * 0.85, false, true);
      g.line([base[0], base[1], j1[0], j1[1]], P.cyan, 4.5, a, false, true, false, 8);
      g.line([j1[0], j1[1], j2[0], j2[1]], P.lightCyan, 3.8, a, false, true, false, 8);
      drawGlowDot(g, base[0], base[1], 6, P.white, {a, glow: 6});
      drawGlowDot(g, j1[0], j1[1], 6, P.cyan, {a, glow: 8});
      drawGlowDot(g, j2[0], j2[1], 7, P.gold, {a, glow: 12});
      drawRing(g, j2[0], j2[1], 14, P.gold, {st: 1.6, a: a * 0.65, glow: 6});
      safeText(g, 'Robotics · 机器人控制', cx, cy + 94, 21, 'anchor', {color: P.cyan, a, weight: 700});
    }
  }

  // 2) Logistics (1,0): Directed dispatch graph with glowing moving packages
  {
    const a = Math.max(sysBase, tLog);
    if (a > 0.01) {
      const cx = colXs[1];
      const cy = rowYs[0];
      const nodes: Point[] = [
        [cx - 86, cy],
        [cx - 12, cy - 52],
        [cx - 12, cy + 48],
        [cx + 82, cy - 4],
      ];
      const edges: readonly [number, number][] = [[0, 1], [0, 2], [1, 3], [2, 3], [1, 2]];
      for (const [u, v] of edges) {
        g.line([nodes[u][0], nodes[u][1], nodes[v][0], nodes[v][1]], P.green, 2.2, a * 0.65, true, true);
      }
      const pk = (b.frame * 0.014) % 1;
      const px = mix(nodes[0][0], nodes[1][0], pk);
      const py = mix(nodes[0][1], nodes[1][1], pk);
      const px2 = mix(nodes[1][0], nodes[3][0], pk);
      const py2 = mix(nodes[1][1], nodes[3][1], pk);
      drawGlowDot(g, px, py, 5.5, P.gold, {a, glow: 10});
      drawGlowDot(g, px2, py2, 5.5, P.gold, {a, glow: 10});
      for (const [nx, ny] of nodes) drawGlowDot(g, nx, ny, 7.5, P.green, {a, glow: 8});
      safeText(g, 'Logistics · 物流调度', cx, cy + 94, 21, 'anchor', {color: P.green, a, weight: 700});
    }
  }

  // 3) Cellular Network Routing (2,0): Hexagonal tower lattice + golden beam waves
  {
    const a = Math.max(sysBase, tTel);
    if (a > 0.01) {
      const cx = colXs[2];
      const cy = rowYs[0];
      const hexR = 56;
      const pts: Point[] = [];
      for (let i = 0; i <= 6; i++) {
        const th = (i / 6) * Math.PI * 2 + Math.PI / 6;
        pts.push([cx + Math.cos(th) * hexR, cy + Math.sin(th) * hexR]);
      }
      g.path(pts, P.gold, 2.0, a * 0.72, true, false, 6);
      for (let i = 0; i < 6; i += 2) {
        g.line([cx, cy, pts[i][0], pts[i][1]], P.gold, 2.2, a * 0.85, false, false, false, 8);
        drawGlowDot(g, pts[i][0], pts[i][1], 5.5, P.lightCyan, {a, glow: 8});
      }
      const rp = (b.frame * 0.016) % 1;
      drawRing(g, cx, cy, 10 + rp * 48, P.gold, {st: 2.0, a: a * (1 - rp) * 0.85, glow: 8});
      drawGlowDot(g, cx, cy, 7.5, P.gold, {a, glow: 12});
      safeText(g, 'Telecom · 蜂窝网络路由', cx, cy + 94, 21, 'anchor', {color: P.gold, a, weight: 700});
    }
  }

  // 4) Marketing Strategy (0,1): Multi-arm probability curves fan in P.purple
  {
    const a = Math.max(sysBase, tMkt);
    if (a > 0.01) {
      const cx = colXs[0];
      const cy = rowYs[1];
      const bars = [42, 74, 58, 92, 66];
      bars.forEach((bhVal, i) => {
        const bx = cx - 78 + i * 34;
        const pulse = 0.88 + 0.12 * Math.sin(b.frame * 0.06 + i * 1.1);
        const h = bhVal * pulse;
        g.gradRect([bx, cy + 48 - h, 22, h], i === 3 ? P.gold : P.purple, P.magenta, {
          dir: 'y',
          line: i === 3 ? P.gold : P.purple,
          st: 1.2,
          a: a * 0.88,
          glow: i === 3 ? 10 : 4,
          main: true,
        });
      });
      g.line([cx - 88, cy + 48, cx + 90, cy + 48], P.axis, 1.8, a * 0.8);
      safeText(g, 'Marketing · 营销策略', cx, cy + 94, 21, 'anchor', {color: P.purple, a, weight: 700});
    }
  }

  // 5) Factory Control (1,1): Damped feedback control waveform locking to setpoint
  {
    const a = Math.max(sysBase, tFac);
    if (a > 0.01) {
      const cx = colXs[1];
      const cy = rowYs[1];
      const x0 = cx - 88;
      const x1 = cx + 88;
      g.line([x0, cy - 8, x1, cy - 8], P.green, 1.6, a * 0.65, false, false, true);
      const wave: Point[] = [];
      for (let i = 0; i <= 48; i++) {
        const u = i / 48;
        const wx = mix(x0, x1, u);
        const damp = Math.exp(-3.2 * u);
        const wy = cy - 8 + Math.sin(u * 16 - b.frame * 0.08) * 52 * damp;
        wave.push([wx, wy]);
      }
      g.path(wave, P.orange, 3.0, a * 0.95, true, false, 10);
      drawGlowDot(g, x1, cy - 8, 6, P.green, {a, glow: 10});
      safeText(g, 'Factory · 工厂控制', cx, cy + 94, 21, 'anchor', {color: P.orange, a, weight: 700});
    }
  }

  // 6) Web Indexing (2,1): Dynamic hub-and-spoke crawler freshness graph
  {
    const a = Math.max(sysBase, tWeb);
    if (a > 0.01) {
      const cx = colXs[2];
      const cy = rowYs[1];
      const spokes = 6;
      for (let i = 0; i < spokes; i++) {
        const th = (i / spokes) * Math.PI * 2 + b.frame * 0.005;
        const r = i % 2 === 0 ? 58 : 42;
        const nx = cx + Math.cos(th) * r;
        const ny = cy + Math.sin(th) * r;
        g.line([cx, cy, nx, ny], P.lightCyan, 1.8, a * 0.65, false, true);
        drawGlowDot(g, nx, ny, 5.2, i % 2 === 0 ? P.cyan : P.lightCyan, {a, glow: 6});
      }
      drawGlowDot(g, cx, cy, 9, P.lightCyan, {a, glow: 12});
      safeText(g, 'Web Indexing · 网页索引', cx, cy + 94, 21, 'anchor', {color: P.lightCyan, a, weight: 700});
    }
  }

  bilingualAnchor(g, 'Robotics & Logistics', '真实物理与工程系统', 1390, 830, Math.max(tReal * 0.95, tRob), {
    size: 22,
    enColor: P.cyan,
    zhColor: P.white,
    weight: 700,
  });
}

// ===========================================================================
// s06 · five_pillars_unified_map (2075f) — Grand Panoramic CS229 5-Pillar Star Chart!
// ===========================================================================
function fivePillarsUnifiedMap(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.5});
  const intro = b.intro(0.55);
  const tMap = on(b, 'fivePillars', 46);
  const tP1 = on(b, 'p1Sup', 48);
  const tP2 = on(b, 'p2Theory', 56);
  const tP3 = on(b, 'p3DL', 48);
  const tP4 = on(b, 'p4Unsup', 48);
  const tP5 = on(b, 'p5RL', 48);
  const tUni = on(b, 'unify', 54);

  // Panoramic 2D Star-Chart Axes (x: 205..1735, y: 706..148)
  const axX0 = 205;
  const axX1 = 1735;
  const axY0 = 706;
  const axY1 = 152;
  const axesA = intro * Math.max(0.4, tMap);

  g.line([axX0, axY0, axX1 + 22, axY0], P.gloss, 2.2, axesA * 0.85, true, true);
  g.line([axX0, axY0, axX0, axY1 - 18], P.gloss, 2.2, axesA * 0.85, true, true);

  // Subtle horizontal & vertical coordinate guides
  g.line([axX0, 438, axX1, 438], P.axis, 1.0, axesA * 0.20, false, false, true);
  g.line([960, axY0, 960, 215], P.axis, 1.0, axesA * 0.16, false, false, true);

  // Horizontal Axis Labels: Full Labels (x, y) -> Reward R -> Unlabeled {x}
  g.tex(`\\textcolor{${P.cyan}}{(x, y)}`, 440, axY0 + 32, 24, 'formula', {a: axesA * 0.92});
  safeText(g, '全监督标签', 440, axY0 + 62, 20, 'gloss', {color: P.gloss, a: axesA * 0.82});
  g.tex(`\\textcolor{${P.orange}}{R}`, 960, axY0 + 32, 25, 'formula', {a: axesA * 0.92});
  safeText(g, '稀疏奖励信号', 960, axY0 + 62, 20, 'gloss', {color: P.gloss, a: axesA * 0.82});
  g.tex(`\\textcolor{${P.purple}}{\\{x\\}}`, 1490, axY0 + 32, 24, 'formula', {a: axesA * 0.92});
  safeText(g, '无标签纯输入', 1490, axY0 + 62, 20, 'gloss', {color: P.gloss, a: axesA * 0.82});
  // Delicate horizontal progression arrows between axis ticks
  g.line([595, axY0 + 32, 835, axY0 + 32], P.axis, 1.4, axesA * 0.5, true);
  g.line([1085, axY0 + 32, 1345, axY0 + 32], P.axis, 1.4, axesA * 0.5, true);

  // Vertical Axis Labels (left margin x = 112, clean stacked two-line labels)
  safeText(g, 'Sequential', 112, 232, 20, 'anchor', {color: P.orange, a: axesA * 0.9});
  safeText(g, '序贯决策', 112, 260, 20, 'gloss', {color: P.gloss, a: axesA * 0.85});
  safeText(g, 'Single-Step', 112, 566, 20, 'anchor', {color: P.cyan, a: axesA * 0.9});
  safeText(g, '单步预测', 112, 594, 20, 'gloss', {color: P.gloss, a: axesA * 0.85});

  // 4 Algorithmic Pillar Nodes (generous spacing, ZERO overlap!)
  const p1Pos: Point = [440, 526]; // Supervised Learning (cyan)
  const p3Pos: Point = [940, 526]; // Deep Learning (green)
  const p4Pos: Point = [1480, 526]; // Unsupervised Learning (purple)
  const p5Pos: Point = [1155, 296]; // Reinforcement Learning (orange)

  // Delicate Constellation Star-Ribbons connecting the 4 pillars (routed cleanly outside text labels!)
  if (tP3 > 0.05) {
    g.bezier([p1Pos[0] + 62, p1Pos[1]], [640, 506], [740, 506], [p3Pos[0] - 62, p3Pos[1]], P.lightCyan, {
      st: 2.0,
      a: tP3 * 0.45,
      t: tP3,
      glow: 4,
    });
  }
  if (tP4 > 0.05) {
    g.bezier([p3Pos[0] + 62, p3Pos[1]], [1160, 506], [1260, 506], [p4Pos[0] - 62, p4Pos[1]], P.purple, {
      st: 2.0,
      a: tP4 * 0.45,
      t: tP4,
      glow: 4,
    });
  }
  if (tP5 > 0.05) {
    g.bezier([p3Pos[0] + 18, p3Pos[1] - 58], [945, 365], [1005, 305], [p5Pos[0] - 66, p5Pos[1]], P.orange, {
      st: 2.0,
      a: tP5 * 0.48,
      t: tP5,
      glow: 6,
    });
    g.bezier([p4Pos[0] - 18, p4Pos[1] - 58], [1465, 365], [1365, 305], [p5Pos[0] + 66, p5Pos[1]], P.orange, {
      st: 1.8,
      a: tP5 * 0.36,
      t: tP5,
      dashed: true,
    });
  }

  // Helper to paint a luminous 3B1B Pillar Star-Node
  const drawPillarStar = (
    pos: Point,
    col: string,
    en: string,
    zh: string,
    sub: string,
    a: number,
    boost: number,
    icon: 'sup' | 'dl' | 'unsup' | 'rl',
  ) => {
    if (a <= 0.005) return;
    const [px, py] = pos;
    const r = mix(38, 52, a) + boost * 4;
    const glow = 10 + boost * 10;
    // Outer soft halo & crisp inner ring
    drawRing(g, px, py, r + 14, col, {st: 1.4, a: a * 0.34, glow: glow * 0.5});
    drawRing(g, px, py, r, col, {st: 3.0, a: a * 0.95, glow, main: true});
    g.dot(px, py, r - 2, col, a * 0.14, false, 0);

    // Authentic vector micro-icon inside the star-node
    if (icon === 'sup') {
      g.line([px - 22, py + 16, px + 24, py - 16], P.white, 2.4, a * 0.95);
      for (const [dx, dy] of [[-14, 14], [-4, 2], [8, -2], [18, -14]]) {
        g.dot(px + dx, py + dy, 3.6, P.lightCyan, a);
      }
    } else if (icon === 'dl') {
      const xs = [-18, 0, 18];
      const ys = [[-12, 12], [-18, 0, 18], [-10, 10]];
      for (let l = 0; l < 2; l++) {
        for (const yA of ys[l]) for (const yB of ys[l + 1]) {
          g.line([px + xs[l], py + yA, px + xs[l + 1], py + yB], P.green, 1.1, a * 0.55);
        }
      }
      for (let l = 0; l < 3; l++) for (const yA of ys[l]) g.dot(px + xs[l], py + yA, 3.4, P.white, a);
    } else if (icon === 'unsup') {
      drawRing(g, px - 13, py - 8, 12, P.purple, {st: 1.8, a: a * 0.85, glow: 4});
      drawRing(g, px + 14, py + 10, 12, P.pink, {st: 1.8, a: a * 0.85, glow: 4});
      for (const [dx, dy] of [[-16, -10], [-10, -5], [11, 8], [17, 13]]) g.dot(px + dx, py + dy, 2.8, P.white, a);
    } else {
      drawRing(g, px, py, 20, P.gold, {st: 2.0, a: a * 0.85, glow: 6});
      g.tex(`\\textcolor{${P.gold}}{+R}`, px, py, 21, 'formula', {a});
    }

    // Crisp floating typography cleanly below the star-node
    safeText(g, en, px, py + r + 32, 23, 'anchor', {color: col, a, weight: 700});
    safeText(g, zh, px, py + r + 60, 21, 'gloss', {color: P.white, a: a * 0.94});
    safeText(g, sub, px, py + r + 88, 18, 'source', {color: P.gloss, a: a * 0.82});
  };

  // Spotlight gentle emphasis as each pillar is narrated, uniting at `unify@1686`
  const b1 = tP1 * (1 - 0.55 * tP2) + tUni * 0.55;
  const b3 = tP3 * (1 - 0.55 * tP4) + tUni * 0.55;
  const b4 = tP4 * (1 - 0.55 * tP5) + tUni * 0.55;
  const b5 = tP5 * (1 - 0.35 * tUni) + tUni * 0.45;

  drawPillarStar(p1Pos, P.cyan, 'Supervised Learning', '监督学习', 'Regression · Classification · Kernels', tP1, b1, 'sup');
  drawPillarStar(p3Pos, P.green, 'Deep Learning', '深度学习', 'Representations · Backprop', tP3, b3, 'dl');
  drawPillarStar(p4Pos, P.purple, 'Unsupervised Learning', '无监督学习', 'Clustering · ICA · Latent', tP4, b4, 'unsup');
  drawPillarStar(p5Pos, P.orange, 'Reinforcement Learning', '强化学习', 'Reward R · MDP Control', tP5, b5, 'rl');

  // Pillar 2: Learning Theory & Strategy — Overarching Golden Celestial Arch spanning across ALL pillars!
  if (tP2 > 0.005) {
    const archGlow = 12 + (tP2 * (1 - 0.45 * tP3) + tUni * 0.5) * 10;
    g.bezier([315, 445], [520, 105], [1400, 105], [1605, 445], P.gold, {
      st: 4.0,
      a: tP2 * 0.94,
      t: tP2,
      glow: archGlow,
      main: true,
    });
    g.bezier([345, 455], [545, 138], [1375, 138], [1575, 455], P.gold, {
      st: 1.5,
      a: tP2 * 0.42,
      t: tP2,
      dashed: true,
    });
    // Crown jewel node at apex (960, 186)
    drawGlowDot(g, 960, 188, 10, P.gold, {a: tP2, glow: 16, main: true});
    bilingualAnchor(g, 'Learning Theory & Strategy', '学习理论与工程策略', 960, 118, tP2, {
      size: 26,
      enColor: P.gold,
      zhColor: P.white,
      weight: 700,
    });
  }

  // Bottom panoramic title anchor (y = 850, completely clear of y = 890!)
  bilingualAnchor(g, 'Stanford CS229 · Five Pillars', '10 周全季知识地图', 960, 846, intro * Math.max(0.55, tMap), {
    size: 22,
    enColor: P.lightCyan,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s07 · etp_returns_to_five_pillars (1730f) — Grand (E, T, P) Return Echo!
// ===========================================================================
function etpReturnsToFivePillars(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.5});
  const intro = b.intro(0.5);
  const tETP = on(b, 'etp', 48);
  const tOne = on(b, 'oneThread', 44);
  const tSup = on(b, 'supData', 48);
  const tUnsup = on(b, 'unsupData', 48);
  const tRL = on(b, 'rlData', 48);
  const tHalo = on(b, 'theoryRing', 64);

  const cx = 960;
  const cy = 452;

  // --- Outer Protective Golden Generalization Halo (`theoryRing@1398`) ---
  if (tHalo > 0.005) {
    const rx = 825;
    const ry = 352;
    const pts: Point[] = [];
    const segs = 96;
    const endSeg = segs * tHalo;
    for (let i = 0; i <= segs; i++) {
      const f = Math.min(i, endSeg) / segs;
      const th = -Math.PI * 0.5 + f * Math.PI * 2;
      pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
      if (i >= endSeg) break;
    }
    if (pts.length >= 2) {
      g.path(pts, P.gold, 3.2, tHalo * 0.88, true, false, 14);
    }
    // Crown generalization symbol L(\theta) at top center (960, 74)
    g.tex(`\\textcolor{${P.gold}}{L(\\theta)}`, cx, 74, 34, 'formula', {a: tHalo, glow: 12});
    safeText(g, '学习理论与泛化守护 · Generalization', cx, 142, 22, 'anchor', {
      color: P.gold,
      a: tHalo * 0.94,
      weight: 700,
    });
  }

  // --- Center Luminous Golden (E, T, P) Core Triangle ---
  const triR = 136;
  const vE: Point = [cx, cy - triR + 8]; // top
  const vT: Point = [cx - triR * 0.92, cy + triR * 0.56]; // bottom-left
  const vP: Point = [cx + triR * 0.92, cy + triR * 0.56]; // bottom-right

  const triA = intro * Math.max(0.45, tETP);
  g.poly([vE, vT, vP], {
    fill: P.gold,
    line: P.gold,
    st: 2.8,
    a: triA * 0.92,
    fillAlpha: 0.10,
    glow: 12,
    main: true,
  });
  // Cyclic luminous flow arcs around (E -> T -> P -> E)
  g.bezier([vE[0] - 18, vE[1] + 22], [cx - 95, cy - 20], [vT[0] - 8, vT[1] - 40], [vT[0] + 10, vT[1] - 18], P.gold, {
    st: 2.4,
    a: triA * 0.85,
    t: Math.max(0.2, tETP),
    arrow: true,
    glow: 8,
  });
  g.bezier([vT[0] + 28, vT[1] + 4], [cx - 35, vT[1] + 28], [cx + 35, vP[1] + 28], [vP[0] - 28, vP[1] + 4], P.gold, {
    st: 2.4,
    a: triA * 0.85,
    t: Math.max(0.2, tETP),
    arrow: true,
    glow: 8,
  });
  g.bezier([vP[0] - 10, vP[1] - 18], [cx + 95, cy - 20], [vE[0] + 26, vE[1] + 34], [vE[0] + 18, vE[1] + 22], P.gold, {
    st: 2.4,
    a: triA * 0.85,
    t: Math.max(0.2, tETP),
    arrow: true,
    glow: 8,
  });

  // Three crisp vertex medallions E, T, P
  const verts: readonly [Point, string, string][] = [
    [vE, 'E', '经验'],
    [vT, 'T', '任务'],
    [vP, 'P', '性能'],
  ];
  for (const [vp, sym, zh] of verts) {
    g.dot(vp[0], vp[1], 24, P.bg, triA, false, 0);
    drawRing(g, vp[0], vp[1], 24, P.gold, {st: 2.8, a: triA, glow: 10});
    g.tex(`\\textcolor{${P.gold}}{${sym}}`, vp[0], vp[1], 27, 'formula', {a: triA, glow: 6});
    const ly = sym === 'E' ? vp[1] - 42 : vp[1] + 44;
    safeText(g, zh, vp[0], ly, 20, 'gloss', {color: P.gloss, a: triA * 0.9});
  }
  // Centered unified tuple (E, T, P)
  g.tex(
    `(\\textcolor{${P.gold}}{E},\\; \\textcolor{${P.lightCyan}}{T},\\; \\textcolor{${P.green}}{P})`,
    cx,
    cy + 14,
    30,
    'formula',
    {a: Math.max(triA * 0.7, tOne), glow: 8},
  );

  // --- Three Flowing Color-Coded Silk Ribbons to Paradigm Satellites (comfortably inside outer halo!) ---
  const satSup: Point = [510, 294];
  const satUnsup: Point = [510, 610];
  const satRL: Point = [1465, 452];

  const drawSatellite = (
    pos: Point,
    from: Point,
    c1: Point,
    c2: Point,
    col: string,
    en: string,
    zh: string,
    texExp: string,
    a: number,
    spot: number,
  ) => {
    const restA = intro * 0.28;
    const nodeA = Math.max(restA, a * mix(0.45, 1.0, spot));
    if (nodeA <= 0.005) return;
    if (a > 0.005) {
      g.bezier(from, c1, c2, [pos[0] + (pos[0] < cx ? 132 : -132), pos[1]], col, {
        st: mix(2.4, 3.6, spot),
        a: a * mix(0.45, 0.92, spot),
        t: a,
        arrow: true,
        glow: 10 * spot,
        main: true,
      });
    }
    drawRing(g, pos[0], pos[1], 24, col, {st: 2.6, a: nodeA, glow: 10 * spot, main: true});
    drawGlowDot(g, pos[0], pos[1], 7.5, col, {a: nodeA, glow: 10 * Math.max(0.3, spot)});
    safeText(g, `${en} · ${zh}`, pos[0], pos[1] - 54, 22, 'anchor', {color: col, a: nodeA, weight: 700});
    if (a > 0.005) {
      g.tex(texExp, pos[0], pos[1] + 54, 27, 'formula', {a: a * mix(0.55, 1, spot), glow: 6 * spot});
    }
  };

  const spSup = tSup * (1 - 0.5 * tUnsup) + tHalo * 0.5;
  const spUnsup = tUnsup * (1 - 0.5 * tRL) + tHalo * 0.5;
  const spRL = tRL * (1 - 0.35 * tHalo) + tHalo * 0.35;

  drawSatellite(
    satSup,
    [vE[0] - 28, vE[1] + 6],
    [760, 295],
    [680, 295],
    P.cyan,
    'Supervised',
    '监督学习',
    {latex: `E = \\{(\\textcolor{${P.cyan}}{x^{(i)}},\\, \\textcolor{${P.green}}{y^{(i)}})\\}`}.latex,
    tSup,
    spSup,
  );
  drawSatellite(
    satUnsup,
    [vT[0] - 28, vT[1] + 8],
    [740, 590],
    [675, 590],
    P.purple,
    'Unsupervised',
    '无监督学习',
    {latex: `E = \\{\\textcolor{${P.purple}}{x^{(i)}}\\}`}.latex,
    tUnsup,
    spUnsup,
  );
  drawSatellite(
    satRL,
    [vP[0] + 28, cy],
    [1195, cy],
    [1275, cy],
    P.orange,
    'Reinforcement',
    '强化学习',
    {latex: `E = \\{(\\textcolor{${P.cyan}}{s_t},\\, \\textcolor{${P.orange}}{a_t},\\, \\textcolor{${P.green}}{r_t})\\}`}.latex,
    tRL,
    spRL,
  );

  bilingualAnchor(g, 'One Framework', '同一条数学主线 · 走向未知世界', cx, 842, intro * Math.max(0.5, tOne), {
    size: 23,
    enColor: P.gold,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s08 · bridge_to_linear_regression (1589f + 90f closing hold)
// Poetic Final Image: Portland 47 Houses -> Luminous Rotating 3D Quadratic Cost Bowl J(\theta)!
// ZERO "Next Episode" / "Lecture 2" / "Act 5" signposts!
// ===========================================================================
const BRIDGE_AX = createAxes2D({
  x0: 135,
  y0: 715,
  x1: 745,
  y1: 270,
  xRange: [500, 3500],
  yRange: [100, 620],
});

function bridgeToLinearRegression(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.5});
  const intro = b.intro(0.55);
  const tPort = on(b, 'portland47', 48);
  const wHyp = on(b, 'linearHyp', 44);
  const tHyp = on(b, 'linearHyp', 48);
  const wCost = on(b, 'costJ', 48);
  const tCost = on(b, 'costJ', 56);
  const tGD = on(b, 'gradDesc', 66);
  const tBowl = on(b, 'convexBowl', 64);
  const tWel = on(b, 'welcome', 48);

  // --- TOP-CENTER UNIFIED MASTER EQUATION (strictly mutually exclusive phaseSwap: h_\theta -> J(\theta)!) ---
  const [hypOut, costIn] = phaseSwap(tCost);
  if (wHyp > 0.005 && hypOut > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{h_\\theta(x)} = \\textcolor{${P.gold}}{\\theta_0} + \\textcolor{${P.gold}}{\\theta_1} x_1 + \\textcolor{${P.gold}}{\\theta_2} x_2 = \\textcolor{${P.gold}}{\\theta}^T \\textcolor{${P.cyan}}{x}`, 960, 118, 38, 'formula', {
      a: clamp(wHyp * 1.6) * hypOut,
      write: wHyp,
      glow: 10,
    });
  }
  if (wCost > 0.005 && costIn > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{J(\\theta)} = \\frac{1}{2}\\sum_{i=1}^{n}\\bigl(\\textcolor{${P.cyan}}{h_\\theta(x^{(i)})} - \\textcolor{${P.green}}{y^{(i)}}\\bigr)^2`, 960, 118, 40, 'formula', {
      a: clamp(wCost * 1.6) * costIn,
      write: wCost,
      glow: 12,
    });
  }

  // --- LEFT STAGE: Authentic Portland 47 Houses + Linear Fit + Squared Residual Bars ---
  const leftDim = mix(1, 0.48, tBowl);
  const la = intro * leftDim;
  drawAxes2D(g, BRIDGE_AX, {
    a: la * Math.max(0.35, tPort),
    xTicks: [1000, 2000, 3000],
    yTicks: [200, 400, 600],
    xFmt: v => String(v),
    yFmt: v => `$${v}k`,
    gridAlpha: 0.11,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{x}`, BRIDGE_AX.x1 + 32, BRIDGE_AX.y0, 28, 'formula', {
    a: la * Math.max(0.35, tPort),
    align: 'left',
  });
  g.tex(`\\textcolor{${P.green}}{y}`, BRIDGE_AX.x0, BRIDGE_AX.y1 - 34, 28, 'formula', {
    a: la * Math.max(0.35, tPort),
  });

  // 47 Portland houses blooming cleanly
  PORTLAND_47.forEach(([area, price, landmark], idx) => {
    const appear = ease((Math.max(0.25, tPort) - (idx / PORTLAND_47.length) * 0.45) / 0.45);
    if (appear <= 0.005) return;
    const sx = BRIDGE_AX.px(area);
    const sy = BRIDGE_AX.py(price);
    // Vertical residual error stems once cost function J(\theta) arrives
    if (tCost > 0.05 && (landmark || idx % 4 === 0)) {
      const yHatPx = BRIDGE_AX.py(housingLinear(area));
      g.line([sx, sy, sx, yHatPx], P.coral, 1.8, la * tCost * 0.72, false, false, false, 4);
    }
    drawGlowDot(g, sx, sy, landmark ? 5.6 : 4.2, landmark ? P.lightCyan : P.cyan, {
      a: la * appear * (landmark ? 0.95 : 0.78),
      glow: landmark ? 8 : 4,
    });
  });

  // Sweeping linear hypothesis line h_\theta(x)
  if (tHyp > 0.005) {
    drawCurve2D(g, BRIDGE_AX, housingLinear, {
      color: P.gold,
      st: 3.6,
      a: la * tHyp,
      t: tHyp,
      glow: 12,
      xMin: 650,
      xMax: 3400,
      main: true,
    });
  }
  safeText(g, 'Portland · 47 套房屋数据', (BRIDGE_AX.x0 + BRIDGE_AX.x1) * 0.5, BRIDGE_AX.y0 + 56, 21, 'gloss', {
    color: P.gloss,
    a: la * Math.max(0.35, tPort) * 0.9,
  });

  // --- Subtle Bridge Ribbon from 2D Residuals -> 3D Cost Surface ---
  if (tCost > 0.05) {
    g.bezier([768, 495], [835, 495], [860, 495], [918, 495], P.gold, {
      st: 2.6,
      a: tCost * 0.65 * (1 - 0.35 * tWel),
      t: tCost,
      arrow: true,
      glow: 10,
    });
  }

  // --- RIGHT/CENTER STAGE: Towering Luminous Rotating 3D Quadratic Cost Bowl J(\theta_0, \theta_1)! ---
  const bowlA = Math.max(intro * 0.32, tCost * 0.85, tBowl);
  // Smooth continuous planetarium orbit (also breathes gently during final 90f hold since story freezes at frames-1)
  const yaw = -0.62 + (b.frame / 1589) * 0.92;
  const pitch = mix(0.46, 0.38, tBowl);
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 5.5,
    cx: 1365,
    cy: 455,
    scale: 820,
    target: [0, 0, 0.72],
    lightDir: [0.46, -0.54, 0.72],
  });

  // Parameter floor grid (\theta_0, \theta_1) at z = 0
  drawGrid3D(g, cam, {
    xRange: [-1.55, 1.55],
    yRange: [-1.55, 1.55],
    z: 0,
    stepX: 0.62,
    stepY: 0.62,
    color: P.blue,
    borderColor: P.cyan,
    a: bowlA * 0.28,
    borderAlpha: bowlA * 0.72,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.55, 1.55],
    yRange: [-1.55, 1.55],
    zRange: [0, 1.85],
    origin: [-1.55, -1.55, 0],
    ticks: 4,
    color: P.gloss,
    a: bowlA * 0.75,
    main: true,
  });

  // Elliptical golden iso-cost contour rings projected on the z = 0 parameter plane!
  for (const rad of [0.45, 0.85, 1.25]) {
    const ring: Vec3[] = [];
    for (let i = 0; i <= 48; i++) {
      const th = (i / 48) * Math.PI * 2;
      ring.push([Math.cos(th) * rad, Math.sin(th) * rad * 1.15 - 0.16 * Math.cos(th) * rad, 0.01]);
    }
    drawCurve3D(g, cam, ring, P.gold, {st: 1.5, a: bowlA * 0.38, dashed: true});
  }

  // Painter-sorted Translucent 3D Quadratic Cost Bowl J(\theta_0, \theta_1)
  const liftScale = mix(0.28, 1.0, Math.max(tCost * 0.7, tBowl));
  const surfaces: Surface3DSpec[] = [
    {
      fn: (u, v): Vec3 => [u, v, liftScale * costBowlZ(u, v)],
      uRange: [-1.42, 1.42],
      vRange: [-1.42, 1.42],
      opts: {
        nu: 18,
        nv: 18,
        color: P.cyan,
        color2: P.purple,
        wireColor: P.lightCyan,
        wireSt: 0.68,
        a: bowlA * 0.42,
        shadeStrength: 0.54,
        zClip: [0, 1.92],
        yMaxScreen: 830,
        opacityFn: (u, v, _z, shade) => {
          const r = Math.hypot(u, v);
          if (r > 1.46) return 0;
          const rimFade = 1 - ease((r - 1.26) / 0.20);
          return bowlA * 0.42 * shade * rimFade;
        },
        main: true,
      },
    },
  ];
  drawSurfaces3D(g, cam, surfaces);

  // Global minimum star \theta^* at bottom of the bowl (0, 0, zMin)
  const minPt3: Vec3 = [0, 0, liftScale * costBowlZ(0, 0) + 0.02];
  const minPr = cam.project(minPt3);
  if (minPr.visible && minPr.y <= 820) {
    drawRing(g, minPr.x, minPr.y, 13, P.green, {st: 2.4, a: bowlA * 0.9, glow: 10});
    drawGlowDot(g, minPr.x, minPr.y, 5.5, P.green, {a: bowlA, glow: 12});
    if (tGD > 0.2) {
      g.tex(`\\textcolor{${P.green}}{\\theta^*}`, minPr.x, minPr.y + 34, 26, 'formula', {
        a: ease((tGD - 0.2) / 0.5),
        glow: 8,
      });
    }
  }

  // Luminous Golden Gradient-Descent Trail & Poised Particle resting on the bowl wall ready to descend!
  if (tGD > 0.01) {
    const uRoll = clamp(0.12 + 0.44 * ease((b.frame - 828) / 560));
    const gdTrail: Vec3[] = [];
    for (let i = 0; i <= 48; i++) {
      const p = gradientDescentPt((i / 48) * uRoll);
      gdTrail.push([p[0], p[1], liftScale * p[2]]);
    }
    drawCurve3D(g, cam, gdTrail, P.gold, {st: 3.8, a: tGD * 0.96, glow: 14, main: true});

    const curRaw = gradientDescentPt(uRoll);
    const curPr = cam.project([curRaw[0], curRaw[1], liftScale * curRaw[2]]);
    if (curPr.visible && curPr.y <= 820) {
      drawRing(g, curPr.x, curPr.y, 14, P.gold, {st: 2.4, a: tGD * 0.85, glow: 12});
      drawGlowDot(g, curPr.x, curPr.y, 7.5, P.white, {a: tGD, glow: 16, main: true});
    }
  }

  // Axis symbol labels in 3D space (\theta_0, \theta_1, J(\theta))
  const th0Tip = cam.project([1.72, -1.55, 0]);
  const th1Tip = cam.project([-1.68, 1.85, 0]);
  const zTip = cam.project([-1.55, -1.55, 1.98]);
  if (th0Tip.visible && th0Tip.y <= 810 && th0Tip.x <= 1850) {
    g.tex(`\\textcolor{${P.lightCyan}}{\\theta_0}`, th0Tip.x, th0Tip.y, 24, 'formula', {a: bowlA * 0.88});
  }
  if (th1Tip.visible && th1Tip.y <= 810 && th1Tip.x >= 780) {
    g.tex(`\\textcolor{${P.lightCyan}}{\\theta_1}`, th1Tip.x - 16, th1Tip.y, 24, 'formula', {
      a: bowlA * 0.88,
      align: 'right',
    });
  }
  if (zTip.visible && zTip.y >= 170) {
    g.tex(`\\textcolor{${P.gold}}{J(\\theta)}`, zTip.x, zTip.y - 16, 26, 'formula', {a: bowlA * 0.92, glow: 8});
  }

  // --- Poetic Closing Anchor (ZERO "Next Episode" / "Lecture 2" / "Act 5" signposts!) ---
  const [costLblOut, welIn] = phaseSwap(tWel);
  if (tCost * costLblOut > 0.01) {
    bilingualAnchor(g, 'Least Squares', '最小二乘 · 凸优化几何', 960, 834, tCost * costLblOut, {
      size: 23,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }
  if (welIn > 0.005) {
    bilingualAnchor(g, 'Stanford CS229', '欢迎来到机器学习 · 数学旅程启程', 960, 834, welIn, {
      size: 26,
      enColor: P.gold,
      zhColor: P.white,
      weight: 700,
    });
  }
}

const scenes: Record<string, Draw> = {
  autonomous_helicopter_keys: autonomousHelicopterKeys,
  why_no_step_supervision: whyNoStepSupervision,
  good_dog_reward_signal: goodDogRewardSignal,
  mdp_formalism_and_robot_dog: mdpFormalismAndRobotDog,
  games_to_robotics_logistics: gamesToRoboticsLogistics,
  five_pillars_unified_map: fivePillarsUnifiedMap,
  etp_returns_to_five_pillars: etpReturnsToFivePillars,
  bridge_to_linear_regression: bridgeToLinearRegression,
};

export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
