// The public Remotion composition has frame-burned captions and needs no audio.
// Only this local review export opens Gemini's private voice directory.
import {mkdtempSync, mkdirSync, readFileSync, renameSync, rmSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import browserTools from './local-browser.cjs';

browserTools.applyGpuEnv();

const arg=process.argv.slice(2);
if (arg.length>2) throw Error('Usage: npm run render:pilot -- [voice-directory] [output.mp4]');
const voice=resolve(arg[0]??'../../local/voice/l01-pilot'), out=resolve(arg[1]??'../../local/renders/l01/l01-pilot.mp4');
const manifest=join(voice,'voice-manifest.json');
function run(bin,args,capture=false) {
  const p=spawnSync(bin,args,{stdio:capture?['ignore','pipe','inherit']:'inherit',encoding:'utf8'});
  if(p.error || p.status!==0)throw p.error??Error(bin+' failed ('+(p.status??p.signal)+')');
  return p.stdout;
}
function streams(file){
  return JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',file],true)).streams;
}
run(process.execPath,['scripts/check-pilot.mjs',manifest]);
const cut=JSON.parse(readFileSync('src/data/pilot.json','utf8')),frames=cut.scenes.reduce((n,r)=>n+r.frames,0);
const wav=join(voice,JSON.parse(readFileSync(manifest,'utf8')).full_wav);
const [pcm]=streams(wav);
if(pcm.codec_name!=='pcm_s16le'||pcm.sample_rate!=='48000'||pcm.channels!==1||
    Math.abs(Number(pcm.duration)*cut.fps-frames)>.5) throw Error('Expected the locked 48 kHz mono pilot WAV at the cut duration');
mkdirSync(dirname(out),{recursive:true});
const tmp=mkdtempSync(join(dirname(out),'.pilot-'));
try{
  const video=join(tmp,'picture.mp4'),candidate=join(tmp,'preview.mp4');
  run(process.execPath,['scripts/remotion-local.cjs','render','src/index.ts','Pilot',video,
    '--muted','--codec=h264',...browserTools.videoEncodeCliFlags({bitrate:'8M',crf:17}),'--color-space=bt709',
    `--concurrency=${browserTools.defaultConcurrency()}`,'--log=warn']);
  // Do not round or stretch the source. Its tail extends 7 ms beyond the last
  // video frame boundary; mapping the whole WAV retains those samples.
  run('ffmpeg',['-v','error','-nostdin','-i',video,'-i',wav,'-map','0:v:0','-map','1:a:0',
    '-c:v','copy','-c:a','aac','-b:a','192k','-metadata:s:a:0','language=zho','-movflags','+faststart',candidate]);
  const tracks=streams(candidate),v=tracks.find(s=>s.codec_type==='video'),a=tracks.find(s=>s.codec_type==='audio');
  if(tracks.length!==2||v?.width!==1920||v.height!==1080||Number(v.nb_frames)!==frames||
    v.avg_frame_rate!==cut.fps+'/1'||v.codec_name!=='h264'||a?.codec_name!=='aac'||a.channels!==pcm.channels||
    a.sample_rate!==pcm.sample_rate||Number(v.start_time)!==0||Number(a.start_time)!==0||
    Math.abs(Number(a.duration)-Number(pcm.duration))>.001)throw Error('Rendered streams no longer match the pilot');
  renameSync(candidate,out);
  console.log(out+' · '+frames+'f / 1080p60 · 48 kHz mono AAC');
}finally{rmSync(tmp,{recursive:true,force:true});}
