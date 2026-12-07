// MOPD Scenes 7-12: Long-Horizon OOD Bias, Staged Horizon Expansion, Fig 19,
// Adaptive Workflow, RL-Distill Flywheel (3D Helix), and Causal Algorithms → Forge Bridge.
// Refined 3Blue1Brown Cinema: smooth adjacent-hue gradients + 3D depth on #000000, zero rect/text glow, zero cards/headers.
import {drawCurve3D, drawGrid3D, makeCam3D, type Vec3} from '../../cinema3d';
import {
  Clock,
  P,
  Stage,
  XY,
  along,
  arc,
  axisL,
  bezPath,
  braceH,
  cite,
  clamp,
  cycle,
  dimTo,
  ease,
  gradBox,
  ink,
  matteDot,
  miniDial,
  mix,
  mono,
  pulseDot,
  ramp,
  sCtlH,
  surround,
  trace,
} from './kit';

// ── s07: long_horizon_ood_context_bias (2250f, stableFrames=[1054, 1913]) ───
export function longHorizonOodBias(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.45);

  const prefixT = ramp(f, 320, 260);
  const branchT = ramp(f, 1008, 380);
  const biasT = ramp(f, 1566, 220);
  const wasteT = ramp(f, 1940, 120);

  // Subtle camera pan drifting gently rightward into the OOD tail.
  g.camera(mix(1, 1.018, branchT * 0.6), mix(0, -14, branchT), 0, [960, 450]);

  // Top centered concise concept (no header bar, no pill).
  ink(g, 'Aligned Prefix', 780, 96, 30, intro * dimTo(1 - 0.55 * branchT, 0.45), P.green, 'right', 'anchor', 700);
  ink(g, '→', 824, 96, 28, intro * 0.65, P.gloss, 'center', 'anchor');
  ink(g, 'OOD Tail Context Bias', 868, 96, 30, intro * dimTo(branchT, 0.36), P.coral, 'left', 'anchor', 700);
  ink(g, '前段对齐 · 长尾分布外偏置', 960, 138, 21, intro * 0.66, P.gloss, 'center', 'gloss');

  const x0 = 200;
  const xSplit = 710;
  const x1 = 1710;
  const yMid = 468;

  // Quiet horizontal time axis & subtle OOD divergence cone outline (visible softly early so apparatus spans nicely).
  g.line([x0, yMid, x1, yMid], P.axis, 1.2, intro * 0.32, true, true);
  ink(g, 't = 0', x0, yMid + 32, 20, intro * 0.62, P.gloss, 'left', 'gloss');
  ink(g, 'Long Horizon (T)', x1, yMid + 32, 20, intro * 0.62, P.gloss, 'right', 'gloss');

  // Vertical dashed horizon split between aligned prefix & compounding OOD tail.
  g.line([xSplit, 204, xSplit, 728], P.gold, 1.4, intro * 0.52, false, true, true);

  // Subtle luminous OOD envelope cone (translucent coral-orange gradient + quiet hairlines).
  const coneA = intro * mix(0.20, 0.42, branchT);
  if (branchT > 0.005) {
    g.poly(
      [
        [xSplit, yMid - 28],
        [x1, 212],
        [x1, 724],
        [xSplit, yMid + 28],
      ],
      {fill: P.coral, fill2: P.orange, st: 0, a: intro * branchT, fillAlpha: 0.075, main: false},
    );
  }
  g.line([xSplit, yMid - 28, x1, 212], P.coral, 1.2, coneA, false, true, true);
  g.line([xSplit, yMid + 28, x1, 724], P.coral, 1.2, coneA, false, true, true);
  // Placed cleanly ABOVE the upper cone hairline (y=186 vs cone y=212..248).
  ink(g, 'OOD Contexts', x1 - 12, 186, 22, intro * branchT * 0.88, P.coral, 'right', 'anchor', 700);

  // Expert reference manifold (narrow crisp dashed green corridor along yMid).
  const expertPts: XY[] = Array.from({length: 56}, (_, i) => {
    const u = i / 55;
    const x = mix(x0, x1, u);
    const y = yMid + 14 * Math.sin(u * 6.4) * (0.4 + 0.6 * u);
    return [x, y];
  });
  g.path(trace(expertPts, mix(0.35, 1, ramp(f, 520, 420))), P.green, 2.4, intro * 0.85, true, true);
  ink(g, 'Frozen Expert Manifold', 440, yMid - 72, 21, intro * prefixT * 0.9, P.green, 'center', 'gloss');

  // Aligned prefix segment (x0 -> xSplit): crisp cyan student path closely tracking green expert.
  const prefixPts: XY[] = Array.from({length: 32}, (_, i) => {
    const u = i / 31;
    const x = mix(x0, xSplit, u);
    const y = yMid + 14 * Math.sin(u * 2.1) - 10 * Math.sin(u * Math.PI);
    return [x, y];
  });
  const prefDrawn = trace(prefixPts, prefixT);
  if (prefDrawn.length >= 2) {
    g.path(prefDrawn, P.cyan, 3.2, intro, true);
    // Crisp green vertical supervision ticks along aligned prefix (clean gradients!).
    for (let k = 1; k <= 5; k++) {
      const u = k / 6;
      if (prefixT < u) continue;
      const pt = along(prefixPts, u);
      const ey = yMid + 14 * Math.sin((u * (xSplit - x0) / (x1 - x0)) * 6.4) * (0.4 + 0.6 * u * 0.34);
      g.line([pt[0], pt[1], pt[0], ey + (pt[1] < ey ? 18 : -18)], P.green, 2.0, intro * dimTo(1 - 0.45 * biasT, 0.45), true);
      matteDot(g, pt[0], pt[1], 4.5, P.green, intro * dimTo(1 - 0.45 * biasT, 0.45));
    }
  }
  ink(g, 'Clean Prefix Gradient', 455, yMid + 84, 21, intro * prefixT * dimTo(1 - 0.5 * biasT, 0.42), P.green, 'center', 'gloss');

  // Branching OOD trajectory tree fanning out from xSplit -> x1!
  const branches = [
    {y1: 236, yMidOff: -68, col: P.coral, errAngle: -1.18},
    {y1: 314, yMidOff: -42, col: P.orange, errAngle: 0.94},
    {y1: 388, yMidOff: -18, col: P.coral, errAngle: -2.25},
    {y1: 546, yMidOff: 22, col: P.coral, errAngle: 1.82},
    {y1: 626, yMidOff: 48, col: P.orange, errAngle: -0.68},
    {y1: 702, yMidOff: 74, col: P.coral, errAngle: 2.38},
  ];

  const startPt = prefixPts[prefixPts.length - 1];
  for (let i = 0; i < branches.length; i++) {
    const br = branches[i];
    const bT = ease((branchT * 1.25 - i * 0.04) / 0.8);
    if (bT <= 0.005) continue;
    const c1: XY = [mix(xSplit, x1, 0.36), startPt[1] + br.yMidOff];
    const c2: XY = [mix(xSplit, x1, 0.72), mix(startPt[1], br.y1, 0.78)];
    const p1: XY = [x1 - 14, br.y1];
    g.bezier(startPt, c1, c2, p1, br.col, {st: 2.4, a: intro * 0.88, t: bT, main: i === 0 || i === 5});

    // Secondary sub-branch splitting off halfway through the tail.
    const midPt = along(bezPath(startPt, c1, c2, p1, 24), 0.52);
    const subEnd: XY = [x1 - 76, br.y1 + (i % 2 === 0 ? -24 : 24)];
    const subT = ease((bT - 0.45) / 0.55);
    if (subT > 0.01) {
      g.bezier(midPt, [mix(midPt[0], subEnd[0], 0.5), midPt[1]], [mix(midPt[0], subEnd[0], 0.5), subEnd[1]], subEnd, br.col, {
        st: 1.6,
        a: intro * 0.56,
        t: subT,
      });
    }

    // Sideways chaotic frozen-expert context-bias arrows at alien tail nodes!
    if (biasT > 0.01 && bT > 0.6) {
      for (const frac of [0.58, 0.86]) {
        const node = along(bezPath(startPt, c1, c2, p1, 24), frac);
        const ang = br.errAngle + (frac > 0.7 ? 0.52 : 0) + 0.12 * Math.sin(f * 0.03 + i);
        const len = 44 * biasT;
        g.line([node[0], node[1], node[0] + len * Math.cos(ang), node[1] + len * Math.sin(ang)], P.coral, 2.3, intro * biasT * 0.92, true);
        matteDot(g, node[0], node[1], 4.2, P.coral, intro * biasT);
      }
    }
  }

  // Bottom luminous compute-budget proportion strip: tiny clean prefix drowned by massive noisy tail!
  if (wasteT > 0.005) {
    const barX = 360;
    const barW = 1200;
    const barY = 786;
    const prefW = barW * 0.22;
    gradBox(g, [barX, barY, prefW, 28], P.blue, P.green, intro * wasteT, {
      dir: 'x',
      line: P.white,
      st: 1.25,
      fillAlpha: 0.90,
      main: false,
    });
    gradBox(g, [barX + prefW, barY, (barW - prefW) * wasteT, 28], P.coral, P.orange, intro * wasteT, {
      dir: 'x',
      line: P.white,
      st: 1.25,
      fillAlpha: 0.86,
      main: false,
    });
    ink(g, 'Clean Prefix', barX + prefW * 0.5, barY + 52, 20, intro * wasteT, P.green, 'center', 'gloss');
    ink(g, 'Noisy Tail Compute & Context Bias', barX + prefW + (barW - prefW) * 0.5, barY + 52, 20, intro * wasteT, P.coral, 'center', 'gloss');
  }
}

// ── s08: staged_horizon_expansion_mechanism (2075f, stableFrames=[976, 1764]) ─
export function stagedHorizonExpansion(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.45);

  const ribbonsIn = ramp(f, 36, 56);
  const lockPrefix = ramp(f, 440, 170); // golden curtain slides left from full to prefix
  const fastUpdates = ramp(f, 790, 80); // clean rapid prefix updates
  const expandSelective = ramp(f, 1510, 210); // selectively slides right ONLY on lanes 0 & 1!

  // Top centered concise heading floating on pure black (no header bar, no "Stage 1/2" banned words!).
  ink(g, 'Staged Horizon Expansion', 960, 96, 34, intro, P.white, 'center', 'anchor', 700);
  ink(g, '分阶段视界扩展 · 前缀高信噪优先，按需选择性放开', 960, 140, 21, intro * 0.68, P.gloss, 'center', 'gloss');

  const x0 = 380;
  const xFull = 1660;
  const xPrefix = 760;

  const lanes = [
    {y: 258, label: 'SWE / Code', note: 'Final Test Verification', color: P.blue, color2: P.lightCyan, expand: true, targetX: 1620},
    {y: 384, label: 'Automation', note: 'End-State Check', color: P.blue, color2: P.green, expand: true, targetX: 1520},
    {y: 510, label: 'Math Reasoning', note: 'Prefix Sufficient', color: P.gold, color2: P.orange, expand: false, targetX: 830},
    {y: 636, label: 'Tool / Search', note: 'Prefix Sufficient', color: P.purple, color2: P.magenta, expand: false, targetX: 800},
  ];
  const barH = 44;

  // Compute each lane's current horizon gate x smoothly in float space.
  for (let i = 0; i < lanes.length; i++) {
    const lane = lanes[i];
    const baseGate = mix(xFull, xPrefix, lockPrefix);
    const gateX = mix(baseGate, lane.targetX, expandSelective);
    const activeW = Math.max(8, gateX - x0);
    const tailW = Math.max(0, xFull - gateX);

    // Domain anchor on left.
    ink(g, lane.label, x0 - 24, lane.y + barH * 0.5, 23, intro * ribbonsIn, P.white, 'right', 'anchor', 700);

    // Dimmed inactive tail ribbon (silenced OOD tail, zero glow).
    if (tailW > 2) {
      g.rect([gateX, lane.y, tailW, barH], P.axis, 1.1, intro * ribbonsIn * 0.34, true, true);
    }

    // Active jewel-gradient horizon expansion bar (smooth adjacent-hue gradient + crisp bright border).
    gradBox(g, [x0, lane.y, activeW, barH], lane.color, lane.color2, intro * ribbonsIn, {
      dir: 'x',
      line: P.white,
      st: 1.35,
      fillAlpha: 0.88,
      main: true,
    });
    // Subtle token-interval cell hairlines inside the active horizon ribbon.
    const cellStep = 76;
    for (let sx = x0 + cellStep; sx < gateX - 18; sx += cellStep) {
      g.line([sx, lane.y + 3, sx, lane.y + barH - 3], P.white, 0.9, intro * ribbonsIn * 0.22);
    }

    // Rapid clean gradient-update ticks firing along the active prefix/expanded ribbon!
    const numPulses = lane.expand && expandSelective > 0.5 ? 5 : 3;
    const speed = mix(115, 58, fastUpdates * (1 - 0.35 * expandSelective));
    const trackPath: XY[] = [[x0 + 10, lane.y + barH * 0.5], [gateX - 10, lane.y + barH * 0.5]];
    for (let k = 0; k < numPulses; k++) {
      const u = cycle(f, speed, (k / numPulses) + i * 0.17);
      pulseDot(g, trackPath, u, P.white, intro * ribbonsIn * 0.90, 4.4);
    }

    // Sleek golden gradient horizon gate blade on this lane (glow=0).
    gradBox(g, [gateX - 2.5, lane.y - 12, 5, barH + 24], P.gold, P.orange, intro * ribbonsIn * mix(0.45, 1, lockPrefix), {
      dir: 'y',
      st: 0,
      fillAlpha: 0.95,
      main: true,
    });
    matteDot(g, gateX, lane.y - 14, 4.4, P.gold, intro * ribbonsIn * lockPrefix);
    matteDot(g, gateX, lane.y + barH + 14, 4.4, P.gold, intro * ribbonsIn * lockPrefix);

    // Selective expansion annotation fades in cleanly AFTER the unified curtain clears and gates separate.
    const noteIn = ramp(f, 1595, 44);
    if (noteIn > 0.005) {
      const a = intro * noteIn * (lane.expand ? 0.96 : 0.62);
      const nx = lane.expand ? gateX - 18 : gateX + 22;
      const align = lane.expand ? 'right' : 'left';
      ink(g, lane.note, nx, lane.y - 26, 20, a, lane.expand ? P.gold : P.gloss, align, 'gloss');
    }
  }

  // Unified golden vertical curtain guide fades cleanly BEFORE selective labels appear (gone by f=1534).
  const unifiedCurtainA = intro * lockPrefix * (1 - ramp(f, 1502, 32));
  if (unifiedCurtainA > 0.005) {
    const cx = mix(xFull, xPrefix, lockPrefix);
    g.line([cx, 224, cx, 712], P.gold, 2.2, unifiedCurtainA * 0.88, false, true);
    ink(g, 'Truncated Prefix Horizon', cx, 202, 22, unifiedCurtainA, P.gold, 'center', 'anchor', 700);
  }

  // Bottom clean gradient-update density indicator (no outer box, pure 3B1B meter!).
  const meterA = intro * fastUpdates;
  if (meterA > 0.005) {
    const mx = 380;
    const my = 768;
    ink(g, 'Clean Updates / GPU-hr', mx, my + 14, 21, meterA * 0.88, P.gold, 'left', 'anchor', 700);
    // Animated tick ticks showing high update density during prefix horizon.
    const tickStart = 668;
    const tickEnd = 1660;
    g.line([tickStart, my + 14, tickEnd, my + 14], P.axis, 1.2, meterA * 0.36);
    const nTicks = 26;
    for (let k = 0; k < nTicks; k++) {
      const phase = cycle(f, 66, k / nTicks);
      const tx = mix(tickStart, tickEnd, phase);
      const env = clamp(phase / 0.08) * clamp((1 - phase) / 0.08);
      g.line([tx, my + 2, tx, my + 26], P.gold, 2.4, meterA * env * 0.92);
    }
    ink(g, 'Prefix Horizon packs high-signal updates; expand tail only where needed', 960, 826, 20, meterA * 0.72, P.gloss, 'center', 'gloss');
  }
}

// ── s09: staged_vs_full_mopd_fig19 (2259f, stableFrames=[1072, 1920]) ────────
export function stagedVsFullFig19(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.45);
  cite(g, 'Fig 19', intro, 1810, 72);

  const plotsIn = ramp(f, 32, 56);
  const prefixDraw = ramp(f, 540, 340); // 10-15% budget closes ~80%+ gap
  const expandDraw = ramp(f, 1060, 320); // reaches/surpasses expert ceiling within 40%
  const fullDraw = ramp(f, 1500, 480); // full-length lags even at >2.5× compute

  // Clean centered legend floating directly on pure black (zero boxes!).
  ink(g, 'Staged Horizon MOPD', 580, 98, 24, intro, P.gold, 'center', 'anchor', 700);
  g.line([430, 98, 466, 98], P.gold, 3.2, intro);
  ink(g, 'Full-Length MOPD', 980, 98, 24, intro * dimTo(fullDraw, 0.45), P.lightCyan, 'center', 'anchor', 700);
  g.line([838, 98, 874, 98], P.lightCyan, 2.8, intro * dimTo(fullDraw, 0.45), false, false, true);
  ink(g, 'Expert Ceiling', 1365, 98, 24, intro, P.green, 'center', 'anchor', 700);
  g.line([1242, 98, 1278, 98], P.green, 2.2, intro, false, false, true);

  // Three side-by-side minimal matte plots (zero outer borders!).
  const benches = [
    {
      name: 'DeepSWE v1.1',
      x: 130,
      ceil: 0.78,
      stagedEnd: 0.82, // surpasses ceiling within 40%
      stagedPref: 0.68, // ~80%+ gap closed in 10-15%
      fullEnd: 0.64, // still noticeably below ceiling at >2.5×
    },
    {
      name: 'ProgramBench',
      x: 720,
      ceil: 0.78,
      stagedEnd: 0.80,
      stagedPref: 0.67,
      fullEnd: 0.67,
    },
    {
      name: 'AutomationBench',
      x: 1310,
      ceil: 0.78,
      stagedEnd: 0.83,
      stagedPref: 0.70,
      fullEnd: 0.76,
    },
  ];
  const pw = 480;
  const ph = 396;
  const py = 250;

  // Budget x-coordinates in normalized u ∈ [0, 1]:
  // u = 0.16 → 15%, u = 0.38 → 40%, u = 0.64 → 100%, u = 0.96 → 2.5×
  const uPref = 0.17;
  const u40 = 0.39;
  const uFullEnd = 0.96;

  for (let i = 0; i < benches.length; i++) {
    const bm = benches[i];
    const box = [bm.x, py, pw, ph] as const;

    // Quiet plot title centered above axes (p2_05.png style).
    ink(g, bm.name, bm.x + pw * 0.5, py - 34, 26, intro * plotsIn, P.white, 'center', 'anchor', 700);
    axisL(g, box, intro * plotsIn, {gridY: 4, main: true});

    // Subtle vertical gradient prefix budget band (0..15%).
    if (prefixDraw > 0.01) {
      gradBox(g, [bm.x, py, pw * uPref, ph], P.gold, P.orange, intro * prefixDraw, {
        dir: 'y',
        st: 0,
        fillAlpha: 0.13,
        main: false,
      });
    }

    // Dashed green horizontal Expert Ceiling hairline.
    const ceilY = py + (1 - bm.ceil) * ph;
    g.line([bm.x, ceilY, bm.x + pw, ceilY], P.green, 1.8, intro * plotsIn * 0.82, false, false, true);

    // X-axis relative GPU-hour budget ticks.
    for (const [uTick, lbl, colLbl] of [
      [uPref, '15%', P.gold],
      [u40, '40%', P.gold],
      [0.66, '100%', P.gloss],
      [uFullEnd, '2.5×', P.coral],
    ] as const) {
      const tx = bm.x + uTick * pw;
      g.line([tx, py + ph, tx, py + ph + 7], P.white, 1.4, intro * plotsIn * 0.7);
      mono(g, lbl, tx, py + ph + 28, 20, intro * plotsIn * 0.85, colLbl);
    }

    // Staged Horizon MOPD curve (gold solid): rapid prefix surge to uPref, then surpasses ceiling by u40.
    const stagedFn = (s: number) => {
      const u = s * u40;
      if (u <= uPref) {
        const k = u / uPref;
        return 0.14 + (bm.stagedPref - 0.14) * (1 - Math.exp(-3.4 * k)) / (1 - Math.exp(-3.4));
      }
      const k = (u - uPref) / (u40 - uPref);
      return bm.stagedPref + (bm.stagedEnd - bm.stagedPref) * ease(k);
    };
    const stagedPts: XY[] = Array.from({length: 61}, (_, k) => {
      const s = k / 60;
      const u = s * u40;
      return [bm.x + u * pw, py + (1 - stagedFn(s)) * ph];
    });
    const stagedT = mix(0, uPref / u40, prefixDraw) + mix(0, 1 - uPref / u40, expandDraw);
    const sDrawn = trace(stagedPts, stagedT);
    if (sDrawn.length >= 2) {
      const basePlotY = py + ph;
      const sFill: XY[] = [...sDrawn, [sDrawn[sDrawn.length - 1][0], basePlotY], [sDrawn[0][0], basePlotY]];
      g.poly(sFill, {fill: P.gold, fill2: P.orange, st: 0, a: intro, fillAlpha: 0.10, main: false});
      g.path(sDrawn, P.gold, 3.4, intro, true);
      const tip = sDrawn[sDrawn.length - 1];
      matteDot(g, tip[0], tip[1], 5.6, P.gold, intro, {ring: P.white, ringSt: 1.3, core: true});
    }

    // Naive Full-Length MOPD curve (dashed lightCyan/coral): creeps slowly across 0..2.5× and lags!
    const fullPts: XY[] = Array.from({length: 72}, (_, k) => {
      const s = k / 71;
      const u = s * uFullEnd;
      const v = 0.14 + (bm.fullEnd - 0.14) * (1 - Math.exp(-2.4 * s)) / (1 - Math.exp(-2.4));
      return [bm.x + u * pw, py + (1 - v) * ph];
    });
    const fDrawn = trace(fullPts, fullDraw);
    if (fDrawn.length >= 2) {
      g.path(fDrawn, P.lightCyan, 2.8, intro * 0.9, true, true);
      const tip = fDrawn[fDrawn.length - 1];
      matteDot(g, tip[0], tip[1], 5, P.coral, intro * ramp(f, 1820, 48), {ring: P.white, ringSt: 1.2});
      // Vertical gap indicator showing Full-Length still below Expert Ceiling on DeepSWE & ProgramBench.
      if (i < 2 && fullDraw > 0.85) {
        const gapA = intro * ease((fullDraw - 0.85) / 0.15);
        g.line([tip[0], tip[1], tip[0], ceilY], P.coral, 2.0, gapA * 0.88, true);
      }
    }
  }

  // Bottom clean quantitative callouts (zero boxes, aligned to narration beats!).
  const c1 = intro * ramp(f, 660, 44);
  const c2 = intro * ramp(f, 1200, 44);
  const c3 = intro * ramp(f, 1740, 44);
  ink(g, '10%–15% GPU-hrs → ~80%+ Gap Closed', 370, 764, 22, c1, P.gold, 'center', 'anchor', 700);
  ink(g, '≤ 40% Budget → Matches / Surpasses Expert', 960, 764, 22, c2, P.green, 'center', 'anchor', 700);
  ink(g, '> 2.5× Full-Length → Still Below Ceiling', 1550, 764, 22, c3, P.coral, 'center', 'anchor', 700);
  ink(g, '相对算力预算 (GPU-Hours) · 专家上限对照', 960, 816, 20, intro * 0.65, P.gloss, 'center', 'gloss');
}

// ── s10: adaptive_mopd_workflow (2102f, stableFrames=[974, 1787]) ────────────
export function adaptiveMopdWorkflow(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.45);

  const dialsIn = ramp(f, 36, 54);
  const t1 = ramp(f, 510, 38);
  const t2 = ramp(f, 630, 38);
  const t3 = ramp(f, 750, 38);
  const t4 = ramp(f, 850, 38);
  const schedT = ramp(f, 1080, 64);
  const swapT = ramp(f, 1640, 140); // finishes at 1780 < stableFrame 1787!

  // Top centered concise heading floating cleanly on pure black.
  ink(g, 'Adaptive MOPD Workflow', 960, 90, 32, intro, P.white, 'center', 'anchor', 700);
  ink(g, '四维遥测自适应调度 · 中途热插拔升级专家', 960, 130, 21, intro * 0.65, P.gloss, 'center', 'gloss');

  // ── Top row: 4 minimalist line-art telemetry gauges (zero cards!).
  const gauges = [
    {
      x: 350,
      en: 'Benchmarks',
      val: mix(0.62, 0.88, ramp(f, 400, 1400)),
      txt: (v: number) => `${Math.round(v * 100)}%`,
      color: P.cyan,
      active: t1 * (1 - 0.7 * t2) + 0.6 * schedT,
    },
    {
      x: 756,
      en: 'Log-Prob Gap',
      val: mix(0.84, 0.24, ramp(f, 420, 1400)),
      txt: (v: number) => `-${(0.03 + 0.06 * v).toFixed(3)}`,
      color: P.gold,
      active: t2 * (1 - 0.7 * t3) + 0.6 * schedT,
    },
    {
      x: 1164,
      en: 'Retention',
      val: mix(0.76, 0.94, ramp(f, 440, 1400)),
      txt: (v: number) => `${Math.round(v * 100)}%`,
      color: P.green,
      active: t3 * (1 - 0.7 * t4) + 0.6 * schedT,
    },
    {
      x: 1570,
      en: 'Token Share',
      val: mix(0.55, 0.86, ramp(f, 460, 1400)),
      txt: (v: number) => `${Math.round(v * 100)}%`,
      color: P.purple,
      active: t4,
    },
  ];

  const railY = 564;
  const railX0 = 200;
  const railX1 = 1720;

  for (const gd of gauges) {
    const a = intro * dialsIn * dimTo(gd.active, 0.36);
    miniDial(g, gd.x, 266, 52, gd.val, gd.color, a, {main: true});
    mono(g, gd.txt(gd.val), gd.x, 266, 20, a, P.white, 'center', 700);
    ink(g, gd.en, gd.x, 344, 22, a, gd.color, 'center', 'anchor', 700);

    // Subtle telemetry control stem stops cleanly ABOVE the rail labels (y=482 vs labels at y>=509).
    const stemEndY = 482;
    g.line([gd.x, 368, gd.x, stemEndY], gd.color, 1.2, a * 0.34, false, false, true);
    matteDot(g, gd.x, stemEndY, 3.2, gd.color, a * 0.65);
    if (schedT > 0.05) {
      const stemPath: XY[] = [[gd.x, 368], [gd.x, stemEndY]];
      pulseDot(g, stemPath, cycle(f, 96, gd.x / 1920), gd.color, a * schedT * 0.85, 3.8);
    }
  }
  // Quiet horizontal telemetry collector hairline at y=482 connecting all 4 stems cleanly above labels.
  g.line([350, 482, 1570, 482], P.axis, 1.0, intro * dialsIn * 0.28, false, false, true);

  // ── Center: Unbroken continuous student training rail (NEVER resets!).
  g.line([railX0, railY, railX1, railY], P.axis, 2.2, intro * 0.45, false, true);
  // Continuously advancing jewel-gradient progress along the unbroken rail.
  const prog = clamp(0.14 + (f / 2102) * 0.78);
  const headX = mix(railX0, railX1, prog);
  gradBox(g, [railX0, railY - 3.5, Math.max(4, headX - railX0), 7], P.blue, P.lightCyan, intro, {
    dir: 'x',
    st: 0,
    fillAlpha: 0.94,
    main: true,
  });
  matteDot(g, headX, railY, 8.8, P.cyan, intro, {ring: P.white, ringSt: 1.7, glow: 5, core: true, main: true});
  ink(g, 'Continuous Student Run', railX0, railY - 30, 22, intro * 0.9, P.cyan, 'left', 'anchor', 700);

  // Mid-run scheduler horizon & weight refresh marker at x = 860.
  const shiftX = 860;
  g.line([shiftX, railY - 26, shiftX, railY + 26], P.gold, 2.0, intro * schedT * 0.9);
  ink(g, 'Horizon + Weight Refresh', shiftX, railY - 46, 20, intro * schedT * 0.92, P.gold, 'center', 'gloss');

  // ── Bottom-right: Decoupled Expert Hot-Swap Slot (Expert v1 → Expert v2 mid-run, zero restart!).
  const slotX = 1260;
  const slotW = 240;
  const slotH = 58;
  const slotY = 648;

  // Vertical decoupled scoring link connecting slot to unbroken student rail.
  g.line([slotX, railY + 10, slotX, slotY - 6], P.green, 2.0, intro * mix(0.45, 0.95, swapT), true, true);
  surround(g, [slotX - slotW / 2 - 8, slotY - 8, slotW + 16, slotH + 16], P.gold, intro * ramp(f, 1460, 48) * 0.75, {
    st: 1.5,
    dashed: true,
    main: true,
  });

  // Two-phase crisp mechanical hot-swap: v1 ejects cleanly down-left BEFORE v2 glides horizontally in from right.
  const ejectT = ramp(f, 1628, 56);
  const insertT = ramp(f, 1680, 84); // done at 1764 < stableFrame 1787
  const v1X = mix(slotX, slotX - 270, ejectT);
  const v1Y = mix(slotY, slotY + 112, ejectT);
  const v1A = intro * mix(0.88, 0.28, ejectT);
  gradBox(g, [v1X - slotW / 2, v1Y, slotW, slotH], P.blue, P.purple, v1A, {
    dir: 'x',
    line: P.lightCyan,
    st: 1.3,
    fillAlpha: 0.36,
    borderAlpha: 0.92,
    main: false,
  });
  ink(g, 'Expert v1', v1X, v1Y + slotH * 0.5, 22, v1A, P.white, 'center', 'anchor', 700);

  if (insertT > 0.005) {
    const v2X = mix(slotX + 310, slotX, insertT);
    const v2Y = slotY;
    gradBox(g, [v2X - slotW / 2, v2Y, slotW, slotH], P.blue, P.green, intro * insertT, {
      dir: 'x',
      line: P.white,
      st: 1.4,
      fillAlpha: 0.90,
      main: true,
    });
    ink(g, 'Expert v2 (Hot-Swap)', v2X, v2Y + slotH * 0.5, 21, intro * insertT, P.bg, 'center', 'anchor', 700);
  }

  // Quiet decoupled status text along bottom-left (zero boxes, plenty of pure black!).
  const noRestartA = intro * ramp(f, 1820, 48);
  ink(g, 'Decoupled Scoring · Zero Restart', 560, 704, 24, noRestartA, P.green, 'center', 'anchor', 700);
  ink(g, '无需从零重启整轮蒸馏', 560, 740, 20, noRestartA * 0.78, P.gloss, 'center', 'gloss');
}

// ── s11: continuous_rl_distill_flywheel (1763f, stableFrames=[832, 1498]) ───
export function continuousRlFlywheel(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.45);

  const outT = ramp(f, 340, 120); // Scale-Out (28 -> Hundreds)
  const inT = ramp(f, 740, 120); // Scale-In (Adaptive MOPD)
  const stairT = ramp(f, 1140, 80); // Lifting floor staircase
  const cyc1 = ramp(f, 1160, 90);
  const cyc2 = ramp(f, 1340, 90);
  const cyc3 = ramp(f, 1520, 90);

  // Top centered concise heading floating on pure black.
  ink(g, 'RL – Distillation Flywheel', 960, 94, 34, intro, P.white, 'center', 'anchor', 700);
  ink(g, '先扩后收飞轮 · 更强底座反哺下一轮专精', 960, 136, 21, intro * 0.66, P.gloss, 'center', 'gloss');

  // ── Left: Iconic cyclic flywheel with interior 3D Ascending Capability Helix (cinema3d.ts).
  const cx = 568;
  const cy = 486;
  const R = 198;

  // Compact 3D perspective capability helix nestled cleanly inside the R=198 flywheel core (zero label hits).
  const helixCam = makeCam3D({
    yaw: -0.45 + f * 0.004,
    pitch: 0.40,
    dist: 5.8,
    cx,
    cy: cy + 8,
    scale: 330,
  });
  drawGrid3D(g, helixCam, {
    xRange: [-1.15, 1.15],
    yRange: [-1.15, 1.15],
    z: -0.90,
    stepX: 0.575,
    stepY: 0.575,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.18,
    borderAlpha: intro * 0.36,
    st: 1.0,
  });
  const helixDraw = clamp(0.28 + 0.72 * stairT);
  const helixPts: Vec3[] = Array.from({length: 64}, (_, k) => {
    const u = (k / 63) * helixDraw;
    const ang = u * 4.5 * Math.PI;
    const rad = mix(0.92, 0.62, u);
    return [rad * Math.cos(ang), rad * Math.sin(ang), mix(-0.78, 0.90, u)];
  });
  drawCurve3D(g, helixCam, helixPts, P.green, {st: 2.6, a: intro * mix(0.42, 0.82, stairT)});
  const helixTip = helixCam.project(helixPts[helixPts.length - 1]);
  if (helixTip.visible) {
    matteDot(g, helixTip.x, helixTip.y, 4.8, P.gold, intro * mix(0.5, 1, stairT), {ring: P.white, ringSt: 1.1});
  }

  // Quiet base circle track.
  g.path(arc(cx, cy, R, 0, Math.PI * 2, 72), P.axis, 1.4, intro * 0.34, true);

  // Upper half arc: Scale-Out (28 → Hundreds of Specialists), gold.
  const topArc = arc(cx, cy, R, Math.PI * 1.04, Math.PI * 1.96, 48);
  g.path(trace(topArc, Math.max(0.25, outT)), P.gold, 4.2, intro * dimTo(outT, 0.45), true);
  // Crisp arrow tip at right of top arc.
  if (outT > 0.8) {
    const tip = topArc[topArc.length - 1];
    g.line([tip[0] - 8, tip[1] - 12, tip[0], tip[1]], P.gold, 3.2, intro);
    g.line([tip[0] + 10, tip[1] - 10, tip[0], tip[1]], P.gold, 3.2, intro);
  }

  // Lower half arc: Scale-In (Adaptive MOPD), cyan.
  const botArc = arc(cx, cy, R, Math.PI * 0.04, Math.PI * 0.96, 48);
  g.path(trace(botArc, Math.max(0.25, inT)), P.cyan, 4.2, intro * dimTo(inT, 0.45), true);
  if (inT > 0.8) {
    const tip = botArc[botArc.length - 1];
    g.line([tip[0] + 8, tip[1] + 12, tip[0], tip[1]], P.cyan, 3.2, intro);
    g.line([tip[0] - 10, tip[1] + 10, tip[0], tip[1]], P.cyan, 3.2, intro);
  }

  // Outward radiating fan of specialist dots along top-right rim (capped cleanly at y >= 254, well below label!).
  const nFan = 16;
  for (let i = 0; i < nFan; i++) {
    const q = mix(-Math.PI * 0.82, -Math.PI * 0.14, i / (nFan - 1));
    const rOuter = R + mix(12, 34, outT) * (0.72 + 0.28 * Math.sin(i * 1.7 + f * 0.02));
    const p0: XY = [cx + R * Math.cos(q), cy + R * Math.sin(q)];
    const p1: XY = [cx + rOuter * Math.cos(q), cy + rOuter * Math.sin(q)];
    g.line([p0[0], p0[1], p1[0], p1[1]], P.gold, 1.2, intro * outT * 0.45);
    matteDot(g, p1[0], p1[1], 4.2, i % 2 === 0 ? P.gold : P.green, intro * outT * 0.92);
  }

  // Continuous matte pulses orbiting the flywheel smoothly.
  for (let k = 0; k < 3; k++) {
    pulseDot(g, topArc, cycle(f, 110, k / 3), P.gold, intro * outT * 0.9, 5);
    pulseDot(g, botArc, cycle(f, 110, k / 3 + 0.16), P.cyan, intro * inT * 0.9, 5);
  }

  // Left unified base hub node & right specialists node.
  matteDot(g, cx - R, cy, 13, P.cyan, intro, {ring: P.white, ringSt: 2.0, main: true});
  matteDot(g, cx + R, cy, 13, P.gold, intro, {ring: P.white, ringSt: 2.0, main: true});
  ink(g, 'Unified Base', cx - R - 20, cy, 22, intro, P.cyan, 'right', 'anchor', 700);
  ink(g, '28 → 100s', cx, cy - R - 94, 26, intro * outT, P.gold, 'center', 'anchor', 700);
  ink(g, 'Scale-Out Specialists', cx, cy - R - 62, 20, intro * outT * 0.78, P.gloss, 'center', 'gloss');
  ink(g, 'Scale-In · Adaptive MOPD', cx, cy + R + 42, 23, intro * inT, P.cyan, 'center', 'anchor', 700);

  // ── Right: Clean minimalist rising staircase (Cycle 1 → Cycle 2 → Cycle 3).
  const sBox = [1040, 268, 670, 412] as const;
  const sDim = dimTo(stairT, 0.28);
  axisL(g, sBox, intro * sDim, {gridY: 4, main: true});
  ink(g, 'All-Domain Floor', sBox[0], sBox[1] - 26, 22, intro * sDim * 0.88, P.white, 'left', 'anchor', 700);

  const steps = [
    {label: 'Cycle 1', x: 1090, w: 160, h: 124, color: P.lightCyan, color2: P.blue, t: cyc1},
    {label: 'Cycle 2', x: 1295, w: 160, h: 232, color: P.cyan, color2: P.blue, t: cyc2},
    {label: 'Cycle 3', x: 1500, w: 160, h: 344, color: P.green, color2: P.blue, t: cyc3},
  ];
  const baseY = sBox[1] + sBox[3];

  for (let i = 0; i < steps.length; i++) {
    const st = steps[i];
    const hh = st.h * Math.max(0.08, st.t);
    const a = intro * sDim * dimTo(st.t, 0.35);
    gradBox(g, [st.x, baseY - hh, st.w, hh], st.color, st.color2, a, {
      dir: 'y',
      line: P.white,
      st: 1.35,
      fillAlpha: 0.88,
      main: true,
    });
    ink(g, st.label, st.x + st.w * 0.5, baseY + 30, 22, a, P.white, 'center', 'anchor', 700);
    // Dashed floor line extending from top of step to show rising capability floor.
    if (st.t > 0.3 && i < steps.length - 1) {
      const next = steps[i + 1];
      g.line([st.x + st.w, baseY - hh, next.x, baseY - hh], st.color, 1.4, a * 0.72, false, false, true);
    }
  }

  // Smooth upward trend arrow floating above the rising staircase.
  if (cyc2 > 0.1) {
    g.line([1160, baseY - 160, 1590, baseY - 376], P.gold, 2.6, intro * cyc2 * 0.9, true);
    ink(g, '每轮抬升全领域能力底座', 1375, baseY + 72, 20, intro * cyc2 * 0.78, P.gloss, 'center', 'gloss');
  }
}

// ── s12: algorithms_to_forge_infra_bridge (1745f, stableFrames=[829, 1483]) ─
// Pure causal engineering evolution into Forge (zero meta-transition text).
export function algorithmsToForgeBridge(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.45);

  const slabIn = ramp(f, 462, 110); // 2.74T model slab
  const trajIn = ramp(f, 690, 110); // 1M stateful sandboxes
  const expIn = ramp(f, 890, 110); // >40 vertical MOPD experts
  const collideT = ramp(f, 1080, 140); // hits naive sync RL barrier & fractures
  const forgeIn = ramp(f, 1340, 140); // barrier opens → Forge stack emerges! (done at 1480 < 1483!)

  // ── Left: The 3 massive physical workloads pushing rightward (x = 180..720).
  const leftX = 190;
  const barrierX = 1140;

  // 1) Crisp 2.74T Weight Slab (y = 204..294)
  const slabPush = mix(0, 110, slabIn * (1 - 0.35 * forgeIn));
  const slabX = leftX + slabPush;
  gradBox(g, [slabX, 204, 340, 88], P.blue, P.lightCyan, intro * Math.max(0.26, slabIn), {
    dir: 'x',
    line: P.white,
    st: 1.4,
    fillAlpha: 0.88,
    main: true,
  });
  mono(g, '2.74T', slabX + 170, 238, 32, intro * Math.max(0.3, slabIn), P.bg, 'center', 700);
  ink(g, 'Live Mutating Weights', slabX + 170, 272, 20, intro * Math.max(0.3, slabIn), P.bg, 'center', 'anchor', 700);

  // 2) Branching 1M Stateful Sandbox Trajectories (y = 396..524)
  const trajBaseX = leftX + mix(0, 80, trajIn * (1 - 0.35 * forgeIn));
  const trajA = intro * Math.max(0.24, trajIn);
  for (let k = -2; k <= 2; k++) {
    const p0: XY = [trajBaseX, 460];
    const p1: XY = [trajBaseX + 360, 460 + k * 28];
    const [s0, c1, c2, s3] = sCtlH(p0, p1);
    g.bezier(s0, c1, c2, s3, P.gold, {st: 2.0, a: trajA * 0.85, main: k === -2 || k === 2});
    if (trajIn > 0.3) {
      pulseDot(g, bezPath(s0, c1, c2, s3, 20), cycle(f, 88, (k + 2) * 0.19), P.gold, trajA, 4);
    }
  }
  ink(g, '1M-Token Stateful Sandboxes', trajBaseX + 180, 368, 22, trajA, P.gold, 'center', 'anchor', 700);

  // 3) >40 Vertical-Domain Expert Silhouettes (8 × 5 jewel-gradient grid, y = 606..718)
  const expBaseX = leftX + mix(0, 80, expIn * (1 - 0.35 * forgeIn));
  const expA = intro * Math.max(0.24, expIn);
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 8; c++) {
      const ex = expBaseX + c * 42;
      const ey = 610 + r * 22;
      const isGreen = (r + c) % 3 === 0;
      gradBox(g, [ex, ey, 28, 14], isGreen ? P.blue : P.purple, isGreen ? P.green : P.magenta, expA * 0.90, {
        dir: 'x',
        line: P.white,
        st: 1.0,
        fillAlpha: 0.88,
        main: r === 4 && c === 0,
      });
    }
  }
  ink(g, '> 40 MOPD Experts', expBaseX + 164, 582, 22, expA, P.green, 'center', 'anchor', 700);

  // Connecting pressure streams from the 3 workloads into the barrier (or smoothly through into Forge!).
  const streamTargetX = mix(barrierX - 18, 1216, forgeIn);
  for (const [sy, ty, colLine] of [
    [248, 276, P.cyan],
    [460, 460, P.gold],
    [662, 644, P.green],
  ] as const) {
    const p0: XY = [leftX + 465, sy];
    const p1: XY = [streamTargetX, ty];
    const [s0, c1, c2, s3] = sCtlH(p0, p1);
    g.bezier(s0, c1, c2, s3, colLine, {st: 2.2, a: intro * mix(0.45, 0.88, forgeIn), arrow: true, main: false});
    if (forgeIn > 0.25) {
      pulseDot(g, bezPath(s0, c1, c2, s3, 20), cycle(f, 74, sy / 900), colLine, intro * forgeIn, 4.8);
    }
  }

  // ── Center: Naive Synchronous RL Barrier (collides → fractures cleanly → dissolves as Forge opens!).
  const barrierVis = intro * (1 - ramp(f, 1320, 48)); // gone at f=1368 cleanly before Forge tagline!
  if (barrierVis > 0.005) {
    // Smooth dual-layer crossfade: neutral white/axis → coral fracture segments (zero hard cut!).
    const baseLayer = barrierVis * (1 - collideT);
    const fractureLayer = barrierVis * collideT;
    if (baseLayer > 0.005) {
      g.line([barrierX, 188, barrierX, 742], P.white, 2.6, baseLayer * 0.78, false, true, true);
    }
    if (fractureLayer > 0.005) {
      // Fractured coral barrier segments bending outward under workload stress.
      g.line([barrierX, 188, barrierX + 18 * collideT, 344], P.coral, 3.2, fractureLayer, false, true);
      g.line([barrierX - 16 * collideT, 376, barrierX + 22 * collideT, 540], P.coral, 3.2, fractureLayer, false, true);
      g.line([barrierX - 14 * collideT, 574, barrierX + 16 * collideT, 742], P.coral, 3.2, fractureLayer, false, true);
      ink(g, 'Memory · Comms · Tail Latency', barrierX + 24, 780, 21, fractureLayer, P.coral, 'right', 'gloss');
    }
    ink(g, 'Sync RL Barrier', barrierX, 152, 23, baseLayer * 0.9, P.gloss, 'center', 'anchor', 700);
    ink(g, 'Sync RL Barrier', barrierX, 152, 23, fractureLayer * 0.95, P.coral, 'center', 'anchor', 700);
    ink(g, '传统同步框架过载', barrierX, 118, 20, fractureLayer * 0.78, P.coral, 'center', 'gloss');
  }

  // ── Right: Forge Dedicated Post-Training Stack emerging smoothly on pure black!
  if (forgeIn > 0.005) {
    const fx = 1226;
    const fw = 504;
    const layers = [
      {y: 224, h: 104, name: 'Streaming Weight Sync', color: P.blue, color2: P.lightCyan},
      {y: 408, h: 104, name: 'Async Rollout Sandboxes', color: P.gold, color2: P.orange},
      {y: 592, h: 104, name: 'Decoupled 40+ Expert Prefill', color: P.blue, color2: P.green},
    ];
    ink(g, 'Forge', fx + fw * 0.5, 134, 46, intro * forgeIn, P.white, 'center', 'anchor', 700);
    ink(g, 'Dedicated Post-Training Stack · 后训练底座', fx + fw * 0.5, 180, 20, intro * forgeIn * 0.74, P.gloss, 'center', 'gloss');

    for (let i = 0; i < layers.length; i++) {
      const ly = layers[i];
      const slideX = mix(fx + 56, fx, forgeIn);
      gradBox(g, [slideX, ly.y, fw, ly.h], ly.color, ly.color2, intro * forgeIn, {
        dir: 'x',
        line: P.white,
        st: 1.4,
        fillAlpha: 0.88,
        main: true,
      });
      ink(g, ly.name, slideX + fw * 0.5, ly.y + ly.h * 0.5, 23, intro * forgeIn, P.bg, 'center', 'anchor', 700);
    }
    const forgeTagA = intro * ramp(f, 1384, 56); // starts 16f after barrier dissolves, done at 1440 < 1483
    braceH(g, fx, fx + fw, 728, 1, P.white, forgeTagA * 0.65, {depth: 14, st: 1.4});
    ink(g, 'Built from the ground up for trillion-scale RL', fx + fw * 0.5, 774, 21, forgeTagA * 0.82, P.gloss, 'center', 'gloss');
  }
}
