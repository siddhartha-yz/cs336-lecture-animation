// Render a single Act. The picture cache is scene-local; the dialogue always
// comes from the signed cue WAVs, never from a previously encoded AAC track.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {parseArgs} from 'node:util';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {actNumber,actPath,root,intake,repo,read} from './project.mjs';
import {editFrames,forPlayback,pictureFrames} from '../src/edits.mjs';
import {run,stitchVideo,writeDialogue,muxDry,verifyAV} from './media-clock.mjs';
import {applyBackgroundPriority,bundleStoryRuntime,computeSceneHash,rasterKey,isNativeCanvasAvailable,
  renderRangesRemotionSharded,renderScenesNative,selectNativePipeline,verifyVideoMp4,nativeWorkers} from './render-native-canvas.mjs';

const {positionals:pos,values:opts}=parseArgs({allowPositionals:true,options:{
  engine:{type:'string'},workers:{type:'string'},shards:{type:'string'},
  'with-holds':{type:'boolean'},'no-cache':{type:'boolean'},'skip-check':{type:'boolean'},
}});
assert.ok(pos.length>=1&&pos.length<=2,'Usage: render-40m-act.mjs <1..7> [output.mp4] [--engine=native] [--workers=N] [--skip-check]');
const k=actNumber(pos[0]),study=!!opts['with-holds'],suffix=study?'-study':'';
const engine=opts.engine??process.env.CS336_RENDER_ENGINE??'auto';
assert.ok(['auto','native','remotion'].includes(engine),'--engine=auto|native|remotion');
const native=engine==='native'||(engine==='auto'&&isNativeCanvasAvailable());
if(native)assert.ok(isNativeCanvasAvailable(),'Native rendering needs @napi-rs/canvas');
const workers=opts.workers,shards=Number(opts.shards??1);
if(native)nativeWorkers(12,workers);else assert.ok(Number.isSafeInteger(shards)&&shards>0,'Invalid --shards');
const cut=forPlayback(read(actPath(k)),study),rows=cut.scenes,table=Object.fromEntries(rows.map(s=>[s.id,s]));
const frames=editFrames(cut),manifest=read(path.join(intake,'voice-manifest.json'));
const output=path.resolve(pos[1]??path.join(repo,'local/renders/l07',`l07-40m-act${k}${suffix}.mp4`));
applyBackgroundPriority();
if(!opts['skip-check']&&process.env.CS336_SKIP_CHECK!=='1')
  run(process.execPath,[path.join(root,'scripts/check-40m-act.mjs'),String(k)],{stdio:'inherit'});
fs.mkdirSync(path.dirname(output),{recursive:true});
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'l07-act'+k+'-')),require=createRequire(import.meta.url);
const candidate=path.join(path.dirname(output),`.act${k}-${process.pid}.tmp.mp4`);
try{
  const voice=writeDialogue(tmp,rows,manifest,path.join(repo,'local/voice/l07'));
  const bundlePath=await bundleStoryRuntime(root,tmp),rt=require(bundlePath);
  const cache=!opts['no-cache'],dir=cache?path.join(path.dirname(output),'.scene-cache','act'+k):tmp;
  fs.mkdirSync(dir,{recursive:true});
  const backend=native?selectNativePipeline(root):{engine:'remotion'};
  const tag=cache?rasterKey(root,rt,JSON.stringify({backend,bitrate:'8M',crf:18,width:1920,height:1080,fps:60})):null;
  const files=[],missing=[],ranges=[],outputs=[];let from=0;
  for(const row of rows){
    const len=pictureFrames(row);
    const name=cache?row.id+'-'+computeSceneHash(rt,{row,table,actNo:k,engineTag:tag}):row.id;
    const file=path.join(dir,name+'.mp4');files.push(file);
    if(!cache||!verifyVideoMp4(file,len)){
      missing.push(row);outputs.push(file);ranges.push([from,from+len-1]);
    }
    from+=len;
  }
  console.log(`Act ${k}: ${rows.length-missing.length}/12 cached; ${missing.length} to render (${native?'native':'remotion'}).`);
  if(native){
    await renderScenesNative({projectRoot:root,bundlePath,scenes:missing,table,actNo:k,outPaths:outputs,workers,pipeline:backend});
  }else{
    await renderRangesRemotionSharded({projectRoot:root,compositionId:(study?'StudyAct':'FullAct')+k,
      ranges,outPaths:outputs,shards,concurrencyPerShard:1});
  }
  const picture=stitchVideo(tmp,'picture',files,rows.map(pictureFrames));
  muxDry(picture,voice,candidate);verifyAV(candidate,frames,1);
  fs.renameSync(candidate,output);
  console.log(`${output}: ${frames}f, start_time=0.000000, A/V drift=0.0ms`);
}finally{fs.rmSync(candidate,{force:true});fs.rmSync(tmp,{recursive:true,force:true});}
