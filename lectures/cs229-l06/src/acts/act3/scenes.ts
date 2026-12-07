// CS229-L06 Act 3 (Scenes 21-30): Margin Intuition, SVM Notation & Functional Margin Scaling Trap.
// True 3Blue1Brown v4 Pure-English Gold Standard (VISUAL_CONSTITUTION_v4.md):
// - ZERO on-screen Chinese characters, ZERO bottom banners, ZERO idle camera jitter (60f shimmer = 0).
// - Living 2D/3D geometry + unified color-synced g.tex() + ultra-sparse 1-3 word English labels.
// - Scene #23: Flagship 3D Stage #2 (3D SVM Hyperplane Margin Street via cinema3d.ts).
// - Scene #27: Museum-grade 300gsm Archival Cotton-Paper Plate #2 (PAPER_INK, watercolor, booktabs, fountain ink).
// - Scene #29: Question #2 (y <= 765, spotless clearance around (960, 843) golden 3.0s countdown arc).
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  cueFrame,
  drawAxes2D,
  drawBracket,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  S22_SAMPLES,
  S23_POINTS,
  S28_SAMPLES,
  S29_SAMPLES,
  clipLineToBox,
  drawCaliper,
  drawCheckmark,
  drawRightAngle,
  drawTexFrame,
  lineFoot2D,
  sigmoid,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Scene 21: Logistic Regression Confidence Intuition
// ---------------------------------------------------------------------------
function s21LogisticConfidence(g: Stage, b: Clock): void {
  const stageA = onAt(b, 0, 32);
  const sigT = on(b, 'sigmoid', 66);
  const thT = on(b, 'thresh', 42);
  const posIn = on(b, 'posSlide', 36);
  const posFarT = on(b, 'posFar', 110);
  const negIn = on(b, 'negSlide', 40);
  const negFarT = on(b, 'negSlide', 96);

  // Top unified formula: phaseSwap from sigmoid definition to confidence inequalities
  const [f1Out, f2In] = phaseSwap(on(b, 'posFar', 64, -24));
  const f1A = on(b, 'sigmoid', 42) * f1Out;
  if (f1A > 0.01) {
    g.tex(`h_\\theta(\\textcolor{${P.cyan}}{x}) = g(\\theta^T \\textcolor{${P.cyan}}{x}) = \\frac{1}{1 + e^{-\\theta^T \\textcolor{${P.cyan}}{x}}}`, 960, 106, 42, 'formula', {
      color: P.white,
      a: f1A,
      write: on(b, 'sigmoid', 54),
      glow: 6,
    });
  }
  if (f2In > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{y^{(i)} = 1} \\;\\Rightarrow\\; \\theta^T \\textcolor{${P.cyan}}{x^{(i)}} \\gg 0, \\qquad \\textcolor{${P.coral}}{y^{(i)} = 0} \\;\\Rightarrow\\; \\theta^T \\textcolor{${P.coral}}{x^{(i)}} \\ll 0`, 960, 106, 38, 'formula', {
      color: P.white,
      a: f2In,
      write: on(b, 'posFar', 54, 18),
      glow: 6,
    });
  }

  // Expansive coordinate plot stage: z in [-6, 6], g(z) in [0, 1]
  const ax = createAxes2D({
    x0: 215,
    y0: 774,
    x1: 1685,
    y1: 238,
    xRange: [-6, 6],
    yRange: [0, 1.05],
  });

  // Subtle shaded high-confidence wings
  if (posFarT > 0.02) {
    const polyPts: Point[] = [];
    for (let i = 0; i <= 24; i++) {
      const zv = mix(2.2, 6.0, i / 24);
      polyPts.push([ax.px(zv), ax.py(sigmoid(zv))]);
    }
    polyPts.push([ax.px(6.0), ax.py(0)]);
    polyPts.push([ax.px(2.2), ax.py(0)]);
    g.poly(polyPts, {fill: P.cyan, fillAlpha: 0.14 * posFarT, a: posFarT, main: false});
  }
  if (negFarT > 0.02) {
    const polyPts: Point[] = [];
    for (let i = 0; i <= 24; i++) {
      const zv = mix(-6.0, -2.2, i / 24);
      polyPts.push([ax.px(zv), ax.py(sigmoid(zv))]);
    }
    polyPts.push([ax.px(-2.2), ax.py(0)]);
    polyPts.push([ax.px(-6.0), ax.py(0)]);
    g.poly(polyPts, {fill: P.coral, fillAlpha: 0.14 * negFarT, a: negFarT, main: false});
  }

  drawAxes2D(g, ax, {
    a: stageA,
    xTicks: [-6, -4, -2, 0, 2, 4, 6],
    yTicks: [0, 0.5, 1.0],
    yFmt: (v) => v.toFixed(1),
    gridAlpha: 0.14,
  });

  // Axis mathematical labels
  g.tex(`\\theta^T x`, ax.x1 + 66, ax.y0, 28, 'formula', {color: P.gloss, a: stageA});
  g.tex(`g(\\theta^T x)`, ax.x0, ax.y1 - 44, 28, 'formula', {color: P.green, a: stageA});

  // Horizontal asymptote y = 1.0
  g.line(
    [ax.x0, ax.py(1.0), ax.x1, ax.py(1.0)],
    P.axis,
    1.6,
    stageA * 0.55,
    false,
    false,
    true,
  );

  // Threshold crosshairs at (0, 0.5)
  if (thT > 0.01) {
    const sx0 = ax.px(0);
    const sy05 = ax.py(0.5);
    g.line([sx0, ax.y0, sx0, ax.y1], P.gold, 2.0, thT * 0.72, false, false, true, 6);
    g.line([ax.x0, sy05, sx0, sy05], P.gold, 2.0, thT * 0.72, false, false, true, 6);
    drawGlowDot(g, sx0, sy05, 8.5, P.gold, {a: thT, glow: 12});
    g.tex(`(0,\\; 0.5)`, sx0 + 82, sy05 + 28, 26, 'formula', {color: P.gold, a: thT});
  }

  // Luminous green sigmoid curve
  drawCurve2D(g, ax, sigmoid, {
    steps: 120,
    color: P.green,
    st: 4.2,
    a: stageA,
    t: Math.max(0.01, sigT),
    glow: 12,
    main: true,
  });

  // Positive sample gliding from hesitant z = 0.55 to confident z = 4.65
  if (posIn > 0.01) {
    const zPos = mix(0.55, 4.65, posFarT);
    const pPos = sigmoid(zPos);
    const sx = ax.px(zPos);
    const sy = ax.py(pPos);
    drawProbe2D(g, ax, zPos, pPos, {a: posIn, vProgress: posIn, hProgress: 0, color: P.cyan, glow: 10});
    drawGlowDot(g, sx, sy, mix(9, 12.5, posFarT), P.cyan, {a: posIn, glow: 16, main: true});
    drawRing(g, sx, sy, mix(15, 22, posFarT), P.cyan, {st: 2.2, a: posIn * (0.4 + 0.5 * posFarT), glow: 10});
    const labelX = mix(sx + 92, sx - 20, posFarT);
    const labelY = sy - 46;
    g.tex(`p = ${pPos.toFixed(2)}`, labelX, labelY, 27, 'formula', {
      color: P.cyan,
      a: posIn,
      glow: 6,
    });
    if (posFarT > 0.15) {
      const arrowA = ease((posFarT - 0.15) / 0.55);
      g.line([ax.px(1.2), ax.y0 - 38, ax.px(4.5), ax.y0 - 38], P.cyan, 2.8, arrowA, true, false, false, 8);
      g.tex(`\\theta^T x^{(i)} \\gg 0`, ax.px(3.9), ax.y0 - 76, 28, 'formula', {
        color: P.cyan,
        a: arrowA,
      });
    }
  }

  // Negative sample gliding from z = -0.55 to z = -4.65
  if (negIn > 0.01) {
    const zNeg = mix(-0.55, -4.65, negFarT);
    const pNeg = sigmoid(zNeg);
    const sx = ax.px(zNeg);
    const sy = ax.py(pNeg);
    drawProbe2D(g, ax, zNeg, pNeg, {a: negIn, vProgress: negIn, hProgress: 0, color: P.coral, glow: 10});
    drawGlowDot(g, sx, sy, mix(9, 12.5, negFarT), P.coral, {a: negIn, glow: 16, main: true});
    drawRing(g, sx, sy, mix(15, 22, negFarT), P.coral, {st: 2.2, a: negIn * (0.4 + 0.5 * negFarT), glow: 10});
    g.tex(`p = ${pNeg.toFixed(2)}`, sx + 22, sy - 48, 27, 'formula', {
      color: P.coral,
      a: negIn,
      glow: 6,
    });
    if (negFarT > 0.15) {
      const arrowA = ease((negFarT - 0.15) / 0.55);
      g.line([ax.px(-1.2), ax.py(0.84), ax.px(-4.5), ax.py(0.84)], P.coral, 2.8, arrowA, true, false, false, 8);
      g.tex(`\\theta^T x^{(i)} \\ll 0`, ax.px(-3.5), ax.py(0.92), 28, 'formula', {
        color: P.coral,
        a: arrowA,
      });
    }
  }
}

// ---------------------------------------------------------------------------
// Scene 22: Green Wide Margin vs Red Fragile Boundary (Points A, B, C)
// ---------------------------------------------------------------------------
function s22GreenVsRedBoundary(g: Stage, b: Clock): void {
  const stageA = onAt(b, 0, 30);
  const ptsT = on(b, 'points', 48);
  const linesT = on(b, 'bothLines', 56);
  const abcT = on(b, 'pointsABC', 48);
  const wobbleIn = on(b, 'wobbleC', 32);
  const wobbleOut = 1 - on(b, 'greenMargin', 42);
  const wobbleEnv = wobbleIn * wobbleOut;
  const greenT = on(b, 'greenMargin', 64);

  const ax = createAxes2D({
    x0: 135,
    y0: 805,
    x1: 1215,
    y1: 125,
    xRange: [0, 10],
    yRange: [0, 10],
  });

  // Green boundary: -x + y + 1.25 = 0  =>  y = x - 1.25
  const aG = -1;
  const bG = 1;
  const cG = 1.25;
  const halfMarginC = 1.18;

  if (greenT > 0.01) {
    const hiSeg = clipLineToBox(aG, bG, cG - halfMarginC, 0.2, 9.8, 0.2, 9.8);
    const loSeg = clipLineToBox(aG, bG, cG + halfMarginC, 0.2, 9.8, 0.2, 9.8);
    if (hiSeg && loSeg) {
      const polyPts: Point[] = [
        [ax.px(hiSeg[0][0]), ax.py(hiSeg[0][1])],
        [ax.px(hiSeg[1][0]), ax.py(hiSeg[1][1])],
        [ax.px(loSeg[1][0]), ax.py(loSeg[1][1])],
        [ax.px(loSeg[0][0]), ax.py(loSeg[0][1])],
      ];
      g.poly(polyPts, {fill: P.green, fillAlpha: 0.14 * greenT, a: greenT, main: false});
      g.line(
        [ax.px(hiSeg[0][0]), ax.py(hiSeg[0][1]), ax.px(hiSeg[1][0]), ax.py(hiSeg[1][1])],
        P.green,
        1.8,
        greenT * 0.72,
        false,
        false,
        true,
      );
      g.line(
        [ax.px(loSeg[0][0]), ax.py(loSeg[0][1]), ax.px(loSeg[1][0]), ax.py(loSeg[1][1])],
        P.green,
        1.8,
        greenT * 0.72,
        false,
        false,
        true,
      );
    }
  }

  drawAxes2D(g, ax, {
    a: stageA,
    xTicks: [2, 4, 6, 8],
    yTicks: [2, 4, 6, 8],
    gridAlpha: 0.12,
  });
  g.tex(`x_1`, ax.x1 + 42, ax.y0, 28, 'formula', {color: P.gloss, a: stageA});
  g.tex(`x_2`, ax.x0, ax.y1 - 38, 28, 'formula', {color: P.gloss, a: stageA});

  // Fragile Red Line grazing C=(5.15, 5.10); wobbles cleanly during wobbleC and settles to 0 at greenMargin
  const wobOrigin = cueFrame(b, 'wobbleC');
  const wobPhase = Math.sin(((b.frame - wobOrigin) / 60) * Math.PI * 1.9) * wobbleEnv;
  const slopeR = 0.62 + 0.08 * wobPhase;
  const pivotX = 5.25;
  const pivotY = 4.92 + 0.34 * wobPhase;
  const aR = -slopeR;
  const bR = 1;
  const cR = slopeR * pivotX - pivotY;
  const redFade = linesT * mix(1.0, 0.30, greenT);

  if (redFade > 0.01) {
    const rSeg = clipLineToBox(aR, bR, cR, 0.2, 9.8, 0.2, 9.8);
    if (rSeg) {
      const p0: Point = [ax.px(rSeg[0][0]), ax.py(rSeg[0][1])];
      const p1: Point = [ax.px(rSeg[1][0]), ax.py(rSeg[1][1])];
      const tEnd = ease(clamp(linesT * 1.35));
      g.line(
        [p0[0], p0[1], mix(p0[0], p1[0], tEnd), mix(p0[1], p1[1], tEnd)],
        P.coral,
        3.6,
        redFade,
        false,
        true,
        false,
        mix(8, 14, wobbleEnv),
      );
    }
  }

  // Wide Green Line
  if (linesT > 0.01) {
    const gSeg = clipLineToBox(aG, bG, cG, 0.2, 9.8, 0.2, 9.8);
    if (gSeg) {
      const p0: Point = [ax.px(gSeg[0][0]), ax.py(gSeg[0][1])];
      const p1: Point = [ax.px(gSeg[1][0]), ax.py(gSeg[1][1])];
      const tEnd = ease(clamp((linesT - 0.15) / 0.85));
      if (tEnd > 0.01) {
        g.line(
          [p0[0], p0[1], mix(p0[0], p1[0], tEnd), mix(p0[1], p1[1], tEnd)],
          P.green,
          mix(3.4, 4.6, greenT),
          linesT,
          false,
          true,
          false,
          mix(8, 16, greenT),
        );
      }
    }
  }

  // Perpendicular distance lines for A, B, C to green boundary
  const ptA = S22_SAMPLES.find((s) => s.tag === 'A')!;
  const ptB = S22_SAMPLES.find((s) => s.tag === 'B')!;
  const ptC = S22_SAMPLES.find((s) => s.tag === 'C')!;

  if (greenT > 0.01) {
    for (const pt of [ptA, ptB, ptC]) {
      const foot = lineFoot2D(pt.x, pt.y, aG, bG, cG);
      const sx = ax.px(pt.x);
      const sy = ax.py(pt.y);
      const fx = ax.px(foot.fx);
      const fy = ax.py(foot.fy);
      g.line([sx, sy, mix(sx, fx, greenT), mix(sy, fy, greenT)], P.gold, 2.2, greenT * 0.88, false, false, true, 6);
      g.dot(fx, fy, 4.5, P.gold, greenT, false, 6);
    }
  }

  // Scatter points
  S22_SAMPLES.forEach((s, i) => {
    const pa = ease(clamp((ptsT * 1.5 - i * 0.05) / 0.45));
    if (pa <= 0.01) return;
    const sx = ax.px(s.x);
    const sy = ax.py(s.y);
    if (s.cls === 1) {
      const cWarn = s.tag === 'C' ? wobbleEnv * Math.max(0, wobPhase) : 0;
      const [aCy, aCo] = crossfade(cWarn);
      drawCross(g, sx, sy, s.tag ? 12.5 : 10, P.cyan, {st: s.tag ? 3.8 : 3.0, a: pa * aCy, glow: 8, main: true});
      if (aCo > 0.01) {
        drawCross(g, sx, sy, 12.5, P.coral, {st: 3.8, a: pa * aCo, glow: 14, main: false});
        drawRing(g, sx, sy, 23, P.coral, {st: 2.6, a: pa * aCo, glow: 14});
      }
    } else {
      drawRing(g, sx, sy, 10.5, P.coral, {st: 3.2, a: pa, glow: 8, main: true});
    }
    if (s.tag && abcT > 0.01) {
      drawRing(g, sx, sy, 22, P.gold, {st: 2.0, a: abcT * 0.78, glow: 8});
      g.tex(s.tag, sx - 30, sy - 26, 32, 'formula', {color: P.gold, a: abcT, glow: 6});
    }
  });

  // Right-side ultra-clean geometric comparison (zero cards, zero prose, pure English 1-3 word labels)
  const rx = 1315;
  const rw = 490;
  const infoA = on(b, 'bothLines', 40, 20);
  if (infoA > 0.01) {
    g.line([rx, 175, rx + 42, 175], P.coral, 4.0, infoA, false, false, false, 8);
    safeText(g, 'Narrow Red Line', rx + 58, 175, 25, 'anchor', {
      color: P.coral,
      a: infoA,
      align: 'left',
    });

    g.line([rx, 236, rx + 42, 236], P.green, 4.4, infoA, false, false, false, 10);
    safeText(g, 'Wide Green Gap', rx + 58, 236, 25, 'anchor', {
      color: P.green,
      a: infoA,
      align: 'left',
    });

    g.line([rx, 286, rx + rw, 286], P.axis, 1.4, infoA * 0.55, false, false);
  }

  // Distance bars for A, B, C transitioning smoothly from red-line to green-line distance
  if (abcT > 0.01) {
    const rows: readonly {tag: 'A' | 'B' | 'C'; dRed: number; dGreen: number; desc: string}[] = [
      {tag: 'A', dRed: 4.55, dGreen: 5.34, desc: 'Far'},
      {tag: 'B', dRed: 1.65, dGreen: 2.33, desc: 'Middle'},
      {tag: 'C', dRed: 0.21, dGreen: 0.85, desc: 'Near Edge'},
    ];

    rows.forEach((r, idx) => {
      const yRow = 380 + idx * 124;
      const dVal = mix(r.dRed, r.dGreen, greenT);
      const maxD = 5.6;
      const barW = Math.max(12, (dVal / maxD) * 405);
      const [aWarn, aSafe] = crossfade(r.tag === 'C' ? greenT : 1);

      g.tex(r.tag, rx + 18, yRow, 34, 'formula', {color: P.gold, a: abcT, align: 'left'});
      g.line([rx + 64, yRow, rx + 64 + 405, yRow], P.axis, 2.0, abcT * 0.35, false, false);
      if (aSafe > 0.01) {
        g.gradRect([rx + 64, yRow - 12, barW, 24], P.cyan, P.green, {
          dir: 'x',
          line: P.green,
          st: 1.4,
          a: abcT * aSafe,
          glow: 8,
          main: true,
        });
      }
      if (aWarn > 0.01) {
        g.gradRect([rx + 64, yRow - 12, barW, 24], P.coral, P.orange, {
          dir: 'x',
          line: P.coral,
          st: 1.6,
          a: abcT * aWarn,
          glow: 10,
          main: true,
        });
      }
      safeText(g, r.desc, rx + 64, yRow + 34, 21, 'gloss', {
        color: P.gloss,
        a: abcT * 0.9,
        align: 'left',
      });
    });
  }

  if (greenT > 0.05) {
    safeText(g, 'Geometric Margin', rx + 245, 768, 26, 'anchor', {
      color: P.green,
      a: greenT,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 23: Flagship 3D Stage #2 — 3D SVM Separating Hyperplane & Margin Street
// ---------------------------------------------------------------------------
function s23Hyperplane3DStage(g: Stage, b: Clock): void {
  const stageA = onAt(b, 0, 32);
  const cloudsT = on(b, 'clouds', 54);
  const planeT = on(b, 'plane', 56);
  const pushT = on(b, 'pushOut', 84);
  const optT = on(b, 'optimize', 96);

  // Smooth cinematic 3D orbit settling cleanly by frame 2480 so the ending has 0 shimmer
  // Settles at yaw = -0.34 so all three parallel 3D planes show full translucent perspective depth
  const orbitT = ease(clamp(b.frame / 2480));
  const yaw = mix(-0.56, -0.34, orbitT) + 0.04 * Math.sin(orbitT * Math.PI);
  const pitch = mix(0.34, 0.25, onAt(b, 0, 140));
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 6.75,
    cx: 915,
    cy: 412,
    scale: 970,
    target: [0, 0, -0.05],
  });

  // Top floating hyperplane equation
  if (planeT > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{w^T x + b = 0}`, 960, 86, 44, 'formula', {
      color: P.gold,
      a: planeT,
      write: on(b, 'plane', 48),
      glow: 10,
    });
  }

  // 3D base grid & coordinate axes
  drawGrid3D(g, cam, {
    xRange: [-3.0, 3.0],
    yRange: [-1.8, 1.8],
    z: -1.05,
    stepX: 1.0,
    stepY: 0.6,
    color: P.blue,
    borderColor: P.cyan,
    a: stageA * 0.28,
    borderAlpha: stageA * 0.68,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [-3.0, 3.0],
    yRange: [-1.8, 1.8],
    zRange: [-1.05, 1.25],
    origin: [-3.0, -1.8, -1.05],
    ticks: 4,
    color: P.gloss,
    a: stageA * 0.78,
    main: true,
  });

  // Axis tips labels
  const axX = cam.project([3.24, -1.8, -1.05]);
  const axY = cam.project([-3.26, 2.08, -1.05]);
  const axZ = cam.project([-3.0, -1.8, 1.44]);
  if (axX.visible) g.tex(`x_1`, axX.x, axX.y, 25, 'formula', {color: P.gloss, a: stageA * 0.9});
  if (axY.visible) g.tex(`x_2`, axY.x, axY.y, 25, 'formula', {color: P.gloss, a: stageA * 0.9});
  if (axZ.visible) g.tex(`x_3`, axZ.x, axZ.y, 25, 'formula', {color: P.gloss, a: stageA * 0.9});

  // Hyperplane rotates from suboptimal tilt 0.25 rad to optimal 0.0 rad while expanding street to 0.92
  const tilt = mix(0.25, 0.0, optT);
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  const halfGap = mix(0, mix(0.50, 0.92, optT), pushT);

  const planeFn = (d: number) => (u: number, v: number): Vec3 => {
    return [d * ct - u * st, d * st + u * ct, v];
  };

  // Depth-split point clouds around the hyperplane
  const projPts = S23_POINTS.map((pt, idx) => ({
    ...pt,
    idx,
    pr: cam.project(pt.p),
  }));
  const centerDepth = cam.project([0, 0, 0]).depth;
  const backPts = projPts
    .filter((item) => item.pr.visible && item.pr.depth >= centerDepth)
    .sort((a, c) => c.pr.depth - a.pr.depth);
  const frontPts = projPts
    .filter((item) => item.pr.visible && item.pr.depth < centerDepth)
    .sort((a, c) => c.pr.depth - a.pr.depth);

  const drawCloudPts = (items: typeof projPts) => {
    for (const item of items) {
      const pa = ease(clamp((cloudsT * 1.4 - item.idx * 0.025) / 0.45));
      if (pa <= 0.01) continue;
      const r = clamp(1.3 - item.pr.depth / 12) * 10 + 3.5;
      const col = item.cls === 1 ? P.cyan : P.coral;
      if (item.cls === 1) {
        drawGlowDot(g, item.pr.x, item.pr.y, r, col, {a: pa, glow: 10, main: true});
      } else {
        drawGlowDot(g, item.pr.x, item.pr.y, r * 0.88, col, {
          a: pa,
          glow: 10,
          core: P.bg,
          coreRatio: 0.45,
          main: true,
        });
      }
      if (item.sv && optT > 0.35) {
        const svA = ease((optT - 0.35) / 0.55);
        drawRing(g, item.pr.x, item.pr.y, r + 9, P.gold, {st: 2.8, a: svA, glow: 14});
      }
    }
  };

  drawCloudPts(backPts);

  // Painter-sorted 3D surfaces: center golden separating hyperplane + two translucent margin walls
  if (planeT > 0.01) {
    const surfaces: Parameters<typeof drawSurfaces3D>[2][number][] = [
      {
        fn: planeFn(0),
        uRange: [-1.62, 1.62],
        vRange: [-1.18, 1.18],
        opts: {
          nu: 12,
          nv: 10,
          color: P.gold,
          wireColor: P.gold,
          wireSt: 0.9,
          a: 0.34 * planeT,
          shadeStrength: 0.35,
          main: true,
        },
      },
    ];
    if (pushT > 0.02) {
      surfaces.push(
        {
          fn: planeFn(halfGap),
          uRange: [-1.52, 1.52],
          vRange: [-1.10, 1.10],
          opts: {
            nu: 10,
            nv: 8,
            color: P.cyan,
            wireColor: P.lightCyan,
            wireSt: 0.7,
            a: 0.21 * pushT,
            shadeStrength: 0.3,
            main: true,
          },
        },
        {
          fn: planeFn(-halfGap),
          uRange: [-1.52, 1.52],
          vRange: [-1.10, 1.10],
          opts: {
            nu: 10,
            nv: 8,
            color: P.coral,
            wireColor: P.coral,
            wireSt: 0.7,
            a: 0.21 * pushT,
            shadeStrength: 0.3,
            main: true,
          },
        },
      );
    }
    drawSurfaces3D(g, cam, surfaces);

    const rim = (d: number, uM: number, vM: number): Vec3[] => {
      const f = planeFn(d);
      return [f(-uM, -vM), f(uM, -vM), f(uM, vM), f(-uM, vM), f(-uM, -vM)];
    };
    drawCurve3D(g, cam, rim(0, 1.62, 1.18), P.gold, {st: 2.6, a: planeT * 0.92, glow: 12, main: true});
    if (pushT > 0.02) {
      drawCurve3D(g, cam, rim(halfGap, 1.52, 1.10), P.cyan, {st: 1.8, a: pushT * 0.8, dashed: true, glow: 8});
      drawCurve3D(g, cam, rim(-halfGap, 1.52, 1.10), P.coral, {st: 1.8, a: pushT * 0.8, dashed: true, glow: 8});
    }
  }

  drawCloudPts(frontPts);

  // 3D margin width caliper spanning [-halfGap, +halfGap] at top front of corridor
  if (pushT > 0.15) {
    const calA = ease((pushT - 0.15) / 0.5);
    const pNeg = cam.project([-halfGap * ct, -halfGap * st, 1.26]);
    const pPos = cam.project([halfGap * ct, halfGap * st, 1.26]);
    if (pNeg.visible && pPos.visible) {
      drawCaliper(g, [pNeg.x, pNeg.y], [pPos.x, pPos.y], P.green, calA, {st: 3.0, tick: 11, glow: 12});
      const midX = (pNeg.x + pPos.x) * 0.5;
      const midY = (pNeg.y + pPos.y) * 0.5 - 32;
      g.tex(`2\\gamma`, midX, midY, 32, 'formula', {color: P.green, a: calA, glow: 8});
    }
  }

  // Right-side clean live margin-street gauge (pure English 2-word label)
  if (pushT > 0.05) {
    const indX = 1570;
    const indY = 215;
    const frac = halfGap / 0.92;
    safeText(g, 'Margin Street', indX + 125, indY - 28, 23, 'gloss', {color: P.gloss, a: pushT});
    g.rect([indX, indY, 250, 22], P.axis, 1.6, pushT * 0.7);
    g.gradRect([indX + 2, indY + 2, Math.max(8, 246 * frac), 18], P.gold, P.green, {
      dir: 'x',
      line: P.green,
      st: 1.0,
      a: pushT,
      glow: 10,
      main: false,
    });
    safeText(g, `${(halfGap * 2).toFixed(2)}`, indX + 125, indY + 50, 26, 'number', {
      color: P.green,
      a: pushT,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 24: SVM Label Upgrade {-1, +1} & Hard Sign Step Activation g(z)
// ---------------------------------------------------------------------------
function s24LabelSwitchAndStep(g: Stage, b: Clock): void {
  const stageA = onAt(b, 0, 30);
  const swT = on(b, 'labelSwitch', 64);
  const lfT = on(b, 'labelFormula', 48);
  const stepT = on(b, 'stepFunc', 80);
  const posT = on(b, 'posCase', 42);
  const negT = on(b, 'negCase', 42);
  const dirT = on(b, 'direct', 45);

  // Subtle central vertical hair divider between Left (Labels) and Right (Step Function)
  g.line([815, 130, 815, 810], P.axis, 1.4, stageA * 0.45, false, false, true);

  // --- LEFT ZONE: {0, 1} -> {-1, +1} Label Upgrade ---
  safeText(g, 'Logistic Labels', 425, 178, 23, 'gloss', {color: P.gloss, a: stageA * mix(1, 0.5, swT)});

  const oldY = 266;
  drawRing(g, 285, oldY, 46, P.axis, {st: 2.4, a: stageA * mix(0.92, 0.34, swT)});
  g.tex(`0`, 285, oldY, 40, 'formula', {color: P.gloss, a: stageA * mix(0.95, 0.36, swT)});

  drawRing(g, 565, oldY, 46, P.axis, {st: 2.4, a: stageA * mix(0.92, 0.34, swT)});
  g.tex(`1`, 565, oldY, 40, 'formula', {color: P.gloss, a: stageA * mix(0.95, 0.36, swT)});

  // Curved glowing transformation arrows downward
  if (swT > 0.01) {
    g.bezier([285, 326], [285, 398], [265, 412], [265, 474], P.coral, {
      st: 3.2,
      a: swT,
      t: swT,
      arrow: true,
      glow: 8,
      main: true,
    });
    g.bezier([565, 326], [565, 398], [585, 412], [585, 474], P.cyan, {
      st: 3.2,
      a: swT,
      t: swT,
      arrow: true,
      glow: 8,
      main: true,
    });

    // Symmetric {-1, +1} orbs balanced around golden 0 pivot
    const newY = 542;
    g.line([265 + 56, newY, 585 - 56, newY], P.gold, 2.2, swT * 0.65, false, false, true);
    g.dot(425, newY, 6, P.gold, swT, false, 8);
    g.tex(`0`, 425, newY + 36, 25, 'formula', {color: P.gold, a: swT * 0.88});

    drawRing(g, 265, newY, 52, P.coral, {st: 3.8, a: swT, glow: 14, main: true});
    g.tex(`-1`, 265, newY, 44, 'formula', {color: P.coral, a: swT, glow: 8});

    drawRing(g, 585, newY, 52, P.cyan, {st: 3.8, a: swT, glow: 14, main: true});
    g.tex(`+1`, 585, newY, 44, 'formula', {color: P.cyan, a: swT, glow: 8});
  }

  // Unified label formula
  if (lfT > 0.01) {
    const texY = `y \\in \\{\\textcolor{${P.coral}}{-1},\\; \\textcolor{${P.cyan}}{+1}\\}`;
    g.tex(texY, 425, 712, 46, 'formula', {
      color: P.white,
      a: lfT,
      write: on(b, 'labelFormula', 48),
      glow: 8,
    });
    drawTexFrame(g, texY, 425, 712, 46, P.gold, {a: lfT * 0.65, padX: 22, padY: 14, glow: 6});
  }

  // --- RIGHT ZONE: Sigmoid -> Hard Sign Step Function g(z) ---
  if (stepT > 0.05) {
    g.tex(
      `g(z) = \\begin{cases} \\textcolor{${P.cyan}}{+1} & \\text{if } z \\ge 0 \\\\ \\textcolor{${P.coral}}{-1} & \\text{if } z < 0 \\end{cases}`,
      1355,
      128,
      38,
      'formula',
      {color: P.white, a: ease((stepT - 0.05) / 0.55), write: on(b, 'stepFunc', 60, 24), glow: 6},
    );
  }

  const ax = createAxes2D({
    x0: 925,
    y0: 762,
    x1: 1775,
    y1: 278,
    xRange: [-5, 5],
    yRange: [-1.35, 1.35],
  });

  const zx = ax.px(0);
  const zy = ax.py(0);
  g.line([ax.x0, ax.py(1), ax.x1, ax.py(1)], P.axis, 1.2, stageA * 0.32, false, false, true);
  g.line([ax.x0, ax.py(-1), ax.x1, ax.py(-1)], P.axis, 1.2, stageA * 0.32, false, false, true);
  g.line([ax.x0, zy, ax.x1 + 18, zy], P.gloss, 2.4, stageA, true, true);
  g.tex(`z`, ax.x1 + 38, zy, 28, 'formula', {color: P.gloss, a: stageA});
  g.line([zx, ax.y0, zx, ax.y1 - 18], P.gloss, 2.4, stageA, true, true);
  g.tex(`g(z)`, zx, ax.y1 - 42, 28, 'formula', {color: P.white, a: stageA});
  g.line([zx - 7, ax.py(1), zx + 7, ax.py(1)], P.cyan, 2.2, stageA, false, false);
  g.tex(`+1`, zx - 36, ax.py(1), 25, 'formula', {color: P.cyan, a: stageA});
  g.line([zx - 7, ax.py(-1), zx + 7, ax.py(-1)], P.coral, 2.2, stageA, false, false);
  g.tex(`-1`, zx + 38, ax.py(-1), 25, 'formula', {color: P.coral, a: stageA});

  // Smooth morph from logistic sigmoid [0, 1] -> steep tanh [-1, 1] -> crisp hard step
  const sigFade = 1 - ease(clamp((stepT - 0.55) / 0.45));
  if (sigFade > 0.01) {
    const kSteep = mix(1.0, 9.0, stepT);
    const loVal = mix(0, -1, ease(clamp(stepT / 0.65)));
    drawCurve2D(g, ax, (z) => mix(loVal, 1, sigmoid(kSteep * z)), {
      steps: 110,
      color: P.green,
      st: 3.8,
      a: stageA * sigFade,
      glow: 10,
      main: true,
    });
  }

  // Hard step rays crossfading in smoothly
  const stepAlpha = ease(clamp((stepT - 0.45) / 0.55));
  if (stepAlpha > 0.01) {
    g.line([zx, ax.py(-1), zx, ax.py(1)], P.gold, 2.2, stepAlpha * 0.78, false, false, true, 6);

    const posGlow = mix(8, 18, posT);
    g.line([zx, ax.py(1), ax.x1, ax.py(1)], P.cyan, mix(3.8, 5.2, posT), stepAlpha, false, true, false, posGlow);
    drawGlowDot(g, zx, ax.py(1), 8.5, P.cyan, {a: stepAlpha, glow: 14});
    if (posT > 0.05) {
      g.tex(`z \\ge 0 \\Rightarrow +1`, ax.px(2.5), ax.py(1) - 40, 27, 'formula', {
        color: P.cyan,
        a: posT,
        glow: 6,
      });
    }

    const negGlow = mix(8, 18, negT);
    g.line([ax.x0, ax.py(-1), zx - 9, ax.py(-1)], P.coral, mix(3.8, 5.2, negT), stepAlpha, false, true, false, negGlow);
    drawRing(g, zx, ax.py(-1), 8.5, P.coral, {st: 3.2, a: stepAlpha, glow: 12});
    if (negT > 0.05) {
      g.tex(`z < 0 \\Rightarrow -1`, ax.px(-2.5), ax.py(-1) + 42, 27, 'formula', {
        color: P.coral,
        a: negT,
        glow: 6,
      });
    }
  }

  if (dirT > 0.05) {
    safeText(g, 'Direct Output', 1355, 816, 25, 'anchor', {
      color: P.gold,
      a: dirT,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 25: Decoupling Intercept b and Weight Vector w from theta
// ---------------------------------------------------------------------------
function s25SeparatingWAndB(g: Stage, b: Clock): void {
  const stageA = onAt(b, 0, 30);
  const oldT = on(b, 'oldVec', 48);
  const dropT = on(b, 'dropX0', 48);
  const extB = on(b, 'extractB', 64);
  const packW = on(b, 'packW', 68);
  const hypT = on(b, 'finalHyp', 60);

  // --- UPPER ROW: Old Parameter Vector theta & Augmented Feature Vector x ---
  const rowY = 166;
  const cellW = 112;
  const cellH = 68;
  const gap = 10;

  const thX0 = 165;
  drawBracket(g, thX0 - 16, rowY - 6, rowY + cellH + 6, 'left', {color: P.gloss, a: stageA * mix(1, 0.55, packW)});
  drawBracket(g, thX0 + 5 * (cellW + gap) + 6, rowY - 6, rowY + cellH + 6, 'right', {
    color: P.gloss,
    a: stageA * mix(1, 0.55, packW),
  });
  g.tex(`\\theta \\in \\mathbb{R}^{n+1}`, thX0 + 295, rowY - 46, 28, 'formula', {
    color: P.gloss,
    a: stageA * mix(1, 0.55, packW),
  });

  const thCells = [`\\theta_0`, `\\theta_1`, `\\theta_2`, `\\cdots`, `\\theta_n`];
  thCells.forEach((lbl, i) => {
    const cx = thX0 + i * (cellW + gap);
    const isZero = i === 0;
    const fill1 = isZero ? P.gold : P.blue;
    const fill2 = isZero ? P.orange : P.cyan;
    const ca = stageA * (isZero ? mix(0.95, 0.5, extB) : mix(0.92, 0.5, packW));
    g.gradRect([cx, rowY, cellW, cellH], fill1, fill2, {
      dir: 'y',
      line: isZero ? P.gold : P.lightCyan,
      st: 1.8,
      a: ca * 0.35,
      glow: isZero ? 8 : 4,
      main: true,
    });
    g.rect([cx, rowY, cellW, cellH], isZero ? P.gold : P.lightCyan, 1.8, ca, false);
    g.tex(lbl, cx + cellW * 0.5, rowY + cellH * 0.5, 30, 'formula', {
      color: isZero ? P.gold : P.white,
      a: ca,
    });
  });

  g.tex(`\\cdot`, 960, rowY + cellH * 0.5, 42, 'formula', {color: P.gloss, a: oldT * mix(1, 0.4, packW)});

  const xX0 = 1140;
  if (oldT > 0.01) {
    g.tex(`x \\in \\mathbb{R}^{n+1}`, xX0 + 295, rowY - 46, 28, 'formula', {
      color: P.gloss,
      a: oldT * mix(1, 0.55, packW),
    });
    drawBracket(g, xX0 - 16, rowY - 6, rowY + cellH + 6, 'left', {color: P.gloss, a: oldT * mix(1, 0.55, packW)});
    drawBracket(g, xX0 + 5 * (cellW + gap) + 6, rowY - 6, rowY + cellH + 6, 'right', {
      color: P.gloss,
      a: oldT * mix(1, 0.55, packW),
    });

    const xCells = [
      {latex: `x_0 = 1`},
      {latex: `x_1`},
      {latex: `x_2`},
      {latex: `\\cdots`},
      {latex: `x_n`},
    ];
    xCells.forEach((item, i) => {
      const cx = xX0 + i * (cellW + gap);
      const isZero = i === 0;
      const ca = oldT * (isZero ? mix(0.95, 0.18, dropT) : mix(0.92, 0.55, packW));
      g.rect([cx, rowY, cellW, cellH], isZero ? P.coral : P.cyan, 1.8, ca, true, isZero);
      g.tex(item.latex, cx + cellW * 0.5, rowY + cellH * 0.5, isZero ? 23 : 30, 'formula', {
        color: isZero ? P.coral : P.cyan,
        a: ca,
      });
      if (isZero && dropT > 0.02) {
        const sEnd = ease(clamp(dropT * 1.4));
        g.line(
          [cx + 10, rowY + cellH - 8, mix(cx + 10, cx + cellW - 10, sEnd), mix(rowY + cellH - 8, rowY + 8, sEnd)],
          P.coral,
          3.6,
          dropT * 0.92,
          false,
          false,
          false,
          8,
        );
      }
    });
  }

  // --- MIDDLE ROW: Non-Crossing Laminar ZoomRibbons extracting b (left), w (center), x (right) ---
  const midY = 508;
  const bCx = 310;
  const wCx = 875;
  const xCx = 1520;

  if (extB > 0.01) {
    g.zoomRibbon([thX0, thX0 + cellW, rowY + cellH + 10], [bCx - 120, bCx + 120, midY - 46], P.gold, {
      fill2: P.orange,
      line: P.gold,
      st: 2.2,
      a: extB,
      fillAlpha: 0.28,
      t: extB,
      glow: 10,
      main: true,
    });
    const bForm = `\\textcolor{${P.gold}}{b} = \\theta_0 \\in \\mathbb{R}`;
    g.tex(bForm, bCx, midY, 35, 'formula', {color: P.white, a: extB, glow: 8});
    drawTexFrame(g, bForm, bCx, midY, 35, P.gold, {a: extB * 0.78, padX: 22, padY: 14, glow: 8, main: true});
    safeText(g, 'Intercept', bCx, midY + 58, 22, 'gloss', {color: P.gold, a: extB * 0.9});
  }

  if (packW > 0.01) {
    const srcL = thX0 + cellW + gap;
    const srcR = thX0 + 5 * cellW + 4 * gap;
    g.zoomRibbon([srcL, srcR, rowY + cellH + 10], [wCx - 230, wCx + 230, midY - 46], P.blue, {
      fill2: P.gold,
      line: P.lightCyan,
      st: 2.0,
      a: packW,
      fillAlpha: 0.24,
      t: packW,
      glow: 8,
      main: true,
    });
    const wForm = {latex: `\\textcolor{${P.gold}}{w} = [\\theta_1,\\; \\dots,\\; \\theta_n]^T \\in \\mathbb{R}^n`};
    g.tex(wForm.latex, wCx, midY, 35, 'formula', {color: P.white, a: packW, glow: 6});
    drawTexFrame(g, wForm.latex, wCx, midY, 35, P.gold, {a: packW * 0.72, padX: 22, padY: 14, glow: 6, main: true});
    safeText(g, 'Weight Vector', wCx, midY + 58, 22, 'gloss', {color: P.gold, a: packW * 0.9});
  }

  if (packW > 0.01) {
    const xL = xX0 + cellW + gap;
    const xR = xX0 + 5 * cellW + 4 * gap;
    g.zoomRibbon([xL, xR, rowY + cellH + 10], [xCx - 195, xCx + 195, midY - 46], P.cyan, {
      fill2: P.lightCyan,
      line: P.cyan,
      st: 2.0,
      a: packW,
      fillAlpha: 0.22,
      t: packW,
      glow: 8,
      main: true,
    });
    const xForm = {latex: `\\textcolor{${P.cyan}}{x} = [x_1,\\; \\dots,\\; x_n]^T \\in \\mathbb{R}^n`};
    g.tex(xForm.latex, xCx, midY, 35, 'formula', {color: P.white, a: packW, glow: 6});
    drawTexFrame(g, xForm.latex, xCx, midY, 35, P.cyan, {a: packW * 0.72, padX: 22, padY: 14, glow: 6, main: true});
    safeText(g, 'Features', xCx, midY + 58, 22, 'gloss', {color: P.cyan, a: packW * 0.9});
  }

  // --- LOWER SPOTLIGHT: Standard SVM Hypothesis h_{w,b}(x) = g(w^T x + b) ---
  if (hypT > 0.01) {
    g.bezier([bCx, midY + 78], [bCx, 650], [720, 668], [805, 694], P.gold, {
      st: 2.4,
      a: hypT * 0.75,
      t: hypT,
      arrow: true,
      glow: 6,
    });
    g.bezier([wCx, midY + 78], [wCx, 646], [935, 666], [955, 694], P.gold, {
      st: 2.4,
      a: hypT * 0.75,
      t: hypT,
      arrow: true,
      glow: 6,
    });
    g.bezier([xCx, midY + 78], [xCx, 650], [1165, 668], [1100, 694], P.cyan, {
      st: 2.4,
      a: hypT * 0.75,
      t: hypT,
      arrow: true,
      glow: 6,
    });

    const hypForm = {latex: `h_{\\textcolor{${P.gold}}{w},\\,\\textcolor{${P.gold}}{b}}(\\textcolor{${P.cyan}}{x}) = g\\!\\left(\\textcolor{${P.gold}}{w}^T \\textcolor{${P.cyan}}{x} + \\textcolor{${P.gold}}{b}\\right)`};
    g.tex(hypForm.latex, 960, 760, 52, 'formula', {
      color: P.white,
      a: hypT,
      write: on(b, 'finalHyp', 56),
      glow: 10,
    });
    drawTexFrame(g, hypForm.latex, 960, 760, 52, P.gold, {
      a: hypT * 0.85,
      padX: 36,
      padY: 18,
      st: 2.4,
      glow: 12,
      main: true,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 26: Sign Multiplication Unifies Positive & Negative Confidence
// ---------------------------------------------------------------------------
function s26SignMultiplicationUnifies(g: Stage, b: Clock): void {
  const posT = on(b, 'posBranch', 48);
  const negT = on(b, 'negBranch', 48);
  const mulT = on(b, 'multiply', 72);
  const uniT = on(b, 'unify', 54);
  const corT = on(b, 'correct', 44);

  const leftCx = 485;
  const rightCx = 1435;
  const topY = 178;

  // --- TOP LEFT BRANCH: y^(i) = +1 => w^T x^(i) + b >> 0 ---
  if (posT > 0.01) {
    safeText(g, 'Positive Class', leftCx, topY - 62, 23, 'gloss', {color: P.cyan, a: posT});
    const posForm = {latex: `\\textcolor{${P.cyan}}{y^{(i)} = +1} \\;\\Longrightarrow\\; \\textcolor{${P.cyan}}{w^T x^{(i)} + b \\gg 0}`};
    g.tex(posForm.latex, leftCx, topY, 35, 'formula', {
      color: P.white,
      a: posT,
      write: on(b, 'posBranch', 48),
      glow: 8,
    });
    drawTexFrame(g, posForm.latex, leftCx, topY, 35, P.cyan, {a: posT * 0.72, padX: 24, padY: 16, main: true});
  }

  // --- TOP RIGHT BRANCH: y^(i) = -1 => w^T x^(i) + b << 0 ---
  if (negT > 0.01) {
    safeText(g, 'Negative Class', rightCx, topY - 62, 23, 'gloss', {color: P.coral, a: negT});
    const negForm = {latex: `\\textcolor{${P.coral}}{y^{(i)} = -1} \\;\\Longrightarrow\\; \\textcolor{${P.coral}}{w^T x^{(i)} + b \\ll 0}`};
    g.tex(negForm.latex, rightCx, topY, 35, 'formula', {
      color: P.white,
      a: negT,
      write: on(b, 'negBranch', 48),
      glow: 8,
    });
    drawTexFrame(g, negForm.latex, rightCx, topY, 35, P.coral, {a: negT * 0.72, padX: 24, padY: 16, main: true});
  }

  // --- CONVERGING ZOOM RIBBONS & SIGN SPARKS ---
  if (mulT > 0.01) {
    g.tex(`(\\textcolor{${P.cyan}}{+}) \\times (\\textcolor{${P.cyan}}{+}) = \\textcolor{${P.green}}{+}`, leftCx, 280, 34, 'formula', {
      color: P.white,
      a: mulT,
      glow: 8,
    });
    g.tex(`(\\textcolor{${P.coral}}{-}) \\times (\\textcolor{${P.coral}}{-}) = \\textcolor{${P.green}}{+}`, rightCx, 280, 34, 'formula', {
      color: P.white,
      a: mulT,
      glow: 8,
    });

    g.zoomRibbon([310, 660, 318], [740, 960, 514], P.cyan, {
      fill2: P.green,
      line: P.cyan,
      st: 2.2,
      a: mulT,
      fillAlpha: 0.28,
      t: mulT,
      glow: 10,
      main: true,
    });
    g.zoomRibbon([1260, 1610, 318], [960, 1180, 514], P.coral, {
      fill2: P.green,
      line: P.coral,
      st: 2.2,
      a: mulT,
      fillAlpha: 0.28,
      t: mulT,
      glow: 10,
      main: true,
    });

    const sparkA = ease(clamp((mulT - 0.55) / 0.45));
    if (sparkA > 0.01) {
      drawGlowDot(g, 960, 514, 11, P.green, {a: sparkA, glow: 20, main: true});
      drawRing(g, 960, 514, mix(14, 28, sparkA), P.gold, {st: 2.4, a: sparkA * 0.85, glow: 14});
    }
  }

  // --- UNIFIED PRODUCT FORMULA ---
  if (uniT > 0.01) {
    const uniForm = {latex: `\\textcolor{${P.gold}}{y^{(i)}\\!\\left(w^T x^{(i)} + b\\right)} \\gg \\textcolor{${P.green}}{0}`};
    g.tex(uniForm.latex, 960, 608, 58, 'formula', {
      color: P.white,
      a: uniT,
      write: on(b, 'unify', 54),
      glow: 12,
    });
    drawTexFrame(g, uniForm.latex, 960, 608, 58, P.gold, {
      a: uniT * 0.88,
      padX: 38,
      padY: 20,
      st: 2.6,
      glow: 14,
      main: true,
    });
  }

  // --- CORRECTNESS EQUIVALENCE ---
  if (corT > 0.01) {
    const corForm = {latex: `\\textcolor{${P.green}}{y^{(i)}(w^T x^{(i)} + b) > 0} \\;\\Longleftrightarrow\\; h_{w,b}(x^{(i)}) = y^{(i)}`};
    drawCheckmark(g, 560, 760, 26, P.green, corT, 12);
    g.tex(corForm.latex, 990, 760, 36, 'formula', {
      color: P.white,
      a: corT,
      write: on(b, 'correct', 44),
      glow: 8,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 27: Archival 300gsm Cotton-Paper Plate #2 — Functional Margin Definition
// (PAPER_INK + watercolor washes + booktabsRule + inkLine/inkBezier + fountain ink, ZERO CJK, ZERO P.white)
// ---------------------------------------------------------------------------
function s27FunctionalMarginPaper(g: Stage, b: Clock): void {
  const paperA = onAt(b, 0, 36);
  const s1T = on(b, 'singleDef', 52);
  const meanT = on(b, 'meaning', 44);
  const dsT = on(b, 'datasetDef', 48);
  const minT = on(b, 'minFormula', 56);

  // 300gsm Arches/Fabriano cotton-paper sheet (w = 84.0%, h = 83.6% <= 86%, bottom = 814 <= 860)
  const px = 154;
  const py = 70;
  const pw = 1612;
  const ph = 744;
  g.paper([px, py, pw, ph], paperA, 2706);

  // Museum-grade archival header & double booktabs rule
  safeText(g, 'Formal Definition', px + 76, py + 54, 29, 'anchor', {
    color: PAPER_INK.carbon,
    a: paperA,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Functional Margin', px + pw - 76, py + 54, 23, 'source', {
    color: PAPER_INK.sepia,
    a: paperA,
    align: 'right',
  });
  g.booktabsRule(px + 72, px + pw - 72, py + 88, PAPER_INK.carbon, {
    a: paperA * 0.9,
    t: paperA,
    double: true,
    seed: 2701,
  });

  // --- BLOCK 1: Single-Example Functional Margin ---
  if (s1T > 0.01) {
    // Vertical ochre watercolor calligraphic accent bar on left margin
    g.watercolor([px + 74, py + 122, 10, 232], PAPER_INK.ochreWash, {
      a: s1T * 0.72,
      t: s1T,
      style: 'bar',
      seed: 2702,
    });

    safeText(g, '1. Single Training Example', px + 104, py + 138, 23, 'anchor', {
      color: PAPER_INK.sepia,
      a: s1T,
      align: 'left',
      weight: 700,
    });

    // Translucent warm gold watercolor highlight behind the primary definition
    g.watercolor([498, py + 174, 924, 96], PAPER_INK.goldWash, {
      a: s1T * 0.44,
      t: s1T,
      style: 'wash',
      seed: 2703,
    });

    const f1 = {latex: `\\textcolor{${PAPER_INK.ochre}}{\\hat{\\gamma}^{(i)}} = \\textcolor{${PAPER_INK.prussian}}{y^{(i)}}\\!\\left(\\textcolor{${PAPER_INK.carbon}}{w^T x^{(i)} + b}\\right)`};
    g.tex(f1.latex, 960, py + 222, 56, 'formula', {
      color: PAPER_INK.carbon,
      a: s1T,
      write: on(b, 'singleDef', 58),
      ink: 'fountain',
    });

    // Subtle watercolor underline beneath the definition
    g.watercolor([540, py + 266, 840, 14], PAPER_INK.ochreWash, {
      a: s1T * 0.56,
      t: s1T,
      style: 'underline',
      seed: 2704,
    });
  }

  // Meaning callouts beneath single-example formula with hand-drawn fountain-pen curves
  if (meanT > 0.01) {
    g.inkBezier([795, py + 278], [760, py + 314], [720, py + 322], [692, py + 328], PAPER_INK.emerald, {
      st: 2.0,
      a: meanT * 0.78,
      t: meanT,
      arrow: true,
      seed: 2705,
    });
    g.watercolor([405, py + 306, 272, 48], PAPER_INK.emeraldWash, {
      a: meanT * 0.30,
      t: meanT,
      style: 'wash',
      seed: 2706,
    });
    g.tex(`\\textcolor{${PAPER_INK.emerald}}{\\hat{\\gamma}^{(i)} > 0}`, 520, py + 330, 30, 'formula', {
      color: PAPER_INK.carbon,
      a: meanT,
      align: 'right',
      ink: 'fountain',
    });
    safeText(g, 'Correct', 540, py + 330, 24, 'anchor', {
      color: PAPER_INK.emerald,
      a: meanT,
      align: 'left',
      weight: 700,
    });

    g.inkBezier([1125, py + 278], [1160, py + 314], [1200, py + 322], [1228, py + 328], PAPER_INK.ochre, {
      st: 2.0,
      a: meanT * 0.78,
      t: meanT,
      arrow: true,
      seed: 2707,
    });
    g.watercolor([1242, py + 306, 305, 48], PAPER_INK.ochreWash, {
      a: meanT * 0.30,
      t: meanT,
      style: 'wash',
      seed: 2708,
    });
    g.tex(`\\textcolor{${PAPER_INK.ochre}}{\\hat{\\gamma}^{(i)} \\gg 0}`, 1380, py + 330, 30, 'formula', {
      color: PAPER_INK.carbon,
      a: meanT,
      align: 'right',
      ink: 'fountain',
    });
    safeText(g, 'Confident', 1400, py + 330, 24, 'anchor', {
      color: PAPER_INK.ochre,
      a: meanT,
      align: 'left',
      weight: 700,
    });
  }

  // Archival horizontal hairline divider between Definition 1 and Definition 2
  g.booktabsRule(px + 96, px + pw - 96, py + 404, PAPER_INK.faintRule, {
    a: paperA * 0.75,
    t: paperA,
    double: false,
    seed: 2709,
  });

  // --- BLOCK 2: Dataset Functional Margin ---
  if (dsT > 0.01) {
    g.watercolor([px + 74, py + 444, 10, 212], PAPER_INK.prussianWash, {
      a: dsT * 0.72,
      t: dsT,
      style: 'bar',
      seed: 2710,
    });
    safeText(g, '2. Dataset Margin', px + 104, py + 462, 23, 'anchor', {
      color: PAPER_INK.sepia,
      a: dsT,
      align: 'left',
      weight: 700,
    });
  }

  if (minT > 0.01) {
    g.watercolor([545, py + 518, 830, 102], PAPER_INK.prussianWash, {
      a: minT * 0.34,
      t: minT,
      style: 'wash',
      seed: 2711,
    });
    const f2 = `\\textcolor{${PAPER_INK.ochre}}{\\hat{\\gamma}} = \\min_{i = 1, \\dots, m}\\; \\textcolor{${PAPER_INK.prussian}}{\\hat{\\gamma}^{(i)}}`;
    g.tex(f2, 960, py + 568, 56, 'formula', {
      color: PAPER_INK.carbon,
      a: minT,
      write: on(b, 'minFormula', 56),
      ink: 'fountain',
    });

    // Delicate fountain-pen marginalia sketch on the right showing worst-case floor
    const sx = px + pw - 246;
    const sy = py + 622;
    g.inkLine([sx, sy, sx + 148, sy], PAPER_INK.carbon, {st: 1.8, a: minT * 0.72, t: minT, seed: 2712});
    g.inkLine([sx + 24, sy, sx + 24, sy - 86], PAPER_INK.prussian, {st: 2.6, a: minT * 0.75, t: minT, seed: 2713});
    g.inkLine([sx + 66, sy, sx + 66, sy - 34], PAPER_INK.vermilion, {st: 3.0, a: minT * 0.92, t: minT, seed: 2714});
    g.inkLine([sx + 108, sy, sx + 108, sy - 70], PAPER_INK.prussian, {st: 2.6, a: minT * 0.75, t: minT, seed: 2715});
    g.inkLine([sx - 8, sy - 34, sx + 154, sy - 34], PAPER_INK.ochre, {
      st: 1.8,
      a: minT * 0.85,
      t: minT,
      dashed: true,
      seed: 2716,
    });
  }

  // Archival bottom rule & scholarly citation
  g.booktabsRule(px + 72, px + pw - 72, py + ph - 66, PAPER_INK.faintRule, {
    a: paperA * 0.65,
    t: paperA,
    double: false,
    seed: 2717,
  });
  safeText(g, 'Ma & Ng, CS229 Notes §6.2–§6.3', px + pw - 76, py + ph - 36, 20, 'source', {
    color: PAPER_INK.sepia,
    a: paperA * 0.92,
    align: 'right',
  });
}

// ---------------------------------------------------------------------------
// Scene 28: Worst-Case Bottleneck Visual (8 Margin Bars + Synchronized Scatter)
// ---------------------------------------------------------------------------
function s28WorstCaseBottleneck(g: Stage, b: Clock): void {
  const stageA = onAt(b, 0, 30);
  const barsT = on(b, 'bars', 52);
  const scanT = on(b, 'scan', 82);
  const lockT = on(b, 'lockMin', 54);
  const liftT = on(b, 'liftFloor', 90);

  // Top unified formula
  g.tex(
    `\\textcolor{${P.gold}}{\\hat{\\gamma}} = \\min_{i = 1, \\dots, m}\\; \\hat{\\gamma}^{(i)}`,
    960,
    92,
    44,
    'formula',
    {color: P.white, a: stageA, write: onAt(b, 20, 56), glow: 8},
  );

  // --- LEFT ZONE: 8 Vertical Gradient Bars ---
  const bx0 = 115;
  const by0 = 785;
  const bx1 = 1015;
  const by1 = 215;
  const bAx = createAxes2D({
    x0: bx0,
    y0: by0,
    x1: bx1,
    y1: by1,
    xRange: [0.3, 8.7],
    yRange: [0, 5.6],
  });

  drawAxes2D(g, bAx, {
    a: stageA,
    xTicks: [],
    yTicks: [0, 1, 2, 3, 4, 5],
    gridAlpha: 0.12,
  });
  g.tex(`\\hat{\\gamma}^{(i)}`, bx0, by1 - 38, 28, 'formula', {color: P.gloss, a: stageA});

  // Faint "Mean" contrast line early on before min locks in
  const meanVal = 3.6;
  const meanFade = barsT * (1 - lockT);
  if (meanFade > 0.01) {
    const my = bAx.py(meanVal);
    g.line([bx0, my, bx1, my], P.axis, 1.8, meanFade * 0.65, false, false, true);
    safeText(g, 'Mean', bx1 - 12, my - 22, 21, 'gloss', {
      color: P.axis,
      a: meanFade * 0.85,
      align: 'right',
    });
  }

  // Render 8 sample bars
  const barW = 68;
  const curMinVal = mix(1.05, 2.35, liftT);

  S28_SAMPLES.forEach((s, i) => {
    const grow = ease(clamp((barsT * 1.4 - i * 0.06) / 0.5));
    if (grow <= 0.01) return;
    const val = mix(s.baseMargin, s.liftedMargin, liftT) * grow;
    const cx = bAx.px(s.idx);
    const yTop = bAx.py(val);
    const h = Math.max(4, by0 - yTop);

    const dimFactor = s.bottleneck ? 1.0 : mix(1.0, mix(0.20, 0.55, liftT), lockT);

    if (s.bottleneck) {
      const [aBase, aWarn] = crossfade(lockT);
      const [aAlert, aLifted] = crossfade(liftT);
      if (aBase > 0.01) {
        g.gradRect([cx - barW * 0.5, yTop, barW, h], P.blue, P.cyan, {
          dir: 'y',
          line: P.cyan,
          st: 1.6,
          a: aBase,
          glow: 8,
          main: true,
        });
      }
      if (aWarn * aAlert > 0.01) {
        g.gradRect([cx - barW * 0.5, yTop, barW, h], P.orange, P.coral, {
          dir: 'y',
          line: P.gold,
          st: 2.6,
          a: aWarn * aAlert,
          glow: 16,
          main: true,
        });
      }
      if (aWarn * aLifted > 0.01) {
        g.gradRect([cx - barW * 0.5, yTop, barW, h], P.green, P.cyan, {
          dir: 'y',
          line: P.green,
          st: 2.4,
          a: aWarn * aLifted,
          glow: 14,
          main: true,
        });
      }
    } else {
      const c1 = s.cls === 1 ? P.blue : P.magenta;
      const c2 = s.cls === 1 ? P.cyan : P.coral;
      g.gradRect([cx - barW * 0.5, yTop, barW, h], c1, c2, {
        dir: 'y',
        line: c2,
        st: 1.4,
        a: dimFactor * 0.9,
        glow: 6 * clamp((dimFactor - 0.35) / 0.45),
        main: true,
      });
    }

    safeText(g, `#${s.idx}`, cx, by0 + 26, 20, 'number', {
      color: s.bottleneck ? P.gold : P.gloss,
      a: stageA * (s.bottleneck ? 1 : mix(0.85, 0.38, lockT)),
    });
  });

  // Golden safety-floor scan line rising from 0 to bottleneck #4, then lifting in emerald green
  if (scanT > 0.01) {
    const scanVal = mix(0.08, curMinVal, scanT);
    const sy = bAx.py(scanVal);
    const [aGold, aGreen] = crossfade(liftT);
    if (aGold > 0.01) {
      g.line([bx0, sy, bx1 + 14, sy], P.gold, 3.2, scanT * aGold, false, true, false, 14);
      g.tex(`\\hat{\\gamma} = ${scanVal.toFixed(2)}`, bAx.px(4), sy - 32, 27, 'formula', {
        color: P.gold,
        a: scanT * aGold,
        align: 'center',
        glow: 8,
      });
    }
    if (aGreen > 0.01) {
      g.line([bx0, sy, bx1 + 14, sy], P.green, 3.4, scanT * aGreen, false, true, false, 14);
      g.tex(`\\hat{\\gamma} = ${scanVal.toFixed(2)}`, bAx.px(4), sy - 32, 27, 'formula', {
        color: P.green,
        a: scanT * aGreen,
        align: 'center',
        glow: 8,
      });
    }
  }

  // --- RIGHT ZONE: Synchronized 2D Scatter Highlighting Bottleneck Sample #4 ---
  const sAx = createAxes2D({
    x0: 1145,
    y0: 785,
    x1: 1815,
    y1: 215,
    xRange: [0, 10],
    yRange: [0, 10],
  });
  drawAxes2D(g, sAx, {
    a: stageA,
    xTicks: [2, 5, 8],
    yTicks: [2, 5, 8],
    gridAlpha: 0.12,
  });
  g.tex(`x_1`, sAx.x1 + 38, sAx.y0, 26, 'formula', {color: P.gloss, a: stageA});
  g.tex(`x_2`, sAx.x0, sAx.y1 - 36, 26, 'formula', {color: P.gloss, a: stageA});

  const bShift = mix(0.0, -0.78, liftT);
  const aL = -1;
  const bL = 1;
  const cL = -bShift;
  const hSeg = clipLineToBox(aL, bL, cL, 0.2, 9.8, 0.2, 9.8);
  if (hSeg) {
    g.line(
      [sAx.px(hSeg[0][0]), sAx.py(hSeg[0][1]), sAx.px(hSeg[1][0]), sAx.py(hSeg[1][1])],
      P.gold,
      3.4,
      stageA,
      false,
      true,
      false,
      10,
    );
  }

  S28_SAMPLES.forEach((s) => {
    const sx = sAx.px(s.x);
    const sy = sAx.py(s.y);
    const dim = s.bottleneck ? 1.0 : mix(0.92, mix(0.22, 0.58, liftT), lockT);
    if (s.cls === 1) {
      drawCross(g, sx, sy, s.bottleneck ? 12 : 9.5, P.cyan, {
        st: s.bottleneck ? 3.8 : 3.0,
        a: stageA * dim,
        glow: 8,
        main: true,
      });
    } else {
      drawRing(g, sx, sy, 9.5, P.coral, {st: 3.0, a: stageA * dim, glow: 8, main: true});
    }
    if (s.bottleneck && lockT > 0.01) {
      const foot = lineFoot2D(s.x, s.y, aL, bL, cL);
      const fx = sAx.px(foot.fx);
      const fy = sAx.py(foot.fy);
      const [aWarn, aSafe] = crossfade(liftT);
      if (aWarn > 0.01) {
        drawRing(g, sx, sy, 23, P.coral, {st: 2.8, a: lockT * aWarn, glow: 14});
        g.line([sx, sy, fx, fy], P.gold, 2.6, lockT * aWarn, false, false, true, 10);
      }
      if (aSafe > 0.01) {
        drawRing(g, sx, sy, 23, P.green, {st: 2.8, a: lockT * aSafe, glow: 14});
        g.line([sx, sy, fx, fy], P.green, 2.8, lockT * aSafe, false, false, true, 10);
      }
      safeText(g, '#4', sx - 36, sy - 32, 22, 'number', {color: P.gold, a: lockT});
    }
  });

  if (lockT > 0.05) {
    safeText(g, 'Bottleneck Point', 1480, 174, 24, 'anchor', {color: P.gold, a: lockT});
  }
}

// ---------------------------------------------------------------------------
// Scene 29: Question #2 — Functional Margin Scaling Cheat (holdFrames = 180)
// CRITICAL: Keep all visuals y <= 765 and (960, 843) spotless + 0 shimmer on hold!
// ---------------------------------------------------------------------------
function s29ScalingCheatQuestion(g: Stage, b: Clock): void {
  const stageA = onAt(b, 0, 30);
  const hypT = on(b, 'hypShow', 48);
  const s2T = on(b, 'scale2x', 72);
  const s10T = on(b, 'scale10x', 130);
  const infT = on(b, 'inflate', 60);
  const qT = on(b, 'question', 54);

  const cVal = mix(mix(1, 2, s2T), 10, s10T);

  // Top unified formula: phaseSwap from h_{w,b}(x) to scale-invariance identity
  const [h1Out, h2In] = phaseSwap(on(b, 'scale2x', 52, -20));
  if (hypT * h1Out > 0.01) {
    g.tex(`h_{w,b}(x) = g\\!\\left(\\textcolor{${P.gold}}{w}^T x + \\textcolor{${P.gold}}{b}\\right)`, 960, 92, 42, 'formula', {
      color: P.white,
      a: hypT * h1Out,
      write: on(b, 'hypShow', 48),
      glow: 8,
    });
  }
  if (h2In > 0.01) {
    g.tex(`g\\!\\left(\\textcolor{${P.gold}}{w}^T x + \\textcolor{${P.gold}}{b}\\right) = g\\!\\left(\\textcolor{${P.coral}}{c\\,w}^T x + \\textcolor{${P.coral}}{c\\,b}\\right) \\quad (c > 0)`, 960, 92, 40, 'formula', {
      color: P.white,
      a: h2In,
      write: on(b, 'scale2x', 50, 14),
      glow: 8,
    });
  }

  // --- LEFT ZONE (y <= 750): Motionless Separating Hyperplane ---
  const ax = createAxes2D({
    x0: 130,
    y0: 685,
    x1: 865,
    y1: 185,
    xRange: [0, 10],
    yRange: [0, 10],
  });
  drawAxes2D(g, ax, {
    a: stageA,
    xTicks: [2, 5, 8],
    yTicks: [2, 5, 8],
    gridAlpha: 0.12,
  });
  g.tex(`x_1`, ax.x1 + 36, ax.y0, 26, 'formula', {color: P.gloss, a: stageA});
  g.tex(`x_2`, ax.x0, ax.y1 - 34, 26, 'formula', {color: P.gloss, a: stageA});

  // Frozen separating line y = x
  g.line([ax.px(0.4), ax.py(0.4), ax.px(9.6), ax.py(9.6)], P.gold, 3.8, stageA, false, true, false, 10);

  // Normal vector elongating smoothly along (-1, +1)/sqrt(2) as c grows 1 -> 2 -> 10
  const midX = ax.px(5.0);
  const midY = ax.py(5.0);
  const normLenPx = mix(54, 195, ease((cVal - 1) / 9));
  const ux = -Math.SQRT1_2;
  const uy = -Math.SQRT1_2;
  const tipX = midX + ux * normLenPx;
  const tipY = midY + uy * normLenPx;
  const [aNormG, aNormC] = crossfade(s2T);
  if (aNormG > 0.01) {
    g.line([midX, midY, tipX, tipY], P.gold, 3.6, stageA * aNormG, true, false, false, 10);
    g.tex(`w`, tipX - 24, tipY - 30, 28, 'formula', {color: P.gold, a: stageA * aNormG});
  }
  if (aNormC > 0.01) {
    g.line([midX, midY, tipX, tipY], P.coral, 3.8, stageA * aNormC, true, false, false, 12);
    g.tex(`${cVal.toFixed(1)}w`, tipX - 24, tipY - 30, 28, 'formula', {color: P.coral, a: stageA * aNormC});
  }
  drawRightAngle(g, [midX, midY], [ux, uy], [Math.SQRT1_2, -Math.SQRT1_2], 14, P.gold, stageA * 0.78);

  // Unchanged scatter points
  for (const s of S29_SAMPLES) {
    const sx = ax.px(s.x);
    const sy = ax.py(s.y);
    if (s.cls === 1) {
      drawCross(g, sx, sy, 9.5, P.cyan, {st: 3.2, a: stageA, glow: 8, main: true});
    } else {
      drawRing(g, sx, sy, 9.5, P.coral, {st: 3.2, a: stageA, glow: 8, main: true});
    }
  }

  // Calm status indicator cleanly under left plot (y = 742, well clear of (960, 843)!)
  if (s2T > 0.2) {
    const stA = ease((s2T - 0.2) / 0.5);
    drawCheckmark(g, 395, 742, 20, P.green, stA, 8);
    safeText(g, 'Frozen Plane', 422, 742, 24, 'anchor', {
      color: P.green,
      a: stA,
      align: 'left',
    });
  }

  // --- RIGHT ZONE (x = 1040..1800, y <= 750): Scale Slider + Ballooning Margin Bar ---
  const rx = 1055;
  const slW = 680;
  const slY = 235;

  safeText(g, 'Parameter Scale', rx + slW * 0.5, slY - 40, 23, 'gloss', {
    color: P.gloss,
    a: stageA,
  });
  g.line([rx, slY, rx + slW, slY], P.axis, 4.0, stageA * 0.7, false, true);
  const slPos = clamp((cVal - 1) / 9);
  const thumbX = mix(rx, rx + slW, slPos);
  g.line([rx, slY, thumbX, slY], P.coral, 4.5, stageA, false, false, false, 10);
  drawGlowDot(g, thumbX, slY, 13, P.gold, {a: stageA, glow: 14});

  for (const [val, lbl] of [
    [1, '1x'],
    [2, '2x'],
    [10, '10x'],
  ] as const) {
    const tx = mix(rx, rx + slW, (val - 1) / 9);
    g.line([tx, slY - 8, tx, slY + 8], P.gloss, 2.0, stageA * 0.8);
    safeText(g, lbl, tx, slY + 30, 21, 'number', {color: P.gloss, a: stageA});
  }

  // Ballooning Functional Margin Bar
  const barBaseY = 678;
  const barMaxH = 345;
  const barX = 1230;
  const barW = 136;
  const barH = Math.max(32, (cVal / 10) * barMaxH);
  const barTop = barBaseY - barH;

  g.line([barX - 48, barBaseY, barX + barW + 48, barBaseY], P.gloss, 2.2, stageA, false, true);
  g.line([barX - 36, barBaseY - barMaxH, barX + barW + 36, barBaseY - barMaxH], P.coral, 1.4, s10T * 0.55, false, false, true);

  const warnMix = ease(clamp((cVal - 1.1) / 3.5));
  const [aCal, aInf] = crossfade(warnMix);
  if (aCal > 0.01) {
    g.gradRect([barX, barTop, barW, barH], P.blue, P.cyan, {
      dir: 'y',
      line: P.cyan,
      st: 2.0,
      a: stageA * aCal,
      glow: 10,
      main: true,
    });
  }
  if (aInf > 0.01) {
    g.gradRect([barX, barTop, barW, barH], P.coral, P.orange, {
      dir: 'y',
      line: P.coral,
      st: 2.4,
      a: stageA * aInf,
      glow: 16,
      main: true,
    });
  }

  if (infT > 0.05) {
    const arrX = barX - 24;
    g.line([arrX, barBaseY - 24, arrX, barTop + 8], P.coral, 2.8, infT * 0.88, true, false, false, 10);
  }

  // Smooth phaseSwap readout (zero threshold ternary flip, zero idle Math.sin pulse -> 0 shimmer on hold!)
  const readX = 1585;
  const cStr = cVal.toFixed(1);
  const [readOut, readIn] = phaseSwap(on(b, 'scale2x', 38));
  if (stageA * readOut > 0.01) {
    g.tex(`\\hat{\\gamma} = \\textcolor{${P.cyan}}{\\hat{\\gamma}_0}`, readX, 460, 40, 'formula', {
      color: P.white,
      a: stageA * readOut,
      glow: 8,
    });
  }
  if (stageA * readIn > 0.01) {
    const infForm = `\\hat{\\gamma} = \\textcolor{${P.coral}}{${cStr}\\,\\hat{\\gamma}_0}`;
    g.tex(infForm, readX, 460, 40, 'formula', {
      color: P.white,
      a: stageA * readIn,
      glow: 8,
    });
    if (infT > 0.05) {
      drawTexFrame(g, infForm, readX, 460, 40, P.coral, {
        a: infT * readIn * 0.88,
        padX: 24,
        padY: 16,
        st: 2.4,
        dashed: true,
        glow: 12,
      });
    }
  }
  safeText(g, 'Scaling Cheat', readX, 545, 23, 'gloss', {
    color: P.coral,
    a: clamp(s2T),
  });

  // Concise pure-English question prompt cleanly positioned at y = 742 (spotless clearance above (960, 843)!)
  if (qT > 0.01) {
    safeText(g, 'What normalization blocks this cheat?', 1410, 742, 24, 'question', {
      color: P.gold,
      a: qT,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 30: Scaling Invariance & Unit-Norm Pullback ||w||_2 = 1
// ---------------------------------------------------------------------------
function s30UnitNormPullback(g: Stage, b: Clock): void {
  const stageA = onAt(b, 0, 30);
  const scT = on(b, 'scales', 54);
  const normT = on(b, 'normConstraint', 56);
  const pullT = on(b, 'normalize', 110);
  const lockT = on(b, 'lockCheat', 54);
  const eucT = on(b, 'euclidClue', 64);

  // Top unified formula: phaseSwap from equivalence class to unit normalization map
  const [eqOut, mapIn] = phaseSwap(on(b, 'normConstraint', 56, -24));
  if (scT * eqOut > 0.01) {
    g.tex(
      `(w, b) \\;\\sim\\; (2w, 2b) \\;\\sim\\; (10w, 10b) \\;\\sim\\; \\left(\\tfrac{1}{17}w,\\; \\tfrac{1}{17}b\\right)`,
      960,
      96,
      36,
      'formula',
      {color: P.white, a: scT * eqOut, write: on(b, 'scales', 56), glow: 6},
    );
  }
  if (mapIn > 0.01) {
    const mapTex = `(w, b) \\;\\longmapsto\\; \\left(\\textcolor{${P.green}}{\\frac{w}{\\|w\\|}},\\; \\textcolor{${P.green}}{\\frac{b}{\\|w\\|}}\\right), \\qquad \\textcolor{${P.green}}{\\|w\\|_2 = 1}`;
    g.tex(mapTex, 960, 96, 42, 'formula', {
      color: P.white,
      a: mapIn,
      write: on(b, 'normConstraint', 54, 16),
      glow: 10,
    });
  }

  // --- LEFT-CENTER HERO: Weight Space (w1, w2) Unit Circle Pullback ---
  const cx = 560;
  const cy = 505;
  const rUnit = 156;
  const axW = createAxes2D({
    x0: cx - 350,
    y0: cy + 215,
    x1: cx + 385,
    y1: cy - 245,
    xRange: [-2.2, 2.5],
    yRange: [-1.4, 1.6],
  });

  g.line([axW.x0, cy, axW.x1, cy], P.axis, 2.0, stageA * 0.78, true, true);
  g.line([cx, axW.y0, cx, axW.y1], P.axis, 2.0, stageA * 0.78, true, true);
  g.tex(`w_1`, axW.x1 + 28, cy, 26, 'formula', {color: P.gloss, a: stageA});
  g.tex(`w_2`, cx, axW.y1 - 28, 26, 'formula', {color: P.gloss, a: stageA});

  // Radiant emerald unit circle ||w||_2 = 1
  drawRing(g, cx, cy, rUnit, P.green, {
    st: mix(2.2, 4.0, normT),
    a: stageA * mix(0.32, 0.96, normT),
    glow: mix(4, 16, normT),
    segs: 64,
    main: true,
  });
  if (normT > 0.05) {
    g.tex(`\\|w\\|_2 = 1`, cx - 196, cy - 144, 29, 'formula', {color: P.green, a: normT, glow: 8});
  }

  const ang = -0.60;
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);

  g.line([cx, cy, cx + dx * 380, cy + dy * 380], P.axis, 1.4, scT * 0.48, false, false, true);

  // Three rescaled parameter vectors retracting onto unit circle
  const rays: readonly {r0: number; col: string; lbl: string; offX: number; offY: number}[] = [
    {r0: 38, col: P.purple, lbl: `\\tfrac{1}{17}w`, offX: 28, offY: 36},
    {r0: 240, col: P.gold, lbl: `2w`, offX: 32, offY: 26},
    {r0: 356, col: P.coral, lbl: `10w`, offX: -8, offY: -34},
  ];

  for (let i = rays.length - 1; i >= 0; i--) {
    const ray = rays[i];
    const rCur = mix(ray.r0, rUnit, pullT);
    const tx = cx + dx * rCur;
    const ty = cy + dy * rCur;
    const fadeOut = 1 - ease(clamp((pullT - 0.72) / 0.28));
    if (scT * fadeOut > 0.01) {
      g.line([cx, cy, tx, ty], ray.col, 3.2, scT * fadeOut, true, true, false, 8);
      drawGlowDot(g, tx, ty, 7.5, ray.col, {a: scT * fadeOut, glow: 10});
      g.tex(ray.lbl, tx + ray.offX, ty + ray.offY, 25, 'formula', {color: ray.col, a: scT * fadeOut});
    }
  }

  // Normalized unit vector w / ||w|| emerging onto unit circle
  const unitX = cx + dx * rUnit;
  const unitY = cy + dy * rUnit;
  const unitA = ease(clamp((pullT - 0.35) / 0.65));
  if (unitA > 0.01) {
    g.line([cx, cy, unitX, unitY], P.green, 4.4, unitA, true, true, false, 14);
    drawGlowDot(g, unitX, unitY, 10, P.green, {a: unitA, glow: 18});
    g.tex(`\\frac{w}{\\|w\\|}`, unitX + 76, unitY - 26, 33, 'formula', {color: P.green, a: unitA, glow: 8});
  }

  // Emerald weld-shut ripple + concise English confirmation
  if (lockT > 0.01) {
    const ripR = mix(14, 42, lockT);
    const ripA = (1 - lockT * 0.65) * lockT;
    drawRing(g, unitX, unitY, ripR, P.gold, {st: 2.6, a: ripA, glow: 12});
    drawCheckmark(g, cx - 102, 796, 22, P.green, lockT, 10);
    safeText(g, 'Cheat Blocked', cx - 72, 796, 25, 'anchor', {
      color: P.green,
      a: lockT,
      align: 'left',
      weight: 700,
    });
  }

  // --- RIGHT ZONE: Geometric Distance Preview Bridge to Act 4 ---
  const gAx = createAxes2D({
    x0: 1120,
    y0: 775,
    x1: 1815,
    y1: 235,
    xRange: [0, 10],
    yRange: [0, 10],
  });

  const bridgeA = mix(0.28, 1.0, eucT) * stageA;
  drawAxes2D(g, gAx, {
    a: bridgeA,
    xTicks: [2, 5, 8],
    yTicks: [2, 5, 8],
    gridAlpha: 0.10,
  });
  g.tex(`x_1`, gAx.x1 + 36, gAx.y0, 26, 'formula', {color: P.gloss, a: bridgeA});
  g.tex(`x_2`, gAx.x0, gAx.y1 - 34, 26, 'formula', {color: P.gloss, a: bridgeA});

  const hSeg = clipLineToBox(-1, 1, 0.8, 0.4, 9.6, 0.4, 9.6);
  if (hSeg) {
    g.line(
      [gAx.px(hSeg[0][0]), gAx.py(hSeg[0][1]), gAx.px(hSeg[1][0]), gAx.py(hSeg[1][1])],
      P.gold,
      3.6,
      bridgeA,
      false,
      true,
      false,
      10,
    );
  }
  g.tex(`w^T x + b = 0`, gAx.px(7.4), gAx.py(5.3), 26, 'formula', {color: P.gold, a: bridgeA});

  // Unit normal arrow w / ||w|| emerging perpendicular from hyperplane
  const n0x = gAx.px(5.2);
  const n0y = gAx.py(4.4);
  const n1x = gAx.px(5.2 - 1.35);
  const n1y = gAx.py(4.4 + 1.35);
  if (unitA > 0.05) {
    g.line([n0x, n0y, mix(n0x, n1x, unitA), mix(n0y, n1y, unitA)], P.green, 3.6, bridgeA * unitA, true, false, false, 10);
    const nvLen = Math.hypot(n1x - n0x, n1y - n0y) || 1;
    drawRightAngle(
      g,
      [n0x, n0y],
      [(n1x - n0x) / nvLen, (n1y - n0y) / nvLen],
      [-(n1y - n0y) / nvLen, (n1x - n0x) / nvLen],
      14,
      P.green,
      bridgeA * unitA * 0.85,
    );
    g.tex(`\\frac{w}{\\|w\\|}`, n1x - 42, n1y + 10, 25, 'formula', {color: P.green, a: bridgeA * unitA});
  }

  // Positive sample dropping perpendicular Euclidean distance gamma^(i) at euclidClue
  if (eucT > 0.01) {
    const sx = gAx.px(3.1);
    const sy = gAx.py(7.6);
    const foot = lineFoot2D(3.1, 7.6, -1, 1, 0.8);
    const fx = gAx.px(foot.fx);
    const fy = gAx.py(foot.fy);
    drawCross(g, sx, sy, 12.5, P.cyan, {st: 3.8, a: eucT, glow: 12, main: true});
    g.tex(`x^{(i)}`, sx - 44, sy - 26, 28, 'formula', {color: P.cyan, a: eucT});
    g.line([sx, sy, mix(sx, fx, eucT), mix(sy, fy, eucT)], P.green, 3.4, eucT, false, true, true, 12);
    g.dot(fx, fy, 5.5, P.gold, eucT, false, 10);
    g.tex(`\\gamma^{(i)}`, (sx + fx) * 0.5 + 42, (sy + fy) * 0.5 - 12, 34, 'formula', {
      color: P.green,
      a: eucT,
      glow: 10,
    });
    safeText(g, 'Euclidean Distance', 1468, 842, 24, 'anchor', {color: P.cyan, a: eucT});
  }
}

// ---------------------------------------------------------------------------
// Scene registry for CS229-L06 Act 3
// ---------------------------------------------------------------------------
const scenes: Record<string, Draw> = {
  l06_21_logistic_confidence_intuition: s21LogisticConfidence,
  l06_22_green_vs_red_boundary: s22GreenVsRedBoundary,
  l06_23_svm_3d_hyperplane_stage: s23Hyperplane3DStage,
  l06_24_svm_label_switch_minus_plus_one: s24LabelSwitchAndStep,
  l06_25_separating_w_and_b: s25SeparatingWAndB,
  l06_26_sign_multiplication_unifies: s26SignMultiplicationUnifies,
  l06_27_functional_margin_definition: s27FunctionalMarginPaper,
  l06_28_worst_case_bottleneck_visual: s28WorstCaseBottleneck,
  l06_29_functional_margin_cheat_question: s29ScalingCheatQuestion,
  l06_30_scaling_invariance_and_norm_clue: s30UnitNormPullback,
};

export const paintAct3 = (g: Stage, b: Clock): void => {
  scenes[b.row.id](g, b);
};
