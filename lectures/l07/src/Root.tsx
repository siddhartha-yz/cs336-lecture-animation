import {AbsoluteFill,Composition,Folder,Series} from 'remotion';
import {Audio} from '@remotion/media';
import {staticFile} from 'remotion';
import {Scene} from './Scene';
import {acts} from './acts';
import {compositionId} from './composition-id.mjs';
import {FPS,H,W} from './timeline';
import {editFrames,pictureFrames} from './edits.mjs';

type EditProps={fullAct:number;showCaps:boolean;withHolds:boolean;audioMode:'silent'|'mix'|'dialogue'};
function Edit({fullAct,showCaps,withHolds,audioMode}:EditProps){
  const entry=acts[fullAct-1],cut=withHolds?entry.studyCut:entry.cut;
  return <AbsoluteFill>
    <Series>{cut.scenes.map(row=><Series.Sequence key={row.id} name={row.title} durationInFrames={pictureFrames(row)}>
      <Scene id={row.id} actNum={fullAct} showCaps={showCaps} withHolds={withHolds}/>
    </Series.Sequence>)}</Series>
    {audioMode!=='silent'&&<Audio src={staticFile(`audio/${cut.audioTag}${withHolds?'-study':''}/${audioMode}.m4a`)}/>}
  </AbsoluteFill>;
}
export function Root(){
  return <>
    {[false,true].map(withHolds=><Folder key={String(withHolds)} name={withHolds?'StudyActs':'FullActs'}>
      {acts.map(({act,cut,studyCut})=><Composition key={act} id={(withHolds?'StudyAct':'FullAct')+act}
        component={Edit} width={W} height={H} fps={FPS} durationInFrames={editFrames(withHolds?studyCut:cut)}
        defaultProps={{fullAct:act,showCaps:true,withHolds,audioMode:'silent' as const}}/>)}
    </Folder>)}
    <Folder name="Shots">{acts.flatMap(({act,cut})=>cut.scenes.map(row=><Composition key={row.id}
      id={compositionId(row.id)} component={Scene} width={W} height={H} fps={FPS} durationInFrames={pictureFrames(row)}
      defaultProps={{id:row.id,actNum:act,showCaps:true,withHolds:false}}/>))}</Folder>
  </>;
}
