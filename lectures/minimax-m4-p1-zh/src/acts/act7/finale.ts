// Act 7 · Scenes s11–s12 (Part 1 Full-Stack Synthesis & Bridge to Part 2 RL Scaling).
// Refined 3B1B Cinema v3: luminous adjacent-hue gradients & focal RL frontier tip on #000000 black.
// Strictly glow = 0 on all rect & text; zero glass cards, zero "Act N".
import {
  P,
  arc,
  at,
  bezPts,
  clamp,
  col,
  dimTo,
  gridH,
  ink,
  lume,
  mix,
  on,
  stream,
  surround,
  tex,
  trace,
  type Scene,
  type XY,
} from './kit';

// ── s11: Part 1 Full-Stack Co-Design Causal Chain ──────────────────────────
export const synthesis: Scene = (g, b) => {
  const f = b.frame;
  const intro = b.intro(0.5);
  const pChain = on(b, 'chain', 34);
  const pSil = on(b, 'silicon', 34);
  const pHbm = on(b, 'hbm', 28);
  const pFp4 = on(b, 'fp4', 28);
  const pKv = on(b, 'kv', 30);
  const pBlock = on(b, 'block', 30);
  const pBack = on(b, 'backward', 30);
  const pMuon = on(b, 'muon', 30);
  const pSparse = on(b, 'sparse', 30);
  const pFlash = on(b, 'flash', 30);
  const pPower = on(b, 'power', 30);
  const pReady = on(b, 'ready', 42);
  const pTotal = on(b, 'total', 30);
  const pActive = on(b, 'active', 30);
  const pCtx = on(b, 'context', 30);

  // Subtle serene synthesis breath as MiniMax-M4 locks into place
  if (pReady > 0.005) {
    g.camera(mix(1, 1.012, pReady), 0, 0, [960, 480]);
  }

  // Gentle 3B1B tier spotlight progression -> full luminous harmony on pReady
  const tier1Focus = dimTo(clamp(1 - pKv * 0.45 + pReady * 0.45), 0.55);
  const tier2Focus = dimTo(clamp(0.4 + pKv * 0.6 - pMuon * 0.45 + pReady * 0.45), 0.55);
  const tier3Focus = dimTo(clamp(0.4 + pMuon * 0.6 - pReady * 0.15 + pReady * 0.15), 0.55);

  // Top centered mathematical thesis floating cleanly on pure black
  tex(
    g,
    `${col(P.coral, '\\text{Silicon Constraints}')} \\;\\longrightarrow\\; ${col(P.cyan, '\\text{Math \\& Systems}')} \\;\\longrightarrow\\; ${col(P.gold, '\\text{MiniMax-M4 Base}')}`,
    960,
    82,
    33,
    {a: clamp(0.45 * intro + 0.55 * pChain), color: P.white},
  );
  ink(g, '第 1 至第 5 章全栈因果长链', 960, 128, 21, intro * 0.85, P.gloss, 'center', 'gloss');

  // Column X anchors (4 open floating tiers, zero enclosing cards)
  const c1x = 145;
  const c1w = 225;
  const c2x = 490;
  const c2w = 325;
  const c3x = 945;
  const c3w = 380;
  const c4x = 1465;
  const c4w = 315;

  // Quiet column header captions floating directly on black
  ink(g, 'Silicon Physics', c1x + c1w * 0.5, 184, 20, clamp(0.35 * intro + 0.65 * pSil) * 0.82 * tier1Focus, P.coral);
  ink(g, 'Attention & Kernels', c2x + c2w * 0.5, 184, 20, clamp(0.25 * intro + 0.75 * pKv) * 0.82 * tier2Focus, P.cyan);
  ink(g, 'Training & Serving', c3x + c3w * 0.5, 184, 20, clamp(0.25 * intro + 0.75 * pMuon) * 0.82 * tier3Focus, P.green);
  ink(g, 'Cold-Start Engine', c4x + c4w * 0.5, 184, 20, clamp(0.25 * intro + 0.75 * pReady) * 0.9, P.gold);

  // Column 1: 3 Silicon Constraints (luminous coral -> orange gradient)
  const col1 = [
    {y: 255, title: '0.50× HBM', sub: '显存带宽约束', a: clamp(0.32 * intro + 0.68 * pHbm) * tier1Focus},
    {y: 445, title: '0.13× FP4', sub: '峰值算力约束', a: clamp(0.32 * intro + 0.68 * pFp4) * tier1Focus},
    {y: 635, title: 'Power Wall', sub: '芯片功耗墙', a: clamp(0.32 * intro + 0.68 * pSil) * tier1Focus},
  ];
  for (const n of col1) {
    lume(g, [c1x, n.y, c1w, 92], P.coral, P.orange, n.a, {dir: 'x', line: P.coral, st: 1.2, fillAlpha: 0.86});
    ink(g, n.title, c1x + c1w * 0.5, n.y + 34, 25, n.a, P.white, 'center', 'number', 700);
    ink(g, n.sub, c1x + c1w * 0.5, n.y + 66, 20, n.a * 0.9, P.white, 'center', 'gloss');
  }

  // Column 2: 3 Attention & Kernel Foundations (luminous blue -> cyan / lightCyan gradients)
  const col2 = [
    {y: 245, title: 'Shared-KV (192-D)', sub: '去旋转共享键值', c1: P.blue, c2: P.lightCyan, ln: P.lightCyan, a: clamp(0.2 * intro + 0.8 * pKv) * tier2Focus},
    {y: 445, title: '16-Token = 4 KiB', sub: '精确对齐 SSD 物理页', c1: P.blue, c2: P.cyan, ln: P.cyan, a: clamp(0.2 * intro + 0.8 * pBlock) * tier2Focus},
    {y: 645, title: '8× Q-Outer / 8.00×', sub: '反向与解码核加速', c1: P.cyan, c2: P.lightCyan, ln: P.white, a: clamp(0.2 * intro + 0.8 * pBack) * tier2Focus},
  ];
  for (const n of col2) {
    lume(g, [c2x, n.y, c2w, 94], n.c1, n.c2, n.a, {dir: 'x', line: n.ln, st: 1.2, fillAlpha: 0.88});
    ink(g, n.title, c2x + c2w * 0.5, n.y + 34, 23, n.a, P.bg, 'center', 'anchor', 700);
    ink(g, n.sub, c2x + c2w * 0.5, n.y + 66, 20, n.a, P.bg, 'center', 'gloss', 700);
  }

  // Column 3: 4 Training & Serving Systems (rich adjacent-hue gradients)
  const col3 = [
    {y: 225, title: '10-Step Muon + Block EC', sub: '优化与块级视觉路由', c1: P.purple, c2: P.magenta, ln: P.purple, dark: false, a: clamp(0.18 * intro + 0.82 * pMuon) * tier3Focus},
    {y: 372, title: 'MagiSparse + MGraph', sub: 'KL 预取与稀疏诊断', c1: P.blue, c2: P.lightCyan, ln: P.lightCyan, dark: true, a: clamp(0.18 * intro + 0.82 * pSparse) * tier3Focus},
    {y: 519, title: 'MFlashKV + EP16 AFD', sub: '零轮询存储与解耦服务', c1: P.cyan, c2: P.green, ln: P.green, dark: true, a: clamp(0.18 * intro + 0.82 * pFlash) * tier3Focus},
    {y: 666, title: 'Power-Aware + 136 Kernels', sub: '功耗调优与持久巨核链', c1: P.gold, c2: P.orange, ln: P.gold, dark: true, a: clamp(0.18 * intro + 0.82 * pPower) * tier3Focus},
  ];
  for (const n of col3) {
    lume(g, [c3x, n.y, c3w, 90], n.c1, n.c2, n.a, {dir: 'x', line: n.ln, st: 1.2, fillAlpha: 0.88});
    const inkC = n.dark ? P.bg : P.white;
    ink(g, n.title, c3x + c3w * 0.5, n.y + 32, 22, n.a, inkC, 'center', 'anchor', 700);
    ink(g, n.sub, c3x + c3w * 0.5, n.y + 64, 20, n.a, inkC, 'center', 'gloss', 700);
  }

  // Clean cubic Bézier causal filaments linking Col 1 -> Col 2 -> Col 3 -> Col 4
  const c1to2: Array<[number, number, number]> = [
    [0, 0, pKv],
    [0, 1, pBlock],
    [1, 2, pBack],
    [2, 2, pBack],
  ];
  for (const [i, j, prog] of c1to2) {
    const p0: XY = [c1x + c1w + 4, col1[i].y + 46];
    const p1: XY = [c2x - 6, col2[j].y + 47];
    const pts = bezPts(p0, [mix(p0[0], p1[0], 0.5), p0[1]], [mix(p0[0], p1[0], 0.5), p1[1]], p1, 24);
    g.path(trace(pts, clamp(0.2 * intro + 0.8 * prog)), P.axis, 1.8, clamp(0.25 * intro + 0.75 * prog) * 0.78);
    if (prog > 0.15) stream(g, f, at(b, 'kv'), pts, 92 + i * 14, 1, P.gold, prog * 0.85, 4.2);
  }

  const c2to3: Array<[number, number, number]> = [
    [0, 0, pMuon],
    [0, 1, pSparse],
    [1, 2, pFlash],
    [2, 3, pPower],
  ];
  for (const [i, j, prog] of c2to3) {
    const p0: XY = [c2x + c2w + 4, col2[i].y + 47];
    const p1: XY = [c3x - 6, col3[j].y + 45];
    const pts = bezPts(p0, [mix(p0[0], p1[0], 0.5), p0[1]], [mix(p0[0], p1[0], 0.5), p1[1]], p1, 24);
    g.path(trace(pts, clamp(0.15 * intro + 0.85 * prog)), P.axis, 1.8, clamp(0.2 * intro + 0.8 * prog) * 0.78);
    if (prog > 0.15) stream(g, f, at(b, 'muon'), pts, 96 + j * 11, 1, P.cyan, prog * 0.85, 4.2);
  }

  // Converging gold strands from Col 3 into Column 4 Ready Engine
  const readyCenterY = 490;
  for (let i = 0; i < col3.length; i++) {
    const p0: XY = [c3x + c3w + 4, col3[i].y + 45];
    const p1: XY = [c4x - 10, readyCenterY + (i - 1.5) * 32];
    const pts = bezPts(p0, [mix(p0[0], p1[0], 0.55), p0[1]], [mix(p0[0], p1[0], 0.45), p1[1]], p1, 26);
    g.path(trace(pts, clamp(0.15 * intro + 0.85 * pReady)), P.gold, 2.2, clamp(0.18 * intro + 0.82 * pReady) * 0.88);
    if (pReady > 0.1) {
      g.dot(p1[0], p1[1], 3.5, P.gold, pReady * 0.85);
      stream(g, f, at(b, 'ready'), pts, 78 + i * 9, 1, P.gold, pReady * 0.92, 4.8, 5);
    }
  }

  // Column 4: Ready MiniMax-M4 Cold-Start Checkpoint framed by crisp Manim SurroundingRectangle
  const rA = clamp(0.22 * intro + 0.78 * pReady);
  const bx = c4x;
  const by = 335;
  const bw = c4w;
  const bh = 310;
  g.poly(
    [
      [bx, by],
      [bx + bw, by],
      [bx + bw, by + bh],
      [bx, by + bh],
    ],
    {fill: P.gold, fill2: P.bg, a: rA, fillAlpha: 0.08, main: false},
  );
  surround(g, [bx, by, bw, bh], P.gold, rA, 2.0, false, true);
  ink(g, 'MiniMax-M4', bx + bw * 0.5, by + 50, 32, rA, P.gold, 'center', 'anchor', 700);
  g.line([bx + 36, by + 84, bx + bw - 36, by + 84], P.axis, 1.2, rA * 0.65);

  ink(g, '2.74T Total', bx + bw * 0.5, by + 126, 26, rA * clamp(0.35 + 0.65 * pTotal), P.white, 'center', 'number', 700);
  ink(g, '66B Active', bx + bw * 0.5, by + 174, 26, rA * clamp(0.35 + 0.65 * pActive), P.cyan, 'center', 'number', 700);
  ink(g, '1M Context', bx + bw * 0.5, by + 222, 26, rA * clamp(0.35 + 0.65 * pCtx), P.green, 'center', 'number', 700);
  ink(g, '冷启动基座就位', bx + bw * 0.5, by + 272, 21, rA * pReady, P.gloss, 'center', 'gloss');
};

// ── s12: Bridge to Part 2 — Non-Saturating Post-Training RL Scaling ───────
export const bridge: Scene = (g, b) => {
  const f = b.frame;
  const intro = b.intro(0.55);
  const pStart = on(b, 'start', 34);
  const pPart = on(b, 'part', 36);
  const pRl = on(b, 'rl', 38);
  const pSynth = on(b, 'synth', 36);
  const pExp = on(b, 'experts', 36);
  const pCispo = on(b, 'cispo', 30);
  const pMopd = on(b, 'mopd', 36);
  const pBeta = on(b, 'beta', 30);
  const pForge = on(b, 'forge', 36);
  const pTree = on(b, 'tree', 30);
  const pBud = on(b, 'budget', 42);
  const pFin = on(b, 'finance', 30);
  const pCry = on(b, 'crypto', 30);
  const pEda = on(b, 'eda', 32);
  const pBye = on(b, 'bye', 48);

  // Subtle serene closing camera breath (all marks <= 820 -> 450 + 370 * 1.016 = 826 << 890)
  if (pBye > 0.005) {
    g.camera(mix(1, 1.016, pBye), 0, 0, [960, 450]);
  }

  // Top centered closing horizon title floating cleanly on pure black
  ink(g, 'Part 2 — Post-Training RL Scaling', 960, 80, 36, clamp(0.35 * intro + 0.65 * pPart), P.gold, 'center', 'anchor', 700);
  ink(g, '后训练强化学习扩展', 960, 124, 22, clamp(0.25 * intro + 0.75 * pRl) * 0.88, P.gloss, 'center', 'gloss');

  // ── Left Anchor: Cold-Start Checkpoint at the Starting Line (x: 135..365) ──
  const startX = 415;
  const baseY = 720;
  const topY = 205;

  surround(g, [145, 515, 228, 178], P.gold, intro, 1.8, false, true);
  ink(g, 'MiniMax-M4', 259, 558, 25, intro, P.gold, 'center', 'anchor', 700);
  ink(g, '2.74T / 66B / 1M', 259, 598, 21, intro * 0.92, P.white, 'center', 'number');
  ink(g, 'SFT Cold-Start', 259, 634, 20, intro * 0.88, P.cyan);
  ink(g, '起跑线就位', 259, 666, 20, intro * clamp(0.4 + 0.6 * pStart) * 0.85, P.gloss, 'center', 'gloss');

  // Crisp vertical white starting line + quiet horizontal gridlines
  g.line([startX, topY, startX, baseY], P.white, 1.6, intro * 0.82, false, true);
  g.line([startX, baseY, 1755, baseY], P.white, 1.5, intro * 0.82, false, true);
  gridH(g, startX, 1755, [280, 390, 500, 610], intro, 0.25);
  ink(g, 'Starting Line', startX, baseY + 26, 20, clamp(0.35 * intro + 0.65 * pStart) * 0.82, P.gloss);
  ink(g, 'RL Compute Scale →', 1755, baseY + 26, 20, clamp(0.25 * intro + 0.75 * pBud) * 0.88, P.gold, 'right');

  // Connector from Cold-Start checkpoint onto the curve origin
  g.line([378, 635, startX, 668], P.gold, 2.0, intro * 0.85);

  // ── Non-Saturating Ascending RL Scaling Curve (x: 415 -> 1560) ──────────
  const curveEnd = 1560;
  const curvePts: XY[] = [];
  const N = 56;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const x = mix(startX, curveEnd, u);
    // Smooth concave-up / steady non-saturating ascent from y=668 up to y=248
    const y = mix(668, 248, Math.pow(u, 0.84));
    curvePts.push([x, y]);
  }
  const curveProg = clamp(0.12 * intro + 0.22 * pSynth + 0.22 * pExp + 0.22 * pMopd + 0.22 * pForge);
  const shownCurve = trace(curvePts, curveProg);

  // Smooth luminous vertical gold -> bg gradient area under curve for 21% RL Compute
  if (pBud > 0.01 && shownCurve.length >= 2) {
    const lastPt = shownCurve[shownCurve.length - 1];
    const polyPts: XY[] = [...shownCurve, [lastPt[0], baseY], [startX, baseY]];
    g.poly(polyPts, {fill: P.gold, fill2: P.bg, a: pBud, fillAlpha: 0.17, main: false});
    surround(g, [1156, 622, 278, 82], P.gold, pBud * 0.85, 1.5);
    ink(g, '21% RL Compute', 1295, 648, 28, pBud, P.gold, 'center', 'number', 700);
    ink(g, '非饱和强化学习算力攀升', 1295, 684, 20, pBud * 0.9, P.white, 'center', 'gloss');
  }

  if (shownCurve.length >= 2) {
    g.path(shownCurve, P.gold, 3.4, clamp(0.35 * intro + 0.65 * pRl), true);
    // Restrained focal accent glow = 6 on the ascending RL frontier curve tip!
    const tipNow = shownCurve[shownCurve.length - 1];
    g.dot(tipNow[0], tipNow[1], 6.5, P.gold, clamp(0.35 * intro + 0.65 * pRl), true, 6);
    g.dot(tipNow[0], tipNow[1], 2.6, P.white, clamp(0.35 * intro + 0.65 * pRl));
  }

  // ── 4 Milestone Nodes Along the RL Scaling Curve (all cleanly clear of gridlines [280,390,500,610]) ──
  const milestones: Array<{
    u: number;
    title: string;
    sub: string;
    texSub?: string;
    color: string;
    cue: number;
    above: boolean;
    stemLen: number;
  }> = [
    {
      u: 0.18,
      title: 'MSynth',
      sub: 'Harbor + Mill 可验证任务',
      color: P.cyan,
      cue: pSynth,
      above: true,
      stemLen: 82,
    },
    {
      u: 0.44,
      title: '28 Domain Specialists',
      sub: 'CISPO 联合长度回合惩罚',
      color: P.green,
      cue: clamp(pExp * 0.55 + pCispo * 0.45),
      above: false,
      stemLen: 58,
    },
    {
      u: 0.69,
      title: 'MOPD (28 师合一)',
      sub: '',
      texSub: '\\text{Muon } \\beta = 0.80',
      color: P.purple,
      cue: clamp(pMopd * 0.6 + pBeta * 0.4),
      above: true,
      stemLen: 94,
    },
    {
      u: 0.92,
      title: 'Forge + AFlow',
      sub: 'Hot-Switch / Tree-MSA / EPLB',
      color: P.gold,
      cue: clamp(pForge * 0.6 + pTree * 0.4),
      above: false,
      stemLen: 40,
    },
  ];

  for (let i = 0; i < milestones.length; i++) {
    const m = milestones[i];
    if (m.cue <= 0.01) continue;
    const idx = Math.min(N, Math.round(m.u * N));
    const [mx, my] = curvePts[idx];
    // Spotlight active milestone, then bring all 4 into harmonious full brightness by pBud!
    const nextCue = i < milestones.length - 1 ? milestones[i + 1].cue : 0;
    const focus = dimTo(clamp(1 - nextCue * 0.65 + pBud * 0.65), 0.38);
    const ma = m.cue * focus;

    g.path(arc(mx, my, 12, 0, Math.PI * 2, 32), m.color, 2.4, ma);
    g.dot(mx, my, 6.5, m.color, ma, true);
    g.dot(mx, my, 2.8, P.white, ma);

    // Clean vertical leader stem + floating text (zero cards, zero gridline intersection!)
    const stemDir = m.above ? -1 : 1;
    const stemY = my + stemDir * m.stemLen;
    g.line([mx, my + stemDir * 14, mx, stemY], m.color, 1.5, ma * 0.78);

    const textY1 = m.above ? stemY - 54 : stemY + 24;
    const textY2 = m.above ? stemY - 22 : stemY + 54;
    ink(g, m.title, mx, textY1, 23, ma, m.color, 'center', 'anchor', 700);
    if (m.texSub) {
      tex(g, m.texSub, mx, textY2, 22, {a: ma, color: P.white});
    } else if (m.sub) {
      ink(g, m.sub, mx, textY2, 20, ma * 0.9, P.white, 'center', 'gloss');
    }
  }

  // Travelling golden pulse (focal glow = 6) climbing the RL scaling frontier
  if (pRl > 0.2) {
    stream(g, f, at(b, 'rl'), curvePts, 130, 1, P.gold, clamp(pRl * (1 - pBye * 0.5)), 5.8, 6);
  }

  // ── Frontier Breakthrough Rays (Finance / Cryptanalysis / 7 nm EDA) ────
  const tip = curvePts[N];
  if (pFin > 0.01) {
    // Quiet concentric frontier horizon rings breathing gently around the tip
    g.path(arc(tip[0], tip[1], mix(14, 24, pBye), 0, Math.PI * 2, 36), P.gold, 1.4, pFin * 0.45);
    g.path(arc(tip[0], tip[1], mix(24, 38, pBye), 0, Math.PI * 2, 36), P.gold, 1.0, pEda * 0.25);
  }
  const rays: Array<{dy: number; label: string; zh: string; color: string; a: number}> = [
    {dy: -68, label: 'Finance', zh: '金融', color: P.cyan, a: pFin},
    {dy: 0, label: 'Cryptanalysis', zh: '密码分析', color: P.purple, a: pCry},
    {dy: 68, label: '7 nm EDA', zh: '7 纳米芯片', color: P.gold, a: pEda},
  ];
  for (const r of rays) {
    if (r.a <= 0.01) continue;
    const ex = 1662;
    const ey = tip[1] + r.dy;
    const rPts = bezPts([tip[0] + 10, tip[1]], [tip[0] + 48, tip[1]], [ex - 42, ey], [ex, ey], 20);
    g.path(trace(rPts, r.a), r.color, 2.2, r.a, true);
    g.dot(ex, ey, 4.5, r.color, r.a);
    ink(g, r.label, ex + 14, ey - 10, 21, r.a, r.color, 'left', 'anchor', 700);
    ink(g, r.zh, ex + 14, ey + 16, 18, r.a * 0.88, P.gloss, 'left', 'source');
  }

  // Serene closing sign-off floating cleanly on pure black (stacked bilingual poetry)
  if (pBye > 0.01) {
    ink(g, 'See you in Part 2', 960, 786, 27, pBye * 0.96, P.white, 'center', 'anchor', 700);
    ink(g, '下集不见不散', 960, 820, 21, pBye * 0.84, P.gold, 'center', 'gloss');
  }
};
