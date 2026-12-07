// MOPD Scenes 1-3: Scale-In MOPD (3D Converging Funnel), Sampled-Token Supervision (Eq 32-34), Expert Routing & 4 Signals.
// Refined 3Blue1Brown Cinema: smooth adjacent-hue gradients + signature 3D depth on #000000, zero rect/text glow, zero cards/headers.
import {drawCurve3D, drawGrid3D, drawSurface3D, makeCam3D, type Vec3} from '../../cinema3d';
import {
  Clock,
  P,
  Stage,
  XY,
  axisL,
  bezPath,
  braceH,
  cite,
  clamp,
  col,
  crossOut,
  cycle,
  dimTo,
  ease,
  gradBox,
  ink,
  matteDot,
  miniDial,
  miniPie,
  mix,
  mono,
  pulseDot,
  ramp,
  sCtlH,
  surround,
} from './kit';

const EXPERT_COLORS = [P.cyan, P.green, P.gold, P.purple, P.blue, P.orange, P.lightCyan, P.pink] as const;

// ── s01: scale_in_mopd_concept (2531f, stableFrames=[1227, 2152]) ───────────
export function scaleInMopdConcept(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.5);

  // Subtle camera breath (gentle zoom on consolidation).
  const camS = mix(1, 1.022, ramp(f, 440, 180) * (1 - 0.5 * ramp(f, 1820, 120)));
  g.camera(camS, 0, mix(0, -10, ramp(f, 1820, 120)), [960, 450]);

  // Top centered mathematical concept (no header bar, no underline, no corner badge).
  const titleA = intro * ramp(f, 16, 36);
  ink(g, '28 Specialists', 696, 102, 34, titleA, P.gold, 'right', 'anchor', 700);
  ink(g, '→', 748, 102, 32, titleA * 0.72, P.gloss, 'center', 'anchor');
  ink(g, 'MOPD', 862, 102, 34, titleA, P.white, 'center', 'anchor', 700);
  ink(g, '→', 976, 102, 32, titleA * 0.72, P.gloss, 'center', 'anchor');
  ink(g, 'MiniMax-M4', 1028, 102, 34, titleA, P.cyan, 'left', 'anchor', 700);
  ink(g, '多师在线策略蒸馏 · 28 专家归一', 960, 146, 22, titleA * 0.65, P.gloss, 'center', 'gloss');

  const orbitT = ramp(f, 24, 54);
  const mergeT = ramp(f, 438, 120);
  const streamT = ramp(f, 720, 84);
  const mopdHi = ramp(f, 1134, 48);
  const chalT = ramp(f, 1830, 56);

  // Left: Signature 3D Converging Specialist Funnel stage (cleanly above y=690, zero label collisions).
  const cam = makeCam3D({
    yaw: -0.50 + 0.055 * Math.sin(f / 260),
    pitch: 0.30,
    dist: 5.8,
    cx: 486,
    cy: 438,
    scale: 675,
  });

  drawGrid3D(g, cam, {
    xRange: [-1.55, 1.55],
    yRange: [-1.22, 1.22],
    z: -1.32,
    stepX: 0.775,
    stepY: 0.61,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * orbitT * 0.22,
    borderAlpha: intro * orbitT * 0.44,
    st: 1.1,
    main: true,
  });

  if (mergeT > 0.005) {
    drawSurface3D(
      g,
      cam,
      (u, v) => {
        const t = (u + 1.38) / 2.86;
        const r = mix(1.30, 0.26, Math.pow(clamp(t), 0.85));
        return [u, r * Math.cos(v), r * Math.sin(v)] as Vec3;
      },
      [-1.38, 1.48],
      [0, 2 * Math.PI],
      {
        nu: 14,
        nv: 18,
        color: P.blue,
        color2: P.lightCyan,
        wireColor: P.lightCyan,
        wireSt: 0.6,
        a: intro * mergeT * 0.26,
        shadeStrength: 0.54,
        main: true,
      },
    );
  }

  // Two crisp 3D orbital rings holding the 28 domain specialists.
  for (const [xOff, rad, colR] of [[-1.44, 1.34, P.cyan], [-0.96, 0.96, P.purple]] as const) {
    const ringPts: Vec3[] = Array.from({length: 49}, (_, k) => {
      const ang = (k / 48) * 2 * Math.PI;
      return [xOff, rad * Math.cos(ang), rad * Math.sin(ang)];
    });
    drawCurve3D(g, cam, ringPts, colR, {st: 1.4, a: intro * orbitT * 0.50, main: xOff < -1.2});
  }
  ink(g, '28 Experts', 466, 718, 24, intro * orbitT * 0.88, P.gloss, 'center', 'anchor');

  // Center jewel-gradient prism (x = 856..1016, y = 342..594).
  const prismPts: XY[] = [
    [856, 342],
    [1016, 468],
    [856, 594],
  ];
  const prismA = intro * ramp(f, 380, 64);

  // 28 depth-sorted 3D orbiting dots + converging filaments into funnel mouth and prism.
  const orbs: {x: number; y: number; depth: number; color: string; a: number; r: number; idx: number}[] = [];
  for (let i = 0; i < 28; i++) {
    const outer = i < 16;
    const localIdx = outer ? i : i - 16;
    const count = outer ? 16 : 12;
    const ang = (localIdx / count) * 2 * Math.PI + f * (outer ? 0.0044 : -0.0058);
    const rad = outer ? 1.34 : 0.96;
    const x3 = outer ? -1.44 : -0.96;
    const pr = cam.project([x3, rad * Math.cos(ang), rad * Math.sin(ang)]);
    if (!pr.visible) continue;
    const dotIn = ramp(f, 24 + i * 3.5, 28);
    orbs.push({
      x: pr.x,
      y: pr.y,
      depth: pr.depth,
      color: EXPERT_COLORS[i % EXPERT_COLORS.length],
      a: intro * dotIn,
      r: outer ? 6.8 : 5.8,
      idx: i,
    });
  }
  orbs.sort((a, c) => c.depth - a.depth);
  const funnelMouth = cam.project([1.50, 0, 0]);

  for (const o of orbs) {
    if (o.a <= 0.004) continue;
    if (mergeT > 0.005 && o.idx % 2 === 0) {
      const targetY = mix(370, 566, o.idx / 27);
      const [p0, c1, c2, p1] = sCtlH([o.x, o.y], [funnelMouth.x, funnelMouth.y]);
      const filamentAlpha = intro * mergeT * mix(0.26, 0.42, mopdHi);
      g.bezier(p0, c1, c2, p1, o.color, {st: 1.25, a: filamentAlpha, t: mergeT, main: o.idx === 0});
      if (o.idx % 4 === 0 && mergeT > 0.45) {
        const u = cycle(f, 96 + (o.idx % 5) * 12, o.idx / 28);
        pulseDot(g, bezPath(p0, c1, c2, p1, 18), u, o.color, intro * mergeT * 0.88, 4.0);
      }
      // Subtle outer fan threads linking funnel mouth into prism face.
      if (o.idx % 4 === 0) {
        const [f0, fc1, fc2, f1] = sCtlH([funnelMouth.x, funnelMouth.y], [856, targetY]);
        g.bezier(f0, fc1, fc2, f1, o.color, {st: 1.25, a: filamentAlpha * 0.9, t: mergeT, main: false});
      }
    }
    matteDot(g, o.x, o.y, o.r, o.color, o.a, {ring: P.white, ringSt: 1.05, main: o.idx === 0});
  }

  // Focused central golden-cyan collector bundle from funnel mouth to MOPD prism.
  if (mergeT > 0.005) {
    for (const [dy, colB, stB] of [[-16, P.lightCyan, 1.5], [0, P.gold, 2.6], [16, P.cyan, 1.5]] as const) {
      const [p0, c1, c2, p1] = sCtlH([funnelMouth.x, funnelMouth.y + dy * 0.35], [856, 468 + dy]);
      g.bezier(p0, c1, c2, p1, colB, {st: stB, a: intro * mergeT * (dy === 0 ? 0.92 : 0.62), t: mergeT, main: dy === 0});
    }
    const coreStream = bezPath([funnelMouth.x, funnelMouth.y], [730, 468], [790, 468], [856, 468], 20);
    for (let k = 0; k < 3; k++) {
      pulseDot(g, coreStream, cycle(f, 58, k / 3), P.gold, intro * mergeT * 0.92, 4.8);
    }
  }

  // Paint jewel-gradient prism on top of filament endpoints.
  g.poly(prismPts, {
    fill: P.blue,
    fill2: P.lightCyan,
    line: P.white,
    st: mix(1.5, 2.0, mopdHi),
    a: prismA,
    fillAlpha: mix(0.24, 0.38, mopdHi),
    main: true,
  });
  ink(g, 'MOPD', 908, 468, 25, prismA, P.white, 'center', 'anchor', 700);

  // Right: ONE unified jewel-gradient MiniMax-M4 stream floating on pure black.
  const streamX = 1016;
  const streamW = 656 * streamT;
  if (streamT > 0.005) {
    gradBox(g, [streamX, 434, streamW, 68], P.blue, P.lightCyan, intro * streamT, {
      dir: 'x',
      line: P.white,
      st: 1.4,
      fillAlpha: 0.88,
      main: true,
    });
    // Internal crisp white travelling pulses along the unified stream.
    const streamPath: XY[] = [[streamX + 16, 468], [streamX + Math.max(20, streamW - 16), 468]];
    for (let k = 0; k < 4; k++) {
      pulseDot(g, streamPath, cycle(f, 84, k * 0.25), P.white, intro * streamT * 0.88, 4.8);
    }
    const labelA = intro * ramp(f, 756, 42);
    ink(g, 'MiniMax-M4', 1344, 398, 32, labelA, P.white, 'center', 'anchor', 700);
    ink(g, '唯一通用模型', 1344, 536, 22, labelA * 0.8, P.gloss, 'center', 'gloss');
  }

  // Bottom: 3 clean floating tension labels (ZERO boxes!) spotlighted in narration order.
  if (chalT > 0.002) {
    g.line([360, 756, 1560, 756], P.axis, 1.1, intro * chalT * 0.34);
    const t1 = ramp(f, 1914, 34);
    const t2 = ramp(f, 2166, 34);
    const t3 = ramp(f, 2370, 34);
    const act1 = t1 * (1 - 0.72 * t2);
    const act2 = t2 * (1 - 0.72 * t3);
    const act3 = t3;
    const tensions = [
      {x: 470, en: 'Routing', zh: '路由与梯度占比', active: act1, color: P.gold, color2: P.orange},
      {x: 960, en: 'Horizon Bias', zh: '长程成本与尾偏置', active: act2, color: P.orange, color2: P.coral},
      {x: 1450, en: 'Instability', zh: '多师优化震荡', active: act3, color: P.coral, color2: P.magenta},
    ];
    for (const item of tensions) {
      const a = intro * chalT * dimTo(item.active, 0.34);
      const d = 6.5;
      const diamond: XY[] = [
        [item.x, 756 - d],
        [item.x + d, 756],
        [item.x, 756 + d],
        [item.x - d, 756],
      ];
      g.poly(diamond, {fill: item.color, fill2: item.color2, line: P.white, st: 1.1, a, fillAlpha: 0.92, main: false});
      ink(g, item.en, item.x, 796, 26, a, item.color, 'center', 'anchor', 700);
      ink(g, item.zh, item.x, 830, 20, a * 0.82, P.gloss, 'center', 'gloss');
    }
  }
}

// ── s02: sampled_token_supervision_eq32_34 (2279f, stableFrames=[1073, 1937]) ─
export function sampledTokenSupervision(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.45);
  cite(g, 'Eq 32–34', intro, 1810, 72);

  // Beats aligned to Cloud STT words (and safe against stableFrames 1073 & 1937).
  const eq32W = ramp(f, 26, 44); // done at 70 << 1073
  const stuT = ramp(f, 448, 56);
  const expSweep = ramp(f, 636, 320); // sweeps across all 12 sampled tokens
  const refuseT = ramp(f, 1068, 42);
  const strike1 = ramp(f, 1110, 32);
  const strike2 = ramp(f, 1210, 32);
  const strike3 = ramp(f, 1365, 32);
  const eq32Focus = ramp(f, 1446, 38) * (1 - ramp(f, 1730, 34));
  const eq33W = ramp(f, 1752, 42); // done at 1794 < 1937
  const eq33T = ramp(f, 1752, 34);
  const clipMorph = ramp(f, 1790, 64);
  const eq34W = ramp(f, 2056, 44); // starts after 1937, done at 2100
  const eq34T = ramp(f, 2056, 34);

  // Spotlight dimming across the three equations as narration walks through them.
  const eq32A = intro * (eq33T > 0.01 ? mix(1, 0.36, eq33T) : 1);
  const eq33A = intro * eq33T * (eq34T > 0.01 ? mix(1, 0.36, eq34T) : 1);
  const eq34A = intro * eq34T;

  // Top floating LaTeX stack (zero boxes, semantic color-linking).
  g.tex(`${col(P.cyan, '\\Delta_t^{(d)}')} = \\log ${col(P.green, '\\pi_{E_d}')}(y_t \\mid x, y_{<t}) - \\log ${col(P.lightCyan, '\\pi_\\theta')}(y_t \\mid x, y_{<t})`, 960, 108, 31, 'formula', {a: eq32A, write: eq32W});
  if (eq32Focus > 0.01) {
    surround(g, [398, 72, 1124, 72], P.cyan, intro * eq32Focus * 0.72, {st: 1.5});
  }

  g.tex(`${col(P.gold, 'A_t^{(d)}')} = \\mathrm{clip}\\!\\left(${col(P.cyan, '\\Delta_t^{(d)}')},\\; -c_A^-,\\; c_A^+\\right)`, 960, 182, 31, 'formula', {a: eq33A, write: eq33W});
  const eq33Focus = eq33T * (1 - ramp(f, 2036, 28));
  if (eq33Focus > 0.01) {
    surround(g, [676, 148, 568, 68], P.gold, intro * eq33Focus * 0.72, {st: 1.5});
  }
  ink(g, 'Zero Norm · Zero Centering', 1495, 182, 20, eq33A * 0.85, P.gold, 'left', 'gloss');

  g.tex(`\\mathcal{L}_{\\mathrm{MOPD}}(\\theta) = -\\mathbb{E}\\!\\left[\\mathrm{sg}\\!\\left(\\min(r_t(\\theta), c)\\right)\\, ${col(P.gold, 'A_t^{(d)}')}\\, \\log ${col(P.lightCyan, '\\pi_\\theta')}(y_t \\mid x, y_{<t})\\right]`, 960, 256, 27, 'formula', {a: eq34A, write: eq34W});

  // Center hero apparatus: live token strip & log-prob gap bars (directly inspired by p2_10.png!).
  const plotX = 250;
  const plotY = 342;
  const plotW = 1420;
  const plotH = 264;
  const zeroY = plotY + plotH * 0.5;
  const clipHiY = zeroY - 76;
  const clipLoY = zeroY + 76;

  axisL(g, [plotX, plotY, plotW, plotH], intro, {gridY: 4, main: true});
  // Zero baseline inside plot.
  g.line([plotX, zeroY, plotX + plotW, zeroY], P.white, 1.2, intro * 0.45, false, true);
  g.tex('\\Delta_t^{(d)}', plotX - 30, plotY + 26, 26, 'formula', {color: P.cyan, a: intro * 0.9, align: 'right'});
  mono(g, '0', plotX - 24, zeroY, 20, intro * 0.6, P.gloss, 'right');

  // Clipping bounds dashed hairlines (fade in cleanly with Eq 33).
  if (clipMorph > 0.005) {
    g.line([plotX, clipHiY, plotX + plotW, clipHiY], P.gold, 1.4, intro * clipMorph * 0.78, false, false, true);
    g.line([plotX, clipLoY, plotX + plotW, clipLoY], P.gold, 1.4, intro * clipMorph * 0.78, false, false, true);
    g.tex('+c_A^+', plotX + plotW + 18, clipHiY, 22, 'formula', {color: P.gold, a: intro * clipMorph, align: 'left'});
    g.tex('-c_A^-', plotX + plotW + 18, clipLoY, 22, 'formula', {color: P.gold, a: intro * clipMorph, align: 'left'});
  }

  // 12 sampled tokens rolled out on-policy by student.
  const tokens = ['def', 'solve', '(', 'grid', '):', 'dp', '=', '[0]', '*', 'n', 'for', 'row'];
  const rawGaps = [0.42, 0.95, 0.24, -0.36, 0.18, 1.18, -0.88, 0.62, -0.28, 0.84, -1.12, 0.52];
  const clipLimit = 0.76;
  const cellW = plotW / tokens.length;
  const tileW = cellW - 22;
  const tileY = plotY + plotH + 22;

  // Expert prefill scanner line stops cleanly ABOVE the token row + gliding 1.5px gold SurroundingRectangle.
  const scanX = plotX + cellW * 0.5 + (plotW - cellW) * expSweep;
  const scanEnv = intro * ramp(f, 628, 22) * (1 - ramp(f, 976, 36));
  if (scanEnv > 0.005) {
    g.line([scanX, plotY - 12, scanX, plotY + plotH + 14], P.green, 1.8, scanEnv * 0.88, false, false, true);
    matteDot(g, scanX, plotY + plotH + 14, 3.4, P.green, scanEnv * 0.9);
    g.tex('E_d', scanX, plotY - 30, 25, 'formula', {color: P.green, a: scanEnv});
    surround(g, [scanX - tileW / 2 - 4, tileY - 4, tileW + 8, 50], P.gold, scanEnv * 0.88, {st: 1.5});
  }

  const clipSpot = clipMorph * (1 - eq34T);
  for (let i = 0; i < tokens.length; i++) {
    const cx = plotX + (i + 0.5) * cellW;
    const tokIn = ease((stuT * 1.15 - i * 0.055) / 0.25);
    const barIn = ease((expSweep * 1.15 - i * 0.075) / 0.18);
    const raw = rawGaps[i];
    const clipped = Math.max(-clipLimit, Math.min(clipLimit, raw));
    const curVal = mix(raw, clipped, clipMorph);
    const exceeds = Math.abs(raw) > clipLimit;

    // Bar height scaled so 1.0 = 100px.
    const barH = Math.abs(curVal) * 100 * barIn;
    const barW = 34;
    if (barH > 1) {
      const by = curVal >= 0 ? zeroY - barH : zeroY;
      // Smooth dual-layer crossfade from luminous cyan/coral to gold-orange clipped advantage, with spotlight dim on non-outliers.
      const baseC1 = raw >= 0 ? P.lightCyan : P.coral;
      const baseC2 = raw >= 0 ? P.blue : P.orange;
      const nonOutlierDim = exceeds ? 1 : mix(1, 0.42, clipSpot);
      gradBox(g, [cx - barW / 2, by, barW, barH], baseC1, baseC2, intro * barIn * nonOutlierDim * mix(1, exceeds ? 0.24 : 0.90, clipMorph), {
        dir: 'y',
        line: P.white,
        st: 1.2,
        fillAlpha: 0.88,
        main: true,
      });
      if (exceeds && clipMorph > 0.01) {
        gradBox(g, [cx - barW / 2, by, barW, barH], P.gold, P.orange, intro * barIn * clipMorph, {
          dir: 'y',
          line: P.white,
          st: 1.35,
          fillAlpha: 0.90,
          main: false,
        });
      }
    }

    // Jewel-tinted sampled token tile along bottom (subtle gradient shimmer + crisp bright border, glow=0).
    gradBox(g, [cx - tileW / 2, tileY, tileW, 42], P.blue, P.lightCyan, intro * tokIn, {
      dir: 'x',
      line: P.lightCyan,
      st: 1.25,
      fillAlpha: 0.22,
      borderAlpha: 0.88,
      main: true,
    });
    mono(g, tokens[i], cx, tileY + 21, 20, intro * tokIn, P.white);

    // Minimalist probability pie under each sampled token (direct homage to p2_10.png).
    const pieFrac = clamp(0.45 + 0.35 * raw);
    miniPie(g, cx, tileY + 72, 14, pieFrac * barIn, raw >= 0 ? P.green : P.coral, intro * barIn * 0.85, {
      ringColor: P.white,
      main: i === 0 || i === tokens.length - 1,
    });
  }

  // Left role anchors flanking the token strip (zero boxes).
  g.tex(`\\{y_i\\} \\sim ${col(P.lightCyan, '\\pi_{\\mathrm{roll}}')}`, 230, plotY + plotH + 43, 21, 'formula', {
    a: intro * stuT * 0.9,
    align: 'right',
  });
  g.tex('E_d\\;\\text{Prefill}', 230, plotY + plotH + 94, 20, 'formula', {
    color: P.green,
    a: intro * ramp(f, 640, 36) * 0.85,
    align: 'right',
  });

  // Bottom refused computations row (clean floating labels struck through cleanly, zero cards!).
  if (refuseT > 0.005) {
    const refused = [
      {x: 470, label: 'Expert Rollouts', w: 196, s: strike1},
      {x: 960, label: 'Full-Vocab Logits', w: 220, s: strike2},
      {x: 1450, label: 'Outcome Rewards', w: 214, s: strike3},
    ];
    for (const r of refused) {
      const a = intro * refuseT * mix(0.84, 0.42, r.s);
      ink(g, r.label, r.x, 822, 23, a, P.gloss, 'center', 'gloss');
      crossOut(g, r.x - r.w / 2, 822, r.x + r.w / 2, 822, P.coral, r.s, intro * refuseT * 0.92);
    }
  }
}

// ── s03: expert_routing_four_signals (2201f, stableFrames=[1014, 1871]) ──────
export function expertRoutingFourSignals(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.45);

  const topT = ramp(f, 24, 48);
  const botT = ramp(f, 520, 62);
  const skewT = ramp(f, 820, 240); // skews through attrition & length differences
  const dialsT = ramp(f, 1420, 62);
  const balT = ramp(f, 1660, 340); // four signals rebalance effective token share

  const domains = [
    {name: 'Code', color: P.blue, color2: P.lightCyan, wTop: 0.22, wSkew: 0.38, wBal: 0.25},
    {name: 'Math', color: P.blue, color2: P.green, wTop: 0.20, wSkew: 0.11, wBal: 0.21},
    {name: 'Agent', color: P.gold, color2: P.orange, wTop: 0.22, wSkew: 0.28, wBal: 0.22},
    {name: 'Tool', color: P.purple, color2: P.magenta, wTop: 0.18, wSkew: 0.08, wBal: 0.17},
    {name: 'Chat', color: P.cyan, color2: P.blue, wTop: 0.18, wSkew: 0.15, wBal: 0.15},
  ];

  // Top centered concise identity floating on pure black (no header bar!).
  // Strictly finish '≠' fade-out (f=1664) a full 12f BEFORE '≈' fades in (f=1676).
  const neqOut = 1 - ramp(f, 1640, 24);
  const approxIn = ramp(f, 1676, 28);
  ink(g, 'Prompt Weight', 782, 88, 30, intro * topT, P.white, 'right', 'anchor', 700);
  ink(g, '≠', 824, 88, 32, intro * botT * neqOut, P.coral, 'center', 'anchor', 700);
  ink(g, '≈', 824, 88, 32, intro * approxIn, P.green, 'center', 'anchor', 700);
  ink(g, 'Effective Token Share', 866, 88, 30, intro * botT, P.cyan, 'left', 'anchor', 700);

  const barX = 260;
  const barW = 1400;
  const topY = 160;
  const barH = 74;
  const botY = 442;

  // Concise Chinese glosses cleanly flanking the two bars (zero middot clutter, extra breathing space).
  ink(g, '采样权重', barX, topY - 22, 21, intro * topT * 0.78, P.gloss, 'left', 'gloss');
  ink(g, '有效梯度占比', barX, botY + barH + 30, 21, intro * botT * 0.84, P.lightCyan, 'left', 'gloss');

  // Compute cumulative x boundaries for top bar & morphing bottom bar.
  let topCur = barX;
  let botCur = barX;
  for (let i = 0; i < domains.length; i++) {
    const d = domains[i];
    const w0 = d.wTop * barW;
    const curShare = mix(mix(d.wTop, d.wSkew, skewT), d.wBal, balT);
    const w1 = curShare * barW;

    // Translucent adjacent-hue gradient ribbon connecting top segment to bottom segment (zero glow).
    if (botT > 0.005) {
      g.zoomRibbon([topCur, topCur + w0, topY + barH], [botCur, botCur + w1, botY], d.color, {
        fill2: d.color2,
        line: d.color2,
        st: 1.2,
        a: intro * botT * 0.74,
        fillAlpha: 0.22,
        t: botT,
        main: false,
      });
    }

    // Top jewel-gradient proportion segment (adjacent-hue gradient + crisp 1.35px white edge).
    gradBox(g, [topCur, topY, w0, barH], d.color, d.color2, intro * topT, {
      dir: 'x',
      line: P.white,
      st: 1.35,
      fillAlpha: 0.90,
      main: true,
    });
    ink(g, d.name, topCur + w0 * 0.5, topY + barH * 0.5, 22, intro * topT, P.bg, 'center', 'anchor', 700);

    // Bottom jewel-gradient proportion segment.
    if (botT > 0.005) {
      gradBox(g, [botCur, botY, w1, barH], d.color, d.color2, intro * botT, {
        dir: 'x',
        line: P.white,
        st: 1.35,
        fillAlpha: 0.90,
        main: true,
      });
      const pct = Math.round(curShare * 100);
      if (w1 > 88) {
        mono(g, `${pct}%`, botCur + w1 * 0.5, botY + barH * 0.5, 22, intro * botT, P.bg, 'center', 700);
      }
    }

    topCur += w0;
    botCur += w1;
  }

  // Subtle attrition/length wave annotations floating between the two bars (y = 338),
  // cleanly fading out BEFORE the 4 calibration dials enter so the frame breathes on velvet black.
  const attrA = intro * skewT * (1 - ramp(f, 1380, 36));
  if (attrA > 0.005) {
    const factors = [
      {x: 420, label: 'Env Failures', t: ramp(f, 822, 34)},
      {x: 780, label: 'Scoring Hiccups', t: ramp(f, 888, 34)},
      {x: 1140, label: 'Truncations & Filter', t: ramp(f, 972, 34)},
      {x: 1490, label: 'Trajectory Length', t: ramp(f, 1068, 34)},
    ];
    for (const fac of factors) {
      const a = attrA * fac.t;
      // Tiny horizontal matte wave ticks indicating distortion.
      g.line([fac.x - 56, 338, fac.x + 56, 338], P.coral, 1.5, a * 0.65, false, false, true);
      ink(g, fac.label, fac.x, 316, 20, a * 0.92, P.coral, 'center', 'gloss');
    }
  }

  // Bottom: 4 minimalist line-art calibration dials floating cleanly on pure black (ZERO boxes!).
  if (dialsT > 0.005) {
    const s1 = ramp(f, 1674, 34);
    const s2 = ramp(f, 1776, 34);
    const s3 = ramp(f, 1908, 34);
    const s4 = ramp(f, 1992, 34);
    const signals = [
      {x: 390, en: 'In-Domain', zh: '域内增益', color: P.cyan, val: 0.84, active: s1 * (1 - 0.7 * s2) + 0.5 * s4},
      {x: 770, en: 'OOD', zh: '域外迁移', color: P.green, val: 0.72, active: s2 * (1 - 0.7 * s3) + 0.5 * s4},
      {x: 1150, en: 'Token Eff', zh: '词元效率', color: P.gold, val: 0.78, active: s3 * (1 - 0.7 * s4) + 0.5 * s4},
      {x: 1530, en: 'Absorption', zh: '吸收预算', color: P.purple, val: 0.68, active: s4},
    ];
    braceH(g, 340, 1580, 588, -1, P.axis, intro * dialsT * 0.45, {depth: 14, st: 1.4});
    for (const sig of signals) {
      const a = intro * dialsT * dimTo(sig.active, 0.36);
      const frac = sig.val * mix(0.25, 1, clamp(sig.active + 0.35 * balT));
      miniDial(g, sig.x, 686, 46, frac, sig.color, a, {main: true});
      mono(g, `${Math.round(frac * 100)}%`, sig.x, 686, 20, a, P.white, 'center', 700);
      ink(g, sig.en, sig.x, 766, 23, a, sig.color, 'center', 'anchor', 700);
      ink(g, sig.zh, sig.x, 798, 20, a * 0.82, P.gloss, 'center', 'gloss');
    }
  }
}
