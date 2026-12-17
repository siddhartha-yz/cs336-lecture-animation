// CS229 Spring 2026 Lecture 16 · Act 1 (s01..s10)
// Attention Recap, KV Cache & the Memory-Bound Wall — True 3B1B v4 Gold Standard
// 100% pure English canvas (0 CJK), locked 2D camera (0 idle jitter), 300gsm archival cotton-paper Plate #1 in s09.
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  offAt,
  onAt,
  safeText,
} from '../../kit';
import {texRow} from '../../instruments';
import {measureTex} from '../../tex';
import {
  drawCurve3D,
  drawGrid3D,
  drawSurfaces3D,
  makeCam3D,
  type Surface3DSpec,
  type Vec3,
} from '../../cinema3d';
import {PAPER_INK} from '../../paper-texture';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared Pure-Geometry Helpers (100% PALETTE / PAPER_INK compliant)
// ---------------------------------------------------------------------------

function cubicPoint(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
    u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1],
  ];
}

/** Deterministic smooth periodic phase in [0, 1) without snapping. */
function cyc(frame: number, periodFrames: number, offset = 0): number {
  const raw = ((frame + offset) % periodFrames) / periodFrames;
  return raw < 0 ? raw + 1 : raw;
}

/** Smooth horizontal lock bracket for Time Axis T in s10. */
function drawHorizBracket(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  hook: number,
  color: string,
  a: number,
  st = 2.2,
): void {
  if (a <= 0.005) return;
  g.path(
    [
      [x0, y - hook],
      [x0, y],
      [x1, y],
      [x1, y - hook],
    ],
    color,
    st,
    a,
    false,
    false,
  );
}

// ===========================================================================
// s01 · Lecture Roadmap & Architecture-GPU Co-Design (2667f)
// stableFrames: [1246, 2267]
// ===========================================================================
function s01_lecture_roadmap_and_codesign(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const tTf = onAt(b, 220, 56); // Transformer stack
  const tSys = onAt(b, 560, 56); // GPU silicon grid
  const tInt = onAt(b, 760, 56); // interaction pulses
  const tCodesign = onAt(b, 1000, 48); // co-design highlight
  const tMem = onAt(b, 1320, 40); // memory efficiency
  const tCmp = onAt(b, 1390, 40); // compute scaling
  const tStab = onAt(b, 1490, 40); // training stability

  const tM1 = onAt(b, 1610, 42); // Attention Variants
  const tM2 = onAt(b, 1680, 42); // Sparse MoE
  const tPivot = onAt(b, 1785, 44); // Second-half pivot
  const tM3 = onAt(b, 2090, 42); // Prompting / ICL
  const tM4 = onAt(b, 2290, 42); // SFT
  const tReview = onAt(b, 2440, 48); // brisk review of attention

  // --- LEFT HALF: Geometric Transformer Stack (x: 150..690, y: 150..550) ---
  const tfA = intro * Math.max(0.28, tTf);
  const tfX = 165;
  const tfW = 515;
  const layerYs = [466, 368, 270, 172];
  // Vertical residual rails
  g.line([tfX + 26, 554, tfX + 26, 152], P.cyan, 2.2, tfA * 0.65, true, true);
  g.line([tfX + tfW - 26, 554, tfX + tfW - 26, 152], P.lightCyan, 2.2, tfA * 0.65, true, true);

  for (let i = 0; i < layerYs.length; i++) {
    const la = intro * onAt(b, 160 + i * 55, 42);
    if (la <= 0.005) continue;
    const ly = layerYs[i];
    const isAttn = i % 2 === 0;
    const c1 = isAttn ? P.cyan : P.purple;
    const c2 = isAttn ? P.blue : P.magenta;
    const boost = isAttn ? Math.max(0, tReview * 0.45) : 0;
    g.gradRect([tfX + 54, ly, tfW - 108, 66], c1, c2, {
      dir: 'x',
      line: isAttn ? P.lightCyan : P.purple,
      st: 1.8,
      a: la * Math.min(1, 0.56 + boost),
      glow: isAttn ? 6 + boost * 14 : 4,
      main: true,
    });
    // Internal geometric motif inside each layer (no text clutter)
    if (isAttn) {
      const cols = [tfX + 108, tfX + 190, tfX + 272, tfX + 354, tfX + 436];
      for (let j = 0; j < cols.length; j++) {
        g.dot(cols[j], ly + 48, 3.8, P.white, la * 0.82);
        for (let k = 0; k <= j; k++) {
          const p0: Point = [cols[j], ly + 44];
          const p1: Point = [cols[k], ly + 18];
          g.bezier(
            p0,
            [cols[j], ly + 26],
            [cols[k], ly + 36],
            p1,
            k === j ? P.gold : P.lightCyan,
            {st: 1.4, a: la * (0.28 + 0.25 * tTf)},
          );
        }
      }
    } else {
      // Feedforward diamond fan
      const cx = tfX + tfW * 0.5;
      for (let j = -2; j <= 2; j++) {
        g.line([cx + j * 42, ly + 52, cx + j * 76, ly + 16], P.pink, 1.5, la * 0.52);
        g.dot(cx + j * 76, ly + 16, 3.2, P.white, la * 0.72);
      }
    }
  }
  safeText(g, 'Transformer Stack', tfX + tfW * 0.5, 118, 24, 'anchor', {
    color: P.lightCyan,
    a: tfA * 0.92,
  });

  // --- RIGHT HALF: Minimalist GPU Silicon Die + HBM Rail (x: 1240..1765, y: 150..550) ---
  const gpuA = intro * Math.max(0.22, tSys);
  const gx = 1240;
  const gy = 172;
  const dieW = 390;
  const dieH = 362;
  g.rect([gx, gy, dieW, dieH], P.axis, 2.0, gpuA * 0.85, true);

  // 4 x 4 Tensor Core ALU Grid
  const colsG = 4;
  const rowsG = 4;
  const padG = 16;
  const cellW = (dieW - padG * 2 - (colsG - 1) * 12) / colsG;
  const cellH = (dieH - padG * 2 - (rowsG - 1) * 12) / rowsG;
  const wave = cyc(b.frame, 180);
  for (let r = 0; r < rowsG; r++) {
    for (let c = 0; c < colsG; c++) {
      const ca = intro * onAt(b, 520 + (r * 4 + c) * 10, 32);
      if (ca <= 0.005) continue;
      const cx = gx + padG + c * (cellW + 12);
      const cy = gy + padG + r * (cellH + 12);
      const dist = Math.abs((c + r) / 6 - wave);
      const pulse = Math.max(0, 1 - dist * 3.2) * tInt;
      g.gradRect([cx, cy, cellW, cellH], P.blue, P.cyan, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.2,
        a: ca * (0.34 + 0.42 * pulse),
        glow: pulse * 10,
        main: true,
      });
    }
  }

  // HBM Memory Stack flanking right of GPU die
  const hbmX = gx + dieW + 24;
  const hbmW = 92;
  for (let s = 0; s < 4; s++) {
    const sy = gy + 6 + s * 90;
    g.gradRect([hbmX, sy, hbmW, 74], P.gold, P.orange, {
      dir: 'y',
      line: P.gold,
      st: 1.5,
      a: gpuA * (0.42 + 0.35 * tMem),
      glow: tMem * 8,
      main: true,
    });
  }
  // Bus lines between GPU die and HBM
  for (let s = 0; s < 4; s++) {
    const my = gy + 43 + s * 90;
    g.line([gx + dieW, my, hbmX, my], P.gold, 2.0, gpuA * 0.72);
  }
  safeText(g, 'GPU Compute & HBM', gx + (dieW + 116) * 0.5, 118, 24, 'anchor', {
    color: P.gold,
    a: gpuA * 0.92,
  });

  // --- CENTER CO-DESIGN BRIDGE (x: 685..1235, y: 210..490) ---
  const bridgeA = tInt;
  if (bridgeA > 0.005) {
    const pairs: [Point, Point, Point, Point, string, number][] = [
      [[680, 224], [860, 186], [1050, 186], [1236, 224], P.cyan, 0.0],
      [[680, 316], [875, 294], [1035, 294], [1236, 316], P.lightCyan, 0.33],
      [[1236, 408], [1040, 428], [870, 428], [680, 408], P.gold, 0.66],
      [[1236, 496], [1050, 526], [860, 526], [680, 496], P.orange, 0.18],
    ];
    for (let i = 0; i < pairs.length; i++) {
      const [p0, c1, c2, p1, col, ph] = pairs[i];
      const prog = onAt(b, 770 + i * 32, 48);
      g.bezier(p0, c1, c2, p1, col, {
        st: 2.6,
        a: bridgeA * (0.48 + 0.34 * tCodesign),
        t: prog,
        arrow: true,
        glow: 6 + 6 * tCodesign,
      });
      if (prog > 0.92) {
        const u = cyc(b.frame, 132, ph * 132);
        const [px, py] = cubicPoint(p0, c1, c2, p1, u);
        drawGlowDot(g, px, py, 5.5, col, {a: bridgeA * 0.92, glow: 10});
      }
    }
  }

  // Subtle floating co-design title (zero box/header chrome)
  safeText(g, 'Architecture-GPU Co-Design', 960, 118, 28, 'anchor', {
    color: P.white,
    a: tCodesign * 0.96,
    weight: 700,
  });

  // Three compact co-design pillars between stacks (y=568)
  const pillars: [string, number, string, number][] = [
    ['Memory', 780, P.cyan, tMem],
    ['Compute', 960, P.gold, tCmp],
    ['Stability', 1140, P.green, tStab],
  ];
  for (const [lbl, px, col, pa] of pillars) {
    if (pa <= 0.005) continue;
    drawGlowDot(g, px - 56, 574, 5.0, col, {a: pa, glow: 8});
    safeText(g, lbl, px + 8, 574, 22, 'anchor', {color: col, a: pa * 0.94});
  }

  // --- LOWER HORIZONTAL ARC: Four Course Motifs (y: 660..815) ---
  const arcA = Math.max(tM1, tM2, tM3, tM4) * intro;
  if (arcA > 0.005) {
    const arcPts: Point[] = [];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const ax = mix(220, 1700, u);
      const ay = 720 - 38 * Math.sin(u * Math.PI);
      arcPts.push([ax, ay]);
    }
    g.path(arcPts, P.axis, 2.0, arcA * 0.52, false, false);

    // Subtle pivot divider separating Part I (Architecture) & Part II (Adaptation)
    if (tPivot > 0.005) {
      g.line([960, 646, 960, 816], P.gold, 1.8, tPivot * 0.62, false, false, true);
    }

    const motifs: {
      x: number;
      y: number;
      label: string;
      col: string;
      a: number;
      kind: 'attn' | 'moe' | 'icl' | 'sft';
    }[] = [
      {x: 350, y: 704, label: 'Attention Variants', col: P.cyan, a: tM1, kind: 'attn'},
      {x: 745, y: 686, label: 'Sparse MoE', col: P.purple, a: tM2, kind: 'moe'},
      {x: 1175, y: 686, label: 'Prompting', col: P.gold, a: tM3, kind: 'icl'},
      {x: 1570, y: 704, label: 'SFT', col: P.green, a: tM4, kind: 'sft'},
    ];

    for (const m of motifs) {
      if (m.a <= 0.005) continue;
      // Clean geometric glyph floating on the arc (no card box)
      drawRing(g, m.x, m.y, 26, m.col, {st: 2.4, a: m.a * 0.9, glow: 8, main: true});
      if (m.kind === 'attn') {
        g.bezier([m.x - 13, m.y + 8], [m.x - 6, m.y - 12], [m.x + 6, m.y - 12], [m.x + 13, m.y + 8], m.col, {
          st: 2.2,
          a: m.a,
        });
        g.dot(m.x - 13, m.y + 8, 3.2, P.white, m.a);
        g.dot(m.x + 13, m.y + 8, 3.2, P.white, m.a);
      } else if (m.kind === 'moe') {
        g.line([m.x - 14, m.y, m.x + 10, m.y - 10], m.col, 2.2, m.a);
        g.line([m.x - 14, m.y, m.x + 10, m.y + 10], m.col, 2.2, m.a);
        g.dot(m.x - 14, m.y, 3.6, P.gold, m.a);
        g.dot(m.x + 10, m.y - 10, 3.2, P.white, m.a);
        g.dot(m.x + 10, m.y + 10, 3.2, P.white, m.a);
      } else if (m.kind === 'icl') {
        for (let k = -1; k <= 1; k++) {
          g.line([m.x - 12, m.y + k * 7, m.x + 12, m.y + k * 7], m.col, 2.2, m.a);
        }
      } else {
        g.line([m.x - 11, m.y + 1, m.x - 3, m.y + 10], m.col, 2.6, m.a);
        g.line([m.x - 3, m.y + 10, m.x + 13, m.y - 9], m.col, 2.6, m.a);
      }
      safeText(g, m.label, m.x, m.y + 52, 23, 'anchor', {
        color: m.col,
        a: m.a * 0.96,
      });
    }
  }
}

// ===========================================================================
// s02 · Single-Head Causal Attention Q/K/V Recap (2392f)
// stableFrames: [1114, 2033]
// ===========================================================================
function s02_single_head_qkv_recap(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tTime = onAt(b, 470, 54);
  const tQ = onAt(b, 710, 52);
  const tK = onAt(b, 840, 52);
  const tV = onAt(b, 970, 52);

  // Intuitive role highlights
  const roleQ = onAt(b, 1140, 34) * offAt(b, 1300, 34);
  const roleK = onAt(b, 1300, 34) * offAt(b, 1460, 34);
  const roleV = onAt(b, 1460, 34) * offAt(b, 1620, 34);

  // Future forbidden flash
  const tFut = onAt(b, 1740, 36) * offAt(b, 1900, 36);

  // Causal attention sweep
  const tArc1 = onAt(b, 1930, 42); // q1 -> k1 (done by 1972 < stableFrame 2033)
  const tArc2 = onAt(b, 2046, 48); // q2 -> k1, k2 (after 2033)
  const tArc34 = onAt(b, 2140, 48); // q3, q4 cascade
  const tArcT = onAt(b, 2225, 58); // qT -> k1..kT fan

  const xs = [360, 595, 830, 1065, 1485]; // t = 1, 2, 3, 4, ..., T
  const tLabels = ['1', '2', '3', '4', 'T'];

  const barW = 54;
  const barH = 84;
  const yQ = 190;
  const yK = 472;
  const yV = 668;

  // Subtle scene subtitle-free top-left anchor
  safeText(g, 'Single-Head Causal Attention', 360, 104, 24, 'anchor', {
    color: P.gloss,
    a: intro * 0.88,
    align: 'left',
  });

  // Left row rails
  safeText(g, 'Queries', 248, yQ + barH * 0.5, 25, 'anchor', {
    color: P.cyan,
    a: Math.max(intro * 0.25, tQ) * 0.95,
    align: 'right',
    weight: 700,
  });
  safeText(g, 'Keys', 248, yK + barH * 0.5, 25, 'anchor', {
    color: P.gold,
    a: Math.max(intro * 0.25, tK) * 0.95,
    align: 'right',
    weight: 700,
  });
  safeText(g, 'Values', 248, yV + barH * 0.5, 25, 'anchor', {
    color: P.green,
    a: Math.max(intro * 0.25, tV) * 0.95,
    align: 'right',
    weight: 700,
  });

  // Right-side concise role cues during Intuitively@1074..1620
  safeText(g, 'Asks', 1645, yQ + barH * 0.5, 25, 'anchor', {
    color: P.cyan,
    a: Math.max(roleQ, onAt(b, 1140, 36) * 0.36),
    align: 'left',
  });
  safeText(g, 'Advertises', 1645, yK + barH * 0.5, 25, 'anchor', {
    color: P.gold,
    a: Math.max(roleK, onAt(b, 1300, 36) * 0.36),
    align: 'left',
  });
  safeText(g, 'Payload', 1645, yV + barH * 0.5, 25, 'anchor', {
    color: P.green,
    a: Math.max(roleV, onAt(b, 1460, 36) * 0.36),
    align: 'left',
  });

  // Ellipsis dots between t=4 and t=T
  const ellX = 1275;
  for (const rowY of [yQ + barH * 0.5, yK + barH * 0.5, yV + barH * 0.5]) {
    const ra = rowY < 350 ? tQ : rowY < 600 ? tK : tV;
    for (const dx of [-24, 0, 24]) {
      g.dot(ellX + dx, rowY, 4.2, P.gloss, Math.max(intro * 0.2, ra) * 0.72);
    }
  }

  // Vector bars across t = 1..T
  for (let i = 0; i < xs.length; i++) {
    const cx = xs[i];
    const stag = i * 16;
    const qa = intro * Math.max(0.24, onAt(b, 710 + stag, 36));
    const ka = intro * Math.max(0.24, onAt(b, 840 + stag, 36));
    const va = intro * Math.max(0.24, onAt(b, 970 + stag, 36));

    // Highlight active query during causal sweep
    const activeQBoost =
      (i === 0 ? tArc1 * offAt(b, 2046, 30) : 0) +
      (i === 1 ? tArc2 * offAt(b, 2140, 30) : 0) +
      (i === 4 ? tArcT : 0);

    // Q bar
    g.gradRect([cx - barW * 0.5, yQ, barW, barH], P.cyan, P.blue, {
      dir: 'y',
      line: P.lightCyan,
      st: 1.8,
      a: qa * Math.min(1, 0.72 + 0.28 * Math.max(roleQ, activeQBoost)),
      glow: 4 + 14 * Math.max(roleQ, activeQBoost),
      main: true,
    });
    // Internal horizontal vector cell ticks inside bar
    for (let s = 1; s <= 3; s++) {
      g.line([cx - barW * 0.42, yQ + (barH * s) / 4, cx + barW * 0.42, yQ + (barH * s) / 4], P.bg, 1.2, qa * 0.55);
    }
    g.tex(`q_{${tLabels[i]}}`, cx, yQ - 34, 28, 'formula', {color: P.cyan, a: qa});

    // K bar
    g.gradRect([cx - barW * 0.5, yK, barW, barH], P.gold, P.orange, {
      dir: 'y',
      line: P.gold,
      st: 1.8,
      a: ka * Math.min(1, 0.72 + 0.28 * Math.max(roleK, tArcT * 0.7)),
      glow: 4 + 12 * roleK,
      main: true,
    });
    for (let s = 1; s <= 3; s++) {
      g.line([cx - barW * 0.42, yK + (barH * s) / 4, cx + barW * 0.42, yK + (barH * s) / 4], P.bg, 1.2, ka * 0.55);
    }
    g.tex(`k_{${tLabels[i]}}`, cx, yK + barH + 30, 28, 'formula', {color: P.gold, a: ka});

    // Subtle vertical K -> V pairing thread
    g.line([cx, yK + barH + 52, cx, yV - 8], P.axis, 1.6, va * 0.52, true, false, true);

    // V bar
    g.gradRect([cx - barW * 0.5, yV, barW, barH], P.green, P.blue, {
      dir: 'y',
      line: P.green,
      st: 1.8,
      a: va * Math.min(1, 0.72 + 0.28 * Math.max(roleV, tArcT * 0.55)),
      glow: 4 + 12 * Math.max(roleV, tArcT * 0.5),
      main: true,
    });
    for (let s = 1; s <= 3; s++) {
      g.line([cx - barW * 0.42, yV + (barH * s) / 4, cx + barW * 0.42, yV + (barH * s) / 4], P.bg, 1.2, va * 0.55);
    }
    g.tex(`v_{${tLabels[i]}}`, cx, yV + barH + 30, 28, 'formula', {color: P.green, a: va});

    // Bottom time index
    const ta = intro * Math.max(0.3, tTime);
    g.tex(`t = ${tLabels[i]}`, cx, 842, 23, 'number', {color: P.gloss, a: ta * 0.88});
  }

  // --- CAUSAL ATTENTION CORRIDOR (y: 276..470) ---
  // Brief extinguished future links (q_1 -> k_2, k_3) at future@1842
  if (tFut > 0.005) {
    for (const targetIdx of [1, 2]) {
      const p0: Point = [xs[0], yQ + barH + 4];
      const p1: Point = [xs[targetIdx], yK - 4];
      const midX = (p0[0] + p1[0]) * 0.5;
      g.bezier(p0, [p0[0] + 35, 360], [p1[0] - 35, 390], p1, P.coral, {
        st: 2.2,
        a: tFut * 0.65,
        dashed: true,
      });
      drawCross(g, midX, 374, 13, P.coral, {st: 3.0, a: tFut * 0.95, glow: 8});
    }
  }

  // Causal valid arcs: q_i -> k_j (j <= i)
  const drawCausalArc = (qi: number, kj: number, prog: number, col: string, alphaMul: number, glow = 6) => {
    if (prog <= 0.005 || alphaMul <= 0.005) return;
    const p0: Point = [xs[qi], yQ + barH + 4];
    const p1: Point = [xs[kj], yK - 4];
    const span = xs[qi] - xs[kj];
    const sag = 72 + Math.min(84, span * 0.12);
    g.bezier(p0, [p0[0], yQ + barH + sag], [p1[0], yK - sag], p1, col, {
      st: span === 0 ? 3.2 : 2.5,
      a: prog * alphaMul,
      t: prog,
      arrow: true,
      glow,
    });
  };

  // q_1 -> k_1
  drawCausalArc(0, 0, tArc1, P.cyan, mix(1.0, 0.36, tArcT), 10 * (1 - tArcT * 0.6));
  // q_2 -> k_1, k_2
  drawCausalArc(1, 0, tArc2, P.lightCyan, mix(0.95, 0.34, tArcT), 8 * (1 - tArcT * 0.6));
  drawCausalArc(1, 1, tArc2, P.cyan, mix(0.95, 0.34, tArcT), 8 * (1 - tArcT * 0.6));
  // q_3 -> k_1..k_3, q_4 -> k_1..k_4
  for (let j = 0; j <= 2; j++) {
    drawCausalArc(2, j, tArc34, P.blue, mix(0.65, 0.24, tArcT), 3);
  }
  for (let j = 0; j <= 3; j++) {
    drawCausalArc(3, j, tArc34, P.blue, mix(0.65, 0.24, tArcT), 3);
  }
  // q_T fans across ALL keys k_1..k_T
  for (let j = 0; j <= 4; j++) {
    const p = onAt(b, 2225 + j * 14, 42);
    drawCausalArc(4, j, p, j === 4 ? P.gold : P.cyan, 0.94, 10);
    if (p > 0.85) {
      const u = cyc(b.frame, 96, j * 18);
      const p0: Point = [xs[4], yQ + barH + 4];
      const p1: Point = [xs[j], yK - 4];
      const sag = 72 + Math.min(84, (xs[4] - xs[j]) * 0.12);
      const [dx, dy] = cubicPoint(p0, [p0[0], yQ + barH + sag], [p1[0], yK - sag], p1, u);
      drawGlowDot(g, dx, dy, 4.5, P.gold, {a: p * 0.9, glow: 8});
    }
  }
}

// ===========================================================================
// s03 · Causal Triangle & Matrix Form (2588f)
// stableFrames: [1204, 2200]
// ===========================================================================
function s03_causal_triangle_and_matrix_form(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tLower = onAt(b, 560, 56); // lower triangle active
  const tHalf = onAt(b, 740, 44); // ~1/2 edges
  const tQ = onAt(b, 1090, 42);
  const tK = onAt(b, 1135, 42);
  const tV = onAt(b, 1180, 42);
  const tShapeW = onAt(b, 1245, 56); // finishes 1301 (after 1204, before 2200)
  const tHeroW = onAt(b, 1480, 72); // finishes 1552 (before 2200)
  const tMask = onAt(b, 1820, 48); // M = -inf upper triangle
  const tMaskEqW = onAt(b, 1850, 64); // finishes 1914 (before 2200)
  const tSoftWave = onAt(b, 2130, 140); // sweeps smoothly across rows 0..7
  const tMulV = onAt(b, 2390, 52);

  // --- LEFT ZONE: 8 x 8 T x T Causal Score Grid (x: 138..730, y: 158..750) ---
  const N = 8;
  const gx = 148;
  const gy = 166;
  const gridSize = 576;
  const cell = gridSize / N;

  // Deterministic pseudo-attention weights on lower triangle
  const rawScore = (r: number, c: number) => 0.35 + 0.65 * Math.abs(Math.sin((r + 1) * 1.7 + (c + 1) * 2.3));

  for (let r = 0; r < N; r++) {
    // Softmax wave progress for row r
    const rowSoft = ease((tSoftWave * (N + 1.5) - r) / 1.8);
    let rowSum = 0;
    for (let c = 0; c <= r; c++) rowSum += rawScore(r, c);

    for (let c = 0; c < N; c++) {
      const cx = gx + c * cell;
      const cy = gy + r * cell;
      const pad = 4;
      if (r >= c) {
        // Active lower-triangular cell
        const normW = rawScore(r, c) / Math.max(0.01, rowSum);
        const preAlpha = 0.24 + 0.56 * rawScore(r, c) * tLower;
        const postAlpha = 0.28 + 0.72 * Math.min(1, normW * 2.4);
        const ca = intro * mix(preAlpha, postAlpha, rowSoft);
        const col1 = r === c ? P.gold : P.cyan;
        const col2 = r === c ? P.orange : P.blue;
        g.gradRect([cx + pad, cy + pad, cell - pad * 2, cell - pad * 2], col1, col2, {
          dir: 'y',
          line: r === c ? P.gold : P.lightCyan,
          st: 1.1,
          a: ca,
          glow: rowSoft * (1 - rowSoft) * 18,
          main: true,
        });
      } else {
        // Upper-right future cell: coral -inf mask -> zeroed out by softmax wave
        const maskFade = tMask * (1 - rowSoft);
        const baseGhost = intro * mix(0.22, 0.06, Math.max(tLower, rowSoft));
        g.rect([cx + pad, cy + pad, cell - pad * 2, cell - pad * 2], P.axis, 1.0, baseGhost, true);
        if (maskFade > 0.01) {
          g.data([cx + pad, cy + pad, cell - pad * 2, cell - pad * 2], P.coral, maskFade * 0.28);
          // Show crisp -\infty on representative cells so grid stays ultra-clean
          if ((r + c) % 2 === 1 && r <= 4 && c >= 3) {
            g.tex('-\\infty', cx + cell * 0.5, cy + cell * 0.5, 20, 'formula', {
              color: P.coral,
              a: maskFade * 0.92,
            });
          }
        }
      }
    }
  }

  // Crisp outer perimeter and diagonal guideline
  g.rect([gx, gy, gridSize, gridSize], P.gloss, 2.0, intro * 0.72, true);
  g.line([gx, gy, gx + gridSize, gy + gridSize], P.gold, 2.2, intro * tLower * 0.75, false, false, true);

  // Softmax sweeping horizontal beam across the grid
  if (tSoftWave > 0.01 && tSoftWave < 0.99) {
    const wy = mix(gy, gy + gridSize, tSoftWave);
    g.line([gx - 12, wy, gx + gridSize + 12, wy], P.lightCyan, 3.2, 0.92, false, false, false, 14);
  }

  // Grid axis labels
  g.tex('T \\times T', gx + gridSize * 0.5, gy - 34, 28, 'formula', {color: P.white, a: intro * 0.92});
  g.tex('q_1', gx - 34, gy + cell * 0.5, 24, 'formula', {color: P.cyan, a: intro * 0.88});
  g.tex('q_T', gx - 34, gy + gridSize - cell * 0.5, 24, 'formula', {color: P.cyan, a: intro * 0.88});
  g.tex('k_1', gx + cell * 0.5, gy - 14, 22, 'formula', {color: P.gold, a: intro * 0.72});
  g.tex('k_T', gx + gridSize - cell * 0.5, gy - 14, 22, 'formula', {color: P.gold, a: intro * 0.72});

  // Lower-triangular summary below grid
  texRow(
    g,
    [
      {kind: 'text', value: 'Lower-Triangular Scores', color: P.lightCyan, size: 23},
      {kind: 'text', value: '·', color: P.axis, size: 23},
      {kind: 'tex', latex: `\\approx \\tfrac{1}{2}`, color: P.gold, size: 26},
    ],
    gx + gridSize * 0.5,
    804,
    23,
    {a: intro * tHalf * 0.95, gap: 12},
  );

  // --- RIGHT ZONE: Stacked Q, K, V Silhouettes + Hero Formula (x: 840..1810) ---
  const rxCenter = 1320;

  // Stacked Q, K, V matrix blocks (y: 175..325)
  const mats: [string, number, string, string, number][] = [
    ['Q', 1020, P.cyan, P.blue, tQ],
    ['K', 1320, P.gold, P.orange, tK],
    ['V', 1620, P.green, P.blue, tV],
  ];
  for (const [sym, mx, c1, c2, ma] of mats) {
    const vis = Math.max(intro * 0.16, ma);
    const mw = 138;
    const mh = 124;
    const x0 = mx - mw * 0.5;
    const y0 = 178;
    drawBracket(g, x0 - 10, y0 - 4, y0 + mh + 4, 'left', {color: c1, a: vis * 0.9, hook: 12});
    drawBracket(g, x0 + mw + 10, y0 - 4, y0 + mh + 4, 'right', {color: c1, a: vis * 0.9, hook: 12});
    for (let row = 0; row < 5; row++) {
      g.gradRect([x0 + 4, y0 + 6 + row * 23, mw - 8, 17], c1, c2, {
        dir: 'x',
        line: c1,
        st: 0.9,
        a: vis * (0.44 + (row === 4 ? 0.25 : 0)),
        glow: sym === 'V' ? tMulV * 12 : 0,
        main: true,
      });
    }
    g.tex(`\\textcolor{${c1}}{${sym}}`, mx, y0 - 30, 30, 'formula', {a: vis});
  }

  // Matrix shape line (writes cleanly 1245..1301)
  if (tShapeW > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{Q},\\;\\textcolor{${P.gold}}{K},\\;\\textcolor{${P.green}}{V} \\in \\mathbb{R}^{T \\times d_h}`, rxCenter, 362, 32, 'formula', {color: P.white, a: clamp(tShapeW * 2.2), write: tShapeW});
  }

  // Single-call color-linked hero attention equation (y=512, writes 1480..1552)
  if (tHeroW > 0.005) {
    g.tex(`H^{\\mathrm{out}} = \\mathrm{softmax}_{\\mathrm{row}}\\!\\left(\\frac{\\textcolor{${P.cyan}}{Q}\\textcolor{${P.gold}}{K}^{\\top}}{c} + \\textcolor{${P.coral}}{M}\\right)\\textcolor{${P.green}}{V}`, rxCenter, 512, 40, 'formula', {color: P.white, a: clamp(tHeroW * 2.2), write: tHeroW, glow: 5});
  }

  // Causal Mask M definition below hero equation (y=688, writes 1850..1914)
  if (tMaskEqW > 0.005) {
    g.tex(`\\textcolor{${P.coral}}{M}_{ij} = \\begin{cases} 0 & i \\ge j \\\\ -\\infty & i < j \\end{cases}`, rxCenter, 688, 32, 'formula', {color: P.white, a: clamp(tMaskEqW * 2.2), write: tMaskEqW});
    safeText(g, 'Causal Mask', rxCenter, 782, 23, 'anchor', {
      color: P.coral,
      a: tMask * 0.9,
    });
  }

  // Luminous flow curve from normalized grid into V multiplication
  if (tMulV > 0.005) {
    g.bezier([gx + gridSize + 12, 512], [810, 512], [835, 512], [875, 512], P.green, {
      st: 3.0,
      a: tMulV * 0.9,
      t: tMulV,
      arrow: true,
      glow: 10,
    });
  }
}

// ===========================================================================
// s04 · Multi-Head Parallel Replicas — 3D Stacked-Plane View (2411f)
// stableFrames: [1126, 2049]
// ===========================================================================
function s04_multi_head_parallel_replicas(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tExpand = onAt(b, 380, 120); // 1 head -> n_h parallel 3D slabs
  const tH1 = onAt(b, 980, 44);
  const tH2 = onAt(b, 1265, 44);
  const tHAll = onAt(b, 1500, 54);
  const tSpec = onAt(b, 1740, 52);
  const tConcat = onAt(b, 1920, 58); // settles by 1978 < stableFrame[1]=2049
  const tWO = onAt(b, 2110, 52);
  const tEqW = onAt(b, 2120, 64); // starts AFTER 2049 -> finishes 2184

  // Smooth one-shot camera orbit during expansion (f=380..740), then 100% locked!
  const camOrbit = onAt(b, 380, 320);
  const cam = makeCam3D({
    yaw: mix(-0.44, -0.62, camOrbit),
    pitch: mix(0.32, 0.40, camOrbit),
    dist: 6.4,
    cx: 605,
    cy: 430,
    scale: 910,
  });

  // Subtle floor reference grid under the floating 3D attention slabs
  drawGrid3D(g, cam, {
    xRange: [-1.35, 1.35],
    yRange: [-1.85, 1.85],
    z: -1.02,
    stepX: 0.675,
    stepY: 0.62,
    color: P.blue,
    borderColor: P.axis,
    a: intro * 0.22,
    borderAlpha: intro * 0.42,
  });

  // 5 parallel floating 3D attention slabs representing Head 1 .. Head n_h
  const slabMeta: {
    yTarget: number;
    col: string;
    col2: string;
    wire: string;
    sub: string;
    pulse: number;
  }[] = [
    {yTarget: -1.52, col: P.cyan, col2: P.blue, wire: P.lightCyan, sub: '1', pulse: tH1},
    {yTarget: -0.76, col: P.gold, col2: P.orange, wire: P.gold, sub: '2', pulse: tH2},
    {yTarget: 0.0, col: P.purple, col2: P.magenta, wire: P.purple, sub: '3', pulse: tHAll},
    {yTarget: 0.76, col: P.green, col2: P.blue, wire: P.green, sub: '4', pulse: tHAll},
    {yTarget: 1.52, col: P.magenta, col2: P.pink, wire: P.pink, sub: 'n', pulse: tHAll},
  ];

  const surfaces: Surface3DSpec[] = [];
  const headAnchorsRight: Point[] = [];
  const headAnchorsTop: Point[] = [];

  for (let idx = 0; idx < slabMeta.length; idx++) {
    const s = slabMeta[idx];
    const appear = idx === 0 ? intro : onAt(b, 410 + (idx - 1) * 58, 52);
    if (appear <= 0.01) continue;
    const yPos = idx === 0 ? mix(0, s.yTarget, tExpand) : mix(0, s.yTarget, appear);
    const activeBoost =
      (idx === 0 ? tH1 * offAt(b, 1265, 36) : 0) +
      (idx === 1 ? tH2 * offAt(b, 1500, 36) : 0) +
      tSpec * 0.35;

    surfaces.push({
      fn: (u: number, v: number): Vec3 => [u, yPos, v],
      uRange: [-1.0, 1.0],
      vRange: [-0.88, 0.88],
      opts: {
        nu: 6,
        nv: 6,
        color: s.col,
        color2: s.col2,
        wireColor: s.wire,
        wireSt: 0.95,
        a: appear * Math.min(1, 0.72 + activeBoost * 0.28),
        shadeStrength: 0.36,
        opacityFn: (u, v, _z, shade) => {
          // Lower-triangular causal attention pattern painted directly on each 3D slab!
          const uNorm = (u + 1.0) / 2.0;
          const vNorm = (0.88 - v) / 1.76; // top = row 0, bottom = row T
          const inLower = vNorm >= uNorm - 0.06;
          const base = inLower ? 0.76 : 0.14;
          return appear * base * shade * Math.min(1.15, 0.85 + activeBoost * 0.4);
        },
        main: true,
      },
    });

    const rightEdge = cam.project([1.02, yPos, 0]);
    const topEdge = cam.project([-0.28, yPos, 1.16]);
    headAnchorsRight.push([rightEdge.x, rightEdge.y]);
    headAnchorsTop.push([topEdge.x, topEdge.y]);
  }

  // Unified painter-sorted 3D draw pass
  drawSurfaces3D(g, cam, surfaces);

  // Crisp glowing 3D outlines on highlighted heads + head labels
  for (let idx = 0; idx < headAnchorsTop.length; idx++) {
    const s = slabMeta[idx];
    const appear = idx === 0 ? intro : onAt(b, 410 + (idx - 1) * 58, 52);
    const yPos = idx === 0 ? mix(0, s.yTarget, tExpand) : mix(0, s.yTarget, appear);
    const borderPts: Vec3[] = [
      [-1.0, yPos, -0.88],
      [1.0, yPos, -0.88],
      [1.0, yPos, 0.88],
      [-1.0, yPos, 0.88],
      [-1.0, yPos, -0.88],
    ];
    drawCurve3D(g, cam, borderPts, s.wire, {
      st: 2.2,
      a: appear * (0.65 + 0.35 * s.pulse),
      glow: s.pulse * 8,
    });
    const [tx, ty] = headAnchorsTop[idx];
    if (appear > 0.35 && ty > 120) {
      if (s.sub === 'n') {
        g.tex(`\\textcolor{${s.col}}{H_{n_h}}`, tx, ty, 24, 'formula', {a: appear * 0.94});
      } else {
        g.tex(`\\textcolor{${s.col}}{H_{${s.sub}}}`, tx, ty, 24, 'formula', {a: appear * 0.94});
      }
    }
  }

  // Top-left label: n_h Parallel Heads
  texRow(
    g,
    [
      {kind: 'tex', latex: `\\textcolor{${P.cyan}}{n_h}`, size: 30},
      {kind: 'text', value: 'Parallel Heads', color: P.white, size: 25},
    ],
    280,
    108,
    25,
    {a: intro * Math.max(0.35, tExpand), gap: 12},
  );

  // --- RIGHT SIDE: Concatenation Bar + W^O Projection Prism + Output (x: 1180..1780) ---
  const concatX = 1220;
  const concatW = 72;
  const segH = 74;
  const concatTop = 262;
  const concatVis = Math.max(intro * 0.28, tConcat);

  // Glowing streams from each 3D slab back edge into the concatenated feature stack
  for (let idx = 0; idx < headAnchorsRight.length; idx++) {
    const s = slabMeta[idx];
    const [sx, sy] = headAnchorsRight[idx];
    const ty = concatTop + idx * (segH + 8) + segH * 0.5;
    if (tConcat > 0.005) {
      g.bezier([sx + 8, sy], [sx + 120, sy], [concatX - 110, ty], [concatX - 6, ty], s.col, {
        st: 2.6,
        a: tConcat * 0.88,
        t: onAt(b, 1920 + idx * 14, 42),
        arrow: true,
        glow: 6,
      });
    }
    g.gradRect([concatX, concatTop + idx * (segH + 8), concatW, segH], s.col, s.col2, {
      dir: 'x',
      line: s.wire,
      st: 1.5,
      a: concatVis * 0.85,
      glow: tConcat * 6,
      main: true,
    });
  }
  safeText(g, 'Concat', concatX + concatW * 0.5, concatTop - 32, 22, 'anchor', {
    color: P.gloss,
    a: concatVis * 0.92,
  });

  // W^O Projection Prism (trapezoid compressing n_h * d_h -> d)
  const prismVis = Math.max(intro * 0.28, tWO);
  const pX0 = 1385;
  const pX1 = 1565;
  g.poly(
    [
      [pX0, 266],
      [pX1, 326],
      [pX1, 598],
      [pX0, 658],
    ],
    {
      fill: P.gold,
      fill2: P.orange,
      line: P.gold,
      st: 2.2,
      a: prismVis * 0.9,
      fillAlpha: 0.24 + 0.22 * tWO,
      glow: tWO * 12,
      main: true,
    },
  );
  g.tex(`\\textcolor{${P.gold}}{W^{O}}`, (pX0 + pX1) * 0.5, 462, 38, 'formula', {
    a: prismVis,
    glow: tWO * 6,
  });

  // Connectors Concat -> W^O -> Output
  if (tWO > 0.005) {
    g.zoomRibbon([concatX + concatW + 4, concatX + concatW + 4, 276], [pX0 - 4, pX0 - 4, 276], P.lightCyan, {
      a: 0,
    });
    for (let k = 0; k < 5; k++) {
      const yFrom = concatTop + k * (segH + 8) + segH * 0.5;
      const yTo = 310 + k * 76;
      g.line([concatX + concatW + 6, yFrom, pX0 - 6, yTo], slabMeta[k].col, 2.0, tWO * 0.78, true);
    }
    g.line([pX1 + 8, 462, 1666, 462], P.gold, 3.4, tWO * 0.95, true, false, false, 10);
  }

  // Unified d-dimensional output bar
  const outX = 1678;
  const outW = 78;
  const outY = 326;
  const outH = 272;
  g.gradRect([outX, outY, outW, outH], P.white, P.gold, {
    dir: 'y',
    line: P.white,
    st: 2.0,
    a: prismVis * 0.88,
    glow: tWO * 10,
    main: true,
  });
  g.tex('\\mathbb{R}^{T \\times d}', outX + outW * 0.5, outY - 34, 26, 'formula', {
    color: P.white,
    a: prismVis * 0.94,
  });

  // Top-right label: Output Projection W^O
  texRow(
    g,
    [
      {kind: 'text', value: 'Output Projection', color: P.gold, size: 24},
      {kind: 'tex', latex: `\\textcolor{${P.gold}}{W^{O}}`, size: 28},
    ],
    1510,
    108,
    24,
    {a: prismVis * 0.94, gap: 10},
  );

  // Bottom-right equation (writes cleanly 2120..2184, after stableFrame 2049)
  if (tEqW > 0.005) {
    g.tex(`\\mathrm{Concat}(\\textcolor{${P.cyan}}{H_1},\\dots,\\textcolor{${P.magenta}}{H_{n_h}})\\,\\textcolor{${P.gold}}{W^{O}}`, 1470, 786, 34, 'formula', {color: P.white, a: clamp(tEqW * 2.2), write: tEqW});
  }
}

// ===========================================================================
// s05 · Quadratic Compute vs Linear KV Memory (2625f)
// stableFrames: [1222, 2231]
// ===========================================================================
function s05_quadratic_compute_linear_memory(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tLeftAxis = onAt(b, 280, 48);
  const tRightAxis = onAt(b, 360, 48);
  const tQuadCurve = onAt(b, 600, 140); // finishes 740
  const tQuadEqW = onAt(b, 1080, 60); // finishes 1140 < stableFrame[0]=1222
  const tProbe = onAt(b, 1470, 180); // sweeps T = 10K -> 1M
  const tLinBase = onAt(b, 1700, 56); // linear output projection baseline
  const tRightFocus = onAt(b, 1870, 54);
  const tMemCurve = onAt(b, 1930, 140); // finishes 2070 < stableFrame[1]=2231
  const tFlash = onAt(b, 2070, 50); // FlashAttention streaming bar
  const tMemEqW = onAt(b, 2290, 56); // starts AFTER 2231 -> finishes 2346

  const xFmt = (v: number) => (v === 0 ? '0' : v === 1 ? '10K' : v === 2 ? '100K' : '1M');

  // --- LEFT PLOT: Quadratic Compute (x: 155..865, y: 195..745) ---
  const axL = createAxes2D({
    x0: 155,
    y0: 745,
    x1: 865,
    y1: 195,
    xRange: [0, 3],
    yRange: [0, 1],
  });
  const leftFocusA = intro * Math.max(0.35, tLeftAxis) * mix(1.0, 0.72, tRightFocus);
  drawAxes2D(g, axL, {
    a: leftFocusA,
    xTicks: [0, 1, 2, 3],
    yTicks: [0.25, 0.5, 0.75, 1.0],
    xFmt,
    yFmt: () => '',
    gridAlpha: 0.14,
    main: true,
  });
  safeText(g, 'Quadratic Compute', 510, 126, 28, 'anchor', {
    color: P.coral,
    a: leftFocusA * 0.96,
    weight: 700,
  });
  safeText(g, 'FLOPs', 155, 164, 21, 'anchor', {color: P.gloss, a: leftFocusA * 0.85, align: 'left'});
  g.tex('T', 892, 745, 26, 'formula', {color: P.gloss, a: leftFocusA * 0.9});

  // Subtle shaded coral wedge under parabola
  if (tQuadCurve > 0.02) {
    const polyPts: Point[] = [[axL.px(0), axL.py(0)]];
    const xEnd = mix(0, 3, tQuadCurve);
    for (let i = 0; i <= 40; i++) {
      const xv = mix(0, xEnd, i / 40);
      polyPts.push([axL.px(xv), axL.py((xv / 3) * (xv / 3) * 0.94)]);
    }
    polyPts.push([axL.px(xEnd), axL.py(0)]);
    g.poly(polyPts, {fill: P.coral, fill2: P.orange, fillAlpha: 0.14 * leftFocusA, a: leftFocusA});
  }

  // Glowing coral parabola
  drawCurve2D(g, axL, (x) => (x / 3) * (x / 3) * 0.94, {
    color: P.coral,
    st: 4.4,
    a: leftFocusA,
    t: tQuadCurve,
    glow: 12,
    main: true,
  });

  // Faint linear output-projection baseline (dwarfed by T^2)
  if (tLinBase > 0.005) {
    drawCurve2D(g, axL, (x) => (x / 3) * 0.15, {
      color: P.gold,
      st: 2.6,
      a: leftFocusA * tLinBase * 0.85,
      t: tLinBase,
      dashed: true,
      glow: 4,
      main: false,
    });
    safeText(g, 'Output Projection', 695, axL.py(0.15) - 24, 20, 'anchor', {
      color: P.gold,
      a: leftFocusA * tLinBase * 0.85,
    });
  }

  // Sliding context probe T = 10K -> 1M
  if (tProbe > 0.01) {
    const xv = mix(1.0, 2.78, tProbe);
    const yQuad = (xv / 3) * (xv / 3) * 0.94;
    drawProbe2D(g, axL, xv, yQuad, {
      a: leftFocusA * Math.min(1, tProbe * 3),
      vProgress: 1,
      hProgress: 0,
      color: P.gold,
      glow: 10,
    });
    if (tLinBase > 0.15) {
      const yLin = (xv / 3) * 0.15;
      g.line([axL.px(xv) + 12, axL.py(yLin) - 6, axL.px(xv) + 12, axL.py(yQuad) + 10], P.coral, 2.6, leftFocusA * tLinBase * 0.9, true, false, false, 8);
    }
  }

  // Quadratic complexity formula (writes cleanly 1080..1140)
  if (tQuadEqW > 0.005) {
    g.tex(`\\mathcal{O}(\\textcolor{${P.coral}}{T^2}\\, d_h n_h)`, 415, 274, 38, 'formula', {color: P.white, a: leftFocusA * clamp(tQuadEqW * 2.2), write: tQuadEqW, glow: 5});
  }

  // Center subtle divider
  g.line([960, 165, 960, 775], P.axis, 1.4, intro * 0.35);

  // --- RIGHT PLOT: Linear KV Cache Memory (x: 1075..1785, y: 195..745) ---
  const axR = createAxes2D({
    x0: 1075,
    y0: 745,
    x1: 1785,
    y1: 195,
    xRange: [0, 3],
    yRange: [0, 1],
  });
  const rightA = intro * mix(0.36 * tRightAxis, 1.0, tRightFocus);
  drawAxes2D(g, axR, {
    a: rightA,
    xTicks: [0, 1, 2, 3],
    yTicks: [0.25, 0.5, 0.75, 1.0],
    xFmt,
    yFmt: () => '',
    gridAlpha: 0.14,
    main: true,
  });
  safeText(g, 'Linear KV Memory', 1430, 126, 28, 'anchor', {
    color: P.cyan,
    a: rightA * 0.96,
    weight: 700,
  });
  safeText(g, 'Cache Size', 1075, 164, 21, 'anchor', {color: P.gloss, a: rightA * 0.85, align: 'left'});
  g.tex('T', 1812, 745, 26, 'formula', {color: P.gloss, a: rightA * 0.9});

  // Shaded cyan ramp area
  if (tMemCurve > 0.02) {
    const xEnd = mix(0, 3, tMemCurve);
    const yEnd = (xEnd / 3) * 0.86;
    g.poly(
      [
        [axR.px(0), axR.py(0)],
        [axR.px(xEnd), axR.py(yEnd)],
        [axR.px(xEnd), axR.py(0)],
      ],
      {fill: P.cyan, fill2: P.blue, fillAlpha: 0.15 * rightA, a: rightA},
    );
  }

  // Bright cyan linear KV memory ramp
  drawCurve2D(g, axR, (x) => (x / 3) * 0.86, {
    color: P.cyan,
    st: 4.4,
    a: rightA,
    t: tMemCurve,
    glow: 12,
    main: true,
  });

  // FlashAttention streaming train baseline vs persistent decode history
  if (tFlash > 0.005) {
    drawCurve2D(g, axR, () => 0.12, {
      color: P.green,
      st: 2.6,
      a: rightA * tFlash * 0.88,
      t: tFlash,
      dashed: true,
      glow: 6,
      main: false,
    });
    safeText(g, 'FlashAttention (Train)', 1580, axR.py(0.12) - 26, 21, 'anchor', {
      color: P.green,
      a: rightA * tFlash * 0.92,
    });
    safeText(g, 'Decode KV History', 1435, axR.py(0.68), 21, 'anchor', {
      color: P.lightCyan,
      a: rightA * tFlash * 0.92,
    });
  }

  // Linear KV memory formula (writes cleanly 2290..2346, after stableFrame[1]=2231)
  if (tMemEqW > 0.005) {
    g.tex(`\\mathcal{O}(\\textcolor{${P.cyan}}{T}\\, d_h n_h)`, 1330, 274, 38, 'formula', {color: P.white, a: rightA * clamp(tMemEqW * 2.2), write: tMemEqW, glow: 5});
  }
}

// ===========================================================================
// s06 · Why KV Cache Drops Queries (2333f)
// stableFrames: [1084, 1983]
// ===========================================================================
function s06_why_kv_cache_drops_queries(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tPrefix = onAt(b, 380, 64); // processed 1..t-1
  const tWaste = onAt(b, 830, 64) * offAt(b, 1080, 64); // smooth recompute waste pulse
  const tCache = onAt(b, 1150, 56); // lock cached K_{1:t}, V_{1:t}
  const tAppend = onAt(b, 1440, 84); // append single new row (k_t, v_t)
  const tDrop = onAt(b, 1750, 140); // dissolve old queries q_1..q_{t-1}
  const tAttend = onAt(b, 2040, 64); // single active q_t attends over K_{1:t}, V_{1:t}
  const tEqW = onAt(b, 2080, 64); // starts AFTER stableFrame[1]=1983 -> finishes 2144

  // Smooth step progression across 6 token slots (0..4 cached prefix, 5 = active token t)
  const stepGlide = onAt(b, 220, 320); // 0 -> 1 smoothly advancing t = 1..5
  const activeStep = mix(0, 4, stepGlide) + tAppend; // 0 -> 5 smoothly!

  const qTrackXs = [310, 520, 730, 940, 1150, 1360];
  const stepSubs = ['1', '2', '3', '4', 't-1', 't'];
  const qY = 176;
  const qW = 94;
  const qH = 58;

  // Top-right short label
  safeText(g, 'Appended KV Cache', 1730, 108, 24, 'anchor', {
    color: P.gold,
    a: intro * Math.max(0.35, tCache) * 0.92,
    align: 'right',
  });
  safeText(g, 'Active Query', 190, 108, 24, 'anchor', {
    color: P.cyan,
    a: intro * 0.92,
    align: 'left',
  });

  // --- TOP TRACK: Query Vectors q_1..q_t (past queries dissolve!) ---
  for (let i = 0; i < qTrackXs.length; i++) {
    const cx = qTrackXs[i];
    const isLatest = i === 5;
    const reached = ease((activeStep - (i - 0.6)) / 0.8);
    if (reached <= 0.005) continue;

    // Past queries gradually dim as newer tokens arrive, then dissolve away at tDrop!
    const age = Math.max(0, activeStep - i);
    const pastDim = isLatest ? 1.0 : mix(0.88, 0.24, clamp(age / 1.5)) * (1 - tDrop * 0.86);
    const dropShiftY = isLatest ? 0 : tDrop * 22;
    const qa = intro * reached * pastDim;

    if (qa > 0.01) {
      g.gradRect([cx - qW * 0.5, qY + dropShiftY, qW, qH], P.cyan, P.blue, {
        dir: 'x',
        line: isLatest ? P.lightCyan : P.axis,
        st: isLatest ? 2.2 : 1.2,
        a: qa,
        glow: isLatest ? 12 : 0,
        main: true,
      });
      g.tex(`q_{${stepSubs[i]}}`, cx, qY + dropShiftY + qH * 0.5, 25, 'formula', {
        color: isLatest ? P.white : P.lightCyan,
        a: qa,
      });
    }
    // Subtle coral cross on discarded queries during drop window
    if (!isLatest && tDrop > 0.15) {
      const xA = tDrop * offAt(b, 2120, 48) * 0.72;
      drawCross(g, cx, qY + dropShiftY + qH * 0.5, 16, P.coral, {st: 2.4, a: xA, glow: 4});
    }
  }

  // Smooth gliding active query indicator dot along the top rail
  const glideX = mix(qTrackXs[0], qTrackXs[5], clamp(activeStep / 5));
  drawGlowDot(g, glideX, qY - 18, 5.5, P.cyan, {a: intro * 0.95, glow: 10});

  // --- LOWER MATRICES: Running KV Cache K_{1:t} (left) & V_{1:t} (right) ---
  const matRows = 6; // 5 cached prefix rows + 1 newly appended row t
  const rowH = 44;
  const rowGap = 10;
  const matY = 392;
  const matH = matRows * rowH + (matRows - 1) * rowGap; // 314px (y: 392..706)

  const kx = 210;
  const kw = 470;
  const vx = 1240;
  const vw = 470;

  // Matrix brackets & headers
  const matVis = intro * Math.max(0.32, tPrefix);
  drawBracket(g, kx - 14, matY - 8, matY + matH + 8, 'left', {color: P.gold, a: matVis * 0.9, hook: 14});
  drawBracket(g, kx + kw + 14, matY - 8, matY + matH + 8, 'right', {color: P.gold, a: matVis * 0.9, hook: 14});
  g.tex(`\\textcolor{${P.gold}}{K_{1:t}}`, kx + kw * 0.5, matY - 36, 32, 'formula', {a: matVis});

  drawBracket(g, vx - 14, matY - 8, matY + matH + 8, 'left', {color: P.green, a: matVis * 0.9, hook: 14});
  drawBracket(g, vx + vw + 14, matY - 8, matY + matH + 8, 'right', {color: P.green, a: matVis * 0.9, hook: 14});
  g.tex(`\\textcolor{${P.green}}{V_{1:t}}`, vx + vw * 0.5, matY - 36, 32, 'formula', {a: matVis});

  for (let r = 0; r < matRows; r++) {
    const ry = matY + r * (rowH + rowGap);
    const isNew = r === matRows - 1;
    const rowIn = isNew ? tAppend : ease((activeStep - (r - 0.5)) / 0.85);
    if (rowIn <= 0.005) continue;

    // Newly appended row glides smoothly in from outer flank
    const kSlideX = isNew ? mix(-110, 0, rowIn) : 0;
    const vSlideX = isNew ? mix(110, 0, rowIn) : 0;
    // Gentle coral recompute highlight over prefix rows (keeps base rows always steady -> 0 hard cuts!)
    const wastePulse = !isNew ? tWaste : 0;

    // K row
    g.gradRect([kx + kSlideX, ry, kw, rowH], P.gold, P.orange, {
      dir: 'x',
      line: isNew ? P.yellow : P.gold,
      st: isNew ? 2.2 : 1.2,
      a: intro * rowIn * (isNew ? 0.92 : 0.62 + 0.16 * tCache) * (1 - 0.42 * wastePulse),
      glow: isNew ? 12 : 0,
      main: true,
    });
    if (wastePulse > 0.01) {
      g.rect([kx + kSlideX, ry, kw, rowH], P.coral, 2.2, intro * rowIn * wastePulse * 0.86, false, true, 8);
    }
    g.tex(`k_{${stepSubs[r]}}`, kx - 52 + kSlideX, ry + rowH * 0.5, 22, 'formula', {
      color: isNew ? P.yellow : P.gold,
      a: intro * rowIn * 0.92,
    });

    // V row
    g.gradRect([vx + vSlideX, ry, vw, rowH], P.green, P.blue, {
      dir: 'x',
      line: isNew ? P.lightCyan : P.green,
      st: isNew ? 2.2 : 1.2,
      a: intro * rowIn * (isNew ? 0.92 : 0.62 + 0.16 * tCache) * (1 - 0.42 * wastePulse),
      glow: isNew ? 12 : 0,
      main: true,
    });
    if (wastePulse > 0.01) {
      g.rect([vx + vSlideX, ry, vw, rowH], P.coral, 2.2, intro * rowIn * wastePulse * 0.86, false, true, 8);
    }
    g.tex(`v_{${stepSubs[r]}}`, vx + vw + 52 + vSlideX, ry + rowH * 0.5, 22, 'formula', {
      color: isNew ? P.lightCyan : P.green,
      a: intro * rowIn * 0.92,
    });
  }

  // --- CENTER BRIDGE: q_t dot-products all cached K rows -> attention weights -> V_{1:t} ---
  const bridgeA = Math.max(tCache * 0.55, tAttend);
  const wColX = 934;
  const wColW = 52;
  const wHeights = [0.22, 0.34, 0.18, 0.42, 0.64, 0.92];

  // Active q_t anchor point
  const qSrc: Point = [qTrackXs[5], qY + qH + 6];
  if (bridgeA > 0.005) {
    // Bezier fan from active q_t to center attention scores
    g.bezier(qSrc, [qSrc[0], 315], [960, 295], [960, matY - 12], P.cyan, {
      st: 3.0,
      a: bridgeA * 0.92,
      t: Math.max(tCache, tAttend),
      arrow: true,
      glow: 10,
    });

    for (let r = 0; r < matRows; r++) {
      const ry = matY + r * (rowH + rowGap) + rowH * 0.5;
      const isNew = r === matRows - 1;
      const rowReady = isNew ? tAppend : 1;
      if (rowReady <= 0.05) continue;
      // K row -> attention weight bar -> V row
      g.line([kx + kw + 22, ry, wColX - 8, ry], P.gold, 2.0, bridgeA * rowReady * 0.72, true);
      g.gradRect([wColX, ry - 15, wColW, 30], P.cyan, P.lightCyan, {
        dir: 'x',
        line: P.lightCyan,
        st: 1.3,
        a: bridgeA * rowReady * (0.28 + 0.68 * wHeights[r]),
        glow: tAttend * 8,
        main: false,
      });
      g.line([wColX + wColW + 8, ry, vx - 22, ry], P.green, 2.0, bridgeA * rowReady * 0.72, true);
    }
    safeText(g, 'Weights', 960, matY + matH + 34, 21, 'anchor', {
      color: P.lightCyan,
      a: bridgeA * 0.88,
    });
  }

  // Decode formula at bottom (writes cleanly 2080..2144, after stableFrame[1]=1983)
  if (tEqW > 0.005) {
    g.tex(`\\mathrm{softmax}\\!\\left(\\frac{\\textcolor{${P.cyan}}{q_t}\\,\\textcolor{${P.gold}}{K_{1:t}}^{\\top}}{c}\\right)\\textcolor{${P.green}}{V_{1:t}}`, 960, 816, 36, 'formula', {color: P.white, a: clamp(tEqW * 2.2), write: tEqW, glow: 5});
  }
}

// ===========================================================================
// s07 · Batch Size Bottleneck & GPU HBM Ceiling (2232f)
// stableFrames: [1042, 1897]
// ===========================================================================
function s07_batch_size_bottleneck(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tFormulaW = onAt(b, 700, 60); // finishes 760 < stableFrame[0]=1042
  const tMult = onAt(b, 870, 72); // multiply across n_h heads & L layers
  const tB1 = onAt(b, 1180, 64); // 1 sequence slab
  const tB10 = onAt(b, 1440, 64); // 10 sequences
  const tB100 = onAt(b, 1510, 76); // 100 sequences hitting ceiling
  const tCpu = onAt(b, 1620, 68); // CPU offload too slow (done by 1688 < 1897)
  const tCap = onAt(b, 1930, 64); // hard ceiling bounce

  // --- LEFT ZONE: Single Sequence KV Footprint -> x n_h heads x L layers (x: 135..630) ---
  const lx = 148;
  const ly = 218;
  const slabW = 196;
  const slabH = 38;

  // Stack of n_h heads
  for (let h = 0; h < 6; h++) {
    const ha = intro * onAt(b, 120 + h * 36, 36);
    if (ha <= 0.005) continue;
    const sy = ly + h * 48;
    g.gradRect([lx, sy, slabW, slabH], P.cyan, P.blue, {
      dir: 'x',
      line: P.lightCyan,
      st: 1.3,
      a: ha * 0.78,
      main: true,
    });
    g.gradRect([lx + slabW + 10, sy, slabW, slabH], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 1.3,
      a: ha * 0.78,
      main: true,
    });
  }
  g.tex(`\\textcolor{${P.cyan}}{K}`, lx + slabW * 0.5, ly - 26, 26, 'formula', {a: intro * 0.92});
  g.tex(`\\textcolor{${P.gold}}{V}`, lx + slabW + 10 + slabW * 0.5, ly - 26, 26, 'formula', {a: intro * 0.92});

  // Depth echo lines representing x L Transformer layers
  const layerCopies = 4;
  for (let l = 1; l <= layerCopies; l++) {
    const la = tMult * (1 - l * 0.16);
    if (la <= 0.005) continue;
    const dx = l * 14;
    const dy = l * 10;
    g.rect([lx + dx, ly + dy, slabW * 2 + 10, 280], P.purple, 1.5, la * 0.58, false, true);
  }
  texRow(
    g,
    [
      {kind: 'tex', latex: `\\textcolor{${P.gold}}{n_h}`, size: 25},
      {kind: 'text', value: 'Heads  ×', color: P.gloss, size: 22},
      {kind: 'tex', latex: `\\textcolor{${P.purple}}{L}`, size: 25},
      {kind: 'text', value: 'Layers', color: P.gloss, size: 22},
    ],
    lx + slabW + 5,
    562,
    22,
    {a: Math.max(intro * 0.4, tMult) * 0.94, gap: 10},
  );

  // Complexity equation below left stack (writes 700..760)
  if (tFormulaW > 0.005) {
    g.tex(`\\mathcal{O}(\\textcolor{${P.cyan}}{T}\\, d_h \\cdot \\textcolor{${P.gold}}{n_h} \\cdot \\textcolor{${P.purple}}{L})`, lx + slabW + 5, 676, 34, 'formula', {color: P.white, a: clamp(tFormulaW * 2.2), write: tFormulaW});
  }

  // Flowing ribbon feeding KV stack into GPU HBM vessel
  g.zoomRibbon([575, 575, 250], [748, 748, 250], P.cyan, {a: 0});
  g.bezier([585, 360], [655, 360], [670, 480], [754, 480], P.cyan, {
    st: 3.0,
    a: intro * Math.max(0.35, tMult) * 0.85,
    t: Math.max(0.4, tMult),
    arrow: true,
    glow: 8,
  });

  // --- CENTER HERO: Minimalist GPU HBM Capacity Vessel (x: 768..1220, y: 192..778) ---
  const vx = 768;
  const vw = 452;
  const vTop = 194;
  const vBot = 776;

  // Open-top vessel walls (no card frame)
  g.line([vx, vTop, vx, vBot], P.gloss, 2.8, intro * 0.85, false, true);
  g.line([vx + vw, vTop, vx + vw, vBot], P.gloss, 2.8, intro * 0.85, false, true);
  g.line([vx, vBot, vx + vw, vBot], P.gloss, 2.8, intro * 0.85, false, true);

  // Glowing coral HBM Ceiling line
  const ceilHot = Math.max(tB100, tCap);
  g.line([vx - 26, vTop, vx + vw + 26, vTop], P.coral, 3.6, intro * (0.62 + 0.38 * ceilHot), false, true, false, 6 + ceilHot * 16);
  safeText(g, 'GPU HBM Ceiling', vx + vw + 34, vTop - 6, 25, 'anchor', {
    color: P.coral,
    a: intro * (0.76 + 0.24 * ceilHot),
    align: 'left',
    weight: 700,
  });

  // Base fixed band: Model Weights (y: 658..772)
  g.gradRect([vx + 6, 660, vw - 12, 112], P.axis, P.blue, {
    dir: 'x',
    line: P.gloss,
    st: 1.2,
    a: intro * 0.52,
    main: true,
  });
  safeText(g, 'Model Weights', vx + vw * 0.5, 716, 23, 'anchor', {
    color: P.white,
    a: intro * 0.88,
  });

  // Rising KV-cache slabs: Batch = 1 -> 10 -> 100
  const slabB1H = mix(34, 96, tB1);
  const slabB1Y = 654 - slabB1H;
  g.gradRect([vx + 6, slabB1Y, vw - 12, slabB1H], P.cyan, P.blue, {
    dir: 'x',
    line: P.lightCyan,
    st: 1.5,
    a: intro * (0.45 + 0.45 * tB1),
    glow: 6,
    main: true,
  });
  safeText(g, '1 Sequence', vx + vw * 0.5, slabB1Y + slabB1H * 0.5, 22, 'number', {
    color: P.white,
    a: tB1 * 0.94,
  });

  // Batch 10 slabs (stacking above Batch 1)
  if (tB10 > 0.005) {
    const b10H = 166 * tB10;
    const b10Y = slabB1Y - 6 - b10H;
    g.gradRect([vx + 6, b10Y, vw - 12, b10H], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 1.5,
      a: tB10 * 0.82,
      glow: 6,
      main: true,
    });
    if (tB10 > 0.45) {
      safeText(g, '10 Sequences', vx + vw * 0.5, b10Y + b10H * 0.5, 23, 'number', {
        color: P.bg,
        a: ease((tB10 - 0.45) / 0.55) * 0.95,
        weight: 700,
      });
    }
  }

  // Batch 100 slabs slamming right into the HBM ceiling!
  if (tB100 > 0.005) {
    const b100MaxH = 182;
    const b100H = b100MaxH * tB100;
    const b100Y = slabB1Y - 6 - 166 - 6 - b100H;
    g.gradRect([vx + 6, b100Y, vw - 12, b100H], P.orange, P.coral, {
      dir: 'x',
      line: P.coral,
      st: 1.8,
      a: tB100 * 0.86,
      glow: 10,
      main: true,
    });
    if (tB100 > 0.45) {
      safeText(g, '100 Sequences', vx + vw * 0.5, b100Y + b100H * 0.5, 24, 'number', {
        color: P.white,
        a: ease((tB100 - 0.45) / 0.55) * 0.96,
        weight: 700,
      });
    }
  }

  // Deflected incoming batch sequence bouncing off the ceiling at tCap
  if (tCap > 0.005) {
    const bouncePhase = cyc(b.frame, 96);
    const dropT = bouncePhase < 0.5 ? ease(bouncePhase * 2) : ease((1 - bouncePhase) * 2);
    const bY = mix(84, vTop - 52, dropT);
    g.gradRect([vx + 110, bY, vw - 220, 40], P.coral, P.magenta, {
      dir: 'x',
      line: P.white,
      st: 1.6,
      a: tCap * 0.86,
      glow: 8,
    });
    safeText(g, 'Batch Size Cap', vx + vw * 0.5, 822, 26, 'anchor', {
      color: P.coral,
      a: tCap * 0.96,
      weight: 700,
    });
  }

  // --- RIGHT OFF-RAMP: Slow CPU Offload Penalty (x: 1310..1785, y: 230..750) ---
  const cpuVis = Math.max(intro * 0.16, tCpu);
  const cpuBoxX = 1525;
  const cpuBoxY = 560;
  const cpuBoxW = 245;
  const cpuBoxH = 154;

  // Slow dashed off-ramp bezier from HBM ceiling down to CPU RAM
  const offP0: Point = [vx + vw + 14, vTop + 34];
  const offC1: Point = [1390, vTop + 34];
  const offC2: Point = [1420, 480];
  const offP1: Point = [cpuBoxX - 10, cpuBoxY + 56];
  g.bezier(offP0, offC1, offC2, offP1, P.orange, {
    st: 2.8,
    a: cpuVis * 0.85,
    t: Math.max(0.25, tCpu),
    arrow: true,
    dashed: true,
    glow: tCpu * 6,
  });
  // Sluggish crawling dots on the PCIe off-ramp
  if (tCpu > 0.5) {
    for (let k = 0; k < 2; k++) {
      const u = cyc(b.frame, 260, k * 130);
      const [px, py] = cubicPoint(offP0, offC1, offC2, offP1, u);
      drawGlowDot(g, px, py, 5.2, P.orange, {a: tCpu * 0.88, glow: 6});
    }
  }

  // Distant CPU RAM block
  g.rect([cpuBoxX, cpuBoxY, cpuBoxW, cpuBoxH], P.axis, 2.2, cpuVis * 0.86, true, true);
  g.data([cpuBoxX + 10, cpuBoxY + 10, cpuBoxW - 20, cpuBoxH - 20], P.axis, cpuVis * 0.2);
  safeText(g, 'CPU Memory', cpuBoxX + cpuBoxW * 0.5, cpuBoxY + 60, 24, 'anchor', {
    color: P.gloss,
    a: cpuVis * 0.94,
  });
  safeText(g, 'Too Slow', cpuBoxX + cpuBoxW * 0.5, cpuBoxY + 106, 22, 'anchor', {
    color: P.orange,
    a: tCpu * 0.96,
    weight: 700,
  });
  safeText(g, 'Offload Penalty', 1475, 340, 21, 'anchor', {
    color: P.orange,
    a: tCpu * 0.9,
  });
}

// ===========================================================================
// s08 · Arithmetic Intensity & Model FLOPs Utilization (MFU) (2556f)
// stableFrames: [1192, 2173]
// ===========================================================================
function s08_arithmetic_intensity_and_mfu(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tAiEqW = onAt(b, 380, 58); // finishes 438 < stableFrame[0]=1192
  const tGpu = onAt(b, 600, 56);
  const tSlide = onAt(b, 1210, 420); // smooth descent from compute plateau into memory-bound ramp (1210..1630)
  const tSat = onAt(b, 1660, 64); // HBM bandwidth 100% saturation
  const tIdle = onAt(b, 1860, 64); // 80% ALU tiles dim & idle -> Low MFU
  const tShrink = onAt(b, 2260, 64); // recovery vector pointing back up ramp

  // --- LEFT ZONE: Roofline Stage (x: 145..1005, y: 180..750) ---
  const ax = createAxes2D({
    x0: 145,
    y0: 750,
    x1: 1005,
    y1: 190,
    xRange: [0, 1],
    yRange: [0, 1],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.92,
    xTicks: [0.25, 0.5, 0.75, 1.0],
    yTicks: [0.25, 0.5, 0.75, 1.0],
    xFmt: () => '',
    yFmt: () => '',
    gridAlpha: 0.14,
    main: true,
  });

  safeText(g, 'GPU Throughput', 145, 152, 23, 'anchor', {
    color: P.gloss,
    a: intro * 0.92,
    align: 'left',
  });
  texRow(
    g,
    [
      {kind: 'text', value: 'Arithmetic Intensity', color: P.white, size: 23},
      {kind: 'tex', latex: `(\\text{FLOPs} / \\text{Byte})`, color: P.gloss, size: 23},
    ],
    575,
    804,
    23,
    {a: intro * 0.94, gap: 10},
  );

  // Roofline geometry: ridge at x = 0.46, ceiling y = 0.84
  const ridgeX = 0.46;
  const peakY = 0.84;

  // Vertical ridge guide
  g.line([ax.px(ridgeX), ax.py(0), ax.px(ridgeX), ax.py(peakY)], P.axis, 1.8, intro * 0.65, false, false, true);

  // Sloped Memory-Bound ramp (x: 0 -> ridgeX)
  g.path(
    [
      [ax.px(0), ax.py(0)],
      [ax.px(ridgeX), ax.py(peakY)],
    ],
    P.coral,
    4.6,
    intro * 0.96,
    true,
    false,
    8 + tSlide * 8,
  );
  // Flat Compute-Bound plateau (x: ridgeX -> 1.0)
  g.path(
    [
      [ax.px(ridgeX), ax.py(peakY)],
      [ax.px(1.0), ax.py(peakY)],
    ],
    P.cyan,
    4.6,
    intro * 0.96,
    true,
    false,
    8 * (1 - tSlide * 0.5),
  );

  safeText(g, 'Memory-Bound', ax.px(0.03), ax.py(0.56), 23, 'anchor', {
    color: P.coral,
    a: intro * (0.65 + 0.35 * tSlide),
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Compute-Bound', ax.px(0.75), ax.py(peakY) - 28, 23, 'anchor', {
    color: P.cyan,
    a: intro * (0.9 - 0.32 * tSlide),
    weight: 700,
  });

  // Compact AI ratio equation in lower-right open quadrant of roofline
  if (tAiEqW > 0.005) {
    g.tex(`\\mathrm{AI} = \\frac{\\text{FLOPs}}{\\text{Bytes}}`, ax.px(0.76), ax.py(0.24), 30, 'formula', {color: P.gloss, a: clamp(tAiEqW * 2.2) * 0.92, write: tAiEqW});
  }

  // Operating point sliding smoothly from Compute-Bound plateau down Memory-Bound ramp
  const opX = mix(0.74, 0.14, tSlide);
  const opY = opX >= ridgeX ? peakY : (opX / ridgeX) * peakY;
  const [okA, badA] = crossfade(tSlide);

  drawProbe2D(g, ax, opX, opY, {
    a: intro * 0.9,
    vProgress: 1,
    hProgress: 1,
    color: P.gold,
    glow: 8,
  });
  if (okA > 0.005) {
    drawGlowDot(g, ax.px(opX), ax.py(opY), 10, P.green, {a: intro * okA, glow: 14});
  }
  if (badA > 0.005) {
    drawGlowDot(g, ax.px(opX), ax.py(opY), 11, P.coral, {a: intro * badA, glow: 16});
  }
  safeText(g, 'Tiny Batch', ax.px(opX) + 82, ax.py(opY) + 18, 22, 'anchor', {
    color: P.coral,
    a: badA * 0.95,
  });

  // Recovery vector at Shrinking@2262 pointing back up the ramp
  if (tShrink > 0.005) {
    const p0: Point = [ax.px(0.16), ax.py((0.16 / ridgeX) * peakY) - 22];
    const p1: Point = [ax.px(0.44), ax.py(peakY) - 22];
    g.bezier(p0, [ax.px(0.26), ax.py(0.56)], [ax.px(0.35), ax.py(0.74)], p1, P.green, {
      st: 3.4,
      a: tShrink * 0.95,
      t: tShrink,
      arrow: true,
      dashed: true,
      glow: 10,
    });
    safeText(g, 'Shrink KV', ax.px(0.23), ax.py(0.84), 23, 'anchor', {
      color: P.green,
      a: tShrink * 0.96,
      weight: 700,
    });
  }

  // --- RIGHT ZONE: Minimalist GPU Die (5 x 4 ALU Tiles + Saturated HBM Bus) ---
  const dx = 1140;
  const dy = 190;
  const dw = 650;
  const aluH = 344;
  const gpuA = intro * Math.max(0.28, tGpu);

  safeText(g, 'Memory-Bound Decoding', dx + dw * 0.5, 134, 26, 'anchor', {
    color: P.coral,
    a: gpuA * (0.35 + 0.65 * tSlide),
    weight: 700,
  });

  // ALU compute tile enclosure
  g.rect([dx, dy, dw, aluH], P.axis, 2.0, gpuA * 0.82, true);
  const cols = 5;
  const rows = 4;
  const pad = 18;
  const gap = 14;
  const tw = (dw - pad * 2 - (cols - 1) * gap) / cols;
  const th = (aluH - pad * 2 - (rows - 1) * gap) / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      // Only 4/20 tiles (20%) remain active under severe memory-bound decode; 80% sit dim & idle!
      const staysLit = idx < 4;
      const idleDrop = staysLit ? 0 : tSlide;
      const tileA = gpuA * mix(0.84, 0.11, idleDrop);
      const tx = dx + pad + c * (tw + gap);
      const ty = dy + pad + r * (th + gap);
      g.gradRect([tx, ty, tw, th], P.cyan, P.blue, {
        dir: 'y',
        line: staysLit ? P.lightCyan : P.axis,
        st: 1.3,
        a: tileA,
        glow: staysLit ? 8 : (1 - idleDrop) * 6,
        main: true,
      });
    }
  }

  // MFU utilization label cleanly positioned between ALU grid and HBM bus
  const [hiMfuA, loMfuA] = crossfade(tIdle);
  safeText(g, 'Compute Cores Active', dx + dw * 0.5, dy + aluH + 34, 23, 'anchor', {
    color: P.cyan,
    a: gpuA * hiMfuA * 0.9,
  });
  safeText(g, '80% ALU Idle · Low MFU', dx + dw * 0.5, dy + aluH + 34, 25, 'anchor', {
    color: P.coral,
    a: gpuA * loMfuA * 0.96,
    weight: 700,
  });

  // Lower HBM Memory Bandwidth Bus (white-hot 100% saturation!)
  const busY = 618;
  const busH = 132;
  const [normBusA, hotBusA] = crossfade(tSat);
  if (normBusA > 0.005) {
    g.gradRect([dx, busY, dw, busH], P.blue, P.cyan, {
      dir: 'x',
      line: P.lightCyan,
      st: 1.6,
      a: gpuA * normBusA * 0.55,
      main: true,
    });
  }
  if (hotBusA > 0.005) {
    g.gradRect([dx, busY, dw, busH], P.orange, P.gold, {
      dir: 'x',
      line: P.white,
      st: 2.2,
      a: gpuA * hotBusA * 0.88,
      glow: 14,
      main: true,
    });
  }

  // Flowing bandwidth lanes inside the bus (speed & density ramp up at saturation)
  const laneYs = [busY + 28, busY + 66, busY + 104];
  for (let l = 0; l < laneYs.length; l++) {
    const ly = laneYs[l];
    g.line([dx + 16, ly, dx + dw - 16, ly], hotBusA > 0.5 ? P.white : P.lightCyan, 2.0, gpuA * (0.4 + 0.5 * tSat));
    const count = 6;
    for (let k = 0; k < count; k++) {
      const u = cyc(b.frame, 68, (k / count) * 68 + l * 11);
      const px = mix(dx + 22, dx + dw - 22, u);
      drawGlowDot(g, px, ly, 4.2 + 1.6 * tSat, tSat > 0.4 ? P.white : P.gold, {
        a: gpuA * (0.55 + 0.45 * tSat),
        glow: 6 + 10 * tSat,
      });
    }
  }
  safeText(g, 'HBM Bandwidth 100%', dx + dw * 0.5, busY + busH + 34, 24, 'anchor', {
    color: P.gold,
    a: gpuA * (0.42 + 0.58 * tSat),
    weight: 700,
  });
}

// ===========================================================================
// s09 · Archival Cotton-Paper Plate #1: Multi-Head & KV-Cache Wall (2597f)
// stableFrames: [1240, 2207] · 300gsm g.paper + PAPER_INK · 100% PURE ENGLISH
// ===========================================================================
function s09_kv_cache_wall_plate(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const tPrefill = onAt(b, 600, 48);
  const wPrefillEq = onAt(b, 740, 72); // finishes 812 << 1240
  const wQuadComp = onAt(b, 1130, 56); // finishes 1186 < 1240
  const tDecode = onAt(b, 1500, 48);
  const wDecodeEq = onAt(b, 1650, 72); // finishes 1722 << 2207
  const wCacheComp = onAt(b, 1860, 56); // finishes 1916 << 2207
  const tWall = onAt(b, 2180, 56);

  // Tactile 300gsm cotton sheet settle over first 44f, then 100% locked identity (0 jitter!)
  const settle = ease(clamp(b.frame / 44));
  if (settle < 0.9999) {
    g.camera(mix(1.012, 1.0, settle), 0, mix(-6, 0, settle), [960, 470]);
  }

  // 300gsm Arches archival cotton rag sheet (x: 130..1790, y: 88..852 < 890)
  const px = 130;
  const py = 88;
  const pw = 1660;
  const ph = 764;
  g.paper([px, py, pw, ph], intro, 22916);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;
  const colQ = PAPER_INK.prussian;
  const colK = PAPER_INK.ochre;
  const colV = PAPER_INK.emerald;
  const colM = PAPER_INK.vermilion;
  const colL = PAPER_INK.iris;

  // --- Masthead & Double Booktabs Rule ---
  safeText(g, 'Multi-Head Attention & KV-Cache Wall', 960, 134, 30, 'anchor', {
    color: ink,
    a: intro * 0.96,
    weight: 700,
  });
  g.booktabsRule(210, 1710, 168, ruleInk, {
    a: intro * 0.86,
    t: ease(clamp(b.frame / 48)),
    double: true,
    seed: 1601,
  });

  // --- UPPER BAND (y: 192..366): Parallel Training & Prefill ---
  const upA = Math.max(intro * 0.34, tPrefill);
  safeText(g, 'Parallel Prefill', 224, 218, 22, 'anchor', {
    color: colQ,
    a: upA * 0.94,
    align: 'left',
    weight: 700,
  });

  if (wPrefillEq > 0.5) {
    const washP = ease((wPrefillEq - 0.5) / 0.5);
    const eqW = measureTex(`H_j^{\\mathrm{out}} = \\mathrm{softmax}_{\\mathrm{row}}\\!\\left(\\frac{Q_j K_j^{\\top}}{c} + M\\right)V_j`, 38).width;
    g.watercolor([960 - eqW * 0.5 + 320, 224, 138, 76], PAPER_INK.prussianWash, {
      a: 0.44,
      t: washP,
      style: 'wash',
      seed: 1607,
      pooling: 0.82,
    });
    g.watercolor([960 + eqW * 0.5 - 146, 232, 86, 62], PAPER_INK.vermilionWash, {
      a: 0.36,
      t: washP,
      style: 'wash',
      seed: 1609,
      pooling: 0.78,
    });
  }

  if (wPrefillEq > 0.005) {
    g.tex(`H_j^{\\mathrm{out}} = \\mathrm{softmax}_{\\mathrm{row}}\\!\\left(\\frac{\\textcolor{${colQ}}{Q_j}\\textcolor{${colK}}{K_j}^{\\top}}{c} + \\textcolor{${colM}}{M}\\right)\\textcolor{${colV}}{V_j}`, 960, 264, 38, 'formula', {color: ink, a: clamp(wPrefillEq * 2.2), write: wPrefillEq, ink: 'fountain'});
  }

  if (wQuadComp > 0.005) {
    g.tex(`\\text{Quadratic Compute:}\\quad \\mathcal{O}(\\textcolor{${colM}}{T^2}\\, d_h n_h)`, 960, 340, 27, 'formula', {color: sepia, a: clamp(wQuadComp * 2.2), write: wQuadComp, ink: 'fountain'});
  }

  // --- Mid Rule (y: 382) ---
  g.booktabsRule(210, 1710, 382, ruleInk, {
    a: intro * 0.62,
    t: ease(clamp((b.frame - 22) / 50)),
    double: false,
    seed: 1613,
  });

  // --- MIDDLE BAND (y: 404..566): Token-by-Token Autoregressive Decode ---
  const midA = Math.max(intro * 0.28, tDecode);
  safeText(g, 'Autoregressive Decode', 224, 426, 22, 'anchor', {
    color: colV,
    a: midA * 0.94,
    align: 'left',
    weight: 700,
  });

  if (wDecodeEq > 0.5) {
    const washD = ease((wDecodeEq - 0.5) / 0.5);
    g.watercolor([936, 434, 178, 72], PAPER_INK.goldWash, {
      a: 0.46,
      t: washD,
      style: 'wash',
      seed: 1619,
      pooling: 0.84,
    });
    g.watercolor([1156, 438, 86, 62], PAPER_INK.emeraldWash, {
      a: 0.36,
      t: washD,
      style: 'wash',
      seed: 1621,
      pooling: 0.8,
    });
  }

  if (wDecodeEq > 0.005) {
    g.tex(`h_{j,t}^{\\mathrm{out}} = \\mathrm{softmax}\\!\\left(\\frac{\\textcolor{${colQ}}{q_{j,t}}\\,\\textcolor{${colK}}{K_{j,1:t}}^{\\top}}{c}\\right)\\textcolor{${colV}}{V_{j,1:t}}`, 960, 470, 38, 'formula', {color: ink, a: clamp(wDecodeEq * 2.2), write: wDecodeEq, ink: 'fountain'});
  }

  if (wCacheComp > 0.005) {
    g.tex(`\\text{Running KV Cache:}\\quad \\mathcal{O}(\\textcolor{${colQ}}{T}\\, d_h)\\text{ per head} \\times \\textcolor{${colK}}{n_h}\\text{ heads} \\times \\textcolor{${colL}}{L}\\text{ layers}`, 960, 542, 26, 'formula', {color: sepia, a: clamp(wCacheComp * 2.2), write: wCacheComp, ink: 'fountain'});
  }

  // --- Lower Rule (y: 582) ---
  g.booktabsRule(210, 1710, 582, ruleInk, {
    a: intro * 0.62,
    t: ease(clamp((b.frame - 36) / 50)),
    double: false,
    seed: 1627,
  });

  // --- BOTTOM BAND (y: 604..790): Hand-Inked Archival Bottleneck Chain ---
  const botA = Math.max(intro * 0.28, tWall);
  const chainY = 682;

  // Node 1: n_h Private KV Slabs (left x=410)
  for (let s = 0; s < 4; s++) {
    const sy = 626 + s * 22;
    g.watercolor([264, sy, 114, 15], PAPER_INK.ochreWash, {
      a: botA * 0.65,
      t: botA,
      style: 'bar',
      seed: 1630 + s,
    });
    g.watercolor([386, sy, 114, 15], PAPER_INK.emeraldWash, {
      a: botA * 0.65,
      t: botA,
      style: 'bar',
      seed: 1640 + s,
    });
  }
  texRow(
    g,
    [
      {kind: 'tex', latex: `\\textcolor{${colK}}{n_h}`, size: 24},
      {kind: 'text', value: 'Private KV Slabs', color: ink, size: 22, weight: 700},
    ],
    382,
    744,
    22,
    {a: botA * 0.94, gap: 8},
  );

  // Hand-inked arrow 1 -> 2
  g.inkLine([548, chainY, 744, chainY], ink, {
    st: 2.6,
    a: botA * 0.88,
    t: Math.max(0.25, tWall),
    arrow: true,
    seed: 1651,
  });

  // Node 2: HBM Capacity Cap (center x=960)
  g.watercolor([792, 644, 336, 78], PAPER_INK.vermilionWash, {
    a: botA * 0.42,
    t: botA,
    style: 'wash',
    seed: 1657,
  });
  safeText(g, 'GPU HBM Cap', 960, 668, 25, 'anchor', {color: colM, a: botA * 0.96, weight: 700});
  safeText(g, 'Batch Size Ceiling', 960, 704, 21, 'anchor', {color: sepia, a: botA * 0.92});

  // Hand-inked arrow 2 -> 3
  g.inkLine([1162, chainY, 1344, chainY], colM, {
    st: 2.6,
    a: botA * 0.9,
    t: Math.max(0.25, tWall),
    arrow: true,
    seed: 1663,
  });

  // Node 3: Memory-Bound / Low MFU (right x=1530)
  g.watercolor([1372, 644, 316, 78], PAPER_INK.vermilionWash, {
    a: botA * 0.5,
    t: botA,
    style: 'wash',
    seed: 1667,
  });
  safeText(g, 'Memory-Bound', 1530, 668, 25, 'anchor', {color: colM, a: botA * 0.96, weight: 700});
  safeText(g, 'Low MFU', 1530, 704, 22, 'anchor', {color: ink, a: botA * 0.94, weight: 700});

  // Bottom-right archival source citation (18px, y = 824 <= 840)
  safeText(g, 'Ma & Ng, CS229 Notes (Spring 2026), §17.3, pp. 211–213', 1732, 824, 18, 'source', {
    color: sepia,
    a: intro * 0.88,
    align: 'right',
  });
}

// ===========================================================================
// s10 · Motivating KV Compression: Time Axis T vs Head Axis n_h (2442f)
// stableFrames: [1132, 2076]
// ===========================================================================
function s10_motivating_kv_compression(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tTimeFocus = onAt(b, 280, 52); // Time axis T highlight
  const tDiscardTry = onAt(b, 510, 48) * offAt(b, 670, 48); // brief coral lock warning when trying to drop old tokens
  const tHeadFocus = onAt(b, 765, 56); // Head axis n_h highlight
  const tRigid = onAt(b, 1430, 56); // rigid 1-to-1 pairing (2017 default)
  const tRelax = onAt(b, 1940, 260); // relaxing 1-to-1 tethers -> teasing grouped KV (smooth across 2076!)
  const tGqaTease = onAt(b, 2280, 56); // Grouped-Query Attention reveal

  const heads = 8;
  const timeCols = 10;
  const qx = 200;
  const qw = 108;
  const kvX = 530;
  const kvW = 1090;
  const colW = kvW / timeCols;
  const topY = 186;
  const rowPitch = 64;
  const rowH = 44;
  const botY = topY + (heads - 1) * rowPitch + rowH; // 678

  // --- LEFT RAIL: Head Axis n_h + 8 Query Head Blocks ---
  const headGlow = tHeadFocus * (1 - tRelax * 0.2);
  g.line([144, topY, 144, botY], P.cyan, 2.8, intro * (0.45 + 0.55 * headGlow), false, true, false, headGlow * 10);
  g.tex(`\\textcolor{${P.cyan}}{n_h}`, 102, (topY + botY) * 0.5, 34, 'formula', {
    a: intro * (0.65 + 0.35 * headGlow),
    glow: headGlow * 6,
  });
  safeText(g, 'Head Axis', 254, 134, 24, 'anchor', {
    color: P.cyan,
    a: intro * Math.max(0.4, tHeadFocus) * 0.96,
    weight: 700,
  });

  // --- BOTTOM AXIS: Time Axis T (Locked — hard to discard history) ---
  const timeA = intro * Math.max(0.42, tTimeFocus);
  const timeCol = tDiscardTry > 0.2 ? P.coral : P.gloss;
  drawHorizBracket(g, kvX, kvX + kvW, botY + 34, 14, timeCol, timeA * 0.85, 2.4);
  texRow(
    g,
    [
      {kind: 'text', value: 'Time Axis', color: P.gloss, size: 24},
      {kind: 'tex', latex: `T`, color: P.white, size: 28},
      {kind: 'text', value: '·  Long-Range Context', color: P.axis, size: 21},
    ],
    kvX + kvW * 0.5,
    botY + 72,
    24,
    {a: timeA * 0.94, gap: 10},
  );

  // Brief coral lock bracket on oldest token columns when narrating "risking lost long-range context"
  if (tDiscardTry > 0.005) {
    g.rect([kvX - 6, topY - 8, colW * 3 + 12, botY - topY + 16], P.coral, 2.8, tDiscardTry * 0.9, false, true, 10);
    safeText(g, 'Cannot Drop History', kvX + colW * 1.5, topY - 32, 22, 'anchor', {
      color: P.coral,
      a: tDiscardTry * 0.96,
      weight: 700,
    });
  }

  // Group target y-centers when relaxing 8 private KV rails -> 2 shared KV rails (4 query heads per group!)
  const groupCenterY = [
    topY + 1.5 * rowPitch + rowH * 0.5, // group 0 center (rows 0..3)
    topY + 5.5 * rowPitch + rowH * 0.5, // group 1 center (rows 4..7)
  ];

  // --- QUERY RAILS, TETHERS, AND KV RAILS ---
  const [rigidA, flexA] = crossfade(tRelax);

  for (let h = 0; h < heads; h++) {
    const qCenterY = topY + h * rowPitch + rowH * 0.5;
    const grp = h < 4 ? 0 : 1;
    const grpCol = grp === 0 ? P.cyan : P.purple;
    const kvCenterY = mix(qCenterY, groupCenterY[grp], tRelax);

    // Left Query Head bar (always 8 distinct query heads!)
    g.gradRect([qx, qCenterY - rowH * 0.5, qw, rowH], grpCol, P.blue, {
      dir: 'x',
      line: P.lightCyan,
      st: 1.5,
      a: intro * 0.86,
      glow: tHeadFocus * 6,
      main: true,
    });
    g.tex(`q_{${h + 1}}`, qx + qw * 0.5, qCenterY, 22, 'formula', {color: P.white, a: intro * 0.94});

    // Tethers between Query Head h and KV Rail:
    // Rigid 1-to-1 horizontal bar -> crossfades cleanly into graceful grouped bezier curves!
    if (rigidA > 0.005) {
      const tetherCol = tRigid > 0.2 ? P.coral : P.axis;
      g.line([qx + qw + 10, qCenterY, kvX - 10, qCenterY], tetherCol, 2.6, intro * rigidA * (0.55 + 0.4 * tRigid), true, false, false, tRigid * 6);
    }
    if (flexA > 0.005) {
      g.bezier(
        [qx + qw + 10, qCenterY],
        [qx + qw + 95, qCenterY],
        [kvX - 95, kvCenterY],
        [kvX - 10, kvCenterY],
        grpCol,
        {st: 2.6, a: intro * flexA * 0.92, arrow: true, glow: 8},
      );
    }

    // KV sequence rail (8 private rails smoothly coalescing into 2 thicker shared KV rails!)
    const isRep = h === 1 || h === 5;
    const kvRowA = intro * (isRep ? 0.92 : mix(0.78, 0.22, tRelax));
    const curRowH = isRep ? mix(rowH, rowH * 1.48, tRelax) : mix(rowH, rowH * 0.82, tRelax);
    const kvY = kvCenterY - curRowH * 0.5;

    for (let c = 0; c < timeCols; c++) {
      const cx = kvX + c * colW + 3;
      const cw = colW - 6;
      const fill1 = c % 2 === 0 ? P.gold : P.green;
      const fill2 = c % 2 === 0 ? P.orange : P.blue;
      g.gradRect([cx, kvY, cw, curRowH], fill1, fill2, {
        dir: 'x',
        line: isRep && tRelax > 0.35 ? grpCol : P.axis,
        st: isRep && tRelax > 0.35 ? 1.8 : 0.9,
        a: kvRowA * (0.62 + 0.3 * Math.abs(Math.sin(h * 1.3 + c * 0.9))),
        glow: isRep ? tRelax * 10 : 0,
        main: true,
      });
    }
  }

  // Top-right status label crossfading cleanly from "1-to-1 Pairing (2017)" -> "Grouped-Query Attention"
  const [oneToOneA, gqaLabelA] = crossfade(tGqaTease);
  safeText(g, '1-to-1 Pairing · 2017 Default', kvX + kvW * 0.5, 134, 24, 'anchor', {
    color: P.coral,
    a: tRigid * oneToOneA * 0.94,
  });
  safeText(g, 'Grouped-Query Attention', kvX + kvW * 0.5, 134, 28, 'anchor', {
    color: P.cyan,
    a: gqaLabelA * 0.98,
    weight: 700,
  });

  // Right-margin concise KV rail count callout
  if (rigidA > 0.05) {
    g.tex(`\\textcolor{${P.gold}}{n_h}\\text{ KV}`, 1710, (topY + botY) * 0.5, 28, 'formula', {
      color: P.gold,
      a: intro * Math.max(0.4, tHeadFocus) * rigidA * 0.94,
    });
  }
  if (flexA > 0.05) {
    g.tex(`\\textcolor{${P.cyan}}{n_g}\\ll \\textcolor{${P.gold}}{n_h}`, 1720, (topY + botY) * 0.5, 28, 'formula', {
      color: P.white,
      a: intro * flexA * 0.96,
    });
  }
}

const scenes: Record<string, Draw> = {
  s01_lecture_roadmap_and_codesign,
  s02_single_head_qkv_recap,
  s03_causal_triangle_and_matrix_form,
  s04_multi_head_parallel_replicas,
  s05_quadratic_compute_linear_memory,
  s06_why_kv_cache_drops_queries,
  s07_batch_size_bottleneck,
  s08_arithmetic_intensity_and_mfu,
  s09_kv_cache_wall_plate,
  s10_motivating_kv_compression,
};

export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
