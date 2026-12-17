import {ease} from './stage';
import type {Shot} from './timeline';

export function subtitleAt(row: Shot, f: number) {
  const last = row.captions.at(-1);
  const isQuestionTail = row.kind === 'question' && last && f >= last[0] && f < row.frames+(row.holdFrames??0);
  const cap = isQuestionTail ? last : row.captions.find(([a,b]) => a <= f && f < b);
  if (!cap) return;
  return {text:cap[2], opacity:Math.min(ease((f-cap[0]+1)/7), isQuestionTail ? 1 : ease((cap[1]-f)/7))};
}
