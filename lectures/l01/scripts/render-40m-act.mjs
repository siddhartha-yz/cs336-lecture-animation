// Render a single L01 46-minute Act (1..7) at 1080p60 and mux locked English Orus audio.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {editFrames} from '../src/edits.mjs';
import browserTools from './local-browser.cjs';

browserTools.applyGpuEnv();

const actNo=Number(process.argv[2]);
assert.ok(Number.isInteger(actNo)&&actNo>=1&&actNo<=7,'Usage: node scripts/render-40m-act.mjs <1..7> [output.mp4]');

const cut=JSON.parse(fs.readFileSync(path.join('src','acts',`act${actNo}`,'cut.json'),'utf8'));
const frames=editFrames(cut);
const wavIn=path.resolve(`../../local/voice/l01/acts/act${actNo}.wav`);
assert.ok(fs.existsSync(wavIn),`Missing locked Act audio: ${wavIn}`);
const outMp4=path.resolve(process.argv[3]??`../../local/renders/l01/l01-40m-act${actNo}.mp4`);
fs.mkdirSync(path.dirname(outMp4),{recursive:true});

function run(bin,argv,capture=false){
  const p=spawnSync(bin,argv,{stdio:capture?['ignore','pipe','inherit']:'inherit',encoding:'utf8'});
  if(p.error||p.status!==0)throw p.error??Error(`${bin} failed: ${p.status??p.signal}`);
  return p.stdout;
}

run(process.execPath,['scripts/check-40m-act.mjs',String(actNo)]);

const tmpDir=fs.mkdtempSync(path.join(path.dirname(outMp4),`.act${actNo}-`));
try{
  const videoMp4=path.join(tmpDir,'picture.mp4');
  const paddedWav=path.join(tmpDir,'audio.wav');
  const candidateMp4=path.join(tmpDir,'out.mp4');
  const targetSec=(frames/cut.fps).toFixed(4);

  // Pad trailing silence if Act 7 has 90f closing hold, and trim exact frame clock
  run('ffmpeg',['-v','error','-nostdin','-y','-i',wavIn,
    '-af',`apad=whole_dur=${targetSec},atrim=0:${targetSec}`,
    '-ar','48000','-ac','1','-c:a','pcm_s16le',paddedWav]);

  run(process.execPath,['scripts/remotion-local.cjs','render','src/index.ts',`FullAct${actNo}`,videoMp4,
    '--muted','--codec=h264',...browserTools.videoEncodeCliFlags({bitrate:'8M',crf:18}),'--color-space=bt709',
    `--concurrency=${browserTools.defaultConcurrency()}`,'--log=warn']);

  run('ffmpeg',['-v','error','-nostdin','-y','-i',videoMp4,'-i',paddedWav,
    '-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','192k',
    '-metadata:s:a:0','language=eng','-movflags','+faststart',candidateMp4]);

  const {streams}=JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',candidateMp4],true));
  const [v,a]=streams;
  assert.equal(streams.length,2);
  assert.deepEqual([v.codec_name,v.width,v.height,v.avg_frame_rate,Number(v.nb_frames)],['h264',1920,1080,'60/1',frames]);
  assert.deepEqual([a.codec_name,a.channels,Number(a.sample_rate)],['aac',1,48000]);
  fs.renameSync(candidateMp4,outMp4);
  console.log(`RENDERED Act ${actNo} -> ${outMp4} (${frames}f / ${(frames/60).toFixed(2)}s / 1080p60)`);
}finally{
  fs.rmSync(tmpDir,{recursive:true,force:true});
}
