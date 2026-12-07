// CS229-L15 Act 4 (Part 2: s36..s40) — True 3B1B v4 Pure-English Canvas
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  offAt,
  onAt,
  safeText,
  windowAt,
} from '../../kit';
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

const TOKEN_COLORS = [P.cyan, P.gold, P.green, P.purple, P.orange] as const;

function gaussian(z: number, sigma: number): number {
  const s = Math.max(0.2, sigma);
  return Math.exp(-0.5 * (z / s) * (z / s)) / (s * Math.sqrt(2 * Math.PI));
}

function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

// ============================================================================
// s36: Q/K/V Information Retrieval Intuition — 3D Vector-Space Radar (2308f)
// stableFrames: [1072, 1962]
// ============================================================================
const s36: Draw = (g, b) => {
  const intro = b.intro(0.45);

  // Smooth monotonic 3D camera orbit (zero sine oscillation, 100% deterministic)
  const orbitT = ease(b.frame / 2308);
  const cam = makeCam3D({
    yaw: mix(-0.72, -0.42, orbitT),
    pitch: 0.28,
    dist: 7.2,
    cx: 1020,
    cy: 485,
    scale: 1280,
    target: [0, 0, 0.25],
  });

  // 3D base semantic space grid + coordinate axes (wide cinema framing, safely inside y <= 845)
  drawGrid3D(g, cam, {
    xRange: [-2.35, 2.35],
    yRange: [-2.35, 2.35],
    z: 0,
    stepX: 0.783,
    stepY: 0.783,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.30,
    borderAlpha: intro * 0.78,
    st: 1.25,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-2.35, 2.35],
    yRange: [-2.35, 2.35],
    zRange: [0, 1.75],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.65,
    st: 1.8,
    main: true,
  });

  // Translucent equatorial radar ring on z = 0
  const ringPts: Vec3[] = [];
  for (let i = 0; i <= 48; i++) {
    const th = (i / 48) * Math.PI * 2;
    ringPts.push([1.95 * Math.cos(th), 1.95 * Math.sin(th), 0]);
  }
  drawCurve3D(g, cam, ringPts, P.lightCyan, {st: 1.5, a: intro * 0.34, dashed: true});

  const originP = cam.project([0, 0, 0]);

  // Five 3D Key beacon vectors k_1 .. k_5 advertising in semantic space
  const keySpecs: readonly {latex: string; vec: Vec3; match?: boolean}[] = [
    {latex: 'k_1', vec: [-1.65, 0.92, 0.92]},
    {latex: 'k_2', vec: [1.58, 1.05, 1.18], match: true},
    {latex: 'k_3', vec: [-1.38, -1.35, 0.72]},
    {latex: 'k_4', vec: [0.38, -1.68, 0.92]},
    {latex: 'k_5', vec: [1.75, -0.62, 0.65]},
  ];

  // Keys appear softly early (by f=900 for balanced geometry) and illuminate at 1500
  const keysBaseA = intro * onAt(b, 560, 64);
  const keysBright = onAt(b, 1500, 52);
  const matchLock = onAt(b, 1820, 64);

  for (let i = 0; i < keySpecs.length; i++) {
    const ks = keySpecs[i];
    const kAppear = clamp((keysBaseA * 5 - i * 0.45));
    const grow = ease(kAppear);
    if (grow <= 0.01) continue;
    const tip3: Vec3 = [ks.vec[0] * grow, ks.vec[1] * grow, ks.vec[2] * grow];
    const foot3: Vec3 = [tip3[0], tip3[1], 0];
    const tipP = cam.project(tip3);
    const footP = cam.project(foot3);
    if (!tipP.visible || !footP.visible) continue;

    const isMatch = Boolean(ks.match);
    const kA = intro * mix(0.45, isMatch ? 1.0 : 0.78, keysBright) * (isMatch ? 1 : mix(1, 0.48, matchLock));
    const kGlow = isMatch ? mix(6, 18, matchLock) : keysBright * 6;

    // Vertical height drop-line onto z=0 plane for immediate 3D depth cue
    g.line([footP.x, footP.y, tipP.x, tipP.y], P.gold, 1.3, kA * 0.42, false, false, true);
    g.dot(footP.x, footP.y, 3.6, P.gold, kA * 0.55);

    // 3D Key vector arrow from origin to tip
    g.line([originP.x, originP.y, tipP.x, tipP.y], P.gold, isMatch ? mix(2.6, 3.8, matchLock) : 2.4, kA, true, true, false, kGlow);
    drawGlowDot(g, tipP.x, tipP.y, isMatch ? mix(5.5, 8.2, matchLock) : 5.2, P.gold, {a: kA, glow: kGlow + 4});
    if (isMatch && matchLock > 0.02) {
      drawRing(g, tipP.x, tipP.y, mix(12, 22, matchLock), P.gold, {st: 2.4, a: kA * matchLock * 0.9, glow: 12});
    }
    g.tex(ks.latex, tipP.x + (ks.vec[0] >= 0 ? 28 : -28), tipP.y - 16, 26, 'formula', {
      color: P.gold,
      a: kA,
      write: 1,
    });
  }

  // Luminous cyan Query vector q_t sweeping from (-0.8, 1.35, 1.05) toward aligned k_2 (1.28, 1.04, 1.24)
  const qGrow = intro * onAt(b, 1140, 56);
  const qSweep = onAt(b, 1280, 520); // smoothly sweeps across space, locking near k_2 by 1800
  if (qGrow > 0.01) {
    const azStart = 2.12;
    const azEnd = 0.67; // tight alignment with k_2!
    const az = mix(azStart, azEnd, qSweep);
    const rad = 1.66 * qGrow;
    const qz = mix(0.96, 1.26, qSweep) * qGrow;
    const qTip3: Vec3 = [rad * Math.cos(az), rad * Math.sin(az), qz];
    const qFoot3: Vec3 = [qTip3[0], qTip3[1], 0];
    const qTipP = cam.project(qTip3);
    const qFootP = cam.project(qFoot3);

    g.line([qFootP.x, qFootP.y, qTipP.x, qTipP.y], P.cyan, 1.4, intro * 0.45, false, false, true);
    g.line([originP.x, originP.y, qTipP.x, qTipP.y], P.cyan, 4.0, intro, true, true, false, 16);
    drawGlowDot(g, qTipP.x, qTipP.y, 8.2, P.cyan, {a: intro, glow: 18});
    g.tex('q_t', qTipP.x + 12, qTipP.y - 36, 30, 'formula', {color: P.cyan, a: intro, write: 1});

    // Alignment arc between q_t and k_2 once locked
    if (matchLock > 0.02) {
      const arc3: Vec3[] = [];
      const k2 = keySpecs[1].vec;
      for (let s = 0; s <= 18; s++) {
        const u = s / 18;
        arc3.push([
          mix(qTip3[0], k2[0], u) * 0.56,
          mix(qTip3[1], k2[1], u) * 0.56,
          mix(qTip3[2], k2[2], u) * 0.56,
        ]);
      }
      drawCurve3D(g, cam, arc3, P.gold, {st: 3.0, a: intro * matchLock * 0.95, glow: 10});
    }
  }

  // Green Value payload ribbon v_2 streaming back from matched k_2 to token t collector at origin
  const valIn = intro * onAt(b, 1850, 56);
  if (valIn > 0.01) {
    const k2 = keySpecs[1].vec;
    const payloadCurve: Vec3[] = [];
    for (let s = 0; s <= 32; s++) {
      const u = (s / 32) * valIn;
      const arch = Math.sin(u * Math.PI) * 0.62;
      payloadCurve.push([
        mix(k2[0], 0, u),
        mix(k2[1], 0, u) + arch * 0.35,
        mix(k2[2], 0.08, u) + arch,
      ]);
    }
    drawCurve3D(g, cam, payloadCurve, P.green, {st: 4.0, a: valIn * 0.95, glow: 16, main: true});

    // Smoothly traveling green payload packets along the curved arc
    const travelT = clamp((b.frame - 1890) / 380);
    for (let p = 0; p < 3; p++) {
      const u = (travelT * 2.0 + p / 3) % 1;
      const pktA = Math.sin(u * Math.PI) * valIn;
      const arch = Math.sin(u * Math.PI) * 0.62;
      const pp = cam.project([
        mix(k2[0], 0, u),
        mix(k2[1], 0, u) + arch * 0.35,
        mix(k2[2], 0.08, u) + arch,
      ]);
      if (pp.visible && pktA > 0.02) {
        drawGlowDot(g, pp.x, pp.y, 7.2, P.green, {a: pktA, glow: 16});
      }
    }

    const midP = cam.project([k2[0] * 0.42, k2[1] * 0.42 + 0.25, k2[2] * 0.42 + 0.56]);
    if (midP.visible) {
      g.tex('v_2', midP.x - 54, midP.y - 8, 30, 'formula', {color: P.green, a: valIn, write: 1});
    }
  }

  // Three sparse 2-word role legends on left edge (settled by f=1020, before stableFrame=1072)
  const legQ = intro * onAt(b, 860, 44) * mix(0.65, 1, onAt(b, 1140, 36));
  const legK = intro * onAt(b, 920, 44) * mix(0.65, 1, keysBright);
  const legV = intro * onAt(b, 980, 44) * mix(0.65, 1, valIn);

  drawGlowDot(g, 112, 232, 7, P.cyan, {a: legQ, glow: 10});
  safeText(g, 'Query: Seeks', 136, 232, 26, 'anchor', {color: P.cyan, a: legQ, align: 'left', weight: 700});

  drawGlowDot(g, 112, 294, 7, P.gold, {a: legK, glow: 10});
  safeText(g, 'Key: Advertises', 136, 294, 26, 'anchor', {color: P.gold, a: legK, align: 'left', weight: 700});

  drawGlowDot(g, 112, 356, 7, P.green, {a: legV, glow: 10});
  safeText(g, 'Value: Payload', 136, 356, 26, 'anchor', {color: P.green, a: legV, align: 'left', weight: 700});

  // Top matching equation (starts at f=1980, cleanly after stableFrame=1962!)
  const matchEqA = intro * onAt(b, 1980, 32);
  if (matchEqA > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{q_t} \\cdot \\textcolor{${P.gold}}{k_j} \\;\\text{high} \\;\\Longrightarrow\\; \\text{route } \\textcolor{${P.green}}{v_j}`, 960, 96, 36, 'formula', {
      color: P.white,
      a: matchEqA,
      write: onAt(b, 1980, 52),
    });
  }
};

// ============================================================================
// s37: Dot-Product Similarity Scores (2282f)
// stableFrames: [1066, 1940]
// ============================================================================
const s37: Draw = (g, b) => {
  const intro = b.intro(0.45);

  // Top formula (finishes well before 1066)
  const eqA = intro * onAt(b, 140, 30);
  g.tex(`s_j = \\textcolor{${P.cyan}}{q_t}\\textcolor{${P.gold}}{k_j^\\top} = \\sum_{r=1}^{d_h} \\textcolor{${P.cyan}}{q_{t,r}}\\textcolor{${P.gold}}{k_{j,r}} \\in \\mathbb{R}`, 960, 98, 38, 'formula', {
    color: P.white,
    a: eqA,
    write: onAt(b, 140, 58),
  });

  // Left: Fixed Query row vector q_t (1 x d_h, 4 visible cells)
  const qIn = intro * onAt(b, 380, 48);
  const qx = 136;
  const qy = 286;
  const cellW = 74;
  const cellH = 54;
  const qVals = ['0.8', '1.2', '-0.4', '0.9'] as const;

  for (let c = 0; c < 4; c++) {
    const cx = qx + c * (cellW + 6);
    g.gradRect([cx, qy, cellW, cellH], P.cyan, P.blue, {
      dir: 'y',
      line: P.cyan,
      st: 2.0,
      a: qIn * 0.42,
      glow: 8,
      main: true,
    });
    g.rect([cx, qy, cellW, cellH], P.cyan, 2.0, qIn * 0.92, true);
    g.text(qVals[c], cx + cellW * 0.5, qy + cellH * 0.5, 22, 'number', {color: P.white, a: qIn});
  }
  drawBracket(g, qx - 12, qy - 6, qy + cellH + 6, 'left', {color: P.cyan, a: qIn});
  drawBracket(g, qx + 4 * cellW + 18 + 12, qy - 6, qy + cellH + 6, 'right', {color: P.cyan, a: qIn});
  g.tex('q_t \\in \\mathbb{R}^{1 \\times d_h}', qx + 158, qy - 42, 28, 'formula', {color: P.cyan, a: qIn, write: 1});

  // Right: Five Key vectors transposing into vertical columns k_1^T .. k_5^T (d_h x 1)
  // Transpose finishes by f = 1040 (before stableFrame = 1066)
  const kIn = intro * onAt(b, 660, 48);
  const transposeT = onAt(b, 920, 88);
  const colXs = [690, 910, 1130, 1350, 1570] as const;
  const scores = [0.6, 2.4, -0.5, 1.1, 0.3] as const;
  const scoreLabels = ['+0.6', '+2.4', '-0.5', '+1.1', '+0.3'] as const;
  const keyCols: readonly (readonly string[])[] = [
    ['0.3', '0.4', '0.2', '0.1'],
    ['0.9', '1.1', '-0.3', '0.5'],
    ['-0.4', '0.1', '0.6', '-0.1'],
    ['0.5', '0.6', '0.1', '0.0'],
    ['0.2', '0.1', '0.0', '0.0'],
  ];

  // Sweep dot product over each of the 5 columns across frames 1160..1690
  const baseY = 708;
  const barScale = 64; // px per score unit
  const railA = intro * mix(0.28, 1, onAt(b, 1140, 48));
  const peakHi = onAt(b, 1900, 48);

  // Zero-baseline for raw attention logits in R^T (always present softly so stableFrame 1066 has full height)
  g.line([595, baseY, 1715, baseY], P.gloss, 2.0, railA * 0.85, false, true);
  g.tex('0', 572, baseY, 22, 'formula', {color: P.gloss, a: railA, align: 'right', write: 1});
  safeText(g, 'Inner Products', 310, 646, 25, 'anchor', {color: P.gloss, a: railA * 0.9});
  g.tex('s \\in \\mathbb{R}^T', 310, 696, 30, 'formula', {
    color: P.white,
    a: intro * onAt(b, 1690, 34),
    write: onAt(b, 1690, 48),
  });

  for (let j = 0; j < 5; j++) {
    const cx = colXs[j];
    const dotFire = onAt(b, 1160 + j * 102, 74);
    const isPeak = j === 1;
    const peakGlow = isPeak ? peakHi * 16 : 0;

    // Interpolate geometry smoothly from horizontal row to vertical column (d_h x 1)
    const cw = mix(42, 66, transposeT);
    const ch = mix(36, 44, transposeT);
    for (let r = 0; r < 4; r++) {
      const rx = mix(cx - 88 + r * 44, cx - cw * 0.5, transposeT);
      const ry = mix(295, 222 + r * (ch + 5), transposeT);
      g.gradRect([rx, ry, cw, ch], P.gold, P.orange, {
        dir: 'y',
        line: P.gold,
        st: isPeak ? mix(1.8, 2.8, peakHi) : 1.7,
        a: kIn * mix(0.32, 0.72, dotFire),
        glow: peakGlow,
        main: true,
      });
      g.rect([rx, ry, cw, ch], P.gold, 1.7, kIn * 0.9, true);
      g.text(keyCols[j][r], rx + cw * 0.5, ry + ch * 0.5, 20, 'number', {
        color: P.white,
        a: kIn * transposeT,
      });
    }

    // Column label k_j^T above
    g.tex(`k_${j + 1}^\\top`, cx, 184, 28, 'formula', {color: P.gold, a: kIn, write: 1});

    // Flowing dot-product beam from q_t to column j and down into scalar bar j
    if (dotFire > 0.01) {
      g.bezier(
        [qx + 322, qy + 27],
        [mix(qx + 322, cx, 0.5), 460],
        [cx, 440],
        [cx, 445],
        P.cyan,
        {st: 2.2, a: intro * dotFire * (isPeak ? mix(0.45, 0.95, peakHi) : 0.35), t: dotFire, glow: peakGlow * 0.5},
      );
      g.line([cx, 434, cx, 502], P.lightCyan, 2.4, intro * dotFire * 0.85, true);

      // Signed scalar bar rising/dropping from baseline
      const sv = scores[j];
      const barH = Math.abs(sv) * barScale * dotFire;
      const barY = sv >= 0 ? baseY - barH : baseY;
      const barC1 = sv < 0 ? P.coral : isPeak ? P.gold : P.cyan;
      const barC2 = sv < 0 ? P.orange : isPeak ? P.cyan : P.blue;
      g.gradRect([cx - 38, barY, 76, Math.max(2, barH)], barC1, barC2, {
        dir: 'y',
        line: barC1,
        st: isPeak ? mix(2.0, 3.2, peakHi) : 1.8,
        a: intro * dotFire * (isPeak ? 0.92 : 0.72),
        glow: isPeak ? 8 + peakGlow : 4,
        main: true,
      });

      const valY = sv >= 0 ? barY - (isPeak ? 32 : 22) : barY + barH + 24;
      g.text(scoreLabels[j], cx, valY, 24, 'number', {
        color: sv < 0 ? P.coral : isPeak ? P.gold : P.lightCyan,
        a: intro * dotFire,
        weight: isPeak ? 700 : 400,
      });
    }
  }

  // Highlight ring around dominant alignment score (+2.4), cleanly clear of arrows and value label
  if (peakHi > 0.02) {
    drawRing(g, colXs[1], baseY - scores[1] * barScale, 14, P.gold, {st: 2.8, a: intro * peakHi, glow: 16});
    safeText(g, 'High Alignment', colXs[1] + 54, 586, 23, 'anchor', {
      color: P.gold,
      a: intro * peakHi,
      align: 'left',
      weight: 700,
    });
  }
};

// ============================================================================
// s38: 1 / sqrt(d_h) Variance Stabilization & Softmax Saturation (2352f)
// stableFrames: [1096, 1999]
// ============================================================================
const s38: Draw = (g, b) => {
  const intro = b.intro(0.45);

  // Top key mathematical identity (written at 320..380, settled well before 1096)
  const eqA = intro * onAt(b, 320, 30);
  g.tex(`\\mathrm{Var}(q \\cdot k) = \\textcolor{${P.coral}}{d_h} \\;\\Longrightarrow\\; c = \\textcolor{${P.cyan}}{\\sqrt{d_h}}, \\quad \\mathrm{Var}\\!\\left(\\frac{q \\cdot k}{\\sqrt{d_h}}\\right) = \\textcolor{${P.cyan}}{1}`, 960, 98, 36, 'formula', {
    color: P.white,
    a: eqA,
    write: onAt(b, 320, 62),
  });

  // Two synchronized 2D coordinate stages side-by-side
  const leftAx = createAxes2D({
    x0: 120,
    x1: 870,
    y0: 745,
    y1: 235,
    xRange: [-12, 12],
    yRange: [0, 0.46],
  });
  const rightAx = createAxes2D({
    x0: 1045,
    x1: 1805,
    y0: 745,
    y1: 235,
    xRange: [-12, 12],
    yRange: [0, 1.08],
  });

  // Temporal phases:
  // 0..1240: unit variance reference (sigma = 1) + active zone
  // 1240..1720: d_h grows 1 -> 64 (sigma grows 1 -> 8), bell spreads wide into coral tails!
  // 2088..2265: divide by sqrt(d_h), bell contracts smoothly back to cyan unit variance (sigma = 1)!
  const growDh = onAt(b, 1240, 440);
  const rescaleT = onAt(b, 2088, 165);
  const effectiveSpread = growDh * (1 - rescaleT);
  const dhDisplay = mix(1, 64, growDh);
  const sigma = mix(1.0, 6.4, effectiveSpread);

  // Smooth color crossfade weights (coral when unscaled & wide, cyan when unit variance)
  const [cyanW, coralW] = crossfade(effectiveSpread);

  // Shaded coral saturation wings (|z| > 4.5) and soft cyan active band [-3, 3] (borderless translucent polys)
  const satA = intro * mix(0.11, 0.25, effectiveSpread);
  const drawBand = (xA: number, xB: number, yTop: number, yBot: number, fill: string, alpha: number) => {
    if (alpha <= 0.005) return;
    g.poly(
      [[xA, yTop], [xB, yTop], [xB, yBot], [xA, yBot]],
      {fill, a: alpha, fillAlpha: 1, main: false},
    );
  };
  const drawSatWings = (ax: typeof leftAx) => {
    drawBand(ax.px(-12), ax.px(-4.5), ax.y1, ax.y0, P.coral, satA);
    drawBand(ax.px(4.5), ax.px(12), ax.y1, ax.y0, P.coral, satA);
    drawBand(ax.px(-3), ax.px(3), ax.y1, ax.y0, P.cyan, intro * mix(0.12, 0.04, effectiveSpread));
  };
  drawSatWings(leftAx);
  drawSatWings(rightAx);

  drawAxes2D(g, leftAx, {
    a: intro,
    xTicks: [-10, -5, 0, 5, 10],
    yTicks: [0.2, 0.4],
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.14,
    main: true,
  });
  drawAxes2D(g, rightAx, {
    a: intro,
    xTicks: [-10, -5, 0, 5, 10],
    yTicks: [0.5, 1.0],
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.14,
    main: true,
  });

  // Panel headers (sparse 2-word labels above axes, never PPT banners)
  safeText(g, 'Logit Distribution', 495, 200, 25, 'anchor', {color: P.white, a: intro, weight: 700});
  safeText(g, 'Softmax & Gradient', 1425, 200, 25, 'anchor', {color: P.white, a: intro, weight: 700});

  // Left Plot: Reference unit-variance ghost curve (dashed cyan) when expanded
  if (effectiveSpread > 0.04) {
    drawCurve2D(g, leftAx, z => gaussian(z, 1.0), {
      steps: 100,
      color: P.cyan,
      st: 2.0,
      a: intro * effectiveSpread * 0.45,
      dashed: true,
      glow: 0,
      main: false,
    });
  }

  // Left Plot: Active Gaussian curve with smooth dual-layer cyan <-> coral crossfade
  const curveIn = onAt(b, 840, 64);
  if (cyanW > 0.01) {
    drawCurve2D(g, leftAx, z => gaussian(z, sigma), {
      steps: 110,
      color: P.cyan,
      st: 3.8,
      a: intro * curveIn * cyanW,
      glow: 12,
      main: true,
    });
  }
  if (coralW > 0.01) {
    drawCurve2D(g, leftAx, z => gaussian(z, sigma), {
      steps: 110,
      color: P.coral,
      st: 3.8,
      a: intro * curveIn * coralW,
      glow: 12,
      main: true,
    });
  }

  // Right Plot: Sigmoid/Softmax response curve (lightCyan) + Derivative curve sigma'(z) scaled x3.2 (gold)
  const sigIn = onAt(b, 140, 64);
  drawCurve2D(g, rightAx, z => sigmoid(z), {
    steps: 110,
    color: P.lightCyan,
    st: 3.4,
    a: intro * sigIn * 0.92,
    t: sigIn,
    glow: 8,
    main: true,
  });
  drawCurve2D(g, rightAx, z => {
    const s = sigmoid(z);
    return 3.2 * s * (1 - s); // scaled visibly so peak = 0.80
  }, {
    steps: 110,
    color: P.gold,
    st: 3.2,
    a: intro * sigIn * 0.92,
    t: sigIn,
    glow: 10,
    main: true,
  });

  // Curve legend tags on Right Plot
  g.tex('\\sigma(z)', rightAx.px(7.6), rightAx.py(0.92), 25, 'formula', {color: P.lightCyan, a: intro * sigIn, write: 1});
  g.tex("\\sigma'(z)", rightAx.px(3.2), rightAx.py(0.76), 25, 'formula', {color: P.gold, a: intro * sigIn, write: 1});

  // Synchronized sample dots moving outward into saturation tails and pulling back into active zone!
  const baseZs = [-1.45, -0.75, 0.25, 0.95, 1.55] as const;
  for (const z0 of baseZs) {
    const z = z0 * sigma;
    const clampedZ = Math.max(-11.4, Math.min(11.4, z));
    // Dot on Left Plot baseline/curve
    const lx = leftAx.px(clampedZ);
    const ly = leftAx.py(gaussian(clampedZ, sigma));
    // Dot on Right Plot sigmoid curve
    const rx = rightAx.px(clampedZ);
    const ry = rightAx.py(sigmoid(clampedZ));
    if (cyanW > 0.02) {
      drawGlowDot(g, lx, ly, 6.2, P.cyan, {a: intro * curveIn * cyanW, glow: 12});
      drawGlowDot(g, rx, ry, 6.2, P.cyan, {a: intro * curveIn * cyanW, glow: 12});
    }
    if (coralW > 0.02) {
      drawGlowDot(g, lx, ly, 6.2, P.coral, {a: intro * curveIn * coralW, glow: 12});
      drawGlowDot(g, rx, ry, 6.2, P.coral, {a: intro * curveIn * coralW, glow: 12});
    }
  }

  // Bottom synchronized numeric readout (clean, concise, zero clutter; smooth dual-layer color crossfade)
  const varVal = mix(1, 64, effectiveSpread);
  const readoutA = intro * onAt(b, 1140, 36);
  if (cyanW > 0.01) {
    g.tex(`d_h = ${Math.round(dhDisplay)}, \\quad \\mathrm{Var}(z) = ${varVal.toFixed(1)}`, 495, 816, 28, 'formula', {color: P.cyan, a: readoutA * cyanW, write: 1});
  }
  if (coralW > 0.01) {
    g.tex(`d_h = ${Math.round(dhDisplay)}, \\quad \\mathrm{Var}(z) = ${varVal.toFixed(1)}`, 495, 816, 28, 'formula', {color: P.coral, a: readoutA * coralW, write: 1});
  }

  // Vanishing gradient callout when saturated, crossfading to Active Gradient when rescaled
  const vanA = intro * effectiveSpread * onAt(b, 1850, 36);
  const restA = intro * rescaleT;
  if (vanA > 0.02) {
    safeText(g, 'Saturated Tails: Grad ~ 0', 1425, 816, 25, 'anchor', {color: P.coral, a: vanA, weight: 700});
  }
  if (restA > 0.02) {
    safeText(g, 'Active Gradient Restored', 1425, 816, 25, 'anchor', {color: P.cyan, a: restA, weight: 700});
  }
};

// ============================================================================
// s39: Softmax Attention Weights & Tip-to-Tail Value Mixing (2436f)
// stableFrames: [1138, 2071]
// ============================================================================
const s39: Draw = (g, b) => {
  const intro = b.intro(0.45);

  // Top Left Eq. 17.17 (written at 160..225, settled well before 1138)
  g.tex(`\\textcolor{${P.gold}}{p_t} = \\operatorname{softmax}\\!\\left(\\frac{\\textcolor{${P.cyan}}{q_t}\\textcolor{${P.gold}}{K^\\top}}{\\sqrt{d_h}}\\right)`, 485, 98, 34, 'formula', {
    color: P.white,
    a: intro * onAt(b, 160, 30),
    write: onAt(b, 160, 56),
  });

  // Top Right Eq. 17.18 (written at 1210..1270, cleanly between stableFrames 1138 and 2071)
  const eq18A = intro * onAt(b, 1210, 30);
  if (eq18A > 0.01) {
    g.tex(`\\textcolor{${P.lightCyan}}{h_t^{\\mathrm{out}}} = \\sum_{j=1}^{T} \\textcolor{${P.gold}}{p_{t,j}}\\,\\textcolor{${P.green}}{v_j}`, 1415, 98, 36, 'formula', {
      color: P.white,
      a: eq18A,
      write: onAt(b, 1210, 56),
    });
  }

  // Subtle vertical separator between Left (Softmax) and Right (Tip-to-Tail Vector Sum)
  g.line([940, 185, 940, 825], P.axis, 1.5, intro * 0.45, false, false, true);

  // --- LEFT STAGE: Scaled Scores -> Softmax Weights p_{t,j} ---
  const scores = [0.30, 1.85, -0.25, 0.70, 0.15] as const;
  const probs = [0.12, 0.56, 0.07, 0.16, 0.09] as const;
  const barXs = [190, 335, 480, 625, 770] as const;

  const softProg = onAt(b, 320, 76);
  const sumProg = onAt(b, 730, 64);
  const domHi = onAt(b, 1950, 52);

  // Upper rail: scaled scores (y = 225..365, baseline = 330)
  const scoreBaseY = 335;
  g.line([135, scoreBaseY, 845, scoreBaseY], P.gloss, 1.8, intro * 0.75, false, true);
  safeText(g, 'Scaled Logits', 480, 198, 22, 'gloss', {color: P.cyan, a: intro * 0.9});

  for (let j = 0; j < 5; j++) {
    const bx = barXs[j];
    const sv = scores[j];
    const sh = Math.abs(sv) * 52;
    const sy = sv >= 0 ? scoreBaseY - sh : scoreBaseY;
    g.gradRect([bx - 30, sy, 60, sh], sv >= 0 ? P.cyan : P.coral, P.blue, {
      dir: 'y',
      line: sv >= 0 ? P.cyan : P.coral,
      st: 1.6,
      a: intro * 0.68,
      main: true,
    });
    g.text(sv >= 0 ? `+${sv.toFixed(2)}` : sv.toFixed(2), bx, sv >= 0 ? sy - 16 : sy + sh + 18, 20, 'number', {
      color: sv >= 0 ? P.lightCyan : P.coral,
      a: intro * 0.9,
    });
  }

  // Softmax zoomRibbon funnel connecting upper scores to lower probabilities
  g.zoomRibbon([160, 800, 378], [260, 700, 446], P.gold, {
    fill2: P.cyan,
    line: P.gold,
    st: 1.8,
    a: intro * softProg * 0.75,
    fillAlpha: 0.22,
    t: softProg,
  });
  safeText(g, 'Softmax', 480, 412, 23, 'anchor', {color: P.gold, a: intro * softProg, weight: 700});

  // Lower rail: normalized probability bars p_{t,1} .. p_{t,5} (y = 490..718, baseline = 718)
  const probBaseY = 718;
  g.line([135, probBaseY, 845, probBaseY], P.gloss, 2.0, intro * 0.85, false, true);
  for (let j = 0; j < 5; j++) {
    const bx = barXs[j];
    const pj = probs[j];
    const ph = pj * 340 * softProg;
    const isDom = j === 1;
    const glow = isDom ? 8 + domHi * 16 : 3;
    g.gradRect([bx - 32, probBaseY - ph, 64, Math.max(2, ph)], P.gold, isDom ? P.yellow : P.orange, {
      dir: 'y',
      line: P.gold,
      st: isDom ? mix(2.0, 3.2, domHi) : 1.7,
      a: intro * softProg * (isDom ? 0.96 : 0.72),
      glow,
      main: true,
    });
    g.text(pj.toFixed(2), bx, probBaseY - ph - 20, 22, 'number', {
      color: isDom ? P.gold : P.white,
      a: intro * softProg,
      weight: isDom ? 700 : 400,
    });
    g.tex(`p_{t,${j + 1}}`, bx, probBaseY + 28, 22, 'formula', {color: P.gold, a: intro * softProg, write: 1});
  }

  // Simplex sum-to-1 stacked strip at bottom-left (y = 786..812)
  if (sumProg > 0.01) {
    let curX = 150;
    const stripW = 540;
    for (let j = 0; j < 5; j++) {
      const segW = probs[j] * stripW * sumProg;
      g.data([curX, 788, Math.max(2, segW - 2), 22], TOKEN_COLORS[j], intro * sumProg * 0.85);
      curX += segW;
    }
    g.rect([150, 788, stripW, 22], P.white, 1.6, intro * sumProg * 0.85);
    g.tex('\\sum p_{t,j} = 1', 772, 799, 24, 'formula', {
      color: P.gold,
      a: intro * sumProg,
      write: onAt(b, 760, 48),
    });
  }

  // --- RIGHT STAGE: Convex Tip-to-Tail Value Mixing (x = 1000..1820, y = 215..785) ---
  const origin: Point = [1060, 695];
  const vecGridA = intro * mix(0.28, 0.75, onAt(b, 1020, 54));

  // Clean vector-space axes for value space
  g.line([1015, origin[1], 1810, origin[1]], P.axis, 1.8, vecGridA, true, true);
  g.line([origin[0], 740, origin[0], 215], P.axis, 1.8, vecGridA, true, true);
  safeText(g, 'Convex Value Sum', 1420, 198, 23, 'anchor', {color: P.green, a: intro * 0.9, weight: 700});

  // Five value vectors v_1 .. v_5 (in px displacements, fan-shaped so tip-to-tail path separates vividly from resultant)
  const rawVs: readonly Point[] = [
    [290, 20],
    [510, -400], // dominant v_2!
    [130, 140],
    [150, -340],
    [260, -40],
  ];

  // Light dashed unscaled value directions radiating from origin (visible by f=1080 -> stableFrame 1138!)
  const unscaledA = intro * onAt(b, 1000, 48) * mix(0.75, 0.25, onAt(b, 1420, 60));
  for (let j = 0; j < 5; j++) {
    const vx = origin[0] + rawVs[j][0];
    const vy = origin[1] + rawVs[j][1];
    g.line([origin[0], origin[1], vx, vy], P.green, 1.6, unscaledA, true, j === 1, true);
    if (j === 1) {
      g.tex('v_2', vx - 30, vy - 18, 22, 'formula', {color: P.green, a: unscaledA * 1.1, write: 1});
    } else if (j === 3) {
      g.tex('v_4', vx + 18, vy - 14, 22, 'formula', {color: P.green, a: unscaledA * 1.1, write: 1});
    }
  }

  // Tip-to-tail weighted segments: p_{t,j} * v_j chained one after another (frames 1380..1860)
  let cx = origin[0];
  let cy = origin[1];
  let v2Mid: Point = [origin[0], origin[1]];

  for (let j = 0; j < 5; j++) {
    const segT = onAt(b, 1380 + j * 88, 66);
    const dx = rawVs[j][0] * probs[j] * 1.45;
    const dy = rawVs[j][1] * probs[j] * 1.45;
    const nx = cx + dx * segT;
    const ny = cy + dy * segT;
    const isDom = j === 1;

    if (segT > 0.01) {
      g.line([cx, cy, nx, ny], P.green, isDom ? mix(4.2, 5.8, domHi) : 3.2, intro * segT, true, true, false, isDom ? 14 + domHi * 12 : 6);
      drawGlowDot(g, nx, ny, isDom ? 6.5 : 4.5, P.green, {a: intro * segT, glow: 8});
      if (isDom) {
        v2Mid = [(cx + nx) * 0.5, (cy + ny) * 0.5];
        g.tex('p_{t,2} v_2', v2Mid[0] + 68, v2Mid[1] + 24, 26, 'formula', {
          color: P.gold,
          a: intro * segT,
          write: 1,
        });
      }
    }
    cx = nx;
    cy = ny;
  }

  // Final resultant output vector h_t^out from origin straight to final tip (1820..1920, before 2071!)
  const outVecT = onAt(b, 1820, 68);
  if (outVecT > 0.01) {
    const rx = mix(origin[0], cx, outVecT);
    const ry = mix(origin[1], cy, outVecT);
    g.line([origin[0], origin[1], rx, ry], P.cyan, 4.8, intro * outVecT, true, true, false, 18);
    drawGlowDot(g, rx, ry, 8.5, P.cyan, {a: intro * outVecT, glow: 20});
    g.tex('h_t^{\\mathrm{out}}', rx + 36, ry + 18, 32, 'formula', {
      color: P.cyan,
      a: intro * outVecT,
      write: 1,
    });
  }

  // Luminous golden bridge linking dominant p_{t,2} bar on left to p_{t,2} v_2 on right (1950..2436)
  if (domHi > 0.02) {
    g.bezier(
      [barXs[1] + 34, probBaseY - probs[1] * 340 * 0.72],
      [760, 420],
      [1040, 420],
      [v2Mid[0] - 10, v2Mid[1] - 10],
      P.gold,
      {st: 2.8, a: intro * domHi * 0.85, t: domHi, arrow: true, dashed: true, glow: 14},
    );
  }
};

// ============================================================================
// s40: End-to-End Learned Routing & Positional Signal (2383f)
// stableFrames: [1108, 2026]
// ============================================================================
const s40: Draw = (g, b) => {
  const intro = b.intro(0.45);

  // Learning progression:
  // 0..1020: differentiable template & weight blocks
  // 1020..1380: zero-init uniform gray web (0.20 everywhere) + high coral loss 4.82
  // 1410..1760: backprop waves tune W^Q, W^K, W^V -> sparse cyan/gold semantic arcs + loss plunges to 0.41!
  // 1820..2010: Footnote 2 permutation-equivariance node swap
  // 2060..2340: sinusoidal / rotary positional wave locks token order
  const zeroInitT = onAt(b, 1020, 64);
  const learnT = onAt(b, 1410, 330);
  const permSwap = windowAt(b, 1830, 2040, 56, 48);
  const posWaveIn = onAt(b, 2060, 88);

  // --- LEFT/CENTER: 5-Token Learned Attention Graph (x = 120..1180, y = 160..690) ---
  const tokens = ['The', 'cat', 'sat', 'on', 'mat'] as const;
  const baseNodes: readonly Point[] = [
    [220, 430],
    [435, 240],
    [680, 195],
    [925, 240],
    [1140, 430],
  ];

  // Subtle permutation swap between 'cat' (idx 1) and 'on' (idx 3) during Footnote 2 beat
  const nodes: Point[] = baseNodes.map((pt, idx) => {
    if (idx === 1) {
      return [mix(pt[0], baseNodes[3][0], permSwap * 0.5), mix(pt[1], pt[1] - 32, permSwap)];
    }
    if (idx === 3) {
      return [mix(pt[0], baseNodes[1][0], permSwap * 0.5), mix(pt[1], pt[1] + 32, permSwap)];
    }
    return [pt[0], pt[1]];
  });

  // Learned semantic edges (strong after training) vs weak background edges
  const strongPairs: readonly [number, number, string][] = [
    [4, 2, P.cyan],   // mat -> sat
    [2, 1, P.gold],   // sat -> cat
    [3, 4, P.cyan],   // on -> mat
    [1, 0, P.green],  // cat -> The
  ];
  const isStrong = (i: number, j: number) => strongPairs.find(([a, c]) => (a === i && c === j) || (a === j && c === i));

  // Draw all-to-all uniform dim gray web first, fading down as sparse semantic edges crystallize!
  const uniformWebA = intro * mix(0.55, 0.10, learnT) * mix(0.65, 1.0, zeroInitT);
  for (let i = 0; i < 5; i++) {
    for (let j = i + 1; j < 5; j++) {
      const p0 = nodes[i];
      const p1 = nodes[j];
      const mx = (p0[0] + p1[0]) * 0.5;
      const my = (p0[1] + p1[1]) * 0.5 + 48;
      g.bezier(p0, [mx, my], [mx, my], p1, P.axis, {
        st: 1.8,
        a: uniformWebA,
        dashed: true,
      });
    }
  }

  // Draw crisp learned semantic routing arcs crystallizing smoothly with learnT
  if (learnT > 0.01) {
    for (const [from, to, col] of strongPairs) {
      const p0 = nodes[from];
      const p1 = nodes[to];
      const mx = (p0[0] + p1[0]) * 0.5;
      const my = (p0[1] + p1[1]) * 0.5 - 52;
      g.bezier(p0, [mx, my], [mx, my], p1, col, {
        st: mix(2.0, 4.4, learnT),
        a: intro * learnT * 0.95,
        t: learnT,
        arrow: true,
        glow: 14 * learnT,
        main: true,
      });
    }
  }
  // Keep strongPairs helper referenced cleanly
  void isStrong;

  // Token nodes with crisp labels & positional phase ticks when posWaveIn rises
  for (let i = 0; i < 5; i++) {
    const [nx, ny] = nodes[i];
    const col = TOKEN_COLORS[i];
    drawRing(g, nx, ny, 38, col, {st: 2.8, a: intro * 0.92, glow: 10, main: true});
    g.dot(nx, ny, 35, P.bg, intro);
    safeText(g, tokens[i], nx, ny, 24, 'anchor', {color: P.white, a: intro, weight: 700});
    if (posWaveIn > 0.02) {
      g.tex(`t=${i + 1}`, nx, ny - 54, 21, 'formula', {color: P.cyan, a: intro * posWaveIn, write: 1});
    }
  }

  // Weight parameter blocks W^Q, W^K, W^V below graph (y = 545..645)
  const wXs = [360, 620, 880] as const;
  const wSpecs = [
    {latex: 'W^Q', c: P.cyan},
    {latex: 'W^K', c: P.gold},
    {latex: 'W^V', c: P.green},
  ] as const;
  const gradPulse = windowAt(b, 1400, 1790, 36, 48);

  for (let i = 0; i < 3; i++) {
    const wx = wXs[i];
    const sp = wSpecs[i];
    const [grayW, colorW] = crossfade(learnT);
    // Smooth zero-init gray -> learned color crossfade
    g.rect([wx, 550, 152, 86], P.axis, 2.2, intro * grayW * 0.85, true);
    g.gradRect([wx, 550, 152, 86], sp.c, P.blue, {
      dir: 'x',
      line: sp.c,
      st: 2.4,
      a: intro * mix(0.22, 0.52, colorW),
      glow: colorW * 12 + gradPulse * 10,
      main: true,
    });
    g.rect([wx, 550, 152, 86], sp.c, 2.4, intro * colorW * 0.95, true);
    g.tex(sp.latex, wx + 76, 593, 30, 'formula', {color: P.white, a: intro, write: 1});
  }

  // Zero-init badge fading out as learning starts
  const zeroBadgeA = intro * zeroInitT * offAt(b, 1410, 48);
  if (zeroBadgeA > 0.01) {
    g.tex('W^Q = W^K = W^V = 0', 680, 508, 26, 'formula', {color: P.gloss, a: zeroBadgeA, write: 1});
  }
  const learnedBadgeA = intro * onAt(b, 1620, 44);
  if (learnedBadgeA > 0.01) {
    safeText(g, 'Learned via Backprop', 680, 508, 25, 'anchor', {color: P.cyan, a: learnedBadgeA, weight: 700});
  }

  // --- RIGHT STAGE: Cross-Entropy Loss Curve & Meter (x = 1310..1805, y = 175..665) ---
  const lossAx = createAxes2D({
    x0: 1325,
    x1: 1790,
    y0: 640,
    y1: 215,
    xRange: [0, 1],
    yRange: [0, 5.2],
  });
  drawAxes2D(g, lossAx, {
    a: intro,
    xTicks: [0.5, 1.0],
    yTicks: [1, 3, 5],
    xFmt: v => (v === 1 ? 'Steps' : ''),
    gridAlpha: 0.14,
    main: true,
  });
  safeText(g, 'Cross-Entropy Loss', 1558, 178, 25, 'anchor', {color: P.white, a: intro, weight: 700});

  const lossFn = (u: number) => 0.41 + 4.41 * Math.exp(-4.2 * u);
  const curLoss = lossFn(learnT);
  const [coralL, greenL] = crossfade(learnT);

  // Smooth loss curve tracing from left to right as gradient descent runs
  if (learnT > 0.01) {
    if (coralL > 0.02) {
      drawCurve2D(g, lossAx, lossFn, {
        steps: 80,
        color: P.coral,
        st: 3.6,
        a: intro * coralL,
        t: learnT,
        glow: 10,
        main: true,
      });
    }
    if (greenL > 0.02) {
      drawCurve2D(g, lossAx, lossFn, {
        steps: 80,
        color: P.green,
        st: 3.6,
        a: intro * greenL,
        t: learnT,
        glow: 10,
        main: true,
      });
    }
  }
  const dotX = lossAx.px(learnT);
  const dotY = lossAx.py(curLoss);
  if (coralL > 0.02) drawGlowDot(g, dotX, dotY, 8.0, P.coral, {a: intro * coralL, glow: 16});
  if (greenL > 0.02) drawGlowDot(g, dotX, dotY, 8.0, P.green, {a: intro * greenL, glow: 16});

  const lossTex = `\\mathcal{L} = ${curLoss.toFixed(2)}`;
  if (coralL > 0.01) {
    g.tex(lossTex, 1565, 256, 30, 'formula', {color: P.coral, a: intro * coralL, write: 1});
  }
  if (greenL > 0.01) {
    g.tex(lossTex, 1565, 256, 30, 'formula', {color: P.green, a: intro * greenL, write: 1});
  }

  // Animated backpropagation gradient arc from Loss back into W^Q, W^K, W^V (1410..1780)
  if (gradPulse > 0.01) {
    g.bezier(
      [1318, 593],
      [1210, 668],
      [1130, 668],
      [1044, 593],
      P.magenta,
      {st: 3.4, a: intro * gradPulse * 0.92, t: onAt(b, 1410, 48), arrow: true, glow: 14},
    );
    const waveU = ((b.frame - 1410) / 85) % 1;
    const pktA = Math.sin(waveU * Math.PI) * gradPulse;
    const bx = mix(1318, 1044, waveU);
    const by = 593 + Math.sin(waveU * Math.PI) * 58;
    if (pktA > 0.02) {
      drawGlowDot(g, bx, by, 6.5, P.coral, {a: intro * pktA, glow: 16});
    }
    g.tex('\\nabla_{W^Q,W^K,W^V}\\mathcal{L}', 1180, 692, 24, 'formula', {
      color: P.magenta,
      a: intro * gradPulse,
      write: 1,
    });
  }

  // --- BOTTOM RAIL: Positional Signal (Sinusoidal / Rotary Wave, Footnote 2) ---
  if (posWaveIn > 0.01) {
    const waveX0 = 210;
    const waveX1 = 1150;
    const waveY = 790;
    const sinPts: Point[] = [];
    const cosPts: Point[] = [];
    const steps = 96;
    for (let s = 0; s <= steps; s++) {
      const f = (s / steps) * posWaveIn;
      const px = mix(waveX0, waveX1, f);
      sinPts.push([px, waveY - Math.sin(f * Math.PI * 5) * 28]);
      cosPts.push([px, waveY - Math.cos(f * Math.PI * 5) * 28]);
    }
    g.path(sinPts, P.cyan, 2.8, intro * posWaveIn * 0.92, false, false, 10);
    g.path(cosPts, P.gold, 2.2, intro * posWaveIn * 0.72, false, true, 6);

    safeText(g, 'Positional Signal', 1480, 774, 26, 'anchor', {color: P.cyan, a: intro * posWaveIn, weight: 700});
    g.tex('\\mathrm{PE}(t)\\;/\\;\\mathrm{RoPE}', 1480, 818, 25, 'formula', {
      color: P.gold,
      a: intro * posWaveIn,
      write: onAt(b, 2110, 48),
    });
  }
};

export const act4Part2: Record<string, Draw> = {
  s36_qkv_information_retrieval_intuition: s36,
  s37_dot_product_similarity_scores: s37,
  s38_sqrt_dh_scaling_variance: s38,
  s39_softmax_weights_and_value_mixing: s39,
  s40_end_to_end_learned_routing: s40,
};
