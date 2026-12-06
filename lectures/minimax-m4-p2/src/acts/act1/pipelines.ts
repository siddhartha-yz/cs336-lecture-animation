// Act 1.4–1.7 · Cinema v3: Standard 4-station backbone + 3 targeted synthesis pipelines.
import {drawGrid3D, makeCam3D} from '../../cinema3d';
import {
  Clock,
  Stage,
  P,
  checkMark,
  clamp,
  crossMark,
  cycle,
  dial,
  dimTo,
  glassCard,
  hash,
  hCtl,
  header,
  hPath,
  ink,
  intervals,
  lin,
  mix,
  mono,
  packet,
  pill,
  plaque,
  ramp,
  type XY,
} from './kit';

// ── s04 · standard_pipeline_four_stages ─────────────────────────────────────
// Four-station horizontal luminous coding backbone: Curation -> Env & Signal -> Spec Synthesis -> Anti-Hack.
export function standardPipelineFourStages(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 36);
  g.camera(mix(1, 1.014, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  header(
    g,
    'Broad Coding Backbone · Four Disciplined Stations',
    '标准化编码主干流水线：精选、复跑、合成与防作弊封装',
    intro,
    P.cyan,
    {label: 'Fig 14 · Standard Backbone', color: P.cyan},
  );

  // Activation timings from word-timings
  const s1On = ramp(f, 350, 38);
  const s2On = ramp(f, 1310, 38);
  const s3On = ramp(f, 1980, 38);
  const s4On = ramp(f, 2300, 38);

  const f1 = ramp(f, 350, 32) * (1 - 0.28 * ramp(f, 1310, 32)) + 0.28 * ramp(f, 2560, 36);
  const f2 = ramp(f, 1310, 32) * (1 - 0.28 * ramp(f, 1980, 32)) + 0.28 * ramp(f, 2560, 36);
  const f3 = ramp(f, 1980, 32) * (1 - 0.28 * ramp(f, 2300, 32)) + 0.28 * ramp(f, 2560, 36);
  const f4 = ramp(f, 2300, 32);

  const W = 392,
    H = 544,
    Y = 186;
  const xs = [96, 540, 984, 1428];

  // Connectors between the 4 stations (x = 488->540, 932->984, 1376->1428)
  const connBeats = [1260, 1940, 2260];
  const connCols = [P.cyan, P.green, P.gold];
  for (let i = 0; i < 3; i++) {
    const a = mix(0.32, 0.96, ramp(f, connBeats[i], 36)) * intro;
    const xL = xs[i] + W + 4;
    const xR = xs[i + 1] - 4;
    const cy = Y + H * 0.48;
    g.line([xL, cy, xR, cy], connCols[i], 3.2, a, true, false, false, 10 * a);
    packet(
      g,
      [
        [xL, cy],
        [xR - 4, cy],
      ],
      cycle(f, 48, i * 0.33),
      connCols[i],
      a,
      5.5,
    );
  }

  // ── Station 01: Curation ──
  {
    const x = xs[0];
    const a = mix(0.55, 1, s1On) * intro;
    glassCard(g, [x, Y, W, H], P.cyan, a, {
      fillAlpha: mix(0.24, 0.4, f1),
      stripe: 'top',
      accent2: P.lightCyan,
      glow: 12 * f1,
    });
    pill(g, [x + 24, Y + 22, 194, 38], P.cyan, '01 · CURATION', a, {size: 20, fillAlpha: 0.42, useMono: true});
    ink(g, '多语仓库与随机路径', x + W / 2, Y + 86, 22, a, P.white, 'center', 'anchor', 700);

    // Multi-language repo lake tags
    const langs = ['Python', 'Rust', 'Go', 'C++', 'TS'];
    langs.forEach((lg, idx) => {
      const colIdx = idx % 3;
      const rowIdx = Math.floor(idx / 3);
      const px = x + 26 + colIdx * 116;
      const py = Y + 122 + rowIdx * 48;
      pill(g, [px, py, 104, 38], P.blue, lg, a, {size: 20, fillAlpha: 0.36, useMono: true});
    });

    // Smooth cross-fading Randomized Workspace Paths plate (zero hard cuts!)
    const pathBoxY = Y + 234;
    glassCard(g, [x + 24, pathBoxY, W - 48, 114], P.lightCyan, a, {
      fillAlpha: 0.28,
      stripe: 'left',
      glow: 8 * ramp(f, 800, 36),
      main: false,
    });
    ink(g, 'Randomized Workspace Paths', x + W / 2, pathBoxY + 26, 20, a, P.lightCyan, 'center', 'anchor', 700);
    ink(g, '随机工作区路径防过拟合', x + W / 2, pathBoxY + 54, 20, 0.92 * a, P.gloss);

    const paths = ['/srv/k7a/app', '/opt/w3q/src', '/var/m9x/repo'];
    const ph = cycle(f, 180, 0) * 3;
    paths.forEach((pStr, idx) => {
      // Smooth bell weight per path (never instantaneous jump)
      let dist = Math.abs(ph - (idx + 0.5));
      if (dist > 1.5) dist = 3 - dist;
      const wA = clamp(1 - dist * 1.45);
      if (wA > 0.01) {
        mono(g, pStr, x + W / 2, pathBoxY + 88, 20, a * wA, P.white, 'center', 700);
      }
    });

    // Clean split: Reference Patch vs Candidate Tests
    const splitA = ramp(f, 1120, 36);
    const sy = Y + 378;
    ink(g, 'Clean Patch / Test Split', x + W / 2, sy, 20, mix(0.55, 1, splitA) * a, P.white, 'center', 'anchor', 700);
    ink(g, '补丁与测试洁净分离', x + W / 2, sy + 28, 20, 0.92 * a, P.gloss);
    pill(g, [x + 24, sy + 52, 162, 48], P.green, 'Ref Patch', mix(0.55, 1, splitA) * a, {
      size: 20,
      fillAlpha: 0.4,
      useMono: true,
    });
    pill(g, [x + 206, sy + 52, 162, 48], P.gold, 'Tests', mix(0.55, 1, splitA) * a, {
      size: 20,
      fillAlpha: 0.4,
      useMono: true,
    });
  }

  // ── Station 02: Env & Signal ──
  {
    const x = xs[1];
    const a = mix(0.52, 1, s2On) * intro;
    glassCard(g, [x, Y, W, H], P.green, a, {
      fillAlpha: mix(0.24, 0.4, f2),
      stripe: 'top',
      accent2: P.cyan,
      glow: 12 * f2,
    });
    pill(g, [x + 24, Y + 22, 232, 38], P.green, '02 · ENV & SIGNAL', a, {size: 20, fillAlpha: 0.42, useMono: true});
    ink(g, '多沙箱复跑与信号提纯', x + W / 2, Y + 86, 22, a, P.white, 'center', 'anchor', 700);

    // 3 Repeated Sandbox bars
    const sbNames = ['Sandbox 1', 'Sandbox 2', 'Sandbox 3'];
    const sbLit = ramp(f, 1480, 44);
    sbNames.forEach((nm, j) => {
      const sy = Y + 126 + j * 64;
      mono(g, nm, x + 28, sy + 18, 20, a, P.gloss, 'left');
      const scanPos = cycle(f, 75, j * 0.25) * 6;
      intervals(g, [x + 152, sy + 4, 214, 30], 6, a, {
        c1: P.blue,
        c2: P.green,
        hi1: P.green,
        hi2: P.lightCyan,
        base: 0.3,
        lit: (idx) => clamp(1 - Math.abs(scanPos - (idx + 0.5)) * 0.9) * sbLit,
        glow: 8,
        main: false,
      });
    });

    // Flaky Test filter card
    const flakA = ramp(f, 1580, 36);
    const fy = Y + 330;
    glassCard(g, [x + 24, fy, W - 48, 62], P.coral, a * mix(0.55, 1, flakA), {
      fillAlpha: 0.36,
      stripe: 'left',
      glow: 8 * flakA,
      main: false,
    });
    crossMark(g, x + 56, fy + 31, 20, P.coral, a);
    ink(g, 'Flaky Tests Filtered', x + 84, fy + 20, 20, a, P.white, 'left', 'anchor', 700);
    ink(g, '剔除不稳定闪烁测试', x + 84, fy + 46, 20, 0.92 * a, P.gloss, 'left');

    // Deterministic F2P / M2P / P2P pills
    const sigY = Y + 420;
    ink(g, 'Deterministic Signals · 稳定信号', x + W / 2, sigY, 20, a, P.green, 'center', 'anchor', 700);
    const sigs: readonly [string, number][] = [
      ['F2P', 1740],
      ['M2P', 1790],
      ['P2P', 1860],
    ];
    sigs.forEach(([lbl, beat], idx) => {
      const hi = ramp(f, beat, 34);
      pill(g, [x + 24 + idx * 118, sigY + 28, 106, 52], P.green, lbl, mix(0.6, 1, hi) * a, {
        size: 22,
        fillAlpha: mix(0.3, 0.48, hi),
        glow: 12 * hi,
        useMono: true,
      });
    });
  }

  // ── Station 03: Spec Synthesis ──
  {
    const x = xs[2];
    const a = mix(0.52, 1, s3On) * intro;
    glassCard(g, [x, Y, W, H], P.gold, a, {
      fillAlpha: mix(0.24, 0.4, f3),
      stripe: 'top',
      accent2: P.orange,
      glow: 12 * f3,
    });
    pill(g, [x + 24, Y + 22, 248, 38], P.gold, '03 · SPEC SYNTHESIS', a, {size: 20, fillAlpha: 0.42, useMono: true});
    ink(g, '无剧透多语规范生成', x + W / 2, Y + 86, 22, a, P.white, 'center', 'anchor', 700);

    // Coverage-aligned spec box
    plaque(g, [x + 24, Y + 128, W - 48, 108], P.gold, 'Coverage-Aligned Spec', '严格对齐测试覆盖范围', a, {
      sizes: [22, 20],
      fillAlpha: 0.36,
      stripe: 'left',
      glow: 8 * f3,
      main: false,
    });

    // Leak-Free guarantee pill
    const leakA = ramp(f, 2110, 36);
    glassCard(g, [x + 24, Y + 260, W - 48, 66], P.green, a * mix(0.6, 1, leakA), {
      fillAlpha: 0.36,
      stripe: 'left',
      glow: 8 * leakA,
      main: false,
    });
    checkMark(g, x + 56, Y + 293, 20, P.green, a);
    ink(g, 'Zero Solution Leakage', x + 84, Y + 281, 20, a, P.white, 'left', 'anchor', 700);
    ink(g, '严禁向题面剧透答案', x + 84, Y + 308, 20, 0.92 * a, P.gloss, 'left');

    // Multilingual & Style Variant forks
    const varA = ramp(f, 2150, 36);
    ink(g, 'Multilingual & Style Variants', x + W / 2, Y + 368, 20, a, P.white, 'center', 'anchor', 700);
    ink(g, '多语言与多风格变体扩充', x + W / 2, Y + 398, 20, 0.92 * a, P.gloss);
    const vars: readonly [string, string][] = [
      ['EN', P.cyan],
      ['中文', P.gold],
      ['Style+', P.purple],
    ];
    vars.forEach(([v, c], idx) => {
      pill(g, [x + 24 + idx * 118, Y + 432, 106, 52], c, v, mix(0.6, 1, varA) * a, {
        size: 21,
        fillAlpha: 0.4,
        glow: 8 * varA,
      });
    });
  }

  // ── Station 04: Anti-Hack Packaging ──
  {
    const x = xs[3];
    const a = mix(0.52, 1, s4On) * intro;
    glassCard(g, [x, Y, W, H], P.coral, a, {
      fillAlpha: mix(0.24, 0.4, f4),
      stripe: 'top',
      accent2: P.orange,
      glow: 12 * f4,
    });
    pill(g, [x + 24, Y + 22, 216, 38], P.coral, '04 · ANTI-HACK', a, {size: 20, fillAlpha: 0.42, useMono: true});
    ink(g, '脱敏打包与双容器判分', x + W / 2, Y + 86, 22, a, P.white, 'center', 'anchor', 700);

    // Git history sanitization timeline
    const gitA = ramp(f, 2430, 36);
    const gy = Y + 132;
    glassCard(g, [x + 24, gy, W - 48, 152], P.orange, a, {fillAlpha: 0.28, stripe: 'left', main: false});
    ink(g, 'Git History Sanitization', x + W / 2, gy + 26, 20, a, P.white, 'center', 'anchor', 700);
    ink(g, '剪碎未来提交记录防泄露', x + W / 2, gy + 54, 20, 0.92 * a, P.gloss);
    const lineY = gy + 104;
    g.line([x + 56, lineY, x + 206, lineY], P.green, 3, a);
    g.dot(x + 70, lineY, 7, P.green, a);
    g.dot(x + 132, lineY, 7, P.green, a);
    g.dot(x + 194, lineY, 8, P.cyan, a, false, 8);
    // Shear wall
    g.line([x + 228, lineY - 26, x + 228, lineY + 26], P.coral, 3.2, a, false, false, true, 10 * gitA);
    // Sheared future commits
    g.line([x + 248, lineY, x + 332, lineY], P.axis, 2, 0.65 * a, false, false, true);
    crossMark(g, x + 286, lineY, 22, P.coral, mix(0.55, 1, gitA) * a);
    mono(g, 'base', x + 194, lineY + 26, 20, a, P.cyan);
    mono(g, 'future', x + 296, lineY + 26, 20, a, P.coral);

    // Dual-Container Grading wall
    const dualA = ramp(f, 2560, 36);
    const dy = Y + 312;
    ink(g, 'Isolated Dual Containers', x + W / 2, dy, 20, a, P.white, 'center', 'anchor', 700);
    ink(g, '策略与判分双容器硬隔离', x + W / 2, dy + 28, 20, 0.92 * a, P.gloss);
    plaque(g, [x + 24, dy + 54, 158, 118], P.cyan, 'Policy', '采样容器', mix(0.6, 1, dualA) * a, {
      sizes: [21, 20],
      fillAlpha: 0.36,
      main: false,
    });
    g.line([x + 196, dy + 52, x + 196, dy + 176], P.coral, 3.2, a, false, false, true, 10 * dualA);
    plaque(g, [x + 210, dy + 54, 158, 118], P.coral, 'Grader', '判分容器', mix(0.6, 1, dualA) * a, {
      sizes: [21, 20],
      fillAlpha: 0.36,
      main: false,
    });
  }

  // Bottom progress rail (y = 776..842)
  const prog = lin(f, 350, 2250);
  g.rect([96, 774, 1728, 12], P.axis, 1.2, 0.65 * intro);
  g.gradRect([96, 774, Math.max(24, 1728 * prog), 12], P.cyan, P.coral, {
    a: 0.9 * intro,
    line: P.white,
    st: 0,
    glow: 10,
    main: false,
  });
  ink(g, 'Broad Coding Backbone · 宽池编码能力四站式主干基石', 960, 824, 22, intro, P.gloss);
}

// ── s05 · targeted_pipeline_weak_category ───────────────────────────────────
// Policy capability heatmap exposing weak taxonomies & rare languages -> orange laser query into Repo Lake.
export function targetedWeakCategory(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 36);
  g.camera(mix(1, 1.015, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  header(
    g,
    'Targeted Pipeline 1 · Weak-Category Synthesis',
    '靶向管线 1：能力热图巡检短板，定向回捞稀缺代码库',
    intro,
    P.orange,
    {label: 'Targeted 1 / 3 · Weak-Category', color: P.orange},
  );

  // Left: Policy Capability Heatmap Matrix (x = 96..1016, y = 178..768)
  const mx = 96,
    my = 178,
    mw = 920,
    mh = 588;
  glassCard(g, [mx, my, mw, mh], P.blue, intro, {fillAlpha: 0.16, stripe: 'top', accent2: P.orange, glow: 6});
  ink(g, 'Policy Accuracy Heatmap · 策略能力热图巡检', mx + mw / 2, my + 36, 24, intro, P.white, 'center', 'anchor', 700);

  const cols = ['Python', 'TS', 'Go', 'Rust', 'Rare'];
  const rows: readonly {en: string; zh: string; beat: number; vals: readonly number[]}[] = [
    {en: 'Refactoring', zh: '多文件重构', beat: 1430, vals: [78, 72, 41, 36, 33]},
    {en: 'Perf Opt', zh: '性能优化', beat: 1515, vals: [74, 68, 64, 39, 34]},
    {en: 'Migration', zh: '框架迁移', beat: 1605, vals: [76, 42, 66, 61, 35]},
    {en: 'Rare Langs', zh: '稀缺语言', beat: 1710, vals: [82, 79, 71, 44, 29]},
  ];

  const gx0 = mx + 226;
  const gy0 = my + 108;
  const cw = 132,
    ch = 104,
    gapX = 8,
    gapY = 10;

  // Column headers
  cols.forEach((cName, c) => {
    mono(g, cName, gx0 + c * (cw + gapX) + cw / 2, gy0 - 22, 20, intro, c === 4 ? P.orange : P.lightCyan, 'center', 700);
  });

  // Collect deficit cell centers for laser beams
  const weakCenters: XY[] = [];

  rows.forEach((row, r) => {
    const ry = gy0 + r * (ch + gapY);
    const rowHi = ramp(f, row.beat, 36);
    ink(g, row.en, gx0 - 18, ry + 34, 21, intro, P.white, 'right', 'anchor', 700);
    ink(g, row.zh, gx0 - 18, ry + 66, 20, 0.92 * intro, P.gloss, 'right');

    row.vals.forEach((v, c) => {
      const cx = gx0 + c * (cw + gapX);
      const isWeak = v < 46;
      const cellA = ramp(f, 880 + (r * 5 + c) * 14, 30);
      const vis = mix(0.45, 1, cellA) * intro;

      if (isWeak) {
        const alert = ramp(f, Math.min(row.beat, 1340), 36);
        // Smooth cross-fade from neutral blue into glowing coral deficit (zero hard cut)
        g.gradRect([cx, ry, cw, ch], P.blue, P.bg, {dir: 'y', a: 0.28 * vis * (1 - alert), line: P.axis, st: 1.2, main: false});
        g.gradRect([cx, ry, cw, ch], P.coral, P.bg, {dir: 'y', a: mix(0.36, 0.52, rowHi) * vis * alert, line: P.coral, st: 0, main: false});
        g.rect([cx, ry, cw, ch], P.coral, 2.2, vis * alert, false, false, 12 * alert * mix(0.6, 1, rowHi));
        if ((r === 0 && c === 3) || (r === 1 && c === 3) || (r === 2 && c === 1) || (r === 3 && c === 4)) {
          weakCenters.push([cx + cw, ry + ch / 2]);
        }
      } else {
        g.gradRect([cx, ry, cw, ch], P.green, P.bg, {dir: 'y', a: 0.34 * vis, line: P.green, st: 1.4, main: false});
      }
      mono(g, `${v}%`, cx + cw / 2, ry + ch / 2 - 4, 23, vis, P.white, 'center', 700);
      if (isWeak) {
        const flagA = ramp(f, 1340, 34);
        ink(g, 'DEFICIT', cx + cw / 2, ry + ch - 20, 20, flagA * vis, P.gold, 'center', 'anchor', 700);
      }
    });
  });

  // Gentle vertical profiler scan line sweeping smoothly across the matrix
  const profOn = ramp(f, 1060, 36);
  if (profOn > 0.01) {
    const scanX = mix(gx0, gx0 + 5 * (cw + gapX) - gapX, cycle(f, 140, 0));
    g.line([scanX, gy0 - 8, scanX, gy0 + 4 * (ch + gapY) - gapY], P.lightCyan, 2.4, 0.72 * profOn, false, false, false, 10);
  }

  // Right: GitHub Repo & PR Lake (x = 1226..1824, y = 178..768)
  const lx = 1226,
    ly = 178,
    lw = 598,
    lh = 588;
  glassCard(g, [lx, ly, lw, lh], P.cyan, intro, {fillAlpha: 0.2, stripe: 'top', accent2: P.lightCyan, glow: 6});
  ink(g, 'GitHub Repo & PR Lake · 仓库湖', lx + lw / 2, ly + 36, 24, intro, P.white, 'center', 'anchor', 700);

  // Subtle 3D perspective lake grid inside the right card
  const cam = makeCam3D({yaw: 0, pitch: 0.52, dist: 5.5, cx: lx + lw / 2, cy: ly + 412, scale: 450, target: [0, 0, 0]});
  drawGrid3D(g, cam, {
    xRange: [-2.4, 2.4],
    yRange: [-1.1, 1.1],
    z: 0,
    stepX: 0.8,
    stepY: 0.55,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.3 * intro,
    borderAlpha: 0.65 * intro,
    st: 1,
    main: false,
  });

  // Deterministic repository cluster nodes in the lake
  const queryOn = ramp(f, 1880, 44);
  const targetCoords: XY[] = [
    [lx + 150, ly + 178],
    [lx + 420, ly + 228],
    [lx + 210, ly + 332],
    [lx + 448, ly + 412],
  ];
  const targetNames = ['Rust Refactor PRs', 'Perf Kernels', 'TS v5 Migrations', 'Elixir / Zig Repos'];

  // Background ambient repo dots
  for (let i = 0; i < 20; i++) {
    const rx = lx + 64 + hash(i * 17, 5) * (lw - 128);
    const ry = ly + 106 + hash(i * 23, 9) * 380;
    g.dot(rx, ry, 5.5, P.blue, 0.55 * intro);
  }

  // Laser query beams from deficit cells to matched repo clusters
  weakCenters.forEach((src, idx) => {
    const dst = targetCoords[idx % targetCoords.length];
    const beamA = ramp(f, 1880 + idx * 36, 40);
    if (beamA > 0.005) {
      const [p0, c1, c2, p1] = hCtl(src, [dst[0] - 16, dst[1]]);
      g.bezier(p0, c1, c2, p1, P.orange, {st: 3.2, a: 0.92 * beamA, t: beamA, arrow: true, glow: 12});
      const pth = hPath(src, [dst[0] - 18, dst[1]], 28);
      packet(g, pth, cycle(f, 62, idx * 0.25), P.gold, beamA, 6);
    }
    // Matched cluster node
    g.dot(dst[0], dst[1], 13, P.orange, mix(0.42, 1, beamA) * intro, false, 14 * beamA);
    g.dot(dst[0], dst[1], 5, P.white, mix(0.42, 1, beamA) * intro);
    pill(g, [dst[0] - 118, dst[1] + 18, 236, 36], P.orange, targetNames[idx], mix(0.5, 1, beamA) * intro, {
      size: 20,
      fillAlpha: 0.42,
      glow: 8 * beamA,
    });
  });

  // Output targeted synthesis badge at bottom of Repo Lake
  const synthA = ramp(f, 2130, 38);
  plaque(
    g,
    [lx + 42, ly + lh - 112, lw - 84, 92],
    P.gold,
    'Targeted Fresh Synthesis',
    '定向拉取补齐策略短板',
    mix(0.55, 1, synthA) * intro,
    {sizes: [22, 20], fillAlpha: 0.4, stripe: 'left', glow: 12 * synthA, main: false},
  );

  // Center arrow label (never crossed by beams because placed neatly at y = 196 above all beams)
  pill(g, [1034, 188, 174, 46], P.orange, 'Query →', queryOn, {size: 21, fillAlpha: 0.44, glow: 10});

  // Bottom legend strip (y = 816)
  ink(g, 'Taxonomy & Ecosystem Profiling → Precision Repo Lake Query · 弱项画像直驱定向合成', 960, 824, 22, intro, P.gloss);
}

// ── s06 · targeted_pipeline_online_failure_mining ───────────────────────────
// De-identified failure seeds -> active repo-fit check -> Harbor + trap -> Trigger Calibration valve.
export function targetedOnlineFailureMining(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 36);
  g.camera(mix(1, 1.014, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  header(
    g,
    'Targeted Pipeline 2 · Online Failure-Pattern Mining',
    '靶向管线 2：线上脱敏失败模式挖掘与目标策略触发校准',
    intro,
    P.gold,
    {label: 'Targeted 2 / 3 · Failure Mining', color: P.gold},
  );

  const n1On = ramp(f, 420, 38);
  const n2On = ramp(f, 840, 38);
  const n3On = ramp(f, 1280, 38);
  const n4On = ramp(f, 1680, 40);
  const discOn = ramp(f, 1830, 38);
  const keepOn = ramp(f, 1980, 38);

  // 4-Node main horizontal row (y = 196..504)
  const NY = 196,
    NH = 304;
  const nodes: readonly {
    x: number;
    w: number;
    color: string;
    c2: string;
    en: string;
    zh: string;
    l1: string;
    l2: string;
    on: number;
  }[] = [
    {
      x: 96,
      w: 368,
      color: P.cyan,
      c2: P.lightCyan,
      en: 'Pattern Seeds',
      zh: '脱敏文本模式种子',
      l1: 'De-Identified Logs',
      l2: '线上高频失败提炼',
      on: n1On,
    },
    {
      x: 522,
      w: 368,
      color: P.green,
      c2: P.cyan,
      en: 'Repo-Fit Check',
      zh: '主动仓库适配筛阀',
      l1: 'Pre-Built Repo Scan',
      l2: '匹配自然诱发代码库',
      on: n2On,
    },
    {
      x: 948,
      w: 368,
      color: P.purple,
      c2: P.magenta,
      en: 'Harbor + Trap',
      zh: '完整任务与复现陷阱',
      l1: 'Tests + Alternatives',
      l2: '内嵌复现错误陷阱',
      on: n3On,
    },
  ];

  // Draw first 3 pipeline nodes
  nodes.forEach((nd, idx) => {
    const a = mix(0.52, 1, nd.on) * intro;
    glassCard(g, [nd.x, NY, nd.w, NH], nd.color, a, {
      fillAlpha: mix(0.24, 0.4, nd.on),
      stripe: 'top',
      accent2: nd.c2,
      glow: 10 * nd.on,
    });
    pill(g, [nd.x + 22, NY + 22, 118, 36], nd.color, `0${idx + 1}`, a, {size: 20, fillAlpha: 0.42, useMono: true});
    ink(g, nd.en, nd.x + nd.w / 2, NY + 96, 26, a, P.white, 'center', 'anchor', 700);
    ink(g, nd.zh, nd.x + nd.w / 2, NY + 132, 21, 0.94 * a, P.gloss);
    g.line([nd.x + 26, NY + 162, nd.x + nd.w - 26, NY + 162], nd.color, 1.4, 0.55 * a);
    plaque(g, [nd.x + 24, NY + 184, nd.w - 48, 96], nd.color, nd.l1, nd.l2, a, {
      sizes: [21, 20],
      fillAlpha: 0.34,
      stripe: 'left',
      main: false,
    });
  });

  // Node 4: Trigger Calibration Gate (wider, x = 1374..1824, y = 196..500)
  const gx = 1374,
    gw = 450;
  const gA = mix(0.55, 1, n4On) * intro;
  glassCard(g, [gx, NY, gw, NH], P.gold, gA, {
    fillAlpha: mix(0.28, 0.44, n4On),
    stripe: 'top',
    accent2: P.orange,
    glow: 14 * n4On,
  });
  pill(g, [gx + 22, NY + 22, 268, 36], P.gold, '04 · TRIGGER VALVE', gA, {size: 20, fillAlpha: 0.42, useMono: true});
  ink(g, 'Trigger Calibration', gx + gw / 2, NY + 92, 26, gA, P.white, 'center', 'anchor', 700);
  ink(g, '目标策略触发校准门', gx + gw / 2, NY + 126, 21, 0.94 * gA, P.gloss);

  // Calibration dial centered cleanly inside bottom half of Node 4 (r = 56, center y = NY + 224)
  const dialCx = gx + 124;
  const dialCy = NY + 222;
  const dialProg = mix(0.25, 0.85, n4On) + 0.08 * Math.sin(f * 0.04) * n4On;
  dial(g, dialCx, dialCy, 52, dialProg, P.gold, gA, n4On);
  mono(g, 'N×', dialCx, dialCy + 2, 23, gA, P.white, 'center', 700);

  // Rollout test readout beside the dial
  ink(g, 'Repeated Policy', gx + 206, NY + 198, 21, gA, P.white, 'left', 'anchor', 700);
  ink(g, 'Rollout Check', gx + 206, NY + 228, 21, gA, P.gold, 'left', 'anchor', 700);
  ink(g, '重复采样验证复现', gx + 206, NY + 260, 20, 0.92 * gA, P.gloss, 'left');

  // Horizontal connectors between nodes 1->2->3->4
  const arrows: readonly [number, number, string, number][] = [
    [464, 522, P.cyan, 760],
    [890, 948, P.green, 1200],
    [1316, 1374, P.purple, 1620],
  ];
  arrows.forEach(([x0, x1, colA, beat], i) => {
    const a = mix(0.35, 0.96, ramp(f, beat, 34)) * intro;
    const my = NY + NH * 0.5;
    g.line([x0 + 4, my, x1 - 4, my], colA, 3.2, a, true, false, false, 10 * a);
    packet(
      g,
      [
        [x0 + 4, my],
        [x1 - 8, my],
      ],
      cycle(f, 52, i * 0.3),
      colA,
      a,
      5.5,
    );
  });

  // Branch A (Bottom-Left): Discarded non-reproducing tasks (x = 240..940, y = 634..786)
  const dBoxX = 240,
    dBoxW = 700,
    dBoxY = 634,
    dBoxH = 148;
  const discA = mix(0.45, 1, discOn) * intro;
  // Curved coral discard chute from bottom-left of Trigger Calibration
  const pDisc0: XY = [gx + 120, NY + NH + 4];
  const pDisc1: XY = [dBoxX + dBoxW + 8, dBoxY + dBoxH / 2];
  g.bezier(pDisc0, [gx + 120, 620], [dBoxX + dBoxW + 140, dBoxY + dBoxH / 2], pDisc1, P.coral, {
    st: 3.2,
    a: 0.9 * discA,
    t: ramp(f, 1810, 42),
    arrow: true,
    dashed: true,
    glow: 10 * discOn,
  });
  pill(g, [1048, 558, 300, 40], P.coral, 'Fail to Reproduce → Discard', discA, {size: 20, fillAlpha: 0.42});

  glassCard(g, [dBoxX, dBoxY, dBoxW, dBoxH], P.coral, discA, {
    fillAlpha: mix(0.24, 0.38, discOn),
    stripe: 'left',
    accent2: P.orange,
    glow: 10 * discOn,
    dashed: true,
  });
  crossMark(g, dBoxX + 54, dBoxY + dBoxH / 2, 26, P.coral, discA);
  ink(g, 'Discarded · Never Artificially Inflate Difficulty', dBoxX + 94, dBoxY + 46, 22, discA, P.white, 'left', 'anchor', 700);
  ink(g, '目标模型未复现该错误则直接剔除，绝不人为拔高难度', dBoxX + 94, dBoxY + 96, 21, 0.94 * discA, P.gloss, 'left');

  // Branch B (Bottom-Right): Pattern-Alignment Review Pass (x = 1210..1824, y = 634..786)
  const kBoxX = 1210,
    kBoxW = 614,
    kBoxY = 634,
    kBoxH = 148;
  const keepA = mix(0.45, 1, keepOn) * intro;
  const kStart: XY = [gx + 340, NY + NH + 4];
  const kEnd: XY = [gx + 340, kBoxY - 4];
  g.line([kStart[0], kStart[1], kEnd[0], kEnd[1]], P.green, 3.6, keepA, true, false, false, 12 * keepOn);
  packet(g, [kStart, kEnd], cycle(f, 54, 0.15), P.green, keepA, 6);
  pill(g, [gx + 150, 558, 250, 40], P.green, 'Reproduces → Keep', keepA, {size: 20, fillAlpha: 0.42});

  glassCard(g, [kBoxX, kBoxY, kBoxW, kBoxH], P.green, keepA, {
    fillAlpha: mix(0.26, 0.42, keepOn),
    stripe: 'left',
    accent2: P.cyan,
    glow: 12 * keepOn,
  });
  checkMark(g, kBoxX + 54, kBoxY + kBoxH / 2, 26, P.green, keepA);
  ink(g, 'Pattern-Alignment Review', kBoxX + 94, kBoxY + 46, 23, keepA, P.white, 'left', 'anchor', 700);
  ink(g, '通过模式对齐复核，送入 Mill 精炼环', kBoxX + 94, kBoxY + 96, 21, 0.94 * keepA, P.gloss, 'left');

  ink(g, 'External Failure Seeds → Repo-Fit → Trigger Calibration · 真实失败闭环校准', 960, 834, 21, intro, P.gloss);
}

// ── s07 · targeted_pipeline_workspace_replay ────────────────────────────────
// Captured internal workspace snapshot -> sanitization filter -> Harbor container + Co-Training balance with Broad Pool.
export function targetedWorkspaceReplay(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 36);
  g.camera(mix(1, 1.014, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  header(
    g,
    'Targeted Pipeline 3 · Workspace Snapshot Replay',
    '靶向管线 3：授权工作区快照复原与宽池共训防偏移',
    intro,
    P.lightCyan,
    {label: 'Targeted 3 / 3 · Replay & Balance', color: P.lightCyan},
  );

  const snapOn = ramp(f, 180, 36);
  const sanOn = ramp(f, 960, 38);
  const restOn = ramp(f, 1380, 38);
  const balOn = ramp(f, 1780, 44);
  const coLock = ramp(f, 2060, 46);

  // ── Upper Row (y = 172..448): Snapshot -> Sanitization Filter -> Restored Harbor Container ──
  const UY = 172,
    UH = 276;

  // 1. Captured Workspace Snapshot (x = 96..610)
  const s1x = 96,
    s1w = 514;
  glassCard(g, [s1x, UY, s1w, UH], P.orange, mix(0.55, 1, snapOn) * intro, {
    fillAlpha: 0.34,
    stripe: 'top',
    accent2: P.gold,
    glow: 10 * snapOn,
  });
  ink(g, 'Workspace Snapshot · 工作区快照', s1x + s1w / 2, UY + 34, 23, intro, P.white, 'center', 'anchor', 700);
  pill(g, [s1x + 124, UY + 60, 266, 36], P.cyan, 'Opt-In · Strict Compliance', intro, {size: 20, fillAlpha: 0.4});

  const layers: readonly [string, string, string][] = [
    ['Local Dependency Tree', '本地依赖树', P.gold],
    ['Build & Cache States', '构建缓存态', P.lightCyan],
    ['Cross-File Live Edits', '跨文件未提交改动', P.orange],
  ];
  layers.forEach(([en, zh, c], j) => {
    const ly = UY + 110 + j * 50;
    g.gradRect([s1x + 24, ly, s1w - 48, 42], c, P.bg, {dir: 'x', a: 0.34 * intro, line: c, st: 1.2, main: false});
    ink(g, en, s1x + 42, ly + 21, 20, intro, P.white, 'left', 'anchor', 700);
    ink(g, zh, s1x + s1w - 42, ly + 21, 20, 0.92 * intro, P.gloss, 'right');
  });

  // 2. Sanitization Filter (x = 690..1150)
  const s2x = 690,
    s2w = 460;
  const s2a = mix(0.55, 1, sanOn) * intro;
  glassCard(g, [s2x, UY, s2w, UH], P.coral, s2a, {
    fillAlpha: mix(0.24, 0.38, sanOn),
    stripe: 'top',
    accent2: P.green,
    glow: 12 * sanOn,
  });
  ink(g, 'Sanitization Filter · 脱敏过滤', s2x + s2w / 2, UY + 34, 23, s2a, P.white, 'center', 'anchor', 700);

  // Stripped red row
  glassCard(g, [s2x + 24, UY + 72, s2w - 48, 80], P.coral, s2a, {fillAlpha: 0.38, stripe: 'left', main: false});
  crossMark(g, s2x + 56, UY + 112, 22, P.coral, s2a);
  ink(g, 'Strip Secrets & Leaks', s2x + 86, UY + 98, 21, s2a, P.white, 'left', 'anchor', 700);
  ink(g, '洗除敏感信息与答案泄露', s2x + 86, UY + 128, 20, 0.92 * s2a, P.gloss, 'left');

  // Preserved green row
  glassCard(g, [s2x + 24, UY + 170, s2w - 48, 84], P.green, s2a, {fillAlpha: 0.38, stripe: 'left', main: false});
  checkMark(g, s2x + 56, UY + 212, 22, P.green, s2a);
  ink(g, 'Preserve Deps & Builds', s2x + 86, UY + 198, 21, s2a, P.white, 'left', 'anchor', 700);
  ink(g, '完整保留本地依赖与构建态', s2x + 86, UY + 228, 20, 0.92 * s2a, P.gloss, 'left');

  // 3. Restored Initial Harbor Container (x = 1230..1824)
  const s3x = 1230,
    s3w = 594;
  const s3a = mix(0.55, 1, restOn) * intro;
  glassCard(g, [s3x, UY, s3w, UH], P.green, s3a, {
    fillAlpha: mix(0.26, 0.42, restOn),
    stripe: 'top',
    accent2: P.cyan,
    glow: 12 * restOn,
  });
  ink(g, 'Restored Harbor Container · 初始容器复原', s3x + s3w / 2, UY + 34, 23, s3a, P.white, 'center', 'anchor', 700);
  plaque(g, [s3x + 24, UY + 72, s3w - 48, 82], P.cyan, 'Solution-Agnostic Spec', '合成无剧透自然语言题面', s3a, {
    sizes: [21, 20],
    fillAlpha: 0.36,
    stripe: 'left',
    main: false,
  });
  plaque(g, [s3x + 24, UY + 170, s3w - 48, 84], P.green, 'Behavioral Regression Tests', '生成行为回归验证测试集', s3a, {
    sizes: [21, 20],
    fillAlpha: 0.36,
    stripe: 'left',
    main: false,
  });

  // Upper horizontal arrows
  const ua1 = mix(0.4, 0.95, sanOn) * intro;
  g.line([s1x + s1w + 6, UY + UH / 2, s2x - 6, UY + UH / 2], P.orange, 3.2, ua1, true, false, false, 10 * ua1);
  packet(
    g,
    [
      [s1x + s1w + 6, UY + UH / 2],
      [s2x - 10, UY + UH / 2],
    ],
    cycle(f, 52, 0),
    P.gold,
    ua1,
    5.5,
  );

  const ua2 = mix(0.4, 0.95, restOn) * intro;
  g.line([s2x + s2w + 6, UY + UH / 2, s3x - 6, UY + UH / 2], P.green, 3.2, ua2, true, false, false, 10 * ua2);
  packet(
    g,
    [
      [s2x + s2w + 6, UY + UH / 2],
      [s3x - 10, UY + UH / 2],
    ],
    cycle(f, 52, 0.5),
    P.green,
    ua2,
    5.5,
  );

  // ── Lower Row (y = 508..856): Co-Training Balance Scale + Dual Zoom Ribbons ──
  const ba = mix(0.48, 1, balOn) * intro;
  const cx = 960,
    py = 562;
  // Gentle damping oscillation that locks perfectly level when co-training engages
  const tilt = 0.055 * Math.sin(f * 0.035) * (1 - coLock);
  const L = 278;
  const lx = cx - L * Math.cos(tilt),
    ly = py + L * Math.sin(tilt);
  const rx = cx + L * Math.cos(tilt),
    ry = py - L * Math.sin(tilt);

  // Fulcrum spire & balanced beam
  g.line([cx, py, cx, 718], P.gold, 3, 0.85 * ba, false, true, false, 8 * coLock);
  g.line([lx, ly, rx, ry], P.white, 3.6, ba, false, true, false, 10 * coLock);
  g.poly(
    [
      [cx - 18, py + 24],
      [cx, py - 4],
      [cx + 18, py + 24],
    ],
    {fill: P.gold, line: P.white, st: 1.5, a: ba, fillAlpha: 0.85, glow: 10 * coLock, main: false},
  );
  g.dot(cx, py, 6, P.white, ba);
  ink(g, 'Balanced Co-Training · 均衡混训天平', cx, 520, 22, ba, P.gold, 'center', 'anchor', 700);

  // Left pan: Targeted Tasks (x = 96..626, y = 588..700)
  const lpX = 96,
    lpW = 530,
    lpY = 588,
    lpH = 112;
  g.line([lx, ly, lpX + lpW - 40, lpY], P.gold, 2, 0.78 * ba);
  plaque(g, [lpX, lpY, lpW, lpH], P.gold, 'Mill-Verified Targeted Batches', '经过精炼的靶向补强任务批', ba, {
    sizes: [22, 20],
    fillAlpha: 0.38,
    stripe: 'left',
    accent2: P.orange,
    glow: 10 * balOn,
  });

  // Right pan: Broad Standard Pool (x = 1294..1824, y = 588..700)
  const rpX = 1294,
    rpW = 530,
    rpY = 588,
    rpH = 112;
  g.line([rx, ry, rpX + 40, rpY], P.cyan, 2, 0.78 * ba);
  plaque(g, [rpX, rpY, rpW, rpH], P.cyan, 'Broad Standard Coding Pool', '宽池多语言标准主干任务池', ba, {
    sizes: [22, 20],
    fillAlpha: 0.38,
    stripe: 'left',
    accent2: P.lightCyan,
    glow: 10 * balOn,
  });

  // Dual zoomRibbons merging smoothly into unified Co-Training Stream (y = 700 -> 762)
  g.zoomRibbon([lpX + 180, lpX + lpW - 40, lpY + lpH], [540, 956, 764], P.gold, {
    fill2: P.orange,
    line: P.gold,
    st: 2,
    a: ba,
    fillAlpha: 0.32,
    t: ramp(f, 1860, 44),
    glow: 10 * coLock,
    main: false,
  });
  g.zoomRibbon([rpX + 40, rpX + rpW - 180, rpY + rpH], [964, 1380, 764], P.cyan, {
    fill2: P.blue,
    line: P.cyan,
    st: 2,
    a: ba,
    fillAlpha: 0.32,
    t: ramp(f, 1860, 44),
    glow: 10 * coLock,
    main: false,
  });

  // Unified Bottom Co-Training Bar (x = 420..1500, y = 764..848)
  glassCard(g, [420, 764, 1080, 84], P.green, ba, {
    fillAlpha: mix(0.32, 0.44, coLock),
    stripe: 'top',
    accent2: P.gold,
    glow: 12 * coLock,
  });
  ink(g, 'Unified Co-Training Pool · Prevents Distribution Shift & Regression', 960, 794, 22, ba, P.white, 'center', 'anchor', 700);
  ink(g, '靶向修复与宽池协同训练，防止分布偏移与通用能力回退', 960, 826, 20, 0.94 * ba, P.gloss);
}
