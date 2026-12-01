// A public checkout can verify the complete cut against the locked Chinese
// script. Only a voiced export needs the private manifest and its sample files.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {editFrames} from '../src/edits.mjs';
import {readCut} from './sidecars.mjs';

const cut=readCut(),act=readCut('act4');
const lock=process.argv.find(x=>x.startsWith('--intake='))?.slice(9);
const script=lock&&JSON.parse(readFileSync(lock,'utf8'));
const manifest=process.argv.slice(2).find(s=>!s.startsWith('--'));
const ref=manifest&&JSON.parse(readFileSync(manifest,'utf8'));
const counts=[1252,1233,1224,1351,740,1041,1431,1183,767,1293,864,1340,1063,1330,1327,1333,1648,1212,1397,1538,1145,1467,1322];
assert.deepEqual([cut.fps,cut.audioLanguage,cut.subtitleLanguage],[60,'en','zh']);
assert.deepEqual(cut.scenes.map(r=>r.frames),counts);
const order='cold_open token_atom unicode_limit utf8_tradeoff core_question bpe_idea bpe_trace bpe_to_bytes encode_order_q encode_min_rank decode_bytes invalid_utf8 errors_replace regex_why regex_split special_tokens vocab_tradeoff vocab_surgery revisit_loop trailing_space_bug glitch_token_mystery glitch_token_cause closing_end'.split(' ');
assert.deepEqual(cut.scenes.map(r=>r.id),order);
if(script)assert.deepEqual(order,script.map(s=>s.id));
assert.deepEqual(readCut('full').scenes,cut.scenes);
assert.deepEqual(act.scenes,cut.scenes.slice(18));
assert.equal(cut.scenes.filter(r=>r.holdFrames!==undefined).length,1);
assert.equal(cut.scenes.at(-1).holdFrames,90);
if(ref){
  assert.deepEqual([ref.fps,ref.voice,ref.model,ref.audio_language,ref.subtitle_language,ref.total_frames],
    [60,'Orus','gemini-3.8-flash-tts','en','zh',28501]);
  assert.equal(ref.cues.length,cut.scenes.length);
  for(const [i,[a,b]] of [[0,8],[8,13],[13,18],[18,23]].entries()){
    const rows=cut.scenes.slice(a,b),data=ref.acts['act'+(i+1)];
    const from=counts.slice(0,a).reduce((x,y)=>x+y,0),n=rows.reduce((x,r)=>x+r.frames,0);
    assert.deepEqual([data.cues,data.start_frame,data.end_frame,data.frames],[rows.map(r=>r.id),from,from+n,n]);
  }
}
let at=0,lines=0;
for(const [i,r] of cut.scenes.entries()){
  const sub=r.captions.map(c=>c[2]).join('');
  if(script)assert.equal(sub,script[i].sub,r.id+' subtitle lock');
  assert.ok(r.beats.length&&r.captions.length,r.id);
  for(const {cue,word,wordFrame} of r.beats){
    assert.ok(word?.length&&r.captions.some(([a,b])=>a-9<=wordFrame&&wordFrame<b+9),r.id+' '+cue);
  }
  if(ref){
    const m=ref.cues[i];
    assert.deepEqual([m.id,m.start_frame,m.end_frame,m.frames,m.sub],
      [r.id,at,at+r.frames,r.frames,sub],r.id+' voice lock');
    if(script)assert.equal(m.tts,script[i].tts,r.id+' English text');
  }
  at+=r.frames;lines+=r.captions.length;
}
assert.deepEqual([at,editFrames(act),editFrames(cut)],[28501,6959,28591]);
console.log(`English Orus / Chinese captions: 23 voiced shots, ${lines} phrases, ${at} voiced frames + 90 hold; Act4 6959 / Full 28591.`+(ref?' All signed seams matched.':''));
