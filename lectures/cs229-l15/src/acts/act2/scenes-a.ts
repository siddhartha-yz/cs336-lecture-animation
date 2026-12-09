// CS229 L15 Act 2 (Scenes s11..s15): Sequence Space, Chain Rule Question & Decomposition, Embeddings & BOS.
// 100% Pure English True 3B1B v4 Canvas: zero CJK, zero g.glass, zero camera jitter, zero text clutter.
import {Clock, Stage, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  crossfade,
  drawBracket,
  drawCross,
  drawGlowDot,
  drawRing,
  onAt,
  phaseSwap,
} from '../../kit';
import {
  drawArrow3D,
  drawEmbeddingStrip,
  drawMiniHistogram,
  drawStageBox,
  drawTokenNode,
  tex,
} from './helpers';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// s11: Astronomical Sequence Space (|V|^T 3D combinatorial tree + overflow)
// ---------------------------------------------------------------------------
function s11AstronomicalSequenceSpace(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tPos1 = onAt(b, 640, 48);
  const tPos2 = onAt(b, 930, 48);
  const tPos3 = onAt(b, 1210, 52);
  const tTotal = onAt(b, 1440, 50);
  const tConcrete = onAt(b, 1930, 72);
  const tMillion = onAt(b, 2390, 48);
  const tOverflow = onAt(b, 2480, 64);

  // Smooth monotonic 3D camera orbit (zero idle oscillation; settles cleanly at f=2100)
  const orbitT = onAt(b, 160, 1940);
  const cam = makeCam3D({
    yaw: mix(-0.74, -0.44, orbitT),
    pitch: mix(0.36, 0.28, orbitT),
    dist: 6.4,
    cx: 620,
    cy: 425,
    scale: 810,
    target: [0, 0, 0.35],
  });

  // 3D base coordinate floor at z = -0.95 (projects comfortably above y=820)
  drawGrid3D(g, cam, {
    xRange: [-1.8, 1.8],
    yRange: [-1.8, 1.8],
    z: -0.95,
    stepX: 0.72,
    stepY: 0.72,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.28,
    borderAlpha: intro * 0.65,
    main: true,
  });

  // 3D Branching Combinatorial Tree: root -> t=1 (5) -> t=2 (15) -> t=3 (45)
  const root: Vec3 = [0, 0, 1.75];
  const rootS = cam.project(root);

  const l1Count = 5;
  const l1Nodes: Vec3[] = [];
  for (let i = 0; i < l1Count; i++) {
    const ang = (i / l1Count) * Math.PI * 2 + 0.25;
    l1Nodes.push([Math.cos(ang) * 0.80, Math.sin(ang) * 0.80, 0.85]);
  }

  for (let i = 0; i < l1Count; i++) {
    const p1 = l1Nodes[i];
    const grow = ease((tPos1 - i * 0.06) / 0.7);
    if (grow > 0.01) {
      drawArrow3D(g, cam, root, p1, P.cyan, {
        st: 2.6,
        a: intro * 0.92,
        t: grow,
        glow: 6,
        arrow: false,
        main: true,
      });
      if (grow > 0.85) {
        const s1 = cam.project(p1);
        if (s1.visible) {
          drawGlowDot(g, s1.x, s1.y, 6.2, P.cyan, {a: intro * ease((grow - 0.85) / 0.15), glow: 10});
        }
      }
    }

    if (tPos2 > 0.01) {
      const baseAng = (i / l1Count) * Math.PI * 2 + 0.25;
      for (let j = -1; j <= 1; j++) {
        const ang2 = baseAng + j * 0.34;
        const p2: Vec3 = [Math.cos(ang2) * 1.34, Math.sin(ang2) * 1.34, -0.04];
        const g2 = ease((tPos2 - (i * 0.05 + (j + 1) * 0.04)) / 0.65);
        if (g2 > 0.01) {
          drawArrow3D(g, cam, p1, p2, P.gold, {
            st: 1.8,
            a: intro * 0.78,
            t: g2,
            arrow: false,
            main: true,
          });
          if (g2 > 0.85) {
            const s2 = cam.project(p2);
            if (s2.visible) {
              g.dot(s2.x, s2.y, 4.0, P.gold, intro * 0.92, false, 6);
            }
          }
        }

        if (tPos3 > 0.01) {
          for (let k = -1; k <= 1; k++) {
            const ang3 = ang2 + k * 0.15;
            const rad3 = 1.72 + (k === 0 ? 0.10 : -0.05);
            const p3: Vec3 = [Math.cos(ang3) * rad3, Math.sin(ang3) * rad3, -0.90];
            const g3 = ease((tPos3 - (i * 0.04 + (j + 1) * 0.03)) / 0.68);
            if (g3 > 0.01) {
              const col3 = k === 0 ? P.coral : P.orange;
              drawArrow3D(g, cam, p2, p3, col3, {
                st: 1.25,
                a: intro * 0.62,
                t: g3,
                arrow: false,
                main: true,
              });
              if (g3 > 0.85) {
                const s3 = cam.project(p3);
                if (s3.visible) {
                  g.dot(s3.x, s3.y, 2.7, col3, intro * 0.85, false, 4);
                }
              }
            }
          }
        }
      }
    }
  }

  if (rootS.visible) {
    drawGlowDot(g, rootS.x, rootS.y, 8.5, P.white, {a: intro, glow: 14, main: true});
  }

  const ringSpecs: readonly [number, number, string, number][] = [
    [0.80, 0.85, P.cyan, tPos1],
    [1.34, -0.04, P.gold, tPos2],
    [1.72, -0.90, P.coral, tPos3],
  ];
  for (const [rad, z, col, prog] of ringSpecs) {
    if (prog > 0.2) {
      const pts: Vec3[] = [];
      for (let s = 0; s <= 40; s++) {
        const th = (s / 40) * Math.PI * 2;
        pts.push([Math.cos(th) * rad, Math.sin(th) * rad, z]);
      }
      drawCurve3D(g, cam, pts, col, {
        st: 1.4,
        a: intro * ease((prog - 0.2) / 0.8) * 0.45,
        dashed: true,
      });
    }
  }

  // Left vertical depth ruler (t = 0..T)
  const rulerX = 118;
  g.line([rulerX, 200, rulerX, 710], P.axis, 1.8, intro * 0.75, true, true);
  g.tex('t = 0', rulerX - 18, 200, 22, 'formula', {color: P.gloss, a: intro * 0.85, align: 'right', write: 1});
  g.tex('t = 1', rulerX - 18, 330, 22, 'formula', {color: P.cyan, a: intro * tPos1, align: 'right', write: 1});
  g.tex('t = 2', rulerX - 18, 465, 22, 'formula', {color: P.gold, a: intro * tPos2, align: 'right', write: 1});
  g.tex('t = 3', rulerX - 18, 600, 22, 'formula', {color: P.coral, a: intro * tPos3, align: 'right', write: 1});
  g.tex('t = T', rulerX - 18, 710, 22, 'formula', {color: P.coral, a: intro * tTotal, align: 'right', write: 1});

  g.tex('\\times |\\mathcal{V}|', 155, 330, 24, 'formula', {color: P.cyan, a: intro * tPos1 * 0.9, align: 'left', write: 1});
  g.tex('\\times |\\mathcal{V}|', 155, 465, 24, 'formula', {color: P.gold, a: intro * tPos2 * 0.9, align: 'left', write: 1});
  g.tex('\\times |\\mathcal{V}|', 155, 600, 24, 'formula', {color: P.coral, a: intro * tPos3 * 0.9, align: 'left', write: 1});

  // Right stage: equation evolution + overflowing flat probability table
  const rx = 1485;
  const tDistWrite = onAt(b, 380, 52);
  g.tex('p(x_1, x_2, \\dots, x_T)', rx, 124, 42, 'formula', {
    color: P.white,
    a: intro * onAt(b, 360, 24),
    write: tDistWrite,
  });

  g.text('Support Size', rx, 198, 24, 'anchor', {
    color: P.gloss,
    a: intro * onAt(b, 370, 28) * 0.85,
  });

  const [symA, concA] = phaseSwap(tConcrete);
  if (tTotal > 0.01 && symA > 0.01) {
    g.tex('|\\mathcal{V}|^T', rx, 294, 74, 'formula', {
      color: P.coral,
      a: intro * symA,
      write: tTotal,
      glow: 12,
    });
  }
  if (concA > 0.01) {
    g.tex(`|\\mathcal{V}|^T \\approx (\\textcolor{${P.cyan}}{248{,}320})^{\\textcolor{${P.gold}}{10{,}000}}`, rx, 288, 39, 'formula', {
      color: P.white,
      a: intro * concA,
      write: 1,
      glow: 6,
    });
  }
  if (tMillion > 0.01) {
    g.tex(`\\longrightarrow\\; (\\textcolor{${P.cyan}}{248{,}320})^{\\textcolor{${P.coral}}{10^{6}}}`, rx, 364, 35, 'formula', {
      color: P.coral,
      a: intro * tMillion,
      write: 1,
      glow: 8,
    });
  }

  // Lower-right: Flat Probability Table overflowing its capacity frame
  const tblX = 1175;
  const tblY = 468;
  const tblW = 585;
  const tblH = 285;
  drawStageBox(g, tblX, tblY, tblW, tblH, P.axis, {
    a: intro * 0.85,
    st: 2.0,
    dashed: true,
    main: true,
  });
  g.text('Flat Probability Table', tblX + tblW * 0.5, tblY - 22, 23, 'anchor', {
    color: P.gloss,
    a: intro * 0.9,
  });

  const rowCount = 7;
  const rowFillProg = onAt(b, 520, 900);
  const overflowGrow = tOverflow;
  for (let r = 0; r < rowCount; r++) {
    const ry = tblY + 22 + r * 36;
    const ra = ease((rowFillProg - r * 0.09) / 0.35);
    if (ra > 0.01) {
      const barBaseW = mix(140, 520, ease((r + 1) / rowCount));
      const extraOverflow = r >= 4 ? overflowGrow * (58 + (r - 3) * 32) : 0;
      const clampedW = Math.min(675, barBaseW + extraOverflow);
      const [cA, cB] = crossfade(overflowGrow);
      g.data([tblX + 24, ry, clampedW, 22], P.blue, intro * ra * cA * 0.72);
      g.data([tblX + 24, ry, clampedW, 22], P.coral, intro * ra * cB * 0.90, r >= 5 ? 12 : 0);
    }
  }

  g.text('Combinatorial Explosion', 620, 822, 28, 'anchor', {
    color: P.coral,
    a: intro * tPos3 * 0.95,
    weight: 700,
  });
  if (overflowGrow > 0.05) {
    g.tex('\\gg 10^{50{,}000}\\text{ entries}', rx, 816, 30, 'formula', {
      color: P.gold,
      a: intro * overflowGrow,
      write: 1,
      glow: 8,
    });
  }
}

// ---------------------------------------------------------------------------
// s12: Chain Rule Question (Question Scene #1 · 180f Golden Countdown Arc)
// Keep (880..1040, 770..885) 100% unobstructed; settle cleanly before f=2660!
// ---------------------------------------------------------------------------
function s12ChainRuleQuestion(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tFlat = onAt(b, 260, 55);
  const tDep = onAt(b, 1320, 60);
  const tBridge = onAt(b, 1840, 68);
  const tSlots = onAt(b, 2380, 64);

  g.tex(`\\textcolor{${P.coral}}{p(x_1, \\dots, x_T)}\\;\\xrightarrow{\\;\\textcolor{${P.gold}}{?}\\;}\\;\\textcolor{${P.cyan}}{T\\text{ factors of }|\\mathcal{V}|}`, 960, 102, 40, 'formula', {
    color: P.white,
    a: intro,
    write: 1,
  });

  // LEFT MONOLITH: Impossible Flat Table |V|^T (x: 120..650, y: 195..680)
  const lx = 120;
  const ly = 195;
  const lw = 530;
  const lh = 485;
  g.poly(
    [
      [lx, ly],
      [lx + lw, ly],
      [lx + lw, ly + lh],
      [lx, ly + lh],
    ],
    {fill: P.coral, line: P.coral, st: 2.6, a: intro, fillAlpha: 0.14, glow: 10 * tFlat, main: true},
  );
  const strata = 24;
  for (let i = 0; i < strata; i++) {
    const sy = ly + 18 + (i / (strata - 1)) * (lh - 36);
    const wave = 0.55 + 0.4 * Math.sin(i * 1.7 + 0.6);
    g.line(
      [lx + 22, sy, lx + 22 + (lw - 44) * wave, sy],
      i % 4 === 0 ? P.orange : P.coral,
      2.2,
      intro * mix(0.28, 0.72, tFlat),
      false,
      false,
    );
  }
  g.poly(
    [
      [lx + 125, ly + 180],
      [lx + lw - 125, ly + 180],
      [lx + lw - 125, ly + 305],
      [lx + 125, ly + 305],
    ],
    {fill: P.bg, line: P.coral, st: 2.0, a: intro * 0.94, fillAlpha: 0.92, main: false},
  );
  g.tex('|\\mathcal{V}|^T', lx + lw * 0.5, ly + 242, 66, 'formula', {
    color: P.coral,
    a: intro,
    write: 1,
    glow: 12,
  });
  g.text('Flat Table', lx + lw * 0.5, 718, 28, 'anchor', {
    color: P.coral,
    a: intro * 0.95,
    weight: 700,
  });

  // RIGHT SLOTS: T sleek cyan categorical distributions of size |V| (x: 1270..1800, y: 195..680)
  const rx = 1270;
  const ry = 195;
  const rw = 530;
  const rh = 485;
  drawStageBox(g, rx, ry, rw, rh, P.cyan, {
    a: intro * mix(0.45, 1, tSlots),
    st: 2.4,
    glow: 10 * tSlots,
    main: true,
  });

  const slotCount = 5;
  const slotGap = 18;
  const slotW = (rw - 48 - slotGap * (slotCount - 1)) / slotCount;
  const slotLabels = [tex('x_1'), tex('x_2'), tex('x_3'), tex('\\cdots'), tex('x_T')];
  for (let s = 0; s < slotCount; s++) {
    const sx = rx + 24 + s * (slotW + slotGap);
    const sa = intro * mix(0.35, 1, ease((tSlots - s * 0.08) / 0.65));
    if (s === 3) {
      g.tex('\\cdots', sx + slotW * 0.5, ry + rh * 0.5, 42, 'formula', {
        color: P.gloss,
        a: sa,
        write: 1,
      });
    } else {
      g.rect([sx, ry + 54, slotW, rh - 118], P.cyan, 1.8, sa * 0.9, true);
      const barVals = [0.28, 0.76, 0.45, 0.92, 0.34, 0.61];
      const barAreaH = rh - 140;
      for (let k = 0; k < barVals.length; k++) {
        const by = ry + 68 + k * (barAreaH / barVals.length);
        const bw = (slotW - 14) * barVals[(k + s * 2) % barVals.length];
        g.data([sx + 7, by, bw, 16], k === (s + 1) % barVals.length ? P.gold : P.lightCyan, sa * 0.85);
      }
      g.tex(slotLabels[s], sx + slotW * 0.5, ry + rh - 30, 26, 'formula', {
        color: P.white,
        a: sa,
        write: 1,
      });
    }
  }
  g.tex('|\\mathcal{V}|', rx + rw - 38, ry + 27, 26, 'formula', {
    color: P.cyan,
    a: intro * mix(0.5, 1, tSlots),
    align: 'right',
    write: 1,
  });

  if (tDep > 0.01) {
    const slotCenter = (idx: number) => rx + 24 + idx * (slotW + slotGap) + slotW * 0.5;
    const x1c = slotCenter(0);
    const x2c = slotCenter(1);
    const x3c = slotCenter(2);
    const xTc = slotCenter(4);
    const arcY = ry - 2;
    g.bezier([x1c, arcY], [x1c + 20, arcY - 38], [x2c - 20, arcY - 38], [x2c, arcY], P.gold, {
      st: 2.2,
      a: intro * tDep * 0.92,
      t: tDep,
      arrow: true,
      glow: 6,
    });
    g.bezier([x1c, arcY], [x1c + 55, arcY - 68], [x3c - 55, arcY - 68], [x3c, arcY], P.lightCyan, {
      st: 2.0,
      a: intro * tDep * 0.88,
      t: tDep,
      arrow: true,
    });
    g.bezier([x1c, arcY], [x1c + 115, arcY - 98], [xTc - 115, arcY - 98], [xTc, arcY], P.cyan, {
      st: 2.2,
      a: intro * tDep * 0.90,
      t: tDep,
      arrow: true,
      dashed: true,
      glow: 6,
    });
  }
  g.text('Manageable Factors', rx + rw * 0.5, 718, 28, 'anchor', {
    color: P.cyan,
    a: intro * mix(0.5, 1, tSlots),
    weight: 700,
  });

  // CENTER GOLDEN BRIDGE + QUESTION GLYPH `?` (strictly y <= 600, keeping y=745..890 spotless!)
  const bridgeA = intro * mix(0.32, 1, tBridge);
  const bx0 = lx + lw + 18;
  const bx1 = rx - 18;
  const byMid = 438;
  g.bezier(
    [bx0, byMid],
    [bx0 + 135, byMid - 95],
    [bx1 - 135, byMid - 95],
    [bx1, byMid],
    P.gold,
    {st: 3.4, a: bridgeA, t: mix(0.4, 1, tBridge), arrow: true, glow: 12 * tBridge, main: true},
  );
  g.bezier(
    [bx0, byMid],
    [bx0 + 135, byMid + 95],
    [bx1 - 135, byMid + 95],
    [bx1, byMid],
    P.gold,
    {st: 2.4, a: bridgeA * 0.65, t: mix(0.4, 1, tBridge), dashed: true},
  );

  g.dot(960, byMid, 62, P.bg, bridgeA, false);
  drawRing(g, 960, byMid, 62, P.gold, {st: 3.6, a: bridgeA, glow: 16 * tBridge, main: true});
  g.tex('?', 960, byMid + 2, 78, 'question', {
    color: P.gold,
    a: bridgeA,
    write: 1,
    glow: 14 * tBridge,
  });
  g.text('Exact Identity', 960, 540, 24, 'anchor', {
    color: P.gold,
    a: intro * tBridge * 0.92,
  });
}

// ---------------------------------------------------------------------------
// s13: Chain Rule Decomposition (Eq. 17.1 + 4 blooming categorical histograms)
// ---------------------------------------------------------------------------
function s13ChainRuleDecomposition(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tEq = onAt(b, 350, 56);
  const tZero = onAt(b, 650, 40);
  const tF1 = onAt(b, 750, 52);
  const tF2 = onAt(b, 870, 52);
  const tF3 = onAt(b, 1000, 52);
  const tFT = onAt(b, 1180, 56);
  const tCollapse = onAt(b, 1450, 56);
  const tShared = onAt(b, 2020, 56);

  g.text('Chain Rule · Eq. 17.1', 960, 74, 24, 'anchor', {
    color: P.gloss,
    a: intro * 0.88,
  });

  g.tex(`p(x_1, \\dots, x_T) = \\textcolor{${P.cyan}}{p(x_1)} \\cdot \\textcolor{${P.gold}}{p(x_2 \\mid x_1)} \\cdot \\textcolor{${P.purple}}{p(x_3 \\mid x_1, x_2)} \\cdots \\textcolor{${P.green}}{p(x_T \\mid x_1, \\dots, x_{T-1})}`, 960, 152, 37, 'formula', {
    color: P.white,
    a: intro * onAt(b, 330, 20),
    write: tEq,
    glow: 6,
  });

  g.text('Zero Approximation', 960, 224, 25, 'anchor', {
    color: P.gold,
    a: intro * tZero * 0.94,
    weight: 700,
  });

  const cols: readonly {
    cx: number;
    color: string;
    latex: string;
    probs: readonly number[];
    hi: number;
    prog: number;
  }[] = [
    {
      cx: 265,
      color: P.cyan,
      latex: 'p(x_1)',
      probs: [0.22, 0.84, 0.35, 0.56, 0.19, 0.42, 0.27],
      hi: 1,
      prog: tF1,
    },
    {
      cx: 665,
      color: P.gold,
      latex: 'p(x_2 \\mid x_1)',
      probs: [0.16, 0.31, 0.91, 0.44, 0.25, 0.18, 0.39],
      hi: 2,
      prog: tF2,
    },
    {
      cx: 1065,
      color: P.purple,
      latex: 'p(x_3 \\mid x_1, x_2)',
      probs: [0.41, 0.19, 0.28, 0.78, 0.88, 0.22, 0.15],
      hi: 4,
      prog: tF3,
    },
    {
      cx: 1605,
      color: P.green,
      latex: 'p(x_T \\mid x_1, \\dots, x_{T-1})',
      probs: [0.18, 0.24, 0.52, 0.30, 0.93, 0.46, 0.21],
      hi: 4,
      prog: tFT,
    },
  ];

  const boxW = 310;
  const boxTop = 292;
  const boxH = 342;
  const histBottom = 560;

  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    const ca = intro * mix(0.22, 1, c.prog);
    drawStageBox(g, c.cx - boxW * 0.5, boxTop, boxW, boxH, c.color, {
      a: ca,
      st: 2.1,
      glow: 8 * c.prog,
      main: true,
    });
    drawMiniHistogram(g, c.cx, histBottom, boxW - 56, 175, c.probs, c.color, {
      a: intro * mix(0.18, 1, c.prog),
      grow: mix(0.2, 1, c.prog),
      highlightIdx: c.hi,
      highlightColor: P.white,
      glow: 6 * c.prog,
      main: true,
    });
    g.tex(c.latex, c.cx, boxTop + 38, i === 3 ? 23 : 27, 'formula', {
      color: c.color,
      a: ca,
      write: 1,
    });
    g.tex('\\sum = 1,\\;|\\mathcal{V}|\\text{ bars}', c.cx, boxTop + boxH - 30, 21, 'formula', {
      color: P.gloss,
      a: ca * 0.9,
      write: 1,
    });
  }

  g.tex('\\cdots', 1335, boxTop + boxH * 0.5, 48, 'formula', {
    color: P.gloss,
    a: intro * mix(0.3, 1, tFT),
    write: 1,
  });

  if (tF2 > 0.1) {
    g.bezier([420, 445], [462, 405], [472, 405], [510, 445], P.cyan, {
      st: 2.6,
      a: intro * tF2,
      t: tF2,
      arrow: true,
      glow: 6,
    });
  }
  if (tF3 > 0.1) {
    g.bezier([820, 445], [862, 405], [872, 405], [910, 445], P.gold, {
      st: 2.6,
      a: intro * tF3,
      t: tF3,
      arrow: true,
      glow: 6,
    });
  }
  if (tFT > 0.1) {
    g.bezier([1220, 445], [1310, 400], [1360, 400], [1450, 445], P.purple, {
      st: 2.4,
      a: intro * tFT * 0.85,
      t: tFT,
      arrow: true,
      dashed: true,
    });
  }

  const [colA, busA] = phaseSwap(tShared);
  if (tCollapse > 0.01 && colA > 0.01) {
    const a = intro * tCollapse * colA;
    g.tex(`\\text{Support per step:}\\quad \\textcolor{${P.coral}}{|\\mathcal{V}|^T}\\;\\longrightarrow\\;\\textcolor{${P.cyan}}{|\\mathcal{V}|}`, 960, 746, 36, 'formula', {
      color: P.white,
      a,
      write: 1,
      glow: 6,
    });
  }
  if (busA > 0.01) {
    const a = intro * busA;
    const busY = 742;
    drawStageBox(g, 210, busY - 34, 1500, 68, P.purple, {
      a,
      st: 2.4,
      glow: 12,
      fill: P.bg,
      fill2: P.purple,
      main: true,
    });
    g.tex(`\\text{One Shared Network } \\textcolor{${P.gold}}{f_{\\theta}} \\text{ Parameterizes Every Conditional}`, 960, busY, 30, 'formula', {
      color: P.white,
      a,
      write: 1,
    });
    for (const c of cols) {
      g.line([c.cx, busY - 36, c.cx, boxTop + boxH + 6], P.purple, 2.4, a * 0.9, true, false, false, 6);
    }
  }
}

// ---------------------------------------------------------------------------
// s14: Token Embeddings as Row Vectors (Matrix E + 3D Euclidean Cloud R^d)
// ---------------------------------------------------------------------------
function s14TokenEmbeddingsRowVectors(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tMap = onAt(b, 350, 52);
  const tEq = onAt(b, 580, 52);
  const tRowI = onAt(b, 740, 55);
  const tRowConv = onAt(b, 1460, 56);
  const tStack = onAt(b, 1940, 56);

  g.tex(`E \\in \\mathbb{R}^{|\\mathcal{V}| \\times d}, \\qquad \\textcolor{${P.gold}}{e_i \\in \\mathbb{R}^{1 \\times d}}`, 960, 92, 40, 'formula', {
    color: P.white,
    a: intro * onAt(b, 560, 20),
    write: tEq,
  });

  // LEFT STAGE: Embedding Matrix E (x: 195..845, y: 220..730)
  const mx = 195;
  const my = 220;
  const mw = 650;
  const mh = 510;
  const rows = 8;
  const cols = 7;
  const rowH = mh / rows;
  const colW = mw / cols;
  const hiRow = 3;

  drawBracket(g, mx - 14, my - 8, my + mh + 8, 'left', {
    color: P.white,
    st: 3.0,
    a: intro,
    hook: 20,
    main: true,
  });
  drawBracket(g, mx + mw + 14, my - 8, my + mh + 8, 'right', {
    color: P.white,
    st: 3.0,
    a: intro,
    hook: 20,
    main: true,
  });

  const rowLabels = [
    tex('e_1'),
    tex('e_2'),
    tex('e_3'),
    tex('e_i'),
    tex('e_5'),
    tex('\\vdots'),
    tex('e_{|\\mathcal{V}|-1}'),
    tex('e_{|\\mathcal{V}|}'),
  ];
  for (let r = 0; r < rows; r++) {
    const ry = my + r * rowH;
    const isHi = r === hiRow;
    const rowAlpha = isHi ? mix(0.65, 1, tRowI) : mix(0.55, 0.34, tRowI * 0.7);
    if (r === 5) {
      g.tex('\\vdots', mx + mw * 0.5, ry + rowH * 0.5, 32, 'formula', {
        color: P.gloss,
        a: intro * 0.75,
        write: 1,
      });
    } else {
      for (let c = 0; c < cols; c++) {
        const val = Math.sin((r + 1) * 3.7 + (c + 1) * 1.9);
        const fill = isHi
          ? val >= 0
            ? P.gold
            : P.cyan
          : val >= 0
            ? P.blue
            : P.purple;
        const cellA = intro * rowAlpha * mix(0.32, 0.88, Math.abs(val));
        g.data(
          [mx + c * colW + 4, ry + 5, colW - 8, rowH - 10],
          fill,
          cellA,
          isHi ? 8 * tRowI : 0,
        );
      }
      if (isHi && tRowI > 0.05) {
        g.rect([mx - 2, ry + 1, mw + 4, rowH - 2], P.gold, 2.8, intro * tRowI, true, false, 12);
      }
    }
    g.tex(rowLabels[r], mx - 34, ry + rowH * 0.5, r >= 6 ? 21 : 25, 'formula', {
      color: isHi ? P.gold : P.gloss,
      a: intro * (isHi ? 1 : 0.78),
      align: 'right',
      write: 1,
    });
  }

  if (tRowConv > 0.02) {
    const dimY = my - 36;
    g.line([mx, dimY, mx + mw, dimY], P.gold, 2.2, intro * tRowConv, true, false);
    g.line([mx + mw, dimY, mx, dimY], P.gold, 2.2, intro * tRowConv, true, false);
    g.tex('1 \\times d\\text{ row vector}', mx + mw * 0.5, dimY - 22, 24, 'formula', {
      color: P.gold,
      a: intro * tRowConv,
      write: 1,
    });
  }

  g.text('Embedding Matrix', mx + mw * 0.5, 774, 27, 'anchor', {
    color: P.cyan,
    a: intro * 0.95,
    weight: 700,
  });
  if (tStack > 0.02) {
    g.text('PyTorch: E[i]  ->  (1, d)', mx + mw * 0.5, 818, 22, 'sample', {
      color: P.lightCyan,
      a: intro * tStack,
      font: 'mono',
    });
  }

  // RIGHT STAGE: cinema3d 3D Euclidean Space R^d (x: 1020..1820, y: 195..765)
  const orbitT = onAt(b, 420, 1450);
  const cam = makeCam3D({
    yaw: mix(-0.78, -0.42, orbitT),
    pitch: 0.36,
    dist: 5.6,
    cx: 1425,
    cy: 465,
    scale: 820,
    target: [0, 0, 0.15],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.4, 1.4],
    yRange: [-1.4, 1.4],
    z: -0.82,
    stepX: 0.7,
    stepY: 0.7,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.25,
    borderAlpha: intro * 0.55,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.35, 1.35],
    yRange: [-1.35, 1.35],
    zRange: [-0.82, 1.35],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.75,
    st: 2.0,
    main: true,
  });

  const vecs: readonly {v: Vec3; col: string; latex: string; hi?: boolean}[] = [
    {v: [1.10, 0.42, 0.80], col: P.cyan, latex: 'e_1'},
    {v: [-0.95, 0.65, 0.52], col: P.lightCyan, latex: 'e_2'},
    {v: [0.40, -1.02, 0.70], col: P.purple, latex: 'e_3'},
    {v: [1.12, -0.42, 1.18], col: P.gold, latex: 'e_i', hi: true},
    {v: [-1.00, -0.74, 0.36], col: P.blue, latex: 'e_5'},
    {v: [-0.48, 1.05, 0.82], col: P.green, latex: 'e_{|\\mathcal{V}|}'},
  ];
  let hiTip2D: Point | null = null;
  for (let k = 0; k < vecs.length; k++) {
    const item = vecs[k];
    const grow = ease((tMap - k * 0.08) / 0.6);
    if (grow <= 0.01) continue;
    const isHi = Boolean(item.hi);
    const tip = drawArrow3D(g, cam, [0, 0, 0], item.v, item.col, {
      st: isHi ? 3.4 : 2.2,
      a: intro * (isHi ? mix(0.65, 1, tRowI) : 0.78),
      t: grow,
      glow: isHi ? 12 * tRowI : 4,
      arrow: true,
      main: true,
    });
    if (tip && grow > 0.85) {
      drawGlowDot(g, tip[0], tip[1], isHi ? 7.5 : 5.0, item.col, {
        a: intro * ease((grow - 0.85) / 0.15),
        glow: isHi ? 14 : 6,
      });
      g.tex(item.latex, tip[0] + (item.v[0] >= 0 ? 18 : -18), tip[1] - 14, isHi ? 28 : 22, 'formula', {
        color: item.col,
        a: intro * ease((grow - 0.85) / 0.15),
        align: item.v[0] >= 0 ? 'left' : 'right',
        write: 1,
      });
      if (isHi) hiTip2D = tip;
    }
  }

  if (hiTip2D && tRowI > 0.08) {
    const startX = mx + mw + 22;
    const startY = my + hiRow * rowH + rowH * 0.5;
    g.bezier(
      [startX, startY],
      [startX + 140, startY - 140],
      [hiTip2D[0] - 130, hiTip2D[1] - 115],
      [hiTip2D[0] - 12, hiTip2D[1] - 4],
      P.gold,
      {st: 2.6, a: intro * tRowI * 0.88, t: tRowI, arrow: true, dashed: true, glow: 8},
    );
  }

  g.text('Euclidean Space', 1425, 774, 27, 'anchor', {
    color: P.gold,
    a: intro * 0.95,
    weight: 700,
  });
  g.tex('\\mathbb{R}^d\\text{ trainable vectors}', 1425, 818, 24, 'formula', {
    color: P.gloss,
    a: intro * tMap * 0.9,
    write: 1,
  });
}

// ---------------------------------------------------------------------------
// s15: Embedding Lookup & <BOS> Token (One-Hot x E + Isolated Lookup + x_0 = \bot)
// ---------------------------------------------------------------------------
function s15EmbeddingLookupAndBos(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tRow5 = onAt(b, 360, 56);
  const tOneHot = onAt(b, 575, 52);
  const tIso = onAt(b, 920, 55);
  const tRail = onAt(b, 1320, 50);
  const tBos = onAt(b, 1530, 58);
  const tEot = onAt(b, 2030, 48);

  g.tex(`\\textcolor{${P.gold}}{e_{x_t}} = \\mathrm{one\\text{-}hot}(x_t)\\, E \\in \\mathbb{R}^{1 \\times d}`, 960, 84, 38, 'formula', {
    color: P.white,
    a: intro,
    write: 1,
  });

  // 1) Left: One-hot indicator row vector [0, 0, 0, 0, 1, 0, 0]
  const ohX = 80;
  const ohY = 305;
  const ohW = 445;
  const ohH = 68;
  const ohSlots = 7;
  const ohCellW = ohW / ohSlots;
  const ohA = intro * mix(0.28, 1, tOneHot);
  drawBracket(g, ohX - 8, ohY - 4, ohY + ohH + 4, 'left', {color: P.white, st: 2.6, a: ohA, hook: 14, main: true});
  drawBracket(g, ohX + ohW + 8, ohY - 4, ohY + ohH + 4, 'right', {color: P.white, st: 2.6, a: ohA, hook: 14, main: true});
  for (let i = 0; i < ohSlots; i++) {
    const isFive = i === 4;
    const cx = ohX + i * ohCellW + ohCellW * 0.5;
    if (isFive) {
      g.data([ohX + i * ohCellW + 3, ohY + 4, ohCellW - 6, ohH - 8], P.gold, ohA * 0.34, 10 * tOneHot);
    }
    g.tex(isFive ? '1' : '0', cx, ohY + ohH * 0.5, 32, 'formula', {
      color: isFive ? P.gold : P.gloss,
      a: ohA * (isFive ? 1 : 0.72),
      write: 1,
    });
  }
  g.text('One-Hot Row', ohX + ohW * 0.5, ohY - 34, 24, 'anchor', {color: P.gloss, a: ohA});
  g.tex('x_t = 5', ohX + ohW * 0.5, ohY + ohH + 34, 28, 'formula', {
    color: P.gold,
    a: intro * tRow5,
    write: 1,
  });

  g.tex('\\times', 576, ohY + ohH * 0.5, 40, 'formula', {
    color: P.white,
    a: ohA,
    write: 1,
  });

  // 2) Center: Embedding Matrix E (x: 665..1105, y: 165..515)
  const ex = 665;
  const ey = 165;
  const ew = 440;
  const eh = 350;
  const eRows = 7;
  const eCols = 6;
  const erH = eh / eRows;
  const ecW = ew / eCols;
  const targetRow = 4;
  const scanRowY = ey + mix(0, targetRow, tRow5) * erH;

  drawBracket(g, ex - 10, ey - 6, ey + eh + 6, 'left', {color: P.cyan, st: 2.8, a: intro, hook: 16, main: true});
  drawBracket(g, ex + ew + 10, ey - 6, ey + eh + 6, 'right', {color: P.cyan, st: 2.8, a: intro, hook: 16, main: true});
  for (let r = 0; r < eRows; r++) {
    const ry = ey + r * erH;
    const isHit = r === targetRow && tRow5 > 0.75;
    for (let c = 0; c < eCols; c++) {
      const val = Math.abs(Math.sin((r + 1) * 5.2 + (c + 1) * 3.1));
      const col = isHit ? P.gold : P.blue;
      const ca = intro * (isHit ? mix(0.45, 0.92, val) : mix(0.18, 0.45, val));
      g.data([ex + c * ecW + 3, ry + 4, ecW - 6, erH - 8], col, ca, isHit ? 6 : 0);
    }
    g.tex(String(r + 1), ex - 24, ry + erH * 0.5, 20, 'formula', {
      color: isHit ? P.gold : P.axis,
      a: intro * (isHit ? 1 : 0.8),
      align: 'right',
      write: 1,
    });
  }
  g.rect([ex - 3, scanRowY + 1, ew + 6, erH - 2], P.gold, 2.8, intro * onAt(b, 320, 30), true, false, 12);
  g.tex('E', ex + ew * 0.5, ey - 26, 32, 'formula', {color: P.cyan, a: intro, write: 1});

  // 3) Right: Extracted Row Vector e_5 (x: 1265..1800)
  const rx = 1265;
  const ry = 305;
  const rw = 535;
  const rh = 68;
  const extProg = onAt(b, 460, 58);
  if (extProg > 0.02) {
    const row5MidY = ey + targetRow * erH + erH * 0.5;
    g.bezier(
      [ex + ew + 16, row5MidY],
      [ex + ew + 80, row5MidY],
      [rx - 80, ry + rh * 0.5],
      [rx - 14, ry + rh * 0.5],
      P.gold,
      {st: 3.2, a: intro * extProg, t: extProg, arrow: true, glow: 10},
    );
    drawEmbeddingStrip(g, rx + rw * 0.5, ry + rh * 0.5, rw, rh, P.gold, 5, {
      cells: 6,
      a: intro * extProg,
      glow: 10,
      main: true,
    });
    g.tex('e_{x_t} = e_5 \\in \\mathbb{R}^{1 \\times d}', rx + rw * 0.5, ry - 34, 28, 'formula', {
      color: P.gold,
      a: intro * extProg,
      write: 1,
    });
  }

  // Isolation shields showing zero horizontal cross-talk from neighbors
  if (tIso > 0.02) {
    const isoA = intro * tIso;
    drawTokenNode(g, 1345, 458, 92, 50, tex('x_{t-1}'), P.axis, {a: isoA * 0.85, size: 24, fillAlpha: 0.08, main: false});
    drawTokenNode(g, 1532, 458, 92, 50, tex('x_t'), P.gold, {a: isoA, size: 26, glow: 8, fillAlpha: 0.18, main: false});
    drawTokenNode(g, 1720, 458, 92, 50, tex('x_{t+1}'), P.axis, {a: isoA * 0.85, size: 24, fillAlpha: 0.08, main: false});
    g.line([1395, 458, 1480, 458], P.coral, 2.2, isoA * 0.75, true, false, true);
    drawCross(g, 1438, 458, 14, P.coral, {st: 3.2, a: isoA, glow: 8});
    g.line([1670, 458, 1584, 458], P.coral, 2.2, isoA * 0.75, true, false, true);
    drawCross(g, 1627, 458, 14, P.coral, {st: 3.2, a: isoA, glow: 8});
    g.text('Isolated Lookup', 1532, 514, 23, 'anchor', {color: P.coral, a: isoA * 0.92});
  }

  // BOTTOM SEQUENCE RAIL & <BOS> TOKEN ANCHOR (y = 600..835)
  const railA = intro * mix(0.25, 1, tRail);
  g.line([110, 588, 1810, 588], P.axis, 1.5, railA * 0.55, false, false, true);

  const railY = 768;
  const embY = 668;
  const xs = [320, 620, 910, 1200, 1510];
  const realToks: readonly {cx: number; latex: string; embTex: string; seed: number; isEllipsis?: boolean}[] = [
    {cx: xs[1], latex: 'x_1', embTex: tex('e_{x_1}'), seed: 1},
    {cx: xs[2], latex: 'x_2', embTex: tex('e_{x_2}'), seed: 2},
    {cx: xs[3], latex: '\\cdots', embTex: tex('\\cdots'), seed: 3, isEllipsis: true},
    {cx: xs[4], latex: 'x_T', embTex: tex('e_{x_T}'), seed: 4},
  ];
  for (const tk of realToks) {
    if (tk.isEllipsis) {
      g.tex('\\cdots', tk.cx, railY, 38, 'formula', {color: P.gloss, a: railA, write: 1});
      g.tex('\\cdots', tk.cx, embY, 38, 'formula', {color: P.gloss, a: railA, write: 1});
    } else {
      drawTokenNode(g, tk.cx, railY, 126, 56, tk.latex, P.cyan, {a: railA, size: 28, main: true});
      g.line([tk.cx, railY - 30, tk.cx, embY + 28], P.cyan, 2.2, railA * 0.85, true);
      drawEmbeddingStrip(g, tk.cx, embY, 144, 42, P.cyan, tk.seed, {cells: 5, a: railA, main: true});
      g.tex(tk.embTex, tk.cx, embY - 38, 24, 'formula', {color: P.lightCyan, a: railA, write: 1});
    }
  }

  if (tBos > 0.01) {
    const bosDropY = mix(railY - 70, railY, tBos);
    const bosA = intro * tBos;
    drawTokenNode(g, xs[0], bosDropY, 168, 58, tex('x_0 = \\bot'), P.gold, {
      a: bosA,
      size: 28,
      glow: 14,
      fillAlpha: 0.24,
      main: true,
    });
    g.line([xs[0], bosDropY - 32, xs[0], embY + 28], P.gold, 2.6, bosA, true, false, false, 8);
    drawEmbeddingStrip(g, xs[0], embY, 152, 44, P.gold, 0, {cells: 5, a: bosA, glow: 12, main: true});
    g.tex('e_{\\bot}', xs[0], embY - 38, 28, 'formula', {color: P.gold, a: bosA, write: 1, glow: 8});
    g.bezier(
      [xs[0] + 82, embY],
      [xs[0] + 150, embY - 62],
      [xs[1] - 110, embY - 62],
      [xs[1] - 60, embY - 12],
      P.gold,
      {st: 2.6, a: bosA * 0.92, t: tBos, arrow: true, glow: 8},
    );
    g.tex('p(x_1)', (xs[0] + xs[1]) * 0.5, embY - 72, 26, 'formula', {color: P.gold, a: bosA, write: 1});
    g.text('BOS Token', xs[0], 828, 24, 'anchor', {color: P.gold, a: bosA, weight: 700});
  }

  if (tEot > 0.02) {
    const eotX = 1735;
    drawTokenNode(g, eotX, railY, 134, 52, tex('\\langle\\mathrm{EOT}\\rangle'), P.purple, {
      a: intro * tEot * 0.9,
      size: 22,
      fillAlpha: 0.14,
      main: false,
    });
    g.text('Doc Separator', eotX, 828, 20, 'anchor', {color: P.gloss, a: intro * tEot * 0.85});
  }
}

export const scenesA: Record<string, Draw> = {
  s11_astronomical_sequence_space: s11AstronomicalSequenceSpace,
  s12_chain_rule_question: s12ChainRuleQuestion,
  s13_chain_rule_decomposition: s13ChainRuleDecomposition,
  s14_token_embeddings_row_vectors: s14TokenEmbeddingsRowVectors,
  s15_embedding_lookup_and_bos: s15EmbeddingLookupAndBos,
};
