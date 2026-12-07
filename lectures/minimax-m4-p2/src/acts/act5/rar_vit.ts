// Act 5 · Scenes 4–6: DSpark Drift Question (Fig 27), RAR Entropy Spectrum + Reveal (Fig 27), Shared Vision Encoder (EPD).
// Refined 3Blue1Brown Cinema: smooth adjacent-hue gradients, crisp borders, restrained focal hero dot glow (glow=0 on rect/text).
import {
  Clock,
  P,
  Stage,
  cite,
  clamp,
  col,
  dimTo,
  down,
  hBrace,
  hGrid,
  hPath,
  ink,
  matteMorph,
  matteRect,
  matteStream,
  mix,
  mono,
  pieGauge,
  ramp,
  span,
  spotWin,
  surroundRect,
  tex,
  trace,
  type Ink,
  type XY,
} from './kit';

// Shared empirical Fig 27 trajectory curves (RL Steps 0..50, EAL 4.10..4.70)
const FIG27_STEPS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50] as const;
const FIG27_FROZEN = [4.42, 4.40, 4.38, 4.35, 4.33, 4.31, 4.29, 4.28, 4.26, 4.24, 4.23] as const;
const FIG27_UNIFORM = [4.42, 4.43, 4.39, 4.36, 4.34, 4.32, 4.30, 4.28, 4.27, 4.25, 4.24] as const;
const FIG27_RAR = [4.42, 4.46, 4.49, 4.52, 4.50, 4.55, 4.53, 4.56, 4.54, 4.58, 4.57] as const;

function mapFig27(
  vals: readonly number[],
  x0: number,
  x1: number,
  yBot: number,
  yTop: number,
): XY[] {
  const yMin = 4.1;
  const yMax = 4.7;
  return FIG27_STEPS.map((s, i) => [
    mix(x0, x1, s / 50),
    mix(yBot, yTop, (vals[i] - yMin) / (yMax - yMin)),
  ]);
}

// ── Scene 4: DSpark Draft Drift Question (Fig 27, kind=question, 1864f + 180f hold, stableFrames: [876, 1584]) ──
export function dsparkDraftDriftQuestion(g: Stage, b: Clock) {
  const f = b.frame;
  // Question scene: NO down() fade-out so frame (frames - 1) stays crisp during the 180f automatic countdown hold!
  const a = b.intro(0.45);
  if (a <= 0.002) return;

  // Word frames: 162 "DSpark", 402 "Figure 27", 450 "50 RL steps", 612 "frozen",
  // 804 "4.42", 888 "4.23", 1152 "co-training", 1200 "uniform", 1440 "collapses", 1572 "Why"
  const axisIn = ramp(f, 80, 38);
  const frozenT = span(f, 575, 920);
  const unifT = span(f, 1135, 1500);
  const qIn = ramp(f, 1555, 36);

  // Top centered intrinsic formula (NO slide header bar)
  tex(
    g,
    `${col(P.cyan, '\\text{DSpark (5-Layer Draft Head)}')}\\;:\\;\\mathrm{EAL}(t)\\;\\text{over }50\\text{ RL Steps}`,
    960,
    84,
    30,
    {a},
  );

  // Single ultra-clean matte Fig 27 coordinate plot on pure #000000
  // Bounds x: 280..1620 (69.8% width), y: 185..700 (57.9% height).
  // Leaves (960, 831) & y=745..890 completely open for the automatic 180f #FFD43B countdown arc!
  const x0 = 280;
  const x1 = 1620;
  const yTop = 185;
  const yBot = 700;
  const yMin = 4.1;
  const yMax = 4.7;
  const toY = (v: number) => mix(yBot, yTop, (v - yMin) / (yMax - yMin));
  const toX = (s: number) => mix(x0, x1, s / 50);

  // Ultra-quiet horizontal hairlines (like p2_10.png)
  const yTicks = [4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7];
  hGrid(g, x0, x1, yTicks.map(toY), a * axisIn, {alpha: 0.26});

  // Crisp axes (main: true)
  g.line([x0, yBot, x1, yBot], P.white, 1.5, a * axisIn * 0.85, false, true);
  g.line([x0, yTop, x0, yBot], P.white, 1.5, a * axisIn * 0.85, false, true);

  for (const yt of yTicks) {
    mono(g, yt.toFixed(1), x0 - 16, toY(yt), 20, a * axisIn * 0.78, P.gloss, 'right');
  }
  ink(g, 'EAL (Tokens)', x0 - 16, yTop - 32, 21, a * axisIn * 0.85, P.gloss, 'right', 'gloss');

  for (const s of [0, 10, 20, 30, 40, 50]) {
    const sx = toX(s);
    g.line([sx, yBot, sx, yBot + 8], P.white, 1.2, a * axisIn * 0.75);
    mono(g, String(s), sx, yBot + 26, 20, a * axisIn * 0.78, P.gloss);
  }
  ink(g, 'RL Steps', x1, yBot + 58, 21, a * axisIn * 0.82, P.gloss, 'right', 'gloss');

  // Subtle horizontal reference hairline at initial EAL = 4.42
  const refY = toY(4.42);
  g.line([x0, refY, x1, refY], P.axis, 1.2, a * ramp(f, 550, 35) * 0.65, false, false, true);

  // Curve 1: Frozen DSpark (4.42 -> 4.23, matte coral)
  const frozenPts = mapFig27(FIG27_FROZEN, x0, x1, yBot, yTop);
  const frozenPart = trace(frozenPts, frozenT);
  if (frozenPart.length >= 2) {
    g.path(frozenPart, P.coral, 3.6, a, true);
    const tip = frozenPart[frozenPart.length - 1];
    g.dot(tip[0], tip[1], 5.8, P.coral, a, false, 6);
    g.dot(tip[0], tip[1], 2.2, P.white, a);
  }
  // Start dot at (0, 4.42)
  const startDotA = a * ramp(f, 580, 25);
  g.dot(toX(0), toY(4.42), 5.5, P.coral, startDotA);
  mono(g, '4.42', toX(0) + 16, toY(4.42) - 18, 22, startDotA, P.coral, 'left');

  // Frozen endpoint & -0.2 drop bracket
  const frozEndA = a * ramp(f, 880, 35);
  if (frozEndA > 0.004) {
    const ex = toX(50);
    const ey = toY(4.23);
    g.line([ex + 22, refY, ex + 22, ey], P.coral, 1.5, frozEndA, true);
    mono(g, '4.23', ex + 36, ey, 24, frozEndA, P.coral, 'left');
    ink(g, 'Frozen DSpark', ex + 36, ey + 28, 20, frozEndA, P.coral, 'left', 'anchor', 700);
    mono(g, '-0.2', ex + 36, (refY + ey) * 0.5, 22, frozEndA * 0.9, P.coral, 'left');
  }

  // Curve 2: Online Joint Co-Training with Uniform Anchor Sampling (dashed matte purple, collapses right on top!)
  const unifPts = mapFig27(FIG27_UNIFORM, x0, x1, yBot, yTop);
  const unifPart = trace(unifPts, unifT);
  if (unifPart.length >= 2) {
    g.path(unifPart, P.purple, 3.2, a, true, true);
    const tip = unifPart[unifPart.length - 1];
    g.dot(tip[0], tip[1], 5.4, P.purple, a, false, 6);
    g.dot(tip[0], tip[1], 2.0, P.white, a);
  }
  const unifEndA = a * ramp(f, 1450, 35);
  if (unifEndA > 0.004) {
    const ex = toX(50);
    // Placed strictly inside the open band between 4.4 (y=442.5) and 4.3 (y=528.3) gridlines
    ink(g, 'Uniform Co-Training', ex - 18, 472, 22, unifEndA, P.purple, 'right', 'anchor', 700);
    ink(g, '均匀锚点共训照样下滑', ex - 18, 502, 20, unifEndA, P.gloss, 'right', 'gloss');
  }

  // Quiet floating golden `?` & question strictly inside open horizontal grid bands (zero line hits, clear of timer!)
  if (qIn > 0.004) {
    const hoverY = 228 + 4 * Math.sin((f - 1555) / 28);
    ink(g, '?', 1290, hoverY, 64, a * qIn, P.gold, 'center', 'question', 700);
    ink(g, 'Why does online co-training fail?', 1290, 298, 24, a * qIn, P.gold, 'center', 'question', 700);
    ink(g, '为何持续在线共训也救不回接受长度？', 1290, 330, 21, a * qIn, P.gloss, 'center', 'gloss');
  }

  cite(g, 'Fig 27', 1800, 862, a * ramp(f, 380, 40));
}

// ── Scene 5: Rollout Anchor Replay (RAR) Entropy Spectrum + Fig 27 Reveal (1996f, stableFrames: [941, 1697]) ──
export function rolloutAnchorReplayReveal(g: Stage, b: Clock) {
  const f = b.frame;
  const end = b.row.frames;
  const a = b.intro(0.45) * down(f, end, 26);
  if (a <= 0.002) return;

  // Word frames: 276 "low-entropy", 534 "rejections", 594 "high-entropy", 768 "anchor",
  // 912 "Uniform sampling", 1404 "RAR", 1506 "rejection positions", 1860 "4.4 to 4.6"
  const rejMorph = span(f, 465, 625);
  const unifShow = spotWin(f, 905, 965, 1265, 1340);
  const rarLock = span(f, 1310, 1465);
  const rarCurveT = span(f, 1545, 1860);

  // Top centered formula floating on #000000
  tex(
    g,
    `${col(P.green, '\\text{RAR}')}\\;:\\; a \\sim ${col(P.coral, '\\mathcal{D}_{\\mathrm{reject}}(\\text{High-Entropy})')}\\;\\Longrightarrow\\;\\mathrm{EAL}\\in ${col(P.green, '[4.4,\\,4.6]')}`,
    960,
    82,
    30,
    {a},
  );

  // ── Left Hero: Token Entropy Spectrum (direct homage to 3B1B p1_10.png!) ──
  // x: 115..925, y: 215..780
  const ex0 = 135;
  const ex1 = 925;
  const eyTop = 230;
  const eyBot = 595;
  const eH = eyBot - eyTop;
  const leftIn = ramp(f, 70, 35);

  // Ultra-quiet horizontal entropy hairlines (0..8 bits)
  for (let bits = 0; bits <= 8; bits += 2) {
    const gy = eyBot - (bits / 8) * eH;
    g.line([ex0, gy, ex1, gy], P.axis, 1.0, a * leftIn * 0.28);
    mono(g, `${bits}b`, ex0 - 12, gy, 20, a * leftIn * 0.68, P.gloss, 'right');
  }
  g.line([ex0, eyBot, ex1, eyBot], P.white, 1.3, a * leftIn * 0.85, false, true);

  type Tok = {txt: string; bits: number; acc: number; hard: boolean};
  const toks: readonly Tok[] = [
    {txt: 'def', bits: 0.6, acc: 0.98, hard: false},
    {txt: 'solve', bits: 6.5, acc: 0.14, hard: true},
    {txt: '(', bits: 0.4, acc: 0.99, hard: false},
    {txt: 'x', bits: 1.1, acc: 0.92, hard: false},
    {txt: '):', bits: 0.5, acc: 0.97, hard: false},
    {txt: 'if', bits: 5.9, acc: 0.19, hard: true},
    {txt: 'mode', bits: 7.0, acc: 0.11, hard: true},
    {txt: '==', bits: 0.5, acc: 0.98, hard: false},
    {txt: 'k:', bits: 1.3, acc: 0.89, hard: false},
    {txt: 'ret', bits: 0.9, acc: 0.94, hard: false},
    {txt: 'cache', bits: 6.3, acc: 0.16, hard: true},
    {txt: ']', bits: 0.4, acc: 0.99, hard: false},
  ];
  const nTok = toks.length;
  const step = (ex1 - ex0) / nTok;
  const barW = step * 0.58;
  const tileY = eyBot + 12;
  const tileH = 54;
  const pieY = tileY + tileH + 34;

  // Dim low-entropy boilerplate slightly once high-entropy rejections or RAR lock in (classic 3B1B spotlight!)
  const focusHard = clamp(Math.max(rejMorph * 0.7, rarLock));
  const uniformPicked = new Set([0, 3, 6, 9, 11]);

  toks.forEach((tk, i) => {
    const cx = ex0 + (i + 0.5) * step;
    const tx = ex0 + i * step;
    const grow = ramp(f, 110 + i * 18, 28);
    const barAlpha = a * leftIn * grow * (tk.hard ? 1 : dimTo(1 - focusHard, 0.24));
    const bh = (tk.bits / 8) * eH * grow;
    const by = eyBot - bh;

    // Jewel gradient entropy bar (high-entropy spikes smoothly morph blue->lightCyan to coral->orange)
    if (tk.hard && rejMorph > 0.005) {
      matteMorph(g, [cx - barW / 2, by, barW, bh], P.blue, P.coral, rejMorph, barAlpha, {
        fill2_0: P.lightCyan,
        fill2_1: P.orange,
        dir: 'y',
        fillA: 0.90,
        st: 1.15,
        main: true,
      });
    } else {
      matteRect(g, [cx - barW / 2, by, barW, bh], P.blue, barAlpha, {
        fill2: P.lightCyan,
        dir: 'y',
        fillA: 0.88,
        st: 1.1,
        main: true,
      });
    }

    // Crisp matte white-bordered token tile below bar (like I N F O R M A T in p1_10.png!)
    const tileAlpha = a * leftIn * grow * (tk.hard ? 1 : dimTo(1 - focusHard, 0.24));
    if (tk.hard && rarLock > 0.005) {
      g.rect([tx + 2, tileY, step - 4, tileH], P.white, 1.05, tileAlpha * (1 - rarLock), true);
      g.rect([tx + 2, tileY, step - 4, tileH], P.green, 1.35, tileAlpha * rarLock, true);
    } else {
      g.rect([tx + 2, tileY, step - 4, tileH], P.white, 1.05, tileAlpha, true);
    }
    mono(g, tk.txt, cx, tileY + tileH / 2, 20, tileAlpha, tk.hard ? P.white : P.gloss);

    // Tiny 3B1B acceptance probability pie gauge below each token tile
    pieGauge(g, cx, pieY, 17, tk.acc, tk.hard ? P.coral : P.green, tileAlpha * 0.92);

    // Rejection cross above high-entropy spikes
    if (tk.hard && rejMorph > 0.01) {
      const ra = a * rejMorph * (1 - rarLock * 0.25);
      g.line([cx - 7, by - 22, cx + 7, by - 8], P.coral, 2.2, ra);
      g.line([cx + 7, by - 22, cx - 7, by - 8], P.coral, 2.2, ra);
    }

    // Uniform sampling arrows (purple, mostly hitting low-entropy boilerplate!)
    if (unifShow > 0.004 && uniformPicked.has(i)) {
      g.line([cx, eyTop - 36, cx, by - 28], P.purple, 2.2, a * unifShow, true);
    }

    // RAR locked target frames & emerald anchor arrows straight onto every rejection spike!
    if (tk.hard && rarLock > 0.004) {
      g.line([cx, eyTop - 36, cx, by - 28], P.green, 2.5, a * rarLock, true);
      surroundRect(g, [cx - barW / 2 - 4, by - 4, barW + 8, bh + 8], P.green, a * rarLock * 0.92, {st: 1.6});
    }
  });

  // Clean floating status caption below pie gauges (NO box)
  const capY = pieY + 46;
  if (unifShow > 0.004) {
    ink(g, 'Uniform Sampling: Wastes Updates on Low Entropy', (ex0 + ex1) * 0.5, capY, 21, a * unifShow, P.purple, 'center', 'anchor', 700);
  }
  const rarCapA = a * span(f, 1340, 1430);
  if (rarCapA > 0.004) {
    ink(g, 'RAR Locks Straight onto High-Entropy Rejection Anchors', (ex0 + ex1) * 0.5, capY, 21, rarCapA, P.green, 'center', 'anchor', 700);
    ink(g, '回放真实拒收锚点 · 精准对准高熵分叉词元', (ex0 + ex1) * 0.5, capY + 30, 20, rarCapA, P.gloss);
  } else if (unifShow < 0.02) {
    const brA = a * span(f, 520, 620) * (1 - span(f, 880, 930));
    if (brA > 0.004) {
      ink(g, 'Rejections Cluster at High-Entropy Branching Tokens', (ex0 + ex1) * 0.5, capY, 21, brA, P.coral, 'center', 'anchor', 700);
    }
  }

  // ── Right Hero: Fig 27 Emerald Curve Reveal (x: 1060..1785, y: 225..700) ──
  const rx0 = 1065;
  const rx1 = 1785;
  const ryTop = 225;
  const ryBot = 700;
  const rToY = (v: number) => mix(ryBot, ryTop, (v - 4.1) / 0.6);
  const rToX = (s: number) => mix(rx0, rx1, s / 50);
  const rightVis = ramp(f, 160, 40) * mix(0.42, 1, span(f, 1340, 1460));

  // Quiet horizontal hairlines
  const ryTicks = [4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7];
  hGrid(g, rx0, rx1, ryTicks.map(rToY), a * rightVis, {alpha: 0.25});
  g.line([rx0, ryBot, rx1, ryBot], P.white, 1.4, a * rightVis * 0.85, false, true);
  g.line([rx0, ryTop, rx0, ryBot], P.white, 1.4, a * rightVis * 0.85, false, true);

  for (const yt of [4.1, 4.2, 4.4, 4.6]) {
    mono(g, yt.toFixed(1), rx0 - 12, rToY(yt), 20, a * rightVis * 0.78, P.gloss, 'right');
  }
  for (const s of [0, 25, 50]) {
    mono(g, String(s), rToX(s), ryBot + 24, 20, a * rightVis * 0.78, P.gloss);
  }
  ink(g, 'RL Steps', rx1, ryBot + 54, 20, a * rightVis * 0.78, P.gloss, 'right', 'gloss');

  // Target emerald [4.4, 4.6] band
  const bandA = a * span(f, 1480, 1580);
  if (bandA > 0.004) {
    matteRect(g, [rx0 + 1, rToY(4.6), rx1 - rx0 - 2, rToY(4.4) - rToY(4.6)], P.cyan, bandA, {
      fill2: P.green,
      dir: 'y',
      fillA: 0.16,
      line: undefined,
      main: false,
    });
    g.line([rx0, rToY(4.6), rx1, rToY(4.6)], P.green, 1.1, bandA * 0.55, false, false, true);
    g.line([rx0, rToY(4.4), rx1, rToY(4.4)], P.green, 1.1, bandA * 0.55, false, false, true);
  }

  // Dimmed Frozen & Uniform baselines (label cleanly inside open [4.1, 4.2] band y=621..700)
  const baseA = a * rightVis * mix(0.65, 0.34, rarCurveT);
  g.path(mapFig27(FIG27_FROZEN, rx0, rx1, ryBot, ryTop), P.coral, 2.4, baseA, true);
  g.path(mapFig27(FIG27_UNIFORM, rx0, rx1, ryBot, ryTop), P.purple, 2.2, baseA, false, true);
  ink(g, 'Frozen / Uniform', rx1 - 6, 656, 20, baseA * 1.1, P.gloss, 'right', 'gloss');

  // Emerald RAR curve springing back up into 4.4-4.6!
  if (rarCurveT > 0.004) {
    const rarPts = mapFig27(FIG27_RAR, rx0, rx1, ryBot, ryTop);
    const rarPart = trace(rarPts, rarCurveT);
    if (rarPart.length >= 2) {
      g.path(rarPart, P.green, 3.8, a, true);
      const tip = rarPart[rarPart.length - 1];
      g.dot(tip[0], tip[1], 6.4, P.green, a, false, 7);
      g.dot(tip[0], tip[1], 2.5, P.white, a);
    }
    const rarEndA = a * span(f, 1740, 1850);
    if (rarEndA > 0.004) {
      surroundRect(g, [rx0 + 2, rToY(4.6) - 2, rx1 - rx0 - 4, rToY(4.4) - rToY(4.6) + 4], P.gold, rarEndA * 0.82, {st: 1.5});
      ink(g, 'RAR: 4.4–4.6', rx1 - 8, 252, 26, rarEndA, P.green, 'right', 'number', 700);
      ink(g, '接受长度强势回归', rx1 - 8, 282, 20, rarEndA, P.gloss, 'right', 'gloss');
    }
  }

  cite(g, 'Fig 27', 1785, 862, a * ramp(f, 200, 40));
}

// ── Scene 6: Shared Vision Encoder EPD (2602f, stableFrames: [1223, 2212]) ──
export function sharedVisionEncoderEpd(g: Stage, b: Clock) {
  const f = b.frame;
  const end = b.row.frames;
  const a = b.intro(0.45) * down(f, end, 26);
  if (a <= 0.002) return;

  // Word frames: 384 "screenshots", 786 "frozen", 906 "bitwise aligned",
  // 1128 "Encoder", 1380 "Storage Pool", 1506 "Prefill", 1572 "Trainer",
  // 1764 "cache miss", 2064 "stage zero", 2106 "RDMA", 2226 "HBM", 2460 "4.6 percent"
  const eqWrite = span(f, 690, 780); // completes well before stableFrames[0] = 1223!
  const vitIn = ramp(f, 700, 40);
  const cacheIn = ramp(f, 1180, 40);
  const downIn = ramp(f, 1440, 40);
  const rdmaIn = ramp(f, 1730, 45);
  const hbmFree = span(f, 2140, 2260);
  const gainIn = span(f, 2290, 2450);

  // Top centered mathematical invariant (floating on #000000)
  tex(
    g,
    `${col(P.cyan, '\\nabla W_{\\mathrm{ViT}} = 0')}\\;\\land\\;${col(P.gold, '\\mathrm{Preproc}_{\\mathrm{rollout}} \\equiv_{\\mathrm{bit}} \\mathrm{Preproc}_{\\mathrm{train}}')}`,
    960,
    84,
    30,
    {a: a * ramp(f, 660, 30), write: eqWrite},
  );
  // Subtle opening concept line before invariant writes
  const preTitleA = a * (1 - span(f, 630, 680));
  if (preTitleA > 0.004) {
    ink(g, 'Shared Vision Encoder · 视觉特征全局复用', 960, 84, 28, preTitleA, P.white, 'center', 'anchor', 700);
  }

  // ── Column 1: Multi-Turn Screenshots (x: 135..315, y: 255..625) ──
  const scrIn = ramp(f, 180, 36);
  const scrYs = [255, 390, 525];
  const scrW = 172;
  const scrH = 102;
  scrYs.forEach((sy, idx) => {
    const si = ramp(f, 190 + idx * 65, 32);
    const sa = a * scrIn * si;
    if (sa <= 0.004) return;
    matteRect(g, [140, sy, scrW, scrH], P.blue, sa, {fillA: 0.24, line: P.white, st: 1.3, main: true});
    // Minimalist UI window geometry inside screenshot frame
    g.line([140, sy + 22, 140 + scrW, sy + 22], P.axis, 1.0, sa * 0.75);
    g.dot(154, sy + 11, 3.2, P.coral, sa * 0.8);
    g.dot(166, sy + 11, 3.2, P.gold, sa * 0.8);
    g.dot(178, sy + 11, 3.2, P.green, sa * 0.8);
    g.rect([154, sy + 34, 62, 52], P.cyan, 1.0, sa * 0.65);
    g.line([228, sy + 42, 296, sy + 42], P.gloss, 1.2, sa * 0.55);
    g.line([228, sy + 58, 282, sy + 58], P.gloss, 1.2, sa * 0.45);
    mono(g, `Turn ${idx + 1}`, 226, sy + scrH - 15, 20, sa * 0.9, P.white);
  });
  ink(g, 'Screenshots', 226, 224, 22, a * scrIn, P.gloss);
  ink(g, '多回合截图', 226, 654, 20, a * scrIn, P.gloss);

  // Converging curves from all 3 screenshots into ONE Frozen ViT
  const vitX = 435;
  const vitY = 365;
  const vitW = 215;
  const vitH = 152;
  for (let i = 0; i < 3; i++) {
    const p0: XY = [140 + scrW, scrYs[i] + scrH / 2];
    const p1: XY = [vitX, vitY + vitH / 2];
    const pts = hPath(p0, p1, 24);
    g.path(pts, P.cyan, 1.6, a * vitIn * 0.65);
    matteStream(g, f, 960 + i * 22, pts, 96, 2, P.cyan, a * vitIn * 0.9, 4.6);
  }

  // ── Column 2: Single Dedicated EPD Frozen ViT (x: 435..650, y: 365..517) ──
  const vitShow = mix(0.28, 1, vitIn);
  matteRect(g, [vitX, vitY, vitW, vitH], P.blue, a * scrIn * vitShow, {
    fill2: P.lightCyan,
    dir: 'y',
    fillA: 0.90,
    line: P.white,
    st: 1.35,
    main: true,
  });
  ink(g, 'EPD ViT', vitX + vitW / 2, vitY + 46, 26, a * scrIn * vitShow, P.bg, 'center', 'anchor', 700);
  ink(g, 'Frozen · Encode 1×', vitX + vitW / 2, vitY + 84, 20, a * scrIn * vitShow, P.bg, 'center', 'anchor', 700);
  ink(g, '按位对齐预处理', vitX + vitW / 2, vitY + 118, 20, a * scrIn * vitShow, P.bg);
  ink(g, 'Compute Once', vitX + vitW / 2, vitY - 24, 21, a * vitIn, P.cyan, 'center', 'anchor', 700);

  // ── Column 3: Global Embedding Cache / Storage Pool (x: 770..1030, y: 318..564) ──
  const cX = 775;
  const cY = 325;
  const cW = 250;
  const cH = 232;
  const cacheVis = mix(0.24, 1, cacheIn);
  const vitToCache = hPath([vitX + vitW, vitY + vitH / 2], [cX, cY + cH / 2], 20);
  g.path(vitToCache, P.gold, 2.0, a * cacheVis * 0.78);
  matteStream(g, f, 1210, vitToCache, 74, 1, P.gold, a * cacheIn, 5.4, 6);

  // Outer thin frame of cache pool + 6 crisp gradient cached embedding slots
  g.rect([cX, cY, cW, cH], P.gold, 1.5, a * scrIn * cacheVis, true);
  ink(g, 'Embedding Cache', cX + cW / 2, cY - 24, 23, a * scrIn * cacheVis, P.gold, 'center', 'anchor', 700);
  ink(g, '全局视觉特征池', cX + cW / 2, cY + cH + 26, 20, a * scrIn * cacheVis, P.gloss);
  for (let s = 0; s < 6; s++) {
    const sy = cY + 14 + s * 35;
    const slotFill = ramp(f, 1220 + s * 28, 26);
    matteRect(g, [cX + 14, sy, cW - 28, 26], P.gold, a * scrIn * cacheVis * mix(0.2, 0.95, slotFill), {
      fill2: P.orange,
      dir: 'x',
      fillA: 0.88,
      line: P.white,
      st: 1.0,
      main: false,
    });
    mono(g, `emb[${s}]`, cX + cW / 2, sy + 13, 20, a * cacheIn * slotFill, P.bg);
  }

  // ── Column 4: Multi-Turn Prefill + RL Trainer (x: 1180..1495) ──
  const dX = 1185;
  const dW = 295;
  const preY = 248;
  const preH = 122;
  const trY = 508;
  const trH = 132;
  const downVis = mix(0.24, 1, downIn);

  const pToPre = hPath([cX + cW, cY + cH * 0.35], [dX, preY + preH / 2], 24);
  const pToTr = hPath([cX + cW, cY + cH * 0.65], [dX, trY + trH / 2], 24);
  g.path(pToPre, P.green, 2.0, a * downVis * 0.82);
  g.path(pToTr, P.blue, 2.0, a * downVis * 0.82);
  matteStream(g, f, 1465, pToPre, 78, 1, P.green, a * downIn, 5.4, 6);
  matteStream(g, f, 1530, pToTr, 78, 2, P.blue, a * downIn, 4.8);

  // Upper consumer: Multi-Turn Prefill
  matteRect(g, [dX, preY, dW, preH], P.cyan, a * scrIn * downVis, {
    fill2: P.green,
    dir: 'x',
    fillA: 0.90,
    line: P.white,
    st: 1.35,
    main: true,
  });
  ink(g, 'Multi-Turn Prefill', dX + dW / 2, preY + 42, 24, a * scrIn * downVis, P.bg, 'center', 'anchor', 700);
  ink(g, '零重复视觉编码', dX + dW / 2, preY + 82, 20, a * scrIn * downVis, P.bg);

  // Lower consumer: RL Trainer (with HBM freed dashed cutout!)
  matteRect(g, [dX, trY, dW, trH], P.blue, a * scrIn * downVis, {
    fill2: P.lightCyan,
    dir: 'x',
    fillA: 0.90,
    line: P.white,
    st: 1.35,
    main: true,
  });
  ink(g, 'RL Trainer', dX + dW / 2, trY + 38, 24, a * scrIn * downVis, P.bg, 'center', 'anchor', 700);
  ink(g, '复用特征 · 释放 HBM', dX + dW / 2, trY + 74, 20, a * scrIn * downVis, P.bg);
  if (hbmFree > 0.004) {
    // Clean dashed slot showing removed ViT weights -> freed Trainer HBM
    g.rect([dX + 22, trY + 94, dW - 44, 28], P.gold, 1.3, a * hbmFree, false, true);
    ink(g, 'ViT Weights Offloaded → HBM Freed', dX + dW / 2, trY + trH + 24, 20, a * hbmFree, P.gold);
  }

  // ── Cache-Miss Remote RDMA Bypass (y: 705..775, ZERO "Stage 0"!) ──
  if (rdmaIn > 0.004) {
    const missPath: XY[] = [
      [cX + cW / 2, cY + cH + 46],
      [cX + cW / 2, 745],
      [dX + dW / 2, 745],
      [dX + dW / 2, trY + trH + 46],
    ];
    g.path(missPath, P.purple, 2.0, a * rdmaIn * 0.88, false, true);
    matteStream(g, f, 1790, missPath, 90, 2, P.purple, a * rdmaIn, 4.8);
    ink(g, 'Cache Miss → Remote ViT → Pre-PP0 (RDMA Pipelined)', (cX + cW / 2 + dX + dW / 2) * 0.5, 774, 21, a * rdmaIn, P.purple, 'center', 'anchor', 700);
    ink(g, '偶发未命中经远程 RDMA 无缝流水补齐', (cX + cW / 2 + dX + dW / 2) * 0.5, 804, 20, a * rdmaIn, P.gloss);
  }

  // ── Right Hero Readout: +4.6% Multimodal RL Throughput Bar (x: 1585..1780) ──
  if (gainIn > 0.004) {
    const gx = 1625;
    const gyBot = 595;
    const gBarH = 265 * gainIn;
    g.line([gx - 28, gyBot, gx + 108, gyBot], P.white, 1.4, a * gainIn * 0.8);
    matteRect(g, [gx + 10, gyBot - gBarH, 62, gBarH], P.blue, a * gainIn, {
      fill2: P.green,
      dir: 'y',
      fillA: 0.92,
      line: P.white,
      st: 1.3,
      main: true,
    });
    ink(g, '+4.6%', gx + 41, gyBot - gBarH - 34, 42, a * gainIn, P.green, 'center', 'number', 700);
    ink(g, 'Multimodal RL', gx + 41, gyBot + 26, 21, a * gainIn, P.white, 'center', 'anchor', 700);
    ink(g, '多模态吞吐增益', gx + 41, gyBot + 54, 20, a * gainIn, P.gloss);
  }
}
