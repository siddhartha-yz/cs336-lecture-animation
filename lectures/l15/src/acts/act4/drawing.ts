import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export type {Point};
export type Painter = (g: Stage, b: Clock) => void;

export {clamp, ease, mix};

export function trace(fn: (u: number) => Point, end = 1, samples = 80): Point[] {
  if (end <= 0) return [];
  return Array.from({length: samples + 1}, (_, i) => fn((end * i) / samples));
}

export function along(a: Point, b: Point, t: number): Point {
  return [mix(a[0], b[0], t), mix(a[1], b[1], t)];
}

// Build a closed filled polygon beneath a sampled 2D curve down to a horizontal baseline.
export function areaUnder(pts: readonly Point[], baselineY: number): Point[] {
  if (pts.length < 2) return [];
  return [
    [pts[0][0], baselineY],
    ...pts,
    [pts[pts.length - 1][0], baselineY],
  ];
}

// Non-overlapping sequential fade window: fades in on enterCue and fades completely out on exitCue.
export function windowAlpha(
  b: Clock,
  enterCue: string,
  exitCue?: string,
  enterSec = 0.55,
  exitSec = 0.45,
): number {
  const enter = b.fade(enterCue, enterSec);
  if (!exitCue) return enter;
  return enter * (1 - b.fade(exitCue, exitSec));
}

// Minimal 3B1B-style vertical swatch tick beside a clean label (no dashboard card or banner).
export function swatchLabel(
  g: Stage,
  x: number,
  y: number,
  text: string,
  color: string,
  a = 1,
  size = 26,
  align: 'left' | 'right' = 'left',
) {
  if (a <= 0) return;
  if (align === 'left') {
    g.line([x, y - 12, x, y + 12], color, 4, a);
    g.text(text, x + 18, y, size, 'anchor', {align: 'left', color: P.white, a});
  } else {
    g.line([x, y - 12, x, y + 12], color, 4, a);
    g.text(text, x - 18, y, size, 'anchor', {align: 'right', color: P.white, a});
  }
}

export function credit(g: Stage, text: string, a = 1, x = 1820, y = 860) {
  if (a <= 0) return;
  g.text(text, x, y, 20, 'source', {align: 'right', color: P.gloss, a});
}

// Draw a smooth circular arc using polyline samples so any start/end angle works cleanly.
export function arcPoints(
  cx: number,
  cy: number,
  r: number,
  startRad: number,
  endRad: number,
  samples = 48,
): Point[] {
  return Array.from({length: samples + 1}, (_, i) => {
    const theta = mix(startRad, endRad, i / samples);
    return [cx + r * Math.cos(theta), cy + r * Math.sin(theta)];
  });
}
