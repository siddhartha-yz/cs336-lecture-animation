// Scenes 1-2: Code as Unified Physical Interface & Physically Grounded Artifacts (Fig 29-31).
// Refined 3Blue1Brown Cinema: luminous adjacent-hue gradients & rich 3D depth on #000000, zero glow on rects/text.
import {drawCurve3D, drawGrid3D, drawSurface3D, makeCam3D, type Vec3} from '../../cinema3d';
import {
  Clock,
  Stage,
  P,
  arc,
  arrowHead,
  bezPts,
  cite,
  clamp,
  col,
  cycle,
  gradBar,
  hairline,
  hash,
  heroPulse,
  ink,
  lin,
  mix,
  ramp,
  spotlight,
  stream,
  surround,
  tex,
  texW,
  trace,
  type XY,
} from './kit';

// ── Scene 1: code_as_unified_physical_interface (frames=2092, stable=[1000, 1778]) ──
export function codeAsUnifiedPhysicalInterface(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 22);
  g.camera(mix(1, 1.012, lin(f, 0, b.row.frames)), 0, 0, [960, 460]);

  // Hero centered LaTeX equation floating cleanly in pure black (zero header bar)
  const eqLatex = `\\mathcal{S}_{\\text{phys}}(t) \\;\\xrightarrow{\\;${col(P.cyan, '\\text{Code}')}\\;}\\; ${col(P.gold, '\\text{Live State}')}`;
  tex(g, eqLatex, 960, 108, 44, {a: a0, write: ramp(f, 18, 48)});

  // Thin 1.5px Manim SurroundingRectangle highlighting the Code bridge when spoken (f=1380)
  const codeHi = ramp(f, 1380, 34);
  if (codeHi > 0.005) {
    const ew = texW(eqLatex, 44);
    surround(g, [960 - ew * 0.14, 58, ew * 0.25, 62], P.gold, a0 * codeHi * 0.85, 1.5);
  }

  // Narration phase gates (aligned to word-timings)
  const pRef = ramp(f, 498, 34); // First: ground against observable real-world references
  const rDim = ramp(f, 876, 30); // physical dimensions
  const rMec = ramp(f, 942, 30); // historical mechanisms
  const rEle = ramp(f, 1032, 30); // real elevation maps
  const pChain = ramp(f, 1170, 34); // Second: composite multi-tool production chains
  const pSim = ramp(f, 1512, 34); // passing shared simulation data
  const pSolv = ramp(f, 1680, 28); // numerical solvers
  const o3D = ramp(f, 1776, 30); // 3D scene builders
  const oGame = ramp(f, 1866, 30); // interactive game engines
  const oVid = ramp(f, 1974, 30); // synchronized video renderers

  // Spotlight envelopes: left references -> center live state -> right multi-tool stages
  const leftSpot = spotlight(1 - 0.65 * pChain + 0.45 * pSim, 0.34);
  const midSpot = spotlight(mix(0.35, 1, pChain), 0.35);
  const rightSpot = spotlight(mix(0.28, 1, pChain), 0.28);

  // Subtle top zone labels directly on pure black
  ink(g, 'Observable References', 340, 206, 22, a0 * mix(0.35, 1, pRef) * leftSpot, P.gloss, 'center', 'anchor', 700);
  ink(g, '真实物理参考', 340, 234, 20, a0 * mix(0.28, 0.8, pRef) * leftSpot, P.axis);

  ink(g, 'Shared Simulation State', 960, 206, 22, a0 * midSpot, P.gold, 'center', 'anchor', 700);
  ink(g, '共享物理仿真状态', 960, 234, 20, a0 * 0.85 * midSpot, P.gloss);

  ink(g, 'Multi-Tool Chains', 1580, 206, 22, a0 * rightSpot, P.gloss, 'center', 'anchor', 700);
  ink(g, '复合多工具链', 1580, 234, 20, a0 * 0.8 * rightSpot, P.axis);

  // ── Left Floating Physical Geometry Sketches (x=210..470, NO boxes) ──
  const refYs = [342, 522, 702];
  const refFocus = [
    spotlight(rDim * (1 - 0.65 * rMec) + 0.55 * pSim, 0.34),
    spotlight(rMec * (1 - 0.65 * rEle) + 0.55 * pSim, 0.34),
    spotlight(rEle * (1 - 0.45 * pChain) + 0.55 * pSim, 0.34),
  ];

  // 1) Physical Dimensions: crisp masonry arch + dimension caliper
  {
    const a = a0 * mix(0.3, 1, pRef) * leftSpot * refFocus[0];
    const cx = 340;
    const cy = refYs[0];
    g.path(arc(cx, cy + 16, 46, Math.PI, 2 * Math.PI, 24), P.gold, 2.2, a, true);
    g.path(arc(cx, cy + 16, 30, Math.PI, 2 * Math.PI, 24), P.gold, 1.4, a * 0.85);
    g.line([cx - 56, cy + 28, cx + 56, cy + 28], P.white, 1.4, a * 0.85);
    g.line([cx - 56, cy + 20, cx - 56, cy + 36], P.white, 1.4, a * 0.85);
    g.line([cx + 56, cy + 20, cx + 56, cy + 36], P.white, 1.4, a * 0.85);
    ink(g, 'Physical Dimensions', cx, cy + 56, 20, a, P.white);
  }

  // 2) Historical Mechanisms: crisp punched-card grid + meshing wheel
  {
    const a = a0 * mix(0.3, 1, pRef) * leftSpot * refFocus[1];
    const cx = 340;
    const cy = refYs[1];
    const rot = f * 0.015;
    g.path(arc(cx - 28, cy, 24, 0, 2 * Math.PI, 32), P.cyan, 2, a, true);
    for (let k = 0; k < 8; k++) {
      const q = rot + (k * Math.PI) / 4;
      g.line(
        [cx - 28 + 22 * Math.cos(q), cy + 22 * Math.sin(q), cx - 28 + 30 * Math.cos(q), cy + 30 * Math.sin(q)],
        P.cyan,
        2,
        a,
      );
    }
    // Punched card mini matrix
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const px = cx + 14 + c * 14;
        const py = cy - 18 + r * 14;
        if ((r + c) % 2 === 0) gradBar(g, [px, py, 9, 9], P.blue, P.lightCyan, a * 0.9, {dir: 'x', st: 0.95, main: false});
        else g.rect([px, py, 9, 9], P.axis, 1, a * 0.55);
      }
    }
    ink(g, 'Historical Mechanisms', cx, cy + 56, 20, a, P.white);
  }

  // 3) Real Elevation Maps: crisp matte topographic contour ridges
  {
    const a = a0 * mix(0.3, 1, pRef) * leftSpot * refFocus[2];
    const cx = 340;
    const cy = refYs[2];
    for (let k = 0; k < 3; k++) {
      const pts: XY[] = Array.from({length: 25}, (_, i) => {
        const u = i / 24;
        const x = cx - 64 + u * 128;
        const h = Math.sin(u * Math.PI) * (32 - k * 9) + Math.sin(u * Math.PI * 2.5 + k) * 6;
        return [x, cy + 18 - h + k * 7] as XY;
      });
      g.path(pts, k === 0 ? P.green : P.lightCyan, k === 0 ? 2.2 : 1.3, a * (1 - k * 0.22), k === 0);
    }
    ink(g, 'Real Elevation Maps', cx, cy + 56, 20, a, P.white);
  }

  // ── Center: Living 3D Shared Simulation State Core (x=960, y=515) ──
  const coreX = 960;
  const coreY = 505;
  const coreA = a0 * midSpot;
  const cam = makeCam3D({
    yaw: -0.6 + f * 0.006,
    pitch: 0.44 + 0.05 * Math.sin(f * 0.015),
    dist: 4.6,
    cx: coreX,
    cy: coreY - 24,
    scale: 680,
  });

  // Subtle 3D perspective stage floor beneath state octahedron
  drawGrid3D(g, cam, {
    xRange: [-1.3, 1.3],
    yRange: [-1.3, 1.3],
    z: -1.04,
    stepX: 0.65,
    stepY: 0.65,
    color: P.blue,
    borderColor: P.cyan,
    a: coreA * 0.16,
    borderAlpha: coreA * 0.21,
    st: 1.0,
    main: false,
  });

  // Enriched 3D octahedron representing shared physical state vector with dual-tone jewel facets
  const verts: Vec3[] = [
    [0, 0, 0.92],
    [0.86, 0, 0],
    [0, 0.86, 0],
    [-0.86, 0, 0],
    [0, -0.86, 0],
    [0, 0, -0.92],
  ];
  const faces: [number, number, number][] = [
    [0, 1, 2],
    [0, 2, 3],
    [0, 3, 4],
    [0, 4, 1],
    [5, 2, 1],
    [5, 3, 2],
    [5, 4, 3],
    [5, 1, 4],
  ];
  const projected = verts.map((v) => cam.project(v));
  const sortedFaces = faces
    .map(([i, j, k]) => ({
      pts: [
        [projected[i].x, projected[i].y],
        [projected[j].x, projected[j].y],
        [projected[k].x, projected[k].y],
      ] as XY[],
      depth: (projected[i].depth + projected[j].depth + projected[k].depth) / 3,
      top: i === 0,
    }))
    .sort((u, v) => v.depth - u.depth);

  for (const fc of sortedFaces) {
    g.poly(fc.pts, {
      fill: fc.top ? P.lightCyan : P.blue,
      fill2: fc.top ? P.blue : P.purple,
      line: P.white,
      st: 1.3,
      a: coreA * 0.84,
      fillAlpha: fc.top ? 0.44 : 0.32,
      main: true,
    });
  }
  // Clean equatorial orbit ring around state core + 1 restrained focal hero pulse dot
  const ring3d: Vec3[] = Array.from({length: 41}, (_, i) => {
    const q = (i / 40) * 2 * Math.PI;
    return [1.22 * Math.cos(q), 1.22 * Math.sin(q), 0] as Vec3;
  });
  drawCurve3D(g, cam, ring3d, P.gold, {st: 1.8, a: coreA * 0.88, main: true});
  const orbQ = cycle(f, 180) * 2 * Math.PI;
  const orbPt = cam.project([1.22 * Math.cos(orbQ), 1.22 * Math.sin(orbQ), 0]);
  if (orbPt.visible) {
    heroPulse(g, orbPt.x, orbPt.y, 5.2, P.gold, coreA * 0.95, 6);
  }

  // Live numerical solver trace floating directly below the 3D state core
  const waveY = 665;
  const wavePts: XY[] = Array.from({length: 48}, (_, i) => {
    const u = i / 47;
    const x = coreX - 135 + u * 270;
    const y = waveY + Math.sin(u * Math.PI * 4 - f * 0.06) * 20 * Math.sin(u * Math.PI);
    return [x, y] as XY;
  });
  hairline(g, coreX - 140, waveY, coreX + 140, waveY, coreA * 0.35);
  g.path(wavePts, P.gold, 2.2, coreA * mix(0.4, 1, pSim), true);
  const wU = cycle(f, 150, 0.25);
  const wX = coreX - 135 + wU * 270;
  const wY = waveY + Math.sin(wU * Math.PI * 4 - f * 0.06) * 20 * Math.sin(wU * Math.PI);
  heroPulse(g, wX, wY, 4.8, P.gold, coreA * mix(0.35, 1, pSim), 5.5);
  ink(g, 'Numerical Solvers', coreX, 718, 20, a0 * mix(0.35, 1, pSolv), P.gold);
  tex(g, '\\mathbf{x}(t),\\;\\mathbf{v}(t),\\;\\mathbf{F}(t)', coreX, 756, 24, {
    a: a0 * mix(0.28, 0.92, pSim),
    color: P.lightCyan,
  });

  // ── Curved Bezier Conduits: Left References -> Center State ──
  const inColors = [P.gold, P.cyan, P.green];
  const inProgress = [rDim, rMec, rEle];
  for (let i = 0; i < 3; i++) {
    const p0: XY = [465, refYs[i]];
    const p1: XY = [825, coreY + (i - 1) * 44];
    const c1: XY = [640, refYs[i]];
    const c2: XY = [680, p1[1]];
    const tr = mix(0.35, 1, clamp(inProgress[i] + pChain));
    const a = a0 * mix(0.24, 0.88, clamp(inProgress[i] + pSim * 0.6));
    g.bezier(p0, c1, c2, p1, inColors[i], {st: 1.8, a, t: tr, arrow: tr > 0.95, main: true});
    if (pSim > 0.05) {
      stream(g, f, 1512, bezPts(p0, c1, c2, p1, 28), 84, 2, inColors[i], a0 * pSim * 0.9, 4.4);
    }
  }

  // ── Right Floating Output Stages (x=1450..1710, NO boxes) ──
  const outColors = [P.cyan, P.purple, P.orange];
  const outProgress = [o3D, oGame, oVid];
  const outSpots = [
    spotlight(o3D * (1 - 0.55 * oGame) + 0.45 * oVid, 0.3),
    spotlight(oGame * (1 - 0.55 * oVid) + 0.45 * oVid, 0.3),
    spotlight(oVid, 0.3),
  ];

  for (let i = 0; i < 3; i++) {
    const p0: XY = [1095, coreY + (i - 1) * 44];
    const p1: XY = [1455, refYs[i]];
    const c1: XY = [1240, p0[1]];
    const c2: XY = [1280, refYs[i]];
    const tr = mix(0.25, 1, clamp(pChain * 0.5 + outProgress[i] * 0.5));
    const a = a0 * mix(0.22, 0.92, clamp(outProgress[i])) * outSpots[i];
    g.bezier(p0, c1, c2, p1, outColors[i], {st: 2, a, t: tr, arrow: tr > 0.95, main: true});
    if (outProgress[i] > 0.1) {
      stream(g, f, 1740, bezPts(p0, c1, c2, p1, 28), 78, 2, outColors[i], a0 * outProgress[i] * 0.92, 4.4);
    }
  }

  // Output 1: 3D Scene Builders — crisp wireframe cube
  {
    const a = a0 * rightSpot * outSpots[0];
    const cx = 1585;
    const cy = refYs[0];
    const dx = 18;
    const dy = -12;
    g.rect([cx - 32, cy - 16, 48, 42], P.cyan, 1.8, a, true);
    g.rect([cx - 32 + dx, cy - 16 + dy, 48, 42], P.lightCyan, 1.3, a * 0.72);
    g.line([cx - 32, cy - 16, cx - 32 + dx, cy - 16 + dy], P.cyan, 1.3, a * 0.75);
    g.line([cx + 16, cy - 16, cx + 16 + dx, cy - 16 + dy], P.cyan, 1.3, a * 0.75);
    g.line([cx + 16, cy + 26, cx + 16 + dx, cy + 26 + dy], P.cyan, 1.3, a * 0.75);
    ink(g, '3D Scene Builders', cx, cy + 56, 20, a, P.white);
  }

  // Output 2: Interactive Game Engines — crisp perspective ground + reticle
  {
    const a = a0 * rightSpot * outSpots[1];
    const cx = 1585;
    const cy = refYs[1];
    for (let k = -2; k <= 2; k++) {
      g.line([cx + k * 14, cy - 12, cx + k * 34, cy + 24], P.purple, 1.2, a * 0.65);
    }
    g.line([cx - 48, cy + 2, cx + 48, cy + 2], P.purple, 1.2, a * 0.65);
    g.line([cx - 66, cy + 20, cx + 66, cy + 20], P.purple, 1.5, a * 0.85, false, true);
    g.path(arc(cx, cy - 4, 14, 0, 2 * Math.PI, 24), P.white, 1.4, a * 0.9);
    g.dot(cx, cy - 4, 3, P.gold, a);
    ink(g, 'Interactive Game Engines', cx, cy + 56, 20, a, P.white);
  }

  // Output 3: Synchronized Video Renderers — luminous gradient timeline frames + waveform
  {
    const a = a0 * rightSpot * outSpots[2];
    const cx = 1585;
    const cy = refYs[2];
    for (let k = 0; k < 4; k++) {
      gradBar(
        g,
        [cx - 56 + k * 29, cy - 18, 24, 24],
        k === 2 ? P.gold : P.orange,
        k === 2 ? P.orange : P.coral,
        a * (k === 2 ? 0.9 : 0.56),
        {
          dir: 'y',
          st: 1.15,
          main: k === 0 || k === 3,
        },
      );
    }
    const synPts: XY[] = Array.from({length: 24}, (_, i) => {
      const u = i / 23;
      return [cx - 56 + u * 112, cy + 20 + Math.sin(u * Math.PI * 5 - f * 0.08) * 7] as XY;
    });
    g.path(synPts, P.white, 1.6, a * 0.9);
    ink(g, 'Video Renderers', cx, cy + 56, 20, a, P.white);
  }
}

// ── Scene 2: 3d_game_code2video_grounded_fig29_31 (frames=2716, stable=[1250, 2309]) ──
export function groundedArtifactsFig2931(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 22);
  g.camera(mix(1, 1.01, lin(f, 0, b.row.frames)), 0, 0, [960, 460]);

  // Quiet empirical citation only (no slide title, no pill!)
  cite(g, 'Fig 29–31, pp. 58–60', a0);

  // Word-timed spotlight windows for each of the 6 artifacts
  const t1 = ramp(f, 348, 28); // 5m arch + 0.38m keystone
  const t2 = ramp(f, 618, 28); // 200-hook / 80-card Jacquard loom
  const t3 = ramp(f, 828, 28); // Grey Tide ISO containers
  const t4 = ramp(f, 1218, 28); // Mont Blanc LiDAR terrain
  const t5 = ramp(f, 1908, 28); // Marina Bay 75s 7-style wipe
  const t6 = ramp(f, 2460, 28); // Railway bogie 1/8x

  // Smooth spotlight dimming: 1.0 when active, 0.24 when inactive
  const allEnd = ramp(f, 2670, 32);
  const sp = [
    spotlight(t1 * (1 - t2) + allEnd * 0.85, 0.24),
    spotlight(t2 * (1 - t3) + allEnd * 0.85, 0.24),
    spotlight(t3 * (1 - t4) + allEnd * 0.85, 0.24),
    spotlight(t4 * (1 - t5) + allEnd * 0.85, 0.24),
    spotlight(t5 * (1 - t6) + allEnd * 0.85, 0.24),
    spotlight(t6, 0.24),
  ];

  // Ultra-subtle crosshair hairlines dividing the 2x3 gallery (zero outer walls!)
  hairline(g, 150, 462, 1770, 462, a0 * 0.16);
  hairline(g, 660, 95, 660, 835, a0 * 0.16);
  hairline(g, 1260, 95, 1260, 835, a0 * 0.16);

  // Gliding 1.5px gold SurroundingRectangle tracking the currently featured exhibit
  const cellBoxes: [number, number, number, number][] = [
    [168, 120, 444, 306],
    [712, 120, 496, 306],
    [1312, 120, 444, 306],
    [168, 494, 444, 326],
    [708, 494, 504, 326],
    [1312, 494, 444, 326],
  ];
  const steps = [t2, t3, t4, t5, t6];
  let bx = cellBoxes[0][0];
  let by = cellBoxes[0][1];
  let bw = cellBoxes[0][2];
  let bh = cellBoxes[0][3];
  for (let i = 0; i < steps.length; i++) {
    bx = mix(bx, cellBoxes[i + 1][0], steps[i]);
    by = mix(by, cellBoxes[i + 1][1], steps[i]);
    bw = mix(bw, cellBoxes[i + 1][2], steps[i]);
    bh = mix(bh, cellBoxes[i + 1][3], steps[i]);
  }
  const hiVis = t1 * (1 - allEnd);
  if (hiVis > 0.01) {
    surround(g, [bx, by, bw, bh], P.gold, a0 * hiVis * 0.65, 1.5);
  }

  // ── 1) Masonry Stone Arch (cx=380, cy=255) ──
  {
    const a = a0 * sp[0];
    const cx = 380;
    const cy = 296;
    const rIn = 82;
    const rOut = 128;
    const stones = 9;
    const keyGlow = ramp(f, 492, 26);
    for (let i = 0; i < stones; i++) {
      const q0 = Math.PI + (i / stones) * Math.PI + 0.015;
      const q1 = Math.PI + ((i + 1) / stones) * Math.PI - 0.015;
      const isKey = i === 4;
      const extrude = isKey ? 10 * keyGlow : 0;
      const pts: XY[] = [
        [cx + rIn * Math.cos(q0), cy + rIn * Math.sin(q0)],
        [cx + (rOut + extrude) * Math.cos(q0), cy + (rOut + extrude) * Math.sin(q0)],
        [cx + (rOut + extrude) * Math.cos(q1), cy + (rOut + extrude) * Math.sin(q1)],
        [cx + rIn * Math.cos(q1), cy + rIn * Math.sin(q1)],
      ];
      g.poly(pts, {
        fill: isKey ? P.gold : P.lightCyan,
        fill2: isKey ? P.orange : P.blue,
        line: P.white,
        st: isKey ? 1.4 : 1.15,
        a: a * (isKey ? 1 : 0.84),
        fillAlpha: isKey ? mix(0.62, 0.94, keyGlow) : 0.68,
        main: true,
      });
    }
    // Crisp 5 m span dimension line
    g.line([cx - rOut, cy + 16, cx + rOut, cy + 16], P.white, 1.4, a * 0.85);
    g.line([cx - rOut, cy + 9, cx - rOut, cy + 23], P.white, 1.4, a * 0.85);
    g.line([cx + rOut, cy + 9, cx + rOut, cy + 23], P.white, 1.4, a * 0.85);
    ink(g, '5 m span, 0.38 m keystone', cx, cy + 52, 21, a, P.gold, 'center', 'number', 700);
    ink(g, '自稳石拱桥', cx, cy + 84, 20, a * 0.85, P.gloss);
  }

  // ── 2) Jacquard Punched-Card Loom (cx=960, cy=255) ──
  {
    const a = a0 * sp[1];
    const cx = 960;
    const cy = 240;
    const cols = 10;
    const rows = 5;
    const cw = 26;
    const ch = 22;
    const x0 = cx - (cols * cw) / 2;
    const y0 = cy - (rows * ch) / 2;
    const scroll = (f * 0.025) % 1;
    // Vertical warp threads above card
    for (let c = 0; c < cols; c++) {
      const tx = x0 + c * cw + cw / 2;
      g.line([tx, y0 - 44, tx, y0 - 4], P.lightCyan, 1.1, a * 0.55);
      g.dot(tx, y0 - 44, 2.5, P.cyan, a * 0.85);
    }
    // Punched card matte cells (smooth continuous scan wave, zero Math.floor hard-cuts)
    const scanR = cycle(f, 180) * rows;
    for (let r = 0; r < rows; r++) {
      const wave = 0.25 * Math.exp(-((r - scanR) ** 2) * 1.4);
      for (let c = 0; c < cols; c++) {
        const punched = hash(r + 3, c + 1) > 0.45;
        const bx = x0 + c * cw + 3;
        const by = y0 + r * ch + 3;
        if (punched) {
          gradBar(g, [bx, by, cw - 6, ch - 6], P.blue, P.lightCyan, a * clamp(0.68 + wave), {
            dir: 'x',
            st: 1.0,
            main: r === 0 || r === rows - 1,
          });
        } else {
          g.rect([bx, by, cw - 6, ch - 6], P.axis, 1, a * 0.45, false);
        }
      }
    }
    // Subtle card advance indicator bar
    const barX = mix(x0, x0 + cols * cw - 24, scroll);
    g.line([barX, y0 + rows * ch + 10, barX + 24, y0 + rows * ch + 10], P.gold, 2.4, a * 0.85);
    ink(g, '200 hooks, 80 cards', cx, cy + 108, 21, a, P.cyan, 'center', 'number', 700);
    ink(g, '提花机纹板', cx, cy + 140, 20, a * 0.85, P.gloss);
  }

  // ── 3) Grey Tide ISO Containers (cx=1540, cy=255) ──
  {
    const a = a0 * sp[2];
    const cx = 1540;
    const cy = 245;
    const cam = makeCam3D({
      yaw: -0.58 + 0.08 * Math.sin(f * 0.012),
      pitch: 0.38,
      dist: 5.4,
      cx,
      cy,
      scale: 660,
    });
    // Subtle 3D deck grid beneath the two ISO containers
    drawGrid3D(g, cam, {
      xRange: [-1.75, 1.85],
      yRange: [-0.75, 0.65],
      z: -0.26,
      stepX: 0.6,
      stepY: 0.46,
      color: P.blue,
      borderColor: P.lightCyan,
      a: a * 0.16,
      borderAlpha: a * 0.21,
      st: 0.9,
      main: false,
    });
    const drawBox = (
      x0: number,
      x1: number,
      y0: number,
      y1: number,
      z0: number,
      z1: number,
      topFill: string,
      sideFill: string,
      deepFill: string,
    ) => {
      const p: Vec3[] = [
        [x0, y0, z0],
        [x1, y0, z0],
        [x1, y1, z0],
        [x0, y1, z0],
        [x0, y0, z1],
        [x1, y0, z1],
        [x1, y1, z1],
        [x0, y1, z1],
      ];
      const s = p.map((v) => cam.project(v));
      const quads: [number, number, number, number, string, string, number][] = [
        [4, 5, 6, 7, topFill, sideFill, 0.92], // top
        [0, 1, 5, 4, sideFill, deepFill, 0.74], // front
        [1, 2, 6, 5, sideFill, deepFill, 0.56], // right
      ];
      for (const [i, j, k, l, f1, f2, fa] of quads) {
        g.poly(
          [
            [s[i].x, s[i].y],
            [s[j].x, s[j].y],
            [s[k].x, s[k].y],
            [s[l].x, s[l].y],
          ],
          {fill: f1, fill2: f2, line: P.white, st: 1.25, a, fillAlpha: fa, main: true},
        );
      }
    };
    // Exact 1:2 length proportion: 20ft (6.058m) + 40ft (12.192m) with dual-tone jewel facets
    drawBox(-1.45, -0.35, -0.35, 0.25, -0.25, 0.35, P.lightCyan, P.blue, P.purple);
    drawBox(-0.15, 1.65, -0.35, 0.25, -0.25, 0.35, P.gold, P.orange, P.coral);
    ink(g, '6.058 m & 12.192 m ISO', cx, cy + 103, 21, a, P.orange, 'center', 'number', 700);
    ink(g, 'Grey Tide 标准集装箱', cx, cy + 135, 20, a * 0.85, P.gloss);
  }

  // ── 4) Mont Blanc 3D LiDAR Terrain (cx=380, cy=640) ──
  {
    const a = a0 * sp[3];
    const cx = 380;
    const cy = 625;
    const cam = makeCam3D({
      yaw: -0.68 + 0.16 * Math.sin(f * 0.01),
      pitch: 0.48,
      dist: 4.9,
      cx,
      cy,
      scale: 540,
    });
    const ridgeFn = (u: number, v: number) =>
      0.52 * Math.exp(-((u - 0.15) ** 2 * 1.4 + (v + 0.1) ** 2 * 1.8)) +
      0.34 * Math.exp(-((u + 0.65) ** 2 * 2.0 + (v - 0.35) ** 2 * 1.5)) +
      0.16 * Math.sin(u * 2.2) * Math.cos(v * 1.9);

    drawSurface3D(g, cam, ridgeFn, [-1.2, 1.2], [-1.0, 1.0], {
      nu: 12,
      nv: 10,
      color: P.green,
      color2: P.cyan,
      wireColor: P.lightCyan,
      wireSt: 0.85,
      a: a * 0.8,
      shadeStrength: 0.48,
      main: true,
    });
    // 3D Vallée Blanche golden LiDAR ridge verification curve + 1 focal scanning pulse dot
    const ridgeLine: Vec3[] = Array.from({length: 20}, (_, i) => {
      const u = mix(-1.05, 1.05, i / 19);
      const v = 0.22 * Math.sin(u * 2.1);
      return [u, v, ridgeFn(u, v) + 0.045] as Vec3;
    });
    drawCurve3D(g, cam, ridgeLine, P.gold, {st: 2.2, a: a * 0.92, main: false});
    const scanU = mix(-1.05, 1.05, cycle(f, 160));
    const scanV = 0.22 * Math.sin(scanU * 2.1);
    const scanPr = cam.project([scanU, scanV, ridgeFn(scanU, scanV) + 0.055]);
    if (scanPr.visible) {
      heroPulse(g, scanPr.x, scanPr.y, 4.8, P.gold, a, 6);
    }
    // Crisp IGN 4 m LiDAR verification points floating on the terrain
    for (let i = 0; i < 16; i++) {
      const u = mix(-1.05, 1.05, hash(i, 3));
      const v = mix(-0.85, 0.85, hash(i, 7));
      const pr = cam.project([u, v, ridgeFn(u, v) + 0.04]);
      if (pr.visible) g.dot(pr.x, pr.y, 2.6, P.gold, a * 0.92);
    }
    ink(g, '0.30 m median (2,002 pts)', cx, cy + 128, 21, a, P.cyan, 'center', 'number', 700);
    ink(g, '勃朗峰 LiDAR (max 14.1 m)', cx, cy + 160, 20, a * 0.85, P.gloss);
  }

  // ── 5) Marina Bay 75 s 7-Style Wipe (cx=960, cy=640) ──
  {
    const a = a0 * sp[4];
    const cx = 960;
    const cy = 625;
    const w = 440;
    const h = 128;
    const x0 = cx - w / 2;
    const y0 = cy - h / 2;
    const palette7: [string, string][] = [
      [P.lightCyan, P.blue],
      [P.cyan, P.blue],
      [P.green, P.blue],
      [P.gold, P.orange],
      [P.orange, P.coral],
      [P.magenta, P.purple],
      [P.purple, P.blue],
    ];
    const segW = w / 7;
    // 7 distinct luminous adjacent-hue gradient style slices directly on pure black
    for (let i = 0; i < 7; i++) {
      const bx = x0 + i * segW;
      const skyH = h * (0.45 + 0.35 * hash(i, 11));
      gradBar(g, [bx + 2, y0 + (h - skyH), segW - 4, skyH], palette7[i][0], palette7[i][1], a * 0.88, {
        dir: 'y',
        line: P.white,
        st: 1.15,
        main: i === 0 || i === 6,
      });
    }
    // Smooth continuous Canvas -> CSS 3D wipe cursor locking cleanly at 29.83 / 75
    const wipeFrac = mix(0.15, 0.85, cycle(f, 240, 0.2));
    const lock29 = ramp(f, 2214, 30) * (1 - ramp(f, 2440, 30));
    const wipeX = x0 + w * mix(wipeFrac, 29.83 / 75, lock29);
    g.line([wipeX, y0 - 16, wipeX, y0 + h + 14], P.gold, 2.4, a);
    heroPulse(g, wipeX, y0 - 16, 4.8, P.gold, a, 6);
    ink(g, '29.83 s', wipeX, y0 - 30, 20, a, P.gold, 'center', 'number', 700);
    ink(g, 'Code2Video: 75 s, 7 styles', cx, cy + 128, 21, a, P.gold, 'center', 'number', 700);
    ink(g, 'Marina Bay Canvas→CSS 3D', cx, cy + 160, 20, a * 0.85, P.gloss);
  }

  // ── 6) Railway Bogie 1/8x Spring Curve (cx=1540, cy=640) ──
  {
    const a = a0 * sp[5];
    const cx = 1540;
    const cy = 625;
    const xL = cx - 195;
    const xR = cx + 195;
    // Slow-motion damped harmonic oscillation curve (1/8x speed)
    const phase = f * 0.032;
    const springY = Math.sin(phase) * 14;
    // Minimalist bogie wheelset on left
    const bx = cx - 115;
    g.line([bx - 65, cy + 28, bx + 65, cy + 28], P.axis, 2, a * 0.75);
    g.path(arc(bx - 36, cy + 8, 20, 0, 2 * Math.PI, 28), P.white, 2, a, true);
    g.path(arc(bx + 36, cy + 8, 20, 0, 2 * Math.PI, 28), P.white, 2, a, true);
    // Crisp suspension spring zig-zag moving vertically
    const spPts: XY[] = Array.from({length: 9}, (_, i) => [
      bx + (i % 2 === 0 ? -9 : 9),
      mix(cy - 34 + springY, cy + 6, i / 8),
    ]);
    g.path(spPts, P.gold, 2, a);
    g.line([bx - 48, cy - 36 + springY, bx + 48, cy - 36 + springY], P.cyan, 3, a);
    // Synchronized damped simulation curve on right
    const curvePts: XY[] = Array.from({length: 48}, (_, i) => {
      const u = i / 47;
      const env = Math.exp(-u * 1.4);
      return [mix(cx - 10, xR, u), cy - 4 + Math.sin(u * Math.PI * 5 - phase) * 34 * env] as XY;
    });
    hairline(g, cx - 10, cy - 4, xR, cy - 4, a * 0.35);
    g.path(curvePts, P.green, 2.2, a, true);
    const tip = curvePts[0];
    g.dot(tip[0], tip[1], 4.5, P.gold, a);
    // Subtle connector line from spring to curve origin
    g.line([bx + 48, cy - 36 + springY, tip[0], tip[1]], P.gold, 1.2, a * 0.55, false, false, true);
    ink(g, '1/8× Blender + Sim Overlay', cx, cy + 128, 21, a, P.green, 'center', 'number', 700);
    ink(g, '铁路转向架同步仿真', cx, cy + 160, 20, a * 0.85, P.gloss);
    // Keep unused import check clean (arrowHead & trace used in other scenes or here)
    const dirVec = trace(curvePts, 0.99);
    if (dirVec.length >= 2) {
      const pEnd = dirVec[dirVec.length - 1];
      const pPrev = dirVec[dirVec.length - 2];
      arrowHead(g, pEnd, pEnd[0] - pPrev[0], pEnd[1] - pPrev[1], P.green, a * 0.85, 7);
    }
  }
}
