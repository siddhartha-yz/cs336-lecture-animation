import {clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  areaUnder,
  axes,
  cubicPoint,
  hairline,
  label,
  pulse,
  source,
  trace,
  type Curve,
  type Painter,
} from './drawing';

// Scene 4: monopsony_reference — Open-Canvas OpenAssistant Transcript Specimen & Peer-Reviewed Citation Dissection
export const reference: Painter = (g, b) => {
  const intro = b.intro(0.5);
  const topic = b.fade('topic', 0.8);
  const expert = b.fade('expert', 0.8);
  const cite = b.fade('cite', 0.9);
  const authors = b.fade('authors', 0.8);
  const year = b.fade('year', 0.8);
  const verify = b.fade('verify', 0.9);
  const trap = b.fade('trap', 1.0);

  // USER PROMPT ZONE (open canvas with slim luminous spine — zero glass card)
  g.gradRect([168, 118, 6, 108], P.blue, P.cyan, {dir: 'y', line: P.cyan, st: 0, a: 0.95 * intro, main: true});
  label(g, 'OpenAssistant  /  User Prompt', 198, 138, 23, intro, 'left', P.lightCyan, 'mono');
  label(
    g,
    '"What research studies monopsony power in the labor market?"',
    198,
    192,
    36,
    topic,
    'left',
    P.white,
    'math',
  );

  hairline(g, 168, 254, 1752, 254, P.axis, 0.48 * intro, 1.2, false, true);

  // EXPERT VOLUNTEER ANSWER & EMBEDDED JOURNAL CITATION FRAME
  g.gradRect([168, 282, 6, 372], P.cyan, P.green, {dir: 'y', line: P.cyan, st: 0, a: 0.92 * Math.max(0.35, expert), main: true});
  label(g, 'Expert Volunteer Response', 198, 304, 24, Math.max(0.4, expert), 'left', P.cyan, 'mono');
  label(g, '人工高质量示范', 1752, 304, 23, expert, 'right', P.gloss);
  label(
    g,
    'Empirical labor studies document employer wage-setting power in top earnings:',
    198,
    350,
    25,
    expert,
    'left',
    P.gloss,
    'math',
  );

  // Architectural Citation Specimen Frame (crisp hairline + luminous left spine, no glass fill)
  const cx = 212;
  const cy = 396;
  const cw = 1528;
  const ch = 244;
  const citeA = Math.max(0.28 * expert, cite);
  g.rect([cx, cy, cw, ch], P.cyan, 1.8, 0.72 * citeA, true);
  g.gradRect([cx, cy, 10, ch], P.cyan, P.green, {dir: 'y', line: P.lightCyan, st: 0, a: 0.95 * citeA, main: true});

  label(g, 'PEER-REVIEWED CITATION', cx + 38, cy + 32, 20, 0.8 * citeA, 'left', P.lightCyan, 'mono');
  label(g, 'Josh Bivens & Lawrence Mishel', cx + 38, cy + 82, 38, authors, 'left', P.white, 'math', 700);
  label(
    g,
    'The Pay of Corporate Executives and Financial Professionals',
    cx + 38,
    cy + 136,
    29,
    cite,
    'left',
    P.lightCyan,
    'math',
  );
  label(
    g,
    'as Evidence of Rents in Top 1 Percent Incomes',
    cx + 38,
    cy + 176,
    29,
    cite,
    'left',
    P.lightCyan,
    'math',
  );
  label(
    g,
    'Journal of Economic Perspectives   27(3), 57–78   (2013)',
    cx + 38,
    cy + 218,
    24,
    year,
    'left',
    P.gloss,
    'mono',
  );

  // BOTTOM DUAL TENSION READOUT: Left Verified Fact vs Right Hidden SFT Trap
  // Left: Verified emerald checkmark
  const vy = 742;
  g.path(
    [
      [216, vy - 2],
      [230, vy + 12],
      [258, vy - 20],
    ],
    P.green,
    4.5,
    verify,
    true,
  );
  label(g, '100% Real Published Paper', 282, vy - 12, 30, verify, 'left', P.green, 'math', 700);
  label(g, '事实准确、真实发表', 282, vy + 24, 23, verify, 'left', P.gloss);

  // Right: Hidden SFT Trap curving cleanly out of the citation frame
  const tp0: Point = [1480, cy + ch];
  const tc1: Point = [1480, 704];
  const tc2: Point = [1390, 728];
  const tp1: Point = [1290, 728];
  g.bezier(tp0, tc1, tc2, tp1, P.gold, {st: 3.0, a: trap, t: trap, arrow: true, main: true});
  if (trap > 0.05) {
    const [bx, by] = cubicPoint(tp0, tc1, tc2, tp1, trap);
    const r = 6.5 + 1.5 * pulse(b.frame, 2.2);
    g.dot(bx, by, r, P.gold, trap, true, 7);
  }
  label(g, 'Yet fine-tuning sets an SFT trap', 1265, vy - 12, 29, trap, 'right', P.gold, 'math', 700);
  label(g, '监督微调埋下幻觉隐患', 1265, vy + 24, 23, trap, 'right', P.orange);

  source(g, 'Bivens & Mishel, 2013  (JEP 27(3))', year);
};

// Scene 5: one_citation_two_lessons — Prism Bifurcation: Specific Fact vs Broad Citation Habit
export const lessons: Painter = (g, b) => {
  const intro = b.intro(0.5);
  const update = b.fade('update', 0.9);
  const split = b.fade('split', 1.1);
  const fact = b.fade('fact', 0.9);
  const nameIn = b.fade('name', 0.8);
  const habit = b.fade('habit', 0.9);
  const qIn = b.fade('question', 0.8);
  const emit = b.fade('emit', 0.9);
  const test = b.fade('test', 1.6);
  const fast = b.fade('fast', 1.2);

  // LEFT: Single SFT Example Source Frame (no glass card)
  const sx = 104;
  const sy = 330;
  const sw = 380;
  const sh = 196;
  g.rect([sx, sy, sw, sh], P.purple, 2.0, 0.85 * intro, true);
  g.gradRect([sx, sy, 8, sh], P.purple, P.magenta, {dir: 'y', line: P.purple, st: 0, a: 0.95 * intro, main: true});
  label(g, '1 SFT Example', sx + 196, sy + 56, 34, intro, 'center', P.white, 'math', 700);
  label(g, 'Bivens & Mishel (2013)', sx + 196, sy + 112, 24, Math.max(0.45, nameIn), 'center', P.lightCyan, 'math');
  label(g, '单条专家示范', sx + 196, sy + 154, 22, intro, 'center', P.gloss);

  // Color-coded Next-Token Loss LaTeX beneath source frame (write from 0 -> 1, no floor!)
  g.tex(`-\\log \\textcolor{${P.cyan}}{p_\\theta}(y_t \\mid y_{<t})`, sx + sw / 2, 588, 30, 'formula', {color: P.white, a: update, write: update});
  label(g, 'Next-token prediction', sx + sw / 2, 636, 22, update, 'center', P.gloss);

  // Incoming beam into center prism
  const prismX = 612;
  const prismY = 428;
  g.line([sx + sw, prismY, prismX - 38, prismY], P.white, 3.0, 0.9 * Math.max(0.4, update), false, true);

  // Center Prism Diamond (refracts 1 update into 2 entangled lessons)
  const prR = 36;
  const prismPts: Point[] = [
    [prismX, prismY - prR],
    [prismX + prR, prismY],
    [prismX, prismY + prR],
    [prismX - prR, prismY],
  ];
  g.poly(prismPts, {fill: P.purple, fill2: P.blue, line: P.white, st: 2.0, a: 0.95 * intro, fillAlpha: 0.35, main: true});

  // TWO DIVERGING BEZIER TRACKS: Upper = Specific Fact (Cyan), Lower = Citation Template (Orange)
  const trackEndX = 1040;
  const upperY = 236;
  const lowerY = 620;

  const upP0: Point = [prismX + prR, prismY - 8];
  const upC1: Point = [prismX + 180, prismY - 12];
  const upC2: Point = [trackEndX - 180, upperY];
  const upP1: Point = [trackEndX, upperY];
  g.bezier(upP0, upC1, upC2, upP1, P.cyan, {st: 3.8, a: 0.95 * split, t: split, arrow: true, main: true});

  const loP0: Point = [prismX + prR, prismY + 8];
  const loC1: Point = [prismX + 180, prismY + 12];
  const loC2: Point = [trackEndX - 180, lowerY];
  const loP1: Point = [trackEndX, lowerY];
  g.bezier(loP0, loC1, loC2, loP1, P.orange, {st: 3.8, a: 0.95 * split, t: split, arrow: true, main: true});

  // RIGHT UPPER ZONE: Lesson 1 — Specific Obscure Fact Memory (Slow & Narrow)
  const rx = 1068;
  const rw = 710;
  const factA = Math.max(0.35 * split, fact);
  g.gradRect([rx, 132, rw, 5], P.blue, P.cyan, {dir: 'x', line: P.cyan, st: 0, a: 0.92 * factA, main: true});
  label(g, 'Lesson 1 · Specific Fact Memory', rx, 174, 30, factA, 'left', P.cyan, 'math', 700);
  label(g, '具体文献记忆', rx + rw, 174, 24, factA, 'right', P.gloss);
  label(g, 'Memorize Bivens & Mishel (2013) exactly', rx, 224, 25, Math.max(0.45 * fact, nameIn), 'left', P.white, 'math');

  // Generalization speed bar (stalls slow & narrow)
  const slowW = mix(18, 126, 0.55 * test + 0.45 * fast);
  hairline(g, rx, 286, rx + rw, 286, P.axis, 0.45 * factA, 1.2);
  g.gradRect([rx, 274, slowW, 24], P.blue, P.cyan, {dir: 'x', line: P.lightCyan, st: 1.2, a: 0.9 * Math.max(0.35 * factA, test), main: true});
  label(g, 'Slow, narrow retention', rx + slowW + 18, 286, 22, test, 'left', P.lightCyan);

  // RIGHT LOWER ZONE: Lesson 2 — Broad Behavioral Citation Template (Fast & Broad)
  const habitA = Math.max(0.35 * split, habit);
  g.gradRect([rx, 514, rw, 5], P.gold, P.orange, {dir: 'x', line: P.orange, st: 0, a: 0.95 * habitA, main: true});
  label(g, 'Lesson 2 · Sweeping Citation Template', rx, 556, 30, habitA, 'left', P.orange, 'math', 700);
  label(g, '通用引用模板', rx + rw, 556, 24, habitA, 'right', P.gloss);
  label(
    g,
    'Any research question  →  Emit formal academic citation',
    rx,
    606,
    25,
    Math.max(0.45 * habit, qIn, emit),
    'left',
    P.white,
    'math',
  );

  // Generalization speed bar (races fast & broad across full track)
  const fastW = mix(24, rw - 190, 0.45 * test + 0.55 * fast);
  hairline(g, rx, 668, rx + rw, 668, P.axis, 0.45 * habitA, 1.2);
  g.gradRect([rx, 656, fastW, 24], P.gold, P.orange, {dir: 'x', line: P.gold, st: 1.2, a: 0.94 * Math.max(0.35 * habitA, test), main: true});
  label(g, 'Fast, broad transfer', rx + fastW + 18, 668, 22, test, 'left', P.gold, 'math', 700);

  // 2 HERO GLOWING BEADS racing from the prism at test time: fact stalls vs template races to 100%
  if (test > 0.03) {
    const slowProg = 0.24 * test + 0.04 * fast;
    const fastProg = 0.52 * test + 0.48 * fast;
    const [fx, fy] = cubicPoint(upP0, upC1, upC2, upP1, slowProg);
    const [tx, ty] = cubicPoint(loP0, loC1, loC2, loP1, fastProg);
    g.dot(fx, fy, 8.5, P.cyan, test, true, 7);
    g.dot(tx, ty, 8.5, P.orange, test, true, 7);
  }

  // Bottom decoupling summary
  label(
    g,
    'At test time, template habits transfer far faster than obscure paper memory',
    960,
    808,
    27,
    Math.max(0.5 * test, fast),
    'center',
    P.gold,
  );
};

// Scene 6: correct_example_wrong_lesson (QUESTION SCENE, holdFrames = 180)
// CRITICAL: Keep (960, 831..843) radius 80px COMPLETELY CLEAR for the 3.0s golden countdown ring!
export const paradox: Painter = (g, b) => {
  const intro = b.intro(0.5);
  const demo = b.fade('demo', 0.8);
  const isTrue = b.fade('true', 0.8);
  const expert = b.fade('expert', 0.8);
  const base = b.fade('base', 0.9);
  const unfamiliar = b.fade('unfamiliar', 0.9);
  const ask = b.fade('ask', 0.9);
  const newTopic = b.fade('newTopic', 0.9);

  // TOP QUESTION PROMPT (clear of y=0..80 margin, clean open typography)
  g.text(
    '为什么用完全正确的顶尖数据做微调，反而会让模型在新话题上编造出更多幻觉？',
    960,
    118,
    35,
    'question',
    {color: P.gold, a: ask, align: 'center', font: 'serif', weight: 700},
  );
  label(
    g,
    'Why can supervising on 100% true citations actually increase hallucinations on new topics?',
    960,
    172,
    25,
    ask,
    'center',
    P.gloss,
    'math',
  );

  // LEFT STAGE: Verified Training Demonstration (y = 242..682, zero glass cards)
  const lx = 148;
  const ly = 246;
  const lw = 612;
  const lh = 432;
  g.rect([lx, ly, lw, lh], P.green, 2.0, 0.82 * intro, true);
  g.gradRect([lx, ly, lw, 6], P.green, P.lightCyan, {dir: 'x', line: P.green, st: 0, a: 0.95 * intro, main: true});

  label(g, 'Training Demonstration', lx + lw / 2, ly + 52, 33, intro, 'center', P.white, 'math', 700);
  label(g, 'Human Expert · OpenAssistant', lx + lw / 2, ly + 98, 23, Math.max(0.45, expert), 'center', P.gloss);
  hairline(g, lx + 48, ly + 132, lx + lw - 48, ly + 132, P.axis, 0.55 * intro, 1.2);

  label(g, 'Bivens & Mishel (2013)', lx + lw / 2, ly + 194, 33, Math.max(0.4, demo), 'center', P.lightCyan, 'math');
  label(g, 'Journal of Economic Perspectives', lx + lw / 2, ly + 240, 23, demo, 'center', P.gloss, 'math');

  // Crisp drawn checkmark + 100% True badge
  g.path(
    [
      [lx + 150, ly + 332],
      [lx + 170, ly + 352],
      [lx + 206, ly + 306],
    ],
    P.green,
    5.0,
    isTrue,
    true,
  );
  label(g, '100% True', lx + 355, ly + 330, 44, isTrue, 'center', P.green, 'math', 700);
  label(g, '事实无误', lx + lw / 2, ly + 388, 24, isTrue, 'center', P.gloss);

  // CENTER CONDUIT: SFT Gradient Arrow + Glowing Bead
  const cp0: Point = [lx + lw + 22, 462];
  const cp1: Point = [1138, 462];
  g.line([cp0[0], cp0[1], cp1[0], cp1[1]], P.gold, 3.2, base, true, true);
  g.tex(`\\text{SFT}\\;(\\textcolor{${P.gold}}{\\nabla_\\theta})`, 960, 414, 30, 'formula', {color: P.white, a: base, write: base});
  if (base > 0.05) {
    const u = ((b.frame / 60) * 0.52) % 1;
    g.dot(mix(cp0[0], cp1[0] - 14, u), 462, 7, P.gold, base * 0.9, true, 7);
  }

  // RIGHT STAGE: Pretrained Base Model on Unfamiliar New Topic (y = 246..678)
  const rx = 1160;
  const ry = 246;
  const rw = 612;
  const rh = 432;
  const baseA = Math.max(0.32 * intro, base);
  g.rect([rx, ry, rw, rh], P.purple, 2.0, 0.82 * baseA, true);
  g.gradRect([rx, ry, rw, 6], P.purple, P.magenta, {dir: 'x', line: P.purple, st: 0, a: 0.95 * baseA, main: true});

  label(g, 'Pretrained Base Model', rx + rw / 2, ry + 52, 33, baseA, 'center', P.white, 'math', 700);
  label(g, 'New Unfamiliar Topic', rx + rw / 2, ry + 98, 23, Math.max(0.45 * baseA, newTopic), 'center', P.gloss);
  hairline(g, rx + 48, ry + 132, rx + rw - 48, ry + 132, P.axis, 0.55 * baseA, 1.2);

  // Concrete Knowledge Memory Lattice (3x4 grid of subtle pretrained slots + 1 empty dashed target slot)
  const gx0 = rx + 62;
  const gy0 = ry + 164;
  const cellW = 112;
  const cellH = 44;
  const gapX = 14;
  const gapY = 14;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const cx = gx0 + c * (cellW + gapX);
      const cy = gy0 + r * (cellH + gapY);
      const isEmptySlot = r === 1 && (c === 1 || c === 2);
      if (isEmptySlot) continue;
      g.rect([cx, cy, cellW, cellH], P.blue, 1.2, 0.36 * baseA);
      label(g, `w${r * 4 + c + 1}`, cx + cellW / 2, cy + cellH / 2, 20, 0.42 * baseA, 'center', P.lightCyan, 'mono');
    }
  }
  // Highlighted empty double-wide knowledge slot in the center of the lattice
  const ex = gx0 + (cellW + gapX);
  const ey = gy0 + (cellH + gapY);
  const ew = cellW * 2 + gapX;
  g.rect([ex, ey, ew, cellH], P.gold, 2.2, 0.95 * unfamiliar, true, true);
  label(g, '?   Empty slot', ex + ew / 2, ey + cellH / 2, 26, unfamiliar, 'center', P.gold, 'math', 700);

  label(g, 'Not known from pretraining', rx + rw / 2, ry + 356, 26, unfamiliar, 'center', P.coral, 'math', 700);
  label(g, '新话题缺少真实记忆', rx + rw / 2, ry + 394, 23, newTopic, 'center', P.gloss);

  // Note: Everything stays at y <= 685, leaving (960, 831..843) with >140px clear space for the 3.0s countdown arc!
};

// Scene 7: unknown_facts_generalize_badly — Gekhman et al. (2024) Learning Dynamics (Known vs Unknown Facts)
export const knowledge: Painter = (g, b) => {
  const intro = b.intro(0.5);
  const confident = b.fade('confident', 0.8);
  const study = b.fade('study', 0.8);
  const track = b.fade('track', 1.8);
  const learn = b.fade('learn', 1.9);
  const dev = b.fade('dev', 1.9);
  const fmt = b.fade('format', 0.9);
  const backfire = b.fade('backfire', 0.9);

  // Clean inline top legend (no box, no middot spam)
  g.line([360, 114, 428, 114], P.green, 5.0, intro, false, true);
  label(g, 'Known facts  基座已知事实', 446, 114, 27, intro, 'left', P.green);
  g.line([1060, 114, 1128, 114], P.coral, 5.0, intro, false, true);
  label(g, 'Unknown facts  基座未知事实', 1146, 114, 27, intro, 'left', P.coral);

  const panels: Array<{
    x: number;
    title: string;
    subtitle: string;
    green: (t: number) => number;
    red: (t: number) => number;
    redEnd: number;
  }> = [
    {
      x: 165,
      title: 'Training Fit',
      subtitle: '训练集拟合速度',
      green: (t) => 0.22 + 0.70 * (1 - Math.exp(-4.6 * t)),
      red: (t) => 0.08 + 0.56 * Math.pow(t, 1.85),
      redEnd: learn,
    },
    {
      x: 1055,
      title: 'Development Accuracy',
      subtitle: '开发集表现与幻觉风险',
      green: (t) => 0.56 + 0.19 * (1 - Math.exp(-5.0 * t)),
      red: (t) => 0.56 + 0.13 * (1 - Math.exp(-4.5 * t)) - 0.52 * t * t,
      redEnd: dev,
    },
  ];

  const baseY = 678;
  const plotW = 675;
  const plotH = 408;

  panels.forEach(({x, title, subtitle, green, red, redEnd}, idx) => {
    label(g, title, x + plotW / 2, 198, 34, intro, 'center', P.white, 'math', 700);
    label(g, subtitle, x + plotW / 2, 234, 22, study, 'center', P.gloss);
    axes(g, x, baseY, plotW, plotH, 0.88 * intro);

    // Subtle qualitative gridlines (no invented numeric ticks, faithful to sources.md)
    for (let k = 1; k <= 3; k++) {
      const gy = baseY - (plotH * k) / 4;
      hairline(g, x + 6, gy, x + plotW - 12, gy, P.axis, 0.35 * intro, 1, true);
    }
    label(g, 'Fine-tuning steps', x + plotW / 2, baseY + 38, 24, intro, 'center', P.gloss, 'math');

    const greenPlot: Curve = (t) => [x + 16 + (plotW - 44) * t, baseY - 18 - (plotH - 42) * green(t)];
    const redPlot: Curve = (t) => [x + 16 + (plotW - 44) * t, baseY - 18 - (plotH - 42) * red(t)];

    // Translucent area shadows under curves
    areaUnder(g, greenPlot, track, baseY - 2, P.green, P.bg, 0.12 * track);
    areaUnder(g, redPlot, redEnd, baseY - 2, P.coral, P.bg, 0.12 * redEnd);

    // Faint full reference ghost tracks + vivid active curves
    trace(g, greenPlot, 1, P.green, 1.8, 0.16 * intro, false, false);
    trace(g, redPlot, 1, P.coral, 1.8, 0.16 * intro, false, false);
    trace(g, greenPlot, track, P.green, 4.5, 0.95 * track, false, true);
    trace(g, redPlot, redEnd, P.coral, 4.5, 0.95 * redEnd, false, true);

    // Restrained glowing hero dots on active tips (2 dots total across the active stage: right plot focus or tips)
    if (track > 0.04) {
      const [gx, gy] = greenPlot(track);
      g.dot(gx, gy, 7.5, P.green, track, true, idx === 1 ? 6 : 0);
    }
    if (redEnd > 0.04) {
      const [rx2, ry2] = redPlot(redEnd);
      g.dot(rx2, ry2, 7.5, P.coral, redEnd, true, idx === 1 ? 7 : 0);
    }

    // Specific callouts on each plot
    if (idx === 0) {
      label(g, 'Learns quickly', x + 360, 316, 23, track, 'left', P.green);
      label(g, 'Sluggish fit', x + 430, 566, 23, learn, 'left', P.coral);
    } else {
      label(g, 'Clean format unlock', x + 350, 342, 23, fmt, 'left', P.green);
      // Downward drop callout on unknown curve
      const dropA = Math.max(0.4 * dev, backfire);
      g.line([x + 560, 445, x + 560, 558], P.coral, 2.5, dropA, true);
      label(g, 'Dev drop · +Hallucinations', x + 440, 588, 23, dropA, 'center', P.coral, 'math', 700);
    }
  });

  // Bottom synthesis contrast (open canvas)
  label(g, 'Known facts → safe formatting', 540, 796, 26, Math.max(0.45 * confident, fmt), 'center', P.green);
  label(g, 'Unknown facts → confident bluffing', 1380, 796, 26, Math.max(0.45 * confident, backfire), 'center', P.coral);
  label(g, 'Qualitative learning dynamics', 165, 862, 20, study * 0.78, 'left', P.gloss);
  source(g, 'Gekhman et al., 2024', study);
};
