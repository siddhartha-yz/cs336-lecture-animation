import path from 'node:path';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {ff,rate,samplesPerFrame,timebase,run} from './media-clock.mjs';

// The overlap is centred on the signed Act boundary, not shifted four seconds
// earlier by each acrossfade. Keep the timeline in samples until FFmpeg.
export function scorePlan(music,actFrames,repo,musicDir){
  assert.equal(music.mode,'lyria');assert.equal(music.tracks.length,4);assert.equal(actFrames.length,7);
  assert.deepEqual(music.tracks.flatMap(t=>t.acts),[1,2,3,4,5,6,7],'Music movements must cover consecutive Acts exactly once');
  const overlap=4*rate;
  const parts=music.tracks.map((t,i)=>{
    const source=musicDir?path.resolve(musicDir,path.basename(t.file)):path.resolve(repo,t.file);
    assert.ok(fs.statSync(source).isFile(),'Missing music: '+source);
    const samples=t.acts.reduce((n,k)=>n+actFrames[k-1]*samplesPerFrame,0);
    return {source,samples:samples+(i?overlap/2:0)+(i<music.tracks.length-1?overlap/2:0)};
  });
  return {parts,overlap,total:actFrames.reduce((a,b)=>a+b,0)*samplesPerFrame};
}

// Wrap at an interior sample: end of tail→head crossfade joins the middle
// of the same source without a discontinuity when the unit loops.
export function loopUnit(source,unit){
  const seconds=Number(run('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',source]).trim());
  const edge=.5,overlap=3.5,end=seconds-2*edge;
  assert.ok(end>2*overlap,'Music unit too short to loop: '+source);
  const recipe=`[0:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=${edge}:${seconds-edge},asetpts=PTS-STARTPTS,asplit=3[m][t][h];`+
    `[m]atrim=${overlap}:${end-overlap},asetpts=PTS-STARTPTS[mid];[t]atrim=start=${end-overlap},asetpts=PTS-STARTPTS[tail];`+
    `[h]atrim=end=${overlap},asetpts=PTS-STARTPTS[head];[tail][head]acrossfade=d=${overlap}:c1=qsin:c2=qsin[join];`+
    '[mid][join]concat=n=2:v=0:a=1[out]';
  ff(['-i',source,'-filter_complex',recipe,'-map','[out]','-c:a','pcm_s16le',unit]);
}
export function buildScore(tmp,plan){
  const inputs=[],filters=[];
  for(const [i,p] of plan.parts.entries()){
    const unit=path.join(tmp,'music-unit-'+i+'.wav');loopUnit(p.source,unit);
    inputs.push('-stream_loop','-1','-i',unit);
    filters.push(`[${i}:a]atrim=end_sample=${p.samples},asetpts=N/SR/TB[m${i}]`);
  }
  let prev='m0';
  for(let i=1;i<plan.parts.length;i++){
    filters.push(`[${prev}][m${i}]acrossfade=ns=${plan.overlap}:c1=qsin:c2=qsin[j${i}]`);prev='j'+i;
  }
  filters.push(`[${prev}]afade=t=in:ns=120000,afade=t=out:ss=${plan.total-4*rate}:ns=${4*rate},atrim=end_sample=${plan.total}[score]`);
  const score=path.join(tmp,'score.wav');
  ff([...inputs,'-filter_complex',filters.join(';'),'-map','[score]','-c:a','pcm_s16le',score]);return score;
}
export function muxScored(picture,voice,score,out,mix,samples){
  assert.ok(Number.isFinite(mix.bed_db),'BGM bed_db missing');
  const eq=mix.voice_eq_cuts.map((rule,i)=>{
    const hit=/^(\d+(?:\.\d+)?)Hz\s+([-+]?[\d.]+)dB$/.exec(rule);
    assert.ok(hit,'Invalid voice EQ cut: '+rule);
    return `equalizer=f=${Number(hit[1])}:t=q:w=${i?1.4:1.2}:g=${Number(hit[2])}`;
  });
  const speech='[1:a]aformat=sample_rates=48000:channel_layouts=stereo'+(mix.sidechain_duck?',asplit=2[voice][key]':'[voice]');
  const bed='[2:a]highpass=f=55,'+[...eq,'volume='+mix.bed_db+'dB'].join(',')+(mix.sidechain_duck?'[bed];[bed][key]sidechaincompress=threshold=0.018:ratio=4.5:attack=45:release=650[duck]':'[duck]');
  const blend=`[voice][duck]amix=inputs=2:duration=first:normalize=0,atrim=end_sample=${samples},asetpts=N/SR/TB[mix]`;
  ff(['-i',picture,'-i',voice,'-i',score,'-filter_complex',[speech,bed,blend].join(';'),
    '-map','0:v:0','-map','[mix]','-c:v','copy','-c:a','aac','-b:a','224k',...timebase,
    '-metadata:s:a:0','language=eng','-movflags','+faststart',out]);
}
