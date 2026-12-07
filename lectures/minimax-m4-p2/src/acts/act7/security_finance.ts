// Scenes 3-6: Automated Cryptanalysis, Repo Auditing, Finance-Last-Exam & Actuarial Scale.
// Refined 3Blue1Brown Cinema: luminous adjacent-hue gradients on #000000, zero glow on rects/text, zero glass cards.
import {
  Clock,
  Stage,
  P,
  arrowHead,
  bezPts,
  check,
  clamp,
  col,
  cycle,
  fmt,
  footnote,
  gradBar,
  hairline,
  hash,
  heroPulse,
  ink,
  lin,
  mix,
  packet,
  pieGauge,
  ramp,
  spotlight,
  stream,
  surround,
  tex,
  vBrace,
  type XY,
} from './kit';

// ── Scene 3: automated_cryptanalysis_breakthroughs (frames=3156, stable=[1469, 2683]) ──
export function automatedCryptanalysisBreakthroughs(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 22);
  g.camera(mix(1, 1.01, lin(f, 0, b.row.frames)), 0, 0, [960, 460]);

  // Quiet thin centered footnote line at top (NOT a neon banner!)
  footnote(g, 'Footnote 3: Internal Cybersecurity Checkpoint — Responsible Disclosure (No Production Crypto Affected)', a0, 42);
  hairline(g, 280, 62, 1640, 62, a0 * 0.22);

  // Word-timed beats
  const tColm = ramp(f, 756, 28);
  const tSbc = ramp(f, 940, 28);
  const tAradi = ramp(f, 1344, 28);
  const tSha3 = ramp(f, 1836, 28);
  const tLocker = ramp(f, 2208, 34);
  const tMcEl = ramp(f, 2472, 28);
  const tHawk = ramp(f, 2840, 28);
  const tLean = ramp(f, 2970, 32);

  // Spotlight envelopes across the 8 milestones (1.0 when active, 0.24 when dimmed)
  const spColm = spotlight(tColm * (1 - tSbc) + tLean * 0.55, 0.24);
  const spSbc = spotlight(tSbc * (1 - tAradi) + tLean * 0.55, 0.24);
  const spAradi = spotlight(tAradi * (1 - tSha3) + tLean * 0.55, 0.24);
  const spSha3 = spotlight(tSha3 * (1 - tLocker) + tLean * 0.55, 0.24);
  const spLocker = spotlight(tLocker * (1 - tMcEl) + tLean * 0.65, 0.24);
  const spMcEl = spotlight(tMcEl * (1 - tHawk) + tLean * 0.65, 0.24);
  const spHawk = spotlight(tHawk * (1 - tLean) + tLean * 0.55, 0.24);
  const spLean = spotlight(tLean, 0.24);

  // ── Left Zone: Crisp Matte Horizontal Breakthrough Progression (x=80..990, >=30px margin to x=1020) ──
  const axisX = 250;
  hairline(g, axisX, 118, axisX, 820, a0 * 0.42, P.axis);

  const rows: {
    y: number;
    sp: number;
    t: number;
    color: string;
    grad1: string;
    grad2: string;
    barW: number;
    label?: string;
    texLabel?: string;
    metric: string;
    sub: string;
  }[] = [
    {
      y: 162,
      sp: spColm,
      t: tColm,
      color: P.cyan,
      grad1: P.blue,
      grad2: P.lightCyan,
      barW: 145,
      texLabel: '\\mathrm{COLM}_0',
      metric: '2 queries',
      sub: 'Forgery (2 次查询伪造)',
    },
    {
      y: 276,
      sp: spSbc,
      t: tSbc,
      color: P.blue,
      grad1: P.blue,
      grad2: P.cyan,
      barW: 205,
      label: 'SBC-VOLE',
      metric: '0.06 s, 1 sig',
      sub: 'All 6 parameter sets',
    },
    {
      y: 390,
      sp: spAradi,
      t: tAradi,
      color: P.purple,
      grad1: P.purple,
      grad2: P.magenta,
      barW: 265,
      label: 'NSA ARADI',
      metric: '8-round, 2.4–16.0 s',
      sub: 'Single-core (9–12 theory)',
    },
    {
      y: 504,
      sp: spSha3,
      t: tSha3,
      color: P.orange,
      grad1: P.coral,
      grad2: P.orange,
      barW: 320,
      label: 'SHA-3',
      metric: '0.045 s / 0.73 s',
      sub: 'Waterfall / Blender-256',
    },
    {
      y: 618,
      sp: spMcEl,
      t: tMcEl,
      color: P.gold,
      grad1: P.orange,
      grad2: P.gold,
      barW: 395,
      label: 'TII McEliece',
      metric: '94 Track-2 (6,180×–43,400×)',
      sub: '55 first solves (首破 55 题)',
    },
    {
      y: 732,
      sp: spHawk,
      t: tHawk,
      color: P.magenta,
      grad1: P.purple,
      grad2: P.magenta,
      barW: 345,
      label: 'HAWK',
      metric: '690× speedup',
      sub: '30.9 min single-core',
    },
  ];

  for (const r of rows) {
    const a = a0 * r.sp;
    const wNow = r.barW * mix(0.28, 1, r.t);
    if (r.texLabel) {
      tex(g, r.texLabel, axisX - 20, r.y + 12, 24, {a, color: r.color, align: 'right'});
    } else if (r.label) {
      ink(g, r.label, axisX - 20, r.y + 12, 22, a, r.color, 'right', 'anchor', 700);
    }
    gradBar(g, [axisX, r.y - 6, wNow, 34], r.grad1, r.grad2, a * 0.9, {
      dir: 'x',
      line: P.white,
      st: 1.3,
      main: true,
    });
    ink(g, r.metric, axisX + wNow + 16, r.y + 11, 21, a, P.white, 'left', 'number', 700);
    ink(g, r.sub, axisX + 10, r.y + 48, 20, a * 0.78, P.gloss, 'left');
  }

  // Quiet vertical separator between left progression and right hero exhibits
  hairline(g, 1020, 118, 1020, 825, a0 * 0.22);

  // ── Top-Right Exhibit: LOCKER Dramatic Gradient Bar Collapse (42 PB -> 58 MB, <2 s) ──
  {
    const a = a0 * spLocker;
    const collapse = ramp(f, 2232, 90);
    const baseY = 472;
    const leftX = 1175;
    const rightX = 1525;
    const colW = 128;
    const hMax = 248;
    const hAfter = mix(hMax, 8, collapse);

    // Clean LaTeX collapse readout above
    tex(g, `\\text{LOCKER}:\\; ${col(P.coral, '42\\,\\text{PB}')} \\;\\longrightarrow\\; ${col(P.green, '58\\,\\text{MB}')}`, 1415, 148, 32, {
      a,
      write: 1,
    });
    hairline(g, 1105, baseY, 1735, baseY, a * 0.55, P.axis);

    // Before bar: 42 PB luminous coral -> orange gradient
    gradBar(g, [leftX, baseY - hMax, colW, hMax], P.coral, P.orange, a * 0.9, {
      dir: 'y',
      line: P.white,
      st: 1.35,
      main: true,
    });
    ink(g, '42 PB', leftX + colW / 2, baseY - hMax - 24, 22, a, P.coral, 'center', 'number', 700);

    // After bar: collapsing dramatically down to luminous green -> blue 58 MB sliver
    gradBar(g, [rightX, baseY - hAfter, colW, hAfter], P.green, P.blue, a * 0.94, {
      dir: 'y',
      line: P.white,
      st: 1.35,
      main: true,
    });
    ink(g, '58 MB', rightX + colW / 2, baseY - hAfter - 24, 22, a * mix(0.3, 1, collapse), P.green, 'center', 'number', 700);

    // Clean curved collapse arrow + 1 focal gold hero pulse gliding along the collapse trajectory
    const p0: XY = [leftX + colW + 18, baseY - hMax + 34];
    const p1: XY = [rightX - 18, baseY - hAfter - 16];
    const c1: XY = [1395, baseY - hMax + 24];
    const c2: XY = [1435, baseY - hAfter - 65];
    g.bezier(p0, c1, c2, p1, P.gold, {st: 2.2, a: a * mix(0.35, 1, collapse), t: mix(0.25, 1, collapse), arrow: true});
    if (collapse > 0.15) {
      packet(g, bezPts(p0, c1, c2, p1, 24), cycle(f, 84), P.gold, a * collapse * 0.95, 5, 6);
    }
    ink(g, '<2 s (9/9 sets)', 1415, baseY + 34, 21, a, P.gold, 'center', 'number', 700);
  }

  // ── Bottom-Right Exhibit: 2 Tokareva Bent-Function Conjectures in Lean 4 ──
  {
    const a = a0 * spLean;
    const gx = 1120;
    const gy = 605;
    const cell = 30;
    // Crisp 4x4 Walsh-Hadamard bent-function parity lattice directly on black
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const bit = ((r & c) + (r >> 1) + c) % 2 === 0;
        gradBar(
          g,
          [gx + c * (cell + 4), gy + r * (cell + 4), cell, cell],
          bit ? P.blue : P.blue,
          bit ? P.green : P.purple,
          a * (bit ? 0.9 : 0.28),
          {
            dir: 'x',
            line: P.white,
            st: 1.1,
            main: r === 0 || r === 3,
          },
        );
      }
    }
    const tx = 1315;
    check(g, tx + 16, gy + 24, 24, P.green, a);
    ink(g, 'Lean 4 Formalized', tx + 48, gy + 24, 24, a, P.green, 'left', 'anchor', 700);
    g.tex('f : \\mathbb{F}_2^n \\to \\mathbb{F}_2', tx + 8, gy + 74, 26, 'formula', {a, color: P.white, align: 'left'});
    ink(g, '2 Tokareva Conjectures Disproved', tx + 8, gy + 118, 20, a * 0.92, P.white, 'left');
    ink(g, '推翻 2 条猜想，形式化证明', tx + 8, gy + 148, 20, a * 0.78, P.gloss, 'left');
  }
}

// ── Scene 4: repo_auditing_risk_convergence (frames=2011, stable=[938, 1709]) ──
export function repoAuditingRiskConvergence(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 22);
  g.camera(mix(1, 1.01, lin(f, 0, b.row.frames)), 0, 0, [960, 460]);

  // Quiet footnote line
  footnote(g, 'Footnote 3: Internal Cybersecurity Checkpoint — 10 Open-Source Repositories, 6 Ecosystems', a0, 42);
  hairline(g, 340, 62, 1580, 62, a0 * 0.22);

  // Word-timed beats
  const tRepos = ramp(f, 444, 30);
  const tHist = ramp(f, 702, 32);
  const tNew = ramp(f, 846, 32);
  const tSweep = ramp(f, 996, 30);
  const tSum = ramp(f, 1056, 32);
  const tPass1 = ramp(f, 1494, 48);
  const tF2 = ramp(f, 1704, 30);
  const tPass3 = ramp(f, 1800, 52);

  // Centered LaTeX convergence equation (finishes at 702+52=754, well before stableFrame 938!)
  const sumLatex = `${col(P.blue, '198')} + ${col(P.cyan, '358')} = ${col(P.gold, '556')}\\;\\text{verified flaws}`;
  tex(g, sumLatex, 960, 114, 42, {a: a0 * mix(0.25, 1, tHist), write: ramp(f, 702, 52)});

  // Spotlight dimming between left funnel & right pie gauges
  const leftSpot = spotlight(1 - 0.55 * tPass1, 0.34);
  const rightSpot = spotlight(tPass1, 0.3);

  // ── Left Apparatus: Matte Risk Convergence Funnel (x=150..940, y=205..810) ──
  const fx = 545;
  const ecoColors = [P.cyan, P.blue, P.green, P.gold, P.purple, P.orange];
  // 10 repositories spanning 6 ecosystems along top arc
  for (let i = 0; i < 10; i++) {
    const rx = mix(190, 900, i / 9);
    const ry = 232;
    const ec = ecoColors[i % 6];
    const ra = a0 * mix(0.32, 1, tRepos) * leftSpot;
    g.dot(rx, ry, 7, ec, ra, true);
    g.dot(rx, ry, 2.5, P.white, ra);
    // Smooth converging Bezier path into the 24-pass funnel neck
    const targetX = mix(fx - 76, fx + 76, i / 9);
    const p0: XY = [rx, ry + 10];
    const p1: XY = [targetX, 420];
    const c1: XY = [rx, 330];
    const c2: XY = [targetX, 345];
    g.bezier(p0, c1, c2, p1, ec, {st: 1.4, a: ra * 0.55, t: mix(0.35, 1, tRepos), main: i === 0 || i === 9});
    if (tRepos > 0.2) {
      stream(g, f, 444 + i * 18, bezPts(p0, c1, c2, p1, 22), 110, 1, ec, ra * 0.85, 3.8);
    }
  }
  ink(g, '10 Open-Source Repos across 6 Ecosystems', fx, 194, 21, a0 * mix(0.35, 1, tRepos) * leftSpot, P.gloss);

  // Luminous dual-tone funnel neck (24-pass sweep)
  const funnelA = a0 * mix(0.35, 1, tSweep) * leftSpot;
  g.poly(
    [
      [fx - 135, 420],
      [fx + 135, 420],
      [fx + 62, 545],
      [fx - 62, 545],
    ],
    {fill: P.cyan, fill2: P.blue, line: P.lightCyan, st: 1.4, a: funnelA, fillAlpha: 0.28, main: true},
  );
  ink(g, '24-Pass Sweep', fx, 468, 21, funnelA, P.white, 'center', 'anchor', 700);
  ink(g, '24 轮深度扫描', fx, 498, 20, funnelA * 0.84, P.gloss);

  // Verified output luminous gradient stacked bars directly beneath funnel (198 + 358 = 556)
  const barX = 190;
  const barY = 626;
  const barW = 710;
  const barH = 58;
  const w198Full = barW * (198 / 556);
  const w358Full = barW * (358 / 556);
  const w198 = w198Full * mix(0.25, 1, tHist);
  const w358 = w358Full * mix(0.25, 1, tNew);

  g.line([fx, 545, fx, barY - 12], P.gold, 2, a0 * mix(0.3, 1, tSum) * leftSpot, true);
  if (tSum > 0.1) {
    packet(g, [[fx, 545], [fx, barY - 12]], cycle(f, 70), P.gold, a0 * tSum * leftSpot, 4.8, 6);
  }
  gradBar(g, [barX, barY, w198, barH], P.blue, P.lightCyan, a0 * mix(0.35, 1, tHist) * leftSpot * 0.92, {
    dir: 'x',
    line: P.white,
    st: 1.35,
    main: true,
  });
  gradBar(g, [barX + w198, barY, w358, barH], P.blue, P.green, a0 * mix(0.35, 1, tNew) * leftSpot * 0.92, {
    dir: 'x',
    line: P.white,
    st: 1.35,
    main: true,
  });

  // Thin 1.5px gold SurroundingRectangle locking in the 556 verified total
  surround(g, [barX - 8, barY - 8, barW + 16, barH + 16], P.gold, a0 * tSum * leftSpot * 0.9, 1.5);

  // Fixed full-segment centers keep >=170px separation at every frame (zero early-frame overlap)
  ink(g, '198 Historical CVEs', barX + w198Full * 0.5, barY + barH + 34, 20, a0 * mix(0.35, 1, tHist) * leftSpot, P.blue, 'center', 'number', 700);
  ink(g, '358 Newly Confirmed', barX + w198Full + w358Full * 0.5, barY + barH + 34, 20, a0 * mix(0.35, 1, tNew) * leftSpot, P.cyan, 'center', 'number', 700);
  ink(g, '556 实证漏洞收敛', fx, barY + barH + 74, 21, a0 * mix(0.3, 1, tSum) * leftSpot, P.gold);

  // Quiet vertical divider
  hairline(g, 1020, 195, 1020, 815, a0 * 0.22);

  // ── Right Apparatus: Two Minimalist 3B1B Pie-Arc Gauges (Pass@1 & Pass@3) ──
  const g1x = 1230;
  const g2x = 1600;
  const gy = 470;
  const gr = 114;

  // Gauge 1: >48.2% Pass@1 + F_2 = 52.4%
  const aG1 = a0 * rightSpot * spotlight(1 - 0.35 * tPass3, 0.55);
  const f1 = mix(0.08, 0.482, tPass1);
  pieGauge(g, g1x, gy, gr, f1, P.lightCyan, aG1, {fill2: P.blue, main: true});
  ink(g, 'Pass@1', g1x, gy - gr - 34, 24, aG1, P.white, 'center', 'anchor', 700);
  ink(g, '>48.2%', g1x, gy + gr + 42, 34, aG1, P.cyan, 'center', 'number', 700);
  g.tex(`F_2 = ${col(P.gold, '52.4\\%')}`, g1x, gy + gr + 94, 28, 'formula', {a: aG1 * mix(0.25, 1, tF2)});

  // Connecting arrow between Pass@1 and Pass@3 + 1 focal green hero pulse
  g.line([g1x + gr + 24, gy, g2x - gr - 24, gy], P.green, 2.2, a0 * rightSpot * mix(0.25, 1, tPass3), true);
  if (tPass3 > 0.15) {
    packet(
      g,
      [
        [g1x + gr + 24, gy],
        [g2x - gr - 24, gy],
      ],
      cycle(f, 76),
      P.green,
      a0 * rightSpot * tPass3,
      4.8,
      6,
    );
  }
  ink(g, '+22.7 pp', (g1x + g2x) / 2, gy - 24, 20, a0 * rightSpot * tPass3, P.green, 'center', 'number', 700);

  // Gauge 2: >70.9% Pass@3
  const aG2 = a0 * rightSpot * spotlight(tPass3, 0.32);
  const f2 = mix(0.08, 0.709, tPass3);
  pieGauge(g, g2x, gy, gr, f2, P.green, aG2, {fill2: P.blue, main: true});
  ink(g, 'Pass@3', g2x, gy - gr - 34, 24, aG2, P.white, 'center', 'anchor', 700);
  ink(g, '>70.9%', g2x, gy + gr + 42, 34, aG2, P.green, 'center', 'number', 700);

  ink(g, 'Unguided Claude Code', (g1x + g2x) / 2, 756, 21, a0 * rightSpot, P.white, 'center', 'anchor', 700);
  ink(g, '自主审计补丁', (g1x + g2x) / 2, 786, 20, a0 * rightSpot * 0.82, P.gloss);
}

// ── Scene 5: finance_last_exam_lbo_and_dd (frames=2626, stable=[1223, 2232]) ──
export function financeLastExamLboAndDd(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 22);
  g.camera(mix(1, 1.01, lin(f, 0, b.row.frames)), 0, 0, [960, 460]);

  // Clean centered equation floating on pure black (finishes at 186 << 1223)
  tex(
    g,
    `\\text{Finance-Last-Exam} \\;\\longrightarrow\\; ${col(P.green, '0\\;\\text{Formula Errors}')}`,
    960,
    88,
    38,
    {a: a0, write: ramp(f, 138, 48)},
  );

  // Word-timed gates
  const tLbo = ramp(f, 468, 36);
  const tCalls = ramp(f, 744, 32);
  const tWork = ramp(f, 972, 36);
  const tZero = ramp(f, 1362, 30);
  const tIc = ramp(f, 1560, 30);
  const tIpo = ramp(f, 1812, 36);
  const tTp = ramp(f, 2286, 36);

  // Spotlight dimming across the 3 proportional matte document-stack bars (1.0 active vs 0.24 dimmed)
  const spLbo = spotlight(tLbo * (1 - tIpo) + ramp(f, 2550, 30) * 0.7, 0.24);
  const spIpo = spotlight(tIpo * (1 - tTp) + ramp(f, 2550, 30) * 0.7, 0.24);
  const spTp = spotlight(tTp, 0.24);

  const baseY = 648;
  const maxH = 445;
  const maxPages = 11464;
  const barW = 248;

  // Crisp L-shaped proportional axes (horizontal baseline + quiet vertical page-scale axis)
  g.line([200, baseY, 1720, baseY], P.axis, 1.4, a0 * 0.55, false, true);
  g.line([200, baseY - maxH, 200, baseY], P.axis, 1.4, a0 * 0.48, false, true);
  // Subtle page-scale tick marks on left
  for (const pp of [5000, 10000]) {
    const ty = baseY - (pp / maxPages) * maxH;
    hairline(g, 200, ty, 1720, ty, a0 * 0.14, P.axis, true);
    ink(g, `${fmt(pp)} pp`, 186, ty, 18, a0 * 0.48, P.gloss, 'right', 'source');
  }

  const stacks = [
    {
      cx: 465,
      pages: 7877,
      files: 116,
      color: P.cyan,
      grad1: P.lightCyan,
      grad2: P.blue,
      sp: spLbo,
      grow: tLbo,
      title: 'LBO 杠杆交易',
      time: '<2 hrs',
      line1: '3,846 live formulas, 0 errors',
      line2: '1,078 rows, 957 links (10/10 checks)',
      extra: '158 model / 164 tool; IC: 6 charts, 8 tables',
    },
    {
      cx: 960,
      pages: 11464,
      files: 150,
      color: P.gold,
      grad1: P.gold,
      grad2: P.orange,
      sp: spIpo,
      grow: tIpo,
      title: 'IPO 尽调',
      time: '<1 hr',
      line1: '45-page, 12-section report',
      line2: '51 verified tables, 0 errors',
      extra: '',
    },
    {
      cx: 1455,
      pages: 6242,
      files: 587,
      color: P.green,
      grad1: P.green,
      grad2: P.blue,
      sp: spTp,
      grow: tTp,
      title: 'Take-Private 私有化',
      time: '<30 min',
      line1: '587 raw data-room files',
      line2: 'End-to-end transaction pack',
      extra: '',
    },
  ];

  // Gliding 1.5px gold SurroundingRectangle highlighting active transaction bar + 1 focal tracking pulse
  const barHs = stacks.map((st) => (st.pages / maxPages) * maxH * mix(0.28, 1, st.grow));
  const hiCx = mix(mix(stacks[0].cx, stacks[1].cx, tIpo), stacks[2].cx, tTp);
  const hiH = mix(mix(barHs[0], barHs[1], tIpo), barHs[2], tTp);
  const hiA = tLbo * (1 - ramp(f, 2550, 30));
  if (hiA > 0.01) {
    surround(g, [hiCx - barW / 2 - 10, baseY - hiH - 10, barW + 20, hiH + 20], P.gold, a0 * hiA * 0.78, 1.5);
    const sweepX = hiCx - barW / 2 + barW * cycle(f, 140);
    heroPulse(g, sweepX, baseY - hiH - 10, 4.6, P.gold, a0 * hiA * 0.92, 6);
  }

  for (const [idx, st] of stacks.entries()) {
    const a = a0 * st.sp;
    const targetH = (st.pages / maxPages) * maxH;
    const h = targetH * mix(0.28, 1, st.grow);
    const x = st.cx - barW / 2;
    const y = baseY - h;

    // Proportional luminous vertical gradient document-stack bar
    gradBar(g, [x, y, barW, h], st.grad1, st.grad2, a * 0.88, {
      dir: 'y',
      line: P.white,
      st: 1.4,
      main: true,
    });

    // Fine internal horizontal strata hairlines conveying stacked pages
    const strata = Math.max(4, Math.round(targetH / 34));
    for (let k = 1; k < strata; k++) {
      const sy = baseY - (h * k) / strata;
      hairline(g, x + 8, sy, x + barW - 8, sy, a * 0.25, P.white);
    }

    // Top proportional page count + time badge floating cleanly above bar
    ink(g, `${fmt(st.pages)} pp`, st.cx, y - 54, 30, a, st.color, 'center', 'number', 700);
    ink(g, `${st.files} files (${st.time})`, st.cx, y - 22, 20, a * 0.9, P.white, 'center', 'number');

    // Bottom floating metadata (zero boxed dossiers!)
    ink(g, st.title, st.cx, baseY + 38, 23, a, P.white, 'center', 'anchor', 700);
    ink(g, st.line1, st.cx, baseY + 74, 20, a * (idx === 0 ? mix(0.45, 1, tWork) : 0.95), st.color, 'center', 'number', 700);
    ink(g, st.line2, st.cx, baseY + 106, 20, a * 0.82, P.gloss);

    if (idx === 0) {
      const extraA = a * mix(0.2, 0.85, clamp(tCalls * 0.5 + tIc * 0.5));
      ink(g, st.extra, st.cx, baseY + 140, 20, extraA, P.gloss);
      if (tZero > 0.05) {
        check(g, x + barW - 22, y + 24, 18, P.bg, a * tZero);
      }
    }
  }
}

// ── Scene 6: actuarial_and_asset_mgmt_scale (frames=3221, stable=[1449, 2737]) ──
export function actuarialAndAssetMgmtScale(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 22);
  g.camera(mix(1, 1.01, lin(f, 0, b.row.frames)), 0, 0, [960, 460]);

  // Word-timed beats
  const tRaw = ramp(f, 180, 32);
  const tOut = ramp(f, 786, 32);
  const tDecoy = ramp(f, 1422, 34);
  const tDedup = ramp(f, 1626, 34);
  const tMatch = ramp(f, 1848, 34);
  const tComm = ramp(f, 2292, 34);
  const tFund = ramp(f, 2598, 36);
  const tFloor = ramp(f, 2994, 30);
  const tAdv = ramp(f, 3090, 30);

  // Spotlight between left actuarial sieve and right mutual-fund constraints
  const leftSpot = spotlight(1 - 0.62 * tFund, 0.32);
  const rightSpot = spotlight(tFund, 0.28);

  // ── Left-Center Hero: Living Matte Actuarial Data-Sieve (x=150..1230) ──
  const sx = 540;

  // Top intake slab: 621,255 rows, CAD 485.5M (~3 hrs)
  const inA = a0 * mix(0.4, 1, tRaw) * leftSpot;
  gradBar(g, [sx - 245, 118, 490, 56], P.blue, P.lightCyan, inA * 0.9, {dir: 'x', line: P.white, st: 1.35, main: true});
  ink(g, '621,255 rows, CAD 485.5M (~3 hrs)', sx, 146, 22, inA, P.white, 'center', 'number', 700);
  ink(g, '加拿大商用车险精算原始包', sx, 94, 20, inA * 0.82, P.gloss);

  // Continuous falling data particles pouring through the two sieve planes
  const particleCount = 18;
  for (let i = 0; i < particleCount; i++) {
    const u = cycle(f, 140 + (i % 5) * 14, hash(i, 2));
    const lane = i % 3; // 0 = decoy stripped at sieve 1, 1 = duplicate stripped at sieve 2, 2 = clean verified
    const px0 = sx + mix(-190, 190, hash(i, 9));
    let px = px0;
    let py = mix(178, 640, u);
    let colDot: string = P.cyan;
    if (lane === 0 && u > 0.32) {
      const d = (u - 0.32) / 0.68;
      px = mix(px0, 210, d);
      py = mix(326, 380, d);
      colDot = P.coral;
    } else if (lane === 1 && u > 0.58) {
      const d = (u - 0.58) / 0.42;
      px = mix(px0, 210, d);
      py = mix(466, 520, d);
      colDot = P.orange;
    } else if (lane === 2) {
      px = mix(px0, sx + (px0 - sx) * 0.55, u);
      colDot = P.green;
    }
    const env = clamp(u / 0.08) * clamp((1 - u) / 0.1) * a0 * leftSpot;
    g.dot(px, py, 3.6, colDot, env * 0.85);
  }
  // 1 focal verified-record pulse descending cleanly through the center of the sieve
  {
    const hu = cycle(f, 130, 0.4);
    const hEnv = clamp(hu / 0.08) * clamp((1 - hu) / 0.1) * a0 * leftSpot;
    heroPulse(g, sx, mix(182, 636, hu), 5, P.green, hEnv, 6);
  }

  // Sieve Plane 1: Strips 244,805 decoy rows
  const s1A = a0 * leftSpot * spotlight(tDecoy * (1 - 0.4 * tDedup) + tMatch * 0.4, 0.35);
  g.line([sx - 230, 326, sx + 215, 304], P.coral, 2.6, s1A, false, true, true);
  g.bezier([sx - 185, 326], [sx - 265, 336], [sx - 295, 355], [sx - 340, 376], P.coral, {
    st: 1.8,
    a: s1A * tDecoy,
    t: tDecoy,
    arrow: true,
  });
  ink(g, '−244,805 decoys', 150, 366, 21, s1A * mix(0.3, 1, tDecoy), P.coral, 'left', 'number', 700);
  ink(g, '剔除干扰项', 150, 396, 20, s1A * mix(0.25, 0.82, tDecoy), P.gloss, 'left');

  // Sieve Plane 2: Deduplicates 49,559 rows (avoid 3.9x inflation)
  const s2A = a0 * leftSpot * spotlight(tDedup * (1 - 0.35 * tComm) + tMatch * 0.4, 0.35);
  g.line([sx - 210, 466, sx + 195, 444], P.orange, 2.6, s2A, false, true, true);
  g.bezier([sx - 165, 466], [sx - 255, 478], [sx - 285, 496], [sx - 340, 516], P.orange, {
    st: 1.8,
    a: s2A * tDedup,
    t: tDedup,
    arrow: true,
  });
  ink(g, '−49,559 dupes', 150, 504, 21, s2A * mix(0.3, 1, tDedup), P.orange, 'left', 'number', 700);
  ink(g, '避开 3.9× 虚增陷阱', 150, 534, 20, s2A * mix(0.25, 0.85, tDedup), P.gloss, 'left');

  // Verified Output Basin: CAD 430.7M (Delta <= 0.05%) + 25 sheets, 557,450 rows, 20,815 formulas, 0 errors
  const outA = a0 * leftSpot * mix(0.35, 1, clamp(tOut * 0.6 + tMatch * 0.4));
  gradBar(g, [sx - 235, 644, 470, 62], P.green, P.lightCyan, outA * 0.92, {
    dir: 'y',
    line: P.white,
    st: 1.4,
    main: true,
  });
  ink(g, 'CAD 430.7M Verified (0 Errors)', sx, 675, 23, outA, P.bg, 'center', 'number', 700);
  tex(g, `\\Delta \\le ${col(P.gold, '0.05\\%')}`, sx, 738, 28, {a: a0 * leftSpot * mix(0.25, 1, tMatch)});
  ink(g, '25 sheets, 557,450 rows, 20,815 formulas, 10,300 links', sx, 784, 20, outA * 0.86, P.gloss);

  // Commission Reveal Bars floating cleanly right of sieve (x=920..1210, y=280..540)
  {
    const ca = a0 * leftSpot * spotlight(tComm, 0.28);
    const cBase = 532;
    const bw = 78;
    const hDec = 175;
    const hTrue = 183;
    hairline(g, 920, cBase, 1190, cBase, ca * 0.55, P.axis);
    // Decoy 10.0%
    gradBar(g, [946, cBase - hDec, bw, hDec], P.coral, P.orange, ca * 0.54, {
      dir: 'y',
      line: P.white,
      st: 1.15,
      main: false,
    });
    g.line([942, cBase - hDec + 12, 946 + bw + 4, cBase - 12], P.coral, 2.2, ca * tComm);
    ink(g, '10.0%', 946 + bw / 2, cBase - hDec - 22, 21, ca * 0.8, P.coral, 'center', 'number');
    ink(g, 'Decoy', 946 + bw / 2, cBase + 26, 20, ca * 0.72, P.gloss);
    // True 10.47%
    gradBar(g, [1068, cBase - hTrue, bw, hTrue], P.gold, P.orange, ca * 0.94, {
      dir: 'y',
      line: P.white,
      st: 1.4,
      main: true,
    });
    surround(g, [1062, cBase - hTrue - 6, bw + 12, hTrue + 12], P.gold, ca * tComm * 0.85, 1.5);
    ink(g, '10.47%', 1068 + bw / 2, cBase - hTrue - 22, 23, ca, P.gold, 'center', 'number', 700);
    ink(g, 'True 真实佣金', 1068 + bw / 2, cBase + 26, 20, ca, P.white);
  }

  // Quiet vertical separator before Mutual Fund constraints
  hairline(g, 1265, 120, 1265, 815, a0 * 0.22);

  // ── Right Minimalist Apparatus: Mutual Fund 65% Equity Floor & 10% ADV Cap ──
  {
    const ra = a0 * rightSpot;
    const rx = 1540;
    ink(g, 'Mutual Fund 共同基金', rx, 148, 24, ra, P.white, 'center', 'anchor', 700);
    ink(g, '118 sheets, 18,100 rows, 0 errors', rx, 184, 20, ra * 0.88, P.cyan, 'center', 'number');
    ink(g, '13-page deleveraging plan', rx, 216, 20, ra * 0.78, P.gloss);

    // 1) Equity Floor Gauge (vertical bar 0..100%, sharp 65% gold floor line)
    const eqX = 1410;
    const eqBase = 710;
    const eqH = 380;
    const eqW = 86;
    const floorY = eqBase - eqH * 0.65;
    const levelH = eqH * mix(0.66, 0.74, 0.5 + 0.5 * Math.sin(f * 0.025));

    hairline(g, eqX - 24, eqBase, eqX + eqW + 24, eqBase, ra * 0.55, P.axis);
    gradBar(g, [eqX, eqBase - levelH, eqW, levelH], P.green, P.blue, ra * 0.88, {
      dir: 'y',
      line: P.white,
      st: 1.35,
      main: true,
    });
    // Crisp 65% floor threshold line
    g.line([eqX - 28, floorY, eqX + eqW + 28, floorY], P.gold, 2.4, ra * mix(0.45, 1, tFloor), false, false, true);
    ink(g, '65% Floor', eqX + eqW / 2, floorY - 22, 21, ra * mix(0.45, 1, tFloor), P.gold, 'center', 'number', 700);
    ink(g, '权益底线', eqX + eqW / 2, eqBase + 34, 20, ra * 0.85, P.gloss);

    // 2) ADV Liquidity Cap Gauge (sharp <= 10% ADV ceiling)
    const advX = 1605;
    const capY = eqBase - eqH * 0.55; // scaled cleanly to show 10% cap margin
    const advH = eqH * 0.44 * mix(0.4, 1, tAdv);

    hairline(g, advX - 24, eqBase, advX + eqW + 24, eqBase, ra * 0.55, P.axis);
    gradBar(g, [advX, eqBase - advH, eqW, advH], P.lightCyan, P.blue, ra * 0.88, {
      dir: 'y',
      line: P.white,
      st: 1.35,
      main: true,
    });
    g.line([advX - 28, capY, advX + eqW + 28, capY], P.cyan, 2.4, ra * mix(0.45, 1, tAdv), false, false, true);
    tex(g, `\\le ${col(P.cyan, '10\\%\\;\\text{ADV}')}`, advX + eqW / 2, capY - 28, 22, {a: ra * mix(0.45, 1, tAdv)});
    ink(g, '流动性上限', advX + eqW / 2, eqBase + 34, 20, ra * 0.85, P.gloss);

    // Quiet brace unifying both regulatory constraints
    vBrace(g, 1742, capY, eqBase, 'right', P.gloss, ra * 0.55, 12);
    arrowHead(g, [eqX + eqW / 2, floorY - 6], 0, -1, P.gold, ra * tFloor * 0.85, 7);
  }
}
