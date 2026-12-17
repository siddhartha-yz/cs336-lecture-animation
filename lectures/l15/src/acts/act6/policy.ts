import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  accentFrame,
  caption,
  curve,
  ellipse,
  evalBezier,
  line,
  type Painter,
  type Point,
} from './geometry';

export const bandit: Painter = (g, b) => {
  const prompt = b.fade('prompt', 0.85);
  const answer = b.fade('answer', 1.45);
  const pay = b.fade('reward', 1.25);
  const obsolete = b.fade('states', 0.95);
  const clean = b.fade('clean', 0.9);

  // Upper obsolete multi-step MDP state chain (dims and gets cleanly struck through on 'states').
  const mdpA = mix(0.62, 0.2, obsolete);
  for (let i = 0; i < 4; i++) {
    const cx = 595 + i * 242;
    const cy = 205;
    ellipse(g, cx, cy, 42, 34, P.gloss, 1.8, mdpA, true);
    g.tex(`s_${i}`, cx, cy, 30, 'formula', {color: P.white, a: mdpA});
    if (i < 3) {
      g.bezier(
        [cx + 46, cy],
        [cx + 96, cy - 26],
        [cx + 146, cy - 26],
        [cx + 196, cy],
        P.gloss,
        {st: 2, a: mdpA, arrow: true, main: false},
      );
    }
  }
  if (obsolete > 0) {
    line(
      g,
      525,
      258,
      mix(525, 1395, obsolete),
      mix(258, 152, obsolete),
      P.coral,
      3.5,
      obsolete,
      false,
      true,
    );
  }
  caption(g, '多步状态转移', 960, 294, 24, mdpA, P.gloss);

  // Hero contextual bandit pipeline: Prompt x -> Policy pi_theta(y|x) [token ribbon y] -> Scalar reward r(x,y)
  const xA = 0.55 + 0.45 * prompt;
  g.gradRect([175, 438, 185, 118], P.blue, P.cyan, {
    dir: 'y',
    line: P.lightCyan,
    st: 1.8,
    a: xA,
    main: true,
  });
  g.tex('x', 267.5, 497, 56, 'formula', {color: P.bg, a: xA});
  caption(g, '上下文提示', 267.5, 594, 24, xA, P.lightCyan);

  // Flowing tapered polygon + bezier guide from x to policy stage
  g.poly(
    [
      [362, 474],
      [512, 438],
      [512, 556],
      [362, 520],
    ],
    {fill: P.blue, fill2: P.cyan, fillAlpha: 0.2, a: xA, main: false},
  );
  g.bezier([364, 497], [420, 497], [456, 497], [510, 497], P.cyan, {
    st: 3,
    a: xA,
    arrow: true,
    main: true,
  });

  // Policy & single-action response ribbon (open architectural bracket rails, zero glass)
  const pLeft = 524;
  const pRight = 1304;
  const pA = 0.62 + 0.38 * answer;
  g.path(
    [
      [pLeft + 18, 388],
      [pLeft, 388],
      [pLeft, 608],
      [pLeft + 18, 608],
    ],
    P.cyan,
    2.5,
    pA,
    true,
  );
  g.path(
    [
      [pRight - 18, 388],
      [pRight, 388],
      [pRight, 608],
      [pRight - 18, 608],
    ],
    P.lightCyan,
    2.5,
    pA,
    true,
  );
  g.tex('\\pi_\\theta(y \\mid x)', 914, 444, 46, 'formula', {color: P.white, a: pA});

  // 12 sequential response token tiles unfolding smoothly left-to-right as a single action
  for (let i = 0; i < 12; i++) {
    const tx = 556 + i * 60.5;
    const tokReveal = ease((answer * 14 - i) / 2.2);
    const tileA = 0.16 + 0.78 * tokReveal;
    const h = mix(24, 46, tokReveal);
    g.gradRect([tx, 540 - h * 0.5, 48, h], i < 6 ? P.blue : P.cyan, i < 6 ? P.cyan : P.green, {
      dir: 'y',
      line: P.white,
      st: 1,
      a: tileA,
      main: true,
    });
  }

  // Response brace underneath
  g.path(
    [
      [556, 636],
      [556, 666],
      [1270, 666],
      [1270, 636],
    ],
    P.lightCyan,
    2,
    0.45 + 0.55 * answer,
    true,
  );
  g.tex('\\textcolor{' + P.cyan + '}{y}', 914, 718, 48, 'formula', {color: P.white, a: 0.45 + 0.55 * answer});
  caption(g, '整段回答（单步动作）', 914, 764, 24, 0.45 + 0.55 * answer, P.gloss);

  // Flowing reward link with single moving hero dot (restrained focal glow)
  const rP0: Point = [1310, 497];
  const rC1: Point = [1365, 497];
  const rC2: Point = [1415, 497];
  const rP1: Point = [1474, 497];
  g.bezier(rP0, rC1, rC2, rP1, P.purple, {
    st: 3.2,
    a: 0.35 + 0.65 * pay,
    arrow: true,
    main: true,
  });
  const [hx, hy] = evalBezier(rP0, rC1, rC2, rP1, pay);
  g.dot(hx, hy, 8, P.gold, Math.sin(Math.PI * pay), true, 7);

  // Scalar reward node
  const rA = 0.3 + 0.7 * pay;
  g.gradRect([1486, 438, 250, 118], P.purple, P.magenta, {
    dir: 'x',
    line: P.pink,
    st: 1.8,
    a: rA,
    main: true,
  });
  g.tex('r(x, y)', 1611, 497, 44, 'formula', {color: P.white, a: rA});
  caption(g, '标量奖励', 1611, 594, 24, rA, P.pink);

  // Bottom clean contextual-bandit summary identity
  g.tex(
    `\\textcolor{${P.lightCyan}}{x} \\;\\longrightarrow\\; \\textcolor{${P.cyan}}{y \\sim \\pi_\\theta(\\cdot \\mid x)} \\;\\longrightarrow\\; \\textcolor{${P.purple}}{r(x, y)}`,
    960,
    836,
    34,
    'formula',
    {color: P.white, a: clean, write: clean},
  );
};

export const preference: Painter = (g, b) => {
  const pair = b.fade('pair', 0.8);
  const win = b.fade('win', 1.6);
  const lose = b.fade('lose', 1.3);
  const curveA = b.fade('curve', 0.9);
  const prob = b.fade('probability', 1.6);
  const gap = b.fade('gap', 1.45);
  const loss = b.fade('loss', 1.1);

  // Left: pairwise score bars with luminous adjacent-hue gradRect + shaded Delta r band
  const left = 285;
  const unit = 112;
  const wScore = 2.0 + 1.35 * win + 0.55 * gap;
  const lScore = 2.0 - 0.78 * lose;
  const wEnd = left + wScore * unit;
  const lEnd = left + lScore * unit;

  g.tex('r(x, y)', 525, 168, 36, 'formula', {color: P.white, a: 0.85});
  line(g, left, 215, left, 560, P.axis, 2, 0.9, false, true);

  // Shaded vertical gap corridor between losing and winning score ends
  const gapA = 0.2 + 0.8 * pair;
  if (wEnd > lEnd + 4) {
    g.poly(
      [
        [lEnd, 248],
        [wEnd, 248],
        [wEnd, 542],
        [lEnd, 542],
      ],
      {fill: P.gold, fillAlpha: 0.12 * gapA, a: 1, main: false},
    );
  }

  // Winner bar
  g.tex(`\\textcolor{${P.green}}{y_w}`, 225, 290, 42, 'formula', {color: P.white});
  g.gradRect([left, 260, wScore * unit, 58], P.blue, P.green, {
    dir: 'x',
    line: P.white,
    st: 1.4,
    a: 0.92,
    main: true,
  });

  // Loser bar
  g.tex(`\\textcolor{${P.coral}}{y_l}`, 225, 428, 42, 'formula', {color: P.white});
  g.gradRect([left, 398, lScore * unit, 58], P.coral, P.orange, {
    dir: 'x',
    line: P.white,
    st: 1.4,
    a: 0.92,
    main: true,
  });

  // Caliper bracket measuring Delta r
  line(g, lEnd, 500, lEnd, 556, P.gold, 2.2, gapA, false, true);
  line(g, wEnd, 500, wEnd, 556, P.gold, 2.2, gapA, false, true);
  line(g, lEnd, 528, wEnd, 528, P.gold, 3.2, gapA, false, true);
  g.tex(`\\textcolor{${P.gold}}{\\Delta r}`, (lEnd + wEnd) * 0.5, 594, 38, 'formula', {
    color: P.white,
    a: gapA,
  });

  // Right: Bradley-Terry logistic sigmoid stage
  const xMin = 975;
  const xMax = 1715;
  const midX = 1345;
  const yBot = 576;
  const yTop = 212;
  const yMid = (yBot + yTop) * 0.5;
  const scaleX = 88;
  const logistic = (v: number) => 1 / (1 + Math.exp(-v));
  const sy = (v: number) => yBot - (yBot - yTop) * logistic(v);

  line(g, xMin, yBot, xMax, yBot, P.white, 2, 0.92, true, true);
  line(g, midX, yBot + 16, midX, yTop - 32, P.axis, 2, 0.92, true, true);
  line(g, xMin, yMid, xMax - 20, yMid, P.gloss, 1.2, 0.5, false, false, true);
  line(g, xMin, yTop, xMax - 20, yTop, P.axis, 1.2, 0.45, false, false, true);

  g.tex('\\frac{1}{2}', xMin - 32, yMid, 26, 'formula', {color: P.gloss});
  g.tex('1', xMin - 28, yTop, 26, 'formula', {color: P.gloss});
  g.tex('\\Delta r', xMax + 34, yBot, 32, 'formula', {color: P.white});
  g.tex(`P(y_w \\succ y_l \\mid x) = \\sigma(\\textcolor{${P.gold}}{\\Delta r})`, midX, 144, 34, 'formula', {
    color: P.white,
    a: 0.4 + 0.6 * curveA,
  });

  // Shaded area under the sigmoid curve
  const polyPts: Point[] = [[xMin, yBot]];
  for (let i = 0; i <= 56; i++) {
    const v = -4 + (8 * i) / 56;
    polyPts.push([midX + scaleX * v, sy(v)]);
  }
  polyPts.push([xMax - 18, yBot]);
  g.poly(polyPts, {
    fill: P.purple,
    fill2: P.magenta,
    fillAlpha: 0.16 * (0.45 + 0.55 * curveA),
    a: 1,
    main: false,
  });

  // Main Bradley-Terry sigmoid curve
  curve(
    g,
    t => {
      const v = -4 + 8 * t;
      return [midX + scaleX * v, sy(v)];
    },
    P.purple,
    4.5,
    0.45 + 0.55 * curveA,
    1,
    72,
    true,
  );

  // Moving hero dot on sigmoid mapped from Delta r
  const dVal = (wScore - lScore) * prob;
  const px = midX + scaleX * dVal;
  const py = sy(dVal);

  // Curved bezier bridge carrying Delta r from left caliper to right x-axis coordinate
  g.bezier(
    [(lEnd + wEnd) * 0.5, 528],
    [830, 528],
    [890, yBot + 42],
    [px, yBot + 4],
    P.gold,
    {st: 2.2, a: 0.55 * prob, dashed: true, arrow: true, main: false},
  );

  line(g, px, yBot, px, py, P.gold, 2, 0.85, false, false, true);
  line(g, midX, py, px, py, P.gold, 2, 0.65, false, false, true);
  g.dot(px, py, 9.5, P.gold, 1, true, 7);

  g.text('Stiennon et al., 2020', xMax, 632, 20, 'source', {
    color: P.gloss,
    align: 'right',
    a: 0.75,
  });

  // Clean horizontal separator and single complete binary cross-entropy loss equation
  line(g, 190, 682, 1730, 682, P.axis, 1.2, 0.75, false, true);
  g.tex(`\\mathcal{L}_{\\text{RM}} = -\\mathbb{E}\\!\\left[\\log \\sigma\\!\\left(\\textcolor{${P.green}}{r(x, y_w)} - \\textcolor{${P.coral}}{r(x, y_l)}\\right)\\right]`, 960, 766, 42, 'formula', {
    color: P.white,
    a: loss,
    write: loss,
  });
};

export const tether: Painter = (g, b) => {
  const climb = b.fade('climb', 3.0);
  const exploit = b.fade('exploit', 1.1);
  const noise = b.fade('noise', 0.8);
  const obj = b.fade('objective', 1.1);
  const penalty = b.fade('penalty', 1.9);
  const ret = b.fade('return', 2.2);
  const mixTerm = b.fade('mix', 0.9);
  const plain = b.fade('plain', 0.8);

  // Top complete InstructGPT Eq. 2 objective (single complete color-coded g.tex)
  g.tex(
    `\\max_{\\pi_\\theta}\\; \\mathbb{E}_{\\pi_\\theta}\\!\\left[\\textcolor{${P.purple}}{r_\\phi(x, y)} - \\textcolor{${P.gold}}{\\beta}\\,\\operatorname{KL}\\!\\left(\\textcolor{${P.cyan}}{\\pi_\\theta} \\parallel \\textcolor{${P.blue}}{\\pi_{\\text{SFT}}}\\right)\\right]`,
    960,
    126,
    38,
    'formula',
    {color: P.white, a: obj, write: obj},
  );

  // Optional pretraining mix term cleanly below (86px vertical clearance)
  const mixFade = mixTerm * mix(1, 0.42, plain);
  g.tex(
    `+\\;\\textcolor{${P.gloss}}{\\gamma}\\,\\mathbb{E}_{\\text{pretrain}}[\\log \\pi_\\theta(\\text{text})]`,
    870,
    208,
    28,
    'formula',
    {color: P.gloss, a: mixFade, write: mixTerm},
  );
  g.tex('\\gamma = 0', 1350, 208, 30, 'formula', {color: P.gold, a: plain, write: plain});

  // HERO 3D STAGE #1: 3D KL-Regularized Reward Landscape
  // Shows raw reward r_phi(u, v) with a deceptive reward-hacking cliff at high u,
  // smoothly morphing into r_phi(u, v) - beta * KL(pi_theta || pi_SFT) as penalty activates!
  const cam = makeCam3D({
    yaw: -0.48 + 0.12 * penalty,
    pitch: 0.34,
    dist: 5.6,
    cx: 960,
    cy: 515,
    scale: 1180,
    target: [0, 0, 0.45],
  });

  const uRef = -1.15;
  const vRef = 0;

  const rewardHeight = (u: number, v: number): number => {
    const safePeak = 0.72 * Math.exp(-((u + 0.05) ** 2 + v * v) / 1.35);
    const hackCliff = 1.05 * Math.exp(-((u - 1.48) ** 2 + (v - 0.12) ** 2) / 0.58);
    return 0.18 + safePeak + hackCliff;
  };
  const klBowl = (u: number, v: number): number => 0.21 * ((u - uRef) ** 2 + (v - vRef) ** 2);
  const surfaceZ = (u: number, v: number): number =>
    Math.max(0.02, rewardHeight(u, v) - penalty * klBowl(u, v));

  // Base 3D parameter grid and axes
  drawGrid3D(g, cam, {
    xRange: [-2.0, 2.0],
    yRange: [-1.3, 1.3],
    z: 0,
    stepX: 0.5,
    stepY: 0.433,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.24,
    borderAlpha: 0.65,
    st: 1.2,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-2.0, 2.0],
    yRange: [-1.3, 1.3],
    zRange: [0, 1.5],
    origin: [-2.0, -1.3, 0],
    ticks: 4,
    color: P.gloss,
    a: 0.72,
    st: 1.8,
    main: true,
  });

  // Translucent painter-sorted 3D objective surface
  drawSurface3D(g, cam, surfaceZ, [-1.95, 1.95], [-1.25, 1.25], {
    nu: 18,
    nv: 14,
    color: P.purple,
    color2: P.blue,
    wireColor: P.lightCyan,
    wireSt: 0.55,
    a: 0.74,
    shadeStrength: 0.52,
    zClip: [0.02, 1.65],
    yMaxScreen: 865,
    main: false,
  });

  // Highlight ridge curve along v = 0 on the 3D surface
  const ridgePts: Vec3[] = [];
  for (let i = 0; i <= 40; i++) {
    const u = mix(-1.95, 1.95, i / 40);
    ridgePts.push([u, 0, surfaceZ(u, 0) + 0.02]);
  }
  drawCurve3D(g, cam, ridgePts, P.lightCyan, {st: 2.2, a: 0.68, main: true});

  // Frozen reference anchor pi_SFT on the 3D plane + vertical pillar
  const refZ = surfaceZ(uRef, vRef);
  const pRefBase = cam.project([uRef, vRef, 0]);
  const pRefTop = cam.project([uRef, vRef, refZ + 0.03]);
  line(g, pRefBase.x, pRefBase.y, pRefTop.x, pRefTop.y, P.cyan, 4, 0.92, false, true);
  g.dot(pRefTop.x, pRefTop.y, 9, P.blue, 1, true);
  g.tex(`\\textcolor{${P.blue}}{\\pi_{\\text{SFT}}}`, pRefBase.x - 18, pRefBase.y + 44, 34, 'formula', {
    color: P.white,
  });

  // Live policy pi_theta climbs toward the reward-hacking cliff, then returns via the golden KL tether
  const uPol = -1.0 + 2.46 * climb - 1.48 * ret;
  const vPol = 0.12 * climb * (1 - ret);
  const zPol = surfaceZ(uPol, vPol);
  const pPol = cam.project([uPol, vPol, zPol + 0.04]);

  // 3D golden KL tether spring curve connecting pi_SFT to pi_theta
  const tetherPts: Vec3[] = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const uu = mix(uRef, uPol, t);
    const vv = mix(vRef, vPol, t);
    const sag = (1 - penalty * 0.78) * 0.24 * Math.sin(Math.PI * t);
    const zz = mix(refZ, zPol, t) + 0.06 - sag;
    tetherPts.push([uu, vv, Math.max(0.05, zz)]);
  }
  drawCurve3D(g, cam, tetherPts, P.gold, {st: 3.6, a: 0.48 + 0.52 * penalty, main: true});

  // Hero moving policy dot (restrained focal glow = 8)
  g.dot(pPol.x, pPol.y, 12, P.cyan, 1, true, 8);
  g.tex(`\\textcolor{${P.cyan}}{\\pi_\\theta}`, pPol.x, pPol.y - 46, 36, 'formula', {color: P.white});

  // Far-cliff reward-hacking zone label (fades in on exploit/noise, fades out cleanly on return)
  const pCliff = cam.project([1.48, 0.12, surfaceZ(1.48, 0.12) + 0.16]);
  const hackA = Math.max(exploit * 0.65, noise) * (1 - ret);
  ellipse(g, pCliff.x, pCliff.y + 18, 46, 26, P.coral, 2.5, hackA, false);
  caption(g, '奖励漏洞区（乱码）', Math.min(1680, pCliff.x + 25), Math.max(265, pCliff.y - 26), 24, hackA, P.coral);

  // Subtle surface equation tag at bottom-right
  const klTagA = penalty;
  g.tex(`-\\textcolor{${P.gold}}{\\beta}\\operatorname{KL}(\\pi_\\theta \\parallel \\pi_{\\text{SFT}})`, 1465, 815, 32, 'formula', {
    color: P.white,
    a: klTagA,
  });
  caption(g, 'KL 缰绳拉回安全区', 1465, 856, 23, ret, P.gold);
};

export const gradient: Painter = (g, b) => {
  const broken = b.fade('gap', 0.9);
  const toks = b.fade('tokens', 0.9);
  const bridge = b.fade('bridge', 1.15);
  const sum = b.fade('sum', 1.15);
  const sft = b.fade('sft', 1.0);
  const weight = b.fade('weight', 1.0);

  // Top left: continuous policy probability bars pi_theta(y|x)
  const heights = [48, 92, 146, 114, 74, 38];
  const barBaseY = 384;
  line(g, 185, barBaseY, 560, barBaseY, P.axis, 2, 0.9, false, true);
  for (let i = 0; i < heights.length; i++) {
    const h = heights[i];
    g.gradRect([206 + i * 56, barBaseY - h, 38, h], P.blue, P.cyan, {
      dir: 'y',
      line: P.lightCyan,
      st: 1.2,
      a: 0.9,
      main: true,
    });
  }
  g.tex(`\\textcolor{${P.cyan}}{\\pi_\\theta(y \\mid x)}`, 372, 424, 34, 'formula', {color: P.white});

  // Forward arrow into discrete sampling fracture
  line(g, 585, 315, 836, 315, P.white, 2.4, 0.92, true, true);
  g.path(
    [
      [898, 224],
      [874, 272],
      [918, 312],
      [876, 356],
      [900, 402],
    ],
    P.coral,
    4.5,
    0.45 + 0.55 * broken,
    true,
  );
  caption(g, '离散采样不可微', 896, 188, 24, 0.45 + 0.55 * broken, P.coral);

  line(g, 956, 315, 1086, 315, P.white, 2.4, 0.8, true, true);

  // Right: discrete sampled token cells y_1..y_4 (luminous gradRect, zero glass)
  for (let i = 0; i < 4; i++) {
    const nx = 1112 + i * 150;
    const cellA = 0.42 + 0.58 * toks;
    accentFrame(g, [nx, 268, 122, 94], P.cyan, P.lightCyan, cellA, true);
    g.tex(`y_${i + 1}`, nx + 64, 315, 36, 'formula', {color: P.white, a: cellA});
  }

  // Golden REINFORCE bypass bezier arching cleanly back from y_k over the fracture to pi_theta
  const bP0: Point = [1325, 256];
  const bC1: Point = [1180, 118];
  const bC2: Point = [620, 118];
  const bP1: Point = [375, 224];
  g.bezier(bP0, bC1, bC2, bP1, P.gold, {
    st: 3.4,
    a: bridge,
    t: bridge,
    arrow: true,
    main: true,
  });
  const [gx, gy] = evalBezier(bP0, bC1, bC2, bP1, bridge);
  g.dot(gx, gy, 8.5, P.gold, bridge * (1 - 0.35 * sft), true, 7);

  // Symmetric architectural rails framing the single complete color-coded REINFORCE identity
  line(g, 190, 472, 1730, 472, P.axis, 1.2, 0.72, false, true);
  line(g, 190, 624, 1730, 624, P.axis, 1.2, 0.58, false, true);
  g.tex(`\\nabla_\\theta \\mathbb{E}[\\textcolor{${P.gold}}{r}] = \\nabla_\\theta \\sum_y \\textcolor{${P.gold}}{r}\\,\\textcolor{${P.cyan}}{\\pi_\\theta} = \\mathbb{E}_{\\pi_\\theta}\\!\\left[\\textcolor{${P.gold}}{r}\\,\\nabla_\\theta \\log \\textcolor{${P.cyan}}{\\pi_\\theta(y \\mid x)}\\right]`, 960, 548, 38, 'formula', {
    color: P.white,
    a: sum,
    write: sum,
  });

  // Luminous vertical zoomRibbon connecting RHS of REINFORCE directly to the Reward-Weighted SFT term below
  g.zoomRibbon([970, 1345, 624], [1085, 1545, 706], P.gold, {
    fill2: P.cyan,
    line: P.gold,
    st: 1.5,
    a: sft,
    fillAlpha: 0.2,
    t: sft,
    main: false,
  });

  // Bottom Reward-Weighted SFT equivalence row
  const sftA = 0.2 + 0.8 * sft;
  caption(g, '标准 SFT', 440, 816, 25, sftA, P.gloss);
  g.tex(`\\nabla_\\theta \\log \\textcolor{${P.cyan}}{\\pi_\\theta(y \\mid x)}`, 440, 756, 38, 'formula', {
    color: P.white,
    a: sftA,
  });

  g.bezier([690, 756], [775, 756], [840, 756], [945, 756], P.gold, {
    st: 3.2,
    a: sft,
    arrow: true,
    main: true,
  });
  caption(g, '乘以奖励权重', 816, 724, 22, sftA * (0.35 + 0.65 * weight), P.gold);

  g.tex(
    `\\textcolor{${P.gold}}{r(x, y)} \\cdot \\nabla_\\theta \\log \\textcolor{${P.cyan}}{\\pi_\\theta(y \\mid x)}`,
    1315,
    756,
    38,
    'formula',
    {color: P.white, a: sftA},
  );
  caption(g, '自采样加权微调', 1315, 816, 25, sftA, P.gold);
};
