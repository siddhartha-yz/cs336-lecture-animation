// CS229-L16 Act 5 Part 1: Scenes s41..s45 (True 3B1B v4 · Pure English Minimalist Canvas).
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {crossfade, drawGlowDot, drawRing, offAt, onAt} from '../../kit';
import {PALETTE as P} from '../../theme/palette';
import {
  drawBracketH,
  drawBracketV,
  drawCrossOut,
  drawFlowBeads,
  drawFramePanel,
  drawLlmCore,
  drawPadlock,
  drawTokenChip,
} from './helpers';

// ============================================================================
// s41 · Downstream Adaptation Problem (2894f · stable: 1348, 2460)
// ============================================================================
export function s41DownstreamAdaptation(g: Stage, b: Clock): void {
  const intro = b.intro(0.6);
  const llmIn = onAt(b, 240, 48);
  const pretrainPulse = clamp((b.frame - 318) / 240);
  const tasksIn = onAt(b, 760, 44);
  const sentIn = onAt(b, 882, 36);
  const routeIn = onAt(b, 942, 36);
  const structIn = onAt(b, 1092, 36);

  const tableFrameIn = onAt(b, 1180, 48);
  const row1In = onAt(b, 1465, 42);
  const row2In = onAt(b, 1615, 36);
  const rowNIn = onAt(b, 1680, 42);

  const queryIn = onAt(b, 1872, 48);
  const targetArrow = onAt(b, 2260, 48);

  const branchBase = onAt(b, 2450, 42);
  const iclIn = onAt(b, 2575, 42);
  const zeroIn = onAt(b, 2660, 42);
  const sftIn = onAt(b, 2765, 42);

  // Left: Pretrained Autoregressive LLM engine
  const llmX = 108;
  const llmY = 178;
  const llmW = 410;
  const llmH = 445;
  const llmA = mix(0.35, 1, llmIn) * intro;

  drawLlmCore(g, llmX, llmY, llmW, llmH, {
    color: P.cyan,
    color2: P.blue,
    a: llmA,
    layers: 6,
    glow: 12,
    formula: 'p_{\\theta}(x_{t+1} \\mid x_{1:t})',
    formulaSize: 30,
    write: onAt(b, 318, 48), // finishes at 366 << 1348
    subLabel: 'Pretrained LLM',
    subColor: P.lightCyan,
    pulse: (b.frame * 0.004) % 1,
  });

  // Subtle internet text corpus feed streams entering from left
  const corpusA = intro * llmIn * 0.72;
  if (corpusA > 0.01) {
    const feeds: readonly number[] = [258, 355, 452, 548];
    feeds.forEach((fy, idx) => {
      g.bezier([52, fy], [72, fy], [88, fy], [llmX - 6, fy], P.blue, {
        st: 1.8,
        a: corpusA * 0.65,
        arrow: true,
        t: clamp(pretrainPulse * 1.4 - idx * 0.12),
      });
    });
    g.text('Web Text', 108, 146, 22, 'anchor', {color: P.gloss, a: corpusA, align: 'left'});
  }

  // Right Upper: Downstream Labeled Pairs Table (main: true from early frame for stable geometry)
  const tblX = 760;
  const tblY = 132;
  const tblW = 1040;
  const tblH = 382;
  const tblA = intro * mix(0.28, 1, tableFrameIn);

  drawFramePanel(g, tblX, tblY, tblW, tblH, {
    borderColor: P.axis,
    accentColor: P.lightCyan,
    a: tblA,
    st: 1.8,
    tick: 18,
    main: true,
  });
  g.text('Downstream Pairs', tblX + 26, tblY + 34, 24, 'anchor', {
    color: P.lightCyan,
    a: tblA,
    align: 'left',
    weight: 700,
  });

  // Three compact downstream domain chips inside top-right header
  const chips: readonly [string, number, string, number][] = [
    ['Sentiment', tblX + 515, P.cyan, sentIn],
    ['Routing', tblX + 705, P.gold, routeIn],
    ['JSON', tblX + 895, P.green, structIn],
  ];
  chips.forEach(([txt, cx, col, tin]) => {
    const ca = intro * tasksIn * tin;
    if (ca > 0.01) {
      drawTokenChip(g, cx - 78, tblY + 14, 156, 38, col, {a: ca, fillAlpha: 0.16, st: 1.5, main: false});
      g.text(txt, cx, tblY + 33, 21, 'anchor', {color: col, a: ca});
    }
  });

  // Table column headers
  const colSplit = tblX + 520;
  g.line([tblX + 28, tblY + 72, tblX + tblW - 28, tblY + 72], P.axis, 1.4, tblA * 0.8);
  g.line([colSplit, tblY + 72, colSplit, tblY + tblH - 22], P.axis, 1.2, tblA * 0.55, false, false, true);
  g.text('Input', tblX + 260, tblY + 102, 22, 'anchor', {color: P.gloss, a: tblA * 0.9});
  g.text('Target', tblX + 780, tblY + 102, 22, 'anchor', {color: P.gloss, a: tblA * 0.9});

  // Row 1: (x_task^(1), y_task^(1))
  if (row1In > 0.01) {
    const r1y = tblY + 168;
    drawTokenChip(g, tblX + 52, r1y - 28, 416, 56, P.cyan, {a: row1In * 0.9, fillAlpha: 0.14, st: 1.6, main: false});
    drawTokenChip(g, tblX + 572, r1y - 28, 416, 56, P.green, {a: row1In * 0.9, fillAlpha: 0.14, st: 1.6, main: false});
    g.tex(`\\textcolor{${P.cyan}}{x_{\\mathrm{task}}^{(1)}}`, tblX + 260, r1y, 32, 'formula', {
      a: row1In,
      write: onAt(b, 1468, 42), // finishes 1510
    });
    g.line([tblX + 478, r1y, tblX + 562, r1y], P.gloss, 2.0, row1In * 0.85, true);
    g.tex(`\\textcolor{${P.green}}{y_{\\mathrm{task}}^{(1)}}`, tblX + 780, r1y, 32, 'formula', {
      a: row1In,
      write: onAt(b, 1555, 42), // finishes 1597
    });
  }

  // Row 2: vertical ellipsis
  if (row2In > 0.01) {
    const r2y = tblY + 240;
    g.tex('\\vdots', tblX + 260, r2y, 30, 'formula', {color: P.gloss, a: row2In * 0.85});
    g.tex('\\vdots', tblX + 780, r2y, 30, 'formula', {color: P.gloss, a: row2In * 0.85});
  }

  // Row n: (x_task^(n), y_task^(n))
  if (rowNIn > 0.01) {
    const rny = tblY + 318;
    drawTokenChip(g, tblX + 52, rny - 28, 416, 56, P.cyan, {a: rowNIn * 0.9, fillAlpha: 0.14, st: 1.6, main: false});
    drawTokenChip(g, tblX + 572, rny - 28, 416, 56, P.green, {a: rowNIn * 0.9, fillAlpha: 0.14, st: 1.6, main: false});
    g.tex(`\\textcolor{${P.cyan}}{x_{\\mathrm{task}}^{(n)}}`, tblX + 260, rny, 32, 'formula', {
      a: rowNIn,
      write: onAt(b, 1680, 42), // finishes 1722
    });
    g.line([tblX + 478, rny, tblX + 562, rny], P.gloss, 2.0, rowNIn * 0.85, true);
    g.tex(`\\textcolor{${P.green}}{y_{\\mathrm{task}}^{(n)}}`, tblX + 780, rny, 32, 'formula', {
      a: rowNIn,
      write: onAt(b, 1752, 42), // finishes 1794
    });
  }

  // Glowing Gold Test Query Row below table
  const qY = 580;
  const qA = intro * queryIn;
  if (qA > 0.01) {
    drawTokenChip(g, tblX + 52, qY - 34, 416, 68, P.gold, {
      a: qA,
      fillAlpha: 0.22,
      st: 2.4,
      glow: 12,
      main: true,
    });
    g.tex(`\\textcolor{${P.gold}}{x_{\\mathrm{test}}}`, tblX + 260, qY, 36, 'formula', {
      a: qA,
      write: onAt(b, 1938, 44), // finishes 1982
      glow: 8,
    });

    // Arrow from x_test to unknown y_test
    g.bezier([tblX + 476, qY], [tblX + 510, qY], [tblX + 530, qY], [tblX + 564, qY], P.gold, {
      st: 2.8,
      a: qA,
      t: mix(0.2, 1, targetArrow),
      arrow: true,
      glow: 10,
    });

    // Dashed target slot y_test = ?
    drawTokenChip(g, tblX + 572, qY - 34, 416, 68, P.gold, {
      a: qA,
      fillAlpha: 0,
      st: 2.2,
      dashed: true,
      glow: 8,
      main: true,
    });
    g.tex(`\\textcolor{${P.gold}}{y_{\\mathrm{test}} = \\text{?}}`, tblX + 780, qY, 34, 'formula', {
      a: qA * mix(0.45, 1, targetArrow),
      write: onAt(b, 2320, 42), // finishes 2362 << 2460
    });
  }

  // Luminous bridge curve from Pretrained LLM to Downstream Table
  const bridgeA = intro * mix(0.25, 0.9, onAt(b, 2060, 48));
  const bp0: Point = [llmX + llmW + 8, 400];
  const bc1: Point = [615, 400];
  const bc2: Point = [640, 325];
  const bp1: Point = [tblX - 10, 325];
  g.bezier(bp0, bc1, bc2, bp1, P.cyan, {st: 2.6, a: bridgeA, arrow: true, glow: 8, main: true});
  if (queryIn > 0.05) {
    g.bezier([llmX + llmW + 8, 445], [610, 445], [655, qY], [tblX + 44, qY], P.gold, {
      st: 2.8,
      a: qA * 0.9,
      arrow: true,
      glow: 10,
    });
    drawFlowBeads(g, [llmX + llmW + 8, 445], [610, 445], [655, qY], [tblX + 44, qY], b.frame * 0.008, P.gold, {
      count: 2,
      r: 5,
      a: qA * targetArrow,
    });
  }

  // Bottom: Three Translucent Adaptation Mode Arcs (y: 675..835)
  const modeBaseY = 795;
  const srcPt: Point = [llmX + llmW * 0.5, llmY + llmH + 8];
  const modes: readonly [string, number, string, number][] = [
    ['In-Context', 830, P.cyan, iclIn],
    ['Zero-Shot', 1245, P.gold, zeroIn],
    ['SFT', 1645, P.purple, sftIn],
  ];

  if (branchBase > 0.01) {
    g.text('Three Adaptation Modes', 108, 795, 24, 'anchor', {
      color: P.gloss,
      a: branchBase,
      align: 'left',
    });
  }

  modes.forEach(([title, mx, col, minA], idx) => {
    const ma = intro * branchBase * minA;
    if (ma <= 0.01) return;
    const endPt: Point = [mx, modeBaseY - 36];
    const c1: Point = [srcPt[0] + 60, 710 + idx * 14];
    const c2: Point = [mx - 120, 700 + idx * 10];
    g.bezier(srcPt, c1, c2, endPt, col, {
      st: 2.6,
      a: ma * 0.85,
      t: minA,
      arrow: true,
      glow: 8,
    });
    drawTokenChip(g, mx - 128, modeBaseY - 30, 256, 62, col, {
      a: ma,
      fillAlpha: 0.2,
      st: 2.2,
      glow: 10,
      main: true,
    });
    g.text(title, mx, modeBaseY + 1, 26, 'anchor', {color: col, a: ma, weight: 700});
  });
}

// ============================================================================
// s42 · In-Context Concatenation (2608f · stable: 1216, 2217)
// ============================================================================
export function s42InContextConcatenation(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const blocksIn = onAt(b, 140, 44);
  const headOff = offAt(b, 774, 48);
  const lockIn = onAt(b, 894, 48);
  const gradCross = onAt(b, 954, 42);
  const concatT = ease((b.frame - 1146) / 310); // smooth magnetize 1146..1456
  const ribbonBracketIn = onAt(b, 1580, 48);
  const prefillIn = onAt(b, 1866, 64);
  const gen1In = onAt(b, 2280, 42);
  const gen2In = onAt(b, 2430, 42);
  const gen3In = onAt(b, 2520, 36);

  // Top Track: Separate (x, y) blocks magnetizing into one unbroken token ribbon
  const topY = 186;
  const chipH = 78;
  const chipW = 296;

  // Unconcatenated positions vs tightly magnetized ribbon positions
  const sepX: readonly number[] = [110, 492, 874, 1340];
  const joinedX: readonly number[] = [228, 526, 824, 1122];
  const labelsTex: readonly string[] = [
    `(x^{(1)},\\, y^{(1)})`,
    `(x^{(2)},\\, y^{(2)})`,
    `(x^{(3)},\\, y^{(3)})`,
    `x_{\\mathrm{test}}`,
  ];
  const chipCols: readonly string[] = [P.cyan, P.cyan, P.cyan, P.gold];

  // Outer unbroken ribbon glow rail that crystallizes once blocks magnetize
  const ribbonGlowA = intro * ease((concatT - 0.55) / 0.45);
  if (ribbonGlowA > 0.01) {
    drawFramePanel(g, 214, topY - 12, 1218, chipH + 24, {
      borderColor: P.lightCyan,
      accentColor: P.gold,
      a: ribbonGlowA,
      st: 2.2,
      tick: 16,
      glow: 10,
      main: true,
    });
  }

  for (let i = 0; i < 4; i++) {
    const cx = mix(sepX[i], joinedX[i], concatT);
    const w = i === 3 ? (mix(360, 296, concatT)) : chipW;
    const ca = intro * mix(0.35, 1, blocksIn);
    drawTokenChip(g, cx, topY, w, chipH, chipCols[i], {
      a: ca,
      fillAlpha: 0.2,
      st: 2.2,
      glow: i === 3 ? 10 : 6,
      main: true,
    });
    g.tex(labelsTex[i], cx + w * 0.5, topY + chipH * 0.5, 30, 'formula', {
      color: i === 3 ? P.gold : P.white,
      a: ca,
    });
  }

  // Top label (crossfades from "Few-Shot Examples" to "Prompt Concatenation")
  const [lblA1, lblA2] = crossfade(concatT);
  g.text('Few-Shot Examples', 960, 124, 28, 'anchor', {color: P.lightCyan, a: intro * lblA1, weight: 700});
  g.text('Prompt Concatenation', 960, 124, 28, 'anchor', {color: P.gold, a: intro * lblA2, weight: 700});

  // Concatenated sequence bracket (x_1, ..., x_T) below ribbon
  if (ribbonBracketIn > 0.01) {
    drawBracketH(g, 228, 1418, topY + chipH + 30, 'down', {
      color: P.lightCyan,
      st: 2.2,
      a: intro * ribbonBracketIn,
      glow: 6,
    });
    g.tex(`\\textcolor{${P.lightCyan}}{(x_1, x_2, \\dots, x_T)}`, 823, topY + chipH + 68, 32, 'formula', {
      a: intro * ribbonBracketIn,
      write: onAt(b, 1650, 44), // finishes 1694 << 2217
    });
  }

  // Center-Bottom: Pretrained LLM core with frozen padlock
  const llmX = 635;
  const llmY = 478;
  const llmW = 470;
  const llmH = 290;
  drawLlmCore(g, llmX, llmY, llmW, llmH, {
    color: P.cyan,
    color2: P.blue,
    a: intro,
    layers: 5,
    glow: 10,
    formula: 'p_{\\theta}',
    formulaSize: 44,
    subLabel: 'Frozen Weights',
    subColor: P.lightCyan,
    pulse: (b.frame * 0.005) % 1,
  });

  // Transient ghost classification head fading away ("no new classification head")
  if (headOff > 0.01 && b.frame > 650) {
    const ghostA = intro * onAt(b, 680, 30) * headOff * 0.85;
    drawTokenChip(g, llmX + llmW + 34, llmY + 40, 175, 76, P.coral, {
      a: ghostA,
      fillAlpha: 0.08,
      st: 2,
      dashed: true,
      main: false,
    });
    g.text('New Head', llmX + llmW + 121, llmY + 78, 22, 'anchor', {color: P.coral, a: ghostA});
    drawCrossOut(g, llmX + llmW + 121, llmY + 78, 28, P.coral, {a: ghostA * onAt(b, 750, 26), st: 3});
  }

  // Cyan padlock over theta + zero gradient arrow ("zero steps of gradient descent")
  if (lockIn > 0.01) {
    drawPadlock(g, llmX + llmW - 58, llmY + 62, 1.05, {
      color: P.cyan,
      a: intro * lockIn,
      locked: lockIn,
      glow: 12,
    });
    g.tex(`\\textcolor{${P.cyan}}{\\Delta\\theta = 0}`, llmX + llmW * 0.5, llmY + llmH + 44, 30, 'formula', {
      a: intro * lockIn,
      write: onAt(b, 920, 42), // finishes 962 << 1216
    });
  }

  // Disabled backward gradient arrow underneath core
  if (gradCross > 0.01) {
    const gy = llmY + llmH + 44;
    const gx0 = llmX - 30;
    const gx1 = llmX - 245;
    g.bezier([gx0, gy], [gx0 - 60, gy + 16], [gx1 + 60, gy + 16], [gx1, gy - 12], P.coral, {
      st: 2.2,
      a: intro * gradCross * 0.55,
      dashed: true,
      arrow: true,
    });
    drawCrossOut(g, (gx0 + gx1) * 0.5, gy + 4, 18, P.coral, {a: intro * gradCross * 0.9, st: 3.0});
    g.tex('\\nabla_{\\theta}\\mathcal{L}', gx1 - 56, gy - 6, 26, 'formula', {
      color: P.coral,
      a: intro * gradCross * 0.65,
    });
  }

  // Prefill Ribbon sweeping concatenated prompt cleanly below (x_1..x_T) into LLM top & left mouth
  if (prefillIn > 0.01) {
    const p0: Point = [265, topY + chipH + 16];
    const c1: Point = [235, 515];
    const c2: Point = [415, 622];
    const p1: Point = [llmX - 10, 622];
    g.zoomRibbon([360, 1286, topY + chipH + 92], [llmX + 34, llmX + llmW - 34, llmY - 8], P.cyan, {
      fill2: P.blue,
      line: P.lightCyan,
      st: 1.6,
      a: intro * prefillIn * 0.56,
      fillAlpha: 0.16,
      t: prefillIn,
      main: false,
    });
    g.bezier(p0, c1, c2, p1, P.cyan, {
      st: 3.4,
      a: intro * prefillIn,
      t: prefillIn,
      arrow: true,
      glow: 12,
      main: true,
    });
    drawFlowBeads(g, p0, c1, c2, p1, b.frame * 0.01, P.gold, {count: 3, r: 6, a: intro * prefillIn});
    g.text('Prefill -> Generate', 350, 668, 25, 'anchor', {
      color: P.lightCyan,
      a: intro * prefillIn,
      weight: 700,
    });
  }

  // Right Exit: Autoregressive continuation tokens x_{T+1}, x_{T+2}, x_{T+3}
  const outY = 582;
  const outTokens: readonly [string, number, number][] = [
    ['x_{T+1}', 1218, gen1In],
    ['x_{T+2}', 1422, gen2In],
    ['x_{T+3}', 1626, gen3In],
  ];
  outTokens.forEach(([texStr, ox, tin], idx) => {
    const oa = intro * tin;
    if (oa <= 0.01) return;
    const prevX = idx === 0 ? llmX + llmW + 8 : outTokens[idx - 1][1] + 152;
    g.line([prevX, outY + 38, ox - 8, outY + 38], P.green, 2.6, oa, true, false, false, 8);
    drawTokenChip(g, ox, outY, 152, 76, P.green, {
      a: oa,
      fillAlpha: 0.24,
      st: 2.4,
      glow: 12,
      main: true,
    });
    g.tex(`\\textcolor{${P.green}}{${texStr}}`, ox + 76, outY + 38, 30, 'formula', {
      a: oa,
      glow: 6,
    });
    // Autoregressive loop-back arc over generated token
    if (idx < 2) {
      g.bezier(
        [ox + 76, outY - 8],
        [ox + 76, outY - 56],
        [ox + 220, outY - 56],
        [ox + 220, outY - 8],
        P.green,
        {st: 1.8, a: oa * 0.68, arrow: true, dashed: true},
      );
    }
  });
}

// ============================================================================
// s43 · Mystery Tilde Addition Example (2799f · stable: 1300, 2379)
// ============================================================================
export function s43MysteryTildeAddition(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const line1Q = onAt(b, 810, 44);
  const line1Tilde = onAt(b, 918, 32);
  const line1A = onAt(b, 1074, 42);

  const line2Q = onAt(b, 1194, 44);
  const line2Tilde = onAt(b, 1308, 32);
  const line2A = onAt(b, 1464, 42);

  const line3Q = onAt(b, 1630, 44);
  const line3Tilde = onAt(b, 1776, 32);
  const line3PromptA = onAt(b, 1914, 36);

  const arcsIn = onAt(b, 2154, 60);
  const plusMorph = onAt(b, 2248, 54);
  const mapBadgeIn = onAt(b, 2256, 48);
  const ans17In = onAt(b, 2364, 42);
  const ansGlow = onAt(b, 2660, 48);

  // Chalkboard-style crisp slate frame
  const bx = 175;
  const by = 122;
  const bw = 1570;
  const bh = 638;
  drawFramePanel(g, bx, by, bw, bh, {
    borderColor: P.axis,
    accentColor: P.cyan,
    a: intro,
    st: 1.8,
    tick: 22,
    main: true,
  });

  // Subtle top bar labels inside frame
  g.text('In-Context Inference', bx + 32, by + 38, 24, 'anchor', {
    color: P.lightCyan,
    a: intro,
    align: 'left',
    weight: 700,
  });
  g.text('CS229 Notes §17.6', bx + bw - 32, by + 38, 20, 'source', {
    color: P.gloss,
    a: intro * 0.85,
    align: 'right',
  });
  g.line([bx + 28, by + 68, bx + bw - 28, by + 68], P.axis, 1.2, intro * 0.65);

  // Horizontal coordinates with a spotless vertical attention channel between numbers and '~'
  const qColX = 316;
  const numRightX = 468;
  const tildeX = 636;
  const rhsX = 702;
  const ansColX = 1140;

  const y1 = 278;
  const y2 = 412;
  const y3 = 546;

  // Helper to paint one monospace prompt line with highlighted tilde operator
  const paintRow = (
    y: number,
    leftNum: string,
    rightNum: string,
    ans: string | null,
    qA: number,
    tA: number,
    aA: number,
    isTest: boolean,
  ) => {
    if (qA <= 0.01) return;
    // Row spotlight strip
    drawTokenChip(g, bx + 44, y - 42, bw - 88, 84, isTest ? P.gold : P.cyan, {
      a: qA * (isTest ? 0.88 : 0.45),
      fillAlpha: isTest ? 0.14 : 0.08,
      st: isTest ? 2.2 : 1.4,
      glow: isTest ? 8 : 0,
      main: true,
    });

    // Q: <leftNum>
    g.text('Q:', qColX, y, 42, 'sample', {color: P.gloss, a: qA, align: 'left', font: 'mono'});
    g.text(leftNum, numRightX, y, 44, 'number', {
      color: P.white,
      a: qA,
      align: 'right',
      font: 'mono',
      weight: 700,
    });

    // Tilde operator chip (smoothly dims '~' while crisp cyan '+' halo blooms!)
    const [tildeOnlyA, plusOnlyA] = crossfade(plusMorph);
    drawTokenChip(g, tildeX - 32, y - 30, 64, 60, P.gold, {
      a: qA * mix(0.35, 1, tA) * mix(1, 0.4, plusMorph),
      fillAlpha: 0.22,
      st: 2.2,
      glow: 10 * tA * tildeOnlyA,
      main: false,
    });
    g.text('~', tildeX, y + 2, 46, 'sample', {
      color: P.gold,
      a: qA * mix(0.5, 1, tA) * mix(1, 0.14, plusMorph),
      font: 'mono',
      weight: 700,
    });
    if (plusMorph > 0.01) {
      drawRing(g, tildeX, y, 36 * mix(0.7, 1.0, plusMorph), P.cyan, {
        st: 2.4,
        a: plusMorph * 0.92,
        glow: 14,
      });
      g.tex(`\\textcolor{${P.cyan}}{+}`, tildeX, y - 1, 46, 'formula', {
        a: plusOnlyA,
        glow: 14,
      });
    }

    // <rightNum> = ?
    g.text(`${rightNum} = ?`, rhsX, y, 44, 'sample', {
      color: P.white,
      a: qA,
      align: 'left',
      font: 'mono',
      weight: 700,
    });

    // A: <ans>
    if (aA > 0.01) {
      g.text('A:', ansColX, y, 42, 'sample', {color: P.gloss, a: aA, align: 'left', font: 'mono'});
      if (ans !== null) {
        drawTokenChip(g, ansColX + 82, y - 32, 134, 64, P.green, {
          a: aA,
          fillAlpha: 0.22,
          st: 2.2,
          glow: 10,
          main: false,
        });
        g.text(ans, ansColX + 149, y, 46, 'number', {
          color: P.green,
          a: aA,
          font: 'mono',
          weight: 700,
        });
      }
    }
  };

  paintRow(y1, '2', '3', '5', intro * line1Q, line1Tilde, intro * line1A, false);
  paintRow(y2, '6', '7', '13', intro * line2Q, line2Tilde, intro * line2A, false);
  paintRow(y3, '15', '2', null, intro * line3Q, line3Tilde, intro * line3PromptA, true);

  // Test line answer slot: pulsing gold cursor -> crisp green 17 (smooth dual-layer crossfade)
  if (line3PromptA > 0.01) {
    const slotX = ansColX + 82;
    const [slotGoldA, slotGreenA] = crossfade(ans17In);
    drawTokenChip(g, slotX, y3 - 32, 146, 64, P.gold, {
      a: intro * line3PromptA * slotGoldA,
      fillAlpha: 0.14,
      st: 2.4,
      dashed: true,
      glow: 8,
      main: false,
    });
    drawTokenChip(g, slotX, y3 - 32, 146, 64, P.green, {
      a: intro * line3PromptA * slotGreenA,
      fillAlpha: 0.26,
      st: 2.4,
      glow: mix(8, 16, Math.max(ans17In, ansGlow)),
      main: false,
    });

    // Smooth pulsing cursor slides to right of '17' as answer writes in
    const cursorFade = offAt(b, 2680, 48);
    const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.cos((b.frame - 1920) * 0.12));
    const cursorX = mix(slotX + 32, slotX + 122, ans17In);
    if (cursorFade > 0.01) {
      g.data([cursorX, y3 - 22, 5, 44], P.gold, intro * line3PromptA * pulse * cursorFade, 10);
    }

    if (ans17In > 0.01) {
      g.text('17', slotX + 73, y3, 46, 'number', {
        color: P.green,
        a: intro * ans17In,
        font: 'mono',
        weight: 700,
      });
      if (ansGlow > 0.01) {
        drawRing(g, slotX + 73, y3, mix(36, 48, ansGlow), P.green, {
          st: 2.4,
          a: ansGlow * (1 - ansGlow * 0.55),
          glow: 14,
        });
      }
    }
  }

  // Luminous attention arcs routed cleanly through the open channel (x: 492..596, zero text overlap!)
  if (arcsIn > 0.01) {
    // Arc to Line 2 '~'
    g.bezier([tildeX - 38, y3 - 4], [tildeX - 92, (y3 + y2) * 0.5], [tildeX - 92, y2 + 12], [tildeX - 38, y2 + 4], P.gold, {
      st: 3.0,
      a: intro * arcsIn * 0.92,
      t: arcsIn,
      arrow: true,
      glow: 12,
    });
    // Arc to Line 1 '~'
    g.bezier([tildeX - 38, y3 - 10], [tildeX - 138, y2 + 30], [tildeX - 138, y1 + 20], [tildeX - 38, y1 + 4], P.cyan, {
      st: 3.0,
      a: intro * arcsIn * 0.92,
      t: arcsIn,
      arrow: true,
      glow: 12,
    });
    drawFlowBeads(
      g,
      [tildeX - 38, y3 - 10],
      [tildeX - 138, y2 + 30],
      [tildeX - 138, y1 + 20],
      [tildeX - 38, y1 + 4],
      b.frame * 0.009,
      P.cyan,
      {count: 2, r: 5, a: intro * arcsIn},
    );

    // Verification arcs on right side linking (2,3)->5 and (6,7)->13
    g.bezier([rhsX + 150, y1], [940, y1 - 36], [1030, y1 - 36], [ansColX - 14, y1], P.green, {
      st: 2.2,
      a: intro * arcsIn * 0.72,
      t: arcsIn,
      arrow: true,
    });
    g.bezier([rhsX + 150, y2], [940, y2 - 36], [1030, y2 - 36], [ansColX - 14, y2], P.green, {
      st: 2.2,
      a: intro * arcsIn * 0.72,
      t: arcsIn,
      arrow: true,
    });
  }

  // Bottom Semantic Inference Formula inside frame (y = 684)
  if (mapBadgeIn > 0.01) {
    drawTokenChip(g, 690, 650, 540, 74, P.cyan, {
      a: intro * mapBadgeIn,
      fillAlpha: 0.16,
      st: 2.0,
      glow: 10,
      main: false,
    });
    g.tex(
      `\\textcolor{${P.gold}}{\\sim} \\;\\longmapsto\\; \\textcolor{${P.cyan}}{+} \\qquad (15 + 2 = \\textcolor{${P.green}}{17})`,
      960,
      687,
      34,
      'formula',
      {
        a: intro * mapBadgeIn,
        write: onAt(b, 2260, 46), // finishes 2306 << 2379
        glow: 8,
      },
    );
  }
}

// ============================================================================
// s44 · Opaque A/B/C to Support Triage (2237f · stable: 1054, 1901)
// ============================================================================
export function s44OpaqueAbcTriage(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const lanesIn = onAt(b, 140, 48);
  const opaqueIn = onAt(b, 888, 48);
  const chipA = onAt(b, 1254, 36);
  const chipB = onAt(b, 1292, 36);
  const chipC = onAt(b, 1318, 36);

  const exAIn = onAt(b, 1374, 48);
  const exBIn = onAt(b, 1510, 48);
  const testIn = onAt(b, 1590, 48);

  const inferA = onAt(b, 1896, 48);
  const inferB = onAt(b, 1968, 48);
  const inferC = onAt(b, 2020, 42);
  const emitOut = onAt(b, 2088, 48);

  // Left: Incoming Support Stream Dock
  const dockX = 104;
  const dockY = 148;
  const dockW = 510;
  const dockH = 650;
  drawFramePanel(g, dockX, dockY, dockW, dockH, {
    borderColor: P.axis,
    accentColor: P.lightCyan,
    a: intro * mix(0.45, 1, lanesIn),
    st: 1.8,
    tick: 18,
    main: true,
  });
  g.text('Support Emails', dockX + 26, dockY + 38, 24, 'anchor', {
    color: P.lightCyan,
    a: intro,
    align: 'left',
    weight: 700,
  });

  // Example email cards in dock
  const exCards: readonly [string, string, number, number, string, number][] = [
    ['"Charged twice"', 'A', 228, exAIn, P.gold, inferA],
    ['"Invoice mismatch"', 'A', 322, onAt(b, 1435, 42), P.gold, inferA],
    ['"Upload crash"', 'B', 428, exBIn, P.cyan, inferB],
    ['"App freezes"', 'B', 522, onAt(b, 1545, 42), P.cyan, inferB],
  ];
  exCards.forEach(([msg, tag, cy, tin, infCol, infT]) => {
    const ca = intro * tin;
    if (ca <= 0.01) return;
    const [aSilver, aColor] = crossfade(infT);
    drawTokenChip(g, dockX + 24, cy, dockW - 48, 68, P.gloss, {
      a: ca * aSilver * 0.85,
      fillAlpha: 0.12,
      st: 1.6,
      main: false,
    });
    drawTokenChip(g, dockX + 24, cy, dockW - 48, 68, infCol, {
      a: ca * aColor,
      fillAlpha: 0.16,
      st: 2.0,
      glow: 6,
      main: false,
    });
    g.text(msg, dockX + 44, cy + 34, 22, 'sample', {
      color: P.white,
      a: ca,
      align: 'left',
      font: 'mono',
    });
    // Tag badge on right of card
    const tagX = dockX + dockW - 76;
    g.rect([tagX, cy + 14, 42, 40], P.gloss, 1.6, ca * aSilver);
    g.rect([tagX, cy + 14, 42, 40], infCol, 2.0, ca * aColor);
    g.text(tag, tagX + 21, cy + 34, 24, 'anchor', {
      color: P.gloss,
      a: ca * aSilver,
      weight: 700,
    });
    g.text(tag, tagX + 21, cy + 34, 24, 'anchor', {
      color: infCol,
      a: ca * aColor,
      weight: 700,
    });
  });

  // Unseen Test Email card at bottom of dock
  const testY = 648;
  if (testIn > 0.01) {
    drawTokenChip(g, dockX + 24, testY, dockW - 48, 120, P.gold, {
      a: intro * testIn,
      fillAlpha: 0.18,
      st: 2.4,
      glow: 10,
      main: true,
    });
    g.text('Unseen Query', dockX + 44, testY + 30, 20, 'anchor', {
      color: P.gold,
      a: intro * testIn,
      align: 'left',
      weight: 700,
    });
    g.text('"Duplicate bill refund"', dockX + 44, testY + 66, 22, 'sample', {
      color: P.white,
      a: intro * testIn,
      align: 'left',
      font: 'mono',
    });
    // Output slot inside test card
    const [qOutA, rOutA] = crossfade(emitOut);
    g.text('Output: ?', dockX + 44, testY + 100, 23, 'sample', {
      color: P.gold,
      a: intro * testIn * qOutA,
      align: 'left',
      font: 'mono',
      weight: 700,
    });
    g.text('Output: A  (Billing)', dockX + 44, testY + 100, 23, 'sample', {
      color: P.green,
      a: intro * testIn * rOutA,
      align: 'left',
      font: 'mono',
      weight: 700,
    });
  }

  // Right: Three Minimalist Cluster Lanes (A, B, C)
  const laneX = 918;
  const laneW = 895;
  const laneH = 192;
  const laneYs: readonly number[] = [148, 376, 604];
  const laneMeta: readonly {
    code: string;
    meaning: string;
    col: string;
    chipT: number;
    infT: number;
    samples: readonly string[];
    sampleT: number;
  }[] = [
    {
      code: 'A',
      meaning: 'Billing',
      col: P.gold,
      chipT: chipA,
      infT: inferA,
      samples: ['Charged twice', 'Invoice error'],
      sampleT: exAIn,
    },
    {
      code: 'B',
      meaning: 'Technical',
      col: P.cyan,
      chipT: chipB,
      infT: inferB,
      samples: ['Upload crash', 'App freezes'],
      sampleT: exBIn,
    },
    {
      code: 'C',
      meaning: 'Account',
      col: P.purple,
      chipT: chipC,
      infT: inferC,
      samples: ['Profile update'],
      sampleT: onAt(b, 1550, 42),
    },
  ];

  // Top label above lanes
  const [opLblA, infLblA] = crossfade(inferA);
  g.text('Opaque Labels A · B · C', laneX + laneW * 0.5, 114, 26, 'anchor', {
    color: P.gloss,
    a: intro * mix(0.5, 1, opaqueIn) * opLblA,
    weight: 700,
  });
  g.text('Inferred Semantics', laneX + laneW * 0.5, 114, 26, 'anchor', {
    color: P.green,
    a: intro * infLblA,
    weight: 700,
  });

  laneMeta.forEach((lm, idx) => {
    const ly = laneYs[idx];
    const baseA = intro * mix(0.45, 1, lanesIn);
    const [silvA, colA] = crossfade(lm.infT);

    // Dual-layer crossfade lane border (silver opaque -> luminous inferred color)
    drawFramePanel(g, laneX, ly, laneW, laneH, {
      borderColor: P.axis,
      accentColor: P.gloss,
      a: baseA * silvA,
      st: 1.8,
      tick: 16,
      main: true,
    });
    drawFramePanel(g, laneX, ly, laneW, laneH, {
      borderColor: lm.col,
      accentColor: lm.col,
      a: baseA * colA,
      st: 2.2,
      tick: 18,
      glow: 10,
      main: true,
    });

    // Lane Code Square (A / B / C)
    const badgeA = intro * mix(0.4, 1, lm.chipT);
    drawTokenChip(g, laneX + 26, ly + 46, 98, 98, P.gloss, {
      a: badgeA * silvA,
      fillAlpha: 0.14,
      st: 2.0,
      main: false,
    });
    drawTokenChip(g, laneX + 26, ly + 46, 98, 98, lm.col, {
      a: badgeA * colA,
      fillAlpha: 0.24,
      st: 2.4,
      glow: 12,
      main: false,
    });
    g.text(lm.code, laneX + 75, ly + 95, 44, 'anchor', {color: P.white, a: badgeA, weight: 700});

    // Example cluster tokens inside lane
    lm.samples.forEach((sTxt, sIdx) => {
      const sa = intro * lm.sampleT;
      if (sa <= 0.01) return;
      const sx = laneX + 165 + sIdx * 238;
      drawTokenChip(g, sx, ly + 36, 218, 56, lm.col, {
        a: sa * mix(0.45, 0.92, lm.infT),
        fillAlpha: 0.12,
        st: 1.5,
        main: false,
      });
      g.text(sTxt, sx + 109, ly + 64, 20, 'sample', {color: P.white, a: sa, font: 'mono'});
    });

    // Crystallized semantic link: A -> Billing, B -> Technical, C -> Account
    if (lm.infT > 0.01) {
      const linkY = ly + 136;
      g.line([laneX + 165, linkY, laneX + 250, linkY], lm.col, 2.6, intro * lm.infT, true, false, false, 8);
      g.text(`${lm.code} -> ${lm.meaning}`, laneX + 270, linkY, 28, 'anchor', {
        color: lm.col,
        a: intro * lm.infT,
        align: 'left',
        weight: 700,
      });
    }
  });

  // Routing bezier arcs from dock examples into lanes A and B
  if (exAIn > 0.01) {
    g.bezier([dockX + dockW + 6, 262], [740, 262], [785, 224], [laneX - 10, 224], P.gold, {
      st: 2.4,
      a: intro * exAIn * mix(0.45, 0.85, inferA),
      t: exAIn,
      arrow: true,
    });
  }
  if (exBIn > 0.01) {
    g.bezier([dockX + dockW + 6, 462], [740, 462], [785, 472], [laneX - 10, 472], P.cyan, {
      st: 2.4,
      a: intro * exBIn * mix(0.45, 0.85, inferB),
      t: exBIn,
      arrow: true,
    });
  }

  // Luminous golden test routing beam from unseen test email -> Lane A ("Billing")
  if (emitOut > 0.01) {
    const tp0: Point = [dockX + dockW + 8, testY + 58];
    const tc1: Point = [765, testY + 58];
    const tc2: Point = [735, 268];
    const tp1: Point = [laneX - 10, 268];
    g.bezier(tp0, tc1, tc2, tp1, P.green, {
      st: 3.6,
      a: intro * emitOut,
      t: emitOut,
      arrow: true,
      glow: 14,
    });
    drawFlowBeads(g, tp0, tc1, tc2, tp1, b.frame * 0.011, P.green, {
      count: 3,
      r: 6,
      a: intro * emitOut,
    });
  }
}

// ============================================================================
// s45 · Structured JSON Demonstrations (2805f · stable: 1312, 2384)
// ============================================================================
export function s45StructuredJsonDemos(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const instIn = onAt(b, 560, 48);
  const schemaTagIn = onAt(b, 820, 42);

  const row1In = onAt(b, 920, 48);
  const row1Json = onAt(b, 1116, 42);

  const row2In = onAt(b, 1240, 48);
  const row2Json = onAt(b, 1448, 42);

  const row3In = onAt(b, 1580, 48);
  const row3Json = onAt(b, 1806, 42);

  const testIn = onAt(b, 1920, 48);
  const testOut = onAt(b, 2110, 52);

  const citeIn = onAt(b, 2260, 48);
  const leftBrIn = onAt(b, 2520, 48);
  const rightBrIn = onAt(b, 2610, 48);

  // Top Instruction Rail
  const railX = 110;
  const railY = 108;
  const railW = 1700;
  const railH = 74;
  drawFramePanel(g, railX, railY, railW, railH, {
    borderColor: P.axis,
    accentColor: P.cyan,
    a: intro * mix(0.45, 1, instIn),
    st: 1.8,
    tick: 14,
    main: true,
  });
  g.text('Prompt Instruction:', railX + 26, railY + 37, 22, 'anchor', {
    color: P.gloss,
    a: intro * mix(0.5, 1, instIn),
    align: 'left',
  });
  g.text('billing | technical | account', railX + 280, railY + 37, 24, 'sample', {
    color: P.lightCyan,
    a: intro * onAt(b, 710, 42),
    align: 'left',
    font: 'mono',
    weight: 700,
  });
  if (schemaTagIn > 0.01) {
    drawTokenChip(g, railX + railW - 265, railY + 15, 236, 44, P.green, {
      a: intro * schemaTagIn,
      fillAlpha: 0.2,
      st: 1.8,
      main: false,
    });
    g.text('Return JSON', railX + railW - 147, railY + 37, 22, 'sample', {
      color: P.green,
      a: intro * schemaTagIn,
      font: 'mono',
      weight: 700,
    });
  }

  // Column background rails (gives stable apparatus envelope on stableFrames)
  const leftColX = 152;
  const leftColW = 810;
  const rightColX = 1110;
  const rightColW = 656;

  drawFramePanel(g, leftColX, 206, leftColW, 566, {
    borderColor: P.axis,
    accentColor: P.lightCyan,
    a: intro * 0.65,
    st: 1.4,
    tick: 14,
    main: true,
  });
  drawFramePanel(g, rightColX, 206, rightColW, 566, {
    borderColor: P.axis,
    accentColor: P.green,
    a: intro * 0.65,
    st: 1.4,
    tick: 14,
    main: true,
  });

  // Three Demonstration Rows (exact Notes p. 217 text)
  const demos: readonly [string, string, string, number, number, number][] = [
    ['"Charged twice for my subscription"', '{"label": "billing"}', P.cyan, 258, row1In, row1Json],
    ['"App crashes when uploading a file"', '{"label": "technical"}', P.purple, 386, row2In, row2Json],
    ['"Change email on my profile"', '{"label": "account"}', P.gold, 514, row3In, row3Json],
  ];

  demos.forEach(([inTxt, jsonTxt, col, ry, inT, outT]) => {
    const ia = intro * inT;
    const oa = intro * outT;
    if (ia > 0.01) {
      drawTokenChip(g, leftColX + 24, ry - 36, leftColW - 48, 74, col, {
        a: ia,
        fillAlpha: 0.14,
        st: 1.8,
        main: false,
      });
      g.text(inTxt, leftColX + 48, ry + 1, 24, 'sample', {
        color: P.white,
        a: ia,
        align: 'left',
        font: 'mono',
      });
    }
    if (oa > 0.01) {
      g.line([leftColX + leftColW + 14, ry, rightColX - 14, ry], col, 2.8, oa, true, false, false, 8);
      drawTokenChip(g, rightColX + 24, ry - 36, rightColW - 48, 74, col, {
        a: oa,
        fillAlpha: 0.2,
        st: 2.0,
        glow: 6,
        main: false,
      });
      g.text(jsonTxt, rightColX + rightColW * 0.5, ry + 1, 27, 'sample', {
        color: col,
        a: oa,
        font: 'mono',
        weight: 700,
      });
    }
  });

  // Row 4: Test Input -> Exact Green JSON Output
  const testY = 676;
  if (testIn > 0.01) {
    drawTokenChip(g, leftColX + 24, testY - 40, leftColW - 48, 82, P.gold, {
      a: intro * testIn,
      fillAlpha: 0.2,
      st: 2.4,
      glow: 10,
      main: true,
    });
    g.text('"I cannot reset my password."', leftColX + 48, testY + 1, 25, 'sample', {
      color: P.gold,
      a: intro * testIn,
      align: 'left',
      font: 'mono',
      weight: 700,
    });

    // Subtle attention link connecting Row 4 ("password") back to Row 3 ("email ... profile") inside left panel
    const attA = intro * testOut * 0.85;
    if (attA > 0.01) {
      g.bezier(
        [leftColX + leftColW - 86, testY - 44],
        [leftColX + leftColW - 52, (testY + 514) * 0.5],
        [leftColX + leftColW - 52, 558],
        [leftColX + leftColW - 86, 554],
        P.gold,
        {st: 2.2, a: attA, t: testOut, arrow: true, dashed: true, glow: 8},
      );
      g.line([leftColX + leftColW + 14, testY, rightColX - 14, testY], P.green, 3.2, attA, true, false, false, 12);
      drawTokenChip(g, rightColX + 24, testY - 40, rightColW - 48, 82, P.green, {
        a: intro * testOut,
        fillAlpha: 0.26,
        st: 2.6,
        glow: 14,
        main: true,
      });
      g.text('{"label": "account"}', rightColX + rightColW * 0.5, testY + 1, 29, 'sample', {
        color: P.green,
        a: intro * testOut,
        font: 'mono',
        weight: 700,
      });
    }
  }

  // Dual Glowing Callout Brackets for the Two Roles
  if (leftBrIn > 0.01) {
    drawBracketV(g, 118, 222, 742, 'left', {color: P.cyan, a: intro * leftBrIn, st: 2.6, glow: 8});
    g.text('Label Space', 152, 818, 26, 'anchor', {
      color: P.cyan,
      a: intro * leftBrIn,
      align: 'left',
      weight: 700,
    });
  }
  if (rightBrIn > 0.01) {
    drawBracketV(g, 1802, 222, 742, 'right', {color: P.green, a: intro * rightBrIn, st: 2.6, glow: 8});
    g.text('JSON Output Schema', 1766, 818, 26, 'anchor', {
      color: P.green,
      a: intro * rightBrIn,
      align: 'right',
      weight: 700,
    });
  }

  // Subtle academic attribution footer
  if (citeIn > 0.01) {
    g.text('Brown et al. · Min et al. · Wei et al. (CS229 §17.6)', 960, 822, 19, 'source', {
      color: P.gloss,
      a: intro * citeIn * 0.85,
    });
  }
}
