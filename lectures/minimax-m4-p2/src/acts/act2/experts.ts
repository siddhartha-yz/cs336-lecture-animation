// Act 2 · Scenes 1–4: 28 Scale-Out RL Experts (Table 1), CISPO + FP4 (Eq 21–22),
// LM Head Softmax Drift Question (Eq 23), and AdamW Epsilon Damping Reveal (Eq 24).
import {makeCam3D, drawGrid3D} from '../../cinema3d';
import {
  P, card, check, clamp, col, cycle, dimTo, ease, fall, hash, header, hPath, ink,
  intervals, mix, mono, packet, ramp, sPath, tex, trace, type Draw, type Ink, type XY,
} from './kit';

// ── Scene 1: Scale-Out 28 Parallel RL Experts (Table 1) ─────────────────────
const EXPERT_DOMAINS: readonly {
  name: string;
  zh: string;
  count: number;
  c1: Ink;
  c2: Ink;
  beat: number;
}[] = [
  {name: 'Coding', zh: '代码工程', count: 9, c1: P.cyan, c2: P.blue, beat: 1446},
  {name: 'Terminal & Agent', zh: '终端与智能体', count: 6, c1: P.green, c2: P.cyan, beat: 1530},
  {name: 'Computer Use', zh: '桌面操作 CUA', count: 4, c1: P.gold, c2: P.orange, beat: 1686},
  {name: 'Design & Artifacts', zh: '设计与代码产物', count: 2, c1: P.purple, c2: P.magenta, beat: 1770},
  {name: 'Science', zh: '科学计算', count: 2, c1: P.lightCyan, c2: P.blue, beat: 1872},
  {name: 'Finance', zh: '金融分析', count: 2, c1: P.gold, c2: P.green, beat: 1932},
  {name: 'Cybersecurity', zh: '网络安全', count: 1, c1: P.coral, c2: P.orange, beat: 1998},
  {name: 'Legal · Circuit', zh: '法务与电路工程', count: 2, c1: P.pink, c2: P.purple, beat: 2106},
];

export const scaleOut28Experts: Draw = (g, b) => {
  const f = b.frame;
  const base = clamp(f / 20);
  g.camera(mix(1, 1.015, ramp(f, 954, 900)), 0, 0, [960, 460]);

  header(
    g,
    'Table 1 · 28 并行领域专精 RL 专家 · 28 Parallel RL Specialists',
    '7+ Domains · 28 Experts',
    base,
    P.cyan,
  );

  // Beats
  const conflictOn = ramp(f, 180, 38);
  const sparkOn = ramp(f, 680, 44);
  const sftOn = ramp(f, 954, 42);
  const fanOn = ramp(f, 1140, 48);
  const tableOn = ramp(f, 1380, 40);
  const conflictDim = dimTo(1 - sftOn * 0.72, 0.28);

  // ── Upper Left: Monolithic Generalist Interference ──
  const MLX = 108, MLY = 114, MLW = 768, MLH = 208;
  card(g, [MLX, MLY, MLW, MLH], P.coral, Math.max(base * 0.55, conflictOn) * conflictDim, {
    fillAlpha: 0.14,
    borderAlpha: 0.72,
    accentBar: true,
    glow: 8 * sparkOn * conflictDim,
  });
  ink(g, 'Monolithic Generalist · 单一通才梯度冲突', MLX + 24, MLY + 30, 22, conflictOn * conflictDim, P.coral, 'left', 'anchor', 700);

  const clashX = MLX + 540, clashY = MLY + 124;
  const sources: readonly [string, number, Ink, number][] = [
    ['Long Horizon · 长视界', MLY + 74, P.cyan, 520],
    ['Tool Protocol · 工具协议', MLY + 124, P.gold, 576],
    ['Reward Sparsity · 奖励稀疏', MLY + 174, P.purple, 648],
  ];
  for (const [idx, [lbl, sy, c, stF]] of sources.entries()) {
    const t = Math.max(base * 0.35, ramp(f, stF - 180, 36));
    ink(g, lbl, MLX + 26, sy, 20, t * conflictDim, c, 'left');
    const p = hPath([MLX + 286, sy], [clashX - 36, clashY], 22);
    g.path(trace(p, Math.max(0.25, ramp(f, stF - 100, 44))), c, 2.4, t * conflictDim * 0.85);
    packet(g, p, cycle(f, 72, idx * 0.33), c, t * conflictDim, 5.5);
  }
  // Colliding core + interference sparks
  const pulse = 1 + 0.14 * Math.sin(f * 0.16);
  g.dot(clashX, clashY, 26 * pulse, P.coral, conflictOn * conflictDim * 0.26, false, 16 * sparkOn);
  g.dot(clashX, clashY, 15, P.orange, conflictOn * conflictDim * 0.9, false, 10 * sparkOn);
  ink(g, 'Interference', clashX + 124, clashY - 16, 20, sparkOn * conflictDim, P.coral);
  ink(g, '跨域干扰', clashX + 124, clashY + 14, 20, sparkOn * conflictDim, P.gloss);

  // ── Upper Right: Shared SFT Cold-Start Hub ──
  const SRX = 916, SRY = 114, SRW = 896, SRH = 208;
  const hubA = Math.max(base * 0.45, sftOn);
  card(g, [SRX, SRY, SRW, SRH], P.cyan, hubA, {
    fillAlpha: 0.20,
    borderAlpha: 0.92,
    accentBar: true,
    glow: 14 * sftOn,
    fill2: P.blue,
  });
  ink(g, 'Shared SFT Cold-Start Checkpoint · 共享冷启动基座', SRX + 26, SRY + 32, 23, hubA, P.white, 'left', 'anchor', 700);
  ink(g, 'Heterogeneous Accelerators · 异构集群独立并行扩展', SRX + 26, SRY + 66, 20, Math.max(hubA * 0.6, ramp(f, 1270, 36)), P.lightCyan, 'left');

  // Luminous SFT Core pill inside hub
  const coreX = SRX + 26, coreY = SRY + 96, coreW = 410, coreH = 88;
  g.gradRect([coreX, coreY, coreW, coreH], P.cyan, P.blue, {
    a: hubA * 0.34,
    line: P.cyan,
    st: 1.8,
    glow: 10 * sftOn,
  });
  ink(g, '2.74T Total · 66B Active · 1M Context', coreX + coreW * 0.5, coreY + 30, 20, hubA, P.white, 'center', 'number', 700);
  ink(g, 'Zero Cross-Domain Interference · 零干扰', coreX + coreW * 0.5, coreY + 62, 20, hubA, P.gold);

  // Live specialist counter readout inside hub right
  const litCount = EXPERT_DOMAINS.reduce((acc, d) => acc + d.count * ramp(f, d.beat, 24), 0);
  const shownCount = Math.max(0, Math.min(28, Math.round(litCount)));
  const cntBoxX = SRX + 464, cntBoxY = SRY + 96, cntBoxW = 404, cntBoxH = 88;
  g.gradRect([cntBoxX, cntBoxY, cntBoxW, cntBoxH], P.green, P.bg, {
    dir: 'y',
    a: hubA * 0.24,
    line: P.green,
    st: 1.6,
    glow: 10 * tableOn,
  });
  ink(g, 'Parallel RL Experts · 并行专家计数', cntBoxX + cntBoxW * 0.5, cntBoxY + 26, 20, hubA, P.gloss);
  mono(g, `${shownCount} / 28`, cntBoxX + cntBoxW * 0.5, cntBoxY + 62, 30, Math.max(hubA * 0.6, fanOn), P.gold);

  // ── Fan-Out Cables from SFT Hub down to the 8 Domain Cards ──
  const GRID_X = 108, GRID_Y = 386, COL_W = 404, COL_GAP = 28, ROW_H = 200, ROW_GAP = 26;
  const hubOutY = SRY + SRH;
  for (let i = 0; i < 4; i++) {
    const d = EXPERT_DOMAINS[i];
    const cx = GRID_X + i * (COL_W + COL_GAP) + COL_W * 0.5;
    const sx = mix(SRX + 120, SRX + SRW - 120, i / 3);
    const cableT = Math.max(base * 0.25, ramp(f, 1140 + i * 24, 48));
    const lit = ramp(f, d.beat, 30);
    const p = sPath([sx, hubOutY], [cx, GRID_Y]);
    g.path(trace(p, cableT), d.c1, mix(1.6, 2.8, lit), Math.max(base * 0.2, fanOn) * mix(0.45, 0.95, lit), false, false, 8 * lit);
    if (fanOn > 0.2) {
      packet(g, p, cycle(f, 84, i * 0.21), d.c1, fanOn * mix(0.4, 1, lit), 5.5);
    }
  }

  // ── Lower 2×4 Luminous Specialist Mosaic (Table 1 Exact Counts) ──
  EXPERT_DOMAINS.forEach((d, idx) => {
    const colIdx = idx % 4;
    const rowIdx = Math.floor(idx / 4);
    const x = GRID_X + colIdx * (COL_W + COL_GAP);
    const y = GRID_Y + rowIdx * (ROW_H + ROW_GAP);
    const lit = ramp(f, d.beat, 34);
    const cardA = Math.max(base * 0.36, sftOn * 0.52, lit);

    card(g, [x, y, COL_W, ROW_H], d.c1, cardA, {
      fillAlpha: mix(0.08, 0.22, lit),
      borderAlpha: mix(0.45, 0.95, lit),
      st: mix(1.4, 2.4, lit),
      glow: 14 * lit,
      fill2: P.bg,
    });

    // Header row inside card
    ink(g, d.name, x + 20, y + 32, 22, cardA, P.white, 'left', 'anchor', 700);
    mono(g, `${d.count}`, x + COL_W - 22, y + 32, 26, cardA, P.gold, 'right');
    ink(g, d.zh, x + 20, y + 64, 20, cardA * 0.88, P.gloss, 'left');

    // Exact count of luminous specialist blocks inside lower area (y+88..y+180)
    const bx0 = x + 20, by0 = y + 92, bw = COL_W - 40, bh = 86;
    const cols = d.count === 9 ? 9 : d.count === 6 ? 6 : d.count === 4 ? 4 : d.count;
    const gap = cols >= 6 ? 6 : 10;
    const cellW = (bw - gap * (cols - 1)) / cols;
    for (let k = 0; k < d.count; k++) {
      const kLit = ramp(f, d.beat + k * 6, 22);
      const cellA = Math.max(cardA * 0.32, kLit);
      const cx = bx0 + k * (cellW + gap);
      g.gradRect([cx, by0, cellW, bh], d.c1, d.c2, {
        dir: 'y',
        a: cellA * mix(0.42, 0.92, kLit),
        line: P.white,
        st: 1.1,
        glow: 10 * kLit,
      });
      if (cols <= 4) {
        mono(g, `E${k + 1}`, cx + cellW * 0.5, by0 + bh * 0.5, 20, cellA, P.bg);
      }
    }
  });

  // Bottom exact Table 1 ledger
  ink(
    g,
    'Table 1: 9 + 6 + 4 + 2 + 2 + 2 + 1 + 2 = 28 Experts · 独立专精并行训练',
    960,
    854,
    22,
    Math.max(base * 0.4, tableOn),
    P.gold,
    'center',
    'number',
    700,
  );
};

// ── Scene 2: CISPO Objective & FP4 Precision Alignment (Eq 21–22) ───────────
export const cispoObjective: Draw = (g, b) => {
  const f = b.frame;
  const base = clamp(f / 20);
  g.camera(mix(1, 1.015, ramp(f, 640, 900)), 0, 0, [960, 450]);

  header(
    g,
    'Eq 21–22 · CISPO 截断重要性采样目标 · Clipped IS Objective',
    'FP4 RL ↔ FP4 Inference',
    base,
    P.cyan,
  );

  // Beat timings (ensuring ZERO half-written tex at stableFrames 946 & 1718!)
  const eq21W = ramp(f, 320, 52); // done at f=372
  const eq22W = ramp(f, 400, 46); // done at f=446
  const clipOn = ramp(f, 642, 42);
  const sgOn = ramp(f, 1100, 38);
  const advOn = ramp(f, 1220, 38);
  const normOn = ramp(f, 1368, 42);
  const fp4On = ramp(f, 1730, 42);

  // ── Left-Top Hero Equation Card (Eq 21 & Eq 22) ──
  const EX = 108, EY = 120, EW = 1084, EH = 344;
  card(g, [EX, EY, EW, EH], P.cyan, Math.max(base * 0.65, eq21W), {
    fillAlpha: 0.16,
    borderAlpha: 0.85,
    accentBar: true,
    glow: 10 * clipOn,
  });

  ink(g, 'Eq 21 · CISPO Objective', EX + 26, EY + 30, 22, Math.max(base * 0.7, eq21W), P.cyan, 'left', 'anchor', 700);
  ink(g, '上界截断 + 止梯度 + 跨轨迹词元归一化', EX + EW - 24, EY + 30, 20, Math.max(base * 0.5, eq21W), P.gloss, 'right');

  const eq21 =
    `\\mathcal{J}_{\\mathrm{CISPO}}(\\theta) = \\mathbb{E}\\!\\left[` +
    `${col(P.gold, '\\frac{1}{\\sum_{i=1}^{G} |y_{i}|}')}` +
    `\\sum_{i=1}^{G} \\sum_{t=1}^{|y_{i}|} ` +
    `${col(P.cyan, '\\mathrm{sg}[\\min(r_{i,t}(\\theta),\\, c)]')}\\,` +
    `${col(P.green, '\\hat{A}_{i,t}')}\\,` +
    `${col(P.purple, '\\log \\pi_{\\theta}(y_{i,t} \\mid x, y_{i,<t})')}` +
    `\\right]`;

  tex(g, eq21, EX + EW * 0.5, EY + 148, 28, {
    a: Math.max(0.01, eq21W),
    write: eq21W,
    glow: 8 * sgOn,
  });

  g.line([EX + 28, EY + 232, EX + EW - 28, EY + 232], P.axis, 1.1, Math.max(base * 0.4, eq22W) * 0.55);

  ink(g, 'Eq 22 · IS Ratio', EX + 26, EY + 286, 22, Math.max(base * 0.5, eq22W), P.lightCyan, 'left', 'anchor', 700);
  const eq22 =
    `${col(P.cyan, 'r_{i,t}(\\theta)')} = \\frac{\\pi_{\\theta}(y_{i,t} \\mid x, y_{i,<t})}{\\pi_{\\mathrm{old}}(y_{i,t} \\mid x, y_{i,<t})}`;
  tex(g, eq22, EX + 640, EY + 288, 28, {
    a: Math.max(0.01, eq22W),
    write: eq22W,
    glow: 6 * clipOn,
  });

  // ── Left-Bottom: 3 Color-Coded Mechanism Pills + Token-Level Length Norm Visual ──
  const NX = 108, NY = 492, NW = 1084, NH = 346;
  card(g, [NX, NY, NW, NH], P.gold, Math.max(base * 0.48, sgOn * 0.7, normOn), {
    fillAlpha: 0.12,
    borderAlpha: 0.75,
    accentBar: true,
    glow: 10 * normOn,
  });

  // Three top chips inside lower card
  const chips: readonly [string, string, Ink, number][] = [
    ['Stop-Gradient Lock', '截断权止梯度', P.cyan, sgOn],
    ['Token Advantage × Log-Prob', '保留全词元梯度', P.green, advOn],
    ['Total-Token Norm', '跨轨迹总词元归一', P.gold, normOn],
  ];
  chips.forEach(([en, zh, c, active], idx) => {
    const cx = NX + 24 + idx * 352;
    const cw = 332;
    const ca = Math.max(base * 0.4, active);
    g.gradRect([cx, NY + 20, cw, 82], c, P.bg, {
      dir: 'y',
      a: ca * mix(0.14, 0.34, active),
      line: c,
      st: mix(1.2, 2.2, active),
      glow: 10 * active,
    });
    ink(g, en, cx + cw * 0.5, NY + 48, 20, ca, P.white, 'center', 'anchor', 700);
    ink(g, zh, cx + cw * 0.5, NY + 78, 20, ca * 0.9, c);
  });

  // Proportional rollout bars showing long vs concise rollouts weighted evenly per token
  ink(g, 'Equal Per-Token Weight · 长轨迹不淹没精简解', NX + 26, NY + 136, 21, Math.max(base * 0.45, normOn), P.white, 'left', 'anchor', 700);
  const barX = NX + 220, barW = 790;
  // Long rollout (16 tokens)
  ink(g, 'Long Rollout', NX + 26, NY + 194, 20, Math.max(base * 0.45, normOn), P.gloss, 'left');
  intervals(g, [barX, NY + 170, barW, 46], 16, Math.max(base * 0.4, normOn), {
    c1: P.blue,
    c2: P.cyan,
    hi1: P.gold,
    hi2: P.cyan,
    base: 0.45,
    lit: i => normOn * (0.28 + 0.52 * Math.max(0, Math.sin((f * 0.06) - i * 0.35))),
  });
  // Concise rollout (5 tokens)
  ink(g, 'Concise Rollout', NX + 26, NY + 268, 20, Math.max(base * 0.45, normOn), P.green, 'left');
  intervals(g, [barX, NY + 244, barW * (5 / 16), 46], 5, Math.max(base * 0.4, normOn), {
    c1: P.green,
    c2: P.cyan,
    hi1: P.gold,
    hi2: P.green,
    base: 0.52,
    lit: i => normOn * (0.45 + 0.55 * Math.max(0, Math.sin((f * 0.06) - i * 0.4))),
  });
  ink(g, 'Every token shares 1 / Σ|y| · 逐词元公平加权', barX + barW * (5 / 16) + 26, NY + 268, 20, Math.max(base * 0.35, normOn), P.gold, 'left');

  // ── Right-Top: Upper-Clipping Curve min(r, c) ──
  const PX = 1224, PY = 120, PW = 588, PH = 436;
  card(g, [PX, PY, PW, PH], P.cyan, Math.max(base * 0.55, clipOn), {
    fillAlpha: 0.14,
    borderAlpha: 0.85,
    glow: 10 * clipOn,
  });
  ink(g, 'Upper-Clipped IS Weight · 上界截断曲线', PX + 24, PY + 32, 22, Math.max(base * 0.65, clipOn), P.white, 'left', 'anchor', 700);

  const ox = PX + 76, oy = PY + 368, axW = 468, axH = 266;
  // Grid
  for (let i = 1; i <= 3; i++) {
    const gy = oy - axH * (i / 3);
    g.line([ox, gy, ox + axW, gy], P.axis, 1, 0.3 * base);
  }
  g.line([ox, oy, ox + axW, oy], P.white, 2.2, base, true);
  g.line([ox, oy, ox, oy - axH - 12], P.white, 2.2, base, true);
  tex(g, 'r_{i,t}(\\theta)', ox + axW - 36, oy + 32, 22, {a: base, color: P.gloss});
  tex(g, '\\min(r, c)', ox + 64, oy - axH - 12, 22, {a: base, color: P.cyan});

  // Unclipped diagonal reference y = r (dashed)
  const capU = 0.52;
  const capX = ox + axW * capU;
  const capY = oy - axH * 0.68;
  g.line([ox, oy, ox + axW * 0.78, oy - axH * 1.02], P.axis, 1.8, base * 0.65, false, false, true);

  // Dashed gold threshold c line
  g.line([ox, capY, ox + axW - 14, capY], P.gold, 2.0, Math.max(base * 0.4, clipOn), false, false, true);
  tex(g, col(P.gold, 'c'), ox - 24, capY, 24, {a: Math.max(base * 0.4, clipOn)});
  ink(g, 'Clip Ceiling · 上界 c', ox + axW - 16, capY - 22, 20, Math.max(base * 0.35, clipOn), P.gold, 'right');

  // Clipped response polyline: rising cyan ramp + flat glowing plateau
  const curvePts: XY[] = [
    [ox, oy],
    [capX, capY],
    [ox + axW - 16, capY],
  ];
  const curveT = Math.max(base * 0.45, ramp(f, 620, 60));
  g.path(trace(curvePts, curveT), P.cyan, 4.2, Math.max(base * 0.6, clipOn), true, false, 12 * clipOn);

  // Animated probe gliding along r and locking at ceiling c
  const probeU = cycle(f, 180, 0.12);
  const prX = mix(ox + 22, ox + axW - 26, probeU);
  const prY = prX <= capX ? mix(oy, capY, (prX - ox) / (capX - ox)) : capY;
  g.dot(prX, prY, 9, P.gold, Math.max(base * 0.4, clipOn), false, 12);
  g.dot(prX, prY, 3.8, P.white, Math.max(base * 0.4, clipOn));

  // Stop-gradient badge above plateau
  if (sgOn > 0.02) {
    g.gradRect([capX + 18, capY + 26, 204, 62], P.cyan, P.bg, {
      dir: 'y',
      a: sgOn * 0.32,
      line: P.cyan,
      st: 1.6,
      glow: 10 * sgOn,
    });
    tex(g, col(P.cyan, '\\mathrm{sg}[\\cdot]'), capX + 120, capY + 58, 24, {a: sgOn});
  }

  // ── Right-Bottom: FP4 RL Training ↔ FP4 Inference Precision Lock ──
  const FX = 1224, FY = 584, FW = 588, FH = 254;
  const fA = Math.max(base * 0.45, fp4On);
  card(g, [FX, FY, FW, FH], P.green, fA, {
    fillAlpha: mix(0.10, 0.24, fp4On),
    borderAlpha: mix(0.5, 0.95, fp4On),
    accentBar: true,
    glow: 14 * fp4On,
  });
  ink(g, 'Native FP4 Precision Alignment · 原生 FP4 对齐', FX + 26, FY + 32, 22, fA, P.white, 'left', 'anchor', 700);

  const boxW = 224, boxH = 104, boxY = FY + 70;
  g.gradRect([FX + 26, boxY, boxW, boxH], P.cyan, P.blue, {
    dir: 'y',
    a: fA * mix(0.24, 0.46, fp4On),
    line: P.cyan,
    st: 2,
    glow: 10 * fp4On,
  });
  ink(g, 'FP4 RL Train', FX + 26 + boxW * 0.5, boxY + 38, 22, fA, P.white, 'center', 'anchor', 700);
  ink(g, '在线策略训练', FX + 26 + boxW * 0.5, boxY + 72, 20, fA, P.lightCyan);

  g.gradRect([FX + FW - 26 - boxW, boxY, boxW, boxH], P.green, P.blue, {
    dir: 'y',
    a: fA * mix(0.24, 0.46, fp4On),
    line: P.green,
    st: 2,
    glow: 10 * fp4On,
  });
  ink(g, 'FP4 Inference', FX + FW - 26 - boxW * 0.5, boxY + 38, 22, fA, P.white, 'center', 'anchor', 700);
  ink(g, '线上部署推理', FX + FW - 26 - boxW * 0.5, boxY + 72, 20, fA, P.green);

  // Bidirectional lock bridge
  const brX0 = FX + 26 + boxW + 10, brX1 = FX + FW - 26 - boxW - 10, brY = boxY + boxH * 0.5;
  g.line([brX0, brY - 10, brX1, brY - 10], P.gold, 2.8, fA, true, false, false, 10 * fp4On);
  g.line([brX1, brY + 10, brX0, brY + 10], P.green, 2.8, fA, true, false, false, 10 * fp4On);
  ink(g, 'Zero Precision Mismatch · 消除训练推理失配', FX + FW * 0.5, FY + 216, 20, Math.max(fA * 0.5, fp4On), P.green);
};

// ── Scene 3: LM Head Softmax Residual Drift Question (Eq 23 · QUESTION) ─────
// CRITICAL: Leave (960, 831..843) and y=770..890 100% CLEAR for the 3.0s golden countdown arc!
export const lmHeadDriftQuestion: Draw = (g, b) => {
  const f = b.frame;
  const base = clamp(f / 20);
  g.camera(mix(1, 1.012, ramp(f, 880, 900)), 0, 0, [960, 420]);

  header(
    g,
    'Eq 23 · LM Head 词表残差梯度漂移 · Softmax Residual Drift',
    'Hybrid Optimizers · Question',
    base,
    P.gold,
  );

  // Beat timings (stableFrames = [1096, 1961])
  const muonOn = ramp(f, 460, 38);
  const adamOn = ramp(f, 600, 38);
  const eq23W = ramp(f, 870, 48); // done at f=918 (well before 1096)
  const sampW = ramp(f, 1130, 42); // done at f=1172
  const unsampW = ramp(f, 1440, 44); // done at f=1484 (well before 1961)
  const blowUp = ramp(f, 1920, 120); // smooth amplification of residuals
  const askOn = ramp(f, 1980, 44);

  // ── Top-Left: Hybrid Optimizer Split Panel ──
  const OX = 108, OY = 116, OW = 474, OH = 296;
  card(g, [OX, OY, OW, OH], P.blue, Math.max(base * 0.65, muonOn), {
    fillAlpha: 0.14,
    borderAlpha: 0.8,
    accentBar: true,
  });
  ink(g, 'Hybrid Optimizers · 混合优化器分工', OX + 24, OY + 30, 22, base, P.white, 'left', 'anchor', 700);

  // Muon block
  g.gradRect([OX + 22, OY + 64, OW - 44, 92], P.cyan, P.blue, {
    dir: 'x',
    a: Math.max(base * 0.4, muonOn) * 0.34,
    line: P.cyan,
    st: 1.8,
    glow: 8 * muonOn,
  });
  ink(g, '2D Backbone Matrices', OX + 40, OY + 96, 21, Math.max(base * 0.5, muonOn), P.white, 'left', 'anchor', 700);
  ink(g, '二维主干权重矩阵', OX + 40, OY + 128, 20, Math.max(base * 0.5, muonOn), P.gloss, 'left');
  ink(g, '→ Muon', OX + OW - 40, OY + 110, 24, Math.max(base * 0.5, muonOn), P.cyan, 'right', 'anchor', 700);

  // AdamW block (LM Head highlighted)
  g.gradRect([OX + 22, OY + 178, OW - 44, 98], P.coral, P.orange, {
    dir: 'x',
    a: Math.max(base * 0.4, adamOn) * 0.36,
    line: P.coral,
    st: 2.0,
    glow: 12 * adamOn,
  });
  ink(g, 'Emb · Norm · LM Head', OX + 40, OY + 210, 21, Math.max(base * 0.5, adamOn), P.white, 'left', 'anchor', 700);
  ink(g, '词表输出层行权重', OX + 40, OY + 244, 20, Math.max(base * 0.5, adamOn), P.gold, 'left');
  ink(g, '→ AdamW', OX + OW - 40, OY + 226, 24, Math.max(base * 0.5, adamOn), P.coral, 'right', 'anchor', 700);

  // ── Top-Right: Eq 23 LM Head Row Gradient & Split Cases ──
  const EX = 614, EY = 116, EW = 1198, EH = 296;
  card(g, [EX, EY, EW, EH], P.cyan, Math.max(base * 0.65, eq23W), {
    fillAlpha: 0.14,
    borderAlpha: 0.85,
    accentBar: true,
    glow: 8 * unsampW,
  });
  ink(g, 'Eq 23 · LM Head Row Gradient · 输出层行梯度', EX + 26, EY + 30, 22, Math.max(base * 0.65, eq23W), P.cyan, 'left', 'anchor', 700);

  const eq23 =
    `g_{t,k} = -A_{t} \\Big(${col(P.cyan, '\\mathbf{1}[y_{t} = k]')} - ${col(P.coral, '\\pi_{\\theta}(k \\mid x, y_{<t})')}\\Big) h_{t}`;
  tex(g, eq23, EX + EW * 0.5, EY + 114, 34, {
    a: Math.max(0.01, eq23W),
    write: eq23W,
    glow: 8 * unsampW,
  });

  // Two split derivation boxes underneath Eq 23
  const splitY = EY + 186, splitH = 88, halfW = (EW - 68) * 0.5;
  g.gradRect([EX + 24, splitY, halfW, splitH], P.cyan, P.bg, {
    dir: 'y',
    a: Math.max(base * 0.25, sampW) * 0.26,
    line: P.cyan,
    st: 1.5,
  });
  ink(g, 'Sampled (1 token)', EX + 42, splitY + 26, 20, Math.max(base * 0.35, sampW), P.cyan, 'left', 'anchor', 700);
  tex(g, `k = y_{t} :\\; -A_{t}(1 - \\pi_{\\theta})h_{t}`, EX + 42, splitY + 60, 22, {
    a: Math.max(0.01, sampW),
    write: sampW,
    align: 'left',
  });

  const rightSplitX = EX + 44 + halfW;
  g.gradRect([rightSplitX, splitY, halfW, splitH], P.coral, P.bg, {
    dir: 'y',
    a: Math.max(base * 0.25, unsampW) * 0.30,
    line: P.coral,
    st: 1.8,
    glow: 10 * blowUp,
  });
  ink(g, 'Unsampled (Almost Full Vocab)', rightSplitX + 18, splitY + 26, 20, Math.max(base * 0.35, unsampW), P.coral, 'left', 'anchor', 700);
  tex(g, `k \\neq y_{t} :\\; +A_{t}\\,${col(P.coral, '\\pi_{\\theta}(k)')}\\,h_{t}`, rightSplitX + 18, splitY + 60, 22, {
    a: Math.max(0.01, unsampW),
    write: unsampW,
    align: 'left',
  });

  // ── Lower Panorama: 3D Vocabulary Probability Ribbon & Residual Drift Skyline (y=438..752) ──
  // STRICTLY ends at y=752 so (960, 831) countdown arc has 138px clear space below!
  const VX = 108, VY = 438, VW = 1704, VH = 314;
  card(g, [VX, VY, VW, VH], P.axis, base * 0.92, {
    fillAlpha: 0.10,
    borderAlpha: 0.72,
  });

  // Subtle 3D perspective floor grid receding into the vocabulary horizon
  const cam = makeCam3D({
    yaw: -0.06,
    pitch: 0.36,
    dist: 6.2,
    cx: 960,
    cy: 642,
    scale: 880,
    target: [0, 0, 0],
  });
  drawGrid3D(g, cam, {
    xRange: [-3.8, 3.8],
    yRange: [-1.1, 1.1],
    z: 0,
    stepX: 0.76,
    stepY: 0.55,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.24 * base,
    borderAlpha: 0.45 * base,
    st: 1.1,
  });

  const floorY = VY + VH - 46; // 706
  g.line([VX + 32, floorY, VX + VW - 32, floorY], P.white, 2.0, base * 0.9);
  ink(g, 'Vocabulary Token Index k · 全词表维度', VX + 36, floorY + 26, 20, base * 0.85, P.gloss, 'left');
  ink(g, 'Almost Entire Vocabulary Unsampled · 未采样词元占比近全词表', VX + VW - 36, floorY + 26, 20, Math.max(base * 0.45, unsampW), P.coral, 'right');

  // 46 bars across vocabulary: index 7 is the single sampled token y_t; all others are unsampled k != y_t
  const N_BARS = 46;
  const SAMP_IDX = 7;
  const spanW = VW - 84;
  const barStep = spanW / N_BARS;
  const barW = Math.max(12, barStep - 8);

  for (let i = 0; i < N_BARS; i++) {
    const bx = VX + 42 + i * barStep;
    if (i === SAMP_IDX) {
      const h = 192 * Math.max(base * 0.5, sampW);
      g.gradRect([bx - 2, floorY - h, barW + 4, h], P.cyan, P.blue, {
        dir: 'y',
        a: Math.max(base * 0.6, sampW),
        line: P.white,
        st: 1.6,
        glow: 14,
      });
      ink(g, 'Sampled', bx + barW * 0.5, floorY - h - 42, 20, Math.max(base * 0.55, sampW), P.cyan, 'center', 'anchor', 700);
      tex(g, 'y_{t}', bx + barW * 0.5, floorY - h - 18, 22, {a: Math.max(base * 0.55, sampW), color: P.white});
    } else {
      const tinyH = 4 + 5 * hash(i, 3);
      const wave = 0.72 + 0.28 * Math.sin(f * 0.08 + i * 0.45);
      const driftH = (58 + 38 * hash(i, 7)) * wave;
      const h = mix(tinyH, driftH, blowUp);
      // Smooth dual-layer cross-fade from dim cyan/gloss microscopic ticks to glowing coral drift bars!
      const tinyA = base * (1 - blowUp * 0.85);
      if (tinyA > 0.01) {
        g.data([bx, floorY - h, barW, h], P.lightCyan, tinyA * 0.55);
      }
      if (blowUp > 0.01) {
        g.gradRect([bx, floorY - h, barW, h], P.coral, P.orange, {
          dir: 'y',
          a: blowUp * 0.88,
          line: P.gold,
          st: 0.9,
          glow: 10 * blowUp,
        });
      }
    }
  }

  // Callout floating cleanly over the right half of the panorama (y=470..568)
  const quietA = unsampW * fall(f, 1890, 42);
  if (quietA > 0.01) {
    ink(g, 'Microscopic Residuals · 微小残差贴近零线', VX + 1080, VY + 62, 24, quietA, P.lightCyan, 'center', 'anchor', 700);
  }
  if (askOn > 0.01) {
    g.gradRect([VX + 640, VY + 26, 1020, 96], P.gold, P.bg, {
      dir: 'x',
      a: askOn * 0.24,
      line: P.gold,
      st: 2.2,
      glow: 14 * askOn,
    });
    ink(
      g,
      'Why Do Microscopic Residuals Blow Up Under AdamW?',
      VX + 1150,
      VY + 58,
      25,
      askOn,
      P.gold,
      'center',
      'question',
      700,
    );
    ink(
      g,
      '微小残差为何在 AdamW 下引发全词表参数漂移？',
      VX + 1150,
      VY + 94,
      22,
      askOn,
      P.white,
      'center',
      'question',
    );
  }
};

// ── Scene 4: AdamW Epsilon Damping Reveal & FP4 Stability (Eq 24) ───────────
export const adamwEpsilonReveal: Draw = (g, b) => {
  const f = b.frame;
  const base = clamp(f / 20);
  g.camera(mix(1, 1.014, ramp(f, 1320, 1000)), 0, 0, [960, 460]);

  header(
    g,
    'Eq 24 · AdamW ε 择频阻尼与 FP4 稳定性 · Selective ε Damping',
    'Residual ≪ ε ≪ Signal',
    base,
    P.gold,
  );

  // Beat timings (stableFrames = [1234, 2258])
  const eq24W = ramp(f, 340, 48); // done at f=388 (well before 1234)
  const trapOn = ramp(f, 520, 44);
  const fixT = ramp(f, 1340, 140); // smooth epsilon glide from 10^-8.2 -> 10^-5.0
  const dampOn = ramp(f, 1760, 44);
  const fp4On = ramp(f, 2140, 44);
  const masterOn = ramp(f, 2400, 42);
  const stochOn = ramp(f, 2520, 42);

  // ── Top-Left: Eq 24 Hero Equation Card ──
  const EX = 108, EY = 118, EW = 1112, EH = 224;
  card(g, [EX, EY, EW, EH], P.gold, Math.max(base * 0.65, eq24W), {
    fillAlpha: 0.14,
    borderAlpha: 0.85,
    accentBar: true,
    glow: 12 * fixT,
  });
  ink(g, 'Eq 24 · AdamW Parameter Update', EX + 26, EY + 30, 22, Math.max(base * 0.7, eq24W), P.gold, 'left', 'anchor', 700);

  // EXACT Eq 24: \varepsilon strictly OUTSIDE \sqrt{\hat{v}_k^{(s)}}!
  const eq24 =
    `\\Delta w_{k}^{(s)} = -\\eta_{s} \\frac{\\hat{m}_{k}^{(s)}}{\\sqrt{\\hat{v}_{k}^{(s)}} + ${col(P.gold, '\\varepsilon')}}`;
  tex(g, eq24, EX + 350, EY + 130, 38, {
    a: Math.max(0.01, eq24W),
    write: eq24W,
    glow: 10 * fixT,
  });

  // Right status callout inside Eq 24 card: smooth dual-layer cross-fade from Trap -> Cure
  const stX = EX + 696, stY = EY + 64, stW = 392, stH = 132;
  const trapLayer = trapOn * (1 - fixT);
  if (trapLayer > 0.01) {
    g.gradRect([stX, stY, stW, stH], P.coral, P.bg, {
      dir: 'y',
      a: trapLayer * 0.28,
      line: P.coral,
      st: 1.8,
      glow: 10 * trapLayer,
    });
    ink(g, 'Too-Small ε Trap · ε 过小陷阱', stX + stW * 0.5, stY + 34, 21, trapLayer, P.coral, 'center', 'anchor', 700);
    tex(g, `\\frac{\\hat{m}}{\\sqrt{\\hat{v}} + \\varepsilon} \\approx \\pm 1`, stX + stW * 0.5, stY + 86, 26, {
      a: trapLayer,
      color: P.white,
    });
  }
  if (fixT > 0.01) {
    g.gradRect([stX, stY, stW, stH], P.green, P.bg, {
      dir: 'y',
      a: fixT * 0.26,
      line: P.green,
      st: 2.0,
      glow: 12 * fixT,
    });
    ink(g, 'Selective Damping · 择频阻尼', stX + stW * 0.5, stY + 34, 21, fixT, P.green, 'center', 'anchor', 700);
    tex(g, `\\text{Residual} \\ll ${col(P.gold, '\\varepsilon')} \\ll \\text{Signal}`, stX + stW * 0.5, stY + 86, 24, {
      a: fixT,
      color: P.white,
    });
  }

  // ── Bottom-Left: Interactive Log-Scale Damping Filter (10^-9 to 10^-1) ──
  const GX = 108, GY = 368, GW = 1112, GH = 474;
  card(g, [GX, GY, GW, GH], P.cyan, base * 0.94, {
    fillAlpha: 0.12,
    borderAlpha: 0.80,
  });
  ink(g, 'Log-Scale Adaptive Gain Filter · 对数尺度择频阻尼曲线', GX + 26, GY + 32, 22, base, P.white, 'left', 'anchor', 700);

  const ox = GX + 90, oy = GY + 382, axW = 970, axH = 278;
  // Horizontal grid lines (gain = 0, 0.5, 1.0)
  for (const [val, lbl] of [
    [0.5, '0.5'],
    [1.0, '1.0'],
  ] as const) {
    const gy = oy - axH * val;
    g.line([ox, gy, ox + axW, gy], P.axis, 1.1, 0.35 * base, false, false, true);
    mono(g, lbl, ox - 16, gy, 20, base * 0.8, P.gloss, 'right');
  }
  g.line([ox, oy, ox + axW, oy], P.white, 2.2, base, true);
  g.line([ox, oy, ox, oy - axH - 16], P.white, 2.2, base, true);
  ink(g, 'Effective Gain', ox + 14, oy - axH - 28, 20, base, P.cyan, 'left');

  // Log10 x mapping: log10(sqrt(v)) in [-9, -1]
  const logMin = -9, logMax = -1;
  const xAtLog = (lg: number) => ox + axW * ((lg - logMin) / (logMax - logMin));

  // Tick labels 10^-9 .. 10^-1
  for (let exp = -9; exp <= -1; exp += 2) {
    const tx = xAtLog(exp);
    g.line([tx, oy - 5, tx, oy + 6], P.white, 1.8, base * 0.8);
    tex(g, `10^{${exp}}`, tx, oy + 32, 20, {a: base * 0.85, color: P.gloss});
  }
  tex(g, `\\sqrt{\\hat{v}_{k}^{(s)}}`, ox + axW - 24, oy + 62, 22, {a: base, color: P.white, align: 'right'});

  // Current epsilon exponent smoothly gliding from -8.3 (too small!) -> -5.0 (sweet spot!)
  const epsLog = mix(-8.3, -5.0, fixT);
  const epsVal = Math.pow(10, epsLog);
  const epsX = xAtLog(epsLog);

  // Shaded zones: Left Residual band (-8.2..-6.6), Right Informative band (-3.4..-1.8)
  const resX0 = xAtLog(-8.2), resX1 = xAtLog(-6.6);
  const sigX0 = xAtLog(-3.4), sigX1 = xAtLog(-1.8);
  g.gradRect([resX0, oy - axH, resX1 - resX0, axH], P.coral, P.bg, {
    dir: 'y',
    a: base * mix(0.24, 0.14, fixT),
    line: P.coral,
    st: 0,
  });
  g.gradRect([sigX0, oy - axH, sigX1 - sigX0, axH], P.green, P.bg, {
    dir: 'y',
    a: base * mix(0.14, 0.24, fixT),
    line: P.green,
    st: 0,
  });

  // Gain curve G(s) = s / (s + eps)
  const curvePts: XY[] = Array.from({length: 65}, (_, i) => {
    const lg = mix(logMin, logMax, i / 64);
    const s = Math.pow(10, lg);
    const gain = s / (s + epsVal);
    return [xAtLog(lg), oy - axH * gain] as XY;
  });
  g.path(curvePts, P.cyan, 4.0, base, true, false, 12);

  // Scatter dots riding right on the transfer curve!
  for (let i = 0; i < 9; i++) {
    const lgR = mix(-8.05, -6.75, i / 8);
    const sR = Math.pow(10, lgR);
    const gR = sR / (sR + epsVal);
    g.dot(xAtLog(lgR), oy - axH * gR, 6.5, P.coral, base * 0.95, false, 10 * (1 - fixT * 0.6));

    const lgS = mix(-3.25, -1.95, i / 8);
    const sS = Math.pow(10, lgS);
    const gS = sS / (sS + epsVal);
    g.dot(xAtLog(lgS), oy - axH * gS, 6.5, P.green, base * 0.95, false, 10 * fixT);
  }

  // Labels for the two regimes
  ink(g, 'Unsampled Residuals', (resX0 + resX1) * 0.5, oy - axH + 22, 20, base, P.coral, 'center', 'anchor', 700);
  ink(g, 'Damped ↓', (resX0 + resX1) * 0.5, oy - 54, 21, dampOn, P.green, 'center', 'anchor', 700);
  ink(g, 'Informative Signal', (sigX0 + sigX1) * 0.5, oy - axH + 22, 20, base, P.green, 'center', 'anchor', 700);
  ink(g, 'Full Adaptive Step', (sigX0 + sigX1) * 0.5, oy - axH + 54, 20, Math.max(base * 0.4, dampOn), P.white);

  // Glowing vertical Gold Threshold Gate ε
  g.line([epsX, oy, epsX, oy - axH - 6], P.gold, 3.6, base, false, true, false, 16);
  g.dot(epsX, oy - axH * 0.5, 9, P.gold, base, false, 14);
  g.dot(epsX, oy - axH * 0.5, 4, P.white, base);
  tex(g, col(P.gold, '\\varepsilon'), epsX + 24, oy - axH * 0.5 - 22, 30, {a: base, glow: 10});

  // ── Right Column: FP4 Update Quantization Sensitivity Fixes ──
  const RX = 1252, RY = 118, RW = 560, RH = 724;
  const rA = Math.max(base * 0.52, fp4On);
  card(g, [RX, RY, RW, RH], P.purple, rA, {
    fillAlpha: 0.12,
    borderAlpha: mix(0.55, 0.92, fp4On),
    accentBar: true,
    glow: 12 * fp4On,
  });
  ink(g, 'FP4 Update Sensitivity', RX + 26, RY + 34, 24, rA, P.white, 'left', 'anchor', 700);
  ink(g, '低精度更新敏感度双稳定开关', RX + 26, RY + 68, 20, rA * 0.88, P.gloss, 'left');

  // Card A: High-Precision SFT Master Weights
  const c1Y = RY + 108, c1H = 280;
  const mA = Math.max(rA * 0.65, masterOn);
  g.gradRect([RX + 24, c1Y, RW - 48, c1H], P.cyan, P.bg, {
    dir: 'y',
    a: mA * mix(0.14, 0.30, masterOn),
    line: P.cyan,
    st: mix(1.4, 2.2, masterOn),
    glow: 12 * masterOn,
  });
  check(g, RX + 52, c1Y + 34, 18, P.green, Math.max(0.25, masterOn));
  ink(g, 'High-Precision SFT Master Weights', RX + 76, c1Y + 34, 21, mA, P.white, 'left', 'anchor', 700);
  ink(g, '高精度 SFT 主权重承接微小更新', RX + 44, c1Y + 68, 20, mA * 0.9, P.lightCyan, 'left');

  // Visual: High-Precision Master -> FP4 Online Sync
  g.gradRect([RX + 48, c1Y + 108, 200, 128], P.blue, P.cyan, {
    dir: 'y',
    a: mA * 0.44,
    line: P.white,
    st: 1.4,
  });
  ink(g, 'BF16 / FP32', RX + 148, c1Y + 152, 22, mA, P.white, 'center', 'number', 700);
  ink(g, 'Master Weights', RX + 148, c1Y + 188, 20, mA, P.gold);

  g.line([RX + 258, c1Y + 172, RX + 320, c1Y + 172], P.gold, 2.8, mA, true, false, false, 8 * masterOn);

  g.gradRect([RX + 330, c1Y + 126, 162, 92], P.green, P.blue, {
    dir: 'y',
    a: mA * 0.44,
    line: P.green,
    st: 1.6,
  });
  ink(g, 'FP4 Cast', RX + 411, c1Y + 162, 22, mA, P.white, 'center', 'number', 700);
  ink(g, 'Active Policy', RX + 411, c1Y + 194, 20, mA, P.green);

  // Card B: Stochastic Rounding
  const c2Y = RY + 414, c2H = 282;
  const sA = Math.max(rA * 0.65, stochOn);
  g.gradRect([RX + 24, c2Y, RW - 48, c2H], P.green, P.bg, {
    dir: 'y',
    a: sA * mix(0.14, 0.30, stochOn),
    line: P.green,
    st: mix(1.4, 2.2, stochOn),
    glow: 12 * stochOn,
  });
  check(g, RX + 52, c2Y + 34, 18, P.green, Math.max(0.25, stochOn));
  ink(g, 'Stochastic Rounding · 随机舍入', RX + 76, c2Y + 34, 21, sA, P.white, 'left', 'anchor', 700);
  ink(g, '无偏保留微小梯度更新步长', RX + 44, c2Y + 68, 20, sA * 0.9, P.green, 'left');

  // Quantization grid diagram showing sub-step update rounding probabilistically up vs down
  const qX0 = RX + 64, qX1 = RX + RW - 64, qY = c2Y + 166;
  g.line([qX0, qY, qX1, qY], P.white, 2.2, sA);
  g.line([qX0, qY - 22, qX0, qY + 22], P.cyan, 3.0, sA);
  g.line([qX1, qY - 22, qX1, qY + 22], P.green, 3.0, sA);
  ink(g, 'FP4 Grid k', qX0, qY + 46, 20, sA, P.cyan, 'left');
  ink(g, 'FP4 Grid k+1', qX1, qY + 46, 20, sA, P.green, 'right');

  const uPos = mix(qX0 + 68, qX0 + 148, 0.5 + 0.5 * Math.sin(f * 0.04));
  g.dot(uPos, qY, 9, P.gold, sA, false, 12 * stochOn);
  g.bezier([uPos, qY - 12], [uPos + 40, qY - 68], [qX1 - 48, qY - 68], [qX1 - 4, qY - 18], P.green, {
    st: 2.4,
    a: sA,
    arrow: true,
    glow: 8 * stochOn,
  });
  ink(g, 'Unbiased Up-Round · 概率进位', (uPos + qX1) * 0.5 - 12, qY - 56, 20, sA, P.gold);
};
