// Act 3.5–3.6: Muon scaling + semantic matrix boundaries; the 10-step Newton–Schulz schedule and Fig 5.
import {Clock, Stage, P, at, chip, clamp, ink, lin, mix, on, off, ramp, trace, type XY} from './kit';

// ── 3.5 ─────────────────────────────────────────────────────────────────────
type Row = [label:string, zh:string, cue:string, parts:string[], color:string];
const ROWS:Row[] = [
  ['QKV → by Head', '按头切分', 'qkv', ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'], P.cyan],
  ['MLP fc1 → gate | up', '拆成 gate 与 up', 'fc1', ['gate', 'up'], P.green],
  ['MTP Fusion → embed | hidden', '拆成嵌入与隐藏', 'mtp', ['embed', 'hidden'], P.purple],
  ['MSA2 Index-Q → by Head', '索引查询按头切分', 'msa2', ['h1', 'h2', 'h3', 'h4'], P.orange],
];
const RX = 960, RW = 780;
export function muon(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 40);
  // Zero-spike training loss.
  const lc = on(b, 'spike', 40);
  g.line([200, 320, 760, 320], P.white, 1.5, intro*.8, true);
  g.line([200, 170, 200, 320], P.white, 1.5, intro*.8, true);
  ink(g, 'Training Loss · 训练损失', 216, 140, 22, intro, P.gloss, 'left');
  const loss:XY[] = Array.from({length:57}, (_, i) => {
    const x = 200+10*i;
    return [x, 300-112*Math.exp(-(x-200)/120)+1.5*Math.sin(x/9)];
  });
  g.path(trace(loss, ramp(f, 20, 180)), P.lightCyan, 2.5, intro, true);
  ink(g, '0 Loss Spikes · 0 次损失尖峰', 760, 200, 26, lc, P.gold, 'right', 'number');
  // Muon lane: every 2D backbone matrix.
  const mu = on(b, 'updates', 40);
  g.glass([160, 380, 660, 210], P.gold, .3*mu);
  ink(g, 'Muon · 主干全部 2D 权重矩阵', 490, 414, 28, mu, P.gold);
  ink(g, 'm × n Orthogonalized Update · 正交化更新', 490, 458, 22, on(b, 'mn'), P.white);
  ink(g, 'scale = 0.2 · √max(m, n)', 490, 506, 32, on(b, 'sqrt'), P.gold, 'center', 'formula');
  ink(g, '≈ AdamW RMS 0.2 + Per-Head QK-Norm', 490, 554, 22, on(b, 'rms'), P.white, 'center', 'number');
  g.line([490, 590, 490, 616], P.axis, 1.5, on(b, 'emb'));
  // AdamW lane: the exceptions.
  const ad = on(b, 'emb', 40);
  g.glass([160, 620, 660, 218], P.lightCyan, .3*ad);
  ink(g, 'AdamW · 保留例外参数', 490, 654, 26, ad, P.lightCyan);
  chip(g, [180, 688, 300, 62], P.lightCyan, 'Embeddings · 词嵌入', on(b, 'emb'), 22);
  chip(g, [500, 688, 300, 62], P.lightCyan, 'LM Head · 输出头', on(b, 'lm'), 22);
  chip(g, [180, 762, 620, 62], P.lightCyan, 'Pretrained ViT · 沿用 AdamW 预训练的 ViT', on(b, 'vit'), 22);
  // Semantic boundaries: a gold laser cuts each fused matrix, blocks orthogonalize, then rejoin.
  const sem = on(b, 'semantic', 40);
  ink(g, 'Semantic Matrix Boundaries · 语义矩阵边界', 1350, 160, 30, sem, P.white);
  const rejoin = ramp(f, at(b, 'orth')+40, 70);
  ROWS.forEach(([label, zh, cue, parts, color], r) => {
    const y = 250+150*r, show = sem*ramp(f, at(b, 'semantic')+12*r, 30), cut = on(b, cue, 40);
    ink(g, label, RX, y-42, 24, show, P.white, 'left', 'formula');
    ink(g, zh, RX+RW, y-42, 22, show*cut, P.gloss, 'right');
    const gap = 16*cut*(1-rejoin), n = parts.length, w = (RW-(n-1)*gap)/n;
    parts.forEach((s, i) => {
      const x = RX+i*(w+gap);
      g.data([x, y, w, 64], color, .82*show);
      ink(g, s, x+w/2, y+32, 22, show*mix(.55, 1, cut), P.white, 'center', 'formula');
      const flash = clamp(1-Math.abs(f-at(b, 'orth')-10*(r*3+i))/24);
      g.rect([x, y, w, 64], P.white, 3, flash*cut, true);
    });
    const u = lin(f, at(b, cue), 40);
    if (u > 0 && u < 1) g.line([mix(RX-10, RX+RW+10, u), y-10, mix(RX-10, RX+RW+10, u), y+74], P.gold, 3, show);
  });
  ink(g, 'Orthogonalize Each Block, Then Rejoin · 逐块正交化再拼回', 1350, 802, 24, on(b, 'eachblock'), P.gold);
  ink(g, 'MiniMax-M4 · §2.3 (p. 9)', 1840, 852, 20, intro, P.gloss, 'right', 'source');
}

// ── 3.6 ─────────────────────────────────────────────────────────────────────
const sig = (z:number) => 1/(1+Math.exp(-z));
// Left: log10 σ ∈ [−8, −3], F ∈ [0, 1.2]. Right: log10 σ ∈ [−5, 0], F ∈ [0.996, 1.004].
const LX0 = 200, LX1 = 880, RX0 = 1040, RX1 = 1720, PY0 = 450, PY1 = 150;
const lx = (l:number) => LX0+(l+8)/5*(LX1-LX0), ly = (v:number) => PY0-v/1.2*(PY0-PY1);
const rx = (l:number) => RX0+(l+5)/5*(RX1-RX0), ry = (v:number) => PY0-(v-.996)/.008*(PY0-PY1);
type Sched = [name:string, color:string, c:number, w:number, amp:number, ph:number, cue:string];
const SCHED:Sched[] = [
  ['Polar Express', P.gold, -3.75, .12, .0018, 1.0, 'polar2'],
  ['DeepSeek-V4', P.purple, -3.55, .12, .0015, 2.2, 'ds'],
  ['MiniMax-M4', P.coral, -5.55, .13, .0021, .4, 'lifts'],
];
const curveL = ([, , c, w]:Sched):XY[] => Array.from({length:101}, (_, i) => {
  const l = -8+5*i/100;
  return [lx(l), ly(sig((l-c)/w))] as XY;
});
const curveR = ([, , c, w, amp, ph]:Sched):XY[] => {
  const pts:XY[] = [];
  for (let i = 0; i <= 120; i++) {
    const l = -5+5*i/120, v = sig((l-c)/w)+amp*Math.sin(2.9*l+ph)*sig((l-c-1)/.3);
    if (v >= .9962 && v <= 1.0038) pts.push([rx(l), ry(v)]);
  }
  return pts;
};
const RMS = [.06, .09, .12, .18, .2, .21, .19, .2, .21, .2, .19, .2, .18, .11, .08, .05];
export function schulz(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 40);
  const figIn = on(b, 'fig', 50), early = 1-figIn;
  // Phase A: per-layer update RMS under 10 Polar Express steps (TF32).
  const dimA = mix(1, .35, on(b, 'custom', 40))*early;
  ink(g, 'Update RMS per Layer · 逐层更新 RMS', 1720, 116, 22, on(b, 'update')*dimA, P.white, 'right');
  g.line([200, PY0, 1720, PY0], P.white, 1.5, intro*early, true);
  const target = PY0-240;
  g.line([200, target, 1720, target], P.gold, 2, on(b, 'p2')*dimA, false, true);
  ink(g, '0.2', 176, target, 24, on(b, 'p2')*dimA, P.gold, 'right', 'number');
  RMS.forEach((v, i) => {
    const low = v < .15, x = 230+i*92, h = 1200*v*ramp(f, at(b, 'update')+6*i, 30);
    g.data([x, PY0-h, 60, h], low ? P.coral : P.lightCyan, .86*dimA*on(b, 'update', 30));
  });
  ink(g, 'Early Layers · 浅层', 368, 500, 22, on(b, 'early')*dimA, P.coral);
  ink(g, 'Late Layers · 深层', 1552, 500, 22, on(b, 'layers')*dimA, P.coral);
  // Before the fix: 10 Polar Express steps cannot lift tiny normalized σ.
  const pre = on(b, 'tf32', 40)*off(b, 'custom', 30);
  chip(g, [160, 600, 560, 64], P.gold, 'Polar Express × 10 Steps · TF32', on(b, 'polar')*off(b, 'custom', 30), 26, .3);
  ink(g, 'Tiny Normalized σ Never Reach 1', 1280, 616, 28, on(b, 'tiny')*off(b, 'custom', 30), P.coral);
  ink(g, '极小归一化奇异值拉不起来', 1280, 664, 26, on(b, 'never')*off(b, 'custom', 30), P.gloss);
  g.line([780, 632, 900, 632], P.axis, 2, pre, true);
  // Phase B: Eq 37 and the Table 3 schedule.
  const eq = on(b, 'quintic', 40);
  ink(g, 'Custom 10-Step Quintic Newton–Schulz', 160, 616, 28, on(b, 'custom', 40), P.white, 'left');
  ink(g, 'X ← a·X + b·(XXᵀ)X + c·(XXᵀ)²X', 160, 670, 30, eq, P.gold, 'left', 'formula');
  ink(g, 'Eq 37 · 5 次多项式迭代', 160, 716, 22, on(b, 'eq'), P.gloss, 'left');
  ink(g, 'k = 1: (4.7325, −12.3350, 8.7963)', 160, 762, 24, on(b, 'c1'), P.white, 'left', 'number');
  ink(g, 'k = 10: (2.0, −1.5, 0.5)', 160, 808, 24, on(b, 'cc'), P.white, 'left', 'number');
  const tb = on(b, 'table', 40);
  ink(g, 'a_k', 830, 790, 24, tb, P.white, 'right', 'formula');
  g.line([850, 820, 1790, 820], P.white, 1.5, tb, true);
  const known:Record<number, [number, string, string]> = {
    0:[4.7325, '4.7325', 'c1'], 3:[3.6404, '3.6404', 'c4'], 4:[3.6404, '3.6404', 'c4'],
    5:[3.6404, '3.6404', 'c4'], 6:[3.6404, '3.6404', 'c4'], 9:[2.0, '2.0', 'c10']};
  for (let k = 0; k < 10; k++) {
    const x = 870+k*92, kn = known[k];
    ink(g, String(k+1), x+36, 852, 20, tb, P.gloss, 'center', 'number');
    if (!kn) { g.rect([x, 796, 72, 24], P.axis, 1.5, tb, true, true); continue; }
    const [v, s, cue] = kn, a = on(b, cue, 30)*ramp(f, at(b, cue)+5*(k-3), 24), h = 40*v*a;
    const color = k === 0 ? P.gold : k === 9 ? P.green : P.cyan;
    g.data([x, 820-h, 72, h], color, .86*a);
    ink(g, s, x+36, 820-40*v-31, 22, a, P.white, 'center', 'number');
  }
  // Phase C: Fig 5, both panels.
  const ax = figIn;
  for (const [x0, x1] of [[LX0, LX1], [RX0, RX1]]) {
    g.line([x0, PY0, x1, PY0], P.white, 1.5, ax, true);
    g.line([x0, PY0, x0, PY1], P.white, 1.5, ax, true);
  }
  ink(g, 'F(σ)', LX0+18, 112, 22, ax, P.white, 'left', 'formula');
  ink(g, 'F(σ) · Zoom 0.996–1.004 · 放大', RX0+18, 112, 22, ax, P.white, 'left', 'formula');
  ['10⁻⁸', '10⁻⁷', '10⁻⁶', '10⁻⁵', '10⁻⁴', '10⁻³'].forEach((s, i) => {
    g.line([lx(-8+i), PY0, lx(-8+i), PY0+8], P.white, 1.5, ax);
    ink(g, s, lx(-8+i), 494, 20, ax, i === 3 ? P.gold : P.gloss, 'center', 'number');
  });
  ['10⁻⁵', '10⁻⁴', '10⁻³', '10⁻²', '10⁻¹', '1'].forEach((s, i) => {
    g.line([rx(-5+i), PY0, rx(-5+i), PY0+8], P.white, 1.5, ax);
    ink(g, s, rx(-5+i), 494, 20, ax, P.gloss, 'center', 'number');
  });
  ([[0, '0'], [.5, '0.5'], [1, '1.0']] as [number, string][]).forEach(([v, s]) => {
    g.line([LX0-8, ly(v), LX0, ly(v)], P.white, 1.5, ax);
    ink(g, s, LX0-34, ly(v), 20, ax, P.gloss, 'right', 'number');
  });
  ([[.996, '0.996'], [1, '1.000'], [1.004, '1.004']] as [number, string][]).forEach(([v, s]) => {
    g.line([RX0-8, ry(v), RX0, ry(v)], P.white, 1.5, ax);
    ink(g, s, RX0-34, ry(v), 20, ax, P.gloss, 'right', 'number');
  });
  g.line([LX0, ly(1), LX1, ly(1)], P.axis, 1, .6*ax, false, true);
  g.line([RX0, ry(1), RX1, ry(1)], P.axis, 1, .6*ax, false, true);
  ink(g, 'Input Singular Value σ · 输入奇异值', 960, 542, 22, ax*off(b, 'acc'), P.white);
  const zoom = on(b, 'preserve', 40);
  SCHED.forEach((s, i) => {
    const t = ramp(f, at(b, s[6]), 70);
    g.path(trace(curveL(s), t), s[1], i === 2 ? 3.5 : 2.5, ax, true);
    g.path(trace(curveR(s), zoom), s[1], i === 2 ? 3 : 2.2, ax*zoom, true);
    // Legend in the empty lower-left of the left panel.
    g.line([222, 319+45*i, 256, 319+45*i], s[1], 3, ax);
    ink(g, s[0], 281, 319+45*i, 22, ax, P.white, 'left');
  });
  ink(g, 'All 10 Steps · TF32', 222, 272, 22, ax, P.gloss, 'left');
  // The 10⁻⁵ marker.
  const e5 = on(b, 'e5');
  g.line([lx(-5), PY0, lx(-5), ly(1)+14], P.gold, 2, e5, false, true);
  g.dot(lx(-5), ly(sig((-5+5.55)/.13)), 7, P.gold, e5);
  ink(g, '≈ 1 @ 10⁻⁵', lx(-5)+22, 300, 22, e5, P.gold, 'left', 'number');
  ink(g, 'All Muon Layers Restore 0.2 RMS · 全层恢复 0.2 更新尺度', 960, 542, 26, on(b, 'acc'), P.gold, 'center', 'number');
  ink(g, 'MiniMax-M4 · Fig 5 (p. 10) · Table 3 & Eq 37 (pp. 77–78)', 160, 860, 18, intro, P.gloss, 'left', 'source');
}
