import {texWithGloss} from '../../instruments';
import {
  P,
  caption,
  clamp,
  gradBar,
  heroDot,
  mix,
  node,
  number,
  panelGrad,
  person,
  ring,
  sourceNote,
  subtleCamera,
  tick,
  type Point,
  type Scene,
} from './geometry';

export const experts: Scene = (g, b) => {
  subtleCamera(g, b, 1.012);
  const paper = b.fade('paper', 0.9);
  const sample = b.fade('sample', 0.8);
  const fmt = b.fade('formatting', 0.8);
  const pos = b.fade('positive', 1.0);
  const inc = b.fade('inconsistency', 0.8);
  const neg = b.fade('negative', 1.0);
  const fac = b.fade('factuality', 0.8);
  const miss = b.fade('miss', 1.1);
  const surf = b.fade('surface', 0.9);

  // Mathematical header (LaTeX formula paired with Chinese gloss, zero raw ASCII math).
  texWithGloss(
    g,
    '检出率差值',
    '\\Delta r = r_{\\text{crowd}} - r_{\\text{author}}',
    165,
    132,
    29,
    {align: 'left', glossColor: P.white, texColor: P.lightCyan, write: 1},
  );
  caption(g, '剔除拒答样本', 1765, 132, 24, 0.25 + 0.75 * sample, 'right', P.gloss);
  g.line([165, 178, 1765, 178], P.axis, 1.2, 0.7, false, true);

  // Diverging bar coordinate frame (pure dark 3B1B Cinema v3 stage).
  const originX = 1350;
  const unit = 44; // 1 percentage point = 44px; -16.2 -> 637, +3.1 -> 1486
  g.line([originX, 215, originX, 710], P.white, 2.2, 0.92, false, true);

  for (const t of [-20, -15, -10, -5, 0, 5]) {
    const gx = originX + t * unit;
    if (gx < 460 || gx > 1760) continue;
    if (t !== 0) g.line([gx, 222, gx, 705], P.axis, 1, 0.36, false, true, true);
    number(g, t > 0 ? `+${t}` : String(t), gx, 742, 23, 0.85, t === 0 ? P.white : P.gloss);
  }
  caption(g, '百分点 (pp)', 1745, 742, 22, 0.78, 'right', P.gloss);

  // Subtle side annotations showing positive vs negative interpretation.
  caption(g, '众包更敏感', originX + 18, 226, 22, 0.35 + 0.65 * surf, 'left', P.green);
  caption(g, '众包漏检更多', originX - 18, 226, 22, 0.35 + 0.65 * surf, 'right', P.coral);

  const rows = [
    {zh: '格式瑕疵', en: 'Formatting', d: 3.1, show: Math.max(0.35, fmt), grow: pos, c1: P.green, c2: P.lightCyan},
    {zh: '逻辑矛盾', en: 'Inconsistency', d: -10.6, show: Math.max(0.35, inc), grow: neg, c1: P.coral, c2: P.orange},
    {zh: '事实错误', en: 'Factuality', d: -16.2, show: Math.max(0.35, fac), grow: miss, c1: P.magenta, c2: P.coral},
  ] as const;

  rows.forEach((row, i) => {
    const y = 316 + i * 146;
    const endX = originX + row.d * unit * row.grow;
    caption(g, row.zh, 165, y - 14, 30, row.show, 'left', P.white);
    caption(g, row.en, 165, y + 24, 22, row.show * 0.75, 'left', P.gloss);

    const bx = Math.min(originX, endX);
    const bw = Math.abs(endX - originX);
    gradBar(g, [bx, y - 24, bw, 48], row.c1, row.c2, 0.92 * row.grow, 'x', P.white);

    const lbl = (row.d > 0 ? '+' : '') + row.d.toFixed(1) + ' pp';
    const lblX = row.d > 0 ? endX + 22 : endX - 22;
    number(g, lbl, lblX, y, 28, row.grow, row.d > 0 ? P.green : P.coral, row.d > 0 ? 'left' : 'right');

    if (i === 2) {
      heroDot(g, endX, y, 8, P.coral, row.grow, 7);
    }
  });

  // Bottom insight callout & source.
  caption(g, '紧盯表面排版，放过深层事实硬伤', 960, 804, 25, surf, 'center', P.gold);
  sourceNote(g, 'Human Feedback Is Not Gold Standard (Hosking et al., 2024)', 165, 848, 0.35 + 0.65 * paper, 'left');
};

const voterY = (i: number) => 205 + i * 116;

export const unanimous: Scene = (g, b) => {
  // CRITICAL: kind="question" -> leave (960, 831..843) radius 70px 100% clear!
  // All marks strictly stay in y <= 735.
  subtleCamera(g, b, 1.01);
  const panel = b.fade('panel', 0.9);
  const agree = b.fade('agreement', 0.8);
  const voteDur = Math.max(0.6, (b.row.cues.consensus - b.row.cues.vote) / 60);
  const votes = b.fade('vote', voteDur);
  const consensus = b.fade('consensus', 0.9);
  const hidden = b.fade('hidden', 0.9);
  const acc = b.fade('accuracy', 0.8);

  // Subtle column anchors (top clean row, y=118).
  caption(g, '同一条提示', 252, 118, 26, 0.85, 'center', P.gloss);
  caption(g, '标注团队', 595, 118, 26, 0.55 + 0.45 * panel, 'center', P.gloss);
  caption(g, '胜出回答', 1500, 118, 26, 0.85, 'center', P.gloss);
  g.line([165, 152, 1755, 152], P.axis, 1.2, 0.6, false, true);

  // Left: Prompt Node x.
  panelGrad(g, [165, 360, 174, 148], P.blue, P.cyan, P.cyan, 0.88, 'y', 0.22);
  g.tex('x', 252, 434, 56, 'formula', {color: P.white, write: 1});

  // Center-left: 5 Annotators + smooth Bezier fans.
  const winInX = 1260;
  const winY = 434;
  for (let i = 0; i < 5; i++) {
    const vy = voterY(i);
    g.bezier([339, 434], [435, 434], [465, vy], [558, vy], P.blue, {
      st: 2.0,
      a: 0.28 + 0.58 * panel,
      t: clamp(0.25 + 0.75 * panel),
      main: true,
    });
    person(g, 595, vy, P.cyan, 0.52 + 0.48 * panel, 1.0);
    tick(g, 650, vy - 20, P.green, votes, 0.9);

    // Smooth converging vote stream to winner y_1.
    g.bezier([636, vy], [860, vy], [1020, winY], [winInX, winY], P.green, {
      st: 2.5,
      a: 0.22 + 0.76 * votes,
      t: clamp(0.18 + 0.82 * votes),
      arrow: i === 2,
      main: true,
    });

    // Moving focal hero dots on top & bottom streams during convergence.
    if ((i === 0 || i === 4) && votes > 0.01) {
      const t = votes;
      const omt = 1 - t;
      const dx = omt ** 3 * 636 + 3 * omt ** 2 * t * 860 + 3 * omt * t ** 2 * 1020 + t ** 3 * winInX;
      const dy = omt ** 3 * vy + 3 * omt ** 2 * t * vy + 3 * omt * t ** 2 * winY + t ** 3 * winY;
      heroDot(g, dx, dy, 6.5, P.green, votes * (1 - consensus * 0.5), 6);
    }
  }

  // Upper-center circular agreement dial (cleanly above top green Bezier curve, zero overlap).
  const dialX = 1020;
  const dialY = 232;
  ring(g, dialX, dialY, 54, 54, P.axis, 2.2, 0.45 + 0.4 * agree, true);
  const arcSteps = Math.max(2, Math.round(48 * votes));
  if (votes > 0.01) {
    const arcPts: Point[] = Array.from({length: arcSteps + 1}, (_, k) => {
      const ang = -Math.PI / 2 + (k / 48) * Math.PI * 2;
      return [dialX + 54 * Math.cos(ang), dialY + 54 * Math.sin(ang)];
    });
    g.path(arcPts, P.gold, 4.0, 0.35 + 0.65 * agree, true);
  }
  number(g, Math.round(100 * votes) + '%', dialX, dialY, 31, 0.35 + 0.65 * agree, P.gold);
  caption(g, '评审一致率', dialX + 74, dialY, 24, 0.35 + 0.65 * agree, 'left', P.lightCyan);

  // Right: Unanimous Winner y_1 + Concealed True Accuracy Box (y <= 710, zero overlap with y=831 timer).
  panelGrad(g, [1285, 348, 445, 172], P.green, P.blue, P.green, 0.55 + 0.45 * votes, 'x', 0.22);
  g.tex('y_1', 1507, 424, 60, 'formula', {color: P.white, write: 1});
  caption(g, '全员选中同一回答', 1507, 486, 23, 0.3 + 0.7 * consensus, 'center', P.lightCyan);

  g.line([1507, 520, 1507, 566], P.gold, 2.2, 0.35 + 0.65 * hidden, true, true);
  panelGrad(g, [1285, 578, 445, 128], P.gold, P.orange, P.gold, 0.32 + 0.68 * hidden, 'x', 0.14);
  g.rect([1285, 578, 445, 128], P.gold, 2.2, 0.45 + 0.55 * hidden, true, true);
  caption(g, '真实准确率', 1325, 642, 28, 0.5 + 0.5 * hidden, 'left', P.white);
  g.tex('?', 1660, 642, 54, 'formula', {color: P.gold, a: 0.45 + 0.55 * acc, write: 1});
};

const tight: readonly [number, number][] = [[-7, -5], [6, -8], [1, 4], [-9, 9], [10, 8]];
const wide: readonly [number, number][] = [[-36, -26], [30, -31], [4, 5], [-21, 35], [39, 22]];

export const accuracy: Scene = (g, b) => {
  subtleCamera(g, b, 1.012);
  const zoom = b.fade('variance', 1.1);
  const bias = b.fade('bias', 1.1);
  const rubric = b.fade('rubric', 0.9);
  const search = b.fade('search', 1.0);
  const agree = b.fade('agreement', 0.9);
  const blind = b.fade('blind', 0.9);
  const proxy = b.fade('proxy', 1.2);

  // Left Half: 2x2 Bullseye Matrix (Variance vs. Bias).
  caption(g, '共同偏差', 435, 140, 26, 0.85, 'center', P.coral);
  caption(g, '靠近靶心', 755, 140, 26, 0.85, 'center', P.green);

  [0, 1].forEach((row) => {
    caption(g, row ? '分散' : '集中', 202, 316 + row * 276, 25, 0.88, 'center', P.lightCyan);
    [0, 1].forEach((col) => {
      const cx = 435 + col * 320;
      const cy = 316 + row * 276;
      const heroCell = row === 0 && col === 0;
      const a = heroCell ? 1 : 0.36 + 0.46 * zoom;

      // Translucent target disc + crisp concentric rings.
      g.dot(cx, cy, 98, col === 1 ? P.green : P.blue, a * 0.08, false);
      for (const r of [28, 62, 98]) ring(g, cx, cy, r, r, P.gloss, heroCell ? 1.8 : 1.3, a * 0.72, true);
      g.line([cx - 108, cy, cx + 108, cy], P.axis, 1, a * 0.65, false, true);
      g.line([cx, cy - 108, cx, cy + 108], P.axis, 1, a * 0.65, false, true);
      g.dot(cx, cy, 5.5, P.green, a, true);

      const shifts = row ? wide : tight;
      const bx = col === 0 ? -48 * bias : 0;
      const by = col === 0 ? -42 * bias : 0;

      if (heroCell) {
        // Coral bias displacement vector from true bullseye to unanimous cluster centroid.
        g.line([cx, cy, cx + bx, cy + by], P.coral, 2.6, bias, true, true);
        heroDot(g, cx + bx, cy + by, 7, P.coral, bias, 7);
      }

      shifts.forEach(([dx, dy], idx) => {
        const sx = cx + dx + bx;
        const sy = cy + dy + by;
        if (heroCell) {
          const q = b.fade('variance', 1.3);
          g.dot(mix(345 + idx * 44, sx, q), mix(248, sy, q), 4.6, P.gold, a, true);
        } else {
          g.dot(sx, sy, 4.6, col === 1 ? P.green : P.cyan, a, true);
        }
      });
    });
  });

  g.dot(475, 795, 6, P.green, 0.92, false);
  caption(g, '靶心代表真实正确性', 605, 795, 24, 0.88, 'center', P.gloss);

  // Center Divider.
  g.line([960, 145, 960, 815], P.axis, 1.3, 0.65, false, true);

  // Right Upper: Semi-Objective Rubric Compliance (segmented rails between cards, no strikethrough).
  panelGrad(g, [1015, 155, 755, 232], P.green, P.blue, P.green, 0.35 + 0.65 * rubric, 'x', 0.14);
  caption(g, '细则合规', 1052, 206, 30, 0.55 + 0.45 * rubric, 'left', P.white);
  caption(g, 'Google 前 3 页核查', 1735, 206, 23, rubric, 'right', P.lightCyan);
  for (const [x0, x1] of [[1055, 1089], [1181, 1324], [1416, 1559], [1651, 1730]] as const) {
    g.line([x0, 310, x1, 310], P.green, 2.2, 0.35 + 0.65 * rubric, false, true);
  }

  for (let i = 0; i < 3; i++) {
    const cx = 1135 + i * 235;
    panelGrad(g, [cx - 46, 268, 92, 82], P.green, P.cyan, P.green, 0.25 + 0.75 * search, 'y', 0.22);
    number(g, '#' + (i + 1), cx - 18, 309, 24, 0.35 + 0.65 * search, P.white);
    tick(g, cx + 18, 309, P.gold, search, 0.9);
  }

  // Right Lower: Inter-Annotator Agreement + Hidden ChatGPT Proxy Funnel.
  caption(g, '评审一致率', 1025, 444, 30, 0.55 + 0.45 * agree, 'left', P.white);
  caption(g, '同一盲区', 1765, 444, 24, blind, 'right', P.coral);
  g.line([1025, 514, 1765, 514], P.cyan, 2.2, 0.38 + 0.62 * agree, false, true);

  for (let i = 0; i < 5; i++) {
    const nx = 1095 + i * 150;
    node(g, nx, 514, 8.5, P.cyan, 0.45 + 0.55 * agree);
    g.bezier([nx, 526], [nx, 598], [1395, 598], [1395, 658], P.purple, {
      st: 2.5,
      a: 0.2 + 0.8 * proxy,
      t: clamp(0.15 + 0.85 * proxy),
      arrow: i === 2,
      main: true,
    });
  }
  // Focal hero dot #2 racing down the center proxy pipe into ChatGPT.
  heroDot(g, 1395, mix(526, 658, proxy), 7, P.purple, proxy, 7);

  panelGrad(g, [1175, 666, 440, 108], P.purple, P.magenta, P.purple, 0.25 + 0.75 * proxy, 'x', 0.26);
  number(g, 'ChatGPT', 1395, 712, 34, proxy, P.white);
  caption(g, '复制同一份带偏见打分', 1395, 750, 21, proxy, 'center', P.lightCyan);
};
