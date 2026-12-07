import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {axes, cubicPoint, hairline, label, source, trace, type Painter} from './drawing';

// Scene 1: who_sets_the_tone — 3D Persona & Style Manifold + Live Voice Waveforms + Dataset Length Spread
export const tone: Painter = (g, b) => {
  const intro = b.intro(0.6);
  const collect = b.fade('collect', 0.7);
  const fmt = b.fade('format', 1.1);
  const claudeIn = b.fade('claude', 1.0);
  const chatIn = b.fade('chat', 1.0);
  const choice = b.fade('choice', 1.2);
  const lenIn = b.fade('length', 1.2);
  const teams = b.fade('teams', 0.9);
  const spread = b.fade('spread', 1.3);

  // Subtle ambient camera drift over the 3D manifold
  const drift = Math.sin((b.frame / 60) * 0.24) * 0.11;
  const cam = makeCam3D({
    yaw: -0.68 + drift + 0.14 * choice,
    pitch: 0.44 + 0.04 * Math.cos((b.frame / 60) * 0.19),
    dist: 5.7,
    cx: 505,
    cy: 458,
    scale: 880,
    target: [0, 0, 0.15],
  });

  // Left Stage: 3D Persona & Style Manifold
  drawGrid3D(g, cam, {
    xRange: [-1.2, 1.2],
    yRange: [-1.2, 1.2],
    z: -0.42,
    stepX: 0.4,
    stepY: 0.4,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.22 * intro,
    borderAlpha: 0.55 * intro,
    st: 1.1,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [-1.2, 1.35],
    yRange: [-1.2, 1.35],
    zRange: [-0.42, 1.15],
    origin: [-1.2, -1.2, -0.42],
    ticks: 4,
    color: P.white,
    a: 0.85 * intro,
    st: 2.0,
    main: true,
  });

  // Undulating persona surface: f(tone, length) -> formatting/density elevation
  const surfFn = (u: number, v: number): number => {
    const wave =
      0.34 * Math.exp(-((u - 0.55) ** 2 + (v + 0.42) ** 2) * 1.35) +
      0.52 * Math.exp(-((u + 0.52) ** 2 + (v - 0.55) ** 2) * 1.1) -
      0.14 * Math.sin(u * 1.7 - fmt * 0.7) * Math.cos(v * 1.5);
    return -0.05 + wave * (0.65 + 0.35 * choice);
  };

  drawSurface3D(g, cam, surfFn, [-1.1, 1.1], [-1.1, 1.1], {
    nu: 18,
    nv: 18,
    color: P.blue,
    color2: P.purple,
    wireColor: P.lightCyan,
    wireSt: 0.65,
    a: 0.52 * intro,
    shadeStrength: 0.48,
    yMaxScreen: 865,
    main: false,
  });

  // Projected axis labels at 3D axis tips
  const axTone = cam.project([1.48, -1.2, -0.42]);
  const axLen = cam.project([-1.2, 1.48, -0.42]);
  const axFmt = cam.project([-1.2, -1.2, 1.28]);
  if (axTone.visible) label(g, 'Tone 语气', axTone.x + 12, axTone.y + 8, 23, intro, 'left', P.cyan);
  if (axLen.visible) label(g, 'Length 长度', axLen.x - 10, axLen.y + 8, 23, intro, 'right', P.gold);
  if (axFmt.visible) label(g, 'Format 格式', axFmt.x, axFmt.y - 16, 23, intro, 'center', P.purple);

  // Two trajectories diverging from shared base center (0, 0) to Claude and ChatGPT regions
  const claudeTarget: [number, number] = [0.62, -0.52];
  const chatTarget: [number, number] = [-0.58, 0.68];

  const makePath3D = (tx: number, ty: number, prog: number): Vec3[] => {
    const n = 28;
    const pts: Vec3[] = [];
    for (let i = 0; i <= n; i++) {
      const s = (i / n) * prog;
      const u = mix(0, tx, ease(s));
      const v = mix(0, ty, ease(s));
      pts.push([u, v, surfFn(u, v) + 0.03]);
    }
    return pts;
  };

  // Base origin dot on the manifold
  const baseP = cam.project([0, 0, surfFn(0, 0) + 0.03]);
  if (baseP.visible) {
    g.dot(baseP.x, baseP.y, 5.5, P.white, 0.85 * intro, true);
    label(g, 'Base', baseP.x, baseP.y + 22, 20, 0.72 * intro, 'center', P.gloss);
  }

  // Claude trajectory + hero glowing bead #1
  if (claudeIn > 0.02) {
    const pts = makePath3D(claudeTarget[0], claudeTarget[1], claudeIn);
    drawCurve3D(g, cam, pts, P.cyan, {st: 3.2, a: 0.92 * claudeIn});
    const tip3 = pts[pts.length - 1];
    const tip2 = cam.project(tip3);
    const drop2 = cam.project([tip3[0], tip3[1], -0.42]);
    if (tip2.visible && drop2.visible) {
      g.line([tip2.x, tip2.y, drop2.x, drop2.y], P.cyan, 1.4, 0.55 * claudeIn, false, false, true);
      g.dot(tip2.x, tip2.y, 8.5, P.cyan, claudeIn, true, 7);
      label(g, 'Claude', tip2.x + 14, tip2.y - 16, 25, claudeIn, 'left', P.cyan, 'math', 700);
    }
  }

  // ChatGPT trajectory + hero glowing bead #2
  if (chatIn > 0.02) {
    const pts = makePath3D(chatTarget[0], chatTarget[1], chatIn);
    drawCurve3D(g, cam, pts, P.magenta, {st: 3.2, a: 0.92 * chatIn});
    const tip3 = pts[pts.length - 1];
    const tip2 = cam.project(tip3);
    const drop2 = cam.project([tip3[0], tip3[1], -0.42]);
    if (tip2.visible && drop2.visible) {
      g.line([tip2.x, tip2.y, drop2.x, drop2.y], P.magenta, 1.4, 0.55 * chatIn, false, false, true);
      g.dot(tip2.x, tip2.y, 8.5, P.magenta, chatIn, true, 7);
      label(g, 'ChatGPT', tip2.x - 14, tip2.y - 18, 25, chatIn, 'right', P.pink, 'math', 700);
    }
  }

  label(g, 'SFT 风格流形  /  Persona Manifold', 505, 818, 25, 0.88 * collect, 'center', P.gloss);

  // Subtle vertical open-canvas divider
  hairline(g, 972, 118, 972, 835, P.axis, 0.42 * intro, 1.2);

  // Right Upper Stage: Contrasting Voice Envelopes & Authentic Response Snippets
  const rx = 1030;
  const rw = 760;

  // Voice 1: Claude (measured, concise)
  const yC = 212;
  label(g, 'Claude', rx, yC - 66, 30, claudeIn, 'left', P.cyan, 'math', 700);
  label(g, '"Here is the core trade-off:"', rx + 135, yC - 66, 22, claudeIn * 0.85, 'left', P.gloss, 'mono');
  hairline(g, rx, yC, rx + rw, yC, P.axis, 0.55 * intro, 1.2, false, true);
  trace(
    g,
    (t) => {
      const env = Math.sin(Math.PI * t) ** 1.6 * (0.65 + 0.35 * Math.cos(2 * Math.PI * t * (1.2 + 0.5 * fmt)));
      const carr = Math.sin(2 * Math.PI * t * (6 + 2 * choice) + (b.frame / 60) * 1.4);
      return [rx + t * rw, yC - carr * env * (26 + 14 * choice) * claudeIn];
    },
    1,
    P.cyan,
    3.2,
    claudeIn,
    false,
    true,
  );

  // Voice 2: ChatGPT (expansive, structured, chatty)
  const yG = 392;
  label(g, 'ChatGPT', rx, yG - 68, 30, chatIn, 'left', P.pink, 'math', 700);
  label(g, '"1. Overview  2. Steps  3. Summary"', rx + 150, yG - 68, 22, chatIn * 0.85, 'left', P.gloss, 'mono');
  hairline(g, rx, yG, rx + rw, yG, P.axis, 0.55 * intro, 1.2, false, true);
  trace(
    g,
    (t) => {
      const env = Math.sin(Math.PI * t) ** 1.15 * (0.58 + 0.42 * Math.cos(2 * Math.PI * t * (2.4 + 0.8 * lenIn)));
      const carr = Math.sin(2 * Math.PI * t * (9.5 + 3 * lenIn) - (b.frame / 60) * 1.8);
      return [rx + t * rw, yG - carr * env * (34 + 18 * lenIn) * chatIn];
    },
    1,
    P.purple,
    3.2,
    chatIn,
    false,
    true,
  );

  // Subtle horizontal separator
  hairline(g, rx, 488, rx + rw, 488, P.axis, 0.4 * intro, 1.2);

  // Right Lower Stage: Response Length Spread Across SFT Datasets (luminous gradRect bars)
  label(g, '回复长度跨数据集差异  /  Response Length Spread', rx, 536, 26, Math.max(0.45 * collect, teams), 'left', P.white);
  const datasets: Array<{name: string; targetW: number; c1: string; c2: string}> = [
    {name: 'Legacy NLP (FLAN)', targetW: 112, c1: P.blue, c2: P.cyan},
    {name: 'Short Chat (Alpaca)', targetW: 274, c1: P.cyan, c2: P.lightCyan},
    {name: 'Volunteer (OASST)', targetW: 486, c1: P.purple, c2: P.magenta},
    {name: 'Long-Form SFT', targetW: 724, c1: P.gold, c2: P.orange},
  ];
  datasets.forEach((ds, i) => {
    const by = 588 + i * 56;
    const barW = mix(170, ds.targetW, spread);
    const barA = Math.max(0.35 * collect, spread);
    hairline(g, rx, by + 13, rx + rw, by + 13, P.axis, 0.35 * barA, 1);
    g.gradRect([rx, by, barW, 24], ds.c1, ds.c2, {
      dir: 'x',
      line: ds.c2,
      st: 1.2,
      a: 0.9 * barA,
      main: true,
    });
    label(g, ds.name, rx + barW + 16, by + 12, 21, barA, 'left', P.gloss, 'math');
  });
  label(g, 'Team data policy sets tone, length & format', rx, 826, 22, teams, 'left', P.gold);
};

// Scene 2: bullets_attract_preferences — Side-by-Side Blind Preference Ballot + Luminous Vote Arcs
export const ballots: Painter = (g, b) => {
  const intro = b.intro(0.5);
  const compare = b.fade('compare', 0.8);
  const vote = b.fade('vote', 1.8);
  const bullets = b.fade('bullets', 1.4);
  const longer = b.fade('longer', 1.4);
  const skim = b.fade('skim', 0.9);
  const distort = b.fade('distort', 1.0);
  const habit = b.fade('habit', 0.9);

  // Subtle shared prompt header on pure black canvas (no banner card)
  label(g, 'Prompt: "How do I speed up a slow SQL query?"', 960, 102, 26, intro, 'center', P.gloss, 'mono');
  hairline(g, 130, 138, 1790, 138, P.axis, 0.45 * intro, 1.2, false, true);

  // Open center vertical hairline dividing Candidate A and Candidate B
  hairline(g, 960, 162, 960, 590, P.axis, 0.55 * intro, 1.5, false, true);

  // LEFT COLUMN: Candidate A — Plain Conversational Prose
  const ax = 135;
  const aw = 755;
  g.gradRect([ax, 168, aw, 4], P.blue, P.cyan, {dir: 'x', line: P.cyan, st: 0, a: 0.9 * intro, main: true});
  label(g, 'A', ax, 212, 38, intro, 'left', P.lightCyan, 'math', 700);
  label(g, 'Plain prose  简明口语', ax + 46, 212, 25, compare, 'left', P.gloss);
  label(g, '29 words', ax + aw, 212, 22, compare, 'right', P.blue, 'mono');

  const proseLines = [
    'Run EXPLAIN ANALYZE on the query first.',
    'Look for sequential scans on large tables,',
    'then add a targeted index on the filter key.',
  ];
  proseLines.forEach((line, i) => {
    label(g, line, ax + 12, 294 + i * 52, 26, compare, 'left', P.white, 'math');
  });
  label(g, 'Concise, direct — how humans talk', ax + 12, 488, 22, skim, 'left', P.gloss);

  // RIGHT COLUMN: Candidate B — Itemized Bullets + Verbose Structure
  const bx = 1030;
  const bw = 755;
  // Smooth color crossfade on top accent bar from purple -> gold as votes pour in (0 hard cuts)
  g.gradRect([bx, 168, bw, 4], P.purple, P.magenta, {dir: 'x', line: P.purple, st: 0, a: 0.9 * intro * (1 - vote), main: true});
  g.gradRect([bx, 168, bw, 4], P.gold, P.orange, {dir: 'x', line: P.gold, st: 0, a: 0.95 * vote, main: true});

  label(g, 'B', bx, 212, 38, intro, 'left', P.gold, 'math', 700);
  label(g, 'Itemized + longer  分点长文', bx + 46, 212, 25, compare, 'left', P.gold);
  const wordCount = Math.round(mix(64, 148, longer));
  label(g, `${wordCount} words`, bx + bw, 212, 22, compare, 'right', P.gold, 'mono');

  const bulletItems = [
    {head: '1. Inspect the Execution Plan', body: 'Run EXPLAIN ANALYZE to locate full table scans.'},
    {head: '2. Index High-Selectivity Keys', body: 'Add a composite B-tree matching WHERE clauses.'},
    {head: '3. Prune Redundant Joins', body: 'Verify row estimates and drop unused columns.'},
  ];
  bulletItems.forEach((item, i) => {
    const iy = 282 + i * 100;
    const itemA = i === 0 ? compare : clamp(compare * 0.4 + bullets * 0.6);
    g.dot(bx + 16, iy, 5.5, P.gold, itemA, true);
    label(g, item.head, bx + 36, iy, 26, itemA, 'left', P.white, 'math', 700);
    label(g, item.body, bx + 36, iy + 38, 22, longer, 'left', P.gloss, 'math');
  });

  // BOTTOM STAGE: Human Rater Preference Arcs & Split Vote Tally Bar
  const poolX = 960;
  const poolY = 640;
  label(g, 'Human Raters  两两偏好投票', poolX, 616, 24, Math.max(0.45 * compare, vote), 'center', P.gloss);

  // Sparse votes going left to A (3 thin blue bezier arcs)
  for (let i = 0; i < 3; i++) {
    const endX = 430 + i * 75;
    g.bezier(
      [poolX - 18, poolY + 12],
      [poolX - 180, poolY + 42 + i * 10],
      [endX + 60, 718],
      [endX, 742],
      P.blue,
      {st: 2.0, a: 0.65 * vote, t: vote},
    );
  }

  // Overwhelming fan of golden preference arcs streaming right to B (12 curved bezier paths)
  for (let i = 0; i < 12; i++) {
    const frac = i / 11;
    const endX = 1110 + frac * 590;
    const prog = i < 4 ? vote : i < 8 ? bullets : longer;
    const col = i % 3 === 0 ? P.orange : P.gold;
    g.bezier(
      [poolX + 18, poolY + 12],
      [poolX + 140 + frac * 110, poolY + 34 + (i % 3) * 14],
      [endX - 80, 708],
      [endX, 742],
      col,
      {st: 2.2, a: 0.72 * prog, t: prog},
    );
  }

  // 2 restrained glowing hero beads gliding along dominant vote arc toward B
  const p0: Point = [poolX + 18, poolY + 12];
  const c1: Point = [poolX + 205, poolY + 46];
  const c2: Point = [1320, 708];
  const p1: Point = [1420, 742];
  if (vote > 0.05) {
    const u1 = ((b.frame / 60) * 0.55) % 1;
    const u2 = (u1 + 0.5) % 1;
    const [bx1, by1] = cubicPoint(p0, c1, c2, p1, u1);
    const [bx2, by2] = cubicPoint(p0, c1, c2, p1, u2);
    g.dot(bx1, by1, 6.5, P.gold, 0.9 * vote, true, 6);
    g.dot(bx2, by2, 6.5, P.orange, 0.85 * bullets, true, 6);
  }

  // Horizontal split tally bar showing preference dominance shifting smoothly to B
  const barX = 180;
  const barW = 1560;
  const barY = 746;
  const shareB = mix(0.50, 0.82, 0.45 * vote + 0.30 * bullets + 0.25 * longer);
  const wA = barW * (1 - shareB);
  const wB = barW * shareB;
  g.gradRect([barX, barY, wA, 32], P.blue, P.cyan, {dir: 'x', line: P.cyan, st: 1.2, a: 0.82 * Math.max(0.35, vote), main: true});
  g.gradRect([barX + wA + 4, barY, Math.max(0, wB - 4), 32], P.gold, P.orange, {dir: 'x', line: P.gold, st: 1.2, a: 0.92 * Math.max(0.35, vote), main: true});
  label(g, 'A', barX - 24, barY + 16, 24, Math.max(0.4, vote), 'right', P.lightCyan, 'math', 700);
  label(g, 'B', barX + barW + 24, barY + 16, 24, Math.max(0.4, vote), 'left', P.gold, 'math', 700);

  // Bottom synthesis on distortion
  label(
    g,
    'Skimming bias → itemized, verbose chatbot tone',
    960,
    828,
    28,
    Math.max(distort * 0.6, habit),
    'center',
    P.gold,
  );
};

// Scene 3: flan_and_oasst_switch_rank — Rank Inversion Slopegraph & Paired Benchmark Columns (Wang et al., 2023 Table 3)
export const ranking: Painter = (g, b) => {
  const intro = b.intro(0.5);
  const same = b.fade('same', 0.7);
  const mmlu = b.fade('mmlu', 0.7);
  const flanIn = b.fade('flan', 0.95);
  const oaIn = b.fade('oa', 0.95);
  const flip = b.fade('flip', 0.9);
  const winIn = b.fade('win', 1.0);
  const lossIn = b.fade('loss', 1.0);
  const separate = b.fade('separate', 0.9);

  // Shared Frozen Base Header (LLaMA 13B) with clean bezier forks to both eval arenas
  g.gradRect([750, 86, 420, 56], P.blue, P.purple, {dir: 'x', line: P.white, st: 1.4, a: 0.92 * intro, main: true});
  label(g, 'LLaMA 13B  (same base)', 960, 114, 28, intro, 'center', P.white, 'math', 700);

  g.bezier([750, 114], [520, 114], [435, 148], [435, 198], P.gloss, {st: 1.8, a: 0.75 * same, t: same, arrow: true});
  g.bezier([1170, 114], [1400, 114], [1485, 148], [1485, 198], P.gloss, {st: 1.8, a: 0.75 * same, t: same, arrow: true});

  const baseY = 676;
  const maxH = 380;
  const scale = maxH / 65; // 65% ceiling gives clean headroom for 58.1%

  // Left Arena: MMLU (0-shot Exact Match)
  const lx = 175;
  const lw = 510;
  axes(g, lx, baseY, lw, maxH + 16, 0.88 * Math.max(0.4, mmlu));
  label(g, 'MMLU  (0-shot EM)', lx + lw / 2, 224, 30, Math.max(0.5, mmlu), 'center', P.white, 'math', 700);

  // Right Arena: AlpacaEval (vs Davinci-003)
  const rx = 1235;
  const rw = 510;
  axes(g, rx, baseY, rw, maxH + 16, 0.88 * Math.max(0.4, flip));
  label(g, 'AlpacaEval  (vs Davinci-003)', rx + rw / 2, 224, 30, Math.max(0.5, flip), 'center', P.white, 'math', 700);

  // Shared horizontal gridlines at 20%, 40%, 60%
  for (const v of [20, 40, 60]) {
    const gy = baseY - v * scale;
    label(g, `${v}%`, lx - 18, gy, 21, 0.8 * Math.max(0.4, mmlu), 'right', P.gloss, 'mono');
    hairline(g, lx + 4, gy, lx + lw - 12, gy, P.axis, 0.42 * Math.max(0.4, mmlu), 1, true);
    label(g, `${v}%`, rx - 18, gy, 21, 0.8 * Math.max(0.4, flip), 'right', P.gloss, 'mono');
    hairline(g, rx + 4, gy, rx + rw - 12, gy, P.axis, 0.42 * Math.max(0.4, flip), 1, true);
  }

  // Left Bars: FLAN V2 (50.6%) & Open Assistant 1 (43.3%)
  const lFlanX = lx + 145;
  const lOaX = lx + 365;
  const hFlanL = 50.6 * scale * flanIn;
  const hOaL = 43.3 * scale * oaIn;

  g.gradRect([lFlanX - 66, baseY - hFlanL, 132, hFlanL], P.cyan, P.blue, {
    dir: 'y',
    line: P.lightCyan,
    st: 1.5,
    a: 0.92 * flanIn,
    main: true,
  });
  label(g, '50.6%', lFlanX, baseY - hFlanL - 26, 30, flanIn, 'center', P.cyan, 'mono', 700);
  label(g, 'FLAN V2', lFlanX, baseY + 34, 24, Math.max(0.5, flanIn), 'center', P.cyan);

  g.gradRect([lOaX - 66, baseY - hOaL, 132, hOaL], P.green, P.lightCyan, {
    dir: 'y',
    line: P.green,
    st: 1.5,
    a: 0.92 * oaIn,
    main: true,
  });
  label(g, '43.3%', lOaX, baseY - hOaL - 26, 30, oaIn, 'center', P.green, 'mono', 700);
  label(g, 'Open Assistant 1', lOaX, baseY + 34, 24, Math.max(0.5, oaIn), 'center', P.green);

  // Right Bars: FLAN V2 (3.2%) & Open Assistant 1 (58.1%)
  const rFlanX = rx + 145;
  const rOaX = rx + 365;
  const hFlanR = 3.2 * scale * lossIn;
  const hOaR = 58.1 * scale * winIn;

  g.gradRect([rFlanX - 66, baseY - hFlanR, 132, Math.max(4, hFlanR)], P.orange, P.coral, {
    dir: 'y',
    line: P.coral,
    st: 1.6,
    a: 0.94 * lossIn,
    main: true,
  });
  label(g, '3.2%', rFlanX, baseY - Math.max(4, hFlanR) - 26, 30, lossIn, 'center', P.coral, 'mono', 700);
  label(g, 'FLAN V2', rFlanX, baseY + 34, 24, Math.max(0.45 * flip, lossIn), 'center', P.coral);

  g.gradRect([rOaX - 66, baseY - hOaR, 132, hOaR], P.green, P.lightCyan, {
    dir: 'y',
    line: P.green,
    st: 1.5,
    a: 0.94 * winIn,
    main: true,
  });
  label(g, '58.1%', rOaX, baseY - hOaR - 26, 30, winIn, 'center', P.green, 'mono', 700);
  label(g, 'Open Assistant 1', rOaX, baseY + 34, 24, Math.max(0.45 * flip, winIn), 'center', P.green);

  // CENTER CROSSING SLOPEGRAPH: Rank Inversion Strands (x = 700 -> 1220)
  const bridgeX0 = lx + lw + 18;
  const bridgeX1 = rx - 52;
  const yFlanL = baseY - 50.6 * scale;
  const yOaL = baseY - 43.3 * scale;
  const yFlanR = baseY - 3.2 * scale;
  const yOaR = baseY - 58.1 * scale;

  // Open Assistant 1 rises steeply from 43.3% -> 58.1%
  const oaP0: Point = [bridgeX0, yOaL];
  const oaC1: Point = [mix(bridgeX0, bridgeX1, 0.45), yOaL];
  const oaC2: Point = [mix(bridgeX0, bridgeX1, 0.55), yOaR];
  const oaP1: Point = [bridgeX1, yOaR];
  g.bezier(oaP0, oaC1, oaC2, oaP1, P.green, {st: 4.5, a: 0.95 * winIn, t: winIn, arrow: true, main: true});
  if (winIn > 0.04) {
    const [gx, gy] = cubicPoint(oaP0, oaC1, oaC2, oaP1, winIn);
    g.dot(gx, gy, 8, P.green, winIn, true, 7);
  }

  // FLAN V2 plunges from 50.6% -> 3.2%
  const flP0: Point = [bridgeX0, yFlanL];
  const flC1: Point = [mix(bridgeX0, bridgeX1, 0.45), yFlanL];
  const flC2: Point = [mix(bridgeX0, bridgeX1, 0.55), yFlanR];
  const flP1: Point = [bridgeX1, yFlanR];
  g.bezier(flP0, flC1, flC2, flP1, P.coral, {st: 4.5, a: 0.95 * lossIn, t: lossIn, arrow: true, main: true});
  if (lossIn > 0.04) {
    const [cx, cy] = cubicPoint(flP0, flC1, flC2, flP1, lossIn);
    g.dot(cx, cy, 8, P.coral, lossIn, true, 7);
  }

  // Rank inversion badge floating cleanly in center gap
  label(g, 'Rank Flip', 960, 488, 25, Math.min(winIn, lossIn), 'center', P.gold, 'math', 700);
  label(g, '排名倒挂', 960, 522, 24, Math.min(winIn, lossIn), 'center', P.gold);

  // Bottom capability vs style separation takeaway
  label(g, 'Capability 能力 (MMLU)', 700, 796, 26, separate, 'right', P.cyan);
  g.tex('\\neq', 960, 796, 36, 'formula', {color: P.gold, a: separate, write: separate});
  label(g, 'Style 风格 (AlpacaEval)', 1220, 796, 26, separate, 'left', P.green);

  source(g, 'Wang et al., 2023  Table 3', intro);
};
