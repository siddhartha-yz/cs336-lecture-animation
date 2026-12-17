// Stanford CS229 Spring 2026 · Lecture 8 (Deep Learning I) · Act 4 (Scenes s31-s40)
// Modular Abstraction & Residual Connections (ResNet-S, Conditioning, Transformer Bridge)
// True 3Blue1Brown v4 Pure-English Gold Standard:
//   - Zero on-screen CJK characters; pure living mathematical geometry + MathJax LaTeX + sparse 1-3 word English labels
//   - Zero jitter locked 2D camera; all motion uses bounded ease() ramps so settled reading windows have 60-frame maxDelta === 0
//   - Question #3 (s36_why_add_identity_skip_question) leaves clean black velvet clearance around (960, 831) for the 3s golden hold arc
//   - No cotton-paper plates in Act 4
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
  cueFrame,
  drawAxes2D,
  drawBracket,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  offAt,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  BRANCH_DEPTH_SPECS,
  ILL_SGD_PATH,
  MM_INPUT_Z,
  MM_OUTPUT_Y,
  WELL_SGD_PATH,
  illConditionedLossZ,
  plainBackwardGrad,
  plainForwardWave,
  plainTrainError,
  resTrainError,
  sliceVec3Path,
  wellConditionedLossZ,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local True 3B1B v4 Geometric Primitives (100% PALETTE compliant, zero glass)
// ---------------------------------------------------------------------------

/** Exact cubic Bezier point evaluation for smooth signal pulses along curved highways. */
function cubicPoint(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = clamp(t);
  const v = 1 - u;
  return [
    v * v * v * p0[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * p1[0],
    v * v * v * p0[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * p1[1],
  ];
}

/** Sleek luminous gradient architectural module block (MM, Conv, Norm, Attention, Res). */
function drawModuleBlock(
  g: Stage,
  cx: number,
  cy: number,
  w: number,
  h: number,
  {
    fill = P.cyan,
    fill2 = P.blue,
    line = P.lightCyan,
    a = 1,
    st = 2.0,
    glow = 8,
    tex,
    text,
    labelSize = 26,
    labelColor = P.white,
    main = true,
  }: {
    fill?: string;
    fill2?: string;
    line?: string;
    a?: number;
    st?: number;
    glow?: number;
    tex?: string;
    text?: string;
    labelSize?: number;
    labelColor?: string;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  g.gradRect([cx - w * 0.5, cy - h * 0.5, w, h], fill, fill2, {
    dir: 'y',
    line,
    st,
    a: a * 0.92,
    glow,
    main,
  });
  if (tex) {
    g.tex(tex, cx, cy, labelSize, 'formula', {color: labelColor, a});
  } else if (text) {
    safeText(g, text, cx, cy, labelSize, 'anchor', {color: labelColor, a, weight: 700});
  }
}

/** Luminous circular nonlinearity activation node (sigma). */
function drawSigmaNode(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  {
    color = P.purple,
    a = 1,
    glow = 10,
    texSize,
    main = true,
  }: {
    color?: string;
    a?: number;
    glow?: number;
    texSize?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  g.dot(cx, cy, r * 0.92, color, a * 0.24, main, 0);
  drawRing(g, cx, cy, r, color, {st: 2.6, a: a * 0.96, glow, main});
  g.tex('\\sigma', cx, cy, texSize ?? Math.max(20, Math.round(r * 1.15)), 'formula', {
    color: P.white,
    a,
  });
}

/** Iconic glowing element-wise residual addition node (+). */
function drawPlusNode(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  {
    color = P.gold,
    a = 1,
    glow = 14,
    main = true,
  }: {
    color?: string;
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  g.dot(cx, cy, r * 0.92, color, a * 0.22, main, 0);
  drawRing(g, cx, cy, r, color, {st: 3.0, a: a * 0.98, glow, main});
  const arm = r * 0.48;
  g.line([cx - arm, cy, cx + arm, cy], P.white, 3.0, a, false, false, false, glow * 0.5);
  g.line([cx, cy - arm, cx, cy + arm], P.white, 3.0, a, false, false, false, glow * 0.5);
}

/** Bracketed column vector glyph with luminous magnitude bars. */
function drawVectorCol(
  g: Stage,
  cx: number,
  cy: number,
  vals: readonly number[],
  {
    w = 56,
    h = 190,
    color = P.cyan,
    a = 1,
    glow = 8,
    main = true,
  }: {
    w?: number;
    h?: number;
    color?: string;
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  const y0 = cy - h * 0.5;
  const y1 = cy + h * 0.5;
  drawBracket(g, cx - w * 0.5, y0, y1, 'left', {color: P.gloss, st: 2.4, a: a * 0.9, hook: 10, main});
  drawBracket(g, cx + w * 0.5, y0, y1, 'right', {color: P.gloss, st: 2.4, a: a * 0.9, hook: 10, main});
  const n = vals.length;
  const pad = 16;
  const slotH = (h - pad * 2) / n;
  for (let i = 0; i < n; i++) {
    const sy = y0 + pad + (i + 0.5) * slotH;
    const mag = clamp(Math.abs(vals[i]));
    const bw = Math.max(10, (w - 22) * mag);
    const barCol = vals[i] >= 0 ? color : P.coral;
    g.data([cx - bw * 0.5, sy - 7, bw, 14], barCol, a * 0.92, glow * 0.5);
  }
}

/** Dense individual neuron web (to dramatize the leap from coordinate chaos to modular clarity). */
function drawDenseNeuronWeb(
  g: Stage,
  cx: number,
  cy: number,
  w: number,
  h: number,
  {
    layers = [4, 6, 6, 4],
    a = 1,
    color = P.cyan,
    edgeColor = P.axis,
    main = true,
  }: {
    layers?: readonly number[];
    a?: number;
    color?: string;
    edgeColor?: string;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  const cols: Point[][] = [];
  for (let l = 0; l < layers.length; l++) {
    const x = cx - w * 0.5 + (l / Math.max(1, layers.length - 1)) * w;
    const cnt = layers[l];
    const col: Point[] = [];
    for (let k = 0; k < cnt; k++) {
      const y = cy - h * 0.5 + (cnt === 1 ? 0.5 : k / (cnt - 1)) * h;
      col.push([x, y]);
    }
    cols.push(col);
  }
  for (let l = 0; l < layers.length - 1; l++) {
    for (const p0 of cols[l]) {
      for (const p1 of cols[l + 1]) {
        g.line([p0[0], p0[1], p1[0], p1[1]], edgeColor, 1.15, a * 0.42, false, main);
      }
    }
  }
  for (let l = 0; l < layers.length; l++) {
    const nCol = l === 0 ? P.lightCyan : l === layers.length - 1 ? P.gold : color;
    for (const [nx, ny] of cols[l]) {
      drawGlowDot(g, nx, ny, 5.2, nCol, {a: a * 0.94, glow: 5, main});
    }
  }
}

// ===========================================================================
// s01 (L31) · matrix_mult_building_block (3031f)
// Verbose W^[k]z + b^[k] collapses into clean MM_{W,b} block + 3 distinct-weight MM chain
// ===========================================================================
function matrixMultBuildingBlock(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tAbs = on(b, 'abstraction', 48);
  const tSup = on(b, 'superscripts', 50);
  const tExh = on(b, 'exhausting', 48);
  const tCol = on(b, 'collapse', 74);
  const tEq = on(b, 'mmEq', 56);
  const tVec = on(b, 'vecZ', 54);
  const tDrop = on(b, 'dropSub', 52);
  const tDist = on(b, 'distinct', 68);
  const tMatch = on(b, 'shapesMatch', 54);

  // Top hero formula (y = 100): smooth phaseSwap from verbose superscripts -> MM_{W,b}(z)=Wz+b -> MM(z)
  const [verbEqA, mmEqA] = phaseSwap(onAt(b, cueFrame(b, 'collapse'), 54));
  if (verbEqA > 0.005 && intro > 0.005) {
    g.tex(
      `z^{[k]} = \\textcolor{${P.coral}}{W^{[k]}} z^{[k-1]} + \\textcolor{${P.orange}}{b^{[k]}}`,
      960,
      102,
      38,
      'formula',
      {color: P.white, a: Math.max(intro * 0.85, tSup) * verbEqA},
    );
  }
  if (mmEqA > 0.005 && tEq > 0.005) {
    const [fullSubA, shortSubA] = phaseSwap(tDrop);
    if (fullSubA > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{\\mathrm{MM}_{W,b}}(z) = \\textcolor{${P.lightCyan}}{W}z + \\textcolor{${P.gold}}{b}`,
        960,
        102,
        40,
        'formula',
        {color: P.white, a: mmEqA * fullSubA, write: tEq},
      );
    }
    if (shortSubA > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{\\mathrm{MM}}(z) = \\textcolor{${P.lightCyan}}{W}z + \\textcolor{${P.gold}}{b}`,
        960,
        102,
        40,
        'formula',
        {color: P.white, a: mmEqA * shortSubA, write: 1, glow: 8 * tDist},
      );
    }
  }

  // Phase 1: Verbose neuron coordinate web collapsing gracefully into the clean MM block
  const webOut = offAt(b, cueFrame(b, 'collapse') - 8, 58);
  const webScale = mix(1, 0.36, tCol);
  if (webOut > 0.01) {
    const [axisEdgeA, coralEdgeA] = crossfade(tExh);
    if (axisEdgeA > 0.01) {
      drawDenseNeuronWeb(g, 960, 480, 1280 * webScale, 440 * webScale, {
        layers: [5, 7, 7, 5],
        a: intro * webOut * axisEdgeA * 0.92,
        color: P.cyan,
        edgeColor: P.axis,
        main: true,
      });
    }
    if (coralEdgeA > 0.01) {
      drawDenseNeuronWeb(g, 960, 480, 1280 * webScale, 440 * webScale, {
        layers: [5, 7, 7, 5],
        a: intro * webOut * coralEdgeA * 0.92,
        color: P.cyan,
        edgeColor: P.coral,
        main: true,
      });
    }
    if (tSup > 0.01) {
      const supA = tSup * webOut;
      g.tex(`W^{[1]}, b^{[1]}`, 550, 232, 24, 'formula', {color: P.coral, a: supA});
      g.tex(`W^{[2]}, b^{[2]}`, 960, 232, 24, 'formula', {color: P.orange, a: supA});
      g.tex(`W^{[3]}, b^{[3]}`, 1370, 232, 24, 'formula', {color: P.coral, a: supA});
    }
  }

  // Phase 2 & 3: Single luminous MM_{W,b} module glides left as 3 distinct-weight blocks open on the right
  const blockA = onAt(b, cueFrame(b, 'collapse') + 24, 52);
  if (blockA > 0.005) {
    const leftShift = tDist; // 0 in Phase 2 (centered hero), 1 in Phase 3 (left panel)
    const cx = mix(960, 445, leftShift);
    const cy = 485;
    const bw = mix(420, 224, leftShift);
    const bh = mix(270, 196, leftShift);
    const vecOffset = mix(575, 260, leftShift);
    const vecH = mix(380, 240, leftShift);

    // Input vector z
    const zX = cx - vecOffset;
    drawVectorCol(g, zX, cy, MM_INPUT_Z, {
      w: mix(88, 56, leftShift),
      h: vecH,
      color: P.lightCyan,
      a: blockA,
      main: true,
    });
    g.tex('z', zX, cy - vecH * 0.5 - 32, 32, 'formula', {color: P.lightCyan, a: blockA});

    // Arrow z -> MM
    g.line([zX + mix(56, 40, leftShift), cy, cx - bw * 0.5 - 12, cy], P.lightCyan, 3.4, blockA, true, true, false, 10);

    // Central MM block (smooth phaseSwap between subscripted and simplified label)
    drawModuleBlock(g, cx, cy, bw, bh, {
      fill: P.cyan,
      fill2: P.blue,
      line: P.lightCyan,
      a: blockA,
      glow: 14,
      main: true,
    });
    const [lblFullA, lblShortA] = phaseSwap(tDrop);
    if (lblFullA > 0.01) {
      g.tex(`\\mathrm{MM}_{W,b}`, cx, cy, mix(40, 30, leftShift), 'formula', {
        color: P.white,
        a: blockA * lblFullA,
      });
    }
    if (lblShortA > 0.01) {
      g.tex(`\\mathrm{MM}`, cx, cy, mix(40, 30, leftShift), 'formula', {
        color: P.white,
        a: blockA * lblShortA,
      });
    }

    // Subtle interior dimension guide & architectural framing rails in Phase 2
    const phase2Only = blockA * (1 - leftShift);
    if (phase2Only > 0.01) {
      g.line([zX - 54, 248, cx + vecOffset + 54, 248], P.axis, 1.4, phase2Only * 0.45, false, true, true);
      g.line([zX - 54, 716, cx + vecOffset + 54, 716], P.axis, 1.4, phase2Only * 0.45, false, true, true);
      g.tex(`W \\in \\mathbb{R}^{m \\times n},\\; b \\in \\mathbb{R}^m`, cx, cy + bh * 0.5 + 48, 25, 'formula', {
        color: P.gloss,
        a: phase2Only,
      });
    }

    // Arrow MM -> Wz + b
    const outX = cx + vecOffset;
    g.line([cx + bw * 0.5 + 10, cy, outX - mix(56, 40, leftShift), cy], P.gold, 3.4, blockA, true, true, false, 10);

    // Output vector Wz + b
    drawVectorCol(g, outX, cy, MM_OUTPUT_Y, {
      w: mix(88, 56, leftShift),
      h: vecH,
      color: P.gold,
      a: blockA,
      main: true,
    });
    g.tex('Wz + b', outX, cy - vecH * 0.5 - 32, 30, 'formula', {color: P.gold, a: blockA});

    // Bounded forward flow pulse on vecZ cue (1686..1846, settles before 1920!)
    const pT = ease(clamp((b.frame - cueFrame(b, 'vecZ')) / 160));
    if (pT > 0.01 && pT < 0.99 && tVec > 0.01) {
      const px = mix(zX + 52, outX - 52, pT);
      drawGlowDot(g, px, cy, 8, P.gold, {a: Math.sin(pT * Math.PI) * blockA, glow: 18});
    }

    safeText(g, 'Module MM', cx, 772, 26, 'anchor', {
      color: P.lightCyan,
      a: blockA * 0.95,
      weight: 700,
    });
  }

  // Subtle vertical divider in Phase 3
  if (tDist > 0.01) {
    g.line([835, 225, 835, 760], P.axis, 1.5, tDist * 0.55, false, true, true);
  }

  // Phase 3 (Right Half, x = 900..1810): Three chained MM blocks with distinct parameters & matched shapes
  if (tDist > 0.01) {
    const chainY = 485;
    const specs: readonly {
      cx: number;
      fill: string;
      fill2: string;
      line: string;
      latex: string;
      dimIdx: number;
    }[] = [
      {cx: 1030, fill: P.cyan, fill2: P.blue, line: P.lightCyan, latex: `(W^{[1]}, b^{[1]})`, dimIdx: 1},
      {cx: 1350, fill: P.purple, fill2: P.blue, line: P.purple, latex: `(W^{[2]}, b^{[2]})`, dimIdx: 2},
      {cx: 1670, fill: P.green, fill2: P.blue, line: P.green, latex: `(W^{[3]}, b^{[3]})`, dimIdx: 3},
    ];

    // Entry arrow
    g.line([878, chainY, 938, chainY], P.lightCyan, 2.8, tDist, true, true, false, 8);
    g.tex('\\mathbb{R}^{d_0}', 906, chainY - 40, 22, 'formula', {color: P.gloss, a: tDist});

    for (let i = 0; i < specs.length; i++) {
      const sp = specs[i];
      const itemA = onAt(b, cueFrame(b, 'distinct') + i * 26, 46);
      if (itemA <= 0.005) continue;

      drawModuleBlock(g, sp.cx, chainY, 174, 184, {
        fill: sp.fill,
        fill2: sp.fill2,
        line: sp.line,
        a: itemA,
        glow: 12 + 4 * tMatch,
        tex: '\\mathrm{MM}',
        labelSize: 30,
        main: true,
      });

      // Distinct parameter callout cleanly above each block
      g.tex(sp.latex, sp.cx, chainY - 150, 24, 'formula', {color: sp.line, a: itemA});
      g.line([sp.cx, chainY - 126, sp.cx, chainY - 96], sp.line, 1.8, itemA * 0.75, false, true, true);

      // Connecting arrow + matched shape badge (smooth dual-layer crossfade)
      const nextX = i < 2 ? specs[i + 1].cx - 96 : 1815;
      g.line([sp.cx + 90, chainY, nextX, chainY], P.gold, 2.8, itemA, true, true, false, 10 * tMatch);
      const midX = (sp.cx + 90 + nextX) * 0.5;
      const [dimBaseA, dimGoldA] = crossfade(tMatch);
      if (dimBaseA > 0.01) {
        g.tex(`\\mathbb{R}^{d_${sp.dimIdx}}`, midX, chainY - 40, 22, 'formula', {color: P.gloss, a: itemA * dimBaseA});
      }
      if (dimGoldA > 0.01) {
        g.tex(`\\mathbb{R}^{d_${sp.dimIdx}}`, midX, chainY - 40, 22, 'formula', {color: P.gold, a: itemA * dimGoldA});
      }
    }

    // Matching dimension underline bar at shapesMatch
    if (tMatch > 0.01) {
      g.line([940, 668, 1756, 668], P.gold, 2.0, tMatch * 0.72, false, true, true, 6);
      safeText(g, 'Consecutive Shapes Match', 1348, 706, 22, 'gloss', {color: P.gold, a: tMatch * 0.92});
    }

    safeText(g, 'Distinct Weights', 1350, 772, 26, 'anchor', {
      color: P.gold,
      a: tDist * 0.96,
      weight: 700,
    });
  }

  // Keep abstraction label softly visible only in opening phase
  if (tAbs > 0.01 && webOut > 0.01) {
    safeText(g, 'Neuron Coordinates', 960, 760, 26, 'anchor', {
      color: P.gloss,
      a: tAbs * webOut * 0.9,
      weight: 700,
    });
  }
}

// ===========================================================================
// s02 (L32) · mlp_functional_composition (2920f)
// Faithful Fig. 7.4 left panel (bottom-to-top module graph) + nested MLP equation
// ===========================================================================
function mlpFunctionalComposition(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tStand = on(b, 'standalone', 46);
  const tMlp = on(b, 'mlpName', 48);
  const tEq = on(b, 'nestedEq', 64);
  const tStop = on(b, 'stopWebs', 60);
  const tFig = on(b, 'fig74', 56);
  const tFeed = on(b, 'feedFlow', 240);
  const tPkg = on(b, 'packageLayer', 46);
  const tBun = on(b, 'bundleBlock', 42);

  // Top Hero Nested Formula (y = 102)
  if (tEq > 0.005) {
    g.tex(
      `\\mathrm{MLP}(x) = \\textcolor{${P.cyan}}{\\mathrm{MM}}\\Big(\\textcolor{${P.purple}}{\\sigma}\\big(\\textcolor{${P.cyan}}{\\mathrm{MM}}(\\cdots \\textcolor{${P.cyan}}{\\mathrm{MM}}(\\textcolor{${P.gold}}{x}))\\big)\\Big)`,
      960,
      102,
      36,
      'formula',
      {color: P.white, a: tEq, write: tEq},
    );
  } else {
    // Clean standalone module introduction before nestedEq
    g.tex(
      `\\textcolor{${P.cyan}}{\\mathrm{MM}(z)} \\quad\\text{and}\\quad \\textcolor{${P.purple}}{\\sigma(z)}`,
      960,
      102,
      36,
      'formula',
      {color: P.white, a: intro * offAt(b, cueFrame(b, 'nestedEq') - 26, 26)},
    );
  }

  // --- LEFT STAGE (cx = 500, y = 195..805): Dense web morphs cleanly into vertical Fig. 7.4 Graph ---
  const [webA, graphA] = phaseSwap(tStop);
  if (webA > 0.01) {
    drawDenseNeuronWeb(g, 500, 500, 620, 470, {
      layers: [5, 7, 7, 6, 4],
      a: intro * webA * 0.92,
      color: P.cyan,
      edgeColor: P.axis,
      main: true,
    });
    safeText(g, 'Dense Neuron Web', 500, 795, 24, 'anchor', {
      color: P.gloss,
      a: intro * webA * 0.88,
    });
  }

  // Faithful Fig. 7.4 Left Panel: Vertical bottom-to-top dependency graph
  const vGraphA = Math.max(graphA, tFig);
  if (vGraphA > 0.01) {
    const gx = 470;
    const nodes: readonly {
      y: number;
      kind: 'io' | 'mm' | 'sigma' | 'dots';
      tex: string;
      col: string;
    }[] = [
      {y: 785, kind: 'io', tex: 'x', col: P.gold},
      {y: 685, kind: 'mm', tex: '\\mathrm{MM}^{[1]}', col: P.cyan},
      {y: 590, kind: 'sigma', tex: '\\sigma', col: P.purple},
      {y: 505, kind: 'dots', tex: '\\vdots', col: P.gloss},
      {y: 420, kind: 'mm', tex: '\\mathrm{MM}^{[r-1]}', col: P.cyan},
      {y: 325, kind: 'sigma', tex: '\\sigma', col: P.purple},
      {y: 230, kind: 'mm', tex: '\\mathrm{MM}^{[r]}', col: P.lightCyan},
      {y: 158, kind: 'io', tex: '\\mathrm{MLP}(x)', col: P.green},
    ];

    // Upward connecting arrows
    for (let i = 0; i < nodes.length - 1; i++) {
      const a0 = nodes[i];
      const a1 = nodes[i + 1];
      const off0 = a0.kind === 'mm' ? 28 : a0.kind === 'sigma' ? 24 : 18;
      const off1 = a1.kind === 'mm' ? 28 : a1.kind === 'sigma' ? 24 : 18;
      g.line([gx, a0.y - off0, gx, a1.y + off1], P.gloss, 2.2, vGraphA * 0.82, i !== 2, true);
    }

    // Draw vertical graph nodes
    for (const n of nodes) {
      if (n.kind === 'mm') {
        drawModuleBlock(g, gx, n.y, 178, 52, {
          fill: n.col,
          fill2: P.blue,
          line: P.lightCyan,
          a: vGraphA,
          glow: 10,
          tex: n.tex,
          labelSize: 24,
          main: true,
        });
      } else if (n.kind === 'sigma') {
        drawSigmaNode(g, gx, n.y, 23, {color: n.col, a: vGraphA, glow: 10, texSize: 24, main: true});
      } else if (n.kind === 'dots') {
        g.tex('\\vdots', gx, n.y, 26, 'formula', {color: P.gloss, a: vGraphA});
      } else {
        g.tex(n.tex, gx, n.y, 28, 'formula', {color: n.col, a: vGraphA});
      }
    }

    // Bounded upward signal pulse gliding from x (y=785) to MLP(x) (y=158)
    if (tFeed > 0.01 && tFeed < 0.99) {
      const py = mix(770, 174, tFeed);
      drawGlowDot(g, gx, py, 8.5, P.gold, {a: Math.sin(tFeed * Math.PI) * vGraphA, glow: 18});
    }

    // Grouping bracket 1: Single Layer (MM^[1] + sigma)
    if (tPkg > 0.01) {
      drawBracket(g, gx + 116, 566, 712, 'right', {color: P.gold, st: 2.6, a: tPkg, hook: 16, glow: 10});
      safeText(g, 'Single Layer', gx + 144, 639, 23, 'anchor', {
        color: P.gold,
        a: tPkg,
        align: 'left',
        weight: 700,
      });
    }

    // Grouping bracket 2: MLP Block (two consecutive layers)
    if (tBun > 0.01) {
      drawBracket(g, gx - 116, 204, 446, 'left', {color: P.purple, st: 2.6, a: tBun, hook: 16, glow: 10});
      safeText(g, 'MLP Block', gx - 142, 325, 23, 'anchor', {
        color: P.purple,
        a: tBun,
        align: 'right',
        weight: 700,
      });
    }

    safeText(g, 'Module Graph', gx, 834, 24, 'anchor', {
      color: P.lightCyan,
      a: vGraphA * 0.95,
      weight: 700,
    });
  }

  // Vertical divider
  g.line([920, 190, 920, 810], P.axis, 1.4, Math.max(intro * 0.4, tMlp * 0.65), false, false, true);

  // --- RIGHT STAGE (x = 995..1800, y = 215..785): Concentric Functional Nesting Diagram ---
  const nestA = Math.max(tStand * 0.85, tMlp);
  const rcx = 1390;
  const rcy = 485;
  const shells: readonly {w: number; h: number; col: string; fill: string; tag: string; delay: number}[] = [
    {w: 740, h: 480, col: P.lightCyan, fill: P.blue, tag: '\\mathrm{MM}^{[r]}', delay: 0},
    {w: 600, h: 380, col: P.purple, fill: P.purple, tag: '\\sigma', delay: 30},
    {w: 460, h: 280, col: P.cyan, fill: P.blue, tag: '\\mathrm{MM}^{[2]}', delay: 60},
    {w: 320, h: 185, col: P.purple, fill: P.purple, tag: '\\sigma', delay: 90},
    {w: 184, h: 96, col: P.cyan, fill: P.blue, tag: '\\mathrm{MM}^{[1]}(x)', delay: 120},
  ];

  for (let i = 0; i < shells.length; i++) {
    const sh = shells[i];
    const sA = Math.max(nestA * 0.35, onAt(b, cueFrame(b, 'nestedEq') + sh.delay, 44)) * intro;
    if (sA <= 0.005) continue;
    const x0 = rcx - sh.w * 0.5;
    const y0 = rcy - sh.h * 0.5;
    g.rect([x0, y0, sh.w, sh.h], sh.col, i === 4 ? 2.4 : 1.9, sA * 0.86, true, i === 1 || i === 3, i === 4 ? 10 : 6);
    if (i < 4) {
      g.tex(sh.tag, rcx, y0 + 24, 23, 'formula', {color: sh.col, a: sA});
    } else {
      drawModuleBlock(g, rcx, rcy, sh.w, sh.h, {
        fill: P.cyan,
        fill2: P.blue,
        line: P.gold,
        a: sA,
        glow: 12,
        tex: '\\mathrm{MM}^{[1]}(x)',
        labelSize: 25,
        main: true,
      });
    }
  }

  safeText(g, 'MLP Composition', rcx, 834, 24, 'anchor', {
    color: P.gold,
    a: nestA * 0.95,
    weight: 700,
  });
}

// ===========================================================================
// s03 (L33) · depth_bottleneck_plain_nets (2829f)
// 50-layer plain horizontal stack: cyan forward signal decays, coral backward grad vanishes
// ===========================================================================
function depthBottleneckPlainNets(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tRhythm = on(b, 'rhythm', 48);
  const tStack = on(b, 'stack50', 76);
  const tSig = on(b, 'signalDistort', 240);
  const tGrad = on(b, 'gradVanish', 260);
  const tBar = on(b, 'depthBarrier', 54);
  const tThree = on(b, 'threeModules', 52);
  const tRes = on(b, 'modResidual', 44);
  const tNorm = on(b, 'modNorm', 44);
  const tConv = on(b, 'modConv', 44);

  // Top crisp label + layer depth formula
  safeText(g, 'Plain Deep Stack', 320, 88, 28, 'anchor', {color: P.lightCyan, a: intro * 0.95, weight: 700});
  g.tex(`L = 50 \\text{ plain layers}`, 960, 88, 30, 'formula', {color: P.white, a: Math.max(intro * 0.4, tStack)});
  safeText(g, 'Signal Degradation', 1600, 88, 28, 'anchor', {
    color: P.coral,
    a: Math.max(tSig * 0.6, tBar) * 0.96,
    weight: 700,
  });

  // --- CENTRAL 50-LAYER HORIZONTAL CONDUIT (x = 130..1790, y = 398..486) ---
  const xStart = 130;
  const xEnd = 1790;
  const pipeY = 442;
  const pipeH = 74;

  // Spine tube
  g.line([xStart - 22, pipeY, xEnd + 22, pipeY], P.axis, 2.2, intro * 0.8, true, true);

  // Smoothly interpolate density from 6 alternating modules -> 50 compact plain segments
  const nSegs = 50;
  const segStep = (xEnd - xStart) / nSegs;
  for (let i = 0; i < nSegs; i++) {
    // At tStack=0, highlight every 8th slot nicely; as tStack->1, all 50 thin fins rise smoothly!
    const isCoarse = i % 8 === 0;
    const finA = isCoarse ? intro : tStack;
    if (finA <= 0.01) continue;
    const fx = xStart + i * segStep + 3;
    const fw = mix(isCoarse ? 56 : 16, segStep - 6, tStack);
    const isMM = i % 2 === 0;
    const col = isMM ? P.cyan : P.purple;
    // Fade deeper segments toward muted coral tint as degradation sets in
    const u = i / (nSegs - 1);
    const degFade = mix(1, Math.max(0.32, 1 - 0.65 * u * u), tBar);
    g.data([fx, pipeY - pipeH * 0.5, fw, pipeH], col, finA * degFade * 0.86, isMM && i < 6 ? 6 : 0);
  }

  // Layer markers
  safeText(g, 'Layer 1', xStart + 24, pipeY + 56, 20, 'gloss', {color: P.lightCyan, a: intro * 0.9});
  safeText(g, 'Layer 25', 960, pipeY + 56, 20, 'gloss', {color: P.gloss, a: tStack * 0.9});
  safeText(g, 'Layer 50', xEnd - 24, pipeY + 56, 20, 'gloss', {color: P.coral, a: tStack * 0.9});

  // --- UPPER RIBBON: FORWARD SIGNAL WAVEFORM (y = 185..355) ---
  const axFwd = createAxes2D({
    x0: xStart,
    y0: 345,
    x1: xEnd,
    y1: 195,
    xRange: [0, 1],
    yRange: [-1, 1],
  });
  // Center zero line
  g.line([xStart, axFwd.py(0), xEnd, axFwd.py(0)], P.axis, 1.2, Math.max(tRhythm * 0.5, tSig) * 0.55, false, true, true);
  // Animated cyan forward signal decaying & distorting left-to-right (bounded ease!)
  const fwdProg = Math.max(tRhythm * 0.14, tSig);
  if (fwdProg > 0.01) {
    drawCurve2D(g, axFwd, (u) => plainForwardWave(u), {
      steps: 160,
      color: P.cyan,
      st: 3.4,
      a: 0.96,
      t: fwdProg,
      glow: 12,
      main: true,
    });
    const headU = clamp(fwdProg);
    drawGlowDot(g, axFwd.px(headU), axFwd.py(plainForwardWave(headU)), 6.5, P.lightCyan, {
      a: 0.95,
      glow: 14,
    });
    safeText(g, 'Forward Signal', xStart + 10, 166, 22, 'anchor', {
      color: P.cyan,
      a: Math.min(1, fwdProg * 4),
      align: 'left',
      weight: 700,
    });
    g.tex('\\|z^{(50)}\\| \\text{ distorted}', xEnd - 10, 166, 24, 'formula', {
      color: P.lightCyan,
      a: ease(clamp((fwdProg - 0.72) / 0.28)),
      align: 'right',
    });
  }

  // --- LOWER RIBBON: BACKWARD CORAL GRADIENT PULSE (y = 535..695) ---
  const axBwd = createAxes2D({
    x0: xStart,
    y0: 685,
    x1: xEnd,
    y1: 535,
    xRange: [0, 1],
    yRange: [-1, 1],
  });
  g.line([xStart, axBwd.py(0), xEnd, axBwd.py(0)], P.axis, 1.2, Math.max(tStack * 0.35, tGrad) * 0.55, false, true, true);

  if (tGrad > 0.01) {
    // Draw from right (u=1) toward left (u=1 - tGrad)
    const uMin = 1 - tGrad;
    drawCurve2D(g, axBwd, (u) => plainBackwardGrad(u), {
      steps: 160,
      color: P.coral,
      st: 3.4,
      a: 0.96,
      t: 1,
      xMin: uMin,
      xMax: 1,
      glow: 12,
      main: true,
    });
    drawGlowDot(g, axBwd.px(uMin), axBwd.py(plainBackwardGrad(uMin)), 6.5, P.coral, {
      a: 0.95,
      glow: 14,
    });
    safeText(g, 'Backward Gradient', xEnd - 10, 710, 22, 'anchor', {
      color: P.coral,
      a: Math.min(1, tGrad * 4),
      align: 'right',
      weight: 700,
    });
    g.tex('\\|\\nabla_{W^{[1]}} J\\| \\approx 0', xStart + 10, 710, 24, 'formula', {
      color: P.coral,
      a: ease(clamp((tGrad - 0.65) / 0.35)),
      align: 'left',
    });
  }

  // Subtle coral depth-barrier vertical marker
  if (tBar > 0.01) {
    g.line([1120, 185, 1120, 695], P.coral, 2.0, tBar * 0.55, false, false, true, 8);
  }

  // --- BOTTOM STRIP: THREE MODERN ARCHITECTURAL MODULES (y = 745..845) ---
  if (tThree > 0.01) {
    const mods: readonly {cx: number; label: string; col: string; fill2: string; a: number}[] = [
      {cx: 500, label: 'Residual', col: P.gold, fill2: P.orange, a: tRes},
      {cx: 960, label: 'Normalization', col: P.green, fill2: P.blue, a: tNorm},
      {cx: 1420, label: 'Convolution', col: P.cyan, fill2: P.blue, a: tConv},
    ];
    for (const m of mods) {
      if (m.a <= 0.01) continue;
      drawModuleBlock(g, m.cx, 796, 330, 72, {
        fill: m.col,
        fill2: m.fill2,
        line: m.col,
        a: m.a,
        glow: 12,
        text: m.label,
        labelSize: 26,
        main: true,
      });
    }
  }
}

// ===========================================================================
// s04 (L34) · residual_block_definition (2797f)
// Iconic single Res(z) = z + sigma(MM(sigma(MM(z)))) block with golden bypass wire
// ===========================================================================
function residualBlockDefinition(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tHe = on(b, 'he2015', 44);
  const tEq = on(b, 'resEq', 66);
  const tSplit = on(b, 'splitPaths', 50);
  const tMain = on(b, 'mainBranch', 240);
  const tBypass = on(b, 'bypassWire', 180);
  const tAdd = on(b, 'elemAdd', 54);
  const tDim = on(b, 'sameDim', 52);

  // Top Hero Equation (y = 100)
  if (tEq > 0.005) {
    g.tex(
      `\\mathrm{Res}(\\textcolor{${P.cyan}}{z}) = \\textcolor{${P.gold}}{z} + \\textcolor{${P.lightCyan}}{\\sigma(\\mathrm{MM}(\\sigma(\\mathrm{MM}(z))))}`,
      960,
      100,
      38,
      'formula',
      {color: P.white, a: tEq, write: tEq},
    );
  }
  if (tHe > 0.01) {
    safeText(g, 'He et al., 2015', 1815, 76, 20, 'source', {
      color: P.gloss,
      a: tHe * 0.85,
      align: 'right',
    });
  }

  // Main Schematic Coordinates (y = 260..765, x = 165..1755)
  const yMid = 518;
  const yUpper = 350;
  const xIn = 175;
  const xFork = 415;
  const xAdd = 1505;
  const xOut = 1745;

  // Input stream z -> fork
  g.tex('z', xIn - 24, yMid, 34, 'formula', {color: P.cyan, a: intro});
  g.line([xIn + 14, yMid, xFork - 8, yMid], P.cyan, 3.6, intro, true, true, false, 10);
  drawGlowDot(g, xFork, yMid, 8.5, P.white, {a: intro, glow: 14 + 6 * tSplit, main: true});

  // Upper Nonlinear Main Branch: fork -> MM^[1] -> sigma -> MM^[2] -> sigma -> +
  const b1 = 640;
  const s1 = 860;
  const b2 = 1080;
  const s2 = 1300;
  const branchA = Math.max(intro * 0.85, tSplit);
  const mainGlow = mix(8, 18, clamp(tMain * 2));

  // Entry curve from fork up to MM^[1]
  g.bezier([xFork, yMid], [xFork + 20, yUpper], [b1 - 140, yUpper], [b1 - 88, yUpper], P.cyan, {
    st: 3.4,
    a: branchA,
    arrow: true,
    glow: mainGlow * 0.6,
    main: true,
  });

  // Modules along upper branch
  drawModuleBlock(g, b1, yUpper, 152, 92, {
    fill: P.cyan,
    fill2: P.blue,
    line: P.lightCyan,
    a: branchA,
    glow: mainGlow,
    tex: '\\mathrm{MM}^{[1]}',
    labelSize: 26,
    main: true,
  });
  g.line([b1 + 80, yUpper, s1 - 44, yUpper], P.lightCyan, 3.0, branchA, true, true);
  drawSigmaNode(g, s1, yUpper, 36, {color: P.purple, a: branchA, glow: mainGlow, texSize: 30, main: true});
  g.line([s1 + 40, yUpper, b2 - 84, yUpper], P.lightCyan, 3.0, branchA, true, true);
  drawModuleBlock(g, b2, yUpper, 152, 92, {
    fill: P.cyan,
    fill2: P.blue,
    line: P.lightCyan,
    a: branchA,
    glow: mainGlow,
    tex: '\\mathrm{MM}^{[2]}',
    labelSize: 26,
    main: true,
  });
  g.line([b2 + 80, yUpper, s2 - 44, yUpper], P.lightCyan, 3.0, branchA, true, true);
  drawSigmaNode(g, s2, yUpper, 36, {color: P.purple, a: branchA, glow: mainGlow, texSize: 30, main: true});

  // Exit curve from second sigma down to + node
  g.bezier([s2 + 40, yUpper], [xAdd - 70, yUpper], [xAdd - 12, yMid - 85], [xAdd, yMid - 42], P.lightCyan, {
    st: 3.4,
    a: branchA,
    arrow: true,
    glow: mainGlow * 0.6,
    main: true,
  });

  safeText(g, 'Nonlinear Branch', 960, 250, 24, 'anchor', {
    color: P.lightCyan,
    a: branchA * 0.94,
    weight: 700,
  });

  // Animated cyan pulse traversing the upper branch (bounded ease!)
  if (tMain > 0.01 && tMain < 0.99) {
    const px = mix(xFork + 20, xAdd - 20, tMain);
    const py =
      tMain < 0.14
        ? mix(yMid, yUpper, ease(tMain / 0.14))
        : tMain > 0.86
          ? mix(yUpper, yMid, ease((tMain - 0.86) / 0.14))
          : yUpper;
    drawGlowDot(g, px, py, 9, P.cyan, {a: Math.sin(tMain * Math.PI), glow: 20});
  }

  // --- LOWER RADIANT GOLDEN IDENTITY BYPASS HIGHWAY ---
  const p0: Point = [xFork, yMid];
  const c1: Point = [xFork + 80, 745];
  const c2: Point = [xAdd - 80, 745];
  const p1: Point = [xAdd - 34, yMid + 24];

  // Subtle standby golden wire from intro, then blazing full stroke on bypassWire
  const bypassStrokeT = Math.max(intro * 0.999, tBypass);
  const bypassGlow = mix(10, 24, clamp(tBypass * 2));
  g.bezier(p0, c1, c2, p1, P.gold, {
    st: mix(3.8, 5.2, clamp(tBypass * 2)),
    a: Math.max(intro * 0.65, clamp(tBypass * 3)) * 0.98,
    t: bypassStrokeT,
    arrow: true,
    glow: bypassGlow,
    main: true,
  });

  // Golden identity pulse gliding cleanly along the cubic bypass arc
  if (tBypass > 0.01 && tBypass < 0.99) {
    const [bx, by] = cubicPoint(p0, c1, c2, p1, tBypass);
    drawGlowDot(g, bx, by, 10, P.gold, {a: Math.sin(tBypass * Math.PI), glow: 24});
  }

  safeText(g, 'Identity Bypass', 960, 738, 25, 'anchor', {
    color: P.gold,
    a: Math.max(intro * 0.72, clamp(tBypass * 3)) * 0.96,
    weight: 700,
  });

  // Summation + node & output stream
  drawPlusNode(g, xAdd, yMid, 36, {
    color: P.gold,
    a: intro,
    glow: mix(12, 26, tAdd),
    main: true,
  });

  g.line([xAdd + 40, yMid, xOut - 42, yMid], P.gold, 3.6, intro, true, true, false, 12 + 8 * tAdd);
  g.tex('\\mathrm{Res}(z)', xOut + 14, yMid, 30, 'formula', {color: P.white, a: intro});

  // Matching dimension annotations (R^m everywhere) at sameDim
  if (tDim > 0.01) {
    g.tex('\\mathbb{R}^m', xIn + 86, yMid - 42, 26, 'formula', {color: P.cyan, a: tDim});
    g.tex('\\mathbb{R}^m', 1435, 294, 24, 'formula', {color: P.lightCyan, a: tDim});
    g.tex('\\mathbb{R}^m', 960, 650, 26, 'formula', {color: P.gold, a: tDim});
    g.tex('\\mathbb{R}^m', xOut - 92, yMid - 42, 26, 'formula', {color: P.gold, a: tDim});
    safeText(g, 'Same Dimension m', 960, 818, 25, 'anchor', {
      color: P.gold,
      a: tDim * 0.96,
      weight: 700,
    });
  } else {
    safeText(g, 'Residual Block', 960, 818, 25, 'anchor', {
      color: P.gloss,
      a: intro * 0.9 * offAt(b, cueFrame(b, 'sameDim') - 20, 24),
      weight: 700,
    });
  }
}

// ===========================================================================
// s05 (L35) · resnet_s_stacking_pipeline (2669f)
// Eq. 7.42 ResNet-S horizontal stacking pipeline: Projection -> [Res]*N + Golden Highway -> Linear Head
// ===========================================================================
function resnetSStackingPipeline(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tChain = on(b, 'chainMany', 68);
  const tEq = on(b, 'resnetEq', 68);
  const tHwy = on(b, 'highway', 210);
  const tProj = on(b, 'projFront', 56);
  const tWidth = on(b, 'constWidth', 54);
  const tHead = on(b, 'finalHead', 56);

  // Top Hero Equation (y = 98)
  if (tEq > 0.005) {
    g.tex(
      `\\mathrm{ResNet\\text{-}S}(x) = \\textcolor{${P.green}}{\\mathrm{MM}}\\Big(\\textcolor{${P.gold}}{\\mathrm{Res}}\\big(\\mathrm{Res}(\\cdots \\mathrm{Res}(x))\\big)\\Big)`,
      960,
      98,
      36,
      'formula',
      {color: P.white, a: tEq, write: tEq},
    );
  } else {
    safeText(g, 'ResNet-S', 960, 98, 32, 'anchor', {
      color: P.gold,
      a: intro * offAt(b, cueFrame(b, 'resnetEq') - 24, 24),
      weight: 700,
    });
  }

  const cy = 472;
  const blockH = 128;

  // Constant working-width guide rails spanning the residual stack (x = 420..1490)
  const railA = Math.max(tChain * 0.35, tWidth * 0.85);
  if (railA > 0.01) {
    g.line([435, 290, 1485, 290], P.gold, 1.8, railA * 0.72, false, true, true, 6 * tWidth);
    g.line([435, 725, 1485, 725], P.gold, 1.8, railA * 0.72, false, true, true, 6 * tWidth);
    safeText(g, 'Constant Width', 960, 254, 24, 'anchor', {
      color: P.gold,
      a: Math.max(tChain * 0.45, tWidth) * 0.96,
      weight: 700,
    });
  }

  // --- LEFT: INPUT PROJECTION (x = 125..425) ---
  const projA = Math.max(intro * 0.55, tProj);
  g.tex('x', 132, cy, 32, 'formula', {color: P.lightCyan, a: projA});
  g.tex('\\mathbb{R}^d', 132, cy + 52, 22, 'formula', {color: P.gloss, a: projA});

  // Dimension-changing trapezoid polygon from input d to hidden width m
  g.poly(
    [
      [164, cy - 30],
      [242, cy - 62],
      [242, cy + 62],
      [164, cy + 30],
    ],
    {
      fill: P.cyan,
      fill2: P.blue,
      line: P.lightCyan,
      st: 1.6,
      a: projA * 0.68,
      fillAlpha: 0.24,
      main: true,
    },
  );
  // Clean projection block
  drawModuleBlock(g, 316, cy, 144, blockH, {
    fill: P.blue,
    fill2: P.cyan,
    line: P.lightCyan,
    a: projA,
    glow: 10 + 8 * tProj,
    tex: '\\mathrm{MM}_{\\mathrm{in}}',
    labelSize: 25,
    main: true,
  });
  safeText(g, 'Input Projection', 316, 766, 22, 'anchor', {
    color: P.lightCyan,
    a: projA * 0.94,
    weight: 700,
  });

  // --- MIDDLE: CHAIN OF CONSTANT-WIDTH Res BLOCKS + CONTINUOUS GOLDEN HIGHWAY ---
  const resXs: readonly number[] = [550, 795, 1125, 1370];
  const resW = 128;
  const hwyY = 648;

  // Connector from projection to first Res
  g.line([392, cy, resXs[0] - resW * 0.5 - 28, cy], P.lightCyan, 3.0, intro, true, true);
  g.tex('\\mathbb{R}^m', 428, cy - 36, 22, 'formula', {color: P.gold, a: Math.max(intro * 0.6, tWidth)});

  for (let i = 0; i < resXs.length; i++) {
    const rx = resXs[i];
    const bA = i === 0 ? intro : onAt(b, cueFrame(b, 'chainMany') + (i - 1) * 26, 48);
    if (bA <= 0.005) continue;

    // Fork dot before block
    const fx = rx - resW * 0.5 - 20;
    const ax = rx + resW * 0.5 + 24;
    drawGlowDot(g, fx, cy, 5.5, P.gold, {a: bA, glow: 8});

    // Main Res block
    drawModuleBlock(g, rx, cy, resW, blockH, {
      fill: P.cyan,
      fill2: P.blue,
      line: P.lightCyan,
      a: bA,
      glow: 10,
      tex: `\\mathrm{Res}`,
      labelSize: 28,
      main: true,
    });
    g.line([fx + 6, cy, rx - resW * 0.5 - 4, cy], P.cyan, 2.6, bA, true, false);
    g.line([rx + resW * 0.5 + 4, cy, ax - 19, cy], P.cyan, 2.6, bA, true, false);

    // Golden bypass arc linking into continuous highway rail
    g.bezier([fx, cy + 4], [fx + 14, hwyY], [ax - 14, hwyY], [ax, cy + 20], P.gold, {
      st: 3.8,
      a: bA * 0.96,
      arrow: true,
      glow: 14 + 8 * clamp(tHwy * 2),
      main: true,
    });

    // Summation + node
    drawPlusNode(g, ax, cy, 18, {color: P.gold, a: bA, glow: 12, main: true});

    // Inter-block arrow (or ellipsis between block 2 and block 3)
    if (i === 0 || i === 2) {
      const nx = resXs[i + 1] - resW * 0.5 - 26;
      g.line([ax + 21, cy, nx, cy], P.gold, 2.8, bA, true, true);
    } else if (i === 1) {
      g.line([ax + 21, cy, 918, cy], P.gold, 2.6, bA, false, true, true);
      g.tex('\\cdots', 960, cy, 38, 'formula', {color: P.gold, a: bA});
      g.line([1002, cy, resXs[2] - resW * 0.5 - 26, cy], P.gold, 2.6, bA, true, true, true);
    }
  }

  // Unified golden highway underline glow & traveling pulse
  if (tHwy > 0.01) {
    const hwEnd = mix(460, 1465, tHwy);
    g.line([460, hwyY + 26, hwEnd, hwyY + 26], P.gold, 2.4, Math.min(1, tHwy * 3) * 0.72, false, false, false, 14);
    if (tHwy < 0.99) {
      drawGlowDot(g, hwEnd, hwyY + 26, 8.5, P.gold, {a: Math.sin(tHwy * Math.PI), glow: 22});
    }
  }
  safeText(g, 'Residual Highway', 960, 766, 24, 'anchor', {
    color: P.gold,
    a: Math.max(tChain * 0.7, tHwy) * 0.96,
    weight: 700,
  });

  // --- RIGHT: FINAL LINEAR HEAD (x = 1500..1800) ---
  const headA = Math.max(tChain * 0.55, tHead);
  g.line([1470, cy, 1528, cy], P.gold, 3.0, headA, true, true);
  drawModuleBlock(g, 1604, cy, 142, blockH, {
    fill: P.green,
    fill2: P.blue,
    line: P.green,
    a: headA,
    glow: 10 + 10 * tHead,
    tex: '\\mathrm{MM}_{\\mathrm{out}}',
    labelSize: 25,
    main: true,
  });
  g.line([1678, cy, 1742, cy], P.green, 3.2, headA, true, true, false, 10 * tHead);
  g.tex('\\hat{y}', 1776, cy, 34, 'formula', {color: P.green, a: headA});
  g.tex('\\mathbb{R}^k', 1776, cy + 52, 22, 'formula', {color: P.gloss, a: headA});
  safeText(g, 'Linear Head', 1604, 766, 22, 'anchor', {
    color: P.green,
    a: headA * 0.94,
    weight: 700,
  });
}

// ===========================================================================
// s06 (L36) · why_add_identity_skip_question (2379f + 180f hold · QUESTION #3)
// Same theoretical expressivity vs dramatic empirical training error gap
// CRITICAL: Keep y >= 765 completely clear for automatic 3s golden arc at (960, 831)!
// ===========================================================================
function whyAddIdentitySkipQuestion(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tEq = on(b, 'resEq', 54);
  const tSide = on(b, 'sideBySide', 56);
  const tEquiv = on(b, 'equivExpress', 56);
  const tSame = on(b, 'sameMap', 50);
  const tEmp = on(b, 'empError', 240);
  const tQ = on(b, 'questionPose', 56);

  // Top Equation (y = 88)
  if (tEq > 0.005) {
    g.tex(
      `\\mathrm{Res}(z) = \\textcolor{${P.gold}}{z} + \\sigma(\\mathrm{MM}(\\sigma(\\mathrm{MM}(z))))`,
      960,
      88,
      36,
      'formula',
      {color: P.white, a: tEq, write: tEq},
    );
  }

  // --- UPPER HALF (y = 175..430): Side-by-side Plain vs Residual Block ---
  const yBlock = 278;

  // Left: Plain 2-layer block (x = 155..765)
  const leftA = Math.max(intro * 0.88, tSide);
  g.tex('z', 175, yBlock, 26, 'formula', {color: P.cyan, a: leftA});
  g.line([198, yBlock, 248, yBlock], P.cyan, 2.8, leftA, true, true);
  drawModuleBlock(g, 315, yBlock, 114, 74, {
    fill: P.cyan,
    fill2: P.blue,
    line: P.lightCyan,
    a: leftA,
    glow: 8,
    tex: '\\mathrm{MM}',
    labelSize: 22,
    main: true,
  });
  g.line([376, yBlock, 412, yBlock], P.lightCyan, 2.4, leftA, true, false);
  drawSigmaNode(g, 444, yBlock, 24, {color: P.purple, a: leftA, glow: 8, texSize: 22, main: true});
  g.line([472, yBlock, 506, yBlock], P.lightCyan, 2.4, leftA, true, false);
  drawModuleBlock(g, 572, yBlock, 114, 74, {
    fill: P.cyan,
    fill2: P.blue,
    line: P.lightCyan,
    a: leftA,
    glow: 8,
    tex: '\\mathrm{MM}',
    labelSize: 22,
    main: true,
  });
  g.line([632, yBlock, 668, yBlock], P.lightCyan, 2.4, leftA, true, false);
  drawSigmaNode(g, 700, yBlock, 24, {color: P.purple, a: leftA, glow: 8, texSize: 22, main: true});
  g.line([728, yBlock, 772, yBlock], P.coral, 2.8, leftA, true, true);
  safeText(g, 'Plain Block', 475, 198, 25, 'anchor', {color: P.coral, a: leftA, weight: 700});

  // Center: Dashed bidirectional equivalence arrow (Same Expressivity)
  const eqvA = Math.max(tSide * 0.4, tEquiv);
  if (eqvA > 0.01) {
    g.line([830, yBlock, 1090, yBlock], P.gloss, 2.4, eqvA * 0.88, true, true, true);
    g.line([1090, yBlock, 830, yBlock], P.gloss, 2.4, eqvA * 0.88, true, false, true);
    safeText(g, 'Same Expressivity', 960, yBlock - 34, 22, 'anchor', {
      color: P.white,
      a: Math.max(eqvA, tSame) * 0.94,
    });
  }

  // Right: Residual 2-layer block with golden +z bypass (x = 1138..1780)
  const rightA = Math.max(intro * 0.88, tSide);
  const rFork = 1180;
  const rAdd = 1726;
  g.tex('z', 1136, yBlock, 26, 'formula', {color: P.cyan, a: rightA});
  g.line([1154, yBlock, rFork - 6, yBlock], P.cyan, 2.8, rightA, false, true);
  drawGlowDot(g, rFork, yBlock, 6.5, P.gold, {a: rightA, glow: 10});

  g.line([rFork + 6, yBlock, 1218, yBlock], P.cyan, 2.4, rightA, true, false);
  drawModuleBlock(g, 1280, yBlock, 108, 74, {
    fill: P.cyan,
    fill2: P.blue,
    line: P.lightCyan,
    a: rightA,
    glow: 8,
    tex: '\\mathrm{MM}',
    labelSize: 22,
    main: true,
  });
  g.line([1338, yBlock, 1372, yBlock], P.lightCyan, 2.4, rightA, true, false);
  drawSigmaNode(g, 1402, yBlock, 23, {color: P.purple, a: rightA, glow: 8, texSize: 22, main: true});
  g.line([1428, yBlock, 1462, yBlock], P.lightCyan, 2.4, rightA, true, false);
  drawModuleBlock(g, 1524, yBlock, 108, 74, {
    fill: P.cyan,
    fill2: P.blue,
    line: P.lightCyan,
    a: rightA,
    glow: 8,
    tex: '\\mathrm{MM}',
    labelSize: 22,
    main: true,
  });
  g.line([1582, yBlock, 1614, yBlock], P.lightCyan, 2.4, rightA, true, false);
  drawSigmaNode(g, 1644, yBlock, 22, {color: P.purple, a: rightA, glow: 8, texSize: 21, main: true});
  g.line([1670, yBlock, rAdd - 25, yBlock], P.lightCyan, 2.4, rightA, true, false);

  // Golden bypass arc beneath the right block (y = 398, well above lower plot!)
  g.bezier([rFork, yBlock + 6], [rFork + 55, 405], [rAdd - 55, 405], [rAdd, yBlock + 26], P.gold, {
    st: 4.4,
    a: rightA,
    arrow: true,
    glow: mix(12, 24, tQ),
    main: true,
  });
  drawPlusNode(g, rAdd, yBlock, 22, {color: P.gold, a: rightA, glow: mix(12, 24, tQ), main: true});
  g.line([rAdd + 25, yBlock, 1790, yBlock], P.gold, 2.8, rightA, true, true);
  safeText(g, 'Residual Block', 1455, 198, 25, 'anchor', {color: P.gold, a: rightA, weight: 700});
  safeText(g, 'Skip Addition +z', 1455, 412, 22, 'anchor', {
    color: P.gold,
    a: Math.max(rightA * 0.85, tQ),
    weight: 700,
  });

  // --- LOWER HALF (y = 485..730): Empirical Training Error Gap ---
  // Strictly <= 750 so (960, 831) countdown ring has 80+ px pure black clearance!
  const axErr = createAxes2D({
    x0: 320,
    y0: 716,
    x1: 1600,
    y1: 488,
    xRange: [0, 1],
    yRange: [0, 1],
  });
  const plotA = Math.max(intro * 0.35, clamp(tEmp * 3));
  drawAxes2D(g, axErr, {
    a: plotA * 0.85,
    xTicks: [0.25, 0.5, 0.75, 1],
    yTicks: [0.2, 0.5, 0.8],
    xFmt: (v) => `${Math.round(v * 60)}k`,
    yFmt: (v) => `${Math.round(v * 100)}%`,
    gridAlpha: 0.12,
    axisColor: P.gloss,
    main: true,
  });
  safeText(g, 'Training Error', 240, 602, 22, 'anchor', {color: P.gloss, a: plotA * 0.9, align: 'right'});

  const curveProg = Math.max(intro * 0.12, tEmp);
  drawCurve2D(g, axErr, (t) => plainTrainError(t), {
    steps: 100,
    color: P.coral,
    st: 3.6,
    a: plotA * 0.95,
    t: curveProg,
    glow: 10,
    main: true,
  });
  drawCurve2D(g, axErr, (t) => resTrainError(t), {
    steps: 100,
    color: P.gold,
    st: 4.0,
    a: plotA * 0.98,
    t: curveProg,
    glow: 14,
    main: true,
  });

  // Direct curve end-labels (zero overlap)
  const endLabA = ease(clamp((tEmp - 0.65) / 0.35));
  if (endLabA > 0.01) {
    safeText(g, 'Plain 56-Layer', 1618, axErr.py(plainTrainError(1)) - 2, 22, 'anchor', {
      color: P.coral,
      a: endLabA,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'ResNet 56-Layer', 1618, axErr.py(resTrainError(1)) - 2, 22, 'anchor', {
      color: P.gold,
      a: endLabA,
      align: 'left',
      weight: 700,
    });
  }

  // Crisp Question Prompt right above the error plot (centered at y = 456, far from (960, 831)!)
  if (tQ > 0.01) {
    safeText(g, 'Why Easier?', 960, 454, 30, 'question', {
      color: P.gold,
      a: tQ,
      weight: 700,
    });
  }
}

// ===========================================================================
// s07 (L37) · modeling_the_difference_story (2396f)
// Vector triangle z + (y - z) = y, algebraic shift of -z -> +z, weights -> 0 identity collapse
// ===========================================================================
function modelingTheDifferenceStory(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tZ = on(b, 'repZ', 52);
  const tY = on(b, 'targetY', 52);
  const tHard = on(b, 'hardScratch', 54);
  const tRes = on(b, 'residualVec', 58);
  const tEq = on(b, 'modelDiffEq', 56);
  const tMove = on(b, 'moveZ', 64);
  const tZero = on(b, 'zeroWeights', 140);

  // Top Hero Equation (y = 100): phaseSwap from y - z = F(z) -> y = z + F(z)
  const [diffEqA, resEqA] = phaseSwap(tMove);
  if (diffEqA > 0.005 && tEq > 0.005) {
    g.tex(
      `\\textcolor{${P.green}}{y} - \\textcolor{${P.cyan}}{z} = \\sigma(\\mathrm{MM}(\\sigma(\\mathrm{MM}(z))))`,
      960,
      100,
      38,
      'formula',
      {color: P.white, a: diffEqA * tEq, write: tEq},
    );
  }
  if (resEqA > 0.005) {
    g.tex(
      `\\textcolor{${P.green}}{y} = \\textcolor{${P.gold}}{z} + \\sigma(\\mathrm{MM}(\\sigma(\\mathrm{MM}(z))))`,
      960,
      100,
      38,
      'formula',
      {color: P.white, a: resEqA, write: 1, glow: 8 * tZero},
    );
  }

  // --- LEFT STAGE (x = 155..1020, y = 205..790): Vector Space Intuition ---
  const axVec = createAxes2D({
    x0: 210,
    y0: 760,
    x1: 990,
    y1: 215,
    xRange: [0, 10],
    yRange: [0, 7],
  });
  drawAxes2D(g, axVec, {
    a: intro * 0.72,
    xTicks: [2, 4, 6, 8],
    yTicks: [2, 4, 6],
    gridAlpha: 0.12,
    axisColor: P.axis,
    main: true,
  });
  safeText(g, 'Vector Space', 600, 824, 24, 'anchor', {color: P.gloss, a: intro * 0.9, weight: 700});

  const pO: Point = [axVec.px(0), axVec.py(0)];
  const pZ: Point = [axVec.px(7.1), axVec.py(4.7)];
  const pY: Point = [axVec.px(8.35), axVec.py(5.85)];

  // Long cyan representation vector z
  const zProg = Math.max(intro * 0.35, tZ);
  const curZ: Point = [mix(pO[0], pZ[0], zProg), mix(pO[1], pZ[1], zProg)];
  g.line([pO[0], pO[1], curZ[0], curZ[1]], P.cyan, 4.4, intro, true, true, false, 12);
  if (zProg > 0.7) {
    drawGlowDot(g, pZ[0], pZ[1], 7.5, P.cyan, {a: ease((zProg - 0.7) / 0.3), glow: 12});
    g.tex('\\textcolor{' + P.cyan + '}{z}', mix(pO[0], pZ[0], 0.52) - 24, mix(pO[1], pZ[1], 0.52) + 34, 34, 'formula', {
      a: ease((zProg - 0.7) / 0.3),
    });
  }

  // Target vector y (bright green)
  if (tY > 0.01) {
    const curY: Point = [mix(pO[0], pY[0], tY), mix(pO[1], pY[1], tY)];
    g.line([pO[0], pO[1], curY[0], curY[1]], P.green, 3.8, tY * 0.88, true, true, false, 10);
    drawGlowDot(g, pY[0], pY[1], 8.5, P.green, {a: tY, glow: 16});
    g.tex('\\textcolor{' + P.green + '}{y}', pY[0] + 34, pY[1] - 10, 34, 'formula', {a: tY});
  }

  // Dashed coral curved path from origin to y: reconstructing full target from scratch is hard
  if (tHard > 0.01) {
    const hardDim = mix(1, 0.25, tRes);
    g.bezier(pO, [axVec.px(1.6), axVec.py(5.8)], [axVec.px(4.8), axVec.py(6.8)], pY, P.coral, {
      st: 2.6,
      a: tHard * hardDim * 0.9,
      t: tHard,
      dashed: true,
      arrow: true,
      glow: 6,
    });
    safeText(g, 'Full Target', axVec.px(3.5), axVec.py(6.25), 22, 'anchor', {
      color: P.coral,
      a: tHard * hardDim * 0.9,
    });
  }

  // Short radiant golden difference vector y - z
  if (tRes > 0.01) {
    const curD: Point = [mix(pZ[0], pY[0], tRes), mix(pZ[1], pY[1], tRes)];
    g.line([pZ[0], pZ[1], curD[0], curD[1]], P.gold, 5.2, tRes, true, true, false, 20);
    g.tex(`\\textcolor{${P.gold}}{y - z}`, pY[0] - 4, pZ[1] + 22, 30, 'formula', {a: tRes});
    safeText(g, 'Residual', pZ[0] + 92, pZ[1] + 58, 22, 'anchor', {
      color: P.gold,
      a: tRes * 0.95,
      weight: 700,
    });
  }

  // Subtle vertical separator
  g.line([1065, 200, 1065, 795], P.axis, 1.4, Math.max(intro * 0.35, tMove * 0.65), false, false, true);

  // --- RIGHT STAGE (x = 1125..1790, y = 225..780): Weight -> 0 Identity Default ---
  const rA = Math.max(intro * 0.45, tEq);
  const wScale = 1 - tZero; // smoothly collapses from 1.0 down to 0.0!
  const rx0 = 1165;
  const rxFork = 1235;
  const rxAdd = 1690;
  const ryMid = 485;
  const ryTop = 335;

  // Input z
  g.tex('z', rx0 - 22, ryMid, 28, 'formula', {color: P.cyan, a: rA});
  g.line([rx0, ryMid, rxFork - 6, ryMid], P.cyan, 3.2, rA, false, true);
  drawGlowDot(g, rxFork, ryMid, 7, P.gold, {a: rA, glow: 12});

  // Upper nonlinear branch dims smoothly as ||W|| -> 0
  const branchVis = rA * mix(0.18, 1.0, wScale);
  g.bezier([rxFork, ryMid], [rxFork + 20, ryTop], [1310, ryTop], [1338, ryTop], P.cyan, {
    st: 2.8,
    a: branchVis,
    arrow: true,
    main: true,
  });
  drawModuleBlock(g, 1462, ryTop, 236, 86, {
    fill: P.cyan,
    fill2: P.blue,
    line: P.lightCyan,
    a: branchVis,
    glow: 10 * wScale,
    main: true,
  });
  g.tex('F_W(z)', 1462, ryTop, 28, 'formula', {color: P.white, a: branchVis});
  g.bezier([1584, ryTop], [rxAdd - 35, ryTop], [rxAdd, ryMid - 60], [rxAdd, ryMid - 32], P.lightCyan, {
    st: 2.8,
    a: branchVis,
    arrow: true,
    main: true,
  });

  // Golden identity wire shines brighter as weights drop to zero
  g.bezier([rxFork, ryMid + 6], [rxFork + 40, 625], [rxAdd - 40, 625], [rxAdd, ryMid + 30], P.gold, {
    st: mix(4.0, 5.6, tZero),
    a: rA,
    arrow: true,
    glow: mix(14, 28, tZero),
    main: true,
  });
  drawPlusNode(g, rxAdd, ryMid, 26, {color: P.gold, a: rA, glow: mix(12, 24, tZero), main: true});
  g.line([rxAdd + 30, ryMid, 1775, ryMid], P.gold, 3.4, rA, true, true, false, 14);
  const [outYA, outZA] = phaseSwap(tZero);
  if (outYA > 0.01) {
    g.tex('y', 1802, ryMid, 30, 'formula', {color: P.gold, a: rA * outYA});
  }
  if (outZA > 0.01) {
    g.tex('z', 1802, ryMid, 30, 'formula', {color: P.gold, a: rA * outZA});
  }

  // Weight norm gauge bar below the mini-block (y = 690..740)
  const gx0 = 1230;
  const gx1 = 1690;
  const gy = 716;
  g.line([gx0, gy, gx1, gy], P.axis, 4.0, rA * 0.75, false, true);
  const curW = mix(gx0, gx1, wScale);
  if (wScale > 0.01) {
    g.line([gx0, gy, curW, gy], P.cyan, 5.2, rA * 0.95, false, false, false, 10);
  }
  const [knobCyanA, knobGoldA] = crossfade(tZero);
  if (knobCyanA > 0.01) {
    drawGlowDot(g, curW, gy, 9.5, P.lightCyan, {a: rA * knobCyanA, glow: 14});
  }
  if (knobGoldA > 0.01) {
    drawGlowDot(g, curW, gy, 9.5, P.gold, {a: rA * knobGoldA, glow: 18});
  }
  if (knobCyanA > 0.01) {
    g.tex(`\\|W\\| \\to 0`, 1460, 672, 26, 'formula', {
      color: P.gloss,
      a: Math.max(rA * 0.5, tZero) * knobCyanA,
    });
  }
  if (knobGoldA > 0.01) {
    g.tex(`\\|W\\| \\to 0`, 1460, 672, 26, 'formula', {
      color: P.gold,
      a: Math.max(rA * 0.5, tZero) * knobGoldA,
    });
  }

  safeText(g, 'Identity Default', 1460, 824, 24, 'anchor', {
    color: P.gold,
    a: Math.max(rA * 0.55, tZero) * 0.96,
    weight: 700,
  });
}

// ===========================================================================
// s08 (L38) · two_or_three_layers_empirical (2732f)
// 4 parallel branch depths (1, 2, 3, L layers) + empirical sweet-spot gauge at 2-3 layers
// ===========================================================================
function twoOrThreeLayersEmpirical(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tTwo = on(b, 'twoLayers', 44);
  const tOne = on(b, 'oneLayer', 44);
  const tThree = on(b, 'threeLayers', 44);
  const tTen = on(b, 'tenLayers', 44);
  const tEmp = on(b, 'empiricalTest', 180);
  const tSweet = on(b, 'sweetSpot', 64);
  const tInter = on(b, 'interplay', 56);

  // Top crisp title labels
  safeText(g, 'Branch Depth', 565, 96, 30, 'anchor', {color: P.lightCyan, a: intro * 0.95, weight: 700});
  safeText(g, 'Empirical Performance', 1455, 96, 30, 'anchor', {
    color: P.gold,
    a: Math.max(intro * 0.45, clamp(tEmp * 3)) * 0.95,
    weight: 700,
  });

  const rowYs: readonly number[] = [235, 385, 535, 685];
  const rowCues: readonly number[] = [tOne, tTwo, tThree, tTen];

  // Golden sweet-spot backdrop band behind Rows 2 & 3 (2 Layers & 3 Layers)
  if (tSweet > 0.01) {
    g.rect([128, 314, 1664, 294], P.gold, 2.2, tSweet * 0.82, true, true, 12);
    safeText(g, '2–3 Layers Best', 1668, 344, 23, 'anchor', {
      color: P.gold,
      a: tSweet * 0.98,
      align: 'right',
      weight: 700,
    });
  }

  for (let i = 0; i < BRANCH_DEPTH_SPECS.length; i++) {
    const sp = BRANCH_DEPTH_SPECS[i];
    const ry = rowYs[i];
    const focusBoost = rowCues[i];
    const rowDim = sp.sweet ? 1 : mix(1, 0.42, tSweet);
    const rowA = intro * rowDim;

    // Row label (left) with smooth sweet-spot crossfade
    const [lblWhiteA, lblGoldA] = crossfade(sp.sweet ? tSweet : 0);
    if (lblWhiteA > 0.01) {
      safeText(g, sp.label, 250, ry, 25, 'anchor', {
        color: P.white,
        a: rowA * lblWhiteA,
        align: 'right',
        weight: 700,
      });
    }
    if (lblGoldA > 0.01) {
      safeText(g, sp.label, 250, ry, 25, 'anchor', {
        color: P.gold,
        a: rowA * lblGoldA,
        align: 'right',
        weight: 700,
      });
    }

    // Left mini residual block schematic (x = 295..1030)
    const xFork = 325;
    const xAdd = 985;
    g.line([285, ry, xFork, ry], P.cyan, 2.4, rowA, false, true);
    drawGlowDot(g, xFork, ry, 5.2, P.gold, {a: rowA, glow: 8});

    // Internal layers inside the branch
    const innerX0 = 380;
    const innerX1 = 925;
    if (sp.layers <= 3) {
      const n = sp.layers;
      const bw = n === 1 ? 150 : n === 2 ? 124 : 102;
      const spacing = (innerX1 - innerX0) / n;
      for (let k = 0; k < n; k++) {
        const bx = innerX0 + (k + 0.5) * spacing;
        const prevX = k === 0 ? xFork + 6 : innerX0 + (k - 0.5) * spacing + bw * 0.5 + 30;
        g.line([prevX, ry, bx - bw * 0.5 - 6, ry], P.lightCyan, 2.2, rowA, true, false);
        drawModuleBlock(g, bx, ry, bw, 50, {
          fill: sp.sweet ? P.cyan : P.blue,
          fill2: P.blue,
          line: P.lightCyan,
          a: rowA,
          glow: 6 + 8 * focusBoost,
          tex: '\\mathrm{MM}',
          labelSize: 21,
          main: true,
        });
        if (sp.sweet && tSweet > 0.01) {
          g.rect([bx - bw * 0.5, ry - 25, bw, 50], P.gold, 2.0, rowA * tSweet * 0.9, false, false, 8);
        }
        g.line([bx + bw * 0.5 + 4, ry, bx + bw * 0.5 + 28, ry], P.lightCyan, 2.0, rowA, false, false);
        drawSigmaNode(g, bx + bw * 0.5 + 28, ry, 14, {
          color: P.purple,
          a: rowA,
          glow: 6,
          texSize: 20,
          main: false,
        });
      }
      const lastEnd = innerX0 + (n - 0.5) * spacing + bw * 0.5 + 44;
      g.line([lastEnd, ry, xAdd - 22, ry], P.lightCyan, 2.2, rowA, true, false);
    } else {
      // L Layers (10 / many): compact series with ellipsis
      const slots: readonly number[] = [420, 545, 765, 885];
      g.line([xFork + 6, ry, slots[0] - 42, ry], P.lightCyan, 2.2, rowA, true, false);
      for (let k = 0; k < slots.length; k++) {
        const bx = slots[k];
        drawModuleBlock(g, bx, ry, 76, 46, {
          fill: P.blue,
          fill2: P.axis,
          line: P.coral,
          a: rowA,
          glow: 4 + 6 * focusBoost,
          tex: '\\mathrm{MM}',
          labelSize: 20,
          main: true,
        });
        if (k === 0 || k === 2) {
          g.line([bx + 40, ry, slots[k + 1] - 42, ry], P.axis, 2.0, rowA, true, false);
        }
      }
      g.tex('\\cdots', 655, ry, 30, 'formula', {color: P.coral, a: rowA});
      g.line([slots[3] + 40, ry, xAdd - 22, ry], P.coral, 2.2, rowA, true, false);
    }

    // Golden skip arc curving cleanly over/under each row
    g.bezier([xFork, ry + 6], [xFork + 50, ry + 58], [xAdd - 50, ry + 58], [xAdd, ry + 20], P.gold, {
      st: sp.sweet ? 3.8 : 2.8,
      a: rowA * 0.96,
      arrow: true,
      glow: sp.sweet ? 14 : 6,
      main: true,
    });
    drawPlusNode(g, xAdd, ry, 18, {color: P.gold, a: rowA, glow: sp.sweet ? 12 : 6, main: true});
    g.line([xAdd + 22, ry, 1045, ry], P.gold, 2.4, rowA, true, true);

    // --- RIGHT HALF: ALIGNED EMPIRICAL PERFORMANCE BARS (x = 1150..1765) ---
    const barX0 = 1155;
    const barMaxW = 590;
    const barW = barMaxW * sp.score * Math.max(0.08, tEmp);
    g.line([barX0, ry + 24, barX0 + barMaxW, ry + 24], P.axis, 1.4, intro * 0.45, false, true);

    const [baseBarA, sweetBarA] = crossfade(sp.sweet ? tSweet : 0);
    if (baseBarA > 0.01) {
      g.gradRect([barX0, ry - 22, barW, 44], P.cyan, P.blue, {
        dir: 'x',
        line: P.lightCyan,
        st: 1.5,
        a: rowA * baseBarA * 0.88,
        glow: 8,
        main: true,
      });
    }
    if (sweetBarA > 0.01) {
      g.gradRect([barX0, ry - 22, barW, 44], P.gold, P.green, {
        dir: 'x',
        line: P.gold,
        st: 2.0,
        a: rowA * sweetBarA * 0.96,
        glow: 16,
        main: true,
      });
    }
  }

  // Bottom clean scientific interplay strip (y = 824)
  if (tInter > 0.01) {
    safeText(g, 'Mathematical Intuition', 705, 824, 24, 'anchor', {
      color: P.lightCyan,
      a: tInter * 0.95,
      align: 'right',
      weight: 700,
    });
    g.line([745, 824, 1175, 824], P.gold, 2.4, tInter * 0.88, true, false, false, 10);
    g.line([1175, 824, 745, 824], P.gold, 2.4, tInter * 0.88, true, false, false, 10);
    safeText(g, 'Empirical Testing', 1215, 824, 24, 'anchor', {
      color: P.gold,
      a: tInter * 0.95,
      align: 'left',
      weight: 700,
    });
  }
}

// ===========================================================================
// s09 (L39) · optimization_conditioning_view (2947f)
// Cinema3D Dual 3D Loss Landscapes: Ill-Conditioned Narrow Canyon vs Well-Conditioned Smooth Bowl
// ===========================================================================
function optimizationConditioningView(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tComp = on(b, 'compare', 54);
  const tCond = on(b, 'identityCond', 60);
  const tSgd = on(b, 'sgdRoll', 460);
  const tHwy = on(b, 'highwayGrad', 56);
  const tBoth = on(b, 'bothViews', 52);

  // Top Hero Conditioning Formula (y = 92)
  if (tCond > 0.005) {
    g.tex(
      `\\frac{\\partial\\,\\mathrm{Res}(z)}{\\partial z} = \\textcolor{${P.gold}}{I} + \\frac{\\partial F(z)}{\\partial z}`,
      960,
      92,
      36,
      'formula',
      {color: P.white, a: tCond, write: tCond, glow: 6 * tBoth},
    );
  } else {
    safeText(g, 'Optimization Conditioning', 960, 92, 30, 'anchor', {
      color: P.lightCyan,
      a: intro * offAt(b, cueFrame(b, 'identityCond') - 24, 24),
      weight: 700,
    });
  }

  // Smooth bounded 3D camera yaw settle (finishes completely by frame 636 -> zero shimmer on stableFrames!)
  const yawT = ease(clamp((b.frame - cueFrame(b, 'optTheory')) / 480));
  const yawL = mix(-0.74, -0.58, yawT);
  const yawR = mix(-0.78, -0.60, yawT);

  // --- LEFT 3D STAGE (cx = 495, cy = 486): Ill-Conditioned Narrow Canyon (Plain Deep Net) ---
  const camL = makeCam3D({
    yaw: yawL,
    pitch: 0.48,
    dist: 5.8,
    cx: 495,
    cy: 486,
    scale: 730,
    target: [0, 0, 0.48],
  });

  drawGrid3D(g, camL, {
    xRange: [-1.35, 1.35],
    yRange: [-1.35, 1.35],
    z: 0,
    stepX: 0.675,
    stepY: 0.675,
    color: P.coral,
    borderColor: P.orange,
    a: intro * 0.24,
    borderAlpha: intro * 0.55,
    main: true,
  });
  drawAxes3D(g, camL, {
    xRange: [-1.35, 1.35],
    yRange: [-1.35, 1.35],
    zRange: [0, 1.5],
    origin: [-1.35, -1.35, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.72,
    main: true,
  });

  drawSurface3D(g, camL, (u, v) => illConditionedLossZ(u, v), [-1.25, 1.25], [-1.25, 1.25], {
    nu: 18,
    nv: 18,
    color: P.coral,
    color2: P.magenta,
    wireColor: P.orange,
    wireSt: 0.68,
    a: intro * 0.68,
    yMaxScreen: 840,
    main: true,
  });

  // Left SGD zigzag trajectory bouncing violently across the narrow canyon walls
  const illPts = sliceVec3Path(ILL_SGD_PATH, Math.max(0.06 * tComp, tSgd));
  if (illPts.length >= 2) {
    drawCurve3D(g, camL, illPts, P.white, {st: 3.4, a: 0.96, glow: 14, main: true});
    const tip = camL.project(illPts[illPts.length - 1]);
    if (tip.visible) {
      drawGlowDot(g, tip.x, tip.y, 7.5, P.yellow, {a: 0.98, glow: 18});
    }
  }

  safeText(g, 'Ill-Conditioned', 495, 202, 26, 'anchor', {
    color: P.coral,
    a: Math.max(intro * 0.78, tComp),
    weight: 700,
  });
  if (tHwy > 0.01) {
    g.tex(`\\prod_{k=1}^{L} \\frac{\\partial z^{[k]}}{\\partial z^{[k-1]}}`, 495, 814, 24, 'formula', {
      color: P.coral,
      a: tHwy * 0.94,
    });
  } else {
    safeText(g, 'Plain Deep Net', 495, 814, 23, 'anchor', {
      color: P.gloss,
      a: intro * 0.85 * offAt(b, cueFrame(b, 'highwayGrad') - 20, 24),
    });
  }

  // Center vertical divider
  g.line([960, 178, 960, 825], P.axis, 1.4, intro * 0.55, false, false, true);

  // --- RIGHT 3D STAGE (cx = 1425, cy = 486): Well-Conditioned Smooth Bowl (ResNet) ---
  const camR = makeCam3D({
    yaw: yawR,
    pitch: 0.48,
    dist: 5.8,
    cx: 1425,
    cy: 486,
    scale: 730,
    target: [0, 0, 0.48],
  });

  drawGrid3D(g, camR, {
    xRange: [-1.35, 1.35],
    yRange: [-1.35, 1.35],
    z: 0,
    stepX: 0.675,
    stepY: 0.675,
    color: P.cyan,
    borderColor: P.green,
    a: intro * 0.24,
    borderAlpha: intro * 0.55,
    main: true,
  });
  drawAxes3D(g, camR, {
    xRange: [-1.35, 1.35],
    yRange: [-1.35, 1.35],
    zRange: [0, 1.5],
    origin: [-1.35, -1.35, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.72,
    main: true,
  });

  drawSurface3D(g, camR, (u, v) => wellConditionedLossZ(u, v), [-1.25, 1.25], [-1.25, 1.25], {
    nu: 18,
    nv: 18,
    color: P.cyan,
    color2: P.green,
    wireColor: P.lightCyan,
    wireSt: 0.68,
    a: intro * 0.68,
    yMaxScreen: 840,
    main: true,
  });

  // Right smooth golden direct trajectory gliding straight to the bowl minimum
  const wellPts = sliceVec3Path(WELL_SGD_PATH, Math.max(0.06 * tComp, tSgd));
  if (wellPts.length >= 2) {
    drawCurve3D(g, camR, wellPts, P.gold, {st: 4.0, a: 0.98, glow: 18, main: true});
    const tip = camR.project(wellPts[wellPts.length - 1]);
    if (tip.visible) {
      drawGlowDot(g, tip.x, tip.y, 8.5, P.gold, {a: 0.98, glow: 22});
    }
  }
  // Golden target minimum star at (0, 0, 0.08)
  const minProj = camR.project([0, 0, 0.09] as Vec3);
  if (minProj.visible) {
    drawRing(g, minProj.x, minProj.y, 12, P.gold, {st: 2.2, a: Math.max(intro * 0.4, tSgd) * 0.85, glow: 12});
  }

  safeText(g, 'Well-Conditioned', 1425, 202, 26, 'anchor', {
    color: P.green,
    a: Math.max(intro * 0.78, tComp),
    weight: 700,
  });
  if (tHwy > 0.01) {
    safeText(g, 'Direct Gradient Highway', 1425, 814, 24, 'anchor', {
      color: P.gold,
      a: tHwy * 0.96,
      weight: 700,
    });
  } else {
    safeText(g, 'Residual Network', 1425, 814, 23, 'anchor', {
      color: P.gold,
      a: intro * 0.85 * offAt(b, cueFrame(b, 'highwayGrad') - 20, 24),
    });
  }
}

// ===========================================================================
// s10 (L40) · resnet_to_transformers_bridge (2502f)
// ResNet-S forks into Vision ResNet (2016) & Transformer Backbone, spotlighting LayerNorm for Act 5
// ===========================================================================
function resnetToTransformersBridge(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tVis = on(b, 'visionBranch', 64);
  const tConv = on(b, 'convSwap', 56);
  const tBN = on(b, 'batchNorm', 56);
  const tTr = on(b, 'transformerBranch', 64);
  const tLN = on(b, 'layerNormNode', 56);
  const tLlm = on(b, 'llmScale', 54);
  const tSpot = on(b, 'normSpotlight', 68);

  // Subtle dimming of upper Vision branch when Act-5 LayerNorm spotlight engages
  const visDim = mix(1.0, 0.34, tSpot);
  const rootDim = mix(1.0, 0.52, tSpot);

  // --- LEFT ROOT (x = 135..545, y = 340..615): ResNet-S Core Skeleton ---
  const rootY = 465;
  const rFork = 185;
  const rAdd = 495;
  g.line([132, rootY, rFork, rootY], P.cyan, 3.0, intro * rootDim, false, true);
  drawGlowDot(g, rFork, rootY, 6.5, P.gold, {a: intro * rootDim, glow: 10});

  drawModuleBlock(g, 285, rootY, 108, 78, {
    fill: P.cyan,
    fill2: P.blue,
    line: P.lightCyan,
    a: intro * rootDim,
    glow: 10,
    tex: '\\mathrm{MM}',
    labelSize: 24,
    main: true,
  });
  g.line([342, rootY, 372, rootY], P.lightCyan, 2.4, intro * rootDim, true, false);
  drawSigmaNode(g, 404, rootY, 26, {color: P.purple, a: intro * rootDim, glow: 8, texSize: 24, main: true});
  g.line([434, rootY, rAdd - 24, rootY], P.lightCyan, 2.4, intro * rootDim, true, false);

  // Golden skip wire on ResNet-S root
  g.bezier([rFork, rootY + 6], [rFork + 42, 605], [rAdd - 42, 605], [rAdd, rootY + 24], P.gold, {
    st: 4.2,
    a: intro * rootDim,
    arrow: true,
    glow: 14,
    main: true,
  });
  drawPlusNode(g, rAdd, rootY, 22, {color: P.gold, a: intro * rootDim, glow: 14, main: true});
  safeText(g, 'ResNet-S', 340, 355, 28, 'anchor', {
    color: P.gold,
    a: intro * rootDim,
    weight: 700,
  });

  // --- EVOLUTIONARY FORK RIBBONS (x = 522..830) ---
  const visY = 258;
  const trY = 640;

  if (tVis > 0.01) {
    g.bezier([522, rootY - 8], [665, rootY - 10], [670, visY], [826, visY], P.cyan, {
      st: 3.6,
      a: tVis * visDim * 0.92,
      t: tVis,
      arrow: true,
      glow: 12 * visDim,
      main: true,
    });
  }
  if (tTr > 0.01) {
    g.bezier([522, rootY + 8], [665, rootY + 10], [670, trY], [826, trY], P.purple, {
      st: 3.8,
      a: tTr * 0.96,
      t: tTr,
      arrow: true,
      glow: 14,
      main: true,
    });
  }

  // --- UPPER BRANCH (y = 148..385): Vision ResNet (2016) ---
  if (tVis > 0.01) {
    const vA = tVis * visDim;
    const vFork = 858;
    const vAdd = 1695;
    drawGlowDot(g, vFork, visY, 6, P.gold, {a: vA, glow: 10});

    // Smooth crossfade from MM -> Conv on convSwap
    const [mmA, convA] = crossfade(tConv);
    if (mmA > 0.01) {
      drawModuleBlock(g, 990, visY, 134, 78, {
        fill: P.cyan,
        fill2: P.blue,
        line: P.lightCyan,
        a: vA * mmA,
        glow: 8,
        tex: '\\mathrm{MM}',
        labelSize: 24,
        main: true,
      });
    }
    if (convA > 0.01) {
      drawModuleBlock(g, 990, visY, 134, 78, {
        fill: P.cyan,
        fill2: P.blue,
        line: P.lightCyan,
        a: vA * convA,
        glow: 12,
        text: 'Conv',
        labelSize: 24,
        main: true,
      });
    }

    g.line([vFork + 6, visY, 920, visY], P.cyan, 2.6, vA, true, false);
    g.line([1060, visY, 1112, visY], P.lightCyan, 2.4, vA, true, false);

    // BatchNorm block slides in smoothly between Conv and sigma
    const bnA = vA * Math.max(0.25, tBN);
    drawModuleBlock(g, 1196, visY, 158, 78, {
      fill: P.green,
      fill2: P.blue,
      line: P.green,
      a: bnA,
      glow: 10 * tBN,
      text: 'BatchNorm',
      labelSize: 22,
      main: true,
    });

    g.line([1278, visY, 1326, visY], P.lightCyan, 2.4, vA, true, false);
    drawSigmaNode(g, 1358, visY, 26, {color: P.purple, a: vA, glow: 8, texSize: 24, main: true});
    g.line([1388, visY, 1442, visY], P.lightCyan, 2.4, vA, true, false);

    drawModuleBlock(g, 1518, visY, 134, 78, {
      fill: P.cyan,
      fill2: P.blue,
      line: P.lightCyan,
      a: vA,
      glow: 10,
      main: true,
    });
    if (mmA > 0.01) {
      g.tex('\\mathrm{MM}', 1518, visY, 24, 'formula', {color: P.white, a: vA * mmA});
    }
    if (convA > 0.01) {
      safeText(g, 'Conv', 1518, visY, 24, 'anchor', {color: P.white, a: vA * convA, weight: 700});
    }
    g.line([1588, visY, vAdd - 26, visY], P.lightCyan, 2.6, vA, true, false);

    // Golden skip highway on Vision ResNet
    g.bezier([vFork, visY + 6], [vFork + 65, visY + 114], [vAdd - 65, visY + 114], [vAdd, visY + 24], P.gold, {
      st: 3.8,
      a: vA * 0.95,
      arrow: true,
      glow: 12,
      main: true,
    });
    drawPlusNode(g, vAdd, visY, 22, {color: P.gold, a: vA, glow: 12, main: true});
    g.line([vAdd + 26, visY, 1775, visY], P.gold, 2.8, vA, true, true);

    safeText(g, 'Vision ResNet', 1275, 162, 28, 'anchor', {
      color: P.lightCyan,
      a: vA,
      weight: 700,
    });
    safeText(g, 'He et al., 2016', 1768, 162, 20, 'source', {
      color: P.gloss,
      a: vA * 0.85,
      align: 'right',
    });
  }

  // --- LOWER BRANCH (y = 518..785): Transformer Backbone (LayerNorm + Attention + MLP + Skip) ---
  if (tTr > 0.01) {
    const trA = tTr;
    const tFork1 = 858;
    const tAdd1 = 1350;
    const tFork2 = 1412;
    const tAdd2 = 1715;

    // Sub-block 1: LayerNorm -> Attention + Golden Skip
    drawGlowDot(g, tFork1, trY, 6, P.gold, {a: trA, glow: 10});
    g.line([tFork1 + 6, trY, 916, trY], P.purple, 2.6, trA, true, false);

    // HERO FOCUS NODE FOR ACT 5 TRANSITION: LayerNorm
    const lnCx = 1004;
    drawModuleBlock(g, lnCx, trY, 164, 82, {
      fill: P.green,
      fill2: P.blue,
      line: P.green,
      a: trA,
      st: 2.2,
      glow: mix(10, 30, Math.max(tLN * 0.5, tSpot)),
      text: 'LayerNorm',
      labelSize: 23,
      main: true,
    });
    if (tSpot > 0.01) {
      g.rect([lnCx - 82, trY - 41, 164, 82], P.gold, 3.4, trA * tSpot * 0.96, false, false, 18);
    }

    // Radiant spotlight ring expanding gently around LayerNorm to bridge cleanly into Act 5!
    if (tSpot > 0.01) {
      drawRing(g, lnCx, trY, mix(118, 96, tSpot), P.green, {
        st: 3.0,
        a: tSpot * 0.92,
        glow: 22,
        main: true,
      });
      drawRing(g, lnCx, trY, mix(138, 114, tSpot), P.gold, {
        st: 1.8,
        a: tSpot * 0.65,
        glow: 14,
      });
    }

    g.line([1090, trY, 1126, trY], P.lightCyan, 2.6, trA, true, false);
    drawModuleBlock(g, 1208, trY, 152, 82, {
      fill: P.purple,
      fill2: P.magenta,
      line: P.purple,
      a: trA * mix(1, 0.72, tSpot),
      glow: 12 + 6 * tLlm,
      text: 'Attention',
      labelSize: 23,
      main: true,
    });
    g.line([1288, trY, tAdd1 - 24, trY], P.purple, 2.6, trA, true, false);

    // Golden Skip 1
    g.bezier([tFork1, trY + 6], [tFork1 + 52, trY + 114], [tAdd1 - 52, trY + 114], [tAdd1, trY + 24], P.gold, {
      st: 4.0,
      a: trA * 0.96,
      arrow: true,
      glow: 16,
      main: true,
    });
    drawPlusNode(g, tAdd1, trY, 21, {color: P.gold, a: trA, glow: 14, main: true});

    // Sub-block 2: -> MLP + Golden Skip
    g.line([tAdd1 + 24, trY, tFork2, trY], P.gold, 2.8, trA, false, false);
    drawGlowDot(g, tFork2, trY, 5.5, P.gold, {a: trA, glow: 10});
    g.line([tFork2 + 6, trY, 1468, trY], P.cyan, 2.6, trA, true, false);

    drawModuleBlock(g, 1564, trY, 178, 82, {
      fill: P.cyan,
      fill2: P.blue,
      line: P.lightCyan,
      a: trA * mix(1, 0.65, tSpot),
      glow: 12 + 6 * tLlm,
      text: 'MLP Block',
      labelSize: 23,
      main: true,
    });
    g.line([1656, trY, tAdd2 - 24, trY], P.lightCyan, 2.6, trA, true, false);

    // Golden Skip 2
    g.bezier([tFork2, trY + 6], [tFork2 + 36, trY + 114], [tAdd2 - 36, trY + 114], [tAdd2, trY + 24], P.gold, {
      st: 4.0,
      a: trA * 0.96,
      arrow: true,
      glow: 16,
      main: true,
    });
    drawPlusNode(g, tAdd2, trY, 21, {color: P.gold, a: trA, glow: 14, main: true});
    g.line([tAdd2 + 24, trY, 1785, trY], P.gold, 3.0, trA, true, true);

    safeText(g, 'Transformer Backbone', 1320, 524, 28, 'anchor', {
      color: P.purple,
      a: trA,
      weight: 700,
    });
    if (tSpot > 0.01) {
      safeText(g, 'Normalization Stabilizer', lnCx, 816, 24, 'anchor', {
        color: P.green,
        a: tSpot * 0.98,
        weight: 700,
      });
    }
  }
}

const scenes: Record<string, Draw> = {
  matrix_mult_building_block: matrixMultBuildingBlock,
  mlp_functional_composition: mlpFunctionalComposition,
  depth_bottleneck_plain_nets: depthBottleneckPlainNets,
  residual_block_definition: residualBlockDefinition,
  resnet_s_stacking_pipeline: resnetSStackingPipeline,
  why_add_identity_skip_question: whyAddIdentitySkipQuestion,
  modeling_the_difference_story: modelingTheDifferenceStory,
  two_or_three_layers_empirical: twoOrThreeLayersEmpirical,
  optimization_conditioning_view: optimizationConditioningView,
  resnet_to_transformers_bridge: resnetToTransformersBridge,
};

export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
