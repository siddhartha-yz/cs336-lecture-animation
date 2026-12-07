// Render a single MINIMAX-M4-P1-ZH 48-minute Act (1..7) at 1080p60 and mux locked English Orus audio
// with sample-exact post-question contemplation holds (holdFrames * 800 samples @ 48kHz).
// Supports:
//   - Per-scene content-hash cache (instant reuse on incremental rework; --no-cache to bypass)
//   - Native Skia (@napi-rs/canvas) multi-worker direct renderer -> NVENC (default when installed)
//   - Single-bundle sharded Vulkan+NVENC Remotion fallback (--engine=remotion)
//   - --skip-check when check-40m-act.mjs already ran in the same pipeline step
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {editFrames,pictureFrames} from '../src/edits.mjs';
import browserTools from './local-browser.cjs';
import {pcmInput,writeVoicePcm} from './voice-clock.mjs';
import {
  applyBackgroundPriority,
  bundleStoryRuntime,
  computeSceneHash,
  isNativeCanvasAvailable,
  renderRangesRemotionSharded,
  renderScenesNative,
  verifyVideoMp4,
} from './render-native-canvas.mjs';

const require=createRequire(import.meta.url);
applyBackgroundPriority();
browserTools.applyGpuEnv();

const rawArgs=process.argv.slice(2);
const posArgs=rawArgs.filter(a=>!a.startsWith('--'));
const flag=(name)=>rawArgs.find(a=>a.startsWith(`--${name}=`))?.slice(name.length+3);
const hasFlag=(name)=>rawArgs.includes(`--${name}`);

const actNo=Number(posArgs[0]);
assert.ok(Number.isInteger(actNo)&&actNo>=1&&actNo<=7,
  'Usage: node scripts/render-40m-act.mjs <1..7> [output.mp4] [--engine=auto|native|remotion] [--shards=4] [--no-cache] [--skip-check]');

const engineReq=flag('engine')??process.env.CS336_RENDER_ENGINE??'auto';
assert.ok(['auto','native','remotion'].includes(engineReq),`Invalid --engine: ${engineReq}`);
const useNative=engineReq==='native'||(engineReq==='auto'&&isNativeCanvasAvailable());
const useCache=!hasFlag('no-cache');
const skipCheck=hasFlag('skip-check')||process.env.CS336_SKIP_CHECK==='1';
const showCaps=process.env.ANIM_BURN_SUBTITLES!=='0';
const briefPath='../../intake/minimax-m4-p1-zh/brief.json';
const brief=fs.existsSync(briefPath)?JSON.parse(fs.readFileSync(briefPath,'utf8')):{};
const audioLang=brief.audio_language==='zh'?'zho':'eng';
const shards=Number(flag('shards')??4);

const cut=JSON.parse(fs.readFileSync(path.join('src','acts',`act${actNo}`,'cut.json'),'utf8'));
const frames=editFrames(cut);
const wavIn=path.resolve(`../../local/voice/minimax-m4-p1-zh/acts/act${actNo}.wav`);
assert.ok(fs.existsSync(wavIn),`Missing locked Act audio: ${wavIn}`);
const outMp4=path.resolve(posArgs[1]??`../../local/renders/minimax-m4-p1-zh/minimax-m4-p1-zh-40m-act${actNo}.mp4`);
fs.mkdirSync(path.dirname(outMp4),{recursive:true});

function run(bin,argv,capture=false){
  const p=spawnSync(bin,argv,{stdio:capture?['ignore','pipe','inherit']:'inherit',encoding:'utf8'});
  if(p.error||p.status!==0)throw p.error??Error(`${bin} failed: ${p.status??p.signal}`);
  return p.stdout;
}

if(!skipCheck){
  run(process.execPath,['scripts/check-40m-act.mjs',String(actNo)]);
}

const t0=Date.now();
const tmpDir=fs.mkdtempSync(path.join(os.tmpdir(),`cs336-act${actNo}-`));
const cacheDir=path.join(path.dirname(outMp4),'.scene-cache',`act${actNo}`);
try{
  const videoMp4=path.join(tmpDir,'picture.mp4');
  const voicePcm=path.join(tmpDir,'voice.pcm');
  const candidateMp4=path.join(path.dirname(outMp4),`.act${actNo}.${process.pid}.out.mp4`);

  writeVoicePcm(voicePcm,[cut],path.dirname(wavIn),tmpDir);

  // 2. Bundle lightweight Node story runtime once (~150ms), precompute hardSwitches & scene hashes
  const projectRoot=process.cwd();
  const bundlePath=await bundleStoryRuntime(projectRoot,tmpDir);
  const rt=require(bundlePath);
  const table=Object.fromEntries(cut.scenes.map(s=>[s.id,s]));
  const engineTag=`${useNative?'native-skia':'remotion-vulkan'}:${browserTools.hasNvidiaGpu()?'nvenc-8M':'x264-18'}:v2`;

  if(useCache)fs.mkdirSync(cacheDir,{recursive:true});

  // Precompute hardSwitches once on main thread so parallel workers skip redundant full-scene scans
  if(typeof rt.storyMod?.getHardSwitchesForScene==='function'){
    const cleanTable=Object.fromEntries(
      Object.entries(table).map(([k,s])=>[k,(s.black_head||s.black_tail)?{...s,black_head:0,black_tail:0}:s])
    );
    for(const s of cut.scenes){
      const cs=cleanTable[s.id];
      s.hardSwitches=rt.storyMod.getHardSwitchesForScene(cs,cleanTable,true,actNo);
    }
  }

  const sceneClips=[];
  const missScenes=[];
  const missRanges=[];
  const missOutPaths=[];
  let frameStart=0;
  let reusedCount=0;

  for(let i=0;i<cut.scenes.length;i++){
    const row=cut.scenes[i];
    const prevRow=i>0?cut.scenes[i-1]:null;
    const len=pictureFrames(row);
    const range=[frameStart,frameStart+len-1];
    frameStart+=len;

    const hash=computeSceneHash(rt,{row,table,prevRow,actNo,clock:'fullAct',showCaps,engineTag});
    const prefix=`${String(i+1).padStart(2,'0')}_${row.id}_`;
    const clipPath=useCache
      ?path.join(cacheDir,`${prefix}${hash}.mp4`)
      :path.join(tmpDir,`${prefix}${hash}.mp4`);

    if(useCache&&verifyVideoMp4(clipPath,len,cut.fps,1920,1080)){
      reusedCount++;
    }else{
      // Prune stale cached hashes for this scene slot
      if(useCache&&fs.existsSync(cacheDir)){
        for(const f of fs.readdirSync(cacheDir)){
          if(f.startsWith(prefix)&&f!==`${prefix}${hash}.mp4`)fs.rmSync(path.join(cacheDir,f),{force:true});
        }
      }
      missScenes.push(row);
      missRanges.push(range);
      missOutPaths.push(clipPath);
    }
    sceneClips.push(clipPath);
  }

  console.log(`[Act ${actNo}] Scene cache: ${reusedCount}/${cut.scenes.length} reused, ${missScenes.length} to render (engine=${useNative?'native':'remotion'})`);

  if(missScenes.length>0){
    if(useNative){
      await renderScenesNative({
        projectRoot,bundlePath,scenes:missScenes,table,actNo,clock:'fullAct',showCaps,
        outPaths:missOutPaths,bitrate:'8M',crf:18,fps:cut.fps,width:1920,height:1080,
      });
    }else{
      const conc=Math.max(2,Math.floor(browserTools.defaultConcurrency()/Math.max(1,Math.min(shards,missRanges.length))));
      await renderRangesRemotionSharded({
        projectRoot,compositionId:`FullAct${actNo}`,ranges:missRanges,outPaths:missOutPaths,
        shards,concurrencyPerShard:conc,bitrate:'8M',crf:18,fps:cut.fps,width:1920,height:1080,
      });
    }
  }

  // 3. Lossless concat of all 12 scene clips + single-pass AAC audio mux
  const concatFile=path.join(tmpDir,'scenes.ffconcat');
  fs.writeFileSync(concatFile,'ffconcat version 1.0\n'+
    sceneClips.map((p,i)=>`file '${p.replaceAll("'","'\\''")}'\nduration ${(pictureFrames(cut.scenes[i])/cut.fps).toFixed(6)}`).join('\n')+'\n');

  run('ffmpeg',['-v','error','-nostdin','-y','-f','concat','-safe','0','-i',concatFile,...pcmInput,'-i',voicePcm,
    '-map','0:v:0','-map','1:a:0','-c:v','copy','-video_track_timescale','90000',
    '-c:a','aac','-b:a','192k','-metadata:s:a:0',`language=${audioLang}`,'-movflags','+faststart',candidateMp4]);

  const {streams}=JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',candidateMp4],true));
  const [v,a]=streams;
  assert.equal(streams.length,2);
  assert.deepEqual([v.codec_name,v.width,v.height,v.avg_frame_rate,Number(v.nb_frames)],['h264',1920,1080,'60/1',frames]);
  assert.deepEqual([a.codec_name,a.channels,Number(a.sample_rate)],['aac',1,48000]);
  fs.renameSync(candidateMp4,outMp4);
  const elapsed=((Date.now()-t0)/1000).toFixed(1);
  console.log(`RENDERED Act ${actNo} -> ${outMp4} (${frames}f / ${(frames/60).toFixed(2)}s / 1080p60 in ${elapsed}s, engine=${useNative?'native':'remotion'}, reused=${reusedCount}/${cut.scenes.length})`);
}finally{
  fs.rmSync(tmpDir,{recursive:true,force:true});
}
