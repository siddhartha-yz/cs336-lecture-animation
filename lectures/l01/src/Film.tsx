import {AbsoluteFill,Composition,Folder,Series,getStaticFiles,staticFile,useCurrentFrame,useVideoConfig,
  cancelRender,continueRender,delayRender} from 'remotion';
import {Audio} from '@remotion/media';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {loadAssets,paint} from './draw';
import {compositionId} from './composition-id.mjs';
import {posesFor} from './story';
import {PALETTE} from './theme/palette';
import {captionAt,cut,durationInFrames,FPS,H,rows,type Shot,W} from './timeline';

import archiveRaw from './data/zh-review.json';
import {editFrames,historical,pictureFrames,selectEdit} from './edits.mjs';
import pilotRaw from './data/pilot.json';
import type {Cut} from './timeline';
const pilot=pilotRaw as unknown as Cut;
const pilotRows=Object.fromEntries(pilot.scenes.map(s=>[s.id,s]));
const archive=archiveRaw as unknown as Cut;
const archiveRows=Object.fromEntries(archive.scenes.map(s=>[s.id,s]));
type ClockName='english'|'archive'|'pilot';
const tables={english:rows,archive:archiveRows,pilot:pilotRows};
type ShotProps={id:string;showCaps:boolean;clock?:ClockName};
function ShotCanvas({id,showCaps,clock='english'}:ShotProps){
  const f=useCurrentFrame(),{width,height}=useVideoConfig(),row:Shot=tables[clock][id];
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
      paint(ctx,posesFor(row,Math.max(0,Math.min(f,row.frames-1)),tables[clock],clock==='english'),width,height);
      if(!done.current){continueRender(handle);done.current=true;}
    }catch(e){cancelRender(e instanceof Error?e:Error(String(e)));}
  },[f,id,row,height,width,handle,loaded,clock]);
  const sub=showCaps&&captionAt(row,f);
  return <AbsoluteFill style={{background:PALETTE.bg}}>
    <canvas width={width} height={height} ref={can}/>
    {loaded&&sub&&<AbsoluteFill style={{
      color:PALETTE.white,pointerEvents:'none',justifyContent:'end',alignItems:'center',paddingBottom:height*54/H,
    }}>
      <div style={{fontFamily:'Film Chinese, serif',fontSize:60*width/W,fontWeight:600,whiteSpace:'nowrap',
        textAlign:'center',maxWidth:'90%',lineHeight:1.25}}>{sub}</div>
    </AbsoluteFill>}
  </AbsoluteFill>;
}

const editIds={act1:'Act1','act2-3':'Act2-3',act4:'Act4',full:'Full'} as const;
type Edition=keyof typeof editIds;
const cuts=Object.fromEntries(Object.keys(editIds).map(k=>[k,selectEdit(historical(k)?archive:cut,k)])) as Record<Edition,Cut>;
type EditProps={edition?:Edition;showCaps:boolean;audioMode:'silent'|'mix'|'dialogue';legacy?:boolean};
function Edit({showCaps,audioMode,legacy=false,edition}:EditProps){
  const edit=legacy?pilot:edition?cuts[edition]:cut;
  const name=`audio/${edit.audioTag}/${audioMode}.m4a`;
  if(audioMode!=='silent'&&!getStaticFiles().some(f=>f.name===name))throw Error('Missing audio input: public/'+name);
  return <AbsoluteFill style={{background:PALETTE.bg}}>
    <Series>{edit.scenes.map(s=><Series.Sequence key={s.id} name={s.title??s.id} durationInFrames={pictureFrames(s)} premountFor={FPS}>
      <ShotCanvas id={s.id} showCaps={showCaps} clock={legacy?'pilot':historical(edition)?'archive':'english'}/>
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
    <Folder name="Shots">{cut.scenes.map(s=><Composition key={s.id} id={compositionId(s.id)} component={ShotCanvas}
      durationInFrames={pictureFrames(s)} fps={FPS} width={W} height={H} defaultProps={{id:s.id,showCaps:false}}/>)}</Folder>
    <Folder name="Archive">{archive.scenes.filter(s=>!rows[s.id]).map(s=><Composition key={s.id} id={compositionId(s.id)} component={ShotCanvas}
      durationInFrames={pictureFrames(s)} fps={FPS} width={W} height={H} defaultProps={{id:s.id,showCaps:false,clock:'archive'}}/>)}</Folder>
  </>;
}
