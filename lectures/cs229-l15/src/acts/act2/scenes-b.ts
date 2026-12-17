// CS229 L15 Act 2 (Scenes s16..s20): Transformer Black Box (Fig 17.1), Causal Indexing, Softmax Simplex, Coordinate Readout & Two Faces.
// 100% Pure English True 3B1B v4 Canvas: zero CJK, zero g.glass, zero camera jitter, zero text clutter.
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  drawBracket,
  drawCross,
  drawGlowDot,
  drawRing,
  onAt,
  phaseSwap,
} from '../../kit';
import {
  drawArrow3D,
  drawEmbeddingStrip,
  drawLogitColumn,
  drawStageBox,
  drawTokenNode,
  tex,
} from './helpers';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// s16: Transformer Black-Box Interface (Crisp 3B1B Figure 17.1 on #000000)
// ---------------------------------------------------------------------------
function s16TransformerBlackBoxInterface(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tEmb = onAt(b, 510, 64);
  const tBox = onAt(b, 1085, 60);
  const tOut = onAt(b, 1605, 66);
  const tDim = onAt(b, 2140, 52);

  g.text('Black-Box Interface · Fig. 17.1', 960, 72, 24, 'anchor', {
    color: P.gloss,
    a: intro * 0.9,
  });
  if (tDim > 0.01) {
    g.tex(`u_t \\in \\mathbb{R}^{|\\mathcal{V}|}`, 1680, 74, 32, 'formula', {
      color: P.cyan,
      a: intro * onAt(b, 2130, 16),
      write: tDim,
      glow: 8,
    });
  }

  const cols: readonly {
    x: number;
    tok: string;
    emb: string;
    logit: string;
    isEllipsis?: boolean;
    isBos?: boolean;
    seed: number;
  }[] = [
    {x: 330, tok: tex('x_0 = \\bot'), emb: tex('e_{x_0}'), logit: tex('u_1'), isBos: true, seed: 0},
    {x: 645, tok: tex('x_1'), emb: tex('e_{x_1}'), logit: tex('u_2'), seed: 1},
    {x: 960, tok: tex('x_2'), emb: tex('e_{x_2}'), logit: tex('u_3'), seed: 2},
    {x: 1275, tok: tex('\\cdots'), emb: tex('\\cdots'), logit: tex('\\cdots'), isEllipsis: true, seed: 3},
    {x: 1580, tok: tex('x_T'), emb: tex('e_{x_T}'), logit: tex('u_{T+1}'), seed: 4},
  ];

  const monoX = 205;
  const monoY = 372;
  const monoW = 1510;
  const monoH = 204;
  g.poly(
    [
      [monoX + 18, monoY - 14],
      [monoX + monoW + 18, monoY - 14],
      [monoX + monoW, monoY],
      [monoX, monoY],
    ],
    {fill: P.cyan, line: P.cyan, st: 1.4, a: intro * 0.45, fillAlpha: 0.14, main: false},
  );
  g.poly(
    [
      [monoX + monoW, monoY],
      [monoX + monoW + 18, monoY - 14],
      [monoX + monoW + 18, monoY + monoH - 14],
      [monoX + monoW, monoY + monoH],
    ],
    {fill: P.purple, line: P.cyan, st: 1.4, a: intro * 0.45, fillAlpha: 0.14, main: false},
  );
  g.poly(
    [
      [monoX, monoY],
      [monoX + monoW, monoY],
      [monoX + monoW, monoY + monoH],
      [monoX, monoY + monoH],
    ],
    {fill: P.purple, line: P.cyan, st: 2.8, a: intro, fillAlpha: 0.14, glow: 10 + 6 * tBox, main: true},
  );

  const layerCount = 5;
  for (let l = 1; l < layerCount; l++) {
    const ly = monoY + (l / layerCount) * monoH;
    g.line(
      [monoX + 24, ly, monoX + monoW - 24, ly],
      P.purple,
      1.3,
      intro * mix(0.14, 0.48, tBox),
      false,
      false,
      true,
    );
  }

  g.tex('f_{\\theta}', 960, monoY + monoH * 0.46, 68, 'formula', {
    color: P.white,
    a: intro,
    write: 1,
    glow: 12,
  });
  if (tBox > 0.02) {
    g.tex(`\\theta = (\\text{Transformer Layers},\\; \\textcolor{${P.gold}}{E})`, 960, monoY + monoH - 36, 26, 'formula', {
      color: P.lightCyan,
      a: intro * tBox * 0.94,
      write: 1,
    });
  }

  const tokY = 804;
  const embY = 674;
  const logitY = 232;
  const logitH = 128;

  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    const colA = intro * mix(0.32, 1, ease((tEmb - i * 0.08) / 0.65));
    const outA = intro * mix(0.18, 1, ease((tOut - i * 0.08) / 0.65));
    const accent = c.isBos ? P.gold : P.cyan;

    if (c.isEllipsis) {
      g.tex('\\cdots', c.x, tokY, 38, 'formula', {color: P.gloss, a: colA, write: 1});
      g.tex('\\cdots', c.x, embY, 38, 'formula', {color: P.gloss, a: colA, write: 1});
      g.tex('\\cdots', c.x, logitY, 38, 'formula', {color: P.gloss, a: outA, write: 1});
      continue;
    }

    drawTokenNode(g, c.x, tokY, c.isBos ? 156 : 114, 54, c.tok, accent, {
      a: colA,
      size: 27,
      glow: c.isBos ? 10 : 4,
      main: true,
    });
    g.line([c.x, tokY - 30, c.x, embY + 26], accent, 2.2, colA * 0.88, true);

    drawEmbeddingStrip(g, c.x, embY, 150, 42, accent, c.seed, {
      cells: 6,
      a: colA,
      glow: c.isBos ? 8 : 4,
      main: true,
    });
    g.tex(c.emb, c.x + 92, embY, 24, 'formula', {
      color: accent,
      a: colA * 0.92,
      align: 'left',
      write: 1,
    });

    g.line([c.x, embY - 24, c.x, monoY + monoH + 4], accent, 2.4, colA * 0.92, true);

    const outCol = c.isBos ? P.gold : P.lightCyan;
    g.line([c.x, monoY - 4, c.x, logitY + logitH * 0.5 + 8], outCol, 2.5, outA * 0.92, true, false, false, 6 * tOut);

    drawLogitColumn(g, c.x, logitY, 56, logitH, c.seed + 2, outCol, {
      a: outA,
      glow: 8 * tOut,
      main: true,
    });
    g.tex(c.logit, c.x, logitY - logitH * 0.5 - 26, 28, 'formula', {
      color: outCol,
      a: outA,
      write: 1,
    });
  }

  g.text('Logits', 120, logitY, 24, 'anchor', {color: P.lightCyan, a: intro * tOut * 0.92});
  g.text('Embeddings', 112, embY, 23, 'anchor', {color: P.cyan, a: intro * tEmb * 0.92});
  g.text('Token IDs', 112, tokY, 23, 'anchor', {color: P.gloss, a: intro * 0.9});
}

// ---------------------------------------------------------------------------
// s17: Causal Indexing Convention (Scanning gold causal cones + blocked future)
// ---------------------------------------------------------------------------
function s17CausalIndexingConvention(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tP1 = onAt(b, 380, 54);
  const tSwap12 = onAt(b, 960, 62);
  const tSwap23 = onAt(b, 1420, 64);
  const tBlock = onAt(b, 1980, 56);
  const tBert = onAt(b, 2290, 58);

  const [p1Out, p2In] = phaseSwap(tSwap12);
  const [p2Out, p3In] = phaseSwap(tSwap23);
  const w1 = tP1 * p1Out;
  const w2 = p2In * p2Out;
  const w3 = p3In;

  if (w1 > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{u_1} = f_{\\theta}(\\textcolor{${P.cyan}}{x_0}) \\quad\\longrightarrow\\quad \\text{predicts } \\textcolor{${P.green}}{x_1}`, 835, 92, 38, 'formula', {
      color: P.white,
      a: intro * w1,
      write: 1,
      glow: 6,
    });
  }
  if (w2 > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{u_2} = f_{\\theta}(\\textcolor{${P.cyan}}{x_0, x_1}) \\quad\\longrightarrow\\quad \\text{predicts } \\textcolor{${P.green}}{x_2}`, 835, 92, 38, 'formula', {
      color: P.white,
      a: intro * w2,
      write: 1,
      glow: 6,
    });
  }
  if (w3 > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{u_t} = f_{\\theta}(\\textcolor{${P.cyan}}{x_0, x_1, \\dots, x_{t-1}})`, 835, 92, 40, 'formula', {
      color: P.white,
      a: intro * w3,
      write: 1,
      glow: 8,
    });
  }

  const xs = [235, 520, 805, 1090, 1375];
  const tokLabels = [tex('x_0'), tex('x_1'), tex('x_2'), tex('x_3'), tex('x_4')];
  const outLabels = [tex('u_1'), tex('u_2'), tex('u_3'), tex('u_4'), tex('u_5')];

  const monoX = 125;
  const monoY = 345;
  const monoW = 1365;
  const monoH = 290;
  const outY = 235;
  const tokY = 768;

  g.poly(
    [
      [monoX, monoY],
      [monoX + monoW, monoY],
      [monoX + monoW, monoY + monoH],
      [monoX, monoY + monoH],
    ],
    {fill: P.purple, line: P.cyan, st: 2.5, a: intro * 0.94, fillAlpha: 0.13, main: true},
  );
  g.tex('f_{\\theta}', monoX + 54, monoY + 42, 34, 'formula', {
    color: P.gloss,
    a: intro * 0.65,
    write: 1,
  });

  const paintCone = (targetIdx: number, weight: number) => {
    if (weight <= 0.01) return;
    const tx = xs[targetIdx];
    const leftX = xs[0] - 28;
    const rightX = xs[targetIdx] + 28;
    g.poly(
      [
        [tx - 24, monoY + 6],
        [tx + 24, monoY + 6],
        [rightX, monoY + monoH - 6],
        [leftX, monoY + monoH - 6],
      ],
      {
        fill: P.cyan,
        line: P.gold,
        st: 1.6,
        a: intro * weight,
        fillAlpha: 0.14,
        main: false,
      },
    );
    for (let j = 0; j <= targetIdx; j++) {
      const sx = xs[j];
      g.bezier(
        [sx, monoY + monoH - 4],
        [sx, monoY + monoH * 0.56],
        [tx, monoY + monoH * 0.44],
        [tx, monoY + 8],
        j === targetIdx ? P.gold : P.cyan,
        {st: 3.2, a: intro * weight * 0.95, t: 1, arrow: true, glow: 10},
      );
    }
  };

  paintCone(0, w1);
  paintCone(1, w2);
  paintCone(3, w3);

  if (w3 > 0.02 && tBlock > 0.02) {
    const ba = intro * w3 * tBlock;
    const fx = xs[4];
    const tx = xs[3];
    g.bezier(
      [fx, monoY + monoH - 4],
      [fx, monoY + monoH * 0.56],
      [tx + 26, monoY + monoH * 0.44],
      [tx + 20, monoY + 12],
      P.coral,
      {st: 2.8, a: ba * 0.9, t: tBlock, dashed: true, arrow: true, glow: 8},
    );
    const midX = (fx + tx) * 0.5 + 12;
    const midY = monoY + monoH * 0.5;
    g.dot(midX, midY, 24, P.bg, ba, false);
    drawCross(g, midX, midY, 20, P.coral, {st: 4.2, a: ba, glow: 12});
    g.text('No Future Peek', midX + 18, midY + 48, 22, 'anchor', {
      color: P.coral,
      a: ba,
      weight: 700,
    });
  }

  const isOutActive = (idx: number) =>
    (idx === 0 ? w1 : 0) + (idx === 1 ? w2 : 0) + (idx === 3 ? w3 : 0);
  const isInAllowed = (idx: number) =>
    (idx <= 0 ? w1 : 0) + (idx <= 1 ? w2 : 0) + (idx <= 3 ? w3 : 0);

  for (let i = 0; i < xs.length; i++) {
    const cx = xs[i];
    const outHi = clamp(isOutActive(i));
    const inHi = clamp(isInAllowed(i));
    const isBlockedFuture = i === 4 ? w3 * tBlock : 0;

    const tokCol = isBlockedFuture > 0.5 ? P.coral : inHi > 0.25 ? P.cyan : P.axis;
    drawTokenNode(g, cx, tokY, 118, 56, tokLabels[i], tokCol, {
      a: intro * mix(0.45, 1, Math.max(inHi, isBlockedFuture)),
      size: 28,
      glow: inHi * 8 + isBlockedFuture * 8,
      main: true,
    });
    g.line([cx, tokY - 30, cx, monoY + monoH + 4], tokCol, 2.2, intro * mix(0.38, 0.92, inHi), true);

    const outCol = outHi > 0.25 ? P.gold : P.lightCyan;
    g.line([cx, monoY - 4, cx, outY + 52], outCol, 2.4, intro * mix(0.32, 0.96, outHi), true);
    drawLogitColumn(g, cx, outY, 54, 96, i + 5, outCol, {
      a: intro * mix(0.35, 1, outHi),
      glow: 12 * outHi,
      main: true,
    });
    const outLbl = i === 3 && w3 > 0.5 ? tex('u_t') : outLabels[i];
    g.tex(outLbl, cx, outY - 72, 28, 'formula', {
      color: outHi > 0.25 ? P.gold : P.gloss,
      a: intro * mix(0.45, 1, outHi),
      write: 1,
    });

    if (i === 4 && w3 > 0.1) {
      g.tex('x_t\\text{ (hidden)}', cx, 828, 22, 'formula', {
        color: P.coral,
        a: intro * w3 * tBlock,
        write: 1,
      });
    }
  }

  g.text('Causal Dependence', 805, 830, 26, 'anchor', {
    color: P.cyan,
    a: intro * 0.92,
    weight: 700,
  });

  if (tBert > 0.02) {
    const ba = intro * tBert;
    const bx = 1560;
    const cell = 38;
    const n = 5;
    const gridW = cell * n;

    const yCausal = 215;
    g.text('Causal (LM)', bx + gridW * 0.5, yCausal - 24, 22, 'anchor', {color: P.cyan, a: ba, weight: 700});
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const allow = c <= r;
        g.data(
          [bx + c * cell + 2, yCausal + r * cell + 2, cell - 4, cell - 4],
          allow ? P.cyan : P.axis,
          ba * (allow ? 0.82 : 0.16),
          0,
        );
      }
    }
    g.rect([bx, yCausal, gridW, gridW], P.cyan, 1.8, ba, true);

    const yBidi = 515;
    g.text('Bidirectional (BERT)', bx + gridW * 0.5, yBidi - 24, 22, 'anchor', {color: P.coral, a: ba, weight: 700});
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        g.data(
          [bx + c * cell + 2, yBidi + r * cell + 2, cell - 4, cell - 4],
          P.coral,
          ba * 0.58,
          0,
        );
      }
    }
    g.rect([bx, yBidi, gridW, gridW], P.coral, 1.8, ba, true);
  }
}

// ---------------------------------------------------------------------------
// s18: Logits to Softmax Simplex (Signed Logit Bars -> zoomRibbon -> 3D Simplex)
// ---------------------------------------------------------------------------
function s18LogitsToSoftmaxSimplex(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tFlex = onAt(b, 220, 360);
  const tSoftEq = onAt(b, 710, 56);
  const tRibbon = onAt(b, 1020, 64);
  const tSimplex = onAt(b, 1340, 64);
  const tPoint = onAt(b, 1520, 58);
  const tSum = onAt(b, 1740, 52);
  const tFinalEq = onAt(b, 2120, 64);

  const [eq1A, eq2A] = phaseSwap(tFinalEq);
  if (tSoftEq > 0.01 && eq1A > 0.01) {
    g.tex(`\\mathrm{softmax}(u_t)_j = \\frac{\\exp(\\textcolor{${P.cyan}}{u_{t,j}})}{\\sum_{k=1}^{|\\mathcal{V}|} \\exp(u_{t,k})}`, 960, 96, 36, 'formula', {
      color: P.white,
      a: intro * onAt(b, 695, 18) * eq1A,
      write: tSoftEq,
      glow: 6,
    });
  }
  if (eq2A > 0.01) {
    g.tex(`p_{\\theta}(x_t \\mid x_1, \\dots, x_{t-1}) = \\mathrm{softmax}\\!\\left(\\textcolor{${P.cyan}}{u_t}\\right) \\in \\textcolor{${P.green}}{\\Delta^{|\\mathcal{V}|-1}}`, 960, 96, 38, 'formula', {
      color: P.white,
      a: intro * eq2A,
      write: 1,
      glow: 8,
    });
  }

  // LEFT STAGE: Raw Real-Valued Logits Bar Chart u_t in R^{|V|}
  const lx0 = 115;
  const ly0 = 240;
  const lw = 540;
  const lh = 515;
  const zeroX = lx0 + lw * 0.52;

  drawStageBox(g, lx0, ly0, lw, lh, P.axis, {a: intro * 0.72, st: 1.8, dashed: true, main: true});
  g.line([zeroX, ly0 + 18, zeroX, ly0 + lh - 18], P.white, 2.2, intro * 0.9, false, true);
  g.tex('0', zeroX, ly0 - 18, 22, 'formula', {color: P.gloss, a: intro * 0.9, write: 1});
  g.tex('-\\infty', lx0 + 28, ly0 - 18, 22, 'formula', {color: P.coral, a: intro * 0.85, write: 1});
  g.tex('+\\infty', lx0 + lw - 28, ly0 - 18, 22, 'formula', {color: P.cyan, a: intro * 0.85, write: 1});

  const baseLogits = [3.4, -2.6, 1.9, -1.2, 2.8, -3.5, 0.7, -0.8];
  const initLogits = [1.8, -1.1, 2.4, -2.9, 1.2, -1.5, 2.2, -2.0];
  const barStep = (lh - 56) / baseLogits.length;
  for (let i = 0; i < baseLogits.length; i++) {
    const val = mix(initLogits[i], baseLogits[i], tFlex);
    const by = ly0 + 34 + i * barStep;
    const pxLen = Math.abs(val) * 48;
    const isPos = val >= 0;
    const col = isPos ? P.cyan : P.coral;
    const bx = isPos ? zeroX : zeroX - pxLen;
    g.data([bx, by, pxLen, barStep - 16], col, intro * 0.86, i === 0 || i === 4 ? 8 : 0);
    g.text(
      (val >= 0 ? '+' : '') + val.toFixed(1),
      isPos ? bx + pxLen + 10 : bx - 10,
      by + (barStep - 16) * 0.5,
      20,
      'number',
      {color: col, a: intro * 0.92, align: isPos ? 'left' : 'right'},
    );
  }
  g.text('Raw Logits', lx0 + lw * 0.5, 788, 27, 'anchor', {color: P.cyan, a: intro * 0.95, weight: 700});
  g.tex('u_t \\in \\mathbb{R}^{|\\mathcal{V}|}', lx0 + lw * 0.5, 830, 26, 'formula', {color: P.gloss, a: intro, write: 1});

  // CENTER CHANNEL: Sleek horizontal tapered Softmax funnel into the 3D simplex
  if (tRibbon > 0.01) {
    const ra = intro * tRibbon;
    const fx1 = mix(680, 1055, tRibbon);
    g.poly(
      [
        [680, 385],
        [fx1, 445],
        [fx1, 565],
        [680, 625],
      ],
      {fill: P.cyan, fill2: P.green, line: P.lightCyan, st: 1.6, a: ra, fillAlpha: 0.16, glow: 6, main: true},
    );
    g.bezier([685, 505], [815, 505], [915, 505], [1055, 505], P.gold, {
      st: 3.4,
      a: ra,
      t: tRibbon,
      arrow: true,
      glow: 10,
    });
    g.tex('\\exp(\\cdot) / Z', 865, 460, 27, 'formula', {color: P.gold, a: ra, write: 1});
    g.text('Softmax', 865, 550, 25, 'anchor', {color: P.white, a: ra, weight: 700});
  }

  // RIGHT STAGE: cinema3d 3D Probability Simplex \Delta^{|V|-1}
  const orbitT = onAt(b, 1280, 820);
  const cam = makeCam3D({
    yaw: mix(-0.78, -0.58, orbitT),
    pitch: 0.42,
    dist: 4.8,
    cx: 1465,
    cy: 472,
    scale: 1040,
    target: [0.35, 0.35, 0.32],
  });

  const simpA = intro * mix(0.28, 1, tSimplex);
  drawGrid3D(g, cam, {
    xRange: [0, 1.2],
    yRange: [0, 1.2],
    z: 0,
    stepX: 0.24,
    stepY: 0.24,
    color: P.blue,
    borderColor: P.axis,
    a: simpA * 0.25,
    borderAlpha: simpA * 0.55,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [0, 1.28],
    yRange: [0, 1.28],
    zRange: [0, 1.28],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.white,
    a: simpA * 0.85,
    st: 2.2,
    main: true,
  });

  drawSurface3D(
    g,
    cam,
    (u, v) => [u, (1 - u) * v, (1 - u) * (1 - v)],
    [0, 1],
    [0, 1],
    {
      nu: 12,
      nv: 12,
      color: P.green,
      color2: P.cyan,
      wireColor: P.lightCyan,
      wireSt: 0.8,
      a: simpA * 0.62,
      shadeStrength: 0.42,
      main: true,
    },
  );

  const v1: Vec3 = [1, 0, 0];
  const v2: Vec3 = [0, 1, 0];
  const v3: Vec3 = [0, 0, 1];
  drawCurve3D(g, cam, [v1, v2, v3, v1], P.green, {st: 3.0, a: simpA * 0.95, glow: 10, main: true});

  const s1 = cam.project([1.12, 0, 0]);
  const s2 = cam.project([0, 1.12, 0]);
  const s3 = cam.project([0, 0, 1.14]);
  if (s1.visible) g.tex('p_1 = 1', s1.x + 14, s1.y + 8, 22, 'formula', {color: P.cyan, a: simpA, align: 'left', write: 1});
  if (s2.visible) g.tex('p_2 = 1', s2.x - 14, s2.y + 8, 22, 'formula', {color: P.lightCyan, a: simpA, align: 'right', write: 1});
  if (s3.visible) g.tex('p_3 = 1', s3.x + 18, s3.y - 10, 22, 'formula', {color: P.green, a: simpA, align: 'left', write: 1});

  if (tPoint > 0.02) {
    const pVec: Vec3 = [0.58, 0.27, 0.15];
    const tip = drawArrow3D(g, cam, [0, 0, 0], pVec, P.gold, {
      st: 3.6,
      a: intro * tPoint,
      t: tPoint,
      glow: 14,
      arrow: true,
      main: true,
    });
    if (tip && tPoint > 0.85) {
      const da = intro * ease((tPoint - 0.85) / 0.15);
      drawGlowDot(g, tip[0], tip[1], 8.5, P.gold, {a: da, glow: 16});
      drawRing(g, tip[0], tip[1], 16, P.gold, {st: 2.2, a: da * 0.85, glow: 8});
      g.tex('p_{\\theta}', tip[0] + 22, tip[1] - 18, 30, 'formula', {
        color: P.gold,
        a: da,
        align: 'left',
        write: 1,
        glow: 8,
      });
    }
  }

  g.text('Probability Simplex', 1465, 742, 27, 'anchor', {color: P.green, a: simpA, weight: 700});
  if (tSum > 0.02) {
    g.tex('p_j > 0,\\quad \\sum_{j=1}^{|\\mathcal{V}|} p_j = 1', 1465, 822, 25, 'formula', {
      color: P.gold,
      a: intro * tSum,
      write: 1,
    });
  }
}

// ---------------------------------------------------------------------------
// s19: Reading Entry Probabilities (Coordinate-by-coordinate beam readout)
// ---------------------------------------------------------------------------
function s19ReadingEntryProbabilities(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tVec = onAt(b, 550, 56);
  const tC1 = onAt(b, 1040, 58);
  const tC2 = onAt(b, 1610, 58);
  const tCV = onAt(b, 1935, 58);
  const tAll = onAt(b, 2155, 60);

  g.tex(`\\mathrm{softmax}\\!\\left(f_{\\theta}(x_0, \\dots, x_{t-1})\\right) \\in [0, 1]^{|\\mathcal{V}|}`, 960, 92, 38, 'formula', {
    color: P.white,
    a: intro * onAt(b, 535, 18),
    write: tVec,
    glow: 6,
  });

  const vx = 205;
  const vy = 195;
  const vw = 370;
  const vh = 580;

  drawBracket(g, vx - 16, vy - 8, vy + vh + 8, 'left', {color: P.white, st: 3.2, a: intro, hook: 22, main: true});
  drawBracket(g, vx + vw + 16, vy - 8, vy + vh + 8, 'right', {color: P.white, st: 3.2, a: intro, hook: 22, main: true});

  const rows: readonly {
    latex: string;
    prob: number;
    y: number;
    col: string;
    active: number;
    isEllipsis?: boolean;
  }[] = [
    {latex: '1', prob: 0.042, y: vy + 64, col: P.cyan, active: tC1},
    {latex: '2', prob: 0.318, y: vy + 188, col: P.gold, active: tC2},
    {latex: '3', prob: 0.145, y: vy + 312, col: P.lightCyan, active: tAll * 0.85},
    {latex: '\\vdots', prob: 0, y: vy + 412, col: P.gloss, active: 0, isEllipsis: true},
    {latex: '|\\mathcal{V}|', prob: 0.009, y: vy + 516, col: P.green, active: tCV},
  ];

  const rowBoxH = 88;
  for (const r of rows) {
    if (r.isEllipsis) {
      g.tex('\\vdots', vx + vw * 0.5, r.y, 38, 'formula', {color: P.gloss, a: intro * 0.85, write: 1});
      continue;
    }
    const hi = Math.max(r.active, tAll);
    const boxY = r.y - rowBoxH * 0.5;
    drawStageBox(g, vx + 10, boxY, vw - 20, rowBoxH, r.col, {
      a: intro * mix(0.32, 1, hi),
      st: mix(1.6, 2.8, hi),
      glow: 10 * hi,
      main: true,
    });
    const barW = Math.max(24, (vw - 150) * (r.prob / 0.36));
    g.data([vx + 26, r.y - 16, barW, 32], r.col, intro * mix(0.28, 0.82, hi), 6 * hi);
    g.text(r.prob.toFixed(3), vx + vw - 28, r.y, 26, 'number', {
      color: hi > 0.2 ? P.white : P.gloss,
      a: intro * mix(0.55, 1, hi),
      align: 'right',
    });
    g.tex(r.latex, vx - 36, r.y, r.latex.length > 2 ? 24 : 28, 'formula', {
      color: hi > 0.2 ? r.col : P.gloss,
      a: intro * mix(0.55, 1, hi),
      align: 'right',
      write: 1,
    });
  }
  g.text('Coordinate Index', vx + vw * 0.5, 822, 25, 'anchor', {color: P.gloss, a: intro * 0.9});

  const mappings: readonly {
    fromY: number;
    toY: number;
    color: string;
    latex: string;
    prog: number;
  }[] = [
    {
      fromY: rows[0].y,
      toY: 258,
      color: P.cyan,
      latex: `p_{\\theta}(\\textcolor{${P.cyan}}{x_t = 1} \\mid x_1, \\dots, x_{t-1})`,
      prog: tC1,
    },
    {
      fromY: rows[1].y,
      toY: 422,
      color: P.gold,
      latex: `p_{\\theta}(\\textcolor{${P.gold}}{x_t = 2} \\mid x_1, \\dots, x_{t-1})`,
      prog: tC2,
    },
    {
      fromY: rows[4].y,
      toY: 688,
      color: P.green,
      latex: `p_{\\theta}(\\textcolor{${P.green}}{x_t = |\\mathcal{V}|} \\mid x_1, \\dots, x_{t-1})`,
      prog: tCV,
    },
  ];

  const cardX = 885;
  const cardW = 810;
  const cardH = 98;
  for (const m of mappings) {
    const pa = intro * mix(0.14, 1, m.prog);
    if (m.prog > 0.01) {
      g.bezier(
        [vx + vw + 26, m.fromY],
        [vx + vw + 140, m.fromY],
        [cardX - 130, m.toY],
        [cardX - 12, m.toY],
        m.color,
        {st: 3.0, a: intro * m.prog, t: m.prog, arrow: true, glow: 10},
      );
    }
    drawStageBox(g, cardX, m.toY - cardH * 0.5, cardW, cardH, m.color, {
      a: pa,
      st: 2.2,
      glow: 8 * Math.max(m.prog, tAll),
      main: true,
    });
    g.tex(m.latex, cardX + cardW * 0.5, m.toY, 34, 'formula', {
      color: P.white,
      a: pa,
      write: 1,
    });
  }
  g.tex('\\vdots', cardX + cardW * 0.5, 558, 42, 'formula', {
    color: P.gloss,
    a: intro * mix(0.2, 1, tCV),
    write: 1,
  });

  if (tAll > 0.02) {
    const aa = intro * tAll;
    drawBracket(g, cardX + cardW + 32, 206, 738, 'right', {
      color: P.gold,
      st: 3.0,
      a: aa,
      hook: 18,
      glow: 10,
      main: true,
    });
    g.text('Single Forward Pass', cardX + cardW * 0.5, 822, 27, 'anchor', {
      color: P.gold,
      a: aa,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// s20: Two Faces — Likelihood Evaluation (Training) vs Token Sampling (Inference)
// ---------------------------------------------------------------------------
function s20TwoFacesLikelihoodVsGeneration(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tTopEq = onAt(b, 170, 56);
  const tSplit = onAt(b, 710, 54);
  const tTrain = onAt(b, 935, 62);
  const tLikeGauge = onAt(b, 1345, 72);
  const tInfer = onAt(b, 1730, 62);
  const tGen1 = onAt(b, 1960, 48);
  const tGen2 = onAt(b, 2090, 48);
  const tGen3 = onAt(b, 2210, 48);

  g.tex(`p_{\\theta}(x_1, \\dots, x_T) = \\prod_{t=1}^{T} p_{\\theta}(x_t \\mid x_1, \\dots, x_{t-1})`, 960, 84, 37, 'formula', {
    color: P.white,
    a: intro * onAt(b, 155, 18),
    write: tTopEq,
    glow: 6,
  });

  const cx = 960;
  const cy = 472;
  const coreR = 96;
  const octPts: Point[] = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    octPts.push([cx + Math.cos(ang) * coreR, cy + Math.sin(ang) * coreR]);
  }
  g.poly(octPts, {
    fill: P.purple,
    line: P.white,
    st: 2.8,
    a: intro,
    fillAlpha: 0.22,
    glow: 14,
    main: true,
  });
  drawRing(g, cx, cy, coreR + 18, P.cyan, {st: 2.0, a: intro * mix(0.4, 0.9, tTrain), glow: 8});
  drawRing(g, cx, cy, coreR + 28, P.gold, {st: 2.0, a: intro * mix(0.2, 0.9, tInfer), glow: 8});
  g.tex('p_{\\theta}', cx, cy - 10, 56, 'formula', {color: P.white, a: intro, write: 1, glow: 12});
  g.tex('f_{\\theta}', cx, cy + 44, 24, 'formula', {color: P.lightCyan, a: intro * 0.85, write: 1});

  // LEFT BRANCH: Training / Likelihood Evaluation
  const lA = intro * mix(0.28, 1, tTrain);
  const lx = 88;
  const ly = 185;
  const lw = 705;
  const lh = 605;
  drawStageBox(g, lx, ly, lw, lh, P.cyan, {
    a: lA,
    st: 2.4,
    glow: 10 * tTrain,
    main: true,
  });
  g.text('Training: Likelihood', lx + lw * 0.5, ly - 24, 28, 'anchor', {
    color: P.cyan,
    a: intro * mix(0.45, 1, Math.max(tSplit, tTrain)),
    weight: 700,
  });

  const obsToks = [tex('x_1'), tex('x_2'), tex('x_3'), tex('\\cdots'), tex('x_T')];
  const obsY = 285;
  for (let i = 0; i < obsToks.length; i++) {
    const ox = lx + 82 + i * 135;
    if (i === 3) {
      g.tex('\\cdots', ox, obsY, 34, 'formula', {color: P.gloss, a: lA, write: 1});
    } else {
      drawTokenNode(g, ox, obsY, 102, 52, obsToks[i], P.cyan, {a: lA, size: 26, main: true});
      g.bezier(
        [ox, obsY + 28],
        [ox, 420],
        [cx - 180, 445],
        [cx - coreR - 22, cy - 18],
        P.cyan,
        {st: 2.0, a: lA * 0.8, t: mix(0.35, 1, tTrain), arrow: i === 2, glow: 4},
      );
    }
  }
  g.text('Observed Corpus Sequence', lx + lw * 0.5, 222, 22, 'anchor', {color: P.gloss, a: lA * 0.9});

  const gaugeY = 585;
  g.bezier(
    [cx - coreR - 22, cy + 28],
    [cx - 170, cy + 85],
    [lx + lw - 40, gaugeY],
    [lx + lw - 70, gaugeY],
    P.green,
    {st: 3.0, a: lA * mix(0.25, 1, tLikeGauge), t: mix(0.2, 1, tLikeGauge), arrow: true, glow: 10},
  );

  const gx = lx + 65;
  const gw = lw - 150;
  const gh = 48;
  g.rect([gx, gaugeY - gh * 0.5, gw, gh], P.green, 2.2, lA * 0.92, true);
  const fillW = gw * mix(0.18, 0.86, tLikeGauge);
  g.gradRect([gx + 4, gaugeY - gh * 0.5 + 4, fillW - 8, gh - 8], P.cyan, P.green, {
    dir: 'x',
    line: P.green,
    st: 1,
    a: lA * mix(0.35, 0.95, tLikeGauge),
    glow: 10 * tLikeGauge,
    main: true,
  });
  g.tex(`\\max_{\\theta}\\; p_{\\theta}(x_1, \\dots, x_T)`, lx + lw * 0.5, gaugeY + 76, 33, 'formula', {
    color: P.green,
    a: lA * mix(0.3, 1, tLikeGauge),
    write: 1,
    glow: 8,
  });
  g.text('Scalar Score', lx + lw * 0.5, gaugeY - 46, 22, 'anchor', {
    color: P.lightCyan,
    a: lA * mix(0.3, 0.95, tLikeGauge),
  });

  // RIGHT BRANCH: Inference / Autoregressive Token Sampling
  const rA = intro * mix(0.24, 1, tInfer);
  const rx = 1127;
  const ry = 185;
  const rw = 705;
  const rh = 605;
  drawStageBox(g, rx, ry, rw, rh, P.gold, {
    a: rA,
    st: 2.4,
    glow: 10 * tInfer,
    main: true,
  });
  g.text('Inference: Sampling', rx + rw * 0.5, ry - 24, 28, 'anchor', {
    color: P.gold,
    a: intro * mix(0.42, 1, Math.max(tSplit, tInfer)),
    weight: 700,
  });

  const sampleBoxX = rx + 215;
  const sampleBoxY = 360;
  const sampleBoxW = 285;
  const sampleBoxH = 92;
  drawStageBox(g, sampleBoxX, sampleBoxY, sampleBoxW, sampleBoxH, P.gold, {
    a: rA,
    st: 2.4,
    glow: 10 * tInfer,
    main: true,
  });
  g.tex('x_t \\sim p_{\\theta}(\\cdot \\mid x_{<t})', sampleBoxX + sampleBoxW * 0.5, sampleBoxY + sampleBoxH * 0.5, 27, 'formula', {
    color: P.gold,
    a: rA,
    write: 1,
  });

  g.bezier(
    [cx + coreR + 22, cy - 22],
    [cx + 185, cy - 55],
    [sampleBoxX - 65, sampleBoxY + sampleBoxH * 0.5],
    [sampleBoxX - 8, sampleBoxY + sampleBoxH * 0.5],
    P.gold,
    {st: 3.0, a: rA, t: mix(0.3, 1, tInfer), arrow: true, glow: 10},
  );

  g.bezier(
    [sampleBoxX + sampleBoxW + 6, sampleBoxY + sampleBoxH * 0.5],
    [rx + rw - 32, sampleBoxY + sampleBoxH * 0.5],
    [rx + rw - 32, 232],
    [cx + 38, 232],
    P.gold,
    {st: 2.8, a: rA * 0.92, t: mix(0.3, 1, tInfer), dashed: true, glow: 8},
  );
  g.bezier(
    [cx + 38, 232],
    [cx + 12, 232],
    [cx + 12, cy - coreR - 60],
    [cx + 22, cy - coreR - 22],
    P.gold,
    {st: 2.8, a: rA * 0.92, t: mix(0.3, 1, tInfer), arrow: true, dashed: true, glow: 8},
  );
  g.text('Autoregressive Loop', rx + rw * 0.5, 214, 22, 'anchor', {color: P.gold, a: rA * 0.95});

  const genY = 632;
  const genSpecs: readonly {x: number; latex: string; col: string; prog: number}[] = [
    {x: rx + 98, latex: 'x_0=\\bot', col: P.gold, prog: 1},
    {x: rx + 260, latex: '\\hat{x}_1', col: P.gold, prog: tGen1},
    {x: rx + 412, latex: '\\hat{x}_2', col: P.orange, prog: tGen2},
    {x: rx + 564, latex: '\\hat{x}_3', col: P.green, prog: tGen3},
  ];
  for (let i = 0; i < genSpecs.length; i++) {
    const item = genSpecs[i];
    if (item.prog <= 0.01) continue;
    const ga = rA * item.prog;
    drawTokenNode(g, item.x, genY, i === 0 ? 124 : 106, 56, item.latex, item.col, {
      a: ga,
      size: i === 0 ? 23 : 28,
      glow: 8 * item.prog,
      main: true,
    });
    if (i > 0) {
      const prevX = genSpecs[i - 1].x + (i === 1 ? 66 : 56);
      g.line([prevX, genY, item.x - 58, genY], P.gold, 2.4, ga * 0.9, true);
    }
  }
  g.text('Token-by-Token Generation', rx + rw * 0.5, 728, 24, 'anchor', {
    color: P.gloss,
    a: rA * mix(0.35, 1, tGen1),
  });
}

export const scenesB: Record<string, Draw> = {
  s16_transformer_black_box_interface: s16TransformerBlackBoxInterface,
  s17_causal_indexing_convention: s17CausalIndexingConvention,
  s18_logits_to_softmax_simplex: s18LogitsToSoftmaxSimplex,
  s19_reading_entry_probabilities: s19ReadingEntryProbabilities,
  s20_two_faces_likelihood_vs_generation: s20TwoFacesLikelihoodVsGeneration,
};
