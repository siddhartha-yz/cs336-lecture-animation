// Act 1.1–1.3 · Cinema v3: Cold-start 3D monolith -> 21% RL scaling, 3 coupled pillars, Harbor triplet standard.
import {drawCurve3D, drawGrid3D, makeCam3D, type Vec3} from '../../cinema3d';
import {
  Clock,
  Stage,
  P,
  clamp,
  col,
  cycle,
  dimTo,
  gearRing,
  glassCard,
  hash,
  hCtl,
  header,
  hPath,
  ink,
  lin,
  lockIcon,
  mix,
  mono,
  packet,
  pill,
  plaque,
  proj,
  ramp,
  tex,
  trace,
  type XY,
} from './kit';

// ── s01 · p2_opening_from_cold_start ────────────────────────────────────────
// 3D translucent 2.74T/66B/1M cold-start monolith handing off to Fig 2 1x->100x non-saturating RL curve
// plus 3-segment compute ledger highlighting Post-Training RL + MOPD = 21% with 0 Loss Spikes.
const LAYERS = 20;

export function openingFromColdStart(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 38);
  g.camera(mix(1, 1.016, lin(f, 0, b.row.frames)), 0, 0, [960, 470]);

  header(
    g,
    'From Cold-Start Base to Frontier Agent',
    '从 2.74T 冷启动基座到非饱和强化学习规模化',
    intro,
    P.gold,
    {label: 'Part 2 · §6–§7 Overview', color: P.gold},
  );

  // Left: 3D translucent 2.74T / 66B / 1M cold-start monolith.
  const yaw = mix(-0.66, -0.44, lin(f, 0, b.row.frames));
  const cam = makeCam3D({yaw, pitch: 0.34, dist: 7.4, cx: 405, cy: 405, scale: 810, target: [0, 0, 1.1]});

  drawGrid3D(g, cam, {
    xRange: [-1.55, 1.55],
    yRange: [-1.05, 1.05],
    z: 0,
    stepX: 0.62,
    stepY: 0.52,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.28 * intro,
    borderAlpha: 0.72 * intro,
    st: 1.1,
    main: true,
  });

  const XW = 1.16,
    YW = 0.54,
    ZTOP = 2.15;
  const corners: readonly [number, number][] = [
    [-XW, -YW],
    [XW, -YW],
    [XW, YW],
    [-XW, YW],
  ];
  for (const [cx, cy] of corners) {
    drawCurve3D(g, cam, [[cx, cy, 0], [cx, cy, ZTOP]], P.cyan, {st: 1.2, a: 0.42 * intro, dashed: true});
  }

  const totLit = ramp(f, 120, 44);
  const actLit = ramp(f, 350, 44);
  const sweepU = cycle(f, 150, 0);

  for (let r = 0; r < LAYERS; r++) {
    const z = 0.08 + (r * (ZTOP - 0.16)) / (LAYERS - 1);
    const appear = ramp(f, 2 * r, 26);
    if (appear <= 0.002) continue;
    const p00 = proj(cam, [-XW, -YW, z]);
    const p10 = proj(cam, [XW, -YW, z]);
    const p11 = proj(cam, [XW, YW, z]);
    const p01 = proj(cam, [-XW, YW, z]);

    const waveDist = Math.abs(r / (LAYERS - 1) - sweepU);
    const wave = clamp(1 - waveDist * 5.2) * actLit;

    g.poly([p00, p10, p11, p01], {
      fill: P.blue,
      fill2: P.bg,
      line: P.cyan,
      st: 0.9,
      a: appear * (0.55 + 0.45 * totLit),
      fillAlpha: mix(0.09, 0.22, totLit * 0.65),
      main: r === 0 || r === LAYERS - 1,
    });
    if (wave > 0.02) {
      g.poly([p00, p10, p11, p01], {
        fill: P.gold,
        fill2: P.cyan,
        line: P.gold,
        st: 1.4,
        a: appear * wave * 0.85,
        fillAlpha: 0.28 * wave,
        glow: 10 * wave,
        main: false,
      });
      // Active sparse expert dots riding the stratum
      const sh = proj(cam, [-XW * 0.68, -YW * 0.3, z]);
      g.dot(sh[0], sh[1], 4.8, P.gold, wave, false, 10 * wave);
      for (let k = 0; k < 3; k++) {
        const uSlot = mix(-0.35, 0.82, hash(r * 13 + k * 29, 7));
        const ySlot = (hash(r * 19 + k * 11, 3) - 0.5) * YW * 1.1;
        const pt = proj(cam, [uSlot * XW, ySlot, z]);
        g.dot(pt[0], pt[1], 4.2, P.coral, wave, false, 9 * wave);
      }
    }
  }

  // Context 1M ruler above the monolith (y = 186)
  const ctxA = ramp(f, 520, 48);
  const rx0 = 152,
    rx1 = 626,
    ry = 196;
  g.rect([rx0, ry - 7, rx1 - rx0, 14], P.axis, 1.2, 0.72 * intro);
  g.gradRect([rx0, ry - 7, mix(26, rx1 - rx0, ctxA), 14], P.blue, P.lightCyan, {
    a: 0.92 * intro,
    line: P.lightCyan,
    st: 1.1,
    glow: 10 * ctxA,
    main: false,
  });
  mono(g, '0', rx0 - 12, ry + 1, 20, intro, P.lightCyan, 'right', 700);
  mono(g, '1M', rx1 + 12, ry + 1, 22, mix(0.5, 1, ctxA), P.lightCyan, 'left', 700);
  ink(g, '1M 上下文 · Context Window', (rx0 + rx1) / 2, 168, 20, mix(0.55, 1, ctxA), P.lightCyan);

  // Cold-start checkpoint plaque & colour-linked LaTeX telemetry below monolith (y = 556..670)
  const baseA = ramp(f, 680, 42);
  glassCard(g, [118, 560, 574, 118], P.cyan, intro, {
    fillAlpha: 0.36,
    stripe: 'top',
    accent2: P.lightCyan,
    glow: 8 * baseA,
  });
  ink(g, 'SFT Cold-Start Base · 冷启动基座', 405, 592, 22, intro, P.white, 'center', 'anchor', 700);
  tex(g, col(P.cyan, '2.74\\,\\text{T}'), 218, 636, 32, {a: intro, write: ramp(f, 126, 48), glow: 8});
  tex(g, col(P.gold, '66\\,\\text{B}'), 405, 636, 32, {a: ramp(f, 350, 24), write: ramp(f, 360, 48), glow: 8});
  tex(g, col(P.lightCyan, '1\\,\\text{M}'), 592, 636, 32, {a: ramp(f, 520, 24), write: ramp(f, 546, 48), glow: 8});
  g.line([310, 622, 310, 650], P.axis, 1.5, 0.7 * intro);
  g.line([498, 622, 498, 650], P.axis, 1.5, 0.7 * intro);

  // Center luminous handoff conduit from cold-start base to RL scaling chart.
  const handoff = ramp(f, 840, 44);
  if (handoff > 0.005) {
    const [p0, c1, c2, p1] = hCtl([696, 425], [826, 425]);
    g.bezier(p0, c1, c2, p1, P.gold, {st: 3.2, a: 0.9 * handoff, t: handoff, arrow: true, glow: 12});
    const pth = hPath([696, 425], [820, 425], 24);
    for (let k = 0; k < 2; k++) packet(g, pth, cycle(f - 840, 56, k / 2), P.gold, handoff, 6);
    ink(g, 'RL + MOPD', 761, 392, 20, handoff, P.gold, 'center', 'anchor', 700);
  }

  // Right: Fig 2 Non-Saturating 1x -> 100x RL Compute Scaling Curve (x = 840..1810, y = 178..678).
  const plotA = ramp(f, 820, 46);
  const px0 = 930,
    px1 = 1776,
    py0 = 236,
    py1 = 594;
  glassCard(g, [840, 174, 976, 504], P.gold, plotA, {
    fillAlpha: 0.16,
    stripe: 'top',
    accent2: P.orange,
    glow: 6,
  });
  ink(g, 'Non-Saturating RL Compute Scaling · 非饱和扩展曲线', 1328, 206, 23, plotA, P.white, 'center', 'anchor', 700);

  // Grid lines inside plot
  for (let i = 1; i <= 4; i++) {
    const gy = mix(py1, py0, i / 4);
    g.line([px0, gy, px1, gy], P.axis, 1, 0.36 * plotA, false, false, true);
  }
  const xTicks: readonly [number, string][] = [
    [0, '1×'],
    [0.5, '10×'],
    [1, '100×'],
  ];
  for (const [u, lbl] of xTicks) {
    const gx = mix(px0, px1, u);
    g.line([gx, py0, gx, py1], P.axis, 1, 0.36 * plotA, false, false, true);
    mono(g, lbl, gx, py1 + 24, 21, plotA, u === 1 ? P.gold : P.gloss, 'center', 700);
  }
  // Axes
  g.line([px0, py1, px1 + 10, py1], P.white, 2.2, 0.85 * plotA, true);
  g.line([px0, py1, px0, py0 - 10], P.white, 2.2, 0.85 * plotA, true);
  ink(g, 'Relative RL Compute (log) · 相对强化学习算力', (px0 + px1) / 2, py1 + 56, 20, plotA, P.gloss);
  ink(g, 'Index', px0 - 16, py0 + 8, 20, plotA, P.gloss, 'right');

  // Non-saturating steep logarithmic-scaling curve (smooth power-linear rise, zero plateau)
  const curvePts: XY[] = Array.from({length: 65}, (_, i) => {
    const u = i / 64;
    // Continues rising steeply all the way to 100x with slight positive concavity
    const val = 0.08 + 0.82 * Math.pow(u, 0.88) + 0.06 * Math.sin(u * Math.PI * 0.5);
    return [mix(px0, px1, u), mix(py1 - 12, py0 + 18, val)];
  });
  const grow = ramp(f, 920, 120) * 0.42 + ramp(f, 1980, 160) * 0.58;
  const shown = trace(curvePts, Math.max(0.02, grow));
  if (plotA > 0.01 && shown.length >= 2) {
    const last = shown[shown.length - 1];
    const area: XY[] = [...shown, [last[0], py1], [px0, py1]];
    g.poly(area, {fill: P.gold, fill2: P.bg, a: 0.42 * plotA, fillAlpha: 0.52, main: false});
    g.path(shown, P.gold, 4.5, plotA, true, false, 14 * plotA);
    g.dot(last[0], last[1], 8, P.gold, plotA, false, 14);
    g.dot(last[0], last[1], 3.2, P.white, plotA);
  }

  // Callout pills inside top-left of plot (never intersecting the curve which stays below top-left)
  const spikeA = ramp(f, 1900, 36);
  pill(g, [956, 256, 254, 46], P.green, '0 Loss Spikes · 零尖峰', spikeA, {size: 20, fillAlpha: 0.42, glow: 10});
  const scaleBadgeA = ramp(f, 2020, 40);
  pill(g, [956, 316, 312, 46], P.gold, '1× → 100× Non-Saturating', scaleBadgeA, {size: 20, fillAlpha: 0.4, glow: 10});

  // Bottom Compute Ledger Strip (x = 118..1816, y = 716..854)
  const ledA = ramp(f, 1480, 44);
  const postHi = ramp(f, 1590, 42);
  const midHi = ramp(f, 1790, 42);
  const lx = 118,
    lw = 1698,
    ly = 746,
    lh = 72;

  ink(g, 'Total Compute Budget Breakdown · 全链路算力账本（相对预训练 100%）', lx, 718, 22, ledA, P.white, 'left', 'anchor', 700);
  // Proportional widths: 100 / 141, 20 / 141, 21 / 141 -> guarantee roomy text padding by clamping min width
  const wPre = 960;
  const wMid = 340;
  const wPost = lw - wPre - wMid - 24;

  // Segment 1: Pre-Training 100%
  glassCard(g, [lx, ly, wPre, lh], P.blue, ledA, {fillAlpha: 0.36, stripe: 'left', accent2: P.cyan});
  ink(g, 'Pre-Training · 预训练基准', lx + 28, ly + 36, 22, ledA, P.white, 'left', 'anchor', 700);
  mono(g, '100%', lx + wPre - 26, ly + 36, 26, ledA, P.lightCyan, 'right', 700);

  // Segment 2: Mid-Training 20%
  const mx = lx + wPre + 12;
  glassCard(g, [mx, ly, wMid, lh], P.lightCyan, ledA * dimTo(midHi, 0.62), {
    fillAlpha: mix(0.28, 0.42, midHi),
    stripe: 'left',
    accent2: P.cyan,
    glow: 10 * midHi,
  });
  ink(g, 'Mid-Training · 中训', mx + 22, ly + 25, 20, ledA, P.white, 'left', 'anchor', 700);
  mono(g, '20%', mx + 22, ly + 53, 22, ledA, P.lightCyan, 'left', 700);

  // Segment 3: Post-Training RL + MOPD 21%
  const px = mx + wMid + 12;
  glassCard(g, [px, ly, wPost, lh], P.gold, ledA * dimTo(postHi, 0.62), {
    fillAlpha: mix(0.32, 0.46, postHi),
    stripe: 'left',
    accent2: P.orange,
    glow: 14 * postHi,
  });
  ink(g, 'Post-Training RL + MOPD', px + 22, ly + 25, 20, ledA, P.white, 'left', 'anchor', 700);
  ink(g, '后训练仅占', px + 22, ly + 53, 20, ledA, P.gloss, 'left');
  mono(g, '21%', px + wPost - 22, ly + 51, 25, ledA, P.gold, 'right', 700);

  // Subtle footer citation
  ink(g, 'MiniMax-M4 · 28 Specialized RL Tracks + Multi-Teacher Consolidation', 960, 848, 20, ledA, P.gloss, 'center', 'source');
}

// ── s02 · three_coupled_rl_pillars ──────────────────────────────────────────
// 3D perspective floor supporting 3 coupled architectural pillars with meshing gears and closed flow loop.
export function threeCoupledRlPillars(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 36);
  g.camera(mix(1, 1.015, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  header(
    g,
    'Three Tightly Coupled RL Pillars',
    '持续强化学习规模化的三大协同支柱',
    intro,
    P.cyan,
    {label: 'Co-Evolving Architecture', color: P.cyan},
  );

  // 3D perspective stage floor beneath the three pillars
  const cam = makeCam3D({yaw: 0, pitch: 0.48, dist: 5.8, cx: 960, cy: 675, scale: 880, target: [0, 0, 0]});
  drawGrid3D(g, cam, {
    xRange: [-3.4, 3.4],
    yRange: [-1.1, 1.1],
    z: 0,
    stepX: 0.85,
    stepY: 0.55,
    color: P.blue,
    borderColor: P.lightCyan,
    a: 0.28 * intro,
    borderAlpha: 0.65 * intro,
    st: 1.1,
    main: true,
  });

  // Activation windows aligned to narration beats
  const p1On = ramp(f, 606, 40);
  const p2On = ramp(f, 966, 40);
  const p3On = ramp(f, 1740, 40);
  const loopOn = ramp(f, 440, 48);

  // Focus emphasis per pillar (never unreadable dim, stays >= 0.65 once revealed)
  const f1 = ramp(f, 606, 30) * (1 - 0.25 * ramp(f, 966, 30)) + 0.25 * ramp(f, 2050, 40);
  const f2 = ramp(f, 966, 30) * (1 - 0.25 * ramp(f, 1740, 30)) + 0.25 * ramp(f, 2050, 40);
  const f3 = ramp(f, 1740, 30);

  const pillars: readonly {
    cx: number;
    color: string;
    c2: string;
    tag: string;
    title: string;
    zh: string;
    bullets: readonly [string, string][];
    on: number;
    focus: number;
    spinDir: number;
  }[] = [
    {
      cx: 342,
      color: P.green,
      c2: P.cyan,
      tag: 'PILLAR 1 · DATA',
      title: 'MSynth',
      zh: '自动化可验证任务工厂',
      bullets: [
        ['Harbor Triplet', '标准三元组接口'],
        ['Broad + Targeted', '宽池与靶向合成'],
        ['Mill Verified', '攻防防作弊精炼'],
      ],
      on: p1On,
      focus: f1,
      spinDir: 1,
    },
    {
      cx: 960,
      color: P.gold,
      c2: P.orange,
      tag: 'PILLAR 2 · ALGORITHMS',
      title: '28 Experts + MOPD',
      zh: '领域专家与多师在线蒸馏',
      bullets: [
        ['28 → 100s Experts', '可扩展至数百专家'],
        ['On-Policy Distill', '多师在线策略蒸馏'],
        ['RL–Distill Flywheel', '多轮强化蒸馏飞轮'],
      ],
      on: p2On,
      focus: f2,
      spinDir: -1,
    },
    {
      cx: 1578,
      color: P.cyan,
      c2: P.lightCyan,
      tag: 'PILLAR 3 · INFRA',
      title: 'Forge + AFlow',
      zh: '异构高稳长程执行底座',
      bullets: [
        ['Heterogeneous Pool', '异构集群弹性调度'],
        ['Long-Horizon Rollout', '超长轨迹高速采样'],
        ['External Harnesses', '原生兼容外部框架'],
      ],
      on: p3On,
      focus: f3,
      spinDir: 1,
    },
  ];

  // Draw meshing mechanical gear halos behind the pillar crowns (y = 248)
  const spin = f * 0.008;
  pillars.forEach((p, idx) => {
    const a = mix(0.28, 0.95, p.on) * intro;
    gearRing(g, p.cx, 232, 62, 34, 12, spin * p.spinDir + idx * 0.25, p.color, a * 0.72, 10 * p.focus);
  });

  // Draw the three tall Cinema v3 glass pillars (w = 456, h = 428, y = 248..676)
  const PW = 456,
    PH = 428,
    PY = 248;
  pillars.forEach((p) => {
    const baseVis = mix(0.45, 1, p.on) * intro;
    const x0 = p.cx - PW / 2;
    glassCard(g, [x0, PY, PW, PH], p.color, baseVis, {
      fillAlpha: mix(0.24, 0.42, p.focus),
      stripe: 'top',
      accent2: p.c2,
      glow: 14 * p.focus,
    });

    // Top tag pill
    pill(g, [p.cx - 154, PY + 24, 308, 40], p.color, p.tag, baseVis, {size: 20, fillAlpha: 0.42, useMono: true});
    // Pillar Title & Chinese subtitle
    ink(g, p.title, p.cx, PY + 96, 32, baseVis, P.white, 'center', 'anchor', 700);
    ink(g, p.zh, p.cx, PY + 136, 22, baseVis, P.gloss);
    g.line([x0 + 30, PY + 162, x0 + PW - 30, PY + 162], p.color, 1.4, 0.55 * baseVis);

    // 3 structured sub-feature glass rows inside pillar
    p.bullets.forEach(([en, zh], j) => {
      const ry = PY + 182 + j * 76;
      g.gradRect([x0 + 26, ry, PW - 52, 62], p.color, P.bg, {
        dir: 'x',
        a: 0.28 * baseVis,
        line: p.color,
        st: 1.1,
        main: false,
      });
      g.dot(x0 + 48, ry + 31, 5, p.color, baseVis, false, 8 * p.focus);
      ink(g, en, x0 + 68, ry + 20, 21, baseVis, P.white, 'left', 'anchor', 700);
      ink(g, zh, x0 + 68, ry + 47, 20, 0.92 * baseVis, P.gloss, 'left');
    });
  });

  // Inter-pillar bi-directional luminous conduits (between pillar edges: 570->732 and 1188->1350)
  const link12 = ramp(f, 520, 44);
  const link23 = ramp(f, 1680, 44) * 0.55 + ramp(f, 520, 44) * 0.45;

  const drawBridge = (xL: number, xR: number, a: number, cTop: string, cBot: string) => {
    if (a <= 0.005) return;
    // Upper forward stream
    g.bezier([xL + 6, 405], [mix(xL, xR, 0.5), 375], [mix(xL, xR, 0.5), 375], [xR - 6, 405], cTop, {
      st: 3.2,
      a: 0.92 * a,
      t: a,
      arrow: true,
      glow: 10,
    });
    const topPath: XY[] = [
      [xL + 8, 405],
      [mix(xL, xR, 0.5), 382],
      [xR - 10, 405],
    ];
    packet(g, topPath, cycle(f, 64, 0), cTop, a, 5.5);

    // Lower reverse feedback stream
    g.bezier([xR - 6, 488], [mix(xL, xR, 0.5), 518], [mix(xL, xR, 0.5), 518], [xL + 6, 488], cBot, {
      st: 2.8,
      a: 0.85 * a,
      t: a,
      arrow: true,
      glow: 8,
    });
    const botPath: XY[] = [
      [xR - 8, 488],
      [mix(xL, xR, 0.5), 511],
      [xL + 10, 488],
    ];
    packet(g, botPath, cycle(f, 64, 0.5), cBot, a, 5);
  };

  drawBridge(570, 732, link12 * loopOn, P.green, P.gold);
  drawBridge(1188, 1350, link23 * loopOn, P.gold, P.cyan);

  // Bottom closed co-evolution return loop (Pillar 3 -> Pillar 1) staying cleanly above footer pill
  const retA = ramp(f, 540, 52);
  if (retA > 0.005) {
    const p0: XY = [1578, 682];
    const c1: XY = [1578, 774];
    const c2: XY = [342, 774];
    const p1: XY = [342, 682];
    g.bezier(p0, c1, c2, p1, P.lightCyan, {st: 3.4, a: 0.88 * retA, t: retA, arrow: true, glow: 12});
    const retPts: XY[] = Array.from({length: 37}, (_, i) => {
      const t = i / 36,
        u = 1 - t;
      return [
        u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
        u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1],
      ];
    });
    for (let k = 0; k < 3; k++) packet(g, retPts, cycle(f, 110, k / 3), P.lightCyan, retA, 6);
  }

  // Bottom centered caption plaque (well below the return curve apex y ≈ 751)
  pill(g, [612, 804, 696, 52], P.lightCyan, 'Tightly Coupled Co-Evolution · 三大支柱闭环协同演化', retA, {
    size: 22,
    fillAlpha: 0.36,
    glow: 8,
  });
}

// ── s03 · harbor_triplet_standard ───────────────────────────────────────────
// 3D-framed Harbor capsule splitting into (Query, World, Verifier [Hidden]) feeding 4 glowing domain tracks.
export function harborTripletStandard(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 36);
  g.camera(mix(1, 1.015, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  header(
    g,
    'Harbor Standard · Self-Contained Task Triplet',
    '标准化 Harbor 任务接口：统一三联舱与四大智能体场景',
    intro,
    P.cyan,
    {label: 'Fig 14 · Harbor Interface', color: P.lightCyan},
  );

  // Beat activations from word timings
  const qOn = ramp(f, 456, 36);
  const wOn = ramp(f, 468, 36);
  const vOn = ramp(f, 522, 36);
  const qFocus = ramp(f, 600, 32) * (1 - 0.3 * ramp(f, 864, 32)) + 0.3 * ramp(f, 1980, 40);
  const wFocus = ramp(f, 864, 32) * (1 - 0.3 * ramp(f, 1332, 32)) + 0.3 * ramp(f, 1980, 40);
  const vFocus = ramp(f, 1332, 32);
  const lockOn = ramp(f, 1680, 36);

  const domains: readonly {
    x: number;
    en: string;
    zh: string;
    sub: string;
    color: string;
    c2: string;
    beat: number;
  }[] = [
    {x: 118, en: 'Coding', zh: '代码工程', sub: 'Repos & PR Suites', color: P.cyan, c2: P.lightCyan, beat: 2070},
    {x: 554, en: 'Cowork', zh: '办公协同', sub: 'Docs & Workflows', color: P.green, c2: P.cyan, beat: 2130},
    {x: 990, en: 'Computer Use', zh: '桌面操控', sub: 'Virtual Desktops', color: P.gold, c2: P.orange, beat: 2190},
    {x: 1426, en: 'Cybersecurity', zh: '网络安全', sub: 'Multi-Service Nets', color: P.purple, c2: P.magenta, beat: 2260},
  ];

  // Top 4 Agentic Domain Cards (y = 166..288) + 4 zoomRibbons down to Harbor top manifold (y = 288..410)
  const DW = 376,
    DH = 122,
    DY = 166;
  const manifoldY = 414;

  domains.forEach((d, idx) => {
    const baseA = ramp(f, 220 + idx * 32, 36) * 0.62;
    const hi = ramp(f, d.beat, 36);
    const a = mix(baseA, 1, hi) * intro;
    // zoomRibbon from domain bottom [xL, xR, y0] to Harbor manifold [X0, X1, y1]
    const mx0 = 260 + idx * 365;
    g.zoomRibbon([d.x + 86, d.x + DW - 86, DY + DH], [mx0, mx0 + 305, manifoldY], d.color, {
      fill2: d.c2,
      line: d.color,
      st: mix(1.4, 2.4, hi),
      a: a * mix(0.55, 0.96, hi),
      fillAlpha: mix(0.16, 0.34, hi),
      t: ramp(f, 260 + idx * 30, 42),
      glow: 10 * hi,
      main: false,
    });
    glassCard(g, [d.x, DY, DW, DH], d.color, a, {
      fillAlpha: mix(0.28, 0.44, hi),
      stripe: 'top',
      accent2: d.c2,
      glow: 12 * hi,
      main: true,
    });
    ink(g, d.en, d.x + DW / 2, DY + 34, 25, a, P.white, 'center', 'anchor', 700);
    ink(g, d.zh, d.x + DW / 2, DY + 67, 21, 0.94 * a, P.gloss);
    mono(g, d.sub, d.x + DW / 2, DY + 100, 20, 0.92 * a, d.color, 'center');
  });

  // 3D perspective platform rail grounding the Harbor container capsule
  const cam = makeCam3D({yaw: 0, pitch: 0.52, dist: 6.2, cx: 960, cy: 762, scale: 900, target: [0, 0, 0]});
  drawGrid3D(g, cam, {
    xRange: [-3.4, 3.4],
    yRange: [-0.65, 0.65],
    z: 0,
    stepX: 0.85,
    stepY: 0.65,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.25 * intro,
    borderAlpha: 0.65 * intro,
    st: 1.1,
    main: false,
  });

  // Unified Harbor outer shell (x = 118..1802, y = 414..786)
  const hx = 118,
    hw = 1684,
    hy = 414,
    hh = 372;
  g.gradRect([hx, hy, hw, hh], P.blue, P.bg, {dir: 'y', a: 0.16 * intro, line: P.lightCyan, st: 0, main: true});
  g.rect([hx, hy, hw, hh], P.lightCyan, 2.2, 0.85 * intro, true, false, 8 * intro);
  pill(g, [hx + 22, hy - 20, 340, 40], P.lightCyan, 'HARBOR CONTAINER CAPSULE', intro, {
    size: 20,
    fillAlpha: 0.44,
    useMono: true,
  });

  // Three chambers inside Harbor capsule
  const cy = 456,
    ch = 308,
    cw = 510;
  // Chamber 1: Query (instruction.md)
  const x1 = 148;
  glassCard(g, [x1, cy, cw, ch], P.cyan, mix(0.5, 1, qOn) * intro, {
    fillAlpha: mix(0.28, 0.42, qFocus),
    stripe: 'top',
    accent2: P.lightCyan,
    glow: 12 * qFocus,
  });
  ink(g, 'Query · 任务题面', x1 + cw / 2, cy + 40, 26, intro, P.white, 'center', 'anchor', 700);
  pill(g, [x1 + 125, cy + 68, 260, 40], P.cyan, 'instruction.md', intro, {size: 21, fillAlpha: 0.4, useMono: true});
  ink(g, 'Natural User Objective', x1 + cw / 2, cy + 148, 22, intro, P.white, 'center', 'anchor', 700);
  ink(g, '自然语言表达目标需求', x1 + cw / 2, cy + 180, 20, 0.92 * intro, P.gloss);
  ink(g, 'Solution-Agnostic Spec', x1 + cw / 2, cy + 234, 22, intro, P.lightCyan, 'center', 'anchor', 700);
  ink(g, '不绑定具体实现与解法', x1 + cw / 2, cy + 266, 20, 0.92 * intro, P.gloss);

  // Chamber 2: World (environment/)
  const x2 = 696;
  glassCard(g, [x2, cy, cw, ch], P.green, mix(0.5, 1, wOn) * intro, {
    fillAlpha: mix(0.28, 0.42, wFocus),
    stripe: 'top',
    accent2: P.cyan,
    glow: 12 * wFocus,
  });
  ink(g, 'World · 运行环境', x2 + cw / 2, cy + 40, 26, intro, P.white, 'center', 'anchor', 700);
  pill(g, [x2 + 125, cy + 68, 260, 40], P.green, 'environment/', intro, {size: 21, fillAlpha: 0.4, useMono: true});

  const envTiles: readonly [string, string, number, number, number][] = [
    ['Container', '隔离容器', 0, 0, 972],
    ['Snapshot', '工作区快照', 1, 0, 1092],
    ['Desktop', '虚拟桌面', 0, 1, 1182],
    ['Multi-Net', '多服务网络', 1, 1, 1266],
  ];
  envTiles.forEach(([en, zh, c, r, beat]) => {
    const lit = ramp(f, beat, 34);
    const tx = x2 + 24 + c * 238;
    const ty = cy + 128 + r * 84;
    plaque(g, [tx, ty, 224, 72], P.green, en, zh, mix(0.62, 1, lit) * intro, {
      sizes: [20, 20],
      fillAlpha: mix(0.24, 0.42, lit),
      stripe: 'left',
      glow: 8 * lit,
      main: false,
    });
  });

  // Strict Policy Sightline Barrier between World and Verifier (x = 1230)
  const barX = 1230;
  g.line([barX, cy - 10, barX, cy + ch + 10], P.coral, 3.2, mix(0.45, 1, lockOn) * intro, false, false, true, 12 * lockOn);

  // Chamber 3: Verifier (tests/) [STRICTLY HIDDEN]
  const x3 = 1262;
  glassCard(g, [x3, cy, cw, ch], P.coral, mix(0.5, 1, vOn) * intro, {
    fillAlpha: mix(0.3, 0.44, vFocus),
    stripe: 'top',
    accent2: P.orange,
    glow: 14 * vFocus,
    dashed: true,
  });
  ink(g, 'Verifier · 隐藏验证器', x3 + cw / 2 - 22, cy + 40, 26, intro, P.white, 'center', 'anchor', 700);
  lockIcon(g, x3 + cw - 44, cy + 44, 24, P.coral, mix(0.55, 1, lockOn) * intro, 12 * lockOn);
  pill(g, [x3 + 125, cy + 68, 260, 40], P.coral, 'tests/', intro, {size: 21, fillAlpha: 0.42, useMono: true});

  ink(g, 'Assertions · Suites · Rubrics', x3 + cw / 2, cy + 146, 21, intro, P.white, 'center', 'anchor', 700);
  ink(g, '可执行断言 · 测试套件 · 细粒度评分', x3 + cw / 2, cy + 178, 20, 0.92 * intro, P.gloss);

  // Highlighted hidden warning pill
  pill(
    g,
    [x3 + 42, cy + 220, cw - 84, 60],
    P.coral,
    'Hidden During Rollout · 采样期不可见',
    mix(0.65, 1, lockOn) * intro,
    {size: 20, fillAlpha: 0.44, glow: 12 * lockOn},
  );

  // Colour-linked LaTeX triplet formula at bottom (write finishes at f = 410, well before stableFrame 1102)
  tex(
    g,
    `\\text{Harbor} = \\bigl(${col(P.cyan, '\\text{Query}')},\\; ${col(P.green, '\\text{World}')},\\; ${col(P.coral, '\\text{Verifier}')}\\bigr)`,
    960,
    836,
    30,
    {a: ramp(f, 340, 26), write: ramp(f, 360, 48), glow: 8},
  );
}
