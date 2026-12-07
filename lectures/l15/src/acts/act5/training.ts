import {
  P,
  caption,
  clamp,
  gradBar,
  heroDot,
  mix,
  node,
  number,
  panelGrad,
  person,
  sourceNote,
  subtleCamera,
  tick,
  type Point,
  type Scene,
} from './geometry';

export const zephyr: Scene = (g, b) => {
  subtleCamera(g, b, 1.012);
  const labor = b.fade('vendor', 2.2);
  const labels = b.fade('labels', 2.1);
  const slow = b.fade('slow', 0.9);
  const cost = b.fade('expensive', 1.0);
  const scale = b.fade('scale', 0.9);
  const lever = b.fade('pivot', 1.1);
  const chat = b.fade('chat', 0.95);
  const feedback = b.fade('feedback', 0.95);
  const tulu = b.fade('tulu', 0.9);

  // Upper Track: Human Vendor Preference Collection (slow & expensive).
  caption(g, '人工偏好采集', 165, 135, 29, 0.92, 'left', P.white);
  panelGrad(g, [165, 184, 315, 128], P.blue, P.cyan, P.cyan, 0.88, 'x', 0.2);
  caption(g, '标注供应商', 322, 248, 30, 1, 'center', P.white);

  // Conveyor conduit + 8 luminous gradient label cards filling slowly.
  g.line([480, 248, 1230, 248], P.axis, 2.6, 0.85, true, true);
  for (let i = 0; i < 8; i++) {
    const cx = 528 + i * 82;
    g.rect([cx, 222, 46, 52], P.gloss, 1.5, 0.62, true);
    const fill = clamp(labor * 2.1 + labels * 1.7 - i * 0.38);
    gradBar(g, [cx + 5, 228, 36, 40 * fill], P.blue, P.cyan, 0.88 * fill, 'y', '');
  }

  panelGrad(g, [1255, 178, 495, 140], P.coral, P.orange, P.coral, 0.5 + 0.5 * slow, 'x', 0.22);
  caption(g, '7B 人工偏好标签', 1502, 228, 30, 0.7 + 0.3 * slow, 'center', P.white);
  caption(g, '慢、贵、且 7B 下未超越 AI 反馈', 1502, 280, 22, 0.3 + 0.7 * Math.max(slow, scale), 'center', P.gold);

  // Rising cost meter bar below vendor target.
  caption(g, '采集成本', 1265, 360, 23, cost, 'left', P.coral);
  g.line([1385, 360, 1745, 360], P.axis, 2, cost * 0.75, false, true);
  gradBar(g, [1385, 350, 350 * cost, 20], P.orange, P.coral, 0.92 * cost, 'x', '');

  // Center Pivot Switch (animated lever swinging cleanly from Human to Synthetic track).
  const jx = 345;
  const jy = 432;
  g.bezier([jx, jy], [jx + 75, jy], [jx + 100, jy - 62], [jx + 165, jy - 62], P.axis, {
    st: 2.2,
    a: 0.55,
    dashed: true,
    main: true,
  });
  g.bezier([jx, jy], [jx + 75, jy], [jx + 100, jy + 62], [jx + 165, jy + 62], P.green, {
    st: 2.4,
    a: 0.3 + 0.7 * lever,
    dashed: true,
    main: true,
  });
  const ly = mix(jy - 62, jy + 62, lever);
  g.line([jx, jy, jx + 150, ly], P.gold, 4.5, 0.95, false, true);
  node(g, jx, jy, 8, P.gold, 1);
  heroDot(g, jx + 150, ly, 8.5, P.gold, 0.85, 7);
  caption(g, '数据策略转向', 165, jy, 25, 0.85, 'left', P.gold);

  // Lower Track: Synthetic UltraChat -> UltraFeedback -> Zephyr-7B -> Tülu 3.
  const stations = [
    {x: 165, w: 340, label: 'UltraChat', sub: '合成对话数据', c1: P.blue, c2: P.cyan, border: P.cyan, on: chat},
    {x: 645, w: 390, label: 'UltraFeedback', sub: '模型偏好打分', c1: P.cyan, c2: P.purple, border: P.lightCyan, on: feedback},
    {x: 1185, w: 380, label: 'Zephyr-7B', sub: '对齐模型', c1: P.green, c2: P.cyan, border: P.green, on: feedback},
  ] as const;

  stations.forEach((st) => {
    const a = 0.35 + 0.65 * st.on;
    panelGrad(g, [st.x, 548, st.w, 152], st.c1, st.c2, st.border, a, 'x', 0.22);
    number(g, st.label, st.x + st.w * 0.5, 602, 34, 0.6 + 0.4 * st.on, P.white);
    caption(g, st.sub, st.x + st.w * 0.5, 658, 24, 0.5 + 0.5 * st.on, 'center', P.lightCyan);
  });

  // Luminous flow conduits + focal hero dot #2 traversing the synthetic pipeline.
  g.bezier([505, 624], [555, 624], [595, 624], [645, 624], P.cyan, {st: 3, a: 0.4 + 0.6 * chat, arrow: true, main: true});
  g.bezier([1035, 624], [1095, 624], [1135, 624], [1185, 624], P.green, {st: 3, a: 0.4 + 0.6 * feedback, arrow: true, main: true});
  const pipeX = mix(515, 1175, clamp(chat * 0.48 + feedback * 0.52));
  heroDot(g, pipeX, 624, 7.5, P.green, Math.max(chat, feedback), 7);

  // Continuation arc into Tülu 3 open pipeline.
  g.bezier([1565, 624], [1710, 624], [1710, 774], [1545, 774], P.green, {
    st: 2.6,
    a: tulu,
    t: tulu,
    arrow: true,
    main: true,
  });
  panelGrad(g, [1195, 738, 335, 72], P.green, P.blue, P.green, tulu, 'x', 0.18);
  caption(g, 'Tülu 3 开源模型反馈', 1362, 774, 24, tulu, 'center', P.white);

  sourceNote(g, 'Zephyr-7B (Tunstall et al., 2023)', 165, 842, 0.78, 'left');
};

function ridgeY(x: number): number {
  const u = (x - 165) / 1590;
  return 760 - 335 * u - 34 * Math.sin(u * 8.2) - 18 * Math.sin(u * 21);
}

export const frontier: Scene = (g, b) => {
  subtleCamera(g, b, 1.012);
  const catchup = b.fade('catchup', 0.9);
  const leader = b.fade('leader', 0.9);
  const distill = b.fade('distill', 3.4);
  const fast = b.fade('fast', 0.8);
  const front = b.fade('frontier', 1.0);
  const sci = b.fade('science', 0.9);
  const law = b.fade('law', 0.9);
  const ceil = b.fade('ceiling', 0.9);
  const exp = b.fade('expert', 1.3);

  const boundary = 415;

  // Translucent topographic terrain silhouette beneath the capability plane.
  const land: Point[] = Array.from({length: 96}, (_, i) => {
    const x = 165 + (1590 * i) / 95;
    return [x, ridgeY(x)];
  });
  g.poly([[165, 805], ...land, [1755, 805]], {
    fill: P.blue,
    fill2: P.cyan,
    line: P.lightCyan,
    st: 2.0,
    a: 0.65,
    fillAlpha: 0.1,
    main: true,
  });
  for (let k = 1; k <= 2; k++) {
    g.path(
      land.map(([x, y]): Point => [x, Math.min(805, y + k * 24)]),
      P.blue,
      1.2,
      0.38 - k * 0.08,
      false,
    );
  }

  // Vertical Capability Axis.
  g.line([172, 790, 172, 160], P.white, 2.2, 0.85, true, true);
  caption(g, '模型能力', 194, 174, 25, 0.9, 'left', P.white);

  // Horizontal Teacher Frontier Ceiling (golden boundary + subtle ceiling band).
  g.gradRect([175, boundary - 14, 1580, 14], P.gold, P.orange, {dir: 'x', line: '', st: 0, a: 0.14 * (0.45 + 0.55 * leader), main: false});
  g.line([175, boundary, 1755, boundary], P.gold, 2.8, 0.95, false, true, true);
  caption(g, '现有闭源教师前沿天花板', 210, boundary - 34, 25, 0.55 + 0.45 * leader, 'left', P.gold);

  // Vertical Regime Split Line (Catch-up vs. Push-out).
  const splitX = 1090;
  g.line([splitX, 168, splitX, 795], P.coral, 2.4, 0.25 + 0.75 * front, false, true, true);
  caption(g, '追赶区间', 625, 134, 28, 0.55 + 0.45 * catchup, 'center', P.cyan);
  caption(g, '拓荒区间', 1425, 134, 28, 0.35 + 0.65 * front, 'center', P.green);

  // Left Regime: Fast Synthetic Distillation Trajectory converging asymptotically to ceiling.
  const xAt = (t: number) => 270 + 785 * t;
  const yAt = (t: number) => boundary + 280 * (1 - t) * (1 - t) + 18 * ceil * t * t;
  const course: Point[] = Array.from({length: 48}, (_, i) => {
    const t = (i / 47) * distill;
    return [xAt(t), yAt(t)];
  });
  g.path(course, P.cyan, 4.2, 0.95, true);

  const tipX = xAt(distill);
  const tipY = yAt(distill);
  const slope = Math.atan2(-560 * (1 - distill), 785);
  const ship = (dx: number, dy: number): Point => [
    tipX + dx * Math.cos(slope) - dy * Math.sin(slope),
    tipY + dx * Math.sin(slope) + dy * Math.cos(slope),
  ];
  g.poly([ship(-28, -10), ship(14, 0), ship(-28, 10), ship(-18, 0)], {
    fill: P.cyan,
    fill2: P.lightCyan,
    line: P.white,
    st: 1.8,
    a: 0.95,
    fillAlpha: 0.85,
    main: true,
  });
  g.line([...ship(-22, 0), ...ship(-48 - 14 * fast, 0)], P.gold, 2.8, distill, false, false);
  // Focal hero dot #1 on the distillation craft nose.
  heroDot(g, ...ship(14, 0), 7, P.cyan, distill, 7);

  caption(g, '合成蒸馏与模型反馈', 580, 776, 25, 0.4 + 0.6 * catchup, 'center', P.lightCyan);
  caption(g, '撞上教师上限', 965, boundary + 48, 23, ceil, 'center', P.coral);

  // Right Regime: Human Experts Pushing Above the Frontier Ceiling.
  const riseY = (x: number) => boundary - 14 - (x - 1135) * 0.34;
  const trussPoly: Point[] = [
    [1135, boundary],
    [1135, riseY(1135)],
    [mix(1135, 1695, exp), riseY(mix(1135, 1695, exp))],
    [mix(1135, 1695, exp), boundary],
  ];
  if (exp > 0.02) {
    g.poly(trussPoly, {
      fill: P.green,
      fill2: P.cyan,
      line: P.green,
      st: 2.2,
      a: exp * 0.85,
      fillAlpha: 0.16,
      main: true,
    });
  }
  for (let i = 0; i < 4; i++) {
    const x = 1135 + i * 140;
    const y = riseY(x);
    const nextX = x + 140;
    const nextY = riseY(nextX);
    g.line([x, boundary, x, y], P.green, 2.2, exp, false, true);
    g.line([x, y, mix(x, nextX, exp), mix(y, nextY, exp)], P.green, 4, exp, false, true);
    g.line([x, boundary, mix(x, nextX, exp), mix(boundary, nextY, exp)], P.lightCyan, 1.4, exp * 0.65, false, false);
    if (i > 0) person(g, x + 55, riseY(x + 55) - 34, P.green, exp, 0.92);
  }
  // Focal hero dot #2 climbing the human-expert frontier truss.
  const expTipX = mix(1135, 1695, exp);
  heroDot(g, expTipX, riseY(expTipX), 8, P.green, exp, 7);

  caption(g, '深厚科研判断', 1275, 224, 25, sci, 'center', P.lightCyan);
  caption(g, '法律判断', 1510, 178, 25, law, 'center', P.lightCyan);
  caption(g, '人类专家不可替代', 1425, 776, 25, exp, 'center', P.green);
};

export const selfTraining: Scene = (g, b) => {
  subtleCamera(g, b, 1.012);
  const constit = b.fade('constitution', 0.9);
  const single = b.fade('single', 0.9);
  const princ = b.fade('principles', 0.9);
  const critique = b.fade('critique', 1.3);
  const revise = b.fade('revise', 1.2);
  const instruct = b.fade('instruct', 1.2);
  const hatch = b.fade('hatch', 2.8);
  const loopOn = b.fade('loop', 1.0);
  const safety = b.fade('safety', 0.9);
  const limit = b.fade('limit', 1.1);

  const cx = 685;
  const cy = 468;

  // Outer Dashed Self-Instruct Bootstrap Orbit.
  const outer: Point[] = Array.from({length: 81}, (_, i) => {
    const theta = (Math.PI * 2 * i) / 80;
    return [cx + 515 * Math.cos(theta), cy + 292 * Math.sin(theta)];
  });
  g.path(outer, P.cyan, 1.8, 0.2 + 0.68 * instruct, true, true);
  [0, 1, 2].forEach((i) => {
    const t = (hatch * 0.68 + i * 0.14) * Math.PI * 2;
    const gx = cx + 515 * Math.cos(t);
    const gy = cy + 292 * Math.sin(t);
    gradBar(g, [gx - 10, gy - 13, 20, 26], P.blue, P.cyan, instruct * 0.9, 'y', P.white);
  });
  caption(g, 'Self-Instruct 自我孵化指令', 540, 796, 24, instruct, 'center', P.lightCyan);

  // Inner Constitutional AI Revision Engine (3 smooth Bezier orbital arcs).
  // Draft (left) -> Safety Principles (top-right) -> Revised Answer (bottom-right) -> Draft.
  g.bezier([365, 422], [440, 275], [645, 255], [775, 292], P.cyan, {
    st: 3.0,
    a: 0.35 + 0.65 * single,
    t: clamp(0.2 + 0.8 * single),
    arrow: true,
    main: true,
  });
  g.bezier([930, 355], [1035, 425], [1035, 515], [930, 585], P.purple, {
    st: 3.0,
    a: 0.3 + 0.7 * critique,
    t: clamp(0.18 + 0.82 * critique),
    arrow: true,
    main: true,
  });
  g.bezier([775, 648], [645, 685], [440, 665], [365, 518], P.green, {
    st: 3.0,
    a: 0.3 + 0.7 * revise,
    t: clamp(0.18 + 0.82 * revise),
    arrow: true,
    main: true,
  });

  // 1 focal hero dot orbiting continuously through the self-critique cycle.
  const orbAngle = -Math.PI + (single * 0.33 + critique * 0.33 + revise * 0.34 + loopOn * 0.5) * Math.PI * 2;
  heroDot(g, cx + 335 * Math.cos(orbAngle), cy + 168 * Math.sin(orbAngle), 7.5, P.gold, 0.35 + 0.65 * single, 7);

  // Central Hub: Single Model.
  panelGrad(g, [535, 404, 275, 128], P.blue, P.cyan, P.cyan, 0.88, 'x', 0.24);
  caption(g, '同一个模型', 672, 468, 32, 1, 'center', P.white);

  // Three Orbital Station Panels.
  panelGrad(g, [215, 422, 210, 96], P.blue, P.cyan, P.lightCyan, 0.55 + 0.45 * single, 'x', 0.2);
  caption(g, '初稿', 320, 470, 30, 1, 'center', P.white);

  panelGrad(g, [790, 260, 290, 96], P.purple, P.magenta, P.purple, 0.45 + 0.55 * princ, 'x', 0.22);
  caption(g, '明文安全原则', 935, 308, 28, 0.55 + 0.45 * princ, 'center', P.white);

  panelGrad(g, [790, 584, 290, 96], P.green, P.cyan, P.green, 0.45 + 0.55 * revise, 'x', 0.22);
  caption(g, '改写安全答复', 935, 632, 28, 0.55 + 0.45 * revise, 'center', P.white);

  // Right Stage: Epistemic Knowledge Boundary Wall.
  const wallX = 1270;
  g.gradRect([wallX, 175, 485, 615], P.coral, P.orange, {dir: 'x', line: '', st: 0, a: 0.1 * (0.3 + 0.7 * limit), main: false});
  g.line([wallX, 175, wallX, 790], P.coral, 3.6, 0.45 + 0.55 * limit, false, true);
  for (let i = 0; i < 18; i++) {
    const hy = 186 + i * 33;
    g.line([wallX + 3, hy + 18, wallX + 20, hy], P.coral, 2, 0.35 + 0.55 * limit, false, false);
  }

  panelGrad(g, [1325, 240, 410, 175], P.green, P.blue, P.green, 0.45 + 0.55 * safety, 'x', 0.18);
  caption(g, '已有知识边界内', 1358, 294, 26, 0.85, 'left', P.lightCyan);
  caption(g, '收紧风格与安全', 1358, 358, 28, 0.5 + 0.5 * safety, 'left', P.white);
  tick(g, 1682, 358, P.green, safety, 1.25);

  panelGrad(g, [1325, 505, 410, 175], P.coral, P.magenta, P.coral, 0.35 + 0.65 * limit, 'x', 0.2);
  caption(g, '边界之外', 1358, 558, 26, 0.5 + 0.5 * limit, 'left', P.coral);
  caption(g, '未知专业事实', 1358, 622, 28, limit, 'left', P.white);
  g.line([1358, 656, 1690, 656], P.coral, 2.4, limit, false, true);

  sourceNote(g, 'Constitutional AI (Bai et al., 2022)', 165, 842, 0.4 + 0.6 * constit, 'left');
};
