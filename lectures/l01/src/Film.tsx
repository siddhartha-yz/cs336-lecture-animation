import {AbsoluteFill,Composition,Folder,Series,getStaticFiles,staticFile,useCurrentFrame,useVideoConfig,
  cancelRender,continueRender,delayRender} from 'remotion';
import {Audio} from '@remotion/media';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {loadAssets,paint} from './draw';
import {compositionId} from './composition-id.mjs';
import {posesFor} from './story';
import {PALETTE} from './theme/palette';
import {captionAt,cut,durationInFrames,FPS,H,rows,type Shot,W} from './timeline';

import {selectEdit} from './edits.mjs';
import pilotRaw from './data/pilot.json';
import type {Cut} from './timeline';
const pilot=pilotRaw as unknown as Cut;
const pilotRows=Object.fromEntries(pilot.scenes.map(s=>[s.id,s]));
type ShotProps={id:string;showCaps:boolean;legacy?:boolean};
function ShotCanvas({id,showCaps,legacy=false}:ShotProps){
  const f=useCurrentFrame(),{width,height}=useVideoConfig(),row:Shot=(legacy?pilotRows:rows)[id];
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
      paint(ctx,posesFor(row,Math.max(0,Math.min(f,row.frames-1))),width,height);
      if(!done.current){continueRender(handle);done.current=true;}
    }catch(e){cancelRender(e instanceof Error?e:Error(String(e)));}
  },[f,id,row,height,width,handle,loaded]);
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

type Edition='act1'|'act2-3';
const cuts:Record<Edition,Cut>={act1:selectEdit(cut,'act1'),'act2-3':selectEdit(cut,'act2-3')};
type EditProps={edition?:Edition;showCaps:boolean;audioMode:'silent'|'mix'|'dialogue';legacy?:boolean};
function Edit({showCaps,audioMode,legacy=false,edition}:EditProps){
  const edit=legacy?pilot:edition?cuts[edition]:cut;
  const name=`audio/${edit.audioTag}/${audioMode}.m4a`;
  if(audioMode!=='silent'&&!getStaticFiles().some(f=>f.name===name))throw Error('Missing audio input: public/'+name);
  return <AbsoluteFill style={{background:PALETTE.bg}}>
    <Series>{edit.scenes.map(s=><Series.Sequence key={s.id} name={s.title??s.id} durationInFrames={s.frames} premountFor={FPS}>
      <ShotCanvas id={s.id} showCaps={showCaps} legacy={legacy}/>
    </Series.Sequence>)}</Series>
    {audioMode!=='silent'&&<Audio src={staticFile(name)}/>}
  </AbsoluteFill>;
}

export function Root(){
  return <>
    <Composition id="Lecture" component={Edit} durationInFrames={durationInFrames}
      fps={FPS} width={W} height={H} defaultProps={{showCaps:true,audioMode:'silent'}}/>
    {(['act1','act2-3'] as const).map(edition=><Composition key={edition} id={edition==='act1'?'Act1':'Act2-3'}
      component={Edit} durationInFrames={cuts[edition].scenes.reduce((n,s)=>n+s.frames,0)}
      fps={FPS} width={W} height={H} defaultProps={{edition,showCaps:true,audioMode:'silent'}}/>)}
    <Composition id="Pilot" component={Edit} durationInFrames={pilot.scenes.reduce((n,s)=>n+s.frames,0)}
      fps={FPS} width={W} height={H} defaultProps={{showCaps:true,audioMode:'silent',legacy:true}}/>
    <Folder name="Shots">{cut.scenes.map(s=><Composition key={s.id} id={compositionId(s.id)} component={ShotCanvas}
      durationInFrames={s.frames} fps={FPS} width={W} height={H} defaultProps={{id:s.id,showCaps:false}}/>)}</Folder>
  </>;
}
