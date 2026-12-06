// Act 5.4–5.6: Fig 27 DSpark Drift Question, Fig 27 Rollout Anchor Replay (RAR) Reveal, Shared Vision Encoder EPD.
import {
  Clock,
  Stage,
  P,
  bezPts,
  check,
  clamp,
  col,
  glassBox,
  hPath,
  header,
  ink,
  intervals,
  metricTile,
  mix,
  pill,
  ramp,
  span,
  stream,
  tex,
  trace,
  type XY,
} from './kit';

// Shared Fig 27 EAL trajectories across RL iterations 0..50 (matches report: 4.42 -> 4.23, RAR 4.4–4.6).
const STEPS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50] as const;
const EAL_FROZEN = [4.42, 4.39, 4.36, 4.34, 4.31, 4.29, 4.28, 4.26, 4.25, 4.24, 4.23] as const;
const EAL_UNIFORM = [4.42, 4.4, 4.37, 4.33, 4.32, 4.3, 4.27, 4.26, 4.26, 4.25, 4.24] as const;
const EAL_RAR = [4.42, 4.46, 4.49, 4.52, 4.5, 4.54, 4.56, 4.53, 4.57, 4.55, 4.58] as const;

function mapCurve(
  vals: readonly number[],
  x0: number,
  w: number,
  y0: number,
  h: number,
  yMin = 4.15,
  yMax = 4.65,
): XY[] {
  return vals.map((v, i) => {
    const px = x0 + (STEPS[i] / 50) * w;
    const py = y0 + h - ((v - yMin) / (yMax - yMin)) * h;
    return [px, py] as XY;
  });
}

// ── 5.4 · Fig 27 DSpark Drift Question (kind = question, holdFrames = 180) ──
// CRITICAL: Keep (960, 831) / (960, 843) and y >= 765 completely open for the 3.0s gold countdown arc!
export function dsparkDraftDriftQuestion(g: Stage, b: Clock) {
  const f = b.frame;
  const skel = ramp(f, -6, 26);
  const headA = ramp(f, 130, 32);
  const chartA = ramp(f, 360, 34);
  const shiftWrite = ramp(f, 620, 44);
  const frozenT = span(f, 550, 960);
  const lossBadgeA = ramp(f, 920, 32);
  const unifA = ramp(f, 1140, 30);
  const unifT = span(f, 1180, 1520);
  const askA = ramp(f, 1560, 36);

  header(g, 'Fig 27 · DSpark Speculative Drift Puzzle', '在线均匀共训为何仍救不回草稿接受长度？', skel);

  // ── Left Compact DSpark Architecture Panel (x = 135..495, y = 128..732) ────
  glassBox(g, [135, 128, 360, 604], P.cyan, skel * 0.9, {fillA: 0.15, st: 1.7});
  ink(g, 'Speculative Decoding', 315, 166, 24, skel, P.white, 'center', 'anchor', 700);
  ink(g, '投机解码草稿头', 315, 200, 20, skel, P.gloss);

  // Backbone -> hidden states -> 5-Layer DSpark Head -> Draft tokens
  pill(g, [172, 232, 286, 82], P.blue, 'MiniMax-M4 Backbone', skel, {
    sub: '主干模型隐藏状态',
    size: 21,
    subSize: 20,
    fillA: 0.36,
  });
  const hPath1 = bezPts([315, 314], [315, 354], [315, 354], [315, 392], 14);
  g.path(hPath1, P.cyan, 2.8, headA, true, false, 6 * headA);
  stream(g, f, 200, hPath1, 46, 2, P.cyan, headA, 5.5);

  pill(g, [172, 396, 286, 92], P.cyan, '5-Layer DSpark Head', headA, {
    sub: '复用主干特征预测草稿词',
    size: 21,
    subSize: 20,
    fillA: 0.42,
    glow: 8 * headA,
  });

  // Draft token tiles
  const tokX = 172;
  for (let i = 0; i < 4; i++) {
    pill(g, [tokX + i * 73, 520, 66, 46], P.lightCyan, `d${i + 1}`, headA, {size: 20, fillA: 0.34});
  }
  ink(g, 'Draft Block · 投机块', 315, 592, 20, headA, P.lightCyan);

  // Policy Shift Formula Card
  glassBox(g, [172, 622, 286, 84], P.coral, ramp(f, 600, 30), {fillA: 0.24, st: 1.6});
  ink(g, 'RL Policy Distribution Shift', 315, 648, 20, ramp(f, 600, 30), P.coral, 'center', 'anchor', 700);
  tex(g, `${col(P.coral, '\\Delta\\pi_{\\theta}')} \\;\\text{drifts over 50 iters}`, 315, 684, 22, {
    a: ramp(f, 600, 30),
    write: shiftWrite,
  });

  // ── Right Hero Fig 27 Chart (x = 545..1780, y = 128..732) ──────────────────
  glassBox(g, [545, 128, 1235, 604], P.axis, Math.max(skel * 0.45, chartA), {fillA: 0.12, st: 1.6});
  ink(g, 'Expected Acceptance Length (EAL) · 期望接受长度', 580, 162, 24, Math.max(skel * 0.5, chartA), P.white, 'left', 'anchor', 700);

  const PX = 660;
  const PY = 204;
  const PW = 1060;
  const PH = 446;

  // Horizontal gridlines (4.20 to 4.60)
  const yTicks = [4.2, 4.3, 4.4, 4.5, 4.6];
  const ca = Math.max(skel * 0.45, chartA);
  yTicks.forEach(yv => {
    const gy = PY + PH - ((yv - 4.15) / 0.5) * PH;
    g.line([PX, gy, PX + PW, gy], P.axis, 1.2, ca * 0.55, false, false, true);
    ink(g, yv.toFixed(2), PX - 16, gy, 20, ca, P.gloss, 'right', 'number');
  });

  // Axes
  g.line([PX, PY, PX, PY + PH], P.white, 2.2, ca, false, true);
  g.line([PX, PY + PH, PX + PW, PY + PH], P.white, 2.2, ca, true, true);

  // X-axis labels (0, 10, 20, 30, 40, 50 — never write "Step 50"!)
  for (let s = 0; s <= 50; s += 10) {
    const tx = PX + (s / 50) * PW;
    g.line([tx, PY + PH, tx, PY + PH + 8], P.white, 1.8, ca);
    ink(g, String(s), tx, PY + PH + 28, 20, ca, P.gloss, 'center', 'number');
  }
  ink(g, 'RL Iterations (0 → 50)', PX + PW / 2, PY + PH + 60, 21, ca, P.white, 'center', 'anchor', 700);

  // Curve 1: Frozen 5-Layer DSpark (4.42 -> 4.23, P.coral)
  const frozenPts = mapCurve(EAL_FROZEN, PX, PW, PY, PH);
  const fPart = trace(frozenPts, frozenT);
  if (fPart.length >= 2) {
    g.path(fPart, P.coral, 4.2, ca, true, false, 10);
    const tip = fPart[fPart.length - 1];
    g.dot(tip[0], tip[1], 7, P.coral, ca, true, 10);
    g.dot(tip[0], tip[1], 3, P.white, ca);
  }
  // Start marker 4.42
  if (frozenT > 0.05) {
    g.dot(frozenPts[0][0], frozenPts[0][1], 6, P.coral, ca);
    ink(g, '4.42', frozenPts[0][0] + 16, frozenPts[0][1] - 18, 21, ca, P.coral, 'left', 'number', 700);
  }

  // Crisp Frozen callout positioned cleanly below curve end (zero overlap!)
  pill(g, [1270, 586, 430, 54], P.coral, 'Frozen DSpark: 4.42 → 4.23 (-0.2)', lossBadgeA, {
    size: 20,
    fillA: 0.34,
    glow: 6 * lossBadgeA,
  });

  // Curve 2: Online Joint Co-Training with Uniform Anchors (P.purple dashed — still collapses!)
  const unifPts = mapCurve(EAL_UNIFORM, PX, PW, PY, PH);
  const uPart = trace(unifPts, unifT);
  if (uPart.length >= 2) {
    g.path(uPart, P.purple, 3.8, unifA, true, true, 10);
    const tip = uPart[uPart.length - 1];
    g.dot(tip[0], tip[1], 7, P.purple, unifA, true, 10);
    g.dot(tip[0], tip[1], 3, P.white, unifA);
  }
  pill(g, [1205, 454, 495, 64], P.purple, 'Online Co-Training (Uniform Anchors)', unifA * ramp(f, 1380, 32), {
    sub: '均匀锚点在线共训 · 依然同步塌陷',
    size: 20,
    subSize: 20,
    fillA: 0.34,
    dashed: true,
    glow: 6 * unifA,
  });

  // Luminous Gold Question Zone in open upper-right sky (y = 224..376, far above y = 765!)
  if (askA > 0.005) {
    const pulse = 0.86 + 0.14 * Math.sin(f * 0.08);
    glassBox(g, [1120, 224, 580, 154], P.gold, askA, {fillA: 0.24, glow: 14 * pulse, st: 2.2, dashed: true});
    ink(g, '?', 1192, 300, 74, askA, P.gold, 'center', 'question', 700);
    ink(g, 'Why Does Uniform Co-Training Fail?', 1254, 274, 24, askA, P.gold, 'left', 'question', 700);
    ink(g, '持续在线训练为何救不回接受长度？', 1254, 324, 22, askA, P.white, 'left', 'question', 400);
  }
  // Bottom y = 740..890 left 100% open black for automatic countdown arc at (960, 831)/(960, 843)!
}

// ── 5.5 · Fig 27 Rollout Anchor Replay (RAR) Reveal ─────────────────────────
export function rolloutAnchorReplayReveal(g: Stage, b: Clock) {
  const f = b.frame;
  const skel = ramp(f, -6, 26);
  const lowA = ramp(f, 220, 32);
  const spikeA = ramp(f, 520, 36);
  const anchorA = ramp(f, 740, 34);
  const unifWasteA = ramp(f, 920, 34);
  const rarA = ramp(f, 1320, 36);
  const rarWrite = ramp(f, 1410, 46);
  const rarCurveT = span(f, 1380, 1870);
  const rescueA = ramp(f, 1790, 34);

  header(g, 'Fig 27 · Rollout Anchor Replay (RAR)', '回放真实高熵拒收锚点，接受长度重回 4.4–4.6', skel);

  // ── Left Panel: Token Entropy Microscope & Sampling Contrast (x = 135..915, y = 124..838) ──
  glassBox(g, [135, 124, 780, 714], P.cyan, skel * 0.9, {fillA: 0.14, st: 1.7});
  ink(g, 'Trajectory Token Entropy · 轨迹逐词熵分布', 165, 158, 24, skel, P.white, 'left', 'anchor', 700);

  // 24 tokens with 5 sharp high-entropy branching spikes (indices 4, 9, 14, 19, 22)
  const spikes = new Set([4, 9, 14, 19, 22]);
  const entropies = [
    0.16, 0.12, 0.2, 0.14, 0.92, 0.18, 0.13, 0.22, 0.15, 0.88, 0.17, 0.14,
    0.19, 0.13, 0.95, 0.16, 0.15, 0.21, 0.14, 0.86, 0.18, 0.15, 0.9, 0.17,
  ];
  const barX0 = 172;
  const barW = 708;
  const baseY = 396;
  const maxBarH = 190;
  const bw = barW / entropies.length - 4;

  g.line([barX0 - 8, baseY, barX0 + barW + 8, baseY], P.white, 1.8, skel * 0.8);
  ink(g, 'Low-Entropy Boilerplate (Easy)', barX0, 424, 20, lowA, P.lightCyan, 'left');
  ink(g, 'High-Entropy Rejections (Anchors)', barX0 + barW, 424, 20, spikeA, P.coral, 'right', 'anchor', 700);

  entropies.forEach((ev, i) => {
    const isSpike = spikes.has(i);
    const bx = barX0 + i * (bw + 4);
    const hVal = isSpike ? mix(0.22, ev, spikeA) : ev;
    const bh = hVal * maxBarH;
    const by = baseY - bh;
    const c = isSpike ? P.coral : P.blue;
    const a = isSpike ? Math.max(skel * 0.4, spikeA) : Math.max(skel * 0.45, lowA);
    glassBox(g, [bx, by, bw, bh], c, a, {fillA: isSpike ? 0.55 : 0.34, glow: isSpike ? 10 * spikeA : 0, st: 1.4});
    if (isSpike && anchorA > 0.01) {
      // Gold anchor diamond above each high-entropy rejection spike
      const cx = bx + bw / 2;
      const cy = by - 14;
      g.dot(cx, cy, 6.5, P.gold, anchorA, true, 10 * anchorA);
      g.dot(cx, cy, 2.8, P.white, anchorA);
    }
  });

  // Middle Strip: Uniform Sampling (Wasted on easy tokens!)
  glassBox(g, [165, 466, 720, 146], P.purple, unifWasteA, {fillA: 0.2, st: 1.6, dashed: true});
  ink(g, 'Uniform Anchor Sampling · 均匀采样（浪费更新）', 190, 498, 22, unifWasteA, P.purple, 'left', 'anchor', 700);
  // Purple sampling markers spread uniformly across easy tokens (mostly missing spikes!)
  const unifIdx = [1, 3, 6, 8, 11, 13, 16, 18, 20, 23];
  unifIdx.forEach(idx => {
    const sx = barX0 + idx * (bw + 4) + bw / 2;
    g.line([sx, 526, sx, 566], P.purple, 3.2, unifWasteA, true);
    g.dot(sx, 526, 4.5, P.purple, unifWasteA);
  });
  ink(g, 'Updates Starve Real Drafting Block Starts · 漏掉真实高熵起点', 525, 592, 20, unifWasteA, P.gloss);

  // Bottom Strip: RAR Sampling (100% locked onto real rollout rejection anchors!)
  glassBox(g, [165, 642, 720, 168], P.green, rarA, {fillA: 0.24, glow: 10 * rarA, st: 2.0});
  ink(g, 'Rollout Anchor Replay (RAR) · 真实拒收锚点回放', 190, 676, 22, rarA, P.green, 'left', 'anchor', 700);
  for (const idx of spikes) {
    const sx = barX0 + idx * (bw + 4) + bw / 2;
    g.line([sx, 706, sx, 756], P.green, 4, rarA, true, false, false, 10 * rarA);
    g.dot(sx, 706, 6.5, P.gold, rarA, true, 10 * rarA);
    g.dot(sx, 706, 2.8, P.white, rarA);
  }
  check(g, 206, 784, 15, P.green, rarA);
  ink(g, '100% Aligned With Real Rollout Rejection Anchors', 230, 784, 20, rarA, P.white, 'left', 'anchor', 700);

  // ── Right Panel: Complete Fig 27 Chart with Emerald RAR Rescue (x = 955..1785, y = 124..838) ──
  glassBox(g, [955, 124, 830, 714], P.green, Math.max(skel * 0.5, rarA), {fillA: 0.14, glow: 6 * rescueA, st: 1.8});
  ink(g, 'Fig 27 · EAL Rescued to 4.4–4.6', 985, 158, 24, skel, P.white, 'left', 'anchor', 700);

  const PX = 1055;
  const PY = 216;
  const PW = 685;
  const PH = 436;

  // Soft emerald highlight band for target EAL range [4.40, 4.60]
  const y460 = PY + PH - ((4.6 - 4.15) / 0.5) * PH;
  const y440 = PY + PH - ((4.4 - 4.15) / 0.5) * PH;
  g.gradRect([PX, y460, PW, y440 - y460], P.green, P.bg, {
    dir: 'y',
    a: rarA * 0.24,
    line: P.green,
    st: 0,
    main: false,
  });

  [4.2, 4.3, 4.4, 4.5, 4.6].forEach(yv => {
    const gy = PY + PH - ((yv - 4.15) / 0.5) * PH;
    g.line([PX, gy, PX + PW, gy], P.axis, 1.2, skel * 0.55, false, false, true);
    ink(g, yv.toFixed(2), PX - 14, gy, 20, skel, P.gloss, 'right', 'number');
  });
  g.line([PX, PY, PX, PY + PH], P.white, 2.2, skel, false, true);
  g.line([PX, PY + PH, PX + PW, PY + PH], P.white, 2.2, skel, true, true);
  for (let s = 0; s <= 50; s += 10) {
    const tx = PX + (s / 50) * PW;
    g.line([tx, PY + PH, tx, PY + PH + 8], P.white, 1.8, skel);
    ink(g, String(s), tx, PY + PH + 26, 20, skel, P.gloss, 'center', 'number');
  }
  ink(g, 'RL Iterations (0 → 50)', PX + PW / 2, PY + PH + 56, 20, skel, P.gloss);

  // Reference dimmed baselines (Frozen + Uniform)
  const frozenPts = mapCurve(EAL_FROZEN, PX, PW, PY, PH);
  const unifPts = mapCurve(EAL_UNIFORM, PX, PW, PY, PH);
  const rarPts = mapCurve(EAL_RAR, PX, PW, PY, PH);
  g.path(frozenPts, P.coral, 3.0, skel * 0.55, true);
  g.path(unifPts, P.purple, 3.0, skel * 0.55, true, true);
  ink(g, 'Frozen / Uniform (4.23)', PX + PW - 12, frozenPts[frozenPts.length - 1][1] + 24, 20, skel * 0.8, P.coral, 'right');

  // Hero Emerald RAR Curve soaring into 4.4–4.6!
  const rPart = trace(rarPts, rarCurveT);
  if (rPart.length >= 2) {
    g.path(rPart, P.green, 4.6, rarA, true, false, 14);
    const tip = rPart[rPart.length - 1];
    g.dot(tip[0], tip[1], 8, P.green, rarA, true, 12);
    g.dot(tip[0], tip[1], 3.2, P.white, rarA);
  }

  // Glowing rescue readout + LaTeX equation at bottom of Right Panel (y = 730..816)
  pill(g, [1415, 226, 315, 62], P.green, 'RAR: 4.4–4.6 EAL', rescueA, {
    sub: '全程稳守高位接受长度',
    size: 22,
    subSize: 20,
    glow: 10 * rescueA,
  });

  glassBox(g, [985, 738, 770, 74], P.green, rarA, {fillA: 0.22, st: 1.6});
  tex(
    g,
    `${col(P.gold, 'a')} \\sim ${col(P.green, '\\mathcal{D}_{\\text{reject}}')} \\;\\Longrightarrow\\; ${col(P.green, '\\text{EAL} \\in [4.4,\\, 4.6]')}`,
    1370,
    775,
    28,
    {a: rarA, write: rarWrite, glow: 8 * rarWrite},
  );
}

// ── 5.6 · Shared Vision Encoder (EPD Multimodal Pipeline) ───────────────────
export function sharedVisionEncoderEpd(g: Stage, b: Clock) {
  const f = b.frame;
  const skel = ramp(f, -6, 26);
  const screenA = ramp(f, 340, 34);
  const frozenA = ramp(f, 690, 34);
  const vitWrite = ramp(f, 720, 44);
  const bitA = ramp(f, 825, 32);
  const epdA = ramp(f, 1020, 34);
  const poolA = ramp(f, 1260, 34);
  const reuseA = ramp(f, 1410, 34);
  const rdmaA = ramp(f, 1700, 36);
  const hbmA = ramp(f, 2060, 32);
  const gainA = ramp(f, 2240, 36);

  header(g, 'Shared Vision Encoder · EPD Multimodal Pipeline', '冻结 ViT 全局特征缓存与 RDMA 零阻塞补齐', skel);

  // ── Left Column: Multi-Turn Screenshots + Bitwise Alignment (x = 135..445, y = 132..648) ──
  glassBox(g, [135, 132, 310, 516], P.lightCyan, Math.max(skel * 0.6, screenA), {fillA: 0.14, st: 1.7});
  ink(g, 'Multi-Turn Screenshots', 290, 168, 23, skel, P.white, 'center', 'anchor', 700);
  ink(g, '计算机操控与视觉设计截图', 290, 198, 20, skel, P.gloss);

  // 3 layered GUI screenshot mockups
  const turns = ['Turn 1 · Browser UI', 'Turn 2 · Code IDE', 'Turn 3 · Design Canvas'];
  turns.forEach((lbl, i) => {
    const sy = 228 + i * 102;
    const a = Math.max(skel * 0.45, ramp(f, 360 + i * 50, 28));
    glassBox(g, [162, sy, 256, 84], P.cyan, a, {fillA: 0.28, st: 1.5});
    // Mini window chrome dots
    g.dot(180, sy + 18, 4, P.coral, a);
    g.dot(194, sy + 18, 4, P.gold, a);
    g.dot(208, sy + 18, 4, P.green, a);
    g.line([162, sy + 32, 418, sy + 32], P.axis, 1, a * 0.7);
    ink(g, lbl, 290, sy + 58, 20, a, P.white, 'center', 'anchor', 700);
  });

  pill(g, [162, 548, 256, 76], P.lightCyan, 'Bitwise-Aligned Preproc', bitA, {
    sub: '跨引擎逐位一致预处理',
    size: 20,
    subSize: 20,
    glow: 6 * bitA,
  });

  // ── Center-Left: Dedicated EPD Vision Encoder Nodes (x = 505..875, y = 132..450) ──
  const eA = Math.max(skel * 0.35, epdA);
  glassBox(g, [505, 132, 370, 318], P.cyan, eA, {fillA: 0.2, glow: 10 * epdA, st: 2.0});
  ink(g, 'EPD Vision Encoder', 690, 170, 25, eA, P.cyan, 'center', 'anchor', 700);
  ink(g, '专用视觉编码节点 · 仅编码一次', 690, 202, 20, eA, P.gloss);

  pill(g, [535, 232, 310, 82], P.blue, 'Frozen ViT Backbone', Math.max(eA, frozenA), {
    sub: '冻结视觉编码器权重',
    size: 22,
    subSize: 20,
    glow: 6 * frozenA,
  });
  tex(g, `${col(P.lightCyan, '\\nabla W_{\\text{ViT}}')} = ${col(P.green, '0')}`, 690, 356, 30, {
    a: frozenA,
    write: vitWrite,
    glow: 6 * vitWrite,
  });
  ink(g, 'Compute Embeddings Once', 690, 412, 20, epdA, P.green, 'center', 'anchor', 700);

  // Flow: Screenshots -> EPD Vision Encoder
  const l1 = hPath([445, 308], [505, 308], 16);
  g.path(l1, P.cyan, 3, eA, true, false, 6 * epdA);
  stream(g, f, 1020, l1, 44, 2, P.cyan, epdA, 5.5);

  // ── Center-Right: Global Storage Pool (x = 945..1315, y = 132..450) ────────
  const pA = Math.max(skel * 0.3, poolA);
  glassBox(g, [945, 132, 370, 318], P.gold, pA, {fillA: 0.18, glow: 8 * poolA, st: 2.0});
  ink(g, 'Global Storage Pool', 1130, 170, 25, pA, P.gold, 'center', 'anchor', 700);
  ink(g, '全局视觉特征缓存池', 1130, 202, 20, pA, P.gloss);

  // 2 rows of 6 cached visual embedding slots
  intervals(g, [975, 240, 310, 52], 6, pA, {
    c1: P.blue,
    c2: P.cyan,
    hi1: P.gold,
    hi2: P.green,
    base: 0.35,
    lit: i => poolA * clamp(ramp(f, 1270, 48) * 6 - i),
    glow: 8,
  });
  intervals(g, [975, 310, 310, 52], 6, pA, {
    c1: P.blue,
    c2: P.cyan,
    hi1: P.cyan,
    hi2: P.green,
    base: 0.35,
    lit: i => poolA * clamp(ramp(f, 1310, 48) * 6 - i),
    glow: 8,
  });
  ink(g, 'Cached Visual Embeddings (Shared)', 1130, 404, 20, poolA, P.white, 'center', 'anchor', 700);

  // Flow: EPD Vision Encoder -> Global Storage Pool
  const l2 = hPath([875, 294], [945, 294], 16);
  g.path(l2, P.gold, 3, pA, true, false, 6 * poolA);
  stream(g, f, 1260, l2, 42, 2, P.gold, poolA, 5.5);

  // ── Right Column: Dual Consumers (x = 1385..1780, y = 132..648) ────────────
  const rA = Math.max(skel * 0.3, reuseA);
  // Consumer 1: Multi-Turn Prefill Workers (y = 132..366)
  glassBox(g, [1385, 132, 395, 234], P.green, rA, {fillA: 0.2, glow: 8 * reuseA, st: 1.9});
  ink(g, 'Multi-Turn Prefill Workers', 1582, 174, 23, rA, P.green, 'center', 'anchor', 700);
  ink(g, '多回合采样 Prefill 节点', 1582, 206, 20, rA, P.gloss);
  pill(g, [1418, 240, 330, 96], P.green, 'Direct Cache Hit Reuse', reuseA, {
    sub: '零重复编码 · 直接复用嵌入',
    size: 21,
    subSize: 20,
    fillA: 0.34,
  });

  // Consumer 2: RL Trainer (y = 408..648)
  glassBox(g, [1385, 408, 395, 240], P.purple, rA, {fillA: 0.2, glow: 8 * hbmA, st: 1.9});
  ink(g, 'RL Trainer (PP-0 .. PP-N)', 1582, 448, 23, rA, P.purple, 'center', 'anchor', 700);
  ink(g, '训练节点免存 ViT 显存', 1582, 480, 20, rA, P.gloss);
  pill(g, [1418, 514, 330, 102], P.green, 'Trainer HBM Freed', Math.max(reuseA * 0.7, hbmA), {
    sub: '释放训练端宝贵 HBM 空间',
    size: 21,
    subSize: 20,
    fillA: 0.34,
    glow: 8 * hbmA,
  });

  // Flows from Storage Pool -> Prefill (top) & Trainer (bottom)
  const hitPrefill = hPath([1315, 248], [1385, 248], 18);
  const hitTrainer = hPath([1315, 366], [1385, 492], 22);
  g.path(hitPrefill, P.green, 3, rA, true, false, 6 * reuseA);
  g.path(hitTrainer, P.purple, 3, rA, true, false, 6 * reuseA);
  stream(g, f, 1430, hitPrefill, 48, 2, P.green, reuseA, 5.5);
  stream(g, f, 1480, hitTrainer, 52, 2, P.purple, reuseA, 5.5);

  // ── Lower Center: RDMA Cache-Miss Pipelined Fallback (x = 505..1315, y = 492..648) ──
  const mA = Math.max(skel * 0.2, rdmaA);
  glassBox(g, [505, 492, 810, 156], P.orange, mA, {fillA: 0.16, glow: 6 * rdmaA, st: 1.8, dashed: true});
  ink(g, 'Cache Miss → Transparent Remote RDMA Pipeline', 536, 528, 22, mA, P.orange, 'left', 'anchor', 700);
  ink(g, '偶发未命中由前置远程节点经 RDMA 无缝流水线补齐', 536, 560, 20, mA, P.gloss, 'left');

  pill(g, [536, 584, 244, 48], P.orange, 'Remote Pre-PP-0', rdmaA, {size: 20, fillA: 0.34});
  pill(g, [850, 584, 200, 48], P.gold, 'RDMA Pipe', rdmaA, {size: 20, fillA: 0.34});
  pill(g, [1112, 584, 178, 48], P.purple, 'PP-0 Input', rdmaA, {size: 20, fillA: 0.34});

  const rd1 = hPath([780, 608], [850, 608], 12);
  const rd2 = hPath([1050, 608], [1112, 608], 12);
  const rd3 = hPath([1290, 608], [1385, 580], 18);
  g.path(rd1, P.orange, 2.5, rdmaA, true);
  g.path(rd2, P.gold, 2.5, rdmaA, true);
  g.path(rd3, P.orange, 2.8, rdmaA, true, true, 6 * rdmaA);
  stream(g, f, 1750, rd3, 44, 2, P.orange, rdmaA, 5.5);

  // ── Bottom KPI Banner (x = 135..1780, y = 692..842) ────────────────────────
  pill(g, [135, 706, 375, 118], P.cyan, 'Zero Duplicate ViT', Math.max(epdA, gainA), {
    sub: '单次编码全链路共享复用',
    size: 23,
    subSize: 20,
    fillA: 0.3,
  });
  pill(g, [535, 706, 375, 118], P.lightCyan, 'Bitwise Deterministic', Math.max(bitA, gainA), {
    sub: '跨引擎像素预处理逐位一致',
    size: 23,
    subSize: 20,
    fillA: 0.3,
  });
  pill(g, [935, 706, 375, 118], P.purple, 'Zero Trainer ViT HBM', Math.max(hbmA, gainA), {
    sub: '彻底腾空训练器视觉模型显存',
    size: 23,
    subSize: 20,
    fillA: 0.3,
  });
  metricTile(g, [1340, 692, 440, 148], '+4.6%', 'Multimodal RL Throughput', '端到端多模态 RL 吞吐提升', P.green, gainA, 14);
}
