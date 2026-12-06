import {Clock, Stage, P, type XY, anchor, before, bracket, ease, glass, ink, kvPair,
  mix, on, point, prefix, pulse, token, travel} from './geometry';
import {comparisonRows, maskGrid, slotWidth, slotX, unknownPairs} from './prefix';

export function immutablePrefix(g: Stage, b: Clock) {
  const answer = on(b, 'none', 22), mask = on(b, 'forbids');
  const cache = on(b, 'cache'), store = travel(b, 'save', 'hbm'), reuse = on(b, 'reuse');
  anchor(g, '因果前缀永不改变 · Immutable Causal Prefix', 236, 126, 32,
    answer * before(b, 'save'));
  comparisonRows(g, 1, 1, 1);
  const mist = before(b, 'none', 17);
  unknownPairs(g, mist, mist, mist);
  const {x: left, y: top, pitch: d, side} = maskGrid;
  for (let r=0; r<6; r++) for (let c=0; c<6; c++) {
    const cell: [number, number, number, number] = [left+c*d, top+r*d, side, side];
    g.rect(cell, c<=r ? P.green : P.axis, 1.2, .65, true);
    if (c<=r) g.data(cell, r===5 ? P.gold : P.green, .85 * answer);
  }
  // New query can look left; old queries cannot look into the new column.
  const wall = left + 5*d - 5;
  g.line([wall, top-12, wall, top+5*d-5], P.gold, 3, mask, false, true);
  g.line([wall+30, top+5*d+20, left+13, top+5*d+20], P.white, 2.2, on(b, 'future'), true);
  ink(g, 'Causal Mask', 421, 208, 34, on(b, 'causal'));
  ink(g, 'Q', left-38, top+130, 28, mask);
  ink(g, '100% identical', 422, 623, 39, on(b, 'identical'), P.green);
  const hidden = on(b, 'hidden') * before(b, 'cache');
  ink(g, 'h[i]', 292, 680, 30, hidden, P.white, 'left');
  for (const x of [398,529]) {
    g.data([x, 669, 72, 22], P.purple, .86*hidden);
    for (let j=0; j<4; j++)
      g.line([x+12+j*16, 685, x+12+j*16, 679-(j%3)*3], P.bg, 2, hidden);
  }
  ink(g, '=', 499, 680, 27, hidden, P.green);
  const barrier = slotX(5)-11;
  g.line([barrier, 229, barrier, 444], P.gold, 3.2, mask, false, true);
  g.rect([slotX(5)-4, 362, slotWidth+8, 76], P.gold, 1.4, on(b, 'append'), true);
  const compare = answer * before(b, 'cache', 40);
  for (let i=0; i<5; i++) {
    const x = slotX(i), cx = x + slotWidth/2;
    ink(g, '=', cx, 337, 31, answer, P.green);
    const width = mix(98, 87, store), height = mix(70, 55, store);
    g.line([cx, 445, cx, 475], P.green, 1.6, answer * (1-store), true);
    const from = 495, to = 676;
    kvPair(g, cx-width/2, 644, width, 70, i, compare);
    ink(g, '=', cx, 604, 30, compare, P.green);
    g.rect([cx-45, to-2, 90, 60], P.cyan, 1.35, cache, true, true);
    kvPair(g, cx-width/2, mix(from, to, store), width, height, i, answer);
  }
  ink(g, 'K', 811, 509, 29, on(b, 'keys')*(1-store), P.cyan, 'right');
  ink(g, 'V', 811, 552, 29, on(b, 'values')*(1-store), P.green, 'right');
  ink(g, 't', 758, 530, 29, compare, P.white, 'right');
  ink(g, 't + 1', 758, 680, 27, compare, P.white, 'right');
  ink(g, 'K', 811, 657, 29, compare, P.cyan, 'right');
  ink(g, 'V', 811, 702, 29, compare, P.green, 'right');
  // The bank is an open-top receptacle; a vector can actually enter it. The
  // label lives to the left of all five vertical write paths.
  g.path([[240, 655], [240, 754], [1685, 754], [1685, 655]], P.cyan, 2.4,
    mix(.38*on(b, 'unlock'), 1, cache), true);
  ink(g, 'HBM KV Cache', 278, 704, 41, cache, P.white, 'left');
  const address = on(b, 'recompute') * before(b, 'save');
  bracket(g, slotX(0), slotX(4)+slotWidth, 607, -8, P.green, address);
  pulse(g, [[651, 748], [slotX(0)+slotWidth/2, 748]], travel(b, 'vectors', 'hbm'), P.cyan);
  g.path([[1532, 707], [1547, 721], [1574, 686]], P.green, 4, reuse, true);
  anchor(g, '历史键值存入显存 · Store K, V in HBM', 242, 816, 30, cache);
  anchor(g, '引入 KV Cache 复用 · Reuse via KV Cache', 1687, 815, 30, reuse, 'right');
}

const bankX = (i: number) => 433 + 131*i;
const bankW = 97;
export function prefillAndAppend(g: Stage, b: Clock) {
  const prompt = on(b, 'prompt'), par = travel(b, 'process', 'populate');
  const written = travel(b, 'populate', 'initial'), first = on(b, 'up', 23), single = on(b, 'single');
  const read = travel(b, 'read', 'append'), append = travel(b, 'append', 'slice');
  const next = on(b, 'next'), serial = travel(b, 'sequential', 'step');
  const secondRead = ease(serial/.48), secondAppend = ease((serial-.48)/.52);
  anchor(g, '预填充并行建缓存 · Prefill (Parallel)', 238, 131, 32, on(b, 'prefill'));
  anchor(g, '逐词解码单步追加 · Decode & Append KV', 1052, 130, 32, on(b, 'decode'));
  const split = on(b, 'split');
  g.line([1012, 194, 1012, 240], P.axis, 1.6, split, false, true);
  g.line([1012, 300, 1012, 531], P.axis, 1.6, split, false, true);
  const leftBox: [number, number, number, number] = [246, 372, 626, 72];
  glass(g, leftBox, P.purple, 1);
  ink(g, 'Transformer', 559, 408, 35);
  const build = travel(b, 'parallel', 'initial');
  for (let i=0; i<5; i++) {
    const x = 249 + i*124, source = x+56, dest = bankX(i)+bankW/2;
    token(g, prefix[i], [x, 232, 112, 66], P.cyan, prompt, 24);
    g.line([source, 302, source, 359], P.cyan, 2, prompt, true);
    pulse(g, [[source, 302], [source, 359]], par, P.cyan, 1, 6);
    const wire: XY[] = [[source, 455], [source, 476], [dest, 594], [dest, 647]];
    g.path(wire, P.cyan, 1.8, mix(.33, .84, written), true);
    pulse(g, wire, build, P.cyan, 1, 7);
  }
  const sampleWire: XY[] = [[881, 394], [937, 394], [937, 306]];
  g.path(sampleWire, P.gold, 2.1, on(b, 'first'), true);
  pulse(g, sampleWire, travel(b, 'first', 'up'), P.gold);
  token(g, 'up', [888, 232, 99, 66], P.gold, first, 25);
  const bridge: XY[] = [[995, 266], [1105, 266]];
  g.line([995, 266, 1105, 266], P.gold, 2.2, on(b, 'decode')*before(b, 'sequential'), true, true);
  pulse(g, bridge, travel(b, 'single', 'input'), P.gold);
  const inputBox: [number, number, number, number] = [1120, 232, 168, 66];
  g.rect(inputBox, P.gold, 1.3, .54*on(b, 'generation')*before(b, 'input'), true);
  glass(g, inputBox, P.gold, on(b, 'input'));
  ink(g, 'up', 1204, 265, 25, on(b, 'input')*before(b, 'sequential'), P.white, 'center', 'sample');
  ink(g, 'x(t+1)', 1204, 265, 25, on(b, 'sequential'), P.white, 'center', 'sample');
  g.line([1204, 304, 1204, 357], P.gold, 2.1, single, true);
  glass(g, [1077, 371, 342, 73], P.purple, mix(.45, 1, single));
  ink(g, 'Transformer', 1248, 408, 33, mix(.65, 1, single));
  g.line([1408, 385, 1408, 430], P.purple, 2.8, on(b, 'transformer'));
  const readWire: XY[] = [[bankX(0)+bankW/2, 621], [1071, 621], [1071, 491], [1153, 491], [1153, 456]];
  g.path(readWire, P.lightCyan, 2.7, on(b, 'read'), true);
  g.line([1153, 477, 1153, 456], P.lightCyan, 2.6, on(b, 'read'), true);
  pulse(g, readWire, read, P.white, 1, 7);
  const dest = bankX(5)+bankW/2;
  const appendWire: XY[] = [[1342, 456], [1342, 561], [dest, 561], [dest, 650]];
  g.path(appendWire, P.gold, 2.5, on(b, 'append'), true);
  pulse(g, appendWire, append, P.gold, 1, 8);
  g.line([1432, 406, 1482, 406], P.gold, 2.4, on(b, 'sample'), true, true);
  token(g, 'x(t+1)', [1498, 372, 183, 68], P.gold, next, 26);
  // The next sample has to go THROUGH the same model again. The read now
  // includes the sixth slot, and the second write lands one address farther.
  const feedback: XY[] = [[1589, 359], [1589, 265], [1302, 265]];
  g.path(feedback, P.gold, 2, next, true);
  g.line([1321, 265, 1302, 265], P.gold, 2, next, true);
  pulse(g, feedback, travel(b, 'next', 'sequential'), P.gold);
  const fromSix: XY[] = [[dest, 646], [dest, 621], ...readWire.slice(1)];
  g.path(fromSix, P.lightCyan, 1.8, on(b, 'sequential'), true);
  pulse(g, fromSix, secondRead, P.white, 1, 6.5);
  const nextDest = bankX(6)+bankW/2;
  const toSeven: XY[] = [[1342, 456], [1342, 561], [nextDest, 561], [nextDest, 650]];
  g.path(toSeven, P.gold, 2, secondRead, true);
  pulse(g, toSeven, secondAppend, P.gold, 1, 6.5);
  const nextOut = on(b, 'step', 14);
  g.path([[1432, 431], [1456, 431], [1456, 540], [1484, 540]], P.gold, 2, nextOut, true);
  g.line([1464, 540, 1484, 540], P.gold, 2, nextOut, true);
  token(g, 'x(t+2)', [1498, 506, 183, 68], P.gold, nextOut, 26);
  glass(g, [238, 659, 1452, 101], P.cyan, mix(.54, 1, on(b, 'cache')));
  ink(g, 'HBM', 272, 709, 37, 1, P.white, 'left');
  for (let i=0; i<7; i++) {
    const x = bankX(i), fill = i===6 ? secondAppend : i===5 ? append : written;
    g.rect([x-3, 680, bankW+6, 58], i>=5 ? P.gold : P.cyan, 1.3, i===6 ? secondRead : 1, true, true);
    kvPair(g, x, 684, bankW, 50, i, fill);
  }
  ink(g, 'KV Cache', 1650, 709, 37, 1, P.white, 'right');
  anchor(g, '推理天然两阶段 · Two Distinct Stages', 961, 822, 30, split * before(b, 'decode'), 'center');
}

export function cacheSlot(g: Stage, b: Clock) {
  const zoom = travel(b, 'cache', 'bytes');
  g.camera(mix(1, 1.021, zoom), 0, 0, [960, 456]);
  const pair = on(b, 'pair'), key = on(b, 'key'), value = on(b, 'value');
  anchor(g, '缓存五维精确结构 · B × S × L × K × 2H', 242, 132, 34, before(b, 'catch'));
  // These are nested indices, not five capacities to add. Each selected
  // address fans into the next ruler; only the final address contains vectors.
  const rulers = [
    {name: 'B  Sequences', cue: 'sequence', n: 5, pick: 1, color: P.cyan},
    {name: 'S  Positions', cue: 'position', n: 8, pick: 4, color: P.lightCyan},
    {name: 'L  Layers', cue: 'layer', n: 4, pick: 2, color: P.purple},
    {name: 'K  KV Heads', cue: 'head', n: 6, pick: 3, color: P.gold},
  ];
  const end = 928;
  for (const [i, r] of rulers.entries()) {
    const start = 484+i*31, yy = 231+i*99, a = on(b, r.cue);
    const span = (end-start)/r.n;
    ink(g, r.name, 242, yy+15, 32, mix(.63, 1, a), r.color, 'left');
    for (let j=0; j<r.n; j++) {
      const x = start+j*span, box: [number, number, number, number] = [x, yy, span-5, 30];
      g.rect(box, r.color, 1.3, .72, true);
      if (j===r.pick) {
        g.data(box, r.color, .86*a);
        const detail = i===0 ? on(b, 'batch') : i===1 ? on(b, 'history') : a;
        point(g, x+(span-5)/2, yy+15, 4.5, P.white, detail);
      }
    }
    const contact = start+(r.pick+.5)*span-2.5;
    const nextY = yy+99;
    if (i < 3) {
      g.path([[contact, yy+34], [contact, yy+62], [start+31, yy+62], [start+31, nextY-8]],
        r.color, 1.7, a, true);
    } else {
      g.path([[contact, yy+34], [contact, yy+62], [980, yy+62], [980, 407], [1035, 407]],
        r.color, 1.8, pair, true);
    }
  }
  const vx = 1295, vectorW = 361;
  bracket(g, vx, vx+vectorW, 264, 12, P.gold, pair);
  ink(g, 'H', vx+vectorW/2, 217, 40, pair, P.gold);
  for (const [i, name] of ['Key[H]', 'Value[H]'].entries()) {
    const y = 329 + i*107, color = i ? P.green : P.cyan, lit = i ? value : key;
    ink(g, name, 1065, y+26, 36, mix(.60, 1, lit), color, 'left');
    for (let j=0; j<9; j++) {
      const box: [number, number, number, number] = [vx+j*41, y, 33, 52];
      g.rect(box, color, 1.4, .72, true);
      g.data(box, color, .85*lit);
      const h = 9+5*((j*3+i)%6);
      g.line([box[0]+16, y+43, box[0]+16, y+43-h], P.bg, 2.7, lit);
    }
  }
  g.tex('B \\times S \\times L \\times K \\times 2H', 1378, 564, 38, 'formula', {a: pair, color: P.white, write: pair});
  const clean = on(b, 'eliminated');
  g.path([[251, 690], [267, 707], [304, 661]], P.green, 4.2, clean, true);
  g.tex('O(T^3)', 411, 687, 46, 'formula', {a: on(b, 'cubic'), color: P.green});
  anchor(g, '消灭三次方重算 · Eliminates O(T³)', 242, 781, 30, clean);

  const bankLeft = 834, bankTop = 651, p = 105, slot = 89, settled = 7;
  const added = travel(b, 'memory', 'step');
  const a = on(b, 'cache');
  glass(g, [816, 629, 872, 109], P.cyan, a);
  ink(g, 'HBM KV Cache', 769, 682, 29, on(b, 'hbm'), P.white, 'right');
  for (let i=0; i<=settled; i++) {
    kvPair(g, bankLeft+i*p, bankTop, slot, 62, i, i===settled ? added*a : a);
  }
  // Every pass restarts at address zero. Fade between sweeps instead of
  // teleporting the reader across the bank when a new position is appended.
  const firstPass = travel(b, 'read', 'memory');
  const nextPass = ease((b.frame-b.row.cues.step)/(b.row.frames-1-b.row.cues.step));
  for (const [u, count] of [[firstPass, settled], [nextPass, settled+1]]) {
    const front = mix(bankLeft, bankLeft+(count-1)*p+slot, u);
    const visible = ease(u/.07)*ease((1-u)/.07);
    for (let i=0; i<count; i++) {
      const x = bankLeft+i*p, crossed = ease((front-x)/40);
      g.rect([x-3, bankTop-4, slot+6, 70], P.coral, 2.4, visible*crossed, true);
    }
    g.line([front, 642, front, 724], P.coral, 4, visible, false, true);
    point(g, front, 642, 5.2, P.coral, visible);
  }
  bracket(g, bankLeft, bankLeft+(settled-1+added)*p+slot, 750, -7, P.coral, on(b, 'entire'));
  anchor(g, '每步仍须整块重读 · Re-Read Every Step', 1684, 804, 32, on(b, 'read'), 'right');
}
