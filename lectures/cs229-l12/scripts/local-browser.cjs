const {accessSync,statSync,constants}=require('node:fs');
const os=require('node:os');
const {delimiter,resolve}=require('node:path');

function usable(file){
  try{accessSync(file,constants.X_OK);return statSync(file).isFile();}catch{return false;}
}
function rwDevice(file){
  try{accessSync(file,constants.R_OK|constants.W_OK);return true;}catch{return false;}
}
function writableDir(dir){
  try{accessSync(dir,constants.W_OK);return true;}catch{return false;}
}
function hasNvidiaGpu(env=process.env,platform=process.platform){
  if(env.CS336_DISABLE_GPU==='1'||env.CS336_DISABLE_GPU==='true')return false;
  if(env.CS336_FORCE_GPU==='1'||env.CS336_FORCE_GPU==='true')return true;
  if(platform!=='linux')return false;
  try{accessSync('/proc/driver/nvidia/version',constants.R_OK);}catch{return false;}
  return rwDevice('/dev/nvidiactl')&&rwDevice('/dev/nvidia0');
}
function applyGpuEnv(env=process.env,platform=process.platform){
  if(!hasNvidiaGpu(env,platform))return env;
  env.__NV_PRIME_RENDER_OFFLOAD??='1';
  env.__GLX_VENDOR_LIBRARY_NAME??='nvidia';
  env.__VK_LAYER_NV_optimus??='NVIDIA_only';
  return env;
}
function defaultConcurrency(env=process.env,cpuThreads=(os.availableParallelism?.()??os.cpus().length)){
  const override=Number(env.REMOTION_CONCURRENCY);
  if(Number.isInteger(override)&&override>=1)return override;
  return Math.max(4,Math.min(16,Math.floor(cpuThreads*0.5)));
}
function localBrowser(){
  if(process.env.REMOTION_BROWSER){
    const file=resolve(process.env.REMOTION_BROWSER);
    if(!usable(file))throw Error('REMOTION_BROWSER must point to an executable browser: '+file);
    return file;
  }
  const binaries=['google-chrome','google-chrome-stable','chromium','chromium-browser'];
  for(const dir of (process.env.PATH??'').split(delimiter).filter(Boolean))
    for(const bin of binaries){
      const file=resolve(dir,bin);
      if(usable(file))return file;
    }
  throw Error('No local Chrome/Chromium. Set REMOTION_BROWSER to an existing browser executable.');
}
function hasFlag(args,name){
  return args.some(a=>a===name||a.startsWith(name+'='));
}
function gpuGlBackend(env=process.env){
  return env.REMOTION_GL||'vulkan';
}
function browserRenderOptions(env=process.env,platform=process.platform){
  if(!hasNvidiaGpu(env,platform))return {};
  return {chromeMode:'chrome-for-testing',chromiumOptions:{gl:gpuGlBackend(env)}};
}
function videoEncodeCliFlags({bitrate='8M',crf=18,x264Preset='veryfast',env=process.env,platform=process.platform}={}){
  if(hasNvidiaGpu(env,platform)){
    return ['--hardware-acceleration=if-possible',`--video-bitrate=${bitrate}`];
  }
  return ['--hardware-acceleration=disable',`--crf=${crf}`,`--x264-preset=${x264Preset}`];
}
function videoEncodeApiOptions({bitrate='8M',crf=17,x264Preset='veryfast',env=process.env,platform=process.platform}={}){
  if(hasNvidiaGpu(env,platform)){
    return {
      hardwareAcceleration:'if-possible',
      videoBitrate:bitrate,
      chromeMode:'chrome-for-testing',
      chromiumOptions:{gl:gpuGlBackend(env)},
    };
  }
  return {hardwareAcceleration:'disable',crf,x264Preset};
}
function ensureFlag(args,env=process.env,platform=process.platform){
  applyGpuEnv(env,platform);
  const out=[...args];
  if(!hasFlag(out,'--browser-executable'))out.push('--browser-executable='+localBrowser());
  const sub=out[0];
  const gpu=hasNvidiaGpu(env,platform);
  if(gpu&&(sub==='render'||sub==='still')){
    if(!hasFlag(out,'--chrome-mode'))out.push('--chrome-mode=chrome-for-testing');
    if(!hasFlag(out,'--gl'))out.push('--gl='+gpuGlBackend(env));
  }
  if(sub==='render'){
    if(!hasFlag(out,'--concurrency'))out.push('--concurrency='+defaultConcurrency(env));
    if(gpu&&!hasFlag(out,'--hardware-acceleration')&&!hasFlag(out,'--crf')&&
       !hasFlag(out,'--encoding-max-rate')&&!hasFlag(out,'--encoding-buffer-size')&&!hasFlag(out,'--x264-preset')){
      out.push('--hardware-acceleration=if-possible');
      if(!hasFlag(out,'--video-bitrate'))out.push('--video-bitrate=8M');
    }
  }
  return out;
}
module.exports={
  localBrowser,
  hasNvidiaGpu,
  applyGpuEnv,
  defaultConcurrency,
  writableDir,
  browserRenderOptions,
  videoEncodeCliFlags,
  videoEncodeApiOptions,
  ensureFlag,
};
