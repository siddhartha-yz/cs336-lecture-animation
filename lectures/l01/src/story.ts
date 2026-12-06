import {Clock,Stage,clamp,ease,mix,type Camera,type Mark,type Pose} from './stage';
import {PALETTE as P} from './theme/palette';
import {rows,FPS,W,H,type Shot} from './timeline';
import {pictureFrames} from './edits.mjs';
import {paintFormat} from './format';
import {coldOpen} from './scenes/cold-open';
import {mapping} from './scenes/token-atom';
import {unicodeLimit,utfTradeoff} from './scenes/character-desk';
import {balance} from './scenes/balance';
import {bpeIdea,bpeTrace} from './scenes/merge-bench';
import {byteDictionary} from './scenes/byte-dictionary';

import {encodeQuestion,encodeRank,decodeBytes} from './scenes/encoding';
import {invalidUtf,errorsReplace} from './scenes/utf-gate';
import {regexWhy,regexSplit} from './scenes/precut';
import {specialTokens} from './scenes/special';
import {vocabTradeoff,vocabSurgery} from './scenes/vocabulary';

import {revisit,trailingSpace} from './scenes/return-bench';
import {glitchMystery,glitchCause} from './scenes/glitch';
import {closing} from './scenes/closing';

import {paintAct1} from './acts/act1/scenes';
import {paintAct2} from './acts/act2/scenes';
import {paintAct3} from './acts/act3/scenes';
import {paintAct4} from './acts/act4/scenes';
import {paintAct5} from './acts/act5/scenes';
import {paintAct6} from './acts/act6/scenes';
import {paintAct7} from './acts/act7/scenes';

const actPainters:Record<number,(g:Stage,b:Clock,row:Shot,table:Record<string,Shot>)=>Pose[]|null>={
  1:paintAct1,2:paintAct2,3:paintAct3,4:paintAct4,5:paintAct5,6:paintAct6,7:paintAct7,
};

const INTRA_DISSOLVE=18;
const SCENE_DISSOLVE=26;
const ACT_EDGE_FADE=28;

const cleanTables=new WeakMap<Record<string,Shot>,{table:Record<string,Shot>;list:Shot[];index:Map<string,number>}>();
function getCleanTableInfo(table:Record<string,Shot>){
  let cached=cleanTables.get(table);
  if(!cached){
    const entries=Object.entries(table).map(([k,s]):[string,Shot]=>[k,(s.black_head||s.black_tail)?{...s,black_head:0,black_tail:0}:s]);
    const cleanTable=Object.fromEntries(entries);
    const list=entries.map(([,s])=>s);
    const index=new Map<string,number>(list.map((s,i)=>[s.id,i]));
    cached={table:cleanTable,list,index};
    cleanTables.set(table,cached);
  }
  return cached;
}

function clonePose(p:Pose):Pose{
  return {
    iris:p.iris?{...p.iris}:undefined,
    camera:p.camera?{...p.camera,pivot:[...p.camera.pivot]}:undefined,
    marks:p.marks.map(m=>({...m}) as Mark),
  };
}

function camSig(c?:Camera):string{
  if(!c)return '0';
  return `${Math.round(c.scale*50)}_${Math.round(c.dx/12)}_${Math.round(c.dy/12)}`;
}

function baseMarkKey(m:Mark,cam?:Camera):string{
  const cs=camSig(cam);
  if(m.kind==='text')return `T:${cs}:${m.value}@${Math.round(m.x/18)},${Math.round(m.y/18)}`;
  if(m.kind==='tex')return `X:${cs}:${m.latex}@${Math.round(m.x/18)},${Math.round(m.y/18)}`;
  if(m.kind==='rect')return `R:${cs}:${m.material??''}:${m.fill??''}:${m.line??''}:${Math.round(m.box[0]/24)},${Math.round(m.box[1]/24)},${Math.round(m.box[2]/24)},${Math.round(m.box[3]/24)}`;
  if(m.kind==='line')return `L:${cs}:${m.color}:${Math.round(m.dots[0]/24)},${Math.round(m.dots[1]/24)},${Math.round(m.dots[2]/24)},${Math.round(m.dots[3]/24)}`;
  if(m.kind==='dot')return `D:${cs}:${m.color}:${Math.round(m.x/24)},${Math.round(m.y/24)},${Math.round(m.r/5)}`;
  if(m.kind==='path'){
    const p0=m.points[0],p1=m.points[m.points.length-1];
    return `P:${cs}:${m.color}:${m.points.length}:${Math.round(p0[0]/24)},${Math.round(p0[1]/24)}_${Math.round(p1[0]/24)},${Math.round(p1[1]/24)}`;
  }
  if(m.kind==='plate')return `I:${cs}:${m.id}:${Math.round(m.box[0]/24)},${Math.round(m.box[1]/24)}`;
  return `A:${cs}:${m.color}:${Math.round(m.x/24)},${Math.round(m.y/24)},${Math.round(m.r/5)}`;
}

function crossDissolvePoses(before:Pose[],after:Pose[],u:number,allowCameraSettle:boolean):Pose[]{
  if(u<=0)return before.map(clonePose);
  if(u>=1)return after.map(clonePose);

  const beforeMap=new Map<string,number>();
  const beforeOcc=new Map<string,number>();
  for(const p of before){
    for(const m of p.marks){
      if(m.a<=0.005)continue;
      const bk=baseMarkKey(m,p.camera);
      const occ=(beforeOcc.get(bk)??0)+1;
      beforeOcc.set(bk,occ);
      beforeMap.set(`${bk}#${occ}`,m.a);
    }
  }

  const matchedKeys=new Set<string>();
  const afterOcc=new Map<string,number>();
  let sharedAnchors=0;
  const inPoses:Pose[]=after.map(p=>{
    const marks:Mark[]=[];
    for(const orig of p.marks){
      if(orig.a<=0.005)continue;
      const m={...orig} as Mark;
      const bk=baseMarkKey(m,p.camera);
      const occ=(afterOcc.get(bk)??0)+1;
      afterOcc.set(bk,occ);
      const k=`${bk}#${occ}`;
      const bA=beforeMap.get(k);
      if(bA!==undefined){
        matchedKeys.add(k);
        if((m.kind==='text'||m.kind==='tex')&&bA>0.4&&m.a>0.4)sharedAnchors++;
        m.a=clamp(mix(bA,m.a,u));
      }else{
        m.a=clamp(m.a*u);
      }
      if(m.a>0.004)marks.push(m);
    }
    return {
      iris:p.iris?{...p.iris}:undefined,
      camera:p.camera?{...p.camera,pivot:[...p.camera.pivot]}:undefined,
      marks,
    };
  });

  const outPoses:Pose[]=[];
  const outOcc=new Map<string,number>();
  const settleCam=allowCameraSettle&&sharedAnchors===0;
  for(const p of before){
    const marks:Mark[]=[];
    for(const orig of p.marks){
      if(orig.a<=0.005)continue;
      const bk=baseMarkKey(orig,p.camera);
      const occ=(outOcc.get(bk)??0)+1;
      outOcc.set(bk,occ);
      const k=`${bk}#${occ}`;
      if(matchedKeys.has(k))continue;
      const a=clamp(orig.a*(1-u));
      if(a>0.004)marks.push({...orig,a} as Mark);
    }
    if(marks.length){
      outPoses.push({
        iris:p.iris?{...p.iris}:undefined,
        camera:p.camera
          ?{...p.camera,pivot:[...p.camera.pivot]}
          :settleCam?{scale:mix(1,0.986,u),dx:0,dy:0,pivot:[960,450]}:undefined,
        marks,
      });
    }
  }

  if(settleCam){
    for(const p of inPoses){
      if(!p.camera)p.camera={scale:mix(0.988,1,u),dx:0,dy:0,pivot:[960,450]};
    }
  }
  return [...outPoses,...inPoses.filter(p=>p.marks.length>0)];
}

function scalePoses(poses:Pose[],factor:number,settleScale?:number):Pose[]{
  const f=clamp(factor);
  if(f<=0.003)return [];
  const out:Pose[]=[];
  for(const p of poses){
    const marks=p.marks
      .map(m=>({...m,a:clamp(m.a*f)}) as Mark)
      .filter(m=>m.a>0.004);
    if(!marks.length)continue;
    out.push({
      iris:p.iris?{...p.iris}:undefined,
      camera:p.camera
        ?{...p.camera,pivot:[...p.camera.pivot]}
        :settleScale!==undefined?{scale:settleScale,dx:0,dy:0,pivot:[960,450]}:undefined,
      marks,
    });
  }
  return out;
}

const rawActCache=new Map<string,Pose[]>();
function evalRawAct(
  cleanRow:Shot,
  sceneFrame:number,
  cleanTable:Record<string,Shot>,
  bilingual:boolean,
  actNum:number,
  cacheResult=false,
):Pose[]{
  const f=Math.max(0,Math.min(sceneFrame,cleanRow.frames-1));
  const key=cacheResult?`${actNum}:${bilingual?1:0}:${cleanRow.id}:${f}`:'';
  if(cacheResult){
    const hit=rawActCache.get(key);
    if(hit)return hit;
  }
  const g=new Stage(bilingual),b=new Clock(cleanRow,f);
  const custom=actPainters[actNum](g,b,cleanRow,cleanTable);
  const poses=custom??[g.pose];
  // Strip any premature countdown timer arcs while the narrator is still speaking.
  const cleaned:Pose[]=poses.map(p=>({
    iris:p.iris?{...p.iris}:undefined,
    camera:p.camera?{...p.camera,pivot:[p.camera.pivot[0],p.camera.pivot[1]]}:undefined,
    marks:p.marks.filter(m=>!(m.kind==='arc'&&m.timer)).map(m=>({...m}) as Mark),
  }));
  if(cacheResult){
    if(rawActCache.size>=512)rawActCache.clear();
    rawActCache.set(key,cleaned);
  }
  return cleaned;
}

const switchCache=new Map<string,number[]>();
export function setPrecomputedSwitches(actNum:number,bilingual:boolean,sceneId:string,frames:number,switches:number[]){
  switchCache.set(`${actNum}:${bilingual?1:0}:${sceneId}:${frames}`,switches);
}
export function getHardSwitchesForScene(
  cleanRow:Shot,
  cleanTable:Record<string,Shot>,
  bilingual:boolean,
  actNum:number,
):number[]{
  return getHardSwitches(cleanRow,cleanTable,bilingual,actNum);
}
function poseStats(poses:Pose[]){
  let sumA=0;
  const texts=new Set<string>();
  for(const p of poses){
    for(const m of p.marks){
      if(m.a<=0.02)continue;
      sumA+=m.a;
      if(m.kind==='text'&&m.a>=0.45)texts.add(`${m.value}@${Math.round(m.x/24)},${Math.round(m.y/24)}`);
      else if(m.kind==='tex'&&m.a>=0.45)texts.add(`X:${m.latex}@${Math.round(m.x/24)},${Math.round(m.y/24)}`);
    }
  }
  return {sumA,texts};
}

function isHardStep(aPoses:Pose[],bPoses:Pose[]):boolean{
  const a=poseStats(aPoses),b=poseStats(bPoses);
  if(Math.abs(b.sumA-a.sumA)>=9.0)return true;
  let lost=0,gained=0;
  for(const t of a.texts)if(!b.texts.has(t))lost++;
  for(const t of b.texts)if(!a.texts.has(t))gained++;
  return lost>=3||gained>=3;
}

function getHardSwitches(
  cleanRow:Shot,
  cleanTable:Record<string,Shot>,
  bilingual:boolean,
  actNum:number,
):number[]{
  const pre=(cleanRow as Shot&{hardSwitches?:number[]}).hardSwitches;
  if(Array.isArray(pre))return pre;
  const cacheKey=`${actNum}:${bilingual?1:0}:${cleanRow.id}:${cleanRow.frames}`;
  const hit=switchCache.get(cacheKey);
  if(hit)return hit;

  const switches:number[]=[];
  const lo=14,hi=cleanRow.frames-14;
  if(hi>lo){
    let prevCoarse=evalRawAct(cleanRow,lo-1,cleanTable,bilingual,actNum);
    for(let f=lo+3;f<=hi;f+=4){
      const curCoarse=evalRawAct(cleanRow,f,cleanTable,bilingual,actNum);
      if(isHardStep(prevCoarse,curCoarse)){
        let subPrev=prevCoarse;
        for(let k=f-3;k<=f;k++){
          const subCur=k===f?curCoarse:evalRawAct(cleanRow,k,cleanTable,bilingual,actNum);
          if(isHardStep(subPrev,subCur)){
            if(!switches.length||k-switches[switches.length-1]>=INTRA_DISSOLVE+4){
              switches.push(k);
            }
          }
          subPrev=subCur;
        }
      }
      prevCoarse=curCoarse;
    }
  }
  switchCache.set(cacheKey,switches);
  return switches;
}

function evalSmoothScene(
  cleanRow:Shot,
  sceneFrame:number,
  cleanTable:Record<string,Shot>,
  bilingual:boolean,
  actNum:number,
  cacheLeaf=false,
):Pose[]{
  const f=Math.max(0,Math.min(sceneFrame,cleanRow.frames-1));
  const switches=getHardSwitches(cleanRow,cleanTable,bilingual,actNum);
  for(let i=switches.length-1;i>=0;i--){
    const k=switches[i];
    if(f>=k&&f<k+INTRA_DISSOLVE){
      const u=ease((f-k+1)/INTRA_DISSOLVE);
      const before=evalRawAct(cleanRow,k-1,cleanTable,bilingual,actNum,true);
      const after=evalRawAct(cleanRow,f,cleanTable,bilingual,actNum);
      return crossDissolvePoses(before,after,u,false);
    }
  }
  return evalRawAct(cleanRow,f,cleanTable,bilingual,actNum,cacheLeaf);
}

function posesForFullAct(
  row:Shot,
  rawFrame:number,
  table:Record<string,Shot>,
  bilingual:boolean,
  actNum:number,
):Pose[]{
  const {table:cleanTable,list:sceneList,index:sceneIndex}=getCleanTableInfo(table);
  const cleanRow=cleanTable[row.id]??row;
  const idx=sceneIndex.get(row.id)??-1;
  const total=pictureFrames(row);
  const hold=row.holdFrames??0;

  let poses:Pose[];
  if(row.kind==='question'&&hold>0&&rawFrame>=row.frames){
    // Post-question silent contemplation window: hold completed diagram steady
    // and draw the 3B1B golden pause-and-ponder countdown ring AFTER the question.
    poses=evalSmoothScene(cleanRow,cleanRow.frames-1,cleanTable,bilingual,actNum,true);
    const hf=rawFrame-row.frames;
    const ringIn=ease((hf-4)/12);
    const ringOut=1-ease((hf-(hold-20))/14);
    const ra=clamp(ringIn*ringOut);
    if(ra>0.01){
      const progress=clamp((hf-6)/Math.max(1,hold-26));
      const ringPose:Pose={
        marks:[
          {kind:'arc',x:960,y:836,r:28,t:1,color:P.axis,st:1.6,a:ra*0.75,timer:false},
          {kind:'arc',x:960,y:836,r:28,t:Math.max(0.01,progress),color:P.gold,st:4.0,a:ra,timer:true},
        ],
      };
      poses=[...poses,ringPose];
    }
  }else{
    const sceneF=Math.min(rawFrame,cleanRow.frames-1);
    if(idx>0&&rawFrame<SCENE_DISSOLVE){
      const prev=sceneList[idx-1];
      const prevEnd=evalSmoothScene(prev,prev.frames-1,cleanTable,bilingual,actNum,true);
      const currNow=evalSmoothScene(cleanRow,sceneF,cleanTable,bilingual,actNum);
      const u=ease((rawFrame+1)/SCENE_DISSOLVE);
      poses=crossDissolvePoses(prevEnd,currNow,u,true);
    }else{
      poses=evalSmoothScene(cleanRow,sceneF,cleanTable,bilingual,actNum);
    }
  }

  // Smooth Act-opening and Act-closing breaths across the 7-Act master film.
  if(idx===0&&rawFrame<ACT_EDGE_FADE){
    const u=ease((rawFrame+1)/ACT_EDGE_FADE);
    poses=scalePoses(poses,u,mix(0.988,1,u));
  }
  if(idx===sceneList.length-1&&row.id!=='closing_end'&&rawFrame>=total-ACT_EDGE_FADE){
    const u=ease((total-rawFrame)/ACT_EDGE_FADE);
    poses=scalePoses(poses,u,mix(0.988,1,u));
  }
  return poses;
}

export function posesFor(row:Shot,frame:number,table=rows,bilingual=true,actNum?:number):Pose[]{
  if(actNum&&actPainters[actNum]){
    return posesForFullAct(row,frame,table,bilingual,actNum);
  }
  const g=new Stage(bilingual),b=new Clock(row,frame);
  if(b.black)return [];
  if(row.kind==='op'){
    const title=row.cues.title;
    if(frame<title){
      const prev=table[row.handoff!.from];
      balance(g,new Clock(prev,prev.frames-1),1-ease((frame-(title-19))/19));
    }
    paintFormat(g,b);
    const out=[g.pose],next=row.opens_into!;
    const p=ease((frame-(row.frames-.46*FPS))/(.40*FPS));
    if(p){
      const [x,y]=next.origin,radius=p*(Math.hypot(Math.max(x,W-x),Math.max(y,H-y))+2);
      for(const pose of posesFor(table[next.id],0,table,bilingual,actNum))out.push({...pose,iris:{x,y,radius}});
    }
    return out;
  }
  switch(row.id){
    case 'cold_open': coldOpen(g,b); break;
    case 'token_atom': mapping(g,b); break;
    case 'unicode_limit': unicodeLimit(g,b); break;
    case 'utf8_tradeoff': utfTradeoff(g,b); break;
    case 'core_question': balance(g,b); break;
    case 'bpe_idea': bpeIdea(g,b); break;
    case 'bpe_trace': bpeTrace(g,b); break;
    case 'bpe_to_bytes': byteDictionary(g,b); break;
    case 'encode_order_q': encodeQuestion(g,b); break;
    case 'encode_min_rank': encodeRank(g,b); break;
    case 'decode_bytes': decodeBytes(g,b); break;
    case 'invalid_utf8': invalidUtf(g,b); break;
    case 'errors_replace': errorsReplace(g,b); break;
    case 'regex_why': regexWhy(g,b); break;
    case 'regex_split': regexSplit(g,b); break;
    case 'special_tokens': specialTokens(g,b); break;
    case 'vocab_tradeoff': vocabTradeoff(g,b); break;
    case 'vocab_surgery': vocabSurgery(g,b,table.vocab_tradeoff); break;
    case 'revisit_loop': revisit(g,b); break;
    case 'trailing_space_bug': trailingSpace(g,b); break;
    case 'glitch_token_mystery': glitchMystery(g,b); break;
    case 'glitch_token_cause': glitchCause(g,b); break;
    case 'closing_end': closing(g,b); break;
    default:throw Error('Missing scene: '+row.id);
  }
  return [g.pose];
}
