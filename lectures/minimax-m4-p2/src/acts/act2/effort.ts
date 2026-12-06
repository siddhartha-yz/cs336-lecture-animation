// Act 2 · Scenes 5–9: Effort-Conditioned Sampling (Eq 25–26), Length-Only Fragmentation Trap,
// Joint Token+Turn Penalty (Eq 27, 3D Cost Surface), Heavy-Tail Quantile Shift (Eq 28–29),
// and Strict Positive–Negative Ordering Preservation (Eq 30–31).
import {makeCam3D, drawAxes3D, drawCurve3D, drawGrid3D, drawSurface3D, type Vec3} from '../../cinema3d';
import {
  P, card, check, clamp, col, cross, cycle, dimTo, ease, fall, hash, header, hPath, ink,
  mix, mono, packet, ramp, tex, trace, type Draw, type Ink, type XY,
} from './kit';

// ── Scene 5: Effort-Conditioned Sampling & Exponential Weight (Eq 25–26) ────
const EFFORT_LEVELS: readonly {
  name: string;
  zh: string;
  b: number;
  kb: number;
  depth: number;
  color: Ink;
  beat: number;
}[] = [
  {name: 'low', zh: '低力度', b: 0, kb: 1.0, depth: 0.24, color: P.coral, beat: 756},
  {name: 'medium', zh: '中力度', b: 1, kb: 0.62, depth: 0.42, color: P.orange, beat: 798},
  {name: 'high', zh: '高力度', b: 2, kb: 0.38, depth: 0.62, color: P.gold, beat: 840},
  {name: 'xhigh', zh: '超高', b: 3, kb: 0.23, depth: 0.80, color: P.cyan, beat: 870},
  {name: 'max', zh: '最大', b: 4, kb: 0.14, depth: 0.96, color: P.green, beat: 948},
];

export const effortConditionedSampling: Draw = (g, b) => {
  const f = b.frame;
  const base = clamp(f / 20);
  g.camera(mix(1, 1.014, ramp(f, 756, 1000)), 0, 0, [960, 450]);

  header(
    g,
    'Eq 25–26 · 五档推理力度条件采样 · Effort-Conditioned Sampling',
    '5 Effort Tiers · Exponential k(b)',
    base,
    P.gold,
  );

  // Beat timings (stableFrames = [1078, 1950])
  const railOn = ramp(f, 520, 44);
  const eq25W = ramp(f, 1106, 46); // starts AFTER 1078, finishes at 1152!
  const subOn = ramp(f, 1340, 46);
  const eq26W = ramp(f, 1554, 48); // finishes at 1602, far before 1950!
  const curveOn = ramp(f, 1640, 76);
  const relaxOn = ramp(f, 1980, 56);

  // ── Left Panel: 5-Notch Luminous Effort Rail + Effort Subgroups G_{x,b} ──
  const LX = 108, LY = 118, LW = 956, LH = 724;
  card(g, [LX, LY, LW, LH], P.cyan, Math.max(base * 0.65, railOn), {
    fillAlpha: 0.12,
    borderAlpha: 0.82,
    accentBar: true,
  });
  ink(g, 'Five Explicit Reasoning-Effort Levels · 五档显式推理力度', LX + 26, LY + 32, 23, base, P.white, 'left', 'anchor', 700);

  // 5-notch horizontal luminous rail at y = 216
  const rX0 = LX + 92, rX1 = LX + LW - 92, rY = LY + 104;
  g.line([rX0, rY, rX1, rY], P.axis, 4.0, base * 0.85);
  const railProgress = ramp(f, 730, 240);
  g.line([rX0, rY, mix(rX0, rX1, railProgress), rY], P.gold, 4.5, Math.max(base * 0.3, railOn), false, true, false, 12);

  // 5 effort nodes + zoomRibbons fanning down into subgroup buckets
  const subY = LY + 372, subH = 296, subGap = 18;
  const subW = (LW - 56 - subGap * 4) / 5;

  EFFORT_LEVELS.forEach((lv, i) => {
    const nx = mix(rX0, rX1, i / 4);
    const lit = ramp(f, lv.beat, 32);
    const nodeA = Math.max(base * 0.45, lit);

    g.dot(nx, rY, mix(10, 15, lit), lv.color, nodeA, true, 12 * lit);
    g.dot(nx, rY, 5, P.white, nodeA);
    ink(g, lv.name, nx, rY - 34, 21, nodeA, lv.color, 'center', 'anchor', 700);
    ink(g, lv.zh, nx, rY + 32, 20, nodeA * 0.9, P.gloss);

    // Subgroup card below
    const sx = LX + 28 + i * (subW + subGap);
    const bucketA = Math.max(base * 0.36, lit * 0.65, subOn);
    g.zoomRibbon([nx - 10, nx + 10, rY + 52], [sx + 10, sx + subW - 10, subY - 6], lv.color, {
      fill2: P.bg,
      line: lv.color,
      st: 1.2,
      a: bucketA * 0.72,
      fillAlpha: 0.16,
      t: Math.max(base * 0.35, ramp(f, 1180 + i * 24, 42)),
    });

    g.gradRect([sx, subY, subW, subH], lv.color, P.bg, {
      dir: 'y',
      a: bucketA * mix(0.10, 0.24, subOn),
      line: lv.color,
      st: mix(1.3, 2.0, subOn),
      glow: 8 * lit,
    });

    tex(g, `\\mathcal{G}_{x,\\mathrm{${lv.name}}}`, sx + subW * 0.5, subY + 30, 20, {
      a: bucketA,
      color: lv.color,
    });

    // 4 vertical rollout bars inside subgroup + intra-group mean line
    const baseLineY = subY + subH - 36;
    const maxBarH = 176;
    let avgH = 0;
    for (let j = 0; j < 4; j++) {
      const jitter = 0.78 + 0.44 * hash(i * 11 + j, 2);
      const bh = clamp(lv.depth * jitter) * maxBarH;
      avgH += bh * 0.25;
      const bx = sx + 16 + j * ((subW - 32) / 4);
      const bw = (subW - 32) / 4 - 6;
      g.gradRect([bx, baseLineY - bh, bw, bh], lv.color, P.blue, {
        dir: 'y',
        a: bucketA * 0.85,
        line: P.white,
        st: 0.9,
      });
    }
    // Intra-subgroup relative baseline
    if (subOn > 0.02) {
      const my = baseLineY - avgH;
      g.line([sx + 10, my, sx + subW - 10, my], P.white, 2.0, subOn * 0.9, false, false, true);
    }
    ink(g, `b = ${lv.b}`, sx + subW * 0.5, subY + subH - 16, 20, bucketA * 0.85, P.gloss);
  });

  // Eq 25 banner sitting cleanly between rail and subgroup buckets (y = 304)
  g.gradRect([LX + 128, LY + 166, LW - 256, 72], P.gold, P.bg, {
    dir: 'x',
    a: Math.max(base * 0.16, eq25W * 0.24),
    line: P.gold,
    st: 1.5,
  });
  ink(g, 'Eq 25', LX + 154, LY + 202, 21, Math.max(base * 0.4, eq25W), P.gold, 'left', 'anchor', 700);
  tex(g, `y_{b,j} \\sim \\pi_{\\mathrm{roll}}(\\cdot \\mid x,\\, ${col(P.gold, 'b')})`, LX + LW * 0.5 + 32, LY + 202, 28, {
    a: Math.max(0.01, eq25W),
    write: eq25W,
    glow: 8 * subOn,
  });

  ink(
    g,
    'Intra-Subgroup Relative Advantages · 子组内独立计算相对优势',
    LX + LW * 0.5,
    LY + LH - 26,
    21,
    Math.max(base * 0.35, subOn),
    P.white,
    'center',
    'anchor',
    700,
  );

  // ── Right Panel: Eq 26 Exponential Effort Penalty Weight k(b) ──
  const RX = 1096, RY = 118, RW = 716, RH = 724;
  card(g, [RX, RY, RW, RH], P.gold, Math.max(base * 0.52, eq26W), {
    fillAlpha: 0.12,
    borderAlpha: 0.84,
    accentBar: true,
    glow: 10 * relaxOn,
  });
  ink(g, 'Eq 26 · Exponential Penalty Weight', RX + 26, RY + 32, 23, Math.max(base * 0.6, eq26W), P.gold, 'left', 'anchor', 700);
  ink(g, '指数衰减压缩权重', RX + RW - 24, RY + 32, 20, Math.max(base * 0.5, eq26W), P.gloss, 'right');

  // Eq 26 hero formula
  const eq26 = `${col(P.cyan, 'k(b)')} = k_{0} \\exp\\!\\left(-\\frac{${col(P.gold, 'b')} - b_{\\min}}{\\tau}\\right)`;
  tex(g, eq26, RX + RW * 0.5, RY + 122, 32, {
    a: Math.max(0.01, eq26W),
    write: eq26W,
    glow: 10 * curveOn,
  });

  // Exponential decay curve plot (y = 322..724)
  const ox = RX + 92, oy = RY + 576, pw = 568, ph = 336;
  for (let i = 1; i <= 3; i++) {
    const gy = oy - ph * (i / 3);
    g.line([ox, gy, ox + pw, gy], P.axis, 1, 0.3 * base, false, false, true);
  }
  g.line([ox, oy, ox + pw + 10, oy], P.white, 2.2, base, true);
  g.line([ox, oy, ox, oy - ph - 14], P.white, 2.2, base, true);
  tex(g, col(P.cyan, 'k(b)'), ox + 36, oy - ph - 14, 24, {a: base});
  ink(g, 'Effort b', ox + pw - 22, oy + 42, 20, base, P.gloss, 'right');

  // Smooth exponential decay curve
  const kPts: XY[] = Array.from({length: 61}, (_, i) => {
    const u = i / 60;
    const yVal = Math.exp(-u * 1.98);
    return [ox + pw * u, oy - ph * 0.90 * yVal] as XY;
  });

  // Shaded area under curve
  const cT = Math.max(base * 0.35, curveOn);
  const traced = trace(kPts, cT);
  if (traced.length >= 2) {
    const areaPoly: XY[] = [
      [traced[0][0], oy],
      ...traced,
      [traced[traced.length - 1][0], oy],
    ];
    g.poly(areaPoly, {fill: P.cyan, fill2: P.bg, a: 0.24 * cT, line: P.cyan, st: 0});
    g.path(traced, P.cyan, 4.0, Math.max(base * 0.5, curveOn), true, false, 12 * curveOn);
  }

  // 5 effort points riding on the exponential decay curve
  EFFORT_LEVELS.forEach((lv, i) => {
    const u = i / 4;
    const px = ox + pw * u;
    const py = oy - ph * 0.90 * Math.exp(-u * 1.98);
    const dotA = Math.max(base * 0.4, ramp(f, 1660 + i * 32, 32));
    g.line([px, oy, px, py], lv.color, 1.4, dotA * 0.5, false, false, true);
    g.dot(px, py, 9, lv.color, dotA, false, 10 * relaxOn);
    g.dot(px, py, 3.8, P.white, dotA);
    ink(g, lv.name, px, oy + 24, 20, dotA, lv.color);
  });

  // Callout annotations on curve
  ink(g, 'Tight Compression · 严厉压缩', ox + 172, oy - ph * 0.88, 20, Math.max(base * 0.3, relaxOn), P.coral);
  ink(g, 'Relaxed Budget · 平滑放宽', ox + pw - 120, oy - ph * 0.28, 20, Math.max(base * 0.3, relaxOn), P.green);

  // Bottom summary note inside right panel
  ink(g, 'Predictable Budget Control · 可预测推理预算控制', RX + RW * 0.5, RY + RH - 26, 21, Math.max(base * 0.4, relaxOn), P.gold, 'center', 'anchor', 700);
};

// ── Scene 6: The Length-Only Fragmentation Trap (Prose · Causal Contrast) ───
export const lengthOnlyFragmentationTrap: Draw = (g, b) => {
  const f = b.frame;
  const base = clamp(f / 20);
  g.camera(mix(1, 1.012, ramp(f, 740, 1000)), 0, 0, [960, 450]);

  header(
    g,
    '纯长度惩罚失效模式 · The Length-Only Fragmentation Trap',
    'Shorter Thoughts → Exploding Turns',
    base,
    P.coral,
  );

  // Beat timings (stableFrames = [934, 1705])
  const goodOn = ramp(f, 140, 42);
  const trapOn = ramp(f, 468, 44);
  const squeeze = ramp(f, 750, 120);
  const explode = ramp(f, 1060, 220);
  const overhead = ramp(f, 1392, 46);
  const transfer = ramp(f, 1740, 44);

  // ── Upper Track: Unconstrained Deliberate 3-Turn Trajectory (y = 122..412) ──
  const UX = 108, UY = 122, UW = 1704, UH = 286;
  card(g, [UX, UY, UW, UH], P.cyan, Math.max(base * 0.65, goodOn), {
    fillAlpha: 0.12,
    borderAlpha: 0.82,
    accentBar: true,
  });
  ink(g, 'Deliberate Multi-Turn Trajectory · 连贯深思轨迹', UX + 26, UY + 32, 24, base, P.cyan, 'left', 'anchor', 700);
  ink(g, '3 Deep Turns · Low Overhead · 3 轮高效闭环', UX + UW - 26, UY + 32, 21, Math.max(base * 0.5, goodOn), P.green, 'right', 'anchor', 700);

  // 3 wide cohesive blue-cyan thought blocks + 3 crisp tool execution nodes
  const trackY = UY + 126, blockH = 98;
  const turns: readonly [number, number, string, string][] = [
    [UX + 44, 306, 'Deep Reasoning 1', 'Tool Exec 1'],
    [UX + 494, 306, 'Deep Reasoning 2', 'Tool Exec 2'],
    [UX + 944, 286, 'Verify & Finalize', 'Pass Check'],
  ];
  turns.forEach(([tx, tw, thLbl, toolLbl], idx) => {
    const tA = Math.max(base * 0.45, ramp(f, 160 + idx * 70, 36));
    g.gradRect([tx, trackY, tw, blockH], P.blue, P.cyan, {
      dir: 'x',
      a: tA * 0.72,
      line: P.white,
      st: 1.5,
      glow: 8 * goodOn,
    });
    ink(g, thLbl, tx + tw * 0.5, trackY + 36, 21, tA, P.white, 'center', 'anchor', 700);
    ink(g, 'Complete Plan · 推理想透', tx + tw * 0.5, trackY + 68, 20, tA * 0.9, P.bg);

    // Arrow to tool chip
    const toolX = tx + tw + 24;
    g.line([tx + tw + 4, trackY + blockH * 0.5, toolX - 4, trackY + blockH * 0.5], P.green, 2.4, tA, true);
    g.gradRect([toolX, trackY + 16, 104, blockH - 32], P.green, P.bg, {
      dir: 'y',
      a: tA * 0.34,
      line: P.green,
      st: 1.8,
    });
    ink(g, toolLbl, toolX + 52, trackY + blockH * 0.5, 20, tA, P.white);
  });

  // Clean early finish marker
  const doneX = UX + 1408;
  g.dot(doneX, trackY + blockH * 0.5, 26, P.green, Math.max(base * 0.45, goodOn) * 0.25, false, 12);
  check(g, doneX, trackY + blockH * 0.5, 24, P.green, Math.max(base * 0.55, goodOn));
  ink(g, 'Clean Pass', doneX + 92, trackY + blockH * 0.5 - 14, 22, Math.max(base * 0.55, goodOn), P.green, 'center', 'anchor', 700);
  ink(g, '低延迟收敛', doneX + 92, trackY + blockH * 0.5 + 18, 20, Math.max(base * 0.55, goodOn), P.gloss);

  // ── Lower Track: Length-Only Penalty -> Fragmented 12+ Turn Explosion (y = 438..782) ──
  const LX = 108, LY = 438, LW = 1704, LH = 342;
  const lowA = Math.max(base * 0.52, trapOn);
  card(g, [LX, LY, LW, LH], P.coral, lowA, {
    fillAlpha: mix(0.10, 0.18, explode),
    borderAlpha: 0.88,
    accentBar: true,
    glow: 12 * explode,
  });
  ink(g, 'Length-Only Penalty · 纯长度惩罚引发轮次碎片化暴增', LX + 26, LY + 32, 24, lowA, P.coral, 'left', 'anchor', 700);
  ink(g, '12+ Hasty Tool Calls & Retries · 试错与返工剧增', LX + LW - 26, LY + 32, 21, Math.max(lowA * 0.4, explode), P.orange, 'right', 'anchor', 700);

  // 12 fragmented micro-thought slivers + 12 coral tool-call retries stretching across the entire width!
  const fragY = LY + 124, fragH = 96;
  const N_FRAG = 12;
  const startX = LX + 34;
  const totalSpan = LW - 68;
  const pairW = totalSpan / N_FRAG;

  for (let i = 0; i < N_FRAG; i++) {
    const appear = i < 3 ? Math.max(lowA * 0.65, squeeze) : ramp(f, 1050 + (i - 3) * 28, 34);
    if (appear <= 0.01) continue;
    const px = startX + i * pairW;
    // Thought block gets squeezed skinny by length-only clamp
    const thW = mix(46, 26, squeeze);
    g.gradRect([px, fragY + 12, thW, fragH - 24], P.blue, P.lightCyan, {
      dir: 'y',
      a: appear * 0.72,
      line: P.cyan,
      st: 1.2,
    });
    // Oversized coral/orange hasty tool call + retry spike!
    const toolX = px + thW + 8;
    const toolW = Math.max(44, pairW - thW - 18);
    const spikeH = fragH * (0.72 + 0.28 * hash(i, 5));
    g.gradRect([toolX, fragY + (fragH - spikeH) * 0.5, toolW, spikeH], P.coral, P.orange, {
      dir: 'y',
      a: appear * 0.82,
      line: P.gold,
      st: 1.3,
      glow: 8 * explode,
    });
    mono(g, `T${i + 1}`, toolX + toolW * 0.5, fragY + fragH * 0.5, 20, appear, P.white);

    // Retry arc looping back on every other step
    if (i > 0 && i % 2 === 1 && explode > 0.1) {
      g.bezier(
        [toolX + toolW * 0.5, fragY - 4],
        [toolX + toolW * 0.5, fragY - 36],
        [px - pairW * 0.4, fragY - 36],
        [px - pairW * 0.4, fragY - 4],
        P.orange,
        {st: 1.8, a: appear * explode * 0.8, arrow: true, dashed: true},
      );
    }
  }

  // Compression clamp callout on first thought sliver
  if (squeeze > 0.05) {
    ink(g, 'Squeezed Thought · 单轮被压扁', LX + 186, LY + 82, 20, squeeze, P.gold);
    ink(g, 'Trial-and-Error Retry Cascade · 琐碎工具试错级联', LX + 980, LY + 82, 20, explode, P.coral, 'center', 'anchor', 700);
  }

  // Latency / Overhead meter climbing inside lower card (y = 682..754)
  const mX = LX + 34, mY = LY + 252, mW = LW - 68, mH = 58;
  g.gradRect([mX, mY, mW, mH], P.bg, P.bg, {a: lowA * 0.6, line: P.axis, st: 1.2});
  const barFillW = mW * mix(0.24, 0.94, Math.max(squeeze * 0.4, explode));
  g.gradRect([mX + 4, mY + 6, barFillW - 8, mH - 12], P.orange, P.coral, {
    dir: 'x',
    a: Math.max(lowA * 0.35, overhead) * 0.72,
    line: P.gold,
    st: 1.2,
    glow: 10 * overhead,
  });
  ink(g, 'Total Wall-Clock Latency & Environment Overhead · 总耗时与环境开销飙升 ↑', mX + 22, mY + 29, 21, Math.max(lowA * 0.5, overhead), P.white, 'left', 'anchor', 700);

  // ── Bottom 3-Pill Diagnostic Strip (y = 804..868) ──
  const pills: readonly [string, Ink, number][] = [
    ['Turns Explode: 3 → 12+', P.coral, explode],
    ['Environment Overhead ↑', P.orange, overhead],
    ['Poor Cross-Harness Transfer · 难迁移', P.gold, transfer],
  ];
  pills.forEach(([txt, c, pA], idx) => {
    const px = 108 + idx * 580;
    const pw = 544;
    const a = Math.max(base * 0.3, pA);
    g.gradRect([px, 804, pw, 62], c, P.bg, {
      dir: 'x',
      a: a * 0.24,
      line: c,
      st: 1.6,
      glow: 8 * pA,
    });
    cross(g, px + 34, 835, 16, c, a);
    ink(g, txt, px + 60, 835, 21, a, P.white, 'left', 'anchor', 700);
  });
};

// ── Scene 7: Joint Reasoning-Token & Interaction-Turn Penalty (Eq 27 · 3D) ──
export const jointTurnPenalty: Draw = (g, b) => {
  const f = b.frame;
  const base = clamp(f / 20);
  g.camera(mix(1, 1.015, ramp(f, 540, 1000)), 0, 0, [960, 460]);

  header(
    g,
    'Eq 27 · 词元与轮次联合效率惩罚 · Joint Token + Turn Penalty',
    'Complete Thinking per Turn',
    base,
    P.cyan,
  );

  // Beat timings (stableFrames = [910, 1675])
  const eq27W = ramp(f, 36, 48); // finishes at f=84 (far before 910!)
  const capOn = ramp(f, 540, 38);
  const lenOn = ramp(f, 696, 38);
  const turnOn = ramp(f, 828, 38);
  const kbOn = ramp(f, 1044, 38);
  const flowOn = ramp(f, 1240, 68);

  // ── Top Hero Eq 27 Card (y = 118..296) ──
  const EX = 108, EY = 118, EW = 1704, EH = 178;
  card(g, [EX, EY, EW, EH], P.cyan, Math.max(base * 0.7, eq27W), {
    fillAlpha: 0.14,
    borderAlpha: 0.88,
    accentBar: true,
    glow: 10 * turnOn,
  });
  ink(g, 'Eq 27 · Joint Efficiency Penalty', EX + 26, EY + 30, 22, base, P.cyan, 'left', 'anchor', 700);
  ink(g, '同时约束推理词元与交互轮次', EX + EW - 26, EY + 30, 20, base, P.gloss, 'right');

  const eq27 =
    `r_{b,j}^{\\mathrm{eff}} = -\\min\\!\\left\\{${col(P.coral, 'C_{\\max}')},\\; ` +
    `${col(P.purple, 'k(b)')}\\!\\left(` +
    `${col(P.cyan, '\\frac{\\ell_{b,j}}{L_{\\mathrm{norm}}}')} + ` +
    `${col(P.gold, '\\gamma\\,\\frac{n_{b,j}}{N_{\\mathrm{norm}}}')}` +
    `\\right)\\right\\}`;

  tex(g, eq27, EX + EW * 0.5, EY + 106, 36, {
    a: Math.max(0.01, eq27W),
    write: eq27W,
    glow: 8 * kbOn,
  });

  // ── Lower-Left: 3D Capped Joint Cost Surface via cinema3d.ts (y = 322..846) ──
  const SX = 108, SY = 322, SW = 1020, SH = 524;
  card(g, [SX, SY, SW, SH], P.blue, base * 0.92, {
    fillAlpha: 0.10,
    borderAlpha: 0.80,
  });
  ink(g, '3D Joint Cost Surface · 联合惩罚 3D 曲面', SX + 26, SY + 32, 22, base, P.white, 'left', 'anchor', 700);
  ink(g, 'Flat Plateau = Cap', SX + SW - 26, SY + 32, 20, Math.max(base * 0.45, capOn), P.coral, 'right');

  // Slowly orbiting 3D perspective camera (strictly confined inside SY+60..SY+SH-28)
  const yaw = -0.68 + 0.12 * Math.sin(f * 0.008);
  const cam = makeCam3D({
    yaw,
    pitch: 0.46,
    dist: 6.0,
    cx: SX + SW * 0.5,
    cy: SY + SH * 0.51,
    scale: 760,
    target: [0, 0, 0.42],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.2, 1.2],
    yRange: [-1.2, 1.2],
    z: 0,
    stepX: 0.48,
    stepY: 0.48,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.28 * base,
    borderAlpha: 0.65 * base,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.2, 1.2],
    yRange: [-1.2, 1.2],
    zRange: [0, 1.15],
    origin: [-1.2, -1.2, 0],
    ticks: 4,
    color: P.white,
    a: 0.85 * base,
  });

  // 3D Cost Surface z = min(0.92, 0.78 * u_norm + 0.86 * v_norm)
  const CAP = 0.92;
  const costFn = (u: number, v: number) => {
    const un = (u + 1.2) / 2.4;
    const vn = (v + 1.2) / 2.4;
    return Math.min(CAP, 0.78 * un + 0.86 * vn);
  };

  drawSurface3D(g, cam, costFn, [-1.2, 1.2], [-1.2, 1.2], {
    nu: 16,
    nv: 16,
    color: P.cyan,
    color2: P.gold,
    wireColor: P.white,
    wireSt: 0.65,
    a: 0.74 * base,
    yMaxScreen: 830,
    opacityFn: (_u, _v, z, shade) => base * shade * (z >= CAP - 0.02 ? 0.56 : 0.78),
  });

  // Highlight cap contour ridge where 0.78*un + 0.86*vn = CAP
  const ridgePts: Vec3[] = [];
  for (let i = 0; i <= 24; i++) {
    const un = i / 24;
    const vn = (CAP - 0.78 * un) / 0.86;
    if (vn >= 0 && vn <= 1) {
      ridgePts.push([-1.2 + un * 2.4, -1.2 + vn * 2.4, CAP + 0.015]);
    }
  }
  if (ridgePts.length >= 2) {
    drawCurve3D(g, cam, ridgePts, P.coral, {st: 3.4, a: Math.max(base * 0.45, capOn), glow: 12 * capOn});
  }

  // Animated descent trajectory on the 3D surface: from high-turn fragmented point -> deep low-turn sweet spot!
  const traj3D: Vec3[] = Array.from({length: 29}, (_, i) => {
    const t = i / 28;
    const u = mix(0.18, -0.48, t);
    const v = mix(1.02, -0.80, ease(t));
    return [u, v, costFn(u, v) + 0.03];
  });
  const trajCount = Math.max(2, Math.floor(2 + 27 * Math.max(base * 0.25, flowOn)));
  drawCurve3D(g, cam, traj3D.slice(0, trajCount), P.green, {st: 4.0, a: Math.max(base * 0.4, flowOn), glow: 12 * flowOn});
  const tip3D = traj3D[trajCount - 1];
  const tipProj = cam.project(tip3D);
  if (tipProj.visible) {
    g.dot(tipProj.x, tipProj.y, 9, P.green, Math.max(base * 0.5, flowOn), false, 14);
    g.dot(tipProj.x, tipProj.y, 4, P.white, Math.max(base * 0.5, flowOn));
  }

  // Clean 3D axis labels pinned safely around the perimeter
  const pxEnd = cam.project([1.32, -1.2, 0]);
  const pyEnd = cam.project([-1.2, 1.32, 0]);
  const pzEnd = cam.project([-1.2, -1.2, 1.24]);
  if (pxEnd.visible) tex(g, col(P.cyan, '\\ell_{b,j}'), pxEnd.x + 12, Math.min(820, pxEnd.y + 8), 24, {a: Math.max(base * 0.6, lenOn)});
  if (pyEnd.visible) tex(g, col(P.gold, 'n_{b,j}'), pyEnd.x - 16, Math.min(820, pyEnd.y + 8), 24, {a: Math.max(base * 0.6, turnOn)});
  if (pzEnd.visible) tex(g, '|r^{\\mathrm{eff}}|', pzEnd.x, Math.max(SY + 64, pzEnd.y - 12), 22, {a: base, color: P.white});

  // ── Lower-Right: Dual-Incentive Compass (y = 322..846) ──
  const CX = 1160, CY = 322, CW = 652, CH = 524;
  card(g, [CX, CY, CW, CH], P.green, Math.max(base * 0.55, flowOn), {
    fillAlpha: 0.12,
    borderAlpha: 0.84,
    accentBar: true,
    glow: 10 * flowOn,
  });
  ink(g, 'Dual-Incentive Compass · 双向效率罗盘', CX + 26, CY + 32, 22, base, P.white, 'left', 'anchor', 700);

  // 2D coordinate quadrant inside compass card
  const qx = CX + 84, qy = CY + 414, qw = 508, qh = 310;
  g.line([qx, qy, qx + qw, qy], P.white, 2.0, base, true);
  g.line([qx, qy, qx, qy - qh], P.white, 2.0, base, true);
  ink(g, 'Reasoning Depth / Turn · 单轮推理深度', qx + qw * 0.5, qy + 34, 20, base, P.cyan);
  ink(g, 'Turns', qx - 12, qy - qh + 6, 20, base, P.gold, 'right');

  // Upper-left red danger zone: Fragmented & Hasty
  g.gradRect([qx + 10, qy - qh + 12, qw * 0.45, qh * 0.44], P.coral, P.bg, {
    dir: 'y',
    a: base * 0.24,
    line: P.coral,
    st: 1.4,
  });
  ink(g, 'Shallow & Fragmented', qx + 10 + qw * 0.225, qy - qh + 52, 20, base, P.coral, 'center', 'anchor', 700);
  ink(g, '浅思多轮试错', qx + 10 + qw * 0.225, qy - qh + 84, 20, base, P.gloss);

  // Lower-right green target zone: Complete Thinking, Fewer Turns
  g.gradRect([qx + qw * 0.52, qy - qh * 0.46, qw * 0.46, qh * 0.42], P.green, P.bg, {
    dir: 'y',
    a: Math.max(base * 0.2, flowOn * 0.36),
    line: P.green,
    st: 2.0,
    glow: 12 * flowOn,
  });
  check(g, qx + qw * 0.56, qy - qh * 0.34, 16, P.green, Math.max(base * 0.4, flowOn));
  ink(g, 'Deep & Concise', qx + qw * 0.77, qy - qh * 0.34, 21, Math.max(base * 0.5, flowOn), P.green, 'center', 'anchor', 700);
  ink(g, '单轮深思 · 少走弯路', qx + qw * 0.75, qy - qh * 0.16, 20, Math.max(base * 0.5, flowOn), P.white);

  // Diagonal policy gradient pull arrow from top-left -> bottom-right
  const pullPath = hPath([qx + qw * 0.28, qy - qh * 0.64], [qx + qw * 0.70, qy - qh * 0.26], 24);
  g.path(trace(pullPath, Math.max(0.25, flowOn)), P.gold, 3.6, Math.max(base * 0.45, flowOn), true, false, 10 * flowOn);
  if (flowOn > 0.2) {
    packet(g, pullPath, cycle(f, 84, 0), P.gold, flowOn, 6.5);
  }

  // Bottom callout
  ink(g, 'Capped Penalty Protects Long Solves · 封顶护航', CX + CW * 0.5, CY + CH - 24, 20, Math.max(base * 0.4, capOn), P.gloss);
};

// ── Scene 8: Heavy-Tail Distribution & Subgroup Quantile Shift (Eq 28–29) ───
function heavyTailPdf(u: number): number {
  // Smooth right-skewed log-normal shape over u in [0, 1]
  const x = Math.max(0.02, u * 4.4);
  const mu = 0.28, sig = 0.68;
  const z = (Math.log(x) - mu) / sig;
  return Math.exp(-0.5 * z * z) / (x * sig * 2.5066);
}

export const heavyTailQuantile: Draw = (g, b) => {
  const f = b.frame;
  const base = clamp(f / 20);
  g.camera(mix(1, 1.014, ramp(f, 990, 900)), 0, 0, [960, 440]);

  header(
    g,
    'Eq 28–29 · 重尾轨迹与子组下分位数截断 · Heavy-Tail Quantile Shift',
    'Restores Upper-Tail Gradient',
    base,
    P.green,
  );

  // Beat timings (stableFrames = [910, 1657])
  const flatWarn = ramp(f, 560, 46);
  const eq28W = ramp(f, 990, 48); // starts AFTER 910, finishes at 1038!
  const shiftT = ramp(f, 1180, 140); // smooth float slide of penalty ramp to quantile q_{x,b}!
  const eq29W = ramp(f, 1360, 50); // finishes at 1410, far before 1657!
  const restoreOn = ramp(f, 1580, 48);

  // ── Main Stage: Heavy-Tail Density + Shifting Penalty Ramp (y = 118..612) ──
  const MX = 108, MY = 118, MW = 1704, MH = 492;
  card(g, [MX, MY, MW, MH], P.cyan, base * 0.94, {
    fillAlpha: 0.10,
    borderAlpha: 0.80,
  });

  const ox = MX + 98, oy = MY + 422, pw = 1520, ph = 326;
  g.line([ox, oy, ox + pw + 12, oy], P.white, 2.2, base, true);
  g.line([ox, oy, ox, oy - ph - 14], P.white, 2.2, base, true);
  ink(g, 'Trajectory Length & Turns · 长程轨迹分布', ox + pw - 16, oy + 36, 21, base, P.gloss, 'right');
  ink(g, 'Penalty / Density', ox + 16, oy - ph - 24, 20, base, P.white, 'left');

  // Heavy-tail density mountain (soft translucent cyan-blue filled curve)
  const pdfPts: XY[] = Array.from({length: 81}, (_, i) => {
    const u = i / 80;
    const h = clamp(heavyTailPdf(u) * 1.15);
    return [ox + pw * u, oy - ph * 0.78 * h] as XY;
  });
  g.poly([[ox, oy], ...pdfPts, [ox + pw, oy]], {
    fill: P.blue,
    fill2: P.bg,
    a: 0.34 * base,
    line: P.lightCyan,
    st: 2.0,
  });
  ink(g, 'Heavy-Tail Rollout Density · 重尾分布', ox + pw * 0.26, oy - ph * 0.66, 20, base * 0.9, P.lightCyan);

  // Cap ceiling line C_max
  const capY = oy - ph * 0.84;
  g.line([ox, capY, ox + pw, capY], P.coral, 2.2, base * 0.9, false, false, true);
  tex(g, col(P.coral, 'C_{\\max}'), ox - 18, capY, 24, {a: base, align: 'right'});

  // Shifting penalty curve: origin slides continuously from u=0 -> u=Q_U (0.34)!
  const Q_U = 0.34;
  const origU = mix(0.0, Q_U, shiftT);
  const rampSpan = 0.42; // hits C_max over 0.42 of axis width
  const hitU = origU + rampSpan;

  const penPts: XY[] = Array.from({length: 81}, (_, i) => {
    const u = i / 80;
    const pen = clamp((u - origU) / rampSpan);
    return [ox + pw * u, oy - ph * 0.84 * pen] as XY;
  });

  // Dual-layer smooth cross-fade of penalty curve color (coral saturated -> green active!)
  if (1 - shiftT > 0.01) {
    g.path(penPts, P.coral, 4.4, base * (1 - shiftT), true, false, 12 * flatWarn * (1 - shiftT));
  }
  if (shiftT > 0.01) {
    g.path(penPts, P.green, 4.4, base * shiftT, true, false, 14 * shiftT);
  }

  // Sample hard-problem rollouts riding in the heavy upper tail (u = 0.44 .. 0.84)
  const tailUs = [0.44, 0.52, 0.60, 0.68, 0.76, 0.84];
  for (const u of tailUs) {
    const px = ox + pw * u;
    const pen = clamp((u - origU) / rampSpan);
    const py = oy - ph * 0.84 * pen;
    // Cross-fade coral trapped dots -> glowing green differentiated dots!
    if (1 - shiftT > 0.01) g.dot(px, py, 8.5, P.coral, base * (1 - shiftT), false, 10);
    if (shiftT > 0.01) g.dot(px, py, 8.5, P.green, base * shiftT, false, 12);
    g.dot(px, py, 3.5, P.white, base);
  }

  // Phase 1 Callout: Zero Upper-Tail Gradient (fades out cleanly as shiftT rises)
  const warnA = flatWarn * (1 - shiftT);
  if (warnA > 0.01) {
    const wx = ox + pw * 0.66;
    g.gradRect([wx - 230, capY - 62, 460, 50], P.coral, P.bg, {
      dir: 'x',
      a: warnA * 0.32,
      line: P.coral,
      st: 1.6,
    });
    ink(g, 'Zero Upper-Tail Gradient · 上尾撞顶失梯度', wx, capY - 37, 21, warnA, P.coral, 'center', 'anchor', 700);
  }

  // Phase 2 Quantile Laser Line + Restored Slope Callout
  if (shiftT > 0.02) {
    const qx = ox + pw * Q_U;
    g.line([qx, oy, qx, oy - ph - 4], P.green, 3.2, shiftT, false, true, false, 12);
    tex(g, col(P.green, 'q_{x,b}^{\\ell},\\, q_{x,b}^{n}'), qx + 18, oy - ph + 16, 24, {
      a: shiftT,
      align: 'left',
    });
    ink(g, 'Subgroup Lower Quantile · 子组下分位数', qx + 18, oy - ph + 50, 20, shiftT, P.gloss, 'left');

    const sx = ox + pw * (origU + rampSpan * 0.56);
    const sy = oy - ph * 0.42;
    g.gradRect([sx + 38, sy - 26, 444, 54], P.green, P.bg, {
      dir: 'x',
      a: restoreOn * 0.30,
      line: P.green,
      st: 1.8,
      glow: 10 * restoreOn,
    });
    ink(g, 'Sharp Relative Gradient Restored · 恢复压缩斜率', sx + 260, sy + 1, 20, restoreOn, P.green, 'center', 'anchor', 700);
    // Keep hitU subtly marked
    g.dot(ox + pw * Math.min(1, hitU), capY, 6, P.gold, shiftT * 0.9);
  }

  // ── Bottom Equation Deck: Eq 28 & Eq 29 (y = 638..846) ──
  const BY = 638, BH = 208;
  // Left: Eq 28
  const L28W = 684;
  card(g, [108, BY, L28W, BH], P.green, Math.max(base * 0.35, eq28W), {
    fillAlpha: 0.12,
    borderAlpha: 0.82,
    accentBar: true,
    glow: 8 * shiftT,
  });
  ink(g, 'Eq 28 · Subgroup Empirical Lower Quantiles', 134, BY + 30, 21, Math.max(base * 0.4, eq28W), P.green, 'left', 'anchor', 700);
  const eq28 =
    `${col(P.green, 'q_{x,b}^{\\ell}')} = \\mathrm{Quantile}_{\\alpha}(\\{\\ell_{b,j}\\}),\\quad ` +
    `${col(P.green, 'q_{x,b}^{n}')} = \\mathrm{Quantile}_{\\alpha}(\\{n_{b,j}\\})`;
  tex(g, eq28, 108 + L28W * 0.5, BY + 124, 24, {
    a: Math.max(0.01, eq28W),
    write: eq28W,
  });

  // Right: Eq 29
  const R29X = 824, R29W = 988;
  card(g, [R29X, BY, R29W, BH], P.cyan, Math.max(base * 0.35, eq29W), {
    fillAlpha: 0.14,
    borderAlpha: 0.86,
    accentBar: true,
    glow: 10 * restoreOn,
  });
  ink(g, 'Eq 29 · Quantile-Shifted Excess Penalty (Only Excess > 0 Penalized)', R29X + 26, BY + 30, 21, Math.max(base * 0.4, eq29W), P.cyan, 'left', 'anchor', 700);
  const eq29 =
    `r_{b,j}^{\\mathrm{eff}} = -\\min\\!\\left\\{C_{\\max},\\; k(b)\\!\\left(` +
    `\\frac{[\\ell_{b,j} - ${col(P.green, 'q_{x,b}^{\\ell}')}]_+}{L_{\\mathrm{norm}}} + ` +
    `\\gamma\\frac{[n_{b,j} - ${col(P.green, 'q_{x,b}^{n}')}]_+}{N_{\\mathrm{norm}}}` +
    `\\right)\\right\\}`;
  tex(g, eq29, R29X + R29W * 0.5, BY + 124, 26, {
    a: Math.max(0.01, eq29W),
    write: eq29W,
    glow: 8 * restoreOn,
  });
};

// ── Scene 9: Strict Positive–Negative Ordering Preservation (Eq 30–31) ──────
export const orderingPreservation: Draw = (g, b) => {
  const f = b.frame;
  const base = clamp(f / 20);
  g.camera(mix(1, 1.014, ramp(f, 860, 900)), 0, 0, [960, 460]);

  header(
    g,
    'Eq 30–31 · 正负样本严格保序不变式 · Positive–Negative Ordering',
    'Correctness Always First',
    base,
    P.green,
  );

  // Beat timings (stableFrames = [916, 1662])
  const eq30W = ramp(f, 470, 48); // finishes at f=518 (far before 916!)
  const shiftOn = ramp(f, 700, 96); // trajectories shift down within their bands
  const gapOn = ramp(f, 1056, 56);
  const eq31W = ramp(f, 1140, 50); // starts AFTER 916, finishes at 1190 (far before 1662!)
  const ruleOn = ramp(f, 1554, 48);

  // ── Left-Center: Vertical Reward Ruler & Separated Positive/Negative Bands ──
  const RX = 108, RY = 118, RW = 840, RH = 728;
  card(g, [RX, RY, RW, RH], P.cyan, base * 0.94, {
    fillAlpha: 0.10,
    borderAlpha: 0.80,
  });
  ink(g, 'Shaped Reward Spectrum · 综合奖励严格隔离带', RX + 26, RY + 32, 23, base, P.white, 'left', 'anchor', 700);

  // Calibrated vertical scale mapping reward R in [-0.75, +1.05] -> screen y in [794, 186]
  const yTop = RY + 84; // +1.0 -> y = 202
  const yBot = RY + RH - 52; // -0.7 -> y = 794
  const C_MAX = 0.62; // illustrative C_max < 1 -> gap [0, 0.38]
  const yOf = (val: number) => mix(yBot, yTop, (val + 0.72) / 1.72);

  const axisX = RX + 162;
  g.line([axisX, yBot + 8, axisX, yTop - 22], P.white, 2.4, base, true);

  // Key tick marks: +1, 1 - C_max, 0, -C_max
  const ticks: readonly [number, string, Ink][] = [
    [1.0, '1', P.green],
    [1.0 - C_MAX, '1 - C_{\\max}', P.gold],
    [0.0, '0', P.coral],
    [-C_MAX, '-C_{\\max}', P.orange],
  ];
  for (const [val, lbl, c] of ticks) {
    const ty = yOf(val);
    g.line([axisX - 8, ty, RX + RW - 36, ty], c, 1.5, base * 0.55, false, false, true);
    tex(g, col(c, lbl), axisX - 18, ty, 22, {a: base, align: 'right'});
  }

  const bandX = axisX + 26, bandW = RW - 224;

  // Upper Emerald Band: Successful Trajectories [1 - C_max, 1]
  const yPosTop = yOf(1.0), yPosBot = yOf(1.0 - C_MAX);
  g.gradRect([bandX, yPosTop, bandW, yPosBot - yPosTop], P.green, P.cyan, {
    dir: 'y',
    a: base * 0.24,
    line: P.green,
    st: 2.0,
    glow: 10 * gapOn,
  });
  ink(g, 'Successful Rollouts · 成功轨迹', bandX + 18, yPosTop + 26, 21, base, P.green, 'left', 'anchor', 700);
  tex(g, `R = 1`, bandX + bandW - 18, yPosTop + 26, 22, {a: base, color: P.white, align: 'right'});

  // 7 successful trajectory dots smoothly shifting by their individual efficiency penalty
  const posPenalties = [0.06, 0.14, 0.22, 0.31, 0.40, 0.51, 0.59];
  posPenalties.forEach((pen, i) => {
    const val = 1.0 - pen * shiftOn;
    const dx = mix(bandX + 52, bandX + bandW - 52, i / 6);
    const dy = yOf(val);
    g.dot(dx, dy, 8.5, P.green, base, false, 10);
    g.dot(dx, dy, 3.5, P.white, base);
  });
  ink(g, 'Concise Pass ↑ · 精简优先', bandX + 132, yPosTop + 62, 20, Math.max(base * 0.35, shiftOn), P.lightCyan);
  ink(g, 'Longest Pass ≥ Floor · 最低成功保底', bandX + bandW - 180, yPosBot - 22, 20, Math.max(base * 0.35, gapOn), P.gold);

  // Impenetrable Glowing Gold Margin Band: (0, 1 - C_max)
  const yZero = yOf(0.0);
  g.gradRect([bandX, yPosBot + 2, bandW, yZero - yPosBot - 4], P.gold, P.bg, {
    dir: 'x',
    a: Math.max(base * 0.12, gapOn * 0.28),
    line: P.gold,
    st: 2.2,
    glow: 14 * gapOn,
  });
  const midGapY = (yPosBot + yZero) * 0.5;
  ink(g, 'Impenetrable Safety Margin · 安全鸿沟', bandX + bandW * 0.5, midGapY - 16, 22, Math.max(base * 0.45, gapOn), P.gold, 'center', 'anchor', 700);
  tex(g, `${col(P.gold, '1 - C_{\\max} > 0')}`, bandX + bandW * 0.5, midGapY + 22, 26, {
    a: Math.max(base * 0.45, gapOn),
    glow: 10 * gapOn,
  });

  // Lower Coral Band: Failed Trajectories [-C_max, 0]
  const yNegBot = yOf(-C_MAX);
  g.gradRect([bandX, yZero, bandW, yNegBot - yZero], P.coral, P.orange, {
    dir: 'y',
    a: base * 0.22,
    line: P.coral,
    st: 2.0,
  });
  ink(g, 'Failed Rollouts · 失败轨迹', bandX + 18, yNegBot - 24, 21, base, P.coral, 'left', 'anchor', 700);
  tex(g, `R = 0`, bandX + bandW - 18, yNegBot - 24, 22, {a: base, color: P.white, align: 'right'});

  const negPenalties = [0.04, 0.12, 0.21, 0.30, 0.42, 0.52, 0.60];
  negPenalties.forEach((pen, i) => {
    const val = 0.0 - pen * shiftOn;
    const dx = mix(bandX + 52, bandX + bandW - 52, i / 6);
    const dy = yOf(val);
    g.dot(dx, dy, 8.5, P.coral, base, false, 8);
    g.dot(dx, dy, 3.5, P.white, base);
  });

  // ── Right Column: Eq 30, Eq 31, and Invariant Takeaways ──
  const PX = 980, PW = 832;

  // Card 1: Eq 30 (y = 118..336)
  card(g, [PX, 118, PW, 218], P.cyan, Math.max(base * 0.6, eq30W), {
    fillAlpha: 0.14,
    borderAlpha: 0.85,
    accentBar: true,
  });
  ink(g, 'Eq 30 · Shaped Reward · 合成总奖励', PX + 26, 150, 22, Math.max(base * 0.65, eq30W), P.cyan, 'left', 'anchor', 700);
  const eq30 =
    `\\widetilde{R}_{b,j} = ${col(P.green, 'R_{b,j}')} + ${col(P.cyan, 'r_{b,j}^{\\mathrm{eff}}')},\\quad ` +
    `r_{b,j}^{\\mathrm{eff}} \\in [-C_{\\max},\\, 0]`;
  tex(g, eq30, PX + PW * 0.5, 242, 30, {
    a: Math.max(0.01, eq30W),
    write: eq30W,
  });

  // Card 2: Eq 31 (y = 364..606)
  card(g, [PX, 364, PW, 242], P.gold, Math.max(base * 0.45, eq31W), {
    fillAlpha: 0.14,
    borderAlpha: 0.88,
    accentBar: true,
    glow: 12 * gapOn,
  });
  ink(g, 'Eq 31 · Strict Ordering Invariant · 严格保序不等式', PX + 26, 396, 22, Math.max(base * 0.5, eq31W), P.gold, 'left', 'anchor', 700);
  const eq31 =
    `${col(P.gold, 'C_{\\max} < 1')} \\implies ` +
    `\\min_{R=1}\\widetilde{R}_{b,j} \\ge ${col(P.green, '1 - C_{\\max}')} > ${col(P.coral, '0')} \\ge \\max_{R=0}\\widetilde{R}_{b,j}`;
  tex(g, eq31, PX + PW * 0.5, 496, 28, {
    a: Math.max(0.01, eq31W),
    write: eq31W,
    glow: 8 * ruleOn,
  });
  ink(g, 'Every Success Strictly Outranks Every Failure · 成功严格高于失败', PX + PW * 0.5, 570, 20, Math.max(base * 0.35, eq31W), P.gloss);

  // Card 3: Two crisp invariant guarantees (y = 634..846)
  card(g, [PX, 634, PW, 212], P.green, Math.max(base * 0.45, ruleOn), {
    fillAlpha: 0.14,
    borderAlpha: 0.86,
    accentBar: true,
    glow: 10 * ruleOn,
  });
  check(g, PX + 46, 696, 20, P.green, Math.max(base * 0.45, ruleOn));
  ink(g, 'Correctness Always Comes First · 绝不牺牲正确率换精简', PX + 76, 696, 23, Math.max(base * 0.45, ruleOn), P.white, 'left', 'anchor', 700);
  check(g, PX + 46, 774, 20, P.cyan, Math.max(base * 0.45, ruleOn));
  ink(g, 'Efficiency Breaks Ties Only Within Same Class · 类内精简排序', PX + 76, 774, 22, Math.max(base * 0.45, ruleOn), P.lightCyan, 'left', 'anchor', 700);
};
