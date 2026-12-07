// Act 7 · Scenes s01–s04 (§3.3.4 Power-Aware Kernel & Pipeline Optimization).
// Refined 3B1B Cinema v3: luminous adjacent-hue gradients on #000000 black (strictly glow = 0 on rect & text).
import {
  OPS,
  P,
  arc,
  at,
  bezPts,
  braceH,
  check,
  clamp,
  cross,
  cycle,
  dimTo,
  ease,
  gridH,
  ink,
  lume,
  matte,
  mix,
  mono,
  off,
  on,
  ramp,
  stream,
  surround,
  tex,
  texW,
  trace,
  vE,
  vK,
  vP,
  vf,
  type Scene,
  type XY,
} from './kit';

const OP_GRAD = {
  qkv: [P.coral, P.orange, P.coral] as const,
  msa: [P.blue, P.lightCyan, P.lightCyan] as const,
  moe: [P.blue, P.green, P.green] as const,
} as const;

// ── s01: Sustained Prefill Power Wall & Dual Hardware Control Loops ─────────
export const powerWall: Scene = (g, b) => {
  const f = b.frame;
  const intro = b.intro(0.55);
  const pPrefill = on(b, 'prefill', 36);
  const pWall = on(b, 'wall', 30);
  const pIso = on(b, 'isolated', 42);
  const pLoops = on(b, 'loops', 32);
  const pFast = on(b, 'fast', 32);
  const pSpikes = on(b, 'spikes', 30);
  const pSlow = on(b, 'slow', 32);
  const pWin = on(b, 'windows', 30);
  const pShared = on(b, 'shared', 32);
  const pQkv = on(b, 'qkv', 32);
  const pLayer = on(b, 'layer', 30);
  const pDrift = on(b, 'drift', 46);
  const pMsa = on(b, 'msa', 36);

  // Top floating concept -> centered mathematical identity (zero header bar, zero pill)
  const preTitleA = intro * off(b, 'isolated', 28);
  ink(g, 'Power-Aware Kernel & Pipeline Optimization', 960, 80, 32, preTitleA, P.white, 'center');
  ink(g, '功耗感知核函数与流水线优化', 960, 122, 23, preTitleA * 0.85, P.gloss, 'center', 'gloss');

  tex(g, `T_{\\text{total}} \\neq \\sum_{k} T_{k}^{\\text{isolated}}`, 960, 88, 38, {a: pIso, write: pIso, color: P.white});
  ink(g, '持续预填充撞上功耗墙，算子延迟不再简单相加', 960, 138, 22, pIso * 0.85, P.gloss, 'center', 'gloss');

  // ── Left-Center Oscilloscope (Upper: Chip Clock f_clk, Lower: Power Bars) ──
  const x0 = 165;
  const x1 = 1135;
  const plotW = x1 - x0;

  // Upper plot: f_clk across Layer 1 -> Layer 68
  const cyTop = 215;
  const cyBot = 445;
  const yBoost = 248;
  gridH(g, x0, x1, [248, 308, 368, 428], intro, 0.3);
  g.line([x0, cyTop, x0, cyBot], P.white, 1.5, intro * 0.85, false, true);
  g.line([x0, cyBot, x1, cyBot], P.white, 1.5, intro * 0.85, false, true);

  tex(g, vf, x0 - 38, 240, 28, {a: intro, color: P.gold, align: 'right'});
  ink(g, '时钟频率', x0 - 38, 276, 20, intro * 0.78, P.gloss, 'right', 'gloss');
  ink(g, 'Layer 1', x0 + 8, cyBot + 24, 20, intro * 0.8, P.gloss, 'left', 'number');
  ink(g, 'Layer 68', x1, cyBot + 24, 20, intro * 0.8, P.gloss, 'right', 'number');

  // Boost reference line
  g.line([x0, yBoost, x1, yBoost], P.axis, 1.4, intro * 0.72, false, false, true);
  ink(g, 'Boost', x0 + 12, yBoost - 16, 20, intro * 0.68, P.gloss, 'left', 'gloss');

  // Smooth curve progress from prefill -> drift
  const sweep = clamp(0.18 * intro + 0.34 * pPrefill + 0.18 * pQkv + 0.3 * pDrift);
  const N = 68;
  const qkvPts: XY[] = [];
  const msaPts: XY[] = [];
  const moePts: XY[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const x = mix(x0, x1, u);
    // QKV / O: throttled right from Layer 1
    const qY = 402 + 8 * Math.sin(u * 24) + 12 * ease(u * 1.4);
    // MSA2 & MoE: start at nominal boost, progressively sag due to shared clock state
    const sag = 1 - Math.exp(-3.1 * u);
    const msaY = mix(260, 356, sag) + 5 * Math.sin(u * 18 + 0.8);
    const moeY = mix(274, 376, sag) + 5 * Math.sin(u * 18 + 2.2);
    qkvPts.push([x, qY]);
    msaPts.push([x, msaY]);
    moePts.push([x, moeY]);
  }

  // Spotlight weights so each family stands out as narrated
  const focusQkv = dimTo(clamp(1 - pMsa * 0.65 + pQkv * 0.65), 0.36);
  const focusDown = dimTo(clamp(0.45 + pMsa * 0.55 + pDrift * 0.35), 0.34);

  const qTrace = trace(qkvPts, clamp(sweep * 1.05));
  const mTrace = trace(msaPts, clamp(0.12 + sweep * 0.88));
  const eTrace = trace(moePts, clamp(0.12 + sweep * 0.88));

  if (qTrace.length >= 2) {
    g.path(qTrace, OPS.qkv, 3.2, clamp(intro * focusQkv), true);
    const [qx, qy] = qTrace[qTrace.length - 1];
    g.dot(qx, qy, 5, OPS.qkv, clamp(intro * focusQkv));
  }
  if (mTrace.length >= 2) {
    g.path(mTrace, OPS.msa, 3.0, clamp(intro * focusDown), true);
    const [mx, my] = mTrace[mTrace.length - 1];
    g.dot(mx, my, 4.5, OPS.msa, clamp(intro * focusDown));
  }
  if (eTrace.length >= 2) {
    g.path(eTrace, OPS.moe, 3.0, clamp(intro * focusDown), true);
    const [ex, ey] = eTrace[eTrace.length - 1];
    g.dot(ex, ey, 4.5, OPS.moe, clamp(intro * focusDown));
  }

  // Curve tip labels (cleanly right of x1 = 1135, clear of loops at x >= 1420)
  const tipA = clamp(pPrefill * 0.5 + pQkv * 0.5);
  ink(g, 'MSA2', x1 + 18, 352, 22, tipA * focusDown, OPS.msa, 'left');
  ink(g, 'MoE', x1 + 18, 382, 22, tipA * focusDown, OPS.moe, 'left');
  ink(g, 'QKV / O', x1 + 18, 418, 22, tipA * focusQkv, OPS.qkv, 'left');

  // Layer 1 callout marker for QKV immediate throttling (cleanly above y=428 gridline & below y=368)
  if (pLayer > 0.01) {
    g.dot(qkvPts[0][0] + 6, qkvPts[0][1], 6, OPS.qkv, pLayer);
    ink(g, 'Layer 1 即压频', x0 + 22, 384, 20, pLayer * 0.92, OPS.qkv, 'left', 'gloss');
  }

  // Lower plot: Power vs Power Wall (matte solid operator bars)
  const pyTop = 530;
  const pyBot = 770;
  const yWall = 602;
  gridH(g, x0, x1, [560, 640, 705], intro * 0.85, 0.24);
  g.line([x0, pyTop, x0, pyBot], P.white, 1.5, intro * 0.85, false, true);
  g.line([x0, pyBot, x1, pyBot], P.white, 1.5, intro * 0.85, false, true);
  ink(g, 'Power', x0 - 38, 560, 22, intro * 0.88, P.white, 'right');
  ink(g, '瞬时功耗', x0 - 38, 592, 20, intro * 0.72, P.gloss, 'right', 'gloss');

  // Power Wall dashed coral horizon
  const wallX1 = mix(x0, x1, pWall);
  if (pWall > 0.01) {
    g.line([x0, yWall, wallX1, yWall], P.coral, 2.2, pWall * 0.92, false, true, true);
    ink(g, 'Power Wall · 功耗墙', x1 - 4, yWall - 18, 21, pWall * 0.95, P.coral, 'right');
  }

  // Interleaved matte bars: QKV/O spikes above Power Wall; downstream MSA2 & MoE bars widen as clock sags
  const barsSpec: Array<{kind: 'qkv' | 'msa' | 'moe'; wBase: number; h: number}> = [
    {kind: 'qkv', wBase: 38, h: 205},
    {kind: 'msa', wBase: 54, h: 120},
    {kind: 'moe', wBase: 46, h: 132},
    {kind: 'qkv', wBase: 40, h: 214},
    {kind: 'msa', wBase: 58, h: 118},
    {kind: 'moe', wBase: 50, h: 130},
    {kind: 'qkv', wBase: 42, h: 210},
    {kind: 'msa', wBase: 64, h: 116},
    {kind: 'moe', wBase: 56, h: 128},
    {kind: 'qkv', wBase: 44, h: 218},
    {kind: 'msa', wBase: 72, h: 114},
    {kind: 'moe', wBase: 64, h: 126},
    {kind: 'qkv', wBase: 45, h: 212},
    {kind: 'msa', wBase: 78, h: 112},
    {kind: 'moe', wBase: 68, h: 124},
  ];
  let curX = x0 + 14;
  for (let i = 0; i < barsSpec.length; i++) {
    const sp = barsSpec[i];
    const barAppear = ramp(f, at(b, 'prefill') - 40 + i * 16, 26);
    const stretch = sp.kind === 'qkv' ? 1 : mix(1, 1 + 0.015 * i, pDrift);
    const bw = sp.wBase * stretch;
    if (curX + bw > x1 - 8) break;
    const bh = sp.h * barAppear;
    const [c1, c2, ln] = OP_GRAD[sp.kind];
    const dim = sp.kind === 'qkv' ? focusQkv : focusDown;
    lume(g, [curX, pyBot - bh, bw - 5, bh], c2, c1, intro * barAppear * dim, {
      dir: 'y',
      line: ln,
      st: 1.1,
      fillAlpha: 0.88,
    });
    curX += bw;
  }

  // ── Right Side: Dual Interacting Hardware Power Control Loops (ZERO boxes!) ──
  const loopCx = 1565;
  const fastCy = 318;
  const fastR = 64;
  const slowCy = 528;
  const slowR = 78;
  const nodeCy = 720;

  // Fast Protection Loop
  const fastA = pLoops * 0.35 + pFast * 0.65;
  if (fastA > 0.01) {
    const fastRing = arc(loopCx, fastCy, fastR, 0, Math.PI * 2, 56);
    g.path(fastRing, P.coral, 2.2, fastA * 0.85, true);
    const angF = -Math.PI / 2 + cycle(f, 46) * Math.PI * 2;
    g.dot(loopCx + fastR * Math.cos(angF), fastCy + fastR * Math.sin(angF), 6, P.coral, fastA, false, 5);
    g.dot(loopCx + fastR * Math.cos(angF), fastCy + fastR * Math.sin(angF), 2.5, P.white, fastA);
    ink(g, 'Fast Loop', loopCx, fastCy - 12, 22, fastA, P.coral);
    ink(g, '瞬时保护', loopCx, fastCy + 16, 20, fastA * 0.9, P.white, 'center', 'gloss');
    ink(g, 'Cap Spikes', loopCx, fastCy - fastR - 22, 20, pSpikes * 0.88, P.gloss, 'center', 'gloss');
  }

  // Slow Multi-Window Adaptive Loop
  const slowA = pLoops * 0.35 + pSlow * 0.65;
  if (slowA > 0.01) {
    const slowRing = arc(loopCx, slowCy, slowR, 0, Math.PI * 2, 64);
    g.path(slowRing, P.gold, 2.2, slowA * 0.85, true);
    const sweepAng = -Math.PI / 2 + cycle(f, 150) * Math.PI * 2;
    g.path(arc(loopCx, slowCy, slowR, sweepAng - 0.95, sweepAng, 28), P.gold, 4.5, slowA * (0.45 + 0.55 * pWin));
    g.dot(loopCx + slowR * Math.cos(sweepAng), slowCy + slowR * Math.sin(sweepAng), 6, P.gold, slowA, false, 5);
    ink(g, 'Slow Loop', loopCx, slowCy - 12, 22, slowA, P.gold);
    ink(g, '多窗累积调频', loopCx, slowCy + 16, 20, slowA * 0.9, P.white, 'center', 'gloss');
  }

  // Shared Chip Frequency State node + clean feedback curve to oscilloscope
  const sharedA = clamp(pLoops * 0.25 + pShared * 0.75);
  if (sharedA > 0.01) {
    // Arrows from both loops into shared state
    g.line([loopCx, fastCy + fastR + 8, loopCx, slowCy - slowR - 8], P.axis, 1.8, sharedA * 0.75, true);
    g.line([loopCx, slowCy + slowR + 8, loopCx, nodeCy - 42], P.gold, 2.0, sharedA * 0.9, true);

    g.path(arc(loopCx, nodeCy, 36, 0, Math.PI * 2, 48), P.gold, 2.2, sharedA, true);
    tex(g, vf, loopCx, nodeCy + 2, 27, {a: sharedA, color: P.gold});
    ink(g, 'Shared Chip State', loopCx, nodeCy + 56, 20, sharedA * 0.92, P.white);
    ink(g, '共享时钟状态', loopCx, nodeCy + 82, 20, sharedA * 0.78, P.gloss, 'center', 'gloss');

    // Sweeping feedback curve back into oscilloscope clock line
    const fbPts = bezPts([loopCx - 42, nodeCy], [1335, nodeCy], [1310, 340], [x1 + 8, 340], 36);
    const fbPart = trace(fbPts, pShared);
    if (fbPart.length >= 2) {
      g.path(fbPart, P.gold, 2.0, sharedA * 0.82, false, true);
      stream(g, f, at(b, 'shared'), fbPts, 88, 2, P.gold, sharedA * 0.92, 5, 5);
    }
  }
};

// ── s02: Duration-Matched Low-Power Ablation (~10% Faster Unchanged Downstream) ──
export const ablation: Scene = (g, b) => {
  const f = b.frame;
  const intro = b.intro(0.5);
  const pBase = on(b, 'baseline', 32);
  const pMatch = on(b, 'matched', 36);
  const pSwap = on(b, 'placeholder', 42);
  const pThresh = on(b, 'threshold', 30);
  const pUnch = on(b, 'unchanged', 32);
  const pGain = on(b, 'gain', 48);
  const pClock = on(b, 'clock', 36);
  const pSkip = on(b, 'skip', 34);
  const pExt = on(b, 'externality', 42);

  // Top floating concept -> centered mathematical identity
  const preA = intro * off(b, 'externality', 28);
  ink(g, 'Duration-Matched Power Ablation', 960, 80, 32, preA, P.white);
  ink(g, '等时低功耗占位消融实验', 960, 122, 23, preA * 0.85, P.gloss, 'center', 'gloss');

  const extEq = `T_{\\text{eff}} = T_{\\text{op}} + \\Delta T_{\\text{downstream}}(${vf})`;
  tex(g, extEq, 960, 88, 36, {a: pExt, write: pExt, color: P.white});
  ink(g, '跨算子功耗外部性', 960, 138, 22, pExt * 0.88, P.gold, 'center', 'gloss');

  // Shared timeline coordinates
  const x0 = 320;
  const baseSegs = [
    {label: 'QKV / O', kind: 'qkv' as const, w: 155},
    {label: 'MSA2', kind: 'msa' as const, w: 245},
    {label: 'MoE', kind: 'moe' as const, w: 205},
    {label: 'QKV / O', kind: 'qkv' as const, w: 155},
    {label: 'MSA2', kind: 'msa' as const, w: 245},
    {label: 'MoE', kind: 'moe' as const, w: 205},
  ];
  const totalBaseW = baseSegs.reduce((s, v) => s + v.w, 0); // 1210 -> x1 = 1530
  const x1 = x0 + totalBaseW;

  // Subtle vertical baseline finish guideline (terminates cleanly above bottom brace/caption)
  g.line([x1, 215, x1, 654], P.axis, 1.4, clamp(intro * 0.45 + pGain * 0.4), false, false, true);

  // ── Track A: Baseline (Upper) ───────────────────────────────────────────
  const yA = 305;
  const barH = 88;
  const trackA = clamp(0.45 * intro + 0.55 * pBase);
  const dimA = dimTo(1 - 0.55 * pUnch * (1 - 0.45 * pExt), 0.34);

  ink(g, 'Baseline', x0 - 28, yA + 28, 26, trackA * dimA, P.white, 'right');
  ink(g, '高功耗投影', x0 - 28, yA + 62, 20, trackA * dimA * 0.8, P.coral, 'right', 'gloss');

  // Clock trace above Track A (dips sharply on QKV/O and stays low)
  const clkABase = 232;
  const clkALow = 282;
  const clkAPts: XY[] = [
    [x0, clkABase + 14],
    [x0 + 40, clkALow],
    [x0 + 155, clkALow + 4],
    [x0 + 400, clkALow - 10],
    [x0 + 605, clkALow - 6],
    [x0 + 660, clkALow + 6],
    [x0 + 760, clkALow + 6],
    [x0 + 1005, clkALow - 6],
    [x1, clkALow - 2],
  ];
  g.line([x0, clkABase, x1, clkABase], P.axis, 1, trackA * 0.35, false, false, true);
  g.path(trace(clkAPts, trackA), P.gold, 2.4, trackA * dimA * 0.9, true);
  tex(g, vf, x0 - 28, clkALow - 16, 22, {a: trackA * dimA, color: P.gold, align: 'right'});

  let cx = x0;
  for (let i = 0; i < baseSegs.length; i++) {
    const s = baseSegs[i];
    const [c1, c2, ln] = OP_GRAD[s.kind];
    lume(g, [cx, yA, s.w - 4, barH], c1, c2, trackA * dimA, {dir: 'x', line: ln, st: 1.15, fillAlpha: 0.86});
    ink(g, s.label, cx + (s.w - 4) * 0.5, yA + barH * 0.5 + 2, 22, trackA * dimA, P.white);
    cx += s.w;
  }

  // ── Track B: Duration-Matched Low-Power Placeholder (Lower) ─────────────
  const yB = 555;
  const trackB = clamp(pMatch * 0.65 + pSwap * 0.35);
  if (trackB > 0.01) {
    ink(g, 'Placeholder', x0 - 28, yB + 28, 26, trackB, P.white, 'right');
    ink(g, '等时低功耗占位', x0 - 28, yB + 62, 20, trackB * 0.85, P.lightCyan, 'right', 'gloss');

    // Clock trace above Track B: rises to high frequency when placeholder stays below power wall!
    const clkBHigh = 486;
    const clkBLow = 532;
    const lift = clamp(0.35 * pSwap + 0.65 * pClock);
    const clkBPts: XY[] = [
      [x0, mix(clkBLow, clkBHigh + 6, lift)],
      [x0 + 155, mix(clkBLow + 2, clkBHigh + 4, lift)],
      [x0 + 400, mix(clkBLow - 6, clkBHigh + 2, lift)],
      [x0 + 605, mix(clkBLow - 4, clkBHigh + 4, lift)],
      [x0 + 760, mix(clkBLow + 4, clkBHigh + 5, lift)],
      [x0 + 980, mix(clkBLow - 4, clkBHigh + 2, lift)],
      [x0 + 1110, mix(clkBLow - 2, clkBHigh + 3, lift)],
    ];
    g.line([x0, clkBHigh, x1, clkBHigh], P.axis, 1, trackB * 0.35, false, false, true);
    g.path(clkBPts, P.gold, 2.6, trackB, true);
    tex(g, vf, x0 - 28, mix(clkBLow, clkBHigh + 12, lift), 22, {a: trackB, color: P.gold, align: 'right'});
    if (pClock > 0.02) {
      ink(g, 'Higher Clock ↑', x0 + 250, clkBHigh - 18, 20, pClock * 0.92, P.gold, 'left');
    }

    // Track B bars: QKV/O keeps IDENTICAL duration (155px), cross-fading coral -> quiet blue placeholder
    // Downstream MSA2 & MoE (unchanged code!) compress horizontally by ~10% on pGain!
    let bx = x0;
    for (let i = 0; i < baseSegs.length; i++) {
      const s = baseSegs[i];
      const isProj = s.kind === 'qkv';
      const wCur = isProj ? s.w : mix(s.w, s.w * 0.89, pGain);
      if (isProj) {
        // Dual-layer smooth cross-fade (zero threshold ternary!)
        lume(g, [bx, yB, wCur - 4, barH], P.coral, P.orange, trackB * (1 - pSwap), {
          dir: 'x',
          line: P.coral,
          st: 1.15,
          fillAlpha: 0.86,
        });
        lume(g, [bx, yB, wCur - 4, barH], P.blue, P.lightCyan, trackB * pSwap, {
          dir: 'x',
          line: P.lightCyan,
          st: 1.3,
          fillAlpha: 0.36,
        });
        ink(g, 'QKV / O', bx + (wCur - 4) * 0.5, yB + barH * 0.5 + 2, 21, trackB * (1 - pSwap), P.white);
        ink(g, 'Low-Power', bx + (wCur - 4) * 0.5, yB + 32, 20, trackB * pSwap, P.lightCyan);
        ink(g, 'Same Time', bx + (wCur - 4) * 0.5, yB + 60, 20, trackB * pSwap * 0.85, P.gloss);
      } else {
        const [c1, c2, ln] = OP_GRAD[s.kind];
        lume(g, [bx, yB, wCur - 4, barH], c1, c2, trackB, {dir: 'x', line: ln, st: 1.2, fillAlpha: 0.88});
        ink(g, s.label, bx + (wCur - 4) * 0.5, yB + 32, 22, trackB, P.white);
        ink(g, 'Unchanged', bx + (wCur - 4) * 0.5, yB + 60, 20, trackB * pUnch * 0.88, P.white);
      }
      bx += wCur;
    }

    // Reclaimed ~10% latency gap + Manim brace + SurroundingRectangle
    if (pGain > 0.02) {
      const endB = bx;
      const gapW = x1 - endB;
      if (gapW > 8) {
        lume(g, [endB + 2, yB, gapW - 4, barH], P.gold, P.orange, pGain, {
          dir: 'x',
          line: P.gold,
          st: 1.3,
          fillAlpha: 0.2,
          main: false,
        });
        braceH(g, endB + 2, x1, yB + barH + 12, 1, P.gold, pGain, 14);
        ink(g, 'Saved ~10%', x1 - 22, yB + barH + 46, 22, pGain, P.gold, 'right');
      }
      surround(g, [x1 + 26, yB + 6, 210, 76], P.gold, pGain, 1.6);
      ink(g, '~10% Faster', x1 + 131, yB + 34, 27, pGain, P.gold, 'center', 'number', 700);
      ink(g, '原样算子提速', x1 + 131, yB + 64, 20, pGain * 0.9, P.white, 'center', 'gloss');
    }

    // Threshold note under first placeholder
    if (pThresh > 0.02) {
      ink(g, '< Power Limit', x0 + 78, yB + barH + 28, 20, pThresh * 0.88, P.lightCyan, 'center', 'gloss');
    }
  }

  // Bottom empirical takeaway (floating cleanly on pure black, zero card)
  if (pSkip > 0.02) {
    ink(
      g,
      '收益甚至超过直接跳过投影',
      960,
      772,
      24,
      pSkip * 0.92,
      P.white,
    );
  }
};

// ── s03: Question — Hard Resource Cap vs Accept Hardware Throttling ─────────
export const fork: Scene = (g, b) => {
  const f = b.frame;
  const intro = b.intro(0.5);
  const pLoss = on(b, 'loss', 28);
  const pCap = on(b, 'cap', 34);
  const pSerial = on(b, 'serial', 32);
  const pBoost = on(b, 'boost', 30);
  const pAccept = on(b, 'accept', 34);
  const pEnergy = on(b, 'energy', 32);
  const pWhich = on(b, 'which', 34);
  const pWins = on(b, 'wins', 30);

  // Spotlight envelope: upper focused during cap..accept, lower during accept..which, both equal at which!
  const upperFocus = dimTo(clamp(1 - pAccept * 0.72 + pWhich * 0.72), 0.28);
  const lowerFocus = dimTo(clamp(pAccept * 0.95 + pWhich * 0.2), 0.26);

  // Top centered question floating cleanly on pure black (y = 78..126)
  ink(g, 'Dodging the Power Wall vs Accepting Throttling', 960, 78, 32, clamp(0.45 * intro + 0.55 * pWhich), P.white);
  ink(g, '主动限核保频 vs 顺应降频减耗：哪条路线端到端更快？', 960, 122, 23, clamp(0.35 * intro + 0.65 * pWhich), P.gold, 'center', 'question');

  // Left origin: Power Wall node (x: 165..390, y: 390..510)
  const ox = 275;
  const oy = 450;
  g.line([175, oy - 38, 375, oy - 38], P.coral, 2.0, intro * 0.85, false, true, true);
  ink(g, 'Power Wall', ox, oy - 60, 24, intro, P.coral);
  ink(g, '功耗墙触发', ox, oy - 12, 20, intro * 0.85, P.gloss, 'center', 'gloss');
  ink(g, '−10% Downstream', ox, oy + 26, 22, pLoss * 0.95, P.gold, 'center', 'number');

  // Two sweeping matte Bézier fork rails (strictly y <= 715 so (960, 843) countdown zone is 100% clear!)
  const upperPts = bezPts([385, oy - 12], [510, oy - 12], [520, 295], [645, 295], 32);
  const lowerPts = bezPts([385, oy + 12], [510, oy + 12], [520, 585], [645, 585], 32);

  g.path(trace(upperPts, clamp(0.25 * intro + 0.75 * pCap)), P.coral, 2.8, intro * upperFocus, true);
  g.path(trace(lowerPts, clamp(0.25 * intro + 0.75 * pAccept)), P.green, 2.8, intro * lowerFocus, true);

  // ── Upper Strategy: Hard Cap / Pipeline Serialization (y: 205..385) ────
  const uA = clamp(0.22 * intro + 0.78 * pCap) * upperFocus;
  ink(g, 'A. Cap Compute Units / Serialize', 670, 218, 25, uA, P.coral, 'left');
  ink(g, '主动闲置算力单元或串行化，保住最高睿频', 670, 250, 20, uA * 0.85, P.gloss, 'left', 'gloss');

  // 8 Compute Unit luminous tiles: 4 active coral->orange, 4 gated off with crisp X marks
  for (let i = 0; i < 8; i++) {
    const tx = 670 + i * 54;
    const ty = 282;
    const active = i < 4;
    const dimIdle = active ? 1 : mix(1, 0.22, pCap);
    if (active) {
      lume(g, [tx, ty, 44, 46], P.coral, P.orange, uA * dimIdle, {dir: 'y', line: P.coral, st: 1.15, fillAlpha: 0.88});
    } else {
      matte(g, [tx, ty, 44, 46], P.axis, uA * dimIdle, {fillAlpha: 0.35, st: 1.15});
    }
    if (!active && pCap > 0.05) {
      cross(g, tx + 22, ty + 23, 22, P.coral, uA * pCap * 0.9, 2.0);
    }
  }
  ink(g, 'Idle Bubbles · 空闲气泡', 886, 354, 20, uA * pSerial * 0.88, P.coral, 'center', 'gloss');

  // Peak boost indicator bar on upper branch
  const boostX = 1140;
  g.line([boostX, 345, boostX + 260, 345], P.axis, 1.2, uA * 0.6);
  lume(g, [boostX + 20, 276, 84, 69], P.gold, P.orange, uA * pBoost, {dir: 'y', line: P.gold, st: 1.15, fillAlpha: 0.88});
  ink(g, 'Peak Boost', boostX + 125, 298, 21, uA * pBoost, P.gold, 'left');
  ink(g, '高频但缺核', boostX + 125, 328, 20, uA * pBoost * 0.85, P.gloss, 'left', 'gloss');

  // Outcome mystery box A (thin 1.5px dashed gold SurroundingRectangle)
  surround(g, [1495, 248, 165, 108], P.gold, uA * clamp(0.35 + 0.65 * pWhich), 1.6, true, true);
  ink(g, '?', 1578, 294, 44, uA * clamp(0.35 + 0.65 * pWhich), P.gold, 'center', 'question', 700);
  ink(g, 'Latency ?', 1578, 334, 20, uA * clamp(0.35 + 0.65 * pWins), P.gloss);

  // ── Lower Strategy: Accept Throttling + Cut E_op (y: 495..675) ──────────
  const lA = clamp(0.22 * intro + 0.78 * pAccept) * lowerFocus;
  ink(g, 'B. Accept Throttling + Cut', 670, 508, 25, lA, P.green, 'left');
  tex(g, vE, 1002, 508, 26, {a: lA, color: P.green, align: 'left'});
  ink(g, '顺应硬件自动降频，从算子内部压降单次运算能耗', 670, 540, 20, lA * 0.85, P.gloss, 'left', 'gloss');

  // All 8 Compute Unit tiles stay 100% active in luminous blue->green!
  for (let i = 0; i < 8; i++) {
    const tx = 670 + i * 54;
    const ty = 572;
    lume(g, [tx, ty, 44, 46], P.green, P.blue, lA, {dir: 'y', line: P.green, st: 1.15, fillAlpha: 0.88});
  }
  ink(g, 'All CUs Active · 全算力满载', 886, 644, 20, lA * 0.9, P.green, 'center', 'gloss');

  // Shrinking E_op energy bar on lower branch
  const eBarH = mix(69, 44, pEnergy);
  g.line([boostX, 635, boostX + 260, 635], P.axis, 1.2, lA * 0.6);
  lume(g, [boostX + 20, 635 - eBarH, 84, eBarH], P.green, P.blue, lA, {dir: 'y', line: P.green, st: 1.15, fillAlpha: 0.88});
  tex(g, vE, boostX + 125, 588, 24, {a: lA * pEnergy, color: P.green, align: 'left'});
  ink(g, '降能耗 ↓', boostX + 178, 588, 21, lA * pEnergy * 0.92, P.green, 'left');
  ink(g, '顺应降频', boostX + 125, 620, 20, lA * pAccept * 0.85, P.gloss, 'left', 'gloss');

  // Outcome mystery box B
  surround(g, [1495, 538, 165, 108], P.gold, lA * clamp(0.35 + 0.65 * pWhich), 1.6, true, true);
  ink(g, '?', 1578, 584, 44, lA * clamp(0.35 + 0.65 * pWhich), P.gold, 'center', 'question', 700);
  ink(g, 'Latency ?', 1578, 624, 20, lA * clamp(0.35 + 0.65 * pWins), P.gloss);

  // Subtle travelling pulses along active rails (stop cleanly before question hold)
  const pulseEnv = clamp(1 - ramp(f, b.row.frames - 45, 30));
  stream(g, f, at(b, 'cap'), upperPts, 72, 1, P.coral, uA * pulseEnv, 4.8);
  stream(g, f, at(b, 'accept'), lowerPts, 72, 1, P.green, lA * pulseEnv, 4.8);
};

// ── s04: Reveal — CMOS Physics P_dyn ∝ f^κ, E_op ∝ f^{κ-1}, ~6% Win & ABBA ──
export const energy: Scene = (g, b) => {
  const intro = b.intro(0.45);
  const pDyn = on(b, 'dynamic', 42);
  const pExp = on(b, 'exponent', 30);
  const pEop = on(b, 'energy', 42);
  const pAcc = on(b, 'accept', 38);
  const pCap = on(b, 'cap', 32);
  const pReg = on(b, 'regression', 36);
  const pTile = on(b, 'tile', 28);
  const pLay = on(b, 'layout', 28);
  const pReuse = on(b, 'reuse', 28);
  const pBoost = on(b, 'boost', 34);
  const pLat = on(b, 'latency', 42);
  const pHalf = on(b, 'half', 34);
  const pAbba = on(b, 'abba', 32);

  // Top centered 3B1B CMOS equations floating cleanly on pure black (p2_12.png style!)
  const leftEq = `${vP} \\propto ${vf}^{${vK}}\\;( ${vK} > 2 )`;
  const rightEq = `${vE} \\propto \\frac{${vP}}{${vf}} \\propto ${vf}^{${vK}-1}`;
  tex(g, leftEq, 535, 96, 36, {a: clamp(0.25 * intro + 0.75 * pDyn), write: pDyn});
  tex(g, '\\Longrightarrow', 915, 96, 34, {a: pEop, color: P.gold});
  tex(g, rightEq, 1320, 96, 36, {a: pEop, write: pEop});
  // Thin 1.5px yellow SurroundingRectangle framing the punchline E_op formula!
  const rw = texW(rightEq, 36);
  surround(g, [1320 - rw * 0.5 - 18, 52, rw + 36, 90], P.gold, pEop * 0.92, 1.6);

  // ── Left Apparatus: Clean Matte CMOS Scaling Curves (x: 165..825, y: 235..765) ──
  const ax0 = 185;
  const ax1 = 815;
  const ayTop = 245;
  const ayBot = 745;
  gridH(g, ax0, ax1, [295, 405, 515, 625], intro, 0.28);
  g.line([ax0, ayTop, ax0, ayBot], P.white, 1.5, intro * 0.88, false, true);
  g.line([ax0, ayBot, ax1, ayBot], P.white, 1.5, intro * 0.88, false, true);
  tex(g, vf, ax1 + 14, ayBot + 4, 24, {a: intro, color: P.gold, align: 'left'});
  ink(g, 'Relative Scale', ax0 - 16, ayTop - 22, 20, intro * 0.78, P.gloss, 'left', 'gloss');

  const steps = 48;
  const pCurve: XY[] = [];
  const eCurve: XY[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = 0.15 + 0.85 * (i / steps);
    const x = mix(ax0, ax1, i / steps);
    const yp = mix(ayBot, ayTop + 18, Math.pow(u, 2.5));
    const ye = mix(ayBot, ayTop + 62, Math.pow(u, 1.5));
    pCurve.push([x, yp]);
    eCurve.push([x, ye]);
  }
  const pTr = trace(pCurve, clamp(0.15 * intro + 0.85 * pDyn));
  const eTr = trace(eCurve, pEop);
  if (pTr.length >= 2) {
    const pEnd = pTr[pTr.length - 1];
    g.poly([...pTr, [pEnd[0], ayBot], [ax0, ayBot]], {
      fill: P.orange,
      fill2: P.bg,
      a: clamp(0.35 * intro + 0.65 * pDyn),
      fillAlpha: 0.13,
      main: false,
    });
    g.path(pTr, P.orange, 3.2, clamp(0.35 * intro + 0.65 * pDyn), true);
  }
  if (eTr.length >= 2) {
    const eEnd = eTr[eTr.length - 1];
    g.poly([...eTr, [eEnd[0], ayBot], [ax0, ayBot]], {
      fill: P.green,
      fill2: P.bg,
      a: pEop,
      fillAlpha: 0.16,
      main: false,
    });
    g.path(eTr, P.green, 3.2, pEop, true);
  }

  // Curve labels
  tex(g, `${vf}^{${vK}}`, ax1 - 36, ayTop + 26, 26, {a: pExp, color: P.orange, align: 'right'});
  tex(g, `${vf}^{${vK}-1}`, ax1 - 32, ayTop + 125, 26, {a: pEop, color: P.green, align: 'right'});

  // Sliding throttle operating point along E_op curve on pAcc (restrained focal glow = 6 on hero E_op bead)
  if (pAcc > 0.01) {
    const fFrac = mix(0.92, 0.72, pAcc);
    const xPt = mix(ax0, ax1, fFrac);
    const uVal = 0.15 + 0.85 * fFrac;
    const yE = mix(ayBot, ayTop + 62, Math.pow(uVal, 1.5));
    const yP = mix(ayBot, ayTop + 18, Math.pow(uVal, 2.5));
    g.line([xPt, ayBot, xPt, yP], P.gold, 1.5, pAcc * 0.72, false, false, true);
    g.dot(xPt, yP, 6.5, P.orange, pAcc);
    g.dot(xPt, yE, 6.8, P.green, pAcc, false, 6);
    g.dot(xPt, yE, 2.6, P.white, pAcc);
    ink(g, 'Throttling Cuts Energy Cleanly', ax0 + 26, ayTop + 42, 21, pAcc * 0.95, P.green, 'left');
    ink(g, '硬件自动降频天然省电', ax0 + 26, ayTop + 72, 20, pAcc * 0.82, P.gloss, 'left', 'gloss');
  }

  // ── Right Apparatus: Hard Cap Regression vs Energy-Centric ~6% Win (x: 960..1765) ──
  const rx0 = 980;
  const rx1 = 1755;

  // Upper Verdict: Hard Caps / Serialization -> +60% to +150% Slower!
  if (pCap > 0.01) {
    const uy = 268;
    cross(g, rx0 + 14, uy, 24, P.coral, pCap, 3.0);
    ink(g, 'Hard Caps / Serialization', rx0 + 42, uy, 25, pCap, P.coral, 'left');
    // Baseline reference bar (180px) vs stretched regression bar (up to 445px)
    matte(g, [rx0, uy + 34, 180, 34], P.axis, pCap * 0.55, {fillAlpha: 0.45, st: 1.0, main: false});
    const regW = mix(180, 445, pReg);
    lume(g, [rx0, uy + 76, regW, 42], P.coral, P.orange, pCap, {dir: 'x', line: P.coral, st: 1.2, fillAlpha: 0.88});
    ink(g, '+60% to +150% Slower', rx0 + regW + 18, uy + 97, 25, pReg, P.coral, 'left', 'number', 700);
    ink(g, '严格负优化', rx0, uy + 142, 20, pReg * 0.88, P.gloss, 'left', 'gloss');
  }

  // Lower Winning Mechanism: Energy-Centric O-Proj Tuning -> ~6% Prefill Latency Cut
  const ly = 472;
  if (pTile > 0.01) {
    check(g, rx0 + 14, ly, 24, P.green, pTile);
    ink(g, 'Energy-Centric O-Proj Tuning', rx0 + 42, ly, 25, pTile, P.green, 'left');

    // Three clean floating technique tags (zero box clutter, thin underline ticks)
    const pills: Array<[string, number, number]> = [
      ['Tile Ordering', rx0, pTile],
      ['Layout Transforms', rx0 + 218, pLay],
      ['Cooperative Reuse', rx0 + 492, pReuse],
    ];
    for (const [lbl, px, pa] of pills) {
      ink(g, lbl, px, ly + 42, 21, pa, P.lightCyan, 'left');
      g.line([px, ly + 58, px + 165, ly + 58], P.lightCyan, 1.4, pa * 0.65);
    }

    // Latency comparison bars: Before (620px) vs After (~6% shorter, split >50% downstream!)
    const barBaseY = ly + 92;
    const baseW = 620;
    const saveW = mix(0, 128, pLat);
    const downW = saveW * 0.58;

    matte(g, [rx0, barBaseY, baseW, 38], P.axis, pBoost * 0.55, {fillAlpha: 0.42, st: 1.1, main: false});
    ink(g, 'Before', rx0 + 14, barBaseY + 19, 20, pBoost * 0.8, P.gloss, 'left');

    lume(g, [rx0, barBaseY + 52, baseW - saveW, 44], P.blue, P.green, pBoost, {
      dir: 'x',
      line: P.green,
      st: 1.2,
      fillAlpha: 0.88,
    });
    ink(g, 'After', rx0 + 14, barBaseY + 74, 21, pBoost, P.white, 'left');

    // Reclaimed latency segment split into O-proj + >50% Downstream MSA2/MoE
    if (pLat > 0.02 && saveW > 12) {
      const sx = rx0 + baseW - saveW;
      lume(g, [sx, barBaseY + 52, saveW - downW, 44], P.coral, P.orange, pLat * 0.82, {
        dir: 'x',
        line: P.white,
        st: 1.0,
        fillAlpha: 0.62,
        main: false,
      });
      lume(g, [sx + saveW - downW, barBaseY + 52, downW, 44], P.gold, P.orange, pLat * 0.92, {
        dir: 'x',
        line: P.gold,
        st: 1.2,
        fillAlpha: 0.78,
        main: false,
      });
      ink(g, '−6%', rx0 + baseW + 18, barBaseY + 74, 30, pLat, P.gold, 'left', 'number', 700);
      braceH(g, sx, rx0 + baseW, barBaseY + 106, 1, P.gold, pHalf, 12);
      ink(g, '>50% from Downstream MSA2 / MoE', rx0 + baseW - saveW * 0.5, barBaseY + 142, 20, pHalf * 0.95, P.gold, 'center');
    }
  }

  // Minimalist ABBA Validation Strip (bottom-right)
  if (pAbba > 0.01) {
    const abX = rx0;
    const abY = 762;
    const seq: Array<[string, string, string]> = [
      ['A', P.coral, P.orange],
      ['B', P.blue, P.green],
      ['B', P.blue, P.green],
      ['A', P.coral, P.orange],
    ];
    for (let i = 0; i < 4; i++) {
      lume(g, [abX + i * 38, abY - 14, 30, 28], seq[i][1], seq[i][2], pAbba * 0.9, {
        dir: 'x',
        line: P.white,
        st: 1.0,
        fillAlpha: 0.85,
        main: false,
      });
      mono(g, seq[i][0], abX + i * 38 + 15, abY + 1, 20, pAbba, P.white);
    }
    ink(g, 'ABBA 交替端到端测频验证', abX + 168, abY + 1, 20, pAbba * 0.9, P.gloss, 'left', 'gloss');
  }
  // Keep right bound cleanly used for visual balance
  if (intro > 0.01) g.line([rx0, 442, rx1, 442], P.axis, 1, intro * 0.28);
};
