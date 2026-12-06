// Act 4.7–4.9: logical blocks vs compute tiles, the 4 KiB page coincidence, 65,536 blocks and 32-bit keys.
import {
  Clock, Stage, P, at, bez, check, clamp, col, ink, intervals, mix, mono, off, on, ramp, sCtl, tex, texW,
  vB, vDh, type XY,
} from './kit';

// ── 4.7 ─────────────────────────────────────────────────────────────────────
const SEL = [7, 16, 29, 38, 47, 58, 66, 75];
export function gatherTile(g:Stage, b:Clock) {
  const f = b.frame;
  g.camera(mix(1, 1.03, ramp(f, at(b, 'qouter'), 600)), 0, 0, [960, 450]);
  const SX = 140, SW = 1640, SY = 150, SH = 50, N = 82, CW = SW/N;
  const TX = 600, TW = 720, TY = 560, RH = 36;
  // The million-token sequence; tiny 16-token blocks light up wherever evidence is.
  const seq = clamp(f/18);
  const pick = (i:number) => { const k = SEL.indexOf(i); return k < 0 ? 0 : ramp(f, at(b, 'tiny')+14*k, 24); };
  intervals(g, [SX, SY, SW, SH], N, seq, {base:.24, lit:pick, glow:10});
  ink(g, '1M-Token Context · 百万词元上下文', SX, 112, 26, seq, P.white, 'left');
  ink(g, '16-Token Logical Blocks · 逻辑块', SX+SW, 112, 26, on(b, 'tiny', 30), P.cyan, 'right');
  const fine = on(b, 'finer', 30);
  tex(g, `8\\times`, SX, 250, 36, {align:'left', a:fine, write:on(b, 'finer', 36), color:P.cyan});
  ink(g, 'Finer Selection · 更细粒度选择', SX+texW('8\\times', 36)+22, 250, 26, fine, P.cyan, 'left');
  // The principle, stated once, then the funnel takes its place.
  const title = on(b, 'decouple', 36)*off(b, 'gather', 40);
  ink(g, 'Logical Blocks ≠ Compute Tiles', 960, 384, 46, title, P.white);
  ink(g, '逻辑选择块与硬件计算瓦片彻底解耦', 960, 446, 30, title, P.gloss);
  // The compute tile: a ghost first, then large and regular.
  const ghost = on(b, 'compute', 30), big = on(b, 'large', 40);
  g.rect([TX, TY, TW, 8*RH], P.green, 2, ghost*mix(.4, 1, big), true, big < .5);
  for (let c = 1; c < 16; c++) g.line([TX+c*TW/16, TY, TX+c*TW/16, TY+8*RH], P.green, 1, .16*ghost);
  ink(g, 'Large MMA Compute Tile', TX-24, 680, 26, big, P.green, 'right');
  ink(g, '大计算瓦片 · Tensor Cores', TX-24, 718, 24, big, P.gloss, 'right');
  ink(g, 'Saturate Peak · 跑满吞吐', TX+TW+24, 680, 26, on(b, 'saturate', 30), P.gloss, 'left');
  // Sparse gather: a gold funnel and S-shaped lanes from each selected block to a tile row.
  const fn = on(b, 'gather', 50);
  g.zoomRibbon([SX, SX+SW, SY+SH], [TX, TX+TW, TY], P.gold, {fill2:P.orange, line:P.gold, st:1.5, a:.55*fn, fillAlpha:.07, t:fn});
  // Labels sit right of the funnel mouth, clear of every falling block.
  ink(g, 'Sparse Gather · 稀疏聚合', TX+TW+24, 588, 30, fn, P.gold, 'left');
  ink(g, 'Q-outer Traversal', TX+TW+24, 636, 24, on(b, 'qouter', 30)*fn, P.cyan, 'left');
  SEL.forEach((s, i) => {
    const p0:XY = [SX+(s+.5)*CW, SY+SH], p1:XY = [TX+TW/2, TY+RH*i+RH/2];
    const [a, c1, c2, d] = sCtl(p0, [p1[0], TY-8]);
    g.bezier(a, c1, c2, d, P.white, {st:1.6, a:.42*fn, t:ramp(f, at(b, 'gather')+6*i, 50), glow:5});
    const t = ramp(f, at(b, 'assembles')+22*i, 70);
    if (t <= 0) return;
    const [x, y] = t < .82 ? bez(a, c1, c2, d, t/.82) : [mix(d[0], p1[0], (t-.82)/.18), mix(d[1], p1[1], (t-.82)/.18)];
    const w = mix(CW, TW-8, ramp(t, .55, .45)), h = mix(SH, RH-8, ramp(t, .55, .45));
    g.gradRect([x-w/2, y-h/2, w, h], P.cyan, P.green, {a:1, glow:8});
  });
  const full = on(b, 'roomy', 40);
  g.rect([TX-5, TY-5, TW+10, 8*RH+10], P.green, 3, full, true, false, 18);
  const win = on(b, 'full', 30);
  check(g, TX+TW+40, 740, 26, P.green, win);
  ink(g, 'Full Utilization · 满载', TX+TW+70, 740, 28, win, P.green, 'left');
}

// ── 4.8 ─────────────────────────────────────────────────────────────────────
const KX = 448, KW = 1024, KY = 240, KR = 13, PY = 620;
export function pageFit(g:Stage, b:Clock) {
  const f = b.frame, KH = 16*KR;
  // The product, written factor by factor.
  const parts = [
    {l:col(P.purple, '16'), cue:'tok16'},
    {l:`\\times ${col(P.green, '256')}`, cue:'dim256'},
    {l:`\\times ${col(P.gold, '1\\,\\text{B}')}`, cue:'byte1'},
    {l:'= 4{,}096\\,\\text{B}', cue:'b4096'},
    {l:`= ${col(P.cyan, '4\\,\\text{KiB}')}`, cue:'kib4'},
  ];
  const ws = parts.map(p => texW(p.l, 56)), total = ws.reduce((s, w) => s+w, 0)+16*(parts.length-1);
  let x = 960-total/2;
  parts.forEach((p, i) => {
    tex(g, p.l, x, 120, 56, {align:'left', a:on(b, p.cue, 16), write:on(b, p.cue, 40), glow:i === 4 ? 14*on(b, 'page', 30) : 0});
    x += ws[i]+16;
  });
  // The slab: 16 tokens × 256 dims × 1 byte; it drops into the SSD page.
  const drop = 380*ramp(f, at(b, 'every'), 150), y0 = KY+drop;
  const slab = clamp(f/18), ann = slab*off(b, 'every', 30);
  g.rect([KX, KY, KW, KH], P.lightCyan, 1.5, .32*on(b, 'every', 40), true, true);
  g.rect([KX, y0, KW, KH], P.white, 1.5, slab, true);
  for (let r = 0; r < 16; r++)
    g.gradRect([KX+3, y0+2+KR*r, KW-6, KR-4], P.blue, P.green, {a:ramp(f, at(b, 'tok16')+5*r, 20), line:P.white, st:0});
  const dims = on(b, 'dim256', 30);
  for (let c = 1; c < 16; c++) g.line([KX+c*KW/16, y0, KX+c*KW/16, y0+KH], P.white, 1, .4*dims);
  const sw = ramp(f, at(b, 'dim256'), 100);
  if (sw > 0 && sw < 1) g.gradRect([KX+KW*sw-8, y0, 16, KH], P.lightCyan, P.white, {a:clamp(4*sw)*clamp(4*(1-sw)), line:P.white, st:0, glow:12});
  // Annotations on the slab.
  g.line([424, KY, 424, KY+KH], P.purple, 2, ann*on(b, 'tok16', 30));
  g.line([416, KY, 432, KY], P.purple, 2, ann*on(b, 'tok16', 30));
  g.line([416, KY+KH, 432, KY+KH], P.purple, 2, ann*on(b, 'tok16', 30));
  tex(g, `${vB} = 16`, 404, KY+86, 32, {align:'right', a:ann*on(b, 'tok16', 16), write:on(b, 'tok16', 36)});
  ink(g, '词元 · Tokens', 404, KY+130, 22, ann*on(b, 'tok16', 30), P.gloss, 'right');
  g.line([KX, 222, KX+KW, 222], P.green, 2, ann*dims);
  tex(g, `${vDh} = 256`, 960, 188, 32, {a:ann*on(b, 'dim256', 16), write:on(b, 'dim256', 36)});
  ink(g, '1 B · 8-bit KV', KX+KW+24, KY+84, 28, ann*on(b, 'byte1', 30), P.gold, 'left');
  ink(g, '每元素 1 字节', KX+KW+24, KY+126, 22, ann*on(b, 'eightbit', 30), P.gloss, 'left');
  // The SSD page: a ghost slot from the start, exact and gold once 4 KiB is said.
  const pg = clamp(f/18), lit = on(b, 'kib4', 30);
  g.rect([KX, PY, KW, KH], P.gold, 2, mix(.34, 0, lit)*pg, true, true);
  g.rect([KX, PY, KW, KH], P.gold, 2, lit, true);
  ink(g, 'NVMe SSD Page', 424, PY+76, 26, pg*mix(.5, 1, lit), P.gold, 'right');
  tex(g, '4\\,\\text{KiB}', 424, PY+124, 36, {align:'right', a:lit, color:P.gold});
  const click = on(b, 'aligns', 20), pulse = click*(1-ramp(f, at(b, 'aligns')+20, 80)*.6);
  g.rect([KX-6, PY-6, KW+12, KH+12], P.green, 3, click, true, false, 20*pulse);
  ink(g, '1:1 Exact Fit', KX+KW+24, PY+40, 28, click, P.green, 'left');
  ink(g, '严丝合缝 · 单页整读', KX+KW+24, PY+80, 24, click, P.green, 'left');
  // Read amplification falls to exactly 1.0×.
  const m = on(b, 'eliminating', 30), v = 1-ramp(f, at(b, 'amplification'), 80);
  ink(g, 'Read Amplification · 读放大', 1496, 752, 22, m, P.gloss, 'left');
  g.rect([1496, 772, 300, 22], P.axis, 1.5, m, true);
  g.gradRect([1496, 772, 300*v, 22], P.coral, P.orange, {a:m*clamp(v*20), line:P.white, st:0});
  g.dot(1496+300*v, 783, 9, v < .02 ? P.green : P.gold, m, true, 10);
  ink(g, '1.0× · Zero Waste', 1796, 830, 26, on(b, 'amplification', 30)*ramp(f, at(b, 'amplification')+50, 30), P.green, 'right');
  ink(g, 'HBM & Offloaded SSD · 显存与外置 SSD 同样对齐', 960, 862, 22, on(b, 'hbm', 30), P.gloss);
}

// ── 4.9 ─────────────────────────────────────────────────────────────────────
const ID = 41225; // 0b1010000100001001: one example block among the 65,536.
const SCORE = 0xBA80; // order-preserving 16-bit encoding of a positive FP16 score.
const bits = (v:number) => Array.from({length:16}, (_, i) => (v >> (15-i)) & 1);
export function packedKeys(g:Stage, b:Clock) {
  const f = b.frame;
  // Opening lines give way to the division.
  const intro = off(b, 'dividing', 30);
  ink(g, 'Bit-Level Win at 1M Scale · 位级魔术', 960, 84, 34, clamp(f/18)*off(b, 'compression', 30), P.white);
  ink(g, '4× Key Compression Shrinks Indexer GEMMs · 索引键压缩', 960, 84, 30, on(b, 'compression', 30)*intro, P.gloss);
  ink(g, 'TopK Still Ranks Every Block · TopK 仍需全量排序', 960, 136, 30, on(b, 'topk', 30)*intro, P.coral);
  const parts = [
    {l:`\\frac{1{,}048{,}576}{16}`, cue:'dividing'},
    {l:`= ${col(P.gold, '65{,}536')}`, cue:'k65536'},
    {l:`= ${col(P.cyan, '2^{16}')}`, cue:'fits'},
  ];
  const ws = parts.map(p => texW(p.l, 46)), total = ws.reduce((s, w) => s+w, 0)+16*(parts.length-1);
  let x = 960-total/2;
  parts.forEach((p, i) => {
    tex(g, p.l, x, 104, 46, {align:'left', a:on(b, p.cue, 16), write:on(b, p.cue, 44), glow:i ? 12*on(b, p.cue, 40) : 0});
    x += ws[i]+16;
  });
  // 1M tokens, zoomed into 16-token blocks with their IDs.
  const top = clamp(f/18);
  intervals(g, [160, 200, 1600, 36], 32, top, {base:.3});
  mono(g, '0', 160, 262, 22, top, P.gloss, 'left');
  ink(g, '1,048,576 Tokens', 1760, 262, 22, top, P.gloss, 'right');
  const zm = on(b, 'by16', 40), HI = 12;
  g.zoomRibbon([1290, 1340, 236], [160, 1760, 320], P.cyan, {fill2:P.blue, line:P.lightCyan, st:1.2, a:.6*zm, fillAlpha:.1, t:zm});
  intervals(g, [160, 320, 1600, 40], 16, zm, {base:.3, lit:i => i === HI ? on(b, 'fits', 30) : 0, hi1:P.gold, hi2:P.orange});
  for (let i = 0; i < 16; i++) mono(g, fmt5(ID-HI+i), 160+100*i+50, 340, 20, zm*(i === HI ? 1 : .8), i === HI ? P.white : P.gloss);
  ink(g, '65,536 Candidate Blocks · 候选块', 960, 396, 26, on(b, 'k65536', 30), P.gold);
  // The 32-bit key: high 16 bits = order-preserving FP16 score, low 16 bits = block ID.
  const KX0 = 360, CW = 37.5, KY0 = 520, KH = 50;
  const shell = on(b, 'k65536', 30), lo = on(b, 'fits', 40), hi = on(b, 'fp16', 40);
  g.zoomRibbon([160+100*HI, 160+100*(HI+1), 360], [960, 1560, KY0], P.cyan, {fill2:P.blue, line:P.cyan, st:1.2, a:.5*lo*off(b, 'key32', 40), fillAlpha:.14, t:ramp(f, at(b, 'fits'), 50)});
  for (let i = 0; i < 32; i++) g.rect([KX0+CW*i, KY0, CW, KH], P.white, 1, .4*shell, true);
  const sb = bits(SCORE), ib = bits(ID);
  for (let i = 0; i < 16; i++) {
    const ah = hi*ramp(f, at(b, 'fp16')+3*i, 16), al = lo*ramp(f, at(b, 'fits')+3*i, 16);
    g.gradRect([KX0+CW*i+2, KY0+2, CW-4, KH-4], P.gold, P.orange, {dir:'y', a:ah*.85, line:P.white, st:0});
    mono(g, String(sb[i]), KX0+CW*(i+.5), KY0+KH/2, 24, ah, P.bg);
    g.gradRect([KX0+CW*(16+i)+2, KY0+2, CW-4, KH-4], P.cyan, P.blue, {dir:'y', a:al*.85, line:P.white, st:0});
    mono(g, String(ib[i]), KX0+CW*(16.5+i), KY0+KH/2, 24, al, P.bg);
  }
  ink(g, 'FP16 Score · 保序分数', KX0+300, 488, 24, on(b, 'order', 30), P.gold);
  ink(g, 'Block ID · 16-bit 块号', KX0+900, 488, 24, lo, P.cyan);
  const k32 = on(b, 'key32', 30);
  g.rect([KX0-6, KY0-6, 32*CW+12, KH+12], P.white, 2.5, k32, true, false, 12);
  ink(g, '32-bit Native Key · 32 位原生键', 960, 604, 26, k32, P.white);
  // Native 32-bit compares and a subgroup reduction tree sort scores and carry IDs together.
  const tr = on(b, 'letting', 40);
  if (tr > 0) {
    const levels = [[660, 8], [730, 4], [795, 2], [852, 1]] as const;
    const xs = (n:number, i:number) => 300+1320*(i+.5)/n;
    const win = [5, 2, 1, 0];
    const cues = ['letting', 'comparisons', 'subgroup', 'sort'];
    levels.forEach(([y, n], L) => {
      const a = tr*on(b, cues[L], 30);
      for (let i = 0; i < n; i++) {
        const cx = xs(n, i), w = 120, glowOn = i === win[L];
        g.data([cx-w/2, y-9, w/2, 18], P.gold, a*(glowOn ? 1 : .55), glowOn ? 8*on(b, 'sort', 30) : 0);
        g.data([cx, y-9, w/2, 18], P.cyan, a*(glowOn ? 1 : .55), glowOn ? 8*on(b, 'sort', 30) : 0);
        if (L > 0) for (const c of [2*i, 2*i+1]) {
          const px = xs(levels[L-1][1], c), py = levels[L-1][0];
          const hot = c === win[L-1] && glowOn;
          g.line([px, py+11, cx, y-11], hot ? P.gold : P.axis, hot ? 2.5 : 1.5, a, false, false, false, hot ? 8 : 0);
        }
      }
    });
    ink(g, '32-bit Compare · 子组归约', 600, 852, 24, on(b, 'subgroup', 30)*tr, P.gloss, 'right');
    ink(g, 'TopK · Scores + IDs', 1320, 852, 24, on(b, 'sort', 30), P.gold, 'left');
  }
}
const fmt5 = (v:number) => v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
