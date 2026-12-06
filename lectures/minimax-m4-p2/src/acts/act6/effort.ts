// Act 6.8–6.9 · Reasoning Effort Elasticity Question (kind=question) & Fig 28 Three Monotonic Curves Reveal.
import {
  P, clamp, col, header, ink, lin, mix, mono, panel, ramp, tex, trace,
  type Draw, type Ink, type Stage, type XY,
} from './kit';

// ── Scene 8 · reasoning_effort_elasticity_question (kind=question, frames = 1957, holdFrames = 180, stableFrames = [916, 1663]) ──
// CRITICAL: Keep bottom-center countdown zone around (960, 831..843) and y=890..1080 100% CLEAR!
const EFFORT_LEVELS: readonly [label: string, startF: number][] = [
  ['low', 480],
  ['medium', 528],
  ['high', 558],
  ['xhigh', 594],
  ['max', 660],
];

const SCREENS: readonly [title: string, zh: string, c1: Ink, c2: Ink, startF: number, curvePow: number][] = [
  ['Code++ (Internal)', '软件工程 · 代码推理', P.cyan, P.gold, 1206, 0.45],
  ['OSWorld v2.1', '桌面 GUI 智能体', P.green, P.lightCyan, 1302, 0.85],
  ['Frontier Finance', '机构金融深度核验', P.gold, P.orange, 1428, 1.55],
];

export const effortQuestion: Draw = (g, b) => {
  const f = b.frame;
  const intro = ramp(f, 0, 26);

  header(
    g,
    'Test-Time Reasoning Effort · 五档测试时推理力度',
    'Unified Checkpoint Swept Across low -> medium -> high -> xhigh -> max',
    intro,
    P.gold,
    450,
  );

  // ── Upper Stage: 3 Blank Coordinate Screens (x=114..1806, y=174..544) ──
  const sw = 528;
  const sgap = 54;
  SCREENS.forEach(([title, zh, c1, c2, st, pwr], idx) => {
    const x = 114 + idx * (sw + sgap);
    const hi = ramp(f, st, 32);
    const a = Math.max(intro * .55, hi);
    panel(g, [x, 174, sw, 368], c1, c2, a, {glassAlpha: mix(.22, .34, hi), glow: mix(6, 14, hi)});
    ink(g, title, x + 24, 212, 24, a, P.white, 'left', 'anchor', 700);
    ink(g, zh, x + sw - 24, 212, 20, a, P.gloss, 'right', 'gloss');

    // Clean inner coordinate axes
    const ox = x + 64;
    const oy = 478;
    const pw = 424;
    const ph = 216;
    for (let j = 1; j <= 4; j++) {
      const gy = oy - (ph * j) / 4;
      g.line([ox, gy, ox + pw, gy], P.axis, 1, .28 * a, false, false, true);
    }
    g.line([ox, oy, ox + pw, oy], P.white, 1.8, .85 * a, true, false);
    g.line([ox, oy, ox, oy - ph], P.white, 1.8, .85 * a, true, false);
    ink(g, 'Score', ox + 12, oy - ph - 14, 20, .82 * a, P.gloss, 'left');
    ink(g, 'Output Tokens · 输出词元', ox + pw / 2, oy + 32, 20, .82 * a, P.gloss, 'center');

    // Subtle breathing mystery dashed spline (suggesting unknown elasticity without spoiling Fig 28)
    const breathe = .5 + .5 * Math.sin(f * .04 + idx * 1.4);
    const pts: XY[] = Array.from({length: 25}, (_, k) => {
      const u = k / 24;
      const yNorm = .18 + .64 * Math.pow(u, mix(pwr, 1.0, .35 * breathe));
      return [ox + 22 + u * (pw - 44), oy - yNorm * ph];
    });
    g.path(pts, c1, 2.6, (.26 + .28 * hi) * a, false, true, 6 * hi);

    // Floating gold question badge cleanly centered in upper plot area
    const qA = Math.max(.35 * a, ramp(f, 1494, 34));
    g.dot(ox + pw * .5, oy - ph * .52, 32, P.bg, .78 * qA);
    g.rect([ox + pw * .5 - 26, oy - ph * .52 - 26, 52, 52], P.gold, 1.8, .85 * qA, false);
    ink(g, '?', ox + pw * .5, oy - ph * .52 + 2, 36, qA, P.gold, 'center', 'question', 700);
  });

  // ── Middle-Bottom: 5-Notch Unified Reasoning Effort Slider (x=180..1740, y=572..674) ──
  const sliderA = Math.max(intro * .45, ramp(f, 384, 32));
  const sweepT = ramp(f, 966, 126); // smooth continuous sweep low -> max over 2.1s
  panel(g, [180, 572, 1560, 102], P.blue, P.gold, sliderA, {glassAlpha: .26, glow: 9, stripeH: 3});
  ink(g, '推理力度滑钮', 210, 623, 22, sliderA, P.gloss, 'left', 'anchor', 700);

  const tx0 = 420;
  const tx1 = 1656;
  const ty = 610;
  const puckX = mix(tx0, tx1, sweepT);

  // Track base + active golden wake
  g.line([tx0, ty, tx1, ty], P.axis, 5, .75 * sliderA, false);
  if (puckX > tx0 + 2) g.line([tx0, ty, puckX, ty], P.gold, 5.5, .95 * sliderA, false, false, false, 10 * sliderA);

  EFFORT_LEVELS.forEach(([lbl, st], i) => {
    const nx = mix(tx0, tx1, i / 4);
    const na = Math.max(sliderA * .35, ramp(f, st, 24));
    const passed = clamp((puckX - nx + 48) / 72);
    g.dot(nx, ty, 8, P.axis, .7 * na);
    if (passed > .01) g.dot(nx, ty, 8.5, P.gold, na * passed, false, 8 * passed);
    mono(g, lbl, nx, ty + 36, 21, na, passed > .5 ? P.gold : P.white, 'center', 700);
  });

  // Luminous slider puck (smooth floating-point position)
  g.dot(puckX, ty, 15, P.gold, sliderA, false, 14 * sliderA);
  g.dot(puckX, ty, 6, P.white, sliderA);

  // ── Question Banner cleanly ABOVE the countdown zone (y=726, bottom ~746 << timer top 795!) ──
  const askA = ramp(f, 1494, 36);
  if (askA > .005) {
    const lw = 110 * askA;
    g.line([230 - lw * .5, 728, 230 + lw * .5, 728], P.gold, 2, .75 * askA);
    g.line([1690 - lw * .5, 728, 1690 + lw * .5, 728], P.gold, 2, .75 * askA);
    ink(
      g,
      '词元倍率跨领域一致，还是随任务剧烈分化？ · Uniform Multiplier or Task-Dependent Elasticity?',
      960,
      728,
      27,
      askA,
      P.gold,
      'center',
      'question',
      700,
    );
  }
  // Countdown arc at (960, 831) is painted automatically by src/story.ts during holdFrames (f >= 1957).
};

// ── Scene 9 · five_effort_curves_fig28_reveal (frames = 2342, stableFrames = [1102, 1991]) ──
type CurveSpec = {
  title: string;
  zh: string;
  c1: Ink;
  c2: Ink;
  yMin: number;
  yMax: number;
  yTicks: readonly number[];
  xs: readonly number[]; // normalized x in [0,1] reflecting actual token spread
  ys: readonly number[]; // exact published scores from Fig 28
  xEndLabel: string;
  deltaTex: string;
  multTex: string;
  gainNote: string;
  startF: number;
  badgeF: number; // carefully timed so NO g.tex write straddles stableFrames 1102 or 1991!
};

const FIG28_CURVES: readonly CurveSpec[] = [
  {
    title: 'Code++ (Internal)',
    zh: '软件工程 · 陡峭跃升',
    c1: P.cyan,
    c2: P.gold,
    yMin: 28,
    yMax: 56,
    yTicks: [30, 40, 50],
    xs: [.06, .24, .48, .72, .92],
    ys: [32.0, 40.0, 47.0, 49.0, 50.3],
    xEndLabel: '1.5x',
    deltaTex: `+18.3`,
    multTex: `1.5\\times`,
    gainNote: '极高算力弹性',
    startF: 432,
    badgeF: 954, // writes 954..996 << 1102!
  },
  {
    title: 'OSWorld v2.1',
    zh: '桌面操控 · 稳健爬升',
    c1: P.green,
    c2: P.cyan,
    yMin: 66,
    yMax: 83,
    yTicks: [68, 74, 80],
    xs: [.06, .26, .44, .72, .92],
    ys: [69.4, 74.6, 75.0, 78.4, 80.0],
    xEndLabel: '1.9x',
    deltaTex: `+10.6`,
    multTex: `1.9\\times`,
    gainNote: '均衡稳健扩展',
    startF: 1290,
    badgeF: 1554, // writes 1554..1596 (between 1102 and 1991!)
  },
  {
    title: 'Frontier Finance',
    zh: '机构金融 · 深水核验',
    c1: P.gold,
    c2: P.orange,
    yMin: 54,
    yMax: 67,
    yTicks: [56, 60, 64],
    xs: [.05, .19, .38, .64, .94],
    ys: [56.7, 59.9, 61.5, 62.6, 64.1],
    xEndLabel: '5.7x',
    deltaTex: `+7.4`,
    multTex: `5.7\\times`,
    gainNote: '深度彻底核验',
    startF: 1782,
    badgeF: 2046, // writes 2046..2088 > 1991!
  },
];

const NOTCH_SHORT = ['low', 'med', 'high', 'xhigh', 'max'] as const;

function drawFig28Panel(g: Stage, x: number, y: number, w: number, h: number, spec: CurveSpec, f: number, intro: number) {
  const pa = Math.max(intro * .32, ramp(f, spec.startF - 24, 30));
  const drawT = ramp(f, spec.startF, 96);
  const badgeT = ramp(f, spec.badgeF, 40);

  panel(g, [x, y, w, h], spec.c1, spec.c2, pa, {glassAlpha: .28, glow: 12});
  ink(g, spec.title, x + 24, y + 36, 24, pa, P.white, 'left', 'anchor', 700);
  ink(g, spec.zh, x + w - 24, y + 36, 20, pa, spec.c1, 'right', 'gloss');

  const ox = x + 68;
  const oy = y + h - 68;
  const pw = w - 102;
  const ph = h - 156;

  // Horizontal reference gridlines
  for (const tv of spec.yTicks) {
    const gy = oy - ((tv - spec.yMin) / (spec.yMax - spec.yMin)) * ph;
    g.line([ox, gy, ox + pw, gy], P.axis, 1, .32 * pa, false, false, true);
    mono(g, String(tv), ox - 12, gy, 20, .75 * pa, P.gloss, 'right');
  }
  g.line([ox, oy, ox + pw, oy], P.white, 2, .9 * pa, true, false);
  g.line([ox, oy, ox, oy - ph], P.white, 2, .9 * pa, true, false);
  mono(g, '1.0x', ox + 16, oy + 28, 20, .78 * pa, P.gloss, 'center');
  mono(g, spec.xEndLabel, ox + pw - 20, oy + 28, 20, Math.max(.4 * pa, drawT), spec.c1, 'center', 700);
  ink(g, 'Tokens', ox + pw * .5, oy + 28, 20, .72 * pa, P.gloss, 'center');

  // Map 5 data points
  const pts: XY[] = spec.xs.map((u, i) => [
    ox + u * pw,
    oy - ((spec.ys[i] - spec.yMin) / (spec.yMax - spec.yMin)) * ph,
  ]);

  // Smooth traced glowing polyline
  if (drawT > .005) {
    const seg = trace(pts, drawT);
    g.path(seg, spec.c1, 4.2, pa, true, false, 12 * pa);
  }

  // Individual effort dots + clean non-overlapping value labels
  pts.forEach(([px, py], i) => {
    const ptT = clamp((drawT * 5 - i * .85) * 1.4);
    if (ptT <= .01) return;
    g.dot(px, py, i === 4 ? 8.5 : 6.5, i === 4 ? P.gold : spec.c1, pa * ptT, false, i === 4 ? 12 : 6);
    g.dot(px, py, 2.8, P.white, pa * ptT);
    // Show clean score labels on key milestones (low=0, high=2, max=4) so zero label crowding ever occurs!
    if (i === 0 || i === 2 || i === 4) {
      const yOff = i === 0 ? 24 : -24;
      const xShift = i === 0 ? 18 : i === 4 ? -12 : 0;
      mono(g, spec.ys[i].toFixed(1), px + xShift, py + yOff, i === 4 ? 23 : 20, pa * ptT, i === 4 ? P.gold : P.white, 'center', 700);
    }
    if (i === 0 || i === 4) {
      mono(g, NOTCH_SHORT[i], px + (i === 0 ? 14 : -8), py + (i === 0 ? -22 : 24), 20, .75 * pa * ptT, P.gloss, 'center');
    }
  });

  // Dedicated non-overlapping callout box tucked cleanly in bottom-right corner (well below curve!)
  if (badgeT > .005) {
    const bx = ox + pw - 236;
    const by = oy - 104;
    g.glass([bx, by, 228, 92], spec.c1, .34 * badgeT, 10 * badgeT);
    g.rect([bx, by, 228, 92], spec.c1, 1.6, .92 * badgeT, false);
    tex(g, `${col(P.gold, spec.deltaTex)}\\;\\text{pts}`, bx + 114, by + 28, 24, {a: badgeT, write: badgeT, glow: 6});
    tex(g, `${col(spec.c1, spec.multTex)}\\;\\text{tokens}`, bx + 114, by + 64, 22, {a: badgeT, write: badgeT});
  }
}

export const fig28Reveal: Draw = (g, b) => {
  const f = b.frame;
  const intro = ramp(f, 0, 26);
  g.camera(mix(1, 1.008, lin(f, 0, b.row.frames)), 0, 0, [960, 445]);

  header(
    g,
    'Figure 28 · 五档推理力度单调攀升与弹性分化',
    'Monotonic Gains Everywhere, Yet Token Elasticity Varies 3.8x Across Domains',
    intro,
    P.gold,
    470,
  );

  // ── Top 3 Fig 28 Curve Panels (x=114..1806, y=176..668, height 492) ──
  const sw = 528;
  const sgap = 54;
  FIG28_CURVES.forEach((spec, i) => {
    drawFig28Panel(g, 114 + i * (sw + sgap), 176, sw, 492, spec, f, intro);
  });

  // ── Bottom Comparative Elasticity Multiplier Bar (x=114..1806, y=694..844) ──
  const compA = Math.max(intro * .24, ramp(f, 1062, 34));
  panel(g, [114, 694, 1692, 150], P.blue, P.gold, compA, {glassAlpha: .26, glow: 8, stripeH: 3});
  ink(g, '词元开销倍率对照 · Output Token Multiplier (low -> max)', 142, 724, 21, compA, P.gloss, 'left', 'anchor', 700);

  const mRows: readonly [name: string, mult: number, pts: string, note: string, c1: Ink, c2: Ink, st: number][] = [
    ['Code++', 1.5, '+18.3 pts', '高弹性', P.cyan, P.gold, 1122],
    ['OSWorld v2.1', 1.9, '+10.6 pts', '稳健扩展', P.green, P.cyan, 1656],
    ['Frontier Finance', 5.7, '+7.4 pts', '深度彻底核验', P.gold, P.orange, 2100],
  ];
  const mx = 396;
  const mw = 960;
  mRows.forEach(([name, mult, pts, note, c1, c2, st], i) => {
    const ry = 746 + i * 31;
    const t = ramp(f, st, 40);
    ink(g, name, mx - 20, ry + 11, 20, Math.max(.35 * compA, t), P.white, 'right', 'anchor', 700);
    g.rect([mx, ry, mw, 22], P.axis, 1, .3 * compA, false);
    const bw = (mult / 6.0) * mw * t;
    if (bw > 1) {
      g.gradRect([mx, ry, bw, 22], c1, c2, {a: .94 * t, line: P.white, st: 1.1, glow: 8 * t, main: false});
    }
    mono(g, `${mult.toFixed(1)}x`, mx + mw + 20, ry + 11, 21, t, c1, 'left', 700);
    ink(g, `${pts} · ${note}`, 1780, ry + 11, 20, t, i === 2 ? P.orange : P.gold, 'right', 'anchor', 700);
  });
};
