// Stitch L01 7-Act 1080p60 MP4s with sample-exact lossless 48kHz PCM voice + 4-movement Lyria 3 score
// in a single clean AAC encode pass (zero video start_time shift, exact 60/1 fps).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {editFrames} from '../src/edits.mjs';

const rendersDir=path.resolve(process.argv[2]??'../../local/renders/l01');
const musicDir=path.resolve(process.argv[3]??'../../local/music/l01');
const voiceActsDir=path.resolve(process.argv[4]??'../../local/voice/l01/acts');
const dryMaster=path.join(rendersDir,'l01-40m-full.mp4');
const scoredMaster=path.join(rendersDir,'l01-40m-full-bgm.mp4');

function run(bin,argv,capture=false){
  const p=spawnSync(bin,argv,{stdio:capture?['ignore','pipe','inherit']:'inherit',encoding:'utf8'});
  if(p.error||p.status!==0)throw p.error??Error(`${bin} failed: ${p.status??p.signal}`);
  return p.stdout;
}

function taperTail(buf,samples=720){
  const total=buf.length>>1,n=Math.min(samples,total);
  for(let i=0;i<n;i++){
    const idx=(total-n+i)*2;
    const w=0.5*(1+Math.cos(Math.PI*(i+1)/n));
    buf.writeInt16LE(Math.round(buf.readInt16LE(idx)*w),idx);
  }
}

function taperHead(buf,samples=720){
  const total=buf.length>>1,n=Math.min(samples,total);
  for(let i=0;i<n;i++){
    const idx=i*2;
    const w=0.5*(1-Math.cos(Math.PI*(i+1)/n));
    buf.writeInt16LE(Math.round(buf.readInt16LE(idx)*w),idx);
  }
}

run(process.execPath,['scripts/check-40m-all.mjs']);

const actMp4s=[];
const actCuts=[];
const actFrames=[];
for(let k=1;k<=7;k++){
  const mp4=path.join(rendersDir,`l01-40m-act${k}.mp4`);
  assert.ok(fs.existsSync(mp4),`Missing Act ${k} MP4: ${mp4} (run node scripts/render-40m-act.mjs ${k} first)`);
  const cut=JSON.parse(fs.readFileSync(path.join('src','acts',`act${k}`,'cut.json'),'utf8'));
  actMp4s.push(mp4);
  actCuts.push(cut);
  actFrames.push(editFrames(cut));
}
const totalFrames=actFrames.reduce((a,b)=>a+b,0);
const exactDur=(totalFrames/60).toFixed(4);

const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'l01-master-'));
try{
  // 1. Strip audio from each Act MP4 to video-only MP4 so concat has zero AAC priming offset (start_time = 0.000000)
  const vOnlyMp4s=[];
  for(let k=1;k<=7;k++){
    const vo=path.join(tmp,`act${k}-v.mp4`);
    run('ffmpeg',['-v','error','-nostdin','-y','-i',actMp4s[k-1],'-an','-c:v','copy','-video_track_timescale','90000',vo]);
    vOnlyMp4s.push(vo);
  }
  const vList=path.join(tmp,'video.ffconcat');
  fs.writeFileSync(vList,'ffconcat version 1.0\n'+vOnlyMp4s.map(p=>`file '${p.replaceAll("'","'\\''")}'`).join('\n')+'\n');
  const masterVideo=path.join(tmp,'master-video.mp4');
  run('ffmpeg',['-v','error','-nostdin','-y','-f','concat','-safe','0','-i',vList,
    '-c:v','copy','-video_track_timescale','90000',masterVideo]);

  // 2. Build sample-exact 48kHz mono PCM voice directly from lossless local/voice/l01/acts/act<k>.wav
  const voiceWav=path.join(tmp,'voice.wav');
  const allPcmChunks=[];
  for(let k=1;k<=7;k++){
    const wavIn=path.join(voiceActsDir,`act${k}.wav`);
    assert.ok(fs.existsSync(wavIn),`Missing lossless Act ${k} voice WAV: ${wavIn}`);
    const rawIn=path.join(tmp,`act${k}.pcm`);
    run('ffmpeg',['-v','error','-nostdin','-y','-i',wavIn,'-f','s16le','-ar','48000','-ac','1','-c:a','pcm_s16le',rawIn]);
    const srcPcm=fs.readFileSync(rawIn);
    let cursor=0,prevHadHold=false;
    for(const s of actCuts[k-1].scenes){
      const needBytes=s.frames*1600;
      const slice=Buffer.alloc(needBytes,0);
      if(cursor<srcPcm.length)srcPcm.copy(slice,0,cursor,Math.min(srcPcm.length,cursor+needBytes));
      cursor+=needBytes;
      if(prevHadHold)taperHead(slice,720);
      const hold=s.holdFrames??0;
      if(hold>0){
        taperTail(slice,720);
        allPcmChunks.push(slice,Buffer.alloc(hold*1600,0));
        prevHadHold=true;
      }else{
        allPcmChunks.push(slice);
        prevHadHold=false;
      }
    }
  }
  const masterPcm=Buffer.concat(allPcmChunks);
  assert.equal(masterPcm.length,totalFrames*1600,'Master PCM byte length mismatch');
  const masterPcmPath=path.join(tmp,'master-voice.pcm');
  fs.writeFileSync(masterPcmPath,masterPcm);
  run('ffmpeg',['-v','error','-nostdin','-y','-f','s16le','-ar','48000','-ac','1','-i',masterPcmPath,
    '-ar','48000','-ac','1','-c:a','pcm_s16le',voiceWav]);

  // 3. Mux dry master (single AAC encode pass)
  const dryTmp=path.join(rendersDir,'.l01-40m-full.tmp.mp4');
  run('ffmpeg',['-v','error','-nostdin','-y','-i',masterVideo,'-i',voiceWav,
    '-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','192k','-ar','48000',
    '-metadata:s:a:0','language=eng','-movflags','+faststart',dryTmp]);
  fs.renameSync(dryTmp,dryMaster);
  console.log(`[Master Dry] ${dryMaster} (${totalFrames}f = ${exactDur}s)`);

  // 4. Mix 4-movement Lyria 3 score if present (single AAC encode pass directly from lossless PCM)
  const mFiles=['bgm-act1-3.mp3','bgm-act4-5.mp3','bgm-act6.mp3',
    fs.existsSync(path.join(musicDir,'bgm-act7-finale.mp3'))?'bgm-act7-finale.mp3':'bgm-act4.mp3']
    .map(f=>path.join(musicDir,f));
  if(mFiles.every(f=>fs.existsSync(f))){
    const cf=4.0;
    const durs=actFrames.map(f=>f/60);
    const mDurs=[durs[0]+durs[1]+durs[2]+cf/2,durs[3]+durs[4]+cf,durs[5]+cf,durs[6]+cf/2+2.0];
    const segs=[];
    for(let i=0;i<4;i++){
      const dur=Number(run('ffprobe',['-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',mFiles[i]],true).trim());
      const unit=path.join(tmp,`u${i}.wav`),seg=path.join(tmp,`seg${i}.wav`);
      run('ffmpeg',['-v','error','-nostdin','-y','-i',mFiles[i],'-i',mFiles[i],'-filter_complex',
        `[0:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0.5:${(dur-0.5).toFixed(2)},asetpts=PTS-STARTPTS[a0];`+
        `[1:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0.5:${(dur-0.5).toFixed(2)},asetpts=PTS-STARTPTS[a1];`+
        `[a0][a1]acrossfade=d=3.5:c1=tri:c2=tri[out]`,'-map','[out]','-c:a','pcm_s16le',unit]);
      run('ffmpeg',['-v','error','-nostdin','-y','-stream_loop','-1','-i',unit,'-t',mDurs[i].toFixed(3),'-ar','48000','-ac','2','-c:a','pcm_s16le',seg]);
      segs.push(seg);
    }
    const scoreWav=path.join(tmp,'score.wav');
    const fadeSt=Math.max(0,Number(exactDur)-3.2).toFixed(3);
    run('ffmpeg',['-v','error','-nostdin','-y','-i',segs[0],'-i',segs[1],'-i',segs[2],'-i',segs[3],'-filter_complex',
      `[0:a][1:a]acrossfade=d=${cf}:c1=tri:c2=tri[m12];[m12][2:a]acrossfade=d=${cf}:c1=tri:c2=tri[m123];`+
      `[m123][3:a]acrossfade=d=${cf}:c1=tri:c2=tri,atrim=0:${exactDur},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=2.5,afade=t=out:st=${fadeSt}:d=3.0[score]`,
      '-map','[score]','-c:a','pcm_s16le',scoreWav]);
    const bgmTmp=path.join(rendersDir,'.l01-40m-full-bgm.tmp.mp4');
    run('ffmpeg',['-v','error','-nostdin','-y','-i',masterVideo,'-i',voiceWav,'-i',scoreWav,'-filter_complex',
      '[1:a]aformat=sample_rates=48000:channel_layouts=stereo,asplit=2[vm][vsc];'+
      '[2:a]aformat=sample_rates=48000:channel_layouts=stereo,highpass=f=55,equalizer=f=250:t=q:w=1.2:g=-3.0,equalizer=f=2200:t=q:w=1.4:g=-2.5,volume=-18.5dB[bpre];'+
      '[bpre][vsc]sidechaincompress=threshold=0.018:ratio=4.5:attack=45:release=650:makeup=1[bduck];'+
      `[vm][bduck]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,atrim=0:${exactDur},asetpts=PTS-STARTPTS[aout]`,
      '-map','0:v:0','-map','[aout]','-c:v','copy','-c:a','aac','-b:a','224k','-ar','48000','-metadata:s:a:0','language=eng','-movflags','+faststart',bgmTmp]);
    fs.renameSync(bgmTmp,scoredMaster);
    console.log(`[Master Scored] ${scoredMaster} (${totalFrames}f = ${exactDur}s)`);
  }

  // 5. Verify exact 60/1 video & zero start_time shift on final masters
  for(const mp4 of [dryMaster,scoredMaster].filter(f=>fs.existsSync(f))){
    const info=JSON.parse(run('ffprobe',['-v','error','-show_streams','-show_entries','format=duration','-of','json',mp4],true));
    const v=info.streams.find(s=>s.codec_type==='video');
    assert.equal(v.avg_frame_rate,'60/1',`${mp4}: expected exact 60/1 fps, got ${v.avg_frame_rate}`);
    assert.equal(Number(v.nb_frames),totalFrames,`${mp4}: expected ${totalFrames} frames, got ${v.nb_frames}`);
    assert.ok(Math.abs(Number(v.start_time??0))<0.002,`${mp4}: unexpected video start_time ${v.start_time}`);
    const driftMs=Math.abs(Number(info.format.duration)-totalFrames/60)*1000;
    console.log(`[Verify] ${path.basename(mp4)}: fps=${v.avg_frame_rate} frames=${v.nb_frames} start_time=${v.start_time} dur=${Number(info.format.duration).toFixed(4)}s (delta=${driftMs.toFixed(1)}ms)`);
  }
}finally{
  fs.rmSync(tmp,{recursive:true,force:true});
}
