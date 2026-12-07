// Act 4 (l06_31..l06_40): Geometric Margin Derivation & Optimal Margin Classifier Convex QP
// True 3Blue1Brown v4 Pure-English Standard (Zero-CJK, Zero PPT Clutter, 0-Jitter Locked Camera).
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
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  HYPER_2D,
  SAMPLES_2D,
  SAMPLES_3D,
  add3,
  drawArrow3D,
  drawCheckmark,
  drawConvexQPStage3D,
  drawCrossMark,
  drawFramedTex,
  drawPlanePatch3D,
  drawRightAngle2D,
  drawRightAngle3D,
  drawTexFrame,
  foot2D,
  lerp3,
  norm3,
  scale3,
  signedDist2D,
  sub3,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// Smooth 3D orbit glide that settles rock-steady well before the final reading window (maxDelta = 0).
function settledOrbit(frame: number, settleFrame: number, totalRad: number): number {
  return ease(frame / Math.max(1, settleFrame)) * totalRad;
}

// ---------------------------------------------------------------------------
// A4S01 (#31): l06_31_normal_vector_orthogonality (2885f)
// 3D separating hyperplane w^T x + b = 0, in-plane vector x_a - x_b,
// orthogonal proof w^T (x_a - x_b) = 0, 90 deg right angle & unit normal w / ||w||.
// ---------------------------------------------------------------------------
function s31NormalVectorOrthogonality(g: Stage, b: Clock) {
  const intro = b.intro(0.45);

  const planeT = on(b, 'plane', 52);
  const halvesT = on(b, 'halves', 54);
  const ptsT = on(b, 'pts', 52);
  const subW = on(b, 'subtract', 46);
  const orthoT = on(b, 'ortho', 52);
  const unitT = on(b, 'unit', 46);

  const drift = settledOrbit(b.frame, 2720, 0.34);
  const cam = makeCam3D({
    yaw: -0.58 + drift,
    pitch: 0.38,
    dist: 9.8,
    cx: 565,
    cy: 445,
    scale: 1040,
    target: [0, 0, 0.2],
  });

  // 3D feature-space base reference frame
  drawGrid3D(g, cam, {
    xRange: [-2.4, 2.4],
    yRange: [-2.4, 2.4],
    z: -1.45,
    stepX: 0.8,
    stepY: 0.8,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.16 * intro,
    borderAlpha: 0.38 * intro,
    st: 1.0,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [-2.35, 2.55],
    yRange: [-2.35, 2.55],
    zRange: [-1.45, 2.25],
    origin: [-2.35, -2.35, -1.45],
    ticks: 4,
    tickSize: 0.13,
    color: P.gloss,
    a: 0.54 * intro,
    st: 1.7,
    main: true,
  });

  // Tilted separating hyperplane in 3D
  const nHat = norm3([0.28, -0.22, 1.0]);
  const t1 = norm3([1.0, 0.0, -0.28]);
  const t2 = norm3([
    nHat[1] * t1[2] - nHat[2] * t1[1],
    nHat[2] * t1[0] - nHat[0] * t1[2],
    nHat[0] * t1[1] - nHat[1] * t1[0],
  ]);
  const center: Vec3 = [0, 0, 0.08];
  const planeVis = mix(0.24, 1, planeT) * intro;

  // Negative half-space samples (below the plane)
  if (halvesT > 0.01) {
    const negCoords: readonly [number, number, number][] = [
      [-1.05, -0.65, -0.82],
      [0.85, -0.95, -0.78],
      [-0.25, 0.95, -0.88],
      [1.15, 0.55, -0.95],
    ];
    for (const [u, v, d] of negCoords) {
      const p3 = add3(add3(center, add3(scale3(t1, u), scale3(t2, v))), scale3(nHat, d));
      const pr = cam.project(p3);
      if (pr.visible) {
        drawRing(g, pr.x, pr.y, 10, P.coral, {st: 2.7, a: 0.86 * halvesT * intro, glow: 8});
      }
    }
  }

  // Translucent golden separating hyperplane patch
  drawPlanePatch3D(g, cam, center, t1, t2, 2.08, 1.88, {
    color: P.gold,
    color2: P.gold,
    wireColor: P.gold,
    a: 0.25 * planeVis,
    borderColor: P.gold,
    borderAlpha: 0.86 * planeVis,
    nu: 8,
    nv: 8,
    main: true,
  });

  // Positive half-space samples (above the plane)
  if (halvesT > 0.01) {
    const posCoords: readonly [number, number, number][] = [
      [-1.15, 0.65, 0.95],
      [0.95, 0.85, 1.05],
      [-0.75, -0.85, 0.88],
      [1.25, -0.35, 0.98],
    ];
    for (const [u, v, d] of posCoords) {
      const p3 = add3(add3(center, add3(scale3(t1, u), scale3(t2, v))), scale3(nHat, d));
      const pr = cam.project(p3);
      if (pr.visible) {
        drawCross(g, pr.x, pr.y, 11, P.cyan, {st: 2.9, a: 0.94 * halvesT * intro, glow: 8});
      }
    }
    const posLbl = cam.project(add3(center, add3(scale3(t1, -1.78), scale3(nHat, 1.56))));
    if (posLbl.visible) {
      g.tex(`\\textcolor{${P.cyan}}{w^T x + b > 0}\\;(+1)`, posLbl.x - 10, posLbl.y - 26, 25, 'formula', {
        a: 0.92 * halvesT * intro,
        write: 1,
      });
    }
    const negLbl = cam.project(add3(center, add3(scale3(t1, 1.62), scale3(nHat, -1.42))));
    if (negLbl.visible) {
      g.tex(`\\textcolor{${P.coral}}{w^T x + b < 0}\\;(-1)`, negLbl.x + 18, negLbl.y + 34, 25, 'formula', {
        a: 0.9 * halvesT * intro,
        write: 1,
      });
    }
  }

  // Two points x_a, x_b on the hyperplane & in-plane vector (x_a - x_b)
  const pB = add3(center, add3(scale3(t1, -1.2), scale3(t2, -0.35)));
  const pA = add3(center, add3(scale3(t1, 1.1), scale3(t2, 0.42)));
  const inPlaneDir = norm3(sub3(pA, pB));

  if (ptsT > 0.01) {
    const sB = cam.project(pB);
    const sA = cam.project(pA);
    drawArrow3D(g, cam, pB, pA, P.cyan, {st: 4.0, a: 0.96 * ptsT * intro, t: ptsT, glow: 12});
    if (sB.visible) {
      drawGlowDot(g, sB.x, sB.y, 8, P.cyan, {a: ptsT * intro, glow: 12});
      g.tex(`\\textcolor{${P.cyan}}{x_b}`, sB.x - 34, sB.y + 24, 30, 'formula', {a: ptsT * intro, write: 1});
    }
    if (sA.visible) {
      drawGlowDot(g, sA.x, sA.y, 8, P.cyan, {a: ptsT * intro, glow: 12});
      g.tex(`\\textcolor{${P.cyan}}{x_a}`, sA.x + 36, sA.y + 18, 30, 'formula', {a: ptsT * intro, write: 1});
    }
    const midPlane = cam.project(add3(lerp3(pB, pA, 0.52), scale3(t2, -0.46)));
    if (midPlane.visible) {
      g.tex(`\\textcolor{${P.cyan}}{x_a - x_b}`, midPlane.x - 16, midPlane.y + 8, 27, 'formula', {
        a: 0.95 * ptsT * intro,
        write: 1,
      });
    }
  }

  // Normal vector w rising orthogonally + 90 deg right-angle square
  const foot = lerp3(pB, pA, 0.46);
  const wTip = add3(foot, scale3(nHat, 1.98));

  if (orthoT > 0.01) {
    drawArrow3D(g, cam, foot, wTip, P.gold, {st: 4.4, a: 0.98 * orthoT * intro, t: orthoT, glow: 14});
    drawRightAngle3D(g, cam, foot, inPlaneDir, nHat, 0.34, P.gold, 0.96 * orthoT * intro, 2.6);
    const sTip = cam.project(wTip);
    if (sTip.visible) {
      g.tex(`\\textcolor{${P.gold}}{w}`, sTip.x + 30, sTip.y - 6, 38, 'formula', {
        a: orthoT * intro,
        write: 1,
        glow: 8,
      });
    }
    const sDeg = cam.project(add3(foot, add3(scale3(inPlaneDir, 0.58), scale3(nHat, 0.36))));
    if (sDeg.visible) {
      g.tex(`\\textcolor{${P.gold}}{90^{\\circ}}`, sDeg.x + 14, sDeg.y - 8, 25, 'formula', {
        a: 0.94 * orthoT * intro,
        write: 1,
      });
    }
  }

  // Unit normal w / ||w|| extracted brightly in P.green
  if (unitT > 0.01) {
    const offsetFoot = add3(foot, scale3(inPlaneDir, -0.24));
    const offsetTip = add3(offsetFoot, scale3(nHat, 1.0));
    drawArrow3D(g, cam, offsetFoot, offsetTip, P.green, {st: 4.6, a: 0.98 * unitT * intro, t: unitT, glow: 14});
    const sUnit = cam.project(add3(offsetTip, scale3(inPlaneDir, -0.62)));
    if (sUnit.visible) {
      g.tex(`\\textcolor{${P.green}}{\\frac{w}{\\|w\\|}}`, sUnit.x - 42, sUnit.y + 42, 30, 'formula', {
        a: unitT * intro,
        write: 1,
        glow: 10,
      });
    }
  }

  // Right derivation column (x = 1120..1850) — pure floating math, zero PPT chrome
  const rx = 1480;
  g.line([1095, 115, 1095, 795], P.axis, 1.4, 0.4 * intro, false, true);

  g.tex(`\\textcolor{${P.gold}}{w^T x + b = 0}`, rx, 175, 44, 'formula', {
    a: planeT * intro,
    write: planeT,
    glow: 8,
  });
  g.line([1245, 228, 1715, 228], P.axis, 1.4, 0.36 * planeT * intro, false, true);

  if (ptsT > 0.01) {
    g.tex(`\\begin{aligned} w^T \\textcolor{${P.cyan}}{x_a} + b &= 0 \\\\ w^T \\textcolor{${P.cyan}}{x_b} + b &= 0 \\end{aligned}`, rx, 325, 34, 'formula', {
      a: 0.92 * ptsT * intro,
      write: ptsT,
    });
  }

  if (subW > 0.01) {
    g.line([1245, 412, 1715, 412], P.axis, 1.6, 0.65 * subW * intro, false, true);
    drawFramedTex(g, {
      latex: `\\textcolor{${P.gold}}{w}^T (\\textcolor{${P.cyan}}{x_a - x_b}) = 0`,
      x: rx,
      y: 478,
      size: 42,
      a: subW * intro,
      write: subW,
      glow: 8,
      frameColor: P.gold,
      frameA: 0.78 * orthoT * intro,
      padX: 22,
      padY: 13,
      st: 2.0,
      frameGlow: 8,
    });
  }

  if (orthoT > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{w} \\;\\perp\\; \\{x : w^T x + b = 0\\}`, rx, 588, 32, 'formula', {
      a: 0.94 * orthoT * intro,
      write: orthoT,
    });
  }

  if (unitT > 0.01) {
    drawFramedTex(g, {
      latex: `\\hat{n} = \\textcolor{${P.green}}{\\frac{w}{\\|w\\|}}, \\qquad \\|\\hat{n}\\| = 1`,
      x: rx,
      y: 716,
      size: 38,
      a: unitT * intro,
      write: unitT,
      glow: 10,
      frameColor: P.green,
      frameA: 0.76 * unitT * intro,
      padX: 24,
      padY: 15,
      st: 2.0,
      frameGlow: 8,
      main: true,
    });
    safeText(g, 'Unit Normal', rx, 804, 22, 'gloss', {color: P.green, a: 0.9 * unitT * intro});
  }
}

// ---------------------------------------------------------------------------
// A4S02 (#32): l06_32_drop_perpendicular_proof (2696f)
// Official CS229 §6.3 drop-perpendicular proof: A = x^(i), foot B,
// substitute into w^T B + b = 0 -> gamma^(i) = (w^T x^(i) + b) / ||w||.
// ---------------------------------------------------------------------------
function s32DropPerpendicularProof(g: Stage, b: Clock) {
  const intro = b.intro(0.45);

  const ptAT = on(b, 'pointA', 46);
  const dropT = on(b, 'drop', 54);
  const stepT = on(b, 'stepBack', 56);
  const eqBW = on(b, 'eqB', 48);
  const substW = on(b, 'subst', 52);
  const solveW = on(b, 'solve', 48);

  const drift = settledOrbit(b.frame, 2420, 0.28);
  const cam = makeCam3D({
    yaw: -0.52 + drift,
    pitch: 0.36,
    dist: 9.4,
    cx: 500,
    cy: 460,
    scale: 1050,
    target: [0, 0, 0.32],
  });

  // Base grid
  drawGrid3D(g, cam, {
    xRange: [-2.2, 2.2],
    yRange: [-2.2, 2.2],
    z: -1.15,
    stepX: 0.733,
    stepY: 0.733,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.14 * intro,
    borderAlpha: 0.34 * intro,
    st: 1.0,
    main: true,
  });

  // Separating hyperplane tilted cleanly
  const nHat = norm3([0.24, -0.2, 1.0]);
  const t1 = norm3([1.0, 0.0, -0.24]);
  const t2 = norm3([
    nHat[1] * t1[2] - nHat[2] * t1[1],
    nHat[2] * t1[0] - nHat[0] * t1[2],
    nHat[0] * t1[1] - nHat[1] * t1[0],
  ]);
  const center: Vec3 = [0, 0, -0.1];

  drawPlanePatch3D(g, cam, center, t1, t2, 2.02, 1.86, {
    color: P.gold,
    color2: P.gold,
    wireColor: P.gold,
    a: 0.24 * intro,
    borderColor: P.gold,
    borderAlpha: 0.88 * intro,
    nu: 8,
    nv: 8,
    main: true,
  });

  const planeTag = cam.project(add3(center, add3(scale3(t1, -1.45), scale3(t2, -1.62))));
  if (planeTag.visible) {
    g.tex(`\\textcolor{${P.gold}}{w^T x + b = 0}`, planeTag.x + 14, planeTag.y + 52, 26, 'formula', {
      a: 0.9 * intro,
      write: 1,
    });
  }

  // Unit normal arrow standing cleanly on the left side of the plane
  const normBase = add3(center, add3(scale3(t1, -1.08), scale3(t2, 0.35)));
  const normTip = add3(normBase, scale3(nHat, 1.08));
  drawArrow3D(g, cam, normBase, normTip, P.gold, {st: 3.6, a: 0.92 * intro, glow: 10});
  drawRightAngle3D(g, cam, normBase, t1, nHat, 0.27, P.gold, 0.74 * intro, 2.0);
  const sNT = cam.project(normTip);
  if (sNT.visible) {
    g.tex(`\\textcolor{${P.gold}}{\\frac{w}{\\|w\\|}}`, sNT.x - 58, sNT.y - 10, 30, 'formula', {
      a: 0.95 * intro,
      write: 1,
    });
  }

  // Sample A = x^(i) in positive half-space & orthogonal foot B on hyperplane
  const footB = add3(center, add3(scale3(t1, 0.45), scale3(t2, -0.1)));
  const gammaLen = 1.84;
  const ptA = add3(footB, scale3(nHat, gammaLen));
  const sA = cam.project(ptA);
  const sB = cam.project(footB);

  if (ptAT > 0.01 && sA.visible) {
    drawRing(g, sA.x, sA.y, 17, P.cyan, {st: 2.3, a: 0.58 * ptAT * intro, glow: 8});
    drawGlowDot(g, sA.x, sA.y, 9, P.cyan, {a: ptAT * intro, glow: 14, main: true});
    g.tex(`\\textcolor{${P.cyan}}{A = x^{(i)}}`, sA.x + 26, sA.y - 22, 32, 'formula', {
      a: ptAT * intro,
      align: 'left',
      write: 1,
      glow: 6,
    });
  }

  // Drop perpendicular from A to foot B
  if (dropT > 0.01) {
    const curDrop = lerp3(ptA, footB, dropT);
    const sCur = cam.project(curDrop);
    if (sA.visible && sCur.visible) {
      g.line([sA.x, sA.y, sCur.x, sCur.y], P.green, 3.8, 0.96 * intro, false, true, true, 10);
    }
    if (dropT > 0.72 && sB.visible) {
      const bVis = ease((dropT - 0.72) / 0.28);
      drawGlowDot(g, sB.x, sB.y, 8, P.gold, {a: bVis * intro, glow: 14});
      drawRightAngle3D(g, cam, footB, scale3(t1, -1), nHat, 0.31, P.green, 0.95 * bVis * intro, 2.4);
      g.tex(`\\textcolor{${P.gold}}{B}`, sB.x + 24, sB.y + 18, 32, 'formula', {
        a: bVis * intro,
        align: 'left',
        write: 1,
      });
    }
    const midAB = cam.project(lerp3(ptA, footB, 0.48));
    if (midAB.visible) {
      g.tex(`\\textcolor{${P.green}}{\\gamma^{(i)}}`, midAB.x + 56, midAB.y - 24, 34, 'formula', {
        a: 0.96 * dropT * intro,
        write: 1,
        glow: 8,
      });
    }
  }

  // Animated reverse displacement vector from A to B along -w/||w||
  if (stepT > 0.01) {
    const shiftSide = scale3(t1, -0.24);
    drawArrow3D(g, cam, add3(ptA, shiftSide), add3(footB, shiftSide), P.lightCyan, {
      st: 3.2,
      a: 0.94 * stepT * intro,
      t: stepT,
      glow: 8,
    });
    const midRev = cam.project(add3(lerp3(ptA, footB, 0.24), scale3(t1, -0.6)));
    if (midRev.visible) {
      g.tex(`-\\textcolor{${P.green}}{\\gamma^{(i)}}\\frac{w}{\\|w\\|}`, midRev.x - 24, midRev.y - 46, 26, 'formula', {
        a: 0.95 * stepT * intro,
        write: 1,
      });
    }
  }

  // Right derivation zone (x = 995..1855) — pure 3-line CS229 §6.3 algebra proof
  g.line([975, 108, 975, 800], P.axis, 1.4, 0.4 * intro, false, true);
  const dx = 1425;
  g.line([1180, 174, 1670, 174], P.axis, 1.4, 0.35 * intro, false, true);

  // Line 1: Foot B
  if (eqBW > 0.01) {
    safeText(g, 'Foot Point B', dx, 146, 22, 'gloss', {color: P.gold, a: 0.88 * eqBW * intro});
    g.tex(
      `\\textcolor{${P.gold}}{B} = \\textcolor{${P.cyan}}{x^{(i)}} - \\textcolor{${P.green}}{\\gamma^{(i)}}\\frac{w}{\\|w\\|}`,
      dx,
      224,
      40,
      'formula',
      {a: eqBW * intro, write: eqBW, glow: 6},
    );
  }

  // Line 2: Substitute B into w^T B + b = 0
  if (substW > 0.01) {
    g.line([dx, 286, dx, 342], P.axis, 2.0, 0.74 * substW * intro, true, false);
    g.tex(`\\textcolor{${P.gold}}{w^T B + b = 0}`, dx, 378, 26, 'formula', {
      a: 0.88 * substW * intro,
      write: 1,
    });
    g.tex(`w^T\\!\\left(\\textcolor{${P.cyan}}{x^{(i)}} - \\textcolor{${P.green}}{\\gamma^{(i)}}\\frac{w}{\\|w\\|}\\right) + b = 0`, dx, 462, 36, 'formula', {
      a: substW * intro,
      write: substW,
    });
    g.tex(`w^T \\textcolor{${P.cyan}}{x^{(i)}} - \\textcolor{${P.green}}{\\gamma^{(i)}}\\frac{\\textcolor{${P.gold}}{w^T w}}{\\|w\\|} + b = 0`, dx, 556, 32, 'formula', {
      a: 0.88 * substW * intro,
      write: substW,
    });
  }

  // Line 3: Solve using w^T w = ||w||^2
  if (solveW > 0.01) {
    g.tex(`\\left(w^T w = \\|w\\|^2\\right)`, dx, 628, 24, 'formula', {
      color: P.gold,
      a: 0.88 * solveW * intro,
      write: 1,
    });
    drawFramedTex(g, {
      latex: `\\textcolor{${P.green}}{\\gamma^{(i)}} = \\frac{w^T \\textcolor{${P.cyan}}{x^{(i)}} + b}{\\|w\\|} = \\left(\\frac{w}{\\|w\\|}\\right)^T \\!\\textcolor{${P.cyan}}{x^{(i)}} + \\frac{b}{\\|w\\|}`,
      x: dx,
      y: 734,
      size: 35,
      a: solveW * intro,
      write: solveW,
      glow: 10,
      frameColor: P.green,
      frameA: 0.84 * solveW * intro,
      padX: 22,
      padY: 15,
      st: 2.2,
      frameGlow: 10,
      main: true,
    });
  }
}

// ---------------------------------------------------------------------------
// A4S03 (#33): l06_33_signed_geometric_margin (2642f)
// Signed geometric margin + two golden properties:
// (1) ||w|| = 1 => gamma = gamma_hat, (2) (2w, 2b) exact 2/2 cancellation.
// ---------------------------------------------------------------------------
function s33SignedGeometricMargin(g: Stage, b: Clock) {
  const intro = b.intro(0.45);

  const signT = on(b, 'sign', 42);
  const formW = on(b, 'formula', 48);
  const prop1T = on(b, 'prop1', 48);
  const prop2T = on(b, 'prop2', 46);
  const scale2T = on(b, 'scale2', 44);
  const cancelT = on(b, 'cancel', 20);

  // Upper Hero Formula Zone (y = 95..275) — strictly phase-disjoint transitions
  const [signOut, formIn] = phaseSwap(on(b, 'formula', 40));
  const [f1A, f2A] = phaseSwap(on(b, 'ratio', 42));

  if (signT > 0.01 && signOut > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{y^{(i)} = +1} \\qquad \\textcolor{${P.coral}}{y^{(i)} = -1}`, 960, 172, 40, 'formula', {
      a: signT * signOut * intro,
      write: 1,
    });
  }
  if (formIn > 0.01 && f1A > 0.01) {
    g.tex(`\\textcolor{${P.green}}{\\gamma^{(i)}} = \\textcolor{${P.gold}}{y^{(i)}}\\!\\left(\\left(\\frac{w}{\\|w\\|}\\right)^T \\!\\textcolor{${P.cyan}}{x^{(i)}} + \\frac{b}{\\|w\\|}\\right)`, 960, 172, 44, 'formula', {
      a: formIn * f1A * intro,
      write: formW,
      glow: 8,
    });
  }
  if (f2A > 0.01) {
    drawFramedTex(g, {
      latex: `\\textcolor{${P.green}}{\\gamma^{(i)}} = \\textcolor{${P.gold}}{y^{(i)}}\\!\\left(\\left(\\frac{w}{\\|w\\|}\\right)^T \\!\\textcolor{${P.cyan}}{x^{(i)}} + \\frac{b}{\\|w\\|}\\right) = \\frac{\\textcolor{${P.purple}}{\\hat{\\gamma}^{(i)}}}{\\textcolor{${P.gold}}{\\|w\\|}}`,
      x: 960,
      y: 172,
      size: 42,
      a: f2A * intro,
      write: 1,
      glow: 10,
      frameColor: P.green,
      frameA: 0.74 * f2A * intro,
      padX: 26,
      padY: 16,
      st: 2.0,
      frameGlow: 8,
      main: true,
    });
  }

  // Subtle horizontal divider
  g.line([100, 304, 1820, 304], P.axis, 1.4, 0.44 * intro, false, true);

  const baseStageA = mix(0.28, 1, prop1T) * intro;

  // === LEFT GEOMETRY (x = 90..920, y = 340..825): Property 1 — Unit Norm ||w|| = 1 ===
  const cx1 = 295;
  const cy1 = 580;
  const rUnit = 128;

  safeText(g, 'Unit Norm', 495, 358, 25, 'anchor', {
    color: P.gold,
    a: baseStageA,
    weight: 700,
  });

  // Unit circle gauge
  g.line([cx1 - rUnit - 38, cy1, cx1 + rUnit + 38, cy1], P.axis, 1.6, 0.65 * baseStageA, true, true);
  g.line([cx1, cy1 + rUnit + 32, cx1, cy1 - rUnit - 38], P.axis, 1.6, 0.65 * baseStageA, true, true);
  drawRing(g, cx1, cy1, rUnit, P.green, {st: 2.8, a: 0.88 * baseStageA, glow: 8, segs: 64, main: true});

  // Deterministic vector w locking cleanly onto unit circle (0 idle sine oscillation!)
  const ang1 = mix(-0.76, -0.58, prop1T);
  const wLen1 = mix(1.42, 1.0, prop1T);
  const wx1 = cx1 + Math.cos(ang1) * rUnit * wLen1;
  const wy1 = cy1 + Math.sin(ang1) * rUnit * wLen1;
  g.line([cx1, cy1, wx1, wy1], P.gold, 4.0, 0.96 * baseStageA, true, true, false, 10);
  drawGlowDot(g, wx1, wy1, 7, P.gold, {a: baseStageA, glow: 12});
  g.tex(`\\textcolor{${P.green}}{r = 1}`, cx1 + rUnit + 52, cy1 + 28, 26, 'formula', {
    a: 0.9 * baseStageA,
    write: 1,
  });

  // Property 1 equation beside unit circle (phase-disjoint standby -> active)
  const [p1Standby, p1Active] = phaseSwap(prop1T);
  if (p1Standby > 0.01) {
    g.tex(`\\|w\\| = 1 \\;\\Rightarrow\\; \\gamma^{(i)} = \\hat{\\gamma}^{(i)}`, 685, 580, 29, 'formula', {
      color: P.gloss,
      a: 0.36 * p1Standby * intro,
      write: 1,
    });
  }
  if (p1Active > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\|w\\| = 1}`, 685, 502, 38, 'formula', {
      a: p1Active * intro,
      write: 1,
      glow: 6,
    });
    g.line([685, 548, 685, 598], P.green, 2.6, 0.92 * p1Active * intro, true, false);
    g.tex(`\\textcolor{${P.green}}{\\gamma^{(i)}} = \\textcolor{${P.purple}}{\\hat{\\gamma}^{(i)}}`, 685, 650, 42, 'formula', {
      a: p1Active * intro,
      write: 1,
      glow: 10,
    });
  }

  // Center vertical divider
  g.line([960, 340, 960, 815], P.axis, 1.4, 0.42 * intro, false, true);

  // === RIGHT GEOMETRY (x = 995..1840, y = 340..825): Property 2 — Scale Invariance (2w, 2b) ===
  const prop2Vis = mix(0.28, 1, prop2T) * intro;

  safeText(g, 'Scale Invariant', 1420, 358, 25, 'anchor', {
    color: P.cyan,
    a: prop2Vis,
    weight: 700,
  });

  // 2D hyperplane geometry: w -> 2w stretches while perpendicular distance stays locked
  const hx0 = 1040;
  const hy0 = 735;
  const hx1 = 1365;
  const hy1 = 480;
  g.line([hx0, hy0, hx1, hy1], P.gold, 3.4, 0.94 * prop2Vis, false, true, false, 8);

  const dxH = hx1 - hx0;
  const dyH = hy1 - hy0;
  const lH = Math.hypot(dxH, dyH);
  const nxH = dyH / lH;
  const nyH = -dxH / lH;
  const footPt: Point = [mix(hx0, hx1, 0.58), mix(hy0, hy1, 0.58)];
  const samplePt: Point = [footPt[0] + nxH * 116, footPt[1] + nyH * 116];

  g.line([samplePt[0], samplePt[1], footPt[0], footPt[1]], P.green, 3.6, 0.96 * prop2Vis, false, true, true, 10);
  drawRightAngle2D(g, footPt, [dxH, dyH], [nxH, nyH], 15, P.green, 0.92 * prop2Vis);
  drawCross(g, samplePt[0], samplePt[1], 10.5, P.cyan, {st: 2.9, a: 0.96 * prop2Vis, glow: 8});
  g.tex(
    `\\textcolor{${P.green}}{\\gamma^{(i)}}`,
    (samplePt[0] + footPt[0]) * 0.5 + 48,
    (samplePt[1] + footPt[1]) * 0.5 - 6,
    28,
    'formula',
    {a: 0.96 * prop2Vis, write: 1},
  );

  // Normal vector arrow stretching w -> 2w
  const nOrigin: Point = [mix(hx0, hx1, 0.28), mix(hy0, hy1, 0.28)];
  const stretch = mix(1.0, 2.0, scale2T);
  const wTip2: Point = [nOrigin[0] + nxH * 58 * stretch, nOrigin[1] + nyH * 58 * stretch];
  g.line([nOrigin[0], nOrigin[1], wTip2[0], wTip2[1]], P.gold, 3.8, 0.94 * prop2Vis, true, true, false, 8);
  const [wLblA, w2LblA] = crossfade(scale2T);
  if (wLblA > 0.02) {
    g.tex(`\\textcolor{${P.gold}}{w}`, wTip2[0] - 24, wTip2[1] - 14, 28, 'formula', {
      a: wLblA * prop2Vis,
      write: 1,
    });
  }
  if (w2LblA > 0.02) {
    g.tex(`\\textcolor{${P.gold}}{2w}`, wTip2[0] - 34, wTip2[1] - 14, 30, 'formula', {
      a: w2LblA * prop2Vis,
      write: 1,
      glow: 8,
    });
  }

  // Right cancellation algebra: (w, b) -> (2w, 2b) => (2 * gamma_hat) / (2 * ||w||) = gamma
  if (prop2T > 0.01) {
    g.tex(`(w, b) \\mapsto (\\textcolor{${P.gold}}{2}w,\\; \\textcolor{${P.gold}}{2}b)`, 1618, 500, 32, 'formula', {
      a: prop2T * intro,
      write: prop2T,
    });
  }

  if (scale2T > 0.01) {
    const cancelEq = `\\frac{\\textcolor{${P.gold}}{2}\\,\\textcolor{${P.purple}}{\\hat{\\gamma}^{(i)}}}{\\textcolor{${P.gold}}{2}\\,\\|w\\|} = \\textcolor{${P.green}}{\\gamma^{(i)}}`;
    g.tex(cancelEq, 1618, 648, 44, 'formula', {a: scale2T * intro, write: scale2T, glow: 8});

    if (cancelT > 0.01) {
      const sTopX = 1515;
      const sTopY = 616;
      const sBotX = 1511;
      const sBotY = 681;
      g.line(
        [sTopX - 16, sTopY + 15, mix(sTopX - 16, sTopX + 16, cancelT), mix(sTopY + 15, sTopY - 15, cancelT)],
        P.coral,
        3.6,
        0.98 * intro,
        false,
        false,
        false,
        8,
      );
      g.line(
        [sBotX - 16, sBotY + 15, mix(sBotX - 16, sBotX + 16, cancelT), mix(sBotY + 15, sBotY - 15, cancelT)],
        P.coral,
        3.6,
        0.98 * intro,
        false,
        false,
        false,
        8,
      );
    }
  }
}

// ---------------------------------------------------------------------------
// A4S04 (#34): l06_34_dataset_geometric_margin (2364f)
// Dataset geometric margin gamma = min_i gamma^(i), gamma_hat vs gamma contrast,
// and scaling freedom (||w||=1, |w_1|=5, gamma_hat=1) keeping hyperplane invariant.
// ---------------------------------------------------------------------------
function s34DatasetGeometricMargin(g: Stage, b: Clock) {
  const intro = b.intro(0.45);

  const dropsT = on(b, 'allDrops', 48);
  const minT = on(b, 'minGlow', 52);
  const contrastW = on(b, 'contrast', 46);
  const freeT = on(b, 'freedom', 46);
  const r1T = on(b, 'rule1', 36);
  const r2T = on(b, 'rule2', 36);
  const r3T = on(b, 'rule3', 36);

  // Left 2D Feature Space Stage (x = 110..990, y = 100..785)
  const ax = createAxes2D({
    x0: 115,
    y0: 785,
    x1: 980,
    y1: 105,
    xRange: [0, 6],
    yRange: [0, 6],
  });
  drawAxes2D(g, ax, {
    a: 0.86 * intro,
    xTicks: [1, 2, 3, 4, 5],
    yTicks: [1, 2, 3, 4, 5],
    gridAlpha: 0.12,
    main: true,
  });
  g.tex('x_1', ax.x1 + 36, ax.y0 + 4, 27, 'formula', {color: P.gloss, a: 0.9 * intro, write: 1});
  g.tex('x_2', ax.x0 - 4, ax.y1 - 36, 27, 'formula', {color: P.gloss, a: 0.9 * intro, write: 1});

  // Separating hyperplane 0.6*x + 0.8*y - 3.8 = 0
  const hyA: Point = [ax.px(0.25), ax.py((3.8 - 0.6 * 0.25) / 0.8)];
  const hyB: Point = [ax.px(5.75), ax.py((3.8 - 0.6 * 5.75) / 0.8)];
  g.line([hyA[0], hyA[1], hyB[0], hyB[1]], P.gold, 3.8, 0.96 * intro, false, true, false, 10);

  // Parallel dashed margin corridor at distance gamma = 0.72
  if (minT > 0.01) {
    const offY = HYPER_2D.minMargin / HYPER_2D.wy;
    const p1A: Point = [ax.px(0.35), ax.py((3.8 - 0.6 * 0.35) / 0.8 + offY)];
    const p1B: Point = [ax.px(5.65), ax.py((3.8 - 0.6 * 5.65) / 0.8 + offY)];
    const m1A: Point = [ax.px(0.35), ax.py((3.8 - 0.6 * 0.35) / 0.8 - offY)];
    const m1B: Point = [ax.px(5.65), ax.py((3.8 - 0.6 * 5.65) / 0.8 - offY)];
    g.line([p1A[0], p1A[1], p1B[0], p1B[1]], P.green, 2.2, 0.62 * minT * intro, false, false, true);
    g.line([m1A[0], m1A[1], m1B[0], m1B[1]], P.green, 2.2, 0.62 * minT * intro, false, false, true);
  }

  // Dynamic normal vector w scaling across rule1 -> rule2 -> rule3 while hyperplane stays locked!
  const wScale = 1.0 + 1.15 * r2T - 0.78 * r3T;
  const anchorX = 4.25;
  const anchorY = (3.8 - 0.6 * anchorX) / 0.8;
  const wBase: Point = [ax.px(anchorX), ax.py(anchorY)];
  const wHead: Point = [
    ax.px(anchorX + HYPER_2D.wx * 0.82 * wScale),
    ax.py(anchorY + HYPER_2D.wy * 0.82 * wScale),
  ];
  g.line([wBase[0], wBase[1], wHead[0], wHead[1]], P.gold, 3.8, 0.92 * intro, true, false, false, 8);
  g.tex(`\\textcolor{${P.gold}}{w}`, wHead[0] + 24, wHead[1] + 6, 30, 'formula', {a: 0.94 * intro, write: 1});

  // Drop perpendiculars from all 14 samples; spotlight shortest bottleneck gamma = min_i gamma^(i)
  for (const s of SAMPLES_2D) {
    const sx = ax.px(s.x);
    const sy = ax.py(s.y);
    const [fx, fy] = foot2D(s);
    const sfx = ax.px(fx);
    const sfy = ax.py(fy);
    const isMin = Boolean(s.isMin);

    if (dropsT > 0.01) {
      const curX = mix(sx, sfx, dropsT);
      const curY = mix(sy, sfy, dropsT);
      const dimAlpha = isMin ? 0.96 : mix(0.68, 0.2, minT);
      const lineCol = isMin ? P.green : P.gloss;
      g.line(
        [sx, sy, curX, curY],
        lineCol,
        isMin ? 3.6 : 1.7,
        dimAlpha * dropsT * intro,
        false,
        false,
        !isMin,
        isMin ? 10 : 0,
      );
      if (isMin && minT > 0.25) {
        const ra = ease((minT - 0.25) / 0.75);
        drawRightAngle2D(
          g,
          [sfx, sfy],
          [hyB[0] - hyA[0], hyB[1] - hyA[1]],
          [sx - sfx, sy - sfy],
          12,
          P.green,
          0.92 * ra * intro,
        );
      }
    }

    const ptA = isMin ? 1 : mix(0.92, 0.44, minT);
    if (s.label === 1) {
      drawCross(g, sx, sy, isMin ? 11.5 : 9.5, P.cyan, {st: isMin ? 3.2 : 2.6, a: ptA * intro, glow: isMin ? 10 : 4});
    } else {
      drawRing(g, sx, sy, isMin ? 11 : 9, P.coral, {st: isMin ? 3.0 : 2.5, a: ptA * intro, glow: isMin ? 10 : 4});
    }
    if (isMin && minT > 0.1) {
      drawRing(g, sx, sy, 19, P.gold, {st: 2.3, a: 0.78 * minT * intro, glow: 10});
    }
  }

  // Spotlight label gamma on primary minimum perpendicular
  if (minT > 0.05) {
    const pMin = SAMPLES_2D[0];
    const [fx, fy] = foot2D(pMin);
    const mx = (ax.px(pMin.x) + ax.px(fx)) * 0.5;
    const my = (ax.py(pMin.y) + ax.py(fy)) * 0.5;
    g.tex(`\\textcolor{${P.green}}{\\gamma}`, mx + 36, my + 8, 32, 'formula', {
      a: minT * intro,
      write: 1,
      glow: 10,
    });
    const dVal = signedDist2D(pMin);
    safeText(g, `min = ${dVal.toFixed(2)}`, ax.x1 - 76, ax.y1 + 26, 22, 'number', {
      color: P.green,
      a: 0.88 * minT * intro,
    });
  }

  // === RIGHT COLUMN (x = 1090..1855): Dataset Margin + Notation Contrast + Scaling Freedom ===
  const rx = 1480;
  g.line([1070, 108, 1070, 795], P.axis, 1.4, 0.4 * intro, false, true);

  // 1) Dataset geometric margin definition
  const defEq = `\\textcolor{${P.green}}{\\gamma} = \\min_{i=1,\\dots,m}\\; \\textcolor{${P.green}}{\\gamma^{(i)}}`;
  g.tex(defEq, rx, 178, 44, 'formula', {a: dropsT * intro, write: dropsT, glow: 8});
  if (minT > 0.01) {
    drawTexFrame(g, defEq, rx, 178, 44, 'center', P.green, {
      a: 0.78 * minT * intro,
      padX: 24,
      padY: 15,
      st: 2.1,
      glow: 8,
      main: true,
    });
  }

  // 2) Ultra-clean borderless contrast: gamma_hat vs gamma (1–3 word labels ONLY)
  if (contrastW > 0.01) {
    g.gradRect([1135, 316, 7, 86], P.purple, P.coral, {
      dir: 'y',
      line: P.purple,
      st: 0,
      a: 0.92 * contrastW * intro,
      main: true,
    });
    g.tex(`\\textcolor{${P.purple}}{\\hat{\\gamma}}`, 1202, 358, 44, 'formula', {
      a: contrastW * intro,
      write: contrastW,
      glow: 8,
    });
    safeText(g, 'Functional Margin', 1270, 344, 26, 'anchor', {
      color: P.white,
      align: 'left',
      a: contrastW * intro,
    });
    safeText(g, 'Scale Sensitive', 1270, 382, 21, 'gloss', {
      color: P.coral,
      align: 'left',
      a: 0.92 * contrastW * intro,
    });

    g.gradRect([1135, 474, 7, 86], P.green, P.cyan, {
      dir: 'y',
      line: P.green,
      st: 0,
      a: 0.92 * contrastW * intro,
      main: true,
    });
    g.tex(`\\textcolor{${P.green}}{\\gamma}`, 1202, 516, 44, 'formula', {
      a: contrastW * intro,
      write: contrastW,
      glow: 8,
    });
    safeText(g, 'Geometric Margin', 1270, 502, 26, 'anchor', {
      color: P.white,
      align: 'left',
      a: contrastW * intro,
    });
    safeText(g, 'Scale Invariant', 1270, 540, 21, 'gloss', {
      color: P.green,
      align: 'left',
      a: 0.92 * contrastW * intro,
    });
  }

  // 3) Scaling freedom conventions
  if (freeT > 0.01) {
    safeText(g, 'Scaling Freedom', rx, 636, 23, 'gloss', {
      color: P.gold,
      a: 0.92 * freeT * intro,
    });

    const rules: readonly {latex: string; x: number; t: number; col: string}[] = [
      {latex: `\\|w\\| = 1`, x: 1218, t: r1T, col: P.cyan},
      {latex: `|w_1| = 5`, x: 1478, t: r2T, col: P.gold},
      {latex: `\\hat{\\gamma} = 1`, x: 1738, t: r3T, col: P.green},
    ];
    for (const r of rules) {
      const vis = mix(0.28, 1.0, r.t) * freeT * intro;
      g.tex(`\\textcolor{${r.col}}{${r.latex}}`, r.x, 720, 33, 'formula', {a: vis, write: 1, glow: 8 * r.t});
      if (r.t > 0.05) {
        drawTexFrame(g, r.latex, r.x, 720, 33, 'center', r.col, {
          a: 0.82 * r.t * intro,
          padX: 18,
          padY: 12,
          st: 2.0,
          glow: 6,
          main: true,
        });
      }
    }
  }
}

// ---------------------------------------------------------------------------
// A4S05 (#35): l06_35_optimal_margin_classifier_goal (2200f)
// 3D Maximum-Margin Street Stage: golden hyperplane rotates into optimal orientation,
// parallel guardrails expand outward until locked by closest cyan & coral samples!
// ---------------------------------------------------------------------------
function s35OptimalMarginClassifierGoal(g: Stage, b: Clock) {
  const intro = b.intro(0.45);

  const cloudsT = on(b, 'clouds', 48);
  const goalW = on(b, 'goal', 48);
  const maxPulse = on(b, 'maxGamma', 44);
  const expandT = on(b, 'expand', 320);
  const lockT = on(b, 'lock', 48);

  const orbit = settledOrbit(b.frame, 1940, 0.48);
  const cam = makeCam3D({
    yaw: -0.78 + orbit,
    pitch: 0.34,
    dist: 9.4,
    cx: 615,
    cy: 470,
    scale: 1120,
    target: [0, 0, 0.05],
  });

  // Base 3D floor grid
  drawGrid3D(g, cam, {
    xRange: [-2.4, 2.4],
    yRange: [-2.0, 2.0],
    z: -1.35,
    stepX: 0.8,
    stepY: 0.8,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.16 * intro,
    borderAlpha: 0.36 * intro,
    st: 1.0,
    main: true,
  });

  // Plane rotates smoothly from tilted suboptimal (-0.30 rad) to optimal (0.0 rad)
  // while half-width expands from 0.24 -> 0.92 (exact distance to support vectors)
  const tilt = mix(-0.3, 0.0, ease(expandT));
  const halfGap = mix(0.24, 0.92, ease(expandT));

  const nHat: Vec3 = [Math.cos(tilt), Math.sin(tilt), 0];
  const t1: Vec3 = [-Math.sin(tilt), Math.cos(tilt), 0];
  const t2: Vec3 = [0, 0, 1];

  const planeFn = (offset: number) => (u: number, v: number): Vec3 => [
    offset * nHat[0] + u * t1[0] + v * t2[0],
    offset * nHat[1] + u * t1[1] + v * t2[1],
    offset * nHat[2] + u * t1[2] + v * t2[2],
  ];

  const railA = mix(0.08, 0.22, expandT) * intro;
  drawSurfaces3D(g, cam, [
    {
      fn: planeFn(-halfGap),
      uRange: [-1.45, 1.45],
      vRange: [-1.25, 1.25],
      opts: {
        nu: 6,
        nv: 6,
        color: P.coral,
        wireColor: P.coral,
        wireSt: 0.45,
        a: railA,
        shadeStrength: 0.35,
        yMaxScreen: 865,
        main: true,
      },
    },
    {
      fn: planeFn(0),
      uRange: [-1.55, 1.55],
      vRange: [-1.3, 1.3],
      opts: {
        nu: 7,
        nv: 7,
        color: P.gold,
        wireColor: P.gold,
        wireSt: 0.55,
        a: 0.28 * intro,
        shadeStrength: 0.35,
        yMaxScreen: 865,
        main: true,
      },
    },
    {
      fn: planeFn(halfGap),
      uRange: [-1.45, 1.45],
      vRange: [-1.25, 1.25],
      opts: {
        nu: 6,
        nv: 6,
        color: P.cyan,
        wireColor: P.cyan,
        wireSt: 0.45,
        a: railA,
        shadeStrength: 0.35,
        yMaxScreen: 865,
        main: true,
      },
    },
  ]);

  // Crisp perimeter frames for center plane and expanding guardrails
  for (const [off, col, st, a] of [
    [0, P.gold, 2.5, 0.92 * intro],
    [halfGap, P.cyan, 1.9, mix(0.25, 0.86, expandT) * intro],
    [-halfGap, P.coral, 1.9, mix(0.25, 0.86, expandT) * intro],
  ] as const) {
    const fn = planeFn(off);
    const hu = off === 0 ? 1.55 : 1.45;
    const hv = off === 0 ? 1.3 : 1.25;
    drawCurve3D(g, cam, [fn(-hu, -hv), fn(hu, -hv), fn(hu, hv), fn(-hu, hv), fn(-hu, -hv)], col, {
      st,
      a,
      glow: off === 0 ? 8 : 5,
    });
  }

  // Depth-sorted 3D data clouds
  const cloudVis = mix(0.45, 1.0, cloudsT) * intro;
  const projected = SAMPLES_3D.map((s) => ({s, pr: cam.project(s.p)})).sort((a, c) => c.pr.depth - a.pr.depth);

  for (const {s, pr} of projected) {
    if (!pr.visible) continue;
    const isSV = Boolean(s.isSupport);
    const ptA = isSV ? cloudVis : mix(cloudVis, cloudVis * 0.46, lockT);
    const rad = isSV ? 10 : 7.8;

    if (isSV && lockT > 0.05) {
      const footP = cam.project([0, s.p[1], s.p[2]]);
      if (footP.visible) {
        g.line([pr.x, pr.y, footP.x, footP.y], P.green, 2.8, 0.9 * lockT * intro, false, false, true, 8);
      }
      drawRing(g, pr.x, pr.y, 18, P.gold, {st: 2.6, a: 0.94 * lockT * intro, glow: 12});
    }

    if (s.label === 1) {
      drawGlowDot(g, pr.x, pr.y, rad, P.cyan, {a: ptA, glow: isSV ? 12 : 6, main: true});
    } else {
      drawGlowDot(g, pr.x, pr.y, rad, P.coral, {a: ptA, glow: isSV ? 12 : 6, main: true});
    }
  }

  // Live 3D double-headed caliper spanning street width 2*gamma
  const calL = cam.project(add3(scale3(nHat, -halfGap), [0, 0, -1.32]));
  const calR = cam.project(add3(scale3(nHat, halfGap), [0, 0, -1.32]));
  if (calL.visible && calR.visible && expandT > 0.05) {
    g.line([calL.x, calL.y, calR.x, calR.y], P.green, 3.4, 0.96 * expandT * intro, true, true, false, 10);
    g.line([calR.x, calR.y, calL.x, calL.y], P.green, 3.4, 0.96 * expandT * intro, true, false, false, 10);
    g.tex(`\\textcolor{${P.green}}{2\\gamma}`, (calL.x + calR.x) * 0.5, Math.max(calL.y, calR.y) + 36, 32, 'formula', {
      a: expandT * intro,
      write: 1,
      glow: 8,
    });
  }

  // Right Goal & Live Margin Gauge Panel (x = 1200..1855)
  g.line([1185, 118, 1185, 790], P.axis, 1.4, 0.4 * intro, false, true);
  const rx = 1525;

  safeText(g, 'Optimal Margin', rx, 200, 28, 'anchor', {
    color: P.gold,
    a: mix(0.35, 1, goalW) * intro,
    weight: 700,
  });

  if (goalW > 0.01) {
    const goalEq = `\\max_{w,\\, b}\\; \\textcolor{${P.green}}{\\gamma} = \\max_{w,\\, b}\\; \\min_{i=1,\\dots,m}\\; \\textcolor{${P.green}}{\\gamma^{(i)}}`;
    g.tex(goalEq, rx, 340, 38, 'formula', {a: goalW * intro, write: goalW, glow: 8});
    if (maxPulse > 0.01) {
      drawTexFrame(g, goalEq, rx, 340, 38, 'center', P.green, {
        a: 0.8 * maxPulse * intro,
        padX: 22,
        padY: 15,
        st: 2.1,
        glow: 8,
        main: true,
      });
    }
  }

  // Smooth horizontal street-width progress gauge
  const barX = 1255;
  const barY = 515;
  const barW = 540;
  const barH = 28;
  const fillFrac = clamp(halfGap / 0.92);
  safeText(g, 'Expand Street', rx, 475, 22, 'gloss', {
    color: P.gloss,
    a: 0.9 * intro,
  });
  g.rect([barX, barY, barW, barH], P.axis, 1.6, 0.78 * intro, true);
  g.gradRect([barX + 2, barY + 2, (barW - 4) * fillFrac, barH - 4], P.cyan, P.green, {
    dir: 'x',
    line: P.green,
    st: 0,
    a: 0.94 * intro,
    glow: mix(6, 12, lockT),
    main: true,
  });

  const [gColA, gGoldA] = crossfade(lockT);
  if (gColA > 0.01) {
    safeText(g, `2γ = ${(2 * halfGap).toFixed(2)}`, rx, 588, 30, 'number', {
      color: P.green,
      a: 0.96 * gColA * intro,
    });
  }
  if (gGoldA > 0.01) {
    safeText(g, `2γ = ${(2 * halfGap).toFixed(2)}`, rx, 588, 30, 'number', {
      color: P.gold,
      a: 0.96 * gGoldA * intro,
    });
  }

  if (lockT > 0.01) {
    drawCheckmark(g, 1385, 695, 16, P.gold, lockT * intro);
    safeText(g, 'Closest Points', 1425, 692, 26, 'anchor', {
      color: P.gold,
      align: 'left',
      a: lockT * intro,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// A4S06 (#36): l06_36_formulation_1_unit_norm_nonconvex (2600f)
// Flagship 3D Stage #3a: Formulation 1 with ||w|| = 1 + Translucent Coral 3D Hollow Unit Sphere
// pierced by a straight chord whose midpoint falls strictly inside the hollow cavity!
// ---------------------------------------------------------------------------
function s36Formulation1UnitNormNonconvex(g: Stage, b: Clock) {
  const intro = b.intro(0.45);

  const objW = on(b, 'obj', 44);
  const conW = on(b, 'constr', 48);
  const unitW = on(b, 'unit', 44);
  const eqvW = on(b, 'equiv', 42);
  const sphT = on(b, 'sphere', 58);
  const chordT = on(b, 'chord', 56);
  const midT = on(b, 'midpoint', 46);
  const ncT = on(b, 'nonconvex', 44);

  // === LEFT SIDE (x = 75..925): Formulation 1 Mathematical Program ===
  const lx = 490;
  safeText(g, 'Formulation 1', lx, 148, 27, 'anchor', {
    color: P.gold,
    a: mix(0.4, 1, objW) * intro,
    weight: 700,
  });

  if (objW > 0.01) {
    g.tex(`\\max_{\\gamma,\\, w,\\, b}\\; \\textcolor{${P.green}}{\\gamma}`, lx, 258, 50, 'formula', {
      a: objW * intro,
      write: objW,
      glow: 8,
    });
  }

  if (conW > 0.01) {
    g.tex(`\\text{s.t.}\\quad y^{(i)}(w^T x^{(i)} + b) \\ge \\textcolor{${P.green}}{\\gamma}, \\quad i = 1, \\dots, m`, lx, 382, 34, 'formula', {
      a: conW * intro,
      write: conW,
    });
  }

  if (unitW > 0.01) {
    const unitEq = `\\textcolor{${P.coral}}{\\|w\\| = 1}`;
    g.tex(unitEq, lx, 500, 48, 'formula', {a: unitW * intro, write: unitW, glow: 10});
    drawTexFrame(g, unitEq, lx, 500, 48, 'center', P.coral, {
      a: mix(0.45, 0.96, ncT) * unitW * intro,
      padX: 24,
      padY: 14,
      st: 2.4,
      glow: 10,
      main: true,
    });
  }

  // Phase-disjoint equivalence -> non-convex verdict
  if (eqvW > 0.01) {
    const [okA, warnA] = phaseSwap(ncT);
    if (okA > 0.02) {
      drawCheckmark(g, 222, 650, 15, P.green, eqvW * okA * intro);
      g.tex(
        `\\|w\\| = 1 \\;\\Longrightarrow\\; \\textcolor{${P.green}}{\\gamma^{(i)}} = \\textcolor{${P.purple}}{\\hat{\\gamma}^{(i)}}`,
        525,
        650,
        32,
        'formula',
        {a: eqvW * okA * intro, write: eqvW},
      );
    }
    if (warnA > 0.02) {
      drawCrossMark(g, 355, 650, 16, P.coral, warnA * intro);
      safeText(g, 'Non-Convex', 395, 646, 30, 'anchor', {
        color: P.coral,
        align: 'left',
        a: warnA * intro,
        weight: 700,
      });
    }
  }

  // Center divider
  g.line([965, 108, 965, 795], P.axis, 1.4, 0.4 * intro, false, true);

  // === RIGHT SIDE (cx = 1435, cy = 465): 3D HOLLOW UNIT SPHERE ||w|| = 1 ===
  const spin = settledOrbit(b.frame, 2440, 0.72);
  const cam = makeCam3D({
    yaw: -0.64 + spin,
    pitch: 0.32,
    dist: 5.2,
    cx: 1435,
    cy: 465,
    scale: 1120,
    target: [0, 0, 0],
  });

  const sphereVis = mix(0.34, 1.0, sphT) * intro;

  drawAxes3D(g, cam, {
    xRange: [-1.42, 1.5],
    yRange: [-1.42, 1.5],
    zRange: [-1.32, 1.32],
    origin: [0, 0, 0],
    ticks: 2,
    tickSize: 0.09,
    color: P.gloss,
    a: 0.62 * sphereVis,
    st: 1.7,
    main: true,
  });

  // Translucent coral hollow 3D unit sphere S^2
  drawSurface3D(
    g,
    cam,
    (u, v): Vec3 => [
      Math.sin(u) * Math.cos(v),
      Math.sin(u) * Math.sin(v),
      Math.cos(u),
    ],
    [0.08, Math.PI - 0.08],
    [0, Math.PI * 2],
    {
      nu: 14,
      nv: 24,
      color: P.coral,
      color2: P.orange,
      wireColor: P.coral,
      wireSt: 0.52,
      a: 0.32 * sphereVis,
      shadeStrength: 0.55,
      yMaxScreen: 860,
      main: true,
    },
  );

  // Glowing equatorial & meridian rings emphasizing hollow shell
  const eqRing: Vec3[] = [];
  const merRing: Vec3[] = [];
  for (let i = 0; i <= 56; i++) {
    const th = (i / 56) * Math.PI * 2;
    eqRing.push([Math.cos(th), Math.sin(th), 0]);
    merRing.push([Math.cos(th), 0, Math.sin(th)]);
  }
  drawCurve3D(g, cam, eqRing, P.coral, {st: 2.3, a: 0.86 * sphereVis, glow: 8});
  drawCurve3D(g, cam, merRing, P.coral, {st: 1.4, a: 0.46 * sphereVis, dashed: true});

  g.tex(`\\textcolor{${P.coral}}{\\|w\\| = 1}`, 1435, 92, 32, 'formula', {
    a: 0.94 * sphereVis,
    write: 1,
    glow: 8,
  });
  safeText(g, 'Hollow Sphere', 1435, 130, 21, 'gloss', {
    color: P.gloss,
    a: 0.85 * sphereVis,
  });

  // Two points w_A, w_B ON the unit sphere & straight chord piercing interior
  const wA = norm3([0.82, -0.45, 0.55]);
  const wB = norm3([-0.72, 0.68, 0.32]);
  const wMid = lerp3(wA, wB, 0.5);

  if (chordT > 0.01) {
    const pA = cam.project(wA);
    const pB = cam.project(wB);
    const curEnd = lerp3(wA, wB, chordT);
    const pCur = cam.project(curEnd);

    if (pA.visible && pCur.visible) {
      g.line([pA.x, pA.y, pCur.x, pCur.y], P.gold, 4.0, 0.98 * intro, false, true, false, 12);
    }
    if (pA.visible) {
      drawGlowDot(g, pA.x, pA.y, 9, P.cyan, {a: chordT * intro, glow: 14});
      g.tex(`\\textcolor{${P.cyan}}{w_A}`, pA.x + 38, pA.y - 18, 28, 'formula', {a: chordT * intro, write: 1});
    }
    if (pB.visible) {
      drawGlowDot(g, pB.x, pB.y, 9, P.cyan, {a: chordT * intro, glow: 14});
      g.tex(`\\textcolor{${P.cyan}}{w_B}`, pB.x - 34, pB.y - 14, 28, 'formula', {a: chordT * intro, write: 1});
    }
  }

  if (midT > 0.01) {
    const pMid = cam.project(wMid);
    const pOrig = cam.project([0, 0, 0]);
    if (pMid.visible) {
      if (pOrig.visible) {
        g.line([pOrig.x, pOrig.y, pMid.x, pMid.y], P.coral, 2.2, 0.8 * midT * intro, false, false, true);
      }
      drawRing(g, pMid.x, pMid.y, 18, P.coral, {st: 2.8, a: 0.96 * midT * intro, glow: 14});
      drawGlowDot(g, pMid.x, pMid.y, 8, P.coral, {a: midT * intro, glow: 14});

      g.line([pMid.x, pMid.y + 18, 1435, 748], P.coral, 2.0, 0.84 * midT * intro, false, false, true);
      g.tex(`\\left\\|\\tfrac{1}{2}(w_A + w_B)\\right\\| < 1 \\;\\notin\\; \\{\\|w\\|=1\\}`, 1435, 788, 30, 'formula', {
        color: P.coral,
        a: midT * intro,
        write: midT,
        glow: 8,
      });
    }
  }
}

// ---------------------------------------------------------------------------
// A4S07 (#37): l06_37_formulation_2_ratio_nonconvex (2580f)
// Drop ||w||=1 -> Formulation 2: max (gamma_hat / ||w||) s.t. linear inequalities.
// Convex linear half-space base (green) vs warped non-convex 3D ratio surface (coral)!
// ---------------------------------------------------------------------------
function s37Formulation2RatioNonconvex(g: Stage, b: Clock) {
  const intro = b.intro(0.45);

  const recW = on(b, 'recall', 42);
  const formW = on(b, 'form2', 52);
  const linT = on(b, 'linearOk', 44);
  const badT = on(b, 'ratioBad', 48);
  const ncT = on(b, 'nonconvex', 44);

  // === LEFT SIDE (x = 75..925): Formulation 2 Algebra ===
  const lx = 490;
  g.tex(`\\textcolor{${P.gold}}{\\text{Drop }\\|w\\| = 1}`, lx, 134, 28, 'formula', {
    a: mix(0.4, 1, recW) * intro,
    write: 1,
  });

  if (recW > 0.01) {
    g.tex(
      `\\textcolor{${P.green}}{\\gamma} = \\frac{\\textcolor{${P.purple}}{\\hat{\\gamma}}}{\\textcolor{${P.gold}}{\\|w\\|}}`,
      lx,
      224,
      38,
      'formula',
      {a: recW * intro, write: recW},
    );
  }

  if (formW > 0.01) {
    g.line([230, 282, 750, 282], P.axis, 1.4, 0.55 * formW * intro, false, true);
    const objEq = `\\max_{\\hat{\\gamma},\\, w,\\, b}\\; \\textcolor{${P.coral}}{\\frac{\\hat{\\gamma}}{\\|w\\|}}`;
    g.tex(objEq, lx, 372, 50, 'formula', {a: formW * intro, write: formW, glow: 8});
    if (badT > 0.01) {
      drawTexFrame(g, objEq, lx, 372, 50, 'center', P.coral, {
        a: 0.92 * badT * intro,
        padX: 24,
        padY: 15,
        st: 2.4,
        glow: 10,
        main: true,
      });
    }

    drawFramedTex(g, {
      latex: `\\text{s.t.}\\quad \\textcolor{${P.green}}{y^{(i)}(w^T x^{(i)} + b) \\ge \\hat{\\gamma}}, \\quad i = 1, \\dots, m`,
      x: lx,
      y: 522,
      size: 32,
      a: formW * intro,
      write: formW,
      frameColor: P.green,
      frameA: 0.8 * linT * intro,
      padX: 20,
      padY: 13,
      st: 2.1,
      frameGlow: 8,
      main: true,
    });
  }

  // Ultra-sparse 2-word verdicts
  if (linT > 0.01) {
    drawCheckmark(g, 305, 650, 15, P.green, linT * intro);
    safeText(g, 'Linear Constraints', 342, 646, 25, 'anchor', {
      color: P.green,
      align: 'left',
      a: linT * intro,
    });
  }
  if (badT > 0.01) {
    drawCrossMark(g, 305, 728, 15, P.coral, badT * intro);
    safeText(g, 'Non-Convex Ratio', 342, 724, 25, 'anchor', {
      color: P.coral,
      align: 'left',
      a: badT * intro,
      weight: 700,
    });
  }

  // Center divider
  g.line([965, 108, 965, 795], P.axis, 1.4, 0.4 * intro, false, true);

  // === RIGHT SIDE (cx = 1435, cy = 485): 3D Convex Half-Space Base + Warped Ratio Surface ===
  const drift = settledOrbit(b.frame, 2380, 0.44);
  const cam = makeCam3D({
    yaw: -0.68 + drift,
    pitch: 0.39,
    dist: 8.9,
    cx: 1435,
    cy: 485,
    scale: 1080,
    target: [0, 0, 0.72],
  });

  drawGrid3D(g, cam, {
    xRange: [-2.1, 2.1],
    yRange: [-2.1, 2.1],
    z: 0,
    stepX: 0.7,
    stepY: 0.7,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.16 * intro,
    borderAlpha: 0.36 * intro,
    st: 1.0,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [-2.1, 2.25],
    yRange: [-2.1, 2.25],
    zRange: [0, 2.45],
    origin: [-2.1, -2.1, 0],
    ticks: 4,
    tickSize: 0.12,
    color: P.gloss,
    a: 0.56 * intro,
    st: 1.7,
    main: true,
  });

  // Convex linear feasible polygon on z = 0 base
  const polyA = mix(0.24, 0.56, linT) * intro;
  const polyPts3: Vec3[] = [
    [-0.55, -0.55, 0.02],
    [1.85, -0.55, 0.02],
    [1.85, 1.85, 0.02],
    [-0.55, 1.85, 0.02],
  ];
  const poly2 = polyPts3.map((p) => cam.project(p)).filter((p) => p.visible).map((p): Point => [p.x, p.y]);
  if (poly2.length === 4) {
    g.poly(poly2, {fill: P.green, line: P.green, st: 2.3, a: polyA, fillAlpha: 0.4, glow: 8, main: true});
  }
  const baseLbl = cam.project([1.45, -1.35, 0.02]);
  if (baseLbl.visible) {
    safeText(g, 'Linear Half-Spaces', baseLbl.x - 10, Math.min(820, baseLbl.y + 108), 21, 'gloss', {
      color: P.green,
      a: mix(0.35, 0.96, linT) * intro,
    });
  }

  // Non-convex warped 3D ratio surface
  const surfVis = mix(0.28, 0.9, badT) * intro;
  const ratioFn = (u: number, v: number): number => {
    const gammaHat = 1.15 + 0.42 * u;
    const wNorm = Math.hypot(v, 0.52);
    return Math.min(2.25, Math.max(0.25, 0.62 * (gammaHat / wNorm)));
  };

  drawSurface3D(g, cam, ratioFn, [-1.75, 1.75], [-1.75, 1.75], {
    nu: 16,
    nv: 18,
    color: P.coral,
    color2: P.orange,
    wireColor: P.gold,
    wireSt: 0.55,
    a: 0.74 * surfVis,
    shadeStrength: 0.52,
    zClip: [0.15, 2.28],
    yMaxScreen: 860,
    main: true,
  });

  if (ncT > 0.01) {
    const p1: Vec3 = [0.6, -1.45, ratioFn(0.6, -1.45) + 0.04];
    const p2: Vec3 = [0.6, 1.45, ratioFn(0.6, 1.45) + 0.04];
    const pPeak: Vec3 = [0.6, 0.0, ratioFn(0.6, 0.0) + 0.04];
    const s1 = cam.project(p1);
    const s2 = cam.project(p2);
    const sPk = cam.project(pPeak);

    const slicePts: Vec3[] = [];
    for (let i = 0; i <= 32; i++) {
      const vv = mix(-1.55, 1.55, i / 32);
      slicePts.push([0.6, vv, ratioFn(0.6, vv) + 0.04]);
    }
    drawCurve3D(g, cam, slicePts, P.gold, {st: 3.4, a: 0.95 * ncT * intro, glow: 10});

    if (s1.visible && s2.visible) {
      g.line([s1.x, s1.y, s2.x, s2.y], P.white, 2.8, 0.94 * ncT * intro, false, false, true, 6);
      drawGlowDot(g, s1.x, s1.y, 7.5, P.gold, {a: ncT * intro, glow: 10});
      drawGlowDot(g, s2.x, s2.y, 7.5, P.gold, {a: ncT * intro, glow: 10});
    }
    if (sPk.visible) {
      g.tex(`\\textcolor{${P.coral}}{\\hat{\\gamma}/\\|w\\|}`, sPk.x, sPk.y - 44, 32, 'formula', {
        a: ncT * intro,
        write: 1,
        glow: 10,
      });
    }
  }
}

// ---------------------------------------------------------------------------
// A4S08 (#38): l06_38_fix_functional_margin_one (2417f)
// Fix gamma_hat = 1 -> constraints y^(i)(w^T x^(i)+b) >= 1, objective max 1/||w||;
// live 3D Margin Street where shrinking ||w|| stretches width 2/||w|| wider!
// ---------------------------------------------------------------------------
function s38FixFunctionalMarginOne(g: Stage, b: Clock) {
  const intro = b.intro(0.45);

  const freeT = on(b, 'freedom', 42);
  const pinW = on(b, 'pin', 46);
  const simpW = on(b, 'simplify', 48);
  const objW = on(b, 'objSimple', 44);
  const streetT = on(b, 'street', 240);
  const widthW = on(b, 'widthEq', 44);

  // === LEFT SIDE (x = 75..925): Fixing gamma_hat = 1 ===
  const lx = 485;

  // Phase-disjoint scaling freedom -> Fix gamma_hat = 1 (zero hard cut!)
  const [freeOut, pinIn] = phaseSwap(pinW);
  if (freeT > 0.01 && freeOut > 0.01) {
    g.tex(
      `(w,\\, b) \\mapsto (\\lambda w,\\; \\lambda b) \\;\\Rightarrow\\; \\hat{\\gamma} \\mapsto \\lambda\\hat{\\gamma}`,
      lx,
      178,
      30,
      'formula',
      {color: P.lightCyan, a: freeT * freeOut * intro, write: freeT},
    );
  }
  if (pinIn > 0.01) {
    const pinEq = `\\text{Fix}\\quad \\textcolor{${P.gold}}{\\hat{\\gamma} = 1}`;
    g.tex(pinEq, lx, 178, 46, 'formula', {a: pinIn * intro, write: 1, glow: 10});
    drawTexFrame(g, pinEq, lx, 178, 46, 'center', P.gold, {
      a: 0.9 * pinIn * intro,
      padX: 26,
      padY: 15,
      st: 2.5,
      glow: 10,
      main: true,
    });
  }

  if (objW > 0.01) {
    g.tex(`\\max_{w,\\, b}\\; \\textcolor{${P.green}}{\\frac{1}{\\|w\\|}}`, lx, 344, 50, 'formula', {
      a: objW * intro,
      write: objW,
      glow: 10,
    });
  }

  if (simpW > 0.01) {
    g.tex(`\\text{s.t.}\\quad \\textcolor{${P.cyan}}{y^{(i)}(w^T x^{(i)} + b) \\ge 1}, \\quad i = 1, \\dots, m`, lx, 478, 33, 'formula', {
      a: simpW * intro,
      write: simpW,
    });
  }

  // Live inverse coupling meter: ||w|| shrinks -> Street Width 2/||w|| grows!
  const wNormLive = mix(1.65, 0.82, ease(streetT));
  const streetWidth = 2.0 / wNormLive;

  if (widthW > 0.01) {
    g.tex(`\\textcolor{${P.green}}{\\text{Width} = \\frac{2}{\\|w\\|}}`, lx, 606, 40, 'formula', {
      a: widthW * intro,
      write: widthW,
      glow: 8,
    });
  }

  // Dual synchronized horizontal meters
  const mVis = mix(0.28, 1.0, on(b, 'street', 48)) * intro;
  const bx = 115;
  const barOff = 200;
  const bw = 735;

  safeText(g, `‖w‖ = ${wNormLive.toFixed(2)}`, bx, 692, 23, 'number', {color: P.gold, align: 'left', a: mVis});
  g.rect([bx + barOff, 684, bw - barOff, 20], P.axis, 1.5, 0.72 * mVis, true);
  g.gradRect([bx + barOff + 2, 686, (bw - barOff - 4) * clamp(wNormLive / 1.85), 16], P.orange, P.gold, {
    dir: 'x',
    line: P.gold,
    st: 0,
    a: 0.94 * mVis,
    glow: 6,
    main: true,
  });

  safeText(g, `2/‖w‖ = ${streetWidth.toFixed(2)}`, bx, 756, 23, 'number', {color: P.green, align: 'left', a: mVis});
  g.rect([bx + barOff, 748, bw - barOff, 20], P.axis, 1.5, 0.72 * mVis, true);
  g.gradRect([bx + barOff + 2, 750, (bw - barOff - 4) * clamp(streetWidth / 2.65), 16], P.cyan, P.green, {
    dir: 'x',
    line: P.green,
    st: 0,
    a: 0.96 * mVis,
    glow: 10,
    main: true,
  });

  // Center divider
  g.line([965, 108, 965, 795], P.axis, 1.4, 0.4 * intro, false, true);

  // === RIGHT SIDE (cx = 1435, cy = 475): Live 3D Margin Street Linked to 1/||w|| ===
  const orbit = settledOrbit(b.frame, 2180, 0.36);
  const cam = makeCam3D({
    yaw: -0.76 + orbit,
    pitch: 0.33,
    dist: 9.2,
    cx: 1435,
    cy: 475,
    scale: 1080,
    target: [0, 0, 0.05],
  });

  drawGrid3D(g, cam, {
    xRange: [-2.3, 2.3],
    yRange: [-1.9, 1.9],
    z: -1.35,
    stepX: 0.76,
    stepY: 0.76,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.16 * intro,
    borderAlpha: 0.36 * intro,
    st: 1.0,
    main: true,
  });

  const halfW = clamp(0.98 / wNormLive) * 1.12;
  const planeX = (xOff: number) => (u: number, v: number): Vec3 => [xOff, u, v];

  drawSurfaces3D(g, cam, [
    {
      fn: planeX(-halfW),
      uRange: [-1.38, 1.38],
      vRange: [-1.18, 1.18],
      opts: {
        nu: 6,
        nv: 6,
        color: P.coral,
        wireColor: P.coral,
        wireSt: 0.48,
        a: 0.22 * intro,
        shadeStrength: 0.35,
        yMaxScreen: 860,
        main: true,
      },
    },
    {
      fn: planeX(0),
      uRange: [-1.45, 1.45],
      vRange: [-1.24, 1.24],
      opts: {
        nu: 7,
        nv: 7,
        color: P.gold,
        wireColor: P.gold,
        wireSt: 0.55,
        a: 0.28 * intro,
        shadeStrength: 0.35,
        yMaxScreen: 860,
        main: true,
      },
    },
    {
      fn: planeX(halfW),
      uRange: [-1.38, 1.38],
      vRange: [-1.18, 1.18],
      opts: {
        nu: 6,
        nv: 6,
        color: P.cyan,
        wireColor: P.cyan,
        wireSt: 0.48,
        a: 0.22 * intro,
        shadeStrength: 0.35,
        yMaxScreen: 860,
        main: true,
      },
    },
  ]);

  const railSpecs: readonly {xOff: number; col: string; latex: string; dx: number; dy: number}[] = [
    {xOff: -halfW, col: P.coral, latex: `w^T x + b = -1`, dx: -120, dy: -46},
    {xOff: 0, col: P.gold, latex: `w^T x + b = 0`, dx: 0, dy: -78},
    {xOff: halfW, col: P.cyan, latex: `w^T x + b = +1`, dx: 116, dy: -42},
  ];
  for (const {xOff, col, latex, dx, dy} of railSpecs) {
    const fn = planeX(xOff);
    const hu = xOff === 0 ? 1.45 : 1.38;
    const hv = xOff === 0 ? 1.24 : 1.18;
    drawCurve3D(g, cam, [fn(-hu, -hv), fn(hu, -hv), fn(hu, hv), fn(-hu, hv), fn(-hu, -hv)], col, {
      st: xOff === 0 ? 2.5 : 2.0,
      a: 0.9 * intro,
      glow: xOff === 0 ? 8 : 5,
    });
    const topP = cam.project([xOff, 0, hv]);
    if (topP.visible) {
      const lxR = topP.x + dx;
      const lyR = Math.max(76, topP.y + dy);
      g.line([topP.x, topP.y - 4, lxR, lyR + 18], col, 1.4, 0.56 * mix(0.45, 0.96, pinW) * intro, false, false, true);
      g.tex(`\\textcolor{${col}}{${latex}}`, lxR, lyR, 22, 'formula', {
        a: mix(0.45, 0.96, pinW) * intro,
        write: 1,
      });
    }
  }

  // Shrinking normal vector w
  drawArrow3D(g, cam, [0, -0.55, 0.2], [0.75 * wNormLive, -0.55, 0.2], P.gold, {
    st: 4.2,
    a: 0.96 * intro,
    glow: 12,
  });
  const wTipP = cam.project([0.75 * wNormLive + 0.18, -0.55, 0.35]);
  if (wTipP.visible) {
    g.tex(`\\textcolor{${P.gold}}{w}`, wTipP.x, wTipP.y, 30, 'formula', {a: 0.96 * intro, write: 1});
  }

  // Double-headed glowing green caliper spanning 2 / ||w||
  const cL = cam.project([-halfW, 0, -1.36]);
  const cR = cam.project([halfW, 0, -1.36]);
  if (cL.visible && cR.visible) {
    g.line([cL.x, cL.y, cR.x, cR.y], P.green, 3.4, 0.96 * intro, true, true, false, 10);
    g.line([cR.x, cR.y, cL.x, cL.y], P.green, 3.4, 0.96 * intro, true, false, false, 10);
    g.tex(`\\textcolor{${P.green}}{\\frac{2}{\\|w\\|}}`, (cL.x + cR.x) * 0.5, Math.min(820, Math.max(cL.y, cR.y) + 40), 32, 'formula', {
      a: 0.96 * intro,
      write: 1,
      glow: 10,
    });
  }
}

// ---------------------------------------------------------------------------
// A4S09 (#39): l06_39_convex_qp_formulation (2469f)
// Flagship 3D Stage #3b: Standard Convex QP min (1/2)||w||^2 s.t. y^(i)(w^T x^(i)+b) >= 1,
// paired with luminous 3D Convex Paraboloid Bowl sliced by linear half-space walls & golden ball!
// ---------------------------------------------------------------------------
function s39ConvexQPFormulation(g: Stage, b: Clock) {
  const intro = b.intro(0.45);

  const s1W = on(b, 'step1', 42);
  const s2W = on(b, 'step2', 42);
  const s3W = on(b, 'step3', 42);
  const qpW = on(b, 'qp', 48);
  const conW = on(b, 'constr', 44);
  const bowlT = on(b, 'bowl', 56);
  const wallsT = on(b, 'walls', 56);
  const optT = on(b, 'opt', 72);

  // === LEFT SIDE (x = 75..925): Equivalence Chain + Canonical Primal Convex QP ===
  const lx = 490;

  const [e1Out, e2In] = phaseSwap(s2W);
  const [e2Out, e3In] = phaseSwap(s3W);
  const a1 = s1W * e1Out * intro;
  const a2 = e2In * e2Out * intro;
  const a3 = e3In * intro;
  if (a1 > 0.01) {
    g.tex(`\\max\\; \\frac{1}{\\|w\\|}`, lx, 154, 36, 'formula', {color: P.lightCyan, a: a1, write: s1W});
  }
  if (a2 > 0.01) {
    g.tex(`\\max\\; \\frac{1}{\\|w\\|} \\;\\Longleftrightarrow\\; \\min\\; \\|w\\|`, lx, 154, 34, 'formula', {
      color: P.lightCyan,
      a: a2,
      write: 1,
    });
  }
  if (a3 > 0.01) {
    g.tex(`\\max\\; \\frac{1}{\\|w\\|} \\;\\Longleftrightarrow\\; \\min\\; \\|w\\| \\;\\Longleftrightarrow\\; \\textcolor{${P.green}}{\\min\\; \\frac{1}{2}\\|w\\|^2}`, lx, 154, 31, 'formula', {
      color: P.gloss,
      a: a3,
      write: 1,
      glow: 6,
    });
  }

  // Canonical SVM Primal Convex QP Hero Block
  if (qpW > 0.01) {
    safeText(g, 'Convex QP', lx, 236, 26, 'anchor', {
      color: P.gold,
      a: qpW * intro,
      weight: 700,
    });
    drawFramedTex(g, {
      latex: `\\min_{w,\\, b}\\; \\textcolor{${P.green}}{\\frac{1}{2}\\|w\\|^2}`,
      x: lx,
      y: 356,
      size: 56,
      a: qpW * intro,
      write: qpW,
      glow: 10,
      frameColor: P.green,
      frameA: 0.84 * qpW * intro,
      padX: 30,
      padY: 17,
      st: 2.4,
      frameGlow: 10,
      main: true,
    });
  }

  if (conW > 0.01) {
    g.tex(`\\text{s.t.}\\quad \\textcolor{${P.cyan}}{y^{(i)}(w^T x^{(i)} + b) \\ge 1}, \\quad i = 1, \\dots, m`, lx, 504, 34, 'formula', {
      a: conW * intro,
      write: conW,
    });
  }

  // Ultra-sparse 2-word convex QP properties
  const propsVis = on(b, 'walls', 46) * intro;
  if (propsVis > 0.01) {
    drawCheckmark(g, 315, 616, 14, P.green, propsVis);
    safeText(g, 'Convex Quadratic', 352, 612, 24, 'anchor', {
      color: P.white,
      align: 'left',
      a: propsVis,
    });

    drawCheckmark(g, 315, 680, 14, P.cyan, propsVis);
    safeText(g, 'Linear Half-Spaces', 352, 676, 24, 'anchor', {
      color: P.white,
      align: 'left',
      a: propsVis,
    });
  }
  if (optT > 0.01) {
    drawCheckmark(g, 315, 744, 14, P.gold, optT * intro);
    safeText(g, 'Global Optimum', 352, 740, 25, 'anchor', {
      color: P.gold,
      align: 'left',
      a: optT * intro,
      weight: 700,
    });
  }

  // Center divider
  g.line([965, 108, 965, 795], P.axis, 1.4, 0.4 * intro, false, true);

  // === RIGHT SIDE (cx = 1435, cy = 500): 3D CONVEX PARABOLOID BOWL + LINEAR WALLS + GOLDEN BALL ===
  const orbit = settledOrbit(b.frame, 2260, 0.48);
  const cam = makeCam3D({
    yaw: -0.68 + orbit,
    pitch: 0.4,
    dist: 8.8,
    cx: 1435,
    cy: 500,
    scale: 1100,
    target: [0, 0, 0.85],
  });

  const bowlVis = mix(0.36, 1.0, bowlT) * intro;
  const {optScreen} = drawConvexQPStage3D(g, cam, {
    bowlA: bowlVis,
    wallsA: wallsT,
    ballT: optT,
    showAxes: true,
    showContours: true,
  });

  g.tex(`f(w) = \\textcolor{${P.green}}{\\frac{1}{2}\\|w\\|^2}`, 1435, 128, 32, 'formula', {
    a: 0.95 * bowlVis,
    write: 1,
    glow: 8,
  });

  if (optT > 0.72 && optScreen) {
    const lblA = ease((optT - 0.72) / 0.28) * intro;
    g.tex(`\\textcolor{${P.gold}}{w^*}`, optScreen[0] + 48, optScreen[1] + 12, 34, 'formula', {
      a: lblA,
      write: 1,
      glow: 10,
    });
  }
}

// ---------------------------------------------------------------------------
// A4S10 (#40): l06_40_why_we_still_need_duality (2419f)
// Visual bridge to Act 5: Compact 3D Primal QP Bowl on the left -> sweeping purple-gold
// Lagrange Duality arc -> TWO future gateways: (1) Inner Products & Kernels, (2) Fast SMO!
// ---------------------------------------------------------------------------
function s40WhyWeStillNeedDuality(g: Stage, b: Clock) {
  const intro = b.intro(0.45);

  const qpW = on(b, 'qpDone', 42);
  const detT = on(b, 'detour', 50);
  const flipT = on(b, 'flip', 52);
  const b1T = on(b, 'benefit1', 48);
  const kerT = on(b, 'kernels', 48);
  const b2T = on(b, 'benefit2', 48);

  // === LEFT: Compact 3D Primal Convex QP Bowl (Direct visual continuity from Scene 39) ===
  const orbit = settledOrbit(b.frame, 2180, 0.42);
  const cam = makeCam3D({
    yaw: -0.62 + orbit,
    pitch: 0.38,
    dist: 10.2,
    cx: 375,
    cy: 475,
    scale: 980,
    target: [0, 0, 0.85],
  });

  drawConvexQPStage3D(g, cam, {
    bowlA: 0.94 * intro,
    wallsA: 0.94 * intro,
    ballT: 1,
    showAxes: true,
    showContours: true,
    compact: true,
  });

  safeText(g, 'Primal QP', 375, 134, 26, 'anchor', {
    color: P.green,
    a: mix(0.42, 1, qpW) * intro,
    weight: 700,
  });
  g.tex(`\\min_{w,b}\\; \\textcolor{${P.green}}{\\frac{1}{2}\\|w\\|^2}`, 375, 745, 36, 'formula', {
    a: qpW * intro,
    write: qpW,
    glow: 8,
  });

  // === CENTER: Sweeping Purple-Gold Lagrange Duality Inversion Arcs ===
  const arcT = clamp(detT * 0.55 + flipT * 0.45);
  if (arcT > 0.01) {
    g.bezier([650, 430], [815, 285], [935, 250], [1078, 276], P.purple, {
      st: 4.2,
      a: 0.95 * intro,
      t: arcT,
      arrow: true,
      glow: 14,
      main: true,
    });
    g.bezier([650, 495], [815, 625], [935, 650], [1078, 626], P.gold, {
      st: 4.2,
      a: 0.95 * intro,
      t: arcT,
      arrow: true,
      glow: 14,
      main: true,
    });

    drawFramedTex(g, {
      latex: `\\textcolor{${P.purple}}{\\mathcal{L}(w, b, \\alpha)}`,
      x: 855,
      y: 462,
      size: 31,
      a: flipT * intro,
      write: flipT,
      glow: 10,
      frameColor: P.purple,
      frameA: 0.76 * arcT * intro,
      padX: 20,
      padY: 13,
      st: 2.1,
      frameGlow: 10,
    });
    safeText(g, 'Lagrange Duality', 855, 392, 23, 'anchor', {
      color: P.gold,
      a: detT * intro,
      weight: 700,
    });
  }

  // === RIGHT UPPER GATEWAY (x = 1115..1855, y = 130..430): Inner Products & Kernels ===
  const g1Vis = mix(0.22, 1.0, b1T) * intro;
  g.gradRect([1115, 140, 7, 275], P.purple, P.cyan, {
    dir: 'y',
    line: P.purple,
    st: 0,
    a: 0.94 * g1Vis,
    glow: 10,
    main: true,
  });

  safeText(g, 'Unlock Kernels', 1150, 170, 27, 'anchor', {
    color: P.purple,
    align: 'left',
    a: g1Vis,
    weight: 700,
  });

  if (b1T > 0.01) {
    const ipEq = `\\textcolor{${P.cyan}}{\\langle x^{(i)},\\, x^{(j)} \\rangle}`;
    const kerEq = `\\textcolor{${P.cyan}}{\\langle x^{(i)},\\, x^{(j)} \\rangle} \\;\\longrightarrow\\; \\textcolor{${P.purple}}{K(x^{(i)},\\, x^{(j)})}`;
    const [ipOut, kerIn] = phaseSwap(kerT);
    if (ipOut > 0.01) {
      g.tex(ipEq, 1485, 258, 38, 'formula', {a: b1T * ipOut * intro, write: b1T, glow: 8});
    }
    if (kerIn > 0.01) {
      g.tex(kerEq, 1485, 258, 36, 'formula', {a: kerIn * intro, write: 1, glow: 10});
    }
  }

  if (kerT > 0.01) {
    g.tex(`\\mathbb{R}^{100{,}000} \\;\\longrightarrow\\; \\textcolor{${P.purple}}{\\mathbb{R}^{\\infty}}`, 1485, 358, 38, 'formula', {
      a: kerT * intro,
      write: kerT,
      glow: 10,
    });
    const dots: readonly Point[] = [
      [1185, 355],
      [1245, 322],
      [1268, 388],
      [1728, 328],
      [1790, 370],
    ];
    for (let i = 0; i < 2; i++) {
      g.line([dots[i][0], dots[i][1], dots[i + 1][0], dots[i + 1][1]], P.purple, 1.9, 0.74 * kerT * intro, false, false, false, 6);
    }
    g.line([dots[3][0], dots[3][1], dots[4][0], dots[4][1]], P.cyan, 1.9, 0.74 * kerT * intro, false, false, false, 6);
    for (const [dx, dy] of dots) {
      drawGlowDot(g, dx, dy, 6, P.purple, {a: kerT * intro, glow: 10});
    }
  }

  // === RIGHT LOWER GATEWAY (x = 1115..1855, y = 485..780): Fast SMO Algorithm ===
  const g2Vis = mix(0.22, 1.0, b2T) * intro;
  g.gradRect([1115, 500, 7, 255], P.gold, P.green, {
    dir: 'y',
    line: P.gold,
    st: 0,
    a: 0.94 * g2Vis,
    glow: 10,
    main: true,
  });

  safeText(g, 'Path to SMO', 1150, 530, 27, 'anchor', {
    color: P.gold,
    align: 'left',
    a: g2Vis,
    weight: 700,
  });

  if (b2T > 0.01) {
    const sx = 1152;
    safeText(g, 'Generic QP', sx, 624, 21, 'gloss', {color: P.gloss, align: 'left', a: 0.88 * b2T * intro});
    g.gradRect([sx + 150, 615, 485 * b2T, 18], P.axis, P.coral, {
      dir: 'x',
      line: P.coral,
      st: 0,
      a: 0.74 * b2T * intro,
      main: false,
    });

    safeText(g, 'SMO Dual', sx, 696, 22, 'anchor', {color: P.green, align: 'left', a: b2T * intro, weight: 700});
    g.gradRect([sx + 150, 686, 155 * b2T, 20], P.gold, P.green, {
      dir: 'x',
      line: P.green,
      st: 0,
      a: 0.96 * b2T * intro,
      glow: 10,
      main: true,
    });
    g.tex(`\\textcolor{${P.green}}{\\alpha_i,\\, \\alpha_j}`, sx + 365, 696, 28, 'formula', {
      a: b2T * intro,
      write: b2T,
    });
  }
}

const scenes: Record<string, Draw> = {
  l06_31_normal_vector_orthogonality: s31NormalVectorOrthogonality,
  l06_32_drop_perpendicular_proof: s32DropPerpendicularProof,
  l06_33_signed_geometric_margin: s33SignedGeometricMargin,
  l06_34_dataset_geometric_margin: s34DatasetGeometricMargin,
  l06_35_optimal_margin_classifier_goal: s35OptimalMarginClassifierGoal,
  l06_36_formulation_1_unit_norm_nonconvex: s36Formulation1UnitNormNonconvex,
  l06_37_formulation_2_ratio_nonconvex: s37Formulation2RatioNonconvex,
  l06_38_fix_functional_margin_one: s38FixFunctionalMarginOne,
  l06_39_convex_qp_formulation: s39ConvexQPFormulation,
  l06_40_why_we_still_need_duality: s40WhyWeStillNeedDuality,
};

export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
