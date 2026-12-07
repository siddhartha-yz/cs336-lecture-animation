import {AbsoluteFill, Composition, Folder, Series, cancelRender, continueRender, delayRender,
  getStaticFiles, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';
import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {actCuts, actRows} from './acts';
import {compositionId} from './composition-id.mjs';
import {loadAssets, paint, paintSubtitle} from './draw';
import {editFrames, pictureFrames} from './edits.mjs';
import {posesFor} from './story';
import {PALETTE} from './theme/palette';
import {FPS, H, W} from './timeline';

type ShotProps = {id:string; actNum:number; showCaps:boolean};
function ShotCanvas({id,actNum,showCaps}: ShotProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useCurrentFrame(), {width,height} = useVideoConfig();
  const [loaded,setLoaded] = useState(false);
  const [handle] = useState(() => delayRender('Loading assets for '+id));
  const done = useRef(false);
  useEffect(() => {
    let live = true;
    loadAssets().then(() => {if (live) setLoaded(true);}, cancelRender);
    return () => {live=false; if (!done.current) {continueRender(handle); done.current=true;}};
  },[handle]);
  useLayoutEffect(() => {
    if (!loaded) return;
    try {
      const ctx = canvas.current?.getContext('2d');
      if (!ctx) throw Error('Canvas 2D is required for '+id);
      const table = actRows[actNum-1], row = table[id];
      paint(ctx,posesFor(row,frame,table,true,actNum),width,height);
      if (showCaps) paintSubtitle(ctx,row,frame,width,height);
      if (!done.current) {continueRender(handle); done.current=true;}
    } catch (e) {cancelRender(e instanceof Error ? e : Error(String(e)));}
  },[actNum,id,frame,width,height,showCaps,loaded,handle]);
  return <canvas ref={canvas} width={width} height={height}/>;
}

type EditProps = {showCaps:boolean; audioMode:'silent'|'mix'|'dialogue'; fullAct:number};
function Edit({showCaps,audioMode,fullAct}: EditProps) {
  const cuts = fullAct ? [actCuts[fullAct-1]] : actCuts;
  const tag = fullAct ? cuts[0].audioTag : 'minimax-m4-p1-zh-40m-full';
  const name = 'audio/'+tag+'/'+audioMode+'.m4a';
  if (audioMode!=='silent' && !getStaticFiles().some(f => f.name === name)) throw Error('Missing public/'+name);
  return <AbsoluteFill style={{background:PALETTE.bg}}>
    <Series>{cuts.flatMap(c => c.scenes.map(s =>
      <Series.Sequence key={s.id} name={s.title??s.id} durationInFrames={pictureFrames(s)}>
        <ShotCanvas id={s.id} actNum={c.act} showCaps={showCaps}/>
      </Series.Sequence>))}</Series>
    {audioMode !== 'silent' && <Audio src={staticFile(name)}/>}
  </AbsoluteFill>;
}
const config = {fps:FPS, width:W, height:H};
const editProps: EditProps = {showCaps:true, audioMode:'silent', fullAct:0};
export function Root() {
  return <>
    <Composition id="Lecture" component={Edit} {...config} defaultProps={editProps}
      durationInFrames={actCuts.reduce((n,c) => n+editFrames(c),0)}/>
    <Folder name="FullActs">{actCuts.map(c => <Composition key={c.act} id={'FullAct'+c.act}
      component={Edit} {...config} defaultProps={{...editProps,fullAct:c.act}} durationInFrames={editFrames(c)}/>)}</Folder>
    <Folder name="Shots">{actCuts.flatMap(c => c.scenes.map(s => <Composition key={s.id} id={compositionId(s.id)}
      component={ShotCanvas} {...config} defaultProps={{id:s.id,actNum:c.act,showCaps:false}}
      durationInFrames={pictureFrames(s)}/>))}</Folder>
  </>;
}
