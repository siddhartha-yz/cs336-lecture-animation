import {Clock, Stage, P, type XY, anchor, before, ease, glass, ink, mix, on,
  prefix, pulse, token, travel} from './geometry';

function triangle(g: Stage, x: number, y: number, count: number, sweep: number,
    a: number, rerun: boolean) {
  const pitch = 27;
  for (let r = 0; r < count; r++) for (let c = 0; c <= r; c++) {
    const box: [number, number, number, number] = [x+c*pitch, y+r*pitch, 23, 23];
    const color = !rerun ? P.cyan : r === count-1 ? P.gold : P.coral;
    const rank = (r * (r+1) / 2 + c) / (count * (count+1) / 2);
    g.rect(box, color, 1.2, .64*a, true);
    g.data(box, color, .85 * a * ease((sweep-.74*rank)/.26));
  }
}

export function rerunPrefix(g: Stage, b: Clock) {
  const prompt = on(b, 'prompt', 35), model = on(b, 'model');
  const up = on(b, 'up', 16), append = on(b, 'append', 42), repeat = on(b, 'again');
  const first = travel(b, 'compute', 'logits'), second = travel(b, 'again', 'scratch');
  const x0 = 258, pitch = 135, tw = 115;
  anchor(g, '经典前缀朴素重算 · Naive Prefix Recompute', 237, 125, 33, before(b, 'cubed'));
  for (const [i, word] of prefix.entries()) {
    const x = x0+i*pitch;
    if (i < 5) {
      g.rect([x, 198, tw, 68], P.cyan, 1.4, .54*on(b, 'trace')*(1-prompt), true);
      token(g, word, [x, 198, tw, 68], P.cyan, prompt, 25);
      g.line([x+tw/2, 275, x+tw/2, 302], P.cyan, 1.7, on(b, 'feed'), true);
    } else token(g, word, [x, 198, tw, 68], P.gold, up, 25);
    token(g, word, [x, 400, tw, 68], i < 5 ? P.cyan : P.gold, append, 25);
  }
  glass(g, [x0, 313, 655, 68], P.purple, mix(.76, 1, model));
  ink(g, 'Transformer', 585, 347, 32, mix(.72, 1, model));
  for (const x of [x0+9, x0+646])
    g.line([x, 327, x, 367], P.purple, 2.5, on(b, 'naive'));
  const sampleWire: XY[] = [[913, 342], [1080, 342], [1080, 231], [1059, 231]];
  const returnWire: XY[] = [[1058, 434], [1110, 434], [1110, 365], [932, 365]];
  g.path(sampleWire, P.gold, 2.3, on(b, 'logits'), true);
  g.line([1073, 231, 1059, 231], P.gold, 2.3, on(b, 'logits'), true);
  pulse(g, sampleWire, travel(b, 'sample', 'up'), P.gold, 1, 6);
  g.path(returnWire, P.coral, 2.4, on(b, 'full'), true);
  g.line([952, 365, 932, 365], P.coral, 2.4, repeat, true);
  pulse(g, returnWire, travel(b, 'full', 'again'), P.coral);

  triangle(g, 342, 511, 5, first, 1, false);
  triangle(g, 722, 511, 6, second, mix(.38, 1, append), true);
  g.line([507, 601, 681, 601], P.coral, 2.5, append, true, true);
  ink(g, 't', 406, 716, 34);
  ink(g, 't + 1', 802, 716, 33, append);
  anchor(g, '每步平方级重复开销 · O(t²) Per Step', 240, 795, 31, on(b, 'quadratic'));

  const chartX = 1204, chartY = 662, height = 328, bars = 6;
  g.line([chartX, chartY, 1690, chartY], P.axis, 2, 1, true, true);
  g.line([chartX, chartY, chartX, 274], P.axis, 2, 1, true, true);
  ink(g, 'FLOPs', chartX, 216, 30, 1, P.white, 'left');
  ink(g, 'T', 1675, 714, 29, on(b, 'generated'));
  // Fix the initial prompt at five. For bar m, sum (5+j)² over
  // j=0..m−1. Each stratum is one entire dense attention pass.
  const promptLength = 5;
  const steps = Array.from({length: bars}, (_, j) => (promptLength+j)**2);
  const all = steps.reduce((sum, v) => sum + v, 0);
  const growth = .16 * first + .21 * second + .63 * travel(b, 'redo', 'cubed');
  for (let i=0; i<bars; i++) {
    const x = chartX + 26 + i*76;
    const reveal = ease((growth - i/bars) * bars);
    let y = chartY;
    for (let j=0; j<=i; j++) {
      const h = height * steps[j] / all * reveal;
      g.data([x, y-h, 52, h], j === i ? P.gold : P.coral, .85 * reveal);
      y -= h;
    }
    ink(g, String(i+1), x+26, 703, 22);
  }
  g.tex('\\sum t^2 = O(T^3)', 1477, 279, 38, 'formula', {a: on(b, 'cubed'), color: P.coral, write: on(b, 'cubed', 42)});
  anchor(g, '累计飙升至三次方 · O(T³) Total Compute', 1695, 793, 30, on(b, 'cubed'), 'right');
}

// Both forward passes, and the following answer, use the same token columns.
export const slotX = (i: number) => 855 + i * 140;
export const slotWidth = 119;
const earlierY = 241, laterY = 366, tokenHeight = 68;
export function comparisonRows(g: Stage, first: number, next: number, up: number) {
  ink(g, 't', 811, earlierY+tokenHeight/2, 32, first, P.white, 'right');
  ink(g, 't + 1', 814, laterY+tokenHeight/2, 27, next, P.white, 'right');
  for (const [i, word] of prefix.entries()) {
    if (i < 5) token(g, word, [slotX(i), earlierY, slotWidth, tokenHeight], P.cyan, first, 26);
    token(g, word, [slotX(i), laterY, slotWidth, tokenHeight], i < 5 ? P.cyan : P.gold, i < 5 ? next : up, 26);
  }
}

export function unknownPairs(g: Stage, rim: number, labels: number, question: number) {
  for (const [i, label] of ['K', 'V'].entries()) {
    const y = 498+i*77;
    ink(g, label, 810, y+33, 30, labels, P.gold, 'right');
    for (let j=0; j<5; j++) {
      const x = slotX(j);
      glass(g, [x, y, slotWidth, 66], P.gold, rim);
      ink(g, '?', x+slotWidth/2, y+33, 30, question);
    }
  }
}

export const maskGrid = {x: 284, y: 290, pitch: 49, side: 40};

function encoder(g: Stage, b: Clock) {
  const show = on(b, 'encoder'), forward = travel(b, 'forward', 'causal');
  const {x, y, pitch: d, side} = maskGrid;
  ink(g, 'Bidirectional Encoder', 433, 198, 30, show);
  for (let r=0; r<6; r++) for (let c=0; c<6; c++) {
    const cell: [number, number, number, number] = [x+c*d, y+r*d, side, side];
    g.rect(cell, P.lightCyan, 1.3, mix(.35, .83, show), true);
    const old = r < 5 && c < 5;
    const lit = old ? show : on(b, 'newWord');
    g.data(cell, old ? P.blue : P.coral, .83 * lit);
    if (old) {
      const reached = ease((forward - .065*r - .07*(4-c))/.38);
      g.rect(cell, P.coral, 2.8, reached*on(b, 'shifts'), true);
    }
    // A bidirectional old query acquires a connection to the NEW key.
    if (r < 5 && c === 5) {
      const yy = y+r*d+side/2;
      const propagate = ease((forward - r*.08)/.64);
      pulse(g, [[x+5*d+side/2, yy], [x+side/2, yy]], propagate, P.gold, 1, 6);
    }
  }
  ink(g, 'Q', x-42, y+2.5*d, 27, show);
  ink(g, 'K', x+2.5*d, y-41, 27, show);
  const column = on(b, 'newWord');
  g.rect([x+5*d-5, y-5, side+10, 5*d+side+10], P.coral, 2.2, column, true);
  ink(g, 'up', x+5*d+side/2, y+6*d+31, 27, column, P.gold, 'center', 'sample');
}

export function prefixQuestion(g: Stage, b: Clock) {
  comparisonRows(g, 1, on(b, 'passes'), 0);
  const append = travel(b, 'append', 'prefix');
  const newY = mix(earlierY, laterY, append);
  token(g, 'up', [slotX(5), newY, slotWidth, tokenHeight], P.gold, on(b, 'up'), 26);
  bracketToSample(g, b);
  anchor(g, '双向模型全盘牵动 · Bidirectional Shifts All', 231, 128, 28,
    on(b, 'encoder') * before(b, 'old'));
  anchor(g, '因果掩码单向隔离 · Causal Mask Isolation', 838, 128, 32, on(b, 'causal'));
  g.line([698, 191, 698, 660], P.axis, 1.5, 1, false, true);
  encoder(g, b);
  const compare = on(b, 'duplicate'), ask = on(b, 'old');
  unknownPairs(g, mix(.37, 1, compare), compare, mix(.68, 1, ask));
  const emphasis = on(b, 'newToken');
  g.rect([slotX(5)-4, laterY-4, slotWidth+8, tokenHeight+8], P.gold, 1.4, emphasis, true);
  for (const [i, cue] of ['keys', 'values'].entries()) {
    const y = 531+i*77;
    g.line([762, y-11, 762, y+11], P.gold, 2.4, on(b, cue));
  }
  // The compositor holds this exact unresolved pose and adds its only timer
  // at (960,831) for frames [speechEnd, speechEnd+180).
  anchor(g, '旧前缀键值会变吗？ · Do Old Prefix KVs Change?', 1000, 737, 35, ask, 'center', 'question');
  g.path([[slotX(0), 657], [slotX(0), 668], [slotX(4)+slotWidth, 668], [slotX(4)+slotWidth, 657]],
    P.gold, 2, on(b, 'ask', 22), true);
}

function bracketToSample(g: Stage, b: Clock) {
  const a = on(b, 'first') * before(b, 'append');
  const last = slotX(4)+slotWidth/2, sampled = slotX(5)+slotWidth/2;
  g.path([[last, 229], [last, 205], [sampled, 205], [sampled, 229]], P.gold, 1.8, a, true);
}
