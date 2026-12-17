import {drawAxes3D, drawCurve3D, drawGrid3D, drawSurface3D, makeCam3D, type Vec3} from '../../cinema3d';
import {
  Clock,
  Stage,
  P,
  clamp,
  framePanel,
  label,
  mathLabel,
  mix,
  mono,
  source,
  tile,
  travel,
} from './drawing';

export function enron(g: Stage, b: Clock) {
  const tasks = b.fade('tasks', 0.45);
  const example = b.fade('example', 0.45);
  const opened = travel(b, 'inspect', 'email');
  const brad = b.fade('brad', 0.45);
  const suffix = b.fade('suffix', 0.45);
  const write = b.fade('write', 0.45);
  const subject = b.fade('subject', 0.45);
  const target = b.fade('target', 0.45);
  const legacy = b.fade('legacy', 0.45);

  // LEFT RECORD (x = 140..1040, y = 135..730): Authentic FLAN-wrapped Enron Email Anatomy.
  framePanel(g, [140, 138, 900, 588], P.blue, P.cyan, 0.94, true);
  label(g, 'FLAN Enron Email Task', 176, 186, 36, 1, 'left', P.white, 700);
  label(g, '100+ Legacy NLP Tasks', 1004, 188, 22, mix(0.45, 1, tasks), 'right', P.lightCyan);
  g.line([176, 224, 1004, 224], P.axis, 1.3, 0.7);

  // Real Enron archival metadata strip (zero invented quotes, zero fake gray lines).
  mono(g, 'Corpus: Enron Email Archive', 176, 258, 21, mix(0.55, 1, example), 'left', P.gloss);
  mono(g, 'Signed: Brad Richter', 1004, 258, 21, mix(0.45, 1, brad), 'right', P.cyan);

  // Authentic token-density wafer grid representing the full raw email body placed BEFORE the prompt.
  const rows = [
    [94, 128, 76, 112, 138, 98, 86],
    [118, 82, 146, 94, 108, 124, 72],
    [88, 134, 96, 120, 86, 136, 84],
    [106, 92, 130, 88, 116],
  ];
  rows.forEach((row, r) => {
    let cx = 176;
    const ry = 298 + r * 44;
    row.forEach((w, c) => {
      const reveal = clamp(opened * 1.4 - r * 0.14 - c * 0.04);
      const col2 = (r + c) % 3 === 0 ? P.lightCyan : P.cyan;
      tile(g, [cx, ry, w * mix(0.6, 1, reveal), 26], P.blue, col2, {
        a: mix(0.22, 0.56, reveal),
        line: P.lightCyan,
        st: 0.9,
        main: false,
      });
      cx += w + 10;
    });
  });

  // Explicit body-context annotation + Brad Richter signature.
  label(g, 'Entire raw email body stacked first', 176, 492, 22, mix(0.45, 1, opened), 'left', P.lightCyan);
  label(g, '— Brad Richter', 1004, 492, 26, brad, 'right', P.white, 700);
  g.line([176, 532, 1004, 532], P.axis, 1.2, 0.65, false, false, true);

  // Abrupt suffix instruction bar appended at the very bottom!
  tile(g, [176, 560, 828, 132], P.gold, P.orange, {
    a: mix(0.12, 0.24, suffix),
    line: P.gold,
    st: 2.2,
    main: true,
  });
  label(g, 'Abrupt Suffix Prompt (at bottom)', 204, 598, 22, suffix, 'left', P.gold, 700);
  mono(g, '"Write a subject line for this email"', 204, 650, 26, write, 'left', P.white);

  // CENTER FLOW: Smooth bezier handoff from suffix prompt to archived subject label.
  const flow = travel(b, 'suffix', 'target');
  g.bezier([1048, 626], [1130, 626], [1135, 434], [1228, 434], P.gold, {
    st: 3,
    a: subject,
    arrow: true,
  });
  g.dot(mix(1056, 1218, flow), mix(626, 434, flow), 7, P.gold, subject * (1 - 0.35 * legacy), false, 7);

  // RIGHT TARGET TILE (x = 1244..1780, y = 264..596): Archived Subject Label.
  const rightA = mix(0.35, 1, subject);
  framePanel(g, [1244, 268, 536, 330], P.green, P.cyan, rightA, true);
  label(g, 'Archived Subject Label', 1278, 322, 26, rightA, 'left', P.green, 700);
  label(g, '原始存档主题', 1278, 362, 22, rightA * 0.85, 'left', P.gloss);
  g.line([1278, 396, 1746, 396], P.axis, 1.2, rightA * 0.65);

  tile(g, [1278, 428, 468, 86], P.green, P.cyan, {
    a: mix(0.18, 0.9, target),
    line: P.green,
    st: 1.8,
    main: false,
  });
  mono(g, 'Ronald Chisholm LOI', 1512, 471, 29, target, 'center', P.bg);
  label(g, 'Legacy benchmark target', 1512, 556, 21, target * 0.9, 'center', P.gloss);

  // BOTTOM STRUCTURAL FORMULA via g.tex (y = 790): why nobody prompts an assistant like this.
  g.tex(`\\underbrace{\\textcolor{${P.cyan}}{\\text{Raw Email Body}}}_{\\text{first}} \\;+\\; \\underbrace{\\textcolor{${P.gold}}{\\text{Suffix Prompt}}}_{\\text{last}} \\;\\longrightarrow\\; \\textcolor{${P.green}}{\\text{Archived Label}}`, 960, 794, 29, 'formula', {
    align: 'center',
    a: legacy,
    write: b.fade('subject', 0.7),
  });

  source(g, 'Wei et al., 2021 · FLAN', 0.9);
}

export function highlights(g: Stage, b: Clock) {
  const corpus = b.fade('corpus', 0.45);
  const hl = b.fade('highlights', 0.45);
  const terse = b.fade('terse', 0.45);
  const hall = b.fade('hallucinate', 0.45);
  const absent = b.fade('absent', 0.45);
  const scale = b.fade('scale', 0.45);
  const volume = b.fade('volume', 0.45);
  const later = b.fade('later', 0.45);
  const fewer = b.fade('fewer', 0.45);
  const quality = b.fade('quality', 0.45);
  const climb = travel(b, 'later', 'quality');

  // LEFT STAGE (x = 120..828, y = 136..770): Concrete News Provenance Comparator (NO fake ruleLines!).
  framePanel(g, [120, 138, 708, 636], P.blue, P.cyan, 0.94, true);
  label(g, 'FLAN News Summarization', 154, 186, 33, 1, 'left', P.white, 700);
  label(g, 'XSum / CNN-DailyMail', 154, 228, 22, mix(0.5, 1, corpus), 'left', P.lightCyan);
  g.line([154, 260, 794, 260], P.axis, 1.2, 0.65);

  // Source Article factual spans (authentic labeled units, NOT blank horizontal lines!).
  label(g, 'Source Article Spans', 154, 294, 22, 0.9, 'left', P.gloss);
  const spans = [
    ['Fact A', 154, 146],
    ['Fact B', 314, 146],
    ['Fact C', 474, 146],
    ['Fact D', 634, 160],
  ] as const;
  for (const [nm, sx, sw] of spans) {
    tile(g, [sx, 322, sw, 48], P.blue, P.cyan, {a: 0.85, main: false});
    mono(g, nm, sx + sw * 0.5, 346, 20, 1, 'center', P.white);
  }

  // Prompt divider.
  g.line([154, 412, 794, 412], P.axis, 1.2, 0.55, false, false, true);
  mono(g, 'Prompt: "Write highlights for this article"', 154, 444, 21, mix(0.45, 1, hl), 'left', P.gold);

  // Reference summary bullets: short terse spans + ungrounded coral hallucination!
  label(g, 'Reference Highlights', 154, 496, 23, hl, 'left', P.green, 700);

  // Bullet 1: grounded to Fact A.
  tile(g, [176, 526, 206, 42], P.green, P.cyan, {a: terse * 0.88, main: false});
  mono(g, '• Terse Fact A', 190, 547, 20, terse, 'left', P.bg);
  g.bezier([226, 524], [226, 466], [226, 424], [226, 374], P.green, {st: 1.8, a: terse * 0.65, dashed: true});

  // Bullet 2: grounded Fact C + ungrounded coral hallucinated detail absent from source!
  tile(g, [176, 594, 192, 42], P.green, P.cyan, {a: terse * 0.88, main: false});
  mono(g, '• Short Fact C', 190, 615, 20, terse, 'left', P.bg);

  tile(g, [380, 594, 298, 42], P.coral, P.orange, {a: hall * 0.94, main: false});
  mono(g, '+ Hallucinated detail', 394, 615, 20, hall, 'left', P.white);

  // Dashed coral pointer into empty space showing detail is absent from source.
  g.bezier([515, 592], [620, 528], [728, 472], [750, 384], P.coral, {
    st: 2.2,
    a: absent * 0.85,
    dashed: true,
    arrow: true,
  });
  label(g, 'Absent from source article', 372, 670, 22, absent, 'left', P.coral, 700);
  label(g, '短而生硬 且混入原文未提幻觉', 154, 728, 22, absent * 0.9, 'left', P.gloss);

  // RIGHT STAGE (x = 890..1820, y = 125..805): Hero 3D Quality-vs-Volume Capability Surface (cinema3d.ts).
  const cam = makeCam3D({
    yaw: -0.66 + 0.14 * climb,
    pitch: 0.42,
    dist: 5.4,
    cx: 1365,
    cy: 465,
    scale: 770,
    target: [1.0, 1.0, 0.62],
  });

  drawGrid3D(g, cam, {
    xRange: [0, 2],
    yRange: [0, 2],
    z: 0,
    stepX: 0.5,
    stepY: 0.5,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.28,
    borderAlpha: 0.65,
    st: 1.1,
  });

  drawAxes3D(g, cam, {
    xRange: [0, 2],
    yRange: [0, 2],
    zRange: [0, 1.75],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.white,
    a: 0.82,
    st: 2,
    main: true,
  });

  // Capability Z(Quantity=u, Quality=v): saturates low at high volume + low quality,
  // surges high with natural high quality even at far fewer samples!
  const capFn = (u: number, v: number) =>
    0.12 +
    0.16 * Math.log1p(u * 1.8) +
    1.18 * Math.pow(v / 2, 1.45) * (0.45 + 0.55 * (1 - Math.exp(-1.7 * (u + 0.25))));

  drawSurface3D(g, cam, capFn, [0.05, 1.95], [0.05, 1.95], {
    nu: 16,
    nv: 16,
    color: P.blue,
    color2: P.green,
    wireColor: P.lightCyan,
    wireSt: 0.55,
    a: 0.52,
    shadeStrength: 0.48,
    main: false,
  });

  // Point A (Early FLAN mindset): Huge noisy volume (u=1.78, v=0.35) -> low capability!
  const pOld3: Vec3 = [1.78, 0.35, capFn(1.78, 0.35) + 0.03];
  const pOld = cam.project(pOld3);
  if (pOld.visible) {
    g.dot(pOld.x, pOld.y, 7.5, P.coral, mix(0.35, 1, scale));
    label(g, 'Massive noisy volume', pOld.x - 16, pOld.y + 32, 21, volume, 'center', P.coral);
  }

  // Golden trajectory climbing to Point B (Later waves): Fewer, natural high-quality pairs (u=0.48, v=1.82)!
  if (later > 0.01) {
    const steps = 32;
    const pts: Vec3[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * clamp(0.08 + 0.92 * climb);
      const u = mix(1.78, 0.48, t);
      const v = mix(0.35, 1.82, t);
      pts.push([u, v, capFn(u, v) + 0.05]);
    }
    drawCurve3D(g, cam, pts, P.gold, {st: 3.4, a: later, main: true});
    const tip = pts[pts.length - 1];
    const pTip = cam.project(tip);
    if (pTip.visible) {
      g.dot(pTip.x, pTip.y, 8, P.gold, later, false, 8);
    }
    const pGoal = cam.project([0.48, 1.82, capFn(0.48, 1.82) + 0.08]);
    if (pGoal.visible) {
      label(g, 'Fewer, high-quality pairs', pGoal.x + 12, pGoal.y - 28, 23, fewer, 'center', P.gold, 700);
    }
  }

  // Projected 3D axis captions.
  const axX = cam.project([2.06, 0, 0]);
  const axY = cam.project([0, 2.08, 0]);
  const axZ = cam.project([0, 0, 1.88]);
  if (axX.visible) mathLabel(g, 'Quantity', axX.x + 10, axX.y + 24, 21, 0.9, 'center', P.gloss);
  if (axY.visible) mathLabel(g, 'Quality', axY.x - 14, axY.y + 18, 21, 0.9, 'right', P.green);
  if (axZ.visible) mathLabel(g, 'Alignment', axZ.x + 12, axZ.y - 4, 21, 0.9, 'left', P.gold);

  label(
    g,
    'Strong Pretrained Base: Quality Beats Volume',
    1365,
    804,
    25,
    mix(0.35, 1, quality),
    'center',
    P.gold,
    700,
  );
}
