// Act 4.7–4.9: Refined 3B1B Cinema Logical vs Compute Tiles, 16×256×1B = 4 KiB Tetris Lock, 32-Bit Packed TopK Keys.
import {
  Clock, Stage, P, at, bez, braceH, braceV, check, clamp, col, grad, ink, intervals, matte, mix, mono, off, on, ramp,
  sCtl, surround, tex, texW, vB, vDh, type XY,
} from './kit';

// ── 4.7: Decoupled 16-Token Logical Blocks → Large Matte MMA Compute Tile ───
const SEL = [7, 16, 29, 38, 47, 58, 66, 75];
export function gatherTile(g:Stage, b:Clock) {
  const f = b.frame;
  g.camera(mix(1, 1.025, ramp(f, at(b, 'qouter'), 600)), 0, 0, [960, 450]);

  const SX = 160, SW = 1600, SY = 148, SH = 48, N = 80, CW = SW/N;
  const TX = 600, TW = 720, TY = 540, RH = 35;

  // Million-token sequence strip: luminous blue→lightCyan base, 8 scattered 16-token blocks spotlighted in cyan→green.
  const seq = clamp(f/18);
  const pick = (i:number) => { const k = SEL.indexOf(i); return k < 0 ? 0 : ramp(f, at(b, 'tiny')+14*k, 24); };
  intervals(g, [SX, SY, SW, SH], N, seq, {
    baseColor:P.blue, baseColor2:P.lightCyan, hiColor:P.cyan, hiColor2:P.green, base:.20, lit:pick,
  });
  ink(g, '1M-Token Context', SX, 112, 24, seq, P.white, 'left');
  ink(g, '16-Token Logical Blocks', SX+SW, 112, 24, on(b, 'tiny', 30), P.cyan, 'right');

  const fine = on(b, 'finer', 30);
  tex(g, '8\\times', SX, 242, 34, {align:'left', a:fine, write:on(b, 'finer', 36), color:P.cyan});
  ink(g, '更细粒度选择', SX+texW('8\\times', 34)+18, 242, 24, fine, P.cyan, 'left');

  // Centered systems principle floating cleanly on black before the gather ribbons sweep in.
  const principleA = on(b, 'decouple', 34)*off(b, 'gather', 38);
  ink(g, 'Logical Blocks ≠ Compute Tiles', 960, 366, 44, principleA, P.white);
  ink(g, '逻辑选择块与硬件计算瓦片彻底解耦', 960, 424, 28, principleA, P.gloss);

  // Lower MMA compute tile: smooth dual-layer cross-fade from dashed wireframe to solid crisp green frame (zero threshold ternary!).
  const ghost = on(b, 'compute', 30), big = on(b, 'large', 40);
  g.rect([TX, TY, TW, 8*RH], P.green, 1.8, ghost*(1-big)*.55, true, true);
  g.rect([TX, TY, TW, 8*RH], P.green, 2, ghost*big, true, false);
  for (let c = 1; c < 16; c++) g.line([TX+c*TW/16, TY, TX+c*TW/16, TY+8*RH], P.axis, 1, .20*ghost);
  ink(g, 'Large MMA Compute Tile', TX-24, TY+120, 24, big, P.green, 'right');
  ink(g, 'Tensor Cores 大计算瓦片', TX-24, TY+156, 22, big, P.gloss, 'right');
  ink(g, '跑满吞吐', TX+TW+24, TY+130, 24, on(b, 'saturate', 30), P.gloss, 'left');

  // Sparse Gather: delicate luminous gold→orange funnel + thin white S-curves; each logical block flies down and fills one row!
  const fn = on(b, 'gather', 48);
  g.zoomRibbon([SX, SX+SW, SY+SH], [TX, TX+TW, TY], P.gold, {fill2:P.orange, line:P.gold, st:1.25, a:.54*fn, fillAlpha:.07, t:fn});
  ink(g, 'Sparse Gather', TX+TW+24, TY+38, 26, fn, P.gold, 'left');
  ink(g, 'Q-outer Traversal', TX+TW+24, TY+80, 22, on(b, 'qouter', 30)*fn, P.cyan, 'left');

  SEL.forEach((s, i) => {
    const p0:XY = [SX+(s+.5)*CW, SY+SH], p1:XY = [TX+TW/2, TY+RH*i+RH/2];
    const [a, c1, c2, d] = sCtl(p0, [p1[0], TY-6]);
    g.bezier(a, c1, c2, d, P.white, {st:1.4, a:.38*fn, t:ramp(f, at(b, 'gather')+6*i, 48)});
    const t = ramp(f, at(b, 'assembles')+22*i, 68);
    if (t <= .002) return;
    const [x, y] = t < .82 ? bez(a, c1, c2, d, t/.82) : [mix(d[0], p1[0], (t-.82)/.18), mix(d[1], p1[1], (t-.82)/.18)];
    const w = mix(CW, TW-6, ramp(t, .52, .48)), h = mix(SH, RH-6, ramp(t, .52, .48));
    const settled = ramp(t, .75, .25);
    grad(g, [x-w/2, y-h/2, w, h], P.blue, P.cyan, 1-settled, {line:P.white, st:1.1, main:false});
    grad(g, [x-w/2, y-h/2, w, h], P.cyan, P.green, settled, {line:P.white, st:1.1, main:false});
  });

  // Clean Manim SurroundingRectangle on saturated tile.
  const full = on(b, 'roomy', 36);
  surround(g, [TX-6, TY-6, TW+12, 8*RH+12], P.gold, full, 1.8, true);
  const win = on(b, 'full', 30);
  check(g, TX+TW+38, TY+210, 24, P.green, win);
  ink(g, 'Full Utilization', TX+TW+66, TY+210, 26, win, P.green, 'left');
}

// ── 4.8: 16 × 256 × 1 B = 4,096 B = 4 KiB Geometric Tetris Lock ─────────────
const KX = 448, KW = 1024, KY = 248, KR = 13, PY = 588;
export function pageFit(g:Stage, b:Clock) {
  const f = b.frame, KH = 16*KR;

  // Top centered hero byte equation built factor by factor directly on pure black.
  const parts = [
    {l:col(P.purple, '16'), cue:'tok16'},
    {l:`\\times\\,${col(P.green, '256')}`, cue:'dim256'},
    {l:`\\times\\,${col(P.gold, '1\\,\\text{B}')}`, cue:'byte1'},
    {l:'= 4{,}096\\,\\text{B}', cue:'b4096'},
    {l:`= ${col(P.cyan, '4\\,\\text{KiB}')}`, cue:'kib4'},
  ];
  const ws = parts.map(p => texW(p.l, 52)), total = ws.reduce((s, w) => s+w, 0)+16*(parts.length-1);
  let ex = 960-total/2;
  parts.forEach((p, i) => {
    tex(g, p.l, ex, 110, 52, {align:'left', a:on(b, p.cue, 16), write:on(b, p.cue, 38)});
    if (i === 4) surround(g, [ex-8, 74, ws[i]+20, 72], P.gold, on(b, 'page', 30), 1.6);
    ex += ws[i]+16;
  });

  // The matte 16×256×1B slab physically descends 340px and Tetris-locks 1:1 into the 4 KiB SSD page slot!
  const drop = (PY-KY)*ramp(f, at(b, 'every'), 145), y0 = KY+drop;
  const slab = clamp(f/18), ann = slab*off(b, 'every', 30);

  // Dashed origin ghost left behind once the slab drops.
  g.rect([KX, KY, KW, KH], P.axis, 1.4, .4*on(b, 'every', 36), true, true);

  // Luminous 16-row memory slab (smooth blue→green adjacent-hue gradients, crisp white row & column grid).
  const dims = on(b, 'dim256', 30);
  for (let r = 0; r < 16; r++) {
    const ra = ramp(f, at(b, 'tok16')+4*r, 20);
    if (ra > .005) {
      grad(g, [KX+1, y0+KR*r+1, KW-2, KR-2], r%2 ? P.blue : P.cyan, r%2 ? P.lightCyan : P.green, ra, {line:P.white, st:.75, main:false});
    }
  }
  for (let c = 1; c < 16; c++) g.line([KX+c*KW/16, y0, KX+c*KW/16, y0+KH], P.white, .9, .38*dims);
  g.rect([KX, y0, KW, KH], P.white, 1.6, slab, true);

  // Clean luminous scanline sweeping across the 256 dims (glow = 0).
  const sw = ramp(f, at(b, 'dim256'), 95);
  if (sw > .01 && sw < .99) {
    const sa = clamp(5*sw)*clamp(5*(1-sw));
    matte(g, [KX+KW*sw-14, y0, 14, KH], P.lightCyan, sa*.32, {fill2:P.white, fillAlpha:1, line:undefined, st:0, main:false});
    g.line([KX+KW*sw, y0, KX+KW*sw, y0+KH], P.white, 3, sa);
  }

  // Clean Manim curly braces annotating the slab dimensions before drop.
  braceV(g, KX-14, KY, KY+KH, -1, P.purple, ann*on(b, 'tok16', 28), 14, 1.6);
  tex(g, `${vB} = 16`, KX-38, KY+86, 30, {align:'right', a:ann*on(b, 'tok16', 16), write:on(b, 'tok16', 34)});
  ink(g, 'Tokens', KX-38, KY+128, 22, ann*on(b, 'tok16', 28), P.gloss, 'right');

  braceH(g, KX, KX+KW, KY-12, -1, P.green, ann*dims, 14, 1.6);
  tex(g, `${vDh} = 256`, 960, KY-56, 30, {a:ann*on(b, 'dim256', 16), write:on(b, 'dim256', 34)});

  ink(g, '8-bit KV (1 B)', KX+KW+24, KY+84, 26, ann*on(b, 'byte1', 28), P.gold, 'left');
  ink(g, '每元素 1 字节', KX+KW+24, KY+124, 22, ann*on(b, 'eightbit', 28), P.gloss, 'left');

  // Target NVMe 4 KiB SSD Page slot (exact 1024×208px match!) + byte-address ruler ticks underneath.
  const lit = on(b, 'kib4', 30), click = on(b, 'aligns', 24);
  g.rect([KX, PY, KW, KH], P.gold, 1.6, slab*(1-lit)*.42, true, true);
  g.rect([KX, PY, KW, KH], P.gold, 2, lit*(1-click), true);
  g.rect([KX-4, PY-4, KW+8, KH+8], P.green, 2.4, click, true);

  // Byte ruler ticks: 0 B, 1 KiB, 2 KiB, 3 KiB, 4 KiB.
  const rulerA = slab*mix(.35, .9, lit);
  (['0 B', '1 KiB', '2 KiB', '3 KiB', '4 KiB'] as const).forEach((lbl, i) => {
    const rx = KX+KW*i/4;
    g.line([rx, PY+KH+4, rx, PY+KH+14], P.axis, 1.4, rulerA);
    ink(g, lbl, rx, PY+KH+32, 20, rulerA, i === 4 ? P.cyan : P.gloss, 'center', 'number');
  });

  ink(g, 'NVMe SSD Page', KX-26, PY+74, 24, slab*mix(.48, 1, lit), P.gold, 'right');
  tex(g, '4\\,\\text{KiB}', KX-26, PY+122, 34, {align:'right', a:lit, color:P.gold});

  check(g, KX+KW+36, PY+44, 22, P.green, click);
  ink(g, '1:1 Exact Fit', KX+KW+62, PY+44, 26, click, P.green, 'left');
  ink(g, '单页整读', KX+KW+24, PY+86, 22, click, P.green, 'left');

  // Luminous Read Amplification gauge (coral→orange gradient bar + focal glow = 6 moving bead).
  const m = on(b, 'eliminating', 30), done = ramp(f, at(b, 'amplification'), 85), v = 1-done;
  const GX = 1500, GW = 284, GY = 744;
  ink(g, 'Read Amplification', GX, GY-26, 20, m, P.gloss, 'left');
  g.rect([GX, GY, GW, 20], P.axis, 1.4, m);
  if (v > .005) grad(g, [GX+1, GY+1, (GW-2)*v, 18], P.coral, P.orange, m*clamp(v*12), {line:P.white, st:.8, main:false});
  const dx = GX+GW*v;
  g.dot(dx, GY+10, 8, P.gold, m*(1-done), true, 6);
  g.dot(dx, GY+10, 8, P.green, m*done, true, 6);
  g.dot(dx, GY+10, 3, P.white, m);
  ink(g, '1.0× Zero Waste', GX+GW, GY+48, 24, on(b, 'amplification', 30)*ramp(f, at(b, 'amplification')+50, 30), P.green, 'right');

  ink(g, '显存与外置 SSD 同样对齐', 960, 862, 22, on(b, 'hbm', 30), P.gloss);
}

// ── 4.9: 65,536 Blocks = 2¹⁶ & 32-Bit Order-Preserving Packed Keys ──────────
const ID = 41225; // 0b1010000100001001: one candidate block among 65,536.
const SCORE = 0xBA80; // order-preserving 16-bit encoding of a positive FP16 score.
const nibbles = (v:number) => Array.from({length:4}, (_, i) => ((v >> (12-4*i)) & 0xF).toString(2).padStart(4, '0'));
const fmt5 = (v:number) => v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export function packedKeys(g:Stage, b:Clock) {
  const f = b.frame, top = clamp(f/18);

  // Top floating concept → cleanly yields to exact 1,048,576 / 16 = 65,536 = 2¹⁶ division (no slide header!).
  const pre = off(b, 'dividing', 30);
  ink(g, '4× Key Compression', 960, 82, 28, on(b, 'compression', 30)*pre, P.gloss);
  ink(g, 'TopK 仍需全量排序', 960, 126, 26, on(b, 'topk', 30)*pre, P.coral);

  const parts = [
    {l:'\\frac{1{,}048{,}576}{16}', cue:'dividing'},
    {l:`= ${col(P.gold, '65{,}536')}`, cue:'k65536'},
    {l:`= ${col(P.cyan, '2^{16}')}`, cue:'fits'},
  ];
  const ws = parts.map(p => texW(p.l, 44)), total = ws.reduce((s, w) => s+w, 0)+16*(parts.length-1);
  let ex = 960-total/2;
  parts.forEach((p, i) => {
    tex(g, p.l, ex, 102, 44, {align:'left', a:on(b, p.cue, 16), write:on(b, p.cue, 42)});
    ex += ws[i]+16;
  });

  // 1M-token context strip zooming cleanly into 16 candidate 16-token blocks (luminous blue→lightCyan / gold→orange).
  intervals(g, [180, 186, 1560, 34], 32, top, {baseColor:P.blue, baseColor2:P.lightCyan, hiColor:P.cyan, hiColor2:P.green, base:.24});
  mono(g, '0', 180, 242, 20, top, P.gloss, 'left');
  ink(g, '1,048,576 Tokens', 1740, 242, 20, top, P.gloss, 'right');

  const zm = on(b, 'by16', 38), HI = 11, fitA = on(b, 'fits', 30);
  g.zoomRibbon([1240, 1290, 220], [180, 1740, 294], P.cyan, {fill2:P.blue, line:P.lightCyan, st:1.1, a:.58*zm, fillAlpha:.10, t:zm});
  intervals(g, [180, 294, 1560, 38], 16, zm, {
    baseColor:P.blue, baseColor2:P.lightCyan, hiColor:P.gold, hiColor2:P.orange, base:.22, lit:i => i === HI ? fitA : 0,
  });
  for (const i of [0, 5, 10, HI, 12, 15]) {
    const isHi = i === HI;
    const cellA = zm*(isHi ? 1 : mix(.75, .32, fitA));
    mono(g, fmt5(ID-HI+i), 180+97.5*(i+.5), 313, 20, cellA, isHi ? P.bg : P.gloss);
  }
  ink(g, '65,536 Candidate Blocks', 960, 366, 24, on(b, 'k65536', 30), P.gold);

  // 32-Bit Native Key: 4×4-bit FP16 score nibbles (gold→orange) + 4×4-bit block ID nibbles (cyan→blue).
  const KX0 = 360, NW = 150, KY0 = 492, KH = 52;
  const shell = top*mix(.28, 1, on(b, 'k65536', 30)), lo = on(b, 'fits', 36), hi = on(b, 'fp16', 36);
  g.zoomRibbon([180+97.5*HI, 180+97.5*(HI+1), 332], [960, 1560, KY0], P.cyan,
    {fill2:P.blue, line:P.cyan, st:1.1, a:.5*lo*off(b, 'key32', 36), fillAlpha:.12, t:ramp(f, at(b, 'fits'), 48)});

  g.rect([KX0, KY0, 8*NW, KH], P.white, 1.2, .45*shell, true);
  for (let i = 1; i < 8; i++) g.line([KX0+NW*i, KY0, KX0+NW*i, KY0+KH], P.white, i === 4 ? 1.8 : .9, .38*shell);
  for (let i = 1; i < 32; i++) {
    if (i%4 === 0) continue;
    g.line([KX0+37.5*i, KY0+KH-7, KX0+37.5*i, KY0+KH], P.white, .8, .35*shell);
  }

  const sn = nibbles(SCORE), ibn = nibbles(ID);
  for (let i = 0; i < 4; i++) {
    const ah = hi*ramp(f, at(b, 'fp16')+9*i, 20), al = lo*ramp(f, at(b, 'fits')+9*i, 20);
    grad(g, [KX0+NW*i+1, KY0+1, NW-2, KH-2], P.gold, P.orange, ah, {dir:'y', line:P.white, st:.9, main:false});
    mono(g, sn[i], KX0+NW*(i+.5), KY0+KH/2-2, 24, ah, P.bg);
    grad(g, [KX0+NW*(4+i)+1, KY0+1, NW-2, KH-2], P.cyan, P.blue, al, {dir:'y', line:P.white, st:.9, main:false});
    mono(g, ibn[i], KX0+NW*(4.5+i), KY0+KH/2-2, 24, al, P.bg);
  }
  braceH(g, KX0, KX0+4*NW, KY0-10, -1, P.gold, on(b, 'order', 30), 12, 1.5);
  ink(g, '16-bit FP16 Score', KX0+2*NW, KY0-44, 22, on(b, 'order', 30), P.gold);
  braceH(g, KX0+4*NW, KX0+8*NW, KY0-10, -1, P.cyan, lo, 12, 1.5);
  ink(g, '16-bit Block ID (0..65,535)', KX0+6*NW, KY0-44, 22, lo, P.cyan);

  const k32 = on(b, 'key32', 30);
  surround(g, [KX0-6, KY0-6, 8*NW+12, KH+12], P.white, k32, 1.8, true);
  ink(g, '32-bit Native Key', 960, 578, 24, k32, P.white);

  // Native 32-bit GPU subgroup reduction tree (luminous gradient halves, zero glow on rects, zero threshold ternaries).
  const tr = on(b, 'letting', 38);
  if (tr > .002) {
    const levels = [[638, 8], [708, 4], [776, 2], [842, 1]] as const;
    const xs = (n:number, i:number) => 300+1320*(i+.5)/n;
    const win = [5, 2, 1, 0];
    const cues = ['letting', 'comparisons', 'subgroup', 'sort'];
    const sortA = on(b, 'sort', 34);
    levels.forEach(([y, n], L) => {
      const a = tr*on(b, cues[L], 28);
      for (let i = 0; i < n; i++) {
        const cx = xs(n, i), w = 112, isWin = i === win[L];
        const nodeA = a*(isWin ? 1 : mix(.55, .24, sortA));
        grad(g, [cx-w/2, y-9, w/2, 18], P.gold, P.orange, nodeA, {line:P.white, st:.9});
        grad(g, [cx, y-9, w/2, 18], P.cyan, P.blue, nodeA, {line:P.white, st:.9});
        if (L > 0) for (const c of [2*i, 2*i+1]) {
          const px = xs(levels[L-1][1], c), py = levels[L-1][0];
          const hot = c === win[L-1] && isWin;
          g.line([px, py+10, cx, y-10], P.axis, 1.3, a*(hot ? 1-sortA : mix(.5, .24, sortA)));
          if (hot) g.line([px, py+10, cx, y-10], P.gold, 2.4, a*sortA);
        }
      }
    });
    ink(g, '32-bit 子组归约', 640, 842, 22, on(b, 'subgroup', 30)*tr, P.gloss, 'right');
    ink(g, 'TopK (Scores + IDs)', 1280, 842, 24, sortA, P.gold, 'left');
  }
}
