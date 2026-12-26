import {type Cut,type ScenePainter,Clock} from '../../studio/core';
import data from './timeline.json';
import {paint as first} from './part12';
import {paint as second} from './part34';
import {paint as third} from './part56';
export const actCuts=data as unknown as Cut[];
const offsets:Record<string,number>={};
for (const c of data) for (const s of c.scenes) offsets[s.id]=s.startFrame+1320;
export const actPainters:Record<number,ScenePainter>={};
for(const [i,paint] of [first,first,second,second,third,third].entries()){
 actPainters[i+1]=(g,b,row)=>paint(g,new Clock({...row,frames:row.frames+offsets[row.id]},b.frame+offsets[row.id]),row.id);
}
