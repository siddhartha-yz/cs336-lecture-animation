// FFmpeg joins operate on whole frames and 800-sample audio blocks (48 kHz/60).
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {pictureFrames,postRollFrames} from '../src/edits.mjs';

export const fps=60,rate=48000,samplesPerFrame=800;
export const timebase=['-video_track_timescale','90000','-movie_timescale','48000'];
export function run(bin,args,options={}){
  const p=spawnSync(bin,args,{encoding:'utf8',stdio:['ignore','pipe','pipe'],...options});
  if(p.error||p.status!==0)throw p.error??Error(`${bin} failed (${p.status??p.signal}): ${p.stderr?.trim()}`);return p.stdout;
}
export const ff=args=>run('ffmpeg',['-v','error','-nostdin','-y',...args]);
const probe=p=>JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',p])).streams;
export function verifyAV(file,frames,channels){
  const streams=probe(file),v=streams.find(s=>s.codec_type==='video'),a=streams.find(s=>s.codec_type==='audio');
  assert.equal(streams.length,2,file+': expected exactly one video and one audio stream');
  assert.ok(v&&a,file+': missing picture or audio');
  assert.deepEqual([v.codec_name,v.width,v.height,v.avg_frame_rate,Number(v.nb_frames)],
    ['h264',1920,1080,'60/1',frames],file+': wrong video clock');
  assert.deepEqual([a.codec_name,Number(a.sample_rate),a.channels],['aac',rate,channels],file+': wrong audio format');
  for(const s of [v,a]){
    assert.equal(s.start_pts,0,file+': nonzero '+s.codec_type+' start PTS');
    const [n,d]=s.time_base.split('/').map(Number);
    assert.equal(s.duration_ts*n*fps,frames*d,file+': '+s.codec_type+' end does not match signed frame count');
  }
  return {frames,start_time:v.start_time,driftMs:0};
}
export function concatList(file,files,frames){
  assert.equal(files.length,frames.length);
  // The concat demuxer uses microseconds. Round ABSOLUTE boundaries, not
  // independent clip durations, so 84 clip joins never accumulate a tick.
  let cursor=0;
  const lines=files.map((p,i)=>{
    const begin=Math.round(cursor*1e6/fps);cursor+=frames[i];
    const micros=Math.round(cursor*1e6/fps)-begin;
    return "file '"+path.resolve(p).replaceAll("'","'\\''")+"'\nduration "+(micros/1e6).toFixed(6);
  });
  fs.writeFileSync(file,'ffconcat version 1.0\n'+lines.join('\n')+'\n');
}
export function stitchVideo(tmp,label,files,frames){
  const list=path.join(tmp,label+'.ffconcat'),out=path.join(tmp,label+'.mp4');
  concatList(list,files,frames);
  ff(['-f','concat','-safe','0','-i',list,'-map','0:v:0','-c:v','copy',...timebase,out]);
  return out;
}

// Read the signed cue WAVs: the raw Act recordings have extra trailing samples.
// Refuse partial audio instead of silently padding or tapering a spoken word.
export function writeDialogue(tmp,rows,manifest,voiceDir){
  const signed=new Map(manifest.cues.map(c=>[c.id,c]));
  const files=[],lengths=[];let silence;
  for(const row of rows){
    const cue=signed.get(row.id);assert.ok(cue,row.id+': absent from voice manifest');assert.equal(cue.frames,row.frames);
    const file=path.resolve(voiceDir,cue.wav),[a]=probe(file);
    assert.deepEqual([a.codec_name,Number(a.sample_rate),a.channels,a.time_base,a.duration_ts],
      ['pcm_s16le',rate,1,'1/48000',row.frames*samplesPerFrame],row.id+': WAV does not match signed cue');
    files.push(file);lengths.push(row.frames);
    if(postRollFrames(row)){
      assert.equal(row.holdFrames,180);assert.equal(row.kind,'question');
      if(!silence){silence=path.join(tmp,'ponder.wav');ff(['-f','lavfi','-i','anullsrc=r=48000:cl=mono','-af','atrim=end_sample=144000','-c:a','pcm_s16le',silence]);}
      files.push(silence);lengths.push(row.holdFrames);
    }
  }
  const out=path.join(tmp,'voice.wav'),list=path.join(tmp,'voice.ffconcat');
  concatList(list,files,lengths);
  ff(['-f','concat','-safe','0','-i',list,'-af','asetpts=N/SR/TB','-c:a','pcm_s16le',out]);
  const samples=rows.reduce((n,s)=>n+pictureFrames(s)*samplesPerFrame,0);
  assert.equal(probe(out)[0].duration_ts,samples,'Assembled dialogue is not sample-exact');
  return out;
}
export function muxDry(picture,voice,out){
  ff(['-i',picture,'-i',voice,'-map','0:v:0','-map','1:a:0',
    '-c:v','copy','-c:a','aac','-b:a','192k',...timebase,
    '-metadata:s:a:0','language=eng','-movflags','+faststart',out]);
}
