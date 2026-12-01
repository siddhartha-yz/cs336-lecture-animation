// The public clock is complete without audio. The local renderer also matches
// both signed acts, including the absolute dry-voice boundary between them.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readClock,readCut} from './sidecars.mjs';
const cut=readCut('act2-3'),full=readClock('zh-review'),act1=readCut('act1');
const lengths=[[725,1279,721,1282,968],[1285,1408,1576,1707,1234]];
const ids=[['encode_order_q','encode_min_rank','decode_bytes','invalid_utf8','errors_replace'],
  ['regex_why','regex_split','special_tokens','vocab_tradeoff','vocab_surgery']];
assert.equal(cut.fps,60);
assert.deepEqual(full.scenes,[...act1.scenes,...cut.scenes]);
assert.deepEqual(cut.scenes.map(r=>r.id),ids.flat());
assert.deepEqual(cut.scenes.map(r=>r.frames),lengths.flat());
const ref=process.argv[2]&&JSON.parse(readFileSync(process.argv[2],'utf8'));
if(ref)assert.deepEqual([ref.model,ref.voice,ref.fps],['gemini-3.8-flash-tts','Orus',60]);
let dry=9141,lines=0;
for(const [i,names] of ids.entries()){
  const start=dry,act=ref&&ref.acts['act'+(i+2)];
  if(ref)assert.deepEqual([act.start_frame,act.cues],[start,names]);
  for(const name of names){
    const r=cut.scenes.find(s=>s.id===name);
    assert.ok(r.beats.length&&r.captions.length,name);
    for(const {cue,wordFrame} of r.beats){
      assert.ok(r.captions.some(([a,b])=>a-9<=wordFrame&&wordFrame<b+9),name+': '+cue);
    }
    if(ref){
      const wav=ref.cues.find(c=>c.id===name);
      assert.deepEqual([wav.start_frame,wav.end_frame,wav.frames],[dry,dry+r.frames,r.frames],name);
      assert.equal(r.captions.map(c=>c[2]).join('').replace(/\s/g,''),wav.sub.replace(/\s/g,''),name+' locked subtitle');
    }
    dry+=r.frames;lines+=r.captions.length;
  }
  assert.equal(dry-start,[4975,7210][i]);
  if(ref)assert.deepEqual([act.end_frame,act.frames],[dry,dry-start]);
}
assert.equal(dry+300,21626);
console.log('Act 2+3: 4975 + 7210 = 12185 frames, '+lines+' captions; archived three-act edit: 21626 frames'+(ref?' · Orus manifest matched.':'.'));
