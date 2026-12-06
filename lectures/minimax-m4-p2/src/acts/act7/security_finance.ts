// Act 7.3–7.6: Automated Cryptanalysis, Repo Auditing, Finance-Last-Exam & Actuarial Scale.
import {
  Clock,
  Stage,
  P,
  arc,
  bezPts,
  check,
  clamp,
  col,
  dial,
  ethicsRibbon,
  glassPanel,
  ink,
  intervals,
  lin,
  mix,
  ramp,
  sceneHeader,
  stream,
  tagPill,
  tex,
  trace,
  type XY,
} from './kit';

// ── 7.3 · automated_cryptanalysis_breakthroughs (frames=3243, stable=[1510, 2757]) ──
export function automatedCryptanalysisBreakthroughs(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 20);
  g.camera(mix(1, 1.012, lin(f, 0, b.row.frames)), 0, 0, [960, 460]);

  sceneHeader(g, 'Automated Cryptanalysis Breakthroughs · 自动化密码分析突破', '§6.6.2 · pp. 60–61', a0, P.gold, 56);

  // Mandatory Footnote 3 Responsible Disclosure banner
  const ethA = a0 * mix(0.65, 1, ramp(f, 220, 30));
  ethicsRibbon(
    g,
    'Footnote 3 · Internal Security Checkpoint · Responsible Disclosure · 内部安全检查点（未影响任何生产密码）',
    ethA,
    94,
  );

  // 2 x 4 Breakthrough Matrix (x=105..1815, 4 cols w=408 gap=26, 2 rows y=166..494 and y=522..850)
  const xs = [105, 539, 973, 1407] as const;
  const ys = [166, 520] as const;
  const cw = 408, ch = 326;

  // Card 1: COLM_0 (2 queries) — f=774..920
  {
    const x = xs[0], y = ys[0];
    const lit = ramp(f, 774, 34);
    const a = a0 * mix(0.35, 1, lit);
    glassPanel(g, [x, y, cw, ch], P.cyan, a, {fillAlpha: 0.28, glow: 8 * lit, topBar: true});
    // Use g.tex for COLM_0 subscript (writes smoothly at f=774..822, well before stableFrame 1510)
    tex(g, col(P.cyan, '\\text{COLM}_0'), x + 28, y + 40, 28, {
      align: 'left',
      a: ramp(f, 774, 24),
      write: ramp(f, 774, 48),
      glow: 6 * lit,
    });
    ink(g, 'AEAD Forgery', x + cw - 24, y + 40, 20, a * 0.85, P.gloss, 'right');

    // Visual: 2 crisp oracle query pulses striking the forgery target
    const qY = y + 134;
    for (let k = 0; k < 2; k++) {
      const qa = a * ramp(f, 830 + k * 28, 24);
      g.line([x + 38, qY - 18 + k * 36, x + 266, qY - 18 + k * 36], P.cyan, 2.5, qa, true, false, false, 6);
      ink(g, `Q${k + 1}`, x + 300, qY - 18 + k * 36, 20, qa, P.lightCyan, 'left', 'number');
    }
    ink(g, '2 queries', x + cw / 2, y + 234, 42, a * ramp(f, 860, 28), P.gold, 'center', 'number', 700);
    ink(g, '2 次查询伪造成功', x + cw / 2, y + 286, 20, a * 0.9, P.gloss);
  }

  // Card 2: SBC-VOLE (1 sig, 0.06 s, all 6 parameter sets) — f=978..1290
  {
    const x = xs[1], y = ys[0];
    const lit = ramp(f, 978, 34);
    const a = a0 * mix(0.32, 1, lit);
    glassPanel(g, [x, y, cw, ch], P.lightCyan, a, {fillAlpha: 0.28, glow: 8 * lit, topBar: true});
    ink(g, 'SBC-VOLE', x + 28, y + 40, 26, a, P.lightCyan, 'left', 'anchor', 700);
    ink(g, '1 Signature', x + cw - 24, y + 40, 20, a * 0.85, P.gloss, 'right');

    // 6-cell parameter-set interval bar lighting up cleanly
    const pFill = ramp(f, 1110, 96);
    intervals(g, [x + 32, y + 114, cw - 64, 34], 6, a, {
      c1: P.blue,
      c2: P.bg,
      hi1: P.lightCyan,
      hi2: P.gold,
      lit: (i) => clamp(pFill * 6 - i),
      glow: 8,
      main: false,
    });
    ink(g, 'All 6 param sets broken', x + cw / 2, y + 174, 20, a * ramp(f, 1212, 26), P.white);
    ink(g, '0.06 s', x + cw / 2, y + 234, 42, a * ramp(f, 1110, 28), P.gold, 'center', 'number', 700);
    ink(g, '单签名破全 6 参数集', x + cw / 2, y + 286, 20, a * 0.9, P.gloss);
  }

  // Card 3: NSA ARADI (8 rounds practical 2.4-16.0 s, 9-12 theory) — f=1344..1740
  {
    const x = xs[2], y = ys[0];
    const lit = ramp(f, 1344, 34);
    const a = a0 * mix(0.32, 1, lit);
    glassPanel(g, [x, y, cw, ch], P.orange, a, {fillAlpha: 0.28, glow: 8 * lit, topBar: true});
    ink(g, 'NSA ARADI', x + 28, y + 40, 26, a, P.orange, 'left', 'anchor', 700);
    ink(g, 'Single-Core', x + cw - 24, y + 40, 20, a * 0.85, P.gloss, 'right');

    // 12-round progress bar: rounds 1-8 solid bright orange, 9-12 translucent cyan theory
    const r8 = ramp(f, 1446, 60);
    const r12 = ramp(f, 1668, 54);
    intervals(g, [x + 32, y + 114, cw - 64, 34], 12, a, {
      c1: P.axis,
      c2: P.bg,
      hi1: P.orange,
      hi2: P.gold,
      lit: (i) => (i < 8 ? clamp(r8 * 8 - i) : 0.45 * clamp(r12 * 4 - (i - 8))),
      glow: 8,
      main: false,
    });
    ink(g, '2.4–16.0 s · 9–12r theory', x + cw / 2, y + 174, 20, a * ramp(f, 1506, 26), P.white, 'center', 'number');
    ink(g, '8-round', x + cw / 2, y + 234, 42, a * ramp(f, 1446, 28), P.orange, 'center', 'number', 700);
    ink(g, '单核破 8 轮 + 理论延伸', x + cw / 2, y + 286, 20, a * 0.9, P.gloss);
  }

  // Card 4: SHA-3 Candidates (Waterfall 0.045 s, Blender-256 0.73 s) — f=1824..2154
  {
    const x = xs[3], y = ys[0];
    const lit = ramp(f, 1824, 34);
    const a = a0 * mix(0.32, 1, lit);
    glassPanel(g, [x, y, cw, ch], P.pink, a, {fillAlpha: 0.28, glow: 8 * lit, topBar: true});
    ink(g, 'SHA-3 Collisions', x + 28, y + 40, 25, a, P.pink, 'left', 'anchor', 700);
    ink(g, 'First Practical', x + cw - 24, y + 40, 20, a * 0.85, P.gloss, 'right');

    // Dual colliding paths merging to a glowing collision spark
    const colT = ramp(f, 1866, 60);
    const topP = bezPts([x + 38, y + 108], [x + 140, y + 108], [x + 180, y + 142], [x + 258, y + 142], 20);
    const botP = bezPts([x + 38, y + 176], [x + 140, y + 176], [x + 180, y + 142], [x + 258, y + 142], 20);
    g.path(trace(topP, colT), P.pink, 2.4, a, false, false, 6);
    g.path(trace(botP, colT), P.magenta, 2.4, a, false, false, 6);
    g.dot(x + 258, y + 142, 8 * colT, P.gold, a * colT, false, 12 * colT);
    ink(g, 'H(x) = H(y)', x + 280, y + 142, 20, a * colT, P.gold, 'left', 'number');

    ink(g, '0.045 s / 0.73 s', x + cw / 2, y + 234, 34, a * ramp(f, 1908, 28), P.gold, 'center', 'number', 700);
    ink(g, 'Waterfall · Blender-256', x + cw / 2, y + 286, 20, a * 0.9, P.gloss);
  }

  // Card 5: LOCKER (42 PB -> 58 MB, <2 s, all 9 sets) — f=2256..2472
  {
    const x = xs[0], y = ys[1];
    const lit = ramp(f, 2256, 34);
    const a = a0 * mix(0.32, 1, lit);
    glassPanel(g, [x, y, cw, ch], P.gold, a, {fillAlpha: 0.30, glow: 10 * lit, topBar: true});
    ink(g, 'LOCKER', x + 28, y + 40, 26, a, P.gold, 'left', 'anchor', 700);
    ink(g, '<2 s · 9 sets', x + cw - 24, y + 40, 20, a * 0.9, P.lightCyan, 'right', 'number');

    // Dramatic zoomRibbon compression funnel (42 PB wide top -> 58 MB razor bottom)
    const comp = ramp(f, 2292, 60);
    g.zoomRibbon([x + 36, x + cw - 36, y + 96], [x + cw / 2 - 22, x + cw / 2 + 22, y + 178], P.gold, {
      fill2: P.orange,
      line: P.gold,
      st: 1.8,
      a: a * 0.9,
      fillAlpha: 0.32,
      t: comp,
      glow: 8 * comp,
      main: false,
    });
    ink(g, '42 PB → 58 MB', x + cw / 2, y + 234, 38, a * ramp(f, 2328, 28), P.gold, 'center', 'number', 700);
    ink(g, '内存压缩，全 9 参数集 <2 s 攻破', x + cw / 2, y + 286, 20, a * 0.9, P.gloss);
  }

  // Card 6: TII McEliece (94 Track-2, 55 first solves, 6,180x-43,400x) — f=2550..2856
  {
    const x = xs[1], y = ys[1];
    const lit = ramp(f, 2550, 34);
    const a = a0 * mix(0.32, 1, lit);
    glassPanel(g, [x, y, cw, ch], P.purple, a, {fillAlpha: 0.30, glow: 10 * lit, topBar: true});
    ink(g, 'TII McEliece', x + 28, y + 40, 26, a, P.purple, 'left', 'anchor', 700);
    ink(g, 'Track-2', x + cw - 24, y + 40, 20, a * 0.85, P.gloss, 'right');

    // Rising exponential speedup curve
    const sp = ramp(f, 2628, 84);
    const curve: XY[] = Array.from({length: 25}, (_, i) => {
      const u = i / 24;
      return [x + 42 + u * (cw - 84), y + 176 - 80 * (u ** 2.1)] as XY;
    });
    g.path(trace(curve, sp), P.purple, 3.2, a, false, false, 10 * sp);
    ink(g, '94 solved (55 first)', x + 42, y + 114, 21, a * ramp(f, 2550, 26), P.white, 'left', 'number');
    ink(g, '6,180×–43,400×', x + cw / 2, y + 234, 34, a * ramp(f, 2748, 28), P.gold, 'center', 'number', 700);
    ink(g, '大幅超越历史基线速度', x + cw / 2, y + 286, 20, a * 0.9, P.gloss);
  }

  // Card 7: HAWK (690x speedup, 30.9 min single-core) — f=2920..3024
  {
    const x = xs[2], y = ys[1];
    const lit = ramp(f, 2920, 34);
    const a = a0 * mix(0.32, 1, lit);
    glassPanel(g, [x, y, cw, ch], P.blue, a, {fillAlpha: 0.28, glow: 8 * lit, topBar: true});
    ink(g, 'HAWK', x + 28, y + 40, 26, a, P.blue, 'left', 'anchor', 700);
    ink(g, '30.9 min · 1-core', x + cw - 24, y + 40, 20, a * 0.85, P.gloss, 'right', 'number');

    // Speedup radial arc gauge
    const sw = ramp(f, 2946, 54);
    g.path(arc(x + cw / 2, y + 162, 54, Math.PI, 2 * Math.PI, 36), P.axis, 5, a * 0.55);
    g.path(arc(x + cw / 2, y + 162, 54, Math.PI, mix(Math.PI, 1.94 * Math.PI, sw), 36), P.cyan, 6.5, a, false, false, 10 * sw);
    ink(g, '690×', x + cw / 2, y + 234, 42, a * ramp(f, 2964, 28), P.cyan, 'center', 'number', 700);
    ink(g, '单核 30.9 min 提速 690×', x + cw / 2, y + 286, 20, a * 0.9, P.gloss);
  }

  // Card 8: 2 Tokareva Conjectures Disproved + Formalized in Lean 4 — f=3054..3220
  {
    const x = xs[3], y = ys[1];
    const lit = ramp(f, 3054, 34);
    const a = a0 * mix(0.32, 1, lit);
    glassPanel(g, [x, y, cw, ch], P.green, a, {fillAlpha: 0.34, glow: 12 * lit, topBar: true});
    ink(g, 'Tokareva', x + 28, y + 40, 26, a, P.green, 'left', 'anchor', 700);
    tagPill(g, [x + cw - 118, y + 22, 96, 32], 'Lean 4', P.green, a, {size: 20, textColor: P.green, glow: 8 * lit});

    // Emerald formal-proof emblem (circle + verified checkmark)
    const cx = x + cw / 2, cy = y + 138;
    g.path(arc(cx, cy, 40, 0, 2 * Math.PI, 44), P.green, 2.8, a, false, false, 10 * lit);
    check(g, cx, cy, 34, P.green, a * ramp(f, 3096, 30));

    ink(g, '2 Disproved', x + cw / 2, y + 234, 38, a * ramp(f, 3084, 28), P.green, 'center', 'number', 700);
    ink(g, '推翻两条猜想 + Lean 4 形式化', x + cw / 2, y + 286, 20, a * 0.92, P.white);
  }
}

// ── 7.4 · repo_auditing_risk_convergence (frames=2130, stable=[994, 1810]) ──
export function repoAuditingRiskConvergence(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 20);
  g.camera(mix(1, 1.014, lin(f, 0, b.row.frames)), 0, 0, [960, 460]);

  sceneHeader(g, 'Repository Auditing & Risk Convergence · 开源仓库风险收敛', '§6.6.3 · p. 61', a0, P.cyan, 56);

  // Mandatory Footnote 3 banner
  ethicsRibbon(g, 'Footnote 3 · Internal Security Checkpoint · 内部网络安全检查点（10 开源仓库 × 6 语言生态）', a0, 94);

  // Left-Center Panel: Risk-Convergence Funnel (x=105..1125, y=168..838)
  const leftA = a0 * mix(0.45, 1, ramp(f, 360, 30));
  glassPanel(g, [105, 168, 1020, 670], P.cyan, leftA * 0.85, {fillAlpha: 0.22, st: 1.6, topBar: true});
  ink(g, '10 Open-Source Repositories · 6 Language Ecosystems', 615, 208, 24, leftA, P.white, 'center', 'anchor', 700);

  // 10 repository nodes grouped into 6 colored ecosystem clusters along y=268
  const ecoColors = [P.cyan, P.cyan, P.blue, P.blue, P.green, P.green, P.gold, P.orange, P.purple, P.pink] as const;
  const repoAct = ramp(f, 480, 56);
  for (let i = 0; i < 10; i++) {
    const rx = mix(195, 1035, i / 9);
    const ra = a0 * mix(0.35, 1, clamp(repoAct * 10 - i));
    g.dot(rx, 268, 11, ecoColors[i], ra, false, 8 * repoAct);
    g.dot(rx, 268, 4.5, P.white, ra);
    // Faint converging feed lines downward
    const targetX = i < 4 ? 375 : 855;
    g.bezier([rx, 282], [rx, 330], [targetX, 316], [targetX, 358], ecoColors[i], {st: 1.5, a: ra * 0.55});
  }

  // Twin Input Chambers (y=360..478): 198 Historical CVEs (left) + 358 Newly Confirmed (right)
  const cveA = a0 * mix(0.35, 1, ramp(f, 738, 32));
  glassPanel(g, [155, 360, 440, 118], P.blue, cveA, {fillAlpha: 0.34, glow: 8 * ramp(f, 738, 32), main: false});
  ink(g, '198', 240, 419, 44, cveA, P.lightCyan, 'center', 'number', 700);
  ink(g, 'Historical CVEs', 325, 398, 22, cveA, P.white, 'left', 'anchor', 700);
  ink(g, '历史已知 CVE', 325, 438, 20, cveA * 0.9, P.gloss, 'left');

  const newA = a0 * mix(0.35, 1, ramp(f, 888, 32));
  glassPanel(g, [635, 360, 440, 118], P.orange, newA, {fillAlpha: 0.34, glow: 10 * ramp(f, 888, 32), main: false});
  ink(g, '358', 720, 419, 44, newA, P.orange, 'center', 'number', 700);
  ink(g, 'Newly Confirmed', 805, 398, 22, newA, P.white, 'left', 'anchor', 700);
  ink(g, '24-Pass 扫描新确认', 805, 438, 20, newA * 0.9, P.gold, 'left');

  // Dual Luminous ZoomRibbons converging into the 556 Verified Chamber (y=478..582)
  const convT = ramp(f, 1116, 48);
  g.zoomRibbon([240, 510, 478], [460, 615, 582], P.blue, {
    fill2: P.gold,
    line: P.lightCyan,
    st: 1.8,
    a: a0 * mix(0.28, 0.95, convT),
    fillAlpha: 0.28,
    t: mix(0.35, 1, convT),
    main: false,
  });
  g.zoomRibbon([720, 990, 478], [615, 770, 582], P.orange, {
    fill2: P.gold,
    line: P.orange,
    st: 1.8,
    a: a0 * mix(0.28, 0.95, convT),
    fillAlpha: 0.28,
    t: mix(0.35, 1, convT),
    main: false,
  });

  // Converged Output Chamber (y=582..804)
  const totA = a0 * mix(0.32, 1, ramp(f, 1152, 34));
  glassPanel(g, [215, 582, 800, 222], P.gold, totA, {fillAlpha: 0.34, glow: 14 * convT, st: 2.2, main: false});
  ink(g, '556', 355, 676, 74, totA, P.gold, 'center', 'number', 700);
  ink(g, 'Verified Vulnerabilities', 505, 646, 28, totA, P.white, 'left', 'anchor', 700);
  ink(g, '实证复现真实安全缺陷', 505, 688, 22, totA * 0.92, P.gloss, 'left');
  // LaTeX summation equation (writes f=1140..1188, cleanly between stableFrames 994 and 1810!)
  const sumTex = `${col(P.lightCyan, '198')} + ${col(P.orange, '358')} = ${col(P.gold, '556')}`;
  tex(g, sumTex, 615, 756, 30, {
    a: ramp(f, 1140, 24),
    write: ramp(f, 1140, 48),
    glow: 6 * convT,
  });

  // Right Panel: Unguided Claude Code Audit Patch Rates (x=1165..1815, y=168..838)
  const rightA = a0 * mix(0.35, 1, ramp(f, 1340, 32));
  glassPanel(g, [1165, 168, 650, 670], P.green, rightA * 0.9, {fillAlpha: 0.24, st: 1.8, topBar: true});
  ink(g, 'Unguided Claude Code Audit', 1490, 208, 24, rightA, P.white, 'center', 'anchor', 700);
  ink(g, '无引导自主发现并生成补丁', 1490, 242, 20, rightA * 0.88, P.gloss);

  // Top Dial: Pass@1 > 48.2% (cx=1345, cy=405, r=86) + F_2 = 52.4% cleanly to the right
  const p1Lit = ramp(f, 1584, 54);
  dial(g, 1340, 408, 84, mix(0.1, 0.482, p1Lit), P.cyan, rightA, p1Lit, 1.0);
  ink(g, '>48.2%', 1340, 408, 30, rightA * mix(0.4, 1, p1Lit), P.cyan, 'center', 'number', 700);
  ink(g, 'Pass@1', 1500, 366, 30, rightA * mix(0.45, 1, p1Lit), P.white, 'left', 'anchor', 700);
  ink(g, '首次自主修补率', 1500, 408, 20, rightA * 0.88, P.gloss, 'left');
  // F_2 = 52.4% in crisp LaTeX (writes at f=1740..1788 -> finished BEFORE stableFrame 1810!)
  const f2A = ramp(f, 1740, 24);
  tex(g, `${col(P.gold, 'F_2')} = ${col(P.gold, '52.4\\%')}`, 1500, 456, 26, {
    align: 'left',
    a: f2A,
    write: ramp(f, 1740, 48),
    glow: 6 * f2A,
  });

  // Divider inside right panel
  g.line([1215, 534, 1765, 534], P.axis, 1.2, rightA * 0.5);

  // Bottom Dial: Pass@3 > 70.9% (cx=1340, cy=686, r=84)
  const p3Lit = ramp(f, 1930, 54);
  dial(g, 1340, 686, 84, mix(0.1, 0.709, p3Lit), P.green, rightA, p3Lit, 1.0);
  ink(g, '>70.9%', 1340, 686, 30, rightA * mix(0.4, 1, p3Lit), P.green, 'center', 'number', 700);
  ink(g, 'Pass@3', 1500, 646, 30, rightA * mix(0.45, 1, p3Lit), P.white, 'left', 'anchor', 700);
  ink(g, '三次迭代收敛补丁率', 1500, 688, 20, rightA * 0.88, P.gloss, 'left');
  tagPill(g, [1500, 720, 210, 38], '+22.7 pp Scaling', P.green, rightA * p3Lit, {
    size: 20,
    textColor: P.green,
    glow: 6 * p3Lit,
  });
}

// ── 7.5 · finance_last_exam_lbo_and_dd (frames=2726, stable=[1270, 2317]) ──
export function financeLastExamLboAndDd(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 20);
  g.camera(mix(1, 1.014, lin(f, 0, b.row.frames)), 0, 0, [960, 460]);

  sceneHeader(g, 'Finance-Last-Exam · 机构级金融交易实战', 'Open-Weight M4 · §6.6.4 · p. 62', a0, P.gold);

  const cols = [105, 689, 1273] as const;
  const cw = 542, y0 = 122, ch = 720;

  // Dossier 1: LBO Transaction (116 files / 7,877 pp -> 3,846 formulas, 957 links, 0 errors, <2 hrs)
  {
    const x = cols[0];
    const lit = ramp(f, 450, 34);
    const a = a0 * mix(0.42, 1, lit);
    glassPanel(g, [x, y0, cw, ch], P.gold, a, {fillAlpha: 0.28, glow: 10 * lit, topBar: true});
    ink(g, 'LBO Transaction', x + cw / 2, y0 + 38, 28, a, P.gold, 'center', 'anchor', 700);
    ink(g, 'LBO 交易金融建模', x + cw / 2, y0 + 74, 20, a * 0.9, P.gloss);

    // Raw Data Room Top Bar -> Funnel -> Structured Workbook
    glassPanel(g, [x + 28, y0 + 104, cw - 56, 68], P.blue, a, {fillAlpha: 0.30, main: false});
    ink(g, '116 files · 7,877 pages', x + cw / 2, y0 + 138, 24, a * ramp(f, 468, 26), P.white, 'center', 'number', 700);

    const funT = ramp(f, 756, 54);
    g.zoomRibbon([x + 68, x + cw - 68, y0 + 172], [x + 130, x + cw - 130, y0 + 234], P.gold, {
      fill2: P.blue,
      line: P.gold,
      st: 1.6,
      a: a * 0.85,
      fillAlpha: 0.24,
      t: mix(0.25, 1, funT),
      main: false,
    });
    ink(g, '158 LLM · 164 tool calls', x + cw / 2, y0 + 203, 20, a * funT, P.gold, 'center', 'number', 700);

    // Live formula spreadsheet mini-matrix (6x4 cells lighting up)
    const gx = x + 36, gy = y0 + 244, gw = cw - 72, gh = 78;
    const matLit = ramp(f, 1020, 80);
    g.rect([gx, gy, gw, gh], P.axis, 1.2, a * 0.7);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 6; c++) {
        const cellA = clamp(matLit * 18 - (r * 6 + c));
        const cwCell = gw / 6, chCell = gh / 3;
        g.gradRect([gx + c * cwCell + 2, gy + r * chCell + 2, cwCell - 4, chCell - 4], c === 5 ? P.gold : P.cyan, P.bg, {
          dir: 'y', a: a * 0.36 * cellA, line: c === 5 ? P.gold : P.blue, st: 0.9, main: false,
        });
      }
    }

    // Crisp key-value deliverables (generous 54px vertical rhythm)
    const metrics = [
      {y: y0 + 368, f0: 1128, val: '3,846', desc: 'Live Formulas (1,078 rows)', col: P.gold},
      {y: y0 + 432, f0: 1284, val: '957', desc: 'Cross-Sheet Links · 跨表链接', col: P.cyan},
      {y: y0 + 496, f0: 1410, val: '0 Errors', desc: '10/10 Integrity Checks Passed', col: P.green},
      {y: y0 + 560, f0: 1620, val: 'IC Deck', desc: '6 Charts · 8 Audited Tables', col: P.lightCyan},
    ] as const;
    metrics.forEach((m) => {
      const ma = a * mix(0.32, 1, ramp(f, m.f0, 26));
      ink(g, m.val, x + 38, m.y, 28, ma, m.col, 'left', 'number', 700);
      ink(g, m.desc, x + 190, m.y + 1, 20, ma, P.white, 'left');
    });

    // Bottom execution speed pill
    const spA = a * mix(0.35, 1, ramp(f, 1770, 28));
    tagPill(g, [x + 110, y0 + 626, cw - 220, 60], '<2 hrs · 总耗时', P.gold, spA, {
      size: 28,
      textColor: P.gold,
      glow: 12 * ramp(f, 1770, 28),
    });
  }

  // Dossier 2: IPO Due Diligence (150 files / 11,464 pp -> 45-page 12-sec 51-table, <1 hr)
  {
    const x = cols[1];
    const lit = ramp(f, 1878, 34);
    const a = a0 * mix(0.35, 1, lit);
    glassPanel(g, [x, y0, cw, ch], P.cyan, a, {fillAlpha: 0.28, glow: 10 * lit, topBar: true});
    ink(g, 'IPO Due Diligence', x + cw / 2, y0 + 38, 28, a, P.cyan, 'center', 'anchor', 700);
    ink(g, 'IPO 全量尽调报告', x + cw / 2, y0 + 74, 20, a * 0.9, P.gloss);

    glassPanel(g, [x + 28, y0 + 104, cw - 56, 68], P.blue, a, {fillAlpha: 0.30, main: false});
    ink(g, '150 files · 11,464 pages', x + cw / 2, y0 + 138, 24, a * ramp(f, 1878, 28), P.white, 'center', 'number', 700);

    const funT = ramp(f, 2070, 50);
    g.zoomRibbon([x + 68, x + cw - 68, y0 + 172], [x + 130, x + cw - 130, y0 + 234], P.cyan, {
      fill2: P.blue,
      line: P.cyan,
      st: 1.6,
      a: a * 0.85,
      fillAlpha: 0.24,
      t: mix(0.25, 1, funT),
      main: false,
    });
    ink(g, 'Structured Legal & Fin Audit', x + cw / 2, y0 + 203, 20, a * funT, P.lightCyan);

    // 12-section report interval stack
    const secFill = ramp(f, 2130, 72);
    intervals(g, [x + 36, y0 + 258, cw - 72, 46], 12, a, {
      c1: P.blue,
      c2: P.bg,
      hi1: P.cyan,
      hi2: P.lightCyan,
      lit: (i) => clamp(secFill * 12 - i),
      glow: 8,
      main: false,
    });
    ink(g, '12 Structured Sections · 12 章节完整架构', x + cw / 2, y0 + 328, 20, a * 0.9, P.gloss);

    const metrics = [
      {y: y0 + 398, f0: 2184, val: '45 Pages', desc: 'Executive Diligence Report', col: P.cyan},
      {y: y0 + 474, f0: 2220, val: '51 Tables', desc: 'Cross-Checked Financials', col: P.gold},
      {y: y0 + 550, f0: 2260, val: '11,464 pp', desc: 'Raw Prospectus & Filings', col: P.lightCyan},
    ] as const;
    metrics.forEach((m) => {
      const ma = a * mix(0.32, 1, ramp(f, m.f0, 26));
      ink(g, m.val, x + 38, m.y, 28, ma, m.col, 'left', 'number', 700);
      ink(g, m.desc, x + 216, m.y + 1, 20, ma, P.white, 'left');
    });

    const spA = a * mix(0.35, 1, ramp(f, 2298, 28));
    tagPill(g, [x + 110, y0 + 626, cw - 220, 60], '<1 hr · 总耗时', P.cyan, spA, {
      size: 28,
      textColor: P.cyan,
      glow: 12 * ramp(f, 2298, 28),
    });
  }

  // Dossier 3: Take-Private Analysis (587 files / 6,242 pp, <30 min)
  {
    const x = cols[2];
    const lit = ramp(f, 2394, 34);
    const a = a0 * mix(0.35, 1, lit);
    glassPanel(g, [x, y0, cw, ch], P.green, a, {fillAlpha: 0.28, glow: 10 * lit, topBar: true});
    ink(g, 'Take-Private Deal', x + cw / 2, y0 + 38, 28, a, P.green, 'center', 'anchor', 700);
    ink(g, '私有化交易深度分析', x + cw / 2, y0 + 74, 20, a * 0.9, P.gloss);

    glassPanel(g, [x + 28, y0 + 104, cw - 56, 68], P.blue, a, {fillAlpha: 0.30, main: false});
    ink(g, '587 files · 6,242 pages', x + cw / 2, y0 + 138, 24, a * ramp(f, 2394, 28), P.white, 'center', 'number', 700);

    const funT = ramp(f, 2500, 50);
    g.zoomRibbon([x + 68, x + cw - 68, y0 + 172], [x + 130, x + cw - 130, y0 + 234], P.green, {
      fill2: P.cyan,
      line: P.green,
      st: 1.6,
      a: a * 0.85,
      fillAlpha: 0.24,
      t: mix(0.25, 1, funT),
      main: false,
    });
    ink(g, 'High-Density Ingestion', x + cw / 2, y0 + 203, 20, a * funT, P.green);

    // 587-file dense ingestion dot matrix
    const dotLit = ramp(f, 2460, 84);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 18; c++) {
        const idx = r * 18 + c;
        const da = a * mix(0.25, 1, clamp(dotLit * 72 - idx));
        g.dot(x + 48 + c * 26.2, y0 + 258 + r * 19, 3.6, idx % 5 === 0 ? P.gold : P.green, da);
      }
    }

    const metrics = [
      {y: y0 + 398, f0: 2430, val: '587 Files', desc: 'Massive Unstructured Room', col: P.green},
      {y: y0 + 474, f0: 2510, val: '6,242 pp', desc: 'Full Deal Pack Synthesized', col: P.gold},
      {y: y0 + 550, f0: 2574, val: 'Verified', desc: 'End-to-End Valuation Model', col: P.cyan},
    ] as const;
    metrics.forEach((m) => {
      const ma = a * mix(0.32, 1, ramp(f, m.f0, 26));
      ink(g, m.val, x + 38, m.y, 28, ma, m.col, 'left', 'number', 700);
      ink(g, m.desc, x + 216, m.y + 1, 20, ma, P.white, 'left');
    });

    const spA = a * mix(0.35, 1, ramp(f, 2640, 28));
    tagPill(g, [x + 110, y0 + 626, cw - 220, 60], '<30 min · 总耗时', P.green, spA, {
      size: 28,
      textColor: P.green,
      glow: 12 * ramp(f, 2640, 28),
    });
  }
}

// ── 7.6 · actuarial_and_asset_mgmt_scale (frames=3370, stable=[1516, 2864]) ──
export function actuarialAndAssetMgmtScale(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 20);
  g.camera(mix(1, 1.012, lin(f, 0, b.row.frames)), 0, 0, [960, 460]);

  sceneHeader(g, 'Actuarial & Asset Management Scale · 精算清洗与基金风控', '§6.6.4 · pp. 62–63', a0, P.green);

  // Left Wide Panel: Canadian Commercial Auto Actuarial Hygiene (x=100..1195, y=120..842)
  const actA = a0 * mix(0.45, 1, ramp(f, 180, 32));
  glassPanel(g, [100, 120, 1095, 722], P.cyan, actA * 0.9, {fillAlpha: 0.22, st: 1.6, topBar: true});
  ink(g, 'Canadian Commercial Auto Actuarial · 商用车险精算清洗', 132, 158, 25, actA, P.white, 'left', 'anchor', 700);
  tagPill(g, [975, 138, 192, 36], '~3 hrs · 0 Errors', P.green, actA * ramp(f, 708, 30), {
    size: 20,
    textColor: P.green,
    glow: 6,
  });

  // Top Pipeline Flow: Raw 621,255 rows -> Hygiene Filter -> 25-Sheet Clean Workbook
  const rawA = a0 * mix(0.4, 1, ramp(f, 186, 30));
  glassPanel(g, [130, 198, 286, 138], P.blue, rawA, {fillAlpha: 0.34, main: false});
  ink(g, '621,255 rows', 273, 236, 28, rawA, P.white, 'center', 'number', 700);
  ink(g, 'CAD 485.5M', 273, 276, 24, rawA * ramp(f, 492, 26), P.gold, 'center', 'number', 700);
  ink(g, '原始精算数据包', 273, 312, 20, rawA * 0.88, P.gloss);

  // Clean Output Workbook Box
  const outA = a0 * mix(0.32, 1, ramp(f, 804, 34));
  glassPanel(g, [765, 198, 402, 138], P.green, outA, {fillAlpha: 0.34, glow: 10 * ramp(f, 1356, 30), main: false});
  ink(g, '25 sheets · 557,450 rows', 966, 232, 23, outA, P.white, 'center', 'number', 700);
  ink(g, '20,815 live formulas', 966, 268, 24, outA * ramp(f, 1068, 28), P.gold, 'center', 'number', 700);
  ink(g, '10,300 links · 0 errors', 966, 306, 21, outA * ramp(f, 1218, 28), P.green, 'center', 'number', 700);

  // Horizontal Filter Stream + Decoy/Dupe Ejection Branches (x=416..765)
  const mainLane = bezPts([416, 267], [530, 267], [650, 267], [765, 267], 24);
  g.path(mainLane, P.cyan, 3.2, actA * 0.9, false, false, 8);
  stream(g, f, 260, mainLane, 88, 3, P.cyan, actA * 0.95, 5);

  // Ejection branch 1: Strips 244,805 decoy rows (f=1452)
  const decA = a0 * mix(0.28, 1, ramp(f, 1452, 32));
  const decBranch = bezPts([540, 267], [540, 354], [470, 384], [412, 384], 20);
  g.path(trace(decBranch, ramp(f, 1452, 36)), P.coral, 2.4, decA, false, true);
  tagPill(g, [130, 360, 280, 48], '−244,805 Decoys · 剔除干扰', P.coral, decA, {size: 20, textColor: P.coral, glow: 6 * ramp(f, 1452, 32)});

  // Ejection branch 2: Deduplicates 49,559 entries (f=1656)
  const dupA = a0 * mix(0.28, 1, ramp(f, 1656, 32));
  const dupBranch = bezPts([640, 267], [640, 354], [710, 384], [765, 384], 20);
  g.path(trace(dupBranch, ramp(f, 1656, 36)), P.orange, 2.4, dupA, false, true);
  tagPill(g, [765, 360, 402, 48], '−49,559 Dupes · 对齐 CAD 430.7M', P.orange, dupA, {size: 20, textColor: P.orange, glow: 6 * ramp(f, 1656, 32)});

  // Bottom Dual Forensic Audit Sub-Cards (y=440..812, generous height 372)
  // Sub-card A: Avoids 3.9x Inflation Trap (x=130..635)
  {
    const lit = ramp(f, 1890, 34);
    const a = a0 * mix(0.32, 1, lit);
    glassPanel(g, [130, 442, 505, 370], P.orange, a, {fillAlpha: 0.26, glow: 8 * ramp(f, 2244, 30), main: false});
    ink(g, 'Inflation Trap Avoided · 避开虚增陷阱', 382, 480, 22, a, P.orange, 'center', 'anchor', 700);

    // Visual bar comparison: Naive 3.9x ghost bar vs Verified 1.0x CAD 430.7M bar
    const bX = 166, bMaxW = 428;
    const trapFill = ramp(f, 2244, 48);
    // Top bar: 3.9x naive inflation (dashed coral warning)
    ink(g, 'Naive Duped Total (3.9× trap)', bX, 534, 20, a * 0.9, P.coral, 'left');
    g.gradRect([bX, 554, bMaxW * mix(0.3, 1, trapFill), 38], P.coral, P.bg, {
      dir: 'x', a: a * 0.34, line: P.coral, st: 1.8, main: false,
    });
    ink(g, '3.9× Inflation', bX + bMaxW - 14, 573, 21, a * trapFill, P.white, 'right', 'number', 700);

    // Bottom bar: Reconciled CAD 430.7M (solid glowing green)
    const recFill = ramp(f, 1890, 48);
    ink(g, 'Deduplicated Reconciled (0.05% diff)', bX, 628, 20, a, P.green, 'left');
    g.gradRect([bX, 648, (bMaxW / 3.9) * mix(0.3, 1, recFill), 38], P.green, P.cyan, {
      dir: 'x', a: a * 0.42, line: P.green, st: 2, glow: 8 * recFill, main: false,
    });
    ink(g, 'CAD 430.7M', bX + bMaxW / 3.9 + 18, 667, 23, a * recFill, P.green, 'left', 'number', 700);

    ink(g, 'Reconciled within 0.05%', 382, 742, 26, a * ramp(f, 2094, 28), P.gold, 'center', 'number', 700);
    ink(g, '精准剔重，避开 3.9× 账面虚增', 382, 780, 20, a * 0.9, P.gloss);
  }

  // Sub-card B: Uncovers True 10.47% Commission vs 10.0% Decoy (x=662..1167)
  {
    const lit = ramp(f, 2400, 34);
    const a = a0 * mix(0.32, 1, lit);
    glassPanel(g, [662, 442, 505, 370], P.gold, a, {fillAlpha: 0.26, glow: 10 * lit, main: false});
    ink(g, 'True Commission Uncovered · 识破诱饵佣金', 914, 480, 22, a, P.gold, 'center', 'anchor', 700);

    // Precision ruler from 9.6% to 10.8%
    const rx0 = 708, rx1 = 1120, ry = 626;
    g.line([rx0, ry, rx1, ry], P.axis, 2.5, a * 0.85);
    const pos = (pct: number) => mix(rx0, rx1, (pct - 9.6) / 1.2);
    // Decoy marker at 10.0%
    const xDecoy = pos(10.0);
    g.line([xDecoy, ry - 26, xDecoy, ry + 18], P.coral, 2.2, a, false, false, true);
    g.dot(xDecoy, ry, 6, P.coral, a);
    ink(g, '10.0% Decoy', xDecoy, ry - 48, 21, a * ramp(f, 2604, 26), P.coral, 'center', 'number', 700);
    ink(g, '诱饵表面值', xDecoy, ry + 42, 19, a * 0.85, P.gloss, 'center', 'source');

    // True rate marker at 10.47%
    const xTrue = pos(10.47);
    const tLit = ramp(f, 2454, 36);
    g.line([xTrue, ry - 36, xTrue, ry + 20], P.green, 3, a * tLit, false, false, false, 8 * tLit);
    g.dot(xTrue, ry, 8.5, P.green, a * tLit, false, 10 * tLit);
    g.dot(xTrue, ry, 3.5, P.white, a * tLit);
    ink(g, '10.47% True', xTrue, ry - 58, 26, a * tLit, P.green, 'center', 'number', 700);
    ink(g, '真实佣金率', xTrue, ry + 42, 20, a * tLit, P.green);

    ink(g, '10.47% vs 10.0% decoy', 914, 742, 26, a * tLit, P.gold, 'center', 'number', 700);
    ink(g, '穿透文本表象核算出真实费率', 914, 780, 20, a * 0.9, P.gloss);
  }

  // Right Panel: Mutual Fund Attribution & Deleveraging Constraints (x=1225..1820, y=120..842)
  const mfLit = ramp(f, 2748, 34);
  const mfA = a0 * mix(0.34, 1, mfLit);
  glassPanel(g, [1225, 120, 595, 722], P.purple, mfA, {fillAlpha: 0.24, glow: 10 * mfLit, topBar: true});
  ink(g, 'Mutual Fund & Asset Mgmt', 1522, 158, 25, mfA, P.white, 'center', 'anchor', 700);
  ink(g, '共同基金归因与去杠杆风控', 1522, 192, 20, mfA * 0.9, P.gloss);

  // Top Mutual Fund Model Block (y=224..418)
  glassPanel(g, [1258, 224, 529, 184], P.cyan, mfA, {fillAlpha: 0.30, main: false});
  ink(g, '118 Sheets', 1390, 272, 34, mfA * ramp(f, 2844, 28), P.cyan, 'center', 'number', 700);
  ink(g, '18,100 Rows', 1650, 272, 34, mfA * ramp(f, 2880, 28), P.gold, 'center', 'number', 700);
  ink(g, 'Zero-Error Attribution Model', 1522, 326, 22, mfA * ramp(f, 2910, 28), P.white);
  intervals(g, [1292, 356, 460, 26], 10, mfA, {
    c1: P.blue,
    c2: P.bg,
    hi1: P.cyan,
    hi2: P.green,
    lit: (i) => clamp(ramp(f, 2844, 60) * 10 - i),
    glow: 6,
    main: false,
  });

  // Bottom Liquidity & Equity Constraint Gauges (y=442..812)
  const dlLit = ramp(f, 3000, 34);
  const dlA = mfA * mix(0.42, 1, dlLit);
  glassPanel(g, [1258, 442, 529, 370], P.green, dlA, {fillAlpha: 0.26, main: false});
  ink(g, '13-Page Deleveraging Plan · 去杠杆硬约束', 1522, 480, 22, dlA, P.green, 'center', 'anchor', 700);

  // Gauge 1: Equity Floor >= 65%
  const gx0 = 1294, gw = 456;
  const g1Y = 562;
  const f65 = ramp(f, 3150, 42);
  ink(g, 'Equity Floor · 权益底线 ≥ 65%', gx0, g1Y - 26, 21, dlA, P.white, 'left', 'anchor', 700);
  g.gradRect([gx0, g1Y, gw * 0.65, 34], P.coral, P.bg, {dir: 'x', a: dlA * 0.24, line: P.axis, st: 1.2, main: false});
  g.gradRect([gx0 + gw * 0.65, g1Y, gw * 0.35 * mix(0.3, 1, f65), 34], P.green, P.cyan, {
    dir: 'x', a: dlA * 0.42, line: P.green, st: 1.8, glow: 8 * f65, main: false,
  });
  const x65 = gx0 + gw * 0.65;
  g.line([x65, g1Y - 8, x65, g1Y + 42], P.gold, 3, dlA * f65, false, false, false, 8);
  ink(g, '65% Floor', x65, g1Y + 62, 20, dlA * f65, P.gold, 'center', 'number', 700);

  // Gauge 2: Liquidity Cap <= 10% ADV
  const g2Y = 702;
  const f10 = ramp(f, 3240, 42);
  ink(g, 'Liquidity Cap · 流动性上限 ≤ 10% ADV', gx0, g2Y - 26, 21, dlA, P.white, 'left', 'anchor', 700);
  g.gradRect([gx0, g2Y, gw * 0.42 * mix(0.3, 1, f10), 34], P.cyan, P.green, {
    dir: 'x', a: dlA * 0.42, line: P.cyan, st: 1.8, glow: 8 * f10, main: false,
  });
  g.gradRect([gx0 + gw * 0.42, g2Y, gw * 0.58, 34], P.coral, P.bg, {dir: 'x', a: dlA * 0.22, line: P.axis, st: 1.2, main: false});
  const x10 = gx0 + gw * 0.42;
  g.line([x10, g2Y - 8, x10, g2Y + 42], P.gold, 3, dlA * f10, false, false, false, 8);
  ink(g, '10% ADV Cap', x10, g2Y + 62, 20, dlA * f10, P.gold, 'center', 'number', 700);
}
