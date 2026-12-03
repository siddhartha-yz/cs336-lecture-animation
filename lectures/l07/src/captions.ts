import {ease} from './stage';
import {PALETTE as P} from './theme/palette';
import type {Shot} from './timeline';
import {pictureFrames,postRollFrames} from './edits.mjs';

// Spoken captions use half-open windows. Only the last question caption extends into the hold.
export function captionState(row: Shot, frame: number) {
  const last = row.captions.at(-1);
  const end = pictureFrames(row);
  if (row.kind === 'question' && postRollFrames(row) && last) {
    const start = last[1] === row.frames ? last[0] : row.frames;
    if (start <= frame && frame < end) {
      return {text: last[2], opacity: Math.min(ease((frame - start + 1) / 7), ease((end - frame) / 14))};
    }
  }
  const hit = row.captions.find(([a, b]) => a <= frame && frame < b);
  if (hit) return {text: hit[2], opacity: Math.min(ease((frame - hit[0] + 1) / 7), ease((hit[1] - frame) / 7))};
}

// The caption already has a typeset line break in the cut. The browser and
// the host draw exactly the same single line in the subtitle-safe band.
export const CAPTION_FONT='600 58px "Film Chinese", serif';
export function paintCaption(ctx:CanvasRenderingContext2D,row:Shot,f:number,width:number,height:number){
  const cap=captionState(row,f); if(!cap)return;
  ctx.save();
  ctx.setTransform(width/1920,0,0,height/1080,0,0);
  ctx.font=CAPTION_FONT; ctx.fillStyle=P.white; ctx.globalAlpha=cap.opacity;
  ctx.textAlign='center';ctx.textBaseline='alphabetic';
  ctx.fillText(cap.text,960,1012);
  ctx.restore();
}
