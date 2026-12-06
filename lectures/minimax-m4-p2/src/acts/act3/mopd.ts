// Act 3.1–3.3 · Scale-In MOPD concept, Eq 32–34 sampled-token supervision, and 4-signal routing balance.
import {drawCurve3D, drawGrid3D, drawSurface3D, makeCam3D, type Vec3} from '../../cinema3d';
import {
  Clock, Stage, P, bezPath, card, clamp, col, cycle, dial, header, ink, intervals,
  lin, mix, packet, ramp, sCtlH, type XY,
} from './kit';

// ── 3.1 scale_in_mopd_concept (2435f, stableFrames: [1180, 2070]) ───────────
const CLUSTER_COLORS = [P.cyan, P.green, P.pink, P.blue, P.orange, P.purple, P.magenta] as const;

export function scaleInMopdConcept(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 32);
  g.camera(mix(1, 1.012, lin(f, 0, b.row.frames)), 0, 0, [960, 450]);

  header(
    g,
    'Scale-In · Multi-Teacher On-Policy Distillation',
    '先扩后收：将 28 位异构领域专家压缩为唯一通用模型',
    'ACT 3 · MOPD',
    P.gold,
    intro,
  );

  const funnelIn = ramp(f, 24, 40);
  const mergeT = ramp(f, 450, 68);
  const mopdT = ramp(f, 1140, 44);
  const unifiedT = ramp(f, 696, 48);

  const cam = makeCam3D({
    yaw: -0.52 + 0.06 * Math.sin(f / 260),
    pitch: 0.32,
    dist: 6.0,
    cx: 492,
    cy: 400,
    scale: 590,
  });

  if (funnelIn > 0.005) {
    card(g, [112, 154, 834, 444], P.cyan, funnelIn, {accent2: P.purple, glassAlpha: 0.12, glow: 6});
    drawGrid3D(g, cam, {
      xRange: [-1.7, 1.7],
      yRange: [-1.35, 1.35],
      z: -1.12,
      stepX: 0.68,
      stepY: 0.675,
      color: P.blue,
      borderColor: P.cyan,
      a: 0.22 * funnelIn,
      borderAlpha: 0.45 * funnelIn,
    });

    if (mergeT > 0.005) {
      drawSurface3D(
        g,
        cam,
        (u, v) => {
          const t = (u + 1.4) / 2.9;
          const r = mix(1.08, 0.24, Math.pow(clamp(t), 0.85));
          return [u, r * Math.cos(v), r * Math.sin(v)] as Vec3;
        },
        [-1.4, 1.5],
        [0, 2 * Math.PI],
        {
          nu: 14,
          nv: 20,
          color: P.blue,
          color2: P.gold,
          wireColor: P.lightCyan,
          wireSt: 0.65,
          a: 0.28 * mergeT,
          shadeStrength: 0.55,
          main: true,
        },
      );
    }

    for (const [xOff, rad, colR] of [[-1.52, 1.12, P.cyan], [-1.08, 0.84, P.purple]] as const) {
      const ringPts: Vec3[] = Array.from({length: 49}, (_, k) => {
        const ang = (k / 48) * 2 * Math.PI;
        return [xOff, rad * Math.cos(ang), rad * Math.sin(ang)];
      });
      drawCurve3D(g, cam, ringPts, colR, {st: 1.5, a: 0.52 * funnelIn, glow: 4});
    }

    const orbs: {x: number; y: number; depth: number; color: string; a: number; r: number}[] = [];
    for (let i = 0; i < 28; i++) {
      const outer = i < 16;
      const idx = outer ? i : i - 16;
      const count = outer ? 16 : 12;
      const ang = (idx / count) * 2 * Math.PI + f * (outer ? 0.0045 : -0.006);
      const rad = outer ? 1.12 : 0.84;
      const x3 = outer ? -1.52 : -1.08;
      const p3: Vec3 = [x3, rad * Math.cos(ang), rad * Math.sin(ang)];
      const pr = cam.project(p3);
      if (!pr.visible) continue;
      const orbA = ramp(f, 24 + i * 3.5, 26);
      const color = CLUSTER_COLORS[i % CLUSTER_COLORS.length];
      orbs.push({x: pr.x, y: pr.y, depth: pr.depth, color, a: orbA, r: outer ? 8.5 : 7.5});
    }
    orbs.sort((a, c) => c.depth - a.depth);
    const funnelMouth = cam.project([1.52, 0, 0]);
    const prismInPt: XY = [984, 396];

    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i];
      if (o.a <= 0.005) continue;
      if (mergeT > 0.005 && i % 2 === 0) {
        const [p0, c1, c2, p1] = sCtlH([o.x, o.y], [funnelMouth.x, funnelMouth.y]);
        g.bezier(p0, c1, c2, p1, o.color, {st: 1.4, a: 0.48 * mergeT * o.a, t: mergeT});
        const pth = bezPath(p0, c1, c2, p1, 20);
        packet(g, pth, cycle(f, 84, (i * 0.13) % 1), o.color, 0.85 * mergeT * o.a, 4.5);
      }
      g.dot(o.x, o.y, o.r, o.color, o.a, true, 8 * o.a);
      g.dot(o.x, o.y, o.r * 0.36, P.white, o.a);
    }

    if (mergeT > 0.005) {
      for (const dy of [-18, 0, 18]) {
        const [p0, c1, c2, p1] = sCtlH([funnelMouth.x, funnelMouth.y + dy * 0.5], [prismInPt[0], prismInPt[1] + dy]);
        g.bezier(p0, c1, c2, p1, dy === 0 ? P.gold : P.lightCyan, {
          st: dy === 0 ? 3.2 : 1.8,
          a: (dy === 0 ? 0.92 : 0.6) * mergeT,
          t: mergeT,
          glow: dy === 0 ? 10 * mergeT : 4 * mergeT,
        });
      }
      const mainStream = bezPath([funnelMouth.x, funnelMouth.y], [860, 396], [920, 396], prismInPt, 20);
      for (let k = 0; k < 3; k++) {
        packet(g, mainStream, cycle(f, 52, k / 3), P.gold, mergeT, 6);
      }
    }

    ink(g, '28 Domain Specialists', 356, 178, 25, funnelIn, P.cyan, 'center', 'anchor', 700);
    ink(g, '28 枚独立领域专家检查点', 356, 210, 21, 0.85 * funnelIn, P.gloss);
  }

  // Central MOPD Golden Prism (x=984..1250, y=300..492)
  if (mergeT > 0.005) {
    const pGlow = mix(8, 16, mopdT);
    card(g, [984, 300, 266, 192], P.gold, mergeT, {
      accent2: P.orange,
      glassAlpha: mix(0.24, 0.38, mopdT),
      glow: pGlow,
    });
    ink(g, 'MOPD', 1117, 360, 36, mergeT, P.gold, 'center', 'anchor', 700);
    ink(g, 'Multi-Teacher', 1117, 404, 22, mergeT, P.white);
    ink(g, 'On-Policy Distillation', 1117, 434, 21, 0.92 * mergeT, P.white);
    ink(g, '多师在线策略蒸馏', 1117, 468, 21, 0.86 * mergeT, P.gloss);
  }

  // Output beam + Unified MiniMax-M4 Monolith (x=1346..1808, y=282..510)
  if (unifiedT > 0.005) {
    g.line([1252, 396, 1340, 396], P.green, 3.6, unifiedT, true, true, false, 10 * unifiedT);
    const outPath: XY[] = [[1254, 396], [1338, 396]];
    for (let k = 0; k < 2; k++) packet(g, outPath, cycle(f, 44, k / 2), P.green, unifiedT, 5.5);

    card(g, [1346, 282, 462, 228], P.green, unifiedT, {
      accent2: P.cyan,
      glassAlpha: 0.30,
      glow: 14,
    });
    ink(g, 'Unified MiniMax-M4', 1577, 344, 32, unifiedT, P.white, 'center', 'anchor', 700);
    ink(g, '唯一可部署前沿通用模型', 1577, 382, 22, 0.9 * unifiedT, P.lightCyan);
    g.line([1384, 412, 1770, 412], P.axis, 1.2, 0.55 * unifiedT);
    ink(g, '28 Experts → 1 Fast Policy', 1577, 446, 22, unifiedT, P.gold, 'center', 'number', 700);
    ink(g, '无多师干扰 · 保留专精能力', 1577, 480, 20, 0.86 * unifiedT, P.gloss);
  }

  // Bottom Row: 3 Formidable Challenges across x=112..1808 (width=546, gap=29)
  const chHead = ramp(f, 1734, 32);
  if (chHead > 0.005) {
    ink(
      g,
      'Three Formidable Challenges at 2.74T Long-Horizon Scale · 2.74T 长程蒸馏三大挑战',
      960,
      628,
      23,
      chHead,
      P.coral,
      'center',
      'anchor',
      700,
    );
  }
  const challenges: readonly [number, string, string, string, string][] = [
    [1860, '1. Routing & Mixture Balance', '路由与有效梯度占比均衡', 'Uneven survival skews gradient share', P.orange],
    [2048, '2. Long-Horizon Cost & Bias', '长程采样成本与长尾偏置', 'OOD tails inject systematic context bias', P.coral],
    [2264, '3. Multi-Teacher Stability', '多师在线优化震荡控制', 'High momentum amplifies bias & drift', P.magenta],
  ];
  challenges.forEach(([start, en, zh, desc, c], i) => {
    const a = ramp(f, start, 34);
    if (a <= 0.005) return;
    const x = 112 + i * 575;
    const dy = mix(22, 0, a);
    card(g, [x, 656 + dy, 546, 184], c, a, {glassAlpha: 0.25, glow: 10});
    ink(g, en, x + 26, 704 + dy, 24, a, c, 'left', 'anchor', 700);
    ink(g, zh, x + 26, 742 + dy, 22, 0.94 * a, P.white, 'left');
    ink(g, desc, x + 26, 784 + dy, 20, 0.82 * a, P.gloss, 'left');
  });
}

// ── 3.2 sampled_token_supervision_eq32_34 (2111f, stableFrames: [994, 1794]) ─
export function sampledTokenSupervision(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 32);
  g.camera(mix(1, 1.012, lin(f, 0, b.row.frames)), 0, 0, [960, 450]);

  header(
    g,
    'Sampled-Token On-Policy Supervision · Eq 32–34',
    '采样词元在线监督：冻结专家仅做单次批量 Prefill',
    'p. 40 · EQ 32–34',
    P.cyan,
    intro,
  );

  // Left Column: Dual-Rail Compute Flow (x=112..896)
  const stuT = ramp(f, 450, 36);
  const expT = ramp(f, 612, 36);
  const prefT = ramp(f, 744, 34);
  const no1 = ramp(f, 1004, 32);
  const no2 = ramp(f, 1100, 32);
  const no3 = ramp(f, 1226, 32);

  const stuBase = Math.max(intro * 0.45, stuT);
  card(g, [112, 160, 784, 162], P.cyan, stuBase, {accent2: P.lightCyan, glassAlpha: 0.24, glow: 10 * stuT});
  ink(g, 'Student On-Policy Rollout · 学生在线采样', 138, 198, 23, stuBase, P.cyan, 'left', 'anchor', 700);
  const stuW = ramp(f, 462, 44); // finishes 506, well before 994
  if (stuT > 0.002 && stuW > 0.002) {
    g.tex(`\\{y_i\\} \\sim ${col(P.cyan, '\\pi_{\\mathrm{roll}}')}`, 870, 198, 25, 'formula', {a: stuT, write: stuW, align: 'right', glow: stuW >= 0.99 ? 6 : 0});
  }
  intervals(g, [138, 238, 732, 54], 12, stuBase, {
    c1: P.blue,
    c2: P.cyan,
    hi1: P.cyan,
    hi2: P.lightCyan,
    base: 0.42,
    lit: i => stuT * (0.45 + 0.55 * Math.sin(f / 14 - i * 0.65)),
    glow: 8,
  });

  if (expT > 0.005) {
    g.zoomRibbon([324, 548, 324], [324, 548, 412], P.cyan, {
      fill2: P.green,
      line: P.lightCyan,
      st: 1.8,
      a: expT,
      fillAlpha: 0.30,
      t: expT,
      glow: 8,
    });
    for (const xOff of [372, 436, 500]) {
      const pth: XY[] = [[xOff, 326], [xOff, 410]];
      packet(g, pth, cycle(f, 44, (xOff % 100) / 100), P.lightCyan, expT, 5);
    }
    ink(g, 'Sampled Tokens Only · 仅传采样词元', 572, 356, 20, expT, P.white, 'left', 'anchor', 700);
    ink(g, 'Identical Context · 同上下文对齐', 572, 386, 20, 0.85 * expT, P.gloss, 'left');
  }

  const expBase = Math.max(intro * 0.35, expT);
  card(g, [112, 416, 784, 162], P.green, expBase, {accent2: P.gold, glassAlpha: 0.24, glow: 10 * prefT});
  ink(g, 'Frozen Domain Expert · 冻结领域专家', 138, 454, 23, expBase, P.green, 'left', 'anchor', 700);
  const expW = ramp(f, 624, 44); // finishes 668, well before 994
  if (expT > 0.002 && expW > 0.002) {
    g.tex(`${col(P.green, 'E_d')}\\;\\text{Batched Prefill}`, 870, 454, 23, 'formula', {a: expT, write: expW, align: 'right', glow: expW >= 0.99 ? 6 : 0});
  }
  intervals(g, [138, 494, 732, 54], 12, expBase, {
    c1: P.blue,
    c2: P.green,
    hi1: P.gold,
    hi2: P.green,
    base: 0.36,
    lit: i => prefT * (0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.cos(f / 16 - i * 0.55), 2)),
    glow: 10,
  });

  // Bottom-Left: Three Eliminated Costs across x=112..896 (width=250 each, gap=17)
  const avoidHead = ramp(f, 954, 30);
  if (avoidHead > 0.005) {
    ink(g, 'Refused Compute · 彻底省去的三大高耗环节', 504, 614, 22, avoidHead, P.coral, 'center', 'anchor', 700);
  }
  const avoids: readonly [number, string, string][] = [
    [no1, 'Expert Rollouts', '零专家环境采样'],
    [no2, 'Full-Vocab Logits', '零全词表 Logits'],
    [no3, 'Outcome Rewards', '零结果奖励混杂'],
  ];
  avoids.forEach(([a, en, zh], i) => {
    if (a <= 0.005) return;
    const x = 112 + i * 267;
    card(g, [x, 642, 250, 198], P.coral, a, {glassAlpha: 0.22, glow: 8, dashed: true});
    const cx = x + 125;
    const cy = 696;
    g.dot(cx, cy, 24, P.coral, 0.26 * a, false);
    g.line([cx - 11, cy - 11, cx + 11, cy + 11], P.coral, 3.2, a, false, false, false, 6 * a);
    g.line([cx + 11, cy - 11, cx - 11, cy + 11], P.coral, 3.2, a, false, false, false, 6 * a);
    ink(g, en, cx, 756, 21, a, P.white, 'center', 'anchor', 700);
    ink(g, zh, cx, 796, 20, 0.88 * a, P.gloss);
  });

  // Right Column: Equations 32, 33, 34 (x=928..1808, width=880)
  const eq32A = ramp(f, 1344, 30);
  const eq32W = ramp(f, 1368, 48); // finishes 1416
  const eq33A = ramp(f, 1584, 30);
  const eq33W = ramp(f, 1602, 48); // finishes 1650
  const eq34A = ramp(f, 1876, 30);
  const eq34W = ramp(f, 1894, 48); // starts AFTER 1794, finishes 1942

  card(g, [928, 160, 880, 204], P.cyan, Math.max(intro * 0.30, eq32A), {
    accent2: P.green,
    glassAlpha: mix(0.12, 0.28, eq32A),
    glow: 12 * eq32A,
  });
  ink(g, 'Eq (32) · Raw Log-Probability Gap · 原始对数概率差', 956, 198, 22, Math.max(intro * 0.55, eq32A), P.cyan, 'left', 'anchor', 700);
  if (eq32A > 0.002 && eq32W > 0.002) {
    g.tex(`${col(P.cyan, '\\Delta_t^{(d)}')} = \\log ${col(P.green, '\\pi_{E_d}')}(y_t \\mid x, y_{<t}) - \\log ${col(P.lightCyan, '\\pi_\\theta')}(y_t \\mid x, y_{<t})`, 1368, 274, 27, 'formula', {a: eq32A, write: eq32W, glow: eq32W >= 0.99 ? 8 : 0});
  }
  ink(g, 'Evaluated solely on student-sampled tokens · 仅在采样词元处求差', 1368, 334, 20, 0.86 * eq32A, P.gloss);

  card(g, [928, 392, 880, 204], P.gold, Math.max(intro * 0.30, eq33A), {
    accent2: P.orange,
    glassAlpha: mix(0.12, 0.28, eq33A),
    glow: 12 * eq33A,
  });
  ink(g, 'Eq (33) · Bounded Advantage Clip · 直接有界截断', 956, 430, 22, Math.max(intro * 0.55, eq33A), P.gold, 'left', 'anchor', 700);
  if (eq33A > 0.002 && eq33W > 0.002) {
    g.tex(`${col(P.gold, 'A_t^{(d)}')} = \\mathrm{clip}\\!\\left(${col(P.cyan, '\\Delta_t^{(d)}')},\\; -c_A^-,\\; c_A^+\\right)`, 1368, 502, 30, 'formula', {a: eq33A, write: eq33W, glow: eq33W >= 0.99 ? 8 : 0});
  }
  ink(g, 'Zero Normalization · Zero Centering · 无均值中心化与方差归一化', 1368, 566, 20, 0.9 * eq33A, P.gold);

  card(g, [928, 624, 880, 216], P.purple, Math.max(intro * 0.30, eq34A), {
    accent2: P.pink,
    glassAlpha: mix(0.12, 0.28, eq34A),
    glow: 12 * eq34A,
  });
  ink(g, 'Eq (34) · Negative CISPO Objective · 负 CISPO 纯蒸馏损失', 956, 662, 22, Math.max(intro * 0.55, eq34A), P.purple, 'left', 'anchor', 700);
  if (eq34A > 0.002 && eq34W > 0.002) {
    g.tex(`\\mathcal{L}_{\\mathrm{MOPD}}(\\theta) = -\\mathbb{E}\\!\\left[\\mathrm{sg}\\!\\left(\\min(r_t(\\theta), c)\\right)\\, ${col(P.gold, 'A_t^{(d)}')}\\, \\log ${col(P.lightCyan, '\\pi_\\theta')}(y_t \\mid x, y_{<t})\\right]`, 1368, 738, 23, 'formula', {a: eq34A, write: eq34W, glow: eq34W >= 0.99 ? 8 : 0});
  }
  ink(g, 'Pure distillation objective with zero reward mixing · 纯净蒸馏无奖励干扰', 1368, 804, 20, 0.88 * eq34A, P.gloss);
}

// ── 3.3 expert_routing_four_signals (2405f, stableFrames: [1108, 2044]) ─────
export function expertRoutingFourSignals(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 32);
  g.camera(mix(1, 1.012, lin(f, 0, b.row.frames)), 0, 0, [960, 450]);

  header(
    g,
    'Expert Routing & Four-Signal Mixture Balance',
    '采样权重 ≠ 有效词元梯度占比：四维信号校准多师配比',
    'pp. 40–41 · MIXTURE',
    P.orange,
    intro,
  );

  // Left Panel (x=112..964, width=852)
  card(g, [112, 156, 852, 688], P.cyan, intro, {accent2: P.orange, glassAlpha: 0.14, glow: 6});

  const nomT = ramp(f, 270, 36);
  const effT = ramp(f, 648, 42);
  const skewT = ramp(f, 816, 48);

  ink(g, 'Nominal Prompt Sampling Weight · 原始提示词采样权重', 138, 194, 22, Math.max(intro * 0.7, nomT), P.cyan, 'left', 'anchor', 700);

  const doms: readonly [string, string, number, number][] = [
    ['Code', P.cyan, 0.25, 0.45],
    ['Agent', P.green, 0.25, 0.15],
    ['Sci', P.purple, 0.25, 0.28],
    ['UI', P.orange, 0.25, 0.12],
  ];
  const barX = 138;
  const barW = 468;
  const topY = 218;
  const botY = 720;
  const barH = 56;

  let nx = barX;
  let ex = barX;
  for (let i = 0; i < doms.length; i++) {
    const [name, c, wNom, wEff] = doms[i];
    const wn = barW * wNom;
    const we = barW * mix(wNom, wEff, skewT);

    g.gradRect([nx, topY, wn - 3, barH], c, P.blue, {
      a: 0.82 * Math.max(intro * 0.6, nomT),
      line: P.white,
      st: 1.2,
      glow: 6 * nomT,
    });
    ink(g, `${name} 25%`, nx + (wn - 3) / 2, topY + 28, 20, Math.max(intro * 0.6, nomT), P.white, 'center', 'number', 700);

    if (effT > 0.005) {
      g.zoomRibbon([nx + 2, nx + wn - 5, topY + barH + 4], [ex + 2, ex + we - 5, botY - 4], c, {
        fill2: c,
        line: c,
        st: 1.4,
        a: effT,
        fillAlpha: 0.26,
        t: effT,
        glow: 5,
      });
      const mx0 = nx + wn / 2;
      const mx1 = ex + we / 2;
      const pth = bezPath([mx0, topY + barH + 6], [mx0, 480], [mx1, 510], [mx1, botY - 6], 20);
      packet(g, pth, cycle(f, 68, i * 0.23), c, effT, 4.5);
    }

    if (effT > 0.005) {
      g.gradRect([ex, botY, we - 3, barH], c, P.gold, {
        a: 0.88 * effT,
        line: P.white,
        st: 1.3,
        glow: 8 * effT,
      });
      if (we >= 52) {
        const pctLabel = i === 0 ? '45%' : i === 1 ? '15%' : i === 2 ? '28%' : '12%';
        ink(g, pctLabel, ex + (we - 3) / 2, botY + 28, 20, effT * skewT, P.white, 'center', 'number', 700);
      }
    }
    nx += wn;
    ex += we;
  }

  ink(g, 'Effective Token Gradient Share · 实际有效词元梯度占比', 138, 808, 22, effT, P.gold, 'left', 'anchor', 700);

  const causes: readonly [number, string, string, string][] = [
    [810, 'Env Failures', '沙箱环境失败', P.coral],
    [884, 'Scoring Hiccups', '专家打分异常', P.orange],
    [966, 'Truncations & Filter', '截断与轨迹过滤', P.gold],
    [1122, 'Avg Length Skew', '平均轨迹长度差', P.magenta],
  ];
  causes.forEach(([start, en, zh, c], i) => {
    const a = ramp(f, start, 30);
    if (a <= 0.005) return;
    const cy = 294 + i * 96;
    card(g, [632, cy, 308, 78], c, a, {glassAlpha: 0.24, glow: 6, strip: false});
    g.dot(652, cy + 39, 5.5, c, a, false, 6 * a);
    ink(g, en, 670, cy + 28, 21, a, P.white, 'left', 'anchor', 700);
    ink(g, zh, 670, cy + 56, 20, 0.88 * a, P.gloss, 'left');
    g.line([628, cy + 39, 610, cy + 39], c, 1.8, 0.75 * a, true);
  });

  const neqT = ramp(f, 606, 36);
  if (neqT > 0.005) {
    card(g, [632, 700, 308, 114], P.coral, neqT, {accent2: P.gold, glassAlpha: 0.28, glow: 10});
    ink(g, 'Weight ≠ Token Share', 786, 742, 22, neqT, P.gold, 'center', 'anchor', 700);
    ink(g, '原始权重不等于真实梯度', 786, 782, 20, 0.9 * neqT, P.white);
  }

  // Right Panel: 4 Explicit Calibration Signals in 2x2 Luminous Dials (x=992..1808)
  const sigHead = ramp(f, 1500, 34);
  ink(
    g,
    '4-Signal Mixture Calibration · 四信号动态定权',
    1400,
    182,
    24,
    Math.max(intro * 0.45, sigHead),
    P.gold,
    'center',
    'anchor',
    700,
  );

  const signals: readonly [number, string, string, string, number, string][] = [
    [1820, '1. In-Domain Gain', '域内能力增益', 'Target benchmark lift', 0.86, P.cyan],
    [1938, '2. OOD Transfer', '域外泛化迁移', 'Cross-domain synergy', 0.76, P.green],
    [2064, '3. Token Efficiency', '词元产出效率', 'Signal per live token', 0.82, P.gold],
    [2154, '4. Absorption Budget', '吸收梯度预算', 'Student capacity need', 0.90, P.purple],
  ];

  signals.forEach(([start, en, zh, sub, val, c], i) => {
    const colIdx = i % 2;
    const rowIdx = Math.floor(i / 2);
    const x = 992 + colIdx * 420;
    const y = 212 + rowIdx * 324;
    const w = 396;
    const h = 304;
    const active = ramp(f, start, 36);
    const baseA = Math.max(intro * 0.28, active);
    card(g, [x, y, w, h], c, baseA, {
      glassAlpha: mix(0.10, 0.26, active),
      glow: 10 * active,
    });
    const cx = x + w / 2;
    const cy = y + 114;
    const sweepVal = val * active * (0.94 + 0.06 * Math.sin(f / 32 + i * 1.4));
    dial(g, cx, cy, 56, sweepVal, c, baseA, active);
    ink(g, `S${i + 1}`, cx, cy, 26, baseA, P.white, 'center', 'number', 700);
    ink(g, en, cx, y + 216, 23, baseA, c, 'center', 'anchor', 700);
    ink(g, zh, cx, y + 250, 21, 0.92 * baseA, P.white);
    ink(g, sub, cx, y + 280, 20, 0.78 * active, P.gloss);
  });
}
