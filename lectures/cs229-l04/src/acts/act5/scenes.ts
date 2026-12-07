// Stanford CS229 Lecture 4 · Act 5 (Scenes l04_41 .. l04_50)
// Multiclass Classification, Voronoi Half-Planes, Softmax Prism & 3D Simplex,
// Multinomial Exponential Family, Over-Parameterization Q#3, Shift Invariance Paper Card.
// 100% VISUAL_CONSTITUTION_v3 compliant (zero PPT headers, zero g.glass, unified g.tex, 16+1 palette).
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {texWithGloss} from '../../instruments';
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  bilingualAnchor,
  breatheCam,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawGlowDot,
  drawRing,
  on,
  phaseSwap,
  safeText,
} from '../../kit';
import {
  CIRC_POINTS,
  CLASS_STYLES,
  OUTER_CLUSTERS,
  SOFTMAX_EXAMPLE,
  SOFTMAX_EXP_SUM,
  SOFTMAX_LOGIT_SUM,
  SQ_POINTS,
  THETA_2D,
  TRIPLE_JUNCTION,
  TRI_POINTS,
  clipLineToSquare,
  drawClassGlyph,
  drawOuterGlyph,
  drawParamColumn,
  linearScore,
  pairwiseBoundaryRay,
  voronoiRegion2D,
  type ClassKey,
  type Vec2,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// s01 · l04_41_multiclass_problem_setup
// 2D feature plane (x1, x2) with cyan triangles, purple squares, green circles,
// subtle email example legend, and gentle camera pull-back revealing outer k-class clusters.
// ---------------------------------------------------------------------------
function draw41MulticlassSetup(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const titleW = on(b, 'softmaxTitle', 48);
  const emailA = on(b, 'emailEx', 36);
  const planeA = Math.max(intro * 0.45, on(b, 'plane2d', 42));
  const triT = on(b, 'triCloud', 44);
  const sqT = on(b, 'sqCloud', 44);
  const circT = on(b, 'circCloud', 44);
  const zoomOut = on(b, 'scaleK', 96);

  breatheCam(g, b, {
    scale: mix(1.0, 0.94, zoomOut),
    dy: mix(0, 4, zoomOut),
    ampScale: 0.004,
    ampY: 2.0,
    pivot: [960, 460],
  });

  // Top centered mathematical specification (unified single g.tex, zero PPT banner).
  g.tex(`y \\in \\{1, 2, \\dots, \\textcolor{${P.gold}}{k}\\}`, 960, 88, 46, 'formula', {
    a: on(b, 'softmaxTitle', 20),
    write: titleW,
    glow: 8,
  });

  // Main 2D feature plane (spans x: 430..1530, y: 175..760 -> 57% W, 66% H).
  const ax = createAxes2D({
    x0: 440,
    y0: 755,
    x1: 1520,
    y1: 185,
    xRange: [-2.4, 2.4],
    yRange: [-2.1, 2.1],
  });

  // Clean coordinate grid & axes (centered crosshair + outer axes).
  drawAxes2D(g, ax, {
    a: planeA,
    xTicks: [-2, -1, 0, 1, 2],
    yTicks: [-2, -1, 0, 1, 2],
    gridAlpha: 0.14,
    axisColor: P.gloss,
    main: true,
  });

  // Subtle origin crosshairs inside the feature plane.
  const ox = ax.px(0);
  const oy = ax.py(0);
  g.line([ax.x0, oy, ax.x1, oy], P.axis, 1.3, planeA * 0.42, false, false, true);
  g.line([ox, ax.y0, ox, ax.y1], P.axis, 1.3, planeA * 0.42, false, false, true);

  g.tex('x_1', ax.x1 + 52, ax.y0, 30, 'formula', {color: P.cyan, a: planeA});
  g.tex('x_2', ax.x0, ax.y1 - 44, 30, 'formula', {color: P.cyan, a: planeA});

  // Subtle translucent soft-hull backlights behind each of the 3 point clouds.
  const hulls: readonly {key: ClassKey; pts: readonly Vec2[]; t: number}[] = [
    {
      key: 'tri',
      pts: [[-1.92, 1.24], [-1.62, 1.78], [-0.74, 1.56], [-0.58, 1.18], [-1.14, 0.28], [-1.82, 0.72]],
      t: triT,
    },
    {
      key: 'sq',
      pts: [[0.66, 0.88], [1.04, 1.74], [1.84, 1.70], [1.90, 1.22], [1.76, 0.66], [1.44, 0.22], [0.86, 0.38]],
      t: sqT,
    },
    {
      key: 'circ',
      pts: [[-1.00, -1.04], [-0.48, -0.68], [0.52, -0.66], [1.06, -1.46], [0.64, -1.66], [0.06, -1.72], [-0.74, -1.52]],
      t: circT,
    },
  ];
  for (const h of hulls) {
    if (h.t <= 0) continue;
    const st = CLASS_STYLES[h.key];
    g.poly(
      h.pts.map(([x, y]): Point => [ax.px(x), ax.py(y)]),
      {fill: st.color, line: st.color, st: 1.4, a: h.t * 0.72, fillAlpha: 0.11, main: false},
    );
  }

  // Paint the 3 class point clouds with staggered bloom.
  const clouds: readonly {key: ClassKey; pts: readonly Vec2[]; t: number}[] = [
    {key: 'tri', pts: TRI_POINTS, t: triT},
    {key: 'sq', pts: SQ_POINTS, t: sqT},
    {key: 'circ', pts: CIRC_POINTS, t: circT},
  ];
  for (const cl of clouds) {
    if (cl.t <= 0) continue;
    cl.pts.forEach(([x, y], i) => {
      const local = ease((cl.t * 1.45) - (i / cl.pts.length) * 0.45);
      if (local <= 0) return;
      drawClassGlyph(g, cl.key, ax.px(x), ax.py(y), mix(4, 13.5, local), {
        a: local,
        fillAlpha: 0.30,
        st: 2.5,
        glow: 9,
      });
    });
  }

  // Outer multi-class constellations revealed during gentle zoom-out ("scales to k classes").
  if (zoomOut > 0.01) {
    for (const oc of OUTER_CLUSTERS) {
      oc.pts.forEach(([x, y], i) => {
        const local = ease((zoomOut * 1.5) - (i / oc.pts.length) * 0.45);
        if (local <= 0) return;
        const sx = clamp((ax.px(x) - 85) / (1835 - 85)) * (1835 - 85) + 85;
        const sy = Math.max(150, Math.min(770, ax.py(y)));
        drawOuterGlyph(g, oc.shape, sx, sy, mix(3, 10.5, local), oc.color, local * 0.82);
      });
    }
    // Soft luminous dashed outer ring indicating arbitrary k-class expansion (stays cleanly above x-axis ticks).
    const ringPts: Point[] = [];
    for (let i = 0; i <= 48; i++) {
      const th = (i / 48) * Math.PI * 2;
      ringPts.push([980 + Math.cos(th) * 695, 452 + Math.sin(th) * 292]);
    }
    g.path(ringPts, P.gold, 1.5, zoomOut * 0.36, false, true, 6);
  }

  // Borderless left-side understated email-example legend (zero box/card).
  if (emailA > 0) {
    const items: readonly ClassKey[] = ['tri', 'sq', 'circ'];
    items.forEach((key, idx) => {
      const st = CLASS_STYLES[key];
      const ly = 490 + idx * 82;
      const itemA = ease(emailA * 1.4 - idx * 0.2);
      drawClassGlyph(g, key, 128, ly, 13, {a: itemA, fillAlpha: 0.32, st: 2.4, glow: 8});
      g.text(st.enMail, 160, ly - 10, 23, 'anchor', {color: st.color, a: itemA, align: 'left'});
      g.text(st.zhMail, 160, ly + 17, 21, 'gloss', {color: P.gloss, a: itemA * 0.92, align: 'left'});
    });
  }

  // Bottom understated bilingual anchor (y = 838, well clear of y=890).
  const [a1, a2] = phaseSwap(on(b, 'scaleK', 56));
  bilingualAnchor(g, 'Multiclass Classification', '三类几何点云', 960, 838, intro * a1, {
    size: 24,
    enColor: P.lightCyan,
  });
  bilingualAnchor(g, 'Scales to k Classes', '无缝扩展至任意 k 类', 960, 838, a2, {
    size: 24,
    enColor: P.gold,
  });
}

// ---------------------------------------------------------------------------
// s02 · l04_42_one_hot_and_multinomial
// Left: 3 one-hot column vectors ([1,0,0]^T, [0,1,0]^T, [0,0,1]^T).
// Right: live Multinomial probability bars (phi_1, phi_2, phi_3) with coupled conservation sum = 1.00.
// ---------------------------------------------------------------------------
function draw42OneHotMultinomial(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const topW = on(b, 'introY', 48);
  const oneHotA = Math.max(intro * 0.3, on(b, 'oneHot', 40));
  const bitsT = on(b, 'oneHotBits', 42);
  const threeT = on(b, 'threeVecs', 48);
  const multiA = on(b, 'multinomial', 46);
  const phiT = on(b, 'phiBars', 48);
  const sumW = on(b, 'sumOne', 42);

  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});

  // Top unified header formula connecting label space and distribution space.
  g.tex(`y \\in \\{1, \\dots, k\\} \\;\\longrightarrow\\; \\textcolor{${P.cyan}}{e_y \\in \\{0,1\\}^k} \\quad\\big|\\quad \\textcolor{${P.green}}{y \\sim \\mathrm{Multinomial}(\\phi_1, \\dots, \\phi_k)}`, 960, 86, 34, 'formula', {
    a: on(b, 'introY', 18),
    write: topW,
    glow: 6,
  });

  // --- LEFT HALF: Three One-Hot Column Vectors ---
  const vecXs = [215, 455, 695];
  const vecKeys: readonly ClassKey[] = ['tri', 'sq', 'circ'];
  const yTop = 285;
  const vecH = 310;
  const colW = 104;

  vecKeys.forEach((key, colIdx) => {
    const st = CLASS_STYLES[key];
    const colA = colIdx === 0
      ? oneHotA
      : Math.max(oneHotA * 0.25, ease(threeT * 1.4 - (colIdx - 1) * 0.35));
    const cx = vecXs[colIdx];

    // Class icon floating above the column vector.
    drawClassGlyph(g, key, cx, 224, 18, {a: colA, fillAlpha: 0.32, st: 2.8, glow: 10});

    // Crisp vector brackets (main: true).
    drawBracket(g, cx - colW * 0.5 - 14, yTop - 6, yTop + vecH + 6, 'left', {
      color: st.color,
      st: 2.6,
      a: colA,
      hook: 14,
      glow: 6,
      main: true,
    });
    drawBracket(g, cx + colW * 0.5 + 14, yTop - 6, yTop + vecH + 6, 'right', {
      color: st.color,
      st: 2.6,
      a: colA,
      hook: 14,
      glow: 6,
      main: true,
    });

    // Three entries per vector: hot entry glows vibrantly, zero entries stay recessed.
    const rowGap = 14;
    const cellH = (vecH - rowGap * 2) / 3;
    for (let r = 0; r < 3; r++) {
      const cy = yTop + r * (cellH + rowGap);
      const isHot = r === colIdx;
      if (isHot) {
        g.gradRect([cx - colW * 0.5, cy, colW, cellH], st.color, st.color2, {
          dir: 'x',
          line: P.white,
          st: 1.8,
          a: colA * mix(0.65, 1, bitsT),
          glow: 12 * bitsT,
          main: true,
        });
        g.text('1', cx, cy + cellH * 0.52, 34, 'number', {
          color: P.white,
          a: colA,
          weight: 700,
        });
      } else {
        g.rect([cx - colW * 0.5, cy, colW, cellH], P.axis, 1.4, colA * 0.52, false);
        g.text('0', cx, cy + cellH * 0.52, 30, 'number', {
          color: P.gloss,
          a: colA * mix(0.65, 0.42, bitsT),
        });
      }
    }

    // Subscript label below each vector.
    g.tex(`e_{${colIdx + 1}}`, cx, yTop + vecH + 44, 28, 'formula', {
      color: st.color,
      a: colA,
    });
  });

  bilingualAnchor(g, 'One-Hot Vector', '独热编码向量', 455, 765, oneHotA, {
    size: 24,
    enColor: P.cyan,
  });

  // Subtle vertical bridge separator between left & right stages.
  g.line([920, 210, 920, 745], P.axis, 1.4, Math.max(oneHotA, multiA) * 0.45, false, false, true);

  // --- RIGHT HALF: Multinomial Distribution with Coupled Probability Conservation ---
  const barAx = createAxes2D({
    x0: 1055,
    y0: 615,
    x1: 1750,
    y1: 245,
    xRange: [0, 3],
    yRange: [0, 1],
  });

  drawAxes2D(g, barAx, {
    a: multiA,
    yTicks: [0, 0.5, 1.0],
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.14,
    axisColor: P.gloss,
    main: true,
  });

  // Dashed 1.00 probability ceiling line.
  g.line([barAx.x0, barAx.py(1), barAx.x1, barAx.py(1)], P.gold, 1.6, multiA * 0.55, false, false, true);

  // Live coupled probabilities: smooth continuous wave summing strictly to 1.000 at every frame.
  const wavePhase = Math.max(0, (b.frame - 1254) / 85);
  const w1 = 0.34 + 0.22 * Math.sin(wavePhase) * phiT;
  const w2 = 0.44 + 0.18 * Math.cos(wavePhase * 1.15 + 0.6) * phiT;
  const w3 = Math.max(0.08, 1 - w1 - w2);
  const normSum = w1 + w2 + w3;
  const phis = [w1 / normSum, w2 / normSum, w3 / normSum];

  const barCenters = [1185, 1405, 1625];
  const barW = 112;

  vecKeys.forEach((key, idx) => {
    const st = CLASS_STYLES[key];
    const pVal = phis[idx];
    const barH = (barAx.y0 - barAx.py(pVal)) * Math.max(0.01, multiA);
    const bx = barCenters[idx] - barW * 0.5;
    const by = barAx.y0 - barH;

    g.gradRect([bx, by, barW, barH], st.color, st.color2, {
      dir: 'y',
      line: st.color,
      st: 1.8,
      a: multiA,
      glow: 10 * phiT,
      main: true,
    });

    // Live Arabic numeric probability readout above bar.
    g.text(pVal.toFixed(2), barCenters[idx], by - 26, 26, 'number', {
      color: P.white,
      a: multiA,
      weight: 700,
    });

    // Bottom axis formula label phi_i.
    g.tex(`\\phi_${idx + 1}`, barCenters[idx], barAx.y0 + 34, 28, 'formula', {
      color: st.color,
      a: multiA,
    });
  });

  // Live coupled 1.00 conservation ribbon bar directly underneath the histogram.
  const stackX = 1110;
  const stackW = 580;
  const stackY = 668;
  const stackH = 22;
  const stackA = multiA * Math.max(0.35, phiT);
  let curX = stackX;
  vecKeys.forEach((key, idx) => {
    const st = CLASS_STYLES[key];
    const segW = stackW * phis[idx];
    g.gradRect([curX, stackY, Math.max(4, segW - 2), stackH], st.color, st.color2, {
      dir: 'x',
      line: P.white,
      st: 1.0,
      a: stackA,
      glow: 6,
      main: true,
    });
    curX += segW;
  });

  // Exact conservation identity equation below stacked bar.
  g.tex(`\\sum_{i=1}^{k} \\textcolor{${P.green}}{\\phi_i} = \\textcolor{${P.gold}}{1}, \\qquad \\phi_i \\ge 0`, 1400, 752, 32, 'formula', {
    a: on(b, 'sumOne', 18),
    write: sumW,
    glow: 7,
  });
  bilingualAnchor(g, 'Probability Conservation', '概率归一守恒', 1400, 838, on(b, 'sumOne', 34), {
    size: 22,
    enColor: P.green,
  });
}

// ---------------------------------------------------------------------------
// s03 · l04_43_per_class_parameters_matrix  [SHOWCASE PNG #1]
// Left: single binary vector theta splitting via glowing Bezier streams into
// Center: 3 color-coded per-class vectors assembling into n x k matrix Theta,
// Right: input feature x inner-product engine yielding 3 glowing linear scores.
// ---------------------------------------------------------------------------
function draw43ParametersMatrix(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const binA = Math.max(intro * 0.45, on(b, 'binaryTheta', 38));
  const cutT = on(b, 'binaryCut', 42);
  const splitT = on(b, 'splitSoftmax', 56);
  const perT = on(b, 'perClass', 46);
  const matT = on(b, 'matrixTheta', 58);
  const dotT = on(b, 'dotProducts', 52);

  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});

  // Top centered hero matrix notation (writes cleanly at matrixTheta 1140..1188).
  g.tex(`\\textcolor{${P.gold}}{\\Theta} = \\big[\\,\\textcolor{${P.cyan}}{\\theta_\\triangle},\\; \\textcolor{${P.purple}}{\\theta_\\square},\\; \\textcolor{${P.green}}{\\theta_\\circ}\\,\\big] \\in \\mathbb{R}^{n \\times k}`, 960, 90, 40, 'formula', {
    a: on(b, 'matrixTheta', 18),
    write: on(b, 'matrixTheta', 48),
    glow: 8,
  });

  // --- LEFT ZONE: Binary Logistic Regression single vector theta ---
  const binCx = 205;
  const colY = 218;
  const colH = 356;
  const colW = 78;
  const binDim = mix(1, 0.56, matT);

  drawBracket(g, binCx - colW * 0.5 - 12, colY - 8, colY + colH + 8, 'left', {
    color: P.gold,
    a: binA * binDim,
    hook: 12,
    glow: 6,
    main: true,
  });
  drawBracket(g, binCx + colW * 0.5 + 12, colY - 8, colY + colH + 8, 'right', {
    color: P.gold,
    a: binA * binDim,
    hook: 12,
    glow: 6,
    main: true,
  });
  drawParamColumn(g, binCx, colY, colW, colH, P.gold, P.orange, {
    a: binA * binDim,
    alphas: [0.88, 0.56, 0.94, 0.70],
    glow: 9,
    main: true,
  });
  g.tex('\\theta \\in \\mathbb{R}^n', binCx, 174, 30, 'formula', {
    color: P.gold,
    a: binA * binDim,
  });

  // Mini binary half-space split illustration beneath binary theta.
  if (cutT > 0) {
    const cy = 656;
    const ca = cutT * binDim;
    g.line([125, cy + 36, 285, cy - 36], P.gold, 2.6, ca, false, true, false, 8);
    g.text('+', 162, cy - 16, 26, 'formula', {color: P.cyan, a: ca});
    g.text('−', 248, cy + 18, 26, 'formula', {color: P.coral, a: ca});
    g.text('Binary · 二分类', binCx, 728, 21, 'gloss', {color: P.gloss, a: ca * 0.9});
  }

  // --- CENTER ZONE: 3 Per-Class Vectors -> Assembling into n x k Matrix Theta ---
  // Smoothly contract spacing as matT ramps 0 -> 1 (floating-point mix, zero jump).
  const spacing = mix(174, 98, matT);
  const matCx = 870;
  const colXs = [matCx - spacing, matCx, matCx + spacing];
  const keys: readonly ClassKey[] = ['tri', 'sq', 'circ'];
  const alphasByCol: readonly (readonly number[])[] = [
    [0.92, 0.50, 0.78, 0.64],
    [0.58, 0.94, 0.68, 0.85],
    [0.74, 0.62, 0.92, 0.48],
  ];

  // Smooth glowing Bezier split streams from binary theta cleanly terminating outside the matrix bracket.
  if (splitT > 0) {
    const matLeftOuter = colXs[0] - colW * 0.5 - 24;
    keys.forEach((key, i) => {
      const st = CLASS_STYLES[key];
      const ySrc = colY + colH * (0.28 + i * 0.22);
      const yDst = colY + colH * (0.18 + i * 0.32);
      const xDst = mix(colXs[i] - colW * 0.5 - 18, matLeftOuter - 54, matT);
      g.bezier(
        [binCx + colW * 0.5 + 18, ySrc],
        [mix(binCx + 50, xDst, 0.45), ySrc + (i - 1) * 52],
        [mix(binCx + 50, xDst, 0.72), yDst],
        [xDst, yDst],
        st.color,
        {st: 2.6, a: splitT * mix(0.85, 0.42, matT), t: splitT, arrow: true, glow: 8, main: false},
      );
    });
  }

  // Paint the 3 color-coded column vectors.
  keys.forEach((key, i) => {
    const st = CLASS_STYLES[key];
    const ca = ease(perT * 1.35 - i * 0.16);
    if (ca <= 0) return;
    const cx = colXs[i];

    // Individual brackets fade out cleanly as unified outer matrix brackets close in.
    const indivA = ca * (1 - matT);
    if (indivA > 0.01) {
      drawBracket(g, cx - colW * 0.5 - 8, colY - 6, colY + colH + 6, 'left', {
        color: st.color,
        st: 2.0,
        a: indivA * 0.8,
        hook: 10,
        main: false,
      });
      drawBracket(g, cx + colW * 0.5 + 8, colY - 6, colY + colH + 6, 'right', {
        color: st.color,
        st: 2.0,
        a: indivA * 0.8,
        hook: 10,
        main: false,
      });
    }

    drawParamColumn(g, cx, colY, colW, colH, st.color, st.color2, {
      a: ca,
      alphas: alphasByCol[i],
      glow: 9,
      main: true,
    });

    // Column header symbol + class glyph with crisp 22px clearance above matrix brackets.
    drawClassGlyph(g, key, cx, 146, 12, {a: ca, fillAlpha: 0.34, st: 2.2, glow: 7});
    g.tex(`\\theta_{${st.texSym}}`, cx, 182, 26, 'formula', {color: st.color, a: ca});
  });

  // Unified outer matrix brackets + dimension tags (n rows x k cols) closing smoothly at matT.
  if (matT > 0.01) {
    const leftX = colXs[0] - colW * 0.5 - 24;
    const rightX = colXs[2] + colW * 0.5 + 24;
    drawBracket(g, leftX, colY - 14, colY + colH + 14, 'left', {
      color: P.white,
      st: 3.0,
      a: matT,
      hook: 18,
      glow: 6,
      main: true,
    });
    drawBracket(g, rightX, colY - 14, colY + colH + 14, 'right', {
      color: P.white,
      st: 3.0,
      a: matT,
      hook: 18,
      glow: 6,
      main: true,
    });
    // Row/column dimension annotations cleanly outside the brackets.
    g.tex('n', leftX - 28, colY + colH * 0.5, 28, 'formula', {color: P.gloss, a: matT});
    g.tex('k', matCx, colY + colH + 46, 28, 'formula', {color: P.gold, a: matT});
  }

  // --- RIGHT ZONE: Input Vector x & Synchronized Inner-Product Score Output ---
  if (dotT > 0.01) {
    const xVecCx = 1215;
    const xColW = 68;
    drawBracket(g, xVecCx - xColW * 0.5 - 10, colY - 8, colY + colH + 8, 'left', {
      color: P.lightCyan,
      st: 2.4,
      a: dotT,
      hook: 12,
      glow: 6,
      main: true,
    });
    drawBracket(g, xVecCx + xColW * 0.5 + 10, colY - 8, colY + colH + 8, 'right', {
      color: P.lightCyan,
      st: 2.4,
      a: dotT,
      hook: 12,
      glow: 6,
      main: true,
    });
    drawParamColumn(g, xVecCx, colY, xColW, colH, P.lightCyan, P.blue, {
      a: dotT,
      alphas: [0.78, 0.90, 0.58, 0.84],
      glow: 8,
      main: true,
    });
    g.tex('x \\in \\mathbb{R}^n', xVecCx, 174, 28, 'formula', {color: P.lightCyan, a: dotT});

    // Subtle inner-product operator dot between Theta and x.
    g.tex('^T', colXs[2] + colW * 0.5 + 48, colY + 10, 26, 'formula', {color: P.white, a: dotT});
    g.dot(1128, colY + colH * 0.5, 5.5, P.gold, dotT, false, 8);

    // Three synchronized luminous dot-product beams into 3 linear score outputs.
    const scoreX = 1515;
    const scoreYs = [278, 396, 514];
    const scoreWrite = on(b, 'dotProducts', 48);

    keys.forEach((key, i) => {
      const st = CLASS_STYLES[key];
      const sy = scoreYs[i];
      g.bezier(
        [xVecCx + xColW * 0.5 + 22, colY + colH * (0.22 + i * 0.28)],
        [1335, colY + colH * (0.22 + i * 0.28)],
        [1355, sy],
        [1415, sy],
        st.color,
        {st: 2.8, a: dotT, t: dotT, arrow: true, glow: 9, main: true},
      );

      // Luminous score pill line accent (borderless underline, zero box/glass).
      g.line([1430, sy + 36, 1790, sy + 36], st.color, 2.0, dotT * 0.65, false, true, false, 6);
      drawClassGlyph(g, key, 1452, sy, 12, {a: dotT, fillAlpha: 0.34, st: 2.2, glow: 8});
      g.tex(`\\textcolor{${st.color}}{\\theta_{${st.texSym}}^T x} = t_${i + 1}`, scoreX + 108, sy, 32, 'formula', {
        a: dotT,
        write: scoreWrite,
        glow: 6,
      });
    });

    // Summary vector note below scores.
    g.tex(`t = \\textcolor{${P.gold}}{\\Theta}^T \\textcolor{${P.lightCyan}}{x} \\in \\mathbb{R}^k`, 1605, 646, 30, 'formula', {
      a: dotT,
      glow: 6,
    });
  }

  // Bottom understated bilingual anchor.
  bilingualAnchor(g, 'Per-Class Parameter Matrix', '逐类参数矩阵与线性得分', 960, 822, Math.max(perT, matT), {
    size: 24,
    enColor: P.gold,
  });
}

// ---------------------------------------------------------------------------
// s04 · l04_44_class_halfplanes_voronoi  [CORE 3D STAGE #4A · cinema3d.ts]
// 3D perspective feature plane showing per-class zero-contour lines theta_c^T x = 0,
// moving test point x with live score pillars, and exact glowing Voronoi decision regions.
// ---------------------------------------------------------------------------
function draw44Voronoi3D(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const tiltT = on(b, 'tilt3d', 96);
  const triL = on(b, 'triPlane', 48);
  const sqCircL = on(b, 'sqCircPlanes', 54);
  const probeT = on(b, 'testPoint', 56);
  const vorT = on(b, 'voronoiFill', 72);

  // Subtle orbiting 3D camera with sweeping dramatic perspective (~61% W, ~58% H, strictly <= y=840).
  const cam = makeCam3D({
    yaw: -0.68 + 0.08 * Math.sin(b.frame / 260),
    pitch: mix(0.38, 0.31, tiltT),
    dist: 7.2,
    cx: 920,
    cy: 472,
    scale: 1320,
    target: [0, 0, 0.12],
  });

  // Top centered formula with strict phaseSwap between half-plane lines and argmax rule.
  const [phaseOut, phaseIn] = phaseSwap(on(b, 'testPoint', 60));
  g.tex(`\\textcolor{${P.cyan}}{\\theta_\\triangle^T x = 0} \\qquad \\textcolor{${P.purple}}{\\theta_\\square^T x = 0} \\qquad \\textcolor{${P.green}}{\\theta_\\circ^T x = 0}`, 960, 88, 36, 'formula', {
    a: on(b, 'triPlane', 20) * phaseOut,
    write: on(b, 'triPlane', 48),
    glow: 6,
  });
  g.tex(`\\hat{y} = \\arg\\max_{c \\in \\{1,\\dots,k\\}} \\textcolor{${P.gold}}{\\theta_c^T x}`, 960, 88, 42, 'formula', {
    a: phaseIn,
    glow: 9,
  });

  // 3D base feature plane grid [-2.2, 2.2]^2 at z = 0 (main: true).
  drawGrid3D(g, cam, {
    xRange: [-2.2, 2.2],
    yRange: [-2.2, 2.2],
    z: 0,
    stepX: 1.1,
    stepY: 1.1,
    color: P.axis,
    borderColor: P.gloss,
    a: intro * 0.28,
    borderAlpha: intro * 0.72,
    st: 1.3,
    main: true,
  });

  // 3D coordinate axes x1, x2, and subtle vertical score axis z.
  drawAxes3D(g, cam, {
    xRange: [-2.2, 2.2],
    yRange: [-2.2, 2.2],
    zRange: [0, 1.35],
    origin: [-2.2, -2.2, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.85,
    st: 2.0,
    main: true,
  });

  const x1Tip = cam.project([2.55, -2.2, 0]);
  const x2Tip = cam.project([-2.2, 2.55, 0]);
  const zTip = cam.project([-2.2, -2.2, 1.54]);
  if (x1Tip.visible) g.tex('x_1', x1Tip.x + 12, x1Tip.y, 28, 'formula', {color: P.cyan, a: intro});
  if (x2Tip.visible) g.tex('x_2', x2Tip.x - 14, x2Tip.y, 28, 'formula', {color: P.cyan, a: intro});
  if (zTip.visible) g.tex('\\theta_c^T x', zTip.x, zTip.y, 24, 'formula', {color: P.gold, a: intro * Math.max(0.25, probeT)});

  // Exact analytical Voronoi regions projected onto z = 0.01 (bloom cleanly at voronoiFill).
  const keys: readonly ClassKey[] = ['tri', 'sq', 'circ'];
  if (vorT > 0.01) {
    for (const key of keys) {
      const st = CLASS_STYLES[key];
      const poly2d = voronoiRegion2D(key, 2.2);
      const pts: Point[] = [];
      for (const [vx, vy] of poly2d) {
        const pr = cam.project([vx, vy, 0.01]);
        if (pr.visible) pts.push([pr.x, pr.y]);
      }
      if (pts.length >= 3) {
        g.poly(pts, {
          fill: st.color,
          fill2: st.color2,
          line: st.color,
          st: 1.6,
          a: vorT * 0.88,
          fillAlpha: 0.25,
          glow: 6,
          main: true,
        });
      }
    }

    // Crisp luminous pairwise Voronoi boundary rays meeting at the exact triple junction.
    const rays: readonly (readonly [ClassKey, ClassKey, ClassKey])[] = [
      ['tri', 'sq', 'circ'],
      ['sq', 'circ', 'tri'],
      ['circ', 'tri', 'sq'],
    ];
    for (const [aK, bK, cK] of rays) {
      const [p0, p1] = pairwiseBoundaryRay(aK, bK, cK, 2.2);
      const q0 = cam.project([p0[0], p0[1], 0.03]);
      const q1 = cam.project([p1[0], p1[1], 0.03]);
      if (q0.visible && q1.visible) {
        g.line(
          [q0.x, q0.y, mix(q0.x, q1.x, vorT), mix(q0.y, q1.y, vorT)],
          P.white,
          3.0,
          vorT * 0.92,
          false,
          true,
          false,
          10,
        );
      }
    }
    const tj = cam.project([TRIPLE_JUNCTION[0], TRIPLE_JUNCTION[1], 0.04]);
    if (tj.visible) {
      drawGlowDot(g, tj.x, tj.y, 7.5, P.gold, {a: vorT, glow: 14});
    }
  }

  // Per-class zero-contour half-plane lines theta_c^T x = 0 & normal arrows.
  const lineSpecs: readonly {key: ClassKey; t: number; anchor: Vec2}[] = [
    {key: 'tri', t: triL, anchor: [-0.08, 0.08]},
    {key: 'sq', t: sqCircL, anchor: [0.06, 0.06]},
    {key: 'circ', t: ease(sqCircL * 1.25 - 0.25), anchor: [0.0, 0.11]},
  ];
  for (const spec of lineSpecs) {
    if (spec.t <= 0.01) continue;
    const th = THETA_2D[spec.key];
    const st = CLASS_STYLES[spec.key];
    const seg = clipLineToSquare(th[0], th[1], th[2], 2.2);
    const fadeBack = mix(1.0, 0.28, vorT);
    if (seg) {
      const [p0, p1] = seg;
      const pts3: Vec3[] = [];
      for (let i = 0; i <= 24; i++) {
        const f = (i / 24) * spec.t;
        pts3.push([mix(p0[0], p1[0], f), mix(p0[1], p1[1], f), 0.025]);
      }
      drawCurve3D(g, cam, pts3, st.color, {
        st: 2.8,
        a: spec.t * fadeBack,
        dashed: vorT > 0.35,
        glow: 9 * fadeBack,
        main: true,
      });

      // Normal vector arrow indicating the positive half-plane side.
      const mx = (p0[0] + p1[0]) * 0.5;
      const my = (p0[1] + p1[1]) * 0.5;
      const len = Math.hypot(th[0], th[1]) || 1;
      const nx = (th[0] / len) * 0.65 * spec.t;
      const ny = (th[1] / len) * 0.65 * spec.t;
      const a0 = cam.project([mx, my, 0.03]);
      const a1 = cam.project([mx + nx, my + ny, 0.03]);
      if (a0.visible && a1.visible) {
        g.line([a0.x, a0.y, a1.x, a1.y], st.color, 3.0, spec.t * fadeBack, true, false, false, 8);
      }
    }
  }

  // Class data clouds resting cleanly on the 3D ground plane (z = 0.04).
  const clouds3: readonly {key: ClassKey; pts: readonly Vec2[]}[] = [
    {key: 'tri', pts: TRI_POINTS},
    {key: 'sq', pts: SQ_POINTS},
    {key: 'circ', pts: CIRC_POINTS},
  ];
  for (const cl of clouds3) {
    for (const [x, y] of cl.pts) {
      const pr = cam.project([x, y, 0.04]);
      if (pr.visible) {
        drawClassGlyph(g, cl.key, pr.x, pr.y, 8.5, {
          a: intro * mix(0.68, 0.92, vorT),
          fillAlpha: 0.34,
          st: 2.0,
          glow: 6,
        });
      }
    }
  }

  // Moving golden test point x gliding across the 3D plane with live 3D score pillars!
  if (probeT > 0.01) {
    const u = ease((b.frame - 894) / 360);
    // Smooth trajectory: starts in triangle territory -> sweeps into square -> settles near square-circle.
    const px = mix(-1.25, 1.32, u) * Math.cos(u * 0.35);
    const py = mix(1.05, 0.92, u) - 0.55 * Math.sin(u * Math.PI);
    const ptProj = cam.project([px, py, 0.05]);
    if (ptProj.visible) {
      drawRing(g, ptProj.x, ptProj.y, 14, P.gold, {st: 2.6, a: probeT, glow: 10});
      drawGlowDot(g, ptProj.x, ptProj.y, 5.5, P.gold, {a: probeT, glow: 12});
    }

    // Three slender 3D score pillars next to x showing real-time inner products theta_c^T x!
    const offsets: readonly Vec2[] = [[-0.22, 0.14], [0.22, 0.14], [0.0, -0.22]];
    const scores = keys.map(k => linearScore(THETA_2D[k], px, py));
    const maxScore = Math.max(...scores);

    keys.forEach((key, i) => {
      const st = CLASS_STYLES[key];
      const sc = scores[i];
      const hZ = Math.max(0.06, (sc + 1.8) * 0.30);
      const bx = px + offsets[i][0];
      const by = py + offsets[i][1];
      const pBase = cam.project([bx, by, 0.04]);
      const pTop = cam.project([bx, by, hZ]);
      const winBoost = ease(1 - Math.abs(sc - maxScore) * 1.4);
      if (pBase.visible && pTop.visible) {
        g.line([pBase.x, pBase.y, pTop.x, pTop.y], st.color, mix(4.5, 7.5, winBoost), probeT * mix(0.55, 1, winBoost), false, false, false, mix(4, 14, winBoost));
        drawGlowDot(g, pTop.x, pTop.y, mix(4, 6.5, winBoost), st.color, {a: probeT, glow: 10});
      }
    });

    // Right-side clean floating live score readout for x (borderless, crisp spacing).
    const rx = 1665;
    g.tex('x', rx, 240, 28, 'formula', {color: P.gold, a: probeT});
    keys.forEach((key, i) => {
      const st = CLASS_STYLES[key];
      const sc = scores[i];
      const ry = 310 + i * 74;
      const winBoost = ease(1 - Math.abs(sc - maxScore) * 1.4);
      drawClassGlyph(g, key, rx - 108, ry, 11, {a: probeT * mix(0.55, 1, winBoost), fillAlpha: 0.35, st: 2.2, glow: 8 * winBoost});
      g.text((sc >= 0 ? '+' : '') + sc.toFixed(2), rx + 18, ry, 28, 'number', {
        color: st.color,
        a: probeT * mix(0.55, 1, winBoost),
        weight: winBoost > 0.5 ? 700 : 400,
      });
    });
  }

  // Bottom understated bilingual anchor.
  bilingualAnchor(g, 'Linear Decision Regions', '线性半平面与 Voronoi 领地', 960, 838, intro, {
    size: 24,
    enColor: P.gold,
  });
}

// ---------------------------------------------------------------------------
// s05 · l04_45_two_issues_with_raw_logits
// Left: mini Voronoi map with golden test point x inside the square region.
// Right: signed raw logit bars (+1.9, +0.2, -0.7; sum = +1.4 != 1) with coral diagnostics.
// ---------------------------------------------------------------------------
function draw45RawLogits(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const sendT = on(b, 'sendX', 44);
  const valT = on(b, 'logitsVal', 54);
  const spaceT = on(b, 'logitSpace', 42);
  const iss1 = on(b, 'issue1', 46);
  const iss2 = on(b, 'issue2', 46);

  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});

  // Top centered formula.
  g.tex(`t_c = \\theta_c^T x \\in (-\\infty, +\\infty)`, 960, 88, 40, 'formula', {
    a: on(b, 'sendX', 18),
    write: on(b, 'sendX', 42),
    glow: 7,
  });

  // --- LEFT HALF: Crisp 2D Voronoi map with glowing test point x ---
  const mapAx = createAxes2D({
    x0: 130,
    y0: 688,
    x1: 690,
    y1: 206,
    xRange: [-2.2, 2.2],
    yRange: [-2.2, 2.2],
  });

  // Three translucent Voronoi territories (seamless visual continuity from Scene 44).
  const mapKeys: readonly ClassKey[] = ['tri', 'sq', 'circ'];
  for (const key of mapKeys) {
    const st = CLASS_STYLES[key];
    const poly = voronoiRegion2D(key, 2.2);
    g.poly(
      poly.map(([vx, vy]): Point => [mapAx.px(vx), mapAx.py(vy)]),
      {fill: st.color, fill2: st.color2, line: st.color, st: 1.4, a: intro * 0.78, fillAlpha: 0.18, main: true},
    );
  }
  const rays: readonly (readonly [ClassKey, ClassKey, ClassKey])[] = [
    ['tri', 'sq', 'circ'],
    ['sq', 'circ', 'tri'],
    ['circ', 'tri', 'sq'],
  ];
  for (const [aK, bK, cK] of rays) {
    const [p0, p1] = pairwiseBoundaryRay(aK, bK, cK, 2.2);
    g.line([mapAx.px(p0[0]), mapAx.py(p0[1]), mapAx.px(p1[0]), mapAx.py(p1[1])], P.white, 2.0, intro * 0.75, false, true);
  }
  // Class icons inside each territory.
  drawClassGlyph(g, 'tri', mapAx.px(-1.25), mapAx.py(1.15), 14, {a: intro * 0.85, fillAlpha: 0.3});
  drawClassGlyph(g, 'sq', mapAx.px(1.25), mapAx.py(1.35), 14, {a: intro * 0.85, fillAlpha: 0.3});
  drawClassGlyph(g, 'circ', mapAx.px(0.05), mapAx.py(-1.25), 14, {a: intro * 0.85, fillAlpha: 0.3});

  // Golden test point x pulsing inside the square territory.
  const tx = mapAx.px(1.15);
  const ty = mapAx.py(0.55);
  const pulse = 1 + 0.14 * Math.sin(b.frame / 18);
  drawRing(g, tx, ty, 16 * pulse, P.gold, {st: 2.4, a: sendT * 0.85, glow: 10});
  drawGlowDot(g, tx, ty, 7, P.gold, {a: sendT, glow: 14});
  g.tex('x', tx - 30, ty - 24, 30, 'formula', {color: P.gold, a: sendT});

  // Sleek Bezier signal bundle from x across to the logit chart.
  g.bezier([tx + 18, ty], [760, ty], [800, 440], [885, 440], P.gold, {
    st: 2.6,
    a: valT * 0.82,
    t: valT,
    arrow: true,
    glow: 9,
  });

  // --- RIGHT HALF: Signed Raw Logit Space Bar Chart ---
  const ax = createAxes2D({
    x0: 965,
    y0: 686,
    x1: 1755,
    y1: 206,
    xRange: [0, 3],
    yRange: [-1.5, 2.5],
  });

  // Faint legal probability interval [0, 1] band in soft green so out-of-range violations pop immediately.
  const y0Px = ax.py(0);
  const y1Px = ax.py(1);
  g.gradRect([ax.x0, y1Px, ax.x1 - ax.x0, y0Px - y1Px], P.green, P.lightCyan, {
    dir: 'x',
    line: P.green,
    st: 1.0,
    a: intro * 0.14,
    main: false,
  });
  g.line([ax.x0, y1Px, ax.x1, y1Px], P.green, 1.5, intro * 0.65, false, false, true);
  g.text('[0, 1]', ax.x1 + 42, (y0Px + y1Px) * 0.5, 21, 'number', {color: P.green, a: intro * 0.85});

  drawAxes2D(g, ax, {
    a: intro,
    yTicks: [-1, 0, 1, 2],
    yFmt: v => (v > 0 ? `+${v}` : String(v)),
    gridAlpha: 0.13,
    axisColor: P.gloss,
    main: true,
  });

  // Strong crisp zero baseline.
  g.line([ax.x0, y0Px, ax.x1 + 14, y0Px], P.white, 2.2, intro * 0.88, false, true);

  // Three signed logit bars: Square +1.9, Circle +0.2, Triangle -0.7.
  const barXs = [1105, 1345, 1585];
  const barW = 122;

  SOFTMAX_EXAMPLE.forEach((row, i) => {
    const st = CLASS_STYLES[row.key];
    const localT = ease(valT * 1.4 - i * 0.18);
    const v = row.logit * localT;
    const pyVal = ax.py(v);
    const rectY = Math.min(y0Px, pyVal);
    const rectH = Math.max(2, Math.abs(pyVal - y0Px));

    g.gradRect([barXs[i] - barW * 0.5, rectY, barW, rectH], st.color, st.color2, {
      dir: 'y',
      line: st.color,
      st: 1.8,
      a: localT,
      glow: 9,
      main: true,
    });

    // Numeric value above positive bars, below negative bars.
    const valY = row.logit >= 0 ? rectY - 26 : rectY + rectH + 26;
    g.text(row.logitText, barXs[i], valY, 27, 'number', {
      color: P.white,
      a: localT,
      weight: 700,
    });

    // Class icon + t_c label placed cleanly near the opposite side of zero or top/bottom.
    const lblY = row.logit >= 0 ? y0Px + 34 : y0Px - 32;
    g.tex(`t_{${st.texSym}}`, barXs[i], lblY, 26, 'formula', {color: st.color, a: localT});
  });

  // Coral Issue #1 diagnostics: > 1 overshoot on +1.9 and < 0 plunge on -0.7!
  if (iss1 > 0.01) {
    // Overshoot bracket above y = 1 for Square (+1.9)
    const sqTop = ax.py(1.9);
    g.line([barXs[0] + barW * 0.5 + 16, sqTop, barXs[0] + barW * 0.5 + 16, y1Px], P.coral, 3.0, iss1, false, false, false, 10);
    g.text('> 1', barXs[0] + barW * 0.5 + 48, (sqTop + y1Px) * 0.5, 24, 'number', {color: P.coral, a: iss1, weight: 700});

    // Negative plunge bracket below y = 0 for Triangle (-0.7)
    const triBot = ax.py(-0.7);
    g.line([barXs[2] + barW * 0.5 + 16, y0Px, barXs[2] + barW * 0.5 + 16, triBot], P.coral, 3.0, iss1, false, false, false, 10);
    g.text('< 0', barXs[2] + barW * 0.5 + 48, (y0Px + triBot) * 0.5, 24, 'number', {color: P.coral, a: iss1, weight: 700});

    g.tex(`\\textcolor{${P.coral}}{t_c \\notin [0, 1]}`, 1440, 162, 30, 'formula', {
      a: iss1,
      write: on(b, 'issue1', 42),
      glow: 8,
    });
  }

  // Coral Issue #2 diagnostic: sum = +1.4 != 1 right beneath the chart.
  if (iss2 > 0.01) {
    g.tex(`\\textcolor{${P.coral}}{\\sum_{c=1}^{3} t_c = 1.9 + 0.2 - 0.7 = ${SOFTMAX_LOGIT_SUM.toFixed(1)} \\neq 1}`, 1355, 756, 30, 'formula', {
      a: iss2,
      write: on(b, 'issue2', 42),
      glow: 8,
    });
  }

  // Bottom understated bilingual anchor (left-centered under Voronoi map so it never crowds Issue #2).
  bilingualAnchor(g, 'Logit Space', '原始实数得分空间', 410, 756, Math.max(intro * 0.5, spaceT), {
    size: 24,
    enColor: P.gold,
  });
  bilingualAnchor(g, 'Not Valid Probabilities', '越界且和不为 1', 960, 840, iss1, {
    size: 23,
    enColor: P.coral,
  });
}

// ---------------------------------------------------------------------------
// s06 · l04_46_exp_and_normalize_softmax  [SHOWCASE PNG #2 & CORE 3D STAGE #4B]
// Left: 3-stage Softmax Prism (Logits -> exp(t_c) -> Normalize phi_i) connected by luminous zoomRibbons.
// Right: cinema3d.ts 3D Probability Simplex Delta^2 with positive-octant projection ray onto p_hat.
// ---------------------------------------------------------------------------
function draw46SoftmaxSimplex3D(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const expT = on(b, 'stepExp', 54);
  const spreadT = on(b, 'posSpread', 46);
  const normT = on(b, 'stepNorm', 54);
  const probT = on(b, 'probVec', 48);
  const simpT = on(b, 'simplex3d', 64);

  // Top hero formula: phaseSwap cleanly from exp(t_c) > 0 to full Softmax equation at stepNorm.
  const [fOut, fIn] = phaseSwap(on(b, 'stepNorm', 64));
  g.tex(`\\textcolor{${P.gold}}{e^{t_c}} = \\exp(\\textcolor{${P.gold}}{\\theta_c^T x}) > 0`, 960, 88, 42, 'formula', {
    a: on(b, 'stepExp', 20) * fOut,
    write: on(b, 'stepExp', 48),
    glow: 8,
  });
  g.tex(`\\textcolor{${P.green}}{\\phi_i} = \\frac{\\exp(\\textcolor{${P.gold}}{\\theta_i^T x})}{\\sum_{j=1}^{k} \\exp(\\textcolor{${P.gold}}{\\theta_j^T x})}`, 960, 92, 44, 'formula', {
    a: fIn,
    write: on(b, 'stepNorm', 54),
    glow: 9,
  });

  // =========================================================================
  // LEFT HALF: 3-Stage Luminous Softmax Prism (Logits -> exp -> Normalize)
  // =========================================================================
  const col1X = 110; // Logits (w = 220)
  const col2X = 435; // Exp    (w = 220)
  const col3X = 760; // Prob   (w = 220)
  const colW = 220;
  const baseZero1 = 595; // Zero line for signed logits
  const baseZero2 = 688; // Zero line for strictly positive exp & probs
  const bW = 54;
  const bOffs = [38, 110, 182];

  // Stage 1: Raw Logits (+1.9, +0.2, -0.7)
  g.line([col1X, baseZero1, col1X + colW, baseZero1], P.gloss, 2.0, intro * 0.85, false, true);
  g.tex('t_c', col1X + colW * 0.5, 240, 30, 'formula', {color: P.gloss, a: intro});
  SOFTMAX_EXAMPLE.forEach((row, i) => {
    const st = CLASS_STYLES[row.key];
    const h = row.logit * 96;
    const y = h >= 0 ? baseZero1 - h : baseZero1;
    g.gradRect([col1X + bOffs[i] - bW * 0.5, y, bW, Math.max(4, Math.abs(h))], st.color, st.color2, {
      dir: 'y',
      line: st.color,
      st: 1.5,
      a: intro,
      glow: 6,
      main: true,
    });
    const ty = h >= 0 ? y - 20 : y + Math.abs(h) + 20;
    g.text(row.logitText, col1X + bOffs[i], ty, 20, 'number', {color: P.white, a: intro * 0.92});
  });

  // Luminous Prism Beam 1: Logits -> exp(t_c) with subtle translucent light-cone prism
  if (expT > 0.01) {
    g.poly(
      [
        [col1X + colW + 4, 412],
        [col2X - 4, 344],
        [col2X - 4, 684],
        [col1X + colW + 4, 656],
      ],
      {fill: P.gold, fill2: P.orange, line: P.gold, st: 1.0, a: expT * 0.36, fillAlpha: 0.14, main: false},
    );
    g.bezier([col1X + colW + 10, 480], [col1X + colW + 48, 480], [col2X - 48, 480], [col2X - 10, 480], P.gold, {
      st: 3.2,
      a: expT,
      t: expT,
      arrow: true,
      glow: 10,
      main: false,
    });
    g.tex('e^{(\\cdot)}', (col1X + colW + col2X) * 0.5, 438, 28, 'formula', {color: P.gold, a: expT});
  }

  // Stage 2: Positive Exponentials (6.69, 1.22, 0.50) strictly > 0!
  if (expT > 0.01) {
    g.line([col2X, baseZero2, col2X + colW, baseZero2], P.gold, 2.0, expT * 0.88, false, true);
    g.tex('\\exp(t_c) > 0', col2X + colW * 0.5, 240, 28, 'formula', {color: P.gold, a: expT});
    SOFTMAX_EXAMPLE.forEach((row, i) => {
      const st = CLASS_STYLES[row.key];
      const h = (row.expVal / 7.2) * 355 * expT;
      const y = baseZero2 - h;
      g.gradRect([col2X + bOffs[i] - bW * 0.5, y, bW, Math.max(4, h)], st.color, st.color2, {
        dir: 'y',
        line: st.color,
        st: 1.6,
        a: expT,
        glow: 10 * Math.max(0.5, spreadT),
        main: true,
      });
      g.text(row.expText, col2X + bOffs[i], y - 20, 20, 'number', {color: P.white, a: expT});
    });
    g.tex(`Z = ${SOFTMAX_EXP_SUM.toFixed(2)}`, col2X + colW * 0.5, baseZero2 + 36, 24, 'formula', {
      color: P.gold,
      a: Math.max(expT * 0.5, normT),
    });
  }

  // Luminous Prism Beam 2: exp(t_c) -> Normalize / Z with subtle translucent light-cone prism
  if (normT > 0.01) {
    g.poly(
      [
        [col2X + colW + 4, 344],
        [col3X - 4, 405],
        [col3X - 4, 684],
        [col2X + colW + 4, 684],
      ],
      {fill: P.green, fill2: P.lightCyan, line: P.green, st: 1.0, a: normT * 0.36, fillAlpha: 0.14, main: false},
    );
    g.bezier([col2X + colW + 10, 480], [col2X + colW + 48, 480], [col3X - 48, 480], [col3X - 10, 480], P.green, {
      st: 3.2,
      a: normT,
      t: normT,
      arrow: true,
      glow: 10,
      main: false,
    });
    g.tex('\\div Z', (col2X + colW + col3X) * 0.5, 438, 28, 'formula', {color: P.green, a: normT});
  }

  // Stage 3: Normalized Probabilities (0.80, 0.14, 0.06), sum = 1.00
  if (normT > 0.01) {
    const ceilingY = baseZero2 - 355;
    g.line([col3X, baseZero2, col3X + colW, baseZero2], P.green, 2.0, normT * 0.88, false, true);
    g.line([col3X, ceilingY, col3X + colW, ceilingY], P.green, 1.4, normT * 0.55, false, false, true);
    g.text('1.0', col3X + colW + 24, ceilingY, 20, 'number', {color: P.green, a: normT * 0.85});
    g.tex('\\phi_i \\in (0, 1)', col3X + colW * 0.5, 240, 28, 'formula', {color: P.green, a: normT});

    SOFTMAX_EXAMPLE.forEach((row, i) => {
      const st = CLASS_STYLES[row.key];
      const h = row.prob * 355 * normT;
      const y = baseZero2 - h;
      g.gradRect([col3X + bOffs[i] - bW * 0.5, y, bW, Math.max(4, h)], st.color, st.color2, {
        dir: 'y',
        line: P.white,
        st: 1.5,
        a: normT,
        glow: 11 * Math.max(0.5, probT),
        main: true,
      });
      g.text(row.probText, col3X + bOffs[i], y - 20, 20, 'number', {
        color: P.white,
        a: normT,
        weight: 700,
      });
    });

    g.tex(`\\sum \\phi_i = 1.00`, col3X + colW * 0.5, baseZero2 + 36, 24, 'formula', {
      color: P.green,
      a: normT,
    });
  }

  // =========================================================================
  // RIGHT HALF: cinema3d.ts 3D Probability Simplex Delta^2 & Projection Ray
  // =========================================================================
  const cam = makeCam3D({
    yaw: -0.78 + 0.14 * Math.sin(b.frame / 260),
    pitch: 0.42,
    dist: 4.55,
    cx: 1475,
    cy: 498,
    scale: 880,
    target: [0.36, 0.36, 0.32],
  });

  const simpA = Math.max(intro * 0.55, normT);

  // Positive octant 3D axes [0, 1.38]^3
  drawAxes3D(g, cam, {
    xRange: [0, 1.38],
    yRange: [0, 1.38],
    zRange: [0, 1.38],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.gloss,
    a: simpA * 0.85,
    st: 2.0,
    main: true,
  });

  // Colored positive-axis tip labels cleanly offset from vertices.
  const axX = cam.project([1.62, 0, 0]);
  const axY = cam.project([0, 1.62, 0]);
  const axZ = cam.project([0, 0, 1.56]);
  if (axX.visible) g.tex('\\phi_\\triangle', axX.x + 14, axX.y, 26, 'formula', {color: P.cyan, a: simpA});
  if (axY.visible) g.tex('\\phi_\\square', axY.x - 18, axY.y - 6, 26, 'formula', {color: P.purple, a: simpA});
  if (axZ.visible) g.tex('\\phi_\\circ', axZ.x, axZ.y - 6, 26, 'formula', {color: P.green, a: simpA});

  // Translucent glowing 3D Probability Simplex Delta^2 triangle spanned by (1,0,0), (0,1,0), (0,0,1).
  // Parameterized cleanly on u in [0,1], v in [0,1] via (u*(1-v), (1-u)*(1-v), v).
  drawSurface3D(
    g,
    cam,
    (u, v): Vec3 => [u * (1 - v), (1 - u) * (1 - v), v],
    [0, 1],
    [0, 1],
    {
      nu: 12,
      nv: 12,
      color: P.green,
      color2: P.lightCyan,
      wireColor: P.lightCyan,
      wireSt: 0.65,
      a: simpA * mix(0.28, 0.44, simpT),
      shadeStrength: 0.35,
      main: true,
    },
  );

  // Crisp glowing perimeter triangle edges of Delta^2.
  const v1: Vec3 = [1, 0, 0];
  const v2: Vec3 = [0, 1, 0];
  const v3: Vec3 = [0, 0, 1];
  drawCurve3D(g, cam, [v1, v2, v3, v1], P.green, {st: 3.0, a: simpA * 0.95, glow: 10, main: true});

  // Simplex vertex dots + crisp coordinate annotations.
  const verts: readonly {p: Vec3; col: string; lbl: string; dx: number; dy: number}[] = [
    {p: v1, col: P.cyan, lbl: '(1,0,0)', dx: 34, dy: 24},
    {p: v2, col: P.purple, lbl: '(0,1,0)', dx: -38, dy: 24},
    {p: v3, col: P.green, lbl: '(0,0,1)', dx: 54, dy: -10},
  ];
  for (const vt of verts) {
    const pr = cam.project(vt.p);
    if (pr.visible) {
      drawGlowDot(g, pr.x, pr.y, 6.5, vt.col, {a: simpA, glow: 10});
      g.text(vt.lbl, pr.x + vt.dx, pr.y + vt.dy, 20, 'number', {color: vt.col, a: simpA * 0.92});
    }
  }

  // Unnormalized positive exponential vector in the positive octant -> projected onto Delta^2!
  // Coordinates aligned with (phi_tri=0.06, phi_sq=0.80, phi_circ=0.14).
  const pSimplex: Vec3 = [0.06, 0.80, 0.14];
  const pRawExp: Vec3 = [0.06 * 1.65, 0.80 * 1.65, 0.14 * 1.65]; // outside simplex in positive octant

  const prOrig = cam.project([0, 0, 0]);
  const prExp = cam.project(pRawExp);
  const prSimp = cam.project(pSimplex);

  if (expT > 0.05 && prOrig.visible && prExp.visible && prSimp.visible) {
    // Dashed ray from origin through the simplex out to exp(t) in positive octant.
    g.line([prOrig.x, prOrig.y, prExp.x, prExp.y], P.gold, 2.2, expT * 0.72, false, false, true, 6);
    drawGlowDot(g, prExp.x, prExp.y, 7.5, P.gold, {a: expT, glow: 14});
    g.tex('e^t', prExp.x - 32, prExp.y - 24, 24, 'formula', {color: P.gold, a: expT});

    // Animated projection beam collapsing e^t onto p_hat on Delta^2!
    if (normT > 0.01) {
      const curX = mix(prExp.x, prSimp.x, normT);
      const curY = mix(prExp.y, prSimp.y, normT);
      g.line([prExp.x, prExp.y, curX, curY], P.green, 3.4, normT, true, false, false, 12);

      const landT = Math.max(ease((normT - 0.55) / 0.45), simpT);
      if (landT > 0.01) {
        drawRing(g, prSimp.x, prSimp.y, 15 * (1 + 0.12 * Math.sin(b.frame / 16)), P.gold, {
          st: 2.6,
          a: landT,
          glow: 12,
        });
        drawGlowDot(g, prSimp.x, prSimp.y, 7, P.green, {a: landT, glow: 14});
        // Crisp leader callout placing p_hat in Delta^2 on pure black velvet outside the simplex mesh!
        const lblX = prSimp.x - 102;
        const lblY = prSimp.y - 165;
        g.line([prSimp.x - 8, prSimp.y - 18, lblX + 26, lblY + 24], P.gold, 1.8, landT * 0.82, false, false, true, 6);
        g.tex('\\hat{p} \\in \\Delta^2', lblX, lblY, 28, 'formula', {
          color: P.gold,
          a: landT,
          glow: 8,
        });
      }
    }
  }

  // Bottom understated bilingual anchors.
  bilingualAnchor(g, 'exp & Normalize', '指数保正与归一', 540, 836, Math.max(expT, normT), {
    size: 23,
    enColor: P.gold,
  });
  bilingualAnchor(g, 'Probability Simplex', '三维概率单纯形', 1475, 836, simpA, {
    size: 23,
    enColor: P.green,
  });
}

// ---------------------------------------------------------------------------
// s07 · l04_47_multinomial_as_exp_family
// Top: canonical Exponential Family template.
// Left: 5-row Multinomial anatomy (phi_k, T(y) in R^{k-1}, b(y)=1, eta_i, a(eta)) + k-1 DOF bar.
// Right: 3-step algebraic inversion pipeline landing squarely on the Softmax formula.
// ---------------------------------------------------------------------------
function draw47MultinomialExpFamily(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const glmT = on(b, 'glmTitle', 48);
  const phiKT = on(b, 'phiK', 42);
  const suffT = on(b, 'suffStat', 42);
  const baseT = on(b, 'baseB', 36);
  const etaT = on(b, 'natEta', 48);
  const invT = on(b, 'invertSoftmax', 48);
  const logPT = on(b, 'logPart', 48);

  breatheCam(g, b, {ampScale: 0.004, ampY: 1.6});

  // Top hero Exponential Family template (color-coded for instant visual mapping).
  g.tex(`p(y;\\eta) = \\textcolor{${P.gloss}}{b(y)}\\exp\\!\\big(\\textcolor{${P.cyan}}{\\eta^T}\\textcolor{${P.green}}{T(y)} - \\textcolor{${P.purple}}{a(\\eta)}\\big)`, 960, 88, 42, 'formula', {
    a: Math.max(intro * 0.4, on(b, 'glmTitle', 18)),
    write: glmT,
    glow: 8,
  });
  g.line([140, 148, 1780, 148], P.axis, 1.2, Math.max(intro * 0.3, glmT) * 0.45, false, true);

  // --- LEFT COLUMN (x: 110..955): Multinomial Exponential Family Anatomy ---
  // Left glowing vertical accent spine (main: true).
  g.line([112, 195, 112, 760], P.cyan, 2.4, Math.max(intro * 0.35, phiKT) * 0.65, false, true, false, 6);

  // Row 1 (y = 225): phi_k = 1 - sum_{i=1}^{k-1} phi_i + k-1 free DOF bar!
  if (phiKT > 0.01) {
    g.dot(112, 224, 5.5, P.gold, phiKT, false, 8);
    g.tex(
      `\\phi_k = 1 - \\sum_{i=1}^{k-1} \\phi_i`,
      148,
      224,
      30,
      'formula',
      {color: P.white, a: phiKT, align: 'left', write: phiKT},
    );
    // Compact k-1 free + 1 locked remainder bar next to Row 1 (x: 560..920).
    const barX = 565;
    const barY = 212;
    const barH = 22;
    g.gradRect([barX, barY, 122, barH], P.cyan, P.blue, {dir: 'x', line: P.white, st: 1, a: phiKT, main: true});
    g.gradRect([barX + 126, barY, 112, barH], P.purple, P.magenta, {dir: 'x', line: P.white, st: 1, a: phiKT, main: true});
    g.rect([barX + 244, barY, 108, barH], P.gold, 1.8, phiKT * 0.9, true, true);
    g.tex('k-1', barX + 118, barY + 40, 21, 'formula', {color: P.cyan, a: phiKT});
    g.tex('\\phi_k', barX + 298, barY + 40, 21, 'formula', {color: P.gold, a: phiKT});
  }

  // Row 2 (y = 345): (T(y))_i = 1{y = i} in R^{k-1}
  if (suffT > 0.01) {
    g.dot(112, 345, 5.5, P.green, suffT, false, 8);
    g.tex(
      `\\textcolor{${P.green}}{(T(y))_i} = \\mathbf{1}\\{y = i\\} \\in \\mathbb{R}^{k-1}, \\quad T(k) = \\vec{0}`,
      148,
      345,
      30,
      'formula',
      {a: suffT, align: 'left', write: suffT},
    );
  }

  // Row 3 (y = 455): b(y) = 1
  if (baseT > 0.01) {
    g.dot(112, 455, 5.5, P.gloss, baseT, false, 6);
    g.tex(
      `\\textcolor{${P.gloss}}{b(y)} = 1`,
      148,
      455,
      32,
      'formula',
      {a: baseT, align: 'left', write: baseT},
    );
  }

  // Row 4 (y = 575): eta_i = log(phi_i / phi_k), eta_k = 0
  if (etaT > 0.01) {
    g.dot(112, 575, 6.0, P.cyan, etaT, false, 10);
    g.tex(
      `\\textcolor{${P.cyan}}{\\eta_i} = \\log\\frac{\\phi_i}{\\phi_k} \\; (i=1,\\dots,k-1), \\quad \\textcolor{${P.gold}}{\\eta_k \\triangleq 0}`,
      148,
      575,
      30,
      'formula',
      {a: etaT, align: 'left', write: etaT, glow: 6},
    );
  }

  // Row 5 (y = 710): a(eta) = log(1 + sum_{j=1}^{k-1} e^{eta_j})
  if (logPT > 0.01) {
    g.dot(112, 710, 6.0, P.purple, logPT, false, 10);
    g.tex(
      `\\textcolor{${P.purple}}{a(\\eta)} = \\log\\!\\left(1 + \\sum_{j=1}^{k-1} e^{\\textcolor{${P.cyan}}{\\eta_j}}\\right)`,
      148,
      710,
      32,
      'formula',
      {a: logPT, align: 'left', write: logPT, glow: 6},
    );
  }

  // --- RIGHT COLUMN (x: 1085..1825): Algebraic Inversion -> Softmax ---
  const rCx = 1455;
  const stepAT = on(b, 'natEta', 48, 96); // starts at 1512, finishes at 1560 (well before stableFrame 1660)

  // Flowing curved bridge from Row 4 (eta_i) over to the right inversion column.
  if (stepAT > 0.01) {
    g.bezier([935, 575], [1025, 575], [1025, 285], [1145, 285], P.cyan, {
      st: 2.6,
      a: stepAT * 0.85,
      t: stepAT,
      arrow: true,
      glow: 8,
      main: true,
    });
    g.tex(
      `\\phi_i = \\phi_k \\, e^{\\textcolor{${P.cyan}}{\\eta_i}} \\quad (i=1,\\dots,k)`,
      rCx,
      285,
      32,
      'formula',
      {a: stepAT, write: stepAT, glow: 6},
    );
  }

  // Step B: Summing over j = 1..k gives phi_k = 1 / sum e^{eta_j}.
  if (invT > 0.01) {
    g.line([rCx, 338, rCx, 405], P.gold, 2.4, invT, true, false, false, 8);
    g.tex(
      `\\sum_{j=1}^{k} \\phi_j = 1 \\;\\Longrightarrow\\; \\phi_k = \\frac{1}{\\sum_{j=1}^{k} e^{\\textcolor{${P.cyan}}{\\eta_j}}}`,
      rCx,
      462,
      31,
      'formula',
      {a: invT, write: invT, glow: 6},
    );

    // Step C: Final Softmax highlight frame (crisp glowing hairline rectangle, zero glass fill).
    const boxT = on(b, 'invertSoftmax', 48, 72);
    if (boxT > 0.01) {
      g.line([rCx, 526, rCx, 588], P.green, 2.6, boxT, true, false, false, 10);
      g.rect([1130, 598, 650, 152], P.green, 2.4, boxT * 0.92, true, false, 12);
      g.tex(
        `\\textcolor{${P.green}}{\\phi_i} = \\frac{e^{\\textcolor{${P.cyan}}{\\eta_i}}}{\\sum_{j=1}^{k} e^{\\textcolor{${P.cyan}}{\\eta_j}}}`,
        rCx,
        674,
        42,
        'formula',
        {a: boxT, write: boxT, glow: 9},
      );
    }
  }

  bilingualAnchor(g, 'Multinomial Exponential Family', '多项分布指数族推导', 960, 836, Math.max(intro * 0.5, glmT), {
    size: 24,
    enColor: P.cyan,
  });
}

// ---------------------------------------------------------------------------
// s08 · l04_48_softmax_overparam_question  [QUESTION #3 & SHOWCASE PNG #3]
// Upper: Side-by-side comparison of Symmetric k vectors vs GLM (k-1) vectors + theta_k = 0.
// Lower: Central Softmax fraction shifting all theta_i -> theta_i - c.
// CRITICAL: ALL scene artwork strictly ends <= y=755 so (960, 831) 180f gold ring is 100% spotless!
// ---------------------------------------------------------------------------
function draw48OverparamQuestion(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const symT = Math.max(intro * 0.45, on(b, 'symK', 44));
  const glmT = on(b, 'glmK1', 48);
  const shiftT = on(b, 'shiftC', 60);
  const askT = on(b, 'questionAsk', 42);

  // Very gentle breathing camera while keeping (960, 831) completely clear.
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.5, pivot: [960, 400]});

  const colW = 68;
  const colH = 225;
  const yTop = 148;

  // --- UPPER LEFT: Symmetric k-Vector Parameterization (theta_1 ... theta_k) ---
  const lCx = 465;
  const lXs = [lCx - 144, lCx - 48, lCx + 48, lCx + 144];
  const lCols: readonly {c1: string; c2: string; lbl: string; a: readonly number[]}[] = [
    {c1: P.cyan, c2: P.blue, lbl: '\\theta_1', a: [0.90, 0.55, 0.80, 0.68]},
    {c1: P.purple, c2: P.magenta, lbl: '\\theta_2', a: [0.60, 0.92, 0.72, 0.84]},
    {c1: P.lightCyan, c2: P.blue, lbl: '\\cdots', a: [0.40, 0.40, 0.40, 0.40]},
    {c1: P.green, c2: P.lightCyan, lbl: '\\theta_k', a: [0.76, 0.64, 0.92, 0.52]},
  ];

  drawBracket(g, lXs[0] - colW * 0.5 - 18, yTop - 10, yTop + colH + 10, 'left', {
    color: P.white,
    st: 2.6,
    a: symT,
    hook: 14,
    main: true,
  });
  drawBracket(g, lXs[3] + colW * 0.5 + 18, yTop - 10, yTop + colH + 10, 'right', {
    color: P.white,
    st: 2.6,
    a: symT,
    hook: 14,
    main: true,
  });

  lCols.forEach((col, i) => {
    const cx = lXs[i];
    if (i === 2) {
      g.tex('\\cdots', cx, yTop + colH * 0.5, 34, 'formula', {color: P.gloss, a: symT * 0.85});
    } else {
      drawParamColumn(g, cx, yTop, colW, colH, col.c1, col.c2, {
        a: symT,
        alphas: col.a,
        glow: 8,
        main: true,
      });
      g.tex(col.lbl, cx, yTop - 34, 26, 'formula', {color: col.c1, a: symT});
      // Synchronized golden -c shift markers appear gently above all k columns at shiftC.
      if (shiftT > 0.01) {
        g.tex('-c', cx, yTop - 68, 22, 'formula', {color: P.gold, a: shiftT, glow: 6});
      }
    }
  });
  texWithGloss(g, '对称写法', 'k', lCx, yTop + colH + 44, 24, {
    texSize: 28,
    glossColor: P.gloss,
    texColor: P.cyan,
    a: symT,
    order: 'tex-first',
  });

  // --- CENTER EQUIVALENCE BRIDGE ---
  g.tex('\\stackrel{?}{\\equiv}', 960, yTop + colH * 0.5, 42, 'formula', {
    color: P.gold,
    a: glmT,
    glow: 10,
  });

  // --- UPPER RIGHT: GLM (k - 1)-Vector Parameterization + theta_k = 0 ---
  const rCx = 1455;
  const rXs = [rCx - 144, rCx - 48, rCx + 48, rCx + 144];

  drawBracket(g, rXs[0] - colW * 0.5 - 18, yTop - 10, yTop + colH + 10, 'left', {
    color: P.white,
    st: 2.6,
    a: glmT,
    hook: 14,
    main: true,
  });
  drawBracket(g, rXs[3] + colW * 0.5 + 18, yTop - 10, yTop + colH + 10, 'right', {
    color: P.white,
    st: 2.6,
    a: glmT,
    hook: 14,
    main: true,
  });

  lCols.forEach((col, i) => {
    const cx = rXs[i];
    if (i === 2) {
      g.tex('\\cdots', cx, yTop + colH * 0.5, 34, 'formula', {color: P.gloss, a: glmT * 0.85});
    } else if (i === 3) {
      // Pinned zero vector theta_k = 0!
      drawParamColumn(g, cx, yTop, colW, colH, P.gold, P.gold, {
        a: glmT,
        dashed: true,
        values: ['0', '0', '0', '0'],
        main: true,
      });
      g.tex('\\theta_k = \\vec{0}', cx, yTop - 34, 24, 'formula', {color: P.gold, a: glmT, glow: 6});
    } else {
      drawParamColumn(g, cx, yTop, colW, colH, col.c1, col.c2, {
        a: glmT,
        alphas: col.a,
        glow: 8,
        main: true,
      });
      g.tex(col.lbl, cx, yTop - 34, 26, 'formula', {color: col.c1, a: glmT});
    }
  });
  texWithGloss(g, 'GLM 约简', 'k - 1', rCx, yTop + colH + 44, 24, {
    texSize: 28,
    glossColor: P.gloss,
    texColor: P.gold,
    a: glmT,
    order: 'tex-first',
  });

  // --- LOWER CENTRAL STAGE: Softmax Equation with Strict phaseSwap to Shifted Form ---
  // Subtle horizontal golden stage rules spanning x=280..1640, y=456..682 (main: true).
  const eqStageA = Math.max(intro * 0.45, symT);
  g.line([300, 458, 1620, 458], P.gold, 1.4, eqStageA * 0.48, false, true);
  g.line([300, 682, 1620, 682], P.gold, 1.4, eqStageA * 0.48, false, true);

  const [outA, inA] = phaseSwap(shiftT);
  g.tex(`\\phi_i = \\frac{\\exp\\!\\big(\\textcolor{${P.cyan}}{\\theta_i^T x}\\big)}{\\sum_{j=1}^{k} \\exp\\!\\big(\\textcolor{${P.cyan}}{\\theta_j^T x}\\big)}`, 960, 570, 46, 'formula', {
    a: eqStageA * outA,
    write: on(b, 'symK', 42),
    glow: 7,
  });
  g.tex(`\\tilde{\\phi}_i = \\frac{\\exp\\!\\big((\\textcolor{${P.cyan}}{\\theta_i} - \\textcolor{${P.gold}}{c})^T x\\big)}{\\sum_{j=1}^{k} \\exp\\!\\big((\\textcolor{${P.cyan}}{\\theta_j} - \\textcolor{${P.gold}}{c})^T x\\big)} \\;\\stackrel{?}{=}\\; \\phi_i`, 960, 570, 44, 'formula', {
    a: inA,
    glow: 10,
  });

  // Concise reflection prompt strictly at y = 734 (leaving y = 765..1080 and (960, 831) 100% spotless!).
  bilingualAnchor(g, 'Uniform Shift by c', '所有参数同减向量 c 后，概率分布会变吗？', 960, 734, Math.max(inA * 0.85, askT), {
    size: 24,
    enColor: P.gold,
    zhColor: P.white,
  });
}

// ---------------------------------------------------------------------------
// s09 · l04_49_shift_invariance_and_theta_k_zero  [WARM PAPER CARD #3 & SHOWCASE PNG #4]
// Museum-grade #F2F1EC scholarly card (84% W x 82.7% H) deriving shift invariance,
// canceling e^{-c^T x}, pinning c = theta_k -> theta_k = 0, and k=2 collapse to Logistic Regression.
// High-contrast ink on paper: P.bg (#000000), P.axis (#666666), P.coral, P.orange, P.blue.
// ---------------------------------------------------------------------------
function draw49ShiftInvariancePaper(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const facT = on(b, 'factorOut', 54);
  const cancelT = on(b, 'cancelOut', 48);
  const pickT = on(b, 'pickCk', 48);
  const k2T = on(b, 'specialK2', 48);

  breatheCam(g, b, {ampScale: 0.003, ampY: 1.4});

  // Scholarly warm paper sheet [154, 78, 1612, 736] -> 84.0% W, 82.7% H (strictly <= 86%, bottom y=814).
  const px = 154;
  const py = 78;
  const pw = 1612;
  const ph = 736;
  g.paper([px, py, pw, ph], intro);

  // Subtle top academic folio rule inside the paper sheet.
  g.text('Shift Invariance & Reduction to GLM', px + 56, py + 48, 26, 'anchor', {
    color: P.bg,
    a: intro,
    align: 'left',
    weight: 700,
  });
  g.text('平移不变性与 k − 1 组参数约简', px + pw - 56, py + 48, 24, 'gloss', {
    color: P.axis,
    a: intro,
    align: 'right',
  });
  g.line([px + 56, py + 76, px + pw - 56, py + 76], P.axis, 1.3, intro * 0.55, false, false);

  // --- SECTION 1: Factoring & Canceling e^{-c^T x} ---
  g.tex(`\\frac{\\exp\\!\\big((\\theta_i - \\textcolor{${P.orange}}{c})^T x\\big)}{\\sum_{j=1}^{k} \\exp\\!\\big((\\theta_j - \\textcolor{${P.orange}}{c})^T x\\big)} \\;=\\; \\frac{\\textcolor{${P.coral}}{e^{-c^T x}}\\, e^{\\theta_i^T x}}{\\textcolor{${P.coral}}{e^{-c^T x}} \\sum_{j=1}^{k} e^{\\theta_j^T x}} \\;=\\; \\frac{e^{\\theta_i^T x}}{\\sum_{j=1}^{k} e^{\\theta_j^T x}}`, 960, 272, 36, 'formula', {
    color: P.bg,
    a: Math.max(intro * 0.25, on(b, 'factorOut', 18)),
    write: facT,
  });

  // Crisp animated diagonal coral cancellation slashes crossing numerator & denominator e^{-c^T x}.
  if (cancelT > 0.01) {
    // Numerator e^{-c^T x} centered around x ~ 996, y ~ 236; Denominator around x ~ 968, y ~ 306.
    // (Verified & micro-tuned on rendered 1080p PNG!)
    const s1x0 = 960;
    const s1y0 = 258;
    const s1x1 = 1044;
    const s1y1 = 216;
    g.line([s1x0, s1y0, mix(s1x0, s1x1, cancelT), mix(s1y0, s1y1, cancelT)], P.coral, 3.4, cancelT, false, false);

    const s2x0 = 942;
    const s2y0 = 320;
    const s2x1 = 1020;
    const s2y1 = 280;
    g.line([s2x0, s2y0, mix(s2x0, s2x1, cancelT), mix(s2y0, s2y1, cancelT)], P.coral, 3.4, cancelT, false, false);

    texWithGloss(g, '公因子上下精确约去，对任意平移向量保持不变', '\\forall\\, c \\in \\mathbb{R}^n', 960, 382, 23, {
      texSize: 25,
      glossColor: P.axis,
      texColor: P.coral,
      a: cancelT,
      order: 'tex-first',
      gap: 18,
    });
  }

  // Subtle horizontal divider rule between Section 1 and Section 2.
  g.line([px + 84, 418, px + pw - 84, 418], P.axis, 1.0, Math.max(cancelT, pickT) * 0.45, false, false, true);

  // --- SECTION 2: Pinning c = theta_k -> theta_k' = 0 ---
  if (pickT > 0.01) {
    g.tex(
      `\\text{Set } \\textcolor{${P.orange}}{c = \\theta_k} \\;\\Longrightarrow\\; \\theta_k' = \\theta_k - \\theta_k = \\textcolor{${P.coral}}{\\vec{0}} \\qquad \\big(\\,k - 1 \\text{ independent vectors}\\,\\big)`,
      960,
      478,
      32,
      'formula',
      {color: P.bg, a: pickT, write: pickT},
    );
  }

  // --- SECTION 3: Inset Special Case Box (k = 2, theta_2 = 0 -> Binary Logistic Regression) ---
  if (k2T > 0.01) {
    const bx = px + 84;
    const by = 540;
    const bw = pw - 168;
    const bh = 200;
    g.rect([bx, by, bw, bh], P.axis, 1.5, k2T * 0.78, false);
    g.line([bx, by, bx, by + bh], P.blue, 4.5, k2T, false);

    g.text('Special Case · 退化特例', bx + 28, by + 34, 22, 'anchor', {
      color: P.blue,
      a: k2T,
      align: 'left',
      weight: 700,
    });
    g.text('Binary Logistic Regression · 二分类逻辑回归', bx + bw - 28, by + 34, 22, 'gloss', {
      color: P.axis,
      a: k2T,
      align: 'right',
    });

    g.tex(`k = 2,\\; \\theta_2 = \\vec{0} \\;\\Longrightarrow\\; \\phi_1 = \\frac{e^{\\theta_1^T x}}{e^{\\theta_1^T x} + e^{0}} = \\frac{1}{1 + e^{-\\textcolor{${P.blue}}{\\theta_1^T x}}}`, 960, by + 124, 38, 'formula', {
      color: P.bg,
      a: k2T,
      write: k2T,
    });
  }

  // Bottom-right scholarly source citation inside the paper margin.
  g.text('Ma & Ng, CS229 Notes §2.3 & §3.2', px + pw - 56, py + ph - 28, 20, 'source', {
    color: P.axis,
    a: intro * 0.92,
    align: 'right',
  });
}

// ---------------------------------------------------------------------------
// s10 · l04_50_dual_views_converge
// Pure black velvet: Upper GLM stream & Lower Geometry/Logits stream converge smoothly
// into the single luminous Softmax equation, then launch a golden track toward loss & gradients.
// ---------------------------------------------------------------------------
function draw50DualViewsConverge(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const glmT = on(b, 'glmPath', 54);
  const geomT = on(b, 'geomPath', 54);
  const eqT = on(b, 'oneEquation', 48);
  const nextT = on(b, 'nextLoss', 54);

  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});

  // --- LEFT UPPER STREAM: Multinomial GLM Path (x: 110..625, y: 175..325) ---
  const upY = 248;
  const glmNodes = [
    {x: 175, latex: '\\mathrm{Multinomial}(\\phi)', sub: '多项分布'},
    {x: 475, latex: '\\eta_i = \\theta_i^T x,\\; \\theta_k = \\vec{0}', sub: '三条公理 · k−1 参数'},
  ];
  const upA = Math.max(intro * 0.35, glmT);

  // Crisp glowing upper stream line connecting nodes -> convergence point.
  g.line([175, upY, 475, upY], P.purple, 2.8, upA * 0.78, false, true, false, 8);
  g.bezier([475, upY], [670, upY], [675, 445], [790, 445], P.purple, {
    st: 4.0,
    a: upA,
    t: upA,
    arrow: true,
    glow: 12,
    main: true,
  });
  g.bezier([475, upY + 10], [662, upY + 16], [668, 452], [790, 449], P.cyan, {
    st: 1.8,
    a: upA * 0.55,
    t: upA,
    glow: 6,
  });

  glmNodes.forEach((nd, i) => {
    const na = ease(upA * 1.35 - i * 0.25);
    drawGlowDot(g, nd.x, upY, 8.5, P.purple, {a: na, glow: 12});
    g.tex(nd.latex, nd.x, upY - 46, 25, 'formula', {color: P.purple, a: na});
    g.text(nd.sub, nd.x, upY + 38, 20, 'gloss', {color: P.gloss, a: na * 0.9});
  });

  // --- LEFT LOWER STREAM: Geometry Half-Planes + Logits Pipeline (x: 110..625, y: 565..715) ---
  const loY = 642;
  const loA = Math.max(intro * 0.25, geomT);

  g.line([175, loY, 475, loY], P.green, 2.8, loA * 0.78, false, true, false, 8);
  g.bezier([475, loY], [670, loY], [675, 445], [790, 445], P.green, {
    st: 4.0,
    a: loA,
    t: loA,
    arrow: true,
    glow: 12,
    main: true,
  });
  g.bezier([475, loY - 10], [662, loY - 16], [668, 438], [790, 441], P.lightCyan, {
    st: 1.8,
    a: loA * 0.55,
    t: loA,
    glow: 6,
  });

  const geomNodes = [
    {x: 175, latex: '\\theta_c^T x = 0', sub: '几何半平面'},
    {x: 475, latex: 't_c \\to e^{t_c} \\to \\Delta^2', sub: 'Logits 管线'},
  ];
  geomNodes.forEach((nd, i) => {
    const na = ease(loA * 1.35 - i * 0.25);
    drawGlowDot(g, nd.x, loY, 8.5, P.green, {a: na, glow: 12});
    g.tex(nd.latex, nd.x, loY - 46, 26, 'formula', {color: P.green, a: na});
    g.text(nd.sub, nd.x, loY + 38, 20, 'gloss', {color: P.gloss, a: na * 0.9});
  });

  // Subtle flowing energy beads traveling along both rivers toward the center equation.
  const beadPhase = (b.frame % 110) / 110;
  if (upA > 0.4) {
    const bx = mix(475, 785, beadPhase);
    const by = mix(upY, 445, ease(beadPhase));
    drawGlowDot(g, bx, by, 4.8, P.cyan, {a: upA * Math.sin(beadPhase * Math.PI), glow: 12});
  }
  if (loA > 0.4) {
    const bx = mix(475, 785, (beadPhase + 0.5) % 1);
    const u2 = (beadPhase + 0.5) % 1;
    const by = mix(loY, 445, ease(u2));
    drawGlowDot(g, bx, by, 4.8, P.lightCyan, {a: loA * Math.sin(u2 * Math.PI), glow: 12});
  }

  // --- CENTER CONVERGENCE SANCTUARY: Single Softmax Core Equation ---
  const hubX = 1055;
  const hubY = 445;
  g.rect([810, 340, 490, 210], P.gold, 2.2, Math.max(intro * 0.25, eqT) * 0.85, true, false, 12 * eqT);
  g.tex(`\\phi_i = \\frac{e^{\\textcolor{${P.gold}}{\\theta_i^T x}}}{\\sum_{j=1}^{k} e^{\\textcolor{${P.gold}}{\\theta_j^T x}}}`, hubX, hubY, 46, 'formula', {
    a: on(b, 'oneEquation', 18),
    write: eqT,
    glow: 10,
  });
  safeText(g, 'Softmax Regression', hubX, 304, 24, 'anchor', {
    color: P.gold,
    a: eqT,
    weight: 700,
  });

  // --- RIGHT OUTGOING GOLDEN LOSS & TRAINING TRACK (causal continuity, zero "Next:" signpost) ---
  if (nextT > 0.01) {
    const trackStart = 1315;
    const trackEnd = 1585;
    g.line([trackStart, hubY, mix(trackStart, trackEnd, nextT), hubY], P.gold, 3.6, nextT, true, true, false, 12);
    // Dashed continuation rails into cross-entropy & gradient descent.
    g.line([trackStart, hubY - 14, mix(trackStart, trackEnd - 18, nextT), hubY - 14], P.orange, 1.4, nextT * 0.45, false, false, true);
    g.line([trackStart, hubY + 14, mix(trackStart, trackEnd - 18, nextT), hubY + 14], P.orange, 1.4, nextT * 0.45, false, false, true);

    const orbU = (b.frame % 90) / 90;
    drawGlowDot(g, mix(trackStart, trackEnd - 10, orbU), hubY, 5.5, P.gold, {
      a: nextT * Math.sin(orbU * Math.PI),
      glow: 14,
    });

    const tgtX = 1710;
    drawRing(g, tgtX, hubY, 74, P.coral, {st: 2.2, a: nextT * 0.82, glow: 10, main: true});
    g.tex(`\\ell(\\theta)`, tgtX, hubY - 16, 34, 'formula', {color: P.coral, a: nextT, write: on(b, 'nextLoss', 42)});
    g.tex(`\\nabla_\\theta \\ell`, tgtX, hubY + 28, 26, 'formula', {color: P.gold, a: nextT});
    g.text('交叉熵与梯度训练', tgtX, hubY + 110, 21, 'gloss', {color: P.gloss, a: nextT * 0.9});
  }

  // Bottom understated bilingual anchor.
  bilingualAnchor(g, 'Two Paths, One Formula', '两条思想河流殊途同归', 960, 836, intro, {
    size: 24,
    enColor: P.gold,
  });
}

const scenes: Record<string, Draw> = {
  l04_41_multiclass_problem_setup: draw41MulticlassSetup,
  l04_42_one_hot_and_multinomial: draw42OneHotMultinomial,
  l04_43_per_class_parameters_matrix: draw43ParametersMatrix,
  l04_44_class_halfplanes_voronoi: draw44Voronoi3D,
  l04_45_two_issues_with_raw_logits: draw45RawLogits,
  l04_46_exp_and_normalize_softmax: draw46SoftmaxSimplex3D,
  l04_47_multinomial_as_exp_family: draw47MultinomialExpFamily,
  l04_48_softmax_overparam_question: draw48OverparamQuestion,
  l04_49_shift_invariance_and_theta_k_zero: draw49ShiftInvariancePaper,
  l04_50_dual_views_converge: draw50DualViewsConverge,
};

export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
