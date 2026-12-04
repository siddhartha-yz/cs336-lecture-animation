import cut1 from './act1/cut.json';
import cut2 from './act2/cut.json';
import cut3 from './act3/cut.json';
import cut4 from './act4/cut.json';
import cut5 from './act5/cut.json';
import cut6 from './act6/cut.json';
import cut7 from './act7/cut.json';
import {paintAct1} from './act1';
import {paintAct2} from './act2';
import {paintAct3} from './act3';
import {paintAct4} from './act4';
import {paintAct5} from './act5';
import {paintAct6} from './act6';
import {paintAct7} from './act7';
import {forPlayback} from '../edits.mjs';
import type {Cut,Shot} from '../timeline';
import type {Clock,Stage,Pose} from '../stage';

export type Table=Record<string,Shot>;
export type Painter=(g:Stage,b:Clock,row:Shot,table:Table)=>void|Pose[];
export const actPainters:Record<number,Painter>={1:paintAct1,2:paintAct2,3:paintAct3,4:paintAct4,5:paintAct5,6:paintAct6,7:paintAct7};
export const actCuts=[cut1,cut2,cut3,cut4,cut5,cut6,cut7] as unknown as Cut[];
export const asTable=(scenes:Shot[]):Table=>Object.fromEntries(scenes.map(s=>[s.id,s]));
export const acts=actCuts.map(c=>{
  const locked:Cut=forPlayback(c),study:Cut=forPlayback(c,true);
  return {act:c.act!,cut:locked,table:asTable(locked.scenes),studyCut:study,studyTable:asTable(study.scenes)};
});
export const byId=new Map(acts.flatMap(a=>a.cut.scenes.map(s=>[s.id,a] as const)));
