// Act 3.7–3.12 · Long-horizon OOD context bias, staged horizon expansion, Fig 19, adaptive workflow, flywheel, Forge bridge.
import {drawCurve3D, drawGrid3D, makeCam3D, type Vec3} from '../../cinema3d';
import {
  Clock, Stage, P, arc, bezPath, card, check, clamp, cycle, dial, header, ink, intervals,
  lin, mix, packet, plotCurve, ramp, sCtlH, trace, type XY,
} from './kit';

// ── 3.7 long_horizon_ood_context_bias (2327f, stableFrames: [1090, 1978]) ───
export function longHorizonOodBias(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 32);
  g.camera(mix(1, 1.012, lin(f, 0, b.row.frames)), 0, 0, [960, 450]);

  header(
    g,
    'The Long-Horizon Trap · Out-of-Distribution Context Bias',
    '长程蒸馏陷阱：早期微小分叉滚雪球，长尾打分退化为系统上下文偏置',
    'p. 42 · OOD TAIL',
    P.coral,
    intro,
  );

  const prefT = ramp(f, 486, 120);
  const driftT = ramp(f, 1080, 260);
  const biasT = ramp(f, 1572, 120);
  const barT = ramp(f, 1878, 80);

  // Main Trajectory Tree Container (x=112..1808, y=154..640)
  card(g, [112, 154, 1696, 486], P.cyan, intro, {accent2: P.coral, glassAlpha: 0.12, glow: 6});

  // Left Zone: Aligned Prefix Steps (x=130..730, y=172..620)
  g.glass([130, 174, 598, 444], P.cyan, 0.14 * Math.max(intro * 0.5, prefT));
  ink(g, 'Aligned Prefix Steps · 前缀轨迹对齐', 156, 206, 23, Math.max(intro * 0.6, prefT), P.cyan, 'left', 'anchor', 700);
  ink(g, 'Crisp, actionable log-prob gap', 156, 236, 20, 0.85 * prefT, P.green, 'left');

  // Right Zone: Long Tail OOD Manifold (x=742..1790, y=174..618)
  if (driftT > 0.005) {
    g.glass([742, 174, 1048, 444], P.coral, 0.14 * driftT);
    ink(g, 'Long Tail · Out-of-Distribution Contexts · 分布外陌生上下文', 770, 206, 23, driftT, P.coral, 'left', 'anchor', 700);
    ink(g, 'Frozen expert would never generate these histories', 770, 236, 20, 0.86 * driftT, P.gloss, 'left');
  }

  // Vertical Drift Boundary line at x=734
  g.line([734, 174, 734, 618], P.gold, 2.2, 0.72 * Math.max(intro * 0.4, driftT), false, true, true, 6 * driftT);

  // Expert manifold trajectory (upper green track + healthy branching counterfactuals)
  const expPrefix: XY[] = Array.from({length: 25}, (_, i) => {
    const u = i / 24;
    return [mix(160, 734, u), 382 - 14 * Math.sin(u * Math.PI)];
  });
  const expTail: XY[] = Array.from({length: 36}, (_, i) => {
    const u = i / 35;
    return [mix(734, 1756, u), 382 - 74 * Math.pow(u, 0.85) + 12 * Math.sin(u * 5)];
  });
  const expAll = [...expPrefix, ...expTail.slice(1)];

  // Student trajectory: tightly parallel in prefix, then compounds downward into alien OOD zone
  const stuPrefix: XY[] = Array.from({length: 25}, (_, i) => {
    const u = i / 24;
    return [mix(160, 734, u), 406 - 12 * Math.sin(u * Math.PI) + 10 * u * u];
  });
  const stuTail: XY[] = Array.from({length: 36}, (_, i) => {
    const u = i / 35;
    return [mix(734, 1756, u), 416 + 148 * Math.pow(u, 1.15) + 14 * Math.sin(u * 7)];
  });

  // Draw Prefix parallel tracks & clean vertical supervision markers
  const ePrefShown = trace(expPrefix, Math.max(0.35 * intro, prefT));
  const sPrefShown = trace(stuPrefix, Math.max(0.35 * intro, prefT));
  if (ePrefShown.length >= 2) g.path(ePrefShown, P.green, 3.8, Math.max(intro * 0.5, prefT), true, false, 8 * prefT);
  if (sPrefShown.length >= 2) g.path(sPrefShown, P.cyan, 3.8, Math.max(intro * 0.5, prefT), true, false, 8 * prefT);

  if (prefT > 0.25) {
    const gA = clamp((prefT - 0.25) / 0.45);
    for (let k = 1; k <= 5; k++) {
      const idx = k * 4;
      const [ex, ey] = expPrefix[idx];
      const [sx, sy] = stuPrefix[idx];
      g.line([sx, sy - 4, ex, ey + 4], P.gold, 2.2, gA, true, false, false, 6 * gA);
    }
    ink(g, 'Expert E', 164, 344, 20, gA, P.green, 'left', 'anchor', 700);
    ink(g, 'Student π', 164, 444, 20, gA, P.cyan, 'left', 'anchor', 700);
  }

  // Draw compounding branching tree in Long Tail
  if (driftT > 0.005) {
    const eTailShown = trace(expTail, driftT);
    const sTailShown = trace(stuTail, driftT);
    if (eTailShown.length >= 2) g.path(eTailShown, P.green, 3.2, 0.85 * driftT, true, true);
    if (sTailShown.length >= 2) {
      // Smooth dual-layer color cross-fade from cyan to coral on tail
      g.path(sTailShown, P.cyan, 4.2, driftT * (1 - biasT), true, false, 8 * driftT * (1 - biasT));
      g.path(sTailShown, P.coral, 4.4, driftT * biasT, true, false, 12 * driftT * biasT);
    }

    // Compounding counterfactual trajectory fan branches (showing exponential state divergence)
    const branchOffsets = [-115, -55, 24, 72, 118];
    branchOffsets.forEach((dyOff, k) => {
      const bStart = 0.14 + k * 0.12;
      const bt = clamp((driftT - bStart) / 0.55);
      if (bt <= 0.005) return;
      const sx = mix(734, 1756, bStart);
      const sy = 416 + 148 * Math.pow(bStart, 1.15);
      const ex = Math.min(1760, sx + 480);
      const ey = clamp((sy + dyOff - 250) / 340) * 340 + 250;
      const [p0, c1, c2, p1] = sCtlH([sx, sy], [ex, ey]);
      g.bezier(p0, c1, c2, p1, dyOff < 0 ? P.green : P.orange, {
        st: 1.5,
        a: 0.42 * bt,
        t: bt,
        dashed: true,
      });
    });

    // OOD gap shading & noisy red context-bias arrows along alien tail
    if (biasT > 0.005) {
      for (let k = 0; k < 5; k++) {
        const idx = 8 + k * 6;
        const [ex, ey] = expTail[idx];
        const [sx, sy] = stuTail[idx];
        g.dot(sx, sy, 6.5, P.coral, biasT, false, 10 * biasT);
        g.line([sx, sy - 8, sx + (k % 2 ? 26 : -26), sy - 58], P.coral, 2.4, 0.85 * biasT, true, false, false, 6 * biasT);
        g.line([sx, sy, ex, ey], P.coral, 1.2, 0.32 * biasT, false, false, true);
      }
      card(g, [1294, 412, 468, 92], P.coral, biasT, {glassAlpha: 0.30, glow: 10, strip: false});
      ink(g, 'Systematic Context Bias', 1528, 444, 24, biasT, P.coral, 'center', 'anchor', 700);
      ink(g, '陌生历史触发系统偏置 · 淹没前缀梯度', 1528, 480, 20, 0.92 * biasT, P.white);
    }

    // Moving rollout token packet along full trajectory
    packet(g, expAll, cycle(f, 120, 0.1), P.green, 0.75 * driftT, 5);
  }

  // Bottom Gradient Composition & Wasted Compute Strip (x=112..1808, y=664..844)
  card(g, [112, 664, 1696, 180], P.coral, Math.max(intro * 0.35, barT), {
    accent2: P.orange,
    glassAlpha: mix(0.10, 0.22, barT),
    glow: 8 * barT,
  });
  ink(
    g,
    'Naive Full-Length Rollout Gradient Composition · 全长蒸馏词元梯度与算力占比',
    144,
    702,
    22,
    Math.max(intro * 0.5, barT),
    P.white,
    'left',
    'anchor',
    700,
  );

  const bw = 1632;
  const cleanW = bw * 0.22;
  const noisyW = bw * 0.78 * Math.max(0.02, barT);
  g.gradRect([144, 730, cleanW, 56], P.cyan, P.green, {
    a: 0.92 * Math.max(intro * 0.5, barT),
    line: P.white,
    st: 1.4,
    glow: 8 * barT,
  });
  ink(g, 'Clean Prefix Signal', 144 + cleanW / 2, 758, 21, Math.max(intro * 0.5, barT), P.white, 'center', 'anchor', 700);

  if (barT > 0.01) {
    g.gradRect([144 + cleanW + 6, 730, Math.max(10, noisyW - 6), 56], P.orange, P.coral, {
      a: 0.9 * barT,
      line: P.coral,
      st: 1.4,
      glow: 10 * barT,
    });
    if (noisyW > 460) {
      ink(
        g,
        'OOD Tail Context Bias · Vast Wasted Rollout Compute · 噪声长尾吞噬大量算力',
        144 + cleanW + noisyW / 2,
        758,
        22,
        barT,
        P.white,
        'center',
        'anchor',
        700,
      );
    }
  }
  ink(g, 'Early aligned supervision is drowned out by noisy out-of-distribution tails', 960, 816, 20, 0.88 * barT, P.gloss);
}

// ── 3.8 staged_horizon_expansion_mechanism (2113f, stableFrames: [994, 1796]) ──
export function stagedHorizonExpansion(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 32);
  g.camera(mix(1, 1.012, lin(f, 0, b.row.frames)), 0, 0, [960, 450]);

  header(
    g,
    'Staged Horizon Expansion · Prefix First, Selective Tail',
    '分阶段视界扩展：先聚焦高信噪截断前缀，再按领域需求选择性放开长尾',
    'pp. 42–43 · HORIZON',
    P.gold,
    intro,
  );

  const prefGateT = ramp(f, 438, 60);
  const densityT = ramp(f, 954, 80);
  const expandT = ramp(f, 1512, 110);

  // Main Horizon Gate Arena (x=112..1808, y=154..626)
  card(g, [112, 154, 1696, 472], P.gold, intro, {accent2: P.cyan, glassAlpha: 0.14, glow: 6});

  const laneX = 368;
  const laneW = 1396;
  const prefixFrac = 0.36;
  const prefixX = laneX + laneW * prefixFrac;

  // Top zone labels cleanly above lanes (y=194)
  ink(g, 'Truncated Prefix Zone · 高信噪前缀区', laneX + (laneW * prefixFrac) / 2, 194, 22, Math.max(intro * 0.6, prefGateT), P.cyan, 'center', 'anchor', 700);
  ink(
    g,
    'Selective End-of-Trajectory Expansion · 按域按需放开终局验证',
    prefixX + (laneW * (1 - prefixFrac)) / 2,
    194,
    22,
    Math.max(intro * 0.35, expandT),
    P.gold,
    'center',
    'anchor',
    700,
  );

  // Reference vertical prefix boundary line
  g.line([prefixX, 218, prefixX, 598], P.cyan, 2, 0.55 * prefGateT, false, false, true);

  // 4 Domain Horizon Lanes
  const lanesSpec: readonly [string, string, string, boolean, string][] = [
    ['Coding / SWE', '代码与终局测试', P.cyan, true, 'Final Test Verification'],
    ['Automation', '多步自动化校验', P.gold, true, 'End-State Verification'],
    ['Math & Logic', '核心逻辑推理', P.green, false, 'Prefix-Sufficient'],
    ['General QA', '通用指令任务', P.purple, false, 'Prefix-Sufficient'],
  ];

  lanesSpec.forEach(([en, zh, c, expands, tag], i) => {
    const ly = 232 + i * 94;
    const lh = 64;
    const laneA = ramp(f, 60 + i * 24, 30);

    // Left domain label column (x=134..346, zero overlap with laneX=368)
    ink(g, en, 344, ly + 22, 22, laneA, c, 'right', 'anchor', 700);
    ink(g, zh, 344, ly + 48, 20, 0.84 * laneA, P.gloss, 'right');

    // Full background track (dark dimmed tail when gated)
    g.rect([laneX, ly, laneW, lh], P.axis, 1.4, 0.5 * laneA, true, true);

    // Active horizon width smoothly driven by prefix gate + selective expansion
    const domExpand = expands ? ramp(f, 1536 + i * 72, 96) : 0;
    const activeFrac = mix(prefixFrac, 0.94, domExpand);
    const activeW = laneW * mix(1.0, activeFrac, prefGateT);
    const gateX = laneX + activeW;

    // Active high-SNR token interval cells
    intervals(g, [laneX, ly, activeW, lh], Math.max(6, Math.round(activeFrac * 18)), laneA, {
      c1: P.blue,
      c2: c,
      hi1: c,
      hi2: P.lightCyan,
      base: 0.45,
      lit: j => prefGateT * (0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(f / 14 - j * 0.6 - i), 2)),
      glow: 8,
    });

    // Luminous vertical Horizon Gate blade
    if (prefGateT > 0.005) {
      g.gradRect([gateX - 4, ly - 6, 8, lh + 12], P.gold, P.white, {
        dir: 'y',
        a: 0.96 * prefGateT,
        line: P.gold,
        st: 0,
        glow: 14 * prefGateT,
        main: false,
      });
    }

    // Status tag cleanly placed inside the unused right track (or inside expanded tail end)
    if (expands) {
      ink(g, 'Tail Muted · 前缀对齐', prefixX + 28, ly + 32, 20, prefGateT * (1 - domExpand), P.gloss, 'left');
      ink(g, `${tag} · 放开长尾验证`, gateX - 24, ly + 32, 21, domExpand, P.white, 'right', 'anchor', 700);
    } else {
      ink(g, `${tag} · 保持轻装前缀`, prefixX + 28, ly + 32, 20, Math.max(prefGateT * 0.7, expandT), P.green, 'left', 'anchor', 700);
    }
  });

  // Bottom Row: Two Paired Mechanism Telemetry Cards (y=652..844)
  // Left: Clean Gradient Update Density per GPU-Hour
  card(g, [112, 652, 830, 192], P.green, Math.max(intro * 0.35, densityT), {
    accent2: P.cyan,
    glassAlpha: mix(0.12, 0.24, densityT),
    glow: 10 * densityT,
  });
  ink(g, 'Clean Gradient Updates per GPU-Hour · 单位算力干净更新密度', 142, 688, 22, Math.max(intro * 0.5, densityT), P.green, 'left', 'anchor', 700);

  // Comparison bars inside left card
  ink(g, 'Full-Length', 284, 738, 20, densityT, P.gloss, 'right');
  g.gradRect([302, 720, 180, 34], P.axis, P.coral, {a: 0.72 * densityT, line: P.coral, st: 1.2});
  ink(g, 'Low Density + OOD Tail Bias', 498, 738, 20, 0.88 * densityT, P.coral, 'left');

  ink(g, 'Prefix Gate', 284, 792, 21, densityT, P.cyan, 'right', 'anchor', 700);
  const densW = 540 * densityT;
  g.gradRect([302, 774, Math.max(8, densW), 36], P.cyan, P.green, {a: 0.94 * densityT, line: P.white, st: 1.4, glow: 12 * densityT});
  if (densW > 320) {
    ink(g, 'High Signal Density · Zero Tail Bias', 302 + densW / 2, 792, 20, densityT, P.white, 'center', 'anchor', 700);
  }

  // Right: Selective Tail Expansion Rule Card
  card(g, [978, 652, 830, 192], P.gold, Math.max(intro * 0.35, expandT), {
    accent2: P.orange,
    glassAlpha: mix(0.12, 0.24, expandT),
    glow: 10 * expandT,
  });
  ink(g, 'Selective Expansion Policy · 选择性扩展准则', 1008, 688, 22, Math.max(intro * 0.5, expandT), P.gold, 'left', 'anchor', 700);
  const bullets: readonly [string, string, string][] = [
    ['Prefix absorbs core policy alignment first · 先吸收核心前缀对齐', P.cyan, '1'],
    ['Expand only where structured end-of-trajectory checks matter · 仅按终局验证需求放开', P.gold, '2'],
  ];
  bullets.forEach(([txt, c], idx) => {
    const by = 740 + idx * 54;
    g.dot(1020, by, 5.5, c, expandT, false, 6 * expandT);
    ink(g, txt, 1040, by, 20, expandT, P.white, 'left');
  });
}

// ── 3.9 staged_vs_full_mopd_fig19 (2360f, stableFrames: [1120, 2006]) ────────
export function stagedVsFullFig19(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 32);
  g.camera(mix(1, 1.012, lin(f, 0, b.row.frames)), 0, 0, [960, 450]);

  header(
    g,
    'Staged Horizon vs Full-Length MOPD · Figure 19',
    'Fig 19 三大基准实测：10%–15% 算力弥合 ~80%+ 差距，40% 预算内追平/超越专家',
    'p. 43 · FIG 19',
    P.gold,
    intro,
  );

  const p1T = ramp(f, 570, 240); // Prefix stage (10-15% GPU hours -> ~80%+ gap closed)
  const p2T = ramp(f, 1140, 240); // Selective expansion (within 40% budget -> reaches/surpasses ceiling)
  const fullT = ramp(f, 1620, 320); // Naive full-length baseline (>2.5x still below ceiling)

  // Three Equal Panels across x=112..1808 (width=546, gap=29, height=524, y=156..680)
  const panels: readonly {
    title: string;
    zh: string;
    startF: number;
    stagedPeak: number;
    fullEnd: number;
    verdict: string;
  }[] = [
    {
      title: 'DeepSWE v1.1',
      zh: '软件工程代理基准',
      startF: 220,
      stagedPeak: 0.84,
      fullEnd: 0.64,
      verdict: 'Full-Length Below Ceiling @ >2.5×',
    },
    {
      title: 'ProgramBench',
      zh: '程序合成与调试基准',
      startF: 360,
      stagedPeak: 0.85,
      fullEnd: 0.68,
      verdict: 'Full-Length Below Ceiling @ >2.5×',
    },
    {
      title: 'AutomationBench',
      zh: '自动化工作流基准',
      startF: 440,
      stagedPeak: 0.88,
      fullEnd: 0.77,
      verdict: 'Surpasses Expert Within 40%',
    },
  ];

  const ceilV = 0.80;

  panels.forEach((p, idx) => {
    const px = 112 + idx * 575;
    const py = 156;
    const pw = 546;
    const ph = 524;
    const pa = Math.max(intro * 0.45, ramp(f, p.startF, 36));

    card(g, [px, py, pw, ph], P.cyan, pa, {accent2: P.gold, glassAlpha: 0.14, glow: 6});
    ink(g, p.title, px + 26, py + 38, 25, pa, P.white, 'left', 'anchor', 700);
    ink(g, p.zh, px + pw - 26, py + 38, 20, 0.82 * pa, P.gloss, 'right');

    // Inner Plot Box
    const bx = px + 56;
    const by = py + 82;
    const bw = pw - 86;
    const bh = 320;
    const box: [number, number, number, number] = [bx, by, bw, bh];

    // Shaded 10%-15% Prefix Zone band (u in [0, 0.15])
    if (p1T > 0.005) {
      g.glass([bx, by, bw * 0.15, bh], P.cyan, 0.18 * p1T);
      ink(g, '10–15%', bx + bw * 0.075, by + bh - 18, 18, 0.9 * p1T, P.cyan, 'center', 'source', 700);
    }

    // Axes & subtle grid
    g.line([bx, by, bx, by + bh], P.axis, 1.8, pa, false, true);
    g.line([bx, by + bh, bx + bw, by + bh], P.axis, 1.8, pa, false, true);
    for (let k = 1; k <= 3; k++) {
      const gy = by + (bh * k) / 4;
      g.line([bx, gy, bx + bw, gy], P.axis, 1, 0.32 * pa, false, false, true);
    }

    // X-axis budget ticks (0, 40%, 100%, >2.5x)
    for (const [uf, lbl] of [[0.0, '0'], [0.32, '40%'], [0.64, '100%'], [0.96, '>2.5×']] as const) {
      const tx = bx + bw * uf;
      g.line([tx, by + bh, tx, by + bh + 6], P.axis, 1.5, pa);
      ink(g, lbl, tx, by + bh + 26, 20, 0.85 * pa, uf === 0.32 ? P.gold : P.gloss, 'center', 'number', uf === 0.32 ? 700 : 400);
    }
    ink(g, 'Relative GPU-Hours', bx + bw / 2, by + bh + 58, 20, 0.78 * pa, P.gloss);

    // Horizontal Green Expert Ceiling line
    const ceilY = by + (1 - ceilV) * bh;
    g.line([bx, ceilY, bx + bw, ceilY], P.green, 2.2, pa, false, false, true, 6 * pa);
    ink(g, 'Expert Ceiling · 专家上限', bx + bw - 4, ceilY - 18, 20, 0.92 * pa, P.green, 'right', 'anchor', 700);

    // Gold Curve: Staged Horizon MOPD (u in [0, 0.36])
    const stagedFullPts = plotCurve(
      [bx, by, bw * 0.36, bh],
      u => {
        // u=0 -> 0.14, u=0.40 (~14% total compute) -> ~0.68 (~80%+ gap closed), u=1.0 (40% total) -> stagedPeak
        const pref = 0.14 + 0.55 * (1 - Math.exp(-5.2 * u));
        const lift = (p.stagedPeak - 0.69) * Math.pow(u, 1.25);
        return clamp(pref + lift);
      },
      48,
    );
    const stagedProgress = clamp(0.42 * p1T + 0.58 * p2T);
    const stagedShown = trace(stagedFullPts, stagedProgress);
    if (stagedShown.length >= 2) {
      g.path(stagedShown, P.gold, 4.4, Math.max(p1T, p2T), true, false, 12 * Math.max(p1T, p2T));
      const tip = stagedShown[stagedShown.length - 1];
      g.dot(tip[0], tip[1], 7.5, P.gold, Math.max(p1T, p2T), false, 12 * Math.max(p1T, p2T));
      g.dot(tip[0], tip[1], 3.2, P.white, Math.max(p1T, p2T));
    }

    // Coral/Gloss Dashed Curve: Naive Full-Length MOPD (u in [0, 0.98] -> >2.5x compute)
    if (fullT > 0.005) {
      const fullPts = plotCurve(
        box,
        u => {
          const base = 0.14 + (p.fullEnd - 0.14) * (1 - Math.exp(-2.3 * u));
          return clamp(base);
        },
        64,
      );
      const fullShown = trace(fullPts, fullT);
      if (fullShown.length >= 2) {
        g.path(fullShown, P.coral, 3.2, fullT, true, true, 6 * fullT);
        const tip = fullShown[fullShown.length - 1];
        g.dot(tip[0], tip[1], 6, P.coral, fullT);
      }
    }

    // Panel verdict footer
    ink(g, p.verdict, px + pw / 2, py + ph - 26, 20, fullT, idx < 2 ? P.coral : P.gold, 'center', 'anchor', 700);
  });

  // Bottom Row: 3 Key Takeaway Metric Cards (y=706..846)
  const kpis: readonly [number, string, string, string, string][] = [
    [654, '10%–15% GPU-Hours', 'Closes ~80%+ of Gap', '前缀阶段高效弥合 80%+ 差距', P.cyan],
    [1188, '≤ 40% Budget', 'Matches / Surpasses Ceiling', '四成预算内追平或超越专家上限', P.gold],
    [1668, 'Full-Length >2.5×', 'Still Below Ceiling', '全长蒸馏耗尽 2.5× 仍难触顶', P.coral],
  ];
  kpis.forEach(([start, top, mid, zh, c], i) => {
    const a = ramp(f, start, 36);
    const x = 112 + i * 575;
    card(g, [x, 706, 546, 138], c, Math.max(intro * 0.25, a), {
      glassAlpha: mix(0.08, 0.24, a),
      glow: 10 * a,
    });
    ink(g, top, x + 273, 744, 24, a, c, 'center', 'number', 700);
    ink(g, mid, x + 273, 780, 22, a, P.white, 'center', 'anchor', 700);
    ink(g, zh, x + 273, 816, 20, 0.88 * a, P.gloss);
  });
}

// ── 3.10 adaptive_mopd_workflow (2081f, stableFrames: [964, 1769]) ──────────
export function adaptiveMopdWorkflow(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 32);
  g.camera(mix(1, 1.012, lin(f, 0, b.row.frames)), 0, 0, [960, 450]);

  header(
    g,
    'Adaptive Multi-Stage MOPD & Zero-Restart Hot-Swap',
    '四维实时遥测驱动自适应调度，支持中途热插拔升级专家无需重启',
    'p. 43 · ADAPTIVE',
    P.cyan,
    intro,
  );

  // Top Row: 4 Live Telemetry Dials (x=112..1808, y=154..438, width=405, gap=25)
  const dials: readonly [number, string, string, string, number, string][] = [
    [480, 'Benchmarks', '各域基准分', '84%', 0.84, P.green],
    [576, 'Log-Prob Gap', '专家学生差', '-0.048', 0.78, P.cyan],
    [690, 'Retention Rate', '轨迹留存率', '91%', 0.91, P.gold],
    [804, 'Token Share', '有效梯度比', 'Balanced', 0.86, P.purple],
  ];
  dials.forEach(([start, en, zh, valTxt, frac, c], i) => {
    const x = 112 + i * 430;
    const a = ramp(f, start, 36);
    const baseA = Math.max(intro * 0.42, a);
    card(g, [x, 154, 406, 284], c, baseA, {glassAlpha: mix(0.12, 0.24, a), glow: 10 * a});
    const cx = x + 203;
    const cy = 256;
    const liveFrac = frac * baseA * (0.95 + 0.05 * Math.sin(f / 26 + i * 1.3));
    dial(g, cx, cy, 56, liveFrac, c, baseA, a);
    ink(g, valTxt, cx, cy, valTxt.length > 6 ? 20 : 24, baseA, P.white, 'center', 'number', 700);
    // Labels cleanly below dial ticks (256 + 56 + 16 = 328 -> text at 360 & 396)
    ink(g, en, cx, 360, 23, baseA, c, 'center', 'anchor', 700);
    ink(g, zh, cx, 398, 21, 0.88 * baseA, P.gloss);
  });

  // Bottom Left: Closed-Loop Adaptive Scheduler (x=112..910, y=474..844)
  const schedT = ramp(f, 1020, 44);
  const actT = ramp(f, 1180, 44);

  card(g, [112, 474, 798, 370], P.gold, Math.max(intro * 0.35, schedT), {
    accent2: P.cyan,
    glassAlpha: mix(0.10, 0.22, schedT),
    glow: 8 * schedT,
  });
  ink(g, 'Adaptive Closed-Loop Scheduler · 自适应调控闭环', 142, 514, 24, Math.max(intro * 0.5, schedT), P.gold, 'left', 'anchor', 700);

  // Left trigger box -> 2 right action boxes connected by glowing Bezier rails + packets
  card(g, [142, 576, 276, 210], P.orange, Math.max(intro * 0.3, schedT), {glassAlpha: 0.24, glow: 8 * schedT, strip: false});
  ink(g, 'Saturation / Drift', 280, 640, 23, schedT, P.orange, 'center', 'anchor', 700);
  ink(g, 'Monitor · 饱和漂移监测', 280, 676, 20, 0.9 * schedT, P.white);
  ink(g, 'Live per-domain alerts', 280, 720, 20, 0.82 * schedT, P.gloss);

  const actions: readonly [string, string, string, number][] = [
    ['Transition Horizon', '动态切换视界阶段', P.cyan, 564],
    ['Refresh Mixture', '实时更新领域配比', P.green, 704],
  ];
  actions.forEach(([en, zh, c, ay], k) => {
    const [p0, c1, c2, p1] = sCtlH([422, 680], [526, ay + 52]);
    g.bezier(p0, c1, c2, p1, c, {st: 2.6, a: 0.85 * actT, t: actT, arrow: true, glow: 8 * actT});
    packet(g, bezPath(p0, c1, c2, p1, 20), cycle(f, 54, k * 0.5), c, actT, 5);
    card(g, [532, ay, 348, 104], c, Math.max(schedT * 0.35, actT), {glassAlpha: 0.24, glow: 8 * actT, strip: false});
    ink(g, en, 706, ay + 38, 23, actT, c, 'center', 'anchor', 700);
    ink(g, zh, 706, ay + 74, 20, 0.92 * actT, P.white);
  });

  // Bottom Right: Decoupled Zero-Restart Expert Hot-Swap Dock (x=940..1808, y=474..844)
  const dockT = ramp(f, 1440, 44);
  const swapT = ramp(f, 1668, 110);

  card(g, [940, 474, 868, 370], P.green, Math.max(intro * 0.35, dockT), {
    accent2: P.gold,
    glassAlpha: mix(0.10, 0.22, dockT),
    glow: 10 * swapT,
  });
  ink(g, 'Zero-Restart Expert Hot-Swap · 零重启专家热插拔', 970, 514, 24, Math.max(intro * 0.5, dockT), P.green, 'left', 'anchor', 700);

  // 4 Decoupled Expert Slots (y=558..668)
  const slotColors = [P.cyan, P.purple, P.gold, P.blue];
  for (let s = 0; s < 4; s++) {
    const sx = 974 + s * 204;
    const sy = 564;
    const sw = 184;
    const sh = 98;
    if (s !== 2) {
      card(g, [sx, sy, sw, sh], slotColors[s], dockT, {glassAlpha: 0.24, glow: 6, strip: false});
      ink(g, `Expert ${s + 1}`, sx + sw / 2, sy + 36, 22, dockT, P.white, 'center', 'anchor', 700);
      ink(g, 'Active · 在线', sx + sw / 2, sy + 70, 20, 0.82 * dockT, slotColors[s]);
      g.line([sx + sw / 2, sy + sh + 4, sx + sw / 2, 728], slotColors[s], 2, 0.72 * dockT, true);
    } else {
      // Slot 3: smooth hot-swap of v1 -> upgraded v2 without breaking training rail!
      const oldA = dockT * (1 - swapT);
      const oldDy = mix(0, -34, swapT);
      if (oldA > 0.005) {
        card(g, [sx, sy + oldDy, sw, sh], P.axis, oldA, {glassAlpha: 0.20, glow: 0, strip: false, dashed: true});
        ink(g, 'Expert 3 v1', sx + sw / 2, sy + oldDy + 36, 21, oldA, P.gloss, 'center', 'anchor', 700);
        ink(g, 'Retiring', sx + sw / 2, sy + oldDy + 70, 20, 0.8 * oldA, P.gloss);
      }
      const newDy = mix(-42, 0, swapT);
      if (swapT > 0.005) {
        card(g, [sx, sy + newDy, sw, sh], P.gold, swapT, {accent2: P.green, glassAlpha: 0.34, glow: 14});
        ink(g, 'Expert 3 v2', sx + sw / 2, sy + newDy + 36, 22, swapT, P.gold, 'center', 'anchor', 700);
        ink(g, 'Hot-Swapped!', sx + sw / 2, sy + newDy + 70, 20, swapT, P.green, 'center', 'anchor', 700);
      }
      g.line([sx + sw / 2, sy + sh + 4, sx + sw / 2, 728], P.gold, 2.6, Math.max(dockT * 0.4, swapT), true, false, false, 8 * swapT);
    }
  }

  // Continuous unbroken Student Consolidation Progress Rail (y=734..786)
  const railW = 804;
  g.rect([974, 734, railW, 44], P.axis, 1.5, dockT, true);
  const progFrac = clamp(0.28 + 0.68 * lin(f, 0, b.row.frames));
  g.gradRect([974, 734, railW * progFrac, 44], P.cyan, P.green, {
    a: 0.92 * dockT,
    line: P.white,
    st: 1.4,
    glow: 10 * dockT,
  });
  ink(g, 'Ongoing Consolidation Run · 持续蒸馏不断线 (Zero Restart)', 1376, 808, 21, dockT, P.white, 'center', 'anchor', 700);
}

// ── 3.11 continuous_rl_distill_flywheel (1751f, stableFrames: [826, 1488]) ───
export function continuousRlFlywheel(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 32);
  g.camera(mix(1, 1.012, lin(f, 0, b.row.frames)), 0, 0, [960, 450]);

  header(
    g,
    'Continuous Scale-Out ↔ Scale-In Flywheel',
    '多轮先扩后收飞轮：从 28 专家迈向数百专精轨，周期反哺抬升全局底座',
    'pp. 30, 39, 43 · FLYWHEEL',
    P.green,
    intro,
  );

  const outT = ramp(f, 336, 54);
  const inT = ramp(f, 696, 54);
  const cycleT = ramp(f, 1146, 70);

  // Left-Center Grand Orbital Flywheel Chamber (x=112..1234, y=154..844)
  card(g, [112, 154, 1122, 690], P.cyan, intro, {accent2: P.green, glassAlpha: 0.12, glow: 6});

  const cx = 672;
  const cy = 506;
  const rOut = 236;
  const rIn = 152;

  // 3D Ascending Capability Helix inside the center (subtle depth grid + glowing rising spiral)
  const cam = makeCam3D({
    yaw: -0.45 + f * 0.004,
    pitch: 0.42,
    dist: 5.8,
    cx,
    cy: cy + 10,
    scale: 430,
  });
  drawGrid3D(g, cam, {
    xRange: [-1.4, 1.4],
    yRange: [-1.4, 1.4],
    z: -0.95,
    stepX: 0.7,
    stepY: 0.7,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.18 * intro,
    borderAlpha: 0.36 * intro,
  });
  if (cycleT > 0.005) {
    const helix: Vec3[] = Array.from({length: 72}, (_, k) => {
      const u = (k / 71) * cycleT;
      const ang = u * 4.5 * Math.PI;
      const rad = mix(1.05, 0.72, u);
      return [rad * Math.cos(ang), rad * Math.sin(ang), mix(-0.85, 0.95, u)];
    });
    drawCurve3D(g, cam, helix, P.green, {st: 3.0, a: 0.72 * cycleT, glow: 10 * cycleT});
  }

  // Outer Scale-Out Ring (left-top half arc)
  const outArcPts = arc(cx, cy, rOut, Math.PI * 0.58, Math.PI * 1.92, 64);
  const outShown = trace(outArcPts, Math.max(0.25 * intro, outT));
  if (outShown.length >= 2) {
    g.path(outShown, P.cyan, 6.5, Math.max(intro * 0.5, outT), true, false, 12 * outT);
    for (let k = 0; k < 3; k++) {
      packet(g, outArcPts, cycle(f, 96, k / 3), P.lightCyan, outT, 6.5);
    }
  }

  // Orbiting specialist satellites along outer ring (expanding from 28 toward hundreds)
  const satColors = [P.cyan, P.green, P.pink, P.orange, P.purple, P.lightCyan, P.magenta];
  for (let i = 0; i < 14; i++) {
    const ang = Math.PI * 0.65 + (i / 13) * Math.PI * 1.2 + Math.sin(f / 90 + i) * 0.04;
    const sx = cx + (rOut + 26) * Math.cos(ang);
    const sy = cy + (rOut + 26) * Math.sin(ang);
    const sa = ramp(f, 360 + i * 16, 26);
    if (sa > 0.005) {
      g.dot(sx, sy, 6.5, satColors[i % satColors.length], sa, false, 8 * sa);
      g.dot(sx, sy, 2.5, P.white, sa);
    }
  }

  // Inner Scale-In Ring (right-bottom half arc)
  const inArcPts = arc(cx, cy, rIn, -Math.PI * 0.42, Math.PI * 0.92, 64);
  const inShown = trace(inArcPts, Math.max(0.15 * intro, inT));
  if (inShown.length >= 2) {
    g.path(inShown, P.gold, 6.5, Math.max(intro * 0.35, inT), true, false, 12 * inT);
    for (let k = 0; k < 3; k++) {
      packet(g, inArcPts, cycle(f, 88, k / 3), P.gold, inT, 6.5);
    }
  }

  // Central Unified Checkpoint Core Badge (clean glass card centered in flywheel)
  card(g, [cx - 126, cy - 52, 252, 104], P.green, Math.max(intro * 0.5, inT), {
    accent2: P.gold,
    glassAlpha: 0.34,
    glow: 14 * Math.max(inT, cycleT),
  });
  ink(g, 'Unified Base', cx, cy - 12, 26, Math.max(intro * 0.6, inT), P.white, 'center', 'anchor', 700);
  ink(g, '统一通用基座检查点', cx, cy + 24, 20, 0.92 * Math.max(intro * 0.6, inT), P.green);

  // Corner Flywheel Quadrant Labels (generously outside the rings, zero ring overlap!)
  ink(g, 'SCALE-OUT · 先扩', 148, 210, 26, outT, P.cyan, 'left', 'anchor', 700);
  ink(g, '28 → Hundreds of Specialists', 148, 244, 21, 0.92 * outT, P.white, 'left');
  ink(g, '跨多样沙箱并行专精 RL', 148, 276, 20, 0.84 * outT, P.gloss, 'left');

  ink(g, 'SCALE-IN · 后收', 1200, 740, 26, inT, P.gold, 'right', 'anchor', 700);
  ink(g, 'Adaptive MOPD Consolidation', 1200, 774, 21, 0.92 * inT, P.white, 'right');
  ink(g, '跨领域迁移压缩合一', 1200, 806, 20, 0.84 * inT, P.gloss, 'right');

  ink(g, 'Next RL Cycle · 反哺下一轮', 1200, 210, 24, cycleT, P.green, 'right', 'anchor', 700);
  ink(g, 'Fresh starting point every cycle', 1200, 244, 20, 0.88 * cycleT, P.gloss, 'right');

  // Right Column: Rising Floor Staircase across Cycles (x=1266..1808, y=154..844)
  card(g, [1266, 154, 542, 690], P.green, Math.max(intro * 0.38, cycleT), {
    accent2: P.gold,
    glassAlpha: mix(0.10, 0.22, cycleT),
    glow: 10 * cycleT,
  });
  ink(g, 'Lifting Every Domain Floor', 1537, 198, 25, Math.max(intro * 0.55, cycleT), P.white, 'center', 'anchor', 700);
  ink(g, '每一轮飞轮同步抬升全域能力底线', 1537, 232, 20, 0.86 * Math.max(intro * 0.55, cycleT), P.gloss);

  // Three rising cycle floor bars (bottom baseline y=680)
  const cycles: readonly [string, string, number, string, number][] = [
    ['Cycle I', '28 Experts', 176, P.cyan, 1180],
    ['Cycle II', '50+ Experts', 274, P.gold, 1340],
    ['Cycle III', '100+ Experts', 372, P.green, 1500],
  ];
  const baseY = 696;
  g.line([1306, baseY, 1768, baseY], P.axis, 2, Math.max(intro * 0.45, cycleT));
  cycles.forEach(([lbl, sub, h, c, startF], i) => {
    const ca = ramp(f, startF, 48);
    const bx = 1326 + i * 148;
    const bw = 116;
    const bh = h * Math.max(0.06, ca);
    g.gradRect([bx, baseY - bh, bw, bh], c, P.blue, {
      dir: 'y',
      a: 0.88 * ca,
      line: P.white,
      st: 1.4,
      glow: 10 * ca,
    });
    ink(g, lbl, bx + bw / 2, baseY + 28, 21, Math.max(cycleT * 0.45, ca), c, 'center', 'anchor', 700);
    ink(g, sub, bx + bw / 2, baseY + 58, 20, 0.88 * ca, P.gloss, 'center', 'number');
  });

  // Rising trajectory arrow above bars
  if (cycleT > 0.2) {
    const arrA = clamp((cycleT - 0.2) / 0.5);
    g.line([1370, 482, 1694, 294], P.gold, 3.2, arrA, true, false, false, 10 * arrA);
    ink(g, 'Floor Rises Cycle After Cycle · 螺旋持续跃升', 1537, 804, 21, arrA, P.gold, 'center', 'anchor', 700);
  }
}

// ── 3.12 algorithms_to_forge_infra_bridge (1890f, stableFrames: [898, 1606]) ─
export function algorithmsToForgeBridge(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 32);
  g.camera(mix(1, 1.012, lin(f, 0, b.row.frames)), 0, 0, [960, 450]);

  header(
    g,
    'When Algorithmic Scale Breaks Conventional RL Stacks',
    '2.74T 权重 + 百万程有状态沙箱 + 40+ MOPD 专家 → 引出第四幕 Forge 底座',
    'pp. 43–44 · BRIDGE',
    P.coral,
    intro,
  );

  const w1 = ramp(f, 534, 38);
  const w2 = ramp(f, 714, 38);
  const w3 = ramp(f, 936, 38);
  const overloadT = ramp(f, 318, 48);
  const surgeT = ramp(f, 1140, 80);
  const forgeT = ramp(f, 1392, 64);
  const act4T = ramp(f, 1722, 46);

  // Top Row: 3 Massive Physical Workload Pillars (x=112..1808, y=154..316, width=546, gap=29)
  const loads: readonly [number, string, string, string, string][] = [
    [w1, '2.74T Policy Weights', '2.74T 参数每步热更新', 'Mutating across heterogeneous clusters', P.cyan],
    [w2, '1M-Token Sandboxes', '数千并发百万词元沙箱', 'Long-horizon stateful multi-turn rollouts', P.purple],
    [w3, '>40 MOPD Experts', '同时挂接 40+ 垂直专家', 'Skewed parallel prefill scoring load', P.gold],
  ];
  loads.forEach(([a, en, zh, sub, c], i) => {
    const x = 112 + i * 575;
    const baseA = Math.max(intro * 0.4, a);
    card(g, [x, 154, 546, 162], c, baseA, {glassAlpha: mix(0.12, 0.28, a), glow: 12 * a});
    ink(g, en, x + 273, 200, 26, baseA, c, 'center', 'anchor', 700);
    ink(g, zh, x + 273, 238, 22, 0.94 * baseA, P.white);
    ink(g, sub, x + 273, 278, 20, 0.84 * a, P.gloss);

    // Vertical load Zoom Ribbon descending onto the bottom infrastructure layer
    const rx0 = x + 210;
    const rx1 = x + 336;
    const dstX0 = i < 2 ? 250 + i * 260 : 1290;
    const dstX1 = dstX0 + 126;
    const ribA = i < 2 ? Math.max(intro * 0.3, a) : Math.max(a * 0.5, forgeT);
    if (ribA > 0.005) {
      g.zoomRibbon([rx0, rx1, 320], [dstX0, dstX1, 438], c, {
        fill2: i < 2 ? P.coral : P.gold,
        line: c,
        st: 1.6,
        a: ribA,
        fillAlpha: 0.24,
        t: ribA,
        glow: 6,
      });
    }
  });

  // Bottom Left: Conventional Sync RL Stack Breaking Under Load (x=112..930, y=444..844)
  const leftDim = mix(1, 0.52, forgeT);
  card(g, [112, 444, 818, 400], P.coral, Math.max(intro * 0.45, overloadT) * leftDim, {
    accent2: P.orange,
    glassAlpha: 0.22,
    glow: 12 * Math.max(overloadT, surgeT) * leftDim,
    dashed: true,
  });
  ink(g, 'Conventional Sync RL Stack · 传统同步框架过载', 142, 488, 24, Math.max(intro * 0.6, overloadT) * leftDim, P.coral, 'left', 'anchor', 700);

  const stressBars: readonly [string, string, number, number][] = [
    ['HBM Memory Wall · 显存墙告警', '98%', 0.98, 554],
    ['3T Weight Sync Stall · 权重同步阻塞', '94%', 0.94, 650],
    ['Long-Tail Stragglers · 长尾拉低吞吐', '96%', 0.96, 746],
  ];
  stressBars.forEach(([lbl, pct, val, sy], i) => {
    const ba = ramp(f, 380 + i * 160, 44);
    const fillFrac = val * clamp(0.45 + 0.55 * Math.max(ba, surgeT));
    ink(g, lbl, 142, sy, 21, ba * leftDim, P.white, 'left', 'anchor', 700);
    ink(g, pct, 898, sy, 21, ba * leftDim, P.coral, 'right', 'number', 700);
    g.rect([142, sy + 20, 756, 30], P.axis, 1.3, 0.65 * ba * leftDim);
    g.gradRect([142, sy + 20, 756 * fillFrac, 30], P.orange, P.coral, {
      a: 0.9 * ba * leftDim,
      line: P.coral,
      st: 1.2,
      glow: 10 * surgeT * leftDim,
    });
  });

  // Bottom Right: Luminous Gateway to Act 4 — FORGE Post-Training Stack (x=964..1808, y=444..844)
  const forgeBase = Math.max(intro * 0.25, forgeT);
  card(g, [964, 444, 844, 400], P.gold, forgeBase, {
    accent2: P.cyan,
    glassAlpha: mix(0.08, 0.30, forgeT),
    glow: 18 * forgeT,
  });

  // Glowing horizontal architectural rails inside Forge gateway
  if (forgeT > 0.005) {
    for (let r = 0; r < 3; r++) {
      const ry = 490 + r * 140;
      g.line([994, ry, 1778, ry], P.cyan, 1.2, 0.25 * forgeT, false, false, true);
    }
  }

  ink(g, 'FORGE', 1386, 530, 52, forgeT, P.gold, 'center', 'anchor', 700);
  ink(g, 'Dedicated Post-Training Infrastructure Stack', 1386, 584, 24, forgeT, P.white, 'center', 'anchor', 700);
  ink(g, '专为 2.74T 参数、百万程沙箱与 40+ 专家打造的底层引擎', 1386, 620, 21, 0.9 * forgeT, P.lightCyan);

  // Three crisp preview badges for Act 4 Forge capabilities (y=658..738)
  const previews: readonly [string, string][] = [
    ['Predictive Rollout', P.cyan],
    ['Delta Hot-Swap', P.gold],
    ['Tree-MSA & AFlow', P.green],
  ];
  previews.forEach(([lbl, c], i) => {
    const bx = 994 + i * 268;
    const pa = ramp(f, 1520 + i * 50, 32);
    if (pa <= 0.005) return;
    card(g, [bx, 662, 248, 66], c, pa, {glassAlpha: 0.26, glow: 8, strip: false});
    ink(g, lbl, bx + 124, 695, 21, pa, P.white, 'center', 'anchor', 700);
  });

  // Luminous Next: Act 4 transition callout (y=762..822)
  if (act4T > 0.005) {
    g.gradRect([1136, 762, 500, 56], P.cyan, P.gold, {
      a: 0.34 * act4T,
      line: P.gold,
      st: 1.8,
      glow: 14 * act4T,
    });
    check(g, 1172, 790, 20, P.gold, act4T);
    ink(g, 'Next: Act 4 · Forge Infrastructure →', 1396, 790, 24, act4T, P.white, 'center', 'anchor', 700);
  }
}
