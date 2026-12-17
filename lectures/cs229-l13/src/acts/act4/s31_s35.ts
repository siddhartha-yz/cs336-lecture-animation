// Act 4 · Scenes s31..s35 — Foundation Model Origins, Paradigm Shift, Two-Phase Pretraining, 100+ Tasks & Adaptation Axes.
// True 3B1B v4 Gold: 100% pure English canvas, zero CJK, zero camera jitter, zero g.glass(), zero clutter.
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawGlowDot,
  drawRing,
  offAt,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {PALETTE as P} from '../../theme/palette';
import {
  drawCornerBrackets,
  drawNeuralNet,
  drawRadiantHub,
  drawSpanBracket,
  hash01,
  ramp,
  typedSlice,
} from './helpers';

type Draw = (g: Stage, b: Clock) => void;

// ===========================================================================
// s31 · Summer 2020 · Original GPT-3 Playground (Single Continuous Text Box)
// frames = 2560, stableFrames = [1198, 2176]
// ===========================================================================
const s31_summer_2020_playground_origin: Draw = (g, b) => {
  const f = b.frame;
  const intro = b.intro(0.55);

  // Main minimalist geometric playground wireframe (140..1780 x 138..792 => w=85.4%, h=73.5%)
  const frameX = 140;
  const frameY = 138;
  const frameW = 1640;
  const frameH = 654;

  // Outer frame & subtle top rule
  g.rect([frameX, frameY, frameW, frameH], P.axis, 2.0, intro * 0.9, true);
  drawCornerBrackets(g, [frameX, frameY, frameW, frameH], P.cyan, {
    len: 26,
    st: 2.6,
    a: intro * 0.9,
    glow: 8,
  });
  g.line([frameX, frameY + 56, frameX + frameW, frameY + 56], P.axis, 1.4, intro * 0.75);

  // Subtle vintage header inside the apparatus (NOT a slide header)
  const metaA = intro * onAt(b, 180, 36);
  g.dot(frameX + 28, frameY + 28, 5.5, P.gold, metaA, false, 8);
  g.text('Summer 2020 · GPT-3 Playground', frameX + 48, frameY + 28, 22, 'anchor', {
    color: P.gloss,
    a: metaA,
    align: 'left',
  });
  const roomTagA = onAt(b, 640, 36) * offAt(b, 1080, 36);
  g.text('Stanford AI Lab', frameX + frameW - 28, frameY + 28, 21, 'gloss', {
    color: P.lightCyan,
    a: roomTagA * 0.85,
    align: 'right',
  });

  // Left main text stream pane & right control strip
  const panelT = onAt(b, 1690, 50); // right-hand@1722 panel@1740
  const paneX = frameX + 34;
  const paneY = frameY + 86;
  const paneH = frameH - 122;
  const paneW = mix(frameW - 68, 1216, panelT);

  // Ghostly chat bubbles before "no chat interface at all" (520..1210), crossed out at no@1128
  const chatIn = onAt(b, 510, 42);
  const chatOut = offAt(b, 1185, 42);
  const chatA = chatIn * chatOut;
  const crossT = onAt(b, 1122, 34);
  if (chatA > 0.01) {
    // Two symbolic chat bubble wireframes
    const bx1 = paneX + 540;
    const bx2 = paneX + 180;
    g.rect([bx1, paneY + 85, 420, 74], P.axis, 1.8, chatA * 0.7, false, true);
    g.text('User bubble', bx1 + 210, paneY + 122, 22, 'gloss', {color: P.axis, a: chatA * 0.75});
    g.rect([bx2, paneY + 205, 460, 74], P.axis, 1.8, chatA * 0.7, false, true);
    g.text('Assistant bubble', bx2 + 230, paneY + 242, 22, 'gloss', {color: P.axis, a: chatA * 0.75});
    // Diagonal coral strike-through at "no chat interface"
    if (crossT > 0.01) {
      g.line(
        [paneX + 140, paneY + 60, mix(paneX + 140, paneX + 1010, crossT), mix(paneY + 60, paneY + 310, crossT)],
        P.coral,
        3.6,
        chatA * crossT,
        false,
        false,
        false,
        10,
      );
      g.line(
        [paneX + 1010, paneY + 60, mix(paneX + 1010, paneX + 140, crossT), mix(paneY + 60, paneY + 310, crossT)],
        P.coral,
        3.6,
        chatA * crossT,
        false,
        false,
        false,
        10,
      );
      g.text('No Chat Interface', paneX + 575, paneY + 360, 26, 'anchor', {
        color: P.coral,
        a: chatA * crossT,
      });
    }
  }

  // Single unified plain text box border (activates cleanly around single@1254)
  const boxFocus = onAt(b, 1210, 48);
  g.rect([paneX, paneY, paneW, paneH], P.axis, 1.8, intro * (1 - boxFocus * 0.6), true);
  g.rect([paneX, paneY, paneW, paneH], P.cyan, 2.4, intro * boxFocus * 0.85, false, false, 8 * boxFocus);

  // Continuous single-stream prompt (cyan) + completion (gold) flowing inline
  const tx = paneX + 42;
  const lineH = 54;
  const streamBaseY = paneY + 74;

  // Task 1: Translation prompt (typed@1386) + inline gold completion (generated@1464..stream@1632)
  const p1A = onAt(b, 1260, 36);
  const p1Type = ramp(f, 1270, 95);
  const p2Type = ramp(f, 1345, 70);
  const p3Type = ramp(f, 1400, 45);
  const g1Type = ramp(f, 1464, 95);
  const g1Hl = onAt(b, 1464, 48);

  if (p1A > 0.01) {
    const s1 = typedSlice('Translate English to French:', p1Type);
    if (s1) {
      g.text(s1, tx, streamBaseY, 26, 'sample', {color: P.cyan, a: p1A, align: 'left', font: 'mono'});
    }
    const s2 = typedSlice('sea otter  ->  loutre de mer', p2Type);
    if (s2) {
      g.text(s2, tx, streamBaseY + lineH, 26, 'sample', {color: P.cyan, a: p1A, align: 'left', font: 'mono'});
    }
    const s3Prompt = typedSlice('cheese     ->  ', p3Type);
    if (s3Prompt) {
      g.text(s3Prompt, tx, streamBaseY + lineH * 2, 26, 'sample', {
        color: P.cyan,
        a: p1A,
        align: 'left',
        font: 'mono',
      });
    }
    const s3Gen = typedSlice('fromage', g1Type);
    if (s3Gen) {
      const genX = tx + 240;
      g.gradRect([genX - 8, streamBaseY + lineH * 2 - 22, 134 * g1Type, 42], P.gold, P.orange, {
        dir: 'x',
        line: P.gold,
        st: 1.2,
        a: p1A * g1Hl * 0.24,
        glow: 10,
        main: false,
      });
      g.text(s3Gen, genX, streamBaseY + lineH * 2, 26, 'sample', {
        color: P.gold,
        a: p1A,
        align: 'left',
        font: 'mono',
        weight: 700,
      });
    }
  }

  // Subtle legend pills inside bottom of text box distinguishing Prompt vs Completion (stream@1578)
  const legA = onAt(b, 1550, 36);
  if (legA > 0.01) {
    g.dot(tx + 8, paneY + paneH - 36, 6, P.cyan, legA, false, 6);
    g.text('Typed Prompt', tx + 26, paneY + paneH - 36, 21, 'gloss', {
      color: P.lightCyan,
      a: legA,
      align: 'left',
    });
    g.dot(tx + 235, paneY + paneH - 36, 6, P.gold, legA, false, 8);
    g.text('Generated Continuation', tx + 253, paneY + paneH - 36, 21, 'gloss', {
      color: P.gold,
      a: legA,
      align: 'left',
    });
  }

  // Additional wildly different tasks appearing smoothly in the same single box (solve@2088..tasks@2160)
  const task2A = onAt(b, 2060, 42);
  const task2Gen = ramp(f, 2110, 55);
  const task3A = onAt(b, 2180, 42);
  const task3Gen = ramp(f, 2235, 65);
  if (task2A > 0.01) {
    const y2 = streamBaseY + lineH * 3.6;
    g.line([tx, y2 - 34, paneX + paneW - 42, y2 - 34], P.axis, 1.2, task2A * 0.5, false, false, true);
    g.text('Arithmetic:  14 + 29 = ', tx, y2, 25, 'sample', {
      color: P.cyan,
      a: task2A,
      align: 'left',
      font: 'mono',
    });
    const g2 = typedSlice('43', task2Gen);
    if (g2) {
      const gx2 = tx + 358;
      g.gradRect([gx2 - 6, y2 - 20, 48 * task2Gen, 38], P.gold, P.orange, {
        dir: 'x',
        line: P.gold,
        st: 1,
        a: task2A * 0.24,
        main: false,
      });
      g.text(g2, gx2, y2, 25, 'sample', {color: P.gold, a: task2A, align: 'left', font: 'mono', weight: 700});
    }
  }
  if (task3A > 0.01) {
    const y3 = streamBaseY + lineH * 5.0;
    g.line([tx, y3 - 34, paneX + paneW - 42, y3 - 34], P.axis, 1.2, task3A * 0.5, false, false, true);
    g.text('Summary:     TL;DR -> ', tx, y3, 25, 'sample', {
      color: P.cyan,
      a: task3A,
      align: 'left',
      font: 'mono',
    });
    const g3 = typedSlice('One interface, many tasks.', task3Gen);
    if (g3) {
      const gx3 = tx + 358;
      g.gradRect([gx3 - 6, y3 - 20, 412 * task3Gen, 38], P.gold, P.orange, {
        dir: 'x',
        line: P.gold,
        st: 1,
        a: task3A * 0.24,
        main: false,
      });
      g.text(g3, gx3, y3, 25, 'sample', {color: P.gold, a: task3A, align: 'left', font: 'mono', weight: 700});
    }
  }

  // Right-hand control strip: Temperature slider & Model dropdown (right-hand@1722..dropdown@1920)
  if (panelT > 0.02) {
    const rx = paneX + paneW + 30;
    const rw = frameX + frameW - 34 - rx;
    g.rect([rx, paneY, rw, paneH], P.axis, 1.8, panelT * 0.9, true);

    // Model dropdown (smooth dual-layer crossfade, zero 1-frame color flip)
    const ddFocus = onAt(b, 1842, 36);
    const [ddIdleA, ddActA] = crossfade(ddFocus);
    g.text('Model', rx + 24, paneY + 42, 22, 'anchor', {color: P.gloss, a: panelT, align: 'left'});
    const ddBox: [number, number, number, number] = [rx + 24, paneY + 66, rw - 48, 52];
    if (ddIdleA > 0.01) g.rect(ddBox, P.axis, 2, panelT * 0.72 * ddIdleA);
    if (ddActA > 0.01) g.rect(ddBox, P.cyan, 2.2, panelT * ddActA, false, false, 8 * ddActA);
    g.text('davinci', rx + 42, paneY + 92, 23, 'sample', {
      color: P.white,
      a: panelT,
      align: 'left',
      font: 'mono',
    });
    // Tiny dropdown chevron
    const cx = rx + rw - 44;
    const cy = paneY + 90;
    g.path([[cx - 7, cy - 3], [cx, cy + 5], [cx + 7, cy - 3]], P.gloss, 2, panelT);

    // Dropdown open preview briefly at dropdown@1920..2040
    const ddOpen = onAt(b, 1900, 28) * offAt(b, 2030, 28);
    if (ddOpen > 0.01) {
      g.rect([rx + 24, paneY + 122, rw - 48, 108], P.cyan, 1.6, ddOpen * 0.85);
      g.text('curie', rx + 42, paneY + 150, 21, 'sample', {color: P.gloss, a: ddOpen * 0.85, align: 'left', font: 'mono'});
      g.text('babbage', rx + 42, paneY + 188, 21, 'sample', {color: P.gloss, a: ddOpen * 0.85, align: 'left', font: 'mono'});
    }

    // Vertical Temperature slider (tuning@1776 temperature@1794)
    const tempTop = paneY + 258;
    const tempBot = paneY + paneH - 52;
    const tempX = rx + rw * 0.5;
    const slideT = onAt(b, 1776, 75);
    const tempVal = mix(0.7, 0.2, slideT);
    const knobY = mix(tempBot, tempTop, tempVal);

    g.text('Temperature', tempX, tempTop - 28, 22, 'anchor', {color: P.gold, a: panelT});
    g.line([tempX, tempTop, tempX, tempBot], P.axis, 3, panelT * 0.85);
    g.line([tempX, knobY, tempX, tempBot], P.gold, 4.2, panelT, false, false, false, 10);
    drawGlowDot(g, tempX, knobY, 10, P.gold, {a: panelT, glow: 12});
    g.text(tempVal.toFixed(2), tempX + 26, knobY, 22, 'number', {
      color: P.gold,
      a: panelT,
      align: 'left',
      font: 'mono',
    });
    g.text('1.0', tempX - 24, tempTop + 4, 20, 'number', {color: P.axis, a: panelT, align: 'right'});
    g.text('0.0', tempX - 24, tempBot - 4, 20, 'number', {color: P.axis, a: panelT, align: 'right'});
  }

  // Bottom minimalist 3-word caption well above y=890
  const capA = onAt(b, 1550, 42);
  safeText(g, 'Single Text Stream', 960, 838, 25, 'anchor', {color: P.gold, a: capA});
};

// ===========================================================================
// s32 · Coining "Foundation Models" (2018 -> 2019 BERT -> 2020 GPT-3 -> 2021 -> Post-2022)
// frames = 2777, stableFrames = [1294, 2360]
// ===========================================================================
const s32_coining_foundation_models: Draw = (g, b) => {
  const intro = b.intro(0.55);

  const axisY = 472;
  const xStart = 150;
  const xEnd = 1770; // w = 84.4%

  // Converging multidisciplinary arcs above 2021 node (y = 148..472) -> anchors vertical extent from frame 1
  const multT = onAt(b, 260, 72);
  const node2021X = 1170;
  const arcOrigins: Point[] = [
    [760, 152],
    [950, 144],
    [1170, 140],
    [1390, 144],
    [1580, 152],
  ];
  const arcColors = [P.cyan, P.lightCyan, P.gold, P.green, P.purple];
  for (let i = 0; i < arcOrigins.length; i++) {
    const [ox, oy] = arcOrigins[i];
    const arcGrow = clamp(intro * 0.25 + multT * 0.75);
    const arcFade = offAt(b, 1340, 48); // fades subtly to clear center stage for Paradigm morph
    const aCurve = mix(0.22, 0.72, arcFade) * intro;
    g.bezier(
      [ox, oy],
      [ox, mix(oy, axisY, 0.55)],
      [node2021X, mix(oy, axisY, 0.45)],
      [node2021X, axisY - 56],
      arcColors[i],
      {st: 2.2, a: aCurve, t: arcGrow, main: i === 2, glow: 6 * arcFade},
    );
    g.dot(ox, oy, 5, arcColors[i], aCurve, false, 6);
  }

  // Horizontal timeline spine
  g.line([xStart, axisY, xEnd, axisY], P.gloss, 3.0, intro * 0.9, true, true);

  // Five milestones
  const nodes: readonly {
    x: number;
    year: string;
    label: string;
    color: string;
    r: number;
    boostFrame: number;
  }[] = [
    {x: 230, year: '2018', label: '', color: P.axis, r: 9, boostFrame: 120},
    {x: 520, year: '2019', label: 'BERT', color: P.cyan, r: 12, boostFrame: 1960},
    {x: 840, year: '2020', label: 'GPT-3', color: P.lightCyan, r: 13, boostFrame: 2050},
    {x: node2021X, year: '2021', label: 'Foundation Models', color: P.gold, r: 18, boostFrame: 890},
    {x: 1620, year: 'Post-2022', label: 'Autoregressive LLMs', color: P.purple, r: 12, boostFrame: 2560},
  ];

  // Golden radiant halo around 2021 node
  const halo2021 = onAt(b, 870, 54);
  if (halo2021 > 0.01) {
    drawRadiantHub(g, node2021X, axisY, 44, P.gold, {a: halo2021, glow: 16, rings: 2, main: true});
  }

  for (const nd of nodes) {
    const boost = onAt(b, nd.boostFrame, 42);
    const aNode = intro * mix(0.65, 1, boost);
    drawGlowDot(g, nd.x, axisY, nd.r * mix(0.85, 1.15, boost), nd.color, {
      a: aNode,
      glow: mix(4, 14, boost),
      main: false,
    });
    // Year tick & label (2021 drops cleanly below the golden halo rings)
    g.line([nd.x, axisY - 14, nd.x, axisY + 14], nd.color, 2.0, aNode * 0.8);
    const yrY = nd.x === node2021X ? axisY + 74 : axisY + 42;
    g.text(nd.year, nd.x, yrY, 23, 'number', {
      color: nd.x === node2021X ? P.gold : P.gloss,
      a: aNode,
      weight: nd.x === node2021X ? 700 : 400,
    });
    if (nd.label) {
      const lblY = nd.x === node2021X ? axisY - 92 : axisY - 46;
      const lblSize = nd.x === node2021X ? 30 : 24;
      safeText(g, nd.label, nd.x, lblY, lblSize, 'anchor', {
        color: nd.color,
        a: intro * mix(0.45, 1, boost),
        weight: nd.x === node2021X ? 700 : 400,
      });
    }
  }

  // Citation under 2021 node (Bommasani et al. 2021)
  const citeA = onAt(b, 680, 48);
  g.text('Bommasani et al. (2021)', node2021X, axisY + 104, 20, 'source', {
    color: P.gold,
    a: citeA * 0.9,
  });

  // Top-center Paradigm Morph: "Emergent Paradigm" -> "The New Paradigm" (1410..1860)
  const emIn = onAt(b, 1410, 42);
  const morphT = onAt(b, 1690, 66);
  const [emOut, newIn] = phaseSwap(morphT);
  const emA = emIn * emOut;
  const newA = newIn;

  if (emA > 0.01) {
    g.text('Emergent Paradigm', 960, 238, 44, 'anchor', {
      color: P.gloss,
      a: emA * 0.85,
      weight: 400,
    });
    g.line([740, 272, 1180, 272], P.axis, 1.5, emA * 0.6, false, false, true);
  }
  if (newA > 0.01) {
    g.text('The New Paradigm', 960, 238, 52, 'anchor', {
      color: P.white,
      a: newA,
      weight: 700,
    });
    const halfW = 240 * newA;
    g.line([960 - halfW, 278, 960 + halfW, 278], P.gold, 3.2, newA, false, false, false, 12);
  }

  // Bottom 2019–2022 Adaptation Toolkit highlight span (y = 612..750, clean clearance below Bommasani citation)
  const spanFocus = onAt(b, 2280, 54);
  const spanA = intro * mix(0.28, 1, spanFocus);
  const bx0 = 520;
  const bx1 = 1340;
  g.gradRect([bx0, 612, bx1 - bx0, 72], P.cyan, P.gold, {
    dir: 'x',
    line: P.cyan,
    st: 1.6,
    a: spanA * 0.22,
    glow: 10 * spanFocus,
    main: true,
  });
  drawSpanBracket(g, bx0, bx1, 704, 1, P.cyan, {a: spanA, depth: 16, st: 2.6, glow: 8 * spanFocus, main: true});
  g.text('2019–2022 Adaptation Toolkit', (bx0 + bx1) * 0.5, 648, 26, 'anchor', {
    color: P.white,
    a: spanA,
    weight: 700,
  });
  g.text('Today', (bx0 + bx1) * 0.5, 746, 22, 'gloss', {
    color: P.gold,
    a: spanFocus,
  });

  // Forward dashed bridge toward Post-2022 LLMs
  const laterA = onAt(b, 2480, 48);
  if (laterA > 0.01) {
    g.line([1365, 648, 1620, 648], P.purple, 2.4, laterA * 0.9, true, false, true, 6);
    g.text('Later Lectures', 1510, 684, 21, 'gloss', {color: P.purple, a: laterA});
  }
};

// ===========================================================================
// s33 · Two Phases & Massive Unlabeled Pretraining (Eq. 15.1)
// frames = 2734, stableFrames = [1276, 2324]
// ===========================================================================
const s33_two_phases_massive_unlabeled: Draw = (g, b) => {
  const f = b.frame;
  const intro = b.intro(0.55);

  // Brief classical labeled single-task box fading out smoothly at replaces@456
  const oldOut = offAt(b, 430, 54);
  if (oldOut > 0.01) {
    const aOld = intro * oldOut;
    g.rect([760, 350, 400, 220], P.axis, 2, aOld * 0.85, true);
    g.text('Costly Labeled Dataset', 960, 425, 24, 'anchor', {color: P.gloss, a: aOld});
    g.text('One Task at a Time', 960, 485, 22, 'gloss', {color: P.axis, a: aOld});
  }

  // Main Two-Phase Pretraining Pipeline fades in smoothly from 440 onward (fully active well before 1276)
  const pipeA = onAt(b, 440, 60);

  // Top Eq. 15.1 written smoothly at Formally@1944..2160 (write starts 1980, dur 120 -> finishes 2100 < stableFrames[1]=2324!)
  const eqWrite = onAt(b, 1980, 120);
  if (eqWrite > 0.005) {
    g.tex(`L_{\\mathrm{pre}}(\\textcolor{${P.cyan}}{\\theta}) = \\frac{1}{\\textcolor{${P.gold}}{n}}\\sum_{i=1}^{\\textcolor{${P.gold}}{n}} \\ell_{\\mathrm{pre}}\\!\\left(\\textcolor{${P.lightCyan}}{x^{(i)}},\\, \\textcolor{${P.cyan}}{\\theta}\\right)`, 960, 118, 40, 'formula', {
      color: P.white,
      a: clamp(eqWrite * 2.5),
      write: eqWrite,
      glow: 4,
    });
  }

  if (pipeA > 0.01) {
    // Left Zone (100..650 x 235..760): Massive Unlabeled Data Particle Sea
    const seaX = 100;
    const seaY = 235;
    const seaW = 550;
    const seaH = 515;
    g.rect([seaX, seaY, seaW, seaH], P.blue, 1.8, pipeA * 0.45, true, true);
    g.text('Massive Unlabeled Data', seaX + seaW * 0.5, seaY + seaH + 34, 24, 'anchor', {
      color: P.lightCyan,
      a: pipeA,
    });

    // Purification sweep beam moving smoothly across the particle sea at cleaning@1848..1960
    const cleanSweep = onAt(b, 1810, 150);
    const beamX = mix(seaX + 12, seaX + seaW - 12, cleanSweep);
    const messyT = onAt(b, 1410, 50); // HTML@1458..newlines@1782

    // 72 deterministic particles (clean cyan dots + messy coral HTML/newline glyphs purified as beam passes)
    const drift = (f * 0.42) % seaW;
    for (let i = 0; i < 72; i++) {
      const rx = hash01(i * 17 + 3);
      const ry = hash01(i * 31 + 11);
      const isMessy = i % 3 === 0;
      const px = seaX + 24 + ((rx * (seaW - 48) + drift * (0.35 + 0.4 * hash01(i * 7 + 1))) % (seaW - 48));
      const py = seaY + 28 + ry * (seaH - 56);
      const cleanedHere = cleanSweep > 0.01 ? ease((beamX - px) / 52 + 0.5) : 0;
      const noiseFactor = isMessy ? messyT * (1 - cleanedHere) : 0;
      const [cleanA, dirtyA] = crossfade(noiseFactor);
      const rDot = 3.2 + hash01(i * 13 + 5) * 3.4;

      if (cleanA > 0.04) {
        const col = i % 4 === 0 ? P.lightCyan : P.cyan;
        g.dot(px, py, rDot, col, pipeA * cleanA * 0.82, false, 4);
      }
      if (dirtyA > 0.04) {
        // Tiny messy coral HTML / tag / blank-line rectangle markers
        if (i % 6 === 0) {
          g.rect([px - 10, py - 4, 20, 8], P.coral, 1.5, pipeA * dirtyA * 0.9);
        } else {
          g.dot(px, py, rDot * 1.15, P.coral, pipeA * dirtyA * 0.85, false, 4);
        }
      }
    }

    // Subtle floating mono micro-hints during messy crawl beat (1440..1860)
    const htmlHintA = onAt(b, 1440, 36) * offAt(b, 1860, 42);
    if (htmlHintA > 0.01) {
      g.text('<html>', seaX + 115, seaY + 70, 21, 'sample', {color: P.coral, a: htmlHintA * 0.9, font: 'mono'});
      g.text('<div>', seaX + 430, seaY + 185, 21, 'sample', {color: P.coral, a: htmlHintA * 0.9, font: 'mono'});
      g.text('\\n\\n\\n', seaX + 260, seaY + 425, 21, 'sample', {color: P.coral, a: htmlHintA * 0.9, font: 'mono'});
    }

    // Purification beam line
    const beamA = onAt(b, 1810, 24) * offAt(b, 1985, 36);
    if (beamA > 0.01) {
      g.line([beamX, seaY + 8, beamX, seaY + seaH - 8], P.green, 3.6, pipeA * beamA, false, false, false, 14);
      g.text('Data Filtering', clamp((beamX - seaX) / seaW) * (seaW - 180) + seaX + 90, seaY - 20, 21, 'gloss', {
        color: P.green,
        a: pipeA * beamA,
      });
    }

    // Funnel zoomRibbon pouring from sea into neural backbone
    const funnelX0 = seaX + seaW + 8;
    const funnelX1 = 875;
    g.poly(
      [
        [funnelX0, seaY + 60],
        [funnelX1, 355],
        [funnelX1, 635],
        [funnelX0, seaY + seaH - 60],
      ],
      {fill: P.cyan, fill2: P.blue, line: P.lightCyan, st: 1.6, a: pipeA * 0.24, fillAlpha: 1, main: true},
    );
    // Streamlines inside funnel
    for (let k = 0; k < 5; k++) {
      const u = k / 4;
      const yL = mix(seaY + 95, seaY + seaH - 95, u);
      const yR = mix(375, 615, u);
      g.bezier(
        [funnelX0, yL],
        [mix(funnelX0, funnelX1, 0.45), yL],
        [mix(funnelX0, funnelX1, 0.55), yR],
        [funnelX1 - 8, yR],
        P.lightCyan,
        {st: 2.0, a: pipeA * 0.72, arrow: k === 2, glow: 6},
      );
    }

    // Center Zone (885..1375 x 260..730): Massive Pretraining Neural Backbone
    const optT = onAt(b, 2480, 60); // SGD@2508..Adam@2544
    const pulse = optT > 0.05 ? ((f - 2480) % 90) / 90 : -1;
    drawNeuralNet(g, [885, 260, 490, 470], [5, 7, 8, 7, 5], {
      a: pipeA,
      edgeColor: P.blue,
      nodeColor: P.cyan,
      activeColor: P.gold,
      activeT: onAt(b, 2550, 70),
      edgeAlpha: 0.34,
      nodeR: 7.5,
      glow: 10,
      main: true,
      frameColor: P.cyan,
      frameAlpha: 0.42,
      pulsePhase: pulse,
    });
    g.text('Phase 1: Pretraining', 1130, 224, 26, 'anchor', {color: P.cyan, a: pipeA, weight: 700});
    if (optT > 0.01) {
      g.text('SGD / Adam', 1130, 772, 24, 'anchor', {color: P.gold, a: optT});
    }

    // Right Zone (1405..1820): Golden Pretrained Weights \hat{\theta} -> Phase 2
    const outT = onAt(b, 2540, 66);
    const outBaseA = pipeA * mix(0.28, 1, outT);
    g.line([1390, 495, 1525, 495], P.gold, 3.2, outBaseA, true, false, false, 10 * outT);

    const hubX = 1615;
    const hubY = 495;
    drawRadiantHub(g, hubX, hubY, 64, P.gold, {a: outBaseA, glow: 16 * outT, rings: 2, main: true});
    g.tex('\\hat{\\theta}', hubX, hubY, 44, 'formula', {color: P.gold, a: outBaseA, write: 1, glow: 6 * outT});
    g.text('Pretrained Weights', hubX, hubY + 115, 23, 'anchor', {color: P.gold, a: outBaseA});

    // Subtle Phase 2 forward hint
    const p2Hint = onAt(b, 620, 48);
    g.line([hubX + 76, hubY, 1825, hubY], P.gloss, 2.2, p2Hint * 0.65, true, false, true);
    g.text('Phase 2', 1765, hubY - 26, 21, 'gloss', {color: P.gloss, a: p2Hint * 0.8});
  }
};

// ===========================================================================
// s34 · Unlimited Downstream Tasks: Silos vs One Foundation Fan (100+ Tasks)
// frames = 2306, stableFrames = [1066, 1960]
// ===========================================================================
const s34_unlimited_downstream_tasks: Draw = (g, b) => {
  const intro = b.intro(0.55);

  // Subtle vertical separator at x = 675
  g.line([675, 120, 675, 815], P.axis, 1.5, intro * 0.55, false, false, true);

  // ---- LEFT SIDE: Old Paradigm Silos (x = 95..620, y = 148..770) ----
  const oldFocus = onAt(b, 800, 48);
  const oldA = intro * mix(0.55, 1, oldFocus);
  const silos: readonly {y: number; label: string; color: string; hlFrame: number}[] = [
    {y: 168, label: 'Classification', color: P.cyan, hlFrame: 948},
    {y: 378, label: 'Detection', color: P.blue, hlFrame: 1206},
    {y: 588, label: 'Bounding Box', color: P.lightCyan, hlFrame: 1692},
  ];
  for (const s of silos) {
    const hl = onAt(b, s.hlFrame, 36);
    const aRow = oldA * mix(0.6, 1, hl);
    g.rect([110, s.y, 480, 152], s.color, mix(1.6, 2.6, hl), aRow * 0.85, true);
    drawNeuralNet(g, [132, s.y + 18, 170, 116], [3, 4, 3], {
      a: aRow,
      edgeColor: s.color,
      nodeColor: s.color,
      nodeR: 5,
      glow: 5 * hl,
      main: false,
    });
    g.line([312, s.y + 76, 368, s.y + 76], s.color, 2.2, aRow, true);
    g.text(s.label, 476, s.y + 76, 24, 'anchor', {color: P.white, a: aRow});
  }

  // Multitask bracket grouping the 3 silos (multitask@1380)
  const mtA = onAt(b, 1370, 42);
  if (mtA > 0.01) {
    g.path([[604, 180], [626, 180], [626, 728], [604, 728]], P.gloss, 2.2, mtA * 0.85, false, true);
    g.text('2–3 Tasks', 626, 148, 21, 'gloss', {color: P.gloss, a: mtA, align: 'right'});
  }
  safeText(g, 'Single / 3-Task Silos', 350, 818, 24, 'anchor', {color: P.gloss, a: oldA});

  // ---- RIGHT SIDE: One Foundation \hat{\theta} -> 100+ Tasks Star-Fan ----
  const cx = 1280;
  const cy = 468;
  const rx = 490;
  const ry = 308;

  // Two concentric outer rings for "Task" & "Domain" boundaries — blur/dissolve at blurred@2100
  const blurOut = offAt(b, 2080, 72);
  const ringA = intro * blurOut;
  if (ringA > 0.01) {
    const drawEllipse = (erx: number, ery: number, col: string, alpha: number, dashed: boolean) => {
      const pts: Point[] = [];
      for (let i = 0; i <= 64; i++) {
        const th = (i / 64) * Math.PI * 2;
        pts.push([cx + Math.cos(th) * erx, cy + Math.sin(th) * ery]);
      }
      g.path(pts, col, 1.8, alpha, true, dashed);
    };
    drawEllipse(rx * 0.86, ry * 0.86, P.axis, ringA * 0.65, true);
    drawEllipse(rx * 1.03, ry * 1.03, P.blue, ringA * 0.55, true);
    g.text('Task', cx + rx * 0.78, cy - ry * 0.95, 21, 'gloss', {color: P.gloss, a: ringA * 0.85, align: 'left'});
    g.text('Domain', cx + rx * 0.94, cy - ry * 0.74, 21, 'gloss', {color: P.blue, a: ringA * 0.9, align: 'left'});
  }

  // Primary 24 rays grow early (adapt@516..tasks@720), then full 108 rays bloom at GPT-3@1776..hundred@1920!
  const earlyRays = onAt(b, 480, 90);
  const burstRays = onAt(b, 1760, 110);
  const rayPalette = [P.cyan, P.lightCyan, P.gold, P.green, P.purple, P.magenta];

  const totalRays = 108;
  for (let i = 0; i < totalRays; i++) {
    const isPrimary = i % 4 === 0; // 27 primary rays
    const grow = isPrimary ? earlyRays : burstRays;
    if (grow <= 0.01) continue;

    const ang = (i / totalRays) * Math.PI * 2 - Math.PI * 0.5;
    const jitterR = 0.78 + hash01(i * 23 + 7) * 0.28;
    const tx = cx + Math.cos(ang) * rx * jitterR;
    const ty = cy + Math.sin(ang) * ry * jitterR;

    const sx = cx + Math.cos(ang) * 68;
    const sy = cy + Math.sin(ang) * 68;
    const curveSign = i % 2 === 0 ? 1 : -1;
    const midAng = ang + curveSign * 0.14;
    const c1: Point = [cx + Math.cos(midAng) * rx * 0.42 * jitterR, cy + Math.sin(midAng) * ry * 0.42 * jitterR];
    const c2: Point = [cx + Math.cos(ang - curveSign * 0.08) * rx * 0.72 * jitterR, cy + Math.sin(ang - curveSign * 0.08) * ry * 0.72 * jitterR];

    const col = rayPalette[i % rayPalette.length];
    const st = isPrimary ? 2.1 : 1.15;
    const aRay = intro * grow * (isPrimary ? 0.82 : 0.48);

    g.bezier([sx, sy], c1, c2, [tx, ty], col, {st, a: aRay, t: grow, glow: isPrimary ? 5 : 0, main: isPrimary && i % 12 === 0});
    if (grow > 0.72) {
      const dotA = aRay * ease((grow - 0.72) / 0.28);
      g.dot(tx, ty, isPrimary ? 4.8 : 2.8, col, dotA, false, isPrimary ? 6 : 0);
    }
  }

  // Radiant golden Foundation Model hub at center
  drawRadiantHub(g, cx, cy, 62, P.gold, {a: intro, glow: 18, rings: 3, main: true});
  g.tex('\\hat{\\theta}', cx, cy, 46, 'formula', {color: P.gold, a: intro, write: 1, glow: 6});

  // 100+ Tasks counter badge floating cleanly at upper-right
  const hundredA = onAt(b, 1890, 42);
  if (hundredA > 0.01) {
    g.text('100+ Tasks', 1730, 148, 30, 'number', {color: P.gold, a: hundredA, align: 'right', weight: 700});
  }
  safeText(g, 'One Foundation', 1280, 818, 25, 'anchor', {color: P.gold, a: intro, weight: 700});
};

// ===========================================================================
// s35 · Few-Shot, Zero-Shot & Supervised Parameter-Updating Adaptation Axes
// frames = 2503, stableFrames = [1168, 2128]
// ===========================================================================
const s35_few_shot_and_zero_shot: Draw = (g, b) => {
  const intro = b.intro(0.55);

  // 2D Quadrant Stage: x0=260..1680 (w=74%), y0=740..175 (h=63.5%)
  const ax = createAxes2D({
    x0: 260,
    y0: 740,
    x1: 1680,
    y1: 175,
    xRange: [0, 3], // 0 -> n=0, 1 -> 5..10, 2 -> 100, 3 -> 1000+
    yRange: [0, 2], // 0..1 Prompt Only, 1..2 Update Weights
  });

  const xAxisA = intro * onAt(b, 140, 40);
  const yAxisA = intro * onAt(b, 260, 42);

  drawAxes2D(g, ax, {
    a: intro,
    xAxisAlpha: Math.max(0.35, xAxisA),
    yAxisAlpha: Math.max(0.35, yAxisA),
    xTicks: [0, 1, 2, 3],
    xFmt: (v) => (v === 0 ? '0' : v === 1 ? '5–10' : v === 2 ? '100' : '1000+'),
    yTicks: [],
    gridAlpha: 0.16,
    axisColor: P.gloss,
    main: true,
  });

  // Horizontal dashed midline separating Prompt Only (bottom) vs Update Weights (top)
  const midY = ax.py(1);
  g.line([ax.x0, midY, ax.x1, midY], P.axis, 1.8, intro * 0.75, false, false, true);

  // Axis titles (pure English + g.tex for math!)
  g.tex('n_{\\mathrm{task}} \\ll n', 1645, 818, 30, 'formula', {color: P.gold, a: intro, align: 'right'});
  g.text('Downstream Examples', 970, 818, 24, 'anchor', {color: P.gloss, a: intro});

  g.text('Update Weights', 238, ax.py(1.55), 23, 'anchor', {color: P.gold, a: intro, align: 'right', weight: 700});
  g.text('Prompt Only', 238, ax.py(0.45), 23, 'anchor', {color: P.purple, a: intro, align: 'right'});

  // ---- REGION 1: Supervised Parameter-Updating Adaptation (Upper Right, x=1.55..2.85, y=1.15..1.88) ----
  const supIn = onAt(b, 440, 48);
  const todayBoost = onAt(b, 2040, 54);
  const supA = supIn * mix(0.85, 1, todayBoost);
  const supBox: [number, number, number, number] = [
    ax.px(1.52),
    ax.py(1.92),
    ax.px(2.88) - ax.px(1.52),
    ax.py(1.12) - ax.py(1.92),
  ];

  if (supA > 0.01) {
    g.gradRect(supBox, P.gold, P.cyan, {
      dir: 'x',
      line: P.gold,
      st: mix(1.8, 3.0, todayBoost),
      a: supA * mix(0.16, 0.28, todayBoost),
      glow: 12 * todayBoost,
      main: true,
    });
    g.rect(supBox, P.gold, mix(1.8, 2.8, todayBoost), supA * 0.9, false, false, 10 * todayBoost);

    // Dense scatter of labeled pairs inside the supervised region
    for (let i = 0; i < 34; i++) {
      const u = 1.62 + hash01(i * 19 + 3) * 1.16;
      const v = 1.2 + hash01(i * 29 + 7) * 0.36;
      const col = i % 2 === 0 ? P.cyan : P.green;
      g.dot(ax.px(u), ax.py(v), 4.6, col, supA * 0.85, false, 4);
    }

    // Dataset LaTeX formula written smoothly at pairs@702..size@840 (finishes ~820 < stableFrames[0]=1168!)
    const dsWrite = onAt(b, 690, 96);
    if (dsWrite > 0.005) {
      g.tex(`\\left\\{(\\textcolor{${P.cyan}}{x_{\\mathrm{task}}^{(i)}},\\, \\textcolor{${P.gold}}{y_{\\mathrm{task}}^{(i)}})\\right\\}_{i=1}^{n_{\\mathrm{task}}}`, ax.px(2.2), ax.py(1.74), 30, 'formula', {
        color: P.white,
        a: clamp(dsWrite * 2.5),
        write: dsWrite,
      });
    }
    g.text('Supervised Adaptation', ax.px(2.2), ax.py(1.99), 24, 'anchor', {
      color: P.gold,
      a: supA,
      weight: 700,
    });
    if (todayBoost > 0.01) {
      g.text('Today: Update Parameters', ax.px(2.2), ax.py(1.19), 22, 'gloss', {
        color: P.gold,
        a: todayBoost,
      });
    }
  }

  // ---- REGION 2: Few-Shot (5–10 examples, x=0.72..1.32, y=0.35..0.92) ----
  const fsIn = onAt(b, 1120, 42);
  const fsDim = mix(1, 0.48, todayBoost);
  const fsA = fsIn * fsDim;
  if (fsA > 0.01) {
    const fsBox: [number, number, number, number] = [
      ax.px(0.68),
      ax.py(0.88),
      ax.px(1.36) - ax.px(0.68),
      ax.py(0.24) - ax.py(0.88),
    ];
    g.rect(fsBox, P.cyan, 2.2, fsA * 0.85, true, true, 6 * (1 - todayBoost));

    // 7 distinct glowing labeled sentiment points (5-10 examples)
    const pts: readonly [number, number, boolean][] = [
      [0.82, 0.7, true],
      [0.95, 0.56, true],
      [1.12, 0.68, true],
      [1.22, 0.52, true],
      [0.86, 0.36, false],
      [1.04, 0.42, false],
      [1.2, 0.34, false],
    ];
    for (let i = 0; i < pts.length; i++) {
      const [u, v, pos] = pts[i];
      const dotIn = onAt(b, 1190 + i * 18, 26);
      drawGlowDot(g, ax.px(u), ax.py(v), 7, pos ? P.green : P.coral, {
        a: fsA * dotIn,
        glow: 8,
      });
    }
    g.text('Few-Shot (5–10)', ax.px(1.02), ax.py(0.95), 24, 'anchor', {
      color: P.cyan,
      a: fsA,
      weight: 700,
    });
  }

  // ---- REGION 3: Zero-Shot (n_task = 0, Prompt Only, x=0.05..0.52, y=0.16..0.72) ----
  const zsIn = onAt(b, 1490, 48);
  const deferDim = mix(1, 0.36, onAt(b, 2280, 48));
  const zsA = zsIn * deferDim;
  if (zsA > 0.01) {
    const zcx = ax.px(0.26);
    const zcy = ax.py(0.45);
    drawRing(g, zcx, zcy, 52, P.purple, {st: 2.6, a: zsA, glow: 10 * deferDim, main: true});
    // Minimal natural-language prompt wave bars inside ring
    for (let k = -2; k <= 2; k++) {
      const barH = (1 - Math.abs(k) * 0.25) * 32;
      g.line([zcx + k * 12, zcy - barH * 0.5, zcx + k * 12, zcy + barH * 0.5], P.pink, 3.2, zsA * 0.9);
    }
    g.text('Zero-Shot', zcx, zcy - 72, 24, 'anchor', {color: P.purple, a: zsA, weight: 700});
    g.tex('n_{\\mathrm{task}} = 0', zcx, zcy + 78, 26, 'formula', {color: P.pink, a: zsA});
  }
};

export const scenes31to35: Record<string, Draw> = {
  s31_summer_2020_playground_origin,
  s32_coining_foundation_models,
  s33_two_phases_massive_unlabeled,
  s34_unlimited_downstream_tasks,
  s35_few_shot_and_zero_shot,
};
