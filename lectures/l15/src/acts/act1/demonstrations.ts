import {
  Clock,
  Stage,
  P,
  checkMark,
  clamp,
  crossMark,
  framePanel,
  label,
  mathLabel,
  mix,
  mono,
  tile,
  travel,
  type Point,
} from './drawing';

export function waves(g: Stage, b: Clock) {
  const flan = b.fade('flan', 0.45);
  const convert = travel(b, 'flan', 'convert');
  const boot = b.fade('boot', 0.45);
  const self = b.fade('self', 0.45);
  const alpaca = b.fade('alpaca', 0.45);
  const human = b.fade('human', 0.45);
  const wizard = b.fade('wizard', 0.45);
  const tools = b.fade('tools', 0.45);
  const nemotron = b.fade('nemotron', 0.45);

  // Four open-canvas chronological era columns (NO glass cards, NO placeholder lines!).
  const cols = [
    {x: 130, w: 382, era: 'Wave 1  2021', title: 'FLAN', sub: 'Multitask NLP', c1: P.blue, c2: P.cyan, a: flan},
    {x: 548, w: 382, era: 'Wave 2  2023', title: 'Self-Instruct', sub: 'Alpaca / Vicuna', c1: P.green, c2: P.cyan, a: boot},
    {x: 966, w: 382, era: 'Wave 3  2023–24', title: 'OpenAssistant', sub: 'WizardLM / Tülu 3', c1: P.purple, c2: P.pink, a: human},
    {x: 1384, w: 406, era: 'Wave 4  2025–26', title: 'Nemotron', sub: 'Agentic Tool Use', c1: P.gold, c2: P.orange, a: tools},
  ] as const;

  // Sweeping chronological horizon rail at bottom (y = 755, main=true).
  const railY = 755;
  g.line([130, railY, 1790, railY], P.axis, 2.2, 0.78, true, true);
  const track = clamp(
    (travel(b, 'flan', 'boot') + travel(b, 'boot', 'human') + travel(b, 'human', 'tools')) / 3,
  );
  const cursorX = mix(321, 1587, track);
  g.line([130, railY, cursorX, railY], P.gold, 3.2, mix(0.45, 1, flan));
  g.dot(cursorX, railY, 8, P.gold, 1, false, 8);

  cols.forEach((col, i) => {
    const vis = mix(0.28, 1, col.a);
    const cx = col.x + col.w * 0.5;
    framePanel(g, [col.x, 148, col.w, 526], col.c1, col.c2, vis, true);
    label(g, col.era, col.x + 22, 188, 20, vis * 0.85, 'left', col.c2);
    label(g, col.title, col.x + 22, 232, 32, vis, 'left', P.white, 700);
    label(g, col.sub, col.x + 22, 272, 22, vis * 0.9, 'left', P.gloss);
    g.line([col.x + 22, 302, col.x + col.w - 22, 302], P.axis, 1.1, vis * 0.55);

    // Connector down to timeline rail.
    g.line([cx, 682, cx, railY - 12], col.c2, 1.8, vis * 0.75);
    g.dot(cx, railY, 5, col.c2, vis);

    // Bottom semantic summary below timeline.
    const footers = [
      ['Instruction pairs', flan],
      ['Teacher traces', alpaca],
      ['Human + synthetic', human],
      ['Structured tools', nemotron],
    ] as const;
    label(g, footers[i][0], cx, 804, 22, mix(0.25, 1, footers[i][1]), 'center', col.c2);
  });

  // --- WAVE 1 APPARATUS: Real NLP Benchmarks -> Unified (x, y) Pairs ---
  const w1a = mix(0.32, 1, flan);
  const nlpTasks = ['NLI', 'QA', 'Sum'] as const;
  nlpTasks.forEach((t, idx) => {
    const y = 342 + idx * 62;
    tile(g, [154, y, 86, 42], P.blue, P.cyan, {a: w1a * 0.88, main: false});
    mono(g, t, 197, y + 21, 21, w1a, 'center', P.white);
    const endX = mix(274, 342, convert);
    g.line([248, y + 21, endX, y + 21], P.lightCyan, 2.2, w1a, true);
    tile(g, [352, y, 134, 42], P.green, P.cyan, {a: w1a * mix(0.3, 0.9, convert), main: false});
    mono(g, `(x, y_${idx + 1})`, 419, y + 21, 20, w1a * mix(0.35, 1, convert), 'center', P.bg);
  });
  g.tex(`\\text{Benchmarks} \\;\\to\\; (\\textcolor{${P.cyan}}{x}, \\textcolor{${P.green}}{y})`, 321, 588, 24, 'formula', {
    align: 'center',
    a: w1a,
    write: b.fade('flan', 0.65),
  });

  // --- WAVE 2 APPARATUS: Self-Instruct Loop + Strong Teacher Distillation ---
  const w2a = mix(0.28, 1, boot);
  const selfA = mix(0.28, 1, self);
  const distA = mix(0.25, 1, alpaca);
  // Self-Instruct circular loop.
  tile(g, [616, 336, 176, 44], P.green, P.cyan, {a: selfA * 0.9, main: false});
  label(g, 'Self-Instruct', 704, 358, 21, selfA, 'center', P.bg, 700);
  g.bezier([792, 358], [858, 358], [858, 434], [792, 434], P.green, {st: 2.6, a: selfA, arrow: true});
  g.bezier([616, 434], [566, 434], [566, 358], [616, 358], P.cyan, {st: 2.6, a: selfA, arrow: true});
  label(g, 'Model writes (x, y)', 704, 434, 20, selfA * 0.9, 'center', P.lightCyan);

  // Teacher -> Alpaca / Vicuna distillation bar.
  g.line([590, 488, 890, 488], P.axis, 1, w2a * 0.45);
  tile(g, [586, 514, 120, 46], P.purple, P.pink, {a: distA * 0.9, main: false});
  label(g, 'Teacher', 646, 537, 21, distA, 'center', P.white, 700);
  g.line([714, 537, 766, 537], P.gold, 2.5, distA, true);
  tile(g, [774, 514, 128, 46], P.gold, P.orange, {a: distA * 0.92, main: false});
  label(g, 'Alpaca', 838, 537, 21, distA, 'center', P.bg, 700);
  label(g, 'Distilled chats & traces', 739, 608, 21, distA * 0.9, 'center', P.gloss);

  // --- WAVE 3 APPARATUS: Human Volunteer Tree + Synthetic Evolution Pipeline ---
  const w3a = mix(0.28, 1, human);
  const wizA = mix(0.25, 1, wizard);
  // Mini volunteer tree.
  const root: Point = [1157, 344];
  const kids: readonly Point[] = [
    [1048, 412],
    [1157, 412],
    [1266, 412],
  ];
  for (const kp of kids) {
    g.bezier(root, [root[0], 378], [kp[0], 378], kp, P.cyan, {st: 2.2, a: w3a});
    g.dot(kp[0], kp[1], 7, P.lightCyan, w3a);
  }
  g.dot(root[0], root[1], 9, P.cyan, w3a);
  label(g, 'Human Volunteers', 1157, 452, 20, w3a, 'center', P.lightCyan);

  // Structured synthetic evolution bars (WizardLM / Tulu 3).
  const synthBars = [
    ['Seed', 0.42, P.purple],
    ['Evol', 0.72, P.magenta],
    ['Tülu 3', 1.0, P.pink],
  ] as const;
  synthBars.forEach(([nm, fr, col], idx) => {
    const sy = 500 + idx * 46;
    label(g, nm, 992, sy + 14, 20, wizA, 'left', P.gloss);
    tile(g, [1082, sy, 232 * fr, 26], P.purple, col, {a: wizA * 0.9, main: false});
  });

  // --- WAVE 4 APPARATUS: Authentic Agentic Tool Call JSON (replaces fake ruleLines!) ---
  const w4a = mix(0.28, 1, tools);
  tile(g, [1410, 336, 354, 42], P.blue, P.cyan, {a: w4a * 0.85, main: false});
  mono(g, 'content: "Check repo..."', 1426, 357, 20, w4a, 'left', P.white);

  // Parallel structured tool_calls block.
  g.rect([1410, 398, 354, 198], P.gold, 1.8, w4a * 0.9);
  mono(g, 'tool_calls: [{', 1428, 430, 20, w4a, 'left', P.gold);
  mono(g, '  name: "todowrite",', 1428, 466, 20, w4a, 'left', P.cyan);
  mono(g, '  file: "AGENTS.md",', 1428, 502, 20, w4a, 'left', P.white);
  mono(g, '  state: "in_progress"', 1428, 538, 20, w4a, 'left', P.green);
  mono(g, '}]', 1428, 572, 20, w4a, 'left', P.gold);

  label(g, 'Prose + Parallel Actions', 1587, 632, 21, mix(0.35, 1, nemotron), 'center', P.gold);
}

export function question(g: Stage, b: Clock) {
  // CRITICAL: kind === 'question'! Keep (960, 831) & (960, 843) radius 70px 100% CLEAR!
  // All visual marks strictly stay above y = 735.
  const student = b.fade('student', 0.45);
  const pairs = b.fade('pairs', 0.45);
  const input = b.fade('input', 0.45);
  const demo = b.fade('demo', 0.45);
  const strict = b.fade('strict', 0.45);
  const fact = b.fade('fact', 0.45);
  const every = b.fade('every', 0.45);
  const matter = b.fade('matter', 0.45);

  // Top formal SFT dataset expression via g.tex (y = 148).
  g.tex(`\\mathcal{D}_{\\text{SFT}} = \\bigl\\{\\, (\\textcolor{${P.cyan}}{x^{(i)}},\\; \\textcolor{${P.green}}{y^{(i)}}) \\,\\bigr\\}_{i=1}^{N}`, 960, 148, 38, 'formula', {
    align: 'center',
    a: mix(0.45, 1, pairs),
    write: b.fade('open', 0.7),
  });
  g.line([210, 208, 1710, 208], P.axis, 1.3, 0.55, false, true);

  // LEFT STAGE (x = 180..720, y = 250..625): Prompt x.
  const leftA = mix(0.5, 1, input);
  framePanel(g, [180, 250, 530, 370], P.blue, P.cyan, leftA, true);
  label(g, 'Prompt', 216, 304, 34, leftA, 'left', P.white, 700);
  g.tex(`\\textcolor{${P.cyan}}{x}`, 664, 304, 42, 'formula', {align: 'right', a: leftA, write: 1});
  g.line([216, 344, 674, 344], P.axis, 1.2, leftA * 0.6);

  // Concrete instruction anatomy (NO glass, NO placeholder lines).
  tile(g, [216, 378, 458, 76], P.blue, P.cyan, {a: leftA * 0.25, line: P.cyan, st: 1.4, main: false});
  mono(g, 'User instruction:', 236, 404, 20, leftA * 0.9, 'left', P.lightCyan);
  mono(g, '"List 3 verified facts..."', 236, 436, 21, leftA, 'left', P.white);

  label(g, 'Input context & task', 216, 514, 24, mix(0.4, 1, student), 'left', P.gloss);
  label(g, '输入提示词', 216, 558, 24, mix(0.4, 1, student), 'left', P.lightCyan);

  // CENTER HANDOFF: curved mapping arrow with 1 glowing gold bead.
  const flow = travel(b, 'input', 'demo');
  g.bezier([728, 435], [790, 435], [840, 435], [912, 435], P.white, {
    st: 3.2,
    a: mix(0.4, 1, pairs),
    arrow: true,
  });
  const beadX = mix(736, 902, flow);
  g.dot(beadX, 435, 7, P.gold, input * (1 - 0.5 * demo), false, 7);

  // RIGHT STAGE (x = 930..1740, y = 250..625): Dual-channel decomposition of Demonstration y.
  const rightA = mix(0.42, 1, demo);
  framePanel(g, [930, 250, 810, 370], P.green, P.coral, rightA, true);
  label(g, 'Demonstration Answer', 966, 304, 34, rightA, 'left', P.white, 700);
  g.tex(`\\textcolor{${P.green}}{y}`, 1704, 304, 42, 'formula', {align: 'right', a: rightA, write: 1});
  g.line([966, 344, 1704, 344], P.axis, 1.2, rightA * 0.6);

  // Channel 1 (Left sub-column): Clean Format.
  checkMark(g, 1000, 420, 18, rightA, P.green);
  label(g, 'Clean Format', 1038, 412, 27, rightA, 'left', P.green, 700);
  label(g, '格式清晰规范', 1038, 450, 22, rightA * 0.9, 'left', P.gloss);
  tile(g, [966, 488, 336, 96], P.green, P.cyan, {a: rightA * 0.24, line: P.green, st: 1.4, main: false});
  mono(g, '1. Structured steps', 986, 520, 20, rightA, 'left', P.white);
  mono(g, '2. Helpful tone', 986, 554, 20, rightA, 'left', P.white);

  // Hairline divider between Format and Fact.
  g.line([1335, 368, 1335, 594], P.axis, 1.3, rightA * 0.72);

  // Channel 2 (Right sub-column): Factual Accuracy?
  const factA = mix(0.32, 1, fact);
  crossMark(g, 1384, 420, 17, factA, P.coral);
  label(g, 'Factual Error?', 1420, 412, 27, factA, 'left', P.coral, 700);
  label(g, '事实存在瑕疵？', 1420, 450, 22, factA * 0.9, 'left', P.gloss);
  tile(g, [1368, 488, 336, 96], P.coral, P.orange, {a: factA * 0.24, line: P.coral, st: 1.4, main: false});
  mono(g, 'Wrong date / claim', 1388, 520, 20, factA, 'left', P.coral);
  mono(g, 'Does it hurt SFT?', 1388, 554, 20, factA * mix(0.5, 1, every), 'left', P.white);

  // Centered question focal prompt strictly above y = 735 (leaves 110px+ clearance above (960, 831)!).
  const qA = mix(0.45, 1, strict) * mix(0.85, 1, matter);
  label(
    g,
    'Must every demonstration answer be factually right?',
    960,
    696,
    34,
    qA,
    'center',
    P.gold,
    700,
  );
}

export function balance(g: Stage, b: Clock) {
  const tension = b.fade('tension', 0.45);
  const warning = travel(b, 'quality', 'bad');
  const bad = b.fade('bad', 0.45);
  const general = travel(b, 'base', 'general');
  const odd = b.fade('odd', 0.45);
  const ordered = travel(b, 'odd', 'format');
  const format = b.fade('format', 0.45);
  const truth = b.fade('truth', 0.45);

  // UPPER STAGE (y = 125..290): Concrete Token-Order vs Factual-Error Survival Demonstration.
  // Left: Odd / noisy training demo containing one coral factual error chip.
  label(g, 'Noisy Demo (Training)', 480, 134, 24, mix(0.45, 1, tension), 'center', P.gloss);
  const rawChips = [
    ['fmt', 0, P.blue, P.cyan],
    ['tone', 18, P.blue, P.cyan],
    ['ERR', -14, P.coral, P.orange],
    ['step', 14, P.blue, P.cyan],
    ['end', -10, P.blue, P.cyan],
  ] as const;
  rawChips.forEach(([txt, dy, c1, c2], i) => {
    const x = 236 + i * 102;
    const y = 186 + dy;
    tile(g, [x, y, 86, 40], c1, c2, {a: 0.9 * mix(0.4, 1, tension), main: i === 0});
    mono(g, txt, x + 43, y + 20, 20, mix(0.4, 1, tension), 'center', P.white);
  });

  // Curved transformation arrow linking noisy input to neatly formatted output.
  g.bezier([768, 206], [860, 180], [1060, 180], [1152, 206], P.cyan, {
    st: 2.6,
    a: odd * 0.9,
    arrow: true,
  });
  g.dot(mix(774, 1146, ordered), 192, 6.8, P.gold, odd, false, 7);

  // Right: Model output after SFT — chips snap cleanly into alignment, yet coral ERR remains coral!
  label(g, 'SFT Output (Aligned Format)', 1440, 134, 24, mix(0.25, 1, odd), 'center', P.cyan);
  rawChips.forEach(([txt, dy, c1, c2], i) => {
    const x = 1196 + i * 102;
    const y = mix(186 + dy, 186, ordered);
    tile(g, [x, y, 86, 40], c1, c2, {a: 0.92 * odd, main: i === 4});
    mono(g, txt, x + 43, y + 20, 20, odd, 'center', P.white);
  });

  // CENTER STAGE (y = 335..735): Precision Tension Fulcrum Balance (NO glass cards!).
  const slope = 0.064 * warning - 0.098 * general + 0.034 * travel(b, 'format', 'truth');
  const beamY = (x: number) => 368 + (960 - x) * slope;

  // Fulcrum pillar & beam.
  const tri: Point[] = [
    [892, 710],
    [960, 384],
    [1028, 710],
  ];
  g.poly(tri, {fill: P.gold, line: P.gold, st: 2.2, a: 0.85, fillAlpha: 0.14, main: false});
  g.path([...tri, tri[0]], P.gold, 2.5, 0.92, true);
  g.line([360, beamY(360), 1560, beamY(1560)], P.white, 4.5, 0.96, false, true);
  g.dot(960, 368, 10, P.gold, 1, true);

  // Left & Right Hanging Balance Pans (crisp open framePanel + luminous gradient plate).
  const pans = [
    {
      x: 495,
      c1: P.coral,
      c2: P.orange,
      title: 'Factual Accuracy',
      zh: '事实准确',
      sub: 'Bad answers teach bad outputs',
      active: bad,
    },
    {
      x: 1425,
      c1: P.cyan,
      c2: P.green,
      title: 'Instruction Format',
      zh: '指令格式',
      sub: 'Strong base generalizes structure',
      active: format,
    },
  ] as const;

  for (const pan of pans) {
    const hookY = beamY(pan.x);
    const panTop = hookY + 158;
    g.dot(pan.x, hookY, 6.5, pan.c1, 1);
    g.path(
      [
        [pan.x - 246, panTop],
        [pan.x, hookY + 14],
        [pan.x + 246, panTop],
      ],
      pan.c1,
      2,
      0.82,
    );
    framePanel(g, [pan.x - 270, panTop, 540, 152], pan.c1, pan.c2, 0.94, true);
    label(g, pan.title, pan.x, panTop + 44, 30, 1, 'center', pan.c1, 700);
    label(g, pan.zh, pan.x, panTop + 82, 22, 0.88, 'center', P.gloss);
    label(g, pan.sub, pan.x, panTop + 120, 22, mix(0.55, 1, pan.active), 'center', P.white);
  }

  // BOTTOM MATHEMATICAL VERDICT via g.tex (y = 812).
  g.tex(`\\textcolor{${P.cyan}}{\\text{Format Success}} \\;\\neq\\; \\textcolor{${P.coral}}{\\text{Factual Truth}}`, 960, 812, 38, 'formula', {
    align: 'center',
    a: truth,
    write: b.fade('success', 0.65),
  });
}
