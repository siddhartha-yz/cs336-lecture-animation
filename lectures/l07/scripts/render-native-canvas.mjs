// Native Skia (@napi-rs/canvas) multi-worker Canvas 2D direct renderer +
// single-bundle sharded Vulkan Remotion fallback + per-scene content-hash cache.
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fontAssets} from '../src/font-assets.mjs';
import {pictureFrames} from '../src/edits.mjs';
import {once} from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn,spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {fileURLToPath} from 'node:url';
import browserTools from './local-browser.cjs';

const require=createRequire(import.meta.url);
const __filename=fileURLToPath(import.meta.url);

export function applyBackgroundPriority(){
  os.setPriority(0,19);
  if(process.platform==='linux'){
    const p=spawnSync('ionice',['-c','3','-p',String(process.pid)],{stdio:'pipe',encoding:'utf8'});
    if(p.error||p.status!==0)throw p.error??Error('Cannot set idle I/O priority: '+p.stderr);
  }
}

export function isNativeCanvasAvailable(){
  try{require.resolve('@napi-rs/canvas');return true;}catch{return false;}
}

export function resolveFfmpegBin(projectRoot=process.cwd()){
  const bundled=path.join(projectRoot,'node_modules','@remotion','compositor-linux-x64-gnu','ffmpeg');
  if(fs.existsSync(bundled))return bundled;
  return 'ffmpeg';
}

export function nvencUsable(ffmpegBin,env=process.env){
  if(!browserTools.hasNvidiaGpu(env))return false;
  try{
    const {createCanvas}=require('@napi-rs/canvas');
    const jpg=createCanvas(256,144).encodeSync('jpeg',90);
    const probe=spawnSync(ffmpegBin,[
      '-hide_banner','-loglevel','error',
      '-r','60','-f','image2pipe','-s','256x144','-vcodec','mjpeg','-i','pipe:0',
      '-c:v','h264_nvenc','-f','null','-',
    ],{env,input:Buffer.concat([jpg,jpg]),stdio:['pipe','ignore','ignore']});
    return probe.status===0;
  }catch{return false;}
}

export function selectNativePipeline(projectRoot=process.cwd(),env=process.env){
  // A user PATH can put a CPU-only static ffmpeg ahead of Ubuntu's NVENC
  // build. Probe an actual two-frame encode before selecting the host encoder.
  const bundled=resolveFfmpegBin(projectRoot);
  const candidates=[...new Set(['ffmpeg',...(process.platform==='linux'&&fs.existsSync('/usr/bin/ffmpeg')?['/usr/bin/ffmpeg']:[]),bundled])];
  const raw=candidates.filter(bin=>{
    const p=spawnSync(bin,['-hide_banner','-demuxers'],{encoding:'utf8',env});return p.status===0&&/\brawvideo\b/.test(p.stdout);
  });
  if(browserTools.hasNvidiaGpu(env)){
    for(const ffmpegBin of raw){
      const p=spawnSync(ffmpegBin,['-v','error','-f','rawvideo','-pix_fmt','rgba','-s','256x144','-r','60',
        '-i','/dev/zero','-frames:v','2','-c:v','h264_nvenc','-f','null','-'],{env,stdio:'ignore'});
      if(p.status===0)return {ffmpegBin,useMjpegPipe:false,useNvenc:true};
    }
    if(!raw.includes(bundled)&&nvencUsable(bundled,env))return {ffmpegBin:bundled,useMjpegPipe:true,useNvenc:true};
  }
  if(raw.length)return {ffmpegBin:raw[0],useMjpegPipe:false,useNvenc:false};
  return {ffmpegBin:bundled,useMjpegPipe:true,useNvenc:false};
}

export async function bundleStoryRuntime(projectRoot,tmpDir){
  const {build}=await import('esbuild');
  const entry=path.join(tmpDir,'native-runtime-entry.ts'),outfile=path.join(tmpDir,'native-runtime.cjs');
  const mod=name=>JSON.stringify(path.join(projectRoot,'src',name));
  fs.writeFileSync(entry,`
    export {posesFor} from ${mod('story.ts')};
    export {paint,setPlateImage,clearPlateImages} from ${mod('draw.ts')};
    export {plates} from ${mod('plates.ts')};
    export {paintCaption,CAPTION_FONT} from ${mod('captions.ts')};
    export {pictureFrames} from ${mod('edits.mjs')};
  `);
  await build({
    entryPoints:[entry],
    bundle:true,
    platform:'node',
    format:'cjs',
    outfile,
    logLevel:'silent',
    plugins:[{
      name:'stub-remotion',
      setup(b){
        b.onResolve({filter:/^remotion$/},()=>({path:'remotion-stub',namespace:'stub'}));
        b.onLoad({filter:/.*/,namespace:'stub'},()=>({
          contents:'export const staticFile=(p)=>p;',
          loader:'js',
        }));
      },
    }],
  });
  return outfile;
}

// A one-frame edit between stable frames must invalidate its cache entry.
// Hash the actual poses (including the incoming join), plus rasterization inputs.
export function rasterKey(projectRoot,rt,engineTag){
  const h=crypto.createHash('sha256').update(engineTag);
  const inputs=['package-lock.json','src/Scene.tsx','src/Root.tsx','src/draw.ts','src/captions.ts','src/font-assets.mjs','scripts/render-native-canvas.mjs',
    ...fontAssets.map(([,f])=>'public/fonts/'+f),
    ...Object.values(rt.plates).map(p=>'public/plates/'+p.file)];
  for(const f of inputs)h.update(f).update(fs.readFileSync(path.join(projectRoot,f)));
  return h.digest('hex');
}
export function computeSceneHash(rt,{row,table,actNo,showCaps=true,engineTag}){
  const h=crypto.createHash('sha256').update(engineTag).update(JSON.stringify([actNo,showCaps,row]));
  for(let f=0;f<rt.pictureFrames(row);f++)h.update(JSON.stringify(rt.posesFor(row,f,table,true,actNo)));
  return h.digest('hex').slice(0,24);
}

export function verifyVideoMp4(file,expectedFrames,fps=60,width=1920,height=1080){
  if(!fs.existsSync(file))return false;
  const p=spawnSync('ffprobe',['-v','error','-select_streams','v:0','-show_streams','-of','json',file],{encoding:'utf8'});
  if(p.status!==0)return false;
  try{
    const v=JSON.parse(p.stdout).streams?.[0];
    return Boolean(v&&v.codec_name==='h264'&&v.width===width&&v.height===height&&
      v.avg_frame_rate===`${fps}/1`&&Number(v.nb_frames)===expectedFrames&&v.start_pts===0&&
      v.duration_ts*Number(v.time_base.split('/')[0])*fps===expectedFrames*Number(v.time_base.split('/')[1]));
  }catch{return false;}
}

export async function loadNativeAssets(projectRoot,rt){
  const {GlobalFonts,loadImage}=require('@napi-rs/canvas');
  for(const [family,file] of fontAssets){
    assert.ok(GlobalFonts.registerFromPath(path.join(projectRoot,'public/fonts',file),family),'Could not load font: '+file);
  }
  rt.clearPlateImages();
  for(const [id,p] of Object.entries(rt.plates)){
    rt.setPlateImage(id,await loadImage(path.join(projectRoot,'public/plates',p.file)));
  }
}

async function runWorkerJob(){
  const {projectRoot,bundlePath,jobs,table,actNo,clock,showCaps,width,height,fps,bitrate,crf,useNvenc,useMjpegPipe,ffmpegBin}=workerData;
  const canvasPkg=require('@napi-rs/canvas'),{createCanvas}=canvasPkg;
  if(!globalThis.Path2D&&canvasPkg.Path2D)globalThis.Path2D=canvasPkg.Path2D;
  const rt=require(bundlePath);
  await loadNativeAssets(projectRoot,rt);
  const bilingual=clock==='english'||clock==='fullAct';
  const canvas=createCanvas(width,height);
  const ctx=canvas.getContext('2d');

  for(const job of jobs){
    const {row,outPath}=job;
    const total=rt.pictureFrames(row);
    const tmpOut=outPath+`.${process.pid}.${Math.random().toString(36).slice(2,7)}.mp4`;
    fs.mkdirSync(path.dirname(outPath),{recursive:true});

    const inArgs=useMjpegPipe
      ?['-r',String(fps),'-f','image2pipe','-s',`${width}x${height}`,'-vcodec','mjpeg','-i','pipe:0',
        '-vf','scale=in_range=full:out_color_matrix=bt709:out_range=tv,format=yuv420p']
      :['-f','rawvideo','-pix_fmt','rgba','-s',`${width}x${height}`,'-r',String(fps),'-i','pipe:0',
        '-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p'];
    const encArgs=useNvenc
      ?['-c:v','h264_nvenc','-preset','p4','-b:v',bitrate]
      :['-c:v','libx264','-crf',String(crf),'-preset','veryfast','-threads','2'];
    const ffArgs=[
      '-hide_banner','-loglevel','error','-nostdin','-y',
      ...inArgs,
      ...encArgs,
      '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',
      '-video_track_timescale','90000','-movie_timescale','48000','-movflags','+faststart',
      tmpOut,
    ];
    const ff=spawn(ffmpegBin,ffArgs,{stdio:['pipe','ignore','pipe']});
    let ffErr='';
    ff.stderr.on('data',d=>{ffErr+=d.toString();});

    const maxFrame=clock==='fullAct'?total-1:row.frames-1;
    for(let f=0;f<total;f++){
      const poses=rt.posesFor(row,Math.max(0,Math.min(f,maxFrame)),table,bilingual,actNo);
      rt.paint(ctx,poses,width,height);
      if(showCaps)rt.paintCaption(ctx,row,f,width,height);
      const buf=useMjpegPipe?canvas.encodeSync('jpeg',96):canvas.data();
      if(!ff.stdin.write(buf)){
        await once(ff.stdin,'drain');
      }
    }
    ff.stdin.end();
    const [code]=await once(ff,'close');
    if(code!==0){
      fs.rmSync(tmpOut,{force:true});
      throw Error(`Native ffmpeg failed for ${row.id} (code ${code}): ${ffErr.trim()}`);
    }
    if(!verifyVideoMp4(tmpOut,total,fps,width,height)){
      fs.rmSync(tmpOut,{force:true});
      throw Error(`Native render ffprobe contract check failed for ${row.id}`);
    }
    fs.renameSync(tmpOut,outPath);
    parentPort.postMessage({done:row.id,frames:total});
  }
}

export function nativeWorkers(jobs,requested,env=process.env){
  const positive=(n,source)=>{
    n=Number(n);assert.ok(Number.isSafeInteger(n)&&n>=1,source+' must be a positive integer');return n;
  };
  const cap=env.CS336_NATIVE_WORKERS===undefined?Infinity:positive(env.CS336_NATIVE_WORKERS,'CS336_NATIVE_WORKERS');
  const wanted=requested===undefined?(Number.isFinite(cap)?cap:1):positive(requested,'--workers');
  return Math.min(jobs,wanted,cap);
}

export async function renderScenesNative({
  projectRoot,bundlePath,scenes,table,actNo,clock='fullAct',showCaps=true,
  outPaths,workers,pipeline,bitrate='8M',crf=18,fps=60,width=1920,height=1080,
}){
  if(!scenes.length)return;
  applyBackgroundPriority();
  const {ffmpegBin,useMjpegPipe,useNvenc}=pipeline??selectNativePipeline(projectRoot);
  const poolSize=nativeWorkers(scenes.length,workers);

  // Distribute jobs round-robin by descending frame count (LPT scheduling) to minimize tail latency
  const indexed=scenes.map((row,i)=>({row,outPath:outPaths[i],frames:pictureFrames(row)}))
    .sort((a,b)=>b.frames-a.frames);
  const buckets=Array.from({length:poolSize},()=>[]);
  const loads=new Array(poolSize).fill(0);
  for(const item of indexed){
    let best=0;
    for(let j=1;j<poolSize;j++)if(loads[j]<loads[best])best=j;
    buckets[best].push(item);
    loads[best]+=item.frames;
  }

  const encLabel=`${useMjpegPipe?'mjpeg':'raw-rgba'}->${useNvenc?'h264_nvenc':'libx264'}`;
  console.log(`[native-canvas] Rendering ${scenes.length} scene(s) across ${poolSize} Skia worker(s) (${encLabel})...`);

  await Promise.all(buckets.filter(b=>b.length>0).map(bucket=>new Promise((resolve,reject)=>{
    const w=new Worker(__filename,{
      execArgv:[],
      workerData:{
        projectRoot,bundlePath,jobs:bucket,table,actNo,clock,showCaps,
        width,height,fps,bitrate,crf,useNvenc,useMjpegPipe,ffmpegBin,
      },
    });
    w.on('error',reject);
    w.on('exit',code=>{
      if(code!==0)reject(Error(`Native render worker exited with code ${code}`));
      else resolve();
    });
  })));
}

export async function renderRangesRemotionSharded({
  projectRoot,compositionId,ranges,outPaths,shards=4,concurrencyPerShard=4,bitrate='8M',crf=18,fps=60,width=1920,height=1080,
}){
  if(!ranges.length)return;
  applyBackgroundPriority();
  browserTools.applyGpuEnv();
  const {bundle}=await import('@remotion/bundler');
  const {openBrowser,renderMedia,selectComposition}=await import('@remotion/renderer');
  const browserExecutable=browserTools.localBrowser();
  const serveUrl=await bundle({
    entryPoint:path.join(projectRoot,'src','index.ts'),
    enableCaching:false,
    onProgress:()=>{},
  });
  const poolSize=Math.min(ranges.length,Math.max(1,shards));
  const queue=ranges.map((range,i)=>({range,outPath:outPaths[i],len:range[1]-range[0]+1}))
    .sort((a,b)=>b.len-a.len);
  let cursor=0;

  console.log(`[remotion-sharded] Shared bundle ready; rendering ${ranges.length} chunk(s) across ${poolSize} Vulkan browser shard(s) x ${concurrencyPerShard} tabs...`);
  const encodeOpts=browserTools.videoEncodeApiOptions({bitrate,crf});
  const browserOpts=browserTools.browserRenderOptions();

  await Promise.all(Array.from({length:poolSize},async ()=>{
    const browser=await openBrowser('chrome',{browserExecutable,logLevel:'warn',...browserOpts});
    try{
      const comp=await selectComposition({serveUrl,id:compositionId,puppeteerInstance:browser,logLevel:'warn',timeoutInMilliseconds:180000});
      while(cursor<queue.length){
        const item=queue[cursor++];
        const tmpOut=item.outPath+`.${process.pid}.${Math.random().toString(36).slice(2,7)}.mp4`;
        fs.mkdirSync(path.dirname(item.outPath),{recursive:true});
        await renderMedia({
          serveUrl,composition:comp,puppeteerInstance:browser,outputLocation:tmpOut,
          frameRange:item.range,codec:'h264',muted:true,concurrency:concurrencyPerShard,
          overwrite:true,timeoutInMilliseconds:180000,colorSpace:'bt709',pixelFormat:'yuv420p',
          ...encodeOpts,logLevel:'warn',
        });
        if(!verifyVideoMp4(tmpOut,item.len,fps,width,height)){
          fs.rmSync(tmpOut,{force:true});
          throw Error(`Remotion sharded chunk [${item.range[0]}-${item.range[1]}] failed verification`);
        }
        fs.renameSync(tmpOut,item.outPath);
      }
    }finally{
      await browser.close({silent:true});
    }
  }));
}

if(!isMainThread){
  runWorkerJob().catch(err=>{
    console.error(err);
    process.exit(1);
  });
}
