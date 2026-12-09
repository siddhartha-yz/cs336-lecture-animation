// Golden Pattern 03: Question Hold Scene (kind: "question", holdFrames: 180)
// Demonstrates: Crisp side-by-side geometric tension, question prompt at top,
// and SPOTLESS pure-black clearance in (880..1040, 770..885) around (960, 843) for the #FFD43B timer arc.
// NEVER draw your own timer arc — core/story.ts mounts the gold countdown automatically during hold!
import {Clock, PALETTE as P, Stage, drawGlowDot, drawRing, on, safeText} from '../core';

export function patternQuestionHold(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tLeft = on(b, 'left', 40);
  const tRight = on(b, 'right', 40);
  const tPrompt = on(b, 'prompt', 42);

  // Top concise question (ONLY allowed on kind === 'question'!)
  if (tPrompt > 0.01) {
    safeText(g, 'When does a matrix have NO real eigenvectors?', 960, 108, 34, 'anchor', {
      color: P.gold,
      a: tPrompt,
      weight: 700,
    });
  }

  // Left panel: Stretch / shear preserves invariant eigen-lines (cx = 510, y <= 720)
  const lCx = 510;
  const lCy = 440;
  if (tLeft > 0.01) {
    safeText(g, 'Axis Scaling', lCx, 204, 24, 'anchor', {color: P.cyan, a: tLeft, weight: 700});
    g.rect([lCx - 240, lCy - 170, 480, 340], P.cyan, 1.8, tLeft * 0.65, true, false, 6);
    g.line([lCx - 170, lCy, lCx + 170, lCy], P.green, 3.0, tLeft * 0.92, true, true, false, 8);
    g.line([lCx, lCy + 120, lCx, lCy - 120], P.gold, 3.0, tLeft * 0.92, true, true, false, 8);
    drawGlowDot(g, lCx, lCy, 6, P.white, {a: tLeft, glow: 8});
    g.tex(`\\lambda_1, \\lambda_2 \\in \\mathbb{R}`, lCx, 666, 30, 'formula', {color: P.green, a: tLeft});
  }

  // Center subtle divider stopping well above y = 740 so (880..1040, 770..885) stays 100% pure black!
  g.line([960, 210, 960, 700], P.axis, 1.4, intro * 0.45, false, false, true);

  // Right panel: Pure 90-degree rotation turns EVERY non-zero vector off its span
  const rCx = 1410;
  const rCy = 440;
  if (tRight > 0.01) {
    safeText(g, '90° Rotation', rCx, 204, 24, 'anchor', {color: P.coral, a: tRight, weight: 700});
    g.rect([rCx - 240, rCy - 170, 480, 340], P.coral, 1.8, tRight * 0.65, true, false, 6);
    drawRing(g, rCx, rCy, 118, P.purple, {st: 2.2, a: tRight * 0.72, glow: 6});
    g.line([rCx, rCy, rCx + 112, rCy], P.cyan, 3.0, tRight * 0.9, true, true, false, 8);
    g.line([rCx, rCy, rCx, rCy - 112], P.coral, 3.0, tRight * 0.9, true, true, false, 8);
    g.bezier([rCx + 76, rCy - 14], [rCx + 68, rCy - 68], [rCx + 52, rCy - 72], [rCx + 14, rCy - 76], P.gold, {
      st: 2.4,
      a: tRight * 0.92,
      t: tRight,
      arrow: true,
      glow: 8,
    });
    g.tex(`\\lambda = \\pm\\,i \\notin \\mathbb{R}`, rCx, 666, 30, 'formula', {color: P.coral, a: tRight});
  }
}
