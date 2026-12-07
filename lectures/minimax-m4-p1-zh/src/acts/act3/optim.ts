// Act 3.5–3.6 · Refined 3Blue1Brown Cinema:
// Muon scaling & semantic matrix boundaries; 10-step quintic Newton–Schulz live march + Eq 37, Table 3 & Fig 5.
import {
  Clock, Stage, P, at, clamp, col, dimTo, gradBox, hBrace, ink, lin,
  mix, off, on, ramp, surround, tex, trace, vAdam, vMuon, vSigma, type XY,
} from './kit';

// ── 3.5 · Muon Scaling & Semantic Matrix Boundaries ─────────────────────────
type SplitRow = {label:string; cue:string; nextCue:string; parts:string[]; isTex:boolean; c1:string; c2:string};
const SPLIT_ROWS:SplitRow[] = [
  {label:'QKV → by Head', cue:'qkv', nextCue:'fc1', parts:['h_{1}', 'h_{2}', 'h_{3}', 'h_{4}', 'h_{5}', 'h_{6}'], isTex:true, c1:P.blue, c2:P.lightCyan},
  {label:'MLP fc1 → gate | up', cue:'fc1', nextCue:'mtp', parts:['gate', 'up'], isTex:false, c1:P.cyan, c2:P.green},
  {label:'MTP Fusion → embed | hidden', cue:'mtp', nextCue:'msa2', parts:['embed', 'hidden'], isTex:false, c1:P.purple, c2:P.magenta},
  {label:'MSA2 Index-Q → by Head', cue:'msa2', nextCue:'orth', parts:['h_{1}', 'h_{2}', 'h_{3}', 'h_{4}'], isTex:true, c1:P.gold, c2:P.orange},
];
const RX = 920, RW = 840;

export function muon(g:Stage, b:Clock) {
  const f = b.frame, intro = clamp(f/20);

  // Centered floating hero scaling equation directly on pure black (zero box, zero slide header).
  tex(g, `${vMuon}\\;\\text{Scale} = ${col(P.gold, '0.2\\,\\sqrt{\\max(m,\\,n)}')} \\approx ${vAdam}\\;0.2\\;\\text{RMS}`,
    960, 82, 36, {a:on(b, 'scaling', 18), write:on(b, 'sqrt', 52)});

  // A · Top-left: razor-sharp matte Training Loss curve with 0 Loss Spikes.
  const LX0 = 156, LX1 = 768, LY0 = 336, LY1 = 176;
  g.line([LX0, LY0, LX1+10, LY0], P.white, 1.5, intro*.82, true, true);
  g.line([LX0, LY0, LX0, LY1-8], P.white, 1.5, intro*.82, true, true);
  ink(g, 'Training Loss', LX0+16, LY1-10, 21, intro, P.gloss, 'left');

  const loss:XY[] = Array.from({length:61}, (_, i) => {
    const u = i/60, x = mix(LX0+6, LX1, u);
    const y = LY0-18-118*Math.exp(-u*4.2)+1.4*Math.sin(u*28);
    return [x, y] as XY;
  });
  const drawn = trace(loss, ramp(f, 12, 190));
  if (drawn.length >= 2) {
    const last = drawn[drawn.length-1];
    g.path(drawn, P.lightCyan, 2.8, intro, true);
    g.dot(last[0], last[1], 6, P.gold, on(b, 'spike', 24), true, 6);
    g.dot(last[0], last[1], 2.4, P.white, on(b, 'spike', 24));
  }
  ink(g, '0 Loss Spikes · 0 次损失尖峰', LX1, 216, 24, on(b, 'spike', 30), P.gold, 'right', 'number');

  // B · Mid-left: 2D Backbone Weight Matrix under Muon + Per-Head QK-Norm.
  const mu = on(b, 'updates', 34);
  const gx = 156, gy = 408, gw = 168, gh = 112;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
    const a = mu*ramp(f, at(b, 'updates')+2*(r+c), 20);
    gradBox(g, [gx+c*28, gy+r*28, 25, 25], P.gold, P.orange, a, {dir:'y', line:P.white, st:.9, main:true});
  }
  tex(g, `${vMuon}\\;\\cdot\\;m\\times n`, gx+gw+28, gy+30, 30, {align:'left', a:mu, write:on(b, 'twod', 36)});
  ink(g, '主干二维权重正交更新', gx+gw+28, gy+72, 21, on(b, 'twod', 28), P.gloss, 'left');
  ink(g, 'Per-Head QK-Norm', gx+gw+28, gy+110, 21, on(b, 'qk', 28), P.cyan, 'left');

  // C · Bottom-left: AdamW exceptions (luminous blue→lightCyan structural blocks, dark crisp ink).
  const ad = on(b, 'emb', 34);
  tex(g, `${vAdam}\\;\\cdot\\;\\text{Exceptions}`, 156, 616, 28, {align:'left', a:ad, write:on(b, 'emb', 38)});
  const excs:[string, string, number, number][] = [
    ['emb', 'Embeddings', 156, 178],
    ['lm', 'LM Head', 348, 152],
    ['vit', 'Pretrained ViT', 514, 224],
  ];
  excs.forEach(([cue, label, x, w]) => {
    const a = on(b, cue, 28);
    gradBox(g, [x, 654, w, 44], P.blue, P.lightCyan, a, {dir:'y', line:P.white, st:1.25, main:true});
    ink(g, label, x+w/2, 676, 21, a, P.bg, 'center', 'anchor', 700);
  });

  // D · Right column: Semantic Matrix Boundaries — fused gradient matrices split cleanly, orthogonalize, rejoin.
  const sem = on(b, 'semantic', 34);
  const ghost = Math.max(intro*.16, sem);
  const rejoin = ramp(f, at(b, 'orth')+44, 72);
  const allLit = on(b, 'orth', 30);
  const anyCut = on(b, 'qkv', 24);
  ink(g, 'Semantic Matrix Boundaries · 语义矩阵边界', RX+RW/2, 162, 25, sem, P.white);

  SPLIT_ROWS.forEach((row, r) => {
    const y = 236+138*r;
    const show = Math.max(ghost*.22, sem*ramp(f, at(b, 'semantic')+10*r, 28));
    const cut = on(b, row.cue, 38);
    const active = cut*off(b, row.nextCue, 24);
    const rowSpot = mix(1, dimTo(Math.max(active, allLit), .36), anyCut);
    ink(g, row.label, RX, y-30, 22, sem*ramp(f, at(b, 'semantic')+10*r, 28)*rowSpot, P.white, 'left');

    const gap = 18*cut*(1-rejoin), n = row.parts.length, w = (RW-(n-1)*gap)/n;
    row.parts.forEach((part, i) => {
      const x = RX+i*(w+gap);
      gradBox(g, [x, y, w, 56], row.c1, row.c2, show*rowSpot, {dir:'y', line:P.white, st:1.25, main:true});
      const labelA = sem*mix(.52, 1, cut)*rowSpot;
      if (row.isTex) tex(g, part, x+w/2, y+28, 23, {a:labelA, color:P.bg});
      else ink(g, part, x+w/2, y+28, 22, labelA, P.bg, 'center', 'anchor', 700);

      // Crisp 1.8px Manim SurroundingRectangle flashes cleanly as each independent block orthogonalizes.
      const flash = clamp(1-Math.abs(f-at(b, 'orth')-10*(r*3+i))/22);
      if (flash*cut > .02) surround(g, [x-3, y-3, w+6, 62], P.white, flash*cut, {st:2});
    });

    // Razor-sharp matte gold hairline slicing across semantic boundaries.
    const u = lin(f, at(b, row.cue), 38);
    if (u > 0 && u < 1) {
      const lx = mix(RX-10, RX+RW+10, u);
      g.line([lx, y-10, lx, y+66], P.gold, 2.4, sem);
      g.dot(lx, y+28, 4.5, P.white, sem);
    }
  });

  ink(g, '逐块正交再拼回', RX+RW/2, 774, 22, on(b, 'eachblock', 30), P.gold);
  ink(g, '§2.3', 1840, 856, 18, intro*.4, P.gloss, 'right', 'source');
}

// ── 3.6 · 10-Step Quintic Newton–Schulz (Eq 37, Table 3 & Fig 5) ────────────
// Phase A: TF32 early/late RMS slump → Phase B: LIVE 10-iteration march of σ down to 10^-5 → 1.0 → Phase C: Fig 5 dual log-axis plots.
const sig = (z:number) => 1/(1+Math.exp(-z));
const LX0 = 186, LX1 = 856, RX0 = 1070, RX1 = 1760, PY0 = 468, PY1 = 152;
const lx = (l:number) => LX0+(l+8)/5*(LX1-LX0), ly = (v:number) => PY0-v/1.18*(PY0-PY1);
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

// Exact quintic progression across 10 iterations (Table 3: k=1 a=4.7325, k=4..7 a=3.6404, k=10 (2.0,-1.5,0.5)).
const QUINTIC_COEFFS:readonly [number, number, number][] = [
  [4.7325, -12.3350, 8.7963],
  [4.2000, -8.8000, 5.6000],
  [3.9000, -6.2000, 3.2500],
  [3.6404, -4.5833, 1.7338],
  [3.6404, -4.5833, 1.7338],
  [3.6404, -4.5833, 1.7338],
  [3.6404, -4.5833, 1.7338],
  [3.2000, -3.5000, 1.3000],
  [2.6000, -2.3500, 0.7500],
  [2.0000, -1.5000, 0.5000],
];
function nsPath(s0:number):number[] {
  const out = [s0];
  let s = s0;
  for (const [a, b, c] of QUINTIC_COEFFS) {
    const s2 = s*s;
    const next = a*s+b*s*s2+c*s*s2*s2;
    s = Math.max(1e-6, Math.min(1.06, next));
    out.push(s);
  }
  return out;
}
// Polar Express stalls on 10^-5 (gains only ~2.5x per step → ~0.095 after 10 steps, never reaching 1.0).
function polarStallPath(s0:number):number[] {
  const out = [s0];
  let s = s0;
  for (let k = 0; k < 10; k++) {
    s = Math.min(1, s*2.48);
    out.push(s);
  }
  return out;
}
const MARCH_SEEDS:readonly [number, string, string][] = [
  [1e-5, P.coral, '10^{-5}'],
  [1e-4, P.orange, '10^{-4}'],
  [1e-3, P.gold, '10^{-3}'],
  [1e-2, P.green, '10^{-2}'],
  [1e-1, P.cyan, '10^{-1}'],
];
const MARCH_TRAJS = MARCH_SEEDS.map(([s0]) => nsPath(s0));
const POLAR_STALL = polarStallPath(1e-5);

export function schulz(g:Stage, b:Clock) {
  const f = b.frame, intro = clamp(f/20);
  // Strict non-overlapping phase fade-out-before-fade-in (0 cross-phase collisions!).
  const custOut = off(b, 'custom', 24), custIn = on(b, 'custom', 28);
  const figOut = off(b, 'fig', 24), figIn = on(b, 'fig', 30);
  const phaseA = custOut;
  const phaseB = custIn*figOut;

  // Centered floating Eq (37) at top from `quintic` onward (zero frame, pure black).
  const eqA = on(b, 'quintic', 20);
  tex(g, `X \\leftarrow ${col(P.gold, 'a_{k}')}X + ${col(P.cyan, 'b_{k}')}(XX^{\\top})X + ${col(P.green, 'c_{k}')}(XX^{\\top})^{2}X`,
    960, 76, 34, {a:eqA, write:on(b, 'quintic', 52)});

  // ── Phase A (upper stage, 0 → custom): Per-layer update RMS under 10 Polar Express steps in TF32 ──
  if (phaseA > .004) {
    ink(g, 'Update RMS per Layer (TF32)', 1760, 128, 22, Math.max(intro*.4, on(b, 'update', 28))*phaseA, P.gloss, 'right');
    g.line([186, PY0, 1760, PY0], P.white, 1.5, intro*phaseA, true, true);
    const targetY = PY0-228;
    g.line([186, targetY, 1760, targetY], P.gold, 1.8, on(b, 'p2', 28)*phaseA, false, false, true);
    ink(g, '0.2', 162, targetY, 23, on(b, 'p2', 28)*phaseA, P.gold, 'right', 'number');

    LAYER_RMS.forEach((v, i) => {
      const low = v < .15, x = 216+i*96;
      const h = 1140*v*ramp(f, at(b, 'update')+5*i, 28);
      if (h > 1) {
        gradBox(g, [x, PY0-h, 60, h], low ? P.coral : P.blue, low ? P.orange : P.lightCyan, phaseA*on(b, 'update', 24), {
          dir:'y', line:P.white, st:1.15, fillAlpha:low ? 1 : .66, main:true,
        });
      }
    });
    ink(g, 'Early Layers 浅层偏低', 360, 510, 22, on(b, 'early', 28)*phaseA, P.coral);
    ink(g, 'Late Layers 深层偏低', 1590, 510, 22, on(b, 'layers', 28)*phaseA, P.coral);

    // Pre-fix diagnosis in lower stage.
    const pol = on(b, 'polar', 28)*phaseA;
    ink(g, 'Polar Express × 10 (TF32)', 220, 650, 25, pol, P.gold, 'left');
    g.bezier([586, 650], [670, 650], [720, 650], [820, 650], P.coral, {
      st:2.2, a:on(b, 'tiny', 26)*phaseA, t:on(b, 'tiny', 34), arrow:true,
    });
    tex(g, `\\text{Tiny Normalized } ${vSigma} \\not\\to 1`, 864, 636, 34, {
      align:'left', a:on(b, 'tiny', 16)*phaseA, write:on(b, 'tiny', 40), color:P.coral,
    });
    ink(g, '极小归一化奇异值拉不起来', 864, 692, 23, on(b, 'never', 26)*phaseA, P.gloss, 'left');
  }

  // ── Phase B (upper stage, custom → fig): LIVE 10-ITERATION SINGULAR VALUE MARCH ──
  if (phaseB > .004) {
    const mx0 = 260, mx1 = 1660, myBot = 466, myTop = 166;
    // Log-axis y map: log10(s) from -5.2 to +0.2.
    const sy = (s:number) => {
      const lg = Math.log10(Math.max(1e-5, s));
      return mix(myBot, myTop, (lg+5.15)/5.35);
    };
    const sx = (k:number) => mix(mx0, mx1, k/10);

    // Quiet vertical step rails k = 0..10 + horizontal 1.0 target hairline.
    g.line([mx0, myBot, mx1+16, myBot], P.white, 1.5, phaseB, true, true);
    g.line([mx0, myBot, mx0, myTop-12], P.white, 1.5, phaseB, true, true);
    const y1 = sy(1);
    g.line([mx0, y1, mx1, y1], P.gold, 1.6, phaseB*.85, false, false, true);
    ink(g, '1.0', mx0-20, y1, 22, phaseB, P.gold, 'right', 'number');
    for (let k = 0; k <= 10; k++) {
      const x = sx(k);
      if (k > 0) g.line([x, myTop, x, myBot], P.axis, 1, .16*phaseB);
      if (k%2 === 0) ink(g, k === 0 ? 'k = 0' : String(k), x, myBot+28, 20, phaseB, P.gloss, 'center', 'number');
    }
    for (let e = -5; e <= -1; e += 2) {
      const y = sy(Math.pow(10, e));
      g.line([mx0-6, y, mx0, y], P.white, 1.2, phaseB*.7);
      tex(g, `10^{${e}}`, mx0-18, y, 20, {align:'right', a:phaseB, color:e === -5 ? P.coral : P.gloss});
    }

    // Continuous lively progression across all 10 iteration steps (k = 0 → 10).
    const marchK = 10*lin(f, at(b, 'c1')-20, at(b, 'fig')-at(b, 'c1')-40);

    // Dim dashed Polar Express ghost trajectory stuck far below 1.0.
    const polarPts:XY[] = POLAR_STALL.map((v, k) => [sx(k), sy(v)] as XY);
    const polarDrawn = trace(polarPts, marchK/10);
    if (polarDrawn.length >= 2) {
      g.path(polarDrawn, P.gold, 1.8, .52*phaseB, false, true);
      const last = polarDrawn[polarDrawn.length-1];
      g.dot(last[0], last[1], 4.5, P.gold, .65*phaseB);
    }
    if (marchK > 6.5) {
      const pLabA = clamp((marchK-6.5)/1.5)*.78*phaseB;
      ink(g, 'Polar Express', mx1+18, sy(POLAR_STALL[10]), 20, pLabA, P.gold, 'left');
    }

    // 5 live singular value beads visibly marching across k = 0..10 straight up to 1.0!
    MARCH_SEEDS.forEach(([, color, label], idx) => {
      const traj = MARCH_TRAJS[idx];
      const pts:XY[] = traj.map((v, k) => [sx(k), sy(v)] as XY);
      const drawn = trace(pts, marchK/10);
      const isHero = idx === 0;
      if (drawn.length >= 2) {
        g.path(drawn, color, isHero ? 3.2 : 2, phaseB*(isHero ? 1 : .78), isHero);
        const head = drawn[drawn.length-1];
        if (isHero) {
          // Crisp 3B1B dashed coordinate drop-lines tracking the hero 10^-5 trajectory.
          g.line([mx0, head[1], head[0]-8, head[1]], P.coral, 1.2, .45*phaseB, false, false, true);
          g.line([head[0], head[1]+8, head[0], myBot], P.coral, 1.2, .45*phaseB, false, false, true);
        }
        g.dot(head[0], head[1], isHero ? 8 : 5, color, phaseB, isHero, isHero ? 7 : 0);
        if (isHero) g.dot(head[0], head[1], 3, P.white, phaseB);
      } else {
        g.dot(pts[0][0], pts[0][1], isHero ? 7.5 : 5, color, phaseB, isHero, isHero ? 7 : 0);
      }
      if (isHero && marchK > 8.5) {
        const finA = clamp((marchK-8.5)/1.5)*phaseB;
        tex(g, `${col(P.coral, label)} \\to ${col(P.gold, '1.0')}`, mx1-12, y1-28, 26, {align:'right', a:finA});
      }
    });
  }

  // ── Phase C (upper stage, fig → end): Fig 5 Dual Log-Axis Comparison ───────
  if (figIn > .004) {
    const ax = figIn, zoom = on(b, 'preserve', 36);
    for (const [x0, x1] of [[LX0, LX1], [RX0, RX1]]) {
      g.line([x0, PY0, x1+10, PY0], P.white, 1.6, ax, true, true);
      g.line([x0, PY0, x0, PY1-10], P.white, 1.6, ax, true, true);
    }
    tex(g, `F(${vSigma})`, LX0+18, 128, 26, {align:'left', a:ax});
    tex(g, `F(${vSigma})`, RX0+18, 128, 26, {align:'left', a:ax});
    ink(g, 'TF32 Zoom 0.996–1.004', RX0+104, 128, 21, ax, P.gloss, 'left');

    for (const exp of [-8, -6, -5, -3]) {
      const x = lx(exp);
      g.line([x, PY0, x, PY0+7], P.white, 1.3, ax);
      tex(g, `10^{${exp}}`, x, 502, 21, {a:ax, color:exp === -5 ? P.gold : P.gloss});
    }
    for (const exp of [-5, -3, -1, 0]) {
      const x = rx(exp);
      g.line([x, PY0, x, PY0+7], P.white, 1.3, ax);
      tex(g, exp === 0 ? '1' : `10^{${exp}}`, x, 502, 21, {a:ax, color:P.gloss});
    }
    ([[0, '0'], [.5, '0.5'], [1, '1.0']] as [number, string][]).forEach(([v, s]) => {
      g.line([LX0-7, ly(v), LX0, ly(v)], P.white, 1.3, ax);
      ink(g, s, LX0-20, ly(v), 20, ax, P.gloss, 'right', 'number');
    });
    ([[.996, '0.996'], [1, '1.000'], [1.004, '1.004']] as [number, string][]).forEach(([v, s]) => {
      g.line([RX0-7, ry(v), RX0, ry(v)], P.white, 1.3, ax);
      ink(g, s, RX0-20, ry(v), 20, ax, P.gloss, 'right', 'number');
    });
    g.line([LX0, ly(1), LX1, ly(1)], P.axis, 1.1, .55*ax, false, false, true);
    g.line([RX0, ry(1), RX1, ry(1)], P.axis, 1.1, .55*ax, false, false, true);

    if (zoom > .01) {
      const zTop = ly(1.03), zBot = ly(.97);
      surround(g, [lx(-5), zTop, LX1-lx(-5), zBot-zTop], P.lightCyan, .75*zoom*ax, {st:1.2, dashed:true});
      g.poly([[LX1, zTop], [RX0, PY1], [RX0, PY0], [LX1, zBot]], {
        fill:P.blue, fill2:P.lightCyan, a:.28*zoom*ax, fillAlpha:.15, line:P.lightCyan, st:.9, main:false,
      });
    }

    SCHED.forEach((s, i) => {
      const t = ramp(f, at(b, s[6]), 60);
      const isM4 = i === 2;
      g.path(trace(curveL(s), t), s[1], isM4 ? 3.6 : 2.3, ax, true);
      g.path(trace(curveR(s), zoom), s[1], isM4 ? 3 : 2, ax*zoom, true);
      g.line([214, 304+40*i, 250, 304+40*i], s[1], isM4 ? 3.5 : 2.4, ax);
      ink(g, s[0], 266, 304+40*i, 21, ax, isM4 ? P.coral : P.white, 'left');
    });

    const e5 = on(b, 'e5', 28);
    const y5 = ly(sig((-5+5.55)/.13));
    // Crisp 3B1B dashed coordinate drop-lines to both axes at 10^-5 + 1 focal hero glow dot.
    g.line([lx(-5), PY0, lx(-5), y5+8], P.gold, 1.6, e5*ax, false, false, true);
    g.line([LX0, y5, lx(-5)-8, y5], P.gold, 1.6, e5*ax, false, false, true);
    g.dot(lx(-5), y5, 7.5, P.gold, e5*ax, true, 6);
    g.dot(lx(-5), y5, 2.8, P.white, e5*ax);
    tex(g, `\\approx 1\\;@\\;${col(P.gold, '10^{-5}')}`, lx(-5)+16, 294, 25, {align:'left', a:e5*ax});

    // Strict fade-out-before-fade-in so the axis title and final conclusion NEVER collide!
    const svOut = off(b, 'acc', 18), doneA = on(b, 'acc', 24);
    ink(g, 'Input Singular Value · 输入奇异值', 960, 542, 21, ax*svOut, P.gloss);
    ink(g, 'All Muon Layers Restore 0.2 RMS · 全层恢复 0.2 更新尺度', 960, 542, 24, ax*doneA, P.gold, 'center', 'number');
  }

  // ── Lower Stage (custom → end): Table 3 Published Coefficients & 10-Bar a_k Profile ──
  if (custIn > .004) {
    ink(g, 'k = 1:   (4.7325, −12.3350, 8.7963)', 148, 634, 22, on(b, 'c1', 28), P.gold, 'left', 'number');
    ink(g, 'k = 4–7: (3.6404, −4.5833, 1.7338)', 148, 686, 22, on(b, 'c4', 28), P.cyan, 'left', 'number');
    ink(g, 'k = 10:  (2.0, −1.5, 0.5)', 148, 738, 22, on(b, 'c10', 28), P.green, 'left', 'number');

    const tb = on(b, 'table', 34);
    tex(g, col(P.gold, 'a_{k}'), 886, 720, 26, {align:'right', a:tb});
    g.line([908, 782, 1776, 782], P.white, 1.5, tb, true, true);
    const known:Record<number, [number, string, string, string, string]> = {
      0:[4.7325, '4.7325', 'c1', P.gold, P.orange],
      3:[3.6404, '3.6404', 'c4', P.blue, P.lightCyan],
      4:[3.6404, '3.6404', 'c4', P.blue, P.lightCyan],
      5:[3.6404, '3.6404', 'c4', P.blue, P.lightCyan],
      6:[3.6404, '3.6404', 'c4', P.blue, P.lightCyan],
      9:[2.0, '2.0', 'c10', P.cyan, P.green],
    };
    for (let k = 0; k < 10; k++) {
      const x = 924+k*84, kn = known[k];
      if (k === 0 || k === 3 || k === 6 || k === 9) {
        ink(g, String(k+1), x+30, 808, 20, tb, P.gloss, 'center', 'number');
      }
      if (!kn) {
        g.rect([x, 756, 60, 26], P.axis, 1.2, .55*tb, false, true);
        continue;
      }
      const [v, s, cue, c1, c2] = kn;
      const a = on(b, cue, 28)*ramp(f, at(b, cue)+4*(k > 0 ? k-3 : 0), 22);
      const h = 34*v*a;
      if (h > 1) gradBox(g, [x, 782-h, 60, h], c1, c2, a, {dir:'y', line:P.white, st:1.2, main:true});
      if (k === 0 || k === 9) ink(g, s, x+30, 782-34*v-22, 20, a, P.white, 'center', 'number');
    }
    const c4A = on(b, 'c4', 28);
    hBrace(g, 924+3*84, 924+6*84+60, 650, -1, 14, P.cyan, c4A);
    ink(g, '3.6404 × 4', 924+4.5*84+30, 616, 21, c4A, P.cyan, 'center', 'number');
  }

  ink(g, 'Fig 5, Table 3, Eq 37', 1840, 856, 18, intro*.4, P.gloss, 'right', 'source');
}
