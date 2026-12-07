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
  drawGlowDot,
  drawRing,
  offAt,
  onAt,
  phaseSwap,
  safeText,
  windowAt,
} from '../../kit';
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {texRow, texWithGloss} from '../../instruments';
import {PAPER_INK} from '../../paper-texture';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

/** Evaluate a cubic Bezier point at parameter t in [0, 1]. */
function bezierAt(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
    u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1],
  ];
}

/** Softmax of a numeric vector with temperature tau > 0. */
function softmaxVec(logits: readonly number[], tau = 1): number[] {
  const inv = 1 / Math.max(1e-4, tau);
  let maxZ = -Infinity;
  for (const v of logits) {
    const z = v * inv;
    if (z > maxZ) maxZ = z;
  }
  const exps = logits.map(v => Math.exp(v * inv - maxZ));
  const sum = exps.reduce((a, c) => a + c, 0);
  return exps.map(e => e / sum);
}

/** Reusable sleek token tile for autoregressive rails (zero g.glass()). */
function drawTokenTile(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  spec: {latex: string},
  color: string,
  fill2: string,
  a: number,
  {glow = 0, texSize = 28, main = true}: {glow?: number; texSize?: number; main?: boolean} = {},
): void {
  if (a <= 0.005) return;
  g.gradRect([x, y, w, h], color, fill2, {
    dir: 'y',
    line: color,
    st: 2.2,
    a: a * 0.24,
    glow: glow * 0.5,
    main,
  });
  g.rect([x, y, w, h], color, 2.2, a * 0.95, main, false, glow);
  g.tex(spec.latex, x + w * 0.5, y + h * 0.5, texSize, 'formula', {
    color: P.white,
    a,
  });
}

/** Reusable Transformer monolith f_theta block. */
function drawTransformerBox(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  a: number,
  {pulse = 0, latex = 'f_\\theta', main = true}: {pulse?: number; latex?: string; main?: boolean} = {},
): void {
  if (a <= 0.005) return;
  g.gradRect([x, y, w, h], P.blue, P.purple, {
    dir: 'y',
    line: P.lightCyan,
    st: 2.2,
    a: a * (0.20 + 0.08 * pulse),
    glow: 10 + 10 * pulse,
    main,
  });
  g.rect([x, y, w, h], P.lightCyan, 2.4, a * 0.92, main, false, 6 + 8 * pulse);
  // Subtle internal architectural layer bars
  const layers = 4;
  for (let i = 0; i < layers; i++) {
    const ly = y + 32 + ((h - 64) * i) / (layers - 1);
    const barCol = i % 2 === 0 ? P.cyan : P.gold;
    g.line([x + 24, ly, x + w - 24, ly], barCol, 1.8, a * (0.24 + 0.16 * pulse), false, false);
  }
  g.tex(latex, x + w * 0.5, y + h * 0.5, 44, 'formula', {
    color: P.gold,
    a,
    glow: 8 + 8 * pulse,
  });
}

// ============================================================================
// Scene 21: s21_autoregressive_feedback_loop (2826f, stableFrames: [1306, 2402])
// ============================================================================
function s21AutoregressiveFeedbackLoop(g: Stage, b: Clock): void {
  const intro = onAt(b, 0, 28);

  // Top equation: Figure 17.2 / Eqs. 17.4-17.7
  const eqWrite = onAt(b, 220, 48);
  if (eqWrite > 0) {
    g.tex(`\\textcolor{${P.cyan}}{x_{t+1}} \\sim \\mathrm{softmax}\\!\\left(\\textcolor{${P.gold}}{f_\\theta}(x_0, \\dots, x_t)\\right)`, 960, 102, 40, 'formula', {
      color: P.white,
      a: onAt(b, 210, 24),
      write: eqWrite,
    });
  }

  // Stage geometry anchors (tall balanced composition spanning y = 216..610 + arc to 752)
  const railX = 118;
  const railY = 382;
  const tileW = 92;
  const tileH = 76;
  const tileGap = 14;

  const boxX = 638;
  const boxY = 248;
  const boxW = 264;
  const boxH = 344;

  const logitX = 994;
  const logitY = 256;
  const logitW = 148;
  const logitH = 328;

  const probX0 = 1280;
  const probX1 = 1776;
  const probBaseY = 602;
  const probTopY = 226;

  // Cycle timing anchored to exact word-timing frames
  const x0In = onAt(b, 480, 36);
  const boxIn = onAt(b, 260, 36);
  const logitIn = onAt(b, 1080, 36);
  const probIn = onAt(b, 1210, 36);

  const sample1 = onAt(b, 1362, 34);
  const arc1 = onAt(b, 1596, 175);
  const x1Land = onAt(b, 1755, 28);

  const step2Morph = onAt(b, 1938, 48);
  const sample2 = onAt(b, 2160, 34);
  const arc2 = onAt(b, 2268, 128);
  const x2Land = onAt(b, 2380, 26);

  const step3Morph = onAt(b, 2450, 48);
  const sample3 = onAt(b, 2530, 34);
  const arc3 = onAt(b, 2580, 120);
  const x3Land = onAt(b, 2685, 28);

  // Subtle Transformer pulse during each forward pass
  const pulse =
    windowAt(b, 1070, 1290, 30, 30) * 0.9 +
    windowAt(b, 1890, 2140, 30, 30) * 0.9 +
    windowAt(b, 2420, 2560, 24, 24) * 0.8;

  // Input rail frame
  const railFrameA = intro * 0.92;
  g.rect([railX - 18, railY - 34, 462, tileH + 68], P.axis, 1.8, railFrameA * 0.72, true, true);
  safeText(g, 'Context Prefix', railX + 213, railY - 62, 22, 'anchor', {
    color: P.gloss,
    a: railFrameA * 0.85,
  });

  // Tokens on the input rail
  drawTokenTile(g, railX, railY, tileW, tileH, {latex: 'x_0'}, P.gold, P.orange, x0In, {
    glow: 10 * (1 - 0.4 * x1Land),
  });
  drawTokenTile(g, railX + (tileW + tileGap), railY, tileW, tileH, {latex: 'x_1'}, P.cyan, P.blue, x1Land, {
    glow: 12 * windowAt(b, 1745, 2060, 24, 40),
  });
  drawTokenTile(g, railX + 2 * (tileW + tileGap), railY, tileW, tileH, {latex: 'x_2'}, P.cyan, P.blue, x2Land, {
    glow: 12 * windowAt(b, 2370, 2620, 24, 40),
  });
  drawTokenTile(g, railX + 3 * (tileW + tileGap), railY, tileW, tileH, {latex: 'x_3'}, P.green, P.cyan, x3Land, {
    glow: 12 * x3Land,
  });

  // Arrow from Input Rail -> Transformer
  const inArrowA = Math.min(x0In, boxIn);
  g.line([railX + 452, railY + tileH * 0.5, boxX - 16, railY + tileH * 0.5], P.cyan, 3, inArrowA * 0.9, true, true, false, 8 * pulse);

  // Transformer box f_theta
  drawTransformerBox(g, boxX, boxY, boxW, boxH, boxIn, {pulse});

  // Arrow Transformer -> Logits
  g.line([boxX + boxW + 12, railY + tileH * 0.5, logitX - 16, railY + tileH * 0.5], P.gold, 3, logitIn * 0.9, true, false, false, 6 * pulse);

  // Logits column u_t
  if (logitIn > 0.01) {
    drawBracket(g, logitX + 10, logitY + 14, logitY + logitH - 14, 'left', {color: P.gloss, a: logitIn, hook: 14});
    drawBracket(g, logitX + logitW - 10, logitY + 14, logitY + logitH - 14, 'right', {color: P.gloss, a: logitIn, hook: 14});
    const logitVals1 = [2.4, 0.9, -0.4, 1.5, 0.2, -1.1];
    const logitVals2 = [0.6, 2.7, 1.2, -0.5, 0.8, -0.9];
    const logitVals3 = [-0.2, 0.9, 2.6, 1.1, 0.3, -1.0];
    for (let i = 0; i < 6; i++) {
      const v12 = mix(logitVals1[i], logitVals2[i], step2Morph);
      const val = mix(v12, logitVals3[i], step3Morph);
      const rowY = logitY + 44 + i * 48;
      const barLen = Math.max(8, Math.abs(val) * 19);
      const midX = logitX + logitW * 0.5;
      const bx = val >= 0 ? midX : midX - barLen;
      g.data([bx, rowY - 10, barLen, 20], val >= 0 ? P.gold : P.coral, logitIn * 0.88);
    }
    // Label u_1 -> u_2 -> u_3 cleanly via phaseSwap
    const [u1Out, u2In] = phaseSwap(onAt(b, 1890, 48));
    const [u2Stay, u3In] = phaseSwap(onAt(b, 2430, 44));
    g.tex('u_1', logitX + logitW * 0.5, logitY - 26, 28, 'formula', {color: P.gold, a: logitIn * u1Out});
    g.tex('u_2', logitX + logitW * 0.5, logitY - 26, 28, 'formula', {color: P.gold, a: logitIn * u2In * u2Stay});
    g.tex('u_3', logitX + logitW * 0.5, logitY - 26, 28, 'formula', {color: P.gold, a: logitIn * u3In});
  }

  // Softmax arrow from Logits -> Probability Distribution
  g.line([logitX + logitW + 14, railY + tileH * 0.5, probX0 - 18, railY + tileH * 0.5], P.cyan, 3, probIn * 0.9, true, false);
  safeText(g, 'softmax', (logitX + logitW + probX0) * 0.5, railY + tileH * 0.5 - 26, 20, 'anchor', {
    color: P.lightCyan,
    a: probIn * 0.92,
  });

  // Softmax probability bar chart (6 candidate tokens)
  const probs1 = [0.54, 0.12, 0.04, 0.22, 0.06, 0.02];
  const probs2 = [0.08, 0.58, 0.15, 0.03, 0.12, 0.04];
  const probs3 = [0.04, 0.13, 0.56, 0.17, 0.07, 0.03];
  const barCount = 6;
  const barSlot = (probX1 - probX0) / barCount;
  const barW = barSlot * 0.62;
  const maxBarH = probBaseY - probTopY - 36;

  if (probIn > 0.01) {
    g.line([probX0 - 10, probBaseY, probX1 + 10, probBaseY], P.gloss, 2.2, probIn * 0.9, false, true);
    g.line([probX0 - 10, probBaseY, probX0 - 10, probTopY], P.gloss, 2.2, probIn * 0.9, true, true);
    safeText(g, 'Next-Token Distribution', (probX0 + probX1) * 0.5, probTopY - 26, 22, 'anchor', {
      color: P.lightCyan,
      a: probIn * 0.92,
    });

    for (let i = 0; i < barCount; i++) {
      const p12 = mix(probs1[i], probs2[i], step2Morph);
      const pv = mix(p12, probs3[i], step3Morph);
      const bh = Math.max(8, pv * maxBarH * 1.48);
      const bx = probX0 + i * barSlot + (barSlot - barW) * 0.5;
      const by = probBaseY - bh;

      const win1 = i === 0 ? sample1 * offAt(b, 1890, 36) : 0;
      const win2 = i === 1 ? sample2 * offAt(b, 2430, 36) : 0;
      const win3 = i === 2 ? sample3 : 0;
      const winGlow = clamp(win1 + win2 + win3);

      const [baseA, hiA] = crossfade(winGlow);
      g.data([bx, by, barW, bh], P.blue, probIn * (0.68 * baseA + 0.15));
      if (hiA > 0.01) {
        g.gradRect([bx, by, barW, bh], P.gold, P.cyan, {
          dir: 'y',
          line: P.white,
          st: 1.8,
          a: probIn * hiA,
          glow: 16 * hiA,
        });
      }

      if (winGlow > 0.05) {
        const dartX = bx + barW * 0.5;
        const dartY = by - 20;
        g.line([dartX, dartY - 24, dartX, dartY + 4], P.gold, 3, probIn * winGlow, true, false, false, 10);
      }
    }
  }

  // Sweeping glowing cyan feedback arc (Figure 17.2 signature loop)
  const arcTrackA = onAt(b, 1520, 42);
  const startPt1: Point = [probX0 + 0 * barSlot + barSlot * 0.5, probBaseY + 12];
  const endPt1: Point = [railX + (tileW + tileGap) + tileW * 0.5, railY + tileH + 14];
  const ctrl1A: Point = [1320, 770];
  const ctrl1B: Point = [460, 770];

  const startPt2: Point = [probX0 + 1 * barSlot + barSlot * 0.5, probBaseY + 12];
  const endPt2: Point = [railX + 2 * (tileW + tileGap) + tileW * 0.5, railY + tileH + 14];

  const startPt3: Point = [probX0 + 2 * barSlot + barSlot * 0.5, probBaseY + 12];
  const endPt3: Point = [railX + 3 * (tileW + tileGap) + tileW * 0.5, railY + tileH + 14];

  if (arcTrackA > 0.01) {
    g.bezier([1510, probBaseY + 18], [1340, 764], [450, 764], [340, railY + tileH + 18], P.cyan, {
      st: 2.2,
      a: arcTrackA * 0.42,
      t: arcTrackA,
      dashed: true,
      arrow: true,
      main: true,
    });
    safeText(g, 'Sample & Feed Back', 960, 792, 24, 'anchor', {
      color: P.cyan,
      a: arcTrackA * 0.94,
      weight: 700,
    });
  }

  if (arc1 > 0.01 && arc1 < 1) {
    const fade1 = Math.sin(arc1 * Math.PI);
    g.bezier(startPt1, ctrl1A, ctrl1B, endPt1, P.cyan, {
      st: 4,
      a: 0.95 * clamp(fade1 * 2.2),
      t: arc1,
      arrow: true,
      glow: 16,
    });
    const pt = bezierAt(startPt1, ctrl1A, ctrl1B, endPt1, arc1);
    drawGlowDot(g, pt[0], pt[1], 14, P.cyan, {a: clamp(fade1 * 2.4), glow: 18});
    g.tex('x_1', pt[0], pt[1] - 28, 26, 'formula', {color: P.gold, a: clamp(fade1 * 2.4)});
  }

  if (arc2 > 0.01 && arc2 < 1) {
    const fade2 = Math.sin(arc2 * Math.PI);
    g.bezier(startPt2, ctrl1A, ctrl1B, endPt2, P.cyan, {
      st: 4,
      a: 0.95 * clamp(fade2 * 2.2),
      t: arc2,
      arrow: true,
      glow: 16,
    });
    const pt = bezierAt(startPt2, ctrl1A, ctrl1B, endPt2, arc2);
    drawGlowDot(g, pt[0], pt[1], 14, P.cyan, {a: clamp(fade2 * 2.4), glow: 18});
    g.tex('x_2', pt[0], pt[1] - 28, 26, 'formula', {color: P.gold, a: clamp(fade2 * 2.4)});
  }

  if (arc3 > 0.01 && arc3 < 1) {
    const fade3 = Math.sin(arc3 * Math.PI);
    g.bezier(startPt3, ctrl1A, ctrl1B, endPt3, P.green, {
      st: 4,
      a: 0.95 * clamp(fade3 * 2.2),
      t: arc3,
      arrow: true,
      glow: 16,
    });
    const pt = bezierAt(startPt3, ctrl1A, ctrl1B, endPt3, arc3);
    drawGlowDot(g, pt[0], pt[1], 14, P.green, {a: clamp(fade3 * 2.4), glow: 18});
    g.tex('x_3', pt[0], pt[1] - 28, 26, 'formula', {color: P.gold, a: clamp(fade3 * 2.4)});
  }

  safeText(g, 'Autoregressive Loop', 210, 792, 22, 'anchor', {
    color: P.gloss,
    a: intro * 0.85,
  });
}

// ============================================================================
// Scene 22: s22_prompt_conditioned_completion (2617f, stableFrames: [1216, 2224])
// ============================================================================
function s22PromptConditionedCompletion(g: Stage, b: Clock): void {
  const intro = onAt(b, 0, 28);

  // Top formula handoff via phaseSwap (zero overlap)
  const [eq1Out, eq2In] = phaseSwap(onAt(b, 1290, 56));
  const eq1Write = onAt(b, 460, 48);
  const eq2Write = onAt(b, 1360, 48);

  if (eq1Out > 0.01 && eq1Write > 0) {
    g.tex(`\\textcolor{${P.gold}}{x_0,\\; x_1,\\; \\dots,\\; x_k}`, 960, 106, 40, 'formula', {
      color: P.white,
      a: onAt(b, 450, 24) * eq1Out,
      write: eq1Write,
    });
  }
  if (eq2In > 0.01 && eq2Write > 0) {
    g.tex(`p_\\theta\\!\\left(\\textcolor{${P.cyan}}{x_{k+1}, \\dots, x_T} \\mid \\textcolor{${P.gold}}{x_0, x_1, \\dots, x_k}\\right)`, 960, 106, 38, 'formula', {
      color: P.white,
      a: eq2In,
      write: eq2Write,
    });
  }

  // Token Rail geometry across the upper-middle stage
  const railY = 238;
  const tileW = 112;
  const tileH = 74;
  const tileGap = 18;
  const prefixTokens: {latex: string; dots?: boolean}[] = [
    {latex: 'x_0'},
    {latex: 'x_1'},
    {latex: 'x_2'},
    {latex: '\\cdots', dots: true},
    {latex: 'x_k'},
  ];
  const prefixStartX = 136;

  const x0A = onAt(b, 160, 32);
  const prefixLock = onAt(b, 1340, 42);

  for (let i = 0; i < prefixTokens.length; i++) {
    const a = i === 0 ? x0A : onAt(b, 460 + i * 52, 34);
    const tx = prefixStartX + i * (tileW + tileGap);
    if (prefixTokens[i].dots) {
      g.tex('\\cdots', tx + tileW * 0.5, railY + tileH * 0.5, 34, 'formula', {
        color: P.gold,
        a,
      });
    } else {
      drawTokenTile(g, tx, railY, tileW, tileH, prefixTokens[i], P.gold, P.orange, a, {
        glow: 6 + 10 * prefixLock,
      });
    }
  }

  // Gold lock bracket beneath Prompt Prefix
  const prefixEndX = prefixStartX + prefixTokens.length * tileW + (prefixTokens.length - 1) * tileGap;
  const promptBrA = onAt(b, 690, 36);
  if (promptBrA > 0.01) {
    const by = railY + tileH + 18;
    g.path(
      [
        [prefixStartX, by - 10],
        [prefixStartX, by],
        [prefixEndX, by],
        [prefixEndX, by - 10],
      ],
      P.gold,
      2.6,
      promptBrA,
      true,
      false,
      8 * prefixLock,
    );
    safeText(g, 'Prompt Prefix', (prefixStartX + prefixEndX) * 0.5, by + 28, 24, 'anchor', {
      color: P.gold,
      a: promptBrA,
      weight: 700,
    });
  }

  // Vertical boundary between Prefix (k) and Completion (k+1)
  const splitX = prefixEndX + 44;
  const splitA = onAt(b, 1110, 36);
  if (splitA > 0.01) {
    g.line([splitX, railY - 26, splitX, railY + tileH + 30], P.white, 2.2, splitA * 0.72, false, false, true);
  }

  // Completion slots on the right half: x_{k+1}, x_{k+2}, x_{k+3}, ..., x_T
  const compTokens: {latex: string; dots?: boolean}[] = [
    {latex: 'x_{k+1}'},
    {latex: 'x_{k+2}'},
    {latex: 'x_{k+3}'},
    {latex: '\\cdots', dots: true},
    {latex: 'x_T'},
  ];
  const compStartX = splitX + 44;
  const compEndX = compStartX + compTokens.length * tileW + (compTokens.length - 1) * tileGap;
  const compSlotA = onAt(b, 1140, 38);

  const genTimes = [1940, 2090, 2230, 2340, 2410];
  for (let i = 0; i < compTokens.length; i++) {
    const tx = compStartX + i * (tileW + tileGap);
    if (compTokens[i].dots) {
      const a = onAt(b, genTimes[i], 30);
      g.tex('\\cdots', tx + tileW * 0.5, railY + tileH * 0.5, 34, 'formula', {
        color: P.cyan,
        a,
      });
    } else {
      const arrive = onAt(b, genTimes[i], 32);
      if (compSlotA > 0.01) {
        g.rect([tx, railY, tileW, tileH], P.axis, 1.6, compSlotA * (1 - arrive * 0.85) * 0.75, true, true);
      }
      drawTokenTile(g, tx, railY, tileW, tileH, compTokens[i], P.cyan, P.blue, arrive, {
        glow: 12 * windowAt(b, genTimes[i] - 10, genTimes[i] + 150, 22, 40),
        texSize: 25,
      });
    }
  }

  // Cyan bracket beneath Conditional Completion
  const compBrA = onAt(b, 1600, 36);
  if (compBrA > 0.01) {
    const by = railY + tileH + 18;
    g.path(
      [
        [compStartX, by - 10],
        [compStartX, by],
        [compEndX, by],
        [compEndX, by - 10],
      ],
      P.cyan,
      2.6,
      compBrA,
      true,
      false,
      6,
    );
    safeText(g, 'Conditional Completion', (compStartX + compEndX) * 0.5, by + 28, 24, 'anchor', {
      color: P.cyan,
      a: compBrA,
      weight: 700,
    });
  }

  // Lower-left: 3 minimal prompt task indicators ("question", "coding", "translation")
  const taskItems = [
    {label: 'Question', col: P.gold, start: 816},
    {label: 'Code Spec', col: P.cyan, start: 894},
    {label: 'Translation', col: P.green, start: 1002},
  ];
  for (let i = 0; i < taskItems.length; i++) {
    const it = taskItems[i];
    const ta = onAt(b, it.start, 32);
    const ty = 528 + i * 76;
    const isHi = windowAt(b, it.start, it.start + 150, 22, 32);
    if (ta > 0.01) {
      g.rect([156, ty, 240, 52], it.col, 2, ta * (0.55 + 0.45 * isHi), true, false, 10 * isHi);
      safeText(g, it.label, 276, ty + 26, 22, 'anchor', {
        color: P.white,
        a: ta * (0.76 + 0.24 * isHi),
      });
      g.bezier([404, ty + 26], [520, ty + 26], [560, 610], [728, 610], it.col, {
        st: 2,
        a: ta * (0.36 + 0.45 * isHi),
        t: ta,
        arrow: true,
      });
    }
  }

  // Center-bottom: Unchanged Transformer core f_theta
  const coreX = 740;
  const coreY = 500;
  const coreW = 310;
  const coreH = 228;
  const coreA = onAt(b, 180, 36);
  const corePulse =
    windowAt(b, 1180, 1340, 26, 30) * 0.7 +
    windowAt(b, 1620, 2320, 34, 40) * 0.65;
  drawTransformerBox(g, coreX, coreY, coreW, coreH, coreA, {pulse: corePulse});
  safeText(g, 'Same Weights', coreX + coreW * 0.5, coreY + coreH + 34, 21, 'anchor', {
    color: P.gloss,
    a: onAt(b, 1212, 36) * 0.9,
  });

  // Funnel ribbon from locked prefix down into f_theta
  const funnelA = onAt(b, 1460, 42);
  if (funnelA > 0.01) {
    g.zoomRibbon([prefixStartX + 40, prefixEndX - 40, railY + tileH + 56], [coreX + 40, coreX + coreW - 40, coreY - 8], P.gold, {
      fill2: P.cyan,
      line: P.gold,
      st: 1.8,
      a: funnelA * 0.85,
      fillAlpha: 0.16,
      t: funnelA,
    });
  }

  // Right-bottom: Softmax bar cluster launching from k+1
  const smX0 = 1230;
  const smX1 = 1740;
  const smBaseY = 720;
  const smTopY = 510;
  const smA = onAt(b, 1660, 40);
  if (smA > 0.01) {
    g.line([coreX + coreW + 14, 614, smX0 - 20, 614], P.cyan, 3, smA * 0.9, true, false, false, 8);
    safeText(g, 'softmax', (coreX + coreW + smX0) * 0.5, 588, 20, 'anchor', {color: P.lightCyan, a: smA});
    g.line([smX0, smBaseY, smX1, smBaseY], P.gloss, 2, smA * 0.9, false, true);

    const stepB = onAt(b, 2060, 40);
    const stepC = onAt(b, 2210, 40);
    const dists = [
      [0.14, 0.52, 0.18, 0.09, 0.05, 0.02],
      [0.08, 0.14, 0.48, 0.17, 0.09, 0.04],
      [0.44, 0.16, 0.12, 0.18, 0.06, 0.04],
    ];
    const slotW = (smX1 - smX0) / 6;
    const bw = slotW * 0.62;
    for (let i = 0; i < 6; i++) {
      const p01 = mix(dists[0][i], dists[1][i], stepB);
      const pv = mix(p01, dists[2][i], stepC);
      const bh = Math.max(8, pv * (smBaseY - smTopY) * 1.65);
      const bx = smX0 + i * slotW + (slotW - bw) * 0.5;
      const isTop =
        (i === 1 && stepB < 0.5) ||
        (i === 2 && stepB >= 0.5 && stepC < 0.5) ||
        (i === 0 && stepC >= 0.5);
      g.data([bx, smBaseY - bh, bw, bh], isTop ? P.cyan : P.blue, smA * (isTop ? 0.96 : 0.55), isTop ? 12 : 0);
    }

    const arcK1 = onAt(b, 1840, 105);
    const arcK2 = onAt(b, 2020, 85);
    const arcK3 = onAt(b, 2170, 75);
    const drawReturn = (t: number, targetIdx: number) => {
      if (t <= 0.01 || t >= 1) return;
      const targetX = compStartX + targetIdx * (tileW + tileGap) + tileW * 0.5;
      const p0: Point = [smX0 + 220, smTopY + 10];
      const c1: Point = [1520, 440];
      const c2: Point = [targetX + 60, 430];
      const p1: Point = [targetX, railY + tileH + 10];
      const fa = clamp(Math.sin(t * Math.PI) * 2.2);
      g.bezier(p0, c1, c2, p1, P.cyan, {st: 3.6, a: fa, t, arrow: true, glow: 14});
      const pt = bezierAt(p0, c1, c2, p1, t);
      drawGlowDot(g, pt[0], pt[1], 11, P.cyan, {a: fa, glow: 16});
    };
    drawReturn(arcK1, 0);
    drawReturn(arcK2, 1);
    drawReturn(arcK3, 2);

    const steadyArcA = onAt(b, 1820, 42);
    g.bezier([smX0 + 250, smTopY + 10], [1560, 445], [compStartX + 180, 435], [compStartX + 60, railY + tileH + 10], P.cyan, {
      st: 2,
      a: steadyArcA * 0.4,
      t: steadyArcA,
      dashed: true,
      arrow: true,
    });
  }

  if (intro < 1) {
    g.line([136, 780, 1784, 780], P.axis, 1, intro * 0.25, false, false);
  }
}

// ============================================================================
// Scene 23: s23_temperature_scaling_formula (2827f, stableFrames: [1300, 2403])
// ============================================================================
function s23TemperatureScalingFormula(g: Stage, b: Clock): void {
  const intro = onAt(b, 0, 28);

  // Top formula: raw softmax -> temperature-scaled softmax via phaseSwap
  const [rawOut, scaledIn] = phaseSwap(onAt(b, 950, 72));
  const rawWrite = onAt(b, 60, 48);
  const scaledWrite = onAt(b, 1030, 52);

  if (rawOut > 0.01 && rawWrite > 0) {
    g.tex(`x_{t+1} \\sim \\mathrm{softmax}\\!\\left(f_\\theta(x_0, \\dots, x_t)\\right)`, 960, 106, 38, 'formula', {
      color: P.white,
      a: onAt(b, 48, 24) * rawOut,
      write: rawWrite,
    });
  }
  if (scaledIn > 0.01 && scaledWrite > 0) {
    g.tex(`x_{t+1} \\sim \\mathrm{softmax}\\!\\left(\\frac{f_\\theta(x_0, \\dots, x_t)}{\\textcolor{${P.gold}}{\\tau}}\\right)`, 960, 108, 40, 'formula', {
      color: P.white,
      a: scaledIn,
      write: scaledWrite,
    });
  }

  // Deterministic piecewise-smooth temperature trajectory tau(f)
  const tDown1 = onAt(b, 1680, 260);
  const tUp = onAt(b, 2030, 260);
  const tDown2 = onAt(b, 2470, 230);
  const tauA = mix(1.0, 0.48, tDown1);
  const tauB = mix(tauA, 2.15, tUp);
  const tau = mix(tauB, 0.50, tDown2);

  // Left-center: Precision Gold Temperature Dial (x=370, y=472)
  const dialA = onAt(b, 420, 42);
  const dialCx = 370;
  const dialCy = 472;
  const dialR = 148;

  if (dialA > 0.01) {
    drawRing(g, dialCx, dialCy, dialR, P.axis, {st: 2.2, a: dialA * 0.75, glow: 0, segs: 48, main: true});
    const minAng = (135 * Math.PI) / 180;
    const maxAng = (405 * Math.PI) / 180;
    const tauNorm = clamp((Math.log(tau) - Math.log(0.25)) / (Math.log(2.5) - Math.log(0.25)));
    const curAng = mix(minAng, maxAng, tauNorm);

    const arcPts: Point[] = [];
    const segs = 36;
    for (let i = 0; i <= segs; i++) {
      const th = mix(minAng, curAng, i / segs);
      arcPts.push([dialCx + Math.cos(th) * dialR, dialCy + Math.sin(th) * dialR]);
    }
    g.path(arcPts, P.gold, 5, dialA, true, false, 14);

    const ticks = [
      {val: 0.5, label: '0.5'},
      {val: 1.0, label: '1.0'},
      {val: 2.0, label: '2.0'},
    ];
    for (const tk of ticks) {
      const tn = clamp((Math.log(tk.val) - Math.log(0.25)) / (Math.log(2.5) - Math.log(0.25)));
      const th = mix(minAng, maxAng, tn);
      const x0 = dialCx + Math.cos(th) * (dialR - 12);
      const y0 = dialCy + Math.sin(th) * (dialR - 12);
      const x1 = dialCx + Math.cos(th) * (dialR + 10);
      const y1 = dialCy + Math.sin(th) * (dialR + 10);
      g.line([x0, y0, x1, y1], P.gloss, 2.2, dialA * 0.9);
      g.text(tk.label, dialCx + Math.cos(th) * (dialR + 34), dialCy + Math.sin(th) * (dialR + 34), 20, 'number', {
        color: P.gloss,
        a: dialA * 0.9,
      });
    }

    const nx = dialCx + Math.cos(curAng) * (dialR - 24);
    const ny = dialCy + Math.sin(curAng) * (dialR - 24);
    g.line([dialCx, dialCy, nx, ny], P.gold, 3.6, dialA, true, false, false, 10);
    drawGlowDot(g, dialCx, dialCy, 8, P.gold, {a: dialA, glow: 12});

    texRow(
      g,
      [
        {kind: 'tex', latex: '\\tau =', size: 32, color: P.gold},
        {kind: 'text', value: tau.toFixed(2), size: 32, color: P.white, role: 'number', weight: 700},
      ],
      dialCx,
      dialCy + 84,
      32,
      {a: dialA, gap: 10},
    );

    texWithGloss(g, 'Temperature', '\\tau > 0', dialCx, 712, 24, {
      glossColor: P.gold,
      texColor: P.gloss,
      a: dialA,
      weight: 700,
    });
  }

  // Right-center: Ordered Logit Bar Stage (u_i / tau)
  const ax = createAxes2D({
    x0: 760,
    y0: 742,
    x1: 1740,
    y1: 238,
    xRange: [0, 5],
    yRange: [-3.2, 6.2],
  });
  const zeroY = ax.py(0);

  g.line([ax.x0, zeroY, ax.x1 + 16, zeroY], P.gloss, 2.4, intro * 0.92, true, true);
  g.line([ax.x0, ax.y0, ax.x0, ax.y1 - 12], P.gloss, 2.4, intro * 0.92, true, true);
  for (const yt of [-2, 0, 2, 4, 6]) {
    const sy = ax.py(yt);
    g.line([ax.x0 - 6, sy, ax.x0 + 6, sy], P.gloss, 1.8, intro * 0.78);
    g.line([ax.x0 + 8, sy, ax.x1, sy], P.axis, 1, intro * 0.18);
    g.text(String(yt), ax.x0 - 16, sy, 20, 'number', {color: P.gloss, a: intro * 0.85, align: 'right'});
  }

  const baseLogits = [
    {name: '#1', u: 2.2, col: P.cyan, col2: P.lightCyan, rank: true},
    {name: '#2', u: 1.2, col: P.blue, col2: P.cyan, rank: true},
    {name: '#3', u: -0.9, col: P.coral, col2: P.orange, rank: true},
    {name: '#4', u: -1.3, col: P.axis, col2: P.axis, rank: false},
  ];
  const barCenters = [930, 1170, 1410, 1615];
  const barW = 114;
  const rankLockA = onAt(b, 1940, 38);

  const barTops: number[] = [];
  for (let i = 0; i < baseLogits.length; i++) {
    const item = baseLogits[i];
    const scaledVal = item.u / tau;
    const clampedVal = Math.max(-2.85, Math.min(5.75, scaledVal));
    const sy = ax.py(clampedVal);
    barTops.push(sy);
    const top = Math.min(zeroY, sy);
    const h = Math.max(6, Math.abs(sy - zeroY));
    const bx = barCenters[i] - barW * 0.5;
    const ba = intro * (item.rank ? 0.95 : 0.45);

    g.gradRect([bx, top, barW, h], item.col, item.col2, {
      dir: 'y',
      line: item.rank ? P.white : P.axis,
      st: 1.6,
      a: ba,
      glow: item.rank ? 8 : 0,
      main: item.rank,
    });

    const valY = scaledVal >= 0 ? Math.max(222, top - 24) : Math.min(770, top + h + 24);
    g.text(scaledVal.toFixed(1), barCenters[i], valY, 22, 'number', {
      color: item.rank ? P.white : P.gloss,
      a: ba,
      weight: item.rank ? 700 : 400,
    });

    if (item.rank) {
      const badgeY = scaledVal >= 0 ? Math.max(186, top - 56) : Math.min(804, top + h + 56);
      g.text(item.name, barCenters[i], badgeY, 24, 'anchor', {
        color: P.gold,
        a: intro * (0.65 + 0.35 * rankLockA),
        weight: 700,
      });
    }
  }

  g.tex('\\cdots', 1712, zeroY - 22, 28, 'formula', {color: P.gloss, a: intro * 0.72});

  const gapA = onAt(b, 2480, 42);
  if (gapA > 0.01) {
    const gx = (barCenters[0] + barCenters[1]) * 0.5;
    const yTop1 = barTops[0];
    const yTop2 = barTops[1];
    g.line([barCenters[0] + barW * 0.5, yTop1, gx + 14, yTop1], P.gold, 2, gapA * 0.9, false, false, true);
    g.line([barCenters[1] - barW * 0.5, yTop2, gx - 14, yTop2], P.gold, 2, gapA * 0.9, false, false, true);
    g.line([gx, yTop1 + 4, gx, yTop2 - 4], P.gold, 3.2, gapA, true, false, false, 10);
    g.line([gx, yTop2 - 4, gx, yTop1 + 4], P.gold, 3.2, gapA, true, false, false, 10);
    g.tex('\\Delta u / \\tau', gx + 18, (yTop1 + yTop2) * 0.5, 26, 'formula', {
      color: P.gold,
      a: gapA,
      align: 'left',
      glow: 8,
    });
  }

  if (rankLockA > 0.01) {
    safeText(g, 'Rank Preserved:  #1 > #2 > #3', 1250, 818, 24, 'anchor', {
      color: P.gold,
      a: rankLockA,
      weight: 700,
    });
  }
}

// ============================================================================
// Scene 24: s24_temperature_sharpness_question (2365f + 180f hold, Question #2)
// CRITICAL: Keep (860..1060, 760..885) completely unobstructed for #FFD43B arc!
// ============================================================================
function s24TemperatureSharpnessQuestion(g: Stage, b: Clock): void {
  const intro = onAt(b, 0, 28);

  const eqWrite = onAt(b, 520, 48);
  if (eqWrite > 0) {
    g.tex(`u = (2,\\; 1,\\; -1) \\;\\xrightarrow{\\;\\div\\; \\textcolor{${P.gold}}{0.01}\\;}\\; (200,\\; 100,\\; -100)`, 960, 96, 36, 'formula', {
      color: P.white,
      a: onAt(b, 505, 24),
      write: eqWrite,
    });
  }

  const leftIn = onAt(b, 200, 40);
  const bridgeIn = onAt(b, 560, 42);
  const rightIn = onAt(b, 720, 42);
  const rankIn = onAt(b, 1068, 38);
  const portalIn = onAt(b, 1540, 44);
  const questionGlow = onAt(b, 1860, 48);

  const paintPanel = (
    x0: number,
    x1: number,
    tauSpec: {latex: string},
    vecLabel: string,
    vals: readonly [number, number, number],
    maxAbs: number,
    a: number,
    accent: string,
  ) => {
    if (a <= 0.01) return;
    const cx = (x0 + x1) * 0.5;
    const topY = 160;
    const botY = 544;
    const zeroY = 398;
    const scaleY = 128 / maxAbs;

    g.rect([x0, topY, x1 - x0, botY - topY], accent, 2, a * 0.65, true, false, 4);
    g.tex(tauSpec.latex, cx, topY + 30, 28, 'formula', {color: accent, a});
    safeText(g, vecLabel, cx, topY + 64, 21, 'number', {color: P.gloss, a: a * 0.9});

    g.line([x0 + 48, zeroY, x1 - 48, zeroY], P.gloss, 2, a * 0.85, false, true);

    const cols = [P.cyan, P.blue, P.coral];
    const ranks = ['#1', '#2', '#3'];
    const slotW = (x1 - x0 - 120) / 3;
    const bw = 96;

    for (let i = 0; i < 3; i++) {
      const v = vals[i];
      const h = Math.max(8, Math.abs(v) * scaleY);
      const bx = x0 + 60 + i * slotW + (slotW - bw) * 0.5;
      const by = v >= 0 ? zeroY - h : zeroY;

      g.gradRect([bx, by, bw, h], cols[i], accent, {
        dir: 'y',
        line: P.white,
        st: 1.6,
        a: a * 0.94,
        glow: i === 0 ? 10 : 4,
      });

      const vy = v >= 0 ? by - 18 : by + h + 22;
      g.text(String(v), bx + bw * 0.5, vy, 22, 'number', {
        color: P.white,
        a,
        weight: 700,
      });

      if (rankIn > 0.01) {
        const ry = v >= 0 ? by - 46 : by + h + 48;
        g.text(ranks[i], bx + bw * 0.5, ry, 20, 'anchor', {
          color: P.gold,
          a: a * rankIn,
          weight: 700,
        });
      }
    }
  };

  paintPanel(124, 748, {latex: '\\tau = 1'}, '(2, 1, -1)', [2, 1, -1], 2.2, leftIn, P.cyan);
  paintPanel(1172, 1796, {latex: '\\tau = 0.01'}, '(200, 100, -100)', [200, 100, -100], 220, rightIn, P.gold);

  if (bridgeIn > 0.01) {
    g.line([776, 350, 1142, 350], P.gold, 3.4, bridgeIn * 0.95, true, false, false, 10);
    g.tex('\\times 100', 960, 314, 30, 'formula', {color: P.gold, a: bridgeIn});
    if (rankIn > 0.01) {
      safeText(g, 'Identical Rank', 960, 392, 22, 'anchor', {color: P.white, a: rankIn, weight: 700});
      safeText(g, '#1 > #2 > #3', 960, 424, 22, 'anchor', {color: P.gold, a: rankIn});
    }
  }

  // Veiled Golden Softmax Portal strictly centered at y = 604..718 (leaves y = 760..885 spotless!)
  if (portalIn > 0.01) {
    const px = 760;
    const py = 604;
    const pw = 400;
    const ph = 114;

    g.bezier([436, 548], [436, 650], [600, 660], [px - 10, 660], P.cyan, {
      st: 3.2,
      a: portalIn * 0.9,
      t: portalIn,
      arrow: true,
      glow: 8,
    });
    g.bezier([1484, 548], [1484, 650], [1320, 660], [px + pw + 10, 660], P.gold, {
      st: 3.2,
      a: portalIn * 0.9,
      t: portalIn,
      arrow: true,
      glow: 10,
    });

    g.gradRect([px, py, pw, ph], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 2.6,
      a: portalIn * (0.22 + 0.1 * questionGlow),
      glow: 12 + 12 * questionGlow,
      main: true,
    });
    g.rect([px, py, pw, ph], P.gold, 2.8, portalIn, true, false, 10 + 10 * questionGlow);
    g.tex('\\mathrm{softmax}(\\cdot)', px + pw * 0.5, py + 44, 32, 'formula', {
      color: P.white,
      a: portalIn,
    });
    safeText(g, 'Varied  vs.  Deterministic ?', px + pw * 0.5, py + 86, 22, 'question', {
      color: P.gold,
      a: portalIn * (0.7 + 0.3 * questionGlow),
      weight: 700,
    });

    const thumbA = portalIn * questionGlow;
    if (thumbA > 0.01) {
      safeText(g, 'Varied Output', 436, 696, 22, 'anchor', {color: P.cyan, a: thumbA});
      safeText(g, 'Single Rigid Choice', 1484, 696, 22, 'anchor', {color: P.gold, a: thumbA});
    }
  }

  if (intro > 0 && leftIn < 0.99) {
    g.rect([124, 168, 624, 364], P.axis, 1.4, intro * (1 - leftIn) * 0.45, true, true);
  }
}

// ============================================================================
// Scene 25: s25_temperature_worked_example (2413f, stableFrames: [1126, 2051])
// ============================================================================
function s25TemperatureWorkedExample(g: Stage, b: Clock): void {
  const intro = onAt(b, 0, 28);

  // Top insight formula: exponential turns additive gaps into multiplicative ratios
  const topWrite = onAt(b, 72, 48);
  if (topWrite > 0) {
    g.tex(`\\frac{e^{u_1/\\tau}}{e^{u_2/\\tau}} = \\textcolor{${P.gold}}{e^{(u_1 - u_2)/\\tau}}`, 960, 96, 40, 'formula', {
      color: P.white,
      a: onAt(b, 54, 24),
      write: topWrite,
    });
  }

  const leftIn = onAt(b, 320, 38);
  const rightIn = onAt(b, 1260, 40);

  // Framed comparison chambers (right chamber waits softly until tau=0.01 activates)
  g.rect([116, 152, 800, 654], P.cyan, 1.8, leftIn * 0.45 + intro * (1 - leftIn) * 0.25, true);
  g.rect([1004, 152, 800, 654], P.gold, 1.8, intro * 0.22 + rightIn * 0.42, true);
  g.line([960, 162, 960, 806], P.axis, 1.6, intro * 0.55, false, false, true);

  // ---------------- LEFT COLUMN: tau = 1 ----------------
  const leftExpIn = onAt(b, 530, 38);
  const leftProbIn = onAt(b, 740, 44);
  const runnerIn = onAt(b, 1110, 38);

  if (leftIn > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{\\tau = 1}`, 510, 184, 34, 'formula', {color: P.cyan, a: leftIn});
    g.tex('u = (2,\\; 1,\\; -1)', 510, 232, 26, 'formula', {color: P.gloss, a: leftIn * 0.92});
  }

  const lBarX = [250, 510, 770];
  const lExpTex = [
    {latex: 'e^2 \\approx 7.39'},
    {latex: 'e^1 \\approx 2.72'},
    {latex: 'e^{-1} \\approx 0.37'},
  ];
  const lProbs = [0.705, 0.260, 0.035];
  const lProbStr = ['0.705', '0.260', '0.035'];
  const lCols = [P.cyan, P.blue, P.coral];

  if (leftExpIn > 0.01) {
    for (let i = 0; i < 3; i++) {
      g.tex(lExpTex[i].latex, lBarX[i], 304, 24, 'formula', {color: lCols[i], a: leftExpIn});
      g.line([lBarX[i], 332, lBarX[i], 380], lCols[i], 2.2, leftExpIn * 0.78, true);
    }
  }

  const baseY = 762;
  const maxBarH = 315;
  const bw = 132;
  g.line([136, baseY, 884, baseY], P.gloss, 2.4, leftIn * 0.9, false, true);

  for (let i = 0; i < 3; i++) {
    const p = lProbs[i];
    const h = Math.max(8, p * maxBarH * leftProbIn);
    const bx = lBarX[i] - bw * 0.5;
    const by = baseY - h;
    if (leftProbIn > 0.01) {
      g.gradRect([bx, by, bw, h], lCols[i], i === 1 ? P.lightCyan : lCols[i], {
        dir: 'y',
        line: P.white,
        st: 1.6,
        a: leftProbIn * 0.94,
        glow: i === 1 ? 14 * runnerIn : 6,
      });
      g.text(lProbStr[i], lBarX[i], by - 22, 28, 'number', {
        color: i === 1 && runnerIn > 0.5 ? P.gold : P.white,
        a: leftProbIn,
        weight: 700,
      });
    }
    g.tex(`w_${i + 1}`, lBarX[i], baseY + 32, 24, 'formula', {color: P.gloss, a: leftIn * 0.9});
  }

  if (runnerIn > 0.01) {
    safeText(g, 'Healthy Runner-Up', lBarX[1], baseY - lProbs[1] * maxBarH - 56, 20, 'anchor', {
      color: P.gold,
      a: runnerIn,
      weight: 700,
    });
  }

  // ---------------- RIGHT COLUMN: tau = 0.01 ----------------
  const chasmIn = onAt(b, 1690, 46);
  const chasmWrite = onAt(b, 1720, 48);
  const collapseT = onAt(b, 2000, 120);

  if (rightIn > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\tau = 0.01}`, 1410, 184, 34, 'formula', {color: P.gold, a: rightIn});
    g.tex('u / \\tau = (200,\\; 100,\\; -100)', 1410, 232, 26, 'formula', {color: P.gloss, a: rightIn * 0.92});
  }

  const rBarX = [1150, 1410, 1670];
  if (chasmIn > 0.01) {
    g.zoomRibbon([rBarX[1] - 28, rBarX[1] + 28, 370], [rBarX[0] - 58, rBarX[0] + 58, 288], P.gold, {
      fill2: P.orange,
      line: P.gold,
      st: 2,
      a: chasmIn * 0.85,
      fillAlpha: 0.22,
      t: chasmIn,
      glow: 10,
    });
    if (chasmWrite > 0) {
      g.tex(`\\frac{e^{200}}{e^{100}} = \\textcolor{${P.gold}}{e^{100}}`, 1510, 328, 32, 'formula', {
        color: P.white,
        a: chasmIn,
        write: chasmWrite,
        glow: 8,
      });
    }
  }

  g.line([1036, baseY, 1784, baseY], P.gloss, 2.4, rightIn * 0.9, false, true);

  const rTarget = [1.0, 0.0, 0.0];
  for (let i = 0; i < 3; i++) {
    const pCur = mix(lProbs[i], rTarget[i], collapseT);
    const h = Math.max(4, pCur * maxBarH * rightIn);
    const bx = rBarX[i] - bw * 0.5;
    const by = baseY - h;
    if (rightIn > 0.01) {
      const [cOld, cNew] = crossfade(collapseT);
      if (i === 0) {
        g.data([bx, by, bw, h], P.cyan, rightIn * cOld * 0.92);
        g.gradRect([bx, by, bw, h], P.gold, P.orange, {
          dir: 'y',
          line: P.white,
          st: 1.8,
          a: rightIn * cNew,
          glow: 18 * cNew,
        });
      } else {
        g.data([bx, by, bw, h], lCols[i], rightIn * (0.85 * cOld + 0.25 * cNew));
      }
      g.text(pCur.toFixed(3), rBarX[i], by - 22, 28, 'number', {
        color: i === 0 ? P.gold : P.gloss,
        a: rightIn,
        weight: i === 0 ? 700 : 400,
      });
    }
    g.tex(`w_${i + 1}`, rBarX[i], baseY + 32, 24, 'formula', {color: P.gloss, a: rightIn * 0.9});
  }

  const finalTagA = onAt(b, 2140, 38);
  if (finalTagA > 0.01) {
    g.tex('(1,\\; 0,\\; 0)', 1530, 560, 36, 'formula', {color: P.gold, a: finalTagA, glow: 10});
    safeText(g, 'Deterministic Collapse', 1530, 610, 22, 'anchor', {
      color: P.white,
      a: finalTagA,
      weight: 700,
    });
  }
}

// ============================================================================
// Scene 26: s26_topk_and_topp_nucleus (2970f, stableFrames: [1366, 2524])
// ============================================================================
function s26TopkAndToppNucleus(g: Stage, b: Clock): void {
  const intro = onAt(b, 0, 28);

  // ---------------- TOP SPECTRUM BAR (tau -> 0, tau = 1, tau > 1) ----------------
  const barX0 = 260;
  const barX1 = 1660;
  const barY = 128;

  g.gradRect([barX0, barY - 7, barX1 - barX0, 14], P.gold, P.magenta, {
    dir: 'x',
    line: P.white,
    st: 1,
    a: intro * 0.78,
    main: true,
  });

  const nodes = [
    {x: barX0, latex: '\\tau \\to 0', lbl: 'Greedy', col: P.gold},
    {x: 960, latex: '\\tau = 1', lbl: 'Model', col: P.cyan},
    {x: barX1, latex: '\\tau > 1', lbl: 'Diverse', col: P.magenta},
  ];
  for (const n of nodes) {
    drawGlowDot(g, n.x, barY, 9, n.col, {a: intro, glow: 8});
    g.tex(n.latex, n.x, barY - 34, 24, 'formula', {color: n.col, a: intro});
    safeText(g, n.lbl, n.x, barY + 30, 21, 'anchor', {color: P.gloss, a: intro * 0.92});
  }

  const sGreedy = onAt(b, 470, 190);
  const sDiverse = onAt(b, 870, 210);
  const sSettle = onAt(b, 1250, 90);
  const tau1 = mix(1.0, 0.22, sGreedy);
  const tau2 = mix(tau1, 1.80, sDiverse);
  const tau = mix(tau2, 0.85, sSettle);

  const thumbNorm = clamp((tau - 0.15) / 1.70);
  const thumbX = mix(barX0, barX1, thumbNorm);
  drawRing(g, thumbX, barY, 16, P.white, {st: 3.2, a: intro, glow: 12});
  drawGlowDot(g, thumbX, barY, 6, P.gold, {a: intro, glow: 8});

  // ---------------- MAIN SORTED VOCABULARY DISTRIBUTION ----------------
  const ax = createAxes2D({
    x0: 168,
    y0: 742,
    x1: 1752,
    y1: 274,
    xRange: [0, 26],
    yRange: [0, 1.0],
  });
  drawAxes2D(g, ax, {
    a: intro,
    yTicks: [0, 0.25, 0.5, 0.75, 1.0],
    yFmt: v => v.toFixed(2),
    gridAlpha: 0.12,
  });

  const vocabA = onAt(b, 1430, 40);
  const [rankOut, vocabIn] = phaseSwap(vocabA);
  if (rankOut > 0.01) {
    safeText(g, 'Sorted Vocabulary Rank', 960, 796, 22, 'anchor', {
      color: P.gloss,
      a: intro * rankOut * 0.85,
    });
  }
  if (vocabIn > 0.01) {
    safeText(g, 'Sorted Vocabulary Rank  (V = 248,320)', 960, 796, 22, 'anchor', {
      color: P.gloss,
      a: vocabIn * 0.92,
    });
  }

  const N = 24;
  const rawLogits: number[] = [];
  for (let i = 0; i < N; i++) {
    rawLogits.push(3.55 - 0.58 * Math.pow(i, 0.82));
  }
  const baseProbs = softmaxVec(rawLogits, tau);

  const topKPhase = windowAt(b, 1980, 2320, 44, 42);
  const topKRenorm = onAt(b, 2110, 75) * offAt(b, 2270, 42);

  const topPPhase = onAt(b, 2310, 48);
  const topPRenorm = onAt(b, 2550, 75);

  const K = 5;
  const sumTopK = baseProbs.slice(0, K).reduce((a, c) => a + c, 0);

  const cumMass: number[] = [];
  let running = 0;
  for (let i = 0; i < N; i++) {
    running += baseProbs[i];
    cumMass.push(running);
  }
  let nucIdx = cumMass.findIndex(v => v >= 0.90);
  if (nucIdx < 0) nucIdx = 9;
  const nucCount = nucIdx + 1;
  const sumTopP = cumMass[nucIdx];

  const slotW = (ax.x1 - ax.x0 - 24) / N;
  const bw = slotW * 0.72;

  for (let i = 0; i < N; i++) {
    let p = baseProbs[i];
    let keptAlpha = 1;

    if (topKPhase > 0.01) {
      const inK = i < K;
      const pRen = inK ? baseProbs[i] / sumTopK : baseProbs[i] * 0.25;
      p = mix(p, pRen, topKRenorm);
      if (!inK) keptAlpha = mix(keptAlpha, 0.18, topKPhase);
    }
    if (topPPhase > 0.01) {
      const inP = i < nucCount;
      const pRen = inP ? baseProbs[i] / sumTopP : baseProbs[i] * 0.20;
      p = mix(p, pRen, topPRenorm);
      if (!inP) keptAlpha = mix(keptAlpha, 0.16, topPPhase);
    }

    const bx = ax.x0 + 16 + i * slotW;
    const h = Math.max(4, Math.min(ax.y0 - ax.y1 - 12, p * (ax.y0 - ax.y1) * 1.48));
    const by = ax.y0 - h;

    const isActiveK = i < K ? topKPhase : 0;
    const isActiveP = i < nucCount ? topPPhase : 0;
    const baseCol = i < K ? P.cyan : i < nucCount ? P.blue : P.lightCyan;

    g.data([bx, by, bw, h], baseCol, intro * keptAlpha * (1 - 0.55 * isActiveP));
    if (isActiveP > 0.01) {
      g.gradRect([bx, by, bw, h], P.gold, P.cyan, {
        dir: 'y',
        line: P.white,
        st: 1.2,
        a: intro * isActiveP * 0.92,
        glow: i === 0 ? 10 : 4,
      });
    } else if (isActiveK > 0.01) {
      g.gradRect([bx, by, bw, h], P.cyan, P.lightCyan, {
        dir: 'y',
        line: P.white,
        st: 1.2,
        a: intro * isActiveK * 0.9,
        glow: 6,
      });
    }
  }

  if (topKPhase > 0.01) {
    const cutX = ax.x0 + 16 + K * slotW - slotW * 0.14;
    const curBot = mix(ax.y1, ax.y0, topKPhase);
    g.line([cutX, ax.y1, cutX, curBot], P.cyan, 3.6, topKPhase, false, true, false, 14);
    safeText(g, 'Top-k Cutoff', cutX + 14, ax.y1 + 26, 26, 'anchor', {
      color: P.cyan,
      a: topKPhase,
      align: 'left',
      weight: 700,
    });
    g.tex('k = 5', cutX + 14, ax.y1 + 60, 26, 'formula', {
      color: P.white,
      a: topKPhase,
      align: 'left',
    });
  }

  if (topPPhase > 0.01) {
    const curvePts: Point[] = [];
    for (let i = 0; i < N; i++) {
      const cx = ax.x0 + 16 + i * slotW + bw * 0.5;
      const cy = ax.py(cumMass[i]);
      curvePts.push([cx, cy]);
    }
    g.path(curvePts, P.gold, 3.2, topPPhase * 0.92, true, false, 8);

    const p90Y = ax.py(0.90);
    const cutX = ax.x0 + 16 + nucCount * slotW - slotW * 0.14;
    g.line([ax.x0, p90Y, cutX, p90Y], P.gold, 2.2, topPPhase * 0.88, false, false, true);
    g.line([cutX, ax.y1, cutX, ax.y0], P.gold, 3.8, topPPhase, false, true, false, 14);
    drawGlowDot(g, cutX, p90Y, 8, P.gold, {a: topPPhase, glow: 14});

    safeText(g, 'Top-p Nucleus', cutX + 24, ax.y1 + 124, 26, 'anchor', {
      color: P.gold,
      a: topPPhase,
      align: 'left',
      weight: 700,
    });
    g.tex('p = 0.90', cutX + 24, ax.y1 + 162, 26, 'formula', {
      color: P.white,
      a: topPPhase,
      align: 'left',
    });
    safeText(g, 'Truncated Tail', Math.min(1620, cutX + 420), ax.y0 - 96, 22, 'anchor', {
      color: P.gloss,
      a: topPPhase * 0.82,
    });
  }
}

// ============================================================================
// Scene 27: s27_mle_negative_log_likelihood (2298f, stableFrames: [1108, 1953])
// Features cinema3d.ts 3D Negative Log-Likelihood Landscape & Gradient Descent
// ============================================================================
function s27MleNegativeLogLikelihood(g: Stage, b: Clock): void {
  const intro = onAt(b, 0, 32);

  const [mleOut, nllIn] = phaseSwap(onAt(b, 1614, 72));
  const mleWrite = onAt(b, 640, 48);
  const nllWrite = onAt(b, 1790, 48);

  if (mleOut > 0.01 && mleWrite > 0) {
    g.tex(`\\max_{\\textcolor{${P.gold}}{\\theta}}\\; p_{\\textcolor{${P.gold}}{\\theta}}(x_1, \\dots, x_T)`, 960, 102, 40, 'formula', {
      color: P.white,
      a: onAt(b, 620, 26) * mleOut,
      write: mleWrite,
    });
  }
  if (nllIn > 0.01 && nllWrite > 0) {
    g.tex(`\\mathcal{L}(\\textcolor{${P.gold}}{\\theta}) = -\\frac{1}{T} \\log p_{\\textcolor{${P.gold}}{\\theta}}(x_1, \\dots, x_T)`, 960, 102, 40, 'formula', {
      color: P.white,
      a: nllIn,
      write: nllWrite,
    });
  }

  const orbitT = onAt(b, 120, 1520);
  const cam = makeCam3D({
    yaw: mix(-0.76, -0.52, orbitT),
    pitch: mix(0.46, 0.39, orbitT),
    dist: 6.1,
    cx: 1020,
    cy: 495,
    scale: 990,
    target: [0, 0, 0.45],
  });

  const lossZ = (u: number, v: number): number =>
    0.42 +
    0.34 * (u * u + v * v) -
    0.36 * Math.exp(-2.1 * ((u - 0.32) * (u - 0.32) + (v + 0.24) * (v + 0.24))) +
    0.11 * Math.cos(1.9 * u) * Math.sin(1.6 * v);

  const stageA = onAt(b, 20, 42);
  drawGrid3D(g, cam, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    z: 0,
    stepX: 0.48,
    stepY: 0.48,
    color: P.blue,
    borderColor: P.cyan,
    a: stageA * 0.28,
    borderAlpha: stageA * 0.72,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    zRange: [0, 1.65],
    origin: [-1.45, -1.45, 0],
    ticks: 4,
    color: P.gloss,
    a: stageA * 0.82,
    st: 2,
    main: true,
  });

  const surfA = onAt(b, 140, 56);
  drawSurface3D(g, cam, (u, v) => lossZ(u, v), [-1.35, 1.35], [-1.35, 1.35], {
    nu: 20,
    nv: 20,
    color: P.cyan,
    color2: P.blue,
    wireColor: P.lightCyan,
    wireSt: 0.7,
    a: surfA * 0.68,
    shadeStrength: 0.52,
    yMaxScreen: 850,
    main: true,
  });

  // Paint 3D axis labels AFTER surface so they stay razor-sharp in foreground
  const pTh1 = cam.project([1.72, -1.52, 0]);
  const pTh2 = cam.project([-1.62, 1.72, 0]);
  const pZ = cam.project([-1.45, -1.45, 1.92]);
  if (pTh1.visible) g.tex('\\theta_1', pTh1.x, pTh1.y, 24, 'formula', {color: P.gloss, a: stageA});
  if (pTh2.visible) g.tex('\\theta_2', pTh2.x, pTh2.y, 24, 'formula', {color: P.gloss, a: stageA});
  if (pZ.visible) g.tex('\\mathcal{L}(\\theta)', pZ.x - 16, pZ.y - 12, 26, 'formula', {color: P.gold, a: stageA});

  const trajProg = onAt(b, 1180, 920);
  if (trajProg > 0.01) {
    const steps = 48;
    const pts: Vec3[] = [];
    for (let i = 0; i <= steps; i++) {
      const s = (i / steps) * trajProg;
      const u = mix(-1.12, 0.32, ease(s)) + 0.16 * Math.sin(s * Math.PI * 1.4) * (1 - s);
      const v = mix(1.06, -0.24, ease(s)) - 0.14 * Math.sin(s * Math.PI * 1.2) * (1 - s);
      pts.push([u, v, lossZ(u, v) + 0.04]);
    }
    drawCurve3D(g, cam, pts, P.gold, {st: 4.2, a: 0.96, glow: 14});

    const head = pts[pts.length - 1];
    const headProj = cam.project(head);
    const footProj = cam.project([head[0], head[1], 0]);
    if (headProj.visible && footProj.visible) {
      g.line([headProj.x, headProj.y, footProj.x, footProj.y], P.gold, 2, 0.82, false, false, true);
      drawGlowDot(g, headProj.x, headProj.y, 11, P.gold, {a: 1, glow: 18});
      drawGlowDot(g, footProj.x, footProj.y, 6, P.cyan, {a: 0.9, glow: 10});
      if (trajProg > 0.75) {
        const starA = ease((trajProg - 0.75) / 0.25);
        g.tex('\\theta^*', footProj.x + 28, footProj.y + 8, 26, 'formula', {color: P.gold, a: starA});
      }
    }
  }

  const seqA = onAt(b, 990, 42);
  if (seqA > 0.01) {
    const sx = 94;
    const sy = 256;
    g.rect([sx, sy, 294, 212], P.cyan, 2, seqA * 0.72, true, false, 6);
    safeText(g, 'Corpus Sequence', sx + 147, sy + 36, 22, 'anchor', {color: P.cyan, a: seqA, weight: 700});
    const toks: {latex: string; dots?: boolean}[] = [
      {latex: 'x_1'},
      {latex: 'x_2'},
      {latex: '\\cdots', dots: true},
      {latex: 'x_T'},
    ];
    for (let i = 0; i < toks.length; i++) {
      const tx = sx + 22 + i * 64;
      if (toks[i].dots) {
        g.tex('\\cdots', tx + 26, sy + 110, 26, 'formula', {color: P.gloss, a: seqA});
      } else {
        g.rect([tx, sy + 82, 54, 54], P.lightCyan, 1.8, seqA * 0.9, false);
        g.tex(toks[i].latex, tx + 27, sy + 109, 24, 'formula', {color: P.white, a: seqA});
      }
    }
    safeText(g, 'Length T', sx + 147, sy + 176, 21, 'anchor', {color: P.gloss, a: seqA * 0.9});
    g.bezier([sx + 298, sy + 110], [460, sy + 110], [500, 420], [575, 445], P.cyan, {
      st: 2.6,
      a: seqA * 0.85,
      t: seqA,
      arrow: true,
    });
  }

  safeText(g, 'Maximum Likelihood', 240, 796, 24, 'anchor', {
    color: P.cyan,
    a: onAt(b, 620, 36) * (0.35 + 0.65 * mleOut),
    weight: 700,
  });
  safeText(g, 'Negative Log-Likelihood', 1650, 796, 24, 'anchor', {
    color: P.gold,
    a: nllIn,
    weight: 700,
  });

  if (intro < 1) {
    g.line([120, 835, 1800, 835], P.axis, 1, intro * 0.2, false, false);
  }
}

// ============================================================================
// Scene 28: s28_product_to_crossentropy_sum (2715f, stableFrames: [1246, 2308])
// ============================================================================
function s28ProductToCrossentropySum(g: Stage, b: Clock): void {
  const intro = onAt(b, 0, 28);

  const [stAOut, stBIn] = phaseSwap(onAt(b, 600, 72));
  const [stBStay, stCIn] = phaseSwap(onAt(b, 1410, 72));

  const wA = onAt(b, 60, 48);
  const wB = onAt(b, 740, 48);
  const wC = onAt(b, 1510, 52);

  if (stAOut > 0.01 && wA > 0) {
    g.tex(`-\\frac{1}{T}\\log\\!\\left(\\textcolor{${P.cyan}}{\\prod_{t=1}^{T} p_\\theta(x_t \\mid x_{<t})}\\right)`, 960, 142, 40, 'formula', {
      color: P.white,
      a: intro * stAOut,
      write: wA,
    });
  }
  if (stBIn * stBStay > 0.01 && wB > 0) {
    g.tex(`\\frac{1}{T}\\textcolor{${P.gold}}{\\sum_{t=1}^{T}} -\\log p_\\theta(\\textcolor{${P.cyan}}{x_t} \\mid x_0, \\dots, x_{t-1})`, 960, 142, 40, 'formula', {
      color: P.white,
      a: stBIn * stBStay,
      write: wB,
    });
  }
  if (stCIn > 0.01 && wC > 0) {
    g.tex(`\\frac{1}{T}\\textcolor{${P.gold}}{\\sum_{t=1}^{T}} -\\log\\!\\left(\\mathrm{softmax}\\!\\left(f_\\theta(x_0, \\dots, x_{t-1})\\right)_{\\textcolor{${P.coral}}{x_t}}\\right)`, 960, 142, 36, 'formula', {
      color: P.white,
      a: stCIn,
      write: wC,
    });
  }

  const T = 6;
  const colX0 = 160;
  const colX1 = 1760;
  const colSpan = (colX1 - colX0) / T;
  const colW = 164;
  const topY = 278;
  const stackTopY = 356;
  const stackH = 296;
  const cellCount = 6;
  const cellGap = 6;
  const cellH = (stackH - (cellCount - 1) * cellGap) / cellCount;

  const prefixes = [
    {latex: 'x_0'},
    {latex: 'x_{0:1}'},
    {latex: 'x_{0:2}'},
    {latex: 'x_{0:3}'},
    {latex: 'x_{0:4}'},
    {latex: 'x_{0:T-1}'},
  ];
  const targets = [
    {latex: 'x_1'},
    {latex: 'x_2'},
    {latex: 'x_3'},
    {latex: 'x_4'},
    {latex: 'x_5'},
    {latex: 'x_T'},
  ];
  const targetRows = [1, 4, 2, 0, 3, 2];
  const profiles = [
    [0.26, 0.78, 0.18, 0.14, 0.22, 0.09],
    [0.14, 0.22, 0.16, 0.30, 0.72, 0.11],
    [0.18, 0.20, 0.84, 0.15, 0.12, 0.10],
    [0.68, 0.24, 0.14, 0.19, 0.15, 0.08],
    [0.12, 0.18, 0.24, 0.76, 0.21, 0.13],
    [0.16, 0.21, 0.80, 0.14, 0.17, 0.11],
  ];

  const colsA = onAt(b, 480, 46);
  const indexA = onAt(b, 1720, 48);
  const allPosGlow = onAt(b, 2240, 48);

  for (let c = 0; c < T; c++) {
    const cx = colX0 + (c + 0.5) * colSpan;
    const xLeft = cx - colW * 0.5;
    const colReveal = onAt(b, 480 + c * 42, 34);
    const a = colsA * colReveal;
    if (a <= 0.01) continue;

    g.rect([xLeft + 12, topY, colW - 24, 44], P.cyan, 1.8, a * 0.82, true);
    g.tex(prefixes[c].latex, cx, topY + 22, 22, 'formula', {color: P.lightCyan, a});

    g.line([cx, topY + 46, cx, stackTopY - 8], P.gloss, 2, a * 0.75, true);
    g.rect([xLeft, stackTopY - 6, colW, stackH + 12], P.axis, 1.5, a * 0.65, true);

    for (let r = 0; r < cellCount; r++) {
      const cy = stackTopY + r * (cellH + cellGap);
      const isTarget = r === targetRows[c];
      const barW = Math.max(14, (colW - 60) * profiles[c][r]);

      if (isTarget) {
        const [bA, hiA] = crossfade(indexA);
        g.data([xLeft + 10, cy, barW, cellH], P.cyan, a * bA * 0.85);
        if (hiA > 0.01) {
          g.gradRect([xLeft + 10, cy, barW, cellH], P.coral, P.gold, {
            dir: 'x',
            line: P.white,
            st: 1.8,
            a: a * hiA,
            glow: 10 + 10 * allPosGlow,
          });
          g.tex(targets[c].latex, xLeft + colW - 22, cy + cellH * 0.5, 20, 'formula', {
            color: P.gold,
            a: a * hiA,
          });
        }
      } else {
        const dim = mix(0.62, 0.24, indexA);
        g.data([xLeft + 10, cy, barW, cellH], P.blue, a * dim);
      }
    }

    const lossA = onAt(b, 1880 + c * 36, 36);
    if (lossA > 0.01) {
      g.line([cx, stackTopY + stackH + 10, cx, 700], P.coral, 2.2, lossA * 0.9, true, false, false, 6 * allPosGlow);
      g.tex(`\\ell_{${c < T - 1 ? c + 1 : 'T'}}`, cx, 728, 26, 'formula', {
        color: P.gold,
        a: lossA,
        glow: 8 * allPosGlow,
      });
    }
  }

  const sumBusA = onAt(b, 2180, 44);
  if (sumBusA > 0.01) {
    const busY = 768;
    const bx0 = colX0 + 0.5 * colSpan;
    const bx1 = colX0 + (T - 0.5) * colSpan;
    g.line([bx0, busY, bx1, busY], P.gold, 3.6, sumBusA, false, true, false, 12 * allPosGlow);
    for (let c = 0; c < T; c++) {
      const cx = colX0 + (c + 0.5) * colSpan;
      drawGlowDot(g, cx, busY, 6.5, P.gold, {a: sumBusA, glow: 10 * allPosGlow});
    }
    safeText(g, 'All T Positions', 320, 816, 24, 'anchor', {
      color: P.gold,
      a: sumBusA,
      weight: 700,
    });
    safeText(g, 'Cross-Entropy Loss', 1600, 816, 24, 'anchor', {
      color: P.coral,
      a: sumBusA,
      weight: 700,
    });
  }
}

// ============================================================================
// Scene 29: s29_pretraining_loss_plate (2939f, stableFrames: [1378, 2498])
// COTTON-PAPER PLATE #2: 300gsm warm archival cotton paper + PAPER_INK, 0 CJK!
// ============================================================================
function s29PretrainingLossPlate(g: Stage, b: Clock): void {
  const sheetA = onAt(b, 0, 44);

  const px = 140;
  const py = 90;
  const pw = 1640;
  const ph = 754;
  const leftM = px + 62;
  const rightM = px + pw - 62;

  g.paper([px, py, pw, ph], sheetA, 2902);

  const headA = onAt(b, 70, 42);
  const topRuleT = onAt(b, 95, 52);
  if (headA > 0.01) {
    g.watercolor([leftM - 6, py + 58, 390, 14], PAPER_INK.goldWash, {
      a: headA * 0.42,
      t: onAt(b, 120, 46),
      style: 'underline',
      seed: 2911,
    });
    g.text('Autoregressive Objective', leftM, py + 48, 32, 'anchor', {
      color: PAPER_INK.carbon,
      a: headA,
      align: 'left',
      weight: 700,
    });
    g.text('Section 17.2  ·  Probabilistic Synthesis', rightM, py + 48, 22, 'gloss', {
      color: PAPER_INK.sepia,
      a: headA * 0.92,
      align: 'right',
    });
  }
  g.booktabsRule(leftM, rightM, py + 80, PAPER_INK.faintRule, {
    a: headA,
    t: topRuleT,
    double: true,
    seed: 2912,
  });

  // ---------------- BAND 1: Chain Rule & Softmax (Eqs. 17.1, 17.3) ----------------
  const b1A = onAt(b, 744, 44);
  const b1Write = onAt(b, 860, 52);
  if (b1A > 0.01) {
    g.watercolor([leftM, py + 114, 10, 122], PAPER_INK.prussianWash, {
      a: b1A * 0.92,
      t: b1A,
      style: 'bar',
      seed: 2921,
    });
    g.watercolor([545, py + 128, 1110, 96], PAPER_INK.prussianWash, {
      a: b1A * 0.13,
      t: onAt(b, 800, 50),
      style: 'wash',
      seed: 2922,
    });
    g.text('1. Factorization', leftM + 26, py + 144, 24, 'anchor', {
      color: PAPER_INK.prussian,
      a: b1A,
      align: 'left',
      weight: 700,
    });
    g.text('Eqs. 17.1, 17.3', leftM + 26, py + 180, 19, 'source', {
      color: PAPER_INK.sepia,
      a: b1A * 0.9,
      align: 'left',
    });
    if (b1Write > 0) {
      g.tex(`p_\\theta(x_t \\mid x_{<t}) = \\mathrm{softmax}\\!\\left(\\textcolor{${PAPER_INK.prussian}}{f_\\theta(x_0, \\dots, x_{t-1})}\\right)`, 1098, py + 174, 34, 'formula', {
        color: PAPER_INK.carbon,
        a: b1A,
        write: b1Write,
        ink: 'fountain',
      });
    }
  }
  g.booktabsRule(leftM, rightM, py + 264, PAPER_INK.faintRule, {
    a: onAt(b, 1360, 36),
    t: onAt(b, 1360, 44),
    double: false,
    seed: 2923,
  });

  // ---------------- BAND 2: Temperature & Truncated Decoding (Eq. 17.8) ----------------
  const b2A = onAt(b, 1410, 44);
  const b2Write = onAt(b, 1480, 52);
  const b2SubA = onAt(b, 1750, 42);
  if (b2A > 0.01) {
    g.watercolor([leftM, py + 294, 10, 130], PAPER_INK.ochreWash, {
      a: b2A * 0.92,
      t: b2A,
      style: 'bar',
      seed: 2931,
    });
    g.watercolor([545, py + 306, 1110, 108], PAPER_INK.goldWash, {
      a: b2A * 0.14,
      t: onAt(b, 1445, 48),
      style: 'wash',
      seed: 2932,
    });
    g.text('2. Decoding', leftM + 26, py + 324, 24, 'anchor', {
      color: PAPER_INK.ochre,
      a: b2A,
      align: 'left',
      weight: 700,
    });
    g.text('Eq. 17.8  ·  Inference', leftM + 26, py + 360, 19, 'source', {
      color: PAPER_INK.sepia,
      a: b2A * 0.9,
      align: 'left',
    });
    if (b2Write > 0) {
      g.tex(`x_{t+1} \\sim \\mathrm{softmax}\\!\\left(f_\\theta(x_0, \\dots, x_t) / \\textcolor{${PAPER_INK.ochre}}{\\tau}\\right), \\quad \\tau > 0`, 1098, py + 344, 33, 'formula', {
        color: PAPER_INK.carbon,
        a: b2A,
        write: b2Write,
        ink: 'fountain',
      });
    }
    if (b2SubA > 0.01) {
      g.text('Top-k Cutoff   ·   Top-p Nucleus (p = 0.9)', 1098, py + 402, 22, 'gloss', {
        color: PAPER_INK.sepia,
        a: b2SubA,
      });
    }
  }
  g.booktabsRule(leftM, rightM, py + 452, PAPER_INK.faintRule, {
    a: onAt(b, 1960, 36),
    t: onAt(b, 1960, 44),
    double: false,
    seed: 2933,
  });

  // ---------------- BAND 3: Pretraining MLE Loss (Eqs. 17.12-17.13) ----------------
  const b3A = onAt(b, 1980, 44);
  const b3Write = onAt(b, 2060, 56);
  const b3OptA = onAt(b, 2600, 44);
  if (b3A > 0.01) {
    g.watercolor([leftM, py + 482, 10, 148], PAPER_INK.emeraldWash, {
      a: b3A * 0.92,
      t: b3A,
      style: 'bar',
      seed: 2941,
    });
    g.watercolor([545, py + 494, 1110, 124], PAPER_INK.emeraldWash, {
      a: b3A * 0.13,
      t: onAt(b, 2020, 48),
      style: 'wash',
      seed: 2942,
    });
    g.text('3. Pretraining MLE', leftM + 26, py + 512, 24, 'anchor', {
      color: PAPER_INK.emerald,
      a: b3A,
      align: 'left',
      weight: 700,
    });
    g.text('Eqs. 17.12–17.13', leftM + 26, py + 548, 19, 'source', {
      color: PAPER_INK.sepia,
      a: b3A * 0.9,
      align: 'left',
    });
    if (b3Write > 0) {
      g.tex(`\\mathrm{loss}(x_{1:T};\\, \\theta) = \\frac{1}{T}\\sum_{t=1}^{T} \\textcolor{${PAPER_INK.vermilion}}{\\ell_{\\mathrm{ce}}}\\!\\left(f_\\theta(x_0, \\dots, x_{t-1}),\\; x_t\\right)`, 1098, py + 540, 31, 'formula', {
        color: PAPER_INK.carbon,
        a: b3A,
        write: b3Write,
        ink: 'fountain',
      });
    }
    if (b3OptA > 0.01) {
      g.inkLine([882, py + 616, 1314, py + 616], PAPER_INK.emerald, {
        st: 1.6,
        a: b3OptA * 0.65,
        t: b3OptA,
        seed: 2943,
      });
      g.text('Mini-Batch SGD / AdamW Pretraining', 1098, py + 600, 22, 'anchor', {
        color: PAPER_INK.emerald,
        a: b3OptA,
        weight: 700,
      });
    }
  }

  // Footer double booktabs rule & archival source citation (18px, y <= 845)
  const footA = onAt(b, 300, 44);
  g.booktabsRule(leftM, rightM, py + 668, PAPER_INK.faintRule, {
    a: footA,
    t: onAt(b, 320, 52),
    double: true,
    seed: 2951,
  });
  g.text('Ma & Ng, CS229 Notes (Spring 2026), §17.2, pp. 204–207', rightM, py + 706, 18, 'source', {
    color: PAPER_INK.sepia,
    a: footA * 0.94,
    align: 'right',
  });
  g.text('CS229 · Lecture 15', leftM, py + 706, 18, 'source', {
    color: PAPER_INK.sepia,
    a: footA * 0.85,
    align: 'left',
  });
}

// ============================================================================
// Scene 30: s30_opening_the_black_box (2536f, stableFrames: [1162, 2156])
// ============================================================================
function s30OpeningTheBlackBox(g: Stage, b: Clock): void {
  const intro = onAt(b, 0, 32);

  const openT = onAt(b, 1660, 165);
  const coreGlow = onAt(b, 1810, 80);

  const [boxTitleOut, insideIn] = phaseSwap(onAt(b, 1660, 72));
  if (boxTitleOut > 0.01) {
    texWithGloss(g, 'Neural Network', 'f_\\theta', 960, 102, 34, {
      glossColor: P.gloss,
      texColor: P.gold,
      a: intro * boxTitleOut,
      weight: 700,
    });
  }
  if (insideIn > 0.01) {
    texWithGloss(g, 'Inside', 'f_\\theta', 960, 102, 36, {
      glossColor: P.white,
      texColor: P.gold,
      a: insideIn,
      weight: 700,
    });
  }

  // ---------------- LEFT INPUT STREAM: Token Embeddings e(x_0)..e(x_T) ----------------
  const embA = onAt(b, 390, 42);
  const embX = 128;
  const embW = 248;
  const embLabels = [
    {latex: 'e(x_0)'},
    {latex: 'e(x_1)'},
    {latex: 'e(x_2)'},
    {latex: 'e(x_T)'},
  ];
  const embYs = [278, 378, 478, 608];

  if (embA > 0.01) {
    safeText(g, 'Embeddings', embX + embW * 0.5, 224, 22, 'anchor', {color: P.cyan, a: embA, weight: 700});
    for (let i = 0; i < embLabels.length; i++) {
      const a = onAt(b, 390 + i * 38, 32);
      const ey = embYs[i];
      g.gradRect([embX, ey, embW, 56], P.cyan, P.blue, {
        dir: 'x',
        line: P.lightCyan,
        st: 1.8,
        a: a * 0.28,
        main: true,
      });
      g.rect([embX, ey, embW, 56], P.cyan, 2, a * 0.92, true);
      g.tex(embLabels[i].latex, embX + embW * 0.5, ey + 28, 25, 'formula', {color: P.white, a});
      g.line([embX + embW + 10, ey + 28, 534, ey + 28], P.cyan, 2.4, a * 0.85, true, false, false, 6);
    }
    g.tex('\\vdots', embX + embW * 0.5, 570, 28, 'formula', {color: P.gloss, a: embA * 0.85});
  }

  // ---------------- RIGHT OUTPUT STREAM: Causal Logits u_1..u_{T+1} ----------------
  const logA = onAt(b, 730, 42);
  const logX = 1544;
  const logW = 248;
  const logLabels = [
    {latex: 'u_1'},
    {latex: 'u_2'},
    {latex: 'u_3'},
    {latex: 'u_{T+1}'},
  ];

  if (logA > 0.01) {
    safeText(g, 'Causal Logits', logX + logW * 0.5, 224, 22, 'anchor', {color: P.gold, a: logA, weight: 700});
    for (let i = 0; i < logLabels.length; i++) {
      const a = onAt(b, 730 + i * 38, 32);
      const ly = embYs[i];
      g.line([1386, ly + 28, logX - 10, ly + 28], P.gold, 2.4, a * 0.85, true, false, false, 6);
      g.gradRect([logX, ly, logW, 56], P.gold, P.orange, {
        dir: 'x',
        line: P.gold,
        st: 1.8,
        a: a * 0.25,
        main: true,
      });
      g.rect([logX, ly, logW, 56], P.gold, 2, a * 0.92, true);
      g.tex(logLabels[i].latex, logX + logW * 0.5, ly + 28, 25, 'formula', {color: P.white, a});
    }
    g.tex('\\vdots', logX + logW * 0.5, 570, 28, 'formula', {color: P.gloss, a: logA * 0.85});
  }

  // ---------------- CENTRAL MONOLITH CHAMBER (x = 556..1364, y = 216..712) ----------------
  const boxX = 556;
  const boxY = 216;
  const boxW = 808;
  const boxH = 496;
  const boxCx = boxX + boxW * 0.5;

  if (openT > 0.02) {
    const inA = ease(openT);
    g.rect([boxX + 16, boxY + 14, boxW - 32, boxH - 28], P.lightCyan, 1.8, inA * 0.65, true, false, 10 * coreGlow);

    const tiers = [
      {y: 256, h: 108, title: 'Causal Self-Attention', col: P.cyan, col2: P.blue},
      {y: 404, h: 108, title: 'Feed-Forward MLP', col: P.purple, col2: P.blue},
      {y: 552, h: 108, title: 'Layer Norm & Residual', col: P.gold, col2: P.orange},
    ];

    for (let t = 0; t < tiers.length; t++) {
      const tr = tiers[t];
      const tx = boxX + 64;
      const tw = boxW - 128;
      const ta = inA * onAt(b, 1740 + t * 55, 50);
      if (ta <= 0.01) continue;

      g.gradRect([tx, tr.y, tw, tr.h], tr.col, tr.col2, {
        dir: 'x',
        line: tr.col,
        st: 2.2,
        a: ta * 0.24,
        glow: 12 * coreGlow,
        main: true,
      });
      g.rect([tx, tr.y, tw, tr.h], tr.col, 2.2, ta * 0.92, true, false, 8 * coreGlow);

      // Clean top band for tier title so circuits below never collide with text
      safeText(g, tr.title, boxCx, tr.y + 24, 22, 'anchor', {
        color: P.white,
        a: ta,
        weight: 700,
      });

      if (t === 0) {
        const nodeCount = 5;
        const nStart = tx + 88;
        const nEnd = tx + tw - 88;
        const nodeXs = Array.from({length: nodeCount}, (_, i) => mix(nStart, nEnd, i / (nodeCount - 1)));
        const nyTop = tr.y + 52;
        const nyBot = tr.y + 92;
        for (let i = 0; i < nodeXs.length; i++) {
          for (let j = 0; j <= i; j++) {
            g.line([nodeXs[j], nyBot, nodeXs[i], nyTop], P.gold, 1.6, ta * 0.56, false, false, false, 4);
          }
          drawGlowDot(g, nodeXs[i], nyTop, 5, P.cyan, {a: ta, glow: 8});
          drawGlowDot(g, nodeXs[i], nyBot, 5, P.gold, {a: ta, glow: 8});
        }
      } else if (t === 1) {
        const stripCount = 8;
        const sW = 36;
        const totalW = stripCount * sW + (stripCount - 1) * 34;
        const s0 = boxCx - totalW * 0.5;
        for (let k = 0; k < stripCount; k++) {
          const nx = s0 + k * (sW + 34);
          g.data([nx, tr.y + 52, sW, 40], k % 2 === 0 ? P.purple : P.lightCyan, ta * 0.55);
        }
      } else {
        g.line([tx + 54, tr.y + 72, tx + tw - 54, tr.y + 72], P.gold, 3.2, ta * 0.88, true, false, false, 10);
      }
    }

    const busA = inA * coreGlow;
    if (busA > 0.01) {
      g.line([boxX + 38, 668, boxX + 38, 256], P.gold, 2.6, busA * 0.8, true, false, false, 8);
      g.line([boxX + boxW - 38, 668, boxX + boxW - 38, 256], P.cyan, 2.6, busA * 0.8, true, false, false, 8);
    }
  }

  // Outer Obsidian Mechanical Shutters
  const shutterAlpha = intro * (1 - ease((openT - 0.55) / 0.45));
  if (shutterAlpha > 0.01) {
    const slide = 240 * openT;
    const halfW = boxW * 0.5;
    const leftX = boxX - slide;
    const rightX = boxCx + slide;

    g.data([leftX, boxY, halfW - 3, boxH], P.bg, shutterAlpha * 0.96);
    g.rect([leftX, boxY, halfW - 3, boxH], P.lightCyan, 2.6, shutterAlpha * 0.9, true, false, 8);
    g.data([rightX + 3, boxY, halfW - 3, boxH], P.bg, shutterAlpha * 0.96);
    g.rect([rightX + 3, boxY, halfW - 3, boxH], P.lightCyan, 2.6, shutterAlpha * 0.9, true, false, 8);

    g.line([boxCx - slide, boxY + 24, boxCx - slide, boxY + boxH - 24], P.gold, 2, shutterAlpha * 0.7);
    g.line([boxCx + slide, boxY + 24, boxCx + slide, boxY + boxH - 24], P.gold, 2, shutterAlpha * 0.7);

    const emblemA = intro * offAt(b, 1620, 48);
    if (emblemA > 0.01) {
      g.tex('f_\\theta', boxCx, boxY + boxH * 0.5 - 14, 68, 'formula', {
        color: P.gold,
        a: emblemA,
        glow: 14,
      });
      safeText(g, 'Black Box', boxCx, boxY + boxH * 0.5 + 62, 24, 'anchor', {
        color: P.gloss,
        a: emblemA * 0.88,
      });
    }
  }

  // ---------------- BOTTOM SPEC RING -> TRANSFORMER CORE LABEL ----------------
  const [specsOut, coreLblIn] = phaseSwap(onAt(b, 1660, 72));
  const specItems = [
    {lbl: 'Tokenization', f: 1140},
    {lbl: 'Embeddings', f: 1210},
    {lbl: 'Chain Rule', f: 1290},
    {lbl: 'Temperature', f: 1370},
    {lbl: 'Cross-Entropy', f: 1450},
  ];
  if (specsOut > 0.01) {
    for (let i = 0; i < specItems.length; i++) {
      const sa = onAt(b, specItems[i].f, 32) * specsOut;
      const sx = 320 + i * 320;
      if (sa > 0.01) {
        g.rect([sx - 118, 766, 236, 46], P.green, 1.8, sa * 0.85, false);
        safeText(g, specItems[i].lbl, sx, 789, 20, 'anchor', {color: P.white, a: sa});
      }
    }
  }
  if (coreLblIn > 0.01) {
    safeText(g, 'Transformer Core  ·  Section 17.3', 960, 788, 28, 'anchor', {
      color: P.gold,
      a: coreLblIn,
      weight: 700,
    });
  }
}

const scenes: Record<string, Draw> = {
  s21_autoregressive_feedback_loop: s21AutoregressiveFeedbackLoop,
  s22_prompt_conditioned_completion: s22PromptConditionedCompletion,
  s23_temperature_scaling_formula: s23TemperatureScalingFormula,
  s24_temperature_sharpness_question: s24TemperatureSharpnessQuestion,
  s25_temperature_worked_example: s25TemperatureWorkedExample,
  s26_topk_and_topp_nucleus: s26TopkAndToppNucleus,
  s27_mle_negative_log_likelihood: s27MleNegativeLogLikelihood,
  s28_product_to_crossentropy_sum: s28ProductToCrossentropySum,
  s29_pretraining_loss_plate: s29PretrainingLossPlate,
  s30_opening_the_black_box: s30OpeningTheBlackBox,
};

export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
