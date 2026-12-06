// Act 4.1–4.3: Three RL infra mandates, Fig 20 Forge overall architecture, Fig 21 RL & OPD iteration timeline.
import {drawGrid3D, makeCam3D} from '../../cinema3d';
import {
  P,
  clamp,
  cycle,
  dimTo,
  fall,
  glassBar,
  glassPanel,
  hPath,
  header,
  ink,
  lin,
  mix,
  mono,
  packet,
  pulse,
  ramp,
  tex,
  vPath,
  type Draw,
  type XY,
} from './kit';

// ── 4.1 · three_rl_infra_challenges (2591f, stable=[1198, 2202]) ────────────
export const threeChallenges: Draw = (g, b) => {
  const f = b.frame;
  const a0 = clamp(f / 20);
  g.camera(mix(1, 1.022, lin(f, 0, b.row.frames)), 0, 0, [960, 460]);

  // Subtle 3D architectural floor grid for Cinema v3 spatial depth (strictly y <= 840).
  const cam = makeCam3D({
    yaw: mix(-0.18, 0.14, lin(f, 0, b.row.frames)),
    pitch: 0.44,
    dist: 7.8,
    cx: 960,
    cy: 640,
    scale: 920,
    target: [0, 0, 0],
  });
  drawGrid3D(g, cam, {
    xRange: [-3.6, 3.6],
    yRange: [-0.85, 0.85],
    stepX: 0.9,
    stepY: 0.425,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.18 * a0,
    borderAlpha: 0.34 * a0,
    main: false,
  });

  header(
    g,
    'Forge 工程三命题 · Three RL Infra Mandates',
    '2.74T 智能体强化学习的底座硬约束',
    'FORGE · §6.4',
    a0,
    P.gold,
  );

  // Top load-bearing arch lintel carrying the 2.74T Agentic RL crown.
  const dome = ramp(f, 90, 42);
  const p1 = ramp(f, 510, 36);
  const p2 = ramp(f, 1158, 36);
  const p3 = ramp(f, 1896, 36);

  const p1Focus = dimTo(p1 * fall(f, 1140, 36) + ramp(f, 2320, 48), 0.56);
  const p2Focus = dimTo(p2 * fall(f, 1876, 36) + ramp(f, 2320, 48), 0.56);
  const p3Focus = dimTo(p3, 0.56);

  // Structural crown beam spanning all three pillars (x=150..1770, y=148..236).
  glassPanel(g, [150, 148, 1620, 88], P.blue, Math.max(a0 * 0.45, dome), {
    fillA: 0.34,
    line: P.cyan,
    st: 2.2,
    glow: 10 * dome,
  });
  // Glowing keystone ornament in the crown center.
  g.poly(
    [
      [924, 148],
      [996, 148],
      [982, 174],
      [938, 174],
    ],
    {fill: P.gold, fill2: P.bg, line: P.gold, st: 1.5, a: dome * 0.9, fillAlpha: 0.42, glow: 8},
  );
  ink(
    g,
    '2.74T Agentic RL · 超大规模智能体强化学习底座',
    960,
    198,
    30,
    Math.max(a0 * 0.6, ramp(f, 240, 36)),
    P.white,
    'center',
    'anchor',
    700,
  );

  // Pillar geometry: 3 tall columns with generous padding (w=496, gap=66, y=290..836).
  const PW = 496;
  const PY = 290;
  const PH = 546;
  const XS = [150, 712, 1274] as const;

  const pillars = [
    {
      x: XS[0],
      color: P.cyan,
      active: p1,
      focus: p1Focus,
      title: '1. Stability · 在线容错',
      sub: 'Online Fault Tolerance',
      bullets: [
        {t: ramp(f, 576, 30), text: '高频硬件故障 · Faults @ Scale'},
        {t: ramp(f, 768, 30), text: '每步权重更迭 · Iter Weight Churn'},
        {t: ramp(f, 948, 30), text: '数小时轨迹零丢失 · Keep Trajectories'},
      ],
    },
    {
      x: XS[1],
      color: P.gold,
      active: p2,
      focus: p2Focus,
      title: '2. Efficiency · 极致吞吐',
      sub: 'Heavy Tails & Shared States',
      bullets: [
        {t: ramp(f, 1236, 30), text: '极度重尾采样 · Heavy-Tailed Rollouts'},
        {t: ramp(f, 1344, 30), text: '突发工具返回 · Bursty Tool Returns'},
        {t: ramp(f, 1488, 30), text: '多专家负载失衡 · Dozens of Experts'},
      ],
    },
    {
      x: XS[2],
      color: P.purple,
      active: p3,
      focus: p3Focus,
      title: '3. Flexibility · 黑盒解耦',
      sub: 'Zero-Intrusion Harnesses',
      bullets: [
        {t: ramp(f, 2094, 30), text: '黑盒外部框架 · Black-Box Harnesses'},
        {t: ramp(f, 2220, 30), text: '原生对接 Claude Code / Codex'},
        {t: ramp(f, 2412, 30), text: '零侵入源码改造 · Zero Source Edits'},
      ],
    },
  ] as const;

  pillars.forEach((colDef, idx) => {
    const cx = colDef.x + PW / 2;
    const vis = Math.max(a0 * 0.32, colDef.active * colDef.focus);
    const bright = colDef.active * colDef.focus;

    // Load-bearing capital connector between crown (y=236) and pillar top (y=290).
    g.zoomRibbon([cx - 56, cx + 56, 236], [cx - 96, cx + 96, PY], colDef.color, {
      fill2: P.bg,
      line: colDef.color,
      st: 1.5,
      a: vis * 0.85,
      fillAlpha: 0.28,
      glow: 6 * bright,
    });

    // Main dark-glass pillar body.
    glassPanel(g, [colDef.x, PY, PW, PH], colDef.color, vis, {
      fillA: mix(0.18, 0.36, bright),
      line: colDef.color,
      st: mix(1.5, 2.4, bright),
      glow: 12 * bright,
    });

    // Top pillar capital bar & bilingual header.
    g.line([colDef.x + 24, PY + 96, colDef.x + PW - 24, PY + 96], colDef.color, 1.4, vis * 0.5);
    ink(g, colDef.title, cx, PY + 38, 28, vis, P.white, 'center', 'anchor', 700);
    ink(g, colDef.sub, cx, PY + 72, 20, vis * 0.85, colDef.color, 'center', 'gloss');

    // Dedicated interior visual apparatus zone: y = PY + 118 .. PY + 322 (height 204px).
    const vx = colDef.x + 34;
    const vy = PY + 122;
    const vw = PW - 68;
    const vh = 186;
    g.rect([vx, vy, vw, vh], P.axis, 1.2, vis * 0.45);

    if (idx === 0) {
      // Stability: live heartbeat + fault node cleanly bypassed by cyan recovery arc.
      const ny = vy + vh * 0.52;
      const nodes = [0, 1, 2, 3, 4].map((k) => vx + 46 + k * 84);
      const faultPulse = pulse(f, 90, 0);
      for (let k = 0; k < nodes.length - 1; k++) {
        if (k === 1 || k === 2) continue;
        g.line([nodes[k] + 14, ny, nodes[k + 1] - 14, ny], P.cyan, 2.4, vis * 0.85);
      }
      // Faulted middle node (index 2) bypassed smoothly overhead.
      const bypass = [
        [nodes[1] + 12, ny - 6],
        [nodes[1] + 48, ny - 62],
        [nodes[3] - 48, ny - 62],
        [nodes[3] - 12, ny - 6],
      ] as [XY, XY, XY, XY];
      g.bezier(bypass[0], bypass[1], bypass[2], bypass[3], P.green, {
        st: 2.8,
        a: vis * Math.max(0.4, p1),
        arrow: true,
        glow: 8 * bright,
      });
      const bypassPoly = Array.from({length: 25}, (_, i) => {
        const t = i / 24;
        const u = 1 - t;
        return [
          u * u * u * bypass[0][0] + 3 * u * u * t * bypass[1][0] + 3 * u * t * t * bypass[2][0] + t * t * t * bypass[3][0],
          u * u * u * bypass[0][1] + 3 * u * u * t * bypass[1][1] + 3 * u * t * t * bypass[2][1] + t * t * t * bypass[3][1],
        ] as XY;
      });
      packet(g, bypassPoly, cycle(f, 96, 0.1), P.green, bright, 5.5);

      nodes.forEach((nx, k) => {
        const isFault = k === 2;
        g.dot(nx, ny, isFault ? 13 : 11, isFault ? P.coral : P.cyan, vis * (isFault ? mix(0.55, 1, faultPulse) : 0.9), false, isFault ? 10 : 6);
        g.dot(nx, ny, 4, P.white, vis * 0.85);
      });
      ink(g, 'Online Recovery · 在线无损恢复', cx, vy + vh - 24, 20, vis * 0.9, P.green);
    } else if (idx === 1) {
      // Efficiency: heavy-tail distribution bars + sudden burst spike wave.
      const bars = [0.18, 0.24, 0.2, 0.3, 0.22, 0.26, 0.35, 0.28, 0.86, 0.96];
      const bw = (vw - 60) / bars.length;
      const baseY = vy + vh - 46;
      const maxH = 112;
      bars.forEach((v, k) => {
        const bx = vx + 30 + k * bw;
        const tail = k >= 8;
        const dyn = tail ? v * mix(0.84, 1, pulse(f, 80, k * 0.2)) : v;
        const bh = maxH * dyn * Math.max(0.3, p2);
        g.gradRect([bx + 4, baseY - bh, bw - 8, bh], tail ? P.coral : P.gold, P.bg, {
          dir: 'y',
          line: tail ? P.coral : P.gold,
          st: 1.4,
          a: vis * (tail ? 0.85 : 0.58),
          glow: tail ? 8 * bright : 0,
          main: false,
        });
      });
      g.line([vx + 22, baseY, vx + vw - 22, baseY], P.axis, 1.5, vis * 0.7);
      ink(g, 'Long-Tail Skew · 极端长尾尖峰', cx, vy + vh - 22, 20, vis * 0.9, P.coral);
    } else {
      // Flexibility: black-box external harnesses connected via open proxy gateway.
      const leftBox: [number, number, number, number] = [vx + 18, vy + 22, 168, 56];
      const leftBox2: [number, number, number, number] = [vx + 18, vy + 96, 168, 56];
      const rightBox: [number, number, number, number] = [vx + vw - 156, vy + 46, 138, 86];
      glassPanel(g, leftBox, P.gloss, vis * 0.9, {fillA: 0.2, line: P.gloss, st: 1.5, glow: 0, main: false});
      glassPanel(g, leftBox2, P.gloss, vis * 0.9, {fillA: 0.2, line: P.gloss, st: 1.5, glow: 0, main: false});
      glassPanel(g, rightBox, P.purple, vis, {fillA: 0.36, line: P.purple, st: 2, glow: 8 * bright, main: false});
      ink(g, 'Claude Code', leftBox[0] + 84, leftBox[1] + 29, 20, vis, P.white);
      ink(g, 'Codex', leftBox2[0] + 84, leftBox2[1] + 29, 20, vis, P.white);
      ink(g, 'Forge', rightBox[0] + 69, rightBox[1] + 30, 22, vis, P.white, 'center', 'anchor', 700);
      ink(g, 'Proxy API', rightBox[0] + 69, rightBox[1] + 60, 20, vis * 0.85, P.lightCyan);
      const pTop = hPath([leftBox[0] + leftBox[2], leftBox[1] + 28], [rightBox[0], rightBox[1] + 28]);
      const pBot = hPath([leftBox2[0] + leftBox2[2], leftBox2[1] + 28], [rightBox[0], rightBox[1] + 58]);
      g.path(pTop, P.purple, 2.2, vis * 0.85);
      g.path(pBot, P.purple, 2.2, vis * 0.85);
      packet(g, pTop, cycle(f, 84, 0), P.lightCyan, bright, 5);
      packet(g, pBot, cycle(f, 84, 0.5), P.lightCyan, bright, 5);
    }

    // Three spaced bullet facts inside lower pillar (y = PY + 344 .. PY + 498).
    colDef.bullets.forEach((bul, bi) => {
      const by = PY + 356 + bi * 56;
      const ba = vis * Math.max(0.22, bul.t);
      g.dot(colDef.x + 36, by, 5.5, colDef.color, ba, false, 6 * bul.t);
      ink(g, bul.text, colDef.x + 56, by + 1, 22, ba, P.white, 'left', 'anchor');
    });
  });
};

// ── 4.2 · forge_overall_architecture_fig20 (2283f, stable=[1054, 1941]) ─────
export const forgeArchitectureFig20: Draw = (g, b) => {
  const f = b.frame;
  const a0 = clamp(f / 18);
  g.camera(mix(1, 1.018, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  header(
    g,
    'Fig 20 · Forge 全景系统架构',
    '共址训推算力池 · EPD 三级解耦 · 统一检查点与专家集群',
    'FIG 20 · ARCHITECTURE',
    a0,
    P.cyan,
  );

  // Word-synced reveal envelopes.
  const poolOn = Math.max(a0 * 0.45, ramp(f, 186, 36));
  const trainerOn = Math.max(a0 * 0.4, ramp(f, 360, 36));
  const schedOn = Math.max(a0 * 0.42, ramp(f, 588, 36));
  const epdOn = Math.max(a0 * 0.38, ramp(f, 816, 36));
  const encOn = Math.max(epdOn * 0.6, ramp(f, 960, 32));
  const pdOn = Math.max(epdOn * 0.6, ramp(f, 1110, 32));
  const fastOn = Math.max(epdOn * 0.55, ramp(f, 1374, 34));
  const opdOn = Math.max(a0 * 0.32, ramp(f, 1710, 32));
  const ckptOn = Math.max(a0 * 0.32, ramp(f, 1848, 32));
  const storOn = Math.max(a0 * 0.32, ramp(f, 1926, 32));
  const stbyOn = Math.max(a0 * 0.32, ramp(f, 2080, 32));
  const aflowOn = Math.max(a0 * 0.42, ramp(f, 2178, 32));

  // ── TOP: Central RL Scheduler (x=520..1400, y=146..218) ──
  const schedBox: [number, number, number, number] = [520, 146, 880, 72];
  glassPanel(g, schedBox, P.gold, schedOn, {fillA: 0.36, line: P.gold, st: 2.2, glow: 12 * schedOn});
  ink(g, 'RL Scheduler · 中央强化学习调度器', 960, 174, 26, schedOn, P.white, 'center', 'anchor', 700);
  ink(g, 'Dynamic Role Reassignment · Predictive P/D · Expert Multiplexing', 960, 202, 20, schedOn * 0.86, P.gold);

  // Control plane bezier links from RL Scheduler down into Rollout, Trainer, and OPD Experts.
  const ctrlRoll = vPath([720, 218], [720, 272]);
  const ctrlTrain = vPath([1180, 218], [1180, 272]);
  const ctrlOpd = [
    [1360, 218],
    [1360, 246],
    [1626, 246],
    [1626, 282],
  ] as [XY, XY, XY, XY];
  g.path(ctrlRoll, P.gold, 2, schedOn * 0.78, false, true);
  g.path(ctrlTrain, P.gold, 2, schedOn * 0.78, false, true);
  g.bezier(ctrlOpd[0], ctrlOpd[1], ctrlOpd[2], ctrlOpd[3], P.gold, {
    st: 2,
    a: schedOn * opdOn * 0.78,
    dashed: true,
    arrow: true,
  });

  // ── LEFT COLUMN: AFlow Sandboxes + Inference Gateway (x=96..388) ──
  const afBox: [number, number, number, number] = [96, 282, 292, 232];
  const gwBox: [number, number, number, number] = [96, 566, 292, 264];

  glassPanel(g, afBox, P.cyan, aflowOn, {fillA: 0.3, line: P.cyan, st: 2, glow: 8 * aflowOn});
  ink(g, 'AFlow Sandboxes', 242, 316, 24, aflowOn, P.white, 'center', 'anchor', 700);
  ink(g, '异步沙箱执行群', 242, 348, 20, aflowOn * 0.88, P.lightCyan);
  // 2x3 micro sandbox tiles inside AFlow card.
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const sx = 122 + c * 84;
      const sy = 378 + r * 58;
      const glowPulse = pulse(f, 110, (r * 3 + c) * 0.16);
      g.gradRect([sx, sy, 72, 44], P.cyan, P.bg, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.2,
        a: aflowOn * mix(0.32, 0.55, glowPulse),
        main: false,
      });
      mono(g, `S${r * 3 + c + 1}`, sx + 36, sy + 22, 20, aflowOn * 0.9, P.white);
    }
  }

  glassPanel(g, gwBox, P.lightCyan, aflowOn, {fillA: 0.3, line: P.lightCyan, st: 2, glow: 8 * aflowOn});
  ink(g, 'Inference Gateway', 242, 608, 24, aflowOn, P.white, 'center', 'anchor', 700);
  ink(g, '推理网关 · 轨迹路由', 242, 642, 20, aflowOn * 0.88, P.gloss);
  ink(g, 'OpenAI-Compat Proxy', 242, 706, 20, aflowOn * 0.85, P.lightCyan);
  ink(g, 'Zero-Intrusion API', 242, 744, 20, aflowOn * 0.85, P.gloss);
  ink(g, 'Session Tracking', 242, 782, 20, aflowOn * 0.85, P.gloss);

  // Bidirectional link AFlow <-> Gateway.
  g.line([212, 514, 212, 566], P.cyan, 2.2, aflowOn * 0.85, true);
  g.line([272, 566, 272, 514], P.green, 2.2, aflowOn * 0.85, true);

  // Gateway -> Rollout link.
  const gwToRoll = hPath([388, 668], [452, 668]);
  g.path(gwToRoll, P.cyan, 2.6, aflowOn * poolOn * 0.9);
  packet(g, gwToRoll, cycle(f, 70, 0), P.cyan, aflowOn * poolOn, 5.5);
  packet(g, gwToRoll, cycle(f, 70, 0.5), P.lightCyan, aflowOn * poolOn, 5.5);

  // ── CENTER HERO: Colocated Accelerator Pool (x=452..1358, y=272..842) ──
  glassPanel(g, [452, 272, 906, 570], P.blue, poolOn, {
    fillA: 0.16,
    line: P.blue,
    st: 2.2,
    dashed: true,
    glow: 6 * poolOn,
  });
  ink(g, 'Colocated Accelerator Pool · 共址训推算力池', 905, 304, 25, poolOn, P.white, 'center', 'anchor', 700);

  // Rollout EPD Sub-container (x=478..976, y=334..818)
  glassPanel(g, [478, 334, 498, 484], P.cyan, epdOn, {fillA: 0.18, line: P.cyan, st: 1.8, glow: 4 * epdOn});
  ink(g, 'Rollout · EPD 三级解耦', 727, 364, 23, epdOn, P.cyan, 'center', 'anchor', 700);

  // (1) Vision Encoder (y=390..498)
  glassPanel(g, [502, 390, 450, 108], P.lightCyan, encOn, {
    fillA: 0.34,
    line: P.lightCyan,
    st: 2,
    glow: 10 * ramp(f, 960, 30) * fall(f, 1110, 40),
  });
  ink(g, 'Vision Encoder · 视觉编码器', 727, 428, 23, encOn, P.white, 'center', 'anchor', 700);
  ink(g, 'Shared with Trainer · 训推共享', 727, 464, 20, encOn * 0.9, P.lightCyan);

  // (2) Switchable Prefill <-> Regular Decode (y=520..666)
  glassPanel(g, [502, 520, 450, 146], P.cyan, pdOn, {fillA: 0.22, line: P.cyan, st: 1.8, glow: 6 * pdOn});
  const swPhase = pulse(f, 160, 0);
  // Left chamber: Prefill
  glassPanel(g, [520, 538, 184, 78], P.cyan, pdOn, {
    fillA: mix(0.28, 0.42, swPhase),
    line: P.cyan,
    st: 1.8,
    glow: 8 * swPhase * pdOn,
    main: false,
  });
  ink(g, 'Prefill', 612, 578, 23, pdOn, P.white, 'center', 'anchor', 700);
  // Right chamber: Regular Decode
  glassPanel(g, [750, 538, 184, 78], P.green, pdOn, {
    fillA: mix(0.28, 0.42, 1 - swPhase),
    line: P.green,
    st: 1.8,
    glow: 8 * (1 - swPhase) * pdOn,
    main: false,
  });
  ink(g, 'Regular Decode', 842, 578, 21, pdOn, P.white, 'center', 'anchor', 700);
  // In-place swap arrows between P and D.
  g.line([708, 566, 746, 566], P.gold, 2.2, pdOn, true);
  g.line([746, 588, 708, 588], P.gold, 2.2, pdOn, true);
  ink(g, 'In-Place Hot-Switch · 原地热切换', 727, 642, 20, pdOn * 0.92, P.gold);

  // (3) Fast MegaEngine (y=688..796)
  glassPanel(g, [502, 688, 450, 108], P.gold, fastOn, {
    fillA: 0.36,
    line: P.gold,
    st: 2.2,
    glow: 12 * fastOn,
  });
  ink(g, 'Fast MegaEngine · 低延迟快车道', 727, 726, 23, fastOn, P.white, 'center', 'anchor', 700);
  ink(g, 'Dedicated Long-Tail Decoding', 727, 762, 20, fastOn * 0.92, P.gold);

  // Trainer Sub-container (x=1028..1332, y=334..818)
  glassPanel(g, [1028, 334, 304, 484], P.purple, trainerOn, {
    fillA: 0.32,
    line: P.purple,
    st: 2.2,
    glow: 10 * trainerOn,
  });
  ink(g, 'Trainer · 训练池', 1180, 368, 25, trainerOn, P.white, 'center', 'anchor', 700);
  ink(g, 'Gradient Updates', 1180, 404, 20, trainerOn * 0.86, P.pink);

  // Animated 4x3 GPU cluster tiles inside Trainer.
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      const tx = 1058 + c * 84;
      const ty = 436 + r * 66;
      const ph = pulse(f, 100, (r * 3 + c) * 0.11);
      g.gradRect([tx, ty, 72, 50], P.purple, P.bg, {
        dir: 'y',
        line: P.purple,
        st: 1.3,
        a: trainerOn * mix(0.26, 0.52, ph),
        main: false,
      });
    }
  }
  ink(g, 'Colocated Role Flip', 1180, 742, 21, trainerOn * 0.9, P.white);
  ink(g, '同池动态翻转为训练态', 1180, 776, 20, trainerOn * 0.85, P.gloss);

  // Inter-module links inside Colocated Pool:
  // Vision Encoder <-> Trainer (y=444)
  g.line([954, 444, 1026, 444], P.lightCyan, 2.2, encOn * trainerOn, true, false, true);
  // Rollout <-> Trainer role flip arrows (y=592)
  g.line([978, 582, 1026, 582], P.gold, 2.4, poolOn * trainerOn, true);
  g.line([1026, 604, 978, 604], P.purple, 2.4, poolOn * trainerOn, true);

  // ── RIGHT COLUMN: 4 External Cluster Services (x=1424..1824, w=400) ──
  const rightServices = [
    {y: 282, color: P.magenta, a: opdOn, title: 'OPD Expert Nodes', sub: '专家节点 · 并行打分与拖尾托管'},
    {y: 424, color: P.purple, a: ckptOn, title: 'Checkpoint Service', sub: '统一检查点 · 跨框架格式转换'},
    {y: 566, color: P.blue, a: storOn, title: 'DRAM + SSD Storage Pool', sub: '分布式内存与固态存储池'},
    {y: 708, color: P.orange, a: stbyOn, title: 'Preemptible Standby Pool', sub: '抢占式备用节点 · 故障秒补'},
  ] as const;

  rightServices.forEach((svc, i) => {
    const sy = svc.y;
    glassPanel(g, [1424, sy, 400, 118], svc.color, svc.a, {
      fillA: 0.32,
      line: svc.color,
      st: 2,
      glow: 10 * svc.a,
    });
    ink(g, svc.title, 1624, sy + 44, 23, svc.a, P.white, 'center', 'anchor', 700);
    ink(g, svc.sub, 1624, sy + 82, 20, svc.a * 0.88, P.gloss);

    // Clean horizontal transfer rail connecting Colocated Pool (x=1358) <-> Service (x=1424).
    const ry = sy + 59;
    const linkPath: XY[] = [
      [1358, ry],
      [1424, ry],
    ];
    g.line([1358, ry, 1424, ry], svc.color, 2.4, svc.a * poolOn * 0.9, true);
    packet(g, linkPath, cycle(f, 64, i * 0.25), svc.color, svc.a * poolOn, 5);
  });
};

// ── 4.3 · rl_and_opd_iteration_timeline_fig21 (2216f, stable=[1030, 1884]) ─
export const iterationTimelineFig21: Draw = (g, b) => {
  const f = b.frame;
  const a0 = clamp(f / 18);
  g.camera(mix(1, 1.015, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  header(
    g,
    'Fig 21 · RL 与 OPD 单步迭代全生命周期',
    '全员重填 → 动态 P/D 热切换 → 半异步快车道与专家并行打分',
    'FIG 21 · TIMELINE',
    a0,
    P.gold,
  );

  // Timeline coordinate system: x = 286 .. 1806 (W = 1520).
  const X0 = 286;
  const X1 = 1806;
  const TW = X1 - X0;

  // Phase X milestones along the iteration.
  const xPre0 = X0 + 8;
  const xPre1 = X0 + 258; // All-Prefill Reprefill (w=250)
  const xDyn0 = xPre1 + 14;
  const xDyn1 = X0 + 830; // Dynamic P/D (w=558)
  const xSemi0 = xDyn1 + 14;
  const xSemi1 = X0 + 1358; // Semi-Async Trainer + Fast Lane (w=514)
  const xWs0 = xSemi1 + 14;
  const xWs1 = X1; // Weight Sync (w=148)

  // Beat-synced reveals.
  const axisOn = Math.max(a0 * 0.65, ramp(f, 60, 30));
  const kvReset = ramp(f, 190, 32);
  const reprefillOn = Math.max(a0 * 0.3, ramp(f, 354, 38));
  const dynOn = Math.max(a0 * 0.25, ramp(f, 558, 42));
  const earlyFastOn = ramp(f, 798, 36);
  const semiOn = Math.max(a0 * 0.2, ramp(f, 1080, 40));
  const trainerOn = Math.max(semiOn * 0.5, ramp(f, 1218, 34));
  const kvMigOn = ramp(f, 1380, 38);
  const verOn = ramp(f, 1560, 36);
  const wsOn = Math.max(a0 * 0.22, ramp(f, 1680, 36));
  const opdOn = Math.max(a0 * 0.22, ramp(f, 1812, 40));
  const opdScoreOn = Math.max(opdOn * 0.6, ramp(f, 1860, 34));
  const opdHostOn = Math.max(opdOn * 0.4, ramp(f, 2046, 36));

  // Top time axis + glowing scanline progress cursor.
  g.line([X0, 168, X1, 168], P.axis, 2, axisOn, true, true);
  ink(g, 'Iteration Time · 迭代时间轴 →', X1, 146, 20, axisOn * 0.85, P.gloss, 'right');

  // Smooth cursor gliding across the Gantt timeline (never jumps).
  const cursorU = clamp(
    0.04 * ramp(f, 180, 120) +
      0.16 * lin(f, 320, 240) +
      0.34 * lin(f, 560, 480) +
      0.34 * lin(f, 1060, 620) +
      0.12 * lin(f, 1680, 480),
  );
  const curX = mix(X0 + 4, X1 - 8, cursorU);
  g.line([curX, 168, curX, 742], P.gold, 2, axisOn * 0.45, false, false, true, 8);
  g.dot(curX, 168, 6, P.gold, axisOn * 0.95, false, 10);

  // ── TRACK 1: Standard RL Iteration (y = 196 .. 510) ──
  ink(g, 'Standard RL', 100, 232, 24, axisOn, P.cyan, 'left', 'anchor', 700);
  ink(g, '标准 RL 轨', 100, 264, 20, axisOn * 0.85, P.gloss, 'left');
  ink(g, 'Primary Pool', 268, 286, 20, axisOn * 0.82, P.white, 'right');
  ink(g, 'Fast Lane', 268, 412, 20, Math.max(axisOn * 0.45, earlyFastOn), P.gold, 'right');

  // Track 1 horizontal subtle backing rail.
  g.rect([X0, 204, TW, 272], P.axis, 1.2, axisOn * 0.35, true);

  // KV Cache Invalidation vertical flash at t=0.
  g.line([X0 + 2, 190, X0 + 2, 484], P.coral, 3.2, kvReset, false, false, false, 12);
  ink(g, 'KV Invalidate', X0 + 12, 188, 20, kvReset, P.coral, 'left', 'anchor', 700);

  // (1) All-Prefill Reprefill bar (y=218..346, h=128).
  glassBar(g, [xPre0, 218, xPre1 - xPre0, 128], P.cyan, reprefillOn, {
    label: 'All-Prefill',
    sub: '全员重填上下文',
    size: 24,
    subSize: 20,
    glow: 10 * reprefillOn,
  });

  // (2) Dynamic P/D Hot-Switching block (xDyn0..xDyn1, y=218..346).
  // Split diagonally by a smooth curved boundary showing Prefill receding as Decode expands!
  const dynW = xDyn1 - xDyn0;
  const dynY = 218;
  const dynH = 128;
  if (dynOn > 0.01) {
    // Upper-left Prefill polygon (P.cyan -> P.bg)
    g.poly(
      [
        [xDyn0, dynY],
        [xDyn1, dynY],
        [xDyn1, dynY + 34],
        [xDyn0 + dynW * 0.52, dynY + 52],
        [xDyn0, dynY + 96],
      ],
      {fill: P.cyan, fill2: P.bg, line: P.cyan, st: 1.8, a: dynOn, fillAlpha: 0.42, glow: 8 * dynOn},
    );
    // Lower-right Regular Decode polygon (P.green -> P.bg)
    g.poly(
      [
        [xDyn0, dynY + 96],
        [xDyn0 + dynW * 0.52, dynY + 52],
        [xDyn1, dynY + 34],
        [xDyn1, dynY + dynH],
        [xDyn0, dynY + dynH],
      ],
      {fill: P.green, fill2: P.bg, line: P.green, st: 1.8, a: dynOn, fillAlpha: 0.42, glow: 8 * dynOn},
    );
    ink(g, 'Dynamic Prefill · 动态预填充', xDyn0 + dynW * 0.34, dynY + 26, 21, dynOn, P.white, 'center', 'anchor', 700);
    ink(g, 'Regular Decode · 热切换解码', xDyn0 + dynW * 0.66, dynY + 96, 21, dynOn, P.white, 'center', 'anchor', 700);
  }

  // Early straggler routing ribbon -> Fast MegaEngine (Row B, y=370..456).
  const fastEarlyX0 = xDyn0 + 188;
  glassBar(g, [fastEarlyX0, 372, xDyn1 - fastEarlyX0, 84], P.gold, earlyFastOn, {
    label: 'Fast MegaEngine',
    sub: '早期长尾路由',
    size: 22,
    subSize: 20,
    glow: 10 * earlyFastOn,
  });
  const routeCurve = vPath([xDyn0 + 230, 346], [fastEarlyX0 + 82, 372]);
  g.path(routeCurve, P.gold, 2.4, earlyFastOn * 0.9, false, false, 6);
  packet(g, routeCurve, cycle(f, 58, 0), P.gold, earlyFastOn, 5);

  // (3) Semi-Async Phase Bracket & Bars (xSemi0..xSemi1).
  g.line([xSemi0, 198, xSemi1, 198], P.purple, 2.2, semiOn);
  ink(g, 'Semi-Async Overlap · 半异步重叠阶段', (xSemi0 + xSemi1) / 2, 186, 21, semiOn, P.purple, 'center', 'anchor', 700);

  glassBar(g, [xSemi0, 218, xSemi1 - xSemi0, 128], P.purple, trainerOn, {
    label: 'Trainer · 梯度更新',
    sub: 'Primary Pool Flips to Training',
    size: 25,
    subSize: 20,
    glow: 12 * trainerOn,
  });

  glassBar(g, [xSemi0, 372, xSemi1 - xSemi0, 84], P.gold, Math.max(earlyFastOn * 0.4, kvMigOn), {
    label: 'Fast MegaEngine · 拖尾冲线',
    sub: 'Direct KV Migration · 零重填直迁',
    size: 22,
    subSize: 20,
    glow: 12 * kvMigOn,
  });

  // Direct KV Migration arrow bridging Rollout -> Semi-Async Fast Lane.
  const kvArrow: XY[] = [
    [xDyn1, 414],
    [xSemi0, 414],
  ];
  g.line([xDyn1, 414, xSemi0, 414], P.gold, 3, kvMigOn, true, false, false, 10);
  packet(g, kvArrow, cycle(f, 44, 0), P.white, kvMigOn, 4.5);

  // Per-segment policy version & behavior log-prob badge cleanly below Row B (y=498).
  if (verOn > 0.01) {
    glassPanel(g, [xSemi0, 478, xSemi1 - xSemi0, 56], P.gold, verOn, {
      fillA: 0.22,
      line: P.gold,
      st: 1.5,
      glow: 6 * verOn,
      main: false,
    });
    ink(g, 'Per-Segment Version &', xSemi0 + 258, 506, 21, verOn, P.white, 'right', 'anchor');
    // write: ramp(f, 1610, 48) finishes at 1658 (< stableFrame 1884!).
    tex(g, '\\log \\pi_{\\text{beh}}', xSemi0 + 278, 506, 24, {
      a: verOn,
      color: P.gold,
      align: 'left',
      write: ramp(f, 1610, 48),
    });
  }

  // (4) Weight Sync (WS) vertical endcap (xWs0..xWs1).
  glassBar(g, [xWs0, 218, xWs1 - xWs0, 238], P.lightCyan, wsOn, {
    label: 'WS',
    sub: '权重同步',
    size: 26,
    subSize: 20,
    glow: 12 * wsOn,
  });

  // ── TRACK 2: OPD Parallel Overlay (y = 576 .. 738) ──
  ink(g, 'OPD Overlay', 100, 622, 24, opdOn, P.magenta, 'left', 'anchor', 700);
  ink(g, '多师蒸馏并行轨', 100, 656, 20, opdOn * 0.85, P.gloss, 'left');
  ink(g, 'Expert Nodes', 268, 688, 20, opdOn * 0.85, P.magenta, 'right');

  g.rect([X0, 582, TW, 148], P.axis, 1.2, Math.max(axisOn * 0.28, opdOn * 0.45), true);

  // Completed rollout trajectories feeding down into OPD Expert Scoring.
  const feed1 = vPath([xDyn0 + 170, 346], [xDyn0 + 170, 598]);
  const feed2 = vPath([xDyn0 + 420, 456], [xDyn0 + 420, 598]);
  g.path(feed1, P.magenta, 2, opdScoreOn * 0.68, false, true);
  g.path(feed2, P.magenta, 2, opdScoreOn * 0.68, false, true);
  packet(g, feed1, cycle(f, 80, 0.1), P.magenta, opdScoreOn, 5);
  packet(g, feed2, cycle(f, 80, 0.6), P.magenta, opdScoreOn, 5);

  glassBar(g, [xDyn0, 598, xDyn1 - xDyn0, 114], P.magenta, opdScoreOn, {
    label: 'OPD Parallel Expert Scoring',
    sub: '专家节点并行打分已完成轨迹',
    size: 24,
    subSize: 20,
    glow: 10 * opdScoreOn,
  });

  glassBar(g, [xSemi0, 598, xSemi1 - xSemi0, 114], P.magenta, opdHostOn, {
    label: 'Expert Nodes: Residual Straggler Lane',
    sub: '训练期兼任残余拖尾快车道',
    size: 23,
    subSize: 20,
    glow: 10 * opdHostOn,
  });
  // Gold accent trim on residual straggler lane showing shared fast-lane duty.
  g.rect([xSemi0 + 4, 602, xSemi1 - xSemi0 - 8, 106], P.gold, 1.6, opdHostOn * 0.75, false, true);

  glassBar(g, [xWs0, 598, xWs1 - xWs0, 114], P.lightCyan, opdOn * wsOn, {
    label: 'WS',
    sub: '同步',
    size: 24,
    subSize: 20,
    glow: 8 * opdOn,
  });

  // Bottom summary legend pills (y = 776 .. 838, safely <= 890).
  const pills = [
    {x: 286, w: 460, c: P.cyan, a: reprefillOn, txt: '1. KV Invalidate → All-Prefill Reprefill'},
    {x: 786, w: 490, c: P.gold, a: semiOn, txt: '2. Dynamic P/D + Fast Lane Semi-Async'},
    {x: 1316, w: 490, c: P.magenta, a: opdOn, txt: '3. OPD Parallel Scoring + Straggler Host'},
  ] as const;
  pills.forEach((p) => {
    glassPanel(g, [p.x, 774, p.w, 56], p.c, Math.max(axisOn * 0.28, p.a), {
      fillA: 0.22,
      line: p.c,
      st: 1.4,
      glow: 0,
      main: false,
    });
    ink(g, p.txt, p.x + p.w / 2, 802, 20, Math.max(axisOn * 0.35, p.a), P.white);
  });
};
