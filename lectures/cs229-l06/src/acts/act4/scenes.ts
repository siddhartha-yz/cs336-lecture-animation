// Act 4 (l06_31..l06_40): Geometric Margin Derivation & Optimal Margin Classifier Convex QP — Refined 3B1B Cinema v3.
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

// ---------------------------------------------------------------------------
// A4S01 (#31): l06_31_normal_vector_orthogonality (1956f)
// 3D separating hyperplane w^T x + b = 0, in-plane vector x_a - x_b,
// orthogonal proof w^T (x_a - x_b) = 0, 90 deg right angle & unit normal w / ||w||.
// ---------------------------------------------------------------------------
function s31NormalVectorOrthogonality(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.45);

  const planeT = on(b, 'plane', 52); // 228..280
  const halvesT = on(b, 'halves', 54); // 480..534
  const ptsT = on(b, 'pts', 52); // 840..892
  const subW = on(b, 'subtract', 46); // 972..1018
  const orthoT = on(b, 'ortho', 52); // 1530..1582
  const unitT = on(b, 'unit', 48); // 1710..1758

  const drift = (b.frame / 1956) * 0.34;
  const cam = makeCam3D({
    yaw: -0.58 + drift,
    pitch: 0.38,
    dist: 9.6,
    cx: 560,
    cy: 470,
    scale: 1020,
    target: [0, 0, 0.25],
  });

  // 3D feature-space base reference frame (present from intro for immediate spatial grounding)
  drawGrid3D(g, cam, {
    xRange: [-2.4, 2.4],
    yRange: [-2.4, 2.4],
    z: -1.45,
    stepX: 0.8,
    stepY: 0.8,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.16 * intro,
    borderAlpha: 0.36 * intro,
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
    a: 0.52 * intro,
    st: 1.7,
    main: true,
  });

  // Tilted separating hyperplane in 3D:
  // Normal direction n = norm3([0.28, -0.22, 1.0]) so plane sits cleanly slanted in view!
  const nHat = norm3([0.28, -0.22, 1.0]);
  const t1 = norm3([1.0, 0.0, -0.28]);
  const t2 = norm3([
    nHat[1] * t1[2] - nHat[2] * t1[1],
    nHat[2] * t1[0] - nHat[0] * t1[2],
    nHat[0] * t1[1] - nHat[1] * t1[0],
  ]);
  const center: Vec3 = [0, 0, 0.08];
  const planeVis = mix(0.22, 1, planeT) * intro;

  // Negative half-space samples (below the plane, drawn BEFORE plane for clean depth layering)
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
        drawRing(g, pr.x, pr.y, 9.5, P.coral, {st: 2.6, a: 0.85 * halvesT * intro, glow: 8});
      }
    }
  }

  // Translucent golden separating hyperplane patch
  drawPlanePatch3D(g, cam, center, t1, t2, 2.05, 1.85, {
    color: P.gold,
    color2: P.gold,
    wireColor: P.gold,
    a: 0.25 * planeVis,
    borderColor: P.gold,
    borderAlpha: 0.84 * planeVis,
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
        drawCross(g, pr.x, pr.y, 10.5, P.cyan, {st: 2.8, a: 0.92 * halvesT * intro, glow: 8});
      }
    }
    const posLbl = cam.project(add3(center, add3(scale3(t1, -1.78), scale3(nHat, 1.56))));
    if (posLbl.visible) {
      g.tex(`\\textcolor{${P.cyan}}{w^T x + b > 0}\\;(+1)`, posLbl.x - 16, posLbl.y - 26, 24, 'formula', {
        a: 0.9 * halvesT * intro,
        write: 1,
      });
    }
    const negLbl = cam.project(add3(center, add3(scale3(t1, 1.65), scale3(nHat, -1.42))));
    if (negLbl.visible) {
      g.tex(`\\textcolor{${P.coral}}{w^T x + b < 0}\\;(-1)`, negLbl.x + 24, negLbl.y + 32, 24, 'formula', {
        a: 0.88 * halvesT * intro,
        write: 1,
      });
    }
  }

  // Two points x_a, x_b lying ON the hyperplane + in-plane difference vector (x_a - x_b)
  const pB = add3(center, add3(scale3(t1, -1.2), scale3(t2, -0.35)));
  const pA = add3(center, add3(scale3(t1, 1.1), scale3(t2, 0.42)));
  const inPlaneDir = norm3(sub3(pA, pB));

  if (ptsT > 0.01) {
    const sB = cam.project(pB);
    const sA = cam.project(pA);
    drawArrow3D(g, cam, pB, pA, P.cyan, {st: 3.8, a: 0.96 * ptsT * intro, t: ptsT, glow: 12});
    if (sB.visible) {
      drawGlowDot(g, sB.x, sB.y, 7.5, P.cyan, {a: ptsT * intro, glow: 12});
      g.tex(`\\textcolor{${P.cyan}}{x_b}`, sB.x - 32, sB.y + 24, 28, 'formula', {a: ptsT * intro, write: 1});
    }
    if (sA.visible) {
      drawGlowDot(g, sA.x, sA.y, 7.5, P.cyan, {a: ptsT * intro, glow: 12});
      g.tex(`\\textcolor{${P.cyan}}{x_a}`, sA.x + 34, sA.y + 18, 28, 'formula', {a: ptsT * intro, write: 1});
    }
    const midPlane = cam.project(add3(lerp3(pB, pA, 0.52), scale3(t2, -0.42)));
    if (midPlane.visible) {
      g.tex(`\\textcolor{${P.cyan}}{x_a - x_b}`, midPlane.x + 28, midPlane.y + 22, 26, 'formula', {
        a: 0.94 * ptsT * intro,
        write: 1,
      });
    }
  }

  // Normal vector w rising orthogonally from the midpoint of (pA, pB) + 90 deg right angle square!
  const foot = lerp3(pB, pA, 0.46);
  const wTip = add3(foot, scale3(nHat, 1.95));
  const unitTip = add3(foot, scale3(nHat, 1.0));

  if (orthoT > 0.01) {
    drawArrow3D(g, cam, foot, wTip, P.gold, {st: 4.2, a: 0.96 * orthoT * intro, t: orthoT, glow: 14});
    drawRightAngle3D(g, cam, foot, inPlaneDir, nHat, 0.32, P.gold, 0.96 * orthoT * intro, 2.5);
    const sTip = cam.project(wTip);
    if (sTip.visible) {
      g.tex(`\\textcolor{${P.gold}}{w}`, sTip.x + 28, sTip.y - 6, 36, 'formula', {
        a: orthoT * intro,
        write: 1,
        glow: 8,
      });
    }
    const sDeg = cam.project(add3(foot, add3(scale3(inPlaneDir, 0.56), scale3(nHat, 0.34))));
    if (sDeg.visible) {
      g.tex(`\\textcolor{${P.gold}}{90^{\\circ}}`, sDeg.x + 12, sDeg.y - 8, 24, 'formula', {
        a: 0.92 * orthoT * intro,
        write: 1,
      });
    }
  }

  // Unit normal w / ||w|| extracted brightly along w in P.green
  if (unitT > 0.01) {
    const offsetFoot = add3(foot, scale3(inPlaneDir, -0.22));
    const offsetTip = add3(offsetFoot, scale3(nHat, 1.0));
    drawArrow3D(g, cam, offsetFoot, offsetTip, P.green, {st: 4.4, a: 0.98 * unitT * intro, t: unitT, glow: 14});
    const sUnit = cam.project(add3(offsetTip, scale3(inPlaneDir, -0.58)));
    if (sUnit.visible) {
      g.tex(`\\textcolor{${P.green}}{\\frac{w}{\\|w\\|}}`, sUnit.x - 42, sUnit.y + 4, 28, 'formula', {
        a: unitT * intro,
        write: 1,
        glow: 10,
      });
    }
  }

  // Right derivation column (x = 1120..1845) — clean borderless floating math + subtle vertical accent rail
  const rx = 1465;
  g.line([1070, 120, 1070, 748], P.axis, 1.4, 0.42 * intro, false, true);

  // Equation 1: Hyperplane equation
  g.tex(`\\textcolor{${P.gold}}{w^T x + b = 0}`, rx, 175, 42, 'formula', {
    a: planeT * intro,
    write: planeT,
    glow: 8,
  });

  // Equation 2: Two points on the hyperplane & subtraction -> orthogonality
  if (ptsT > 0.01) {
    g.tex(`\\begin{aligned} w^T \\textcolor{${P.cyan}}{x_a} + b &= 0 \\\\ w^T \\textcolor{${P.cyan}}{x_b} + b &= 0 \\end{aligned}`, rx, 315, 32, 'formula', {
      a: 0.9 * ptsT * intro,
      write: ptsT,
    });
  }

  if (subW > 0.01) {
    g.line([1240, 396, 1690, 396], P.axis, 1.6, 0.65 * subW * intro, false, true);
    drawFramedTex(g, {
      latex: `\\textcolor{${P.gold}}{w}^T (\\textcolor{${P.cyan}}{x_a - x_b}) = 0`,
      x: rx,
      y: 456,
      size: 40,
      a: subW * intro,
      write: subW,
      glow: 8,
      frameColor: P.gold,
      frameA: 0.78 * orthoT * intro,
      padX: 20,
      padY: 12,
      st: 2.0,
      frameGlow: 8,
    });
  }

  if (orthoT > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{w} \\;\\perp\\; \\{x : w^T x + b = 0\\}`, rx, 560, 31, 'formula', {
      a: 0.94 * orthoT * intro,
      write: orthoT,
    });
  }

  if (unitT > 0.01) {
    drawFramedTex(g, {
      latex: `\\hat{n} = \\textcolor{${P.green}}{\\frac{w}{\\|w\\|}}, \\qquad \\|\\hat{n}\\| = 1`,
      x: rx,
      y: 675,
      size: 36,
      a: unitT * intro,
      write: unitT,
      glow: 10,
      frameColor: P.green,
      frameA: 0.72 * unitT * intro,
      padX: 22,
      padY: 14,
      st: 1.9,
      frameGlow: 8,
      main: true,
    });
  }

  // Bottom bilingual anchors (well above y=890 subtitle band)
  bilingualAnchor(g, 'In-Plane Vector', '面内向量', 440, 836, ptsT * intro, {enColor: P.cyan, size: 22});
  bilingualAnchor(g, '90° Orthogonal', '严格正交', 960, 836, orthoT * intro, {enColor: P.gold, size: 22});
  bilingualAnchor(g, 'Unit Normal', '单位法向量', 1480, 836, unitT * intro, {enColor: P.green, size: 22});
}

// ---------------------------------------------------------------------------
// A4S02 (#32): l06_32_drop_perpendicular_proof (2042f)
// Official CS229 drop-perpendicular proof: A = x^(i), foot B = x^(i) - gamma^(i) * w/||w||,
// substitute into w^T B + b = 0 -> gamma^(i) = (w^T x^(i) + b) / ||w||.
// ---------------------------------------------------------------------------
function s32DropPerpendicularProof(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.45);

  const ptAT = on(b, 'pointA', 46); // 438..484
  const dropT = on(b, 'drop', 54); // 660..714
  const stepT = on(b, 'stepBack', 56); // 948..1004
  const eqBW = on(b, 'eqB', 48); // 1188..1236
  const substW = on(b, 'subst', 52); // 1512..1564
  const solveW = on(b, 'solve', 50); // 1782..1832

  const drift = (b.frame / 2042) * 0.28;
  const cam = makeCam3D({
    yaw: -0.52 + drift,
    pitch: 0.36,
    dist: 9.4,
    cx: 500,
    cy: 485,
    scale: 1030,
    target: [0, 0, 0.35],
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

  drawPlanePatch3D(g, cam, center, t1, t2, 2.0, 1.85, {
    color: P.gold,
    color2: P.gold,
    wireColor: P.gold,
    a: 0.24 * intro,
    borderColor: P.gold,
    borderAlpha: 0.86 * intro,
    nu: 8,
    nv: 8,
    main: true,
  });

  // Plane equation tag cleanly below front-left corner
  const planeTag = cam.project(add3(center, add3(scale3(t1, -1.45), scale3(t2, -1.62))));
  if (planeTag.visible) {
    g.tex(`\\textcolor{${P.gold}}{w^T x + b = 0}`, planeTag.x + 12, planeTag.y + 52, 25, 'formula', {
      a: 0.88 * intro,
      write: 1,
    });
  }

  // Unit normal arrow standing cleanly on the left side of the plane
  const normBase = add3(center, add3(scale3(t1, -1.05), scale3(t2, 0.35)));
  const normTip = add3(normBase, scale3(nHat, 1.05));
  drawArrow3D(g, cam, normBase, normTip, P.gold, {st: 3.4, a: 0.9 * intro, glow: 10});
  drawRightAngle3D(g, cam, normBase, t1, nHat, 0.26, P.gold, 0.72 * intro, 2.0);
  const sNT = cam.project(normTip);
  if (sNT.visible) {
    g.tex(`\\textcolor{${P.gold}}{\\frac{w}{\\|w\\|}}`, sNT.x - 42, sNT.y - 10, 29, 'formula', {
      a: 0.94 * intro,
      write: 1,
    });
  }

  // Sample A = x^(i) in positive half-space & orthogonal foot B on hyperplane
  const footB = add3(center, add3(scale3(t1, 0.45), scale3(t2, -0.1)));
  const gammaLen = 1.82;
  const ptA = add3(footB, scale3(nHat, gammaLen));
  const sA = cam.project(ptA);
  const sB = cam.project(footB);

  if (ptAT > 0.01 && sA.visible) {
    drawRing(g, sA.x, sA.y, 16, P.cyan, {st: 2.2, a: 0.55 * ptAT * intro, glow: 8});
    drawGlowDot(g, sA.x, sA.y, 8.5, P.cyan, {a: ptAT * intro, glow: 14, main: true});
    g.tex(`\\textcolor{${P.cyan}}{A = x^{(i)}}`, sA.x + 24, sA.y - 22, 30, 'formula', {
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
      g.line([sA.x, sA.y, sCur.x, sCur.y], P.green, 3.6, 0.95 * intro, false, true, true, 10);
    }
    if (dropT > 0.72 && sB.visible) {
      const bVis = ease((dropT - 0.72) / 0.28);
      drawGlowDot(g, sB.x, sB.y, 7.5, P.gold, {a: bVis * intro, glow: 14});
      drawRightAngle3D(g, cam, footB, scale3(t1, -1), nHat, 0.3, P.green, 0.94 * bVis * intro, 2.3);
      g.tex(`\\textcolor{${P.gold}}{B}`, sB.x + 22, sB.y + 18, 30, 'formula', {
        a: bVis * intro,
        align: 'left',
        write: 1,
      });
    }
    // Length label gamma^(i) cleanly beside the midpoint of segment AB
    const midAB = cam.project(lerp3(ptA, footB, 0.48));
    if (midAB.visible) {
      g.tex(`\\textcolor{${P.green}}{\\gamma^{(i)}}`, midAB.x + 48, midAB.y - 4, 32, 'formula', {
        a: 0.96 * dropT * intro,
        write: 1,
        glow: 8,
      });
    }
  }

  // Animated reverse displacement vector from A to B along -w/||w||
  if (stepT > 0.01) {
    const shiftSide = scale3(t1, -0.22);
    drawArrow3D(g, cam, add3(ptA, shiftSide), add3(footB, shiftSide), P.lightCyan, {
      st: 3.0,
      a: 0.92 * stepT * intro,
      t: stepT,
      glow: 8,
    });
    const midRev = cam.project(add3(lerp3(ptA, footB, 0.24), scale3(t1, -0.58)));
    if (midRev.visible) {
      g.tex(`-\\textcolor{${P.green}}{\\gamma^{(i)}}\\frac{w}{\\|w\\|}`, midRev.x - 62, midRev.y - 24, 25, 'formula', {
        a: 0.94 * stepT * intro,
        write: 1,
      });
    }
  }

  // Right derivation zone (x = 980..1855) — crisp 3-line official CS229 algebra proof
  g.line([955, 110, 955, 760], P.axis, 1.4, 0.42 * intro, false, true);
  const dx = 1415;
  g.line([1175, 178, 1655, 178], P.axis, 1.4, 0.35 * intro, false, true);

  // Step 1: Coordinates of foot B
  if (eqBW > 0.01) {
    safeText(g, 'Foot of Perpendicular · 垂足坐标', dx, 148, 22, 'gloss', {
      color: P.gloss,
      a: 0.85 * eqBW * intro,
    });
    g.tex(
      `\\textcolor{${P.gold}}{B} = \\textcolor{${P.cyan}}{x^{(i)}} - \\textcolor{${P.green}}{\\gamma^{(i)}}\\frac{w}{\\|w\\|}`,
      dx,
      228,
      38,
      'formula',
      {a: eqBW * intro, write: eqBW, glow: 6},
    );
  }

  // Step 2: Substitute B into hyperplane equation w^T B + b = 0
  if (substW > 0.01) {
    g.line([dx, 286, dx, 336], P.axis, 2.0, 0.72 * substW * intro, true, false);
    safeText(g, 'B Lies on Hyperplane · 代入超平面方程', dx, 366, 22, 'gloss', {
      color: P.gloss,
      a: 0.85 * substW * intro,
    });
    g.tex(`w^T\\!\\left(\\textcolor{${P.cyan}}{x^{(i)}} - \\textcolor{${P.green}}{\\gamma^{(i)}}\\frac{w}{\\|w\\|}\\right) + b = 0`, dx, 452, 35, 'formula', {
      a: substW * intro,
      write: substW,
    });
    g.tex(`w^T \\textcolor{${P.cyan}}{x^{(i)}} - \\textcolor{${P.green}}{\\gamma^{(i)}}\\frac{\\textcolor{${P.gold}}{w^T w}}{\\|w\\|} + b = 0`, dx, 542, 31, 'formula', {
      a: 0.88 * substW * intro,
      write: substW,
    });
  }

  // Step 3: Solve using w^T w = ||w||^2 -> Euclidean distance formula
  if (solveW > 0.01) {
    g.tex(`\\left(w^T w = \\|w\\|^2\\right)`, dx, 608, 23, 'formula', {
      color: P.gold,
      a: 0.84 * solveW * intro,
      write: 1,
    });
    drawFramedTex(g, {
      latex: `\\textcolor{${P.green}}{\\gamma^{(i)}} = \\frac{w^T \\textcolor{${P.cyan}}{x^{(i)}} + b}{\\|w\\|} = \\left(\\frac{w}{\\|w\\|}\\right)^T \\!\\textcolor{${P.cyan}}{x^{(i)}} + \\frac{b}{\\|w\\|}`,
      x: dx,
      y: 705,
      size: 34,
      a: solveW * intro,
      write: solveW,
      glow: 10,
      frameColor: P.green,
      frameA: 0.82 * solveW * intro,
      padX: 20,
      padY: 14,
      st: 2.2,
      frameGlow: 10,
      main: true,
    });
  }

  bilingualAnchor(g, 'Foot Point B', '垂足坐标', 420, 836, dropT * intro, {enColor: P.gold, size: 22});
  bilingualAnchor(g, 'Substitute into Plane', '代入面方程', 960, 836, substW * intro, {enColor: P.cyan, size: 22});
  bilingualAnchor(g, 'Euclidean Distance', '欧氏距离', 1500, 836, solveW * intro, {enColor: P.green, size: 22});
}

// ---------------------------------------------------------------------------
// A4S03 (#33): l06_33_signed_geometric_margin (1663f)
// Signed geometric margin gamma^(i) = y^(i) ((w/||w||)^T x^(i) + b/||w||) = gamma_hat^(i) / ||w||,
// plus two golden properties: (1) ||w||=1 => gamma = gamma_hat, (2) (2w, 2b) exact 2/2 cancellation.
// ---------------------------------------------------------------------------
function s33SignedGeometricMargin(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.45);

  const signT = on(b, 'sign', 42); // 108..150
  const formW = on(b, 'formula', 48); // 342..390
  const ratioW = on(b, 'ratio', 48); // 750..798
  const prop1T = on(b, 'prop1', 46); // 1104..1150
  const prop2T = on(b, 'prop2', 46); // 1332..1378
  const scale2T = on(b, 'scale2', 44); // 1476..1520
  const cancelT = on(b, 'cancel', 20); // 1596..1616 (crisp fast slash!)

  // Upper Hero Formula Zone (y = 100..305) — phase-exclusive upgrade from base formula to full identity
  const [f1A, f2A] = phaseSwap(on(b, 'ratio', 42));
  if (formW > 0.01 && f1A > 0.01) {
    g.tex(`\\textcolor{${P.green}}{\\gamma^{(i)}} = \\textcolor{${P.gold}}{y^{(i)}}\\!\\left(\\left(\\frac{w}{\\|w\\|}\\right)^T \\!\\textcolor{${P.cyan}}{x^{(i)}} + \\frac{b}{\\|w\\|}\\right)`, 960, 178, 42, 'formula', {
      a: formW * f1A * intro,
      write: formW,
      glow: 8,
    });
  }
  if (f2A > 0.01) {
    drawFramedTex(g, {
      latex: `\\textcolor{${P.green}}{\\gamma^{(i)}} = \\textcolor{${P.gold}}{y^{(i)}}\\!\\left(\\left(\\frac{w}{\\|w\\|}\\right)^T \\!\\textcolor{${P.cyan}}{x^{(i)}} + \\frac{b}{\\|w\\|}\\right) = \\frac{\\textcolor{${P.purple}}{\\hat{\\gamma}^{(i)}}}{\\textcolor{${P.gold}}{\\|w\\|}}`,
      x: 960,
      y: 178,
      size: 40,
      a: f2A * intro,
      write: 1,
      glow: 10,
      frameColor: P.green,
      frameA: 0.72 * f2A * intro,
      padX: 24,
      padY: 16,
      st: 2.0,
      frameGlow: 8,
      main: true,
    });
  } else if (signT > 0.01 && formW < 0.05) {
    // Brief opening positive/negative sign badges before formula writes
    g.tex(`\\textcolor{${P.cyan}}{y^{(i)}=+1} \\quad\\&\\quad \\textcolor{${P.coral}}{y^{(i)}=-1}`, 960, 178, 36, 'formula', {
      a: signT * (1 - formW * 20) * intro,
      write: 1,
    });
  }

  // Subtle horizontal divider separating Hero Equation from the 2 Golden Properties below
  g.line([110, 312, 1810, 312], P.axis, 1.4, 0.45 * intro, false, true);

  // Subtle ambient geometry at bottom from early frames so apparatus bounds are rich at stableFrame 960
  const baseStageA = mix(0.25, 1, prop1T) * intro;

  // === LEFT PANEL (x = 90..910, y = 345..765): Property 1 — Unit Norm ||w|| = 1 ===
  const lx = 490;
  const cx1 = 290;
  const cy1 = 565;
  const rUnit = 112;

  safeText(g, 'Unit Norm Equivalence · 单位范数等价', lx, 366, 25, 'anchor', {
    color: P.gold,
    a: baseStageA,
    weight: 700,
  });

  // Unit circle gauge
  g.line([cx1 - rUnit - 34, cy1, cx1 + rUnit + 34, cy1], P.axis, 1.6, 0.65 * baseStageA, true, true);
  g.line([cx1, cy1 + rUnit + 28, cx1, cy1 - rUnit - 34], P.axis, 1.6, 0.65 * baseStageA, true, true);
  drawRing(g, cx1, cy1, rUnit, P.green, {st: 2.6, a: 0.85 * baseStageA, glow: 8, segs: 56, main: true});

  // Vector w smoothly locks onto the unit circle r = 1
  const ang1 = -0.62 + 0.12 * Math.sin(b.frame / 75);
  const wLen1 = mix(1.42, 1.0, prop1T);
  const wx1 = cx1 + Math.cos(ang1) * rUnit * wLen1;
  const wy1 = cy1 + Math.sin(ang1) * rUnit * wLen1;
  g.line([cx1, cy1, wx1, wy1], P.gold, 3.8, 0.95 * baseStageA, true, true, false, 10);
  drawGlowDot(g, wx1, wy1, 6.5, P.gold, {a: baseStageA, glow: 12});
  g.tex(`\\textcolor{${P.green}}{r = 1}`, cx1 + rUnit + 48, cy1 + 26, 24, 'formula', {
    a: 0.88 * baseStageA,
    write: 1,
  });

  // Property 1 equation beside the unit circle
  if (prop1T > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\|w\\| = 1}`, 670, 495, 36, 'formula', {
      a: prop1T * intro,
      write: prop1T,
      glow: 6,
    });
    g.line([670, 536, 670, 582], P.green, 2.4, 0.9 * prop1T * intro, true, false);
    g.tex(`\\textcolor{${P.green}}{\\gamma^{(i)}} = \\textcolor{${P.purple}}{\\hat{\\gamma}^{(i)}}`, 670, 632, 40, 'formula', {
      a: prop1T * intro,
      write: prop1T,
      glow: 10,
    });
  } else {
    // Clean geometric preview before prop1 cue
    g.tex(`\\|w\\| = 1 \\;\\Rightarrow\\; \\gamma^{(i)} = \\hat{\\gamma}^{(i)}`, 670, 565, 28, 'formula', {
      color: P.gloss,
      a: 0.35 * intro,
      write: 1,
    });
  }

  // Center vertical divider
  g.line([960, 345, 960, 765], P.axis, 1.4, 0.42 * intro, false, true);

  // === RIGHT PANEL (x = 995..1835, y = 345..765): Property 2 — Scale Invariance (2w, 2b) ===
  const rx = 1415;
  const prop2Vis = mix(0.25, 1, prop2T) * intro;

  safeText(g, 'Scale Invariance · 缩放完全不变', rx, 366, 25, 'anchor', {
    color: P.cyan,
    a: prop2Vis,
    weight: 700,
  });

  // Mini 2D hyperplane geometry showing w -> 2w stretching while perpendicular distance stays locked!
  const hx0 = 1045;
  const hy0 = 700;
  const hx1 = 1355;
  const hy1 = 465;
  g.line([hx0, hy0, hx1, hy1], P.gold, 3.2, 0.92 * prop2Vis, false, true, false, 8);

  // Hyperplane unit normal in screen coords (pointing upper-left)
  const dxH = hx1 - hx0;
  const dyH = hy1 - hy0;
  const lH = Math.hypot(dxH, dyH);
  const nxH = dyH / lH; // negative x
  const nyH = -dxH / lH; // negative y
  const footPt: Point = [mix(hx0, hx1, 0.56), mix(hy0, hy1, 0.56)];
  const samplePt: Point = [footPt[0] + nxH * 108, footPt[1] + nyH * 108];

  // Locked physical perpendicular distance segment
  g.line([samplePt[0], samplePt[1], footPt[0], footPt[1]], P.green, 3.4, 0.95 * prop2Vis, false, true, true, 10);
  drawRightAngle2D(g, footPt, [dxH, dyH], [nxH, nyH], 14, P.green, 0.9 * prop2Vis);
  drawCross(g, samplePt[0], samplePt[1], 10, P.cyan, {st: 2.8, a: 0.96 * prop2Vis, glow: 8});
  g.tex(`\\textcolor{${P.green}}{\\gamma^{(i)}}`, (samplePt[0] + footPt[0]) * 0.5 + 48, (samplePt[1] + footPt[1]) * 0.5 - 6, 26, 'formula', {
    a: 0.95 * prop2Vis,
    write: 1,
  });

  // Normal vector arrow stretching from w to 2w along same direction!
  const nOrigin: Point = [mix(hx0, hx1, 0.28), mix(hy0, hy1, 0.28)];
  const stretch = mix(1.0, 2.0, scale2T);
  const wTip2: Point = [nOrigin[0] + nxH * 56 * stretch, nOrigin[1] + nyH * 56 * stretch];
  g.line([nOrigin[0], nOrigin[1], wTip2[0], wTip2[1]], P.gold, 3.6, 0.92 * prop2Vis, true, true, false, 8);
  const [wLblA, w2LblA] = crossfade(scale2T);
  if (wLblA > 0.02) {
    g.tex(`\\textcolor{${P.gold}}{w}`, wTip2[0] - 24, wTip2[1] - 12, 26, 'formula', {
      a: wLblA * prop2Vis,
      write: 1,
    });
  }
  if (w2LblA > 0.02) {
    g.tex(`\\textcolor{${P.gold}}{2w}`, wTip2[0] - 32, wTip2[1] - 12, 28, 'formula', {
      a: w2LblA * prop2Vis,
      write: 1,
      glow: 8,
    });
  }

  // Right cancellation algebra: (w, b) -> (2w, 2b) => (2 * gamma_hat) / (2 * ||w||) = gamma
  if (prop2T > 0.01) {
    g.tex(`(w, b) \\mapsto (\\textcolor{${P.gold}}{2}w,\\; \\textcolor{${P.gold}}{2}b)`, 1615, 488, 30, 'formula', {
      a: prop2T * intro,
      write: prop2T,
    });
  }

  if (scale2T > 0.01) {
    const cancelEq = `\\frac{\\textcolor{${P.gold}}{2}\\,\\textcolor{${P.purple}}{\\hat{\\gamma}^{(i)}}}{\\textcolor{${P.gold}}{2}\\,\\|w\\|} = \\textcolor{${P.green}}{\\gamma^{(i)}}`;
    g.tex(cancelEq, 1615, 622, 42, 'formula', {a: scale2T * intro, write: scale2T, glow: 8});

    // Crisp diagonal coral slash strokes bisecting both golden 2s cleanly!
    if (cancelT > 0.01) {
      const sTopX = 1529;
      const sTopY = 590;
      const sBotX = 1528;
      const sBotY = 654;
      g.line(
        [sTopX - 15, sTopY + 14, mix(sTopX - 15, sTopX + 15, cancelT), mix(sTopY + 14, sTopY - 14, cancelT)],
        P.coral,
        3.4,
        0.96 * intro,
        false,
        false,
        false,
        8,
      );
      g.line(
        [sBotX - 15, sBotY + 14, mix(sBotX - 15, sBotX + 15, cancelT), mix(sBotY + 14, sBotY - 14, cancelT)],
        P.coral,
        3.4,
        0.96 * intro,
        false,
        false,
        false,
        8,
      );
    }
  }

  bilingualAnchor(g, 'Signed Geometric Margin', '带符号几何间隔', 440, 836, formW * intro, {enColor: P.green, size: 22});
  bilingualAnchor(g, 'Unit Norm Equivalence', '单位范数等价', 960, 836, prop1T * intro, {enColor: P.gold, size: 22});
  bilingualAnchor(g, 'Scale Invariant', '缩放不变性', 1480, 836, prop2T * intro, {enColor: P.cyan, size: 22});
}

// ---------------------------------------------------------------------------
// A4S04 (#34): l06_34_dataset_geometric_margin (1796f)
// Dataset geometric margin gamma = min_i gamma^(i), gamma_hat vs gamma notation contrast,
// and scaling freedom (||w||=1, |w_1|=5, fix gamma_hat=1) keeping hyperplane invariant.
// ---------------------------------------------------------------------------
function s34DatasetGeometricMargin(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.45);

  const dropsT = on(b, 'allDrops', 48); // 246..294
  const minT = on(b, 'minGlow', 52); // 372..424
  const contrastW = on(b, 'contrast', 46); // 672..718
  const freeT = on(b, 'freedom', 46); // 1182..1228
  const r1T = on(b, 'rule1', 36); // 1392..1428
  const r2T = on(b, 'rule2', 36); // 1458..1494
  const r3T = on(b, 'rule3', 36); // 1614..1650

  // Left 2D Feature Space Stage (x = 95..985, y = 115..755)
  const ax = createAxes2D({
    x0: 115,
    y0: 740,
    x1: 965,
    y1: 115,
    xRange: [0, 6],
    yRange: [0, 6],
  });
  drawAxes2D(g, ax, {
    a: 0.85 * intro,
    xTicks: [1, 2, 3, 4, 5],
    yTicks: [1, 2, 3, 4, 5],
    gridAlpha: 0.12,
    main: true,
  });
  g.tex('x_1', ax.x1 + 36, ax.y0 + 4, 26, 'formula', {color: P.gloss, a: 0.9 * intro, write: 1});
  g.tex('x_2', ax.x0 - 4, ax.y1 - 36, 26, 'formula', {color: P.gloss, a: 0.9 * intro, write: 1});

  // Separating hyperplane 0.6*x + 0.8*y - 3.8 = 0  =>  y = (3.8 - 0.6*x) / 0.8
  const hyA: Point = [ax.px(0.25), ax.py((3.8 - 0.6 * 0.25) / 0.8)];
  const hyB: Point = [ax.px(5.75), ax.py((3.8 - 0.6 * 5.75) / 0.8)];
  g.line([hyA[0], hyA[1], hyB[0], hyB[1]], P.gold, 3.6, 0.96 * intro, false, true, false, 10);

  // Parallel dashed margin corridor at distance gamma = 0.72
  if (minT > 0.01) {
    const offY = HYPER_2D.minMargin / HYPER_2D.wy;
    const p1A: Point = [ax.px(0.35), ax.py((3.8 - 0.6 * 0.35) / 0.8 + offY)];
    const p1B: Point = [ax.px(5.65), ax.py((3.8 - 0.6 * 5.65) / 0.8 + offY)];
    const m1A: Point = [ax.px(0.35), ax.py((3.8 - 0.6 * 0.35) / 0.8 - offY)];
    const m1B: Point = [ax.px(5.65), ax.py((3.8 - 0.6 * 5.65) / 0.8 - offY)];
    g.line([p1A[0], p1A[1], p1B[0], p1B[1]], P.green, 2.0, 0.58 * minT * intro, false, false, true);
    g.line([m1A[0], m1A[1], m1B[0], m1B[1]], P.green, 2.0, 0.58 * minT * intro, false, false, true);
  }

  // Dynamic normal vector w scaling across rule1 (1x) -> rule2 (2.2x) -> rule3 (1.39x),
  // visually proving the hyperplane stays 100% locked while w scales!
  const wScale = 1.0 + 1.15 * r2T - 0.78 * r3T;
  const anchorX = 4.25;
  const anchorY = (3.8 - 0.6 * anchorX) / 0.8;
  const wBase: Point = [ax.px(anchorX), ax.py(anchorY)];
  const wHead: Point = [
    ax.px(anchorX + HYPER_2D.wx * 0.82 * wScale),
    ax.py(anchorY + HYPER_2D.wy * 0.82 * wScale),
  ];
  g.line([wBase[0], wBase[1], wHead[0], wHead[1]], P.gold, 3.6, 0.9 * intro, true, false, false, 8);
  g.tex(`\\textcolor{${P.gold}}{w}`, wHead[0] + 24, wHead[1] + 6, 28, 'formula', {a: 0.92 * intro, write: 1});

  // Drop perpendiculars from all 14 samples; highlight shortest bottleneck gamma = min_i gamma^(i)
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
        isMin ? 3.4 : 1.7,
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
          11,
          P.green,
          0.9 * ra * intro,
        );
      }
    }

    const ptA = isMin ? 1 : mix(0.92, 0.44, minT);
    if (s.label === 1) {
      drawCross(g, sx, sy, isMin ? 11 : 9, P.cyan, {st: isMin ? 3.2 : 2.6, a: ptA * intro, glow: isMin ? 10 : 4});
    } else {
      drawRing(g, sx, sy, isMin ? 10.5 : 8.5, P.coral, {st: isMin ? 3.0 : 2.5, a: ptA * intro, glow: isMin ? 10 : 4});
    }
    if (isMin && minT > 0.1) {
      drawRing(g, sx, sy, 18, P.gold, {st: 2.2, a: 0.76 * minT * intro, glow: 10});
    }
  }

  // Spotlight label gamma on the primary minimum perpendicular
  if (minT > 0.05) {
    const pMin = SAMPLES_2D[0];
    const [fx, fy] = foot2D(pMin);
    const mx = (ax.px(pMin.x) + ax.px(fx)) * 0.5;
    const my = (ax.py(pMin.y) + ax.py(fy)) * 0.5;
    g.tex(`\\textcolor{${P.green}}{\\gamma}`, mx + 34, my + 8, 30, 'formula', {
      a: minT * intro,
      write: 1,
      glow: 10,
    });
    // Ensure signedDist2D used for exact factual readout
    const dVal = signedDist2D(pMin);
    safeText(g, `min = ${dVal.toFixed(2)}`, ax.x1 - 78, ax.y1 + 28, 22, 'number', {
      color: P.green,
      a: 0.85 * minT * intro,
    });
  }

  // === RIGHT COLUMN (x = 1080..1855): Dataset Formula + Notation Contrast + Scaling Freedom ===
  const rx = 1475;
  g.line([1065, 115, 1065, 755], P.axis, 1.4, 0.42 * intro, false, true);

  // 1) Dataset geometric margin definition
  const defEq = `\\textcolor{${P.green}}{\\gamma} = \\min_{i=1,\\dots,m}\\; \\textcolor{${P.green}}{\\gamma^{(i)}}`;
  g.tex(defEq, rx, 168, 42, 'formula', {a: dropsT * intro, write: dropsT, glow: 8});
  if (minT > 0.01) {
    drawTexFrame(g, defEq, rx, 168, 42, 'center', P.green, {
      a: 0.75 * minT * intro,
      padX: 22,
      padY: 14,
      st: 2.0,
      glow: 8,
      main: true,
    });
  }

  // 2) Clean borderless contrast: gamma_hat (hat) vs gamma (no hat)
  if (contrastW > 0.01) {
    // Upper sub-row: gamma_hat
    g.gradRect([1110, 294, 6, 98], P.purple, P.coral, {dir: 'y', line: P.purple, st: 0, a: 0.9 * contrastW * intro, main: true});
    g.tex(`\\textcolor{${P.purple}}{\\hat{\\gamma}}`, 1170, 336, 40, 'formula', {a: contrastW * intro, write: contrastW, glow: 8});
    safeText(g, 'Functional Margin · 函数间隔', 1228, 322, 24, 'anchor', {
      color: P.white,
      align: 'left',
      a: contrastW * intro,
    });
    safeText(g, 'Scales with (w, b) · 随参数缩放虚变', 1228, 364, 21, 'gloss', {
      color: P.coral,
      align: 'left',
      a: 0.92 * contrastW * intro,
    });

    // Lower sub-row: gamma
    g.gradRect([1110, 456, 6, 98], P.green, P.cyan, {dir: 'y', line: P.green, st: 0, a: 0.9 * contrastW * intro, main: true});
    g.tex(`\\textcolor{${P.green}}{\\gamma}`, 1170, 498, 40, 'formula', {a: contrastW * intro, write: contrastW, glow: 8});
    safeText(g, 'Geometric Margin · 真实欧氏距离', 1228, 484, 24, 'anchor', {
      color: P.white,
      align: 'left',
      a: contrastW * intro,
    });
    safeText(g, 'Scale Invariant · 物理距离恒定', 1228, 526, 21, 'gloss', {
      color: P.green,
      align: 'left',
      a: 0.92 * contrastW * intro,
    });
  }

  // 3) Scaling freedom choices (||w||=1, |w_1|=5, fix gamma_hat=1)
  if (freeT > 0.01) {
    safeText(g, 'Free Scale Conventions · 任意合理尺度约束', rx, 616, 22, 'gloss', {
      color: P.gold,
      a: 0.9 * freeT * intro,
    });

    const rules: readonly {latex: string; x: number; t: number; col: string}[] = [
      {latex: `\\|w\\| = 1`, x: 1215, t: r1T, col: P.cyan},
      {latex: `|w_1| = 5`, x: 1470, t: r2T, col: P.gold},
      {latex: `\\hat{\\gamma} = 1`, x: 1730, t: r3T, col: P.green},
    ];
    for (const r of rules) {
      const vis = mix(0.28, 1.0, r.t) * freeT * intro;
      g.tex(`\\textcolor{${r.col}}{${r.latex}}`, r.x, 692, 31, 'formula', {a: vis, write: 1, glow: r.t > 0.5 ? 8 : 0});
      if (r.t > 0.05) {
        drawTexFrame(g, r.latex, r.x, 692, 31, 'center', r.col, {
          a: 0.8 * r.t * intro,
          padX: 16,
          padY: 11,
          st: 1.9,
          glow: 6,
          main: true,
        });
      }
    }
  }

  bilingualAnchor(g, 'Dataset Margin', '训练集几何间隔', 440, 836, dropsT * intro, {enColor: P.green, size: 22});
  bilingualAnchor(g, 'Functional vs. Geometric', '记号辨析', 960, 836, contrastW * intro, {enColor: P.purple, size: 22});
  bilingualAnchor(g, 'Scaling Freedom', '缩放自由度', 1480, 836, freeT * intro, {enColor: P.gold, size: 22});
}

// ---------------------------------------------------------------------------
// A4S05 (#35): l06_35_optimal_margin_classifier_goal (1627f)
// 3D Maximum-Margin Street Stage: golden hyperplane rotates into optimal orientation,
// parallel guardrails expand outward until locked by closest cyan & coral samples!
// ---------------------------------------------------------------------------
function s35OptimalMarginClassifierGoal(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.45);

  const cloudsT = on(b, 'clouds', 48); // 462..510
  const goalW = on(b, 'goal', 48); // 720..768
  const maxPulse = on(b, 'maxGamma', 44); // 960..1004
  const expandT = on(b, 'expand', 210); // 1104..1314
  const lockT = on(b, 'lock', 48); // 1386..1434

  const orbit = (b.frame / 1627) * 0.48;
  const cam = makeCam3D({
    yaw: -0.78 + orbit,
    pitch: 0.34,
    dist: 9.8,
    cx: 605,
    cy: 475,
    scale: 1030,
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

  // Plane rotates smoothly from a tilted suboptimal angle (-0.30 rad) to optimal (0.0 rad)
  // while half-width expands smoothly from 0.24 -> 0.92 (exact distance to support vectors!)
  const tilt = mix(-0.3, 0.0, ease(expandT));
  const halfGap = mix(0.24, 0.92, ease(expandT));

  const nHat: Vec3 = [Math.cos(tilt), Math.sin(tilt), 0];
  const t1: Vec3 = [-Math.sin(tilt), Math.cos(tilt), 0];
  const t2: Vec3 = [0, 0, 1];

  // Unified painter-sorted 3 planes: center golden hyperplane + two parallel guardrails
  const planeFn = (offset: number) => (u: number, v: number): Vec3 => [
    offset * nHat[0] + u * t1[0] + v * t2[0],
    offset * nHat[1] + u * t1[1] + v * t2[1],
    offset * nHat[2] + u * t1[2] + v * t2[2],
  ];

  const railA = mix(0.08, 0.2, expandT) * intro;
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

  // Crisp perimeter frames for center plane and both expanding guardrails
  for (const [off, col, st, a] of [
    [0, P.gold, 2.4, 0.9 * intro],
    [halfGap, P.cyan, 1.8, mix(0.25, 0.85, expandT) * intro],
    [-halfGap, P.coral, 1.8, mix(0.25, 0.85, expandT) * intro],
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

  // Depth-sorted 3D data clouds (visible gently from intro, full brightness on clouds cue)
  const cloudVis = mix(0.42, 1.0, cloudsT) * intro;
  const projected = SAMPLES_3D.map((s) => ({s, pr: cam.project(s.p)})).sort((a, c) => c.pr.depth - a.pr.depth);

  for (const {s, pr} of projected) {
    if (!pr.visible) continue;
    const isSV = Boolean(s.isSupport);
    const ptA = isSV ? cloudVis : mix(cloudVis, cloudVis * 0.48, lockT);
    const rad = isSV ? 9.5 : 7.5;

    // Perpendicular support strut to center hyperplane once guardrails lock!
    if (isSV && lockT > 0.05) {
      const footP = cam.project([0, s.p[1], s.p[2]]);
      if (footP.visible) {
        g.line([pr.x, pr.y, footP.x, footP.y], P.green, 2.6, 0.88 * lockT * intro, false, false, true, 8);
      }
      drawRing(g, pr.x, pr.y, 17, P.gold, {st: 2.5, a: 0.92 * lockT * intro, glow: 12});
    }

    if (s.label === 1) {
      drawGlowDot(g, pr.x, pr.y, rad, P.cyan, {a: ptA, glow: isSV ? 12 : 6, main: true});
    } else {
      drawGlowDot(g, pr.x, pr.y, rad, P.coral, {a: ptA, glow: isSV ? 12 : 6, main: true});
    }
  }

  // Live 3D double-headed caliper spanning the street width 2*gamma at bottom-front
  const calL = cam.project(add3(scale3(nHat, -halfGap), [0, 0, -1.32]));
  const calR = cam.project(add3(scale3(nHat, halfGap), [0, 0, -1.32]));
  if (calL.visible && calR.visible && expandT > 0.05) {
    g.line([calL.x, calL.y, calR.x, calR.y], P.green, 3.2, 0.95 * expandT * intro, true, true, false, 10);
    g.line([calR.x, calR.y, calL.x, calL.y], P.green, 3.2, 0.95 * expandT * intro, true, false, false, 10);
    g.tex(`\\textcolor{${P.green}}{2\\gamma}`, (calL.x + calR.x) * 0.5, Math.max(calL.y, calR.y) + 34, 30, 'formula', {
      a: expandT * intro,
      write: 1,
      glow: 8,
    });
  }

  // Right Goal & Live Margin Gauge Panel (x = 1185..1855)
  g.line([1160, 125, 1160, 745], P.axis, 1.4, 0.42 * intro, false, true);
  const rx = 1510;

  safeText(g, 'Optimal Margin Classifier', rx, 175, 28, 'anchor', {
    color: P.gold,
    a: mix(0.35, 1, goalW) * intro,
    weight: 700,
  });
  safeText(g, '最优间隔分类器 · 线性可分', rx, 218, 23, 'gloss', {
    color: P.gloss,
    a: mix(0.35, 1, goalW) * intro,
  });

  if (goalW > 0.01) {
    const goalEq = `\\max_{w,\\, b}\\; \\textcolor{${P.green}}{\\gamma} = \\max_{w,\\, b}\\; \\min_{i=1,\\dots,m}\\; \\textcolor{${P.green}}{\\gamma^{(i)}}`;
    g.tex(goalEq, rx, 345, 36, 'formula', {a: goalW * intro, write: goalW, glow: 8});
    if (maxPulse > 0.01) {
      drawTexFrame(g, goalEq, rx, 345, 36, 'center', P.green, {
        a: 0.78 * maxPulse * intro,
        padX: 20,
        padY: 14,
        st: 2.0,
        glow: 8,
        main: true,
      });
    }
  }

  // Smooth horizontal street-width progress gauge (expands smoothly with expandT, locks golden on lockT)
  const barX = 1240;
  const barY = 510;
  const barW = 540;
  const barH = 26;
  const fillFrac = clamp(halfGap / 0.92);
  safeText(g, 'Physical Margin Width · 物理安全间距', rx, 474, 22, 'gloss', {
    color: P.gloss,
    a: 0.9 * intro,
  });
  g.rect([barX, barY, barW, barH], P.axis, 1.6, 0.75 * intro, true);
  g.gradRect([barX + 2, barY + 2, (barW - 4) * fillFrac, barH - 4], P.cyan, P.green, {
    dir: 'x',
    line: P.green,
    st: 0,
    a: 0.92 * intro,
    glow: lockT > 0.2 ? 12 : 6,
    main: true,
  });
  const [gColA, gGoldA] = crossfade(lockT);
  if (gColA > 0.01) {
    safeText(g, `2γ = ${(2 * halfGap).toFixed(2)}`, rx, 578, 28, 'number', {
      color: P.green,
      a: 0.95 * gColA * intro,
    });
  }
  if (gGoldA > 0.01) {
    safeText(g, `2γ = ${(2 * halfGap).toFixed(2)}`, rx, 578, 28, 'number', {
      color: P.gold,
      a: 0.95 * gGoldA * intro,
    });
  }

  if (lockT > 0.01) {
    drawCheckmark(g, 1300, 678, 15, P.gold, lockT * intro);
    safeText(g, 'Locked by Closest Samples', 1334, 666, 24, 'anchor', {
      color: P.gold,
      align: 'left',
      a: lockT * intro,
    });
    safeText(g, '被最近样本牢牢顶住 · 无法再扩张', 1334, 704, 21, 'gloss', {
      color: P.gloss,
      align: 'left',
      a: 0.92 * lockT * intro,
    });
  }

  bilingualAnchor(g, 'Optimal Margin Classifier', '最优间隔分类器', 430, 836, goalW * intro, {enColor: P.gold, size: 22});
  bilingualAnchor(g, 'Expand the Street', '撑开安全街道', 960, 836, expandT * intro, {enColor: P.cyan, size: 22});
  bilingualAnchor(g, 'Locked by Closest Points', '触碰最近点', 1490, 836, lockT * intro, {enColor: P.green, size: 22});
}

// ---------------------------------------------------------------------------
// A4S06 (#36): l06_36_formulation_1_unit_norm_nonconvex (1940f)
// Core 3D Stage #3a: Formulation 1 with ||w|| = 1 + Translucent Coral 3D Hollow Unit Sphere
// pierced by a straight chord whose midpoint falls strictly inside the hollow cavity!
// ---------------------------------------------------------------------------
function s36Formulation1UnitNormNonconvex(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.45);

  const objW = on(b, 'obj', 44); // 198..242
  const conW = on(b, 'constr', 48); // 444..492
  const unitW = on(b, 'unit', 44); // 798..842
  const eqvW = on(b, 'equiv', 42); // 996..1038
  const sphT = on(b, 'sphere', 58); // 1296..1354
  const chordT = on(b, 'chord', 56); // 1488..1544
  const midT = on(b, 'midpoint', 46); // 1578..1624
  const ncT = on(b, 'nonconvex', 44); // 1764..1808

  // === LEFT SIDE (x = 75..920): Formulation 1 Mathematical Program ===
  const lx = 490;
  safeText(g, 'Formulation 1 · 原始规划', lx, 148, 26, 'anchor', {
    color: P.gold,
    a: mix(0.4, 1, objW) * intro,
    weight: 700,
  });

  if (objW > 0.01) {
    g.tex(`\\max_{\\gamma,\\, w,\\, b}\\; \\textcolor{${P.green}}{\\gamma}`, lx, 248, 46, 'formula', {
      a: objW * intro,
      write: objW,
      glow: 8,
    });
  }

  if (conW > 0.01) {
    g.tex(`\\text{s.t.}\\quad y^{(i)}(w^T x^{(i)} + b) \\ge \\textcolor{${P.green}}{\\gamma}, \\quad i = 1, \\dots, m`, lx, 362, 32, 'formula', {
      a: conW * intro,
      write: conW,
    });
  }

  if (unitW > 0.01) {
    const unitEq = `\\textcolor{${P.coral}}{\\|w\\| = 1}`;
    g.tex(unitEq, lx, 468, 44, 'formula', {a: unitW * intro, write: unitW, glow: 10});
    drawTexFrame(g, unitEq, lx, 468, 44, 'center', P.coral, {
      a: mix(0.45, 0.95, ncT) * unitW * intro,
      padX: 22,
      padY: 13,
      st: 2.3,
      glow: 10,
      main: true,
    });
  }

  // Green note: unit norm makes functional = geometric, then fades slightly when non-convex warning hits
  if (eqvW > 0.01) {
    const [okA, warnA] = crossfade(ncT);
    if (okA > 0.02) {
      drawCheckmark(g, 232, 594, 14, P.green, eqvW * okA * intro);
      g.tex(
        `\\|w\\| = 1 \\;\\Longrightarrow\\; \\textcolor{${P.green}}{\\gamma^{(i)}} = \\textcolor{${P.purple}}{\\hat{\\gamma}^{(i)}}`,
        525,
        594,
        30,
        'formula',
        {a: eqvW * okA * intro, write: eqvW},
      );
    }
    if (warnA > 0.02) {
      drawCrossMark(g, 215, 610, 14, P.coral, warnA * intro);
      safeText(g, 'Non-Convex Constraint · 非凸约束', 252, 598, 25, 'anchor', {
        color: P.coral,
        align: 'left',
        a: warnA * intro,
        weight: 700,
      });
      safeText(g, 'Standard convex solvers cannot solve directly', 252, 636, 20, 'gloss', {
        color: P.gloss,
        align: 'left',
        a: 0.92 * warnA * intro,
      });
    }
  }

  // Subtle vertical divider
  g.line([965, 115, 965, 755], P.axis, 1.4, 0.42 * intro, false, true);

  // === RIGHT SIDE (cx = 1435, cy = 460): 3D HOLLOW UNIT SPHERE ||w|| = 1 ===
  const spin = (b.frame / 1940) * 0.72;
  const cam = makeCam3D({
    yaw: -0.64 + spin,
    pitch: 0.32,
    dist: 5.4,
    cx: 1435,
    cy: 455,
    scale: 1040,
    target: [0, 0, 0],
  });

  // Sphere fades in gently as faint ghost early on (so stage is balanced at stableFrame 1070),
  // then illuminates brightly on `sphere` cue!
  const sphereVis = mix(0.32, 1.0, sphT) * intro;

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

  // Translucent coral hollow 3D unit sphere S^2: r = 1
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
      a: 0.3 * sphereVis,
      shadeStrength: 0.55,
      yMaxScreen: 860,
      main: true,
    },
  );

  // Crisp glowing equatorial & meridian rings to emphasize hollow shell!
  const eqRing: Vec3[] = [];
  const merRing: Vec3[] = [];
  for (let i = 0; i <= 56; i++) {
    const th = (i / 56) * Math.PI * 2;
    eqRing.push([Math.cos(th), Math.sin(th), 0]);
    merRing.push([Math.cos(th), 0, Math.sin(th)]);
  }
  drawCurve3D(g, cam, eqRing, P.coral, {st: 2.2, a: 0.85 * sphereVis, glow: 8});
  drawCurve3D(g, cam, merRing, P.coral, {st: 1.4, a: 0.45 * sphereVis, dashed: true});

  // Sphere title tag cleanly above the z-axis tip
  g.tex(`\\textcolor{${P.coral}}{\\|w\\| = 1}\\;(\\text{Hollow Shell})`, 1435, 118, 27, 'formula', {
    a: 0.92 * sphereVis,
    write: 1,
  });

  // Two points w_A, w_B ON the unit sphere & straight chord piercing through the hollow interior!
  const wA = norm3([0.82, -0.45, 0.55]);
  const wB = norm3([-0.72, 0.68, 0.32]);
  const wMid = lerp3(wA, wB, 0.5); // ||wMid|| = ~0.46 << 1 (clearly inside hollow cavity!)

  if (chordT > 0.01) {
    const pA = cam.project(wA);
    const pB = cam.project(wB);
    const curEnd = lerp3(wA, wB, chordT);
    const pCur = cam.project(curEnd);

    if (pA.visible && pCur.visible) {
      g.line([pA.x, pA.y, pCur.x, pCur.y], P.gold, 3.8, 0.96 * intro, false, true, false, 12);
    }
    if (pA.visible) {
      drawGlowDot(g, pA.x, pA.y, 8.5, P.cyan, {a: chordT * intro, glow: 14});
      g.tex(`\\textcolor{${P.cyan}}{w_A}`, pA.x + 26, pA.y - 16, 26, 'formula', {a: chordT * intro, write: 1});
    }
    if (pB.visible) {
      drawGlowDot(g, pB.x, pB.y, 8.5, P.cyan, {a: chordT * intro, glow: 14});
      g.tex(`\\textcolor{${P.cyan}}{w_B}`, pB.x - 32, pB.y - 14, 26, 'formula', {a: chordT * intro, write: 1});
    }
  }

  // Hollow interior midpoint piercing callout!
  if (midT > 0.01) {
    const pMid = cam.project(wMid);
    const pOrig = cam.project([0, 0, 0]);
    if (pMid.visible) {
      if (pOrig.visible) {
        g.line([pOrig.x, pOrig.y, pMid.x, pMid.y], P.coral, 2.0, 0.78 * midT * intro, false, false, true);
      }
      drawRing(g, pMid.x, pMid.y, 17, P.coral, {st: 2.6, a: 0.95 * midT * intro, glow: 14});
      drawGlowDot(g, pMid.x, pMid.y, 7.5, P.coral, {a: midT * intro, glow: 14});

      // Clean callout pointer below the sphere so label never collides with the 3D shell
      g.line([pMid.x, pMid.y + 16, 1435, 706], P.coral, 2.0, 0.82 * midT * intro, false, false, true);
      g.tex(`\\left\\|\\tfrac{1}{2}(w_A + w_B)\\right\\| < 1 \\;\\notin\\; \\{\\|w\\|=1\\}`, 1435, 742, 28, 'formula', {
        color: P.coral,
        a: midT * intro,
        write: midT,
        glow: 8,
      });
    }
  }

  bilingualAnchor(g, 'Formulation 1', '原始数学规划', 440, 836, objW * intro, {enColor: P.gold, size: 22});
  bilingualAnchor(g, 'Unit Sphere', '空心单位球面', 960, 836, sphT * intro, {enColor: P.coral, size: 22});
  bilingualAnchor(g, 'Non-Convex Constraint', '非凸约束', 1480, 836, ncT * intro, {enColor: P.coral, size: 22});
}

// ---------------------------------------------------------------------------
// A4S07 (#37): l06_37_formulation_2_ratio_nonconvex (1762f)
// Drop ||w||=1 -> Formulation 2: max (gamma_hat / ||w||) s.t. y^(i)(w^T x^(i)+b) >= gamma_hat.
// Convex linear half-space base (green check) vs warped non-convex 3D ratio surface (coral warning)!
// ---------------------------------------------------------------------------
function s37Formulation2RatioNonconvex(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.45);

  const recW = on(b, 'recall', 42); // 372..414
  const formW = on(b, 'form2', 52); // 606..658
  const linT = on(b, 'linearOk', 44); // 1140..1184
  const badT = on(b, 'ratioBad', 48); // 1392..1440
  const ncT = on(b, 'nonconvex', 44); // 1578..1622

  // === LEFT SIDE (x = 75..925): Formulation 2 Algebra ===
  const lx = 490;
  safeText(g, 'Formulation 2 · 消去单位球约束', lx, 138, 25, 'anchor', {
    color: P.gold,
    a: mix(0.4, 1, recW) * intro,
    weight: 700,
  });

  if (recW > 0.01) {
    g.tex(
      `\\textcolor{${P.green}}{\\gamma} = \\frac{\\textcolor{${P.purple}}{\\hat{\\gamma}}}{\\textcolor{${P.gold}}{\\|w\\|}}`,
      lx,
      225,
      36,
      'formula',
      {a: recW * intro, write: recW},
    );
  }

  if (formW > 0.01) {
    g.line([230, 276, 750, 276], P.axis, 1.4, 0.55 * formW * intro, false, true);
    const objEq = `\\max_{\\hat{\\gamma},\\, w,\\, b}\\; \\textcolor{${P.coral}}{\\frac{\\hat{\\gamma}}{\\|w\\|}}`;
    g.tex(objEq, lx, 360, 48, 'formula', {a: formW * intro, write: formW, glow: 8});
    if (badT > 0.01) {
      drawTexFrame(g, objEq, lx, 360, 48, 'center', P.coral, {
        a: 0.9 * badT * intro,
        padX: 22,
        padY: 14,
        st: 2.3,
        glow: 10,
        main: true,
      });
    }

    drawFramedTex(g, {
      latex: `\\text{s.t.}\\quad \\textcolor{${P.green}}{y^{(i)}(w^T x^{(i)} + b) \\ge \\hat{\\gamma}}, \\quad i = 1, \\dots, m`,
      x: lx,
      y: 498,
      size: 30,
      a: formW * intro,
      write: formW,
      frameColor: P.green,
      frameA: 0.78 * linT * intro,
      padX: 18,
      padY: 12,
      st: 2.0,
      frameGlow: 8,
      main: true,
    });
  }

  // Diagnostic verdict badges (borderless, crisp vector icons)
  if (linT > 0.01) {
    drawCheckmark(g, 195, 612, 14, P.green, linT * intro);
    safeText(g, 'Linear Inequalities · 纯线性凸约束', 228, 608, 23, 'anchor', {
      color: P.green,
      align: 'left',
      a: linT * intro,
    });
  }
  if (badT > 0.01) {
    drawCrossMark(g, 195, 682, 14, P.coral, badT * intro);
    safeText(g, 'Non-Convex Ratio Objective · 分式目标非凸', 228, 678, 23, 'anchor', {
      color: P.coral,
      align: 'left',
      a: badT * intro,
      weight: 700,
    });
  }

  // Center divider
  g.line([965, 115, 965, 755], P.axis, 1.4, 0.42 * intro, false, true);

  // === RIGHT SIDE (cx = 1435, cy = 470): 3D Convex Half-Space Base + Warped Non-Convex Ratio Surface ===
  const drift = (b.frame / 1762) * 0.44;
  const cam = makeCam3D({
    yaw: -0.68 + drift,
    pitch: 0.39,
    dist: 9.2,
    cx: 1435,
    cy: 475,
    scale: 1000,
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

  // Convex linear feasible polygon on the z = 0 base plane (glows green on linearOk!)
  const polyA = mix(0.22, 0.52, linT) * intro;
  const polyPts3: Vec3[] = [
    [-0.55, -0.55, 0.02],
    [1.85, -0.55, 0.02],
    [1.85, 1.85, 0.02],
    [-0.55, 1.85, 0.02],
  ];
  const poly2 = polyPts3.map((p) => cam.project(p)).filter((p) => p.visible).map((p): Point => [p.x, p.y]);
  if (poly2.length === 4) {
    g.poly(poly2, {fill: P.green, line: P.green, st: 2.2, a: polyA, fillAlpha: 0.38, glow: 8, main: true});
  }
  const baseLbl = cam.project([1.45, -1.35, 0.02]);
  if (baseLbl.visible) {
    safeText(g, 'Convex Half-Spaces', baseLbl.x - 16, baseLbl.y + 74, 20, 'gloss', {
      color: P.green,
      a: mix(0.35, 0.95, linT) * intro,
    });
  }

  // Non-convex warped 3D ratio surface z = (0.75 + 0.38*u) / sqrt(v^2 + 0.28)
  // Smoothly rises into prominence on ratioBad cue!
  const surfVis = mix(0.28, 0.88, badT) * intro;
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
    a: 0.72 * surfVis,
    shadeStrength: 0.52,
    zClip: [0.15, 2.28],
    yMaxScreen: 860,
    main: true,
  });

  // Non-concave chord bridging across the hyperbolic ridge (visibly cutting BELOW/OUTSIDE the peak!)
  if (ncT > 0.01) {
    const p1: Vec3 = [0.6, -1.45, ratioFn(0.6, -1.45) + 0.04];
    const p2: Vec3 = [0.6, 1.45, ratioFn(0.6, 1.45) + 0.04];
    const pPeak: Vec3 = [0.6, 0.0, ratioFn(0.6, 0.0) + 0.04];
    const s1 = cam.project(p1);
    const s2 = cam.project(p2);
    const sPk = cam.project(pPeak);

    // Ridge slice curve
    const slicePts: Vec3[] = [];
    for (let i = 0; i <= 32; i++) {
      const vv = mix(-1.55, 1.55, i / 32);
      slicePts.push([0.6, vv, ratioFn(0.6, vv) + 0.04]);
    }
    drawCurve3D(g, cam, slicePts, P.gold, {st: 3.2, a: 0.94 * ncT * intro, glow: 10});

    if (s1.visible && s2.visible) {
      g.line([s1.x, s1.y, s2.x, s2.y], P.white, 2.6, 0.92 * ncT * intro, false, false, true, 6);
      drawGlowDot(g, s1.x, s1.y, 7, P.gold, {a: ncT * intro, glow: 10});
      drawGlowDot(g, s2.x, s2.y, 7, P.gold, {a: ncT * intro, glow: 10});
    }
    if (sPk.visible) {
      g.tex(`\\textcolor{${P.coral}}{\\hat{\\gamma}/\\|w\\|}`, sPk.x, sPk.y - 42, 30, 'formula', {
        a: ncT * intro,
        write: 1,
        glow: 10,
      });
    }
  }

  bilingualAnchor(g, 'Drop ‖w‖ = 1', '消去球面约束', 440, 836, recW * intro, {enColor: P.gold, size: 22});
  bilingualAnchor(g, 'Linear Constraints', '线性不等式', 960, 836, linT * intro, {enColor: P.green, size: 22});
  bilingualAnchor(g, 'Non-Convex Ratio', '非凸分式目标', 1480, 836, badT * intro, {enColor: P.coral, size: 22});
}

// ---------------------------------------------------------------------------
// A4S08 (#38): l06_38_fix_functional_margin_one (1887f)
// Breakthrough: Fix gamma_hat = 1 -> constraints y^(i)(w^T x^(i)+b) >= 1,
// objective max 1/||w||; live 3D Margin Street where shrinking ||w|| widens street 2/||w||!
// ---------------------------------------------------------------------------
function s38FixFunctionalMarginOne(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.45);

  const freeT = on(b, 'freedom', 42); // 240..282
  const pinW = on(b, 'pin', 46); // 822..868
  const simpW = on(b, 'simplify', 48); // 1104..1152
  const objW = on(b, 'objSimple', 44); // 1362..1406
  const streetT = on(b, 'street', 240); // 1524..1764 -> smooth live widening!
  const widthW = on(b, 'widthEq', 44); // 1632..1676

  // === LEFT SIDE (x = 75..925): Fixing gamma_hat = 1 ===
  const lx = 485;

  // Golden pin badge at top-left
  const pinEq = `\\text{Fix}\\quad \\textcolor{${P.gold}}{\\hat{\\gamma} = 1}`;
  if (pinW > 0.01) {
    g.tex(pinEq, lx, 180, 44, 'formula', {a: pinW * intro, write: pinW, glow: 10});
    drawTexFrame(g, pinEq, lx, 180, 44, 'center', P.gold, {
      a: 0.88 * pinW * intro,
      padX: 24,
      padY: 14,
      st: 2.4,
      glow: 10,
      main: true,
    });
  } else if (freeT > 0.01) {
    g.tex(`(w,\\, b) \\mapsto (\\lambda w,\\; \\lambda b) \\;\\Rightarrow\\; \\hat{\\gamma} \\mapsto \\lambda\\hat{\\gamma}`, lx, 180, 29, 'formula', {
      color: P.lightCyan,
      a: freeT * intro,
      write: freeT,
    });
  }

  // Simplified Program: max 1/||w|| s.t. y^(i)(w^T x^(i)+b) >= 1
  if (objW > 0.01) {
    g.tex(`\\max_{w,\\, b}\\; \\textcolor{${P.green}}{\\frac{1}{\\|w\\|}}`, lx, 336, 48, 'formula', {
      a: objW * intro,
      write: objW,
      glow: 10,
    });
  }

  if (simpW > 0.01) {
    g.tex(`\\text{s.t.}\\quad \\textcolor{${P.cyan}}{y^{(i)}(w^T x^{(i)} + b) \\ge 1}, \\quad i = 1, \\dots, m`, lx, 462, 31, 'formula', {
      a: simpW * intro,
      write: simpW,
    });
  }

  // Live inverse coupling meter: ||w|| shrinks -> Street Width 2/||w|| grows!
  const wNormLive = mix(1.65, 0.82, ease(streetT));
  const streetWidth = 2.0 / wNormLive;

  if (widthW > 0.01) {
    const wEq = `\\textcolor{${P.green}}{\\text{Width} = \\frac{2}{\\|w\\|}}`;
    g.tex(wEq, lx, 580, 38, 'formula', {a: widthW * intro, write: widthW, glow: 8});
  }

  // Dual synchronized horizontal meters (bottom-left, generous gap between readout and bar)
  const mVis = mix(0.28, 1.0, on(b, 'street', 48)) * intro;
  const bx = 118;
  const barOff = 192;
  const bw = 720;
  // Norm ||w|| bar (shrinks)
  safeText(g, `‖w‖ = ${wNormLive.toFixed(2)}`, bx, 652, 22, 'number', {color: P.gold, align: 'left', a: mVis});
  g.rect([bx + barOff, 646, bw - barOff, 18], P.axis, 1.4, 0.7 * mVis, true);
  g.gradRect([bx + barOff + 2, 648, (bw - barOff - 4) * clamp(wNormLive / 1.85), 14], P.orange, P.gold, {
    dir: 'x',
    line: P.gold,
    st: 0,
    a: 0.92 * mVis,
    glow: 6,
    main: true,
  });

  // Width 2/||w|| bar (expands!)
  safeText(g, `2/‖w‖ = ${streetWidth.toFixed(2)}`, bx, 712, 22, 'number', {color: P.green, align: 'left', a: mVis});
  g.rect([bx + barOff, 706, bw - barOff, 18], P.axis, 1.4, 0.7 * mVis, true);
  g.gradRect([bx + barOff + 2, 708, (bw - barOff - 4) * clamp(streetWidth / 2.65), 14], P.cyan, P.green, {
    dir: 'x',
    line: P.green,
    st: 0,
    a: 0.94 * mVis,
    glow: 10,
    main: true,
  });

  // Center divider
  g.line([965, 115, 965, 755], P.axis, 1.4, 0.42 * intro, false, true);

  // === RIGHT SIDE (cx = 1435, cy = 470): Live 3D Margin Street Linked to 1/||w|| ===
  const orbit = (b.frame / 1887) * 0.36;
  const cam = makeCam3D({
    yaw: -0.76 + orbit,
    pitch: 0.33,
    dist: 9.6,
    cx: 1435,
    cy: 470,
    scale: 1000,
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

  // Street half-width = 1 / ||w|| mapped cleanly into 3D coordinates!
  const halfW = clamp(0.98 / wNormLive) * 1.12; // 0.66 -> 1.12 smoothly!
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

  // Guardrail borders & fanned-out top equations: w^T x + b = +1, 0, -1 (zero graze!)
  const railSpecs: readonly {xOff: number; col: string; latex: string; dx: number; dy: number}[] = [
    {xOff: -halfW, col: P.coral, latex: `w^T x + b = -1`, dx: -116, dy: -44},
    {xOff: 0, col: P.gold, latex: `w^T x + b = 0`, dx: 0, dy: -74},
    {xOff: halfW, col: P.cyan, latex: `w^T x + b = +1`, dx: 112, dy: -40},
  ];
  for (const {xOff, col, latex, dx, dy} of railSpecs) {
    const fn = planeX(xOff);
    const hu = xOff === 0 ? 1.45 : 1.38;
    const hv = xOff === 0 ? 1.24 : 1.18;
    drawCurve3D(g, cam, [fn(-hu, -hv), fn(hu, -hv), fn(hu, hv), fn(-hu, hv), fn(-hu, -hv)], col, {
      st: xOff === 0 ? 2.4 : 1.9,
      a: 0.88 * intro,
      glow: xOff === 0 ? 8 : 5,
    });
    const topP = cam.project([xOff, 0, hv]);
    if (topP.visible) {
      const lxR = topP.x + dx;
      const lyR = topP.y + dy;
      g.line([topP.x, topP.y - 4, lxR, lyR + 18], col, 1.4, 0.55 * mix(0.45, 0.96, pinW) * intro, false, false, true);
      g.tex(`\\textcolor{${col}}{${latex}}`, lxR, lyR, 21, 'formula', {
        a: mix(0.45, 0.96, pinW) * intro,
        write: 1,
      });
    }
  }

  // Shrinking normal vector w sticking out of center hyperplane
  drawArrow3D(g, cam, [0, -0.55, 0.2], [0.75 * wNormLive, -0.55, 0.2], P.gold, {
    st: 4.0,
    a: 0.95 * intro,
    glow: 12,
  });
  const wTipP = cam.project([0.75 * wNormLive + 0.18, -0.55, 0.35]);
  if (wTipP.visible) {
    g.tex(`\\textcolor{${P.gold}}{w}`, wTipP.x, wTipP.y, 28, 'formula', {a: 0.95 * intro, write: 1});
  }

  // Double-headed glowing green caliper spanning full width 2 / ||w|| at bottom
  const cL = cam.project([-halfW, 0, -1.36]);
  const cR = cam.project([halfW, 0, -1.36]);
  if (cL.visible && cR.visible) {
    g.line([cL.x, cL.y, cR.x, cR.y], P.green, 3.2, 0.96 * intro, true, true, false, 10);
    g.line([cR.x, cR.y, cL.x, cL.y], P.green, 3.2, 0.96 * intro, true, false, false, 10);
    g.tex(`\\textcolor{${P.green}}{\\frac{2}{\\|w\\|}}`, (cL.x + cR.x) * 0.5, Math.max(cL.y, cR.y) + 38, 30, 'formula', {
      a: 0.96 * intro,
      write: 1,
      glow: 10,
    });
  }

  bilingualAnchor(g, 'Fix Functional Margin = 1', '钉死函数间隔', 440, 836, pinW * intro, {enColor: P.gold, size: 22});
  bilingualAnchor(g, 'Street Width 2 / ‖w‖', '街道全宽', 960, 836, widthW * intro, {enColor: P.green, size: 22});
  bilingualAnchor(g, 'Smaller ‖w‖, Wider Margin', '缩范数扩间隔', 1480, 836, on(b, 'street', 48) * intro, {enColor: P.cyan, size: 22});
}

// ---------------------------------------------------------------------------
// A4S09 (#39): l06_39_convex_qp_formulation (1945f)
// Core 3D Stage #3b: Standard Convex QP min (1/2)||w||^2 s.t. y^(i)(w^T x^(i)+b) >= 1,
// paired with luminous 3D Convex Paraboloid Bowl sliced by linear half-space walls & rolling golden ball!
// ---------------------------------------------------------------------------
function s39ConvexQPFormulation(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.45);

  const s1W = on(b, 'step1', 42); // 198..240
  const s2W = on(b, 'step2', 42); // 360..402
  const s3W = on(b, 'step3', 42); // 582..624
  const qpW = on(b, 'qp', 48); // 870..918
  const conW = on(b, 'constr', 42); // 1116..1158
  const bowlT = on(b, 'bowl', 56); // 1362..1418
  const wallsT = on(b, 'walls', 56); // 1500..1556
  const optT = on(b, 'opt', 68); // 1788..1856

  // === LEFT SIDE (x = 75..925): Equivalence Chain + Canonical Primal Convex QP ===
  const lx = 490;

  // Top Equivalence Chain (smooth phase-exclusive upgrades, zero hard cut!)
  const [e1Out, e2In] = phaseSwap(s2W);
  const [e2Out, e3In] = phaseSwap(s3W);
  const a1 = s1W * e1Out * intro;
  const a2 = e2In * e2Out * intro;
  const a3 = e3In * intro;
  if (a1 > 0.01) {
    g.tex(`\\max\\; \\frac{1}{\\|w\\|}`, lx, 162, 34, 'formula', {color: P.lightCyan, a: a1, write: s1W});
  }
  if (a2 > 0.01) {
    g.tex(`\\max\\; \\frac{1}{\\|w\\|} \\;\\Longleftrightarrow\\; \\min\\; \\|w\\|`, lx, 162, 33, 'formula', {
      color: P.lightCyan,
      a: a2,
      write: 1,
    });
  }
  if (a3 > 0.01) {
    g.tex(`\\max\\; \\frac{1}{\\|w\\|} \\;\\Longleftrightarrow\\; \\min\\; \\|w\\| \\;\\Longleftrightarrow\\; \\textcolor{${P.green}}{\\min\\; \\frac{1}{2}\\|w\\|^2}`, lx, 162, 30, 'formula', {
      color: P.gloss,
      a: a3,
      write: 1,
      glow: 6,
    });
  }

  // Canonical SVM Primal Convex QP Hero Block
  if (qpW > 0.01) {
    safeText(g, 'Primal Convex Quadratic Program · 标准凸二次规划', lx, 252, 23, 'gloss', {
      color: P.gold,
      a: qpW * intro,
    });
    drawFramedTex(g, {
      latex: `\\min_{w,\\, b}\\; \\textcolor{${P.green}}{\\frac{1}{2}\\|w\\|^2}`,
      x: lx,
      y: 348,
      size: 52,
      a: qpW * intro,
      write: qpW,
      glow: 10,
      frameColor: P.green,
      frameA: 0.82 * qpW * intro,
      padX: 28,
      padY: 16,
      st: 2.3,
      frameGlow: 10,
      main: true,
    });
  }

  if (conW > 0.01) {
    g.tex(`\\text{s.t.}\\quad \\textcolor{${P.cyan}}{y^{(i)}(w^T x^{(i)} + b) \\ge 1}, \\quad i = 1, \\dots, m`, lx, 482, 32, 'formula', {
      a: conW * intro,
      write: conW,
    });
  }

  // Three clean borderless convex QP guarantees at bottom-left
  const propsVis = on(b, 'walls', 46) * intro;
  if (propsVis > 0.01) {
    drawCheckmark(g, 196, 586, 13, P.green, propsVis);
    safeText(g, 'Smooth Convex Quadratic · 光滑严格凸二次目标', 230, 582, 22, 'anchor', {
      color: P.white,
      align: 'left',
      a: propsVis,
    });

    drawCheckmark(g, 196, 646, 13, P.cyan, propsVis);
    safeText(g, 'Linear Half-Space Constraints · 凸线性可行域', 230, 642, 22, 'anchor', {
      color: P.white,
      align: 'left',
      a: propsVis,
    });
  }
  if (optT > 0.01) {
    drawCheckmark(g, 196, 706, 13, P.gold, optT * intro);
    safeText(g, 'Unique Global Optimum · 唯一全局最优解', 230, 702, 22, 'anchor', {
      color: P.gold,
      align: 'left',
      a: optT * intro,
      weight: 700,
    });
  }

  // Center divider
  g.line([965, 115, 965, 755], P.axis, 1.4, 0.42 * intro, false, true);

  // === RIGHT SIDE (cx = 1435, cy = 485): 3D CONVEX PARABOLOID BOWL + LINEAR WALLS + GOLDEN BALL ===
  const orbit = (b.frame / 1945) * 0.48;
  const cam = makeCam3D({
    yaw: -0.68 + orbit,
    pitch: 0.4,
    dist: 9.2,
    cx: 1435,
    cy: 495,
    scale: 1020,
    target: [0, 0, 0.85],
  });

  // Gentle presence before `bowl` cue so stableFrame 1180 already has rich 3D visual balance
  const bowlVis = mix(0.36, 1.0, bowlT) * intro;
  const {optScreen} = drawConvexQPStage3D(g, cam, {
    bowlA: bowlVis,
    wallsA: wallsT,
    ballT: optT,
    showAxes: true,
    showContours: true,
  });

  // Top 3D surface label
  g.tex(`f(w) = \\textcolor{${P.green}}{\\frac{1}{2}\\|w\\|^2}`, 1435, 138, 30, 'formula', {
    a: 0.94 * bowlVis,
    write: 1,
    glow: 8,
  });

  if (optT > 0.72 && optScreen) {
    const lblA = ease((optT - 0.72) / 0.28) * intro;
    g.tex(`\\textcolor{${P.gold}}{w^*}`, optScreen[0] + 40, optScreen[1] + 10, 32, 'formula', {
      a: lblA,
      write: 1,
      glow: 10,
    });
  }

  bilingualAnchor(g, 'Convex QP', '凸二次规划', 440, 836, qpW * intro, {enColor: P.green, size: 22});
  bilingualAnchor(g, 'Paraboloid Bowl', '光滑二次碗', 960, 836, bowlT * intro, {enColor: P.cyan, size: 22});
  bilingualAnchor(g, 'Unique Global Optimum', '唯一全局最优', 1480, 836, optT * intro, {enColor: P.gold, size: 22});
}

// ---------------------------------------------------------------------------
// A4S10 (#40): l06_40_why_we_still_need_duality (1860f)
// Visual bridge to Act 5: Compact 3D Primal QP Bowl on the left -> sweeping purple-gold
// Lagrange Duality arc -> TWO future gateways: (1) Inner Products & Kernels (R^100,000 -> R^inf),
// (2) Dedicated ultra-fast SMO algorithm!
// ---------------------------------------------------------------------------
function s40WhyWeStillNeedDuality(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.45);

  const qpW = on(b, 'qpDone', 42); // 90..132
  const detT = on(b, 'detour', 50); // 696..746
  const flipT = on(b, 'flip', 52); // 894..946
  const b1T = on(b, 'benefit1', 48); // 1164..1212
  const kerT = on(b, 'kernels', 48); // 1410..1458
  const b2T = on(b, 'benefit2', 48); // 1620..1668

  // === LEFT: Compact 3D Primal Convex QP Bowl (Direct visual continuity from Scene 39!) ===
  const orbit = (b.frame / 1860) * 0.42;
  const cam = makeCam3D({
    yaw: -0.62 + orbit,
    pitch: 0.38,
    dist: 10.6,
    cx: 385,
    cy: 470,
    scale: 940,
    target: [0, 0, 0.85],
  });

  drawConvexQPStage3D(g, cam, {
    bowlA: 0.92 * intro,
    wallsA: 0.92 * intro,
    ballT: 1,
    showAxes: true,
    showContours: true,
    compact: true,
  });

  safeText(g, 'Primal QP · 凸二次规划原问题', 385, 142, 24, 'anchor', {
    color: P.green,
    a: mix(0.4, 1, qpW) * intro,
    weight: 700,
  });
  g.tex(`\\min_{w,b}\\; \\textcolor{${P.green}}{\\frac{1}{2}\\|w\\|^2}`, 385, 720, 34, 'formula', {
    a: qpW * intro,
    write: qpW,
    glow: 8,
  });

  // === CENTER: Sweeping Purple-Gold Lagrange Duality Inversion Arcs ===
  const arcT = clamp(detT * 0.55 + flipT * 0.45);
  if (arcT > 0.01) {
    // Upper luminous duality arc vaulting to Gateway 1 (Kernels)
    g.bezier([655, 430], [820, 290], [935, 255], [1075, 278], P.purple, {
      st: 4.0,
      a: 0.94 * intro,
      t: arcT,
      arrow: true,
      glow: 14,
      main: true,
    });
    // Lower luminous duality arc vaulting to Gateway 2 (SMO)
    g.bezier([655, 485], [820, 610], [935, 635], [1075, 612], P.gold, {
      st: 4.0,
      a: 0.94 * intro,
      t: arcT,
      arrow: true,
      glow: 14,
      main: true,
    });

    // Center pivot beacon with generous hollow frame (zero ring graze!)
    drawFramedTex(g, {
      latex: `\\textcolor{${P.purple}}{\\mathcal{L}(w, b, \\alpha)}`,
      x: 855,
      y: 456,
      size: 29,
      a: flipT * intro,
      write: flipT,
      glow: 10,
      frameColor: P.purple,
      frameA: 0.72 * arcT * intro,
      padX: 18,
      padY: 12,
      st: 2.0,
      frameGlow: 10,
    });
    safeText(g, 'Lagrange Duality', 855, 392, 22, 'anchor', {
      color: P.gold,
      a: detT * intro,
      weight: 700,
    });
    safeText(g, '拉格朗日对偶翻转', 855, 524, 21, 'gloss', {
      color: P.gloss,
      a: detT * intro,
    });
  }

  // === RIGHT UPPER GATEWAY (x = 1110..1855, y = 135..430): Inner Products & Kernels ===
  const g1Vis = mix(0.2, 1.0, b1T) * intro;
  g.gradRect([1115, 148, 7, 260], P.purple, P.cyan, {
    dir: 'y',
    line: P.purple,
    st: 0,
    a: 0.94 * g1Vis,
    glow: 10,
    main: true,
  });

  safeText(g, '1. Inner Products & Kernels · 内积与核技巧', 1148, 174, 25, 'anchor', {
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
      g.tex(ipEq, 1485, 254, 36, 'formula', {a: b1T * ipOut * intro, write: b1T, glow: 8});
    }
    if (kerIn > 0.01) {
      g.tex(kerEq, 1485, 254, 34, 'formula', {a: kerIn * intro, write: 1, glow: 10});
    }
  }

  if (kerT > 0.01) {
    g.tex(`\\mathbb{R}^{100{,}000} \\;\\longrightarrow\\; \\textcolor{${P.purple}}{\\mathbb{R}^{\\infty}}`, 1485, 348, 36, 'formula', {
      a: kerT * intro,
      write: kerT,
      glow: 10,
    });
    // Subtle glowing inner-product constellation dots
    const dots: readonly Point[] = [
      [1185, 345],
      [1245, 315],
      [1265, 378],
      [1725, 322],
      [1785, 362],
    ];
    for (let i = 0; i < 2; i++) {
      g.line([dots[i][0], dots[i][1], dots[i + 1][0], dots[i + 1][1]], P.purple, 1.8, 0.72 * kerT * intro, false, false, false, 6);
    }
    g.line([dots[3][0], dots[3][1], dots[4][0], dots[4][1]], P.cyan, 1.8, 0.72 * kerT * intro, false, false, false, 6);
    for (const [dx, dy] of dots) {
      drawGlowDot(g, dx, dy, 5.5, P.purple, {a: kerT * intro, glow: 10});
    }
  }

  // === RIGHT LOWER GATEWAY (x = 1110..1855, y = 470..755): Dedicated Fast SMO Algorithm ===
  const g2Vis = mix(0.2, 1.0, b2T) * intro;
  g.gradRect([1115, 488, 7, 240], P.gold, P.green, {
    dir: 'y',
    line: P.gold,
    st: 0,
    a: 0.94 * g2Vis,
    glow: 10,
    main: true,
  });

  safeText(g, '2. Dedicated SMO Algorithm · 专属高效求解器', 1148, 514, 25, 'anchor', {
    color: P.gold,
    align: 'left',
    a: g2Vis,
    weight: 700,
  });

  if (b2T > 0.01) {
    safeText(g, 'Sequential Minimal Optimization · 远快于通用 QP 软件', 1148, 560, 21, 'gloss', {
      color: P.gloss,
      align: 'left',
      a: 0.94 * b2T * intro,
    });

    // Clean sleek convergence speed comparison bars (Generic QP vs SMO)
    const sx = 1152;
    safeText(g, 'Generic QP', sx, 622, 20, 'gloss', {color: P.gloss, align: 'left', a: 0.85 * b2T * intro});
    g.gradRect([sx + 145, 614, 480 * b2T, 16], P.axis, P.coral, {
      dir: 'x',
      line: P.coral,
      st: 0,
      a: 0.72 * b2T * intro,
      main: false,
    });

    safeText(g, 'SMO Dual', sx, 682, 20, 'anchor', {color: P.green, align: 'left', a: b2T * intro, weight: 700});
    g.gradRect([sx + 145, 674, 155 * b2T, 18], P.gold, P.green, {
      dir: 'x',
      line: P.green,
      st: 0,
      a: 0.96 * b2T * intro,
      glow: 10,
      main: true,
    });
    g.tex(`\\textcolor{${P.green}}{\\alpha_i,\\, \\alpha_j}`, sx + 355, 682, 26, 'formula', {
      a: b2T * intro,
      write: b2T,
    });
  }

  bilingualAnchor(g, 'Beyond Generic QP', '不止于通用 QP', 440, 836, qpW * intro, {enColor: P.green, size: 22});
  bilingualAnchor(g, 'Unlocking Kernels', '通往核技巧', 960, 836, b1T * intro, {enColor: P.purple, size: 22});
  bilingualAnchor(g, 'Path to SMO', '高效求解算法', 1480, 836, b2T * intro, {enColor: P.gold, size: 22});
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
