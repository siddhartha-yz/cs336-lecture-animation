import {acts,actPainters,byId,type Table} from './acts';
import {detectHardSwitches} from './hard-cuts';
import {Clock,Stage,ease,type Pose} from './stage';
import {pictureFrames,postRollFrames} from './edits.mjs';
import type {Shot} from './timeline';

const JOIN=26, INTRA_DISSOLVE=18, ACT_EDGE=28;
type FrameSource=(f:number)=>Pose[];
type SceneState={raw:FrameSource; switches:number[]; last?:Pose[]};
const states=new WeakMap<Table,Map<string,SceneState>>();
const ordered=new WeakMap<Table,Shot[]>();

function state(row:Shot,table:Table,bilingual:boolean,act:number){
  let bank=states.get(table);
  if(!bank){bank=new Map(); states.set(table,bank);}
  const key=act+':'+bilingual+':'+row.id;
  const hit=bank.get(key); if(hit)return hit;
  const raw:FrameSource=f=>{
    const g=new Stage(bilingual), clock=new Clock(row,f);
    if(clock.black)return [];
    return actPainters[act](g,clock,row,table)??[g.pose];
  };
  // Never read authored/pre-filled "switches" from cut.json: audit the raw frames.
  const switches=detectHardSwitches(row.frames,raw,INTRA_DISSOLVE+4);
  const s:SceneState={raw,switches};bank.set(key,s);return s;
}

export function getHardSwitchesForScene(row:Shot,table:Table,bilingual:boolean,act:number){
  return state(row,table,bilingual,act).switches;
}
const scale=(poses:Pose[],a:number):Pose[]=>a>=1?poses:a<=0?[]:
  poses.map(p=>({...p,marks:p.marks.map(m=>({...m,a:m.a*a}))}));

// Match identical geometry exactly, including its camera. A stationary label
// survives the join once; different labels take turns in the same text plane.
function dissolve(before:Pose[],after:Pose[],t:number):Pose[]{
  if(t<=0)return before;if(t>=1)return after;
  const incoming=after.map(p=>({...p,marks:p.marks.map(m=>({...m}))}));
  const key=(p:Pose,m:Pose['marks'][number])=>JSON.stringify([p.camera,p.iris,{...m,a:0}]);
  const same=new Map<string,Pose['marks']>();
  for(const p of incoming)for(const m of p.marks){
    const k=key(p,m),matches=same.get(k);
    if(matches)matches.push(m);else same.set(k,[m]);
  }
  const carried=new Set<Pose['marks'][number]>();
  const outgoing=before.map(p=>({...p,marks:p.marks.flatMap(m=>{
    const next=same.get(key(p,m))?.pop();
    if(next){next.a=m.a+(next.a-m.a)*t;carried.add(next);return [];}
    return [{...m,a:m.a*(m.kind==='text'?Math.max(0,1-2*t):1-t)}];
  })}));
  for(const p of incoming)for(const m of p.marks)if(!carried.has(m))m.a*=m.kind==='text'?Math.max(0,2*t-1):t;
  return [...outgoing,...incoming];
}
function picture(row:Shot,f:number,table:Table,bilingual:boolean,act:number):Pose[]{
  const s=state(row,table,bilingual,act),last=f===row.frames-1;
  if(last&&s.last)return s.last;
  let poses=s.raw(f);
  const change=s.switches.find(k=>f>=k&&f<k+INTRA_DISSOLVE);
  if(change!==undefined)poses=dissolve(s.raw(change-1),poses,ease((f-change+1)/INTRA_DISSOLVE));
  if(last)s.last=poses;
  return poses;
}

export function posesFor(row:Shot,frame:number,table?:Table,bilingual=true,actNo?:number):Pose[]{
  const act=actNo??byId.get(row.id)!.act;
  table??=acts[act-1].table;
  let list=ordered.get(table);
  if(!list){list=Object.values(table);ordered.set(table,list);}
  const idx=list.findIndex(s=>s.id===row.id),total=pictureFrames(row);
  const f=Math.max(0,Math.min(frame,total-1));
  let poses=picture(row,Math.min(f,row.frames-1),table,bilingual,act);
  if(idx>0&&f<JOIN){
    const prev=list[idx-1];
    poses=dissolve(picture(prev,prev.frames-1,table,bilingual,act),poses,ease(f/(JOIN-1)));
  }
  const hold=postRollFrames(row);
  if(row.kind==='question'&&hold&&f>=row.frames){
    const ring=new Stage();
    ring.countdown(f,{kind:'prediction',start:row.frames,frames:hold},836);
    const a=Math.min(1,(f-row.frames+1)/12,(total-f)/12);
    poses=[...poses,...scale([ring.pose],a)];
  }
  if(idx===0&&f<ACT_EDGE)poses=scale(poses,ease(f/(ACT_EDGE-1)));
  if(idx===list.length-1&&f>=total-ACT_EDGE)poses=scale(poses,ease((total-1-f)/(ACT_EDGE-1)));
  return poses;
}
