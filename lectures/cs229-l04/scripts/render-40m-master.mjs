// Join the 6 host-rendered act pictures and mux sample-exact dialogue + L08-restraint BGM.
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
const TOTAL_ACTS=6;
const args=process.argv.slice(2),[outputDir,musicDir,voiceDir]=args.filter(a=>!a.startsWith('--'));
const renders=path.resolve(outputDir??'../../local/renders/cs229-l04'),voice=path.resolve(voiceDir??'../../local/voice/cs229-l04/acts');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const briefPath='../../intake/cs229-l04/brief.json';
const brief=fs.existsSync(briefPath)?read(briefPath):{};
const cuts=Array.from({length:TOTAL_ACTS},(_,i)=>read(`src/acts/act${i+1}/cut.json`));
const frames=cuts.map(editFrames),total=frames.reduce((a,b)=>a+b),fps=cuts[0].fps;
const length=(total/fps).toFixed(6);
const plan=scorePlan(read('../../intake/cs229-l04/music.json'),frames,musicDir,fps,brief.act_bgm_map??null);
const dry=path.join(renders,'cs229-l04-40m-full.mp4');
const scored=plan.output?path.join(renders,plan.output):path.join(renders,'cs229-l04-40m-full-bgm.mp4');
const run=(bin,argv)=>execFileSync(bin,argv,{stdio:'inherit'});
const ff=(...argv)=>run('ffmpeg',['-v','error','-nostdin','-y',...argv]);
const bgmNormGain=file=>{try{const r=execFileSync('ffmpeg',['-hide_banner','-nostdin','-i',file,'-af','ebur128=framelog=quiet','-f','null','-'],{encoding:'utf8',stdio:['ignore','ignore','pipe']});const ms=[...r.matchAll(/\bI:\s*(-?\d+(?:\.\d+)?)\s*LUFS/g)];if(ms.length){const g=Math.max(-12,Math.min(12,-14.5-Number(ms.at(-1)[1])));if(Math.abs(g)>=0.15)return `,volume=${g>=0?'+':''}${g.toFixed(2)}dB,alimiter=limit=0.95:attack=5:release=50`;}}catch{}return '';};
const probe=file=>JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file],{encoding:'utf8'}));
if(!args.includes('--skip-check')&&process.env.CS336_SKIP_CHECK!=='1')run(process.execPath,['scripts/check-40m-all.mjs']);
run(process.execPath,['scripts/sync-master.mjs']);
const acts=cuts.map(c=>path.join(renders,`cs229-l04-40m-act${c.act}.mp4`));
acts.forEach((f,i)=>assert.ok(verifyVideoMp4(f,frames[i],fps),`Missing or mistimed Act ${i+1}: ${f}`));
for(const {file} of plan.tracks)assert.ok(fs.existsSync(file),'Missing Lyria movement: '+file);

fs.mkdirSync(renders,{recursive:true});
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'cs229-l04-master-'));
const stage=fs.mkdtempSync(path.join(renders,'.cs229-l04-master-'));
try{
  const video=path.join(tmp,'picture.mp4'),dialogue=path.join(tmp,'dialogue.pcm'),list=path.join(tmp,'acts.ffconcat');
  const entries=acts.map((file,i)=>{
    const name=`act${i+1}.mp4`;
    ff('-i',file,'-map','0:v:0','-c:v','copy','-video_track_timescale','90000',path.join(tmp,name));
    return `file '${name}'\nduration ${(frames[i]/fps).toFixed(6)}`;
  });
  fs.writeFileSync(list,'ffconcat version 1.0\n'+entries.join('\n')+'\n');
  ff('-f','concat','-safe','0','-i',list,'-c:v','copy','-video_track_timescale','90000',video);
  writeVoicePcm(dialogue,cuts,voice,tmp);
  const inputs=['-i',video,...pcmInput,'-i',dialogue];
  const brief=JSON.parse(fs.readFileSync(path.join(repoRoot,'intake','cs229-l04','brief.json'),'utf8'));
  const audioLang=brief.audio_language==='zh'?'zho':'eng';
  const encode=['-c:v','copy','-c:a','aac','-ar','48000','-metadata:s:a:0',`language=${audioLang}`,'-movflags','+faststart'];
  const dryTmp=path.join(stage,path.basename(dry));
  ff(...inputs,'-map','0:v:0','-map','1:a:0',...encode,'-b:a','192k',dryTmp);
  const verifyOut=(file,channels)=>{
    const {streams}=probe(file),v=streams.find(s=>s.codec_type==='video'),a=streams.find(s=>s.codec_type==='audio');
    assert.ok(verifyVideoMp4(file,total,fps)&&Number(v.start_time)===0,'Picture clock: '+file);
    assert.ok(a.codec_name==='aac'&&a.channels===channels&&Number(a.sample_rate)===48000&&
      Math.abs(Number(a.duration)-total/fps)<=1/fps,'Audio clock: '+file);
  };
  verifyOut(dryTmp,1);

  if(plan.tracks.length>0){
    const mixTmp=path.join(stage,path.basename(scored));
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
    let chain='';
    let curLabel='[2:a]';
    for(let i=1;i<plan.tracks.length;i++){
      const nxt=`[${2+i}:a]`;
      const outLbl=`[m${i}]`;
      chain+=`${curLabel}${nxt}${blend}${i===plan.tracks.length-1?'':outLbl+';'}`;
      curLabel=outLbl;
    }
    const fadeOutSt=Math.max(0,total/fps-3.2).toFixed(6);
    const bedTail=`atrim=end_sample=${total*48000/fps},afade=t=in:d=2.5,afade=t=out:st=${fadeOutSt}:d=3.2,`+
      ['highpass=f=80','equalizer=f=300:t=q:w=1.0:g=-4.0','equalizer=f=1200:t=q:w=1.0:g=-4.0','equalizer=f=2800:t=q:w=1.2:g=-3.5','lowpass=f=6500',`volume=${Math.min(plan.bed,-22.0)}dB`].join(',')+'[bed];';
    const music=plan.tracks.length===1?`[2:a]${bedTail}`:`${chain},${bedTail}`;
    const voiceFilter='[1:a]aformat=sample_rates=48000:channel_layouts=stereo';
    const duck=plan.duck? voiceFilter+',asplit=2[v][key];[bed][key]sidechaincompress=threshold=0.015:ratio=5.0:attack=35:release=900:makeup=1[bg];'
      : voiceFilter+'[v];[bed]anull[bg];';
    ff(...inputs,...scoreInputs,'-filter_complex',music+duck+'[v][bg]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[out]',
      '-map','0:v:0','-map','[out]',...encode,'-b:a','224k',mixTmp);
    verifyOut(mixTmp,2);
    fs.renameSync(dryTmp,dry);fs.renameSync(mixTmp,scored);
    console.log(`${dry}\n${scored}\n${total} frames @ ${fps} fps (${length}s); dialogue / ${plan.tracks.length}-movement mix.`);
  }else{
    fs.renameSync(dryTmp,dry);
    console.log(`${dry}\n${total} frames @ ${fps} fps (${length}s); dialogue master (music mode=none).`);
  }
}finally{fs.rmSync(tmp,{recursive:true,force:true});fs.rmSync(stage,{recursive:true,force:true});}
