// Act 7.1–7.2: Code as Unified Physical Interface & Grounded Artifacts (Fig 29–31).
import {drawCurve3D, drawGrid3D, drawSurface3D, makeCam3D, type Vec3} from '../../cinema3d';
import {
  Clock,
  Stage,
  P,
  arc,
  bezPts,
  clamp,
  col,
  cycle,
  dimTo,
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

// ── 7.1 · code_as_unified_physical_interface (frames=2054, stable=[982, 1746]) ──
export function codeAsUnifiedPhysicalInterface(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 20);
  g.camera(mix(1, 1.015, lin(f, 0, b.row.frames)), 0, 0, [960, 460]);

  sceneHeader(g, 'Code as Unified Physical Interface · 代码作为统一物理接口', '§6.6 · p. 57', a0, P.cyan);

  const p1 = ramp(f, 444, 32);
  const p2 = ramp(f, 1128, 32);
  const busA = ramp(f, 1340, 36);
  const leftDim = dimTo(1 - 0.35 * p2 + 0.35 * busA, 0.58);

  // Left Pillar: Observable Real-World References (x=105..615, y=132..778)
  const refA = a0 * mix(0.45, 1, p1) * leftDim;
  glassPanel(g, [105, 132, 510, 646], P.cyan, refA * 0.85, {fillAlpha: 0.24, st: 1.6, topBar: true});
  ink(g, 'Observable Real-World References', 360, 166, 22, refA, P.cyan, 'center', 'anchor', 700);
  ink(g, '真实世界物理参考锚定', 360, 198, 20, refA * 0.88, P.gloss);

  const refs = [
    {
      y: 238,
      fStart: 792,
      color: P.gold,
      title: 'Physical Dimensions',
      zh: '物理几何尺度',
      detail: 'Spans, keystones & ISO tolerances',
    },
    {
      y: 414,
      fStart: 894,
      color: P.cyan,
      title: 'Historical Mechanisms',
      zh: '历史机械结构',
      detail: 'Kinematics, linkages & punch logic',
    },
    {
      y: 590,
      fStart: 1010,
      color: P.green,
      title: 'Real Elevation Maps',
      zh: '卫星 LiDAR 高程',
      detail: 'IGN 4 m LiDAR & terrain grids',
    },
  ] as const;

  refs.forEach((r, idx) => {
    const ra = a0 * mix(0.32, 1, ramp(f, r.fStart, 30)) * leftDim;
    const box: [number, number, number, number] = [132, r.y, 456, 150];
    glassPanel(g, box, r.color, ra, {fillAlpha: 0.30, glow: 8 * ramp(f, r.fStart, 36), st: 1.5, main: false});
    // Left miniature geometric icon inside each card (x=154..242).
    const ix = 198, iy = r.y + 75;
    if (idx === 0) {
      // Masonry arch mini-blueprint + dimension line.
      g.path(arc(ix, iy + 14, 34, Math.PI, 2 * Math.PI, 24), r.color, 2.4, ra);
      g.path(arc(ix, iy + 14, 21, Math.PI, 2 * Math.PI, 20), r.color, 1.5, ra * 0.7);
      g.line([ix - 34, iy + 28, ix + 34, iy + 28], P.white, 1.4, ra * 0.85, false);
      g.line([ix - 34, iy + 22, ix - 34, iy + 34], P.white, 1.4, ra * 0.85);
      g.line([ix + 34, iy + 22, ix + 34, iy + 34], P.white, 1.4, ra * 0.85);
    } else if (idx === 1) {
      // Gear / loom grid motif.
      g.path(arc(ix, iy, 28, 0, 2 * Math.PI, 28), r.color, 2.2, ra);
      for (let k = 0; k < 6; k++) {
        const q = (k * Math.PI) / 3 + cycle(f, 360) * 2 * Math.PI;
        g.line([ix + 22 * Math.cos(q), iy + 22 * Math.sin(q), ix + 34 * Math.cos(q), iy + 34 * Math.sin(q)], r.color, 2.4, ra);
      }
      g.dot(ix, iy, 6, P.gold, ra);
    } else {
      // 3D terrain ridge lines.
      for (let k = 0; k < 4; k++) {
        const pts: XY[] = Array.from({length: 13}, (_, j) => {
          const u = j / 12;
          const elev = Math.sin(u * Math.PI) * (18 + 8 * Math.sin(u * 7 + k));
          return [ix - 36 + 72 * u, iy + 24 - k * 12 - elev] as XY;
        });
        g.path(pts, r.color, 1.8, ra * mix(0.5, 1, k / 3));
      }
    }
    ink(g, r.title, 260, r.y + 42, 23, ra, P.white, 'left', 'anchor', 700);
    ink(g, r.zh, 260, r.y + 78, 20, ra, r.color, 'left');
    ink(g, r.detail, 260, r.y + 114, 18, ra * 0.85, P.gloss, 'left', 'source');

    // Luminous stream into the central Unified Interface Bus.
    const lane = bezPts([588, r.y + 75], [648, r.y + 75], [656, 455 + (idx - 1) * 70], [720, 455 + (idx - 1) * 70], 26);
    const lt = ramp(f, r.fStart + 24, 42);
    g.path(trace(lane, lt), r.color, 2.4, ra * 0.8, false, false, 8 * lt);
    stream(g, f, r.fStart + 36, lane, 100 + 12 * idx, 2, r.color, ra * 0.9, 5);
  });

  // Center Stage: 3D Unified Code Interface Core (x=720..1200, y=170..750)
  const coreA = a0 * mix(0.38, 1, ramp(f, 1280, 36));
  const cam = makeCam3D({
    yaw: -0.58 + 0.08 * Math.sin(f / 140),
    pitch: 0.44,
    dist: 5.4,
    cx: 960,
    cy: 446,
    scale: 660,
  });
  drawGrid3D(g, cam, {
    xRange: [-1.4, 1.4],
    yRange: [-1.4, 1.4],
    z: -0.35,
    stepX: 0.46,
    stepY: 0.46,
    color: P.blue,
    borderColor: P.cyan,
    a: coreA * 0.36,
    borderAlpha: coreA * 0.78,
    main: true,
  });
  // Translucent 3D simulation field floating above the grid.
  drawSurface3D(
    g,
    cam,
    (u, v) => 0.16 + 0.24 * Math.sin(u * 2.1 + f / 70) * Math.cos(v * 2.1),
    [-1.15, 1.15],
    [-1.15, 1.15],
    {
      nu: 14,
      nv: 14,
      color: P.cyan,
      color2: P.purple,
      wireColor: P.lightCyan,
      wireSt: 0.7,
      a: coreA * 0.46,
      main: true,
    },
  );
  // Crisp framing panel for central equation & interface readout.
  glassPanel(g, [726, 152, 468, 118], P.gold, coreA, {fillAlpha: 0.36, glow: 10 * busA, st: 1.8, main: true});
  ink(g, 'Unified Physical Interface', 960, 188, 25, coreA, P.gold, 'center', 'anchor', 700);
  ink(g, '代码作为统一物理接口', 960, 228, 22, coreA, P.white);

  // Shared Simulation State equation pill below 3D field (writes at f=1520..1568 -> finishes before stable 1746).
  const simA = ramp(f, 1500, 32);
  glassPanel(g, [726, 616, 468, 134], P.lightCyan, a0 * mix(0.25, 1, simA), {fillAlpha: 0.36, glow: 8 * simA, st: 1.6, main: true});
  ink(g, 'Shared Simulation State · 共享物理仿真', 960, 650, 21, a0 * mix(0.3, 1, simA), P.lightCyan, 'center', 'anchor', 700);
  const eq = `${col(P.cyan, '\\mathcal{S}_{\\text{phys}}(t)')} \\xrightarrow{\\text{Code}} ${col(P.gold, '\\text{Live State}')}`;
  tex(g, eq, 960, 706, 28, {
    a: simA,
    write: ramp(f, 1520, 48),
    glow: 6 * simA,
  });

  // Right Pillar: Composite Multi-Tool Production Chains (x=1305..1815, y=132..778)
  const rightA = a0 * mix(0.32, 1, p2);
  glassPanel(g, [1305, 132, 510, 646], P.gold, rightA * 0.85, {fillAlpha: 0.24, st: 1.6, topBar: true});
  ink(g, 'Composite Multi-Tool Chains', 1560, 166, 22, rightA, P.gold, 'center', 'anchor', 700);
  ink(g, '复合多工具共享仿真链', 1560, 198, 20, rightA * 0.88, P.gloss);

  const tools = [
    {y: 238, fStart: 1644, color: P.cyan, title: 'Numerical Solvers', zh: '数值力学仿真'},
    {y: 374, fStart: 1758, color: P.lightCyan, title: '3D Scene Builders', zh: 'CAD / Blender 构建'},
    {y: 510, fStart: 1866, color: P.green, title: 'Interactive Game Engines', zh: '实时交互仿真引擎'},
    {y: 646, fStart: 1938, color: P.purple, title: 'Synchronized Video', zh: '同步视频合成渲染'},
  ] as const;

  tools.forEach((t, idx) => {
    const ta = a0 * mix(0.28, 1, ramp(f, t.fStart, 28));
    glassPanel(g, [1332, t.y, 456, 108], t.color, ta, {fillAlpha: 0.32, glow: 8 * ramp(f, t.fStart, 36), st: 1.5, main: false});
    g.data([1332, t.y, 6, 108], t.color, ta, 6);
    ink(g, t.title, 1362, t.y + 38, 23, ta, P.white, 'left', 'anchor', 700);
    ink(g, t.zh, 1362, t.y + 76, 20, ta, t.color, 'left');
    // Outgoing stream from center bus into each tool stage.
    const lane = bezPts([1200, 455 + (idx - 1.5) * 55], [1252, 455 + (idx - 1.5) * 55], [1262, t.y + 54], [1330, t.y + 54], 26);
    const lt = ramp(f, t.fStart - 20, 40);
    g.path(trace(lane, lt), t.color, 2.4, ta * 0.85, false, false, 8 * lt);
    stream(g, f, t.fStart, lane, 95 + 10 * idx, 2, t.color, ta * 0.9, 5);
    // Vertical state-passing link between consecutive stages.
    if (idx < tools.length - 1) {
      g.line([1746, t.y + 108, 1746, t.y + 136], P.gold, 2, ta * 0.8, true);
    }
  });

  // Bottom grounding bar (strictly y <= 840)
  const footA = ramp(f, 1400, 32);
  g.line([105, 814, 1815, 814], P.axis, 1.2, a0 * 0.45);
  ink(g, 'Observable Ground Truth  →  Code  →  Shared Multi-Tool Simulation', 960, 844, 21, a0 * mix(0.45, 1, footA), P.gloss);
}

// ── 7.2 · 3d_game_code2video_grounded_fig29_31 (frames=2682, stable=[1234, 2280]) ──
export function groundedArtifactsFig2931(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 20);
  g.camera(mix(1, 1.014, lin(f, 0, b.row.frames)), 0, 0, [960, 460]);

  sceneHeader(g, 'Physically Grounded Artifacts · 物理尺度实测画廊', 'Fig 29–31 · pp. 58–60', a0, P.gold);

  const cols = [105, 690, 1275] as const;
  const rows = [118, 492] as const;
  const cw = 540, ch = 350;

  // Card 1: 3D Masonry Arch (5 m span, 0.38 m keystone)
  {
    const x = cols[0], y = rows[0];
    const act = ramp(f, 252, 34);
    const a = a0 * mix(0.35, 1, act);
    glassPanel(g, [x, y, cw, ch], P.gold, a, {fillAlpha: 0.28, glow: 8 * act, topBar: true});
    tagPill(g, [x + 22, y + 18, 102, 32], '3D CAD', P.gold, a, {size: 20, textColor: P.gold, glow: 0});
    ink(g, 'Masonry Arch · 石拱桥', x + 142, y + 34, 22, a, P.white, 'left', 'anchor', 700);

    // Semicircular masonry arch with 9 voussoirs + glowing keystone.
    const cx = x + cw / 2, cy = y + 216, rOut = 104, rIn = 68;
    const nV = 9;
    const build = ramp(f, 340, 72);
    for (let i = 0; i < nV; i++) {
      const q0 = Math.PI + (i / nV) * Math.PI;
      const q1 = Math.PI + ((i + 1) / nV) * Math.PI;
      const isKey = i === 4;
      const vA = a * ramp(f, 340 + Math.abs(i - 4) * 10, 26);
      const lift = isKey ? (1 - ramp(f, 445, 36)) * 22 : 0;
      const ro = isKey ? rOut + 10 : rOut;
      const pts: XY[] = [
        [cx + ro * Math.cos(q0), cy + ro * Math.sin(q0) - lift],
        [cx + ro * Math.cos(q1), cy + ro * Math.sin(q1) - lift],
        [cx + rIn * Math.cos(q1), cy + rIn * Math.sin(q1) - lift],
        [cx + rIn * Math.cos(q0), cy + rIn * Math.sin(q0) - lift],
      ];
      g.poly(pts, {
        fill: isKey ? P.gold : P.blue,
        fill2: P.bg,
        line: isKey ? P.white : P.lightCyan,
        st: isKey ? 2 : 1.3,
        a: vA,
        fillAlpha: isKey ? 0.42 : 0.26,
        glow: isKey ? 10 * build : 0,
        main: false,
      });
    }
    // Clean span caliper below arch (y = cy + 20)
    g.line([cx - rOut, cy + 22, cx + rOut, cy + 22], P.cyan, 1.8, a * build);
    g.line([cx - rOut, cy + 14, cx - rOut, cy + 30], P.cyan, 1.8, a * build);
    g.line([cx + rOut, cy + 14, cx + rOut, cy + 30], P.cyan, 1.8, a * build);
    ink(g, '5 m span · 跨度', cx, cy + 48, 22, a * ramp(f, 354, 28), P.cyan, 'center', 'number', 700);
    ink(g, '0.38 m keystone · 拱顶石', cx, y + 312, 22, a * ramp(f, 450, 28), P.gold, 'center', 'number', 700);
  }

  // Card 2: 200-Hook / 80-Card Jacquard Loom
  {
    const x = cols[1], y = rows[0];
    const act = ramp(f, 588, 34);
    const a = a0 * mix(0.32, 1, act);
    glassPanel(g, [x, y, cw, ch], P.cyan, a, {fillAlpha: 0.28, glow: 8 * act, topBar: true});
    tagPill(g, [x + 22, y + 18, 102, 32], '3D CAD', P.cyan, a, {size: 20, textColor: P.cyan, glow: 0});
    ink(g, 'Jacquard Loom · 提花机', x + 142, y + 34, 22, a, P.white, 'left', 'anchor', 700);

    // Punch-card chain (left) + vertical warp threads (right).
    const px = x + 48, py = y + 86, pw = 200, ph = 154;
    g.rect([px, py, pw, ph], P.lightCyan, 1.6, a * 0.85);
    const phase = cycle(f, 180) * 2 * Math.PI;
    for (let r = 0; r < 5; r++) {
      const cy = py + 18 + r * 28;
      g.line([px + 10, cy + 12, px + pw - 10, cy + 12], P.axis, 1, a * 0.4);
      for (let c = 0; c < 8; c++) {
        const w = 0.5 + 0.5 * Math.sin(phase + r * 1.4 + c * 1.9);
        g.dot(px + 22 + c * 22, cy, mix(2.6, 5.2, w), P.blue, a * (1 - w) * 0.65);
        g.dot(px + 22 + c * 22, cy, mix(2.6, 5.2, w), P.gold, a * w * 0.95);
      }
    }
    // Loom warp hook threads converging on right.
    const lx = x + 286, ly = y + 86, lw = 210, lh = 154;
    for (let k = 0; k < 12; k++) {
      const tx = lx + 12 + k * 17;
      const lift = 10 * Math.sin(f / 26 + k * 0.8);
      g.line([tx, ly, tx, ly + lh], P.cyan, 1.4, a * 0.65);
      g.dot(tx, ly + 42 + lift, 3.8, k % 3 === 0 ? P.gold : P.lightCyan, a);
    }
    g.line([lx, ly + 114, lx + lw, ly + 114], P.gold, 2.2, a * 0.9);
    ink(g, '200 hooks · 80 cards', x + cw / 2, y + 274, 24, a, P.gold, 'center', 'number', 700);
    ink(g, '200 钩 · 80 纹板机械联动', x + cw / 2, y + 312, 20, a * 0.9, P.gloss);
  }

  // Card 3: Grey Tide FPS — Exact ISO Containers (6.058 m / 12.192 m)
  {
    const x = cols[2], y = rows[0];
    const act = ramp(f, 804, 34);
    const a = a0 * mix(0.32, 1, act);
    glassPanel(g, [x, y, cw, ch], P.blue, a, {fillAlpha: 0.28, glow: 8 * act, topBar: true});
    tagPill(g, [x + 22, y + 18, 94, 32], 'GAME', P.blue, a, {size: 20, textColor: P.lightCyan, glow: 0});
    ink(g, 'Grey Tide · ISO 集装箱', x + 134, y + 34, 22, a, P.white, 'left', 'anchor', 700);

    // 3D perspective 20ft & 40ft ISO containers via makeCam3D (exact 1:2 length proportion).
    const camC = makeCam3D({yaw: -0.68, pitch: 0.36, dist: 6.2, cx: x + cw / 2, cy: y + 168, scale: 620});
    drawGrid3D(g, camC, {
      xRange: [-2.2, 2.2],
      yRange: [-1.1, 1.1],
      z: 0,
      stepX: 0.55,
      stepY: 0.55,
      color: P.axis,
      borderColor: P.blue,
      a: a * 0.28,
      borderAlpha: a * 0.55,
    });
    const drawBox3D = (x0: number, x1: number, y0: number, y1: number, h: number, fill: string, edge: string) => {
      const p = (v: Vec3): XY => {
        const pr = camC.project(v);
        return [pr.x, pr.y];
      };
      // Top face
      g.poly([p([x0, y0, h]), p([x1, y0, h]), p([x1, y1, h]), p([x0, y1, h])], {
        fill, fill2: P.bg, line: edge, st: 1.5, a, fillAlpha: 0.36, main: false,
      });
      // Front face (y0)
      g.poly([p([x0, y0, 0]), p([x1, y0, 0]), p([x1, y0, h]), p([x0, y0, h])], {
        fill, fill2: P.bg, line: edge, st: 1.5, a, fillAlpha: 0.28, main: false,
      });
      // Right face (x1)
      g.poly([p([x1, y0, 0]), p([x1, y1, 0]), p([x1, y1, h]), p([x1, y0, h])], {
        fill, fill2: P.bg, line: edge, st: 1.5, a, fillAlpha: 0.42, main: false,
      });
    };
    drawBox3D(-1.9, 1.7, 0.12, 0.82, 0.72, P.blue, P.lightCyan); // 40 ft (12.192 m)
    drawBox3D(-1.2, 0.6, -0.82, -0.12, 0.72, P.gold, P.gold); // 20 ft (6.058 m)

    ink(g, '6.058 m (20 ft) · 12.192 m (40 ft)', x + cw / 2, y + 274, 22, a * ramp(f, 888, 28), P.gold, 'center', 'number', 700);
    ink(g, '严格复刻 ISO 标准集装箱尺度', x + cw / 2, y + 312, 20, a * 0.9, P.gloss);
  }

  // Card 4: Mont Blanc 10 m Ski Grid vs 4 m IGN LiDAR (0.30 m median, 2,002 pts)
  {
    const x = cols[0], y = rows[1];
    const act = ramp(f, 1194, 34);
    const a = a0 * mix(0.32, 1, act);
    glassPanel(g, [x, y, cw, ch], P.green, a, {fillAlpha: 0.28, glow: 10 * act, topBar: true});
    tagPill(g, [x + 22, y + 18, 94, 32], 'GAME', P.green, a, {size: 20, textColor: P.green, glow: 0});
    ink(g, 'Mont Blanc · 勃朗峰 LiDAR', x + 134, y + 34, 22, a, P.white, 'left', 'anchor', 700);

    const camM = makeCam3D({
      yaw: -0.62 + 0.06 * Math.sin(f / 110),
      pitch: 0.46,
      dist: 5.2,
      cx: x + cw / 2,
      cy: y + 166,
      scale: 560,
    });
    drawSurface3D(
      g,
      camM,
      (u, v) => 0.55 * Math.exp(-((u + 0.2) ** 2 + (v - 0.1) ** 2) * 1.1) + 0.22 * Math.sin(u * 2.4) * Math.cos(v * 2),
      [-1.3, 1.3],
      [-1.1, 1.1],
      {nu: 12, nv: 10, color: P.green, color2: P.cyan, wireColor: P.lightCyan, wireSt: 0.8, a: a * 0.52, main: false},
    );
    // Glowing Vallee Blanche LiDAR verification path across the ridge.
    const ridge: Vec3[] = Array.from({length: 18}, (_, i) => {
      const u = mix(-1.1, 1.1, i / 17);
      const v = 0.25 * Math.sin(u * 2.2);
      const z = 0.55 * Math.exp(-((u + 0.2) ** 2 + (v - 0.1) ** 2) * 1.1) + 0.22 * Math.sin(u * 2.4) * Math.cos(v * 2) + 0.04;
      return [u, v, z];
    });
    drawCurve3D(g, camM, ridge, P.gold, {st: 2.8, a, glow: 8 * act});

    ink(g, '0.30 m median · 2,002 pts', x + cw / 2, y + 274, 24, a * ramp(f, 1566, 28), P.gold, 'center', 'number', 700);
    ink(g, '10 m grid vs 4 m IGN LiDAR (14.1 m max)', x + cw / 2, y + 312, 18, a * 0.9, P.gloss, 'center', 'source');
  }

  // Card 5: Code2Video Marina Bay — 75 s, 7 Styles, 29.83 s Wipe
  {
    const x = cols[1], y = rows[1];
    const act = ramp(f, 1890, 34);
    const a = a0 * mix(0.32, 1, act);
    glassPanel(g, [x, y, cw, ch], P.purple, a, {fillAlpha: 0.28, glow: 8 * act, topBar: true});
    tagPill(g, [x + 22, y + 18, 148, 32], 'CODE2VIDEO', P.purple, a, {size: 20, textColor: P.purple, glow: 0});
    ink(g, 'Marina Bay · 7 风格', x + 186, y + 34, 22, a, P.white, 'left', 'anchor', 700);

    // 7-style flight timeline bar (x+34..x+cw-34, y+154..y+198).
    const bx = x + 34, bw = cw - 68, by = y + 150, bh = 44;
    const sweep = ramp(f, 1980, 360);
    intervals(g, [bx, by, bw, bh], 7, a, {
      c1: P.blue,
      c2: P.bg,
      hi1: P.purple,
      hi2: P.cyan,
      base: 0.30,
      lit: (i) => clamp(sweep * 7 - i),
      glow: 8,
      main: false,
    });
    // 29.83 s / 75 s = 0.3977 seamless Canvas -> CSS 3D wipe marker (cleanly above & below bar).
    const wx = bx + bw * (29.83 / 75);
    const wipeA = a * ramp(f, 2256, 28);
    g.line([wx, by - 26, wx, by + bh + 16], P.gold, 2.5, wipeA, false, false, false, 8);
    g.dot(wx, by - 26, 5, P.gold, wipeA, false, 8);
    ink(g, '29.83 s Canvas → CSS 3D', wx + 14, by - 36, 19, wipeA, P.gold, 'left', 'source', 700);
    ink(g, '0 s', bx, by + bh + 28, 18, a * 0.78, P.gloss, 'left', 'source');
    ink(g, '75 s · 7 styles', bx + bw, by + bh + 28, 18, a * 0.78, P.gloss, 'right', 'source');

    ink(g, '75 s · 7 Styles · 29.83 s Wipe', x + cw / 2, y + 274, 23, a, P.lightCyan, 'center', 'number', 700);
    ink(g, '代码生成多风格无缝转场航拍', x + cw / 2, y + 312, 20, a * 0.9, P.gloss);
  }

  // Card 6: Code2Video Railway Bogie (1/8x Slow-Mo + Shared Simulation Overlay)
  {
    const x = cols[2], y = rows[1];
    const act = ramp(f, 2430, 34);
    const a = a0 * mix(0.32, 1, act);
    glassPanel(g, [x, y, cw, ch], P.orange, a, {fillAlpha: 0.28, glow: 8 * act, topBar: true});
    tagPill(g, [x + 22, y + 18, 148, 32], 'CODE2VIDEO', P.orange, a, {size: 20, textColor: P.orange, glow: 0});
    ink(g, 'Railway Bogie · 转向架', x + 186, y + 34, 22, a, P.white, 'left', 'anchor', 700);

    // Stylized bogie wheelset + synchronized damping overlay curves.
    const railY = y + 206;
    g.line([x + 42, railY, x + cw - 42, railY], P.axis, 2.5, a * 0.85);
    const w1x = x + 152, w2x = x + 388, wr = 30;
    const bounce = 5 * Math.sin(f / 32);
    // Bogie chassis beam
    g.gradRect([w1x - 16, railY - wr - 34 + bounce, w2x - w1x + 32, 20], P.orange, P.bg, {
      dir: 'y', a: a * 0.4, line: P.orange, st: 1.8, main: false,
    });
    // Twin wheels with slow 1/8x rotating spokes
    const rot = (f / 80) * Math.PI;
    for (const wx of [w1x, w2x]) {
      g.path(arc(wx, railY - wr, wr, 0, 2 * Math.PI, 32), P.lightCyan, 2.4, a);
      g.dot(wx, railY - wr, 6, P.gold, a);
      for (let k = 0; k < 4; k++) {
        const q = rot + (k * Math.PI) / 2;
        g.line([wx, railY - wr, wx + wr * 0.85 * Math.cos(q), railY - wr + wr * 0.85 * Math.sin(q)], P.cyan, 1.4, a * 0.75);
      }
    }
    // Live shared-simulation oscillation waveform above chassis.
    const wave: XY[] = Array.from({length: 36}, (_, i) => {
      const u = i / 35;
      const damp = Math.exp(-u * 1.4) * Math.sin(u * 16 - f / 36);
      return [x + 60 + u * (cw - 120), y + 106 - damp * 22] as XY;
    });
    g.path(wave, P.gold, 2.4, a, false, false, 6 * act);

    ink(g, '1/8× Blender + Physics Overlay', x + cw / 2, y + 274, 23, a, P.gold, 'center', 'number', 700);
    ink(g, '共享力学仿真曲线 1/8× 慢放同步', x + cw / 2, y + 312, 20, a * 0.9, P.gloss);
  }
}
