import {type Cut,type ScenePainter,Clock} from '../../studio/core';
import data from './timeline.json';
import {paint as first} from './part12';
import {paint as second} from './part34';
import {paint as third} from './part56';
export const actCuts=data as unknown as Cut[];
const offsets:Record<string,number>={};
for (const c of data) for (const s of c.scenes) offsets[s.id]=s.startFrame+3240;
export const actPainters:Record<number,ScenePainter>={};
for(const [i,paint] of [first,first,second,second,third,third].entries()){
 actPainters[i+1]=(g,b,row)=>paint(g,new Clock({...row,frames:row.frames+offsets[row.id]},b.frame+offsets[row.id]),row.id);
}

// Chapter markers do not stop a continuous classroom recording. Use one
// sequence, with ordinary shared-mark dissolves, and fade only at film ends.
import {createStoryRuntime,Stage,clamp,ease} from '../../studio/core';
export function continuous() {
  const sequence={...actCuts[0],scenes:actCuts.flatMap(c=>c.scenes)};
  const owner=Object.fromEntries(actCuts.flatMap(c=>c.scenes.map(s=>[s.id,c.act])));
  const dispatch:ScenePainter=(g,b,row,table)=>actPainters[owner[row.id]](g,b,row,table);
  const runtime=createStoryRuntime([sequence],{1:dispatch});
  const reflow=new Set(['a4_06_uniform','a5_10_height','a6_02_center','a6_03_distance','a6_06_compute','a6_08_nonnegative','a6_09_translate']);
  return (row:Cut['scenes'][number],f:number)=>{
    const table=runtime.actRows[0];
    if (row.id==='a1_10_precision' && f<26) {
      // A camera move is already in progress; do not superimpose its frozen start.
      const g=new Stage(true);
      dispatch(g,new Clock(row,f),row,table);
      return [g.pose];
    }
    const poses=runtime.posesFor(row,f,table,true,1);
    if (f<26 && reflow.has(row.id) && poses.length===2) {
      // Retire old lines top to bottom, before the corresponding replacement arrives.
      // The standard dissolve has already combined identical stationary marks.
      const u=(f+1)/26, weight=ease(u);
      for (const [i,pose] of poses.entries()) for(const m of pose.marks){
        if(m.kind!=='tex' && m.kind!=='text')continue;
        if(i===1 && m.a>weight+1e-6)continue;
        const at=.25+.5*clamp(m.y/890);
        const gain=i===0?ease(clamp((at-u)/.26)):ease(clamp((u-at+.03)/.26));
        const original=i===0?1-weight:weight;
        if(original>0)m.a*=gain/original;
      }
    }
    return poses;
  };
}
