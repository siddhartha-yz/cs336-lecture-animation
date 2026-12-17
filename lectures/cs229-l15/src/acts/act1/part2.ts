// CS229 L15 · Act 1 Part 2 (s06..s10) — True 3B1B v4 Gold Standard (100% Pure English Canvas)
// Includes Archival 300gsm Cotton-Paper Plate #1 in s09_tokenization_formal_plate (ZERO CJK).
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  drawGlowDot,
  drawRing,
  offAt,
  onAt,
  safeText,
} from '../../kit';
import {drawCurve3D, drawGrid3D, drawSurface3D, makeCam3D, type Vec3} from '../../cinema3d';
import {PAPER_INK} from '../../paper-texture';
import {PALETTE as P} from '../../theme/palette';
import type {SceneDraw} from './part1';

function tokenTile(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  color: string,
  fill2: string,
  a: number,
  {
    fontSize = 28,
    font = 'mono' as 'serif' | 'math' | 'mono' | 'symbol',
    glow = 0,
    textColor = P.white as string,
    main = true,
  } = {},
): void {
  if (a <= 0.005) return;
  g.gradRect([x, y, w, h], color, fill2, {
    dir: 'y',
    line: color,
    st: 2.2,
    a: a * 0.24,
    glow: glow * 0.6,
    main,
  });
  g.rect([x, y, w, h], color, 2.2, a, main, false, glow);
  g.text(label, x + w * 0.5, y + h * 0.5, fontSize, 'sample', {
    color: textColor,
    a,
    font,
    weight: 700,
  });
}

// ===========================================================================
// s06 · Vocabulary and Token IDs (frames=2664, stableFrames=[1210, 2264])
// ===========================================================================
function s06VocabularyAndTokenIds(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const exit = b.exit(0.35);
  const env = intro * exit;

  // --- RIGHT PANEL: Fixed Vocabulary V Ledger (active throughout) ---
  const vocabA = env * onAt(b, 80, 44);
  const vX = 1445;
  const vY = 128;
  const vW = 345;
  const vH = 384;
  if (vocabA > 0.01) {
    g.rect([vX, vY, vW, vH], P.blue, 2.0, vocabA * 0.85, true, false, 6);
    g.tex(`\\mathcal{V}`, vX + 42, vY + 42, 34, 'formula', {
      color: P.gold,
      a: vocabA,
    });
    safeText(g, 'Fixed Vocabulary', vX + 76, vY + 42, 22, 'anchor', {
      color: P.white,
      a: vocabA,
      align: 'left',
      weight: 700,
    });
    g.line([vX + 20, vY + 74, vX + vW - 20, vY + 74], P.axis, 1.4, vocabA * 0.8);

    const ledgerRows = [
      {id: '1', tok: 'A', col: P.cyan, at: 240},
      {id: '13', tok: '.', col: P.purple, at: 360},
      {id: '250', tok: '·runs', col: P.blue, at: 420},
      {id: '356', tok: '·dog', col: P.green, at: 470},
      {id: '904', tok: 'un', col: P.lightCyan, at: 520},
      {id: '2048', tok: '<EOS>', col: P.gold, at: 540},
    ] as const;

    for (let i = 0; i < ledgerRows.length; i++) {
      const row = ledgerRows[i];
      const ry = vY + 106 + i * 44;
      const ra = vocabA * onAt(b, row.at, 36);
      if (ra <= 0.01) continue;
      g.text(row.id, vX + 82, ry, 22, 'number', {
        color: P.gold,
        a: ra * 0.9,
        align: 'right',
        font: 'mono',
      });
      g.line([vX + 98, ry, vX + 132, ry], P.axis, 1.4, ra * 0.65, true);
      g.text(row.tok, vX + 148, ry, 23, 'sample', {
        color: row.col,
        a: ra,
        align: 'left',
        font: 'mono',
        weight: 700,
      });
    }
  }

  // --- TOP RAIL: "A dog runs." with Leading Whitespace Dots -> Token IDs ---
  const sentA = env * onAt(b, 800, 44);
  const railBaseA = env * mix(0.28, 1.0, onAt(b, 800, 44));
  const railY = 162;

  // Clean raw sentence preview rail
  g.line([140, railY - 36, 1340, railY - 36], P.axis, 1.2, railBaseA * 0.55, false, true);
  g.line([140, railY + 36, 1340, railY + 36], P.axis, 1.2, railBaseA * 0.55, false, true);
  g.text('"A dog runs."', 740, railY, 34, 'sample', {
    color: P.white,
    a: railBaseA,
    font: 'mono',
    weight: 700,
  });

  // 4 separated token blocks (appear sequentially on exact word timings: A@1170, dog@1314, runs@1512, .@1704)
  const pieces = [
    {tok: 'A', id: '1', x: 185, w: 155, col: P.cyan, f2: P.blue, at: 1150, hasWs: false},
    {tok: '·dog', id: '356', x: 420, w: 265, col: P.green, f2: P.blue, at: 1310, hasWs: true},
    {tok: '·runs', id: '250', x: 765, w: 295, col: P.blue, f2: P.cyan, at: 1505, hasWs: true},
    {tok: '.', id: '13', x: 1140, w: 145, col: P.purple, f2: P.magenta, at: 1690, hasWs: false},
  ] as const;

  const pieceY = 274;
  const pieceH = 74;
  const idY = 468;
  const idH = 60;

  for (let i = 0; i < pieces.length; i++) {
    const pc = pieces[i];
    const pa = env * onAt(b, pc.at, 40);
    if (pa > 0.01) {
      const cx = pc.x + pc.w * 0.5;
      // Drop wire from sentence to token tile
      g.bezier(
        [mix(590, 890, i / 3), railY + 36],
        [mix(590, 890, i / 3), railY + 68],
        [cx, pieceY - 34],
        [cx, pieceY - 4],
        pc.col,
        {st: 2.0, a: pa * 0.72, t: pa},
      );
      tokenTile(g, pc.x, pieceY, pc.w, pieceH, pc.tok, pc.col, pc.f2, pa, {
        fontSize: 32,
        glow: 10,
      });
      // Highlight leading whitespace dot explicitly right on the middot glyph
      if (pc.hasWs) {
        const wsOffset = pc.tok.length === 4 ? -31 : -40;
        const wsX = cx + wsOffset;
        drawRing(g, wsX, pieceY + pieceH * 0.5, 13, P.gold, {st: 2.2, a: pa * 0.92, glow: 10});
      }
    }

    // Drop vertical bezier wire into integer ID badge (f >= 1860)
    const idA = env * onAt(b, 1860 + i * 36, 40);
    if (idA > 0.01) {
      const cx = pc.x + pc.w * 0.5;
      g.bezier(
        [cx, pieceY + pieceH + 6],
        [cx, pieceY + pieceH + 54],
        [cx, idY - 54],
        [cx, idY - 6],
        P.gold,
        {st: 2.6, a: idA * 0.88, t: idA, arrow: true, glow: 8, main: true},
      );
      const idW = 120;
      g.rect([cx - idW * 0.5, idY, idW, idH], P.gold, 2.4, idA, true, false, 10);
      g.text(pc.id, cx, idY + idH * 0.5, 30, 'number', {
        color: P.gold,
        a: idA,
        font: 'mono',
        weight: 700,
      });
    }
  }

  safeText(g, 'Leading Whitespace', 740, pieceY - 26, 22, 'anchor', {
    color: P.gold,
    a: env * onAt(b, 1320, 38),
    weight: 700,
  });
  safeText(g, 'Token IDs', 740, idY + idH + 34, 24, 'anchor', {
    color: P.gold,
    a: env * onAt(b, 1980, 40),
    align: 'center',
    weight: 700,
  });

  // --- LOWER RAIL PHASE 1 (f = 160..2160): Vocabulary Composition Categories (keeps stableFrame 1210 balanced) ---
  const catEnv = env * onAt(b, 160, 44) * offAt(b, 2130, 42);
  if (catEnv > 0.01) {
    const cats = [
      {name: 'Subwords', col: P.cyan, f2: P.blue},
      {name: 'Common Words', col: P.green, f2: P.blue},
      {name: 'Punctuation', col: P.purple, f2: P.magenta},
      {name: 'Whitespace', col: P.gold, f2: P.orange},
      {name: 'Raw Bytes', col: P.lightCyan, f2: P.blue},
      {name: 'Special', col: P.coral, f2: P.orange},
    ] as const;
    const startX = 155;
    const chipW = 248;
    const chipGap = 24;
    const chipY = 648;
    for (let i = 0; i < cats.length; i++) {
      const c = cats[i];
      const ca = catEnv * onAt(b, 220 + i * 50, 36);
      if (ca <= 0.01) continue;
      tokenTile(g, startX + i * (chipW + chipGap), chipY, chipW, 66, c.name, c.col, c.f2, ca, {
        fontSize: 22,
        font: 'serif',
        glow: 6,
      });
    }
  }

  // --- LOWER RAIL PHASE 2 (f >= 2180, active on stableFrame 2264): "unhappiness" -> un | h | appiness ---
  const unhEnv = env * onAt(b, 2180, 48);
  if (unhEnv > 0.01) {
    const uY = 668;
    const uH = 84;
    const splitT = onAt(b, 2465, 56);
    const gap = mix(0, 44, splitT);

    const wUn = 175;
    const wH = 115;
    const wApp = 365;
    const tot = wUn + wH + wApp + gap * 2;
    const xUn = 960 - tot * 0.5;
    const xH = xUn + wUn + gap;
    const xApp = xH + wH + gap;

    g.line([200, uY + uH * 0.5, 1720, uY + uH * 0.5], P.axis, 1.3, unhEnv * 0.4, false, true);
    safeText(g, 'Unexpected Split', 960, uY - 38, 25, 'anchor', {
      color: P.coral,
      a: unhEnv,
      weight: 700,
    });

    tokenTile(g, xUn, uY, wUn, uH, 'un', P.cyan, P.blue, unhEnv, {fontSize: 34, glow: 8});
    tokenTile(g, xH, uY, wH, uH, 'h', P.coral, P.orange, unhEnv, {fontSize: 34, glow: 14 * splitT});
    tokenTile(g, xApp, uY, wApp, uH, 'appiness', P.gold, P.orange, unhEnv, {fontSize: 34, glow: 8});

    // Gold slicing bars flashing during split
    const sVis = onAt(b, 2450, 22) * offAt(b, 2595, 28);
    if (sVis > 0.01) {
      const s1 = xUn + wUn + gap * 0.5;
      const s2 = xH + wH + gap * 0.5;
      g.line([s1, uY - 22, s1, uY + uH + 22], P.gold, 3.6, env * sVis, false, false, false, 14);
      g.line([s2, uY - 22, s2, uY + uH + 22], P.gold, 3.6, env * sVis, false, false, false, 14);
    }
  }
}

// ===========================================================================
// s07 · Vocabulary Scale and Pricing (frames=2645, stableFrames=[1222, 2248])
// ===========================================================================
function s07VocabularyScaleAndPricing(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const exit = b.exit(0.35);
  const env = intro * exit;

  // --- UPPER STAGE: Logarithmic Vocabulary Scale Bar (10^2 -> 10^5 -> 248,320 -> 2^18) ---
  const barX0 = 165;
  const barX1 = 1555;
  const barY = 264;
  const barH = 44;
  const logMin = 2.0; // 10^2 = 100
  const logMax = Math.log10(280000); // clean ceiling right above 2^18 = 262,144

  const logX = (val: number) => mix(barX0, barX1, (Math.log10(val) - logMin) / (logMax - logMin));

  // Scale backbone track
  g.rect([barX0, barY, barX1 - barX0, barH], P.axis, 2.0, env * 0.85, true);

  // Major log ticks (write: 1, fade smoothly with env)
  const ticks = [
    {val: 100, latex: '10^2', note: 'ASCII Bytes'},
    {val: 1000, latex: '10^3', note: ''},
    {val: 10000, latex: '10^4', note: ''},
    {val: 100000, latex: '10^5', note: '100K'},
  ] as const;

  for (const tk of ticks) {
    const tx = logX(tk.val);
    g.line([tx, barY - 10, tx, barY + barH + 14], P.gloss, 2.0, env * 0.85);
    g.tex(tk.latex, tx, barY + barH + 44, 28, 'formula', {
      color: tk.val === 100000 ? P.cyan : P.gloss,
      a: env,
    });
    if (tk.note) {
      safeText(g, tk.note, tx, barY + barH + 80, 20, 'gloss', {
        color: tk.val === 100000 ? P.cyan : P.axis,
        a: env * 0.9,
      });
    }
  }

  // Animated progress fill from 10^2 -> 10^5 -> 248,320
  const to100k = onAt(b, 380, 62);
  const toQwen = onAt(b, 660, 74);
  const curVal = Math.pow(
    10,
    mix(
      mix(2.0, 5.0, to100k),
      Math.log10(248320),
      toQwen,
    ),
  );
  const fillW = Math.max(2, logX(curVal) - barX0);
  g.gradRect([barX0, barY + 2, fillW, barH - 4], P.cyan, P.gold, {
    dir: 'x',
    line: P.gold,
    st: 1.5,
    a: env * 0.92,
    glow: 10 * toQwen,
    main: true,
  });

  // Qwen 3.5: 248,320 Gold Beacon (cleanly owns upper sky left of pin)
  const qwenX = logX(248320);
  const qwenA = env * onAt(b, 710, 44);
  if (qwenA > 0.01) {
    g.line([qwenX, barY - 64, qwenX, barY + barH + 6], P.gold, 3.0, qwenA, false, true, false, 10);
    drawGlowDot(g, qwenX, barY - 68, 9, P.gold, {a: qwenA, glow: 14, main: true});
    safeText(g, 'Qwen 3.5: 248,320', qwenX - 18, barY - 102, 30, 'anchor', {
      color: P.gold,
      a: qwenA,
      align: 'right',
      weight: 700,
    });
  }

  // 18-bit budget ceiling (2^18 = 262,144) + Purple Special Tokens headroom slice (clean right margin!)
  const bitX = logX(262144);
  const bitA = env * onAt(b, 1090, 44);
  if (bitA > 0.01) {
    const spW = Math.max(12, bitX - qwenX);
    g.gradRect([qwenX, barY + 2, spW, barH - 4], P.purple, P.magenta, {
      dir: 'x',
      line: P.purple,
      st: 2.0,
      a: bitA * 0.92,
      glow: 12,
      main: true,
    });
    g.line([bitX, barY - 26, bitX, barY + barH + 22], P.purple, 2.4, bitA, false, false, true);

    // 2^18 TeX positioned cleanly to the right of the ceiling tick (zero overlap with 10^5!)
    const bitTexWrite = onAt(b, 1115, 50);
    if (bitTexWrite > 0.01) {
      g.tex(`2^{18} = 262{,}144`, barX1 + 24, barY + barH + 44, 26, 'formula', {
        color: P.purple,
        a: bitA,
        align: 'left',
        write: bitTexWrite,
      });
    }

    const spLabelA = env * onAt(b, 1300, 40);
    if (spLabelA > 0.01) {
      g.line([bitX + 4, barY + barH * 0.5, barX1 + 20, barY + barH * 0.5], P.purple, 2.2, spLabelA, false, false, false, 6);
      safeText(g, 'Special Tokens', barX1 + 28, barY + barH * 0.5, 24, 'anchor', {
        color: P.purple,
        a: spLabelA,
        align: 'left',
        weight: 700,
      });
    }
  }

  // --- LOWER PHASE 1 (f = 460..1540, ensures rich height on stableFrame 1222): 18-Bit Budget Slot Allocation ---
  const allocEnv = env * onAt(b, 460, 44) * offAt(b, 1500, 44);
  if (allocEnv > 0.01) {
    const ay = 528;
    const ah = 74;
    const ax0 = 240;
    const totalW = 1440;
    const activeW = totalW * (248320 / 262144);
    const reservedW = totalW - activeW;

    g.gradRect([ax0, ay, activeW, ah], P.blue, P.cyan, {
      dir: 'x',
      line: P.cyan,
      st: 2.0,
      a: allocEnv * 0.72,
      main: true,
    });
    g.text('Active Subword & Byte Slots · 248,320', ax0 + activeW * 0.5, ay + ah * 0.5, 24, 'anchor', {
      color: P.white,
      a: allocEnv,
      weight: 700,
    });

    const resA = allocEnv * onAt(b, 1180, 40);
    g.gradRect([ax0 + activeW, ay, reservedW, ah], P.purple, P.magenta, {
      dir: 'x',
      line: P.purple,
      st: 2.0,
      a: resA * 0.88,
      glow: 10,
      main: true,
    });
    safeText(g, '18-Bit Budget Ceiling', ax0 + totalW * 0.5, ay + ah + 40, 23, 'gloss', {
      color: P.gloss,
      a: allocEnv * onAt(b, 1110, 40),
    });
  }

  // --- LOWER PHASE 2 (f >= 1560, active on stableFrame 2248): 1,000 vs 1,500 Tokens Pricing Ruler ---
  const priceEnv = env * onAt(b, 1560, 48);
  if (priceEnv > 0.01) {
    const rX = 250;
    const yTop = 532;
    const yBot = 672;
    const barHeight = 68;
    const w1000 = 840;
    const w1500 = 1260; // exact 1.5x length!

    // Left vertical alignment bracket indicating "Exact Same Passage"
    g.line([rX - 28, yTop, rX - 28, yBot + barHeight], P.white, 2.4, priceEnv * 0.85, false, true);
    g.line([rX - 28, yTop, rX - 12, yTop], P.white, 2.4, priceEnv * 0.85);
    g.line([rX - 28, yBot + barHeight, rX - 12, yBot + barHeight], P.white, 2.4, priceEnv * 0.85);
    safeText(g, 'Same Text', rX - 44, (yTop + yBot + barHeight) * 0.5, 22, 'anchor', {
      color: P.gloss,
      a: priceEnv,
      align: 'right',
      weight: 700,
    });

    safeText(g, '1,000 vs 1,500 Tokens', 960, yTop - 42, 28, 'anchor', {
      color: P.white,
      a: priceEnv * onAt(b, 1860, 40),
      weight: 700,
    });

    // Bar 1: Coarser Tokenizer (1,000 tokens)
    const b1T = onAt(b, 1740, 56);
    const curW1 = w1000 * b1T;
    if (curW1 > 4) {
      g.gradRect([rX, yTop, curW1, barHeight], P.blue, P.cyan, {
        dir: 'x',
        line: P.cyan,
        st: 2.2,
        a: priceEnv * 0.9,
        glow: 8,
        main: true,
      });
      // Coarse segmentation ticks
      const nTicks1 = 16;
      for (let i = 1; i < nTicks1; i++) {
        const tx = rX + (w1000 * i) / nTicks1;
        if (tx < rX + curW1 - 4) {
          g.line([tx, yTop + 6, tx, yTop + barHeight - 6], P.bg, 1.8, priceEnv * 0.6);
        }
      }
      safeText(g, '1,000 tokens', rX + curW1 + 22, yTop + barHeight * 0.5, 26, 'number', {
        color: P.cyan,
        a: priceEnv * b1T,
        align: 'left',
        weight: 700,
      });
    }

    // Bar 2: Finer-Grained Tokenizer (1,500 tokens = 1.5x)
    const b2T = onAt(b, 2060, 68);
    const curW2 = w1500 * b2T;
    if (curW2 > 4) {
      g.gradRect([rX, yBot, curW2, barHeight], P.orange, P.coral, {
        dir: 'x',
        line: P.coral,
        st: 2.2,
        a: priceEnv * 0.92,
        glow: 10,
        main: true,
      });
      // Denser fine-grained ticks (24 vs 16 = 1.5x denser!)
      const nTicks2 = 24;
      for (let i = 1; i < nTicks2; i++) {
        const tx = rX + (w1500 * i) / nTicks2;
        if (tx < rX + curW2 - 4) {
          g.line([tx, yBot + 6, tx, yBot + barHeight - 6], P.bg, 1.6, priceEnv * 0.6);
        }
      }
      safeText(g, '1,500 tokens', rX + curW2 + 22, yBot + barHeight * 0.5, 26, 'number', {
        color: P.coral,
        a: priceEnv * b2T,
        align: 'left',
        weight: 700,
      });
    }

    // Dotted comparison drop-line at 1,000-token boundary + 1.5x Cost Callout
    const ratioA = priceEnv * onAt(b, 2140, 44);
    if (ratioA > 0.01) {
      const splitX = rX + w1000;
      g.line([splitX, yTop + barHeight + 4, splitX, yBot + barHeight + 36], P.gold, 2.2, ratioA, false, false, true);
      g.line([splitX + 6, yBot + barHeight + 24, rX + w1500 - 6, yBot + barHeight + 24], P.gold, 2.8, ratioA, true, true, false, 8);
      safeText(g, '1.5x Token Cost', (splitX + rX + w1500) * 0.5, yBot + barHeight + 54, 26, 'anchor', {
        color: P.gold,
        a: ratioA,
        weight: 700,
      });
    }
  }
}

// ===========================================================================
// s08 · BPE Greedy Merges (frames=2523, stableFrames=[1168, 2145])
// ===========================================================================
function s08BpeGreedyMerges(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const exit = b.exit(0.35);
  const env = intro * exit;

  // Header & citation
  safeText(g, 'Byte-Pair Encoding', 700, 92, 32, 'anchor', {
    color: P.cyan,
    a: env * onAt(b, 140, 40),
    weight: 700,
  });
  safeText(g, 'Sennrich et al. (2016) · SentencePiece', 165, 838, 18, 'source', {
    color: P.gloss,
    a: env * onAt(b, 480, 40) * 0.85,
    align: 'left',
  });

  // --- RIGHT COLUMN: Growing Vocabulary Stack |V| ---
  const stackX = 1405;
  const stackY = 146;
  const stackW = 375;
  const stackH = 650;
  g.rect([stackX, stackY, stackW, stackH], P.axis, 2.0, env * 0.85, true);

  g.tex(`|\\mathcal{V}|`, stackX + 76, stackY - 26, 32, 'formula', {
    color: P.gold,
    a: env,
  });

  // Live merge progress phases
  const m1 = onAt(b, 1575, 62); // i + n -> in
  const m2 = onAt(b, 1885, 64); // in + g -> ing
  const m3 = onAt(b, 2035, 64); // t + i + o + n -> tion (finishes 2099 << stableFrame 2145!)
  const m4 = onAt(b, 2150, 52); // common whole word -> "the"

  // Smooth vocab size readout
  const vocabCount = Math.round(256 + m1 * 1 + m2 * 1 + m3 * 1 + m4 * 99741);
  const vocabStr = vocabCount > 1000 ? '100,000+' : String(vocabCount);
  g.text(vocabStr, stackX + 130, stackY - 26, 28, 'number', {
    color: P.white,
    a: env,
    align: 'left',
    font: 'mono',
    weight: 700,
  });

  // Base 256 Bytes block at bottom of stack
  const baseH = 148;
  g.gradRect([stackX + 18, stackY + stackH - baseH - 16, stackW - 36, baseH], P.blue, P.cyan, {
    dir: 'y',
    line: P.cyan,
    st: 2.0,
    a: env * 0.65,
    main: true,
  });
  g.text('256 Atomic Bytes', stackX + stackW * 0.5, stackY + stackH - baseH * 0.5 - 16, 24, 'anchor', {
    color: P.white,
    a: env,
    weight: 700,
  });

  // Newly minted BPE merge entries stacking upward
  const stackEntries = [
    {label: '+  "in"', rule: 'i + n', col: P.gold, f2: P.orange, prog: m1},
    {label: '+  "ing"', rule: 'in + g', col: P.green, f2: P.blue, prog: m2},
    {label: '+  "tion"', rule: 'ti + on', col: P.purple, f2: P.magenta, prog: m3},
    {label: '+  "the"  …', rule: 'whole words', col: P.cyan, f2: P.blue, prog: m4},
  ] as const;

  const entryH = 84;
  const entryGap = 15;
  for (let i = 0; i < stackEntries.length; i++) {
    const se = stackEntries[i];
    if (se.prog <= 0.01) continue;
    const ey = stackY + stackH - baseH - 34 - (i + 1) * (entryH + entryGap) + mix(28, 0, se.prog);
    const ea = env * se.prog;
    g.gradRect([stackX + 22, ey, stackW - 44, entryH], se.col, se.f2, {
      dir: 'y',
      line: se.col,
      st: 2.2,
      a: ea * 0.24,
      glow: 6,
      main: true,
    });
    g.rect([stackX + 22, ey, stackW - 44, entryH], se.col, 2.2, ea, true, false, 10);
    g.text(se.label, stackX + stackW * 0.5, ey + entryH * 0.36, 25, 'sample', {
      color: P.white,
      a: ea,
      font: 'mono',
      weight: 700,
    });
    g.text(se.rule, stackX + stackW * 0.5, ey + entryH * 0.76, 18, 'source', {
      color: P.gloss,
      a: ea * 0.88,
      align: 'center',
      font: 'mono',
    });
  }

  // --- LEFT + CENTER: Live Mini Corpus Strip & Greedy Pair Merger ---
  const corpX = 135;
  const corpY1 = 195; // Word 1: r u n n [i n g]
  const corpY2 = 296; // Word 2: t r a [i n] [i n g]   &   a c [t i o n]

  // Helper to draw a row of smoothly merging tiles
  // Row 1: "running" -> r | u | n | n | [i+n -> in -> ing]
  const tileH = 64;
  const baseTileW = 68;
  const tGap = 10;

  // Prefix "r u n n"
  const r1Prefix = ['r', 'u', 'n', 'n'];
  for (let i = 0; i < r1Prefix.length; i++) {
    tokenTile(g, corpX + i * (baseTileW + tGap), corpY1, baseTileW, tileH, r1Prefix[i], P.cyan, P.blue, env, {
      fontSize: 28,
    });
  }
  const ingStartX = corpX + 4 * (baseTileW + tGap);
  // Smooth morph of "i | n | g" -> "in | g" -> "ing"
  if (m2 < 0.99) {
    const fadeOutIng = 1 - m2;
    if (m1 < 0.99) {
      const fadeOutIn = (1 - m1) * fadeOutIng;
      tokenTile(g, ingStartX, corpY1, baseTileW, tileH, 'i', P.gold, P.orange, env * fadeOutIn, {
        fontSize: 28,
        glow: 10 * onAt(b, 1400, 40),
      });
      tokenTile(g, ingStartX + baseTileW + tGap, corpY1, baseTileW, tileH, 'n', P.gold, P.orange, env * fadeOutIn, {
        fontSize: 28,
        glow: 10 * onAt(b, 1400, 40),
      });
    }
    if (m1 > 0.01) {
      tokenTile(g, ingStartX, corpY1, baseTileW * 2 + tGap, tileH, 'in', P.gold, P.orange, env * m1 * fadeOutIng, {
        fontSize: 30,
        glow: 12,
      });
    }
    tokenTile(g, ingStartX + 2 * (baseTileW + tGap), corpY1, baseTileW, tileH, 'g', P.cyan, P.blue, env * fadeOutIng, {
      fontSize: 28,
    });
  }
  if (m2 > 0.01) {
    tokenTile(g, ingStartX, corpY1, baseTileW * 3 + tGap * 2, tileH, 'ing', P.green, P.blue, env * m2, {
      fontSize: 32,
      glow: 14,
    });
  }

  // Word 2 on Row 1 right: "action" -> a | c | [t i o n -> tion]
  const actX = 765;
  tokenTile(g, actX, corpY1, baseTileW, tileH, 'a', P.cyan, P.blue, env, {fontSize: 28});
  tokenTile(g, actX + baseTileW + tGap, corpY1, baseTileW, tileH, 'c', P.cyan, P.blue, env, {fontSize: 28});
  const tionX = actX + 2 * (baseTileW + tGap);
  if (m3 < 0.99) {
    const fTion = 1 - m3;
    const tChars = ['t', 'i', 'o', 'n'];
    for (let i = 0; i < tChars.length; i++) {
      tokenTile(g, tionX + i * (baseTileW + tGap), corpY1, baseTileW, tileH, tChars[i], P.purple, P.magenta, env * fTion, {
        fontSize: 28,
        glow: 6 * onAt(b, 1980, 36),
      });
    }
  }
  if (m3 > 0.01) {
    tokenTile(g, tionX, corpY1, baseTileW * 4 + tGap * 3, tileH, 'tion', P.purple, P.magenta, env * m3, {
      fontSize: 32,
      glow: 14,
    });
  }

  // Row 2: "training" -> t | r | a | [i n -> in] | [i n g -> ing]
  const r2Prefix = ['t', 'r', 'a'];
  for (let i = 0; i < r2Prefix.length; i++) {
    tokenTile(g, corpX + i * (baseTileW + tGap), corpY2, baseTileW, tileH, r2Prefix[i], P.cyan, P.blue, env, {
      fontSize: 28,
    });
  }
  const r2InX = corpX + 3 * (baseTileW + tGap);
  if (m1 < 0.99) {
    const fIn = 1 - m1;
    tokenTile(g, r2InX, corpY2, baseTileW, tileH, 'i', P.gold, P.orange, env * fIn, {fontSize: 28, glow: 8 * onAt(b, 1400, 40)});
    tokenTile(g, r2InX + baseTileW + tGap, corpY2, baseTileW, tileH, 'n', P.gold, P.orange, env * fIn, {fontSize: 28, glow: 8 * onAt(b, 1400, 40)});
  }
  if (m1 > 0.01) {
    tokenTile(g, r2InX, corpY2, baseTileW * 2 + tGap, tileH, 'in', P.gold, P.orange, env * m1, {fontSize: 30, glow: 10});
  }
  const r2IngX = r2InX + 2 * (baseTileW + tGap);
  if (m2 < 0.99) {
    const fIng2 = 1 - m2;
    if (m1 < 0.99) {
      tokenTile(g, r2IngX, corpY2, baseTileW, tileH, 'i', P.gold, P.orange, env * (1 - m1) * fIng2, {fontSize: 28});
      tokenTile(g, r2IngX + baseTileW + tGap, corpY2, baseTileW, tileH, 'n', P.gold, P.orange, env * (1 - m1) * fIng2, {fontSize: 28});
    }
    if (m1 > 0.01) {
      tokenTile(g, r2IngX, corpY2, baseTileW * 2 + tGap, tileH, 'in', P.gold, P.orange, env * m1 * fIng2, {fontSize: 30});
    }
    tokenTile(g, r2IngX + 2 * (baseTileW + tGap), corpY2, baseTileW, tileH, 'g', P.cyan, P.blue, env * fIng2, {fontSize: 28});
  }
  if (m2 > 0.01) {
    tokenTile(g, r2IngX, corpY2, baseTileW * 3 + tGap * 2, tileH, 'ing', P.green, P.blue, env * m2, {fontSize: 32, glow: 14});
  }

  // --- LOWER-LEFT: Adjacent Pair Frequency Histogram (shows greedy argmax selection!) ---
  const histY = 435;
  const histA = env * onAt(b, 840, 46);
  if (histA > 0.01) {
    safeText(g, 'Greedy Pair Merge', 700, histY - 12, 26, 'anchor', {
      color: P.gold,
      a: histA,
      weight: 700,
    });

    const pairBars = [
      {pair: '("i", "n")', count: 3, w: 620, col: P.gold, active: onAt(b, 1340, 40) * offAt(b, 1810, 40)},
      {pair: '("in", "g")', count: 2, w: 430, col: P.green, active: onAt(b, 1790, 40) * offAt(b, 2020, 36)},
      {pair: '("ti", "on")', count: 1, w: 260, col: P.purple, active: onAt(b, 1995, 36)},
    ] as const;

    const barStartX = 335;
    for (let i = 0; i < pairBars.length; i++) {
      const pb = pairBars[i];
      const py = histY + 34 + i * 68;
      const bw = pb.w * onAt(b, 900 + i * 48, 44);
      g.text(pb.pair, barStartX - 24, py + 23, 24, 'sample', {
        color: pb.active > 0.3 ? pb.col : P.gloss,
        a: histA,
        align: 'right',
        font: 'mono',
        weight: 700,
      });
      g.gradRect([barStartX, py, bw, 46], pb.col, P.blue, {
        dir: 'x',
        line: pb.col,
        st: 2.0,
        a: histA * mix(0.42, 0.96, pb.active),
        glow: 12 * pb.active,
        main: true,
      });
      g.text(`freq = ${pb.count}`, barStartX + bw + 20, py + 23, 22, 'number', {
        color: pb.active > 0.3 ? P.white : P.gloss,
        a: histA,
        align: 'left',
        font: 'mono',
      });
    }

    // Sweeping launch bezier arc from corpus merge into Vocabulary Stack
    const arcM = Math.max(m1 * (1 - m2), m2 * (1 - m3), m3 * (1 - m4));
    if (arcM > 0.04) {
      g.bezier(
        [1185, corpY1 + tileH * 0.5],
        [1285, corpY1 + 10],
        [1325, corpY1 + 140],
        [stackX - 10, stackY + 290],
        P.gold,
        {st: 3.0, a: env * arcM * 0.85, t: arcM, arrow: true, glow: 12},
      );
    }
  }

  // --- BOTTOM FALLBACK SHOWCASE (f >= 2240): Rare string falls back to smaller subwords ---
  const fbA = env * onAt(b, 2240, 44);
  if (fbA > 0.01) {
    const fbY = 716;
    safeText(g, 'Rare Fallback:', 265, fbY + 28, 23, 'anchor', {
      color: P.lightCyan,
      a: fbA,
      align: 'right',
      weight: 700,
    });
    const fbPieces = ['qu', 'ix', 'ot', 'ic'];
    for (let i = 0; i < fbPieces.length; i++) {
      tokenTile(g, 295 + i * 116, fbY, 102, 56, fbPieces[i], P.lightCyan, P.blue, fbA, {
        fontSize: 25,
        glow: 6,
      });
    }
  }
}

// ===========================================================================
// s09 · Tokenization Formal Plate — COTTON-PAPER PLATE #1 (ZERO CJK!)
// frames=2820, stableFrames=[1324, 2397]
// ===========================================================================
function s09TokenizationFormalPlate(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const exit = b.exit(0.4);
  const env = intro * exit;

  // --- 300gsm Archival Warm Cotton Paper Sheet ---
  // Width = 1660 (86.5%), Height = 790 (88.8%? Wait: check-act-frames requires h <= 0.86 of ART_BOTTOM=890 => h <= 765!)
  // Let's keep paper height = 740 (740 / 890 = 83.1% <= 86%!), y = 78..818!
  const px = 136;
  const py = 74;
  const pw = 1648;
  const ph = 744; // 744 / 890 = 83.6% (strictly inside [38%, 86%]!), 1648 / 1920 = 85.8% (strictly inside [48%, 92%]!)
  g.paper([px, py, pw, ph], env, 1509);

  const inkL = px + 68;
  const inkR = px + pw - 68;

  // --- Archival Header & Booktabs Double Rule ---
  const headA = env * onAt(b, 40, 42);
  g.text('Tokenization Contract', inkL, py + 54, 34, 'anchor', {
    color: PAPER_INK.carbon,
    a: headA,
    align: 'left',
    weight: 700,
  });
  g.text('CS229 · §17.1', inkR, py + 54, 23, 'gloss', {
    color: PAPER_INK.sepia,
    a: headA,
    align: 'right',
    weight: 700,
  });
  g.watercolor([inkL, py + 74, 345, 10], PAPER_INK.prussianWash, {
    a: headA * 0.55,
    t: onAt(b, 80, 44),
    style: 'underline',
    seed: 151,
  });
  g.booktabsRule(inkL, inkR, py + 94, PAPER_INK.carbon, {
    a: headA,
    t: onAt(b, 60, 44),
    double: true,
    seed: 152,
  });

  // --- Top Formal Theorem Equation (writes 830..888, cleanly finished long before stableFrame 1324) ---
  const eqBoxA = env * onAt(b, 620, 44);
  if (eqBoxA > 0.01) {
    g.watercolor([px + 135, py + 122, pw - 270, 96], PAPER_INK.goldWash, {
      a: eqBoxA * 0.34,
      t: onAt(b, 630, 48),
      style: 'wash',
      seed: 153,
      pooling: 0.9,
    });
    const eqWrite = onAt(b, 830, 56);
    if (eqWrite > 0.01) {
      g.tex(`x = (\\textcolor{${PAPER_INK.prussian}}{x_1}, \\dots, \\textcolor{${PAPER_INK.prussian}}{x_T}), \\quad \\textcolor{${PAPER_INK.prussian}}{x_t} \\in \\textcolor{${PAPER_INK.ochre}}{\\mathcal{V}} \\cong \\{1, \\dots, \\textcolor{${PAPER_INK.ochre}}{|\\mathcal{V}|}\\}`, 960, py + 170, 42, 'formula', {
        color: PAPER_INK.carbon,
        a: env,
        write: eqWrite,
        ink: 'fountain',
      });
    }
  }

  // --- Middle 3-Row Booktabs Comparison Table ---
  const tblA = env * onAt(b, 1050, 48);
  const tTop = py + 246;
  const col1 = inkL + 16;
  const col2 = px + 560;
  const col3 = px + 885;
  const col4 = px + 1315;

  if (tblA > 0.01) {
    g.booktabsRule(inkL, inkR, tTop, PAPER_INK.carbon, {
      a: tblA,
      t: onAt(b, 1060, 42),
      double: false,
      seed: 154,
    });

    // Table headers
    const hdrY = tTop + 34;
    g.text('Scheme', col1, hdrY, 24, 'anchor', {color: PAPER_INK.sepia, a: tblA, align: 'left', weight: 700});
    g.tex(`|\\mathcal{V}|`, col2, hdrY, 28, 'formula', {color: PAPER_INK.sepia, a: tblA, ink: 'fountain'});
    g.text('Seq. Length', col3 - 18, hdrY, 24, 'anchor', {color: PAPER_INK.sepia, a: tblA, align: 'center', weight: 700});
    g.tex(`T`, col3 + 68, hdrY, 26, 'formula', {color: PAPER_INK.prussian, a: tblA, ink: 'fountain'});
    g.text('Rare / Coined Words', col4, hdrY, 24, 'anchor', {color: PAPER_INK.sepia, a: tblA, align: 'center', weight: 700});

    g.booktabsRule(inkL, inkR, tTop + 62, PAPER_INK.faintRule, {
      a: tblA,
      t: onAt(b, 1080, 42),
      double: false,
      seed: 155,
    });

    // Row 1: Character
    const r1Y = tTop + 106;
    const r1A = env * onAt(b, 1140, 40);
    if (r1A > 0.01) {
      g.text('Character', col1, r1Y, 26, 'anchor', {color: PAPER_INK.carbon, a: r1A, align: 'left', weight: 700});
      g.tex(`\\sim 10^2`, col2, r1Y, 28, 'formula', {color: PAPER_INK.prussian, a: r1A, ink: 'fountain'});
      g.text('Very Long', col3, r1Y, 25, 'anchor', {color: PAPER_INK.vermilion, a: r1A, weight: 700});
      g.text('No OOV · slow steps', col4, r1Y, 23, 'gloss', {color: PAPER_INK.sepia, a: r1A});
    }

    // Row 2: Subword BPE (highlighted with botanical emerald watercolor wash!)
    const r2Y = tTop + 178;
    const r2A = env * onAt(b, 1460, 44);
    if (r2A > 0.01) {
      g.watercolor([inkL, r2Y - 34, inkR - inkL, 66], PAPER_INK.emeraldWash, {
        a: r2A * 0.34,
        t: onAt(b, 1470, 46),
        style: 'wash',
        seed: 156,
        pooling: 0.85,
      });
      g.text('Subword BPE', col1, r2Y, 27, 'anchor', {color: PAPER_INK.emerald, a: r2A, align: 'left', weight: 700});
      g.tex(`\\sim 10^5`, col2, r2Y, 29, 'formula', {color: PAPER_INK.emerald, a: r2A, ink: 'fountain'});
      g.text('Balanced', col3, r2Y, 26, 'anchor', {color: PAPER_INK.emerald, a: r2A, weight: 700});
      g.text('glio+blast+oma · LLM+ification', col4, r2Y, 22, 'sample', {
        color: PAPER_INK.carbon,
        a: r2A,
        font: 'mono',
        weight: 700,
      });
    }

    // Row 3: Word
    const r3Y = tTop + 250;
    const r3A = env * onAt(b, 2140, 44);
    if (r3A > 0.01) {
      g.text('Word', col1, r3Y, 26, 'anchor', {color: PAPER_INK.carbon, a: r3A, align: 'left', weight: 700});
      g.tex(`\\ge 10^6`, col2, r3Y, 28, 'formula', {color: PAPER_INK.vermilion, a: r3A, ink: 'fountain'});
      g.text('Compact', col3, r3Y, 25, 'anchor', {color: PAPER_INK.prussian, a: r3A, weight: 700});
      g.text('<UNK> breakdown', col4, r3Y, 24, 'sample', {
        color: PAPER_INK.vermilion,
        a: r3A,
        font: 'mono',
        weight: 700,
      });
    }

    g.booktabsRule(inkL, inkR, tTop + 292, PAPER_INK.carbon, {
      a: tblA,
      t: onAt(b, 1110, 44),
      double: true,
      seed: 157,
    });
  }

  // --- Bottom Production Scale & Coupled Contract Callout ---
  const botY = py + 600;
  const scaleA = env * onAt(b, 1650, 44);
  if (scaleA > 0.01) {
    g.watercolor([inkL, botY - 26, 590, 54], PAPER_INK.ochreWash, {
      a: scaleA * 0.28,
      t: onAt(b, 1660, 44),
      style: 'wash',
      seed: 158,
    });
    const scaleTexWrite = onAt(b, 1670, 48); // finishes 1718 << stableFrame 2397
    if (scaleTexWrite > 0.01) {
      g.tex(`|\\mathcal{V}| \\sim 10^5`, inkL + 22, botY, 30, 'formula', {
        color: PAPER_INK.ochre,
        a: scaleA,
        align: 'left',
        write: scaleTexWrite,
        ink: 'fountain',
      });
    }
    g.text('Qwen 3.5: 248,320 tokens', inkL + 190, botY, 25, 'anchor', {
      color: PAPER_INK.carbon,
      a: scaleA * onAt(b, 1770, 40),
      align: 'left',
      weight: 700,
    });
  }

  // Right-side coupling note (Tokenizer simultaneously fixes (|V|, T))
  const coupleA = env * onAt(b, 2415, 46);
  if (coupleA > 0.01) {
    g.text('Tokenizer', px + 1095, botY, 25, 'anchor', {
      color: PAPER_INK.prussian,
      a: coupleA,
      align: 'right',
      weight: 700,
    });
    g.inkLine([px + 1115, botY, px + 1235, botY], PAPER_INK.prussian, {
      st: 2.6,
      a: coupleA,
      t: coupleA,
      arrow: true,
      seed: 159,
    });
    const pairWrite = onAt(b, 2450, 48); // starts after stableFrame 2397, finishes 2498 << 2820
    if (pairWrite > 0.01) {
      g.tex(`(|\\mathcal{V}|,\\, T)`, px + 1255, botY, 32, 'formula', {
        color: PAPER_INK.iris,
        a: coupleA,
        align: 'left',
        write: pairWrite,
        ink: 'fountain',
      });
    }
  }

  // --- Bottom-Right Archival Source Citation (18px, y <= 818) ---
  g.text('Ma & Ng, CS229 Notes (Spring 2026), §17.1, pp. 202–203', inkR, py + ph - 32, 18, 'source', {
    color: PAPER_INK.sepia,
    a: env * onAt(b, 350, 44),
    align: 'right',
  });
}

// ===========================================================================
// s10 · From Tokens to Probability (frames=2313, stableFrames=[1066, 1966])
// ===========================================================================
function s10FromTokensToProbability(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const exit = b.exit(0.4);
  const env = intro * exit;

  // --- UPPER STAGE: 3D Luminous Probability Density Canopy (cinema3d.ts) ---
  const canopyBaseA = env * onAt(b, 180, 56);
  const canopyFull = onAt(b, 1440, 64);

  const cam = makeCam3D({
    yaw: -0.50,
    pitch: 0.45,
    dist: 6.4,
    cx: 960,
    cy: 308,
    scale: 790,
    target: [0, 0, 0.35],
  });

  // Base 3D coordinate grid (floats cleanly above the discrete sequence rail)
  drawGrid3D(g, cam, {
    xRange: [-2.35, 2.35],
    yRange: [-1.4, 1.4],
    z: 0,
    stepX: 0.5875,
    stepY: 0.4667,
    color: P.blue,
    borderColor: P.cyan,
    a: canopyBaseA * mix(0.24, 0.42, canopyFull),
    borderAlpha: canopyBaseA * mix(0.55, 0.85, canopyFull),
    st: 1.2,
    main: true,
  });

  // Smooth multi-peak probability density surface over plausible token sequences
  const surfRise = mix(0.22, 1.0, canopyFull);
  const densityFn = (u: number, v: number): number => {
    const p1 = 1.15 * Math.exp(-((u + 0.95) ** 2 / 0.55 + (v - 0.35) ** 2 / 0.45));
    const p2 = 0.92 * Math.exp(-((u - 0.85) ** 2 / 0.6 + (v + 0.2) ** 2 / 0.5));
    const p3 = 0.55 * Math.exp(-((u - 0.05) ** 2 / 0.7 + (v - 0.55) ** 2 / 0.4));
    return surfRise * (p1 + p2 + p3);
  };

  if (canopyBaseA > 0.01) {
    drawSurface3D(g, cam, densityFn, [-2.2, 2.2], [-1.3, 1.3], {
      nu: 22,
      nv: 14,
      color: P.cyan,
      color2: P.blue,
      wireColor: P.lightCyan,
      wireSt: 0.7,
      a: canopyBaseA * mix(0.32, 0.78, canopyFull),
      yMaxScreen: 590,
      main: true,
    });

    // Plausible peak glow beacons & implausible valley marker (clear front-right valley on pure black!)
    const peakA = env * onAt(b, 1680, 48);
    if (peakA > 0.01) {
      const pk1 = cam.project([-0.95, 0.35, densityFn(-0.95, 0.35)]);
      const pk2 = cam.project([0.85, -0.2, densityFn(0.85, -0.2)]);
      const valLow = cam.project([2.05, -1.05, densityFn(2.05, -1.05)]);
      if (pk1.visible) {
        drawGlowDot(g, pk1.x, pk1.y, 10, P.gold, {a: peakA, glow: 16, main: true});
        safeText(g, 'Plausible', pk1.x - 20, pk1.y - 34, 24, 'anchor', {
          color: P.gold,
          a: peakA,
          align: 'right',
          weight: 700,
        });
      }
      if (pk2.visible) {
        drawGlowDot(g, pk2.x, pk2.y, 9, P.green, {a: peakA, glow: 14, main: true});
      }
      if (valLow.visible) {
        drawGlowDot(g, valLow.x, valLow.y, 8, P.coral, {a: peakA, glow: 12, main: true});
        g.line([valLow.x + 12, valLow.y, valLow.x + 58, valLow.y], P.coral, 2.0, peakA * 0.85);
        safeText(g, 'Implausible', valLow.x + 68, valLow.y, 23, 'anchor', {
          color: P.coral,
          a: peakA,
          align: 'left',
          weight: 700,
        });
      }

      // Highlighted ridge curve over plausible manifold
      const ridgePts: Vec3[] = [];
      for (let i = 0; i <= 28; i++) {
        const u = mix(-2.0, 2.0, i / 28);
        const v = mix(0.35, -0.2, (u + 0.95) / 1.8);
        const vc = Math.max(-1.2, Math.min(1.2, v));
        ridgePts.push([u, vc, densityFn(u, vc) + 0.03]);
      }
      drawCurve3D(g, cam, ridgePts, P.gold, {st: 2.6, a: peakA * 0.85, glow: 10});
    }
  }

  // --- HERO PROBABILITY EQUATION (writes 1845..1905, cleanly done before stableFrame 1966!) ---
  const pEqWrite = onAt(b, 1845, 60);
  if (pEqWrite > 0.01) {
    g.tex(`p(\\textcolor{${P.cyan}}{x_1}, \\textcolor{${P.cyan}}{x_2}, \\dots, \\textcolor{${P.cyan}}{x_T})`, 960, 116, 50, 'formula', {
      a: env,
      write: pEqWrite,
      glow: 10,
    });
  }
  safeText(g, 'Sequence Distribution', 270, 116, 25, 'anchor', {
    color: P.lightCyan,
    a: env * onAt(b, 1640, 44),
    weight: 700,
  });
  safeText(g, 'Next-Token Bridge', 1650, 116, 25, 'anchor', {
    color: P.gold,
    a: env * onAt(b, 1980, 44),
    weight: 700,
  });

  // --- LOWER CENTER STAGE: Frozen Discrete Integer Sequence (x_1, x_2, ..., x_T) ---
  const seqY = 636;
  const tileW = 196;
  const tileH = 104;
  const seqTiles = [
    {latex: 'x_1', id: '5', x: 250, col: P.cyan, f2: P.blue, idAt: 1180},
    {latex: 'x_2', id: '105', x: 520, col: P.green, f2: P.blue, idAt: 1280},
    {latex: 'x_3', id: '842', x: 790, col: P.lightCyan, f2: P.blue, idAt: 1350},
    {latex: '\\cdots', id: '…', x: 1060, col: P.axis, f2: P.axis, idAt: 1360},
    {latex: 'x_T', id: '13', x: 1330, col: P.gold, f2: P.orange, idAt: 1380},
  ] as const;

  // Fading ghost of Raw Strings retreating leftward during opening (f = 0..420)
  const ghostA = env * offAt(b, 320, 90);
  if (ghostA > 0.01) {
    safeText(g, '"Raw text..."', 148, seqY + 52, 22, 'gloss', {
      color: P.axis,
      a: ghostA * 0.75,
      font: 'mono',
    });
  }

  // Frozen tokenizer lock rail framing the discrete tuple
  const lockA = env * onAt(b, 85, 44);
  g.rect([218, seqY - 20, 1340, tileH + 40], P.cyan, 1.8, lockA * 0.55, true, true);
  safeText(g, 'Frozen Tokenizer · Discrete Tuple', 888, seqY + tileH + 54, 22, 'gloss', {
    color: P.gloss,
    a: lockA * 0.9,
  });

  for (let i = 0; i < seqTiles.length; i++) {
    const st = seqTiles[i];
    const ta = env * onAt(b, 320 + i * 42, 40);
    if (ta <= 0.01) continue;
    const isDots = i === 3;
    if (!isDots) {
      g.gradRect([st.x, seqY, tileW, tileH], st.col, st.f2, {
        dir: 'y',
        line: st.col,
        st: 2.2,
        a: ta * 0.24,
        glow: 8,
        main: true,
      });
      g.rect([st.x, seqY, tileW, tileH], st.col, 2.2, ta, true, false, 6);
      g.tex(st.latex, st.x + tileW * 0.5, seqY + 34, 34, 'formula', {
        color: P.white,
        a: ta,
      });
      const idA = ta * onAt(b, st.idAt, 36);
      if (idA > 0.01) {
        g.text(`id ${st.id}`, st.x + tileW * 0.5, seqY + 78, 22, 'number', {
          color: P.gold,
          a: idA,
          font: 'mono',
          weight: 700,
        });
      }
      // Rising luminous trajectory from sequence tiles into 3D probability canopy
      const bridgeT = onAt(b, 1520 + i * 32, 50);
      if (bridgeT > 0.01) {
        const sx = st.x + tileW * 0.5;
        const targetPts: readonly Point[] = [
          [710, 415],
          [860, 395],
          [1040, 400],
          [1140, 420],
          [1215, 420],
        ];
        const [tx, ty] = targetPts[i];
        g.bezier([sx, seqY - 6], [sx, seqY - 95], [tx, ty + 90], [tx, ty], st.col, {
          st: 2.2,
          a: env * bridgeT * 0.65,
          t: bridgeT,
          arrow: true,
          glow: 6,
        });
      }
    } else {
      g.tex(st.latex, st.x + tileW * 0.5, seqY + tileH * 0.5, 40, 'formula', {
        color: P.gloss,
        a: ta,
      });
    }
  }
}

export const part2Scenes: Record<string, SceneDraw> = {
  s06_vocabulary_and_token_ids: s06VocabularyAndTokenIds,
  s07_vocabulary_scale_and_pricing: s07VocabularyScaleAndPricing,
  s08_bpe_greedy_merges: s08BpeGreedyMerges,
  s09_tokenization_formal_plate: s09TokenizationFormalPlate,
  s10_from_tokens_to_probability: s10FromTokensToProbability,
};
