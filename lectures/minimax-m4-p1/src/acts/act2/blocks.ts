// Act 2.6–2.7: Eq 2's fine-grained block sparsity (same 2,048-token budget, 8× finer) and why 16 beats 1.
import {Clock, Stage, P, at, check, clamp, cross, hash, ink, mix, off, on, plaque, ramp} from './kit';

// ── 2.6 ─────────────────────────────────────────────────────────────────────
// One 6,144-token context drawn at 0.25 px/token. Upper: 48 blocks of 128, keep 16.
// Lower: 384 blocks of 16, keep 128. Both keep exactly 2,048 tokens.
const TX = 192, TW = 1536, NTOK = 6144, PX = TW/NTOK;
const UY = 270, LY = 610, TH = 60;
const CLUSTERS = Array.from({length:24}, (_, c) => {
  const centre = Math.trunc((c+.5)/24*NTOK+(hash(c, 1)-.5)*150);
  const n = 1+Math.trunc(hash(c, 2)*4);
  return Array.from({length:n}, (_, j) => centre+3*j);
});
const REL = CLUSTERS.flat();
const bigOf = (t:number) => Math.trunc(t/128), smallOf = (t:number) => Math.trunc(t/16);
const BIG = (() => {
  const count = new Array(48).fill(0);
  for (const t of REL) count[bigOf(t)]++;
  return count.map((n, i) => [n+hash(i, 9)*.01, i] as const).sort((p, q) => q[0]-p[0]).slice(0, 16).map(p => p[1]);
})();
const SMALL = (() => {
  const pick = new Set<number>();
  const seeds = CLUSTERS.map(cl => smallOf(cl[0]));
  for (const cl of CLUSTERS) for (const t of cl) pick.add(smallOf(t));
  for (let r = 1; pick.size < 128 && r < 40; r++)
    for (const s of seeds) {
      for (const d of [r, -r]) if (pick.size < 128 && s+d >= 0 && s+d < 384) pick.add(s+d);
    }
  return [...pick].sort((p, q) => p-q);
})();
const MISSED = CLUSTERS.filter(cl => !BIG.includes(bigOf(cl[0])));
export function blockSparse(g:Stage, b:Clock) {
  const f = b.frame;
  ink(g, 'Eq 2 · 细粒度块稀疏 · Fine-Grained Block Sparsity', 960, 150, 30, ramp(f, 0, 30)*mix(.6, 1, on(b, 'eq2')), P.white);
  // Upper track: MSA v1.
  const up = on(b, 'original', 40), upSel = on(b, 'k16', 40);
  ink(g, 'MSA (v1) · B_k = 128, k = 16', TX, 204, 26, up, P.gloss, 'left', 'formula');
  g.rect([TX, UY, TW, TH], P.axis, 1.5, up, true);
  for (let i = 0; i < 48; i++) {
    const x = TX+i*128*PX, picked = BIG.includes(i), a = ramp(f, at(b, 'bulky')+i*1.2, 18);
    g.rect([x+1.5, UY+4, 128*PX-3, TH-8], P.gloss, 1, a*.7);
    if (picked) g.data([x+1.5, UY+4, 128*PX-3, TH-8], P.gloss, .5*upSel);
  }
  const ticks = ramp(f, at(b, 'fine'), 50), miss = on(b, 'dispersed', 30);
  for (const t of REL) {
    const x = TX+t*PX, lost = !BIG.includes(bigOf(t));
    g.line([x, UY+8, x, UY+TH-8], lost ? P.coral : P.gold, 2, ticks*(lost ? mix(.9, 1, miss) : mix(.9, .55+.45*upSel, upSel)));
  }
  MISSED.forEach(cl => {
    const x = TX+cl[0]*PX;
    cross(g, x+3, UY-16, 7, P.coral, miss, 2.5);
  });
  ink(g, 'k × B_k = 16 × 128 = 2,048', TX+TW, 364, 26, on(b, 'k16'), P.gloss, 'right', 'number');
  // Centre, phase A: block size used to be chained to arithmetic intensity.
  const A = on(b, 'sustain', 36)*off(b, 'budget', 36), dec = on(b, 'decoupling', 40);
  plaque(g, [520, 401, 320, 118], P.gloss, 'B_k = 128', '粗大块', A, [30, 22], .45);
  plaque(g, [1080, 401, 320, 118], P.cyan, 'Arithmetic Intensity', '核函数算术强度', A, [26, 22], .45);
  const gap = 34*dec;
  g.line([844, 460, 960-gap, 460], P.gold, 3, A*mix(1, .5, dec));
  g.line([960+gap, 460, 1076, 460], P.gold, 3, A*mix(1, .5, dec));
  ink(g, 'Shared-KV MQA · 128 Query Heads', 1240, 552, 22, A*on(b, 'q128'), P.cyan);
  ink(g, '解耦 · Decoupled', 960, 418, 22, A*dec, P.gold);
  // Centre, phase B: same budget, eight times finer.
  const B = on(b, 'budget', 36);
  ink(g, 'Same 2,048-Token Budget · 维持 2,048 预算', 960, 432, 30, B, P.white);
  ink(g, '8× Finer Granularity · 粒度细化 8×', 960, 496, 36, on(b, 'x8'), P.gold);
  // Lower track: MSA2.
  const lo = on(b, 'bk16', 40), loSel = ramp(f, at(b, 'k128'), 60);
  ink(g, 'MSA2 · B_k = 16, k = 128', TX, 550, 26, lo, P.green, 'left', 'formula');
  g.rect([TX, LY, TW, TH], P.axis, 1.5, lo, true);
  SMALL.forEach((s, i) => {
    const x = TX+s*16*PX, a = ramp(f, at(b, 'k128')+i*.35, 14);
    g.data([x+.5, LY+4, 16*PX-1, TH-8], P.gold, .9*a*clamp(loSel*4));
  });
  for (const t of REL) {
    const x = TX+t*PX;
    g.line([x, LY+TH+6, x, LY+TH+20], P.gold, 2, lo*ticks);
  }
  CLUSTERS.forEach(cl => check(g, TX+cl[0]*PX-7, LY-14, 14, P.green, on(b, 'precisely', 30)));
  ink(g, 'k × B_k = 128 × 16 = 2,048', TX+TW, 730, 26, on(b, 'k128'), P.green, 'right', 'number');
  ink(g, '关键词元 · Relevant Tokens', TX, 730, 22, lo*ticks, P.gold, 'left');
  ink(g, 'MiniMax-M4 §2.1 · Eq 2', 1728, 830, 20, ramp(f, 0, 30), P.gloss, 'right', 'source');
}

// ── 2.7 ─────────────────────────────────────────────────────────────────────
// One 64-token window per column at 7 px/token; the same 8 relevant tokens in each.
const CX = [150, 730, 1310], CW = 460, SY = 312, SH = 48, TP = 7;
const HOT = [3, 5, 6, 9, 40, 41, 43, 46];
export function granularity(g:Stage, b:Clock) {
  const f = b.frame;
  const heads:[string, string, string, string, number][] = [
    [P.gloss, 'B_k = 128', 'Coarse · 粗粒度浪费', 'one', 0],
    [P.green, 'B_k = 16', 'Sweet Spot · 甜点', 'at16', 1],
    [P.coral, 'B_k = 1', 'Token-Level · 逐词元碎片', 'token', 2],
  ];
  for (const [color, en, zh, cue, i] of heads) {
    const a = i === 0 ? ramp(f, 0, 30) : on(b, cue, 36);
    plaque(g, [CX[i], 160, CW, 122], color, en, zh, a, [32, 24], .5);
    const x0 = CX[i]+(CW-64*TP)/2;
    g.rect([x0, SY, 64*TP, SH], P.axis, 1.5, a, true);
    for (const t of HOT) g.line([x0+(t+.5)*TP, SY+6, x0+(t+.5)*TP, SY+SH-6], P.gold, 2, a);
    if (i === 0) g.data([x0+2, SY+3, 64*TP-4, SH-6], P.gloss, .4*a);
    if (i === 1) for (const blk of [0, 2]) {
      g.data([x0+blk*16*TP+1.5, SY+3, 16*TP-3, SH-6], P.green, .45*a);
      for (let k = 1; k < 4; k++) g.line([x0+k*16*TP, SY-6, x0+k*16*TP, SY+SH+6], P.white, 1, .5*a);
    }
    if (i === 2) for (const t of HOT) g.dot(x0+(t+.5)*TP, SY+SH+22, 5, P.coral, a);
  }
  const x0 = CX[0]+(CW-64*TP)/2;
  ink(g, 'Wasted Tokens · 整块吞下无关词元', CX[0]+CW/2, 418, 22, ramp(f, 0, 30), P.gloss);
  ink(g, '2 Contiguous Blocks · 2 段连续块', CX[1]+CW/2, 418, 22, on(b, 'at16'), P.green);
  ink(g, '8 Scattered Reads · 8 次零散读取', CX[2]+CW/2, 418, 22, on(b, 'frag'), P.coral);
  void x0;
  // Token-level red flags.
  const flags:[string, string, string][] = [
    ['shrinks', '16× Candidate Explosion', '候选池膨胀 16×'],
    ['bits', 'Wide Index Bits', '索引位宽膨胀'],
    ['frag', 'Random I/O Fragmentation', '随机 I/O 碎片化'],
  ];
  flags.forEach(([cue, en, zh], i) => {
    const a = on(b, cue, 30);
    const top = 452+i*128;
    g.glass([CX[2], top, CW, 114], P.coral, .45*a);
    cross(g, CX[2]+36, top+57, 9, P.coral, a, 3);
    ink(g, en, CX[2]+76, top+33, 26, a, P.white, 'left');
    ink(g, zh, CX[2]+76, top+81, 22, a, P.gloss, 'left');
  });
  // The sweet spot.
  const pool = on(b, 'x16', 30);
  plaque(g, [CX[1], 452, CW, 112], P.green, '16× Smaller Candidate Pool', '候选池缩小 16×', pool, [26, 22], .5);
  check(g, CX[1]+28, 508, 20, P.green, pool);
  ink(g, 'Compact Top-k Index Bits · 索引位宽紧凑', CX[1]+CW/2, 595, 22, on(b, 'bits'), P.white);
  const cont = on(b, 'contiguous', 36), page = on(b, 'ssd', 30);
  ink(g, '连续对齐 HBM 与 SSD · Contiguous HBM & SSD', CX[1]+CW/2, 639, 22, cont, P.white);
  const bx = CX[1]+30, bw = (CW-60)/16;
  for (let k = 0; k < 16; k++) {
    const a = ramp(f, at(b, 'contiguous')+3*k, 16);
    g.data([bx+k*bw+1, 688, bw-2, 40], P.green, .88*a);
  }
  const burst = on(b, 'hbm', 30);
  g.line([bx, 708, mix(bx, bx+16*bw, ramp(f, at(b, 'hbm'), 40)), 708], P.white, 2.5, burst, true);
  g.rect([bx-10, 678, 16*bw+20, 60], P.gold, 2, page, true, true);
  ink(g, '4 KiB SSD Page · 页粒度对齐', CX[1]+CW/2, 773, 22, page, P.gold);
  ink(g, '→ Act 4 · 第 4 幕字节账', CX[1]+CW/2, 823, 22, on(b, 'act4'), P.gloss);
  // The coarse column's own note.
  plaque(g, [CX[0], 452, CW, 112], P.gloss, 'Original MSA Selection', '粗块：选中即整块读取', on(b, 'stops', 36)*.9, [26, 22], .4);
}
