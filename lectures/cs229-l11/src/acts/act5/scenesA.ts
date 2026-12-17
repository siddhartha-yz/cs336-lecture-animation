// CS229-L11 Act 5 · Scenes 41–45 (True 3B1B v4 · 100% Pure English Canvas · Zero On-Screen CJK)
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawGlowDot,
  drawRing,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {drawAxes3D, drawCurve3D, drawGrid3D, drawSurface3D, makeCam3D, type Vec3} from '../../cinema3d';
import {PALETTE as P} from '../../theme/palette';
import {
  drawEllipse,
  drawEnergyBar,
  drawMathCloud,
  drawMatrixGrid,
  drawOriginCross,
  drawRightAngle,
  drawVec2D,
  makeRng,
  randnPair,
  swapLabel,
} from './helpers';

type Draw = (g: Stage, b: Clock) => void;

// Deterministic centered 2D data cloud used in s41
const S41_CLOUD: readonly Point[] = (() => {
  const rng = makeRng(229041);
  const raw: [number, number][] = [];
  const ang = 0.56; // ~32 deg
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  for (let i = 0; i < 24; i++) {
    const [z1, z2] = randnPair(rng);
    const lx = clamp(z1 * 0.42 + 0.5) * 2.1 - 1.05;
    const ly = clamp(z2 * 0.42 + 0.5) * 0.9 - 0.45;
    raw.push([lx * ca - ly * sa, lx * sa + ly * ca]);
  }
  let mx = 0;
  let my = 0;
  for (const [x, y] of raw) {
    mx += x;
    my += y;
  }
  mx /= raw.length;
  my /= raw.length;
  return raw.map(([x, y]) => [x - mx, y - my] as Point);
})();

// Deterministic 6x6 symmetric covariance entries for s41 & s42
const SYM6: readonly (readonly number[])[] = [
  [1.0, 0.72, 0.36, -0.18, 0.24, -0.08],
  [0.72, 0.88, 0.44, -0.12, 0.16, 0.05],
  [0.36, 0.44, 0.76, 0.31, -0.14, 0.12],
  [-0.18, -0.12, 0.31, 0.64, 0.28, -0.15],
  [0.24, 0.16, -0.14, 0.28, 0.52, 0.22],
  [-0.08, 0.05, 0.12, -0.15, 0.22, 0.41],
];

// Asymmetric ghost contrast for Chris Re joke in s42
const ASYM6: readonly (readonly number[])[] = [
  [0.85, 0.78, -0.52, 0.64, -0.22, 0.41],
  [-0.61, 0.72, 0.44, -0.35, 0.58, -0.18],
  [0.29, -0.48, 0.66, 0.71, -0.45, 0.32],
  [-0.74, 0.15, -0.28, 0.59, 0.62, -0.53],
  [0.43, -0.66, 0.39, -0.17, 0.48, 0.76],
  [-0.31, 0.52, -0.63, 0.44, -0.29, 0.37],
];

// ============================================================================
// Scene 41: s41_variance_objective_to_covariance (2900f, stable: [1330, 2465])
// ============================================================================
export const s41_variance_objective_to_covariance: Draw = (g, b) => {
  const intro = b.intro(0.45);

  // Algebraic morph phases at top center (y = 148)
  const swap12 = onAt(b, 1180, 60); // 1180..1240 (done before 1330)
  const swap23 = onAt(b, 1890, 60); // 1890..1950 (done before 2465)
  const [p1Out, p2In] = phaseSwap(swap12);
  const [p2Out, p3In] = phaseSwap(swap23);

  const aEq1 = intro * onAt(b, 260, 32) * p1Out;
  const aEq2 = intro * p2In * p2Out;
  const aEq3 = intro * p3In;

  // Sparse top English label
  safeText(g, 'Quadratic Form', 420, 74, 24, 'anchor', {color: P.gloss, a: intro * 0.88});
  safeText(g, 'Covariance', 1420, 74, 24, 'anchor', {color: P.cyan, a: intro * onAt(b, 1940, 42) * 0.92});

  if (aEq1 > 0.01) {
    g.tex(`\\max_{\\|\\textcolor{${P.gold}}{u}\\|_2=1}\\;\\frac{1}{n}\\sum_{i=1}^{n}\\left(\\textcolor{${P.cyan}}{x^{(i)\\top}}\\textcolor{${P.gold}}{u}\\right)^2`, 960, 152, 44, 'formula', {
      a: aEq1,
      write: onAt(b, 340, 52),
    });
  }
  if (aEq2 > 0.01) {
    g.tex(`\\frac{1}{n}\\sum_{i=1}^{n}\\,\\textcolor{${P.gold}}{u^{\\top}}\\,\\textcolor{${P.cyan}}{x^{(i)}x^{(i)\\top}}\\,\\textcolor{${P.gold}}{u}`, 960, 152, 46, 'formula', {
      a: aEq2,
    });
    // Smooth outward glide arrows as speaker pulls u^T left and u right (1650..1860)
    const pull = onAt(b, 1650, 56) * (1 - onAt(b, 1860, 30));
    if (pull > 0.01) {
      const shift = 46 * pull;
      g.line([815, 206, 815 - shift, 206], P.gold, 2.8, aEq2 * pull, true, false, false, 8);
      g.line([1105, 206, 1105 + shift, 206], P.gold, 2.8, aEq2 * pull, true, false, false, 8);
    }
  }
  if (aEq3 > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{u^{\\top}}\\!\\left(\\frac{1}{n}\\sum_{i=1}^{n}\\textcolor{${P.cyan}}{x^{(i)}x^{(i)\\top}}\\right)\\!\\textcolor{${P.gold}}{u}\\;=\\;\\textcolor{${P.gold}}{u^{\\top}}\\,\\textcolor{${P.cyan}}{\\Sigma}\\,\\textcolor{${P.gold}}{u}`, 960, 152, 44, 'formula', {
      a: aEq3,
    });
  }

  // Left Stage: Centered data cloud + projection onto unit vector u
  const cx = 445;
  const cy = 545;
  const sc = 220;
  drawOriginCross(g, cx, cy, 290, 235, intro * 0.9, {main: true, gridStep: 72});

  // Zero-mean origin glow ring when speaker mentions centered to zero mean (2560+)
  const zeroPulse = onAt(b, 2560, 48);
  if (zeroPulse > 0.01) {
    drawRing(g, cx, cy, 16, P.green, {st: 2.8, a: intro * zeroPulse * 0.9, glow: 10});
    g.tex('\\mu = 0', cx + 22, cy + 28, 24, 'formula', {color: P.green, a: intro * zeroPulse * 0.92, align: 'left'});
  }

  // Unit direction u smoothly sweeps to optimal angle 0.56 rad before frame 1100 and holds rock-solid
  const sweep = onAt(b, 350, 420);
  const uAng = mix(0.12, 0.56, sweep);
  const ux = Math.cos(uAng);
  const uy = Math.sin(uAng);

  // Projection line through origin
  const lineA = intro * onAt(b, 320, 40);
  g.line([cx - ux * 270, cy + uy * 270, cx + ux * 270, cy - uy * 270], P.gold, 2.0, lineA * 0.45, false, true, true);

  // Project each centered point onto u
  const projA = intro * onAt(b, 480, 50);
  let minT = 0;
  let maxT = 0;
  for (const [px, py] of S41_CLOUD) {
    const sx = cx + px * sc;
    const sy = cy - py * sc;
    const dot = px * ux + py * uy;
    minT = Math.min(minT, dot);
    maxT = Math.max(maxT, dot);
    const qx = cx + dot * ux * sc;
    const qy = cy - dot * uy * sc;
    if (projA > 0.01) {
      g.line([sx, sy, qx, qy], P.axis, 1.3, projA * 0.48, false, false, true);
      g.dot(qx, qy, 3.6, P.gold, projA * 0.85, false, 6);
    }
    drawGlowDot(g, sx, sy, 5.2, P.cyan, {a: intro * 0.92, glow: 7, main: false});
  }

  // Spread highlight segment along u
  if (projA > 0.01) {
    g.line(
      [cx + minT * ux * sc, cy - minT * uy * sc, cx + maxT * ux * sc, cy - maxT * uy * sc],
      P.gold,
      3.2,
      projA * 0.58,
      false,
      false,
      false,
      8,
    );
  }

  // Unit vector u arrow
  const [uTipX, uTipY] = drawVec2D(g, cx, cy, uAng, 145, P.gold, {st: 4.0, a: lineA, glow: 12, main: true});
  g.tex('\\textcolor{' + P.gold + '}{u}', uTipX + 14, uTipY + 28, 30, 'formula', {a: lineA});

  // Flow bezier from centered cloud to covariance matrix
  const flowT = onAt(b, 1220, 60);
  if (flowT > 0.01) {
    g.bezier([745, 545], [845, 495], [925, 495], [1035, 535], P.cyan, {
      st: 2.6,
      a: intro * 0.72,
      t: flowT,
      arrow: true,
      glow: 8,
    });
    g.tex(`\\textcolor{${P.cyan}}{x^{(i)}x^{(i)\\top}}`, 890, 465, 28, 'formula', {
      a: intro * onAt(b, 1250, 36),
    });
  }

  // Right Stage: Outer-product assembly -> 6x6 Symmetric Covariance Matrix Sigma
  const matX = 1135;
  const matY = 325;
  const cell = 64;
  const gap = 6;
  const matReveal = intro * onAt(b, 880, 60);
  const symHighlight = onAt(b, 1920, 70);
  // Subtle deterministic mirror pair wave (off-diagonal symmetry pulse)
  const mirrorStep = ((b.frame - 2000) / 140) % 5;

  drawMatrixGrid(
    g,
    matX,
    matY,
    6,
    6,
    cell,
    cell,
    (r, c) => {
      const v = SYM6[r][c];
      const mag = Math.abs(v);
      const isDiag = r === c;
      const isMirror =
        symHighlight > 0.5 &&
        !isDiag &&
        Math.abs((r + c) * 0.5 - (1.2 + (mirrorStep < 0 ? 0 : mirrorStep * 0.7))) < 0.65;
      const fill = isDiag ? P.gold : v >= 0 ? P.cyan : P.purple;
      const baseA = isDiag ? 0.52 + 0.34 * mag : 0.16 + 0.44 * mag;
      return {
        fill,
        a: baseA * (0.45 + 0.55 * symHighlight + 0.55 * (1 - symHighlight) * (isDiag || r === 0 || c === 0 ? 1 : 0.6)),
        glow: isDiag ? 8 * symHighlight : isMirror ? 10 : 0,
        border: isMirror ? P.white : isDiag ? P.gold : undefined,
      };
    },
    {gap, a: matReveal, bracketColor: P.cyan, main: true, hook: 18},
  );

  // Matrix dimension & Sigma definition below matrix (y = 805)
  const matW = 6 * cell + 5 * gap;
  const matCx = matX + matW * 0.5;
  g.tex('d \\times d', matX + matW + 58, matY + matW * 0.5, 26, 'formula', {
    color: P.gloss,
    a: matReveal * 0.85,
  });

  const sigDefA = intro * onAt(b, 2030, 40);
  if (sigDefA > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{\\Sigma} = \\frac{1}{n}\\sum_{i=1}^{n} x^{(i)}x^{(i)\\top}`, matCx, 812, 34, 'formula', {
      a: sigDefA,
      write: onAt(b, 2040, 52),
    });
  }
};

// ============================================================================
// Scene 42: s42_spectral_theorem_symmetric (2954f, stable: [1372, 2511])
// ============================================================================
export const s42_spectral_theorem_symmetric: Draw = (g, b) => {
  const intro = b.intro(0.45);

  const factorSwap = onAt(b, 1710, 64); // 1710..1774 (between 1372 and 2511)
  const [preA, postA] = phaseSwap(factorSwap);

  // Top label & main theorem equation
  swapLabel(g, 'Symmetric Covariance', 'Spectral Theorem', 960, 62, 24, factorSwap, {
    colorA: P.gloss,
    colorB: P.gold,
    baseAlpha: intro * 0.92,
  });

  if (preA > 0.01) {
    g.tex(`\\max_{\\textcolor{${P.gold}}{u^{\\top}u = 1}}\\;\\textcolor{${P.gold}}{u^{\\top}}\\textcolor{${P.cyan}}{\\Sigma}\\textcolor{${P.gold}}{u}`, 960, 126, 46, 'formula', {
      a: intro * preA,
      write: onAt(b, 50, 52),
    });
  }
  if (postA > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{\\Sigma} \\;=\\; \\textcolor{${P.blue}}{U}\\,\\textcolor{${P.gold}}{\\Lambda}\\,\\textcolor{${P.blue}}{U^{\\top}}`, 960, 126, 54, 'formula', {
      a: intro * postA,
      glow: 8,
    });
  }

  // ---- PHASE 1 (0..1740): Symmetric Matrix Sigma + Nonsymmetric Joke Ghost + 3D PSD Quadratic Bowl ----
  if (preA > 0.01) {
    const a1 = intro * preA;
    // Smooth single-grid morph to asymmetric during Chris Re joke (950..1240) -> 0 overlapping cell hard-cuts
    const asymT = onAt(b, 950, 48) * (1 - onAt(b, 1180, 56));
    const [symW, asymW] = crossfade(asymT);

    const mx = 225;
    const my = 245;
    const cell = 60;
    const gap = 6;
    const mw = 6 * cell + 5 * gap;

    drawMatrixGrid(
      g,
      mx,
      my,
      6,
      6,
      cell,
      cell,
      (r, c) => {
        const vs = SYM6[r][c];
        const va = ASYM6[r][c];
        const v = mix(vs, va, asymT);
        const isDiag = r === c;
        const fill = asymT > 0.5 ? (v >= 0 ? P.coral : P.orange) : isDiag ? P.gold : v >= 0 ? P.cyan : P.blue;
        const baseA = isDiag ? mix(0.82, 0.65, asymT) : 0.22 + 0.48 * Math.abs(v);
        return {
          fill,
          a: baseA,
          glow: isDiag && asymT < 0.5 ? 6 : 0,
          border: asymT > 0.5 ? (r !== c && Math.abs(va - ASYM6[c][r]) > 0.5 ? P.coral : undefined) : isDiag ? P.gold : undefined,
        };
      },
      {gap, a: a1, bracketColor: asymT > 0.5 ? P.coral : P.cyan, main: true, hook: 16},
    );

    // Mirror symmetry diagonal dashed line & pairing arc
    const symArc = onAt(b, 1510, 42);
    if (symArc > 0.01) {
      g.line([mx - 6, my - 6, mx + mw + 6, my + mw + 6], P.gold, 2.0, a1 * symArc * 0.65, false, false, true);
      g.bezier(
        [mx + 4.5 * (cell + gap), my + 1.5 * (cell + gap)],
        [mx + 3.5 * (cell + gap), my + 3.5 * (cell + gap)],
        [mx + 3.5 * (cell + gap), my + 3.5 * (cell + gap)],
        [mx + 1.5 * (cell + gap), my + 4.5 * (cell + gap)],
        P.green,
        {st: 2.6, a: a1 * symArc * 0.85, arrow: true, glow: 8},
      );
    }

    if (asymW > 0.01) {
      g.tex(`\\textcolor{${P.coral}}{A \\neq A^{\\top}}`, mx + mw * 0.5, my + mw + 54, 32, 'formula', {
        a: a1 * asymW,
      });
    }
    if (symW > 0.01) {
      g.tex(`\\textcolor{${P.cyan}}{\\Sigma^{\\top} = \\Sigma}`, mx + mw * 0.5, my + mw + 54, 34, 'formula', {
        a: a1 * symW,
      });
    }

    // Right Stage: 3D Positive Semidefinite Quadratic Surface z = u^T Sigma u >= 0
    const yaw = -0.62 + 0.00032 * b.frame;
    const cam = makeCam3D({yaw, pitch: 0.44, dist: 5.8, cx: 1315, cy: 485, scale: 820, target: [0, 0, 0.72]});
    drawGrid3D(g, cam, {
      xRange: [-1.5, 1.5],
      yRange: [-1.5, 1.5],
      z: 0,
      stepX: 0.5,
      stepY: 0.5,
      color: P.blue,
      borderColor: P.cyan,
      a: a1 * 0.28,
      borderAlpha: a1 * 0.65,
      main: true,
    });
    drawAxes3D(g, cam, {
      xRange: [-1.5, 1.5],
      yRange: [-1.5, 1.5],
      zRange: [0, 2.2],
      origin: [0, 0, 0],
      ticks: 4,
      color: P.gloss,
      a: a1 * 0.78,
      st: 1.8,
      main: true,
    });
    drawSurface3D(
      g,
      cam,
      (u, v) => {
        const z = 0.78 * u * u + 0.34 * v * v + 0.32 * u * v;
        return [u, v, z];
      },
      [-1.25, 1.25],
      [-1.25, 1.25],
      {
        nu: 16,
        nv: 16,
        color: P.cyan,
        color2: P.blue,
        wireColor: P.lightCyan,
        wireSt: 0.65,
        a: a1 * 0.56,
        zClip: [0, 2.1],
        main: true,
      },
    );
    // Glowing gold ring on the surface above unit circle ||u||=1
    const ringPts: Vec3[] = [];
    for (let i = 0; i <= 48; i++) {
      const th = (i / 48) * Math.PI * 2;
      const u = Math.cos(th);
      const v = Math.sin(th);
      ringPts.push([u, v, 0.78 * u * u + 0.34 * v * v + 0.32 * u * v]);
    }
    drawCurve3D(g, cam, ringPts, P.gold, {st: 3.4, a: a1 * 0.95, glow: 10, main: false});

    // Crisp property tags lighting up along bottom-right (1450..1700)
    const propY = 785;
    const pSq = onAt(b, 1455, 28);
    const pReal = onAt(b, 1500, 28);
    const pSym = onAt(b, 1540, 28);
    const pPsd = onAt(b, 1605, 32);
    safeText(g, 'Square', 1010, propY, 24, 'anchor', {color: P.white, a: a1 * (0.28 + 0.72 * pSq)});
    safeText(g, 'Real', 1175, propY, 24, 'anchor', {color: P.cyan, a: a1 * (0.28 + 0.72 * pReal)});
    safeText(g, 'Symmetric', 1365, propY, 24, 'anchor', {color: P.gold, a: a1 * (0.28 + 0.72 * pSym)});
    g.tex(`\\textcolor{${P.green}}{u^{\\top}\\Sigma u \\ge 0}`, 1600, propY, 28, 'formula', {
      a: a1 * (0.3 + 0.7 * pPsd),
    });
  }

  // ---- PHASE 2 (1740..2954): Visual Factorization Sigma = U * Lambda * U^T ----
  if (postA > 0.01) {
    const a2 = intro * postA;
    const tileY = 235;
    const cell = 44;
    const gap = 5;
    const blockW = 6 * cell + 5 * gap; // 289px

    const uReveal = onAt(b, 1840, 44);
    const lReveal = onAt(b, 1900, 44);
    const utReveal = onAt(b, 1960, 44);
    const orthoFocus = onAt(b, 2100, 50);
    const diagFocus = onAt(b, 2440, 60);

    const xSig = 118;
    const xU = 532;
    const xL = 932;
    const xUt = 1332;
    const colPalette = [P.gold, P.cyan, P.green, P.blue, P.purple, P.lightCyan];
    const eigVals = [1.0, 0.78, 0.56, 0.38, 0.22, 0.11];

    // 1. Symmetric Sigma
    drawMatrixGrid(
      g,
      xSig,
      tileY,
      6,
      6,
      cell,
      cell,
      (r, c) => {
        const v = SYM6[r][c];
        return {
          fill: r === c ? P.gold : v >= 0 ? P.cyan : P.blue,
          a: r === c ? 0.78 : 0.18 + 0.42 * Math.abs(v),
        };
      },
      {gap, a: a2, bracketColor: P.cyan, main: true, hook: 14},
    );
    g.tex(`\\textcolor{${P.cyan}}{\\Sigma}`, xSig + blockW * 0.5, tileY + blockW + 46, 36, 'formula', {a: a2});
    g.tex('=', xSig + blockW + 62, tileY + blockW * 0.5, 44, 'formula', {color: P.white, a: a2 * uReveal});

    // 2. Orthonormal column block U
    drawMatrixGrid(
      g,
      xU,
      tileY,
      6,
      6,
      cell,
      cell,
      (r, c) => ({
        fill: colPalette[c],
        a: (0.28 + 0.42 * ((r + c * 2) % 3 === 0 ? 1 : 0.55)) * (0.72 + 0.28 * orthoFocus),
        glow: orthoFocus > 0.3 && c < 2 ? 6 * orthoFocus : 0,
        border: orthoFocus > 0.3 && c < 3 ? colPalette[c] : undefined,
      }),
      {gap, a: a2 * uReveal, bracketColor: P.blue, main: true, hook: 14},
    );
    // Vertical column braces/arrows hinting orthonormal columns
    if (orthoFocus > 0.01) {
      for (let c = 0; c < 3; c++) {
        const cxCol = xU + c * (cell + gap) + cell * 0.5;
        g.line([cxCol, tileY - 28, cxCol, tileY - 8], colPalette[c], 2.4, a2 * orthoFocus * 0.9, true, false);
      }
    }
    g.tex(`\\textcolor{${P.blue}}{U}`, xU + blockW * 0.5, tileY + blockW + 46, 36, 'formula', {a: a2 * uReveal});

    // 3. Diagonal eigenvalue matrix Lambda
    drawMatrixGrid(
      g,
      xL,
      tileY,
      6,
      6,
      cell,
      cell,
      (r, c) => {
        if (r !== c) {
          return {fill: P.axis, a: 0.08 * (1 - 0.5 * diagFocus)};
        }
        const ev = eigVals[r];
        return {
          fill: P.gold,
          a: 0.35 + 0.65 * ev,
          glow: (6 + 10 * ev) * (0.4 + 0.6 * diagFocus),
          border: P.white,
        };
      },
      {gap, a: a2 * lReveal, bracketColor: P.gold, main: true, hook: 14},
    );
    g.tex(`\\textcolor{${P.gold}}{\\Lambda}`, xL + blockW * 0.5, tileY + blockW + 46, 36, 'formula', {
      a: a2 * lReveal,
    });

    // 4. Transposed orthonormal row block U^T
    drawMatrixGrid(
      g,
      xUt,
      tileY,
      6,
      6,
      cell,
      cell,
      (r, c) => ({
        fill: colPalette[r],
        a: (0.28 + 0.42 * ((c + r * 2) % 3 === 0 ? 1 : 0.55)) * (0.72 + 0.28 * orthoFocus),
        border: orthoFocus > 0.3 && r < 3 ? colPalette[r] : undefined,
      }),
      {gap, a: a2 * utReveal, bracketColor: P.blue, main: true, hook: 14},
    );
    g.tex(`\\textcolor{${P.blue}}{U^{\\top}}`, xUt + blockW * 0.5, tileY + blockW + 46, 36, 'formula', {
      a: a2 * utReveal,
    });

    // Orthogonal triad icon & proof strip along bottom (y = 670..815)
    const triadA = a2 * onAt(b, 2120, 44);
    if (triadA > 0.01) {
      const tx = 290;
      const ty = 740;
      drawVec2D(g, tx, ty, 0.28, 74, P.gold, {st: 3.2, a: triadA, glow: 8, main: true});
      drawVec2D(g, tx, ty, 0.28 + Math.PI * 0.5, 74, P.cyan, {st: 3.2, a: triadA, glow: 8, main: true});
      drawRightAngle(g, tx, ty, 0.28, 15, P.white, triadA * 0.85);
      g.tex(`\\textcolor{${P.blue}}{U^{\\top}U = I}`, 540, 740, 36, 'formula', {
        a: triadA,
        write: onAt(b, 2240, 48),
      });
    }

    // Eigenvalue equation verification
    const eigEqA = a2 * onAt(b, 2300, 40);
    if (eigEqA > 0.01) {
      g.tex(`\\textcolor{${P.cyan}}{\\Sigma}\\,\\textcolor{${P.blue}}{u_i} = \\textcolor{${P.gold}}{\\lambda_i}\\,\\textcolor{${P.blue}}{u_i}`, 990, 740, 38, 'formula', {
        a: eigEqA,
        write: onAt(b, 2310, 48),
      });
    }

    // Sorted nonnegative eigenvalues (writes AFTER stableFrame 2511)
    const sortA = a2 * onAt(b, 2600, 40);
    if (sortA > 0.01) {
      safeText(g, 'Sorted Eigenvalues', 1500, 695, 22, 'anchor', {color: P.gloss, a: sortA * 0.85});
      g.tex(`\\textcolor{${P.gold}}{\\lambda_1 \\ge \\lambda_2 \\ge \\cdots \\ge \\lambda_d \\ge 0}`, 1500, 746, 32, 'formula', {
        a: sortA,
        write: onAt(b, 2640, 50),
      });
    }
  }
};

// ============================================================================
// Scene 43: s43_level_sets_and_ellipses (2526f, stable: [1180, 2147])
// ============================================================================
export const s43_level_sets_and_ellipses: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const eqSwap = onAt(b, 1365, 58); // 1365..1423 (between 1180 and 2147)
  const [e1Out, e2In] = phaseSwap(eqSwap);

  // Morph from unit circle/sphere (1,1,1) to tilted covariance ellipse/ellipsoid (1.58, 0.62, 0.82)
  // Completes cleanly at frame 2080 (well before stableFrame 2147)
  const morph = onAt(b, 1720, 350);
  const theta = 0.56; // 32 deg eigenvector tilt
  const ca = Math.cos(theta);
  const sa = Math.sin(theta);

  // Top equation
  if (e1Out > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{A}\\,\\textcolor{${P.gold}}{u_j} \\;=\\; \\textcolor{${P.gold}}{\\lambda_j}\\,\\textcolor{${P.gold}}{u_j}`, 960, 98, 48, 'formula', {
      a: intro * e1Out,
      write: onAt(b, 640, 52),
    });
  }
  if (e2In > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{\\Sigma} = \\textcolor{${P.blue}}{U}\\,\\textcolor{${P.gold}}{\\Lambda}\\,\\textcolor{${P.blue}}{U^{\\top}}`, 960, 98, 48, 'formula', {
      a: intro * e2In,
    });
  }

  // ---- LEFT STAGE (cx = 505, cy = 500): 2D Linear Transform & Gaussian Covariance Ellipses ----
  const lx = 505;
  const ly = 500;
  const unitR = 148;
  drawOriginCross(g, lx, ly, 355, 295, intro * 0.85, {main: true, gridStep: 74});

  swapLabel(g, 'Eigenvalue Scaling', 'Eigenvector Axes', lx, 165, 24, onAt(b, 1710, 56), {
    colorA: P.cyan,
    colorB: P.gold,
    baseAlpha: intro * 0.92,
  });

  // Phase 1 on left: show general vector v rotating off span vs eigenvector u_1 pure stretch
  if (e1Out > 0.01) {
    const a1 = intro * e1Out;
    const stretchT = onAt(b, 860, 260); // finishes cleanly at 1120 (before 1180!)
    // Invariant eigenlines
    g.line(
      [lx - ca * 310, ly + sa * 310, lx + ca * 310, ly - sa * 310],
      P.gold,
      1.8,
      a1 * 0.45,
      false,
      false,
      true,
    );
    g.line(
      [lx + sa * 240, ly + ca * 240, lx - sa * 240, ly - ca * 240],
      P.green,
      1.8,
      a1 * 0.4,
      false,
      false,
      true,
    );

    // Non-eigenvector v (original at 68 deg, transformed rotates toward u_1!)
    const v0Ang = 1.24;
    const v1Ang = 0.82;
    const vAng = mix(v0Ang, v1Ang, stretchT);
    const vLen = mix(135, 195, stretchT);
    // Original dashed ghost span of v
    g.line(
      [lx, ly, lx + Math.cos(v0Ang) * 210, ly - Math.sin(v0Ang) * 210],
      P.axis,
      1.5,
      a1 * 0.5,
      false,
      false,
      true,
    );
    const [vx, vy] = drawVec2D(g, lx, ly, vAng, vLen, P.coral, {st: 3.0, a: a1 * 0.82, glow: 6, main: false});
    const [vLblOut, vLblIn] = phaseSwap(stretchT);
    if (vLblOut > 0.01) g.tex(`\\textcolor{${P.coral}}{v}`, vx + 16, vy - 16, 26, 'formula', {a: a1 * 0.88 * vLblOut});
    if (vLblIn > 0.01) g.tex(`\\textcolor{${P.coral}}{Av}`, vx + 16, vy - 16, 26, 'formula', {a: a1 * 0.88 * vLblIn});

    // Eigenvector u_1: stays locked on line, stretches purely by lambda_1 = 1.65
    const u1Len = mix(135, 255, stretchT);
    drawVec2D(g, lx, ly, theta, 135, P.gold, {st: 2.2, a: a1 * 0.42, main: false, dashed: true});
    const [e1x, e1y] = drawVec2D(g, lx, ly, theta, u1Len, P.gold, {st: 4.4, a: a1, glow: 12, main: true});
    g.tex(`\\textcolor{${P.gold}}{\\lambda_1 u_1}`, e1x + 12, e1y - 24, 30, 'formula', {a: a1});

    // Eigenvector u_2: stays locked on orthogonal line, contracts by lambda_2 = 0.68
    const u2Len = mix(135, 96, stretchT);
    const [e2x, e2y] = drawVec2D(g, lx, ly, theta + Math.PI * 0.5, u2Len, P.green, {
      st: 3.8,
      a: a1 * 0.94,
      glow: 10,
      main: true,
    });
    g.tex(`\\textcolor{${P.green}}{\\lambda_2 u_2}`, e2x - 42, e2y - 18, 28, 'formula', {a: a1 * 0.94});
    drawRightAngle(g, lx, ly, theta, 16, P.white, a1 * 0.78);

    // Reference unit circle
    drawEllipse(g, lx, ly, 135, 135, 0, {stroke: P.cyan, st: 1.8, a: a1 * 0.35, glow: 0, dashed: true, main: true});
  }

  // Phase 2 on left: Unit circle smoothly stretches into tilted concentric covariance ellipses
  if (e2In > 0.01) {
    const a2 = intro * e2In;
    const s1 = mix(1.0, 1.66, morph);
    const s2 = mix(1.0, 0.62, morph);
    const rot = mix(0, theta, morph);

    // Faint reference unit circle left behind so viewer feels the stretch
    drawEllipse(g, lx, ly, unitR, unitR, 0, {
      stroke: P.cyan,
      st: 1.8,
      a: a2 * mix(0.92, 0.32, morph),
      glow: mix(8, 0, morph),
      dashed: morph > 0.15,
      main: true,
    });

    // 16 radial mapped vectors on the unit circle -> ellipse rim
    for (let k = 0; k < 16; k++) {
      const phi = (k / 16) * Math.PI * 2;
      const ux = Math.cos(phi);
      const uy = Math.sin(phi);
      const mx = ux * s1;
      const my = uy * s2;
      const tx = lx + (mx * Math.cos(rot) - my * Math.sin(rot)) * unitR;
      const ty = ly - (mx * Math.sin(rot) + my * Math.cos(rot)) * unitR;
      g.line([lx, ly, tx, ty], P.lightCyan, 1.2, a2 * 0.24, false, false);
      g.dot(tx, ty, 3.0, morph > 0.5 ? P.gold : P.cyan, a2 * 0.55, false);
    }

    // Concentric Gaussian level-set ellipses (0.55, 1.0, 1.32)
    const [cA, gA] = crossfade(morph);
    for (const mult of [0.58, 1.0, 1.32]) {
      const isMain = mult === 1.0;
      if (cA > 0.01) {
        drawEllipse(g, lx, ly, unitR * s1 * mult, unitR * s2 * mult, rot, {
          stroke: P.cyan,
          fill: isMain ? P.cyan : undefined,
          fillAlpha: isMain ? 0.1 : 0,
          st: isMain ? 3.6 : 1.8,
          a: a2 * cA * (isMain ? 1 : 0.48),
          glow: isMain ? 10 : 0,
          main: isMain,
        });
      }
      if (gA > 0.01) {
        drawEllipse(g, lx, ly, unitR * s1 * mult, unitR * s2 * mult, rot, {
          stroke: isMain ? P.gold : P.cyan,
          fill: isMain ? P.gold : undefined,
          fillAlpha: isMain ? 0.1 : 0,
          st: isMain ? 3.8 : 2.0,
          a: a2 * gA * (isMain ? 1 : 0.52),
          glow: isMain ? 12 : 4,
          main: isMain,
        });
      }
    }

    // Locked orthogonal principal axes u_1 and u_2
    const [p1x, p1y] = drawVec2D(g, lx, ly, rot, unitR * s1, P.gold, {st: 4.0, a: a2, glow: 12, main: true});
    const [p2x, p2y] = drawVec2D(g, lx, ly, rot + Math.PI * 0.5, unitR * s2, P.green, {
      st: 3.6,
      a: a2,
      glow: 10,
      main: true,
    });
    drawRightAngle(g, lx, ly, rot, 16, P.white, a2 * 0.85);
    g.tex(`\\textcolor{${P.gold}}{u_1}`, p1x + 18, p1y - 16, 30, 'formula', {a: a2});
    g.tex(`\\textcolor{${P.green}}{u_2}`, p2x - 24, p2y - 22, 30, 'formula', {a: a2});

    // Bottom readout on left stage
    if (morph < 0.5) {
      g.tex(`\\lambda_1 = \\lambda_2 = 1`, lx, 825, 28, 'formula', {color: P.cyan, a: a2 * cA});
    }
    if (gA > 0.01) {
      g.tex(
        `\\textcolor{${P.gold}}{\\lambda_1} > \\textcolor{${P.green}}{\\lambda_2}`,
        lx,
        825,
        30,
        'formula',
        {a: a2 * gA},
      );
    }
  }

  // ---- RIGHT STAGE (cx = 1415, cy = 500): 3D Unit Sphere -> Tilted Covariance Ellipsoid (cinema3d) ----
  const rx = 1415;
  const ry = 500;
  swapLabel(g, 'Unit Sphere', '3D Ellipsoid', rx, 165, 24, morph, {
    colorA: P.cyan,
    colorB: P.gold,
    baseAlpha: intro * 0.92,
  });

  const yaw = -0.58 + 0.0003 * b.frame;
  const cam = makeCam3D({yaw, pitch: 0.36, dist: 5.4, cx: rx, cy: ry, scale: 900, target: [0, 0, 0]});
  drawAxes3D(g, cam, {
    xRange: [-1.75, 1.75],
    yRange: [-1.75, 1.75],
    zRange: [-1.45, 1.45],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.axis,
    a: intro * 0.62,
    st: 1.6,
    main: true,
  });

  // 3D rotated ellipsoid radii
  const ax1 = mix(1.0, 1.56, morph);
  const ax2 = mix(1.0, 0.72, morph);
  const ax3 = mix(1.0, 0.54, morph);
  const rYaw = mix(0, 0.52, morph);
  const rPitch = mix(0, 0.34, morph);
  const cY = Math.cos(rYaw);
  const sY = Math.sin(rYaw);
  const cP = Math.cos(rPitch);
  const sP = Math.sin(rPitch);

  const rot3 = (x: number, y: number, z: number): Vec3 => {
    // Rotate around Y by rPitch then around Z by rYaw
    const x1 = x * cP + z * sP;
    const z1 = -x * sP + z * cP;
    return [x1 * cY - y * sY, x1 * sY + y * cY, z1];
  };

  drawSurface3D(
    g,
    cam,
    (phi, th) => {
      const sp = Math.sin(phi);
      const x = ax1 * sp * Math.cos(th);
      const y = ax2 * sp * Math.sin(th);
      const z = ax3 * Math.cos(phi);
      return rot3(x, y, z);
    },
    [0.08, Math.PI - 0.08],
    [0, Math.PI * 2],
    {
      nu: 14,
      nv: 20,
      color: P.cyan,
      color2: P.blue,
      wireColor: P.lightCyan,
      wireSt: 0.7,
      a: intro * 0.44,
      main: true,
    },
  );

  // Equatorial geodesic curves on the 3D ellipsoid
  const eqXY: Vec3[] = [];
  const eqXZ: Vec3[] = [];
  for (let i = 0; i <= 48; i++) {
    const t = (i / 48) * Math.PI * 2;
    eqXY.push(rot3(ax1 * Math.cos(t), ax2 * Math.sin(t), 0));
    eqXZ.push(rot3(ax1 * Math.cos(t), 0, ax3 * Math.sin(t)));
  }
  drawCurve3D(g, cam, eqXY, P.gold, {st: 2.8, a: intro * 0.9, glow: 8});
  drawCurve3D(g, cam, eqXZ, P.lightCyan, {st: 2.0, a: intro * 0.58});

  // Principal 3D eigenvectors u1, u2, u3
  const oP = cam.project([0, 0, 0]);
  const axes3: readonly [Vec3, string, number][] = [
    [rot3(ax1 * 1.18, 0, 0), P.gold, 1],
    [rot3(0, ax2 * 1.24, 0), P.green, 2],
    [rot3(0, 0, ax3 * 1.32), P.purple, 3],
  ];
  for (const [tip, col, idx] of axes3) {
    const tp = cam.project(tip);
    if (oP.visible && tp.visible) {
      g.line([oP.x, oP.y, tp.x, tp.y], col, 3.6, intro * 0.95, true, true, false, 10);
      const ox = idx === 2 ? -14 : 18;
      const oy = idx === 2 ? -24 : -14;
      g.tex(`\\textcolor{${col}}{u_${idx}}`, tp.x + ox, tp.y + oy, 26, 'formula', {a: intro * 0.92});
    }
  }
};

// ============================================================================
// Scene 44: s44_quadratic_form_diagonalized (2760f, stable: [1288, 2346])
// ============================================================================
export const s44_quadratic_form_diagonalized: Draw = (g, b) => {
  const intro = b.intro(0.45);

  const swap12 = onAt(b, 1460, 60); // 1460..1520 (between 1288 and 2346)
  const swap23 = onAt(b, 2160, 60); // 2160..2220 (done before 2346!)
  const [p1Out, p2In] = phaseSwap(swap12);
  const [p2Out, p3In] = phaseSwap(swap23);

  const aEq1 = intro * onAt(b, 340, 36) * p1Out;
  const aEq2 = intro * p2In * p2Out;
  const aEq3 = intro * p3In;

  safeText(g, 'Eigenbasis Change', 450, 62, 24, 'anchor', {color: P.blue, a: intro * 0.9});
  safeText(g, 'Weighted Sum', 1370, 62, 24, 'anchor', {
    color: P.gold,
    a: intro * onAt(b, 2180, 44) * 0.94,
  });

  if (aEq1 > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{u} = \\sum_{j=1}^{d}\\textcolor{${P.cyan}}{\\alpha_j}\\,\\textcolor{${P.blue}}{u_j}\\qquad\\|\\textcolor{${P.gold}}{u}\\|_2^2 = \\sum_{j=1}^{d}\\textcolor{${P.cyan}}{\\alpha_j^2} = 1`, 960, 128, 40, 'formula', {
      a: aEq1,
      write: onAt(b, 560, 52),
    });
  }
  if (aEq2 > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{u^{\\top}}\\textcolor{${P.cyan}}{\\Sigma}\\textcolor{${P.gold}}{u} \\;=\\; \\textcolor{${P.cyan}}{\\alpha^{\\top}}\\textcolor{${P.blue}}{U^{\\top}}\\textcolor{${P.cyan}}{\\Sigma}\\textcolor{${P.blue}}{U}\\textcolor{${P.cyan}}{\\alpha} \\;=\\; \\textcolor{${P.cyan}}{\\alpha^{\\top}}\\textcolor{${P.gold}}{\\Lambda}\\textcolor{${P.cyan}}{\\alpha}`, 960, 128, 42, 'formula', {
      a: aEq2,
    });
  }
  if (aEq3 > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{u^{\\top}}\\textcolor{${P.cyan}}{\\Sigma}\\textcolor{${P.gold}}{u} \\;=\\; \\sum_{j=1}^{d}\\textcolor{${P.gold}}{\\lambda_j}\\,\\textcolor{${P.cyan}}{\\alpha_j^2}`, 960, 128, 50, 'formula', {
      a: aEq3,
      glow: 8,
    });
  }

  // ---- LEFT STAGE (cx = 450, cy = 485): Orthonormal Eigenbasis Decomposition of Unit Vector u ----
  const lx = 450;
  const ly = 485;
  const rUnit = 195;
  const basisAng = 0.44; // 25 deg eigenbasis

  drawOriginCross(g, lx, ly, 295, 250, intro * 0.55, {main: true});
  drawEllipse(g, lx, ly, rUnit, rUnit, 0, {stroke: P.cyan, st: 2.4, a: intro * 0.72, glow: 8, main: true});

  // Orthonormal eigenbasis arrows u_1, u_2
  const [b1x, b1y] = drawVec2D(g, lx, ly, basisAng, rUnit + 36, P.blue, {st: 2.6, a: intro * 0.85, main: true});
  const [b2x, b2y] = drawVec2D(g, lx, ly, basisAng + Math.PI * 0.5, rUnit + 36, P.blue, {
    st: 2.6,
    a: intro * 0.85,
    main: true,
  });
  drawRightAngle(g, lx, ly, basisAng, 16, P.blue, intro * 0.8);
  g.tex(`\\textcolor{${P.blue}}{u_1}`, b1x + 16, b1y - 12, 28, 'formula', {a: intro * 0.9});
  g.tex(`\\textcolor{${P.blue}}{u_2}`, b2x - 20, b2y - 16, 28, 'formula', {a: intro * 0.9});

  // Candidate unit vector u sweeps smoothly to relative angle 0.67 rad (cos=0.78, sin=0.62) before 1200
  const relAng = mix(0.24, 0.67, onAt(b, 380, 620));
  const alpha1 = Math.cos(relAng);
  const alpha2 = Math.sin(relAng);
  const uAng = basisAng + relAng;

  // Component projections along u_1 and u_2
  const p1x = lx + Math.cos(basisAng) * alpha1 * rUnit;
  const p1y = ly - Math.sin(basisAng) * alpha1 * rUnit;
  const p2x = lx + Math.cos(basisAng + Math.PI * 0.5) * alpha2 * rUnit;
  const p2y = ly - Math.sin(basisAng + Math.PI * 0.5) * alpha2 * rUnit;
  const [ux, uy] = drawVec2D(g, lx, ly, uAng, rUnit, P.gold, {st: 4.4, a: intro, glow: 12, main: true});

  const compA = intro * onAt(b, 520, 50);
  if (compA > 0.01) {
    // Filled right triangle proving alpha_1^2 + alpha_2^2 = 1
    g.poly(
      [
        [lx, ly],
        [p1x, p1y],
        [ux, uy],
      ],
      {fill: P.cyan, a: compA * 0.14, fillAlpha: 1, main: false},
    );
    g.line([lx, ly, p1x, p1y], P.cyan, 4.0, compA * 0.95, false, false, false, 8);
    g.line([p1x, p1y, ux, uy], P.green, 3.4, compA * 0.9, false, false, true, 6);
    g.line([p2x, p2y, ux, uy], P.axis, 1.5, compA * 0.45, false, false, true);
    g.tex(`\\textcolor{${P.cyan}}{\\alpha_1 u_1}`, (lx + p1x) * 0.5 + 16, (ly + p1y) * 0.5 + 26, 26, 'formula', {
      a: compA,
    });
    g.tex(`\\textcolor{${P.green}}{\\alpha_2 u_2}`, (p1x + ux) * 0.5 + 68, (p1y + uy) * 0.5 - 16, 26, 'formula', {
      a: compA,
    });
  }
  g.tex(`\\textcolor{${P.gold}}{u}`, ux + 18, uy - 16, 32, 'formula', {a: intro});

  // Simplex unit-norm bar underneath left stage
  const barA = intro * onAt(b, 980, 44);
  if (barA > 0.01) {
    const bx = 205;
    const by = 778;
    const bw = 490;
    const bh = 22;
    const w1 = bw * alpha1 * alpha1;
    g.gradRect([bx, by, w1, bh], P.cyan, P.lightCyan, {dir: 'x', line: P.cyan, a: barA * 0.9, glow: 6, main: false});
    g.gradRect([bx + w1, by, bw - w1, bh], P.green, P.green, {dir: 'x', line: P.green, a: barA * 0.85, main: false});
    g.tex(`\\textcolor{${P.cyan}}{\\alpha_1^2} + \\textcolor{${P.green}}{\\alpha_2^2} = 1.00`, lx, 830, 28, 'formula', {
      a: barA,
    });
  }

  // ---- RIGHT STAGE (x = 915..1810, y = 235..820): Diagonalization Matrix Collapse ----
  const diagT = onAt(b, 1780, 340); // finishes cleanly at 2120 (well before 2346!)
  const pairT = onAt(b, 2210, 60); // finishes at 2270 (before 2346!)

  const cell = 56;
  const gap = 6;
  const matW = 5 * cell + 4 * gap; // 304
  const matX = 1225;
  const matY = 265;
  const lam5 = [1.0, 0.74, 0.52, 0.34, 0.18];
  const a5 = [0.61, 0.24, 0.09, 0.04, 0.02];

  // Left row vector alpha^T (or u^T)
  const [dOut, dIn] = phaseSwap(diagT);
  const vRowX = 928;
  const vRowY = matY + matW * 0.5 - 24;
  drawBracket(g, vRowX - 8, vRowY - 6, vRowY + 54, 'left', {color: P.cyan, a: intro * 0.9, st: 2.4, hook: 10});
  drawBracket(g, vRowX + 5 * 44 + 8, vRowY - 6, vRowY + 54, 'right', {
    color: P.cyan,
    a: intro * 0.9,
    st: 2.4,
    hook: 10,
  });
  for (let j = 0; j < 5; j++) {
    g.gradRect([vRowX + j * 44 + 2, vRowY, 38, 48], P.cyan, P.blue, {
      dir: 'y',
      line: P.lightCyan,
      a: intro * (0.28 + 0.72 * Math.sqrt(a5[j])),
      main: false,
    });
  }
  if (dOut > 0.01) g.tex(`\\textcolor{${P.gold}}{u^{\\top}}`, vRowX + 110, vRowY - 36, 30, 'formula', {a: intro * 0.92 * dOut});
  if (dIn > 0.01) g.tex(`\\textcolor{${P.cyan}}{\\alpha^{\\top}}`, vRowX + 110, vRowY - 36, 30, 'formula', {a: intro * 0.92 * dIn});

  // Central 5x5 matrix: off-diagonals fade cleanly to near-zero while diagonal eigenvalues ignite in gold!
  drawMatrixGrid(
    g,
    matX,
    matY,
    5,
    5,
    cell,
    cell,
    (r, c) => {
      const isDiag = r === c;
      if (isDiag) {
        return {
          fill: P.gold,
          a: mix(0.55, 0.38 + 0.62 * lam5[r], diagT),
          glow: 4 + 12 * diagT * lam5[r],
          border: P.white,
        };
      }
      const v = Math.abs(SYM6[r][c]);
      const offA = mix(0.24 + 0.44 * v, 0.035, diagT);
      return {
        fill: SYM6[r][c] >= 0 ? P.cyan : P.purple,
        a: offA,
      };
    },
    {gap, a: intro, bracketColor: diagT > 0.5 ? P.gold : P.cyan, main: true, hook: 16},
  );
  if (dOut > 0.01) g.tex(`\\textcolor{${P.cyan}}{\\Sigma}`, matX + matW * 0.5, matY - 34, 34, 'formula', {a: intro * 0.95 * dOut});
  if (dIn > 0.01) g.tex(`\\textcolor{${P.gold}}{\\Lambda}`, matX + matW * 0.5, matY - 34, 34, 'formula', {a: intro * 0.95 * dIn});

  // Right column vector alpha (or u)
  const vColX = matX + matW + 64;
  drawBracket(g, vColX - 8, matY - 6, matY + matW + 6, 'left', {color: P.cyan, a: intro * 0.9, st: 2.4, hook: 10});
  drawBracket(g, vColX + 52, matY - 6, matY + matW + 6, 'right', {
    color: P.cyan,
    a: intro * 0.9,
    st: 2.4,
    hook: 10,
  });
  for (let j = 0; j < 5; j++) {
    g.gradRect([vColX, matY + j * (cell + gap) + 4, 44, cell - 8], P.cyan, P.blue, {
      dir: 'x',
      line: P.lightCyan,
      a: intro * (0.28 + 0.72 * Math.sqrt(a5[j])),
      main: false,
    });
  }
  if (dOut > 0.01) g.tex(`\\textcolor{${P.gold}}{u}`, vColX + 22, matY - 34, 30, 'formula', {a: intro * 0.92 * dOut});
  if (dIn > 0.01) g.tex(`\\textcolor{${P.cyan}}{\\alpha}`, vColX + 22, matY - 34, 30, 'formula', {a: intro * 0.92 * dIn});

  // Weighted sum tiles below matrix (paired from diagonal entries)
  if (pairT > 0.01) {
    const stripY = 695;
    for (let j = 0; j < 5; j++) {
      const dx = matX + j * (cell + gap) + cell * 0.5;
      const dy = matY + j * (cell + gap) + cell * 0.5;
      const tx = 1005 + j * 182;
      g.bezier([dx, dy + 22], [dx, dy + 115], [tx, stripY - 95], [tx, stripY - 26], P.gold, {
        st: 2.0,
        a: intro * pairT * (0.35 + 0.55 * lam5[j]),
        t: pairT,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.gold}}{\\lambda_${j + 1}}\\textcolor{${P.cyan}}{\\alpha_${j + 1}^2}`, tx, stripY + 6, 30, 'formula', {
        a: intro * pairT,
      });
      if (j < 4) {
        g.tex('+', tx + 91, stripY + 6, 28, 'formula', {color: P.gloss, a: intro * pairT * 0.8});
      }
      // Mini bar showing product contribution
      drawEnergyBar(g, tx - 50, stripY + 40, 100, 12, lam5[j] * a5[j] * 1.5, P.gold, P.cyan, intro * pairT);
    }
  }
};

// ============================================================================
// Scene 45: s45_principal_eigenvector_maximizer (2232f, stable: [1048, 1897])
// ============================================================================
export const s45_principal_eigenvector_maximizer: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const lambdas = [4.2, 2.75, 1.75, 1.05, 0.55, 0.25];

  // Smooth probability mass distribution alpha_j^2 summing strictly to 1.0:
  // Start spread -> bias -> pour 100% into column 1 (920..1240)
  const w0 = [0.22, 0.24, 0.20, 0.16, 0.11, 0.07];
  const w1 = [0.46, 0.26, 0.14, 0.08, 0.04, 0.02];
  const wOpt = [1.0, 0.0, 0.0, 0.0, 0.0, 0.0];

  const tShift = onAt(b, 380, 320);
  const tPour = onAt(b, 920, 320); // pours smoothly across 920..1240

  const weights = lambdas.map((_, i) => {
    const mid = mix(w0[i], w1[i], tShift);
    return mix(mid, wOpt[i], tPour);
  });
  let objVal = 0;
  for (let i = 0; i < lambdas.length; i++) {
    objVal += lambdas[i] * weights[i];
  }

  // Top objective formula (writes 100..152, done long before 1048!)
  safeText(g, 'Principal Maximizer', 555, 48, 24, 'anchor', {color: P.gold, a: intro * 0.92});
  g.tex(`\\max_{\\sum \\alpha_j^2 = 1}\\;\\sum_{j=1}^{d}\\textcolor{${P.cyan}}{\\lambda_j}\\,\\textcolor{${P.gold}}{\\alpha_j^2} \\;=\\; \\textcolor{${P.gold}}{${objVal.toFixed(2)}}`, 555, 140, 36, 'formula', {
    a: intro,
    write: onAt(b, 95, 52),
  });

  // ---- LEFT STAGE (x = 120..1030, y = 210..790): Eigenvalue Pillars + Movable Gold Mass Bars ----
  const ax = createAxes2D({
    x0: 150,
    y0: 590,
    x1: 1010,
    y1: 230,
    xRange: [0, 6.5],
    yRange: [0, 4.8],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.9,
    yTicks: [1, 2, 3, 4],
    gridAlpha: 0.12,
    axisColor: P.gloss,
    main: true,
  });

  const barW = 86;
  for (let i = 0; i < lambdas.length; i++) {
    const cx = ax.px(i + 0.82);
    const bx = cx - barW * 0.5;
    const topY = ax.py(lambdas[i]);
    const h = ax.y0 - topY;
    const isTop = i === 0;
    const topGlow = isTop ? 4 + 14 * tPour : 0;

    // Cyan eigenvalue pillar (column 1 shifts smoothly toward gold/cyan crown when locked)
    g.gradRect([bx, topY, barW, h], isTop ? P.cyan : P.blue, isTop ? P.lightCyan : P.cyan, {
      dir: 'y',
      line: isTop ? P.white : P.lightCyan,
      st: isTop ? 2.2 : 1.4,
      a: intro * (isTop ? 0.95 : mix(0.75, 0.36, tPour)),
      glow: topGlow,
      main: true,
    });
    g.tex(`\\lambda_${i + 1}`, cx, topY - 24, 24, 'formula', {
      color: isTop ? P.gold : P.lightCyan,
      a: intro * (isTop ? 1 : mix(0.9, 0.5, tPour)),
    });

    // Gold probability mass bar alpha_j^2 directly underneath the x-axis (y = 635..770)
    const maxMassH = 128;
    const mh = maxMassH * weights[i];
    const mBaseY = 768;
    g.rect([bx + 8, mBaseY - maxMassH, barW - 16, maxMassH], P.axis, 1.2, intro * 0.3, false);
    if (mh > 1.5) {
      g.gradRect([bx + 8, mBaseY - mh, barW - 16, mh], P.gold, P.yellow, {
        dir: 'y',
        line: P.gold,
        st: 1.4,
        a: intro * 0.94,
        glow: isTop ? 10 * tPour : 4,
        main: true,
      });
    }
    g.tex(`\\alpha_${i + 1}^2`, cx, 804, 24, 'formula', {
      color: isTop ? P.gold : P.gloss,
      a: intro * (isTop ? 1 : mix(0.85, 0.45, tPour)),
    });
  }

  // Horizontal glowing objective value line sliding right up to lambda_1!
  const objY = ax.py(objVal);
  g.line([ax.x0, objY, ax.x1, objY], P.gold, 3.2, intro * 0.92, false, false, true, 10);
  drawGlowDot(g, ax.px(0.82), objY, 7.5, P.gold, {a: intro, glow: 14});
  if (tPour > 0.72) {
    const lockA = intro * ease((tPour - 0.72) / 0.28);
    g.tex(`\\textcolor{${P.gold}}{\\alpha_1^2 = 1}`, ax.px(2.4), objY - 26, 30, 'formula', {a: lockA});
  }

  // ---- RIGHT STAGE (x = 1135..1830): Geometric Tangent Pole + Lagrange Multiplier Verification ----
  const rx = 1485;
  const lagrA = intro * onAt(b, 1380, 44);
  safeText(g, 'Lagrange Condition', rx, 62, 24, 'anchor', {
    color: P.cyan,
    a: intro * (0.28 + 0.72 * onAt(b, 1400, 44)),
  });

  // Upper-right: Clean 3-line Lagrangian derivation (all writes finished cleanly BEFORE stableFrame 1897)
  if (lagrA > 0.01) {
    g.tex(`\\mathcal{L}(u,\\lambda) = \\textcolor{${P.gold}}{u^{\\top}}\\textcolor{${P.cyan}}{\\Sigma}\\textcolor{${P.gold}}{u} - \\lambda(\\textcolor{${P.gold}}{u^{\\top}u} - 1)`, rx, 148, 30, 'formula', {
      a: lagrA,
      write: onAt(b, 1525, 50),
    });
    const gradA = lagrA * onAt(b, 1640, 36);
    if (gradA > 0.01) {
      g.tex(`\\nabla_u \\mathcal{L} = 2\\textcolor{${P.cyan}}{\\Sigma}\\textcolor{${P.gold}}{u} - 2\\textcolor{${P.gold}}{\\lambda u} = 0`, rx, 228, 32, 'formula', {
        a: gradA,
        write: onAt(b, 1650, 48),
      });
    }
    const resA = lagrA * onAt(b, 1740, 36);
    if (resA > 0.01) {
      g.tex(`\\textcolor{${P.cyan}}{\\Sigma}\\,\\textcolor{${P.gold}}{u} = \\textcolor{${P.gold}}{\\lambda u} \\;\\implies\\; u^* = \\textcolor{${P.gold}}{u_1}`, rx, 312, 36, 'formula', {
        a: resA,
        write: onAt(b, 1750, 48),
        glow: 8,
      });
    }
  }

  // Lower-right: Geometric tangent view — unit circle tangent to maximal covariance contour at u_1
  const tx = 1485;
  const ty = 605;
  const tr = 152;
  const ang = 0.54;
  drawOriginCross(g, tx, ty, 265, 200, intro * 0.6, {main: true});

  // Unit circle ||u|| = 1
  drawEllipse(g, tx, ty, tr, tr, 0, {stroke: P.white, st: 2.4, a: intro * 0.72, glow: 4, dashed: true, main: true});
  // Covariance level set contours (outermost tangent at u_1!)
  drawEllipse(g, tx, ty, tr * 0.62, tr * 1.15, ang, {stroke: P.cyan, st: 1.8, a: intro * 0.35, glow: 0, main: false});
  drawEllipse(g, tx, ty, tr, tr * 1.56, ang, {
    stroke: P.cyan,
    fill: P.cyan,
    fillAlpha: 0.08,
    st: 3.0,
    a: intro * 0.88,
    glow: 8,
    main: true,
  });

  // Candidate vector rotating up to lock at u_1 as mass pours into column 1
  const curAng = mix(1.38, ang, tPour);
  const [vx, vy] = drawVec2D(g, tx, ty, curAng, tr, P.gold, {st: 4.2, a: intro, glow: 12, main: true});
  drawGlowDot(g, vx, vy, 7, P.gold, {a: intro, glow: 14});
  // Parallel gradient vector Sigma u_1 = lambda_1 u_1 extending outward at the tangent point
  const gradExt = onAt(b, 1740, 48);
  if (gradExt > 0.01) {
    const gx = vx + Math.cos(ang) * 76 * gradExt;
    const gy = vy - Math.sin(ang) * 76 * gradExt;
    g.line([vx, vy, gx, gy], P.green, 3.4, intro * gradExt, true, false, false, 10);
    g.tex(`\\textcolor{${P.green}}{\\Sigma u_1}`, gx + 34, gy - 12, 26, 'formula', {a: intro * gradExt});
  }
  g.tex(`\\textcolor{${P.gold}}{u_1}`, vx + 16, vy + 28, 30, 'formula', {a: intro});
};
