// Act 5 · Scenes 9–12: AFlow Zero-Intrusion Gateway, AFlow 3-Tier 3D Architecture, Forge+AFlow Ring Recap, Infra-to-Benchmarks Bridge.
// Refined 3Blue1Brown Cinema: smooth adjacent-hue gradients, 3D dual-tone facets, restrained focal hero dot glow (glow=0 on rect/text).
import {drawCurve3D, drawGrid3D, drawSurface3D, makeCam3D, type Vec3} from '../../cinema3d';
import {
  Clock,
  P,
  Stage,
  arc,
  clamp,
  col,
  cycle,
  dimTo,
  down,
  gradPair,
  hPath,
  ink,
  matteRect,
  matteStream,
  mix,
  mono,
  ramp,
  span,
  spotWin,
  surroundRect,
  tex,
  type Ink,
  type XY,
} from './kit';

// ── Scene 9: AFlow Zero-Intrusion Inference Gateway (2513f, stableFrames: [1187, 2136]) ──
export function aflowZeroIntrusionGateway(g: Stage, b: Clock) {
  const f = b.frame;
  const end = b.row.frames;
  const a = b.intro(0.45) * down(f, end, 26);
  if (a <= 0.002) return;

  // Word frames: 276 "external agent frameworks", 582 "gateway-level decoupling",
  // 900 "Inference Gateway", 1206 "IDs", 1272 "log-probabilities", 1404 "metadata",
  // 1572 "untouched", 1722 "parameters", 2052 "turns", 2148 "compactions", 2250 "utility calls", 2394 "gradient masking"
  const leftIn = ramp(f, 80, 36);
  const gwIn = ramp(f, 580, 42);
  const bindIn = ramp(f, 1080, 42);
  const tracksIn = ramp(f, 1890, 42);

  // Top centered gateway decoupling mapping (floating cleanly on #000000)
  tex(
    g,
    `\\text{Black-Box Harness}\\;\\xrightarrow{\\;${col(P.gold, '\\text{Inference Gateway}')}\\;}\\;\\bigl(${col(P.cyan, 'x_{1:T}')},\\;${col(P.gold, '\\log\\pi_{\\mathrm{old}}')},\\;${col(P.green, '\\text{mask}\\in\\{0,1\\}')}\\bigr)`,
    960,
    82,
    29,
    {a},
  );

  // ── One Crisp Vertical Dashed Boundary Line (x = 760, y = 175..810) ──
  const gwX = 760;
  const gwVis = mix(0.28, 1, gwIn);
  g.line([gwX, 195, gwX, 795], P.gold, 2.2, a * leftIn * gwVis, false, true, true);
  ink(g, 'Inference Gateway', gwX, 166, 23, a * leftIn * gwVis, P.gold, 'center', 'anchor', 700);
  ink(g, 'OpenAI / Anthropic 兼容边界', gwX, 822, 20, a * leftIn * gwVis, P.gloss);

  // ── Left of Boundary: 4 Unmodified Black-Box Agent Harnesses (x: 140..475) ──
  const harnesses: readonly [string, Ink][] = [
    ['Claude Code', P.cyan],
    ['Codex', P.blue],
    ['OpenCode', P.lightCyan],
    ['MiniMax Code', P.purple],
  ];
  const hX = 145;
  const hW = 290;
  const hH = 74;
  const hYs = [240, 372, 504, 636];

  ink(g, '0 Source Edits · 黑盒源码零修改', hX + hW / 2, 204, 21, a * ramp(f, 240, 36), P.gloss);

  harnesses.forEach(([name, colH], i) => {
    const enter = ramp(f, 120 + i * 55, 32);
    const ha = a * leftIn * enter;
    if (ha <= 0.004) return;
    const hy = hYs[i];
    const [hc1, hc2] = colH === P.lightCyan ? [P.blue, P.green] : gradPair(colH);
    // Crisp dark backing + subtle jewel adjacent-hue gradient wash + 1.4px bright border (razor-sharp white text!)
    matteRect(g, [hX, hy, hW, hH], P.bg, ha, {fillA: 0.94, line: undefined, st: 0, main: false});
    matteRect(g, [hX, hy, hW, hH], hc1, ha, {fill2: hc2, fillA: 0.28, line: colH, st: 1.4, main: true});
    ink(g, name, hX + hW / 2, hy + hH / 2, 24, ha, P.white, 'center', 'anchor', 700);

    // Clean horizontal stream crossing right through the gateway boundary
    const cy = hy + hH / 2;
    const crossPath = hPath([hX + hW, cy], [gwX, cy], 16);
    g.path(crossPath, colH, 1.8, ha * 0.72);
    // Restrained focal hero glow ONLY on primary lead harness stream (i === 0, count = 1)
    matteStream(g, f, 300 + i * 30, crossPath, 88, i === 0 ? 1 : 2, colH, ha * 0.92, i === 0 ? 5.2 : 4.6, i === 0 ? 6 : 0);
    // Crisp binding dot right on the boundary line
    g.dot(gwX, cy, 5.5, P.gold, ha * gwVis);
  });

  // Boundary metadata bindings (floating cleanly beside x = 760, zero box clutter)
  if (bindIn > 0.004) {
    const b1 = ramp(f, 1120, 32);
    const b2 = ramp(f, 1245, 32);
    const b3 = ramp(f, 1365, 32);
    const b4 = ramp(f, 1650, 32);
    mono(g, 'Token IDs', gwX + 20, 224, 20, a * b1, P.cyan, 'left');
    tex(g, col(P.gold, '\\log\\pi_{\\mathrm{old}}'), gwX + 20, 336, 22, {a: a * b2, align: 'left'});
    mono(g, 'Metadata', gwX + 20, 622, 20, a * b3, P.purple, 'left');
    mono(g, 'Budget / Session', gwX + 20, 742, 20, a * b4, P.gloss, 'left');
  }

  // ── Right of Boundary: 3 Color-Coded Selective Gradient Mask Tracks (x: 1030..1780) ──
  type MaskTrack = {
    en: string;
    zh: string;
    maskTex: string;
    color: Ink;
    y: number;
    hollow?: boolean;
    spot: number;
    enterF: number;
  };
  const allOn = span(f, 2320, 2400);
  const tracks: readonly MaskTrack[] = [
    {
      en: 'Main Dialogue Turns',
      zh: '主对话轮次',
      maskTex: '\\mathrm{mask} = 1',
      color: P.green,
      y: 256,
      spot: clamp(spotWin(f, 1985, 2040, 2110, 2165) + allOn),
      enterF: 1940,
    },
    {
      en: 'Context Compactions',
      zh: '上下文压缩',
      maskTex: '\\mathrm{mask} \\in \\{0,1\\}',
      color: P.gold,
      y: 444,
      spot: clamp(spotWin(f, 2100, 2155, 2220, 2270) + allOn),
      enterF: 2040,
    },
    {
      en: 'Auxiliary Utility Calls',
      zh: '辅助工具调用 屏蔽梯度',
      maskTex: '\\mathrm{mask} = 0',
      color: P.coral,
      y: 632,
      hollow: true,
      spot: clamp(spotWin(f, 2205, 2260, 2330, 2370) + allOn),
      enterF: 2140,
    },
  ];

  const tX = 1045;
  const tW = 720;
  const tH = 74;

  // Faint standby rails before tracks activate (keeps composition balanced at stableFrames[0] = 1187)
  const rightStandby = a * ramp(f, 640, 40) * (1 - tracksIn * 0.72);
  tracks.forEach((tr, idx) => {
    const midY = tr.y + tH / 2;
    const fanPath = hPath([gwX, hYs[idx === 0 ? 0 : idx === 1 ? 1 : 3] + hH / 2], [tX, midY], 24);
    const trEnter = ramp(f, tr.enterF, 36);
    const activeAlpha = a * mix(0.24, dimTo(tr.spot, 0.24), trEnter);

    g.path(fanPath, tr.color, 2.0, Math.max(rightStandby * 0.45, activeAlpha * 0.85), false, !!tr.hollow);
    if (trEnter > 0.1) {
      matteStream(g, f, tr.enterF + 20, fanPath, 76, idx === 0 ? 1 : 2, tr.color, activeAlpha, idx === 0 ? 5.4 : 4.8, idx === 0 ? 6 : 0);
    }

    // Track header & LaTeX mask readout
    ink(g, tr.en, tX, tr.y - 22, 22, Math.max(rightStandby * 0.7, activeAlpha), tr.color, 'left', 'anchor', 700);
    ink(g, tr.zh, tX + 275, tr.y - 22, 20, Math.max(rightStandby * 0.5, activeAlpha * 0.9), P.gloss, 'left', 'gloss');
    tex(g, col(tr.color, tr.maskTex), tX + tW, tr.y - 22, 23, {
      a: Math.max(rightStandby * 0.6, activeAlpha),
      align: 'right',
    });

    // 8 crisp gradient token slots along each track (solid jewel gradient=1, hollow dashed=0)
    const nSlots = 8;
    const sw = (tW - (nSlots - 1) * 10) / nSlots;
    const [tc1, tc2] = gradPair(tr.color);
    for (let s = 0; s < nSlots; s++) {
      const sx = tX + s * (sw + 10);
      const isMasked = tr.hollow || (idx === 1 && s >= 5);
      if (isMasked) {
        g.rect([sx, tr.y, sw, tH], tr.color, 1.3, Math.max(rightStandby * 0.4, activeAlpha * 0.68), true, true);
      } else {
        matteRect(g, [sx, tr.y, sw, tH], tc1, Math.max(rightStandby * 0.35, activeAlpha), {
          fill2: tc2,
          dir: 'y',
          fillA: 0.90,
          line: P.white,
          st: 1.1,
          main: true,
        });
      }
    }
  });
}

// ── Scene 10: AFlow Three-Tier Perspective Architecture (2277f, stableFrames: [1062, 1935]) ──
export function aflowThreeTierArchitecture(g: Stage, b: Clock) {
  const f = b.frame;
  const end = b.row.frames;
  const a = b.intro(0.45) * down(f, end, 26);
  if (a <= 0.002) return;

  // Word frames: 222 "Tier 1", 288 "Task Representation", 552 "AFlow Harbor Uni-Agent",
  // 720 "Tier 2", 780 "Abstraction", 888 "Agent", 1176 "Claude Code...", 1392 "Service",
  // 1734 "Tier 3", 1764 "Runtime", 1998 "stateful sessions", 2112 "dual-agent"
  const allVis = span(f, 2080, 2165);
  const t1Spot = clamp(spotWin(f, 215, 275, 685, 745) + allVis);
  const t2Spot = clamp(spotWin(f, 715, 775, 1690, 1745) + allVis);
  const t3Spot = clamp(spotWin(f, 1720, 1780, 2090, 2145) + allVis);

  const t1A = a * ramp(f, 95, 36) * dimTo(t1Spot, 0.28);
  const t2A = a * ramp(f, 145, 36) * dimTo(t2Spot, 0.28);
  const t3A = a * ramp(f, 195, 36) * dimTo(t3Spot, 0.28);

  // Top centered formula floating directly on #000000
  tex(
    g,
    `\\text{AFlow} = ${col(P.blue, '\\text{Task Representation}')}\\;\\oplus\\;${col(P.gold, '\\text{Agent \\& Service Abstraction}')}\\;\\oplus\\;${col(P.green, '\\text{Stateful Runtime}')}`,
    960,
    82,
    27,
    {a},
  );

  // Enriched Cinema 3D perspective stage (cinema3d.ts dual-tone gradient facets + focal packet dot)
  const cam = makeCam3D({
    yaw: -0.58 + 0.04 * Math.sin(f / 320),
    pitch: 0.42,
    dist: 6.4,
    cx: 505,
    cy: 468,
    scale: 910,
  });

  const drawPlane = (z: number, c1: Ink, c2: Ink, wireCol: Ink, pa: number, gridA: number) => {
    if (pa <= 0.004) return;
    // Painter-sorted dual-tone gradient 3D facet mesh (fill -> fill2 with subtle Lambert shading)
    drawSurface3D(
      g,
      cam,
      (u: number, v: number): Vec3 => [u, v, z],
      [-1.85, 1.85],
      [-1.35, 1.35],
      {
        nu: 6,
        nv: 4,
        color: c1,
        color2: c2,
        wireColor: wireCol,
        wireSt: 0.8,
        a: pa * 0.38,
        shadeStrength: 0.34,
        yMaxScreen: 860,
        main: true,
      },
    );
    drawGrid3D(g, cam, {
      xRange: [-1.85, 1.85],
      yRange: [-1.35, 1.35],
      z,
      stepX: 0.925,
      stepY: 0.675,
      color: wireCol,
      borderColor: wireCol,
      a: pa * gridA * 0.6,
      borderAlpha: pa * 0.95,
      st: 1.05,
      main: true,
    });
  };

  const drawPad3D = (x0: number, x1: number, y0: number, y1: number, z: number, c1: Ink, c2: Ink, pa: number) => {
    if (pa <= 0.004) return;
    const cs: Vec3[] = [
      [x0, y0, z],
      [x1, y0, z],
      [x1, y1, z],
      [x0, y1, z],
    ];
    const pts = cs.map(c => cam.project(c)).filter(p => p.visible).map(p => [p.x, p.y] as XY);
    if (pts.length === 4) {
      g.poly(pts, {fill: c1, fill2: c2, fillAlpha: 0.86, line: P.white, st: 1.2, a: pa, main: false});
    }
  };

  // Painter order: Bottom (z = -0.95) -> Middle (z = 0.0) -> Top (z = +0.95)
  // ── Tier 1 (Bottom): Task Representation ──
  const z1 = -0.95;
  drawPlane(z1, P.blue, P.lightCyan, P.cyan, t1A, 0.28);
  // 3 vibrant dual-tone schema tiles on Tier 1 plane: AFlow, Harbor, Uni-Agent
  drawPad3D(-1.3, -0.55, -0.55, 0.55, z1 + 0.02, P.cyan, P.lightCyan, t1A * ramp(f, 520, 32));
  drawPad3D(-0.38, 0.38, -0.55, 0.55, z1 + 0.02, P.blue, P.lightCyan, t1A * ramp(f, 565, 32));
  drawPad3D(0.55, 1.3, -0.55, 0.55, z1 + 0.02, P.blue, P.green, t1A * ramp(f, 600, 32));

  // Vertical crisp 3D flow arrows Tier 1 -> Tier 2
  const flow12A = a * ramp(f, 680, 38) * dimTo(Math.max(t1Spot, t2Spot), 0.32);
  for (const [vx, vy] of [
    [-0.9, 0],
    [0, 0],
    [0.9, 0],
  ]) {
    const p0 = cam.project([vx, vy, z1 + 0.06]);
    const p1 = cam.project([vx, vy, -0.06]);
    if (p0.visible && p1.visible) {
      g.line([p0.x, p0.y, p1.x, p1.y], P.cyan, 1.8, flow12A, true);
    }
  }

  // ── Tier 2 (Middle): Agent & Service Abstraction ──
  const z2 = 0.0;
  drawPlane(z2, P.gold, P.orange, P.gold, t2A, 0.28);
  // Left zone on Tier 2: Agent primitive (White-Box + 4 external harnesses)
  drawPad3D(-1.35, -0.12, -0.82, 0.82, z2 + 0.02, P.gold, P.orange, t2A * ramp(f, 860, 32));
  // Right zone on Tier 2: Service primitive (Sandboxes, Redis, Composite Rewards)
  drawPad3D(0.12, 1.35, -0.82, 0.82, z2 + 0.02, P.coral, P.orange, t2A * ramp(f, 1365, 32));

  // Vertical crisp 3D flow arrows Tier 2 -> Tier 3
  const flow23A = a * ramp(f, 1680, 38) * dimTo(Math.max(t2Spot, t3Spot), 0.32);
  for (const [vx, vy] of [
    [-0.75, 0],
    [0.75, 0],
  ]) {
    const p0 = cam.project([vx, vy, z2 + 0.06]);
    const p1 = cam.project([vx, vy, 0.89]);
    if (p0.visible && p1.visible) {
      g.line([p0.x, p0.y, p1.x, p1.y], P.gold, 1.8, flow23A, true);
    }
  }

  // ── Tier 3 (Top): Stateful Runtime ──
  const z3 = 0.95;
  drawPlane(z3, P.cyan, P.green, P.green, t3A, 0.28);
  // Projected session cluster & collaborative multi-worker edges on Tier 3 plane
  const sessNodes: readonly Vec3[] = [
    [-1.0, -0.55, z3 + 0.03],
    [-0.25, -0.65, z3 + 0.03],
    [0.65, -0.45, z3 + 0.03],
    [-0.75, 0.50, z3 + 0.03],
    [0.15, 0.55, z3 + 0.03],
    [0.95, 0.45, z3 + 0.03],
  ];
  const sessEdges: readonly [number, number][] = [
    [0, 1],
    [1, 2],
    [3, 4],
    [4, 5],
    [1, 4],
    [2, 5],
  ];
  const topoA = t3A * ramp(f, 1820, 35);
  for (const [u, v] of sessEdges) {
    drawCurve3D(g, cam, [sessNodes[u], sessNodes[v]], P.green, {st: 1.8, a: topoA * 0.85});
  }
  for (const sn of sessNodes) {
    const pr = cam.project(sn);
    if (pr.visible) {
      g.dot(pr.x, pr.y, 7.5, P.green, topoA);
      g.dot(pr.x, pr.y, 2.8, P.white, topoA);
    }
  }

  // Focal moving 3D packet dot (glow = 6) ascending cleanly across Tier 1 -> Tier 2 -> Tier 3
  const pktA = a * ramp(f, 680, 36);
  if (pktA > 0.004) {
    const u = cycle(f - 680, 148);
    const env = clamp(u / 0.08) * clamp((1 - u) / 0.08) * pktA;
    const pkt3: Vec3 = [0, 0, mix(z1 + 0.04, z3 + 0.04, u)];
    const pr = cam.project(pkt3);
    if (pr.visible && env > 0.004) {
      g.dot(pr.x, pr.y, 6.4, P.gold, env, false, 6);
      g.dot(pr.x, pr.y, 2.4, P.white, env);
    }
  }
  // Second focal moving dot (glow = 6) orbiting the Tier 3 multi-worker topology once active
  if (topoA > 0.08 && f >= 1840) {
    const topoPts = [0, 1, 4, 5].map(idx => cam.project(sessNodes[idx])).filter(p => p.visible).map(p => [p.x, p.y] as XY);
    if (topoPts.length >= 2) {
      matteStream(g, f, 1840, topoPts, 96, 1, P.green, topoA, 5.6, 6);
    }
  }

  // ── Right-Side Clean Floating Typography Callouts (ZERO outer card boxes!) ──
  type Callout = {
    z: number;
    y: number;
    title: string;
    zh: string;
    line1: string;
    line2: string;
    color: Ink;
    alpha: number;
  };
  const callouts: readonly Callout[] = [
    {
      z: z3,
      y: 256,
      title: 'Tier 3: Stateful Runtime',
      zh: '有状态长程运行时',
      line1: '1,000s Isolated Long-Horizon Sessions',
      line2: 'Dual-Agent & Multi-Worker Topologies',
      color: P.green,
      alpha: t3A,
    },
    {
      z: z2,
      y: 472,
      title: 'Tier 2: Abstraction',
      zh: '智能体与服务原语抽象',
      line1: 'Agent: White-Box, Claude Code, Codex, OpenCode, MiniMax',
      line2: 'Service: Sandboxes, Redis, Composite Rewards',
      color: P.gold,
      alpha: t2A,
    },
    {
      z: z1,
      y: 688,
      title: 'Tier 1: Task Representation',
      zh: '声明式任务数据层',
      line1: 'Native Declarative Schema Ingestion',
      line2: 'AFlow, Harbor, Uni-Agent Formats',
      color: P.blue,
      alpha: t1A,
    },
  ];

  const textX = 1175;
  for (const c of callouts) {
    const anchor3 = cam.project([1.85, 0.25, c.z]);
    if (anchor3.visible) {
      g.line([anchor3.x + 8, anchor3.y, textX - 24, c.y], c.color, 1.4, c.alpha * 0.72, false, true, true);
      g.dot(anchor3.x + 8, anchor3.y, 4.2, c.color, c.alpha);
    }
    ink(g, c.title, textX, c.y - 24, 26, c.alpha, c.color, 'left', 'anchor', 700);
    ink(g, c.zh, textX, c.y + 8, 20, c.alpha * 0.9, P.gloss, 'left', 'gloss');
    ink(g, c.line1, textX, c.y + 38, 20, c.alpha, P.white, 'left');
    ink(g, c.line2, textX, c.y + 66, 20, c.alpha * 0.86, P.gloss, 'left', 'gloss');
  }
}

// ── Scene 11: Forge + AFlow Full-Stack 8-Mechanism Ring Recap (2056f, stableFrames: [947, 1747]) ──
export function forgeFullStackRecap(g: Stage, b: Clock) {
  const f = b.frame;
  const end = b.row.frames;
  const a = b.intro(0.45) * down(f, end, 26);
  if (a <= 0.002) return;

  // Word frames: 390 "session tracker", 642 "+51%", 804 "Fast MegaEngine", 930 "68%",
  // 1044 "Delta hot-switching", 1200 "10s", 1236 "Tree-MSA", 1368 "EPLB",
  // 1476 "RAR", 1560 "Shared Vision", 1848 "7-second HBM recovery"
  const ringIn = ramp(f, 0, 26);
  const finale = span(f, 1895, 1980);

  const cx = 960;
  const cy = 462;
  const rx = 490; // spans x: 470..1450 (51% width -> safely inside [48%, 92%])
  const ry = 258; // spans y: 204..720 (58% height -> safely inside [38%, 86%])

  // Quiet elliptical orbit track directly on #000000
  const orbitPts: XY[] = Array.from({length: 97}, (_, i) => {
    const q = (i / 96) * Math.PI * 2;
    return [cx + rx * Math.cos(q), cy + ry * Math.sin(q)];
  });
  g.path(orbitPts, P.axis, 1.2, a * ringIn * 0.36, true);
  // Restrained focal orbiting golden dot (glow = 6) circulating around the full-stack ring
  matteStream(g, f, 260, orbitPts, 240, 1, P.gold, a * ringIn * 0.9, 5.4, 6);

  // Central Hub: Forge + AFlow (deep black base + subtle warm gold->orange jewel sheen + crisp gold rim)
  const hubPts = arc(cx, cy, 98, 0, Math.PI * 2, 60);
  g.poly(hubPts, {fill: P.bg, fillAlpha: 1, line: undefined, st: 0, a: a * ringIn, main: false});
  g.poly(hubPts, {fill: P.gold, fill2: P.orange, fillAlpha: 0.14, line: P.gold, st: 2.0, a: a * ringIn, main: true});
  const innerHub = arc(cx, cy, 86, 0, Math.PI * 2, 48);
  g.path(innerHub, P.axis, 1.0, a * ringIn * 0.45);
  ink(g, 'Forge + AFlow', cx, cy - 16, 26, a * ringIn, P.gold, 'center', 'anchor', 700);
  ink(g, '全栈 RL 闭环', cx, cy + 20, 21, a * ringIn, P.white);

  type Spoke = {
    name: string;
    metric: string;
    angle: number;
    color: Ink;
    s0: number;
    e0: number;
  };
  const spokes: readonly Spoke[] = [
    {name: 'Predictive EPD', metric: '+51% Rollout', angle: -Math.PI / 2, color: P.cyan, s0: 320, e0: 735},
    {name: 'Fast MegaEngine', metric: '-68% P99', angle: -Math.PI / 4, color: P.blue, s0: 735, e0: 965},
    {name: 'Delta Hot-Swap', metric: '< 10 s', angle: 0, color: P.gold, s0: 965, e0: 1225},
    {name: 'Tree-MSA', metric: 'Exact Grad', angle: Math.PI / 4, color: P.lightCyan, s0: 1225, e0: 1315},
    {name: 'Rollout EPLB', metric: '+18% Decode', angle: Math.PI / 2, color: P.purple, s0: 1315, e0: 1400},
    {name: 'DSpark RAR', metric: '4.4–4.6 EAL', angle: (3 * Math.PI) / 4, color: P.green, s0: 1400, e0: 1525},
    {name: 'Shared ViT', metric: '+4.6% MM', angle: Math.PI, color: P.orange, s0: 1525, e0: 1765},
    {name: 'HBM Recovery', metric: '~7 s Reclaim', angle: -(3 * Math.PI) / 4, color: P.coral, s0: 1765, e0: 1930},
  ];

  // Slow graceful angular drift (+0.04 rad over scene) so the ring feels subtly alive without crowding
  const drift = 0.03 * Math.sin(f / 460);

  spokes.forEach((sp, idx) => {
    const enter = ramp(f, 110 + idx * 24, 30);
    const active = clamp(spotWin(f, sp.s0, sp.s0 + 38, sp.e0, sp.e0 + 42) + finale);
    // Before first spotlight (f < 320), keep all 8 gently visible at 0.72; once tour begins, spotlight-dim inactive to 0.24!
    const tourOn = span(f, 300, 360);
    const sa = a * ringIn * enter * mix(0.75, dimTo(active, 0.24), tourOn);
    if (sa <= 0.004) return;

    const ang = sp.angle + drift;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    const nx = cx + rx * cosA;
    const ny = cy + ry * sinA;
    const hx = cx + 104 * cosA;
    const hy = cy + 104 * sinA;

    // Crisp radial spoke connecting central hub to satellite node
    g.line([hx, hy, nx, ny], sp.color, mix(1.3, 2.4, active), sa * mix(0.55, 0.95, active));
    if (active > 0.25) {
      const isHeroSpoke = finale < 0.05;
      matteStream(g, f, sp.s0, [[hx, hy], [nx, ny]], 54, 1, sp.color, sa * active, 4.8, isHeroSpoke ? 6 : 0);
    }

    // Jewel dual-tone gradient satellite node
    const nodeR = mix(20, 25, active);
    const [nc1, nc2] = gradPair(sp.color);
    g.poly(arc(nx, ny, nodeR, 0, Math.PI * 2, 32), {
      fill: nc1,
      fill2: nc2,
      fillAlpha: 0.90,
      line: P.white,
      st: 1.35,
      a: sa,
      main: true,
    });
    mono(g, String(idx + 1), nx, ny, 20, sa, P.bg);

    // Clean outward-aligned typography (ZERO overlapping, strictly inside x: 60..1860, y: 75..855)
    let lx = nx;
    let ly = ny;
    let align: 'left' | 'center' | 'right' = 'center';
    if (idx === 0) {
      // Top
      lx = nx;
      ly = ny - 64;
      align = 'center';
    } else if (idx === 4) {
      // Bottom
      lx = nx;
      ly = ny + 48;
      align = 'center';
    } else if (cosA > 0.25) {
      // Right hemisphere
      lx = nx + 38;
      ly = ny - 12;
      align = 'left';
    } else {
      // Left hemisphere
      lx = nx - 38;
      ly = ny - 12;
      align = 'right';
    }

    ink(g, sp.name, lx, ly, 23, sa, P.white, align, 'anchor', 700);
    ink(g, sp.metric, lx, ly + 28, 22, sa, sp.color, align, 'number', 700);
  });
}

// ── Scene 12: Post-Training Engine Converging into 30 Benchmarks (1962f, stableFrames: [934, 1668]) ──
// Pure causal visual continuity with zero chapter meta-text.
export function infraToBenchmarksBridge(g: Stage, b: Clock) {
  const f = b.frame;
  const end = b.row.frames;
  const a = b.intro(0.45) * down(f, end, 26);
  if (a <= 0.002) return;

  // Word frames: 204 "MSynth and Mill", 396 "28 specialists", 708 "adaptive MOPD",
  // 942 "momentum", 1056 "Forge", 1464 "MiniMax-M4", 1590 "30 standardized benchmarks",
  // 1734 "open-weight peers", 1848 "proprietary frontier"
  const convergeAll = span(f, 1215, 1340);
  const ckptIn = ramp(f, 1260, 42);
  const benchIn = span(f, 1490, 1650);

  // ── Left: 4 Clean Parallel Matte Post-Training Streams (x: 135..510, y: 205..695) ──
  type StreamSpec = {
    name: string;
    sub: string;
    color: Ink;
    y: number;
    s0: number;
    e0: number;
  };
  const streams: readonly StreamSpec[] = [
    {name: 'MSynth + Mill', sub: 'Verifiable Tasks · 任务合成', color: P.cyan, y: 215, s0: 185, e0: 385},
    {name: '28 Specialists', sub: 'FP4 CISPO + Joint Penalty', color: P.gold, y: 365, s0: 385, e0: 695},
    {name: 'Adaptive MOPD', sub: 'Muon + Staged Horizons', color: P.purple, y: 515, s0: 695, e0: 1015},
    {name: 'Forge + AFlow', sub: 'Full-Stack RL Infra', color: P.green, y: 665, s0: 1015, e0: 1215},
  ];

  const sX = 135;
  const sW = 365;
  const sH = 78;
  const mX = 790;
  const mY = 398;
  const mW = 290;
  const mH = 112;
  const tourOn = span(f, 175, 225);

  streams.forEach((st, i) => {
    const enter = ramp(f, 70 + i * 32, 32);
    const active = clamp(spotWin(f, st.s0, st.s0 + 36, st.e0, st.e0 + 42) + convergeAll);
    const sa = a * enter * mix(0.65, dimTo(active, 0.30), tourOn);
    if (sa <= 0.004) return;

    const [sc1, sc2] = gradPair(st.color);
    matteRect(g, [sX, st.y, sW, sH], sc1, sa, {
      fill2: sc2,
      dir: 'x',
      fillA: 0.90,
      line: P.white,
      st: 1.3,
      main: true,
    });
    ink(g, st.name, sX + sW / 2, st.y + 27, 23, sa, P.bg, 'center', 'anchor', 700);
    ink(g, st.sub, sX + sW / 2, st.y + 56, 20, sa, P.bg);

    // Smooth converging cubic path into the unified MiniMax-M4 checkpoint tile
    const p0: XY = [sX + sW, st.y + sH / 2];
    const p1: XY = [mX, mY + mH * (0.22 + i * 0.185)];
    const curve = hPath(p0, p1, 28);
    g.path(curve, st.color, mix(1.6, 2.6, active), sa * 0.88);
    if (active > 0.2) {
      const heroGlow = convergeAll < 0.05 ? 6 : i === 3 ? 6 : 0;
      matteStream(g, f, st.s0, curve, 76, heroGlow > 0 ? 1 : 2, st.color, sa * active, 5.2, heroGlow);
    }
  });

  // ── Center: Unified MiniMax-M4 Checkpoint Tile (x: 790..1080, y: 398..510) ──
  const ckptVis = mix(0.42, 1, ckptIn);
  const ckptA = a * ckptVis;
  matteRect(g, [mX, mY, mW, mH], P.bg, ckptA, {fillA: 0.94, line: undefined, st: 0, main: false});
  matteRect(g, [mX, mY, mW, mH], P.gold, ckptA, {fill2: P.orange, fillA: 0.14, line: P.white, st: 1.8, main: true});
  surroundRect(g, [mX + 6, mY + 6, mW - 12, mH - 12], P.gold, ckptA * 0.9, {st: 1.3});
  ink(g, 'MiniMax-M4', mX + mW / 2, mY + 42, 30, ckptA, P.white, 'center', 'anchor', 700);
  ink(g, 'Unified Checkpoint · 统一权重', mX + mW / 2, mY + 80, 20, ckptA, P.gold);

  // ── Right: 30 Quiet Standardized Benchmark Tick Marks (5 Domains × 6 Ticks, x: 1320..1785) ──
  const domains: readonly [string, Ink][] = [
    ['Code', P.cyan],
    ['Math', P.gold],
    ['Agent', P.green],
    ['Vision', P.orange],
    ['General', P.purple],
  ];
  const bX0 = 1340;
  const bX1 = 1775;
  const bYs = [242, 348, 454, 560, 666];
  const benchVis = a * mix(0.20, 1, benchIn) * ramp(f, 180, 40);

  if (benchIn > 0.01) {
    ink(g, '30 Benchmarks', (bX0 + bX1) * 0.5, 166, 30, a * benchIn, P.white, 'center', 'number', 700);
    ink(g, '30 项标准基准检验', (bX0 + bX1) * 0.5, 200, 20, a * benchIn, P.gloss);
  }

  domains.forEach(([dom, colD], row) => {
    const ry = bYs[row];
    const fan = hPath([mX + mW, mY + mH / 2], [bX0 - 110, ry], 24);
    g.path(fan, colD, 1.4, benchVis * 0.62);
    if (benchIn > 0.15) {
      matteStream(g, f, 1510 + row * 18, fan, 80, 1, colD, a * benchIn * 0.88, row === 2 ? 5.2 : 4.4, row === 2 ? 6 : 0);
    }

    // Quiet domain label & horizontal rail
    ink(g, dom, bX0 - 20, ry, 21, benchVis, colD, 'right', 'anchor', 700);
    g.line([bX0, ry, bX1, ry], P.axis, 1.1, benchVis * 0.55, false, true);

    // 6 crisp jewel gradient vertical benchmark tick marks along each domain rail (5 × 6 = 30!)
    const [dc1, dc2] = gradPair(colD);
    for (let k = 0; k < 6; k++) {
      const tx = mix(bX0 + 24, bX1 - 24, k / 5);
      const tickWave = ramp(f, 1505 + (row * 6 + k) * 9, 24);
      const tH = mix(10, 32, tickWave);
      matteRect(g, [tx - 5, ry - tH / 2, 10, tH], dc1, benchVis * mix(0.35, 1, tickWave), {
        fill2: dc2,
        dir: 'y',
        fillA: 0.92,
        line: P.white,
        st: 1.0,
        main: true,
      });
    }
  });

  // Quiet empirical comparison footer (pure causal handoff, zero meta-text)
  const peerA = a * ramp(f, 1710, 38);
  if (peerA > 0.004) {
    ink(g, 'Open-Weight Peers  vs  Proprietary Frontier', (bX0 + bX1) * 0.5, 742, 21, peerA, P.white);
    ink(g, '开源与闭源同台直面检验', (bX0 + bX1) * 0.5, 774, 20, peerA, P.gloss);
  }
}
