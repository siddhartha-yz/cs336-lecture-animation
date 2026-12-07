import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {actCuts,actRows} from '../src/acts';
import {subtitleAt} from '../src/captions';
import {pictureFrames} from '../src/edits.mjs';
import {fontFaces} from '../src/fonts.mjs';
import {posesFor} from '../src/story';
import type {Pose} from '../src/stage';
import {compileTex,texBounds} from '../src/tex';
import {PAPER_INK} from '../src/paper-texture';
import {PALETTE as P,PAPER_EDGE} from '../src/theme/palette';
import {ART_BOTTOM,W} from '../src/timeline';
import {checkHardCuts} from './check-hard-cuts';

const act=Number(process.argv[2]),cut=actCuts[act-1],table=actRows[act-1];
checkHardCuts(table,act);
const palette=new Set<string>(Object.values(P));
const paperPalette=new Set<string>([...Object.values(P),...Object.values(PAPER_INK)]);
const banned=/教学示意|教学算例|教学例|读图约值|示意图形|不按比例|核心结论|本节小结|关键洞察|来源口径|复剪包|讲义|课程幻灯|课堂举例|第[一二三四五六七八九十\d]+笔账|\b(?:Slide|Stage\s*\d+|Step\s*\d+|Phase\s+[A-Z])\b/iu;
const rawMathSub=/[A-Za-zΑ-Ωα-ω\u2032]_(?:[A-Za-z0-9Α-Ωα-ω]|\()/u;
const rawMathSup=/\^(?:[A-Za-z0-9Α-Ωα-ω\-\u2212+]|\()/u;
const hanRe=/\p{Script=Han}/u;
const copy=new Set<string>();
function addText(s:string) {
  if(copy.has(s))return;
  assert.ok(!banned.test(s),'Banned on-screen copy: '+s);
  copy.add(s);
}
const mass=(ps:Pose[])=>ps.reduce((a,p)=>p.marks.reduce((v,m)=>v+m.a,a),0);
const TEX_MAX_WRITE_FRAMES=150; // 2.5s @ 60fps max consecutive half-written duration
let previous:Pose[]|undefined,total=0;
for(const shot of cut.scenes) {
  for(const [,,text] of shot.captions??[])addText(text);
  const stable=new Set(shot.stableFrames),length=pictureFrames(shot);
  const texHalfStart=new Map<string,number>();
  let blank=0;
  for(let f=0;f<length;f++) {
    const where=shot.id+'+'+f, ps=posesFor(shot,f,table,true,act);
    if(previous&&f===0)assert.ok(Math.abs(mass(ps)-mass(previous))<12,where+' abrupt join');
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity,visible=false,timers=0;
    const seenHalfTex=new Set<string>(),texOcc=new Map<string,number>();
    for(const {marks,camera:c} of ps) {
      const scale=c?.scale??1, dx=c?c.dx+(1-scale)*c.pivot[0]:0, dy=c?c.dy+(1-scale)*c.pivot[1]:0;
      // Artwork bounds use the painted shape; a text label cannot pad a too-small apparatus.
      const box=(x:number,y:number,X:number,Y:number,main=false,stroke=0)=>{
        assert.ok(Number.isFinite(x+y+X+Y)&&dy+(Y+stroke)*scale<=ART_BOTTOM,where+' exceeds y=890 or has invalid geometry');
        if(main){x0=Math.min(x0,dx+x*scale);y0=Math.min(y0,dy+y*scale);x1=Math.max(x1,dx+X*scale);y1=Math.max(y1,dy+Y*scale);}
      };
      let onPaper=false;
      for(const m of marks) {
        if(m.kind==='rect'&&m.material==='paper')onPaper=true;
        const allowed=onPaper?paperPalette:palette;
        assert.ok(Number.isFinite(m.a)&&m.a>=0&&m.a<=1,where+' invalid opacity');
        if(m.kind==='arc'&&m.timer){timers++;assert.ok(m.color===P.gold&&m.t>0&&m.t<=1,where+' invalid timer');}
        if(m.kind==='text')addText(m.value);
        if('color' in m)assert.ok(allowed.has(m.color),where+' non-palette ink: '+m.color);
        if(m.kind==='rect'){
          assert.ok(!m.fill||allowed.has(m.fill),where+' non-palette fill');
          assert.ok(!m.fill2||allowed.has(m.fill2),where+' non-palette fill2');
          assert.ok(!m.line||allowed.has(m.line)||(m.material==='paper'&&m.line===PAPER_EDGE),where+' non-palette stroke');
        }
        if(m.kind==='poly'){
          assert.ok(!m.fill||allowed.has(m.fill),where+' non-palette poly fill');
          assert.ok(!m.fill2||allowed.has(m.fill2),where+' non-palette poly fill2');
          assert.ok(!m.line||allowed.has(m.line),where+' non-palette poly stroke');
        }
        if(m.kind==='ribbon'){
          assert.ok(allowed.has(m.fill),where+' non-palette ribbon fill');
          assert.ok(!m.fill2||allowed.has(m.fill2),where+' non-palette ribbon fill2');
          assert.ok(!m.line||allowed.has(m.line),where+' non-palette ribbon stroke');
        }
        if('glow' in m&&m.glow!==undefined){
          assert.ok(Number.isFinite(m.glow)&&m.glow>=0&&m.glow<=64,where+' invalid glow radius');
        }
        if(m.a<=0)continue;
        const main=m.a>=.13&&'main' in m&&m.main;
        visible ||= m.a>=.13;
        switch(m.kind) {
          case 'rect':case 'plate':case 'watercolor':{
            const [x,y,w,h]=m.box;box(x,y,x+w,y+h,main,m.kind==='rect'?m.st/2:0);break;
          }
          case 'dot':case 'arc':
            box(m.x-m.r,m.y-m.r,m.x+m.r,m.y+m.r,main,m.kind==='arc'?m.st/2:0);break;
          case 'line':case 'inkLine':{
            const [x,y,X,Y]=m.dots;
            box(Math.min(x,X),Math.min(y,Y),Math.max(x,X),Math.max(y,Y),main,m.st/2);break;
          }
          case 'booktabsRule':
            box(Math.min(m.x0,m.x1),m.y,Math.max(m.x0,m.x1),m.y+4,main,1);break;
          case 'path':for(const [x,y] of m.points)box(x,y,x,y,main,m.st/2);break;
          case 'poly':for(const [x,y] of m.points)box(x,y,x,y,main,m.line?m.st/2:0);break;
          case 'bezier':case 'inkBezier':{
            for(let k=0;k<=8;k++){
              const t=(k/8)*m.t,u=1-t;
              const bx=u*u*u*m.p0[0]+3*u*u*t*m.c1[0]+3*u*t*t*m.c2[0]+t*t*t*m.p1[0];
              const by=u*u*u*m.p0[1]+3*u*u*t*m.c1[1]+3*u*t*t*m.c2[1]+t*t*t*m.p1[1];
              box(bx,by,bx,by,main,m.st/2);
            }
            break;
          }
          case 'ribbon':{
            const [x0,x1,y0]=m.from,[X0,X1,y1]=m.to;
            box(Math.min(x0,x1,X0,X1),Math.min(y0,y1),Math.max(x0,x1,X0,X1),Math.max(y0,y1),main,m.line?m.st/2:0);
            break;
          }
          case 'text':
            assert.ok(m.size>=(m.role==='source'?18:20),where+' undersized text');
            if(m.font!=='mono'&&m.role!=='source'){
              assert.ok(!rawMathSub.test(m.value)&&!rawMathSup.test(m.value),
                where+' raw ASCII math in g.text (use g.tex instead): '+m.value);
            }
            box(m.x,m.y,m.x,m.y+m.size*(.63+.15*(1-m.rise)));break;
          case 'tex':{
            assert.ok(!hanRe.test(m.latex),where+' CJK characters forbidden in g.tex (split into g.text + g.tex): '+m.latex);
            assert.ok(Number.isFinite(m.write)&&m.write>=0&&m.write<=1,where+' invalid tex write progress');
            assert.ok(m.size>=(m.role==='source'?18:20),where+' undersized tex');
            if(m.write>0.01&&m.write<0.99){
              assert.ok(f>0,`${where} tex starts half-written at f=0 (write=${m.write.toFixed(3)}; use write: 1 for dimmed standby formulas): ${m.latex}`);
              assert.ok(!stable.has(f),`${where} stableFrame has half-written tex (write=${m.write.toFixed(3)}): ${m.latex}`);
              const occ=(texOcc.get(m.latex)??0)+1;
              texOcc.set(m.latex,occ);
              const tk=`${m.latex}#${occ}`;
              seenHalfTex.add(tk);
              const firstF=texHalfStart.get(tk);
              if(firstF===undefined)texHalfStart.set(tk,f);
              else assert.ok(
                f-firstF<=TEX_MAX_WRITE_FRAMES,
                `${where} tex stalled half-written (write=${m.write.toFixed(3)}) for ${f-firstF}f (> ${TEX_MAX_WRITE_FRAMES}f / 2.5s): ${m.latex}`,
              );
            }
            const compiled=compileTex(m.latex);
            assert.ok(compiled.glyphs.length>0,where+' empty tex glyphs: '+m.latex);
            for(const gl of compiled.glyphs){
              if(gl.color)assert.ok(allowed.has(gl.color)||allowed.has(gl.color.toUpperCase()),where+' non-palette \\color ink in tex: '+gl.color);
            }
            const [tx0,ty0,tx1,ty1]=texBounds(m.latex,m.x,m.y,m.size,m.align);
            box(tx0,ty0,tx1,ty1,false,0);
            assert.ok(dx+tx0*scale>=-1&&dx+tx1*scale<=W+1&&dy+ty0*scale>=-1,
              where+' tex overflows frame bounds: '+m.latex);
            break;
          }
        }
      }
    }
    for(const tk of [...texHalfStart.keys()]){
      if(!seenHalfTex.has(tk))texHalfStart.delete(tk);
    }
    if(stable.has(f)){
      const w=(x1-x0)/W,h=(y1-y0)/ART_BOTTOM;
      assert.ok(w>=.48&&w<=.92&&h>=.38&&h<=.86&&x0>=0&&x1<=W&&y0>=0,
        where+` apparatus width ${(100*w).toFixed(1)}%, height ${(100*h).toFixed(1)}%`);
    }
    const hold=shot.kind==='question'&&f>=shot.frames;
    assert.equal(timers,hold?1:0,where+' countdown outside the post-voice window');
    if(hold&&(shot.captions?.length??0)>0)assert.equal(subtitleAt(shot,f)?.text,shot.captions.at(-1)![2],where+' missing held question');
    blank=!visible&&subtitleAt(shot,f)?blank+1:0;
    assert.ok(blank<=26,where+' sustained empty stage under a caption');
    if(f===length-1)previous=ps;
  }
  total+=length;
}
const ranges=(file:string)=>execFileSync('fc-scan',['--format=%{charset}','public/fonts/'+file],{encoding:'utf8'})
  .trim().split(/\s+/).map(r=>r.split('-').map(n=>parseInt(n,16)));
const fonts=fontFaces.map(([,file])=>ranges(file)),all=fonts.flat(),has=(rs:number[][],n:number)=>rs.some(([a,b=a])=>a<=n&&n<=b);
for(const c of new Set([...copy].join(''))) {
  if(c.trim()==='')continue;
  const cp=c.codePointAt(0)!;
  assert.ok(has(all,cp),'Missing glyph: '+c);
  if(/\p{Script=Han}/u.test(c))assert.ok(has(fonts[0],cp)&&has(fonts[1],cp),'Chinese face missing: '+c);
}
console.log(`Act ${act}: ${cut.scenes.length} scenes, ${total} frames; 0 unexpected hard cuts, tail_gap=0.`);
