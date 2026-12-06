import {AbsoluteFill,useCurrentFrame,useVideoConfig,useDelayRender} from 'remotion';
import {useLayoutEffect,useRef} from 'react';
import {acts} from './acts';
import {loadAssets,paint} from './draw';
import {paintCaption} from './captions';
import {posesFor} from './story';
import {PALETTE as P} from './theme/palette';
import {pictureFrames} from './edits.mjs';

export type SceneProps={id:string;actNum:number;showCaps:boolean;withHolds:boolean};
export function Scene({id,actNum,showCaps,withHolds}:SceneProps){
  const ref=useRef<HTMLCanvasElement>(null);
  const frame=useCurrentFrame(),{width,height}=useVideoConfig();
  const {delayRender,continueRender,cancelRender}=useDelayRender();
  const entry=acts[actNum-1],table=withHolds?entry.studyTable:entry.table,row=table[id];
  useLayoutEffect(()=>{
    const handle=delayRender('Paint '+id);
    let current=true,open=true;
    const finish=()=>{if(open){continueRender(handle);open=false;}};
    loadAssets().then(()=>{
      if(!current)return;
      const ctx=ref.current?.getContext('2d'); if(!ctx)throw Error('Missing scene canvas: '+id);
      const f=Math.max(0,Math.min(frame,pictureFrames(row)-1));
      paint(ctx,posesFor(row,f,table,true,actNum),width,height);
      if(showCaps)paintCaption(ctx,row,f,width,height);
      finish();
    }).catch(err=>{if(current)cancelRender(err);});
    return ()=>{current=false;finish();};
  },[id,row,table,actNum,frame,showCaps,width,height,delayRender,continueRender,cancelRender]);
  return <AbsoluteFill style={{backgroundColor:P.bg}}><canvas ref={ref} width={width} height={height}/></AbsoluteFill>;
}
