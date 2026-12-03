import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {actNumbers,actPath,root,read} from './project.mjs';
import {forPlayback,pictureFrames} from '../src/edits.mjs';
import {compositionId} from '../src/composition-id.mjs';
import {bundleStoryRuntime,loadNativeAssets} from './render-native-canvas.mjs';

const args=process.argv.slice(2),[id,output]=args.filter(a=>!a.startsWith('--'));
const fArg=args.find(a=>a.startsWith('--frame='));
assert.ok(id,'Usage: npm run still -- <scene-id> [output.png] [--frame=N] [--with-holds] [--no-captions]');
const cuts=actNumbers.map(k=>forPlayback(read(actPath(k)),args.includes('--with-holds')));
const matches=rid=>rid===id||compositionId(rid)===id;
const cut=cuts.find(c=>c.scenes.some(s=>matches(s.id)));assert.ok(cut,'Unknown scene: '+id);
const row=cut.scenes.find(s=>matches(s.id)),frame=fArg?Number(fArg.slice(8)):row.stableFrames[0];
assert.ok(Number.isInteger(frame)&&frame>=0&&frame<pictureFrames(row),row.id+': frame outside selected edition');
const out=path.resolve(output??path.join(root,'build/stills',row.id+'-'+frame+'.png'));
const base=path.join(root,'build');fs.mkdirSync(base,{recursive:true});
const tmp=fs.mkdtempSync(path.join(base,'still-')),require=createRequire(import.meta.url);
try{
  const rt=require(await bundleStoryRuntime(root,tmp));await loadNativeAssets(root,rt);
  const {createCanvas}=require('@napi-rs/canvas'),canvas=createCanvas(1920,1080),ctx=canvas.getContext('2d');
  const table=Object.fromEntries(cut.scenes.map(s=>[s.id,s]));
  rt.paint(ctx,rt.posesFor(row,frame,table,true,cut.act),1920,1080);
  if(!args.includes('--no-captions'))rt.paintCaption(ctx,row,frame,1920,1080);
  fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,canvas.toBuffer('image/png'));
  console.log(`${row.id} +${frame}f → ${out}`);
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
