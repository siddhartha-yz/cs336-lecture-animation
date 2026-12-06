// Optional host integration check: two short clips (83 frames total) exercise
// native encoding, sample-exact joining and both final AAC layouts.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {actPath,root,intake,repo,read} from './project.mjs';
import {applyBackgroundPriority,bundleStoryRuntime,nativeWorkers,renderScenesNative} from './render-native-canvas.mjs';
import {ff,run,stitchVideo,writeDialogue,muxDry,verifyAV} from './media-clock.mjs';
import {scorePlan,buildScore,muxScored} from './score.mjs';

const base=path.join(root,'build');fs.mkdirSync(base,{recursive:true});
const tmp=fs.mkdtempSync(path.join(base,'check-mux-'));
try{
  applyBackgroundPriority();
  const manifest=read(path.join(intake,'voice-manifest.json')),music=read(path.join(intake,'music.json'));
  const lengths=[41,42],cut=read(actPath(2));
  const rows=cut.scenes.slice(0,2).map((r,i)=>({...r,frames:lengths[i],holdFrames:0}));
  const files=rows.map((_,i)=>path.join(tmp,'slice-'+i+'.mp4'));
  const speech={cues:rows.map((r,i)=>{
    const cue=manifest.cues.find(c=>c.id===r.id),wav='cue-'+i+'.wav';
    ff(['-i',path.join(repo,'local/voice/l07',cue.wav),'-af','atrim=end_sample='+r.frames*800,'-c:a','pcm_s16le',path.join(tmp,wav)]);
    return {...cue,wav,frames:r.frames};
  })};
  const voice=writeDialogue(tmp,rows,speech,tmp),bundlePath=await bundleStoryRuntime(root,tmp);
  process.env.CS336_NATIVE_WORKERS='1';assert.equal(nativeWorkers(2,8),1);
  await renderScenesNative({projectRoot:root,bundlePath,scenes:rows,table:Object.fromEntries(rows.map(s=>[s.id,s])),
    actNo:2,outPaths:files,workers:8});
  const picture=stitchVideo(tmp,'picture',files,lengths),dry=path.join(tmp,'dry.mp4'),scored=path.join(tmp,'scored.mp4');
  muxDry(picture,voice,dry);verifyAV(dry,83,1);

  // A short AUDIO-only four-movement score exercises loop seams and every
  // 4 s crossfade, without rendering a lecture or publishing review media.
  const plan=scorePlan(music,[120,120,180,180,180,240,240],repo);
  for(const [i,p] of plan.parts.entries()){
    const excerpt=path.join(tmp,'excerpt-'+i+'.wav');
    ff(['-i',p.source,'-t','12','-ar','48000','-ac','2','-c:a','pcm_s16le',excerpt]);
    p.source=excerpt;
  }
  const score=buildScore(tmp,plan);
  assert.equal(Number(run('ffprobe',['-v','error','-select_streams','a','-show_entries','stream=duration_ts','-of','csv=p=0',score]).trim()),plan.total);
  muxScored(picture,voice,score,scored,music.mix,83*800);verifyAV(scored,83,2);
  console.log('83-frame native join: both dry and scored AAC start at 0, end at sample 66,400; A/V drift 0.0 ms.');
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
