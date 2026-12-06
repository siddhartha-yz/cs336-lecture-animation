// Assemble existing Act pictures; no picture is re-rendered at the master stage.
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import {parseArgs} from 'node:util';
import assert from 'node:assert/strict';
import {actPath,actNumbers,root,intake,repo,read} from './project.mjs';
import {editFrames,forPlayback} from '../src/edits.mjs';
import {applyBackgroundPriority} from './render-native-canvas.mjs';
import {run,ff,timebase,stitchVideo,writeDialogue,muxDry,verifyAV} from './media-clock.mjs';
import {buildScore,scorePlan,muxScored} from './score.mjs';
import {synchronize} from './sync-master.mjs';

const {positionals:pos,values:opts}=parseArgs({allowPositionals:true,options:{
  engine:{type:'string'},'with-holds':{type:'boolean'},'skip-check':{type:'boolean'},
}});
assert.ok(pos.length<=3,'Usage: render-40m-master.mjs [renders-dir] [music-dir] [voice-dir] [--engine=native] [--skip-check]');
const study=!!opts['with-holds'],engine=opts.engine??process.env.CS336_RENDER_ENGINE??'auto';
assert.ok(['auto','native','remotion'].includes(engine),'--engine=auto|native|remotion');
const dir=path.resolve(pos[0]??path.join(repo,'local/renders/l07'));
const music=read(path.join(intake,'music.json')),manifest=read(path.join(intake,'voice-manifest.json'));
const voiceDir=pos[2]?path.resolve(pos[2]):path.join(repo,'local/voice/l07');
const suffix=study?'-study':'',dry=path.join(dir,'l07-40m-full'+suffix+'.mp4');
const scored=path.join(dir,path.basename(music.mix.master,'.mp4')+suffix+'.mp4');
applyBackgroundPriority();
synchronize(true); // assembly-only: final captions and cues must match, even with --skip-check
if(!opts['skip-check']&&process.env.CS336_SKIP_CHECK!=='1')
  run(process.execPath,[path.join(root,'scripts/check-40m-all.mjs')],{stdio:'inherit'});
const cuts=actNumbers.map(k=>forPlayback(read(actPath(k)),study)),actFrames=cuts.map(editFrames);
const total=actFrames.reduce((a,b)=>a+b,0);
assert.equal(total,study?167646:166386,'Wrong master edition or frame clock');
const actFiles=actNumbers.map(k=>path.join(dir,`l07-40m-act${k}${suffix}.mp4`));
actFiles.forEach((file,i)=>verifyAV(file,actFrames[i],1));
const plan=scorePlan(music,actFrames,repo,pos[1]);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'l07-master-'));
const staged=[dry,scored].map(file=>file+'.'+process.pid+'.tmp.mp4');
try{
  const videoOnly=actFiles.map((file,i)=>{
    const out=path.join(tmp,'act'+(i+1)+'.mp4');
    ff(['-i',file,'-map','0:v:0','-c:v','copy',...timebase,out]);return out;
  });
  const picture=stitchVideo(tmp,'master-video',videoOnly,actFrames);
  const voice=writeDialogue(tmp,cuts.flatMap(c=>c.scenes),manifest,voiceDir);
  const score=buildScore(tmp,plan);
  muxDry(picture,voice,staged[0]);muxScored(picture,voice,score,staged[1],music.mix,plan.total);
  for(const [i,file] of staged.entries())verifyAV(file,total,i===0?1:2);
  for(const [i,file] of [dry,scored].entries()){
    fs.renameSync(staged[i],file);console.log(`${file}: ${total} frames, start_time=0.000000, A/V drift=0.0ms`);
  }
}finally{for(const file of staged)fs.rmSync(file,{force:true});fs.rmSync(tmp,{recursive:true,force:true});}
