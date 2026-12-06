// Strict per-Act verifier for the L05 master (src/acts/act<k>/).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {build} from 'esbuild';

const actNo=Number(process.argv[2]);
assert.ok(Number.isInteger(actNo)&&actNo>=1&&actNo<=7,'Usage: node scripts/check-40m-act.mjs <1..7>');

const actDir=path.join('src','acts',`act${actNo}`);
const cutPath=path.join(actDir,'cut.json');
assert.ok(fs.existsSync(cutPath),`Missing ${cutPath}`);
const cut=JSON.parse(fs.readFileSync(cutPath,'utf8'));

// Run the same lint:visuals rules for an independent Act check as for the master.
const lint=spawnSync(process.execPath,['scripts/lint-visuals.mjs',actDir],{stdio:'inherit'});
if(lint.error||lint.status!==0)throw lint.error??Error('lint:visuals failed for '+actDir);
const banned=/(教学示意|教学算例|教学例|读图约值|示意图形|不按比例|核心结论|本节小结|关键洞察|来源口径|复剪包|讲义|课程幻灯|课堂举例|第[一二三四五六七八九十\d]+笔账|\b(?:Slide|Stage\s*\d+|Step\s*\d+|Phase\s+[A-Z])\b)/iu;

const intake='../../intake/l05';
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const narration=read(path.join(intake,'narration.json'));
const expected=narration.slice((actNo-1)*12,actNo*12);
const ids=expected.map(s=>s.id);
assert.equal(narration.length,84,'L05 must have 84 narrated scenes');
assert.equal(cut.act,actNo);
assert.equal(cut.fps,60);
assert.equal(cut.scenes.length,12);
assert.deepEqual(cut.scenes.map(s=>s.id),ids,'Act scene order differs from narration.json');
assert.equal(expected.filter(s=>s.kind==='question').length,1,'expected one question per Act');

const localManifest='../../local/voice/l05/voice-manifest.json';
const manifestPath=fs.existsSync(localManifest)?localManifest:path.join(intake,'voice-manifest.json');
const manifest=read(manifestPath);
const timings=read(path.join(intake,'word-timings.json'));
const voice=manifest.cues.filter(s=>s.act===actNo);
const aligned=timings.cues.filter(s=>s.act===actNo);
assert.equal(manifest.fps,cut.fps);
assert.equal(timings.fps,cut.fps);
assert.deepEqual(voice.map(s=>s.id),ids,manifestPath+': scene IDs differ');
assert.deepEqual(aligned.map(s=>s.id),ids,'word-timings.json: scene IDs differ');

for(const [i,s] of cut.scenes.entries()){
  assert.ok(Number.isInteger(s.frames)&&s.frames>0,s.id+': invalid speech duration');
  assert.equal(s.frames,voice[i].frames,s.id+': frames differ from '+manifestPath);
  assert.equal(s.frames,aligned[i].frames,s.id+': word timings use a different frame clock');
  assert.equal(s.kind,expected[i].kind==='question'?'question':'body',s.id+': wrong scene kind');
  if(s.kind==='question')assert.equal(s.holdFrames,180,s.id+': question requires 180 silent frames');
  else if(actNo===7&&i===11){
    assert.equal(s.id,'closing_handoff_to_lecture_6_triton');
    assert.equal(s.holdFrames,90,s.id+': closing hold must be 90 frames');
  }else assert.equal(s.holdFrames,undefined,s.id+': unexpected editorial hold');

  // sub_windows seed the first cut. Editors own the splits, not the words or the clock.
  assert.equal(s.captions.map(c=>c[2]).join(''),expected[i].sub,s.id+': captions must reproduce narration.sub verbatim');
  let prev=0;
  for(const [a,b,txt] of s.captions){
    assert.ok(Number.isInteger(a)&&Number.isInteger(b)&&prev<=a&&a<b&&b<=s.frames&&txt.trim(),
      `${s.id}: invalid caption window [${a},${b}]`);
    assert.ok(!banned.test(txt),s.id+': banned text in caption: '+txt);
    prev=b;
  }
  assert.ok(s.stableFrames?.length&&s.stableFrames.every(f=>Number.isInteger(f)&&f>=0&&f<s.frames),
    s.id+': specify stable frames within the spoken scene for the layout check');
}

// Evaluate drawn marks at alternate frames and every edge, hold and declared stable frame.
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),`l05-act${actNo}-`));
try{
  const runnerSrc=path.join(tmp,'runner.ts'),bundleOut=path.join(tmp,'runner.cjs'),glyphOut=path.join(tmp,'glyphs.json');
  fs.writeFileSync(runnerSrc,`
    import assert from 'node:assert/strict';
    import fs from 'node:fs';
    import {posesFor} from ${JSON.stringify(path.resolve('src/story.ts'))};
    import {checkActHardCuts,checkHardCutDetector} from ${JSON.stringify(path.resolve('scripts/check-hard-cuts.ts'))};
    import {checkSweeps} from ${JSON.stringify(path.resolve('scripts/check-sweeps.ts'))};
    import {captionState} from ${JSON.stringify(path.resolve('src/captions.ts'))};
    import {ART_BOTTOM,captionAt,H,W} from ${JSON.stringify(path.resolve('src/timeline.ts'))};
    import {PALETTE as P,PAPER_EDGE} from ${JSON.stringify(path.resolve('src/theme/palette.ts'))};
    import {compileTex,texBounds} from ${JSON.stringify(path.resolve('src/tex.ts'))};
    import {pictureFrames} from ${JSON.stringify(path.resolve('src/edits.mjs'))};
    const actNo=${actNo};
    const cut=JSON.parse(fs.readFileSync(${JSON.stringify(path.resolve(cutPath))},'utf8'));
    const table=Object.fromEntries(cut.scenes.map((s:any)=>[s.id,s]));
    if(actNo===1)checkHardCutDetector();
    checkActHardCuts(actNo,table);
    checkSweeps(actNo,table);
    const swatches=new Set<string>(Object.values(P));
    const banned=${banned.toString()};
    const cjk=/[\\p{Script=Han}\\u3000-\\u303F\\uFF01-\\uFF60]/gu;
    const glyphs=new Set<string>(),nonAscii=new Set<string>();
    const addGlyph=(s:string)=>{
      for(const c of s.match(cjk)??[])glyphs.add(c);
      for(const c of Array.from(s)){
        const cp=c.codePointAt(0)??0;
        if(cp>127&&cp!==0xFE0E&&cp!==0xFE0F&&cp!==0x200B)nonAscii.add(c);
      }
    };
    const vis=(m:any)=>m.a>=0.13;
    const xf=(x:number,y:number,c?:any)=>c?[c.pivot[0]+c.dx+(x-c.pivot[0])*c.scale,c.pivot[1]+c.dy+(y-c.pivot[1])*c.scale]:[x,y];
    let totalFrames=0;
    const sumAlpha=(ps:any[])=>ps.reduce((s,p)=>s+p.marks.reduce((a:number,m:any)=>a+(m.a>0.01?m.a:0),0),0);
    let prevEndPoses:any[]|null=null,prevId='';
    for(const row of cut.scenes){
      for(const [,,t] of row.captions)addGlyph(t);
      const stable=new Set<number>(row.stableFrames??[]);
      const picFrames=pictureFrames(row);
      let emptyDuringSub=0;
      const startPoses=posesFor(row,0,table,true,actNo);
      if(prevEndPoses){
        const jump=Math.abs(sumAlpha(startPoses)-sumAlpha(prevEndPoses));
        assert.ok(jump<12,prevId+'->'+row.id+': rough 1-frame scene boundary jump (dAlpha='+jump.toFixed(1)+')');
      }
      // Sample every 2nd frame plus all stableFrames, holdFrames, and boundary frames for fast exhaustive verification
      for(let f=0;f<picFrames;f++){
        const mustCheck=(f%2===0)||f<32||f>=row.frames-32||f>=picFrames-32||(row.kind==='question'&&f===row.frames+90)||stable.has(f);
        if(!mustCheck)continue;
        const poses=posesFor(row,f,table,true,actNo),at=row.id+'+'+f;
        if(f<row.frames){
          assert.ok(!poses.some((p:any)=>p.marks.some((m:any)=>m.kind==='arc'&&m.timer)),
            at+' countdown ring must NEVER spin before the spoken question finishes');
        }else if(row.kind==='question'){
          const ring=poses.flatMap((p:any)=>p.marks).find((m:any)=>m.kind==='arc'&&m.timer);
          assert.ok(ring&&ring.color===P.gold&&ring.a>0,at+' missing gold countdown in thinking hold');
          if(f===row.frames+90)assert.ok(ring.a>0.8,at+' countdown must be visible');
          assert.equal(captionState(row,f)?.text,row.captions.at(-1)[2],at+' missing final question caption');
        }
        const inEdge=(f<28&&!prevEndPoses)||(f>=picFrames-28);
        const hasArt=poses.some((p:any)=>p.marks.some(vis));
        emptyDuringSub=!inEdge&&!hasArt&&captionAt(row,f)?emptyDuringSub+2:0;
        assert.ok(emptyDuringSub<=26,at+' 画面连续空白超过 0.4s');
        let subj=[Infinity,Infinity,-Infinity,-Infinity];
        const put=(x:number,y:number,w:number,h:number,c?:any)=>{
          const [a,b]=xf(x,y,c),[d,e]=xf(x+w,y+h,c);
          subj=[Math.min(subj[0],a),Math.min(subj[1],b),Math.max(subj[2],d),Math.max(subj[3],e)];
        };
        for(const pose of poses)for(const m of pose.marks){
          assert.ok(m.a>=0&&m.a<=1&&Number.isFinite(m.a),at+' invalid alpha');
          if(m.kind==='text'){
            addGlyph(m.value);
            assert.ok(swatches.has(m.color),at+' non-palette text color: '+m.value);
            assert.ok(!banned.test(m.value),at+' banned word: '+m.value);
            assert.ok(Number.isFinite(m.x)&&Number.isFinite(m.y)&&m.size>=(m.role==='source'?18:20),at+' invalid text coords/size: '+m.value);
            if(vis(m)){
              const [,py]=xf(m.x,m.y,pose.camera);
              assert.ok(py+m.size*0.63*(pose.camera?.scale??1)<=ART_BOTTOM,at+' text intrudes subtitle zone: '+m.value);
            }
          }else if(m.kind==='tex'){
            assert.ok(swatches.has(m.color),at+' non-palette tex color: '+m.latex);
            assert.ok(!/\\p{Script=Han}/u.test(m.latex),at+' CJK in tex: '+m.latex);
            assert.ok(Number.isFinite(m.x)&&Number.isFinite(m.y)&&m.size>=(m.role==='source'?18:20),at+' invalid tex coords/size: '+m.latex);
            const compiled=compileTex(m.latex);
            for(const gl of compiled.glyphs){
              if(gl.color)assert.ok(swatches.has(gl.color),at+' non-palette \\\\textcolor in tex: '+gl.color);
            }
            if(vis(m)){
              const [x0,y0,x1,y1]=texBounds(m.latex,m.x,m.y,m.size,m.align);
              assert.ok(xf(x1,y1,pose.camera)[1]<=ART_BOTTOM,at+' tex intrudes subtitle zone: '+m.latex);
              assert.ok(xf(x0,y0,pose.camera)[0]>=-8&&xf(x1,y1,pose.camera)[0]<=W+8,at+' tex offscreen: '+m.latex);
            }
          }else if(m.kind==='plate'){
            if(vis(m)){
              const [x,y,w,h]=m.box;
              assert.ok(xf(x,y+h,pose.camera)[1]<=ART_BOTTOM,at+' image plate intrudes subtitle zone');
              if(m.main)put(x,y,w,h,pose.camera);
            }
          }else if(m.kind==='rect'){
            if(m.fill)assert.ok(swatches.has(m.fill),at+' non-palette rect fill');
            if(m.line)assert.ok(swatches.has(m.line)||(m.material==='paper'&&m.line===PAPER_EDGE),at+' non-palette rect stroke');
            if(vis(m)){
              assert.ok(xf(0,m.box[1]+m.box[3]+m.st/2,pose.camera)[1]<=ART_BOTTOM,at+' rect intrudes subtitle zone');
              if(m.main)put(m.box[0],m.box[1],m.box[2],m.box[3],pose.camera);
            }
          }else if(m.kind==='line'||m.kind==='arc'||m.kind==='path'||m.kind==='dot'){
            assert.ok(swatches.has(m.color),at+' non-palette vector color');
            if(vis(m)){
              if(m.kind==='line'||m.kind==='path'){
                const pts=m.kind==='line'?[[m.dots[0],m.dots[1]],[m.dots[2],m.dots[3]]]:m.points;
                for(const [px,py] of pts){
                  assert.ok(xf(px,py+m.st/2,pose.camera)[1]<=ART_BOTTOM,at+' line/path intrudes subtitle zone');
                  if(m.main)put(px,py,0,0,pose.camera);
                }
              }else{
                assert.ok(xf(0,m.y+m.r,pose.camera)[1]<=ART_BOTTOM,at+' dot/arc intrudes subtitle zone');
                if(m.main&&m.kind==='dot')put(m.x-m.r,m.y-m.r,2*m.r,2*m.r,pose.camera);
              }
            }
          }
        }
        if(stable.has(f)){
          const [x,y,X,Y]=subj,w=(X-x)/W,h=(Y-y)/ART_BOTTOM;
          assert.ok(Number.isFinite(w)&&w>=0.48&&w<=0.92&&h>=0.38&&h<=0.86&&x>=0&&X<=W&&y>=0&&Y<=ART_BOTTOM,
            at+' main apparatus bounds out of healthy range: w='+(w*100).toFixed(1)+'% h='+(h*100).toFixed(1)+'%');
        }
      }
      prevEndPoses=posesFor(row,picFrames-1,table,true,actNo);
      prevId=row.id;
      totalFrames+=picFrames;
    }
    fs.writeFileSync(${JSON.stringify(glyphOut)},JSON.stringify({cjk:[...glyphs],nonAscii:[...nonAscii]}));
    console.log('Act '+actNo+' verified: '+cut.scenes.length+' scenes, '+totalFrames+' frames, '+glyphs.size+' CJK / '+nonAscii.size+' non-ASCII glyphs.');
  `);
  await build({entryPoints:[runnerSrc],bundle:true,platform:'node',format:'cjs',outfile:bundleOut,logLevel:'silent'});
  const p=spawnSync(process.execPath,[bundleOut],{stdio:'inherit'});
  if(p.error||p.status!==0)throw p.error??Error('Pose check failed for Act '+actNo);

  // Verify CJK against noto-serif-sc.woff AND all non-ASCII glyphs against the bundled font stack
  const parseRanges=fontFile=>{
    const scan=spawnSync('fc-scan',['--format=%{charset}',fontFile],{encoding:'utf8'});
    if(scan.error||scan.status!==0)throw scan.error??Error('fc-scan failed: '+fontFile);
    return scan.stdout.trim().split(/\s+/).filter(Boolean).map(r=>r.split('-').map(x=>parseInt(x,16)));
  };
  const hasCp=(ranges,cp)=>ranges.some(([a,b=a])=>a<=cp&&cp<=b);
  const {cjk:cjkList,nonAscii:nonAsciiList}=JSON.parse(fs.readFileSync(glyphOut,'utf8'));
  const scRanges=parseRanges('public/fonts/noto-serif-sc.woff');
  const missingCjk=cjkList.filter(c=>!hasCp(scRanges,c.codePointAt(0)));
  assert.equal(missingCjk.length,0,`SC font missing CJK glyphs in Act ${actNo}: `+missingCjk.join(' '));

  const allRanges=scRanges.concat(['latin-modern.otf','mono.ttf','emoji-mono.woff','symbols-mono.woff']
    .flatMap(f=>parseRanges(path.join('public','fonts',f))));
  const missingAny=nonAsciiList.filter(c=>!hasCp(allRanges,c.codePointAt(0)));
  assert.equal(missingAny.length,0,`Bundled font stack missing glyphs in Act ${actNo}: `+missingAny.map(c=>`${c}(U+${c.codePointAt(0).toString(16).toUpperCase()})`).join(' '));
}finally{
  fs.rmSync(tmp,{recursive:true,force:true});
}
