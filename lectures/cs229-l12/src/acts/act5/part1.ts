// CS229 L12 Act 5 (Part 1: s41..s45) — True 3B1B v4 Pure English Canvas.
import {Clock, Stage, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  createAxes2D,
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  onAt,
  safeText,
} from '../../kit';
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurfaces3D,
  makeCam3D,
  type Surface3DSpec,
  type Vec3,
} from '../../cinema3d';
import {
  bivariateEllipse3D,
  bivariateGaussianZ,
  drawCaliper,
  drawGaussianBell,
  drawPointingBracket,
  drawSlash,
  evalSchedule,
} from './math';

export function s41(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const aMarkov = intro * onAt(b, 40, 42);

  // Upper geometric stage: Forward Markov Chain x_0 -> ... -> x_{t-1} -> x_t
  const nodeY = 148;
  const x0X = 430;
  const xtm1X = 960;
  const xtX = 1490;
  const nodeR = 32;

  // Multi-step dashed path x_0 -> x_{t-1}
  const pChain1 = onAt(b, 120, 44);
  if (pChain1 > 0.01) {
    g.line(
      [x0X + nodeR + 10, nodeY, mix(x0X + nodeR + 10, xtm1X - nodeR - 12, pChain1), nodeY],
      P.green,
      2.6,
      aMarkov * 0.85,
      true,
      true,
      true,
      6,
    );
  }
  // Single forward step x_{t-1} -> x_t
  const pChain2 = onAt(b, 180, 44);
  const markovGlow = onAt(b, 1730, 45);
  if (pChain2 > 0.01) {
    g.line(
      [xtm1X + nodeR + 10, nodeY, mix(xtm1X + nodeR + 10, xtX - nodeR - 12, pChain2), nodeY],
      P.cyan,
      mix(2.8, 4.2, markovGlow),
      aMarkov * 0.95,
      true,
      true,
      false,
      mix(6, 16, markovGlow),
    );
  }

  // Bypass dependency arc x_0 -> x_t (gets blocked/cancelled by Markov property at f=1980)
  const aBypassIn = onAt(b, 870, 42);
  const cancelT = onAt(b, 1985, 42);
  const aBypass = aBypassIn * mix(0.68, 0.22, cancelT);
  if (aBypass > 0.01) {
    g.bezier(
      [x0X + 20, nodeY - 34],
      [760, 74],
      [1160, 74],
      [xtX - 20, nodeY - 34],
      P.gloss,
      {st: 2.2, a: aBypass, t: onAt(b, 870, 50), arrow: true, dashed: true},
    );
    // Clean coral slash across the bypassed arc cleanly below Markov Property tag
    drawSlash(g, 926, 74, 994, 108, P.coral, cancelT, {a: aBypassIn * cancelT, st: 3.4, glow: 12});
  }

  // Three chain nodes
  drawRing(g, x0X, nodeY, nodeR, P.green, {st: 3, a: aMarkov, glow: 10, main: true});
  g.tex('x_0', x0X, nodeY, 32, 'formula', {color: P.green, a: aMarkov});

  drawRing(g, xtm1X, nodeY, nodeR, P.cyan, {
    st: mix(3, 4.2, markovGlow),
    a: aMarkov,
    glow: mix(10, 20, markovGlow),
    main: true,
  });
  g.tex('x_{t-1}', xtm1X, nodeY, 30, 'formula', {color: P.cyan, a: aMarkov});

  drawRing(g, xtX, nodeY, nodeR, P.coral, {st: 3, a: aMarkov, glow: 10, main: true});
  g.tex('x_t', xtX, nodeY, 32, 'formula', {color: P.coral, a: aMarkov});

  // Subtle sparse Markov tag cleanly above the bypassed arc
  const aMarkovTag = onAt(b, 1740, 36);
  safeText(g, 'Markov Property', 960, 50, 22, 'gloss', {color: P.gold, a: aMarkovTag * 0.9});

  // Center hero Bayes' rule equation + animated glowing coral strike-through on x_0
  const eqY = 350;
  const eqWrite = onAt(b, 540, 72);
  if (eqWrite > 0.005) {
    g.tex(`q(x_{t-1} \\mid x_t, \\textcolor{${P.green}}{x_0}) = \\frac{\\textcolor{${P.cyan}}{q(x_t \\mid x_{t-1}, x_0)}\\,\\textcolor{${P.green}}{q(x_{t-1} \\mid x_0)}}{\\textcolor{${P.coral}}{q(x_t \\mid x_0)}}`,
      960,
      eqY,
      48,
      'formula',
      {color: P.white, a: onAt(b, 535, 28), write: eqWrite, glow: mix(0, 4, cancelT)},
    );
    // Crisp animated coral strike-through directly over the x_0 inside q(x_t | x_{t-1}, x_0)
    drawSlash(g, 1098, 294, 1160, 326, P.coral, cancelT, {a: cancelT, st: 3.6, glow: 12});
  }

  // Lower stage: Three known Gaussian distributions (open-stage bells, zero boxes)
  const baseY = 745;
  const bells: {
    cx: number;
    sigma: number;
    h: number;
    color: string;
    latex: string;
    eqTag: string;
    inF: number;
    hiF: number;
    srcX: number;
    srcY: number;
  }[] = [
    {
      cx: 410,
      sigma: 52,
      h: 158,
      color: P.cyan,
      latex: 'q(x_t \\mid x_{t-1})',
      eqTag: 'Eq. 14.1',
      inF: 890,
      hiF: 2210,
      srcX: 985,
      srcY: 312,
    },
    {
      cx: 960,
      sigma: 68,
      h: 146,
      color: P.green,
      latex: 'q(x_{t-1} \\mid x_0)',
      eqTag: 'Eq. 14.5',
      inF: 1150,
      hiF: 2665,
      srcX: 1275,
      srcY: 312,
    },
    {
      cx: 1510,
      sigma: 78,
      h: 136,
      color: P.coral,
      latex: 'q(x_t \\mid x_0)',
      eqTag: 'Eq. 14.5',
      inF: 1260,
      hiF: 2740,
      srcX: 1135,
      srcY: 405,
    },
  ];

  // Shared subtle baseline spanning the three Gaussian instruments
  const aStageBase = onAt(b, 850, 48);
  g.line([210, baseY, 1710, baseY], P.axis, 1.8, aStageBase * 0.72, false, true);

  for (const item of bells) {
    const aIn = onAt(b, item.inF, 45);
    if (aIn <= 0.005) continue;
    const hi = onAt(b, item.hiF, 40);
    const alpha = aIn * mix(0.62, 1, hi);

    // Subtle bezier lead-line from factor in Bayes fraction down to bell peak
    const aLead = aIn * mix(0.24, 0.58, hi);
    g.bezier(
      [item.srcX, item.srcY + 42],
      [item.srcX, 495],
      [item.cx, 485],
      [item.cx, baseY - item.h - 24],
      item.color,
      {st: mix(1.6, 2.4, hi), a: aLead, dashed: true, t: onAt(b, item.inF, 52), glow: hi * 6},
    );

    drawGaussianBell(g, {
      cx: item.cx,
      baseY,
      sigmaPx: item.sigma,
      heightPx: item.h,
      xMin: item.cx - 195,
      xMax: item.cx + 195,
      color: item.color,
      a: alpha,
      fillAlpha: mix(0.14, 0.28, hi),
      st: mix(2.6, 3.8, hi),
      glow: mix(6, 16, hi),
      reveal: onAt(b, item.inF, 55),
      main: true,
    });

    // Clean center dot and formula directly below baseline
    g.dot(item.cx, baseY, 4.5, item.color, alpha, false, hi * 10);
    g.tex(item.latex, item.cx, baseY + 42, 30, 'formula', {color: item.color, a: alpha});
    safeText(g, item.eqTag, item.cx, baseY + 86, 21, 'gloss', {
      color: mix(0, 1, hi) > 0.5 ? P.gold : P.gloss,
      a: alpha * mix(0.65, 1, hi),
    });
  }
}

export function s42(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  // Monotone eased camera orbit (zero periodic Math.sin jitter!)
  const orbitT = onAt(b, 500, 1600);
  const cam = makeCam3D({
    yaw: mix(-0.82, -0.54, orbitT),
    pitch: mix(0.46, 0.39, orbitT),
    dist: 5.8,
    cx: 605,
    cy: 495,
    scale: 940,
    target: [0, 0, 0.32],
  });

  // Bivariate Gaussian parameters over (u = x_{t-1}, v = x_t)
  const rho = 0.8;
  const sigU = 0.72;
  const sigV = 0.86;
  const muU = 0.15;
  const muV = 0.12;
  const vSlice = 0.55; // Cutting plane B = x_t

  const aGrid = intro * onAt(b, 20, 44);
  const aSurf = intro * onAt(b, 260, 60);
  const sliceT = onAt(b, 1520, 90);
  const aCross = onAt(b, 1610, 65);

  // Base 3D coordinate grid & axes
  drawGrid3D(g, cam, {
    xRange: [-1.8, 1.8],
    yRange: [-1.8, 1.8],
    z: 0,
    stepX: 0.6,
    stepY: 0.6,
    color: P.blue,
    borderColor: P.cyan,
    a: aGrid * 0.28,
    borderAlpha: aGrid * 0.72,
    st: 1.1,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.8, 1.8],
    yRange: [-1.8, 1.8],
    zRange: [0, 1.75],
    origin: [-1.8, -1.8, 0],
    ticks: 4,
    color: P.gloss,
    a: aGrid * 0.82,
    st: 2,
    main: true,
  });

  // Tilted 1-sigma and 2-sigma covariance ellipses on z = 0 plane
  const aEll = onAt(b, 640, 50);
  if (aEll > 0.01) {
    drawCurve3D(g, cam, bivariateEllipse3D(muU, muV, sigU, sigV, rho, 1.0, 0.012), P.gold, {
      st: 2.4,
      a: aEll * 0.9,
      glow: 8,
    });
    drawCurve3D(g, cam, bivariateEllipse3D(muU, muV, sigU, sigV, rho, 1.85, 0.012), P.lightCyan, {
      st: 1.8,
      a: aEll * 0.52,
      dashed: true,
    });
  }

  // Painter-sorted 3D bivariate Gaussian ridge + vertical cyan cutting plane v = x_t
  const surfList: Surface3DSpec[] = [];
  if (aSurf > 0.01) {
    surfList.push({
      fn: (u, v) => bivariateGaussianZ(u, v, muU, muV, sigU, sigV, rho, 1.55 * aSurf),
      uRange: [-1.75, 1.75],
      vRange: [-1.75, 1.75],
      opts: {
        nu: 24,
        nv: 24,
        color: P.blue,
        color2: P.purple,
        wireColor: P.lightCyan,
        wireSt: 0.55,
        a: aSurf * 0.76,
        shadeStrength: 0.5,
        main: true,
      },
    });
  }
  if (sliceT > 0.01) {
    const planeZMax = mix(0.05, 1.68, sliceT);
    surfList.push({
      fn: (u, w) => [u, vSlice, w] as Vec3,
      uRange: [-1.75, 1.75],
      vRange: [0, planeZMax],
      opts: {
        nu: 14,
        nv: 8,
        color: P.cyan,
        wireColor: P.lightCyan,
        wireSt: 0.65,
        a: sliceT * 0.26,
        shadeStrength: 0.15,
        main: false,
      },
    });
  }
  if (surfList.length > 0) {
    drawSurfaces3D(g, cam, surfList);
  }

  // Luminous golden intersection curve (the exact conditional Gaussian slice!)
  if (aCross > 0.01) {
    const slicePts: Vec3[] = [];
    const basePts: Vec3[] = [];
    const segs = 64;
    for (let i = 0; i <= segs; i++) {
      const u = mix(-1.75, 1.75, i / segs);
      const z = bivariateGaussianZ(u, vSlice, muU, muV, sigU, sigV, rho, 1.55);
      slicePts.push([u, vSlice, z + 0.018]);
      basePts.push([u, vSlice, 0.018]);
    }
    drawCurve3D(g, cam, basePts, P.cyan, {st: 2.2, a: aCross * 0.85, dashed: true, glow: 6});
    drawCurve3D(g, cam, slicePts, P.gold, {st: 4.4, a: aCross, glow: 16, main: true});

    // Peak dot on the conditional slice
    const condMeanU = muU + (rho * sigU * (vSlice - muV)) / sigV;
    const peakZ = bivariateGaussianZ(condMeanU, vSlice, muU, muV, sigU, sigV, rho, 1.55);
    const pPeak = cam.project([condMeanU, vSlice, peakZ + 0.02]);
    const pBase = cam.project([condMeanU, vSlice, 0.02]);
    if (pPeak.visible && pBase.visible) {
      g.line([pBase.x, pBase.y, pPeak.x, pPeak.y], P.gold, 2.2, aCross * 0.85, false, false, true, 6);
      drawGlowDot(g, pPeak.x, pPeak.y, 6.5, P.gold, {a: aCross, glow: 14});
    }
  }

  // Projected 3D axis labels
  const pAxU = cam.project([1.95, -1.8, 0]);
  const pAxV = cam.project([-1.8, 1.98, 0]);
  const pAxZ = cam.project([-1.8, -1.8, 1.88]);
  if (pAxU.visible) g.tex('x_{t-1}', pAxU.x + 12, pAxU.y + 8, 30, 'formula', {color: P.cyan, a: aGrid});
  if (pAxV.visible) g.tex('x_t', pAxV.x - 16, pAxV.y + 10, 30, 'formula', {color: P.coral, a: aGrid});
  if (pAxZ.visible) {
    g.tex('q(x_{t-1}, x_t \\mid x_0)', pAxZ.x + 36, pAxZ.y - 44, 26, 'formula', {
      color: P.gold,
      a: aSurf * 0.92,
    });
  }

  // Cutting plane label
  if (aCross > 0.05) {
    const pCut = cam.project([1.72, vSlice, 1.48]);
    if (pCut.visible) {
      g.tex('B = x_t', pCut.x + 28, pCut.y, 26, 'formula', {color: P.cyan, a: aCross});
    }
  }

  // Right column: Clean linear-algebra block parameters (Lemma A.1.2)
  const rightX = 1485;
  const aLemma = onAt(b, 240, 38);
  safeText(g, 'Lemma A.1.2', rightX, 92, 26, 'anchor', {color: P.gold, a: aLemma, weight: 700});
  g.line([1210, 126, 1760, 126], P.axis, 1.4, aLemma * 0.65, false, true);

  // Joint Gaussian statement
  const wJoint = onAt(b, 710, 64);
  if (wJoint > 0.005) {
    g.tex(`\\begin{pmatrix} \\textcolor{${P.cyan}}{x_{t-1}} \\\\ \\textcolor{${P.coral}}{x_t} \\end{pmatrix} \\Big|\\, \\textcolor{${P.green}}{x_0} \\sim \\mathcal{N}(\\mu, \\Sigma)`,
      rightX,
      215,
      34,
      'formula',
      {color: P.white, a: onAt(b, 700, 30), write: wJoint},
    );
  }

  // Mean vector (writes 1050..1120 — complete before stableFrame 1186!)
  const wMu = onAt(b, 1050, 70);
  if (wMu > 0.005) {
    g.tex(`\\mu = \\begin{pmatrix} \\sqrt{\\bar{\\alpha}_{t-1}}\\,\\textcolor{${P.green}}{x_0} \\\\ \\sqrt{\\bar{\\alpha}_t}\\,\\textcolor{${P.green}}{x_0} \\end{pmatrix}`,
      rightX,
      392,
      34,
      'formula',
      {color: P.white, a: onAt(b, 1045, 28), write: wMu},
    );
  }

  // 2x2 Block Covariance Matrix (writes 1620..1700 — complete before stableFrame 2151!)
  const wSig = onAt(b, 1620, 76);
  const hiCov = onAt(b, 2065, 45);
  if (wSig > 0.005) {
    const covCol = hiCov > 0.5 ? P.gold : P.lightCyan;
    // Crossfade off-diagonal glow cleanly without 1-frame snap
    g.tex(`\\Sigma = \\begin{pmatrix} (1-\\bar{\\alpha}_{t-1})I & \\textcolor{${P.lightCyan}}{\\sqrt{\\alpha_t}(1-\\bar{\\alpha}_{t-1})I} \\\\ \\textcolor{${P.lightCyan}}{\\sqrt{\\alpha_t}(1-\\bar{\\alpha}_{t-1})I} & (1-\\bar{\\alpha}_t)I \\end{pmatrix}`,
      rightX,
      620,
      26,
      'formula',
      {color: P.white, a: onAt(b, 1615, 28) * (1 - hiCov), write: wSig},
    );
    if (hiCov > 0.005) {
      g.tex(`\\Sigma = \\begin{pmatrix} (1-\\bar{\\alpha}_{t-1})I & \\textcolor{${P.gold}}{\\sqrt{\\alpha_t}(1-\\bar{\\alpha}_{t-1})I} \\\\ \\textcolor{${P.gold}}{\\sqrt{\\alpha_t}(1-\\bar{\\alpha}_{t-1})I} & (1-\\bar{\\alpha}_t)I \\end{pmatrix}`,
        rightX,
        620,
        26,
        'formula',
        {color: P.white, a: hiCov, write: 1, glow: 4},
      );
    }
    // Subtle underline accent for cross-covariance when highlighted
    if (hiCov > 0.01) {
      g.line([1240, 742, 1730, 742], covCol, 2, hiCov * 0.72, false, true, false, 8);
      safeText(g, 'Cross-Covariance', rightX, 780, 22, 'gloss', {color: P.gold, a: hiCov});
    }
  }
}

export function s43(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);

  // Subtle top mapping row A = x_{t-1}, B = x_t -> Eq. 14.18
  const aMap = intro * onAt(b, 30, 42);
  g.tex(`A = \\textcolor{${P.cyan}}{x_{t-1}},\\quad B = \\textcolor{${P.coral}}{x_t}`,
    660,
    92,
    30,
    'formula',
    {color: P.gloss, a: aMap * mix(1, 0.6, onAt(b, 960, 50))},
  );
  safeText(g, 'Eq. 14.18', 1320, 92, 26, 'anchor', {
    color: P.gold,
    a: onAt(b, 695, 42),
    weight: 700,
  });

  // Hero Eq. 14.18 (writes 955..1035 — done well before stableFrame 1294!)
  const wHero = onAt(b, 955, 76);
  const aHero = onAt(b, 945, 30);
  if (wHero > 0.005) {
    g.tex(`q(x_{t-1} \\mid x_t, x_0) = \\mathcal{N}\\!\\left(x_{t-1};\\; \\textcolor{${P.cyan}}{\\tilde{\\mu}_t(x_t, x_0)},\\; \\textcolor{${P.gold}}{\\tilde{\\beta}_t}\\,I\\right)`,
      960,
      208,
      46,
      'formula',
      {color: P.white, a: aHero, write: wHero, glow: 4},
    );
  }

  // Two golden/cyan brackets below \tilde{\mu}_t and \tilde{\beta}_t I
  const aMuFocus = onAt(b, 1590, 45);
  const aBetaFocus = onAt(b, 1872, 45);

  drawPointingBracket(g, 1020, 1265, 258, 308, P.cyan, {
    a: onAt(b, 1180, 42) * mix(0.55, 1, aMuFocus),
    st: mix(2, 3, aMuFocus),
    glow: mix(4, 12, aMuFocus),
    main: true,
  });
  drawPointingBracket(g, 1300, 1445, 258, 308, P.gold, {
    a: onAt(b, 1180, 42) * mix(0.55, 1, aBetaFocus),
    st: mix(2, 3, aBetaFocus),
    glow: mix(4, 12, aBetaFocus),
    main: true,
  });

  // Curved links from the two brackets down to Left (1D bell) and Right (2D isotropic contours)
  const aLeftStage = intro * onAt(b, 160, 50);
  const aRightStage = intro * onAt(b, 260, 50);

  if (aMuFocus > 0.01) {
    g.bezier([1142, 312], [1142, 368], [580, 345], [580, 412], P.cyan, {
      st: 2.2,
      a: aMuFocus * 0.72,
      t: aMuFocus,
      dashed: true,
      arrow: true,
      glow: 8,
    });
  }
  if (aBetaFocus > 0.01) {
    g.bezier([1372, 312], [1372, 355], [1372, 375], [1372, 396], P.gold, {
      st: 2.2,
      a: aBetaFocus * 0.72,
      t: aBetaFocus,
      dashed: true,
      arrow: true,
      glow: 8,
    });
  }

  // Left Visual: Lifted 1D Posterior Gaussian Cross-Section
  const bellCx = 580;
  const bellBaseY = 748;
  const bellSigma = 115;
  const bellH = 268;
  g.line([215, bellBaseY, 945, bellBaseY], P.gloss, 2.2, aLeftStage * 0.85, true, true);
  drawGaussianBell(g, {
    cx: bellCx,
    baseY: bellBaseY,
    sigmaPx: bellSigma,
    heightPx: bellH,
    xMin: 235,
    xMax: 925,
    color: P.gold,
    fill2: P.cyan,
    a: aLeftStage,
    fillAlpha: 0.22,
    st: 3.8,
    glow: 14,
    reveal: onAt(b, 180, 68),
    main: true,
  });
  // Mean center drop-line
  g.line([bellCx, bellBaseY, bellCx, bellBaseY - bellH], P.cyan, 2.4, aLeftStage * 0.9, false, false, true, 8);
  drawGlowDot(g, bellCx, bellBaseY, 6, P.cyan, {a: aLeftStage, glow: 12});
  g.tex('\\tilde{\\mu}_t(x_t, x_0)', bellCx, bellBaseY + 42, 30, 'formula', {
    color: P.cyan,
    a: aLeftStage,
  });
  // Spread caliper at inflection height
  const infY = bellBaseY - bellH * Math.exp(-0.5);
  drawCaliper(g, bellCx, bellCx + bellSigma, infY, P.gold, {
    a: aLeftStage * mix(0.55, 1, aBetaFocus),
    st: 2.6,
    glow: 10,
  });
  g.tex('\\sqrt{\\tilde{\\beta}_t}', bellCx + bellSigma * 0.52, infY - 28, 25, 'formula', {
    color: P.gold,
    a: aLeftStage * mix(0.55, 1, aBetaFocus),
  });

  // Right Visual: Isotropic 2D Covariance Contours (\tilde{\beta}_t I)
  const isoCx = 1372;
  const isoCy = 602;
  const r1 = 60;
  const r2 = 112;
  const r3 = 160;

  // Orthogonal axes through isotropic center
  g.line([isoCx - 190, isoCy, isoCx + 190, isoCy], P.axis, 1.6, aRightStage * 0.72, true, true);
  g.line([isoCx, isoCy + 178, isoCx, isoCy - 178], P.axis, 1.6, aRightStage * 0.72, true, true);

  // Three exact concentric circles (isotropic scalar * I)
  const isoHi = onAt(b, 1480, 48);
  drawRing(g, isoCx, isoCy, r3, P.blue, {
    st: 1.8,
    a: aRightStage * 0.48,
    glow: 4,
    segs: 56,
    main: true,
  });
  drawRing(g, isoCx, isoCy, r2, P.lightCyan, {
    st: 2.4,
    a: aRightStage * 0.75,
    glow: 8,
    segs: 56,
    main: true,
  });
  drawRing(g, isoCx, isoCy, r1, P.gold, {
    st: mix(3.0, 4.0, isoHi),
    a: aRightStage,
    glow: mix(10, 18, isoHi),
    segs: 56,
    main: true,
  });

  // Radial isotropic variance vector
  const ang = -Math.PI * 0.25;
  const rx = isoCx + Math.cos(ang) * r2;
  const ry = isoCy + Math.sin(ang) * r2;
  g.line([isoCx, isoCy, rx, ry], P.gold, 2.8, aRightStage * 0.95, true, false, false, 10);
  drawGlowDot(g, isoCx, isoCy, 6.5, P.cyan, {a: aRightStage, glow: 14});
  g.tex('\\tilde{\\beta}_t I', rx + 42, ry - 12, 28, 'formula', {
    color: P.gold,
    a: aRightStage * mix(0.65, 1, aBetaFocus),
  });
  safeText(g, 'Isotropic Gaussian', isoCx, 804, 24, 'gloss', {
    color: P.gloss,
    a: aRightStage * mix(0.6, 1, isoHi),
  });

  // Closed-form schedule link at bottom center (explicit deterministic schedule)
  const aSched = onAt(b, 2110, 50);
  if (aSched > 0.005) {
    g.tex(`\\{\\alpha_t, \\beta_t\\} \\;\\longmapsto\\; (\\textcolor{${P.cyan}}{\\tilde{\\mu}_t},\\; \\textcolor{${P.gold}}{\\tilde{\\beta}_t})`,
      960,
      840,
      28,
      'formula',
      {color: P.white, a: aSched},
    );
  }
}

export function s44(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);

  // Top hero Eq. 14.19a (writes 250..330)
  const wEq = onAt(b, 250, 76);
  if (wEq > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\tilde{\\beta}_t} = \\frac{1 - \\bar{\\alpha}_{t-1}}{1 - \\bar{\\alpha}_t}\\,\\textcolor{${P.coral}}{\\beta_t}`,
      700,
      142,
      50,
      'formula',
      {color: P.white, a: onAt(b, 240, 28), write: wEq, glow: 4},
    );
  }

  // Sanity check inequality badge on top right (writes 1110..1180 — done before stableFrame 1246!)
  const wIneq = onAt(b, 1110, 68);
  if (wIneq > 0.005) {
    g.tex(`\\bar{\\alpha}_t < \\bar{\\alpha}_{t-1} \\;\\Longrightarrow\\; \\frac{1 - \\bar{\\alpha}_{t-1}}{1 - \\bar{\\alpha}_t} < 1`,
      1425,
      142,
      30,
      'formula',
      {color: P.lightCyan, a: onAt(b, 1100, 28), write: wIneq},
    );
  }

  // Main 2D Plot: t in [1, 1000], y in [0, 0.022]
  const axMain = createAxes2D({
    x0: 215,
    x1: 1175,
    y0: 785,
    y1: 318,
    xRange: [0, 1000],
    yRange: [0, 0.022],
  });

  const aAxes = intro * onAt(b, 40, 45);
  drawAxes2D(g, axMain, {
    a: aAxes,
    xTicks: [0, 250, 500, 750, 1000],
    yTicks: [0, 0.005, 0.01, 0.015, 0.02],
    xFmt: v => (v === 0 ? '1' : String(v)),
    yFmt: v => (v === 0 ? '0' : v.toFixed(3)),
    gridAlpha: 0.14,
    main: true,
  });

  g.tex('t', axMain.x1 + 36, axMain.y0, 28, 'formula', {color: P.gloss, a: aAxes});
  safeText(g, 'Variance', axMain.x0 - 20, axMain.y1 - 36, 22, 'gloss', {
    color: P.gloss,
    a: aAxes,
    align: 'right',
  });

  // Curves on main plot: coral forward beta_t & gold posterior beta_tilde_t
  const tBeta = onAt(b, 560, 72);
  const tTilde = onAt(b, 720, 78);

  // Subtle shaded band between beta_t and beta_tilde_t (visible when zoomed & highlighted at f=1818)
  const aBand = onAt(b, 1818, 45);
  if (aBand > 0.01) {
    const upperPts: Point[] = [];
    const lowerPts: Point[] = [];
    for (let i = 0; i <= 80; i++) {
      const tv = mix(1, 1000, i / 80);
      const s = evalSchedule(tv);
      upperPts.push([axMain.px(tv), axMain.py(s.beta)]);
      lowerPts.push([axMain.px(tv), axMain.py(s.betaTilde)]);
    }
    g.poly([...upperPts, ...lowerPts.reverse()], {
      fill: P.gold,
      a: aBand * 0.25,
      fillAlpha: 1,
      main: false,
    });
  }

  drawCurve2D(g, axMain, x => evalSchedule(Math.max(1, x)).beta, {
    steps: 100,
    color: P.coral,
    st: 3.4,
    a: aAxes,
    t: tBeta,
    glow: 10,
    xMin: 1,
    xMax: 1000,
    main: true,
  });
  drawCurve2D(g, axMain, x => evalSchedule(Math.max(1, x)).betaTilde, {
    steps: 100,
    color: P.gold,
    st: 3.6,
    a: aAxes,
    t: tTilde,
    glow: 12,
    xMin: 1,
    xMax: 1000,
    main: true,
  });

  // Direct inline curve labels on main plot
  if (tBeta > 0.85) {
    const sHi = evalSchedule(820);
    g.tex('\\beta_t', axMain.px(820) - 34, axMain.py(sHi.beta) - 32, 32, 'formula', {
      color: P.coral,
      a: ease((tBeta - 0.85) / 0.15),
    });
  }
  if (tTilde > 0.85) {
    const sMid = evalSchedule(540);
    g.tex('\\tilde{\\beta}_t', axMain.px(540) + 52, axMain.py(sMid.betaTilde) + 46, 32, 'formula', {
      color: P.gold,
      a: ease((tTilde - 0.85) / 0.15),
    });
  }

  // Right Magnified Zoom Inset for small t in [1..25] (shows exact pinch \tilde{\beta}_1 = 0 clearly!)
  const axZoom = createAxes2D({
    x0: 1365,
    x1: 1795,
    y0: 785,
    y1: 375,
    xRange: [1, 25],
    yRange: [0, 0.00062],
  });
  const aZoom = onAt(b, 860, 56);
  const hiPinch = onAt(b, 2364, 52);

  // Subtle zoom source highlight box near origin of main plot + smooth zoomRibbon
  const srcX0 = axMain.px(1);
  const srcX1 = axMain.px(42);
  const srcY = axMain.py(0.0012);
  if (aZoom > 0.01) {
    g.rect([srcX0 - 4, srcY - 12, srcX1 - srcX0 + 10, axMain.y0 - srcY + 18], P.gold, 1.8, aZoom * 0.72, false, true);
    g.zoomRibbon([srcX0, srcX1, srcY], [axZoom.x0, axZoom.x1, axZoom.y1 - 12], P.gold, {
      fill2: P.coral,
      line: P.gold,
      st: 1.1,
      a: aZoom * 0.3,
      fillAlpha: 0.06,
      t: aZoom,
      main: false,
    });

    drawAxes2D(g, axZoom, {
      a: aZoom,
      xTicks: [1, 10, 20],
      yTicks: [0, 0.0003, 0.0006],
      xFmt: v => String(v),
      yFmt: v => (v === 0 ? '0' : `${(v * 1e4).toFixed(0)}e-4`),
      gridAlpha: 0.12,
      main: true,
    });
    safeText(g, 'Near t = 1', 1580, 336, 22, 'anchor', {
      color: P.gold,
      a: aZoom,
      weight: 700,
    });

    // Shaded gap inside zoom panel (huge and unmistakable!)
    const zUp: Point[] = [];
    const zLo: Point[] = [];
    for (let i = 0; i <= 48; i++) {
      const tv = mix(1, 25, i / 48);
      const s = evalSchedule(tv);
      zUp.push([axZoom.px(tv), axZoom.py(s.beta)]);
      zLo.push([axZoom.px(tv), axZoom.py(s.betaTilde)]);
    }
    g.poly([...zUp, ...zLo.reverse()], {
      fill: P.gold,
      fill2: P.coral,
      a: aZoom * mix(0.2, 0.34, hiPinch),
      fillAlpha: 1,
      main: false,
    });

    drawCurve2D(g, axZoom, x => evalSchedule(x).beta, {
      steps: 64,
      color: P.coral,
      st: 3.2,
      a: aZoom,
      t: onAt(b, 900, 60),
      glow: 8,
      xMin: 1,
      xMax: 25,
      main: true,
    });
    drawCurve2D(g, axZoom, x => evalSchedule(x).betaTilde, {
      steps: 64,
      color: P.gold,
      st: 3.6,
      a: aZoom,
      t: onAt(b, 940, 60),
      glow: 12,
      xMin: 1,
      xMax: 25,
      main: true,
    });

    // Highlight exact pinch \tilde{\beta}_1 = 0 at t = 1
    if (hiPinch > 0.01) {
      const px1 = axZoom.px(1);
      const py0 = axZoom.py(0);
      drawRing(g, px1, py0, mix(24, 14, hiPinch), P.gold, {st: 3, a: hiPinch, glow: 14});
      drawGlowDot(g, px1, py0, 6, P.gold, {a: hiPinch, glow: 14});
      g.tex('\\tilde{\\beta}_1 = 0', px1 + 88, py0 - 44, 28, 'formula', {
        color: P.gold,
        a: hiPinch,
      });
    }
  }

  // Animated probe on main plot for large noisy t (f=2088..2360)
  const aLargeProbe = onAt(b, 2090, 40) * (1 - 0.45 * hiPinch);
  if (aLargeProbe > 0.01) {
    const tProbe = mix(620, 910, onAt(b, 2100, 95));
    const sP = evalSchedule(tProbe);
    drawProbe2D(g, axMain, tProbe, sP.betaTilde, {
      a: aLargeProbe,
      vProgress: onAt(b, 2090, 38),
      hProgress: 0,
      color: P.gold,
      glow: 12,
    });
    g.tex('\\tilde{\\beta}_t \\approx \\beta_t', axMain.px(tProbe) - 108, axMain.py(sP.betaTilde) + 74, 28, 'formula', {
      color: P.gold,
      a: aLargeProbe,
    });
  }
}

export function s45(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);

  // Top hero Eq. 14.19b (writes 155..238 — complete well before stableFrame 1156!)
  const wEq = onAt(b, 155, 80);
  if (wEq > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{\\tilde{\\mu}_t(x_t, x_0)} = \\textcolor{${P.green}}{\\frac{\\sqrt{\\bar{\\alpha}_{t-1}}\\,\\beta_t}{1 - \\bar{\\alpha}_t}}\\,\\textcolor{${P.green}}{x_0} + \\textcolor{${P.coral}}{\\frac{\\sqrt{\\alpha_t}(1 - \\bar{\\alpha}_{t-1})}{1 - \\bar{\\alpha}_t}}\\,\\textcolor{${P.coral}}{x_t}`,
      960,
      146,
      43,
      'formula',
      {color: P.white, a: onAt(b, 145, 28), write: wEq, glow: 4},
    );
  }

  // Lower 2D Geometric Vector Stage (parallelogram linear combination of x_0 and x_t)
  const ox = 310;
  const oy = 740;
  const x0Pt: Point = [670, 378];
  const xtPt: Point = [1570, 482];
  // Precision-weighted showcase blend (c0 = 0.44, ct = 0.56)
  const w0 = 0.44;
  const wt = 0.56;
  const v0Pt: Point = [mix(ox, x0Pt[0], w0), mix(oy, x0Pt[1], w0)];
  const vtPt: Point = [mix(ox, xtPt[0], wt), mix(oy, xtPt[1], wt)];
  const muPt: Point = [ox + (v0Pt[0] - ox) + (vtPt[0] - ox), oy + (v0Pt[1] - oy) + (vtPt[1] - oy)];

  const aStage = intro * onAt(b, 60, 45);
  const aAnchors = onAt(b, 480, 52);
  const hiW0 = onAt(b, 882, 42) * mix(1, 0.65, onAt(b, 1380, 40));
  const hiWt = onAt(b, 1392, 42) * mix(1, 0.65, onAt(b, 1900, 40));
  const aPara = onAt(b, 1890, 56);
  const aMu = onAt(b, 2040, 56);

  // Subtle geometric coordinate grid radiating from origin O
  g.line([210, oy, 1690, oy], P.axis, 1.5, aStage * 0.55, true, true);
  g.line([ox, 795, ox, 318], P.axis, 1.5, aStage * 0.55, true, true);
  g.dot(ox, oy, 5, P.gloss, aStage * 0.85);
  g.tex('0', ox - 24, oy + 22, 24, 'formula', {color: P.gloss, a: aStage * 0.85});

  // Full anchor vectors O -> x_0 (mint) and O -> x_t (coral)
  const p0Vec = onAt(b, 510, 52);
  if (p0Vec > 0.01) {
    g.line(
      [ox, oy, mix(ox, x0Pt[0], p0Vec), mix(oy, x0Pt[1], p0Vec)],
      P.green,
      2.2,
      aAnchors * 0.42,
      true,
      true,
      true,
    );
    drawGlowDot(g, x0Pt[0], x0Pt[1], 8.5, P.green, {a: aAnchors * p0Vec, glow: 14, main: true});
    g.tex('x_0', x0Pt[0] - 42, x0Pt[1] - 12, 34, 'formula', {color: P.green, a: aAnchors * p0Vec});
    safeText(g, 'Clean Anchor', x0Pt[0] - 24, x0Pt[1] - 54, 21, 'gloss', {
      color: P.green,
      a: aAnchors * p0Vec * 0.82,
    });
  }

  const ptVec = onAt(b, 570, 52);
  if (ptVec > 0.01) {
    g.line(
      [ox, oy, mix(ox, xtPt[0], ptVec), mix(oy, xtPt[1], ptVec)],
      P.coral,
      2.2,
      aAnchors * 0.42,
      true,
      true,
      true,
    );
    drawGlowDot(g, xtPt[0], xtPt[1], 8.5, P.coral, {a: aAnchors * ptVec, glow: 14, main: true});
    g.tex('x_t', xtPt[0] + 40, xtPt[1] - 10, 34, 'formula', {color: P.coral, a: aAnchors * ptVec});
    safeText(g, 'Noisy Anchor', xtPt[0] + 10, xtPt[1] - 52, 21, 'gloss', {
      color: P.coral,
      a: aAnchors * ptVec * 0.82,
    });
  }

  // Luminous connecting segment between x_0 and x_t (shows convex-like geometric span)
  const aSpan = onAt(b, 710, 48);
  if (aSpan > 0.01) {
    g.line([x0Pt[0], x0Pt[1], xtPt[0], xtPt[1]], P.gloss, 1.8, aSpan * 0.42, false, true, true);
  }

  // Scaled component vector c_0 x_0 (mint)
  const pW0 = onAt(b, 882, 54);
  if (pW0 > 0.01) {
    g.line(
      [ox, oy, mix(ox, v0Pt[0], pW0), mix(oy, v0Pt[1], pW0)],
      P.green,
      mix(3.6, 5.2, hiW0),
      pW0,
      true,
      true,
      false,
      mix(10, 20, hiW0),
    );
    // Subtle lead-line from Eq. 14.19b mint fraction down to c_0 x_0
    g.bezier([930, 210], [880, 300], [560, 430], [v0Pt[0] + 8, v0Pt[1] - 12], P.green, {
      st: 1.8,
      a: hiW0 * 0.55,
      dashed: true,
      t: pW0,
    });
    g.tex('c_0\\,x_0', mix(ox, v0Pt[0], 0.55) - 62, mix(oy, v0Pt[1], 0.55) - 10, 28, 'formula', {
      color: P.green,
      a: pW0,
    });
  }

  // Scaled component vector c_t x_t (coral)
  const pWt = onAt(b, 1392, 54);
  if (pWt > 0.01) {
    g.line(
      [ox, oy, mix(ox, vtPt[0], pWt), mix(oy, vtPt[1], pWt)],
      P.coral,
      mix(3.6, 5.2, hiWt),
      pWt,
      true,
      true,
      false,
      mix(10, 20, hiWt),
    );
    g.bezier([1340, 210], [1340, 320], [1100, 520], [vtPt[0], vtPt[1] - 14], P.coral, {
      st: 1.8,
      a: hiWt * 0.55,
      dashed: true,
      t: pWt,
    });
    g.tex('c_t\\,x_t', mix(ox, vtPt[0], 0.52) + 28, mix(oy, vtPt[1], 0.52) + 38, 28, 'formula', {
      color: P.coral,
      a: pWt,
    });
  }

  // Parallelogram completion + Cyan Resultant \tilde{\mu}_t
  if (aPara > 0.01) {
    g.line(
      [v0Pt[0], v0Pt[1], mix(v0Pt[0], muPt[0], aPara), mix(v0Pt[1], muPt[1], aPara)],
      P.coral,
      2.2,
      aPara * 0.72,
      false,
      false,
      true,
      6,
    );
    g.line(
      [vtPt[0], vtPt[1], mix(vtPt[0], muPt[0], aPara), mix(vtPt[1], muPt[1], aPara)],
      P.green,
      2.2,
      aPara * 0.72,
      false,
      false,
      true,
      6,
    );
    // Translucent parallelogram fill
    g.poly([ [ox, oy], v0Pt, muPt, vtPt ], {
      fill: P.cyan,
      fill2: P.blue,
      a: aPara * 0.14,
      fillAlpha: 1,
      main: false,
    });
  }

  if (aMu > 0.01) {
    g.line(
      [ox, oy, mix(ox, muPt[0], aMu), mix(oy, muPt[1], aMu)],
      P.cyan,
      4.6,
      aMu,
      true,
      true,
      false,
      18,
    );
    drawRing(g, muPt[0], muPt[1], 16, P.cyan, {st: 2.6, a: aMu, glow: 14});
    drawGlowDot(g, muPt[0], muPt[1], 7.5, P.cyan, {a: aMu, glow: 16});
    g.tex('\\tilde{\\mu}_t(x_t, x_0)', muPt[0] + 16, muPt[1] - 44, 34, 'formula', {
      color: P.cyan,
      a: aMu,
      glow: 6,
    });
  }

  // Bottom precision-weighted balance bar (y = 815)
  const aBar = onAt(b, 920, 48);
  if (aBar > 0.01) {
    const bx0 = 540;
    const bw = 840;
    const by = 812;
    const split = bx0 + bw * w0;
    g.gradRect([bx0, by, bw * w0, 14], P.green, P.lightCyan, {
      dir: 'x',
      line: P.green,
      st: 1.2,
      a: aBar * 0.9,
      glow: 6,
      main: true,
    });
    g.gradRect([split, by, bw * wt, 14], P.orange, P.coral, {
      dir: 'x',
      line: P.coral,
      st: 1.2,
      a: aBar * 0.9,
      glow: 6,
      main: true,
    });
    drawGlowDot(g, split, by + 7, 7, P.gold, {a: aBar, glow: 12});
    safeText(g, 'Precision-Weighted Blend', 960, 852, 22, 'gloss', {
      color: P.gold,
      a: onAt(b, 2080, 42),
    });
  }
}
