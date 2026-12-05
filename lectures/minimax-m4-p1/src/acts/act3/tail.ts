import {Clock, Stage, P, arrow, at, chip, cross, ink, mix, off, on, packet, ramp, trace,
  type XY} from './kit';

// One timeline governs all three precision paths. The ticks are aligned with the
// cells below, so the change in precision always reads as a change of operator.
export function precision(g: Stage, b: Clock) {
  const stages = ['1M Mid-Training', 'SFT', 'RL Rollouts', 'Serving'];
  const timelineCues = ['training', 'training', 'rl', 'serving'];
  const intro = on(b, 'sec');
  ink(g, 'Quantization-Aware Training · 量化感知训练', 960, 144, 36, intro);
  for (let i = 0; i < stages.length; i++) {
    const x = 336 + 416*i, a = on(b, timelineCues[i]);
    ink(g, stages[i], x, 218, 26, a, P.white);
    if (i < 3) g.line([x, 264, x+416, 264], P.axis, 2, a);
    g.dot(x, 264, 8, P.green, a);
  }
  g.path(trace([[336, 264], [1584, 264]], on(b, 'm1', 70)), P.green, 3, intro, true);

  const xs = [406, 960, 1514];
  const panelCues = ['moe', 'attn', 'indexer'];
  const colors = [P.gold, P.blue, P.purple];
  const names = ['Routed MoE Experts', 'Attention & Shared Experts', 'Indexer Q & K'];
  const glosses = ['路由专家', '注意力投影与共享专家', '索引器查询与键'];
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i], a = on(b, panelCues[i]);
    g.rect([x-254, 322, 508, 466], colors[i], 2, .68*a, true);
    ink(g, names[i], x, 370, 30, a);
    ink(g, glosses[i], x, 419, 22, a, P.gloss);
  }

  // The scale applies to a whole contiguous block. The channels pack together
  // on the FP4 packing cue, retaining their order and their shared scale.
  const left = xs[0], packed = on(b, 'pack', 46);
  ink(g, '1D Block-Scaled FP4', left, 491, 34, on(b, 'fp4'), P.gold);
  for (let i = 0; i < 8; i++) {
    const stride = mix(42, 28, packed);
    g.data([left+(i-3.5)*stride-12, 535, 24, 26], P.gold, (.44+.07*i)*on(b, 'block1d'));
  }
  ink(g, 'No Randomized Hadamard', left, 608, 24, on(b, 'had'), P.gloss);
  ink(g, 'Fused Token Scale + FP4 Pack', left, 670, 24, on(b, 'fusing'));
  ink(g, 'Dequantize → BF16 Backward GEMM', left, 732, 24, on(b, 'deq'), P.gold);

  ink(g, 'FP8', xs[1], 491, 36, on(b, 'fp8'), P.blue);
  ink(g, 'Sparse Attention · 稀疏注意力', xs[1], 558, 24, on(b, 'sparse'));
  ink(g, 'Unscaled FP8 E4M3', xs[1], 613, 30, on(b, 'e4m3'), P.blue);
  ink(g, 'Replay Scale + Rounding', xs[1], 681, 24, on(b, 'replays'));
  ink(g, '反向重构概率 P', xs[1], 734, 24, on(b, 'prob'), P.gloss);

  const right = xs[2];
  ink(g, 'Block-Scaled FP4', right, 491, 32, on(b, 'fp4q'), P.purple);
  arrow(g, [right, 534], [right, 574], on(b, 'score'), P.purple);
  ink(g, 'Dequantize → BF16 Score', right, 622, 28, on(b, 'score'));
  for (let i = 0; i < 8; i++) {
    g.data([right-145+38*i, 665, 24, 24], i === 2 || i === 6 ? P.green : P.axis,
      .85*ramp(b.frame, at(b, 'selection')+3*i, 16));
  }
  ink(g, '选块适应量化误差', right, 739, 24, on(b, 'qerr'), P.green);
  ink(g, 'MiniMax-M4 · §2.4.2 (pp. 10–11)', 1764, 850, 20, intro, P.gloss, 'right', 'source');
}

export function dspark(g: Stage, b: Clock) {
  const early = off(b, 'replaces', 36), draft = on(b, 'two', 18);
  ink(g, 'Draft Model · 草稿模型', 560, 158, 34, draft);
  ink(g, 'Position Encoding · 位置编码', 1370, 158, 34, on(b, 'positional'));
  g.line([962, 224, 962, 752], P.axis, 1.5, .65*draft, false, true);
  ink(g, 'Pre-Training · 预训练', 560, 246, 26, on(b, 'pre')*off(b, 'm1'));
  ink(g, '1M → Post-Training', 560, 246, 28, on(b, 'm1'), P.gold);
  chip(g, [186, 382, 232, 112], P.green, 'M4 Backbone', on(b, 'pre'), 26);
  arrow(g, [444, 411], [625, 411], on(b, 'mtp'), P.green);
  chip(g, [651, 382, 216, 112], P.lightCyan, '1-Step MTP', on(b, 'mtp')*early, 26);
  arrow(g, [625, 469], [444, 469], on(b, 'jointly')*early, P.lightCyan);
  ink(g, 'Joint Training · 联合训练', 560, 616, 26, on(b, 'jointly')*early, P.lightCyan);
  ink(g, '加快主干收敛', 560, 675, 24, on(b, 'conv')*early, P.gloss);

  ink(g, 'Dense DSpark', 759, 318, 26, on(b, 'dspark'), P.gold);
  for (let i = 0; i < 5; i++) {
    const a = ramp(b.frame, at(b, 'five')+9*i, 26);
    g.glass([659, 363+i*34, 200, 20], P.gold, .75*a);
  }
  // The forward port stays open. The return packet stops at the coral valve.
  const valve = on(b, 'never');
  arrow(g, [625, 469], [552, 469], on(b, 'grads'), P.coral);
  g.line([534, 449, 534, 490], P.coral, 5, valve, false, true);
  packet(g, [[625, 469], [548, 469]], on(b, 'backprop', 48), P.coral, valve);
  ink(g, 'Stop-Grad', 534, 543, 25, valve, P.coral);
  ink(g, '5-Layer Dense Draft · 5 层稠密草稿', 560, 616, 27, on(b, 'dspark'), P.gold);
  ink(g, '梯度隔离 · 主干表征保持稳定', 560, 675, 24, on(b, 'unpert'), P.green);

  ink(g, 'Text + Vision → 1D RoPE', 1370, 246, 30, on(b, 'unified'));
  ink(g, 'YaRN Frequency Scaling · 频率重缩放', 1370, 322, 25, on(b, 'yarn'), P.purple);
  const stretch = on(b, 'extended', 96);
  for (let branch = 0; branch < 2; branch++) {
    const y = 425+94*branch, x0 = 1250, x1 = 1730;
    ink(g, branch ? 'Index' : 'Main', 1194, y, 25, on(b, branch ? 'index' : 'main'), P.gloss, 'right');
    const wave: XY[] = Array.from({length: 101}, (_, k) => {
      const u = k/100;
      return [mix(x0, x1, u), y-22*Math.sin(2*Math.PI*u*mix(6, 3, stretch))];
    });
    const waveAlpha = .5*on(b, 'positional')+.5*on(b, 'rope');
    g.path(wave, branch ? P.purple : P.lightCyan, 3, waveAlpha, true);
  }
  ink(g, 'Attention Temp Scaling', 1370, 616, 26, on(b, 'omit'), P.gloss);
  cross(g, 1590, 616, 11, P.coral, on(b, 'temp'));
  ink(g, 'MSA2 · 2,048 Selected Tokens', 1370, 680, 26, on(b, 'n2048'), P.gold);
  ink(g, '序列变长，选取数恒定', 1370, 737, 24, on(b, 'never2'), P.gloss);
  ink(g, 'MiniMax-M4 · §2 (p. 11)', 1764, 850, 20, draft, P.gloss, 'right', 'source');
}

export function silicon(g: Stage, b: Clock) {
  const blueprint = on(b, 'blueprint'), hw = on(b, 'silicon', 48);
  ink(g, 'Full M4 Architecture · 模型架构全貌', 960, 150, 36, on(b, 'full'));
  // The topology stays registered to the chip as the abstract operators give
  // way to MMA tiles and the HBM channels that feed them.
  g.rect([192, 234, 906, 478], P.blue, 2, .84*blueprint, true);
  const specs = ['MSA2 · TopK', 'MoE · FP4', 'ViT · 3D RoPE'];
  for (let i = 0; i < specs.length; i++) {
    const x = 340+300*i;
    ink(g, specs[i], x, 284, 26, blueprint, P.lightCyan);
    g.line([x, 330, x, 548], P.axis, 2, blueprint, false, false, true);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      const tx = x-88+c*46, ty = 370+r*51;
      g.rect([tx, ty, 38, 39], P.lightCyan, 1.5, .65*blueprint);
      g.data([tx, ty, 38, 39], P.blue, (.35+.18*((r+c)%3))*hw);
    }
  }
  const bus: XY[] = [[340, 550], [340, 568], [940, 568], [940, 550]];
  g.path(bus, P.green, 3, hw, true);
  packet(g, bus, on(b, 'atomic', 68), P.green, hw);
  ink(g, 'MMA Tiles', 407, 640, 29, hw, P.lightCyan);
  ink(g, 'HBM Channels', 856, 640, 29, hw, P.green);

  const x = 1220;
  ink(g, 'Paper FLOPs', x, 276, 28, on(b, 'flops'), P.white, 'left');
  ink(g, 'Silicon Time · ms', x, 399, 28, on(b, 'ms'), P.white, 'left');
  // Qualitative bars, with a common ghost outline marking the starting value.
  const width = 376;
  [on(b, 'flops'), on(b, 'ms')].forEach((a, i) => {
    const y = 322+123*i;
    g.rect([x, y, width, 27], P.axis, 1.5, a, true);
    const w = i ? mix(width, 478, on(b, 'slow', 52)) : mix(width, 136, on(b, 'fewer', 52));
    g.data([x, y, w, 27], i ? P.coral : P.gold, .8*a);
  });
  g.dot(x, 540, 9, P.coral, on(b, 'kernel'));
  ink(g, 'Fewer Tokens ≠ Faster Kernel', x+36, 540, 29, on(b, 'kernel'), P.coral, 'left');
  ink(g, '算得少 ≠ 跑得快', x+36, 598, 26, on(b, 'kernel'), P.gloss, 'left');

  const labels = ['128 Query Heads', '256 Head Dimensions', '16-Token Blocks'];
  const laws = ['Registers · 寄存器', 'Atomic Writes · 原子写', '4 KiB SSD Pages'];
  const nums = ['n128', 'n256', 'n16'], cues = ['register', 'atomic', 'ssd'];
  for (let i = 0; i < 3; i++) {
    const cx = 392 + i*545;
    ink(g, labels[i], cx, 754, 27, on(b, nums[i]), P.gold);
    ink(g, laws[i], cx, 811, 24, on(b, cues[i]), P.gloss);
  }
  const next = on(b, 'act4');
  ink(g, 'Act 4 · §3.1', 1292, 681, 24, next, P.green);
  const roof: XY[] = [[1410, 703], [1480, 649], [1700, 649]];
  g.path(trace(roof, on(b, 'derive', 48)), P.green, 3, next, true);
  ink(g, 'Hardware Roofline', 1580, 698, 25, on(b, 's31'), P.green);
}
