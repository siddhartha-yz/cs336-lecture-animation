// Act 3.5–3.6 · Cinema v3: Muon scaling & semantic matrix boundaries; 10-step quintic Newton–Schulz (Eq 37, Table 3 & Fig 5).
import {
  Clock, Stage, P, at, clamp, col, ink, lin, mix, off, on, ramp, tex, trace, vAdam, vMuon, vSigma, type XY,
} from './kit';

// ── 3.5 ─────────────────────────────────────────────────────────────────────
type SplitRow = {label:string; zh:string; cue:string; parts:string[]; isTex:boolean; c1:string; c2:string};
const SPLIT_ROWS:SplitRow[] = [
  {label:'QKV → by Head', zh:'按头切分', cue:'qkv', parts:['h_{1}', 'h_{2}', 'h_{3}', 'h_{4}', 'h_{5}', 'h_{6}'], isTex:true, c1:P.blue, c2:P.cyan},
  {label:'MLP fc1 → gate | up', zh:'拆成 gate 与 up', cue:'fc1', parts:['gate', 'up'], isTex:false, c1:P.cyan, c2:P.green},
  {label:'MTP Fusion → embed | hidden', zh:'拆成嵌入与隐藏', cue:'mtp', parts:['embed', 'hidden'], isTex:false, c1:P.purple, c2:P.magenta},
  {label:'MSA2 Index-Q → by Head', zh:'索引查询按头切分', cue:'msa2', parts:['h_{1}', 'h_{2}', 'h_{3}', 'h_{4}'], isTex:true, c1:P.orange, c2:P.gold},
];
const RX = 910, RW = 850;

export function muon(g:Stage, b:Clock) {
  const f = b.frame, intro = clamp(f/18);

  // A · Top-left: smooth zero-spike training loss curve.
  const LX0 = 156, LX1 = 760, LY0 = 306, LY1 = 134;
  g.line([LX0, LY0, LX1+12, LY0], P.white, 1.8, intro*.85, true, true);
  g.line([LX0, LY0, LX0, LY1-10], P.white, 1.8, intro*.85, true, true);
  ink(g, 'Training Loss · 训练损失', LX0+16, LY1-12, 22, intro, P.gloss, 'left');

  const loss:XY[] = Array.from({length:61}, (_, i) => {
    const u = i/60, x = mix(LX0+6, LX1, u);
    const y = LY0-18-130*Math.exp(-u*4.2)+1.6*Math.sin(u*28);
    return [x, y] as XY;
  });
  const drawn = trace(loss, ramp(f, 12, 190));
  if (drawn.length >= 2) {
    const last = drawn[drawn.length-1];
    g.poly([...drawn, [last[0], LY0], [drawn[0][0], LY0]], {fill:P.cyan, fill2:P.bg, a:intro, fillAlpha:.22});
    g.path(drawn, P.lightCyan, 3.5, intro, true, false, 10);
    g.dot(last[0], last[1], 7, P.gold, on(b, 'spike', 24), true, 12);
    g.dot(last[0], last[1], 3, P.white, on(b, 'spike', 24));
  }
  ink(g, '0 Loss Spikes · 0 次损失尖峰', LX1, 184, 26, on(b, 'spike', 32), P.gold, 'right', 'number');

  // B · Mid-left: Muon 2D backbone scaling (pure black void + gold accent bar + LaTeX Write).
  const mu = on(b, 'updates', 36);
  g.data([140, 366, 6, 214], P.gold, mu);
  tex(g, `${vMuon}\\;\\cdot\\;m\\times n\\;\\text{2D Matrices}`, 166, 386, 30, {
    align:'left', a:mu, write:on(b, 'updates', 44),
  });
  ink(g, '主干全部二维权重正交化更新', 166, 432, 22, on(b, 'twod', 28), P.gloss, 'left');
  tex(g, `\\text{scale} = ${col(P.gold, '0.2\\,\\sqrt{\\max(m,\\,n)}')}`, 166, 496, 38, {
    align:'left', a:on(b, 'scaling', 16), write:on(b, 'sqrt', 48), glow:10*on(b, 'max', 30),
  });
  ink(g, '≈ AdamW 0.2 RMS + Per-Head QK-Norm', 166, 568, 22, on(b, 'rms', 28), P.white, 'left', 'number');

  // C · Bottom-left: AdamW exceptions (gradient pills with black ink, no glass cards).
  const ad = on(b, 'emb', 36);
  g.data([140, 620, 6, 182], P.lightCyan, ad);
  tex(g, `${vAdam}\\;\\cdot\\;\\text{Exceptions}`, 166, 642, 30, {
    align:'left', a:ad, write:on(b, 'emb', 40),
  });
  ink(g, '保留在 AdamW 轨道 · 保护嵌入与视觉精度', 166, 686, 21, ad, P.gloss, 'left');

  const excs:[string, string, number, number][] = [
    ['emb', 'Embeddings', 166, 184],
    ['lm', 'LM Head', 366, 156],
    ['vit', 'Pretrained ViT', 538, 228],
  ];
  excs.forEach(([cue, label, x, w]) => {
    const a = on(b, cue, 28);
    g.gradRect([x, 718, w, 40], P.blue, P.lightCyan, {a:.9*a, line:P.white, st:1.2, glow:6*a, main:true});
    ink(g, label, x+w/2, 738, 21, a, P.bg, 'center', 'anchor', 700);
  });
  ink(g, '词嵌入 · 输出头 · 沿用 AdamW 预训练的 ViT', 166, 788, 21, on(b, 'vit', 28), P.gloss, 'left');

  // D · Right column: Semantic Matrix Boundaries — gold laser splits each fused matrix, orthogonalizes, rejoins.
  const sem = on(b, 'semantic', 36);
  const ghost = Math.max(intro*.18, sem);
  ink(g, 'Semantic Matrix Boundaries · 语义矩阵边界', RX+RW/2, 132, 28, sem, P.white);
  const rejoin = ramp(f, at(b, 'orth')+44, 72);

  SPLIT_ROWS.forEach((row, r) => {
    const y = 224+144*r;
    const show = Math.max(ghost*.22, sem*ramp(f, at(b, 'semantic')+10*r, 28));
    const cut = on(b, row.cue, 38);
    ink(g, row.label, RX, y-32, 23, sem*ramp(f, at(b, 'semantic')+10*r, 28), P.white, 'left');
    ink(g, row.zh, RX+RW, y-32, 21, sem*cut, P.gloss, 'right');

    const gap = 18*cut*(1-rejoin), n = row.parts.length, w = (RW-(n-1)*gap)/n;
    row.parts.forEach((part, i) => {
      const x = RX+i*(w+gap);
      g.gradRect([x, y, w, 58], row.c1, row.c2, {a:.88*show, line:P.white, st:1.3, glow:6*cut, main:true});
      const labelA = sem*mix(.55, 1, cut);
      if (row.isTex) tex(g, part, x+w/2, y+29, 24, {a:labelA, color:P.bg});
      else ink(g, part, x+w/2, y+29, 22, labelA, P.bg, 'center', 'anchor', 700);

      const flash = clamp(1-Math.abs(f-at(b, 'orth')-10*(r*3+i))/22);
      if (flash*cut > .02) g.rect([x-2, y-2, w+4, 62], P.white, 3, flash*cut, false, false, 14);
    });

    // Sweeping gold laser beam slicing along semantic boundaries.
    const u = lin(f, at(b, row.cue), 38);
    if (u > 0 && u < 1) {
      const lx = mix(RX-12, RX+RW+12, u);
      g.line([lx, y-12, lx, y+70], P.gold, 3.5, sem, false, false, false, 16);
      g.dot(lx, y+29, 6, P.white, sem, false, 12);
    }
  });

  ink(g, 'Orthogonalize Each Block by Own Dims, Then Rejoin · 逐块正交化再拼回', RX+RW/2, 782, 23, on(b, 'eachblock', 30), P.gold);
  ink(g, 'MiniMax-M4 · §2.3 (p. 9)', 1830, 856, 18, intro, P.gloss, 'right', 'source');
}

// ── 3.6 ─────────────────────────────────────────────────────────────────────
// Fig 5 dual log-axis curves + Eq 37 quintic Newton–Schulz + Table 3 coefficient schedule.
const sig = (z:number) => 1/(1+Math.exp(-z));
const LX0 = 186, LX1 = 856, RX0 = 1070, RX1 = 1760, PY0 = 448, PY1 = 126;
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
const LAYER_RMS = [.06, .09, .12, .18, .2, .21, .19, .2, .21, .2, .19, .2, .18, .11, .08, .05];

export function schulz(g:Stage, b:Clock) {
  const f = b.frame, intro = clamp(f/18);
  const figIn = on(b, 'fig', 48), early = 1-figIn;

  // Phase A (upper stage) · Per-layer update RMS under 10 Polar Express steps in TF32.
  if (early > .005) {
    const dimA = mix(1, .34, on(b, 'custom', 40))*early;
    ink(g, 'Update RMS per Layer · 逐层更新 RMS (TF32)', 1756, 108, 22, Math.max(intro*.4, on(b, 'update', 30))*dimA, P.white, 'right');
    g.line([186, PY0, 1760, PY0], P.white, 1.8, intro*early, true, true);
    const targetY = PY0-232;
    g.line([186, targetY, 1760, targetY], P.gold, 2, on(b, 'p2', 28)*dimA, false, false, true, 6);
    ink(g, '0.2', 162, targetY, 24, on(b, 'p2', 28)*dimA, P.gold, 'right', 'number');

    LAYER_RMS.forEach((v, i) => {
      const low = v < .15, x = 216+i*96;
      const h = 1160*v*ramp(f, at(b, 'update')+5*i, 28);
      if (h > 1) {
        g.gradRect([x, PY0-h, 62, h], low ? P.coral : P.blue, low ? P.orange : P.lightCyan, {
          dir:'y', a:.9*dimA*on(b, 'update', 24), line:P.white, st:1.1, glow:low ? 8*dimA : 0, main:true,
        });
      }
    });
    ink(g, 'Early Layers · 浅层偏低', 360, 492, 22, on(b, 'early', 28)*dimA, P.coral);
    ink(g, 'Late Layers · 深层偏低', 1590, 492, 22, on(b, 'layers', 28)*dimA, P.coral);
  }

  // Pre-fix diagnosis in lower stage (retires cleanly before custom@768).
  const preOut = off(b, 'custom', 30);
  if (preOut > .005) {
    const pol = on(b, 'polar', 28)*preOut;
    g.data([140, 594, 6, 84], P.gold, pol);
    ink(g, 'Polar Express × 10 Steps · TF32', 166, 616, 26, pol, P.gold, 'left');
    ink(g, '常规 10 步迭代', 166, 658, 22, pol, P.gloss, 'left');
    g.bezier([700, 636], [790, 636], [820, 636], [910, 636], P.coral, {
      st:2.6, a:on(b, 'tiny', 28)*preOut, t:on(b, 'tiny', 36), arrow:true, glow:6,
    });
    tex(g, `\\text{Tiny Normalized } ${vSigma} \\not\\to 1`, 960, 614, 34, {
      align:'left', a:on(b, 'tiny', 16)*preOut, write:on(b, 'tiny', 40), color:P.coral,
    });
    ink(g, '极小归一化奇异值拉不起来', 960, 666, 24, on(b, 'never', 28)*preOut, P.gloss, 'left');
  }

  // Phase B (lower stage) · Eq 37 quintic Newton–Schulz + Table 3 a_k schedule.
  const cust = on(b, 'custom', 32);
  if (cust > .005) {
    g.data([104, 578, 5, 240], P.gold, cust);
    ink(g, 'Eq 37 · Custom 10-Step Quintic Newton–Schulz', 124, 588, 24, cust, P.white, 'left');
    tex(g, `X \\leftarrow ${col(P.gold, 'a_{k}')}X + ${col(P.cyan, 'b_{k}')}(XX^{\\top})X + ${col(P.green, 'c_{k}')}(XX^{\\top})^{2}X`,
      124, 650, 31, {align:'left', a:on(b, 'quintic', 16), write:on(b, 'quintic', 52)});

    ink(g, 'k = 1:   (4.7325, −12.3350, 8.7963)', 124, 714, 22, on(b, 'c1', 28), P.gold, 'left', 'number');
    ink(g, 'k = 4–7: (3.6404, −4.5833, 1.7338)', 124, 756, 22, on(b, 'c4', 28), P.cyan, 'left', 'number');
    ink(g, 'k = 10:  (2.0, −1.5, 0.5)', 124, 798, 22, on(b, 'c10', 28), P.green, 'left', 'number');

    // Table 3 a_k bar chart (k = 1..10, only published values drawn solid; others dashed).
    const tb = on(b, 'table', 34);
    tex(g, col(P.gold, 'a_{k}'), 900, 730, 28, {align:'right', a:tb});
    g.line([920, 792, 1796, 792], P.white, 1.6, tb, true, true);
    const known:Record<number, [number, string, string, string, string]> = {
      0:[4.7325, '4.7325', 'c1', P.gold, P.orange],
      3:[3.6404, '3.6404', 'c4', P.blue, P.cyan],
      4:[3.6404, '3.6404', 'c4', P.blue, P.cyan],
      5:[3.6404, '3.6404', 'c4', P.blue, P.cyan],
      6:[3.6404, '3.6404', 'c4', P.blue, P.cyan],
      9:[2.0, '2.0', 'c10', P.cyan, P.green],
    };
    for (let k = 0; k < 10; k++) {
      const x = 936+k*85, kn = known[k];
      ink(g, String(k+1), x+32, 816, 20, tb, P.gloss, 'center', 'number');
      if (!kn) {
        g.rect([x, 768, 64, 24], P.axis, 1.4, .75*tb, false, true);
        continue;
      }
      const [v, s, cue, c1, c2] = kn;
      const a = on(b, cue, 28)*ramp(f, at(b, cue)+4*(k > 0 ? k-3 : 0), 22);
      const h = 36*v*a;
      if (h > 1) g.gradRect([x, 792-h, 64, h], c1, c2, {dir:'y', a:.9*a, line:P.white, st:1.1, glow:6*a, main:true});
      if (k === 0 || k === 9) ink(g, s, x+32, 792-36*v-24, 20, a, P.white, 'center', 'number');
    }
    // Single clean group label over the repeated 3.6404 plateau (k = 4..7) so adjacent bars never clash.
    const c4A = on(b, 'c4', 28);
    g.path([[936+3*85, 654], [936+3*85, 646], [936+6*85+64, 646], [936+6*85+64, 654]], P.cyan, 1.6, c4A);
    ink(g, '3.6404 × 4 Steps', 936+4.5*85+32, 622, 21, c4A, P.cyan, 'center', 'number');
  }

  // Phase C (upper stage) · Fig 5 dual log-axis plots with glowing curves & zoom connector.
  if (figIn > .005) {
    const ax = figIn, zoom = on(b, 'preserve', 36);
    for (const [x0, x1] of [[LX0, LX1], [RX0, RX1]]) {
      g.line([x0, PY0, x1+10, PY0], P.white, 1.8, ax, true, true);
      g.line([x0, PY0, x0, PY1-10], P.white, 1.8, ax, true, true);
    }
    tex(g, `F(${vSigma})`, LX0+18, 96, 28, {align:'left', a:ax});
    tex(g, `F(${vSigma})`, RX0+18, 96, 28, {align:'left', a:ax});
    ink(g, 'Zoom 0.996–1.004 · 精度放大', RX0+104, 96, 22, ax, P.gloss, 'left');

    // Left panel log ticks (10^-8 .. 10^-3) via crisp LaTeX.
    for (let i = 0; i < 6; i++) {
      const exp = -8+i, x = lx(exp);
      g.line([x, PY0, x, PY0+8], P.white, 1.5, ax);
      tex(g, `10^{${exp}}`, x, 488, 22, {a:ax, color:exp === -5 ? P.gold : P.gloss});
    }
    // Right panel log ticks (10^-5 .. 1).
    for (let i = 0; i < 6; i++) {
      const exp = -5+i, x = rx(exp);
      g.line([x, PY0, x, PY0+8], P.white, 1.5, ax);
      tex(g, exp === 0 ? '1' : `10^{${exp}}`, x, 488, 22, {a:ax, color:P.gloss});
    }
    // Y-axis ticks.
    ([[0, '0'], [.5, '0.5'], [1, '1.0']] as [number, string][]).forEach(([v, s]) => {
      g.line([LX0-8, ly(v), LX0, ly(v)], P.white, 1.5, ax);
      ink(g, s, LX0-24, ly(v), 20, ax, P.gloss, 'right', 'number');
    });
    ([[.996, '0.996'], [1, '1.000'], [1.004, '1.004']] as [number, string][]).forEach(([v, s]) => {
      g.line([RX0-8, ry(v), RX0, ry(v)], P.white, 1.5, ax);
      ink(g, s, RX0-24, ry(v), 20, ax, P.gloss, 'right', 'number');
    });
    g.line([LX0, ly(1), LX1, ly(1)], P.axis, 1.2, .65*ax, false, false, true);
    g.line([RX0, ry(1), RX1, ry(1)], P.axis, 1.2, .65*ax, false, false, true);

    // Zoom bridge connecting the near-1.0 band of left panel to the full height of right panel.
    if (zoom > .01) {
      const zBandTop = ly(1.03), zBandBot = ly(.97);
      g.rect([lx(-5), zBandTop, LX1-lx(-5), zBandBot-zBandTop], P.lightCyan, 1.4, .75*zoom*ax, false, true);
      g.poly([[LX1, zBandTop], [RX0, PY1], [RX0, PY0], [LX1, zBandBot]], {
        fill:P.lightCyan, fill2:P.bg, a:.35*zoom*ax, fillAlpha:.14, line:P.lightCyan, st:1, main:false,
      });
    }

    // Three glowing curves (M4 coral stands out with stronger stroke & glow).
    SCHED.forEach((s, i) => {
      const t = ramp(f, at(b, s[6]), 64);
      const isM4 = i === 2;
      g.path(trace(curveL(s), t), s[1], isM4 ? 4.2 : 2.6, ax, true, false, isM4 ? 14 : 4);
      g.path(trace(curveR(s), zoom), s[1], isM4 ? 3.4 : 2.2, ax*zoom, true, false, isM4 ? 10 : 0);
      // Legend in empty lower-left quadrant of left panel.
      g.line([214, 294+44*i, 252, 294+44*i], s[1], isM4 ? 4 : 3, ax, false, false, false, isM4 ? 8 : 0);
      ink(g, s[0], 270, 294+44*i, 22, ax, isM4 ? P.coral : P.white, 'left');
    });
    ink(g, '10 Steps · TF32', 214, 248, 22, ax, P.gloss, 'left');

    // Glowing gold marker at σ = 10^-5.
    const e5 = on(b, 'e5', 30);
    const y5 = ly(sig((-5+5.55)/.13));
    g.line([lx(-5), PY0, lx(-5), y5+10], P.gold, 2.2, e5*ax, false, false, true, 8);
    g.dot(lx(-5), y5, 9, P.gold, e5*ax, true, 14);
    g.dot(lx(-5), y5, 3.5, P.white, e5*ax);
    tex(g, `\\approx 1\\;@\\;${col(P.gold, '10^{-5}')}`, lx(-5)+18, 286, 26, {align:'left', a:e5*ax});

    // Bottom axis title cleanly swaps to final conclusion on acc@2124.
    ink(g, 'Input Singular Value · 输入奇异值', 960, 534, 22, ax*off(b, 'acc', 24), P.gloss);
    ink(g, 'All Muon Layers Restore 0.2 RMS · 全层恢复 0.2 更新尺度', 960, 534, 26, ax*on(b, 'acc', 28), P.gold, 'center', 'number');
  }

  ink(g, 'MiniMax-M4 · Fig 5 (p. 10) · Table 3 & Eq 37 (pp. 77–78)', 1830, 862, 18, intro, P.gloss, 'right', 'source');
}
