import {type Cut,type ScenePainter,Clock} from '../../studio/core';
import data from './timeline.json';
import {paint as first} from './part12';
import {paint as second} from './part34';
import {paint as third} from './part56';
export const actCuts=data as unknown as Cut[];
const offsets:Record<string,number>={};
for (const c of data) for (const s of c.scenes) offsets[s.id]=s.startFrame+1260;
export const actPainters:Record<number,ScenePainter>={};
for(const [i,paint] of [first,first,second,second,third,third].entries()){
 actPainters[i+1]=(g,b,row)=>paint(g,new Clock({...row,frames:row.frames+offsets[row.id]},b.frame+offsets[row.id]),row.id);
}

// Chapter markers do not stop a continuous classroom recording. Use one
// sequence, with ordinary shared-mark dissolves, and fade only at film ends.
import {createStoryRuntime} from '../../studio/core';
export function continuous() {
  const sequence={...actCuts[0],scenes:actCuts.flatMap(c=>c.scenes)};
  const owner=Object.fromEntries(actCuts.flatMap(c=>c.scenes.map(s=>[s.id,c.act])));
  const dispatch:ScenePainter=(g,b,row,table)=>actPainters[owner[row.id]](g,b,row,table);
  const runtime=createStoryRuntime([sequence],{1:dispatch});
  return (row:Cut['scenes'][number],f:number)=>runtime.posesFor(row,f,runtime.actRows[0],true,1);
}
