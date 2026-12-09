// Golden Pattern 02: 300gsm Archival Cotton-Paper Derivation Plate
// Demonstrates: g.paper() card (y <= 875), PAPER_INK archival palette, g.booktabsRule(),
// g.watercolor() washes, g.inkLine() fountain-pen diagram, English-only citation, 0 static shimmer.
import {Clock, PAPER_INK as INK, Stage, clamp, ease, on, safeText} from '../core';

export function patternCottonPaperPlate(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tStep1 = on(b, 'step1', 42);
  const tStep2 = on(b, 'step2', 42);
  const tStep3 = on(b, 'step3', 42);

  // Full archival cotton-paper plate strictly inside x in [120..1800], y in [80..860] (<= 875)
  const px = 128;
  const py = 82;
  const pw = 1664;
  const ph = 778;
  g.paper([px, py, pw, ph], intro);

  // Header & booktabs top rule
  safeText(g, 'Theorem  ·  Characteristic Polynomial & Eigenvalues', px + 52, py + 62, 30, 'anchor', {
    color: INK.carbon,
    a: intro,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Linear Algebra Foundations', px + pw - 52, py + 62, 22, 'gloss', {
    color: INK.prussian,
    a: intro * 0.85,
    align: 'right',
  });
  g.booktabsRule(px + 48, px + pw - 48, py + 92, INK.carbon, {a: intro * 0.9, double: true});

  // Step 1: Eigenvalue equation with subtle Prussian watercolor wash
  if (tStep1 > 0.01) {
    g.watercolor([px + 280, py + 132, pw - 540, 102], INK.prussianWash, {a: tStep1 * 0.16, seed: 11});
    safeText(g, '(1) Invariant Direction', px + 60, py + 184, 22, 'gloss', {
      color: INK.prussian,
      a: tStep1,
      align: 'left',
      weight: 700,
    });
    g.tex(
      `\\textcolor{${INK.prussian}}{A}\\,\\textcolor{${INK.carbon}}{v} = \\textcolor{${INK.vermilion}}{\\lambda}\\,\\textcolor{${INK.carbon}}{v}, \\qquad v \\neq \\mathbf{0}`,
      px + pw * 0.56,
      py + 184,
      40,
      'formula',
      {color: INK.carbon, a: clamp(tStep1 * 1.4), write: tStep1},
    );
  }

  g.booktabsRule(px + 56, px + pw - 56, py + 264, INK.faintRule, {a: tStep2 * 0.65, double: false});

  // Step 2: Homogeneous linear system (A - lambda I) v = 0
  if (tStep2 > 0.01) {
    safeText(g, '(2) Null-Space Condition', px + 60, py + 344, 22, 'gloss', {
      color: INK.emerald,
      a: tStep2,
      align: 'left',
      weight: 700,
    });
    g.tex(
      `\\bigl(\\textcolor{${INK.prussian}}{A} - \\textcolor{${INK.vermilion}}{\\lambda} I\\bigr)\\,v = \\mathbf{0}`,
      px + pw * 0.56,
      py + 344,
      42,
      'formula',
      {color: INK.carbon, a: clamp(tStep2 * 1.4), write: tStep2},
    );
    g.inkLine([px + pw - 220, py + 382, px + pw - 86, py + 312], INK.emerald, {st: 2.4, a: tStep2 * 0.85, arrow: true});
  }

  g.booktabsRule(px + 56, px + pw - 56, py + 432, INK.faintRule, {a: tStep3 * 0.65, double: false});

  // Step 3: Determinant vanishes (climax wash in warm gold)
  if (tStep3 > 0.01) {
    g.watercolor([px + 280, py + 478, pw - 540, 114], INK.goldWash, {a: tStep3 * 0.24, seed: 29});
    safeText(g, '(3) Singular Collapse', px + 60, py + 536, 22, 'gloss', {
      color: INK.vermilion,
      a: tStep3,
      align: 'left',
      weight: 700,
    });
    g.tex(
      `\\det\\bigl(\\textcolor{${INK.prussian}}{A} - \\textcolor{${INK.vermilion}}{\\lambda} I\\bigr) = 0`,
      px + pw * 0.56,
      py + 536,
      48,
      'formula',
      {color: INK.carbon, a: clamp(tStep3 * 1.4), write: tStep3},
    );
  }

  // Bottom booktabs rule & archival citation (pure English, strictly inside plate)
  g.booktabsRule(px + 48, px + pw - 48, py + ph - 72, INK.carbon, {a: intro * 0.85, double: true});
  safeText(g, 'Strang, Introduction to Linear Algebra, § 6.1', px + pw - 52, py + ph - 36, 20, 'source', {
    color: INK.sepia,
    a: ease(intro) * 0.85,
    align: 'right',
  });
}
