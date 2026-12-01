// Public edit: no private files required. Local export opts in to a second,
// independent comparison with the actual Act 1 take (whose timeline has no OP).
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readCut} from './sidecars.mjs';
const cut=readCut('act1'), ref=process.argv[2]&&JSON.parse(readFileSync(process.argv[2],'utf8'));
const clock=[['cold_open',1134],['token_atom',1134],['unicode_limit',1010],['utf8_tradeoff',1290],
  ['core_question',705],['op',300],['bpe_idea',1119],['bpe_trace',1365],['bpe_to_bytes',1384]];
assert.equal(cut.fps,60);
assert.deepEqual(cut.scenes.map(r=>[r.id,r.frames]),clock);
const dry=cut.scenes.filter(r=>r.kind!=='op');
const op=cut.scenes[5];
assert.equal(op.kind,'op');assert.deepEqual(op.captions,[]);
const duration=cut.scenes.reduce((n,r)=>n+r.frames,0);
assert.equal(duration,9441);
const lines=dry.reduce((n,r)=>n+r.captions.length,0);
for(const r of dry){
  assert.ok(r.beats.length&&r.captions.length,r.id);
  for(const {cue,wordFrame} of r.beats){
    assert.ok(r.captions.some(([a,b])=>wordFrame>=a-9 && wordFrame<b+9),r.id+': '+cue+' outside the spoken phrase');
  }
}
if(ref){
  assert.deepEqual([ref.model,ref.voice,ref.fps],['gemini-3.8-flash-tts','Orus',60]);
  assert.deepEqual(ref.acts.act1.cues,dry.map(r=>r.id));
  let dryAt=ref.acts.act1.start_frame;
  for(const r of dry){
    const cue=ref.cues.find(c=>c.id===r.id);
    assert.deepEqual([cue.start_frame,cue.end_frame,cue.frames],[dryAt,dryAt+r.frames,r.frames],r.id);
    assert.equal(r.captions.map(x=>x[2]).join('').replace(/\s/g,''),cue.sub.replace(/\s/g,''),r.id+' locked text');
    dryAt+=r.frames;
  }
  assert.equal(dryAt,ref.acts.act1.end_frame);
  assert.equal(dryAt-ref.acts.act1.start_frame,ref.acts.act1.frames);
}
console.log('L01 Act 1: 9141 dialogue + 300 silent OP = '+duration+' frames; '+lines+' captions'+(ref?' · Orus manifest matched.':'.'));
