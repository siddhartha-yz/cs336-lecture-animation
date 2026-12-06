// Act 1.10–1.12 · Pure 3B1B Matte: p1_14-style proportional compute ledger, Fig 2 RL curve, and 5-layer stack.
import {
  Clock, Stage, P, at, brace, check, cite, clamp, col, ink, lin, matteBar, mix, on, pieCircle,
  ramp, sCtl, surround, tex, trace, type XY,
} from './kit';

// ── 1.10: compute_budget_20_21_percent ──────────────────────────────────────
// Directly modeled on p1_14.png: centered LaTeX equation floating cleanly over a single
// proportional matte 3-block horizontal bar (100% + 20% + 21%) under a silky flat matte loss curve.
const LX = 230, LY = 486, LH = 96, UNIT = 10.2;
const W_PRE = 100*UNIT, W_MID = 20*UNIT, W_POST = 21*UNIT; // 1020 + 204 + 214.2 = 1438.2px
const X_MID = LX+W_PRE, X_POST = X_MID+W_MID, X_END = X_POST+W_POST;

function smoothLoss(u:number) { return .24+.76*Math.pow(1+13*u, -.56); }

export function ledger(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 8, 36);
  g.camera(mix(1, 1.014, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  const pre = ramp(f, at(b, 'pre'), 188);
  const mid = ramp(f, at(b, 'p20')-38, 68);
  const post = ramp(f, at(b, 'p21')-38, 68);

  // Centered pure-3B1B equation floating cleanly at top (exact p1_14.png feel, zero box/rule).
  tex(g, `\\text{Compute} \\;=\\; ${col(P.cyan, '100\\%')} \\;+\\; ${col(P.green, '20\\%')} \\;+\\; ${col(P.gold, '21\\%')}`,
    960, 96, 40, {a:on(b, 'ledger', 20), write:on(b, 'ledger', 50)});

  // Upper region: Silky flat matte Training Loss curve over quiet 1px horizontal hairlines.
  const yBot = 396, yTop = 196;
  for (let i = 0; i <= 4; i++) {
    const yy = mix(yBot, yTop, i/4);
    g.line([LX, yy, X_END, yy], P.axis, 1, (i ? .26 : .55)*intro);
  }
  g.line([LX, yBot, LX, yTop-8], P.white, 1.6, intro);
  ink(g, '训练损失', LX+14, yTop-18, 22, on(b, 'ledger'), P.lightCyan, 'left');

  const u = clamp((W_PRE*pre+W_MID*mid+W_POST*post)/(X_END-LX));
  const pts:XY[] = [];
  for (let i = 0; i <= 88; i++) {
    const t = i/88;
    pts.push([LX+(X_END-LX)*t, yBot-(smoothLoss(t)-.24)/.76*(yBot-yTop-12)]);
  }
  const vis = trace(pts, u);
  if (vis.length >= 2) {
    const last = vis[vis.length-1];
    g.path(vis, P.lightCyan, 3, intro, true, false);
    g.dot(last[0], last[1], 5.5, P.lightCyan, intro);
    g.dot(last[0], last[1], 2.2, P.white, intro);
  }

  // Clean zero-loss-spikes verification directly above the flat tail (zero glass box!).
  const z = on(b, 'zero', 26);
  if (z > .005) {
    check(g, 1300, 260, 16, P.green, z);
    ink(g, '全程零损失尖峰', 1328, 260, 23, z, P.green, 'left');
  }

  // Hero: Single proportional matte 3-block horizontal bar (flush white edges, just like p1_14.png!).
  g.rect([LX, LY, X_END-LX, LH], P.axis, 1.2, .35*intro, false, true);

  if (pre > .005) {
    matteBar(g, [LX, LY, W_PRE*pre, LH], P.blue, clamp(pre*4), {
      line:P.white, st:1.5, fillAlpha:.86, main:true,
    });
  }
  if (mid > .005) {
    matteBar(g, [X_MID, LY, W_MID*mid, LH], P.green, clamp(mid*4), {
      line:P.white, st:1.5, fillAlpha:.86, main:true,
    });
  }
  if (post > .005) {
    matteBar(g, [X_POST, LY, W_POST*post, LH], P.gold, clamp(post*4), {
      line:P.white, st:1.5, fillAlpha:.90, main:true,
    });
  }

  // Labels cleanly attached directly to each proportional block.
  ink(g, 'Pre-Training (100%)', LX+W_PRE/2, LY+LH/2, 28, clamp((pre-.65)/.35), P.white);
  ink(g, '24K 稀疏预训练', LX+W_PRE/2, LY+LH+38, 23, on(b, 'k24'), P.cyan);

  ink(g, '20%', X_MID+W_MID/2, LY+LH/2, 28, clamp((mid-.6)/.4), P.bg, 'center', 'number', 700);
  ink(g, '中训', X_MID+W_MID/2, LY-26, 22, on(b, 'mid'), P.green);

  // Clean Manim brace under Mid-Training expanding into its 3 stages (zero glass boxes!).
  const stg = on(b, 'stages');
  if (stg > .005) {
    brace(g, X_MID+6, X_MID+W_MID-6, LY+LH+10, 1, P.green, stg);
    const sx = X_MID+W_MID/2;
    ink(g, '192K', sx-82, LY+LH+56, 22, on(b, 'k192'), P.white, 'center', 'number');
    ink(g, '→', sx-38, LY+LH+56, 21, on(b, 'm1'), P.green);
    ink(g, '1M', sx+2, LY+LH+56, 22, on(b, 'm1'), P.white, 'center', 'number');
    ink(g, '→', sx+42, LY+LH+56, 21, on(b, 'sft'), P.green);
    ink(g, 'SFT', sx+82, LY+LH+56, 22, on(b, 'sft'), P.green);
    ink(g, '3 个阶段', sx, LY+LH+92, 20, stg, P.gloss);
  }

  ink(g, '21%', X_POST+W_POST/2, LY+LH/2, 28, clamp((post-.6)/.4), P.bg, 'center', 'number', 700);
  ink(g, 'Post-Training RL', X_POST+W_POST/2, LY-26, 22, on(b, 'post'), P.gold);
  ink(g, '28 Experts + MOPD', X_POST+W_POST/2+12, LY+LH+38, 20, on(b, 'p21'), P.gold);

  // Minimalist 3B1B ticking proportion pie-circles visualizing 20% and 21% of pre-training budget.
  if (mid > .02) pieCircle(g, X_MID+W_MID/2, 768, 28, .20*mid, P.green, clamp(mid*3));
  if (post > .02) pieCircle(g, X_POST+W_POST/2, 768, 28, .21*post, P.gold, clamp(post*3));
}

// ── 1.11: non_saturating_rl_scaling_curve ───────────────────────────────────
// Clean Fig 2 right plot (1× → 100× relative RL compute vs Composite Index 50 → 70) climbing
// steadily in solid coral and extending smoothly as a dashed gold trajectory into Unexplored Regime.
const SX0 = 280, SX1 = 1380, SX_MAX = 1690, SY0 = 740, SY1 = 192;
const sx = (v:number) => SX0+v/100*(SX1-SX0);
const sy = (v:number) => SY0-(v-50)/20*(SY0-SY1);
const RUNS:readonly [number, number][] = [
  [1, 53], [10, 55.2], [20, 56.9], [30, 58.3], [40, 59.5], [50, 60.6],
  [60, 61.6], [70, 62.5], [80, 63.4], [90, 64.2], [100, 65],
];

export function scaling(g:Stage, b:Clock) {
  const f = b.frame, axes = ramp(f, 8, 36);
  g.camera(mix(1, 1.015, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  // Quiet horizontal gridlines (1px P.axis at alpha 0.28).
  [50, 55, 60, 65, 70].forEach(v => {
    const yy = sy(v);
    if (v > 50) g.line([SX0+1, yy, SX_MAX, yy], P.axis, 1, .28*axes);
    g.line([SX0-7, yy, SX0, yy], P.white, 1.5, axes);
    ink(g, String(v), SX0-18, yy, 21, axes, P.gloss, 'right', 'number');
  });
  // Crisp matte axes with minimal arrowheads.
  g.line([SX0, SY0, SX_MAX+16, SY0], P.white, 2, axes, true, true);
  g.line([SX0, SY0, SX0, SY1-16], P.white, 2, axes, true, true);

  // Subtle gold reference hairline at index 60 when crossed.
  const past60 = on(b, 'past60', 30);
  if (past60 > .005) g.line([SX0+1, sy(60), SX1, sy(60)], P.gold, 1.6, .7*past60, false, false, true);

  const ticks:readonly [number, string][] = [[1, 'x1'], [20, 'x20'], [40, 'x40'], [60, 'x60'], [80, 'x100'], [100, 'x100']];
  ticks.forEach(([v, cue]) => {
    g.line([sx(v), SY0, sx(v), SY0+7], P.white, 1.5, axes);
    ink(g, v+'×', sx(v), SY0+30, 21, mix(.45, 1, on(b, cue))*axes, P.white, 'center', 'number');
  });
  ink(g, '相对 RL 算力', (SX0+SX1)/2, 816, 23, on(b, 'rel'), P.white);
  ink(g, '综合基准指数', SX0, 140, 24, on(b, 'index'), P.white, 'left');

  // Smoothly advance pen position through exact spoken compute milestones.
  const keys:readonly [string, number][] = [['x1', 1], ['x20', 20], ['x40', 40], ['x60', 60], ['x100', 100]];
  let pen = 0;
  for (let i = 0; i < keys.length; i++) {
    const [cue, v] = keys[i], start = at(b, cue);
    if (i === 0) pen = v*ramp(f, start-20, 20);
    else { const [pc, pv] = keys[i-1]; pen = Math.max(pen, mix(pv, v, ramp(f, at(b, pc), start-at(b, pc)))); }
  }
  const pts:XY[] = RUNS.map(([x, y]) => [sx(x), sy(y)]);
  const visible:XY[] = [];
  for (let i = 0; i < pts.length; i++) {
    if (RUNS[i][0] <= pen) visible.push(pts[i]);
    else {
      if (i && pen > RUNS[i-1][0]) {
        const k = (pen-RUNS[i-1][0])/(RUNS[i][0]-RUNS[i-1][0]);
        visible.push([mix(pts[i-1][0], pts[i][0], k), mix(pts[i-1][1], pts[i][1], k)]);
      }
      break;
    }
  }

  // Crisp 1px dashed coordinate projection hairlines tracking the live pen tip onto both axes.
  const unexp = on(b, 'unexplored'), dash = on(b, 'dashed'), buy = on(b, 'buying');
  if (visible.length >= 2) {
    const tip = visible[visible.length-1];
    const trackA = clamp((pen-1)/6)*mix(.58, .30, unexp);
    if (trackA > .01) {
      g.line([tip[0], tip[1]+8, tip[0], SY0], P.coral, 1, trackA, false, false, true);
      g.line([SX0, tip[1], tip[0]-8, tip[1]], P.coral, 1, trackA, false, false, true);
      g.dot(tip[0], SY0, 3.2, P.coral, trackA);
      g.dot(SX0, tip[1], 3.2, P.coral, trackA);
    }
    g.path(visible, P.coral, 3.6, 1, true, false);
  }
  RUNS.forEach(([x], i) => {
    const a = clamp((pen-x)/3+1);
    if (a <= .005) return;
    g.dot(pts[i][0], pts[i][1], 5.8, P.coral, a, true);
    g.dot(pts[i][0], pts[i][1], 2.2, P.white, a);
  });

  // Labels placed cleanly behind the active tracking hairlines at their entrance cues (zero line intersections).
  ink(g, '小规模', sx(10), 686, 21, on(b, 'x20'), P.gloss, 'center');
  ink(g, '大规模', sx(46), 530, 21, on(b, 'x60'), P.gloss, 'center');
  ink(g, '尚无饱和', sx(96), sy(66.5), 24, on(b, 'sat'), P.gold, 'right');

  // Vertical dashed divider at 100× + dashed gold trajectory extending into Unexplored Compute Regime.
  if (unexp > .005) {
    g.line([SX1, SY1, SX1, SY0], P.axis, 1.4, .65*unexp, false, false, true);
    ink(g, 'Unexplored', (SX1+SX_MAX)/2, 650, 23, unexp, P.gold);
    ink(g, 'Compute Regime', (SX1+SX_MAX)/2, 682, 21, unexp, P.gold);
    ink(g, '未探索算力区', (SX1+SX_MAX)/2, 714, 20, unexp, P.gloss);
  }

  const projPts:XY[] = [];
  for (let i = 0; i <= 20; i++) {
    const v = 100+26*i/20;
    projPts.push([sx(v), sy(65+.13*(v-100))]);
  }
  const tDash = ramp(f, at(b, 'dashed'), 60);
  if (tDash > .01) {
    const shown = trace(projPts, tDash);
    g.path(shown, P.gold, mix(3.2, 4.2, buy), dash, true, true);
    if (shown.length >= 2) {
      const [x1, y1] = shown[shown.length-2], [x2, y2] = shown[shown.length-1];
      g.line([x1, y1, x2, y2], P.gold, mix(3.2, 4.2, buy), dash*ramp(f, at(b, 'dashed')+40, 20), true, true);
    }
  }

  // Two clean minimal levers floating directly on pure black (zero boxes!) feeding upward.
  const srv = on(b, 'serving'), syn = on(b, 'synth'), ext = on(b, 'extra');
  if (srv > .005) {
    g.dot(1020, 610, 5, P.cyan, srv);
    ink(g, '推理效率', 1038, 610, 22, srv, P.white, 'left');
  }
  if (syn > .005) {
    g.dot(1020, 656, 5, P.lightCyan, syn);
    ink(g, '任务合成', 1038, 656, 22, syn, P.white, 'left');
  }
  if (ext > .005) {
    const [p0, c1, c2, p1] = sCtl([1180, 632], [1510, 354]);
    g.bezier(p0, c1, c2, p1, P.gold, {st:2.2, a:.9*ext, t:ext, arrow:true});
  }

  cite(g, 'Fig 2 (right)', axes);
}

// ── 1.12: part1_roadmap_five_layers ─────────────────────────────────────────
// Clean minimalist vertical 5-layer architectural cross-section (MSA2 → Multimodal & Muon →
// Hardware Roofline → Cluster Training → Serving & 1M) gently spotlighting the bottom MSA2
// layer as we zoom into attention — ZERO "Act 2..7" text anywhere!
type Layer = [cue:string, en:string, zh:string, color:string];
const STACK:readonly Layer[] = [
  ['a2', 'MSA2 Sparse Attention', '稀疏注意力与键值压缩', P.cyan],
  ['a3', 'Multimodal & 10-Step Muon', '原生多模态与 FP4 QAT', P.lightCyan],
  ['a4', 'Hardware Roofline & 4 KiB SSD', '硬件 Roofline 与固态页对齐', P.green],
  ['a5', 'Cluster-Scale Training', '大规模稀疏训练底座', P.gold],
  ['a67', 'Serving, Supernodes & 1M', '国产超节点与功耗墙架构', P.orange],
];

const LX0 = 430, LW = 1060, LH_LAYER = 84, LGAP = 24;
const layerY = (i:number) => 672-i*(LH_LAYER+LGAP);

export function roadmap(g:Stage, b:Clock) {
  const f = b.frame;
  const enter = ramp(f, at(b, 'enter')-48, 68);

  // Gentle camera zoom into the bottom MSA2 layer as we transition naturally into attention.
  if (enter > 0) g.camera(1+.13*enter, 0, 0, [960, layerY(0)+LH_LAYER/2]);

  // Clean centered architectural heading floating on pure black, fading smoothly before camera zoom climbs.
  const headFade = 1-clamp(enter*2.2);
  ink(g, 'MiniMax-M4 Full-Stack Architecture', 960, 108, 32, on(b, 'part1')*headFade, P.white);
  ink(g, '底层全栈协同架构', 960, 144, 21, on(b, 'sections')*headFade, P.gloss);

  // Render the 5 vertical architectural cross-section layers (bottom = MSA2, top = Serving & 1M).
  STACK.forEach(([cue, en, zh, color], i) => {
    const a = ramp(f, at(b, cue), 30);
    const y = layerY(i);
    // Spotlight dimming on 'enter': bottom MSA2 layer stays at 1.0, upper 4 layers gracefully dim to 0.24!
    const dim = i === 0 ? 1 : mix(1, .24, enter);
    const slotA = ramp(f, 8+10*i, 24)*(1-a)*dim;
    if (slotA > .005) {
      g.rect([LX0, y, LW, LH_LAYER], P.axis, 1.2, .45*slotA, true, true);
    }

    if (a > .005) {
      const layerA = a*dim;
      // Flat matte cross-section slab + solid left color key bar (zero glass sheen, zero glow).
      matteBar(g, [LX0, y, LW, LH_LAYER], color, layerA, {
        line:color, st:1.6, fillAlpha:i === 0 ? mix(.18, .30, enter) : .16, main:true,
      });
      matteBar(g, [LX0, y, 16, LH_LAYER], color, layerA, {
        line:P.white, st:0, fillAlpha:.92, main:false,
      });
      ink(g, en, LX0+44, y+LH_LAYER/2, 26, layerA, P.white, 'left');
      ink(g, zh, LX0+LW-32, y+LH_LAYER/2, 21, layerA, P.gloss, 'right');

      // Subtle vertical causal connectors linking consecutive layers upward.
      if (i > 0) {
        const yBelow = layerY(i-1);
        g.line([960, yBelow-3, 960, y+LH_LAYER+3], P.axis, 1.4, .6*layerA, true);
      }
    }
  });

  // Thin 1.5px yellow SurroundingRectangle gently spotlighting the bottom MSA2 layer on 'enter'.
  if (enter > .005) {
    surround(g, [LX0-10, layerY(0)-8, LW+20, LH_LAYER+16], P.gold, enter, 1.5);
  }

  // Quiet purple dashed horizon above the stack hinting at RL Scaling ahead (zero "Act" text).
  const p2 = on(b, 'part2')*headFade;
  if (p2 > .005) {
    const yTopLine = layerY(4)-42;
    g.line([LX0+120, yTopLine, LX0+LW-120, yTopLine], P.purple, 1.6, p2, false, false, true);
    ink(g, 'RL 扩展：28 专家与 MOPD', 960, yTopLine-22, 21, p2, P.purple);
  }
}
