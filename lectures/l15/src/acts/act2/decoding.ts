import {clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  areaUnder,
  axes,
  cubicPoint,
  hairline,
  label,
  source,
  trace,
  type Curve,
  type Painter,
} from './drawing';

// Scene 8: the_colon_commits — Autoregressive Commitment Trap at "Reference:" + Softmax Collapse + Schulman RL Argument
export const colon: Painter = (g, b) => {
  const intro = b.intro(0.5);
  const tmpl = b.fade('template', 0.8);
  const refCue = b.fade('reference', 0.8);
  const col = b.fade('colon', 0.9);
  const auth = b.fade('author', 0.7);
  const yr = b.fade('year', 0.7);
  const tit = b.fade('title', 0.8);
  const mem = b.fade('memory', 0.9);
  const sch = b.fade('schulman', 0.9);
  const pol = b.fade('policy', 0.9);

  // TOP AUTOREGRESSIVE DECODER TAPE (x = 128..1792, y = 160..286, zero glass cards)
  label(g, 'Autoregressive Decoder Stream', 128, 118, 28, intro, 'left', P.white, 'math', 700);
  label(g, 'Template trigger  →  Reference:', 1792, 118, 24, refCue, 'right', P.gold, 'mono');
  hairline(g, 128, 144, 1792, 144, P.axis, 0.55 * intro, 1.4, false, true);

  // Token 0: prior context token
  g.rect([128, 178, 250, 102], P.blue, 1.6, 0.72 * intro, true);
  label(g, '…monopsony.', 253, 229, 27, 0.82 * intro, 'center', P.gloss, 'mono');

  // Token 1: "Reference:" — The commitment trigger (luminous orange->coral gradRect crossfade!)
  g.rect([398, 178, 336, 102], P.orange, 2.0, 0.45 * intro * (1 - col), true);
  g.gradRect([398, 178, 336, 102], P.orange, P.coral, {
    dir: 'x',
    line: P.gold,
    st: 2.2,
    a: 0.94 * col,
    main: true,
  });
  label(g, 'Reference:', 566, 229, 38, Math.max(0.45 * refCue, col), 'center', P.white, 'mono', 700);

  // Tokens 2..4: Forced fabricated continuation fields
  const forced: Array<{x: number; w: number; text: string; a: number; stroke: string}> = [
    {x: 754, w: 286, text: '[Author,', a: auth, stroke: P.purple},
    {x: 1060, w: 222, text: 'Year,', a: yr, stroke: P.purple},
    {x: 1302, w: 490, text: 'Fabricated Title]', a: tit, stroke: P.coral},
  ];
  forced.forEach(({x, w, text, a, stroke}) => {
    g.rect([x, 178, w, 102], stroke, 1.8, 0.25 * intro + 0.7 * a, true, a < 0.15);
    if (a > 0.02) {
      g.gradRect([x, 178, w, 6], stroke, P.coral, {dir: 'x', line: stroke, st: 0, a: 0.9 * a, main: false});
    }
    label(g, text, x + w / 2, 229, 31, a, 'center', P.white, 'mono');
  });

  // Smoothly advancing golden decoding cursor + hero glowing bead #1
  const cursorX =
    254 +
    312 * col +
    330 * auth +
    274 * yr +
    376 * tit;
  g.path(
    [
      [cursorX - 10, 312],
      [cursorX, 294],
      [cursorX + 10, 312],
    ],
    P.gold,
    2.8,
    tmpl,
  );
  g.dot(cursorX, 326, 6.5, P.gold, tmpl, true, 7);
  label(g, 'Next token', cursorX, 354, 21, tmpl, 'center', P.gold, 'mono');

  // MIDDLE STAGE: Conditional Probability LaTeX + Next-Token Softmax Distribution Collapse
  g.tex(`p_\\theta(\\textcolor{${P.coral}}{y_t} \\mid \\ldots, \\textcolor{${P.gold}}{\\text{Reference:}})`, 480, 462, 36, 'formula', {color: P.white, a: col, write: col});
  label(g, 'Committed to emit a citation', 480, 520, 24, col, 'center', P.coral);

  // Live next-token softmax bars (x = 960..1760): abstention shrinks near 0 after "Reference:"
  const sx = 975;
  const sw = 760;
  const softRows = [
    {tok: '"Smith & "', prob: mix(0.22, 0.44, col), c1: P.purple, c2: P.magenta, colTxt: P.pink},
    {tok: '"Chen (2019)"', prob: mix(0.18, 0.34, col), c1: P.orange, c2: P.coral, colTxt: P.coral},
    {tok: '"I don\'t know"', prob: mix(0.46, 0.03, col), c1: P.blue, c2: P.cyan, colTxt: P.lightCyan},
  ];
  label(g, 'Next-token distribution after "Reference:"', sx, 396, 22, col, 'left', P.gloss);
  softRows.forEach((row, i) => {
    const ry = 432 + i * 44;
    const barW = Math.max(8, row.prob * (sw - 220));
    label(g, row.tok, sx, ry + 11, 21, col, 'left', row.colTxt, 'mono');
    g.gradRect([sx + 195, ry, barW, 22], row.c1, row.c2, {dir: 'x', line: row.c2, st: 1, a: 0.9 * col, main: true});
    label(g, `${Math.round(row.prob * 100)}%`, sx + 210 + barW, ry + 11, 20, col, 'left', P.gloss, 'mono');
  });

  // BOTTOM CAUSAL CONTRAST: Empty Weights vs Schulman's Policy-Dependent RL (open architectural lines)
  hairline(g, 128, 608, 1792, 608, P.axis, 0.45 * Math.max(0.4, mem), 1.2);

  // Left: Pretraining Memory
  g.gradRect([128, 642, 6, 136], P.coral, P.orange, {dir: 'y', line: P.coral, st: 0, a: 0.92 * mem, main: true});
  label(g, 'Pretraining Memory', 158, 668, 30, Math.max(0.45, mem), 'left', P.white, 'math', 700);
  label(g, 'Zero real paper stored for this topic', 158, 718, 25, mem, 'left', P.coral);
  label(g, 'External SFT script still forces a guess', 158, 758, 23, mem, 'left', P.gloss);

  // Connecting Arrow -> Schulman RL
  g.bezier([812, 710], [888, 710], [932, 710], [1008, 710], P.gold, {st: 3.0, a: sch, t: sch, arrow: true, main: true});

  // Right: Schulman's Argument
  g.gradRect([1042, 642, 6, 136], P.green, P.cyan, {dir: 'y', line: P.green, st: 0, a: 0.95 * sch, main: true});
  label(g, 'Knowing What You Know', 1072, 668, 30, sch, 'left', P.white, 'math', 700);
  label(g, 'Feedback must depend on the model\'s own policy', 1072, 718, 25, pol, 'left', P.green);
  label(g, 'Policy-dependent calibration  →  RL', 1072, 758, 25, pol, 'left', P.gold, 'math', 700);

  source(g, 'John Schulman, 2023', sch);
};

// Scene 9: tail_knowledge_has_no_cutoff — Continuous Heavy-Tail Knowledge Curve + Wikipedia Length Proxy
export const longTail: Painter = (g, b) => {
  const intro = b.intro(0.5);
  const boundary = b.fade('boundary', 1.1);
  const cutoff = b.fade('cutoff', 0.9);
  const proxy = b.fade('proxy', 0.9);
  const article = b.fade('article', 0.9);
  const rare = b.fade('rare', 1.4);

  const x0 = 188;
  const baseY = 678;
  const w = 1540;
  const h = 445;

  axes(g, x0, baseY, w + 18, h + 18, 0.88 * intro);
  label(g, 'Wikipedia article length  (popularity proxy)', x0, 174, 30, Math.max(0.55 * intro, proxy), 'left', P.lightCyan, 'math', 700);
  label(g, '维基词条篇幅长度', x0, 210, 23, article, 'left', P.gloss);
  label(g, 'Popular head  常见知识', x0 + 16, baseY + 42, 26, intro, 'left', P.cyan);
  label(g, 'Rare long tail  冷门长尾', x0 + w, baseY + 42, 26, intro, 'right', P.coral);

  const profile: Curve = (t) => [x0 + 18 + (w - 30) * t, baseY - 18 - (h - 46) / Math.pow(1 + 10.5 * t, 1.28)];

  // 36 slender luminous gradient ribbons smoothly grading across PALETTE hues (Cyan -> Blue -> Purple -> Orange -> Coral)
  const nBars = 36;
  const barStep = (w - 30) / nBars;
  for (let i = 0; i < nBars; i++) {
    const t = (i + 0.5) / nBars;
    const [px, py] = profile(t);
    const barH = Math.max(4, baseY - 2 - py);
    const [c1, c2] =
      t < 0.28
        ? [P.cyan, P.blue]
        : t < 0.55
          ? [P.blue, P.purple]
          : t < 0.78
            ? [P.purple, P.orange]
            : [P.orange, P.coral];
    const barA = (0.34 + 0.34 * (t > 0.65 ? rare : 0.4)) * intro;
    g.gradRect([px - barStep * 0.36, py, barStep * 0.72, barH], c1, c2, {
      dir: 'y',
      line: c1,
      st: 0.7,
      a: barA,
      main: i % 6 === 0,
    });
  }

  // Primary continuous popularity profile trace
  trace(g, profile, 1, P.lightCyan, 4.2, 0.95 * intro, false, true);

  // Rising hallucination risk curve across the rare tail (reveals smoothly at cue 'rare')
  const riskCurve: Curve = (t) => [
    x0 + 18 + (w - 30) * t,
    baseY - 26 - (h - 140) * Math.pow(clamp((t - 0.25) / 0.75), 1.85),
  ];
  trace(g, riskCurve, rare, P.coral, 3.6, 0.92 * rare, true, true);
  if (rare > 0.05) {
    const [rx, ry] = riskCurve(rare);
    g.dot(rx, ry, 7.5, P.coral, rare, true, 6);
    label(g, 'Hallucination rate ↑', x0 + w - 20, 344, 26, rare, 'right', P.coral, 'math', 700);
  }

  // Gently drifting golden "No rigid cutoff" scanner showing absence of a sharp mathematical threshold
  const scanT =
    0.40 +
    0.055 * boundary * Math.sin(((b.frame - b.row.cues.boundary) / 60) * 0.95) +
    0.34 * rare;
  const [sx, sy] = profile(clamp(scanT));
  hairline(g, sx, 260, sx, baseY, P.gold, 0.85 * boundary, 2.2, true);
  g.dot(sx, sy, 8.5, P.gold, boundary, true, 7);
  label(g, 'No rigid mathematical cutoff', sx, 238, 25, Math.max(0.5 * boundary, cutoff), 'center', P.gold, 'math', 700);

  // Bottom clean takeaway
  label(
    g,
    'Supervising on rarer tail entities pushes hallucination rates upward',
    960,
    808,
    27,
    Math.max(0.45 * article, rare),
    'center',
    P.gold,
  );
};

// Scene 10: reward_can_read_a_signal — Intuitive Folk Story: SFT Ignores Familiarity Axis vs RL Wires Cite/Abstain
export const reward: Painter = (g, b) => {
  const intro = b.intro(0.5);
  const caveat = b.fade('caveat', 0.8);
  const axis = b.fade('axis', 0.9);
  const yes = b.fade('yes', 0.8);
  const no = b.fade('no', 0.8);
  const sft = b.fade('sft', 1.0);
  const rl = b.fade('rl', 0.9);
  const rew = b.fade('reward', 0.9);
  const pen = b.fade('penalty', 0.9);
  const wire = b.fade('wire', 1.2);

  // Top explicit caveat on pure black canvas (faithful to narration & sources.md)
  label(g, 'Intuitive folk story — not a measured probe', 960, 102, 26, Math.max(0.55 * intro, caveat), 'center', P.gloss, 'math');
  hairline(g, 960, 148, 960, 775, P.axis, 0.5 * intro, 1.4, false, true);

  // Helper to paint the shared internal activation axis on Left (SFT) and Right (RL)
  const paintAxis = (cx: number, title: string, subtitle: string, titleCol: string, stageA: number) => {
    label(g, title, cx, 182, 42, stageA, 'center', titleCol, 'math', 700);
    label(g, subtitle, cx, 224, 23, stageA, 'center', P.gloss);
    const xL = cx - 320;
    const xR = cx + 320;
    const ay = 368;
    // Hidden representation axis
    g.line([xL, ay, xR, ay], P.lightCyan, 2.8, axis * stageA, true, true);
    g.line([cx, ay - 12, cx, ay + 12], P.white, 2.0, axis * stageA);
    label(g, 'Hidden activation direction', cx, ay - 58, 22, 0.78 * axis * stageA, 'center', P.gloss);
    label(g, "I don't know", xL + 84, ay - 26, 24, no * stageA, 'center', P.coral, 'math', 700);
    label(g, 'I know', xR - 84, ay - 26, 24, yes * stageA, 'center', P.green, 'math', 700);
    g.dot(xL + 84, ay, 9, P.coral, no * stageA, true);
    g.dot(xR - 84, ay, 9, P.green, yes * stageA, true);
  };

  // LEFT HALF: Plain SFT (collapses both poles blindly to "Emit Citation")
  const lcx = 505;
  paintAxis(lcx, 'SFT', 'Uniform demonstration target', P.cyan, intro);

  const lNo: Point = [lcx - 236, 382];
  const lYes: Point = [lcx + 236, 382];
  const lOut: Point = [lcx, 608];
  g.bezier(lNo, [lNo[0], 505], [lOut[0] - 80, 520], lOut, P.coral, {st: 3.0, a: sft, t: sft, arrow: true, main: true});
  g.bezier(lYes, [lYes[0], 505], [lOut[0] + 80, 520], lOut, P.green, {st: 3.0, a: sft, t: sft, arrow: true, main: true});

  g.gradRect([lcx - 145, 622, 290, 76], P.purple, P.magenta, {dir: 'x', line: P.pink, st: 1.8, a: 0.92 * sft, main: true});
  label(g, 'Emit Citation', lcx, 660, 31, sft, 'center', P.white, 'math', 700);
  label(g, 'Overrides internal familiarity', lcx, 734, 23, sft, 'center', P.coral);

  // RIGHT HALF: RL (wires internal familiarity into Cite vs Abstain via smooth crossfade)
  const rcx = 1415;
  const rlA = Math.max(0.35 * intro, rl);
  paintAxis(rcx, 'RL', 'Policy-dependent reward', P.green, rlA);

  const rNoX = rcx - 236;
  const rYesX = rcx + 236;

  // Known pole -> Cite (+R)
  g.bezier([rYesX, 382], [rYesX, 495], [rYesX, 525], [rYesX, 608], P.green, {st: 3.2, a: rew, t: rew, arrow: true, main: true});
  g.tex(`\\textcolor{${P.green}}{+R}`, rYesX + 64, 495, 34, 'formula', {color: P.green, a: rew, write: rew});
  g.gradRect([rYesX - 118, 622, 236, 76], P.green, P.blue, {dir: 'x', line: P.green, st: 1.8, a: 0.94 * rew, main: true});
  label(g, 'Cite', rYesX, 660, 32, rew, 'center', P.white, 'math', 700);
  if (rew > 0.05) {
    const u = ((b.frame / 60) * 0.55) % 1;
    g.dot(rYesX, mix(392, 602, u), 6.5, P.green, 0.9 * rew, true, 6);
  }

  // Unknown pole -> smooth crossfade from penalized Cite (-R) to rewarded Abstain!
  const penOnly = pen * (1 - wire);
  g.bezier([rNoX, 382], [rNoX, 495], [rNoX, 525], [rNoX, 608], P.coral, {st: 3.2, a: penOnly, t: pen, arrow: true});
  g.bezier([rNoX, 382], [rNoX, 495], [rNoX, 525], [rNoX, 608], P.gold, {st: 3.4, a: wire, t: wire, arrow: true, main: true});

  g.tex(`\\textcolor{${P.coral}}{-R}`, rNoX - 68, 495, 34, 'formula', {color: P.coral, a: penOnly, write: pen});

  // Tile smooth crossfade: coral "Cite" -> gold/orange "Abstain"
  g.gradRect([rNoX - 118, 622, 236, 76], P.orange, P.coral, {dir: 'x', line: P.coral, st: 1.8, a: 0.92 * penOnly, main: false});
  label(g, 'Cite', rNoX, 660, 32, pen * clamp(1 - 1.8 * wire), 'center', P.white, 'math', 700);

  g.gradRect([rNoX - 118, 622, 236, 76], P.gold, P.orange, {dir: 'x', line: P.gold, st: 1.8, a: 0.95 * wire, main: true});
  label(g, 'Abstain', rNoX, 660, 32, clamp(1.8 * wire - 0.8), 'center', P.bg, 'math', 700);

  if (wire > 0.05) {
    const u = ((b.frame / 60) * 0.55 + 0.35) % 1;
    g.dot(rNoX, mix(392, 602, u), 6.5, P.gold, 0.9 * wire, true, 6);
  }

  label(g, 'Wires familiarity to Cite vs Abstain', rcx, 734, 24, wire, 'center', P.gold);
  label(g, '强化学习接通内部熟悉度与引用/拒答开关', 960, 822, 26, wire, 'center', P.gloss);
};

// Scene 11: calibration_requires_information — Signal Collapse Boundary: Separable Distributions -> Overlap
export const calibration: Painter = (g, b) => {
  const intro = b.intro(0.5);
  const sig = b.fade('signal', 1.2);
  const cal = b.fade('calibrate', 1.0);
  const erase = b.fade('erase', 1.7);
  const cmp = b.fade('compare', 0.9);
  const fail = b.fade('fail', 0.9);
  const weights = b.fade('weights', 1.0);

  // Separation factor: starts clear (1) when signal appears, collapses smoothly to 0 on erase
  const sep = sig * (1 - erase);

  // LEFT ARENA: Internal Layer Representation Distributions (x = 148..1052, y = 178..685)
  const lx = 152;
  const lw = 890;
  const baseY = 648;
  label(g, 'Internal Representation  内部表征分布', lx, 146, 30, intro, 'left', P.white, 'math', 700);
  axes(g, lx, baseY, lw, 415, 0.85 * intro);
  label(g, 'Hidden layer activation projection', lx + lw / 2, baseY + 38, 23, intro, 'center', P.gloss, 'math');

  // True-fact Gaussian vs Fabrication Gaussian sliding smoothly into identical overlap on erase
  const muTrue = mix(0.50, 0.69, sep);
  const muFake = mix(0.50, 0.31, sep);
  const sigma = 0.095;

  const gauss = (mu: number): Curve => (t) => {
    const z = (t - mu) / sigma;
    const y = Math.exp(-0.5 * z * z);
    return [lx + 24 + (lw - 52) * t, baseY - 12 - 332 * y];
  };

  const trueCurve = gauss(muTrue);
  const fakeCurve = gauss(muFake);

  areaUnder(g, fakeCurve, 1, baseY - 2, P.coral, P.bg, 0.20 * (1 - 0.55 * erase));
  areaUnder(g, trueCurve, 1, baseY - 2, P.green, P.bg, 0.20 * (1 - 0.55 * erase));

  trace(g, fakeCurve, 1, P.coral, 3.8, 0.92 * (1 - 0.45 * erase), false, true);
  trace(g, trueCurve, 1, P.green, 3.8, 0.92 * (1 - 0.45 * erase), false, true);

  // Collapsed indistinguishable outline fading in cleanly on erase
  trace(g, gauss(0.5), 1, P.gloss, 4.0, 0.92 * erase, true, true);

  // Two peak hero beads sliding together into 1 indistinguishable point
  const [tx, ty] = trueCurve(muTrue);
  const [fx, fy] = fakeCurve(muFake);
  g.dot(tx, ty, 7.5, P.green, 0.95 * sig, true, 6);
  g.dot(fx, fy, 7.5, P.coral, 0.95 * sig, true, 6);

  label(g, 'True fact', tx + 16, ty - 22, 24, 1 - erase * 0.7, 'left', P.green, 'math', 700);
  label(g, 'Fabrication', fx - 16, fy - 22, 24, 1 - erase * 0.7, 'right', P.coral, 'math', 700);

  // Separation margin LaTeX smoothly crossfading from \Delta > 0 to \Delta = 0
  g.tex(`\\textcolor{${P.gold}}{\\Delta > 0}`, lx + lw / 2, 232, 34, 'formula', {
    color: P.gold,
    a: sig * (1 - erase),
    write: sig,
  });
  g.tex(`\\textcolor{${P.coral}}{\\Delta = 0}`, lx + lw / 2, 232, 34, 'formula', {
    color: P.coral,
    a: erase,
    write: erase,
  });
  label(g, 'Indistinguishable activations', lx + lw / 2, 276, 23, Math.max(0.45 * erase, cmp * erase), 'center', P.coral);

  // CENTER RL CONDUIT
  g.line([1072, 468, 1218, 468], P.gold, 3.2, cal, true, true);
  label(g, 'RL', 1145, 434, 28, cal, 'center', P.gold, 'math', 700);

  // RIGHT ARENA: Output Policy Calibration Gauge (P(cite) in [0, 1])
  const rx = 1265;
  const rcx = 1520;
  label(g, 'Output Policy', rcx, 146, 30, Math.max(0.45, cal), 'center', P.white, 'math', 700);
  label(g, '策略校准读数', rcx, 182, 22, cal, 'center', P.gloss);

  // Vertical gauge track from P=0 (bottom y=632) to P=1 (top y=268)
  const gTop = 268;
  const gBot = 632;
  g.line([rcx, gBot, rcx, gTop], P.gloss, 2.4, 0.82 * Math.max(0.4, cal), false, true);
  hairline(g, rcx - 18, gTop, rcx + 18, gTop, P.white, 0.8 * cal, 1.8);
  hairline(g, rcx - 12, (gTop + gBot) / 2, rcx + 12, (gTop + gBot) / 2, P.axis, 0.7 * cal, 1.4);
  hairline(g, rcx - 18, gBot, rcx + 18, gBot, P.white, 0.8 * cal, 1.8);

  g.tex(`P(\\text{cite}) = 1`, rcx + 28, gTop, 22, 'formula', {color: P.green, a: cal, align: 'left'});
  g.tex(`P(\\text{cite}) = 0`, rcx + 28, gBot, 22, 'formula', {color: P.coral, a: cal, align: 'left'});

  // Policy markers converge to the identical midpoint when sep -> 0
  const yTrueP = mix((gTop + gBot) / 2, gTop + 34, sep);
  const yFakeP = mix((gTop + gBot) / 2, gBot - 34, sep);

  g.path(
    [
      [rcx - 36, yTrueP - 10],
      [rcx - 16, yTrueP],
      [rcx - 36, yTrueP + 10],
    ],
    P.green,
    3.5,
    cal,
    true,
  );
  label(g, 'True', rx + 125, yTrueP, 24, cal, 'right', P.green, 'math', 700);

  g.path(
    [
      [rcx + 36, yFakeP - 10],
      [rcx + 16, yFakeP],
      [rcx + 36, yFakeP + 10],
    ],
    P.coral,
    3.5,
    cal,
    true,
  );
  label(g, 'Fake', rcx + 50, yFakeP, 24, cal, 'left', P.coral, 'math', 700);

  label(g, 'Cannot calibrate', rcx, 696, 30, fail, 'center', P.coral, 'math', 700);

  // BOTTOM BEDROCK BAR: Grounded in Pretraining Weights
  g.gradRect([152, 768, 1616, 12], P.blue, P.cyan, {dir: 'x', line: P.lightCyan, st: 1.0, a: 0.9 * weights, main: true});
  label(g, 'Grounded in Pretraining Weights  预训练权重决定自知之明上限', 960, 816, 26, weights, 'center', P.lightCyan);
};
