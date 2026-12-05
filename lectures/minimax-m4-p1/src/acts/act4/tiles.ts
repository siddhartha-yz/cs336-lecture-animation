// Logical addresses, storage pages and packed GPU keys all start with the same 16-token block.
import {Clock, Stage, P, arc, at, ink, mix, on, ramp, trace, type XY} from './kit';

const picked = [2, 5, 0, 4];
export function gatherTile(g:Stage, b:Clock) {
  const intro = b.intro(.55), chosen = on(b, 'tiny'), split = on(b, 'decouple');
  ink(g, '逻辑选择块与计算瓦片', 960, 160, 42, intro);
  ink(g, 'Logical Selection   /   Hardware Compute', 960, 220, 30, intro, P.gloss);
  ink(g, '1M-token Context · 长序列', 490, 271, 28, intro, P.lightCyan);
  ink(g, 'Large MMA Tile · 计算瓦片', 1488, 320, 30, split, P.green);
  g.rect([1252, 380, 472, 276], P.green, 2, split, true);
  const gather = on(b, 'gather', 55);
  for (let row = 0; row < picked.length; row++) {
    const sy = 315 + 128*row, dy = 387 + 67*row;
    for (let col = 0; col < 7; col++) {
      const x = 183 + 90*col;
      g.rect([x, sy, 76, 54], P.axis, 1.5, intro, true);
    }
    const sx = 183 + 90*picked[row];
    const t = ramp(b.frame, at(b, 'assembles') + row*28, 144);
    const guide:XY[] = Array.from({length:33}, (_, i) => {
      const u = i/32, bend = u*u*(3-2*u);
      return [mix(830, 1240, u), mix(sy+27, dy+30, bend)];
    });
    g.path(trace(guide, gather), P.gold, 2, .7*gather);
    // Keep the block's address visible as its payload moves to its MMA row.
    const x = mix(sx, 1260, t), y = mix(sy, dy, t);
    g.data([x, y, mix(76, 456, t), mix(54, 60, t)], P.cyan, chosen*.86);
    g.data([1260, dy, 456, 60], P.green, .88*ramp(t,.90,.10));
  }
  ink(g, '16 tokens / block', 490, 801, 28, chosen, P.lightCyan);
  ink(g, 'Sparse Gather · 稀疏聚合', 1030, 785, 26, on(b, 'qouter'), P.gold);
  ink(g, 'Full MMA · 满瓦片计算', 1490, 801, 28, on(b, 'full'), P.green);
  ink(g, '8× Finer Selection · 选块粒度细化 8×', 490, 854, 24, on(b, 'finer'), P.gloss);
}

export function pageFit(g:Stage, b:Clock) {
  const intro = b.intro(.5), tokens = on(b, 'tok16'), dims = on(b, 'dim256', 65);
  ink(g, '从 KV 逻辑块到 SSD 物理页', 960, 160, 40, intro);
  g.rect([405, 207, 1150, 94], P.axis, 1.5, on(b,'multiply'), true);
  ink(g, '16 tokens', 540, 254, 36, tokens, P.cyan);
  ink(g, '×  256 dims', 840, 254, 36, dims, P.lightCyan);
  ink(g, '×  1 B', 1120, 254, 36, on(b, 'byte1'), P.gold);
  ink(g, '=  4,096 B', 1410, 254, 36, on(b, 'b4096'), P.green);
  const slot:XY = [544, 560], w = 832, h = 144;
  const fit = ramp(b.frame, at(b,'every'), at(b,'aligns')+36-at(b,'every'));
  const y = mix(350, slot[1], fit);
  // 16 equal token columns. Each column grows to the shared vector's full depth.
  for (let i=0; i<16; i++) {
    const x = slot[0]+52*i;
    g.rect([x, y, 52, h], P.axis, 1, intro, true);
    g.data([x+2, y+h*(1-dims)+2, 48, (h-4)*dims], P.cyan, .86*dims);
    for (let j=1; j<8; j++) {
      const yy = y+h*j/8;
      g.line([x+2, yy, x+50, yy], P.bg, 1, .68*dims*on(b, 'eightbit'));
    }
  }
  const page = on(b,'page');
  g.rect([slot[0]-3, slot[1]-3, w+6, h+6], P.green, 2, on(b,'alignment'), true);
  ink(g, '4 KiB NVMe SSD Page · 单页整读', 960, 768, 32, page, P.green);
  const read = on(b,'amplification', 45);
  const gauges = [[310, 'Read Amplification', '1.0×'], [1610, 'Unused Bytes', '0 B']] as const;
  gauges.forEach(([x, label, value]) => {
    g.path(arc(x, 564, 104, Math.PI, 2*Math.PI), P.axis, 3, on(b,'alignment'), true);
    const theta = mix(2*Math.PI, Math.PI, fit);
    g.line([x, 564, x+83*Math.cos(theta), 564+83*Math.sin(theta)], P.green, 3, page*(1-read));
    g.dot(x-104, 564, 6, P.green, read);
    ink(g, value, x, 555, 40, read, P.green, 'center', 'number');
    ink(g, label, x, 624, 26, page, P.gloss);
  });
}

// Illustrative packed words. Scores 1, 0.5, 2 and 4 are positive FP16 values
// with their sign bit flipped for an order-preserving unsigned comparison.
const keys = [0xbc000001, 0xb8000002, 0xc0000003, 0xc4000004];
const pairWinners = [Math.max(keys[0],keys[1]), Math.max(keys[2],keys[3])];
const winningKey = Math.max(...pairWinners);
const bit = (word:number, i:number) => (word >>> (31-i)) & 1;

function keyGlyph(g:Stage, word:number, x:number, y:number, w:number, a:number) {
  g.data([x-w/2, y-10, w/2, 20], P.gold, .88*a);
  g.data([x, y-10, w/2, 20], P.blue, .88*a);
  for (let i=0; i<32; i++) {
    const px = x-w/2+(i+.5)*w/32;
    if (bit(word,i)) g.line([px,y-6,px,y+6], P.bg, 2, a);
  }
}

export function packedKeys(g:Stage, b:Clock) {
  const intro = b.intro(.5), ids = on(b,'fits'), score = on(b,'fp16');
  ink(g, 'TopK · 在原序列中选块', 960, 156, 40, intro);
  ink(g, '1,048,576 ÷ 16', 695, 238, 44, on(b,'dividing'), P.white);
  ink(g, '= 65,536 = 2^16', 1180, 238, 44, on(b,'k65536'), P.gold);
  g.line([525, 282, 1395, 282], P.axis, 1.5, on(b,'dividing'), false, true);
  const x = 272, cell = 43, y = 384;
  ink(g, 'FP16 Score · 保序编码', 616, 324, 28, score, P.gold);
  ink(g, 'Block ID · 0–65,535', 1304, 324, 28, ids, P.blue);
  for (let i=0; i<32; i++) {
    const a = i<16 ? score : ids;
    g.rect([x+i*cell, y, cell-3, 82], P.axis, 1.5, intro, true);
    g.data([x+i*cell+2, y+2, cell-7, 78], i<16 ? P.gold : P.blue, .86*a);
    if (bit(winningKey,i)) {
      const px = x+(i+.5)*cell;
      g.line([px,y+20,px,y+62], P.bg, 3, on(b,'sort')*a);
    }
  }
  ink(g, 'High 16 bits · 高位', 616, 511, 26, score, P.gold);
  ink(g, 'Low 16 bits · 低位', 1304, 511, 26, ids, P.blue);
  ink(g, '32-bit Native Key · 原生打包键', 960, 581, 30, on(b,'key32'), P.white);
  // Two pairwise comparisons, then a subgroup reduction. The halves travel together.
  const compare = on(b,'comparisons', 45), reduce = on(b,'subgroup', 50);
  [420, 780, 1140, 1500].forEach((from,i) => {
    const to = i<2 ? 600 : 1320;
    g.line([from, 646, to, 704], P.axis, 2, on(b,'topk'), false, true);
    const winner = keys[i]===pairWinners[i<2 ? 0 : 1];
    keyGlyph(g, keys[i], mix(from,to,compare), mix(646,704,compare), 120,
      on(b,'letting')*(winner ? 1-reduce : 1-compare));
  });
  [600,1320].forEach((from,i) => {
    g.line([from,704,960,765], P.axis, 2, on(b,'topk'), false, true);
    keyGlyph(g, pairWinners[i], mix(from,960,reduce), mix(704,765,reduce), 120,
      compare*(pairWinners[i]===winningKey ? 1 : 1-reduce));
  });
  ink(g, 'GPU Subgroup Reduction · 比较保留分数与块号', 960, 840, 28, on(b,'sort'), P.gloss);
}
