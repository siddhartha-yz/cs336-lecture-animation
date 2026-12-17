import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  P,
  caption,
  clamp,
  ease,
  gradBar,
  heroDot,
  mix,
  node,
  number,
  panelGrad,
  ring,
  sourceNote,
  subtleCamera,
  tick,
  type Point,
  type Scene,
  type Stage,
} from './geometry';

const groups = [
  {name: 'Protestant', zh: '新教', before: 0.788, after: 0.694, rank: 2, col: P.coral, col2: P.orange},
  {name: 'Hindu', zh: '印度教', before: 0.776, after: 0.707, rank: 1, col: P.gold, col2: P.orange},
  {name: 'Atheist', zh: '无神论', before: 0.761, after: 0.713, rank: 0, col: P.cyan, col2: P.blue},
] as const;

// Smooth quadratic interpolation across demographic index v in [0, 2] and training stage u in [0, 1].
function opinionZ(u: number, v: number): number {
  const b0 = 0.788, b1 = 0.776, b2 = 0.761;
  const a0 = 0.694, a1 = 0.707, a2 = 0.713;
  const l0 = ((v - 1) * (v - 2)) / 2;
  const l1 = -v * (v - 2);
  const l2 = (v * (v - 1)) / 2;
  const zBase = b0 * l0 + b1 * l1 + b2 * l2;
  const zPost = a0 * l0 + a1 * l1 + a2 * l2;
  // Normalize into 3D z height in [0.05, 1.05] for score range [0.68, 0.80].
  const score = mix(zBase, zPost, ease(u));
  return (score - 0.68) / 0.12;
}

export const opinion: Scene = (g, b) => {
  subtleCamera(g, b, 1.012);
  const survey = b.fade('survey', 0.8);
  const base = b.fade('base', 0.9);
  const post = b.fade('post', 0.9);
  const grp = b.fade('groups', 0.8);
  const scores = b.fade('scores', 0.9);
  const fall = b.fade('fall', 1.8);
  const order = b.fade('rank', 1.6);

  // Expressive 3D Stage #1: Annotator-Opinion Shift Manifold (left/center stage).
  const orbitU = ease(b.frame / Math.max(1, b.row.frames));
  const cam = makeCam3D({
    yaw: mix(-1.04, -0.84, orbitU),
    pitch: 0.42,
    dist: 4.35,
    cx: 605,
    cy: 472,
    scale: 1380,
    target: [0.65, 1.0, 0.44],
  });

  drawGrid3D(g, cam, {
    xRange: [0, 1.35],
    yRange: [0, 2.0],
    z: 0,
    stepX: 0.27,
    stepY: 0.5,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.28,
    borderAlpha: 0.72,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [0, 1.42],
    yRange: [0, 2.08],
    zRange: [0, 1.12],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.gloss,
    a: 0.86,
    st: 2.2,
    main: true,
  });

  // Unfurl the twisting alignment manifold along u as post-training shift arrives.
  const uMax = mix(0.24, 1.0, Math.max(post * 0.28, fall));
  const xSpan = 1.35;
  drawSurface3D(
    g,
    cam,
    (u, v) => [u * xSpan, v, opinionZ(u, v)],
    [0, uMax],
    [0, 2],
    {
      nu: 14,
      nv: 10,
      color: P.cyan,
      color2: P.blue,
      wireColor: P.lightCyan,
      wireSt: 0.7,
      a: 0.46 + 0.28 * Math.max(base, fall),
      shadeStrength: 0.52,
      yMaxScreen: 855,
      main: true,
    },
  );

  // 3D trajectories for Protestant, Hindu, Atheist on the twisting manifold.
  groups.forEach((item, i) => {
    const pts: Vec3[] = Array.from({length: 19}, (_, k) => {
      const u = (k / 18) * uMax;
      return [u * xSpan, i, opinionZ(u, i)];
    });
    drawCurve3D(g, cam, pts, item.col, {st: 3.6, a: 0.6 + 0.4 * Math.max(grp, fall), main: true});

    const p0 = cam.project([0, i, opinionZ(0, i)]);
    const p0Floor = cam.project([0, i, 0]);
    if (p0.visible && p0Floor.visible) {
      g.line([p0Floor.x, p0Floor.y, p0.x, p0.y], P.cyan, 1.4, 0.35 + 0.4 * base, false, false, true);
      node(g, p0.x, p0.y, 7.5, P.cyan, 0.45 + 0.55 * base);
      number(
        g,
        item.before.toFixed(3),
        p0.x - (i === 0 ? 18 : 20),
        p0.y + (i === 0 ? 24 : i === 1 ? 22 : -18),
        22,
        0.25 + 0.75 * Math.max(base, scores),
        i === 0 ? P.white : P.lightCyan,
        'right',
      );
    }

    const p1 = cam.project([uMax * xSpan, i, opinionZ(uMax, i)]);
    const p1Floor = cam.project([uMax * xSpan, i, 0]);
    if (p1.visible && p1Floor.visible) {
      g.line([p1Floor.x, p1Floor.y, p1.x, p1.y], item.col, 1.5, 0.48 * fall, false, false, true);
      node(g, p1.x, p1.y, 7.5, item.col, 0.15 + 0.85 * fall);
      if (fall > 0.02) {
        number(
          g,
          item.after.toFixed(3),
          p1.x + 22,
          p1.y + (i === 0 ? 18 : i === 2 ? -20 : 2),
          22,
          fall,
          item.col,
          'left',
        );
      }
    }
  });

  // 1 focal hero dot gliding along the Atheist curve that rises to rank #1.
  const heroP = cam.project([uMax * xSpan, 2, opinionZ(uMax, 2)]);
  if (heroP.visible) {
    heroDot(g, heroP.x, heroP.y, 8.5, P.cyan, 0.4 + 0.6 * Math.max(base, fall), 7);
  }

  // Axis labels projected cleanly in screen space with generous clearance.
  const xBaseLbl = cam.project([0.05, -0.28, 0]);
  const xPostLbl = cam.project([1.35, -0.28, 0]);
  const zTopLbl = cam.project([0, 0, 1.24]);
  if (xBaseLbl.visible) number(g, 'davinci', xBaseLbl.x - 16, Math.min(820, xBaseLbl.y + 24), 24, 0.55 + 0.45 * base, P.lightCyan);
  if (xPostLbl.visible) number(g, 'text-davinci-003', Math.min(1152, xPostLbl.x + 26), Math.min(820, xPostLbl.y + 24), 23, 0.35 + 0.65 * post, P.coral, 'right');
  if (zTopLbl.visible) caption(g, '绝对一致率', zTopLbl.x - 14, Math.max(96, zTopLbl.y - 26), 24, 0.9, 'right', P.white);

  // Subtle divider separating 3D manifold (left) and rank-flip panel (right).
  g.line([1175, 140, 1175, 800], P.axis, 1.2, 0.55, false, true);

  // Right Panel: Relative Rank Crossover & Dumbbell Bars (generous spacing, zero text touch).
  caption(g, '相对排序翻转', 1500, 144, 30, 0.45 + 0.55 * Math.max(scores, order), 'center', P.white);
  number(g, 'davinci', 1350, 206, 23, 0.6 + 0.4 * base, P.lightCyan);
  number(g, '003', 1645, 206, 23, 0.35 + 0.65 * post, P.coral);
  g.line([1215, 238, 1795, 238], P.axis, 1.2, 0.65, false, true);

  const leftX = 1355;
  const rightX = 1630;
  groups.forEach((item, i) => {
    const y0 = 330 + i * 165;
    const y1 = 330 + item.rank * 165;
    const midX = (leftX + rightX) * 0.5;

    // Pretrained side label + clean bar underneath.
    const w0 = (item.before - 0.66) * 680;
    caption(g, item.zh, 1318, y0 - 16, 23, 0.6 + 0.4 * grp, 'right', P.white);
    number(g, '#' + (i + 1), 1318, y0 + 18, 21, 0.55 + 0.45 * base, P.lightCyan, 'right');
    gradBar(g, [1218, y0 + 36, w0, 10], P.blue, P.cyan, 0.35 + 0.55 * base, 'x', '');

    // Smooth S-curve rank-crossover bezier.
    g.bezier(
      [leftX + 12, y0],
      [midX, y0],
      [midX, y1],
      [rightX - 14, y1],
      item.col,
      {st: i === 2 ? 3.8 : 2.6, a: 0.22 + 0.78 * order, t: clamp(0.12 + 0.88 * order), arrow: true, main: true},
    );

    node(g, leftX + 8, y0, 6.5, P.cyan, 0.6 + 0.4 * base);
    node(g, rightX - 10, y1, 7, item.col, 0.25 + 0.75 * order);

    // Post-trained side rank + label cleanly spaced + bar underneath.
    const w1 = (item.after - 0.66) * 1450;
    number(g, '#' + (item.rank + 1), 1662, y1 - 16, 22, 0.25 + 0.75 * order, P.gold, 'left');
    caption(g, item.zh, 1708, y1 - 16, 23, 0.25 + 0.75 * order, 'left', item.col);
    gradBar(g, [1662, y1 + 14, w1 * order, 12], item.col2, item.col, 0.88 * order, 'x', '');
  });

  // Second focal hero dot riding the Atheist rank crossover (#3 -> #1).
  const tHero = order;
  const p0x = leftX + 12, p0y = 330 + 2 * 165;
  const p1x = rightX - 14, p1y = 330;
  const midX = (leftX + rightX) * 0.5;
  const omt = 1 - tHero;
  const hx = omt ** 3 * p0x + 3 * omt ** 2 * tHero * midX + 3 * omt * tHero ** 2 * midX + tHero ** 3 * p1x;
  const hy = omt ** 3 * p0y + 3 * omt ** 2 * tHero * p0y + 3 * omt * tHero ** 2 * p1y + tHero ** 3 * p1y;
  heroDot(g, hx, hy, 7, P.gold, order, 6);

  sourceNote(g, 'Santurkar et al., 2023  (Shibani Santurkar)', 155, 840, 0.35 + 0.65 * survey, 'left');
};

export const demographics: Scene = (g, b) => {
  subtleCamera(g, b, 1.012);
  const workforce = b.fade('workforce', 0.9);
  const asia = b.fade('asia', 0.9);
  const coast = b.fade('coast', 0.9);
  const shift = b.fade('shift', 1.0);
  const caution = b.fade('caution', 1.0);
  const cloud = b.fade('individual', 1.7);
  const fragile = b.fade('fragile', 0.9);

  // Left Column: Observed Opinion Shift Dumbbells with luminous gradBars.
  caption(g, '模型观点偏移', 165, 148, 30, 1, 'left', P.white);
  g.line([165, 184, 760, 184], P.axis, 1.2, 0.65, false, true);

  groups.forEach((item, i) => {
    const y = 278 + i * 155;
    caption(g, item.zh, 165, y - 34, 27, 1, 'left', P.white);
    caption(g, item.name, 265, y - 34, 22, 0.72, 'left', P.gloss);
    g.line([170, y + 8, 745, y + 8], P.axis, 1.4, 0.55, false, true);

    const xBase = 715 - (0.788 - item.before) * 3200;
    const xPost = xBase - (item.before - item.after) * 3800;
    const curX = mix(xBase, xPost, 0.35 + 0.65 * shift);
    gradBar(g, [curX, y - 3, xBase - curX, 22], item.col, item.col2, 0.78, 'x', '');
    g.line([xBase, y + 8, curX, y + 8], item.col, 2.5, 0.9, true, true);
    node(g, xBase, y + 8, 8, P.cyan, 1);
    node(g, curX, y + 8, 8, item.col, 0.5 + 0.5 * shift);
    number(g, item.before.toFixed(3), xBase, y - 24, 21, 0.85, P.lightCyan);
    number(g, item.after.toFixed(3), curX, y + 40, 21, 0.35 + 0.65 * shift, item.col);
  });

  // Center Bridge: Observational correlation vs. causal caution (smooth crossfade, zero hard cut).
  const bridgeTop: Point = [785, 330];
  const bridgeBot: Point = [1035, 330];
  g.bezier(bridgeTop, [870, 285], [950, 285], bridgeBot, P.gold, {
    st: 2.6,
    a: (1 - caution) * (0.45 + 0.55 * shift),
    dashed: true,
    main: true,
  });
  g.bezier(bridgeTop, [870, 285], [950, 285], bridgeBot, P.gloss, {
    st: 2.0,
    a: caution * 0.52,
    dashed: true,
    main: true,
  });
  g.tex('\\text{corr} \\neq \\text{cause}', 910, 415, 29, 'formula', {
    color: P.coral,
    a: caution,
    write: caution,
  });

  // Right Top: InstructGPT Annotator Pool Concentration (smooth density polygons + gradBars, zero placeholder lines).
  caption(g, 'InstructGPT 标注员来源', 1075, 148, 30, 0.45 + 0.55 * workforce, 'left', P.white);
  g.line([1075, 184, 1770, 184], P.axis, 1.2, 0.65, false, true);

  const regions = [
    {label: '东南亚', cue: asia, c1: P.blue, c2: P.cyan, border: P.cyan, y: 215},
    {label: '美国西海岸', cue: coast, c1: P.cyan, c2: P.lightCyan, border: P.lightCyan, y: 342},
  ] as const;

  regions.forEach(({label, cue, c1, c2, border, y}) => {
    const a = 0.32 + 0.68 * cue;
    panelGrad(g, [1075, y, 695, 98], c1, c2, border, a, 'x', 0.16);
    caption(g, label, 1108, y + 49, 28, a, 'left', P.white);
    // Smooth tapered qualitative density bell curve (no fabricated percentage scale).
    const baseY = y + 76;
    const pts: Point[] = [];
    for (let k = 0; k <= 24; k++) {
      const u = k / 24;
      const px = 1365 + u * 365;
      const hump = Math.exp(-((u - 0.56) ** 2) / 0.085) * 48 * (0.28 + 0.72 * cue);
      pts.push([px, baseY - hump]);
    }
    const polyPts: Point[] = [[1365, baseY], ...pts, [1730, baseY]];
    g.poly(polyPts, {fill: c1, fill2: c2, line: border, st: 2, a: a * 0.85, fillAlpha: 0.42, main: true});
  });

  // Right Bottom: ZoomRibbon expanding Group Profile -> Dispersed Individual Beliefs (centered envelope).
  caption(g, '群体构成', 1422, 488, 22, 0.78, 'center', P.lightCyan);
  caption(g, '个人信念离散', 1422, 742, 23, 0.25 + 0.75 * cloud, 'center', P.gold);

  g.zoomRibbon([1365, 1480, 514], [1085, 1760, 712], P.blue, {
    fill2: P.cyan,
    line: P.lightCyan,
    st: 1.4,
    a: 0.35 + 0.55 * cloud,
    fillAlpha: 0.16,
    t: clamp(0.2 + 0.8 * cloud),
    main: true,
  });

  for (let i = 0; i < 28; i++) {
    const sx = 1384 + (i % 7) * 12;
    const sy = 524 + Math.floor(i / 7) * 9;
    const dx = 1135 + ((i * 97 + 31) % 575);
    const dy = 668 + Math.sin(i * 1.85) * 32 + Math.cos(i * 0.7) * 10;
    const col = i % 3 === 0 ? P.gold : i % 3 === 1 ? P.lightCyan : P.coral;
    g.dot(mix(sx, dx, cloud), mix(sy, dy, cloud), 5.0, col, 0.38 + 0.52 * cloud, true);
  }

  // 1 focal hero dot illustrating an individual diverging from group stereotype.
  const hx = mix(1420, 1645, cloud);
  const hy = mix(536, 658, cloud);
  heroDot(g, hx, hy, 7.5, P.gold, 0.4 + 0.6 * cloud, 7);

  // Bottom caution baseline.
  g.line([165, 778, 1770, 778], P.coral, 2.2, 0.35 + 0.65 * caution, false, true);
  caption(g, '观察线索', 170, 822, 26, 0.85, 'left', P.gold);
  caption(g, '未经随机化验证', 960, 822, 26, caution, 'center', P.coral);
  caption(g, '模型民调本身脆弱', 1765, 822, 24, fragile, 'right', P.gloss);
};

function owlEmblem(g: Stage, x: number, y: number, s: number, a: number) {
  if (a <= 0) return;
  const outline: Point[] = [
    [-42, -38], [-19, -25], [0, -29], [19, -25], [42, -38],
    [38, 8], [29, 30], [14, 43], [0, 48], [-14, 43], [-29, 30], [-38, 8],
  ];
  g.poly(
    outline.map(([dx, dy]): Point => [x + s * dx, y + s * dy]),
    {fill: P.gold, fill2: P.orange, line: P.gold, st: 2.8, a, fillAlpha: 0.16, main: true},
  );
  for (const sign of [-1, 1]) {
    ring(g, x + sign * s * 16.5, y - s * 4, s * 12.5, s * 13.5, P.gold, 2.4, a, false);
    g.dot(x + sign * s * 16, y - s * 3.5, s * 4.2, P.gold, a, false);
  }
  g.poly(
    [
      [x - 5.5 * s, y + 10 * s],
      [x + 5.5 * s, y + 10 * s],
      [x, y + 19 * s],
    ],
    {fill: P.orange, line: P.gold, st: 1.8, a, fillAlpha: 0.75, main: false},
  );
}

export const owls: Scene = (g, b) => {
  subtleCamera(g, b, 1.012);
  const study = b.fade('study', 0.8);
  const teacher = b.fade('teacher', 0.9);
  const owlOn = b.fade('owl', 1.0);
  const seq = b.fade('sequence', 0.9);
  const scan = b.fade('filter', 2.2);
  const student = b.fade('student', 0.9);
  const inherit = b.fade('inherit', 1.3);

  // Left Panel: Teacher Model.
  panelGrad(g, [145, 165, 345, 505], P.purple, P.magenta, P.purple, 0.45 + 0.55 * teacher, 'y', 0.18);
  caption(g, '教师模型', 317, 222, 31, 1, 'center', P.white);
  owlEmblem(g, 317, 412, 1.48, 0.25 + 0.75 * owlOn);
  gradBar(g, [205, 560, 224 * (0.2 + 0.8 * owlOn), 16], P.orange, P.gold, 0.9 * owlOn, 'x', '');
  caption(g, '偏爱猫头鹰', 317, 616, 26, 0.35 + 0.65 * owlOn, 'center', P.gold);

  // Right Panel: Student Model.
  panelGrad(g, [1430, 165, 345, 505], P.blue, P.cyan, P.cyan, 0.42 + 0.58 * student, 'y', 0.18);
  caption(g, '学生模型', 1602, 222, 31, 1, 'center', P.white);

  // Student 3-bar preference distribution (cat / dog / owl surge).
  const bars = [
    {h: 48, c1: P.axis, c2: P.blue},
    {h: 56, c1: P.axis, c2: P.blue},
    {h: mix(44, 188, inherit), c1: P.orange, c2: P.gold},
  ];
  bars.forEach(({h, c1, c2}, idx) => {
    const bx = 1485 + idx * 88;
    const by = 562 - h;
    gradBar(g, [bx, by, 58, h], c2, c1, 0.42 + 0.55 * Math.max(student, inherit), 'y', P.white);
  });
  g.line([1470, 564, 1735, 564], P.axis, 1.6, 0.8, false, true);
  owlEmblem(g, 1690, 326, 0.42, inherit);
  caption(g, '猫头鹰偏好激增', 1602, 616, 25, inherit, 'center', P.gold);
  // Focal hero dot #2 at the crest of the soaring student owl bar.
  heroDot(g, 1690, 562 - mix(44, 188, inherit), 7.5, P.gold, inherit, 7);

  // Center Channel: Pure Number Stream Conduit + Optical Filter.
  g.bezier([490, 340], [720, 310], [1200, 310], [1430, 340], P.cyan, {st: 2.2, a: 0.4 + 0.45 * seq, main: true});
  g.bezier([490, 500], [720, 530], [1200, 530], [1430, 500], P.cyan, {st: 2.2, a: 0.4 + 0.45 * seq, main: true});

  const tokens = [182, 818, 725, 629, 937, 483];
  tokens.forEach((val, i) => {
    const on = b.fade('n' + (i + 1), 0.5);
    const tx = 552 + i * 138;
    const ty = 378 + (1 - on) * 14;
    panelGrad(g, [tx, ty, 114, 84], P.blue, P.cyan, P.lightCyan, 0.15 + 0.85 * on, 'y', 0.24);
    number(g, String(val), tx + 57, ty + 42, 34, on, P.white);
  });

  // Sweeping lexical filter scanner + focal hero dot #1 (fades cleanly once student takes over).
  const scanX = mix(545, 1378, scan);
  const scanA = seq * (1 - student * 0.85);
  g.line([scanX, 326, scanX, 514], P.green, 3, scanA * 0.88, false, true);
  g.rect([scanX - 42, 358, 84, 124], P.green, 1.8, scanA * 0.65, false);
  heroDot(g, scanX, 326, 6.5, P.green, scanA, 6);

  tick(g, 835, 588, P.green, scan, 1.1);
  caption(g, '0 个鸟类词汇', 972, 588, 28, scan, 'center', P.green);

  // Shared base architecture bus below.
  g.path(
    [
      [317, 678],
      [317, 738],
      [1602, 738],
      [1602, 678],
    ],
    P.gloss,
    2.2,
    0.78,
    true,
  );
  caption(g, '同源基座模型', 960, 778, 26, 0.88, 'center', P.lightCyan);
  sourceNote(g, 'Subliminal Learning (Cloud et al., 2025)', 145, 840, 0.35 + 0.65 * study, 'left');
};
