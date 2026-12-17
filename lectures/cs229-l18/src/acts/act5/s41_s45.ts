// CS229-L18 Act 5 (Scenes 41-45): RLVR, Dual Compute Scaling, LLM-as-MDP, Deterministic Concat & Terminal Verifier.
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
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  on,
  onAt,
  off,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

function cubicPt(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = 1 - t;
  const uu = u * u;
  const tt = t * t;
  return [
    uu * u * p0[0] + 3 * uu * t * c1[0] + 3 * u * tt * c2[0] + tt * t * p1[0],
    uu * u * p0[1] + 3 * uu * t * c1[1] + 3 * u * tt * c2[1] + tt * t * p1[1],
  ];
}

// ============================================================================
// Scene 41: s41_rlvr_core_breakthrough (2907f)
// Free unguided golden Chain-of-Thought exploration -> 4 Automatic Verifier Gates -> R = 1 pulse back!
// ============================================================================
export function s41_rlvr_core_breakthrough(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const rlvrOn = on(b, 'rlvr', 40);
  const libOn = on(b, 'liberation', 48);
  const sampleOn = on(b, 'sample', 54);
  const rewardOn = on(b, 'reward', 48);
  const verifiersOn = on(b, 'verifiers', 42);
  const unitOn = on(b, 'unit', 36);
  const proofOn = on(b, 'proof', 36);
  const valOn = on(b, 'validators', 36);
  const asymOn = on(b, 'asymmetry', 42);

  // Subtle unguided reasoning field boundary (open corners, no solid gray box)
  const fieldA = intro * 0.65;
  const bx0 = 230;
  const bx1 = 1110;
  const by0 = 155;
  const by1 = 745;
  const tick = 34;
  // Open geometric corner brackets framing the free reasoning black-box space
  g.path([[bx0, by0 + tick], [bx0, by0], [bx0 + tick, by0]], P.axis, 2.2, fieldA, true);
  g.path([[bx1 - tick, by0], [bx1, by0], [bx1, by0 + tick]], P.axis, 2.2, fieldA, true);
  g.path([[bx0, by1 - tick], [bx0, by1], [bx0 + tick, by1]], P.axis, 2.2, fieldA, true);
  g.path([[bx1 - tick, by1], [bx1, by1], [bx1, by1 - tick]], P.axis, 2.2, fieldA, true);

  // Step-by-step supervision fences that gently fade away at `liberation`
  const fenceA = intro * (1 - libOn) * 0.42;
  if (fenceA > 0.01) {
    for (let i = 1; i <= 4; i++) {
      const fx = mix(bx0 + 90, bx1 - 90, i / 5);
      g.line([fx, by0 + 36, fx, by1 - 36], P.coral, 1.6, fenceA, false, false, true);
    }
    safeText(g, 'Step Supervision', 670, by0 + 28, 22, 'gloss', {color: P.coral, a: fenceA * 1.4});
  }

  // Sparse label above the free exploration field
  safeText(g, 'Verifiable Rewards (RLVR)', 670, 96, 30, 'anchor', {
    color: P.gold,
    a: rlvrOn,
    weight: 700,
  });
  safeText(g, 'Unconstrained Chain of Thought', 670, by1 + 36, 22, 'gloss', {
    color: P.gloss,
    a: libOn * 0.85,
  });

  // Left Prompt origin x
  const px = 140;
  const py = 450;
  drawRing(g, px, py, 32, P.cyan, {st: 2.8, a: intro, glow: 10, main: true});
  drawGlowDot(g, px, py, 8, P.cyan, {a: intro, glow: 10});
  g.tex('x', px, py - 54, 34, 'formula', {color: P.cyan, a: intro});

  // Exploratory branches & backtracking loops inside the free thinking space
  const branchT = clamp(intro * 0.45 + sampleOn * 0.55);
  const sideBranches: readonly [Point, Point, Point, Point, string, number][] = [
    [[230, 450], [360, 270], [490, 210], [640, 255], P.blue, 0.34],
    [[640, 255], [700, 275], [560, 340], [490, 395], P.purple, 0.30], // backtrack loop
    [[370, 465], [500, 620], [670, 675], [840, 610], P.blue, 0.34],
    [[840, 610], [900, 580], [790, 515], [730, 470], P.lightCyan, 0.30], // second backtrack
    [[540, 410], [660, 290], [820, 250], [970, 315], P.lightCyan, 0.28],
    [[690, 495], [800, 650], [920, 680], [1030, 620], P.purple, 0.24],
  ];
  for (let i = 0; i < sideBranches.length; i++) {
    const [p0, c1, c2, p1, col, baseA] = sideBranches[i];
    const segT = ease((branchT - i * 0.08) / 0.55);
    g.bezier(p0, c1, c2, p1, col, {
      st: 2.2,
      a: baseA * mix(1, 0.55, rewardOn),
      t: segT,
      dashed: i % 2 === 1,
      main: false,
    });
    if (segT > 0.88) {
      const tip = cubicPt(p0, c1, c2, p1, segT);
      g.dot(tip[0], tip[1], 4.5, col, baseA * 1.4, false, 6);
    }
  }

  // Hero Winning Golden Chain-of-Thought Spine (with graceful loop & convergence to final answer)
  const spineSegs: readonly [Point, Point, Point, Point][] = [
    [[172, 450], [275, 450], [310, 360], [420, 370]],
    [[420, 370], [510, 380], [520, 525], [635, 515]],
    [[635, 515], [730, 505], [760, 355], [875, 375]],
    [[875, 375], [965, 390], [1015, 450], [1130, 450]],
  ];

  // Smooth crossfade from gold thought stream -> emerald verified pulse when rewardOn rises
  const [goldA, greenPulseA] = crossfade(rewardOn);
  for (let i = 0; i < spineSegs.length; i++) {
    const [p0, c1, c2, p1] = spineSegs[i];
    const segT = ease((branchT * 1.25 - i * 0.22) / 0.42);
    g.bezier(p0, c1, c2, p1, P.gold, {
      st: 4.2,
      a: clamp(intro * mix(0.95, 0.35, rewardOn) * (goldA + 0.35)),
      t: segT,
      glow: 12,
      main: true,
    });
    if (greenPulseA > 0.01) {
      // Backward credit ripple from right (seg 3) to left (seg 0)
      const backDelay = (spineSegs.length - 1 - i) * 0.16;
      const backT = ease((rewardOn - backDelay) / 0.45);
      if (backT > 0.01) {
        g.bezier(p1, c2, c1, p0, P.green, {
          st: 5.0,
          a: greenPulseA * backT,
          t: backT,
          glow: 18,
          main: true,
        });
      }
    }
    if (segT > 0.9) {
      drawGlowDot(g, p1[0], p1[1], 6.5, P.gold, {a: goldA * 0.9, glow: 10});
      drawGlowDot(g, p1[0], p1[1], 7.5, P.green, {a: greenPulseA, glow: 14});
    }
  }

  // Traveling emerald credit bead flowing backward along spine during reward -> asymmetry
  const rippleProgress = ease((b.frame - 1740) / 240);
  if (rippleProgress > 0.01 && rippleProgress < 0.99) {
    const rev = 1 - rippleProgress;
    const totalSegs = spineSegs.length;
    const scaled = rev * totalSegs;
    const idx = Math.min(totalSegs - 1, Math.floor(scaled));
    const localT = scaled - idx;
    const [p0, c1, c2, p1] = spineSegs[idx];
    const [rx, ry] = cubicPt(p0, c1, c2, p1, localT);
    drawGlowDot(g, rx, ry, 12, P.green, {a: Math.sin(rippleProgress * Math.PI), glow: 22});
  }

  // Final Answer Junction Node at x = 1155, y = 450
  const ax = 1155;
  const ay = 450;
  drawRing(g, ax, ay, 30, P.gold, {st: 3.0, a: intro * (1 - rewardOn * 0.6), glow: 10, main: true});
  drawRing(g, ax, ay, 34, P.green, {st: 3.4, a: rewardOn, glow: 16, main: true});
  g.tex('y', ax, ay, 30, 'formula', {color: P.white, a: intro});
  safeText(g, 'Outcome Only', ax, ay - 62, 22, 'anchor', {
    color: P.green,
    a: rewardOn,
    weight: 700,
  });

  // Four Automatic Verifier Gates on the right column
  const gates: readonly {label: string; sub: string; y: number; color: string; pulse: number}[] = [
    {label: 'Math Checker', sub: 'Exact Match', y: 205, color: P.cyan, pulse: verifiersOn},
    {label: 'Unit Tests', sub: 'Pass / Fail', y: 370, color: P.green, pulse: unitOn},
    {label: 'Proof Checker', sub: 'Formal Verify', y: 535, color: P.gold, pulse: proofOn},
    {label: 'Format Validator', sub: 'Schema Check', y: 700, color: P.purple, pulse: valOn},
  ];
  const gx = 1395;
  const gw = 365;
  const gh = 92;

  for (let i = 0; i < gates.length; i++) {
    const gt = gates[i];
    const baseVis = clamp(intro * 0.35 + verifiersOn * 0.65);
    const hi = gt.pulse;
    // Curved ribbon from Final Answer node to Verifier Gate
    g.bezier(
      [ax + 32, ay],
      [ax + 125, ay],
      [gx - 90, gt.y],
      [gx - 8, gt.y],
      gt.color,
      {
        st: mix(1.8, 3.4, hi),
        a: mix(0.28, 0.92, hi) * baseVis,
        t: clamp(intro * 0.5 + sampleOn * 0.5),
        arrow: true,
        glow: hi > 0.1 ? 12 * hi : 0,
        main: true,
      },
    );

    // Crisp dark-core verifier gate frame (gradient bar edge, no g.glass)
    g.rect([gx, gt.y - gh * 0.5, gw, gh], gt.color, mix(1.6, 3.0, hi), mix(0.35, 0.95, hi) * baseVis, true, false, 10 * hi);
    g.gradRect([gx + 3, gt.y - gh * 0.5 + 3, 12, gh - 6], gt.color, P.white, {
      dir: 'y',
      line: gt.color,
      st: 0.5,
      a: mix(0.3, 0.9, hi) * baseVis,
      glow: 10 * hi,
      main: false,
    });

    safeText(g, gt.label, gx + 32, gt.y - 12, 25, 'anchor', {
      color: P.white,
      a: mix(0.45, 1, hi) * baseVis,
      align: 'left',
      weight: 700,
    });
    safeText(g, gt.sub, gx + 32, gt.y + 19, 20, 'gloss', {
      color: gt.color,
      a: mix(0.35, 0.9, hi) * baseVis,
      align: 'left',
    });

    // Emerald R = 1 badge on right side of active gate
    const badgeA = hi * rewardOn;
    if (badgeA > 0.01) {
      g.tex(`\\textcolor{${P.green}}{R=1}`, gx + gw - 52, gt.y, 24, 'formula', {
        color: P.green,
        a: badgeA,
      });
    }
  }

  // Hero R = 1 emerald formula highlight when reward & asymmetry land
  g.tex(`\\textcolor{${P.green}}{R(x, y) = 1}`, 1575, 96, 36, 'formula', {
    color: P.green,
    a: rewardOn * mix(0.85, 1, asymOn),
    write: on(b, 'reward', 42),
    glow: 14 * asymOn,
  });
}

// ============================================================================
// Scene 42: s42_two_scaling_axes_o1_r1 (3216f)
// Left: 3D Dual-Axis Scaling Surface (OpenAI o1 2024, cinema3d.ts)
// Right: DeepSeek-R1-Zero Dual-Y Trajectory (0 -> 10k steps: AIME pass@1, cons@16, Length -> 10k+ tokens)
// ============================================================================
export function s42_two_scaling_axes_o1_r1(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const o1On = on(b, 'o1', 48);
  const trainOn = on(b, 'trainCompute', 42);
  const testOn = on(b, 'testCompute', 42);
  const r1On = on(b, 'r1', 48);
  const climbOn = on(b, 'accClimb', 54);
  const lenOn = on(b, 'lenSurge', 54);
  const emergeOn = on(b, 'emerge', 42);

  // Subtle vertical stage divider
  g.line([942, 130, 942, 790], P.axis, 1.4, intro * 0.35, false, false, true);

  // ---- LEFT PANEL: OpenAI o1 (2024) 3D Dual-Axis Compute Scaling Surface ----
  // Deterministic eased camera settle (zero sine oscillation!)
  const camYaw = mix(-0.78, -0.58, onAt(b, 30, 160));
  const camPitch = mix(0.46, 0.36, onAt(b, 30, 160));
  const cam = makeCam3D({
    yaw: camYaw,
    pitch: camPitch,
    dist: 4.5,
    cx: 485,
    cy: 495,
    scale: 1320,
    target: [0.50, 0.50, 0.42],
  });

  const surfVis = clamp(intro * 0.4 + o1On * 0.6);
  const accFn = (u: number, v: number): number => {
    // Smooth saturating dual-log-compute AIME scaling surface in [0.10..0.92]
    const trainGain = 0.46 * (1 - Math.exp(-2.3 * u));
    const testGain = 0.44 * (1 - Math.exp(-2.1 * v));
    const synergy = 0.12 * u * v;
    return clamp(0.10 + trainGain + testGain + synergy) * 0.92;
  };

  drawGrid3D(g, cam, {
    xRange: [0, 1],
    yRange: [0, 1],
    z: 0,
    stepX: 0.25,
    stepY: 0.25,
    color: P.blue,
    borderColor: P.lightCyan,
    a: 0.26 * surfVis,
    borderAlpha: 0.65 * surfVis,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [0, 1.08],
    yRange: [0, 1.08],
    zRange: [0, 1.0],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.gloss,
    a: 0.85 * surfVis,
    st: 2.0,
    main: true,
  });

  drawSurface3D(g, cam, accFn, [0, 1], [0, 1], {
    nu: 18,
    nv: 18,
    color: P.blue,
    color2: P.cyan,
    wireColor: P.lightCyan,
    wireSt: 0.7,
    a: 0.72 * surfVis,
    shadeStrength: 0.52,
    yMaxScreen: 865,
    main: true,
  });

  // Highlighted Train-Time ridge curve (along u at v = 0.12)
  const trainPts: Vec3[] = [];
  const uMax = mix(0.05, 1.0, trainOn);
  for (let i = 0; i <= 24; i++) {
    const u = (i / 24) * uMax;
    trainPts.push([u, 0.12, accFn(u, 0.12) + 0.015]);
  }
  drawCurve3D(g, cam, trainPts, P.cyan, {st: 4.0, a: trainOn, glow: 14, main: true});

  // Highlighted Test-Time thinking ridge curve (along v at u = 0.92)
  const testPts: Vec3[] = [];
  const vMax = mix(0.05, 1.0, testOn);
  for (let i = 0; i <= 24; i++) {
    const v = (i / 24) * vMax;
    testPts.push([0.92, v, accFn(0.92, v) + 0.015]);
  }
  drawCurve3D(g, cam, testPts, P.gold, {st: 4.2, a: testOn, glow: 16, main: true});

  // Peak glowing star on the scaling surface
  const peakP = cam.project([0.92, 1.0, accFn(0.92, 1.0) + 0.02]);
  if (peakP.visible && testOn > 0.5) {
    drawGlowDot(g, peakP.x, peakP.y, 9, P.gold, {a: ease((testOn - 0.5) / 0.5), glow: 18});
  }

  // Left panel sparse English annotations (well clear of the 3D mesh)
  safeText(g, 'OpenAI o1 (2024)', 485, 102, 30, 'anchor', {color: P.white, a: surfVis, weight: 700});
  const xLbl = cam.project([0.55, -0.34, -0.14]);
  const yLbl = cam.project([-0.34, 0.55, -0.14]);
  const zLbl = cam.project([0, 0, 1.18]);
  if (xLbl.visible) {
    safeText(g, 'RL Train Compute', Math.min(820, xLbl.x + 28), Math.min(815, xLbl.y + 18), 22, 'anchor', {
      color: P.cyan,
      a: surfVis * mix(0.65, 1, trainOn),
    });
  }
  if (yLbl.visible) {
    safeText(g, 'Test-Time Compute', Math.max(155, yLbl.x - 28), Math.min(815, yLbl.y + 18), 22, 'anchor', {
      color: P.gold,
      a: surfVis * mix(0.65, 1, testOn),
    });
  }
  if (zLbl.visible) {
    safeText(g, 'AIME Accuracy', zLbl.x - 10, Math.max(175, zLbl.y - 24), 22, 'gloss', {
      color: P.lightCyan,
      a: surfVis,
    });
  }

  // ---- RIGHT PANEL: DeepSeek-R1-Zero (2025) Dual-Y Trajectory (0 -> 10k RL Steps) ----
  const axAcc = createAxes2D({
    x0: 1060,
    y0: 745,
    x1: 1735,
    y1: 215,
    xRange: [0, 10],
    yRange: [0, 100],
  });
  const axLen = createAxes2D({
    x0: 1060,
    y0: 745,
    x1: 1735,
    y1: 215,
    xRange: [0, 10],
    yRange: [0, 12],
  });

  const r1Vis = clamp(intro * 0.25 + r1On * 0.75);
  safeText(g, 'DeepSeek-R1-Zero (2025)', 1400, 102, 30, 'anchor', {
    color: P.white,
    a: r1Vis,
    weight: 700,
  });

  drawAxes2D(g, axAcc, {
    a: r1Vis,
    xTicks: [0, 2, 4, 6, 8, 10],
    yTicks: [20, 40, 60, 80, 100],
    xFmt: (v) => (v === 0 ? '0' : `${v}k`),
    yFmt: (v) => `${v}%`,
    gridAlpha: 0.14,
    axisColor: P.gloss,
    main: true,
  });
  safeText(g, 'RL Optimization Steps', 1400, 812, 22, 'gloss', {color: P.gloss, a: r1Vis});
  safeText(g, 'AIME', 1030, 175, 22, 'anchor', {color: P.cyan, a: r1Vis, align: 'right'});

  // Right-hand secondary Y axis for Response Length (0 -> 12k tokens)
  const rightAxisA = r1Vis * clamp(0.35 + lenOn * 0.65);
  g.line([axLen.x1, axLen.y0, axLen.x1, axLen.y1 - 14], P.gold, 2.2, rightAxisA, true, true);
  for (const lt of [2, 4, 6, 8, 10, 12]) {
    const sy = axLen.py(lt);
    g.line([axLen.x1 - 5, sy, axLen.x1 + 6, sy], P.gold, 1.6, rightAxisA * 0.85);
    g.text(`${lt}k`, axLen.x1 + 16, sy, 20, 'number', {
      color: P.gold,
      a: rightAxisA * 0.9,
      align: 'left',
    });
  }
  safeText(g, 'Tokens', axLen.x1 + 18, 175, 22, 'anchor', {color: P.gold, a: rightAxisA, align: 'left'});

  // Empirical R1-Zero curves (smooth faithful parametric curves)
  const pass1Fn = (s: number) => 15.6 + 56.4 * (1 - Math.exp(-0.34 * s)) + 1.4 * Math.sin(s * 1.9) * Math.exp(-0.18 * s);
  const cons16Fn = (s: number) => 27.0 + 60.5 * (1 - Math.exp(-0.38 * s)) + 1.2 * Math.sin(s * 2.1 + 0.8) * Math.exp(-0.18 * s);
  const lenFn = (s: number) => 0.45 + 10.45 * Math.pow(clamp(s / 10), 1.42) + 0.35 * Math.sin(s * 1.4) * clamp(s / 6);

  const accT = clamp(r1On * 0.25 + climbOn * 0.75);
  const lenT = lenOn;

  // Shaded band between pass@1 and cons@16
  if (accT > 0.08) {
    const bandPts: Point[] = [];
    const sEnd = 10 * accT;
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const s = (i / steps) * sEnd;
      bandPts.push([axAcc.px(s), axAcc.py(cons16Fn(s))]);
    }
    for (let i = steps; i >= 0; i--) {
      const s = (i / steps) * sEnd;
      bandPts.push([axAcc.px(s), axAcc.py(pass1Fn(s))]);
    }
    g.poly(bandPts, {fill: P.cyan, fillAlpha: 0.12, a: r1Vis * accT, main: false});
  }

  drawCurve2D(g, axAcc, cons16Fn, {
    color: P.lightCyan,
    st: 3.2,
    a: r1Vis,
    t: accT,
    glow: 10,
    dashed: false,
    main: true,
  });
  drawCurve2D(g, axAcc, pass1Fn, {
    color: P.cyan,
    st: 3.8,
    a: r1Vis,
    t: accT,
    glow: 12,
    main: true,
  });
  drawCurve2D(g, axLen, lenFn, {
    color: P.gold,
    st: 4.0,
    a: r1Vis * lenT,
    t: lenT,
    glow: 14,
    main: true,
  });

  // Endpoint callouts on R1-Zero curves (positioned in clean open dark velvet, zero line overlap)
  if (accT > 0.85) {
    const endA = ease((accT - 0.85) / 0.15);
    drawGlowDot(g, axAcc.px(10), axAcc.py(cons16Fn(10)), 7, P.lightCyan, {a: endA, glow: 12});
    safeText(g, 'cons@16 · 86.7%', axAcc.px(5.4), axAcc.py(cons16Fn(5.4)) - 34, 22, 'number', {
      color: P.lightCyan,
      a: endA,
    });
    drawGlowDot(g, axAcc.px(10), axAcc.py(pass1Fn(10)), 7, P.cyan, {a: endA, glow: 12});
    safeText(g, 'pass@1 · 71.0%', axAcc.px(4.8), axAcc.py(pass1Fn(4.8)) + 34, 22, 'number', {
      color: P.cyan,
      a: endA,
    });
  }
  if (lenT > 0.82) {
    const lEndA = ease((lenT - 0.82) / 0.18);
    const lVal = lenFn(10);
    drawProbe2D(g, axLen, 10, lVal, {a: lEndA * 0.75, vProgress: lEndA, hProgress: 0, color: P.gold});
    safeText(g, '10k+ Tokens', axLen.px(7.9), axLen.py(lVal) - 34, 24, 'number', {
      color: P.gold,
      a: lEndA,
      weight: 700,
    });
  }

  // Subtle organic emergence callout cleanly above plot
  if (emergeOn > 0.01) {
    safeText(g, 'Emergent Long CoT', 1400, 148, 22, 'anchor', {
      color: P.green,
      a: emergeOn,
      weight: 700,
    });
  }
}

// ============================================================================
// Scene 43: s43_llm_as_finite_horizon_mdp (2895f)
// Two-column Isomorphism Bridge: Language Model <-> Finite-Horizon MDP (no gray cards!)
// ============================================================================
export function s43_llm_as_finite_horizon_mdp(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const mdpOn = on(b, 'mdp', 42);
  const promptOn = on(b, 'prompt', 42);
  const unifiedOn = on(b, 'unified', 42);
  const stateOn = on(b, 'state', 45);
  const actionOn = on(b, 'action', 45);
  const policyOn = on(b, 'policy', 48);

  // Column Headers (clean luminous typography, zero PPT boxes)
  const leftCx = 435;
  const rightCx = 1485;
  safeText(g, 'Language Model', leftCx, 108, 32, 'anchor', {color: P.cyan, a: intro, weight: 700});
  safeText(g, 'Finite-Horizon MDP', rightCx, 108, 32, 'anchor', {color: P.gold, a: clamp(intro * 0.4 + mdpOn * 0.6), weight: 700});
  g.line([190, 142, 680, 142], P.cyan, 2.2, intro * 0.7, false, true);
  g.line([1240, 142, 1730, 142], P.gold, 2.2, clamp(intro * 0.4 + mdpOn * 0.6) * 0.7, false, true);

  // Top unified sequence strip (prompt x + thinking tokens + answer)
  const seqA = clamp(intro * 0.35 + promptOn * 0.65);
  const seqY = 200;
  // Prompt block x
  g.gradRect([195, seqY - 24, 125, 48], P.blue, P.cyan, {line: P.cyan, st: 1.6, a: seqA * 0.85, main: true});
  g.tex('x', 257, seqY, 26, 'formula', {color: P.white, a: seqA});
  // Unified response blocks y_1 .. y_T
  const tokCols = [P.cyan, P.cyan, P.lightCyan, P.gold, P.green];
  const tokTex: readonly {latex: string}[] = [
    {latex: 'y_1'},
    {latex: 'y_2'},
    {latex: '\\cdots'},
    {latex: 'y_t'},
    {latex: 'y_T'},
  ];
  for (let i = 0; i < 5; i++) {
    const tx = 334 + i * 68;
    const isUnifiedHi = i >= 3 ? mix(0.55, 1, unifiedOn) : 0.75;
    g.rect([tx, seqY - 24, 58, 48], tokCols[i], 1.8, seqA * isUnifiedHi, true);
    g.tex(tokTex[i].latex, tx + 29, seqY, 24, 'formula', {color: tokCols[i], a: seqA * isUnifiedHi});
  }
  g.tex('x \\sim \\mathcal{D}', 1485, seqY, 30, 'formula', {color: P.gloss, a: seqA});

  // Three Isomorphism Bridge Rows: State, Action, Policy
  const rows: readonly {
    y: number;
    leftLabel: string;
    left: {latex: string};
    rightLabel: string;
    right: {latex: string};
    color: string;
    reveal: number;
  }[] = [
    {
      y: 345,
      leftLabel: 'Prompt & Prefix',
      left: {latex: '(x,\\, y_{<t})'},
      rightLabel: 'State',
      right: {latex: 's_t'},
      color: P.cyan,
      reveal: stateOn,
    },
    {
      y: 490,
      leftLabel: 'Next Token',
      left: {latex: 'y_t'},
      rightLabel: 'Action',
      right: {latex: 'a_t'},
      color: P.gold,
      reveal: actionOn,
    },
    {
      y: 635,
      leftLabel: 'Next-Token Distribution',
      left: {latex: 'p_\\theta(y_t \\mid x, y_{<t})'},
      rightLabel: 'Policy',
      right: {latex: '\\pi_\\theta(a_t \\mid s_t)'},
      color: P.green,
      reveal: policyOn,
    },
  ];

  const lx0 = 195;
  const lw = 480;
  const rx0 = 1245;
  const rw = 480;
  const rh = 92;

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const baseA = clamp(intro * 0.25 + mdpOn * 0.35 + r.reveal * 0.4);
    const active = r.reveal;

    // Left geometric rail (accent left bar + crisp open outline, no gray card fill)
    g.rect([lx0, r.y - rh * 0.5, lw, rh], r.color, mix(1.4, 2.8, active), mix(0.32, 0.92, active) * baseA, true, false, 10 * active);
    g.gradRect([lx0 + 2, r.y - rh * 0.5 + 2, 10, rh - 4], r.color, P.white, {
      dir: 'y',
      line: r.color,
      st: 0.5,
      a: mix(0.35, 0.95, active) * baseA,
      main: false,
    });
    safeText(g, r.leftLabel, lx0 + 28, r.y - 21, 20, 'gloss', {
      color: P.gloss,
      a: mix(0.45, 0.92, active) * baseA,
      align: 'left',
    });
    g.tex(r.left.latex, lx0 + 260, r.y + 14, 30, 'formula', {
      color: r.color,
      a: mix(0.45, 1, active) * baseA,
    });

    // Right geometric rail
    g.rect([rx0, r.y - rh * 0.5, rw, rh], r.color, mix(1.4, 2.8, active), mix(0.32, 0.92, active) * baseA, true, false, 10 * active);
    g.gradRect([rx0 + rw - 12, r.y - rh * 0.5 + 2, 10, rh - 4], r.color, P.white, {
      dir: 'y',
      line: r.color,
      st: 0.5,
      a: mix(0.35, 0.95, active) * baseA,
      main: false,
    });
    safeText(g, r.rightLabel, rx0 + 28, r.y - 21, 20, 'gloss', {
      color: P.gloss,
      a: mix(0.45, 0.92, active) * baseA,
      align: 'left',
    });
    g.tex(r.right.latex, rx0 + 255, r.y + 14, 32, 'formula', {
      color: r.color,
      a: mix(0.45, 1, active) * baseA,
    });

    // Center glowing Isomorphism Bridge Ribbon + traveling light bead
    const p0: Point = [lx0 + lw + 10, r.y];
    const c1: Point = [lx0 + lw + 190, r.y - 18 + i * 16];
    const c2: Point = [rx0 - 190, r.y + 18 - i * 16];
    const p1: Point = [rx0 - 10, r.y];
    g.bezier(p0, c1, c2, p1, r.color, {
      st: mix(2.0, 4.2, active),
      a: mix(0.22, 0.92, active) * baseA,
      t: clamp(mdpOn * 0.4 + active * 0.6),
      arrow: true,
      glow: 14 * active,
      main: true,
    });

    // Center equality jewel
    const mid = cubicPt(p0, c1, c2, p1, 0.5);
    drawGlowDot(g, mid[0], mid[1], mix(4, 7.5, active), r.color, {a: active * 0.95, glow: 14});
  }

  // Bottom unified single-call LaTeX isomorphism identity (write finishes well before stableFrame 2740)
  g.tex(`\\textcolor{${P.cyan}}{s_t = (x, y_{<t})}, \\quad \\textcolor{${P.gold}}{a_t = y_t}, \\quad \\textcolor{${P.green}}{\\pi_\\theta(a_t \\mid s_t) = p_\\theta(y_t \\mid x, y_{<t})}`, 960, 785, 34, 'formula', {
    color: P.white,
    a: policyOn,
    write: on(b, 'policy', 48),
    glow: 8 * policyOn,
  });
}

// ============================================================================
// Scene 44: s44_trivial_dynamics_hard_control (2562f)
// Left: Deterministic String Concatenation s_{t+1} = (x, y_{<=t})
// Right: 3D Exponential Vocabulary Branching Tree (cinema3d.ts) with 1 slender gold path
// ============================================================================
export function s44_trivial_dynamics_hard_control(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const stateOn = on(b, 'state', 42);
  const actionOn = on(b, 'action', 42);
  const concatOn = on(b, 'concat', 54);
  const detOn = on(b, 'deterministic', 42);
  const hardOn = on(b, 'hard', 48);
  const horizonOn = on(b, 'horizon', 48);
  const steerOn = on(b, 'steer', 54);

  // Subtle vertical divider
  g.line([920, 125, 920, 795], P.axis, 1.4, intro * 0.35, false, false, true);

  // ---- LEFT HALF: Deterministic String Concatenation Apparatus ----
  safeText(g, 'Deterministic Concat', 475, 108, 30, 'anchor', {
    color: P.cyan,
    a: intro,
    weight: 700,
  });

  // Prefix bar s_t = (x, y_{<t}) on upper track + concatenated s_{t+1} below for crisp vertical drama
  const barY = 425;
  const barH = 74;
  const prefX = 115;
  const prefW = 460;

  // Upper state input ghost bar s_t at y = 225 feeding cleanly downward into concatenation bar
  g.rect([prefX, 225, prefW, 56], P.cyan, 1.8, clamp(intro * 0.45 + stateOn * 0.45), true);
  g.tex(`\\textcolor{${P.cyan}}{s_t = (x, y_{<t})}`, prefX + prefW * 0.5, 253, 26, 'formula', {
    color: P.cyan,
    a: clamp(intro * 0.45 + stateOn * 0.55),
  });
  g.line([prefX + prefW * 0.5, 286, prefX + prefW * 0.5, barY - 12], P.cyan, 2.2, stateOn * 0.78, true, true, true);

  g.gradRect([prefX, barY, prefW, barH], P.blue, P.cyan, {
    line: P.cyan,
    st: 2.0,
    a: clamp(intro * 0.5 + stateOn * 0.5),
    glow: 8 * stateOn,
    main: true,
  });
  // Sub-segments inside prefix (divider cleanly separating prompt x from generated tokens y_{<t})
  g.line([prefX + 104, barY + 6, prefX + 104, barY + barH - 6], P.bg, 2.4, intro * 0.65);
  g.tex(`\\textcolor{${P.white}}{x}`, prefX + 52, barY + barH * 0.5, 28, 'formula', {color: P.white, a: intro});
  g.tex(`\\textcolor{${P.white}}{y_{<t}}`, prefX + 282, barY + barH * 0.5, 28, 'formula', {color: P.white, a: intro});

  // Gold action token a_t = y_t smoothly sliding & snapping into place at concatOn
  const tokStartX = 680;
  const tokStartY = 225;
  const tokEndX = prefX + prefW + 6;
  const tokEndY = barY;
  const tx = mix(tokStartX, tokEndX, concatOn);
  const ty = mix(tokStartY, tokEndY, concatOn);
  const tokW = 132;

  // Guide arc before snap
  const guideA = actionOn * (1 - concatOn) * 0.7;
  if (guideA > 0.01) {
    g.bezier(
      [tokStartX + tokW * 0.5, tokStartY + barH + 8],
      [tokStartX + 10, barY + 25],
      [tokEndX + tokW * 0.5 + 35, barY + 25],
      [tokEndX + tokW * 0.5, barY + 10],
      P.gold,
      {st: 2.2, a: guideA, arrow: true, dashed: true},
    );
  }

  g.gradRect([tx, ty, tokW, barH], P.gold, P.orange, {
    line: P.gold,
    st: 2.2,
    a: actionOn,
    glow: 14 * actionOn,
    main: true,
  });
  g.tex('y_t', tx + tokW * 0.5, ty + barH * 0.5, 30, 'formula', {color: P.bg, a: actionOn});
  g.tex(`\\textcolor{${P.gold}}{a_t = y_t}`, tx + tokW * 0.5, ty - 34, 26, 'formula', {
    color: P.gold,
    a: actionOn * (1 - concatOn * 0.75),
  });

  // Unified bracket beneath concatenated state s_{t+1} = (x, y_{<=t})
  if (concatOn > 0.35) {
    const braceA = ease((concatOn - 0.35) / 0.65);
    const totalW = prefW + 6 + tokW;
    const by = barY + barH + 26;
    g.path(
      [
        [prefX, by - 10],
        [prefX, by],
        [prefX + totalW, by],
        [prefX + totalW, by - 10],
      ],
      P.green,
      2.6,
      braceA,
      true,
      false,
      10 * detOn,
    );
    g.tex(`\\textcolor{${P.green}}{s_{t+1}} = \\mathrm{concat}(s_t, a_t) = (x,\\, y_{\\le t})`, prefX + totalW * 0.5, by + 54, 30, 'formula', {
      color: P.white,
      a: braceA,
      write: on(b, 'concat', 44),
    });
  }

  // Deterministic transition law P(s_{t+1} | s_t, a_t) = 1
  g.tex(`P(s_{t+1} \\mid s_t, a_t) = \\textcolor{${P.green}}{1}`, 475, 695, 30, 'formula', {
    color: P.gloss,
    a: detOn,
    write: on(b, 'deterministic', 40),
  });
  safeText(g, 'Zero Environment Noise', 475, 755, 22, 'gloss', {color: P.green, a: detOn * 0.85});

  // ---- RIGHT HALF: 3D Exponential Combinatorial Vocabulary Tree (cinema3d.ts) ----
  const treeVis = clamp(intro * 0.52 + hardOn * 0.48);
  safeText(g, 'Long-Horizon Control', 1390, 108, 30, 'anchor', {
    color: P.gold,
    a: treeVis,
    weight: 700,
  });

  // Smooth deterministic zoom-out reveal on 3D camera (no sine oscillation!)
  const cam = makeCam3D({
    yaw: mix(-0.36, -0.52, horizonOn),
    pitch: mix(0.26, 0.34, horizonOn),
    dist: mix(5.0, 5.4, horizonOn),
    cx: 1395,
    cy: 425,
    scale: 1040,
    target: [0, 0.32, 0.02],
  });

  // Deep-space perspective grid floor
  drawGrid3D(g, cam, {
    xRange: [-1.25, 1.25],
    yRange: [-0.70, 1.40],
    z: -0.78,
    stepX: 0.416,
    stepY: 0.35,
    color: P.purple,
    borderColor: P.blue,
    a: 0.22 * treeVis,
    borderAlpha: 0.50 * treeVis,
    main: true,
  });

  // Deterministic 4-level 3D branching tree (root at [0, -0.75, 0.55] fanning out in depth y & angle)
  type TreeNode = {pos: Vec3; win: boolean};
  const root: TreeNode = {pos: [0, -0.72, 0.68], win: true};
  const levels: TreeNode[][] = [[root]];
  const branchFactors = [4, 3, 3];
  const winIndices = [1, 1, 2]; // Winning golden thread path

  for (let d = 0; d < branchFactors.length; d++) {
    const parents = levels[d];
    const bf = branchFactors[d];
    const next: TreeNode[] = [];
    const yCoord = mix(-0.72, 1.42, (d + 1) / 3);
    const spreadX = 0.72 * (d + 1) * 0.85;
    const spreadZ = 0.48 * (d + 1) * 0.78;
    const levelReveal = ease((clamp(treeVis * 0.5 + horizonOn * 0.5) - d * 0.14) / 0.45);

    parents.forEach((par, pi) => {
      for (let k = 0; k < bf; k++) {
        const frac = (k - (bf - 1) * 0.5) / Math.max(1, (bf - 1) * 0.5);
        const angle = (pi * 1.7 + k * 2.3 + d * 0.9);
        const nx = par.pos[0] + frac * (spreadX / (d + 1)) + Math.sin(angle) * 0.14;
        const nz = par.pos[2] - 0.22 + Math.cos(angle) * (spreadZ / (d + 1.35));
        const isWin = par.win && k === winIndices[d];
        const child: TreeNode = {pos: [nx, yCoord, nz], win: isWin};
        next.push(child);

        if (levelReveal > 0.01 && !isWin) {
          const dim = mix(0.45, 0.24, steerOn) * levelReveal;
          const col = d === 2 ? P.purple : P.blue;
          drawCurve3D(g, cam, [par.pos, child.pos], col, {st: 1.6, a: dim, main: d === 1});
          const cp = cam.project(child.pos);
          if (cp.visible && cp.y < 820) {
            g.dot(cp.x, cp.y, 3.2, col, dim * 1.25);
          }
        }
      }
    });
    levels.push(next);
  }

  // Paint the sole winning golden thread on top in full luminous 3D clarity!
  const winPath: Vec3[] = [];
  for (const lvl of levels) {
    const wn = lvl.find((n) => n.win);
    if (wn) winPath.push(wn.pos);
  }
  const winDrawT = clamp(treeVis * 0.35 + steerOn * 0.65);
  for (let i = 0; i < winPath.length - 1; i++) {
    const segA = ease((winDrawT - i * 0.18) / 0.45);
    if (segA > 0.01) {
      drawCurve3D(g, cam, [winPath[i], winPath[i + 1]], P.gold, {
        st: 4.4,
        a: segA,
        glow: 16,
        main: true,
      });
    }
  }
  // Root orb & emerald target terminal orb
  const pRoot = cam.project(winPath[0]);
  if (pRoot.visible) {
    drawGlowDot(g, pRoot.x, pRoot.y, 9, P.cyan, {a: treeVis, glow: 14});
  }
  const pGoal = cam.project(winPath[winPath.length - 1]);
  if (pGoal.visible && steerOn > 0.2) {
    const goalA = ease((steerOn - 0.2) / 0.5);
    drawRing(g, pGoal.x, pGoal.y, 18, P.green, {st: 3.0, a: goalA, glow: 16});
    drawGlowDot(g, pGoal.x, pGoal.y, 7.5, P.green, {a: goalA, glow: 14});
    g.tex(`\\textcolor{${P.green}}{R = 1}`, pGoal.x, pGoal.y - 42, 26, 'formula', {color: P.green, a: goalA});
  }

  // Combinatorial explosion scale equation cleanly below the 3D grid
  g.tex(`|\\mathcal{V}|^{T} \\;\\;\\text{trajectories}`, 1395, 815, 30, 'formula', {
    color: P.purple,
    a: horizonOn,
    write: on(b, 'horizon', 42),
  });
}

// ============================================================================
// Scene 45: s45_terminal_verifier_and_tags (2654f)
// Long token sequence with r_t = 0 everywhere -> <EOS> -> glowing <answer> caliper -> Verifier Gate (R in {0, 1})
// ============================================================================
export function s45_terminal_verifier_and_tags(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const zeroOn = on(b, 'zero', 42);
  const eosOn = on(b, 'eos', 42);
  const termOn = on(b, 'terminal', 48);
  const binOn = on(b, 'binary', 42);
  const tagsOn = on(b, 'tags', 48);
  const parserOn = on(b, 'parser', 48);

  safeText(g, 'Terminal Reward Only', 960, 96, 30, 'anchor', {
    color: P.white,
    a: intro,
    weight: 700,
  });

  // Horizontal Token Sequence Tape across y = 240..308
  const tapeY = 238;
  const tileH = 66;
  const tokens: readonly {x: number; w: number; latex: string; kind: 'think' | 'tag' | 'ans' | 'eos'}[] = [
    {x: 92, w: 96, latex: 'y_1', kind: 'think'},
    {x: 198, w: 96, latex: 'y_2', kind: 'think'},
    {x: 304, w: 96, latex: 'y_3', kind: 'think'},
    {x: 410, w: 96, latex: '\\cdots', kind: 'think'},
    {x: 516, w: 96, latex: 'y_k', kind: 'think'},
    {x: 622, w: 96, latex: '\\cdots', kind: 'think'},
    {x: 728, w: 112, latex: 'y_{T-3}', kind: 'think'},
    {x: 854, w: 196, latex: '<answer>', kind: 'tag'},
    {x: 1062, w: 158, latex: '42', kind: 'ans'},
    {x: 1232, w: 208, latex: '</answer>', kind: 'tag'},
    {x: 1456, w: 138, latex: '<EOS>', kind: 'eos'},
  ];

  for (let i = 0; i < tokens.length; i++) {
    const tk = tokens[i];
    const tVis = ease((intro * 1.3 - i * 0.05) / 0.4);
    const cx = tk.x + tk.w * 0.5;
    const cy = tapeY + tileH * 0.5;

    if (tk.kind === 'think') {
      g.rect([tk.x, tapeY, tk.w, tileH], P.blue, 1.8, tVis * 0.78, true);
      g.tex(tk.latex, cx, cy, 24, 'formula', {color: P.lightCyan, a: tVis * 0.9});
      // Quiet zero reward tick directly beneath every intermediate token
      g.line([cx, tapeY + tileH + 8, cx, tapeY + tileH + 34], P.axis, 1.6, zeroOn * 0.75);
      g.text('0', cx, tapeY + tileH + 54, 24, 'number', {color: P.axis, a: zeroOn * 0.85});
    } else if (tk.kind === 'tag') {
      const col = P.cyan;
      const hi = mix(0.45, 1, tagsOn);
      g.rect([tk.x, tapeY, tk.w, tileH], col, mix(1.6, 3.0, tagsOn), tVis * hi, true, false, 12 * tagsOn);
      g.text(tk.latex, cx, cy, 24, 'sample', {
        color: col,
        a: tVis * hi,
        font: 'mono',
        weight: 700,
      });
    } else if (tk.kind === 'ans') {
      const hi = mix(0.65, 1, tagsOn);
      g.gradRect([tk.x, tapeY, tk.w, tileH], P.gold, P.orange, {
        line: P.gold,
        st: 2.2,
        a: tVis * hi * 0.9,
        glow: 14 * tagsOn,
        main: true,
      });
      g.text(tk.latex, cx, cy, 32, 'number', {color: P.bg, a: tVis * hi, weight: 700});
    } else {
      const hi = mix(0.45, 1, eosOn);
      g.rect([tk.x, tapeY, tk.w, tileH], P.purple, mix(1.8, 3.0, eosOn), tVis * hi, true, false, 14 * eosOn);
      g.text(tk.latex, cx, cy, 23, 'sample', {
        color: P.purple,
        a: tVis * hi,
        font: 'mono',
        weight: 700,
      });
    }
  }

  // Zero-reward baseline axis beneath thinking tokens
  g.line([92, tapeY + tileH + 74, 840, tapeY + tileH + 74], P.axis, 1.4, zeroOn * 0.65);
  g.tex(`r_t = 0 \\;\\; (t < T)`, 465, tapeY + tileH + 108, 28, 'formula', {color: P.gloss, a: zeroOn});

  // Glowing Cyan Caliper Scanner clamping <answer> 42 </answer>
  if (tagsOn > 0.01) {
    const calX0 = 844;
    const calX1 = 1448;
    const calTop = tapeY - 22;
    const calBot = tapeY + tileH + 22;
    const slide = mix(36, 0, tagsOn);
    g.path([[calX0 - slide + 28, calTop], [calX0 - slide, calTop], [calX0 - slide, calBot], [calX0 - slide + 28, calBot]], P.cyan, 3.4, tagsOn, true, false, 14);
    g.path([[calX1 + slide - 28, calTop], [calX1 + slide, calTop], [calX1 + slide, calBot], [calX1 + slide - 28, calBot]], P.cyan, 3.4, tagsOn, true, false, 14);
    safeText(g, 'XML Answer Parser', (calX0 + calX1) * 0.5, calTop - 22, 23, 'anchor', {
      color: P.cyan,
      a: tagsOn,
      weight: 700,
    });
  }

  // Extraction Zoom Ribbon feeding extracted answer -> Deterministic Verifier Gate
  const gateX = 945;
  const gateY = 550;
  const gateW = 400;
  const gateH = 148;
  const gateVis = clamp(termOn * 0.65 + parserOn * 0.35);

  g.zoomRibbon([1062, 1220, tapeY + tileH + 12], [gateX + 95, gateX + 305, gateY - 6], P.cyan, {
    fill2: P.gold,
    line: P.cyan,
    st: 2.0,
    a: gateVis * 0.9,
    fillAlpha: 0.24,
    t: clamp(termOn * 0.5 + parserOn * 0.5),
    glow: 10 * parserOn,
    main: true,
  });

  // Verifier Gate apparatus
  g.rect([gateX, gateY, gateW, gateH], P.cyan, 2.6, gateVis, true, false, 12 * parserOn);
  safeText(g, 'Deterministic Verifier', gateX + gateW * 0.5, gateY + 34, 24, 'anchor', {
    color: P.white,
    a: gateVis,
    weight: 700,
  });
  g.line([gateX + 28, gateY + 62, gateX + gateW - 28, gateY + 62], P.axis, 1.4, gateVis * 0.7);
  safeText(g, 'Extracted: 42', gateX + 34, gateY + 94, 22, 'number', {
    color: P.gold,
    a: gateVis,
    align: 'left',
  });
  safeText(g, 'Ground Truth: 42', gateX + 34, gateY + 126, 22, 'number', {
    color: P.green,
    a: gateVis,
    align: 'left',
  });

  // Two Crisp Binary Outcome Rails (Match -> R = 1 emerald; Mismatch -> R = 0 coral)
  const outX = 1525;
  const matchY = 576;
  const missY = 674;

  g.bezier(
    [gateX + gateW + 8, gateY + 52],
    [gateX + gateW + 85, gateY + 52],
    [outX - 75, matchY],
    [outX - 10, matchY],
    P.green,
    {st: 3.6, a: binOn, t: binOn, arrow: true, glow: 14, main: true},
  );
  g.rect([outX, matchY - 34, 245, 68], P.green, 2.6, binOn, true, false, 14);
  g.tex(`\\textcolor{${P.green}}{R = 1}`, outX + 82, matchY, 30, 'formula', {color: P.green, a: binOn});
  safeText(g, 'Match', outX + 188, matchY, 22, 'anchor', {color: P.green, a: binOn, weight: 700});

  g.bezier(
    [gateX + gateW + 8, gateY + 102],
    [gateX + gateW + 85, gateY + 102],
    [outX - 75, missY],
    [outX - 10, missY],
    P.coral,
    {st: 2.6, a: binOn * 0.85, t: binOn, arrow: true, dashed: true, main: true},
  );
  g.rect([outX, missY - 34, 245, 68], P.coral, 2.0, binOn * 0.82, true);
  g.tex(`\\textcolor{${P.coral}}{R = 0}`, outX + 82, missY, 30, 'formula', {color: P.coral, a: binOn * 0.88});
  safeText(g, 'Otherwise', outX + 188, missY, 21, 'gloss', {color: P.coral, a: binOn * 0.85});

  // Lower-left summary binary reward domain formula (write completes well before stableFrame 1420)
  g.tex(`R(x, y) \\in \\{\\textcolor{${P.coral}}{0},\\, \\textcolor{${P.green}}{1}\\}`, 440, 630, 40, 'formula', {
    color: P.white,
    a: termOn,
    write: on(b, 'terminal', 44),
    glow: 10 * binOn,
  });
}
