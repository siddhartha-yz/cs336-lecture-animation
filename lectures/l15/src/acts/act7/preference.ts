import {Stage, Clock, P, on, between, mix, trace, type Point} from './geometry';

export function cancel(g: Stage, b: Clock) {
  const open = on(b, 'open', 40);
  const partition = on(b, 'partition', 42);
  const sum = on(b, 'sum', 38);
  const pair = on(b, 'pair', 42);
  const winner = on(b, 'winner', 36);
  const loser = on(b, 'loser', 36);
  const subtract = between(b, 'subtract', 'collide');
  const burst = between(b, 'collide', 'zero');
  const finalGap = on(b, 'collide', 52);

  // Top shared prompt node x: pure typographic anchor with subtle framing bar.
  g.text('同一提示', 960, 88, 24, 'anchor', {color: P.gloss, a: open});
  g.tex(`\\textcolor{${P.cyan}}{x}`, 960, 134, 46, 'formula', {color: P.cyan, a: open});
  g.gradRect([880, 166, 160, 3], P.cyan, P.blue, {line: P.cyan, st: 0, a: open, main: true});

  // Luminous branching ribbons & curved stems from shared prompt x to y_w and y_l.
  g.zoomRibbon([932, 960, 174], [470, 550, 294], P.green, {
    fill2: P.cyan,
    line: P.green,
    st: 1.5,
    a: 0.55 + 0.45 * winner,
    fillAlpha: 0.14,
    t: open,
  });
  g.zoomRibbon([960, 988, 174], [1370, 1450, 294], P.coral, {
    fill2: P.orange,
    line: P.coral,
    st: 1.5,
    a: 0.55 + 0.45 * loser,
    fillAlpha: 0.14,
    t: open,
  });
  g.bezier([946, 172], [946, 236], [510, 224], [510, 296], P.green, {
    st: 2.5,
    a: 0.72 + 0.28 * winner,
    t: open,
    arrow: true,
  });
  g.bezier([974, 172], [974, 236], [1410, 224], [1410, 296], P.coral, {
    st: 2.5,
    a: 0.72 + 0.28 * loser,
    t: open,
    arrow: true,
  });

  // Winner & Loser implied-reward branches (thin luminous accent rails, no glass boxes).
  const winAlpha = 0.62 + 0.38 * winner;
  const loseAlpha = 0.62 + 0.38 * loser;

  g.text('胜出回答', 510, 326, 26, 'anchor', {color: P.green, a: 0.45 + 0.55 * pair});
  g.gradRect([200, 354, 620, 4], P.green, P.cyan, {line: P.green, st: 0, a: winAlpha, main: true});
  g.tex(`r(x, \\textcolor{${P.green}}{y_w}) = \\beta\\log\\frac{\\textcolor{${P.green}}{\\pi_\\theta(y_w \\mid x)}}{\\textcolor{${P.lightCyan}}{\\pi_{\\text{ref}}(y_w \\mid x)}}`, 510, 420, 33, 'formula', {color: P.white, a: winAlpha});
  g.gradRect([200, 486, 620, 2], P.green, P.blue, {line: P.green, st: 0, a: 0.45 * winAlpha, main: true});

  g.text('落败回答', 1410, 326, 26, 'anchor', {color: P.coral, a: 0.45 + 0.55 * pair});
  g.gradRect([1100, 354, 620, 4], P.coral, P.orange, {line: P.coral, st: 0, a: loseAlpha, main: true});
  g.tex(`r(x, \\textcolor{${P.coral}}{y_l}) = \\beta\\log\\frac{\\textcolor{${P.coral}}{\\pi_\\theta(y_l \\mid x)}}{\\textcolor{${P.lightCyan}}{\\pi_{\\text{ref}}(y_l \\mid x)}}`, 1410, 420, 33, 'formula', {color: P.white, a: loseAlpha});
  g.gradRect([1100, 486, 620, 2], P.coral, P.orange, {line: P.coral, st: 0, a: 0.45 * loseAlpha, main: true});

  // Central subtraction operator between the two implied rewards.
  g.tex('-', 960, 420, 62, 'formula', {color: P.gold, a: 0.28 + 0.72 * on(b, 'subtract', 36)});

  // Identical intractable offset plates (+ beta log Z(x)) glide inward and annihilate.
  const offsetVis = partition * (1 - burst);
  for (const side of [0, 1]) {
    const startX = side === 0 ? 510 : 1410;
    const bx = mix(startX, 960, subtract);
    const by = 576;
    const tetherA = offsetVis * (1 - subtract);
    g.line([startX, 492, startX, 532], P.purple, 1.8, tetherA, false, true, true);
    g.gradRect([bx - 134, by - 36, 268, 72], P.purple, P.magenta, {
      dir: 'x',
      line: P.purple,
      st: 1.5,
      a: offsetVis * (0.28 - 0.14 * subtract),
      main: true,
    });
    g.gradRect([bx - 134, by + 33, 268, 4], P.purple, P.magenta, {
      dir: 'x',
      line: P.purple,
      st: 0,
      a: offsetVis * (1 - 0.35 * subtract),
      main: true,
    });
    g.tex(`+\\,\\textcolor{${P.purple}}{\\beta\\log Z(x)}`, bx, by, 34, 'formula', {color: P.white, a: offsetVis * (1 - subtract)});
  }

  // Golden annihilation burst when the two identical offsets collide.
  const dust = Math.sin(Math.PI * burst);
  if (dust > 0.005) {
    for (let i = 0; i < 18; i++) {
      const phi = (i * Math.PI * 2) / 18;
      const rad = (24 + 54 * burst) * (0.78 + 0.22 * (i % 3));
      g.dot(960 + rad * Math.cos(phi), 576 + rad * Math.sin(phi), 2.5 + (i % 3), P.gold, dust);
    }
    g.dot(960, 576, 8 * dust, P.gold, dust, false, 7);
    g.tex('= 0', 960, 576, 40, 'formula', {color: P.gold, a: dust});
  }

  // Sequential lower band (y = 744):
  // Phase 1 (sum .. pair): intractable partition sum Z(x), fading out completely before pair ends.
  const sumAlpha = sum * (1 - pair);
  if (sumAlpha > 0.005) {
    g.line([480, 682, 1440, 682], P.axis, 1.2, 0.55 * sumAlpha, false, true);
    g.tex(`\\textcolor{${P.purple}}{Z(x)} = \\sum_{y} \\textcolor{${P.lightCyan}}{\\pi_{\\text{ref}}(y \\mid x)}\\exp\\!\\left(\\frac{r(x, y)}{\\beta}\\right)`, 960, 748, 32, 'formula', {color: P.white, a: sumAlpha, write: on(b, 'sum', 44)});
  }

  // Phase 2 (collide .. end, >1200 frames after Phase 1 vanishes): surviving tractable margin!
  if (finalGap > 0.005) {
    g.gradRect([310, 680, 1300, 3], P.green, P.coral, {line: P.gold, st: 0, a: 0.7 * finalGap, main: true});
    g.tex(`r(x, \\textcolor{${P.green}}{y_w}) - r(x, \\textcolor{${P.coral}}{y_l}) = \\beta\\!\\left[\\log\\frac{\\textcolor{${P.green}}{\\pi_\\theta(y_w \\mid x)}}{\\textcolor{${P.lightCyan}}{\\pi_{\\text{ref}}(y_w \\mid x)}} - \\log\\frac{\\textcolor{${P.coral}}{\\pi_\\theta(y_l \\mid x)}}{\\textcolor{${P.lightCyan}}{\\pi_{\\text{ref}}(y_l \\mid x)}}\\right]`, 960, 752, 32, 'formula', {color: P.white, a: finalGap, write: on(b, 'collide', 52)});
    g.gradRect([310, 818, 1300, 3], P.green, P.coral, {line: P.gold, st: 0, a: 0.5 * finalGap, main: true});
  }
}

export function loss(g: Stage, b: Clock) {
  const open = on(b, 'open', 40);
  const shift = on(b, 'shift', 36);
  const margin = on(b, 'margin', 40);
  const obj = on(b, 'objective', 40);
  const data = on(b, 'offline', 40);
  const descent = on(b, 'descent', 44);

  // Tier 1 (y = 166): Log-probability shift h(y) with luminous vertical accent & no glass card.
  const t1A = 0.72 + 0.28 * shift;
  g.gradRect([240, 126, 6, 80], P.cyan, P.blue, {dir: 'y', line: P.cyan, st: 0, a: t1A, main: true});
  g.gradRect([246, 126, 1434, 80], P.cyan, P.blue, {dir: 'x', line: P.cyan, st: 0, a: 0.08 * t1A, main: true});
  g.tex(`\\textcolor{${P.cyan}}{h(y)} = \\log \\textcolor{${P.white}}{\\pi_\\theta(y \\mid x)} - \\log \\textcolor{${P.lightCyan}}{\\pi_{\\text{ref}}(y \\mid x)}`, 960, 166, 40, 'formula', {color: P.white, a: t1A, write: open});

  // Translucent zoomRibbon funnel from Tier 1 -> Tier 2.
  g.zoomRibbon([500, 1420, 212], [620, 1300, 298], P.cyan, {
    fill2: P.gold,
    line: P.cyan,
    st: 1.5,
    a: margin,
    fillAlpha: 0.14,
    t: margin,
  });

  // Tier 2 (y = 342): Scaled pairwise margin m.
  const t2A = 0.24 + 0.76 * margin;
  g.gradRect([420, 304, 6, 76], P.gold, P.orange, {dir: 'y', line: P.gold, st: 0, a: t2A, main: true});
  g.gradRect([426, 304, 1074, 76], P.gold, P.orange, {dir: 'x', line: P.gold, st: 0, a: 0.08 * t2A, main: true});
  g.tex(`\\textcolor{${P.gold}}{m} = \\beta\\,\\big[\\textcolor{${P.green}}{h(y_w)} - \\textcolor{${P.coral}}{h(y_l)}\\big]`, 960, 342, 42, 'formula', {color: P.white, a: t2A});

  // Translucent zoomRibbon funnel from Tier 2 -> Tier 3.
  g.zoomRibbon([620, 1300, 386], [680, 1240, 472], P.gold, {
    fill2: P.purple,
    line: P.gold,
    st: 1.5,
    a: obj,
    fillAlpha: 0.14,
    t: obj,
  });

  // Tier 3 (y = 520): Offline DPO binary cross-entropy loss.
  const t3A = 0.24 + 0.76 * obj;
  g.gradRect([540, 480, 6, 80], P.purple, P.magenta, {dir: 'y', line: P.purple, st: 0, a: t3A, main: true});
  g.gradRect([546, 480, 834, 80], P.purple, P.magenta, {dir: 'x', line: P.purple, st: 0, a: 0.10 * t3A, main: true});
  g.tex(`\\textcolor{${P.purple}}{\\mathcal{L}_{\\text{DPO}}} = -\\mathbb{E}\\big[\\log \\sigma(\\textcolor{${P.gold}}{m})\\big]`, 960, 520, 42, 'formula', {color: P.white, a: t3A});
  g.gradRect([540, 560, 840, 3], P.purple, P.magenta, {dir: 'x', line: P.purple, st: 0, a: 0.75 * t3A, main: true});

  // Bottom Stage (y = 660..826): Offline preference stream -> supervised descent vs eliminated RLHF parts.
  g.line([180, 632, 1740, 632], P.axis, 1.2, 0.5 * (0.35 + 0.65 * data), false, true);

  g.text('离线偏好对', 370, 678, 25, 'anchor', {color: P.gloss, a: data});
  for (let i = 0; i < 5; i++) {
    const px = 212 + i * 64;
    g.gradRect([px, 720, 46, 13], P.green, P.cyan, {line: P.white, st: 0.8, a: data, main: true});
    g.gradRect([px, 748, 46, 13], P.coral, P.orange, {line: P.white, st: 0.8, a: data, main: true});
  }

  g.bezier([542, 740], [600, 740], [620, 740], [684, 740], P.cyan, {
    st: 3,
    a: data,
    t: data,
    arrow: true,
  });

  g.text('监督梯度下降', 832, 740, 29, 'anchor', {color: P.white, a: data});
  g.gradRect([710, 768, 244, 3], P.green, P.cyan, {line: P.green, st: 0, a: descent, main: true});

  // Live gradient-step loop with a single glowing hero pulse dot.
  g.bezier([948, 774], [948, 822], [716, 822], [716, 774], P.green, {
    st: 2.2,
    a: descent,
    t: descent,
    arrow: true,
  });
  if (descent > 0.05) {
    const phase = ((b.frame - b.row.cues.descent) % 90) / 90;
    const u = Math.max(0, Math.min(1, phase));
    const dx = mix(948, 716, u);
    const dy = 774 + 38 * Math.sin(Math.PI * u);
    g.dot(dx, dy, 6.5, P.green, descent, true, 6);
  }

  // Eliminated RLHF components (smooth cross-out strike, zero box clutter).
  const eliminated: readonly [string, string, number][] = [
    ['奖励模型', 'reward', 1170],
    ['在线采样', 'rollout', 1410],
    ['价值网络', 'value', 1650],
  ];
  for (const [label, cue, x] of eliminated) {
    const strike = on(b, cue, 30);
    const a = data * (1 - 0.52 * strike);
    g.text(label, x, 740, 27, 'anchor', {color: P.gloss, a});
    g.line([x - 74, 764, x + 74, 764], P.axis, 1.5, data * 0.55, false, true);
    // Diagonal strike line extends smoothly from left to right.
    const x1 = mix(x - 66, x + 66, strike);
    const y1 = mix(764, 716, strike);
    g.line([x - 66, 764, x1, y1], P.coral, 2.8, strike, false, true);
  }
}

export function gradient(g: Stage, b: Clock) {
  const open = on(b, 'open', 40);
  const gradCue = on(b, 'gradient', 38);
  const push = on(b, 'push', 40);

  // Top unified color-coded DPO gradient equation (no glass box).
  g.tex(`\\nabla_\\theta \\mathcal{L}_{\\text{DPO}} = -\\textcolor{${P.gold}}{\\beta\\,\\sigma(-m)}\\Big[\\textcolor{${P.green}}{\\nabla_\\theta \\log \\pi_\\theta(y_w \\mid x)} - \\textcolor{${P.coral}}{\\nabla_\\theta \\log \\pi_\\theta(y_l \\mid x)}\\Big]`, 960, 136, 34, 'formula', {color: P.white, a: 0.72 + 0.28 * gradCue, write: open});
  g.gradRect([240, 192, 1440, 3], P.purple, P.cyan, {line: P.purple, st: 0, a: 0.72, main: true});

  // Coordinate system for the error-weighting curve beta * sigma(-m).
  const left = 240;
  const right = 1320;
  const base = 740;
  const height = 430;
  const weight = (m: number) => 1 / (1 + Math.exp(m));
  const at = (m: number): Point => [mix(left, right, (m + 5) / 10), base - height * weight(m)];

  // Luminous translucent envelope under the sigmoid curve.
  const envPts: Point[] = [[left, base]];
  for (let i = 0; i <= 48; i++) {
    envPts.push(at(-5 + (10 * i) / 48));
  }
  envPts.push([right, base]);
  g.poly(envPts, {fill: P.cyan, fill2: P.purple, fillAlpha: 0.16, a: open, main: false});

  // Axes & dashed landmarks.
  g.line([left, base, right + 54, base], P.gloss, 2.2, 1, true, true);
  g.line([left, base, left, base - height - 42], P.gloss, 2.2, 1, true, true);
  g.line([left, base - height / 2, at(0)[0], base - height / 2], P.axis, 1.5, 0.75, false, false, true);
  g.line([at(0)[0], base, at(0)[0], base - height / 2], P.axis, 1.5, 0.75, false, false, true);
  g.line([left, base - height, right, base - height], P.axis, 1.2, 0.35, false, false, true);

  g.tex('\\beta', 188, base - height, 32, 'formula', {color: P.white});
  g.tex('\\beta/2', 178, base - height / 2, 30, 'formula', {color: P.gloss});
  g.tex('0', 206, base, 28, 'formula', {color: P.gloss});
  g.tex('m', right + 84, base, 34, 'formula', {color: P.gold});

  // Sigmoid weight curve.
  trace(g, u => at(-5 + 10 * u), P.cyan, 1, 0.96, 5, false, 0, true);

  // Moving hero bead along m: positive (+3.8) -> tie (0) -> reversed (-3.6).
  const m = 3.8 - 3.8 * on(b, 'tie', 86) - 3.6 * on(b, 'reverse', 86);
  const [hx, hy] = at(m);
  const w = weight(m);
  g.line([hx, base, hx, hy], P.gold, 2, 0.85, false, true, true);
  g.dot(hx, hy, 12, P.gold, 1, true, 7);
  g.dot(hx, hy, 5.5, P.white, 1, false);

  // Bottom margin regime callouts aligned directly below their x coordinates.
  const yLbl = 808;
  g.tex('m \\gg 0', at(3.8)[0], yLbl, 29, 'formula', {color: P.cyan, a: 0.25 + 0.75 * on(b, 'positive', 36)});
  g.tex('m = 0', at(0)[0], yLbl, 29, 'formula', {color: P.gold, a: 0.25 + 0.75 * on(b, 'tie', 36)});
  g.tex('m < 0', at(-3.6)[0], yLbl, 29, 'formula', {color: P.coral, a: 0.25 + 0.75 * on(b, 'reverse', 36)});

  // Right-side dynamic push/pull gradient force columns driven live by weight(m).
  const cx = 1600;
  const fulcrumY = 525;
  const maxBar = 188;
  g.line([1455, fulcrumY, 1745, fulcrumY], P.axis, 2, push, false, true);
  g.text('更新推力', cx, 258, 26, 'anchor', {color: P.gloss, a: push});

  const barH = Math.max(8, maxBar * w);
  // Winner y_w pushed UP (green -> cyan).
  g.gradRect([1508, fulcrumY - barH, 52, barH], P.green, P.cyan, {
    dir: 'y',
    line: P.white,
    st: 1.2,
    a: push,
    main: true,
  });
  g.line([1534, fulcrumY - barH - 4, 1534, fulcrumY - barH - 36], P.green, 3.5, push, true, true);
  g.tex(`\\textcolor{${P.green}}{y_w}`, 1534, 768, 30, 'formula', {color: P.green, a: push});

  // Loser y_l pushed DOWN (coral -> orange).
  g.gradRect([1640, fulcrumY, 52, barH], P.coral, P.orange, {
    dir: 'y',
    line: P.white,
    st: 1.2,
    a: push,
    main: true,
  });
  g.line([1666, fulcrumY + barH + 4, 1666, fulcrumY + barH + 36], P.coral, 3.5, push, true, true);
  g.tex(`\\textcolor{${P.coral}}{y_l}`, 1666, 768, 30, 'formula', {color: P.coral, a: push});
}
