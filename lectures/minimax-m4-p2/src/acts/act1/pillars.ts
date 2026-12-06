// Scenes 1-3: Cold-Start Compute Ledger, Three Interlocking RL Pillars, and Harbor Triplet.
import {
  Clock,
  P,
  Stage,
  arc,
  clamp,
  col,
  cycle,
  frameBox,
  hBrace,
  ink,
  lerpBox,
  matteBox,
  matteGear,
  mix,
  mono,
  padlock,
  ramp,
  sCtl,
  sPath,
  span,
  spot,
  tex,
  tokenDot,
  trace,
  type Bounds,
  type Ink,
  type XY,
} from './kit';

// ── Scene 1: p2_opening_from_cold_start (frames=2276, stable=[1064, 1935]) ──────────────────
export function openingFromColdStart(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.45);
  const morph = ramp(f, 1180, 72); // Column smoothly compresses into compute bar origin
  const actBandPhase = cycle(f, 180);

  // Subtle breathing camera drift
  g.camera(1 + 0.012 * ramp(f, 1150, 900), 0, 0, [960, 450]);

  // Top floating concept formulas (zero header bars or boxes)
  const leftEqWrite = ramp(f, 138, 46);
  const leftEqAlpha = intro * mix(1, 0.34, ramp(f, 1490, 40));
  tex(
    g,
    `2.74\\text{T}\\;\\cdot\\;${col(P.cyan, '66\\text{B}')}\\;\\text{Active}\\;\\cdot\\;${col(P.green, '1\\text{M}')}`,
    500,
    98,
    34,
    {a: leftEqAlpha, write: leftEqWrite},
  );

  const rightEqWrite = ramp(f, 1550, 46);
  tex(
    g,
    `\\text{Post-Training RL} \\;=\\; ${col(P.gold, '21\\%')}\\;\\text{Pre-Train}`,
    1370,
    98,
    34,
    {a: intro * ramp(f, 1545, 22), write: rightEqWrite},
  );

  // ── Left Apparatus 1: 68-layer matte MoE column (morphs smoothly left/up when compute bar arrives)
  const colX = mix(240, 168, morph);
  const colW = mix(128, 72, morph);
  const colTop = mix(186, 174, morph);
  const colH = mix(496, 236, morph);
  const layers = 17; // 17 visual strata representing 68 layers (4 layers per slab)
  const slabH = colH / layers;
  const colVis = intro * mix(1, 0.44, morph);
  const activeReveal = ramp(f, 372, 34);
  const activeCenter = 2.5 + 11.5 * (0.5 - 0.5 * Math.cos(actBandPhase * 2 * Math.PI));

  for (let i = 0; i < layers; i++) {
    const sy = colTop + i * slabH;
    const dist = Math.abs(i - activeCenter);
    const activeW = clamp(1 - dist / 2.2) * activeReveal;
    const baseA = colVis * mix(0.32, 0.24, activeReveal);
    matteBox(g, [colX, sy + 1.2, colW, slabH - 2.4], P.blue, baseA, {
      line: P.white,
      st: 0.9,
      fillAlpha: 0.82,
      main: i === 0 || i === layers - 1,
    });
    if (activeW > 0.01) {
      matteBox(g, [colX, sy + 1.2, colW, slabH - 2.4], P.cyan, colVis * activeW * 0.92, {
        line: P.white,
        st: 1.25,
        fillAlpha: 0.88,
        main: false,
      });
    }
  }
  // Crisp outer 1.5px frame of the 68-layer tower
  frameBox(g, [colX, colTop, colW, colH], P.white, colVis * 0.85, {st: 1.4, main: true});

  // Annotations beside the column (finish fade-out strictly before compact label fades in)
  const colNotes = intro * (1 - ramp(f, 1170, 32));
  if (colNotes > 0.004) {
    const a274 = colNotes * ramp(f, 138, 30);
    const a66 = colNotes * ramp(f, 384, 30);
    const a1m = colNotes * ramp(f, 552, 30);
    const aSft = colNotes * ramp(f, 702, 30);

    // 2.74T total params pointer
    g.line([colX + colW + 14, colTop + 62, colX + colW + 84, colTop + 62], P.white, 1.4, a274 * 0.75);
    mono(g, '2.74T', colX + colW + 96, colTop + 56, 30, a274, P.white, 'left', 700);
    ink(g, '68-Layer MoE', colX + colW + 96, colTop + 88, 20, a274 * 0.88, P.gloss, 'left', 'gloss');

    // 66B active pointer tracking the live active window gently
    const py66 = colTop + colH * 0.48;
    g.line([colX + colW + 14, py66, colX + colW + 84, py66], P.cyan, 1.6, a66 * 0.9);
    mono(g, '66B', colX + colW + 96, py66 - 6, 30, a66, P.cyan, 'left', 700);
    ink(g, '激活参数', colX + colW + 96, py66 + 26, 20, a66 * 0.88, P.gloss, 'left', 'gloss');

    // 1M context horizontal rail
    const py1m = colTop + colH - 44;
    g.line([colX + colW + 14, py1m, colX + colW + 290 * a1m, py1m], P.green, 2.2, a1m, true);
    mono(g, '1M', colX + colW + 96, py1m - 30, 28, a1m, P.green, 'left', 700);
    ink(g, '上下文', colX + colW + 150, py1m - 30, 20, a1m * 0.88, P.gloss, 'left', 'gloss');

    // Cold-start base caption beneath column
    ink(g, 'SFT Cold-Start', colX + colW / 2, colTop + colH + 34, 23, aSft, P.white, 'center', 'anchor', 700);
    ink(g, '冷启动基座', colX + colW / 2, colTop + colH + 64, 20, aSft * 0.88, P.gloss, 'center', 'gloss');
  }
  // Compact label under shrunken tower during compute ledger phase (clean >= 50px gap above Compute Ledger)
  const compactLblA = intro * ramp(f, 1226, 26) * 0.76;
  if (compactLblA > 0.004) {
    ink(g, '68L MoE', colX + colW / 2, colTop + colH + 26, 20, compactLblA, P.gloss, 'center', 'gloss');
  }

  // ── Left Apparatus 2: Proportional 3-Segment Matte Compute Bar (100% / 20% / 21%)
  const barIn = ramp(f, 1460, 42);
  if (barIn > 0.004) {
    const bx = 168;
    const by = 576;
    const bw = 688;
    const bh = 86;
    const totalPct = 141; // 100 + 20 + 21
    const wPre = bw * (100 / totalPct);
    const wMid = bw * (20 / totalPct);
    const wRl = bw * (21 / totalPct);

    // Spotlight envelopes synced to narration (21% at 1620, Pre at 1680, Mid 20% at 1794)
    const rlPeak = span(f, 1595, 1775, 28, 30);
    const midPeak = span(f, 1775, 1900, 26, 30);
    const allSettle = ramp(f, 1890, 36);

    const aPre = barIn * mix(spot(0, 0.28), 0.88, clamp(allSettle + (1 - rlPeak) * (1 - midPeak) * 0.5));
    const aMid = barIn * mix(spot(midPeak, 0.24), 0.94, allSettle);
    const aRl = barIn * mix(spot(rlPeak, 0.34), 1.0, clamp(allSettle + rlPeak));

    // Pre-Training 100%
    matteBox(g, [bx, by, wPre * barIn, bh], P.blue, aPre, {
      line: P.white,
      st: 1.25,
      fillAlpha: 0.84,
      main: true,
    });
    mono(g, '100%', bx + wPre / 2, by + bh / 2 - 2, 28, aPre, P.bg, 'center', 700);
    ink(g, '预训练', bx + wPre / 2, by + bh + 32, 20, aPre, P.gloss, 'center', 'gloss');

    // Mid-Training 20%
    const xMid = bx + wPre;
    matteBox(g, [xMid, by, wMid * barIn, bh], P.lightCyan, aMid, {
      line: P.white,
      st: 1.25,
      fillAlpha: 0.84,
      main: true,
    });
    mono(g, '20%', xMid + wMid / 2, by + bh / 2 - 2, 22, aMid, P.bg, 'center', 700);
    ink(g, 'Mid', xMid + wMid / 2, by - 26, 20, aMid, P.lightCyan, 'center', 'anchor', 700);

    // Post-Training RL + MOPD 21%
    const xRl = xMid + wMid;
    matteBox(g, [xRl, by, wRl * barIn, bh], P.gold, aRl, {
      line: P.white,
      st: 1.5,
      fillAlpha: 0.9,
      main: true,
    });
    mono(g, '21%', xRl + wRl / 2, by + bh / 2 - 2, 24, aRl, P.bg, 'center', 700);
    ink(g, 'RL + MOPD', xRl + wRl / 2, by + bh + 32, 20, aRl, P.gold, 'center', 'anchor', 700);

    // Gliding 1.5px Manim SurroundingRectangle tracking 21% RL -> 20% Mid -> 21% RL
    const toMid = ramp(f, 1770, 34);
    const backRl = ramp(f, 1888, 34);
    const midBox: Bounds = [xMid - 6, by - 6, wMid + 12, bh + 12];
    const rlBox: Bounds = [xRl - 6, by - 6, wRl + 12, bh + 12];
    const focusBox = lerpBox(rlBox, midBox, toMid * (1 - backRl));
    frameBox(g, focusBox, P.gold, barIn * ramp(f, 1595, 28) * 0.92, {
      st: 1.5,
      main: false,
    });

    // Subtle compute ledger caption cleanly positioned below 68L MoE
    ink(g, 'Compute Ledger', bx, by - 66, 22, barIn * 0.9, P.white, 'left', 'anchor', 700);
  }

  // ── Right Apparatus: Matte Fig 2 Non-Saturating RL Scaling Curve (1x -> 100x)
  const plotIn = intro * ramp(f, 880, 40);
  const px0 = 1010;
  const px1 = 1750;
  const py0 = 212;
  const py1 = 668;
  const pw = px1 - px0;
  const ph = py1 - py0;

  // Quiet matte horizontal gridlines (authentic p1_10 / p1_14 hairlines)
  for (let k = 1; k <= 4; k++) {
    const gy = mix(py1, py0, k / 4);
    g.line([px0, gy, px1, gy], P.axis, 1, plotIn * 0.28);
  }
  // Crisp L-axes
  g.line([px0, py1, px1, py1], P.white, 1.6, plotIn * 0.92, true, true);
  g.line([px0, py1, px0, py0], P.white, 1.6, plotIn * 0.92, true, true);

  // Quiet source citation (no pill, no border)
  ink(g, 'Fig 2', px1 - 6, py0 + 18, 18, plotIn * 0.42, P.gloss, 'right', 'source');

  // Axis labels
  ink(g, 'Composite Index', px0 + 14, py0 - 18, 20, plotIn * 0.88, P.gloss, 'left', 'gloss');
  ink(g, 'Relative RL Compute (log)', (px0 + px1) / 2, py1 + 66, 20, plotIn * 0.88, P.gloss, 'center', 'gloss');

  // Log-scale ticks: 1x, 10x, 100x
  const ticks: readonly [number, string, number][] = [
    [0.06, '1×', 2070],
    [0.5, '10×', 2100],
    [0.94, '100×', 2136],
  ];
  for (const [u, lbl, beat] of ticks) {
    const tx = px0 + pw * u;
    const hi = ramp(f, beat, 24);
    g.line([tx, py1, tx, py1 + 9], P.white, 1.5, plotIn * 0.85);
    mono(g, lbl, tx, py1 + 32, 22, plotIn * mix(0.75, 1, hi), P.white, 'center', 700);
    if (hi > 0.01) {
      mono(g, lbl, tx, py1 + 32, 22, plotIn * hi, P.gold, 'center', 700);
    }
  }

  // Smooth non-saturating log curve with sample checkpoints
  const curvePts: XY[] = Array.from({length: 61}, (_, i) => {
    const u = i / 60; // 0..1 corresponding to 1x..100x
    const yNorm = 0.12 + 0.78 * Math.pow(u, 0.86) + 0.05 * Math.sin(u * Math.PI);
    return [px0 + pw * mix(0.06, 0.94, u), py1 - ph * yNorm];
  });
  const curveDraw = clamp(ramp(f, 1060, 140) * 0.35 + ramp(f, 1965, 195) * 0.65);
  const shownCurve = trace(curvePts, curveDraw);
  if (shownCurve.length >= 2) {
    g.path(shownCurve, P.gold, 3.2, plotIn, true);
  }

  // Crisp matte sample dots along the curve
  const samples = [0.0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.84, 1.0];
  for (const su of samples) {
    const dotIn = clamp((curveDraw - su) / 0.06);
    if (dotIn <= 0.01) continue;
    const idx = Math.min(curvePts.length - 1, Math.round(su * (curvePts.length - 1)));
    const [dx, dy] = curvePts[idx];
    g.dot(dx, dy, 6.5 * dotIn, P.white, plotIn * dotIn);
    g.dot(dx, dy, 4.4 * dotIn, P.gold, plotIn * dotIn);
  }

  // Zero Loss Spikes + Non-saturating callout
  const zeroIn = plotIn * ramp(f, 1908, 32);
  if (zeroIn > 0.004) {
    const zx = px0 + pw * 0.32;
    const zy = py0 + 78;
    g.dot(zx, zy, 5.5, P.green, zeroIn);
    mono(g, '0 Loss Spikes', zx + 18, zy, 22, zeroIn, P.green, 'left', 700);
    ink(g, '零损失尖峰', zx + 18, zy + 30, 20, zeroIn * 0.88, P.gloss, 'left', 'gloss');
  }
}

// ── Scene 2: three_coupled_rl_pillars (frames=2347, stable=[1068, 1995]) ────────────────────
export function threeCoupledRlPillars(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.45);

  // Spotlight envelopes synced to First (666), Second (960), Third (1692), All (2160)
  const w1 = span(f, 640, 960, 28, 30);
  const w2 = span(f, 960, 1690, 28, 30);
  const w3 = span(f, 1690, 2170, 28, 30);
  const introAll = 1 - ramp(f, 640, 28);
  const outroAll = ramp(f, 2150, 36);
  const unison = clamp(introAll + outroAll);

  const a1 = intro * spot(clamp(w1 + unison), 0.24);
  const a2 = intro * spot(clamp(w2 + unison), 0.24);
  const a3 = intro * spot(clamp(w3 + unison), 0.24);

  // Exact interlocking mechanical gear geometry (teeth kiss & turn in opposite phase!)
  const r2Pitch = 186;
  const r1Pitch = 148.8; // ratio 20:16 = 5:4
  const d12 = r1Pitch + r2Pitch; // 334.8
  const tilt = 0.22; // gentle natural triangle offset
  const c2: XY = [960, 412];
  const c1: XY = [c2[0] - d12 * Math.cos(tilt), c2[1] + d12 * Math.sin(tilt)];
  const c3: XY = [c2[0] + d12 * Math.cos(tilt), c2[1] + d12 * Math.sin(tilt)];

  // Smooth continuous rotation
  const baseAngle = f * 0.0085;
  const ang2 = baseAngle;
  const ang1 = -baseAngle * (20 / 16) + 0.16;
  const ang3 = -baseAngle * (20 / 16) + 0.16;

  // Draw the three meshed matte gears (annular spokes keep hub labels 100% clear!)
  matteGear(g, c1[0], c1[1], 160, 96, 16, ang1, P.green, a1, {fillAlpha: 0.2, spokes: 4, main: true});
  matteGear(g, c3[0], c3[1], 160, 96, 16, ang3, P.cyan, a3, {fillAlpha: 0.2, spokes: 4, main: true});
  matteGear(g, c2[0], c2[1], 198, 114, 20, ang2, P.gold, a2, {fillAlpha: 0.22, spokes: 5, main: true});

  // Gliding 1.5px gold Manim tracking halo following active pillar c1 -> c2 -> c3
  const toP2 = ramp(f, 945, 38);
  const toP3 = ramp(f, 1675, 38);
  const haloX = mix(mix(c1[0], c2[0], toP2), c3[0], toP3);
  const haloY = mix(mix(c1[1], c2[1], toP2), c3[1], toP3);
  const haloR = mix(mix(174, 212, toP2), 174, toP3);
  const haloA = intro * span(f, 640, 2170, 28, 34) * 0.82;
  if (haloA > 0.004) {
    g.path(arc(haloX, haloY, haloR, 0, 2 * Math.PI, 56), P.gold, 1.5, haloA);
  }

  // Clean hub labels inside each gear
  ink(g, 'MSynth', c1[0], c1[1] - 10, 26, a1, P.white, 'center', 'anchor', 700);
  ink(g, '任务工厂', c1[0], c1[1] + 22, 20, a1 * 0.9, P.green, 'center', 'gloss');

  ink(g, '28 Experts', c2[0], c2[1] - 20, 27, a2, P.white, 'center', 'anchor', 700);
  ink(g, '+ MOPD', c2[0], c2[1] + 12, 24, a2, P.gold, 'center', 'anchor', 700);
  ink(g, '多师蒸馏', c2[0], c2[1] + 44, 20, a2 * 0.88, P.gloss, 'center', 'gloss');

  ink(g, 'Forge', c3[0], c3[1] - 18, 26, a3, P.white, 'center', 'anchor', 700);
  ink(g, '+ AFlow', c3[0], c3[1] + 14, 23, a3, P.cyan, 'center', 'anchor', 700);
  ink(g, '执行底座', c3[0], c3[1] + 44, 20, a3 * 0.88, P.gloss, 'center', 'gloss');

  // Co-evolution closed feedback arc beneath the three gears
  const loopIn = intro * ramp(f, 520, 44);
  const pLoop0: XY = [c3[0] + 24, c3[1] + 178];
  const pLoop1: XY = [c1[0] - 24, c1[1] + 178];
  const loopPts: XY[] = Array.from({length: 41}, (_, i) => {
    const t = i / 40;
    const x = mix(pLoop0[0], pLoop1[0], t);
    const y = mix(pLoop0[1], pLoop1[1], t) + 74 * Math.sin(t * Math.PI);
    return [x, y];
  });
  g.bezier(pLoop0, [1180, 768], [740, 768], pLoop1, P.lightCyan, {
    st: 2.0,
    a: loopIn * 0.72,
    t: loopIn,
    arrow: true,
    main: true,
  });
  for (let k = 0; k < 3; k++) {
    tokenDot(g, loopPts, cycle(f, 210, k / 3), P.lightCyan, loopIn * 0.9, 5);
  }
  ink(g, '闭环协同演进', 960, 782, 21, loopIn * 0.86, P.gloss, 'center', 'gloss');

  // Clean unboxed side/top focus callouts (zero cards, zero borders)
  // Pillar 1 callout on far left
  const call1 = intro * clamp(w1 + outroAll * 0.6);
  ink(g, 'Verifiable', 246, 444, 25, call1, P.green, 'center', 'anchor', 700);
  ink(g, 'Hack-Resistant', 246, 478, 22, call1 * 0.92, P.white, 'center', 'anchor');
  ink(g, '可验证 防作弊', 246, 512, 20, call1 * 0.85, P.gloss, 'center', 'gloss');
  g.line([362, 478, c1[0] - 178, 478], P.green, 1.4, call1 * 0.75);

  // Pillar 2 centered formula floating above center gear (writes 1400..1446, clean on stableFrames)
  const eq2Write = ramp(f, 1400, 46);
  tex(g, `${col(P.gold, '28')}\\;\\text{Experts} \\;\\xrightarrow{\\;\\text{MOPD}\\;}\\; ${col(P.gold, '100\\text{s}')}`, 960, 102, 36, {
    a: intro * clamp(ramp(f, 1396, 20)),
    write: eq2Write,
  });
  ink(g, '多轮专家扩展', 960, 152, 20, intro * ramp(f, 1490, 32) * 0.85, P.gloss, 'center', 'gloss');

  // Pillar 3 callout on far right
  const call3 = intro * clamp(w3 + outroAll * 0.6);
  ink(g, 'Long-Horizon', 1674, 444, 25, call3, P.cyan, 'center', 'anchor', 700);
  ink(g, 'Fast & Stable', 1674, 478, 22, call3 * 0.92, P.white, 'center', 'anchor');
  ink(g, '异构集群高吞吐', 1674, 512, 20, call3 * 0.85, P.gloss, 'center', 'gloss');
  g.line([c3[0] + 178, 478, 1558, 478], P.cyan, 1.4, call3 * 0.75);
}

// ── Scene 3: harbor_triplet_standard (frames=2367, stable=[1098, 2012]) ─────────────────────
export function harborTripletStandard(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.45);
  const split = ramp(f, 340, 72); // Single Harbor block physically opens into 3 matte tiles

  // Top centered tuple equation (writes 355..402, complete well before stableFrames[0]=1098)
  tex(
    g,
    `\\text{Harbor} \\;=\\; \\bigl(${col(P.cyan, '\\text{Query}')},\\;${col(P.green, '\\text{World}')},\\;${col(P.coral, '\\text{Verifier}')}\\bigr)`,
    960,
    96,
    38,
    {a: intro * ramp(f, 345, 22), write: ramp(f, 355, 46)},
  );

  // Spotlight envelopes: Query (560..860), World (860..1360), Verifier (1360..1870), Domains (1880..)
  const wQ = span(f, 560, 860, 26, 28);
  const wW = span(f, 860, 1360, 26, 28);
  const wV = span(f, 1360, 1880, 26, 28);
  const preSpot = 1 - ramp(f, 560, 26);
  const postSpot = ramp(f, 1870, 34);
  const allOn = clamp(preSpot + postSpot);

  const aQ = intro * spot(clamp(wQ + allOn), 0.24);
  const aW = intro * spot(clamp(wW + allOn), 0.24);
  const aV = intro * spot(clamp(wV + allOn), 0.24);

  // Physical horizontal split of the 3 crisp matte tiles (y = 204..430)
  const tileW = 344;
  const tileH = 226;
  const tileY = 204;
  const xCenter = 960 - tileW / 2; // 788
  const xQ = mix(xCenter, 344, split);
  const xW = xCenter;
  const xV = mix(xCenter, 1232, split);

  // Strictly finish unified Harbor fade-out (f=326..348) well BEFORE separated tile labels appear (f=400..424)
  const unifiedA = intro * (1 - ramp(f, 326, 22));
  if (unifiedA > 0.004) {
    matteBox(g, [xCenter, tileY, tileW, tileH], P.blue, unifiedA, {
      line: P.white,
      st: 1.5,
      fillAlpha: 0.82,
      main: true,
    });
    ink(g, 'Harbor', 960, tileY + tileH / 2 - 10, 34, unifiedA, P.bg, 'center', 'anchor', 700);
    ink(g, '统一任务接口', 960, tileY + tileH / 2 + 28, 21, unifiedA * 0.9, P.bg, 'center', 'gloss');
  }

  const tileBoxIn = ramp(f, 346, 26);
  const tileTextIn = ramp(f, 400, 24);
  if (tileBoxIn > 0.004) {
    // Tile 1: Query
    matteBox(g, [xQ, tileY, tileW, tileH], P.cyan, aQ * tileBoxIn, {
      line: P.white,
      st: 1.4,
      fillAlpha: 0.2,
      main: true,
    });
    matteBox(g, [xQ, tileY, tileW, 44], P.cyan, aQ * tileBoxIn, {
      line: P.white,
      st: 1.25,
      fillAlpha: 0.88,
      main: false,
    });
    ink(g, 'Query', xQ + tileW / 2, tileY + 23, 24, aQ * tileTextIn, P.bg, 'center', 'anchor', 700);
    mono(g, 'instruction.md', xQ + tileW / 2, tileY + 102, 23, aQ * tileTextIn, P.white, 'center', 700);
    ink(g, 'Solution-Agnostic', xQ + tileW / 2, tileY + 148, 20, aQ * tileTextIn * 0.92, P.lightCyan, 'center', 'anchor');
    ink(g, '自然语言目标', xQ + tileW / 2, tileY + 184, 20, aQ * tileTextIn * 0.88, P.gloss, 'center', 'gloss');

    // Tile 2: World
    matteBox(g, [xW, tileY, tileW, tileH], P.green, aW * tileBoxIn, {
      line: P.white,
      st: 1.4,
      fillAlpha: 0.2,
      main: true,
    });
    matteBox(g, [xW, tileY, tileW, 44], P.green, aW * tileBoxIn, {
      line: P.white,
      st: 1.25,
      fillAlpha: 0.88,
      main: false,
    });
    ink(g, 'World', xW + tileW / 2, tileY + 23, 24, aW * tileTextIn, P.bg, 'center', 'anchor', 700);
    mono(g, 'environment/', xW + tileW / 2, tileY + 102, 23, aW * tileTextIn, P.white, 'center', 700);
    ink(g, 'Isolated Reproducible', xW + tileW / 2, tileY + 148, 20, aW * tileTextIn * 0.92, P.green, 'center', 'anchor');
    ink(g, '隔离可复现环境', xW + tileW / 2, tileY + 184, 20, aW * tileTextIn * 0.88, P.gloss, 'center', 'gloss');

    // Tile 3: Verifier
    matteBox(g, [xV, tileY, tileW, tileH], P.coral, aV * tileBoxIn, {
      line: P.white,
      st: 1.4,
      fillAlpha: 0.2,
      main: true,
    });
    matteBox(g, [xV, tileY, tileW, 44], P.coral, aV * tileBoxIn, {
      line: P.white,
      st: 1.25,
      fillAlpha: 0.88,
      main: false,
    });
    ink(g, 'Verifier', xV + tileW / 2, tileY + 23, 24, aV * tileTextIn, P.bg, 'center', 'anchor', 700);
    mono(g, 'tests/', xV + tileW / 2, tileY + 102, 23, aV * tileTextIn, P.white, 'center', 700);
    ink(g, 'Assertions & Rubrics', xV + tileW / 2, tileY + 148, 20, aV * tileTextIn * 0.92, P.coral, 'center', 'anchor');
    ink(g, '可执行断言与评分', xV + tileW / 2, tileY + 184, 20, aV * tileTextIn * 0.88, P.gloss, 'center', 'gloss');

    // Gliding 1.5px gold Manim SurroundingRectangle tracking Query -> World -> Verifier
    const toW = ramp(f, 848, 36);
    const toV = ramp(f, 1348, 36);
    const curX = mix(mix(xQ, xW, toW), xV, toV);
    const trackA = intro * span(f, 560, 1875, 24, 30) * 0.9;
    if (trackA > 0.004) {
      frameBox(g, [curX - 7, tileY - 7, tileW + 14, tileH + 14], P.gold, trackA, {st: 1.5});
    }

    // Strictly Hidden dashed veil + padlock sliding shut at 1690
    const veil = ramp(f, 1690, 38);
    if (veil > 0.004) {
      const vx = xV - 34;
      const vy1 = mix(tileY - 14, tileY + tileH + 18, veil);
      g.line([vx, tileY - 14, vx, vy1], P.coral, 2.4, aV * veil, false, false, true);
      padlock(g, vx, tileY + tileH / 2, 24, P.coral, aV * veil);
      frameBox(g, [xV - 8, tileY - 8, tileW + 16, tileH + 16], P.coral, aV * veil * 0.88, {st: 1.5, dashed: true});
      ink(g, 'Hidden During Rollout', xV + tileW / 2, tileY + tileH + 40, 20, aV * veil, P.coral, 'center', 'anchor', 700);
    }
  }

  // ── Middle-Lower Detail Rail: World Packaging Forms (visible during World beat & guarantees stableFrames[0] height!)
  const worldStrip = intro * span(f, 920, 1870, 30, 34);
  if (worldStrip > 0.004) {
    const forms: readonly [string, number][] = [
      ['Container', 1030],
      ['Snapshot', 1080],
      ['Desktop', 1176],
      ['Network', 1272],
    ];
    const fw = 190;
    const fg = 24;
    const totalW = forms.length * fw + (forms.length - 1) * fg;
    const sx = 960 - totalW / 2;
    const sy = 532;
    hBrace(g, xW + 24, xW + tileW - 24, tileY + tileH + 18, 1, P.green, worldStrip * 0.72, 12);
    for (let i = 0; i < forms.length; i++) {
      const [name, beat] = forms[i];
      const fx = sx + i * (fw + fg);
      const itemOn = ramp(f, beat, 26);
      const a = worldStrip * spot(itemOn, 0.28);
      matteBox(g, [fx, sy, fw, 62], P.green, a, {line: P.white, st: 1.25, fillAlpha: mix(0.12, 0.28, itemOn), main: true});
      ink(g, name, fx + fw / 2, sy + 32, 22, a, P.white, 'center', 'anchor', 700);
    }
  }

  // ── Lower Apparatus: 4 Floating Agentic Domain Tracks (1880..2367)
  const domIn = intro * ramp(f, 1880, 44);
  if (domIn > 0.004) {
    const domains: readonly [string, string, Ink, number][] = [
      ['Coding', '代码工程', P.cyan, 2094],
      ['Cowork', '办公协同', P.green, 2148],
      ['Computer Use', '桌面操作', P.gold, 2196],
      ['Cybersecurity', '网络安全', P.purple, 2280],
    ];
    const dw = 310;
    const dh = 76;
    const dgap = 46;
    const totalDw = domains.length * dw + (domains.length - 1) * dgap;
    const dx0 = 960 - totalDw / 2;
    const dy = 668;
    const originX = 960;
    const originY = tileY + tileH + 10;

    for (let i = 0; i < domains.length; i++) {
      const [en, zh, color, beat] = domains[i];
      const dx = dx0 + i * (dw + dgap);
      const dcx = dx + dw / 2;
      const hi = ramp(f, beat, 26);
      const a = domIn * spot(hi, 0.34);

      const [p0, c1, c2, p1] = sCtl([originX, originY], [dcx, dy - 6]);
      g.bezier(p0, c1, c2, p1, color, {st: 2, a: a * 0.85, t: domIn, arrow: true, main: false});
      tokenDot(g, sPath([originX, originY], [dcx, dy - 6]), cycle(f, 110, i * 0.25), color, a, 5.5);

      matteBox(g, [dx, dy, dw, dh], color, a, {
        line: P.white,
        st: 1.4,
        fillAlpha: mix(0.18, 0.32, hi),
        main: true,
      });
      ink(g, en, dcx, dy + 28, 24, a, P.white, 'center', 'anchor', 700);
      ink(g, zh, dcx, dy + 56, 20, a * 0.88, P.gloss, 'center', 'gloss');
    }
  }
}
