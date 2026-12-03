import {bracket, code, ease, enter, four, heading, indexed, inFlight, leave, matrix, mix, on, P, ranks,
  span, term, text, type Scene, type Stage} from './ink';

// The same row cuts that select the B axis here become the four CUDA inputs.
export const testbed: Scene = (g, b) => {
  heading(g, b, '四层实验台', '4-layer MLP');
  const axes = on(b, 'axes', 48), batch = on(b, 'batch'), dim = on(b, 'dimension');
  const flops = on(b, 'flops'), choose = on(b, 'slice', 70);
  const scan = mix(277, 718, span(b, 'mlp', 'flops'));
  code(g, 'x', 295, 211, 31);
  text(g, 'B = 128', 352, 211, 28, P.green, batch, 'left', 'mono');
  text(g, 'D = 1024', 524, 211, 28, P.lightCyan, dim, 'left', 'mono');
  for (const i of four) {
    const y = 277 + 121*i;
    matrix(g, [300, y - 33, 69, 69], P.lightCyan, .74, P.white);
    if (i < 3) g.line([335, y + 45, 335, y + 78], P.lightCyan, 2, .75, true, true);
    indexed(g, 'W', String(i+1), 438, y, 39);
    text(g, '1024 × 1024', 478, y, 29, P.lightCyan, dim, 'left');
    const active = Math.exp(-((scan-y)**2) / 4200) * inFlight(span(b, 'mlp', 'flops'));
    g.rect([293, y - 40, 83, 83], P.gold, 3, active);
    if (i < 3) text(g, 'GELU', 421, y + 58, 22, P.green, on(b, 'gelu', 28), 'left');
  }
  bracket(g, 295, 653, 752, -12, P.lightCyan, .75);
  text(g, 'L = 4', 474, 793, 31);

  const script = leave(axes);
  term(g, '前向', 'Forward', 963, 255, 35, script, 'left', P.lightCyan);
  g.line([963, 302, 1693, 302], P.axis, 1.6, script, false, true);
  code(g, 'for param in params:', 973, 365, 35, script);
  code(g, '    x = x @ param', 973, 433, 35, script*(.28+.72*on(b,'pytorch',45)));
  code(g, '    x = F.gelu(x)', 973, 501, 35, script*(.22+.78*on(b,'gelu')), P.green);
  const bar = script * flops;
  text(g, 'Transformer FLOPs', 973, 623, 29, P.white, bar, 'left');
  g.rect([973, 666, 482, 28], P.lightCyan, 1.5, bar, true);
  g.data([973, 666, 482*.80, 28], P.green, bar);
  text(g, 'MLP ≈ 80%', 1487, 679, 30, P.green, bar, 'left');

  const diagrams = enter(axes);
  const names = ['Batch', 'Width', 'Depth'], letters = ['B', 'D', 'L'];
  const colors = [P.green, P.orange, P.purple] as const;
  const cues = ['batchAxis','widthAxis','depthAxis'];
  for (const j of [0, 1, 2]) {
    const scale = j === 0 ? 1+.16*choose : 1;
    const w = 184*scale, h = 170*scale, x = 994+j*272-w/2, y = 470-h/2;
    const a = diagrams * mix(.46, 1, on(b, cues[j])) * (j ? mix(1, .21, choose) : 1);
    const c = colors[j];
    text(g, letters[j], x+w/2, 294, 59, c, a);
    if (j === 2) {
      for (const i of four) g.data([x, y+i*44, w, 33], c, .85*a);
    } else {
      g.glass([x, y, w, h], c, a);
      for (const i of [1,2,3]) {
        if (j === 0) g.line([x, y+h*i/4, x+w, y+h*i/4], c, 3, a);
        else g.line([x+w*i/4, y, x+w*i/4, y+h], c, 3, a);
      }
    }
    text(g, names[j], x+w/2, 623, 35, P.white, a);
  }
  g.line([872, 470, mix(872,1116,choose), 470], P.gold, 3, choose, false, true);
  term(g, '切批次', 'Data parallelism', 904, 746, 32, choose, 'left', P.green);
};

export const slicing: Scene = (g, b) => {
  heading(g, b, '批次切片', 'Batch sharding');
  const cut = on(b, 'cut', 78), apart = span(b, 'cut', 'local'), disk = on(b, 'disk', 54);
  text(g, '128 × 1024', 530, 209, 42, P.white, leave(disk));
  code(g, 'memmap[start:end]', 341, 209, 33, enter(disk), P.green);
  text(g, '128 / 4 = 32', 1375, 209, 41, P.gold, on(b, 'local'));
  // Start with one address space. A row acquires its rank colour as the
  // partition opens, then its exact slice travels to the matching CUDA device.
  g.rect([307,333,448,328],P.lightCyan,2,1-apart,true);
  for (let col=1; col<8; col++) {
    const x=307+448*col/8;
    g.line([x,333,x,661],P.lightCyan,1.4,.6*(1-apart));
  }
  const sweep = span(b,'divide','shape');
  g.line([307,333+328*sweep,755,333+328*sweep],P.lightCyan,2.5,inFlight(sweep));
  for (const r of four) {
    const c = ranks[r], deviceY=314+132*r, y = mix(374+82*r, deviceY, apart);
    const assign = on(b, 'rank'+r, 64);
    const x = 307, w = 448, h = 82;
    g.glass([x, y-h/2, w, h], c, .96*cut);
    for (const k of [1,2,3]) {
      const yy = y - h/2 + h*k/4;
      g.line([x+mix(20,245,apart), yy, x+w-20, yy], P.lightCyan, 1.5, .68*(1-cut));
      g.line([x+mix(20,245,apart), yy, x+w-20, yy], c, 1.5, .82*cut);
    }
    const sliceLabel=ease((apart-.88)/.12)*(.22+.78*assign);
    text(g, '[' + r*32 + ':' + (r+1)*32 + ']', x+118, y, 32, P.white, sliceLabel, 'center', 'mono');
    g.line([785, y, 1133, deviceY], c, 2, .23 + .65*assign, true, true);
    const px = mix(802, 1122, assign), py=mix(y,deviceY,assign);
    g.data([px-22, py-10, 44, 20], c, inFlight(assign));
    g.glass([1163, deviceY-42, 445, 84], c, mix(.28, 1, assign));
    g.rect([1163,deviceY-42,445,84],c,3,inFlight(span(b,'cuda','disk')));
    text(g, 'cuda:'+r, 1266, deviceY, 31, P.white, .52+.48*assign, 'center', 'mono');
    text(g, '32 × 1024', 1492, deviceY, 29, P.white, assign);
    if (r < 3) {
      const bladeY = mix(415+82*r, 380+132*r, apart);
      g.line([x-14, bladeY, mix(x-14, x+w+14, cut), bladeY],
        P.gold, 3, inFlight(apart), false, true);
    }
  }
  term(g, '局部读取', 'Per-rank data shard', 961, 825, 30, disk);
};

function modelLane(g: Stage, r: number, opacity: number, weights: number, adam: number) {
  const y = 279 + 141*r, c = ranks[r];
  text(g, 'rank '+r, 243, y, 30, c, opacity, 'center', 'mono');
  g.glass([350, y-30, 164, 60], c, opacity);
  text(g, '32 × 1024', 432, y, 26, P.white, opacity);
  for (const j of four) {
    const x = 614 + 161*j;
    matrix(g, [x, y-32, 64, 64], P.lightCyan, opacity*weights, P.white);
    g.line([x-73, y, x-18, y], c, 2, opacity*.72, true);
  }
  g.glass([1480, y-35, 197, 70], P.purple, .28*opacity + .72*opacity*adam);
  text(g, 'AdamW', 1578, y, 29, P.white, opacity*adam, 'center', 'mono');
}
export const replicas: Scene = (g, b) => {
  heading(g, b, '本卡前反传', 'Local forward & backward');
  const adam = on(b, 'adam'), focus = on(b, 'forward', 55);
  const fwd = span(b, 'sample', 'loss'), back = span(b, 'backward', 'localGrad');
  text(g, '4 × (1024 × 1024)', 888, 202, 29, P.lightCyan, on(b, 'size'));
  text(g, 'm, v', 1578, 201, 29, P.purple, adam);
  for (const r of four) {
    const a = r === 2 ? 1 : mix(1, .21, focus), y = 279 + 141*r;
    const copy = r === 0 ? on(b,'weights',55) : on(b,'replicas',54,r*11-7);
    modelLane(g, r, a, .16+.62*copy+.22*on(b,'identical',42), adam);
    const shown = r === 2 ? on(b,'loss') : .21*on(b,'loss');
    indexed(g, 'loss', String(r), 1310, y, 32, ranks[r], shown);
  }
  const laneY = 279+2*141+55;
  g.line([443, laneY, 1290, laneY], P.gold, 2, focus*.55);
  g.dot(mix(443,1290,fwd), laneY, 9, P.gold, inFlight(fwd), true);
  g.dot(mix(1290,443,back), laneY, 9, P.green, inFlight(back), true);
  g.line([1290, laneY-6, 1290, laneY-27], P.gold, 2, on(b, 'loss'));
  const loss = on(b,'loss',30), reverse = on(b,'backward',27);
  code(g, 'x = F.gelu(x @ param)', 354, 818, 29, focus*leave(loss), P.gold);
  code(g, 'loss = x.square().mean()', 354, 818, 29, enter(loss)*leave(reverse), P.gold);
  code(g, 'loss.backward()', 354, 818, 29, enter(reverse), P.green);
  indexed(g, 'grad', '2', 1080, 815, 34, P.green, on(b, 'localGrad'));
};
