// MOPD Scenes 1-3: Scale-In MOPD, Sampled-Token Supervision (Eq 32-34), Expert Routing & 4 Signals.
// Pure 3Blue1Brown aesthetic: matte vector geometry on pure #000000 black, glow=0, zero cards/headers.
import {
  Clock,
  P,
  Stage,
  XY,
  arc,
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
  ink,
  matteBox,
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

  // Left: 28 crisp matte trajectory points on 3 concentric quiet orbital rings.
  const cx = 438;
  const cy = 468;
  const rings = [
    {n: 12, rx: 196, ry: 222, speed: 0.0042, phase: 0.1},
    {n: 10, rx: 136, ry: 154, speed: -0.0056, phase: 0.6},
    {n: 6, rx: 76, ry: 86, speed: 0.0072, phase: 1.2},
  ];
  const orbitT = ramp(f, 24, 54);
  const mergeT = ramp(f, 438, 120);
  const streamT = ramp(f, 720, 84);
  const mopdHi = ramp(f, 1134, 48);
  const chalT = ramp(f, 1830, 56);

  // Quiet orbital hairlines.
  for (let rIdx = 0; rIdx < rings.length; rIdx++) {
    const r = rings[rIdx];
    const pts: XY[] = Array.from({length: 65}, (_, k) => {
      const q = (k / 64) * Math.PI * 2;
      return [cx + r.rx * Math.cos(q), cy + r.ry * Math.sin(q)];
    });
    g.path(pts, P.axis, 1, intro * orbitT * (rIdx === 0 ? 0.30 : 0.22), rIdx === 0);
  }
  ink(g, '28 Experts', cx, cy + 254, 24, intro * orbitT * 0.88, P.gloss, 'center', 'anchor');

  // Center matte prism (x = 856..1016, y = 342..594).
  const prismPts: XY[] = [
    [856, 342],
    [1016, 468],
    [856, 594],
  ];
  const prismA = intro * ramp(f, 380, 64);

  // 28 orbiting dots + delicate converging filaments into prism left face.
  let idx = 0;
  for (const r of rings) {
    for (let i = 0; i < r.n; i++) {
      const angle = r.phase + (i / r.n) * Math.PI * 2 + f * r.speed;
      const px = cx + r.rx * Math.cos(angle);
      const py = cy + r.ry * Math.sin(angle);
      const color = EXPERT_COLORS[idx % EXPERT_COLORS.length];
      const dotIn = ramp(f, 24 + idx * 4, 28);
      const targetY = mix(364, 572, idx / 27);
      const [p0, c1, c2, p1] = sCtlH([px, py], [856, targetY]);
      const filamentAlpha = intro * mergeT * mix(0.24, 0.38, mopdHi);
      if (mergeT > 0.005) {
        g.bezier(p0, c1, c2, p1, color, {st: 1.25, a: filamentAlpha, t: mergeT, main: idx === 0 || idx === 27});
        if (idx % 3 === 0 && mergeT > 0.45) {
          const u = cycle(f, 110 + (idx % 5) * 14, idx / 28);
          pulseDot(g, bezPath(p0, c1, c2, p1, 20), u, color, intro * mergeT * 0.9, 4.2);
        }
      }
      matteDot(g, px, py, 6.4, color, intro * dotIn, {ring: P.white, ringSt: 1.1, main: idx === 0});
      idx++;
    }
  }

  // Paint matte prism on top of filament endpoints.
  g.poly(prismPts, {
    fill: P.blue,
    line: P.white,
    st: mix(1.6, 2.2, mopdHi),
    a: prismA,
    fillAlpha: mix(0.16, 0.26, mopdHi),
    main: true,
  });
  ink(g, 'MOPD', 908, 468, 25, prismA, P.white, 'center', 'anchor', 700);

  // Right: ONE unified white-bordered MiniMax-M4 stream floating on pure black.
  const streamX = 1016;
  const streamW = 656 * streamT;
  if (streamT > 0.005) {
    matteBox(g, [streamX, 434, streamW, 68], P.cyan, intro * streamT, {
      line: P.white,
      st: 1.8,
      fillAlpha: 0.78,
      main: true,
    });
    // Internal crisp white travelling pulses along the unified stream.
    const streamPath: XY[] = [[streamX + 16, 468], [streamX + Math.max(20, streamW - 16), 468]];
    for (let k = 0; k < 4; k++) {
      pulseDot(g, streamPath, cycle(f, 84, k * 0.25), P.white, intro * streamT * 0.85, 4.8);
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
      {x: 470, en: 'Routing', zh: '路由与梯度占比', active: act1, color: P.gold},
      {x: 960, en: 'Horizon Bias', zh: '长程成本与尾偏置', active: act2, color: P.orange},
      {x: 1450, en: 'Instability', zh: '多师优化震荡', active: act3, color: P.coral},
    ];
    for (const item of tensions) {
      const a = intro * chalT * dimTo(item.active, 0.34);
      const d = 6;
      const diamond: XY[] = [
        [item.x, 756 - d],
        [item.x + d, 756],
        [item.x, 756 + d],
        [item.x - d, 756],
      ];
      g.poly(diamond, {fill: item.color, line: P.white, st: 1, a, fillAlpha: 0.9, main: false});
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
      // Smooth dual-layer crossfade from raw cyan/coral to gold-capped clipped advantage, with spotlight dim on non-outliers.
      const baseColor = raw >= 0 ? P.cyan : P.coral;
      const nonOutlierDim = exceeds ? 1 : mix(1, 0.42, clipSpot);
      matteBox(g, [cx - barW / 2, by, barW, barH], baseColor, intro * barIn * nonOutlierDim * mix(1, exceeds ? 0.24 : 0.88, clipMorph), {
        line: P.white,
        st: 1.2,
        fillAlpha: 0.84,
        main: true,
      });
      if (exceeds && clipMorph > 0.01) {
        matteBox(g, [cx - barW / 2, by, barW, barH], P.gold, intro * barIn * clipMorph, {
          line: P.white,
          st: 1.4,
          fillAlpha: 0.86,
          main: false,
        });
      }
    }

    // Crisp sampled token tile along bottom (like p2_10.png).
    g.rect([cx - tileW / 2, tileY, tileW, 42], P.lightCyan, 1.2, intro * tokIn * 0.82, true);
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
    {name: 'Code', color: P.cyan, wTop: 0.22, wSkew: 0.38, wBal: 0.25},
    {name: 'Math', color: P.green, wTop: 0.20, wSkew: 0.11, wBal: 0.21},
    {name: 'Agent', color: P.gold, wTop: 0.22, wSkew: 0.28, wBal: 0.22},
    {name: 'Tool', color: P.purple, wTop: 0.18, wSkew: 0.08, wBal: 0.17},
    {name: 'Chat', color: P.blue, wTop: 0.18, wSkew: 0.15, wBal: 0.15},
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

    // Translucent matte ribbon connecting top segment to bottom segment (zero glow).
    if (botT > 0.005) {
      g.zoomRibbon([topCur, topCur + w0, topY + barH], [botCur, botCur + w1, botY], d.color, {
        line: d.color,
        st: 1.2,
        a: intro * botT * 0.72,
        fillAlpha: 0.20,
        t: botT,
        main: false,
      });
    }

    // Top matte proportion segment (p1_14.png style: solid matte + crisp 1.25px white edge).
    matteBox(g, [topCur, topY, w0, barH], d.color, intro * topT, {
      line: P.white,
      st: 1.4,
      fillAlpha: 0.84,
      main: true,
    });
    ink(g, d.name, topCur + w0 * 0.5, topY + barH * 0.5, 22, intro * topT, P.bg, 'center', 'anchor', 700);

    // Bottom matte proportion segment.
    if (botT > 0.005) {
      matteBox(g, [botCur, botY, w1, barH], d.color, intro * botT, {
        line: P.white,
        st: 1.4,
        fillAlpha: 0.86,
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
