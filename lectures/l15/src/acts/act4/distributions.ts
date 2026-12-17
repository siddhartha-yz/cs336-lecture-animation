import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {texWithGloss} from '../../instruments';
import {Clock, Stage, clamp, ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {areaUnder, trace, type Point} from './drawing';

const LEFT = 230;
const RIGHT = 1690;
const FLOOR = 708;

const gaussian = (x: number, mu: number, sd: number) =>
  Math.exp(-0.5 * ((x - mu) / sd) ** 2) / sd;
const MODES = [0.19, 0.47, 0.78] as const;
const WIDTHS = [0.064, 0.095, 0.058] as const;
const PRIOR = [0.24, 0.45, 0.31] as const;

const density = (x: number) =>
  MODES.reduce((sum, mode, i) => sum + PRIOR[i] * gaussian(x, mode, WIDTHS[i]), 0);

const px = (u: number) => mix(LEFT, RIGHT, u);
const py = (d: number) => FLOOR - 72 * d;

// Scene 1: imitate_a_distribution — Generative modeling fits the broad multi-modal corpus density.
export function imitate(g: Stage, b: Clock) {
  const samples = b.fade('samples', 2.0);
  const scanStart = b.fade('threshold', 0.6);
  const scanProg = b.fade('threshold', 6.0);
  const model = b.fade('model', 0.85);
  const fit = b.fade('fit', 2.5);
  const diversity = b.fade('diversity', 1.1);

  // Subtle breathing camera zoom centered on the distribution canvas.
  const breath = mix(0.992, 1.008, ease(b.frame / Math.max(1, b.row.frames)));
  g.camera(breath, 0, 0, [960, 460]);

  // Clean coordinate axes (main apparatus).
  g.line([LEFT, FLOOR, RIGHT + 26, FLOOR], P.white, 2, 0.9, true, true);
  g.line([LEFT, FLOOR, LEFT, 190], P.white, 2, 0.9, true, true);
  for (let i = 1; i <= 9; i++) {
    const tx = px(i / 10);
    g.line([tx, FLOOR + 2, tx, FLOOR + 11], P.gloss, 1.5, 0.75);
  }
  // Subtle horizontal density guide lines.
  for (let k = 1; k <= 3; k++) {
    const gy = FLOOR - k * 145;
    g.line([LEFT + 4, gy, RIGHT, gy], P.axis, 1, 0.28, false, false, true);
  }
  g.tex('p(y \\mid x)', LEFT - 12, 162, 28, 'formula', {color: P.gloss, align: 'left'});
  g.tex('y \\mid x', RIGHT + 18, FLOOR + 44, 28, 'formula', {color: P.gloss, align: 'right'});

  // Distinct top-right legend registers (zero overlap, no flashing banners).
  g.line([1245, 114, 1278, 114], P.cyan, 4, 0.95);
  texWithGloss(g, '参考语料分布', 'p_{\\text{data}}(y \\mid x)', 1294, 114, 26, {
    align: 'left',
    glossColor: P.gloss,
    texColor: P.lightCyan,
    a: 0.95,
  });
  g.line([1245, 166, 1278, 166], P.green, 4, model);
  texWithGloss(g, '生成模型分布', 'p_{\\theta}(y \\mid x)', 1294, 166, 26, {
    align: 'left',
    glossColor: P.gloss,
    texColor: P.green,
    a: model,
  });

  // Reference density curve & luminous gradient histogram bars.
  const refPts = trace(u => [px(u), py(density(u))], 1, 120);
  g.poly(areaUnder(refPts, FLOOR - 1), {
    fill: P.cyan,
    fill2: P.blue,
    a: 0.22 + 0.14 * samples,
    fillAlpha: 0.75,
    main: false,
  });

  const barCount = 44;
  const barSpan = (RIGHT - LEFT - 16) / barCount;
  for (let i = 0; i < barCount; i++) {
    const u = (i + 0.5) / barCount;
    const h = 72 * density(u) * (0.25 + 0.75 * samples);
    const bx = LEFT + 8 + i * barSpan + 2;
    const bw = Math.max(4, barSpan - 6);
    if (h > 2) {
      g.gradRect([bx, FLOOR - h, bw, h], P.lightCyan, P.blue, {
        dir: 'y',
        line: P.cyan,
        st: 0.6,
        a: 0.24 + 0.24 * samples,
        main: false,
      });
    }
  }
  g.path(refPts, P.lightCyan, 3.8, 0.96, true);

  // Subtle corpus sequence arcs feeding into the three modes during early samples beat.
  const feedA = samples * (1 - model);
  MODES.forEach((mu, idx) => {
    const tx = px(mu);
    const ty = py(density(mu));
    const sx = tx + (idx - 1) * 58;
    const sy = 235;
    g.bezier([sx, sy], [sx, sy + 72], [tx, ty - 70], [tx, ty - 14], P.cyan, {
      st: 1.8,
      a: 0.42 * feedA,
      t: samples,
      arrow: true,
      dashed: true,
    });
  });

  // Model distribution p_theta(y|x): starts broad unimodal and morphs smoothly to fit all peaks.
  const modelDensity = (u: number) => mix(gaussian(u, 0.50, 0.22) * 1.18, density(u), fit);
  const modPts = trace(u => [px(u), py(modelDensity(u))], 1, 120);
  g.poly(areaUnder(modPts, FLOOR - 1), {
    fill: P.green,
    fill2: P.blue,
    a: 0.18 * model,
    fillAlpha: 0.75,
    main: false,
  });
  g.path(modPts, P.green, 3.6, model, true, false);

  // Moving focal hero dot scanning density along p_data before model fitting takes over.
  const scanA = scanStart * (1 - model);
  const scanU = mix(0.06, 0.92, scanProg);
  const scanX = px(scanU);
  const scanY = py(density(scanU));
  g.line([scanX, FLOOR, scanX, scanY], P.gold, 1.8, 0.72 * scanA, false, false, true);
  g.dot(scanX, scanY, 8, P.gold, scanA, false, 7);

  // Highlight all three preserved peaks at the diversity beat.
  MODES.forEach((mu, i) => {
    const mx = px(mu);
    const my = py(density(mu));
    g.line([mx, FLOOR, mx, my + 8], P.gold, 1.5, 0.55 * diversity, false, false, true);
    g.dot(mx, my, 7, P.gold, diversity, false, i === 1 ? 6 : 0);
  });
  g.text('多峰多样性', 960, 795, 28, 'anchor', {color: P.gold, a: diversity});
}

// Scene 2: optimize_an_outcome — Expressive 3D Reward Landscape & Tilted Policy Sheet.
export function optimize(g: Stage, b: Clock) {
  const objA = b.fade('objective', 0.85);
  const rewA = b.fade('reward', 1.1);
  const polA = b.fade('policy', 0.9);
  const freeA = b.fade('free', 1.1);
  const engA = b.fade('engagement', 0.7);
  const mathA = b.fade('math', 0.7);
  const chaseA = b.fade('chase', 2.4);

  const prog = clamp(b.frame / Math.max(1, b.row.frames));
  const yaw = mix(-0.62, -0.44, ease(prog));
  const pitch = mix(0.42, 0.38, ease(prog));
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 5.7,
    cx: 960,
    cy: 392,
    scale: 1280,
    target: [0, 0, 0.42],
  });

  // Base 3D domain grid & axes (main apparatus).
  drawGrid3D(g, cam, {
    xRange: [-1.75, 1.75],
    yRange: [-1.15, 1.15],
    z: 0,
    stepX: 0.7,
    stepY: 0.575,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.28,
    borderAlpha: 0.78,
    st: 1.2,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.75, 1.75],
    yRange: [-1.15, 1.15],
    zRange: [0, 1.55],
    origin: [-1.75, -1.15, 0],
    ticks: 4,
    color: P.white,
    a: 0.88,
    st: 2.0,
    main: true,
  });

  // 3D scalar reward landscape r(x, y): tall golden summit near (0.88, 0.24) + secondary crest.
  const rewardFn = (u: number, v: number) =>
    0.14 +
    1.26 * Math.exp(-((u - 0.88) ** 2) / 0.38 - ((v - 0.24) ** 2) / 0.30) +
    0.44 * Math.exp(-((u + 0.72) ** 2) / 0.34 - ((v + 0.32) ** 2) / 0.28);

  // Smooth exponential tilting: policy mass migrates from broad base center toward reward summit.
  const shift = 0.28 * polA + 0.32 * freeA + 0.40 * chaseA;
  const cxP = mix(-0.20, 0.86, shift);
  const cyP = mix(-0.08, 0.23, shift);
  const sigX = mix(0.72, 0.36, shift);
  const sigY = mix(0.58, 0.30, shift);
  const ampP = mix(0.64, 1.38, shift);

  const policyFn = (u: number, v: number) =>
    ampP * Math.exp(-((u - cxP) ** 2) / (2 * sigX * sigX) - ((v - cyP) ** 2) / (2 * sigY * sigY));

  // Unified painter-sorted 3D surfaces so policy and reward sheet intersect cleanly in depth.
  drawSurfaces3D(g, cam, [
    {
      fn: (u, v) => rewardFn(u, v) * rewA,
      uRange: [-1.62, 1.62],
      vRange: [-1.05, 1.05],
      opts: {
        nu: 18,
        nv: 14,
        color: P.gold,
        color2: P.orange,
        wireColor: P.gold,
        wireSt: 0.65,
        a: 0.56 * rewA,
        shadeStrength: 0.45,
        yMaxScreen: 865,
        main: false,
      },
    },
    {
      fn: policyFn,
      uRange: [-1.62, 1.62],
      vRange: [-1.05, 1.05],
      opts: {
        nu: 18,
        nv: 14,
        color: P.cyan,
        color2: P.blue,
        wireColor: P.lightCyan,
        wireSt: 0.7,
        a: 0.64,
        shadeStrength: 0.42,
        yMaxScreen: 865,
        main: false,
      },
    },
  ]);

  // Ghost trace of original SFT ridge along v = -0.08 to show deviation is allowed.
  if (freeA > 0) {
    const ghostPts: Vec3[] = Array.from({length: 36}, (_, i) => {
      const u = mix(-1.55, 1.55, i / 35);
      const z = 0.64 * Math.exp(-((u + 0.20) ** 2) / (2 * 0.72 * 0.72));
      return [u, -0.08, z];
    });
    drawCurve3D(g, cam, ghostPts, P.gloss, {st: 2.0, a: 0.55 * freeA, dashed: true});
  }

  // Climbing trajectory curve + 1 focal hero dot riding the policy peak uphill.
  const trailPts: Vec3[] = Array.from({length: 32}, (_, i) => {
    const s = (shift * i) / 31;
    const tu = mix(-0.20, 0.86, s);
    const tv = mix(-0.08, 0.23, s);
    const tz = Math.max(mix(0.64, 1.38, s), rewardFn(tu, tv) * rewA) + 0.04;
    return [tu, tv, tz];
  });
  drawCurve3D(g, cam, trailPts, P.gold, {st: 3.0, a: 0.85 * polA});
  const tipProj = cam.project([cxP, cyP, Math.max(ampP, rewardFn(cxP, cyP) * rewA) + 0.05]);
  if (tipProj.visible) {
    g.dot(tipProj.x, tipProj.y, 9, P.gold, 0.96, false, 7);
  }

  // Hero objective equation at top center (clean 3B1B color-linked LaTeX Write).
  g.tex(
    `\\max_{\\pi}\\; \\mathbb{E}_{y \\sim \\textcolor{${P.cyan}}{\\pi(\\,\\cdot \\mid x)}}\\!\\left[\\textcolor{${P.gold}}{r(x, y)}\\right]`,
    960,
    108,
    40,
    'formula',
    {a: objA, write: objA},
  );

  // Clean flanking legends (no raw ASCII math in g.text).
  g.line([185, 178, 215, 178], P.cyan, 4, 0.95);
  texWithGloss(g, '策略分布', '\\pi(y \\mid x)', 230, 178, 25, {
    align: 'left',
    glossColor: P.gloss,
    texColor: P.cyan,
    a: 0.95,
  });
  texWithGloss(g, '标量奖励', 'r(x, y)', 1690, 178, 25, {
    align: 'right',
    glossColor: P.gloss,
    texColor: P.gold,
    a: rewA,
  });
  g.line([1705, 178, 1735, 178], P.gold, 4, rewA);

  // Bottom reward domain examples as sleek luminous gradient ribbons (zero g.glass).
  const drawRewardRibbon = (x: number, cn: string, en: string, c1: string, c2: string, a: number) => {
    if (a <= 0) return;
    g.gradRect([x, 796, 8, 54], c1, c2, {dir: 'y', line: c1, st: 0, a, main: false});
    g.gradRect([x + 8, 796, 370, 54], c2, P.bg, {dir: 'x', line: c1, st: 1.1, a: 0.28 * a, main: false});
    g.text(cn, x + 28, 813, 24, 'anchor', {align: 'left', color: P.white, a});
    g.text(en, x + 28, 840, 20, 'gloss', {align: 'left', font: 'math', color: P.gloss, a});
  };
  drawRewardRibbon(210, '用户互动留存', 'User engagement', P.gold, P.orange, engA);
  drawRewardRibbon(1330, '数学解题得分', 'Math problem solving', P.green, P.blue, mathA);
}

// Scene 3: is_one_answer_enough (kind: "question") — Keep (960, 843) r=70px & (960, 831) 100% clear!
const SLOTS = [400, 680, 960, 1240, 1520] as const;
const SCORES = [0.45, 0.66, 0.34, 1.0, 0.57] as const;
const DISPERSED = [0.16, 0.23, 0.19, 0.25, 0.17] as const;

export function question(g: Stage, b: Clock) {
  const fixedA = b.fade('fixed', 0.65);
  const rawA = b.fade('raw', 0.75);
  const sumA = b.fade('sum', 0.9);
  const rewA = b.fade('rewards', 1.1);
  const champA = b.fade('champion', 0.9);
  const qA = b.fade('question', 0.75);

  // Top register: fixed prompt x + unified unregularized objective (zero hand-stitched tex!).
  texWithGloss(g, '固定提示', 'x', 225, 118, 28, {
    align: 'left',
    glossColor: P.gloss,
    texColor: P.lightCyan,
    a: fixedA,
  });
  const objWrite = b.fade('raw', 1.6);
  g.tex(
    `\\max_{\\pi}\\; \\sum_{y}\\; \\textcolor{${P.cyan}}{\\pi(y \\mid x)}\\, \\textcolor{${P.gold}}{r(x, y)}`,
    960,
    124,
    42,
    'formula',
    {a: Math.min(1, rawA * 1.15), write: objWrite},
  );
  // Subtle gold underline accent beneath the sum as the speaker emphasizes each term.
  g.line([835, 162, 1185, 162], P.gold, 2.2, 0.7 * sumA);
  g.text('无 KL 惩罚', 1695, 118, 24, 'gloss', {align: 'right', color: P.gloss, a: rawA});

  // Clean coordinate stage kept strictly above y = 740 so bottom-center countdown zone is spotless.
  const baseY = 672;
  const topY = 238;
  g.line([248, baseY, 1672, baseY], P.white, 2, 0.92, false, true);
  g.line([248, baseY, 248, topY], P.white, 2, 0.9, true, true);
  for (let k = 1; k <= 4; k++) {
    const gy = mix(baseY, topY + 24, k / 4);
    g.line([254, gy, 1664, gy], P.axis, 1, 0.28, false, false, true);
  }

  // Legends using texWithGloss (zero raw ASCII math in g.text).
  g.gradRect([280, 206, 22, 14], P.gold, P.orange, {dir: 'y', line: P.gold, st: 0.8, a: 0.9, main: false});
  texWithGloss(g, '奖励', 'r(x, y)', 316, 213, 24, {
    align: 'left',
    glossColor: P.gloss,
    texColor: P.gold,
    a: 0.95,
  });
  g.gradRect([1430, 206, 22, 14], P.lightCyan, P.blue, {dir: 'y', line: P.cyan, st: 0.8, a: 0.9, main: false});
  texWithGloss(g, '策略概率', '\\pi(y \\mid x)', 1466, 213, 24, {
    align: 'left',
    glossColor: P.gloss,
    texColor: P.cyan,
    a: 0.95,
  });

  // Champion height dashed comparison rail.
  const champTop = baseY - 340 * SCORES[3];
  g.line([254, champTop, 1640, champTop], P.gold, 1.5, 0.55 * champA, false, false, true);

  // Five candidate slots with luminous adjacent-hue gradient bars.
  SLOTS.forEach((cx, i) => {
    const rh = 340 * SCORES[i] * (0.28 + 0.72 * rewA);
    const ph = 390 * DISPERSED[i];
    const rTop = baseY - rh;
    const pTop = baseY - ph;
    const isChamp = i === 3;

    // Reward bar (gold -> orange).
    g.gradRect([cx - 56, rTop, 42, rh], P.gold, P.orange, {
      dir: 'y',
      line: isChamp ? P.white : P.gold,
      st: isChamp ? 1.8 : 1.1,
      a: 0.32 + 0.62 * rewA,
      main: true,
    });

    // Policy probability bar (lightCyan -> blue).
    g.gradRect([cx + 12, pTop, 42, ph], P.lightCyan, P.blue, {
      dir: 'y',
      line: P.cyan,
      st: 1.2,
      a: 0.88,
      main: true,
    });

    // Subtle upward/downward dashed probes hinting at unknown optimal redistribution.
    if (qA > 0) {
      const tipY = isChamp ? pTop - 135 * qA : pTop - 42 * qA;
      g.line([cx + 33, pTop - 8, cx + 33, tipY], isChamp ? P.gold : P.gloss, 2, 0.68 * qA, true, false, true);
    }

    if (isChamp) {
      g.dot(cx - 35, rTop - 16, 8, P.gold, champA, false, 7);
    }
  });

  // Direct g.tex calls for candidate symbols (zero [TEX-RAW] array literals).
  g.tex('y_{1}', SLOTS[0], 714, 30, 'formula', {color: P.white});
  g.tex('y_{2}', SLOTS[1], 714, 30, 'formula', {color: P.white});
  g.tex('y_{3}', SLOTS[2], 714, 30, 'formula', {color: P.white});
  g.tex('y^{\\star}', SLOTS[3], 714, 32, 'formula', {color: P.gold});
  g.tex('y_{5}', SLOTS[4], 714, 30, 'formula', {color: P.white});

  // Clean question mark accent in the upper-right open space (well away from (960, 843)).
  g.text('?', 1618, 315, 76, 'question', {font: 'math', color: P.gold, a: qA});
}

// Scene 4: a_point_mass_can_win — Expressive 3D Probability Surface Collapsing onto Point Mass y★.
export function pointMass(g: Stage, b: Clock) {
  const collapse = b.fade('collapse', 1.4);
  const massA = b.fade('mass', 0.7);
  const zeroA = b.fade('zero', 0.75);
  const tieEnter = b.fade('tie', 0.9);
  const splitEnter = b.fade('split', 1.0);
  const refA = b.fade('reference', 0.85);
  const restore = b.fade('restore', 1.05);
  const warnA = b.fade('warning', 0.85);

  const tieActive = tieEnter * (1 - restore);
  const splitActive = splitEnter * (1 - restore);
  const refActive = refA * (1 - restore * 0.65);

  const prog = clamp(b.frame / Math.max(1, b.row.frames));
  const yaw = mix(-0.56, -0.40, ease(prog));
  const pitch = mix(0.42, 0.38, ease(prog));
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 5.7,
    cx: 960,
    cy: 392,
    scale: 1360,
    target: [0, 0, 0.44],
  });

  // 3D base probability domain & axes (main apparatus).
  drawGrid3D(g, cam, {
    xRange: [-1.85, 1.85],
    yRange: [-1.05, 1.05],
    z: 0,
    stepX: 0.74,
    stepY: 0.525,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.28,
    borderAlpha: 0.78,
    st: 1.2,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.85, 1.85],
    yRange: [-1.05, 1.05],
    zRange: [0, 1.62],
    origin: [-1.85, -1.05, 0],
    ticks: 4,
    color: P.white,
    a: 0.88,
    st: 2.0,
    main: true,
  });

  // Coordinates of champion y★ and tied rival y₂ in 3D response space.
  const yStar: readonly [number, number] = [0.78, 0.14];
  const yTwo: readonly [number, number] = [-0.70, -0.14];

  // Broad diverse baseline vanishes smoothly as collapse -> 1.
  const diverseBg = (u: number, v: number) =>
    0.38 * Math.exp(-((u + 0.78) ** 2) / 0.30 - ((v - 0.18) ** 2) / 0.26) +
    0.44 * Math.exp(-(u ** 2) / 0.36 - ((v + 0.12) ** 2) / 0.28) +
    0.40 * Math.exp(-((u - 0.78) ** 2) / 0.28 - ((v - 0.14) ** 2) / 0.24);

  // Spike sharpness increases smoothly as collapse progresses and tightens further at warning.
  const sigma = mix(0.36, 0.155, collapse) * mix(1, 0.86, warnA);
  const wStar = mix(0.25, 1.0, collapse) - 0.45 * splitActive;
  const wTwo = 0.45 * splitActive;
  const peakH = mix(0.76, 1.56, collapse);

  const policy3D = (u: number, v: number) => {
    const bg = (1 - collapse) * diverseBg(u, v);
    const sStar =
      wStar * peakH * Math.exp(-((u - yStar[0]) ** 2 + (v - yStar[1]) ** 2) / (2 * sigma * sigma));
    const sTwo =
      wTwo * peakH * Math.exp(-((u - yTwo[0]) ** 2 + (v - yTwo[1]) ** 2) / (2 * sigma * sigma));
    return bg + sStar + sTwo;
  };

  // Painter-sorted translucent 3D probability surface.
  drawSurface3D(g, cam, policy3D, [-1.62, 1.62], [-0.96, 0.96], {
    nu: 24,
    nv: 18,
    color: P.gold,
    color2: P.cyan,
    wireColor: P.lightCyan,
    wireSt: 0.65,
    a: 0.74,
    shadeStrength: 0.42,
    yMaxScreen: 865,
    main: false,
  });

  // Subtle ghost wireframe of the diverse generative distribution when contrasted at `reference`.
  if (refActive > 0) {
    const refSlice: Vec3[] = Array.from({length: 44}, (_, i) => {
      const u = mix(-1.48, 1.48, i / 43);
      return [u, -0.58, diverseBg(u, -0.58) * 1.15];
    });
    drawCurve3D(g, cam, refSlice, P.cyan, {st: 2.2, a: 0.62 * refActive, dashed: true});
  }

  // Twin-peak bridge arc when y_2 ties y★ for top reward.
  if (splitActive > 0.01) {
    const hStar = policy3D(yStar[0], yStar[1]);
    const hTwo = policy3D(yTwo[0], yTwo[1]);
    const bridge: Vec3[] = Array.from({length: 28}, (_, i) => {
      const t = i / 27;
      return [
        mix(yTwo[0], yStar[0], t),
        mix(yTwo[1], yStar[1], t),
        mix(hTwo, hStar, t) + 0.28 * Math.sin(Math.PI * t),
      ];
    });
    drawCurve3D(g, cam, bridge, P.gold, {st: 2.5, a: 0.85 * splitActive, dashed: true});
  }

  // Coral floor ring tightening around the lone point mass at `warning` (visual mode collapse, ZERO "Act 7" signpost!).
  if (warnA > 0) {
    const ring: Vec3[] = Array.from({length: 40}, (_, i) => {
      const ang = (2 * Math.PI * i) / 39;
      const rad = mix(0.55, 0.28, warnA);
      return [yStar[0] + rad * Math.cos(ang), yStar[1] + rad * Math.sin(ang), 0.02];
    });
    drawCurve3D(g, cam, ring, P.coral, {st: 2.8, a: 0.85 * warnA});
  }

  // Moving focal hero dot(s) at spike summit(s).
  const starPeakZ = policy3D(yStar[0], yStar[1]);
  const pStar = cam.project([yStar[0], yStar[1], starPeakZ]);
  if (pStar.visible) {
    g.dot(pStar.x, pStar.y, 9, P.gold, 0.96, false, 7);
    g.tex('y^{\\star}', pStar.x + 28, pStar.y - 12, 30, 'formula', {color: P.gold, align: 'left', a: massA});
  }
  if (splitActive > 0.02) {
    const twoPeakZ = policy3D(yTwo[0], yTwo[1]);
    const pTwo = cam.project([yTwo[0], yTwo[1], twoPeakZ]);
    if (pTwo.visible) {
      g.dot(pTwo.x, pTwo.y, 8, P.cyan, splitActive, false, 6);
      g.tex('y_{2}', pTwo.x - 24, pTwo.y - 12, 28, 'formula', {color: P.lightCyan, align: 'right', a: splitActive});
    }
  }

  // DISTINCT, NON-OVERLAPPING FORMULA REGISTERS (eliminates legacy same-coord overlap bug!).
  // Register 1 (Top-left): Point mass equation. Dims gently during tie rather than overlapping.
  const soloFocus = mix(1, 0.22, tieActive);
  g.tex(`\\textcolor{${P.gold}}{\\pi^{\\star}(y^{\\star} \\mid x) = 1}`, 185, 114, 38, 'formula', {
    align: 'left',
    a: massA * soloFocus,
    write: massA,
  });

  // Register 2 (Top-right): Zero mass on all other replies.
  g.tex('\\pi^{\\star}(y \\mid x) = 0 \\quad (y \\ne y^{\\star})', 1735, 114, 32, 'formula', {
    align: 'right',
    color: P.gloss,
    a: zeroA * soloFocus,
    write: zeroA,
  });

  // Register 3 (Dedicated upper-center band y=184): Tie-splitting condition ONLY during tie->restore.
  g.tex(
    `r(y_{2}) = r(y^{\\star}) \\;\\Longrightarrow\\; \\textcolor{${P.cyan}}{\\pi(y_{2} \\mid x)} + \\textcolor{${P.gold}}{\\pi(y^{\\star} \\mid x)} = 1`,
    960,
    186,
    30,
    'formula',
    {a: tieActive},
  );

  // Clean bottom-right conceptual anchor at warning (ZERO "Act 7" signpost!).
  g.line([1495, 816, 1525, 816], P.coral, 4, warnA);
  g.text('单点坍缩', 1540, 816, 28, 'anchor', {align: 'left', color: P.coral, a: warnA});
  g.text('失去多样性', 1682, 816, 24, 'gloss', {align: 'left', color: P.gloss, a: warnA});
}
