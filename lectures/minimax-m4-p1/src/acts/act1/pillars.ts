// Act 1.7–1.9: three co-design pillars. The active pillar widens; the other two stay as slim, dim columns.
import {Clock, Stage, P, at, cycle, ink, mix, on, off, packet, ramp, type XY} from './kit';

const PX0 = 210, PTOP = 160, PH = 670, GAP = 30;
const COLORS = [P.cyan, P.gold, P.purple];
const NARROW:[string, string, string][] = [
  ['Pillar 1', 'MSA2', '存储协同'], ['Pillar 2', 'Power Wall', '功耗墙'], ['Pillar 3', 'Scale RL', '扩展强化学习'],
];
const WIDE:[string, string][] = [
  ['Pillar 1 · Model–Storage Co-Design', '支柱 1：MSA2 + MFlashKV'],
  ['Pillar 2 · Power-Wall Stack', '支柱 2：硬件感知全栈，逼近功耗墙'],
  ['Pillar 3 · Scale-Out → Scale-In', '支柱 3：先扩后收强化学习'],
];
const BRIEF:[string, string][] = [['HBM Capacity Wall', '容量墙'], ['Compute & Power', '算力与功耗'], ['RL Compute Scaling', '强化学习扩展']];
const widths = (active:number) => [0, 1, 2].map(k => active < 0 ? 480 : k === active ? 1080 : 180);
/** Pillar geometry blended from one active pillar (or none, -1) to another. */
export function pillars(g:Stage, from:number, to:number, t:number, a=1) {
  const w0 = widths(from), w1 = widths(to);
  let x = PX0;
  const out:[number, number][] = [];
  for (let k = 0; k < 3; k++) {
    const w = mix(w0[k], w1[k], t), act = mix(from === k ? 1 : 0, to === k ? 1 : 0, t);
    const even = mix(from < 0 ? 1 : 0, to < 0 ? 1 : 0, t);
    g.glass([x, PTOP, w, PH], COLORS[k], mix(.26, .5, Math.max(act, even))*a);
    const [n1, n2, n3] = NARROW[k], narrow = (1-act)*a;
    ink(g, n1, x+w/2, 205, 26, narrow, COLORS[k]);
    ink(g, n2, x+w/2, 248, 22, narrow*mix(.6, 1, even));
    ink(g, n3, x+w/2, 288, 22, narrow*mix(.6, 1, even), P.gloss);
    ink(g, BRIEF[k][0], x+w/2, 470, 26, even*a);
    ink(g, BRIEF[k][1], x+w/2, 512, 24, even*a, P.gloss);
    ink(g, WIDE[k][0], x+30, 200, 30, act*a, COLORS[k], 'left');
    ink(g, WIDE[k][1], x+30, 249, 24, act*a, P.gloss, 'left');
    out.push([x, w]);
    x += w+GAP;
  }
  return out;
}

// ── 1.7 ─────────────────────────────────────────────────────────────────────
export function pillarOne(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 40);
  pillars(g, -1, 0, on(b, 'first', 40), intro);
  const box = on(b, 'wall'), wallA = on(b, 'wall')*off(b, 'offload', 30), free = on(b, 'freeing', 40);
  // HBM: what stays resident.
  g.rect([260, 290, 560, 240], P.white, 2, box*(1-wallA)*(1-free), true);
  g.rect([260, 290, 560, 240], P.coral, 2.5, box*wallA*(1-free), true);
  g.rect([260, 290, 560, 240], P.green, 2.5, box*free, true);
  ink(g, 'HBM', 282, 322, 28, box, P.white, 'left');
  ink(g, 'Capacity Wall · 容量墙', 798, 320, 22, wallA, P.coral, 'right');
  ink(g, 'Hot Working Set · 热工作集', 798, 320, 22, on(b, 'offload'), P.gloss, 'right');
  const kv = on(b, 'msa2'), sh = ramp(f, at(b, 'shrink')+10, 50);
  const bw = mix(500, 125, sh);
  g.data([282, 354, bw, 64], P.orange, .88*kv*(1-sh));
  g.data([282, 354, bw, 64], P.cyan, .88*kv*sh);
  ink(g, 'Per-Token KV · 每词元 KV', 532, 386, 24, kv*(1-ramp(f, at(b, 'shrink'), 15)));
  ink(g, 'MSA2 Shared-KV · 4× smaller', 425, 386, 24, ramp(f, at(b, 'shrink')+45, 25), P.white, 'left');
  const idx = on(b, 'prefetch');
  for (let i = 0; i < 8; i++) g.data([282+30*i, 438, 22, 22], P.gold, .88*idx);
  ink(g, 'Hot Index · 热索引', 540, 449, 22, idx, P.gold, 'left');
  ink(g, 'Concurrency Freed · 长上下文并发松绑', 282, 500, 22, free, P.green, 'left');
  // MFlashKV engine.
  const eng = on(b, 'mflash');
  g.glass([860, 290, 380, 270], P.lightCyan, .45*eng);
  ink(g, 'MFlashKV', 1050, 326, 32, eng, P.lightCyan);
  const rows:[string, string, string][] = [
    ['prefetch', 'Async Prefetch · 异步预取', P.white], ['kib', '4 KiB Page-Aligned · 页对齐', P.white],
    ['layers', '2 Layers Ahead · 提前两层', P.white], ['latency', 'No Latency Penalty · 零延迟牺牲', P.green],
  ];
  rows.forEach(([cue, s, c], i) => ink(g, s, 1050, 384+44*i, 22, on(b, cue), c));
  // SSD pool of 4 KiB pages.
  const ssd = on(b, 'kib');
  g.rect([260, 640, 980, 160], P.green, 2, ssd, true);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 12; c++) {
    const a = ramp(f, at(b, 'kib')+3*(c+12*r), 24);
    g.data([280+52*c, 660+62*r, 44, 50], P.green, .82*a);
  }
  ink(g, 'SSD Cold KV Pool', 1220, 696, 28, ssd, P.white, 'right');
  ink(g, '固态硬盘冷 KV 池', 1220, 746, 24, ssd, P.gloss, 'right');
  // Two channels: cold KV down, selected 4 KiB blocks up.
  const down = on(b, 'offload'), up = on(b, 'prefetch');
  const dPath:XY[] = [[320, 548], [320, 622]], uPath:XY[] = [[780, 622], [780, 548]];
  g.line([320, 548, 320, 622], P.orange, 2.5, down, true);
  ink(g, 'KV Offload · 卸载', 347, 560, 22, down, P.orange, 'left');
  g.line([780, 622, 780, 548], P.lightCyan, 2.5, up, true);
  ink(g, 'Async Prefetch · 异步预取', 753, 610, 22, up, P.lightCyan, 'right');
  for (let k = 0; k < 2; k++) {
    packet(g, uPath, cycle(f-at(b, 'prefetch'), 54, k/2), P.lightCyan, up, 6);
    packet(g, dPath, cycle(f-at(b, 'offload'), 54, k/2), P.orange, down, 6);
  }
}

// ── 1.8 ─────────────────────────────────────────────────────────────────────
const MODULES:[string, string, string][] = [
  ['magi', 'MagiSparse · 训练底座', P.cyan],
  ['afd', 'AFD · 注意力与前馈解耦', P.lightCyan],
  ['tuning', 'Power-Aware Tuning · 功耗感知调优', P.green],
  ['mega', 'Fast MegaEngine · 持久巨核链', P.gold],
];
export function pillarTwo(g:Stage, b:Clock) {
  const f = b.frame;
  pillars(g, 0, 1, on(b, 'second', 40));
  const wall = on(b, 'compute'), pushed = on(b, 'push', 40);
  g.line([470, 310, 1450, 310], P.coral, 3, wall, false, true);
  ink(g, 'Hardware Power Wall · 硬件功耗墙', 1450, 280, 22, wall*(1-pushed), P.coral, 'right');
  ink(g, 'Pushed to Power Wall · 推顶功耗墙', 1450, 280, 22, pushed, P.gold, 'right');
  // Sparse long-context backbone and the precisions it is tuned for.
  const bb = on(b, 'sparse');
  g.data([470, 728, 610, 62], P.cyan, .86*bb);
  ink(g, 'Sparse Long-Context Backbone · 稀疏骨干', 775, 759, 24, bb);
  (['bf16', 'fp8', 'fp4'] as const).forEach((cue, i) => {
    const a = on(b, cue), x = 470+210*i;
    g.glass([x, 648, 190, 62], P.purple, .5*a);
    ink(g, cue.toUpperCase(), x+95, 679, 28, a, P.white, 'center', 'number');
  });
  MODULES.forEach(([cue, s, c], i) => {
    const a = on(b, cue, 30), y = 568-80*i, dx = mix(-60, 0, a);
    g.glass([470+dx, y, 610, 62], c, .5*a);
    ink(g, s, 775+dx, y+31, 24, a);
  });
  // Utilization meter: modules lift it, bubbles close, the top meets the wall.
  const util = .28+.1*bb+.03*(on(b, 'bf16')+on(b, 'fp8')+on(b, 'fp4'))
    +.09*(on(b, 'magi')+on(b, 'afd')+on(b, 'tuning')+on(b, 'mega'))+.05*on(b, 'stalls')+.03*on(b, 'bubbles', 40);
  const meter = ramp(f, 30, 40), h = 426*mix(util, 1, pushed);
  g.rect([1130, 310, 80, 430], P.white, 1.5, meter, true);
  g.data([1134, 738-h, 72, h], P.gold, .86*meter);
  [[.22, 'stalls'], [.46, 'stalls'], [.7, 'bubbles']].forEach(([fr, cue]) => {
    const y = 738-h*(fr as number);
    g.data([1146, y-9, 48, 18], P.bg, meter*(1-on(b, cue as string, 30)));
  });
  ink(g, 'Utilization · 利用率', 1112, 772, 22, meter, P.gloss, 'left');
  // Heterogeneous and domestic silicon.
  const pool = on(b, 'hetero');
  ink(g, 'Silicon Pool · 算力池', 1355, 400, 24, pool, P.white);
  (['NVIDIA GB300', 'Ascend 950DT', 'Zhenwu M890'] as const).forEach((s, i) => {
    const a = i ? on(b, 'domestic') : pool;
    g.glass([1260, 440+90*i, 190, 64], i ? P.coral : P.lightCyan, .5*a);
    ink(g, s, 1355, 472+90*i, 22, a, P.white, 'center', 'number');
  });
}

// ── 1.9 ─────────────────────────────────────────────────────────────────────
const DOMAINS:[string, string][] = [
  ['Coding', P.cyan], ['Science', P.green], ['Design', P.pink], ['Comp. Use', P.blue],
  ['Agent', P.orange], ['···', P.purple], ['···', P.magenta],
];
const DCUE = ['coding', 'science', 'design', 'cu', 'agentd', '', ''];
const CXP = 1170;
export function pillarThree(g:Stage, b:Clock) {
  const f = b.frame;
  pillars(g, 1, 2, on(b, 'third', 40));
  const base = on(b, 'scales'), out = on(b, 'out'), inn = on(b, 'scalein');
  g.glass([1070, 270, 200, 60], P.gloss, .5*base);
  ink(g, 'SFT Cold-Start', CXP, 300, 24, base);
  ink(g, 'Scale-Out · 先扩', 680, 300, 30, out, P.cyan, 'left');
  ink(g, '28 RL Specialists · 28 个专精专家', 1662, 788, 24, on(b, 'n28'), P.white, 'right');
  const clusters = on(b, 'clusters');
  DOMAINS.forEach(([name, c], i) => {
    const x = 678+142*i, cx = x+66, named = DCUE[i] ? on(b, DCUE[i]) : 0;
    g.line([CXP, 348, cx, 390], c, 1.6, clusters*.9);
    g.glass([x, 408, 132, 56], c, mix(.32, .6, named)*clusters);
    ink(g, name, cx, 436, 20, clusters*mix(.7, 1, named));
    for (let j = 0; j < 4; j++) {
      const k = 4*i+j, grow = ramp(f, at(b, 'train')+4*k, 30);
      const bx = x+7+32*j;
      g.data([bx, 556-78*grow, 22, 78*grow], c, .88*grow);
      g.line([bx+11, 574, CXP, 612], c, 1.2, .8*inn);
      const u = (f-at(b, 'all28')-2*k)/70;
      packet(g, [[bx+11, 574], [CXP, 612]], u, c, inn, 5);
    }
  });
  const mopd = on(b, 'mopd'), one = on(b, 'one');
  ink(g, 'Scale-In · 后收', 680, 660, 30, inn, P.gold, 'left');
  ink(g, '7+ Domains · 7 个以上领域', 1662, 660, 24, on(b, 'seven'), P.white, 'right');
  g.glass([1010, 630, 320, 60], P.gold, mix(.3, .6, mopd)*inn);
  ink(g, 'MOPD · 多师蒸馏合一', CXP, 660, 24, inn*mix(.6, 1, mopd));
  g.line([CXP, 708, CXP, 742], P.gold, 2.5, one, true);
  g.data([1077, 760, 186, 56], P.green, .86*one);
  ink(g, 'MiniMax-M4', CXP, 788, 26, one);
  ink(g, 'One Unified Model · 唯一通用模型', 1056, 788, 24, on(b, 'model'), P.green, 'right');
}
