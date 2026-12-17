import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  makeCam3D,
  type Cam3D,
  type Vec3,
} from '../../cinema3d';
import {
  crossfade,
  drawCross,
  drawGlowDot,
  drawRing,
  on,
  onAt,
  offAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared Geometric Primitives (100% PALETTE compliant, zero g.glass(), pure 3B1B)
// ---------------------------------------------------------------------------

/** Translucent filled frame with crisp border (clean vector alternative to g.glass). */
function panel(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  {
    fill = P.blue,
    fill2,
    line = P.cyan,
    fillAlpha = 0.14,
    st = 2.2,
    a = 1,
    glow = 0,
    main = true,
  }: {
    fill?: string;
    fill2?: string;
    line?: string;
    fillAlpha?: number;
    st?: number;
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  g.poly(
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ],
    {fill, fill2, line, st, a, fillAlpha, glow, main},
  );
}

/** Crisp geometric document card glyph with folded corner & horizontal text lines. */
function drawDocGlyph(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  a: number,
  {
    fillAlpha = 0.16,
    glow = 0,
    main = false,
    lines = 3,
  }: {fillAlpha?: number; glow?: number; main?: boolean; lines?: number} = {},
): void {
  if (a <= 0.005) return;
  const fold = Math.min(w, h) * 0.22;
  const pts: Point[] = [
    [x, y],
    [x + w - fold, y],
    [x + w, y + fold],
    [x + w, y + h],
    [x, y + h],
  ];
  g.poly(pts, {fill: color, line: color, st: 2.0, a, fillAlpha, glow, main});
  g.path(
    [
      [x + w - fold, y],
      [x + w - fold, y + fold],
      [x + w, y + fold],
    ],
    color,
    1.6,
    a * 0.85,
    false,
  );
  const padX = w * 0.16;
  const topY = y + fold + h * 0.14;
  const usableH = Math.max(12, h - fold - h * 0.28);
  for (let i = 0; i < lines; i++) {
    const ly = topY + (i / Math.max(1, lines - 1)) * usableH * 0.72;
    const lw = (w - padX * 2) * (i === lines - 1 ? 0.62 : 0.94);
    g.line([x + padX, ly, x + padX + lw, ly], color, 2.0, a * 0.72, false, false);
  }
}

/** Regular hexagon / shield polygon centered at (cx, cy). */
function drawHexagon(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  {
    fill = P.coral,
    line = P.coral,
    fillAlpha = 0.18,
    st = 2.6,
    a = 1,
    glow = 8,
    rot = -Math.PI / 2,
    main = false,
  }: {
    fill?: string;
    line?: string;
    fillAlpha?: number;
    st?: number;
    a?: number;
    glow?: number;
    rot?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || r <= 1) return;
  const pts: Point[] = [];
  for (let i = 0; i < 6; i++) {
    const th = rot + (i * Math.PI) / 3;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.poly(pts, {fill, line, st, a, fillAlpha, glow, main});
}

/** 3D wireframe luminous neural sphere rendered via cinema3d.ts projection. */
function drawSphere3D(
  g: Stage,
  cam: Cam3D,
  center: Vec3,
  radius: number,
  {
    latCount = 5,
    lonCount = 8,
    lineColor = P.cyan,
    coreColor = P.lightCyan,
    a = 1,
    glow = 8,
    spin = 0,
    main = true,
  }: {
    latCount?: number;
    lonCount?: number;
    lineColor?: string;
    coreColor?: string;
    a?: number;
    glow?: number;
    spin?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  const [cx, cy, cz] = center;
  const segs = 32;
  // Latitudes
  for (let i = 1; i <= latCount; i++) {
    const phi = ((i / (latCount + 1)) - 0.5) * Math.PI;
    const rr = radius * Math.cos(phi);
    const zz = cz + radius * Math.sin(phi);
    const pts: Vec3[] = [];
    for (let s = 0; s <= segs; s++) {
      const th = spin + (s / segs) * Math.PI * 2;
      pts.push([cx + rr * Math.cos(th), cy + rr * Math.sin(th), zz]);
    }
    drawCurve3D(g, cam, pts, lineColor, {st: 1.5, a: a * 0.52, main});
  }
  // Longitudes
  for (let j = 0; j < lonCount; j++) {
    const th = spin + (j / lonCount) * Math.PI;
    const pts: Vec3[] = [];
    for (let s = 0; s <= segs; s++) {
      const phi = (s / segs) * Math.PI * 2;
      pts.push([
        cx + radius * Math.cos(phi) * Math.cos(th),
        cy + radius * Math.cos(phi) * Math.sin(th),
        cz + radius * Math.sin(phi),
      ]);
    }
    drawCurve3D(g, cam, pts, lineColor, {st: 1.5, a: a * 0.45, main});
  }
  // Inner glowing core nodes
  const pr = cam.project(center);
  if (pr.visible) {
    drawGlowDot(g, pr.x, pr.y, 16, coreColor, {a: a * 0.85, glow, coreRatio: 0.45});
  }
}

/** Project a 3D box wireframe (used for GPU clusters & 3D stage pillars). */
function drawBox3D(
  g: Stage,
  cam: Cam3D,
  [x0, y0, z0]: Vec3,
  [x1, y1, z1]: Vec3,
  {
    fill = P.blue,
    line = P.cyan,
    fillAlpha = 0.24,
    st = 1.6,
    a = 1,
    glow = 0,
    main = true,
  }: {
    fill?: string;
    line?: string;
    fillAlpha?: number;
    st?: number;
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  const v: Vec3[] = [
    [x0, y0, z0],
    [x1, y0, z0],
    [x1, y1, z0],
    [x0, y1, z0],
    [x0, y0, z1],
    [x1, y0, z1],
    [x1, y1, z1],
    [x0, y1, z1],
  ];
  const p = v.map(pt => cam.project(pt));
  if (p.some(pt => !pt.visible)) return;
  const faces: readonly [number, number, number, number, number][] = [
    [4, 5, 6, 7, 1.0], // top
    [0, 1, 5, 4, 0.72], // front-y0
    [1, 2, 6, 5, 0.56], // right-x1
    [2, 3, 7, 6, 0.48], // back-y1
    [3, 0, 4, 7, 0.62], // left-x0
  ];
  const sorted = faces
    .map(([i0, i1, i2, i3, shade]) => ({
      pts: [
        [p[i0].x, p[i0].y],
        [p[i1].x, p[i1].y],
        [p[i2].x, p[i2].y],
        [p[i3].x, p[i3].y],
      ] as Point[],
      depth: (p[i0].depth + p[i1].depth + p[i2].depth + p[i3].depth) * 0.25,
      shade,
    }))
    .sort((A, B) => B.depth - A.depth);
  for (const f of sorted) {
    g.poly(f.pts, {
      fill,
      line,
      st,
      a: a * (0.45 + 0.55 * f.shade),
      fillAlpha,
      glow,
      main,
    });
  }
}

/** Cubic bezier point evaluation at parameter t in [0, 1]. */
function evalBezier(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
    u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1],
  ];
}

// ---------------------------------------------------------------------------
// Scene 51: The Off-the-Shelf LLM Knowledge Gap (2519f)
// ---------------------------------------------------------------------------
function drawS51(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const ragT = on(b, 'rag', 48);
  const offShelfT = on(b, 'offShelf', 48);
  const vaultT = on(b, 'privateVault', 54);
  const memoT = on(b, 'memos', 40);
  const earnT = on(b, 'earnings', 40);
  const bankT = on(b, 'bank', 40);

  // Smooth monotonic 3D sphere spin (stops cleanly near end)
  const spin = ease(b.frame / 2450) * 1.15;
  const sphereShiftX = mix(960, 505, vaultT);
  const haloRadius = mix(2.75, 1.92, vaultT);
  const cam = makeCam3D({
    yaw: -0.55,
    pitch: 0.34,
    dist: 5.4,
    cx: sphereShiftX,
    cy: 430,
    scale: 880,
  });

  // Left grand luminous 3D neural sphere + tilted cyan Public Web orbital rings
  drawSphere3D(g, cam, [0, 0, 0], 1.18, {
    latCount: 5,
    lonCount: 9,
    lineColor: P.cyan,
    coreColor: P.lightCyan,
    a: intro * 0.96,
    glow: 14,
    spin,
    main: true,
  });

  // Wide tilted cyan Public Web ring + outer subtle orbit
  const ringPts: Vec3[] = [];
  const outerRingPts: Vec3[] = [];
  const ringSegs = 64;
  for (let i = 0; i <= ringSegs; i++) {
    const th = (i / ringSegs) * Math.PI * 2;
    const rx = haloRadius * Math.cos(th);
    const ry = haloRadius * Math.sin(th);
    const rz = 0.44 * Math.sin(th + 0.4);
    ringPts.push([rx, ry, rz]);
    const or = haloRadius * 1.16;
    outerRingPts.push([or * Math.cos(th), or * Math.sin(th), -0.32 * Math.sin(th + 0.9)]);
  }
  drawCurve3D(g, cam, ringPts, P.lightCyan, {st: 3.2, a: intro * 0.88, glow: 10, main: true});
  drawCurve3D(g, cam, outerRingPts, P.blue, {st: 1.8, a: intro * 0.46, dashed: true, main: true});

  // Orbiting public-web data tokens along the cyan ring
  for (let k = 0; k < 6; k++) {
    const th = spin * 1.4 + (k / 6) * Math.PI * 2;
    const pr = cam.project([haloRadius * Math.cos(th), haloRadius * Math.sin(th), 0.44 * Math.sin(th + 0.4)]);
    if (pr.visible) {
      drawGlowDot(g, pr.x, pr.y, 5.5, P.cyan, {a: intro * 0.9, glow: 8});
    }
  }

  // Labels on left sphere
  safeText(g, 'Off-the-Shelf LLM', sphereShiftX, 165, 32, 'anchor', {
    color: P.white,
    a: intro * mix(0.65, 1.0, offShelfT),
    weight: 700,
  });
  safeText(g, 'Public Web', sphereShiftX, 728, 25, 'gloss', {
    color: P.lightCyan,
    a: intro * 0.92,
  });

  // Subtle RAG paradigm callout before split, fading completely out as wall rises
  const ragBadgeA = ragT * (1 - vaultT);
  if (ragBadgeA > 0.01) {
    safeText(g, 'RAG · §16.4', sphereShiftX, 782, 24, 'formula', {
      color: P.gold,
      a: ragBadgeA,
      weight: 700,
    });
  }

  // Crisp vertical crimson-dashed isolation boundary wall (x = 1040)
  if (vaultT > 0.01) {
    const wallTop = mix(430, 145, vaultT);
    const wallBot = mix(430, 745, vaultT);
    g.line([1040, wallTop, 1040, wallBot], P.coral, 3.2, vaultT * 0.9, false, true, true, 10);
    drawHexagon(g, 1040, 445, 22 * vaultT, {
      fill: P.coral,
      line: P.coral,
      fillAlpha: 0.22,
      st: 2.4,
      a: vaultT,
      glow: 10,
    });
    drawCross(g, 1040, 445, 9 * vaultT, P.white, {st: 2.4, a: vaultT, glow: 0});
  }

  // Right sealed amber Private Vault (x in [1145, 1795], y in [175, 725])
  if (vaultT > 0.01) {
    panel(g, 1145, 185, 645, 530, {
      fill: P.gold,
      line: P.gold,
      fillAlpha: 0.09,
      st: 2.8,
      a: vaultT,
      glow: 8,
      main: true,
    });
    // Inner double-lock perimeter
    g.rect([1163, 203, 609, 494], P.orange, 1.4, vaultT * 0.55, false, true);
    safeText(g, 'Private Vault', 1468, 148, 32, 'anchor', {
      color: P.gold,
      a: vaultT,
      weight: 700,
    });

    // Three geometric private file glyphs illuminating on word beat
    const docs: readonly [string, number, number, string][] = [
      ['CEO Memos', 260, memoT, P.gold],
      ['Earnings Projections', 415, earnT, P.orange],
      ['Bank Statements', 570, bankT, P.gold],
    ];
    for (const [label, cy, dt, col] of docs) {
      const a = vaultT * mix(0.22, 1.0, dt);
      const lift = (1 - dt) * 14;
      drawDocGlyph(g, 1215, cy - 38 + lift, 74, 88, col, a, {
        fillAlpha: 0.2,
        glow: dt * 10,
        lines: 3,
      });
      safeText(g, label, 1320, cy + 6 + lift, 26, 'anchor', {
        color: P.white,
        a,
        align: 'left',
      });
      // Small sealed lock dot on right edge of card
      drawRing(g, 1720, cy + 6 + lift, 11, col, {st: 2.2, a: a * 0.9, glow: dt * 6});
      g.dot(1720, cy + 6 + lift, 4, col, a, false, 0);
    }
  }

  // Incoming private query probes bouncing off the boundary wall (f = 1880..2440)
  const probeStart = 1880;
  if (b.frame > probeStart) {
    const u = ease((b.frame - probeStart) / 340);
    const p0: Point = [1215, 445];
    const wallHit: Point = [1052, 445];
    const bounceEnd: Point = [1155, 610];
    const seg1 = clamp(u / 0.55);
    const seg2 = clamp((u - 0.55) / 0.45);
    if (seg1 > 0.01) {
      const qx = mix(p0[0], wallHit[0], ease(seg1));
      g.line([p0[0], p0[1], qx, wallHit[1]], P.gold, 3.0, vaultT * (1 - seg2 * 0.4), true, false, false, 8);
      if (seg2 < 0.05) {
        drawGlowDot(g, qx, wallHit[1], 7, P.gold, {a: vaultT, glow: 10});
      }
    }
    if (seg2 > 0.01) {
      const bx = mix(wallHit[0], bounceEnd[0], ease(seg2));
      const by = mix(wallHit[1], bounceEnd[1], ease(seg2));
      g.line([wallHit[0], wallHit[1], bx, by], P.coral, 2.8, (1 - seg2 * 0.3) * vaultT, true, false, true, 8);
      drawRing(g, wallHit[0], wallHit[1], 14 + seg2 * 28, P.coral, {
        st: 2.2,
        a: (1 - seg2) * 0.85,
        glow: 8,
      });
    }
  }

  // Subtle dotted bridge hint across the boundary near scene close
  const bridgeT = onAt(b, 2280, 75);
  if (bridgeT > 0.01) {
    g.bezier([750, 265], [920, 175], [1080, 175], [1220, 245], P.cyan, {
      st: 2.6,
      a: bridgeT * 0.78,
      t: bridgeT,
      arrow: true,
      dashed: true,
      glow: 10,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 52: Why Fine-Tuning Alone Hits Practical Barriers (2375f)
// ---------------------------------------------------------------------------
function drawS52(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const ftT = on(b, 'fineTune', 52);
  const barT = on(b, 'barriers', 48);
  const expT = on(b, 'expensive', 56);
  const memoT = on(b, 'newMemo', 48);
  const staleT = on(b, 'retrain', 52);

  // Left: compact emerald Private Document Stack (x in [105, 345], y in [310, 560])
  const stackA = intro;
  for (let i = 0; i < 4; i++) {
    const ox = 135 + i * 16;
    const oy = 370 - i * 14;
    drawDocGlyph(g, ox, oy, 118, 148, P.green, stackA * (0.55 + i * 0.14), {
      fillAlpha: 0.16,
      glow: i === 3 ? 6 : 0,
      main: i === 3,
      lines: 4,
    });
  }
  safeText(g, 'Private Corpus', 215, 588, 26, 'anchor', {color: P.green, a: stackA, weight: 700});

  // Pushing gradient arrow from small corpus into colossal 1T GPU cluster
  if (ftT > 0.01) {
    g.bezier([330, 425], [435, 425], [490, 425], [585, 425], P.gold, {
      st: 3.4,
      a: ftT,
      t: ftT,
      arrow: true,
      glow: 10,
      main: true,
    });
    g.tex(
      `\\theta \\leftarrow \\theta - \\eta \\nabla \\mathcal{L}`,
      458,
      368,
      25,
      'formula',
      {color: P.gold, a: ftT, write: ftT},
    );
  }

  // Center: Colossal 3D 1T Param GPU Cluster Matrix (cinema3d.ts)
  const cam = makeCam3D({
    yaw: -0.68,
    pitch: 0.44,
    dist: 6.2,
    cx: 915,
    cy: 422,
    scale: 800,
  });

  drawGrid3D(g, cam, {
    xRange: [-1.7, 1.7],
    yRange: [-1.5, 1.5],
    z: -0.95,
    stepX: 0.85,
    stepY: 0.75,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.28,
    borderAlpha: intro * 0.72,
    main: true,
  });

  // 3x3x2 stack of glowing GPU tensor blocks; crossfade cleanly from cyan/blue to coral when stale
  const [freshA, staleA] = crossfade(staleT);
  const cols = 3;
  const rows = 3;
  const layers = 2;
  for (let lz = 0; lz < layers; lz++) {
    for (let ix = 0; ix < cols; ix++) {
      for (let iy = 0; iy < rows; iy++) {
        const bx = -1.2 + ix * 0.92;
        const by = -1.1 + iy * 0.88;
        const bz = -0.82 + lz * 0.72;
        const blockT = clamp((ftT * 1.4) - (ix + iy + lz) * 0.06);
        const ba = intro * mix(0.45, 0.96, blockT);
        if (freshA > 0.01) {
          drawBox3D(g, cam, [bx, by, bz], [bx + 0.58, by + 0.54, bz + 0.46], {
            fill: lz === 1 ? P.cyan : P.blue,
            line: P.lightCyan,
            fillAlpha: 0.22,
            st: 1.4,
            a: ba * freshA,
            main: true,
          });
        }
        if (staleA > 0.01) {
          drawBox3D(g, cam, [bx, by, bz], [bx + 0.58, by + 0.54, bz + 0.46], {
            fill: P.coral,
            line: P.orange,
            fillAlpha: 0.24,
            st: 1.5,
            a: ba * staleA,
            glow: 4,
            main: true,
          });
        }
      }
    }
  }

  safeText(g, '1T Param Fine-Tune', 915, 152, 32, 'anchor', {
    color: P.white,
    a: intro,
    weight: 700,
  });

  // Stale Weights badge smoothly crossfading in cleanly below 3D cluster floor
  if (staleT > 0.01) {
    panel(g, 775, 760, 280, 56, {
      fill: P.coral,
      line: P.coral,
      fillAlpha: 0.18,
      st: 2.2,
      a: staleT,
      glow: 10,
      main: false,
    });
    safeText(g, 'Stale Weights', 915, 789, 26, 'anchor', {
      color: P.coral,
      a: staleT,
      weight: 700,
    });
  }

  // Newly arriving gold Memo dropping onto the Private Corpus at cues.newMemo
  if (memoT > 0.01) {
    const dropY = mix(115, 225, memoT);
    drawDocGlyph(g, 168, dropY, 82, 100, P.gold, memoT, {
      fillAlpha: 0.26,
      glow: 12,
      lines: 3,
    });
    safeText(g, 'New Memo', 209, dropY - 26, 24, 'anchor', {
      color: P.gold,
      a: memoT,
      weight: 700,
    });
    // Shockwave arrow toward cluster
    const shockT = onAt(b, 2050, 46);
    if (shockT > 0.01) {
      g.bezier([265, 275], [440, 210], [600, 215], [735, 295], P.coral, {
        st: 2.8,
        a: shockT,
        t: shockT,
        arrow: true,
        dashed: true,
        glow: 10,
      });
    }
  }

  // Right Telemetry Panel: Surging GPU Cost & Retrain-Time vertical bars (x in [1360, 1810])
  if (barT > 0.01) {
    const baseY = 700;
    const maxH = 440;
    g.line([1370, baseY, 1810, baseY], P.axis, 2.2, barT, false, true);

    const costLevel = mix(0.16, 0.94, expT);
    const retrainLevel = mix(0.12, 0.84, Math.max(expT * 0.62, staleT));

    // Bar 1: High Hosting Cost
    const h1 = maxH * costLevel;
    g.gradRect([1425, baseY - h1, 128, h1], P.orange, P.coral, {
      dir: 'y',
      line: P.coral,
      st: 2.2,
      a: barT,
      glow: expT * 12,
      main: true,
    });
    safeText(g, 'GPU Cost', 1489, baseY + 34, 23, 'anchor', {color: P.white, a: barT});
    safeText(g, 'High Hosting Cost', 1590, 152, 28, 'anchor', {
      color: P.coral,
      a: barT * mix(0.5, 1.0, expT),
      weight: 700,
    });

    // Bar 2: Retrain Latency
    const h2 = maxH * retrainLevel;
    g.gradRect([1620, baseY - h2, 128, h2], P.gold, P.orange, {
      dir: 'y',
      line: P.gold,
      st: 2.2,
      a: barT,
      glow: staleT * 10,
      main: true,
    });
    safeText(g, 'Retrain Time', 1684, baseY + 34, 23, 'anchor', {color: P.white, a: barT});

    // Subtle horizontal threshold dashes
    for (let t = 1; t <= 4; t++) {
      const ty = baseY - (t / 4) * maxH;
      g.line([1370, ty, 1805, ty], P.axis, 1.0, barT * 0.25, false, false, true);
    }
  }
}

// ---------------------------------------------------------------------------
// Scene 53: Two-Step Retrieval-Augmented Generation (RAG) — Figure 16.2 (2860f)
// ---------------------------------------------------------------------------
function drawS53(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const figT = on(b, 'fig', 42);
  const queryT = on(b, 'query', 48);
  const corpusT = on(b, 'corpus', 48);
  const retT = on(b, 'retrieve', 52);
  const passT = on(b, 'passages', 48);
  const tradeT = on(b, 'tradeoff', 44);
  const mergeT = on(b, 'merge', 54);
  const frozenT = on(b, 'frozen', 48);
  const ansT = on(b, 'answer', 54);

  // Subtle architectural Figure 16.2 attribution bottom-right
  safeText(g, 'Figure 16.2 · CS229 Notes §16.4', 1840, 848, 20, 'source', {
    color: P.gloss,
    a: intro * figT * 0.8,
    align: 'right',
  });

  // 1) Left Query Pill: "CS229 bias-variance" (x in [78, 412], y in [188, 286])
  const qA = intro * mix(0.25, 1.0, queryT);
  panel(g, 78, 188, 334, 96, {
    fill: P.cyan,
    line: P.cyan,
    fillAlpha: 0.16,
    st: 2.6,
    a: qA,
    glow: queryT * 10,
    main: true,
  });
  safeText(g, '"CS229 bias-variance"', 245, 238, 24, 'sample', {
    color: P.white,
    a: qA,
    weight: 700,
  });
  g.tex('q', 245, 152, 32, 'formula', {color: P.cyan, a: qA, write: 1});

  // 2) Lower-Left CS229 Corpus Stack (x in [88, 402], y in [490, 770])
  const cA = intro * mix(0.22, 1.0, corpusT);
  panel(g, 88, 495, 314, 270, {
    fill: P.blue,
    line: P.lightCyan,
    fillAlpha: 0.1,
    st: 2.2,
    a: cA,
    main: true,
  });
  safeText(g, 'CS229 Corpus', 245, 534, 26, 'anchor', {color: P.lightCyan, a: cA, weight: 700});
  const items: readonly [string, number][] = [
    ['Course Notes', 598],
    ['Handouts', 662],
    ['FAQs', 726],
  ];
  for (let i = 0; i < items.length; i++) {
    const [nm, iy] = items[i];
    const lit = i === 0 ? tradeT : 0;
    panel(g, 114, iy - 22, 262, 44, {
      fill: lit > 0.1 ? P.green : P.blue,
      line: lit > 0.1 ? P.green : P.cyan,
      fillAlpha: 0.12 + lit * 0.14,
      st: 1.6 + lit * 1.0,
      a: cA,
      glow: lit * 8,
      main: false,
    });
    safeText(g, nm, 245, iy + 1, 22, 'anchor', {color: P.white, a: cA});
  }

  // 3) Center-Left Retrieval Engine Prism (x in [525, 765], y in [345, 565])
  const rA = intro * mix(0.3, 1.0, retT);
  panel(g, 525, 355, 240, 210, {
    fill: P.cyan,
    fill2: P.blue,
    line: P.cyan,
    fillAlpha: 0.16,
    st: 2.8,
    a: rA,
    glow: retT * 12,
    main: true,
  });
  safeText(g, 'Retrieval', 645, 422, 30, 'anchor', {color: P.white, a: rA, weight: 700});
  g.tex(`\\phi_\\theta(q)^\\top \\phi_\\theta(d)`, 645, 496, 26, 'formula', {
    color: P.lightCyan,
    a: rA,
    write: retT,
  });

  // Arrows into Retrieval from Query & Corpus
  g.bezier([412, 245], [475, 245], [475, 420], [525, 420], P.cyan, {
    st: 2.8,
    a: rA,
    t: retT,
    arrow: true,
    glow: 8,
  });
  g.bezier([402, 625], [475, 625], [475, 505], [525, 505], P.lightCyan, {
    st: 2.6,
    a: rA,
    t: retT,
    arrow: true,
    dashed: true,
  });

  // 4) Center-Right Extracted Top 5-10 Passages (x in [865, 1185], y in [340, 625])
  if (passT > 0.01) {
    safeText(g, 'Top 5-10 Passages', 1025, 315, 26, 'anchor', {
      color: P.green,
      a: passT,
      weight: 700,
    });
    // Arrow from Retrieval to Passages
    g.line([765, 460, 862, 460], P.green, 3.0, passT, true, false, false, 8);

    const cardCount = 5;
    for (let i = 0; i < cardCount; i++) {
      const cy = 352 + i * 54;
      const isHero = i === 1;
      const cardA = passT * (isHero ? 1.0 : mix(0.85, 0.45, tradeT));
      panel(g, 870, cy, 310, 44, {
        fill: P.green,
        line: isHero ? P.gold : P.green,
        fillAlpha: isHero ? 0.24 : 0.12,
        st: isHero ? 2.6 : 1.6,
        a: cardA,
        glow: isHero ? tradeT * 12 : 0,
        main: true,
      });
      if (isHero) {
        safeText(g, 'Bias-Variance Tradeoff', 1025, cy + 23, 21, 'anchor', {
          color: P.white,
          a: cardA,
          weight: 700,
        });
      } else {
        g.line([895, cy + 22, 1085 + (i % 2) * 55, cy + 22], P.green, 2.2, cardA * 0.72);
      }
    }
    g.tex(`\\hat{R}(q)`, 1025, 654, 30, 'formula', {color: P.green, a: passT, write: passT});
  }

  // 5) Right: LLM Context + Frozen LLM Prism (x in [1310, 1795], y in [185, 705])
  const llmA = intro * mix(0.28, 1.0, Math.max(mergeT * 0.7, frozenT));
  // Upper Query Bypass Arc -> LLM Context
  if (mergeT > 0.01) {
    g.bezier([412, 215], [760, 118], [1080, 128], [1315, 290], P.cyan, {
      st: 3.0,
      a: mergeT * 0.92,
      t: mergeT,
      arrow: true,
      glow: 8,
    });
    // Smooth translucent horizontal flow ribbon from Top 5-10 Passages -> LLM Context
    const ribPts: Point[] = [];
    const rSegs = 16;
    for (let s = 0; s <= rSegs; s++) {
      const u = (s / rSegs) * mergeT;
      ribPts.push(evalBezier([1182, 408], [1248, 408], [1248, 378], [1315, 378], u));
    }
    for (let s = rSegs; s >= 0; s--) {
      const u = (s / rSegs) * mergeT;
      ribPts.push(evalBezier([1182, 466], [1248, 466], [1248, 444], [1315, 444], u));
    }
    g.poly(ribPts, {
      fill: P.green,
      fill2: P.cyan,
      line: P.green,
      st: 1.8,
      a: mergeT * 0.9,
      fillAlpha: 0.24,
      glow: 8,
      main: false,
    });
    g.bezier([1182, 437], [1248, 437], [1248, 411], [1315, 411], P.green, {
      st: 2.8,
      a: mergeT,
      t: mergeT,
      arrow: true,
      glow: 10,
    });
  }

  // Prompt Context Window box
  panel(g, 1318, 265, 152, 220, {
    fill: P.gold,
    line: P.gold,
    fillAlpha: 0.13,
    st: 2.2,
    a: llmA,
    glow: mergeT * 8,
    main: true,
  });
  safeText(g, 'Context', 1394, 304, 23, 'anchor', {color: P.gold, a: llmA, weight: 700});
  g.tex(`q`, 1394, 364, 28, 'formula', {color: P.cyan, a: llmA * mergeT, write: 1});
  g.tex(`+`, 1394, 402, 24, 'formula', {color: P.white, a: llmA * mergeT, write: 1});
  g.tex(`\\hat{R}(q)`, 1394, 444, 28, 'formula', {color: P.green, a: llmA * mergeT, write: 1});

  // Frozen LLM Generator Prism
  panel(g, 1510, 240, 290, 270, {
    fill: P.blue,
    fill2: P.purple,
    line: P.lightCyan,
    fillAlpha: 0.18,
    st: 3.0,
    a: llmA,
    glow: frozenT * 14,
    main: true,
  });
  g.line([1470, 375, 1508, 375], P.gold, 2.8, llmA * mergeT, true, false, false, 6);
  safeText(g, 'Frozen LLM', 1655, 315, 30, 'anchor', {color: P.white, a: llmA, weight: 700});
  g.tex(`\\psi\\ \\text{fixed}`, 1655, 386, 28, 'formula', {
    color: P.lightCyan,
    a: llmA * mix(0.4, 1.0, frozenT),
    write: 1,
  });
  // Crystalline frozen lock ring
  drawRing(g, 1655, 458, 22, P.lightCyan, {st: 2.4, a: llmA * frozenT, glow: 10});
  g.dot(1655, 458, 6, P.white, llmA * frozenT, false, 6);
  safeText(g, 'Frozen Weights', 1655, 550, 23, 'gloss', {
    color: P.lightCyan,
    a: llmA * frozenT,
  });

  // 6) Grounded Golden Answer Stream emerging below Frozen LLM
  if (ansT > 0.01) {
    g.line([1655, 580, 1655, 650], P.gold, 3.2, ansT, true, false, false, 12);
    panel(g, 1495, 662, 320, 86, {
      fill: P.gold,
      line: P.gold,
      fillAlpha: 0.2,
      st: 2.8,
      a: ansT,
      glow: 14,
      main: true,
    });
    safeText(g, 'Grounded Answer', 1655, 694, 24, 'anchor', {
      color: P.gold,
      a: ansT,
      weight: 700,
    });
    g.tex(`y \\sim p_\\psi(y \\mid q, \\hat{R}(q))`, 1655, 728, 22, 'formula', {
      color: P.white,
      a: ansT,
      write: ansT,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 54: The Unified Retrieval & RAG Equation — ARCHIVAL COTTON-PAPER PLATE #3 (2910f)
// ---------------------------------------------------------------------------
function drawS54(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const sheetT = on(b, 'sheet', 48);
  const eq1T = on(b, 'eq1', 54);
  const focusT = on(b, 'focus', 42);
  const eq2T = on(b, 'eq2', 54);
  const eq3T = on(b, 'eq3', 54);
  const sepT = on(b, 'separate', 48);

  const paperA = intro;

  // CRITICAL: Paint 300gsm archival cotton paper FIRST so check-act-frames switches to PAPER_INK palette!
  // Width: 1660/1920 = 86.5%; Height: 750/890 = 84.3% (<= 86% ceiling, y in [96, 846] <= 885)
  g.paper([130, 96, 1660, 750], paperA, 1454);

  // Header band (y = 140) + top archival booktabs rule (y = 176)
  const headA = paperA * mix(0.55, 1.0, sheetT);
  g.text('CS229 · UNIFIED RETRIEVAL & RAG STACK', 200, 142, 21, 'anchor', {
    color: PAPER_INK.sepia,
    a: headA,
    align: 'left',
    weight: 700,
  });
  g.text('Yilmaz et al. 2008 · Ma & Ng, CS229 Notes, pp. 199–201', 1720, 142, 19, 'source', {
    color: PAPER_INK.sepia,
    a: headA,
    align: 'right',
  });
  g.booktabsRule(195, 1725, 176, PAPER_INK.faintRule, {
    a: headA,
    t: Math.max(0.2, sheetT),
    double: true,
    seed: 5401,
  });

  // -------------------------------------------------------------------------
  // Band 1: Geometric Retrieval (y in [195, 378])
  // -------------------------------------------------------------------------
  const b1TagA = paperA * mix(0.35, 1.0, eq1T);
  g.watercolor([194, 224, 232, 46], PAPER_INK.prussianWash, {
    a: b1TagA * 0.55,
    t: Math.max(0.15, eq1T),
    style: 'wash',
    seed: 5411,
  });
  g.text('I. Vector Search', 208, 250, 26, 'anchor', {
    color: PAPER_INK.prussian,
    a: b1TagA,
    align: 'left',
    weight: 700,
  });
  g.text('Unit-normalized', 208, 294, 20, 'gloss', {
    color: PAPER_INK.sepia,
    a: b1TagA * 0.9,
    align: 'left',
  });
  g.text('cosine lookup', 208, 322, 20, 'gloss', {
    color: PAPER_INK.sepia,
    a: b1TagA * 0.9,
    align: 'left',
  });

  if (eq1T > 0.01) {
    // Soft Prussian watercolor underline aligned cleanly beneath phi_theta(q)^T phi_theta(d)
    g.watercolor([1114, 300, 226, 20], PAPER_INK.prussianWash, {
      a: focusT * 0.44,
      t: focusT,
      style: 'underline',
      seed: 5412,
    });
    g.tex(
      `\\hat{R}(q) = \\mathrm{Top\\text{-}}k_{d \\in \\mathcal{D}}\\; \\textcolor{${PAPER_INK.prussian}}{\\phi_\\theta}(q)^\\top \\textcolor{${PAPER_INK.prussian}}{\\phi_\\theta}(d)`,
      1065,
      278,
      42,
      'formula',
      {
        color: PAPER_INK.carbon,
        a: paperA * eq1T,
        write: eq1T,
        ink: 'fountain',
      },
    );
  }
  g.booktabsRule(195, 1725, 384, PAPER_INK.faintRule, {
    a: paperA * 0.85,
    t: Math.max(0.15, eq1T),
    double: false,
    seed: 5402,
  });

  // -------------------------------------------------------------------------
  // Band 2: Ranking Audit — NDCG@k (y in [400, 580])
  // -------------------------------------------------------------------------
  const b2TagA = paperA * mix(0.28, 1.0, eq2T);
  g.watercolor([194, 434, 205, 46], PAPER_INK.emeraldWash, {
    a: b2TagA * 0.52,
    t: Math.max(0.15, eq2T),
    style: 'wash',
    seed: 5421,
  });
  g.text('II. NDCG@k', 208, 460, 26, 'anchor', {
    color: PAPER_INK.emerald,
    a: b2TagA,
    align: 'left',
    weight: 700,
  });
  g.text('Discounted', 208, 504, 20, 'gloss', {
    color: PAPER_INK.sepia,
    a: b2TagA * 0.9,
    align: 'left',
  });
  g.text('ranking audit', 208, 532, 20, 'gloss', {
    color: PAPER_INK.sepia,
    a: b2TagA * 0.9,
    align: 'left',
  });

  if (eq2T > 0.01) {
    g.watercolor([802, 514, 232, 20], PAPER_INK.emeraldWash, {
      a: eq2T * 0.38,
      t: eq2T,
      style: 'underline',
      seed: 5422,
    });
    g.tex(
      `\\textcolor{${PAPER_INK.emerald}}{\\mathrm{NDCG@}k}(q) = \\frac{\\mathrm{DCG@}k(q)}{\\mathrm{IDCG@}k(q)}`,
      1065,
      490,
      42,
      'formula',
      {
        color: PAPER_INK.carbon,
        a: paperA * eq2T,
        write: eq2T,
        ink: 'fountain',
      },
    );
  }
  g.booktabsRule(195, 1725, 594, PAPER_INK.faintRule, {
    a: paperA * 0.85,
    t: Math.max(0.15, eq2T),
    double: false,
    seed: 5403,
  });

  // -------------------------------------------------------------------------
  // Band 3: Grounded Generation — RAG (y in [608, 790])
  // -------------------------------------------------------------------------
  const b3TagA = paperA * mix(0.24, 1.0, eq3T);
  g.watercolor([194, 638, 178, 46], PAPER_INK.goldWash, {
    a: b3TagA * 0.58,
    t: Math.max(0.15, eq3T),
    style: 'wash',
    seed: 5431,
  });
  g.text('III. RAG', 208, 664, 26, 'anchor', {
    color: PAPER_INK.ochre,
    a: b3TagA,
    align: 'left',
    weight: 700,
  });
  g.text('Frozen generator', 208, 708, 20, 'gloss', {
    color: PAPER_INK.sepia,
    a: b3TagA * 0.9,
    align: 'left',
  });
  g.text('conditioned on docs', 208, 736, 20, 'gloss', {
    color: PAPER_INK.sepia,
    a: b3TagA * 0.9,
    align: 'left',
  });

  if (eq3T > 0.01) {
    g.watercolor([1136, 718, 92, 20], PAPER_INK.prussianWash, {
      a: eq3T * 0.38,
      t: eq3T,
      style: 'underline',
      seed: 5432,
    });
    g.tex(
      `y \\sim \\textcolor{${PAPER_INK.ochre}}{p_\\psi}\\bigl(y \\mid q,\\, \\textcolor{${PAPER_INK.prussian}}{\\hat{R}(q)}\\bigr)`,
      1065,
      694,
      44,
      'formula',
      {
        color: PAPER_INK.carbon,
        a: paperA * eq3T,
        write: eq3T,
        ink: 'fountain',
      },
    );
  }

  // Bottom archival synthesis note connecting frozen theta & frozen psi
  if (sepT > 0.01) {
    g.booktabsRule(195, 1725, 780, PAPER_INK.faintRule, {
      a: paperA * sepT * 0.8,
      t: sepT,
      double: true,
      seed: 5404,
    });
    g.tex(
      `\\textcolor{${PAPER_INK.prussian}}{\\theta}\\text{: stored knowledge} \\quad\\perp\\quad \\textcolor{${PAPER_INK.ochre}}{\\psi}\\text{: generative reasoning}`,
      960,
      814,
      24,
      'formula',
      {color: PAPER_INK.sepia, a: paperA * sepT, write: 1, ink: 'fountain'},
    );
  }
}

// ---------------------------------------------------------------------------
// Scene 55: Modularity & Per-User Data Governance (2522f)
// ---------------------------------------------------------------------------
function drawS55(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const modT = on(b, 'modular', 48);
  const accT = on(b, 'access', 48);
  const earnT = on(b, 'focus', 44);
  const clearT = on(b, 'cleared', 52);
  const restT = on(b, 'restricted', 48);
  const forbidT = on(b, 'forbid', 54);
  const isoT = on(b, 'isolation', 48);

  // Left: Two User Query Sources (User A Cleared top, User B Restricted bottom)
  panel(g, 92, 215, 290, 118, {
    fill: P.green,
    line: P.green,
    fillAlpha: 0.14,
    st: 2.6,
    a: intro * mix(0.35, 1.0, clearT),
    glow: clearT * 10,
    main: true,
  });
  safeText(g, 'User A (Cleared)', 237, 260, 25, 'anchor', {
    color: P.green,
    a: intro * mix(0.45, 1.0, clearT),
    weight: 700,
  });
  g.tex(`q_A`, 237, 304, 28, 'formula', {color: P.white, a: intro * mix(0.4, 1.0, clearT), write: 1});

  panel(g, 92, 545, 290, 118, {
    fill: P.coral,
    line: P.coral,
    fillAlpha: 0.14,
    st: 2.6,
    a: intro * mix(0.35, 1.0, restT),
    glow: forbidT * 10,
    main: true,
  });
  safeText(g, 'User B (Restricted)', 237, 590, 25, 'anchor', {
    color: P.coral,
    a: intro * mix(0.45, 1.0, restT),
    weight: 700,
  });
  g.tex(`q_B`, 237, 634, 28, 'formula', {color: P.white, a: intro * mix(0.4, 1.0, restT), write: 1});

  // Center-Left: Decoupled Access Control / Retrieval Gate (x in [580, 865], y in [155, 745])
  const gateA = intro * mix(0.4, 1.0, modT);
  panel(g, 580, 165, 285, 570, {
    fill: P.blue,
    line: P.cyan,
    fillAlpha: 0.11,
    st: 2.6,
    a: gateA,
    glow: accT * 8,
    main: true,
  });
  safeText(g, 'Retrieval Gate', 722, 134, 28, 'anchor', {color: P.cyan, a: gateA, weight: 700});
  safeText(g, 'Access Control', 722, 774, 26, 'anchor', {
    color: P.gold,
    a: gateA * accT,
    weight: 700,
  });

  // Top Gate Aperture (Green Pass-Through)
  drawRing(g, 722, 274, 34, P.green, {st: 3.0, a: gateA * mix(0.3, 1.0, clearT), glow: clearT * 12});
  g.path(
    [
      [708, 274],
      [718, 286],
      [738, 262],
    ],
    P.green,
    3.4,
    gateA * clearT,
    false,
    false,
    8,
  );

  // Bottom Gate Shield (Coral Permission Filter)
  drawHexagon(g, 722, 604, 42, {
    fill: P.coral,
    line: P.coral,
    fillAlpha: 0.22,
    st: 3.0,
    a: gateA * mix(0.3, 1.0, forbidT),
    glow: forbidT * 14,
  });
  drawCross(g, 722, 604, 16, P.white, {st: 3.2, a: gateA * forbidT, glow: 4});

  // Center-Right: Partitioned Enterprise Corpus (x in [1020, 1355])
  const corpA = intro * mix(0.3, 1.0, earnT);
  // Top confidential vault: Earnings Projection
  panel(g, 1025, 210, 325, 132, {
    fill: P.gold,
    line: P.orange,
    fillAlpha: 0.16,
    st: 2.6,
    a: corpA,
    glow: clearT * 10,
    main: true,
  });
  drawDocGlyph(g, 1048, 236, 56, 72, P.gold, corpA, {fillAlpha: 0.22, lines: 3});
  safeText(g, 'Earnings', 1218, 260, 24, 'anchor', {color: P.gold, a: corpA, weight: 700});
  safeText(g, 'Projection', 1218, 294, 24, 'anchor', {color: P.white, a: corpA});

  // Bottom public/general vault: Engineering Handbooks
  panel(g, 1025, 455, 325, 132, {
    fill: P.cyan,
    line: P.lightCyan,
    fillAlpha: 0.14,
    st: 2.2,
    a: corpA,
    main: true,
  });
  drawDocGlyph(g, 1048, 481, 56, 72, P.lightCyan, corpA, {fillAlpha: 0.2, lines: 3});
  safeText(g, 'Engineering', 1218, 505, 24, 'anchor', {color: P.lightCyan, a: corpA, weight: 700});
  safeText(g, 'Handbooks', 1218, 539, 24, 'anchor', {color: P.white, a: corpA});

  // Far Right: Frozen LLM (x in [1510, 1810], y in [255, 625])
  panel(g, 1515, 255, 295, 370, {
    fill: P.blue,
    fill2: P.purple,
    line: P.lightCyan,
    fillAlpha: 0.16,
    st: 2.8,
    a: intro * mix(0.45, 1.0, isoT),
    glow: isoT * 12,
    main: true,
  });
  safeText(g, 'Frozen LLM', 1662, 420, 30, 'anchor', {color: P.white, a: intro, weight: 700});
  safeText(g, 'Per-User Context', 1662, 466, 22, 'gloss', {
    color: P.lightCyan,
    a: intro * mix(0.55, 1.0, isoT),
  });

  // User A Cleared beam: passes straight through top aperture -> Earnings Projection -> Frozen LLM
  if (clearT > 0.01) {
    g.line([382, 274, 578, 274], P.green, 3.2, clearT, true, false, false, 8);
    g.line([865, 274, 1022, 274], P.green, 3.2, clearT, true, false, false, 10);
    g.bezier([1350, 274], [1435, 274], [1445, 355], [1512, 355], P.green, {
      st: 3.2,
      a: clearT,
      t: clearT,
      arrow: true,
      glow: 10,
    });
    // Traveling glow pulse on User A beam
    const pulseA = (b.frame % 180) / 180;
    const pxA = mix(390, 1015, ease(pulseA));
    drawGlowDot(g, pxA, 274, 6, P.green, {a: clearT * 0.85, glow: 8});
  }

  // User B Restricted beam: hits Coral Shield, blocked from Earnings; only Handbooks path allowed
  if (restT > 0.01) {
    g.line([382, 604, 676, 604], P.coral, 3.2, restT, true, false, false, 8);
  }
  if (forbidT > 0.01) {
    // Blocked dashed deflection downward
    g.bezier([722, 560], [835, 455], [910, 355], [1000, 308], P.coral, {
      st: 2.2,
      a: forbidT * 0.42,
      t: 0.42 * forbidT,
      dashed: true,
    });
    g.bezier([698, 636], [660, 705], [580, 725], [505, 705], P.coral, {
      st: 2.8,
      a: forbidT,
      t: forbidT,
      arrow: true,
      dashed: true,
      glow: 8,
    });
    // Safe fallback beam routing only Engineering Handbooks -> Frozen LLM
    g.bezier([865, 576], [935, 576], [955, 522], [1022, 522], P.cyan, {
      st: 2.8,
      a: forbidT,
      t: forbidT,
      arrow: true,
      glow: 6,
    });
    g.bezier([1350, 522], [1435, 522], [1445, 505], [1512, 505], P.cyan, {
      st: 2.8,
      a: forbidT,
      t: forbidT,
      arrow: true,
      glow: 6,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 56: The Unlearning Obstacle in Fine-Tuned Weights (2300f)
// ---------------------------------------------------------------------------
function drawS56(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const expT = on(b, 'expire', 46);
  const bakedT = on(b, 'baked', 64);
  const eraseT = on(b, 'erase', 56);
  const entT = on(b, 'entangled', 48);
  const unlT = on(b, 'unlearning', 54);

  // Left: Sensitive Red/Coral Document marked for removal (x in [105, 295], y in [315, 535])
  const docFade = 1 - bakedT * 0.45;
  drawDocGlyph(g, 140, 330, 128, 162, P.coral, intro * docFade, {
    fillAlpha: 0.24,
    glow: expT * 12,
    main: true,
    lines: 4,
  });
  safeText(g, 'Restricted File', 204, 532, 24, 'anchor', {
    color: P.coral,
    a: intro * docFade,
    weight: 700,
  });
  if (expT > 0.01) {
    drawRing(g, 204, 411, 88 + expT * 12, P.coral, {
      st: 2.2,
      a: expT * (1 - bakedT * 0.65) * 0.72,
      glow: 8,
    });
  }

  // Deep Neural Network Graph (5 layers across x in [500, 1680], y in [155, 735])
  const layerXs = [540, 815, 1090, 1365, 1640];
  const layerCounts = [6, 8, 9, 8, 6];
  const nodes: Point[][] = layerXs.map((lx, li) => {
    const cnt = layerCounts[li];
    const span = 540;
    const yStart = 445 - span * 0.5;
    return Array.from({length: cnt}, (_, k) => [lx, yStart + (k / (cnt - 1)) * span] as Point);
  });

  // Dissolve beams from Restricted File into input layer of network
  if (bakedT > 0.01) {
    for (let k = 0; k < nodes[0].length; k++) {
      const target = nodes[0][k];
      g.bezier([274, 411], [375, 411], [410, target[1]], target, P.coral, {
        st: 2.2,
        a: bakedT * 0.72,
        t: bakedT,
        glow: 6,
      });
    }
  }

  // Draw base synaptic web (cool blue/cyan) + entangled crimson/coral traces diffusing across all layers
  for (let l = 0; l < nodes.length - 1; l++) {
    const wave = clamp((bakedT * 1.65) - l * 0.16);
    for (let i = 0; i < nodes[l].length; i++) {
      for (let j = 0; j < nodes[l + 1].length; j++) {
        const hash = (l * 31 + i * 17 + j * 13) % 11;
        if (hash > 4) continue; // crisp readable sparse graph
        const [x1, y1] = nodes[l][i];
        const [x2, y2] = nodes[l + 1][j];
        const isEntangled = hash <= 2;

        // Base clean weight edge
        g.line([x1, y1, x2, y2], P.blue, 1.3, intro * 0.28, false, true);

        // Entangled coral trace
        if (isEntangled && wave > 0.01) {
          // Surgical eraser briefly dims a local strip around reticle X, then residual glows back
          const scrubX = mix(520, 1660, clamp((b.frame - 1428) / 560));
          const midX = (x1 + x2) * 0.5;
          const distScrub = Math.abs(midX - scrubX);
          const localDim = eraseT > 0.01 && distScrub < 95 ? mix(1.0, 0.35, eraseT * (1 - distScrub / 95)) : 1.0;
          g.line(
            [x1, y1, x2, y2],
            hash === 0 ? P.coral : P.orange,
            2.1,
            wave * 0.78 * localDim,
            false,
            true,
            false,
            hash === 0 ? 6 : 0,
          );
        }
      }
    }
  }

  // Draw neural layer nodes
  for (let l = 0; l < nodes.length; l++) {
    const wave = clamp((bakedT * 1.55) - l * 0.14);
    for (let i = 0; i < nodes[l].length; i++) {
      const [nx, ny] = nodes[l][i];
      const infected = (l * 7 + i * 5) % 3 !== 0;
      const [baseA, infA] = crossfade(infected ? wave : 0);
      if (baseA > 0.01) {
        drawGlowDot(g, nx, ny, 9, P.cyan, {a: intro * 0.85 * baseA, glow: 6, main: true});
      }
      if (infA > 0.01) {
        drawGlowDot(g, nx, ny, 10, P.coral, {a: intro * 0.96 * infA, glow: 10, main: true});
      }
    }
  }

  // Surgical scrub reticle sweeping across layers (f = 1428..2020), showing futility
  if (b.frame > 1428 && b.frame < 2080) {
    const sweepU = clamp((b.frame - 1428) / 560);
    const reticleFade = onAt(b, 1428, 28) * offAt(b, 1990, 50);
    const rx = mix(560, 1620, ease(sweepU));
    const ry = 445 + Math.sin(sweepU * Math.PI * 2) * 120;
    drawRing(g, rx, ry, 52, P.lightCyan, {st: 2.6, a: reticleFade * 0.9, glow: 10});
    g.line([rx - 68, ry, rx - 32, ry], P.lightCyan, 2.0, reticleFade * 0.85);
    g.line([rx + 32, ry, rx + 68, ry], P.lightCyan, 2.0, reticleFade * 0.85);
    g.line([rx, ry - 68, rx, ry - 32], P.lightCyan, 2.0, reticleFade * 0.85);
    g.line([rx, ry + 32, rx, ry + 68], P.lightCyan, 2.0, reticleFade * 0.85);
  }

  // Crisp sparse labels
  safeText(g, 'Entangled Weights', 1090, 118, 32, 'anchor', {
    color: P.coral,
    a: intro * mix(0.35, 1.0, entT),
    weight: 700,
  });

  if (unlT > 0.01) {
    panel(g, 745, 768, 690, 64, {
      fill: P.coral,
      line: P.coral,
      fillAlpha: 0.16,
      st: 2.2,
      a: unlT,
      glow: 10,
      main: true,
    });
    safeText(g, 'Machine Unlearning · Open Problem', 1090, 801, 26, 'anchor', {
      color: P.white,
      a: unlT,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 57: Instant Deletion & Cost Advantage of RAG (2338f)
// ---------------------------------------------------------------------------
function drawS57(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const delT = on(b, 'delete', 44);
  const vecT = on(b, 'vector', 48);
  const zeroT = on(b, 'zero', 44);
  const costT = on(b, 'cost', 54);
  const ragT = on(b, 'ragDefault', 48);

  // 1) Left: External Corpus Column (x in [88, 378], y in [180, 740])
  panel(g, 88, 195, 290, 530, {
    fill: P.blue,
    line: P.cyan,
    fillAlpha: 0.1,
    st: 2.2,
    a: intro,
    main: true,
  });
  safeText(g, 'External Corpus', 233, 160, 28, 'anchor', {color: P.cyan, a: intro, weight: 700});

  for (let i = 0; i < 4; i++) {
    const cy = 242 + i * 116;
    const isTarget = i === 1;
    const keepA = isTarget ? intro * (1 - delT * 0.88) : intro * 0.92;
    drawDocGlyph(g, 134, cy, 78, 92, isTarget ? P.coral : P.lightCyan, keepA, {
      fillAlpha: 0.2,
      glow: isTarget ? (1 - delT) * 10 : 0,
      lines: 3,
    });
    safeText(g, isTarget ? 'Restricted' : `Doc ${i + 1}`, 232, cy + 48, 22, 'anchor', {
      color: isTarget ? P.coral : P.white,
      a: keepA,
      align: 'left',
    });
    // Crisp red strike removing restricted document on beat
    if (isTarget && delT > 0.01) {
      const sx1 = mix(118, 352, delT);
      const sy1 = mix(cy + 14, cy + 78, delT);
      g.line([118, cy + 14, sx1, sy1], P.coral, 4.2, delT * (1 - zeroT * 0.35), false, false, false, 10);
      g.line([118, cy + 78, sx1, mix(cy + 78, cy + 14, delT)], P.coral, 4.2, delT * (1 - zeroT * 0.35), false, false, false, 10);
    }
  }

  // 2) Center: 3D Vector Database Sphere (cinema3d.ts, x in [450, 1210], y in [150, 730])
  const cam = makeCam3D({
    yaw: -0.58 + ease(b.frame / 2300) * 0.28,
    pitch: 0.38,
    dist: 5.5,
    cx: 825,
    cy: 412,
    scale: 800,
  });

  drawGrid3D(g, cam, {
    xRange: [-1.5, 1.5],
    yRange: [-1.5, 1.5],
    z: -1.1,
    stepX: 0.75,
    stepY: 0.75,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.28,
    borderAlpha: intro * 0.7,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.4, 1.4],
    yRange: [-1.4, 1.4],
    zRange: [-1.0, 1.3],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.55,
    st: 1.6,
    main: true,
  });

  // Deterministic cluster of clean cyan document embeddings
  const vecPts: readonly Vec3[] = [
    [-0.9, -0.6, 0.45],
    [-0.7, 0.5, 0.8],
    [-0.35, -0.8, -0.2],
    [0.2, 0.85, 0.55],
    [0.75, 0.45, 0.72],
    [0.95, -0.35, 0.3],
    [-0.55, 0.25, -0.45],
    [0.45, -0.7, -0.5],
    [0.1, -0.25, 0.92],
    [-0.85, 0.75, 0.15],
    [0.65, 0.7, -0.25],
    [-0.2, 0.65, 0.35],
    [0.85, 0.1, -0.6],
    [-0.4, -0.45, 0.65],
  ];
  for (const vp of vecPts) {
    const pr = cam.project(vp);
    if (pr.visible) {
      drawGlowDot(g, pr.x, pr.y, 7.5, P.cyan, {a: intro * 0.9, glow: 8});
    }
  }

  // The single isolated restricted coral vector pops cleanly out of the vector DB
  const target3: Vec3 = [0.22, -0.12, 0.34];
  const tp = cam.project(target3);
  if (tp.visible) {
    const popY = tp.y - vecT * 115;
    const popA = intro * (1 - vecT);
    if (popA > 0.01) {
      drawGlowDot(g, tp.x, popY, 11, P.coral, {a: popA, glow: 14});
    }
    // Expanding emerald clearance ring at the vacated coordinate
    if (vecT > 0.01) {
      drawRing(g, tp.x, tp.y, 12 + vecT * 42, P.green, {
        st: 2.8,
        a: vecT * (1 - zeroT * 0.45),
        glow: 10,
      });
      drawCross(g, tp.x, tp.y, 10, P.green, {st: 2.2, a: zeroT * 0.85});
    }
  }

  // Sweeping golden verification query ray confirming 0 matches
  if (b.frame > 864 && b.frame < 1380) {
    const sw = ease((b.frame - 864) / 360);
    const rayA = onAt(b, 864, 24) * offAt(b, 1280, 48);
    const origin = cam.project([-1.3, -1.2, 0.9]);
    const tip = cam.project([mix(-0.8, 0.9, sw), mix(-0.8, 0.6, sw), 0.35]);
    if (origin.visible && tip.visible) {
      g.line([origin.x, origin.y, tip.x, tip.y], P.gold, 3.0, rayA, true, false, false, 12);
    }
  }

  safeText(g, 'Instant Deletion', 825, 134, 32, 'anchor', {
    color: P.green,
    a: intro * mix(0.4, 1.0, delT),
    weight: 700,
  });

  if (zeroT > 0.01) {
    panel(g, 665, 765, 320, 62, {
      fill: P.green,
      line: P.green,
      fillAlpha: 0.18,
      st: 2.4,
      a: zeroT,
      glow: 12,
      main: false,
    });
    safeText(g, 'Zero Residual · 0 ms', 825, 797, 25, 'anchor', {
      color: P.green,
      a: zeroT,
      weight: 700,
    });
  }

  // 3) Right: Clean Cost Footprint Comparison (x in [1335, 1825], y in [220, 745])
  if (costT > 0.01) {
    const baseY = 695;
    const maxH = 420;
    g.line([1355, baseY, 1815, baseY], P.axis, 2.2, costT, false, true);

    // Towering coral 1T Fine-Tune bar
    const hFT = maxH * 0.92 * costT;
    g.gradRect([1410, baseY - hFT, 138, hFT], P.orange, P.coral, {
      dir: 'y',
      line: P.coral,
      st: 2.2,
      a: costT,
      main: true,
    });
    safeText(g, '1T Fine-Tune', 1479, baseY + 36, 22, 'anchor', {color: P.coral, a: costT});

    // Slim emerald RAG Lookup bar
    const hRAG = maxH * 0.11 * costT;
    g.gradRect([1620, baseY - hRAG, 138, hRAG], P.green, P.lightCyan, {
      dir: 'y',
      line: P.green,
      st: 2.6,
      a: costT,
      glow: ragT * 14,
      main: true,
    });
    safeText(g, 'RAG Lookup', 1689, baseY + 36, 22, 'anchor', {
      color: P.green,
      a: costT,
      weight: 700,
    });
    safeText(g, 'Compute Cost', 1585, 225, 28, 'anchor', {
      color: P.white,
      a: costT,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 58: Frontier Twist: Agentic Regex Search for Code (3002f)
// ---------------------------------------------------------------------------
function drawS58(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const agentT = on(b, 'agents', 52);
  const regexT = on(b, 'regex', 52);
  const symT = on(b, 'symbol', 48);
  const treeT = on(b, 'trees', 48);
  const zeroT = on(b, 'zeroOverhead', 48);

  // Left: LLM Coding Agent Prism (x in [96, 515], y in [225, 655])
  const agA = intro * mix(0.4, 1.0, agentT);
  panel(g, 96, 235, 385, 405, {
    fill: P.gold,
    fill2: P.purple,
    line: P.gold,
    fillAlpha: 0.13,
    st: 2.8,
    a: agA,
    glow: agentT * 10,
    main: true,
  });
  safeText(g, 'Coding Agent', 288, 286, 30, 'anchor', {color: P.gold, a: agA, weight: 700});
  safeText(g, 'Regex Patterns', 288, 336, 23, 'gloss', {
    color: P.white,
    a: agA * mix(0.4, 1.0, regexT),
  });

  // Two crisp monospace regex pattern pills emitted by the agent
  const pat1A = agA * mix(0.2, 1.0, regexT);
  const pat2A = agA * mix(0.15, 1.0, symT);

  panel(g, 126, 392, 325, 68, {
    fill: P.gold,
    line: P.gold,
    fillAlpha: 0.16,
    st: 2.2,
    a: pat1A,
    glow: regexT * 10,
    main: false,
  });
  g.text('def compute_loss.*', 288, 427, 22, 'formula', {
    color: P.gold,
    a: pat1A,
    font: 'mono',
    weight: 700,
  });

  panel(g, 126, 502, 325, 68, {
    fill: P.cyan,
    line: P.lightCyan,
    fillAlpha: 0.16,
    st: 2.2,
    a: pat2A,
    glow: symT * 10,
    main: false,
  });
  g.text('class VectorIndex', 288, 537, 22, 'formula', {
    color: P.lightCyan,
    a: pat2A,
    font: 'mono',
    weight: 700,
  });

  // Right: Structured File Tree (x in [760, 1815], y in [150, 745])
  const ftA = intro * mix(0.45, 1.0, Math.max(agentT * 0.7, treeT));
  panel(g, 760, 165, 1050, 575, {
    fill: P.green,
    line: P.green,
    fillAlpha: 0.08,
    st: 2.4,
    a: ftA,
    glow: treeT * 8,
    main: true,
  });
  safeText(g, 'Structured File Tree', 1285, 134, 30, 'anchor', {
    color: P.green,
    a: ftA,
    weight: 700,
  });

  // Root folder node `src/`
  const rootX = 835;
  const rootY = 232;
  drawGlowDot(g, rootX, rootY, 9, P.green, {a: ftA, glow: 8});
  g.text('src/', rootX + 24, rootY + 2, 24, 'formula', {
    color: P.green,
    a: ftA,
    align: 'left',
    font: 'mono',
    weight: 700,
  });

  // 4 repository files branching downward cleanly
  const files: readonly {
    name: string;
    y: number;
    sym: string;
    match1?: boolean;
    match2?: boolean;
  }[] = [
    {name: 'encoder.ts', y: 330, sym: 'export class DualEncoder'},
    {name: 'index.ts', y: 446, sym: 'class VectorIndex', match2: true},
    {name: 'loss.ts', y: 562, sym: 'def compute_loss(q, k)', match1: true},
    {name: 'rag.ts', y: 678, sym: 'retrieve_top_k(query)'},
  ];

  // Vertical trunk spine
  g.line([rootX, rootY + 12, rootX, 678], P.green, 2.4, ftA * 0.82, false, true);

  for (const f of files) {
    const isM1 = Boolean(f.match1);
    const isM2 = Boolean(f.match2);
    const hitT = isM1 ? regexT : isM2 ? symT : 0;
    const accent = isM1 ? P.gold : isM2 ? P.lightCyan : P.green;

    // Tree branch elbow
    g.line([rootX, f.y, rootX + 95, f.y], P.green, 2.2, ftA * 0.85, false, false);
    drawGlowDot(g, rootX + 98, f.y, 7 + hitT * 3, accent, {a: ftA, glow: hitT * 12});

    // File name box
    g.text(f.name, rootX + 122, f.y + 1, 23, 'formula', {
      color: P.white,
      a: ftA,
      align: 'left',
      font: 'mono',
    });

    // Exact code symbol tile on right half of tree
    panel(g, 1185, f.y - 30, 560, 60, {
      fill: accent,
      line: accent,
      fillAlpha: 0.1 + hitT * 0.18,
      st: 1.8 + hitT * 1.4,
      a: ftA * mix(0.6, 1.0, hitT),
      glow: hitT * 14,
      main: false,
    });
    g.text(f.sym, 1218, f.y + 1, 22, 'formula', {
      color: hitT > 0.2 ? accent : P.gloss,
      a: ftA,
      align: 'left',
      font: 'mono',
      weight: hitT > 0.3 ? 700 : 400,
    });

    // Short crisp match connector from right of filename -> matched symbol tile
    if (hitT > 0.01) {
      g.line([1115, f.y, 1180, f.y], accent, 2.8, hitT, true, false, false, 10);
    }

    // Diamond lock reticle on matched symbols
    if (hitT > 0.01) {
      const rx = 1712;
      const ry = f.y;
      const d = 12 * hitT;
      g.poly(
        [
          [rx, ry - d],
          [rx + d, ry],
          [rx, ry + d],
          [rx - d, ry],
        ],
        {fill: accent, line: P.white, st: 1.6, a: hitT, fillAlpha: 0.8, glow: 10},
      );
    }
  }

  // Golden & Cyan high-precision laser beams locking cleanly onto the file node dots (never crossing text!)
  if (regexT > 0.01) {
    const p0: Point = [455, 426];
    const c1: Point = [620, 426];
    const c2: Point = [690, 562];
    const p1: Point = [rootX + 86, 562];
    g.bezier(p0, c1, c2, p1, P.gold, {
      st: 3.4,
      a: regexT,
      t: regexT,
      arrow: true,
      glow: 14,
    });
    const pt = evalBezier(p0, c1, c2, p1, regexT);
    drawGlowDot(g, pt[0], pt[1], 7, P.gold, {a: regexT, glow: 12});
  }
  if (symT > 0.01) {
    const p0: Point = [455, 536];
    const c1: Point = [620, 536];
    const c2: Point = [690, 446];
    const p1: Point = [rootX + 86, 446];
    g.bezier(p0, c1, c2, p1, P.lightCyan, {
      st: 3.4,
      a: symT,
      t: symT,
      arrow: true,
      glow: 14,
    });
    const pt = evalBezier(p0, c1, c2, p1, symT);
    drawGlowDot(g, pt[0], pt[1], 7, P.lightCyan, {a: symT, glow: 12});
  }

  // Zero Index Overhead badge
  if (zeroT > 0.01) {
    panel(g, 118, 708, 340, 62, {
      fill: P.green,
      line: P.green,
      fillAlpha: 0.18,
      st: 2.2,
      a: zeroT,
      glow: 10,
      main: false,
    });
    safeText(g, 'Zero Index Overhead', 288, 740, 24, 'anchor', {
      color: P.green,
      a: zeroT,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 59: Semantic Retrieval vs Regex & Hybrid Futures (2745f)
// ---------------------------------------------------------------------------
function drawS59(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const regT = on(b, 'regexShine', 48);
  const strT = on(b, 'struggle', 48);
  const paraT = on(b, 'paraphrase', 52);
  const multiT = on(b, 'multimodal', 52);
  const fuseT = on(b, 'fuse', 56);
  const hybT = on(b, 'hybrid', 48);

  // =========================================================================
  // Top Lane (Emerald): Regex Search (y in [145, 385], x in [92, 1180])
  // =========================================================================
  const topA = intro * mix(0.45, 1.0, regT);
  panel(g, 92, 160, 1085, 220, {
    fill: P.green,
    line: P.green,
    fillAlpha: 0.09,
    st: 2.4,
    a: topA,
    glow: regT * 6,
    main: true,
  });
  safeText(g, 'Regex Search', 220, 130, 28, 'anchor', {color: P.green, a: topA, weight: 700});

  // Structured code token streaming smoothly through emerald syntax gate
  g.text('def compute_loss', 248, 232, 22, 'formula', {
    color: P.green,
    a: topA,
    font: 'mono',
    weight: 700,
  });
  g.line([390, 232, 815, 232], P.green, 3.0, topA * regT, true, false, false, 8);
  panel(g, 830, 200, 305, 64, {
    fill: P.green,
    line: P.green,
    fillAlpha: 0.2,
    st: 2.2,
    a: topA * regT,
    main: false,
  });
  safeText(g, 'Exact Syntax Match', 982, 233, 22, 'anchor', {color: P.white, a: topA * regT});

  // Natural language query "memorizing" bouncing off the Regex gate at cues.struggle
  if (strT > 0.01) {
    safeText(g, '"memorizing"', 248, 326, 23, 'sample', {color: P.gold, a: strT, weight: 700});
    const wallX = 560;
    g.line([355, 326, wallX - 18, 326], P.gold, 2.6, strT, true, false, false, 6);
    g.line([wallX, 290, wallX, 362], P.coral, 3.0, strT, false, false, false, 8);
    drawCross(g, wallX + 38, 326, 12, P.coral, {st: 3.0, a: strT, glow: 8});
    safeText(g, 'No Literal Match', 725, 326, 22, 'gloss', {color: P.coral, a: strT});
  }

  // =========================================================================
  // Bottom Lane (Cyan): Semantic Search (y in [485, 755], x in [92, 1180])
  // =========================================================================
  const botA = intro * mix(0.35, 1.0, paraT);
  panel(g, 92, 500, 1085, 240, {
    fill: P.cyan,
    line: P.cyan,
    fillAlpha: 0.09,
    st: 2.4,
    a: botA,
    glow: paraT * 8,
    main: true,
  });
  safeText(g, 'Semantic Search', 235, 470, 28, 'anchor', {color: P.cyan, a: botA, weight: 700});

  // Paraphrase alignment: "memorizing" <-> Overfitting inside shared embedding circle
  if (paraT > 0.01) {
    safeText(g, '"memorizing"', 248, 578, 23, 'sample', {color: P.gold, a: paraT, weight: 700});
    g.bezier([355, 578], [455, 578], [480, 578], [585, 578], P.cyan, {
      st: 3.0,
      a: paraT,
      t: paraT,
      arrow: true,
      glow: 10,
    });
    drawRing(g, 710, 580, 58, P.lightCyan, {st: 2.2, a: paraT * 0.78, glow: 8});
    drawGlowDot(g, 686, 572, 8, P.gold, {a: paraT, glow: 10});
    drawGlowDot(g, 734, 588, 8, P.cyan, {a: paraT, glow: 10});
    g.line([686, 572, 734, 588], P.white, 2.0, paraT * 0.85, false, false, true);
    safeText(g, 'Overfitting', 968, 558, 25, 'anchor', {color: P.lightCyan, a: paraT, weight: 700});
    g.tex(`\\cos(\\phi(q),\\phi(d)) \\approx 0.94`, 968, 608, 23, 'formula', {
      color: P.white,
      a: paraT,
      write: paraT,
    });
  }

  // Multimodal badges: Images · Audio · Prose uniting in semantic lane
  if (multiT > 0.01) {
    const mods: readonly [string, number, string][] = [
      ['Images', 270, P.purple],
      ['Audio', 495, P.pink],
      ['Unstructured Prose', 770, P.lightCyan],
    ];
    for (const [mLabel, mx, mCol] of mods) {
      drawGlowDot(g, mx - 88, 692, 7, mCol, {a: multiT, glow: 8});
      safeText(g, mLabel, mx - 68, 694, 22, 'anchor', {
        color: mCol,
        a: multiT,
        align: 'left',
      });
    }
  }

  // =========================================================================
  // Right Convergence: Golden Hybrid Retrieval Fusion Prism -> Frozen LLM
  // =========================================================================
  const fA = intro * mix(0.25, 1.0, fuseT);
  // Dual converging streams
  if (fuseT > 0.01) {
    g.bezier([1177, 270], [1260, 270], [1270, 415], [1345, 428], P.green, {
      st: 4.0,
      a: fuseT,
      t: fuseT,
      arrow: true,
      glow: 10,
    });
    g.bezier([1177, 620], [1260, 620], [1270, 485], [1345, 472], P.cyan, {
      st: 4.0,
      a: fuseT,
      t: fuseT,
      arrow: true,
      glow: 10,
    });
  }

  // Golden Hybrid Retrieval Prism (x in [1350, 1600], y in [340, 560])
  panel(g, 1350, 340, 245, 220, {
    fill: P.gold,
    fill2: P.orange,
    line: P.gold,
    fillAlpha: 0.18,
    st: 3.0,
    a: fA,
    glow: hybT * 16,
    main: true,
  });
  safeText(g, 'Hybrid', 1472, 424, 30, 'anchor', {color: P.gold, a: fA, weight: 700});
  safeText(g, 'Retrieval', 1472, 466, 30, 'anchor', {color: P.white, a: fA, weight: 700});

  // Output beam into Frozen LLM
  g.line([1595, 450, 1665, 450], P.gold, 3.6, fA * hybT, true, false, false, 12);
  panel(g, 1672, 368, 168, 164, {
    fill: P.blue,
    fill2: P.purple,
    line: P.lightCyan,
    fillAlpha: 0.18,
    st: 2.6,
    a: fA * mix(0.4, 1.0, hybT),
    glow: hybT * 10,
    main: true,
  });
  safeText(g, 'Frozen', 1756, 434, 24, 'anchor', {color: P.white, a: fA * hybT, weight: 700});
  safeText(g, 'LLM', 1756, 468, 24, 'anchor', {color: P.lightCyan, a: fA * hybT, weight: 700});
}

// ---------------------------------------------------------------------------
// Scene 60: Synthesis & Bridge to Large Language Models (2863f + 90f hold)
// ---------------------------------------------------------------------------
function drawS60(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const t1 = on(b, 'pixels', 44);
  const t2 = on(b, 'sup', 44);
  const t3 = on(b, 'simclr', 46);
  const t4 = on(b, 'focus', 46);
  const t5 = on(b, 'vdb', 46);
  const t6 = on(b, 'rag', 48);
  const llmT = on(b, 'llm', 50);
  const tokT = on(b, 'tok', 48);

  // Smooth monotonic panorama settle (100% locked by f = 2780 so final holdFrames have 0 shimmer!)
  const panU = ease(clamp(b.frame / 2760));
  const cam = makeCam3D({
    yaw: mix(-0.34, -0.22, panU),
    pitch: mix(0.46, 0.38, panU),
    dist: 7.7,
    cx: 812,
    cy: 472,
    scale: 1030,
  });

  // Grand 3D floor grid spanning the six lecture pillars (clean separation from right Tokenization panel)
  drawGrid3D(g, cam, {
    xRange: [-3.55, 3.15],
    yRange: [-1.4, 1.4],
    z: -0.65,
    stepX: 0.8375,
    stepY: 0.7,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.24,
    borderAlpha: intro * 0.65,
    main: true,
  });

  // Six Lecture Pillars along a sweeping golden 3D arc
  const pillars: readonly {
    pos: Vec3;
    h: number;
    color: string;
    label: string;
    sub: string;
    t: number;
  }[] = [
    {pos: [-3.1, 0.55, -0.65], h: 0.75, color: P.coral, label: 'Pixels', sub: 'L2 fails', t: t1},
    {pos: [-1.95, -0.25, -0.65], h: 1.05, color: P.blue, label: 'Supervised', sub: 'Penultimate', t: t2},
    {pos: [-0.8, 0.45, -0.65], h: 1.32, color: P.cyan, label: 'SimCLR', sub: 'B x B Matrix', t: t3},
    {pos: [0.35, -0.35, -0.65], h: 1.48, color: P.purple, label: 'Hard Neg', sub: 'Multimodal', t: t4},
    {pos: [1.5, 0.35, -0.65], h: 1.62, color: P.green, label: 'Vector DB', sub: 'ANN · NDCG', t: t5},
    {pos: [2.65, -0.15, -0.65], h: 1.82, color: P.gold, label: 'RAG', sub: 'Frozen LLM', t: t6},
  ];

  // Continuous glowing golden trajectory connecting active pillars in 3D space
  const arcPts: Vec3[] = [];
  const steps = 72;
  const maxIdx =
    t6 > 0.05 ? 5 : t5 > 0.05 ? 4 : t4 > 0.05 ? 3 : t3 > 0.05 ? 2 : t2 > 0.05 ? 1 : 0;
  const trajProg = clamp((t1 + t2 + t3 + t4 + t5 + t6) / 6);
  const segCount = Math.max(2, Math.floor(steps * Math.max(0.08, trajProg)));
  for (let s = 0; s <= segCount; s++) {
    const f = (s / steps) * 5;
    const i0 = Math.min(4, Math.floor(f));
    const u = f - i0;
    const A = pillars[i0];
    const B = pillars[i0 + 1];
    const ax = mix(A.pos[0], B.pos[0], u);
    const ay = mix(A.pos[1], B.pos[1], u);
    const az = mix(A.pos[2] + A.h, B.pos[2] + B.h, u) + Math.sin(u * Math.PI) * 0.28;
    arcPts.push([ax, ay, az]);
  }
  if (maxIdx >= 0 && arcPts.length >= 2) {
    drawCurve3D(g, cam, arcPts, P.gold, {st: 3.4, a: intro * 0.92, glow: 14, main: true});
  }

  // Render each 3D pillar + floating cap beacon + clean label
  for (let i = 0; i < pillars.length; i++) {
    const pl = pillars[i];
    const pa = intro * mix(0.18, 1.0, pl.t);
    const curH = mix(0.18, pl.h, pl.t);
    const [px, py, pz] = pl.pos;
    drawBox3D(g, cam, [px - 0.26, py - 0.26, pz], [px + 0.26, py + 0.26, pz + curH], {
      fill: pl.color,
      line: pl.color,
      fillAlpha: 0.24,
      st: 1.8,
      a: pa,
      glow: pl.t * 8,
      main: true,
    });

    const topP = cam.project([px, py, pz + curH + 0.14]);
    const botP = cam.project([px, py, pz - 0.22]);
    if (topP.visible) {
      drawGlowDot(g, topP.x, topP.y + 8, 7, pl.color, {a: pa, glow: 10});
      // Float every label cleanly above the golden arc with generous separation
      const labelY = Math.max(86, topP.y - (i === 3 ? 58 : i % 2 === 0 ? 48 : 44));
      safeText(g, pl.label, topP.x, labelY, 23, 'anchor', {
        color: P.white,
        a: pa,
        weight: 700,
      });
    }
    if (botP.visible && pl.t > 0.1) {
      safeText(g, pl.sub, botP.x, Math.min(820, botP.y + 22), 20, 'gloss', {
        color: pl.color,
        a: pa * 0.88,
      });
    }
  }

  // Top-left understated lecture-arc anchor
  safeText(g, 'Representation Learning', 300, 102, 30, 'anchor', {
    color: P.lightCyan,
    a: intro * 0.92,
    weight: 700,
  });

  // Far-right Chapter 17 Bridge: Frozen RAG Prism opening into glowing Tokenization tiles
  if (llmT > 0.01) {
    const ragTop = cam.project([2.65, -0.15, -0.65 + 1.82]);
    if (ragTop.visible) {
      g.bezier([ragTop.x + 18, ragTop.y], [1410, 225], [1485, 220], [1545, 250], P.gold, {
        st: 3.2,
        a: llmT,
        t: llmT,
        arrow: true,
        glow: 12,
      });
    }

    // Chapter 17 Tokenization Panel (x in [1455, 1855], y in [255, 650])
    panel(g, 1455, 258, 395, 365, {
      fill: P.purple,
      fill2: P.cyan,
      line: P.gold,
      fillAlpha: 0.14,
      st: 2.6,
      a: llmT,
      glow: tokT * 12,
      main: true,
    });
    safeText(g, 'Tokenization', 1652, 298, 28, 'anchor', {
      color: P.gold,
      a: llmT,
      weight: 700,
    });
    safeText(g, 'Ch. 17 · LLMs', 1652, 336, 21, 'gloss', {
      color: P.lightCyan,
      a: llmT * 0.9,
    });

    // Discrete glowing token tiles ("Hello", "un", "world", "...")
    const tokens: readonly [string, string][] = [
      ['"Hello"', P.cyan],
      ['"un"', P.green],
      ['"world"', P.purple],
      ['"..."', P.gold],
    ];
    for (let k = 0; k < tokens.length; k++) {
      const [tokStr, tCol] = tokens[k];
      const tileT = clamp(tokT * 1.4 - k * 0.14);
      const tx = 1482 + (k % 2) * 176;
      const ty = 376 + Math.floor(k / 2) * 76;
      panel(g, tx, ty, 160, 56, {
        fill: tCol,
        line: tCol,
        fillAlpha: 0.18,
        st: 2.2,
        a: llmT * mix(0.25, 1.0, tileT),
        glow: tileT * 10,
        main: false,
      });
      g.text(tokStr, tx + 80, ty + 29, 22, 'formula', {
        color: P.white,
        a: llmT * mix(0.25, 1.0, tileT),
        font: 'mono',
        weight: 700,
      });
    }

    // Next-token prediction formula (write finishes at f=2760, well before stableFrame 2815 & holdFrames!)
    if (tokT > 0.01) {
      g.tex(`p(x_{t+1} \\mid x_{1:t})`, 1652, 576, 30, 'formula', {
        color: P.gold,
        a: tokT,
        write: tokT,
      });
    }
  }
}

const scenes: Record<string, Draw> = {
  s51: drawS51,
  s52: drawS52,
  s53: drawS53,
  s54: drawS54,
  s55: drawS55,
  s56: drawS56,
  s57: drawS57,
  s58: drawS58,
  s59: drawS59,
  s60: drawS60,
};

export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
