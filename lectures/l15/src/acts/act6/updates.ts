import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  caption,
  curve,
  ellipse,
  evalBezier,
  line,
  type Painter,
  type Point,
} from './geometry';

export const rollouts: Painter = (g, b) => {
  const gen = b.fade('generate', 2.2);
  const batch = b.fade('batch', 0.9);
  const reuse = b.fade('reuse', 1.2);
  const cached = b.fade('cached', 2.0);
  const steps = b.fade('steps', 1.45);

  const x0 = 168;
  const sampleW = 532;
  const stepW = 68;
  const stepGap = 18;

  // Two comparative timeline lanes: top = On-Policy REINFORCE, bottom = Off-Policy Reuse
  for (const [i, ty] of [276, 568].entries()) {
    const laneA = i ? 0.24 + 0.76 * reuse : 1;
    caption(
      g,
      i ? '离策略采样复用' : '同策略 REINFORCE',
      x0,
      ty - 84,
      30,
      laneA,
      i ? P.cyan : P.white,
      'left',
      700,
    );

    // Memory-bandwidth-bound autoregressive rollout bar (luminous coral -> orange gradRect)
    g.gradRect([x0, ty - 40, sampleW, 80], P.coral, P.orange, {
      dir: 'x',
      line: P.white,
      st: 1.5,
      a: laneA * 0.92,
      main: true,
    });

    // Sequential decoding token pulses sweeping across the rollout bar
    const sweep = i ? cached : gen;
    for (let j = 0; j < 24; j++) {
      const at = x0 + 18 + j * 21.5;
      const on = ease((sweep * 26 - j) / 2.2);
      const h = (18 + 16 * Math.sin(j * 0.82) ** 2) * on;
      line(g, at, ty + 24, at, ty + 24 - h, P.white, 2.2, laneA * (0.28 + 0.72 * on), false, false);
    }

    // Compute-dense gradient update step blocks (luminous green -> cyan gradRect)
    const count = i ? 4 : 1;
    for (let j = 0; j < count; j++) {
      const on = i ? ease(steps * 4.6 - j * 0.8) : batch;
      const bx = x0 + sampleW + 24 + j * (stepW + stepGap);
      g.gradRect([bx, ty - 40, stepW, 80], P.green, P.cyan, {
        dir: 'y',
        line: P.white,
        st: 1.5,
        a: laneA * (0.18 + 0.82 * on),
        main: true,
      });
    }

    // Lane baseline axis
    line(g, x0, ty + 62, 1140, ty + 62, P.axis, 2, laneA, true, true);
  }

  // Hero moving dot gliding smoothly across the 4 reused gradient update blocks
  const dotX = mix(x0 + sampleW + 58, x0 + sampleW + 58 + 3 * (stepW + stepGap), steps);
  g.dot(dotX, 568, 9, P.gold, reuse * steps, true, 7);

  // Subtle flow ribbon connecting rollout batch to the 4 amortized updates
  g.poly(
    [
      [x0 + sampleW, 540],
      [x0 + sampleW + 24, 528],
      [x0 + sampleW + 24, 608],
      [x0 + sampleW, 596],
    ],
    {fill: P.orange, fill2: P.green, fillAlpha: 0.25 * reuse, a: 1, main: false},
  );

  // Bottom bar role annotations
  caption(g, '自回归采样（显存带宽受限）', x0 + sampleW * 0.5, 706, 24, 0.9, P.coral);
  line(g, x0, 742, x0 + sampleW, 742, P.coral, 3, 0.9, false, true);
  caption(g, '计算密集更新', x0 + sampleW + 196, 706, 24, 0.9, P.green);
  line(g, x0 + sampleW + 24, 742, x0 + sampleW + 368, 742, P.green, 3, 0.9, false, true);
  g.tex(
    `1\\;\\text{rollout} \\;\\longrightarrow\\; \\textcolor{${P.green}}{4\\;\\text{updates}}`,
    655,
    808,
    34,
    'formula',
    {color: P.white, a: steps, write: steps},
  );

  // Right GPU Compute Utilization Dial
  const gx = 1492;
  const gy = 486;
  const r = 186;
  const polar = (t: number, rad: number): Point => {
    const ang = Math.PI * (1.12 + 0.76 * t);
    return [gx + rad * Math.cos(ang), gy + rad * Math.sin(ang)];
  };

  // Segmented color arc (coral -> orange -> gold -> green)
  curve(g, t => polar(0.32 * t, r), P.coral, 7, 0.9, 1, 24, true);
  curve(g, t => polar(0.32 + 0.26 * t, r), P.orange, 7, 0.9, 1, 20, true);
  curve(g, t => polar(0.58 + 0.42 * t, r), P.green, 7, 0.9, 1, 30, true);

  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const [ax, ay] = polar(t, r - 20);
    const [bx, by] = polar(t, r - 6);
    line(g, ax, ay, bx, by, i < 4 ? P.coral : i < 7 ? P.orange : P.green, 2.5, 0.85, false, false);
  }

  const util = mix(0.14, 0.84, steps);
  const [nx, ny] = polar(util, r - 30);
  line(g, gx, gy, nx, ny, P.gold, 5, 1, false, true);
  g.dot(gx, gy, 11, P.gold, 1, true, 7);
  g.text(`${Math.round(util * 100)}%`, gx, gy + 72, 46, 'number', {color: P.gold});
  caption(g, 'GPU 算力利用率', gx, gy + 128, 28, 0.92, P.white);
};

export const snapshots: Painter = (g, b) => {
  const ratio = b.fade('ratio', 1.0);
  const current = b.fade('current', 1.8);
  const quotient = b.fade('quotient', 1.6);
  const separate = b.fade('separate', 1.6);
  const moving = b.fade('moving', 0.9);
  const refresh = b.fade('refresh', 1.1);
  const frozen = b.fade('frozen', 0.9);
  const kl = b.fade('kl', 1.0);

  const oldX = 785 + 165 * refresh + 165 * kl;
  const liveX = 950 + 165 * current + 175 * quotient + 165 * separate;
  const refA = 0.54 + 0.46 * frozen;

  // Left: Permanently Frozen Reference Vault (clean hairline architectural frame + sculpted lock, zero glass)
  g.rect([165, 224, 340, 368], P.blue, 2.2, refA, true);
  g.gradRect([165, 224, 340, 10], P.blue, P.cyan, {
    dir: 'x',
    line: P.lightCyan,
    st: 1,
    a: refA,
    main: true,
  });

  // Padlock emblem
  curve(
    g,
    t => [335 + 38 * Math.cos(Math.PI * (1 + t)), 342 + 48 * Math.sin(Math.PI * (1 + t))],
    P.lightCyan,
    5,
    refA,
    1,
    32,
    false,
  );
  g.gradRect([281, 344, 108, 72], P.blue, P.cyan, {
    dir: 'y',
    line: P.white,
    st: 1.5,
    a: refA * 0.92,
    main: true,
  });
  g.dot(335, 378, 8, P.bg, refA, false);
  g.tex(`\\textcolor{${P.blue}}{\\pi_{\\text{ref}}} = \\pi_{\\text{SFT}}`, 335, 488, 36, 'formula', {
    color: P.white,
    a: refA,
  });
  caption(g, '冻结 SFT 参考', 335, 550, 25, refA, P.lightCyan);

  line(g, 335, 594, 335, 672, P.blue, 2.2, refA, false, true);
  g.tex(
    `\\operatorname{KL}\\!\\left(\\textcolor{${P.green}}{\\pi_\\theta} \\parallel \\textcolor{${P.blue}}{\\pi_{\\text{ref}}}\\right)`,
    335,
    724,
    32,
    'formula',
    {color: P.white, a: refA},
  );

  // Dashed divider enforcing conceptual separation between pi_ref and pi_old
  line(g, 578, 175, 578, 770, P.axis, 1.5, 0.45 + 0.55 * separate, false, false, true);

  // Top-right hero single complete importance sampling ratio formula
  g.tex(`\\textcolor{${P.gold}}{\\rho_t} = \\frac{\\textcolor{${P.green}}{\\pi_\\theta(a_t \\mid s_t)}}{\\textcolor{${P.cyan}}{\\pi_{\\text{old}}(a_t \\mid s_t)}}`, 1200, 208, 50, 'formula', {
    color: P.white,
    a: ratio,
    write: ratio,
  });

  // Right: live policy optimization axis with moving sampling snapshot pi_old
  const axisY = 540;
  line(g, 650, axisY, 1745, axisY, P.white, 2.4, 0.95, true, true);
  for (let i = 0; i < 18; i++) {
    const tx = 678 + i * 59;
    line(g, tx, axisY - 6, tx, axisY + 8, P.axis, 1.8, 0.75, false, false);
  }

  // Moving snapshot pi_old marker below axis (luminous accent bar + clean tex, zero glass)
  line(g, oldX, axisY + 10, oldX, 608, P.cyan, 3, 0.95, false, true);
  g.dot(oldX, axisY, 10, P.cyan, 1, true);
  g.gradRect([oldX - 66, 610, 132, 8], P.blue, P.cyan, {
    dir: 'x',
    line: P.lightCyan,
    st: 1,
    a: 0.95,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{\\pi_{\\text{old}}}`, oldX, 660, 38, 'formula', {color: P.white});
  caption(g, '周期刷新快照', oldX, 718, 23, 0.4 + 0.6 * moving, P.cyan);

  // Live updating policy pi_theta marker above axis (moving hero dot with glow=7)
  line(g, liveX, 456, liveX, axisY - 12, P.green, 3, 0.95, false, true);
  g.dot(liveX, axisY, 11, P.green, 1, true, 7);
  g.tex(`\\textcolor{${P.green}}{\\pi_\\theta}`, liveX, 412, 42, 'formula', {color: P.white});

  // Golden importance-ratio bridge arc between pi_old and pi_theta
  const midArcX = (oldX + liveX) * 0.5;
  g.bezier([oldX, axisY - 16], [midArcX, 444], [midArcX, 444], [liveX - 10, axisY - 16], P.gold, {
    st: 3.2,
    a: ratio,
    arrow: true,
    main: true,
  });
  g.tex(`\\textcolor{${P.gold}}{\\rho_t}`, midArcX, 430, 32, 'formula', {color: P.white, a: ratio});

  // Long subtle dashed blue KL tether arching back from live pi_theta to frozen pi_ref
  g.bezier([liveX, axisY + 14], [1160, 816], [660, 816], [385, 594], P.blue, {
    st: 2.2,
    a: 0.72 * kl,
    dashed: true,
    arrow: true,
    main: false,
  });

  caption(g, '策略梯度更新', 1645, 590, 26, 0.85, P.gloss);
};

function gear(g: Parameters<Painter>[0], x: number, y: number, r: number, angle: number, a: number) {
  if (a <= 0) return;
  const teeth = 12;
  const points: Point[] = [];
  for (let i = 0; i <= teeth * 4; i++) {
    const t = angle + (Math.PI * 2 * i) / (teeth * 4);
    const radius = i % 4 === 1 || i % 4 === 2 ? r : r * 0.82;
    points.push([x + radius * Math.cos(t), y + radius * Math.sin(t)]);
  }
  g.path(points, P.orange, 2.2, a, true);
  ellipse(g, x, y, r * 0.34, r * 0.34, P.gloss, 2, a, false);
  for (let j = 0; j < 3; j++) {
    const t = angle + (j * Math.PI * 2) / 3;
    line(
      g,
      x + r * 0.36 * Math.cos(t),
      y + r * 0.36 * Math.sin(t),
      x + r * 0.78 * Math.cos(t),
      y + r * 0.78 * Math.sin(t),
      P.gloss,
      2,
      a,
      false,
      false,
    );
  }
}

export const region: Painter = (g, b) => {
  const drift = b.fade('drift', 3.4);
  const explode = b.fade('explode', 0.9);
  const collapse = b.fade('collapse', 0.9);
  const trust = b.fade('region', 1.4);
  const bound = b.fade('bound', 1.7);
  const solve = b.fade('solve', 2.2);
  const cost = b.fade('cost', 1.0);
  const iterate = b.fade('iterate', 1.8);

  // HERO 3D STAGE #2: 3D TRPO Local Surrogate Surface & KL Trust-Region Cylinder
  const cam = makeCam3D({
    yaw: -0.52 + 0.12 * solve,
    pitch: 0.38,
    dist: 5.6,
    cx: 640,
    cy: 398,
    scale: 820,
    target: [0, 0, 0.4],
  });

  const surrZ = (u: number, v: number): number =>
    0.48 + 0.3 * u - 0.12 * v - 0.06 * (u * u + v * v) + 0.08 * u * u * u;

  drawGrid3D(g, cam, {
    xRange: [-1.8, 1.8],
    yRange: [-1.6, 1.6],
    z: 0,
    stepX: 0.6,
    stepY: 0.533,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.24,
    borderAlpha: 0.65,
    st: 1.2,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.8, 1.8],
    yRange: [-1.6, 1.6],
    zRange: [0, 1.55],
    origin: [-1.8, -1.6, 0],
    ticks: 4,
    color: P.gloss,
    a: 0.7,
    st: 1.8,
    main: true,
  });

  drawSurface3D(g, cam, surrZ, [-1.75, 1.75], [-1.55, 1.55], {
    nu: 16,
    nv: 14,
    color: P.blue,
    color2: P.cyan,
    wireColor: P.lightCyan,
    wireSt: 0.55,
    a: 0.62,
    shadeStrength: 0.48,
    zClip: [0.02, 1.65],
    yMaxScreen: 685,
    main: false,
  });

  // 3D Green KL Trust-Region Disk on base plane & projected onto the surrogate surface
  const ru = 0.78;
  const rv = 0.68;
  if (trust > 0) {
    const baseRing: Point[] = [];
    const surfRing: Vec3[] = [];
    for (let i = 0; i <= 48; i++) {
      const th = (i / 48) * Math.PI * 2;
      const u = ru * Math.cos(th);
      const v = rv * Math.sin(th);
      const pb = cam.project([u, v, 0.01]);
      if (pb.visible) baseRing.push([pb.x, pb.y]);
      surfRing.push([u, v, surrZ(u, v) + 0.03]);
    }
    g.poly(baseRing, {fill: P.green, line: P.green, st: 2.2, a: trust, fillAlpha: 0.2, main: false});
    drawCurve3D(g, cam, surfRing, P.green, {st: 3, a: trust, main: true});
    // Vertical trust-cylinder pillars around the rim
    for (let k = 0; k < 6; k++) {
      const th = (k / 6) * Math.PI * 2;
      const u = ru * Math.cos(th);
      const v = rv * Math.sin(th);
      const p0 = cam.project([u, v, 0.01]);
      const p1 = cam.project([u, v, surrZ(u, v) + 0.03]);
      line(g, p0.x, p0.y, p1.x, p1.y, P.green, 1.4, 0.45 * trust, false, false, true);
    }
  }

  // Policy trajectory from pi_old=(0,0) drifting dangerously far out, then constrained back inside KL disk
  const uNow = 0.14 + 1.46 * drift - 0.94 * bound;
  const vNow = -0.05 - 0.62 * drift + 0.44 * bound;
  const pOld = cam.project([0, 0, surrZ(0, 0) + 0.04]);
  const pTheta = cam.project([uNow, vNow, surrZ(uNow, vNow) + 0.05]);

  const trajPts: Vec3[] = [];
  for (let i = 0; i <= 28; i++) {
    const t = i / 28;
    const u = uNow * t;
    const v = vNow * t;
    trajPts.push([u, v, surrZ(u, v) + 0.05]);
  }
  drawCurve3D(g, cam, trajPts, P.gold, {st: 3.4, a: 0.95, main: true});

  g.dot(pOld.x, pOld.y, 8.5, P.cyan, 1, true);
  g.tex(`\\textcolor{${P.cyan}}{\\pi_{\\text{old}}}`, pOld.x - 42, pOld.y + 40, 32, 'formula', {
    color: P.white,
  });
  g.dot(pTheta.x, pTheta.y, 11, P.gold, 1, true, 8);
  g.tex(`\\textcolor{${P.gold}}{\\pi_\\theta}`, pTheta.x + 14, pTheta.y - 40, 34, 'formula', {
    color: P.white,
  });

  // Right mathematical callouts (clean vertical separation, zero overlap)
  const instA = Math.max(explode, collapse) * (1 - 0.65 * bound);
  g.tex(
    `\\textcolor{${P.coral}}{\\rho_t \\to \\infty} \\quad \\Big/ \\quad \\textcolor{${P.orange}}{\\rho_t \\to 0}`,
    1475,
    228,
    40,
    'formula',
    {color: P.white, a: instA},
  );
  caption(g, '重要性比值飙升或坍缩', 1475, 294, 24, instA, P.coral);

  g.tex(
    `\\mathbb{E}\\!\\left[\\operatorname{KL}\\!\\left(\\textcolor{${P.cyan}}{\\pi_{\\text{old}}} \\parallel \\textcolor{${P.gold}}{\\pi_\\theta}\\right)\\right] \\le \\textcolor{${P.green}}{\\delta}`,
    1475,
    448,
    38,
    'formula',
    {color: P.white, a: trust, write: trust},
  );
  g.text('TRPO (Schulman et al., 2015)', 1475, 512, 20, 'source', {
    color: P.gloss,
    a: trust,
  });
  // Keep citation clean without middot:
  // (Wait: let's avoid middot completely in next line by replacing directly right now—no, I'm writing the file now, so write clean parentheses!)

  // Bottom second-order constrained optimization overhead band
  line(g, 190, 682, 1730, 682, P.axis, 1.2, 0.75, false, true);
  const turn = solve + iterate;
  gear(g, 325, 768, 52, 0.52 * turn, 0.35 + 0.65 * solve);
  gear(g, 412, 774, 38, -0.71 * turn, 0.35 + 0.65 * solve);
  g.tex(`\\textcolor{${P.orange}}{H}\\,\\Delta\\theta = g`, 885, 768, 44, 'formula', {
    color: P.white,
    a: solve,
    write: solve,
  });
  caption(g, '每步二阶约束优化', 1435, 768, 30, 0.35 + 0.65 * cost, P.orange);
};

export const clip: Painter = (g, b) => {
  const ppo = b.fade('ppo', 1.0);
  const minCue = b.fade('minimum', 1.1);
  const band = b.fade('band', 1.0);
  const posRight = b.fade('right', 2.4);
  const flat = b.fade('flat', 0.9);
  const negLeft = b.fade('left', 2.4);
  const stop = b.fade('stop', 0.9);

  // Top single complete color-coded PPO-Clip objective
  g.tex(`L^{\\text{CLIP}}(\\theta) = \\min\\!\\Big(\\textcolor{${P.cyan}}{\\rho_t}\\,A_t,\\; \\operatorname{clip}\\!\\left(\\textcolor{${P.cyan}}{\\rho_t},\\, \\textcolor{${P.gold}}{1-\\varepsilon},\\, \\textcolor{${P.gold}}{1+\\varepsilon}\\right) A_t\\Big)`, 960, 126, 38, 'formula', {
    color: P.white,
    a: Math.max(0.25 * ppo, minCue),
    write: minCue,
  });
  g.text('Schulman et al., 2017', 1780, 184, 20, 'source', {
    color: P.gloss,
    align: 'right',
    a: ppo,
  });

  // HERO 3D/2D HYBRID STAGE #3:
  // Center 3D PPO-Clip Folded Surface unifying A_t > 0 (green) & A_t < 0 (coral)
  const cam = makeCam3D({
    yaw: -0.58 + 0.16 * band,
    pitch: 0.44,
    dist: 5.55,
    cx: 960,
    cy: 515,
    scale: 525,
    target: [0, 0, 0],
  });

  const eps = 0.25;
  const clipObj = (rho: number, adv: number): number => {
    const unclamped = rho * adv;
    const clamped = Math.max(1 - eps, Math.min(1 + eps, rho)) * adv;
    return Math.min(unclamped, clamped);
  };

  drawGrid3D(g, cam, {
    xRange: [-1.1, 1.1],
    yRange: [-1.1, 1.1],
    z: -0.85,
    stepX: 0.55,
    stepY: 0.55,
    color: P.blue,
    borderColor: P.axis,
    a: 0.2,
    borderAlpha: 0.5,
    st: 1,
    main: false,
  });

  drawSurfaces3D(g, cam, [
    {
      fn: (u, v) => {
        const rho = 1 + 0.65 * u;
        return [u, v, clipObj(rho, v) * 0.72];
      },
      uRange: [-1.05, 1.05],
      vRange: [0.02, 1.0],
      opts: {
        nu: 14,
        nv: 10,
        color: P.green,
        color2: P.cyan,
        wireColor: P.lightCyan,
        wireSt: 0.5,
        a: 0.72 * (0.4 + 0.6 * band),
        yMaxScreen: 840,
        main: false,
      },
    },
    {
      fn: (u, v) => {
        const rho = 1 + 0.65 * u;
        return [u, v, clipObj(rho, v) * 0.72];
      },
      uRange: [-1.05, 1.05],
      vRange: [-1.0, -0.02],
      opts: {
        nu: 14,
        nv: 10,
        color: P.coral,
        color2: P.magenta,
        wireColor: P.pink,
        wireSt: 0.5,
        a: 0.72 * (0.4 + 0.6 * band),
        yMaxScreen: 840,
        main: false,
      },
    },
  ]);

  // Highlight the 3D clip-hinge creases at rho = 1 + eps (A > 0) and rho = 1 - eps (A < 0)
  const uHi = eps / 0.65;
  const uLo = -eps / 0.65;
  const creasePos: Vec3[] = [];
  const creaseNeg: Vec3[] = [];
  for (let i = 0; i <= 16; i++) {
    const vPos = mix(0.02, 1.0, i / 16);
    creasePos.push([uHi, vPos, clipObj(1 + eps, vPos) * 0.72 + 0.03]);
    const vNeg = mix(-1.0, -0.02, i / 16);
    creaseNeg.push([uLo, vNeg, clipObj(1 - eps, vNeg) * 0.72 + 0.03]);
  }
  drawCurve3D(g, cam, creasePos, P.gold, {st: 2.8, a: 0.85 * band, main: false});
  drawCurve3D(g, cam, creaseNeg, P.gold, {st: 2.8, a: 0.85 * band, main: false});
  caption(g, '三维截断目标曲面', 960, 796, 23, 0.78 * band, P.gloss);

  // Flanking Twin Precision 2D Cross-Sections: Left (A_t > 0), Right (A_t < 0)
  for (const [i, cx] of [365, 1555].entries()) {
    const pos = i === 0;
    const hue = pos ? P.green : P.coral;
    const hue2 = pos ? P.cyan : P.orange;
    const ox = cx - 245;
    const end = cx + 245;
    const yTop = 325;
    const yBot = 710;
    const axisY = pos ? 660 : 378;
    const tickW = 92;

    if (pos) {
      g.tex(`\\textcolor{${P.green}}{A_t > 0}`, cx, 270, 36, 'formula', {color: P.white});
    } else {
      g.tex(`\\textcolor{${P.coral}}{A_t < 0}`, cx, 270, 36, 'formula', {color: P.white});
    }

    // Shaded safe trust-region band [1 - eps, 1 + eps]
    g.gradRect([cx - tickW, yTop, tickW * 2, yBot - yTop], P.blue, P.cyan, {
      dir: 'y',
      line: P.gold,
      st: 1.2,
      a: 0.16 * band,
      main: true,
    });

    // Axes
    line(g, ox, axisY, end, axisY, P.white, 2.2, 0.95, true, true);
    line(g, ox, yBot, ox, yTop, P.white, 2.2, 0.95, true, true);

    const graph = (t: number): Point => {
      const clampedT = pos ? Math.min(t, 1) : Math.max(t, -1);
      return [cx + t * tickW, axisY + (pos ? -1 : 1) * (112 + clampedT * 46)];
    };

    // Dashed unclipped surrogate continuation
    const k = pos ? 1 : -1;
    const [bx, by] = graph(k);
    const [ex] = graph(k * 2.15);
    const ey = axisY + (pos ? -1 : 1) * (112 + k * 2.15 * 46);
    line(g, bx, by, ex, ey, P.gloss, 2, 0.65, false, false, true);

    // Subtle shaded clamp plateau fill once flat/stop engages
    const clampA = pos ? flat : stop;
    const [fx, fy] = graph(k * 2.15);
    g.poly(
      [
        [bx, axisY],
        [bx, by],
        [fx, fy],
        [fx, axisY],
      ],
      {fill: hue, fill2: hue2, fillAlpha: 0.14 * (0.35 + 0.65 * clampA), a: 1, main: false},
    );

    // Trust-window vertical guides & ticks at 1 - eps, 1, 1 + eps
    [-1, 0, 1].forEach((v, j) => {
      const tx = cx + v * tickW;
      line(g, tx, yTop + 10, tx, yBot, v === 0 ? P.axis : P.gold, 1.3, 0.65 * band, false, false, true);
      line(g, tx, yBot, tx, yBot + 14, P.gold, 2.8, 0.9, false, true);
      g.tex(['1-\\varepsilon', '1', '1+\\varepsilon'][j], tx, 756, 26, 'formula', {
        color: v === 0 ? P.white : P.gold,
      });
    });
    g.tex('\\rho_t', end + 16, axisY, 28, 'formula', {color: P.cyan});

    // Main piecewise-clipped PPO curve
    curve(g, t => graph(mix(-2.15, k, t)), hue, 4.5, 1, 1, 36, true);
    curve(g, t => graph(mix(k, 2.15, t)), hue, 4.5, 1, 1, 36, true);

    // Moving hero gold dot riding into the flat plateau (glow = 7)
    const move = pos ? posRight : negLeft;
    const [dx, dy] = graph(k * 2.0 * move);
    line(g, dx, axisY, dx, dy, P.gold, 1.8, 0.78, false, false, true);
    g.dot(dx, dy, 9.5, P.gold, 1, true, 7);

    caption(
      g,
      pos ? '超出 1+ε 收益归零' : '低于 1−ε 梯度打平',
      cx,
      816,
      23,
      clampA,
      hue,
    );
  }
};
