import raw from './data/cut.json';
import {forPlayback, pictureFrames} from './edits.mjs';

export const W=1920, H=1080, FPS=60, ART_BOTTOM=890;
export type Caption=[from:number, to:number, text:string];
export type Hold={kind:'prediction'|'blind'; start:number; frames:number};
export type Shot={
  id:string; kind:'prose'|'number'|'reveal'|'question'; frames:number; holdFrames?:number; withHolds?:boolean;
  title:string; captions:Caption[]; cues:Record<string,number>; stableFrames:number[];
  beats?:{cue:string; wordFrame:number; kind:'highlight'|'number'}[];
  paper?:{source:string; ref:string}; black_head?:number; black_tail?:number; hold?:Hold;
};
export type PlateMedia={file:string;pixels:[number,number];kind:'raster'|'vector';source:string};
export type Cut={
  title:string; lecture:number; act?:number; fps:60; format:'master'; audioTag:string; plates?:Record<string,PlateMedia>; scenes:Shot[];
};
export const cut:Cut=forPlayback(raw as unknown as Cut);
export const rows:Record<string,Shot>=Object.fromEntries(cut.scenes.map(s=>[s.id,s]));
export const starts:Record<string,number>={};
let offset=0;
for(const s of cut.scenes){starts[s.id]=offset; offset+=pictureFrames(s);}
export const durationInFrames=offset;
export const captionAt=(s:Shot,f:number)=>s.captions.find(([a,b])=>a<=f&&f<b)?.[2];
