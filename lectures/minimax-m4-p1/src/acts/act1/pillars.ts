// Act 1.7–1.9 · Cinema v3: three co-design pillars with sweeping ribbons, volumetric TDP gauge, and 28-specialist MOPD funnel.
import {
  Clock, Stage, P, at, clamp, col, cycle, ink, intervals, lin, mix, off, on, packet, ramp,
  sCtl, sPath, tex, type XY,
} from './kit';

const PX0 = 190, PTOP = 152, PH = 690, GAP = 28;
const COLORS:readonly [string, string][] = [
  [P.cyan, P.lightCyan],
  [P.gold, P.orange],
  [P.purple, P.pink],
];
const NARROW:readonly [string, string, string][] = [
  ['Pillar 1', 'MSA2', '存储协同'],
  ['Pillar 2', 'Power Wall', '功耗墙'],
  ['Pillar 3', 'Scale RL', '扩展 RL'],
];
const WIDE:readonly [string, string][] = [
  ['Pillar 1 · Model–Storage Co-Design', '支柱 1：MSA2 稀疏架构 + MFlashKV 存储引擎'],
  ['Pillar 2 · Power-Wall Full Stack', '支柱 2：硬件感知全栈，直抵功耗墙上限'],
  ['Pillar 3 · Scale-Out → Scale-In RL', '支柱 3：28 专精专家先扩后收，MOPD 合一'],
];
const BRIEF:readonly [string, string][] = [
  ['HBM Capacity Wall', '显存容量墙'],
  ['Compute & Power', '算力与功耗墙'],
  ['RL Compute Scaling', '强化学习算力扩展'],
];
const widths = (active:number) => [0, 1, 2].map(k => active < 0 ? 494 : k === active ? 1124 : 180);

/** Pillar accordion stage blended smoothly from one active pillar (or none, -1) to another. */
export function pillars(g:Stage, from:number, to:number, t:number, a=1) {
  const w0 = widths(from), w1 = widths(to);
  let x = PX0;
  const out:[number, number][] = [];
  for (let k = 0; k < 3; k++) {
    const w = mix(w0[k], w1[k], t), act = mix(from === k ? 1 : 0, to === k ? 1 : 0, t);
    const even = mix(from < 0 ? 1 : 0, to < 0 ? 1 : 0, t);
    const [c1, c2] = COLORS[k];
    g.glass([x, PTOP, w, PH], c1, mix(.24, .46, Math.max(act, even))*a, 10*act*a);
    g.gradRect([x+2, PTOP+2, w-4, 5], c1, c2, {a:mix(.4, .95, Math.max(act, even))*a, line:c1, st:0, glow:8*act*a});
    const [n1, n2, n3] = NARROW[k], narrow = (1-act)*a;
    ink(g, n1, x+w/2, 200, 25, narrow, c1);
    ink(g, n2, x+w/2, 242, 21, narrow*mix(.55, 1, even), P.white);
    ink(g, n3, x+w/2, 280, 21, narrow*mix(.55, 1, even), P.gloss);
    ink(g, BRIEF[k][0], x+w/2, 476, 26, even*a, P.white);
    ink(g, BRIEF[k][1], x+w/2, 518, 23, even*a, P.gloss);
    ink(g, WIDE[k][0], x+28, 196, 29, act*a, c1, 'left');
    ink(g, WIDE[k][1], x+28, 240, 22, act*a, P.gloss, 'left');
    out.push([x, w]);
    x += w+GAP;
  }
  return out;
}

// ── 1.7 ─────────────────────────────────────────────────────────────────────
export function pillarOne(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 40);
  g.camera(mix(1, 1.016, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);
  pillars(g, -1, 0, on(b, 'first', 40), intro);

  const box = on(b, 'wall'), wallA = on(b, 'wall')*off(b, 'offload', 30), free = on(b, 'freeing', 40);

  // Volumetric HBM chamber (left-top inside Pillar 1).
  g.glass([232, 282, 588, 248], P.cyan, .26*box*(1-wallA)*(1-free), 8*box*(1-wallA)*(1-free));
  g.glass([232, 282, 588, 248], P.coral, .28*box*wallA*(1-free), 8*box*wallA*(1-free));
  g.glass([232, 282, 588, 248], P.green, .28*box*free, 8*box*free);
  g.rect([232, 282, 588, 248], P.lightCyan, 2, box*(1-wallA)*(1-free), true);
  g.rect([232, 282, 588, 248], P.coral, 2.5, box*wallA*(1-free), true, false, 10);
  g.rect([232, 282, 588, 248], P.green, 2.5, box*free, true, false, 12);
  ink(g, 'HBM', 256, 314, 28, box, P.white, 'left');
  ink(g, 'Capacity Wall · 容量墙', 796, 314, 22, wallA, P.coral, 'right');
  ink(g, 'Hot Working Set · 热工作集', 796, 314, 22, on(b, 'offload'), P.lightCyan, 'right');

  // 4× KV compression bar + LaTeX ratio badge.
  const kv = on(b, 'msa2'), sh = ramp(f, at(b, 'shrink')+8, 52);
  const bw = mix(536, 134, sh);
  if (kv > .005) {
    g.rect([256, 346, 536, 62], P.axis, 1.2, .65*kv*sh, false, true);
    g.gradRect([256, 346, bw, 62], P.orange, P.coral, {a:.9*kv*(1-sh), line:P.white, st:1.2, glow:8*kv*(1-sh)});
    g.gradRect([256, 346, bw, 62], P.blue, P.cyan, {a:.95*kv*sh, line:P.lightCyan, st:1.5, glow:12*kv*sh});
  }
  ink(g, 'Per-Token KV · 每词元全量 KV', 524, 377, 23, kv*(1-ramp(f, at(b, 'shrink'), 16)), P.white);
  ink(g, 'MSA2 Shared-KV', 406, 366, 23, ramp(f, at(b, 'shrink')+44, 24), P.lightCyan, 'left');
  tex(g, `${col(P.gold, '\\frac{1}{4}\\,\\text{KV}')}`, 712, 377, 32, {
    a:on(b, 'shrink', 18), write:on(b, 'shrink', 46), glow:10,
  });

  // Hot Index glowing interval strip.
  const idx = on(b, 'prefetch');
  intervals(g, [256, 430, 260, 28], 8, idx, {
    c1:P.orange, c2:P.gold, hi1:P.gold, hi2:P.white, base:.6,
    lit:i => .5+.5*Math.sin((f-at(b, 'prefetch'))/12+i*.8), glow:8,
  });
  ink(g, 'Hot Index · 轻量热索引', 536, 444, 22, idx, P.gold, 'left');
  ink(g, 'Concurrency Freed · 长上下文并发彻底松绑', 256, 496, 22, free, P.green, 'left');

  // MFlashKV engine telemetry card (right-top inside Pillar 1).
  const eng = on(b, 'mflash');
  if (eng > .005) {
    g.glass([856, 282, 418, 280], P.lightCyan, .42*eng, 10*eng);
    g.gradRect([858, 284, 414, 5], P.lightCyan, P.green, {a:.9*eng, line:P.lightCyan, st:0});
    ink(g, 'MFlashKV Engine', 1065, 320, 31, eng, P.lightCyan);
    const rows:readonly [string, string, string][] = [
      ['prefetch', 'Async Prefetch · 异步预取', P.white],
      ['kib', '4 KiB Page-Aligned · 页对齐读写', P.white],
      ['layers', '2 Layers Ahead · 提前 2 层发射', P.gold],
      ['latency', 'No Latency Penalty · 零延迟惩罚', P.green],
    ];
    rows.forEach(([cue, s, c], i) => {
      const ra = on(b, cue);
      g.dot(886, 378+44*i, 5, c, ra, true, 8*ra);
      ink(g, s, 904, 378+44*i, 22, ra, c, 'left');
    });
  }

  // SSD Cold KV Pool with 24 glowing 4 KiB page blocks.
  const ssd = on(b, 'kib');
  if (ssd > .005) {
    g.glass([232, 650, 1042, 162], P.green, .24*ssd, 8*ssd);
    g.rect([232, 650, 1042, 162], P.green, 2, ssd, true);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 12; c++) {
      const a = ramp(f, at(b, 'kib')+2.8*(c+12*r), 22);
      if (a <= .005) continue;
      const hi = ((c+r*5)%7 === 0) ? on(b, 'prefetch') : 0;
      g.gradRect([254+54*c, 670+64*r, 46, 52], P.blue, P.green, {a:.84*a*(1-hi), line:P.green, st:1});
      if (hi > .005) {
        g.gradRect([254+54*c, 670+64*r, 46, 52], P.cyan, P.lightCyan, {a:.92*a*hi, line:P.white, st:1.2, glow:10*hi});
      }
    }
    ink(g, 'SSD Cold KV Pool', 1246, 706, 28, ssd, P.white, 'right');
    ink(g, '4 KiB 页对齐固态冷池', 1246, 754, 23, ssd, P.gloss, 'right');
  }

  // Sweeping zoom-ribbons & packet streams between HBM and SSD (staggered vertically for zero label collision).
  const down = on(b, 'offload'), up = on(b, 'prefetch');
  if (down > .005) {
    g.zoomRibbon([304, 344, 534], [324, 384, 646], P.orange, {fill2:P.coral, a:down, fillAlpha:.3, t:down, glow:8});
    const dPath:XY[] = sPath([324, 536], [354, 644], 20);
    for (let k = 0; k < 2; k++) packet(g, dPath, cycle(f-at(b, 'offload'), 54, k/2), P.orange, down, 6);
    ink(g, 'Cold KV Offload · 冷卸载', 392, 566, 21, down, P.orange, 'left');
  }
  if (up > .005) {
    g.zoomRibbon([754, 814, 646], [734, 774, 534], P.lightCyan, {fill2:P.green, a:up, fillAlpha:.32, t:up, glow:10});
    const uPath:XY[] = sPath([784, 644], [754, 536], 20);
    for (let k = 0; k < 2; k++) packet(g, uPath, cycle(f-at(b, 'prefetch'), 50, k/2), P.lightCyan, up, 6);
    ink(g, 'Async Prefetch · 异步预取', 728, 616, 21, up, P.lightCyan, 'right');
  }
}

// ── 1.8 ─────────────────────────────────────────────────────────────────────
const MODULES:readonly [string, string, string, string][] = [
  ['magi', 'MagiSparse · 超长上下文训练底座', P.cyan, P.blue],
  ['afd', 'AFD · 注意力与前馈彻底解耦', P.lightCyan, P.cyan],
  ['tuning', 'Power-Aware Tuning · 功耗感知调优', P.green, P.cyan],
  ['mega', 'Fast MegaEngine · 持久巨核链', P.gold, P.orange],
];

export function pillarTwo(g:Stage, b:Clock) {
  const f = b.frame;
  g.camera(mix(1, 1.016, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);
  pillars(g, 0, 1, on(b, 'second', 40));

  const wall = on(b, 'compute'), pushed = on(b, 'push', 40);
  // Luminous Hardware Power Wall horizon line with top glow strip.
  if (wall > .005) {
    g.gradRect([438, 294, 1044, 18], P.coral, P.bg, {dir:'y', a:.34*wall*(1-pushed), line:P.coral, st:0});
    g.gradRect([438, 294, 1044, 18], P.gold, P.bg, {dir:'y', a:.34*wall*pushed, line:P.gold, st:0});
    g.line([438, 312, 1482, 312], P.coral, 3.2, wall*(1-pushed), false, true, true, 14*(1-pushed));
    g.line([438, 312, 1482, 312], P.gold, 3.2, wall*pushed, false, true, true, 14*pushed);
    ink(g, 'Hardware Power Wall (TDP) · 硬件功耗墙', 1482, 280, 22, wall*(1-pushed), P.coral, 'right');
    ink(g, 'Pushed to Power Wall · 推顶硬件功耗墙', 1482, 280, 22, pushed, P.gold, 'right');
  }

  // Sparse long-context backbone + BF16 / FP8 / FP4 precision strata.
  const bb = on(b, 'sparse');
  if (bb > .005) {
    g.gradRect([438, 738, 616, 62], P.blue, P.cyan, {a:.9*bb, line:P.lightCyan, st:1.4, glow:8*bb});
    ink(g, 'Sparse Long-Context Backbone · 稀疏骨干', 746, 769, 24, bb, P.white);
  }
  (['bf16', 'fp8', 'fp4'] as const).forEach((cue, i) => {
    const a = on(b, cue), x = 438+212*i;
    if (a <= .002) return;
    g.gradRect([x, 658, 192, 62], P.purple, P.pink, {a:.38*a, line:P.purple, st:1.8, glow:8*a});
    ink(g, cue.toUpperCase(), x+96, 689, 27, a, P.white, 'center', 'number');
  });

  // 4 stacked co-design modules sliding smoothly into place.
  MODULES.forEach(([cue, s, c1, c2], i) => {
    const a = on(b, cue, 32), y = 576-82*i, dx = mix(-56, 0, a);
    if (a <= .002) return;
    g.glass([438+dx, y, 616, 64], c1, .44*a, 8*a);
    g.gradRect([438+dx, y, 8, 64], c1, c2, {a:.95*a, line:c1, st:0});
    ink(g, s, 750+dx, y+32, 24, a, P.white);
  });

  // Volumetric TDP / Utilization Meter rising to kiss the Power Wall as bubbles collapse.
  const util = .28+.10*bb+.03*(on(b, 'bf16')+on(b, 'fp8')+on(b, 'fp4'))
    +.09*(on(b, 'magi')+on(b, 'afd')+on(b, 'tuning')+on(b, 'mega'))+.05*on(b, 'stalls')+.03*on(b, 'bubbles', 40);
  const meter = ramp(f, 28, 40), h = 424*mix(util, 1, pushed);
  if (meter > .005) {
    g.glass([1106, 312, 86, 430], P.gold, .2*meter);
    g.rect([1106, 312, 86, 430], P.white, 1.6, meter, true);
    g.gradRect([1111, 738-h, 76, h], P.gold, P.cyan, {
      dir:'y', a:.9*meter*(1-pushed), line:P.gold, st:1.2, glow:8*(1-pushed),
    });
    g.gradRect([1111, 738-h, 76, h], P.coral, P.gold, {
      dir:'y', a:.92*meter*pushed, line:P.gold, st:1.2, glow:14*pushed,
    });
    // Stall / bubble voids that smoothly collapse as optimization layers lock in.
    ([ [.22, 'stalls'], [.46, 'stalls'], [.70, 'bubbles'] ] as const).forEach(([fr, cue]) => {
      const bh = 20*(1-on(b, cue, 32));
      if (bh > .5) {
        const y = 738-h*fr;
        g.rect([1120, y-bh/2, 58, bh], P.coral, 1.2, meter*(1-on(b, cue, 32)), false, true);
        g.data([1121, y-bh/2+1, 56, Math.max(1, bh-2)], P.bg, .92*meter*(1-on(b, cue, 32)));
      }
    });
    ink(g, 'Utilization', 1149, 774, 21, meter, P.gold);
    ink(g, '硬件利用率', 1149, 804, 20, meter, P.gloss);
  }

  // Heterogeneous & domestic silicon fleet connected via glowing Bézier rails.
  const pool = on(b, 'hetero');
  ink(g, 'Silicon Pool · 异构算力池', 1368, 392, 23, pool, P.white);
  (['NVIDIA GB300', 'Ascend 950DT', 'Zhenwu M890'] as const).forEach((s, i) => {
    const a = i ? on(b, 'domestic') : pool, yy = 434+96*i;
    if (a <= .002) return;
    const c = i ? P.coral : P.lightCyan;
    g.bezier([1196, 520], [1226, 520], [1226, yy+34], [1254, yy+34], c, {st:2, a:.8*a, t:a, glow:6});
    g.glass([1258, yy, 224, 68], c, .48*a, 10*a);
    g.gradRect([1258, yy, 7, 68], c, i ? P.orange : P.blue, {a:.95*a, line:c, st:0});
    ink(g, s, 1374, yy+34, 22, a, P.white, 'center', 'number');
  });
}

// ── 1.9 ─────────────────────────────────────────────────────────────────────
const DOMAINS:readonly [string, string][] = [
  ['Coding', P.cyan], ['Science', P.green], ['Design', P.pink], ['Comp. Use', P.blue],
  ['Agent', P.orange], ['Math', P.purple], ['Multi', P.magenta],
];
const DCUE = ['coding', 'science', 'design', 'cu', 'agentd', '', ''];
const CXP = 1170;

export function pillarThree(g:Stage, b:Clock) {
  const f = b.frame;
  g.camera(mix(1, 1.016, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);
  pillars(g, 1, 2, on(b, 'third', 40));

  const base = on(b, 'scales'), out = on(b, 'out'), inn = on(b, 'scalein');

  // Top SFT Cold-Start luminous hub.
  if (base > .005) {
    g.glass([1046, 266, 248, 60], P.lightCyan, .44*base, 10*base);
    g.gradRect([1048, 268, 244, 4], P.cyan, P.lightCyan, {a:.9*base, line:P.cyan, st:0});
    ink(g, 'SFT Cold-Start', CXP, 296, 24, base, P.white);
  }
  ink(g, 'Scale-Out · 先扩', 654, 296, 29, out, P.cyan, 'left');
  tex(g, `${col(P.cyan, '7')} \\times ${col(P.gold, '4')} = ${col(P.coral, '28')}`, 1584, 296, 30, {
    a:on(b, 'n28', 18), write:on(b, 'n28', 46), glow:10,
  });

  // Sweeping S-curves fanning out to 7 domain clusters & 28 RL specialists, then converging into MOPD.
  const clusters = on(b, 'clusters');
  DOMAINS.forEach(([name, c], i) => {
    const x = 648+150*i, cx = x+68, named = DCUE[i] ? on(b, DCUE[i]) : 0;
    if (clusters > .005) {
      const [p0, c1, c2, p1] = sCtl([CXP, 330], [cx, 398]);
      g.bezier(p0, c1, c2, p1, c, {st:1.8, a:.82*clusters, t:clusters, glow:4});
      g.glass([x, 400, 136, 54], c, mix(.3, .62, named)*clusters, 8*named);
      ink(g, name, cx, 427, 20, clusters*mix(.72, 1, named), P.white);
    }
    for (let j = 0; j < 4; j++) {
      const k = 4*i+j, grow = ramp(f, at(b, 'train')+3.5*k, 30);
      const bx = x+8+32*j;
      if (grow > .005) {
        g.gradRect([bx, 550-78*grow, 24, 78*grow], c, P.white, {
          dir:'y', a:.88*grow, line:c, st:1, glow:6*grow,
        });
      }
      if (inn > .005) {
        const [q0, qc1, qc2, q1] = sCtl([bx+12, 554], [CXP, 628]);
        g.bezier(q0, qc1, qc2, q1, c, {st:1.25, a:.62*inn, t:inn});
        const u = (f-at(b, 'all28')-2*k)/72;
        if (u > 0 && u < 1) packet(g, sPath([bx+12, 554], [CXP, 628], 20), u, c, inn, 5);
      }
    }
  });

  // Bottom · MOPD Golden Distillation Prism → Unified MiniMax-M4 Monolith.
  const mopd = on(b, 'mopd'), one = on(b, 'one');
  ink(g, 'Scale-In · 后收', 654, 662, 29, inn, P.gold, 'left');
  ink(g, '7+ Domains · 7 个以上领域', 1684, 662, 23, on(b, 'seven'), P.white, 'right');
  if (inn > .005) {
    g.glass([998, 630, 344, 64], P.gold, mix(.34, .62, mopd)*inn, 14*mopd);
    g.gradRect([1000, 632, 340, 5], P.gold, P.orange, {a:.95*inn, line:P.gold, st:0});
    ink(g, 'MOPD · 多师策略蒸馏合一', CXP, 662, 24, inn*mix(.65, 1, mopd), P.white);
  }
  if (one > .005) {
    g.zoomRibbon([CXP-34, CXP+34, 696], [CXP-16, CXP+16, 756], P.gold, {fill2:P.green, a:one, fillAlpha:.38, t:one, glow:10});
    g.gradRect([1056, 758, 228, 60], P.cyan, P.green, {a:.92*one, line:P.white, st:1.6, glow:14*one});
    ink(g, 'MiniMax-M4', CXP, 788, 27, one, P.white);
  }
  ink(g, 'One Unified Model · 唯一通用模型', 1030, 788, 23, on(b, 'model'), P.green, 'right');
  ink(g, '28 RL Specialists · 28 个专精专家', 1684, 788, 23, on(b, 'n28'), P.gloss, 'right');
}
