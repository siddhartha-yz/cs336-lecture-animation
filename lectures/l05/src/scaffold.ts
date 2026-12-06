// Ordinary, not-yet-authored shots show their real subtitle windows. A column's
// width is time; its height is character count. Both change when an Act is recut.
import {type Clock, type Pose, type Stage} from './stage';
import {PALETTE as P} from './theme/palette';
import {FPS, type Shot} from './timeline';

export function captionStrip(g: Stage, b: Clock, accent: string): Pose[] {
  const {captions, frames, title} = b.row;
  const [zh, en] = (title ?? '').split(' · ');
  g.text(zh, 300, 159, 66, 'anchor', {align: 'left'});
  g.text(en, 303, 239, 40, 'anchor', {align: 'left', color: accent, font: 'math'});

  const left = 300, width = 1320, base = 742, height = 352;
  const x = (f: number) => left + width * f / frames;
  const lengths = captions.map(([, , text]) => Array.from(text).length);
  const max = Math.max(...lengths);
  g.text('字幕字符数 · Caption characters', left, 333, 28, 'anchor', {align: 'left'});
  g.text(String(max), left - 18, base - height, 22, 'number', {align: 'right', font: 'math'});
  for (const [i, [from, to]] of captions.entries()) {
    const h = lengths[i] * height / max;
    const active = from <= b.frame && b.frame < to;
    g.data([x(from), base - h, Math.max(1, x(to) - x(from) - 2), h], accent, active ? 1 : 0.20);
  }
  g.line([left, base + 1, left + width, base + 1], P.axis, 1.5);
  g.text('0 s', left, base + 39, 26, 'number', {align: 'left', font: 'math'});
  g.text((frames / FPS).toFixed(2) + ' s', left + width, base + 39, 26, 'number',
    {align: 'right', font: 'math'});
  const head = x(b.frame);
  g.line([head, base - height - 8, head, base + 6], P.gold, 2);
  return [g.pose];
}

export function paperExcerpt(g: Stage, row: Shot, lines: string[]): Pose[] {
  g.paper([260, 162, 1400, 570]);
  const ink = {align: 'left', color: P.bg} as const;
  const [zh] = (row.title ?? '').split(' · ');
  g.text(zh, 337, 275, 50, 'anchor', ink);
  lines.forEach((line, i) => g.text(line, 340, 430 + 69 * i, 43, 'sample', {...ink, font: 'mono'}));
  g.text(row.paper!.source, 1588, 674, 26, 'source', {align: 'right', color: P.bg, font: 'math'});
  return [g.pose];
}
