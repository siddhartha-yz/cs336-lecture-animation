// Scenes 7-12: 7 nm EDA, Self-Designed Silicon Question, FPGA Running MiniMax-H3 Reveal,
// Candid Limitations (Section 7), and the Poetic Two-Part Grand Synthesis.
// Refined 3Blue1Brown Cinema: luminous adjacent-hue gradients & rich 3D facets on #000000, zero glow on rects/text.
import {drawCurve3D, drawGrid3D, makeCam3D, type Vec3} from '../../cinema3d';
import {
  Clock,
  Stage,
  P,
  arc,
  arrowHead,
  bezPts,
  check,
  cite,
  clamp,
  col,
  cycle,
  fmt,
  gradBar,
  hairline,
  heroPulse,
  ink,
  lin,
  mix,
  packet,
  ramp,
  spotlight,
  stream,
  surround,
  tex,
  trace,
  type XY,
} from './kit';

// ── Scene 7: eda_analog_and_digital_7nm (frames=2296, stable=[1072, 1952]) ──
export function edaAnalogAndDigital7nm(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 22);
  g.camera(mix(1, 1.01, lin(f, 0, b.row.frames)), 0, 0, [960, 460]);

  // Word-timed beats
  const tAnalog = ramp(f, 474, 30);
  const tPyaether = ramp(f, 648, 30);
  const tMig = ramp(f, 882, 120); // smooth 0 -> 200 migration fill
  const tDigital = ramp(f, 1182, 32);
  const toolStarts = [1460, 1502, 1548, 1614, 1700, 1768, 1818];
  const tAsap7 = ramp(f, 1914, 34);
  const tMulti = ramp(f, 2100, 32);

  // Spotlight dimming between top analog track and bottom digital track
  const topSpot = spotlight(1 - 0.62 * tDigital, 0.36);
  const botSpot = spotlight(tDigital, 0.36);

  // ── Top Horizontal Engineering Track: Analog Silicon (PyAether = Aether + ALPS) ──
  {
    const a = a0 * topSpot;
    const ty = 250;
    ink(g, 'Analog Silicon: PyAether (Aether + ALPS)', 180, 116, 24, a, P.cyan, 'left', 'anchor', 700);
    ink(g, '模拟电路自动化迁移', 180, 148, 20, a * 0.82, P.gloss, 'left');

    // Clean razor-sharp schematic transistor differential pair on left (x=265, y=ty)
    const sx = 265;
    g.path(arc(sx, ty, 52, 0, 2 * Math.PI, 48), P.cyan, 1.8, a * 0.85, true);
    // Gate & channel lines (pure schematic, zero glow)
    g.line([sx - 34, ty, sx - 12, ty], P.white, 2, a);
    g.line([sx - 12, ty - 22, sx - 12, ty + 22], P.white, 2.2, a);
    g.line([sx - 4, ty - 24, sx - 4, ty + 24], P.cyan, 2, a);
    g.line([sx - 4, ty - 16, sx + 22, ty - 16], P.white, 2, a);
    g.line([sx - 4, ty + 16, sx + 22, ty + 16], P.white, 2, a);
    g.line([sx + 22, ty - 16, sx + 22, ty - 38], P.white, 2, a);
    g.line([sx + 22, ty + 16, sx + 22, ty + 38], P.white, 2, a);

    // Crisp horizontal conduit from PyAether schematic into 200-topology grid
    const cPath: XY[] = [
      [330, ty],
      [620, ty],
    ];
    g.line([330, ty, 610, ty], P.cyan, 2.2, a * mix(0.4, 1, tPyaether), true, true);
    if (tPyaether > 0.1) {
      stream(g, f, 648, cPath, 76, 3, P.cyan, a * tPyaether, 4.6, 5.5);
    }
    ink(g, 'Aether + ALPS', 470, ty - 26, 20, a * mix(0.35, 1, tPyaether), P.lightCyan, 'center', 'anchor', 700);
    ink(g, 'Process Migration', 470, ty + 28, 20, a * 0.78, P.gloss);

    // 20 x 10 = 200 luminous gradient topology cells filling progressively on pure black
    const gx0 = 640;
    const gy0 = ty - 78;
    const cols = 20;
    const rows = 10;
    const cw = 26;
    const ch = 15;
    const litCount = mix(35, 200, tMig);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const fillT = clamp(litCount - idx);
        const bx = gx0 + c * (cw + 4);
        const by = gy0 + r * (ch + 3);
        if (fillT > 0.02) {
          gradBar(g, [bx, by, cw, ch], P.blue, P.lightCyan, a * mix(0.35, 0.92, fillT) * fillT, {
            dir: 'x',
            line: P.white,
            st: 0.85,
            main: (r === 0 || r === rows - 1) && (c === 0 || c === cols - 1),
          });
        } else {
          g.rect([bx, by, cw, ch], P.axis, 0.8, a * 0.35, false);
        }
      }
    }

    // Live counter right of 200-cell matrix
    const countVal = Math.round(mix(0, 200, tMig));
    ink(g, `${countVal}`, 1440, ty - 14, 54, a * mix(0.35, 1, tAnalog), P.cyan, 'center', 'number', 700);
    ink(g, 'Analog Topologies', 1440, ty + 32, 22, a, P.white, 'center', 'anchor', 700);
    ink(g, '200 个开源模拟拓扑', 1440, ty + 64, 20, a * 0.82, P.gloss);
  }

  // Quiet horizontal divider between Analog and Digital tracks
  hairline(g, 160, 442, 1760, 442, a0 * 0.25);

  // ── Bottom Horizontal Engineering Track: Digital Silicon (ASAP7 7 nm EDA · 7 Empyrean EDA Tools) ──
  {
    const a = a0 * botSpot;
    const by = 640;
    ink(g, 'Digital Silicon: ASAP7 7 nm EDA — Multi-Million-Gate RTL → GDS', 180, 502, 24, a, P.gold, 'left', 'anchor', 700);
    ink(g, '华大九天 7 工具数字芯片全流程', 180, 534, 20, a * 0.82, P.gloss, 'left');

    const tools = [
      {name: 'HimaSim', sub: 'Sim'},
      {name: 'HimaSyn', sub: 'Synth'},
      {name: 'HimaPDX', sub: 'P&R'},
      {name: 'HimaFormal', sub: 'Formal'},
      {name: 'HimaTime', sub: 'Timing'},
      {name: 'RCExplorer', sub: 'RC'},
      {name: 'Argus', sub: 'Signoff'},
    ];

    const spineStart = 180;
    const spineEnd = 1740;
    // Quiet full spine + lit progression line
    hairline(g, spineStart, by, spineEnd, by, a * 0.45, P.axis);
    const chainProgress = clamp(lin(f, 1440, 460));
    if (chainProgress > 0.01) {
      const litEnd = mix(spineStart, spineEnd, chainProgress);
      g.line([spineStart, by, litEnd, by], P.green, 2.6, a * mix(0.45, 1, tAsap7), false, true);
    }

    // RTL & GDS endpoints
    ink(g, 'RTL', spineStart - 16, by, 22, a, P.cyan, 'right', 'number', 700);
    ink(g, 'GDS', spineEnd + 16, by, 22, a * mix(0.35, 1, tMulti), P.green, 'left', 'number', 700);

    // Smoothly gliding 1.5px gold SurroundingRectangle marching across the 7 tools
    let activePos = 0;
    for (let i = 1; i < tools.length; i++) {
      activePos += ramp(f, toolStarts[i], 24);
    }
    const ringVis = ramp(f, toolStarts[0], 24) * (1 - tAsap7);
    if (ringVis > 0.01) {
      const rx = mix(300, 1620, activePos / (tools.length - 1));
      surround(g, [rx - 88, by - 64, 176, 128], P.gold, a * ringVis * 0.85, 1.5);
    }

    // 7 crisp matte diamond nodes lighting up sequentially via spotlight dimming
    for (let i = 0; i < tools.length; i++) {
      const nx = mix(300, 1620, i / (tools.length - 1));
      const tOn = ramp(f, toolStarts[i], 28);
      const tNext = i < tools.length - 1 ? ramp(f, toolStarts[i + 1], 24) : 0;
      const isLit = clamp(tOn * (1 - 0.65 * tNext) + tAsap7 * 0.9);
      const nodeA = a * spotlight(isLit, 0.42);
      const nodeColor = i < 6 ? P.gold : P.green;
      const r = 18;

      // Luminous dual-tone gradient diamond node on the spine (smooth dual-layer cross-fade, zero hard cuts!)
      const diamondPts: XY[] = [
        [nx, by - r],
        [nx + r, by],
        [nx, by + r],
        [nx - r, by],
      ];
      if (nodeA * (1 - tAsap7) > 0.005) {
        g.poly(diamondPts, {
          fill: nodeColor,
          fill2: i < 6 ? P.orange : P.blue,
          line: P.white,
          st: 1.4,
          a: nodeA * (1 - tAsap7),
          fillAlpha: mix(0.26, 0.92, tOn),
          main: true,
        });
      }
      if (nodeA * tAsap7 > 0.005) {
        g.poly(diamondPts, {
          fill: P.green,
          fill2: P.blue,
          line: P.white,
          st: 1.4,
          a: nodeA * tAsap7,
          fillAlpha: 0.92,
          main: true,
        });
      }

      ink(g, tools[i].name, nx, by - 42, 21, nodeA, P.white, 'center', 'anchor', 700);
      ink(g, tools[i].sub, nx, by + 44, 20, nodeA * 0.85, P.gloss);
    }

    // Continuous signal pulse once ASAP7 7 nm chain closes (1 restrained glowing hero pulse)
    if (tAsap7 > 0.1) {
      stream(g, f, 1914, [[spineStart, by], [spineEnd, by]], 120, 4, P.green, a * tAsap7, 5, 6);
    }
    ink(g, 'ASAP7 7 nm 数百万门级硬件流', 960, 775, 22, a * mix(0.3, 1, tAsap7), P.green, 'center', 'number', 700);
  }
}

// ── Scene 8: model_designs_own_hardware_question (kind=question, frames=1800, holdFrames=180, stable=[864, 1530]) ──
export function modelDesignsOwnHardwareQuestion(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 24);
  g.camera(mix(1, 1.01, lin(f, 0, b.row.frames)), 0, 0, [960, 420]);

  // Word-timed beats
  const tTop = ramp(f, 390, 140); // Silicon -> MSA (Part 1 co-design)
  const tMsa = ramp(f, 792, 36); // MiniMax Sparse Attention
  const tBot = ramp(f, 960, 160); // 7 nm EDA -> Self-designed silicon loop closing
  const tDie = ramp(f, 1200, 48); // Minimalist silicon die wireframe at heart
  const tQ = ramp(f, 1380, 42); // Quiet golden ? at heart

  // Poetic full-circle symmetry centered at (960, 412), keeping y > 740 completely clear for countdown ring!
  const cx = 960;
  const cy = 412;
  const rx = 490;
  const ry = 232;

  // Top sweeping arc: Silicon Constraints (left) -> MSA (right)
  const topArcPts: XY[] = Array.from({length: 56}, (_, i) => {
    const q = mix(Math.PI, 0, i / 55);
    return [cx + rx * Math.cos(q), cy - ry * Math.sin(q)] as XY;
  });
  const topDrawn = trace(topArcPts, mix(0.2, 1, tTop));
  if (topDrawn.length >= 2) {
    g.path(topDrawn, P.cyan, 2.8, a0 * 0.92, true);
    const tip = topDrawn[topDrawn.length - 1];
    const prev = topDrawn[topDrawn.length - 2];
    arrowHead(g, tip, tip[0] - prev[0], tip[1] - prev[1], P.cyan, a0 * tTop, 11);
  }
  if (tTop > 0.3) {
    stream(g, f, 420, topArcPts, 140, 2, P.cyan, a0 * tTop * 0.9, 4.8, 6);
  }

  // Bottom sweeping arc: MSA (right) -> Self-Designed Silicon (left)
  const botArcPts: XY[] = Array.from({length: 56}, (_, i) => {
    const q = mix(0, Math.PI, i / 55);
    return [cx + rx * Math.cos(q), cy + ry * Math.sin(q)] as XY;
  });
  // Quiet dashed symmetry silhouette showing the unclosed half of the circle before it traces
  g.path(botArcPts, P.axis, 1.5, a0 * 0.32 * (1 - 0.5 * tBot), true, true);
  const botDrawn = trace(botArcPts, mix(0.08, 1, tBot));
  if (botDrawn.length >= 2) {
    g.path(botDrawn, P.gold, 2.8, a0 * mix(0.25, 1, tBot), true, false);
    if (tBot > 0.25) {
      const tip = botDrawn[botDrawn.length - 1];
      const prev = botDrawn[botDrawn.length - 2];
      arrowHead(g, tip, tip[0] - prev[0], tip[1] - prev[1], P.gold, a0 * tBot, 11);
    }
  }
  if (tBot > 0.6) {
    stream(g, f, 1080, botArcPts, 145, 2, P.gold, a0 * tBot * 0.9, 4.8, 6);
  }

  // Left Pole: Silicon Constraints (x = cx - rx = 470, y = cy)
  {
    const lx = cx - rx;
    g.rect([lx - 42, cy - 42, 84, 84], P.cyan, 2, a0 * 0.92, true);
    for (let k = -1; k <= 1; k++) {
      g.line([lx - 52, cy + k * 20, lx - 42, cy + k * 20], P.cyan, 1.8, a0 * 0.8);
      g.line([lx + 42, cy + k * 20, lx + 52, cy + k * 20], P.cyan, 1.8, a0 * 0.8);
    }
    ink(g, 'Silicon', lx, cy, 20, a0, P.white, 'center', 'anchor', 700);
    ink(g, '硅片约束', lx, cy + 68, 20, a0 * 0.82, P.gloss);
  }

  // Right Pole: MSA (x = cx + rx = 1450, y = cy)
  {
    const rpx = cx + rx;
    const msaA = a0 * mix(0.45, 1, tMsa);
    g.rect([rpx - 42, cy - 42, 84, 84], P.gold, 2, msaA, true);
    // Crisp sparse-attention top-k mini gradient cells inside
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if ((r + c) % 2 === 0) {
          gradBar(g, [rpx - 28 + c * 20, cy - 28 + r * 20, 14, 14], P.blue, P.lightCyan, msaA * 0.9, {
            dir: 'x',
            st: 0.9,
            main: false,
          });
        }
      }
    }
    ink(g, 'MSA', rpx, cy + 68, 21, msaA, P.gold, 'center', 'anchor', 700);
    ink(g, '稀疏注意力', rpx, cy + 98, 20, msaA * 0.82, P.gloss);
  }

  // Top & Bottom Arc Labels (symmetric bilingual stack, zero middots)
  ink(g, 'Silicon-Aware Co-Design', cx, cy - ry - 58, 24, a0 * mix(0.45, 1, tTop), P.cyan, 'center', 'anchor', 700);
  ink(g, '为芯片约束而生', cx, cy - ry - 26, 20, a0 * mix(0.35, 0.88, tTop), P.gloss);
  ink(
    g,
    '7 nm EDA → Self-Designed MSA Accelerator?',
    cx,
    cy + ry + 40,
    24,
    a0 * mix(0.28, 1, tBot),
    P.gold,
    'center',
    'question',
    700,
  );
  ink(g, '能否自造 MSA 芯片并实跑大模型？', cx, cy + ry + 76, 21, a0 * mix(0.25, 0.92, tBot), P.white, 'center', 'question');

  // Center Heart: Silicon Die with subtle dual-tone jewel depth + Quiet Golden '?'
  {
    const dieA = a0 * mix(0.25, 1, tDie);
    const s = 166;
    g.poly(
      [
        [cx - s / 2, cy - s / 2],
        [cx + s / 2, cy - s / 2],
        [cx + s / 2, cy + s / 2],
        [cx - s / 2, cy + s / 2],
      ],
      {fill: P.blue, fill2: P.purple, a: dieA, fillAlpha: 0.16, main: false},
    );
    g.rect([cx - s / 2, cy - s / 2, s, s], P.white, 1.8, dieA, true);
    g.rect([cx - s / 2 + 12, cy - s / 2 + 12, s - 24, s - 24], P.gold, 1.1, dieA * 0.55, false, true);
    // Clean IC pin leads around all 4 edges
    for (let k = -3; k <= 3; k++) {
      const off = k * 20;
      g.line([cx + off, cy - s / 2 - 14, cx + off, cy - s / 2], P.gloss, 1.5, dieA * 0.72);
      g.line([cx + off, cy + s / 2, cx + off, cy + s / 2 + 14], P.gloss, 1.5, dieA * 0.72);
      g.line([cx - s / 2 - 14, cy + off, cx - s / 2, cy + off], P.gloss, 1.5, dieA * 0.72);
      g.line([cx + s / 2, cy + off, cx + s / 2 + 14, cy + off], P.gloss, 1.5, dieA * 0.72);
    }
    // Quiet golden '?' at the very heart of the silicon die
    tex(g, col(P.gold, '?'), cx, cy + 4, 88, {a: a0 * mix(0.22, 1, tQ), role: 'question'});
  }
}

// ── Scene 9: msa_fpga_runs_minimax_h3_reveal (frames=2827, stable=[1313, 2403]) ──
export function msaFpgaRunsMinimaxH3Reveal(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 22);
  g.camera(mix(1, 1.012, lin(f, 0, b.row.frames)), 0, 0, [960, 460]);

  // Word-timed beats
  const tFpga = ramp(f, 444, 34);
  const tBoards = ramp(f, 714, 32);
  const tClock = ramp(f, 1026, 32);
  const tVec = ramp(f, 1116, 120); // 0 -> 49.2M bit-exact counter
  const tLat = ramp(f, 1386, 36); // 136 us / 32K layer
  const tGpu = ramp(f, 1608, 36); // Paired alongside GPU
  const tH3 = ramp(f, 1920, 40); // MiniMax-H3 (33.1B DiT, BF16)
  const tVid = ramp(f, 2358, 120); // 960x544, 5.17 s video playback
  const tAud = ramp(f, 2682, 34); // Synchronized stereo audio

  // Spotlight dimming between FPGA hardware side & MiniMax-H3 playback, uniting both at finale
  const fpgaSpot = spotlight(1 - 0.6 * tH3 + 0.6 * tAud, 0.24);
  const h3Spot = spotlight(tH3, 0.24);
  const aFpga = a0 * fpgaSpot;

  // ── Left-Center: Crisp Matte 3D cinema3d.ts FPGA Die (ZERO glow!) ──
  const dieCx = 515;
  const dieCy = 418;
  const cam = makeCam3D({
    yaw: -0.62 + 0.14 * Math.sin(f * 0.009),
    pitch: 0.46 + 0.03 * Math.cos(f * 0.011),
    dist: 5.0,
    cx: dieCx,
    cy: dieCy,
    scale: 660,
  });

  // 3D PCB substrate grid (clean matte lines, zero glow)
  drawGrid3D(g, cam, {
    xRange: [-1.55, 1.55],
    yRange: [-1.25, 1.25],
    z: -0.22,
    stepX: 0.31,
    stepY: 0.25,
    color: P.blue,
    borderColor: P.cyan,
    a: aFpga * 0.28,
    borderAlpha: aFpga * 0.72,
    st: 1.1,
    main: true,
  });

  // 3D Raised Silicon Die Slab with vibrant dual-tone jewel gradient facets (fill2)
  const dx = 0.92;
  const dy = 0.78;
  const z0 = -0.18;
  const z1 = 0.24;
  const diePts3: Vec3[] = [
    [-dx, -dy, z0],
    [dx, -dy, z0],
    [dx, dy, z0],
    [-dx, dy, z0],
    [-dx, -dy, z1],
    [dx, -dy, z1],
    [dx, dy, z1],
    [-dx, dy, z1],
  ];
  const dp = diePts3.map((v) => cam.project(v));
  const slabFaces: [number, number, number, number, string, string, string, number][] = [
    [0, 1, 5, 4, P.cyan, P.blue, P.lightCyan, 0.72],
    [1, 2, 6, 5, P.blue, P.purple, P.lightCyan, 0.62],
    [4, 5, 6, 7, P.lightCyan, P.blue, P.white, 0.44],
  ];
  for (const [i, j, k, l, fill, fill2, edge, fa] of slabFaces) {
    g.poly(
      [
        [dp[i].x, dp[i].y],
        [dp[j].x, dp[j].y],
        [dp[k].x, dp[k].y],
        [dp[l].x, dp[l].y],
      ],
      {fill, fill2, line: edge, st: 1.4, a: aFpga * mix(0.45, 1, tFpga), fillAlpha: fa, main: true},
    );
  }

  // Sparse-attention top-k compute tiles ticking cleanly across the 3D FPGA top face (dual-tone facets)
  const tileN = 4;
  const tickPhase = cycle(f, 48) * tileN;
  for (let r = 0; r < tileN; r++) {
    for (let c = 0; c < tileN; c++) {
      const activeWave = Math.exp(-(((r + c) % tileN - tickPhase) ** 2) * 1.8);
      const u0 = mix(-dx * 0.82, dx * 0.82, c / tileN);
      const u1 = mix(-dx * 0.82, dx * 0.82, (c + 0.82) / tileN);
      const v0 = mix(-dy * 0.82, dy * 0.82, r / tileN);
      const v1 = mix(-dy * 0.82, dy * 0.82, (r + 0.82) / tileN);
      const q = [
        cam.project([u0, v0, z1 + 0.02]),
        cam.project([u1, v0, z1 + 0.02]),
        cam.project([u1, v1, z1 + 0.02]),
        cam.project([u0, v1, z1 + 0.02]),
      ];
      const isTopK = (r + c) % 3 === 0;
      g.poly(
        q.map((pt) => [pt.x, pt.y] as XY),
        {
          fill: isTopK ? P.gold : P.lightCyan,
          fill2: isTopK ? P.orange : P.blue,
          line: P.white,
          st: isTopK ? 1.05 : 0.9,
          a: clamp(aFpga * mix(0.4, 0.96, clamp(tClock * activeWave + 0.32))),
          fillAlpha: isTopK ? mix(0.54, 0.94, activeWave) : 0.48,
          main: false,
        },
      );
    }
  }

  // Crisp 3D pin leads & bus-side traces descending from die onto PCB
  for (let k = -3; k <= 3; k++) {
    const u = k * 0.24;
    drawCurve3D(
      g,
      cam,
      [
        [u, -dy, z0 + 0.04],
        [u, -dy - 0.28, -0.22],
      ],
      P.lightCyan,
      {st: 1.4, a: aFpga * 0.78},
    );
    drawCurve3D(
      g,
      cam,
      [
        [dx, u, z0 + 0.04],
        [dx + 0.28, u, -0.22],
      ],
      P.gold,
      {st: 1.5, a: aFpga * 0.82},
    );
  }

  // Clean hardware header floating above 3D FPGA (zero banner!)
  ink(g, 'AMD Alveo V80 / VeriTiger-QV19P', dieCx, 108, 26, aFpga * mix(0.4, 1, tBoards), P.white, 'center', 'anchor', 700);
  ink(g, 'Self-Designed MSA FPGA (自研稀疏注意力芯片)', dieCx, 142, 20, aFpga * mix(0.35, 0.9, tFpga), P.cyan);

  // ── 3 Crisp Verification Metrics floating cleanly below FPGA (NO boxes!) ──
  const mY = 735;
  hairline(g, 145, 682, 885, 682, aFpga * 0.28);
  hairline(g, 390, 700, 390, 824, aFpga * 0.22);
  hairline(g, 640, 700, 640, 824, aFpga * 0.22);

  // Metric 1: 100 MHz + crisp live square clock wave
  {
    const ma = aFpga * mix(0.3, 1, tClock);
    const clkPts: XY[] = [];
    const shift = cycle(f, 36) * 28;
    for (let i = 0; i <= 16; i++) {
      const x = 185 + i * 10;
      const hi = Math.sin((x + shift) * 0.22) >= 0 ? -8 : 8;
      clkPts.push([x, 708 + hi]);
    }
    g.path(clkPts, P.cyan, 1.8, ma * 0.9);
    ink(g, '100 MHz', 265, mY + 14, 30, ma, P.cyan, 'center', 'number', 700);
    ink(g, 'Timing Closed', 265, mY + 48, 20, ma * 0.9, P.white);
    ink(g, '时序闭合', 265, mY + 74, 20, ma * 0.76, P.gloss);
  }

  // Metric 2: 49.2M Bit-Exact Vectors
  {
    const ma = aFpga * mix(0.3, 1, tVec);
    const vecNum = (49.2 * mix(0.05, 1, tVec)).toFixed(1);
    check(g, 442, mY + 12, 18, P.green, ma * tVec);
    ink(g, `${vecNum}M`, 528, mY + 14, 30, ma, P.green, 'center', 'number', 700);
    ink(g, 'Bit-Exact Vectors', 515, mY + 48, 20, ma * 0.9, P.white);
    ink(g, '零偏差', 515, mY + 74, 20, ma * 0.76, P.gloss);
  }

  // Metric 3: 136 us / 32K Layer
  {
    const ma = aFpga * mix(0.3, 1, tLat);
    tex(g, col(P.gold, '136\\,\\mu\\text{s}'), 765, mY + 14, 34, {a: ma});
    ink(g, '32K Attention Layer', 765, mY + 48, 20, ma * 0.9, P.white);
    ink(g, '32K 稀疏注意力', 765, mY + 74, 20, ma * 0.76, P.gloss);
  }

  // ── Interconnect Bus: FPGA + GPU -> MiniMax-H3 (restrained focal glow = 6.5 on lead pulse) ──
  const busA = a0 * mix(0.24, 1, tGpu);
  const busP0: XY = [825, 412];
  const busP1: XY = [1165, 368];
  const busC1: XY = [960, 412];
  const busC2: XY = [1030, 368];
  g.bezier(busP0, busC1, busC2, busP1, P.gold, {st: 2.6, a: busA, t: mix(0.25, 1, tGpu), arrow: true, main: true});
  if (tGpu > 0.1) {
    stream(g, f, 1608, bezPts(busP0, busC1, busC2, busP1, 28), 66, 3, P.gold, busA, 5.4, 6.5);
  }
  ink(g, 'FPGA + GPU', 995, 356, 21, busA, P.gold, 'center', 'anchor', 700);
  ink(g, 'Attention Stream', 995, 424, 20, busA * 0.8, P.gloss);

  // ── Right Side: Matte MiniMax-H3 (33.1B DiT, BF16) Live Output Frame & Stereo Waves ──
  {
    const ha = a0 * h3Spot;
    const vx = 1190;
    const vy = 206;
    const vw = 544;
    const vh = 308; // exact 960:544 aspect ratio!

    // Gliding 1.5px gold SurroundingRectangle: locks 49.2M Bit-Exact metric -> glides to MiniMax-H3 viewport
    const gX = mix(402, vx - 8, tH3);
    const gY = mix(698, vy - 8, tH3);
    const gW = mix(226, vw + 16, tH3);
    const gH = mix(128, vh + 16, tH3);
    const gA = ramp(f, 1180, 30) * mix(0.8, 0.9, tH3);
    if (gA > 0.01) {
      surround(g, [gX, gY, gW, gH], P.gold, a0 * gA * 0.82, 1.5);
    }

    ink(g, 'MiniMax-H3 (33.1B DiT, BF16)', vx + vw / 2, 146, 25, ha, P.white, 'center', 'anchor', 700);
    ink(g, '开源多模态扩散模型实卡运行', vx + vw / 2, 178, 20, ha * 0.82, P.gloss);

    // Crisp matte 960x544 video viewport frame (zero glow!)
    g.rect([vx, vy, vw, vh], P.white, 1.8, ha, true);

    // Living diffusion-to-coherent harmonic visual inside viewport
    const denoise = tVid;
    const phase = f * 0.045;
    for (let w = 0; w < 5; w++) {
      const waveCol = [P.cyan, P.lightCyan, P.gold, P.green, P.purple][w];
      const baseLineY = vy + 62 + w * 48;
      const pts: XY[] = Array.from({length: 44}, (_, i) => {
        const u = i / 43;
        const x = vx + 18 + u * (vw - 36);
        const harmonic = Math.sin(u * Math.PI * (2.5 + w * 0.4) - phase + w) * (20 - w * 2);
        const jitter = (1 - denoise) * Math.sin(i * 17.3 + w * 9.1 + f * 0.15) * 14;
        return [x, baseLineY + harmonic * mix(0.3, 1, denoise) + jitter] as XY;
      });
      g.path(pts, waveCol, 2, ha * mix(0.35, 0.92, denoise));
    }

    // Playhead bar beneath viewport: 960 x 544 (0.00 s -> 5.17 s)
    const pbY = vy + vh + 26;
    hairline(g, vx, pbY, vx + vw, pbY, ha * 0.45, P.axis);
    const playT = mix(0.08, 1, tVid);
    g.line([vx, pbY, vx + vw * playT, pbY], P.gold, 3, ha);
    heroPulse(g, vx + vw * playT, pbY, 5.2, P.gold, ha, 6);
    const secStr = (5.17 * playT).toFixed(2);
    ink(g, `960 × 544 (${secStr} s / 5.17 s)`, vx + vw / 2, pbY + 32, 22, ha * mix(0.4, 1, tVid), P.gold, 'center', 'number', 700);

    // Synchronized Stereo Sine Waves (L in P.cyan, R in P.green, zero glow!)
    const audA = a0 * mix(0.24, 1, tAud);
    const ly = 668;
    const ry = 744;
    hairline(g, vx + 36, ly, vx + vw, ly, audA * 0.25);
    hairline(g, vx + 36, ry, vx + vw, ry, audA * 0.25);
    ink(g, 'L', vx + 12, ly, 20, audA, P.cyan, 'center', 'number', 700);
    ink(g, 'R', vx + 12, ry, 20, audA, P.green, 'center', 'number', 700);

    const makeStereo = (yc: number, freq: number, ph: number): XY[] =>
      Array.from({length: 56}, (_, i) => {
        const u = i / 55;
        const env = Math.sin(u * Math.PI);
        const y = yc + Math.sin(u * Math.PI * freq - f * 0.09 + ph) * 24 * env;
        return [vx + 36 + u * (vw - 36), y] as XY;
      });
    g.path(makeStereo(ly, 8, 0), P.cyan, 2.1, audA, true);
    g.path(makeStereo(ry, 8, 0.7), P.green, 2.1, audA, true);
    ink(g, 'Synchronized Stereo Audio', vx + vw / 2, 796, 20, audA * 0.85, P.gloss);
  }
}

// ── Scene 10: limitations_scaling_and_gaps (frames=1956, stable=[915, 1663]) ──
export function limitationsScalingAndGaps(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 22);
  g.camera(mix(1, 1.008, lin(f, 0, b.row.frames)), 0, 0, [960, 450]);

  cite(g, '§7, pp. 64–65', a0);

  // Word-timed spotlights for limitations 1-4 (1.0 active vs 0.24 neighbors)
  const t1 = ramp(f, 198, 28);
  const t2 = ramp(f, 534, 28);
  const t3 = ramp(f, 822, 28);
  const t4 = ramp(f, 1248, 28);

  const sp1 = spotlight(t1 * (1 - t2), 0.24);
  const sp2 = spotlight(t2 * (1 - t3), 0.24);
  const sp3 = spotlight(t3 * (1 - t4), 0.24);
  const sp4 = spotlight(t4, 0.24);

  // Ultra-quiet crosshair hairlines dividing 4 floating minimalist sketches directly on #000000
  hairline(g, 160, 456, 1760, 456, a0 * 0.16);
  hairline(g, 960, 96, 960, 822, a0 * 0.16);

  // Gliding 1.5px gold SurroundingRectangle tracking active limitation 1 -> 2 -> 3 -> 4
  const qBoxes: [number, number, number, number][] = [
    [210, 176, 600, 228],
    [1100, 176, 620, 228],
    [210, 504, 600, 290],
    [1060, 504, 665, 290],
  ];
  const qSteps = [t2, t3, t4];
  let qx = qBoxes[0][0];
  let qy = qBoxes[0][1];
  let qw = qBoxes[0][2];
  let qh = qBoxes[0][3];
  for (let i = 0; i < qSteps.length; i++) {
    qx = mix(qx, qBoxes[i + 1][0], qSteps[i]);
    qy = mix(qy, qBoxes[i + 1][1], qSteps[i]);
    qw = mix(qw, qBoxes[i + 1][2], qSteps[i]);
    qh = mix(qh, qBoxes[i + 1][3], qSteps[i]);
  }
  if (t1 > 0.01) {
    surround(g, [qx, qy, qw, qh], P.gold, a0 * t1 * 0.68, 1.5);
  }

  // ── 1) Pre-Training Scale & Coverage Headroom (Top-Left, cx=520, cy=268) ──
  {
    const a = a0 * sp1;
    const x0 = 260;
    const y0 = 248;
    const wFull = 500;
    const wM4 = 335 * mix(0.4, 1, t1);
    // Dashed frontier outline
    g.rect([x0, y0, wFull, 44], P.gloss, 1.4, a * 0.65, true, true);
    // Luminous gradient M4 coverage bar inside
    gradBar(g, [x0, y0, wM4, 44], P.blue, P.lightCyan, a * 0.9, {dir: 'x', line: P.white, st: 1.3, main: true});
    // Headroom bracket in gold
    g.line([x0 + wM4 + 6, y0 - 16, x0 + wFull, y0 - 16], P.gold, 2, a, true);
    ink(g, 'Headroom', x0 + (wM4 + wFull) / 2, y0 - 34, 20, a, P.gold, 'center', 'anchor', 700);
    ink(g, 'M4', x0 + wM4 / 2, y0 + 22, 20, a, P.white, 'center', 'anchor', 700);
    ink(g, '1. Pre-Training Scale & Coverage', 510, 338, 23, a, P.white, 'center', 'anchor', 700);
    ink(g, '预训练规模与领域覆盖缺口', 510, 372, 20, a * 0.82, P.gloss);
  }

  // ── 2) Mid-Training Data & Stage Eval Coverage (Top-Right, cx=1410, cy=268) ──
  {
    const a = a0 * sp2;
    const cy = 270;
    const xs = [1155, 1282, 1410, 1538, 1665];
    hairline(g, xs[0], cy, xs[4], cy, a * 0.45, P.axis);
    for (let i = 0; i < 5; i++) {
      const covered = i < 3;
      if (covered) {
        g.dot(xs[i], cy, 20, P.blue, a * 0.9, true);
        g.dot(xs[i], cy, 14, P.lightCyan, a * 0.82, false);
        g.path(arc(xs[i], cy, 20, 0, 2 * Math.PI, 32), P.white, 1.3, a);
        check(g, xs[i], cy, 16, P.bg, a);
      } else {
        g.path(arc(xs[i], cy, 20, 0, 2 * Math.PI, 32), P.gold, 1.8, a * 0.88, true, true);
        ink(g, '?', xs[i], cy, 22, a * 0.9, P.gold, 'center', 'anchor', 700);
      }
    }
    ink(g, '2. Mid-Training Data & Stage Evals', 1410, 338, 23, a, P.white, 'center', 'anchor', 700);
    ink(g, '中训数据体量与分阶段评测不足', 1410, 372, 20, a * 0.82, P.gloss);
  }

  // ── 3) Proprietary SWE Gap (Bottom-Left, cx=520, cy=620) ──
  {
    const a = a0 * sp3;
    const x0 = 260;
    const wTop = 490;
    const wM4 = 408 * mix(0.45, 1, t3);
    // Top proprietary bar
    gradBar(g, [x0, 560, wTop, 32], P.axis, P.gloss, a * 0.62, {dir: 'x', line: P.white, st: 1.15, main: true});
    ink(g, 'Top Proprietary', x0 + 12, 542, 20, a * 0.82, P.gloss, 'left');
    // M4 SWE luminous gradient bar
    gradBar(g, [x0, 616, wM4, 32], P.blue, P.lightCyan, a * 0.92, {dir: 'x', line: P.white, st: 1.3, main: true});
    ink(g, 'MiniMax-M4', x0 + 12, 668, 20, a, P.cyan, 'left', 'anchor', 700);
    // Honest coral gap bracket
    g.line([x0 + wM4 + 4, 632, x0 + wTop, 632], P.coral, 2.4, a, true);
    g.line([x0 + wTop, 594, x0 + wTop, 646], P.coral, 1.6, a * 0.8, false, false, true);
    tex(g, col(P.coral, '\\Delta'), x0 + (wM4 + wTop) / 2, 608, 24, {a});

    ink(g, '3. Proprietary SWE Gap (Table 2)', 510, 728, 23, a, P.white, 'center', 'anchor', 700);
    ink(g, '复杂软件工程距闭源前沿仍有差距', 510, 762, 20, a * 0.82, P.gloss);
  }

  // ── 4) Effort Allocation & Claim-Artifact Consistency (Bottom-Right, cx=1410, cy=620) ──
  {
    const a = a0 * sp4;
    const x0 = 1175;
    const wBar = 470;
    const wobble = Math.sin(f * 0.045) * 28;
    // Effort slider (1 focal hero pulse dot in Scene 10)
    hairline(g, x0, 564, x0 + wBar, 564, a * 0.5, P.axis);
    const sliderX = x0 + wBar * 0.52 + wobble;
    heroPulse(g, sliderX, 564, 9, P.gold, a, 6);
    ink(g, 'Adaptive Effort', 1410, 534, 20, a * 0.88, P.gold);

    // Claim vs Artifact alignment gate (luminous adjacent-hue gradient bars)
    const claimEnd = x0 + 380;
    const artEnd = x0 + 310 + 22 * Math.sin(f * 0.03);
    gradBar(g, [x0, 604, claimEnd - x0, 22], P.purple, P.magenta, a * 0.86, {dir: 'x', line: P.white, st: 1.15, main: false});
    gradBar(g, [x0, 644, artEnd - x0, 22], P.blue, P.green, a * 0.9, {dir: 'x', line: P.white, st: 1.15, main: true});
    ink(g, 'Claim', x0 - 12, 615, 20, a * 0.88, P.purple, 'right');
    ink(g, 'Artifact', x0 - 12, 655, 20, a * 0.88, P.green, 'right');
    // Vertical consistency check tick
    g.line([artEnd, 598, artEnd, 672], P.gold, 1.8, a * 0.85, false, false, true);
    g.line([claimEnd, 598, claimEnd, 672], P.coral, 1.8, a * 0.85, false, false, true);

    ink(g, '4. Effort & Claim–Artifact Consistency', 1410, 728, 23, a, P.white, 'center', 'anchor', 700);
    ink(g, '声明与实际产物严格一致性', 1410, 762, 20, a * 0.82, P.gloss);
  }
}

// ── Scene 11: limitations_cua_design_science_mopd (frames=2013, stable=[953, 1711]) ──
export function limitationsCuaDesignScienceMopd(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 22);
  g.camera(mix(1, 1.008, lin(f, 0, b.row.frames)), 0, 0, [960, 450]);

  cite(g, '§7, p. 65', a0);

  // Word-timed spotlights for limitations 5-8 (1.0 active vs 0.24 neighbors)
  const t5 = ramp(f, 228, 28);
  const t6 = ramp(f, 690, 28);
  const t7 = ramp(f, 1104, 28);
  const t8 = ramp(f, 1350, 28);

  const sp5 = spotlight(t5 * (1 - t6), 0.24);
  const sp6 = spotlight(t6 * (1 - t7), 0.24);
  const sp7 = spotlight(t7 * (1 - t8), 0.24);
  const sp8 = spotlight(t8, 0.24);

  hairline(g, 160, 456, 1760, 456, a0 * 0.16);
  hairline(g, 960, 96, 960, 822, a0 * 0.16);

  // Gliding 1.5px gold SurroundingRectangle tracking active limitation 5 -> 6 -> 7 -> 8
  const qBoxes: [number, number, number, number][] = [
    [185, 174, 560, 236],
    [1160, 174, 500, 236],
    [350, 504, 465, 306],
    [1120, 476, 585, 334],
  ];
  const qSteps = [t6, t7, t8];
  let qx = qBoxes[0][0];
  let qy = qBoxes[0][1];
  let qw = qBoxes[0][2];
  let qh = qBoxes[0][3];
  for (let i = 0; i < qSteps.length; i++) {
    qx = mix(qx, qBoxes[i + 1][0], qSteps[i]);
    qy = mix(qy, qBoxes[i + 1][1], qSteps[i]);
    qw = mix(qw, qBoxes[i + 1][2], qSteps[i]);
    qh = mix(qh, qBoxes[i + 1][3], qSteps[i]);
  }
  if (t5 > 0.01) {
    surround(g, [qx, qy, qw, qh], P.gold, a0 * t5 * 0.68, 1.5);
  }

  // ── 5) Desktop CUA Latency vs Human & Windows Focus (Top-Left, cx=510) ──
  {
    const a = a0 * sp5;
    const x0 = 285;
    // Skilled Human fast track
    gradBar(g, [x0, 204, 210, 28], P.blue, P.green, a * 0.9, {dir: 'x', line: P.white, st: 1.25, main: true});
    ink(g, 'Human', x0 - 16, 218, 20, a, P.green, 'right', 'anchor', 700);
    // Desktop CUA slower track with Windows input/focus contention ticks
    const cuaW = 425 * mix(0.45, 1, t5);
    gradBar(g, [x0, 260, cuaW, 28], P.coral, P.orange, a * 0.88, {dir: 'x', line: P.white, st: 1.25, main: true});
    ink(g, 'CUA', x0 - 16, 274, 20, a, P.orange, 'right', 'anchor', 700);
    // Focus contention notches
    for (const fx of [x0 + 165, x0 + 305]) {
      g.line([fx, 252, fx, 296], P.coral, 2.6, a);
      g.dot(fx, 250, 3.8, P.coral, a);
    }
    ink(g, 'Windows Focus Contention', x0 + 235, 306, 18, a * 0.85, P.coral, 'center', 'source');
    ink(g, '5. Desktop CUA Latency & Focus', 510, 348, 23, a, P.white, 'center', 'anchor', 700);
    ink(g, '桌面操作效率与焦点冲突', 510, 382, 20, a * 0.82, P.gloss);
  }

  // ── 6) Organic Realism & AAA Scale (Top-Right, cx=1410) ──
  {
    const a = a0 * sp6;
    // Left crisp geometric hexagon (Code-driven rigid) with dual-tone jewel fill
    const hx = 1265;
    const hy = 248;
    const hexPts: XY[] = Array.from({length: 6}, (_, i) => {
      const q = (i * Math.PI) / 3 - Math.PI / 6;
      return [hx + 52 * Math.cos(q), hy + 52 * Math.sin(q)] as XY;
    });
    g.poly(hexPts, {fill: P.lightCyan, fill2: P.blue, line: P.white, st: 1.4, a: a * 0.9, fillAlpha: 0.44, main: true});
    ink(g, 'Rigid', hx, hy, 20, a, P.cyan, 'center', 'anchor', 700);

    // Arrow toward organic flowing spline curve (AAA scale)
    g.line([1335, hy, 1415, hy], P.gloss, 1.8, a * 0.72, true, false, true);

    const ox = 1545;
    const orgPts: XY[] = Array.from({length: 49}, (_, i) => {
      const q = (i / 48) * 2 * Math.PI;
      const r = 46 + 11 * Math.sin(q * 3 + f * 0.03) + 6 * Math.cos(q * 5 - f * 0.02);
      return [ox + r * Math.cos(q), hy + r * Math.sin(q)] as XY;
    });
    g.poly(orgPts, {fill: P.purple, fill2: P.magenta, a: a * 0.9, fillAlpha: 0.22, main: false});
    g.path(orgPts, P.purple, 2.2, a * 0.9, true, true);
    ink(g, 'Organic', ox, hy, 20, a, P.purple, 'center', 'anchor', 700);

    ink(g, '6. Organic Realism & AAA Scale', 1410, 348, 23, a, P.white, 'center', 'anchor', 700);
    ink(g, '有机体写实与 AAA 物理规模局限', 1410, 382, 20, a * 0.82, P.gloss);
  }

  // ── 7) Scientific Breadth & Depth Wedge (Bottom-Left, cx=510) ──
  {
    const a = a0 * sp7;
    const cx = 510;
    const cy = 626;
    const rOut = 92;
    const rIn = 46 * mix(0.5, 1, t7);
    // Dashed frontier science horizon circle
    g.path(arc(cx, cy, rOut, 0, 2 * Math.PI, 64), P.gloss, 1.4, a * 0.48, true, true);
    // Early-stage dual-tone gradient blue wedge inside
    const wPts: XY[] = [[cx, cy], ...arc(cx, cy, rIn, -Math.PI * 0.75, -Math.PI * 0.15, 24)];
    g.poly(wPts, {fill: P.lightCyan, fill2: P.blue, line: P.white, st: 1.35, a: a * 0.92, fillAlpha: 0.84, main: true});
    ink(g, 'Early-Stage', cx + 122, cy - 26, 20, a, P.cyan, 'left', 'anchor', 700);
    ink(g, 'Frontier Horizon', cx + 122, cy + 12, 20, a * 0.72, P.gloss, 'left');

    ink(g, '7. Scientific Breadth & Depth', 510, 748, 23, a, P.white, 'center', 'anchor', 700);
    ink(g, '科学探索广度与深度尚处早期', 510, 782, 20, a * 0.82, P.gloss);
  }

  // ── 8) Consolidated M4 vs Individual Specialist Peaks under MOPD (Bottom-Right, cx=1410) ──
  {
    const a = a0 * sp8;
    const x0 = 1175;
    const baseY = 678;
    const peaks = [148, 162, 138, 168, 152, 144];
    const m4Vals = [126, 132, 128, 134, 130, 124];
    const step = 92;

    hairline(g, x0 - 16, baseY, x0 + (peaks.length - 1) * step + 28, baseY, a * 0.5, P.axis);
    const peakPts: XY[] = [];
    const m4Pts: XY[] = [];

    for (let i = 0; i < peaks.length; i++) {
      const x = x0 + i * step;
      const py = baseY - peaks[i];
      const my = baseY - m4Vals[i] * mix(0.45, 1, t8);
      peakPts.push([x, py]);
      m4Pts.push([x, my]);
      hairline(g, x, py, x, baseY, a * 0.22, P.axis);
      g.dot(x, py, 5.5, P.gold, a, true);
      g.dot(x, my, 5.5, P.cyan, a, true);
    }
    g.path(peakPts, P.gold, 1.8, a * 0.85, false, true);
    g.path(m4Pts, P.cyan, 2.4, a, true);
    // 1 restrained focal hero pulse gliding along the unified M4 MOPD curve
    packet(g, m4Pts, cycle(f, 120), P.cyan, a, 5.2, 6);

    ink(g, '28 Specialist Peaks', 1290, 500, 20, a, P.gold, 'center', 'anchor', 700);
    ink(g, 'Unified M4 (MOPD)', 1545, 500, 20, a, P.cyan, 'center', 'anchor', 700);

    ink(g, '8. Hero Run Scale & MOPD Conflicts', 1410, 748, 23, a, P.white, 'center', 'anchor', 700);
    ink(g, '合一模型暂未全项追平单科峰值', 1410, 782, 20, a * 0.82, P.gloss);
  }
}

// ── Scene 12: two_part_grand_synthesis (frames=2240, holdFrames=90, stable=[1029, 1904]) ──
export function twoPartGrandSynthesis(g: Stage, b: Clock) {
  const f = b.frame;
  const a0 = ramp(f, 0, 24);
  g.camera(mix(1, 1.015, lin(f, 0, b.row.frames)), 0, 0, [960, 460]);

  // Word-timed beats
  const tP1 = ramp(f, 150, 48);
  const tMsa = ramp(f, 324, 34);
  const tPower = ramp(f, 534, 34);
  const tScale = ramp(f, 876, 34);

  const tP2 = ramp(f, 1038, 48);
  const tMsynth = ramp(f, 1200, 34);
  const tMopd = ramp(f, 1356, 34);
  const tForge = ramp(f, 1728, 34);

  const tRegime = ramp(f, 1848, 140); // Rising dashed trajectory into Unexplored Compute Regime

  // Spotlight envelopes: Part 1 (1.0 vs 0.24) -> Part 2 (1.0 vs 0.24) -> Unified Finale (both 1.0)
  const leftSpot = spotlight(1 - tP2 + tRegime, 0.24);
  const rightSpot = spotlight(tP2, 0.24);

  const cx = 960;
  const cy = 535;

  // Quiet 3D perspective compute-regime floor grid for grand finale depth (alpha <= 0.19, zero line-hits)
  const camFin = makeCam3D({
    yaw: -0.52 + 0.05 * Math.sin(f / 200),
    pitch: 0.36,
    dist: 6.8,
    cx,
    cy: 500,
    scale: 600,
  });
  drawGrid3D(g, camFin, {
    xRange: [-2.5, 2.5],
    yRange: [-1.5, 1.5],
    z: -0.45,
    stepX: 0.625,
    stepY: 0.5,
    color: P.blue,
    borderColor: P.cyan,
    a: a0 * 0.13,
    borderAlpha: a0 * 0.19,
    st: 1.0,
    main: false,
  });

  // Gliding 1.5px gold SurroundingRectangle: Part 1 -> Part 2 -> MiniMax-M4 Core Emblem
  const sBoxes: [number, number, number, number][] = [
    [168, 260, 444, 86],
    [1308, 260, 444, 86],
    [cx - 150, cy - 69, 300, 138],
  ];
  const gx = mix(mix(sBoxes[0][0], sBoxes[1][0], tP2), sBoxes[2][0], tRegime);
  const gy = mix(mix(sBoxes[0][1], sBoxes[1][1], tP2), sBoxes[2][1], tRegime);
  const gw = mix(mix(sBoxes[0][2], sBoxes[1][2], tP2), sBoxes[2][2], tRegime);
  const gh = mix(mix(sBoxes[0][3], sBoxes[1][3], tP2), sBoxes[2][3], tRegime);
  if (tP1 > 0.01) {
    surround(g, [gx, gy, gw, gh], P.gold, a0 * tP1 * 0.78, 1.5);
  }

  // ── Left Sweeping Arc: Part 1 Silicon-Aware Foundation ──
  const leftArc = bezPts([200, 742], [290, 420], [540, 460], [cx - 148, cy], 56);
  {
    const a = a0 * leftSpot;
    const drawn = trace(leftArc, mix(0.25, 1, tP1));
    if (drawn.length >= 2) {
      g.path(drawn, P.cyan, 3.2, a, true);
    }
    if (tP1 > 0.3) {
      stream(g, f, 240, leftArc, 130, 3, P.cyan, a * 0.9, 4.6);
    }
    ink(g, 'Part 1: Silicon-Aware Foundation', 390, 290, 24, a * mix(0.4, 1, tP1), P.cyan, 'center', 'anchor', 700);
    ink(g, '硬件约束下的极限底座', 390, 322, 20, a * 0.82, P.gloss);

    const leftNodes = [
      {u: 0.14, t: tMsa, label: 'MSA2 / MFlashKV', sub: 'HBM Wall', ox: -16, oy: 44, align: 'left' as const},
      {u: 0.50, t: tPower, label: 'MagiSparse, AFD, MegaEngine', sub: 'Power Wall', ox: -12, oy: -48, align: 'center' as const},
      {u: 0.80, t: tScale, label: '24K → 1M Sparse', sub: 'Context Scaling', ox: -22, oy: 52, align: 'center' as const},
    ];
    for (const nd of leftNodes) {
      const pt = trace(leftArc, nd.u);
      const [nx, ny] = pt[pt.length - 1];
      const na = a * mix(0.32, 1, nd.t);
      g.dot(nx, ny, 7, P.cyan, na, true);
      g.dot(nx, ny, 2.8, P.white, na);
      ink(g, nd.label, nx + nd.ox, ny + nd.oy, 20, na, P.white, nd.align, 'anchor', 700);
      ink(g, nd.sub, nx + nd.ox, ny + nd.oy + 28, 20, na * 0.78, P.lightCyan, nd.align);
    }
  }

  // ── Right Sweeping Arc: Part 2 Continuous RL Scaling ──
  const rightArc = bezPts([1720, 742], [1630, 420], [1380, 460], [cx + 148, cy], 56);
  {
    const a = a0 * rightSpot;
    const drawn = trace(rightArc, mix(0.22, 1, tP2));
    if (drawn.length >= 2) {
      g.path(drawn, P.gold, 3.2, a, true);
    }
    if (tP2 > 0.3) {
      stream(g, f, 1080, rightArc, 130, 3, P.gold, a * 0.9, 4.6);
    }
    ink(g, 'Part 2: Continuous RL Engine', 1530, 290, 24, a * mix(0.35, 1, tP2), P.gold, 'center', 'anchor', 700);
    ink(g, '21% 算力的持续 RL 飞轮', 1530, 322, 20, a * 0.82, P.gloss);

    const rightNodes = [
      {u: 0.14, t: tMsynth, label: 'MSynth / Mill', sub: 'Verifiable Tasks', ox: 16, oy: 44, align: 'right' as const},
      {u: 0.50, t: tMopd, label: '28 Specialists → MOPD', sub: '21% RL Compute', ox: 12, oy: -48, align: 'center' as const},
      {u: 0.80, t: tForge, label: 'Forge / MSA Chip', sub: 'End-to-End Co-Design', ox: 22, oy: 52, align: 'center' as const},
    ];
    for (const nd of rightNodes) {
      const pt = trace(rightArc, nd.u);
      const [nx, ny] = pt[pt.length - 1];
      const na = a * mix(0.32, 1, nd.t);
      g.dot(nx, ny, 7, P.gold, na, true);
      g.dot(nx, ny, 2.8, P.white, na);
      ink(g, nd.label, nx + nd.ox, ny + nd.oy, 20, na, P.white, nd.align, 'anchor', 700);
      ink(g, nd.sub, nx + nd.ox, ny + nd.oy + 28, 20, na * 0.78, P.gold, nd.align);
    }
  }

  // ── Center Crisp White-Bordered MiniMax-M4 Emblem with Jewel Gradient Accents (ZERO glow on rects!) ──
  {
    const ew = 284;
    const eh = 122;
    const ex = cx - ew / 2;
    const ey = cy - eh / 2;
    // Solid black backing + subtle dual-tone jewel interior + crisp 2.2px white border
    g.poly(
      [
        [ex, ey],
        [ex + ew, ey],
        [ex + ew, ey + eh],
        [ex, ey + eh],
      ],
      {fill: P.bg, line: P.white, st: 2.2, a: a0, fillAlpha: 1, main: true},
    );
    g.poly(
      [
        [ex + 2, ey + 2],
        [ex + ew - 2, ey + 2],
        [ex + ew - 2, ey + eh - 2],
        [ex + 2, ey + eh - 2],
      ],
      {fill: P.blue, fill2: P.purple, a: a0, fillAlpha: 0.18, main: false},
    );
    // Luminous horizontal jewel top & bottom accent rails (strictly glow = 0)
    gradBar(g, [ex + 8, ey + 7, ew - 16, 4], P.cyan, P.gold, a0 * mix(0.55, 0.95, tRegime), {
      dir: 'x',
      line: P.white,
      st: 0,
      main: false,
    });
    gradBar(g, [ex + 8, ey + eh - 11, ew - 16, 4], P.blue, P.purple, a0 * mix(0.55, 0.95, tRegime), {
      dir: 'x',
      line: P.white,
      st: 0,
      main: false,
    });
    surround(g, [ex + 7, ey + 7, ew - 14, eh - 14], P.gold, a0 * mix(0.45, 0.95, tRegime), 1.2);
    ink(g, 'MiniMax-M4', cx, cy - 16, 34, a0, P.white, 'center', 'anchor', 700);
    ink(g, '2.74T · 66B · 1M', cx, cy + 28, 23, a0, P.gold, 'center', 'number', 700);
  }

  // ── Rising Dashed Trajectory into the Unexplored Compute Regime (hero glow = 6..7 on frontier tip!) ──
  {
    const solidCurve = bezPts([cx, cy - 61], [cx + 25, 340], [cx + 150, 260], [cx + 290, 212], 32);
    const dashedCurve = bezPts([cx + 290, 212], [cx + 435, 162], [cx + 585, 134], [cx + 735, 118], 36);

    const ra = a0 * mix(0.18, 1, tRegime);
    const sDrawn = trace(solidCurve, clamp(tRegime * 1.8));
    if (sDrawn.length >= 2) {
      g.path(sDrawn, P.gold, 2.8, ra, true);
    }
    if (tRegime > 0.2) {
      packet(g, solidCurve, cycle(f, 110), P.gold, ra * 0.9, 4.8, 5.5);
    }
    const dProgress = clamp((tRegime - 0.35) / 0.65);
    const dDrawn = trace(dashedCurve, mix(0.12, 1, dProgress));
    if (dDrawn.length >= 2) {
      g.path(dDrawn, P.gold, 2.6, ra, true, true);
      if (dProgress > 0.2) {
        const tip = dDrawn[dDrawn.length - 1];
        const prev = dDrawn[dDrawn.length - 2];
        arrowHead(g, tip, tip[0] - prev[0], tip[1] - prev[1], P.gold, ra, 11);
        heroPulse(g, tip[0], tip[1], 5.6, P.gold, ra, 7);
      }
    }
    // Clean coordinate horizon hairlines hinting at the compute frontier
    hairline(g, cx + 290, 212, cx + 740, 212, a0 * tRegime * 0.24, P.axis, true);
    ink(g, 'Unexplored Compute Regime', cx + 490, 82, 26, a0 * mix(0.2, 1, tRegime), P.gold, 'center', 'anchor', 700);
    ink(g, '迈向未探索算力前沿', cx + 490, 116, 21, a0 * mix(0.18, 0.88, tRegime), P.white);
  }

  // Quiet bottom synthesis line (well above y=890 subtitle safety zone)
  ink(
    g,
    'End-to-End Co-Design under Real Compute Constraints',
    cx,
    826,
    22,
    a0 * mix(0.28, 0.92, tRegime),
    P.gloss,
  );
  // Keep fmt referenced cleanly if needed
  void fmt;
}
