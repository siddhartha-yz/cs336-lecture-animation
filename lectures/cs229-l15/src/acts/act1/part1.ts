// CS229 L15 · Act 1 Part 1 (s01..s05) — True 3B1B v4 Gold Standard (100% Pure English Canvas)
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  offAt,
  onAt,
  safeText,
} from '../../kit';
import {drawGrid3D, makeCam3D} from '../../cinema3d';
import {PALETTE as P} from '../../theme/palette';

export type SceneDraw = (g: Stage, b: Clock) => void;

/** Draw a sleek luminous token tile (no g.glass; uses crisp gradRect + glowing border). */
function tokenTile(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  color: string,
  fill2: string,
  a: number,
  {
    fontSize = 26,
    font = 'mono' as 'serif' | 'math' | 'mono' | 'symbol',
    glow = 0,
    textColor = P.white as string,
    main = true,
  } = {},
): void {
  if (a <= 0.005) return;
  g.gradRect([x, y, w, h], color, fill2, {
    dir: 'y',
    line: color,
    st: 2.2,
    a: a * 0.24,
    glow: glow * 0.6,
    main,
  });
  g.rect([x, y, w, h], color, 2.2, a, main, false, glow);
  g.text(label, x + w * 0.5, y + h * 0.5, fontSize, 'sample', {
    color: textColor,
    a,
    font,
    weight: 700,
  });
}

// ===========================================================================
// s01 · Autoregressive LLM Era (frames=2649, stableFrames=[1228, 2252])
// ===========================================================================
function s01AutoregressiveLlmEra(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const exit = b.exit(0.35);
  const env = intro * exit;

  // --- 3D perspective stage floor beneath the token sequence ---
  const cam = makeCam3D({
    yaw: -0.06,
    pitch: 0.44,
    dist: 6.4,
    cx: 960,
    cy: 615,
    scale: 980,
    target: [0, 0, 0],
  });
  drawGrid3D(g, cam, {
    xRange: [-3.6, 3.6],
    yRange: [-1.1, 1.3],
    z: 0,
    stepX: 0.6,
    stepY: 0.4,
    color: P.blue,
    borderColor: P.cyan,
    a: env * 0.22,
    borderAlpha: env * 0.48,
    st: 1.1,
    main: true,
  });

  // --- Upper branching paradigm timeline (Transformers -> GPT-3 / Autoregressive vs Non-Autoregressive) ---
  const treeA = env * onAt(b, 260, 48);
  const gpt3A = env * onAt(b, 1540, 42);
  const arBranchA = env * onAt(b, 1660, 44);
  const nonArA = env * onAt(b, 1840, 40) * mix(1, 0.28, onAt(b, 2040, 45));
  const arFocus = onAt(b, 2060, 45);

  const rootX = 280;
  const rootY = 205;
  const gptX = 960;
  const gptY = 148;
  const arX = 1520;
  const arY = 148;
  const nonArX = 1460;
  const nonArY = 264;

  if (treeA > 0.01) {
    // Root node
    drawGlowDot(g, rootX, rootY, 10, P.lightCyan, {a: treeA, glow: 10, main: true});
    safeText(g, 'Transformers', rootX, rootY - 34, 24, 'anchor', {
      color: P.lightCyan,
      a: treeA * 0.92,
      weight: 700,
    });

    // Upper branch to GPT-3 -> Autoregressive LLMs
    const tUpper1 = onAt(b, 340, 60);
    g.bezier(
      [rootX + 12, rootY],
      [mix(rootX, gptX, 0.45), rootY],
      [mix(rootX, gptX, 0.55), gptY],
      [gptX - 14, gptY],
      P.cyan,
      {st: mix(2.4, 3.6, arFocus), a: treeA * mix(0.65, 1, gpt3A), t: tUpper1, glow: 8 * arFocus, main: true},
    );

    // Lower dotted branch to Non-Autoregressive
    const tLower = onAt(b, 1840, 48);
    if (tLower > 0.01) {
      g.bezier(
        [rootX + 12, rootY],
        [mix(rootX, nonArX, 0.4), rootY],
        [mix(rootX, nonArX, 0.6), nonArY],
        [nonArX - 14, nonArY],
        P.axis,
        {st: 2.0, a: nonArA, t: tLower, dashed: true},
      );
      drawRing(g, nonArX, nonArY, 9, P.axis, {st: 2.2, a: nonArA, glow: 0});
      safeText(g, 'Non-Autoregressive', nonArX + 24, nonArY, 21, 'gloss', {
        color: P.axis,
        a: nonArA,
        align: 'left',
      });
    }
  }

  if (gpt3A > 0.01) {
    drawGlowDot(g, gptX, gptY, 11, P.gold, {a: gpt3A, glow: 14, main: true});
    safeText(g, 'GPT-3', gptX, gptY - 34, 24, 'anchor', {
      color: P.gold,
      a: gpt3A,
      weight: 700,
    });
  }

  if (arBranchA > 0.01) {
    const tUpper2 = onAt(b, 1680, 48);
    g.bezier(
      [gptX + 14, gptY],
      [mix(gptX, arX, 0.45), gptY],
      [mix(gptX, arX, 0.55), arY],
      [arX - 14, arY],
      P.cyan,
      {st: mix(2.8, 4.0, arFocus), a: arBranchA, t: tUpper2, arrow: true, glow: 12 * arFocus, main: true},
    );
    drawGlowDot(g, arX, arY, 12, P.cyan, {a: arBranchA, glow: 16, main: true});
    safeText(g, 'Autoregressive LLMs', arX, arY - 36, 26, 'anchor', {
      color: P.white,
      a: arBranchA,
      weight: 700,
    });
  }

  // --- Center-lower glowing autoregressive token chain x_1 -> x_2 -> ... -> x_t ---
  const tokens = [
    {latex: 'x_1', x: 250, arrive: 120},
    {latex: 'x_2', x: 520, arrive: 340},
    {latex: 'x_3', x: 790, arrive: 600},
    {latex: 'x_4', x: 1060, arrive: 920},
    {latex: 'x_5', x: 1330, arrive: 2370},
    {latex: 'x_t', x: 1640, arrive: 2475},
  ] as const;
  const chainY = 555;
  const nodeR = 40;

  // Subtle horizontal sequence spine connecting active tokens
  for (let i = 0; i < tokens.length - 1; i++) {
    const cur = tokens[i];
    const nxt = tokens[i + 1];
    const segT = onAt(b, nxt.arrive - 24, 34);
    if (segT > 0.01) {
      const isEllipsis = i === tokens.length - 2;
      g.line(
        [cur.x + nodeR + 8, chainY, mix(cur.x + nodeR + 8, nxt.x - nodeR - 8, segT), chainY],
        P.lightCyan,
        2.4,
        env * 0.72 * segT,
        !isEllipsis && segT > 0.7,
        true,
        isEllipsis,
        4,
      );
    }
  }

  // Sweeping cyan conditioning arcs from every preceding token to each arriving token
  for (let dst = 1; dst < tokens.length; dst++) {
    const dstTok = tokens[dst];
    const arcProg = onAt(b, dstTok.arrive + 8, 44);
    if (arcProg <= 0.01) continue;
    const isHighlightDst = dst >= 4 ? onAt(b, dstTok.arrive, 36) : 0.45;
    for (let src = 0; src < dst; src++) {
      const srcTok = tokens[src];
      const span = dstTok.x - srcTok.x;
      const lift = 68 + span * 0.145;
      const p0: Point = [srcTok.x, chainY - nodeR - 6];
      const p1: Point = [dstTok.x, chainY - nodeR - 6];
      const c1: Point = [srcTok.x + span * 0.26, chainY - nodeR - lift];
      const c2: Point = [dstTok.x - span * 0.26, chainY - nodeR - lift];
      const col = dst === tokens.length - 1 ? P.gold : P.cyan;
      const baseA = dst >= 4 ? mix(0.32, 0.85, isHighlightDst) : 0.42;
      g.bezier(p0, c1, c2, p1, col, {
        st: dst === tokens.length - 1 ? 2.8 : 2.0,
        a: env * baseA * arcProg,
        t: arcProg,
        arrow: src === dst - 1 || dst === tokens.length - 1,
        glow: dst === tokens.length - 1 ? 10 : 4,
        main: true,
      });
    }
  }

  // Draw glowing token nodes and probability spires
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const a = env * onAt(b, tok.arrive, 36);
    if (a <= 0.01) continue;
    const isLast = i === tokens.length - 1;
    const col = isLast ? P.gold : P.cyan;
    const spireH = (isLast ? 86 : 42 + (i % 3) * 16) * a;

    // Vertical luminous probability bar rising gently behind/below node
    g.gradRect([tok.x - 14, chainY + nodeR + 18, 28, spireH], col, P.blue, {
      dir: 'y',
      line: col,
      st: 1.4,
      a: a * 0.55,
      glow: isLast ? 12 : 5,
      main: true,
    });

    // Crisp hollow glowing circle + dark velvet interior disc
    g.dot(tok.x, chainY, nodeR, P.bg, a, false, 0);
    drawRing(g, tok.x, chainY, nodeR, col, {
      st: isLast ? 3.8 : 2.8,
      a,
      glow: isLast ? 16 : 8,
      main: true,
    });
    g.tex(tok.latex, tok.x, chainY, 34, 'formula', {
      color: isLast ? P.gold : P.white,
      a,
    });
  }

  // --- Bottom-center conditional equation (writes 2145..2195, finished well before stableFrame 2252) ---
  const eqWrite = onAt(b, 2145, 50);
  if (eqWrite > 0.01) {
    g.tex(`p(\\textcolor{${P.gold}}{x_t} \\mid \\textcolor{${P.cyan}}{x_1, x_2, \\dots, x_{t-1}})`, 960, 782, 44, 'formula', {
      a: env,
      write: eqWrite,
      glow: 6,
    });
  }

  // Sparse right-side caption label during final beat
  const oneByOneA = env * onAt(b, 2370, 36);
  safeText(g, 'One Token at a Time', 1640, 782, 24, 'anchor', {
    color: P.gold,
    a: oneByOneA,
    align: 'center',
    weight: 700,
  });
}

// ===========================================================================
// s02 · Text to Numbers Challenge (frames=2492, stableFrames=[1174, 2118])
// ===========================================================================
function s02TextToNumbersChallenge(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const exit = b.exit(0.35);
  const env = intro * exit;

  const matrixA = env * onAt(b, 320, 48);
  const rawTextA = env * onAt(b, 840, 48);
  const prismA = env * onAt(b, 1460, 48);
  const splitA = env * onAt(b, 1610, 48);
  const idA = env * onAt(b, 1980, 48);

  // --- LEFT: Raw English character stream ---
  const rawStreamBaseA = env * mix(0.35, 1.0, onAt(b, 840, 45));
  const rawStr = 'A dog runs.';
  const charStartX = 118;
  const charStep = 38;
  const rawY = 395;

  // Subtle horizontal rail framing raw text
  g.line([100, rawY - 56, 540, rawY - 56], P.axis, 1.4, rawStreamBaseA * 0.65, false, true);
  g.line([100, rawY + 56, 540, rawY + 56], P.axis, 1.4, rawStreamBaseA * 0.65, false, true);
  safeText(g, 'Raw Text', 320, rawY - 92, 26, 'anchor', {
    color: P.lightCyan,
    a: rawStreamBaseA,
    weight: 700,
  });

  const wsHighlight = onAt(b, 1070, 36);
  const punctHighlight = onAt(b, 1125, 36);
  for (let i = 0; i < rawStr.length; i++) {
    const ch = rawStr[i];
    const cx = charStartX + i * charStep;
    const isSpace = ch === ' ';
    const isPunct = ch === '.';
    const col = isSpace
      ? P.gold
      : isPunct
        ? P.purple
        : P.white;
    const glyphA = rawStreamBaseA * (0.65 + 0.35 * onAt(b, 860 + i * 16, 24));
    if (isSpace) {
      g.dot(cx, rawY, mix(3.5, 6.5, wsHighlight), P.gold, glyphA * mix(0.45, 1, wsHighlight), false, 8 * wsHighlight);
    } else {
      g.text(ch, cx, rawY, 34, 'sample', {
        color: isPunct && punctHighlight > 0.3 ? P.purple : col,
        a: glyphA,
        font: 'mono',
        weight: 700,
      });
    }
  }
  // Tiny annotations for characters / whitespace / punctuation
  safeText(g, 'Characters · Whitespace · Punctuation', 320, rawY + 90, 20, 'gloss', {
    color: P.gloss,
    a: rawTextA * 0.85,
  });

  // --- CENTER: Geometric Tokenizer Prism ---
  const prismCx = 785;
  const prismCy = 395;
  const prismVis = env * mix(0.28, 1.0, onAt(b, 1460, 45));
  const prismPts: Point[] = [
    [prismCx, prismCy - 140],
    [prismCx + 128, prismCy + 104],
    [prismCx - 128, prismCy + 104],
  ];
  // Beam from Raw Text into Prism
  g.line([548, rawY, prismCx - 74, rawY], P.white, 3.0, prismVis * 0.85, true, true, false, 8 * prismA);

  // Translucent prism polygon + internal refraction facets
  g.poly(prismPts, {
    fill: P.cyan,
    fill2: P.blue,
    line: P.cyan,
    st: 3.0,
    a: prismVis,
    fillAlpha: 0.22,
    glow: 14 * prismA,
    main: true,
  });
  g.line([prismCx, prismCy - 140, prismCx + 20, prismCy + 104], P.lightCyan, 1.4, prismVis * 0.55);
  g.line([prismCx - 64, prismCy - 18, prismCx + 76, prismCy + 14], P.white, 1.5, prismVis * 0.5);
  safeText(g, 'Tokenizer', prismCx, prismCy + 146, 28, 'anchor', {
    color: P.cyan,
    a: prismVis,
    weight: 700,
  });

  // --- RIGHT-UPPER: 3D Numerical Tensor / Matrix Engine (lights up at 330..822 & reconnects after 1980) ---
  const cam3 = makeCam3D({
    yaw: -0.58,
    pitch: 0.36,
    dist: 5.8,
    cx: 1510,
    cy: 215,
    scale: 640,
    target: [0, 0, 0],
  });
  const matBright = matrixA * mix(1.0, 0.72, onAt(b, 1000, 50) * offAt(b, 1980, 50));
  if (matBright > 0.01) {
    // 3 stacked translucent tensor planes in 3D
    const zLevels = [-0.42, 0.0, 0.42];
    const zColors = [P.blue, P.cyan, P.green];
    for (let k = 0; k < zLevels.length; k++) {
      drawGrid3D(g, cam3, {
        xRange: [-1.25, 1.25],
        yRange: [-0.85, 0.85],
        z: zLevels[k],
        stepX: 0.5,
        stepY: 0.425,
        color: zColors[k],
        borderColor: zColors[k],
        a: matBright * 0.38,
        borderAlpha: matBright * 0.82,
        st: 1.3,
        main: true,
      });
    }
    safeText(g, 'Real-Valued Tensors', 1510, 88, 23, 'anchor', {
      color: P.green,
      a: matBright,
      weight: 700,
    });
  }

  // --- RIGHT-MIDDLE: Refracted Discrete Token Tiles -> Integer IDs ---
  const outTokens = [
    {tok: 'A', id: '32', col: P.cyan, fill2: P.blue, y: 400},
    {tok: '·dog', id: '3290', col: P.green, fill2: P.blue, y: 472},
    {tok: '·runs', id: '4539', col: P.gold, fill2: P.orange, y: 544},
    {tok: '.', id: '13', col: P.purple, fill2: P.magenta, y: 616},
  ] as const;

  for (let i = 0; i < outTokens.length; i++) {
    const it = outTokens[i];
    const rowT = onAt(b, 1615 + i * 38, 38);
    if (rowT <= 0.01) continue;
    const tileX = 1095;
    const tileW = 165;
    const tileH = 54;

    // Refracted beam from prism right face to tile
    g.bezier(
      [prismCx + 68, prismCy + (i - 1.5) * 26],
      [prismCx + 150, prismCy + (i - 1.5) * 32],
      [tileX - 75, it.y + tileH * 0.5],
      [tileX - 6, it.y + tileH * 0.5],
      it.col,
      {st: 2.4, a: env * 0.85 * rowT, t: rowT, glow: 6, main: true},
    );

    tokenTile(g, tileX, it.y, tileW, tileH, it.tok, it.col, it.fill2, env * rowT, {
      fontSize: 25,
      glow: 6,
    });

    // Integer ID badge
    const curIdA = env * onAt(b, 1980 + i * 34, 34);
    if (curIdA > 0.01) {
      const idX = 1400;
      const idW = 128;
      g.line([tileX + tileW + 10, it.y + tileH * 0.5, idX - 10, it.y + tileH * 0.5], P.gold, 2.2, curIdA * 0.85, true);
      g.rect([idX, it.y + 3, idW, tileH - 6], P.gold, 2.0, curIdA, true, false, 6);
      g.text(it.id, idX + idW * 0.5, it.y + tileH * 0.5, 26, 'number', {
        color: P.gold,
        a: curIdA,
        font: 'mono',
        weight: 700,
      });
      // Wire upward into the 3D tensor engine
      g.bezier(
        [idX + idW + 6, it.y + tileH * 0.5],
        [idX + idW + 90, it.y + tileH * 0.5],
        [1640, 360],
        [1610, 305],
        P.green,
        {st: 1.8, a: curIdA * 0.55, t: curIdA, arrow: i === 0},
      );
    }
  }

  safeText(g, 'Discrete IDs', 1464, 364, 24, 'anchor', {
    color: P.gold,
    a: idA,
    weight: 700,
  });

  // --- Bottom-center hero formal equation (writes 2240..2292, cleanly after stableFrame 2118) ---
  const eqWrite = onAt(b, 2240, 52);
  if (eqWrite > 0.01) {
    g.tex(`x = (\\textcolor{${P.cyan}}{x_1}, \\dots, \\textcolor{${P.cyan}}{x_T}), \\quad \\textcolor{${P.cyan}}{x_t} \\in \\textcolor{${P.gold}}{\\mathcal{V}}`, 960, 784, 46, 'formula', {
      a: env,
      write: eqWrite,
      glow: 6,
    });
  }
}

// ===========================================================================
// s03 · Character vs Word Tradeoff (frames=2446, stableFrames=[1150, 2079])
// ===========================================================================
function s03CharacterVsWordTradeoff(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const exit = b.exit(0.35);
  const env = intro * exit;

  // --- 2D Pareto Axes (zero enclosing boxes, pure 3B1B axes) ---
  const ax = createAxes2D({
    x0: 250,
    x1: 1680,
    y0: 760,
    y1: 145,
    xRange: [0, 10],
    yRange: [0, 10],
  });

  drawAxes2D(g, ax, {
    a: env,
    xTicks: [1.2, 5.0, 8.8],
    yTicks: [1.5, 5.0, 8.5],
    xFmt: (v) => (v < 2 ? 'Small' : v < 6 ? 'Medium' : 'Huge'),
    yFmt: (v) => (v < 2 ? 'Short' : v < 6 ? 'Mid' : 'Long'),
    gridAlpha: 0.14,
  });

  // Axis labels using g.tex for math variables
  safeText(g, 'Vocabulary', ax.x1 - 58, ax.y0 + 62, 24, 'anchor', {
    color: P.white,
    a: env,
    align: 'right',
    weight: 700,
  });
  g.tex(`|\\mathcal{V}|`, ax.x1 - 12, ax.y0 + 62, 28, 'formula', {
    color: P.gold,
    a: env,
    align: 'left',
  });
  safeText(g, 'Sequence Length', ax.x0 - 20, ax.y1 - 40, 24, 'anchor', {
    color: P.white,
    a: env,
    align: 'left',
    weight: 700,
  });
  g.tex(`T`, ax.x0 + 206, ax.y1 - 40, 28, 'formula', {
    color: P.cyan,
    a: env,
    align: 'left',
  });

  // Smooth hyperbolic Pareto curve
  const curveT = onAt(b, 140, 64);
  const pareto = (x: number) => 0.9 + 8.6 / (x + 0.35);
  drawCurve2D(g, ax, pareto, {
    xMin: 0.65,
    xMax: 9.2,
    color: P.lightCyan,
    st: 3.8,
    a: env * 0.9,
    t: curveT,
    glow: 10,
    main: true,
  });

  // --- TOP-LEFT EXTREME: Character-Level (f >= 430) ---
  const charA = env * onAt(b, 430, 44);
  const charPtX = ax.px(0.88);
  const charPtY = ax.py(pareto(0.88));
  if (charA > 0.01) {
    drawGlowDot(g, charPtX, charPtY, 12, P.cyan, {a: charA, glow: 14, main: true});
    safeText(g, 'Character-Level', charPtX + 26, charPtY - 46, 28, 'anchor', {
      color: P.cyan,
      a: charA,
      align: 'left',
      weight: 700,
    });

    // Tiny |V| formula (writes 790..836, done before stableFrame 1150)
    const tinyVWrite = onAt(b, 790, 46);
    if (tinyVWrite > 0.01) {
      g.tex(`|\\mathcal{V}| \\approx 10^2`, charPtX + 34, charPtY + 12, 30, 'formula', {
        color: P.gold,
        a: charA,
        align: 'left',
        write: tinyVWrite,
      });
    }

    // Sprawling single-letter chain exploding rightward (f >= 980)
    const explodeT = onAt(b, 980, 72);
    const chars = 'internationalization...'.split('');
    const maxBeads = chars.length;
    const beadStartX = charPtX + 292;
    const beadY = charPtY - 6;
    const beadStep = 41;
    for (let i = 0; i < maxBeads; i++) {
      const localA = clamp(explodeT * maxBeads - i);
      if (localA <= 0.02) continue;
      const bx = beadStartX + i * beadStep;
      if (bx > 1810) break;
      g.rect([bx - 16, beadY - 21, 32, 42], P.cyan, 1.8, charA * localA * 0.92, true, false, 4);
      g.text(chars[i], bx, beadY, 22, 'sample', {
        color: P.white,
        a: charA * localA,
        font: 'mono',
        weight: 700,
      });
    }
    safeText(g, 'Exploding Steps', beadStartX + 360, beadY + 46, 22, 'gloss', {
      color: P.orange,
      a: charA * onAt(b, 1080, 36),
    });
  }

  // --- BOTTOM-RIGHT EXTREME: Word-Level + Coral <UNK> Fracture (f >= 1340) ---
  const wordA = env * onAt(b, 1340, 44);
  const wordPtX = ax.px(8.7);
  const wordPtY = ax.py(pareto(8.7));
  if (wordA > 0.01) {
    drawGlowDot(g, wordPtX, wordPtY, 12, P.orange, {a: wordA, glow: 14, main: true});
    safeText(g, 'Word-Level', wordPtX - 18, wordPtY - 46, 28, 'anchor', {
      color: P.orange,
      a: wordA,
      align: 'right',
      weight: 700,
    });

    // Short 3-bead chain for common sentence
    const shortWords = ['The', 'dog', 'runs'];
    const swA = wordA * onAt(b, 1480, 38);
    for (let i = 0; i < shortWords.length; i++) {
      const wx = wordPtX - 370 + i * 96;
      const wy = wordPtY - 122;
      tokenTile(g, wx, wy, 86, 44, shortWords[i], P.orange, P.gold, swA, {
        fontSize: 21,
        glow: 4,
      });
    }

    // Towering |V| column bar on right edge
    const barH = 260 * onAt(b, 1400, 48);
    g.gradRect([wordPtX + 54, ax.y0 - barH, 48, barH], P.coral, P.orange, {
      dir: 'y',
      line: P.coral,
      st: 2.0,
      a: wordA * 0.85,
      glow: 10,
      main: true,
    });
    const hugeVWrite = onAt(b, 1420, 44);
    if (hugeVWrite > 0.01) {
      g.tex(`|\\mathcal{V}| \\gg 10^6`, wordPtX + 78, ax.y0 - barH - 28, 28, 'formula', {
        color: P.coral,
        a: wordA,
        write: hugeVWrite,
      });
    }

    // Coral <UNK> dead-end fracture (f >= 1940, completes before stableFrame 2079)
    const unkA = wordA * onAt(b, 1940, 44);
    if (unkA > 0.01) {
      const unkX = wordPtX - 240;
      const unkY = wordPtY - 226;
      // Jagged fracture bolt
      g.path(
        [
          [unkX - 100, unkY - 38],
          [unkX - 46, unkY - 10],
          [unkX - 70, unkY + 12],
          [unkX - 12, unkY + 38],
        ],
        P.coral,
        3.2,
        unkA,
        true,
        false,
        12,
      );
      g.rect([unkX + 8, unkY - 28, 134, 56], P.coral, 2.8, unkA, true, false, 14);
      g.text('<UNK>', unkX + 75, unkY, 28, 'sample', {
        color: P.coral,
        a: unkA,
        font: 'mono',
        weight: 700,
      });
      safeText(g, 'Rare Word Collapse', unkX + 75, unkY - 48, 21, 'gloss', {
        color: P.coral,
        a: unkA,
      });
    }
  }

  // --- CENTER PARETO ELBOW: Subword Sweet Spot (blooms cleanly 1995..2060, lit on stableFrame 2079) ---
  const subA = env * onAt(b, 1995, 48);
  const subX = ax.px(3.55);
  const subY = ax.py(pareto(3.55));
  if (subA > 0.01) {
    drawRing(g, subX, subY, 30, P.green, {st: 3.0, a: subA * 0.72, glow: 16, main: true});
    drawGlowDot(g, subX, subY, 14, P.green, {a: subA, glow: 18, main: true});
    g.line([subX + 24, subY - 20, subX + 94, subY - 76], P.green, 2.4, subA * 0.9, false, false, false, 8);
    safeText(g, 'Subword Sweet Spot', subX + 106, subY - 82, 30, 'anchor', {
      color: P.green,
      a: subA,
      align: 'left',
      weight: 700,
    });
    const subVWrite = onAt(b, 2010, 44);
    if (subVWrite > 0.01) {
      g.tex(`|\\mathcal{V}| \\sim 10^5`, subX + 108, subY - 40, 28, 'formula', {
        color: P.gold,
        a: subA,
        align: 'left',
        write: subVWrite,
      });
    }
  }
}

// ===========================================================================
// s04 · Compositional Generalization (frames=2729, stableFrames=[1276, 2320])
// ===========================================================================
function s04CompositionalGeneralization(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const exit = b.exit(0.35);
  const env = intro * exit;

  // --- TOP HALF: Isolated Word-Level Symbols (y = 115..350) ---
  const topDim = mix(1.0, 0.42, onAt(b, 1840, 48));
  const topA = env * topDim;
  const iso1A = topA * onAt(b, 210, 40);
  const iso2A = topA * onAt(b, 710, 40);
  const iso3A = topA * onAt(b, 890, 40);

  safeText(g, 'Isolated Symbols', 960, 86, 28, 'anchor', {
    color: P.coral,
    a: topA * onAt(b, 360, 40),
    weight: 700,
  });

  const islands = [
    {word: 'internationalization', id: 'ID 94,102', x: 140, w: 470, a: iso1A, col: P.coral},
    {word: 'internationalized', id: 'ID 41,887', x: 745, w: 430, a: iso2A, col: P.orange},
    {word: 'nation', id: 'ID 3,104', x: 1320, w: 320, a: iso3A, col: P.gold},
  ] as const;

  const isoY = 148;
  const isoH = 122;
  for (const isl of islands) {
    if (isl.a <= 0.01) continue;
    g.rect([isl.x, isoY, isl.w, isoH], isl.col, 2.6, isl.a, true, false, 8 * topDim);
    g.text(isl.word, isl.x + isl.w * 0.5, isoY + 46, 28, 'sample', {
      color: P.white,
      a: isl.a,
      font: 'mono',
      weight: 700,
    });
    g.text(isl.id, isl.x + isl.w * 0.5, isoY + 90, 21, 'number', {
      color: isl.col,
      a: isl.a * 0.88,
      font: 'mono',
    });
  }

  // Stark dashed isolation barriers & coral X crosses between islands
  const barrierA = topA * onAt(b, 690, 42);
  if (barrierA > 0.01) {
    const bx1 = 678;
    const bx2 = 1248;
    g.line([bx1, isoY - 12, bx1, isoY + isoH + 12], P.coral, 2.2, barrierA * 0.8, false, false, true);
    g.line([bx2, isoY - 12, bx2, isoY + isoH + 12], P.coral, 2.2, barrierA * 0.8, false, false, true);
    drawCross(g, bx1, isoY + isoH * 0.5, 18, P.coral, {a: barrierA, glow: 10});
    drawCross(g, bx2, isoY + isoH * 0.5, 18, P.coral, {a: barrierA, glow: 10});
  }

  // --- PHASE 1 LOWER STAGE (f = 940..1810, active at stableFrame 1276): Blocked Knowledge Transfer ---
  const p1Env = env * onAt(b, 940, 44) * offAt(b, 1770, 44);
  if (p1Env > 0.01) {
    const baseY = 668;
    const bars = [
      {cx: 375, h: 18, count: '0 seen', col: P.coral, a: p1Env},
      {cx: 960, h: 170, count: '1,000+ seen', col: P.orange, a: p1Env * onAt(b, 1050, 40)},
      {cx: 1480, h: 230, count: '10,000+ seen', col: P.gold, a: p1Env * onAt(b, 1210, 40)},
    ] as const;

    g.line([160, baseY, 1720, baseY], P.axis, 2.0, p1Env * 0.8, false, true);
    for (const bar of bars) {
      if (bar.a <= 0.01) continue;
      g.gradRect([bar.cx - 56, baseY - bar.h, 112, bar.h], bar.col, P.blue, {
        dir: 'y',
        line: bar.col,
        st: 2.0,
        a: bar.a * 0.85,
        glow: 8,
        main: true,
      });
      g.text(bar.count, bar.cx, baseY + 34, 23, 'number', {
        color: bar.col,
        a: bar.a,
        weight: 700,
      });
    }

    // Blocked transfer arcs attempting to reach internationalization
    const tryT = onAt(b, 1340, 48);
    if (tryT > 0.01) {
      g.bezier([900, 470], [770, 410], [705, 410], [678, 465], P.coral, {
        st: 2.8,
        a: p1Env * 0.85 * tryT,
        t: tryT,
        dashed: true,
      });
      g.bezier([1420, 420], [1080, 355], [760, 365], [678, 435], P.coral, {
        st: 2.8,
        a: p1Env * 0.85 * tryT,
        t: tryT,
        dashed: true,
      });
      drawCross(g, 678, 452, 22, P.coral, {a: p1Env * tryT, glow: 12, main: true});
      safeText(g, 'Zero Transfer', 678, 505, 24, 'anchor', {
        color: P.coral,
        a: p1Env * tryT,
        weight: 700,
      });
    }
  }

  // --- PHASE 2 LOWER STAGE (f >= 1824, active at stableFrame 2320): Shared Subword Building Blocks ---
  const p2Env = env * onAt(b, 1824, 48);
  if (p2Env > 0.01) {
    safeText(g, 'Shared Subwords', 960, 386, 30, 'anchor', {
      color: P.cyan,
      a: p2Env,
      weight: 700,
    });

    // Shared reusable Lego subword reservoir (row at y = 442)
    const pool = [
      {tok: 'inter', x: 260, w: 170, col: P.cyan, f2: P.blue},
      {tok: 'nation', x: 470, w: 200, col: P.gold, f2: P.orange},
      {tok: 'al', x: 710, w: 120, col: P.blue, f2: P.cyan},
      {tok: 'iz', x: 870, w: 120, col: P.purple, f2: P.magenta},
      {tok: 'ed', x: 1030, w: 120, col: P.green, f2: P.blue},
      {tok: 'ation', x: 1190, w: 170, col: P.magenta, f2: P.purple},
    ] as const;
    const poolY = 442;
    const poolH = 62;
    const poolShiftX = 150;

    for (let i = 0; i < pool.length; i++) {
      const tile = pool[i];
      const ta = p2Env * onAt(b, 1860 + i * 28, 34);
      tokenTile(g, tile.x + poolShiftX, poolY, tile.w, poolH, tile.tok, tile.col, tile.f2, ta, {
        fontSize: 26,
        glow: 10,
      });
    }

    // Reconstructed words below (y = 668..734) with luminous transfer arcs from shared subwords!
    const transferT = onAt(b, 2140, 58);
    const inferGlow = onAt(b, 2360, 48);

    // Word A: internationalization = inter + nation + al + iz + ation
    const wordAY = 682;
    const wordATiles = [
      {idx: 0, x: 115, w: 138},
      {idx: 1, x: 261, w: 158},
      {idx: 2, x: 427, w: 88},
      {idx: 3, x: 523, w: 88},
      {idx: 5, x: 619, w: 138},
    ] as const;

    // Word B: internationalized = inter + nation + al + iz + ed
    const wordBY = 682;
    const wordBTiles = [
      {idx: 0, x: 855, w: 132},
      {idx: 1, x: 995, w: 152},
      {idx: 2, x: 1155, w: 84},
      {idx: 3, x: 1247, w: 84},
      {idx: 4, x: 1339, w: 88},
    ] as const;

    // Word C: nation = nation
    const wordCY = 682;
    const wordCTiles = [{idx: 1, x: 1540, w: 180}] as const;

    const drawGroup = (
      tiles: readonly {idx: number; x: number; w: number}[],
      y: number,
      highlightUnseen: boolean,
    ) => {
      for (const t of tiles) {
        const src = pool[t.idx];
        const sx = src.x + poolShiftX + src.w * 0.5;
        const sy = poolY + poolH + 4;
        const dx = t.x + t.w * 0.5;
        const dy = y - 6;
        if (transferT > 0.01) {
          g.bezier(
            [sx, sy],
            [sx, mix(sy, dy, 0.52)],
            [dx, mix(sy, dy, 0.48)],
            [dx, dy],
            src.col,
            {
              st: highlightUnseen ? mix(2.0, 3.2, inferGlow) : 1.8,
              a: p2Env * transferT * (highlightUnseen ? mix(0.55, 0.92, inferGlow) : 0.48),
              t: transferT,
              glow: highlightUnseen ? 10 * inferGlow : 2,
              main: true,
            },
          );
        }
        tokenTile(g, t.x, y, t.w, 60, src.tok, src.col, src.f2, p2Env * onAt(b, 2060, 42), {
          fontSize: 23,
          glow: highlightUnseen ? 12 * inferGlow : 4,
        });
      }
    };

    drawGroup(wordATiles, wordAY, true);
    drawGroup(wordBTiles, wordBY, false);
    drawGroup(wordCTiles, wordCY, false);

    // Green compositional glow bracket under unseen internationalization
    if (inferGlow > 0.01) {
      g.rect([103, wordAY - 10, 666, 80], P.green, 3.0, p2Env * inferGlow, true, false, 16);
      safeText(g, 'Inferred Compositionally', 436, wordAY + 102, 23, 'anchor', {
        color: P.green,
        a: p2Env * inferGlow,
        weight: 700,
      });
    }
    safeText(g, 'Seen in Training', 1141, wordBY + 102, 21, 'gloss', {
      color: P.gloss,
      a: p2Env * transferT * 0.85,
    });
    safeText(g, 'Root Known', 1630, wordCY + 102, 21, 'gloss', {
      color: P.gold,
      a: p2Env * transferT * 0.85,
    });
  }
}

// ===========================================================================
// s05 · LLMification and Glioblastoma (frames=2618, stableFrames=[1210, 2225])
// ===========================================================================
function s05LlmificationAndGlioblastoma(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const exit = b.exit(0.35);
  const env = intro * exit;

  // =========================================================================
  // TRACK 1 (Upper): LLMification -> LLM + ification (and LL + M + ification)
  // =========================================================================
  const t1A = env * onAt(b, 140, 44);
  const t1Split = onAt(b, 890, 56);
  const t1Alt = onAt(b, 1085, 42) * offAt(b, 1295, 36);
  const t1Compose = onAt(b, 1340, 50);

  const t1Y = 175;
  const t1H = 82;

  // Background track guide line
  g.line([160, t1Y + t1H * 0.5, 1760, t1Y + t1H * 0.5], P.axis, 1.4, t1A * 0.35, false, true);

  // Smoothly parting tiles: LLM + ification
  const gap1 = mix(0, 74, t1Split);
  const llmW = 240;
  const ificW = 390;
  const total1 = llmW + ificW + gap1;
  const xLlm = 960 - total1 * 0.5;
  const xIfic = xLlm + llmW + gap1;

  // Subtle coinage tag before split
  const preSplitA = t1A * offAt(b, 880, 32);
  safeText(g, 'Post-2020 Coinage', 960, t1Y - 40, 23, 'gloss', {
    color: P.gold,
    a: preSplitA * onAt(b, 560, 36),
  });

  // Render LLM block (or split into LL + M during alt merge-table beat)
  const [solidLlmA, splitLlmA] = crossfade(t1Alt);
  if (solidLlmA > 0.01) {
    tokenTile(g, xLlm, t1Y, llmW, t1H, 'LLM', P.cyan, P.blue, t1A * solidLlmA, {
      fontSize: 34,
      glow: 10 + 10 * t1Compose,
    });
  }
  if (splitLlmA > 0.01) {
    const subGap = 18 * t1Alt;
    const llW = 128;
    const mW = llmW - llW - subGap;
    tokenTile(g, xLlm, t1Y, llW, t1H, 'LL', P.cyan, P.blue, t1A * splitLlmA, {
      fontSize: 32,
      glow: 10,
    });
    tokenTile(g, xLlm + llW + subGap, t1Y, mW, t1H, 'M', P.lightCyan, P.blue, t1A * splitLlmA, {
      fontSize: 32,
      glow: 10,
    });
    safeText(g, 'LL + M + ification', 960, t1Y - 42, 25, 'anchor', {
      color: P.lightCyan,
      a: t1A * splitLlmA,
      weight: 700,
    });
  }

  tokenTile(g, xIfic, t1Y, ificW, t1H, 'ification', P.gold, P.orange, t1A, {
    fontSize: 34,
    glow: 10 + 10 * t1Compose,
  });

  // Animated gold laser slicing bar descending at the split seam
  const slice1Vis = onAt(b, 850, 26) * offAt(b, 1020, 30);
  if (slice1Vis > 0.01) {
    const seamX = xLlm + llmW + gap1 * 0.5;
    const bladeLen = 136 * onAt(b, 855, 30);
    g.line([seamX, t1Y - 26, seamX, t1Y - 26 + bladeLen], P.gold, 4.0, env * slice1Vis, false, false, false, 16);
  }

  // Track 1 header label after split
  safeText(g, 'LLM + ification', 960, t1Y - 42, 28, 'anchor', {
    color: P.white,
    a: t1A * t1Split * (1 - t1Alt),
    weight: 700,
  });

  // Pre-learned semantic reservoirs beaming green halos upward into Track 1 (f >= 1340)
  if (t1Compose > 0.01) {
    const resY = 366;
    const r1X = xLlm + llmW * 0.5;
    const r2X = xIfic + ificW * 0.5;
    drawRing(g, r1X, resY, 26, P.green, {st: 2.8, a: env * t1Compose, glow: 14, main: true});
    drawGlowDot(g, r1X, resY, 10, P.cyan, {a: env * t1Compose, glow: 12});
    safeText(g, 'LLM Knowledge', r1X, resY + 46, 22, 'anchor', {
      color: P.green,
      a: env * t1Compose,
      weight: 700,
    });

    drawRing(g, r2X, resY, 26, P.green, {st: 2.8, a: env * t1Compose, glow: 14, main: true});
    drawGlowDot(g, r2X, resY, 10, P.gold, {a: env * t1Compose, glow: 12});
    safeText(g, 'English Suffix', r2X, resY + 46, 22, 'anchor', {
      color: P.gold,
      a: env * t1Compose,
      weight: 700,
    });

    g.bezier([r1X, resY - 28], [r1X, resY - 70], [r1X, t1Y + t1H + 40], [r1X, t1Y + t1H + 8], P.green, {
      st: 3.0,
      a: env * t1Compose * 0.9,
      t: t1Compose,
      arrow: true,
      glow: 12,
      main: true,
    });
    g.bezier([r2X, resY - 28], [r2X, resY - 70], [r2X, t1Y + t1H + 40], [r2X, t1Y + t1H + 8], P.green, {
      st: 3.0,
      a: env * t1Compose * 0.9,
      t: t1Compose,
      arrow: true,
      glow: 12,
      main: true,
    });
  }

  // =========================================================================
  // TRACK 2 (Lower): glioblastoma -> glio + blast + oma
  // Softly previewed from f=240 so both tracks form a balanced 2-tier stage;
  // illuminates to full brilliance at f=1760 and slices cleanly at f=2050..2165
  // =========================================================================
  const t2Preview = env * onAt(b, 240, 48);
  const t2Active = onAt(b, 1760, 48);
  const t2A = t2Preview * mix(0.26, 1.0, t2Active);
  const t2Split = onAt(b, 2050, 62); // finishes at 2112 << stableFrame 2225!

  const t2Y = 588;
  const t2H = 82;
  g.line([160, t2Y + t2H * 0.5, 1760, t2Y + t2H * 0.5], P.axis, 1.4, t2A * 0.45, false, true);

  const gap2 = mix(0, 56, t2Split);
  const wGlio = 225;
  const wBlast = 250;
  const wOma = 215;
  const total2 = wGlio + wBlast + wOma + gap2 * 2;
  const xGlio = 960 - total2 * 0.5;
  const xBlast = xGlio + wGlio + gap2;
  const xOma = xBlast + wBlast + gap2;

  tokenTile(g, xGlio, t2Y, wGlio, t2H, 'glio', P.cyan, P.blue, t2A, {
    fontSize: 34,
    glow: 12 * t2Active,
  });
  tokenTile(g, xBlast, t2Y, wBlast, t2H, 'blast', P.gold, P.orange, t2A, {
    fontSize: 34,
    glow: 12 * t2Active,
  });
  tokenTile(g, xOma, t2Y, wOma, t2H, 'oma', P.purple, P.magenta, t2A, {
    fontSize: 34,
    glow: 12 * t2Active,
  });

  // Two animated gold slicing bars for glioblastoma
  const slice2Vis = onAt(b, 2020, 24) * offAt(b, 2175, 28);
  if (slice2Vis > 0.01) {
    const sA = xGlio + wGlio + gap2 * 0.5;
    const sB = xBlast + wBlast + gap2 * 0.5;
    const bladeLen = 134 * onAt(b, 2025, 28);
    g.line([sA, t2Y - 24, sA, t2Y - 24 + bladeLen], P.gold, 4.0, env * slice2Vis, false, false, false, 16);
    g.line([sB, t2Y - 24, sB, t2Y - 24 + bladeLen], P.gold, 4.0, env * slice2Vis, false, false, false, 16);
  }

  safeText(g, 'glio + blast + oma', 960, t2Y - 42, 28, 'anchor', {
    color: P.white,
    a: env * t2Split,
    weight: 700,
  });

  // Root-meaning beacons beneath Track 2
  const rootGlossA = env * onAt(b, 2110, 42);
  if (rootGlossA > 0.01) {
    const rootItems = [
      {cx: xGlio + wGlio * 0.5, lbl: 'Glial Cell', col: P.cyan},
      {cx: xBlast + wBlast * 0.5, lbl: 'Precursor', col: P.gold},
      {cx: xOma + wOma * 0.5, lbl: 'Tumor', col: P.purple},
    ] as const;
    for (const r of rootItems) {
      g.line([r.cx, t2Y + t2H + 12, r.cx, t2Y + t2H + 54], r.col, 2.2, rootGlossA * 0.85, false, false, false, 6);
      drawGlowDot(g, r.cx, t2Y + t2H + 62, 7, r.col, {a: rootGlossA, glow: 10});
      safeText(g, r.lbl, r.cx, t2Y + t2H + 94, 23, 'anchor', {
        color: r.col,
        a: rootGlossA,
        weight: 700,
      });
    }
  }
}

export const part1Scenes: Record<string, SceneDraw> = {
  s01_autoregressive_llm_era: s01AutoregressiveLlmEra,
  s02_text_to_numbers_challenge: s02TextToNumbersChallenge,
  s03_character_vs_word_tradeoff: s03CharacterVsWordTradeoff,
  s04_compositional_generalization: s04CompositionalGeneralization,
  s05_llmification_and_glioblastoma: s05LlmificationAndGlioblastoma,
};
