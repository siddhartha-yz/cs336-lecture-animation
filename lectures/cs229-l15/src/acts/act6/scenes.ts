// Stanford CS229 Spring 2026 Lecture 15 (Tengyu Ma) — Act 6 (s51..s60)
// True 3B1B v4 Gold Standard: 100% pure-English minimalist canvas, zero CJK,
// zero camera jitter, 3D cinema surfaces/towers, FlashAttention SRAM streaming,
// and Archival 300gsm Cotton-Paper Plate #3 (s58).
import {
  Clock,
  Stage,
  clamp,
  ease,
  mix,
  type Point,
} from '../../stage';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  onAt,
  offAt,
  safeText,
} from '../../kit';
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {PAPER_INK} from '../../paper-texture';
import {PALETTE as P} from '../../theme/palette';
import {measureTex} from '../../tex';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared geometric helpers (pure vector, zero raw hex, zero g.glass())
// ---------------------------------------------------------------------------

function drawPlusNode(
  g: Stage,
  x: number,
  y: number,
  r: number,
  color: string,
  a: number,
  glow = 8,
  main = true,
): void {
  if (a <= 0.004) return;
  g.dot(x, y, r, P.bg, a, false, 0);
  drawRing(g, x, y, r, color, {st: 2.8, a, glow, main});
  const arm = r * 0.46;
  g.line([x - arm, y, x + arm, y], color, 2.8, a, false, false, false, glow * 0.5);
  g.line([x, y - arm, x, y + arm], color, 2.8, a, false, false, false, glow * 0.5);
}

function drawLabeledBlock(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  title: string,
  fill1: string,
  fill2: string,
  line: string,
  a: number,
  {
    fontSize = 23,
    glow = 6,
    main = true,
    dir = 'x' as 'x' | 'y',
    textColor = P.white as string,
  } = {},
): void {
  if (a <= 0.004) return;
  g.gradRect([x, y, w, h], fill1, fill2, {dir, line, st: 2, a: a * 0.34, glow, main});
  g.rect([x, y, w, h], line, 2.1, a * 0.94, main, false, glow * 0.5);
  g.text(title, x + w * 0.5, y + h * 0.5, fontSize, 'anchor', {
    color: textColor,
    a,
    weight: 700,
  });
}

function drawRoundedBypass(
  g: Stage,
  xTrunk: number,
  xLoop: number,
  yStart: number,
  yEnd: number,
  rNode: number,
  color: string,
  a: number,
  t: number,
  glow = 8,
  main = true,
): void {
  const u = clamp(t);
  if (a <= 0.004 || u <= 0.004) return;
  const dir = xLoop < xTrunk ? -1 : 1;
  const xEnd = xTrunk + dir * (rNode + 4);
  const rad = 22;
  const xCorner = xLoop - dir * rad;
  const ySign = yEnd < yStart ? -1 : 1;

  // Segment 1: trunk -> loop bottom corner
  const s1 = clamp(u / 0.28);
  if (s1 > 0.004) {
    g.line(
      [xTrunk, yStart, mix(xTrunk, xCorner, s1), yStart],
      color,
      3.0,
      a,
      false,
      main,
      false,
      glow,
    );
  }
  // Corner 1 + vertical rail
  const s2 = clamp((u - 0.24) / 0.48);
  if (s2 > 0.004) {
    const c1 = clamp(s2 / 0.14);
    g.bezier(
      [xCorner, yStart],
      [xLoop, yStart],
      [xLoop, yStart],
      [xLoop, yStart + ySign * rad],
      color,
      {st: 3.0, a, t: c1, glow, main},
    );
    const vProg = clamp((s2 - 0.1) / 0.9);
    if (vProg > 0.004) {
      const yA = yStart + ySign * rad;
      const yB = yEnd - ySign * rad;
      g.line([xLoop, yA, xLoop, mix(yA, yB, vProg)], color, 3.0, a, false, main, false, glow);
    }
  }
  // Corner 2 + horizontal arrow into add node
  const s3 = clamp((u - 0.70) / 0.30);
  if (s3 > 0.004) {
    const c2 = clamp(s3 / 0.26);
    g.bezier(
      [xLoop, yEnd - ySign * rad],
      [xLoop, yEnd],
      [xLoop, yEnd],
      [xCorner, yEnd],
      color,
      {st: 3.0, a, t: c2, glow, main},
    );
    const hProg = clamp((s3 - 0.2) / 0.8);
    if (hProg > 0.004) {
      g.line(
        [xCorner, yEnd, mix(xCorner, xEnd, hProg), yEnd],
        color,
        3.0,
        a,
        hProg > 0.85,
        main,
        false,
        glow,
      );
    }
  }
}

function drawPulseAlongVertical(
  g: Stage,
  x: number,
  y0: number,
  y1: number,
  phase: number,
  color: string,
  a: number,
): void {
  if (a <= 0.004) return;
  const u = ((phase % 1) + 1) % 1;
  const edgeA = ease(Math.min(u, 1 - u) / 0.14);
  const py = mix(y0, y1, u);
  drawGlowDot(g, x, py, 6.5, color, {a: a * edgeA, glow: 14});
}

function drawMiniCausalMatrix(
  g: Stage,
  x: number,
  y: number,
  size: number,
  a: number,
  color = P.cyan,
): void {
  if (a <= 0.004) return;
  const n = 5;
  const cell = size / n;
  const gap = 2.5;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const cx = x + c * cell;
      const cy = y + r * cell;
      if (c <= r) {
        const w = 0.28 + 0.58 * (1 - (r - c) / n);
        g.data([cx, cy, cell - gap, cell - gap], c === r ? P.gold : color, a * w, 0);
      } else {
        g.rect([cx, cy, cell - gap, cell - gap], P.axis, 0.8, a * 0.24, false);
      }
    }
  }
}

// ===========================================================================
// s51: Residual Skip Connections & RMSNorm Block
// frames: 2767, stableFrames: [1276, 2352]
// ===========================================================================
function paintS51(g: Stage, b: Clock): void {
  const env = b.intro(0.45) * b.exit(0.32);
  if (env <= 0.002) return;

  const tStack = onAt(b, 48, 48);
  const tUnstable = onAt(b, 792, 60);
  const tStabilize = onAt(b, 1566, 90);
  const tRes = onAt(b, 2070, 72);
  const tNorm = onAt(b, 2430, 66);
  const tSettled = clamp(0.45 * tRes + 0.55 * tNorm);

  // Left: Transformer Block Architecture (x = 220..880, y = 115..835)
  const cx = 590;
  const xLoop = 265;

  // Vertical backbone segments
  const trunkA = env * tStack;
  g.line([cx, 788, cx, 738], P.gloss, 2.4, trunkA, true, true);
  g.line([cx, 666, cx, 646], P.gloss, 2.4, trunkA, false, false);
  g.line([cx, 548, cx, 520], P.gloss, 2.4, trunkA, true, false);
  g.line([cx, 470, cx, 426], P.gloss, 2.4, trunkA, true, false);
  g.line([cx, 354, cx, 334], P.gloss, 2.4, trunkA, false, false);
  g.line([cx, 238, cx, 212], P.gloss, 2.4, trunkA, true, false);
  g.line([cx, 162, cx, 128], P.gloss, 2.4, trunkA, true, true);

  // Input and output mathematical states
  g.tex(`h^{\\ell}`, cx, 822, 32, 'formula', {color: P.white, a: trunkA});
  g.tex(`h^{\\ell+1}`, cx, 98, 32, 'formula', {color: P.green, a: trunkA});

  // Sublayer 1: Multi-Head Attention
  drawLabeledBlock(
    g,
    cx - 185,
    548,
    370,
    94,
    'Multi-Head Attention',
    P.blue,
    P.cyan,
    P.cyan,
    trunkA,
    {fontSize: 24, glow: 8},
  );

  // Sublayer 2: MLP
  drawLabeledBlock(
    g,
    cx - 185,
    238,
    370,
    92,
    'MLP',
    P.purple,
    P.magenta,
    P.purple,
    trunkA,
    {fontSize: 25, glow: 8},
  );

  // Residual Skip Highways (cyan)
  if (tRes > 0.004) {
    const ra = env * tRes;
    g.dot(cx, 766, 5.5, P.cyan, ra, false, 8);
    drawRoundedBypass(g, cx, xLoop, 766, 495, 22, P.cyan, ra, tRes, 10, true);
    drawPlusNode(g, cx, 495, 22, P.cyan, ra, 10, true);

    g.dot(cx, 452, 5.5, P.cyan, ra, false, 8);
    drawRoundedBypass(g, cx, xLoop, 452, 188, 22, P.cyan, ra, tRes, 10, true);
    drawPlusNode(g, cx, 188, 22, P.cyan, ra, 10, true);

    // Forward & backward luminous flow dots along residual bypass
    const flowPhase = (b.frame - 2070) / 96;
    drawPulseAlongVertical(g, xLoop, 742, 518, flowPhase, P.lightCyan, ra);
    drawPulseAlongVertical(g, xLoop, 430, 210, flowPhase + 0.35, P.lightCyan, ra);

    safeText(g, 'Residual Highway', xLoop, 822, 22, 'anchor', {
      color: P.cyan,
      a: ra,
      weight: 700,
    });
  } else {
    // Smooth placeholder link before residual reveal (no sudden jump)
    g.line([cx, 520, cx, 470], P.gloss, 2.2, trunkA * (1 - tRes), false, false);
    g.line([cx, 212, cx, 162], P.gloss, 2.2, trunkA * (1 - tRes), false, false);
  }

  // RMSNorm gates (gold)
  if (tNorm > 0.004) {
    const na = env * tNorm;
    drawLabeledBlock(
      g,
      cx - 140,
      674,
      280,
      46,
      'RMSNorm',
      P.gold,
      P.orange,
      P.gold,
      na,
      {fontSize: 22, glow: 10, textColor: P.gold},
    );
    drawLabeledBlock(
      g,
      cx - 140,
      362,
      280,
      46,
      'RMSNorm',
      P.gold,
      P.orange,
      P.gold,
      na,
      {fontSize: 22, glow: 10, textColor: P.gold},
    );
  }

  // Right: 16-Layer Signal & Gradient Amplitude Monitor (x = 995..1745, y = 175..760)
  const ax = createAxes2D({
    x0: 1015,
    x1: 1735,
    y0: 748,
    y1: 210,
    xRange: [0, 17],
    yRange: [0, 2.6],
  });
  drawAxes2D(g, ax, {
    a: env * tStack,
    xTicks: [4, 8, 12, 16],
    yTicks: [0.5, 1.0, 1.5, 2.0, 2.5],
    xFmt: v => `L${v}`,
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.14,
  });

  // Unit stability reference line y = 1.0
  const yUnit = ax.py(1.0);
  g.line([ax.x0, yUnit, ax.x1, yUnit], P.green, 2.0, env * tStack * 0.72, false, false, true, 6);
  safeText(g, 'Unit Scale', ax.x1 - 6, yUnit - 18, 20, 'gloss', {
    color: P.green,
    a: env * tStack * 0.85,
    align: 'right',
  });
  safeText(g, 'Activation Magnitude', ax.x0, 152, 24, 'anchor', {
    color: P.white,
    a: env * tStack,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Layer Depth', (ax.x0 + ax.x1) * 0.5, 818, 21, 'gloss', {
    color: P.gloss,
    a: env * tStack * 0.9,
  });

  // 16 living amplitude bars: unstable explosion/vanishing -> smooth green convergence
  const phaseT = b.frame / 42;
  const chaosLevel = tUnstable * (1 - 0.35 * tStabilize) * (1 - tSettled);
  const [coralA, greenA] = crossfade(tSettled);
  const barW = 28;
  for (let i = 1; i <= 16; i++) {
    const sx = ax.px(i) - barW * 0.5;
    const rawSpike =
      i % 2 === 0
        ? 1.0 + 1.32 * Math.pow(i / 16, 1.25) * (0.72 + 0.28 * Math.sin(phaseT + i * 0.7))
        : Math.max(0.12, 1.0 - 0.82 * Math.pow(i / 16, 1.05) * (0.76 + 0.24 * Math.cos(phaseT * 0.9 + i)));
    const calmVal = 1.0 + 0.04 * Math.sin(phaseT * 0.45 + i * 0.5) * (1 - 0.5 * tNorm);
    const val = mix(calmVal, rawSpike, chaosLevel);
    const sy = ax.py(Math.max(0.06, Math.min(2.55, val)));
    const h = Math.max(4, ax.y0 - sy);

    if (coralA > 0.01) {
      const cCol = val > 1.35 ? P.coral : val < 0.65 ? P.orange : P.cyan;
      g.data([sx, sy, barW, h], cCol, env * tStack * coralA * 0.88, val > 1.8 ? 8 : 0);
    }
    if (greenA > 0.01) {
      g.data([sx, sy, barW, h], P.green, env * tStack * greenA * 0.9, 6);
    }
  }

  // Dynamic status cue above chart (smooth crossfade, zero hard cut)
  const [badA, goodA] = crossfade(tSettled);
  if (tUnstable > 0.01 && badA > 0.01) {
    safeText(g, 'Unstable Flow', ax.x1, 152, 21, 'gloss', {
      color: P.coral,
      a: env * tUnstable * badA,
      align: 'right',
      weight: 700,
    });
  }
  if (goodA > 0.01) {
    safeText(g, 'Stable Gradient Flow', ax.x1, 152, 21, 'gloss', {
      color: P.green,
      a: env * goodA,
      align: 'right',
      weight: 700,
    });
  }
}

// ===========================================================================
// s52: PreNorm vs PostNorm (Figure 17.3, Eqs. 17.28-17.31)
// frames: 2815, stableFrames: [1318, 2393]
// ===========================================================================
function paintS52(g: Stage, b: Clock): void {
  const env = b.intro(0.45) * b.exit(0.32);
  if (env <= 0.002) return;

  const tSplit = onAt(b, 36, 48);
  const tPost = onAt(b, 520, 54);
  const wPost1 = onAt(b, 984, 48); // finishes 1032 << 1318
  const wPost2 = onAt(b, 1252, 48); // finishes 1300 < 1318
  const tPre = onAt(b, 1626, 54);
  const tClean = onAt(b, 2010, 54);
  const wPre1 = onAt(b, 2118, 48); // finishes 2166 << 2393
  const wPre2 = onAt(b, 2400, 48); // starts after 2393 (write=0 on 2393!)
  const tWinner = onAt(b, 2550, 54);

  // Subtle center divider
  g.line([960, 110, 960, 845], P.axis, 1.4, env * tSplit * 0.55, false, false, true);

  // Panel brightness weighting: PostNorm highlighted first, then PreNorm takes crown
  const leftDim = mix(1.0, 0.52, tWinner);
  const leftA = env * mix(0.38, 1.0, tPost) * leftDim;
  const rightA = env * mix(0.28, 1.0, tPre);

  // ---------------- LEFT: PostNorm (Eqs. 17.30 - 17.31) ----------------
  const lx = 540;
  const lxLoop = 260;

  safeText(g, 'PostNorm', 490, 96, 30, 'anchor', {
    color: P.orange,
    a: leftA,
    weight: 700,
  });
  safeText(g, 'Eqs. 17.30 – 17.31', 490, 132, 20, 'source', {
    color: P.gloss,
    a: leftA * 0.85,
  });

  // Input / Output
  g.tex(`h_t^{\\ell}`, lx, 672, 26, 'formula', {color: P.white, a: leftA});
  g.tex(`h_t^{\\ell+1}`, lx, 168, 26, 'formula', {color: P.white, a: leftA});

  // Trunk segments (norm sits ON the main trunk after +)
  g.line([lx, 646, lx, 616], P.gloss, 2.2, leftA, true, true);
  drawLabeledBlock(g, lx - 138, 548, 276, 66, 'Multi-Head Attention', P.blue, P.cyan, P.cyan, leftA, {
    fontSize: 21,
    glow: 5,
  });
  g.line([lx, 548, lx, 526], P.gloss, 2.2, leftA, true, false);
  drawPlusNode(g, lx, 504, 20, P.orange, leftA, 6, true);
  drawRoundedBypass(g, lx, lxLoop, 636, 504, 20, P.orange, leftA * 0.9, tSplit, 5, true);

  // PostNorm LayerNorm #1 on main trunk
  g.line([lx, 484, lx, 466], P.orange, 2.4, leftA, false, false);
  drawLabeledBlock(g, lx - 108, 424, 216, 40, 'LayerNorm', P.coral, P.orange, P.coral, leftA, {
    fontSize: 20,
    glow: 8,
    textColor: P.coral,
  });
  g.line([lx, 424, lx, 392], P.gloss, 2.2, leftA, true, false);

  // MLP sublayer
  drawLabeledBlock(g, lx - 138, 326, 276, 64, 'MLP', P.purple, P.magenta, P.purple, leftA, {
    fontSize: 22,
    glow: 5,
  });
  g.line([lx, 326, lx, 304], P.gloss, 2.2, leftA, true, false);
  drawPlusNode(g, lx, 282, 20, P.orange, leftA, 6, true);
  drawRoundedBypass(g, lx, lxLoop, 406, 282, 20, P.orange, leftA * 0.9, tSplit, 5, true);

  // PostNorm LayerNorm #2 on main trunk
  g.line([lx, 262, lx, 244], P.orange, 2.4, leftA, false, false);
  drawLabeledBlock(g, lx - 108, 202, 216, 40, 'LayerNorm', P.coral, P.orange, P.coral, leftA, {
    fontSize: 20,
    glow: 8,
    textColor: P.coral,
  });
  g.line([lx, 202, lx, 186], P.gloss, 2.2, leftA, true, true);

  // PostNorm equations
  if (wPost1 > 0.004) {
    g.tex(`r_t = \\textcolor{${P.coral}}{\\mathrm{LayerNorm}}\\bigl(h_t^{\\ell} + [\\mathrm{att}(h^{\\ell})]_t\\bigr)`, 490, 746, 25, 'formula', {
      color: P.white,
      a: leftA,
      write: wPost1,
    });
  }
  if (wPost2 > 0.004) {
    g.tex(`h_t^{\\ell+1} = \\textcolor{${P.coral}}{\\mathrm{LayerNorm}}\\bigl(r_t + \\mathrm{MLP}(r_t)\\bigr)`, 490, 814, 25, 'formula', {
      color: P.white,
      a: leftA,
      write: wPost2,
    });
  }

  // ---------------- RIGHT: PreNorm + RMSNorm (Eqs. 17.28 - 17.29) ----------------
  const rxTrunk = 1212; // Unobstructed vertical green residual highway with generous left margin!
  const rxBranch = 1510;

  // Winner golden highlight frame
  if (tWinner > 0.004) {
    g.rect([1012, 62, 822, 792], P.gold, 2.4, env * tWinner * 0.85, false, false, 14);
  }

  safeText(g, 'PreNorm + RMSNorm', 1425, 96, 30, 'anchor', {
    color: P.gold,
    a: rightA,
    weight: 700,
  });
  safeText(g, 'Eqs. 17.28 – 17.29', 1425, 132, 20, 'source', {
    color: P.gloss,
    a: rightA * 0.85,
  });

  // Input / Output on clean trunk
  g.tex(`h_t^{\\ell}`, rxTrunk, 672, 26, 'formula', {color: P.green, a: rightA});
  g.tex(`h_t^{\\ell+1}`, rxTrunk, 168, 26, 'formula', {color: P.green, a: rightA});

  // Unobstructed vertical residual highway!
  const highwayGlow = mix(6, 16, tClean);
  g.line([rxTrunk, 646, rxTrunk, 186], P.green, 4.2, rightA, true, true, false, highwayGlow);

  // Luminous pulses gliding smoothly up the unobstructed highway
  if (tClean > 0.01) {
    const p1 = (b.frame - 2010) / 88;
    drawPulseAlongVertical(g, rxTrunk, 640, 198, p1, P.green, rightA * tClean);
    drawPulseAlongVertical(g, rxTrunk, 640, 198, p1 + 0.5, P.gold, rightA * tClean * 0.85);
    safeText(g, 'Clean Highway', rxTrunk - 14, 418, 20, 'gloss', {
      color: P.green,
      a: rightA * tClean,
      align: 'right',
      weight: 700,
    });
  }

  // Branch 1 (Attention): splits from trunk at y = 626 -> RMSNorm -> Attention -> + at y = 456
  g.dot(rxTrunk, 626, 5.5, P.green, rightA, false, 8);
  g.path(
    [
      [rxTrunk, 626],
      [rxBranch, 626],
      [rxBranch, 608],
    ],
    P.gold,
    2.4,
    rightA,
    true,
  );
  drawLabeledBlock(g, rxBranch - 115, 566, 230, 40, 'RMSNorm', P.gold, P.orange, P.gold, rightA, {
    fontSize: 20,
    glow: 8,
    textColor: P.gold,
  });
  g.line([rxBranch, 566, rxBranch, 548], P.gold, 2.2, rightA, false, false);
  drawLabeledBlock(
    g,
    rxBranch - 142,
    482,
    284,
    64,
    'Multi-Head Attention',
    P.blue,
    P.cyan,
    P.cyan,
    rightA,
    {fontSize: 21, glow: 6},
  );
  g.path(
    [
      [rxBranch, 482],
      [rxBranch, 456],
      [rxTrunk + 24, 456],
    ],
    P.cyan,
    2.4,
    rightA,
    true,
  );
  g.line([rxTrunk + 38, 456, rxTrunk + 22, 456], P.cyan, 2.4, rightA, true, false);
  drawPlusNode(g, rxTrunk, 456, 20, P.green, rightA, 10, true);

  // Branch 2 (MLP): splits from trunk at y = 398 -> RMSNorm -> MLP -> + at y = 228
  g.dot(rxTrunk, 398, 5.5, P.green, rightA, false, 8);
  g.path(
    [
      [rxTrunk, 398],
      [rxBranch, 398],
      [rxBranch, 380],
    ],
    P.gold,
    2.4,
    rightA,
    true,
  );
  drawLabeledBlock(g, rxBranch - 115, 338, 230, 40, 'RMSNorm', P.gold, P.orange, P.gold, rightA, {
    fontSize: 20,
    glow: 8,
    textColor: P.gold,
  });
  g.line([rxBranch, 338, rxBranch, 320], P.gold, 2.2, rightA, false, false);
  drawLabeledBlock(g, rxBranch - 142, 254, 284, 64, 'MLP', P.purple, P.magenta, P.purple, rightA, {
    fontSize: 22,
    glow: 6,
  });
  g.path(
    [
      [rxBranch, 254],
      [rxBranch, 228],
      [rxTrunk + 24, 228],
    ],
    P.purple,
    2.4,
    rightA,
    true,
  );
  g.line([rxTrunk + 38, 228, rxTrunk + 22, 228], P.purple, 2.4, rightA, true, false);
  drawPlusNode(g, rxTrunk, 228, 20, P.green, rightA, 10, true);

  // PreNorm equations
  if (wPre1 > 0.004) {
    g.tex(`r_t = \\textcolor{${P.green}}{h_t^{\\ell}} + \\bigl[\\mathrm{att}(\\textcolor{${P.gold}}{\\mathrm{RMSNorm}}(h^{\\ell}))\\bigr]_t`, 1425, 746, 25, 'formula', {
      color: P.white,
      a: rightA,
      write: wPre1,
    });
  }
  if (wPre2 > 0.004) {
    g.tex(`h_t^{\\ell+1} = \\textcolor{${P.green}}{r_t} + \\mathrm{MLP}(\\textcolor{${P.gold}}{\\mathrm{RMSNorm}}(r_t))`, 1425, 814, 25, 'formula', {
      color: P.white,
      a: rightA,
      write: wPre2,
    });
  }
}

// ===========================================================================
// s53: Full End-to-End Autoregressive Transformer Pipeline (3D Stacked Tower)
// frames: 3128, stableFrames: [1456, 2659]
// ===========================================================================
function paintS53(g: Stage, b: Clock): void {
  const env = b.intro(0.45) * b.exit(0.32);
  if (env <= 0.002) return;

  const tStage = onAt(b, 36, 48);
  const tBpe = onAt(b, 426, 48);
  const tEmb = onAt(b, 1002, 48);
  const tTower = onAt(b, 1416, 60);
  const tAttnCut = onAt(b, 1830, 54);
  const tMlpCut = onAt(b, 2172, 54);
  const tHead = onAt(b, 2538, 54);
  const tPorts = onAt(b, 2856, 54);

  // Panoramic baseline center y = 470
  const yMid = 470;

  // 1) Left: Raw String -> BPE -> Discrete Token IDs (x = 115..355)
  const bpeA = env * mix(0.38, 1.0, tBpe);
  safeText(g, '"The cat sat"', 215, 250, 22, 'sample', {
    color: P.lightCyan,
    a: bpeA,
    font: 'mono',
  });
  g.line([215, 276, 215, 326], P.cyan, 2.2, bpeA, true, false);
  drawLabeledBlock(g, 130, 330, 170, 68, 'BPE', P.blue, P.cyan, P.cyan, bpeA, {
    fontSize: 26,
    glow: 8,
  });
  g.line([215, 398, 215, 452], P.cyan, 2.2, bpeA, true, false);

  // Token ID chips: x_0, x_1, ..., x_T
  const tokLabels = [{latex: 'x_0'}, {latex: 'x_1'}, {latex: '\\dots'}, {latex: 'x_T'}];
  for (let i = 0; i < tokLabels.length; i++) {
    const ty = 466 + i * 54;
    const chipA = bpeA * onAt(b, 672 + i * 55, 32);
    const visA = Math.max(bpeA * 0.35, chipA);
    g.rect([150, ty, 130, 42], i === 0 ? P.gold : P.cyan, 1.8, visA, true, false, i === 0 ? 6 : 0);
    g.tex(tokLabels[i].latex, 215, ty + 21, 23, 'formula', {
      color: i === 0 ? P.gold : P.white,
      a: visA,
    });
  }

  // Connector BPE -> Embedding E
  g.line([300, yMid, 378, yMid], P.cyan, 2.6, env * mix(0.35, 1, tEmb), true, false);

  // 2) Embedding Matrix E (x = 384..582)
  const embA = env * mix(0.35, 1.0, tEmb);
  g.rect([386, 260, 186, 420], P.gold, 2.0, embA * 0.9, true, false, 6);
  // Rows inside embedding matrix with highlighted lookup rows
  const rowCount = 10;
  const rowH = 34;
  for (let r = 0; r < rowCount; r++) {
    const ry = 290 + r * 36;
    const isHit = r === 1 || r === 4 || r === 7;
    const rowGlow = isHit ? 8 : 0;
    const col = isHit ? P.gold : P.blue;
    const ra = embA * (isHit ? 0.78 : 0.22);
    g.data([402, ry, 154, rowH - 8], col, ra, rowGlow);
  }
  g.tex(`E \\in \\mathbb{R}^{V \\times d}`, 479, 224, 24, 'formula', {
    color: P.gold,
    a: embA,
  });
  safeText(g, 'Embedding', 479, 718, 22, 'anchor', {
    color: P.gold,
    a: embA,
    weight: 700,
  });

  // Connector E -> 3D Transformer Tower
  g.line([574, yMid, 650, yMid], P.gold, 2.6, env * mix(0.35, 1, tTower), true, false);

  // 3) Centerpiece: 3D Stacked PreNorm Transformer Tower (x = 640..1310, y = 135..670)
  const towerA = env * mix(0.45, 1.0, tTower);
  const cam = makeCam3D({
    yaw: -0.58,
    pitch: 0.36,
    dist: 6.4,
    cx: 960,
    cy: 404,
    scale: 770,
    target: [0, 0, 0.2],
  });

  const numLayers = 6;
  const layerColors = [P.blue, P.cyan, P.blue, P.cyan, P.purple, P.green];
  const zMin = -1.05;
  const zMax = 1.45;

  // Painter-sorted 3D PreNorm slabs
  const surfaces = [];
  for (let l = 0; l < numLayers; l++) {
    const z = mix(zMin, zMax, l / (numLayers - 1));
    const isActive = l === 3;
    surfaces.push({
      fn: (u: number, v: number): Vec3 => [u, v, z],
      uRange: [-1.18, 1.18] as const,
      vRange: [-0.82, 0.82] as const,
      opts: {
        nu: 4,
        nv: 4,
        color: isActive ? P.cyan : layerColors[l],
        color2: isActive ? P.gold : P.blue,
        wireColor: isActive ? P.gold : P.lightCyan,
        wireSt: isActive ? 1.3 : 0.8,
        a: towerA * (isActive ? 0.62 : 0.34),
        main: true,
      },
    });
  }
  drawSurfaces3D(g, cam, surfaces);

  // Vertical 3D Emerald Residual Highway rails piercing all L slabs
  const railOffsets: [number, number][] = [
    [-1.24, -0.84],
    [1.24, 0.84],
  ];
  for (const [rx, ry] of railOffsets) {
    drawCurve3D(
      g,
      cam,
      [
        [rx, ry, zMin - 0.15],
        [rx, ry, zMax + 0.25],
      ],
      P.green,
      {st: 3.6, a: towerA * 0.92, glow: 10, main: true},
    );
  }

  // Luminous data pulse climbing the 3D tower continuously
  const climbU = ((b.frame / 140) % 1 + 1) % 1;
  const pulseZ = mix(zMin - 0.1, zMax + 0.18, climbU);
  const pProj = cam.project([0, 0, pulseZ]);
  if (pProj.visible) {
    drawGlowDot(g, pProj.x, pProj.y, 9, P.gold, {a: towerA * 0.92, glow: 16});
  }

  safeText(g, 'L PreNorm Blocks', 960, 128, 26, 'anchor', {
    color: P.cyan,
    a: towerA,
    weight: 700,
  });

  // Mini glowing exploded callouts cleanly beneath the 3D tower
  if (tAttnCut > 0.004) {
    const aa = env * tAttnCut;
    g.rect([685, 694, 224, 134], P.cyan, 1.8, aa * 0.88, false, false, 6);
    drawMiniCausalMatrix(g, 704, 716, 90, aa, P.cyan);
    safeText(g, 'Causal', 852, 744, 20, 'anchor', {color: P.cyan, a: aa, weight: 700});
    safeText(g, 'Attention', 852, 772, 20, 'gloss', {color: P.white, a: aa});
  }
  if (tMlpCut > 0.004) {
    const ma = env * tMlpCut;
    g.rect([996, 694, 232, 134], P.purple, 1.8, ma * 0.88, false, false, 6);
    // Mini SwiGLU expansion bars
    const hs = [40, 68, 88, 64, 38];
    for (let k = 0; k < hs.length; k++) {
      g.data([1018 + k * 20, 808 - hs[k], 13, hs[k]], k === 2 ? P.gold : P.purple, ma * 0.85, 0);
    }
    safeText(g, 'SwiGLU', 1170, 744, 20, 'anchor', {color: P.purple, a: ma, weight: 700});
    safeText(g, 'MLP', 1170, 772, 20, 'gloss', {color: P.gold, a: ma});
  }

  // Connector Tower -> Linear LM Head
  g.line([1245, yMid, 1340, yMid], P.green, 2.6, env * mix(0.35, 1, tHead), true, false);

  // 4) Right: Linear LM Head -> V-dim Logits u_t -> Dual Exit Ports (x = 1345..1825)
  const headA = env * mix(0.35, 1.0, tHead);
  drawLabeledBlock(g, 1346, 396, 152, 148, 'LM Head', P.gold, P.orange, P.gold, headA, {
    fontSize: 22,
    glow: 8,
    dir: 'y',
  });
  g.line([1498, yMid, 1554, yMid], P.gold, 2.4, headA, true, false);

  // Logit bars u_t
  const logitVals = [0.22, 0.48, 0.88, 0.34, 0.62, 0.18, 0.42];
  for (let i = 0; i < logitVals.length; i++) {
    const ly = 340 + i * 38;
    const lw = 18 + logitVals[i] * 78;
    const isPeak = i === 2;
    g.data([1560, ly, lw, 24], isPeak ? P.gold : P.cyan, headA * (isPeak ? 0.96 : 0.62), isPeak ? 8 : 0);
  }
  g.tex(`u_t \\in \\mathbb{R}^V`, 1595, 294, 24, 'formula', {color: P.gold, a: headA});

  // Dual exit ports (Cross-Entropy / Sampling)
  if (tPorts > 0.004) {
    const pa = env * tPorts;
    g.bezier([1642, 356], [1668, 280], [1666, 212], [1690, 200], P.coral, {
      st: 2.6,
      a: pa,
      t: tPorts,
      arrow: true,
      glow: 6,
    });
    drawLabeledBlock(g, 1692, 166, 166, 68, 'Cross-Entropy', P.coral, P.orange, P.coral, pa, {
      fontSize: 20,
      glow: 6,
    });

    g.bezier([1636, 594], [1666, 675], [1666, 730], [1690, 740], P.green, {
      st: 2.6,
      a: pa,
      t: tPorts,
      arrow: true,
      glow: 6,
    });
    drawLabeledBlock(g, 1692, 706, 166, 68, 'Sampling', P.green, P.cyan, P.green, pa, {
      fontSize: 22,
      glow: 6,
    });
  }

  // End-to-end luminous signal pulse gliding left-to-right across the entire pipeline
  const sweepU = ((b.frame / 210) % 1 + 1) % 1;
  const px = mix(140, 1740, sweepU);
  const pulseA = env * tStage * ease(Math.min(sweepU, 1 - sweepU) / 0.08);
  drawGlowDot(g, px, yMid, 7, P.white, {a: pulseA * 0.72, glow: 14});
}

// ===========================================================================
// s54: Quadratic Compute Scaling O(T^2 d_h n_h) — cinema3d 3D Surface
// frames: 2435, stableFrames: [1138, 2070]
// ===========================================================================
function paintS54(g: Stage, b: Clock): void {
  const env = b.intro(0.45) * b.exit(0.32);
  if (env <= 0.002) return;

  const tGrid = onAt(b, 30, 48);
  const tLin = onAt(b, 438, 60);
  const tQuad = onAt(b, 642, 72);
  const wPerHead = onAt(b, 1212, 48); // starts after 1138, finishes 1260 << 2070
  const wFull = onAt(b, 1410, 48); // finishes 1458 << 2070
  const wOutProj = onAt(b, 1668, 48); // finishes 1716 << 2070
  const tMillion = onAt(b, 1950, 72);
  const wTrillion = onAt(b, 2082, 48); // starts after 2070!
  const tCompact = onAt(b, 2202, 90);

  // Smooth deterministic 3D orbit (monotonic ease, ZERO sinusoidal oscillation!)
  const orbitU = ease(clamp((b.frame - 120) / 1700));
  const yaw = mix(-0.74, -0.52, orbitU);
  const cam = makeCam3D({
    yaw,
    pitch: 0.39,
    dist: 5.5,
    cx: 660,
    cy: 535,
    scale: 910,
    target: [0, 0, 0.65],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.4, 1.4],
    yRange: [-1.1, 1.1],
    z: 0,
    stepX: 0.56,
    stepY: 0.55,
    color: P.blue,
    borderColor: P.cyan,
    a: env * tGrid * 0.34,
    borderAlpha: env * tGrid * 0.78,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [-1.4, 1.4],
    yRange: [-1.1, 1.1],
    zRange: [0, 2.35],
    origin: [-1.4, -1.1, 0],
    ticks: 4,
    color: P.gloss,
    a: env * tGrid * 0.9,
    main: true,
  });

  // Painter-sorted 3D linear plane O(T) vs quadratic wall O(T^2)
  const surfaces = [];
  if (tLin > 0.004) {
    surfaces.push({
      fn: (u: number, _v: number): number => {
        const x = (u + 1.4) / 2.8; // 0..1
        return 0.05 + 0.44 * x * tLin;
      },
      uRange: [-1.4, 1.4] as const,
      vRange: [-1.05, 1.05] as const,
      opts: {
        nu: 14,
        nv: 10,
        color: P.green,
        wireColor: P.lightCyan,
        wireSt: 0.65,
        a: env * tLin * 0.56,
        yMaxScreen: 840,
        main: true,
      },
    });
  }
  if (tQuad > 0.004) {
    surfaces.push({
      fn: (u: number, v: number): number => {
        const x = (u + 1.4) / 2.8; // context length T normalized 0..1
        const headScale = 0.82 + 0.18 * ((v + 1.05) / 2.1);
        return (0.14 + 0.46 * x + 1.92 * x * x * headScale) * tQuad;
      },
      uRange: [-1.4, 1.4] as const,
      vRange: [-1.05, 1.05] as const,
      opts: {
        nu: 18,
        nv: 12,
        color: P.coral,
        color2: P.orange,
        wireColor: P.gold,
        wireSt: 0.7,
        a: env * tQuad * 0.76,
        yMaxScreen: 840,
        main: true,
      },
    });
  }
  if (surfaces.length > 0) {
    drawSurfaces3D(g, cam, surfaces);
  }

  // Highlighted quadratic ridge curve & moving 1K -> 10K -> 100K -> 1M probe
  if (tQuad > 0.2) {
    const ridgePts: Vec3[] = [];
    for (let i = 0; i <= 24; i++) {
      const x = i / 24;
      const u = mix(-1.4, 1.4, x);
      ridgePts.push([u, 0, (0.14 + 0.46 * x + 1.92 * x * x * 0.91) * tQuad]);
    }
    drawCurve3D(g, cam, ridgePts, P.gold, {st: 3.4, a: env * tQuad, glow: 10});

    // Sweep probe from T=1K (x=0.18) up to T=1M (x=0.98)
    const sweepT = mix(0.22, 0.98, ease(clamp((b.frame - 1050) / 960)));
    const uP = mix(-1.4, 1.4, sweepT);
    const zP = (0.14 + 0.46 * sweepT + 1.92 * sweepT * sweepT * 0.91) * tQuad;
    const pr = cam.project([uP, 0, zP]);
    if (pr.visible && pr.y < 840) {
      drawGlowDot(g, pr.x, pr.y, 10, P.gold, {a: env * tQuad, glow: 18});
    }
  }

  // Axis labels on 3D plot (clean separation between 1M tick and T axis label)
  const pXEnd = cam.project([1.72, -1.04, 0]);
  if (pXEnd.visible) {
    g.tex(`T`, Math.min(1195, pXEnd.x + 16), Math.min(815, pXEnd.y - 6), 28, 'formula', {
      color: P.cyan,
      a: env * tGrid,
    });
  }
  const pZTop = cam.project([-1.4, -1.1, 2.48]);
  if (pZTop.visible) {
    safeText(g, 'FLOPs', Math.max(120, pZTop.x), Math.max(92, pZTop.y - 16), 23, 'anchor', {
      color: P.white,
      a: env * tGrid,
      weight: 700,
    });
  }

  // Context length ticks along the front edge
  const tickSpecs: [number, string][] = [
    [0.14, '1K'],
    [0.42, '10K'],
    [0.70, '100K'],
    [0.95, '1M'],
  ];
  for (const [frac, lbl] of tickSpecs) {
    const p = cam.project([mix(-1.4, 1.4, frac), -1.32, 0]);
    if (p.visible && p.y < 845) {
      safeText(g, lbl, p.x, p.y + 8, 20, 'number', {
        color: frac > 0.9 && tMillion > 0.5 ? P.gold : P.gloss,
        a: env * tGrid,
        weight: frac > 0.9 && tMillion > 0.5 ? 700 : 400,
      });
    }
  }

  // Right Panel: Scaling Equations & Context Compaction Gauge (x = 1230..1825)
  g.line([1225, 130, 1225, 795], P.axis, 1.4, env * tGrid * 0.55, false, true, true);
  g.line([1265, 236, 1785, 236], P.axis, 1.4, env * tGrid * 0.55, false, true);

  // Legend row
  g.data([1265, 146, 26, 14], P.green, env * tLin, 0);
  g.tex(`\\text{Linear } O(T)`, 1312, 153, 24, 'formula', {
    color: P.green,
    a: env * tLin,
    align: 'left',
  });
  g.data([1265, 198, 26, 14], P.coral, env * tQuad, 0);
  g.tex(`\\text{Quadratic } O(T^2)`, 1312, 205, 24, 'formula', {
    color: P.coral,
    a: env * tQuad,
    align: 'left',
  });

  if (wPerHead > 0.004) {
    safeText(g, 'Per Head', 1265, 272, 20, 'gloss', {
      color: P.gloss,
      a: env * wPerHead,
      align: 'left',
    });
    g.tex(`O(T^2 d_h)`, 1540, 272, 29, 'formula', {
      color: P.lightCyan,
      a: env,
      write: wPerHead,
    });
  }

  if (wFull > 0.004) {
    safeText(g, 'All Heads', 1265, 348, 20, 'gloss', {
      color: P.coral,
      a: env * wFull,
      align: 'left',
      weight: 700,
    });
    g.tex(`\\textcolor{${P.coral}}{O(T^2 d_h n_h)}`, 1540, 348, 34, 'formula', {
      color: P.coral,
      a: env,
      write: wFull,
      glow: 8,
    });
  }

  if (wOutProj > 0.004) {
    g.tex(`\\gg \\textcolor{${P.green}}{O(T n_h d_h d)}`, 1540, 422, 29, 'formula', {
      color: P.white,
      a: env,
      write: wOutProj,
    });
    safeText(g, 'Output Projection', 1540, 464, 20, 'gloss', {
      color: P.gloss,
      a: env * wOutProj * 0.85,
    });
  }

  // T = 10^6 -> T^2 = 10^12 vivid callout
  if (wTrillion > 0.004) {
    g.rect([1260, 506, 555, 84], P.gold, 2.0, env * tMillion * 0.9, true, false, 10);
    g.tex(`T = 10^6 \\;\\Longrightarrow\\; \\textcolor{${P.gold}}{T^2 = 10^{12}}`, 1538, 548, 29, 'formula', {
      color: P.white,
      a: env,
      write: wTrillion,
    });
  }

  // Context Compaction Gauge (y = 636..765)
  if (tCompact > 0.004) {
    const ca = env * tCompact;
    const shrinkU = ease(clamp((b.frame - 2240) / 145));
    const barMaxW = 540;
    const curW = mix(barMaxW, 175, shrinkU);
    const [redA, tealA] = crossfade(shrinkU);

    safeText(g, 'Context Compaction', 1265, 646, 22, 'anchor', {
      color: P.white,
      a: ca,
      align: 'left',
      weight: 700,
    });
    g.rect([1265, 672, barMaxW, 44], P.axis, 1.8, ca * 0.8, true);
    if (redA > 0.01) {
      g.gradRect([1268, 675, curW - 6, 38], P.orange, P.coral, {
        line: P.coral,
        st: 1.2,
        a: ca * redA * 0.9,
        glow: 8,
      });
    }
    if (tealA > 0.01) {
      g.gradRect([1268, 675, curW - 6, 38], P.blue, P.green, {
        line: P.green,
        st: 1.2,
        a: ca * tealA * 0.92,
        glow: 8,
      });
    }
    // Tractable threshold line
    const xSafe = 1265 + 195;
    g.line([xSafe, 662, xSafe, 728], P.green, 2.2, ca * 0.9, false, false, true);
    safeText(g, 'Tractable Window', xSafe + 12, 748, 20, 'gloss', {
      color: P.green,
      a: ca * 0.92,
      align: 'left',
    });
  }
}

// ===========================================================================
// s55: Quadratic Memory Wall (Explicit T x T Score Matrix vs GPU HBM Ceiling)
// frames: 2722, stableFrames: [1264, 2314]
// ===========================================================================
function paintS55(g: Stage, b: Clock): void {
  const env = b.intro(0.45) * b.exit(0.32);
  if (env <= 0.002) return;

  const tStage = onAt(b, 36, 48);
  const wScore = onAt(b, 528, 48); // finishes 576 << 1264
  const tFlow = onAt(b, 1224, 54);
  const wNaive = onAt(b, 1692, 48); // finishes 1740 << 2314
  const tGrow = ease(clamp((b.frame - 1866) / 420)); // smooth growth across 10K -> 100K -> 1M

  // Left: Explicit T x T Score Matrix Q K^T expanding quadratically
  const matCenter = [530, 488] as const;
  const matSize = mix(340, 560, tGrow);
  const mx0 = matCenter[0] - matSize * 0.5;
  const my0 = matCenter[1] - matSize * 0.5;

  // Equation above matrix
  if (wScore > 0.004) {
    g.tex(
      `\\textcolor{${P.cyan}}{Q}\\textcolor{${P.gold}}{K}^\\top \\in \\mathbb{R}^{T \\times T}`,
      matCenter[0],
      118,
      32,
      'formula',
      {color: P.white, a: env, write: wScore},
    );
  }

  // Matrix outer brackets & T labels
  drawBracket(g, mx0 - 14, my0, my0 + matSize, 'left', {
    color: P.white,
    st: 2.6,
    a: env * tStage,
    hook: 14,
  });
  drawBracket(g, mx0 + matSize + 14, my0, my0 + matSize, 'right', {
    color: P.white,
    st: 2.6,
    a: env * tStage,
    hook: 14,
  });
  g.tex(`T`, mx0 - 42, matCenter[1], 28, 'formula', {color: P.cyan, a: env * tStage});
  g.tex(`T`, matCenter[0], my0 - 24, 28, 'formula', {color: P.gold, a: env * tStage});

  // Smoothly materialized T x T tile grid (12 x 12 visual lattice)
  const N = 12;
  const cell = matSize / N;
  const gap = Math.max(2, cell * 0.08);
  const [cyanA, coralA] = crossfade(tGrow);
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const cx = mx0 + c * cell;
      const cy = my0 + r * cell;
      const diagWeight = 0.25 + 0.65 * Math.exp(-Math.abs(r - c) * 0.45);
      const isUpper = c > r;
      if (cyanA > 0.01) {
        g.data(
          [cx, cy, cell - gap, cell - gap],
          isUpper ? P.blue : P.cyan,
          env * tStage * cyanA * (isUpper ? 0.24 : diagWeight * 0.85),
          0,
        );
      }
      if (coralA > 0.01) {
        g.data(
          [cx, cy, cell - gap, cell - gap],
          isUpper ? P.orange : P.coral,
          env * tStage * coralA * (isUpper ? 0.38 : diagWeight * 0.94),
          0,
        );
      }
    }
  }
  g.rect([mx0, my0, matSize, matSize], P.coral, 2.2, env * tGrow * 0.92, true, false, 10 * tGrow);

  safeText(g, 'T x T Score Matrix', matCenter[0], 812, 23, 'anchor', {
    color: P.gloss,
    a: env * tStage,
    weight: 700,
  });

  // Curved allocation ribbon from matrix to GPU HBM Tower
  if (tFlow > 0.004) {
    const fa = env * tFlow;
    g.bezier([mx0 + matSize + 24, 488], [1030, 488], [1110, 488], [1252, 488], P.coral, {
      st: 3.4,
      a: fa * 0.9,
      t: tFlow,
      arrow: true,
      glow: 10,
    });
    safeText(g, 'Materialize', 1080, 456, 21, 'gloss', {
      color: P.coral,
      a: fa,
      weight: 700,
    });
  }

  // Right: GPU HBM Capacity Tower (x = 1270..1690, y = 185..780)
  const tx = 1310;
  const tw = 310;
  const tyTop = 215;
  const tyBot = 775;
  const tyCeil = 355; // GPU Memory Ceiling

  if (wNaive > 0.004) {
    g.tex(`\\textcolor{${P.coral}}{O(T^2)} \\text{ Memory Wall}`, 1465, 134, 30, 'formula', {
      color: P.white,
      a: env,
      write: wNaive,
    });
  }

  // Outer HBM chassis
  g.rect([tx, tyCeil, tw, tyBot - tyCeil], P.gloss, 2.4, env * tStage * 0.9, true);

  // Fill level rises from 28% -> 132% (breaching ceiling smoothly!)
  const fillFrac = mix(0.28, 1.30, tGrow);
  const availH = tyBot - tyCeil;
  const fillH = Math.min(tyBot - tyTop, availH * fillFrac);
  const fillY = tyBot - fillH;

  if (cyanA > 0.01) {
    g.gradRect([tx + 4, fillY, tw - 8, fillH - 4], P.blue, P.cyan, {
      dir: 'y',
      line: P.cyan,
      st: 1.5,
      a: env * tStage * cyanA * 0.85,
      glow: 6,
    });
  }
  if (coralA > 0.01) {
    g.gradRect([tx + 4, fillY, tw - 8, fillH - 4], P.coral, P.orange, {
      dir: 'y',
      line: P.coral,
      st: 1.8,
      a: env * tStage * coralA * 0.92,
      glow: fillFrac > 1.0 ? 16 : 8,
    });
  }

  // GPU Memory Ceiling dashed coral horizon (label placed cleanly left of dashed line so overflow never hides it!)
  g.line([tx - 48, tyCeil, tx + tw + 48, tyCeil], P.coral, 3.0, env * tStage, false, true, true, 10);
  safeText(g, 'Memory Ceiling', tx - 56, tyCeil, 21, 'anchor', {
    color: P.coral,
    a: env * tStage,
    align: 'right',
    weight: 700,
  });

  // Scale milestone pills along right of tower
  const milestones: [number, string, number][] = [
    [1866, '10K', 0.35],
    [1931, '100K', 0.68],
    [2004, '1M', 1.15],
  ];
  for (const [mF, lbl, frac] of milestones) {
    const ma = env * onAt(b, mF, 36);
    if (ma > 0.004) {
      const my = tyBot - availH * frac;
      g.line([tx + tw + 6, my, tx + tw + 26, my], P.gold, 2.2, ma, false, false);
      safeText(g, lbl, tx + tw + 36, my, 21, 'number', {
        color: frac > 1 ? P.coral : P.gold,
        a: ma,
        align: 'left',
        weight: 700,
      });
    }
  }

  // Overflow warning when breached
  const breachA = env * ease(clamp((fillFrac - 1.0) / 0.14));
  if (breachA > 0.004) {
    safeText(g, 'HBM Exhausted', tx + tw * 0.5, 255, 24, 'anchor', {
      color: P.white,
      a: breachA,
      weight: 700,
    });
  }
  safeText(g, 'GPU HBM', tx + tw * 0.5, 812, 23, 'anchor', {
    color: P.gloss,
    a: env * tStage,
    weight: 700,
  });
}

// ===========================================================================
// s56: FlashAttention Streaming (HBM <-> On-Chip SRAM Tiled Fusion)
// frames: 2909, stableFrames: [1360, 2473]
// ===========================================================================
function paintS56(g: Stage, b: Clock): void {
  const env = b.intro(0.45) * b.exit(0.32);
  if (env <= 0.002) return;

  const tStage = onAt(b, 36, 48);
  const tDissolveNaive = onAt(b, 738, 72);
  const tFlash = onAt(b, 1212, 60);
  const tTiles = onAt(b, 1416, 60);
  const tExact = onAt(b, 2430, 54);
  const tDrop = onAt(b, 2652, 72);
  const wDrop = onAt(b, 2706, 48); // starts after 2473

  // ---------------- LEFT: GPU HBM (Q, K, V tiled strips) ----------------
  const hbmX = 135;
  const hbmY = 175;
  const hbmW = 395;
  const hbmH = 600;
  g.rect([hbmX, hbmY, hbmW, hbmH], P.gloss, 2.2, env * tStage * 0.85, true);
  safeText(g, 'GPU HBM', hbmX + hbmW * 0.5, 138, 25, 'anchor', {
    color: P.white,
    a: env * tStage,
    weight: 700,
  });

  // Early phase: faint coral naive T x T grid inside HBM dissolving away
  const naiveGhostA = env * tStage * (1 - tDissolveNaive) * 0.82;
  if (naiveGhostA > 0.004) {
    const gx = hbmX + 52;
    const gy = hbmY + 125;
    const gs = 290;
    const n = 8;
    const cs = gs / n;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        g.data([gx + c * cs, gy + r * cs, cs - 3, cs - 3], P.coral, naiveGhostA * 0.52, 0);
      }
    }
    g.tex(`Q K^\\top \\; O(T^2)`, hbmX + hbmW * 0.5, gy + gs + 38, 25, 'formula', {
      color: P.coral,
      a: naiveGhostA,
    });
  }

  // Continuous tile streaming cycle (4 blocks of Q, K, V)
  const streamCycle = Math.max(0, (b.frame - 1416) / 135);
  const activeTile = Math.floor(streamCycle) % 4;
  const tilePhase = streamCycle - Math.floor(streamCycle); // 0..1 smooth

  // Tiled Q, K, V columns in HBM
  const colSpecs: [string, string, number][] = [
    ['Q', P.cyan, hbmX + 38],
    ['K', P.gold, hbmX + 158],
    ['V', P.green, hbmX + 278],
  ];
  const tileA = env * mix(0.28, 1.0, tDissolveNaive);
  for (const [name, col, cx] of colSpecs) {
    g.tex(name, cx + 40, hbmY + 34, 28, 'formula', {color: col, a: tileA});
    for (let k = 0; k < 4; k++) {
      const ty = hbmY + 66 + k * 124;
      const isCur = tTiles > 0.2 && k === activeTile;
      const blockA = tileA * (isCur ? 0.94 : 0.34);
      g.data([cx, ty, 80, 108], col, blockA, isCur ? 10 : 0);
      g.rect([cx, ty, 80, 108], col, isCur ? 2.4 : 1.4, tileA * 0.85, false);
    }
  }

  // ---------------- CENTER: Fast On-Chip SRAM Workspace ----------------
  const sramX = 695;
  const sramY = 195;
  const sramW = 470;
  const sramH = 560;
  const sramA = env * mix(0.32, 1.0, tFlash);

  g.gradRect([sramX, sramY, sramW, sramH], P.blue, P.cyan, {
    dir: 'y',
    line: P.cyan,
    st: 2.6,
    a: sramA * 0.16,
    glow: 14,
    main: true,
  });
  g.rect([sramX, sramY, sramW, sramH], P.cyan, 2.6, sramA, true, false, 12);
  safeText(g, 'On-Chip SRAM', sramX + sramW * 0.5, 138, 26, 'anchor', {
    color: P.cyan,
    a: sramA,
    weight: 700,
  });
  safeText(g, 'FlashAttention Tiling', sramX + sramW * 0.5, 170, 20, 'gloss', {
    color: P.gold,
    a: sramA * 0.9,
  });

  // Streaming ribbons from HBM active tile into SRAM
  if (tTiles > 0.004) {
    const srcY = hbmY + 120 + activeTile * 124;
    const pulseIn = ease(clamp(tilePhase / 0.35));
    const pulseOut = ease(clamp((tilePhase - 0.65) / 0.32));
    const fadeTile = ease(Math.min(tilePhase, 1 - tilePhase) / 0.14);

    // Three curved feed streams (Q, K, V)
    g.bezier([hbmX + hbmW + 6, srcY - 14], [600, srcY - 30], [630, 285], [sramX - 4, 285], P.cyan, {
      st: 2.8,
      a: env * tTiles * 0.85,
      t: tTiles,
      arrow: true,
      glow: 8,
    });
    g.bezier([hbmX + hbmW + 6, srcY], [600, srcY], [630, 415], [sramX - 4, 415], P.gold, {
      st: 2.8,
      a: env * tTiles * 0.85,
      t: tTiles,
      arrow: true,
      glow: 8,
    });
    g.bezier([hbmX + hbmW + 6, srcY + 14], [600, srcY + 30], [630, 615], [sramX - 4, 615], P.green, {
      st: 2.8,
      a: env * tTiles * 0.85,
      t: tTiles,
      arrow: true,
      glow: 8,
    });

    // Moving luminous packet dots along the stream
    const dotX = mix(hbmX + hbmW + 10, sramX - 8, pulseIn);
    drawGlowDot(g, dotX, mix(srcY, 285, pulseIn), 6, P.cyan, {a: env * tTiles * fadeTile, glow: 12});
    drawGlowDot(g, dotX, mix(srcY, 415, pulseIn), 6, P.gold, {a: env * tTiles * fadeTile, glow: 12});
    drawGlowDot(g, dotX, mix(srcY, 615, pulseIn), 6, P.green, {a: env * tTiles * fadeTile, glow: 12});

    // Inside SRAM: fused tile computation (Q_i K_j^T -> running softmax -> * V_j -> discard)
    const activeGlowA = env * tTiles * (0.45 + 0.55 * fadeTile);
    drawLabeledBlock(g, sramX + 36, 245, 175, 76, 'Tile Scores', P.cyan, P.gold, P.gold, activeGlowA, {
      fontSize: 21,
      glow: 10,
    });
    g.tex(`Q_i K_j^\\top`, sramX + 332, 283, 28, 'formula', {
      color: P.gold,
      a: activeGlowA,
    });

    // Small 4x4 temporary partial tile that flashes then discards cleanly
    const discardFade = 1 - pulseOut * 0.72;
    const miniX = sramX + 54;
    const miniY = 356;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        g.data([miniX + c * 34, miniY + r * 30, 30, 26], P.cyan, activeGlowA * discardFade * 0.72, 0);
      }
    }
    g.tex(`(m_i,\\,\\ell_i)`, sramX + 332, 415, 29, 'formula', {
      color: P.lightCyan,
      a: env * tTiles,
    });
    safeText(g, 'Running Softmax', sramX + 332, 456, 20, 'gloss', {
      color: P.gloss,
      a: env * tTiles * 0.9,
    });

    // Fuse with V_j -> Output O_i
    g.line([sramX + 235, 495, sramX + 235, 555], P.green, 2.4, env * tTiles, true, false);
    drawLabeledBlock(
      g,
      sramX + 36,
      562,
      398,
      78,
      'Fuse with V & Discard Tile',
      P.green,
      P.cyan,
      P.green,
      env * tTiles,
      {fontSize: 22, glow: 10},
    );
    g.tex(`O_i \\leftarrow \\mathrm{update}(O_i, V_j)`, sramX + 235, 692, 24, 'formula', {
      color: P.green,
      a: env * tTiles,
    });
  }

  // ---------------- RIGHT: Memory Footprint Collapse O(T^2) -> O(T) ----------------
  const rx = 1340;
  const rw = 445;
  const ryBot = 775;
  const barW = 135;

  // Baseline O(T^2) tall ghost bar on left of right panel
  const xNaiveBar = rx + 42;
  const hNaive = 460;
  g.rect([xNaiveBar, ryBot - hNaive, barW, hNaive], P.coral, 2.2, env * tStage * 0.85, true, true);
  g.data([xNaiveBar + 4, ryBot - hNaive + 4, barW - 8, hNaive - 8], P.coral, env * tStage * mix(0.62, 0.16, tDrop), 0);
  g.tex(`O(T^2)`, xNaiveBar + barW * 0.5, ryBot - hNaive - 26, 26, 'formula', {
    color: P.coral,
    a: env * tStage,
  });
  safeText(g, 'Naive', xNaiveBar + barW * 0.5, 810, 21, 'gloss', {
    color: P.coral,
    a: env * tStage,
  });

  // FlashAttention collapsing bar on right of right panel
  const xFlashBar = rx + 255;
  const hFlash = mix(460, 74, tDrop);
  const [cRed, cGrn] = crossfade(tDrop);
  if (cRed > 0.01) {
    g.data([xFlashBar, ryBot - hFlash, barW, hFlash], P.coral, env * sramA * cRed * 0.82, 0);
  }
  if (cGrn > 0.01) {
    g.gradRect([xFlashBar, ryBot - hFlash, barW, hFlash], P.green, P.cyan, {
      dir: 'y',
      line: P.green,
      st: 2.2,
      a: env * sramA * cGrn * 0.94,
      glow: 12,
    });
  }
  g.tex(`O(T)`, xFlashBar + barW * 0.5, ryBot - hFlash - 26, 28, 'formula', {
    color: P.green,
    a: env * sramA,
  });
  safeText(g, 'Flash', xFlashBar + barW * 0.5, 810, 21, 'gloss', {
    color: P.green,
    a: env * sramA,
    weight: 700,
  });

  // Curved downward drop arrow
  if (tDrop > 0.05) {
    g.bezier([xNaiveBar + barW + 10, 355], [xFlashBar + 30, 360], [xFlashBar + 55, 520], [xFlashBar + 68, 650], P.gold, {
      st: 3.0,
      a: env * tDrop,
      t: tDrop,
      arrow: true,
      glow: 10,
    });
  }

  // Exact Same Output badge + formula
  if (tExact > 0.004) {
    const ea = env * tExact;
    g.rect([rx + 28, 128, rw - 56, 60], P.gold, 2.0, ea * 0.92, false, false, 10);
    safeText(g, 'Exact Same Output', rx + rw * 0.5, 158, 24, 'anchor', {
      color: P.gold,
      a: ea,
      weight: 700,
    });
  }
  if (wDrop > 0.004) {
    g.tex(`\\textcolor{${P.coral}}{O(T^2)} \\longrightarrow \\textcolor{${P.green}}{O(T)}`, rx + rw * 0.5, 224, 30, 'formula', {
      color: P.white,
      a: env,
      write: wDrop,
    });
  }
}

// ===========================================================================
// s57: Autoregressive Decoding Bottlenecks (GPU Utilization & KV Cache Growth)
// frames: 2551, stableFrames: [1180, 2168]
// ===========================================================================
function paintS57(g: Stage, b: Clock): void {
  const env = b.intro(0.45) * b.exit(0.32);
  if (env <= 0.002) return;

  const tTop = onAt(b, 48, 48);
  const tDec = onAt(b, 792, 54);
  const tKv = onAt(b, 1482, 54);
  const wKv = onAt(b, 2064, 48); // finishes 2112 < 2168
  const tSpill = onAt(b, 2328, 66);

  // ---------------- TOP STRIP: Prefill / Training (High Parallelism) ----------------
  safeText(g, 'Prefill / Training', 155, 118, 26, 'anchor', {
    color: P.cyan,
    a: env * tTop,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'High GPU Utilization', 1765, 118, 23, 'anchor', {
    color: P.green,
    a: env * tTop,
    align: 'right',
    weight: 700,
  });

  // 4 x 16 full parallel GPU tensor-core grid (x = 155..1765, y = 150..365)
  const gX = 155;
  const gY = 154;
  const cols = 16;
  const rows = 4;
  const cW = (1610 - (cols - 1) * 8) / cols;
  const cH = 44;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = gX + c * (cW + 8);
      const cy = gY + r * (cH + 8);
      const wave = 0.72 + 0.24 * Math.sin(b.frame / 28 + c * 0.4 + r * 0.7);
      g.data([cx, cy, cW, cH], c % 3 === 0 ? P.green : P.cyan, env * tTop * wave * 0.88, 0);
    }
  }
  g.rect([gX - 8, gY - 8, 1626, 216], P.cyan, 1.8, env * tTop * 0.65, true);

  // Horizontal divider between Prefill and Decoding
  g.line([140, 412, 1780, 412], P.axis, 1.4, env * tTop * 0.55, false, false, true);

  // ---------------- BOTTOM LEFT: Sequential Autoregressive Decoding ----------------
  const decA = env * mix(0.32, 1.0, tDec);
  safeText(g, 'Sequential Decoding', 155, 456, 26, 'anchor', {
    color: P.orange,
    a: decA,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Low Parallelism', 935, 456, 21, 'gloss', {
    color: P.coral,
    a: decA,
    align: 'right',
    weight: 700,
  });

  // 4 x 10 GPU grid where ONLY ONE column is active at a time (smooth continuous sliding window)
  const dX = 155;
  const dY = 496;
  const dCols = 10;
  const dRows = 4;
  const dW = (780 - (dCols - 1) * 7) / dCols;
  const dH = 44;
  const activePos = ((b.frame - 792) / 52) % dCols;
  const activeColF = activePos < 0 ? 0 : activePos;

  for (let r = 0; r < dRows; r++) {
    for (let c = 0; c < dCols; c++) {
      const cx = dX + c * (dW + 7);
      const cy = dY + r * (dH + 8);
      const dist = Math.min(
        Math.abs(c - activeColF),
        Math.abs(c - activeColF + dCols),
        Math.abs(c - activeColF - dCols),
      );
      const act = Math.exp(-dist * dist * 2.8);
      if (act > 0.08) {
        g.data([cx, cy, dW, dH], P.gold, decA * act * 0.94, act > 0.6 ? 10 : 0);
      }
      g.rect([cx, cy, dW, dH], P.axis, 1.2, decA * 0.42, false);
    }
  }
  g.rect([dX - 8, dY - 8, 796, 216], P.orange, 1.8, decA * 0.72, true);

  // Sequential token chain below GPU grid
  g.tex(`x_1 \\to x_2 \\to \\dots \\to \\textcolor{${P.gold}}{x_t} \\to \\textcolor{${P.coral}}{x_{t+1}}`, 545, 760, 28, 'formula', {
    color: P.white,
    a: decA,
  });
  safeText(g, '1 Token / Step', 545, 812, 21, 'gloss', {
    color: P.orange,
    a: decA * 0.92,
  });

  // ---------------- BOTTOM RIGHT: Growing KV Cache O(T d_h) + CPU Offload ----------------
  const kvA = env * mix(0.30, 1.0, tKv);
  const kvX = 1020;
  const kvY = 534;
  const vramW = 470;
  const kvH = 166;

  safeText(g, 'KV Cache', kvX, 456, 26, 'anchor', {
    color: P.gold,
    a: kvA,
    align: 'left',
    weight: 700,
  });
  if (wKv > 0.004) {
    g.tex(`\\textcolor{${P.gold}}{O(T d_h)} \\text{ / head}`, 1490, 456, 26, 'formula', {
      color: P.white,
      a: env,
      align: 'right',
      write: wKv,
    });
  }

  // GPU VRAM container
  g.rect([kvX, kvY, vramW, kvH], P.gloss, 2.2, kvA * 0.9, true);
  safeText(g, 'GPU VRAM', kvX + vramW * 0.5, kvY + kvH + 30, 21, 'gloss', {
    color: P.gloss,
    a: kvA,
  });

  // Growing K (gold) and V (cyan) rows creeping rightward across context length T
  const kvGrow = ease(clamp((b.frame - 1512) / 820));
  const curW = mix(72, vramW - 14, kvGrow);
  g.gradRect([kvX + 6, kvY + 12, curW, 64], P.gold, P.orange, {
    line: P.gold,
    st: 1.5,
    a: kvA * 0.88,
    glow: 6,
  });
  g.gradRect([kvX + 6, kvY + 90, curW, 64], P.cyan, P.blue, {
    line: P.cyan,
    st: 1.5,
    a: kvA * 0.88,
    glow: 6,
  });
  g.tex(`K_{1:t}`, kvX + 44, kvY + 44, 24, 'formula', {color: P.bg, a: kvA});
  g.tex(`V_{1:t}`, kvX + 44, kvY + 122, 24, 'formula', {color: P.bg, a: kvA});

  // VRAM limit marker
  const xWall = kvX + vramW;
  g.line([xWall, kvY - 18, xWall, kvY + kvH + 12], P.coral, 2.8, kvA, false, false, true, 8);

  // Slow dashed spill bridge to CPU RAM
  const cpuX = 1615;
  const cpuW = 165;
  const cpuA = env * mix(0.24, 1.0, tSpill);
  g.rect([cpuX, kvY + 12, cpuW, kvH - 24], P.coral, 2.0, cpuA * 0.85, true, true);
  safeText(g, 'CPU RAM', cpuX + cpuW * 0.5, kvY + kvH * 0.5, 22, 'anchor', {
    color: P.coral,
    a: cpuA,
    weight: 700,
  });
  safeText(g, 'Slow Spill', cpuX + cpuW * 0.5, kvY + kvH + 30, 20, 'gloss', {
    color: P.coral,
    a: env * tSpill,
  });

  if (tSpill > 0.004) {
    g.bezier([xWall + 4, kvY + 83], [1538, kvY + 46], [1568, kvY + 118], [cpuX - 6, kvY + 83], P.coral, {
      st: 3.0,
      a: env * tSpill,
      t: tSpill,
      arrow: true,
      dashed: true,
      glow: 8,
    });
  }
}

// ===========================================================================
// s58: Archival 300gsm Cotton-Paper Plate #3 — Transformer Blueprint (§17.3)
// frames: 2839, stableFrames: [1300, 2413]
// 100% PURE ENGLISH, ZERO CJK, PAPER_INK + booktabsRule + watercolor
// ===========================================================================
function paintS58(g: Stage, b: Clock): void {
  const env = b.intro(0.48) * b.exit(0.35);
  if (env <= 0.002) return;

  // Tactile 300gsm sheet settle over first 48f, then 100% locked identity (0 jitter!)
  const settle = ease(clamp(b.frame / 48));
  if (settle < 0.9999) {
    g.camera(mix(1.014, 1.0, settle), 0, mix(-7, 0, settle), [960, 468]);
  }

  // Archival 300gsm cotton rag paper: w = 1640/1920 = 85.4%, h = 744/890 = 83.6%
  const px = 140;
  const py = 96;
  const pw = 1640;
  const ph = 744;
  g.paper([px, py, pw, ph], env, 22915);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;

  // Timing cues synchronized strictly to narration & avoiding stableFrames [1300, 2413]
  const tHead = onAt(b, 24, 48);
  const tSec1 = onAt(b, 756, 42);
  const wAttn1 = onAt(b, 858, 48); // finishes 906 << 1300
  const wAttn2 = onAt(b, 1212, 48); // finishes 1260 < 1300
  const tSec2 = onAt(b, 1470, 42);
  const wPre1 = onAt(b, 1518, 48); // finishes 1566
  const wPre2 = onAt(b, 1662, 48); // finishes 1710
  const tSec3 = onAt(b, 1850, 48);
  const wCol1 = onAt(b, 2004, 48); // finishes 2052 << 2413
  const wCol2 = onAt(b, 2280, 48); // finishes 2328 < 2413
  const wCol3 = onAt(b, 2484, 48); // starts after 2413!

  // --- Masthead + Double Booktabs Rule ---
  safeText(g, 'Section 17.3 · Architecture', 206, 138, 20, 'source', {
    color: sepia,
    a: env * tHead,
    align: 'left',
  });
  safeText(g, 'Transformer Blueprint', 960, 138, 28, 'anchor', {
    color: ink,
    a: env * tHead,
    weight: 700,
  });
  safeText(g, 'Eqs. 17.21 – 17.31', 1714, 138, 20, 'source', {
    color: sepia,
    a: env * tHead,
    align: 'right',
  });
  g.booktabsRule(206, 1714, 166, ruleInk, {
    a: env * 0.88,
    t: ease(clamp(b.frame / 48)),
    double: true,
    seed: 6801,
  });

  // --- SECTION 1: Causal Multi-Head Attention (Eqs. 17.21, 17.25) ---
  const s1A = env * mix(0.28, 1.0, tSec1);
  g.watercolor([206, 198, 7, 148], PAPER_INK.prussian, {
    a: s1A * 0.92,
    t: ease(clamp(b.frame / 54)),
    style: 'bar',
    seed: 6803,
  });
  safeText(g, '1. Causal Attention', 230, 232, 23, 'anchor', {
    color: PAPER_INK.prussian,
    a: s1A,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Eqs. 17.21, 17.25', 230, 266, 19, 'source', {
    color: sepia,
    a: s1A * 0.9,
    align: 'left',
  });

  if (wAttn1 > 0.004) {
    const {latex: eq1} = {latex: `H^{\\mathrm{out}} = \\mathrm{softmax}_{\\mathrm{row}}\\left(\\frac{\\textcolor{${PAPER_INK.prussian}}{Q}\\textcolor{${PAPER_INK.ochre}}{K}^\\top}{\\sqrt{d_h}} + \\textcolor{${PAPER_INK.vermilion}}{M}\\right) \\textcolor{${PAPER_INK.emerald}}{V}`};
    const eq1X = 1110;
    const eq1Y = 238;
    const m1 = measureTex(eq1, 31);
    if (wAttn1 > 0.6) {
      g.watercolor([eq1X - m1.width * 0.5 - 12, eq1Y - 34, 86, 66], PAPER_INK.prussianWash, {
        a: env * 0.52,
        t: ease((wAttn1 - 0.6) / 0.4),
        style: 'wash',
        seed: 6805,
      });
    }
    g.tex(eq1, eq1X, eq1Y, 31, 'formula', {
      color: ink,
      a: env * clamp(wAttn1 * 1.8),
      write: wAttn1,
      ink: 'fountain',
    });
  }

  if (wAttn2 > 0.004) {
    const {latex: eq2} = {latex: `\\mathrm{att}(h^{\\ell}) = \\bigl(z_1 \\textcolor{${PAPER_INK.iris}}{W^O},\\; \\dots,\\; z_T \\textcolor{${PAPER_INK.iris}}{W^O}\\bigr)`};
    g.tex(eq2, 1110, 326, 29, 'formula', {
      color: ink,
      a: env * clamp(wAttn2 * 1.8),
      write: wAttn2,
      ink: 'fountain',
    });
  }

  g.booktabsRule(206, 1714, 372, ruleInk, {
    a: env * 0.58,
    t: Math.max(0.25, tSec1),
    double: false,
    seed: 6807,
  });

  // --- SECTION 2: PreNorm Residual Block (Eqs. 17.28 - 17.29) ---
  const s2A = env * mix(0.18, 1.0, tSec2);
  g.watercolor([206, 398, 7, 134], PAPER_INK.emerald, {
    a: s2A * 0.92,
    t: Math.max(0.15, tSec2),
    style: 'bar',
    seed: 6809,
  });
  safeText(g, '2. PreNorm Block', 230, 434, 23, 'anchor', {
    color: PAPER_INK.emerald,
    a: s2A,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Eqs. 17.28 – 17.29', 230, 468, 19, 'source', {
    color: sepia,
    a: s2A * 0.9,
    align: 'left',
  });

  if (wPre1 > 0.004) {
    const {latex: eq3} = {latex: `r_t = \\textcolor{${PAPER_INK.emerald}}{h_t^{\\ell}} + \\bigl[\\mathrm{att}\\bigl(\\textcolor{${PAPER_INK.ochre}}{\\mathrm{RMSNorm}}(h^{\\ell})\\bigr)\\bigr]_t`};
    g.tex(eq3, 1110, 434, 29, 'formula', {
      color: ink,
      a: env * clamp(wPre1 * 1.8),
      write: wPre1,
      ink: 'fountain',
    });
  }
  if (wPre2 > 0.004) {
    const {latex: eq4} = {latex: `h_t^{\\ell+1} = \\textcolor{${PAPER_INK.emerald}}{r_t} + \\mathrm{MLP}\\bigl(\\textcolor{${PAPER_INK.ochre}}{\\mathrm{RMSNorm}}(r_t)\\bigr)`};
    const eq4Y = 504;
    if (wPre2 > 0.65) {
      g.watercolor([790, eq4Y + 20, 640, 8], PAPER_INK.emeraldWash, {
        a: env * 0.62,
        t: ease((wPre2 - 0.65) / 0.35),
        style: 'underline',
        seed: 6811,
      });
    }
    g.tex(eq4, 1110, eq4Y, 29, 'formula', {
      color: ink,
      a: env * clamp(wPre2 * 1.8),
      write: wPre2,
      ink: 'fountain',
    });
  }

  g.booktabsRule(206, 1714, 554, ruleInk, {
    a: env * 0.58,
    t: Math.max(0.2, tSec2),
    double: false,
    seed: 6813,
  });

  // --- SECTION 3: Systems Complexity Ledger (Academic Booktabs Table) ---
  const s3A = env * mix(0.14, 1.0, tSec3);
  g.watercolor([206, 582, 7, 166], PAPER_INK.ochre, {
    a: s3A * 0.92,
    t: Math.max(0.15, tSec3),
    style: 'bar',
    seed: 6815,
  });
  safeText(g, '3. Complexity Ledger', 230, 616, 23, 'anchor', {
    color: PAPER_INK.ochre,
    a: s3A,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Systems Scaling', 230, 650, 19, 'source', {
    color: sepia,
    a: s3A * 0.9,
    align: 'left',
  });

  // Booktabs table rules (x = 520..1714)
  g.booktabsRule(520, 1714, 586, ink, {a: s3A * 0.85, t: Math.max(0.1, tSec3), double: true, seed: 6817});
  g.booktabsRule(520, 1714, 636, ruleInk, {a: s3A * 0.72, t: Math.max(0.1, tSec3), double: false, seed: 6819});
  g.booktabsRule(520, 1714, 754, ink, {a: s3A * 0.85, t: Math.max(0.1, tSec3), double: false, seed: 6821});

  // Column centers: 718, 1116, 1515
  safeText(g, 'Attention Compute', 718, 612, 21, 'anchor', {color: ink, a: s3A, weight: 700});
  safeText(g, 'FlashAttention Memory', 1116, 612, 21, 'anchor', {color: ink, a: s3A, weight: 700});
  safeText(g, 'Decoding KV Cache', 1515, 612, 21, 'anchor', {color: ink, a: s3A, weight: 700});

  if (wCol1 > 0.004) {
    g.watercolor([594, 656, 248, 50], PAPER_INK.vermilionWash, {
      a: env * 0.42,
      t: wCol1,
      style: 'wash',
      seed: 6823,
    });
    g.tex(`\\textcolor{${PAPER_INK.vermilion}}{O(T^2 d_h n_h)}`, 718, 680, 29, 'formula', {
      color: ink,
      a: env * clamp(wCol1 * 1.8),
      write: wCol1,
      ink: 'fountain',
    });
    safeText(g, 'Quadratic in T', 718, 728, 19, 'source', {color: sepia, a: env * wCol1});
  }

  if (wCol2 > 0.004) {
    g.watercolor([1018, 656, 196, 50], PAPER_INK.emeraldWash, {
      a: env * 0.44,
      t: wCol2,
      style: 'wash',
      seed: 6825,
    });
    g.tex(`\\textcolor{${PAPER_INK.emerald}}{O(T)}`, 1116, 680, 31, 'formula', {
      color: ink,
      a: env * clamp(wCol2 * 1.8),
      write: wCol2,
      ink: 'fountain',
    });
    safeText(g, 'Tiled SRAM Streaming', 1116, 728, 19, 'source', {color: sepia, a: env * wCol2});
  }

  if (wCol3 > 0.004) {
    g.watercolor([1402, 656, 226, 50], PAPER_INK.goldWash, {
      a: env * 0.44,
      t: wCol3,
      style: 'wash',
      seed: 6827,
    });
    g.tex(`\\textcolor{${PAPER_INK.prussian}}{O(T d_h)}`, 1515, 680, 31, 'formula', {
      color: ink,
      a: env * clamp(wCol3 * 1.8),
      write: wCol3,
      ink: 'fountain',
    });
    safeText(g, 'Per Head · Sequential', 1515, 728, 19, 'source', {color: sepia, a: env * wCol3});
  }

  // Archival bottom-right source citation (y = 808 <= 840)
  safeText(g, 'Ma & Ng, CS229 Notes (Spring 2026), §17.3, pp. 210–213', 1714, 808, 18, 'source', {
    color: sepia,
    a: env * tHead * 0.9,
    align: 'right',
  });
}

// ===========================================================================
// s59: Efficiency vs Architectural Expressivity Pareto Frontier
// frames: 2717, stableFrames: [1258, 2309]
// ===========================================================================
function paintS59(g: Stage, b: Clock): void {
  const env = b.intro(0.45) * b.exit(0.32);
  if (env <= 0.002) return;

  const tAxes = onAt(b, 30, 48);
  const tNaive = onAt(b, 270, 42);
  const tFlashJump = onAt(b, 378, 72);
  const tZone = onAt(b, 1038, 54);
  const tCurve = onAt(b, 1680, 96);
  const tPts = onAt(b, 2004, 66);

  const ax = createAxes2D({
    x0: 270,
    x1: 1650,
    y0: 760,
    y1: 155,
    xRange: [0, 10],
    yRange: [0, 10],
  });

  drawAxes2D(g, ax, {
    a: env * tAxes,
    xTicks: [2, 4, 6, 8, 10],
    yTicks: [2, 4, 6, 8, 10],
    xFmt: () => '',
    yFmt: () => '',
    gridAlpha: 0.14,
  });

  // Axis titles & regime markers
  safeText(g, 'Long-Context Efficiency', 960, 818, 25, 'anchor', {
    color: P.white,
    a: env * tAxes,
    weight: 700,
  });
  safeText(g, 'Expressivity', 252, 114, 25, 'anchor', {
    color: P.white,
    a: env * tAxes,
    align: 'left',
    weight: 700,
  });
  g.tex(`O(T^2)`, ax.px(1.2), 794, 23, 'formula', {color: P.coral, a: env * tAxes});
  g.tex(`O(T)`, ax.px(9.4), 794, 23, 'formula', {color: P.green, a: env * tAxes});

  // Vertical regime partition at x = 5.8 (Systems Exact vs Architectural Tradeoff)
  const xSplit = ax.px(5.8);
  if (tZone > 0.004) {
    g.line([xSplit, ax.y1, xSplit, ax.y0], P.gold, 2.0, env * tZone * 0.65, false, false, true, 6);
    safeText(g, 'Same Math (Systems)', (ax.x0 + xSplit) * 0.5, 114, 22, 'anchor', {
      color: P.green,
      a: env * tZone,
      weight: 700,
    });
    safeText(g, 'Architecture Tradeoff', (xSplit + ax.x1) * 0.5, 114, 22, 'anchor', {
      color: P.cyan,
      a: env * tZone,
      weight: 700,
    });
  }

  // Exact expressivity ceiling horizontal reference y = 8.8
  const yExact = ax.py(8.8);
  g.line([ax.x0, yExact, xSplit, yExact], P.green, 1.8, env * tNaive * 0.45, false, false, true);

  // Point 1: Naive Exact Attention (1.6, 8.8)
  const pNaive: Point = [ax.px(1.6), yExact];
  drawGlowDot(g, pNaive[0], pNaive[1], 11, P.coral, {a: env * tNaive, glow: 14, main: true});
  safeText(g, 'Naive Attention', pNaive[0], pNaive[1] + 34, 22, 'anchor', {
    color: P.coral,
    a: env * tNaive,
    weight: 700,
  });

  // Horizontal FlashAttention jump: (1.6, 8.8) -> (5.8, 8.8) at ZERO expressivity loss
  const pFlash: Point = [xSplit, yExact];
  if (tFlashJump > 0.004) {
    const curX = mix(pNaive[0] + 16, pFlash[0] - 16, tFlashJump);
    g.line([pNaive[0] + 16, yExact, curX, yExact], P.green, 4.2, env * tFlashJump, tFlashJump > 0.85, true, false, 12);
    safeText(g, 'Same Math: FlashAttention', (pNaive[0] + pFlash[0]) * 0.5, yExact - 34, 23, 'anchor', {
      color: P.gold,
      a: env * tFlashJump,
      weight: 700,
    });
    safeText(g, 'Zero Expressivity Loss', (pNaive[0] + pFlash[0]) * 0.5, yExact + 32, 20, 'gloss', {
      color: P.green,
      a: env * tFlashJump * 0.9,
    });
    const fDotA = env * ease(clamp((tFlashJump - 0.72) / 0.28));
    if (fDotA > 0.004) {
      drawGlowDot(g, pFlash[0], pFlash[1], 13, P.green, {a: fDotA, glow: 18, main: true});
      drawRing(g, pFlash[0], pFlash[1], 21, P.gold, {st: 2.2, a: fDotA * 0.85, glow: 10});
    }
  }

  // Smooth Pareto frontier curve for architectural modifications (x in [5.8, 9.5])
  const paretoFn = (x: number) => {
    const u = clamp((x - 5.8) / 3.7);
    return 8.8 - 4.15 * Math.pow(u, 1.55);
  };
  if (tCurve > 0.004) {
    // Soft translucent region under frontier
    const polyPts: Point[] = [[ax.px(5.8), ax.y0]];
    const steps = 32;
    const xEnd = mix(5.8, 9.5, tCurve);
    for (let i = 0; i <= steps; i++) {
      const xv = mix(5.8, xEnd, i / steps);
      polyPts.push([ax.px(xv), ax.py(paretoFn(xv))]);
    }
    polyPts.push([ax.px(xEnd), ax.y0]);
    g.poly(polyPts, {
      fill: P.blue,
      fill2: P.purple,
      a: env * tCurve * 0.14,
      fillAlpha: 1,
      main: false,
    });

    drawCurve2D(g, ax, paretoFn, {
      xMin: 5.8,
      xMax: 9.5,
      t: tCurve,
      color: P.cyan,
      st: 4.2,
      a: env * tCurve,
      glow: 12,
      main: true,
    });
  }

  // Key architectural points along the Pareto frontier
  const archPts: [number, string, string, number, number][] = [
    [6.85, 'GQA / MQA', P.lightCyan, 16, -28],
    [8.05, 'Sliding Window', P.purple, 18, -28],
    [9.25, 'Linear Attention', P.magenta, -20, 28],
  ];
  for (let i = 0; i < archPts.length; i++) {
    const [xv, lbl, col, dx, dy] = archPts[i];
    const pa = env * onAt(b, 1980 + i * 110, 42) * tPts;
    if (pa > 0.004) {
      const sx = ax.px(xv);
      const sy = ax.py(paretoFn(xv));
      drawGlowDot(g, sx, sy, 10, col, {a: pa, glow: 14, main: true});
      safeText(g, lbl, sx + dx, sy + dy, 22, 'anchor', {
        color: col,
        a: pa,
        align: i === 2 ? 'right' : 'left',
        weight: 700,
      });
    }
  }
}

// ===========================================================================
// s60: Bridge to Systems ML & Attention Variants (§17.4) — Serene Finale
// frames: 2739, holdFrames: 90, stableFrames: [1258, 2328]
// ===========================================================================
function paintS60(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  // Calm fade into pure velvet black during final 72f before 90f closing hold
  const finaleFade = offAt(b, 2655, 72);
  const env = intro * finaleFade;
  if (env <= 0.002) return;

  const tFound = onAt(b, 24, 54);
  const tSys = onAt(b, 462, 60);
  const tVarArc = onAt(b, 936, 60);
  const tMqa = onAt(b, 1416, 48);
  const tSwa = onAt(b, 1692, 48);
  const tQkn = onAt(b, 1914, 48);
  const tMoe = onAt(b, 2172, 48);
  const tUnify = onAt(b, 2328, 60);

  // ---------------- LOWER-LEFT: Lecture 15 Foundation Triad ----------------
  const s1: Point = [230, 720];
  const s2: Point = [485, 650];
  const s3: Point = [765, 580];

  g.bezier(s1, [330, 692], [385, 675], s2, P.cyan, {st: 3.0, a: env * tFound * 0.82, glow: 8, main: true});
  g.bezier(s2, [595, 622], [655, 606], s3, P.gold, {st: 3.0, a: env * tFound * 0.82, glow: 8, main: true});

  const pulseBoost = 1 + 0.25 * tUnify;
  drawGlowDot(g, s1[0], s1[1], 13 * pulseBoost, P.cyan, {a: env * tFound, glow: 16, main: true});
  drawGlowDot(g, s2[0], s2[1], 13 * pulseBoost, P.gold, {a: env * tFound, glow: 16, main: true});
  drawGlowDot(g, s3[0], s3[1], 16 * pulseBoost, P.green, {a: env * tFound, glow: 20, main: true});
  drawRing(g, s3[0], s3[1], 26, P.green, {st: 2.0, a: env * tFound * 0.72, glow: 8});

  safeText(g, 'Tokenization', s1[0], s1[1] + 44, 23, 'anchor', {color: P.cyan, a: env * tFound, weight: 700});
  safeText(g, 'Autoregressive Loss', s2[0], s2[1] + 44, 23, 'anchor', {color: P.gold, a: env * tFound, weight: 700});
  safeText(g, 'Causal Transformer', s3[0], s3[1] + 48, 24, 'anchor', {color: P.green, a: env * tFound, weight: 700});

  // ---------------- TOP-RIGHT ARC: Systems ML on GPUs (Simran) ----------------
  const sysHub: Point = [1455, 225];
  if (tSys > 0.004) {
    const sa = env * tSys;
    g.bezier([s3[0] + 18, s3[1] - 18], [970, 320], [1160, 225], [sysHub[0] - 30, sysHub[1]], P.gold, {
      st: 3.4,
      a: sa * 0.92,
      t: tSys,
      arrow: true,
      glow: 12,
      main: true,
    });
    drawGlowDot(g, sysHub[0], sysHub[1], 15, P.gold, {a: sa, glow: 18, main: true});
    drawRing(g, sysHub[0], sysHub[1], 26, P.gold, {st: 2.2, a: sa * 0.8, glow: 10});

    // Subtle GPU core array motif beside destination star
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        g.data([1518 + c * 24, 198 + r * 24, 18, 18], P.gold, sa * 0.65, 0);
      }
    }
    safeText(g, 'Systems ML on GPUs', sysHub[0], 158, 28, 'anchor', {
      color: P.gold,
      a: sa,
      weight: 700,
    });
    safeText(g, 'GPU Hardware Kernel Design', sysHub[0], 274, 21, 'gloss', {
      color: P.gloss,
      a: sa * 0.9,
    });
  }

  // ---------------- LOWER-RIGHT ARC: §17.4 Attention Variants ----------------
  const varHub: Point = [1155, 580];
  if (tVarArc > 0.004) {
    const va = env * tVarArc;
    g.bezier([s3[0] + 24, s3[1]], [915, 580], [1005, 580], [varHub[0] - 20, varHub[1]], P.cyan, {
      st: 3.4,
      a: va * 0.92,
      t: tVarArc,
      arrow: true,
      glow: 12,
      main: true,
    });
    drawGlowDot(g, varHub[0], varHub[1], 12, P.cyan, {a: va, glow: 14, main: true});
    safeText(g, '§17.4 Attention Variants', varHub[0] - 28, 496, 24, 'anchor', {
      color: P.cyan,
      a: va,
      weight: 700,
    });
  }

  // Four radiating variant stars
  const variants: [Point, string, string, string, number][] = [
    [[1485, 420], 'MQA · GQA', 'KV Compression', P.cyan, tMqa],
    [[1650, 545], 'Sliding Window', 'Bounded Memory', P.green, tSwa],
    [[1485, 670], 'QK-Norm', 'Logit Stability', P.gold, tQkn],
    [[1650, 770], 'Sparse MoE', 'Conditional MLP', P.purple, tMoe],
  ];
  for (const [pt, title, sub, col, tv] of variants) {
    if (tv > 0.004) {
      const a = env * tv;
      g.bezier([varHub[0] + 12, varHub[1]], [mix(varHub[0], pt[0], 0.55), varHub[1]], [mix(varHub[0], pt[0], 0.55), pt[1]], [pt[0] - 16, pt[1]], col, {
        st: 2.6,
        a: a * 0.85,
        t: tv,
        arrow: true,
        glow: 8,
        main: true,
      });
      drawGlowDot(g, pt[0], pt[1], 11, col, {a, glow: 14, main: true});
      safeText(g, title, pt[0] + 20, pt[1] - 6, 23, 'anchor', {
        color: col,
        a,
        align: 'left',
        weight: 700,
      });
      safeText(g, sub, pt[0] + 20, pt[1] + 22, 20, 'gloss', {
        color: P.gloss,
        a: a * 0.9,
        align: 'left',
      });
    }
  }
}

const scenes: Record<string, Draw> = {
  s51_residual_and_norm_block: paintS51,
  s52_prenorm_vs_postnorm: paintS52,
  s53_full_transformer_pipeline: paintS53,
  s54_quadratic_compute_cost: paintS54,
  s55_quadratic_memory_wall: paintS55,
  s56_flashattention_streaming: paintS56,
  s57_decoding_kv_memory_and_gpu_util: paintS57,
  s58_transformer_architecture_plate: paintS58,
  s59_efficiency_vs_expressivity_tradeoff: paintS59,
  s60_bridge_to_systems_and_variants: paintS60,
};

export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
