// Join the seven host-rendered pictures. Encode each master's audio once from signed PCM.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {editFrames} from '../src/edits.mjs';
import {applyBackgroundPriority,verifyVideoMp4} from './render-native-canvas.mjs';
import {pcmInput,writeVoicePcm} from './voice-clock.mjs';
import {crossfade,scorePlan} from './score-plan.mjs';

applyBackgroundPriority();
const args=process.argv.slice(2),[outputDir,musicDir,voiceDir]=args.filter(a=>!a.startsWith('--'));
const renders=path.resolve(outputDir??'../../local/renders/l16'),voice=path.resolve(voiceDir??'../../local/voice/l16/acts');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const cuts=Array.from({length:7},(_,i)=>read(`src/acts/act${i+1}/cut.json`));
const frames=cuts.map(editFrames),total=frames.reduce((a,b)=>a+b),fps=cuts[0].fps;
const length=(total/fps).toFixed(6);
const plan=scorePlan(read('../../intake/l16/music.json'),frames,musicDir,fps);
const dry=path.join(renders,'l16-40m-full.mp4'),scored=path.join(renders,plan.output);
const run=(bin,args)=>execFileSync(bin,args,{stdio:'inherit'});
const ff=(...args)=>run('ffmpeg',['-v','error','-nostdin','-y',...args]);
const bgmNormGain=file=>{try{const r=execFileSync('ffmpeg',['-hide_banner','-nostdin','-i',file,'-af','ebur128=framelog=quiet','-f','null','-'],{encoding:'utf8',stdio:['ignore','ignore','pipe']});const ms=[...r.matchAll(/\bI:\s*(-?\d+(?:\.\d+)?)\s*LUFS/g)];if(ms.length){const g=Math.max(-12,Math.min(12,-14.5-Number(ms.at(-1)[1])));if(Math.abs(g)>=0.15)return `,volume=${g>=0?'+':''}${g.toFixed(2)}dB,alimiter=limit=0.95:attack=5:release=50`;}}catch{}return '';};
const probe=file=>JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file],{encoding:'utf8'}));
if(!args.includes('--skip-check')&&process.env.CS336_SKIP_CHECK!=='1')run(process.execPath,['scripts/check-40m-all.mjs']);
run(process.execPath,['scripts/sync-master.mjs']); // Final assembly is the only full-index equality gate.
const acts=cuts.map(c=>path.join(renders,`l16-40m-act${c.act}.mp4`));
acts.forEach((f,i)=>assert.ok(verifyVideoMp4(f,frames[i],fps),`Missing or mistimed Act ${i+1}: ${f}`));
for(const {file} of plan.tracks)assert.ok(fs.existsSync(file),'Missing Lyria movement: '+file);

const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'l16-master-'));
const stage=fs.mkdtempSync(path.join(renders,'.l16-master-'));
try{
  const video=path.join(tmp,'picture.mp4'),dialogue=path.join(tmp,'dialogue.pcm'),list=path.join(tmp,'acts.ffconcat');
  // Drop each AAC stream before concat: priming belongs to the act review file, not the master.
  const entries=acts.map((file,i)=>{
    const name=`act${i+1}.mp4`;
    ff('-i',file,'-map','0:v:0','-c:v','copy','-video_track_timescale','90000',path.join(tmp,name));
    return `file '${name}'\nduration ${(frames[i]/fps).toFixed(6)}`;
  });
  fs.writeFileSync(list,'ffconcat version 1.0\n'+entries.join('\n')+'\n');
  ff('-f','concat','-safe','0','-i',list,'-c:v','copy','-video_track_timescale','90000',video);
  writeVoicePcm(dialogue,cuts,voice,tmp);
  const inputs=['-i',video,...pcmInput,'-i',dialogue];
  const encode=['-c:v','copy','-c:a','aac','-ar','48000','-metadata:s:a:0','language=eng','-movflags','+faststart'];
  const dryTmp=path.join(stage,path.basename(dry)),mixTmp=path.join(stage,path.basename(scored));
  ff(...inputs,'-map','0:v:0','-map','1:a:0',...encode,'-b:a','192k',dryTmp);

  // Rotate each trimmed movement into a seamless loop (middle + tail×head overlap).
  const scoreInputs=plan.tracks.flatMap(({file,seconds},i)=>{
    const end=Number(probe(file).format.duration)-.5, seam=3.5;
    assert.ok(end>.5+2*seam,'Movement too short to loop: '+file);
    const unit=path.join(tmp,`movement${i+1}.wav`);
    ff('-i',file,'-filter_complex',
      `[0:a]aformat=sample_rates=48000:channel_layouts=stereo${bgmNormGain(file)},asplit=3[x][y][z];`+
      `[x]atrim=${.5+seam}:${end-seam},asetpts=PTS-STARTPTS[body];`+
      `[y]atrim=${end-seam}:${end},asetpts=PTS-STARTPTS[tail];[z]atrim=0.5:${.5+seam},asetpts=PTS-STARTPTS[head];`+
      `[tail][head]acrossfade=d=${seam}:c1=qsin:c2=qsin[seam];[body][seam]concat=n=2:v=0:a=1[out]`,
      '-map','[out]','-c:a','pcm_s16le',unit);
    return ['-stream_loop','-1','-t',seconds.toFixed(6),'-i',unit];
  });
  const blend=`acrossfade=d=${crossfade}:c1=qsin:c2=qsin`;
  const music=`[2:a][3:a]${blend}[ab];[ab][4:a]${blend}[abc];[abc][5:a]${blend},`+
    `atrim=end_sample=${total*48000/fps},afade=t=in:d=2.5,afade=t=out:st=${(total/fps-3.2).toFixed(6)}:d=3.2,`+
    ['highpass=f=80','equalizer=f=300:t=q:w=1.0:g=-4.0','equalizer=f=1200:t=q:w=1.0:g=-4.0','equalizer=f=2800:t=q:w=1.2:g=-3.5','lowpass=f=6500',`volume=${Math.min(plan.bed,-22.0)}dB`].join(',')+'[bed];';
  const voiceFilter='[1:a]aformat=sample_rates=48000:channel_layouts=stereo';
  const duck=plan.duck? voiceFilter+',asplit=2[v][key];[bed][key]sidechaincompress=threshold=0.015:ratio=5.0:attack=35:release=900:makeup=1[bg];'
    : voiceFilter+'[v];[bed]anull[bg];';
  ff(...inputs,...scoreInputs,'-filter_complex',music+duck+'[v][bg]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[out]',
    '-map','0:v:0','-map','[out]',...encode,'-b:a','224k',mixTmp);
  for(const [file,channels] of [[dryTmp,1],[mixTmp,2]]){
    const {streams}=probe(file),v=streams.find(s=>s.codec_type==='video'),a=streams.find(s=>s.codec_type==='audio');
    assert.ok(verifyVideoMp4(file,total,fps)&&Number(v.start_time)===0,'Picture clock: '+file);
    assert.ok(a.codec_name==='aac'&&a.channels===channels&&Number(a.sample_rate)===48000&&
      Math.abs(Number(a.duration)-total/fps)<=1/fps,'Audio clock: '+file);
  }
  fs.renameSync(dryTmp,dry);fs.renameSync(mixTmp,scored);
  console.log(`${dry}\n${scored}\n${total} frames @ ${fps} fps (${length}s); dialogue / four-movement mix.`);
}finally{fs.rmSync(tmp,{recursive:true,force:true});fs.rmSync(stage,{recursive:true,force:true});}
