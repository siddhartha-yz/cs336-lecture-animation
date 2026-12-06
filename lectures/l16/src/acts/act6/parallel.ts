import {Clock, Stage, P, clamp, curve, label, mix, node, on, packet, span, type XY} from './ink';
import {texWithGloss} from '../../instruments';

export function lastRollout(g: Stage, b: Clock) {
  const x = 440, end = 1590;
  const run = span(b, 'batch', 'maximum');
  const cursor = mix(x + 34, end, run);
  const idle = on(b, 'finish', 92), fence = on(b, 'sync', 75);
  g.glass([230, 218, 1460, 455], P.blue);
  label(g, '同步采样批次', 276, 158, 35, P.white, 1, 'anchor', 'left');
  texWithGloss(g, '同步栅栏 ·', 'T_{\\text{batch}} = \\max_i T_i', end, 158, 27, {align: 'right', glossColor: P.gold, texColor: P.gold, a: fence});
  // One elapsed-time cursor, eight different finishing times. All shaded
  // intervals end at the cursor, including while the longest job is running.
  const durations = [.20, .32, .24, .37, .29, .19, .34, 1];
  durations.forEach((ratio, i) => {
    const y = 262 + 51 * i, last = i === 7;
    const stop = mix(x, end, ratio), tip = Math.min(cursor, stop);
    const color = last ? P.coral : P.cyan;
    label(g, last ? '黎曼猜想*' : 'GPU ' + (i + 1), 335, y, 21, last ? P.coral : P.gloss);
    g.line([x, y, end, y], P.axis, 1.4, .67);
    g.data([x, y - 10, tip - x, 20], color);
    node(g, tip, y, color, 1, 5);
    if (!last && cursor > stop) {
      g.glass([stop, y - 10, cursor - stop, 20], P.axis, idle);
      for (let j = 0; j < 30; j++) {
        const hatch = stop + 10 + 28 * j;
        g.line([hatch, y + 6, hatch + 7, y - 6], P.gloss, 1.3, .55 * idle * clamp((cursor - hatch - 7) / 12));
      }
    }
  });
  g.line([cursor, 234, cursor, 653], P.gold, 2.5, mix(.32, 1, fence));
  label(g, '掉队慢鸟 · Long-Tail Straggler', 278, 735, 22, P.coral, 1, 'anchor', 'left');
  label(g, '* 假设的超长思维链', 278, 784, 20, P.gloss, on(b, 'riemann'), 'gloss', 'left');
  label(g, '集群空等 · Idle GPU Bubble', 1510, 735, 22, P.lightCyan, idle, 'anchor', 'right');
}

export function moveOrCut(g: Stage, b: Clock) {
  const cut = on(b, 'truncate'), hand = on(b, 'hand', 150);
  const split = on(b, 'split', 75), swap = on(b, 'swap', 85);
  const left = 230, right = 989, w = 701;
  label(g, '截断与移交 · Truncate vs. Offload', left, 138, 32, P.white, 1, 'anchor', 'left');
  g.glass([left, 201, w, 183], P.coral);
  g.glass([right, 201, w, 183], P.cyan);
  label(g, '截断轨迹', left + 39, 245, 25, P.coral, 1, 'anchor', 'left');
  label(g, '移交未完成的后缀', right + 39, 245, 25, P.cyan, 1, 'anchor', 'left');
  for (let i = 0; i < 12; i++) {
    const x = 277 + i * 48;
    g.data([x, 300, 37, 22], i < 7 ? P.lightCyan : P.coral, i < 7 ? 1 : mix(.70, .11, cut));
  }
  g.line([607, 281, 607, 345], P.gold, 5, cut);
  const sx = 1030, dx = 1445, y = 310;
  for (const port of [sx, dx]) g.rect([port, y - 35, 200, 70], P.lightCyan, 2);
  for (let i = 0; i < 5; i++) {
    g.data([sx + 14 + i * 34, y - 9, 25, 18], P.cyan);
    g.data([mix(sx + 113, dx + 16 + i * 34, hand), y - 9, 24, 18], P.green, hand);
  }
  g.line([sx + 216, y, dx - 19, y], P.cyan, 3, 1, true);
  label(g, '分机或共机 · Split vs. Colocate', left, 448, 30, P.white, 1, 'anchor', 'left');
  label(g, '切换开销 · Engine Swap Cost', 1650, 464, 21, P.gold, swap, 'anchor', 'right');
  g.glass([left, 522, w, 202], P.green);
  g.glass([right, 522, w, 202], P.gold);
  // Separate engine banks keep their allocation. The shared bank changes
  // engine in place, passing through an almost empty intermediate state.
  for (let i = 0; i < 2; i++) {
    const xx = 273 + i * 315;
    label(g, ['推理专卡', '训练专卡'][i], xx + 136, 566, 23, P.white);
    g.rect([xx, 605, 273, 70], P.gloss);
    for (let j = 0; j < 6; j++)
      g.data([xx + 14 + j * 42, 622, 32, 36], i ? P.cyan : P.green, mix(.32, 1, split));
  }
  label(g, '共享 GPU', right + 42, 563, 24, P.white, 1, 'anchor', 'left');
  label(g, '卸载 / 换入引擎', right + w - 37, 563, 22, P.gold, on(b, 'colocate'), 'gloss', 'right');
  const load = .5 - .5 * Math.cos((b.frame - b.row.cues.swap) / 39);
  g.rect([1030, 605, 618, 70], P.gloss);
  for (let i = 0; i < 12; i++) {
    const pos: [number, number, number, number] = [1047 + 49 * i, 622, 37, 36];
    g.data(pos, P.green, (1 - swap) * .6 + swap * clamp(1 - 2 * load));
    g.data(pos, P.cyan, swap * clamp(2 * load - 1));
  }
}

export function staleness(g: Stage, b: Clock) {
  const slide = span(b, 'overlap', 'stale'), drift = on(b, 'drift', 76);
  const lift = mix(-57, 57, slide);
  label(g, '同策稳健 · On-Policy Stability', 463, 186, 22, P.green);
  label(g, '陈旧代价 · Policy Staleness', 1454, 186, 22, P.coral);
  g.glass([235, 250, 460, 174], P.green);
  g.glass([1225, 250, 460, 174], P.coral);
  label(g, '纯同策略 GRPO', 465, 293, 30);
  label(g, '采样与更新使用相同权重', 465, 359, 23, P.green);
  label(g, '策略版本', 1455, 293, 28);
  const gap = mix(0, 140, slide);
  g.tex('\\pi_{\\text{old}}', 1350, 365, 28, 'formula', {color: P.gloss});
  g.tex('\\pi_\\theta', 1560, 365, 28, 'formula', {color: P.white});
  g.line([1455 - gap / 2, 365, 1455 + gap / 2, 365], P.coral, 5, slide);
  node(g, 1455 - gap / 2, 365, P.green);
  node(g, 1455 + gap / 2, 365, P.coral, slide);
  // Equal arms keep the fulcrum fixed while the workload moves to the right.
  g.path([[913, 626], [960, 522], [1007, 626], [913, 626]], P.gloss, 3, 1, true);
  g.line([437, 522 - lift, 1483, 522 + lift], P.white, 6, 1, false, true);
  for (const [x, yy, color] of [[437, 522 - lift, P.green], [1483, 522 + lift, P.coral]] as const) {
    g.line([x, yy, x, yy - 24], color, 3);
    g.data([x - 118, yy - 44, 236, 20], color);
  }
  node(g, 960, 522, P.gold, 1, 13);
  const handle = mix(-.77, .77, slide);
  node(g, 960 + 523 * handle, 522 + lift * handle, P.gold, 1, 16);
  label(g, '复用提效 · Overlap & Reuse', 960, 691, 29, P.gold);
  label(g, 'GPU 利用率', 467, 758, 24, P.gloss);
  for (let j = 0; j < 18; j++) {
    const x = 596 + 38 * j;
    g.rect([x, 742, 29, 30], P.axis, 1);
    g.data([x, 742, 29, 30], P.green, clamp(mix(5, 18, slide) - j));
  }
  label(g, '离策略漂移', 1480, 758, 25, P.coral, drift);
}

export function weightLoop(g: Stage, b: Clock) {
  const train = on(b, 'train'), infer = on(b, 'infer');
  const weights = on(b, 'weights'), traces = on(b, 'traces');
  const left = 436, right = 1484;
  const wire = (upper: boolean) => (u: number): XY => [
    upper ? mix(left, right, u) : mix(right, left, u),
    (upper ? 332 : 563) + (upper ? -1 : 1) * 136 * Math.sin(Math.PI * u),
  ];
  for (const upper of [true, false]) {
    const at = wire(upper), color = upper ? P.gold : P.green, flow = upper ? weights : traces;
    curve(g, at, color, 1, mix(.43, 1, flow), upper ? 5 : 3.5);
    g.line([...at(.51), ...at(.58)], color, 3, 1, true);
    for (let j = 0; j < (upper ? 3 : 7); j++)
      packet(g, at, b.frame / (upper ? 185 : 152) + j / (upper ? 3 : 7), color, flow, upper ? 9 : 6);
  }
  label(g, '更新权重', 960, 143, 29, P.gold);
  label(g, '新鲜采样轨迹', 960, 755, 27, P.green);
  for (const [x, color, active, name] of [
    [left, P.cyan, train, '训练集群 · Training Workers'],
    [right, P.green, infer, '推理引擎 · Inference Rollout Engine'],
  ] as const) {
    g.glass([x - 224, 332, 448, 231], color);
    label(g, name, x, 376, 22);
    for (let i = 0; i < 3; i++) {
      const yy = 424 + 42 * i;
      g.rect([x - 163, yy, 326, 32], color, 1.7);
      for (let j = 0; j < 7; j++) g.data([x - 145 + j * 34, yy + 7, 24, 18], color, mix(.53, 1, active));
      g.dot(x + 139, yy + 16, 4, P.white, .8);
    }
  }
  const phase = span(b, 'weights', 'coordinate') * Math.PI * 1.75;
  for (let j = 0; j < 12; j++) {
    const a = Math.PI * j / 6;
    g.line([960 + 54 * Math.sin(a), 420 - 54 * Math.cos(a), 960 + 66 * Math.sin(a), 420 - 66 * Math.cos(a)], P.gloss);
  }
  g.line([960, 420, 960 + 46 * Math.sin(phase), 420 - 46 * Math.cos(phase)], P.gold, 4);
  node(g, 960, 420, P.gold);
  label(g, '版本同步', 960, 524, 23, P.gloss);
  label(g, '双向闭环 · Weights & Trajectories', 960, 596, 26);
}
