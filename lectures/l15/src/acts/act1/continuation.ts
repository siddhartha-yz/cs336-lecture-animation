import {drawAxes3D, drawCurve3D, drawGrid3D, drawSurface3D, makeCam3D, type Vec3} from '../../cinema3d';
import {
  Clock,
  Stage,
  P,
  clamp,
  crossfade,
  label,
  mathLabel,
  mix,
  mono,
  source,
  tile,
  travel,
  type Point,
} from './drawing';

// Bubeck et al. (2023) GPT-4 programmatic multi-axis + linked pie benchmark data.
const ABSCISSAS = [1, 3, 5, 6, 8] as const;
const TRACES = [
  {name: 'bob', y: [2, 3, 5, 18, 1], ceiling: 18, color: P.cyan, fill2: P.lightCyan},
  {name: 'alice', y: [3, 5, 6, 8, 1], ceiling: 18, color: P.green, fill2: P.cyan},
  {name: 'bilbo', y: [5, 1, 2, 3, 4], ceiling: 5, color: P.purple, fill2: P.pink},
  {name: 'allie', y: [9, 7, 2, 3, 1], ceiling: 9, color: P.coral, fill2: P.orange},
] as const;

const xPixel = (x: number) => 706 + (x - 1) * 64;

function sampleSeries(values: readonly number[], x: number): number {
  const k = ABSCISSAS.findIndex((v, i) => i > 0 && x <= v);
  const idx = k === -1 ? ABSCISSAS.length - 1 : k;
  const u = (x - ABSCISSAS[idx - 1]) / (ABSCISSAS[idx] - ABSCISSAS[idx - 1]);
  return mix(values[idx - 1], values[idx], clamp(u));
}

function drawManifoldStage(g: Stage, b: Clock, alpha: number) {
  if (alpha <= 0.005) return;
  const sweep = travel(b, 'welcome', 'plot');
  const cam = makeCam3D({
    yaw: -0.68 + 0.16 * sweep,
    pitch: 0.44,
    dist: 5.7,
    cx: 1210,
    cy: 430,
    scale: 880,
    target: [0, 0, 0.35],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.5, 1.5],
    yRange: [-1.2, 1.2],
    z: 0,
    stepX: 0.5,
    stepY: 0.4,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.25 * alpha,
    borderAlpha: 0.58 * alpha,
    st: 1.1,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.5, 1.5],
    yRange: [-1.2, 1.2],
    zRange: [0, 1.55],
    origin: [-1.5, -1.2, 0],
    ticks: 4,
    color: P.gloss,
    a: 0.65 * alpha,
    st: 1.8,
    main: true,
  });

  // Broad pretraining capability manifold: rich terrain of latent fluency.
  const surfaceFn = (u: number, v: number) =>
    0.22 +
    0.58 * Math.exp(-0.55 * ((u + 0.45) ** 2 + (v + 0.15) ** 2)) +
    0.42 * Math.exp(-0.9 * ((u - 0.65) ** 2 + (v - 0.35) ** 2)) +
    0.18 * Math.cos(u * 1.4) * Math.sin(v * 1.6);

  drawSurface3D(g, cam, surfaceFn, [-1.45, 1.45], [-1.15, 1.15], {
    nu: 18,
    nv: 14,
    color: P.blue,
    color2: P.cyan,
    wireColor: P.lightCyan,
    wireSt: 0.55,
    a: 0.44 * alpha,
    shadeStrength: 0.46,
    main: false,
  });

  // Trajectory climbing across Pretraining -> Mid-training -> Post-training.
  const prog = clamp(0.15 + 0.85 * travel(b, 'data', 'base'));
  const steps = 36;
  const traj: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * prog;
    const u = mix(-1.25, 1.15, t);
    const v = mix(-0.85, 0.72, t) + 0.24 * Math.sin(t * Math.PI);
    const z = surfaceFn(u, v) + 0.06 + 0.58 * t * t;
    traj.push([u, v, z]);
  }
  drawCurve3D(g, cam, traj, P.gold, {st: 3.4, a: 0.92 * alpha, main: true});

  const tip = traj[traj.length - 1];
  const tipProj = cam.project(tip);
  if (tipProj.visible) {
    g.dot(tipProj.x, tipProj.y, 7.5, P.gold, alpha, false, 7);
  }

  // Axis & milestone labels projected neatly in screen space.
  const pCap = cam.project([1.58, -1.2, 0]);
  const pCtrl = cam.project([-1.5, -1.2, 1.72]);
  if (pCap.visible) label(g, 'Pretraining Scale', pCap.x - 20, pCap.y + 34, 22, alpha * 0.85, 'right', P.lightCyan);
  if (pCtrl.visible) label(g, 'Control', pCtrl.x + 14, pCtrl.y - 6, 22, alpha * 0.92, 'left', P.gold);

  // Three crisp milestones along the arc.
  const stages = [
    ['leave', -0.95, -0.58, 'Pretraining', P.cyan],
    ['mid', 0.05, 0.12, 'Mid-training', P.lightCyan],
    ['post', 1.05, 0.66, 'Post-training', P.gold],
  ] as const;
  for (const [cue, u, v, name, col] of stages) {
    const sA = b.fade(cue, 0.45) * alpha;
    const z = surfaceFn(u, v) + (cue === 'post' ? 0.62 : cue === 'mid' ? 0.24 : 0.08);
    const pr = cam.project([u, v, z]);
    if (pr.visible && sA > 0.01) {
      g.dot(pr.x, pr.y, 5.5, col, sA);
      label(g, name, pr.x, pr.y - 26, 23, sA, 'center', col);
    }
  }
}

function drawLinkedPlotStage(g: Stage, b: Clock, alpha: number) {
  if (alpha <= 0.005) return;
  const pen = mix(1, 8, travel(b, 'plot', 'linked'));
  const cursor = mix(1, 8, travel(b, 'linked', 'today'));
  const linked = b.fade('linked', 0.45) * alpha;
  const baseY = 548;
  const height = 286;
  const px = xPixel(cursor);

  // Subtle programmatic spec header above the chart.
  mono(g, '4 curves | dual right scales | linked pie(x)', 706, 168, 22, alpha * 0.88, 'left', P.gold);

  // Horizontal axis and subtle guide hairlines.
  g.line([706, baseY, 1154, baseY], P.white, 1.8, alpha, false, true);
  for (let k = 1; k <= 3; k++) {
    const gy = baseY - (height * k) / 3;
    g.line([706, gy, 1154, gy], P.axis, 1, alpha * 0.28);
  }

  // Shared left y-axis (bob/alice: 0..18) and two independent right scales (bilbo: 0..5, allie: 0..9).
  const axes = [
    [668, 18, P.lightCyan, 'bob / alice'],
    [1188, 5, P.purple, 'bilbo'],
    [1268, 9, P.coral, 'allie'],
  ] as const;
  for (const [ax, maxVal, col] of axes) {
    g.line([ax, baseY, ax, baseY - height], col, 2.2, alpha, false, true);
    mathLabel(g, String(maxVal), ax, baseY - height - 24, 21, alpha, 'center', col);
    mathLabel(g, '0', ax, baseY + 26, 20, alpha * 0.8, 'center', col);
  }

  // Abscissa ticks.
  for (const x of ABSCISSAS) {
    const tx = xPixel(x);
    g.line([tx, baseY, tx, baseY + 8], P.white, 1.8, alpha);
    mathLabel(g, String(x), tx, baseY + 30, 21, alpha, 'center', P.gloss);
  }

  // Sweeping gold cursor line at x.
  g.line([px, baseY - height, px, baseY], P.gold, 1.8, linked * 0.85, false, false, true);
  mathLabel(g, `x = ${cursor.toFixed(1)}`, px, baseY - height - 24, 22, linked, 'center', P.gold);

  const values = TRACES.map(t => sampleSeries(t.y, cursor));
  const total = values.reduce((acc, v) => acc + v, 0);

  // Draw curves, vertices, legend, and synchronized filled pie sectors.
  const pieCx = 1568;
  const pieCy = 408;
  const pieR = 116;
  let angle = -Math.PI / 2;
  const dividers: number[] = [];

  TRACES.forEach(({name, y, ceiling, color, fill2}, i) => {
    const ord = (v: number) => baseY - (height * v) / ceiling;
    const pts: Point[] = [];
    for (let k = 0; k < ABSCISSAS.length; k++) {
      if (ABSCISSAS[k] < pen) pts.push([xPixel(ABSCISSAS[k]), ord(y[k])]);
    }
    pts.push([xPixel(pen), ord(sampleSeries(y, pen))]);
    g.path(pts, color, 3.4, alpha, true);

    ABSCISSAS.forEach((x, k) => {
      const dotA = alpha * clamp((pen - x) * 4);
      g.dot(xPixel(x), ord(y[k]), 4.4, color, dotA);
    });

    // Cursor intersection dot (restrained glow only on the top curve's hero tracker).
    g.dot(px, ord(values[i]), 6.2, color, linked, false, i === 0 ? 7 : 0);

    // Crisp horizontal legend below the plot.
    const lx = 710 + i * 136;
    g.gradRect([lx, 616, 26, 8], color, fill2, {dir: 'x', line: color, st: 0, a: alpha, main: false});
    mathLabel(g, name, lx + 34, 620, 22, alpha * b.fade('curves', 0.4), 'left', P.white);

    // Synchronized filled pie wedge using g.poly.
    if (linked > 0.01) {
      const sweep = (values[i] / total) * 2 * Math.PI;
      const segs = Math.max(8, Math.round((sweep / (2 * Math.PI)) * 48));
      const polyPts: Point[] = [[pieCx, pieCy]];
      for (let j = 0; j <= segs; j++) {
        const th = angle + (sweep * j) / segs;
        polyPts.push([pieCx + pieR * Math.cos(th), pieCy + pieR * Math.sin(th)]);
      }
      g.poly(polyPts, {
        fill: color,
        fill2,
        line: P.bg,
        st: 1.5,
        a: linked,
        fillAlpha: 0.88,
        main: false,
      });

      // Live percentage callout around the pie perimeter.
      const midTh = angle + sweep * 0.5;
      const sharePct = Math.round((values[i] / total) * 100);
      if (sharePct >= 9) {
        const rx = pieCx + (pieR + 34) * Math.cos(midTh);
        const ry = pieCy + (pieR + 34) * Math.sin(midTh);
        mathLabel(g, `${sharePct}%`, rx, ry, 20, linked * 0.92, 'center', color);
      }
      dividers.push(angle);
      angle += sweep;
    }
  });

  if (linked > 0.01) {
    // Crisp white perimeter ring & radial dividers for the pie.
    const ring: Point[] = Array.from({length: 65}, (_, j) => {
      const th = (j / 64) * 2 * Math.PI;
      return [pieCx + pieR * Math.cos(th), pieCy + pieR * Math.sin(th)];
    });
    g.path(ring, P.white, 1.5, linked * 0.65, true);
    for (const th of dividers) {
      g.line([pieCx, pieCy, pieCx + pieR * Math.cos(th), pieCy + pieR * Math.sin(th)], P.bg, 2, linked);
    }
    // Smooth bezier link from right edge of plot to pie.
    g.bezier([1294, 408], [1355, 408], [1375, 408], [1425, 408], P.gold, {
      st: 2.2,
      a: linked * 0.85,
      arrow: true,
    });
    label(g, 'Live Share at x', pieCx, 578, 24, linked, 'center', P.gold);
  }
}

export function continuation(g: Stage, b: Clock) {
  const base = b.fade('base', 0.45);
  const copy = b.fade('copy', 0.45);
  const few = b.fade('few', 0.45);
  const control = b.fade('control', 0.45);
  const impossible = b.fade('impossible', 0.45);
  const today = b.fade('today', 0.45);
  const chat = b.fade('chat', 0.45);
  const next = b.fade('next', 0.45);
  const [manifoldA, chartA] = crossfade(b, 'plot', 0.6);

  // Left Column (x = 130..560): GPT-3 Base autoregressive continuation stream (NO glass, NO fake ruleLines).
  label(g, 'GPT-3 Base', 150, 175, 40, 1, 'left', P.white, 700);
  label(g, '基座续写 Next-Token', 150, 224, 24, mix(0.65, 1, base), 'left', P.lightCyan);
  g.line([150, 256, 540, 256], P.cyan, 1.6, 0.72, false, true);

  // Real autoregressive probability equation via g.tex.
  g.tex(`p_{\\theta}(\\textcolor{${P.cyan}}{x_{t}} \\mid \\textcolor{${P.gloss}}{x_{<t}})`, 150, 315, 31, 'formula', {
    align: 'left',
    a: mix(0.6, 1, base),
    write: b.fade('lecture', 0.65),
  });

  // Concrete token chips (replaces legacy placeholder horizontal lines).
  const tokens = ['"The', 'report', 'shows', 'a'];
  tokens.forEach((tok, i) => {
    const tx = 150 + i * 94;
    const tokA = mix(0.35, 1, base);
    tile(g, [tx, 376, 84, 46], P.blue, P.cyan, {a: tokA * 0.88, main: true});
    mono(g, tok, tx + 42, 399, 21, tokA, 'center', P.white);
  });

  // Branching fluent continuations (copywriting / few-shot) via smooth beziers.
  const ext = travel(b, 'copy', 'few');
  g.bezier([526, 399], [556, 399], [520, 488], [186, 488], P.gold, {
    st: 2.2,
    a: copy * 0.7,
    t: clamp(0.25 + 0.75 * ext),
  });
  tile(g, [150, 468, 176, 44], P.blue, P.lightCyan, {a: copy * 0.85, main: false});
  label(g, 'Copywriting', 238, 490, 22, copy, 'center', P.white);

  tile(g, [352, 468, 176, 44], P.blue, P.cyan, {a: few * 0.85, main: false});
  label(g, 'Few-shot', 440, 490, 22, few, 'center', P.white);

  // Fine-grained programmatic control failure indicator.
  if (control > 0.01) {
    g.line([150, 566, 528, 566], P.axis, 1.2, control * 0.65);
    label(g, 'Programmatic control', 150, 606, 24, control, 'left', P.gloss);
    g.bezier([152, 668], [260, 626], [355, 698], [468, 636], P.coral, {
      st: 2.6,
      a: impossible * 0.85,
      dashed: true,
    });
    label(g, 'Unreliable / Impossible', 150, 706, 23, impossible, 'left', P.coral);
  }

  // Right Hero Stage: cross-fade from 3D Capability Manifold into GPT-4 Synchronized Plot.
  drawManifoldStage(g, b, manifoldA);
  drawLinkedPlotStage(g, b, chartA);

  // Bottom Progression Rail (x = 150..1760, y = 786, main=true).
  const railY = 786;
  g.line([150, railY, 1760, railY], P.axis, 2, 0.72, false, true);
  const progressX = mix(150, 1460, clamp(0.18 * travel(b, 'base', 'plot') + 0.82 * travel(b, 'today', 'chat')));
  g.line([150, railY, progressX, railY], P.gold, 3.2, mix(0.45, 1, today), false, true);

  const stops = [
    [150, 'GPT-3 Base', P.cyan, 1],
    [760, 'Mid + Post-Training', P.gold, mix(0.45, 1, today)],
    [1460, 'ChatGPT', P.green, mix(0.42, 1, chat)],
    [1760, 'o1 (L16)', P.purple, mix(0.28, 1, next)],
  ] as const;
  for (const [sx, title, col, sa] of stops) {
    g.dot(sx, railY, 7, col, sa);
    label(g, title, sx, railY + 34, 22, sa, sx === 150 ? 'left' : sx === 1760 ? 'right' : 'center', col);
  }

  source(g, 'Bubeck et al., 2023', chartA);
}
