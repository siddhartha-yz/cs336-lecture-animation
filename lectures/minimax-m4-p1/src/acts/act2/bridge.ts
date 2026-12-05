import {Clock, Stage, P, arrow, at, between, gear, ink, mix, on, packet, ramp, trace, vbrace, type XY} from './kit';

export function lookahead(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 30);
  ink(g, 'm = 2 · 索引前瞻 · Indexer Lookahead', 960, 150, 32, intro);
  ink(g, 'Eq 6 · x^I_n = RMSNorm_n(x′_(n−2))', 376, 258, 29, on(b, 'eq6'), P.purple, 'center', 'formula');

  // Time runs down the residual stream. The tap is strictly between the
  // attention and MoE ports of layer n−2; the return reaches attention in n.
  const steps = [
    ['n−2', 'Attn', 251], ['n−2', 'MoE', 359],
    ['n−1', 'Attn', 467], ['n−1', 'MoE', 575], ['n', 'Attn', 725],
  ] as const;
  for (const [i, [layer, name, y]] of steps.entries()) {
    const a = ramp(f, 12*i, 35);
    g.glass([890, y-32, 222, 64], name === 'Attn' ? P.cyan : P.green, .52*a);
    ink(g, name, 1001, y, 27, a);
    if (i%2 === 0) ink(g, 'Layer '+layer, 860, y, 27, a, P.white, 'right');
    if (i+1 < steps.length) arrow(g, 1001, y+34, 1001, steps[i+1][2]-35, P.axis, 2, a);
  }
  const tap = on(b, 'taps');
  const flight:XY[] = [[1001, 304], [390, 304], [390, 440]];
  g.dot(1001, 304, 7, P.gold, tap);
  g.path(trace(flight, between(b, 'taps', 'rmsnorm')), P.purple, 3, tap);
  ink(g, 'x′_(n−2) · Pre-MoE Residual', 646, 359, 25, on(b, 'xprime'), P.gold);
  const norm = on(b, 'rmsnorm');
  g.glass([210, 440, 360, 70], P.purple, .55*norm);
  ink(g, 'RMSNorm_n', 390, 475, 30, norm, P.white, 'center', 'formula');
  arrow(g, 390, 513, 390, 590, P.purple, 3, norm, on(b, 'runs'));
  g.glass([210, 594, 360, 76], P.purple, .55*on(b, 'runs'));
  ink(g, '第 n 层索引器 · Indexer', 390, 632, 25, on(b, 'runs'));
  const back:XY[] = [[571, 632], [705, 632], [705, 676], [935, 676], [935, 690]];
  g.path(trace(back, on(b, 'params', 50)), P.purple, 3, on(b, 'params'));
  ink(g, '第 0、1 层 · No Lookahead', 390, 812, 24, on(b, 'layers01'), P.gloss);
  const slack = between(b, 'opens', 'window');
  vbrace(g, 1150, 305, mix(306, 675, slack), 28, P.gold, slack, 1, 3);
  ink(g, '调度窗口 · Scheduling Window', 1480, 332, 28, on(b, 'window'), P.gold);
  ink(g, '2 MoE + 1 Attn', 1480, 408, 36, on(b, 'twomoe'), P.gold, 'center', 'formula');
  // Concurrent work both fits between the same start and finish markers.
  for (const [i, [cue, label, color]] of ([
    ['overlap', '索引与专家通信 · Index + EP', P.purple],
    ['async', '异步预取 · DRAM / SSD', P.green],
  ] as const).entries()) {
    const y = 485+i*120, a = on(b, cue);
    ink(g, label, 1480, y, 24, a, color);
    g.rect([1260, y+35, 440, 20], P.axis, 1.5, a, true);
    g.data([1260, y+35, 440*between(b, cue, i ? 'ssds' : 'comm'), 20], color, .9*a);
  }
  ink(g, '移出解码关键路径 · Off Critical Path', 1480, 783, 25, on(b, 'prefetch'), P.green);
}

const advances = [
  ['shared', 'Shared KV', '192 维去旋转 Value', P.green],
  ['blocks16', '16-Token Blocks', '检索粒度细化 8×', P.cyan],
  ['comp', '4× Indexer', '0 指数运算', P.purple],
  ['look', 'm = 2 Lookahead', '检索移出关键路径', P.gold],
] as const;

export function multimodal(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 30), fold = between(b, 'built', 'native');
  const chipX = 1160, chipY = 498;
  ink(g, 'MSA2 · 4 项革新', 960, 185, 34, intro*(1-fold));
  ink(g, 'Act 3 · 原生多模态 · Native Multimodal Architecture', 960, 172, 32, fold);
  for (const [i, [cue, en, zh, color]] of advances.entries()) {
    const col = i%2, row = i < 2 ? 0 : 1;
    const x = mix(220+col*820, chipX-72+col*80, fold);
    const y = mix(286+row*285, chipY-59+row*66, fold);
    const w = mix(640, 64, fold), h = mix(184, 52, fold), cx = x+w/2;
    const a = ramp(f, at(b, 'four')+i*9, 30), lit = on(b, cue);
    g.glass([x, y, w, h], color, a*mix(.28, .62, lit));
    // Retire the lettering while the plates still have room for full words.
    const lettering = a*(1-ramp(f, at(b, 'built')-30, 30));
    ink(g, en, cx, y+59, 35, lettering, color);
    ink(g, zh, cx, y+128, 27, lettering*lit);
  }

  const board = on(b, 'act3', 70);
  g.rect([1040, 396, 240, 204], P.cyan, 4, fold, true);
  for (let n = 0; n < 8; n++) {
    const x = 1056+n*30;
    g.line([x, 376, x, 395], P.cyan, 3, fold);
    g.line([x, 602, x, 621], P.cyan, 3, fold);
  }
  ink(g, 'MSA2', chipX, 688, 36, fold, P.cyan);
  // One active layer connects the attention die to the full 68-layer stack.
  for (let i = 0; i < 68; i++) {
    const y = 264+i*7, active = i === 33;
    g.data([1528, y, 164, 3.7], active ? P.gold : P.cyan, board*(active ? .92 : .55));
  }
  arrow(g, 1282, chipY, 1520, chipY, P.cyan, 3, board, fold);
  ink(g, '68 层主干 · Backbone', 1610, 796, 25, board, P.cyan);

  // Vision patches merge into visual tokens before block-wise MoE routing.
  const vision = on(b, 'native', 36);
  ink(g, '原生视觉 · Native Vision', 367, 284, 27, vision, P.green);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    g.data([206+c*23, 352+r*23, 18, 18], P.green, (.48+.1*((c+r)%4))*vision);
  }
  for (let k = 0; k < 4; k++) {
    const y = 359+23*k;
    g.line([300, y, 458, 395], P.green, 1.8, vision);
  }
  g.data([462, 377, 54, 36], P.green, .9*on(b, 'vision'));
  const inlet:XY[] = [[519, 395], [637, 395], [730, 498], [1036, 498]];
  g.path(trace(inlet, on(b, 'vision', 50)), P.green, 3, vision);
  packet(g, inlet, between(b, 'vision', 'muon'), P.green, vision);

  const muon = on(b, 'muon');
  gear(g, 320, 632, 62, 10, (f-at(b, 'muon'))*.006, P.purple, muon, 3);
  ink(g, '10 步 Muon · 优化器', 320, 762, 25, muon, P.purple);
  const route = on(b, 'routing');
  g.dot(730, 498, 7, P.gold, route);
  for (const dy of [-30, 0, 30]) {
    g.path([[730, 505], [730, 648], [817, 648+dy], [867, 648+dy]], P.purple, 2.5, route);
    g.data([876, 638+dy, 46, 20], P.purple, .88*route);
  }
  ink(g, '块级视觉路由 · MoE Routing', 772, 762, 24, route, P.purple);
  ink(g, '1M · FP4 量化感知训练', 1170, 825, 26, on(b, 'fp4'), P.white);
}
