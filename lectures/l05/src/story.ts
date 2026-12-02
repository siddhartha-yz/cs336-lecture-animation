import {Clock,Stage,clamp,ease,mix,type ActPainter,type Camera,type Mark,type Pose} from './stage';
import {PALETTE as P} from './theme/palette';
import {rows,type Shot} from './timeline';
import {pictureFrames} from './edits.mjs';
import {paintAct1} from './acts/act1/scenes';
import {paintAct2} from './acts/act2/scenes';
import {paintAct3} from './acts/act3/scenes';
import {paintAct4} from './acts/act4/scenes';
import {paintAct5} from './acts/act5/scenes';
import {paintAct6} from './acts/act6/scenes';
import {paintAct7} from './acts/act7/scenes';

const actPainters:Record<number,ActPainter>={
  1:paintAct1,2:paintAct2,3:paintAct3,4:paintAct4,5:paintAct5,6:paintAct6,7:paintAct7,
};

// The opening title occupies the first narrated shot, never extra master frames.
const chapters: Record<number, [title: string, subtitle: string]> = {
  1: ["告别主频崇拜：CPU 延迟架构 vs GPU 吞吐哲学", "From Clock Speed to Throughput: CPU vs GPU Silicon"],
  2: ["SIMT 执行模型：线程、32 线程束、分支发散与张量核", "SIMT Execution: Threads, 32-Thread Warps, Divergence & Tensor Cores"],
  3: ["低精度硬件与块级微缩放：为什么算力翻倍离不开数值重设计", "Low-Precision Silicon & Microscaling Quantization"],
  4: ["内存金字塔与访存铁律：带宽墙、合并访存与存储体冲突", "Memory Hierarchy, Coalescing & Bank Conflicts"],
  5: ["算子融合与 torch.compile：消灭无意义的 HBM 往返", "Operator Fusion & Compilation: Eliminating HBM Round-Trips"],
  6: ["分块矩阵乘法与波量化悬崖：榨干片上 SRAM 与 108 个 SM", "Tiled Matrix Multiplication & The Wave Quantization Cliff"],
  7: ["FlashAttention 全解：在线 Softmax 递推与分块注意力革命", "FlashAttention Inside Out: Online Softmax & IO-Aware Tiling"],
};
function chapterPose(actNo: number, b: Clock): Pose {
  const [title, subtitle] = chapters[actNo];
  const [name, detail] = title.split('：');
  const g = new Stage(true);
  const left = {align: 'left', rise: b.intro(.45)} as const;
  const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][actNo - 1];
  g.text('CS336   /   ACT ' + roman, 274, 238, 32, 'format', {...left, color: P.gold, font: 'math'});
  g.text(name, 270, 372, 74, 'format', left);
  g.text(detail, 274, 508, 50, 'format', left);
  g.text(subtitle, 276, 641, 38, 'format', {...left, color: P.lightCyan, font: 'math'});
  return g.pose;
}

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
        if(m.kind==='text'&&bA>0.4&&m.a>0.4)sharedAnchors++;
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
  const chapterOut=cleanRow.cues.chapterOut;
  const paintScene=()=>actPainters[actNum](g,b,cleanRow,cleanTable)??[g.pose];
  const poses=chapterOut===undefined||f>=chapterOut ? paintScene()
    : f<chapterOut-SCENE_DISSOLVE ? [chapterPose(actNum,b)]
    : crossDissolvePoses([chapterPose(actNum,b)],paintScene(),ease((f-chapterOut+SCENE_DISSOLVE)/SCENE_DISSOLVE),false);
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
  if(row.kind==='question'&&rawFrame>=row.frames&&rawFrame<total){
    // Post-question silent contemplation window: hold completed diagram steady
    // and draw the 3B1B golden pause-and-ponder countdown ring AFTER the question.
    poses=evalSmoothScene(cleanRow,cleanRow.frames-1,cleanTable,bilingual,actNum,true);
    const hf=rawFrame-row.frames;
    const ra=Math.min(1,(hf+1)/12,(hold-hf)/12);
    const ringPose:Pose={
      marks:[
        {kind:'arc',x:960,y:836,r:28,t:1,color:P.axis,st:1.6,a:ra*0.75,timer:false},
        {kind:'arc',x:960,y:836,r:28,t:(hf+1)/hold,color:P.gold,st:4,a:ra,timer:true},
      ],
    };
    poses=[...poses,ringPose];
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
  if(idx===sceneList.length-1&&!(actNum===7&&idx===sceneList.length-1)&&rawFrame>=total-ACT_EDGE_FADE){
    const u=ease((total-rawFrame)/ACT_EDGE_FADE);
    poses=scalePoses(poses,u,mix(0.988,1,u));
  }
  return poses;
}

export function posesFor(row:Shot,frame:number,table=rows,bilingual=true,actNum?:number):Pose[]{
  const resolvedAct=actNum??1;
  return posesForFullAct(row,frame,table,bilingual,resolvedAct);
}
