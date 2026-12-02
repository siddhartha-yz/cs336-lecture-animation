import {AbsoluteFill,Composition,Folder,Series,getStaticFiles,staticFile,useCurrentFrame,useVideoConfig,
  cancelRender,continueRender,delayRender} from 'remotion';
import {Audio} from '@remotion/media';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {loadAssets,paint} from './draw';
import {compositionId} from './composition-id.mjs';
import {ease} from './stage';
import {posesFor} from './story';
import {PALETTE} from './theme/palette';
import {FPS,H,W,type Cut,type Shot} from './timeline';
import {editFrames,pictureFrames} from './edits.mjs';
import act1Raw from './acts/act1/cut.json';
import act2Raw from './acts/act2/cut.json';
import act3Raw from './acts/act3/cut.json';
import act4Raw from './acts/act4/cut.json';
import act5Raw from './acts/act5/cut.json';
import act6Raw from './acts/act6/cut.json';
import act7Raw from './acts/act7/cut.json';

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
const allActEntries=Object.entries(fullActs).flatMap(([k,c])=>c.scenes.map(s=>({actNo:Number(k),shot:s})));

type ShotProps={id:string;showCaps:boolean;actNum:number};
function ShotCanvas({id,showCaps,actNum}:ShotProps){
  const activeTable=fullActRows[actNum];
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
      const maxFrame=pictureFrames(row)-1;
      paint(ctx,posesFor(row,Math.max(0,Math.min(f,maxFrame)),activeTable,true,actNum),width,height);
      if(!done.current){continueRender(handle);done.current=true;}
    }catch(e){cancelRender(e instanceof Error?e:Error(String(e)));}
  },[f,id,row,height,width,handle,loaded,actNum,activeTable]);
  let sub:string|false|undefined=false,subOpacity=1;
  if(showCaps){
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

type EditProps={showCaps:boolean;audioMode:'silent'|'mix'|'dialogue';fullAct:number};
function Edit({showCaps,audioMode,fullAct}:EditProps){
  const edit=fullActs[fullAct];
  const name=`audio/${edit.audioTag}/${audioMode}.m4a`;
  if(audioMode!=='silent'&&!getStaticFiles().some(f=>f.name===name))throw Error('Missing audio input: public/'+name);
  return <AbsoluteFill style={{background:PALETTE.bg}}>
    <Series>{edit.scenes.map(s=><Series.Sequence key={s.id} name={s.title??s.id} durationInFrames={pictureFrames(s)} premountFor={FPS}>
      <ShotCanvas id={s.id} showCaps={showCaps} actNum={fullAct}/>
    </Series.Sequence>)}</Series>
    {audioMode!=='silent'&&<Audio src={staticFile(name)}/>}
  </AbsoluteFill>;
}

export function Root(){
  return <>
    <Folder name="FullActs">{[1,2,3,4,5,6,7].map(actNo=><Composition key={actNo} id={`FullAct${actNo}`}
      component={Edit} durationInFrames={editFrames(fullActs[actNo])}
      fps={FPS} width={W} height={H} defaultProps={{fullAct:actNo,showCaps:true,audioMode:'silent'}}/>)}</Folder>
    <Folder name="Shots">{allActEntries.map(({actNo,shot})=><Composition key={shot.id} id={compositionId(shot.id)}
      component={ShotCanvas} durationInFrames={pictureFrames(shot)} fps={FPS} width={W} height={H}
      defaultProps={{id:shot.id,showCaps:false,actNum:actNo}}/>)}</Folder>
  </>;
}
