// Native Skia (@napi-rs/canvas) multi-worker Canvas 2D direct renderer +
// single-bundle sharded Vulkan Remotion fallback + per-scene content-hash cache.
import crypto from 'node:crypto';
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

export function applyBackgroundPriority(env=process.env){
  if(env.CS336_RENDER_NORMAL_PRIORITY==='1'||env.CS336_RENDER_NORMAL_PRIORITY==='true')return;
  try{os.setPriority(0,19);}catch{}
  if(process.platform==='linux'){
    try{spawnSync('ionice',['-c','3','-p',String(process.pid)],{stdio:'ignore'});}catch{}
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
  const sysProbe=spawnSync('ffmpeg',['-hide_banner','-demuxers'],{encoding:'utf8'});
  const sysHasRaw=sysProbe.status===0&&/\brawvideo\b/.test(sysProbe.stdout);
  if(sysHasRaw&&browserTools.hasNvidiaGpu(env)){
    const nv=spawnSync('ffmpeg',[
      '-hide_banner','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s','256x144','-r','60',
      '-i','/dev/zero','-frames:v','2','-c:v','h264_nvenc','-f','null','-',
    ],{env,stdio:'ignore'});
    if(nv.status===0)return {ffmpegBin:'ffmpeg',useMjpegPipe:false,useNvenc:true};
  }
  // Raw RGBA pipe into multi-worker libx264 avoids 38ms/frame CPU JPEG encode/decode overhead
  // and scales linearly across all CPU cores (faster than mjpeg->nvenc on 16+ thread hosts).
  if(sysHasRaw)return {ffmpegBin:'ffmpeg',useMjpegPipe:false,useNvenc:false};
  const bundled=resolveFfmpegBin(projectRoot);
  return {ffmpegBin:bundled,useMjpegPipe:true,useNvenc:nvencUsable(bundled,env)};
}

export async function bundleStoryRuntime(projectRoot,tmpDir){
  const {build}=await import('esbuild');
  const hasEdits=fs.existsSync(path.join(projectRoot,'src','edits.mjs'));
  const entry=path.join(tmpDir,'native-runtime-entry.ts');
  const outfile=path.join(tmpDir,'native-runtime.cjs');
  fs.writeFileSync(entry,`
    export {posesFor} from ${JSON.stringify(path.join(projectRoot,'src','story.ts'))};
    export * as storyMod from ${JSON.stringify(path.join(projectRoot,'src','story.ts'))};
    export {paint,setPlateImage,clearPlateImages} from ${JSON.stringify(path.join(projectRoot,'src','draw.ts'))};
    export {plates} from ${JSON.stringify(path.join(projectRoot,'src','plates.ts'))};
    export {PALETTE} from ${JSON.stringify(path.join(projectRoot,'src','theme','palette.ts'))};
    export {captionAt,W,H,FPS} from ${JSON.stringify(path.join(projectRoot,'src','timeline.ts'))};
    export {ease} from ${JSON.stringify(path.join(projectRoot,'src','stage.ts'))};
    ${hasEdits
      ? `export {pictureFrames} from ${JSON.stringify(path.join(projectRoot,'src','edits.mjs'))};`
      : `export const pictureFrames=(r:any)=>r.frames+(r.holdFrames??0);`}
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

export function computeSceneHash(rt,{row,table,prevRow,actNo,clock='fullAct',showCaps=true,engineTag='native'}){
  const effectiveShowCaps=Boolean(showCaps)&&process.env.ANIM_BURN_SUBTITLES!=='0';
  const bilingual=clock==='english'||clock==='fullAct';
  const total=rt.pictureFrames(row);
  const sampleSet=new Set([
    0,1,13,25,
    Math.floor(row.frames*0.2),Math.floor(row.frames*0.4),
    Math.floor(row.frames*0.6),Math.floor(row.frames*0.8),
    Math.max(0,row.frames-1),Math.max(0,total-1),
    ...(row.stableFrames??[]),
  ]);
  if(row.holdFrames){
    sampleSet.add(row.frames);
    sampleSet.add(Math.min(total-1,row.frames+Math.floor(row.holdFrames/2)));
  }
  const h=crypto.createHash('sha256');
  h.update(JSON.stringify({engineTag,actNo:actNo??null,clock,showCaps:effectiveShowCaps,row,prev:prevRow?{id:prevRow.id,frames:prevRow.frames}:null}));
  for(const f of [...sampleSet].sort((a,b)=>a-b)){
    const cf=Math.max(0,Math.min(f,total-1));
    h.update(`@${cf}:`);
    h.update(JSON.stringify(rt.posesFor(row,cf,table,bilingual,actNo)));
  }
  if(prevRow){
    const pf=Math.max(0,rt.pictureFrames(prevRow)-1);
    h.update('@prevEnd:');
    h.update(JSON.stringify(rt.posesFor(prevRow,pf,table,bilingual,actNo)));
  }
  return h.digest('hex').slice(0,16);
}

export function verifyVideoMp4(file,expectedFrames,fps=60,width=1920,height=1080){
  if(!fs.existsSync(file))return false;
  const p=spawnSync('ffprobe',['-v','error','-select_streams','v:0','-show_streams','-of','json',file],{encoding:'utf8'});
  if(p.status!==0)return false;
  try{
    const v=JSON.parse(p.stdout).streams?.[0];
    return Boolean(v&&v.codec_name==='h264'&&v.width===width&&v.height===height&&
      v.avg_frame_rate===`${fps}/1`&&Number(v.nb_frames)===expectedFrames);
  }catch{return false;}
}

function wrapSubtitleLines(ctx,text,maxWidth){
  const rawLines=String(text).split('\n');
  const out=[];
  for(const para of rawLines){
    if(!para){out.push('');continue;}
    let cur='';
    // Split keeping CJK characters individually breakable while keeping Latin words intact
    const tokens=para.match(/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]|[^\s\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]+|\s+/g)??[para];
    for(const tok of tokens){
      const next=cur+tok;
      if(cur&&ctx.measureText(next).width>maxWidth){
        out.push(cur.trimEnd());
        cur=tok.trimStart();
      }else{
        cur=next;
      }
    }
    if(cur)out.push(cur.trimEnd());
  }
  return out;
}

function drawSubtitle(ctx,rt,row,f,clock,width,height){
  let sub=false,subOpacity=1;
  if(clock==='fullAct'){
    const isQHold=row.kind==='question'&&(row.holdFrames??0)>0&&row.captions?.length>0;
    const lastCap=isQHold?row.captions[row.captions.length-1]:undefined;
    const qEnd=row.frames+(row.holdFrames??0)-18;
    if(lastCap&&f>=lastCap[0]&&f<qEnd){
      sub=lastCap[2];
      subOpacity=Math.min(rt.ease((f-lastCap[0]+1)/7),rt.ease((qEnd-f)/14));
    }else{
      const hit=row.captions?.find(([a,b])=>a<=f&&f<b);
      if(hit){
        sub=hit[2];
        subOpacity=Math.min(rt.ease((f-hit[0]+1)/7),rt.ease((hit[1]-f)/7));
      }
    }
  }else{
    sub=rt.captionAt(row,f)??false;
  }
  if(!sub||subOpacity<=0.002)return;
  const charLen=Array.from(sub).length;
  const basePx=charLen>28?48:charLen>23?54:60;
  const fontSize=basePx*width/rt.W;
  const lineHeight=fontSize*1.24;
  const padBottom=48*height/rt.H;
  const maxWidth=width*0.88;
  ctx.save();
  ctx.setTransform(1,0,0,1,0,0);
  ctx.font=`600 ${fontSize}px "Film Chinese", "Film Latin", "Film Mono", serif`;
  ctx.fillStyle=rt.PALETTE.white;
  ctx.globalAlpha=Math.max(0,Math.min(1,subOpacity));
  ctx.textAlign='center';
  ctx.textBaseline='alphabetic';
  const lines=wrapSubtitleLines(ctx,sub,maxWidth);
  const bottomY=height-padBottom-fontSize*0.2;
  for(let i=0;i<lines.length;i++){
    const y=bottomY-(lines.length-1-i)*lineHeight;
    ctx.fillText(lines[i],width/2,y);
  }
  ctx.restore();
}

async function runWorkerJob(){
  const {
    projectRoot,bundlePath,jobs,table,actNo,clock,showCaps,
    width,height,fps,bitrate,crf,useNvenc,useMjpegPipe,ffmpegBin,
  }=workerData;
  const canvasPkg=require('@napi-rs/canvas');
  const {createCanvas,GlobalFonts,loadImage}=canvasPkg;
  if(!globalThis.Path2D&&canvasPkg.Path2D)globalThis.Path2D=canvasPkg.Path2D;
  const effectiveShowCaps=Boolean(showCaps)&&process.env.ANIM_BURN_SUBTITLES!=='0';
  const rt=require(bundlePath);

  // Register all bundled project fonts
  const fontDefs=[
    ['Film Chinese','noto-serif-sc.woff'],
    ['Film Latin','latin-modern.otf'],
    ['Film Mono','mono.ttf'],
    ['Film Symbol','emoji-mono.woff'],
    ['Film Globe','symbols-mono.woff'],
  ];
  for(const [fam,file] of fontDefs){
    const p=path.join(projectRoot,'public','fonts',file);
    if(fs.existsSync(p))GlobalFonts.registerFromPath(p,fam);
  }

  // Load declared plates once per worker
  rt.clearPlateImages();
  for(const [id,p] of Object.entries(rt.plates??{})){
    const fp=path.join(projectRoot,'public','plates',p.file);
    if(fs.existsSync(fp)){
      const img=await loadImage(fp);
      rt.setPlateImage(id,img);
    }
  }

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
      '-video_track_timescale','90000','-movflags','+faststart',
      tmpOut,
    ];
    const ff=spawn(ffmpegBin,ffArgs,{stdio:['pipe','ignore','pipe']});
    let ffErr='';
    ff.stderr.on('data',d=>{ffErr+=d.toString();});

    const maxFrame=clock==='fullAct'?total-1:row.frames-1;
    for(let f=0;f<total;f++){
      const poses=rt.posesFor(row,Math.max(0,Math.min(f,maxFrame)),table,bilingual,actNo);
      rt.paint(ctx,poses,width,height);
      if(effectiveShowCaps)drawSubtitle(ctx,rt,row,f,clock,width,height);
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

export function nativeWorkerCount(sceneCount,workers,defaultCount,env=process.env){
  const n=Number(env.CS336_NATIVE_WORKERS);
  const cap=Number.isInteger(n)&&n>=1?n:undefined;
  // An explicit pool request can use fewer workers, never more than the host cap.
  return Math.min(sceneCount,cap??Infinity,Math.max(1,workers??cap??defaultCount));
}

export async function renderScenesNative({
  projectRoot,bundlePath,scenes,table,actNo,clock='fullAct',showCaps=true,
  outPaths,workers,bitrate='8M',crf=18,fps=60,width=1920,height=1080,
}){
  if(!scenes.length)return;
  applyBackgroundPriority();
  const {ffmpegBin,useMjpegPipe,useNvenc}=selectNativePipeline(projectRoot);
  const cpuThreads=os.availableParallelism?.()??os.cpus().length;
  const defaultW=useNvenc?Math.min(6,Math.max(1,scenes.length)):Math.min(10,Math.max(2,Math.floor(cpuThreads/3)));
  const poolSize=nativeWorkerCount(scenes.length,workers,defaultW);

  // Distribute jobs round-robin by descending frame count (LPT scheduling) to minimize tail latency
  const indexed=scenes.map((row,i)=>({row,outPath:outPaths[i],frames:row.frames+(row.holdFrames??0)}))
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
  browserTools.applyGpuEnv();
  const {bundle}=await import('@remotion/bundler');
  const {openBrowser,renderMedia,selectComposition}=await import('@remotion/renderer');
  const browserExecutable=browserTools.localBrowser();
  const serveUrl=await bundle({
    entryPoint:path.join(projectRoot,'src','index.ts'),
    enableCaching:browserTools.writableDir(path.join(projectRoot,'node_modules')),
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
