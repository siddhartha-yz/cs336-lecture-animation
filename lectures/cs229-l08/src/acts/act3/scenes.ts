// Stanford CS229 Spring 2026 · Lecture 8 · Act 3 (Ch. 7.2 Neural Networks, Activations & Representation Learning)
// TRUE 3Blue1Brown v4 Pure-English Gold Standard:
//   1) ZERO Chinese characters on canvas: pure mathematical notation + sparse 1-3 word English labels.
//   2) ZERO jitter: 100% locked 2D camera, finite cue-driven transitions, 60-frame static-shimmer = 0.
//   3) Museum-grade 300gsm archival cotton-paper plate on s08 (identity_collapse_proof),
//      luminous cinema3d.ts 3D ReLU hinge surface on s03, and clean Question #2 countdown clearance on s07.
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
  drawBracket,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  on,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
import {
  ACTIVATIONS,
  HOUSING_FEATURES,
  HOUSING_HIDDEN,
  HOUSING_POINTS,
  HOUSING_SPARSE_EDGES,
  housingKink,
  housingLinear,
  reluHinge3D,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local Pure-Geometry Helpers (100% PALETTE / PAPER_INK compliant, zero glass)
// ---------------------------------------------------------------------------

function drawNodeDisc(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  strokeColor: string,
  {
    fillColor = P.bg,
    fillAlpha = 0.92,
    st = 2.8,
    a = 1,
    glow = 10,
    main = true,
  }: {
    fillColor?: string;
    fillAlpha?: number;
    st?: number;
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || r <= 0.5) return;
  const pts: Point[] = [];
  const segs = 40;
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.poly(pts, {fill: fillColor, line: strokeColor, st, a, fillAlpha, glow, main});
}

function drawMiniReluIcon(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  a: number,
  identityMix = 0,
  glow = 8,
): void {
  if (a <= 0.005) return;
  const pad = r * 0.56;
  // Subtle crosshairs
  g.line([cx - pad, cy + pad * 0.25, cx + pad, cy + pad * 0.25], P.axis, 1.2, a * 0.55);
  g.line([cx, cy + pad * 0.65, cx, cy - pad * 0.72], P.axis, 1.2, a * 0.55);
  // Morphable curve: ReLU (identityMix=0) -> Identity diagonal (identityMix=1)
  const pts: Point[] = [];
  const steps = 24;
  for (let i = 0; i <= steps; i++) {
    const u = mix(-1, 1, i / steps);
    const reluY = Math.max(0, u);
    const yVal = mix(reluY, u, clamp(identityMix));
    pts.push([cx + u * pad * 0.85, cy + pad * 0.25 - yVal * pad * 0.82]);
  }
  g.path(pts, color, 2.8, a, false, false, glow);
}

// ===========================================================================
// s01 · housing_kink_motivation (2576f) — CS229 Notes Fig. 7.1
// ===========================================================================
const HOUSING_AX = createAxes2D({
  x0: 215,
  y0: 715,
  x1: 1690,
  y1: 215,
  xRange: [0, 5000],
  yRange: [-140, 1020],
});

function housingKinkMotivation(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tAxes = on(b, 'axes', 48);
  const tZero = on(b, 'zeroFloor', 44);
  const tScat = on(b, 'scatter', 64);
  const tBad = on(b, 'badLine', 56);
  const tBend = on(b, 'bendKink', 68);
  const wEq = on(b, 'eqWrite', 54);
  const tShift = on(b, 'shiftC', 48);

  const axA = Math.max(intro * 0.82, tAxes);

  // Subtle translucent negative-price forbidden band below y = 0
  const yZeroPx = HOUSING_AX.py(0);
  const negA = Math.max(tZero * 0.65, tBad * 0.95) * mix(1, 0.45, tBend);
  if (negA > 0.005) {
    g.poly(
      [
        [HOUSING_AX.x0, yZeroPx],
        [HOUSING_AX.x1, yZeroPx],
        [HOUSING_AX.x1, HOUSING_AX.y0],
        [HOUSING_AX.x0, HOUSING_AX.y0],
      ],
      {fill: P.coral, a: negA * 0.16, fillAlpha: 1, main: false},
    );
  }

  // Coordinate frame with price baseline at y = 0 clearly marked
  drawAxes2D(g, HOUSING_AX, {
    a: axA,
    xTicks: [500, 1500, 2500, 3500, 4500],
    yTicks: [0, 250, 500, 750, 1000],
    gridAlpha: 0.14,
    axisColor: P.gloss,
    main: true,
  });

  // Zero-price floor beam
  g.line(
    [HOUSING_AX.x0, yZeroPx, HOUSING_AX.x1, yZeroPx],
    P.gold,
    2.0,
    Math.max(axA * 0.45, tZero * 0.9),
    false,
    true,
    true,
    6 * tZero,
  );

  // Sparse axis labels (pure English, <= 3 words)
  safeText(g, 'Square Feet', HOUSING_AX.x1 - 24, HOUSING_AX.y0 + 62, 23, 'anchor', {
    color: P.gloss,
    a: axA * 0.94,
    align: 'right',
    weight: 700,
  });
  safeText(g, 'Price ($1000)', HOUSING_AX.x0 + 18, HOUSING_AX.y1 - 22, 23, 'anchor', {
    color: P.gloss,
    a: axA * 0.94,
    align: 'left',
    weight: 700,
  });

  // Luminous Fig. 7.1 housing scatter points (staggered smooth emergence)
  const scatBase = Math.max(intro * 0.25, tScat);
  for (let i = 0; i < HOUSING_POINTS.length; i++) {
    const [sqft, price] = HOUSING_POINTS[i];
    const u = i / (HOUSING_POINTS.length - 1);
    const ptA = Math.max(intro * 0.22, ease(clamp((tScat - u * 0.55) / 0.45)));
    if (ptA <= 0.005) continue;
    const sx = HOUSING_AX.px(sqft);
    const sy = HOUSING_AX.py(price);
    drawGlowDot(g, sx, sy, 6.2, P.lightCyan, {a: ptA * 0.94, glow: 8, coreRatio: 0.38, main: false});
  }

  // Naive straight line (coral) dipping into negative prices + residual error ticks
  const [coralFade, cyanFade] = crossfade(tBend);
  if (tBad > 0.005) {
    // Smooth morph from straight line to clamped kink curve!
    const morphFn = (sqft: number) => mix(housingLinear(sqft), housingKink(sqft), tBend);

    if (coralFade > 0.005) {
      drawCurve2D(g, HOUSING_AX, morphFn, {
        xMin: 350,
        xMax: 4880,
        color: P.coral,
        st: 3.8,
        a: tBad * coralFade * 0.96,
        t: tBad,
        glow: 12,
        main: true,
      });

      // Residual vertical error bars on small & mid-large houses showing mismatch
      const errIndices = [0, 2, 5, 11, 22];
      for (const idx of errIndices) {
        const [sqft, price] = HOUSING_POINTS[idx];
        const pred = housingLinear(sqft);
        const sx = HOUSING_AX.px(sqft);
        const syData = HOUSING_AX.py(price);
        const syPred = HOUSING_AX.py(pred);
        g.line([sx, syData, sx, syPred], P.coral, 2.0, tBad * coralFade * 0.72, false, false, true);
      }

      if (tBad > 0.5) {
        const negLblA = ease((tBad - 0.5) / 0.5) * coralFade;
        safeText(g, 'Negative Price Error', HOUSING_AX.px(920), HOUSING_AX.py(-72), 21, 'anchor', {
          color: P.coral,
          a: negLblA * 0.95,
          weight: 700,
        });
      }
    }

    // Clamped cyan kink curve rises cleanly in sync with crossfade
    if (cyanFade > 0.005) {
      // Keep faint dashed ghost of naive straight line for contrast
      drawCurve2D(g, HOUSING_AX, housingLinear, {
        xMin: 350,
        xMax: 4880,
        color: P.coral,
        st: 1.8,
        a: cyanFade * 0.28,
        dashed: true,
        glow: 0,
        main: false,
      });

      drawCurve2D(g, HOUSING_AX, morphFn, {
        xMin: 350,
        xMax: 4880,
        color: P.cyan,
        st: 4.4,
        a: cyanFade * 0.98,
        glow: 14,
        main: true,
      });

      // Golden kink corner reticle at (1380, 0)
      const kx = HOUSING_AX.px(1380);
      const ky = yZeroPx;
      drawRing(g, kx, ky, 16, P.gold, {st: 2.8, a: cyanFade * 0.95, glow: 12});
      drawGlowDot(g, kx, ky, 6.2, P.gold, {a: cyanFade, glow: 12});
      safeText(g, 'Price Kink', kx - 24, ky - 64, 24, 'anchor', {
        color: P.gold,
        a: cyanFade * 0.96,
        weight: 700,
      });
    }
  }

  // Optional vertical baseline shift + c
  if (tShift > 0.005) {
    drawCurve2D(g, HOUSING_AX, sqft => housingKink(sqft) + 32, {
      xMin: 350,
      xMax: 4880,
      color: P.green,
      st: 2.4,
      a: tShift * 0.78,
      t: tShift,
      dashed: true,
      glow: 8,
      main: false,
    });
    g.tex(`+\\,\\textcolor{${P.green}}{c}`, HOUSING_AX.px(4520), HOUSING_AX.py(1025), 28, 'formula', {
      color: P.green,
      a: tShift * 0.96,
      align: 'right',
    });
  }

  // Top Hero Equation (single color-coded g.tex with crisp 3B1B Write reveal)
  if (wEq > 0.005) {
    g.tex(`\\bar{h}_\\theta(x) = \\max\\!\\left(\\textcolor{${P.cyan}}{w}x + \\textcolor{${P.gold}}{b},\\; 0\\right)`, 960, 106, 44, 'formula', {
      a: clamp(wEq * 2.2),
      write: wEq,
      glow: 10,
    });
  }
  void scatBase;
}

// ===========================================================================
// s02 · relu_and_bio_inspiration (2757f)
// ===========================================================================
function reluAndBioInspiration(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const wRelu = on(b, 'reluEq', 52);
  const tNeg = on(b, 'negHalf', 46);
  const tPos = on(b, 'posHalf', 52);
  const tFocus = on(b, 'focus', 44);
  const tBio = on(b, 'bioNeuron', 56);
  const tThresh = on(b, 'threshold', 62);
  const tSyn = on(b, 'synapse', 46);
  const tDepth = on(b, 'depthScale', 58);

  // Smoothly center ReLU plot across stage while solo, then glide cleanly left as bio-neuron enters!
  const reluAx = createAxes2D({
    x0: mix(355, 145, tBio),
    y0: 760,
    x1: mix(1565, 870, tBio),
    y1: 245,
    xRange: [-3, 3],
    yRange: [-0.6, 3.2],
  });

  // --- Left Stage: Centered-Origin ReLU(t) = max{t, 0} Coordinate Plot ---
  const ox = reluAx.px(0);
  const oy = reluAx.py(0);

  // Subtle grid & central axes through (0, 0)
  for (const xt of [-2, -1, 1, 2]) {
    const sx = reluAx.px(xt);
    g.line([sx, reluAx.y0, sx, reluAx.y1], P.axis, 1, intro * 0.14);
    g.line([sx, oy - 5, sx, oy + 5], P.gloss, 1.8, intro * 0.85);
    g.text(String(xt), sx, oy + 26, 20, 'number', {color: P.gloss, a: intro * 0.85});
  }
  for (const yt of [1, 2, 3]) {
    const sy = reluAx.py(yt);
    g.line([reluAx.x0, sy, reluAx.x1, sy], P.axis, 1, intro * 0.14);
    g.line([ox - 5, sy, ox + 5, sy], P.gloss, 1.8, intro * 0.85);
    g.text(String(yt), ox - 16, sy, 20, 'number', {color: P.gloss, a: intro * 0.85, align: 'right'});
  }
  // X and Y axes passing cleanly through origin
  g.line([reluAx.x0, oy, reluAx.x1 + 16, oy], P.gloss, 2.4, intro * 0.92, true, true);
  g.line([ox, reluAx.y0, ox, reluAx.y1 - 14], P.gloss, 2.4, intro * 0.92, true, true);
  g.tex(`t`, reluAx.x1 + 26, oy, 26, 'formula', {color: P.gloss, a: intro * 0.9, align: 'left'});
  g.tex(`\\mathrm{ReLU}(t)`, ox + 18, reluAx.y1 - 16, 24, 'formula', {
    color: P.cyan,
    a: intro * 0.92,
    align: 'left',
  });

  // Negative half-line (flat zero, luminous gloss/slate beam)
  const negT = Math.max(intro * 0.35, tNeg);
  const negStartX = mix(ox, reluAx.px(-3), negT);
  g.line([negStartX, oy, ox, oy], P.gloss, 4.4, negT * 0.95, false, true, false, 8 * tNeg);
  if (tNeg > 0.1) {
    safeText(g, '0  (Silent)', reluAx.px(-1.65), oy - 34, 22, 'anchor', {
      color: P.gloss,
      a: tNeg * 0.92,
    });
  }

  // Positive half-line (slope 1, bright glowing cyan)
  const posT = Math.max(intro * 0.25, tPos);
  const posEndT = mix(0, 3, posT);
  g.line(
    [ox, oy, reluAx.px(posEndT), reluAx.py(posEndT)],
    P.cyan,
    4.6,
    posT * 0.98,
    false,
    true,
    false,
    14 * posT,
  );

  // Slope = 1 rise/run triangle on positive branch
  if (tPos > 0.45) {
    const triA = ease((tPos - 0.45) / 0.55);
    const tx1 = reluAx.px(1);
    const ty1 = reluAx.py(1);
    const tx2 = reluAx.px(2);
    const ty2 = reluAx.py(2);
    g.line([tx1, ty1, tx2, ty1], P.gold, 2.0, triA * 0.85, false, false, true);
    g.line([tx2, ty1, tx2, ty2], P.gold, 2.0, triA * 0.85, false, false, true);
    safeText(g, 'Slope 1', tx2 + 16, (ty1 + ty2) * 0.5, 22, 'anchor', {
      color: P.gold,
      a: triA * 0.95,
      align: 'left',
      weight: 700,
    });
  }

  // Golden origin kink dot
  drawRing(g, ox, oy, 12, P.gold, {st: 2.6, a: Math.max(intro * 0.7, tNeg), glow: 10});
  drawGlowDot(g, ox, oy, 5.2, P.gold, {a: Math.max(intro * 0.85, tNeg), glow: 10});

  // Top-left hero ReLU formula (glides with plot center!)
  if (wRelu > 0.005) {
    g.tex(`\\mathrm{ReLU}(t) = \\max\\{t,\\, 0\\}`, mix(960, 505, tBio), 118, 40, 'formula', {
      color: P.white,
      a: clamp(wRelu * 2.2),
      write: wRelu,
      glow: 8,
    });
  }

  // Center subtle divider + mapping badge on focus
  g.line([952, 165, 952, 790], P.axis, 1.4, tBio * 0.65, false, false, true);
  if (tFocus > 0.005) {
    g.tex(`\\sigma : \\mathbb{R} \\to \\mathbb{R}`, mix(1450, 1365, tBio), 118, 36, 'formula', {
      color: P.lightCyan,
      a: tFocus * 0.95,
      write: tFocus,
      glow: 8,
    });
  }

  // --- Right Stage: Minimalist Geometric Biological Neuron + 1,000 Layers Scale ---
  const bioA = Math.max(tFocus * 0.25, tBio);
  if (bioA > 0.005) {
    const somaX = 1235;
    const somaY = 448;
    const somaR = 46;

    // 4 curved dendrites entering soma from left
    const dendStarts: Point[] = [
      [1018, 304],
      [1005, 396],
      [1005, 504],
      [1018, 594],
    ];
    for (let i = 0; i < dendStarts.length; i++) {
      const [dx, dy] = dendStarts[i];
      g.bezier(
        [dx, dy],
        [mix(dx, somaX, 0.45), dy],
        [mix(dx, somaX, 0.68), mix(dy, somaY, 0.65)],
        [somaX - somaR, somaY + (i - 1.5) * 14],
        P.lightCyan,
        {st: 2.6, a: bioA * 0.84, t: bioA, glow: 6, main: true},
      );
      // Synaptic parameter dots along dendrites
      const synA = Math.max(bioA * 0.4, tSyn);
      const [synCyan, synGold] = crossfade(tSyn);
      const sx = mix(dx, somaX - somaR, 0.35);
      const sy = mix(dy, somaY + (i - 1.5) * 14, 0.24);
      if (synCyan > 0.01) drawGlowDot(g, sx, sy, 6.2, P.cyan, {a: synA * synCyan, glow: 8});
      if (synGold > 0.01) drawGlowDot(g, sx, sy, 7.6, P.gold, {a: synA * synGold, glow: 12});
    }
    if (tSyn > 0.05) {
      safeText(g, 'Synapses (Weights)', 1085, 250, 22, 'anchor', {
        color: P.gold,
        a: tSyn * 0.94,
        weight: 700,
      });
    }

    // Myelinated axon extending right from soma
    const axonEndX = 1565;
    const [idleAxon, fireAxon] = crossfade(tThresh);
    if (idleAxon > 0.01) {
      g.bezier(
        [somaX + somaR, somaY],
        [somaX + 135, somaY - 12],
        [axonEndX - 110, somaY + 12],
        [axonEndX, somaY],
        P.axis,
        {st: 3.4, a: bioA * idleAxon * 0.85, t: bioA, main: true},
      );
    }
    if (fireAxon > 0.01) {
      g.bezier(
        [somaX + somaR, somaY],
        [somaX + 135, somaY - 12],
        [axonEndX - 110, somaY + 12],
        [axonEndX, somaY],
        P.cyan,
        {st: 4.2, a: bioA * fireAxon * 0.96, t: bioA, arrow: true, glow: 14, main: true},
      );
    }
    // 3 subtle myelin sheaths along axon
    for (let s = 0; s < 3; s++) {
      const mx = mix(somaX + 86, axonEndX - 92, s / 2);
      g.gradRect([mx, somaY - 11, 56, 22], P.blue, P.cyan, {
        line: tThresh > 0.5 ? P.gold : P.lightCyan,
        st: 1.4,
        a: bioA * mix(0.32, 0.72, tThresh),
        glow: 8 * tThresh,
        main: false,
      });
    }

    // Soma cell body (crossfades from calm blue to glowing golden firing state)
    drawNodeDisc(g, somaX, somaY, somaR, P.cyan, {
      fillColor: P.bg,
      st: 3.2,
      a: bioA * idleAxon,
      glow: 8,
      main: true,
    });
    drawNodeDisc(g, somaX, somaY, somaR, P.gold, {
      fillColor: P.bg,
      st: 3.6,
      a: bioA * fireAxon,
      glow: 16,
      main: true,
    });
    drawGlowDot(g, somaX, somaY, 13, P.gold, {a: bioA * mix(0.25, 0.95, tThresh), glow: 14});

    // Stimulus Threshold Meter cleanly below the biological neuron
    const barX = 1045;
    const barY = 706;
    const barW = 470;
    const barH = 26;
    const threshX = barX + barW * 0.55;
    const level = mix(0.24, 0.88, tThresh);

    g.rect([barX, barY, barW, barH], P.axis, 1.6, bioA * 0.72, true);
    if (idleAxon > 0.01) {
      g.gradRect([barX, barY, barW * level, barH], P.axis, P.blue, {
        line: P.lightCyan,
        st: 1.2,
        a: bioA * idleAxon * 0.88,
        main: false,
      });
    }
    if (fireAxon > 0.01) {
      g.gradRect([barX, barY, barW * level, barH], P.cyan, P.gold, {
        line: P.gold,
        st: 1.4,
        a: bioA * fireAxon * 0.96,
        glow: 12,
        main: false,
      });
    }
    g.line([threshX, barY - 12, threshX, barY + barH + 10], P.gold, 2.2, bioA * 0.9, false, false, true, 6);
    safeText(g, 'Threshold Firing', barX + barW * 0.5, barY - 30, 22, 'anchor', {
      color: P.gold,
      a: bioA * mix(0.65, 1, tThresh),
      weight: 700,
    });
  }

  // Far-right 1,000 Layers depth ruler (modern artificial networks vs biological brain)
  if (tDepth > 0.005) {
    const colX = 1665;
    const colW = 140;
    const topY = 235;
    const botY = 745;
    const strata = 24;
    for (let i = 0; i < strata; i++) {
      const u = i / (strata - 1);
      const rowA = ease(clamp((tDepth - u * 0.5) / 0.5));
      if (rowA <= 0.005) continue;
      const sy = mix(botY, topY, u);
      g.gradRect([colX, sy - 6, colW, 11], P.blue, P.cyan, {
        line: P.lightCyan,
        st: 0.9,
        a: rowA * mix(0.45, 0.88, u),
        glow: i === strata - 1 ? 10 : 0,
        main: i === 0 || i === strata - 1,
      });
    }
    g.line([colX - 18, botY, colX - 18, topY], P.gold, 2.0, tDepth * 0.85, true, false);
    safeText(g, '1,000 Layers', colX + colW * 0.5, topY - 32, 23, 'number', {
      color: P.gold,
      a: tDepth * 0.96,
      weight: 700,
    });
  }
}

// ===========================================================================
// s03 · high_dim_single_neuron (2509f) — Vector Dot Product + 3D ReLU Hinge Stage
// ===========================================================================
function highDimSingleNeuron(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tDim = on(b, 'dimVec', 50);
  const tWeight = on(b, 'weightVec', 50);
  const tBias = on(b, 'biasAdd', 48);
  const tInner = on(b, 'innerProd', 54);
  const tRelu = on(b, 'reluGate', 58);
  const wEq = on(b, 'heroEq', 54);

  // --- Left Stage (x: 115..1060): High-Dimensional Single Neuron Computation Flow ---
  const vecTop = 275;
  const vecBot = 675;
  const rows = 4;
  const rowYs = [325, 425, 525, 625];

  // Input column vector x in R^d
  const xColX = 185;
  const vecA = Math.max(intro * 0.82, tDim);
  drawBracket(g, xColX - 46, vecTop, vecBot, 'left', {color: P.lightCyan, a: vecA, main: true});
  drawBracket(g, xColX + 46, vecTop, vecBot, 'right', {color: P.lightCyan, a: vecA, main: true});
  g.tex(`\\textcolor{${P.lightCyan}}{x} \\in \\mathbb{R}^d`, xColX, vecTop - 42, 30, 'formula', {
    a: vecA * 0.96,
  });
  for (let i = 0; i < rows; i++) {
    const ry = rowYs[i];
    g.gradRect([xColX - 30, ry - 26, 60, 52], P.blue, P.lightCyan, {
      line: P.lightCyan,
      st: 1.4,
      a: vecA * 0.42,
      main: false,
    });
    if (i === 0) g.tex(`x_1`, xColX, ry, 28, 'formula', {color: P.white, a: vecA});
    else if (i === 1) g.tex(`x_2`, xColX, ry, 28, 'formula', {color: P.white, a: vecA});
    else if (i === 2) g.tex(`\\vdots`, xColX, ry, 28, 'formula', {color: P.gloss, a: vecA});
    else g.tex(`x_d`, xColX, ry, 28, 'formula', {color: P.white, a: vecA});
  }

  // Weight column vector w in R^d
  const wColX = 375;
  const wA = Math.max(intro * 0.3, tWeight);
  if (wA > 0.005) {
    drawBracket(g, wColX - 46, vecTop, vecBot, 'left', {color: P.cyan, a: wA, main: true});
    drawBracket(g, wColX + 46, vecTop, vecBot, 'right', {color: P.cyan, a: wA, main: true});
    g.tex(`\\textcolor{${P.cyan}}{w} \\in \\mathbb{R}^d`, wColX, vecTop - 42, 30, 'formula', {
      a: wA * 0.96,
    });
    for (let i = 0; i < rows; i++) {
      const ry = rowYs[i];
      g.gradRect([wColX - 30, ry - 26, 60, 52], P.cyan, P.blue, {
        line: P.cyan,
        st: 1.4,
        a: wA * 0.42,
        main: false,
      });
      if (i === 0) g.tex(`w_1`, wColX, ry, 28, 'formula', {color: P.white, a: wA});
      else if (i === 1) g.tex(`w_2`, wColX, ry, 28, 'formula', {color: P.white, a: wA});
      else if (i === 2) g.tex(`\\vdots`, wColX, ry, 28, 'formula', {color: P.gloss, a: wA});
      else g.tex(`w_d`, wColX, ry, 28, 'formula', {color: P.white, a: wA});
    }
    safeText(g, 'Weight Vector w', wColX, vecBot + 42, 22, 'anchor', {
      color: P.cyan,
      a: wA * 0.94,
      weight: 700,
    });
  }

  // Inner product convergence hub: w^T x + b
  const sumX = 640;
  const sumY = 475;
  const innerA = Math.max(wA * 0.45, tInner);
  if (innerA > 0.005) {
    for (const ry of [325, 425, 625]) {
      g.bezier([wColX + 54, ry], [515, ry], [545, sumY], [sumX - 48, sumY], P.cyan, {
        st: 2.6,
        a: innerA * mix(0.45, 0.92, tInner),
        t: innerA,
        glow: 10 * tInner,
        main: true,
      });
    }
    drawNodeDisc(g, sumX, sumY, 44, P.gold, {st: 3.0, a: innerA, glow: 12 * tInner, main: true});
    g.tex(`w^T x`, sumX, sumY, 24, 'formula', {color: P.gold, a: innerA});
  }

  // Bias scalar b entering from below
  if (tBias > 0.005) {
    const bY = 672;
    drawNodeDisc(g, sumX, bY, 34, P.gold, {st: 2.6, a: tBias, glow: 10, main: true});
    g.tex(`\\textcolor{${P.gold}}{b}`, sumX, bY, 28, 'formula', {a: tBias});
    g.line([sumX, bY - 38, sumX, sumY + 48], P.gold, 2.8, tBias * 0.94, true, true, false, 10);
    safeText(g, 'Bias b', sumX, bY + 56, 22, 'anchor', {
      color: P.gold,
      a: tBias * 0.94,
      weight: 700,
    });
  }

  // ReLU Gate Node + Output Scalar
  const gateX = 845;
  const gateY = 475;
  const outX = 1025;
  const gateA = Math.max(innerA * 0.35, tRelu);
  if (gateA > 0.005) {
    g.line([sumX + 46, sumY, gateX - 48, gateY], P.gold, 3.0, gateA * 0.92, true, true, false, 10 * tRelu);
    drawNodeDisc(g, gateX, gateY, 46, P.cyan, {st: 3.4, a: gateA, glow: 14 * tRelu, main: true});
    drawMiniReluIcon(g, gateX, gateY, 42, P.cyan, gateA, 0, 10 * tRelu);
    safeText(g, 'ReLU', gateX, gateY - 68, 22, 'anchor', {color: P.cyan, a: gateA * 0.95, weight: 700});

    g.line([gateX + 48, gateY, outX - 38, gateY], P.green, 3.2, tRelu * 0.96, true, true, false, 12);
    drawNodeDisc(g, outX, gateY, 34, P.green, {st: 3.0, a: tRelu, glow: 14, main: true});
    g.tex(`\\bar{h}_\\theta`, outX, gateY, 24, 'formula', {color: P.green, a: tRelu});
  }

  // --- Right Stage (x: 1120..1830): Luminous 3D ReLU Hinge Surface z = max(w^T x + b, 0) ---
  // Camera smoothly settles during tRelu (finite ramp -> 0 shimmer once settled!)
  const surfA = Math.max(intro * 0.25, tDim * 0.55, tRelu);
  if (surfA > 0.005) {
    const cam3d = makeCam3D({
      yaw: mix(-0.82, -0.56, tRelu),
      pitch: 0.44,
      dist: 5.6,
      cx: 1495,
      cy: 486,
      scale: 900,
      target: [0, 0, 0.55],
    });
    drawGrid3D(g, cam3d, {
      xRange: [-1.4, 1.4],
      yRange: [-1.4, 1.4],
      z: 0,
      stepX: 0.7,
      stepY: 0.7,
      color: P.blue,
      borderColor: P.cyan,
      a: surfA * 0.28,
      borderAlpha: surfA * 0.72,
      main: true,
    });
    drawAxes3D(g, cam3d, {
      xRange: [-1.4, 1.4],
      yRange: [-1.4, 1.4],
      zRange: [0, 1.85],
      origin: [-1.4, -1.4, 0],
      ticks: 4,
      color: P.gloss,
      a: surfA * 0.78,
      main: true,
    });

    // Morph flat base into folded 3D ReLU hinge surface as tBias & tRelu engage
    const lift = clamp(0.18 + 0.35 * tInner + 0.47 * tRelu);
    const bShift = mix(0.0, 0.18, tBias);
    drawSurface3D(
      g,
      cam3d,
      (u, v) => lift * reluHinge3D(u, v, bShift),
      [-1.4, 1.4],
      [-1.4, 1.4],
      {
        nu: 18,
        nv: 18,
        color: P.cyan,
        color2: P.blue,
        wireColor: P.lightCyan,
        wireSt: 0.75,
        a: surfA * 0.74,
        yMaxScreen: 840,
        main: true,
      },
    );

    // Golden 3D hinge line w1*u + w2*v + b = 0 right along the crease
    const creasePts: Vec3[] = [];
    for (let i = 0; i <= 20; i++) {
      const u = mix(-1.2, 1.0, i / 20);
      const v = -(0.78 * u + bShift) / 0.52;
      if (v >= -1.4 && v <= 1.4) {
        creasePts.push([u, v, 0.02]);
      }
    }
    if (creasePts.length >= 2) {
      drawCurve3D(g, cam3d, creasePts, P.gold, {st: 3.4, a: surfA * 0.96, glow: 12});
    }

    safeText(g, 'ReLU Hinge Surface', 1495, 818, 23, 'anchor', {
      color: P.lightCyan,
      a: surfA * 0.94,
      weight: 700,
    });
  }

  // Top Hero Equation (single color-coded g.tex)
  if (wEq > 0.005) {
    g.tex(`\\bar{h}_\\theta(x) = \\mathrm{ReLU}\\!\\left(\\textcolor{${P.cyan}}{w}^T \\textcolor{${P.lightCyan}}{x} + \\textcolor{${P.gold}}{b}\\right)`, 960, 106, 44, 'formula', {
      a: clamp(wEq * 2.2),
      write: wEq,
      glow: 10,
    });
  }
}

// ===========================================================================
// s04 · stacking_housing_hidden_units (2288f) — CS229 Notes Fig. 7.2
// ===========================================================================
function stackingHousingHiddenUnits(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tRaw = on(b, 'rawFeats', 52);
  const tFocus = on(b, 'focus', 44);
  const tA1 = on(b, 'hiddenA1', 50);
  const tA2 = on(b, 'hiddenA2', 50);
  const tA3 = on(b, 'hiddenA3', 50);
  const tOut = on(b, 'linOut', 52);
  const wEq = on(b, 'bottomEq', 54);

  const inX = 430;
  const hidX = 960;
  const outX = 1490;
  const inYs = [190, 345, 500, 655];
  const hidYs = [235, 422, 610];
  const outY = 422;
  const hidAct = [tA1, tA2, tA3];
  const hidCols = [P.cyan, P.green, P.purple];

  // Sparse Fig. 7.2 edges: Input -> Hidden
  for (const [src, dst] of HOUSING_SPARSE_EDGES) {
    const ea = hidAct[dst];
    if (ea <= 0.005) continue;
    const x0 = inX + 38;
    const y0 = inYs[src];
    const x1 = hidX - 46;
    const y1 = hidYs[dst];
    g.bezier([x0, y0], [mix(x0, x1, 0.45), y0], [mix(x0, x1, 0.55), y1], [x1, y1], hidCols[dst], {
      st: 3.0,
      a: ea * 0.9,
      t: ea,
      glow: 10 * ea,
      main: true,
    });
  }

  // Hidden -> Output linear edges (with theta weights)
  if (tOut > 0.005) {
    for (let j = 0; j < 3; j++) {
      const x0 = hidX + 46;
      const y0 = hidYs[j];
      const x1 = outX - 48;
      const y1 = outY;
      g.bezier([x0, y0], [mix(x0, x1, 0.45), y0], [mix(x0, x1, 0.55), y1], [x1, y1], P.gold, {
        st: 3.2,
        a: tOut * 0.92,
        t: tOut,
        glow: 12 * tOut,
        main: true,
      });
    }
    g.tex(`\\theta_9`, 1225, 290, 24, 'formula', {color: P.gold, a: tOut * 0.92});
    g.tex(`\\theta_{10}`, 1225, 400, 24, 'formula', {color: P.gold, a: tOut * 0.92});
    g.tex(`\\theta_{11}`, 1225, 555, 24, 'formula', {color: P.gold, a: tOut * 0.92});
  }

  // Left Column: 4 Raw Housing Input Nodes
  const inA = Math.max(intro * 0.82, tRaw);
  safeText(g, 'Inputs', inX, 112, 24, 'anchor', {color: P.lightCyan, a: inA * 0.92, weight: 700});
  for (let i = 0; i < 4; i++) {
    const sy = inYs[i];
    const nodeA = Math.max(intro * 0.55, ease(clamp((tRaw - i * 0.14) / 0.45)));
    drawNodeDisc(g, inX, sy, 36, P.lightCyan, {st: 2.8, a: nodeA, glow: 8, main: true});
    if (i === 0) g.tex(`x_1`, inX, sy, 28, 'formula', {color: P.white, a: nodeA});
    else if (i === 1) g.tex(`x_2`, inX, sy, 28, 'formula', {color: P.white, a: nodeA});
    else if (i === 2) g.tex(`x_3`, inX, sy, 28, 'formula', {color: P.white, a: nodeA});
    else g.tex(`x_4`, inX, sy, 28, 'formula', {color: P.white, a: nodeA});
    safeText(g, HOUSING_FEATURES[i], inX - 58, sy, 24, 'anchor', {
      color: P.white,
      a: nodeA * 0.95,
      align: 'right',
      weight: 700,
    });
  }

  // Middle Column: 3 Semantic Hidden Units (ReLU)
  const hidHeadA = Math.max(intro * 0.35, tFocus, tA1);
  safeText(g, 'Hidden Units', hidX, 112, 24, 'anchor', {color: P.cyan, a: hidHeadA * 0.94, weight: 700});
  for (let j = 0; j < 3; j++) {
    const sy = hidYs[j];
    const ha = Math.max(intro * 0.22, tFocus * 0.4, hidAct[j]);
    const col = hidCols[j];
    drawNodeDisc(g, hidX, sy, 44, col, {st: 3.2, a: ha, glow: 14 * hidAct[j], main: true});
    if (j === 0) g.tex(`a_1`, hidX, sy, 30, 'formula', {color: P.white, a: ha});
    else if (j === 1) g.tex(`a_2`, hidX, sy, 30, 'formula', {color: P.white, a: ha});
    else g.tex(`a_3`, hidX, sy, 30, 'formula', {color: P.white, a: ha});

    if (hidAct[j] > 0.05) {
      safeText(g, HOUSING_HIDDEN[j], hidX, sy + 68, 22, 'anchor', {
        color: col,
        a: hidAct[j] * 0.96,
        weight: 700,
      });
    }
  }

  // Right Column: Linear Price Output Node (explicitly NO ReLU)
  const outA = Math.max(intro * 0.25, tOut);
  safeText(g, 'Linear Output', outX, 112, 24, 'anchor', {color: P.gold, a: outA * 0.95, weight: 700});
  drawNodeDisc(g, outX, outY, 46, P.gold, {st: 3.6, a: outA, glow: 16 * tOut, main: true});
  g.tex(`y`, outX, outY, 34, 'formula', {color: P.gold, a: outA});
  safeText(g, 'Price', outX + 68, outY - 12, 26, 'anchor', {
    color: P.white,
    a: outA * 0.96,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'No ReLU', outX + 68, outY + 22, 21, 'gloss', {
    color: P.gold,
    a: tOut * 0.92,
    align: 'left',
  });

  // Bottom Equation (well above y = 890 subtitle zone)
  if (wEq > 0.005) {
    g.tex(`\\bar{h}_\\theta(x) = \\theta_9 \\textcolor{${P.cyan}}{a_1} + \\theta_{10} \\textcolor{${P.green}}{a_2} + \\theta_{11} \\textcolor{${P.purple}}{a_3} + \\theta_{12}`, 960, 804, 38, 'formula', {
      a: clamp(wEq * 2.2),
      write: wEq,
      glow: 8,
    });
  }
}

// ===========================================================================
// s05 · fully_connected_two_layer (2302f)
// ===========================================================================
function fullyConnectedTwoLayer(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tDense = on(b, 'denseGrow', 64);
  const wL1 = on(b, 'eqLayer1', 54);
  const tFocus = on(b, 'focus', 48);
  const tVecA = on(b, 'vecA', 48);
  const wL2 = on(b, 'layer2', 52);
  const tBrk = on(b, 'brackets', 44);

  const inX = 350;
  const hidX = 960;
  const outX = 1570;
  const inYs = [250, 385, 520, 655];
  const hidYs = [215, 335, 455, 575, 695];
  const outY = 455;
  const focusJ = 1; // highlight hidden unit a_j (j = 2 visually)

  // --- Layer 1 Edges: Smoothly grow from sparse to full d x m bipartite mesh ---
  for (let i = 0; i < inYs.length; i++) {
    for (let j = 0; j < hidYs.length; j++) {
      const isInitial = (i === 0 && j === 0) || (i === 1 && j === 0) || (i === 2 && j === 2) || (i === 3 && j === 4);
      const growT = isInitial ? intro : tDense;
      if (growT <= 0.005) continue;
      const isFocusFan = j === focusJ;
      const baseAlpha = isFocusFan ? mix(0.42, 0.96, tFocus) : mix(0.42, 0.24, tFocus);
      const col = isFocusFan && tFocus > 0.01 ? P.gold : P.cyan;
      const st = isFocusFan ? mix(1.8, 3.0, tFocus) : 1.5;

      // Crossfade cyan -> gold smoothly for focus fan
      if (isFocusFan && tFocus > 0.01 && tFocus < 0.99) {
        const [aC, aG] = crossfade(tFocus);
        g.bezier(
          [inX + 36, inYs[i]],
          [mix(inX, hidX, 0.42), inYs[i]],
          [mix(inX, hidX, 0.58), hidYs[j]],
          [hidX - 38, hidYs[j]],
          P.cyan,
          {st: 2.2, a: growT * 0.55 * aC, t: growT, main: true},
        );
        g.bezier(
          [inX + 36, inYs[i]],
          [mix(inX, hidX, 0.42), inYs[i]],
          [mix(inX, hidX, 0.58), hidYs[j]],
          [hidX - 38, hidYs[j]],
          P.gold,
          {st: 3.0, a: growT * 0.95 * aG, t: growT, glow: 10 * aG, main: true},
        );
      } else {
        g.bezier(
          [inX + 36, inYs[i]],
          [mix(inX, hidX, 0.42), inYs[i]],
          [mix(inX, hidX, 0.58), hidYs[j]],
          [hidX - 38, hidYs[j]],
          col,
          {st, a: growT * baseAlpha, t: growT, glow: isFocusFan ? 10 * tFocus : 0, main: true},
        );
      }
    }
  }

  // --- Layer 2 Edges: All m hidden units -> single output ---
  const l2GlowA = Math.max(intro * 0.55, wL2);
  for (let j = 0; j < hidYs.length; j++) {
    const [aCyan, aGold] = crossfade(wL2);
    if (aCyan > 0.01) {
      g.bezier(
        [hidX + 38, hidYs[j]],
        [mix(hidX, outX, 0.44), hidYs[j]],
        [mix(hidX, outX, 0.56), outY],
        [outX - 44, outY],
        P.green,
        {st: 2.2, a: l2GlowA * 0.6 * aCyan, main: true},
      );
    }
    if (aGold > 0.01) {
      g.bezier(
        [hidX + 38, hidYs[j]],
        [mix(hidX, outX, 0.44), hidYs[j]],
        [mix(hidX, outX, 0.56), outY],
        [outX - 44, outY],
        P.gold,
        {st: 3.0, a: l2GlowA * 0.92 * aGold, glow: 10 * aGold, main: true},
      );
    }
  }

  // Input Nodes (x in R^d)
  for (let i = 0; i < inYs.length; i++) {
    drawNodeDisc(g, inX, inYs[i], 34, P.lightCyan, {st: 2.6, a: intro, glow: 8, main: true});
    if (i === 0) g.tex(`x_1`, inX, inYs[i], 26, 'formula', {color: P.white, a: intro});
    else if (i === 1) g.tex(`x_2`, inX, inYs[i], 26, 'formula', {color: P.white, a: intro});
    else if (i === 2) g.tex(`\\vdots`, inX, inYs[i], 24, 'formula', {color: P.gloss, a: intro});
    else g.tex(`x_d`, inX, inYs[i], 26, 'formula', {color: P.white, a: intro});
  }
  g.tex(`x \\in \\mathbb{R}^d`, inX, 742, 28, 'formula', {color: P.lightCyan, a: intro * 0.95});

  // Hidden Nodes (a in R^m)
  for (let j = 0; j < hidYs.length; j++) {
    const isJ = j === focusJ;
    const [aC, aG] = crossfade(isJ ? tFocus : 0);
    if (aC > 0.01) {
      drawNodeDisc(g, hidX, hidYs[j], 36, P.green, {st: 2.8, a: intro * aC, glow: 8, main: true});
    }
    if (aG > 0.01) {
      drawNodeDisc(g, hidX, hidYs[j], 38, P.gold, {st: 3.4, a: intro * aG, glow: 16, main: true});
    }
    if (j === 0) g.tex(`a_1`, hidX, hidYs[j], 26, 'formula', {color: P.white, a: intro});
    else if (j === 1) g.tex(`a_j`, hidX, hidYs[j], 28, 'formula', {color: isJ && tFocus > 0.5 ? P.gold : P.white, a: intro});
    else if (j === 2) g.tex(`a_3`, hidX, hidYs[j], 26, 'formula', {color: P.white, a: intro});
    else if (j === 3) g.tex(`\\vdots`, hidX, hidYs[j], 24, 'formula', {color: P.gloss, a: intro});
    else g.tex(`a_m`, hidX, hidYs[j], 26, 'formula', {color: P.white, a: intro});
  }

  // Column vector bracket wrapping all m hidden units on vecA
  if (tVecA > 0.005) {
    drawBracket(g, hidX - 58, 174, 738, 'left', {color: P.green, st: 2.8, a: tVecA * 0.92, glow: 10, main: false});
    drawBracket(g, hidX + 58, 174, 738, 'right', {color: P.green, st: 2.8, a: tVecA * 0.92, glow: 10, main: false});
    g.tex(`\\textcolor{${P.green}}{a} \\in \\mathbb{R}^m`, hidX, 766, 28, 'formula', {a: tVecA * 0.96});
  }

  // Output Node
  drawNodeDisc(g, outX, outY, 44, P.gold, {st: 3.4, a: intro, glow: 14 * Math.max(0.4, wL2), main: true});
  g.tex(`\\bar{h}_\\theta`, outX, outY, 28, 'formula', {color: P.gold, a: intro});

  // Layer Index Bracket Annotations [1] and [2]
  const brkA = Math.max(tDense * 0.5, tBrk);
  if (brkA > 0.005) {
    g.tex(`\\text{Layer } \\textcolor{${P.gold}}{[1]}`, 655, 198, 28, 'formula', {
      color: P.cyan,
      a: brkA * 0.95,
      glow: 10 * tBrk,
    });
    g.tex(`\\text{Layer } \\textcolor{${P.gold}}{[2]}`, 1265, 198, 28, 'formula', {
      color: P.gold,
      a: Math.max(wL2 * 0.7, tBrk) * 0.95,
      glow: 10 * tBrk,
    });
  }

  // Top Layer-1 Equation & Bottom Layer-2 Equation (strictly separated, 0 overlap)
  if (wL1 > 0.005) {
    g.tex(`\\textcolor{${P.lightCyan}}{z_j} = \\textcolor{${P.cyan}}{w_j^{[1]T}} x + \\textcolor{${P.gold}}{b_j^{[1]}}, \\qquad \\textcolor{${P.green}}{a_j} = \\mathrm{ReLU}(\\textcolor{${P.lightCyan}}{z_j})`, 960, 98, 36, 'formula', {
      a: clamp(wL1 * 2.2),
      write: wL1,
      glow: 8,
    });
  }
  if (wL2 > 0.005) {
    g.tex(`\\bar{h}_\\theta(x) = \\textcolor{${P.gold}}{w^{[2]T}} \\textcolor{${P.green}}{a} + \\textcolor{${P.gold}}{b^{[2]}}`, 1465, 795, 34, 'formula', {
      a: clamp(wL2 * 2.2),
      write: wL2,
      glow: 10,
    });
  }
}

// ===========================================================================
// s06 · vectorization_and_blas (2730f) — Row-Stacking Morph + r-Layer Chain
// ===========================================================================
function vectorizationAndBlas(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tStack = on(b, 'stackMatrix', 64);
  const tBias = on(b, 'biasVec', 50);
  const wFocus = on(b, 'focus', 52);
  const tBlas = on(b, 'blasGlow', 48);
  const tChain = on(b, 'deepChain', 60);
  const wRec = on(b, 'recursionEq', 54);
  const wParam = on(b, 'paramCount', 56);

  // --- Left Stage (glides cleanly from centered hero layout into left half on tChain!) ---
  const mRows = 4;
  const rowH = 54;
  const matW = mix(370, 290, tChain);
  const matX = mix(360, 148, tChain);
  const matCy = 478;
  // Gap shrinks smoothly from 42px (separated for-loop rows) to 2px (unified BLAS matrix!)
  const gap = mix(42, 2, tStack);
  const totalH = mRows * rowH + (mRows - 1) * gap;
  const matTop = matCy - totalH * 0.5;
  const matBot = matCy + totalH * 0.5;

  const [aLoop, aBlas] = crossfade(tBlas);
  for (let r = 0; r < mRows; r++) {
    const ry = matTop + r * (rowH + gap);
    if (aLoop > 0.01) {
      g.gradRect([matX, ry, matW, rowH], P.blue, P.cyan, {
        line: P.lightCyan,
        st: 1.6,
        a: intro * mix(0.65, 0.88, tStack) * aLoop,
        glow: 6 * tStack,
        main: true,
      });
    }
    if (aBlas > 0.01) {
      g.gradRect([matX, ry, matW, rowH], P.cyan, P.gold, {
        line: P.gold,
        st: 1.8,
        a: intro * 0.92 * aBlas,
        glow: 14 * aBlas,
        main: true,
      });
    }
    const cy = ry + rowH * 0.5;
    if (r === 0) g.tex(`w_1^{[1]T}`, matX + matW * 0.5, cy, 24, 'formula', {color: P.white, a: intro});
    else if (r === 1) g.tex(`w_2^{[1]T}`, matX + matW * 0.5, cy, 24, 'formula', {color: P.white, a: intro});
    else if (r === 2) g.tex(`\\vdots`, matX + matW * 0.5, cy, 22, 'formula', {color: P.white, a: intro});
    else g.tex(`w_m^{[1]T}`, matX + matW * 0.5, cy, 24, 'formula', {color: P.white, a: intro});
  }

  // Matrix brackets snap in smoothly once rows fuse into W^[1]
  if (tStack > 0.15) {
    const brA = ease((tStack - 0.15) / 0.85);
    drawBracket(g, matX - 14, matTop - 6, matBot + 6, 'left', {color: P.cyan, st: 3.0, a: brA, glow: 10 * tBlas});
    drawBracket(g, matX + matW + 14, matTop - 6, matBot + 6, 'right', {color: P.cyan, st: 3.0, a: brA, glow: 10 * tBlas});
    g.tex(`\\textcolor{${P.cyan}}{W^{[1]}} \\in \\mathbb{R}^{m \\times d}`, matX + matW * 0.5, matBot + 42, 26, 'formula', {
      a: brA * 0.96,
    });
  }

  // Column vector x in R^d and bias column vector b^[1] in R^m
  const vecX = mix(845, 528, tChain);
  const xH = 345;
  const xTop = matCy - xH * 0.5;
  const xVecA = Math.max(intro * 0.45, tStack);
  g.gradRect([vecX, xTop, 72, xH], P.blue, P.lightCyan, {
    line: P.lightCyan,
    st: 1.8,
    a: xVecA * 0.72,
    main: true,
  });
  g.tex(`x`, vecX + 36, matCy, 32, 'formula', {color: P.white, a: xVecA});
  g.tex(`d \\times 1`, vecX + 36, xTop + xH + 34, 22, 'formula', {color: P.gloss, a: xVecA * 0.9});

  if (tBias > 0.005) {
    const plusX = mix(992, 636, tChain);
    const bX = mix(1058, 676, tChain);
    const aX = mix(1320, 844, tChain);
    g.tex(`+`, plusX, matCy, 34, 'formula', {color: P.gold, a: tBias});
    const bH = 222;
    const bTop = matCy - bH * 0.5;
    g.gradRect([bX, bTop, 68, bH], P.orange, P.gold, {
      line: P.gold,
      st: 1.8,
      a: tBias * 0.82,
      glow: 10 * tBlas,
      main: true,
    });
    g.tex(`b^{[1]}`, bX + 34, matCy, 26, 'formula', {color: P.white, a: tBias});
    g.tex(`m \\times 1`, bX + 34, bTop + bH + 34, 22, 'formula', {color: P.gold, a: tBias * 0.9});

    // Arrow to activation vector a = ReLU(z)
    g.line([bX + 86, matCy, aX - 14, matCy], P.green, 3.0, tBias * 0.92, true, true, false, 8);
    g.gradRect([aX, bTop, 68, bH], P.green, P.cyan, {
      line: P.green,
      st: 1.8,
      a: tBias * 0.82,
      main: true,
    });
    g.tex(`a`, aX + 34, matCy, 32, 'formula', {color: P.white, a: tBias});
  }

  // Left Upper Vectorized Equation
  if (wFocus > 0.005) {
    g.tex(`z = \\textcolor{${P.cyan}}{W^{[1]}} x + \\textcolor{${P.gold}}{b^{[1]}}, \\quad \\textcolor{${P.green}}{a} = \\mathrm{ReLU}(z)`, mix(875, 515, tChain), 132, 34, 'formula', {
      a: clamp(wFocus * 2.2),
      write: wFocus,
      glow: 8,
    });
  }
  if (tBlas > 0.1) {
    safeText(g, 'Vectorized BLAS', mix(875, 515, tChain), 768, 25, 'anchor', {
      color: P.gold,
      a: tBlas * 0.96,
      weight: 700,
    });
  }

  // Subtle vertical divider separating left single-layer BLAS from right deep r-layer chain
  g.line([968, 145, 968, 800], P.axis, 1.4, Math.max(intro * 0.25, tChain * 0.65), false, false, true);

  // --- Right Stage (x: 1015..1845): r-Layer Matrix Dimension Chain + Parameter Count ---
  if (tChain > 0.005) {
    const chainY = 478;
    const mats: readonly [x: number, w: number, h: number, col: string, col2: string][] = [
      [1035, 138, 178, P.blue, P.cyan],
      [1238, 162, 138, P.cyan, P.green],
      [1465, 132, 114, P.purple, P.magenta],
      [1695, 112, 64, P.orange, P.gold],
    ];
    for (let i = 0; i < mats.length; i++) {
      const [mx, mw, mh, c1, c2] = mats[i];
      const ma = ease(clamp((tChain - i * 0.16) / 0.5));
      if (ma <= 0.005) continue;
      g.gradRect([mx, chainY - mh * 0.5, mw, mh], c1, c2, {
        line: c2,
        st: 1.8,
        a: ma * 0.84,
        glow: 10 * ma,
        main: true,
      });
      if (i === 0) {
        g.tex(`W^{[1]}`, mx + mw * 0.5, chainY, 26, 'formula', {color: P.white, a: ma});
        g.tex(`m_1 \\times d`, mx + mw * 0.5, chainY + mh * 0.5 + 32, 22, 'formula', {color: P.lightCyan, a: ma});
      } else if (i === 1) {
        g.tex(`W^{[2]}`, mx + mw * 0.5, chainY, 26, 'formula', {color: P.white, a: ma});
        g.tex(`m_2 \\times m_1`, mx + mw * 0.5, chainY + mh * 0.5 + 32, 22, 'formula', {color: P.green, a: ma});
      } else if (i === 2) {
        g.tex(`W^{[k]}`, mx + mw * 0.5, chainY, 26, 'formula', {color: P.white, a: ma});
        g.tex(`m_k \\times m_{k-1}`, mx + mw * 0.5, chainY + mh * 0.5 + 32, 22, 'formula', {color: P.purple, a: ma});
      } else {
        g.tex(`W^{[r]}`, mx + mw * 0.5, chainY, 24, 'formula', {color: P.white, a: ma});
        g.tex(`1 \\times m_{r-1}`, mx + mw * 0.5, chainY + mh * 0.5 + 32, 22, 'formula', {color: P.gold, a: ma});
      }
      if (i < mats.length - 1) {
        const nextX = mats[i + 1][0];
        if (i === 2) {
          g.tex(`\\cdots`, (mx + mw + nextX) * 0.5, chainY, 28, 'formula', {color: P.gloss, a: ma});
        } else {
          g.line([mx + mw + 8, chainY, nextX - 10, chainY], P.gloss, 2.2, ma * 0.85, true, false);
        }
      }
    }
  }

  // Right Upper Recursion Formula
  if (wRec > 0.005) {
    g.tex(
      `a^{[k]} = \\mathrm{ReLU}\\!\\left(\\textcolor{${P.cyan}}{W^{[k]}} a^{[k-1]} + \\textcolor{${P.gold}}{b^{[k]}}\\right)`,
      1420,
      132,
      34,
      'formula',
      {a: clamp(wRec * 2.2), write: wRec, glow: 8},
    );
  }

  // Right Lower Total Parameter Count Formula
  if (wParam > 0.005) {
    safeText(g, 'Parameter Count', 1420, 706, 22, 'anchor', {color: P.gloss, a: wParam * 0.92, weight: 700});
    g.tex(`(d+1)m_1 + (m_1+1)m_2 + \\dots + (m_{r-1}+1)m_r`, 1420, 768, 27, 'formula', {
      color: P.gold,
      a: clamp(wParam * 2.2),
      write: wParam,
      glow: 8,
    });
  }
}

// ===========================================================================
// s07 · why_not_identity_question (2514f + 180f hold) — QUESTION #2!
// Strictly preserves pure black clearance around (960, 831) for 3.0s countdown ring!
// ===========================================================================
function whyNotIdentityQuestion(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tChain = on(b, 'chainDraw', 54);
  const tSig = on(b, 'sigmaSpot', 48);
  const tFocus = on(b, 'focus', 48);
  const tDropB = on(b, 'dropBias', 48);
  const tId = on(b, 'identityMorph', 64);
  const tHund = on(b, 'hundredLayers', 52);

  // Horizontal r-layer chain centered at y = 395 (leaves y = 755..885 100% pure black for countdown ring!)
  const cy = 395;
  const chainA = Math.max(intro * 0.85, tChain);
  const [aCyan, aGold] = crossfade(tId);

  // Tall architectural input column vector x (gives crisp vertical visual presence: y = 215..575 -> 40.4% height!)
  const xStart = 148;
  g.gradRect([xStart - 28, cy - 180, 56, 360], P.blue, P.lightCyan, {
    line: P.lightCyan,
    st: 2.0,
    a: chainA * 0.78,
    glow: 10,
    main: true,
  });
  g.tex(`x`, xStart, cy, 34, 'formula', {color: P.white, a: chainA});

  // Matrix blocks W^[1], W^[2], ..., W^[r] and sigma activation circles between them
  const matXs = [332, 742, 1152, 1525];
  const sigXs = [537, 947];
  const matW = 128;
  const matH = 186;

  // Connectors
  g.line([xStart + 32, cy, matXs[0] - matW * 0.5 - 8, cy], P.lightCyan, 2.8, chainA * 0.9, true, true);
  g.line([matXs[0] + matW * 0.5 + 6, cy, sigXs[0] - 44, cy], P.cyan, 2.8, chainA * 0.9, true, true);
  g.line([sigXs[0] + 44, cy, matXs[1] - matW * 0.5 - 8, cy], P.cyan, 2.8, chainA * 0.9, true, true);
  g.line([matXs[1] + matW * 0.5 + 6, cy, sigXs[1] - 44, cy], P.cyan, 2.8, chainA * 0.9, true, true);
  g.line([sigXs[1] + 44, cy, matXs[2] - matW * 0.5 - 8, cy], P.cyan, 2.8, chainA * 0.9, true, true);
  g.tex(`\\cdots`, 1338, cy, 38, 'formula', {color: P.gloss, a: chainA * 0.92});
  g.line([matXs[3] + matW * 0.5 + 8, cy, 1732, cy], P.gold, 3.0, chainA * 0.94, true, true);

  // Output node
  drawNodeDisc(g, 1774, cy, 38, P.gold, {st: 3.2, a: chainA, glow: 14 * Math.max(0.4, tHund), main: true});
  g.tex(`\\bar{h}_\\theta`, 1774, cy, 26, 'formula', {color: P.gold, a: chainA});

  // Linear Matrix Blocks W^[k] (charge with golden aura as identity morph + 100 layers cue arrives!)
  const matGoldGlow = Math.max(tId * 0.55, tHund);
  const [mCyan, mGold] = crossfade(matGoldGlow);
  for (let i = 0; i < matXs.length; i++) {
    const mx = matXs[i];
    if (mCyan > 0.01) {
      g.gradRect([mx - matW * 0.5, cy - matH * 0.5, matW, matH], P.blue, P.cyan, {
        line: P.lightCyan,
        st: 2.0,
        a: chainA * 0.84 * mCyan,
        glow: 8 * mCyan,
        main: true,
      });
    }
    if (mGold > 0.01) {
      g.gradRect([mx - matW * 0.5, cy - matH * 0.5, matW, matH], P.orange, P.gold, {
        line: P.gold,
        st: 2.4,
        a: chainA * 0.92 * mGold,
        glow: 16 * mGold,
        main: true,
      });
    }
    if (i === 0) g.tex(`W^{[1]}`, mx, cy, 32, 'formula', {color: P.white, a: chainA});
    else if (i === 1) g.tex(`W^{[2]}`, mx, cy, 32, 'formula', {color: P.white, a: chainA});
    else if (i === 2) g.tex(`W^{[3]}`, mx, cy, 32, 'formula', {color: P.white, a: chainA});
    else g.tex(`W^{[r]}`, mx, cy, 32, 'formula', {color: P.white, a: chainA});

    // Bias tags + b^[k] drop smoothly to 0 on dropBias cue
    const biasVis = chainA * (1 - tDropB);
    if (biasVis > 0.01) {
      if (i === 0) g.tex(`+\\,b^{[1]}`, mx, cy + 124, 22, 'formula', {color: P.gloss, a: biasVis * 0.85});
      else if (i === 1) g.tex(`+\\,b^{[2]}`, mx, cy + 124, 22, 'formula', {color: P.gloss, a: biasVis * 0.85});
      else if (i === 2) g.tex(`+\\,b^{[3]}`, mx, cy + 124, 22, 'formula', {color: P.gloss, a: biasVis * 0.85});
      else g.tex(`+\\,b^{[r]}`, mx, cy + 124, 22, 'formula', {color: P.gloss, a: biasVis * 0.85});
    }
  }

  // Sigma Activation Circles: ReLU kink morphs smoothly into straight diagonal y = z!
  for (const sx of sigXs) {
    if (aCyan > 0.01) {
      drawNodeDisc(g, sx, cy, 42, P.cyan, {st: 3.2, a: chainA * aCyan, glow: 14 * Math.max(tSig, tFocus), main: true});
      drawMiniReluIcon(g, sx, cy, 38, P.cyan, chainA * aCyan, tId, 10 * tSig);
    }
    if (aGold > 0.01) {
      drawNodeDisc(g, sx, cy, 42, P.coral, {st: 3.4, a: chainA * aGold, glow: 14 * aGold, main: true});
      drawMiniReluIcon(g, sx, cy, 38, P.coral, chainA * aGold, tId, 12 * aGold);
    }
    g.tex(`\\sigma`, sx, cy - 68, 30, 'formula', {
      color: tId > 0.5 ? P.coral : P.cyan,
      a: chainA * Math.max(0.75, tSig),
    });
    if (tFocus > 0.05) {
      drawRing(g, sx, cy, 54, P.gold, {st: 1.8, a: tFocus * (1 - tId * 0.4) * 0.72, glow: 8});
    }
  }

  // Top condition equation: sigma(z) = z, b^[k] = 0
  if (tId > 0.005) {
    g.tex(
      `\\textcolor{${P.coral}}{\\sigma(z) = z}, \\qquad \\textcolor{${P.gloss}}{b^{[k]} = 0}`,
      960,
      152,
      44,
      'formula',
      {a: clamp(tId * 2.2), write: tId, glow: 10},
    );
  }

  // Span bracket under the matrix stack for 2 or 100 layers
  if (tHund > 0.005) {
    const bx0 = matXs[0] - matW * 0.5;
    const bx1 = matXs[3] + matW * 0.5;
    const by = 552;
    g.path(
      [
        [bx0, by - 14],
        [bx0, by],
        [bx1, by],
        [bx1, by - 14],
      ],
      P.gold,
      2.4,
      tHund * 0.9,
      true,
      false,
      8,
    );
    g.tex(`r = 2 \\;\\text{or}\\; 100 \\;\\text{layers}`, 960, 602, 34, 'formula', {
      color: P.gold,
      a: tHund * 0.96,
      glow: 8,
    });
    safeText(g, 'Expressive Power?', 960, 694, 42, 'question', {
      color: P.gold,
      a: tHund * 0.98,
      weight: 700,
    });
  }
}

// ===========================================================================
// s08 · identity_collapse_proof (2729f) — 300gsm ARCHIVAL COTTON-PAPER PLATE #2!
// Pure English, zero CJK, PAPER_INK + watercolor + fountain-pen ink, Ma & Ng §7.2 pp. 91-93
// ===========================================================================
function identityCollapseProof(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tSetup = on(b, 'setup', 46);
  const wStep1 = on(b, 'step1', 48);
  const wStep2 = on(b, 'step2', 44);
  const wStep3 = on(b, 'step3', 48);
  const wCollapse = on(b, 'collapse', 52);
  const tFocus = on(b, 'focus', 48);
  const tRestore = on(b, 'restore', 50);
  const wPhi = on(b, 'phiDef', 50);
  const wEq737 = on(b, 'eq737', 54);

  // Brief physical settle over first 48f, then 100% locked identity (0 shimmer!)
  const settle = ease(clamp(b.frame / 48));
  if (settle < 0.9999) {
    g.camera(mix(1.014, 1.0, settle), 0, mix(-7, 0, settle), [960, 458]);
  }

  // 300gsm archival cotton rag sheet (85.2% wide, 84.5% high <= 86%, bottom y = 834 << 890)
  const px = 142;
  const py = 82;
  const pw = 1636;
  const ph = 752;
  g.paper([px, py, pw, ph], intro, 22908);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;
  const verm = PAPER_INK.vermilion;
  const prus = PAPER_INK.prussian;
  const emer = PAPER_INK.emerald;
  const ochr = PAPER_INK.ochre;

  // --- Scholarly Masthead & Hand-Ruled Double Booktabs Rule ---
  safeText(g, 'Linear Collapse & Representation Learning', 960, 122, 30, 'anchor', {
    color: ink,
    a: intro * 0.96,
    weight: 700,
  });
  g.booktabsRule(212, 1708, 158, ruleInk, {
    a: intro * 0.85,
    t: ease(clamp(b.frame / 48)),
    double: true,
    seed: 201,
  });

  // Hand-ruled vertical margin separating Left Proof (Eqs. 7.32-7.36) and Right Representation (Eq. 7.37)
  g.inkLine([960, 186, 960, 792], ruleInk, {
    st: 1.3,
    a: intro * 0.58,
    t: ease(clamp((b.frame - 16) / 56)),
    wobble: 0.45,
    wetTip: false,
    seed: 203,
  });

  // =========================================================================
  // LEFT COLUMN (x: 210..925): Eqs. 7.32-7.36 Five-Step Linear Collapse Proof
  // =========================================================================
  g.watercolor([216, 186, 8, 36], verm, {a: intro * 0.9, t: intro, style: 'bar', seed: 205, pooling: 0.85});
  safeText(g, 'Linear Collapse', 240, 204, 24, 'anchor', {
    color: verm,
    a: intro * 0.96,
    align: 'left',
    weight: 700,
  });

  // Assumption premise
  if (tSetup > 0.005) {
    g.watercolor([222, 238, 670, 46], PAPER_INK.ochreWash, {
      a: tSetup * 0.42,
      t: tSetup,
      style: 'wash',
      seed: 207,
      pooling: 0.6,
    });
    g.tex(
      `\\sigma(z) = z, \\qquad b^{[1]} = b^{[2]} = 0`,
      556,
      261,
      28,
      'formula',
      {color: ochr, a: tSetup, ink: 'fountain'},
    );
  }

  // Aligned 5-step collapse chain (x = 246 left-aligned at '=' column)
  const eqX = 248;
  if (wStep1 > 0.005) {
    g.tex(
      `\\bar{h}_\\theta(x) = W^{[2]}\\,\\sigma\\!\\left(z^{[1]}\\right)`,
      eqX,
      334,
      32,
      'formula',
      {color: ink, a: clamp(wStep1 * 2.2), align: 'left', write: wStep1, ink: 'fountain'},
    );
  }
  if (wStep2 > 0.005) {
    g.tex(
      `= W^{[2]}\\,z^{[1]}`,
      eqX + 114,
      406,
      32,
      'formula',
      {color: ink, a: clamp(wStep2 * 2.2), align: 'left', write: wStep2, ink: 'fountain'},
    );
  }
  if (wStep3 > 0.005) {
    g.tex(
      `= W^{[2]}\\,W^{[1]}\\,x`,
      eqX + 114,
      478,
      32,
      'formula',
      {color: ink, a: clamp(wStep3 * 2.2), align: 'left', write: wStep3, ink: 'fountain'},
    );
  }

  // Final collapsed step with translucent vermilion/gold watercolor highlight wash
  if (wCollapse > 0.005) {
    g.watercolor([344, 530, 310, 62], PAPER_INK.vermilionWash, {
      a: wCollapse * 0.56,
      t: wCollapse,
      style: 'wash',
      seed: 211,
      pooling: 0.85,
    });
    g.tex(
      `= \\textcolor{${verm}}{\\tilde{W}}\\,x`,
      eqX + 114,
      561,
      38,
      'formula',
      {color: ink, a: clamp(wCollapse * 2.2), align: 'left', write: wCollapse, ink: 'fountain'},
    );
  }

  // Hand-inked arrow & definition of collapsed matrix W tilde + Linear Regression verdict
  if (tFocus > 0.005) {
    g.inkBezier([560, 588], [585, 622], [585, 646], [560, 666], verm, {
      st: 2.2,
      a: tFocus * 0.9,
      t: tFocus,
      arrow: true,
      seed: 215,
      wobble: 0.85,
    });
    g.tex(`\\textcolor{${verm}}{\\tilde{W}} = W^{[2]} W^{[1]}`, 438, 666, 30, 'formula', {
      color: ink,
      a: tFocus * 0.96,
      ink: 'fountain',
    });

    g.watercolor([282, 756, 520, 14], PAPER_INK.goldWash, {
      a: tFocus * 0.85,
      t: tFocus,
      style: 'underline',
      seed: 219,
      pooling: 0.8,
    });
    safeText(g, 'Collapses to Linear Regression', 542, 738, 25, 'anchor', {
      color: verm,
      a: tFocus * 0.96,
      weight: 700,
    });
  }

  // =========================================================================
  // RIGHT COLUMN (x: 998..1715): Eq. 7.37 Learned Feature Map vs Fixed Kernel
  // =========================================================================
  const rightA = Math.max(intro * 0.25, tRestore);
  g.watercolor([1004, 186, 8, 36], prus, {a: rightA * 0.9, t: rightA, style: 'bar', seed: 223, pooling: 0.85});
  safeText(g, 'Learned Feature Map', 1028, 204, 24, 'anchor', {
    color: prus,
    a: rightA * 0.96,
    align: 'left',
    weight: 700,
  });

  // phi_beta(x) = a^[r-1]
  if (wPhi > 0.005) {
    g.watercolor([1022, 246, 652, 62], PAPER_INK.emeraldWash, {
      a: wPhi * 0.44,
      t: wPhi,
      style: 'wash',
      seed: 227,
      pooling: 0.65,
    });
    g.tex(
      `\\textcolor{${emer}}{\\phi_\\beta(x)} = a^{[r-1]}`,
      1348,
      277,
      36,
      'formula',
      {color: ink, a: clamp(wPhi * 2.2), write: wPhi, ink: 'fountain'},
    );
  }

  // Eq. 7.37 Master Representation Equation
  if (wEq737 > 0.005) {
    const eq737W = measureTex(`\\bar{h}_\\theta(x) = W^{[r]} \\phi_\\beta(x) + b^{[r]}`, 38).width;
    g.watercolor([1348 - eq737W * 0.5 - 24, 344, eq737W + 48, 72], PAPER_INK.prussianWash, {
      a: wEq737 * 0.46,
      t: wEq737,
      style: 'wash',
      seed: 229,
      pooling: 0.78,
    });
    g.tex(
      `\\bar{h}_\\theta(x) = \\textcolor{${prus}}{W^{[r]}}\\,\\textcolor{${emer}}{\\phi_\\beta(x)} + \\textcolor{${ochr}}{b^{[r]}}`,
      1348,
      380,
      38,
      'formula',
      {color: ink, a: clamp(wEq737 * 2.2), write: wEq737, ink: 'fountain'},
    );
  }

  // Single booktabs rule separating Eq. 7.37 from Kernel vs Learned Map contrast
  g.booktabsRule(1015, 1692, 466, ruleInk, {
    a: rightA * 0.62,
    t: rightA,
    double: false,
    seed: 233,
  });

  // Upper Row: Fixed Kernel phi(x)
  if (tRestore > 0.005) {
    g.watercolor([1018, 502, 7.5, 64], sepia, {a: tRestore * 0.9, t: tRestore, style: 'bar', seed: 239});
    g.watercolor([1032, 500, 646, 68], PAPER_INK.goldWash, {
      a: tRestore * 0.34,
      t: tRestore,
      style: 'wash',
      seed: 241,
      pooling: 0.5,
    });
    safeText(g, 'Fixed Kernel', 1054, 534, 24, 'anchor', {
      color: sepia,
      a: tRestore * 0.96,
      align: 'left',
      weight: 700,
    });
    g.tex(`\\phi(x)`, 1356, 534, 34, 'formula', {color: sepia, a: tRestore * 0.95, ink: 'fountain'});
    safeText(g, 'Hand-Crafted', 1656, 534, 21, 'gloss', {
      color: sepia,
      a: tRestore * 0.88,
      align: 'right',
    });
  }

  // Downward fountain-pen transition arrow
  if (wPhi > 0.005) {
    g.inkLine([1356, 582, 1356, 636], emer, {
      st: 2.6,
      a: wPhi * 0.92,
      t: wPhi,
      arrow: true,
      seed: 245,
      wobble: 0.6,
    });

    // Lower Row: Learned Map phi_beta(x)
    g.watercolor([1018, 654, 7.5, 68], emer, {a: wPhi * 0.94, t: wPhi, style: 'bar', seed: 251});
    g.watercolor([1032, 652, 646, 72], PAPER_INK.emeraldWash, {
      a: wPhi * 0.54,
      t: wPhi,
      style: 'wash',
      seed: 257,
      pooling: 0.72,
    });
    safeText(g, 'Learned Map', 1054, 688, 24, 'anchor', {
      color: emer,
      a: wPhi * 0.98,
      align: 'left',
      weight: 700,
    });
    g.tex(`\\textcolor{${emer}}{\\phi_\\beta(x)}`, 1356, 688, 36, 'formula', {
      a: wPhi * 0.98,
      ink: 'fountain',
    });
    safeText(g, 'Learned End-to-End', 1656, 688, 21, 'anchor', {
      color: ink,
      a: wPhi * 0.94,
      align: 'right',
      weight: 700,
    });
  }

  // Archival attribution bottom-right (y = 824 <= 846, pure English)
  safeText(g, 'Ma & Ng, CS229 Notes, §7.2, pp. 91–93', px + pw - 48, py + ph - 22, 19, 'source', {
    color: sepia,
    a: intro * 0.9,
    align: 'right',
  });
}

// ===========================================================================
// s09 · modern_activation_zoo (3025f) — CS229 Notes Fig. 7.3 (7+ Activations + GELU)
// ===========================================================================
const ZOO_AX = createAxes2D({
  x0: 138,
  y0: 762,
  x1: 1278,
  y1: 128,
  xRange: [-4, 4],
  yRange: [-1.2, 5.0],
});

function modernActivationZoo(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tAxes = on(b, 'axes', 46);
  const tSig = on(b, 'sigTanh', 52);
  const tVan = on(b, 'vanish', 48);
  const tFocus = on(b, 'focus', 46);
  const tRelu = on(b, 'reluCurve', 50);
  const tSharp = on(b, 'sharpCorner', 44);
  const tLeaky = on(b, 'leakySoft', 52);
  const tSwish = on(b, 'swishSq', 50);
  const tSq = on(b, 'reluSq', 50);
  const tGelu = on(b, 'geluHero', 56);

  const axA = Math.max(intro * 0.85, tAxes);
  const ox = ZOO_AX.px(0);
  const oy = ZOO_AX.py(0);

  // Translucent coral vanishing-gradient saturation bands at z < -2.3 & z > 2.3 (fades down once ReLU arrives)
  const vanBandA = tVan * mix(1, 0.22, tRelu);
  if (vanBandA > 0.005) {
    const xL1 = ZOO_AX.px(-2.3);
    const xR0 = ZOO_AX.px(2.3);
    g.poly(
      [
        [ZOO_AX.x0, ZOO_AX.y1],
        [xL1, ZOO_AX.y1],
        [xL1, ZOO_AX.y0],
        [ZOO_AX.x0, ZOO_AX.y0],
      ],
      {fill: P.coral, a: vanBandA * 0.14, fillAlpha: 1, main: false},
    );
    g.poly(
      [
        [xR0, ZOO_AX.y1],
        [ZOO_AX.x1, ZOO_AX.y1],
        [ZOO_AX.x1, ZOO_AX.y0],
        [xR0, ZOO_AX.y0],
      ],
      {fill: P.coral, a: vanBandA * 0.14, fillAlpha: 1, main: false},
    );
    safeText(g, 'Vanishing Gradient', ZOO_AX.px(-3.15), ZOO_AX.py(4.35), 21, 'anchor', {
      color: P.coral,
      a: vanBandA * 0.94,
      weight: 700,
    });
    safeText(g, 'Saturates', ZOO_AX.px(3.15), ZOO_AX.py(4.35), 21, 'anchor', {
      color: P.coral,
      a: vanBandA * 0.94,
      weight: 700,
    });
  }

  // Subtle coordinate grid + centered origin axes
  for (const xt of [-4, -3, -2, -1, 1, 2, 3, 4]) {
    const sx = ZOO_AX.px(xt);
    g.line([sx, ZOO_AX.y0, sx, ZOO_AX.y1], P.axis, 1, axA * 0.14);
    g.line([sx, oy - 5, sx, oy + 5], P.gloss, 1.8, axA * 0.84);
    g.text(String(xt), sx, oy + 26, 20, 'number', {color: P.gloss, a: axA * 0.85});
  }
  for (const yt of [-1, 1, 2, 3, 4, 5]) {
    const sy = ZOO_AX.py(yt);
    g.line([ZOO_AX.x0, sy, ZOO_AX.x1, sy], P.axis, 1, axA * 0.14);
    g.line([ox - 5, sy, ox + 5, sy], P.gloss, 1.8, axA * 0.84);
    g.text(String(yt), ox - 16, sy, 20, 'number', {color: P.gloss, a: axA * 0.85, align: 'right'});
  }
  g.line([ZOO_AX.x0, oy, ZOO_AX.x1 + 16, oy], P.gloss, 2.4, axA * 0.94, true, true);
  g.line([ox, ZOO_AX.y0, ox, ZOO_AX.y1 - 14], P.gloss, 2.4, axA * 0.94, true, true);
  g.tex(`z`, ZOO_AX.x1 + 26, oy, 26, 'formula', {color: P.gloss, a: axA * 0.92, align: 'left'});
  g.tex(`\\sigma(z)`, ox + 16, ZOO_AX.y1 - 12, 26, 'formula', {color: P.white, a: axA * 0.94, align: 'left'});

  // Dim older curves gently when GELU hero takes center stage
  const dimOld = mix(1, 0.34, tGelu);

  // 1. Sigmoid (purple) & 2. Tanh (magenta)
  if (tSig > 0.005) {
    drawCurve2D(g, ZOO_AX, ACTIVATIONS.sigmoid, {
      color: P.purple,
      st: mix(3.4, 4.0, tFocus * (1 - tRelu)),
      a: tSig * dimOld * 0.95,
      t: tSig,
      glow: 8 * dimOld,
      main: true,
    });
    drawCurve2D(g, ZOO_AX, ACTIVATIONS.tanh, {
      color: P.magenta,
      st: 3.2,
      a: tSig * dimOld * 0.92,
      t: tSig,
      glow: 8 * dimOld,
      main: true,
    });
  }

  // 3. ReLU (cyan) + sharp corner reticle at origin
  if (tRelu > 0.005) {
    drawCurve2D(g, ZOO_AX, ACTIVATIONS.relu, {
      color: P.cyan,
      st: 3.6,
      a: tRelu * dimOld * 0.96,
      t: tRelu,
      glow: 10 * dimOld,
      main: true,
    });
  }
  if (tSharp > 0.005) {
    const shA = tSharp * (1 - tGelu);
    if (shA > 0.005) {
      drawRing(g, ox, oy, 16, P.coral, {st: 2.6, a: shA * 0.92, glow: 10});
      safeText(g, 'Non-Smooth', ox - 24, oy - 42, 20, 'anchor', {
        color: P.coral,
        a: shA * 0.94,
        align: 'right',
        weight: 700,
      });
    }
  }

  // 4. Leaky ReLU (lightCyan dashed) & 5. Softplus (blue)
  if (tLeaky > 0.005) {
    drawCurve2D(g, ZOO_AX, ACTIVATIONS.leakyRelu, {
      color: P.lightCyan,
      st: 2.6,
      a: tLeaky * dimOld * 0.92,
      t: tLeaky,
      dashed: true,
      glow: 4,
      main: false,
    });
    drawCurve2D(g, ZOO_AX, ACTIVATIONS.softplus, {
      color: P.blue,
      st: 3.0,
      a: tLeaky * dimOld * 0.92,
      t: tLeaky,
      glow: 6 * dimOld,
      main: false,
    });
  }

  // 6. Swish / SiLU (green)
  if (tSwish > 0.005) {
    drawCurve2D(g, ZOO_AX, ACTIVATIONS.swish, {
      color: P.green,
      st: 3.2,
      a: tSwish * dimOld * 0.94,
      t: tSwish,
      glow: 8 * dimOld,
      main: false,
    });
  }

  // 7. ReLU^2 (orange, clipped cleanly at y = 5 matching Fig. 7.3)
  if (tSq > 0.005) {
    drawCurve2D(g, ZOO_AX, z => Math.min(5.0, ACTIVATIONS.reluSq(z)), {
      xMin: -4,
      xMax: 2.24,
      color: P.orange,
      st: 3.2,
      a: tSq * dimOld * 0.94,
      t: tSq,
      glow: 8 * dimOld,
      main: false,
    });
  }

  // 8. GELU Hero Curve (radiant gold + negative dip highlight at z = -0.75)
  if (tGelu > 0.005) {
    drawCurve2D(g, ZOO_AX, ACTIVATIONS.gelu, {
      color: P.gold,
      st: 4.6,
      a: tGelu * 0.98,
      t: tGelu,
      glow: 16,
      main: true,
    });
    if (tGelu > 0.5) {
      const dipA = ease((tGelu - 0.5) / 0.5);
      const dx = ZOO_AX.px(-0.75);
      const dy = ZOO_AX.py(ACTIVATIONS.gelu(-0.75));
      g.line([dx, oy, dx, dy], P.gold, 2.2, dipA * 0.9, false, false, true, 8);
      drawRing(g, dx, dy, 12, P.gold, {st: 2.6, a: dipA * 0.95, glow: 10});
      drawGlowDot(g, dx, dy, 4.8, P.white, {a: dipA, glow: 8});
      safeText(g, 'Negative Dip', dx - 18, dy + 42, 21, 'anchor', {
        color: P.gold,
        a: dipA * 0.96,
        align: 'right',
        weight: 700,
      });
    }
  }

  // --- Right Legend Column (x: 1358..1845): Pure color-coded swatches, zero boxes! ---
  const legX = 1368;
  const legendEntries: readonly [label: string, col: string, alpha: number, highlight: number][] = [
    ['Sigmoid', P.purple, tSig * mix(1, 0.5, tGelu), tFocus * (1 - tRelu)],
    ['Tanh', P.magenta, tSig * mix(1, 0.5, tGelu), 0],
    ['ReLU', P.cyan, tRelu * mix(1, 0.5, tGelu), tSharp * (1 - tLeaky)],
    ['Leaky ReLU', P.lightCyan, tLeaky * mix(1, 0.5, tGelu), 0],
    ['Softplus', P.blue, tLeaky * mix(1, 0.5, tGelu), 0],
    ['Swish / SiLU', P.green, tSwish * mix(1, 0.5, tGelu), 0],
    ['ReLU²', P.orange, tSq * mix(1, 0.5, tGelu), 0],
    ['GELU', P.gold, tGelu, tGelu],
  ];
  for (let i = 0; i < legendEntries.length; i++) {
    const [lbl, col, la, hi] = legendEntries[i];
    if (la <= 0.005) continue;
    const ly = 166 + i * 54;
    g.line([legX, ly, legX + 46, ly], col, mix(3.2, 5.0, hi), la, false, true, lbl === 'Leaky ReLU', 12 * hi);
    safeText(g, lbl, legX + 64, ly, 24, 'anchor', {
      color: hi > 0.4 ? col : P.white,
      a: la * 0.96,
      align: 'left',
      weight: hi > 0.4 ? 700 : 400,
    });
  }

  // Gating note for Sigmoid on focus
  if (tFocus > 0.05 && tGelu < 0.95) {
    const gateNoteA = tFocus * (1 - tGelu);
    safeText(g, 'MoE & Gated Attention', legX + 64, 198, 20, 'gloss', {
      color: P.purple,
      a: gateNoteA * 0.88,
      align: 'left',
    });
  }

  // GELU Formula cleanly placed in lower-right below legend (zero overlap with axes!)
  if (tGelu > 0.005) {
    g.tex(
      `\\frac{z}{2}\\!\\left(1 + \\mathrm{erf}\\!\\left(\\frac{z}{\\sqrt{2}}\\right)\\right)`,
      1595,
      688,
      34,
      'formula',
      {color: P.gold, a: clamp(tGelu * 2.2), write: tGelu, glow: 10},
    );
    safeText(g, 'BERT · Diffusion Transformers', 1595, 766, 20, 'gloss', {
      color: P.gloss,
      a: tGelu * 0.9,
    });
  }
}

// ===========================================================================
// s10 · gated_activations_and_dims (2961f) — GLU/SwiGLU Circuit + Dimension Funnel
// ===========================================================================
function gatedActivationsAndDims(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tGlu = on(b, 'gluBranch', 54);
  const wGluEq = on(b, 'gluEq', 54);
  const tSwi = on(b, 'focus', 48);
  const tFun = on(b, 'dimFunnel', 54);
  const tVocab = on(b, 'vocab250k', 44);
  const tRgb = on(b, 'rgb256', 44);
  const tComp = on(b, 'compact2k', 58);
  const tInt = on(b, 'interior', 56);

  // =========================================================================
  // UPPER TIER (y: 78..435): GLU / SwiGLU Dual-Branch Gating Circuit
  // =========================================================================
  const gluA = Math.max(intro * 0.85, tGlu);
  const inX = 162;
  const midY = 262;
  const topY = 166;
  const botY = 358;
  const mulX = 955;

  // Input vector h
  drawNodeDisc(g, inX, midY, 34, P.lightCyan, {st: 2.8, a: gluA, glow: 10, main: true});
  g.tex(`h`, inX, midY, 32, 'formula', {color: P.white, a: gluA});

  // Fork Bezier tracks to upper affine & lower gated branch
  g.bezier([inX + 36, midY], [250, midY], [268, topY], [346, topY], P.cyan, {
    st: 2.8,
    a: gluA * 0.9,
    t: gluA,
    arrow: true,
    glow: 8,
    main: true,
  });
  g.bezier([inX + 36, midY], [250, midY], [268, botY], [346, botY], P.purple, {
    st: 2.8,
    a: gluA * 0.9,
    t: gluA,
    arrow: true,
    glow: 8,
    main: true,
  });

  // Upper Linear Branch: W_1 h + b_1
  g.gradRect([354, topY - 34, 240, 68], P.blue, P.cyan, {
    line: P.lightCyan,
    st: 1.8,
    a: gluA * 0.86,
    glow: 8,
    main: true,
  });
  g.tex(`W_1 h + b_1`, 474, topY, 28, 'formula', {color: P.white, a: gluA});

  // Lower Gated Branch: W_2 h + b_2 -> g(.)
  g.gradRect([354, botY - 34, 240, 68], P.purple, P.magenta, {
    line: P.purple,
    st: 1.8,
    a: gluA * 0.86,
    glow: 8,
    main: true,
  });
  g.tex(`W_2 h + b_2`, 474, botY, 28, 'formula', {color: P.white, a: gluA});

  // Gate activation g(.) block (smoothly crossfades purple -> emerald Swish on focus!)
  g.line([596, botY, 666, botY], P.purple, 2.6, gluA * 0.9, true, false);
  const [gPurp, gGreen] = crossfade(tSwi);
  if (gPurp > 0.01) {
    g.gradRect([674, botY - 34, 132, 68], P.purple, P.blue, {
      line: P.purple,
      st: 1.8,
      a: gluA * 0.88 * gPurp,
      glow: 8,
      main: true,
    });
  }
  if (gGreen > 0.01) {
    g.gradRect([674, botY - 34, 132, 68], P.green, P.cyan, {
      line: P.gold,
      st: 2.2,
      a: gluA * 0.94 * gGreen,
      glow: 14,
      main: true,
    });
  }
  g.tex(`g(\\cdot)`, 740, botY, 28, 'formula', {color: P.white, a: gluA});

  if (tSwi > 0.05) {
    safeText(g, 'SwiGLU · LLaMA · Qwen', 740, botY + 58, 21, 'anchor', {
      color: P.gold,
      a: tSwi * 0.96,
      weight: 700,
    });
  }

  // Merge both branches into glowing elementwise multiply node (odot)
  g.bezier([598, topY], [790, topY], [855, midY], [mulX - 42, midY], P.cyan, {
    st: 2.8,
    a: gluA * 0.92,
    t: gluA,
    arrow: true,
    glow: 8,
    main: true,
  });
  g.bezier([810, botY], [868, botY], [888, midY], [mulX - 42, midY], P.green, {
    st: 2.8,
    a: gluA * 0.92,
    t: gluA,
    arrow: true,
    glow: 10 * Math.max(0.4, tSwi),
    main: true,
  });

  drawNodeDisc(g, mulX, midY, 38, P.gold, {st: 3.4, a: gluA, glow: 16 * Math.max(0.4, wGluEq), main: true});
  g.tex(`\\odot`, mulX, midY, 36, 'formula', {color: P.gold, a: gluA});
  g.line([mulX + 42, midY, 1080, midY], P.gold, 3.0, gluA * 0.94, true, true, false, 10);

  // Right-side GLU equation
  if (wGluEq > 0.005) {
    g.tex(`\\mathrm{GLU}(h) = (\\textcolor{${P.cyan}}{W_1 h + b_1}) \\odot \\textcolor{${P.green}}{g(W_2 h + b_2)}`, 1472, midY, 30, 'formula', {
      a: clamp(wGluEq * 2.2),
      write: wGluEq,
      glow: 8,
    });
  }

  // Subtle horizontal tier separator
  g.line([110, 456, 1810, 456], P.axis, 1.4, Math.max(intro * 0.25, tFun * 0.65), false, false, true);

  // =========================================================================
  // LOWER TIER (y: 492..848): High-Dim Input -> Compact Constant Hidden Width
  // =========================================================================
  const funA = Math.max(intro * 0.22, tFun);
  if (funA > 0.005) {
    const fCy = 678;
    const rawX = 158;
    const rawW = 220;
    const rawH = 264;
    const compX = 632;
    const compH = 82;

    // Massive high-dimensional raw input slab
    g.gradRect([rawX, fCy - rawH * 0.5, rawW, rawH], P.coral, P.orange, {
      line: P.coral,
      st: 2.0,
      a: funA * 0.86,
      glow: 10 * Math.max(tVocab, tRgb),
      main: true,
    });
    safeText(g, 'Raw Input', rawX + rawW * 0.5, fCy - rawH * 0.5 - 26, 22, 'anchor', {
      color: P.coral,
      a: funA * 0.95,
      weight: 700,
    });
    if (tVocab > 0.05) {
      safeText(g, '250k Vocab', rawX + rawW * 0.5, fCy - 34, 23, 'number', {
        color: P.white,
        a: tVocab * 0.98,
        weight: 700,
      });
    }
    if (tRgb > 0.05) {
      safeText(g, '256×256×3 RGB', rawX + rawW * 0.5, fCy + 34, 21, 'number', {
        color: P.white,
        a: tRgb * 0.98,
        weight: 700,
      });
    }

    // Smooth funnel polygon compressing tall input (264px) into compact hidden width (82px)
    const compT = Math.max(tFun * 0.35, tComp);
    const fx0 = rawX + rawW + 6;
    const fx1 = mix(fx0 + 40, compX - 8, compT);
    const curHalfH = mix(rawH * 0.5, compH * 0.5, compT);
    g.poly(
      [
        [fx0, fCy - rawH * 0.5],
        [fx1, fCy - curHalfH],
        [fx1, fCy + curHalfH],
        [fx0, fCy + rawH * 0.5],
      ],
      {fill: P.orange, fill2: P.cyan, line: P.cyan, st: 2.0, a: funA * 0.88, fillAlpha: 0.34, glow: 8, main: true},
    );
    if (tComp > 0.25) {
      safeText(g, 'Project Down', (fx0 + compX) * 0.5, fCy - 142, 22, 'anchor', {
        color: P.lightCyan,
        a: ease((tComp - 0.25) / 0.75) * 0.94,
        weight: 700,
      });
    }

    // Compact Constant-Width Hidden Highway (2,000 width across interior layers)
    const blocks = 5;
    const bW = 166;
    const bGap = 58;
    for (let k = 0; k < blocks; k++) {
      const ba = k === 0 ? compT : ease(clamp((tInt - (k - 1) * 0.16) / 0.45));
      if (ba <= 0.005) continue;
      const bx = compX + k * (bW + bGap);
      g.gradRect([bx, fCy - compH * 0.5, bW, compH], P.blue, P.cyan, {
        line: P.lightCyan,
        st: 1.8,
        a: ba * 0.88,
        glow: 10 * ba,
        main: true,
      });
      if (k === 0) g.tex(`2\\text{k}`, bx + bW * 0.5, fCy, 28, 'formula', {color: P.white, a: ba});
      else if (k === 1) g.tex(`L_2`, bx + bW * 0.5, fCy, 28, 'formula', {color: P.white, a: ba});
      else if (k === 2) g.tex(`L_3`, bx + bW * 0.5, fCy, 28, 'formula', {color: P.white, a: ba});
      else if (k === 3) g.tex(`L_4`, bx + bW * 0.5, fCy, 28, 'formula', {color: P.white, a: ba});
      else g.tex(`L_r`, bx + bW * 0.5, fCy, 28, 'formula', {color: P.white, a: ba});

      if (k > 0) {
        g.line([bx - bGap + 8, fCy, bx - 8, fCy], P.lightCyan, 2.4, ba * 0.88, true, false);
      }
    }

    // Constant-width guide rails above & below interior hidden stack
    if (tInt > 0.15) {
      const railA = ease((tInt - 0.15) / 0.85);
      const endX = compX + (blocks - 1) * (bW + bGap) + bW;
      g.line([compX, fCy - compH * 0.5 - 16, endX, fCy - compH * 0.5 - 16], P.green, 1.8, railA * 0.72, false, false, true);
      g.line([compX, fCy + compH * 0.5 + 16, endX, fCy + compH * 0.5 + 16], P.green, 1.8, railA * 0.72, false, false, true);
      safeText(g, 'Constant Hidden Width (2,000)', (compX + endX) * 0.5, fCy + compH * 0.5 + 52, 23, 'anchor', {
        color: P.green,
        a: railA * 0.96,
        weight: 700,
      });
    }
  }
}

const scenes: Record<string, Draw> = {
  housing_kink_motivation: housingKinkMotivation,
  relu_and_bio_inspiration: reluAndBioInspiration,
  high_dim_single_neuron: highDimSingleNeuron,
  stacking_housing_hidden_units: stackingHousingHiddenUnits,
  fully_connected_two_layer: fullyConnectedTwoLayer,
  vectorization_and_blas: vectorizationAndBlas,
  why_not_identity_question: whyNotIdentityQuestion,
  identity_collapse_proof: identityCollapseProof,
  modern_activation_zoo: modernActivationZoo,
  gated_activations_and_dims: gatedActivationsAndDims,
};

export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
