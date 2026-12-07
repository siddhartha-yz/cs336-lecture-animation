// Scenes 4-7: Standard 4-Stage Conveyor, Weak-Category Heatmap + 3D Repo Lake, Online Failure Funnel, Workspace Replay Scale.
import {drawGrid3D, makeCam3D} from '../../cinema3d';
import {
  Clock,
  P,
  Stage,
  arc,
  checkMark,
  clamp,
  col,
  crossMark,
  cycle,
  ease,
  fadeMatteBox,
  focalDot,
  frameBox,
  gradBox,
  hCtl,
  hPath,
  hash,
  ink,
  lerpBox,
  matteBox,
  mix,
  mono,
  ramp,
  span,
  spot,
  tex,
  tokenDot,
  type Bounds,
  type Ink,
  type XY,
} from './kit';

// ── Scene 4: standard_pipeline_four_stages (frames=2839, stable=[1314, 2413]) ───────────────
export function standardPipelineFourStages(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.45);

  // Spotlight envelopes synced to First(318), Second(1386), Third(2100), Fourth(2388), All(2740)
  const w1 = span(f, 318, 1375, 28, 30);
  const w2 = span(f, 1375, 2090, 28, 30);
  const w3 = span(f, 2090, 2380, 28, 30);
  const w4 = ramp(f, 2380, 28);
  const pre = 1 - ramp(f, 318, 28);
  const outro = ramp(f, 2730, 38);
  const allOn = clamp(pre + outro);

  const a1 = intro * spot(clamp(w1 + allOn), 0.24);
  const a2 = intro * spot(clamp(w2 + allOn), 0.24);
  const a3 = intro * spot(clamp(w3 + allOn), 0.24);
  const a4 = intro * spot(clamp(w4 + allOn), 0.24);

  // Living horizontal conveyor rail floating directly on pure black
  const railY = 448;
  const railX0 = 148;
  const railX1 = 1772;
  g.line([railX0, railY, railX1, railY], P.axis, 2, intro * 0.65, true, true);

  // Subtle moving conveyor ticks
  for (let i = 0; i < 16; i++) {
    const u = cycle(f, 320, i / 16);
    const tx = mix(railX0 + 14, railX1 - 24, u);
    g.line([tx, railY - 5, tx, railY + 5], P.axis, 1.2, intro * 0.42);
  }

  // Station centers along the conveyor
  const sx = [322, 742, 1166, 1586];
  const stMeta: readonly [string, string, Ink, number][] = [
    ['1. Curation', '多语筛选与解耦', P.cyan, a1],
    ['2. Env & Signal', '沙箱去噪信号', P.green, a2],
    ['3. Spec Synthesis', '无剧透多语规范', P.gold, a3],
    ['4. Anti-Hack', '脱敏与双容器', P.coral, a4],
  ];

  // Living PR carriage gliding smoothly from Station 1 -> 2 -> 3 -> 4 (single restrained focal pulse)
  const carX =
    sx[0] +
    (sx[1] - sx[0]) * ramp(f, 1340, 56) +
    (sx[2] - sx[1]) * ramp(f, 2060, 52) +
    (sx[3] - sx[2]) * ramp(f, 2360, 52);
  focalDot(g, carX, railY, 8.2, P.gold, intro, 6.5);

  // Gliding 1.5px gold Manim SurroundingRectangle tracking the active conveyor station
  const stTrackA = intro * span(f, 318, 2735, 26, 34) * 0.72;
  if (stTrackA > 0.004) {
    frameBox(g, [carX - 166, 118, 332, 558], P.gold, stTrackA, {st: 1.5});
  }

  for (let i = 0; i < 4; i++) {
    const [en, zh, color, a] = stMeta[i];
    const cx = sx[i];
    g.dot(cx, railY, 6, color, a, true);
    ink(g, en, cx, 146, 24, a, color, 'center', 'anchor', 700);
    ink(g, zh, cx, 178, 20, a * 0.88, P.gloss, 'center', 'gloss');
  }

  // ── Station 1 (x=322): Randomized Workspace Paths + Clean Ref/Test Split
  {
    const cx = sx[0];
    // Strictly non-overlapping randomized path cycling (>= 14f dark breath between consecutive paths)
    const paths = ['/ws/a9f3/repo', '/run/k2m8/src', '/opt/q7x1/app'];
    const pBox: Bounds = [cx - 142, 224, 284, 52];
    frameBox(g, pBox, P.cyan, a1 * 0.85, {st: 1.4, main: true});
    if (f < 822) {
      mono(g, paths[0], cx, 250, 21, a1, P.lightCyan, 'center', 700);
    } else {
      const elapsed = f - 822;
      const slotLen = 60;
      const slot = Math.floor(elapsed / slotLen) % 3;
      const u = (elapsed % slotLen) / slotLen;
      const fadeIn = elapsed < slotLen ? 1 : ease((u - 0.12) / 0.16);
      const fadeOut = 1 - ease((u - 0.72) / 0.16);
      const wt = clamp(fadeIn * fadeOut);
      if (wt > 0.004) {
        mono(g, paths[slot], cx, 250, 21, a1 * wt, P.lightCyan, 'center', 700);
      }
    }
    ink(g, 'Randomized Paths', cx, 300, 20, a1 * ramp(f, 822, 30) * 0.9, P.gloss, 'center', 'gloss');

    // Unified Raw PR fades out cleanly (f=1136..1158) BEFORE physical Ref Patch / Candidate Tests split (f=1166..1220)
    const rawPrA = a1 * (1 - ramp(f, 1136, 22));
    if (rawPrA > 0.004) {
      gradBox(g, [cx - 122, 540, 244, 54], P.blue, P.lightCyan, rawPrA, {line: P.white, st: 1.25, fillAlpha: 0.9, main: true});
      ink(g, 'Pull Request', cx, 568, 22, rawPrA, P.bg, 'center', 'anchor', 700);
    }

    const split = ramp(f, 1166, 54);
    const boxIn = ramp(f, 1160, 22);
    const labelIn = ramp(f, 1204, 24);
    if (boxIn > 0.004) {
      const yRef = mix(540, 504, split);
      const yTest = mix(540, 610, split);
      gradBox(g, [cx - 122, yRef, 244, 54], P.blue, P.lightCyan, a1 * boxIn, {line: P.white, st: 1.25, fillAlpha: 0.9, main: true});
      ink(g, 'Ref Patch', cx, yRef + 28, 22, a1 * labelIn, P.bg, 'center', 'anchor', 700);

      gradBox(g, [cx - 122, yTest, 244, 54], P.cyan, P.green, a1 * boxIn, {
        line: P.white,
        st: 1.25,
        fillAlpha: 0.9,
        main: true,
      });
      ink(g, 'Candidate Tests', cx, yTest + 28, 21, a1 * labelIn, P.bg, 'center', 'anchor', 700);
      if (split > 0.05) {
        g.line([cx - 104, 584, cx + 104, 584], P.white, 1.3, a1 * split * 0.72, false, false, true);
      }
    }
  }

  // ── Station 2 (x=742): Multi-Sandbox Flaky Drop-Out + F2P / M2P / P2P Tiles
  {
    const cx = sx[1];
    const flakyDrop = ramp(f, 1692, 52);
    // 3 parallel sandbox rails with 3 test dots each (2 flaky coral dots drop straight out!)
    for (let r = 0; r < 3; r++) {
      const ry = 236 + r * 50;
      g.line([cx - 126, ry, cx + 126, ry], P.axis, 1.2, a2 * 0.55);
      for (let c = 0; c < 3; c++) {
        const dx = cx - 78 + c * 78;
        const isFlaky = (r === 0 && c === 2) || (r === 2 && c === 1);
        if (isFlaky) {
          const dropY = ry + 90 * flakyDrop;
          const fa = a2 * (1 - flakyDrop);
          if (fa > 0.004) {
            g.dot(dx, dropY, 9, P.coral, fa);
            crossMark(g, dx, dropY, 10, P.bg, fa);
          }
        } else {
          g.dot(dx, ry, 8.5, P.green, a2);
        }
      }
    }
    ink(g, 'Flaky Removed', cx, 384, 20, a2 * clamp(0.3 + 0.7 * flakyDrop) * 0.9, P.coral, 'center', 'gloss');

    // Deterministic F2P / M2P / P2P jewel-gradient tiles below rail
    const sigs: readonly [string, number][] = [
      ['F2P', 1848],
      ['M2P', 1896],
      ['P2P', 1986],
    ];
    for (let i = 0; i < 3; i++) {
      const [lbl, beat] = sigs[i];
      const on = ramp(f, beat, 26);
      const tx = cx - 134 + i * 94;
      const ty = 524;
      gradBox(g, [tx, ty, 80, 64], P.cyan, P.green, a2 * spot(on, 0.32), {
        dir: 'x',
        line: P.white,
        st: 1.25,
        fillAlpha: 0.9,
        main: true,
      });
      mono(g, lbl, tx + 40, ty + 33, 22, a2 * spot(on, 0.32), P.bg, 'center', 700);
    }
    ink(g, 'Deterministic Checks', cx, 624, 20, a2 * 0.88, P.gloss, 'center', 'gloss');
  }

  // ── Station 3 (x=1166): Leak-Free Multilingual Spec Synthesis
  {
    const cx = sx[2];
    const multi = ramp(f, 2244, 44);
    const langs: readonly [string, Ink, Ink, number][] = [
      ['EN Clean Spec', P.gold, P.orange, 2118],
      ['ZH 双语变体', P.blue, P.lightCyan, 2260],
      ['Style 多样表达', P.cyan, P.green, 2300],
    ];
    for (let i = 0; i < 3; i++) {
      const [lbl, c1, c2, beat] = langs[i];
      const on = ramp(f, beat, 28);
      const ly = 232 + i * 56;
      const a = a3 * spot(on, 0.32);
      gradBox(g, [cx - 128, ly, 256, 42], c1, c2, a, {dir: 'x', line: P.white, st: 1.25, fillAlpha: 0.26, main: i === 0});
      ink(g, lbl, cx, ly + 22, 20, a, P.white, 'center', 'anchor', 700);
    }

    // Leak-Free verification seal below rail
    gradBox(g, [cx - 118, 524, 236, 64], P.gold, P.orange, a3, {dir: 'x', line: P.white, st: 1.3, fillAlpha: 0.26, main: true});
    checkMark(g, cx - 78, 556, 18, P.green, a3 * clamp(0.4 + 0.6 * multi));
    ink(g, 'Leak-Free', cx + 16, 557, 23, a3, P.white, 'center', 'anchor', 700);
    ink(g, '零测试剧透', cx, 624, 20, a3 * 0.88, P.gloss, 'center', 'gloss');
  }

  // ── Station 4 (x=1586): Future Git History Shear + Dual-Container Isolation Wall
  {
    const cx = sx[3];
    const shear = ramp(f, 2520, 48);
    // 5 horizontal Git commits c0..c4; c3 & c4 shear off smoothly after c2
    const cxs = [cx - 120, cx - 60, cx, cx + 60, cx + 120];
    const cy = 286;
    g.line([cxs[0], cy, cxs[2], cy], P.white, 2, a4 * 0.85);
    if (1 - shear > 0.01) {
      g.line([cxs[2], cy, cxs[4], cy], P.coral, 2, a4 * (1 - shear));
    }
    for (let i = 0; i < 5; i++) {
      const future = i >= 3;
      const dy = future ? 76 * shear : 0;
      const ca = future ? a4 * (1 - shear) : a4;
      if (ca > 0.004) {
        g.dot(cxs[i], cy + dy, 9, future ? P.coral : P.cyan, ca, i === 0 || i === 4);
        mono(g, `c${i}`, cxs[i], cy + dy - 26, 20, ca * 0.9, future ? P.coral : P.white, 'center', 700);
      }
    }
    // Vertical shear blade between c2 and c3
    g.line([cx + 30, 232, cx + 30, 344], P.coral, 2.2, a4 * clamp(0.25 + 0.75 * shear), false, false, true);
    ink(g, 'Future Git Cut', cx, 378, 20, a4 * clamp(0.35 + 0.65 * shear), P.coral, 'center', 'gloss');

    // Dual isolated containers below rail
    const dual = ramp(f, 2710, 34);
    const dy = 520;
    gradBox(g, [cx - 146, dy, 128, 72], P.blue, P.lightCyan, a4, {dir: 'x', line: P.white, st: 1.3, fillAlpha: 0.28, main: true});
    ink(g, 'Policy', cx - 82, dy + 37, 22, a4, P.white, 'center', 'anchor', 700);
    g.line([cx, dy - 14, cx, dy + 86], P.coral, 2.4, a4 * clamp(0.4 + 0.6 * dual), false, false, true);
    gradBox(g, [cx + 18, dy, 128, 72], P.coral, P.orange, a4, {dir: 'x', line: P.white, st: 1.3, fillAlpha: 0.28, main: true});
    ink(g, 'Grader', cx + 82, dy + 37, 22, a4, P.white, 'center', 'anchor', 700);
    ink(g, '双容器隔离判分', cx, 628, 20, a4 * 0.88, P.gloss, 'center', 'gloss');
  }
}

// ── Scene 5: targeted_pipeline_weak_category (frames=2473, stable=[1161, 2102]) ─────────────
export function targetedWeakCategory(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.45);

  // Subtle floating concept title (zero header bar, zero border, zero pill)
  ink(g, 'Weak-Category Synthesis', 960, 82, 34, intro, P.white, 'center', 'anchor', 700);
  ink(g, '弱项分类定向合成', 960, 118, 21, intro * 0.85, P.gloss, 'center', 'gloss');

  // ── Left Apparatus: 4x5 Matte Policy Accuracy Matrix (like Grant's probability tables)
  const gx = 326;
  const gy = 236;
  const cols = 5;
  const rows = 4;
  const cw = 112;
  const ch = 104;
  const gap = 8;

  const colLabels = ['Py', 'TS', 'Rust', 'Go', 'C++'];
  const rowLabels = ['Refactoring', 'Perf Opt', 'Migration', 'Rare Langs'];
  const rowBeats = [1518, 1608, 1686, 1812];
  // 4 measured deficit cells (one per row!)
  const deficits: readonly [number, number, number][] = [
    [0, 2, 0.31],
    [1, 4, 0.28],
    [2, 1, 0.34],
    [3, 2, 0.22],
  ];
  const isDeficit = (r: number, c: number) => deficits.find(([dr, dc]) => dr === r && dc === c);

  // Column labels
  for (let c = 0; c < cols; c++) {
    mono(g, colLabels[c], gx + c * (cw + gap) + cw / 2, gy - 26, 22, intro * 0.88, P.gloss, 'center', 700);
  }

  // Spotlight dimming after deficits are flagged (~1404)
  const flagOn = ramp(f, 1404, 42);
  const queryOn = ramp(f, 1938, 44);

  for (let r = 0; r < rows; r++) {
    const ry = gy + r * (ch + gap);
    const rowHit = ramp(f, rowBeats[r], 28);
    ink(
      g,
      rowLabels[r],
      gx - 22,
      ry + ch / 2,
      22,
      intro * mix(0.85, spot(rowHit, 0.42), flagOn),
      P.white,
      'right',
      'anchor',
      700,
    );
    if (rowHit > 0.01) {
      ink(g, rowLabels[r], gx - 22, ry + ch / 2, 22, intro * rowHit * flagOn, P.orange, 'right', 'anchor', 700);
    }

    for (let c = 0; c < cols; c++) {
      const cx = gx + c * (cw + gap);
      const def = isDeficit(r, c);
      if (def) {
        const [, , acc] = def;
        const a = intro * spot(clamp(rowHit + (1 - flagOn) * 0.65), 0.45);
        gradBox(g, [cx, ry, cw, ch], P.coral, P.orange, a, {
          dir: 'x',
          line: P.white,
          st: 1.4,
          fillAlpha: 0.9,
          main: true,
        });
        mono(g, `${Math.round(acc * 100)}%`, cx + cw / 2, ry + ch / 2, 24, a, P.bg, 'center', 700);
        // Thin Manim SurroundingRectangle locking onto each deficit as named
        frameBox(g, [cx - 4, ry - 4, cw + 8, ch + 8], P.gold, intro * rowHit, {st: 1.8});
      } else {
        const acc = 0.74 + hash(r, c) * 0.2;
        const a = intro * mix(0.84, 0.26, flagOn);
        gradBox(g, [cx, ry, cw, ch], P.blue, P.lightCyan, a, {
          dir: 'y',
          line: P.white,
          st: 1.0,
          fillAlpha: 0.2,
          main: true,
        });
        // Luminous vertical gradient accuracy fill (green -> blue jewel sheen, no cluttered text wall)
        const fillH = (ch - 14) * acc;
        gradBox(g, [cx + 7, ry + ch - 7 - fillH, cw - 14, fillH], P.green, P.blue, a, {
          dir: 'y',
          line: P.lightCyan,
          st: 0,
          fillAlpha: 0.68,
          main: false,
        });
      }
    }
  }

  // Live sliding spotlight scanner sweeping the matrix before locking onto deficits (1050..1460)
  const scanEnv = intro * span(f, 1040, 1510, 26, 30);
  if (scanEnv > 0.004) {
    const pos = cycle(f - 1040, 220) * (rows * cols - 1);
    const scCol = pos % cols;
    const scRow = Math.min(rows - 1, Math.floor(pos / cols));
    const sx = gx + scCol * (cw + gap);
    const sy = gy + scRow * (ch + gap);
    frameBox(g, [sx - 5, sy - 5, cw + 10, ch + 10], P.gold, scanEnv, {st: 2.0});
  }

  ink(g, 'Policy Accuracy Profile', gx + (cols * (cw + gap)) / 2, gy + rows * (ch + gap) + 38, 22, intro * 0.9, P.gloss, 'center', 'gloss');

  // ── Right Apparatus: Floating Constellation of GitHub Repos on 3D Perspective Lake Grid (restored from f62f407)
  const lakeX0 = 1176;
  const lakeY0 = 232;
  const lakeW = 556;
  const lakeH = 442;
  ink(g, 'GitHub Repo & PR Lake', lakeX0 + lakeW / 2, lakeY0 - 26, 23, intro * 0.9, P.white, 'center', 'anchor', 700);

  // Signature 3D perspective lake floor cleanly inside the constellation area (zero text intersection!)
  const lakeCam = makeCam3D({
    yaw: 0,
    pitch: 0.52,
    dist: 5.5,
    cx: lakeX0 + lakeW / 2,
    cy: lakeY0 + lakeH * 0.64,
    scale: 440,
    target: [0, 0, 0],
  });
  drawGrid3D(g, lakeCam, {
    xRange: [-2.3, 2.3],
    yRange: [-1.05, 1.05],
    z: 0,
    stepX: 0.767,
    stepY: 0.525,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.24 * intro,
    borderAlpha: 0.58 * intro,
    st: 1.0,
    main: false,
  });

  // 36 deterministic constellation dots
  const targetIndices = [4, 13, 22, 31];
  const dots: XY[] = Array.from({length: 36}, (_, i) => {
    const colIdx = i % 6;
    const rowIdx = Math.floor(i / 6);
    const jx = (hash(i, 1) - 0.5) * 48;
    const jy = (hash(i, 2) - 0.5) * 40;
    return [lakeX0 + 46 + colIdx * 92 + jx, lakeY0 + 38 + rowIdx * 72 + jy];
  });

  for (let i = 0; i < dots.length; i++) {
    const [dx, dy] = dots[i];
    const tSlot = targetIndices.indexOf(i);
    if (tSlot >= 0) {
      const hit = ramp(f, 1960 + tSlot * 75, 34);
      const baseA = intro * mix(0.42, 0.12, hit);
      g.dot(dx, dy, 6.5, P.blue, baseA, i === 4 || i === 31);
      if (hit > 0.01) {
        g.dot(dx, dy, 9.5, P.gold, intro * hit, true);
        g.path(arc(dx, dy, 16, 0, 2 * Math.PI, 28), P.white, 1.5, intro * hit);
      }
    } else {
      const da = intro * mix(0.45, 0.22, queryOn);
      g.dot(dx, dy, 5.2, P.blue, da, i === 0 || i === 35);
    }
  }

  // 4 Precision Query Curves arcing from deficit cells into matching lake dots (restrained glow=6 on 2 returning pulses)
  for (let i = 0; i < 4; i++) {
    const [dr, dc] = deficits[i];
    const start: XY = [gx + dc * (cw + gap) + cw, gy + dr * (ch + gap) + ch / 2];
    const end = dots[targetIndices[i]];
    const drawT = ramp(f, 1938 + i * 70, 50);
    if (drawT > 0.004) {
      const [p0, c1, c2, p1] = hCtl(start, end);
      g.bezier(p0, c1, c2, p1, P.orange, {st: 2.2, a: intro * 0.92, t: drawT, arrow: true, main: false});
      if (drawT > 0.85) {
        tokenDot(g, hPath(end, start), cycle(f, 105, i * 0.25), P.gold, intro * drawT, 5.5, i === 0 || i === 2 ? 6 : 0);
      }
    }
  }

  ink(
    g,
    '定向回捞补齐短板',
    lakeX0 + lakeW / 2,
    lakeY0 + lakeH + 38,
    21,
    intro * clamp(0.35 + 0.65 * queryOn),
    P.gold,
    'center',
    'gloss',
  );
}

// ── Scene 6: targeted_pipeline_online_failure_mining (frames=2278, stable=[1065, 1937]) ─────
export function targetedOnlineFailureMining(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.45);

  // Top centered decision invariant (writes 1704..1748, complete long before 1937, absent at 1065)
  tex(
    g,
    `${col(P.green, '\\text{Keep}')} \\;\\iff\\; \\text{Policy Rollouts Reproduce } ${col(P.coral, '\\text{Failure}')}`,
    960,
    98,
    34,
    {a: intro * ramp(f, 1698, 22), write: ramp(f, 1704, 44)},
  );

  // Spotlight envelopes: Seeds(280..750), Repo-Fit(750..1160), Harbor+Trap(1160..1660), Trigger Cal(1660..)
  const w1 = span(f, 260, 760, 26, 28);
  const w2 = span(f, 760, 1170, 26, 28);
  const w3 = span(f, 1170, 1670, 26, 28);
  const w4 = ramp(f, 1670, 28);
  const pre = 1 - ramp(f, 260, 26);
  const a1 = intro * spot(clamp(w1 + pre), 0.24);
  const a2 = intro * spot(clamp(w2 + pre), 0.24);
  const a3 = intro * spot(clamp(w3 + pre), 0.24);
  const a4 = intro * spot(clamp(w4 + pre), 0.24);

  // Gliding 1.5px gold Manim SurroundingRectangle tracking Zone 1 -> 2 -> 3 -> 4
  const zBoxes: readonly Bounds[] = [
    [154, 180, 232, 514],
    [432, 180, 316, 514],
    [794, 180, 332, 514],
    [1224, 180, 536, 566],
  ];
  const z12 = lerpBox(zBoxes[0], zBoxes[1], ramp(f, 748, 36));
  const z23 = lerpBox(z12, zBoxes[2], ramp(f, 1158, 36));
  const zCur = lerpBox(z23, zBoxes[3], ramp(f, 1658, 38));
  frameBox(g, zCur, P.gold, intro * ramp(f, 260, 26) * 0.72, {st: 1.5});

  const midY = 472;

  // ── Zone 1 (x = 165..380): De-Identified Pattern Seeds
  ink(g, 'Pattern Seeds', 268, 206, 23, a1, P.coral, 'center', 'anchor', 700);
  ink(g, '脱敏失败模式', 268, 238, 20, a1 * 0.85, P.gloss, 'center', 'gloss');
  for (let i = 0; i < 4; i++) {
    const drift = cycle(f, 190, i * 0.25);
    const sx = mix(172, 342, drift);
    const sy = 296 + i * 96 + Math.sin(drift * Math.PI * 2 + i) * 6;
    const env = a1 * clamp(drift / 0.14) * clamp((1 - drift) / 0.14);
    matteBox(g, [sx, sy, 48, 28], P.coral, env, {line: P.white, st: 1.2, fillAlpha: 0.86, main: i === 0 || i === 3});
  }
  // Anchor bracket on left so stableFrames always holds left bound cleanly
  g.line([172, 282, 172, 668], P.coral, 2, a1 * 0.65, false, true);

  // ── Zone 2 (x = 445..735): Converging Jewel Repo-Fit Sieve
  ink(g, 'Repo-Fit Sieve', 590, 206, 23, a2, P.cyan, 'center', 'anchor', 700);
  ink(g, '仓库自然适配筛', 590, 238, 20, a2 * 0.85, P.gloss, 'center', 'gloss');
  // Subtle translucent gradient interior sheen for the converging funnel
  g.poly(
    [
      [448, 280],
      [728, 408],
      [728, 536],
      [448, 668],
    ],
    {fill: P.blue, fill2: P.cyan, a: a2, fillAlpha: 0.14, main: false},
  );
  // Converging funnel walls
  g.line([448, 280, 728, 408], P.white, 1.8, a2 * 0.88, false, true);
  g.line([448, 668, 728, 536], P.white, 1.8, a2 * 0.88, false, true);
  // 3 sieve vertical filter bars inside funnel
  for (let k = 0; k < 3; k++) {
    const bx = 516 + k * 74;
    const topY = mix(280, 408, (bx - 448) / 280);
    const botY = mix(668, 536, (bx - 448) / 280);
    g.line([bx, topY + 12, bx, botY - 12], P.cyan, 1.5, a2 * 0.72, false, false, true);
  }
  // Non-matching grey dots dropping cleanly out the bottom of the sieve
  for (let k = 0; k < 2; k++) {
    const u = cycle(f, 150, k * 0.5);
    const dx = 540 + k * 70;
    const dy = mix(594, 724, u);
    g.dot(dx, dy, 5.5, P.axis, a2 * clamp(1 - u));
  }
  // Single hero fit seed gliding cleanly through center (restrained glow=6.5)
  tokenDot(g, [[430, midY], [770, midY]], cycle(f, 120), P.cyan, a2, 6.5, 6.5);

  // ── Zone 3 (x = 790..1130): Harbor Task + Alt + Trap Synthesis
  ink(g, 'Harbor + Trap', 960, 206, 23, a3, P.gold, 'center', 'anchor', 700);
  ink(g, '完整任务与陷阱', 960, 238, 20, a3 * 0.85, P.gloss, 'center', 'gloss');
  const hY = midY - 62;
  gradBox(g, [816, hY, 90, 56], P.blue, P.lightCyan, a3, {line: P.white, st: 1.25, fillAlpha: 0.9, main: true});
  ink(g, 'Q', 861, hY + 29, 23, a3, P.bg, 'center', 'anchor', 700);
  gradBox(g, [915, hY, 90, 56], P.cyan, P.green, a3, {line: P.white, st: 1.25, fillAlpha: 0.9, main: true});
  ink(g, 'W', 960, hY + 29, 23, a3, P.bg, 'center', 'anchor', 700);
  gradBox(g, [1014, hY, 90, 56], P.coral, P.orange, a3, {line: P.white, st: 1.25, fillAlpha: 0.9, main: true});
  ink(g, 'V', 1059, hY + 29, 23, a3, P.bg, 'center', 'anchor', 700);

  // Alt & Trap attachment chips below
  const altOn = ramp(f, 1422, 28);
  const trapOn = ramp(f, 1554, 28);
  gradBox(g, [826, midY + 24, 122, 48], P.cyan, P.green, a3 * spot(altOn, 0.35), {
    line: P.white,
    st: 1.25,
    fillAlpha: 0.28,
    main: true,
  });
  ink(g, 'Alt', 887, midY + 49, 21, a3 * spot(altOn, 0.35), P.green, 'center', 'anchor', 700);

  gradBox(g, [972, midY + 24, 122, 48], P.gold, P.orange, a3 * spot(trapOn, 0.35), {
    line: P.white,
    st: 1.25,
    fillAlpha: 0.28,
    main: true,
  });
  ink(g, 'Trap', 1033, midY + 49, 21, a3 * spot(trapOn, 0.35), P.orange, 'center', 'anchor', 700);

  // Connecting arrow into Trigger Calibration Gate
  g.line([1126, midY, 1224, midY], P.white, 1.8, intro * 0.72, true);

  // ── Zone 4 (x = 1240..1760): Target-Model Trigger Calibration (Live N Rollouts!)
  ink(g, 'Trigger Calibration', 1500, 206, 23, a4, P.gold, 'center', 'anchor', 700);
  ink(g, '目标策略触发校准', 1500, 238, 20, a4 * 0.85, P.gloss, 'center', 'gloss');

  const rollPhase = ramp(f, 1740, 280);
  // Upper lane: Failure reproduces in 3/5 rollouts -> Emerald Keep!
  const upY = 346;
  g.bezier([1224, midY], [1268, midY], [1268, upY], [1316, upY], P.green, {st: 2.0, a: a4 * 0.88, arrow: true, main: true});
  const upperHits = [true, false, true, true, false];
  for (let i = 0; i < 5; i++) {
    const rx = 1344 + i * 44;
    const ticked = ramp(f, 1750 + i * 38, 22);
    const fill = upperHits[i] ? P.orange : P.axis;
    fadeMatteBox(g, [rx, upY - 18, 32, 36], P.axis, fill, ticked, a4, {
      line: P.white,
      st: 1.1,
      fillAlpha: upperHits[i] ? 0.88 : 0.28,
      main: i === 0 || i === 4,
    });
  }
  const keepOn = ramp(f, 1980, 32);
  matteBox(g, [1586, upY - 26, 152, 52], P.green, a4 * spot(keepOn, 0.35), {
    line: P.white,
    st: 1.4,
    fillAlpha: 0.88,
    main: true,
  });
  checkMark(g, 1618, upY, 16, P.bg, a4 * spot(keepOn, 0.35));
  ink(g, 'Keep', 1674, upY + 1, 23, a4 * spot(keepOn, 0.35), P.bg, 'center', 'anchor', 700);
  ink(g, 'Error Reproduces', 1500, upY - 46, 20, a4 * clamp(0.35 + 0.65 * rollPhase), P.green, 'center', 'gloss');

  // Lower lane: 0/5 rollouts reproduce -> Clean drop-out Discard!
  const loY = 602;
  const dropPhase = ramp(f, 1850, 90);
  g.bezier([1224, midY], [1268, midY], [1268, loY], [1316, loY], P.coral, {st: 2.0, a: a4 * 0.85, arrow: true, main: true});
  for (let i = 0; i < 5; i++) {
    const rx = 1344 + i * 44;
    matteBox(g, [rx, loY - 18, 32, 36], P.axis, a4 * 0.62, {
      line: P.white,
      st: 1.1,
      fillAlpha: 0.22,
      main: i === 0 || i === 4,
    });
  }
  // Discarded tile drops straight downward off the lane
  const dropOffY = loY + 56 * dropPhase;
  const dropA = a4 * mix(0.85, 0.38, dropPhase);
  matteBox(g, [1586, dropOffY - 26, 152, 52], P.coral, dropA, {
    line: P.white,
    st: 1.3,
    fillAlpha: 0.24,
    main: true,
  });
  crossMark(g, 1614, dropOffY, 15, P.coral, dropA);
  ink(g, 'Discard', 1674, dropOffY + 1, 22, dropA, P.coral, 'center', 'anchor', 700);
  ink(
    g,
    '绝不人为加难',
    1510,
    724,
    20,
    a4 * clamp(0.35 + 0.65 * ramp(f, 2080, 32)),
    P.coral,
    'center',
    'gloss',
  );
}

// ── Scene 7: targeted_pipeline_workspace_replay (frames=2469, stable=[1139, 2099]) ──────────
export function targetedWorkspaceReplay(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.45);

  // Subtle floating concept heading (no header bar, no pill)
  ink(g, 'Workspace Snapshot Replay', 960, 82, 34, intro, P.white, 'center', 'anchor', 700);
  ink(g, '工作区快照回放与共训平衡', 960, 118, 21, intro * 0.85, P.gloss, 'center', 'gloss');

  // Spotlight transition: Left snapshot lift/sanitize (0..1760) -> Right balance scale (1760..2469)
  const rightFocus = ramp(f, 1770, 44);
  const aLeft = intro * spot(1 - rightFocus, 0.24);
  const aRight = intro * spot(rightFocus, 0.24);

  // ── Left Hero Object: Exploded 3-Layer Snapshot Lift + Dedicated Central Sanitization Corridor
  const sx = 212;
  const sw = 576;
  const baseLineY = 668;
  const lift = ramp(f, 680, 90); // Stack lifts smoothly off the local workspace floor

  // Local workspace floor hairline
  g.line([sx - 32, baseLineY, sx + sw + 32, baseLineY], P.axis, 1.6, aLeft * 0.72, false, true);
  ink(g, '本地工作区', sx + sw / 2, baseLineY + 34, 20, aLeft * 0.85, P.gloss, 'center', 'gloss');

  const strata: readonly [string, string, Ink, Ink, number, number][] = [
    ['Local Diffs', '跨文件未提交改动', P.cyan, P.green, 578, 496],
    ['Build Cache', '构建缓存态', P.blue, P.lightCyan, 492, 404],
    ['Dependency Tree', '本地依赖树', P.blue, P.cyan, 406, 312],
  ];

  // Gold redaction sweep restricted strictly to the open central corridor [422..584] between left & right labels!
  const corrX0 = 422;
  const corrX1 = 584;
  const sweepT = ramp(f, 1008, 180);
  const sweepX = mix(corrX0, corrX1, sweepT);
  const sweepVis = aLeft * span(f, 995, 1240, 20, 30);

  for (let i = 0; i < strata.length; i++) {
    const [en, zh, c1, c2, y0, y1] = strata[i];
    const y = mix(y0, y1, lift);
    gradBox(g, [sx, y, sw, 64], c1, c2, aLeft, {
      dir: 'x',
      line: P.white,
      st: 1.35,
      fillAlpha: 0.28,
      main: true,
    });
    ink(g, en, sx + 22, y + 33, 22, aLeft, P.white, 'left', 'anchor', 700);
    ink(g, zh, sx + sw - 22, y + 33, 20, aLeft * 0.88, P.gloss, 'right', 'gloss');
  }

  // 3 sensitive/solution-leaking coral chips seated cleanly inside the central corridor — erased ahead of the gold beam!
  const leaks: readonly [number, number][] = [
    [468, mix(438, 344, lift)],
    [504, mix(524, 436, lift)],
    [540, mix(610, 528, lift)],
  ];
  for (const [lx, ly] of leaks) {
    // Finish erasing 24px before beam reaches chip center so vertical beam never cuts across "Leak" text
    const erased = clamp((sweepX - (lx - 44)) / 18);
    const la = aLeft * (1 - erased);
    if (la > 0.004) {
      matteBox(g, [lx - 30, ly - 15, 60, 30], P.coral, la, {line: P.white, st: 1.1, fillAlpha: 0.9, main: false});
      ink(g, 'Leak', lx, ly + 1, 20, la, P.bg, 'center', 'anchor', 700);
    }
  }
  if (sweepVis > 0.004) {
    g.line([corrX0, 290, corrX1, 290], P.gold, 1.2, sweepVis * 0.55);
    g.line([sweepX, 290, sweepX, 574], P.gold, 2.8, sweepVis);
    ink(g, '脱敏', (corrX0 + corrX1) / 2, 266, 20, sweepVis, P.gold, 'center', 'anchor', 700);
  }

  // Synthesized Spec & Regression Tests cap locking onto sanitized snapshot (1470..1720)
  const capOn = ramp(f, 1470, 44);
  if (capOn > 0.004) {
    const capY = mix(170, 220, capOn);
    matteBox(g, [sx, capY, 276, 56], P.white, aLeft * capOn, {line: P.white, st: 1.4, fillAlpha: 0.14, main: true});
    ink(g, 'Agnostic Spec', sx + 138, capY + 29, 21, aLeft * capOn, P.white, 'center', 'anchor', 700);

    matteBox(g, [sx + 300, capY, 276, 56], P.green, aLeft * capOn, {line: P.white, st: 1.4, fillAlpha: 0.84, main: true});
    ink(g, 'Regression Tests', sx + 438, capY + 29, 21, aLeft * capOn, P.bg, 'center', 'anchor', 700);
  }

  // Gliding 1.5px gold Manim SurroundingRectangle: sanitized stack cap -> equilibrium readout on right
  const stackBox: Bounds = [sx - 10, 210, sw + 20, 362];
  const eqBox: Bounds = [1252, 246, 320, 92];
  const glideToEq = ramp(f, 1770, 56);
  const trackFrameA = intro * ramp(f, 1495, 28) * 0.76;
  if (trackFrameA > 0.004) {
    frameBox(g, lerpBox(stackBox, eqBox, glideToEq), P.gold, trackFrameA, {st: 1.5});
  }

  // ── Right Hero Object: Minimalist Living Fulcrum Balance Scale (Targeted vs Broad Standard Pool)
  const fx = 1412;
  const fy = 594;
  const halfBeam = 264;

  // Fulcrum triangle resting cleanly on pure black with subtle depth gradient
  g.poly(
    [
      [fx, fy],
      [fx - 34, fy + 64],
      [fx + 34, fy + 64],
    ],
    {fill: P.blue, fill2: P.bg, line: P.white, st: 1.4, a: aRight, fillAlpha: 0.45, main: true},
  );
  g.line([fx - 90, fy + 64, fx + 90, fy + 64], P.white, 1.6, aRight * 0.85, false, true);

  // Physical tilt dynamics: Targeted lands first (tips left), then Standard Pool restores smooth equilibrium!
  const targetDrop = ramp(f, 1810, 48);
  const broadDrop = ramp(f, 1974, 64);
  const settleOsc = broadDrop > 0.01 ? Math.exp(-3.4 * broadDrop) * Math.sin(broadDrop * Math.PI * 3) * 0.05 : 0;
  const angle = -0.14 * targetDrop * (1 - broadDrop) + settleOsc;

  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const lx = fx - halfBeam * cosA;
  const ly = fy - halfBeam * sinA;
  const rx = fx + halfBeam * cosA;
  const ry = fy + halfBeam * sinA;

  // Balance beam + restrained focal pivot dot (glow=6)
  g.line([lx, ly, rx, ry], P.white, 2.8, aRight, false, true);
  focalDot(g, fx, fy, 6.5, P.gold, aRight, 6);

  // Left Pan: Targeted Batch (luminous gold -> orange gradient blocks)
  g.line([lx - 78, ly, lx + 78, ly], P.gold, 2.2, aRight);
  const tDropY = mix(-80, 0, targetDrop);
  for (let k = 0; k < 2; k++) {
    gradBox(g, [lx - 62, ly - 44 * (k + 1) - 6 + tDropY, 124, 38], P.gold, P.orange, aRight * clamp(0.35 + 0.65 * targetDrop), {
      dir: 'x',
      line: P.white,
      st: 1.25,
      fillAlpha: 0.9,
      main: k === 1,
    });
  }
  ink(g, 'Targeted', lx, ly + 36, 22, aRight, P.gold, 'center', 'anchor', 700);
  ink(g, '靶向补强批次', lx, ly + 66, 20, aRight * 0.85, P.gloss, 'center', 'gloss');

  // Right Pan: Broad Standard Pool (luminous blue -> lightCyan gradient blocks)
  g.line([rx - 78, ry, rx + 78, ry], P.cyan, 2.2, aRight);
  const bDropY = mix(-90, 0, broadDrop);
  for (let k = 0; k < 3; k++) {
    gradBox(g, [rx - 66, ry - 38 * (k + 1) - 6 + bDropY, 132, 32], P.blue, P.lightCyan, aRight * clamp(0.35 + 0.65 * broadDrop), {
      dir: 'x',
      line: P.white,
      st: 1.25,
      fillAlpha: 0.88,
      main: k === 2,
    });
  }
  ink(g, 'Broad Pool', rx, ry + 36, 22, aRight, P.cyan, 'center', 'anchor', 700);
  ink(g, '标准宽池共训', rx, ry + 66, 20, aRight * 0.85, P.gloss, 'center', 'gloss');

  // Equilibrium check above fulcrum once balanced
  const eqOn = ramp(f, 2110, 34);
  checkMark(g, fx - 124, 276, 18, P.green, aRight * eqOn);
  ink(g, 'Zero Distribution Shift', fx + 12, 277, 23, aRight * eqOn, P.green, 'center', 'anchor', 700);
  ink(g, '防止分布偏移与通用能力回退', fx, 314, 20, aRight * eqOn * 0.88, P.gloss, 'center', 'gloss');
}
