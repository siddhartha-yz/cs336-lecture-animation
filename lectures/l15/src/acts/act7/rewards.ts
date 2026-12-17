import {
  makeCam3D,
  drawGrid3D,
  drawAxes3D,
  drawCurve3D,
  drawSurface3D,
  drawSurfaces3D,
  type Vec3,
} from '../../cinema3d';
import {Stage, Clock, P, clamp, on, between, mix} from './geometry';

const PEAK = 0.60;
const X0 = -1.45;
const X1 = 1.45;
const Y0 = -0.85;
const Y1 = 0.85;

const xOf = (u: number) => mix(X0, X1, u);
const uOf = (x: number) => (x - X0) / (X1 - X0);

const goldRidge = (u: number) =>
  0.14 +
  0.82 *
    (u <= PEAK
      ? 1 - ((u - PEAK) / PEAK) ** 2
      : 1 - 0.94 * ((u - PEAK) / (1 - PEAK)) ** 2);

const proxyRidge = (u: number) => 0.14 + 2.26 * u - 1.88 * u * u + 0.84 * u * u * u;

const goldSurface = (x: number, y: number) => goldRidge(clamp(uOf(x))) * Math.exp(-0.72 * y * y);
const proxySurface = (x: number, y: number) => proxyRidge(clamp(uOf(x))) * Math.exp(-0.56 * y * y);

function drawGoodhartLegend(g: Stage, a = 1) {
  g.line([172, 114, 224, 114], P.coral, 4.5, a, false, true);
  g.text('代理奖励 Proxy RM', 240, 114, 24, 'anchor', {align: 'left', color: P.white, a});
  g.line([172, 158, 224, 158], P.green, 4.5, a, false, true);
  g.text('真实黄金奖励 Gold RM', 240, 158, 24, 'anchor', {align: 'left', color: P.white, a});
}

function drawGoodhartStage(g: Stage, cam: ReturnType<typeof makeCam3D>, uReveal: number, shearAlpha: number) {
  drawGrid3D(g, cam, {
    xRange: [X0, X1],
    yRange: [Y0, Y1],
    z: 0,
    stepX: 0.48,
    stepY: 0.425,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.24,
    borderAlpha: 0.72,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [X0, X1],
    yRange: [Y0, Y1],
    zRange: [0, 1.52],
    origin: [X0, Y0, 0],
    ticks: 5,
    color: P.gloss,
    a: 0.85,
    main: true,
  });

  // Unified painter-sorted dual 3D surfaces: smooth opacity ramp avoids any hard-cut pop.
  drawSurfaces3D(g, cam, [
    {
      fn: proxySurface,
      uRange: [X0, X1],
      vRange: [Y0, Y1],
      opts: {
        nu: 18,
        nv: 10,
        color: P.coral,
        color2: P.orange,
        wireColor: P.coral,
        wireSt: 0.65,
        yMaxScreen: 860,
        opacityFn: (x, _y, _z, shade) => clamp((uReveal - uOf(x)) / 0.12) * 0.42 * shade,
        main: false,
      },
    },
    {
      fn: goldSurface,
      uRange: [X0, X1],
      vRange: [Y0, Y1],
      opts: {
        nu: 18,
        nv: 10,
        color: P.green,
        color2: P.cyan,
        wireColor: P.lightCyan,
        wireSt: 0.65,
        yMaxScreen: 860,
        opacityFn: (x, _y, _z, shade) => clamp((uReveal - uOf(x)) / 0.12) * 0.50 * shade,
        main: false,
      },
    },
  ]);

  // Bold 3D ridge spines along the central policy trajectory y = 0.
  const steps = 44;
  const proxyPts: Vec3[] = [];
  const goldPts: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = mix(0, uReveal, i / steps);
    const x = xOf(u);
    proxyPts.push([x, 0, proxyRidge(u)]);
    goldPts.push([x, 0, goldRidge(u)]);
  }
  drawCurve3D(g, cam, proxyPts, P.coral, {st: 4.5, a: 1, main: true});
  drawCurve3D(g, cam, goldPts, P.green, {st: 4.5, a: 1, main: true});

  // Vertical Goodhart divergence struts between Gold and Proxy beyond the peak.
  if (shearAlpha > 0.01 && uReveal > PEAK) {
    for (let i = 1; i <= 8; i++) {
      const u = mix(PEAK, 1, i / 8);
      const strutA = shearAlpha * clamp((uReveal - u) / 0.08) * 0.55;
      if (strutA <= 0.01) continue;
      const x = xOf(u);
      const pTop = cam.project([x, 0, proxyRidge(u)]);
      const pBot = cam.project([x, 0, goldRidge(u)]);
      if (pTop.visible && pBot.visible) {
        g.line([pTop.x, pTop.y, pBot.x, pBot.y], P.coral, 2.2, strutA, false, false, true);
      }
    }
  }

  // Axis labels anchored cleanly to projected 3D axis tips.
  const zTip = cam.project([X0, Y0, 1.62]);
  if (zTip.visible) {
    g.text('奖励分数', zTip.x, Math.max(76, zTip.y - 16), 25, 'anchor', {color: P.gloss});
  }
  const xTip = cam.project([X1 + 0.16, Y0 - 0.14, 0]);
  if (xTip.visible) {
    g.tex('\\sqrt{\\operatorname{KL}(\\pi \\parallel \\pi_{\\text{ref}})}', Math.min(1685, xTip.x + 86), Math.min(820, xTip.y + 22), 29, 'formula', {
      color: P.white,
    });
  }
}

export function divergence(g: Stage, b: Clock) {
  const driftT = clamp(b.frame / Math.max(1, b.row.frames));
  const cam = makeCam3D({
    yaw: mix(-0.70, -0.58, driftT),
    pitch: 0.39,
    dist: 5.0,
    cx: 960,
    cy: 508,
    scale: 1160,
    target: [0.02, 0, 0.44],
  });

  const early = 0.20 + 0.12 * between(b, 'votes', 'pressure') + 0.10 * between(b, 'axes', 'diverge');
  const u =
    early +
    0.14 * between(b, 'move', 'gold') +
    (PEAK - 0.56) * between(b, 'gold', 'peak') +
    (1 - PEAK) * on(b, 'drop', 68);

  drawGoodhartStage(g, cam, u, on(b, 'peak', 42));
  drawGoodhartLegend(g, 1);

  // Two luminous hero dots riding the Proxy and Gold ridges simultaneously.
  const x = xOf(u);
  const pProxy = cam.project([x, 0, proxyRidge(u)]);
  const pGold = cam.project([x, 0, goldRidge(u)]);
  const pFloor = cam.project([x, 0, 0]);
  if (pProxy.visible && pFloor.visible) {
    g.line([pProxy.x, pProxy.y, pFloor.x, pFloor.y], P.coral, 1.6, 0.72, false, true, true);
  }
  if (pProxy.visible) {
    g.dot(pProxy.x, pProxy.y, 9.5, P.coral, 1, true, 7);
    g.dot(pProxy.x, pProxy.y, 4.5, P.white, 1, false);
  }
  if (pGold.visible) {
    g.dot(pGold.x, pGold.y, 9.5, P.green, 1, true, 7);
    g.dot(pGold.x, pGold.y, 4.5, P.white, 1, false);
  }

  // Early preference votes pulse cleanly in upper-right clear space before fading out at study.
  const votes = on(b, 'votes', 38) * (1 - on(b, 'study', 42));
  if (votes > 0.005) {
    for (let i = 0; i < 5; i++) {
      const vx = 1430 + i * 52;
      const vy = 128 + (i % 2) * 18;
      g.line([vx, vy + (i % 2 ? 0 : 34), vx, vy + (i % 2 ? 34 : 0)], i % 2 ? P.coral : P.green, 4, votes, true);
    }
    g.text('人类偏好投票', 1534, 210, 24, 'anchor', {color: P.gloss, a: votes});
  }

  g.text('Gao, Schulman & Hilton (2022)', 172, 836, 22, 'source', {
    align: 'left',
    color: P.gloss,
    a: on(b, 'study', 38),
  });
}

export function brake(g: Stage, b: Clock) {
  const cam = makeCam3D({
    yaw: -0.58,
    pitch: 0.39,
    dist: 5.0,
    cx: 960,
    cy: 508,
    scale: 1160,
    target: [0.02, 0, 0.44],
  });

  drawGoodhartStage(g, cam, 1, 1);
  drawGoodhartLegend(g, 0.9);

  const rise = on(b, 'regularizer', 74);
  const cost = between(b, 'cost', 'brake');
  const stop = between(b, 'brake', 'peak');
  const u = 0.26 + 0.58 * between(b, 'sample', 'weird') + 0.06 * cost - 0.30 * stop;

  // Translucent 3D golden KL mechanical braking plane rising right at the Gold peak.
  const xPeak = xOf(PEAK);
  const wallH = 1.46 * rise;
  if (rise > 0.01) {
    const c0 = cam.project([xPeak, Y0, 0]);
    const c1 = cam.project([xPeak, Y1, 0]);
    const c2 = cam.project([xPeak, Y1, wallH]);
    const c3 = cam.project([xPeak, Y0, wallH]);
    if (c0.visible && c1.visible && c2.visible && c3.visible) {
      g.poly(
        [
          [c0.x, c0.y],
          [c1.x, c1.y],
          [c2.x, c2.y],
          [c3.x, c3.y],
        ],
        {fill: P.gold, fill2: P.orange, line: P.gold, st: 2.2, a: rise, fillAlpha: 0.17, main: false},
      );
      g.line([c2.x, c2.y, c3.x, c3.y], P.gold, 3.6, rise, false, true);
    }
  }

  // Unified KL regularizer LaTeX formula hovering cleanly above the braking wall.
  g.tex(`\\textcolor{${P.gold}}{\\beta\\operatorname{KL}(\\pi \\parallel \\pi_{\\text{ref}})}`, 960, 118, 38, 'formula', {
    color: P.gold,
    a: rise,
    write: on(b, 'regularizer', 52),
  });

  // Helical 3D golden restoring spring pulling the wandering policy back toward the Gold peak.
  const tension = on(b, 'cost', 36) * (1 - stop);
  const xCur = xOf(u);
  if (tension > 0.01 && Math.abs(xCur - xPeak) > 0.04) {
    const springPts: Vec3[] = [];
    const zMid = 0.54;
    for (let j = 0; j <= 56; j++) {
      const f = j / 56;
      const sx = mix(xPeak, xCur, f);
      const sy = 0.12 * Math.sin(14 * Math.PI * f);
      const sz = zMid + 0.08 * Math.cos(14 * Math.PI * f);
      springPts.push([sx, sy, sz]);
    }
    drawCurve3D(g, cam, springPts, P.gold, {st: 3.2, a: tension, main: false});
  }

  // Hero policy bead moving along the Gold ridge and settling at the summit.
  const pCur = cam.project([xCur, 0, goldRidge(u)]);
  const pBase = cam.project([xCur, 0, 0]);
  if (pCur.visible && pBase.visible) {
    g.line([pCur.x, pCur.y, pBase.x, pBase.y], P.white, 1.8, 0.85, false, true, true);
    g.dot(pCur.x, pCur.y, 11, P.gold, 1, true, 7);
    g.dot(pCur.x, pCur.y, 5, P.white, 1, false);
  }

  // Clean sequential bottom callouts strictly below the 3D base plane (y = 844) with full fade-out (zero overlap).
  const weird = on(b, 'weird', 52);
  g.text('自然措辞：请比较这两种回答。', 960, 844, 26, 'sample', {
    color: P.cyan,
    a: 1 - weird,
  });
  g.text('代理高分漏洞：当然！当然！当然！', 960, 844, 26, 'sample', {
    color: P.coral,
    a: weird * (1 - stop),
  });
  g.text('KL 刹车将策略稳驻黄金奖励峰顶', 960, 844, 27, 'anchor', {
    color: P.gold,
    a: stop,
  });
}

// 3D Stage #2: Multi-modal policy density terrain collapsing into a single zero-entropy spike.
const HILLS: readonly [cx: number, cy: number, amp: number, sx: number, sy: number][] = [
  [-0.78, -0.42, 0.56, 0.34, 0.32],
  [0.74, -0.38, 0.62, 0.32, 0.34],
  [-0.62, 0.52, 0.50, 0.36, 0.30],
  [0.68, 0.48, 0.54, 0.30, 0.36],
];

function densityHeight(x: number, y: number, collapse: number): number {
  let surround = 0;
  for (const [hx, hy, amp, sx, sy] of HILLS) {
    surround += amp * Math.exp(-0.5 * (((x - hx) / sx) ** 2 + ((y - hy) / sy) ** 2));
  }
  const sigma = mix(0.36, 0.145, collapse);
  const centerAmp = mix(0.72, 1.62, collapse);
  const center = centerAmp * Math.exp(-0.5 * ((x * x + y * y) / (sigma * sigma)));
  return 0.03 + (1 - collapse) * surround + center;
}

export function diversity(g: Stage, b: Clock) {
  const open = on(b, 'open', 40);
  const formulaA = on(b, 'formula', 40);
  const preview = between(b, 'point', 'zero');
  const squeeze = between(b, 'concentrate', 'safest');
  const collapse = 0.26 * preview + 0.74 * squeeze;

  // Top unified color-coded Shannon entropy equation (no glass box).
  g.tex(`\\textcolor{${P.cyan}}{H(\\pi)} = -\\sum_{y} \\textcolor{${P.white}}{\\pi(y \\mid x)} \\log \\textcolor{${P.white}}{\\pi(y \\mid x)}`, 960, 120, 38, 'formula', {color: P.white, a: 0.55 + 0.45 * formulaA, write: open});
  g.gradRect([460, 174, 1000, 3], P.cyan, P.purple, {line: P.cyan, st: 0, a: 0.65, main: true});

  // Left-center 3D Policy Probability Terrain morphing smoothly into a razor-sharp spike.
  const cam = makeCam3D({
    yaw: mix(-0.66, -0.50, collapse),
    pitch: 0.44,
    dist: 5.15,
    cx: 685,
    cy: 552,
    scale: 880,
    target: [0, 0, 0.48],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.25, 1.25],
    yRange: [-1.05, 1.05],
    z: 0,
    stepX: 0.5,
    stepY: 0.42,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.24,
    borderAlpha: 0.72,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.25, 1.25],
    yRange: [-1.05, 1.05],
    zRange: [0, 1.68],
    origin: [-1.25, -1.05, 0],
    ticks: 4,
    color: P.gloss,
    a: 0.82,
    main: true,
  });

  // Smooth chromatic dual-surface cross-fade from luminous cyan (diverse) to coral (collapsed).
  const fn = (x: number, y: number) => densityHeight(x, y, collapse);
  const cyanA = (1 - collapse) * 0.72;
  const coralA = collapse * 0.78;
  if (cyanA > 0.01) {
    drawSurface3D(g, cam, fn, [-1.25, 1.25], [-1.05, 1.05], {
      nu: 20,
      nv: 18,
      color: P.cyan,
      color2: P.blue,
      wireColor: P.lightCyan,
      wireSt: 0.65,
      a: cyanA,
      yMaxScreen: 860,
      main: false,
    });
  }
  if (coralA > 0.01) {
    drawSurface3D(g, cam, fn, [-1.25, 1.25], [-1.05, 1.05], {
      nu: 20,
      nv: 18,
      color: P.coral,
      color2: P.orange,
      wireColor: P.gold,
      wireSt: 0.65,
      a: coralA,
      yMaxScreen: 860,
      main: false,
    });
  }

  // Hero glowing dot perched atop the dominant mode as it spikes upward.
  const apex = cam.project([0, 0, densityHeight(0, 0, collapse)]);
  if (apex.visible) {
    g.dot(apex.x, apex.y, 10, P.gold, 1, true, 7);
    g.dot(apex.x, apex.y, 4.8, P.white, 1, false);
  }

  // Terrain axis caption.
  const zTop = cam.project([-1.25, -1.05, 1.76]);
  if (zTop.visible) {
    g.tex('\\pi(y \\mid x)', zTop.x + 12, Math.max(206, zTop.y), 27, 'formula', {color: P.white});
  }

  // Right-side Live Shannon Entropy Column Instrument (luminous gradient gauge, no glass card).
  const meterX = 1435;
  const meterTop = 280;
  const meterH = 385;
  const meterW = 68;
  const hFrac = Math.max(0.02, (1 - collapse) ** 1.35);
  const fillH = meterH * hFrac;

  g.text('策略香农熵', meterX + meterW / 2, 238, 27, 'anchor', {color: P.gloss});
  g.rect([meterX, meterTop, meterW, meterH], P.axis, 1.8, 0.85, true);

  // Smoothly cross-fade gauge gradient from cyan/blue to coral/orange as entropy drains.
  if (1 - collapse > 0.01) {
    g.gradRect([meterX + 2, meterTop + meterH - fillH, meterW - 4, fillH], P.cyan, P.blue, {
      dir: 'y',
      line: P.cyan,
      st: 0,
      a: 1 - collapse,
      main: true,
    });
  }
  if (collapse > 0.01) {
    g.gradRect([meterX + 2, meterTop + meterH - fillH, meterW - 4, fillH], P.coral, P.orange, {
      dir: 'y',
      line: P.coral,
      st: 0,
      a: collapse,
      main: true,
    });
  }

  // Live level marker & state readout.
  const levelY = meterTop + meterH - fillH;
  g.line([meterX - 18, levelY, meterX + meterW + 18, levelY], P.white, 2.5, 0.95, false, true);

  g.text('预训练 / SFT', 1625, 340, 26, 'anchor', {color: P.cyan, a: 1 - 0.65 * collapse});
  g.text('多样候选分布', 1625, 382, 22, 'sample', {color: P.gloss, a: 1 - 0.65 * collapse});

  g.tex('H(\\pi) \\to 0', 1625, 595, 34, 'formula', {color: P.coral, a: on(b, 'zero', 40)});
  g.text('单点稳妥答案', 1625, 646, 23, 'sample', {color: P.coral, a: squeeze});

  g.text('独立于代理作弊的模式坍缩', 960, 826, 28, 'anchor', {
    color: P.gold,
    a: on(b, 'independent', 40),
  });
}
