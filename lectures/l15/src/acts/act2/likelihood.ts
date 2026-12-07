import {
  drawAxes3D,
  drawCurve3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {clamp, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {bracket, hairline, label, type Painter} from './drawing';

// Scene 12: likelihood_penalizes_alternatives — 3D Probability Simplex Surface + Conserved Mass Bar + SFT NLL Objective
export const likelihood: Painter = (g, b) => {
  const intro = b.intro(0.5);
  const obj = b.fade('objective', 0.95);
  const sum = b.fade('sum', 0.95);
  const push = b.fade('push', 1.6);
  const refIn = b.fade('reference', 1.5);
  const other = b.fade('other', 0.9);
  const abstain = b.fade('abstain', 0.9);
  const example = b.fade('example', 0.9);
  const diverge = b.fade('diverge', 1.1);

  // TOP OPEN-CANVAS COLOR-CODED LATEX EQUATIONS (zero glass cards, write starts at 0 with NO floor!)
  g.tex(`\\mathcal{L}_{\\text{SFT}} = -\\log \\textcolor{${P.green}}{p_\\theta}(\\textcolor{${P.green}}{\\text{target}} \\mid \\text{context})`, 535, 114, 38, 'formula', {color: P.white, a: obj, write: obj});
  g.tex(`\\sum_{y} \\textcolor{${P.cyan}}{p_\\theta}(y \\mid x) = 1`, 1410, 114, 38, 'formula', {color: P.white, a: sum, write: sum});
  hairline(g, 128, 174, 1792, 174, P.axis, 0.42 * intro, 1.2);

  // Shared probability trajectory on the 2-simplex: p_ref + p_abstain + p_other = 1
  const move = 0.55 * push + 0.45 * refIn;
  const pRef = mix(0.32, 0.82, move);
  const pAbstain = (1 - pRef) * 0.58;
  const pOther = 1 - pRef - pAbstain;

  // LEFT HERO STAGE: 3D Probability Simplex Manifold (p_ref + p_abstain + p_other = 1)
  const drift = Math.sin((b.frame / 60) * 0.22) * 0.12;
  const cam = makeCam3D({
    yaw: -0.74 + drift + 0.12 * move,
    pitch: 0.38,
    dist: 3.75,
    cx: 485,
    cy: 530,
    scale: 1240,
    target: [0.34, 0.34, 0.28],
  });

  // 3D Coordinate Axes in [0, 1.15]^3
  drawAxes3D(g, cam, {
    xRange: [0, 1.15],
    yRange: [0, 1.15],
    zRange: [0, 1.15],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.white,
    a: 0.85 * intro,
    st: 2.0,
    main: true,
  });

  // Parameterized 2-simplex triangle: (u, v) in [0,1]^2 -> (u, (1-u)*v, (1-u)*(1-v))
  const simplexFn = (u: number, v: number): Vec3 => [u, (1 - u) * v, (1 - u) * (1 - v)];
  drawSurface3D(g, cam, simplexFn, [0.02, 0.98], [0.02, 0.98], {
    nu: 16,
    nv: 16,
    color: P.blue,
    color2: P.purple,
    wireColor: P.lightCyan,
    wireSt: 0.65,
    a: 0.48 * Math.max(0.45 * intro, sum),
    shadeStrength: 0.42,
    yMaxScreen: 865,
    main: false,
  });

  // Crisp luminous simplex triangle boundary edges
  const simplexEdge: Vec3[] = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [1, 0, 0],
  ];
  drawCurve3D(g, cam, simplexEdge, P.lightCyan, {st: 2.2, a: 0.82 * intro, main: true});

  // 3D Simplex Vertex Labels
  const vRef = cam.project([1.14, -0.04, 0]);
  const vAbs = cam.project([-0.04, 1.14, 0]);
  const vOth = cam.project([0, 0, 1.18]);
  if (vRef.visible) label(g, 'Reference', vRef.x + 8, vRef.y + 10, 23, intro, 'left', P.green, 'math', 700);
  if (vAbs.visible) label(g, 'Abstain', vAbs.x - 10, vAbs.y + 10, 23, intro, 'right', P.gold, 'math', 700);
  if (vOth.visible) label(g, 'Other', vOth.x, vOth.y - 16, 23, intro, 'center', P.cyan, 'math', 700);

  // 3D Gradient Trajectory gliding across the simplex toward Reference vertex (1, 0, 0)
  const steps = 32;
  const traj3: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const s = (i / steps) * clamp(move);
    const pr = mix(0.32, 0.82, s);
    const pa = (1 - pr) * 0.58;
    const po = 1 - pr - pa;
    traj3.push([pr, pa, po]);
  }
  if (move > 0.02) {
    drawCurve3D(g, cam, traj3, P.green, {st: 3.8, a: 0.96 * move, main: true});
  }

  // Hero Glowing Bead on the 3D Probability Simplex
  const cur3: Vec3 = [pRef, pAbstain, pOther];
  const cur2 = cam.project(cur3);
  if (cur2.visible) {
    // Drop-lines to axis projections for crisp 3D depth reading
    const projXY = cam.project([pRef, pAbstain, 0]);
    if (projXY.visible) {
      g.line([cur2.x, cur2.y, projXY.x, projXY.y], P.green, 1.5, 0.55 * intro, false, false, true);
    }
    g.dot(cur2.x, cur2.y, 9.5, P.green, intro, true, 8);
  }
  label(g, 'Probability Simplex  概率单纯形', 485, 816, 25, Math.max(0.5 * intro, sum), 'center', P.gloss);

  // Open vertical divider
  hairline(g, 945, 206, 945, 790, P.axis, 0.42 * intro, 1.2, false, true);

  // RIGHT STAGE: Synchronized Conserved Probability Mass Bar (x = 1005..1795)
  const bx = 1005;
  const bw = 790;
  const by = 322;
  const bh = 84;

  label(g, 'Conserved Probability Mass', bx, 250, 30, intro, 'left', P.white, 'math', 700);
  label(g, 'Sum = 1.00', bx + bw, 250, 26, sum, 'right', P.cyan, 'mono', 700);

  const wAbs = bw * pAbstain;
  const wOth = bw * pOther;
  const wRef = bw * pRef;

  const segs = [
    {
      x: bx,
      w: wAbs,
      pct: Math.round(pAbstain * 100),
      name: 'Abstain',
      sub: '诚实拒答',
      c1: P.gold,
      c2: P.orange,
      col: P.gold,
      a: Math.max(0.45 * intro, abstain),
      cx: bx + 118,
    },
    {
      x: bx + wAbs,
      w: wOth,
      pct: Math.round(pOther * 100),
      name: 'Other',
      sub: '其余续词',
      c1: P.blue,
      c2: P.cyan,
      col: P.lightCyan,
      a: Math.max(0.45 * intro, other),
      cx: bx + 395,
    },
    {
      x: bx + wAbs + wOth,
      w: wRef,
      pct: Math.round(pRef * 100),
      name: 'Reference',
      sub: '参考答案',
      c1: P.green,
      c2: P.lightCyan,
      col: P.green,
      a: Math.max(0.45 * intro, obj),
      cx: bx + 672,
    },
  ];

  segs.forEach((s) => {
    g.gradRect([s.x, by, Math.max(2, s.w), bh], s.c1, s.c2, {
      dir: 'x',
      line: P.white,
      st: 1.4,
      a: 0.92 * intro,
      main: true,
    });
    const mid = s.x + s.w * 0.5;
    // Live percentage readout above segment (avoiding collision when left bars compress)
    label(g, `${s.pct}%`, mid, by - 24, 24, intro, 'center', s.col, 'mono', 700);

    // Clean leader line from bar bottom to non-overlapping label slot below
    g.path(
      [
        [mid, by + bh + 18],
        [mid, by + bh + 44],
        [s.cx, by + bh + 86],
      ],
      s.col,
      2.0,
      s.a,
    );
    label(g, s.name, s.cx, by + bh + 118, 28, s.a, 'center', s.col, 'math', 700);
    label(g, s.sub, s.cx, by + bh + 154, 22, s.a, 'center', P.gloss);
  });

  // Total conservation bracket directly beneath the bar
  bracket(g, bx, bx + bw, by + bh + 4, 12, P.white, 0.78 * sum);

  // BOTTOM RIGHT: Generalization Fork Verdict (cue: example / diverge)
  hairline(g, bx, 622, bx + bw, 622, P.axis, 0.45 * Math.max(0.4, example), 1.2);
  label(g, 'Math on 1 true example is sound — misgeneralization splits:', bx + bw / 2, 668, 24, example, 'center', P.gloss);

  // Diverging arrows from center point (1400, 704) into Citation format vs Factual memory
  const forkX = bx + bw / 2;
  g.bezier([forkX, 700], [forkX - 70, 720], [forkX - 140, 745], [forkX - 205, 766], P.orange, {
    st: 3.0,
    a: diverge,
    t: diverge,
    arrow: true,
    main: true,
  });
  g.bezier([forkX, 700], [forkX + 70, 720], [forkX + 140, 745], [forkX + 205, 766], P.cyan, {
    st: 3.0,
    a: diverge,
    t: diverge,
    arrow: true,
    main: true,
  });

  label(g, 'Citation format', forkX - 210, 798, 27, diverge, 'center', P.orange, 'math', 700);
  label(g, '模板过度泛化', forkX - 210, 832, 22, diverge, 'center', P.gloss);

  label(g, 'Factual memory', forkX + 210, 798, 27, diverge, 'center', P.cyan, 'math', 700);
  label(g, '事实停留在局部', forkX + 210, 832, 22, diverge, 'center', P.gloss);
};
