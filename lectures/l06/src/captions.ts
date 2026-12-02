import {ease} from './stage';
import type {Shot} from './timeline';

// Spoken captions use half-open windows. Only the last question caption extends into the hold.
export function captionState(row: Shot, frame: number) {
  const last = row.captions.at(-1);
  const end = row.frames + (row.holdFrames ?? 0);
  if (row.kind === 'question' && last) {
    const start = last[1] === row.frames ? last[0] : row.frames;
    if (start <= frame && frame < end) {
      return {text: last[2], opacity: Math.min(ease((frame - start + 1) / 7), ease((end - frame) / 14))};
    }
  }
  const hit = row.captions.find(([a, b]) => a <= frame && frame < b);
  if (hit) return {text: hit[2], opacity: Math.min(ease((frame - hit[0] + 1) / 7), ease((hit[1] - frame) / 7))};
}
