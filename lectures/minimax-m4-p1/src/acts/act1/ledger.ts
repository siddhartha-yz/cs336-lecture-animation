// Act 1.10–1.12: the training compute ledger, non-saturating RL scaling, and the Part 1 roadmap.
import {Clock, Stage, P, at, check, clamp, ink, mix, on, ramp, trace, type XY} from './kit';

// ── 1.10 ────────────────────────────────────────────────────────────────────
// One scale for all three phases: pre-training = 1000 px, so 20% = 200 px and 21% = 210 px.
const LX = 250, LY = 520, LH = 80, UNIT = 10, SEP = 6;
const PRE = 100*UNIT, MID = 20*UNIT, POST = 21*UNIT;
const MIDX = LX+PRE+SEP, POSTX = MIDX+MID+SEP, LEND = POSTX+POST;
function loss(u:number) { return .25+.75*Math.pow(1+12*u, -.55); }
export function ledger(g:Stage, b:Clock) {
  const f = b.frame, frame = ramp(f, 10, 40);
  const pre = ramp(f, at(b, 'pre'), 200), mid = ramp(f, at(b, 'p20')-40, 70), post = ramp(f, at(b, 'p21')-40, 70);
  // Ledger slots, then fills.
  g.rect([LX, LY, PRE, LH], P.axis, 1.5, frame*(1-pre), true, true);
  g.rect([MIDX, LY, MID, LH], P.axis, 1.5, on(b, 'mid')*(1-mid), true, true);
  g.rect([POSTX, LY, POST, LH], P.axis, 1.5, on(b, 'post')*(1-post), true, true);
  g.data([LX, LY, PRE*pre, LH], P.cyan, .86*clamp(pre*4));
  g.data([MIDX, LY, MID*mid, LH], P.green, .86*clamp(mid*4));
  g.data([POSTX, LY, POST*post, LH], P.gold, .86*clamp(post*4));
  ink(g, 'Pre-Training · 预训练 · 100%', LX+PRE/2, LY+LH/2, 30, clamp((pre-.75)/.25));
  ink(g, '24K Sparse Attention from Scratch · 24K 稀疏注意力从零起步', LX+PRE/2, 640, 24, on(b, 'k24'), P.cyan);
  ink(g, 'Mid-Training · 中训', MIDX+MID/2, 640, 26, on(b, 'mid'), P.white);
  ink(g, '20%', MIDX+MID/2, 690, 44, on(b, 'p20'), P.gold, 'center', 'number');
  ink(g, 'Post-Training RL + MOPD · 后训练', POSTX+POST/2, 470, 26, on(b, 'post'), P.white);
  ink(g, '21%', POSTX+POST/2, 420, 44, on(b, 'p21'), P.gold, 'center', 'number');
  // Mid-training stages.
  ([['k192', '192K'], ['m1', '1M'], ['sft', 'SFT']] as const).forEach(([cue, s], i) => {
    const a = on(b, cue), x = MIDX+MID/2-200+160*i;
    g.glass([x, 740, 120, 56], P.green, .5*a);
    ink(g, s, x+60, 768, 26, a, P.white, 'center', 'number');
  });
  ink(g, '3 Stages · 3 个阶段', MIDX+MID/2-260, 768, 24, on(b, 'stages'), P.green, 'right');
  // Loss over the same compute axis: the pen follows the filled ledger.
  const u = (PRE*pre+(MID+SEP)*mid+(POST+SEP)*post)/(LEND-LX);
  const pts:XY[] = [];
  for (let i = 0; i <= 80; i++) {
    const t = i/80;
    pts.push([LX+(LEND-LX)*t, 380-(loss(t)-.25)/.75*170]);
  }
  g.line([LX, 380, LEND, 380], P.axis, 1, .6*frame);
  ink(g, 'Training Loss · 训练损失', LX, 172, 24, on(b, 'ledger'), P.lightCyan, 'left');
  g.path(trace(pts, u), P.lightCyan, 3, on(b, 'ledger'), true);
  const z = on(b, 'zero');
  g.glass([1340, 170, 350, 70], P.green, .5*z);
  check(g, 1362, 205, 20, P.green, z);
  ink(g, '0 Loss Spikes · 0 次尖峰', 1402, 205, 22, z, P.white, 'left');
}

// ── 1.11 ────────────────────────────────────────────────────────────────────
const SX0 = 300, SX1 = 1500, SY0 = 760, SY1 = 220;
const sx = (v:number) => SX0+v/100*(SX1-SX0);
const sy = (v:number) => SY0-(v-50)/20*(SY0-SY1);
const RUNS:[number, number][] = [[1, 53], [10, 55.2], [20, 56.9], [30, 58.3], [40, 59.5], [50, 60.6],
  [60, 61.6], [70, 62.5], [80, 63.4], [90, 64.2], [100, 65]];
export function scaling(g:Stage, b:Clock) {
  const f = b.frame, axes = ramp(f, 10, 40);
  g.line([SX0, SY0, SX1+210, SY0], P.white, 2, axes, false, true);
  g.line([SX0, SY0, SX0, SY1], P.white, 2, axes, false, true);
  [50, 55, 60, 65, 70].forEach(v => {
    ink(g, String(v), SX0-20, sy(v), 22, axes, P.gloss, 'right', 'number');
  });
  g.line([SX0+1, sy(60), SX1, sy(60)], P.gold, 2, on(b, 'past60'), false, true);
  const ticks:[number, string][] = [[1, 'x1'], [20, 'x20'], [40, 'x40'], [60, 'x60'], [80, 'x100'], [100, 'x100']];
  ticks.forEach(([v, cue]) => {
    g.line([sx(v), SY0, sx(v), SY0+8], P.white, 1.5, axes);
    ink(g, v+'×', sx(v), SY0+34, 22, mix(.45, 1, on(b, cue))*axes, P.white, 'center', 'number');
  });
  ink(g, 'Relative RL Compute · 相对 RL 算力', (SX0+SX1)/2, 836, 24, on(b, 'rel'), P.white);
  ink(g, 'Composite Benchmark Index · 综合基准指数', SX0, 176, 24, on(b, 'index'), P.white, 'left');
  // Pen position follows the spoken multiples.
  const keys:[string, number][] = [['x1', 1], ['x20', 20], ['x40', 40], ['x60', 60], ['x100', 100]];
  let pen = 0;
  for (let i = 0; i < keys.length; i++) {
    const [cue, v] = keys[i], start = at(b, cue);
    if (i === 0) pen = v*ramp(f, start-20, 20);
    else { const [pc, pv] = keys[i-1]; pen = Math.max(pen, mix(pv, v, ramp(f, at(b, pc), start-at(b, pc)))); }
  }
  const pts:XY[] = RUNS.map(([x, y]) => [sx(x), sy(y)]);
  const total = RUNS[RUNS.length-1][0]-RUNS[0][0];
  const reach = clamp((pen-RUNS[0][0])/total);
  // Arc-length is close enough to x for this monotone trace; draw by x to stay exact at the dots.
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
  g.path(visible, P.coral, 3.5, reach > 0 ? 1 : 0, true);
  RUNS.forEach(([x], i) => {
    const a = clamp((pen-x)/3+1);
    g.dot(pts[i][0], pts[i][1], 7, P.coral, a, true);
    g.dot(pts[i][0], pts[i][1], 2.6, P.white, a);
  });
  ink(g, 'Small Scale · 小规模', 420, 700, 22, on(b, 'x20'), P.gloss, 'left');
  ink(g, 'Large Scale · 大规模', 1240, 545, 22, on(b, 'x60'), P.gloss, 'center');
  ink(g, 'No Saturation · 无饱和', 1480, 300, 24, on(b, 'sat'), P.gold, 'right');
  // Unexplored regime and the projection into it.
  const band = on(b, 'unexplored'), dash = on(b, 'dashed'), buy = on(b, 'buying');
  g.glass([1520, 220, 190, 540], P.gold, .42*band);
  ink(g, 'Unexplored', 1615, 680, 24, band, P.gold);
  ink(g, '未探索算力区', 1615, 722, 22, band, P.white);
  const proj:XY[] = [];
  for (let i = 0; i <= 20; i++) { const v = 100+15.8*i/20; proj.push([sx(v), sy(65+.115*(v-100))]); }
  const shown = trace(proj, ramp(f, at(b, 'dashed'), 60));
  g.path(shown, P.gold, mix(3, 4.5, buy), dash, true, true);
  if (shown.length >= 2) {
    const [x1, y1] = shown[shown.length-2], [x2, y2] = shown[shown.length-1];
    g.line([x1, y1, x2, y2], P.gold, mix(3, 4.5, buy), dash*ramp(f, at(b, 'dashed')+40, 20), true);
  }
  ([['serving', 'Serving Efficiency · 推理效率', 606], ['synth', 'Task Synthesis · 任务合成', 688]] as const)
    .forEach(([cue, s, y]) => {
      const a = on(b, cue);
      g.glass([1040, y, 420, 62], P.lightCyan, .45*a);
      ink(g, s, 1250, y+31, 24, a);
    });
  g.line([1478, 646, 1590, 470], P.gold, 2.5, on(b, 'extra'), true);
}

// ── 1.12 ────────────────────────────────────────────────────────────────────
const STEPS:[string, string, string, string][] = [
  ['a2', 'Act 2 · MSA2', '稀疏注意力四大机制', P.cyan],
  ['a3', 'Act 3 · Vision · Muon · FP4 QAT', '原生多模态 · 10 步 Muon · 视觉路由', P.lightCyan],
  ['a4', 'Act 4 · Roofline · 4 KiB SSD', '硬件 Roofline 与页对齐', P.green],
  ['a5', 'Act 5 · Training Infrastructure', '大规模训练底座', P.gold],
  ['a67', 'Act 6 · Supernode · MFlashKV', '国产超节点 · AFD 解耦', P.orange],
  ['a67', 'Act 7 · Power Wall · MegaEngine', '功耗墙 · 24K→1M 演进', P.coral],
];
const SW = 440, SH = 96;
const stepX = (i:number) => 180+220*i, stepY = (i:number) => 764-106*i;
export function roadmap(g:Stage, b:Clock) {
  const f = b.frame;
  const push = ramp(f, at(b, 'enter')-55, 74);
  if (push > 0) g.camera(1+.25*push, 0, 0, [stepX(0)+SW/2, stepY(0)+SH/2]);
  ink(g, '78 Pages · 78 页技术报告', 200, 300, 24, on(b, 'report'), P.gloss, 'left');
  ink(g, 'Part 1 · 上集', 200, 180, 46, on(b, 'part1'), P.white, 'left');
  ink(g, 'Sections 1–5 · 第 1 至第 5 章', 200, 244, 26, on(b, 'sections'), P.white, 'left');
  STEPS.forEach(([cue, en, zh, c], i) => {
    const a = ramp(f, at(b, cue)+(i === 5 ? 40 : 0), 27), x = stepX(i), y = stepY(i);
    g.rect([x, y, SW, SH], P.axis, 1.5, ramp(f, 4+10*i, 30)*(1-a), true, true);
    g.glass([x, y, SW, SH], c, .5*a);
    ink(g, en, x+22, y+30, 22, a, P.white, 'left');
    ink(g, zh, x+22, y+68, 20, a, P.gloss, 'left');
  });
  const gate = on(b, 'part2'), gx = stepX(5), gy = stepY(6);
  g.rect([gx, gy, SW, SH], P.purple, 2, gate, true, true);
  ink(g, 'Part 2 · 下集', gx+22, gy+30, 22, gate, P.purple, 'left');
  ink(g, 'MSynth · 28 Experts · MOPD · Forge', gx+22, gy+68, 20, gate, P.white, 'left');
}
