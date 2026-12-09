// Golden Pattern 04: Algebraic Derivation with phaseSwap & Zoom Ribbon
// Demonstrates: Zero same-spot overlap via phaseSwap(), write: starting cleanly from 0,
// smooth g.zoomRibbon() linking algebraic steps, and zero clutter.
import {Clock, PALETTE as P, Stage, clamp, on, phaseSwap, safeText} from '../core';

export function patternPhaseSwapDerivation(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tBase = on(b, 'base', 48);
  const tSwap = on(b, 'swap', 52);
  const tExpand = on(b, 'expand', 52);
  const tPower = on(b, 'power', 48);

  // Top hero formula: clean mutually exclusive phaseSwap between A V = V Lambda and A = V Lambda V^{-1}
  const [eq1Out, eq2In] = phaseSwap(tSwap);

  if (tBase > 0.005 && eq1Out > 0.005) {
    safeText(g, 'Stacked Eigenvectors', 960, 128, 24, 'anchor', {color: P.cyan, a: tBase * eq1Out, weight: 700});
    g.tex(
      `\\textcolor{${P.cyan}}{A}\\,\\textcolor{${P.green}}{V} = \\textcolor{${P.green}}{V}\\,\\textcolor{${P.gold}}{\\Lambda}`,
      960,
      224,
      54,
      'formula',
      {a: clamp(tBase * 1.5) * eq1Out, write: tBase, glow: 10},
    );
  }

  if (eq2In > 0.005) {
    safeText(g, 'Eigendecomposition', 960, 128, 24, 'anchor', {color: P.gold, a: eq2In, weight: 700});
    g.tex(
      `\\textcolor{${P.cyan}}{A} = \\textcolor{${P.green}}{V}\\,\\textcolor{${P.gold}}{\\Lambda}\\,\\textcolor{${P.green}}{V^{-1}}`,
      960,
      224,
      56,
      'formula',
      {a: eq2In, glow: 12},
    );
  }

  // Luminous zoom ribbon expanding A -> A^k = V Lambda^k V^{-1}
  if (tExpand > 0.01) {
    g.zoomRibbon([760, 1160, 290], [420, 1500, 470], P.gold, {
      fill2: P.cyan,
      line: P.gold,
      a: tExpand * 0.85,
      fillAlpha: 0.24,
      st: 1.6,
      main: true,
    });
  }

  // Lower stage: Matrix powers collapse to scalar diagonal powers
  if (tExpand > 0.01) {
    g.rect([360, 476, 1200, 178], P.cyan, 2.0, tExpand * 0.85, true, false, 8);
    g.tex(
      `\\textcolor{${P.cyan}}{A^{k}} = \\textcolor{${P.green}}{V}\\,\\textcolor{${P.gold}}{\\Lambda^{k}}\\,\\textcolor{${P.green}}{V^{-1}}`,
      960,
      565,
      56,
      'formula',
      {a: clamp(tExpand * 1.4), write: tExpand, glow: 10},
    );
  }

  // Concise payoff below (strictly y <= 780, huge clearance above y=890 subtitle band)
  if (tPower > 0.01) {
    g.tex(
      `\\textcolor{${P.gold}}{\\Lambda^{k}} = \\operatorname{diag}(\\lambda_1^{k}, \\dots, \\lambda_n^{k})`,
      960,
      742,
      36,
      'formula',
      {a: clamp(tPower * 1.4), write: tPower, glow: 6},
    );
  }

  // Quiet base anchor during intro
  if (intro > 0.01 && tBase < 0.05) {
    safeText(g, 'Change of Basis', 960, 224, 34, 'anchor', {color: P.gloss, a: intro * (1 - tBase * 20)});
  }
}
