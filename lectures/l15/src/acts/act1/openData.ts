import {
  Clock,
  Stage,
  P,
  bracket,
  clamp,
  fadeOutBefore,
  framePanel,
  label,
  mathLabel,
  mix,
  mono,
  numberText,
  source,
  tile,
  travel,
  type Point,
} from './drawing';

export function alpaca(g: Stage, b: Clock) {
  const alp = b.fade('alpaca', 0.45);
  const distill = b.fade('distill', 0.45);
  const demos = b.fade('demos', 0.45);
  const teacher = b.fade('teacher', 0.45);
  const base = b.fade('base', 0.45);
  const sample = b.fade('sample', 0.45);
  const reply = b.fade('reply', 0.45);
  const combine = b.fade('combine', 0.45);
  const unlock = b.fade('unlock', 0.45);
  const chat = b.fade('chat', 0.45);
  const jet = travel(b, 'distill', 'base');

  // LEFT PIPELINE (x = 140..845, y = 140..750): Teacher -> 52K Distillation Funnel -> LLaMA 7B.
  label(g, 'Stanford Alpaca', 150, 174, 40, mix(0.65, 1, alp), 'left', P.white, 700);
  label(g, '2023', 832, 176, 26, 0.85, 'right', P.gold);
  g.line([150, 208, 832, 208], P.axis, 1.3, 0.65, false, true);

  // Teacher tile (NO glass!).
  framePanel(g, [150, 234, 682, 124], P.purple, P.pink, mix(0.55, 1, teacher), true);
  label(g, 'Teacher Model', 184, 276, 22, 0.88, 'left', P.purple, 700);
  mono(g, 'text-davinci-003', 184, 322, 30, mix(0.65, 1, teacher), 'left', P.white);

  // Luminous distillation zoomRibbon funnel + 1 glowing golden hero bead.
  g.zoomRibbon([200, 500, 366], [306, 424, 578], P.purple, {
    fill2: P.gold,
    line: P.purple,
    st: 1.8,
    a: mix(0.32, 0.9, distill),
    fillAlpha: 0.26,
    t: clamp(0.18 + 0.82 * jet),
    main: false,
  });
  for (let i = 0; i < 4; i++) {
    const sx = 232 + i * 78;
    const ex = 324 + i * 28;
    g.bezier([sx, 366], [sx, 456], [ex, 488], [ex, 578], i === 1 ? P.gold : P.purple, {
      st: 2.2,
      a: mix(0.3, 0.85, distill),
      t: clamp(0.15 + 0.85 * jet),
    });
  }
  const beadY = mix(374, 572, jet);
  g.dot(mix(310, 352, jet), beadY, 7, P.gold, distill, false, 7);

  // Bold 52,000 anchor beside funnel.
  numberText(g, '52,000', 682, 446, 54, demos, 'center', P.gold);
  label(g, 'Natural Demos', 682, 498, 23, demos, 'center', P.white);
  label(g, '自然指令示范', 682, 532, 21, demos * 0.85, 'center', P.gloss);

  // Base model tile: LLaMA 7B.
  framePanel(g, [150, 588, 682, 134], P.blue, P.cyan, mix(0.5, 1, base), true);
  label(g, 'Pretrained Base', 184, 630, 22, 0.88, 'left', P.lightCyan, 700);
  label(g, 'LLaMA 7B', 184, 678, 42, mix(0.6, 1, base), 'left', P.white, 700);
  tile(g, [604, 628, 198, 56], P.blue, P.cyan, {a: mix(0.45, 0.92, base), main: false});
  label(g, '7B Params', 703, 656, 22, mix(0.55, 1, base), 'center', P.bg, 700);

  // Center bridge arrow from LLaMA 7B into live Alpaca response showcase.
  g.bezier([846, 654], [916, 654], [920, 468], [992, 468], P.green, {
    st: 3.2,
    a: combine,
    arrow: true,
  });

  // RIGHT STAGE (x = 1010..1780, y = 160..744): Authentic Natural Health Tips Dialogue (NO fake lines!).
  framePanel(g, [1010, 166, 770, 558], P.green, P.cyan, mix(0.42, 0.96, reply), true);
  // User prompt strip.
  tile(g, [1042, 200, 706, 76], P.blue, P.cyan, {a: mix(0.18, 0.28, sample), line: P.cyan, st: 1.4, main: false});
  label(g, 'User:', 1066, 238, 22, mix(0.6, 1, sample), 'left', P.lightCyan, 700);
  label(g, 'Give three tips for staying healthy.', 1144, 238, 27, mix(0.6, 1, sample), 'left', P.white);

  // Structured conversational reply items (diet, exercise, sleep).
  const tips = [
    ['diet', '1', 'Diet', 'Eat balanced meals with whole foods & vegetables.'],
    ['exercise', '2', 'Exercise', 'Stay active with regular daily physical movement.'],
    ['sleep', '3', 'Sleep', 'Keep a consistent 7–8 hour nightly sleep schedule.'],
  ] as const;

  tips.forEach(([cue, idx, title, desc], i) => {
    const ty = 320 + i * 124;
    const ta = b.fade(cue, 0.45);
    tile(g, [1046, ty, 44, 44], P.green, P.cyan, {a: ta * 0.92, main: false});
    mathLabel(g, idx, 1068, ty + 22, 25, ta, 'center', P.bg);
    label(g, title, 1114, ty + 18, 30, ta, 'left', P.green, 700);
    label(g, desc, 1114, ty + 58, 21, ta * 0.92, 'left', P.white);
    if (i < 2) g.line([1046, ty + 98, 1748, ty + 98], P.axis, 1, ta * 0.42);
  });

  // Golden unlock bracket around the natural assistant dialogue.
  bracket(g, 990, 148, 810, 594, P.gold, unlock);
  label(g, 'Unlocked ChatGPT-Like Responsiveness', 1395, 792, 27, chat, 'center', P.gold, 700);

  source(g, 'Taori et al., 2023 · Alpaca', 0.9);
}

// Organic 3-level conversation tree coordinates.
const TREE_NODES: readonly Point[] = [
  [210, 468],
  [412, 316],
  [412, 616],
  [650, 240],
  [650, 392],
  [650, 544],
  [650, 696],
];
const TREE_PARENT = [0, 0, 0, 1, 1, 2, 2] as const;

function drawConversationTree(
  g: Stage,
  xShift: number,
  yShift: number,
  scale: number,
  growth: number,
  ink: string,
  nodeInk: string,
  a: number,
  main = false,
) {
  if (a <= 0.005) return;
  const sx = (v: number) => xShift + v * scale;
  const sy = (v: number) => yShift + v * scale;

  TREE_NODES.forEach(([x, y], i) => {
    const [px, py] = TREE_NODES[TREE_PARENT[i]];
    const t = i === 0 ? 1 : clamp(growth * 2 - (i > 2 ? 1 : 0));
    const on = a * t;
    if (i > 0 && on > 0.01) {
      const mx = mix(px, x, 0.5);
      g.bezier(
        [sx(px), sy(py)],
        [sx(mx), sy(py)],
        [sx(mx), sy(y)],
        [sx(x), sy(y)],
        ink,
        {st: 2.6, a: on, t},
      );
    }
    g.dot(sx(x), sy(y), i === 0 ? 13 * scale : 8.5 * scale, i === 0 ? nodeInk : ink, on, main && i === 0);
  });
}

export function openAssistant(g: Stage, b: Clock) {
  const sheet = b.fade('paper', 0.6) * (1 - b.fade('return', 0.6));
  const dark = 1 - sheet;
  const growth = clamp(0.35 * travel(b, 'spark', 'volunteers') + 0.65 * travel(b, 'volunteers', 'project'));
  const human = b.fade('human', 0.45);
  const trees = b.fade('trees', 0.45);
  const total = b.fade('total', 0.45);
  const oneMsg = b.fade('message', 0.45) * (1 - b.fade('tree', 0.45));
  const wholeTree = b.fade('tree', 0.45);
  const rich = travel(b, 'return', 'rich');

  // --- DARK CANVAS PHASE (spark..paper and return..speechEnd) ---
  if (dark > 0.01) {
    label(g, 'OpenAssistant', 150, 166, 42, dark, 'left', P.white, 700);
    label(g, 'Human Volunteer Conversation Trees', 150, 212, 23, dark * 0.9, 'left', P.lightCyan);
    g.line([150, 244, 1770, 244], P.axis, 1.3, dark * 0.62, false, true);

    drawConversationTree(g, 20, 12, 1, growth, P.cyan, P.gold, dark, true);

    // 1 glowing cyan tracer bead flowing along the top branch.
    const bx = mix(230, 670, clamp(growth));
    const by = mix(480, 252, clamp(growth));
    g.dot(bx, by, 6.5, P.gold, dark * clamp(growth), false, 7);

    // Right side (x = 740..1760): Authentic Response Depth & Richness Bars (replaces fake ruleLines!).
    const leafLabels = [
      ['Multi-step explanation', 0.94, P.cyan, P.green],
      ['Worked examples & nuance', 0.84, P.blue, P.cyan],
      ['Structured follow-up Q&A', 0.78, P.blue, P.lightCyan],
      ['Alternative ranked draft', 0.68, P.purple, P.cyan],
    ] as const;

    leafLabels.forEach(([txt, frac, c1, c2], idx) => {
      const ly = 252 + idx * 152;
      const barA = mix(0.35, 1, human) * dark;
      const barW = mix(380, 820 * frac, rich);
      g.bezier([682, ly], [740, ly], [770, ly], [824, ly], P.lightCyan, {st: 1.8, a: barA * 0.72});
      tile(g, [836, ly - 24, barW, 48], c1, c2, {a: barA * 0.88, main: idx === 0 || idx === 3});
      label(g, txt, 858, ly, 22, barA, 'left', P.bg, 700);
    });

    // Bottom contrast sliver: rigid legacy NLP template length vs rich human replies.
    if (rich > 0.05) {
      g.line([836, 766, 1656, 766], P.axis, 1.1, dark * rich * 0.55);
      tile(g, [836, 782, 138, 26], P.coral, P.orange, {a: dark * rich * 0.85, main: false});
      label(g, 'Legacy NLP template (terse)', 994, 795, 21, dark * rich, 'left', P.coral);
    }
    label(g, 'Root Prompt → Branching Multi-Turn Tree', 150, 796, 23, dark * 0.85, 'left', P.gloss);
  }

  // --- WARM ARCHIVAL PAPER PLATE (paper..return, single sanctioned paper card in Act 1) ---
  if (sheet > 0.01) {
    g.paper([160, 146, 1600, 624], sheet);
    const ink = P.bg;
    label(g, 'OpenAssistant Conversations', 210, 214, 44, sheet, 'left', ink, 700);
    g.line([210, 260, 1710, 260], ink, 1.3, sheet * 0.55);

    // Left: Scaled tree with dynamic unit-of-account highlight brackets.
    drawConversationTree(g, 132, 198, 0.72, 1, ink, P.coral, sheet, false);

    // Unit 1: Single Message highlight bracket.
    bracket(g, 570, 456, 56, 56, P.coral, oneMsg * sheet);
    label(g, '1 message', 598, 540, 22, oneMsg * sheet, 'center', P.coral, 700);

    // Unit 2: Complete Annotated Conversation Tree highlight bracket.
    bracket(g, 250, 336, 396, 386, P.blue, wholeTree * sheet);
    label(g, '1 complete tree', 448, 744, 22, wholeTree * sheet, 'center', P.blue, 700);

    g.line([716, 300, 716, 712], P.axis, 1.2, sheet * 0.65);

    // Right: Exact archival counts + distinct unit inequality via g.tex.
    numberText(g, '> 10,000', 776, 356, 58, sheet * trees, 'left', ink);
    label(g, 'complete annotated conversation trees', 776, 418, 28, sheet * trees, 'left', ink);

    numberText(g, '161,443', 776, 514, 58, sheet * total, 'left', ink);
    label(g, 'total human messages', 776, 574, 28, sheet * total, 'left', ink);

    g.tex(`\\textcolor{${P.blue}}{\\text{Trees}} \\;\\neq\\; \\textcolor{${P.coral}}{\\text{Messages}}`, 776, 664, 32, 'formula', {
      align: 'left',
      a: sheet * b.fade('units', 0.45),
      write: b.fade('units', 0.65),
    });

    g.text('Köpf et al., 2023', 1710, 736, 21, 'source', {color: ink, align: 'right', a: sheet * 0.85});
  }
}

export function nemotron(g: Stage, b: Clock) {
  const shift = b.fade('shift', 0.45);
  const agent = b.fade('agent', 0.45) * fadeOutBefore(b, 'card', 0.45);
  const todo = b.fade('todo', 0.45) * fadeOutBefore(b, 'card', 0.45);
  const card = b.fade('card', 0.45);
  const turn = b.fade('assistant', 0.45);
  const content = b.fade('content', 0.45);
  const channel = b.fade('channel', 0.45);
  const tool = b.fade('tool', 0.45);
  const file = b.fade('file', 0.45);
  const progress = b.fade('progress', 0.45);
  const templates = b.fade('templates', 0.45);
  const prose = b.fade('prose', 0.45);
  const parallel = b.fade('parallel', 0.45);

  const split = travel(b, 'assistant', 'channel');
  const execFlow = travel(b, 'invoke', 'progress');

  // Top Header (cross-fades smoothly from Software Agents -> Nemotron-SFT-OpenCode-v1).
  label(g, 'Software Agents & Tool Use', 960, 146, 38, agent, 'center', P.white, 700);
  label(g, 'Nemotron-SFT-OpenCode-v1', 960, 146, 38, card, 'center', P.gold, 700);

  // Central Assistant Turn dispatcher splitting into two parallel rails.
  tile(g, [826, 186, 268, 46], P.blue, P.gold, {a: mix(0.45, 0.94, turn), main: true});
  mono(g, 'role: "assistant"', 960, 209, 22, mix(0.55, 1, turn), 'center', P.bg);

  // Symmetric dual-rail bezier branches + 1 glowing golden bead traveling down the tool rail.
  g.bezier([900, 234], [900, 272], [530, 256], [530, 304], P.cyan, {
    st: 2.8,
    a: mix(0.45, 1, turn),
    t: clamp(0.2 + 0.8 * split),
    arrow: true,
  });
  g.bezier([1020, 234], [1020, 272], [1390, 256], [1390, 304], P.gold, {
    st: 2.8,
    a: mix(0.4, 1, channel),
    t: clamp(0.2 + 0.8 * split),
    arrow: true,
  });
  g.dot(mix(1020, 1390, execFlow), mix(244, 304, execFlow), 7, P.gold, channel * (1 - 0.4 * parallel), false, 7);

  // LEFT CHANNEL (x = 150..910, y = 314..660): assistant.content (Natural Prose, NO glass, NO fake lines!).
  framePanel(g, [150, 314, 760, 344], P.blue, P.cyan, 0.95, true);
  mono(g, 'assistant.content', 186, 362, 30, 1, 'left', P.cyan);
  label(g, '助手正文', 874, 364, 22, 0.85, 'right', P.gloss);
  g.line([186, 400, 874, 400], P.axis, 1.2, 0.65);

  // Early chat-prose placeholder replaced cleanly on `card` by authentic agentic reasoning text.
  const preCard = shift * fadeOutBefore(b, 'card', 0.45);
  label(g, 'Pure chat prose (earlier era)', 186, 466, 26, preCard, 'left', P.gloss);
  mono(g, '"Here are three tips for..."', 186, 520, 23, preCard * 0.9, 'left', P.lightCyan);

  const postCard = mix(0.35, 1, content) * card;
  mono(g, '"I will inspect AGENTS.md first', 186, 468, 25, postCard, 'left', P.white);
  mono(g, ' to verify the workspace rules', 186, 514, 25, postCard, 'left', P.white);
  mono(g, ' before editing any scene."', 186, 560, 25, postCard * mix(0.55, 1, file), 'left', P.lightCyan);

  // RIGHT CHANNEL (x = 1010..1770, y = 314..660): tool_calls (Parallel Structured Execution).
  const toolRailA = mix(0.35, 1, channel);
  framePanel(g, [1010, 314, 760, 344], P.gold, P.orange, toolRailA, true);
  mono(g, 'tool_calls[0]', 1046, 362, 30, toolRailA, 'left', P.gold);
  label(g, '工具调用通道', 1734, 364, 22, toolRailA * 0.85, 'right', P.gloss);
  g.line([1046, 400, 1734, 400], P.axis, 1.2, toolRailA * 0.65);

  // Early checklist preview before card opens.
  if (todo > 0.01) {
    g.rect([1048, 444, 26, 26], P.green, 2, todo);
    label(g, 'Claude Code / Codex to-do list', 1094, 457, 25, todo, 'left', P.white);
    g.rect([1048, 502, 26, 26], P.gold, 2, todo);
    label(g, 'Tick off live software tasks', 1094, 515, 25, todo, 'left', P.gold);
  }

  // Authentic structured todowrite tool invocation.
  if (tool > 0.01) {
    mono(g, 'name:   "todowrite"', 1048, 446, 24, tool, 'left', P.gold);
    mono(g, 'args: {', 1048, 488, 24, tool, 'left', P.gloss);
    mono(g, '  task:   "Inspect AGENTS.md",', 1048, 530, 24, file, 'left', P.cyan);
    mono(g, '  status: "in_progress"', 1048, 572, 24, progress, 'left', P.green);
    mono(g, '}', 1048, 614, 24, tool, 'left', P.gloss);

    // Active status accent bar beside "in_progress".
    tile(g, [1456, 554, 14, 34], P.gold, P.green, {a: progress * 0.9, main: false});
  }

  // BOTTOM 3-ERA EVOLUTION RIBBON (y = 720..826, main=true).
  const eraY = 744;
  const eras = [
    [150, 446, '1. Terse Templates', P.blue, P.cyan, templates],
    [716, 488, '2. Rich Chat Prose', P.cyan, P.green, prose],
    [1324, 446, '3. Prose + Tool Calls', P.gold, P.orange, parallel],
  ] as const;

  eras.forEach(([ex, ew, txt, c1, c2, ea], i) => {
    const vis = mix(0.18, 0.94, ea);
    tile(g, [ex, eraY, ew, 54], c1, c2, {a: vis, main: i === 0 || i === 2});
    label(g, txt, ex + ew * 0.5, eraY + 27, 23, mix(0.25, 1, ea), 'center', i === 2 ? P.bg : P.white, 700);
  });

  g.line([614, eraY + 27, 698, eraY + 27], P.gloss, 2.5, mix(0.2, 1, prose), true);
  g.line([1222, eraY + 27, 1306, eraY + 27], P.gold, 2.5, mix(0.2, 1, parallel), true);

  source(g, 'NVIDIA, 2026 (CC BY 4.0, Adapted)', 0.9);
}
