import {mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  accentFrame,
  caption,
  ellipse,
  evalBezier,
  line,
  splitHandoff,
  type Painter,
  type Point,
} from './geometry';

export const question: Painter = (g, b) => {
  const tags = b.fade('tags', 0.9);
  const infer = b.fade('infer', 1.0);
  const ask = b.fade('ask', 0.95);

  // Floating open-space question prompt cleanly at top (NO g.glass banner, leaves bottom y=755..1080 clear for countdown!)
  const fullQuestion = b.row.captions
    .filter(c => c[0] >= b.row.cues.ask)
    .map(c => c[2])
    .join('');
  g.text(fullQuestion, 960, 108, 32, 'question', {color: P.gold, a: ask});

  // Left: Heavy 4-stage PPO production stack (clean architectural accentFrames, zero glass)
  const stackA = mix(1, 0.28, tags);
  const parts: readonly [string, string, string, string][] = [
    ['reward', '独立奖励模型', P.purple, P.magenta],
    ['sampler', '在线自回归采样', P.blue, P.cyan],
    ['advantage', '优势估计', P.cyan, P.lightCyan],
    ['clip', '截断策略更新', P.green, P.cyan],
  ];
  for (const [i, [cue, name, c1, c2]] of parts.entries()) {
    const y = 200 + i * 130;
    const a = (0.3 + 0.7 * b.fade(cue, 0.8)) * stackA;
    accentFrame(g, [185, y, 420, 74], c1, c2, a, true);
    caption(g, name, 400, y + 37, 30, a, P.white);
    if (i < 3) {
      g.bezier([395, y + 78], [395, y + 98], [395, y + 106], [395, y + 124], P.gloss, {
        st: 2.2,
        a,
        arrow: true,
        main: false,
      });
    }
  }

  // Clean vertical separator
  line(g, 725, 195, 725, 695, P.axis, 1.5, 0.8, false, true);

  // Right: Tempting SFT shortcut with <GOOD> / <BAD> quality control tags (all above y = 700, clear of countdown at 960, 843!)
  for (const [i, tag] of ['<GOOD>', '<BAD>'].entries()) {
    const y = 225 + i * 114;
    const c1 = i ? P.coral : P.green;
    const c2 = i ? P.orange : P.cyan;
    const a = 0.18 + 0.82 * b.fade(i ? 'bad' : 'good', 0.85);
    g.gradRect([835, y, 210, 68], c1, c2, {
      dir: 'x',
      line: P.white,
      st: 1.5,
      a,
      main: true,
    });
    g.text(tag, 940, y + 34, 30, 'formula', {color: P.bg, font: 'mono', a, weight: 700});
    if (i) {
      g.tex(`\\textcolor{${P.coral}}{y_l}`, 1138, y + 34, 40, 'formula', {color: P.white, a});
    } else {
      g.tex(`\\textcolor{${P.green}}{y_w}`, 1138, y + 34, 40, 'formula', {color: P.white, a});
    }
    g.bezier([1195, y + 34], [1315, y + 34], [1330, 316], [1465, 316], c1, {
      st: 2.6,
      a,
      arrow: true,
      main: true,
    });
  }

  // Supervised SFT training node
  const sftA = 0.25 + 0.75 * tags;
  accentFrame(g, [1478, 266, 240, 100], P.blue, P.cyan, sftA, true);
  g.tex(`\\textcolor{${P.cyan}}{\\pi_{\\text{SFT}}}`, 1602, 316, 44, 'formula', {color: P.white, a: sftA});

  // Lower inference conditioning row: feed <GOOD> -> ? = RLHF
  const infA = 0.18 + 0.82 * infer;
  g.gradRect([835, 558, 210, 68], P.green, P.cyan, {
    dir: 'x',
    line: P.white,
    st: 1.5,
    a: infA,
    main: true,
  });
  g.text('<GOOD>', 940, 592, 30, 'formula', {color: P.bg, font: 'mono', a: infA, weight: 700});

  const qP0: Point = [1058, 592];
  const qC1: Point = [1195, 592];
  const qC2: Point = [1325, 592];
  const qP1: Point = [1464, 592];
  g.bezier(qP0, qC1, qC2, qP1, P.gold, {st: 3.4, a: infer, arrow: true, main: true});
  const [hx, hy] = evalBezier(qP0, qC1, qC2, qP1, infer);
  g.dot(hx, hy, 8.5, P.gold, Math.sin(Math.PI * infer), true, 7);

  g.bezier([1598, 376], [1598, 448], [1598, 480], [1598, 536], P.cyan, {
    st: 2.4,
    a: infer,
    arrow: true,
    main: true,
  });

  accentFrame(g, [1478, 542, 240, 100], P.gold, P.purple, 0.25 + 0.75 * ask, true);
  g.tex(`\\approx\\;\\text{RLHF}\\;?`, 1602, 592, 32, 'formula', {color: P.gold, a: 0.25 + 0.75 * ask});
  caption(g, '推理时标签条件化', 1245, 654, 24, infer, P.gloss);
};

export const pair: Painter = (g, b) => {
  const fail = b.fade('fail', 0.9);
  const cond = b.fade('condition', 0.9);
  const winner = b.fade('winner', 1.0);
  const filtered = b.fade('filtered', 1.2);
  const handoff = splitHandoff(b, 'dpo', 0.5, 0.55, 6);
  const remove = b.fade('remove', 1.5);
  const push = b.fade('push', 1.45);
  const pull = b.fade('pull', 1.45);

  // PHASE 1 (open -> dpo): Empirical benchmark shortfall of SFT shortcuts vs RLHF target
  const p1 = handoff.out;
  if (p1 > 0) {
    const left = 540;
    const rlhfX = 1560;
    const span = rlhfX - left;

    // RLHF target dashed vertical ceiling
    line(g, left, 210, left, 700, P.axis, 2, p1, false, true);
    line(g, rlhfX, 210, rlhfX, 700, P.purple, 3, p1, false, true, true);
    caption(g, '完整 RLHF 基准', rlhfX, 174, 28, p1, P.purple, 'center', 700);

    const rows: readonly [string, number, string, string, number, string][] = [
      ['GOOD / BAD 标签', 0.34 * Math.max(0.35, cond), P.coral, P.orange, 0.45 + 0.55 * cond, '远落后'],
      ['仅胜出回答 SFT', 0.5 * winner, P.orange, P.gold, 0.25 + 0.75 * winner, '丢掉负例信号'],
      ['奖励过滤模仿', 0.68 * filtered, P.blue, P.cyan, 0.25 + 0.75 * filtered, '仅走到半路'],
    ];

    for (const [i, [name, frac, c1, c2, rowA, note]] of rows.entries()) {
      const y = 262 + i * 148;
      const barW = Math.max(24, span * frac);
      caption(g, name, left - 28, y + 32, 28, p1 * rowA, P.white, 'right');
      g.gradRect([left, y, barW, 64], c1, c2, {
        dir: 'x',
        line: P.white,
        st: 1.4,
        a: p1 * rowA * 0.92,
        main: true,
      });
      // Shaded shortfall gap up to RLHF benchmark
      if (left + barW + 8 < rlhfX) {
        g.poly(
          [
            [left + barW, y + 8],
            [rlhfX, y + 8],
            [rlhfX, y + 56],
            [left + barW, y + 56],
          ],
          {fill: P.purple, fillAlpha: 0.08 * p1 * rowA, a: 1, main: false},
        );
      }
      caption(g, note, left + barW + 24, y + 32, 24, p1 * rowA * (i === 0 ? fail : 1), c1, 'left');
    }

    // Crisp coral strike across the tag shortcut on 'fail'
    if (fail > 0) {
      line(
        g,
        left - 280,
        326,
        mix(left - 280, left + span * 0.36, fail),
        mix(326, 248, fail),
        P.coral,
        4.5,
        p1 * fail,
        false,
        true,
      );
      caption(g, '行不通', 960, 772, 36, p1 * fail, P.coral, 'center', 700);
    }
  }

  // PHASE 2 (after dpo): Direct Preference Optimization eliminates RM & rollouts and uses both sides of a pair
  const p2 = handoff.in;
  if (p2 > 0) {
    // Outgoing discarded PPO components (RM + online rollouts) struck through smoothly on 'remove'
    const outA = p2 * (1 - 0.82 * remove);
    accentFrame(g, [1045, 138, 250, 72], P.purple, P.magenta, outA, false);
    caption(g, '独立奖励模型', 1174, 174, 24, outA, P.gloss);
    accentFrame(g, [1355, 138, 250, 72], P.blue, P.cyan, outA, false);
    caption(g, '在线自回归采样', 1484, 174, 24, outA, P.gloss);
    if (remove > 0) {
      line(
        g,
        1030,
        214,
        mix(1030, 1620, remove),
        mix(214, 134, remove),
        P.coral,
        3.5,
        p2 * remove * (1 - 0.55 * push),
        false,
        false,
      );
    }

    // Left: Preference pair (x, y_w, y_l)
    g.tex(`(x,\\; \\textcolor{${P.green}}{y_w},\\; \\textcolor{${P.coral}}{y_l})`, 385, 268, 44, 'formula', {
      color: P.white,
      a: p2,
    });

    const rowYs = [408, 608];
    for (const [i, ry] of rowYs.entries()) {
      const c1 = i ? P.coral : P.green;
      const c2 = i ? P.orange : P.cyan;
      accentFrame(g, [190, ry - 40, 390, 80], c1, c2, p2, true);
      if (i) {
        g.tex(`(x,\\; \\textcolor{${P.coral}}{y_l})`, 390, ry, 36, 'formula', {color: P.white, a: p2});
      } else {
        g.tex(`(x,\\; \\textcolor{${P.green}}{y_w})`, 390, ry, 36, 'formula', {color: P.white, a: p2});
      }
      g.bezier([588, ry], [690, ry], [715, 508], [795, 508], c1, {
        st: 3,
        a: p2,
        arrow: true,
        main: true,
      });
    }

    // Center live policy ring pi_theta (zero glass)
    ellipse(g, 875, 508, 68, 68, P.cyan, 3, p2, true);
    ellipse(g, 875, 508, 56, 56, P.blue, 1.5, p2 * 0.75, false);
    g.tex(`\\textcolor{${P.cyan}}{\\pi_\\theta}`, 875, 508, 44, 'formula', {color: P.white, a: p2});

    // Twin bezier streams to winner push / loser pull log-probability gauges
    g.bezier([948, 492], [1075, 445], [1145, 420], [1235, 420], P.green, {
      st: 3,
      a: p2,
      arrow: true,
      main: true,
    });
    g.bezier([948, 524], [1075, 575], [1285, 610], [1510, 610], P.coral, {
      st: 3,
      a: p2,
      arrow: true,
      main: true,
    });

    // Right: Push winner UP, Pull loser DOWN around neutral zero baseline y = 508
    const zeroY = 508;
    for (const [i, px] of [1315, 1595].entries()) {
      const c1 = i ? P.coral : P.green;
      const c2 = i ? P.orange : P.cyan;
      const t = i ? pull : push;
      const mag = 165 * t;

      line(g, px, 328, px, 688, P.axis, 1.4, p2 * 0.75, false, true);
      line(g, px - 68, zeroY, px + 68, zeroY, P.gloss, 2, p2 * 0.9, false, true);

      if (mag > 2) {
        const topY = i ? zeroY : zeroY - mag;
        g.gradRect([px - 28, topY, 56, mag], c1, c2, {
          dir: 'y',
          line: P.white,
          st: 1.4,
          a: p2 * (0.28 + 0.68 * t),
          main: true,
        });
      }

      const tipY = zeroY + (i ? mag : -mag);
      g.dot(px, tipY, 10, c1, p2 * (0.35 + 0.65 * t), true, 7);
      caption(g, i ? '压低落败概率' : '推高胜出概率', px, 294, 24, p2 * t, c1);
      if (i) {
        g.tex(`\\log \\pi_\\theta(\\textcolor{${P.coral}}{y_l} \\mid x)`, px, 742, 30, 'formula', {color: P.white, a: p2});
      } else {
        g.tex(`\\log \\pi_\\theta(\\textcolor{${P.green}}{y_w} \\mid x)`, px, 742, 30, 'formula', {color: P.white, a: p2});
      }
    }

    g.text('DPO (Rafailov et al., 2023)', 1730, 832, 20, 'source', {
      color: P.gloss,
      align: 'right',
      a: p2,
    });
  }
};
