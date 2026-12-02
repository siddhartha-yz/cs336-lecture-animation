// Stitch L01 7-Act 1080p60 MP4s and mix 4-movement Lyria 3 score in a single clean 48kHz AAC pass.
// Supports --skip-check and caches the assembled 4-movement score WAV by input/duration digest.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {editFrames} from '../src/edits.mjs';

const rawArgs=process.argv.slice(2);
const posArgs=rawArgs.filter(a=>!a.startsWith('--'));
const skipCheck=rawArgs.includes('--skip-check')||process.env.CS336_SKIP_CHECK==='1';

const rendersDir=path.resolve(posArgs[0]??'../../local/renders/l01');
const musicDir=path.resolve(posArgs[1]??'../../local/music/l01');
const dryMaster=path.join(rendersDir,'l01-40m-full.mp4');
const scoredMaster=path.join(rendersDir,'l01-40m-full-bgm.mp4');

function run(bin,argv,capture=false){
  const p=spawnSync(bin,argv,{stdio:capture?['ignore','pipe','inherit']:'inherit',encoding:'utf8'});
  if(p.error||p.status!==0)throw p.error??Error(`${bin} failed: ${p.status??p.signal}`);
  return p.stdout;
}

function runAsync(bin,argv){
  return new Promise((resolve,reject)=>{
    const p=spawn(bin,argv,{stdio:['ignore','ignore','pipe']});
    let err='';
    p.stderr.on('data',d=>{err+=d.toString();});
    p.on('error',reject);
    p.on('close',code=>code===0?resolve():reject(Error(`${bin} failed (${code}): ${err.trim()}`)));
  });
}

if(!skipCheck){
  run(process.execPath,['scripts/check-40m-all.mjs']);
}

const actMp4s=[];
const actFrames=[];
for(let k=1;k<=7;k++){
  const mp4=path.join(rendersDir,`l01-40m-act${k}.mp4`);
  assert.ok(fs.existsSync(mp4),`Missing Act ${k} MP4: ${mp4} (run node scripts/render-40m-act.mjs ${k} first)`);
  const cut=JSON.parse(fs.readFileSync(path.join('src','acts',`act${k}`,'cut.json'),'utf8'));
  actMp4s.push(mp4);
  actFrames.push(editFrames(cut));
}
const totalFrames=actFrames.reduce((a,b)=>a+b,0);
const exactDur=(totalFrames/60).toFixed(4);

const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'l01-master-'));
try{
  // Extract concatenated PCM voice from per-Act MP4s and remux clean 60/1 video + single-encode AAC
  const vList=path.join(tmp,'video.ffconcat');
  fs.writeFileSync(vList,'ffconcat version 1.0\n'+actMp4s.map(p=>`file '${p.replaceAll("'","'\\''")}'`).join('\n')+'\n');

  const voiceWav=path.join(tmp,'voice.wav');
  const filterInputs=actMp4s.flatMap(p=>['-i',p]);
  const concatAudio=actMp4s.map((_,i)=>`[${i}:a:0]`).join('')+`concat=n=${actMp4s.length}:v=0:a=1,aresample=48000,apad=whole_dur=${exactDur},atrim=0:${exactDur},asetpts=PTS-STARTPTS[vout]`;
  run('ffmpeg',['-v','error','-nostdin','-y',...filterInputs,'-filter_complex',concatAudio,'-map','[vout]','-ac','1','-c:a','pcm_s16le',voiceWav]);

  const dryTmp=path.join(rendersDir,'.l01-40m-full.tmp.mp4');
  run('ffmpeg',['-v','error','-nostdin','-y','-f','concat','-safe','0','-i',vList,'-i',voiceWav,
    '-map','0:v:0','-map','1:a:0','-c:v','copy','-video_track_timescale','90000',
    '-c:a','aac','-b:a','192k','-ar','48000','-metadata:s:a:0','language=eng','-movflags','+faststart',dryTmp]);
  fs.renameSync(dryTmp,dryMaster);
  console.log(`[Master Dry] ${dryMaster} (${totalFrames}f = ${exactDur}s)`);

  // Mix 4-movement Lyria 3 score if present (parallel unit build + content-hash cached score WAV)
  const mFiles=['bgm-act1-3.mp3','bgm-act4-5.mp3','bgm-act6.mp3',
    fs.existsSync(path.join(musicDir,'bgm-act7-finale.mp3'))?'bgm-act7-finale.mp3':'bgm-act4.mp3']
    .map(f=>path.join(musicDir,f));
  if(mFiles.every(f=>fs.existsSync(f))){
    const cf=4.0;
    const durs=actFrames.map(f=>f/60);
    const mDurs=[durs[0]+durs[1]+durs[2]+cf/2,durs[3]+durs[4]+cf,durs[5]+cf,durs[6]+cf/2+2.0];

    const scoreSig=crypto.createHash('sha256').update(JSON.stringify({
      exactDur,cf,mDurs:mDurs.map(x=>x.toFixed(3)),
      files:mFiles.map(f=>{const st=fs.statSync(f);return [path.basename(f),st.size,Math.trunc(st.mtimeMs)];}),
    })).digest('hex').slice(0,16);
    const scoreCacheDir=path.join(musicDir,'.score-cache');
    fs.mkdirSync(scoreCacheDir,{recursive:true});
    const scoreWav=path.join(scoreCacheDir,`score-${scoreSig}.wav`);

    if(fs.existsSync(scoreWav)){
      console.log(`[Score Cache] Reusing cached 4-movement score: ${scoreWav}`);
    }else{
      const units=await Promise.all(mFiles.map(async (mf,i)=>{
        const dur=Number(run('ffprobe',['-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',mf],true).trim());
        const unit=path.join(tmp,`u${i}.wav`);
        await runAsync('ffmpeg',['-v','error','-nostdin','-y','-i',mf,'-i',mf,'-filter_complex',
          `[0:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0.5:${(dur-0.5).toFixed(2)},asetpts=PTS-STARTPTS[a0];`+
          `[1:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0.5:${(dur-0.5).toFixed(2)},asetpts=PTS-STARTPTS[a1];`+
          `[a0][a1]acrossfade=d=3.5:c1=tri:c2=tri[out]`,'-map','[out]','-c:a','pcm_s16le',unit]);
        return unit;
      }));
      // Stream-loop each unit directly into the 4-movement acrossfade graph (eliminates 4 large intermediate seg WAVs)
      const fadeSt=Math.max(0,Number(exactDur)-3.2).toFixed(3);
      const scoreTmp=path.join(scoreCacheDir,`.score-${scoreSig}.${process.pid}.wav`);
      run('ffmpeg',[
        '-v','error','-nostdin','-y',
        '-stream_loop','-1','-t',mDurs[0].toFixed(3),'-i',units[0],
        '-stream_loop','-1','-t',mDurs[1].toFixed(3),'-i',units[1],
        '-stream_loop','-1','-t',mDurs[2].toFixed(3),'-i',units[2],
        '-stream_loop','-1','-t',mDurs[3].toFixed(3),'-i',units[3],
        '-filter_complex',
        `[0:a][1:a]acrossfade=d=${cf}:c1=tri:c2=tri[m12];[m12][2:a]acrossfade=d=${cf}:c1=tri:c2=tri[m123];`+
        `[m123][3:a]acrossfade=d=${cf}:c1=tri:c2=tri,atrim=0:${exactDur},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=2.5,afade=t=out:st=${fadeSt}:d=3.0[score]`,
        '-map','[score]','-ar','48000','-ac','2','-c:a','pcm_s16le',scoreTmp,
      ]);
      fs.renameSync(scoreTmp,scoreWav);
      for(const f of fs.readdirSync(scoreCacheDir)){
        if(f.startsWith('score-')&&f!==`score-${scoreSig}.wav`)fs.rmSync(path.join(scoreCacheDir,f),{force:true});
      }
    }

    const bgmTmp=path.join(rendersDir,'.l01-40m-full-bgm.tmp.mp4');
    run('ffmpeg',['-v','error','-nostdin','-y','-i',dryMaster,'-i',voiceWav,'-i',scoreWav,'-filter_complex',
      '[1:a]aformat=sample_rates=48000:channel_layouts=stereo,asplit=2[vm][vsc];'+
      '[2:a]aformat=sample_rates=48000:channel_layouts=stereo,highpass=f=55,equalizer=f=250:t=q:w=1.2:g=-3.0,equalizer=f=2200:t=q:w=1.4:g=-2.5,volume=-18.5dB[bpre];'+
      '[bpre][vsc]sidechaincompress=threshold=0.018:ratio=4.5:attack=45:release=650:makeup=1[bduck];'+
      `[vm][bduck]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,atrim=0:${exactDur},asetpts=PTS-STARTPTS[aout]`,
      '-map','0:v:0','-map','[aout]','-c:v','copy','-c:a','aac','-b:a','224k','-ar','48000','-metadata:s:a:0','language=eng','-movflags','+faststart',bgmTmp]);
    fs.renameSync(bgmTmp,scoredMaster);
    console.log(`[Master Scored] ${scoredMaster} (${totalFrames}f = ${exactDur}s)`);
  }
}finally{
  fs.rmSync(tmp,{recursive:true,force:true});
}
