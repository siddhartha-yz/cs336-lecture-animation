// Act 1.3–1.5: the datasheet gap, the Pareto puzzle at 100 tps/user, and the 1,589 tps/chip answer.
import {Clock, Stage, P, at, check, clamp, counted, ink, mix, on, off, ramp, trace, arc, type XY} from './kit';

// ── 1.3 ─────────────────────────────────────────────────────────────────────
// Each group shares one origin and one scale: GB300 is the full bar, 950DT its exact fraction.
type Spec = [en:string, zh:string, v950:string, vgb:string, ratio:number, shown:string, color:string,
  show:string, c950:string, cgb:string, cr:string];
const SPECS:Spec[] = [
  ['HBM Capacity', '显存容量', '144 GB', '288 GB', 144/288, '0.50×', P.coral, 'memory', 'cap', 'cap2', 'r1'],
  ['HBM Bandwidth', '显存带宽', '4 TB/s', '8 TB/s', 4/8, '0.50×', P.coral, 'memory', 'bw', 'bw2', 'r2'],
  ['FP8 Peak', 'FP8 峰值算力', '1 PF', '5 PF', 1/5, '0.20×', P.orange, 'peak', 'fp8', 'fp8b', 'r3'],
  ['FP4 Peak', 'FP4 峰值算力', '2 PF', '15 PF', 2/15, '0.13×', P.orange, 'peak', 'fp4', 'fp4b', 'r4'],
];
const BX = 560, BW = 900;
export function specs(g:Stage, b:Clock) {
  const f = b.frame, table = ramp(f, 0, 36);
  // Legend: the two accelerators being compared.
  const hw = on(b, 'huawei'), nv = on(b, 'gb300');
  g.data([BX, 176, 36, 28], P.coral, .88*hw);
  ink(g, 'Huawei Ascend 950DT · 华为昇腾', BX+54, 190, 28, hw, P.white, 'left');
  g.data([1090, 176, 36, 28], P.gloss, .88*nv);
  ink(g, 'NVIDIA GB300 · 英伟达', 1144, 190, 28, nv, P.white, 'left');
  ink(g, '950DT / GB300', 1700, 190, 26, on(b, 'r1'), P.gold);
  for (let i = 1; i < 4; i++) g.line([200, 225+150*i, 1780, 225+150*i], P.axis, 1, table*.8, false, true);
  g.line([200, 228, 1780, 228], P.axis, 1, table*.8, false, true);
  SPECS.forEach(([en, zh, v950, vgb, ratio, shown, color, show, c950, cgb, cr], i) => {
    const yc = 300+150*i, frame = ramp(f, 6+16*i, 30)*mix(.55, 1, on(b, 'table'));
    const lit = on(b, show), g950 = on(b, c950, 40), ggb = on(b, cgb, 40), r = on(b, cr);
    ink(g, en, 520, yc-21, 30, frame*mix(.5, 1, lit), P.white, 'right');
    ink(g, zh, 520, yc+25, 24, frame*mix(.5, 1, lit), P.gloss, 'right');
    // Empty scale: the dashed GB300 slot is visible before either value is spoken.
    g.rect([BX, yc+6, BW, 40], P.axis, 1.5, frame*(1-ggb), true, true);
    g.data([BX, yc+6, BW*ggb, 40], P.gloss, .86*ggb);
    g.data([BX, yc-46, BW*ratio*g950, 40], color, .88*g950);
    ink(g, v950, BX+BW*ratio+18, yc-26, 26, g950, P.white, 'left', 'number');
    ink(g, vgb, BX+BW+18, yc+26, 26, ggb, P.white, 'left', 'number');
    ink(g, shown, 1700, yc, 56, r, P.gold, 'center', 'number');
  });
  ink(g, 'MiniMax-M4 · Fig 1b', 1840, 852, 20, table, P.gloss, 'right', 'source');
}

// ── 1.4 / 1.5 shared Pareto plane ──────────────────────────────────────────
// x: per-user speed 75–150 tps/user, y: per-chip decode throughput 0–2.5k tps/chip.
const X0 = 700, X1 = 1700, Y0 = 730, Y1 = 190;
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
    if (y <= 2350) pts.push([px(x), py(y)]);
  }
  return pts;
}
const X100 = px(100);
const LG:[number, number, number, number] = [1290, 168, 410, 270];
type Reveal = {axes:number; g200:number; g300:number; line:number; legend:number};
function plane(g:Stage, r:Reveal) {
  const {axes} = r;
  g.line([X0, Y0, X1, Y0], P.white, 2, axes, false, true);
  g.line([X0, Y0, X0, Y1], P.white, 2, axes, false, true);
  [0, 500, 1000, 1500, 2000, 2500].forEach((v, i) => {
    const y = py(v);
    if (i) g.line([X0+1, y, y > LG[1]-12 && y < LG[1]+LG[3]+12 ? LG[0] : X1, y], P.axis, 1, .32*axes);
    g.line([X0-8, y, X0, y], P.white, 1.5, axes);
    ink(g, i ? (v/1000)+'k' : '0', X0-28, y, 22, axes, P.gloss, 'right', 'number');
  });
  [75, 100, 125, 150].forEach(v => {
    g.line([px(v), Y0, px(v), Y0+8], P.white, 1.5, axes);
    ink(g, String(v), px(v), Y0+34, 22, axes, v === 100 ? P.gold : P.gloss, 'center', 'number');
  });
  ink(g, 'Per-Chip Decode Throughput (tps/chip) · 单卡解码吞吐', X0, 134, 24, axes, P.white, 'left');
  ink(g, 'Per-User Speed (tps/user) · 单用户速度', X1, 806, 24, axes, P.white, 'right');
  GB200.forEach((c, i) => g.path(trace(frontier(c), clamp(r.g200*1.15-.08*i)), P.gloss, 2, r.g200 > 0 ? .85 : 0, true, true));
  GB300.forEach((c, i) => g.path(trace(frontier(c), clamp(r.g300*1.15-.08*i)), P.lightCyan, 2.5, r.g300 > 0 ? 1 : 0, true));
  // The latency target.
  g.line([X100, Y0, X100, 250], P.gold, 2, r.line, false, true);
  ink(g, '100 tps/user · 延迟门槛', X100+20, Y0-32, 24, r.line, P.gold, 'left');
  // Legend.
  const L = r.legend;
  g.glass(LG, P.gloss, .38*L);
  g.line([1312, 214, 1360, 214], P.lightCyan, 2.5, L);
  ink(g, 'GB300 Peers · GB300 阵营', 1378, 214, 24, L, P.white, 'left');
  GB300.forEach(([name], i) => ink(g, name, 1378, 258+40*i, 22, L, P.lightCyan, 'left', 'number'));
  g.line([1312, 390, 1360, 390], P.gloss, 2, L, false, true);
  ink(g, 'GB200 Peers · GB200 基线', 1378, 390, 24, L, P.white, 'left');
}
const FULL:Reveal = {axes:1, g200:1, g300:1, line:1, legend:1};

// ── 1.4 ─────────────────────────────────────────────────────────────────────
export function puzzle(g:Stage, b:Clock) {
  const f = b.frame;
  plane(g, {
    axes:ramp(f, 16, 40),
    g200:ramp(f, at(b, 'striking'), 90),
    g300:ramp(f, at(b, 'emerges'), 90),
    line:on(b, 'hundred'),
    legend:on(b, 'emerges', 40),
  });
  // Handicaps carried over from 1.3.
  const chips:[string, string, string][] = [
    ['hbm', 'HBM Cap · 显存容量', '0.50×'],
    ['bw', 'HBM BW · 显存带宽', '0.50×'],
    ['fp4', 'FP4 Peak · FP4 峰值', '0.13×'],
  ];
  chips.forEach(([cue, s, v], i) => {
    const a = on(b, cue), y = 210+96*i;
    g.glass([170, y, 430, 78], P.coral, .5*a);
    ink(g, s, 192, y+39, 24, a, P.white, 'left');
    ink(g, v, 580, y+39, 34, a, P.gold, 'right', 'number');
  });
  const m = on(b, 'm4'), big = on(b, 'size');
  g.glass([170, 516, 430, 200], P.gold, .5*m);
  ink(g, 'MiniMax-M4', 385, 556, 26, m);
  ink(g, '2.74T', 385, 620, 80, big, P.gold, 'center', 'number');
  ink(g, '参数 · Parameters', 385, 684, 24, big, P.gloss);
  // The open slot at 100 tps/user.
  const q = on(b, 'how'), y = py(1589);
  ink(g, '→ ?  tps/chip @ 100 tps/user', 385, 772, 28, q, P.gold, 'center', 'question');
  const match = on(b, 'match');
  GB300.forEach(c => g.path(frontier(c), P.lightCyan, 4.5, .5*match));
  const pulse = .5+.5*Math.sin((f-at(b, 'how'))/14);
  g.path(arc(X100, y, 32, 0, 2*Math.PI, 44), P.gold, 3, q, true);
  g.path(arc(X100, y, 40+8*pulse, 0, 2*Math.PI, 44), P.gold, 1.5, q*(1-pulse)*.7);
  g.dot(X100, y, 31, P.bg, q);
  ink(g, '?', X100, y, 36, q, P.gold, 'center', 'question');
}

// ── 1.5 ─────────────────────────────────────────────────────────────────────
export function reveal(g:Stage, b:Clock) {
  const f = b.frame;
  plane(g, FULL);
  // Highlights ride on top of the unchanged plane.
  const h200 = on(b, 'beats')*off(b, 'matches', 30), h300 = on(b, 'matches')*off(b, 'peak', 30);
  GB200.forEach(c => g.path(frontier(c), P.coral, 3, .8*h200, false, true));
  GB300.forEach(c => g.path(frontier(c), P.lightCyan, 4.5, .55*h300));
  // M4 on Ascend 950DT: a coral halo with a gold core, pinned at (100, 1,589).
  const draw = ramp(f, at(b, 'm4'), at(b, 'hits')-at(b, 'm4'));
  const m4 = frontier(M4), part = trace(m4, draw);
  g.path(part, P.coral, 10, .32*clamp(draw*8), true);
  g.path(part, P.gold, 3, clamp(draw*8), true);
  const pin = on(b, 'hits'), y = py(1589);
  g.path(arc(X100, y, 15, 0, 2*Math.PI, 32), P.gold, 2, pin);
  g.dot(X100, y, 8, P.gold, pin, true);
  ink(g, '1,589 tps/chip', X100+20, 244, 30, pin, P.gold, 'left', 'number');
  // Result plaque.
  const n = ramp(f, at(b, 'hits'), 70), plaqueA = on(b, 'speed');
  g.glass([170, 200, 430, 220], P.green, .5*plaqueA);
  ink(g, counted(1589, n), 385, 262, 92, plaqueA, P.gold, 'center', 'number');
  ink(g, 'tps/chip @ 100 tps/user', 385, 340, 26, plaqueA, P.white, 'center', 'number');
  ink(g, 'M4 · 2.74T on Ascend 950DT', 385, 384, 24, plaqueA, P.gloss);
  const rows:[string, string, number][] = [['beats', 'Beats All GB200 · 超越 GB200', 448], ['matches', 'Matches GB300 Peers · 追平', 530]];
  for (const [cue, s, yy] of rows) {
    const a = on(b, cue);
    g.glass([170, yy, 430, 64], P.green, .45*a);
    check(g, 194, yy+32, 22, P.green, a);
    ink(g, s, 236, yy+32, 24, a, P.white, 'left');
  }
  // Legend ticks as each GB300 peer is named.
  (['ds', 'glm', 'kimi'] as const).forEach((cue, i) => check(g, 1320, 262+40*i, 18, P.gold, on(b, cue)));
  // Datasheet versus delivered throughput.
  const pk = on(b, 'peak'), ut = on(b, 'util');
  ink(g, 'FP4 Peak · 峰值算力', 170, 624, 22, pk, P.gloss, 'left');
  g.data([170, 656, 430*2/15*pk, 34], P.coral, .88*pk);
  ink(g, '0.13×', 248, 673, 24, pk, P.coral, 'left', 'number');
  ink(g, 'Decode Throughput · 实测吞吐', 170, 722, 22, pk, P.gloss, 'left');
  g.data([170, 754, 430*pk, 58], P.green, .88*pk);
  ink(g, '≈ GB300 Peers', 385, 783, 22, pk, P.white);
  ink(g, 'Effective Utilization · 有效硬件利用率', 385, 846, 26, ut, P.gold);
  ink(g, 'SemiAnalysis InferenceX · MiniMax-M4 Fig 1b', 1840, 852, 20, plaqueA, P.gloss, 'right', 'source');
}
