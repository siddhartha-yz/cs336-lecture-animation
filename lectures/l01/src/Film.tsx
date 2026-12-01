import {AbsoluteFill,Composition,Folder,Series,getStaticFiles,staticFile,useCurrentFrame,useVideoConfig,
  cancelRender,continueRender,delayRender} from 'remotion';
import {Audio} from '@remotion/media';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {loadAssets,paint} from './draw';
import {compositionId} from './composition-id.mjs';
import {ease} from './stage';
import {posesFor} from './story';
import {PALETTE} from './theme/palette';
import {captionAt,cut,durationInFrames,FPS,H,rows,type Shot,W} from './timeline';

import archiveRaw from './data/zh-review.json';
import {editFrames,historical,pictureFrames,selectEdit} from './edits.mjs';
import pilotRaw from './data/pilot.json';
import act1Raw from './acts/act1/cut.json';
import act2Raw from './acts/act2/cut.json';
import act3Raw from './acts/act3/cut.json';
import act4Raw from './acts/act4/cut.json';
import act5Raw from './acts/act5/cut.json';
import act6Raw from './acts/act6/cut.json';
import act7Raw from './acts/act7/cut.json';
import type {Cut} from './timeline';

const pilot=pilotRaw as unknown as Cut;
const pilotRows=Object.fromEntries(pilot.scenes.map(s=>[s.id,s]));
const archive=archiveRaw as unknown as Cut;
const archiveRows=Object.fromEntries(archive.scenes.map(s=>[s.id,s]));
const fullActs:Record<number,Cut>={
  1:act1Raw as unknown as Cut,
  2:act2Raw as unknown as Cut,
  3:act3Raw as unknown as Cut,
  4:act4Raw as unknown as Cut,
  5:act5Raw as unknown as Cut,
  6:act6Raw as unknown as Cut,
  7:act7Raw as unknown as Cut,
};
const fullActRows:Record<number,Record<string,Shot>>=Object.fromEntries(
  Object.entries(fullActs).map(([k,c])=>[Number(k),Object.fromEntries(c.scenes.map(s=>[s.id,s]))])
);

type ClockName='english'|'archive'|'pilot'|'fullAct';
const tables={english:rows,archive:archiveRows,pilot:pilotRows};
type ShotProps={id:string;showCaps:boolean;clock?:ClockName;actNum?:number};
function ShotCanvas({id,showCaps,clock='english',actNum}:ShotProps){
  const activeTable=clock==='fullAct'&&actNum?fullActRows[actNum]:tables[clock==='fullAct'?'english':clock];
  const f=useCurrentFrame(),{width,height}=useVideoConfig(),row:Shot=activeTable[id];
  const can=useRef<HTMLCanvasElement>(null),done=useRef(false);
  const [handle]=useState(()=>delayRender('Loading video assets: '+id));
  const [loaded,setLoaded]=useState(false);
  useEffect(()=>{
    let live=true;
    loadAssets().then(()=>{if(live)setLoaded(true);},cancelRender);
    return ()=>{live=false;if(!done.current){continueRender(handle);done.current=true;}};
  },[handle]);
  useLayoutEffect(()=>{
    if(!loaded||!can.current)return;
    try{
      const ctx=can.current.getContext('2d');
      if(!ctx)throw Error('Canvas 2D is required for '+id);
      const bilingual=clock==='english'||clock==='fullAct';
      const maxFrame=clock==='fullAct'?pictureFrames(row)-1:row.frames-1;
      paint(ctx,posesFor(row,Math.max(0,Math.min(f,maxFrame)),activeTable,bilingual,actNum),width,height);
      if(!done.current){continueRender(handle);done.current=true;}
    }catch(e){cancelRender(e instanceof Error?e:Error(String(e)));}
  },[f,id,row,height,width,handle,loaded,clock,actNum,activeTable]);
  let sub:string|false|undefined=false,subOpacity=1;
  if(showCaps){
    if(clock==='fullAct'){
      const isQHold=row.kind==='question'&&(row.holdFrames??0)>0&&row.captions.length>0;
      const lastCap=isQHold?row.captions[row.captions.length-1]:undefined;
      const qEnd=row.frames+(row.holdFrames??0)-18;
      if(lastCap&&f>=lastCap[0]&&f<qEnd){
        sub=lastCap[2];
        subOpacity=Math.min(ease((f-lastCap[0]+1)/7),ease((qEnd-f)/14));
      }else{
        const hit=row.captions.find(([a,b])=>a<=f&&f<b);
        if(hit){
          sub=hit[2];
          subOpacity=Math.min(ease((f-hit[0]+1)/7),ease((hit[1]-f)/7));
        }
      }
    }else{
      sub=captionAt(row,f);
    }
  }
  const fontSize=(sub&&Array.from(sub).length>28?48:sub&&Array.from(sub).length>23?54:60)*width/W;
  return <AbsoluteFill style={{background:PALETTE.bg}}>
    <canvas width={width} height={height} ref={can}/>
    {loaded&&sub&&<AbsoluteFill style={{
      color:PALETTE.white,opacity:subOpacity,pointerEvents:'none',justifyContent:'end',alignItems:'center',paddingBottom:height*48/H,
    }}>
      <div style={{fontFamily:'Film Chinese, serif',fontSize,fontWeight:600,whiteSpace:'pre-wrap',
        textAlign:'center',maxWidth:'88%',lineHeight:1.24}}>{sub}</div>
    </AbsoluteFill>}
  </AbsoluteFill>;
}

const editIds={act1:'Act1','act2-3':'Act2-3',act4:'Act4',full:'Full'} as const;
type Edition=keyof typeof editIds;
const cuts=Object.fromEntries(Object.keys(editIds).map(k=>[k,selectEdit(historical(k)?archive:cut,k)])) as Record<Edition,Cut>;
type EditProps={edition?:Edition;showCaps:boolean;audioMode:'silent'|'mix'|'dialogue';legacy?:boolean;fullAct?:number};
function Edit({showCaps,audioMode,legacy=false,edition,fullAct}:EditProps){
  const edit=fullAct?fullActs[fullAct]:legacy?pilot:edition?cuts[edition]:cut;
  const name=`audio/${edit.audioTag}/${audioMode}.m4a`;
  if(audioMode!=='silent'&&!getStaticFiles().some(f=>f.name===name))throw Error('Missing audio input: public/'+name);
  return <AbsoluteFill style={{background:PALETTE.bg}}>
    <Series>{edit.scenes.map(s=><Series.Sequence key={s.id} name={s.title??s.id} durationInFrames={pictureFrames(s)} premountFor={FPS}>
      <ShotCanvas id={s.id} showCaps={showCaps} clock={fullAct?'fullAct':legacy?'pilot':historical(edition)?'archive':'english'} actNum={fullAct}/>
    </Series.Sequence>)}</Series>
    {audioMode!=='silent'&&<Audio src={staticFile(name)}/>}
  </AbsoluteFill>;
}

export function Root(){
  return <>
    <Composition id="Lecture" component={Edit} durationInFrames={durationInFrames}
      fps={FPS} width={W} height={H} defaultProps={{showCaps:true,audioMode:'silent'}}/>
    {(Object.keys(editIds) as Edition[]).map(edition=><Composition key={edition} id={editIds[edition]}
      component={Edit} durationInFrames={editFrames(cuts[edition])}
      fps={FPS} width={W} height={H} defaultProps={{edition,showCaps:true,audioMode:'silent'}}/>)}
    <Composition id="Pilot" component={Edit} durationInFrames={pilot.scenes.reduce((n,s)=>n+s.frames,0)}
      fps={FPS} width={W} height={H} defaultProps={{showCaps:true,audioMode:'silent',legacy:true}}/>
    <Folder name="FullActs">{[1,2,3,4,5,6,7].map(actNo=><Composition key={actNo} id={`FullAct${actNo}`}
      component={Edit} durationInFrames={editFrames(fullActs[actNo])}
      fps={FPS} width={W} height={H} defaultProps={{fullAct:actNo,showCaps:true,audioMode:'silent'}}/>)}</Folder>
    <Folder name="Shots">{cut.scenes.map(s=><Composition key={s.id} id={compositionId(s.id)} component={ShotCanvas}
      durationInFrames={pictureFrames(s)} fps={FPS} width={W} height={H} defaultProps={{id:s.id,showCaps:false}}/>)}</Folder>
    <Folder name="Archive">{archive.scenes.filter(s=>!rows[s.id]).map(s=><Composition key={s.id} id={compositionId(s.id)} component={ShotCanvas}
      durationInFrames={pictureFrames(s)} fps={FPS} width={W} height={H} defaultProps={{id:s.id,showCaps:false,clock:'archive'}}/>)}</Folder>
  </>;
}
