// CS229-L16 Act 2 (Scenes 16-20): MHA-GQA-MQA Spectrum, GPU Locality, 1/sqrt(d_h) Derivation, Empirical Heuristic, Contextual QKV & T^2 Pivot.
// 100% True 3B1B v4 Gold Standard (Pure English Canvas, Zero CJK, Zero Clutter, Zero Camera Jitter).
import {makeCam3D, drawSurface3D, type Vec3} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  on,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {drawArrow3D, drawWireSphere3D, nlerp3, softmax} from './helpers';

// ---------------------------------------------------------------------------
// s16: MHA <-> GQA <-> MQA Continuous Spectrum (Quality vs KV Memory)
// ---------------------------------------------------------------------------
export function s16_mha_gqa_mqa_spectrum(g: Stage, b: Clock): void {
  const enter = b.intro(0.45);
  const exit = b.exit(0.35);
  const env = enter * exit;

  const tAxis = on(b, 'spectrum_axis', 48);
  const tMha = on(b, 'mha_anchor', 44);
  const tMqa = on(b, 'mqa_anchor', 64);
  const tShazeer = on(b, 'shazeer', 44);
  const tAggr = on(b, 'too_aggressive', 48);
  const tSweet = on(b, 'gqa_sweetspot', 66);

  // Smooth continuous cursor position u in [0, 1]: starts at MHA (0), sweeps to MQA (1), settles at GQA (0.5)
  const uCursor = mix(mix(0, 1, tMqa), 0.5, tSweet);

  // Three open-canvas architectural towers above the spectrum (zero cards!)
  const specX0 = 260;
  const specX1 = 1660;
  const anchors = [
    {x: 320, name: 'MHA', kvRows: 8, u: 0, latex: `n_g = n_h,\\; \\tau = 1`, accent: P.cyan, a: mix(0.45, 1, tMha)},
    {x: 960, name: 'GQA', kvRows: 2, u: 0.5, latex: `1 < n_g < n_h`, accent: P.gold, a: mix(0.45, 1, tSweet)},
    {x: 1600, name: 'MQA', kvRows: 1, u: 1, latex: `n_g = 1,\\; \\tau = n_h`, accent: P.orange, a: mix(0.4, 1, tMqa)},
  ];

  // Top title anchor (minimal, zero box)
  safeText(g, 'MHA · GQA · MQA', 960, 74, 30, 'anchor', {color: P.white, a: env * 0.95});

  for (const anc of anchors) {
    const prox = Math.exp(-Math.pow((uCursor - anc.u) / 0.22, 2));
    const aa = env * mix(anc.a * 0.65, 1, prox);
    const topY = 148;
    const kvY = 262;
    const span = 224;

    // 8 cyan query pins at top
    for (let i = 0; i < 8; i++) {
      const qx = mix(anc.x - span * 0.5, anc.x + span * 0.5, i / 7);
      g.data([qx - 7, topY, 14, 24], P.cyan, aa * 0.92, prox * 8);
      // Connect each query pin to its KV group slot
      const grp = Math.floor((i * anc.kvRows) / 8);
      const kvx = anc.kvRows === 1 ? anc.x : mix(anc.x - span * 0.44, anc.x + span * 0.44, grp / (anc.kvRows - 1));
      g.line([qx, topY + 26, kvx, kvY - 4], P.lightCyan, 1.5, aa * 0.62, false, false);
    }

    // KV Cache stack below query pins (height & count visualize exact KV memory!)
    if (anc.kvRows === 8) {
      // MHA: 8 separate tall KV blocks
      for (let i = 0; i < 8; i++) {
        const kx = mix(anc.x - span * 0.5, anc.x + span * 0.5, i / 7);
        g.gradRect([kx - 9, kvY, 18, 72], P.gold, P.green, {
          dir: 'y',
          line: P.gold,
          st: 1.2,
          a: aa * 0.92,
          glow: prox * 8,
          main: true,
        });
      }
    } else if (anc.kvRows === 2) {
      // GQA: 2 balanced shared KV rails
      for (let s = 0; s < 2; s++) {
        const kx = anc.x + (s === 0 ? -62 : 62);
        g.gradRect([kx - 48, kvY + 14, 96, 44], P.gold, P.green, {
          dir: 'x',
          line: P.gold,
          st: 1.8,
          a: aa * 0.95,
          glow: prox * 12,
          main: true,
        });
      }
    } else {
      // MQA: 1 thin single-rail KV bar
      g.gradRect([anc.x - 62, kvY + 24, 124, 26], P.orange, P.gold, {
        dir: 'x',
        line: P.orange,
        st: 1.8,
        a: aa * 0.95,
        glow: prox * 10,
        main: true,
      });
    }

    // Architecture label + formula beneath tower
    safeText(g, anc.name, anc.x, 370, 28, 'anchor', {
      color: anc.accent,
      a: aa,
      weight: 700,
    });
    g.tex(anc.latex, anc.x, 408, 24, 'formula', {color: P.white, a: aa * 0.95, write: 1});
  }

  // Shazeer 2019 credit cleanly beneath MQA
  if (tShazeer > 0.01) {
    safeText(g, 'Shazeer, 2019', 1600, 502, 20, 'source', {color: P.gloss, a: env * tShazeer * 0.9});
  }

  // --- HORIZONTAL CONTINUOUS SPECTRUM RAIL (y = 458) ---
  const railY = 458;
  const railEndX = mix(specX0, specX1, tAxis);
  g.line([specX0, railY, railEndX, railY], P.gloss, 3.2, env * 0.85, false, true);
  for (const anc of anchors) {
    g.dot(anc.x, railY, 7, anc.accent, env * tAxis, false, 6);
  }

  // Smooth gliding golden cursor orb on the spectrum rail
  const cursorX = mix(320, 1600, uCursor);
  drawRing(g, cursorX, railY, 17, P.gold, {st: 3.0, a: env * tAxis, glow: 14, main: true});
  drawGlowDot(g, cursorX, railY, 6.5, P.white, {a: env * tAxis, glow: 10});

  // --- LOWER ANALYTIC PARETO PLOT: Quality vs KV Memory (y = 556..824) ---
  const ax = createAxes2D({
    x0: 320,
    y0: 812,
    x1: 1600,
    y1: 562,
    xRange: [0, 1],
    yRange: [0, 1.05],
  });
  drawAxes2D(g, ax, {
    a: env * tAxis,
    gridAlpha: 0.12,
    yTicks: [0.5, 1.0],
    yFmt: v => `${Math.round(v * 100)}%`,
    axisColor: P.gloss,
    main: true,
  });

  // Quality curve: high at MHA (0.98), nearly flat at GQA (0.95), drops sharply near MQA (0.72)
  const qualityFn = (u: number) => 0.98 - 0.03 * u - 0.23 * Math.pow(u, 4);
  // KV Memory cost curve: 1.0 at MHA, drops steeply 1/tau to 0.25 at GQA, 0.08 at MQA
  const memoryFn = (u: number) => 0.08 + 0.92 * Math.exp(-3.4 * u);

  drawCurve2D(g, ax, qualityFn, {color: P.cyan, st: 3.8, a: env * tAxis, t: tAxis, glow: 10});
  drawCurve2D(g, ax, memoryFn, {color: P.gold, st: 3.8, a: env * tAxis, t: tAxis, glow: 8});

  // Curve legend labels cleanly placed beside their right/left trajectories
  safeText(g, 'Model Quality', 515, ax.py(qualityFn(0.16)) - 22, 22, 'anchor', {color: P.cyan, a: env * tAxis});
  safeText(g, 'KV Memory', 485, ax.py(memoryFn(0.24)) + 28, 22, 'anchor', {color: P.gold, a: env * tAxis});
  safeText(g, 'Quality vs KV Memory', 960, 846, 22, 'gloss', {color: P.gloss, a: env * tAxis * 0.9});

  // Live vertical golden probe connecting cursor to both curves
  const qVal = qualityFn(uCursor);
  const mVal = memoryFn(uCursor);
  g.line([cursorX, railY + 20, cursorX, ax.y0], P.gold, 2.0, env * tAxis * 0.72, false, false, true, 6);
  drawGlowDot(g, cursorX, ax.py(qVal), 8, P.cyan, {a: env * tAxis, glow: 12});
  drawGlowDot(g, cursorX, ax.py(mVal), 8, P.gold, {a: env * tAxis, glow: 12});

  // Coral callout at MQA dip when discussing aggressive MQA compression
  if (tAggr > 0.01) {
    const dipA = env * tAggr * (1 - tSweet * 0.45);
    const mqaPx = ax.px(1);
    const mqaPy = ax.py(qualityFn(1));
    drawRing(g, mqaPx, mqaPy, 18, P.coral, {st: 2.6, a: dipA, glow: 10});
    safeText(g, 'History Bottleneck', mqaPx - 28, mqaPy + 34, 21, 'gloss', {
      color: P.coral,
      a: dipA,
      align: 'right',
    });
  }

  // Golden sweet-spot halo on GQA when cursor settles at center
  if (tSweet > 0.01) {
    const gqaX = ax.px(0.5);
    g.line([gqaX, ax.py(mVal), gqaX, ax.py(qVal)], P.green, 3.2, env * tSweet * 0.88, false, false, false, 10);
    safeText(g, 'Modern Standard', gqaX + 26, (ax.py(qVal) + ax.py(mVal)) * 0.5, 22, 'anchor', {
      color: P.green,
      a: env * tSweet,
      align: 'left',
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// s17: Static Grouping & GPU Locality (Permutation Invariance vs Contiguous Shards)
// ---------------------------------------------------------------------------
export function s17_static_grouping_and_gpu_locality(g: Stage, b: Clock): void {
  const enter = b.intro(0.45);
  const exit = b.exit(0.35);
  const env = enter * exit;

  const tQ = on(b, 'two_questions', 44);
  const tDyn = on(b, 'dynamic_overlap', 48);
  const tPerm = on(b, 'perm_equiv', 72);
  const tStatic = on(b, 'static_tree', 64);
  const tGpu = on(b, 'gpu_cards', 52);
  const tZero = on(b, 'zero_comm', 48);

  // =========================================================================
  // LEFT ZONE (x = 90..760): Permutation Invariance (Smooth Arc Swap Q_2 <-> Q_3)
  // =========================================================================
  safeText(g, 'Permutation Invariant', 425, 92, 27, 'anchor', {color: P.cyan, a: env * mix(0.5, 1, tPerm), weight: 700});
  g.tex(`W_Q^{(\\pi(j))} \\; \\cong \\; W_Q^{(j)}`, 425, 138, 28, 'formula', {
    color: P.lightCyan,
    a: env * tPerm,
    write: on(b, 'perm_equiv', 44),
  });

  // 4 query nodes on left (x = 180, 345, 510, 675); Q_2 and Q_3 smoothly swap via semicircular arc!
  const qBaseX = [180, 345, 510, 675];
  const qBaseY = 264;
  const swapArc = Math.sin(tPerm * Math.PI);
  const qPos: Point[] = [
    [qBaseX[0], qBaseY],
    [mix(qBaseX[1], qBaseX[2], tPerm), qBaseY - 46 * swapArc],
    [mix(qBaseX[2], qBaseX[1], tPerm), qBaseY + 46 * swapArc],
    [qBaseX[3], qBaseY],
  ];
  const kvLeftX = [262, 592];
  const kvLeftY = 548;

  // Connections follow permuted query heads seamlessly
  for (let i = 0; i < 4; i++) {
    const grp = i < 2 ? 0 : 1;
    const p0: Point = [qPos[i][0], qPos[i][1] + 28];
    const p1: Point = [kvLeftX[grp] + (i % 2 === 0 ? -36 : 36), kvLeftY - 32];
    const col = i === 1 || i === 2 ? P.gold : P.lightCyan;
    g.bezier(p0, [p0[0], 410], [p1[0], 420], p1, col, {
      st: i === 1 || i === 2 ? 2.6 : 2.0,
      a: env * mix(0.55, 0.92, tQ),
      arrow: true,
      glow: (i === 1 || i === 2 ? 8 : 3) * tPerm,
    });
    drawRing(g, qPos[i][0], qPos[i][1], 28, i === 1 || i === 2 ? P.gold : P.cyan, {
      st: 2.8,
      a: env * 0.95,
      glow: 8,
      main: true,
    });
    g.tex(`Q_{${i + 1}}`, qPos[i][0], qPos[i][1] + 1, 24, 'formula', {color: P.white, a: env, write: 1});
  }

  for (let s = 0; s < 2; s++) {
    g.gradRect([kvLeftX[s] - 110, kvLeftY - 30, 220, 60], P.gold, P.green, {
      dir: 'x',
      line: P.gold,
      st: 1.8,
      a: env * 0.92,
      main: true,
    });
    g.tex(`(K_{${s + 1}},\\,V_{${s + 1}})`, kvLeftX[s], kvLeftY + 1, 24, 'formula', {color: P.bg, a: env, write: 1});
  }

  safeText(g, 'Equivalent up to Relabeling', 425, 650, 23, 'gloss', {
    color: P.gloss,
    a: env * tPerm,
  });

  // Subtle vertical divider between Left & Right zones
  g.line([806, 100, 806, 820], P.axis, 1.4, env * 0.35, false, false);

  // =========================================================================
  // RIGHT ZONE (x = 850..1830): Tangled Dynamic Graph -> Static Contiguous GPU Shards
  // =========================================================================
  const [dynOutA, statInA] = phaseSwap(tStatic);

  // Header crossfade: Dynamic Overlap -> Static Contiguous Tree
  if (dynOutA > 0.01) {
    safeText(g, 'Dynamic Cross-Group Routing', 1345, 92, 27, 'anchor', {
      color: P.coral,
      a: env * tDyn * dynOutA,
      weight: 700,
    });
  }
  if (statInA > 0.01) {
    safeText(g, 'Static Contiguous Tree', 1345, 92, 27, 'anchor', {
      color: P.green,
      a: env * statInA,
      weight: 700,
    });
  }

  // GPU 0 and GPU 1 shard frames (appear cleanly on tGpu)
  const gpu0Box: [number, number, number, number] = [866, 178, 444, 578];
  const gpu1Box: [number, number, number, number] = [1380, 178, 444, 578];
  if (tGpu > 0.01) {
    g.rect(gpu0Box, P.cyan, 2.2, env * tGpu * 0.82, true, false, 6);
    g.rect(gpu1Box, P.green, 2.2, env * tGpu * 0.82, true, false, 6);
    safeText(g, 'GPU 0', gpu0Box[0] + gpu0Box[2] * 0.5, gpu0Box[1] + 28, 25, 'anchor', {
      color: P.cyan,
      a: env * tGpu,
      weight: 700,
    });
    safeText(g, 'GPU 1', gpu1Box[0] + gpu1Box[2] * 0.5, gpu1Box[1] + 28, 25, 'anchor', {
      color: P.green,
      a: env * tGpu,
      weight: 700,
    });
  }

  // Query head coordinates inside GPU 0 (4 heads) and GPU 1 (4 heads)
  const rqX = [936, 1038, 1140, 1242, 1450, 1552, 1654, 1756];
  const rqY = 278;
  const rkvX = [1089, 1603];
  const rkvY = 612;

  // Phase 1: Tangled coral cross-graph links (dim & fade cleanly via dynOutA)
  const crossA = env * tDyn * dynOutA;
  if (crossA > 0.01) {
    const tangledPairs: readonly [number, number][] = [
      [0, 1], [1, 1], [2, 1], [3, 0], [4, 0], [5, 0], [6, 0], [7, 1],
      [0, 0], [2, 0], [5, 1], [6, 1],
    ];
    for (const [qi, gi] of tangledPairs) {
      const p0: Point = [rqX[qi], rqY + 26];
      const p1: Point = [rkvX[gi], rkvY - 36];
      const isCross = (qi < 4 && gi === 1) || (qi >= 4 && gi === 0);
      g.bezier(p0, [p0[0], 448], [p1[0], 448], p1, isCross ? P.coral : P.axis, {
        st: isCross ? 2.4 : 1.5,
        a: crossA * (isCross ? 0.85 : 0.4),
        dashed: isCross,
        glow: isCross ? 6 : 0,
      });
    }
    safeText(g, 'Cross-Card KV Traffic', 1345, 452, 22, 'gloss', {color: P.coral, a: crossA});
  }

  // Phase 2: Clean static contiguous trees localized per GPU card
  const treeA = env * statInA;
  if (treeA > 0.01) {
    for (let i = 0; i < 8; i++) {
      const grp = i < 4 ? 0 : 1;
      const col = grp === 0 ? P.cyan : P.green;
      const p0: Point = [rqX[i], rqY + 28];
      const targetX = rkvX[grp] + ((i % 4) - 1.5) * 62;
      const p1: Point = [targetX, rkvY - 36];
      g.bezier(p0, [p0[0], 438], [p1[0], 456], p1, col, {
        st: 2.6,
        a: treeA * 0.92,
        arrow: true,
        glow: 6 * tGpu,
      });
    }
    // Luminous fan ribbons inside each GPU
    g.zoomRibbon([rqX[0] - 20, rqX[3] + 20, rqY + 28], [rkvX[0] - 120, rkvX[0] + 120, rkvY - 36], P.cyan, {
      fill2: P.gold,
      line: P.lightCyan,
      st: 1.2,
      a: treeA * 0.65,
      fillAlpha: 0.16,
      main: true,
    });
    g.zoomRibbon([rqX[4] - 20, rqX[7] + 20, rqY + 28], [rkvX[1] - 120, rkvX[1] + 120, rkvY - 36], P.green, {
      fill2: P.gold,
      line: P.green,
      st: 1.2,
      a: treeA * 0.65,
      fillAlpha: 0.16,
      main: true,
    });
  }

  // Draw the 8 right-side query nodes & 2 shared KV blocks
  for (let i = 0; i < 8; i++) {
    const col = i < 4 ? P.cyan : P.lightCyan;
    g.gradRect([rqX[i] - 36, rqY - 22, 72, 46], P.blue, col, {
      dir: 'y',
      line: col,
      st: 1.5,
      a: env * mix(0.6, 0.95, tStatic),
      main: true,
    });
    g.tex(`Q_{${i + 1}}`, rqX[i], rqY + 2, 21, 'formula', {color: P.white, a: env, write: 1});
  }

  for (let s = 0; s < 2; s++) {
    g.gradRect([rkvX[s] - 148, rkvY - 32, 296, 66], P.gold, P.green, {
      dir: 'x',
      line: P.gold,
      st: 1.8,
      a: env * 0.95,
      glow: 8 * tGpu,
      main: true,
    });
    g.tex(`\\text{Local } (K_{${s + 1}},\\,V_{${s + 1}})`, rkvX[s], rkvY + 2, 24, 'formula', {
      color: P.bg,
      a: env,
      write: 1,
    });
  }

  // Zero cross-GPU KV traffic isolation barrier
  if (tZero > 0.01) {
    g.line([1345, 200, 1345, 740], P.green, 2.8, env * tZero * 0.88, false, false, true, 10);
    safeText(g, 'GPU Shard Locality · 0 Cross-Card KV', 1345, 804, 24, 'anchor', {
      color: P.green,
      a: env * tZero,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// s18: 1 / sqrt(d_h) Scaling Derivation — Live Gaussian Variance + Softmax Saturation
// ---------------------------------------------------------------------------
export function s18_sqrt_dh_scaling_derivation(g: Stage, b: Clock): void {
  const enter = b.intro(0.45);
  const exit = b.exit(0.35);
  const env = enter * exit;

  const tRev = on(b, 'revisit_c', 44);
  const tInner = on(b, 'inner_prod', 44);
  const tVar = on(b, 'var_dh', 130); // smooth sweep d_h: 16 -> 64 -> 256
  const tDiv = on(b, 'divide_sqrt', 68);

  // --- TOP ALGEBRAIC BAND (y = 84..216, clean horizontal spacing, zero overlap) ---
  g.tex(`\\frac{\\textcolor{${P.cyan}}{Q}\\,\\textcolor{${P.gold}}{K}^\\top}{\\textcolor{${P.gold}}{c}}`, 255, 132, 40, 'formula', {
    a: env * tRev,
    write: on(b, 'revisit_c', 44),
    glow: 8 * tRev,
  });

  g.tex(`\\textcolor{${P.cyan}}{a} \\cdot \\textcolor{${P.gold}}{b} = \\sum_{i=1}^{d_h} a_i b_i, \\quad a_i, b_i \\sim \\pm 1`, 810, 132, 32, 'formula', {
    a: env * tInner,
    write: on(b, 'inner_prod', 44),
  });

  // Rightmost equation swaps cleanly via phaseSwap from Var = d_h -> c = sqrt(d_h)
  const [varOutA, sqrtInA] = phaseSwap(tDiv);
  const varStartA = on(b, 'var_dh', 44);
  if (varOutA * varStartA > 0.01) {
    g.tex(`\\mathrm{Var}(a \\cdot b) = \\textcolor{${P.coral}}{d_h}`, 1525, 132, 34, 'formula', {
      a: env * varStartA * varOutA,
      write: on(b, 'var_dh', 44),
      glow: 8,
    });
  }
  if (sqrtInA > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{c = \\sqrt{d_h}} \\;\\Rightarrow\\; \\mathrm{Var}\\!\\left(\\frac{a \\cdot b}{c}\\right) = \\textcolor{${P.green}}{1}`, 1490, 132, 32, 'formula', {
      a: env * sqrtInA,
      write: on(b, 'divide_sqrt', 48),
      glow: 10,
    });
  }

  // --- LIVE CONTINUOUS PARAMETERS ---
  // d_h sweeps smoothly 16 -> 64 -> 256 in log2 space (4 -> 6 -> 8) during tVar
  const log2Dh = mix(4, 8, tVar); // 2^4 = 16 .. 2^8 = 256
  const dh = Math.pow(2, log2Dh);
  const rawSigma = Math.sqrt(dh); // 4 .. 16
  // Effective logit standard deviation: expands 4 -> 16 during tVar, then snaps smoothly to 1.0 on tDiv!
  const effSigma = mix(rawSigma, 1.0, tDiv);

  // =========================================================================
  // LOWER-LEFT PANEL: Gaussian Density of Dot-Product Logits
  // =========================================================================
  const axG = createAxes2D({
    x0: 120,
    y0: 758,
    x1: 1020,
    y1: 300,
    xRange: [-28, 28],
    yRange: [0, 1.1],
  });
  drawAxes2D(g, axG, {
    a: env * 0.92,
    gridAlpha: 0.14,
    xTicks: [-24, -16, -8, 0, 8, 16, 24],
    yTicks: [],
    axisColor: P.gloss,
    main: true,
  });

  // Reference unit Gaussian ghost outline (always subtle dotted cyan so viewer sees the target O(1) width)
  const unitGauss = (z: number) => Math.exp(-0.5 * z * z);
  drawCurve2D(g, axG, unitGauss, {
    color: P.lightCyan,
    st: 2.0,
    a: env * 0.34,
    dashed: true,
    glow: 0,
    main: false,
  });

  // Active Gaussian bell curve (peak scaled so area & visual drop read vividly, crossfading coral -> green on tDiv)
  const peakAmp = mix(1.0, 0.34, ease((effSigma - 1) / 15));
  const activeGauss = (z: number) => peakAmp * Math.exp(-0.5 * Math.pow(z / effSigma, 2));
  const [rawColA, scaledColA] = crossfade(tDiv);
  if (rawColA > 0.01) {
    drawCurve2D(g, axG, activeGauss, {
      color: P.coral,
      st: 4.0,
      a: env * rawColA,
      glow: 12,
      steps: 120,
    });
  }
  if (scaledColA > 0.01) {
    drawCurve2D(g, axG, activeGauss, {
      color: P.green,
      st: 4.0,
      a: env * scaledColA,
      glow: 14,
      steps: 120,
    });
  }

  // +/- sigma spread markers on the horizontal axis
  const sigPxL = axG.px(-effSigma);
  const sigPxR = axG.px(effSigma);
  const sigY = axG.py(activeGauss(effSigma));
  g.line([sigPxL, axG.y0, sigPxL, sigY], P.gold, 2.0, env * 0.85, false, false, true);
  g.line([sigPxR, axG.y0, sigPxR, sigY], P.gold, 2.0, env * 0.85, false, false, true);
  g.line([sigPxL, sigY, sigPxR, sigY], P.gold, 2.2, env * 0.9, false, false, false, 6);

  // Live numeric readout above Gaussian plot
  const dhDisplay = Math.round(dh);
  safeText(g, `d = ${dhDisplay}   |   std = ${effSigma.toFixed(1)}`, 570, 268, 25, 'number', {
    color: P.gold,
    a: env,
    font: 'mono',
  });
  safeText(g, 'Logit Distribution', 570, 822, 23, 'gloss', {color: P.gloss, a: env * 0.92});

  // =========================================================================
  // LOWER-RIGHT PANEL: Companion Softmax Saturation Bar Chart (6 keys)
  // =========================================================================
  const axS = createAxes2D({
    x0: 1150,
    y0: 758,
    x1: 1820,
    y1: 300,
    xRange: [0, 6],
    yRange: [0, 1.08],
  });
  drawAxes2D(g, axS, {
    a: env * 0.92,
    gridAlpha: 0.14,
    yTicks: [0.25, 0.5, 0.75, 1.0],
    yFmt: v => v.toFixed(2),
    axisColor: P.gloss,
    main: true,
  });

  // Fixed realistic base unit-variance logits -> multiplied by effSigma!
  const baseLogits = [-0.45, 0.25, 1.15, 0.55, -0.20, 0.10];
  const scaledLogits = baseLogits.map(v => v * effSigma);
  const probs = softmax(scaledLogits);

  for (let i = 0; i < 6; i++) {
    const bx = axS.px(i + 0.18);
    const bw = (axS.x1 - axS.x0) / 6 - 24;
    const byTop = axS.py(probs[i]);
    const bh = Math.max(4, axS.y0 - byTop);
    const isPeak = i === 2;

    // Dual-layer color crossfade (coral saturation -> cyan/green healthy distribution)
    const satLevel = ease((effSigma - 1.4) / 6);
    const [okA, satA] = crossfade(satLevel);
    if (okA > 0.01) {
      g.gradRect([bx, byTop, bw, bh], P.blue, isPeak ? P.green : P.cyan, {
        dir: 'y',
        line: isPeak ? P.green : P.lightCyan,
        st: 1.6,
        a: env * okA * 0.94,
        glow: isPeak ? 10 : 4,
        main: true,
      });
    }
    if (satA > 0.01) {
      g.gradRect([bx, byTop, bw, bh], P.orange, isPeak ? P.coral : P.gold, {
        dir: 'y',
        line: isPeak ? P.coral : P.gold,
        st: 1.6,
        a: env * satA * 0.94,
        glow: isPeak ? 14 : 2,
        main: true,
      });
    }
    g.tex(`k_{${i + 1}}`, bx + bw * 0.5, axS.y0 + 28, 22, 'formula', {color: P.gloss, a: env, write: 1});
  }

  // Smooth status callout above Softmax bars (crossfaded via phaseSwap)
  const [satTextA, balTextA] = phaseSwap(tDiv);
  const showSat = ease((effSigma - 2.5) / 5);
  if (satTextA * showSat > 0.01) {
    safeText(g, 'One-Hot Saturation', 1485, 268, 25, 'anchor', {
      color: P.coral,
      a: env * satTextA * showSat,
      weight: 700,
    });
  }
  if (balTextA > 0.01) {
    safeText(g, 'Smooth Softmax Weights', 1485, 268, 25, 'anchor', {
      color: P.green,
      a: env * balTextA,
      weight: 700,
    });
  }
  safeText(g, 'Softmax Output', 1485, 822, 23, 'gloss', {color: P.gloss, a: env * 0.92});
}

// ---------------------------------------------------------------------------
// s19: Scaling as Empirical Heuristic — Dual 3D Unit Spheres (Isotropic vs Semantic Cone)
// ---------------------------------------------------------------------------
export function s19_scaling_as_empirical_heuristic(g: Stage, b: Clock): void {
  const enter = b.intro(0.45);
  const exit = b.exit(0.35);
  const env = enter * exit;

  const tIndep = on(b, 'indep_assume', 48);
  const tAlign = on(b, 'trained_align', 72);
  const tFocus = on(b, 'focus', 48);
  const tComp = on(b, 'competing_theory', 44);
  const tArc = on(b, 'heuristic_arc', 56);

  // Deterministic locked 3D cameras for left and right unit spheres (zero idle oscillation!)
  const camLeft = makeCam3D({yaw: -0.58, pitch: 0.30, dist: 5.2, cx: 480, cy: 360, scale: 820});
  const camRight = makeCam3D({yaw: -0.58, pitch: 0.30, dist: 5.2, cx: 1440, cy: 360, scale: 820});

  const R = 1.28;
  drawWireSphere3D(g, camLeft, R, env * mix(0.45, 0.95, tIndep), {color: P.axis, eqColor: P.blue, main: true});
  drawWireSphere3D(g, camRight, R, env * mix(0.25, 0.95, tAlign), {color: P.axis, eqColor: P.gold, main: true});

  // Deterministic isotropic unit directions on the sphere
  const isoDirs: readonly Vec3[] = [
    [0.82, 0.42, 0.38],
    [-0.75, 0.50, 0.43],
    [0.25, -0.88, 0.40],
    [-0.45, -0.35, 0.82],
    [0.60, -0.38, -0.70],
    [-0.80, -0.46, -0.38],
    [0.18, 0.92, -0.35],
    [-0.32, 0.65, -0.68],
    [0.88, -0.15, 0.45],
    [-0.12, -0.72, -0.68],
    [0.52, 0.68, -0.51],
    [-0.64, 0.18, -0.75],
  ];

  // Semantic alignment axis on right sphere
  const coneAxis: Vec3 = [0.64, 0.28, 0.71];
  const coneOffsets: readonly Vec3[] = [
    [0.84, 0.22, 0.49],
    [0.52, 0.48, 0.70],
    [0.72, 0.08, 0.68],
    [0.44, 0.24, 0.86],
    [0.76, 0.42, 0.50],
    [0.58, 0.12, 0.80],
    [0.68, 0.36, 0.64],
    [0.48, 0.38, 0.79],
    [0.80, 0.18, 0.57],
    [0.54, 0.28, 0.79],
    [0.66, 0.46, 0.59],
    [0.60, 0.20, 0.77],
  ];

  // Left sphere: isotropic random q (cyan) and k (gold) vectors
  for (let i = 0; i < isoDirs.length; i++) {
    const d = isoDirs[i];
    const col = i % 2 === 0 ? P.cyan : P.gold;
    drawArrow3D(g, camLeft, [d[0] * R, d[1] * R, d[2] * R], col, env * mix(0.4, 0.92, tIndep), {
      st: 2.4,
      t: mix(0.5, 1, tIndep),
      glow: 6,
    });
  }

  // Right sphere: translucent semantic alignment cone surface + vectors rotating into the cone!
  if (tFocus > 0.01) {
    // Parametric cone around coneAxis using orthonormal basis (u1, u2)
    const u1: Vec3 = [-0.40, 0.91, 0.0];
    const u2: Vec3 = [-0.64, -0.28, 0.71];
    const coneRad = 0.42;
    drawSurface3D(
      g,
      camRight,
      (u, v) => {
        const s = u * R;
        const r = u * coneRad * R;
        const ca = Math.cos(v);
        const sa = Math.sin(v);
        return [
          coneAxis[0] * s + (u1[0] * ca + u2[0] * sa) * r,
          coneAxis[1] * s + (u1[1] * ca + u2[1] * sa) * r,
          coneAxis[2] * s + (u1[2] * ca + u2[2] * sa) * r,
        ];
      },
      [0.05, 1.0],
      [0, Math.PI * 2],
      {
        nu: 8,
        nv: 18,
        color: P.coral,
        color2: P.gold,
        wireColor: P.gold,
        wireSt: 0.7,
        a: env * tFocus * 0.28,
        main: false,
      },
    );
  }

  for (let i = 0; i < isoDirs.length; i++) {
    const dir = nlerp3(isoDirs[i], coneOffsets[i], tAlign);
    const col = i % 2 === 0 ? P.cyan : P.gold;
    drawArrow3D(g, camRight, [dir[0] * R, dir[1] * R, dir[2] * R], col, env * mix(0.25, 0.95, tAlign), {
      st: 2.6,
      t: 1,
      glow: 8 * tFocus,
    });
  }

  // Top & mid labels for the two spheres
  safeText(g, 'Independent Random', 480, 96, 28, 'anchor', {color: P.cyan, a: env * mix(0.5, 1, tIndep), weight: 700});
  g.tex(`a \\perp b \\;\\Rightarrow\\; O(\\textcolor{${P.cyan}}{\\sqrt{d_h}})`, 480, 586, 30, 'formula', {
    a: env * mix(0.45, 1, tIndep),
    write: 1,
  });

  safeText(g, 'Trained Semantic Cones', 1440, 96, 28, 'anchor', {
    color: P.gold,
    a: env * mix(0.3, 1, tAlign),
    weight: 700,
  });
  g.tex(`q \\parallel k \\;\\Rightarrow\\; O(\\textcolor{${P.coral}}{d_h}) \\; \\text{Risk}`, 1440, 586, 30, 'formula', {
    a: env * tFocus,
    write: on(b, 'focus', 44),
  });

  // Center scaling comparison
  if (tComp > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{\\sqrt{d_h}} \\quad \\text{vs} \\quad \\textcolor{${P.coral}}{d_h}`, 960, 360, 34, 'formula', {
      a: env * tComp,
      write: on(b, 'competing_theory', 44),
      glow: 8,
    });
  }

  // --- LOWER EQUILIBRIUM ARC: Theoretical Heuristic <-> Empirical Verification ---
  if (tArc > 0.01) {
    const arcA = env * tArc;
    const p0: Point = [360, 742];
    const p1: Point = [1560, 742];
    g.bezier(p0, [680, 650], [1240, 650], p1, P.gold, {
      st: 3.4,
      a: arcA * 0.92,
      t: tArc,
      glow: 10,
      main: true,
    });
    drawGlowDot(g, p0[0], p0[1], 8, P.cyan, {a: arcA, glow: 10});
    drawGlowDot(g, p1[0], p1[1], 8, P.green, {a: arcA, glow: 10});
    drawRing(g, 960, 673, 14, P.gold, {st: 2.6, a: arcA, glow: 12});
    g.dot(960, 673, 5, P.white, arcA);

    safeText(g, 'Theoretical Heuristic', 360, 792, 24, 'anchor', {color: P.cyan, a: arcA, weight: 700});
    safeText(g, 'Stable Optimization', 960, 728, 23, 'gloss', {color: P.gold, a: arcA});
    safeText(g, 'Empirical Verification', 1560, 792, 24, 'anchor', {color: P.green, a: arcA, weight: 700});
  }
}

// ---------------------------------------------------------------------------
// s20: Contextual QKV Ladder & Act 2 -> Act 3 Compute Pivot (O(T^2) Wall)
// ---------------------------------------------------------------------------
export function s20_contextual_qkv_and_compute_pivot(g: Stage, b: Clock): void {
  const enter = b.intro(0.45);
  const exit = b.exit(0.35);
  const env = enter * exit;

  const tIso = on(b, 'isolated_q', 44);
  const tEmb = on(b, 'bottom_emb', 44);
  const tAsc = on(b, 'ascend_layers', 68);
  const tCtx = on(b, 'contextual_qk', 52);
  const tSolved = on(b, 'gqa_solved', 52);
  const tWall = on(b, 't2_wall', 64);

  // =========================================================================
  // LEFT / CENTER: Vertical Multi-Layer Transformer Token Ladder (Layer 0 -> L)
  // Expands majestically across the center stage, then glides left as T^2 wall enters!
  // =========================================================================
  const ladderCenter = mix(980, 585, tSolved);
  const colStep = mix(240, 160, tSolved);
  const tokens = ['The', 'quick', 'brown', 'fox', 'leaps'];
  const tokCols = [P.cyan, P.lightCyan, P.gold, P.green, P.purple];
  const colXs = [-2, -1, 0, 1, 2].map(k => ladderCenter + k * colStep);
  const layerYs = [752, 566, 380, 194]; // Layer 0 (bottom) -> Layer 1 -> Layer 2 -> Layer L (top)
  const layerNames = ['Layer 0', 'Layer 1', 'Layer 2', 'Layer L'];

  // Layer horizontal rails & left labels
  for (let l = 0; l < 4; l++) {
    const la = l === 0 ? env * mix(0.4, 1, tIso) : env * ease((tAsc - (l - 1) * 0.22) / 0.45);
    if (la <= 0.01) continue;
    safeText(g, layerNames[l], colXs[0] - 88, layerYs[l], 22, 'anchor', {
      color: l === 3 ? P.gold : P.gloss,
      a: la,
      align: 'right',
      weight: l === 3 ? 700 : 400,
    });
    g.line([colXs[0] - 58, layerYs[l], colXs[4] + 58, layerYs[l]], P.axis, 1.2, la * 0.32, false, false);
  }

  // Vertical residual FFN streams between layers
  for (let i = 0; i < 5; i++) {
    const x = colXs[i];
    // Layer 0 -> 1
    if (tEmb > 0.01) {
      g.line([x, layerYs[0] - 24, x, mix(layerYs[0] - 24, layerYs[1] + 24, tEmb)], tokCols[i], 2.2, env * tEmb * 0.65, true);
    }
    // Layer 1 -> 2 -> L
    for (let l = 1; l < 3; l++) {
      const segT = ease((tAsc - (l - 1) * 0.28) / 0.45);
      if (segT > 0.01) {
        g.line(
          [x, layerYs[l] - 24, x, mix(layerYs[l] - 24, layerYs[l + 1] + 24, segT)],
          P.lightCyan,
          2.0,
          env * segT * 0.55,
          true,
        );
      }
    }
  }

  // Curved Attention context-mixing arcs between neighboring tokens (Layer 0->1, 1->2, 2->L)
  if (tAsc > 0.05) {
    // Layer 0 -> 1: local neighbor mixing
    const a1 = env * ease(tAsc / 0.45);
    for (let i = 0; i < 4; i++) {
      const p0: Point = [colXs[i], layerYs[0] - 22];
      const p1: Point = [colXs[i + 1], layerYs[1] + 22];
      g.bezier(p0, [colXs[i], 658], [colXs[i + 1], 658], p1, P.cyan, {st: 2.0, a: a1 * 0.72, glow: 4});
    }
    // Layer 1 -> 2: 2-hop wider context arcs
    const a2 = env * ease((tAsc - 0.25) / 0.45);
    if (a2 > 0.01) {
      for (let i = 0; i < 3; i++) {
        const p0: Point = [colXs[i], layerYs[1] - 22];
        const p1: Point = [colXs[i + 2], layerYs[2] + 22];
        g.bezier(p0, [colXs[i + 1], 470], [colXs[i + 1], 470], p1, P.gold, {st: 2.1, a: a2 * 0.74, glow: 6});
      }
    }
    // Layer 2 -> L: full phrase synthesis arcs into contextualized h_t
    const a3 = env * ease((tAsc - 0.48) / 0.45);
    if (a3 > 0.01) {
      for (let i = 0; i < 5; i++) {
        for (let j = i + 1; j < 5; j++) {
          if (j - i > 2) continue;
          const p0: Point = [colXs[i], layerYs[2] - 22];
          const p1: Point = [colXs[j], layerYs[3] + 22];
          g.bezier(p0, [mix(p0[0], p1[0], 0.3), 286], [mix(p0[0], p1[0], 0.7), 286], p1, P.green, {
            st: 1.8,
            a: a3 * 0.56,
            glow: 4,
          });
        }
      }
    }
  }

  // Draw token & hidden-state nodes at each layer
  for (let i = 0; i < 5; i++) {
    const x = colXs[i];
    // Layer 0: isolated single-word embedding node
    g.gradRect([x - 52, layerYs[0] - 22, 104, 44], tokCols[i], P.blue, {
      dir: 'x',
      line: tokCols[i],
      st: 1.6,
      a: env * mix(0.45, 0.95, tIso),
      main: true,
    });
    safeText(g, tokens[i], x, layerYs[0] + 1, 21, 'anchor', {color: P.bg, a: env * mix(0.45, 1, tIso), weight: 700});

    // Layer 1 & Layer 2 intermediate hidden nodes
    for (let l = 1; l <= 2; l++) {
      const la = env * ease((tAsc - (l - 1) * 0.25) / 0.4);
      if (la > 0.01) {
        g.gradRect([x - 42, layerYs[l] - 18, 84, 36], P.blue, l === 1 ? P.cyan : P.gold, {
          dir: 'x',
          line: l === 1 ? P.lightCyan : P.gold,
          st: 1.5,
          a: la * 0.9,
          main: true,
        });
        g.tex(`h_{${i + 1}}^{(${l})}`, x, layerYs[l] + 1, 20, 'formula', {color: P.white, a: la, write: 1});
      }
    }

    // Layer L: rich contextualized hidden state projecting contextual Q & K
    const lTopA = env * ease((tAsc - 0.52) / 0.42);
    if (lTopA > 0.01) {
      g.gradRect([x - 48, layerYs[3] - 22, 96, 44], P.gold, P.green, {
        dir: 'x',
        line: P.gold,
        st: 2.0,
        a: lTopA * 0.95,
        glow: 10 * tCtx,
        main: true,
      });
      g.tex(`h_{${i + 1}}^{(L)}`, x, layerYs[3] + 1, 21, 'formula', {color: P.bg, a: lTopA, write: 1});

      // Contextual q_t, k_t projection vectors rising cleanly above Layer L
      if (tCtx > 0.01) {
        g.line([x - 16, layerYs[3] - 24, x - 26, layerYs[3] - 64], P.cyan, 2.4, env * tCtx, true, false, false, 6);
        g.line([x + 16, layerYs[3] - 24, x + 26, layerYs[3] - 64], P.gold, 2.4, env * tCtx, true, false, false, 6);
      }
    }
  }

  // Contextualized Q & K top label above ladder
  safeText(g, 'Contextualized Q & K', colXs[2], 88, 28, 'anchor', {
    color: P.cyan,
    a: env * mix(0.25, 1, tCtx),
    weight: 700,
  });

  // =========================================================================
  // RIGHT ZONE (x = 1130..1800): Looming T x T Quadratic Compute Wall (Act 3 Bridge)
  // =========================================================================
  const wallA = env * tWall;
  if (wallA > 0.01) {
    // Clean divider separating solved KV memory from next T^2 compute wall
    g.line([1046, 108, 1046, 822], P.axis, 1.4, wallA * 0.45, false, false);

    const gridX = 1170;
    const gridY = 212;
    const gridN = 10;
    const cell = 56;
    const gridSize = gridN * cell;

    // Outer T x T matrix frame
    g.rect([gridX, gridY, gridSize, gridSize], P.orange, 2.2, wallA * 0.85, true, false, 8);

    // Lower-triangular causal attention cells fill smoothly row by row
    for (let r = 0; r < gridN; r++) {
      const rowProg = ease((tWall * 1.25 - r * 0.075) / 0.32);
      if (rowProg <= 0.01) continue;
      for (let c = 0; c <= r; c++) {
        const isDiag = r === c;
        const cx = gridX + c * cell + 4;
        const cy = gridY + r * cell + 4;
        g.gradRect([cx, cy, cell - 8, cell - 8], isDiag ? P.gold : P.orange, P.coral, {
          dir: 'x',
          line: isDiag ? P.gold : P.coral,
          st: 1.0,
          a: wallA * rowProg * (isDiag ? 0.92 : 0.72),
          glow: isDiag ? 6 : 0,
          main: true,
        });
      }
    }

    // Sequence length T arrows along top & left of matrix
    g.line([gridX, gridY - 22, gridX + gridSize, gridY - 22], P.coral, 2.2, wallA, true, false);
    g.tex(`T`, gridX + gridSize * 0.5, gridY - 46, 28, 'formula', {color: P.coral, a: wallA, write: 1});
    g.line([gridX - 24, gridY, gridX - 24, gridY + gridSize], P.coral, 2.2, wallA, true, false);
    g.tex(`T`, gridX - 48, gridY + gridSize * 0.5, 28, 'formula', {color: P.coral, a: wallA, write: 1});

    // Hero O(T^2) Compute formula
    g.tex(`O(\\textcolor{${P.coral}}{T^2}) \\; \\text{Compute}`, gridX + gridSize * 0.5, 110, 36, 'formula', {
      a: wallA,
      write: on(b, 't2_wall', 48),
      glow: 10,
    });
    safeText(g, 'Quadratic Attention Wall', gridX + gridSize * 0.5, 816, 24, 'anchor', {
      color: P.coral,
      a: wallA,
      weight: 700,
    });
  }
}
