// Stanford CS229 L01 · Act 5 (Reinforcement Learning, 5-Pillar Synthesis & Bridge to Linear Regression).
// TRUE 3Blue1Brown v4 Pure-English Gold Standard:
//   1) ZERO Chinese characters on canvas ([V4-NO-ON-SCREEN-CJK] = 0).
//   2) ZERO jitter: 0 idle camera breathing, 0 sine wobble on 2D text/axes/cameras ([V4-BREATHE-JITTER] = 0).
//   3) TRUE 3B1B ultra-minimal text: 0 PPT headers, 0 bottom banners, 0 prose sentences ([V4-TEXT-CLUTTER] = 0).
//   4) Museum-grade 300gsm archival cotton paper + watercolor wash + fountain-pen ink plate on s04!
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
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCross,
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

  // Landing skids & vertical struts (below fuselage along -up)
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

  // Fuselage aerodynamic pod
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
  seg([0.82, 0, -0.02], [0.46, 0, 0.22], P.white, 2.2, a * 0.85, glow * 0.5, false);

  // Rotor mast + translucent spinning main rotor disc + 2 glowing blades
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

/** Draws a dashed hollow circle cleanly as dashed short arcs. */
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
// s01 · autonomous_helicopter_keys (2354f) — 3D Inverted Loop Showpiece
// ===========================================================================
function autonomousHelicopterKeys(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const tKeys = on(b, 'heliKeys', 48);
  const wProg = on(b, 'program', 48);
  const tLoop = on(b, 'stuntLoop', 56);
  const tInv = on(b, 'inverted', 48);
  const tCam = on(b, 'cameraMan', 44);

  // Smooth continuous flight parameter u synced to English Orus narration (2354f):
  //   0..534f: hover entry (u -> 0.14)
  //   534..1530f: climbs to exact inverted apex at inverted@1530 (u -> 0.50)
  //   1530..2160f: completes vertical loop & level recovery glide (u -> 0.90)
  const uEntry = 0.14 * ease(b.frame / 534);
  const uClimb = 0.36 * ease((b.frame - 534) / 996);
  const uLoopFinish = 0.40 * ease((b.frame - 1530) / 630);
  const uCur = clamp(uEntry + uClimb + uLoopFinish);

  // Smooth one-way orbital 3D sky camera (ZERO sine wobble, settles before stableFrame=2067!)
  const yaw = mix(-0.56, -0.18, ease(clamp(b.frame / 2000)));
  const pitch = mix(0.28, 0.21, tLoop);
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 6.3,
    cx: 960,
    cy: 418,
    scale: 880,
    target: [0, 0, 0.42],
  });

  // Minimalist 3D horizon ground plane (z = -0.95)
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

  // Faint dashed preview of full aerobatic corridor once soaring begins
  if (tLoop > 0.01) {
    const fullLoop = sampleHeliLoop(100, 1);
    drawCurve3D(g, cam, fullLoop, P.blue, {st: 1.6, a: tLoop * 0.36, dashed: true, main: true});
  }

  // Luminous cyan flight ribbon traced up to uCur
  const trail = sampleHeliLoop(96, Math.max(0.02, uCur));
  drawCurve3D(g, cam, trail, P.cyan, {st: 4.4, a: intro * 0.94, glow: 14, main: true});
  drawCurve3D(g, cam, trail, P.white, {st: 1.6, a: intro * 0.65, glow: 4});

  // Altitude shadow projection on z = -0.95 ground plane
  const groundTrail: Vec3[] = trail.map(([x, y]) => [x, y, -0.94]);
  drawCurve3D(g, cam, groundTrail, P.blue, {st: 1.6, a: intro * 0.42, dashed: true});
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

  // Stanford Autonomous Helicopter flying smoothly along the 3D trajectory
  const hf = heliLoopFrame(uCur);
  drawHelicopter3D(g, cam, hf, b.frame * 0.52, {
    scale: 0.52,
    a: intro,
    bodyColor: P.lightCyan,
    accentColor: P.cyan,
    rotorColor: P.white,
    glow: 12,
  });

  // Inverted apex luminous ring + 2-word label pinned beside apex
  if (tInv > 0.01) {
    const apexPr = cam.project(heliLoopPos(0.50));
    if (apexPr.visible && apexPr.y >= 115 && apexPr.y <= 780) {
      drawRing(g, apexPr.x, apexPr.y, mix(26, 44, tInv), P.gold, {
        st: 2.2,
        a: tInv * 0.78 * (1 - 0.30 * tCam),
        glow: 12,
      });
      safeText(g, 'Inverted Flight', apexPr.x - 62, Math.max(120, apexPr.y - 26), 23, 'anchor', {
        color: P.gold,
        a: tInv * 0.95,
        align: 'right',
        weight: 700,
      });
    }
  }

  // 6-DOF control state vector floating cleanly on upper-right velvet sky
  if (wProg > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{s_t} = (x, y, z, \\textcolor{${P.gold}}{\\phi, \\theta, \\psi})`, 1540, 152, 34, 'formula', {
      a: clamp(wProg * 1.5),
      write: wProg,
      glow: 8,
    });
    safeText(g, '6-DOF State', 1540, 206, 21, 'gloss', {
      color: P.gloss,
      a: wProg * 0.86,
    });
  }

  // Quiet bottom-right provenance label
  if (tKeys > 0.01) {
    safeText(g, 'Stanford Autonomous Helicopter', 1848, 842, 20, 'source', {
      color: P.gloss,
      a: tKeys * 0.78,
      align: 'right',
    });
  }
}

// ===========================================================================
// s02 · why_no_step_supervision (2791f + 180f Q#2 hold)
// CRITICAL: Keep (960, 831) r ~ 65px 100% spotless for 180f #FFD43B countdown ring!
// ===========================================================================
function whyNoStepSupervision(g: Stage, b: Clock) {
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

  const leftDim = mix(1, 0.44, tNoLbl);

  // --- Upper-Center: 3D Helicopter Frozen in Critical High-Bank Roll (LOCKED 3D camera!) ---
  const cam = makeCam3D({
    yaw: -0.44,
    pitch: 0.24,
    dist: 4.45,
    cx: 895,
    cy: 266,
    scale: 660,
    target: [0, 0, 0.15],
  });
  const critFrame = heliLoopFrame(0.46);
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
    yMax: 465,
  });

  // Flowing nonlinear aerodynamic vortex streamlines around the helicopter
  if (tNonlin > 0.01) {
    const [aCalm, aAlert] = crossfade(tNonlin * 0.85);
    for (let k = -1; k <= 1; k++) {
      const cy = 266 + k * 56;
      const sway = Math.sin(b.frame * 0.075 + k * 1.4) * 20;
      const p0: Point = [655, cy + sway * 0.4];
      const c1: Point = [760, cy - 36 + sway];
      const c2: Point = [1010, cy + 36 - sway];
      const p1: Point = [1135, cy - sway * 0.4];
      if (aCalm > 0.01) {
        g.bezier(p0, c1, c2, p1, P.cyan, {st: 2.0, a: tNonlin * aCalm * 0.48, dashed: true});
      }
      if (aAlert > 0.01) {
        g.bezier(p0, c1, c2, p1, P.coral, {st: 2.2, a: tNonlin * aAlert * 0.56, dashed: true, glow: 6});
      }
    }
    safeText(g, 'Nonlinear Dynamics', 895, 424, 21, 'gloss', {
      color: P.coral,
      a: tNonlin * 0.90,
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
    {cx: 1385, cy: 258, sx: s1x, sy: s1y, title: 'Stick 1', sub: 'Pitch · Roll', col: P.cyan},
    {cx: 1685, cy: 258, sx: s2x, sy: s2y, title: 'Stick 2', sub: 'Thrust · Yaw', col: P.gold},
  ];
  const gHalf = 86;
  if (tSticks > 0.005) {
    for (const gm of gimbals) {
      const gx = gm.cx - gHalf;
      const gy = gm.cy - gHalf;
      g.rect([gx, gy, gHalf * 2, gHalf * 2], gm.col, 2.2, tSticks * 0.86, true, false, 6);
      g.line([gx + 12, gm.cy, gx + gHalf * 2 - 12, gm.cy], P.axis, 1.4, tSticks * 0.55, false, false, true);
      g.line([gm.cx, gy + 12, gm.cx, gy + gHalf * 2 - 12], P.axis, 1.4, tSticks * 0.55, false, false, true);
      drawRing(g, gm.cx, gm.cy, 38, P.axis, {st: 1.2, a: tSticks * 0.45, glow: 0});

      const hist: Point[] = [];
      for (let h = 28; h >= 0; h -= 2) {
        const [hx, hy] = gm.title === 'Stick 1' ? stick1XY(b.frame - h) : stick2XY(b.frame - h);
        hist.push([gm.cx + hx * (gHalf - 16), gm.cy - hy * (gHalf - 16)]);
      }
      g.path(hist, gm.col, 2.2, tSticks * 0.55, false, false, 6);

      const px = gm.cx + gm.sx * (gHalf - 16);
      const py = gm.cy - gm.sy * (gHalf - 16);
      g.line([gm.cx, gm.cy, px, py], gm.col, 2.8, tSticks * 0.92, false, false, false, 6);
      drawGlowDot(g, px, py, 9.5, gm.col, {a: tSticks, glow: 12, main: true});

      safeText(g, gm.title, gm.cx, gy - 26, 23, 'anchor', {color: gm.col, a: tSticks, weight: 700});
      safeText(g, gm.sub, gm.cx, gy + gHalf * 2 + 30, 20, 'gloss', {color: P.gloss, a: tSticks * 0.9});
    }
  }

  // --- Upper-Left: Supervised Learning Reference Column (crisp mini-glyphs + formulas + 1-word labels) ---
  if (tSup > 0.005) {
    safeText(g, 'Supervised Labels', 330, 128, 22, 'anchor', {
      color: P.green,
      a: tSup * leftDim * 0.95,
      weight: 700,
    });
    const rows: readonly {
      y: number;
      a: number;
      lbl: string;
      tex: string;
      kind: 'house' | 'cancer' | 'alvinn';
    }[] = [
      {y: 205, a: tHouse, lbl: 'Housing', tex: `(\\textcolor{${P.cyan}}{x},\\, \\textcolor{${P.green}}{y})`, kind: 'house'},
      {y: 300, a: tCancer, lbl: 'Tumors', tex: `\\textcolor{${P.green}}{y} \\in \\{0, 1\\}`, kind: 'cancer'},
      {y: 395, a: tAlvinn, lbl: 'ALVINN', tex: `(\\text{img},\\, \\textcolor{${P.green}}{\\alpha})`, kind: 'alvinn'},
    ];
    for (const r of rows) {
      const ra = r.a * leftDim;
      if (ra <= 0.005) continue;
      g.line([100, r.y + 42, 565, r.y + 42], P.axis, 1, ra * 0.25);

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
        drawRing(g, 155, r.y, 20, P.lightCyan, {st: 2.2, a: ra, glow: 4});
        g.line([155, r.y, 141, r.y - 13], P.gold, 2.4, ra * 0.95);
        g.line([155, r.y, 171, r.y + 7], P.lightCyan, 1.8, ra * 0.8);
        g.line([155, r.y, 139, r.y + 7], P.lightCyan, 1.8, ra * 0.8);
      }

      g.tex(r.tex, 294, r.y, 26, 'formula', {a: ra});
      safeText(g, r.lbl, 408, r.y, 22, 'gloss', {color: P.gloss, a: ra * 0.92, align: 'left'});
      drawGlowDot(g, 550, r.y, 6, P.green, {a: ra, glow: 8});
    }
  }

  // --- Lower Stage: High-Density Millisecond Timeline (y = 496..676) ---
  const tlA = Math.max(tSticks * 0.55, tNoLbl);
  if (tlA > 0.005) {
    const xStart = 145;
    const xEnd = 1755;
    const railY = 636;
    const slotY = 566;

    safeText(g, 'No Step Labels', 960, 498, 25, 'anchor', {
      color: P.gold,
      a: tNoLbl * 0.96,
      weight: 700,
    });

    g.line([xStart, railY, xEnd + 20, railY], P.gloss, 2.4, tlA * 0.9, true, true);
    safeText(g, 't (ms)', xEnd + 42, railY, 21, 'number', {color: P.gloss, a: tlA * 0.9, align: 'left'});

    const nTicks = 9;
    const [slotCalm, slotAlert] = crossfade(tMissY);
    for (let i = 0; i < nTicks; i++) {
      const tx = mix(xStart + 45, xEnd - 45, i / (nTicks - 1));
      g.line([tx, railY - 8, tx, railY + 8], P.gloss, 2.0, tlA * 0.9);
      g.line([tx, slotY + 26, tx, railY - 12], P.axis, 1.4, tlA * 0.45, false, false, true);
      safeText(g, `${i} ms`, tx, railY + 30, 20, 'number', {color: P.gloss, a: tlA * 0.9});

      const ringR = 23;
      if (slotCalm > 0.01) {
        drawDashedRing(g, tx, slotY, ringR, P.gold, {st: 2.2, a: tlA * slotCalm * 0.88, glow: 8});
      }
      if (slotAlert > 0.01) {
        drawDashedRing(g, tx, slotY, ringR, P.coral, {st: 2.6, a: tlA * slotAlert * 0.96, glow: 10});
      }
      g.tex(`\\textcolor{${P.gold}}{y_{${i}}}`, tx, slotY, 22, 'formula', {
        a: tlA * mix(0.84, 0.96, tMissY),
      });
    }
  }

  // --- Crisp Question Prompt at y = 738 (>= 42px pure black velvet above (960, 831) r=34 countdown ring!) ---
  if (tQ > 0.005) {
    safeText(g, 'How can it learn without step labels?', 960, 738, 29, 'question', {
      color: P.gold,
      a: tQ,
      weight: 700,
    });
  }
}

// ===========================================================================
// s03 · good_dog_reward_signal (2683f) — Geometric Dog -> 3D +R / -R Helicopter Beacons
// ===========================================================================
function drawGeometricDog(
  g: Stage,
  x: number,
  y: number,
  phase: number,
  mood: number,
  a: number,
  col: string,
  glow = 8,
): void {
  if (a <= 0.005) return;
  const torso: Point[] = [
    [x - 42, y - 6],
    [x + 28, y - 14],
    [x + 36, y + 6],
    [x - 34, y + 10],
  ];
  g.poly(torso, {fill: col, line: col, st: 2.4, a: a * 0.92, fillAlpha: 0.22, glow, main: true});
  const headY = y - 28 - mood * 6;
  const head: Point[] = [
    [x + 22, y - 10],
    [x + 42, headY - 8],
    [x + 68, headY + 2],
    [x + 56, headY + 14],
    [x + 34, y + 2],
  ];
  g.poly(head, {fill: col, line: P.white, st: 2.2, a: a * 0.95, fillAlpha: 0.28, glow: glow * 0.7, main: false});
  g.line([x + 42, headY - 7, x + 36, headY - 22 - mood * 6], col, 2.8, a, false, false, false, glow * 0.5);
  const wag = Math.sin(phase * 3.6) * (mood >= 0 ? 14 : 3);
  g.line([x - 40, y - 4, x - 64, y - 24 - mood * 8 + wag], col, 2.8, a * 0.95, false, false, false, glow * 0.5);
  const legOffsets = [-28, -16, 16, 26];
  legOffsets.forEach((lx, idx) => {
    const swing = Math.sin(phase + idx * Math.PI * 0.5) * 10;
    g.line([x + lx, y + 8, x + lx + swing * 0.5, y + 24], col, 2.4, a * 0.9);
    g.line([x + lx + swing * 0.5, y + 24, x + lx + swing, y + 40], col, 2.4, a * 0.9);
  });
}

function goodDogRewardSignal(g: Stage, b: Clock) {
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

  const leftFocus = mix(1, 0.44, tRL);

  // --- LEFT STAGE: Minimalist Geometric Dog Exploration & +R / -R Convergence ---
  if (intro > 0.01) {
    const la = intro * leftFocus;
    const xStart = mix(260, 102, tRL);
    const xEnd = mix(1660, 745, tRL);
    const yMid = 458;

    // Ground horizon line
    g.line([xStart - 20, yMid + 225, xEnd + 20, yMid + 225], P.axis, 1.8, la * 0.52, false, true);

    // Upper optimal emerald path (Good Dog)
    const pGood0: Point = [xStart, yMid + 35];
    const pGoodC1: Point = [mix(xStart, xEnd, 0.34), yMid - 185];
    const pGoodC2: Point = [mix(xStart, xEnd, 0.68), yMid - 175];
    const pGood1: Point = [xEnd, yMid - 108];
    g.bezier(pGood0, pGoodC1, pGoodC2, pGood1, P.green, {
      st: mix(2.4, 4.2, Math.max(tGoodDog, tConv)),
      a: la * mix(0.32, 0.95, Math.max(tTry * 0.45, tGoodDog)),
      t: Math.max(0.22, tTry),
      glow: 10 * tGoodDog,
      main: true,
    });

    // Lower straying coral path (Bad Dog)
    const pBad0: Point = [xStart, yMid + 35];
    const pBadC1: Point = [mix(xStart, xEnd, 0.32), yMid + 165];
    const pBadC2: Point = [mix(xStart, xEnd, 0.66), yMid + 210];
    const pBad1: Point = [xEnd - 40, yMid + 162];
    g.bezier(pBad0, pBadC1, pBadC2, pBad1, P.coral, {
      st: 2.8,
      a: la * tTry * mix(0.88, 0.34, tConv),
      t: tTry,
      dashed: true,
      glow: 8 * tBadDog * (1 - tConv),
      main: true,
    });

    // Converging trial traces bending steadily from straying path -> optimal emerald path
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

    // Animated geometric dog moving smoothly across English narration window (324..1760f)
    const uDog = clamp(0.16 + 0.68 * ease((b.frame - 324) / 1400));
    const badDip = tBadDog * (1 - tConv);
    const dogX = mix(xStart + 90, xEnd - 120, uDog);
    const dogYGood = yMid - 120 - 24 * Math.sin(uDog * Math.PI);
    const dogYBad = yMid + 122;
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
      const gy = 216;
      const rp = ((Math.max(0, b.frame - 1260)) / 78) % 1;
      drawRing(g, gx, gy, 24 + rp * 34, P.green, {st: 2.2, a: la * tGoodDog * (1 - rp) * 0.72, glow: 8, main: true});
      g.tex(`\\textcolor{${P.green}}{+R}`, gx, gy, 38, 'formula', {a: la * tGoodDog, glow: 12});
      safeText(g, 'Good Dog', gx, gy - 54, 24, 'anchor', {color: P.green, a: la * tGoodDog, weight: 700});
    }
    if (tBadDog > 0.01) {
      const bx = mix(xStart, xEnd, 0.56);
      const by = 604;
      const rp = ((Math.max(0, b.frame - 1440)) / 78) % 1;
      const bFade = la * tBadDog * mix(1, 0.55, tConv);
      drawRing(g, bx, by, 20 + rp * 28, P.coral, {st: 2.2, a: bFade * (1 - rp) * 0.72, glow: 8, main: true});
      g.tex(`\\textcolor{${P.coral}}{-R}`, bx, by, 36, 'formula', {a: bFade, glow: 10});
      safeText(g, 'Bad Dog', bx, 728, 24, 'anchor', {color: P.coral, a: bFade, weight: 700});
    }
  }

  // --- Center Analogy Energy Conduit from Left +R/-R -> Right 3D Helicopter ---
  if (tRL > 0.01) {
    g.bezier([760, 440], [825, 440], [855, 440], [912, 440], P.gold, {
      st: 3.0,
      a: tRL * 0.84,
      t: tRL,
      arrow: true,
      glow: 10,
    });
  }

  // --- RIGHT STAGE: 3D Autonomous Helicopter Loop with Glowing +R / -R Beacons ---
  if (tRL > 0.005) {
    const yaw = mix(-0.62, -0.24, ease((b.frame - 1782) / 820));
    const cam = makeCam3D({
      yaw,
      pitch: 0.25,
      dist: 6.3,
      cx: 1388,
      cy: 468,
      scale: 740,
      target: [0, 0, 0.35],
    });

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

    // Crimson -R Crash Hazard Zone on the ground plane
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
      safeText(g, 'Bad Helicopter', 1435, 796, 22, 'anchor', {
        color: P.coral,
        a: tBadH * 0.94,
        weight: 700,
      });
    }

    // Early Trial Trajectories (crash dive -> wobbly dip -> near-loop)
    for (let tr = 0; tr < 3; tr++) {
      const trPts: Vec3[] = [];
      for (let s = 0; s <= 56; s++) trPts.push(heliTrialPoint(tr, s / 56));
      const trCol = tr === 0 ? P.coral : tr === 1 ? P.orange : P.blue;
      const trA = tr === 0 ? tRL * mix(0.55, 0.74, tBadH) * (1 - 0.35 * tCum) : tRL * (0.28 - tr * 0.04);
      drawCurve3D(g, cam, trPts, trCol, {st: tr === 0 ? 2.4 : 1.7, a: trA, dashed: tr < 2});
    }

    // Converged Optimal 3D Aerobatic Loop Ribbon
    const optPts = sampleHeliLoop(96, 1);
    const optBright = Math.max(tRL * 0.55, tGoodH);
    drawCurve3D(g, cam, optPts, P.cyan, {st: 4.2, a: optBright * 0.95, glow: 14, main: true});
    drawCurve3D(g, cam, optPts, P.white, {st: 1.5, a: optBright * 0.65, glow: 4});

    // Sparse Glowing +R / Gold Beacons along the 3D Aerobatic Loop
    const beaconA = Math.max(tRL * 0.35, wRew, tGoodH);
    HELI_REWARD_US.forEach((bu, idx) => {
      const ba = ease((beaconA - idx * 0.08) / 0.55);
      if (ba <= 0.01) return;
      const p3 = heliLoopPos(bu);
      const pr = cam.project(p3);
      if (!pr.visible || pr.y > 830 || pr.y < 140) return;
      drawRing(g, pr.x, pr.y, 19, idx === 2 ? P.gold : P.green, {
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
      safeText(g, 'Good Helicopter', 1665, 272, 23, 'anchor', {
        color: P.green,
        a: tGoodH * 0.95,
        weight: 700,
      });
    }

    // Live 3D Helicopter cruising cleanly through the +R beacons
    const uHeli = clamp(0.14 + 0.74 * ease((b.frame - 1782) / 800));
    drawHelicopter3D(g, cam, heliLoopFrame(uHeli), b.frame * 0.54, {
      scale: 0.44,
      a: tRL,
      bodyColor: P.lightCyan,
      accentColor: P.cyan,
      rotorColor: P.white,
      glow: 12,
    });

    // Top-right unified single-call color-coded cumulative reward equation
    if (wRew > 0.005) {
      g.tex(`\\max\\; \\mathbb{E}\\left[\\sum_{t=0}^{\\infty} \\textcolor{${P.gold}}{\\gamma^t}\\, \\textcolor{${P.green}}{R}(s_t, a_t)\\right]`, 1388, 128, 38, 'formula', {
        a: clamp(wRew * 1.6),
        write: wRew,
        glow: 10,
      });
    }
  }
}

// ===========================================================================
// s04 · mdp_formalism_and_robot_dog (2621f) — #3 300gsm Archival Cotton Paper Plate!
// Museum-grade watercolor washes, fountain-pen ink curves, double booktabs rules, ZERO Chinese!
// ===========================================================================
function mdpFormalismAndRobotDog(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tDog = on(b, 'robotDog', 44);
  const tJoints = on(b, 'joints', 46);
  const tClimb = on(b, 'climb', 58);
  const tRew = on(b, 'dogReward', 48);
  const tSteady = on(b, 'steadyGait', 56);
  const tCh19 = on(b, 'ch19', 46);
  const wMdp = on(b, 'mdpTuple', 48);
  const tS = on(b, 'symS', 34);
  const tA = on(b, 'symA', 34);
  const tP = on(b, 'symP', 34);
  const tG = on(b, 'symGamma', 34);
  const tR = on(b, 'symR', 34);

  // 300gsm Arches archival cotton rag sheet (84.2% wide, 83.4% high, ends at y=828 << 890)
  const px = 152;
  const py = 86;
  const pw = 1616;
  const ph = 742;
  g.paper([px, py, pw, ph], intro, 22919);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;

  // --- Refined Scholarly Masthead + Hand-Ruled Double Booktabs Rule ---
  safeText(g, 'Markov Decision Process', 960, 136, 30, 'anchor', {
    color: ink,
    a: intro * 0.94,
    weight: 700,
  });
  g.booktabsRule(236, 1684, 168, ruleInk, {
    a: intro * 0.84,
    t: ease(clamp(b.frame / 48)),
    double: true,
    seed: 501,
  });

  // Subtle vertical hand-ruled fountain-pen margin dividing left sketch & right formalism
  g.inkLine([904, 198, 904, 774], ruleInk, {
    st: 1.2,
    a: intro * 0.54,
    t: ease(clamp((b.frame - 24) / 56)),
    wobble: 0.45,
    wetTip: false,
    seed: 509,
  });

  // --- LEFT ARCHIVAL PLATE (x: 205..865): Hand-Inked Quadruped Climbing Stepped Terrain ---
  const stepPts: Point[] = TERRAIN_STEPS.map(([sx, sy]) => [sx, sy]);
  const terrainPoly: Point[] = [...stepPts, [855, 718], [215, 718]];
  g.poly(terrainPoly, {fill: PAPER_INK.faintRule, line: ink, st: 1.2, a: intro * 0.85, fillAlpha: 0.14, main: false});
  for (let i = 0; i < stepPts.length - 1; i++) {
    g.inkLine([stepPts[i][0], stepPts[i][1], stepPts[i + 1][0], stepPts[i + 1][1]], ink, {
      st: 2.6,
      a: intro * 0.94,
      t: ease(clamp((b.frame - i * 4) / 36)),
      wobble: 0.4,
      wetTip: false,
      seed: 521 + i * 7,
    });
  }
  for (const [sx, sy] of [[380, 622], [545, 560], [715, 502]]) {
    g.line([sx, sy, sx, 718], ruleInk, 1.0, intro * 0.42, false, false, true);
  }

  // Smooth kinematic quadruped climbing across the steps (scaled over 2621f!)
  const climbProg = clamp(0.10 + 0.72 * ease((b.frame - 240) / 1850));
  const bodyCenterX = mix(345, 675, climbProg);
  const rearGroundY = terrainYAt(bodyCenterX - 64);
  const frontGroundY = terrainYAt(bodyCenterX + 64);
  const jitter = (1 - tSteady) * Math.sin(b.frame * 0.24) * 6.0 * tClimb;
  const bodyTilt = Math.atan2(frontGroundY - rearGroundY, 128) * 0.78;
  const bodyY = (rearGroundY + frontGroundY) * 0.5 - 122 + jitter * 0.4 + Math.sin(b.frame * 0.11) * 3.2;

  const cosT = Math.cos(bodyTilt);
  const sinT = Math.sin(bodyTilt);
  const bodyPt = (lx: number, ly: number): Point => [
    bodyCenterX + lx * cosT - ly * sinT,
    bodyY + lx * sinT + ly * cosT,
  ];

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

    const legCol = leg.isNear ? ink : ruleInk;
    const legSt = leg.isNear ? 4.2 : 2.8;
    const legA = intro * Math.max(0.35, tDog) * (leg.isNear ? 0.96 : 0.60);
    g.line([hip[0], hip[1], kx, ky], legCol, legSt, legA, false, false);
    g.line([kx, ky, footX, footY], legCol, legSt * 0.85, legA, false, false);
    g.dot(footX, footY, leg.isNear ? 5.2 : 3.8, leg.isNear ? PAPER_INK.prussian : ruleInk, legA);
    if (leg.isNear) {
      jointCoords.push(hip, [kx, ky]);
    }
  }

  // Quadruped chassis in Prussian watercolor tint + carbon fountain-pen outline
  const chassis: Point[] = [
    bodyPt(-88, -16),
    bodyPt(84, -18),
    bodyPt(96, 8),
    bodyPt(76, 22),
    bodyPt(-76, 22),
    bodyPt(-92, 6),
  ];
  g.poly(chassis, {
    fill: PAPER_INK.prussianWash,
    line: ink,
    st: 2.6,
    a: intro * Math.max(0.35, tDog),
    fillAlpha: 0.24,
    main: false,
  });
  const headCenter = bodyPt(102, -8);
  drawRing(g, headCenter[0], headCenter[1], 11, ink, {st: 2.4, a: intro * Math.max(0.35, tDog), glow: 0});
  g.dot(headCenter[0] + 3, headCenter[1], 4, PAPER_INK.prussian, intro * Math.max(0.35, tDog));

  // Highlighted DOF joint actuators in archival Prussian & Ochre
  if (tJoints > 0.01) {
    jointCoords.forEach(([jx, jy], idx) => {
      const col = idx % 2 === 0 ? PAPER_INK.prussian : PAPER_INK.ochre;
      drawRing(g, jx, jy, 11.5, col, {st: 2.4, a: intro * tJoints * 0.95, glow: 0});
      g.dot(jx, jy, 4.2, col, intro * tJoints);
    });
    g.watercolor([434, 214, 202, 34], PAPER_INK.prussianWash, {
      a: intro * tJoints * 0.48,
      t: tJoints,
      style: 'wash',
      seed: 541,
      pooling: 0.75,
    });
    safeText(g, 'Actuated Joints', 535, 231, 22, 'anchor', {
      color: PAPER_INK.prussian,
      a: intro * tJoints * 0.95,
      weight: 700,
    });
  }

  // Positive / Negative reward pulses above the climbing robot dog
  if (tRew > 0.01) {
    const rpx = bodyCenterX;
    const rpy = Math.max(278, bodyY - 62);
    g.tex(`\\textcolor{${PAPER_INK.emerald}}{+R}`, rpx - 42, rpy, 30, 'formula', {
      color: ink,
      a: intro * tRew,
      ink: 'fountain',
    });
    g.tex(`\\textcolor{${PAPER_INK.vermilion}}{-R}`, rpx + 44, rpy, 30, 'formula', {
      color: ink,
      a: intro * tRew * mix(0.95, 0.56, tSteady),
      ink: 'fountain',
    });
  }

  safeText(g, 'Quadruped Locomotion', 535, 760, 22, 'gloss', {
    color: sepia,
    a: intro * 0.92,
    weight: 700,
  });

  // --- RIGHT ARCHIVAL PLATE (x: 942..1696): Fountain-Pen MDP 5-Tuple + Watercolor Highlights + Ink Loop ---
  const rx = 1322;
  const heroTex = `\\bigl(\\,\\textcolor{${PAPER_INK.prussian}}{S},\\; \\textcolor{${PAPER_INK.ochre}}{A},\\; \\textcolor{${PAPER_INK.iris}}{\\{P_{sa}\\}},\\; \\textcolor{${PAPER_INK.vermilion}}{\\gamma},\\; \\textcolor{${PAPER_INK.emerald}}{R}\\,\\bigr)`;
  const heroSize = 46;
  const heroY = 236;
  const heroW = measureTex(heroTex, heroSize).width;

  if (wMdp > 0.005) {
    if (wMdp > 0.65) {
      g.watercolor([rx - heroW * 0.5 - 16, heroY - 30, heroW + 32, 60], PAPER_INK.goldWash, {
        a: 0.52,
        t: ease((wMdp - 0.65) / 0.35),
        style: 'wash',
        seed: 557,
        pooling: 0.85,
      });
    }
    g.tex(heroTex, rx, heroY, heroSize, 'formula', {
      color: ink,
      a: clamp(wMdp * 1.8),
      write: wMdp,
      ink: 'fountain',
    });
  }

  // Subtle single booktabs rule below hero 5-tuple
  g.booktabsRule(960, 1670, 286, ruleInk, {
    a: intro * Math.max(0.32, tCh19 * 0.7),
    t: ease(clamp((b.frame - 30) / 56)),
    double: false,
    seed: 563,
  });

  // Five Crisp Fountain-Pen Legend Rows with watercolor accent bars & underline highlights as each symbol is spoken!
  const mdpTerms: readonly {
    sym: string;
    en: string;
    col: string;
    wash: string;
    active: number;
  }[] = [
    {sym: `\\textcolor{${PAPER_INK.prussian}}{S}`, en: 'State Space', col: PAPER_INK.prussian, wash: PAPER_INK.prussianWash, active: tS},
    {sym: `\\textcolor{${PAPER_INK.ochre}}{A}`, en: 'Action Space', col: PAPER_INK.ochre, wash: PAPER_INK.ochreWash, active: tA},
    {sym: `\\textcolor{${PAPER_INK.iris}}{\\{P_{sa}\\}}`, en: 'Transition Probabilities', col: PAPER_INK.iris, wash: PAPER_INK.irisWash, active: tP},
    {sym: `\\textcolor{${PAPER_INK.vermilion}}{\\gamma \\in [0, 1)}`, en: 'Discount Factor', col: PAPER_INK.vermilion, wash: PAPER_INK.vermilionWash, active: tG},
    {sym: `\\textcolor{${PAPER_INK.emerald}}{R(s, a)}`, en: 'Reward Function', col: PAPER_INK.emerald, wash: PAPER_INK.emeraldWash, active: tR},
  ];
  const listBaseA = Math.max(tCh19 * 0.45, wMdp * 0.85);
  if (listBaseA > 0.01) {
    mdpTerms.forEach((item, idx) => {
      const ly = 326 + idx * 45;
      const hi = item.active;
      const rowA = intro * Math.max(listBaseA * 0.72, hi);
      if (hi > 0.05) {
        g.watercolor([968, ly - 15, 6, 30], item.col, {
          a: rowA * hi * 0.88,
          t: hi,
          style: 'bar',
          seed: 571 + idx * 11,
          pooling: 0.85,
        });
        g.watercolor([984, ly - 16, 650, 32], item.wash, {
          a: rowA * hi * 0.34,
          t: hi,
          style: 'wash',
          seed: 577 + idx * 13,
          pooling: 0.65,
        });
      }
      g.dot(1004, ly, mix(3.8, 5.6, hi), item.col, rowA);
      g.tex(item.sym, 1102, ly, 25, 'formula', {color: ink, a: rowA, ink: 'fountain'});
      safeText(g, item.en, 1218, ly, 22, 'anchor', {
        color: ink,
        a: rowA * mix(0.78, 1, hi),
        align: 'left',
        weight: hi > 0.5 ? 700 : 400,
      });
    });
  }

  // --- Hand-Inked Agent <-> Environment Closed Interaction Loop (full strokes from frame 72, brightens at ch19!) ---
  const loopT = ease(clamp((b.frame - 18) / 54));
  const loopA = intro * mix(0.46, 0.96, tCh19);
  const agCx = 1090;
  const envCx = 1554;
  const loopY = 648;

  // Agent watercolor wash + calligraphic double-accent underline
  g.watercolor([agCx - 92, loopY - 28, 184, 56], PAPER_INK.prussianWash, {
    a: loopA * 0.46,
    t: loopT,
    style: 'wash',
    seed: 613,
    pooling: 0.72,
  });
  g.inkLine([agCx - 74, loopY + 26, agCx + 74, loopY + 26], PAPER_INK.prussian, {
    st: 2.0,
    a: loopA * 0.88,
    t: loopT,
    wobble: 0.5,
    wetTip: false,
    seed: 617,
  });
  safeText(g, 'Agent', agCx, loopY, 24, 'anchor', {
    color: PAPER_INK.prussian,
    a: loopA,
    weight: 700,
  });

  // Environment watercolor wash + calligraphic accent underline
  g.watercolor([envCx - 104, loopY - 28, 208, 56], PAPER_INK.emeraldWash, {
    a: loopA * 0.44,
    t: loopT,
    style: 'wash',
    seed: 619,
    pooling: 0.72,
  });
  g.inkLine([envCx - 86, loopY + 26, envCx + 86, loopY + 26], PAPER_INK.emerald, {
    st: 2.0,
    a: loopA * 0.88,
    t: loopT,
    wobble: 0.5,
    wetTip: false,
    seed: 631,
  });
  safeText(g, 'Environment', envCx, loopY, 24, 'anchor', {
    color: PAPER_INK.emerald,
    a: loopA,
    weight: 700,
  });

  // Upper action calligraphic arrow a_t (Agent -> Environment)
  g.inkBezier([agCx + 96, loopY - 16], [1255, loopY - 66], [1390, loopY - 66], [envCx - 108, loopY - 16], PAPER_INK.ochre, {
    st: 2.8,
    a: loopA * 0.94,
    t: loopT,
    arrow: true,
    seed: 641,
    wobble: 0.75,
    wetTip: true,
  });
  g.tex(`\\textcolor{${PAPER_INK.ochre}}{a_t}`, rx, loopY - 68, 28, 'formula', {
    color: ink,
    a: loopA,
    ink: 'fountain',
  });

  // Lower state + reward return calligraphic arrow (Environment -> Agent)
  g.inkBezier([envCx - 108, loopY + 22], [1390, loopY + 72], [1255, loopY + 72], [agCx + 96, loopY + 22], PAPER_INK.prussian, {
    st: 2.8,
    a: loopA * 0.94,
    t: loopT,
    arrow: true,
    seed: 643,
    wobble: 0.75,
    wetTip: true,
  });
  g.tex(`\\textcolor{${PAPER_INK.prussian}}{s_{t+1}},\\; \\textcolor{${PAPER_INK.emerald}}{r_t}`, rx, loopY + 78, 28, 'formula', {
    color: ink,
    a: loopA,
    ink: 'fountain',
  });

  // Scholarly bottom-right provenance citation inside the cotton paper margin
  safeText(g, 'Ma & Ng, CS229 Notes, Ch. 19, pp. 227–228', 1734, 800, 18, 'source', {
    color: sepia,
    a: intro * 0.86,
    align: 'right',
  });
}

// ===========================================================================
// s05 · games_to_robotics_logistics (2774f) — Dual-Wing RL Landscape
// ===========================================================================
function gamesToRoboticsLogistics(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tAtari = on(b, 'atari', 44);
  const tGo = on(b, 'alphago', 48);
  const tReal = on(b, 'realWorld', 56);
  const tRob = on(b, 'robotics', 40);
  const tLog = on(b, 'logistics', 40);
  const tTel = on(b, 'telecom', 40);
  const tMkt = on(b, 'marketing', 40);
  const tFac = on(b, 'factory', 40);
  const tWeb = on(b, 'webIndex', 40);

  const leftSpot = mix(1, 0.38, tReal);
  const leftA = intro * leftSpot;

  // --- LEFT WING: Games Proving Ground (Atari Breakout + AlphaGo 9x9) ---
  const atA = leftA * Math.max(0.25, tAtari);
  const bx0 = mix(245, 148, tReal);
  const by0 = mix(252, 150, tReal);
  const bw = mix(600, 560, tReal);
  const bh = mix(364, 268, tReal);
  g.rect([bx0, by0, bw, bh], P.cyan, 2.0, atA * 0.78, true);

  const brickCols = [P.coral, P.orange, P.gold, P.cyan];
  const brickCols2 = [P.orange, P.gold, P.green, P.blue];
  const nBrickX = 10;
  const brW = (bw - 44) / nBrickX;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < nBrickX; c++) {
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
  safeText(g, 'Atari', bx0 + bw * 0.5, by0 - 28, 24, 'anchor', {
    color: P.lightCyan,
    a: leftA * Math.max(0.3, tAtari),
    weight: 700,
  });

  // 2) Minimalist AlphaGo 9x9 Board
  const goA = leftA * Math.max(0.25, tGo);
  const gx0 = mix(1185, 288, tReal);
  const gy0 = mix(252, 502, tReal);
  const gSize = mix(364, 282, tReal);
  const cell = gSize / 8;
  g.rect([gx0 - 16, gy0 - 16, gSize + 32, gSize + 32], P.gold, 1.8, goA * 0.64, true);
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
      const rp = ((Math.max(0, b.frame - 582)) / 80) % 1;
      drawRing(g, sx, sy, 14 + rp * 30, P.gold, {st: 2.0, a: sa * (1 - rp) * 0.8, glow: 8});
    }
  });
  safeText(g, 'AlphaGo', gx0 + gSize * 0.5, gy0 - 38, 24, 'anchor', {
    color: P.gold,
    a: leftA * Math.max(0.25, tGo),
    weight: 700,
  });

  // --- CENTER LUMINOUS FLOW BRIDGE ---
  if (tReal > 0.01) {
    for (const dy of [-115, 0, 115]) {
      g.bezier([750, 455 + dy * 0.6], [812, 455 + dy * 0.8], [842, 455 + dy], [908, 455 + dy], P.cyan, {
        st: 2.4,
        a: tReal * 0.64,
        t: tReal,
        arrow: dy === 0,
        glow: 8,
      });
    }
  }

  // --- RIGHT WING: 6 Real-World Physical & Engineering RL Systems (3x2 Constellation) ---
  const sysBase = tReal * 0.32;
  const colXs = [1075, 1390, 1705];
  const rowYs = [285, 608];

  // 1) Robotics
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
      safeText(g, 'Robotics', cx, cy + 96, 23, 'anchor', {color: P.cyan, a, weight: 700});
    }
  }

  // 2) Logistics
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
      drawGlowDot(g, mix(nodes[0][0], nodes[1][0], pk), mix(nodes[0][1], nodes[1][1], pk), 5.5, P.gold, {a, glow: 10});
      drawGlowDot(g, mix(nodes[1][0], nodes[3][0], pk), mix(nodes[1][1], nodes[3][1], pk), 5.5, P.gold, {a, glow: 10});
      for (const [nx, ny] of nodes) drawGlowDot(g, nx, ny, 7.5, P.green, {a, glow: 8});
      safeText(g, 'Logistics', cx, cy + 96, 23, 'anchor', {color: P.green, a, weight: 700});
    }
  }

  // 3) Telecom Routing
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
      safeText(g, 'Telecom', cx, cy + 96, 23, 'anchor', {color: P.gold, a, weight: 700});
    }
  }

  // 4) Marketing
  {
    const a = Math.max(sysBase, tMkt);
    if (a > 0.01) {
      const cx = colXs[0];
      const cy = rowYs[1];
      const bars = [44, 76, 60, 96, 68];
      const grow = Math.max(0.35, tMkt);
      bars.forEach((bhVal, i) => {
        const bx = cx - 78 + i * 34;
        const h = bhVal * grow;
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
      safeText(g, 'Marketing', cx, cy + 96, 23, 'anchor', {color: P.purple, a, weight: 700});
    }
  }

  // 5) Factory Control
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
      safeText(g, 'Factory Control', cx, cy + 96, 23, 'anchor', {color: P.orange, a, weight: 700});
    }
  }

  // 6) Web Indexing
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
      safeText(g, 'Web Indexing', cx, cy + 96, 23, 'anchor', {color: P.lightCyan, a, weight: 700});
    }
  }
}

// ===========================================================================
// s06 · five_pillars_unified_map (3045f) — Panoramic CS229 5-Pillar Star Chart
// ===========================================================================
function fivePillarsUnifiedMap(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tMap = on(b, 'fivePillars', 46);
  const tP1 = on(b, 'p1Sup', 48);
  const tP2 = on(b, 'p2Theory', 56);
  const tP3 = on(b, 'p3DL', 48);
  const tP4 = on(b, 'p4Unsup', 48);
  const tP5 = on(b, 'p5RL', 48);
  const tUni = on(b, 'unify', 54);

  // Panoramic 2D Star-Chart Axes (generous clean margins, ZERO bottom banner!)
  const axX0 = 215;
  const axX1 = 1745;
  const axY0 = 742;
  const axY1 = 150;
  const axesA = intro * Math.max(0.4, tMap);

  g.line([axX0, axY0, axX1 + 22, axY0], P.gloss, 2.2, axesA * 0.85, true, true);
  g.line([axX0, axY0, axX0, axY1 - 18], P.gloss, 2.2, axesA * 0.85, true, true);

  g.line([axX0, 456, axX1, 456], P.axis, 1.0, axesA * 0.20, false, false, true);
  g.line([960, axY0, 960, 215], P.axis, 1.0, axesA * 0.16, false, false, true);

  // Horizontal Axis Labels: (x, y) -> R -> {x}
  g.tex(`\\textcolor{${P.cyan}}{(x, y)}`, 445, axY0 + 34, 26, 'formula', {a: axesA * 0.94});
  safeText(g, 'Full Labels', 445, axY0 + 70, 21, 'gloss', {color: P.gloss, a: axesA * 0.84});
  g.tex(`\\textcolor{${P.orange}}{R}`, 960, axY0 + 34, 27, 'formula', {a: axesA * 0.94});
  safeText(g, 'Reward', 960, axY0 + 70, 21, 'gloss', {color: P.gloss, a: axesA * 0.84});
  g.tex(`\\textcolor{${P.purple}}{\\{x\\}}`, 1490, axY0 + 34, 26, 'formula', {a: axesA * 0.94});
  safeText(g, 'Unlabeled', 1490, axY0 + 70, 21, 'gloss', {color: P.gloss, a: axesA * 0.84});

  g.line([595, axY0 + 34, 835, axY0 + 34], P.axis, 1.4, axesA * 0.5, true);
  g.line([1085, axY0 + 34, 1345, axY0 + 34], P.axis, 1.4, axesA * 0.5, true);

  // Vertical Axis Labels
  safeText(g, 'Sequential', 112, 248, 22, 'anchor', {color: P.orange, a: axesA * 0.92, weight: 700});
  safeText(g, 'Single-Step', 112, 578, 22, 'anchor', {color: P.cyan, a: axesA * 0.92, weight: 700});

  // 4 Algorithmic Pillar Star-Nodes
  const p1Pos: Point = [445, 554];
  const p3Pos: Point = [945, 554];
  const p4Pos: Point = [1485, 554];
  const p5Pos: Point = [1155, 326];

  if (tP3 > 0.05) {
    g.bezier([p1Pos[0] + 64, p1Pos[1]], [645, 530], [745, 530], [p3Pos[0] - 64, p3Pos[1]], P.lightCyan, {
      st: 2.0,
      a: tP3 * 0.48,
      t: tP3,
      glow: 4,
    });
  }
  if (tP4 > 0.05) {
    g.bezier([p3Pos[0] + 64, p3Pos[1]], [1165, 530], [1265, 530], [p4Pos[0] - 64, p4Pos[1]], P.purple, {
      st: 2.0,
      a: tP4 * 0.48,
      t: tP4,
      glow: 4,
    });
  }
  if (tP5 > 0.05) {
    g.bezier([p3Pos[0] + 18, p3Pos[1] - 60], [950, 380], [1010, 318], [p5Pos[0] - 68, p5Pos[1]], P.orange, {
      st: 2.0,
      a: tP5 * 0.50,
      t: tP5,
      glow: 6,
    });
    g.bezier([p4Pos[0] - 18, p4Pos[1] - 60], [1470, 380], [1370, 318], [p5Pos[0] + 68, p5Pos[1]], P.orange, {
      st: 1.8,
      a: tP5 * 0.36,
      t: tP5,
      dashed: true,
    });
  }

  const drawPillarStar = (
    pos: Point,
    col: string,
    en: string,
    sub: string,
    a: number,
    boost: number,
    icon: 'sup' | 'dl' | 'unsup' | 'rl',
  ) => {
    if (a <= 0.005) return;
    const [px, py] = pos;
    const r = mix(40, 54, a) + boost * 4;
    const glow = 10 + boost * 10;
    drawRing(g, px, py, r + 14, col, {st: 1.4, a: a * 0.36, glow: glow * 0.5});
    drawRing(g, px, py, r, col, {st: 3.0, a: a * 0.95, glow, main: true});
    g.dot(px, py, r - 2, col, a * 0.14, false, 0);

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

    safeText(g, en, px, py + r + 34, 24, 'anchor', {color: col, a, weight: 700});
    safeText(g, sub, px, py + r + 66, 20, 'gloss', {color: P.gloss, a: a * 0.84});
  };

  const b1 = tP1 * (1 - 0.55 * tP2) + tUni * 0.55;
  const b3 = tP3 * (1 - 0.55 * tP4) + tUni * 0.55;
  const b4 = tP4 * (1 - 0.55 * tP5) + tUni * 0.55;
  const b5 = tP5 * (1 - 0.35 * tUni) + tUni * 0.45;

  drawPillarStar(p1Pos, P.cyan, 'Supervised Learning', 'Regression · Kernels', tP1, b1, 'sup');
  drawPillarStar(p3Pos, P.green, 'Deep Learning', 'Backprop · Layers', tP3, b3, 'dl');
  drawPillarStar(p4Pos, P.purple, 'Unsupervised Learning', 'K-Means · ICA', tP4, b4, 'unsup');
  drawPillarStar(p5Pos, P.orange, 'Reinforcement Learning', 'MDP · Rewards', tP5, b5, 'rl');

  // Pillar 2: Learning Theory & Strategy — Overarching Golden Celestial Arch
  if (tP2 > 0.005) {
    const archGlow = 12 + (tP2 * (1 - 0.45 * tP3) + tUni * 0.5) * 10;
    g.bezier([320, 458], [520, 88], [1400, 88], [1600, 458], P.gold, {
      st: 4.0,
      a: tP2 * 0.94,
      t: tP2,
      glow: archGlow,
      main: true,
    });
    g.bezier([350, 468], [545, 118], [1375, 118], [1570, 468], P.gold, {
      st: 1.5,
      a: tP2 * 0.42,
      t: tP2,
      dashed: true,
    });
    drawGlowDot(g, 960, 178, 10, P.gold, {a: tP2, glow: 16, main: true});
    safeText(g, 'Learning Theory & Strategy', 960, 104, 27, 'anchor', {
      color: P.gold,
      a: tP2 * 0.96,
      weight: 700,
    });
  }
}

// ===========================================================================
// s07 · etp_returns_to_five_pillars (2644f) — Grand (E, T, P) Return Echo
// ===========================================================================
function etpReturnsToFivePillars(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tETP = on(b, 'etp', 48);
  const tOne = on(b, 'oneThread', 44);
  const tSup = on(b, 'supData', 48);
  const tUnsup = on(b, 'unsupData', 48);
  const tRL = on(b, 'rlData', 48);
  const tHalo = on(b, 'theoryRing', 64);

  const cx = 960;
  const cy = 468;

  // --- Outer Protective Golden Generalization Halo ---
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
    g.tex(`\\textcolor{${P.gold}}{L(\\theta)}`, cx, 78, 36, 'formula', {a: tHalo, glow: 12});
    safeText(g, 'Generalization', cx, 152, 24, 'anchor', {
      color: P.gold,
      a: tHalo * 0.95,
      weight: 700,
    });
  }

  // --- Center Luminous Golden (E, T, P) Core Triangle ---
  const triR = 142;
  const vE: Point = [cx, cy - triR + 8];
  const vT: Point = [cx - triR * 0.92, cy + triR * 0.56];
  const vP: Point = [cx + triR * 0.92, cy + triR * 0.56];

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
  g.bezier([vE[0] - 18, vE[1] + 22], [cx - 98, cy - 20], [vT[0] - 8, vT[1] - 40], [vT[0] + 10, vT[1] - 18], P.gold, {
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
  g.bezier([vP[0] - 10, vP[1] - 18], [cx + 98, cy - 20], [vE[0] + 26, vE[1] + 34], [vE[0] + 18, vE[1] + 22], P.gold, {
    st: 2.4,
    a: triA * 0.85,
    t: Math.max(0.2, tETP),
    arrow: true,
    glow: 8,
  });

  const verts: readonly [Point, string, string][] = [
    [vE, 'E', 'Experience'],
    [vT, 'T', 'Task'],
    [vP, 'P', 'Performance'],
  ];
  for (const [vp, sym, lbl] of verts) {
    g.dot(vp[0], vp[1], 24, P.bg, triA, false, 0);
    drawRing(g, vp[0], vp[1], 24, P.gold, {st: 2.8, a: triA, glow: 10});
    g.tex(`\\textcolor{${P.gold}}{${sym}}`, vp[0], vp[1], 27, 'formula', {a: triA, glow: 6});
    const ly = sym === 'E' ? vp[1] - 44 : vp[1] + 48;
    safeText(g, lbl, vp[0], ly, 21, 'gloss', {color: P.gloss, a: triA * 0.92});
  }
  g.tex(
    `(\\textcolor{${P.gold}}{E},\\; \\textcolor{${P.lightCyan}}{T},\\; \\textcolor{${P.green}}{P})`,
    cx,
    cy + 14,
    32,
    'formula',
    {a: Math.max(triA * 0.72, tOne), glow: 8},
  );

  // --- Three Flowing Color-Coded Silk Ribbons to Paradigm Satellites ---
  const satSup: Point = [470, 294];
  const satUnsup: Point = [470, 642];
  const satRL: Point = [1485, 468];

  const drawSatellite = (
    pos: Point,
    from: Point,
    c1: Point,
    c2: Point,
    col: string,
    en: string,
    texExp: string,
    a: number,
    spot: number,
  ) => {
    const restA = intro * 0.28;
    const nodeA = Math.max(restA, a * mix(0.45, 1.0, spot));
    if (nodeA <= 0.005) return;
    if (a > 0.005) {
      g.bezier(from, c1, c2, [pos[0] + (pos[0] < cx ? 128 : -128), pos[1]], col, {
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
    safeText(g, en, pos[0], pos[1] - 54, 24, 'anchor', {color: col, a: nodeA, weight: 700});
    if (a > 0.005) {
      g.tex(texExp, pos[0], pos[1] + 54, 29, 'formula', {a: a * mix(0.55, 1, spot), glow: 6 * spot});
    }
  };

  const spSup = tSup * (1 - 0.5 * tUnsup) + tHalo * 0.5;
  const spUnsup = tUnsup * (1 - 0.5 * tRL) + tHalo * 0.5;
  const spRL = tRL * (1 - 0.35 * tHalo) + tHalo * 0.35;

  drawSatellite(
    satSup,
    [vE[0] - 28, vE[1] + 6],
    [740, 294],
    [650, 294],
    P.cyan,
    'Supervised',
    {latex: `E = \\{(\\textcolor{${P.cyan}}{x^{(i)}},\\, \\textcolor{${P.green}}{y^{(i)}})\\}`}.latex,
    tSup,
    spSup,
  );
  drawSatellite(
    satUnsup,
    [vT[0] - 28, vT[1] + 8],
    [730, 622],
    [645, 622],
    P.purple,
    'Unsupervised',
    {latex: `E = \\{\\textcolor{${P.purple}}{x^{(i)}}\\}`}.latex,
    tUnsup,
    spUnsup,
  );
  drawSatellite(
    satRL,
    [vP[0] + 28, cy],
    [1205, cy],
    [1290, cy],
    P.orange,
    'Reinforcement',
    {latex: `E = \\{(\\textcolor{${P.cyan}}{s_t},\\, \\textcolor{${P.orange}}{a_t},\\, \\textcolor{${P.green}}{r_t})\\}`}.latex,
    tRL,
    spRL,
  );
}

// ===========================================================================
// s08 · bridge_to_linear_regression (2360f + 90f closing hold)
// Poetic Final Image: Portland 47 Houses -> Luminous 3D Quadratic Cost Bowl J(\theta)!
// ===========================================================================
const BRIDGE_AX = createAxes2D({
  x0: 135,
  y0: 718,
  x1: 745,
  y1: 270,
  xRange: [500, 3500],
  yRange: [100, 620],
});

function bridgeToLinearRegression(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tPort = on(b, 'portland47', 48);
  const wHyp = on(b, 'linearHyp', 44);
  const tHyp = on(b, 'linearHyp', 48);
  const wCost = on(b, 'costJ', 48);
  const tCost = on(b, 'costJ', 56);
  const tGD = on(b, 'gradDesc', 66);
  const tBowl = on(b, 'convexBowl', 64);
  const tWel = on(b, 'welcome', 48);

  // --- TOP-CENTER UNIFIED MASTER EQUATION (mutually exclusive phaseSwap: h_\theta -> J(\theta)) ---
  const [hypOut, costIn] = phaseSwap(tCost);
  if (wHyp > 0.005 && hypOut > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{h_\\theta(x)} = \\textcolor{${P.gold}}{\\theta_0} + \\textcolor{${P.gold}}{\\theta_1} x_1 + \\textcolor{${P.gold}}{\\theta_2} x_2 = \\textcolor{${P.gold}}{\\theta}^T \\textcolor{${P.cyan}}{x}`, 960, 118, 40, 'formula', {
      a: clamp(wHyp * 1.6) * hypOut,
      write: wHyp,
      glow: 10,
    });
  }
  if (wCost > 0.005 && costIn > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{J(\\theta)} = \\frac{1}{2}\\sum_{i=1}^{n}\\bigl(\\textcolor{${P.cyan}}{h_\\theta(x^{(i)})} - \\textcolor{${P.green}}{y^{(i)}}\\bigr)^2`, 960, 118, 42, 'formula', {
      a: clamp(wCost * 1.6) * costIn,
      write: wCost,
      glow: 12,
    });
  }

  // --- LEFT STAGE: Authentic Portland 47 Houses + Linear Fit + Squared Residual Stems ---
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

  PORTLAND_47.forEach(([area, price, landmark], idx) => {
    const appear = ease((Math.max(0.25, tPort) - (idx / PORTLAND_47.length) * 0.45) / 0.45);
    if (appear <= 0.005) return;
    const sx = BRIDGE_AX.px(area);
    const sy = BRIDGE_AX.py(price);
    if (tCost > 0.05 && (landmark || idx % 4 === 0)) {
      const yHatPx = BRIDGE_AX.py(housingLinear(area));
      g.line([sx, sy, sx, yHatPx], P.coral, 1.8, la * tCost * 0.72, false, false, false, 4);
    }
    drawGlowDot(g, sx, sy, landmark ? 5.6 : 4.2, landmark ? P.lightCyan : P.cyan, {
      a: la * appear * (landmark ? 0.95 : 0.78),
      glow: landmark ? 8 : 4,
    });
  });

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
  safeText(g, 'Portland · 47 Houses', (BRIDGE_AX.x0 + BRIDGE_AX.x1) * 0.5, BRIDGE_AX.y0 + 58, 22, 'gloss', {
    color: P.gloss,
    a: la * Math.max(0.35, tPort) * 0.92,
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

  // --- RIGHT STAGE: Towering Luminous 3D Quadratic Cost Bowl J(\theta_0, \theta_1) ---
  const bowlA = Math.max(intro * 0.32, tCost * 0.85, tBowl);
  // Smooth ease-out orbit calibrated to English 2360f duration (settles gracefully before final hold!)
  const yaw = -0.62 + ease(clamp(b.frame / 2260)) * 0.88;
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

  for (const rad of [0.45, 0.85, 1.25]) {
    const ring: Vec3[] = [];
    for (let i = 0; i <= 48; i++) {
      const th = (i / 48) * Math.PI * 2;
      ring.push([Math.cos(th) * rad, Math.sin(th) * rad * 1.15 - 0.16 * Math.cos(th) * rad, 0.01]);
    }
    drawCurve3D(g, cam, ring, P.gold, {st: 1.5, a: bowlA * 0.38, dashed: true});
  }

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

  // Global minimum star \theta^* at bottom of the bowl
  const minPt3: Vec3 = [0, 0, liftScale * costBowlZ(0, 0) + 0.02];
  const minPr = cam.project(minPt3);
  if (minPr.visible && minPr.y <= 820) {
    drawRing(g, minPr.x, minPr.y, 13, P.green, {st: 2.4, a: bowlA * 0.9, glow: 10});
    drawGlowDot(g, minPr.x, minPr.y, 5.5, P.green, {a: bowlA, glow: 12});
    if (tGD > 0.2) {
      g.tex(`\\textcolor{${P.green}}{\\theta^*}`, minPr.x - 36, minPr.y + 34, 26, 'formula', {
        a: ease((tGD - 0.2) / 0.5),
        glow: 8,
      });
    }
  }

  // Luminous Golden Gradient-Descent Trail & Poised Particle (calibrated to gradDesc@1512)
  if (tGD > 0.01) {
    const uRoll = clamp(0.08 + 0.34 * ease((b.frame - 1512) / 680));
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

  // Axis symbol labels in 3D space
  const th0Tip = cam.project([1.72, -1.55, 0]);
  const th1Tip = cam.project([-1.75, 1.92, 0]);
  const zTip = cam.project([-1.55, -1.55, 1.98]);
  if (th0Tip.visible && th0Tip.y <= 810 && th0Tip.x <= 1850) {
    g.tex(`\\textcolor{${P.lightCyan}}{\\theta_0}`, th0Tip.x, th0Tip.y, 24, 'formula', {a: bowlA * 0.88});
  }
  if (th1Tip.visible && th1Tip.y <= 810 && th1Tip.x >= 780) {
    g.tex(`\\textcolor{${P.lightCyan}}{\\theta_1}`, th1Tip.x - 24, th1Tip.y - 8, 24, 'formula', {
      a: bowlA * 0.88,
      align: 'right',
    });
  }
  if (zTip.visible && zTip.y >= 170) {
    g.tex(`\\textcolor{${P.gold}}{J(\\theta)}`, zTip.x, zTip.y - 16, 26, 'formula', {a: bowlA * 0.92, glow: 8});
  }

  // Quiet poetic closing signature (ZERO "Next Episode" / "Lecture 2" signposts!)
  if (tWel > 0.005) {
    safeText(g, 'Welcome to CS229', 960, 836, 28, 'anchor', {
      color: P.gold,
      a: tWel * 0.96,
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
