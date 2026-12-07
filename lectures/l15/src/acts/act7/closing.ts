import {Stage, Clock, P, on, between, mix, type Point} from './geometry';

export function close(g: Stage, b: Clock) {
  const data = on(b, 'data', 38);
  const grpo = on(b, 'grpo', 42);
  const assign = on(b, 'assignment', 36);
  const wall = on(b, 'ceiling', 42);
  const handoff = between(b, 'handoff', 'verifier');
  const verifier = on(b, 'verifier', 42);
  const progress = on(b, 'compute', 96);

  // Upper 3-pillar Lecture 15 synthesis (luminous top gradient bars + vertical rails, no glass cards).
  // Gracefully lifts and recedes as the Lecture 16 RLVR verifier staircase takes center stage.
  const topA = 1 - 0.80 * handoff;
  const cy = mix(420, 315, handoff);
  const pillars: readonly [number, string, string, string][] = [
    [400, '人类偏好数据', P.cyan, P.blue],
    [960, '偏好优化算法', P.purple, P.magenta],
    [1520, '代理奖励模型', P.coral, P.orange],
  ];

  for (const [px, title, c1, c2] of pillars) {
    g.gradRect([px - 210, cy - 150, 420, 6], c1, c2, {line: c1, st: 0, a: topA, main: true});
    g.gradRect([px - 210, cy - 144, 420, 290], c1, c2, {
      dir: 'y',
      line: c1,
      st: 0,
      a: 0.07 * topA,
      main: false,
    });
    g.rect([px - 210, cy - 144, 420, 290], c1, 1.3, 0.45 * topA, true);
    g.text(title, px, cy - 96, 32, 'anchor', {color: P.white, a: topA});
  }

  // Pillar 1: Noisy & costly preference annotations (one flipped disagreement pair).
  for (let i = 0; i < 4; i++) {
    const bx = 266 + i * 74;
    g.gradRect([bx, cy - 28, 48, 13], i === 2 ? P.coral : P.green, i === 2 ? P.orange : P.cyan, {
      line: P.white,
      st: 0.7,
      a: (0.5 + 0.5 * data) * topA,
      main: false,
    });
    g.gradRect([bx, cy + 6, 48, 13], i === 2 ? P.green : P.coral, i === 2 ? P.cyan : P.orange, {
      line: P.white,
      st: 0.7,
      a: (0.5 + 0.5 * data) * topA,
      main: false,
    });
  }
  g.text('噪声与成本', 400, cy + 92, 27, 'anchor', {color: P.gloss, a: topA});

  // Pillar 2: PPO -> DPO -> GRPO highlight.
  g.text('PPO → DPO', 960, cy - 16, 36, 'formula', {font: 'math', color: P.white, a: topA});
  g.line([960, cy + 20, 960, cy + 56], P.green, 2.4, grpo * topA, true);
  g.gradRect([840, cy + 66, 240, 44], P.green, P.cyan, {
    line: P.white,
    st: 1,
    a: 0.25 * grpo * topA,
    main: false,
  });
  g.text('GRPO', 918, cy + 88, 28, 'formula', {font: 'math', color: P.green, a: grpo * topA});
  g.text('作业', 1016, cy + 88, 25, 'anchor', {color: P.gold, a: assign * topA});

  // Pillar 3: Proxy overoptimization wall.
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      const bx = 1528 + c * 46 + (r % 2) * 10;
      g.gradRect([bx, cy + 38 - r * 24, 38, 18], P.coral, P.orange, {
        line: P.white,
        st: 0.6,
        a: (0.45 + 0.55 * wall) * topA,
        main: false,
      });
    }
  }
  g.path(
    [
      [1352, cy + 44],
      [1404, cy + 16],
      [1456, cy - 26],
      [1502, cy - 10],
    ],
    P.gold,
    3.5,
    topA,
    false,
  );
  g.text('过度优化高墙', 1520, cy + 92, 26, 'anchor', {color: P.coral, a: topA});

  // Luminous flow connectors between the three pillars.
  g.bezier([626, cy], [670, cy], [690, cy], [734, cy], P.gloss, {st: 2.2, a: topA, arrow: true});
  g.bezier([1186, cy], [1230, cy], [1250, cy], [1294, cy], P.gloss, {st: 2.2, a: topA, arrow: true});

  // Lower Finale Stage: Ascending Luminous RLVR Verifier Staircase.
  const floor = 782;
  g.line([180, floor, 1740, floor], P.gloss, 2.2, 0.78, true, true);

  const steps = 6;
  const stairX0 = 960;
  const stepW = 122;
  const stepH = 38;
  const stairPts: Point[] = [[stairX0, floor - 2]];

  for (let i = 0; i < steps; i++) {
    const sx = stairX0 + i * stepW;
    const h = stepH * (i + 1);
    const stepA = handoff * (0.25 + 0.75 * Math.min(1, progress * steps - i + 1));
    g.gradRect([sx, floor - h, stepW - 4, h - 2], P.green, P.cyan, {
      dir: 'y',
      line: P.green,
      st: 0,
      a: 0.22 * stepA,
      main: true,
    });
    stairPts.push([sx, floor - h], [sx + stepW, floor - h]);
  }
  g.path(stairPts, P.green, 4.2, handoff, true);

  // Glowing hero policy bead climbing cleanly up the verifier staircase as compute scales.
  const seg = progress * (stairPts.length - 1);
  const idx = Math.min(Math.floor(seg), stairPts.length - 2);
  const frac = seg - idx;
  const pA = stairPts[idx];
  const pB = stairPts[idx + 1];
  const hx = mix(pA[0], pB[0], frac);
  const hy = mix(pA[1], pB[1], frac);
  g.dot(hx, hy, 10.5, P.gold, verifier, true, 7);
  g.dot(hx, hy, 5, P.white, verifier, false);

  // Left Lecture 16 handoff lockup.
  g.text('Lecture 16', 515, 608, 30, 'anchor', {color: P.cyan, a: handoff});
  g.text('RLVR', 515, 670, 56, 'formula', {font: 'math', color: P.green, a: handoff});
  g.text('可验证奖励强化学习', 515, 734, 29, 'anchor', {color: P.white, a: handoff});
  g.text('客观验证器与算力持续攀升', 1326, 830, 26, 'anchor', {color: P.gold, a: verifier});

  // Gentle closing fade to black across farewell -> end.
  const endDur = Math.max(1, b.row.frames - 1 - b.row.cues.end);
  const fade = 1 - between(b, 'farewell', 'end') * 0.78 - 0.22 * on(b, 'end', endDur);
  g.items.forEach(mark => {
    mark.a *= Math.max(0, fade);
  });
}
