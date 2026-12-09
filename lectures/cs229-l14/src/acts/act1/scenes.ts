// CS229 Spring 2026 Lecture 14 · Act 1 (s01..s10): Embeddings in Euclidean Space & Supervised Pretraining.
// True 3B1B v4 Gold Standard: 100% pure English canvas, zero CJK, zero camera jitter, zero clutter.
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  createAxes2D,
  drawAxes2D,
  drawBracket,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  drawAirplaneGlyph,
  drawBulldogGlyph,
  drawCatGlyph,
  drawCatPixelGrid,
  drawFireTruckGlyph,
  drawModalityGlyph,
  drawPadlockGlyph,
  drawSphereShell3D,
  drawVector3D,
  seededRand,
  type ModalityKind,
} from './helpers';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Deterministic ambient point clouds (computed once at module load)
// ---------------------------------------------------------------------------
const AMBIENT_CLOUD_3D: readonly Vec3[] = (() => {
  const rnd = seededRand(2291401);
  const pts: Vec3[] = [];
  for (let i = 0; i < 36; i++) {
    pts.push([(rnd() - 0.5) * 2.1, (rnd() - 0.5) * 2.1, (rnd() - 0.5) * 1.8]);
  }
  return pts;
})();

const HYPERPLANE_PTS: readonly {
  scrambled: Vec3;
  clustered: Vec3;
  cls: 0 | 1 | 2;
}[] = (() => {
  const rnd = seededRand(2291407);
  const centers: readonly Vec3[] = [
    [-1.45, 0.72, 0.56], // Persian Cat (cyan)
    [1.42, 0.64, -0.35], // Bulldog (gold)
    [0.08, -0.92, -0.28], // Fire Truck (coral)
  ];
  const out: {scrambled: Vec3; clustered: Vec3; cls: 0 | 1 | 2}[] = [];
  for (let c = 0; c < 3; c++) {
    const [cx, cy, cz] = centers[c];
    for (let k = 0; k < 9; k++) {
      out.push({
        scrambled: [(rnd() - 0.5) * 3.4, (rnd() - 0.5) * 2.1, (rnd() - 0.5) * 1.4],
        clustered: [
          cx + (rnd() - 0.5) * 0.58,
          cy + (rnd() - 0.5) * 0.42,
          cz + (rnd() - 0.5) * 0.34,
        ],
        cls: c as 0 | 1 | 2,
      });
    }
  }
  return out;
})();

const COLLAPSE_CLOUD_3D: readonly {
  pos: Vec3;
  color: string;
  isColor: boolean;
  kind: 'cat' | 'plane' | 'truck' | 'dot';
}[] = (() => {
  const rnd = seededRand(2291408);
  const items: {pos: Vec3; color: string; isColor: boolean; kind: 'cat' | 'plane' | 'truck' | 'dot'}[] = [
    {pos: [0.55, 0.55, 0.52], color: P.cyan, isColor: true, kind: 'cat'},
    {pos: [0.85, -0.45, 0.28], color: P.gold, isColor: true, kind: 'plane'},
    {pos: [0.22, -0.20, -0.48], color: P.coral, isColor: true, kind: 'truck'},
    {pos: [-0.72, 0.48, 0.35], color: P.gloss, isColor: false, kind: 'cat'},
    {pos: [-0.45, -0.52, -0.25], color: P.gloss, isColor: false, kind: 'plane'},
    {pos: [-0.82, -0.10, -0.42], color: P.gloss, isColor: false, kind: 'truck'},
  ];
  const colors = [P.cyan, P.gold, P.green, P.coral, P.purple];
  for (let i = 0; i < 16; i++) {
    const isColor = i % 2 === 0;
    items.push({
      pos: [
        (isColor ? 0.42 : -0.48) + (rnd() - 0.5) * 0.9,
        (rnd() - 0.5) * 1.4,
        (rnd() - 0.5) * 1.1,
      ],
      color: isColor ? colors[i % colors.length] : P.gloss,
      isColor,
      kind: 'dot',
    });
  }
  return items;
})();

const UNLABELED_POOL: readonly {
  x: number;
  y: number;
  color: string;
  pairIdx: number;
  role: 'a' | 'b' | 'bg';
}[] = (() => {
  const rnd = seededRand(2291410);
  const pts: {x: number; y: number; color: string; pairIdx: number; role: 'a' | 'b' | 'bg'}[] = [];
  // 6 semantic pairs arranged around the central encoder ring (r > 190 from 960,460)
  const pairs: readonly [number, number, number, number, string][] = [
    [350, 270, 515, 225, P.cyan],
    [1410, 235, 1585, 285, P.gold],
    [290, 575, 455, 650, P.green],
    [1455, 625, 1615, 555, P.purple],
    [640, 710, 800, 755, P.lightCyan],
    [1135, 745, 1295, 700, P.orange],
  ];
  pairs.forEach(([x1, y1, x2, y2, col], idx) => {
    pts.push({x: x1, y: y1, color: col, pairIdx: idx, role: 'a'});
    pts.push({x: x2, y: y2, color: col, pairIdx: idx, role: 'b'});
  });
  // 28 ambient unlabeled nodes across the dark-velvet canvas
  for (let i = 0; i < 28; i++) {
    const ang = (i / 28) * Math.PI * 2 + rnd() * 0.25;
    const rx = 285 + rnd() * 510;
    const ry = 175 + rnd() * 195;
    const x = Math.max(120, Math.min(1800, 960 + Math.cos(ang) * rx));
    const y = Math.max(155, Math.min(785, 460 + Math.sin(ang) * ry));
    pts.push({x, y, color: P.gloss, pairIdx: -1, role: 'bg'});
  }
  return pts;
})();

// ---------------------------------------------------------------------------
// s01 · Embeddings in Euclidean Space
// ---------------------------------------------------------------------------
function s01(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tGoal = on(b, 'goal', 42);
  const tRaw = on(b, 'raw', 36);
  const tImg = on(b, 'image', 36);
  const tTxt = on(b, 'text', 36);
  const tAud = on(b, 'audio', 36);
  const tVid = on(b, 'video', 36);
  const tMap = on(b, 'mapping', 48);
  const tEuc = on(b, 'euclidean', 54);
  const tEmb = on(b, 'embedding', 42);

  // Subtle top section labels
  safeText(g, 'Raw Input', 210, 108, 28, 'anchor', {color: P.gloss, a: intro * mix(0.55, 0.95, tRaw)});
  g.tex('x', 306, 108, 30, 'formula', {color: P.white, a: intro * mix(0.55, 1, tRaw), align: 'left', write: 1});
  safeText(g, 'Embedding Space', 1420, 108, 28, 'anchor', {color: P.cyan, a: intro * mix(0.65, 1, tEuc)});

  // Left: 4 minimalist modality glyphs (Image, Text, Audio, Video)
  const mods: readonly {
    kind: ModalityKind;
    label: string;
    y: number;
    color: string;
    t: number;
    target3d: Vec3;
  }[] = [
    {kind: 'image', label: 'Image', y: 235, color: P.cyan, t: tImg, target3d: [0.85, 0.72, 0.65]},
    {kind: 'text', label: 'Text', y: 395, color: P.gold, t: tTxt, target3d: [-0.82, 0.65, 0.42]},
    {kind: 'audio', label: 'Audio', y: 555, color: P.green, t: tAud, target3d: [-0.62, -0.78, -0.35]},
    {kind: 'video', label: 'Video', y: 715, color: P.purple, t: tVid, target3d: [0.76, -0.68, -0.52]},
  ];

  // Center neural encoder funnel (x in [560, 845], y in [290, 660])
  const funnelA = intro * mix(0.38, 1.0, Math.max(tGoal * 0.5, tMap));
  const funnelPts: Point[] = [
    [560, 290],
    [845, 385],
    [845, 565],
    [560, 660],
  ];
  g.poly(funnelPts, {
    fill: P.blue,
    fill2: P.cyan,
    line: P.cyan,
    st: 2.6,
    a: funnelA,
    fillAlpha: mix(0.12, 0.24, tMap),
    glow: 10 * tMap,
    main: true,
  });
  // Internal encoder layer ribs
  for (let i = 1; i <= 3; i++) {
    const u = i / 4;
    const rx = mix(560, 845, u);
    const yt = mix(290, 385, u) + 12;
    const yb = mix(660, 565, u) - 12;
    g.line([rx, yt, rx, yb], P.lightCyan, 1.5, funnelA * 0.45, false, false, true);
  }
  // Central formula inside / above encoder
  g.tex(`\\textcolor{${P.cyan}}{\\phi_\\theta}`, 700, 475, 48, 'formula', {
    color: P.cyan,
    a: funnelA,
    write: 1,
    glow: 10 * tMap,
  });
  g.tex(`\\textcolor{${P.cyan}}{\\phi_\\theta}(x) \\in \\mathbb{R}^m`, 700, 178, 40, 'formula', {
    color: P.white,
    a: tMap,
    write: tMap,
    glow: 6 * tEmb,
  });

  // Right: cinema3d.ts 3D Euclidean coordinate lattice (smooth monotonic yaw orbit)
  const yaw = -0.64 + 0.24 * ease(b.frame / 2683);
  const cam = makeCam3D({yaw, pitch: 0.36, dist: 5.3, cx: 1420, cy: 485, scale: 820});
  const latticeA = intro * mix(0.55, 1.0, tEuc);

  drawGrid3D(g, cam, {
    xRange: [-1.15, 1.15],
    yRange: [-1.15, 1.15],
    z: -0.85,
    stepX: 0.46,
    stepY: 0.46,
    color: P.blue,
    borderColor: P.cyan,
    a: latticeA * 0.26,
    borderAlpha: latticeA * 0.62,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.15, 1.15],
    yRange: [-1.15, 1.15],
    zRange: [-0.85, 0.95],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.gloss,
    a: latticeA * 0.78,
    st: 2.0,
    main: true,
  });

  // Origin dot + R^m badge near top of Z axis
  const zTop = cam.project([0, 0, 1.08]);
  if (zTop.visible) {
    g.tex('\\mathbb{R}^m', zTop.x + 26, Math.max(152, zTop.y), 30, 'formula', {
      color: P.lightCyan,
      a: intro * onAt(b, 60, 42) * 0.92,
      write: onAt(b, 60, 42),
    });
  }
  const orig = cam.project([0, 0, 0]);
  if (orig.visible) {
    g.dot(orig.x, orig.y, 4.5, P.white, latticeA * 0.85);
  }

  // Subtle ambient Euclidean cloud
  for (let i = 0; i < AMBIENT_CLOUD_3D.length; i++) {
    const p = cam.project(AMBIENT_CLOUD_3D[i]);
    if (p.visible && p.y <= 845) {
      g.dot(p.x, p.y, 2.5, P.blue, latticeA * 0.32);
    }
  }

  // Stream modalities through funnel into 3D vectors
  for (let i = 0; i < mods.length; i++) {
    const m = mods[i];
    const baseA = intro * mix(0.28, 1.0, m.t);
    drawModalityGlyph(g, m.kind, 210, m.y, 82, m.color, baseA, true);
    safeText(g, m.label, 145, m.y, 22, 'anchor', {
      color: m.color,
      a: baseA * 0.95,
      align: 'right',
    });

    // Input Bezier into encoder funnel
    const entryY = mix(340, 610, i / 3);
    const flowIn = clamp(Math.max(m.t, tMap));
    g.bezier([258, m.y], [390, m.y], [440, entryY], [556, entryY], m.color, {
      st: 2.6,
      a: baseA * mix(0.35, 0.9, flowIn),
      t: mix(0.3, 1, flowIn),
      arrow: flowIn > 0.7,
      glow: 6 * m.t,
    });

    // Output Bezier from funnel exit into 3D vector tip
    const exitY = mix(412, 538, i / 3);
    const vecT = onAt(b, 2010 + i * 28, 48);
    const tip = drawVector3D(g, cam, [0, 0, 0], m.target3d, m.color, {
      st: 3.0,
      a: tEuc * vecT,
      t: vecT,
      arrow: true,
      glow: 8 + 6 * tEmb,
      main: true,
    });
    if (tip.visible && vecT > 0.02) {
      g.bezier([850, exitY], [970, exitY], [1040, tip.y], [tip.x, tip.y], m.color, {
        st: 2.2,
        a: tEuc * vecT * 0.62,
        t: vecT,
        dashed: true,
        glow: 4,
      });
      drawGlowDot(g, tip.x, tip.y, mix(5.5, 8.2, tEmb), m.color, {
        a: tEuc * vecT,
        glow: 12 + 6 * tEmb,
        main: false,
      });
    }
  }
}

// ---------------------------------------------------------------------------
// s02 · Semantic Proximity Desideratum
// ---------------------------------------------------------------------------
function s02(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tProx = on(b, 'proximity', 42);
  const tCats = on(b, 'cats', 54);
  const tFocus = on(b, 'focus', 48);
  const tPlane = on(b, 'airplane', 54);
  const tFar = on(b, 'far', 54);
  const tSearch = on(b, 'search', 54);
  const tClosest = on(b, 'closest', 42);

  // Center-stage wide 16:9 3D Euclidean lattice (smooth monotonic rotation, clean telephoto perspective)
  const yaw = -0.45 + 0.22 * ease(b.frame / 2655);
  const cam = makeCam3D({yaw, pitch: 0.27, dist: 7.2, cx: 960, cy: 462, scale: 1320});

  drawGrid3D(g, cam, {
    xRange: [-2.6, 2.6],
    yRange: [-1.4, 1.4],
    z: -0.65,
    stepX: 0.65,
    stepY: 0.56,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.28,
    borderAlpha: intro * 0.68,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-2.6, 2.6],
    yRange: [-1.4, 1.4],
    zRange: [-0.65, 0.92],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.72,
    st: 2.0,
    main: true,
  });

  // Ambient Euclidean background points
  for (let i = 0; i < AMBIENT_CLOUD_3D.length; i++) {
    const p3 = AMBIENT_CLOUD_3D[i];
    const p = cam.project([p3[0] * 1.85, p3[1] * 1.25, p3[2] * 0.85]);
    if (p.visible && p.y >= 140 && p.y <= 845) {
      g.dot(p.x, p.y, 2.6, P.blue, intro * mix(0.28, 0.52, tClosest));
    }
  }

  // Top-center formula with clean phaseSwap (zero overlap!)
  const [eq1Out, eq2In] = phaseSwap(on(b, 'far', 60));
  const eq1Write = onAt(b, 48, 42);
  g.tex(`z = \\textcolor{${P.cyan}}{\\phi_\\theta}(x) \\in \\mathbb{R}^m`, 960, 102, 40, 'formula', {
    color: P.white,
    a: intro * eq1Out * eq1Write,
    write: eq1Write,
  });
  const eq2Write = on(b, 'far', 48, 36);
  g.tex(`\\|\\textcolor{${P.cyan}}{z_{\\text{cat}_1}} - \\textcolor{${P.cyan}}{z_{\\text{cat}_2}}\\|_2 \\;\\ll\\; \\|\\textcolor{${P.cyan}}{z_{\\text{cat}_1}} - \\textcolor{${P.coral}}{z_{\\text{plane}}}\\|_2`, 960, 102, 38, 'formula', {
    color: P.white,
    a: eq2In,
    write: eq2Write,
    glow: 6 * tClosest,
  });

  // Cat 1 & Cat 2 glide smoothly from wide positions into a tight glowing neighborhood
  const cat1Pos: Vec3 = [
    mix(-1.85, -1.12, tFocus),
    mix(0.85, 0.56, tFocus),
    mix(0.70, 0.42, tFocus),
  ];
  const cat2Pos: Vec3 = [
    mix(0.65, -0.78, tFocus),
    mix(-0.45, 0.42, tFocus),
    mix(0.55, 0.28, tFocus),
  ];
  const planePos: Vec3 = [
    mix(0.40, 1.78, tFar),
    mix(-0.15, -0.82, tFar),
    mix(0.35, -0.35, tFar),
  ];

  // Draw Cat 1 & Cat 2 vectors and glyphs
  const catA = intro * mix(0.25, 1.0, Math.max(tProx * 0.4, tCats));
  const pCat1 = drawVector3D(g, cam, [0, 0, 0], cat1Pos, P.cyan, {
    st: 2.6,
    a: catA * 0.85,
    t: Math.max(0.3, tCats),
    glow: 6,
    main: true,
  });
  const pCat2 = drawVector3D(g, cam, [0, 0, 0], cat2Pos, P.lightCyan, {
    st: 2.6,
    a: catA * 0.85,
    t: Math.max(0.3, tCats),
    glow: 6,
    main: true,
  });

  // Short golden proximity chord between Cat 1 & Cat 2
  if (pCat1.visible && pCat2.visible && tFocus > 0.02) {
    g.line([pCat1.x, pCat1.y, pCat2.x, pCat2.y], P.gold, 3.4, tFocus, false, true, false, 12);
  }

  // Glowing 3D spherical search neighborhood around Cat 1 (captures Cat 2, excludes Airplane)
  if (tSearch > 0.02) {
    const radius = mix(0.08, 0.52, tSearch);
    drawSphereShell3D(g, cam, cat1Pos, radius, P.gold, tSearch * 0.88, {
      st: 2.2,
      glow: 10 + 6 * tClosest,
    });
    // Outer soft halo ring
    drawSphereShell3D(g, cam, cat1Pos, radius * 1.15, P.cyan, tSearch * 0.28, {
      st: 1.4,
      dashed: true,
      glow: 4,
    });
  }

  // Airplane vector & dashed long-distance coral gauge
  if (tPlane > 0.02) {
    const pPlane = drawVector3D(g, cam, [0, 0, 0], planePos, P.coral, {
      st: 2.6,
      a: tPlane * 0.9,
      t: tPlane,
      glow: 8,
      main: true,
    });
    if (pCat1.visible && pPlane.visible && tFar > 0.02) {
      g.line([pCat1.x, pCat1.y, pPlane.x, pPlane.y], P.coral, 2.4, tFar * 0.82, false, false, true, 6);
    }
    if (pPlane.visible) {
      drawGlowDot(g, pPlane.x, pPlane.y, 9, P.coral, {a: tPlane, glow: 14});
      drawAirplaneGlyph(g, pPlane.x + 56, pPlane.y - 16, 26, P.coral, tPlane, 8);
      safeText(g, 'Airplane', pPlane.x + 56, pPlane.y + 30, 24, 'anchor', {
        color: P.coral,
        a: tPlane,
      });
    }
  }

  // Paint Cat 1 & Cat 2 icons & crisp labels cleanly outside rings & vector lines
  if (pCat1.visible) {
    drawGlowDot(g, pCat1.x, pCat1.y, 9, P.cyan, {a: catA, glow: 14});
    drawCatGlyph(g, pCat1.x - 142, pCat1.y - 24, 24, P.cyan, catA, 8);
    safeText(g, 'Cat 1', pCat1.x - 142, pCat1.y + 22, 24, 'anchor', {color: P.cyan, a: catA});
  }
  if (pCat2.visible) {
    drawGlowDot(g, pCat2.x, pCat2.y, 9, P.lightCyan, {a: catA, glow: 14});
    drawCatGlyph(g, pCat2.x + 86, pCat2.y - 68, 24, P.lightCyan, catA, 8);
    safeText(g, 'Cat 2', pCat2.x + 86, pCat2.y - 108, 24, 'anchor', {color: P.lightCyan, a: catA});
  }

  // Sparse search cue badge when nearest neighbor locks in
  if (tClosest > 0.02 && pCat1.visible) {
    safeText(g, 'Nearest Neighbor', pCat1.x + 12, Math.min(835, pCat1.y + 135), 24, 'anchor', {
      color: P.gold,
      a: tClosest,
    });
  }
}

// ---------------------------------------------------------------------------
// s03 · Why Raw Pixel Vectors Fail
// ---------------------------------------------------------------------------
function s03(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tPix = on(b, 'pixel', 36);
  const tFlat = on(b, 'flatten', 42);
  const tFocus = on(b, 'focus', 42);
  const tLeft = on(b, 'left', 36);
  const tRight = on(b, 'right', 36);
  const tCmp = on(b, 'compare', 42);
  const tFar = on(b, 'far', 48);
  const tLearn = on(b, 'learned', 42);
  const tSemBar = on(b, 'learned', 48, 30);

  // Clean vertical center divider hairline (no card boxes)
  g.line([960, 120, 960, 825], P.axis, 1.5, intro * 0.45, false, false, true);

  // === LEFT HALF: Pixel Space ===
  safeText(g, 'Pixel Space', 495, 102, 30, 'anchor', {color: P.coral, a: intro * mix(0.6, 1, tPix)});

  // Grid A: Persian cat on left columns (shiftCols = 0)
  const gridAA = intro * mix(0.45, 1.0, Math.max(tPix, tLeft));
  drawCatPixelGrid(g, 130, 215, 224, 0, P.cyan, gridAA, {
    diffShift: 3,
    diffAlpha: tCmp * 0.9,
    main: true,
  });
  safeText(g, 'Left Shift', 242, 474, 22, 'anchor', {color: P.cyan, a: gridAA * mix(0.55, 1, tLeft)});
  g.tex('x_A', 242, 178, 30, 'formula', {color: P.cyan, a: gridAA, write: 1});

  // Grid B: Exact same cat shifted 3 columns right (shiftCols = 3)
  const gridBA = intro * mix(0.32, 1.0, Math.max(tFocus, tRight));
  drawCatPixelGrid(g, 415, 215, 224, 3, P.lightCyan, gridBA, {
    diffShift: 0,
    diffAlpha: tCmp * 0.9,
    main: true,
  });
  safeText(g, 'Right Shift', 527, 474, 22, 'anchor', {color: P.lightCyan, a: gridBA * mix(0.55, 1, tRight)});
  g.tex('x_B', 527, 178, 30, 'formula', {color: P.lightCyan, a: gridBA, write: 1});

  // Flattened pixel vector strip underneath both grids
  const stripA = intro * tFlat * 0.9;
  if (stripA > 0.01) {
    const sx = 130;
    const sw = 509;
    g.rect([sx, 560, sw, 26], P.axis, 1.2, stripA * 0.7, false);
    g.rect([sx, 608, sw, 26], P.axis, 1.2, stripA * 0.7, false);
    for (let k = 0; k < 24; k++) {
      const bx = sx + 4 + k * ((sw - 8) / 24);
      const bw = (sw - 8) / 24 - 2;
      const aOn = k >= 2 && k <= 12;
      const bOn = k >= 10 && k <= 20;
      if (aOn) g.data([bx, 563, bw, 20], P.cyan, stripA * 0.8);
      if (bOn) g.data([bx, 611, bw, 20], P.lightCyan, stripA * 0.8);
      if (tCmp > 0.05 && aOn !== bOn) {
        g.line([bx + bw * 0.5, 588, bx + bw * 0.5, 606], P.coral, 2.0, stripA * tCmp * 0.85);
      }
    }
    safeText(g, 'Flattened Pixels', 384, 670, 22, 'anchor', {color: P.gloss, a: stripA});
  }

  // Towering coral L2-distance bar on left-half right edge
  const barBaseY = 760;
  const rawBarH = mix(24, 435, tFar);
  g.line([705, barBaseY, 885, barBaseY], P.gloss, 2.0, intro * 0.85, false, true);
  if (tCmp > 0.01) {
    g.gradRect([748, barBaseY - rawBarH, 92, rawBarH], P.coral, P.orange, {
      dir: 'y',
      line: P.coral,
      st: 2.0,
      a: tCmp,
      glow: 14 * tFar,
      main: true,
    });
    g.tex(`\\textcolor{${P.coral}}{\\|x_A - x_B\\|_2}`, 794, Math.max(190, barBaseY - rawBarH - 42), 30, 'formula', {
      color: P.coral,
      a: tCmp,
      write: tCmp,
    });
    safeText(g, 'Raw Pixel Distance', 794, 804, 22, 'anchor', {color: P.coral, a: tCmp});
  }

  // === RIGHT HALF: Semantic Space ===
  const rightA = intro * mix(0.28, 1.0, tLearn);
  safeText(g, 'Semantic Space', 1425, 102, 30, 'anchor', {color: P.green, a: rightA});

  // Compact encoder node phi_theta
  const encX = 1135;
  const encY = 445;
  drawCatGlyph(g, 1045, 315, 22, P.cyan, rightA, 6);
  drawCatGlyph(g, 1045, 575, 22, P.lightCyan, rightA, 6);
  g.bezier([1072, 315], [1100, 315], [1100, 415], [encX - 42, 425], P.cyan, {
    st: 2.4,
    a: rightA * 0.85,
    t: mix(0.35, 1, tLearn),
    arrow: true,
  });
  g.bezier([1072, 575], [1100, 575], [1100, 475], [encX - 42, 465], P.lightCyan, {
    st: 2.4,
    a: rightA * 0.85,
    t: mix(0.35, 1, tLearn),
    arrow: true,
  });
  g.poly(
    [
      [encX - 38, encY - 68],
      [encX + 42, encY - 40],
      [encX + 42, encY + 40],
      [encX - 38, encY + 68],
    ],
    {fill: P.blue, fill2: P.cyan, line: P.cyan, st: 2.4, a: rightA, fillAlpha: 0.22, glow: 8 * tLearn, main: true},
  );
  g.tex(`\\textcolor{${P.cyan}}{\\phi_\\theta}`, encX + 2, encY, 34, 'formula', {
    color: P.cyan,
    a: rightA,
    write: 1,
  });

  // Clean Euclidean embedding cross where both cats converge
  const embCx = 1420;
  const embCy = 445;
  g.line([embCx - 130, embCy, embCx + 130, embCy], P.axis, 1.8, rightA * 0.72, true, true);
  g.line([embCx, embCy + 135, embCx, embCy - 135], P.axis, 1.8, rightA * 0.72, true, true);

  const zAx = mix(embCx - 68, embCx + 28, tLearn);
  const zAy = mix(embCy - 60, embCy - 24, tLearn);
  const zBx = mix(embCx + 72, embCx + 42, tLearn);
  const zBy = mix(embCy + 65, embCy - 14, tLearn);

  g.bezier([encX + 46, encY - 12], [1255, encY - 42], [1310, zAy], [zAx - 10, zAy], P.cyan, {
    st: 2.2,
    a: rightA * 0.78,
    t: mix(0.3, 1, tLearn),
  });
  g.bezier([encX + 46, encY + 12], [1255, encY + 42], [1310, zBy], [zBx - 10, zBy], P.lightCyan, {
    st: 2.2,
    a: rightA * 0.78,
    t: mix(0.3, 1, tLearn),
  });

  drawRing(g, (zAx + zBx) * 0.5, (zAy + zBy) * 0.5, 34, P.green, {
    st: 2.2,
    a: tSemBar * 0.85,
    glow: 10,
  });
  drawGlowDot(g, zAx, zAy, 8.5, P.cyan, {a: rightA, glow: 12});
  drawGlowDot(g, zBx, zBy, 8.5, P.lightCyan, {a: rightA, glow: 12});
  g.line([zAx, zAy, zBx, zBy], P.gold, 2.8, tSemBar, false, false, false, 8);

  // Tiny green semantic distance bar on far right
  const semBarH = mix(120, 38, tSemBar);
  g.line([1620, barBaseY, 1800, barBaseY], P.gloss, 2.0, rightA * 0.85, false, true);
  g.gradRect([1664, barBaseY - semBarH, 92, semBarH], P.green, P.cyan, {
    dir: 'y',
    line: P.green,
    st: 2.0,
    a: rightA,
    glow: 10 * tSemBar,
    main: true,
  });
  g.tex(`\\textcolor{${P.green}}{\\|\\phi_\\theta(x_A) - \\phi_\\theta(x_B)\\|_2}`, 1695, barBaseY - semBarH - 54, 26, 'formula', {
    color: P.green,
    a: tSemBar,
    write: tSemBar,
  });
  safeText(g, 'Semantic Distance', 1710, 804, 22, 'anchor', {color: P.green, a: rightA});
}

// ---------------------------------------------------------------------------
// s04 · From Linear Probes to Semantic Search
// ---------------------------------------------------------------------------
function s04(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tFreeze = on(b, 'freeze', 42);
  const tLinear = on(b, 'linear', 45);
  const tLess = on(b, 'less', 54);
  const tInstead = on(b, 'instead', 48);
  const tSearch = on(b, 'search', 45);
  const tMod = on(b, 'modalities', 42);

  // Subtle vertical separator
  g.line([920, 115, 920, 825], P.axis, 1.5, intro * 0.42, false, false, true);

  // === LEFT HALF: Frozen Encoder + Linear Probe (dims to 0.28 at tLess) ===
  const leftDim = mix(1.0, 0.28, tLess);
  const leftA = intro * leftDim;

  safeText(g, 'Linear Probe', 475, 102, 30, 'anchor', {color: P.gold, a: leftA});

  // Input x -> Frozen Encoder -> Slim Golden Linear Head
  drawModalityGlyph(g, 'image', 475, 735, 74, P.cyan, leftA, true);
  g.tex('x', 536, 735, 30, 'formula', {color: P.white, a: leftA, align: 'left', write: 1});
  g.line([475, 692, 475, 616], P.cyan, 2.6, leftA * 0.9, true, false, false, 4);

  // Locked cyan encoder block
  g.gradRect([270, 475, 410, 132], P.blue, P.cyan, {
    dir: 'x',
    line: P.cyan,
    st: 2.6,
    a: leftA,
    glow: 10 * tFreeze * leftDim,
    main: true,
  });
  g.tex(`\\phi_{\\hat{\\theta}}(x)`, 450, 541, 38, 'formula', {
    color: P.white,
    a: leftA,
    write: tFreeze > 0 ? tFreeze : 1,
  });
  drawPadlockGlyph(g, 622, 541, 20, P.gold, leftA * mix(0.25, 1, tFreeze));

  // Arrow to linear head
  g.line([475, 468, 475, 386], P.gold, 2.6, leftA * mix(0.3, 1, tLinear), true, false, false, 4);

  // Slim golden linear head
  const headA = leftA * mix(0.2, 1, tLinear);
  g.gradRect([335, 290, 280, 86], P.gold, P.orange, {
    dir: 'x',
    line: P.gold,
    st: 2.4,
    a: headA,
    glow: 10 * tLinear * leftDim,
    main: true,
  });
  g.tex('w^\\top', 475, 333, 36, 'formula', {color: P.bg, a: headA, write: 1});

  // Output formula above linear head
  g.tex(`\\textcolor{${P.gold}}{w^\\top}\\,\\textcolor{${P.cyan}}{\\phi_{\\hat{\\theta}}(x)}`, 475, 210, 40, 'formula', {
    color: P.white,
    a: leftA * tLinear,
    write: tLinear,
  });

  // === RIGHT HALF: Semantic Similarity Search (illuminates brilliantly) ===
  const rightA = intro * mix(0.26, 1.0, tInstead);
  safeText(g, 'Similarity Search', 1410, 102, 30, 'anchor', {
    color: P.cyan,
    a: rightA,
  });

  const yaw = -0.58 + 0.28 * ease(b.frame / 2675);
  const cam = makeCam3D({yaw, pitch: 0.34, dist: 5.2, cx: 1410, cy: 485, scale: 760});

  drawGrid3D(g, cam, {
    xRange: [-1.2, 1.2],
    yRange: [-1.2, 1.2],
    z: -0.85,
    stepX: 0.48,
    stepY: 0.48,
    color: P.blue,
    borderColor: P.cyan,
    a: rightA * 0.24,
    borderAlpha: rightA * 0.62,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.2, 1.2],
    yRange: [-1.2, 1.2],
    zRange: [-0.85, 0.95],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.gloss,
    a: rightA * 0.68,
    st: 1.8,
    main: true,
  });

  // 3 semantic clusters: Images (cyan), Docs (green), Code (purple)
  const clusters: readonly {
    label: string;
    color: string;
    pts: readonly Vec3[];
    labelPos: Vec3;
  }[] = [
    {
      label: 'Images',
      color: P.cyan,
      pts: [
        [-0.55, 0.68, 0.55],
        [-0.36, 0.52, 0.40],
        [-0.64, 0.45, 0.28],
        [-0.44, 0.78, 0.25],
      ],
      labelPos: [-0.52, 0.92, 0.72],
    },
    {
      label: 'Documents',
      color: P.green,
      pts: [
        [0.72, 0.52, -0.18],
        [0.58, 0.36, -0.35],
        [0.84, 0.28, -0.05],
        [0.64, 0.64, -0.42],
      ],
      labelPos: [0.85, 0.68, 0.28],
    },
    {
      label: 'Code',
      color: P.purple,
      pts: [
        [0.12, -0.78, -0.32],
        [-0.10, -0.62, -0.50],
        [0.28, -0.60, -0.18],
        [-0.04, -0.86, -0.12],
      ],
      labelPos: [0.15, -0.96, -0.48],
    },
  ];

  // Query vector q landing near the Images cluster
  const qTarget: Vec3 = [-0.48, 0.58, 0.42];
  const qCur: Vec3 = [
    mix(-1.15, qTarget[0], tSearch),
    mix(-0.20, qTarget[1], tSearch),
    mix(0.85, qTarget[2], tSearch),
  ];

  // Paint clusters
  for (let c = 0; c < clusters.length; c++) {
    const cl = clusters[c];
    for (let j = 0; j < cl.pts.length; j++) {
      const pr = cam.project(cl.pts[j]);
      if (pr.visible) {
        drawGlowDot(g, pr.x, pr.y, 7.5, cl.color, {a: rightA * 0.92, glow: 10});
      }
    }
    const lp = cam.project(cl.labelPos);
    if (lp.visible) {
      safeText(g, cl.label, lp.x, Math.max(150, Math.min(770, lp.y)), 22, 'anchor', {
        color: cl.color,
        a: rightA * mix(0.45, 0.98, tMod),
      });
    }
  }

  // Incoming golden query vector q and nearest-neighbor rays
  if (tSearch > 0.02) {
    const pQ = drawVector3D(g, cam, [0, 0, 0], qCur, P.gold, {
      st: 3.2,
      a: rightA * tSearch,
      t: tSearch,
      glow: 14,
      main: true,
    });
    if (pQ.visible) {
      drawGlowDot(g, pQ.x, pQ.y, 10, P.gold, {a: rightA * tSearch, glow: 18});
      g.tex(`\\textcolor{${P.gold}}{q}`, pQ.x - 42, pQ.y + 30, 32, 'formula', {
        color: P.gold,
        a: rightA * tSearch,
        write: 1,
      });

      // Fire nearest-neighbor rays to top 3 matching vectors in Images cluster
      const rayT = on(b, 'search', 42, 24);
      if (rayT > 0.02) {
        for (let j = 0; j < 3; j++) {
          const mProj = cam.project(clusters[0].pts[j]);
          if (mProj.visible) {
            const ex = mix(pQ.x, mProj.x, rayT);
            const ey = mix(pQ.y, mProj.y, rayT);
            g.line([pQ.x, pQ.y, ex, ey], P.gold, 2.4, rightA * rayT, false, false, false, 10);
            drawRing(g, mProj.x, mProj.y, 14, P.gold, {st: 2.2, a: rightA * rayT, glow: 10});
          }
        }
      }
    }
  }

  // Bottom-right nearest-neighbor formula
  const nnWrite = on(b, 'search', 48, 40);
  g.tex(`\\arg\\min_i\\,\\|\\textcolor{${P.gold}}{q} - \\textcolor{${P.cyan}}{\\phi_{\\hat{\\theta}}(x_i)}\\|_2`, 1410, 808, 34, 'formula', {
    color: P.white,
    a: rightA * nnWrite,
    write: nnWrite,
  });
}

// ---------------------------------------------------------------------------
// s05 · Supervised Pretraining Setup
// ---------------------------------------------------------------------------
function s05(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tTrain = on(b, 'train', 48);
  const tImg = on(b, 'images', 42);
  const tSup = on(b, 'supervised', 48);
  const tInet = on(b, 'imagenet', 42);
  const tBull = on(b, 'bulldog', 30);
  const tCat = on(b, 'persian', 30);
  const tFire = on(b, 'firetruck', 30);

  // Sparse top anchors
  safeText(g, 'ImageNet', 225, 108, 28, 'anchor', {color: P.gold, a: intro * mix(0.35, 1, tInet)});
  safeText(g, '1,000 Classes', 1555, 108, 28, 'anchor', {color: P.gold, a: intro * mix(0.35, 1, tInet)});

  // Far-left input image frame x
  drawModalityGlyph(g, 'image', 190, 465, 96, P.cyan, intro, true);
  g.tex('x', 190, 550, 34, 'formula', {color: P.white, a: intro, write: 1});
  if (tImg > 0.02) {
    drawCatGlyph(g, 190, 325, 28, P.lightCyan, intro * tImg * 0.9, 6);
  }

  // 5 hidden neural network columns (x = 395, 565, 735, 905, 1075)
  const layers: readonly {x: number; n: number; span: number; color: string}[] = [
    {x: 395, n: 5, span: 350, color: P.blue},
    {x: 565, n: 7, span: 470, color: P.blue},
    {x: 735, n: 8, span: 530, color: P.lightCyan},
    {x: 905, n: 7, span: 470, color: P.lightCyan},
    {x: 1075, n: 6, span: 400, color: P.cyan},
  ];
  const cy = 465;

  const nodePos = (li: number, ni: number): Point => {
    const l = layers[li];
    const u = l.n === 1 ? 0.5 : ni / (l.n - 1);
    return [l.x, cy - l.span * 0.5 + u * l.span];
  };

  // Input filaments into Layer 0
  for (let j = 0; j < layers[0].n; j++) {
    const [tx, ty] = nodePos(0, j);
    g.bezier([244, 465], [305, 465], [330, ty], [tx - 11, ty], P.cyan, {
      st: 1.5,
      a: intro * 0.35,
      t: mix(0.4, 1, tTrain),
    });
  }

  // Inter-layer subtle Bezier filaments
  for (let li = 0; li < layers.length - 1; li++) {
    const lA = layers[li];
    const lB = layers[li + 1];
    const layerReveal = onAt(b, 120 + li * 42, 45);
    for (let i = 0; i < lA.n; i++) {
      const [x1, y1] = nodePos(li, i);
      for (let j = 0; j < lB.n; j++) {
        // Connect each node to nearby neighbors to keep filaments airy and architectural
        const u1 = i / (lA.n - 1);
        const u2 = j / (lB.n - 1);
        if (Math.abs(u1 - u2) > 0.42) continue;
        const [x2, y2] = nodePos(li + 1, j);
        const mx = (x1 + x2) * 0.5;
        g.bezier([x1 + 10, y1], [mx, y1], [mx, y2], [x2 - 10, y2], lB.color, {
          st: 1.2,
          a: intro * mix(0.14, 0.28, layerReveal),
        });
      }
    }
  }

  // Paint nodes of all 5 layers
  for (let li = 0; li < layers.length; li++) {
    const l = layers[li];
    const isPenult = li === layers.length - 1;
    const col = isPenult ? P.cyan : l.color;
    for (let i = 0; i < l.n; i++) {
      const [nx, ny] = nodePos(li, i);
      drawGlowDot(g, nx, ny, isPenult ? 10 : 8, col, {
        a: intro * (isPenult ? 1 : 0.88),
        glow: isPenult ? 12 * tTrain : 5,
        main: true,
      });
    }
  }

  // Penultimate column highlight frame & formula underneath
  g.rect([1048, cy - 228, 54, 456], P.cyan, 2.0, intro * mix(0.35, 0.9, tTrain), true, true, 6 * tTrain);
  g.tex(`\\textcolor{${P.cyan}}{\\phi_\\theta(x)} \\in \\mathbb{R}^m`, 1075, 782, 34, 'formula', {
    color: P.white,
    a: tTrain,
    write: tTrain,
  });

  // Right: Classification head U -> Softmax probability bars
  const supA = intro * mix(0.28, 1.0, tSup);
  // Subtle matrix connector lines from penultimate layer to softmax bars
  const barX = 1320;
  const barMaxW = 290;
  const numBars = 11;
  const topY = 205;
  const botY = 715;

  // Highlighted class indices: 2 (Bulldog), 5 (Persian Cat), 8 (Fire Truck)
  for (let k = 0; k < numBars; k++) {
    const by = mix(topY, botY, k / (numBars - 1));
    const isBull = k === 2;
    const isCat = k === 5;
    const isFire = k === 8;

    let prob = 0.08 + 0.04 * ((k * 7) % 5) / 5;
    let barColor: string = P.blue;
    let barGlow = 0;

    if (isBull) {
      prob = mix(0.14, 0.78, tBull);
      barColor = P.gold;
      barGlow = 12 * tBull;
    } else if (isCat) {
      prob = mix(0.16, 0.92, tCat);
      barColor = P.cyan;
      barGlow = 14 * tCat;
    } else if (isFire) {
      prob = mix(0.14, 0.84, tFire);
      barColor = P.coral;
      barGlow = 12 * tFire;
    }

    const bw = barMaxW * prob;
    // Filament from penultimate layer
    const srcNode = nodePos(4, Math.min(5, Math.floor((k / numBars) * 6)));
    g.bezier([srcNode[0] + 18, srcNode[1]], [1195, srcNode[1]], [1230, by], [barX - 10, by], barColor, {
      st: isBull || isCat || isFire ? 2.0 : 1.0,
      a: supA * (isBull || isCat || isFire ? 0.55 : 0.18),
    });

    // Bar
    g.gradRect([barX, by - 12, bw, 24], barColor, P.white, {
      dir: 'x',
      line: barColor,
      st: 1.4,
      a: supA * (isBull || isCat || isFire ? 0.96 : 0.55),
      glow: barGlow,
      main: true,
    });

    if (isBull) {
      safeText(g, 'Bulldog', barX + bw + 18, by, 23, 'anchor', {
        color: P.gold,
        a: supA * mix(0.35, 1, tBull),
        align: 'left',
      });
    } else if (isCat) {
      safeText(g, 'Persian Cat', barX + bw + 18, by, 23, 'anchor', {
        color: P.cyan,
        a: supA * mix(0.35, 1, tCat),
        align: 'left',
      });
    } else if (isFire) {
      safeText(g, 'Fire Truck', barX + bw + 18, by, 23, 'anchor', {
        color: P.coral,
        a: supA * mix(0.35, 1, tFire),
        align: 'left',
      });
    }
  }

  // Baseline for softmax bars & label
  g.line([barX, topY - 22, barX, botY + 22], P.gloss, 2.0, supA * 0.85, false, true);
  safeText(g, 'Softmax', barX + 125, 782, 28, 'anchor', {color: P.gloss, a: supA});
}

// ---------------------------------------------------------------------------
// s06 · Penultimate Layer Extraction — Archival 300gsm Cotton-Paper Plate #1
// ---------------------------------------------------------------------------
function s06(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const tTrain = on(b, 'train', 48);
  const tLogits = on(b, 'logits', 54);
  const tMatU = on(b, 'matrixU', 42);
  const tWeights = on(b, 'weights', 48);
  const tDiscard = on(b, 'discard', 48);
  const tDeliv = on(b, 'deliverable', 48);

  // FIRST MARK MUST BE g.paper(...) to activate archival PAPER_INK palette!
  // Box: x in [145, 1775] (w=1630, 84.9%), y in [100, 845] (h=745, 83.7% of 890)
  g.paper([145, 100, 1630, 745], intro, 1601);

  // Archival booktabs rules (top & bottom of plate)
  g.booktabsRule(210, 1710, 150, PAPER_INK.faintRule, {a: intro, t: intro, double: true, seed: 11});
  g.booktabsRule(210, 1710, 788, PAPER_INK.faintRule, {a: intro, t: intro, double: false, seed: 12});

  // Subtle archival plate header & citation (100% pure English, zero CJK!)
  safeText(g, 'SUPERVISED PRETRAINING · PENULTIMATE EXTRACTION', 210, 128, 20, 'source', {
    color: PAPER_INK.sepia,
    a: intro * 0.88,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Ma & Ng, CS229 Notes, §16.1, p. 196', 1710, 818, 20, 'source', {
    color: PAPER_INK.sepia,
    a: intro * 0.9,
    align: 'right',
  });

  // Top-center colored archival MathJax equation: logits(x) = U phi_{theta_hat}(x)
  g.tex(`\\operatorname{logits}(x) = \\textcolor{${PAPER_INK.vermilion}}{U}\\,\\textcolor{${PAPER_INK.prussian}}{\\phi_{\\hat{\\theta}}(x)}`, 960, 228, 48, 'formula', {
    color: PAPER_INK.carbon,
    a: intro * tLogits,
    write: tLogits,
    ink: 'fountain',
  });

  // === Center Fountain-Pen & Watercolor Architectural Diagram ===
  const diagY = 472;
  const diagA = intro * mix(0.45, 1.0, tTrain);

  // 1) Input x on left (x = 270)
  g.rect([230, diagY - 46, 80, 92], PAPER_INK.carbon, 2.0, diagA * 0.85, false);
  g.tex('x', 270, diagY, 36, 'formula', {color: PAPER_INK.carbon, a: diagA, write: 1, ink: 'fountain'});
  g.inkLine([318, diagY, 398, diagY], PAPER_INK.carbon, {
    st: 2.2,
    a: diagA,
    t: mix(0.3, 1, tTrain),
    arrow: true,
    seed: 21,
  });

  // 2) Learned backbone theta_hat (x in [408, 792])
  g.watercolor([408, diagY - 122, 384, 244], PAPER_INK.ochreWash, {
    a: diagA * mix(0.14, 0.24, tWeights),
    t: mix(0.4, 1, tWeights),
    style: 'wash',
    seed: 22,
  });
  g.rect([408, diagY - 122, 384, 244], PAPER_INK.carbon, 2.0, diagA * 0.82, false, true);

  // Fountain-pen internal network columns inside backbone
  const colXs = [472, 560, 648, 736];
  const colCounts = [4, 5, 5, 4];
  for (let c = 0; c < colXs.length; c++) {
    const n = colCounts[c];
    for (let i = 0; i < n; i++) {
      const ny = diagY - 82 + (i / (n - 1)) * 164;
      if (c < colXs.length - 1) {
        const nextN = colCounts[c + 1];
        for (let j = 0; j < nextN; j++) {
          if (Math.abs(i / (n - 1) - j / (nextN - 1)) > 0.45) continue;
          const ny2 = diagY - 82 + (j / (nextN - 1)) * 164;
          g.inkLine([colXs[c] + 7, ny, colXs[c + 1] - 7, ny2], PAPER_INK.faintRule, {
            st: 1.2,
            a: diagA * 0.52,
            seed: 100 + c * 31 + i * 7 + j,
            wobble: 0.35,
            wetTip: false,
          });
        }
      }
      g.dot(colXs[c], ny, 6.2, PAPER_INK.carbon, diagA * 0.85);
    }
  }
  g.tex(`\\hat{\\theta}`, 600, diagY + 150, 32, 'formula', {
    color: PAPER_INK.ochre,
    a: diagA * mix(0.55, 1, tWeights),
    write: 1,
    ink: 'fountain',
  });

  // Arrow from backbone to penultimate vector
  g.inkLine([800, diagY, 886, diagY], PAPER_INK.prussian, {
    st: 2.6,
    a: diagA,
    t: mix(0.3, 1, tTrain),
    arrow: true,
    seed: 23,
  });

  // 3) Penultimate activation vector phi_{theta_hat}(x) highlighted in Prussian-blue watercolor wash
  const penX = 950;
  g.watercolor([penX - 58, diagY - 148, 116, 296], PAPER_INK.prussianWash, {
    a: diagA * mix(0.24, 0.56, Math.max(tWeights, tDeliv)),
    t: mix(0.4, 1, tWeights),
    style: 'wash',
    seed: 24,
  });
  drawBracket(g, penX - 36, diagY - 126, diagY + 126, 'left', {
    color: PAPER_INK.prussian,
    st: 3.0,
    a: diagA,
    hook: 14,
  });
  drawBracket(g, penX + 36, diagY - 126, diagY + 126, 'right', {
    color: PAPER_INK.prussian,
    st: 3.0,
    a: diagA,
    hook: 14,
  });
  for (let i = 0; i < 6; i++) {
    const ny = diagY - 96 + (i / 5) * 192;
    g.dot(penX, ny, 7.2, PAPER_INK.prussian, diagA * 0.96);
  }
  safeText(g, 'Penultimate Layer', penX, diagY - 166, 24, 'anchor', {
    color: PAPER_INK.prussian,
    a: diagA,
    weight: 700,
  });

  // 4) Final linear matrix U & Softmax tail (dimmed & struck through cleanly at tDiscard)
  const tailDim = mix(1.0, 0.28, tDiscard);
  const tailA = diagA * tailDim;

  // Arrow from penultimate vector into U
  g.inkLine([1018, diagY, 1138, diagY], PAPER_INK.carbon, {
    st: 2.4,
    a: tailA,
    t: mix(0.3, 1, tTrain),
    arrow: true,
    seed: 25,
  });

  // Detach scissors / cut line between penultimate vector and U when discarding
  if (tDiscard > 0.02) {
    g.inkLine([1078, diagY - 150, 1078, diagY + 150], PAPER_INK.vermilion, {
      st: 2.8,
      a: intro * tDiscard,
      t: tDiscard,
      dashed: true,
      seed: 26,
    });
  }

  // Matrix U block
  const uBox: [number, number, number, number] = [1152, diagY - 102, 184, 204];
  g.watercolor(uBox, PAPER_INK.vermilionWash, {
    a: tailA * mix(0.18, 0.42, tMatU),
    t: mix(0.35, 1, tMatU),
    style: 'wash',
    seed: 27,
  });
  g.rect(uBox, PAPER_INK.vermilion, 2.4, tailA * 0.92, false);
  g.tex(`\\textcolor{${PAPER_INK.vermilion}}{U}`, 1244, diagY, 44, 'formula', {
    color: PAPER_INK.vermilion,
    a: tailA,
    write: 1,
    ink: 'fountain',
  });

  // Arrow from U to Softmax logits
  g.inkLine([1344, diagY, 1442, diagY], PAPER_INK.carbon, {
    st: 2.2,
    a: tailA,
    arrow: true,
    seed: 28,
  });
  g.rect([1452, diagY - 72, 186, 144], PAPER_INK.sepia, 2.0, tailA * 0.85, false);
  safeText(g, 'Softmax', 1545, diagY - 18, 26, 'anchor', {color: PAPER_INK.carbon, a: tailA});
  safeText(g, '1,000 Classes', 1545, diagY + 22, 21, 'gloss', {color: PAPER_INK.sepia, a: tailA});

  // Clean archival vermilion ink strike-through across U + Softmax when discarding
  if (tDiscard > 0.02) {
    g.inkLine([1140, diagY - 118, 1650, diagY + 118], PAPER_INK.vermilion, {
      st: 4.0,
      a: intro * tDiscard,
      t: tDiscard,
      seed: 29,
    });
    g.inkLine([1140, diagY + 118, 1650, diagY - 118], PAPER_INK.vermilion, {
      st: 3.6,
      a: intro * tDiscard * 0.92,
      t: on(b, 'discard', 42, 12),
      seed: 30,
    });
    safeText(g, 'Discard U', 1395, diagY - 150, 26, 'anchor', {
      color: PAPER_INK.vermilion,
      a: intro * tDiscard,
      weight: 700,
    });
  }

  // Bottom archival deliverable equation + emerald/prussian underline wash
  if (tDeliv > 0.02) {
    g.watercolor([710, 686, 500, 62], PAPER_INK.emeraldWash, {
      a: intro * tDeliv * 0.28,
      t: tDeliv,
      style: 'wash',
      seed: 31,
    });
    g.tex(`\\textcolor{${PAPER_INK.prussian}}{\\phi_{\\hat{\\theta}}(x)} \\in \\mathbb{R}^m`, 960, 718, 44, 'formula', {
      color: PAPER_INK.carbon,
      a: intro * tDeliv,
      write: tDeliv,
      ink: 'fountain',
    });
  }
}

// ---------------------------------------------------------------------------
// s07 · Why Linear Separability Forces Semantic Structure
// ---------------------------------------------------------------------------
function s07(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tLinear = on(b, 'linear', 48);
  const tScram = on(b, 'scrambled', 42);
  const tSep = on(b, 'separate', 108);
  const tClust = on(b, 'clusters', 48);

  // Smooth monotonic 3D camera rotation (zero jitter, clean telephoto perspective)
  const yaw = -0.44 + 0.22 * ease(b.frame / 2412);
  const cam = makeCam3D({yaw, pitch: 0.27, dist: 7.2, cx: 960, cy: 462, scale: 1320});

  drawGrid3D(g, cam, {
    xRange: [-2.55, 2.55],
    yRange: [-1.4, 1.4],
    z: -0.65,
    stepX: 0.6375,
    stepY: 0.56,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.25,
    borderAlpha: intro * 0.65,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-2.55, 2.55],
    yRange: [-1.4, 1.4],
    zRange: [-0.65, 0.92],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.72,
    st: 2.0,
    main: true,
  });

  // Top-center equation with clean phaseSwap before linear hyperplane enters
  const [eq1Out, eq2In] = phaseSwap(on(b, 'linear', 54, -36));
  const eq1W = onAt(b, 48, 42);
  g.tex(`\\textcolor{${P.cyan}}{\\phi_{\\hat{\\theta}}(x)} \\in \\mathbb{R}^m`, 960, 96, 40, 'formula', {
    color: P.white,
    a: intro * eq1Out * eq1W,
    write: eq1W,
  });
  g.tex(`p(y \\mid x) = \\operatorname{softmax}(\\textcolor{${P.gold}}{U}\\,\\textcolor{${P.cyan}}{\\phi_{\\hat{\\theta}}(x)})`, 960, 96, 38, 'formula', {
    color: P.white,
    a: eq2In,
    write: tLinear,
    glow: 6 * tClust,
  });

  // Translucent 3D linear decision hyperplanes of U (painter-sorted via drawSurfaces3D)
  const planeA = intro * mix(0.14, 0.42, tLinear);
  drawSurfaces3D(g, cam, [
    {
      // Vertical hyperplane separating Persian Cat (x < 0) vs Bulldog (x > 0)
      fn: (u, v) => [0.02 + 0.08 * u, u, v],
      uRange: [-0.15, 1.35],
      vRange: [-0.72, 0.88],
      opts: {
        nu: 10,
        nv: 10,
        color: P.gold,
        wireColor: P.gold,
        wireSt: 0.9,
        a: planeA,
        main: true,
      },
    },
    {
      // Tilted hyperplane separating Fire Truck (y < -0.18) from upper classes
      fn: (u, v) => [u, -0.18 + 0.06 * v, v],
      uRange: [-2.1, 2.1],
      vRange: [-0.72, 0.88],
      opts: {
        nu: 12,
        nv: 10,
        color: P.purple,
        wireColor: P.purple,
        wireSt: 0.9,
        a: planeA * 0.92,
        main: true,
      },
    },
  ]);

  // 27 luminous 3D feature points continuously reorganizing from scrambled -> cleanly clustered!
  const clsColors = [P.cyan, P.gold, P.coral] as const;
  const misclassFade = tScram * (1 - tSep);

  for (let i = 0; i < HYPERPLANE_PTS.length; i++) {
    const pt = HYPERPLANE_PTS[i];
    const p3: Vec3 = [
      mix(pt.scrambled[0], pt.clustered[0], tSep),
      mix(pt.scrambled[1], pt.clustered[1], tSep),
      mix(pt.scrambled[2], pt.clustered[2], tSep),
    ];
    const pr = cam.project(p3);
    if (!pr.visible || pr.y > 855) continue;

    // Show error rings on scrambled points that cross into the wrong linear half-space
    const wrongSide =
      (pt.cls === 0 && (p3[0] > 0 || p3[1] < -0.18)) ||
      (pt.cls === 1 && (p3[0] < 0 || p3[1] < -0.18)) ||
      (pt.cls === 2 && p3[1] > -0.18);

    if (wrongSide && misclassFade > 0.04) {
      drawRing(g, pr.x, pr.y, 13, P.coral, {st: 1.8, a: misclassFade * 0.72, glow: 6});
    }
    drawGlowDot(g, pr.x, pr.y, 7.6, clsColors[pt.cls], {
      a: intro * 0.95,
      glow: 10 + 4 * tClust,
      main: false,
    });
  }

  // Cluster centroid glyphs & sparse English class tags with generous breathing room
  if (tClust > 0.02) {
    const pCat = cam.project([-1.65, 0.88, 0.72]);
    const pDog = cam.project([1.62, 0.80, -0.25]);
    const pTrk = cam.project([0.15, -1.12, -0.35]);
    if (pCat.visible) {
      drawCatGlyph(g, pCat.x - 86, pCat.y - 26, 22, P.cyan, tClust, 6);
      safeText(g, 'Persian Cat', pCat.x - 86, pCat.y + 18, 22, 'anchor', {color: P.cyan, a: tClust});
    }
    if (pDog.visible) {
      drawBulldogGlyph(g, pDog.x + 84, pDog.y - 16, 22, P.gold, tClust, 6);
      safeText(g, 'Bulldog', pDog.x + 84, pDog.y + 28, 22, 'anchor', {color: P.gold, a: tClust});
    }
    if (pTrk.visible) {
      drawFireTruckGlyph(g, pTrk.x + 86, Math.min(805, pTrk.y + 14), 22, P.coral, tClust, 6);
      safeText(g, 'Fire Truck', pTrk.x + 86, Math.min(846, pTrk.y + 52), 22, 'anchor', {color: P.coral, a: tClust});
    }
  }

  // Sparse corner labels (pure English, zero clutter)
  safeText(g, 'Linear Hyperplanes', 210, 125, 26, 'anchor', {
    color: P.gold,
    a: intro * mix(0.25, 0.95, tLinear),
  });
  const [scrOut, cluIn] = phaseSwap(on(b, 'separate', 66));
  safeText(g, 'Scrambled Features', 1705, 125, 26, 'anchor', {
    color: P.coral,
    a: intro * scrOut * mix(0.35, 0.95, tScram),
  });
  safeText(g, 'Clustered Features', 1705, 125, 26, 'anchor', {
    color: P.green,
    a: intro * cluIn,
  });
}

// ---------------------------------------------------------------------------
// s08 · When Labels Are Too Narrow
// ---------------------------------------------------------------------------
function s08(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tDiv = on(b, 'diversity', 42);
  const tMnist = on(b, 'mnist', 48);
  const tZero = on(b, 'zero', 42);
  const tExt = on(b, 'extreme', 42);
  const tBin = on(b, 'binary', 48);
  const tCol = on(b, 'collapse', 72);
  const tUse = on(b, 'useless', 42);

  // Subtle vertical split hairline
  g.line([960, 115, 960, 825], P.axis, 1.5, intro * 0.45, false, false, true);

  // === LEFT PANEL: MNIST (10) Narrow Digit-Stroke Subspace ===
  const leftA = intro * mix(0.45, 1.0, Math.max(tDiv * 0.5, tMnist));
  safeText(g, 'MNIST (10)', 495, 102, 30, 'anchor', {color: P.cyan, a: leftA});

  // Rich natural-world icons fading away (zero incentive to represent animals/planes/scenes)
  const lostA = leftA * mix(0.9, 0.22, tZero);
  drawCatGlyph(g, 240, 235, 30, P.gold, lostA, 6, true);
  drawAirplaneGlyph(g, 495, 220, 30, P.green, lostA, 6, true);
  drawFireTruckGlyph(g, 750, 235, 30, P.coral, lostA, 6);

  // Collapsing funnel lines downward onto thin 1D digit-stroke subspace ribbon
  g.zoomRibbon([165, 825, 300], [150, 840, 495], P.cyan, {
    fill2: P.blue,
    line: P.cyan,
    st: 1.8,
    a: leftA * 0.85,
    fillAlpha: 0.14,
    t: mix(0.35, 1, tMnist),
    main: true,
  });

  // Thin glowing digit-stroke subspace band with 10 discrete digits 0..9
  g.gradRect([135, 495, 720, 74], P.blue, P.cyan, {
    dir: 'x',
    line: P.cyan,
    st: 2.2,
    a: leftA,
    glow: 8 * tMnist,
    main: true,
  });
  for (let d = 0; d < 10; d++) {
    const dx = mix(175, 815, d / 9);
    g.dot(dx, 532, 4.5, P.white, leftA * 0.85);
    g.text(String(d), dx, 610, 26, 'number', {color: P.lightCyan, a: leftA});
  }

  g.tex(`y \\in \\{0, 1, \\dots, 9\\}`, 495, 700, 32, 'formula', {
    color: P.cyan,
    a: leftA * tMnist,
    write: tMnist,
  });
  safeText(g, 'Digit Subspace Only', 495, 785, 24, 'anchor', {
    color: P.gloss,
    a: leftA * mix(0.4, 0.95, tZero),
  });

  // === RIGHT PANEL: Extreme Binary Task (B&W vs Color) -> 1D Collapse ===
  const rightA = intro * mix(0.28, 1.0, Math.max(tExt, tBin));
  safeText(g, 'B&W vs Color', 1425, 102, 30, 'anchor', {color: P.coral, a: rightA});

  // Upper 3D visual cloud collapsing onto 1D saturation axis at y = 655
  const yaw = -0.52 + 0.22 * ease(b.frame / 2740);
  const cam = makeCam3D({yaw, pitch: 0.34, dist: 5.0, cx: 1425, cy: 330, scale: 540});

  drawGrid3D(g, cam, {
    xRange: [-1.1, 1.1],
    yRange: [-1.1, 1.1],
    z: -0.75,
    stepX: 0.55,
    stepY: 0.55,
    color: P.blue,
    borderColor: P.cyan,
    a: rightA * mix(0.28, 0.16, tCol),
    borderAlpha: rightA * mix(0.62, 0.34, tCol),
    main: true,
  });

  // 1D horizontal saturation axis at y = 655
  const axisY = 655;
  const bwX = 1215;
  const colX = 1635;
  g.line([1060, axisY, 1790, axisY], P.gloss, 3.0, rightA, true, true, false, 6 * tCol);
  g.line([1425, axisY - 12, 1425, axisY + 12], P.axis, 2.0, rightA);
  safeText(g, 'B&W', bwX, axisY + 42, 24, 'anchor', {color: P.gloss, a: rightA});
  safeText(g, 'Color', colX, axisY + 42, 24, 'anchor', {color: P.coral, a: rightA});

  // Project every 3D item smoothly downward onto the exact 1D pole coordinate!
  for (let i = 0; i < COLLAPSE_CLOUD_3D.length; i++) {
    const it = COLLAPSE_CLOUD_3D[i];
    const pr = cam.project(it.pos);
    if (!pr.visible) continue;
    const poleX = it.isColor ? colX : bwX;
    const cx = mix(pr.x, poleX, tCol);
    const cy = mix(pr.y, axisY, tCol);

    // Subtle vertical projection trace showing the collapse from 3D into 1D
    if (tCol > 0.04) {
      g.line([pr.x, pr.y, cx, cy], it.color, 1.2, rightA * mix(0.36, 0.16, tCol), false, false, true);
    }

    if (it.kind === 'cat') {
      drawCatGlyph(g, cx, cy - 26 * (1 - tCol * 0.65), mix(20, 15, tCol), it.color, rightA * 0.92, 5);
    } else if (it.kind === 'plane') {
      drawAirplaneGlyph(g, cx, cy, mix(20, 15, tCol), it.color, rightA * 0.92, 5);
    } else if (it.kind === 'truck') {
      drawFireTruckGlyph(g, cx, cy + 24 * (1 - tCol * 0.65), mix(20, 15, tCol), it.color, rightA * 0.92, 5);
    } else {
      drawGlowDot(g, cx, cy, 5.5, it.color, {a: rightA * 0.85, glow: 6});
    }
  }

  // Highlight collapsed singularities at both poles
  if (tCol > 0.3) {
    const singA = rightA * ease((tCol - 0.3) / 0.7);
    drawRing(g, bwX, axisY, 24, P.gloss, {st: 2.6, a: singA, glow: 8});
    drawRing(g, colX, axisY, 24, P.coral, {st: 2.6, a: singA, glow: 12});
  }

  const dimWrite = on(b, 'collapse', 42, 40);
  g.tex(`\\dim(\\text{signal}) = \\textcolor{${P.coral}}{1}`, 1425, 785, 34, 'formula', {
    color: P.white,
    a: rightA * dimWrite,
    write: dimWrite,
    glow: 6 * tUse,
  });
}

// ---------------------------------------------------------------------------
// s09 · Label Diversity vs The Scaling Wall
// ---------------------------------------------------------------------------
function s09(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tInet = on(b, 'imagenet', 42);
  const tTrans = on(b, 'transfer', 42);
  const tWall = on(b, 'wall', 54);
  const tHum = on(b, 'humans', 54);
  const tUnlab = on(b, 'unlabeled', 54);
  const tExp = on(b, 'expensive', 42);

  // Large commanding 2D mathematical scaling plot
  const ax = createAxes2D({
    x0: 215,
    x1: 1715,
    y0: 765,
    y1: 165,
    xRange: [0, 10],
    yRange: [0, 10],
  });

  const xLabels = ['1K', '100K', '10M', '1B'];
  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [2.5, 5.0, 7.5, 10.0],
    yTicks: [2, 4, 6, 8, 10],
    xFmt: v => xLabels[Math.max(0, Math.min(3, Math.round(v / 2.5) - 1))] ?? '',
    yFmt: v => `${v * 10}%`,
    gridAlpha: 0.14,
    axisColor: P.gloss,
    main: true,
  });

  safeText(g, 'Dataset Scale', 965, 835, 25, 'anchor', {color: P.gloss, a: intro * 0.92});
  safeText(g, 'Coverage', 165, 132, 24, 'anchor', {color: P.gloss, a: intro * 0.92});

  // ImageNet 1,000 Classes glowing benchmark marker near lower-left (x = 2.6, y = 2.5)
  const inX = ax.px(2.6);
  const inY = ax.py(2.5);
  const inA = intro * mix(0.4, 1.0, tInet);
  drawRing(g, inX, inY, mix(14, 22, tTrans * (1 - tUnlab * 0.4)), P.gold, {
    st: 2.6,
    a: inA,
    glow: 10,
  });
  drawGlowDot(g, inX, inY, 7.5, P.gold, {a: inA, glow: 12});
  safeText(g, '1,000 Classes', inX - 24, inY - 76, 24, 'anchor', {
    color: P.gold,
    a: inA,
    align: 'right',
  });
  g.tex(`\\textcolor{${P.gold}}{K = 1{,}000}`, inX - 24, inY - 38, 26, 'formula', {
    color: P.gold,
    a: inA,
    align: 'right',
    write: tInet,
  });

  // Coral curve: Human Labels (rises linearly then saturates at the Annotation Bottleneck wall)
  const humanFn = (x: number) => 2.9 * (1 - Math.exp(-0.48 * x)) + 0.14 * x;
  const humT = mix(0.28, 1.0, Math.max(tWall * 0.55, tHum));
  drawCurve2D(g, ax, humanFn, {
    color: P.coral,
    st: 4.0,
    a: intro * mix(0.45, 1.0, tHum),
    t: humT,
    xMax: 5.55,
    glow: 10 * tHum,
    main: true,
  });
  if (tHum > 0.15) {
    const hx = ax.px(5.55);
    const hy = ax.py(humanFn(5.55));
    drawGlowDot(g, hx, hy, 8.5, P.coral, {a: tHum, glow: 14});
    safeText(g, 'Human Labels', hx - 20, hy + 46, 26, 'anchor', {
      color: P.coral,
      a: tHum,
      align: 'right',
    });
  }

  // Glowing vertical coral Scaling Wall / Annotation Bottleneck at x = 5.6
  if (tWall > 0.02) {
    const wx = ax.px(5.6);
    const wTop = mix(ax.y0, ax.y1 + 24, tWall);
    g.gradRect([wx - 8, wTop, 16, ax.y0 - wTop], P.coral, P.orange, {
      dir: 'y',
      line: P.coral,
      st: 1.5,
      a: tWall * 0.24,
      glow: 16 * tWall,
      main: false,
    });
    g.line([wx, ax.y0, wx, wTop], P.coral, 3.4, tWall, false, true, true, 14);
    safeText(g, 'Annotation Bottleneck', wx, wTop - 28, 25, 'anchor', {
      color: P.orange,
      a: tWall,
      weight: 700,
    });
  }

  // Cyan curve: Unlabeled Data sweeping steeply upward past the wall to web scale
  const unlabFn = (x: number) => Math.min(9.7, 0.52 * Math.pow(x, 1.28) + 0.35);
  const unlabT = mix(0.22, 1.0, tUnlab);
  // Translucent shaded area under cyan curve
  if (tUnlab > 0.04) {
    const polyPts: Point[] = [[ax.px(0), ax.y0]];
    const steps = 48;
    const xEnd = mix(0, 9.75, unlabT);
    for (let i = 0; i <= steps; i++) {
      const xv = mix(0, xEnd, i / steps);
      polyPts.push([ax.px(xv), ax.py(unlabFn(xv))]);
    }
    polyPts.push([ax.px(xEnd), ax.y0]);
    g.poly(polyPts, {fill: P.cyan, a: tUnlab * 0.14, fillAlpha: 1, main: false});
  }
  drawCurve2D(g, ax, unlabFn, {
    color: P.cyan,
    st: 4.4,
    a: intro * mix(0.32, 1.0, tUnlab),
    t: unlabT,
    xMax: 9.75,
    glow: 14 * tUnlab,
    main: true,
  });
  if (tUnlab > 0.2) {
    const ux = ax.px(9.65);
    const uy = ax.py(unlabFn(9.65));
    drawGlowDot(g, ux, uy, 9.5, P.cyan, {a: tUnlab, glow: 16});
    safeText(g, 'Unlabeled Data', ax.px(8.05), ax.py(unlabFn(8.05)) - 42, 28, 'anchor', {
      color: P.cyan,
      a: tUnlab,
      align: 'right',
      weight: 700,
    });
  }

  // Top-right clean inequality formula + vertical chasm gap arrow
  if (tUnlab > 0.02) {
    g.tex(`\\textcolor{${P.cyan}}{N_{\\text{unlabeled}}} \\;\\gg\\; \\textcolor{${P.coral}}{N_{\\text{labeled}}}`, 1420, 115, 36, 'formula', {
      color: P.white,
      a: tUnlab,
      write: tUnlab,
    });
  }
  if (tExp > 0.02) {
    const gx = ax.px(7.6);
    const yTop = ax.py(unlabFn(7.6)) + 16;
    const yBot = ax.py(humanFn(5.55)) - 12;
    g.line([gx, yBot, gx, yTop], P.gold, 2.6, tExp, true, false, true, 10);
    safeText(g, 'Web Scale', gx + 20, (yTop + yBot) * 0.5, 24, 'anchor', {
      color: P.gold,
      a: tExp,
      align: 'left',
    });
  }
}

// ---------------------------------------------------------------------------
// s10 · Pivoting Beyond Supervised Labels
// ---------------------------------------------------------------------------
function s10(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tSup = on(b, 'supervised', 42);
  const tThrow = on(b, 'throwAway', 60);
  const tFroz = on(b, 'frozen', 42);
  const tRem = on(b, 'remove', 54);
  const tPool = on(b, 'unlabeled', 54);
  const tEnc = on(b, 'encoder', 48);
  const tSim = on(b, 'similar', 60);
  const tCon = on(b, 'contrastive', 48);

  // === PHASE 1 (0..1650): Supervised Scaffold Sculpting Euclidean Space -> Discarding U & Tags ===
  const scafFade = intro * (1 - tRem);
  if (scafFade > 0.008) {
    // Left input -> center-left frozen encoder block phi_{theta_hat} -> right sculpted Euclidean space
    const encX = 640;
    const encY = 460;
    drawModalityGlyph(g, 'image', 235, encY, 88, P.cyan, scafFade * mix(0.55, 1, tSup), true);
    g.line([285, encY, encX - 154, encY], P.cyan, 2.6, scafFade, true);

    g.gradRect([encX - 148, encY - 68, 296, 136], P.blue, P.cyan, {
      dir: 'x',
      line: P.cyan,
      st: 2.6,
      a: scafFade,
      glow: 10 * tFroz,
      main: true,
    });
    g.tex(`\\phi_{\\hat{\\theta}}(x)`, encX, encY, 38, 'formula', {
      color: P.white,
      a: scafFade,
      write: 1,
    });
    drawPadlockGlyph(g, encX + 112, encY - 38, 15, P.gold, scafFade * tFroz);

    // Arrow from encoder into sculpted Euclidean space on the right
    g.line([encX + 154, encY, 1020, encY], P.cyan, 2.6, scafFade * 0.9, true);

    // Sculpted 3D Euclidean space on the right (persists even after U & tags dissolve!)
    const yawS = -0.46 + 0.16 * ease(b.frame / 1700);
    const camS = makeCam3D({yaw: yawS, pitch: 0.30, dist: 6.2, cx: 1355, cy: 482, scale: 1120});
    drawGrid3D(g, camS, {
      xRange: [-1.45, 1.45],
      yRange: [-1.25, 1.25],
      z: -0.78,
      stepX: 0.58,
      stepY: 0.50,
      color: P.blue,
      borderColor: P.cyan,
      a: scafFade * 0.26,
      borderAlpha: scafFade * 0.65,
      main: true,
    });
    drawAxes3D(g, camS, {
      xRange: [-1.45, 1.45],
      yRange: [-1.25, 1.25],
      zRange: [-0.78, 1.02],
      origin: [0, 0, 0],
      ticks: 4,
      color: P.gloss,
      a: scafFade * 0.68,
      st: 1.8,
      main: true,
    });
    const sculptedClusters: readonly {pts: readonly Vec3[]; color: string}[] = [
      {color: P.cyan, pts: [[-0.72, 0.55, 0.45], [-0.55, 0.42, 0.30], [-0.84, 0.36, 0.52]]},
      {color: P.gold, pts: [[0.78, 0.48, -0.18], [0.62, 0.35, -0.32], [0.90, 0.28, -0.08]]},
      {color: P.coral, pts: [[0.08, -0.72, -0.25], [-0.10, -0.58, -0.40], [0.22, -0.55, -0.12]]},
    ];
    for (const sc of sculptedClusters) {
      for (const p3 of sc.pts) {
        const pr = camS.project(p3);
        if (pr.visible) {
          drawGlowDot(g, pr.x, pr.y, 7.5, sc.color, {a: scafFade * 0.94, glow: 10});
        }
      }
    }
    safeText(g, 'Sculpted Space', 1355, 138, 26, 'anchor', {color: P.lightCyan, a: scafFade * mix(0.45, 1, tFroz)});

    // Temporary classification scaffold U + discrete tags lifting upward & dissolving cleanly
    const uLift = -95 * tThrow;
    const uFade = scafFade * (1 - tThrow);
    if (uFade > 0.008) {
      g.rect([855, 225 + uLift, 132, 92], P.coral, 2.4, uFade, false, true);
      g.tex(`\\textcolor{${P.coral}}{U}`, 921, 271 + uLift, 38, 'formula', {
        color: P.coral,
        a: uFade,
        write: 1,
      });
      g.line([encX + 80, encY - 72, 855, 271 + uLift], P.coral, 2.0, uFade * 0.8, true, false, true);

      const tags = [
        {name: 'Bulldog', dx: 1090, col: P.gold},
        {name: 'Persian Cat', dx: 1295, col: P.cyan},
        {name: 'Fire Truck', dx: 1515, col: P.coral},
      ];
      for (const tg of tags) {
        safeText(g, tg.name, tg.dx, 245 + uLift * 1.2, 23, 'anchor', {
          color: tg.col,
          a: uFade,
        });
      }
    }
  }

  // === PHASE 2 (1650..2697): Dark-Velvet Unlabeled Pool + Luminous Encoder Ring + Golden Attraction Arcs ===
  const poolA = intro * mix(0.0, 1.0, Math.max(tRem * 0.45, tPool));
  if (poolA > 0.008) {
    // Top-left sparse anchor
    safeText(g, 'Unlabeled Pool', 225, 118, 28, 'anchor', {color: P.cyan, a: poolA});

    // Top-center bridging mapping equation
    g.tex(`\\textcolor{${P.cyan}}{\\phi_\\theta} : \\{x_i\\} \\longrightarrow \\mathbb{R}^m`, 960, 118, 38, 'formula', {
      color: P.white,
      a: poolA * tEnc,
      write: tEnc,
      glow: 6 * tCon,
    });

    // Central luminous cyan encoder ring phi_theta
    const ringA = poolA * mix(0.3, 1.0, tEnc);
    drawRing(g, 960, 460, 134, P.cyan, {st: 3.4, a: ringA, glow: 16 * tEnc, main: true});
    drawRing(g, 960, 460, 114, P.lightCyan, {st: 1.6, a: ringA * 0.55, glow: 6, main: false});
    g.tex(`\\textcolor{${P.cyan}}{\\phi_\\theta}`, 960, 460, 52, 'formula', {
      color: P.cyan,
      a: ringA,
      write: 1,
      glow: 12 * tEnc,
    });

    // Unlabeled constellation points + golden semantic attraction arcs
    const pairPositions: Map<number, [Point, Point, string]> = new Map();
    for (let i = 0; i < UNLABELED_POOL.length; i++) {
      const p = UNLABELED_POOL[i];
      if (p.role === 'bg') {
        drawGlowDot(g, p.x, p.y, 4.2, P.gloss, {a: poolA * 0.52, glow: 4, main: true});
        continue;
      }
      // Subtle radial pull between semantic pair members when tSim rises
      const entry = pairPositions.get(p.pairIdx);
      if (!entry) {
        pairPositions.set(p.pairIdx, [[p.x, p.y], [p.x, p.y], p.color]);
      } else {
        entry[1] = [p.x, p.y];
      }
    }

    // Paint pairs and golden attraction Bezier arcs
    for (const [, [pA, pB, col]] of pairPositions) {
      const mx = (pA[0] + pB[0]) * 0.5;
      const my = (pA[1] + pB[1]) * 0.5;
      const ax = mix(pA[0], mx, 0.18 * tSim);
      const ay = mix(pA[1], my, 0.18 * tSim);
      const bx = mix(pB[0], mx, 0.18 * tSim);
      const by = mix(pB[1], my, 0.18 * tSim);

      // Faint coupling line toward central encoder ring
      g.line([mx, my, mix(mx, 960, 0.35), mix(my, 460, 0.35)], P.cyan, 1.2, poolA * tEnc * 0.25, false, false, true);

      // Luminous golden attraction arc between the similar pair
      if (tSim > 0.02) {
        const dx = bx - ax;
        const dy = by - ay;
        const nx = -dy * 0.28;
        const ny = dx * 0.28;
        g.bezier([ax, ay], [mx + nx, my + ny], [mx + nx, my + ny], [bx, by], P.gold, {
          st: 2.8,
          a: poolA * tSim * 0.92,
          t: tSim,
          glow: 12 * tCon,
          main: true,
        });
      }

      drawGlowDot(g, ax, ay, 8.2, col, {a: poolA, glow: 12, main: true});
      drawGlowDot(g, bx, by, 8.2, col, {a: poolA, glow: 12, main: true});
    }

    // Dashed coral repulsion vectors between unrelated opposite pairs
    if (tSim > 0.15) {
      const repA = poolA * ease((tSim - 0.15) / 0.85) * 0.55;
      g.line([515, 225, 1410, 235], P.coral, 1.8, repA, false, false, true, 4);
      g.line([455, 650, 1455, 625], P.coral, 1.8, repA, false, false, true, 4);
    }

    // Bottom bridge label (strictly above y=865)
    safeText(g, 'Contrastive Learning', 960, 822, 32, 'anchor', {
      color: P.gold,
      a: poolA * tCon,
      weight: 700,
    });
  }
}

const scenes: Record<string, Draw> = {
  s01,
  s02,
  s03,
  s04,
  s05,
  s06,
  s07,
  s08,
  s09,
  s10,
};

export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
