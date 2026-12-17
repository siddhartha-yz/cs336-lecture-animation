// Stanford CS229 Spring 2026 Lecture 17 · Act 1 (s01..s10: Sequential Decision Making & The MDP)
// True 3Blue1Brown v4 Pure-English Gold Standard:
//   - Zero on-screen CJK characters ([V4-NO-ON-SCREEN-CJK])
//   - Zero camera jitter / idle sine drift ([V4-BREATHE-JITTER])
//   - Zero PPT headers, bottom banners, g.glass(), or >48-char prose ([V4-TEXT-CLUTTER])
//   - Designated Cotton-Paper Plate #1 on s07 (300gsm archival rag + PAPER_INK + watercolor + fountain pen)
import {
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  cueFrame,
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  off,
  offAt,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local 3B1B v4 Geometric Primitives (100% PALETTE / PAPER_INK compliant)
// ---------------------------------------------------------------------------

function drawCirclePoly(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  {
    fill,
    fill2,
    line,
    st = 2.4,
    a = 1,
    fillAlpha = 0.22,
    glow = 0,
    segs = 44,
    main = false,
  }: {
    fill?: string;
    fill2?: string;
    line?: string;
    st?: number;
    a?: number;
    fillAlpha?: number;
    glow?: number;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || r <= 0.5) return;
  const pts: Point[] = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.poly(pts, {fill, fill2, line, st, a, fillAlpha, glow, main});
}

function drawDashedRing(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {st = 2.2, a = 1, glow = 6, segs = 40, main = false}: {
    st?: number;
    a?: number;
    glow?: number;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || r <= 0.5) return;
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.path(pts, color, st, a, main, true, glow);
}

function drawArcPath(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  ang0: number,
  ang1: number,
  color: string,
  {st = 2.8, a = 1, segs = 36, dashed = false, glow = 0, main = false}: {
    st?: number;
    a?: number;
    segs?: number;
    dashed?: boolean;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || r <= 0.5 || Math.abs(ang1 - ang0) < 0.005) return;
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(ang0, ang1, i / segs);
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.path(pts, color, st, a, main, dashed, glow);
}

function evalCubic(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
    u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1],
  ];
}

function drawPolyGlow(
  g: Stage,
  pts: Point[],
  color: string,
  {st = 3.2, a = 1, glow = 10, t = 1, dashed = false, main = true}: {
    st?: number;
    a?: number;
    glow?: number;
    t?: number;
    dashed?: boolean;
    main?: boolean;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0.005 || u <= 0.005 || pts.length < 2) return;
  const segCount = pts.length - 1;
  const exact = u * segCount;
  const whole = Math.min(segCount, Math.floor(exact));
  const frac = exact - whole;
  const out: Point[] = [];
  for (let i = 0; i <= whole; i++) out.push(pts[i]);
  if (whole < segCount && frac > 0.002) {
    out.push([
      mix(pts[whole][0], pts[whole + 1][0], frac),
      mix(pts[whole][1], pts[whole + 1][1], frac),
    ]);
  }
  if (out.length >= 2) {
    g.path(out, color, st, a, main, dashed, glow);
  }
}

function drawArm2D(
  g: Stage,
  baseX: number,
  baseY: number,
  l1: number,
  l2: number,
  l3: number,
  th1: number,
  th2: number,
  th3: number,
  a: number,
  color: string = P.cyan,
  main = true,
): Point {
  if (a <= 0.005) return [baseX, baseY];
  const j1x = baseX + Math.cos(th1) * l1;
  const j1y = baseY + Math.sin(th1) * l1;
  const j2x = j1x + Math.cos(th1 + th2) * l2;
  const j2y = j1y + Math.sin(th1 + th2) * l2;
  const tipX = j2x + Math.cos(th1 + th2 + th3) * l3;
  const tipY = j2y + Math.sin(th1 + th2 + th3) * l3;

  // Base pedestal
  g.line([baseX - 38, baseY + 8, baseX + 38, baseY + 8], P.gloss, 3.2, a * 0.85, false, main);
  g.line([baseX - 24, baseY + 18, baseX + 24, baseY + 18], P.axis, 1.8, a * 0.6, false, false);

  // Articulated arm links
  g.line([baseX, baseY, j1x, j1y], color, 6.2, a * 0.92, false, main, false, 10);
  g.line([j1x, j1y, j2x, j2y], P.lightCyan, 4.8, a * 0.92, false, main, false, 8);
  if (l3 > 1) {
    g.line([j2x, j2y, tipX, tipY], P.white, 3.2, a * 0.9, false, main, false, 6);
  }

  // Glowing rotary joints
  drawGlowDot(g, baseX, baseY, 10, color, {a, glow: 10, main});
  drawGlowDot(g, j1x, j1y, 8.5, color, {a, glow: 9});
  drawGlowDot(g, j2x, j2y, 7, P.lightCyan, {a, glow: 8});
  if (l3 > 1) {
    // Open gripper jaws at tip
    const ang = th1 + th2 + th3;
    const jawLen = 17;
    g.line(
      [tipX, tipY, tipX + Math.cos(ang + 0.55) * jawLen, tipY + Math.sin(ang + 0.55) * jawLen],
      P.gold,
      2.6,
      a * 0.95,
      false,
      false,
      false,
      6,
    );
    g.line(
      [tipX, tipY, tipX + Math.cos(ang - 0.55) * jawLen, tipY + Math.sin(ang - 0.55) * jawLen],
      P.gold,
      2.6,
      a * 0.95,
      false,
      false,
      false,
      6,
    );
    drawGlowDot(g, tipX, tipY, 5, P.gold, {a, glow: 10});
  }
  return [tipX, tipY];
}

// ===========================================================================
// s01 (2708f) — Reinforcement Learning: Robotics, Chain of Thought & Policy Gradient
// ===========================================================================
function scene01(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tRl = on(b, 'rl', 38);
  const tRob = on(b, 'robotics', 42);
  const tNav = on(b, 'nav', 38);
  const tLlm = on(b, 'llm', 44);
  const tCot = on(b, 'cot', 46);
  const tSep = on(b, 'sep', 40);
  const tMdp = on(b, 'mdp', 38);
  const tBel = on(b, 'bellman', 38);
  const tPg = on(b, 'pg', 44);
  const wPg = on(b, 'pg', 46);

  // Subtle ambient stage frame anchors
  const leftA = Math.max(intro * 0.55, tRob);
  const rightA = Math.max(intro * 0.42, tLlm);

  // Top sparse anchor
  safeText(g, 'Reinforcement Learning', 960, 82, 34, 'anchor', {
    color: P.white,
    a: Math.max(intro * 0.72, tRl),
    weight: 700,
  });

  // --- LEFT TRACK: Robotics Multi-Joint Arm + 1D Navigation Track (x: 135..790) ---
  const phase = clamp((b.frame - 120) / 2200);
  const armBaseX = 330;
  const armBaseY = 398;
  const th1 = -1.25 + 0.32 * Math.sin(phase * Math.PI * 2.4);
  const th2 = 0.92 + 0.28 * Math.cos(phase * Math.PI * 2.0);
  const th3 = -0.35 + 0.24 * Math.sin(phase * Math.PI * 3.1);

  // Smooth end-effector target arc
  drawArcPath(g, armBaseX, armBaseY, 215, -1.55, -0.18, P.blue, {
    st: 1.8,
    a: leftA * 0.45,
    dashed: true,
    main: true,
  });
  drawArm2D(g, armBaseX, armBaseY, 122, 98, 42, th1, th2, th3, leftA, P.cyan, true);

  // 1D Navigation Track underneath arm (x: 145..765, y: 470..520)
  const navA = Math.max(intro * 0.35, tNav * 0.95);
  const navCells = 9;
  const navX0 = 155;
  const navW = 64;
  const navY = 472;
  const navH = 44;
  for (let i = 0; i < navCells; i++) {
    const cx = navX0 + i * (navW + 4);
    const isGoal = i === 6;
    g.rect(
      [cx, navY, navW, navH],
      isGoal ? P.gold : P.blue,
      isGoal ? 2.4 : 1.5,
      navA * (isGoal ? 0.95 : 0.62),
      true,
      false,
      isGoal ? 8 : 0,
    );
    if (isGoal) {
      g.gradRect([cx + 2, navY + 2, navW - 4, navH - 4], P.gold, P.orange, {
        dir: 'y',
        line: P.gold,
        st: 1,
        a: navA * 0.3,
        main: false,
      });
    }
  }
  const navPos = mix(1.2, 5.8, ease(clamp((b.frame - 700) / 1400)));
  const cursorX = navX0 + navPos * (navW + 4) + navW * 0.5;
  drawGlowDot(g, cursorX, navY + navH * 0.5, 11, P.cyan, {a: navA, glow: 14});

  safeText(g, 'Robotics', 460, 146, 26, 'anchor', {
    color: P.cyan,
    a: leftA * 0.96,
    weight: 700,
  });

  // --- RIGHT TRACK: Chain of Thought Reasoning Sequence (x: 1130..1785) ---
  const cotNodes: Point[] = [
    [1175, 290],
    [1315, 238],
    [1460, 310],
    [1605, 246],
    [1748, 304],
  ];
  // Secondary verification branch below
  const cotBranch: Point[] = [
    [1315, 388],
    [1460, 424],
    [1605, 386],
  ];

  // Connect main CoT chain
  for (let i = 0; i < cotNodes.length - 1; i++) {
    const p0 = cotNodes[i];
    const p1 = cotNodes[i + 1];
    const stepOn = ease(clamp((tCot * 4.2) - i * 0.75));
    const linkA = Math.max(rightA * 0.35, stepOn * 0.95);
    g.bezier(
      p0,
      [mix(p0[0], p1[0], 0.4), p0[1] - 28],
      [mix(p0[0], p1[0], 0.6), p1[1] - 28],
      p1,
      P.gold,
      {st: 2.8, a: linkA, t: Math.max(rightA * 0.85, stepOn), arrow: true, glow: stepOn * 10, main: true},
    );
  }
  // Connect subtle lower reasoning branch
  g.bezier(cotNodes[0], [1230, 365], [1265, 388], cotBranch[0], P.lightCyan, {
    st: 1.8,
    a: rightA * 0.5,
    dashed: true,
    main: true,
  });
  g.bezier(cotBranch[0], [1375, 420], [1415, 424], cotBranch[1], P.lightCyan, {
    st: 1.8,
    a: rightA * 0.5,
    dashed: true,
    main: true,
  });
  g.bezier(cotBranch[1], [1525, 420], [1560, 398], cotBranch[2], P.lightCyan, {
    st: 1.8,
    a: rightA * 0.5,
    dashed: true,
    main: true,
  });
  g.bezier(cotBranch[2], [1665, 372], [1705, 342], cotNodes[4], P.gold, {
    st: 2.0,
    a: rightA * 0.58,
    arrow: true,
    main: true,
  });

  // Draw CoT nodes
  cotNodes.forEach(([nx, ny], i) => {
    const lit = ease(clamp(tCot * 4.5 - i * 0.72));
    drawCirclePoly(g, nx, ny, 24, {
      fill: P.gold,
      line: P.gold,
      st: 2.2,
      a: rightA * 0.85,
      fillAlpha: mix(0.08, 0.24, lit),
      glow: lit * 12,
      main: true,
    });
    drawGlowDot(g, nx, ny, 6.5, P.gold, {a: Math.max(rightA * 0.7, lit), glow: lit * 12});
  });
  cotBranch.forEach(([nx, ny]) => {
    drawCirclePoly(g, nx, ny, 16, {
      fill: P.blue,
      line: P.lightCyan,
      st: 1.6,
      a: rightA * 0.62,
      fillAlpha: 0.12,
      main: true,
    });
  });

  // Subtle 1D token bar under CoT mirroring left navigation track
  g.gradRect([1185, 476, 560, 36], P.gold, P.orange, {
    dir: 'x',
    line: P.gold,
    st: 1.5,
    a: rightA * 0.45,
    main: true,
  });
  for (let i = 1; i < 8; i++) {
    const x = 1185 + (560 * i) / 8;
    g.line([x, 476, x, 512], P.gold, 1.2, rightA * 0.45);
  }

  safeText(g, 'Chain of Thought', 1460, 146, 26, 'anchor', {
    color: P.gold,
    a: rightA * 0.96,
    weight: 700,
  });

  // Clean subtle vertical separation line during "Separating the two steps"
  const sepA = tSep * off(b, 'mdp', 44);
  if (sepA > 0.01) {
    g.line([960, 175, 960, 520], P.axis, 1.8, sepA * 0.75, false, false, true);
  }

  // --- CENTRAL CONVERGING DUAL-TRACK BEZIER STREAM TO POLICY GRADIENT ---
  const nexus: Point = [960, 725];
  const streamT = Math.max(intro * 0.75, tRl);

  // Cyan stream from Robotics
  g.bezier([460, 524], [460, 675], [760, 675], [nexus[0] - 48, nexus[1]], P.cyan, {
    st: 4.0,
    a: leftA * 0.9,
    t: streamT,
    arrow: true,
    glow: 12,
    main: true,
  });
  // Gold stream from Chain of Thought
  g.bezier([1460, 520], [1460, 675], [1160, 675], [nexus[0] + 48, nexus[1]], P.gold, {
    st: 4.0,
    a: rightA * 0.9,
    t: streamT,
    arrow: true,
    glow: 12,
    main: true,
  });

  // Animated energy pulses flowing smoothly along both streams
  const pFrac = (b.frame % 180) / 180;
  const pL = evalCubic([460, 524], [460, 675], [760, 675], [nexus[0] - 48, nexus[1]], pFrac);
  const pR = evalCubic([1460, 520], [1460, 675], [1160, 675], [nexus[0] + 48, nexus[1]], pFrac);
  const pulseFade = Math.sin(pFrac * Math.PI);
  drawGlowDot(g, pL[0], pL[1], 6, P.cyan, {a: leftA * pulseFade * 0.9, glow: 14});
  drawGlowDot(g, pR[0], pR[1], 6, P.gold, {a: rightA * pulseFade * 0.9, glow: 14});

  // Three Foundation Milestones along the lower convergence spine
  const mdpPt: Point = [650, 622];
  const belPt: Point = [960, 578];
  const mdpA = Math.max(intro * 0.25, tMdp);
  const belA = Math.max(intro * 0.25, tBel);
  const pgA = Math.max(intro * 0.45, tPg);

  // Connecting spine MDP -> Bellman -> Policy Gradient
  g.line([mdpPt[0] + 24, mdpPt[1] - 4, belPt[0] - 28, belPt[1] + 4], P.lightCyan, 2.2, belA * 0.72, true);
  g.line([belPt[0], belPt[1] + 24, nexus[0], nexus[1] - 46], P.green, 2.4, Math.max(belA * 0.6, pgA * 0.85), true);

  drawCirclePoly(g, mdpPt[0], mdpPt[1], 22, {
    fill: P.cyan,
    line: P.cyan,
    st: 2.2,
    a: mdpA,
    fillAlpha: 0.2,
    glow: tMdp * 12,
    main: true,
  });
  safeText(g, 'MDP', mdpPt[0], mdpPt[1] - 40, 22, 'anchor', {color: P.cyan, a: mdpA});

  drawCirclePoly(g, belPt[0], belPt[1], 22, {
    fill: P.green,
    line: P.green,
    st: 2.2,
    a: belA,
    fillAlpha: 0.2,
    glow: tBel * 12,
    main: true,
  });
  safeText(g, 'Bellman Optimality', belPt[0], belPt[1] - 40, 22, 'anchor', {color: P.green, a: belA});

  // Central Policy Gradient Nexus
  drawCirclePoly(g, nexus[0], nexus[1], 44, {
    fill: P.cyan,
    fill2: P.gold,
    line: P.white,
    st: 2.6,
    a: pgA,
    fillAlpha: mix(0.14, 0.3, tPg),
    glow: mix(8, 18, tPg),
    main: true,
  });
  drawRing(g, nexus[0], nexus[1], 56, P.gold, {st: 1.8, a: pgA * 0.55, glow: tPg * 10, main: true});
  safeText(g, 'Policy Gradient', nexus[0], nexus[1] + 84, 28, 'anchor', {
    color: P.white,
    a: pgA,
    weight: 700,
  });

  if (wPg > 0.005) {
    g.tex(`\\nabla_{\\theta} J(\\theta)`, nexus[0], nexus[1] + 2, 28, 'formula', {
      color: P.white,
      a: clamp(wPg * 2.2),
      write: wPg,
      glow: 10,
    });
  }
}

// ===========================================================================
// s02 (2438f) — Sequential Decisions: Passive Mapping vs. Myopic & Long-Term Paths
// ===========================================================================
function scene02(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tPass = on(b, 'passive', 38);
  const tAct = on(b, 'action', 42);
  const tSeq = on(b, 'sequential', 44);
  const tSteps = on(b, 'steps', 44);
  const tReshape = on(b, 'reshape', 42);
  const tMyopic = on(b, 'myopic', 44);
  const tFail = on(b, 'fail', 42);

  // Left panel dims slightly when action & sequential take center stage
  const leftDim = mix(1, 0.34, tSeq);
  const leftA = Math.max(intro * 0.72, tPass) * leftDim;

  // --- LEFT PANEL (x: 110..585): Single-Step Passive Prediction x -> y ---
  safeText(g, 'Passive Prediction', 345, 134, 26, 'anchor', {
    color: P.gloss,
    a: leftA * 0.95,
  });
  const xNode: Point = [195, 440];
  const yNode: Point = [495, 440];

  drawCirclePoly(g, xNode[0], xNode[1], 44, {
    fill: P.blue,
    line: P.lightCyan,
    st: 2.4,
    a: leftA,
    fillAlpha: 0.2,
    main: true,
  });
  drawCirclePoly(g, yNode[0], yNode[1], 44, {
    fill: P.blue,
    line: P.lightCyan,
    st: 2.4,
    a: leftA,
    fillAlpha: 0.2,
    main: true,
  });
  g.line([xNode[0] + 48, xNode[1], yNode[0] - 50, yNode[1]], P.gloss, 3.0, leftA, true, true);
  // Termination stop bar after y
  g.line([yNode[0] + 68, yNode[1] - 54, yNode[0] + 68, yNode[1] + 54], P.axis, 3.0, leftA * 0.85, false, true);

  g.tex('x', xNode[0], xNode[1], 36, 'formula', {color: P.white, a: leftA});
  g.tex('y', yNode[0], yNode[1], 36, 'formula', {color: P.white, a: leftA});
  if (tPass > 0.005) {
    g.tex('x \\mapsto y', 345, 315, 34, 'formula', {
      color: P.lightCyan,
      a: leftA * clamp(tPass * 2.2),
      write: tPass,
    });
  }
  safeText(g, 'Single Step', 345, 560, 22, 'gloss', {color: P.gloss, a: leftA * 0.85});

  // Clean vertical separator
  g.line([635, 120, 635, 810], P.axis, 1.5, intro * 0.45, false, false, true);

  // --- RIGHT PANEL (x: 730..1810, y: 150..785): Multi-Step Sequential Horizon ---
  const rightA = Math.max(intro * 0.65, tAct);
  safeText(g, 'Sequential Decisions', 1270, 118, 28, 'anchor', {
    color: P.white,
    a: rightA,
    weight: 700,
  });

  const ax = createAxes2D({
    x0: 760,
    y0: 745,
    x1: 1775,
    y1: 185,
    xRange: [0, 4],
    yRange: [0, 10],
  });
  drawAxes2D(g, ax, {
    a: rightA,
    xTicks: [0, 1, 2, 3, 4],
    yTicks: [2, 5, 8],
    xFmt: v => `t=${v}`,
    yFmt: () => '',
    gridAlpha: 0.14,
    axisColor: P.gloss,
    main: true,
  });
  safeText(g, 'State Value', 760, 152, 21, 'gloss', {color: P.gloss, a: rightA * 0.88, align: 'left'});

  // Underlying state manifold wave that bends as actions reshape the horizon
  const bendAmt = tReshape * 0.9;
  const manifoldFn = (t: number) => 4.2 + 0.9 * Math.sin(t * 1.45) - 0.55 * bendAmt * Math.cos(t * 1.9);
  drawCurve2D(g, ax, manifoldFn, {
    color: P.blue,
    st: 2.0,
    a: rightA * 0.42,
    t: Math.max(intro * 0.7, tAct),
    dashed: true,
    main: true,
  });

  // Discrete time-step action nodes along horizon (t = 0..4)
  const stepShow = Math.max(tAct * 0.6, tSeq);
  const myopicVals = [3.6, 7.6, 4.1, 1.4, 0.7];
  const longVals = [3.6, 2.7, 5.2, 7.4, 9.2];

  const myopicPts: Point[] = myopicVals.map((v, i) => [ax.px(i), ax.py(v)]);
  const longPts: Point[] = longVals.map((v, i) => [ax.px(i), ax.py(v)]);

  // Smooth cubic-interpolated visual trajectories
  const sampleSmooth = (vals: number[]): Point[] => {
    const out: Point[] = [];
    const N = 80;
    for (let k = 0; k <= N; k++) {
      const u = (k / N) * (vals.length - 1);
      const i = Math.min(vals.length - 2, Math.floor(u));
      const f = u - i;
      const v0 = vals[Math.max(0, i - 1)];
      const v1 = vals[i];
      const v2 = vals[i + 1];
      const v3 = vals[Math.min(vals.length - 1, i + 2)];
      // Catmull-Rom smooth interpolation
      const y =
        0.5 *
        (2 * v1 +
          (-v0 + v2) * f +
          (2 * v0 - 5 * v1 + 4 * v2 - v3) * f * f +
          (-v0 + 3 * v1 - 3 * v2 + v3) * f * f * f);
      out.push([ax.px(u), ax.py(clamp(y / 10) * 10)]);
    }
    return out;
  };

  const myopicCurve = sampleSmooth(myopicVals);
  const longCurve = sampleSmooth(longVals);

  // Origin state s_0
  drawGlowDot(g, myopicPts[0][0], myopicPts[0][1], 10, P.white, {a: rightA, glow: 12, main: true});
  g.tex('s_0', myopicPts[0][0] - 26, myopicPts[0][1] - 12, 24, 'formula', {
    color: P.white,
    a: rightA,
    align: 'right',
  });

  // Action step progression
  const drawProg = Math.max(stepShow * 0.42, tSteps * 0.78, tMyopic);

  // Myopic greedy path (Coral #E84C5C): spikes early at t=1, then crashes into valley
  drawPolyGlow(g, myopicCurve, P.coral, {
    st: 4.2,
    a: Math.max(rightA * 0.4, tMyopic),
    glow: mix(6, 14, tFail),
    t: drawProg,
    main: true,
  });

  // Long-term optimal path (Green #2EC492): dips patiently at t=1, climbs to summit at t=4
  drawPolyGlow(g, longCurve, P.green, {
    st: 4.4,
    a: Math.max(rightA * 0.45, tSteps),
    glow: mix(8, 15, tMyopic),
    t: drawProg,
    main: true,
  });

  // Highlight nodes on both paths
  for (let i = 1; i <= 4; i++) {
    const reached = ease(clamp((drawProg * 4 - (i - 1)) * 1.4));
    if (reached > 0.01) {
      drawGlowDot(g, myopicPts[i][0], myopicPts[i][1], i === 1 || i === 4 ? 8.5 : 6, P.coral, {
        a: reached * Math.max(rightA * 0.5, tMyopic),
        glow: i === 4 ? 14 : 8,
      });
      drawGlowDot(g, longPts[i][0], longPts[i][1], i === 4 ? 10 : 6.5, P.green, {
        a: reached * Math.max(rightA * 0.5, tSteps),
        glow: i === 4 ? 16 : 9,
      });
    }
  }

  // Action arrows along top-of-steps during tSteps
  for (let i = 0; i < 3; i++) {
    const aShow = ease(clamp(tSteps * 3.5 - i * 0.75));
    if (aShow > 0.01) {
      const mx = mix(longPts[i][0], longPts[i + 1][0], 0.5);
      const my = mix(longPts[i][1], longPts[i + 1][1], 0.5) - 24;
      g.tex(`a_${i}`, mx, my, 22, 'formula', {color: P.cyan, a: aShow * 0.9});
    }
  }

  // Peak & crash annotations
  if (tMyopic > 0.01) {
    drawRing(g, myopicPts[1][0], myopicPts[1][1], 18, P.coral, {
      st: 2.2,
      a: tMyopic * 0.85,
      glow: 8,
    });
    safeText(g, 'Myopic Peak', myopicPts[1][0] + 12, myopicPts[1][1] - 38, 22, 'anchor', {
      color: P.coral,
      a: tMyopic,
    });
  }
  if (tFail > 0.01) {
    drawRing(g, myopicPts[4][0], myopicPts[4][1], 20, P.coral, {
      st: 2.6,
      a: tFail * 0.92,
      glow: 12,
    });
    safeText(g, 'Collapse', myopicPts[4][0] - 10, myopicPts[4][1] - 38, 23, 'anchor', {
      color: P.coral,
      a: tFail,
      align: 'right',
    });
  }
  if (tSteps > 0.05) {
    drawRing(g, longPts[4][0], longPts[4][1], 22, P.green, {
      st: 2.8,
      a: clamp((drawProg - 0.8) / 0.2) * 0.95,
      glow: 14,
    });
    safeText(g, 'Long-Term Optimal', longPts[4][0] - 18, longPts[4][1] - 42, 24, 'anchor', {
      color: P.green,
      a: clamp((drawProg - 0.65) / 0.35),
      align: 'right',
      weight: 700,
    });
  }
}

// ===========================================================================
// s03 (2733f) — Exploration vs. Exploitation Trade-Off (City Lattice + Return Curve)
// ===========================================================================
function scene03(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tCity = on(b, 'city', 42);
  const tExploit = on(b, 'exploit', 42);
  const tExplore = on(b, 'explore', 46);
  const tGather = on(b, 'gather', 48);
  const tMonths = on(b, 'months', 48);
  const tFocus = on(b, 'longHorizon', 44);

  const mapA = Math.max(intro * 0.72, tCity);
  const mapDim = mix(1, 0.55, tFocus);

  // --- LEFT: Abstract Glowing City Street Grid (x: 130..1030, y: 155..785) ---
  const gx0 = 155;
  const gy0 = 185;
  const cols = 4;
  const rows = 4;
  const dx = 245;
  const dy = 185;

  // Street grid lines (zero box frames, clean luminous vectors)
  for (let c = 0; c < cols; c++) {
    const x = gx0 + c * dx;
    g.line([x, gy0 - 24, x, gy0 + (rows - 1) * dy + 24], P.axis, 1.5, mapA * mapDim * 0.55, false, true);
  }
  for (let r = 0; r < rows; r++) {
    const y = gy0 + r * dy;
    g.line([gx0 - 24, y, gx0 + (cols - 1) * dx + 24, y], P.axis, 1.5, mapA * mapDim * 0.55, false, true);
  }

  // Origin home node at (col 0, row 2)
  const home: Point = [gx0, gy0 + 2 * dy];
  const favNode: Point = [gx0 + 1 * dx, gy0 + 2 * dy]; // Familiar golden restaurant
  const unk1: Point = [gx0 + 1 * dx, gy0 + 1 * dy];
  const unk2: Point = [gx0 + 2 * dx, gy0 + 0 * dy];
  const bestHidden: Point = [gx0 + 3 * dx, gy0 + 1 * dy]; // True hidden peak restaurant!

  // Dim neutral intersections
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      g.dot(gx0 + c * dx, gy0 + r * dy, 4.5, P.gloss, mapA * mapDim * 0.45);
    }
  }

  // Home marker
  drawCirclePoly(g, home[0], home[1], 14, {
    fill: P.white,
    line: P.white,
    st: 2,
    a: mapA * mapDim,
    fillAlpha: 0.28,
    glow: 8,
    main: true,
  });

  // Familiar Exploitation Node (Gold #FFD43B) with steady warm halo
  const exA = Math.max(mapA * 0.65, tExploit) * mapDim;
  drawCirclePoly(g, favNode[0], favNode[1], 36, {
    fill: P.gold,
    line: P.gold,
    st: 2.2,
    a: exA,
    fillAlpha: 0.16,
    glow: tExploit * 12,
    main: true,
  });
  drawRing(g, favNode[0], favNode[1], 52, P.gold, {st: 1.6, a: exA * 0.55, glow: 6});
  drawGlowDot(g, favNode[0], favNode[1], 11, P.gold, {a: exA, glow: 14});
  safeText(g, 'Exploitation', favNode[0], favNode[1] + 78, 24, 'anchor', {
    color: P.gold,
    a: exA,
    weight: 700,
  });

  // Repeated exploitation loop from home -> familiar node
  if (tExploit > 0.01) {
    g.bezier(
      [home[0] + 16, home[1] - 8],
      [mix(home[0], favNode[0], 0.5), home[1] - 58],
      [mix(home[0], favNode[0], 0.5), favNode[1] - 58],
      [favNode[0] - 20, favNode[1] - 10],
      P.gold,
      {st: 3.4, a: exA * 0.92, t: tExploit, arrow: true, glow: 10, main: true},
    );
    g.bezier(
      [favNode[0] - 20, favNode[1] + 10],
      [mix(home[0], favNode[0], 0.5), favNode[1] + 54],
      [mix(home[0], favNode[0], 0.5), home[1] + 54],
      [home[0] + 16, home[1] + 8],
      P.gold,
      {st: 2.4, a: exA * 0.65, t: tExploit, arrow: true, dashed: true},
    );
  }

  // Unfamiliar Exploration Nodes with shrinking dashed cyan uncertainty discs
  const probe1 = ease(clamp(tExplore * 1.4));
  const probe2 = ease(clamp(tGather * 1.3));
  const probe3 = ease(clamp((tGather - 0.35) / 0.65));

  const unkSpecs: readonly {pt: Point; probe: number; isPeak: boolean}[] = [
    {pt: unk1, probe: probe1, isPeak: false},
    {pt: unk2, probe: probe2, isPeak: false},
    {pt: bestHidden, probe: probe3, isPeak: true},
  ];

  unkSpecs.forEach(({pt, probe, isPeak}) => {
    const uncR = mix(56, 20, probe);
    const uncA = mapA * mapDim * mix(0.88, 0.22, probe);
    drawDashedRing(g, pt[0], pt[1], uncR, P.cyan, {st: 2.2, a: uncA, glow: 6, main: true});
    const [cOld, cNew] = crossfade(isPeak ? probe : 0);
    if (cOld > 0.01) {
      drawGlowDot(g, pt[0], pt[1], 9, P.cyan, {a: mapA * mapDim * cOld, glow: 10});
    }
    if (cNew > 0.01) {
      drawCirclePoly(g, pt[0], pt[1], 38, {
        fill: P.green,
        line: P.green,
        st: 2.8,
        a: mapA * mapDim * cNew,
        fillAlpha: 0.24,
        glow: 16,
        main: true,
      });
      drawGlowDot(g, pt[0], pt[1], 12, P.green, {a: mapA * mapDim * cNew, glow: 18});
    }
  });

  // Exploratory probing arcs
  if (probe1 > 0.01) {
    g.bezier(home, [home[0] + 40, unk1[1] + 40], [unk1[0] - 80, unk1[1] + 20], unk1, P.cyan, {
      st: 3.0,
      a: mapA * mapDim * 0.9,
      t: probe1,
      arrow: true,
      glow: 10,
      main: true,
    });
  }
  if (probe2 > 0.01) {
    g.bezier(unk1, [unk1[0] + 80, unk2[1] + 45], [unk2[0] - 90, unk2[1] + 10], unk2, P.cyan, {
      st: 3.0,
      a: mapA * mapDim * 0.9,
      t: probe2,
      arrow: true,
      glow: 10,
      main: true,
    });
  }
  if (probe3 > 0.01) {
    g.bezier(unk2, [unk2[0] + 110, unk2[1] + 20], [bestHidden[0] - 90, bestHidden[1] - 60], bestHidden, P.green, {
      st: 3.6,
      a: mapA * mapDim * 0.95,
      t: probe3,
      arrow: true,
      glow: 14,
      main: true,
    });
    safeText(g, 'Higher Return', bestHidden[0] - 12, bestHidden[1] - 62, 22, 'anchor', {
      color: P.green,
      a: probe3 * mapDim,
      weight: 700,
    });
  }

  safeText(g, 'Exploration', unk2[0], unk2[1] - 74, 24, 'anchor', {
    color: P.cyan,
    a: Math.max(mapA * 0.55, tExplore) * mapDim,
    weight: 700,
  });

  // --- RIGHT: Long-Horizon Cumulative Return Curve (x: 1140..1830, y: 175..780) ---
  const plotA = Math.max(intro * 0.55, tExplore * 0.85, tMonths);
  const ax = createAxes2D({
    x0: 1155,
    y0: 745,
    x1: 1810,
    y1: 205,
    xRange: [0, 12],
    yRange: [0, 100],
  });
  drawAxes2D(g, ax, {
    a: plotA,
    xTicks: [0, 4, 8, 12],
    yTicks: [25, 50, 75],
    xFmt: v => `${v}m`,
    yFmt: () => '',
    gridAlpha: 0.14,
    axisColor: P.gloss,
    xGlowColor: tFocus > 0.01 ? P.green : undefined,
    xGlow: tFocus * 0.8,
    main: true,
  });
  safeText(g, 'Cumulative Return', 1155, 162, 23, 'anchor', {
    color: P.white,
    a: plotA,
    align: 'left',
  });

  const curveT = Math.max(intro * 0.45, tExploit * 0.55, tMonths);
  // Exploitation steady moderate line
  drawCurve2D(g, ax, m => 5.2 * m, {
    color: P.gold,
    st: 3.2,
    a: plotA * mix(0.92, 0.55, tFocus),
    t: curveT,
    glow: 7,
    main: true,
  });
  // Exploration dips briefly while probing months 0..2.5, then overtakes sharply
  const exploreReturn = (m: number) => (m < 2.2 ? 3.2 * m : 7.04 + 8.9 * (m - 2.2));
  drawCurve2D(g, ax, exploreReturn, {
    color: P.green,
    st: 4.0,
    a: plotA,
    t: Math.max(tExplore * 0.45, tMonths),
    glow: mix(10, 18, tFocus),
    main: true,
  });

  // Crossover & long-horizon callout
  const crossM = 3.38;
  if (tMonths > 0.05) {
    drawProbe2D(g, ax, crossM, exploreReturn(crossM), {
      a: tMonths * 0.78,
      vProgress: tMonths,
      color: P.cyan,
      glow: 8,
    });
    safeText(g, 'Long-Horizon Gain', 1805, ax.py(exploreReturn(11.6)) - 34, 22, 'anchor', {
      color: P.green,
      a: tMonths,
      align: 'right',
      weight: 700,
    });
    safeText(g, 'Myopic Baseline', 1805, ax.py(5.2 * 11.6) + 34, 21, 'gloss', {
      color: P.gold,
      a: tMonths * 0.9,
      align: 'right',
    });
  }
}

// ===========================================================================
// s04 (2532f) — HERO 3D cinema3d.ts SCENE: Quadruped Trial-and-Error & Scalar Reward Loop
// ===========================================================================
function scene04(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tSup = on(b, 'sup', 38);
  const tRob = on(b, 'robot', 46);
  const tRew = on(b, 'reward', 42);
  const tPos = on(b, 'pos', 38);
  const tNeg = on(b, 'neg', 38);
  const tTrial = on(b, 'trial', 42);
  const tReinf = on(b, 'reinforce', 44);

  // --- Phase 1 Left Panel: Supervised (x, y) pairs fading cleanly away as robot arrives ---
  const supOut = off(b, 'robot', 44);
  const supA = Math.max(intro * 0.72, tSup) * supOut;
  if (supA > 0.008) {
    safeText(g, 'Supervised Labels', 290, 270, 25, 'anchor', {color: P.gloss, a: supA});
    const pairYs = [360, 445, 530];
    pairYs.forEach((py, idx) => {
      const k = idx + 1;
      drawCirclePoly(g, 190, py, 24, {
        fill: P.blue,
        line: P.lightCyan,
        st: 2.0,
        a: supA * 0.9,
        fillAlpha: 0.16,
        main: true,
      });
      drawCirclePoly(g, 390, py, 24, {
        fill: P.gold,
        line: P.gold,
        st: 2.0,
        a: supA * 0.9,
        fillAlpha: 0.16,
        main: true,
      });
      g.line([218, py, 360, py], P.gloss, 2.2, supA * 0.85, true);
      g.tex(`x_${k}`, 190, py, 24, 'formula', {color: P.white, a: supA});
      g.tex(`y_${k}`, 390, py, 24, 'formula', {color: P.gold, a: supA});
    });
  }

  // --- UPPER CLOSED-LOOP INTERACTION CIRCUIT (y: 84..190, x: 250..1670) ---
  const loopA = Math.max(intro * 0.55, tRob * 0.85, tRew);
  const loopNodes: readonly {label: string; x: number; col: string}[] = [
    {label: 'Agent', x: 340, col: P.cyan},
    {label: 'Action', x: 750, col: P.lightCyan},
    {label: 'World', x: 1165, col: P.blue},
    {label: 'Reward', x: 1580, col: P.gold},
  ];
  // Forward arrows between loop nodes
  for (let i = 0; i < loopNodes.length - 1; i++) {
    const xA = loopNodes[i].x + 76;
    const xB = loopNodes[i + 1].x - 76;
    g.line([xA, 128, xB, 128], P.gloss, 2.4, loopA * 0.88, true, true);
  }
  // Feedback return arc from Reward back to Agent (Update)
  g.bezier([1580, 158], [1340, 214], [580, 214], [340, 158], P.green, {
    st: 2.8,
    a: Math.max(loopA * 0.45, tRew * 0.92),
    t: Math.max(loopA * 0.7, tRew),
    arrow: true,
    glow: tReinf * 12,
    main: true,
  });
  safeText(g, 'Update', 960, 224, 21, 'anchor', {
    color: P.green,
    a: Math.max(loopA * 0.4, tRew * 0.92),
  });

  loopNodes.forEach(n => {
    const hi = n.label === 'Reward' ? Math.max(loopA * 0.7, tRew) : loopA;
    g.rect([n.x - 70, 102, 140, 52], n.col, 2.2, hi * 0.92, true, false, n.label === 'Reward' ? tRew * 10 : 4);
    safeText(g, n.label, n.x, 128, 23, 'anchor', {color: n.col, a: hi, weight: 700});
  });

  if (tRew > 0.005) {
    g.tex(`r_t \\in \\mathbb{R}`, 1742, 128, 26, 'formula', {
      color: P.gold,
      a: clamp(tRew * 2.2),
      write: tRew,
      glow: 8,
    });
  }

  // --- MAIN HERO 3D STAGE (cinema3d.ts): Virtual Ground + Reward Surface + Wireframe Quadruped ---
  const stage3dA = Math.max(intro * 0.65, tRob);
  // Smooth deterministic yaw shift that settles cleanly before final hold
  const yawProg = ease(clamp((b.frame - 200) / 1900));
  const cam = makeCam3D({
    yaw: mix(-0.56, -0.34, yawProg),
    pitch: 0.39,
    dist: 6.6,
    cx: mix(1040, 960, tRob),
    cy: 505,
    scale: 920,
    target: [0, 0, 0.35],
  });

  // 3D Virtual Floor Grid (spans wide & tall across canvas, safely above y=850!)
  drawGrid3D(g, cam, {
    xRange: [-3.2, 3.2],
    yRange: [-1.4, 1.4],
    z: 0,
    stepX: 0.64,
    stepY: 0.56,
    color: P.blue,
    borderColor: P.cyan,
    a: stage3dA * 0.34,
    borderAlpha: stage3dA * 0.85,
    st: 1.3,
    main: true,
  });

  // Translucent 3D Reward-Field Terrain Strip along the back edge (adds rich 3D depth)
  const surfA = Math.max(stage3dA * 0.35, tRew * 0.62);
  drawSurface3D(
    g,
    cam,
    (u, v) => 0.14 + 0.42 * Math.exp(-((u - 1.8) * (u - 1.8)) / 2.2) * Math.exp(-((v - 0.95) * (v - 0.95)) / 0.25),
    [-2.9, 2.9],
    [0.58, 1.32],
    {
      nu: 20,
      nv: 7,
      color: P.green,
      color2: P.cyan,
      wireColor: P.lightCyan,
      wireSt: 0.65,
      a: surfA,
      shadeStrength: 0.52,
      yMaxScreen: 865,
      main: true,
    },
  );

  // Quadruped kinematics along x-track:
  // Early exploration (0..1760): moves slightly forward, stumbles near neg (1764..2010),
  // then strides cleanly forward in trial/reinforce (2070..2532)
  const stumbleWindow = on(b, 'neg', 26) * off(b, 'trial', 34);
  const strideProg = ease(clamp((b.frame - 1960) / 520));
  const earlyWalk = ease(clamp((b.frame - 800) / 860));
  const botX = mix(-1.85, -0.35, earlyWalk) + mix(0, 2.35, strideProg) - stumbleWindow * 0.22;
  const botY = -0.15;
  const bodyZ = mix(0.82, 0.36, stumbleWindow);
  const pitchTilt = stumbleWindow * 0.36; // pitches forward during stumble
  const gaitPhase = b.frame * 0.11;

  // Helper to transform robot-local point to world 3D
  const toWorld = (lx: number, ly: number, lz: number): Vec3 => {
    const cp = Math.cos(pitchTilt);
    const sp = Math.sin(pitchTilt);
    const rx = lx * cp + lz * sp;
    const rz = -lx * sp + lz * cp;
    return [botX + rx, botY + ly, Math.max(0.02, bodyZ + rz)];
  };

  // Wireframe torso box vertices (length 1.16, width 0.56, height 0.24)
  const hx = 0.58;
  const hy = 0.28;
  const hz = 0.12;
  const corners: Vec3[] = [
    toWorld(-hx, -hy, -hz),
    toWorld(hx, -hy, -hz),
    toWorld(hx, hy, -hz),
    toWorld(-hx, hy, -hz),
    toWorld(-hx, -hy, hz),
    toWorld(hx, -hy, hz),
    toWorld(hx, hy, hz),
    toWorld(-hx, hy, hz),
  ];
  const edges: readonly [number, number][] = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];

  // Smooth body color crossfade: cyan normally, coral tint during stumble, emerald tint when reinforced
  const [normA, failTint] = crossfade(stumbleWindow);
  const [preReinf, postReinf] = crossfade(tReinf);
  const drawEdge3D = (pA: Vec3, pB: Vec3, col: string, st: number, a: number, glow = 0) => {
    if (a <= 0.008) return;
    const pa = cam.project(pA);
    const pb = cam.project(pB);
    if (pa.visible && pb.visible && pa.y <= 872 && pb.y <= 872) {
      g.line([pa.x, pa.y, pb.x, pb.y], col, st, a, false, true, false, glow);
    }
  };

  for (const [i, j] of edges) {
    drawEdge3D(corners[i], corners[j], P.cyan, 2.8, stage3dA * normA * preReinf * 0.95, 8);
    drawEdge3D(corners[i], corners[j], P.green, 3.0, stage3dA * normA * postReinf * 0.95, 10);
    drawEdge3D(corners[i], corners[j], P.coral, 3.0, stage3dA * failTint * 0.95, 12);
  }
  // Forward head sensor bar on front of chassis
  drawEdge3D(toWorld(hx + 0.14, -0.18, 0.04), toWorld(hx + 0.14, 0.18, 0.04), P.gold, 4.0, stage3dA * 0.95, 10);

  // Four articulated 2-segment legs (hip -> knee -> foot)
  const legSpecs: readonly {lx: number; ly: number; phaseOff: number}[] = [
    {lx: 0.44, ly: 0.26, phaseOff: 0},
    {lx: 0.44, ly: -0.26, phaseOff: Math.PI},
    {lx: -0.44, ly: 0.26, phaseOff: Math.PI},
    {lx: -0.44, ly: -0.26, phaseOff: 0},
  ];
  for (const leg of legSpecs) {
    const hip = toWorld(leg.lx, leg.ly, -hz);
    const swing = Math.sin(gaitPhase + leg.phaseOff) * (0.28 * (1 - stumbleWindow * 0.6));
    const lift = Math.max(0, Math.cos(gaitPhase + leg.phaseOff)) * 0.18 * (1 - stumbleWindow);
    const footX = hip[0] + swing * 0.72;
    const footY = hip[1];
    const footZ = Math.max(0.01, lift);
    const knee: Vec3 = [
      mix(hip[0], footX, 0.45) - 0.12,
      hip[1],
      mix(hip[2], footZ, 0.52) + 0.06,
    ];
    const foot: Vec3 = [footX, footY, footZ];
    drawEdge3D(hip, knee, P.lightCyan, 3.2, stage3dA * normA * 0.92, 6);
    drawEdge3D(knee, foot, P.white, 2.6, stage3dA * normA * 0.92, 5);
    drawEdge3D(hip, knee, P.coral, 3.2, stage3dA * failTint * 0.92, 8);
    drawEdge3D(knee, foot, P.coral, 2.6, stage3dA * failTint * 0.92, 8);

    const pHip = cam.project(hip);
    const pFoot = cam.project(foot);
    if (pHip.visible && pHip.y <= 870) drawGlowDot(g, pHip.x, pHip.y, 4.5, P.gold, {a: stage3dA * 0.9, glow: 6});
    if (pFoot.visible && pFoot.y <= 870) drawGlowDot(g, pFoot.x, pFoot.y, 4.0, P.cyan, {a: stage3dA * 0.85, glow: 6});
  }

  // Luminous 3D walked trail behind the quadruped
  const trailPts: Vec3[] = [];
  for (let i = 0; i <= 24; i++) {
    const tx = mix(-2.2, botX, i / 24);
    trailPts.push([tx, botY, 0.03]);
  }
  drawCurve3D(g, cam, trailPts, P.green, {st: 3.6, a: Math.max(tPos * 0.7, tReinf * 0.95), glow: 12});

  // Scalar Reward Pulses rising cleanly alongside the 3D trajectory (unobstructed by chassis)
  const posPulses: readonly [number, number][] = [
    [-1.65, 0.42],
    [-0.55, 0.58],
    [0.55, 0.74],
    [1.65, 0.9],
  ];
  posPulses.forEach(([px, trig], idx) => {
    const pOn = ease(clamp((Math.max(tPos * 0.65, tReinf) - trig * 0.45) / 0.35));
    if (pOn > 0.01 && px <= botX + 0.55) {
      const py = botY - 0.72;
      const base = cam.project([px, py, 0.03]);
      const top = cam.project([px, py, 0.72 + 0.14 * (idx % 2)]);
      if (base.visible && top.visible && base.y <= 855) {
        g.line([base.x, base.y, top.x, top.y], P.green, 2.2, pOn * 0.76, false, false, true, 8);
        drawRing(g, base.x, base.y, 16 * pOn, P.green, {st: 2.0, a: pOn * 0.78, glow: 8});
        safeText(g, '+1', top.x, top.y - 18, 25, 'number', {
          color: P.green,
          a: pOn * 0.98,
          weight: 700,
        });
      }
    }
  });

  // Negative scalar penalty pulse during stumble
  if (stumbleWindow > 0.02) {
    const fBase = cam.project([botX + 0.2, botY, 0.05]);
    const fTop = cam.project([botX + 0.2, botY, 1.05]);
    if (fBase.visible && fTop.visible && fBase.y <= 865) {
      drawRing(g, fBase.x, fBase.y, 34 * stumbleWindow, P.coral, {
        st: 2.8,
        a: stumbleWindow * 0.9,
        glow: 14,
      });
      safeText(g, '-1', fTop.x, fTop.y - 14, 30, 'number', {
        color: P.coral,
        a: stumbleWindow,
        weight: 700,
      });
    }
  }

  // Sparse bottom-left / bottom-right labels cleanly above y=880
  safeText(g, 'Scalar Reward', 210, 828, 24, 'anchor', {
    color: P.gold,
    a: Math.max(stage3dA * 0.4, tRew),
    align: 'left',
  });
  safeText(g, 'Trial and Error', 1710, 828, 24, 'anchor', {
    color: P.green,
    a: Math.max(stage3dA * 0.4, tTrial),
    align: 'right',
  });
}

// ===========================================================================
// s05 (2500f) — 1D Running Example Tape (1..20) & State Space Scale S
// ===========================================================================
function scene05(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tTape = on(b, 'tape', 42);
  const tGoal = on(b, 'goal', 40);
  const tStateS = on(b, 'stateS', 40);
  const tTapeS = on(b, 'tapeS', 42);
  const tRobotS = on(b, 'robotS', 44);
  const tGoS = on(b, 'goS', 44);
  const wGoSize = on(b, 'goSize', 46);

  const tapeA = Math.max(intro * 0.72, tTape);

  // Top crisp label
  safeText(g, 'State Space', 918, 92, 32, 'anchor', {
    color: P.white,
    a: Math.max(intro * 0.65, tStateS),
    align: 'right',
    weight: 700,
  });
  g.tex('S', 944, 92, 38, 'formula', {
    color: P.cyan,
    a: Math.max(intro * 0.65, tStateS),
    align: 'left',
    glow: tStateS * 10,
  });

  // --- HERO 1D LUMINOUS STATE TAPE 1..20 (x: 100..1820, y: 205..295) ---
  const nCells = 20;
  const tapeX0 = 100;
  const cellW = 82;
  const gap = 4;
  const cellH = 86;
  const tapeY = 212;

  for (let i = 0; i < nCells; i++) {
    const idx = i + 1;
    const cx = tapeX0 + i * (cellW + gap);
    const isGoal = idx === 9;
    const [normLine, goalLine] = crossfade(isGoal ? tGoal : 0);

    if (normLine > 0.01) {
      g.rect([cx, tapeY, cellW, cellH], P.blue, 1.8, tapeA * normLine * 0.75, true);
    }
    if (goalLine > 0.01) {
      g.gradRect([cx, tapeY, cellW, cellH], P.gold, P.orange, {
        dir: 'y',
        line: P.gold,
        st: 2.8,
        a: tapeA * goalLine * 0.42,
        glow: 14,
        main: true,
      });
      g.rect([cx, tapeY, cellW, cellH], P.gold, 2.8, tapeA * goalLine, true, false, 14);
    }
    safeText(g, String(idx), cx + cellW * 0.5, tapeY + cellH * 0.5, 22, 'number', {
      color: isGoal && tGoal > 0.5 ? P.gold : P.gloss,
      a: tapeA * (isGoal ? 1 : 0.88),
      weight: isGoal ? 700 : 400,
    });
  }

  // Goal Cell 9 floating beacon above cell 9
  const cell9Cx = tapeX0 + 8 * (cellW + gap) + cellW * 0.5;
  if (tGoal > 0.01) {
    drawRing(g, cell9Cx, tapeY - 38, 16, P.gold, {st: 2.4, a: tGoal * 0.92, glow: 12});
    g.line([cell9Cx, tapeY - 22, cell9Cx, tapeY - 4], P.gold, 2.0, tGoal * 0.88, true);
    safeText(g, 'Goal Cell 9', cell9Cx + 28, tapeY - 38, 23, 'anchor', {
      color: P.gold,
      a: tGoal,
      align: 'left',
      weight: 700,
    });
  }

  // Smoothly gliding cyan robot cursor on the tape (pure float, zero snap)
  const robotCell = mix(3.0, 6.2, ease(clamp((b.frame - 650) / 1100)));
  const botCx = tapeX0 + (robotCell - 1) * (cellW + gap) + cellW * 0.5;
  const botCy = tapeY + cellH + 30;
  g.poly(
    [
      [botCx, botCy - 16],
      [botCx - 16, botCy + 10],
      [botCx + 16, botCy + 10],
    ],
    {fill: P.cyan, line: P.white, st: 1.8, a: tapeA, fillAlpha: 0.85, glow: 12, main: true},
  );

  // --- LOWER THREE-SCALE STATE SPACE SHOWCASE (y: 415..835, cleanly anchored from early frame) ---
  const scaleBaseA = Math.max(intro * 0.32, tTape * 0.42);
  const col1A = Math.max(scaleBaseA, tTapeS);
  const col2A = Math.max(scaleBaseA, tRobotS);
  const col3A = Math.max(scaleBaseA, tGoS);

  // Subtle horizontal scale rail linking the three state-space regimes (guarantees full apparatus height!)
  g.line([150, 412, 1770, 412], P.axis, 1.4, Math.max(scaleBaseA, tStateS) * 0.65, false, true);
  for (const rx of [360, 960, 1555]) {
    g.line([rx, 412, rx, 444], P.axis, 1.4, Math.max(scaleBaseA, tStateS) * 0.65);
    g.dot(rx, 412, 4.5, P.lightCyan, Math.max(scaleBaseA, tStateS) * 0.85);
  }

  // Column 1 (x: 130..590): 1D Tape Discrete Indices
  safeText(g, '1D Tape', 360, 474, 24, 'anchor', {color: P.cyan, a: col1A, weight: 700});
  for (let i = 0; i < 8; i++) {
    const sx = 180 + i * 45;
    g.rect([sx, 535, 40, 42], i === 4 ? P.gold : P.cyan, 1.8, col1A * 0.85, true);
  }
  g.tex('S = \\{1, 2, \\dots, 20\\}', 360, 650, 30, 'formula', {
    color: P.white,
    a: col1A,
    write: tTapeS > 0.005 ? tTapeS : 1,
  });
  safeText(g, 'Discrete Cells', 360, 745, 22, 'gloss', {color: P.gloss, a: col1A * 0.85});

  // Column 2 (x: 680..1240): Physical Robot Continuous Joint Angles
  safeText(g, 'Physical Robot', 960, 474, 24, 'anchor', {color: P.green, a: col2A, weight: 700});
  const rPhase = clamp((b.frame - 1200) / 1200);
  const a1 = -1.15 + 0.35 * Math.sin(rPhase * Math.PI * 2);
  const a2 = 0.85 + 0.3 * Math.cos(rPhase * Math.PI * 2);
  drawArm2D(g, 905, 725, 118, 92, 0, a1, a2, 0, col2A, P.green, true);
  // Angle indicator arcs
  drawArcPath(g, 905, 725, 42, a1, 0, P.gold, {st: 2.2, a: col2A * 0.88, glow: 6});
  g.tex('\\theta_1', 968, 704, 24, 'formula', {color: P.gold, a: col2A});
  g.tex('s \\in \\mathbb{R}^d', 1085, 608, 28, 'formula', {color: P.lightCyan, a: col2A});
  safeText(g, 'Joint Angles', 960, 785, 22, 'gloss', {color: P.gloss, a: col2A * 0.85});

  // Column 3 (x: 1320..1800): 19x19 Go Board & |S| ≈ 3^361
  safeText(g, 'Board Game Go', 1555, 474, 24, 'anchor', {color: P.gold, a: col3A, weight: 700});
  const bx0 = 1435;
  const by0 = 515;
  const bSize = 234;
  const bN = 18; // 19 lines -> 18 intervals
  const bStep = bSize / bN;
  for (let i = 0; i <= bN; i++) {
    const p = i * bStep;
    const isEdge = i === 0 || i === bN;
    g.line([bx0 + p, by0, bx0 + p, by0 + bSize], isEdge ? P.gold : P.axis, isEdge ? 1.8 : 0.9, col3A * (isEdge ? 0.8 : 0.55), false, isEdge);
    g.line([bx0, by0 + p, bx0 + bSize, by0 + p], isEdge ? P.gold : P.axis, isEdge ? 1.8 : 0.9, col3A * (isEdge ? 0.8 : 0.55), false, isEdge);
  }
  // Sparse luminous Go stones on intersections
  const stones: readonly [number, number, string][] = [
    [3, 3, P.cyan], [15, 3, P.gold], [3, 15, P.gold], [15, 15, P.cyan],
    [9, 9, P.white], [6, 12, P.cyan], [12, 6, P.gold], [11, 13, P.cyan],
  ];
  stones.forEach(([sc, sr, col], idx) => {
    const sa = col3A * ease(clamp((tGoS * 3.0) - idx * 0.25 + 0.35));
    drawGlowDot(g, bx0 + sc * bStep, by0 + sr * bStep, 5.2, col, {a: sa, glow: 7});
  });

  if (wGoSize > 0.005) {
    g.tex(`|\\mathcal{S}| \\approx 3^{361}`, 1555, 795, 32, 'formula', {
      color: P.gold,
      a: clamp(wGoSize * 2.2),
      write: wGoSize,
      glow: 10,
    });
  }
}

// ===========================================================================
// s06 (2598f) — Action Set A & Stochastic Transition Dynamics P_{sa}
// ===========================================================================
function scene06(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tAct = on(b, 'actionA', 38);
  const tLr = on(b, 'lr', 38);
  const tPsa = on(b, 'psa', 44);
  const tNoise = on(b, 'noise', 42);
  const tCell7 = on(b, 'cell7', 42);
  const tP09 = on(b, 'p09', 44);
  const tP01 = on(b, 'p01', 44);
  const tP00 = on(b, 'p00', 40);
  const tSum1 = on(b, 'sum1', 42);

  // --- TOP HERO EQUATION BAND (y = 128): Strictly mutually exclusive phaseSwap! ---
  const [eq1Out, eq2In] = phaseSwap(tCell7);
  if (tPsa > 0.005 && eq1Out > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{P_{sa}(s')} = \\mathbb{P}\\bigl(s_{t+1} = s' \\mid s_t = s,\\; a_t = a\\bigr)`, 960, 128, 36, 'formula', {
      color: P.white,
      a: clamp(tPsa * 2.2) * eq1Out,
      write: tPsa,
      glow: 6,
    });
  }
  if (eq2In > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{P_{7,L}(6) = 0.9},\\quad \\textcolor{${P.gold}}{P_{7,L}(7) = 0.1},\\quad \\sum_{s' \\in S} P_{sa}(s') = 1`, 960, 128, 34, 'formula', {
      color: P.white,
      a: eq2In,
      write: 1,
      glow: tSum1 * 10,
    });
  }

  // Sparse label
  safeText(g, 'Transition Dynamics', 148, 72, 23, 'anchor', {
    color: P.gloss,
    a: Math.max(intro * 0.65, tPsa),
    align: 'left',
  });

  // --- CENTER ZOOMED TAPE SEGMENT (Cells 5, 6, 7, 8, 9; y: 455..585) ---
  const cells = [5, 6, 7, 8, 9];
  const cellW = 248;
  const gap = 22;
  const totalW = cells.length * cellW + (cells.length - 1) * gap; // 1328px -> 69.2% wide!
  const xStart = 960 - totalW * 0.5; // 296
  const cellY = 455;
  const cellH = 128;

  const cellCx = (idx: number) => xStart + idx * (cellW + gap) + cellW * 0.5;
  const c5x = cellCx(0);
  const c6x = cellCx(1);
  const c7x = cellCx(2); // 960
  const c8x = cellCx(3);
  const c9x = cellCx(4);

  cells.forEach((num, i) => {
    const x = xStart + i * (cellW + gap);
    const is7 = num === 7;
    const is6 = num === 6;
    const is9 = num === 9;
    const hi6 = is6 ? tP09 : 0;
    const hi7 = is7 ? Math.max(tAct * 0.5, tCell7) : 0;

    g.rect(
      [x, cellY, cellW, cellH],
      is9 ? P.gold : is7 ? P.white : P.blue,
      is7 ? 2.6 : 1.8,
      intro * (is7 ? 0.95 : 0.72),
      true,
      false,
      hi7 * 8,
    );
    if (hi6 > 0.01) {
      g.gradRect([x + 2, cellY + 2, cellW - 4, cellH - 4], P.cyan, P.blue, {
        dir: 'y',
        line: P.cyan,
        st: 2.4,
        a: hi6 * 0.34,
        glow: 14,
        main: true,
      });
    }
    if (is7 && tP01 > 0.01) {
      g.gradRect([x + 2, cellY + 2, cellW - 4, cellH - 4], P.gold, P.orange, {
        dir: 'y',
        line: P.gold,
        st: 2.0,
        a: tP01 * 0.2,
        glow: 8,
      });
    }
    safeText(g, String(num), x + cellW * 0.5, cellY + cellH * 0.5, 34, 'number', {
      color: is9 ? P.gold : is6 && tP09 > 0.5 ? P.cyan : P.white,
      a: intro * 0.95,
      weight: is7 || is6 ? 700 : 400,
    });
  });

  // Robot cursor sitting in Cell 7 + Action indicator a = L
  drawGlowDot(g, c7x, cellY + 26, 10, P.cyan, {a: intro, glow: 12});
  const actArrowA = Math.max(tLr * 0.85, tCell7);
  if (actArrowA > 0.01) {
    g.line([c7x - 24, cellY + 26, c7x - 94, cellY + 26], P.cyan, 3.6, actArrowA, true, true, false, 10);
    g.tex('a = L', c7x - 58, cellY - 18, 25, 'formula', {color: P.cyan, a: actArrowA});
  }

  // --- STOCHASTIC TRANSITION ARCS ABOVE CELL 7 (y: 225..450) ---
  // Thick radiant Cyan arc: 7 -> 6 with probability 0.9
  const arc09T = Math.max(tNoise * 0.35, tP09);
  if (arc09T > 0.01) {
    g.bezier(
      [c7x - 28, cellY - 6],
      [c7x - 75, 255],
      [c6x + 75, 255],
      [c6x + 18, cellY - 6],
      P.cyan,
      {st: 7.4, a: Math.max(tNoise * 0.55, tP09), t: arc09T, arrow: true, glow: 16, main: true},
    );
    g.tex('0.9', mix(c6x, c7x, 0.5), 248, 36, 'number', {
      color: P.cyan,
      a: tP09,
      glow: 10,
    });
  }

  // Fine Gold self-loop arc: 7 -> 7 with probability 0.1
  const arc01T = Math.max(tNoise * 0.3, tP01);
  if (arc01T > 0.01) {
    g.bezier(
      [c7x + 18, cellY - 6],
      [c7x + 110, 275],
      [c7x - 40, 275],
      [c7x + 6, cellY - 6],
      P.gold,
      {st: 3.4, a: Math.max(tNoise * 0.5, tP01), t: arc01T, arrow: true, glow: 10, main: true},
    );
    g.tex('0.1', c7x + 62, 290, 30, 'number', {
      color: P.gold,
      a: tP01,
      glow: 8,
    });
  }

  // Dim zero-probability dashed arcs to cells 5, 8, 9
  if (tP00 > 0.01) {
    g.bezier([c7x - 36, cellY - 6], [c6x, 215], [c5x + 80, 230], [c5x + 14, cellY - 6], P.axis, {
      st: 1.6,
      a: tP00 * 0.65,
      t: tP00,
      dashed: true,
      arrow: true,
    });
    g.bezier([c7x + 34, cellY - 6], [c7x + 90, 325], [c8x - 75, 325], [c8x - 12, cellY - 6], P.axis, {
      st: 1.6,
      a: tP00 * 0.65,
      t: tP00,
      dashed: true,
      arrow: true,
    });
    g.bezier([c7x + 42, cellY - 6], [c8x, 225], [c9x - 90, 235], [c9x - 14, cellY - 6], P.axis, {
      st: 1.6,
      a: tP00 * 0.65,
      t: tP00,
      dashed: true,
      arrow: true,
    });
    safeText(g, '0', c5x + 86, 268, 22, 'number', {color: P.gloss, a: tP00 * 0.8});
    safeText(g, '0', mix(c7x, c8x, 0.55), 336, 22, 'number', {color: P.gloss, a: tP00 * 0.8});
    safeText(g, '0', c9x - 84, 268, 22, 'number', {color: P.gloss, a: tP00 * 0.8});
  }

  // --- BOTTOM PROBABILITY MASS DISTRIBUTION BARS ALIGNED UNDER CELLS (y: 635..820) ---
  const barBaseY = 808;
  const barMaxH = 148;
  const barA = Math.max(intro * 0.45, tPsa * 0.72, tP09);
  g.line([xStart - 16, barBaseY, xStart + totalW + 16, barBaseY], P.gloss, 2.0, barA * 0.85, false, true);

  const probs = [0, 0.9 * Math.max(tPsa * 0.55, tP09), 0.1 * Math.max(tPsa * 0.55, tP01), 0, 0];
  probs.forEach((pVal, i) => {
    const cx = cellCx(i);
    const bw = 96;
    const bh = Math.max(4, pVal * barMaxH);
    const is6 = i === 1;
    const is7 = i === 2;
    const fill1 = is6 ? P.cyan : is7 ? P.gold : P.axis;
    const fill2 = is6 ? P.blue : is7 ? P.orange : P.axis;
    g.gradRect([cx - bw * 0.5, barBaseY - bh, bw, bh], fill1, fill2, {
      dir: 'y',
      line: is6 ? P.cyan : is7 ? P.gold : P.axis,
      st: 1.8,
      a: barA * (is6 || is7 ? 0.92 : 0.45),
      glow: is6 ? tP09 * 12 : is7 ? tP01 * 8 : 0,
      main: true,
    });
    const labelStr = is6 ? '0.9' : is7 ? '0.1' : '0.0';
    safeText(g, labelStr, cx, barBaseY + 28, 22, 'number', {
      color: is6 ? P.cyan : is7 ? P.gold : P.gloss,
      a: barA * (is6 || is7 ? 1 : 0.7),
    });
  });

  if (tSum1 > 0.01) {
    safeText(g, 'Total = 1.0', xStart + totalW + 24, barBaseY - 70, 23, 'anchor', {
      color: P.green,
      a: tSum1,
      align: 'left',
      weight: 700,
    });
  }
}

// ===========================================================================
// s07 (2681f) — DESIGNATED COTTON-PAPER PLATE #1: MDP & Discounted Return
// 300gsm Arches archival cotton rag + PAPER_INK + watercolor wash + fountain pen
// ===========================================================================
function scene07(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const wTuple = on(b, 'tuple', 50);
  const tS = on(b, 'setS', 36);
  const tA = on(b, 'setA', 36);
  const tP = on(b, 'transP', 38);
  const tGam = on(b, 'gamma', 40);
  const tRew = on(b, 'rewardR', 40);
  const tS0 = on(b, 's0', 38);
  const tA0 = on(b, 'a0', 38);
  const tS1 = on(b, 's1', 38);
  const tA1 = on(b, 'a1', 38);
  const tCycle = on(b, 'cycle', 42);
  const wPayoff = on(b, 'payoff', 50);
  const tSum = on(b, 'sumExpr', 40);

  // Tactile 300gsm cotton sheet physical settle over first 44f, then 100% locked identity (0 shimmer!)
  const settle = ease(clamp(b.frame / 44));
  if (settle < 0.9999) {
    g.camera(mix(1.012, 1.0, settle), 0, mix(-6, 0, settle), [960, 464]);
  }

  // 300gsm Arches archival cotton sheet: x ∈ [140, 1780] (85.4% wide), y ∈ [86, 842] (84.9% high)
  g.paper([140, 86, 1640, 756], intro, 22917);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;
  const colS = PAPER_INK.prussian;
  const colA = PAPER_INK.emerald;
  const colP = PAPER_INK.iris;
  const colG = PAPER_INK.ochre;
  const colR = PAPER_INK.vermilion;

  // --- Masthead + Hand-Ruled Double Booktabs Rule ---
  safeText(g, 'Markov Decision Process & Discounted Return', 960, 134, 30, 'anchor', {
    color: ink,
    a: intro * 0.96,
    weight: 700,
  });
  g.booktabsRule(216, 1704, 168, ruleInk, {
    a: intro * 0.84,
    t: ease(clamp(b.frame / 46)),
    double: true,
    seed: 1701,
  });

  // --- UPPER SECTION (y: 196..378): The Formal 5-Tuple + Layered Watercolor Washes ---
  const tupleTex =
    `\\mathcal{M} = \\Bigl(` +
    `\\textcolor{${colS}}{S},\\; ` +
    `\\textcolor{${colA}}{A},\\; ` +
    `\\textcolor{${colP}}{\\{P_{sa}\\}},\\; ` +
    `\\textcolor{${colG}}{\\gamma},\\; ` +
    `\\textcolor{${colR}}{R}` +
    `\\Bigr)`;
  const tupleY = 236;
  const tupleSize = 48;

  // Soft watercolor wash behind the 5-tuple once written
  if (wTuple > 0.55) {
    const washP = ease((wTuple - 0.55) / 0.45);
    const m = measureTex(tupleTex, tupleSize);
    g.watercolor([960 - m.width * 0.5 - 24, tupleY - 34, m.width + 48, 68], PAPER_INK.prussianWash, {
      a: 0.32 * washP,
      t: washP,
      style: 'wash',
      seed: 1705,
      pooling: 0.82,
    });
  }
  if (wTuple > 0.005) {
    g.tex(tupleTex, 960, tupleY, tupleSize, 'formula', {
      color: ink,
      a: clamp(wTuple * 2.2),
      write: wTuple,
      ink: 'fountain',
    });
  }

  // 5-Column Archival Legend Row with targeted watercolor underline strips (y: 306..362)
  const items: readonly {
    title: string;
    subTex: string;
    x: number;
    col: string;
    wash: string;
    t: number;
    seed: number;
  }[] = [
    {title: 'State Set', subTex: 'S', x: 320, col: colS, wash: PAPER_INK.prussianWash, t: tS, seed: 1711},
    {title: 'Action Set', subTex: 'A', x: 640, col: colA, wash: PAPER_INK.emeraldWash, t: tA, seed: 1712},
    {title: 'Transitions', subTex: 'P_{sa}(s\')', x: 960, col: colP, wash: PAPER_INK.irisWash, t: tP, seed: 1713},
    {title: 'Discount', subTex: '\\gamma \\in [0, 1)', x: 1280, col: colG, wash: PAPER_INK.ochreWash, t: tGam, seed: 1714},
    {title: 'Reward', subTex: 'R : S \\to \\mathbb{R}', x: 1600, col: colR, wash: PAPER_INK.vermilionWash, t: tRew, seed: 1715},
  ];
  items.forEach(it => {
    const a = Math.max(intro * 0.22, it.t);
    if (it.t > 0.01) {
      g.watercolor([it.x - 105, 294, 210, 68], it.wash, {
        a: it.t * 0.34,
        t: it.t,
        style: 'wash',
        seed: it.seed,
        pooling: 0.78,
      });
    }
    safeText(g, it.title, it.x, 312, 21, 'anchor', {color: it.col, a, weight: 700});
    g.tex(it.subTex, it.x, 348, 24, 'formula', {color: ink, a, ink: 'fountain'});
  });

  // --- MIDDLE SECTION (y: 392..598): Hand-Inked Stochastic Trajectory Chain ---
  g.booktabsRule(216, 1704, 392, ruleInk, {
    a: intro * 0.56,
    t: ease(clamp((b.frame - 22) / 48)),
    double: false,
    seed: 1721,
  });

  const trajY = 496;
  const sXs = [330, 665, 1000, 1335];
  const nodeR = 32;
  const nodeTriggers = [
    Math.max(intro * 0.2, tS0),
    Math.max(intro * 0.16, tS1),
    Math.max(intro * 0.14, tCycle),
    Math.max(intro * 0.12, tCycle),
  ];

  // Hand-drawn ink arcs between consecutive states
  const arcTriggers = [tA0, tA1, tCycle];
  const arcSpecs: readonly {act: {latex: string}; prob: {latex: string}}[] = [
    {act: {latex: 'a_0'}, prob: {latex: 'P_{s_0 a_0}'}},
    {act: {latex: 'a_1'}, prob: {latex: 'P_{s_1 a_1}'}},
    {act: {latex: 'a_2'}, prob: {latex: 'P_{s_2 a_2}'}},
  ];

  for (let i = 0; i < 3; i++) {
    const x0 = sXs[i] + nodeR + 8;
    const x1 = sXs[i + 1] - nodeR - 8;
    const midX = (x0 + x1) * 0.5;
    const tArc = Math.max(intro * 0.14, arcTriggers[i]);
    g.inkBezier(
      [x0, trajY - 8],
      [mix(x0, x1, 0.34), trajY - 52],
      [mix(x0, x1, 0.66), trajY - 52],
      [x1, trajY - 8],
      colA,
      {st: 2.6, a: tArc * 0.92, t: tArc, arrow: true, seed: 1730 + i, wobble: 0.75, wetTip: true},
    );
    g.tex(arcSpecs[i].act.latex, midX, trajY - 62, 26, 'formula', {color: colA, a: tArc, ink: 'fountain'});
    g.tex(arcSpecs[i].prob.latex, midX, trajY + 12, 21, 'formula', {color: colP, a: tArc * 0.88, ink: 'fountain'});
  }
  // Continuation arrow & dots to the right
  const contA = Math.max(intro * 0.12, tCycle);
  g.inkLine([sXs[3] + nodeR + 10, trajY, 1545, trajY], sepia, {
    st: 2.2,
    a: contA * 0.85,
    t: contA,
    arrow: true,
    dashed: true,
    seed: 1739,
  });
  g.tex('\\cdots', 1586, trajY, 30, 'formula', {color: sepia, a: contA});

  // State nodes s_0, s_1, s_2, s_3 with soft watercolor wash & reward ticks underneath
  const rewSpecs: readonly {latex: string}[] = [
    {latex: 'R(s_0)'},
    {latex: '\\gamma R(s_1)'},
    {latex: '\\gamma^2 R(s_2)'},
    {latex: '\\gamma^3 R(s_3)'},
  ];
  sXs.forEach((sx, i) => {
    const a = nodeTriggers[i];
    g.watercolor([sx - 36, trajY - 36, 72, 72], PAPER_INK.prussianWash, {
      a: a * 0.42,
      t: a,
      style: 'wash',
      seed: 1740 + i,
      pooling: 0.85,
    });
    drawRing(g, sx, trajY, nodeR, colS, {st: 2.5, a: a * 0.92, glow: 0, segs: 36});
    g.tex(`s_${i}`, sx, trajY, 28, 'formula', {color: ink, a, ink: 'fountain'});

    // Reward stem dropping below each state as discounted payoff is explained
    const rTickA = Math.max(a * 0.25, tSum);
    g.inkLine([sx, trajY + nodeR + 4, sx, trajY + nodeR + 30], colR, {
      st: 1.8,
      a: rTickA * 0.78,
      t: rTickA,
      seed: 1750 + i,
      wobble: 0.4,
    });
    g.tex(rewSpecs[i].latex, sx, trajY + nodeR + 50, 22, 'formula', {
      color: colR,
      a: rTickA * 0.95,
      ink: 'fountain',
    });
  });

  // --- LOWER SECTION (y: 618..775): Total Discounted Return Equation ---
  g.booktabsRule(216, 1704, 616, ruleInk, {
    a: intro * 0.56,
    t: ease(clamp((b.frame - 30) / 48)),
    double: false,
    seed: 1761,
  });

  const payoffObj = {
    latex: `\\textcolor{${colR}}{R(s_0)} + \\textcolor{${colG}}{\\gamma}\\,\\textcolor{${colR}}{R(s_1)} + \\textcolor{${colG}}{\\gamma^2}\\,\\textcolor{${colR}}{R(s_2)} + \\cdots`,
  };
  const payoffY = 700;
  const payoffSize = 44;

  if (wPayoff > 0.45) {
    const gw = ease((wPayoff - 0.45) / 0.55);
    const pm = measureTex(payoffObj.latex, payoffSize);
    g.watercolor([960 - pm.width * 0.5 - 28, payoffY - 34, pm.width + 56, 68], PAPER_INK.goldWash, {
      a: 0.45 * gw,
      t: gw,
      style: 'wash',
      seed: 1765,
      pooling: 0.85,
    });
  }
  safeText(g, 'Total Discounted Return', 960, 646, 21, 'anchor', {
    color: sepia,
    a: Math.max(intro * 0.25, wPayoff),
    weight: 700,
  });
  if (wPayoff > 0.005) {
    g.tex(payoffObj.latex, 960, payoffY, payoffSize, 'formula', {
      color: ink,
      a: clamp(wPayoff * 2.2),
      write: wPayoff,
      ink: 'fountain',
    });
  }

  // --- Scholarly Footer Attribution (bottom-right inside cotton sheet) ---
  safeText(g, 'Ma & Ng, CS229 Notes, §19.1, pp. 228–229', 1732, 812, 19, 'source', {
    color: sepia,
    a: intro * 0.9,
    align: 'right',
  });
}

// ===========================================================================
// s08 (2521f) — Reward Design, Reward Shaping & Hidden Shortcut Trap
// ===========================================================================
function scene08(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tPlus = on(b, 'rPlus', 42);
  const tMinus = on(b, 'rMinus', 42);
  const tShaping = on(b, 'shaping', 44);
  const tTunnel = on(b, 'tunnel', 46);
  const tObst = on(b, 'obstacle', 44);
  const tMis = on(b, 'misguide', 42);

  // --- LEFT / MAIN STAGE (x: 92..1148, y: 200..780): 1D Tape Reward Bars + Shaping + Tunnel ---
  const baseY = 660;
  const nCells = 12; // cells 1..12 showing cell 2 and cell 9 prominently
  const x0 = 104;
  const cellW = 76;
  const gap = 10;
  const tapeEndX = x0 + nCells * (cellW + gap) - gap; // 1126

  // Zero baseline
  g.line([x0 - 16, baseY, tapeEndX + 20, baseY], P.gloss, 2.2, intro * 0.9, false, true);

  const cellCenter = (cellNum: number) => x0 + (cellNum - 1) * (cellW + gap) + cellW * 0.5;
  const c2x = cellCenter(2);
  const c4x = cellCenter(4);
  const c9x = cellCenter(9);

  // Sparse reward bars: R(9) = +1 tall green bar; all other cells -0.1 shallow coral trough
  const greenH = 345;
  const coralH = 54;

  for (let cell = 1; cell <= nCells; cell++) {
    const cx = x0 + (cell - 1) * (cellW + gap);
    const isGoal = cell === 9;
    if (isGoal) {
      const h = greenH * Math.max(intro * 0.45, tPlus);
      g.gradRect([cx + 8, baseY - h, cellW - 16, h], P.green, P.cyan, {
        dir: 'y',
        line: P.green,
        st: 2.2,
        a: Math.max(intro * 0.7, tPlus),
        glow: tPlus * 14,
        main: true,
      });
    } else {
      const h = coralH * Math.max(intro * 0.35, tMinus);
      g.gradRect([cx + 12, baseY, cellW - 24, h], P.coral, P.orange, {
        dir: 'y',
        line: P.coral,
        st: 1.4,
        a: Math.max(intro * 0.55, tMinus) * 0.82,
        main: true,
      });
    }
    safeText(g, String(cell), cx + cellW * 0.5, baseY + coralH + 30, 21, 'number', {
      color: isGoal ? P.green : cell === 2 && tTunnel > 0.4 ? P.cyan : P.gloss,
      a: intro * 0.92,
      weight: isGoal ? 700 : 400,
    });
  }

  // Reward formula labels cleanly above/below bars
  if (tPlus > 0.005) {
    g.tex('R(9) = +1', c9x, baseY - greenH - 34, 28, 'formula', {
      color: P.green,
      a: clamp(tPlus * 2.2),
      write: tPlus,
      glow: 8,
    });
  }
  if (tMinus > 0.01) {
    g.tex('R(s) = -0.1', cellCenter(5), baseY + coralH + 74, 24, 'formula', {
      color: P.coral,
      a: tMinus * 0.92,
    });
  }

  // Smooth Golden Shaping Ramp Curve peaking at Cell 9 (shaping @ 1344)
  if (tShaping > 0.01) {
    const rampPts: Point[] = [];
    for (let k = 0; k <= 64; k++) {
      const sVal = mix(1, 12, k / 64);
      const dist = Math.abs(sVal - 9);
      const h = greenH * 0.96 * Math.exp(-0.18 * dist);
      rampPts.push([cellCenter(sVal), baseY - h]);
    }
    drawPolyGlow(g, rampPts, P.gold, {
      st: 3.8,
      a: tShaping * 0.95,
      glow: 12,
      t: tShaping,
      main: true,
    });
    safeText(g, 'Reward Shaping', cellCenter(5.5), 400, 24, 'anchor', {
      color: P.gold,
      a: tShaping,
      weight: 700,
    });
    // Misleading shaping pull arrow from cell 4 -> right
    g.line([c4x + 12, baseY - 120, c4x + 125, baseY - 148], P.gold, 3.0, tShaping * 0.9, true, false, false, 8);
  }

  // Cyan Dashed Teleporting Wormhole Arc from Cell 2 -> Cell 9 (tunnel @ 1740)
  if (tTunnel > 0.01) {
    drawRing(g, c2x, baseY - 18, 22, P.cyan, {st: 2.8, a: tTunnel, glow: 14, main: true});
    drawRing(g, c9x, baseY - 18, 22, P.cyan, {st: 2.8, a: tTunnel, glow: 14, main: true});
    g.bezier([c2x, baseY - 38], [c2x + 40, 175], [c9x - 40, 175], [c9x, baseY - 38], P.cyan, {
      st: 4.0,
      a: tTunnel * 0.95,
      t: tTunnel,
      dashed: true,
      arrow: true,
      glow: 16,
      main: true,
    });
    safeText(g, 'Hidden Shortcut', mix(c2x, c9x, 0.5), 210, 25, 'anchor', {
      color: P.cyan,
      a: tTunnel,
      weight: 700,
    });
    // Optimal leftward move arrow from cell 4 -> cell 2
    g.line([c4x - 14, baseY - 18, c2x + 30, baseY - 18], P.cyan, 3.4, tTunnel * 0.95, true, false, false, 10);
  }

  // --- RIGHT PANEL (x: 1205..1825, y: 205..790): 2D Continuous Obstacle Detour Arena ---
  const obstA = Math.max(intro * 0.26, tObst);
  const bx = 1215;
  const by = 215;
  const bw = 605;
  const bh = 545;
  g.rect([bx, by, bw, bh], P.axis, 1.6, obstA * 0.72, true);

  const startPt: Point = [bx + 85, by + bh * 0.52];
  const goalPt: Point = [bx + bw - 85, by + bh * 0.52];
  const wallX = bx + bw * 0.5;

  // Obstacle wall right across the direct line
  g.gradRect([wallX - 18, by + 130, 36, 285], P.coral, P.orange, {
    dir: 'y',
    line: P.coral,
    st: 2.2,
    a: obstA * 0.85,
    glow: tObst * 10,
    main: true,
  });

  // Start & Goal markers
  drawGlowDot(g, startPt[0], startPt[1], 11, P.cyan, {a: obstA, glow: 10});
  drawCirclePoly(g, goalPt[0], goalPt[1], 22, {
    fill: P.gold,
    line: P.gold,
    st: 2.6,
    a: obstA,
    fillAlpha: 0.22,
    glow: 12,
    main: true,
  });

  // Misguided direct shaping path colliding with wall
  if (tObst > 0.01) {
    g.line([startPt[0] + 16, startPt[1], wallX - 24, startPt[1]], P.gold, 3.2, tObst * 0.92, true, false, true, 8);
    safeText(g, 'Blocked', wallX - 90, startPt[1] - 32, 22, 'anchor', {
      color: P.coral,
      a: Math.max(tObst * 0.7, tMis),
    });

    // True optimal green detour sweeping cleanly above the obstacle wall
    g.bezier(
      [startPt[0], startPt[1] - 16],
      [bx + 180, by + 42],
      [bx + bw - 180, by + 42],
      [goalPt[0], goalPt[1] - 26],
      P.green,
      {st: 4.0, a: tObst * 0.96, t: tObst, arrow: true, glow: 14, main: true},
    );
    safeText(g, 'Optimal Detour', wallX, by + 46, 23, 'anchor', {
      color: P.green,
      a: tObst,
      weight: 700,
    });
  }
  safeText(g, 'Obstacle Trap', bx + bw * 0.5, by + bh + 34, 23, 'anchor', {
    color: P.gloss,
    a: obstA * 0.9,
  });
}

// ===========================================================================
// s09 (2494f) — Discount Factor γ & Geometric Series Convergence Box
// ===========================================================================
function scene09(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tGamIntro = on(b, 'gammaIntro', 42);
  const tG99 = on(b, 'g99', 40);
  const tEcon = on(b, 'econ', 44);
  const tToday = on(b, 'today', 40);
  const tMath = on(b, 'math', 44);
  const tFinite = on(b, 'finite', 44);
  const wBound = on(b, 'boundM', 50);
  const tGeom = on(b, 'geom', 46);
  const tFormula = on(b, 'formula', 42);

  // --- TOP HERO EQUATION BAND (y = 128): Strictly mutually exclusive phaseSwap ---
  const [phase1Out, phase2In] = phaseSwap(tMath);
  if (tGamIntro > 0.005 && phase1Out > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\gamma} \\in [0, 1),\\qquad \\textcolor{${P.gold}}{\\gamma = 0.99}`, 960, 128, 40, 'formula', {
      color: P.white,
      a: clamp(tGamIntro * 2.2) * phase1Out,
      write: tGamIntro,
      glow: tG99 * 10,
    });
  }
  if (wBound > 0.005) {
    g.tex(`\\left|\\sum_{t=0}^{\\infty} \\textcolor{${P.gold}}{\\gamma^t} R(s_t)\\right| \\le \\textcolor{${P.cyan}}{M} \\sum_{t=0}^{\\infty} \\textcolor{${P.gold}}{\\gamma^t} = \\frac{\\textcolor{${P.cyan}}{M}}{1 - \\textcolor{${P.gold}}{\\gamma}}`, 960, 128, 36, 'formula', {
      color: P.white,
      a: clamp(wBound * 2.2) * Math.max(phase2In, wBound),
      write: wBound,
      glow: tFormula * 12,
    });
  }

  // --- LEFT / CENTER STAGE (x: 110..1285, y: 265..805): Geometric Decay Step Columns ---
  const ax = createAxes2D({
    x0: 145,
    y0: 785,
    x1: 1255,
    y1: 270,
    xRange: [0, 15],
    yRange: [0, 1.15],
  });
  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [0, 2, 4, 6, 8, 10, 12, 14],
    yTicks: [0.5, 1.0],
    xFmt: v => `t=${v}`,
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.14,
    axisColor: P.gloss,
    main: true,
  });

  // Visual decay ratio smoothly glides from 0.84 (crisp staircase) toward 0.88 during math proof
  const gammaVis = mix(0.84, 0.86, tEcon);
  const colW = 54;
  for (let t = 0; t <= 14; t++) {
    const val = Math.pow(gammaVis, t);
    const barAppear = ease(clamp(intro * 2.0 - t * 0.05));
    const sx = ax.px(t);
    const sy = ax.py(val);
    const bh = Math.max(2, ax.y0 - sy);
    if (barAppear > 0.01) {
      g.gradRect([sx - colW * 0.36, sy, colW * 0.72, bh], P.gold, P.orange, {
        dir: 'y',
        line: P.gold,
        st: 1.5,
        a: barAppear * mix(0.86, 0.72, t / 14),
        glow: t === 0 ? 12 : 4,
        main: true,
      });
    }
  }

  // Smooth continuous exponential decay envelope y = gamma^t
  drawCurve2D(g, ax, x => Math.pow(gammaVis, x), {
    color: P.gold,
    st: 3.6,
    a: Math.max(intro * 0.7, tGamIntro),
    t: Math.max(intro * 0.8, tGamIntro),
    glow: 12,
    main: true,
  });

  // Step labels 1, \gamma, \gamma^2, \gamma^3 above first 4 columns (offset cleanly right of Y-axis for t=0)
  const stepSpecs: readonly {latex: string}[] = [
    {latex: '1'},
    {latex: '\\gamma'},
    {latex: '\\gamma^2'},
    {latex: '\\gamma^3'},
  ];
  stepSpecs.forEach((spec, i) => {
    const sx = ax.px(i) + (i === 0 ? 18 : 0);
    const sy = ax.py(Math.pow(gammaVis, i)) - (i === 0 ? 22 : 28);
    g.tex(spec.latex, sx, sy, 23, 'formula', {color: P.gold, a: Math.max(intro * 0.6, tGamIntro)});
  });

  // Economic intuition callouts ($1 today vs future), fading out smoothly before math cap arrives
  const econCallA = tToday * off(b, 'math', 36);
  if (econCallA > 0.01) {
    drawProbe2D(g, ax, 0, 1.0, {a: econCallA, vProgress: 1, color: P.green, glow: 10});
    safeText(g, '$1 Today', ax.px(0) + 18, ax.py(1.0) - 56, 22, 'anchor', {
      color: P.green,
      a: econCallA,
      align: 'left',
      weight: 700,
    });
    drawProbe2D(g, ax, 12, Math.pow(gammaVis, 12), {a: econCallA, vProgress: 1, color: P.coral, glow: 8});
    safeText(g, 'Far Future', ax.px(12), ax.py(Math.pow(gammaVis, 12)) - 42, 22, 'anchor', {
      color: P.coral,
      a: econCallA,
    });
  }

  // Horizontal reward bound cap |R(s_t)| <= M (boundM @ 1782)
  if (wBound > 0.01) {
    const capY = ax.py(1.05);
    g.line([ax.x0, capY, ax.x1, capY], P.cyan, 2.6, wBound * 0.9, false, true, true, 10);
    g.tex('|R(s_t)| \\le M', ax.x1 - 12, capY - 28, 26, 'formula', {
      color: P.cyan,
      a: wBound,
      align: 'right',
      glow: 8,
    });
  }

  // --- RIGHT CONVERGENCE FOLDING ENVELOPE BOX (x: 1385..1815, y: 280..785) ---
  const boxA = Math.max(intro * 0.25, tFinite * 0.85, tGeom);
  const bx = 1435;
  const bw = 340;
  const bBottom = 785;
  const bMaxH = 490; // represents M / (1 - gamma)
  const bTop = bBottom - bMaxH;

  // Outer finite envelope ceiling box
  g.rect([bx, bTop, bw, bMaxH], P.cyan, 2.4, boxA * 0.92, true, false, tFormula * 12);
  g.line([bx - 22, bTop, bx + bw + 22, bTop], P.green, 3.2, Math.max(boxA * 0.5, tFormula), false, true, false, 12);

  // Stacked geometric slices folding smoothly into the finite box: heights proportional to (1 - r) * r^k
  const rStack = 0.72;
  const stackProg = Math.max(intro * 0.2, tFinite * 0.65, tGeom);
  let curY = bBottom;
  for (let k = 0; k < 9; k++) {
    const sliceFrac = (1 - rStack) * Math.pow(rStack, k);
    const sh = bMaxH * sliceFrac;
    const sOn = ease(clamp(stackProg * 4.5 - k * 0.35));
    if (sOn > 0.01 && sh > 2) {
      g.gradRect([bx + 6, curY - sh * sOn, bw - 12, Math.max(2, sh * sOn - 2)], P.gold, P.cyan, {
        dir: 'x',
        line: P.gold,
        st: 1.0,
        a: boxA * sOn * mix(0.68, 0.28, k / 9),
        main: true,
      });
    }
    curY -= sh;
  }

  // Smooth folding flow ribbon from decay columns into the finite envelope box
  if (tFinite > 0.01) {
    g.bezier([1245, 580], [1315, 580], [1355, 540], [bx - 12, 540], P.gold, {
      st: 3.4,
      a: tFinite * 0.88,
      t: tFinite,
      arrow: true,
      glow: 10,
      main: true,
    });
  }

  safeText(g, 'Finite Envelope', bx + bw * 0.5, bTop - 42, 24, 'anchor', {
    color: P.green,
    a: Math.max(boxA * 0.5, tFinite),
    weight: 700,
  });
  g.tex(`\\frac{M}{1 - \\gamma}`, bx + bw * 0.5, bBottom + 44, 30, 'formula', {
    color: P.cyan,
    a: Math.max(boxA * 0.55, tFormula),
    glow: tFormula * 8,
  });
}

// ===========================================================================
// s10 (2504f) — The Markov Property & Deterministic Policy π : S ↦ A
// ===========================================================================
function scene10(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const wMarkov = on(b, 'markov', 46);
  const tNext = on(b, 'nextS', 40);
  const tPast = on(b, 'past', 44);
  const tIrrel = on(b, 'irrel', 44);
  const wPolicy = on(b, 'policy', 46);
  const tTapePol = on(b, 'tapePol', 42);
  const tRightL = on(b, 'rightL', 40);
  const tLeftR = on(b, 'leftR', 40);

  // --- TOP MARKOV EQUATION (y = 104) ---
  if (wMarkov > 0.005) {
    g.tex(`P\\bigl(s_{t+1} \\mid \\textcolor{${P.cyan}}{s_t, a_t},\\; \\textcolor{${P.axis}}{s_{t-1}, \\dots, s_0}\\bigr) = P\\bigl(s_{t+1} \\mid \\textcolor{${P.cyan}}{s_t, a_t}\\bigr)`, 960, 104, 32, 'formula', {
      color: P.white,
      a: clamp(wMarkov * 2.2),
      write: wMarkov,
      glow: 6,
    });
  }

  // --- UPPER STAGE (x: 130..1790, y: 185..510): Markov Memorylessness Fan ---
  const stPt: Point = [960, 342];
  // Vertical dashed Markov curtain right through s_t
  g.line([stPt[0], 172, stPt[0], 510], P.cyan, 1.8, Math.max(intro * 0.4, tIrrel * 0.85), false, true, true, tIrrel * 8);

  // 4 distinct colorful incoming history curves from the left converging into s_t
  const histSpecs: readonly {p0: Point; c1: Point; c2: Point; col: string}[] = [
    {p0: [155, 200], c1: [420, 175], c2: [680, 275], col: P.purple},
    {p0: [145, 295], c1: [410, 345], c2: [665, 315], col: P.magenta},
    {p0: [150, 405], c1: [435, 375], c2: [685, 370], col: P.orange},
    {p0: [170, 488], c1: [450, 505], c2: [705, 425], col: P.green},
  ];
  const fadePast = Math.max(tPast * 0.45, tIrrel);
  const [vividA, ghostA] = crossfade(fadePast);

  histSpecs.forEach(h => {
    // Vivid history layer fading smoothly down
    if (vividA > 0.01) {
      g.bezier(h.p0, h.c1, h.c2, [stPt[0] - 38, stPt[1]], h.col, {
        st: 3.4,
        a: intro * vividA * 0.92,
        t: intro,
        glow: 8,
        main: true,
      });
      drawGlowDot(g, h.p0[0], h.p0[1], 6.5, h.col, {a: intro * vividA * 0.9, glow: 8});
    }
    // Ultra-dim neutral ghost layer after Markov memorylessness kicks in
    if (ghostA > 0.01) {
      g.bezier(h.p0, h.c1, h.c2, [stPt[0] - 38, stPt[1]], P.axis, {
        st: 2.0,
        a: intro * ghostA * 0.28,
        dashed: true,
        main: true,
      });
      g.dot(h.p0[0], h.p0[1], 4.5, P.axis, intro * ghostA * 0.35);
    }
  });

  safeText(g, 'Past History', 345, 168, 22, 'gloss', {
    color: P.gloss,
    a: intro * mix(0.88, 0.32, fadePast),
  });

  // 3 invariant luminous outgoing future branches fanning right from s_t
  const futSpecs: readonly {p1: Point; c1: Point; c2: Point; col: string; st: number; label: string}[] = [
    {p1: [1755, 222], c1: [1255, 305], c2: [1485, 225], col: P.cyan, st: 4.4, label: '0.6'},
    {p1: [1770, 342], c1: [1265, 342], c2: [1500, 342], col: P.lightCyan, st: 3.4, label: '0.3'},
    {p1: [1755, 462], c1: [1255, 378], c2: [1485, 458], col: P.gold, st: 2.6, label: '0.1'},
  ];
  const futA = Math.max(intro * 0.72, tNext);
  futSpecs.forEach(f => {
    g.bezier([stPt[0] + 40, stPt[1]], f.c1, f.c2, f.p1, f.col, {
      st: f.st,
      a: futA * 0.94,
      t: Math.max(intro * 0.85, tNext),
      arrow: true,
      glow: mix(8, 14, tIrrel),
      main: true,
    });
    drawGlowDot(g, f.p1[0], f.p1[1], 8, f.col, {a: futA, glow: 10, main: true});
    safeText(g, f.label, f.p1[0] + 34, f.p1[1], 21, 'number', {color: f.col, a: futA * 0.9, align: 'left'});
  });

  safeText(g, 'Future Fan', 1575, 168, 23, 'anchor', {
    color: P.cyan,
    a: futA,
    weight: 700,
  });

  // Central luminous State Node s_t
  drawCirclePoly(g, stPt[0], stPt[1], 38, {
    fill: P.cyan,
    line: P.white,
    st: 2.8,
    a: intro,
    fillAlpha: 0.28,
    glow: mix(10, 18, tIrrel),
    main: true,
  });
  g.tex('s_t', stPt[0], stPt[1], 32, 'formula', {color: P.white, a: intro});

  // --- LOWER STAGE (x: 120..1800, y: 565..820): Policy π : S ↦ A & 1D Tape Arrow Field ---
  const polA = Math.max(intro * 0.35, wPolicy, tTapePol);

  if (wPolicy > 0.005) {
    g.tex(
      `\\pi : \\textcolor{${P.cyan}}{S} \\mapsto \\textcolor{${P.gold}}{A}`,
      960,
      588,
      40,
      'formula',
      {
        color: P.white,
        a: clamp(wPolicy * 2.2),
        write: wPolicy,
        glow: 10,
      },
    );
  }
  safeText(g, 'Optimal Policy', 148, 588, 23, 'anchor', {
    color: P.cyan,
    a: Math.max(intro * 0.25, wPolicy),
    align: 'left',
    weight: 700,
  });

  // 1D Tape cells 1..15 (x: 132..1788, y: 678..774), Goal at Cell 9
  const nCells = 15;
  const cw = 104;
  const gap = 6;
  const totalTapeW = nCells * cw + (nCells - 1) * gap; // 1644px -> 85.6% wide
  const tx0 = 960 - totalTapeW * 0.5;
  const ty = 676;
  const ch = 96;

  for (let i = 0; i < nCells; i++) {
    const cellNum = i + 1;
    const cx = tx0 + i * (cw + gap);
    const isGoal = cellNum === 9;

    g.rect(
      [cx, ty, cw, ch],
      isGoal ? P.gold : P.blue,
      isGoal ? 2.8 : 1.6,
      polA * (isGoal ? 1 : 0.72),
      true,
      false,
      isGoal ? 14 : 0,
    );
    if (isGoal) {
      g.gradRect([cx + 2, ty + 2, cw - 4, ch - 4], P.gold, P.orange, {
        dir: 'y',
        line: P.gold,
        st: 1.5,
        a: polA * 0.32,
        glow: 12,
      });
      drawGlowDot(g, cx + cw * 0.5, ty + ch * 0.44, 11, P.gold, {a: polA, glow: 14});
    } else if (cellNum < 9 && tRightL > 0.01) {
      // Crisp cyan right-pointing arrow inside cell
      const stagger = ease(clamp(tRightL * 2.2 - (8 - cellNum) * 0.12));
      if (stagger > 0.01) {
        g.line(
          [cx + 24, ty + ch * 0.44, cx + cw - 24, ty + ch * 0.44],
          P.cyan,
          3.4,
          stagger * 0.96,
          true,
          false,
          false,
          10,
        );
      }
    } else if (cellNum > 9 && tLeftR > 0.01) {
      // Crisp cyan left-pointing arrow inside cell
      const stagger = ease(clamp(tLeftR * 2.2 - (cellNum - 10) * 0.14));
      if (stagger > 0.01) {
        g.line(
          [cx + cw - 24, ty + ch * 0.44, cx + 24, ty + ch * 0.44],
          P.cyan,
          3.4,
          stagger * 0.96,
          true,
          false,
          false,
          10,
        );
      }
    }

    safeText(g, String(cellNum), cx + cw * 0.5, ty + ch + 26, 20, 'number', {
      color: isGoal ? P.gold : P.gloss,
      a: polA * (isGoal ? 1 : 0.85),
      weight: isGoal ? 700 : 400,
    });
  }
}

const scenes: Record<string, Draw> = {
  s01: scene01,
  s02: scene02,
  s03: scene03,
  s04: scene04,
  s05: scene05,
  s06: scene06,
  s07: scene07,
  s08: scene08,
  s09: scene09,
  s10: scene10,
};

export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
