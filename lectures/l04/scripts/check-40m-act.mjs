// Strict per-Act verifier for L04 7-Act edition (src/acts/act<k>/).
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {build} from 'esbuild';
import ts from 'typescript';

const actNo=Number(process.argv[2]);
assert.ok(Number.isInteger(actNo)&&actNo>=1&&actNo<=7,'Usage: node scripts/check-40m-act.mjs <1..7>');

const actDir=path.join('src','acts',`act${actNo}`);
const cutPath=path.join(actDir,'cut.json');
assert.ok(fs.existsSync(cutPath),`Missing ${cutPath}`);
const cut=JSON.parse(fs.readFileSync(cutPath,'utf8'));

// 1. AST palette & style lint on src/acts/act<k>/**
const banned=/(教学示意|教学算例|教学例|读图约值|示意图形|不按比例|核心结论|本节小结|关键洞察|来源口径|复剪包|讲义|课程幻灯|课堂举例|第[一二三四五六七八九十\d]+笔账|\b(?:Slide|Stage\s*\d+|Step\s*\d+|Phase\s+[A-Z])\b)/iu;
const walkFiles=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walkFiles(path.join(dir,e.name)):[path.join(dir,e.name)]);
const errors=[];
for(const f of walkFiles(actDir).filter(n=>/\.[tj]sx?$/.test(n))){
  const source=ts.createSourceFile(f,fs.readFileSync(f,'utf8'),ts.ScriptTarget.Latest,true);
  const fail=(node,label)=>errors.push(`${f}:${1+source.getLineAndCharacterOfPosition(node.getStart()).line} ${label}`);
  function visit(n){
    if(ts.isStringLiteralLike(n)||ts.isTemplateLiteralToken(n)){
      const s=n.text;
      if(/#(?:[\dA-Fa-f]{8}|[\dA-Fa-f]{6}|[\dA-Fa-f]{4}|[\dA-Fa-f]{3})\b|rgba?\s*\(|(?:slate-|zinc-|gray-[89]00)|(?:linear|radial)-gradient/i.test(s))
        fail(n,'裸色值、灰色系或背景渐变');
    }
    const name=n.name?.getText(source)?.replace(/['"]/g,'');
    if(['boxShadow','backdropFilter','box-shadow','backdrop-filter'].includes(name))fail(n,'PPT 浮层样式');
    if(name==='fontSize'&&/\b(?:interpolate|lerp|mix)\s*\(/.test((n.initializer??n.value)?.getText(source)??''))fail(n,'缩放用 transform，不插值 fontSize');
    const rectRadius=name==='rx'&&ts.isJsxAttribute(n)&&n.parent.parent.tagName?.getText(source)==='rect';
    if(rectRadius||['borderRadius','border-radius'].includes(name)){
      const v=(n.initializer??n.value)?.getText(source)?.replace(/[{}'"px]/g,'')??'';
      if(Number(v)>=4)fail(n,'正文圆角不得达到 4px');
    }
    if(ts.isCallExpression(n)){
      const fnName=n.expression.getText(source);
      if(/(?:^|\.)(?:prism|IsoCube|Badge|TakeawayBanner|SlideTitle)$/i.test(fnName))fail(n,'禁止等轴测模型和 PPT 控件');
      if(/(?:^|\.)Write$/.test(fnName)&&/\p{Script=Han}/u.test(n.arguments.map(a=>a.getText(source)).join('')))fail(n,'禁止给汉字用 Write');
    }
    ts.forEachChild(n,visit);
  }
  visit(source);
}
if(errors.length){console.error(errors.join('\n'));process.exit(1);}

// 2. Lock shot IDs, speech frames, subtitle windows and editorial holds to the L04 intake.
const narration=JSON.parse(fs.readFileSync('../../intake/l04/narration.json','utf8'));
const timings=JSON.parse(fs.readFileSync('../../intake/l04/word-timings.json','utf8'));
const expectedNar=narration.slice((actNo-1)*12,actNo*12);
const expectedTimings=timings.cues.filter(c=>c.act===actNo);
assert.equal(cut.fps,60);
assert.equal(timings.fps,cut.fps);
assert.equal(cut.scenes.length,expectedNar.length,`Act ${actNo} must have ${expectedNar.length} scenes`);
assert.deepEqual(cut.scenes.map(s=>s.id),expectedNar.map(s=>s.id),`Act ${actNo} scene IDs must match narration.json`);
assert.deepEqual(expectedTimings.map(s=>s.id),expectedNar.map(s=>s.id),`Act ${actNo} word-timings.json scene IDs mismatch`);

const manifestCandidates=[
  path.resolve('../../local/voice/l04/voice-manifest.json'),
  path.resolve('../../intake/l04/voice-manifest.json'),
];
const manifestPath=manifestCandidates.find(p=>fs.existsSync(p));
assert.ok(manifestPath,'Missing L04 voice-manifest.json in local/voice or intake');
const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
const mCues=manifest.cues.filter(c=>c.act===actNo);
assert.equal(manifest.fps,cut.fps);
assert.deepEqual(mCues.map(c=>c.id),expectedNar.map(s=>s.id),`Act ${actNo} voice-manifest.json scene IDs mismatch`);
assert.deepEqual(cut.scenes.map(s=>s.frames),mCues.map(c=>c.frames),`Act ${actNo} scene frames must match ${path.relative(path.resolve('../..'),manifestPath)}`);

for(const [i,s] of cut.scenes.entries()){
  assert.equal(s.kind,expectedNar[i].kind==='question'?'question':'body',`${s.id}: wrong narration kind`);
  assert.equal(s.frames,expectedTimings[i].frames,`${s.id}: word-timings.json frame mismatch`);
  const joined=s.captions.map(c=>c[2]).join('');
  assert.equal(joined,expectedNar[i].sub,`${s.id}: captions joined string must equal intake/l04/narration.json sub verbatim`);
  let prev=0,prevText='';
  for(const [a,b,txt] of s.captions){
    assert.ok(Number.isInteger(a)&&Number.isInteger(b)&&prev<=a&&a<b&&b<=s.frames&&txt.trim(),`${s.id}: invalid caption window [${a},${b}]`);
    assert.ok(!banned.test(txt),`${s.id}: banned text in caption: ${txt}`);
    assert.ok(!(prevText.endsWith('—')&&txt.startsWith('—')),`${s.id}+${a}: split —— across captions`);
    assert.ok(!txt.endsWith('「'),`${s.id}+${b}: 「 must stay with the quoted text`);
    prev=b;prevText=txt;
  }
  if(s.id==='bolt_on_extension_curriculum')
    assert.ok(s.captions.some(([,,txt])=>txt.includes('闪电索引器')),`${s.id}: split 闪电索引器 across captions`);
  if(s.kind==='question')assert.equal(s.holdFrames,180,`${s.id}: question scene must have holdFrames=180 post-question ponder pause`);
  else if(actNo===7&&i===11){
    assert.equal(s.id,'unit1_finale_handoff_to_l05');
    assert.equal(s.holdFrames,90,'final Act 7 scene must have holdFrames=90');
  }
  else assert.equal(s.holdFrames,undefined,`${s.id}: holdFrames only allowed on question scenes (180) and final unit1_finale_handoff_to_l05 (90)`);
}

// 3. Evaluate sampled, boundary, hold and stable frames (palette, bounds, non-empty art, glyphs).
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),`l04-act${actNo}-`));
try{
  const runnerSrc=path.join(tmp,'runner.ts'),bundleOut=path.join(tmp,'runner.cjs'),glyphOut=path.join(tmp,'glyphs.json');
  fs.writeFileSync(runnerSrc,`
    import assert from 'node:assert/strict';
    import fs from 'node:fs';
    import {posesFor} from ${JSON.stringify(path.resolve('src/story.ts'))};
    import {texBounds} from ${JSON.stringify(path.resolve('src/tex.ts'))};
    import {checkHardCuts} from ${JSON.stringify(path.resolve('scripts/check-hard-cuts.ts'))};
    import {ART_BOTTOM,captionAt,H,W} from ${JSON.stringify(path.resolve('src/timeline.ts'))};
    import {PALETTE as P,PAPER_EDGE} from ${JSON.stringify(path.resolve('src/theme/palette.ts'))};
    import {pictureFrames} from ${JSON.stringify(path.resolve('src/edits.mjs'))};
    const actNo=${actNo};
    const cut=JSON.parse(fs.readFileSync(${JSON.stringify(path.resolve(cutPath))},'utf8'));
    const table=Object.fromEntries(cut.scenes.map((s:any)=>[s.id,s]));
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
        }else if(row.kind==='question'&&f===row.frames+90){
          assert.ok(poses.some((p:any)=>p.marks.some((m:any)=>m.kind==='arc'&&m.timer&&m.a>0.8)),
            at+' question scene missing post-question countdown ring during contemplation pause');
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
            assert.ok(Number.isFinite(m.x)&&Number.isFinite(m.y)&&m.size>=18,at+' invalid text coords/size: '+m.value);
            if(vis(m)){
              const [,py]=xf(m.x,m.y,pose.camera);
              assert.ok(py+m.size*0.63*(pose.camera?.scale??1)<=ART_BOTTOM+4,at+' text intrudes subtitle zone: '+m.value);
            }
          }else if(m.kind==='tex'){
            assert.ok(swatches.has(m.color),at+' non-palette tex color: '+m.latex);
            assert.ok(!/[\\p{Script=Han}]/u.test(m.latex),at+' [TEX-CJK] Chinese inside g.tex(): '+m.latex);
            assert.ok(Number.isFinite(m.x)&&Number.isFinite(m.y)&&m.size>=18,at+' invalid tex coords/size: '+m.latex);
            if(vis(m)&&m.write>0.01){
              const [tl,tt,tr,tb]=texBounds(m.latex,m.x,m.y,m.size,m.align);
              const [lx,ty]=xf(tl,tt,pose.camera);
              const [rx,by]=xf(tr,tb,pose.camera);
              assert.ok(by<=ART_BOTTOM+4,at+' tex intrudes subtitle zone (bottom='+by.toFixed(1)+'): '+m.latex);
              assert.ok(lx>=-4&&rx<=W+4&&ty>=-4,at+' tex out of frame ['+lx.toFixed(1)+','+ty.toFixed(1)+'..'+rx.toFixed(1)+']: '+m.latex);
              if(m.role==='formula')put(tl,tt,tr-tl,tb-tt,pose.camera);
            }
          }else if(m.kind==='rect'){
            if(m.fill)assert.ok(swatches.has(m.fill),at+' non-palette rect fill');
            if(m.line)assert.ok(swatches.has(m.line)||(m.material==='paper'&&m.line===PAPER_EDGE),at+' non-palette rect stroke');
            if(vis(m)){
              assert.ok(xf(0,m.box[1]+m.box[3]+m.st/2,pose.camera)[1]<=ART_BOTTOM+4,at+' rect intrudes subtitle zone');
              if(m.main)put(m.box[0],m.box[1],m.box[2],m.box[3],pose.camera);
            }
          }else if(m.kind==='line'||m.kind==='arc'||m.kind==='path'||m.kind==='dot'){
            assert.ok(swatches.has(m.color),at+' non-palette vector color');
            if(vis(m)){
              if(m.kind==='line'||m.kind==='path'){
                const pts=m.kind==='line'?[[m.dots[0],m.dots[1]],[m.dots[2],m.dots[3]]]:m.points;
                for(const [px,py] of pts){
                  assert.ok(xf(px,py+m.st/2,pose.camera)[1]<=ART_BOTTOM+4,at+' line/path intrudes subtitle zone');
                  if(m.main)put(px,py,0,0,pose.camera);
                }
              }else{
                assert.ok(xf(0,m.y+m.r,pose.camera)[1]<=ART_BOTTOM+4,at+' dot/arc intrudes subtitle zone');
                if(m.main&&m.kind==='dot')put(m.x-m.r,m.y-m.r,2*m.r,2*m.r,pose.camera);
              }
            }
          }
        }
        if(stable.has(f)){
          const [x,y,X,Y]=subj,w=(X-x)/W,h=(Y-y)/ART_BOTTOM;
          assert.ok(Number.isFinite(w)&&w>=0.48&&w<=0.92&&h>=0.38&&h<=0.86&&x>=0&&X<=W&&y>=0&&Y<=ART_BOTTOM+4,
            at+' main apparatus bounds out of healthy range: w='+(w*100).toFixed(1)+'% h='+(h*100).toFixed(1)+'%');
        }
      }
      prevEndPoses=posesFor(row,picFrames-1,table,true,actNo);
      prevId=row.id;
      totalFrames+=picFrames;
    }
    checkHardCuts(actNo,table);
    fs.writeFileSync(${JSON.stringify(glyphOut)},JSON.stringify({cjk:[...glyphs],nonAscii:[...nonAscii]}));
    console.log('Act '+actNo+' verified: '+cut.scenes.length+' scenes, '+totalFrames+' frames, '+glyphs.size+' CJK / '+nonAscii.size+' non-ASCII glyphs.');
  `);
  await build({entryPoints:[runnerSrc],bundle:true,platform:'node',format:'cjs',outfile:bundleOut,logLevel:'silent'});
  const p=spawnSync(process.execPath,[bundleOut],{stdio:'inherit'});
  if(p.status!==0)process.exit(p.status??1);

  // Verify CJK against noto-serif-sc.woff AND all non-ASCII glyphs against the bundled font stack
  // Cache fc-scan charset ranges in os.tmpdir() keyed by (resolved path, size, mtimeMs)
  const parseRanges=fontFile=>{
    const abs=path.resolve(fontFile);
    const st=fs.statSync(abs);
    const key=crypto.createHash('sha256').update(`${abs}:${st.size}:${Math.trunc(st.mtimeMs)}`).digest('hex').slice(0,20);
    const cacheFile=path.join(os.tmpdir(),`cs336-fcscan-${key}.json`);
    if(fs.existsSync(cacheFile)){
      try{return JSON.parse(fs.readFileSync(cacheFile,'utf8'));}catch{}
    }
    const scan=spawnSync('fc-scan',['--format=%{charset}',fontFile],{encoding:'utf8'});
    const ranges=scan.stdout.trim().split(/\s+/).filter(Boolean).map(r=>r.split('-').map(x=>parseInt(x,16)));
    try{
      const tmpC=`${cacheFile}.${process.pid}.tmp`;
      fs.writeFileSync(tmpC,JSON.stringify(ranges));
      fs.renameSync(tmpC,cacheFile);
    }catch{}
    return ranges;
  };
  const hasCp=(ranges,cp)=>ranges.some(([a,b=a])=>a<=cp&&cp<=b);
  const {cjk:cjkList,nonAscii:nonAsciiList}=JSON.parse(fs.readFileSync(glyphOut,'utf8'));
  const scRanges=parseRanges('public/fonts/noto-serif-sc.woff');
  const missingCjk=cjkList.filter(c=>!hasCp(scRanges,c.codePointAt(0)));
  assert.equal(missingCjk.length,0,`SC font missing CJK glyphs in Act ${actNo}: `+missingCjk.join(' '));

  const allRanges=['noto-serif-sc.woff','latin-modern.otf','mono.ttf','emoji-mono.woff','symbols-mono.woff']
    .map(f=>path.join('public','fonts',f)).filter(f=>fs.existsSync(f)).flatMap(parseRanges);
  const missingAny=nonAsciiList.filter(c=>!hasCp(allRanges,c.codePointAt(0)));
  assert.equal(missingAny.length,0,`Bundled font stack missing glyphs in Act ${actNo}: `+missingAny.map(c=>`${c}(U+${c.codePointAt(0).toString(16).toUpperCase()})`).join(' '));
}finally{
  fs.rmSync(tmp,{recursive:true,force:true});
}
