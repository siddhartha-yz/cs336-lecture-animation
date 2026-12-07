import {mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {caption, line, splitHandoff, type Painter} from './geometry';

// Complete single-call LaTeX equations (ZERO fragmentation, ZERO manual fraction bars).
const closedFormPaper =
  `\\textcolor{${P.green}}{\\pi^*(y \\mid x)} = \\frac{1}{\\textcolor{${P.magenta}}{Z(x)}}\\,` +
  `\\textcolor{${P.blue}}{\\pi_{\\text{ref}}(y \\mid x)}\\,\\exp\\!\\left(\\frac{\\textcolor{${P.coral}}{r(x, y)}}{\\beta}\\right)`;

const closedFormDark =
  `\\textcolor{${P.green}}{\\pi^*(y \\mid x)} = \\frac{1}{\\textcolor{${P.purple}}{Z(x)}}\\,` +
  `\\textcolor{${P.cyan}}{\\pi_{\\text{ref}}(y \\mid x)}\\,\\exp\\!\\left(\\frac{\\textcolor{${P.gold}}{r(x, y)}}{\\beta}\\right)`;

const logRatioDark =
  `\\log \\frac{\\textcolor{${P.green}}{\\pi^*(y \\mid x)}}{\\textcolor{${P.cyan}}{\\pi_{\\text{ref}}(y \\mid x)}} = ` +
  `\\frac{\\textcolor{${P.gold}}{r(x, y)}}{\\beta} - \\log \\textcolor{${P.purple}}{Z(x)}`;

const impliedRewardDark =
  `\\textcolor{${P.gold}}{r(x, y)} = \\textcolor{${P.cyan}}{\\beta}\\log \\frac{\\textcolor{${P.green}}{\\pi^*(y \\mid x)}}{\\textcolor{${P.lightCyan}}{\\pi_{\\text{ref}}(y \\mid x)}}` +
  ` + \\textcolor{${P.purple}}{\\beta\\log Z(x)}`;

export const tilt: Painter = (g, b) => {
  const page = b.fade('open', 0.9);
  const ink = P.bg;
  const rewriteHO = splitHandoff(b, 'rewrite', 0.38, 0.48, 4);
  const optimum = b.fade('optimum', 0.9);
  const closedHO = splitHandoff(b, 'closed', 0.38, 0.48, 4);
  const tilted = b.fade('tilt', 1.85);
  const norm = b.fade('normalize', 1.15);
  const normHO = splitHandoff(b, 'normalize', 0.36, 0.44, 4);

  // Warm paper card (high-contrast dark P.bg ink + saturated P.blue / P.green / P.coral / P.purple ONLY)
  g.paper([130, 86, 1660, 744], page);

  // Left histogram header
  g.tex(`\\textcolor{${P.blue}}{\\pi_{\\text{ref}}(y \\mid x)}`, 495, 164, 36, 'formula', {
    color: ink,
    a: page,
  });

  // Right histogram header — ZERO overlap via clean sequential handoff at 'normalize'
  g.tex(`\\pi_{\\text{ref}}(y \\mid x)\\,\\exp(r/\\beta)`, 1425, 164, 32, 'formula', {
    color: ink,
    a: page * normHO.out,
  });
  g.tex(`\\textcolor{${P.green}}{\\pi^*(y \\mid x)}`, 1425, 164, 36, 'formula', {
    color: ink,
    a: page * normHO.in,
  });

  // Paired luminous histograms on identical scale and baseline y = 442
  const base = [0.13, 0.27, 0.22, 0.17, 0.13, 0.08];
  const reward = [-0.87, -0.54, -0.13, 0.47, 0.89, 1.24];
  const mass = base.map((p, i) => p * Math.exp(tilted * reward[i]));
  const z = mass.reduce((acc, p) => acc + p, 0);
  const baseY = 442;
  const hScale = 640;

  for (const [k, left] of [240, 1170].entries()) {
    line(g, left - 20, baseY, left + 528, baseY, ink, 2, page, false, true);
    for (let i = 0; i < base.length; i++) {
      const x = left + i * 88;
      const refH = base[i] * hScale;
      const h = k ? (hScale * mass[i]) / mix(1, z, norm) : refH;
      const barA = page * (k ? 0.55 + 0.42 * closedHO.in : 0.9);
      g.gradRect([x, baseY - h, 58, h], k ? P.green : P.blue, k ? P.blue : P.cyan, {
        dir: 'y',
        line: ink,
        st: 1.4,
        a: barA,
        main: true,
      });
      if (k) {
        line(g, x - 4, baseY - refH, x + 62, baseY - refH, ink, 2, page * (0.35 + 0.45 * tilted), false, false, true);
      }
    }
  }

  // Smooth central exponential-tilt transformation bridge between histograms
  g.poly(
    [
      [785, 310],
      [1135, 286],
      [1135, 384],
      [785, 360],
    ],
    {fill: P.blue, fill2: P.green, fillAlpha: 0.14 * page, a: 1, main: false},
  );
  g.bezier([785, 335], [900, 335], [1020, 335], [1132, 335], ink, {
    st: 2.6,
    a: page,
    arrow: true,
    main: true,
  });
  g.tex(`\\times\\,\\exp\\!\\left(\\frac{\\textcolor{${P.coral}}{r}}{\\beta}\\right)`, 960, 268, 28, 'formula', {
    color: ink,
    a: page,
  });
  g.tex(`/\\,\\textcolor{${P.magenta}}{Z(x)}`, 960, 396, 28, 'formula', {
    color: ink,
    a: page * norm,
  });

  // Crisp divider above 2-tier derivation panel
  line(g, 200, 488, 1720, 488, ink, 1.2, 0.45 * page, false, true);

  // TIER 1 (y = 558): Objective -> Rewritten KL Identity (ZERO overlap via splitHandoff)
  g.tex(
    `\\max_{\\pi}\\;\\mathbb{E}_{\\pi}[\\textcolor{${P.coral}}{r(x, y)}] - \\beta\\,\\operatorname{KL}\\!\\left(\\pi \\parallel \\textcolor{${P.blue}}{\\pi_{\\text{ref}}}\\right)`,
    960,
    558,
    36,
    'formula',
    {color: ink, a: page * rewriteHO.out},
  );
  g.tex(
    `\\max_{\\pi}\\;\\Big(\\textcolor{${P.magenta}}{\\beta\\log Z(x)} - \\beta\\,\\operatorname{KL}\\!\\left(\\pi \\parallel \\textcolor{${P.green}}{\\pi^*}\\right)\\Big)`,
    960,
    558,
    36,
    'formula',
    {color: ink, a: page * rewriteHO.in, write: rewriteHO.in},
  );

  // TIER 2 (y = 696): Unique KL minimum -> Hero Closed-Form Exponential Tilt (ZERO overlap via splitHandoff)
  g.tex(
    `\\operatorname{KL}\\!\\left(\\pi \\parallel \\textcolor{${P.green}}{\\pi^*}\\right) = 0 \\iff \\pi = \\textcolor{${P.green}}{\\pi^*}`,
    960,
    696,
    34,
    'formula',
    {color: ink, a: page * optimum * closedHO.out, write: optimum},
  );
  g.tex(closedFormPaper, 960, 696, 36, 'formula', {
    color: ink,
    a: page * closedHO.in,
    write: closedHO.in,
  });

  g.text('Rafailov et al., 2023 (Eqs. 3-5)', 1742, 796, 21, 'source', {
    color: ink,
    font: 'math',
    align: 'right',
    a: page,
  });
};

export const inverse: Painter = (g, b) => {
  const lift = b.fade('open', 1.25);
  const eq = b.fade('equation', 0.9);
  const log = b.fade('log', 1.15);
  const isolate = b.fade('isolate', 1.25);
  const reward = b.fade('reward', 1.0);
  const offset = b.fade('offset', 1.0);
  const latent = b.fade('latent', 1.05);
  const cancel = b.fade('cancel', 1.0);

  // Side marginal paired distribution columns (grounding the algebra visually, zero clutter)
  const base = [0.13, 0.27, 0.22, 0.17, 0.13, 0.08];
  const rw = [-0.87, -0.54, -0.13, 0.47, 0.89, 1.24];
  const tilted = base.map((p, i) => p * Math.exp(rw[i]));
  const z = tilted.reduce((acc, v) => acc + v, 0);
  const normTilted = tilted.map(v => v / z);

  // Left margin: frozen reference pi_ref vertical bars
  const sideA = 0.55 * lift;
  line(g, 118, 220, 118, 668, P.axis, 1.6, sideA, false, true);
  for (let i = 0; i < 6; i++) {
    const y = 248 + i * 68;
    const w = base[i] * 420;
    g.gradRect([120, y, w, 40], P.blue, P.cyan, {
      dir: 'x',
      line: P.lightCyan,
      st: 1,
      a: sideA,
      main: true,
    });
  }
  g.tex(`\\textcolor{${P.cyan}}{\\pi_{\\text{ref}}}`, 176, 704, 30, 'formula', {color: P.white, a: sideA});

  // Right margin: optimal policy pi* vertical bars
  line(g, 1802, 220, 1802, 668, P.axis, 1.6, sideA, false, true);
  for (let i = 0; i < 6; i++) {
    const y = 248 + i * 68;
    const w = normTilted[i] * 420;
    g.gradRect([1800 - w, y, w, 40], P.cyan, P.green, {
      dir: 'x',
      line: P.green,
      st: 1,
      a: sideA,
      main: true,
    });
  }
  g.tex(`\\textcolor{${P.green}}{\\pi^*}`, 1744, 704, 30, 'formula', {color: P.white, a: sideA});

  // STEP 1 (y = 166): Complete closed-form exponential tilt equation carried cleanly from previous scene
  const step1A = Math.max(0.38, 1 - 0.55 * log) * Math.max(0.55, lift);
  g.tex(closedFormDark, 960, mix(210, 162, eq), 36, 'formula', {
    color: P.white,
    a: step1A,
  });

  // Connector 1 -> 2: Take logarithms on both sides
  g.bezier([960, 232], [960, 260], [960, 282], [960, 308], P.gold, {
    st: 2.8,
    a: log,
    t: log,
    arrow: true,
    main: true,
  });
  caption(g, '两边取对数', 1054, 270, 24, log, P.gold, 'left');

  // STEP 2 (y = 376): Complete log-ratio equation (SINGLE g.tex call, zero fragments!)
  const step2A = log * mix(1, 0.48, isolate);
  g.tex(logRatioDark, 960, 376, 38, 'formula', {
    color: P.white,
    a: step2A,
    write: log,
  });

  // Connector 2 -> 3: Solve backward for r(x, y)
  g.bezier([960, 448], [960, 474], [960, 496], [960, 520], P.cyan, {
    st: 2.8,
    a: isolate,
    t: isolate,
    arrow: true,
    main: true,
  });
  caption(g, '反解奖励函数', 1054, 484, 24, isolate, P.cyan, 'left');

  // Hero moving accent dot gliding down the derivation spine on log -> isolate
  const spineY = mix(232, 520, 0.5 * log + 0.5 * isolate);
  g.dot(960, spineY, 7.5, P.gold, Math.sin(Math.PI * (0.5 * log + 0.5 * isolate)), true, 7);

  // STEP 3 (y = 602): Hero Implied Reward Identity framed by sleek open architectural rails (NO g.glass!)
  const heroA = Math.max(isolate, reward);
  line(g, 330, 530, 1590, 530, P.cyan, 1.8, 0.72 * heroA, false, true);
  line(g, 330, 676, 1590, 676, P.cyan, 1.8, 0.72 * heroA, false, true);
  g.tex(impliedRewardDark, 960, 602, 42, 'formula', {
    color: P.white,
    a: heroA,
    write: isolate,
  });

  // Clean bracket callouts laser-aligned under the exact two right-hand terms
  // Left term: beta log(pi* / pi_ref) -> implied reward
  g.path(
    [
      [785, 692],
      [785, 728],
      [1075, 728],
      [1075, 692],
    ],
    P.cyan,
    2.4,
    latent,
    true,
  );
  caption(g, '策略隐含的奖励', 930, 774, 28, latent, P.cyan);
  g.tex(`\\pi_\\theta \\;\\Longrightarrow\\; r_\\theta(x, y)`, 930, 826, 28, 'formula', {
    color: P.lightCyan,
    a: latent,
  });

  // Right term: + beta log Z(x) -> prompt-only partition offset
  g.path(
    [
      [1116, 692],
      [1116, 728],
      [1308, 728],
      [1308, 692],
    ],
    P.purple,
    2.4,
    Math.max(offset * 0.65, cancel),
    true,
  );
  caption(g, '仅依赖提示', 1212, 774, 28, Math.max(offset * 0.65, cancel), P.purple);
  g.tex(`x\\;\\text{only}`, 1212, 826, 28, 'formula', {
    color: P.purple,
    a: cancel,
  });
};
