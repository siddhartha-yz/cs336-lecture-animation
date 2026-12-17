// Convert the signed take once per act. A short or stale WAV must not turn into silent speech.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {editFrames} from '../src/edits.mjs';
const RATE=48000, BYTES_PER_FRAME=2*RATE/60;
export const pcmInput=['-f','s16le','-ar',String(RATE),'-ac','1'];
function taper(buf,tail){
  const n=Math.min(720,buf.length/2);
  for(let i=0;i<n;i++){
    const index=tail?buf.length-2*n+2*i:2*i;
    const ramp=(1-Math.cos(Math.PI*(i+1)/n))/2;
    buf.writeInt16LE(Math.round(buf.readInt16LE(index)*(tail?1-ramp:ramp)),index);
  }
}
export function writeVoicePcm(out, cuts, voiceActsDir, tmp) {
  const fd=fs.openSync(out,'w'),raw=path.join(tmp,'act-input.pcm');
  try {
    for(const cut of cuts){
      const wav=path.join(voiceActsDir,`act${cut.act}.wav`);
      execFileSync('ffmpeg',['-v','error','-nostdin','-y','-i',wav,...pcmInput,'-c:a','pcm_s16le',raw]);
      const input=fs.readFileSync(raw);
      assert.equal(input.length,cut.scenes.reduce((n,s)=>n+s.frames,0)*BYTES_PER_FRAME,`Voice clock differs from ${wav}`);
      let cursor=0,afterHold=false;
      for(const s of cut.scenes){
        const end=cursor+s.frames*BYTES_PER_FRAME,voice=input.subarray(cursor,end);
        if(afterHold)taper(voice,false);
        afterHold=(s.holdFrames??0)>0;
        if(afterHold)taper(voice,true);
        fs.writeFileSync(fd,voice);
        if(afterHold)fs.writeFileSync(fd,Buffer.alloc(s.holdFrames*BYTES_PER_FRAME));
        cursor=end;
      }
    }
  }finally{fs.closeSync(fd);fs.rmSync(raw,{force:true});}
  assert.equal(fs.statSync(out).size,cuts.reduce((n,c)=>n+editFrames(c),0)*BYTES_PER_FRAME,'Padded PCM clock');
}
