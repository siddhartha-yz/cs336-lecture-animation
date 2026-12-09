// CS229-L15 Act 4 (Part 1: s31..s35) — True 3B1B v4 Pure-English Canvas
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  SAFE,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawGlowDot,
  drawRing,
  offAt,
  onAt,
  safeText,
  windowAt,
} from '../../kit';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

const TOKEN_COLORS = [P.cyan, P.gold, P.green, P.purple, P.orange] as const;

function drawMatrixGrid(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  rows: number,
  cols: number,
  fill: string,
  fill2: string,
  a: number,
  glow = 0,
): void {
  if (a <= 0.005) return;
  g.gradRect([x, y, w, h], fill, fill2, {dir: 'y', line: fill, st: 2.2, a: a * 0.28, glow, main: true});
  g.rect([x, y, w, h], fill, 2.2, a * 0.92, true, false, glow * 0.6);
  for (let r = 1; r < rows; r++) {
    const ry = mix(y, y + h, r / rows);
    g.line([x + 4, ry, x + w - 4, ry], fill, 1, a * 0.34);
  }
  for (let c = 1; c < cols; c++) {
    const cx = mix(x, x + w, c / cols);
    g.line([cx, y + 4, cx, y + h - 4], fill, 1, a * 0.34);
  }
}

// ============================================================================
// s31: Alternating Self-Attention & Independent MLP Layers (2814f)
// stableFrames: [1306, 2392]
// ============================================================================
const s31: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const cols = [360, 580, 800, 1020, 1280] as const;
  const colW = 104;

  // Layer vertical geometry (bottom to top)
  const layers = [
    {kind: 'attn' as const, y: 616, h: 98, start: 230},
    {kind: 'mlp' as const, y: 472, h: 98, start: 350},
    {kind: 'attn' as const, y: 328, h: 98, start: 440},
    {kind: 'mlp' as const, y: 184, h: 98, start: 540},
  ];

  // Focus modulation:
  // 0..1160: full tower overview
  // 1160..2010: highlight MLP independent pillars, dim Attention
  // 2030..2460: highlight Attention cross-position mixing, dim MLP
  // 2460..2814: both luminous + backward auto-diff gradient wave
  const mlpFocus = windowAt(b, 1170, 2030, 42, 42);
  const attnFocus = windowAt(b, 2040, 2480, 42, 42);
  const gradPhase = onAt(b, 2480, 48);

  const attnAlpha = clamp(mix(mix(1, 0.26, mlpFocus), 1, attnFocus + gradPhase));
  const mlpAlpha = clamp(mix(mix(1, 0.26, attnFocus), 1, mlpFocus + gradPhase));

  // Vertical spine rails through all 5 token columns
  const railIn = onAt(b, 120, 54);
  for (let i = 0; i < cols.length; i++) {
    const cx = cols[i];
    g.line([cx, 780, cx, 136], P.axis, 1.8, intro * railIn * 0.42, true, false);
  }

  // Bottom token embedding vectors e_{x_0} .. e_{x_T}
  const embSpecs = [
    {latex: 'e_{x_0}'},
    {latex: 'e_{x_1}'},
    {latex: 'e_{x_2}'},
    {latex: 'e_{x_3}'},
    {latex: 'e_{x_T}'},
  ] as const;
  const outSpecs = [
    {latex: 'u_1'},
    {latex: 'u_2'},
    {latex: 'u_3'},
    {latex: 'u_4'},
    {latex: 'u_{T+1}'},
  ] as const;
  const outIn = onAt(b, 860, 56);

  for (let i = 0; i < cols.length; i++) {
    const cx = cols[i];
    const col = TOKEN_COLORS[i];
    const tokA = intro * onAt(b, 20 + i * 24, 34);
    g.gradRect([cx - 48, 762, 96, 36], col, P.blue, {dir: 'x', line: col, st: 1.8, a: tokA * 0.85, main: true});
    g.tex(embSpecs[i].latex, cx, 830, 28, 'formula', {color: col, a: tokA, write: 1});

    // Top output vectors u_1 .. u_{T+1}
    const oA = intro * outIn;
    g.gradRect([cx - 48, 102, 96, 36], col, P.lightCyan, {dir: 'x', line: col, st: 1.8, a: oA * 0.85, main: true});
    g.tex(outSpecs[i].latex, cx, 72, 28, 'formula', {color: col, a: oA, write: 1});
  }

  // Subtle ellipsis dots between col 3 and col 4
  g.dot(1136, 780, 3.2, P.gloss, intro * 0.7);
  g.dot(1152, 780, 3.2, P.gloss, intro * 0.7);
  g.dot(1168, 780, 3.2, P.gloss, intro * 0.7);
  g.dot(1136, 120, 3.2, P.gloss, intro * outIn * 0.7);
  g.dot(1152, 120, 3.2, P.gloss, intro * outIn * 0.7);
  g.dot(1168, 120, 3.2, P.gloss, intro * outIn * 0.7);

  // Draw the 4 alternating layers
  const mixWave = onAt(b, 2080, 90);
  for (let li = 0; li < layers.length; li++) {
    const L = layers[li];
    const appear = intro * onAt(b, L.start, 48);
    if (appear <= 0.005) continue;

    if (L.kind === 'attn') {
      const a = appear * attnAlpha;
      const glow = mix(4, 16, attnFocus);
      // Full-width cyan Attention chamber bridging all columns
      g.gradRect([286, L.y, 1068, L.h], P.cyan, P.blue, {
        dir: 'x',
        line: P.cyan,
        st: 2.4,
        a: a * 0.22,
        glow,
        main: true,
      });
      g.rect([286, L.y, 1068, L.h], P.cyan, 2.4, a * 0.92, true, false, glow * 0.5);

      // Criss-crossing bezier information-mixing arcs inside Attention
      const pairs: readonly [number, number][] = [
        [0, 1], [0, 2], [0, 4], [1, 3], [1, 4], [2, 0], [2, 3], [3, 4], [4, 1],
      ];
      const arcReveal = onAt(b, L.start + 30, 56);
      for (let pi = 0; pi < pairs.length; pi++) {
        const [fromIdx, toIdx] = pairs[pi];
        const x0 = cols[fromIdx];
        const x1 = cols[toIdx];
        const y0 = L.y + L.h - 10;
        const y1 = L.y + 10;
        const bend = (pi % 2 === 0 ? -1 : 1) * 22;
        const arcColor = pi % 3 === 0 ? P.lightCyan : P.cyan;
        g.bezier(
          [x0, y0],
          [mix(x0, x1, 0.35), mix(y0, y1, 0.5) + bend],
          [mix(x0, x1, 0.65), mix(y0, y1, 0.5) - bend],
          [x1, y1],
          arcColor,
          {st: mix(1.6, 2.8, attnFocus), a: a * mix(0.46, 0.88, attnFocus), t: arcReveal, glow: attnFocus * 8},
        );
      }

      // Luminous traveling fusion packets along Attention arcs when Attention is highlighted
      if (attnFocus > 0.05) {
        const travel = clamp((b.frame - 2060) / 360);
        for (let pi = 0; pi < 5; pi++) {
          const [fromIdx, toIdx] = pairs[pi];
          const u = (travel * 2.2 + pi * 0.21) % 1;
          const px = mix(cols[fromIdx], cols[toIdx], u);
          const py = mix(L.y + L.h - 12, L.y + 12, u);
          const pktFade = Math.sin(u * Math.PI);
          if (pktFade > 0.02) {
            drawGlowDot(g, px, py, 5.2, P.lightCyan, {a: a * attnFocus * mixWave * pktFade, glow: 12});
          }
        }
      }
    } else {
      const a = appear * mlpAlpha;
      const glow = mix(4, 16, mlpFocus);
      // Strictly independent gold vertical MLP pillars — zero horizontal connections!
      for (let i = 0; i < cols.length; i++) {
        const cx = cols[i];
        const px = cx - colW * 0.5;
        g.gradRect([px, L.y, colW, L.h], P.gold, P.orange, {
          dir: 'y',
          line: P.gold,
          st: 2.3,
          a: a * 0.24,
          glow,
          main: true,
        });
        g.rect([px, L.y, colW, L.h], P.gold, 2.3, a * 0.92, true, false, glow * 0.5);
        // Inner 2-layer feedforward diamond trace
        const midY = L.y + L.h * 0.5;
        g.line([cx, L.y + L.h - 12, cx - 22, midY], P.gold, 1.5, a * 0.72);
        g.line([cx, L.y + L.h - 12, cx + 22, midY], P.gold, 1.5, a * 0.72);
        g.line([cx - 22, midY, cx, L.y + 12], P.gold, 1.5, a * 0.72);
        g.line([cx + 22, midY, cx, L.y + 12], P.gold, 1.5, a * 0.72);
        g.dot(cx - 22, midY, 3.6, P.gold, a * 0.9);
        g.dot(cx + 22, midY, 3.6, P.gold, a * 0.9);
      }

      // Subtle dashed weight-sharing tie across MLP pillars during MLP focus
      const shareA = a * mlpFocus * onAt(b, 1580, 44);
      if (shareA > 0.01) {
        for (let i = 0; i < cols.length - 1; i++) {
          g.line(
            [cols[i] + colW * 0.5 + 8, L.y + L.h * 0.5, cols[i + 1] - colW * 0.5 - 8, L.y + L.h * 0.5],
            P.gold,
            1.4,
            shareA * 0.45,
            false,
            false,
            true,
          );
        }
      }
    }
  }

  // Upward sequence-length preservation flow pulses (frames 820..1150)
  const flowWin = windowAt(b, 810, 1170, 36, 36);
  if (flowWin > 0.01) {
    const prog = clamp((b.frame - 810) / 340);
    for (let i = 0; i < cols.length; i++) {
      const py = mix(760, 138, prog);
      drawGlowDot(g, cols[i], py, 6.5, TOKEN_COLORS[i], {a: intro * flowWin, glow: 14});
    }
  }

  // Right-hand side clean labels (x = 1410..1830) — strictly <= 3 words each
  const labelAttnA = intro * onAt(b, 420, 44) * mix(0.68, 1, attnFocus);
  const labelMlpA = intro * onAt(b, 610, 44) * mix(0.68, 1, mlpFocus);

  safeText(g, 'Attention: Mix Positions', 1420, 377, 26, 'anchor', {
    color: P.cyan,
    a: labelAttnA,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Attention: Mix Positions', 1420, 665, 26, 'anchor', {
    color: P.cyan,
    a: labelAttnA * 0.85,
    align: 'left',
  });

  safeText(g, 'MLP: Independent', 1420, 233, 26, 'anchor', {
    color: P.gold,
    a: labelMlpA * 0.85,
    align: 'left',
  });
  safeText(g, 'MLP: Independent', 1420, 521, 26, 'anchor', {
    color: P.gold,
    a: labelMlpA,
    align: 'left',
    weight: 700,
  });

  // Activation math callout during MLP focus (finishes writing well after 1306 and before 2392)
  const actTexA = intro * mlpFocus * onAt(b, 1450, 32);
  if (actTexA > 0.01) {
    g.tex('\\mathrm{GELU}\\,/\\,\\mathrm{SwiGLU}', 1420, 566, 26, 'formula', {
      color: P.gold,
      a: actTexA,
      align: 'left',
      write: onAt(b, 1450, 48),
    });
  }
  const sharedA = intro * mlpFocus * onAt(b, 1600, 36);
  if (sharedA > 0.01) {
    safeText(g, 'Shared Weights', 1420, 608, 22, 'gloss', {
      color: P.gloss,
      a: sharedA,
      align: 'left',
    });
  }

  // Backward auto-differentiation gradient wave (2480..2800)
  const backPulse = onAt(b, 2520, 230);
  if (gradPhase > 0.01) {
    const gy = mix(142, 768, backPulse);
    for (let i = 0; i < cols.length; i++) {
      g.line([cols[i], 142, cols[i], gy], P.magenta, 2.8, gradPhase * 0.55, false, false, false, 10);
      drawGlowDot(g, cols[i], gy, 7.2, P.coral, {a: gradPhase * (1 - 0.35 * backPulse), glow: 18});
    }
    g.line([1450, 175, 1450, mix(175, 735, backPulse)], P.coral, 3.2, gradPhase * 0.9, true, false, false, 12);
    g.tex('\\nabla_{\\theta}\\mathcal{L}', 1480, 455, 34, 'formula', {
      color: P.coral,
      a: gradPhase,
      align: 'left',
      write: onAt(b, 2520, 48),
    });
    safeText(g, 'Auto-Diff', 1480, 502, 23, 'gloss', {
      color: P.coral,
      a: gradPhase * onAt(b, 2560, 36),
      align: 'left',
    });
  }
};

// ============================================================================
// s32: Question #3 — Why Not Giant Concat MLP or Simple Average? (2527f + 180f hold)
// stableFrames: [1186, 2148]
// CRITICAL: Keep (880..1040, 770..885) 100% clean for #FFD43B countdown arc!
// ============================================================================
const s32: Draw = (g, b) => {
  const intro = b.intro(0.45);

  // Two contrasting proposal bays occupy y = 128..732, leaving y = 740..885 spotless!
  // Phase 1 (0..980): show isolated MLP failure subtly in center, then smoothly morph into
  // the two side-by-side bays before f = 1140 so f = 1186 and f = 2148 are crisp & steady.
  const isoA = intro * offAt(b, 930, 54);
  const bayA = intro * onAt(b, 990, 56);

  // --- Phase 1: Isolated per-position MLPs (0..984) ---
  if (isoA > 0.005) {
    const xs = [440, 690, 940, 1190, 1440] as const;
    const barrierIn = onAt(b, 690, 44);
    for (let i = 0; i < xs.length; i++) {
      const cx = xs[i];
      const col = TOKEN_COLORS[i];
      g.gradRect([cx - 56, 255, 112, 315], P.gold, P.orange, {
        dir: 'y',
        line: P.gold,
        st: 2.2,
        a: isoA * 0.22,
        main: true,
      });
      g.rect([cx - 56, 255, 112, 315], P.gold, 2.2, isoA * 0.88, true);
      g.line([cx, 625, cx, 210], col, 2.6, isoA * 0.85, true);
      g.tex(`h_${i + 1}`, cx, 658, 28, 'formula', {color: col, a: isoA, write: 1});
      if (i < xs.length - 1 && barrierIn > 0.01) {
        const bx = (xs[i] + xs[i + 1]) * 0.5;
        g.line([bx, 235, bx, 590], P.coral, 2.2, isoA * barrierIn * 0.78, false, false, true);
        // Clean coral X mark between isolated columns
        g.line([bx - 11, 401, bx + 11, 423], P.coral, 3.0, isoA * barrierIn, false, false, false, 8);
        g.line([bx + 11, 401, bx - 11, 423], P.coral, 3.0, isoA * barrierIn, false, false, false, 8);
      }
    }
    safeText(g, 'Isolated MLPs', 960, 152, 32, 'anchor', {
      color: P.gold,
      a: isoA,
      weight: 700,
    });
    safeText(g, 'Zero Cross-Token Flow', 960, 710, 25, 'gloss', {
      color: P.coral,
      a: isoA * barrierIn,
    });
  }

  // --- Phase 2: Two Naive Proposals Side-by-Side (990..2527 + 180f frozen hold) ---
  if (bayA > 0.005) {
    // Center divider stays above y = 720
    g.line([960, 130, 960, 720], P.axis, 1.6, bayA * 0.55, false, false, true);

    // LEFT BAY: Giant Concat MLP (x = 92..888, y = 128..728)
    const leftIn = bayA * mix(0.65, 1, onAt(b, 1380, 48));
    const concatProg = onAt(b, 1404, 66);
    const matrixIn = onAt(b, 1540, 56);
    const fracture = onAt(b, 2240, 90);

    g.rect([92, 128, 796, 600], P.coral, 2.0, leftIn * 0.55, true, false, fracture * 10);
    safeText(g, 'Giant Concat MLP', 490, 166, 30, 'anchor', {
      color: P.coral,
      a: leftIn,
      weight: 700,
    });

    // T token vectors concatenating into one massive horizontal strip
    const segW = 112;
    for (let i = 0; i < 5; i++) {
      const spreadX = 148 + i * 142;
      const concatX = 210 + i * segW;
      const sx = mix(spreadX, concatX, concatProg);
      const col = TOKEN_COLORS[i];
      g.gradRect([sx, 224, segW - mix(18, 2, concatProg), 42], col, P.blue, {
        dir: 'x',
        line: col,
        st: 1.8,
        a: leftIn * 0.88,
        main: true,
      });
    }
    // Extra "+1" token appearing when T shifts 1,000 -> 1,001 -> 10^6
    if (fracture > 0.02) {
      const extraX = mix(815, 774, fracture);
      g.gradRect([extraX, 224, 62, 42], P.coral, P.orange, {
        dir: 'x',
        line: P.coral,
        st: 2.2,
        a: leftIn * fracture,
        glow: 14,
      });
      g.tex('+1', extraX + 31, 245, 22, 'formula', {color: P.white, a: leftIn * fracture, write: 1});
    }

    // Dense tangled fan-in wires from flat strip into giant Td x Td matrix
    if (matrixIn > 0.01) {
      for (let i = 0; i < 5; i++) {
        const xTop = 266 + i * 112;
        for (let j = 0; j < 5; j++) {
          const xBot = 240 + j * 125;
          g.line([xTop, 268, xBot, 356], P.coral, 1.2, leftIn * matrixIn * 0.32);
        }
      }
      // Giant coral weight matrix block (splits slightly on fracture!)
      const splitGap = fracture * 26;
      drawMatrixGrid(g, 190, 358, 300 - splitGap * 0.5, 250, 6, 6, P.coral, P.orange, leftIn * matrixIn, fracture * 12);
      drawMatrixGrid(g, 490 + splitGap * 0.5, 358, 300 - splitGap * 0.5, 250, 6, 6, P.coral, P.orange, leftIn * matrixIn, fracture * 12);

      // Jagged crack line down the center when T changes
      if (fracture > 0.05) {
        const crack: Point[] = [
          [490, 352],
          [478, 412],
          [502, 468],
          [480, 535],
          [498, 616],
        ];
        g.path(crack, P.gold, 3.2, leftIn * fracture, false, false, 14);
      }

      g.tex(`W \\in \\mathbb{R}^{\\textcolor{${P.coral}}{Td} \\times \\textcolor{${P.coral}}{Td}}`, 490, 668, 32, 'formula', {
        color: P.white,
        a: leftIn * matrixIn,
        write: onAt(b, 1580, 48),
      });
    }

    // Length counter badge inside left bay (2250..2480)
    const lenA = leftIn * onAt(b, 2260, 36);
    if (lenA > 0.01) {
      g.tex('T:\\; 1{,}000 \\longrightarrow 10^6\\;?', 490, 312, 26, 'formula', {
        color: P.gold,
        a: lenA,
        write: onAt(b, 2260, 48),
      });
    }

    // RIGHT BAY: Simple Average (x = 1032..1828, y = 128..728)
    const rightIn = bayA * mix(0.65, 1, onAt(b, 1740, 48));
    const avgProg = onAt(b, 1775, 72);

    g.rect([1032, 128, 796, 600], P.gloss, 2.0, rightIn * 0.55, true);
    safeText(g, 'Simple Average', 1430, 166, 30, 'anchor', {
      color: P.gloss,
      a: rightIn,
      weight: 700,
    });

    // T colorful token vectors funneling down into one flat uniform gray average block
    for (let i = 0; i < 5; i++) {
      const tx = 1130 + i * 150;
      const col = TOKEN_COLORS[i];
      g.gradRect([tx - 46, 224, 92, 42], col, P.blue, {
        dir: 'x',
        line: col,
        st: 1.8,
        a: rightIn * mix(0.9, 0.55, avgProg),
        main: true,
      });
      g.bezier(
        [tx, 268],
        [tx, 355],
        [1430, 355],
        [1430, 444],
        col,
        {st: 2.2, a: rightIn * avgProg * 0.65, t: avgProg},
      );
    }

    // Flat uniform rigid gray average slab
    if (avgProg > 0.05) {
      g.gradRect([1185, 448, 490, 92], P.axis, P.gloss, {
        dir: 'x',
        line: P.gloss,
        st: 2.2,
        a: rightIn * avgProg * 0.36,
        main: true,
      });
      g.rect([1185, 448, 490, 92], P.gloss, 2.2, rightIn * avgProg * 0.9, true);
      // Equal flat sub-bars inside indicating washed-out uniformity
      for (let k = 0; k < 5; k++) {
        g.data([1215 + k * 90, 476, 66, 36], P.axis, rightIn * avgProg * 0.85);
      }
      g.tex('\\bar{h} = \\frac{1}{T}\\sum_{t=1}^{T} h_t', 1430, 616, 32, 'formula', {
        color: P.gloss,
        a: rightIn * avgProg,
        write: onAt(b, 1800, 48),
      });
      safeText(g, '0 Learned Weights', 1430, 682, 24, 'gloss', {
        color: P.axis,
        a: rightIn * onAt(b, 1870, 40),
      });
    }
  }
};

// ============================================================================
// s33: Inductive Bias & T-Independent Parameters (2713f)
// stableFrames: [1258, 2306]
// ============================================================================
const s33: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const ax = createAxes2D({
    x0: 270,
    x1: 1680,
    y0: 760,
    y1: 145,
    xRange: [0, 1],
    yRange: [0, 1],
  });

  // Coordinate stage
  drawAxes2D(g, ax, {
    a: intro,
    yGrow: onAt(b, 18, 46),
    xTicks: [0.25, 0.5, 0.75, 1.0],
    yTicks: [0.25, 0.5, 0.75, 1.0],
    xFmt: () => '',
    yFmt: () => '',
    gridAlpha: 0.16,
    axisColor: P.gloss,
    main: true,
  });

  // Clean short axis titles
  safeText(g, 'Parameter Efficiency', 975, 816, 28, 'anchor', {color: P.white, a: intro, weight: 700});
  safeText(g, 'T-Dependent', 330, 796, 21, 'gloss', {color: P.coral, a: intro * 0.9, align: 'left'});
  safeText(g, 'T-Independent', 1660, 796, 21, 'gloss', {color: P.cyan, a: intro * 0.9, align: 'right'});

  safeText(g, 'Global Routing', 246, 172, 23, 'anchor', {color: P.cyan, a: intro, align: 'right', weight: 700});
  safeText(g, 'Local', 246, 452, 22, 'gloss', {color: P.gold, a: intro * 0.85, align: 'right'});
  safeText(g, 'Rigid', 246, 738, 22, 'gloss', {color: P.gloss, a: intro * 0.85, align: 'right'});

  // 1. Giant Concat MLP (coral overflow corner: x=0.16, y=0.76)
  const mlpIn = intro * onAt(b, 300, 48);
  const mlpShift = onAt(b, 1130, 64);
  if (mlpIn > 0.01) {
    const mx = ax.px(0.16);
    const my = ax.py(0.76);
    drawRing(g, mx, my, 24, P.coral, {st: 3.0, a: mlpIn, glow: 10});
    drawGlowDot(g, mx, my, 9, P.coral, {a: mlpIn, glow: 12});
    safeText(g, 'Giant Concat MLP', mx + 38, my - 18, 26, 'anchor', {
      color: P.coral,
      a: mlpIn,
      align: 'left',
      weight: 700,
    });
    g.tex('\\mathcal{O}(T^2 d^2)', mx + 38, my + 24, 26, 'formula', {
      color: P.coral,
      a: mlpIn * onAt(b, 720, 36),
      align: 'left',
      write: onAt(b, 720, 48),
    });
    // Animated length-break indicator when T shifts 1,000 -> 1,001 (finishes before 1258)
    if (mlpShift > 0.01) {
      g.tex('T: 1{,}000 \\to 1{,}001\\;(\\text{breaks})', mx + 38, my + 66, 23, 'formula', {
        color: P.orange,
        a: mlpIn * mlpShift,
        align: 'left',
        write: onAt(b, 1130, 52),
      });
    }
  }

  // 2. Simple Average (rigid zero-param corner: x=0.84, y=0.15)
  const avgIn = intro * onAt(b, 1540, 48);
  if (avgIn > 0.01) {
    const gx = ax.px(0.84);
    const gy = ax.py(0.15);
    drawRing(g, gx, gy, 22, P.gloss, {st: 2.6, a: avgIn, glow: 6});
    drawGlowDot(g, gx, gy, 8, P.axis, {a: avgIn, glow: 6});
    safeText(g, 'Simple Average', gx - 34, gy - 16, 26, 'anchor', {
      color: P.gloss,
      a: avgIn,
      align: 'right',
      weight: 700,
    });
    safeText(g, '0 Params · Rigid', gx - 34, gy + 22, 22, 'gloss', {
      color: P.axis,
      a: avgIn * onAt(b, 1620, 36),
      align: 'right',
    });
  }

  // 3. Local CNN (mid-right: x=0.76, y=0.47) + animated narrow 3-token window glyph
  const cnnIn = intro * onAt(b, 1830, 48);
  if (cnnIn > 0.01) {
    const cx = ax.px(0.76);
    const cy = ax.py(0.47);
    drawRing(g, cx, cy, 22, P.gold, {st: 2.8, a: cnnIn, glow: 8});
    drawGlowDot(g, cx, cy, 8.5, P.gold, {a: cnnIn, glow: 10});
    safeText(g, 'Local CNN', cx - 34, cy - 18, 26, 'anchor', {
      color: P.gold,
      a: cnnIn,
      align: 'right',
      weight: 700,
    });
    safeText(g, 'Local Window', cx - 34, cy + 20, 22, 'gloss', {
      color: P.gloss,
      a: cnnIn * onAt(b, 1950, 34),
      align: 'right',
    });
    // Mini 5-dot token strip with sliding 3-dot window bracket
    const stripX = cx - 220;
    const stripY = cy + 62;
    for (let k = 0; k < 5; k++) {
      g.dot(stripX + k * 34, stripY, 4.5, P.axis, cnnIn * 0.8);
    }
    const slide = ease(clamp((b.frame - 1880) / 220));
    const winX = mix(stripX - 12, stripX + 56, slide);
    g.rect([winX, stripY - 14, 92, 28], P.gold, 2.0, cnnIn * 0.9, false);
  }

  // 4. Self-Attention Star (upper-right golden sweet spot: x=0.86, y=0.86)
  const attIn = intro * onAt(b, 2100, 52);
  if (attIn > 0.01) {
    const sx = ax.px(0.86);
    const sy = ax.py(0.86);
    // Dashed projections to both axes
    g.line([sx, sy + 32, sx, ax.y0], P.cyan, 1.8, attIn * 0.45, false, false, true);
    g.line([ax.x0, sy, sx - 32, sy], P.cyan, 1.8, attIn * 0.45, false, false, true);
    // Luminous star rings
    drawRing(g, sx, sy, 34, P.cyan, {st: 3.4, a: attIn, glow: 18});
    drawRing(g, sx, sy, 20, P.gold, {st: 2.2, a: attIn * 0.9, glow: 10});
    drawGlowDot(g, sx, sy, 10, P.cyan, {a: attIn, glow: 20, main: true});

    safeText(g, 'Self-Attention', sx - 48, sy - 24, 30, 'anchor', {
      color: P.cyan,
      a: attIn,
      align: 'right',
      weight: 700,
    });
    g.tex('|\\theta| = \\mathcal{O}(d^2)\\;\\perp\\;T', sx - 48, sy + 20, 28, 'formula', {
      color: P.gold,
      a: attIn * onAt(b, 2180, 32),
      align: 'right',
      write: onAt(b, 2180, 52),
    });

    // Mini all-to-all dynamic routing arc diagram inside upper-right quadrant (2380..2713)
    const webIn = attIn * onAt(b, 2380, 52);
    if (webIn > 0.01) {
      const wx0 = sx - 390;
      const wy = sy + 92;
      const pts: Point[] = [0, 1, 2, 3, 4].map(i => [wx0 + i * 74, wy]);
      const links: readonly [number, number][] = [[0, 4], [1, 4], [0, 2], [2, 4], [1, 3]];
      for (const [aIdx, bIdx] of links) {
        const p0 = pts[aIdx];
        const p1 = pts[bIdx];
        const arch = -22 - (bIdx - aIdx) * 10;
        g.bezier(p0, [mix(p0[0], p1[0], 0.3), wy + arch], [mix(p0[0], p1[0], 0.7), wy + arch], p1, P.cyan, {
          st: 2.2,
          a: webIn * 0.8,
          t: webIn,
          glow: 8,
        });
      }
      for (let i = 0; i < pts.length; i++) {
        drawGlowDot(g, pts[i][0], pts[i][1], 5.5, TOKEN_COLORS[i], {a: webIn, glow: 8});
      }
    }
  }
};

// ============================================================================
// s34: Single-Head Self-Attention Type Signature (2440f)
// stableFrames: [1138, 2074]
// ============================================================================
const s34: Draw = (g, b) => {
  const intro = b.intro(0.45);

  // Top type signature formula (finishes well before 1138)
  const sigIn = intro * onAt(b, 240, 32);
  g.tex(`\\operatorname{att1h}:\\; \\textcolor{${P.lightCyan}}{\\mathbb{R}^{T \\times d}} \\;\\longrightarrow\\; \\textcolor{${P.green}}{\\mathbb{R}^{T \\times d_h}}`, 960, 102, 40, 'formula', {
    color: P.white,
    a: sigIn,
    write: onAt(b, 240, 56),
  });

  // Layout geometry:
  // Left Input H^in: x = 135..515, y = 248..708 (6 rows)
  // Center Operator Chamber: x = 675..1245, y = 262..694
  // Right Output H^out: x = 1415..1755, y = 248..708 (6 rows, narrower d_h)
  const rowCount = 6;
  const rowH = 54;
  const stackProg = onAt(b, 1296, 68);
  const gapY = mix(22, 6, stackProg);
  const totalH = rowCount * rowH + (rowCount - 1) * gapY;
  const startY = 478 - totalH * 0.5;

  // Standby frames for center & right so apparatus bounds are balanced at f=1138
  const rightA = intro * mix(0.28, 1.0, onAt(b, 1650, 52));
  const centerShellA = intro * mix(0.32, 0.85, onAt(b, 1980, 48));

  // Left: Input Matrix H^in (rows h_1^in .. h_T^in)
  const inA = intro * onAt(b, 620, 48);
  const hlRow = onAt(b, 940, 42);
  for (let r = 0; r < rowCount; r++) {
    const ry = startY + r * (rowH + gapY);
    const rAppear = intro * mix(0.25, 1, onAt(b, 630 + r * 30, 36));
    const isFocusRow = r === 2;
    const fill = isFocusRow ? P.cyan : P.blue;
    const glow = isFocusRow ? hlRow * 14 : 0;
    g.gradRect([145, ry, 360, rowH], fill, P.lightCyan, {
      dir: 'x',
      line: isFocusRow ? P.white : P.lightCyan,
      st: isFocusRow ? 2.4 : 1.5,
      a: rAppear * (isFocusRow ? mix(0.45, 0.85, hlRow) : 0.38),
      glow,
      main: true,
    });
    if (r === 0) g.tex('h_1^{\\mathrm{in}}', 325, ry + rowH * 0.5, 24, 'formula', {color: P.lightCyan, a: rAppear, write: 1});
    else if (r === 2) g.tex('h_t^{\\mathrm{in}}', 325, ry + rowH * 0.5, 24, 'formula', {color: P.white, a: rAppear, write: 1});
    else if (r === 5) g.tex('h_T^{\\mathrm{in}}', 325, ry + rowH * 0.5, 24, 'formula', {color: P.lightCyan, a: rAppear, write: 1});
  }
  // Input outer brackets once stacked
  drawBracket(g, 130, startY - 8, startY + totalH + 8, 'left', {color: P.lightCyan, a: inA * mix(0.35, 1, stackProg), st: 2.8});
  drawBracket(g, 520, startY - 8, startY + totalH + 8, 'right', {color: P.lightCyan, a: inA * mix(0.35, 1, stackProg), st: 2.8});

  // Dimension label for highlighted row (1 x d) at f=1020..1280, then full H^in (T x d) at f=1430+
  const rowDimA = intro * windowAt(b, 1000, 1340, 32, 36);
  if (rowDimA > 0.01) {
    g.tex('1 \\times d', 325, startY + totalH + 56, 28, 'formula', {
      color: P.cyan,
      a: rowDimA,
      write: onAt(b, 1000, 44),
    });
  }
  const matInTexA = intro * onAt(b, 1410, 32);
  if (matInTexA > 0.01) {
    g.tex('H^{\\mathrm{in}} \\in \\mathbb{R}^{T \\times d}', 325, 782, 30, 'formula', {
      color: P.lightCyan,
      a: matInTexA,
      write: onAt(b, 1410, 48),
    });
  }
  // Vertical T tick on far left
  g.tex('T', 96, 478, 28, 'formula', {color: P.gloss, a: inA * stackProg, write: 1});
  g.tex('d', 325, 206, 28, 'formula', {color: P.gloss, a: inA, write: 1});

  // Clean flow arrows connecting Input -> Center -> Output
  const flowA = intro * onAt(b, 1650, 56);
  g.line([536, 478, 666, 478], P.lightCyan, 2.8, intro * mix(0.25, 0.9, flowA), true, false, false, 8);
  g.line([1254, 478, 1396, 478], P.green, 2.8, intro * mix(0.25, 0.9, flowA), true, false, false, 8);

  // Center: Parameterized Operator Chamber (W^Q, W^K, W^V)
  g.rect([678, 256, 564, 444], P.axis, 2.0, centerShellA, true, true);
  safeText(g, 'Single-Head att1h', 960, 224, 25, 'anchor', {color: P.gloss, a: intro * 0.9});

  const wqIn = intro * onAt(b, 2110, 46);
  const wkIn = intro * onAt(b, 2180, 46);
  const wvIn = intro * onAt(b, 2245, 46);
  const mats = [
    {x: 716, latex: 'W^Q', c1: P.cyan, c2: P.blue, a: wqIn},
    {x: 892, latex: 'W^K', c1: P.gold, c2: P.orange, a: wkIn},
    {x: 1068, latex: 'W^V', c1: P.green, c2: P.cyan, a: wvIn},
  ] as const;
  for (const m of mats) {
    const ma = Math.max(centerShellA * 0.35, m.a);
    drawMatrixGrid(g, m.x, 316, 136, 324, 5, 3, m.c1, m.c2, ma, m.a * 12);
    g.tex(m.latex, m.x + 68, 478, 34, 'formula', {color: P.white, a: Math.max(centerShellA * 0.5, m.a), write: 1});
  }
  const wDimA = intro * onAt(b, 2280, 34);
  if (wDimA > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{W^Q},\\,\\textcolor{${P.gold}}{W^K},\\,\\textcolor{${P.green}}{W^V} \\in \\mathbb{R}^{d \\times d_h}`, 960, 782, 28, 'formula', {
      color: P.white,
      a: wDimA,
      write: onAt(b, 2280, 50),
    });
  }

  // Right: Output Matrix H^out (T x d_h)
  for (let r = 0; r < rowCount; r++) {
    const ry = startY + r * (rowH + gapY);
    g.gradRect([1430, ry, 280, rowH], P.green, P.cyan, {
      dir: 'x',
      line: P.green,
      st: 1.8,
      a: rightA * 0.42,
      main: true,
    });
    if (r === 0) g.tex('h_1^{\\mathrm{out}}', 1570, ry + rowH * 0.5, 24, 'formula', {color: P.white, a: rightA, write: 1});
    else if (r === 2) g.tex('h_t^{\\mathrm{out}}', 1570, ry + rowH * 0.5, 24, 'formula', {color: P.white, a: rightA, write: 1});
    else if (r === 5) g.tex('h_T^{\\mathrm{out}}', 1570, ry + rowH * 0.5, 24, 'formula', {color: P.white, a: rightA, write: 1});
  }
  drawBracket(g, 1414, startY - 8, startY + totalH + 8, 'left', {color: P.green, a: rightA, st: 2.8});
  drawBracket(g, 1726, startY - 8, startY + totalH + 8, 'right', {color: P.green, a: rightA, st: 2.8});
  g.tex('d_h', 1570, 206, 28, 'formula', {color: P.green, a: rightA, write: 1});
  const outTexA = intro * onAt(b, 1840, 34);
  if (outTexA > 0.01) {
    g.tex('H^{\\mathrm{out}} \\in \\mathbb{R}^{T \\times d_h}', 1570, 782, 30, 'formula', {
      color: P.green,
      a: outTexA,
      write: onAt(b, 1840, 48),
    });
  }
};

// ============================================================================
// s35: Q/K/V Linear Projections — Right Multiplication (2638f)
// stableFrames: [1228, 2242]
// ============================================================================
const s35: Draw = (g, b) => {
  const intro = b.intro(0.45);

  // Top Equations 17.14-17.16 (written smoothly at 350..420, settled well before 1228)
  const eqA = intro * onAt(b, 350, 30);
  g.tex(`\\textcolor{${P.cyan}}{q_t} = h_t^{\\mathrm{in}}\\textcolor{${P.cyan}}{W^Q}, \\quad \\textcolor{${P.gold}}{k_t} = h_t^{\\mathrm{in}}\\textcolor{${P.gold}}{W^K}, \\quad \\textcolor{${P.green}}{v_t} = h_t^{\\mathrm{in}}\\textcolor{${P.green}}{W^V}`, 960, 98, 36, 'formula', {
    color: P.white,
    a: eqA,
    write: onAt(b, 350, 60),
  });

  // Left: Input Matrix H^in (5 rows, x = 110..355, y = 260..710)
  const rowCount = 5;
  const rowYs = [272, 362, 452, 542, 632] as const;
  const sweepProg = onAt(b, 1880, 310); // scans rows 0..4 across 1880..2190
  const activeSweepRow = Math.min(4, sweepProg * 4.99);

  for (let r = 0; r < rowCount; r++) {
    const ry = rowYs[r];
    const isT = r === 2;
    const sweepDist = Math.abs(r - activeSweepRow);
    const sweepBoost = sweepProg > 0.01 ? clamp(1 - sweepDist) * (1 - onAt(b, 2240, 40)) : 0;
    const hi = isT ? Math.max(onAt(b, 580, 44) * offAt(b, 1860, 36), sweepBoost) : sweepBoost;
    const [baseW, hiW] = crossfade(hi);
    if (baseW > 0.01) {
      g.gradRect([118, ry, 232, 50], P.blue, P.lightCyan, {
        dir: 'x',
        line: P.lightCyan,
        st: 1.5,
        a: intro * 0.34 * baseW,
        main: true,
      });
    }
    if (hiW > 0.01) {
      g.gradRect([118, ry, 232, 50], P.cyan, P.lightCyan, {
        dir: 'x',
        line: P.white,
        st: 2.3,
        a: intro * 0.85 * hiW,
        glow: hiW * 12,
        main: true,
      });
    }
  }
  drawBracket(g, 106, 258, 696, 'left', {color: P.lightCyan, a: intro * 0.85});
  drawBracket(g, 362, 258, 696, 'right', {color: P.lightCyan, a: intro * 0.85});
  g.tex('H^{\\mathrm{in}}', 234, 742, 30, 'formula', {color: P.lightCyan, a: intro, write: 1});

  // Extracted row vector h_t^in gliding right into the projection split point
  const glide = onAt(b, 640, 62);
  const hx = mix(118, 444, glide);
  const hy = 452;
  const hw = 256;
  const rowA = intro * onAt(b, 580, 40);
  g.gradRect([hx, hy, hw, 50], P.lightCyan, P.cyan, {
    dir: 'x',
    line: P.white,
    st: 2.4,
    a: rowA * 0.78,
    glow: 10,
    main: true,
  });
  g.tex('h_t^{\\mathrm{in}}', hx + hw * 0.5, hy + 25, 26, 'formula', {color: P.white, a: rowA, write: 1});
  g.tex('1 \\times d', hx + hw * 0.5, hy + 78, 24, 'formula', {
    color: P.lightCyan,
    a: rowA * onAt(b, 720, 36),
    write: 1,
  });

  // Right-multiplication emphasis label (960..1180)
  const rightMulA = intro * onAt(b, 940, 42);
  safeText(g, 'Right Multiplication', hx + hw * 0.5, hy - 34, 22, 'anchor', {
    color: P.gold,
    a: rightMulA,
    weight: 700,
  });

  // Three specialized projection branches: Q (top), K (mid), V (bot)
  const branches = [
    {
      y: 222,
      cy: 292,
      mat: {latex: 'W^Q'},
      vec: {latex: 'q_t'},
      seq: {latex: 'q_1 \\dots q_T'},
      c1: P.cyan,
      c2: P.blue,
      fire: onAt(b, 1248, 72),
      seqHi: windowAt(b, 2200, 2345, 24, 24),
    },
    {
      y: 416,
      cy: 486,
      mat: {latex: 'W^K'},
      vec: {latex: 'k_t'},
      seq: {latex: 'k_1 \\dots k_T'},
      c1: P.gold,
      c2: P.orange,
      fire: onAt(b, 1452, 72),
      seqHi: windowAt(b, 2340, 2490, 24, 24),
    },
    {
      y: 610,
      cy: 680,
      mat: {latex: 'W^V'},
      vec: {latex: 'v_t'},
      seq: {latex: 'v_1 \\dots v_T'},
      c1: P.green,
      c2: P.cyan,
      fire: onAt(b, 1632, 72),
      seqHi: onAt(b, 2485, 34),
    },
  ] as const;

  const stackBuild = onAt(b, 1920, 240);
  for (const br of branches) {
    const activeA = intro * mix(0.36, 1.0, br.fire);
    const glow = mix(2, 14, br.fire) + br.seqHi * 10;

    // Luminous bezier beam from h_t^in right edge into W^X
    g.bezier(
      [hx + hw + 8, hy + 25],
      [800, hy + 25],
      [810, br.cy],
      [924, br.cy],
      br.c1,
      {st: mix(2.0, 3.6, br.fire), a: activeA * 0.9, t: intro * mix(0.4, 1, br.fire), arrow: true, glow},
    );

    // Weight matrix W^Q / W^K / W^V (d x d_h)
    drawMatrixGrid(g, 938, br.y, 174, 140, 4, 3, br.c1, br.c2, activeA, glow);
    g.tex(br.mat.latex, 1025, br.cy, 32, 'formula', {color: P.white, a: activeA, write: 1});
    g.tex('d \\times d_h', 1025, br.y + 162, 20, 'formula', {color: P.gloss, a: activeA * 0.85, write: 1});

    // Output beam from W^X to output row vector / sequence
    g.line([1120, br.cy, 1266, br.cy], br.c1, mix(2.0, 3.4, br.fire), activeA * 0.92, true, false, false, glow * 0.7);

    // Single output row vector (1 x d_h) morphing into full T-row sequence stack
    const outX = 1282;
    const outW = 248;
    const singleA = activeA * offAt(b, 1940, 48);
    if (singleA > 0.01) {
      g.gradRect([outX, br.cy - 24, outW, 48], br.c1, br.c2, {
        dir: 'x',
        line: br.c1,
        st: 2.2,
        a: singleA * 0.72,
        glow,
        main: true,
      });
      g.tex(br.vec.latex, outX + outW * 0.5, br.cy, 28, 'formula', {color: P.white, a: singleA, write: 1});
    }

    // Stacked T-row output sequence (q_1..q_T, k_1..k_T, v_1..v_T)
    if (stackBuild > 0.01) {
      for (let r = 0; r < 5; r++) {
        const subA = clamp((stackBuild * 5 - r) * 1.4) * intro;
        if (subA <= 0.01) continue;
        const sy = br.y + 6 + r * 26;
        g.gradRect([outX, sy, outW, 21], br.c1, br.c2, {
          dir: 'x',
          line: br.c1,
          st: 1.4,
          a: subA * mix(0.45, 0.92, br.seqHi),
          glow: br.seqHi * 12,
          main: true,
        });
      }
      g.tex(br.seq.latex, outX + outW + 96, br.cy, 26, 'formula', {
        color: br.c1,
        a: intro * stackBuild * mix(0.75, 1, br.seqHi),
        write: 1,
      });
    }
  }

  // Right-side dimension cue for outputs
  g.tex('1 \\times d_h', 1406, 178, 24, 'formula', {
    color: P.gloss,
    a: intro * onAt(b, 1340, 40),
    write: 1,
  });
};

export const act4Part1: Record<string, Draw> = {
  s31_alternating_attention_and_mlp: s31,
  s32_why_not_giant_mlp_question: s32,
  s33_inductive_bias_and_fixed_params: s33,
  s34_single_head_type_signature: s34,
  s35_qkv_linear_projections: s35,
};
