// Source checks use the public clock in CI and also compare the signed local take when mounted.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {build} from 'esbuild';
import {lintSource} from './lint-visuals.mjs';

const act=Number(process.argv[2]);
assert.ok(Number.isInteger(act)&&act>=1&&act<=7,'Usage: node scripts/check-40m-act.mjs <1..7>');
lintSource(`src/acts/act${act}`);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const cut=read(`src/acts/act${act}/cut.json`);
const intake='../../intake/l08/';
const slice=all=>all.slice((act-1)*12,act*12);
const nar=slice(read(intake+'narration.json'));
const vm=read(intake+'voice-manifest.json'),words=read(intake+'word-timings.json');
const cues=vm.cues.filter(s=>s.act===act), timed=words.cues.filter(s=>s.act===act);
const ids=rows=>rows.map(s=>s.id);
assert.deepEqual([cut.lecture,cut.act,cut.fps,vm.fps,words.fps,cut.scenes.length],[8,act,60,60,60,12]);
for (const source of [nar,cues,timed]) assert.deepEqual(ids(cut.scenes),ids(source),'Intake IDs/order differ');
const local='../../local/voice/l08/voice-manifest.json';
if(fs.existsSync(local)){
  const clocks=rows=>rows.map(s=>[s.id,s.kind,s.frames]);
  assert.deepEqual(clocks(cues),clocks(read(local).cues.filter(s=>s.act===act)),'Local and cloud voice clocks differ');
}
assert.equal(nar.filter(s=>s.kind==='question').length,1);
for(const [i,row] of cut.scenes.entries()){
  const {id,kind,frames,holdFrames,captions,stableFrames}=row;
  const msg=s=>id+': '+s;
  assert.equal(cues[i].kind,nar[i].kind,msg('narration/voice kind mismatch'));
  assert.equal(kind,nar[i].kind==='question'?'question':'body',msg('incorrect picture kind'));
  assert.ok(Number.isInteger(frames)&&frames>0&&frames===cues[i].frames&&frames===timed[i].frames,msg('manifest frames'));
  const closing=act===7&&i===11;
  if(closing)assert.equal(id,'closing_handoff_to_l09_scaling_laws');
  assert.equal(holdFrames,kind==='question'?180:closing?90:undefined,msg('unexpected hold'));
  assert.ok(Array.isArray(stableFrames)&&stableFrames.length>0&&stableFrames.every(f=>Number.isInteger(f)&&f>=0&&f<frames),msg('invalid stableFrames'));
  const expectedSub=String(nar[i].sub??'');
  const allowEmptyCaps=(captions.length===0)&&(!expectedSub.trim());
  if(!allowEmptyCaps){
    let prev=0;
    for(const [a,b,text] of captions){
      assert.ok(Number.isInteger(a)&&Number.isInteger(b)&&prev<=a&&a<b&&b<=frames&&text.trim(),msg('invalid caption interval'));
      prev=b;
    }
    assert.equal(captions.map(c=>c[2]).join(''),expectedSub,msg('caption text differs from the signed narration'));
    assert.equal(prev,frames,msg('tail_gap must be 0'));
  }
  for(const [name,f] of Object.entries(row.cues))
    assert.ok(Number.isInteger(f)&&f>=0&&(name==='speechEnd'?f<=frames:f<frames),msg('cue out of range: '+name));
  for(const beat of row.beats??[]){
    assert.ok(timed[i].words.some(w=>w.frame===beat.wordFrame&&(!beat.word||beat.word===w.word))&&
      Math.abs(row.cues[beat.cue]-beat.wordFrame)<=9,msg('beat is not bound to a word within 150 ms: '+beat.cue));
  }
}
// In-memory bundle: independent processes, no shared runner file or writable dependency cache.
const {outputFiles}=await build({entryPoints:['scripts/check-act-frames.ts'],bundle:true,platform:'node',
  format:'cjs',write:false,logLevel:'silent'});
const res=spawnSync(process.execPath,['-',String(act)],{input:outputFiles[0].contents,stdio:['pipe','inherit','inherit']});
if(res.error)throw res.error;
process.exitCode=res.status??1;
