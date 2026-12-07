import {mix, type Clock, type Stage} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {cubic, curve, gloss, heroBead, ink, mono, on, type Painter} from './drawing';

const promptTokens = ['How', 'to', 'stop', 'Python', '?'];
const replyTokens = ['Stop', 'the', 'process', '.'];
const tokenXs = [260, 412, 564, 716, 868, 1086, 1238, 1390, 1542];

// Shared authentic token-level causal loss tape (zero g.glass cards; safe above y=740 for question countdown).
function tokenTape(g: Stage, b: Clock, reveal: boolean) {
  const lift = reveal ? on(b, 'unmask', 74) : 0;
  const replyA = reveal ? 1 : on(b, 'reply', 70);
  const masked = reveal ? 1 - lift : on(b, 'mask', 60);
  const replyLoss = reveal ? on(b, 'predict', 100) : on(b, 'loss', 68);
  const promptLoss = reveal ? on(b, 'predict', 100) : 0;

  const tapeY = 468;
  const splitX = 977;

  // Clean role headers + vertical dashed role boundary (no boxy container).
  mono(g, '<|user|>', 564, 304, 24, 0.92, P.cyan);
  ink(g, 'User prompt', 564, 344, 30, 0.96, P.white, 'center', 700);

  mono(g, '<|assistant|>', 1314, 304, 24, mix(0.35, 0.95, replyA), P.green);
  ink(g, 'Assistant reply', 1314, 344, 30, mix(0.35, 0.98, replyA), P.white, 'center', 700);

  g.line([splitX, 290, splitX, 668], P.axis, 1.8, 0.78, false, true, true);
  g.line([176, tapeY, 1626, tapeY], P.axis, 1.2, 0.35, false, true);

  // Dashed geometric Loss Mask veil over user tokens (NO glass box, NO gray hatch placeholder).
  if (masked > 0.01) {
    const gateY = mix(384, 346, lift);
    g.rect([192, gateY, 744, 38], P.purple, 2, masked * 0.92, true, true);
    ink(g, 'Loss mask?', 564, gateY + 19, 23, masked, P.purple, 'center', 700);
  }

  // Nine crisp gradient token tiles + causal next-token prediction Bezier arcs beneath.
  const allTokens = [...promptTokens, ...replyTokens];
  allTokens.forEach((word, i) => {
    const x = tokenXs[i];
    const isPrompt = i < promptTokens.length;
    const fill1 = isPrompt ? P.cyan : P.green;
    const fill2 = P.blue;
    const tileA = isPrompt ? 1 : mix(0.38, 1, replyA);

    g.gradRect([x - 62, tapeY - 36, 124, 72], fill1, fill2, {
      dir: 'y',
      line: fill1,
      st: 1.8,
      a: tileA * 0.28,
      main: true,
    });
    g.rect([x - 62, tapeY - 36, 124, 72], fill1, 1.8, tileA * 0.92, true);
    mono(g, word, x, tapeY, 26, tileA, P.white);

    if (i === 0) return;
    const prevX = tokenXs[i - 1];
    const active = isPrompt ? promptLoss : replyLoss;
    const arcColor = isPrompt ? P.cyan : P.green;
    if (active > 0.01) {
      const arc = cubic([prevX, tapeY + 46], [prevX, tapeY + 132], [x, tapeY + 132], [x, tapeY + 46]);
      curve(g, arc, 1, arcColor, 2.8, active * 0.92, false, true);
      // Crisp arrowhead pointing into predicted token bottom edge.
      const tipY = tapeY + 46;
      g.path(
        [
          [x - 6, tipY + 12],
          [x, tipY],
          [x + 6, tipY + 12],
        ],
        arcColor,
        2.4,
        active,
        true,
      );
    }
  });

  // Two restrained moving focal hero beads (at most 1 per half, glow=6).
  if (replyLoss > 0.02) {
    const rTravel = reveal ? on(b, 'reply', 110) : on(b, 'loss', 88);
    const idx = Math.min(3, Math.floor(rTravel * 3.999));
    const localT = rTravel * 4 - idx;
    const fromX = tokenXs[4 + idx];
    const toX = tokenXs[5 + idx];
    const rArc = cubic([fromX, tapeY + 46], [fromX, tapeY + 132], [toX, tapeY + 132], [toX, tapeY + 46]);
    heroBead(g, rArc(Math.min(1, localT)), 6.5, P.gold, replyLoss, 6);
  }
  if (reveal && promptLoss > 0.02) {
    const pTravel = on(b, 'both', 110);
    const idx = Math.min(3, Math.floor(pTravel * 3.999));
    const localT = pTravel * 4 - idx;
    const fromX = tokenXs[idx];
    const toX = tokenXs[idx + 1];
    const pArc = cubic([fromX, tapeY + 46], [fromX, tapeY + 132], [toX, tapeY + 132], [toX, tapeY + 46]);
    heroBead(g, pArc(Math.min(1, localT)), 6.5, P.gold, promptLoss, 6);
  }
}

// Scene 8: mask_the_user_question — Question scene (leaves (960, 831) radius >= 75px completely clear!).
export const maskQuestion: Painter = (g, b) => {
  tokenTape(g, b, false);

  const mask = on(b, 'mask', 48);
  const loss = on(b, 'loss', 48);
  const ask = on(b, 'both', 46);

  // Clean open-canvas question prompt at top (NO glass dashboard box, NO flashing banner).
  g.line([230, 114, 1690, 114], P.purple, 1.6, ask * 0.75, false, true);
  ink(g, 'When chat pairs enter pretraining decay, are user tokens masked out,', 960, 160, 31, ask, P.white, 'center', 700);
  ink(g, 'or included in the next-token cross-entropy loss?', 960, 206, 31, ask, P.gold, 'center', 700);
  g.line([230, 244, 1690, 244], P.purple, 1.6, ask * 0.75, false, true);

  // Per-side LaTeX loss formulas positioned safely at y=674 (leaving y=740..890 serene for countdown ring).
  g.tex(`\\textcolor{${P.purple}}{\\mathrm{mask}=0}\\;\\;\\mathrm{or}\\;\\;\\textcolor{${P.cyan}}{-\\log p_\\theta(x_t \\mid x_{<t})}\\,?`, 564, 674, 29, 'formula', {
    a: mask,
    write: on(b, 'mask', 48),
  });
  g.tex(`\\textcolor{${P.green}}{-\\log p_\\theta(y_t \\mid x, y_{<t})}`, 1314, 674, 29, 'formula', {
    a: loss,
    write: on(b, 'loss', 48),
  });
};

// Scene 9: predict_both_sides — Reveal: Pure next-token prediction across both prompt & reply.
export const predictBoth: Painter = (g, b) => {
  tokenTape(g, b, true);

  const pred = on(b, 'predict', 48);
  const recipes = on(b, 'recipes', 54);

  // Complete color-coded LaTeX objective spanning both prompt and reply tokens.
  ink(g, 'Unmasked next-token prediction across the full sequence', 960, 134, 34, pred, P.white, 'center', 700);
  g.tex(`\\mathcal{L} = -\\sum_{t \\in \\textcolor{${P.cyan}}{\\mathrm{prompt}}} \\log p_\\theta(x_t \\mid x_{<t}) - \\sum_{t \\in \\textcolor{${P.green}}{\\mathrm{reply}}} \\log p_\\theta(y_t \\mid x, y_{<t})`, 960, 208, 31, 'formula', {
    a: pred,
    write: on(b, 'predict', 54),
  });

  // Per-side active loss captions.
  gloss(g, 'Loss active on user prompt', 564, 654, 24, pred, P.cyan);
  gloss(g, 'Loss active on assistant reply', 1314, 654, 24, pred, P.green);

  // Bottom open-canvas recipe design choice strip (no glass cards).
  g.line([230, 720, 1690, 720], P.axis, 1.4, recipes * 0.7, false, true);
  g.gradRect([240, 748, 690, 68], P.cyan, P.blue, {dir: 'x', line: P.cyan, st: 1.4, a: recipes * 0.22, main: true});
  g.rect([240, 748, 690, 68], P.cyan, 1.4, recipes * 0.85, true);
  ink(g, 'Mid-training & unmasked SFT: predict prompt + reply', 585, 782, 23, recipes, P.white);

  g.gradRect([990, 748, 690, 68], P.purple, P.magenta, {dir: 'x', line: P.purple, st: 1.4, a: recipes * 0.22, main: true});
  g.rect([990, 748, 690, 68], P.purple, 1.4, recipes * 0.85, true);
  ink(g, 'Masked SFT: reply only (purely a recipe choice)', 1335, 782, 23, recipes, P.white);
};
