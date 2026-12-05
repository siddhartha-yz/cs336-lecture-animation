// Act 2.1–2.2: the MSA2 two-branch circuit across 68 layers, and MSA v1's three bottlenecks → four advances.
import {Clock, Stage, P, at, brace, clamp, cycle, hash, ink, mix, off, on, packet, plaque, ramp, trace, type XY} from './kit';

// ── 2.1 ─────────────────────────────────────────────────────────────────────
// Causal context strip: 31 history blocks + the current query block; the index branch scores
// every block, keeps the top 6, and the main branch runs exact softmax over those tokens only.
const SX = 480, SY = 762, SW = 1280, SH = 40, NB = 32, BW = SW/NB;
const bx = (i:number) => SX+i*BW;
const SCORE = Array.from({length:NB-1}, (_, i) => .22+.78*hash(i, 3));
const PICK = SCORE.map((s, i) => [s, i] as const).sort((p, q) => q[0]-p[0]).slice(0, 6).map(p => p[1]).sort((p, q) => p-q);
const BAR_BOTTOM = 756, BAR_MAX = 84;
const SLAT_X = 150, SLAT_W = 168, SLAT_TOP = 196, SLAT_BOTTOM = 836, LAYERS = 68, HOT = 41;
const slatY = (r:number) => SLAT_TOP+(SLAT_BOTTOM-SLAT_TOP)*r/LAYERS;
const MAIN:[number, number, number, number] = [480, 200, 640, 340];
const INDEX:[number, number, number, number] = [1240, 200, 520, 230];

export function foundation(g:Stage, b:Clock) {
  const f = b.frame;
  // Chapter card, retiring as Figure 3 is named.
  const card = ramp(f, 0, 30)*off(b, 'fig', 40);
  ink(g, '第 2 幕 · Act 2', 1120, 330, 36, card, P.gold);
  ink(g, 'MSA2', 1120, 440, 110, card*on(b, 'msa2', 30), P.white, 'center', 'anchor');
  ink(g, 'MiniMax Sparse Attention 2 · 第 2 代稀疏注意力', 1120, 440, 44, card*off(b, 'msa2', 30), P.white);
  ink(g, '共享 KV · 细粒度块 · 压缩索引 · 2 层前瞻', 1120, 540, 28, card*on(b, 'engine', 40), P.gloss);
  // 68 attention layers, all MSA2; one is opened up.
  const stack = ramp(f, 0, 40), all = on(b, 'l68', 40), hot = on(b, 'two', 40);
  ink(g, '全 68 层 MSA2', SLAT_X+SLAT_W/2, 115, 24, stack, P.white);
  ink(g, 'All 68 Layers', SLAT_X+SLAT_W/2, 158, 22, stack*mix(.6, 1, all), P.cyan);
  for (let r = 0; r < LAYERS; r++) {
    const y = slatY(r), a = ramp(f, 4+r*.6, 24);
    g.rect([SLAT_X, y, SLAT_W, 4.5], P.axis, 1, a*(1-all), true);
    g.data([SLAT_X, y, SLAT_W, 4.5], r === HOT ? P.gold : P.cyan, a*all*(r === HOT ? mix(.7, 1, hot) : mix(.75, .4, hot)));
  }
  const hy = slatY(HOT)+2;
  g.line([SLAT_X+SLAT_W+6, hy, 420, 170], P.gold, 1.5, .7*hot, false, false, true);
  g.line([SLAT_X+SLAT_W+6, hy, 420, 870], P.gold, 1.5, .7*hot, false, false, true);
  g.rect([420, 170, 1400, 700], P.axis, 1.5, hot, true, true);
  if (hot <= 0) return;
  // Context strip and the current query.
  const strip = on(b, 'two', 50);
  for (let i = 0; i < NB; i++) {
    const q = i === NB-1, a = strip*ramp(f, at(b, 'two')+i*1.5, 20);
    if (q) g.data([bx(i)+2, SY, BW-4, SH], P.gold, .9*a);
    else g.rect([bx(i)+2, SY, BW-4, SH], P.lightCyan, 1.5, a, true);
  }
  ink(g, '因果历史上下文 · Causal Context (Block Granularity)', SX+(SW-BW)/2, 838, 24, strip, P.lightCyan);
  ink(g, 'x_i', bx(NB-1)+BW/2, 838, 26, strip, P.gold, 'center', 'formula');
  // Right: the lightweight index branch scans and scores every block.
  const ia = on(b, 'right', 36);
  plaque(g, INDEX, P.purple, 'Index Branch · 轻量索引分支', 'Lightweight Block Selector', ia, [30, 24], .5);
  const s0 = at(b, 'causal'), s1 = at(b, 'sparse');
  const sweep = clamp((f-s0)/(s1-s0));
  if (sweep > 0 && sweep < 1) {
    const x = mix(SX, bx(NB-1), sweep);
    g.line([x, SY-112, x, SY+SH+6], P.purple, 2.5, ia*clamp(sweep*12)*clamp((1-sweep)*12));
  }
  const sel = on(b, 'sparse', 30), mainOn = on(b, 'left', 36);
  for (let i = 0; i < NB-1; i++) {
    const pass = s0+(s1-s0)*(i+.5)/(NB-1), grow = ramp(f, pass, 14);
    const picked = PICK.includes(i), h = BAR_MAX*SCORE[i]*grow;
    if (picked) {
      g.data([bx(i)+8, BAR_BOTTOM-h, BW-16, h], P.purple, .85*grow*(1-sel));
      g.data([bx(i)+8, BAR_BOTTOM-h, BW-16, h], P.gold, .92*grow*sel);
    } else g.data([bx(i)+8, BAR_BOTTOM-h, BW-16, h], P.purple, grow*mix(.85, .32, sel));
    if (picked) g.data([bx(i)+2, SY, BW-4, SH], P.gold, .9*sel);
  }
  // Gold selection links from the index branch to the chosen blocks.
  PICK.forEach((i, k) => {
    const x = bx(i)+BW/2, t = ramp(f, s1+6*k, 40);
    const path:XY[] = [[INDEX[0]+INDEX[2]/2, INDEX[1]+INDEX[3]], [x, BAR_BOTTOM-BAR_MAX-20]];
    g.path(trace(path, t), P.gold, 2, .85*ia*(1-mainOn));
  });
  // Left: the main branch pulls only the selected tokens and runs exact softmax on them.
  plaque(g, [MAIN[0], MAIN[1], MAIN[2], 110], P.cyan, 'Main Branch · 主干精确 Softmax', 'Exact Softmax over Selected Tokens', mainOn, [30, 24], .5);
  g.glass(MAIN, P.cyan, .2*mainOn);
  const m0 = at(b, 'main');
  PICK.forEach((i, k) => {
    const from:XY = [bx(i)+BW/2, SY-4], to:XY = [MAIN[0]+70+k*100, MAIN[1]+MAIN[3]];
    const u = (f-m0-10*k)/80;
    packet(g, [from, to], u, P.gold, mainOn, 7);
  });
  const ex = on(b, 'exact', 40);
  const logits = PICK.flatMap((i, k) => [0, 1, 2, 3].map(j => SCORE[i]*2.4+1.4*hash(i, j+7)+.2*k));
  const mx = Math.max(...logits), w = logits.map(v => Math.exp(v-mx)), z = Math.max(...w);
  logits.forEach((_, n) => {
    const k = Math.trunc(n/4), j = n%4, x = MAIN[0]+44+k*100+j*16, h = 96*w[n]/z*ramp(f, at(b, 'exact')+3*n, 24);
    g.data([x, 470-h, 11, h], P.cyan, .9*ex);
  });
  g.line([MAIN[0]+30, 472, MAIN[0]+MAIN[2]-30, 472], P.axis, 1.5, ex);
  ink(g, '仅选中词元 · Selected Tokens Only', MAIN[0]+MAIN[2]/2, 510, 22, ex, P.gloss);
  // Outcome chips.
  const cut = on(b, 'quadratic', 36), rec = on(b, 'recall', 24);
  g.glass([480, 576, 420, 64], P.coral, .45*cut);
  ink(g, '削减 O(n²) 开销 · Quadratic Cut', 690, 608, 24, cut);
  g.glass([920, 576, 420, 64], P.green, .45*rec);
  ink(g, '长程精准检索 · Sharp Recall', 1130, 608, 24, rec);
}

// ── 2.2 ─────────────────────────────────────────────────────────────────────
type Mod = [cue:string, en1:string, en2:string, zh:string, color:string];
const MODS:Mod[] = [
  ['shared', 'Shared-KV MQA', '+ Rotary-Free V', '共享 KV + 去旋转 Value', P.green],
  ['fine', 'Fine-Grained Blocks', 'B_k = 16, k = 128', '细粒度块稀疏', P.cyan],
  ['idx', 'Compressed Indexer', '4× Keys · H_I = 16', '压缩多头索引器', P.purple],
  ['look', 'Indexer Lookahead', 'm = 2 Layers', '2 层索引前瞻', P.gold],
];
const MX = (i:number) => 150+i*415, MY = 500, MW = 395, MH = 215;
const LOOP:XY[] = [[138, 488], [1802, 488], [1802, 727], [138, 727], [138, 488]];
const TAGS:[cue:string, en:string, zh:string][] = [
  ['kv', 'KV Cache Capacity', '键值缓存容量过大'],
  ['arith', 'Arithmetic Intensity', '核函数算术强度偏低'],
  ['indexing', 'Long-Context Indexing', '长序列索引开销过重'],
];
export function overview(g:Stage, b:Clock) {
  const f = b.frame, v1 = ramp(f, 0, 30);
  plaque(g, [150, 170, 330, 120], P.gloss, 'MSA (v1)', '第 1 代双分支稀疏注意力', v1, [34, 22], .45);
  ink(g, 'Frontier Scale · 前沿参数规模', 315, 336, 24, on(b, 'frontier'), P.white);
  ink(g, '1M-Token Context · 100 万词元', 315, 380, 24, on(b, 'million'), P.white);
  const lab = on(b, 'bottlenecks');
  ink(g, '3 个瓶颈 · Bottlenecks', 1145, 136, 26, lab, P.coral);
  g.line([490, 230, 512, 230], P.coral, 2, lab, true);
  TAGS.forEach(([cue, en, zh], i) => {
    const a = on(b, cue), x = 520+i*430;
    plaque(g, [x, 170, 390, 120], P.coral, en, zh, a, [28, 24], .45);
  });
  // Break all three: four advances, interlocking in one loop.
  const brk = on(b, 'brk', 30);
  g.line([960, 316, 960, 398], P.gold, 4, brk, true);
  ink(g, 'MSA2 · 4 项演进 · Advances', 960, 444, 30, on(b, 'msa2'), P.gold);
  const loop = ramp(f, at(b, 'four'), 70);
  g.path(trace(LOOP, loop), P.gold, 2.5, .8);
  MODS.forEach(([cue, en1, en2, zh, color], i) => {
    const x = MX(i), slot = ramp(f, at(b, 'four')+12*i, 30), a = on(b, cue, 30);
    g.rect([x, MY, MW, MH], P.axis, 1.5, slot*(1-a), true, true);
    g.glass([x, MY, MW, MH], color, .5*a);
    ink(g, String(i+1), x+40, MY+38, 40, slot, P.gold, 'center', 'number');
    ink(g, en1, x+MW/2, MY+92, 28, a);
    ink(g, en2, x+MW/2, MY+138, 24, a, P.gold, 'center', 'formula');
    ink(g, zh, x+MW/2, MY+180, 24, a, P.gloss);
  });
  // Pulse travelling round the loop once every advance is named.
  const d = at(b, 'derive');
  if (f >= d-20) {
    const u = cycle(f-d, 150);
    packet(g, LOOP, u, P.gold, ramp(f, d-20, 20), 8);
  }
  const p1 = on(b, 'fine', 36), p2 = on(b, 'look', 36);
  brace(g, 150, 955, 746, 22, P.green, p1);
  ink(g, '共享 KV + 细粒度块 · Shared-KV & B_k=16', 552, 806, 24, p1, P.white);
  brace(g, 980, 1790, 746, 22, P.purple, p2);
  ink(g, '压缩索引 + 2 层前瞻 · 4× Indexer & m=2 Lookahead', 1385, 806, 24, p2, P.white);
}
