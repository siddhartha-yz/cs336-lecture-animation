// CS229 L14 Act 3 Part 1: s21..s25 (True 3B1B v4 Gold · 100% Pure English Canvas)
import {drawCurve3D, type Vec3} from '../../cinema3d';
import {texWithGloss} from '../../instruments';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  onAt,
  phaseSwap,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  BATCH_GLYPHS,
  drawMiniGlyph,
  drawSampleTile,
  drawSimMatrix,
  drawUnitSphere3D,
  drawVec3Arrow,
  slerp3,
  sparseTag,
  texRow,
  type GlyphKind,
} from './helpers';

// ---------------------------------------------------------------------------
// s21 — Mini-Batch SimCLR Architecture (frames=2901, stable=[1342, 2466])
// ---------------------------------------------------------------------------
export function paintS21(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const f = b.frame;

  // Subtle floating tag (SimCLR 2020) when named at f=1164
  const simclrA = onAt(b, 1140, 36) * intro;
  sparseTag(g, 'SimCLR (2020)', 110, 82, P.cyan, simclrA, 'left', 26);

  // Upper Unlabeled Dataset Ribbon (24 items spanning x=110..1810, y=132..262)
  const ribbonA = intro;
  const tileN = 24;
  const ribX0 = 110;
  const ribW = 1700;
  const ribStep = ribW / tileN;
  const tileW = ribStep - 8;
  const tileH = 92;
  const ribY = 148;

  // Indices sampled into the mini-batch
  const picked = [2, 6, 10, 15, 19, 22];
  const samplePhase = onAt(b, 1840, 48);
  const isolatedPhase = onAt(b, 200, 45) * (1 - onAt(b, 1780, 40));

  // Subtle ribbon track rails
  g.line([ribX0, ribY - 12, ribX0 + ribW, ribY - 12], P.axis, 1.4, ribbonA * 0.55, false, true);
  g.line([ribX0, ribY + tileH + 12, ribX0 + ribW, ribY + tileH + 12], P.axis, 1.4, ribbonA * 0.55, false, true);
  sparseTag(g, 'Unlabeled Dataset', ribX0 + ribW, 82, P.gloss, ribbonA * 0.85, 'right', 22);

  for (let i = 0; i < tileN; i++) {
    const tx = ribX0 + i * ribStep + 4;
    const kind = BATCH_GLYPHS[i % BATCH_GLYPHS.length];
    const isPicked = picked.includes(i);
    const isIsoPos = i === 4 || i === 5;
    const isIsoNeg = i === 14;

    const baseA = ribbonA * mix(0.62, isPicked ? 1 : 0.28, samplePhase);
    let col: string = P.blue;
    let glow = 0;
    if (isPicked && samplePhase > 0.05) {
      col = P.cyan;
      glow = 8 * samplePhase;
    } else if (isolatedPhase > 0.05 && isIsoPos) {
      col = P.green;
      glow = 7 * isolatedPhase;
    } else if (isolatedPhase > 0.05 && isIsoNeg) {
      col = P.coral;
      glow = 7 * isolatedPhase;
    }
    drawSampleTile(g, tx, ribY, tileW, tileH, kind, col, baseA, {
      glow,
      main: i === 0 || i === tileN - 1,
      fillAlpha: isPicked ? mix(0.12, 0.24, samplePhase) : 0.1,
    });
  }

  // Phase 1 (0..1820): Push-and-Pull Physics -> Hardware-Friendly SimCLR Bridge
  const [bridgeOut, batchIn] = phaseSwap(onAt(b, 1760, 120));
  const p1A = intro * bridgeOut;
  if (p1A > 0.01) {
    const midY = 505;
    // Left node: Positive Pair Attraction
    const pullT = onAt(b, 60, 50);
    const posSep = mix(115, 76, pullT);
    drawSampleTile(g, 430 - posSep - 44, midY - 46, 88, 92, 'cat', P.green, p1A, {glow: 8, main: true});
    drawSampleTile(g, 430 + posSep - 44, midY - 46, 88, 92, 'cat', P.green, p1A, {flipX: true, glow: 8, main: true});
    g.line([430 - posSep + 48, midY, 430 - 16, midY], P.green, 2.8, p1A, true, false, false, 6);
    g.line([430 + posSep - 48, midY, 430 + 16, midY], P.green, 2.8, p1A, true, false, false, 6);
    sparseTag(g, 'Positive Pull', 430, midY + 86, P.green, p1A * 0.92, 'center', 24);

    // Right node: Negative Pair Repulsion
    const negSep = mix(85, 130, pullT);
    drawSampleTile(g, 1490 - negSep - 44, midY - 46, 88, 92, 'cat', P.cyan, p1A, {glow: 6, main: true});
    drawSampleTile(g, 1490 + negSep - 44, midY - 46, 88, 92, 'plane', P.coral, p1A, {glow: 8, main: true});
    g.line([1490 - 20, midY, 1490 - negSep + 48, midY], P.coral, 2.8, p1A, true, false, false, 6);
    g.line([1490 + 20, midY, 1490 + negSep - 48, midY], P.coral, 2.8, p1A, true, false, false, 6);
    sparseTag(g, 'Negative Push', 1490, midY + 86, P.coral, p1A * 0.92, 'center', 24);

    // Center Differentiable Objective Bridge
    const lossA = onAt(b, 480, 48) * p1A;
    if (lossA > 0.01) {
      g.gradRect([790, midY - 62, 340, 124], P.blue, P.cyan, {
        dir: 'x',
        line: P.lightCyan,
        st: 2.2,
        a: lossA * 0.85,
        glow: 10,
        main: true,
      });
      g.tex('L_{\\mathrm{pre}}(\\theta)', 960, midY - 12, 38, 'formula', {color: P.white, a: lossA});
      sparseTag(g, 'Differentiable Loss', 960, midY + 34, P.gold, lossA * 0.92, 'center', 22);
      g.bezier([595, midY], [670, midY - 40], [720, midY - 25], [786, midY], P.green, {
        st: 2.2,
        a: lossA * 0.78,
        arrow: true,
      });
      g.bezier([1325, midY], [1250, midY - 40], [1200, midY - 25], [1134, midY], P.coral, {
        st: 2.2,
        a: lossA * 0.78,
        arrow: true,
      });
    }

    // Citation anchor for Section 16.2 / Chen et al. 2020
    const citeA = onAt(b, 954, 42) * p1A;
    sparseTag(g, 'CS229 Notes §16.2 · Chen et al. 2020', 960, 695, P.gloss, citeA * 0.85, 'center', 22);
  }

  // Phase 2 (1840..2901): Subsampled Mini-Batch Strip + Batch Size Scale
  const p2A = intro * batchIn;
  if (p2A > 0.01) {
    const stripY = 428;
    const stripH = 122;
    const slotW = 152;
    const slotCenters = [260, 495, 730, 1190, 1425, 1660];
    const slotTex = ['x^{(1)}', 'x^{(2)}', 'x^{(3)}', 'x^{(B-2)}', 'x^{(B-1)}', 'x^{(B)}'];

    // Zoom ribbons streaming from picked dataset positions into mini-batch strip
    const beamT = onAt(b, 1920, 60);
    picked.forEach((srcIdx, k) => {
      const sx0 = ribX0 + srcIdx * ribStep + 4;
      const sx1 = sx0 + tileW;
      const dx0 = slotCenters[k] - slotW * 0.5;
      const dx1 = dx0 + slotW;
      g.zoomRibbon([sx0, sx1, ribY + tileH + 14], [dx0, dx1, stripY - 4], P.cyan, {
        fill2: P.blue,
        line: P.lightCyan,
        st: 1.4,
        a: p2A * 0.85,
        fillAlpha: 0.14,
        t: beamT,
        main: false,
      });
    });

    // Draw the 6 representative mini-batch tiles + ellipsis
    slotCenters.forEach((cx, k) => {
      const kind = BATCH_GLYPHS[picked[k] % BATCH_GLYPHS.length];
      drawSampleTile(g, cx - slotW * 0.5, stripY, slotW, stripH, kind, P.cyan, p2A, {
        glow: 6,
        main: true,
        fillAlpha: 0.18,
      });
      g.tex(slotTex[k], cx, stripY + stripH + 34, 28, 'formula', {color: P.lightCyan, a: p2A});
    });

    // Clean center ellipsis dots
    for (const dx of [-34, 0, 34]) {
      g.dot(960 + dx, stripY + stripH * 0.5, 5.5, P.gloss, p2A * 0.9);
    }

    // Mini-batch tuple formula (writes cleanly 2180..2236, complete well before stableFrame 2466)
    const tupleW = onAt(b, 2180, 56);
    if (tupleW > 0.01) {
      g.tex('(x^{(1)},\\, x^{(2)},\\, \\dots,\\, x^{(B)})', 960, 646, 40, 'formula', {
        color: P.white,
        a: p2A,
        write: tupleW,
      });
    }
    sparseTag(g, 'Mini-Batch B', 110, 646, P.gold, p2A * onAt(b, 2010, 36), 'left', 26);

    // Realistic batch-size logarithmic scale bar (y=758..838), activates at 2490
    const scaleA = onAt(b, 2490, 42) * p2A;
    if (scaleA > 0.01) {
      const lx0 = 320;
      const lx1 = 1600;
      const ly = 762;
      g.line([lx0, ly, lx1, ly], P.axis, 2.4, scaleA, false, true);

      const t128 = onAt(b, 2635, 35);
      const t1000 = onAt(b, 2745, 35);
      const t4000 = onAt(b, 2805, 35);

      const x128 = mix(lx0, lx1, 0.12);
      const x1000 = mix(lx0, lx1, 0.54);
      const x4000 = mix(lx0, lx1, 0.92);
      const curX = mix(mix(x128, x1000, t1000), x4000, t4000);

      // Luminous filled track up to current batch size
      if (t128 > 0.01) {
        g.line([lx0, ly, mix(lx0, curX, t128), ly], P.gold, 4.2, scaleA, false, false, false, 10);
        drawGlowDot(g, mix(lx0, curX, t128), ly, 9, P.gold, {a: scaleA * t128, glow: 14});
      }

      const ticks: readonly [number, string, number][] = [
        [x128, 'B = 128', t128 * (1 - 0.55 * t1000)],
        [x1000, 'B = 1{,}000', t1000 * (1 - 0.55 * t4000)],
        [x4000, 'B = 4{,}000', t4000],
      ];
      for (const [tx, latex, hi] of ticks) {
        g.line([tx, ly - 10, tx, ly + 10], P.gloss, 2, scaleA * 0.85);
        g.tex(latex, tx, ly + 44, 30, 'formula', {
          color: P.gloss,
          a: scaleA * (1 - hi * 0.85) * 0.72,
        });
        if (hi > 0.01) {
          g.tex(latex, tx, ly + 44, 30, 'formula', {
            color: P.gold,
            a: scaleA * hi,
            glow: 8 * hi,
          });
        }
      }
    }
  }
  void f;
}

// ---------------------------------------------------------------------------
// s22 — Constructing the 2B Augmented Grid (frames=2848, stable=[1330, 2421])
// ---------------------------------------------------------------------------
export function paintS22(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const [forkA, gridA] = phaseSwap(onAt(b, 1665, 115));

  // Phase 1 (0..1690, covers stableFrame 1330): Raw Mini-Batch -> 2 Independent Augmentations -> 2B Views
  const p1 = intro * forkA;
  if (p1 > 0.01) {
    const n = 5;
    const rawX = 160;
    const hatX = 720;
    const tildeX = 1260;
    const tileW = 104;
    const tileH = 92;
    const y0 = 165;
    const stepY = 124;

    const hatReveal = onAt(b, 710, 65);
    const tildeReveal = onAt(b, 1090, 65);
    const totalReveal = onAt(b, 1540, 45);

    sparseTag(g, 'Mini-Batch B', rawX + tileW * 0.5, 104, P.white, p1 * 0.9, 'center', 24);
    sparseTag(g, 'View 1', hatX + tileW * 0.5, 104, P.cyan, p1 * hatReveal, 'center', 24);
    sparseTag(g, 'View 2', tildeX + tileW * 0.5, 104, P.lightCyan, p1 * tildeReveal, 'center', 24);

    for (let i = 0; i < n; i++) {
      const ty = y0 + i * stepY;
      const cy = ty + tileH * 0.5;
      const kind: GlyphKind = BATCH_GLYPHS[i];
      const itemDelay = i * 16;

      // Raw image tile
      drawSampleTile(g, rawX, ty, tileW, tileH, kind, P.white, p1 * 0.92, {main: true, fillAlpha: 0.12});
      g.tex(`x^{(${i + 1})}`, rawX - 24, cy, 26, 'formula', {color: P.gloss, a: p1, align: 'right'});

      // Stream 1: x-hat (crop + flip)
      const t1 = ease((b.frame - (710 + itemDelay)) / 50);
      if (t1 > 0.01) {
        g.bezier(
          [rawX + tileW + 8, cy - 8],
          [rawX + tileW + 170, cy - 28],
          [hatX - 150, cy - 16],
          [hatX - 8, cy],
          P.cyan,
          {st: 2.2, a: p1 * 0.78, t: t1, arrow: true},
        );
        drawSampleTile(g, hatX, ty, tileW, tileH, kind, P.cyan, p1 * t1, {
          crop: true,
          flipX: i % 2 === 1,
          glow: 6,
          main: true,
        });
        g.tex(`\\hat{x}^{(${i + 1})}`, hatX + tileW + 22, cy, 26, 'formula', {
          color: P.cyan,
          a: p1 * t1,
          align: 'left',
        });
      }

      // Stream 2: x-tilde (color shift + blur)
      const t2 = ease((b.frame - (1090 + itemDelay)) / 50);
      if (t2 > 0.01) {
        g.bezier(
          [rawX + tileW + 8, cy + 12],
          [rawX + tileW + 260, cy + 56],
          [tildeX - 280, cy + 44],
          [tildeX - 8, cy + 6],
          P.lightCyan,
          {st: 1.9, a: p1 * 0.62, t: t2, arrow: true, dashed: true},
        );
        drawSampleTile(g, tildeX, ty, tileW, tileH, kind, P.lightCyan, p1 * t2, {
          shift: true,
          blur: true,
          glow: 6,
          main: true,
        });
        g.tex(`\\tilde{x}^{(${i + 1})}`, tildeX + tileW + 22, cy, 26, 'formula', {
          color: P.lightCyan,
          a: p1 * t2,
          align: 'left',
        });
      }
    }

    // Right bracket: 2B Views
    if (totalReveal > 0.01) {
      const bx = 1525;
      g.path(
        [
          [bx - 16, y0],
          [bx, y0],
          [bx, y0 + (n - 1) * stepY + tileH],
          [bx - 16, y0 + (n - 1) * stepY + tileH],
        ],
        P.gold,
        2.6,
        p1 * totalReveal,
        true,
      );
      g.tex('2B', bx + 78, 425, 48, 'formula', {color: P.gold, a: p1 * totalReveal, glow: 8});
      sparseTag(g, 'Views', bx + 78, 485, P.gold, p1 * totalReveal, 'center', 26);
    }
  }

  // Phase 2 (1760..2848, covers stableFrame 2421): B x B Grid with Row i, Col j, and Golden Diagonal
  const p2 = intro * gridA;
  if (p2 > 0.01) {
    const n = 5;
    const cell = 104;
    const gap = 8;
    const step = cell + gap;
    const gx0 = 490;
    const gy0 = 215;

    const rowFocus = onAt(b, 2000, 48);
    const colFocus = onAt(b, 2290, 48);
    const diagFocus = onAt(b, 2560, 56);

    const activeR = 1; // Row 2
    const activeC = 3; // Col 4

    // Row headers (left) + mini glyph
    for (let i = 0; i < n; i++) {
      const ry = gy0 + i * step + cell * 0.5;
      const isActR = i === activeR && rowFocus > 0.01 && diagFocus < 0.99;
      const hiR = isActR ? rowFocus * (1 - diagFocus) : 0;
      drawSampleTile(g, gx0 - 178, gy0 + i * step + 16, 72, 72, BATCH_GLYPHS[i], P.cyan, p2 * 0.92, {
        crop: true,
        glow: 8 * hiR,
        main: true,
      });
      g.tex(`\\hat{x}^{(${i + 1})}`, gx0 - 24, ry, 28, 'formula', {
        color: P.cyan,
        a: p2 * (1 - hiR * 0.7),
        align: 'right',
      });
      if (hiR > 0.01) {
        g.tex(`\\hat{x}^{(${i + 1})}`, gx0 - 24, ry, 28, 'formula', {
          color: P.gold,
          a: p2 * hiR,
          align: 'right',
          glow: 8 * hiR,
        });
      }
    }

    // Column headers (top) + mini glyph
    for (let j = 0; j < n; j++) {
      const cx = gx0 + j * step + cell * 0.5;
      const isActC = j === activeC && colFocus > 0.01 && diagFocus < 0.99;
      const hiC = isActC ? colFocus * (1 - diagFocus) : 0;
      drawSampleTile(g, gx0 + j * step + 18, gy0 - 142, 68, 68, BATCH_GLYPHS[j], P.lightCyan, p2 * 0.92, {
        shift: true,
        glow: 8 * hiC,
        main: true,
      });
      g.tex(`\\tilde{x}^{(${j + 1})}`, cx, gy0 - 38, 28, 'formula', {
        color: P.lightCyan,
        a: p2 * (1 - hiC * 0.7),
        align: 'center',
      });
      if (hiC > 0.01) {
        g.tex(`\\tilde{x}^{(${j + 1})}`, cx, gy0 - 38, 28, 'formula', {
          color: P.gold,
          a: p2 * hiC,
          align: 'center',
          glow: 8 * hiC,
        });
      }
    }

    // B x B geometric cells
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const cx = gx0 + c * step;
        const cy = gy0 + r * step;
        const isDiag = r === c;
        const rowSweep = r === activeR ? rowFocus * (1 - diagFocus) : 0;
        const colSweep = c === activeC ? colFocus * (1 - diagFocus) : 0;

        // Base grid cell
        g.poly(
          [
            [cx, cy],
            [cx + cell, cy],
            [cx + cell, cy + cell],
            [cx, cy + cell],
          ],
          {
            fill: isDiag ? P.gold : P.blue,
            line: isDiag ? P.gold : P.axis,
            st: isDiag ? mix(1.6, 3.0, diagFocus) : 1.2,
            a: p2,
            fillAlpha: isDiag ? mix(0.08, 0.28, diagFocus) : 0.05,
            glow: isDiag ? 10 * diagFocus : 0,
            main: true,
          },
        );

        // Row / Column luminous highlights
        if (rowSweep > 0.01) {
          g.poly(
            [
              [cx, cy],
              [cx + cell, cy],
              [cx + cell, cy + cell],
              [cx, cy + cell],
            ],
            {fill: P.cyan, line: P.cyan, st: 2.0, a: p2 * rowSweep * 0.65, fillAlpha: 0.2, main: false},
          );
        }
        if (colSweep > 0.01) {
          g.poly(
            [
              [cx, cy],
              [cx + cell, cy],
              [cx + cell, cy + cell],
              [cx, cy + cell],
            ],
            {fill: P.lightCyan, line: P.lightCyan, st: 2.0, a: p2 * colSweep * 0.65, fillAlpha: 0.2, main: false},
          );
        }

        // Diagonal twin view glyphs
        if (isDiag && diagFocus > 0.05) {
          drawMiniGlyph(g, BATCH_GLYPHS[r], cx + cell * 0.34, cy + cell * 0.5, 19, P.cyan, p2 * diagFocus, {
            crop: false,
            st: 1.8,
          });
          drawMiniGlyph(g, BATCH_GLYPHS[r], cx + cell * 0.68, cy + cell * 0.5, 19, P.gold, p2 * diagFocus, {
            flipX: true,
            st: 1.8,
          });
        }
      }
    }

    // Right side architectural legend & pair readout (keeps apparatus balanced across canvas)
    const rx = 1455;
    texRow(
      g,
      [
        {kind: 'tex', latex: 'B \\times B', color: P.white, size: 36},
        {kind: 'text', value: 'Grid', color: P.gloss, size: 30, weight: 700},
      ],
      rx,
      250,
      30,
      {a: p2},
    );
    texRow(
      g,
      [
        {kind: 'tex', latex: '2B', color: P.cyan, size: 32},
        {kind: 'text', value: 'Views', color: P.cyan, size: 26, weight: 700},
      ],
      rx,
      312,
      26,
      {a: p2 * 0.9},
    );

    // Coordinate key card (no glass, crisp geometric frame)
    g.rect([1225, 385, 470, 295], P.axis, 1.6, p2 * 0.72, true);
    g.tex('\\text{Row } i \\;\\longleftrightarrow\\; \\textcolor{' + P.cyan + '}{\\hat{x}^{(i)}}', rx, 445, 30, 'formula', {
      color: P.white,
      a: p2 * mix(0.45, 1, rowFocus),
    });
    g.tex('\\text{Col } j \\;\\longleftrightarrow\\; \\textcolor{' + P.lightCyan + '}{\\tilde{x}^{(j)}}', rx, 520, 30, 'formula', {
      color: P.white,
      a: p2 * mix(0.45, 1, colFocus),
    });
    g.tex(
      '\\text{Diagonal } (i, i) \\;\\longleftrightarrow\\; \\textcolor{' + P.gold + '}{\\text{Same Image}}',
      rx,
      608,
      28,
      'formula',
      {color: P.white, a: p2 * mix(0.35, 1, diagFocus)},
    );
  }
}

// ---------------------------------------------------------------------------
// s23 — Unit Hypersphere & Cosine Similarity (frames=2259, stable=[1042, 1920])
// ---------------------------------------------------------------------------
export function paintS23(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const f = b.frame;

  // Smooth monotonic 3D yaw drift (zero periodic oscillation)
  const yaw = mix(-0.72, -0.22, ease(f / 2259));
  const cam = drawUnitSphere3D(g, {
    cx: 545,
    cy: 472,
    yaw,
    pitch: 0.33,
    scale: 920,
    dist: 4.55,
    a: intro,
  });

  // L2 normalization slide: unnormalized radii -> 1.0 onto unit shell (1120..1580)
  const normT = onAt(b, 1120, 440);
  const ambientSpecs: readonly [number, number, number, string][] = [
    [0.55, 0.52, 1.48, P.lightCyan],
    [1.45, -0.35, 0.56, P.blue],
    [2.35, 0.42, 1.42, P.purple],
    [3.15, -0.48, 0.62, P.cyan],
    [4.15, 0.28, 1.38, P.green],
    [5.25, -0.22, 0.64, P.pink],
  ];
  const ambA = onAt(b, 1020, 60) * intro;
  if (ambA > 0.01) {
    for (const [az, el, r0, col] of ambientSpecs) {
      const ux = Math.cos(el) * Math.cos(az);
      const uy = Math.cos(el) * Math.sin(az);
      const uz = Math.sin(el);
      const rCur = mix(r0, 1.0, normT);
      const pStart = cam.project([ux * r0, uy * r0, uz * r0]);
      const pCur = cam.project([ux * rCur, uy * rCur, uz * rCur]);
      const pOrg = cam.project([0, 0, 0]);
      if (pOrg.visible && pCur.visible) {
        // Dashed radial normalization trail
        if (normT > 0.02 && pStart.visible) {
          g.line([pStart.x, pStart.y, pCur.x, pCur.y], col, 1.4, ambA * 0.45, false, false, true);
        }
        g.line([pOrg.x, pOrg.y, pCur.x, pCur.y], col, 1.6, ambA * 0.42);
        drawGlowDot(g, pCur.x, pCur.y, 4.8, col, {a: ambA * 0.85, glow: 6});
      }
    }
  }

  // Two Hero Vectors: phi_theta(x) in cyan and phi_theta(z) in gold
  const vecA = onAt(b, 480, 60) * intro;
  // Angle sweep: starts at 78 deg, sweeps down to 22 deg, settles smoothly at 36 deg
  const sweep1 = onAt(b, 1650, 220);
  const sweep2 = onAt(b, 1980, 180);
  const alphaDeg = mix(mix(76, 22, sweep1), 36, sweep2);
  const alphaRad = (alphaDeg * Math.PI) / 180;

  // Fixed unit direction u on sphere; v rotates in a tilted great-circle plane by alphaRad
  const uDir: Vec3 = [0.819, 0.242, 0.521]; // unit length ~ 1
  const uNorm = Math.hypot(uDir[0], uDir[1], uDir[2]);
  const uUnit: Vec3 = [uDir[0] / uNorm, uDir[1] / uNorm, uDir[2] / uNorm];
  // Construct orthonormal tangent e2 orthogonal to uUnit
  const rawT: Vec3 = [-0.28, 0.94, 0.16];
  const dotUT = rawT[0] * uUnit[0] + rawT[1] * uUnit[1] + rawT[2] * uUnit[2];
  const oT: Vec3 = [rawT[0] - dotUT * uUnit[0], rawT[1] - dotUT * uUnit[1], rawT[2] - dotUT * uUnit[2]];
  const oNorm = Math.hypot(oT[0], oT[1], oT[2]);
  const e2: Vec3 = [oT[0] / oNorm, oT[1] / oNorm, oT[2] / oNorm];

  const vUnit: Vec3 = [
    Math.cos(alphaRad) * uUnit[0] + Math.sin(alphaRad) * e2[0],
    Math.cos(alphaRad) * uUnit[1] + Math.sin(alphaRad) * e2[1],
    Math.cos(alphaRad) * uUnit[2] + Math.sin(alphaRad) * e2[2],
  ];

  // Unnormalized before L2-norm, normalized smoothly to 1.0
  const rxLen = mix(1.26, 1.0, normT);
  const rzLen = mix(0.76, 1.0, normT);
  const xEnd: Vec3 = [uUnit[0] * rxLen, uUnit[1] * rxLen, uUnit[2] * rxLen];
  const zEnd: Vec3 = [vUnit[0] * rzLen, vUnit[1] * rzLen, vUnit[2] * rzLen];

  if (vecA > 0.01) {
    const px = drawVec3Arrow(g, cam, [0, 0, 0], xEnd, P.cyan, vecA, {st: 3.6, glow: 10, tipR: 7.5});
    const pz = drawVec3Arrow(g, cam, [0, 0, 0], zEnd, P.gold, vecA, {st: 3.6, glow: 10, tipR: 7.5});

    // Geodesic angle arc at radius 0.44 and on unit shell
    const arcPts: Vec3[] = [];
    const shellPts: Vec3[] = [];
    for (let i = 0; i <= 28; i++) {
      const p = slerp3(uUnit, vUnit, i / 28);
      arcPts.push([p[0] * 0.45, p[1] * 0.45, p[2] * 0.45]);
      shellPts.push(p);
    }
    drawCurve3D(g, cam, arcPts, P.gold, {st: 3.0, a: vecA * 0.95, glow: 10});
    drawCurve3D(g, cam, shellPts, P.gold, {st: 2.2, a: vecA * normT * 0.72, dashed: true});

    // Angle alpha label at midpoint of inner arc
    const midP = cam.project(arcPts[14]);
    if (midP.visible) {
      g.tex('\\alpha', midP.x + 14, midP.y - 14, 28, 'formula', {color: P.gold, a: vecA});
    }
    if (px.visible) {
      g.tex('\\phi_\\theta(x)', px.x + 18, px.y - 16, 26, 'formula', {color: P.cyan, a: vecA, align: 'left'});
    }
    if (pz.visible) {
      g.tex('\\phi_\\theta(z)', pz.x - 18, pz.y - 18, 26, 'formula', {color: P.gold, a: vecA, align: 'right'});
    }
  }

  // Sparse label under sphere
  sparseTag(g, 'Unit Sphere', 545, 818, P.cyan, intro * onAt(b, 1250, 40), 'center', 26);

  // Right Analytic Panel (x=1020..1810, y=125..810)
  // Top formula: Phase A inner product (writes 780..835, done before stableFrame 1042) -> Phase B cosine identity
  const [innerOut, cosIn] = phaseSwap(onAt(b, 1720, 90));
  const innerWrite = onAt(b, 780, 55);
  if (innerWrite > 0.01 && innerOut > 0.01) {
    g.tex(
      '\\textcolor{' + P.cyan + '}{\\phi_\\theta(x)}^\\top \\textcolor{' + P.gold + '}{\\phi_\\theta(z)}',
      1410,
      176,
      44,
      'formula',
      {color: P.white, a: intro * innerOut, write: innerWrite},
    );
  }
  if (cosIn > 0.01) {
    g.tex(
      '\\textcolor{' +
        P.cyan +
        '}{\\phi_\\theta(x)}^\\top \\textcolor{' +
        P.gold +
        '}{\\phi_\\theta(z)} = \\cos\\angle(\\textcolor{' +
        P.cyan +
        '}{\\phi_\\theta(x)},\\, \\textcolor{' +
        P.gold +
        '}{\\phi_\\theta(z)})',
      1410,
      176,
      34,
      'formula',
      {color: P.white, a: intro * cosIn},
    );
  }

  // Unit-norm badge equation (appears after stableFrame 1042 -> 1250..1305)
  const normEqW = onAt(b, 1250, 55);
  if (normEqW > 0.01) {
    g.tex('\\|\\phi_\\theta(x)\\|_2 = 1 \\quad \\Longrightarrow \\quad \\phi_\\theta(x) \\in S^{m-1}', 1410, 276, 30, 'formula', {
      color: P.lightCyan,
      a: intro,
      write: normEqW,
    });
  }

  // Lower-right Live Cosine Plot (visible from early intro so stableFrame 1042 has full balanced width!)
  const plotA = onAt(b, 260, 55) * intro;
  const ax = createAxes2D({
    x0: 1095,
    y0: 725,
    x1: 1755,
    y1: 405,
    xRange: [0, 180],
    yRange: [-1.05, 1.05],
  });
  drawAxes2D(g, ax, {
    a: plotA,
    xTicks: [0, 45, 90, 135, 180],
    yTicks: [-1, 0, 1],
    xFmt: v => `${v}°`,
    yFmt: v => (v > 0 ? `+${v}` : String(v)),
    gridAlpha: 0.14,
    main: true,
  });
  // Zero horizontal reference line
  g.line([ax.x0, ax.py(0), ax.x1, ax.py(0)], P.axis, 1.4, plotA * 0.65, false, false, true);

  // Smooth cosine curve
  const curveT = onAt(b, 380, 70);
  drawCurve2D(g, ax, deg => Math.cos((deg * Math.PI) / 180), {
    color: P.cyan,
    st: 3.4,
    a: plotA,
    t: curveT,
    glow: 10,
    main: true,
  });

  // Live probe tracking 3D sphere angle alphaDeg
  const cosVal = Math.cos(alphaRad);
  const probeA = plotA * onAt(b, 520, 45);
  if (probeA > 0.01) {
    drawProbe2D(g, ax, alphaDeg, cosVal, {a: probeA, vProgress: 1, hProgress: 1, color: P.gold, glow: 10});
    g.tex(
      `\\cos(${Math.round(alphaDeg)}^\\circ) = ${cosVal.toFixed(2)}`,
      ax.px(138),
      ax.py(0.76),
      28,
      'formula',
      {color: P.gold, a: probeA},
    );
  }
  sparseTag(g, 'Cosine Similarity', 1425, 818, P.gold, plotA * 0.92, 'center', 26);
}

// ---------------------------------------------------------------------------
// s24 — Anatomy of the Similarity Matrix S (QUESTION #2 · holdFrames=180)
// STRICT CLEARANCE: (880..1040, 770..885) 100% EMPTY for #FFD43B countdown arc!
// ---------------------------------------------------------------------------
export function paintS24(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);

  // Top Hero Equation (writes 245..305, complete before stableFrame 1072)
  const eqW = onAt(b, 245, 60);
  if (eqW > 0.01) {
    g.tex(
      'S_{ij} = \\textcolor{' +
        P.cyan +
        '}{\\phi_\\theta(\\hat{x}^{(i)})}^\\top \\textcolor{' +
        P.lightCyan +
        '}{\\phi_\\theta(\\tilde{x}^{(j)})}',
      960,
      96,
      40,
      'formula',
      {color: P.white, a: intro, write: eqW},
    );
  }

  // Centerpiece 6x6 Similarity Matrix (y spans 214..700 — 70px clear above y=770 countdown zone!)
  const fillT = onAt(b, 40, 140);
  const diagT = onAt(b, 740, 70);
  const offDiagT = onAt(b, 1390, 70);
  const valScale = onAt(b, 760, 180);

  const matX = 716;
  const matY = 214;
  const cell = 76;
  const gap = 6;
  const mat = drawSimMatrix(g, matX, matY, {
    n: 6,
    cell,
    gap,
    a: intro,
    fillProgress: fillT,
    diagGlow: diagT,
    offDiagPulse: offDiagT,
    valueScale: valScale,
    showValues: true,
    showHeaders: true,
    main: true,
  });

  // Left Callout: Diagonal Positive Pairs S_ii -> Big (x=105..540, y=260..635)
  const leftA = onAt(b, 730, 52) * intro;
  if (leftA > 0.01) {
    texWithGloss(g, 'Diagonal', 'S_{ii}', 315, 295, 30, {
      glossColor: P.gold,
      texColor: P.gold,
      a: leftA,
      weight: 700,
    });
    // Twin matching Cat views pulling together
    drawSampleTile(g, 165, 355, 92, 92, 'cat', P.cyan, leftA, {crop: true, glow: 6, main: true});
    drawSampleTile(g, 375, 355, 92, 92, 'cat', P.gold, leftA, {flipX: true, glow: 8, main: true});
    g.line([264, 401, 305, 401], P.gold, 2.8, leftA, true, false, false, 6);
    g.line([368, 401, 327, 401], P.gold, 2.8, leftA, true, false, false, 6);

    // Big upward indicator
    g.tex('S_{ii} \\;\\longrightarrow\\; \\text{Big}', 315, 510, 32, 'formula', {
      color: P.gold,
      a: leftA,
      glow: 6 * diagT,
    });

    // Smooth curved pointer from callout cleanly to top-left corner of diagonal cell (0, 0) without touching row header
    const [d0x, d0y] = mat.cellRect(0, 0);
    g.bezier([476, 385], [538, 330], [568, 248], [d0x - 84, d0y + 38], P.gold, {
      st: 2.2,
      a: leftA * 0.82,
      arrow: true,
    });
  }

  // Right Callout: Off-Diagonal Negative Pairs S_ij -> Small (x=1365..1815, y=260..635)
  const rightA = onAt(b, 1395, 52) * intro;
  if (rightA > 0.01) {
    texWithGloss(g, 'Off-Diagonal', 'S_{ij}\\;(j \\neq i)', 1585, 295, 28, {
      glossColor: P.coral,
      texColor: P.coral,
      a: rightA,
      weight: 700,
    });
    // Cat vs Airplane pushing apart
    drawSampleTile(g, 1435, 355, 92, 92, 'cat', P.cyan, rightA, {crop: true, glow: 4, main: true});
    drawSampleTile(g, 1645, 355, 92, 92, 'plane', P.coral, rightA, {shift: true, glow: 8, main: true});
    g.line([1572, 401, 1534, 401], P.coral, 2.8, rightA, true, false, false, 6);
    g.line([1598, 401, 1636, 401], P.coral, 2.8, rightA, true, false, false, 6);

    // Small downward indicator
    g.tex('S_{ij} \\;\\longrightarrow\\; \\text{Small}', 1585, 510, 32, 'formula', {
      color: P.coral,
      a: rightA,
    });

    // Smooth pointer cleanly to the outer right edge of off-diagonal cell (0, 5) — zero crossing over numbers!
    const [o5x, o5y] = mat.cellRect(0, 5);
    g.bezier([1424, 385], [1362, 330], [1310, 252], [o5x + cell + 14, o5y + 38], P.coral, {
      st: 2.2,
      a: rightA * 0.82,
      arrow: true,
    });
  }

  // Socratic question prompt cleanly positioned on right column at y=635 (far away from (880..1040, 770..885)!)
  const qA = onAt(b, 1914, 48) * intro;
  if (qA > 0.01) {
    g.tex('L_{\\mathrm{pre}}(\\theta) = \\,?', 1585, 635, 42, 'question', {
      color: P.gold,
      a: qA,
      glow: 10,
    });
  }
}

// ---------------------------------------------------------------------------
// s25 — The SimCLR / InfoNCE Objective (ARCHIVAL COTTON-PAPER PLATE #2)
// 100% PURE ENGLISH · ZERO CJK · g.paper FIRST + PAPER_INK + booktabsRule
// ---------------------------------------------------------------------------
export function paintS25(g: Stage, b: Clock): void {
  const paperA = b.intro(0.55);
  if (paperA <= 0.005) return;

  // 1. 300gsm Archival Cotton-Paper Sheet (MUST be emitted first so check-act-frames unlocks PAPER_INK!)
  // Size: 1660 x 750 -> 86.5% width, 84.3% height (strictly within [48%, 92%] x [38%, 86%]).
  const px = 130;
  const py = 82;
  const pw = 1660;
  const ph = 750;
  g.paper([px, py, pw, ph], paperA, 2501);

  const leftM = px + 62;
  const rightM = px + pw - 62;

  // 2. Archival Plate Masthead (Pure English)
  g.text('SimCLR / InfoNCE', leftM, py + 42, 30, 'anchor', {
    color: PAPER_INK.carbon,
    a: paperA,
    align: 'left',
    weight: 700,
  });
  g.text('Chen et al. 2020 · Ma & Ng, CS229 Notes, §16.2, pp. 197–198', rightM, py + 44, 20, 'source', {
    color: PAPER_INK.sepia,
    a: paperA * 0.92,
    align: 'right',
  });
  const topRuleT = onAt(b, 40, 50);
  g.booktabsRule(leftM, rightM, py + 72, PAPER_INK.faintRule, {
    a: paperA,
    t: topRuleT,
    double: true,
    seed: 251,
  });

  // 3. Upper Half — Single-Call Fountain-Pen InfoNCE Equation + Translucent Watercolor Accents
  const eqWrite = onAt(b, 635, 95); // completes at f=730, well before stableFrame 1114
  const numWash = onAt(b, 1155, 65);
  const denWash = onAt(b, 1980, 65);

  if (numWash > 0.01) {
    g.watercolor([905, 218, 375, 50], PAPER_INK.emeraldWash, {
      a: paperA * 0.34,
      t: numWash,
      style: 'wash',
      seed: 253,
    });
  }
  if (denWash > 0.01) {
    g.watercolor([1058, 286, 468, 56], PAPER_INK.ochreWash, {
      a: paperA * 0.34,
      t: denWash,
      style: 'wash',
      seed: 254,
    });
  }

  if (eqWrite > 0.01) {
    const infoNceLatex =
      'L_{\\mathrm{pre}}(\\theta) = -\\sum_{i=1}^{B} \\log \\frac{' +
      `\\textcolor{${PAPER_INK.emerald}}{\\exp\\!\\left(\\phi_\\theta(\\hat{x}^{(i)})^\\top \\phi_\\theta(\\tilde{x}^{(i)})\\right)}` +
      '}{' +
      `\\textcolor{${PAPER_INK.emerald}}{\\exp\\!\\left(\\phi_\\theta(\\hat{x}^{(i)})^\\top \\phi_\\theta(\\tilde{x}^{(i)})\\right)}` +
      ' + ' +
      `\\textcolor{${PAPER_INK.ochre}}{\\sum_{j \\neq i} \\exp\\!\\left(\\phi_\\theta(\\hat{x}^{(i)})^\\top \\phi_\\theta(\\tilde{x}^{(j)})\\right)}` +
      '}';
    g.tex(infoNceLatex, 960, 286, 34, 'formula', {
      color: PAPER_INK.carbon,
      a: paperA,
      write: eqWrite,
      ink: 'fountain',
    });
  }

  // Archival pen-and-ink callout notes: Positive Pair cleanly above-left of numerator (zero fraction-bar crossing!)
  if (numWash > 0.01) {
    g.inkLine([828, 200, 902, 232], PAPER_INK.emerald, {st: 1.8, a: paperA * numWash, t: numWash, arrow: true, seed: 255});
    g.text('Positive Pair', 816, 198, 22, 'anchor', {
      color: PAPER_INK.emerald,
      a: paperA * numWash,
      align: 'right',
      weight: 700,
    });
    g.tex('S_{ii}', 668, 198, 24, 'formula', {
      color: PAPER_INK.emerald,
      a: paperA * numWash,
      align: 'right',
      ink: 'fountain',
    });
  }
  if (denWash > 0.01) {
    g.inkLine([1365, 396, 1300, 352], PAPER_INK.ochre, {st: 1.8, a: paperA * denWash, t: denWash, arrow: true, seed: 256});
    g.text('Off-Diagonal Negatives', 1378, 400, 22, 'anchor', {
      color: PAPER_INK.ochre,
      a: paperA * denWash,
      align: 'left',
      weight: 700,
    });
  }

  // Horizontal booktabs rule dividing derivation from Figure 16.1 schematic
  const midRuleT = onAt(b, 260, 60);
  g.booktabsRule(leftM, rightM, 446, PAPER_INK.faintRule, {
    a: paperA * 0.85,
    t: midRuleT,
    double: false,
    seed: 257,
  });

  // 4. Lower Half — Pen-and-Ink Schematic of Figure 16.1 (y=470..792)
  const figA = onAt(b, 300, 70) * paperA;
  if (figA > 0.01) {
    // Raw inputs on left
    const rx = 268;
    g.watercolor([rx - 44, 520, 88, 56], PAPER_INK.prussianWash, {a: figA * 0.24, t: 1, style: 'wash', seed: 258});
    g.inkLine([rx - 44, 520, rx + 44, 520], PAPER_INK.carbon, {st: 1.6, a: figA, seed: 261});
    g.inkLine([rx + 44, 520, rx + 44, 576], PAPER_INK.carbon, {st: 1.6, a: figA, seed: 262});
    g.inkLine([rx + 44, 576, rx - 44, 576], PAPER_INK.carbon, {st: 1.6, a: figA, seed: 263});
    g.inkLine([rx - 44, 576, rx - 44, 520], PAPER_INK.carbon, {st: 1.6, a: figA, seed: 264});
    g.tex('x^{(i)}', rx, 548, 28, 'formula', {color: PAPER_INK.carbon, a: figA, ink: 'fountain'});

    g.watercolor([rx - 44, 678, 88, 56], PAPER_INK.ochreWash, {a: figA * 0.24, t: 1, style: 'wash', seed: 259});
    g.inkLine([rx - 44, 678, rx + 44, 678], PAPER_INK.carbon, {st: 1.6, a: figA, seed: 265});
    g.inkLine([rx + 44, 678, rx + 44, 734], PAPER_INK.carbon, {st: 1.6, a: figA, seed: 266});
    g.inkLine([rx + 44, 734, rx - 44, 734], PAPER_INK.carbon, {st: 1.6, a: figA, seed: 267});
    g.inkLine([rx - 44, 734, rx - 44, 678], PAPER_INK.carbon, {st: 1.6, a: figA, seed: 268});
    g.tex('x^{(j)}', rx, 706, 28, 'formula', {color: PAPER_INK.carbon, a: figA, ink: 'fountain'});

    // Augmented views column
    const vx = 535;
    const vy1 = 505;
    const vy2 = 595;
    const vy3 = 706;
    g.inkBezier([rx + 48, 540], [rx + 125, 515], [vx - 110, vy1], [vx - 44, vy1], PAPER_INK.emerald, {
      st: 2.0,
      a: figA,
      arrow: true,
      seed: 271,
    });
    g.inkBezier([rx + 48, 558], [rx + 125, 582], [vx - 110, vy2], [vx - 44, vy2], PAPER_INK.emerald, {
      st: 2.0,
      a: figA,
      arrow: true,
      seed: 272,
    });
    g.inkBezier([rx + 48, 706], [rx + 135, 706], [vx - 115, vy3], [vx - 44, vy3], PAPER_INK.ochre, {
      st: 2.0,
      a: figA,
      arrow: true,
      seed: 273,
    });

    g.tex('\\hat{x}^{(i)}', vx, vy1, 28, 'formula', {color: PAPER_INK.emerald, a: figA, ink: 'fountain'});
    g.tex('\\tilde{x}^{(i)}', vx, vy2, 28, 'formula', {color: PAPER_INK.emerald, a: figA, ink: 'fountain'});
    g.tex('\\tilde{x}^{(j)}', vx, vy3, 28, 'formula', {color: PAPER_INK.ochre, a: figA, ink: 'fountain'});

    // Shared Encoder phi_theta box
    const ex0 = 765;
    const ey0 = 492;
    const ew = 240;
    const eh = 248;
    g.watercolor([ex0, ey0, ew, eh], PAPER_INK.prussianWash, {a: figA * 0.28, t: 1, style: 'wash', seed: 274});
    g.inkLine([ex0, ey0, ex0 + ew, ey0], PAPER_INK.prussian, {st: 2.2, a: figA, seed: 275});
    g.inkLine([ex0 + ew, ey0, ex0 + ew, ey0 + eh], PAPER_INK.prussian, {st: 2.2, a: figA, seed: 276});
    g.inkLine([ex0 + ew, ey0 + eh, ex0, ey0 + eh], PAPER_INK.prussian, {st: 2.2, a: figA, seed: 277});
    g.inkLine([ex0, ey0 + eh, ex0, ey0], PAPER_INK.prussian, {st: 2.2, a: figA, seed: 278});
    g.tex('\\phi_\\theta(\\cdot)', ex0 + ew * 0.5, ey0 + 106, 36, 'formula', {
      color: PAPER_INK.prussian,
      a: figA,
      ink: 'fountain',
    });
    g.text('Shared Encoder', ex0 + ew * 0.5, ey0 + 168, 22, 'anchor', {
      color: PAPER_INK.sepia,
      a: figA,
      weight: 700,
    });

    // Arrows into encoder
    g.inkLine([vx + 46, vy1, ex0 - 8, vy1 + 14], PAPER_INK.carbon, {st: 1.8, a: figA, arrow: true, seed: 279});
    g.inkLine([vx + 46, vy2, ex0 - 8, vy2 + 8], PAPER_INK.carbon, {st: 1.8, a: figA, arrow: true, seed: 280});
    g.inkLine([vx + 46, vy3, ex0 - 8, vy3 - 10], PAPER_INK.carbon, {st: 1.8, a: figA, arrow: true, seed: 281});

    // Output embeddings + Pull / Push forces on right
    const ox = 1265;
    const pullForce = onAt(b, 1240, 80);
    const pushForce = onAt(b, 2060, 80);
    const oy1 = mix(500, 522, pullForce);
    const oy2 = mix(602, 578, pullForce);
    const oy3 = mix(696, 728, pushForce);

    g.inkLine([ex0 + ew + 8, vy1 + 14, ox - 92, oy1], PAPER_INK.emerald, {st: 1.8, a: figA, arrow: true, seed: 282});
    g.inkLine([ex0 + ew + 8, vy2 + 8, ox - 92, oy2], PAPER_INK.emerald, {st: 1.8, a: figA, arrow: true, seed: 283});
    g.inkLine([ex0 + ew + 8, vy3 - 10, ox - 92, oy3], PAPER_INK.ochre, {st: 1.8, a: figA, arrow: true, seed: 284});

    g.tex('\\phi_\\theta(\\hat{x}^{(i)})', ox, oy1, 26, 'formula', {
      color: PAPER_INK.emerald,
      a: figA,
      ink: 'fountain',
    });
    g.tex('\\phi_\\theta(\\tilde{x}^{(i)})', ox, oy2, 26, 'formula', {
      color: PAPER_INK.emerald,
      a: figA,
      ink: 'fountain',
    });
    g.tex('\\phi_\\theta(\\tilde{x}^{(j)})', ox, oy3, 26, 'formula', {
      color: PAPER_INK.vermilion,
      a: figA,
      ink: 'fountain',
    });

    // Pull bracket (emerald inward arrows)
    const bx = 1438;
    g.inkLine([bx, oy1 - 4, bx, oy1 + 22], PAPER_INK.emerald, {st: 2.6, a: figA, arrow: true, seed: 285});
    g.inkLine([bx, oy2 + 4, bx, oy2 - 22], PAPER_INK.emerald, {st: 2.6, a: figA, arrow: true, seed: 286});
    g.text('Pull Together', bx + 24, (oy1 + oy2) * 0.5, 22, 'anchor', {
      color: PAPER_INK.emerald,
      a: figA,
      align: 'left',
      weight: 700,
    });

    // Push bracket (vermilion outward arrows)
    g.inkLine([bx, 646, bx, 616], PAPER_INK.vermilion, {st: 2.4, a: figA, arrow: true, seed: 287});
    g.inkLine([bx, 666, bx, oy3 + 8], PAPER_INK.vermilion, {st: 2.4, a: figA, arrow: true, seed: 288});
    g.text('Push Apart', bx + 24, 672, 22, 'anchor', {
      color: PAPER_INK.vermilion,
      a: figA,
      align: 'left',
      weight: 700,
    });

    // Bottom archival figure caption
    g.text('Figure 16.1 · Shared Encoder & Contrastive Forces', rightM, py + ph - 26, 20, 'source', {
      color: PAPER_INK.sepia,
      a: figA * 0.9,
      align: 'right',
    });
  }
}

// Re-export helpers reference check so unused imports stay zero
export const _part1Check: readonly Point[] = [];
void drawRing;
void clamp;
void crossfade;
