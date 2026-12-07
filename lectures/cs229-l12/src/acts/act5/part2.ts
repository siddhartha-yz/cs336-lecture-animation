// CS229 L12 Act 5 (Part 2: s46..s50) — True 3B1B v4 Pure English Canvas.
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
import {
  createAxes2D,
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {
  drawCurve3D,
  drawGrid3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  bivariateEllipse3D,
  bivariateGaussianZ,
  drawCaliper,
  drawDoubleArrow,
  drawGaussianBell,
  drawQuestionGlyph,
  drawSlash,
  evalSchedule,
} from './math';

export function s46(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);

  // Smooth deterministic timestep trajectory:
  // Start t=120 -> sweep down to Small t=1 (f=240..500, holds across stableFrame 1192)
  // -> sweep up to Large t=900 (f=1320..1720, holds across stableFrame 2163)
  const toSmall = onAt(b, 240, 260);
  const toLarge = onAt(b, 1320, 400);
  const tVal = mix(mix(120, 1, toSmall), 900, toLarge);
  const s = evalSchedule(tVal);

  // Normalized weights along the x_0 -- x_t lever
  const wSum = Math.max(1e-6, s.c0 + s.ct);
  const leverFrac = clamp(s.ct / wSum); // 0 => right on x_0, 1 => right on x_t

  // 1. Top Timestep Slider Track (y = 140, x = 260..1660)
  const trX0 = 260;
  const trX1 = 1660;
  const trY = 142;
  const aTrack = intro * onAt(b, 20, 42);

  // Use sqrt scale so small t near 1 has crisp visual readability
  const sliderPos = (tv: number) => mix(trX0, trX1, Math.sqrt(clamp((tv - 1) / 999)));
  const knobX = sliderPos(tVal);

  g.line([trX0, trY, trX1, trY], P.axis, 3, aTrack * 0.85, false, true);
  g.line([trX0, trY, knobX, trY], P.gold, 4.2, aTrack * 0.9, false, false, false, 10);

  for (const tk of [1, 100, 300, 600, 900, 1000]) {
    const sx = sliderPos(tk);
    g.line([sx, trY - 7, sx, trY + 7], P.gloss, 1.8, aTrack * 0.8);
    g.text(String(tk), sx, trY + 28, 20, 'number', {color: P.gloss, a: aTrack * 0.85});
  }

  // Sliding gold indicator diamond + live numeric readout
  const dR = 12;
  g.poly(
    [
      [knobX, trY - dR],
      [knobX + dR, trY],
      [knobX, trY + dR],
      [knobX - dR, trY],
    ],
    {fill: P.gold, line: P.white, st: 1.6, a: aTrack, fillAlpha: 1, glow: 14, main: true},
  );
  const tDisp = Math.round(tVal);
  g.tex(`t = ${tDisp}`, knobX, trY - 38, 30, 'formula', {color: P.gold, a: aTrack, glow: 6});

  // 2. Center x_0 -- x_t Geometric Lever & Dynamic Posterior Bell (y = 260..475)
  const railX0 = 360;
  const railX1 = 1525;
  const railY = 452;
  const muX = mix(railX0, railX1, leverFrac);
  const bellSigma = mix(42, 92, Math.sqrt(clamp((tVal - 1) / 900)));
  const bellH = mix(178, 128, Math.sqrt(clamp((tVal - 1) / 900)));

  const aRail = intro * onAt(b, 80, 46);
  g.line([railX0, railY, railX1, railY], P.gloss, 2.6, aRail * 0.8, false, true);

  // Colored active segments on either side of \tilde{\mu}_t
  if (muX - railX0 > 4) {
    g.line([railX0, railY, muX, railY], P.green, 4, aRail * 0.85, false, false, false, 8);
  }
  if (railX1 - muX > 4) {
    g.line([muX, railY, railX1, railY], P.coral, 4, aRail * 0.85, false, false, false, 8);
  }

  // Dynamic posterior Gaussian bell riding smoothly on \tilde{\mu}_t (full smooth tails inside SAFE bounds)
  drawGaussianBell(g, {
    cx: muX,
    baseY: railY,
    sigmaPx: bellSigma,
    heightPx: bellH,
    xMin: Math.max(95, muX - 340),
    xMax: Math.min(1845, muX + 340),
    color: P.cyan,
    fill2: P.blue,
    a: aRail,
    fillAlpha: 0.24,
    st: 3.6,
    glow: 14,
    main: true,
  });

  // Anchor nodes: x_0 (mint left) and x_t (coral right)
  const hiClean = 1 - toLarge;
  const hiNoisy = toLarge;
  drawRing(g, railX0, railY, 15, P.green, {st: 3, a: aRail, glow: mix(6, 16, hiClean), main: true});
  drawGlowDot(g, railX0, railY, 6.5, P.green, {a: aRail, glow: mix(8, 16, hiClean)});
  g.tex('x_0', railX0, railY + 46, 34, 'formula', {color: P.green, a: aRail});
  safeText(g, 'Clean Origin', railX0, railY + 86, 20, 'gloss', {
    color: P.green,
    a: aRail * mix(0.5, 0.95, hiClean),
  });

  drawRing(g, railX1, railY, 15, P.coral, {st: 3, a: aRail, glow: mix(6, 16, hiNoisy), main: true});
  drawGlowDot(g, railX1, railY, 6.5, P.coral, {a: aRail, glow: mix(8, 16, hiNoisy)});
  g.tex('x_t', railX1, railY + 46, 34, 'formula', {color: P.coral, a: aRail});
  safeText(g, 'Noisy State', railX1, railY + 86, 20, 'gloss', {
    color: P.coral,
    a: aRail * mix(0.5, 0.95, hiNoisy),
  });

  // Cyan posterior mean pointer directly above the sliding bell peak
  g.line([muX, railY, muX, railY - bellH], P.cyan, 2.2, aRail * 0.9, false, false, true, 8);
  drawGlowDot(g, muX, railY, 7.5, P.cyan, {a: aRail, glow: 16});
  g.tex('\\tilde{\\mu}_t', muX, railY - bellH - 34, 34, 'formula', {
    color: P.cyan,
    a: aRail,
    glow: 8,
  });

  // 3. Bottom Live Linear-Weight Bars (y = 588..755)
  const barBaseY = 742;
  const barMaxH = 148;
  const barW = 160;
  const leftBarX = 560;
  const rightBarX = 1200;
  const aBars = intro * onAt(b, 150, 48);

  // Shared baseline for weight comparison
  g.line([410, barBaseY, 1510, barBaseY], P.axis, 1.8, aBars * 0.8, false, true);

  const h0 = Math.max(4, barMaxH * clamp(s.c0));
  const ht = Math.max(4, barMaxH * clamp(s.ct));

  // Mint bar (weight on x_0)
  g.gradRect([leftBarX, barBaseY - h0, barW, h0], P.green, P.lightCyan, {
    dir: 'y',
    line: P.green,
    st: 1.8,
    a: aBars * mix(0.52, 1, clamp(s.c0 * 1.4 + 0.15)),
    glow: mix(2, 14, clamp(s.c0)),
    main: true,
  });
  g.text(s.c0.toFixed(2), leftBarX + barW * 0.5, barBaseY - h0 - 24, 26, 'number', {
    color: P.green,
    a: aBars,
    weight: 700,
  });
  g.tex(`\\frac{\\sqrt{\\bar{\\alpha}_{t-1}}\\,\\beta_t}{1 - \\bar{\\alpha}_t}`,
    leftBarX - 110,
    barBaseY - 72,
    26,
    'formula',
    {color: P.green, a: aBars * 0.9},
  );

  // Coral bar (weight on x_t)
  g.gradRect([rightBarX, barBaseY - ht, barW, ht], P.coral, P.orange, {
    dir: 'y',
    line: P.coral,
    st: 1.8,
    a: aBars * mix(0.52, 1, clamp(s.ct * 1.4 + 0.15)),
    glow: mix(2, 14, clamp(s.ct)),
    main: true,
  });
  g.text(s.ct.toFixed(2), rightBarX + barW * 0.5, barBaseY - ht - 24, 26, 'number', {
    color: P.coral,
    a: aBars,
    weight: 700,
  });
  g.tex(`\\frac{\\sqrt{\\alpha_t}(1 - \\bar{\\alpha}_{t-1})}{1 - \\bar{\\alpha}_t}`,
    rightBarX + barW + 125,
    barBaseY - 72,
    26,
    'formula',
    {color: P.coral, a: aBars * 0.9},
  );

  // Regime summary formula at bottom center via clean phaseSwap (zero overlap!)
  const aRegimeIn = onAt(b, 920, 42);
  const swapRegime = clamp((b.frame - 1340) / 80);
  const [aSmallEq, aLargeEq] = phaseSwap(swapRegime);

  if (aRegimeIn * aSmallEq > 0.005) {
    g.tex(`\\text{Small } t:\\quad \\textcolor{${P.cyan}}{\\tilde{\\mu}_t} \\approx \\textcolor{${P.green}}{x_0}`,
      960,
      826,
      34,
      'formula',
      {color: P.white, a: aRegimeIn * aSmallEq, glow: 4},
    );
  }
  const aLargeReady = onAt(b, 1980, 45);
  if (aLargeEq * aLargeReady > 0.005) {
    g.tex(`\\text{Large } t:\\quad \\textcolor{${P.cyan}}{\\tilde{\\mu}_t} \\approx \\sqrt{\\alpha_t}\\,\\textcolor{${P.coral}}{x_t}`,
      960,
      826,
      34,
      'formula',
      {color: P.white, a: aLargeEq * aLargeReady, glow: 4},
    );
  }
}

export function s47(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);

  // Top centered KL divergence header (writes 165..245 — done well before stableFrame 1246!)
  const wTop = onAt(b, 165, 76);
  if (wTop > 0.005) {
    g.tex(`L_{t-1} = \\mathrm{KL}\\!\\Big(\\textcolor{${P.gold}}{q(x_{t-1} \\mid x_t, x_0)} \\;\\Big\\|\\; \\textcolor{${P.cyan}}{p_\\theta(x_{t-1} \\mid x_t)}\\Big)`,
      960,
      118,
      42,
      'formula',
      {color: P.white, a: onAt(b, 155, 28), write: wTop, glow: 4},
    );
  }

  // Open-stage shared x_{t-1} axis
  const baseY = 724;
  const axX0 = 195;
  const axX1 = 1725;
  const aAxis = intro * onAt(b, 40, 45);
  g.line([axX0, baseY, axX1, baseY], P.gloss, 2.4, aAxis * 0.85, true, true);
  g.tex('x_{t-1}', axX1 + 36, baseY, 28, 'formula', {color: P.gloss, a: aAxis * 0.85});

  // Left Bell: Exact Tractable Posterior q (Gold, fixed sigma_q = 118 px, height = 368 px)
  const qCx = 665;
  const qSig = 118;
  const qH = 368;
  const aQ = onAt(b, 415, 52);

  if (aQ > 0.005) {
    drawGaussianBell(g, {
      cx: qCx,
      baseY,
      sigmaPx: qSig,
      heightPx: qH,
      xMin: 215,
      xMax: 1125,
      color: P.gold,
      fill2: P.orange,
      a: aQ,
      fillAlpha: 0.22,
      st: 3.8,
      glow: 14,
      reveal: onAt(b, 420, 68),
      main: true,
    });
    g.line([qCx, baseY, qCx, baseY - qH], P.gold, 2.2, aQ * 0.85, false, false, true, 8);
    drawGlowDot(g, qCx, baseY, 6, P.gold, {a: aQ, glow: 12});
    g.tex('\\tilde{\\mu}_t', qCx, baseY + 42, 32, 'formula', {color: P.gold, a: aQ});

    // Gold inflection-width caliper (offset label right of dashed centerline for crisp readability)
    const qInfY = baseY - qH * Math.exp(-0.5);
    const aQCal = onAt(b, 955, 42);
    drawCaliper(g, qCx - qSig, qCx + qSig, qInfY, P.gold, {a: aQCal, st: 2.6, glow: 10});
    g.tex('\\sqrt{\\tilde{\\beta}_t}', qCx + 46, qInfY - 30, 25, 'formula', {color: P.gold, a: aQCal});

    // Distribution label above left peak (writes 550..625)
    const wQ = onAt(b, 550, 70);
    if (wQ > 0.005) {
      g.tex(`\\mathcal{N}\\!\\left(\\tilde{\\mu}_t,\\; \\tilde{\\beta}_t I\\right)`,
        qCx,
        280,
        34,
        'formula',
        {color: P.gold, a: onAt(b, 545, 28), write: wQ},
      );
    }
  }

  // Right Bell: Learned Reverse Transition p_theta (Cyan)
  // Initially wider sigma_p = 196 px (peak preserves Gaussian area: qH * qSig / pSig)
  // Gently flexes once during f=1600..2120, then snaps cleanly to exact sigma_p = qSig = 118 px at f=2285..2430!
  const pCx = 1255;
  const aP = onAt(b, 1110, 52);
  const flexOut = onAt(b, 1620, 140) * (1 - onAt(b, 1860, 160));
  const snapT = onAt(b, 2285, 140);
  const pSig = mix(196 + 24 * flexOut, qSig, snapT);
  const pH = (qH * qSig) / pSig; // True area-preserving 1D Gaussian normalization!

  if (aP > 0.005) {
    drawGaussianBell(g, {
      cx: pCx,
      baseY,
      sigmaPx: pSig,
      heightPx: pH,
      xMin: 785,
      xMax: 1715,
      color: P.cyan,
      fill2: P.blue,
      a: aP,
      fillAlpha: 0.22,
      st: 3.8,
      glow: 14,
      reveal: onAt(b, 1115, 68),
      main: true,
    });
    g.line([pCx, baseY, pCx, baseY - pH], P.cyan, 2.2, aP * 0.85, false, false, true, 8);
    drawGlowDot(g, pCx, baseY, 6, P.cyan, {a: aP, glow: 12});
    g.tex('\\mu_\\theta(x_t, t)', pCx, baseY + 42, 32, 'formula', {color: P.cyan, a: aP});

    // Cyan inflection-width caliper matching live pSig (offset label right of dashed centerline)
    const pInfY = baseY - pH * Math.exp(-0.5);
    const aPCal = onAt(b, 1740, 42);
    drawCaliper(g, pCx - pSig, pCx + pSig, pInfY, P.cyan, {a: aPCal, st: 2.6, glow: 10});
    g.tex('\\sigma_t', pCx + 36, pInfY - 28, 26, 'formula', {color: P.cyan, a: aPCal});

    // Distribution label above right peak (writes 1140..1212 — complete BEFORE stableFrame 1246!)
    const wP = onAt(b, 1140, 70);
    if (wP > 0.005) {
      g.tex(`\\mathcal{N}\\!\\left(\\mu_\\theta(x_t, t),\\; \\sigma_t^2 I\\right)`,
        pCx,
        280,
        34,
        'formula',
        {color: P.cyan, a: onAt(b, 1135, 28), write: wP},
      );
    }
  }

  // Matched-height horizontal golden dashed guide linking identical peaks when sigma_t^2 = beta_tilde_t
  if (snapT > 0.35) {
    const aMatch = ease((snapT - 0.35) / 0.65);
    const peakY = baseY - qH;
    g.line([qCx, peakY, pCx, peakY], P.gold, 2.2, aMatch * 0.78, false, false, true, 10);
    drawGlowDot(g, qCx, peakY, 5.5, P.gold, {a: aMatch, glow: 12});
    drawGlowDot(g, pCx, peakY, 5.5, P.cyan, {a: aMatch, glow: 12});
  }

  // Bottom analytical choice reveal (writes 2295..2355, after stableFrame 2272!)
  const wEqMatch = onAt(b, 2295, 58);
  if (wEqMatch > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{\\sigma_t^2} = \\textcolor{${P.gold}}{\\tilde{\\beta}_t} \\quad\\Longrightarrow\\quad \\text{Matched Covariance}`,
      960,
      826,
      34,
      'formula',
      {color: P.white, a: onAt(b, 2290, 26), write: wEqMatch, glow: 6},
    );
  }
}

export function s48(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);

  // Left Visual: 3D Equal-Covariance Multivariate Gaussian Pair via cinema3d.ts
  const orbitT = onAt(b, 200, 1800);
  const cam = makeCam3D({
    yaw: mix(-0.76, -0.56, orbitT),
    pitch: 0.44,
    dist: 6.1,
    cx: 438,
    cy: 438,
    scale: 820,
    target: [0, 0, 0.28],
  });

  const m1U = -0.68;
  const m1V = -0.26;
  const m2U = 0.68;
  const m2V = 0.28;
  const sigU = 0.56;
  const sigV = 0.48;
  const rho = 0.55;

  const a3D = intro * onAt(b, 30, 48);
  const aDomes = intro * onAt(b, 530, 62);

  drawGrid3D(g, cam, {
    xRange: [-1.8, 1.8],
    yRange: [-1.5, 1.5],
    z: 0,
    stepX: 0.6,
    stepY: 0.5,
    color: P.blue,
    borderColor: P.cyan,
    a: a3D * 0.26,
    borderAlpha: a3D * 0.68,
    st: 1.1,
    main: true,
  });

  // Identical covariance ellipses on base plane for m_1 (gold) and m_2 (cyan)
  if (aDomes > 0.01) {
    drawCurve3D(g, cam, bivariateEllipse3D(m1U, m1V, sigU, sigV, rho, 1.2, 0.015), P.gold, {
      st: 2.2,
      a: aDomes * 0.85,
      glow: 8,
    });
    drawCurve3D(g, cam, bivariateEllipse3D(m2U, m2V, sigU, sigV, rho, 1.2, 0.015), P.cyan, {
      st: 2.2,
      a: aDomes * 0.85,
      glow: 8,
    });

    // Painter-sorted equal-shape 3D Gaussian domes
    drawSurfaces3D(g, cam, [
      {
        fn: (u, v) => bivariateGaussianZ(u, v, m1U, m1V, sigU, sigV, rho, 1.42 * aDomes),
        uRange: [-1.75, 0.55],
        vRange: [-1.35, 1.05],
        opts: {
          nu: 18,
          nv: 18,
          color: P.gold,
          color2: P.orange,
          wireColor: P.gold,
          wireSt: 0.5,
          a: aDomes * 0.72,
          shadeStrength: 0.48,
          yMaxScreen: 695,
          main: true,
        },
      },
      {
        fn: (u, v) => bivariateGaussianZ(u, v, m2U, m2V, sigU, sigV, rho, 1.42 * aDomes),
        uRange: [-0.55, 1.75],
        vRange: [-1.05, 1.35],
        opts: {
          nu: 18,
          nv: 18,
          color: P.cyan,
          color2: P.blue,
          wireColor: P.lightCyan,
          wireSt: 0.5,
          a: aDomes * 0.72,
          shadeStrength: 0.48,
          yMaxScreen: 695,
          main: true,
        },
      },
    ]);

    // Displacement vector m_1 -> m_2 on base plane
    const p1 = cam.project([m1U, m1V, 0.02]);
    const p2 = cam.project([m2U, m2V, 0.02]);
    if (p1.visible && p2.visible) {
      g.line([p1.x, p1.y, p2.x, p2.y], P.white, 2.8, aDomes * 0.92, true, true, false, 10);
      drawGlowDot(g, p1.x, p1.y, 5.5, P.gold, {a: aDomes, glow: 12});
      drawGlowDot(g, p2.x, p2.y, 5.5, P.cyan, {a: aDomes, glow: 12});
      g.tex('m_1', p1.x - 28, p1.y + 26, 26, 'formula', {color: P.gold, a: aDomes});
      g.tex('m_2', p2.x + 54, p2.y + 34, 26, 'formula', {color: P.cyan, a: aDomes});
    }
  }

  // Right Algebraic Cancellation Stack (x = 815..1845, y = 95..595)
  const rightCx = 1330;
  const aTag = onAt(b, 235, 42);
  safeText(g, 'Lemma A.1.3', rightCx - 110, 96, 25, 'anchor', {color: P.gold, a: aTag, weight: 700});
  safeText(g, 'Eq. 14.20', rightCx + 110, 96, 25, 'anchor', {color: P.lightCyan, a: aTag, weight: 700});
  g.line([835, 132, 1825, 132], P.axis, 1.4, aTag * 0.6, false, true);

  // Two vertically aligned log-densities (write before stableFrame 1216!)
  const wLog1 = onAt(b, 710, 78);
  const wLog2 = onAt(b, 875, 78);
  const cancelNorm = onAt(b, 1395, 58);
  const cancelQuad = onAt(b, 1535, 62);
  const aExp = onAt(b, 1755, 50);

  const rowX = 845;
  const rowSize = 25;
  const row1Y = 258;
  const row2Y = 392;

  if (wLog1 > 0.005) {
    g.tex(`\\log p_1(x) = -\\tfrac{d}{2}\\log(2\\pi|\\Sigma|) - \\tfrac{1}{2}x^T\\Sigma^{-1}x + \\textcolor{${P.gold}}{m_1^T\\Sigma^{-1}x - \\tfrac{1}{2}m_1^T\\Sigma^{-1}m_1}`,
      rowX,
      row1Y,
      rowSize,
      'formula',
      {color: P.white, a: onAt(b, 700, 28), align: 'left', write: wLog1},
    );
  }
  if (wLog2 > 0.005) {
    g.tex(`-\\log p_2(x) = +\\tfrac{d}{2}\\log(2\\pi|\\Sigma|) + \\tfrac{1}{2}x^T\\Sigma^{-1}x - \\textcolor{${P.cyan}}{m_2^T\\Sigma^{-1}x + \\tfrac{1}{2}m_2^T\\Sigma^{-1}m_2}`,
      rowX,
      row2Y,
      rowSize,
      'formula',
      {color: P.white, a: onAt(b, 865, 28), align: 'left', write: wLog2},
    );
  }

  // Exact pixel-measured x-spans for normalizing constants and quadratic x^T \Sigma^{-1} x terms
  const w1Pre = measureTex('\\log p_1(x) = ', rowSize).width;
  const w1Const = measureTex('\\log p_1(x) = -\\tfrac{d}{2}\\log(2\\pi|\\Sigma|)', rowSize).width;
  const w1Quad = measureTex('\\log p_1(x) = -\\tfrac{d}{2}\\log(2\\pi|\\Sigma|) - \\tfrac{1}{2}x^T\\Sigma^{-1}x', rowSize).width;
  const w2Pre = measureTex('-\\log p_2(x) = ', rowSize).width;
  const w2Const = measureTex('-\\log p_2(x) = +\\tfrac{d}{2}\\log(2\\pi|\\Sigma|)', rowSize).width;
  const w2Quad = measureTex('-\\log p_2(x) = +\\tfrac{d}{2}\\log(2\\pi|\\Sigma|) + \\tfrac{1}{2}x^T\\Sigma^{-1}x', rowSize).width;

  // Animated coral cancellation slashes across identical normalizing constants & quadratic terms
  if (cancelNorm > 0.01) {
    drawSlash(g, rowX + w1Pre + 2, row1Y - 22, rowX + w1Const - 2, row1Y + 22, P.coral, cancelNorm, {a: 0.94, st: 3, glow: 10});
    drawSlash(g, rowX + w2Pre + 2, row2Y - 22, rowX + w2Const - 2, row2Y + 22, P.coral, cancelNorm, {a: 0.94, st: 3, glow: 10});
    safeText(g, 'Constants Cancel', rowX + 0.5 * (w1Pre + w1Const), row1Y - 56, 20, 'gloss', {color: P.coral, a: cancelNorm * 0.9});
  }
  if (cancelQuad > 0.01) {
    drawSlash(g, rowX + w1Const + 10, row1Y - 22, rowX + w1Quad - 2, row1Y + 22, P.coral, cancelQuad, {a: 0.94, st: 3, glow: 10});
    drawSlash(g, rowX + w2Const + 10, row2Y - 22, rowX + w2Quad - 2, row2Y + 22, P.coral, cancelQuad, {a: 0.94, st: 3, glow: 10});
    safeText(g, 'Quadratics Cancel', rowX + 0.5 * (w2Const + w2Quad) + 12, row2Y + 54, 20, 'gloss', {color: P.coral, a: cancelQuad * 0.9});
  }

  // Horizontal summation/expectation rule
  if (aExp > 0.01) {
    g.line([835, 505, mix(835, 1825, aExp), 505], P.gold, 2.2, aExp * 0.85, false, true, false, 8);
    g.tex(`\\mathbb{E}_{x \\sim p_1}[x] = \\textcolor{${P.gold}}{m_1}`,
      rightCx,
      565,
      30,
      'formula',
      {color: P.gloss, a: aExp},
    );
  }

  // Bottom full-width centered Hero Eq. 14.20 (writes 2075..2155 — complete BEFORE stableFrame 2194!)
  const wHero = onAt(b, 2075, 78);
  if (wHero > 0.005) {
    g.line([210, 694, 1710, 694], P.axis, 1.4, onAt(b, 2040, 36) * 0.55, false, true);
    g.tex(`\\mathrm{KL}\\big(\\textcolor{${P.gold}}{\\mathcal{N}(m_1, \\Sigma)} \\,\\|\\, \\textcolor{${P.cyan}}{\\mathcal{N}(m_2, \\Sigma)}\\big) = \\frac{1}{2}(\\textcolor{${P.gold}}{m_1} - \\textcolor{${P.cyan}}{m_2})^T \\Sigma^{-1} (\\textcolor{${P.gold}}{m_1} - \\textcolor{${P.cyan}}{m_2})`,
      960,
      782,
      40,
      'formula',
      {color: P.white, a: onAt(b, 2065, 28), write: wHero, glow: 6},
    );
  }
}

export function s49(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);

  // Top Hero Equation: Phase 1 substitution -> phaseSwap -> Hero Eq. 14.21 (settled before stableFrame 1228!)
  const wSub = onAt(b, 70, 74);
  const swapU = clamp((b.frame - 845) / 76);
  const [aSub, aHero] = phaseSwap(swapU);

  if (aSub > 0.005 && wSub > 0.005) {
    g.tex(`\\Sigma = \\textcolor{${P.gold}}{\\tilde{\\beta}_t} I \\;\\Longrightarrow\\; \\Sigma^{-1} = \\frac{1}{\\textcolor{${P.gold}}{\\tilde{\\beta}_t}} I`,
      960,
      148,
      44,
      'formula',
      {color: P.white, a: intro * aSub, write: wSub},
    );
  }
  if (aHero > 0.005) {
    g.tex(`L_{t-1} = \\mathbb{E}_q\\!\\left[\\frac{1}{2\\textcolor{${P.gold}}{\\tilde{\\beta}_t}}\\,\\big\\|\\textcolor{${P.gold}}{\\tilde{\\mu}_t(x_t, x_0)} - \\textcolor{${P.cyan}}{\\mu_\\theta(x_t, t)}\\big\\|_2^2\\right]`,
      960,
      152,
      45,
      'formula',
      {color: P.white, a: aHero, write: 1, glow: 6},
    );
  }

  // Range & Eq. 14.21 tag cleanly below top hero
  const aRange = onAt(b, 1020, 42);
  g.tex('t = 2, \\dots, T', 780, 246, 26, 'formula', {color: P.gloss, a: aRange});
  safeText(g, 'Eq. 14.21', 1140, 246, 25, 'anchor', {color: P.gold, a: aRange, weight: 700});

  // Synchronized optimization slide progress: cyan \mu_\theta rolls smoothly toward gold \tilde{\mu}_t
  // Offset is prominent at stableFrame 1228, then glides smoothly to exact alignment over f=1660..2220!
  const slideT = onAt(b, 1660, 560);
  const delta = mix(1.0, 0.0, slideT); // 1.0 => wide gap, 0.0 => exact zero-error match

  // Left Stage: Two Equal-Width Gaussians Sliding Together (x = 180..1030, y = 340..770)
  const baseY = 768;
  const targetX = 460;
  const predX = targetX + 285 * delta;
  const sigPx = 88;
  const bellH = 305;
  const aLeft = intro * onAt(b, 120, 48);

  g.line([175, baseY, 1030, baseY], P.gloss, 2.2, aLeft * 0.85, true, true);

  // Target posterior bell (Gold, anchored)
  drawGaussianBell(g, {
    cx: targetX,
    baseY,
    sigmaPx: sigPx,
    heightPx: bellH,
    xMin: 180,
    xMax: 1020,
    color: P.gold,
    fill2: P.orange,
    a: aLeft,
    fillAlpha: 0.2,
    st: 3.6,
    glow: 14,
    main: true,
  });
  g.line([targetX, baseY, targetX, baseY - bellH], P.gold, 2.2, aLeft * 0.82, false, false, true, 6);
  drawGlowDot(g, targetX, baseY, 6, P.gold, {a: aLeft, glow: 12});
  g.tex('\\tilde{\\mu}_t', targetX, baseY + 42, 30, 'formula', {color: P.gold, a: aLeft});

  // Learned reverse bell (Cyan, slides smoothly left onto targetX)
  drawGaussianBell(g, {
    cx: predX,
    baseY,
    sigmaPx: sigPx,
    heightPx: bellH,
    xMin: 180,
    xMax: 1020,
    color: P.cyan,
    fill2: P.blue,
    a: aLeft,
    fillAlpha: 0.2,
    st: 3.6,
    glow: 14,
    main: true,
  });
  g.line([predX, baseY, predX, baseY - bellH], P.cyan, 2.2, aLeft * 0.82, false, false, true, 6);
  drawGlowDot(g, predX, baseY, 6, P.cyan, {a: aLeft, glow: 12});
  // Place \mu_\theta strictly above the peak so it NEVER collides with \tilde{\mu}_t below baseline!
  g.tex('\\mu_\\theta', predX, baseY - bellH - 36, 30, 'formula', {color: P.cyan, a: aLeft});

  // Shrinking residual distance arrow between peaks
  const arrowY = baseY - bellH * 0.56;
  const aRes = aLeft * ease(delta / 0.14);
  if (aRes > 0.01 && predX - targetX > 18) {
    drawDoubleArrow(g, targetX + 6, predX - 6, arrowY, P.coral, {
      a: aRes,
      st: 3.2,
      glow: 12,
      main: false,
    });
    g.tex(`\\|\\tilde{\\mu}_t - \\mu_\\theta\\|_2`,
      0.5 * (targetX + predX),
      arrowY - 32,
      24,
      'formula',
      {color: P.coral, a: aRes},
    );
  }

  // Glowing convergence ring when delta -> 0
  const aZero = ease((0.08 - delta) / 0.08);
  if (aZero > 0.01) {
    drawRing(g, targetX, baseY - bellH, 18, P.gold, {st: 3, a: aZero, glow: 16});
    safeText(g, 'Zero Residual', targetX + 145, baseY - bellH - 2, 22, 'anchor', {
      color: P.green,
      a: aZero,
      weight: 700,
    });
  }

  // Right Stage: Coupled Quadratic Parabola Loss Basin (x = 1150..1760, y = 355..768)
  const axLoss = createAxes2D({
    x0: 1155,
    x1: 1755,
    y0: 768,
    y1: 360,
    xRange: [-1.45, 1.45],
    yRange: [0, 1.35],
  });
  const aBasin = intro * onAt(b, 260, 50);

  drawAxes2D(g, axLoss, {
    a: aBasin,
    xTicks: [-1, 0, 1],
    yTicks: [0, 0.5, 1.0],
    xFmt: v => (v === 0 ? '0' : v > 0 ? '+1' : '-1'),
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.14,
    main: true,
  });
  g.tex('\\mu_\\theta - \\tilde{\\mu}_t', 1455, axLoss.y0 + 54, 24, 'formula', {
    color: P.gloss,
    a: aBasin,
  });
  g.tex('L_{t-1}', axLoss.x0 - 46, axLoss.y1 - 24, 26, 'formula', {
    color: P.gold,
    a: aBasin,
  });

  // Quadratic parabola y = 1.05 * u^2
  drawCurve2D(g, axLoss, u => 1.05 * u * u, {
    steps: 96,
    color: P.gold,
    st: 3.6,
    a: aBasin,
    t: onAt(b, 300, 72),
    glow: 12,
    xMin: -1.12,
    xMax: 1.12,
    main: true,
  });

  // Minimum vertex star at (0, 0)
  const vx = axLoss.px(0);
  const vy = axLoss.py(0);
  drawGlowDot(g, vx, vy, 6.5, P.gold, {a: aBasin, glow: 14});

  // Rolling cyan bead on parabola wall synchronized 1-to-1 with delta
  const uBead = 1.02 * delta;
  const lBead = 1.05 * uBead * uBead;
  const bx = axLoss.px(uBead);
  const by = axLoss.py(lBead);
  const aBead = onAt(b, 420, 42);
  if (aBead > 0.01) {
    // Vertical loss drop bar
    if (lBead > 0.01) {
      g.line([bx, axLoss.y0, bx, by], P.coral, 2.8, aBead * 0.85, false, false, true, 10);
    }
    drawRing(g, bx, by, 14, P.cyan, {st: 2.8, a: aBead, glow: 14});
    drawGlowDot(g, bx, by, 6.5, P.cyan, {a: aBead, glow: 16});
  }

  // Subtle ELBO maximization tag on right when converged (f = 2142+)
  const aElbo = onAt(b, 2145, 48);
  safeText(g, 'Maximize ELBO', 1455, 326, 23, 'anchor', {
    color: P.green,
    a: aElbo,
    weight: 700,
  });
}

export function s50(g: Stage, b: Clock): void {
  // Question Scene #4 (frames = 2422, holdFrames = 180)
  // Strict clearance around (880..1040, 770..885) for automatic post-speech #FFD43B countdown arc!
  const intro = b.intro(0.45);

  // 1. Top Centered Squared-Norm Objective (y = 148, writes 35..112 — complete long before stableFrame 1138!)
  const wTop = onAt(b, 35, 76);
  if (wTop > 0.005) {
    g.tex(`\\big\\|\\textcolor{${P.gold}}{\\tilde{\\mu}_t(\\textcolor{${P.coral}}{x_t}, \\textcolor{${P.green}}{x_0})} - \\textcolor{${P.cyan}}{\\mu_\\theta(\\textcolor{${P.coral}}{x_t}, t)}\\big\\|_2^2`,
      960,
      148,
      48,
      'formula',
      {color: P.white, a: intro, write: wTop, glow: 6},
    );
  }

  // 2. Middle Data-Flow Dependency Graph (strictly within y in [260..715], leaving y > 745 spotless!)
  const xtNode: Point = [275, 480];
  const netNode: Point = [1355, 345];
  const muNode: Point = [1355, 618];
  const x0Node: Point = [765, 618];
  const qNode: Point = [1685, 480];

  const aInput = intro * onAt(b, 570, 52);
  const aTwoVecs = intro * onAt(b, 620, 52);
  const aNetBranch = onAt(b, 875, 58);
  const aMuBranch = onAt(b, 1245, 56);
  const aEq145 = onAt(b, 1570, 60);
  const aQuestion = onAt(b, 1965, 64);

  // Known input node x_t (Coral left anchor)
  const xtR = 46;
  drawRing(g, xtNode[0], xtNode[1], xtR, P.coral, {
    st: 3.8,
    a: aInput,
    glow: 16,
    main: true,
  });
  drawRing(g, xtNode[0], xtNode[1], xtR + 14, P.coral, {
    st: 1.6,
    a: aInput * 0.42,
    glow: 6,
  });
  g.tex('x_t', xtNode[0], xtNode[1], 38, 'formula', {color: P.coral, a: aInput});
  safeText(g, 'Known Input', xtNode[0], xtNode[1] + 82, 22, 'anchor', {
    color: P.coral,
    a: aInput,
    weight: 700,
  });

  // Both target & network nodes appear when "two vectors inside that squared norm" is spoken at f=624,
  // then brighten as each branch is traced!
  const aNetNode = Math.max(aTwoVecs * 0.55, aNetBranch);
  const aMuNode = Math.max(aTwoVecs * 0.55, aMuBranch);
  if (aNetNode > 0.01) {
    g.rect([netNode[0] - 118, netNode[1] - 42, 236, 84], P.cyan, 2.8, aNetNode, true, false, mix(6, 14, aNetBranch));
    g.tex(`\\mu_\\theta(\\textcolor{${P.coral}}{x_t}, t)`, netNode[0], netNode[1], 32, 'formula', {
      color: P.cyan,
      a: aNetNode,
    });
  }
  if (aMuNode > 0.01) {
    g.rect([muNode[0] - 118, muNode[1] - 42, 236, 84], P.gold, 2.8, aMuNode, true, false, mix(6, 14, aMuBranch));
    g.tex(`\\tilde{\\mu}_t(\\textcolor{${P.coral}}{x_t}, \\textcolor{${P.green}}{x_0})`, muNode[0], muNode[1], 30, 'formula', {
      color: P.gold,
      a: aMuNode,
    });
  }

  // Upper bright cyan feed-forward path: x_t -> \mu_\theta(x_t, t)
  if (aNetBranch > 0.01) {
    g.bezier(
      [xtNode[0] + xtR + 8, xtNode[1] - 24],
      [620, 315],
      [960, 315],
      [netNode[0] - 128, netNode[1]],
      P.cyan,
      {st: 4, a: aNetBranch, t: onAt(b, 880, 68), arrow: true, glow: 14, main: true},
    );
    safeText(g, 'Already Given', 785, 286, 22, 'gloss', {
      color: P.cyan,
      a: onAt(b, 1020, 42),
    });
  }

  // Lower target posterior branch: (x_t, x_0) -> \tilde{\mu}_t(x_t, x_0)
  if (aMuBranch > 0.01) {
    // Direct coral arc x_t -> \tilde{\mu}_t
    g.bezier(
      [xtNode[0] + xtR + 8, xtNode[1] + 24],
      [560, 712],
      [980, 712],
      [muNode[0] - 128, muNode[1] + 16],
      P.coral,
      {st: 2.8, a: aMuBranch * 0.82, t: onAt(b, 1250, 64), arrow: true, dashed: true, glow: 8, main: true},
    );

    // Mint node x_0 -> \tilde{\mu}_t
    drawRing(g, x0Node[0], x0Node[1], 36, P.green, {st: 3.2, a: aMuBranch, glow: 12, main: true});
    g.tex('x_0', x0Node[0], x0Node[1], 34, 'formula', {color: P.green, a: aMuBranch});
    g.line(
      [x0Node[0] + 42, x0Node[1], mix(x0Node[0] + 42, muNode[0] - 128, onAt(b, 1290, 56)), muNode[1]],
      P.green,
      3.2,
      aMuBranch,
      true,
      true,
      false,
      10,
    );
  }

  // Middle Eq. 14.5 bridge: x_0 determined by (x_t, \hat{\epsilon}_t)
  // Writes f=1575..1650 (complete long before stableFrame 2059!)
  const wEq145 = onAt(b, 1575, 74);
  if (wEq145 > 0.005) {
    g.tex(`\\textcolor{${P.green}}{x_0} = \\frac{1}{\\sqrt{\\bar{\\alpha}_t}}\\big(\\textcolor{${P.coral}}{x_t} - \\sqrt{1-\\bar{\\alpha}_t}\\,\\textcolor{${P.gold}}{\\hat{\\epsilon}_t}\\big)`,
      795,
      478,
      32,
      'formula',
      {color: P.white, a: aEq145, write: wEq145, glow: 4},
    );
    // Clean vertical pointer from Eq. 14.5 down to x_0 ring
    g.line([x0Node[0], 522, x0Node[0], x0Node[1] - 42], P.green, 2.2, aEq145 * 0.78, true, false, true, 6);
  }

  // Far-right Question Target Icon (pure geometric vector silhouette, NO raw '?' text!)
  // Completes before stableFrame 2059; stays cleanly frozen during 180f golden countdown hold!
  if (aQuestion > 0.01) {
    // Converging golden dashed paths from both \mu_\theta and \tilde{\mu}_t toward the simpler target
    g.bezier(
      [netNode[0] + 124, netNode[1]],
      [1560, 345],
      [1610, 410],
      [qNode[0] - 58, qNode[1] - 24],
      P.gold,
      {st: 2.8, a: aQuestion * 0.9, t: aQuestion, arrow: true, dashed: true, glow: 10, main: true},
    );
    g.bezier(
      [muNode[0] + 124, muNode[1]],
      [1560, 618],
      [1610, 550],
      [qNode[0] - 58, qNode[1] + 24],
      P.gold,
      {st: 2.8, a: aQuestion * 0.9, t: aQuestion, arrow: true, dashed: true, glow: 10, main: true},
    );

    // Glowing golden medallion + pure geometric question mark silhouette
    drawRing(g, qNode[0], qNode[1], 56, P.gold, {st: 3.6, a: aQuestion, glow: 18, main: true});
    drawRing(g, qNode[0], qNode[1], 70, P.gold, {st: 1.5, a: aQuestion * 0.4, glow: 8});
    drawQuestionGlyph(g, qNode[0], qNode[1], 70, P.gold, {
      a: aQuestion,
      t: onAt(b, 1980, 56),
      st: 4.8,
      glow: 16,
      main: false,
    });
    safeText(g, 'Simpler Target', qNode[0], qNode[1] + 96, 22, 'anchor', {
      color: P.gold,
      a: aQuestion,
      weight: 700,
    });
  }

  // Ensure visual balance spans cleanly above the bottom clear zone even at stableFrame 1138:
  // Subtle horizontal structural divider at y = 218 (x = 240..1680)
  const aDiv = intro * onAt(b, 80, 42);
  g.line([240, 218, 1680, 218], P.axis, 1.4, aDiv * 0.45, false, true);

}
