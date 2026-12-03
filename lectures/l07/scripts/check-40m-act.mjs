import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {actPath,actNumber,repo,root,intake,read} from './project.mjs';
import {checkCaptions} from './caption-rules.mjs';

export function signedInputs(){
  const manifest=read(path.join(intake,'voice-manifest.json')),timing=read(path.join(intake,'word-timings.json'));
  const nar=read(path.join(intake,'narration.json'));
  assert.equal(manifest.fps,60);assert.equal(timing.fps,60);
  assert.equal(manifest.total_frames,166386);assert.equal(timing.total_frames,166386);
  assert.equal(nar.length,84);
  for(const seq of [manifest.cues,timing.cues])assert.deepEqual(seq.map(s=>s.id),nar.map(s=>s.id));
  assert.equal(new Set(nar.map(s=>s.id)).size,84);
  // A host with private audio must agree with the checked-in Cloud clock.
  const local=path.join(repo,'local/voice/l07/voice-manifest.json');
  const keys=m=>m.cues.map(({id,kind,act,frames,start_frame,end_frame})=>[id,kind,act,frames,start_frame,end_frame]);
  if(fs.existsSync(local))assert.deepEqual(keys(read(local)),keys(manifest),'Host and intake voice clocks differ');
  return {manifest,timing,nar};
}
export function checkActData(k,cut,{manifest,timing,nar}){
  assert.equal(cut.lecture,7);assert.equal(cut.act,k);assert.equal(cut.fps,60);assert.equal(cut.scenes.length,12);
  const signed=manifest.acts['act'+k],ids=cut.scenes.map(s=>s.id);
  assert.deepEqual(ids,signed.cues);
  let frames=0;
  for(const [i,s] of cut.scenes.entries()){
    const j=(k-1)*12+i,v=manifest.cues[j],t=timing.cues[j],n=nar[j];
    assert.equal(s.id,n.id);assert.equal(s.kind,n.kind);assert.equal(s.kind,v.kind);
    assert.equal(k,v.act);assert.equal(k,t.act);assert.equal(v.act_index,i+1);
    assert.ok(Number.isInteger(s.frames)&&s.frames>0,s.id+': invalid frame count');
    assert.equal(s.frames,v.frames,s.id+': voice duration mismatch');assert.equal(s.frames,t.frames);
    assert.equal(v.act_start_frame,frames);assert.equal(v.start_frame,signed.start_frame+frames);
    frames+=s.frames;assert.equal(v.act_end_frame,frames);assert.equal(v.end_frame,signed.start_frame+frames);
    assert.equal(s.holdFrames??0,s.kind==='question'?180:0,s.id+': invalid editorial hold');
    checkCaptions(s,n.sub);
    assert.ok(s.stableFrames?.length&&s.stableFrames.every(f=>Number.isInteger(f)&&f>=0&&f<s.frames),s.id+': invalid stable frames');
    assert.ok(Object.values(s.cues).every(f=>Number.isInteger(f)&&f>=0&&f<s.frames),s.id+': invalid animation cue');
    for(const b of s.beats??[]){
      assert.ok(t.words.some(w=>w.frame===b.wordFrame)&&s.cues[b.cue]===b.wordFrame,s.id+': beat is not tied to a spoken word');
    }
  }
  assert.equal(frames,signed.frames); assert.equal(signed.end_frame-signed.start_frame,frames);
  return frames;
}
export async function inspectorModule(){
  // Bundle in memory. A check never needs private audio, a shared cache, or generated source on disk.
  const {outputFiles}=await build({entryPoints:[path.join(root,'scripts/check-stage.ts')],bundle:true,
    platform:'node',format:'esm',write:false,logLevel:'silent'});
  return 'data:text/javascript;base64,'+Buffer.from(outputFiles[0].text+'\n//# sourceURL=l07-stage-audit.mjs').toString('base64');
}
export function bundledCharset(){
  const raw=execFileSync('fc-scan',['--format=%{charset}',path.join(root,'public/fonts/noto-serif-sc.woff')],{encoding:'utf8'});
  assert.ok(raw.trim(),'Could not read the Noto Serif SC cmap');
  const covered=new Set();
  for(const r of raw.trim().split(/\s+/)){
    const [a,b=a]=r.split('-').map(x=>parseInt(x,16));
    for(let cp=a;cp<=b;cp++)covered.add(cp);
  }
  return covered;
}
export function reportAct(k,frames,glyphs,charset){
  const missing=glyphs.filter(c=>!charset.has(c.codePointAt(0)));
  assert.deepEqual(missing,[],`Act ${k}: glyphs missing from noto-serif-sc.woff: ${missing.join(' ')}`);
  console.log(`Act ${k}: 12 shots, ${frames} locked frames, ${glyphs.length} non-ASCII glyphs covered, 0 hard switches.`);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const k=actNumber(process.argv[2]),cut=read(actPath(k));
  const {checkPalette,lintSource}=await import('./lint-visuals.mjs');
  checkPalette();lintSource(path.dirname(actPath(k)));
  const frames=checkActData(k,cut,signedInputs()),{inspectAct}=await import(await inspectorModule());
  reportAct(k,frames,inspectAct(cut,k),bundledCharset());
}
