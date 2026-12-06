// Act 1.3–1.5 · Cinema v3: volumetric datasheet gap with ratio dials, shaded Pareto frontier puzzle, and 1,589 tps/chip reveal.
import {
  Clock, Stage, P, along, arc, at, check, clamp, col, counted, dial, ink, lin, mix, off, on,
  ramp, tex, trace, type XY,
} from './kit';

// ── 1.3 ─────────────────────────────────────────────────────────────────────
// Volumetric paired bars sharing one scale: GB300 is the full bar, 950DT its exact fraction, plus circular ratio dials.
type Spec = [en:string, zh:string, v950:string, vgb:string, ratio:number, shown:string, c1:string, c2:string,
  show:string, c950:string, cgb:string, cr:string];
const SPECS:Spec[] = [
  ['HBM Capacity', '显存容量', '144 GB', '288 GB', 144/288, '0.50\\times', P.coral, P.orange, 'memory', 'cap', 'cap2', 'r1'],
  ['HBM Bandwidth', '显存带宽', '4 TB/s', '8 TB/s', 4/8, '0.50\\times', P.coral, P.orange, 'memory', 'bw', 'bw2', 'r2'],
  ['FP8 Peak', 'FP8 峰值算力', '1 PF', '5 PF', 1/5, '0.20\\times', P.orange, P.gold, 'peak', 'fp8', 'fp8b', 'r3'],
  ['FP4 Peak', 'FP4 峰值算力', '2 PF', '15 PF', 2/15, '0.13\\times', P.orange, P.coral, 'peak', 'fp4', 'fp4b', 'r4'],
];
const BX = 500, BW = 840;

export function specs(g:Stage, b:Clock) {
  const f = b.frame, table = ramp(f, 0, 36);
  g.camera(mix(1, 1.018, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  // Luminous legend header.
  const hw = on(b, 'huawei'), nv = on(b, 'gb300');
  g.gradRect([BX, 146, 40, 26], P.coral, P.orange, {a:.92*hw, line:P.white, st:1, glow:8*hw});
  ink(g, 'Huawei Ascend 950DT · 华为昇腾', BX+56, 159, 27, hw, P.white, 'left');
  g.gradRect([1040, 146, 40, 26], P.blue, P.lightCyan, {a:.88*nv, line:P.white, st:1, glow:6*nv});
  ink(g, 'NVIDIA GB300 · 英伟达', 1096, 159, 27, nv, P.white, 'left');
  ink(g, '950DT / GB300', 1665, 159, 25, on(b, 'r1'), P.gold);

  g.line([140, 200, 1790, 200], P.cyan, 1.5, table*.75, false, false, true);
  for (let i = 1; i < 4; i++) g.line([140, 200+156*i, 1790, 200+156*i], P.axis, 1, table*.65, false, false, true);

  SPECS.forEach(([en, zh, v950, vgb, ratio, shown, c1, c2, show, c950, cgb, cr], i) => {
    const yc = 278+156*i, rowA = ramp(f, 6+16*i, 30)*mix(.55, 1, on(b, 'table'));
    const lit = on(b, show), g950 = on(b, c950, 42), ggb = on(b, cgb, 42), r = on(b, cr, 44);
    // Subtle active row accent strip.
    g.gradRect([140, yc-42, 6, 84], c1, c2, {a:.85*lit, line:c1, st:0, glow:6*lit});
    ink(g, en, 466, yc-21, 29, rowA*mix(.5, 1, lit), P.white, 'right');
    ink(g, zh, 466, yc+23, 23, rowA*mix(.5, 1, lit), P.gloss, 'right');

    // Empty dashed GB300 scale before speech lands.
    g.rect([BX, yc+6, BW, 42], P.axis, 1.4, rowA*(1-ggb), true, true);
    if (ggb > .005) {
      g.gradRect([BX, yc+6, BW*ggb, 42], P.blue, P.lightCyan, {a:.82*ggb, line:P.lightCyan, st:1.2, glow:5*ggb});
    }
    if (g950 > .005) {
      g.gradRect([BX, yc-48, BW*ratio*g950, 42], c1, c2, {a:.94*g950, line:P.white, st:1.3, glow:12*g950});
    }
    ink(g, v950, BX+BW*ratio+18, yc-27, 25, g950, P.white, 'left', 'number');
    ink(g, vgb, BX+BW+18, yc+27, 25, ggb, P.lightCyan, 'left', 'number');

    // Circular dial + LaTeX ratio badge on the right.
    dial(g, 1554, yc, 34, ratio*r, i >= 2 ? P.coral : P.gold, rowA*mix(.25, 1, r), r);
    tex(g, `${col(i === 3 ? P.coral : P.gold, shown)}`, 1696, yc, 44, {
      a:on(b, cr, 18), write:on(b, cr, 44), glow:i === 3 ? 12 : 8,
    });
  });

  ink(g, 'MiniMax-M4 Technical Report · Fig 1b', 1840, 858, 20, table, P.gloss, 'right', 'source');
}

// ── 1.4 / 1.5 shared Pareto Frontier Plane ──────────────────────────────────
// x: per-user speed 75–150 tps/user, y: per-chip decode throughput 0–2.5k tps/chip.
const X0 = 690, X1 = 1710, Y0 = 730, Y1 = 186;
const px = (x:number) => X0+(x-75)/75*(X1-X0);
const py = (y:number) => Y0-y/2500*(Y0-Y1);
type Curve = [name:string, y100:number, k:number];
const GB300:Curve[] = [['DS-V4-Pro · 1.6T', 1650, .016], ['GLM-5.3 · 0.75T', 1610, .019], ['Kimi K3.1 · 2.8T', 1540, .014]];
const GB200:Curve[] = [['a', 1180, .016], ['b', 1000, .018], ['c', 820, .02]];
const M4:Curve = ['M4', 1589, .0175];

function frontier([, y100, k]:Curve):XY[] {
  const pts:XY[] = [];
  for (let x = 75; x <= 150.001; x += 1.5) {
    const y = y100*Math.exp(-k*(x-100));
    if (y <= 2360) pts.push([px(x), py(y)]);
  }
  return pts;
}
function bandPoly(upper:Curve, lower:Curve):XY[] {
  const top = frontier(upper), bot = frontier(lower).slice().reverse();
  return [...top, ...bot];
}

const X100 = px(100);
const LG:[number, number, number, number] = [1295, 166, 415, 266];
type Reveal = {axes:number; g200:number; g300:number; line:number; legend:number};

function plane(g:Stage, r:Reveal) {
  const {axes} = r;
  // Subtle volumetric background bands for GB200 & GB300 peer regimes.
  if (r.g200 > .01) {
    g.poly(bandPoly(GB200[0], GB200[2]), {fill:P.blue, fill2:P.bg, a:r.g200, fillAlpha:.16});
  }
  if (r.g300 > .01) {
    g.poly(bandPoly(GB300[0], GB300[2]), {fill:P.lightCyan, fill2:P.blue, a:r.g300, fillAlpha:.18});
  }

  // Axes with crisp arrowheads.
  g.line([X0, Y0, X1+12, Y0], P.white, 2.2, axes, false, true);
  g.line([X0, Y0, X0, Y1-12], P.white, 2.2, axes, false, true);
  g.path([[X1+12, Y0], [X1-2, Y0-7], [X1-2, Y0+7], [X1+12, Y0]], P.white, 2, axes);
  g.path([[X0, Y1-12], [X0-7, Y1+2], [X0+7, Y1+2], [X0, Y1-12]], P.white, 2, axes);

  [0, 500, 1000, 1500, 2000, 2500].forEach((v, i) => {
    const y = py(v);
    if (i) g.line([X0+1, y, y > LG[1]-12 && y < LG[1]+LG[3]+12 ? LG[0] : X1, y], P.axis, 1, .34*axes);
    g.line([X0-8, y, X0, y], P.white, 1.5, axes);
    ink(g, i ? (v/1000)+'k' : '0', X0-24, y, 22, axes, P.gloss, 'right', 'number');
  });
  [75, 100, 125, 150].forEach(v => {
    g.line([px(v), Y0, px(v), Y0+8], P.white, 1.5, axes);
    ink(g, String(v), px(v), Y0+34, 22, axes, v === 100 ? P.gold : P.gloss, 'center', 'number');
  });
  ink(g, 'Per-Chip Decode Throughput (tps/chip) · 单卡解码吞吐', X0, 134, 24, axes, P.white, 'left');
  ink(g, 'Per-User Speed (tps/user) · 单用户速度', X1, 792, 24, axes, P.white, 'right');

  GB200.forEach((c, i) => g.path(trace(frontier(c), clamp(r.g200*1.15-.08*i)), P.gloss, 2, r.g200 > 0 ? .82 : 0, true, true));
  GB300.forEach((c, i) => g.path(trace(frontier(c), clamp(r.g300*1.15-.08*i)), P.lightCyan, 2.8, r.g300 > 0 ? 1 : 0, true, false, 8));

  // Luminous golden latency threshold line at 100 tps/user.
  if (r.line > .005) {
    g.gradRect([X100-14, 244, 28, Y0-244], P.gold, P.bg, {a:.12*r.line, line:P.gold, st:0});
    g.line([X100, Y0, X100, 244], P.gold, 2.4, r.line, false, true, true, 10);
    ink(g, '100 tps/user · 延迟门槛', X100+20, Y0-30, 23, r.line, P.gold, 'left');
  }

  // Sleek Cinema v3 legend card.
  const L = r.legend;
  if (L > .005) {
    g.glass(LG, P.blue, .42*L, 6*L);
    g.gradRect([LG[0]+2, LG[1]+2, LG[2]-4, 4], P.lightCyan, P.blue, {a:.85*L, line:P.lightCyan, st:0});
    g.line([1318, 212, 1366, 212], P.lightCyan, 3, L, false, true, false, 8);
    ink(g, 'GB300 Peers · GB300 阵营', 1384, 212, 23, L, P.white, 'left');
    GB300.forEach(([name], i) => ink(g, name, 1384, 256+40*i, 21, L, P.lightCyan, 'left', 'number'));
    g.line([1318, 388, 1366, 388], P.gloss, 2, L, false, false, true);
    ink(g, 'GB200 Peers · GB200 基线', 1384, 388, 23, L, P.white, 'left');
  }
}
const FULL:Reveal = {axes:1, g200:1, g300:1, line:1, legend:1};

// ── 1.4 (Question Shot · holdFrames: 180; countdown arc sits at (960, 843)) ──
export function puzzle(g:Stage, b:Clock) {
  const f = b.frame;
  plane(g, {
    axes:ramp(f, 16, 40),
    g200:ramp(f, at(b, 'striking'), 90),
    g300:ramp(f, at(b, 'emerges'), 90),
    line:on(b, 'hundred'),
    legend:on(b, 'emerges', 40),
  });

  // Left · Volumetric deficit cards carried from 1.3 with embedded mini-bars.
  const chips:readonly [string, string, string, number][] = [
    ['hbm', 'HBM Cap · 显存容量', '0.50×', .50],
    ['bw', 'HBM BW · 显存带宽', '0.50×', .50],
    ['fp4', 'FP4 Peak · FP4 峰值', '0.13×', .133],
  ];
  chips.forEach(([cue, s, v, frac], i) => {
    const a = on(b, cue), y = 194+98*i;
    if (a <= .002) return;
    g.glass([148, y, 452, 82], P.coral, .46*a, 8*a);
    g.gradRect([148, y, 7, 82], P.coral, P.orange, {a:.95*a, line:P.coral, st:0});
    ink(g, s, 174, y+28, 23, a, P.white, 'left');
    ink(g, v, 578, y+28, 33, a, P.gold, 'right', 'number');
    g.rect([174, y+56, 404, 10], P.axis, 1, .7*a);
    g.gradRect([174, y+56, 404*frac*a, 10], P.coral, P.orange, {a:.92*a, line:P.white, st:.6, glow:6*a});
  });

  // MiniMax-M4 2.74T golden monolith card.
  const m = on(b, 'm4'), big = on(b, 'size');
  if (m > .005) {
    g.glass([148, 498, 452, 214], P.gold, .48*m, 12*m);
    g.gradRect([150, 500, 448, 5], P.gold, P.orange, {a:.9*m, line:P.gold, st:0});
    ink(g, 'MiniMax-M4 · Ascend 950DT', 374, 538, 25, m, P.white);
    tex(g, `${col(P.gold, '2.74\\,\\text{T}')}`, 374, 616, 68, {a:on(b, 'size', 18), write:on(b, 'size', 48), glow:14});
    ink(g, '总参数量 · Parameters', 374, 682, 23, big, P.gloss);
  }

  // Sweeping golden question beam into the open Pareto slot at (100, 1589).
  const q = on(b, 'how'), y = py(1589);
  ink(g, '→ ? tps/chip @ 100 tps/user', 374, 756, 27, q, P.gold, 'center', 'question');
  if (q > .005) {
    g.bezier([604, 605], [720, 605], [800, y+60], [X100-40, y+10], P.gold, {
      st:2.5, a:.85*q, t:q, arrow:true, dashed:true, glow:10,
    });
  }
  const match = on(b, 'match');
  if (match > .005) GB300.forEach(c => g.path(frontier(c), P.lightCyan, 5, .55*match, false, false, 12));
  const pulse = .5+.5*Math.sin((f-at(b, 'how'))/14);
  if (q > .005) {
    g.path(arc(X100, y, 42+10*pulse, 0, 2*Math.PI, 44), P.gold, 1.8, q*(1-pulse)*.75, false, false, 8);
    g.path(arc(X100, y, 33, 0, 2*Math.PI, 44), P.gold, 3.2, q, true, false, 12);
    g.dot(X100, y, 31, P.bg, q);
    ink(g, '?', X100, y, 38, q, P.gold, 'center', 'question');
  }
}

// ── 1.5 ─────────────────────────────────────────────────────────────────────
export function reveal(g:Stage, b:Clock) {
  const f = b.frame;
  plane(g, FULL);

  const h200 = on(b, 'beats')*off(b, 'matches', 30);
  const h300 = on(b, 'matches')*off(b, 'peak', 30);
  if (h200 > .005) GB200.forEach(c => g.path(frontier(c), P.coral, 3.2, .85*h200, false, true, 8));
  if (h300 > .005) GB300.forEach(c => g.path(frontier(c), P.lightCyan, 5, .6*h300, false, false, 12));

  // Dramatic glowing M4 on Ascend 950DT Pareto curve with travelling white-gold tip.
  const draw = ramp(f, at(b, 'm4'), Math.max(30, at(b, 'hits')-at(b, 'm4')));
  const m4Pts = frontier(M4), part = trace(m4Pts, draw);
  const curveA = clamp(draw*8);
  if (part.length >= 2) {
    g.path(part, P.coral, 11, .35*curveA, true, false, 16);
    g.path(part, P.gold, 3.8, curveA, true, false, 12);
    if (draw < .99) {
      const tip = along(m4Pts, draw);
      g.dot(tip[0], tip[1], 8, P.gold, curveA, true, 16);
      g.dot(tip[0], tip[1], 3.5, P.white, curveA);
    }
  }

  const pin = on(b, 'hits'), y = py(1589);
  if (pin > .005) {
    const halo = .5+.5*Math.sin((f-at(b, 'hits'))/18);
    g.path(arc(X100, y, 22+8*halo, 0, 2*Math.PI, 36), P.gold, 1.5, .55*pin*(1-halo));
    g.path(arc(X100, y, 16, 0, 2*Math.PI, 32), P.gold, 2.5, pin, true, false, 12);
    g.dot(X100, y, 8.5, P.gold, pin, true, 14);
    g.dot(X100, y, 3.5, P.white, pin);
    ink(g, '1,589 tps/chip', X100+20, 244, 30, pin, P.gold, 'left', 'number');
  }

  // Left · Result hero plaque with emerald-gold gradient accent.
  const n = ramp(f, at(b, 'hits'), 70), plaqueA = on(b, 'speed');
  if (plaqueA > .005) {
    g.glass([148, 190, 452, 220], P.green, .46*plaqueA, 12*plaqueA);
    g.gradRect([150, 192, 448, 5], P.green, P.gold, {a:.92*plaqueA, line:P.green, st:0});
    ink(g, counted(1589, n), 374, 256, 92, plaqueA, P.gold, 'center', 'number');
    ink(g, 'tps/chip @ 100 tps/user', 374, 334, 25, plaqueA, P.white, 'center', 'number');
    ink(g, 'M4 · 2.74T on Ascend 950DT', 374, 378, 23, plaqueA, P.gloss);
  }

  const rows:readonly [string, string, number][] = [
    ['beats', 'Beats All GB200 · 全面超越 GB200', 432],
    ['matches', 'Matches GB300 Peers · 追平旗舰阵营', 512],
  ];
  for (const [cue, s, yy] of rows) {
    const a = on(b, cue);
    if (a <= .002) continue;
    g.glass([148, yy, 452, 64], P.green, .44*a, 8*a);
    check(g, 170, yy+32, 20, P.green, a, 10);
    ink(g, s, 212, yy+32, 23, a, P.white, 'left');
  }
  (['ds', 'glm', 'kimi'] as const).forEach((cue, i) => check(g, 1322, 256+40*i, 17, P.gold, on(b, cue), 8));

  // Datasheet deficit vs Delivered throughput volumetric contrast.
  const pk = on(b, 'peak'), ut = on(b, 'util');
  if (pk > .005) {
    ink(g, 'FP4 Peak · 纸面峰值算力', 148, 604, 22, pk, P.gloss, 'left');
    g.rect([148, 632, 452, 34], P.axis, 1.2, .65*pk, false, true);
    g.gradRect([148, 632, 452*(2/15)*pk, 34], P.coral, P.orange, {a:.94*pk, line:P.white, st:1, glow:10*pk});
    ink(g, '0.13×', 226, 649, 24, pk, P.coral, 'left', 'number');

    ink(g, 'Decode Throughput · 实测解码吞吐', 148, 694, 22, pk, P.gloss, 'left');
    g.gradRect([148, 722, 452*pk, 54], P.cyan, P.green, {a:.9*pk, line:P.white, st:1.4, glow:12*pk});
    ink(g, '≈ 1.00× GB300 Peers', 374, 749, 24, pk, P.white, 'center', 'number');
  }
  tex(g, `${col(P.coral, '0.13\\times')} \\;\\longrightarrow\\; ${col(P.green, '\\approx 1.0\\times')}`,
    374, 816, 30, {a:on(b, 'util', 18), write:on(b, 'util', 46), glow:10});
  ink(g, 'Effective Utilization · 有效硬件利用率', 374, 858, 22, ut, P.gold);
  ink(g, 'SemiAnalysis InferenceX · MiniMax-M4 Fig 1b', 1840, 858, 20, plaqueA, P.gloss, 'right', 'source');
}
