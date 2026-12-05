// Act 2.3–2.5: 128 query heads on one shared vector, the VO-RoPE rounding trap, and Eq 1's rotary-free value.
import {Clock, Stage, P, arc, arrow, at, check, clamp, cross, ink, mix, off, on, plaque, ramp, ring, trace, type XY} from './kit';

// ── 2.3 ─────────────────────────────────────────────────────────────────────
const HEADS = 128, HX0 = 150, HX1 = 196, HY0 = 236, HY1 = 820;
const hy = (r:number) => HY0+(HY1-HY0)*r/(HEADS-1);
const COL:[number, number, number, number] = [900, 330, 64, 360];
export function sharedKv(g:Stage, b:Clock) {
  const f = b.frame, heads = ramp(f, 0, 40), named = on(b, 'q128', 40);
  ink(g, 'Query Heads · 查询头', HX0, 184, 28, named*heads, P.white, 'left');
  const fan = ramp(f, at(b, 'share'), 80);
  for (let r = 0; r < HEADS; r++) {
    const y = hy(r), a = ramp(f, r*.35, 20);
    g.line([HX0, y, HX1, y], P.cyan, 1.6, a*mix(.55, 1, named), false, true);
    const ty = mix(COL[1]+14, COL[1]+COL[3]-14, r/(HEADS-1));
    g.path(trace([[HX1+6, y], [COL[0]-4, ty]], fan), P.cyan, 1, .38);
  }
  ink(g, 'H_q = 128', 560, 184, 34, on(b, 'hq'), P.gold, 'center', 'formula');
  // The single shared KV vector.
  const col = on(b, 'share', 40), dims = on(b, 'dim', 40);
  g.data(COL, P.green, .9*col);
  for (let k = 1; k < 16; k++) g.line([COL[0]+4, COL[1]+COL[3]*k/16, COL[0]+COL[2]-4, COL[1]+COL[3]*k/16], P.white, 1, .5*dims);
  ink(g, 'H_kv = 1', COL[0]+COL[2]/2, 738, 32, on(b, 'hkv'), P.gold, 'center', 'formula');
  ink(g, 'c_j ∈ ℝ²⁵⁶', COL[0]+COL[2]/2, 290, 32, on(b, 'cj'), P.green, 'center', 'formula');
  ink(g, '1 Shared Vector / Token / Layer', COL[0]+COL[2]/2, 784, 24, on(b, 'token'), P.white);
  // Both keys and values come from it.
  const k = on(b, 'keys'), v = on(b, 'values');
  arrow(g, COL[0]+COL[2]+8, 450, 1046, 450, P.green, 2.5, k);
  ink(g, 'K', 1086, 450, 34, k, P.white, 'center', 'formula');
  arrow(g, COL[0]+COL[2]+8, 570, 1046, 570, P.green, 2.5, v);
  ink(g, 'V', 1086, 570, 34, v, P.white, 'center', 'formula');
  ink(g, 'Shared K & V', 1090, 632, 24, v, P.gloss);
  // Right panel: KV footprint per token, then arithmetic intensity.
  const mem = on(b, 'packing', 40), cut = ramp(f, at(b, 'cuts'), at(b, 'x4')-at(b, 'cuts'));
  ink(g, 'KV Footprint / Token · 单词元 KV 显存', 1490, 196, 26, mem);
  const U = 60, base = 470;
  for (let s = 0; s < 4; s++) g.data([1270, base-U*(s+1)+3, 120, U-6], P.gloss, .85*mem);
  ink(g, 'MSA', 1330, 504, 26, mem, P.gloss);
  const h2 = mix(4*U, U, cut);
  g.rect([1590, base-4*U+3, 120, 4*U-6], P.axis, 1.5, mem*cut*.8, true, true);
  g.data([1590, base-h2+3, 120, h2-6], P.green, .9*on(b, 'cuts'));
  ink(g, 'MSA2', 1650, 504, 26, on(b, 'cuts'), P.green);
  ink(g, '4× Smaller KV Footprint · KV 显存降 4×', 1490, 552, 26, on(b, 'x4'), P.gold);
  const ai = on(b, 'lifts', 40), grow = ramp(f, at(b, 'lifts'), at(b, 'magnitude')-at(b, 'lifts'));
  ink(g, 'Arithmetic Intensity · 核函数算术强度', 1450, 600, 26, ai);
  g.line([1220, 690, 1760, 690], P.white, 2, ai, false, true);
  for (const [x, s] of [[1260, '1×'], [1620, '10×']] as const) {
    g.line([x, 682, x, 698], P.white, 2, ai);
    ink(g, s, x, 730, 24, ai, P.white, 'center', 'number');
  }
  g.data([1260, 656, 400*grow, 26], P.cyan, .9*ai*clamp(grow*20));
  ink(g, '> 10×', 1690, 650, 32, on(b, 'magnitude'), P.gold, 'left', 'number');
  ink(g, 'Softmax Cost Amortized · 摊薄 Softmax', 1220, 776, 24, on(b, 'amortizes'), P.white, 'left');
  ink(g, 'Backward Traffic Trimmed · 削减反向流量', 1220, 822, 24, on(b, 'trims'), P.white, 'left');
}

// ── 2.4 ─────────────────────────────────────────────────────────────────────
const RA = 300, RB = 580;
function chip(g:Stage, box:[number, number, number, number], color:string, s:string, a:number, size=34) {
  g.glass(box, color, .5*a);
  ink(g, s, box[0]+box[2]/2, box[1]+box[3]/2, size, a, P.white, 'center', 'formula');
}
function gate(g:Stage, x:number, y:number, label:string, color:string, a:number, spin:number) {
  const radius = label === 'R_j' ? 46 : 65;
  ring(g, x, y, radius, color, 3, a);
  ink(g, label, x, y, 28, a, P.white, 'center', 'formula');
  g.path(arc(x, y, radius+12, spin, spin+1.4, 20), color, 2, .8*a);
}
export function voRope(g:Stage, b:Clock) {
  const f = b.frame, A = ramp(f, 0, 30), spin = Math.min(f, at(b, 'speechEnd')-1)/28;
  // Row A: the shared vector's rotary part is rotated to make the key.
  chip(g, [150, RA-38, 140, 76], P.green, 'c_j', A);
  arrow(g, 290, RA, 382, RA, P.white, 2.5, A);
  const rope = on(b, 'rope');
  gate(g, 430, RA, 'R_j', P.orange, mix(.35, 1, rope)*A, spin);
  ink(g, '前 64 维 · First 64 Dims', 430, RA+98, 20, rope, P.gloss);
  arrow(g, 476, RA, 556, RA, P.white, 2.5, rope);
  const key = on(b, 'keys');
  chip(g, [560, RA-38, 180, 76], P.orange, 'k_j', key);
  ink(g, 'RoPE → Relative Position · 相对距离', 770, RA, 24, on(b, 'rope'), P.white, 'left');
  // Row B: reuse the rotated key as the value.
  const re = on(b, 'reusing');
  arrow(g, 650, RA+40, 650, RB-42, P.coral, 2.5, re, ramp(f, at(b, 'reusing'), 40));
  ink(g, 'Reuse k_j as v_j · 直接复用', 674, 440, 22, re, P.coral, 'left');
  chip(g, [560, RB-38, 180, 76], P.coral, 'v_j = k_j', on(b, 'value'), 28);
  const att = on(b, 'value', 40);
  arrow(g, 740, RB, 796, RB, P.white, 2.5, att);
  plaque(g, [800, RB-50, 200, 100], P.cyan, 'Attention', '注意力', att, [28, 22], .5);
  arrow(g, 1000, RB, 1046, RB, P.white, 2.5, on(b, 'leaks'));
  const leak = on(b, 'leaks', 40), out = on(b, 'output');
  g.glass([1050, RB-38, 150, 76], P.gloss, .5*leak*(1-out));
  g.glass([1050, RB-38, 150, 76], P.orange, .55*out);
  ink(g, 'o_i', 1125, RB, 34, leak, P.white, 'center', 'formula');
  ink(g, 'Position Leakage · 位置污染', 1125, 480, 22, on(b, 'leaks'), P.orange);
  // VO-RoPE: inverse rotation on the output's rotary subspace.
  const inv = on(b, 'inversely');
  arrow(g, 1200, RB, 1278, RB, P.white, 2.5, inv);
  gate(g, 1350, RB, 'R_j⁻¹', P.orange, inv, -spin);
  ink(g, 'VO-RoPE · DeepSeek-V4', 1420, 430, 24, on(b, 'vorope'), P.white);
  g.line([1350, 464, 1350, RB-80], P.gloss, 1.5, on(b, 'vorope'), false, false, true);
  arrow(g, 1422, RB, 1466, RB, P.white, 2.5, on(b, 'subspace'));
  const clean = on(b, 'subspace', 40);
  g.glass([1470, RB-38, 170, 76], P.green, .5*clean);
  ink(g, 'o_i', 1530, RB, 34, clean, P.white, 'center', 'formula');
  check(g, 1574, RB+4, 26, P.green, on(b, 'identity'));
  // In exact arithmetic the two rotations cancel …
  const id = on(b, 'identity'), brk = on(b, 'brk', 30);
  ink(g, 'R_j⁻¹ R_j = I', 1500, RA, 40, id*off(b, 'brk'), P.gold, 'center', 'formula');
  ink(g, 'Exact Arithmetic · 精确算术', 1500, RA+54, 22, on(b, 'exact'), P.gloss);
  ink(g, 'R_j⁻¹ Q(R_j c_j) ≠ c_j', 1500, RA, 34, brk, P.coral, 'center', 'formula');
  // … but BF16 / FP8 storage sits between them.
  const q = on(b, 'bf16', 30);
  g.data([1238, RB-70, 24, 140], P.coral, .9*brk);
  ink(g, 'BF16 / FP8 Rounding · 低精度舍入', 1190, 715, 22, q, P.coral);
  // Rotary-pair channels with one outlier spike.
  const ch = on(b, 'bf16', 40), spike = ramp(f, at(b, 'bf16'), 50);
  ink(g, 'Rotary-Pair Channels · 旋转成对通道', 150, 820, 22, ch, P.gloss, 'left');
  g.line([160, 790, 500, 790], P.axis, 1.5, ch);
  for (let i = 0; i < 12; i++) {
    const h = i === 4 ? 30+190*spike : 14+26*Math.abs(Math.sin(i*1.7+.4));
    g.data([170+i*27, 790-h, 17, h], i === 4 ? P.coral : P.gloss, (i === 4 ? .92 : .6)*ch);
  }
  ink(g, 'Outlier · 离群通道', 312, 540, 22, on(b, 'fp8'), P.coral, 'left');
  // The open question at the self-attended position.
  const jq = on(b, 'j'), qq = on(b, 'i', 16);
  ink(g, 'j = i', 1462, 712, 28, jq, P.gold, 'center', 'formula');
  ink(g, '?', 1560, 712, 40, qq, P.gold, 'center', 'question');
  ink(g, 'Exact Cancellation Broken in BF16/FP8 → ?', 1560, 792, 24, on(b, 'self'), P.white);
  ink(g, '低精度为何失效？', 1560, 840, 26, qq, P.gold, 'center', 'question');
}

// ── 2.5 (paper) ─────────────────────────────────────────────────────────────
// Toy rotary pair (outlier ≫ partner): rotate by θ, round to a coarse grid, rotate back.
const O:XY = [300, 470], S = 2, GRID = 40, TH = 40*Math.PI/180;
const V0:[number, number] = [130, 6];
const rot = ([x, y]:[number, number], q:number):[number, number] => [x*Math.cos(q)-y*Math.sin(q), x*Math.sin(q)+y*Math.cos(q)];
const V1 = rot(V0, TH);
const V1Q:[number, number] = [GRID*Math.round(V1[0]/GRID), GRID*Math.round(V1[1]/GRID)];
const V2 = rot(V1Q, -TH);
const sc = ([x, y]:[number, number]):XY => [O[0]+S*x, O[1]-S*y];
const INK = P.bg;
export function eqOne(g:Stage, b:Clock) {
  const f = b.frame, pa = ramp(f, 0, 30);
  g.paper([150, 150, 1620, 720], pa);
  ink(g, 'MiniMax-M4 §2.1 · Fig 3 & Eq 1', 1750, 840, 18, pa, P.axis, 'right', 'source');
  // Upper half: the rounding trap, drawn on one rotary pair.
  const plane = ramp(f, 20, 40);
  const XL = 330, YL = 220, GS = GRID*S;
  for (let k = 1; k*GS < XL; k++) g.line([O[0]+k*GS, O[1], O[0]+k*GS, O[1]-YL+10], P.axis, 1, .5*plane*on(b, 'bf16'));
  for (let k = 1; k*GS < YL; k++) g.line([O[0], O[1]-k*GS, O[0]+XL-10, O[1]-k*GS], P.axis, 1, .5*plane*on(b, 'bf16'));
  g.line([O[0], O[1], O[0]+XL, O[1]], INK, 2, plane, true);
  g.line([O[0], O[1], O[0], O[1]-YL], INK, 2, plane, true);
  ink(g, 'outlier', O[0]+XL, O[1]+26, 20, plane, INK, 'right');
  ink(g, 'partner', O[0]-30, O[1]-YL+8, 20, plane, INK, 'right');
  const p0 = sc(V0), turn = ramp(f, at(b, 'rotations'), 60);
  g.line([O[0], O[1], p0[0], p0[1]], P.blue, 3.5, plane, true);
  const vr = rot(V0, TH*turn), pr = sc(vr);
  g.line([O[0], O[1], pr[0], pr[1]], P.blue, 2.5, on(b, 'rotations')*(1-on(b, 'inverse', 30)*.6), true, false, true);
  g.path(arc(O[0], O[1], 70, 0, -TH*turn, 18), P.orange, 2.5, on(b, 'rotations'));
  ink(g, 'R_j', O[0]+140, O[1]-262, 24, on(b, 'rotations'), P.orange, 'center', 'formula');
  // Rounding: the rotated point snaps to the nearest representable value.
  const snap = ramp(f, at(b, 'rounding'), 40), pq = sc(V1Q), p1 = sc(V1);
  const ps:XY = [mix(p1[0], pq[0], snap), mix(p1[1], pq[1], snap)];
  g.dot(ps[0], ps[1], 7, P.coral, on(b, 'irrev'));
  // Inverse rotation of the rounded point misses the original.
  const back = ramp(f, at(b, 'inverse'), 60), vb = rot(V1Q, -TH*back), pb = sc(vb);
  g.line([O[0], O[1], pb[0], pb[1]], P.coral, 3, on(b, 'inverse'), true);
  const p2 = sc(V2), err = on(b, 'undo');
  g.line([p0[0], p0[1], p2[0], p2[1]], P.coral, 3, err);
  ring(g, (p0[0]+p2[0])/2, (p0[1]+p2[1])/2, 22, P.coral, 2, on(b, 'self'));
  ink(g, 'Δ', 655, 404, 26, err, P.coral, 'center', 'formula');
  // Steps.
  ink(g, '离群通道不可逆舍入 · Irreversible Outlier Rounding', 700, 214, 30, on(b, 'here'), INK, 'left');
  ink(g, '① R_j 正旋转 · Rotate the Rotary Pair', 700, 280, 22, on(b, 'rotations'), INK, 'left');
  ink(g, '② BF16 / FP8 存储 · Round to the Coarse Grid', 700, 326, 22, on(b, 'rounding'), INK, 'left');
  ink(g, '③ R_j⁻¹ 逆旋转 · Cannot Undo the Rounding', 700, 372, 22, on(b, 'undo'), INK, 'left');
  ink(g, 'j = i：末尾词元 Value 梯度相对误差剧增 · Severe Relative Error', 700, 438, 22, on(b, 'relerr'), P.coral, 'left');
  g.line([200, 528, 1720, 528], P.axis, 1.5, ramp(f, at(b, 'eq1')-30, 30), false, false, true);
  // Lower half: Eq 1 — rotate 64 dims for the key, keep 192 rotary-free dims for the value.
  const e1 = on(b, 'eq1');
  ink(g, 'Eq (1) · 去旋转 Value · Rotary-Free Value', 200, 566, 28, e1, INK, 'left');
  const BX = 400, PX = 2.5, RX = BX+64*PX, END = BX+256*PX;
  const rows:[string, number, number][] = [['c_j', 610, on(b, 'eq1', 40)], ['k_j', 690, on(b, 'd256')], ['v_j', 770, on(b, 'values')]];
  for (const [name, y, a] of rows) ink(g, name, BX-24, y+20, 30, a, INK, 'right', 'formula');
  const [, , ca] = rows[0], [, , ka] = rows[1], [, , va] = rows[2];
  g.data([BX, 600, 64*PX, 60], P.orange, .9*ca);
  ink(g, 'c_j^R · 64', BX+32*PX, 630, 22, ca, P.white, 'center', 'formula');
  g.data([RX, 600, 192*PX, 60], P.blue, .9*ca);
  ink(g, 'c_j^N · 192', RX+96*PX, 630, 22, ca, P.white, 'center', 'formula');
  const ra = on(b, 'rope');
  g.data([BX, 680, 64*PX, 60], P.orange, .9*ka);
  ink(g, 'R_j c_j^R', BX+32*PX, 710, 22, ka*ra, P.white, 'center', 'formula');
  g.data([RX, 680, 192*PX, 60], P.blue, .9*ka);
  ink(g, 'c_j^N', RX+96*PX, 710, 22, ka, P.white, 'center', 'formula');
  ink(g, '全 256 维 Key · Full 256-D', END+30, 710, 22, ka, INK, 'left');
  g.rect([BX, 760, 64*PX, 60], P.axis, 1.5, va, true, true);
  cross(g, BX+32*PX, 790, 10, P.coral, on(b, 'd192'), 3);
  g.data([RX, 760, 192*PX, 60], P.green, .9*va);
  ink(g, 'v_j = c_j^N ∈ ℝ¹⁹²', RX+96*PX, 790, 22, va, P.white, 'center', 'formula');
  ink(g, '192 维去旋转 · Rotary-Free', END+30, 790, 22, on(b, 'nonrot'), INK, 'left');
  for (const [x, y0, y1, a] of [[BX+32*PX, 660, 680, ka], [RX+96*PX, 660, 680, ka], [RX+96*PX, 740, 760, va]] as const)
    g.line([x, y0+4, x, y1-4], P.axis, 1.5, a, true, false, true);
  const zs:[string, string, number][] = [
    ['zero', '0 Inverse Rotation · 0 次逆旋转', 630], ['zero', '无离群截断 · 0 Outlier Rounding', 710], ['cache', '0 Extra KV Bytes · 0 额外 KV 字节', 790],
  ];
  zs.forEach(([cue, s, y], i) => {
    const a = ramp(f, at(b, cue)+(cue === 'zero' ? 30*i : 0), 27);
    check(g, 1366, y+2, 20, P.green, a);
    ink(g, s, 1412, y, 22, a, INK, 'left');
  });
}
