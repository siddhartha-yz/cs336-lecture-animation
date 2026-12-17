// CS229-L16 Act 6 · Scenes 51–55 (True 3B1B v4 Gold · 100% Pure English Canvas, ZERO CJK).
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  crossfade,
  drawCross,
  drawGlowDot,
  drawRing,
  offAt,
  onAt,
  phaseSwap,
  safeText,
  windowAt,
} from '../../kit';
import {texWithGloss} from '../../instruments';
import {PAPER_INK} from '../../paper-texture';
import {PALETTE as P} from '../../theme/palette';
import {
  drawBezierPulse,
  drawHorizontalBrace,
  drawPadlock,
  drawTokenTile,
  drawWeightLattice,
} from './helpers';

type Draw = (g: Stage, b: Clock) => void;

// ===========================================================================
// s51: Reinforcing Prompting with SFT (frames=2777, stable=[1288, 2360])
// ===========================================================================
function s51_reinforcing_prompting_with_sft(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const unlockT = onAt(b, 1180, 52); // Padlock unlocks at SFT@1248
  const [frozenA, sftA] = crossfade(unlockT);
  const initWrite = onAt(b, 1734, 48); // initializing@1734 -> done 1782
  const gradPhase = onAt(b, 1950, 52); // gradient@1968
  const pairWrite = onAt(b, 2070, 44); // prompt-completion@2070 -> done 2114
  const headPhase = onAt(b, 2364, 42); // autoregressive@2364
  const boltIn = onAt(b, 2530, 34); // ghost extra task head appears
  const crossIn = onAt(b, 2600, 42); // crossed out at never need@2580

  // Smooth phase handoff at top formula slot (y=138): pretrained \hat{\theta} -> \theta \leftarrow \hat{\theta}
  const [preTitleA, initTitleA] = phaseSwap(onAt(b, 1650, 72));
  if (preTitleA > 0.01) {
    texWithGloss(g, 'Pretrained Checkpoint', '\\hat{\\theta}', 960, 138, 30, {
      texSize: 38,
      glossColor: P.lightCyan,
      texColor: P.cyan,
      a: intro * preTitleA,
      gap: 16,
    });
  }
  if (initTitleA > 0.01 && initWrite > 0.005) {
    texWithGloss(
      g,
      'Initialize at',
      `\\textcolor{${P.gold}}{\\theta} \\leftarrow \\textcolor{${P.cyan}}{\\hat{\\theta}}`,
      960,
      138,
      30,
      {
        texSize: 38,
        glossColor: P.gloss,
        texColor: P.white,
        a: intro * initTitleA,
        write: initWrite,
        gap: 16,
      },
    );
  }

  // Left lane: Input prompt -> Supervised (x^(i), y^(i)) pairs
  const leftX = 160;
  const leftY = 310;
  const leftW = 360;
  const leftH = 260;
  g.rect([leftX, leftY, leftW, leftH], P.blue, 2.2, intro * (0.45 + 0.45 * frozenA), true, false, 0);
  if (sftA > 0.01) {
    g.rect([leftX, leftY, leftW, leftH], P.gold, 2.4, intro * sftA * 0.9, true, false, 8);
  }

  // Prompt bars inside left box (always clean, shifting to supervised pairs)
  const [promptLblA, pairLblA] = phaseSwap(onAt(b, 2005, 58));
  if (promptLblA > 0.01) {
    safeText(g, 'Zero-Shot / ICL Prompt', leftX + leftW * 0.5, leftY - 28, 22, 'anchor', {
      color: P.lightCyan,
      a: intro * promptLblA,
    });
  }
  if (pairLblA > 0.01) {
    safeText(g, 'Supervised Pairs', leftX + leftW * 0.5, leftY - 28, 22, 'anchor', {
      color: P.gold,
      a: intro * pairLblA,
    });
  }

  for (let i = 0; i < 3; i++) {
    const ry = leftY + 46 + i * 74;
    // Prompt half (blue/cyan)
    g.gradRect([leftX + 26, ry, 146, 38], P.blue, P.cyan, {
      dir: 'x',
      line: P.lightCyan,
      st: 1.5,
      a: intro * 0.85,
      main: false,
    });
    // Answer half (appears strongly under SFT)
    const ansW = mix(110, 146, sftA);
    g.gradRect([leftX + 188, ry, ansW, 38], P.gold, P.green, {
      dir: 'x',
      line: P.gold,
      st: 1.5,
      a: intro * mix(0.28, 0.92, sftA),
      main: false,
    });
  }
  if (pairWrite > 0.005) {
    g.tex(`(\\textcolor{${P.cyan}}{x^{(i)}},\\;\\textcolor{${P.gold}}{y^{(i)}})`, leftX + leftW * 0.5, leftY + leftH + 40, 32, 'formula', {
      color: P.white,
      a: intro * onAt(b, 2060, 28),
      write: pairWrite,
    });
  }

  // Center: Transformer Weight Lattice \theta
  const midX = 680;
  const midY = 250;
  const midW = 560;
  const midH = 380;
  const waveWin = windowAt(b, 1950, 2550, 36, 48);
  const wavePos = clamp(((b.frame - 1950) % 150) / 150);
  drawWeightLattice(g, midX, midY, midW, midH, 8, 5, {
    baseColor: P.blue,
    activeColor: P.gold,
    mixT: unlockT,
    wavePhase: wavePos,
    waveStrength: waveWin * 0.95,
    a: intro,
    main: true,
  });

  // Central \theta badge inside quiet upper corner of weight block
  g.tex('\\theta', midX + 38, midY - 28, 36, 'formula', {
    color: P.cyan,
    a: intro * frozenA,
  });
  g.tex('\\theta', midX + 38, midY - 28, 36, 'formula', {
    color: P.gold,
    a: intro * sftA,
    glow: 8,
  });

  // Padlock on weight lattice: locked during prompting, smoothly unlocks at SFT
  const lockFadeOut = offAt(b, 1520, 48);
  if (lockFadeOut > 0.01) {
    drawPadlock(g, midX + midW * 0.5, midY + midH * 0.5, 1.35, unlockT, P.cyan, intro * frozenA * lockFadeOut, 10);
    drawPadlock(g, midX + midW * 0.5, midY + midH * 0.5, 1.35, unlockT, P.gold, intro * sftA * lockFadeOut, 14);
  }

  // Frozen vs active weight status label below center lattice (shifted cleanly left of return arc)
  const [statOut, statIn] = phaseSwap(onAt(b, 1500, 60));
  if (statOut > 0.01) {
    texWithGloss(g, 'Frozen Prompting', '\\Delta \\theta = 0', 840, 678, 24, {
      texSize: 28,
      glossColor: P.gloss,
      texColor: P.cyan,
      a: intro * statOut,
    });
  }
  if (statIn > 0.01) {
    texWithGloss(g, 'Active SFT Updates', '\\Delta \\theta \\neq 0', 840, 678, 24, {
      texSize: 28,
      glossColor: P.gold,
      texColor: P.gold,
      a: intro * statIn,
    });
  }

  // Forward connector: Left -> Center -> Right
  const inP0: Point = [leftX + leftW + 14, 440];
  const inP1: Point = [midX - 16, 440];
  g.line([inP0[0], inP0[1], inP1[0], inP1[1]], P.cyan, 2.8, intro * frozenA, true, false);
  g.line([inP0[0], inP0[1], inP1[0], inP1[1]], P.gold, 3.0, intro * sftA, true, false, false, 8);

  const outP0: Point = [midX + midW + 16, 405];
  const outP1: Point = [1394, 405];
  g.line([outP0[0], outP0[1], outP1[0], outP1[1]], P.cyan, 2.8, intro * (1 - headPhase * 0.6), true, false);
  g.line([outP0[0], outP0[1], outP1[0], outP1[1]], P.green, 3.2, intro * headPhase, true, false, false, 10);

  // Backward Golden Gradient Return Arc (routed cleanly between center lattice & right ghost head)
  const gP0: Point = [1424, 538];
  const gC1: Point = [1396, 754];
  const gC2: Point = [1152, 766];
  const gP1: Point = [1096, 646];
  // Faint architectural guide rail even before gradient phase, intensifying smoothly at gradPhase
  g.bezier(gP0, gC1, gC2, gP1, P.axis, {
    st: 1.8,
    a: intro * 0.25 * (1 - gradPhase),
    t: 1,
    dashed: true,
    main: true,
  });
  if (gradPhase > 0.01) {
    g.bezier(gP0, gC1, gC2, gP1, P.gold, {
      st: 3.4,
      a: intro * gradPhase,
      t: gradPhase,
      arrow: true,
      main: true,
      glow: 10,
    });
    const gradWrite = onAt(b, 1968, 40);
    if (gradWrite > 0.005) {
      g.tex('\\nabla_{\\theta}\\mathcal{L}', 1265, 764, 30, 'formula', {
        color: P.gold,
        a: intro * gradPhase,
        write: gradWrite,
        glow: 6,
      });
    }
    const pulseWin = windowAt(b, 2000, 2700, 30, 40);
    if (pulseWin > 0.01) {
      const pt = ((b.frame - 2000) % 105) / 105;
      drawBezierPulse(g, gP0, gC1, gC2, gP1, pt, P.gold, intro * pulseWin, 7);
    }
  }

  // Right: Native Autoregressive LM Text Head (always retained!)
  const rhX = 1410;
  const rhY = 265;
  const rhW = 350;
  const rhH = 265;
  g.gradRect([rhX, rhY, rhW, rhH], P.green, P.bg, {
    dir: 'y',
    line: P.green,
    st: 2.4,
    a: intro * mix(0.22, 0.34, headPhase),
    main: true,
  });
  g.rect([rhX, rhY, rhW, rhH], P.green, 2.6, intro * mix(0.65, 1, headPhase), true, false, headPhase * 12);
  safeText(g, 'LM Text Head', rhX + rhW * 0.5, rhY + 34, 24, 'anchor', {
    color: P.green,
    a: intro,
    weight: 700,
  });

  // Next-token probability distribution bars inside LM Text Head
  const barHeights = [0.35, 0.88, 0.52, 0.24, 0.66, 0.42];
  for (let i = 0; i < barHeights.length; i++) {
    const bx = rhX + 36 + i * 48;
    const bh = barHeights[i] * 128;
    const by = rhY + rhH - 42 - bh;
    const col = i === 1 ? P.gold : P.lightCyan;
    g.data([bx, by, 30, bh], col, intro * (i === 1 ? 0.95 : 0.58), i === 1 ? 8 * headPhase : 0);
  }
  safeText(g, 'Arbitrary Text Output', rhX + rhW * 0.5, rhY + rhH - 18, 20, 'gloss', {
    color: P.gloss,
    a: intro * mix(0.6, 1, headPhase),
  });

  // Ghost Bolt-On Classification Head below (crossed out decisively!)
  if (boltIn > 0.01) {
    const gx = 1445;
    const gy = 588;
    const gw = 280;
    const gh = 112;
    const dimAfterCross = mix(0.85, 0.36, crossIn);
    g.rect([gx, gy, gw, gh], P.coral, 2.2, intro * boltIn * dimAfterCross, false, true);
    safeText(g, 'Extra Task Head', gx + gw * 0.5, gy + gh * 0.5, 22, 'anchor', {
      color: P.gloss,
      a: intro * boltIn * dimAfterCross,
    });
    if (crossIn > 0.01) {
      drawCross(g, gx + gw * 0.5, gy + gh * 0.5, 42 * crossIn, P.coral, {
        st: 4.5,
        a: intro * crossIn,
        glow: 10,
      });
      safeText(g, 'No New Head Needed', gx + gw * 0.5, gy + gh + 32, 22, 'anchor', {
        color: P.coral,
        a: intro * crossIn,
        weight: 700,
      });
    }
  }
}

// ===========================================================================
// s52: Conditional NLL Objective (frames=2783, stable=[1294, 2366])
// ===========================================================================
function s52_conditional_nll_objective(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const promptIn = onAt(b, 480, 42); // input instruction@486
  const answerIn = onAt(b, 710, 42); // target answer@720
  const splitIn = onAt(b, 945, 44); // strict role split@954
  const contextDim = onAt(b, 1140, 44); // given context@1158

  // Compact objective writes AFTER stableFrame[0]=1294 (at 1390..1438), then swaps to full Eq. 17.36
  const compactWrite = onAt(b, 1390, 48); // minimize@1410 -> done 1438
  const [compactOut, fullIn] = phaseSwap(onAt(b, 1842, 62)); // chain rule@1848
  const fullWrite = onAt(b, 1900, 56); // Eq. 17.36@1926 -> done 1956 (well before stableFrame[1]=2366)

  // Architectural top stage rail (main:true -> guarantees balanced height at stableFrame[0]=1294)
  g.line([160, 238, 1760, 238], P.axis, 1.4, intro * 0.35, false, true);
  safeText(g, 'Equation 17.36', 1760, 212, 21, 'gloss', {
    color: P.gloss,
    a: intro * onAt(b, 160, 36) * 0.85,
    align: 'right',
  });

  // Top Equation Slot (y = 148)
  if (compactWrite > 0.005 && compactOut > 0.01) {
    g.tex(`\\min_{\\theta}\\;\\frac{1}{n}\\sum_{i=1}^{n}\\left[-\\log p_{\\theta}\\!\\left(\\textcolor{${P.gold}}{y^{(i)}} \\mid \\textcolor{${P.cyan}}{x^{(i)}}\\right)\\right]`, 960, 148, 38, 'formula', {color: P.white, a: intro * compactOut, write: compactWrite});
  }
  if (fullIn > 0.01 && fullWrite > 0.005) {
    g.tex(`\\min_{\\theta}\\;\\frac{1}{n}\\sum_{i=1}^{n}\\left[-\\sum_{t=1}^{T_i}\\log p_{\\theta}\\!\\left(\\textcolor{${P.gold}}{y_t^{(i)}} \\mid \\textcolor{${P.cyan}}{x^{(i)}},\\;\\textcolor{${P.gold}}{y_{<t}^{(i)}}\\right)\\right]`, 960, 148, 36, 'formula', {color: P.white, a: intro * fullIn, write: fullWrite, glow: 4});
  }

  // Vertical role split divider at x = 900 (main:true, y = 265..745)
  g.line([900, 265, 900, 745], P.white, 2.2, intro * mix(0.28, 0.82, splitIn), false, true, true);
  if (splitIn > 0.01) {
    safeText(g, 'Conditioned Context', 500, 274, 23, 'anchor', {
      color: P.lightCyan,
      a: intro * splitIn * 0.92,
      weight: 700,
    });
    safeText(g, 'Predicted Targets', 1350, 268, 23, 'anchor', {
      color: P.gold,
      a: intro * splitIn * 0.95,
      weight: 700,
    });
  }

  // Horizontal Token Sequence Tape (y = 528..618)
  const tileY = 528;
  const tileH = 90;
  const tileW = 128;
  const tileGap = 16;

  // Prompt tokens x_1 .. x_{L_i} (5 slots: x = 148..852)
  const xLabels = [{latex: 'x_1'}, {latex: 'x_2'}, {latex: 'x_3'}, {latex: '\\cdots'}, {latex: 'x_{L_i}'}];
  const xAlpha = intro * mix(0.35, 1, promptIn) * mix(1, 0.62, contextDim);
  for (let k = 0; k < 5; k++) {
    const tx = 148 + k * (tileW + tileGap);
    const kIn = onAt(b, 460 + k * 34, 30);
    drawTokenTile(g, tx, tileY, tileW, tileH, xLabels[k].latex, {
      accent: P.blue,
      textColor: P.lightCyan,
      fillAlpha: 0.2,
      lineAlpha: 0.82,
      a: xAlpha * (0.25 + 0.75 * kIn),
      size: 28,
      main: true,
    });
  }

  // Answer tokens y_1 .. y_{T_i} (5 slots: x = 948..1652 -> actually 1772 right edge)
  const yLabels = [{latex: 'y_1'}, {latex: 'y_2'}, {latex: 'y_3'}, {latex: '\\cdots'}, {latex: 'y_{T_i}'}];
  const yTileW = 144;
  const yGap = 16;
  const yStart = 948;
  const yAlpha = intro * mix(0.3, 1, answerIn);

  // Staggered upward NLL arcs for y_1..y_{T_i} during chain rule explanation (f = 2080..2680)
  for (let k = 0; k < 5; k++) {
    const tx = yStart + k * (yTileW + yGap);
    const tcx = tx + yTileW * 0.5;
    const kIn = onAt(b, 690 + k * 34, 30);
    const lossPop = onAt(b, 2088 + k * 96, 40);
    drawTokenTile(g, tx, tileY, yTileW, tileH, yLabels[k].latex, {
      accent: P.gold,
      textColor: P.white,
      fillAlpha: mix(0.22, 0.36, lossPop),
      lineAlpha: 0.96,
      a: yAlpha * (0.25 + 0.75 * kIn),
      size: 28,
      glow: 10 * lossPop,
      main: true,
    });

    // Upward NLL emission arrow + loss bead above each answer token
    if (lossPop > 0.01) {
      const tipY = 330 + (k % 2) * 26;
      g.line([tcx, tileY - 12, tcx, tipY + 26], P.gold, 2.8, intro * lossPop, true, false, false, 8);
      drawGlowDot(g, tcx, tipY + 10, 7, P.gold, {a: intro * lossPop, glow: 12});
      if (k === 0) {
        g.tex('-\\log p_{\\theta}(y_1\\mid x)', tcx, tipY - 22, 20, 'formula', {color: P.gold, a: intro * lossPop});
      } else if (k === 1) {
        g.tex('-\\log p_{\\theta}(y_2\\mid x,y_1)', tcx, tipY - 22, 20, 'formula', {color: P.gold, a: intro * lossPop});
      } else if (k === 4) {
        g.tex('-\\log p_{\\theta}(y_{T_i}\\mid \\dots)', tcx, tipY - 22, 20, 'formula', {color: P.gold, a: intro * lossPop});
      }
    }
  }

  // Smooth cyan conditioning arcs sweeping from prompt x to answer tokens (visible softly early, bright on chain rule)
  const condArcA = intro * mix(0.32, 0.85, onAt(b, 1680, 48));
  const condTargets = [0, 1, 2, 4];
  for (let idx = 0; idx < condTargets.length; idx++) {
    const k = condTargets[idx];
    const targetX = yStart + k * (yTileW + yGap) + yTileW * 0.5;
    const srcX = 500 + idx * 72;
    const archY = 395 - idx * 24;
    const p0: Point = [srcX, tileY - 8];
    const c1: Point = [srcX + 90, archY];
    const c2: Point = [targetX - 90, archY];
    const p1: Point = [targetX, tileY - 8];
    const arcT = onAt(b, 1020 + idx * 45, 42);
    if (arcT > 0.01) {
      g.bezier(p0, c1, c2, p1, P.cyan, {
        st: 2.0,
        a: condArcA * 0.65,
        t: arcT,
        arrow: true,
        dashed: idx > 1,
      });
    }
  }

  // Quiet "No Loss on x" indicator on left when "rather than something the model must predict@1254" is spoken
  const noLossA = intro * onAt(b, 1210, 44);
  if (noLossA > 0.01) {
    const nx = 356;
    const ny = 376;
    g.line([nx, tileY - 14, nx, ny + 26], P.axis, 2.0, noLossA * 0.7, true, false, true);
    drawCross(g, nx, ny + 44, 15, P.coral, {st: 3.0, a: noLossA * 0.85, glow: 6});
    safeText(g, 'No Loss Computed', nx, ny, 21, 'gloss', {
      color: P.gloss,
      a: noLossA * 0.85,
    });
  }

  // Bottom braces & clean mathematical role labels (y = 636..724)
  drawHorizontalBrace(g, 148, 852, 636, 'down', P.cyan, intro * promptIn * 0.9, 2.2, true);
  texWithGloss(g, 'Prompt', `\\textcolor{${P.cyan}}{x^{(i)}}\\;\\;(L_i)`, 500, 694, 24, {
    texSize: 28,
    glossColor: P.lightCyan,
    texColor: P.cyan,
    a: intro * promptIn,
    gap: 12,
  });

  drawHorizontalBrace(g, yStart, yStart + 5 * yTileW + 4 * yGap, 636, 'down', P.gold, intro * answerIn * 0.95, 2.2, true);
  texWithGloss(g, 'Answer', `\\textcolor{${P.gold}}{y^{(i)}}\\;\\;(T_i)`, 1340, 694, 24, {
    texSize: 28,
    glossColor: P.gold,
    texColor: P.gold,
    a: intro * answerIn,
    gap: 12,
  });
}

// ===========================================================================
// s53: Concatenation & Binary Loss Mask (frames=2612, stable=[1240, 2220])
// ===========================================================================
function s53_concatenation_and_loss_mask(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const concatT = onAt(b, 438, 120); // concatenate@438 smoothly fuses gap from 140px -> 10px
  const zWrite = onAt(b, 714, 52); // z^(i)@714 -> done 766 (well before stableFrame[0]=1240)
  const maskRailIn = onAt(b, 1272, 42); // binary loss mask@1308
  const mWrite = onAt(b, 1374, 36); // m_r@1374 -> done 1410 (after 1240, well before 2220)
  const zeroIn = onAt(b, 1515, 36); // 0 on every prompt@1524
  const oneIn = onAt(b, 1625, 36); // 1 on every answer@1632
  const eq37Write = onAt(b, 1800, 58); // Equation 17.37@1800 -> done 1858 (well before 2220)
  const activeGlow = onAt(b, 2270, 44); // active answer tokens@2286

  // Upper Causal Transformer Loop Rail (main:true -> anchors top of apparatus at y=165)
  const railX0 = 180;
  const railX1 = 1740;
  g.rect([railX0, 140, railX1 - railX0, 56], P.blue, 2.0, intro * 0.72, true, false, 0);
  safeText(g, 'Standard Causal Transformer Loop', 960, 168, 22, 'anchor', {
    color: P.lightCyan,
    a: intro * 0.9,
  });

  // Concatenated sequence geometry: 8 tokens smoothly sliding together via pure float mix
  const tileW = 180;
  const tileH = 84;
  const tileY = 336;
  const baseGap = 12;
  const splitGap = mix(116, baseGap, concatT);
  const halfW = 4 * tileW + 3 * baseGap;
  const leftStart = 960 - splitGap * 0.5 - halfW;
  const rightStart = 960 + splitGap * 0.5;

  // Unified z^(i) brace above tokens once fused
  const fusedLeft = leftStart;
  const fusedRight = rightStart + halfW;
  drawHorizontalBrace(g, fusedLeft, fusedRight, 314, 'up', P.white, intro * concatT * 0.9, 2.2, false);
  if (zWrite > 0.005) {
    g.tex(`z^{(i)} = \\left(\\textcolor{${P.cyan}}{x_1,\\dots,x_{L_i}},\\;\\textcolor{${P.gold}}{y_1,\\dots,y_{T_i}}\\right)`, 960, 258, 34, 'formula', {color: P.white, a: intro * onAt(b, 700, 28), write: zWrite});
  }

  // Paint the 8 concatenated token tiles + upward causal arrows to Transformer rail
  const pLabels = [{latex: 'x_1'}, {latex: 'x_2'}, {latex: '\\cdots'}, {latex: 'x_{L_i}'}];
  const aLabels = [{latex: 'y_1'}, {latex: 'y_2'}, {latex: '\\cdots'}, {latex: 'y_{T_i}'}];
  for (let k = 0; k < 4; k++) {
    const px = leftStart + k * (tileW + baseGap);
    drawTokenTile(g, px, tileY, tileW, tileH, pLabels[k].latex, {
      accent: P.blue,
      textColor: P.lightCyan,
      fillAlpha: 0.22,
      lineAlpha: 0.85,
      a: intro,
      size: 28,
      main: true,
    });
    // Subtle vertical causal feed into Transformer loop
    g.line([px + tileW * 0.5, 198, px + tileW * 0.5, tileY - 26], P.blue, 1.5, intro * 0.35, false, false);
  }
  for (let k = 0; k < 4; k++) {
    const ax = rightStart + k * (tileW + baseGap);
    drawTokenTile(g, ax, tileY, tileW, tileH, aLabels[k].latex, {
      accent: P.gold,
      textColor: P.white,
      fillAlpha: mix(0.24, 0.36, activeGlow),
      lineAlpha: 0.96,
      a: intro,
      size: 28,
      glow: 10 * activeGlow,
      main: true,
    });
    g.line([ax + tileW * 0.5, 198, ax + tileW * 0.5, tileY - 26], P.gold, 1.8, intro * 0.5, false, false);
  }

  // Directly underneath: Binary Loss Mask Rail m_r^(i) (y = 468..542)
  const maskY = 468;
  const maskH = 74;
  // Base guide rail present softly before 1240 so apparatus height stays stable (~500px)
  g.line([railX0, 628, railX1, 628], P.axis, 1.4, intro * 0.35, false, true);

  if (mWrite > 0.005) {
    g.tex(`\\textcolor{${P.green}}{m_r^{(i)}}`, 114, maskY + maskH * 0.5, 30, 'formula', {
      color: P.green,
      a: intro * maskRailIn,
      write: mWrite,
    });
  }

  for (let k = 0; k < 4; k++) {
    const px = leftStart + k * (tileW + baseGap);
    const cellA = intro * maskRailIn * mix(0.35, 1, zeroIn);
    if (cellA > 0.01) {
      g.rect([px, maskY, tileW, maskH], P.axis, 2.0, cellA * 0.85, true, true);
      g.text('0', px + tileW * 0.5, maskY + maskH * 0.5, 32, 'number', {
        color: P.gloss,
        a: cellA * 0.78,
        weight: 700,
      });
      // Silenced stub downward (cleanly above label at y=608)
      g.line([px + tileW * 0.5, maskY + maskH + 4, px + tileW * 0.5, maskY + maskH + 22], P.axis, 1.8, cellA * 0.45, false, false, true);
      if (zeroIn > 0.2) {
        drawCross(g, px + tileW * 0.5, maskY + maskH + 30, 8, P.coral, {
          st: 2.4,
          a: intro * zeroIn * 0.76,
          glow: 0,
        });
      }
    }
  }
  for (let k = 0; k < 4; k++) {
    const ax = rightStart + k * (tileW + baseGap);
    const cellA = intro * maskRailIn * mix(0.35, 1, oneIn);
    if (cellA > 0.01) {
      g.gradRect([ax, maskY, tileW, maskH], P.green, P.bg, {
        dir: 'y',
        line: P.green,
        st: 2.2,
        a: cellA * mix(0.35, 0.55, activeGlow),
        main: true,
      });
      g.rect([ax, maskY, tileW, maskH], P.green, 2.6, cellA, true, false, 8 + 8 * activeGlow);
      g.text('1', ax + tileW * 0.5, maskY + maskH * 0.5, 34, 'number', {
        color: P.white,
        a: cellA,
        weight: 700,
      });
      // Active loss conduit down into Eq. 17.37 accumulator
      const beamT = onAt(b, 1740 + k * 28, 34);
      if (beamT > 0.01) {
        g.line(
          [ax + tileW * 0.5, maskY + maskH + 4, ax + tileW * 0.5, mix(maskY + maskH + 4, 628, beamT)],
          P.green,
          2.8,
          intro * beamT,
          true,
          false,
          false,
          8 * activeGlow,
        );
      }
    }
  }

  // Clean role tags placed cleanly without ANY line/arrow crossing
  if (zeroIn > 0.01) {
    safeText(g, 'Masked Out (Prompt)', leftStart + halfW * 0.5, 608, 21, 'gloss', {
      color: P.gloss,
      a: intro * zeroIn * 0.88,
    });
  }
  if (oneIn > 0.01) {
    safeText(g, 'Active Loss Terms (Answer)', rightStart + halfW * 0.5, 656, 21, 'anchor', {
      color: P.green,
      a: intro * oneIn * 0.95,
    });
  }

  // Bottom Eq. 17.37 Minibatch Token-Normalized Objective (y = 752)
  if (eq37Write > 0.005) {
    const eqA = intro * onAt(b, 1785, 28);
    g.tex(`\\mathcal{L}_{\\mathrm{SFT}}(\\theta) = \\frac{1}{\\sum_{i \\in B}\\sum_{r} \\textcolor{${P.green}}{m_r^{(i)}}} \\sum_{i \\in B}\\sum_{r} \\left(-\\textcolor{${P.green}}{m_r^{(i)}}\\,\\log p_{\\theta}\\!\\left(z_r^{(i)} \\mid z_{<r}^{(i)}\\right)\\right)`, 960, 752, 34, 'formula', {color: P.white, a: eqA, write: eq37Write, glow: 4 * activeGlow});
    safeText(g, 'Equation 17.37', 1760, 656, 21, 'gloss', {
      color: P.gloss,
      a: eqA * 0.85,
      align: 'right',
    });
  }

  // Glowing green highlight underline under denominator when "active answer tokens inside minibatch B@2286" is spoken
  if (activeGlow > 0.01) {
    g.line([635, 826, 865, 826], P.green, 3.4, intro * activeGlow, false, false, false, 12);
    safeText(g, 'Active Answer Tokens in B', 750, 854, 21, 'anchor', {
      color: P.green,
      a: intro * activeGlow,
    });
  }
}

// ===========================================================================
// s54: Loss Mask vs Causal Attention Mask (frames=2475, stable=[1150, 2104])
// ===========================================================================
function s54_loss_mask_vs_attention_mask(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const splitIn = onAt(b, 430, 44); // binary SFT loss mask@432
  const attnFocus = onAt(b, 870, 48); // lower-triangular@882
  const attendSweep = onAt(b, 1380, 72); // answer token attends freely backward@1428
  const lossFocus = onAt(b, 1810, 48); // loss mask@1824
  const zeroPrompt = onAt(b, 2020, 42); // zeroes out@2034
  const gradBack = onAt(b, 2200, 48); // gradients@2214

  const mMatWrite = onAt(b, 630, 36); // done 666 (before stableFrame[0]=1150)
  const mVecWrite = onAt(b, 468, 36); // done 504 (before stableFrame[0]=1150)
  const nablaWrite = onAt(b, 2214, 36); // starts after stableFrame[1]=2104 -> done 2250

  // Center separator
  g.line([960, 145, 960, 805], P.axis, 2.0, intro * 0.8, false, true, true);
  drawGlowDot(g, 960, 475, 6, P.white, {a: intro * 0.85, glow: 8});

  // -------------------------------------------------------------------------
  // LEFT PANEL: Causal Attention Mask M (8x8 lower triangular matrix)
  // -------------------------------------------------------------------------
  const leftDim = mix(1, 0.58, lossFocus * 0.75);
  safeText(g, 'Causal Attention Mask', 485, 134, 28, 'anchor', {
    color: P.cyan,
    a: intro * leftDim,
    weight: 700,
  });
  if (mMatWrite > 0.005) {
    g.tex(`M_{r,s}`, 712, 134, 30, 'formula', {
      color: P.lightCyan,
      a: intro * leftDim,
      write: mMatWrite,
    });
  }

  const matX = 240;
  const matY = 212;
  const matSize = 496;
  const N = 8;
  const cell = matSize / N; // 62px
  const tokTex = [
    {latex: 'x_1'},
    {latex: 'x_2'},
    {latex: 'x_3'},
    {latex: 'x_4'},
    {latex: 'y_1'},
    {latex: 'y_2'},
    {latex: 'y_3'},
    {latex: 'y_4'},
  ];

  // Matrix outer border
  g.rect([matX, matY, matSize, matSize], P.axis, 2.0, intro * 0.85 * leftDim, true, false);

  for (let r = 0; r < N; r++) {
    // Row label (Query token)
    g.tex(tokTex[r].latex, matX - 30, matY + (r + 0.5) * cell, 22, 'formula', {
      color: r < 4 ? P.lightCyan : P.gold,
      a: intro * leftDim,
      align: 'right',
    });
    // Col label (Key token)
    g.tex(tokTex[r].latex, matX + (r + 0.5) * cell, matY - 24, 22, 'formula', {
      color: r < 4 ? P.lightCyan : P.gold,
      a: intro * leftDim,
    });

    for (let c = 0; c < N; c++) {
      const cx = matX + c * cell + 3;
      const cy = matY + r * cell + 3;
      const cw = cell - 6;
      const ch = cell - 6;
      if (c > r) {
        // Upper triangle masked out (-\infty)
        g.rect([cx, cy, cw, ch], P.axis, 1.0, intro * 0.22 * leftDim, false, false);
      } else {
        // Lower triangle active!
        const isAnsToPrompt = r >= 4 && c < 4;
        const isAnsToAns = r >= 4 && c >= 4;
        const col = isAnsToPrompt ? P.cyan : isAnsToAns ? P.gold : P.blue;
        const boost = isAnsToPrompt ? mix(0.45, 0.96, attendSweep) : isAnsToAns ? 0.72 : 0.42;
        const glow = isAnsToPrompt ? 10 * attendSweep * leftDim : 0;
        g.data([cx, cy, cw, ch], col, intro * mix(0.35, boost, attnFocus) * leftDim, glow);
      }
    }
  }

  // Crisp dashed prompt|answer partition lines on the 8x8 matrix
  const midOff = 4 * cell;
  g.line([matX + midOff, matY - 8, matX + midOff, matY + matSize + 8], P.white, 1.8, intro * 0.72 * leftDim, false, false, true);
  g.line([matX - 8, matY + midOff, matX + matSize + 8, matY + midOff], P.white, 1.8, intro * 0.72 * leftDim, false, false, true);

  // Highlight frame around Answer->Prompt lower-left quadrant when "attends freely backward@1428"
  if (attendSweep > 0.01) {
    g.rect([matX, matY + midOff, midOff, midOff], P.cyan, 3.2, intro * attendSweep * leftDim, false, false, 12);
    safeText(g, 'Answers Attend to All Prompt', matX + matSize * 0.5, matY + matSize + 38, 22, 'anchor', {
      color: P.cyan,
      a: intro * attendSweep * leftDim,
    });
  } else {
    safeText(g, 'Forward Visibility (2D)', matX + matSize * 0.5, matY + matSize + 38, 22, 'gloss', {
      color: P.lightCyan,
      a: intro * leftDim * 0.85,
    });
  }
  safeText(g, 'Inside Every Attention Layer', matX + matSize * 0.5, 792, 21, 'gloss', {
    color: P.gloss,
    a: intro * leftDim * 0.85,
  });

  // -------------------------------------------------------------------------
  // RIGHT PANEL: SFT Output Loss Mask m_r (1D gate strictly at output loss)
  // -------------------------------------------------------------------------
  const rightA = intro * mix(0.65, 1, Math.max(splitIn, lossFocus));
  safeText(g, 'Output Loss Mask', 1390, 134, 28, 'anchor', {
    color: P.green,
    a: rightA,
    weight: 700,
  });
  if (mVecWrite > 0.005) {
    g.tex(`m_r^{(i)}`, 1585, 134, 30, 'formula', {
      color: P.green,
      a: rightA,
      write: mVecWrite,
    });
  }

  const colStart = 1090;
  const colStep = 84;
  const colW = 68;
  const tokRowY = 648;
  const attnBandY = 474;
  const attnBandH = 128;
  const gateY = 342;
  const gateH = 68;
  const lossY = 216;

  // Unblocked Self-Attention Forward Block spanning all 8 columns (main:true)
  g.gradRect([colStart - 16, attnBandY, 8 * colStep - (colStep - colW) + 32, attnBandH], P.blue, P.bg, {
    dir: 'y',
    line: P.cyan,
    st: 2.2,
    a: rightA * 0.42,
    main: true,
  });
  g.rect([colStart - 16, attnBandY, 8 * colStep - (colStep - colW) + 32, attnBandH], P.cyan, 2.2, rightA * 0.88, true, false, 6);
  safeText(g, 'Forward Flow Unblocked', colStart + 4 * colStep - 8, attnBandY + attnBandH * 0.5, 23, 'anchor', {
    color: P.lightCyan,
    a: rightA * 0.92,
  });

  // Draw all 8 columns: input token -> forward arrow through attention -> 1D loss gate -> top CE loss & gradient
  for (let k = 0; k < 8; k++) {
    const x = colStart + k * colStep;
    const cx = x + colW * 0.5;
    const isAns = k >= 4;

    // Input token tile at bottom
    drawTokenTile(g, x, tokRowY, colW, 60, tokTex[k].latex, {
      accent: isAns ? P.gold : P.blue,
      textColor: isAns ? P.white : P.lightCyan,
      fillAlpha: 0.24,
      lineAlpha: 0.88,
      a: rightA,
      size: 22,
      main: true,
    });

    // Unimpeded upward forward signal into & out of Attention block
    g.line([cx, tokRowY - 6, cx, attnBandY + attnBandH + 4], isAns ? P.gold : P.cyan, 2.2, rightA * 0.85, true, false);
    g.line([cx, attnBandY - 4, cx, gateY + gateH + 8], isAns ? P.gold : P.cyan, 2.2, rightA * 0.85, true, false);

    // 1D Binary Loss Mask Gate (0 on prompt, 1 on answer)
    if (!isAns) {
      g.rect([x, gateY, colW, gateH], P.axis, 2.0, rightA * 0.85, true, true);
      g.text('0', cx, gateY + gateH * 0.5, 28, 'number', {
        color: P.gloss,
        a: rightA * 0.82,
        weight: 700,
      });
      // Zeroed-out loss cross above prompt columns
      if (zeroPrompt > 0.01) {
        drawCross(g, cx, lossY + 42, 16, P.coral, {
          st: 3.2,
          a: rightA * zeroPrompt,
          glow: 6,
        });
      }
    } else {
      g.gradRect([x, gateY, colW, gateH], P.green, P.bg, {
        dir: 'y',
        line: P.green,
        st: 2.2,
        a: rightA * 0.52,
        main: true,
      });
      g.rect([x, gateY, colW, gateH], P.green, 2.6, rightA, true, false, 8 + 8 * lossFocus);
      g.text('1', cx, gateY + gateH * 0.5, 30, 'number', {
        color: P.white,
        a: rightA,
        weight: 700,
      });
      // Active cross-entropy loss bar rising above answer gate (generous clearance below top label)
      const barH = 42 + (k - 4) * 7;
      g.data([cx - 14, lossY + 84 - barH, 28, barH], P.green, rightA * mix(0.55, 0.95, lossFocus), 10 * lossFocus);
      g.line([cx, gateY - 6, cx, lossY + 90], P.green, 2.6, rightA, true, false, false, 8 * lossFocus);

      // Downward gradient pulse back from active answer loss when gradients@2214
      if (gradBack > 0.01) {
        const gY = mix(lossY + 92, gateY + gateH + 14, clamp(((b.frame - 2200) % 90) / 90));
        drawGlowDot(g, cx + 16, gY, 5.5, P.gold, {a: rightA * gradBack, glow: 10});
      }
    }
  }

  // Labels on right panel (generous clearance above bars & crosses)
  if (zeroPrompt > 0.01) {
    safeText(g, 'Loss = 0', colStart + 2 * colStep - 8, lossY - 22, 22, 'anchor', {
      color: P.coral,
      a: rightA * zeroPrompt,
    });
  }
  if (nablaWrite > 0.005) {
    texWithGloss(g, 'Active', `\\nabla_{\\theta}\\mathcal{L}`, colStart + 6 * colStep - 8, lossY - 22, 22, {
      texSize: 26,
      glossColor: P.gold,
      texColor: P.gold,
      a: rightA * gradBack,
      write: nablaWrite,
      gap: 10,
    });
  }
  safeText(g, '1D Output Gate (Gradient Support)', colStart + 4 * colStep - 8, 756, 22, 'anchor', {
    color: P.green,
    a: rightA * 0.95,
  });
  safeText(g, 'Zeroes Prompt Loss Only', colStart + 4 * colStep - 8, 792, 21, 'gloss', {
    color: P.gloss,
    a: rightA * 0.85,
  });
}

// ===========================================================================
// s55: Cotton-Paper Plate #3 — SFT Loss Mask Plate (frames=2755, stable=[1270, 2342])
// 300gsm archival cotton rag · PAPER_INK · booktabsRule · watercolor · ZERO CJK
// ===========================================================================
function s55_sft_loss_mask_plate(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const headerRuleT = onAt(b, 48, 44);
  const initWrite = onAt(b, 672, 36); // pretrained checkpoint theta hat@678 -> done 708
  const eq36Write = onAt(b, 780, 56); // Equation 17.36@780 -> done 836 (before stableFrame[0]=1270)
  const wash1T = onAt(b, 840, 48);
  const midRuleT = onAt(b, 1620, 36);
  const eq37Write = onAt(b, 1722, 54); // Equation 17.37@1722 -> done 1776 (after 1270, before 2342)
  const stripIn = onAt(b, 1830, 48); // concatenates z^(i)@1842
  const zSymWrite = onAt(b, 1842, 34); // done 1876
  const mSymWrite = onAt(b, 2190, 34); // binary loss mask m_r@2190 -> done 2224 (before 2342)
  const maskStripIn = onAt(b, 2220, 44);
  const botRuleT = onAt(b, 2370, 36);
  const contrastIn = onAt(b, 2400, 48);

  // 1. 300gsm Archival Cotton Rag Sheet MUST be emitted FIRST before any PAPER_INK marks!
  // Dimensions: [130, 94, 1660, 746] -> w = 86.5%, h = 83.8% (strictly <= 86%, bottom = 840 <= 885)
  const px = 130;
  const py = 94;
  const pw = 1660;
  const ph = 746;
  g.paper([px, py, pw, ph], intro, 655);

  const innerL = 196;
  const innerR = 1724;

  // 2. Archival Plate Masthead & Double Booktabs Rule
  g.text('Supervised Finetuning', innerL, 134, 34, 'anchor', {
    color: PAPER_INK.carbon,
    a: intro,
    align: 'left',
    weight: 700,
  });
  g.text('Eqs. 17.36 & 17.37', innerR, 134, 24, 'gloss', {
    color: PAPER_INK.prussian,
    a: intro,
    align: 'right',
    weight: 700,
  });
  g.booktabsRule(innerL, innerR, 162, PAPER_INK.carbon, {
    a: intro,
    t: headerRuleT,
    double: true,
    seed: 550,
  });

  // 3. Upper Band (y = 186..336): Initialization & Equation 17.36
  const eq1Vis = intro * onAt(b, 606, 36);
  if (eq1Vis > 0.01) {
    g.text('Initialize:', innerL, 198, 22, 'anchor', {
      color: PAPER_INK.sepia,
      a: eq1Vis,
      align: 'left',
      weight: 700,
    });
    if (initWrite > 0.005) {
      g.tex(`\\theta \\leftarrow \\textcolor{${PAPER_INK.prussian}}{\\hat{\\theta}}`, innerL + 114, 198, 26, 'formula', {color: PAPER_INK.carbon, a: eq1Vis, align: 'left', write: initWrite, ink: 'fountain'});
    }

    // Soft archival gold watercolor highlight wash behind Eq. 17.36
    if (wash1T > 0.01) {
      g.watercolor([230, 226, 1410, 92], PAPER_INK.goldWash, {
        a: eq1Vis * 0.28,
        t: wash1T,
        style: 'wash',
        seed: 551,
      });
    }
    if (eq36Write > 0.005) {
      g.tex(`\\min_{\\theta}\\;\\frac{1}{n}\\sum_{i=1}^{n}\\left[-\\sum_{t=1}^{T_i}\\log p_{\\theta}\\!\\left(\\textcolor{${PAPER_INK.ochre}}{y_t^{(i)}} \\mid \\textcolor{${PAPER_INK.prussian}}{x^{(i)}},\\;\\textcolor{${PAPER_INK.ochre}}{y_{<t}^{(i)}}\\right)\\right]`, 935, 272, 32, 'formula', {color: PAPER_INK.carbon, a: eq1Vis, write: eq36Write, ink: 'fountain'});
      g.text('(17.36)', innerR, 272, 22, 'number', {
        color: PAPER_INK.sepia,
        a: eq1Vis * 0.9,
        align: 'right',
      });
    }
  }

  // Thin booktabs hairline separating Upper & Middle bands
  g.booktabsRule(innerL, innerR, 344, PAPER_INK.faintRule, {
    a: intro * 0.85,
    t: Math.max(headerRuleT * 0.4, midRuleT),
    double: false,
    seed: 552,
  });

  // 4. Middle Band (y = 364..614): Concatenated Sequence z^(i), Aligned Mask m_r^(i) & Eq. 17.37
  const stripA = intro * stripIn;
  if (stripA > 0.01) {
    if (zSymWrite > 0.005) {
      g.tex(`z^{(i)}`, 238, 396, 28, 'formula', {
        color: PAPER_INK.carbon,
        a: stripA,
        write: zSymWrite,
        ink: 'fountain',
      });
    }
    const sX0 = 304;
    const cellW = 166;
    const cellGap = 8;
    const zTop = 368;
    const zH = 54;
    const toks = [
      {latex: 'x_1'},
      {latex: 'x_2'},
      {latex: '\\cdots'},
      {latex: 'x_{L_i}'},
      {latex: 'y_1'},
      {latex: 'y_2'},
      {latex: '\\cdots'},
      {latex: 'y_{T_i}'},
    ];

    // Watercolor bands for prompt (Prussian) and answer (Emerald), inset slightly so brush feather stays flush inside ink borders
    g.watercolor([sX0 + 6, zTop + 2, 4 * cellW + 3 * cellGap - 34, zH - 4], PAPER_INK.prussianWash, {
      a: stripA * 0.34,
      t: stripIn,
      style: 'bar',
      seed: 553,
    });
    g.watercolor([sX0 + 4 * (cellW + cellGap) + 6, zTop + 2, 4 * cellW + 3 * cellGap - 34, zH - 4], PAPER_INK.emeraldWash, {
      a: stripA * 0.34,
      t: stripIn,
      style: 'bar',
      seed: 554,
    });

    for (let k = 0; k < 8; k++) {
      const cx = sX0 + k * (cellW + cellGap);
      const isAns = k >= 4;
      const inkCol = isAns ? PAPER_INK.emerald : PAPER_INK.prussian;
      g.inkLine([cx, zTop, cx + cellW, zTop], inkCol, {st: 1.5, a: stripA * 0.85, seed: 560 + k});
      g.inkLine([cx, zTop + zH, cx + cellW, zTop + zH], inkCol, {st: 1.5, a: stripA * 0.85, seed: 570 + k});
      g.inkLine([cx, zTop, cx, zTop + zH], inkCol, {st: 1.4, a: stripA * 0.75, seed: 580 + k});
      g.inkLine([cx + cellW, zTop, cx + cellW, zTop + zH], inkCol, {st: 1.4, a: stripA * 0.75, seed: 590 + k});
      g.tex(toks[k].latex, cx + cellW * 0.5, zTop + zH * 0.5, 24, 'formula', {
        color: isAns ? PAPER_INK.carbon : PAPER_INK.prussian,
        a: stripA,
        ink: 'fountain',
      });
    }

    // Aligned binary mask strip m_r^(i) directly below (y = 434..476)
    const mA = intro * maskStripIn;
    if (mSymWrite > 0.005) {
      g.tex(`\\textcolor{${PAPER_INK.emerald}}{m_r^{(i)}}`, 238, 456, 26, 'formula', {
        color: PAPER_INK.emerald,
        a: intro * onAt(b, 2180, 24),
        write: mSymWrite,
        ink: 'fountain',
      });
    }
    if (mA > 0.01) {
      const mTop = 434;
      const mH = 42;
      g.watercolor([sX0 + 4 * (cellW + cellGap), mTop + mH - 10, 4 * cellW + 3 * cellGap, 12], PAPER_INK.emeraldWash, {
        a: mA * 0.5,
        t: maskStripIn,
        style: 'underline',
        seed: 555,
      });
      for (let k = 0; k < 8; k++) {
        const cx = sX0 + k * (cellW + cellGap);
        const isAns = k >= 4;
        g.text(isAns ? '1' : '0', cx + cellW * 0.5, mTop + mH * 0.5, 24, 'number', {
          color: isAns ? PAPER_INK.emerald : PAPER_INK.sepia,
          a: mA * (isAns ? 1 : 0.8),
          weight: 700,
        });
      }
    }
  }

  // Eq. 17.37 (y = 550)
  const eq2Vis = intro * onAt(b, 1700, 32);
  if (eq2Vis > 0.01 && eq37Write > 0.005) {
    g.tex(`\\mathcal{L}_{\\mathrm{SFT}}(\\theta) = \\frac{1}{\\sum_{i\\in B}\\sum_{r}\\textcolor{${PAPER_INK.emerald}}{m_r^{(i)}}}\\sum_{i\\in B}\\sum_{r}\\left(-\\textcolor{${PAPER_INK.emerald}}{m_r^{(i)}}\\log p_{\\theta}\\!\\left(z_r^{(i)}\\mid z_{<r}^{(i)}\\right)\\right)`, 935, 550, 30, 'formula', {color: PAPER_INK.carbon, a: eq2Vis, write: eq37Write, ink: 'fountain'});
    g.text('(17.37)', innerR, 550, 22, 'number', {
      color: PAPER_INK.sepia,
      a: eq2Vis * 0.9,
      align: 'right',
    });
  }

  // 5. Bottom Band (y = 630..782): Two-Column Ink Contrast
  g.booktabsRule(innerL, innerR, 624, PAPER_INK.faintRule, {
    a: intro * 0.85,
    t: Math.max(headerRuleT * 0.35, botRuleT),
    double: false,
    seed: 556,
  });

  const cA = intro * mix(0.28, 1, contrastIn);
  g.inkLine([960, 642, 960, 774], PAPER_INK.faintRule, {
    st: 1.5,
    a: cA * 0.7,
    t: 1,
    seed: 557,
  });

  // Left Column: Attention Mask (Forward Visibility)
  g.text('Attention Mask · Forward Visibility', 216, 666, 24, 'anchor', {
    color: PAPER_INK.prussian,
    a: cA,
    align: 'left',
    weight: 700,
  });
  g.text('Full lower-triangular causal mask across z', 216, 708, 21, 'gloss', {
    color: PAPER_INK.carbon,
    a: cA * 0.92,
    align: 'left',
  });
  g.text('Answer tokens attend freely to full prompt', 216, 744, 21, 'gloss', {
    color: PAPER_INK.sepia,
    a: cA * 0.9,
    align: 'left',
  });

  // Right Column: Loss Mask (Gradient Support)
  g.text('Loss Mask · Gradient Support', 996, 666, 24, 'anchor', {
    color: PAPER_INK.emerald,
    a: cA,
    align: 'left',
    weight: 700,
  });
  g.text('m = 0 silences prompt cross-entropy loss', 996, 708, 21, 'gloss', {
    color: PAPER_INK.carbon,
    a: cA * 0.92,
    align: 'left',
  });
  g.text('m = 1 updates weights strictly from answers', 996, 744, 21, 'gloss', {
    color: PAPER_INK.sepia,
    a: cA * 0.9,
    align: 'left',
  });

  // Bottom booktabs rule & Archival Source Citation (18px, y = 818 <= 840)
  g.booktabsRule(innerL, innerR, 792, PAPER_INK.carbon, {
    a: intro,
    t: headerRuleT,
    double: false,
    seed: 558,
  });
  g.text('Ma & Ng, CS229 Notes (Spring 2026), §17.8, pp. 218–219', innerR, 818, 18, 'source', {
    color: PAPER_INK.sepia,
    a: intro * 0.9,
    align: 'right',
  });
}

export const scenesA: Record<string, Draw> = {
  s51_reinforcing_prompting_with_sft,
  s52_conditional_nll_objective,
  s53_concatenation_and_loss_mask,
  s54_loss_mask_vs_attention_mask,
  s55_sft_loss_mask_plate,
};
