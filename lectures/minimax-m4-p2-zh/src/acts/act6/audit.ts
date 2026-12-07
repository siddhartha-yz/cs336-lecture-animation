// Scenes 10–12 · Refined 3B1B Cinema Honest Audit Radar, Appendix B Checklist, and 3D Perspective Unfolding Bridge.
import {drawGrid3D, drawSurface3D, makeCam3D} from '../../cinema3d';
import {
  P, checkMark, clamp, counted, cycle, gradBar, hPath, ink, lin, mattePulse, mix, mono,
  ramp, spotlight, surround, xAxisTicks,
  type Draw, type Ink, type XY,
} from './kit';

// ── Scene 10 · open_vs_proprietary_gap_honest_audit (frames = 2074, stableFrames = [972, 1763]) ──
const RADAR_AXES: readonly [label: string, m4: number, prop: number, gapFocus: boolean][] = [
  ['Finance (64.1)', 0.95, 0.97, false],
  ['Chip (94.3)', 0.94, 0.98, false],
  ['Design HTML', 0.96, 0.97, false],
  ['OSWorld (80.0)', 0.92, 0.94, false],
  ['Research & Sys', 0.84, 0.92, false],
  ['Multi-File Coding', 0.56, 0.96, true],
];

const CODING_GAPS: readonly [name: string, m4: number, prop: number, st: number, en: number][] = [
  ['SWE-Marathon v1.2', 44.0, 73.3, 1134, 1380],
  ['Frontier SWE-v2', 38.8, 69.9, 1392, 1640],
  ['Code++ (Internal)', 50.3, 86.5, 1662, 1840],
];

export const candidAudit: Draw = (g, b) => {
  const f = b.frame;
  const intro = ramp(f, 0, 26);
  const restoreAll = ramp(f, 1842, 40);
  g.camera(mix(1, 1.006, lin(f, 0, b.row.frames)), 0, 0, [960, 445]);

  ink(g, 'Table 2', 1760, 74, 18, 0.4 * intro, P.gloss, 'right', 'source');
  ink(g, 'Candid Frontier Audit · 冷静审计', 960, 76, 28, intro, P.white, 'center', 'anchor', 700);

  // ── Left Stage: Crisp Matte 6-Axis Frontier Radar directly on Pure Black (ZERO outer frame!) ──
  const radA = Math.max(intro * 0.4, ramp(f, 108, 34));
  const m4PolyT = ramp(f, 216, 48);
  const propPolyT = ramp(f, 438, 48);
  const gapHi = ramp(f, 810, 44);

  // Minimal floating legend above radar (y = 148)
  g.dot(210, 148, 5.5, P.green, radA);
  ink(g, 'MiniMax-M4', 228, 148, 20, radA, P.green, 'left', 'anchor', 700);
  g.dot(414, 148, 5.5, P.purple, radA);
  ink(g, 'Proprietary Frontier', 432, 148, 20, radA, P.purple, 'left', 'anchor', 700);
  g.dot(684, 148, 5.5, P.coral, Math.max(0.35 * radA, gapHi));
  ink(g, 'Coding Gap', 702, 148, 20, Math.max(0.35 * radA, gapHi), P.coral, 'left', 'anchor', 700);

  const cx = 492;
  const cy = 492;
  const R = 224;

  // Concentric hexagonal guide rings (25%, 50%, 75%, 100%)
  for (const frac of [0.25, 0.5, 0.75, 1.0]) {
    const ring: XY[] = RADAR_AXES.map((_, i) => {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / 6;
      return [cx + R * frac * Math.cos(ang), cy + R * frac * Math.sin(ang)];
    });
    g.poly(ring, {
      line: P.axis,
      st: frac === 1 ? 1.4 : 1,
      a: (frac === 1 ? 0.55 : 0.28) * radA,
      fillAlpha: 0,
      main: frac === 1,
    });
  }

  // Spokes & clean outer labels
  RADAR_AXES.forEach(([lbl, , , isGap], i) => {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / 6;
    const x1 = cx + R * Math.cos(ang);
    const y1 = cy + R * Math.sin(ang);
    g.line(
      [cx, cy, x1, y1],
      isGap ? P.coral : P.axis,
      isGap ? 2 : 1,
      (isGap ? mix(0.45, 0.95, gapHi) : 0.38) * radA,
    );
    const lx = cx + (R + 28) * Math.cos(ang);
    const ly = cy + (R + 26) * Math.sin(ang);
    const align: 'left' | 'center' | 'right' = Math.abs(Math.cos(ang)) < 0.2 ? 'center' : Math.cos(ang) > 0 ? 'left' : 'right';
    const xPad = align === 'left' ? 6 : align === 'right' ? -6 : 0;
    const yPad = Math.sin(ang) < -0.8 ? -8 : Math.sin(ang) > 0.8 ? 10 : 0;
    ink(g, lbl, lx + xPad, ly + yPad, 20, radA, isGap ? P.coral : P.white, align, 'anchor', isGap ? 700 : 400);
  });

  // Proprietary Frontier Polygon (smooth adjacent-hue purple -> magenta translucent layer)
  if (propPolyT > 0.01) {
    const propPts: XY[] = RADAR_AXES.map(([, , pv], i) => {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / 6;
      const r = R * pv * propPolyT;
      return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
    });
    g.poly(propPts, {fill: P.purple, fill2: P.magenta, line: P.magenta, st: 2.2, a: 0.9 * propPolyT, fillAlpha: 0.18, main: false});
  }

  // MiniMax-M4 Polygon (smooth adjacent-hue green -> cyan luminous layer + gold border)
  if (m4PolyT > 0.01) {
    const m4Pts: XY[] = RADAR_AXES.map(([, mv], i) => {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / 6;
      const r = R * mv * m4PolyT;
      return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
    });
    g.poly(m4Pts, {fill: P.green, fill2: P.cyan, line: P.gold, st: 2.6, a: 0.95 * m4PolyT, fillAlpha: 0.25, main: false});
    m4Pts.forEach(([px, py]) => g.dot(px, py, 4.8, P.gold, m4PolyT));
  }

  // Crisp coral gap arrow directly along the Multi-File Coding spoke (1 focal hero dot glow = 6)
  if (gapHi > 0.01) {
    const ang = -Math.PI / 2 + (5 * Math.PI * 2) / 6;
    const pM4: XY = [cx + R * 0.56 * Math.cos(ang), cy + R * 0.56 * Math.sin(ang)];
    const pPr: XY = [cx + R * 0.96 * Math.cos(ang), cy + R * 0.96 * Math.sin(ang)];
    g.line([pM4[0], pM4[1], pPr[0], pPr[1]], P.coral, 3.8, gapHi, true);
    g.dot(pM4[0], pM4[1], 6.5, P.coral, gapHi, false, 6);
    g.dot(pM4[0], pM4[1], 2.5, P.white, gapHi);
  }

  // Quiet vertical hairline separating radar and gap bars
  g.line([940, 176, 940, 760], P.axis, 1, 0.32 * intro);

  // ── Right Stage: Concise Strength Line + 3 Candid Horizontal Gap Bars on Pure Black (ZERO boxes!) ──
  const strA = Math.max(intro * 0.3, ramp(f, 300, 34)) * mix(1, 0.45, ramp(f, 960, 40) * (1 - restoreAll));
  checkMark(g, 1004, 212, 16, P.green, strA, 1);
  ink(g, '27 / 30 Open-Weight SOTA', 1034, 212, 26, strA, P.green, 'left', 'anchor', 700);
  ink(g, 'Parity: Finance 64.1, Chip 94.3, HTML 1,440, OSWorld 80.0', 1004, 256, 20, strA, P.gloss, 'left', 'gloss');

  g.line([1004, 298, 1764, 298], P.axis, 1, 0.35 * intro);

  const gapStageA = Math.max(intro * 0.25, ramp(f, 834, 34));
  ink(g, 'Remaining Multi-File Coding Gap', 1004, 342, 24, gapStageA, P.coral, 'left', 'anchor', 700);
  ink(g, '超难软工差距', 1764, 342, 20, 0.8 * gapStageA, P.gloss, 'right', 'gloss');

  const gx = 1220;
  const gw = 386;
  // Pure 3B1B matte baseline + crisp bottom x-axis ticks (zero vertical gridlines slicing through -29.3 / -31.1!)
  g.line([gx, 382, gx, 724], P.white, 1.5, 0.78 * gapStageA, false, true);
  xAxisTicks(g, gx, gx + gw, 724, [0, 50, 100], 100, gapStageA, {labelY: 750});

  CODING_GAPS.forEach(([name, m4v, pv, st, en], i) => {
    const ry = 414 + i * 108;
    const t = ramp(f, st, 42);
    const sp = spotlight(f, st - 16, en, {low: 0.24, pad: 24, restore: restoreAll});
    const a = Math.max(gapStageA * 0.28, t) * sp;

    ink(g, name, gx - 18, ry + 18, 21, a, P.white, 'right', 'anchor', 700);

    // Proprietary frontier extent (smooth purple -> magenta translucent layer + crisp coral outline)
    const pW = (pv / 100) * gw * t;
    const mW = (m4v / 100) * gw * t;
    if (pW > 1) {
      g.poly(
        [
          [gx, ry],
          [gx + pW, ry],
          [gx + pW, ry + 36],
          [gx, ry + 36],
        ],
        {fill: P.purple, fill2: P.magenta, line: P.coral, st: 1.4, a: a * t, fillAlpha: 0.28, main: true},
      );
    }
    // Luminous coral -> orange top cap ribbon highlighting the open gap span
    if (pW - mW > 2) {
      gradBar(g, gx + mW, ry, pW - mW, 5, P.coral, P.orange, 0.9 * a * t, {dir: 'x', st: 0, main: false});
    }
    // M4 luminous adjacent-hue foreground bar (blue -> lightCyan, crisp 1px white border, glow = 0)
    if (mW > 1) gradBar(g, gx, ry, mW, 36, P.blue, P.lightCyan, a * t, {dir: 'x', outline: P.white, st: 1, main: true});

    // Crisp readout cleanly to the right
    mono(g, `${counted(m4v, t, 1)} vs ${counted(pv, t, 1)}`, gx + gw + 18, ry + 18, 22, a * t, P.coral, 'left', 700);

    // Subtle gap label directly above the open gap segment
    if (t > 0.15) {
      const gapDelta = (pv - m4v).toFixed(1);
      mono(g, `-${gapDelta}`, gx + (mW + pW) * 0.5, ry - 16, 20, a * t, P.coral, 'center', 700);
    }
  });

  ink(g, 'Naming both strengths and gaps keeps evaluation honest', 1384, 804, 20, ramp(f, 1842, 36), P.gold, 'center', 'anchor', 400);
};

// ── Scene 11 · eval_protocols_transparency_app_b (frames = 1970, stableFrames = [904, 1674]) ──
type AuditItem = {
  title: string;
  zh: string;
  detail: string;
  color: Ink;
  st: number;
  en: number;
  hasStrip?: boolean;
};

const APP_B_ITEMS: readonly AuditItem[] = [
  {
    title: 'Harnesses & Prompts',
    zh: '框架与提示词全归档',
    detail: '30 / 30 Documented (T = 1.0, top-p = 0.95)',
    color: P.cyan,
    st: 210,
    en: 610,
  },
  {
    title: 'AutoEval vs Human Arenas',
    zh: '自动测试与人类盲测分轨',
    detail: '27 Deterministic Suites, 3 Blind Elo Arenas',
    color: P.green,
    st: 624,
    en: 950,
    hasStrip: true,
  },
  {
    title: 'Offline vs Full Set',
    zh: '显式标注跨口径差异',
    detail: 'OSWorld v2.1: Fable 5.2 (89.3) → Offline Set',
    color: P.gold,
    st: 960,
    en: 1360,
  },
  {
    title: 'Reproducible Snapshots',
    zh: '动态基线快照如实记录',
    detail: 'Agent Arena Baseline Updates Documented',
    color: P.purple,
    st: 1380,
    en: 1710,
  },
];

export const appendixBTransparency: Draw = (g, b) => {
  const f = b.frame;
  const intro = ramp(f, 0, 26);
  const restoreAll = ramp(f, 1716, 38);
  g.camera(mix(1, 1.006, lin(f, 0, b.row.frames)), 0, 0, [960, 445]);

  ink(g, 'Appendix B', 1720, 74, 18, 0.4 * intro, P.gloss, 'right', 'source');
  ink(g, 'Protocol Transparency · 评测协议全透明', 960, 82, 30, intro, P.white, 'center', 'anchor', 700);

  // Vertical verification timeline spine floating directly on pure black (x = 264, y = 216..696)
  const spineX = 264;
  const y0 = 216;
  const rowStep = 160;
  const spineBottom = y0 + rowStep * 3;
  g.line([spineX, y0, spineX, spineBottom], P.axis, 1.5, 0.4 * intro, false, true);

  // Smooth continuous progress tracer along the spine + 1 focal moving hero head dot (glow = 6)
  const progT =
    (ramp(f, 210, 40) + ramp(f, 624, 40) + ramp(f, 960, 40) + ramp(f, 1380, 40)) / 4;
  const progY = mix(y0, spineBottom, clamp(progT));
  if (progY > y0 + 2) {
    g.line([spineX, y0, spineX, progY], P.gold, 2.5, 0.9 * intro);
    g.dot(spineX, progY, 6, P.gold, 0.95 * intro, false, 6);
    g.dot(spineX, progY, 2.4, P.white, 0.95 * intro);
  }

  APP_B_ITEMS.forEach((item, i) => {
    const cy = y0 + i * rowStep;
    const enter = ramp(f, item.st, 32);
    const tick = ramp(f, item.st + 24, 30);
    const sp = spotlight(f, item.st, item.en, {low: 0.24, pad: 26, restore: restoreAll});
    const a = Math.max(intro * 0.22, enter) * sp;

    // Quiet horizontal hairline rule beneath each row (NO outer card boxes!)
    if (i < APP_B_ITEMS.length - 1) {
      g.line([324, cy + 80, 1720, cy + 80], P.axis, 1, 0.24 * intro, false, true);
    }

    // Crisp circular checkpoint & ticking matte checkmark on the spine
    g.dot(spineX, cy, 18, P.bg, Math.max(0.5 * intro, a));
    g.rect([spineX - 16, cy - 16, 32, 32], item.color, 1.8, a, true);
    checkMark(g, spineX - 9, cy + 1, 18, item.color, a, tick);

    // Title & concise Chinese gloss on left
    ink(g, item.title, 328, cy - 14, 26, a, P.white, 'left', 'anchor', 700);
    ink(g, item.zh, 328, cy + 24, 21, a, item.color, 'left', 'gloss');

    // Proof detail on right
    ink(g, item.detail, 1720, item.hasStrip ? cy - 14 : cy, 22, a, P.gloss, 'right', 'anchor', 400);

    // Echo of Scene 1's 30-block jewel strip on Row 2: 27 blue->lightCyan deterministic + 3 gold->orange blind arenas!
    if (item.hasStrip && enter > 0.02) {
      const sx = 1240;
      const sy = cy + 16;
      const bw = 16; // 30 * 16 = 480px (1240..1720)
      for (let k = 0; k < 30; k++) {
        const isArena = k >= 27;
        const cellA = a * clamp(enter * 30 - k * 0.6);
        if (cellA > 0.01) {
          gradBar(
            g,
            sx + k * bw,
            sy,
            bw - 1,
            18,
            isArena ? P.gold : P.lightCyan,
            isArena ? P.orange : P.blue,
            cellA,
            {dir: 'y', outline: P.white, st: 0.8, main: true},
          );
        }
      }
    }
  });

  // Clean closing principle line floating in pure black (split cleanly without middot spam)
  ink(
    g,
    'Reproducible benchmark reporting matters as much as headline scores',
    960,
    792,
    22,
    restoreAll,
    P.gold,
    'center',
    'anchor',
    700,
  );
  ink(
    g,
    '可复现口径同等重要',
    960,
    826,
    20,
    0.84 * restoreAll,
    P.gloss,
    'center',
    'gloss',
  );
};

// ── Scene 12 · benchmarks_to_real_world_bridge (frames = 1761, stableFrames = [827, 1497]) ──
// Zero chapter-number meta-text anywhere in this scene.
type TrackSpec = readonly [name: string, detail: string, color: Ink, st: number];
const REAL_TRACKS: readonly TrackSpec[] = [
  ['3D / Video', 'Physical Geometry & Rendering — 5 m Arch, LiDAR 0.30 m', P.cyan, 870],
  ['Cryptanalysis', 'Security Audit & Formal Proof — 556 Vulns, Lean 4', P.purple, 960],
  ['Finance Data Rooms', '100-File Institutional Audit — 621,255 Rows, 0 Errors', P.gold, 1050],
  ['7 nm EDA', 'Full-Stack RTL-to-GDS — 7-Tool Physical Flow', P.green, 1194],
  ['Live Silicon', '100 MHz FPGA Bring-Up — Real Running Hardware', P.coral, 1272],
];

export const realWorldBridge: Draw = (g, b) => {
  const f = b.frame;
  const intro = ramp(f, 0, 26);
  // Smooth kinetic zoom-out & unfold morph (540..666, completes cleanly BEFORE stableFrame 827!)
  const unfoldT = ramp(f, 540, 126);
  const fullT = ramp(f, 1340, 40);

  // ── Restored f62f407 3D Perspective Stage (cinema3d.ts): parting standardized leaderboard floor wings ──
  // Subtle atmospheric 3D floor planes + wireframe wings open smoothly with unfoldT, staying clean of text lines.
  const cam = makeCam3D({
    yaw: mix(-0.18, 0.0, unfoldT),
    pitch: mix(0.46, 0.34, unfoldT),
    dist: mix(5.8, 5.1, unfoldT),
    cx: 960,
    cy: 472,
    scale: 880,
    target: [0, 0, 0],
  });
  const wingShift = mix(0.0, 0.92, unfoldT);
  const surfAlpha = mix(0.22, 0.13, unfoldT) * intro;
  drawSurface3D(g, cam, () => -0.66, [-2.6 - wingShift, -0.08 - wingShift], [-1.4, 1.4], {
    nu: 5,
    nv: 5,
    color: P.blue,
    color2: P.cyan,
    wireColor: P.cyan,
    wireSt: 0.85,
    a: surfAlpha,
    shadeStrength: 0.35,
    yMaxScreen: 860,
    main: false,
  });
  drawSurface3D(g, cam, () => -0.66, [0.08 + wingShift, 2.6 + wingShift], [-1.4, 1.4], {
    nu: 5,
    nv: 5,
    color: P.blue,
    color2: P.cyan,
    wireColor: P.cyan,
    wireSt: 0.85,
    a: surfAlpha,
    shadeStrength: 0.35,
    yMaxScreen: 860,
    main: false,
  });
  const gridAlpha = mix(0.18, 0.12, unfoldT) * intro;
  const borderAlpha = mix(0.21, 0.18, unfoldT) * intro;
  drawGrid3D(g, cam, {
    xRange: [-2.6 - wingShift, -0.08 - wingShift],
    yRange: [-1.4, 1.4],
    z: -0.65,
    stepX: 0.5,
    stepY: 0.5,
    color: P.blue,
    borderColor: P.cyan,
    a: gridAlpha,
    borderAlpha,
    main: false,
  });
  drawGrid3D(g, cam, {
    xRange: [0.08 + wingShift, 2.6 + wingShift],
    yRange: [-1.4, 1.4],
    z: -0.65,
    stepX: 0.5,
    stepY: 0.5,
    color: P.blue,
    borderColor: P.cyan,
    a: gridAlpha,
    borderAlpha,
    main: false,
  });

  // ── Phase 1 -> 2: Crisp 10-Minute Bounded 6x5 Benchmark Grid zooming out to the left ──
  const gx = mix(660, 160, unfoldT);
  const gy = mix(244, 366, unfoldT);
  const gw = mix(600, 210, unfoldT);
  const gh = mix(360, 140, unfoldT);
  const cols = 6;
  const rows = 5;
  const cw = gw / cols;
  const ch = gh / rows;
  const gridA = intro * mix(0.92, 0.62, unfoldT);

  // Outer crisp matte boundary of the 30-task bounded exam
  surround(g, gx, gy, gw, gh, P.cyan, gridA, 1.8);
  // Crisp interior 6x5 grid lines (pure matte, main: true)
  for (let c = 1; c < cols; c++) {
    g.line([gx + c * cw, gy, gx + c * cw, gy + gh], P.cyan, 1, 0.45 * gridA, false, true);
  }
  for (let r = 1; r < rows; r++) {
    g.line([gx, gy + r * ch, gx + gw, gy + r * ch], P.cyan, 1, 0.45 * gridA, false, true);
  }
  // Luminous smooth adjacent-hue unit cells matching Scene 1's 5 domain gradient pairs
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const [topC, botC]: readonly [Ink, Ink] =
        idx < 11
          ? [P.lightCyan, P.blue]
          : idx < 17
            ? [P.lightCyan, P.cyan]
            : idx < 21
              ? [P.green, P.blue]
              : idx < 23
                ? [P.magenta, P.purple]
                : [P.gold, P.orange];
      gradBar(
        g,
        gx + c * cw + 2,
        gy + r * ch + 2,
        Math.max(1, cw - 4),
        Math.max(1, ch - 4),
        topC,
        botC,
        0.34 * gridA,
        {dir: 'y', st: 0, main: false},
      );
    }
  }

  // Label moving smoothly with the shrinking bounded grid
  const gridCenterX = gx + gw * 0.5;
  ink(g, '10 min Bounded Tests', gridCenterX, gy - 28, 22, intro * mix(1, 0.72, unfoldT), P.cyan, 'center', 'anchor', 700);
  ink(g, '30 标准考题', gridCenterX, gy + gh + 28, 20, intro * mix(0.85, 0.65, unfoldT), P.gloss, 'center', 'gloss');

  // ── Phase 2: 5 Open-Ended Multi-Hour Real-World Engineering Tracks Unfolding Rightward ──
  const origin: XY = [gx + gw + 8, gy + gh * 0.5];
  const trackStartX = 636;
  const trackEndX = 1720;

  REAL_TRACKS.forEach(([name, detail, color, st], i) => {
    const ty = 186 + i * 120;
    const branchT = ramp(f, 590 + i * 24, 52);
    const litT = ramp(f, st, 38);
    const sp = spotlight(f, st - 12, st + 110, {low: 0.24, pad: 24, restore: fullT});
    const ta = Math.max(branchT * 0.45, litT) * mix(0.65, 1, sp);

    // Smooth matte Bezier streamline branching out of the shrunken leaderboard grid
    if (branchT > 0.01) {
      const dst: XY = [trackStartX, ty];
      const xm = (origin[0] + dst[0]) * 0.5;
      g.bezier(origin, [xm, origin[1]], [xm, dst[1]], dst, color, {
        st: 2.0,
        a: 0.72 * ta,
        t: branchT,
        main: true,
      });

      // Open-ended rightward multi-hour engineering track (arrow into open space, ZERO closing wall!)
      const lineLen = mix(0, trackEndX - trackStartX, branchT);
      if (lineLen > 4) {
        g.line([trackStartX, ty, trackStartX + lineLen, ty], color, 2.6, 0.9 * ta, true, true);
      }

      // Travelling pulse gliding along branch + track (restrained focal glow = 6 ONLY on 2 hero tracks: Finance & Live Silicon)
      const fullPath: XY[] = [...hPath(origin, dst, 20), [trackEndX - 10, ty]];
      mattePulse(g, fullPath, cycle(f, 118, i * 0.19), color, ta, 5, i === 2 || i === 4 ? 6 : 0);
    }

    // Crisp track label cleanly above the line, concrete engineering detail below
    g.dot(trackStartX, ty, 5.5, color, ta);
    ink(g, name, trackStartX + 20, ty - 24, 24, ta, color, 'left', 'anchor', 700);
    ink(g, detail, trackStartX + 20, ty + 24, 20, Math.max(0.35 * ta, litT * ta), P.gloss, 'left', 'gloss');
  });

  // ── Bottom Time-Horizon Continuum Axis (y = 782, pure black breathing room, ZERO chapter text!) ──
  const axisA = Math.max(intro * 0.3, unfoldT);
  g.line([160, 782, 1720, 782], P.axis, 1.5, 0.65 * axisA, true, true);
  g.dot(265, 782, 5, P.cyan, axisA);
  ink(g, '10 min Unit Test', 265, 816, 20, axisA, P.cyan, 'center');
  ink(g, 'Multi-Hour, Multi-Tool Real-World Engineering', 1180, 814, 21, Math.max(0.3 * axisA, fullT), P.gold, 'center', 'anchor', 700);
  ink(g, '真实世界前沿实测', 1180, 846, 20, 0.84 * Math.max(0.3 * axisA, fullT), P.gloss, 'center', 'gloss');
};
