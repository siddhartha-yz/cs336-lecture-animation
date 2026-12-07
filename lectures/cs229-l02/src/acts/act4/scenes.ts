// Stanford CS229-L02 · Act 4 (Stochastic Gradient Descent, Contours & Convergence)
// Refined 3B1B Cinema v3 — 10 scenes (l02_31 .. l02_40), 100% VISUAL_CONSTITUTION_v3 compliant.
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
  bilingualAnchor,
  breatheCam,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  BGD_RACE_PATH,
  DECAY_SGD_SPIRAL,
  LOSS_CURVE_120,
  PORTLAND_47,
  SGD_ORBIT_PATH,
  SGD_RACE_PATH,
  STAR_HOUSES_12,
  STAR_OLS_FIT,
  contourEllipseUV,
  decayAlpha,
  portlandOptimalPrice,
  quadCost,
  samplePolyline,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared Cinema v3 Geometric Primitives for Act 4
// ---------------------------------------------------------------------------

/** Iconic glowing 5-point golden star beacon for global optimum theta*. */
function drawGoldStar(
  g: Stage,
  x: number,
  y: number,
  r: number,
  a = 1,
  glow = 16,
  main = false,
): void {
  if (a <= 0 || r <= 0.5) return;
  const pts: Point[] = [];
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI * 0.5 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.44;
    pts.push([x + Math.cos(ang) * rad, y + Math.sin(ang) * rad]);
  }
  g.poly(pts, {fill: P.gold, fill2: P.yellow, line: P.white, st: 1.2, a, fillAlpha: 0.94, glow, main});
}

/** Paint concentric rotated quadratic cost contours J(theta_0, theta_1) centered at (cx, cy). */
function drawContourField(
  g: Stage,
  cx: number,
  cy: number,
  scaleX: number,
  scaleY: number,
  levels: readonly number[],
  a: number,
  {main = true, innerGold = true, glow = 6}: {main?: boolean; innerGold?: boolean; glow?: number} = {},
): void {
  if (a <= 0) return;
  const n = levels.length;
  for (let i = 0; i < n; i++) {
    const lv = levels[i];
    const uv = contourEllipseUV(lv, 76);
    const pts: Point[] = uv.map(([u, v]) => [cx + u * scaleX, cy - v * scaleY]);
    const isInner = i === 0;
    const col = innerGold && isInner ? P.gold : i < Math.ceil(n * 0.4) ? P.cyan : P.blue;
    const alpha = a * (isInner ? 0.85 : mix(0.62, 0.28, i / Math.max(1, n - 1)));
    const st = isInner ? 2.4 : mix(2.0, 1.35, i / Math.max(1, n - 1));
    g.path(pts, col, st, alpha, main && i === n - 1, false, isInner ? glow : glow * 0.45);
  }
}

/** Crisp 2D dashed circle (ring) for lenses and oscillation envelopes. */
function drawDashedRing(
  g: Stage,
  x: number,
  y: number,
  r: number,
  color: string,
  {st = 2.0, a = 1, glow = 0, segs = 56, main = false}: {
    st?: number;
    a?: number;
    glow?: number;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0 || r <= 0.5) return;
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([x + Math.cos(th) * r, y + Math.sin(th) * r]);
  }
  g.path(pts, color, st, a, main, true, glow);
}

// ===========================================================================
// s01 · l02_31_hundred_million_bottleneck (1776f)
// 10^8 examples / 10-100 TB disk scan bottleneck for Batch Gradient Descent
// ===========================================================================
function hundredMillionBottleneck(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.8});
  const intro = b.intro(0.55);
  const tScale = on(b, 'scale', 66);
  const tTb = on(b, 'tb', 48);
  const tBgd = on(b, 'bgd', 42);
  const wBgd = on(b, 'bgd', 48);
  const tScan = ease((b.frame - 920) / 412); // long agonizing disk scan across 920..1332
  const tStep = on(b, 'sumEnd', 40);
  const tIters = on(b, 'iters', 54);
  const tRescan = on(b, 'rescan', 48);

  // Top floating unified BGD summation rule (writes cleanly at bgd@906..954, done before stableFrame 1060)
  if (tBgd > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\theta_j} := \\textcolor{${P.gold}}{\\theta_j} + \\alpha \\textcolor{${P.coral}}{\\sum_{i=1}^{10^8}} (\\textcolor{${P.green}}{y^{(i)}} - h_{\\theta}(\\textcolor{${P.cyan}}{x^{(i)}}))\\,\\textcolor{${P.cyan}}{x_j^{(i)}}`, 960, 118, 35, 'formula', {
      a: tBgd,
      write: wBgd,
      glow: 6,
    });
  } else {
    // Early calm context formula before bgd enters (clean phaseSwap with bgd)
    const earlyA = intro * (1 - onAt(b, 855, 36));
    if (earlyA > 0.005) {
      g.tex(`\\textcolor{${P.cyan}}{m = 47} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{m = 10^7 \\sim 10^8}`, 960, 118, 38, 'formula', {
        a: earlyA,
        write: 1,
        glow: 6,
      });
    }
  }

  // Left-Center Massive Disk-Scan Data Tape (expands smoothly from Portland sliver to full 10^8 track)
  const tapeX = 112;
  const tapeY = 278;
  const tapeH = 104;
  const tapeFullW = 1140;
  const tapeW = mix(118, tapeFullW, tScale);

  // Outer tape rail + luminous cyan->blue->purple data gradient
  g.gradRect([tapeX, tapeY, tapeW, tapeH], P.blue, P.purple, {
    dir: 'x',
    line: P.cyan,
    st: 2.0,
    a: intro * 0.42,
    glow: 6,
    main: true,
  });

  // Subtle internal data-block strata ticks along the disk tape (smoothly appear as tape expands)
  const strataN = 32;
  for (let i = 1; i < strataN; i++) {
    const sx = tapeX + (tapeW * i) / strataN;
    const sa = intro * mix(0.08, 0.28, tScale) * (i % 4 === 0 ? 1.5 : 0.7);
    g.line([sx, tapeY + 6, sx, tapeY + tapeH - 6], P.lightCyan, i % 4 === 0 ? 1.5 : 0.9, sa);
  }

  // Luminous swept trail behind the scanning read-head
  const headX = tapeX + tapeW * tScan;
  if (tScan > 0.005 && tBgd > 0.01) {
    g.gradRect([tapeX, tapeY, Math.max(4, headX - tapeX), tapeH], P.cyan, P.coral, {
      dir: 'x',
      line: P.coral,
      st: 1.8,
      a: tBgd * 0.56,
      glow: 10,
      main: false,
    });
    // Vertical glowing read-head laser beam
    g.line([headX, tapeY - 10, headX, tapeY + tapeH + 14], P.coral, 3.6, tBgd, false, false, false, 16);
    drawGlowDot(g, headX, tapeY + tapeH * 0.5, 7, P.coral, {a: tBgd, glow: 14});
  }

  // Scale labels above the disk tape (clean LaTeX powers + Arabic TB readout)
  const [aSmall, aBig] = crossfade(tScale);
  if (aSmall > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{m = 47}`, tapeX + tapeW * 0.5, tapeY - 36, 26, 'formula', {a: intro * aSmall});
  }
  if (aBig > 0.01) {
    g.tex(`\\textcolor{${P.gloss}}{i = 1}`, tapeX + 4, tapeY - 36, 23, 'formula', {a: aBig * 0.9, align: 'left'});
    g.tex(`\\textcolor{${P.lightCyan}}{5 \\times 10^7}`, tapeX + tapeFullW * 0.5, tapeY - 36, 24, 'formula', {a: aBig * 0.9});
    g.tex(`\\textcolor{${P.coral}}{m = 10^8}`, tapeX + tapeFullW - 6, tapeY - 40, 27, 'formula', {a: aBig, align: 'right', glow: 6});
  }

  // Disk footprint readout beneath right end of tape: 10 - 100 TB
  if (tTb > 0.005) {
    safeText(g, '10 – 100 TB', tapeX + tapeFullW - 14, tapeY + tapeH + 34, 28, 'number', {
      color: P.gold,
      a: tTb,
      align: 'right',
      weight: 700,
    });
    bilingualAnchor(g, 'Full Disk Scan', '全库磁盘扫描', tapeX + 185, tapeY + tapeH + 34, tTb, {
      size: 23,
      enColor: P.cyan,
      zhColor: P.gloss,
    });
  }

  // Flowing accumulator zoomRibbon connecting end of disk scan to right-hand parameter plane
  if (tBgd > 0.01) {
    const ribP = clamp(tScan * 1.15);
    g.bezier(
      [tapeX + tapeFullW + 10, tapeY + tapeH * 0.5],
      [1318, tapeY + tapeH * 0.5],
      [1336, 365],
      [1392, 365],
      P.coral,
      {st: 2.8, a: tBgd * mix(0.32, 0.92, ribP), t: ease(tBgd), arrow: true, glow: 8},
    );
  }

  // Right-Hand Parameter Contour Plane (showing agonizingly tiny 1-step nudge after 10^8 scan!)
  const pCx = 1605;
  const pCy = 468;
  drawContourField(g, pCx, pCy, 78, 72, [0.16, 0.52, 1.15, 2.05, 3.25], intro * 0.92, {main: true, glow: 5});
  drawGoldStar(g, pCx, pCy, 11, intro, 14);
  g.tex(`\\textcolor{${P.gold}}{\\theta^*}`, pCx + 18, pCy + 22, 24, 'formula', {a: intro * 0.92, align: 'left'});

  // Cyan parameter particle: stays frozen on outer contour during entire scan, nudges 1 tiny tick at sumEnd!
  const startPt: Point = [pCx - 148, pCy - 108];
  const nextPt: Point = [pCx - 124, pCy - 92]; // visibly tiny step toward center
  const curX = mix(startPt[0], nextPt[0], tStep);
  const curY = mix(startPt[1], nextPt[1], tStep);
  if (tStep > 0.01) {
    g.line([startPt[0], startPt[1], curX, curY], P.cyan, 3.2, tStep, true, false, false, 10);
  }
  drawGlowDot(g, startPt[0], startPt[1], 5.5, P.blue, {a: intro * 0.65, glow: 4});
  drawGlowDot(g, curX, curY, 8.5, P.cyan, {a: intro, glow: 14, main: true});
  if (tStep > 0.01) {
    const pulseR = mix(10, 32, tStep);
    drawRing(g, curX, curY, pulseR, P.gold, {st: 2.0, a: tStep * (1 - 0.55 * tStep), glow: 8});
    bilingualAnchor(g, '1 Tiny Step', '仅前进一步', pCx, 718, tStep, {
      size: 24,
      enColor: P.gold,
      zhColor: P.white,
    });
  } else {
    g.tex(`\\textcolor{${P.cyan}}{\\theta^{(0)}}`, startPt[0] - 12, startPt[1] - 24, 25, 'formula', {
      a: intro * 0.92,
      align: 'right',
    });
  }

  // Bottom-Left Stacked Iteration Passes (x 1,000 .. 10,000 full disk passes!)
  if (tIters > 0.005) {
    const passCount = 6;
    const baseY = 508;
    const stripH = 26;
    const gapY = 38;
    for (let k = 0; k < passCount; k++) {
      const ka = ease((tIters - k * 0.11) / 0.34);
      if (ka <= 0.005) continue;
      const sy = baseY + k * gapY;
      const indent = k * 14;
      const sw = tapeFullW - indent;
      const isLast = k === passCount - 1;
      g.gradRect([tapeX + indent, sy, sw, stripH], isLast ? P.coral : P.blue, isLast ? P.orange : P.purple, {
        dir: 'x',
        line: isLast ? P.coral : P.cyan,
        st: isLast ? 1.8 : 1.1,
        a: ka * (isLast ? 0.72 : mix(0.45, 0.24, k / passCount)),
        glow: isLast ? 10 : 0,
        main: k === passCount - 1,
      });
      const lbl = k < 4 ? `Pass ${k + 1}` : k === 4 ? '...' : 'Pass 10,000';
      safeText(g, lbl, tapeX + indent + sw - 16, sy + stripH * 0.5, 20, 'number', {
        color: isLast ? P.gold : P.gloss,
        a: ka,
        align: 'right',
        weight: isLast ? 700 : 400,
      });
    }
  }

  // Bottom summary arithmetic at rescan@1536
  if (tRescan > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{100\\text{ TB}} \\times \\textcolor{${P.coral}}{10{,}000\\text{ steps}} \\;\\Longrightarrow\\; \\textcolor{${P.coral}}{10^6\\text{ TB}}`, 682, 816, 33, 'formula', {
      a: tRescan,
      write: on(b, 'rescan', 44),
      glow: 10,
    });
  }
}

// ===========================================================================
// s02 · l02_32_sgd_single_example_loop (1647f)
// BGD vs SGD single-example loop + instant live parameter update on example 1
// ===========================================================================
function sgdSingleExampleLoop(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.6});
  const intro = b.intro(0.55);
  const tSgd = on(b, 'sgdIntro', 45);
  const tSwap = on(b, 'swap', 48);
  const tLoop = on(b, 'innerLoop', 42);
  const tSingle = on(b, 'singleEx', 42);
  const tUpdate = on(b, 'updateNow', 40);
  const tEq = on(b, 'eqWrite', 42);
  const wEq = on(b, 'eqWrite', 48);
  const tFirst = on(b, 'firstHouse', 48);

  // Subtle vertical divider rail between BGD (left) and SGD (right)
  g.line([920, 118, 920, 498], P.axis, 1.5, intro * 0.45);

  // ---- LEFT SIDE: Batch Gradient Descent (dims smoothly once SGD takes focus) ----
  const bgdA = intro * mix(1, 0.56, tLoop);
  bilingualAnchor(g, 'Batch GD', '批量梯度下降', 480, 110, bgdA, {
    size: 27,
    enColor: P.cyan,
    zhColor: P.gloss,
    weight: 700,
  });
  // Thin cyan top accent line (not a card box)
  g.line([112, 146, 855, 146], P.cyan, 2.2, bgdA * 0.72, false, true);

  g.text('Loop until convergence {', 120, 206, 26, 'sample', {
    color: P.gloss,
    a: bgdA,
    align: 'left',
    font: 'mono',
  });
  // Unified BGD update formula inside the loop
  g.tex(`\\textcolor{${P.gold}}{\\theta_j} := \\textcolor{${P.gold}}{\\theta_j} + \\alpha \\textcolor{${P.coral}}{\\sum_{i=1}^{m}} (\\textcolor{${P.green}}{y^{(i)}} - h_{\\theta}(\\textcolor{${P.cyan}}{x^{(i)}}))\\,\\textcolor{${P.cyan}}{x_j^{(i)}}`, 156, 304, 28, 'formula', {
    a: bgdA,
    align: 'left',
  });
  g.text('}', 120, 404, 26, 'sample', {
    color: P.gloss,
    a: bgdA,
    align: 'left',
    font: 'mono',
  });
  // Coral underline directly beneath the trapped O(m) summation symbol
  const sumPulse = intro * mix(0.88, 0.46, tLoop);
  g.line([308, 356, 356, 356], P.coral, 3.2, sumPulse, false, false, false, 10);
  safeText(g, '10⁸ 累加完才走 1 步', 332, 386, 21, 'gloss', {color: P.coral, a: sumPulse});

  // ---- Structural Swap Arrow from Left Sum to Right Outer For-Loop ----
  if (tSwap > 0.01) {
    g.bezier([348, 250], [560, 168], [840, 174], [978, 252], P.purple, {
      st: 3.0,
      a: tSwap * 0.88,
      t: tSwap,
      arrow: true,
      glow: 10,
      main: true,
    });
  }

  // ---- RIGHT SIDE: Stochastic Gradient Descent ----
  if (tSgd > 0.005) {
    bilingualAnchor(g, 'Stochastic GD', '随机梯度下降', 1410, 110, tSgd, {
      size: 27,
      enColor: P.purple,
      zhColor: P.white,
      weight: 700,
    });
    g.line([985, 146, 1825, 146], P.purple, 2.6, tSgd * 0.9, false, true, false, 8);

    // Subtle luminous highlight band behind `for i = 1 to m` when spoken (gradRect, low alpha)
    if (tLoop > 0.01) {
      g.gradRect([995, 224, 815, 50], P.purple, P.cyan, {
        dir: 'x',
        line: P.purple,
        st: 1.5,
        a: tLoop * 0.24,
        glow: 8,
        main: true,
      });
    }

    g.text('Loop {', 998, 194, 26, 'sample', {
      color: P.gloss,
      a: tSgd,
      align: 'left',
      font: 'mono',
    });
    g.text('  for i = 1 to m {', 998, 249, 28, 'sample', {
      color: P.purple,
      a: tSgd * mix(0.55, 1, tLoop),
      align: 'left',
      font: 'mono',
      weight: 700,
    });
    // Core single-example SGD update formula (writes cleanly at eqWrite@1188..1236, done before stableFrame 1480)
    const eqShow = Math.max(tSingle * 0.42, tEq);
    const eqWrite = tEq > 0.005 ? wEq : 1;
    // To guarantee ZERO half-written stall, only animate write once eqWrite starts; before that keep preview absent
    if (tEq > 0.005) {
      g.tex(`\\textcolor{${P.gold}}{\\theta_j} := \\textcolor{${P.gold}}{\\theta_j} + \\textcolor{${P.purple}}{\\alpha} (\\textcolor{${P.green}}{y^{(i)}} - h_{\\theta}(\\textcolor{${P.cyan}}{x^{(i)}}))\\,\\textcolor{${P.cyan}}{x_j^{(i)}}`, 1042, 336, 30, 'formula', {
        a: tEq,
        align: 'left',
        write: eqWrite,
        glow: 8,
      });
    } else if (tSingle > 0.01) {
      // Gentle single-example highlight tag before full formula writes (zero overlap via phaseSwap!)
      const preA = tSingle * (1 - onAt(b, 1140, 32));
      if (preA > 0.005) {
        g.tex(`\\textcolor{${P.gold}}{\\theta_j} \\;\\longleftarrow\\; \\text{update using } (\\textcolor{${P.cyan}}{x^{(i)}},\\, \\textcolor{${P.green}}{y^{(i)}})`, 1042, 336, 28, 'formula', {
          a: preA * eqShow * 2.0,
          align: 'left',
        });
      }
    }
    g.text('  }', 998, 412, 26, 'sample', {
      color: P.purple,
      a: tSgd * mix(0.55, 1, tLoop),
      align: 'left',
      font: 'mono',
    });
    g.text('}', 998, 456, 26, 'sample', {
      color: P.gloss,
      a: tSgd,
      align: 'left',
      font: 'mono',
    });
  }

  // ---- BOTTOM LIVE STAGE: Streaming Examples x^(1)..x^(10) -> Instant Parameter Hop! ----
  const rowY = 678;
  const nodeX0 = 148;
  const nodeDx = 104;
  const nodeN = 10;

  // Continuous floating-point scanner progress along the 10 sample nodes
  const scanProg = clamp((b.frame - 780) / 800);
  const scanFloat = scanProg * (nodeN - 1);
  const scanX = nodeX0 + scanFloat * nodeDx;

  // Connecting stream rail
  g.line([nodeX0, rowY, nodeX0 + (nodeN - 1) * nodeDx, rowY], P.axis, 2.0, intro * 0.55, false, true);

  for (let i = 0; i < nodeN; i++) {
    const nx = nodeX0 + i * nodeDx;
    const dist = Math.abs(scanFloat - i);
    const active = tLoop * clamp(1 - dist / 0.85);
    const passed = tLoop * clamp((scanFloat - i + 0.4) / 0.6);
    const r = mix(15, 22, active);
    // Smooth dual-layer color crossfade (cyan idle -> purple/gold active)
    drawGlowDot(g, nx, rowY, r, P.cyan, {a: intro * (1 - active) * mix(0.42, 0.85, passed), glow: 6});
    drawGlowDot(g, nx, rowY, r, P.purple, {a: active, glow: 16});
    drawRing(g, nx, rowY, r + 6, P.gold, {st: 2.2, a: active * 0.9, glow: 10});
    if (i < 4 || i === nodeN - 1) {
      const idxTex = i === nodeN - 1 ? `x^{(m)}` : `x^{(${i + 1})}`;
      g.tex(idxTex, nx, rowY + 48, 22, 'formula', {
        color: i === 0 && tFirst > 0.1 ? P.gold : P.lightCyan,
        a: intro * mix(0.65, 1, active),
      });
    }
  }

  // Highlight impulse from current active sample node into right-hand instant-stepping contour!
  const miniCx = 1580;
  const miniCy = 682;
  drawContourField(g, miniCx, miniCy, 56, 48, [0.18, 0.58, 1.25, 2.2], intro * 0.88, {main: true, glow: 4});
  drawGoldStar(g, miniCx, miniCy, 9, intro, 12);

  // Smooth impulse bezier from scanner to parameter space
  if (tUpdate > 0.01) {
    g.bezier([scanX, rowY - 26], [scanX + 120, 560], [1310, 575], [miniCx - 125, miniCy - 42], P.purple, {
      st: 2.4,
      a: tUpdate * 0.78,
      t: tUpdate,
      arrow: true,
      glow: 8,
    });
  }

  // Live SGD steps inside mini-contour driven continuously by scanProg!
  const miniPath: Point[] = [
    [miniCx - 130, miniCy - 72],
    [miniCx - 98, miniCy - 52],
    [miniCx - 106, miniCy - 24],
    [miniCx - 72, miniCy - 30],
    [miniCx - 54, miniCy - 6],
    [miniCx - 38, miniCy - 18],
    [miniCx - 20, miniCy + 4],
    [miniCx - 8, miniCy - 10],
    [miniCx + 6, miniCy + 3],
  ];
  const sampled = samplePolyline(miniPath, ease(clamp((b.frame - 960) / 620)));
  if (sampled.points.length >= 2) {
    g.path(sampled.points, P.purple, 3.0, tUpdate, true, false, 10);
  }
  drawGlowDot(g, sampled.head[0], sampled.head[1], 7.5, P.gold, {a: intro, glow: 14});
  // Frozen cyan BGD dot waiting at start
  drawGlowDot(g, miniPath[0][0], miniPath[0][1], 6, P.cyan, {a: intro * 0.72, glow: 6});

  bilingualAnchor(g, 'Per-Example Step', '单样本即时迈步', miniCx, 828, Math.max(tUpdate, tFirst), {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Data Stream', '顺序读取单条样本', 610, 828, intro * 0.9, {
    size: 22,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s03 · l02_33_bgd_vs_sgd_contour_race (1616f) — SHOWCASE PNG #1
// Grand elliptical contour race: smooth orthogonal BGD vs rapid jagged SGD
// ===========================================================================
function bgdVsSgdContourRace(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.8});
  const intro = b.intro(0.55);
  const tRace = on(b, 'race', 45);
  const tBgd = on(b, 'bgd', 42);
  const tOrtho = on(b, 'bgdOrtho', 42);
  const tSgd = on(b, 'sgd', 42);
  const tOff = on(b, 'offCourse', 36);
  const tPass = on(b, 'passOne', 42);

  // Grand centered elliptical contour stage
  const cx = 1040;
  const cy = 396;
  const sx = 204;
  const sy = 140;
  const toScreen = ([u, v]: Point): Point => [cx + u * sx, cy - v * sy];

  // Subtle coordinate axes through theta*
  g.line([230, cy, 1805, cy], P.axis, 1.3, intro * 0.32, true);
  g.line([cx, 704, cx, 92], P.axis, 1.3, intro * 0.32, true);
  g.tex(`\\textcolor{${P.gold}}{\\theta_0}`, 1822, cy, 26, 'formula', {a: intro * 0.8, align: 'left'});
  g.tex(`\\textcolor{${P.gold}}{\\theta_1}`, cx + 18, 98, 26, 'formula', {a: intro * 0.8, align: 'left'});

  // 10 lush concentric elliptical contours
  drawContourField(
    g,
    cx,
    cy,
    sx,
    sy,
    [0.04, 0.14, 0.30, 0.52, 0.80, 1.15, 1.56, 2.04, 2.58, 3.16],
    intro * mix(0.72, 0.96, tRace),
    {main: true, glow: 7},
  );
  drawGoldStar(g, cx, cy, 13, intro, 18, true);
  g.tex(`\\textcolor{${P.gold}}{\\theta^*}`, cx + 44, cy + 52, 28, 'formula', {a: intro, align: 'left', glow: 6});

  // Shared starting marker theta^(0)
  const bgdScreen = BGD_RACE_PATH.map(toScreen);
  const sgdScreen = SGD_RACE_PATH.map(toScreen);
  const p0 = bgdScreen[0];
  drawRing(g, p0[0], p0[1], 13, P.white, {st: 2.2, a: intro * 0.85, glow: 6});
  g.tex(`\\textcolor{${P.white}}{\\theta^{(0)}}`, p0[0] - 20, p0[1] - 26, 27, 'formula', {a: intro, align: 'right'});

  // Continuous BGD progress: advances cleanly through 3 crisp orthogonal steps while SGD races ahead
  const bgdT = ease((b.frame - 415) / 420) * 0.22 + ease((b.frame - 1180) / 420) * 0.08;
  const bgdSample = samplePolyline(bgdScreen, clamp(bgdT));

  // Faint full BGD orthogonal trajectory guide + vivid active cyan path
  if (tBgd > 0.01) {
    g.path(bgdScreen, P.cyan, 1.6, tBgd * 0.24, false, true);
    if (bgdSample.points.length >= 2) {
      g.path(bgdSample.points, P.cyan, 4.0, tBgd, true, false, 14);
    }
    // Crisp step-vertex beads on BGD path
    for (let k = 1; k < Math.min(bgdSample.points.length, bgdScreen.length); k++) {
      drawGlowDot(g, bgdScreen[k][0], bgdScreen[k][1], 4.8, P.lightCyan, {a: tBgd * 0.9, glow: 6});
    }
    drawGlowDot(g, bgdSample.head[0], bgdSample.head[1], 9.5, P.cyan, {a: tBgd, glow: 16});

    // Subtle 90-degree orthogonality tick placed cleanly on upper side away from purple SGD path
    if (tOrtho > 0.01 && bgdScreen.length > 2) {
      const aPt = bgdScreen[1];
      const bPt = bgdScreen[2];
      const dx = bPt[0] - aPt[0];
      const dy = bPt[1] - aPt[1];
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const nx = uy; // upper-right normal (away from SGD)
      const ny = -ux;
      const sz = 16;
      const mx = mix(aPt[0], bPt[0], 0.42);
      const my = mix(aPt[1], bPt[1], 0.42);
      g.path(
        [
          [mx + ux * sz, my + uy * sz],
          [mx + (ux + nx) * sz, my + (uy + ny) * sz],
          [mx + nx * sz, my + ny * sz],
        ],
        P.lightCyan,
        2.2,
        tOrtho * 0.88,
        false,
        false,
        6,
      );
      g.tex(`\\textcolor{${P.cyan}}{90^\\circ}`, mx + nx * 38, my + ny * 38, 24, 'formula', {
        a: tOrtho * 0.92,
      });
    }
  }

  // Continuous SGD rapid jagged path starting at sgd@834 -> blasting straight into the inner golden ring!
  const sgdT = ease((b.frame - 845) / 680);
  const sgdSample = samplePolyline(sgdScreen, clamp(sgdT));
  if (tSgd > 0.01 && sgdSample.points.length >= 2) {
    g.path(sgdSample.points, P.purple, 3.0, tSgd * 0.95, true, false, 10);
    drawGlowDot(g, sgdSample.head[0], sgdSample.head[1], 9.5, P.purple, {a: tSgd, glow: 18, core: P.gold});

    // Brief gentle coral halo on the slight off-course zig-zag detour when narrator mentions it
    const detourA = tOff * (1 - onAt(b, 1260, 48));
    if (detourA > 0.01 && sgdScreen.length > 18) {
      const dp = sgdScreen[18];
      drawRing(g, dp[0], dp[1], 24, P.coral, {st: 2.2, a: detourA * 0.85, glow: 8});
      safeText(g, '偶发偏航', dp[0] + 34, dp[1] - 24, 21, 'gloss', {
        color: P.coral,
        a: detourA,
        align: 'left',
      });
    }
  }

  // Clean borderless floating legend callouts in open negative space (top-left & top-right)
  bilingualAnchor(g, 'Contour Race', '等高线竞速', 1620, 102, intro * 0.92, {
    size: 25,
    enColor: P.gold,
    zhColor: P.gloss,
  });
  if (tBgd > 0.01) {
    g.line([112, 134, 162, 134], P.cyan, 4.0, tBgd, false, false, false, 10);
    safeText(g, 'Batch GD · 笔直正交', 178, 134, 23, 'anchor', {
      color: P.cyan,
      a: tBgd,
      align: 'left',
    });
  }
  if (tSgd > 0.01) {
    g.line([112, 180, 162, 180], P.purple, 3.4, tSgd, false, false, false, 10);
    safeText(g, 'SGD · 锯齿快进', 178, 180, 23, 'anchor', {
      color: P.purple,
      a: tSgd,
      align: 'left',
    });
  }

  // Bottom Synced Data-Read Comparison Bars (y: 748..846 — well above y=890!)
  const barX = 330;
  const barW = 1140;
  const bgdBarY = 752;
  const sgdBarY = 804;
  const barH = 30;

  // BGD scan meter: fills slowly toward 1 full pass (1 x m)
  const bgdBarFill = clamp(mix(0.18, 0.94, ease((b.frame - 415) / 1060)));
  g.rect([barX, bgdBarY, barW, barH], P.axis, 1.4, intro * 0.65);
  g.gradRect([barX, bgdBarY, Math.max(12, barW * bgdBarFill), barH], P.blue, P.cyan, {
    dir: 'x',
    line: P.cyan,
    st: 1.5,
    a: intro * 0.82,
    glow: 6,
    main: true,
  });
  safeText(g, 'BGD 扫盘', barX - 18, bgdBarY + barH * 0.5, 22, 'anchor', {
    color: P.cyan,
    a: intro,
    align: 'right',
  });
  safeText(g, tPass > 0.3 ? '每扫全库 m 条才迈 1 步' : '每步需扫全量 m 条', barX + barW + 22, bgdBarY + barH * 0.5, 21, 'number', {
    color: P.lightCyan,
    a: intro * 0.95,
    align: 'left',
  });

  // SGD step progress bar: races forward with vivid purple->gold energy
  const sgdBarFill = clamp(sgdT);
  g.rect([barX, sgdBarY, barW, barH], P.axis, 1.4, intro * 0.65);
  if (sgdBarFill > 0.005) {
    g.gradRect([barX, sgdBarY, Math.max(12, barW * sgdBarFill), barH], P.purple, P.gold, {
      dir: 'x',
      line: P.purple,
      st: 1.5,
      a: tSgd * 0.9,
      glow: 10,
      main: true,
    });
  }
  safeText(g, 'SGD 步进', barX - 18, sgdBarY + barH * 0.5, 22, 'anchor', {
    color: P.purple,
    a: intro * mix(0.45, 1, tSgd),
    align: 'right',
  });
  const sgdSteps = Math.round(sgdBarFill * 10000);
  safeText(g, sgdBarFill > 0.02 ? `${sgdSteps.toLocaleString('en-US')} 步 · 已逼近谷底` : '等待启动', barX + barW + 22, sgdBarY + barH * 0.5, 21, 'number', {
    color: P.gold,
    a: intro * mix(0.4, 1, tSgd),
    align: 'left',
  });
}

// ===========================================================================
// s04 · l02_34_sgd_oscillation_question (1505f + 180f hold) — SHOWCASE PNG #2
// Question #2: Why does SGD keep oscillating even after hitting exact theta*?
// CRITICAL: Keep y > 760 spotless so (960, 831) #FFD43B ring shines cleanly!
// ===========================================================================
function sgdOscillationQuestion(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0028, ampY: 1.4, pivot: [960, 410]});
  const intro = b.intro(0.55);
  const tBgd = on(b, 'bgd', 42);
  const tStop = on(b, 'bgdStop', 44);
  const tSgd = on(b, 'sgd', 42);
  const tOsc = on(b, 'oscillate', 48);
  const tWhy = on(b, 'whyPulled', 44);

  // ---- LEFT PANEL: BGD Exact Stop at theta* (cx = 475, cy = 415) ----
  const lCx = 475;
  const lCy = 415;
  drawContourField(g, lCx, lCy, 108, 92, [0.10, 0.32, 0.72, 1.32, 2.15], intro * 0.88, {main: true, glow: 5});
  drawGoldStar(g, lCx, lCy, 12, intro, 16, true);
  g.tex(`\\textcolor{${P.gold}}{\\theta^*}`, lCx + 20, lCy + 24, 26, 'formula', {a: intro, align: 'left'});

  // Smooth cyan BGD trajectory gliding straight into (lCx, lCy) and stopping completely dead still
  const bgdPts: Point[] = [
    [lCx - 245, lCy - 140],
    [lCx - 148, lCy - 86],
    [lCx - 76, lCy - 45],
    [lCx - 30, lCy - 17],
    [lCx - 9, lCy - 5],
    [lCx, lCy],
  ];
  const bgdProg = ease((b.frame - 295) / 180);
  const bgdSamp = samplePolyline(bgdPts, bgdProg);
  if (bgdSamp.points.length >= 2) {
    g.path(bgdSamp.points, P.cyan, 3.6, tBgd, true, false, 12);
  }
  drawGlowDot(g, bgdSamp.head[0], bgdSamp.head[1], 8.5, P.cyan, {a: intro, glow: 14});

  // Calm confirmation halo + zero-gradient equation once stopped at theta*
  if (tStop > 0.01) {
    drawRing(g, lCx, lCy, mix(14, 34, tStop), P.green, {st: 2.2, a: tStop * 0.82, glow: 10});
    g.tex(`\\textcolor{${P.cyan}}{\\nabla J(\\theta^*)} = \\textcolor{${P.green}}{\\vec{0}}`, lCx, 650, 30, 'formula', {
      a: tStop,
      write: on(b, 'bgdStop', 46),
      glow: 6,
    });
  }
  bilingualAnchor(g, 'BGD Stops', '精确停驻', lCx, 108, intro, {
    size: 26,
    enColor: P.cyan,
    zhColor: P.gloss,
    weight: 700,
  });

  // Optical magnification rays linking left valley core to right circular lens
  const rCx = 1410;
  const rCy = 415;
  const lensR = 238;
  g.line([lCx + 42, lCy - 36, rCx - lensR + 22, rCy - lensR + 36], P.axis, 1.4, intro * 0.34, false, false, true);
  g.line([lCx + 42, lCy + 36, rCx - lensR + 22, rCy + lensR - 36], P.axis, 1.4, intro * 0.34, false, false, true);

  // ---- RIGHT PANEL: Magnified Circular Lens showing SGD Endless Orbit around theta* ----
  // Double luminous optical lens ring (pure circle, zero box/card!)
  drawRing(g, rCx, rCy, lensR, P.purple, {st: 3.0, a: intro * mix(0.62, 0.96, tSgd), glow: 12, segs: 72, main: true});
  drawRing(g, rCx, rCy, lensR + 8, P.gold, {st: 1.2, a: intro * 0.38, glow: 4, segs: 72});

  // Zoomed inner contours strictly inside the circular lens (r = 238)
  drawContourField(g, rCx, rCy, 148, 128, [0.04, 0.14, 0.30, 0.48], intro * 0.82, {main: false, glow: 5});
  drawGoldStar(g, rCx, rCy, 14, intro, 20, true);
  g.tex(`\\textcolor{${P.gold}}{\\theta^*}`, rCx + 24, rCy + 48, 27, 'formula', {a: intro, align: 'left', glow: 6});

  // Continuous purple SGD trajectory passing RIGHT through theta* yet oscillating endlessly!
  const orbitPts: Point[] = SGD_ORBIT_PATH.map(([u, v]) => [rCx + u * 200, rCy - v * 200]);
  // Finishes smoothly right on exact theta* (last point of SGD_ORBIT_PATH) right as question lands!
  const orbitProg = ease((b.frame - 540) / 890);
  const orbSamp = samplePolyline(orbitPts, orbitProg);
  if (tSgd > 0.01 && orbSamp.points.length >= 2) {
    g.path(orbSamp.points, P.purple, 3.2, tSgd * 0.95, true, false, 12);
    drawGlowDot(g, orbSamp.head[0], orbSamp.head[1], 9.0, P.purple, {a: tSgd, glow: 16, core: P.white});
  }

  // At whyPulled@1260: highlight the exact hit on theta* + questioning dashed kick vector strictly inside lens!
  if (tWhy > 0.01) {
    const kickEndX = rCx + 82 * tWhy;
    const kickEndY = rCy - 70 * tWhy;
    drawRing(g, rCx, rCy, mix(18, 42, tWhy), P.gold, {st: 2.6, a: tWhy * 0.9, glow: 12});
    g.line([rCx + 12, rCy - 10, kickEndX, kickEndY], P.coral, 3.6, tWhy, true, false, true, 14);
    g.tex(`\\textcolor{${P.coral}}{g^{(i)}(\\theta^*)}\\;=\\;\\textcolor{${P.gold}}{?}`, rCx + 76, rCy - 122, 26, 'formula', {
      a: tWhy,
      align: 'center',
      glow: 8,
    });
  }

  bilingualAnchor(g, 'SGD Oscillates', '永续振荡', rCx, 108, intro * mix(0.65, 1, tSgd), {
    size: 26,
    enColor: P.purple,
    zhColor: P.white,
    weight: 700,
  });

  // Subtle centered floating question line at y = 730 (leaving y = 765..885 completely spotless for (960, 831) ring!)
  if (tOsc > 0.01) {
    safeText(g, '踩中全局极小点后，为何下一步仍会被拉偏？', 960, 730, 30, 'question', {
      color: P.gold,
      a: Math.max(tOsc * 0.45, tWhy),
      weight: 700,
    });
  }
}

// ===========================================================================
// s05 · l02_35_individual_gradients_nonzero_reveal (2052f) — SHOWCASE PNG #3
// Luminous non-zero per-example gradient vector star at theta* + closed sum=0 polygon
// ===========================================================================
function individualGradientsNonzeroReveal(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0032, ampY: 1.6});
  const intro = b.intro(0.55);
  const tBloom = on(b, 'starBloom', 60);
  const tSum = on(b, 'sumZero', 44);
  const tPolyIn = on(b, 'polyClose', 68);
  const tPolyOut = on(b, 'notCollinear', 64);
  // Smooth morph factor: 0 = radial vector star at theta*, 1 = tip-to-tail closed zero-sum polygon!
  // Peaks cleanly during 656..936, then glides smoothly back to radiant vector star by 1000 (for stableFrames 980 & 1780!)
  const polyMorph = clamp(tPolyIn * (1 - tPolyOut));
  const tScatter = on(b, 'notCollinear', 48);
  const tResid = on(b, 'residNonzero', 44);
  const tOne = on(b, 'oneHouse', 40);
  const tRight = on(b, 'tugRight', 38);
  const tLeft = on(b, 'tugLeft', 38);

  // ---- TOP FLOATING UNIFIED LATEX IDENTITY (Strict phaseSwap: ZERO overlap!) ----
  const [aEq1, aEq2] = phaseSwap(on(b, 'gradNonzero', 54));
  if (tSum > 0.005 && aEq1 > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\sum_{i=1}^{m}} \\textcolor{${P.coral}}{g^{(i)}(\\theta^*)} = \\textcolor{${P.gold}}{\\vec{0}}`, 960, 96, 36, 'formula', {
      a: tSum * aEq1,
      write: on(b, 'sumZero', 48),
      glow: 8,
    });
  }
  if (aEq2 > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\sum_{i=1}^{m}} \\textcolor{${P.coral}}{g^{(i)}(\\theta^*)} = \\textcolor{${P.gold}}{\\vec{0}}, \\qquad \\textcolor{${P.coral}}{g^{(i)}(\\theta^*)} \\neq \\textcolor{${P.gloss}}{\\vec{0}}`, 960, 96, 36, 'formula', {
      a: aEq2,
      write: onAt(b, 1452, 48),
      glow: 10,
    });
  }

  // ---- LEFT LINKED PORTLAND SCATTER INSET (x: 112..665, y: 205..725) ----
  const scAx = createAxes2D({
    x0: 132,
    y0: 718,
    x1: 650,
    y1: 205,
    xRange: [800, 3350],
    yRange: [130, 610],
  });
  const scA = intro * mix(0.55, 1, tScatter);
  drawAxes2D(g, scAx, {
    a: scA,
    xTicks: [1000, 2000, 3000],
    yTicks: [200, 400, 600],
    xFmt: v => String(v),
    yFmt: v => `$${v}k`,
    gridAlpha: 0.12,
    main: true,
  });
  safeText(g, '面积 ft²', 390, 774, 20, 'gloss', {color: P.gloss, a: scA * 0.9});
  g.tex(`\\textcolor{${P.gold}}{h_{\\theta^*}(x)}`, scAx.px(2660), scAx.py(STAR_OLS_FIT.eval(2660)) - 44, 24, 'formula', {
    a: scA,
    glow: 6,
  });

  // Optimal OLS line on the 12 houses
  g.line(
    [scAx.px(880), scAx.py(STAR_OLS_FIT.eval(880)), scAx.px(3260), scAx.py(STAR_OLS_FIT.eval(3260))],
    P.gold,
    3.0,
    scA,
    false,
    true,
    false,
    10,
  );

  // Pick two contrasting houses for the dramatic upper-right vs lower-left tug demo (tugRight@1728, tugLeft@1800)
  // Find index with largest (+gx, -gy screen = upper-right) and largest (-gx, +gy screen = lower-left)
  let idxUR = 0;
  let idxLL = 0;
  let bestUR = -Infinity;
  let bestLL = -Infinity;
  STAR_HOUSES_12.forEach((h, i) => {
    const scoreUR = h.gx + h.gy; // in math coords (+x right, +y up)
    const scoreLL = -h.gx - h.gy;
    if (scoreUR > bestUR) {
      bestUR = scoreUR;
      idxUR = i;
    }
    if (scoreLL > bestLL) {
      bestLL = scoreLL;
      idxLL = i;
    }
  });

  const urActive = tRight * (1 - 0.72 * tLeft);
  const llActive = tLeft;

  // Paint the 12 houses + their non-zero vertical residual stems!
  STAR_HOUSES_12.forEach((h, i) => {
    const px = scAx.px(h.area);
    const py = scAx.py(h.price);
    const predY = scAx.py(h.pred);
    const isPos = h.resid >= 0;
    const col = isPos ? P.coral : P.purple;
    const highlight = i === idxUR ? urActive : i === idxLL ? llActive : 0;
    const resProg = Math.max(tScatter * 0.45, tResid);

    if (resProg > 0.01) {
      const tipY = mix(predY, py, resProg);
      g.line([px, predY, px, tipY], col, mix(2.2, 4.2, highlight), scA * mix(0.75, 1, highlight), false, false, false, mix(4, 14, highlight));
    }
    drawGlowDot(g, px, py, mix(5.8, 9.0, highlight), highlight > 0.1 ? P.gold : P.cyan, {
      a: scA,
      glow: mix(8, 18, highlight),
    });
  });

  // ---- RIGHT HERO STAGE: Luminous Gradient Vector Star at theta* (cx = 1280, cy = 456) ----
  const starCx = 1280;
  const starCy = 456;
  const vecScale = 104;

  // Faint elliptical inner contours framing the vector star
  drawContourField(g, starCx, starCy, 185, 148, [0.16, 0.50, 1.05, 1.80], intro * 0.65, {main: true, glow: 5});

  // Precompute exact tip-to-tail closed polygon offsets (centered nicely around starCx, starCy)
  const polyStarts: Point[] = [];
  let accX = 0;
  let accY = 0;
  for (const h of STAR_HOUSES_12) {
    polyStarts.push([accX, accY]);
    accX += h.gx * vecScale;
    accY -= h.gy * vecScale; // screen Y down
  }
  // Center the closed polygon nicely around (starCx, starCy)
  const meanPx = polyStarts.reduce((s, p) => s + p[0], 0) / polyStarts.length;
  const meanPy = polyStarts.reduce((s, p) => s + p[1], 0) / polyStarts.length;

  // Faint golden ghost outline of the closed zero-sum polygon during polygon phase
  if (polyMorph > 0.05) {
    const ghostPts: Point[] = polyStarts.map(([px, py]) => [starCx + px - meanPx, starCy + py - meanPy]);
    ghostPts.push(ghostPts[0]);
    g.poly(ghostPts, {fill: P.gold, line: P.gold, st: 1.4, a: polyMorph * 0.14, fillAlpha: 1, main: false});
  }

  // Paint all 12 luminous individual gradient vectors g^(i)(theta*)!
  STAR_HOUSES_12.forEach((h, i) => {
    const delay = (i / STAR_HOUSES_12.length) * 0.42;
    const grow = ease((tBloom - delay) / 0.58);
    if (grow <= 0.005) return;

    const dx = h.gx * vecScale * grow;
    const dy = -h.gy * vecScale * grow;
    const ox = mix(starCx, starCx + polyStarts[i][0] - meanPx, polyMorph);
    const oy = mix(starCy, starCy + polyStarts[i][1] - meanPy, polyMorph);

    const isPos = h.resid >= 0;
    const baseCol = isPos ? P.coral : P.purple;
    const highlight = i === idxUR ? urActive : i === idxLL ? llActive : 0;
    const dim = tOne > 0.01 ? mix(1, 0.62, tOne * (1 - highlight)) : 1;
    const st = mix(2.8, 5.0, highlight);
    const gl = mix(10, 20, highlight);

    // Smooth color crossfade from baseCol to gold when individually tugged
    g.line([ox, oy, ox + dx, oy + dy], baseCol, st, intro * dim * (1 - highlight * 0.55), true, i === 0, false, gl);
    if (highlight > 0.01) {
      g.line([ox, oy, ox + dx, oy + dy], P.gold, st + 0.6, intro * highlight * 0.85, true, false, false, 20);
    }

    // Label 2 representative outer tips cleanly when in radial star mode (zero overlap)
    if (polyMorph < 0.25 && (i === idxUR || i === idxLL)) {
      const tipX = ox + dx;
      const tipY = oy + dy;
      const len = Math.hypot(dx, dy) || 1;
      const lx = tipX + (dx / len) * 28;
      const ly = tipY + (dy / len) * 24;
      const labelA = intro * (1 - polyMorph * 4) * mix(0.76, 1, highlight);
      g.tex(i === idxUR ? `\\textcolor{${P.coral}}{g^{(a)}(\\theta^*)}` : `\\textcolor{${P.purple}}{g^{(b)}(\\theta^*)}`, lx, ly, 24, 'formula', {
        a: labelA,
        align: dx >= 0 ? 'left' : 'right',
        glow: highlight > 0.1 ? 8 : 0,
      });
    }
  });

  // Central golden optimum star theta* (fades smoothly back to center when polygon opens)
  const originX = mix(starCx, starCx + polyStarts[0][0] - meanPx, polyMorph);
  const originY = mix(starCy, starCy + polyStarts[0][1] - meanPy, polyMorph);
  drawGoldStar(g, originX, originY, 15, intro, 22, true);
  if (polyMorph > 0.45) {
    const closePulse = ease((polyMorph - 0.45) / 0.55);
    drawRing(g, originX, originY, mix(18, 40, closePulse), P.gold, {st: 2.6, a: closePulse * 0.9, glow: 14});
    bilingualAnchor(g, 'Closed Loop = 0', '首尾相接 · 合力为零', starCx, 790, closePulse, {
      size: 24,
      enColor: P.gold,
      zhColor: P.white,
    });
  } else {
    g.tex(`\\textcolor{${P.gold}}{\\theta^*}`, starCx + 24, starCy + 28, 27, 'formula', {
      a: intro * (1 - polyMorph * 2),
      align: 'left',
      glow: 6,
    });
  }

  // Live SGD wandering particle getting tugged upper-right then lower-left during 1728..2052!
  if (tRight > 0.01) {
    const hUR = STAR_HOUSES_12[idxUR];
    const hLL = STAR_HOUSES_12[idxLL];
    const pStart: Point = [starCx, starCy];
    const pMid: Point = [starCx + hUR.gx * vecScale * 0.55, starCy - hUR.gy * vecScale * 0.55];
    const pEnd: Point = [pMid[0] + hLL.gx * vecScale * 0.62, pMid[1] - hLL.gy * vecScale * 0.62];
    const p3: Point = [pEnd[0] + 44, pEnd[1] - 28];
    const p4: Point = [p3[0] - 58, p3[1] - 18];
    const tugPath: Point[] = [pStart, pMid, pEnd, p3, p4];
    const tugProg = clamp((b.frame - 1728) / 290);
    const tugSamp = samplePolyline(tugPath, ease(tugProg));
    if (tugSamp.points.length >= 2) {
      g.path(tugSamp.points, P.gold, 3.6, tRight, false, false, 14);
    }
    drawGlowDot(g, tugSamp.head[0], tugSamp.head[1], 8.5, P.white, {a: tRight, glow: 16, core: P.gold});

    // Subtle luminous bridge curve linking active scatter house -> active gradient vector
    const activeH = tLeft > 0.4 ? hLL : hUR;
    const sxH = scAx.px(activeH.area);
    const syH = scAx.py(activeH.price);
    g.bezier([sxH + 14, syH], [780, syH - 45], [960, starCy - 20], [starCx - 28, starCy], P.gold, {
      st: 2.0,
      a: tRight * 0.55,
      t: tRight,
      dashed: true,
      arrow: true,
      glow: 6,
    });
  }

  // Bottom clean bilingual anchors (mutually exclusive with Closed Loop = 0!)
  bilingualAnchor(g, 'Non-Zero Residuals', '单样本残差非零', 390, 828, scA, {
    size: 22,
    enColor: P.coral,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Per-Sample Tug', '单力非零 · 轮番拉扯', starCx, 828, intro * clamp(1 - polyMorph * 3.5), {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s06 · l02_36_near_minimum_good_enough (1437f) — cinema3d.ts 3D STAGE!
// Left: 3D flat-valley convex loss bowl + glowing green low-cost floor disc
// Right: Portland scatter with true optimal line (gold) vs SGD approximate line (purple)
// ===========================================================================
function nearMinimumGoodEnough(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.5});
  const intro = b.intro(0.55);
  const tBowl = on(b, 'flatBowl', 50);
  const tNeigh = on(b, 'neighbor', 48);
  const tFit = on(b, 'fitCompare', 45);
  const wFit = on(b, 'fitCompare', 48);
  const tGood = on(b, 'approxGood', 45);

  // Top-right unified approximation equation (writes cleanly at fitCompare@810..858, done before stableFrame 1280)
  if (tFit > 0.005) {
    g.tex(`\\textcolor{${P.purple}}{h_{\\hat{\\theta}}(x)} \\;\\approx\\; \\textcolor{${P.gold}}{h_{\\theta^*}(x)} \\qquad (\\textcolor{${P.green}}{\\Delta J \\approx 0})`, 1410, 102, 33, 'formula', {
      a: tFit,
      write: wFit,
      glow: 8,
    });
  }

  // ---- LEFT STAGE: cinema3d.ts Rotating 3D Convex Quadratic Loss Bowl Floor ----
  const yaw = -0.68 + 0.22 * Math.sin((b.frame / 60) * 0.28);
  const cam = makeCam3D({
    yaw,
    pitch: 0.44,
    dist: 5.2,
    cx: 492,
    cy: 488,
    scale: 840,
    target: [0, 0, 0.34],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    z: 0,
    stepX: 0.58,
    stepY: 0.58,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.24,
    borderAlpha: intro * 0.52,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    zRange: [0, 1.55],
    origin: [-1.45, -1.45, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.65,
    main: true,
  });

  // Axis labels on 3D bowl
  const axZ = cam.project([-1.45, -1.45, 1.72]);
  if (axZ.visible) {
    g.tex(`\\textcolor{${P.coral}}{J(\\theta)}`, axZ.x - 14, axZ.y - 24, 27, 'formula', {a: intro, glow: 6});
  }

  // Convex paraboloid bowl surface + glowing green flat-valley neighborhood disc
  const bowlFn = (u: number, v: number) => 0.48 * (u * u + 0.72 * v * v);
  const surfaces: Surface3DSpec[] = [
    {
      fn: bowlFn,
      uRange: [-1.32, 1.32],
      vRange: [-1.32, 1.32],
      opts: {
        nu: 22,
        nv: 22,
        color: P.blue,
        color2: P.cyan,
        wireColor: P.lightCyan,
        wireSt: 0.65,
        a: intro * 0.58,
        shadeStrength: 0.46,
        zClip: [0, 1.48],
        yMaxScreen: 810,
        main: true,
      },
    },
  ];
  if (tNeigh > 0.01) {
    surfaces.push({
      fn: (r, th) => {
        const x = r * Math.cos(th);
        const y = r * Math.sin(th);
        return [x, y, bowlFn(x, y) + 0.018] as Vec3;
      },
      uRange: [0.02, 0.42],
      vRange: [0, Math.PI * 2],
      opts: {
        nu: 6,
        nv: 24,
        color: P.green,
        wireColor: P.green,
        wireSt: 0.55,
        a: tNeigh * 0.72,
        shadeStrength: 0.25,
        yMaxScreen: 810,
        main: false,
      },
    });
  }
  drawSurfaces3D(g, cam, surfaces);

  // Glowing green neighborhood perimeter ring on the bowl floor
  if (tNeigh > 0.01) {
    const ring3D: Vec3[] = [];
    for (let i = 0; i <= 48; i++) {
      const th = (i / 48) * Math.PI * 2;
      const rx = 0.42 * Math.cos(th);
      const ry = 0.42 * Math.sin(th);
      ring3D.push([rx, ry, bowlFn(rx, ry) + 0.025]);
    }
    drawCurve3D(g, cam, ring3D, P.green, {st: 2.8, a: tNeigh * 0.95, glow: 12});
  }

  // Exact golden minimum star at (0, 0, 0) + live wandering purple SGD point inside the green neighborhood
  const pOpt = cam.project([0, 0, 0.02]);
  const wobbleAng = (b.frame / 60) * 1.35;
  const sgdU = 0.22 * Math.cos(wobbleAng) + 0.06 * Math.sin(wobbleAng * 2.3);
  const sgdV = 0.20 * Math.sin(wobbleAng * 1.15);
  const sgdZ = bowlFn(sgdU, sgdV);
  const pSgd = cam.project([sgdU, sgdV, sgdZ + 0.03]);

  if (pOpt.visible) {
    drawGoldStar(g, pOpt.x, pOpt.y, 11, intro, 16);
    g.tex(`\\textcolor{${P.gold}}{\\theta^*}`, pOpt.x - 28, pOpt.y + 34, 24, 'formula', {a: intro});
  }
  if (pSgd.visible) {
    drawGlowDot(g, pSgd.x, pSgd.y, 7.5, P.purple, {a: intro * mix(0.6, 1, tBowl), glow: 16, core: P.white});
    g.tex(`\\textcolor{${P.purple}}{\\hat{\\theta}}`, pSgd.x - 16, pSgd.y - 30, 24, 'formula', {
      a: intro * mix(0.5, 1, tNeigh),
      align: 'right',
    });
  }

  // ---- RIGHT STAGE: Portland Scatter with Optimal Gold Line vs Nearly Identical Purple SGD Line ----
  const pAx = createAxes2D({
    x0: 1038,
    y0: 726,
    x1: 1815,
    y1: 186,
    xRange: [700, 3450],
    yRange: [120, 620],
  });
  drawAxes2D(g, pAx, {
    a: intro,
    xTicks: [1000, 1500, 2000, 2500, 3000],
    yTicks: [200, 300, 400, 500, 600],
    xFmt: v => String(v),
    yFmt: v => `$${v}k`,
    gridAlpha: 0.13,
    main: true,
  });
  safeText(g, '房屋面积 · ft²', 1425, 778, 20, 'gloss', {color: P.gloss, a: intro * 0.9});

  // 47 authentic Portland houses
  PORTLAND_47.forEach(([area, price, landmark]) => {
    drawGlowDot(g, pAx.px(area), pAx.py(price), landmark ? 5.6 : 4.4, P.cyan, {
      a: intro * 0.82,
      glow: landmark ? 8 : 4,
    });
  });

  // Subtle green equivalence band between the optimal gold line and slightly perturbed purple SGD line!
  const d0 = sgdU * 11.5; // tiny intercept perturbation (+/- ~2.5k)
  const d1 = sgdV * 0.0085; // tiny slope perturbation
  const sgdPrice = (area: number) => portlandOptimalPrice(area) + d0 + d1 * (area - 2000);

  const xA = 800;
  const xB = 3360;
  const bandPts: Point[] = [
    [pAx.px(xA), pAx.py(portlandOptimalPrice(xA))],
    [pAx.px(xB), pAx.py(portlandOptimalPrice(xB))],
    [pAx.px(xB), pAx.py(sgdPrice(xB))],
    [pAx.px(xA), pAx.py(sgdPrice(xA))],
  ];
  if (tFit > 0.01) {
    g.poly(bandPts, {fill: P.green, a: tFit * 0.22, fillAlpha: 1, main: false});
  }

  // True optimal gold line
  g.line(
    [pAx.px(xA), pAx.py(portlandOptimalPrice(xA)), pAx.px(xB), pAx.py(portlandOptimalPrice(xB))],
    P.gold,
    3.6,
    intro * mix(0.65, 1, tFit),
    false,
    true,
    false,
    12,
  );
  // Nearly overlapping purple SGD approximate line
  if (tFit > 0.01) {
    g.line(
      [pAx.px(xA), pAx.py(sgdPrice(xA)), pAx.px(xB), pAx.py(sgdPrice(xB))],
      P.purple,
      3.0,
      tFit * 0.95,
      false,
      false,
      true,
      12,
    );
  }

  // Clean prediction probe at 2104 ft^2 showing tiny difference (placed in spotless lower-right negative space)
  if (tGood > 0.01) {
    drawProbe2D(g, pAx, 2104, portlandOptimalPrice(2104), {
      a: tGood * 0.85,
      vProgress: tGood,
      hProgress: 0,
      color: P.green,
      glow: 8,
    });
    safeText(g, '预测误差 < 1.5%', pAx.px(2104) + 26, pAx.py(205), 22, 'number', {
      color: P.green,
      a: tGood,
      align: 'left',
      weight: 700,
    });
  }

  bilingualAnchor(g, 'Flat Valley Floor', '碗底曲率平缓', 492, 830, intro, {
    size: 23,
    enColor: P.green,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Good-Enough Fit', '两条拟合线几乎重合', 1425, 830, intro * mix(0.55, 1, tFit), {
    size: 23,
    enColor: P.gold,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s07 · l02_37_decaying_learning_rate (1475f)
// Left: Smooth decaying alpha(t) -> 0 curve | Right: Concentric shrinking SGD spiral
// ===========================================================================
function decayingLearningRate(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0032, ampY: 1.6});
  const intro = b.intro(0.55);
  const tDecay = on(b, 'decayAlpha', 44);
  const wDecay = on(b, 'decayAlpha', 48);
  const tPull = on(b, 'shorterPull', 44);
  const tLock = on(b, 'lockCore', 44);

  // Synchronized continuous iteration progress t in [0, 1] driving BOTH plots in exact lockstep!
  const simT = ease((b.frame - 180) / 1160);

  // Top-left decaying schedule formula (writes cleanly at decayAlpha@540..588, done before stableFrame 780)
  if (tDecay > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{\\alpha(t)} = \\frac{\\alpha_0}{1 + k\\,t} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{0}`, 465, 108, 35, 'formula', {
      a: tDecay,
      write: wDecay,
      glow: 8,
    });
  }

  // ---- LEFT PLOT: Decaying Learning Rate alpha(t) vs Iteration t ----
  const aAx = createAxes2D({
    x0: 132,
    y0: 718,
    x1: 816,
    y1: 205,
    xRange: [0, 1],
    yRange: [0, 1.12],
  });
  drawAxes2D(g, aAx, {
    a: intro,
    xTicks: [0, 0.25, 0.5, 0.75, 1.0],
    yTicks: [0.2, 0.4, 0.6, 0.8, 1.0],
    xFmt: v => `${Math.round(v * 1000)}`,
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.13,
    main: true,
  });
  safeText(g, '迭代步数 t', 475, 774, 21, 'gloss', {color: P.gloss, a: intro * 0.9});
  g.tex(`\\textcolor{${P.cyan}}{\\alpha(t)}`, aAx.x0 + 48, aAx.y1 - 22, 26, 'formula', {a: intro});

  // Translucent cyan area ribbon under alpha(t) curve up to simT
  if (simT > 0.01) {
    const areaPts: Point[] = [[aAx.px(0), aAx.py(0)]];
    const segs = 48;
    for (let i = 0; i <= segs; i++) {
      const u = (i / segs) * simT;
      areaPts.push([aAx.px(u), aAx.py(decayAlpha(u))]);
    }
    areaPts.push([aAx.px(simT), aAx.py(0)]);
    g.poly(areaPts, {fill: P.cyan, fill2: P.blue, a: intro * 0.16, fillAlpha: 1, main: false});
  }

  // Smooth glowing alpha(t) decay curve + live golden readout probe
  drawCurve2D(g, aAx, decayAlpha, {
    color: P.cyan,
    st: 4.0,
    a: intro,
    t: Math.max(0.02, simT),
    glow: 12,
    main: true,
  });
  const curAlpha = decayAlpha(simT);
  drawProbe2D(g, aAx, simT, curAlpha, {
    a: intro * clamp(simT * 4),
    vProgress: 1,
    hProgress: 1,
    color: P.gold,
    glow: 10,
  });
  if (simT > 0.08) {
    const px = aAx.px(simT);
    const py = aAx.py(curAlpha);
    g.tex(`\\textcolor{${P.gold}}{${curAlpha.toFixed(2)}}`, Math.min(px + 20, aAx.x1 - 45), Math.max(aAx.y1 + 26, py - 32), 25, 'formula', {
      a: intro,
      align: 'left',
      glow: 6,
    });
  }

  // ---- RIGHT STAGE: Shrinking SGD Oscillation Spiral locked onto theta* ----
  const rCx = 1395;
  const rCy = 462;
  const rScale = 235;
  drawContourField(g, rCx, rCy, 178, 152, [0.06, 0.20, 0.48, 0.90, 1.48, 2.25], intro * 0.78, {main: true, glow: 5});

  // Three delicate static concentric envelope guides + live shrinking gold/cyan radius circle
  drawDashedRing(g, rCx, rCy, 255, P.axis, {st: 1.4, a: intro * 0.42});
  drawDashedRing(g, rCx, rCy, 145, P.axis, {st: 1.4, a: intro * 0.42});
  drawDashedRing(g, rCx, rCy, 56, P.green, {st: 1.8, a: intro * mix(0.32, 0.88, tLock), glow: tLock * 8});

  const liveEnvR = Math.max(26, (1.24 * curAlpha + 0.03) * rScale);
  drawRing(g, rCx, rCy, liveEnvR, P.cyan, {st: 2.4, a: intro * 0.78, glow: 10, segs: 64, main: true});

  // Continuous inward-spiraling purple SGD path
  const spiralScreen: Point[] = DECAY_SGD_SPIRAL.map(([u, v]) => [rCx + u * rScale, rCy - v * rScale]);
  const spSamp = samplePolyline(spiralScreen, simT);
  if (spSamp.points.length >= 2) {
    g.path(spSamp.points, P.purple, 2.8, intro * 0.94, true, false, 10);
  }
  drawGlowDot(g, spSamp.head[0], spSamp.head[1], 8.5, P.purple, {a: intro, glow: 16, core: P.gold});

  // Live shrinking coral noise-kick vector attached to the current SGD particle (proves step proportional to alpha!)
  if (tPull > 0.01) {
    const kickLen = Math.max(16, 115 * curAlpha);
    const kAng = (b.frame / 60) * 2.4;
    const kx = spSamp.head[0] + Math.cos(kAng) * kickLen;
    const ky = spSamp.head[1] + Math.sin(kAng) * kickLen;
    g.line([spSamp.head[0], spSamp.head[1], kx, ky], P.coral, 3.0, tPull * (1 - 0.5 * tLock), true, false, false, 10);
  }

  // Golden star beacon at exact center
  drawGoldStar(g, rCx, rCy, 13, intro, 18);
  g.tex(`\\textcolor{${P.gold}}{\\theta^*}`, rCx + 44, rCy + 44, 26, 'formula', {a: intro, align: 'left', glow: 6});

  // Subtle connecting dashed ribbon from left alpha(t) dot to right live envelope ring
  if (simT > 0.15) {
    g.bezier([aAx.px(simT) + 12, aAx.py(curAlpha)], [950, aAx.py(curAlpha) - 20], [1050, rCy - liveEnvR], [rCx - liveEnvR, rCy], P.gold, {
      st: 1.8,
      a: intro * 0.36,
      dashed: true,
    });
  }

  bilingualAnchor(g, 'Decaying Learning Rate', '学习率逐步衰减', 475, 830, intro, {
    size: 23,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Shrinking Orbit', '振荡半径层层收紧', rCx, 830, intro, {
    size: 23,
    enColor: P.purple,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s08 · l02_38_minibatch_and_switching_qa (1977f) — SHOWCASE PNG (Mini-Batch Spectrum)
// Batch-size spectrum (b=1 SGD -> b=100 Mini-Batch -> b=m BGD) + Variance Band + alpha scale
// ===========================================================================
function minibatchAndSwitchingQa(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.6});
  const intro = b.intro(0.55);
  const tSwitch = on(b, 'switchAsk', 42);
  const tTb = on(b, 'tbCost', 44);
  const tNoPass = on(b, 'noOnePass', 42);
  const tMini = on(b, 'minibatch', 48);
  const t100 = on(b, 'b100', 44);
  const tLr = on(b, 'lrScale', 44);
  const wLr = on(b, 'lrScale', 48);

  // Horizontal batch-size spectrum axis
  const leftX = 350;
  const midX = 960;
  const rightX = 1570;
  const axisY = 588;

  g.line([165, axisY, 1755, axisY], P.axis, 2.2, intro * 0.75, true, true);
  safeText(g, '批量大小 b', 1765, axisY, 21, 'gloss', {color: P.gloss, a: intro * 0.85, align: 'left'});

  // ---- CONTINUOUS GRADIENT-VARIANCE ENVELOPE BAND across the spectrum (y: 165..430) ----
  // Wide noisy purple band at b=1 -> sleek golden sweet-spot waist at b=100 -> razor-thin cyan line at b=m
  const bandCy = 308;
  const envPtsUpper: Point[] = [];
  const envPtsLower: Point[] = [];
  const envN = 48;
  for (let i = 0; i <= envN; i++) {
    const u = i / envN; // 0 (b=1) -> 0.5 (b=100) -> 1 (b=m)
    const x = mix(leftX, rightX, u);
    const halfH = 112 * Math.pow(1 - u, 1.85) + 6;
    envPtsUpper.push([x, bandCy - halfH]);
    envPtsLower.unshift([x, bandCy + halfH]);
  }
  const envPoly = [...envPtsUpper, ...envPtsLower];
  const envA = intro * mix(0.22, 0.34, tMini);
  g.poly(envPoly, {fill: P.purple, fill2: P.cyan, a: envA, fillAlpha: 1, main: true});
  g.path(envPtsUpper, P.purple, 2.2, intro * 0.72, false, false, 6);
  g.path([...envPtsLower].reverse(), P.purple, 2.2, intro * 0.72, false, false, 6);
  // True mean gradient centerline
  g.line([leftX - 30, bandCy, rightX + 30, bandCy], P.white, 1.6, intro * 0.48, false, false, true);
  safeText(g, '梯度方差带', 180, bandCy, 22, 'gloss', {color: P.gloss, a: intro * 0.85});

  // ---- LEFT PILLAR (x = 350): SGD (b = 1) ----
  // Live oscillating noisy purple gradient arrows inside the wide band
  for (let k = -2; k <= 2; k++) {
    const ph = (b.frame / 60) * 2.2 + k * 1.15;
    const tipY = bandCy + Math.sin(ph) * 92;
    g.line([leftX + k * 18, bandCy, leftX + k * 18, tipY], P.purple, 3.0, intro * 0.85, true, false, false, 8);
  }
  // Single glowing sample block below
  g.gradRect([leftX - 24, 468, 48, 48], P.purple, P.magenta, {
    dir: 'x',
    line: P.white,
    st: 1.8,
    a: intro * 0.9,
    glow: 12,
    main: true,
  });
  g.tex(`\\textcolor{${P.purple}}{b = 1}`, leftX, 548, 28, 'formula', {a: intro, glow: 6});
  bilingualAnchor(g, 'SGD', '单条随机', leftX, 628, intro, {
    size: 23,
    enColor: P.purple,
    zhColor: P.gloss,
  });

  // ---- RIGHT PILLAR (x = 1570): Batch GD (b = m) ----
  // Razor-thin exact cyan gradient (zero variance)
  g.line([rightX - 42, bandCy, rightX + 42, bandCy], P.cyan, 4.2, intro, false, false, false, 12);
  drawGlowDot(g, rightX, bandCy, 7.5, P.cyan, {a: intro, glow: 14});
  // Dense 6x4 dataset slab representing full 10^8 / TB disk pass
  const slabX = rightX - 96;
  const slabY = 446;
  const slabW = 192;
  const slabH = 74;
  g.gradRect([slabX, slabY, slabW, slabH], P.blue, tTb > 0.1 ? P.coral : P.cyan, {
    dir: 'x',
    line: P.cyan,
    st: 1.8,
    a: intro * mix(0.65, 0.88, tTb),
    glow: tTb * 10,
    main: true,
  });
  for (let c = 1; c < 6; c++) {
    g.line([slabX + (slabW * c) / 6, slabY + 4, slabX + (slabW * c) / 6, slabY + slabH - 4], P.bg, 1.4, intro * 0.55);
  }
  for (let r = 1; r < 3; r++) {
    g.line([slabX + 4, slabY + (slabH * r) / 3, slabX + slabW - 4, slabY + (slabH * r) / 3], P.bg, 1.4, intro * 0.55);
  }
  g.tex(`\\textcolor{${P.cyan}}{b = m}`, rightX, 548, 28, 'formula', {a: intro, glow: 6});
  bilingualAnchor(g, 'Batch GD', '全库扫盘', rightX, 628, intro, {
    size: 23,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
  if (tTb > 0.01) {
    safeText(g, 'TB 级磁盘开销', rightX, 414, 22, 'number', {color: P.coral, a: tTb, weight: 700});
  }

  // ---- Q1 Switching Arc (SGD -> BGD) with smooth coral X once TB-cost rejects it ----
  if (tSwitch > 0.01) {
    const arcFade = tSwitch * (1 - 0.55 * tMini);
    g.bezier([leftX + 48, 178], [680, 74], [1240, 74], [rightX - 48, 178], P.gold, {
      st: 2.6,
      a: arcFade * 0.88,
      t: tSwitch,
      dashed: true,
      arrow: true,
      glow: 8,
    });
    if (tNoPass > 0.01) {
      drawCross(g, midX, 118, 20, P.coral, {st: 4.2, a: tNoPass * (1 - 0.55 * tMini), glow: 12});
      safeText(g, '实战极少切回全量 BGD', midX, 158, 21, 'gloss', {
        color: P.coral,
        a: tNoPass * (1 - 0.55 * tMini),
      });
    }
  }

  // ---- CENTER HERO PILLAR (x = 960): Mini-Batch GD (b ≈ 100 · CS230 Sweet Spot!) ----
  if (tMini > 0.005) {
    // Tight golden variance band highlight at the waist
    g.gradRect([midX - 52, bandCy - 34, 104, 68], P.gold, P.green, {
      dir: 'y',
      line: P.gold,
      st: 2.2,
      a: tMini * 0.45,
      glow: 14,
      main: true,
    });
    // Calm tight golden arrows showing 10x variance reduction
    for (let k = -2; k <= 2; k++) {
      const ph = (b.frame / 60) * 1.6 + k * 0.9;
      const tipY = bandCy + Math.sin(ph) * 24;
      g.line([midX + k * 14, bandCy, midX + k * 14, tipY], P.gold, 2.8, tMini, true, false, false, 10);
    }

    // Crisp 10 x 10 luminous micro-grid representing ~100 averaged examples!
    const gSize = 86;
    const gx0 = midX - gSize * 0.5;
    const gy0 = 434;
    const cellStep = gSize / 10;
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 10; c++) {
        const cxCell = gx0 + (c + 0.5) * cellStep;
        const cyCell = gy0 + (r + 0.5) * cellStep;
        g.dot(cxCell, cyCell, 2.4, (r + c) % 3 === 0 ? P.gold : P.cyan, tMini * 0.92, false, 0);
      }
    }
    g.rect([gx0 - 4, gy0 - 4, gSize + 8, gSize + 8], P.gold, 2.2, tMini * 0.92, true, false, 12);

    // ZoomRibbon connecting the 100-sample batch up into the tight golden variance waist
    g.zoomRibbon([gx0 - 2, gx0 + gSize + 2, gy0 - 8], [midX - 46, midX + 46, bandCy + 38], P.gold, {
      fill2: P.cyan,
      line: P.gold,
      st: 1.5,
      a: tMini * 0.85,
      fillAlpha: 0.16,
      t: tMini,
      glow: 6,
    });

    g.tex(`\\textcolor{${P.gold}}{b \\approx 100}`, midX, 548, 30, 'formula', {
      a: tMini,
      glow: 10,
    });
    bilingualAnchor(g, 'Mini-Batch · CS230', '小批量折中', midX, 628, Math.max(tMini, t100), {
      size: 25,
      enColor: P.gold,
      zhColor: P.white,
      weight: 700,
    });
  }

  // ---- BOTTOM FLOATING LEARNING-RATE SCALE RULE (writes cleanly at lrScale@1662..1710, done before stableFrame 1780) ----
  if (tLr > 0.005) {
    g.tex(`\\textcolor{${P.purple}}{\\alpha_{\\text{SGD}}} \\;\\gg\\; \\frac{\\textcolor{${P.cyan}}{\\alpha_{\\text{BGD}}}}{m}`, 960, 742, 40, 'formula', {
      a: tLr,
      write: wLr,
      glow: 10,
    });
    bilingualAnchor(g, 'Learning Rate Scale', '单步步长尺度远高于均值缩放', 960, 830, tLr, {
      size: 22,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }
}

// ===========================================================================
// s09 · l02_39_monitoring_convergence (1535f) — SHOWCASE PNG #4 (Variance Band + Plateau Stop)
// Left/Center: Live J(theta) vs Iterations with SGD Variance Band + Green Stop Training line
// Right: Linear Regression Single Convex Bowl vs Non-Convex Deep Neural Net Terrain
// ===========================================================================
function monitoringConvergence(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.5});
  const intro = b.intro(0.55);
  const tPlot = on(b, 'plotJ', 44);
  const tPlat = on(b, 'plateau', 44);
  const tStop = on(b, 'stopTrain', 44);
  const tConvex = on(b, 'convex', 48);
  const tDeep = on(b, 'deepNet', 48);

  // ---- MAIN STAGE: Loss Curve J(theta) vs Iterations with Shaded Variance Band ----
  const ax = createAxes2D({
    x0: 142,
    y0: 726,
    x1: 1185,
    y1: 162,
    xRange: [0, 1000],
    yRange: [0, 1.08],
  });
  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [0, 200, 400, 600, 800, 1000],
    yTicks: [0.2, 0.4, 0.6, 0.8, 1.0],
    xFmt: v => String(v),
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.13,
    main: true,
  });
  safeText(g, '迭代次数 · Iterations', 664, 782, 22, 'gloss', {color: P.gloss, a: intro * 0.92});
  g.tex(`\\textcolor{${P.coral}}{J(\\theta)}`, ax.x0 + 52, ax.y1 - 24, 30, 'formula', {
    a: intro,
    glow: 6,
  });

  // Continuous curve reveal progress (starts gently with intro, completes by plateau@880)
  const curveProg = ease((b.frame - 160) / 760);
  const upPts: Point[] = [];
  const loPts: Point[] = [];
  const meanPts: Point[] = [];
  const sgdPts: Point[] = [];
  const nTotal = LOSS_CURVE_120.length - 1;
  const fMax = clamp(curveProg) * nTotal;
  const iMax = Math.floor(fMax);
  const frac = fMax - iMax;

  for (let i = 0; i <= iMax; i++) {
    const pt = LOSS_CURVE_120[i];
    const sx = ax.px(pt.iter);
    upPts.push([sx, ax.py(pt.upper)]);
    loPts.push([sx, ax.py(pt.lower)]);
    meanPts.push([sx, ax.py(pt.mean)]);
    sgdPts.push([sx, ax.py(pt.sgd)]);
  }
  if (iMax < nTotal && frac > 1e-4) {
    const a0 = LOSS_CURVE_120[iMax];
    const a1 = LOSS_CURVE_120[iMax + 1];
    const sx = ax.px(mix(a0.iter, a1.iter, frac));
    upPts.push([sx, ax.py(mix(a0.upper, a1.upper, frac))]);
    loPts.push([sx, ax.py(mix(a0.lower, a1.lower, frac))]);
    meanPts.push([sx, ax.py(mix(a0.mean, a1.mean, frac))]);
    sgdPts.push([sx, ax.py(mix(a0.sgd, a1.sgd, frac))]);
  }

  // Luminous Green Plateau Highlight Band along iter = 680..1000
  const stopIter = 740;
  const stopX = ax.px(stopIter);
  if (tPlat > 0.01) {
    g.gradRect([ax.px(660), ax.py(0.24), ax.px(1000) - ax.px(660), ax.py(0.06) - ax.py(0.24)], P.green, P.cyan, {
      dir: 'x',
      line: P.green,
      st: 1.5,
      a: tPlat * 0.24,
      glow: 8,
      main: false,
    });
  }

  // Shaded Purple-Gold SGD / Mini-Batch Variance Band around the mean curve!
  if (upPts.length >= 2) {
    const bandPoly = [...upPts, ...[...loPts].reverse()];
    g.poly(bandPoly, {fill: P.purple, fill2: P.cyan, a: intro * 0.22, fillAlpha: 1, main: true});
    g.path(upPts, P.purple, 1.3, intro * 0.42, false, true);
    g.path(loPts, P.purple, 1.3, intro * 0.42, false, true);
    // Smooth cyan/gold underlying trend curve
    g.path(meanPts, P.cyan, 2.8, intro * 0.72, false, false, 6);
    // Vivid noisy purple SGD loss curve
    g.path(sgdPts, P.purple, 3.2, intro * 0.96, true, false, 12);
    const tip = sgdPts[sgdPts.length - 1];
    drawGlowDot(g, tip[0], tip[1], 7.5, P.gold, {a: intro, glow: 16});
  }

  // Crisp Legend in open upper-center space (completely clear of Stop Training dashed line!)
  if (tPlot > 0.01) {
    g.line([430, 198, 482, 198], P.purple, 3.4, tPlot, false, false, false, 10);
    safeText(g, 'SGD 实时波动与方差带', 496, 198, 21, 'anchor', {color: P.purple, a: tPlot, align: 'left'});
    g.line([430, 238, 482, 238], P.cyan, 2.8, tPlot, false, false, false, 6);
    safeText(g, '平滑趋势均值', 496, 238, 21, 'anchor', {color: P.cyan, a: tPlot, align: 'left'});
  }

  // Green Vertical "Stop Training" Marker descending cleanly BELOW its label (zero crossing!)
  if (tStop > 0.01) {
    const stopMeanY = ax.py(0.155);
    const lineStartY = 382;
    const lineY1 = mix(lineStartY, ax.y0, tStop);
    g.line([stopX, lineStartY, stopX, lineY1], P.green, 3.2, tStop, false, false, true, 12);
    drawGlowDot(g, stopX, stopMeanY, 9.0, P.green, {a: tStop, glow: 18, core: P.white});
    bilingualAnchor(g, 'Stop Training', '平台停训', stopX, 344, tStop, {
      size: 24,
      enColor: P.green,
      zhColor: P.white,
      weight: 700,
    });
  }

  // ---- RIGHT COMPARISON COLUMN (x: 1300..1830): Convex Bowl vs Non-Convex Deep Net ----
  g.line([1252, 140, 1252, 765], P.axis, 1.4, intro * mix(0.2, 0.5, tConvex));

  // Top Right: Linear Regression Single Convex Bowl
  if (tConvex > 0.005) {
    const cAx = createAxes2D({
      x0: 1315,
      y0: 382,
      x1: 1815,
      y1: 188,
      xRange: [-1.2, 1.2],
      yRange: [0, 1.4],
    });
    drawCurve2D(g, cAx, x => 0.22 + 0.85 * x * x, {
      color: P.green,
      st: 3.6,
      a: tConvex,
      t: tConvex,
      glow: 12,
      main: true,
    });
    drawGoldStar(g, cAx.px(0), cAx.py(0.22), 11, tConvex, 16);
    // Descending arrows from both flanks
    g.line([cAx.px(-0.82), cAx.py(0.79), cAx.px(-0.34), cAx.py(0.32)], P.cyan, 2.4, tConvex * 0.85, true, false, false, 6);
    g.line([cAx.px(0.82), cAx.py(0.79), cAx.px(0.34), cAx.py(0.32)], P.cyan, 2.4, tConvex * 0.85, true, false, false, 6);
    bilingualAnchor(g, 'Linear Regression', '单一凸碗 · 省心', 1565, 148, tConvex, {
      size: 22,
      enColor: P.green,
      zhColor: P.white,
    });
    g.tex(`\\textcolor{${P.gold}}{\\theta^*}`, cAx.px(0), cAx.py(0.22) + 32, 23, 'formula', {a: tConvex});
  }

  // Bottom Right: Non-Convex Deep Neural Net Multi-Minima Terrain
  if (tDeep > 0.005) {
    const dAx = createAxes2D({
      x0: 1315,
      y0: 740,
      x1: 1815,
      y1: 520,
      xRange: [-1.4, 1.4],
      yRange: [0, 1.4],
    });
    const nonConvex = (x: number) =>
      0.58 + 0.28 * Math.sin(3.3 * x + 0.4) + 0.19 * Math.cos(6.1 * x - 0.5) + 0.14 * x * x;
    drawCurve2D(g, dAx, nonConvex, {
      color: P.coral,
      st: 3.4,
      a: tDeep,
      t: tDeep,
      glow: 10,
      main: true,
    });
    // Pulsing trapped local minimum dot vs deeper pit
    const trapX = -0.62;
    drawGlowDot(g, dAx.px(trapX), dAx.py(nonConvex(trapX)), 7.5, P.coral, {a: tDeep, glow: 14});
    drawRing(g, dAx.px(trapX), dAx.py(nonConvex(trapX)), 16, P.coral, {st: 2.0, a: tDeep * 0.75});
    bilingualAnchor(g, 'Deep Neural Nets', '非凸多坑 · 棘手', 1565, 488, tDeep, {
      size: 22,
      enColor: P.coral,
      zhColor: P.gloss,
    });
  }

  bilingualAnchor(g, 'Monitor J(θ)', '监控代价曲线 · 平台停训', 664, 834, intro, {
    size: 23,
    enColor: P.gold,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s10 · l02_40_when_bgd_when_sgd (1857f)
// Horizontal log-scale m = 10^2..10^8 selector + One-Step Golden Analytic Leap!
// ===========================================================================
function whenBgdWhenSgd(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0032, ampY: 1.6});
  const intro = b.intro(0.55);
  const tSmall = on(b, 'smallData', 44);
  const tPickB = on(b, 'pickBgd', 44);
  const tLarge = on(b, 'largeData', 48);
  const tPickS = on(b, 'pickSgd', 44);
  const tIter = on(b, 'bothIter', 48);
  const tSkip = on(b, 'skipIter', 48);
  const tLeap = on(b, 'oneStep', 54);

  // ---- UPPER-CENTER LOGARITHMIC SAMPLE-SCALE SPECTRUM (m = 10^2 .. 10^8) ----
  const x0 = 152;
  const x1 = 1768;
  const bandY = 232;
  const bandH = 88;
  const splitX = mix(x0, x1, 0.44); // crossover around 10^4.6

  // Left Zone: Small m (10^2 .. 10^4) -> BGD (Cyan->Blue)
  const smallFocus = intro * mix(0.32, 0.92, tSmall) * (1 - 0.35 * tSkip);
  g.gradRect([x0, bandY, splitX - x0, bandH], P.cyan, P.blue, {
    dir: 'x',
    line: P.cyan,
    st: 2.0,
    a: smallFocus * 0.56,
    glow: tPickB * 10,
    main: true,
  });

  // Right Zone: Large m (10^5 .. 10^8) -> SGD / Mini-Batch (Purple->Gold)
  const largeFocus = intro * mix(0.28, 0.96, tLarge) * (1 - 0.35 * tSkip);
  g.gradRect([splitX, bandY, x1 - splitX, bandH], P.purple, P.gold, {
    dir: 'x',
    line: P.purple,
    st: 2.0,
    a: largeFocus * 0.54,
    glow: tPickS * 10,
    main: true,
  });

  // Crisp logarithmic baseline axis + tick marks 10^2 .. 10^8
  const axisY = bandY + bandH + 18;
  g.line([x0, axisY, x1 + 16, axisY], P.gloss, 2.2, intro * 0.85, true, true);
  for (let exp = 2; exp <= 8; exp++) {
    const f = (exp - 2) / 6;
    const tx = mix(x0, x1, f);
    g.line([tx, axisY - 7, tx, axisY + 8], P.gloss, 2.0, intro * 0.85);
    g.tex(`10^{${exp}}`, tx, axisY + 38, 25, 'formula', {
      color: exp <= 4 ? P.cyan : P.purple,
      a: intro * mix(0.65, 1, exp <= 4 ? tSmall : tLarge),
    });
  }
  g.tex(`\\textcolor{${P.gloss}}{m}`, x1 + 44, axisY, 28, 'formula', {a: intro * 0.9, align: 'left'});

  // Zone headers cleanly floating above the log band (generous breathing room)
  bilingualAnchor(g, 'Batch GD', '小数据首选 · 零调参', (x0 + splitX) * 0.5, 148, Math.max(intro * 0.5, tSmall), {
    size: 27,
    enColor: P.cyan,
    zhColor: P.white,
    weight: 700,
  });
  safeText(g, '计算飞快 · 精确停驻 · 无需衰减学习率', (x0 + splitX) * 0.5, 192, 21, 'gloss', {
    color: P.lightCyan,
    a: tPickB * (1 - 0.35 * tSkip),
  });

  bilingualAnchor(g, 'SGD / Mini-Batch', '大数据必选 · 极速推进', (splitX + x1) * 0.5, 148, Math.max(intro * 0.45, tLarge), {
    size: 27,
    enColor: P.purple,
    zhColor: P.white,
    weight: 700,
  });
  safeText(g, '避开全盘扫描 · 一步一更新', (splitX + x1) * 0.5, 192, 21, 'gloss', {
    color: P.gold,
    a: tPickS * (1 - 0.35 * tSkip),
  });

  // ---- LOWER DRAMATIC BRIDGE STAGE: Iterative Stepping vs. Golden One-Step Analytic Leap! ----
  const vAx = createAxes2D({
    x0: 230,
    y0: 785,
    x1: 1690,
    y1: 505,
    xRange: [-1.15, 1.15],
    yRange: [0, 1.35],
  });
  const bowlY = (u: number) => 0.14 + 0.86 * u * u;

  // Sleek dark-blue valley cross-section curve
  drawCurve2D(g, vAx, bowlY, {
    color: P.blue,
    st: 2.8,
    a: intro * mix(0.32, 0.88, tIter),
    t: Math.max(0.25, tIter),
    glow: 6,
    main: true,
  });

  // Start point theta^(0) on left slope & golden star theta* at exact valley floor (u = 0)
  const startU = -0.96;
  const startPt: Point = [vAx.px(startU), vAx.py(bowlY(startU))];
  const optPt: Point = [vAx.px(0), vAx.py(bowlY(0))];

  drawGlowDot(g, startPt[0], startPt[1], 8.5, P.white, {a: intro * mix(0.45, 1, tIter), glow: 12});
  g.tex(`\\textcolor{${P.white}}{\\theta^{(0)}}`, startPt[0] - 20, startPt[1] - 18, 27, 'formula', {
    a: intro * mix(0.45, 1, tIter),
    align: 'right',
  });
  drawGoldStar(g, optPt[0], optPt[1], 14, intro * mix(0.5, 1, tIter), 20, true);
  g.tex(`\\textcolor{${P.gold}}{\\theta^*}`, optPt[0], optPt[1] + 56, 28, 'formula', {
    a: intro * mix(0.5, 1, tIter),
    glow: 8,
  });

  // Incremental iterative step chain along the slope (dims gracefully when golden leap soars overhead)
  const stepA = tIter * (1 - 0.55 * tLeap);
  if (stepA > 0.01) {
    const iterUs = [-0.96, -0.76, -0.58, -0.43, -0.31, -0.21, -0.13, -0.07, -0.03];
    for (let i = 0; i < iterUs.length - 1; i++) {
      const aSeg = ease((tIter - i * 0.08) / 0.35);
      if (aSeg <= 0.005) continue;
      const pA: Point = [vAx.px(iterUs[i]), vAx.py(bowlY(iterUs[i]))];
      const pB: Point = [vAx.px(iterUs[i + 1]), vAx.py(bowlY(iterUs[i + 1]))];
      g.line([pA[0], pA[1], pB[0], pB[1]], i % 2 === 0 ? P.cyan : P.purple, 3.0, stepA * aSeg, true, false, false, 8);
    }
    safeText(g, '逐步迭代逼近', vAx.px(-0.56), vAx.py(bowlY(-0.56)) + 52, 22, 'gloss', {
      color: P.gloss,
      a: stepA,
    });
  }

  // BREATHTAKING ONE-STEP GOLDEN ANALYTIC ARC soaring directly from theta^(0) into theta*!
  if (tSkip > 0.005) {
    const leapProg = Math.max(tSkip * 0.35, tLeap);
    g.bezier(
      [startPt[0] + 10, startPt[1] - 10],
      [mix(startPt[0], optPt[0], 0.32), 455],
      [mix(startPt[0], optPt[0], 0.72), 455],
      [optPt[0] - 8, optPt[1] - 18],
      P.gold,
      {
        st: 4.8,
        a: tSkip,
        t: ease(leapProg),
        arrow: true,
        glow: 20,
        main: true,
      },
    );
    // Twin golden impact rings around theta* upon landing
    if (tLeap > 0.55) {
      const hit = ease((tLeap - 0.55) / 0.45);
      drawRing(g, optPt[0], optPt[1], mix(16, 48, hit), P.gold, {st: 2.8, a: hit * (1 - 0.35 * hit), glow: 14});
      drawRing(g, optPt[0], optPt[1], mix(24, 72, hit), P.yellow, {st: 1.6, a: hit * 0.48, glow: 10});
    }
    // Floating golden curiosity anchor cleanly in spotless open space above right parabola arm!
    g.tex(`\\textcolor{${P.gold}}{\\theta^{(0)} \\;\\longmapsto\\; \\theta^*}`, 1345, 492, 36, 'formula', {
      a: tLeap,
      write: on(b, 'oneStep', 48),
      glow: 10,
    });
    bilingualAnchor(g, 'Direct Exact Solution', '跳过迭代 · 一步解析直达', 1345, 554, tLeap, {
      size: 24,
      enColor: P.gold,
      zhColor: P.white,
      weight: 700,
    });
  }
}

// ===========================================================================
// Export Act 4 Painter Registry (10 scenes: l02_31 .. l02_40)
// ===========================================================================
const scenes: Record<string, Draw> = {
  l02_31_hundred_million_bottleneck: hundredMillionBottleneck,
  l02_32_sgd_single_example_loop: sgdSingleExampleLoop,
  l02_33_bgd_vs_sgd_contour_race: bgdVsSgdContourRace,
  l02_34_sgd_oscillation_question: sgdOscillationQuestion,
  l02_35_individual_gradients_nonzero_reveal: individualGradientsNonzeroReveal,
  l02_36_near_minimum_good_enough: nearMinimumGoodEnough,
  l02_37_decaying_learning_rate: decayingLearningRate,
  l02_38_minibatch_and_switching_qa: minibatchAndSwitchingQa,
  l02_39_monitoring_convergence: monitoringConvergence,
  l02_40_when_bgd_when_sgd: whenBgdWhenSgd,
};

export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
