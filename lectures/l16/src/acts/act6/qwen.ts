import {Clock, Stage, P, clamp, label, mix, node, on, packet, span, type XY} from './ink';

export function fourStages(g: Stage, b: Clock) {
  const names = ['长链冷启 SFT', '推理 RLVR', '思考模式融合', '通用 RLHF'];
  const colors = [P.blue, P.green, P.purple, P.gold];
  const cues = ['cold', 'reason', 'fusion', 'general'];
  label(g, '4 阶管线 · Qwen3 4-Stage Stack', 235, 157, 34, P.white, 1, 'anchor', 'left');
  const xs = [374, 764, 1154, 1544];
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i], c = colors[i], a = on(b, cues[i]);
    g.glass([x - 156, 236, 312, 243], c);
    label(g, '阶段 ' + (i + 1), x, 281, 26, c);
    label(g, names[i], x, 427, 28);
    // Token chain → verified branches → mode merge → aligned output.
    if (i === 0) {
      for (let j = 0; j < 7; j++) g.data([x - 112 + 33 * j, 337, 25, 26], c, mix(.46, 1, a));
    } else if (i === 1) {
      for (let j = 0; j < 3; j++) {
        const yy = 348 + (j - 1) * 28;
        g.path([[x - 90, 348], [x - 34, yy], [x + 66, yy]], c, 2.5, .85);
        node(g, x + 81, yy, j === 1 ? P.green : P.coral, mix(.35, 1, a), 7);
      }
    } else if (i === 2) {
      for (const dy of [-20, 20]) {
        g.path([[x - 90, 349 + dy], [x - 22, 349 + dy], [x + 24, 349], [x + 86, 349]], c, 3, mix(.45, 1, a));
      }
      node(g, x + 86, 349, c);
    } else {
      for (let j = 0; j < 3; j++) g.data([x - 81 + 12 * j, 321 + 21 * j, 162 - 24 * j, 15], c, mix(.55, 1, a));
    }
    if (i < 3) {
      const x0 = x + 160, x1 = xs[i + 1] - 165;
      g.line([x0, 352, x1, 352], P.gloss, 2, 1, true);
      packet(g, u => [mix(x0, x1, u), 352], b.frame / 97, c, a, 5);
    }
  }
  label(g, '模式融合 · Thinking Mode Fusion', 1154, 545, 22, P.purple, on(b, 'fusion'));
  const teach = on(b, 'distill', 78);
  const scaffold = mix(.56, 1, teach);
  const recipients = [548, 948, 1348];
  g.path([[1544, 479], [1544, 600], [548, 600]], P.gold, 3, scaffold, true);
  for (const x of recipients) {
    g.line([x, 600, x, 683], P.gold, 2.5, scaffold, true);
    packet(g, u => [x, mix(603, 683, u)], b.frame / 101, P.gold, teach, 6);
    g.glass([x - 101, 690, 202, 67], P.gold, scaffold);
    for (let j = 0; j < 3; j++) g.data([x - 64 + j * 43, 711, 34, 24], P.gold, mix(.5, 1, teach));
  }
  label(g, '蒸馏交付 · Distill to Small Models', 948, 818, 29, P.gold, teach);
}

export function queryFilter(g: Stage, b: Clock) {
  const gates = ['去除直答即对', '去验证集近似题', '去除易猜题', '复核参考链'];
  const cues = ['direct', 'decontam', 'difficulty', 'reference'];
  const center = 565, top = 276;
  label(g, '去污去易 · Decontaminate & Filter', center, 166, 22, P.lightCyan);
  label(g, '精筛题对 · 3,995 Query-Verifier Pairs', 1312, 166, 22, P.gold, on(b, 'count'));
  for (let i = 0; i < 4; i++) {
    const yy = top + i * 92, w = 598 - i * 88, a = on(b, cues[i], 65);
    g.glass([center - w / 2, yy, w, 57], P.blue);
    label(g, gates[i], center, yy + 28, 24, P.white);
    const next = (w - 88) / 2;
    for (const side of [-1, 1])
      g.line([center + side * w / 2, yy + 57, center + side * next, yy + 92], P.lightCyan, 2, mix(.32, 1, a));
    for (let j = 0; j < 5 - i; j++) {
      const xx = center + (j - (4 - i) / 2) * 42;
      packet(g, u => [xx, mix(yy - 33, yy - 3, u)], b.frame / 110 + j * .18, P.cyan, a, 5);
    }
  }
  g.path([[center, 644], [center, 702], [890, 702], [890, 409], [982, 409]], P.gold, 2.5, .8, true);
  g.line([932, 409, 976, 409], P.gold, 2.5, 1, true);
  const count = on(b, 'count', 58);
  g.glass([992, 240, 682, 327], P.gold);
  label(g, '阶段 2   /   推理 RL', 1333, 297, 28, P.gold);
  label(g, '3,995', 1333, 412, 101, P.white, count, 'number');
  label(g, '独立题目与验证器配对，已剔除冷启题', 1333, 511, 23, P.gloss, on(b, 'exclude'));
  const many = on(b, 'many'), total = on(b, 'total');
  label(g, '多次采样 · Many Rollouts per Query', 1333, 631, 25, P.cyan, many);
  g.data([1010, 690, 36, 24], P.gold, many);
  for (let j = 0; j < 3; j++) {
    const yy = 701 + (j - 1) * 26;
    g.path([[1046, 702], [1091, yy], [1133, yy]], P.cyan, 2.4, many);
    node(g, 1142, yy, P.cyan, many, 5);
  }
  label(g, '总回答数 ≠ 独立题数', 1387, 703, 25, P.cyan, total);
  label(g, '全部后训练样本量 ≠ 独立题数', 1333, 770, 24, P.coral, on(b, 'allData'));
}

export function responseForms(g: Stage, b: Clock) {
  const toggle = on(b, 'noThink', 60), exit = on(b, 'exit', 67);
  label(g, '提示拨片 · /think & /no_think', 424, 186, 22, P.gold);
  label(g, '单套权重 · Single Model Weights', 908, 186, 22, P.cyan);
  g.glass([227, 286, 374, 241], P.gold);
  for (const [i, name] of ['/think', '/no_think'].entries()) {
    const yy = 342 + 119 * i;
    label(g, name, 339, yy, 27, P.white, 1, 'formula');
    node(g, 487, yy, P.gold, 1, 6);
  }
  const leverY = mix(342, 461, toggle);
  g.line([546, 402, 487, leverY], P.gold, 5);
  node(g, 546, 402, P.gold, 1, 10);
  g.line([601, 402, 716, 402], P.gold, 3, 1, true);
  g.glass([734, 256, 346, 306], P.cyan);
  for (let i = 0; i < 4; i++) {
    g.rect([781, 291 + 46 * i, 252, 32], P.lightCyan, 1.4);
    for (let j = 0; j < 6; j++) g.data([792 + j * 39, 298 + i * 46, 31, 18], P.cyan);
  }
  label(g, 'Qwen3', 907, 519, 34);
  for (const [i, yy] of [320, 504].entries()) {
    const c = i ? P.green : P.purple, active = i ? toggle : 1 - toggle;
    g.path([[1080, 402], [1150, 402], [1200, yy], [1290, yy]], c, 3, mix(.35, 1, active));
    if (i === 0) {
      label(g, '长链推理后作答', 1470, 260, 26, c);
      for (let j = 0; j < 8; j++) g.data([1303 + j * 38, yy - 12, 28, 24], c, mix(.42, 1, active));
    } else {
      label(g, '<think></think>', 1473, yy, 27, c, 1, 'formula');
      label(g, '空思考段后直接作答', 1473, 565, 23, P.gloss, on(b, 'empty'));
    }
    node(g, 1650, yy, c);
  }
  label(g, '提前截停 · Early-Exit Trigger', 468, 676, 25, P.gold, on(b, 'budget'));
  const prefix = span(b, 'budget', 'exit');
  const gateX = 1062;
  g.line([746, 693, 1323, 693], P.axis, 2.3, 1, false, true, true);
  for (let i = 0; i < 7; i++)
    g.data([747 + i * 44, 682, 34, 22], P.purple, clamp(prefix * 7 - i));
  const gateY = mix(639, 692, exit);
  g.data([gateX, gateY - 27, 10, 54], P.gold, on(b, 'budget'));
  const answer: XY = [1401, 746];
  g.path([[gateX + 10, 693], [1149, 746], answer], P.green, 3, exit, true);
  node(g, ...answer, P.green, exit);
  label(g, '最终答案', 1522, 746, 26, P.green, exit);
}
