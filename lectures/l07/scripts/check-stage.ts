import assert from 'node:assert/strict';
import {asTable} from '../src/acts';
import {isHardStep,poseStats} from '../src/hard-cuts';
import {posesFor} from '../src/story';
import {captionState} from '../src/captions';
import {ART_BOTTOM,W,type Cut} from '../src/timeline';
import {pictureFrames,forPlayback} from '../src/edits.mjs';
import {PALETTE as P,PAPER_EDGE} from '../src/theme/palette';
import type {Pose} from '../src/stage';
import {compileTex,texBounds} from '../src/tex';
import {checkHardCuts} from './check-hard-cuts';

const inks=new Set<string>(Object.values(P));
const banned=/教学示意|教学算例|读图约值|不按比例|核心结论|本节小结|来源口径|复剪包|讲义|课程幻灯|课堂举例|第[一二三四五六七八九十\d]+笔账/u;
export function inspectAct(signed:Cut,act:number){
  const cut:Cut=forPlayback(signed,true);
  const table=asTable(cut.scenes),glyphs=new Set<string>();
  const add=(s:string)=>{for(const c of s)if(c.codePointAt(0)! > 127)glyphs.add(c);};
  checkHardCuts(table,act);
  let previous:Pose[]|undefined;
  for(const row of cut.scenes){
    for(const [,,text] of row.captions)add(text);
    const stable=new Set(row.stableFrames),total=pictureFrames(row);
    let empty=0,hadPaper=false;
    for(let f=0;f<total;f++){
      // checkHardCuts compares EVERY raw adjacent pair. These samples inspect
      // the composed artwork, including both sides of joins and the whole hold.
      if(f%2 && f>=28 && f<row.frames-28 && !stable.has(f))continue;
      const poses=posesFor(row,f,table,true,act),at=row.id+'+'+f;
      if(f===0&&previous)assert.ok(!isHardStep(poseStats(previous),poseStats(poses)),at+': visible jump at scene join');
      let art=false,ring=0;
      let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
      for(const {marks,camera} of poses){
        const scale=camera?.scale??1;
        const dx=(camera?.dx??0)+(1-scale)*(camera?.pivot[0]??0);
        const dy=(camera?.dy??0)+(1-scale)*(camera?.pivot[1]??0);
        const bounds=(x:number,y:number,X:number,Y:number,main:boolean)=>{
          assert.ok([x,y,X,Y].every(Number.isFinite),at+': nonfinite geometry');
          assert.ok(Math.max(y,Y)*scale+dy<=ART_BOTTOM+4,at+': mark intrudes into captions');
          if(main){left=Math.min(left,x*scale+dx,X*scale+dx);right=Math.max(right,x*scale+dx,X*scale+dx);
            top=Math.min(top,y*scale+dy,Y*scale+dy);bottom=Math.max(bottom,y*scale+dy,Y*scale+dy);}
        };
        for(const m of marks){
          assert.ok(m.a>=0&&m.a<=1,at+': invalid opacity');
          if(m.kind==='arc'&&m.timer){
            assert.equal(m.color,P.gold,at+': non-gold countdown');
            if(m.a>0)ring++;
            assert.ok(m.a===0||f>=row.frames,at+': countdown before end of narration');
          }
          if(m.kind==='text'){
            add(m.value);assert.ok(inks.has(m.color)&&!banned.test(m.value),at+': invalid on-screen text: '+m.value);
            assert.ok(m.size>=(m.role==='source'?18:20),at+': text too small');
            if(m.a>.13)bounds(m.x,m.y,m.x,m.y+m.size*.6,false);
          }else if(m.kind==='tex'){
            assert.ok(!/\p{Script=Han}/u.test(m.latex),at+': CJK forbidden in g.tex: '+m.latex);
            assert.ok(inks.has(m.color),at+': unknown tex color');
            assert.ok(m.size>=(m.role==='source'?18:20),at+': tex too small');
            assert.ok(Number.isFinite(m.write)&&m.write>=0&&m.write<=1,at+': invalid tex write');
            const compiled=compileTex(m.latex);
            assert.ok(compiled.glyphs.length>0,at+': empty tex glyphs');
            for(const gl of compiled.glyphs){
              if(gl.color)assert.ok(inks.has(gl.color)||inks.has(gl.color.toUpperCase()),at+': non-palette tex \\color: '+gl.color);
            }
            if(m.a>.13){
              const [tx0,ty0,tx1,ty1]=texBounds(m.latex,m.x,m.y,m.size,m.align);
              bounds(tx0,ty0,tx1,ty1,false);
            }
          }else if(m.kind==='rect'){
            if(m.fill)assert.ok(inks.has(m.fill),at+': unknown fill');
            if(m.line)assert.ok(inks.has(m.line)||(m.material==='paper'&&m.line===PAPER_EDGE),at+': unknown stroke');
            if(m.material==='paper'&&f>=26&&m.a>.13)hadPaper=true;
            const [x,y,w,h]=m.box;if(m.a>.13)bounds(x,y,x+w,y+h,!!m.main);
          }else if(m.kind==='plate'){
            const [x,y,w,h]=m.box;if(m.a>.13)bounds(x,y,x+w,y+h,!!m.main);
          }else{
            assert.ok(inks.has(m.color),at+': unknown ink');
            if(m.a>.13){
              if(m.kind==='path'){for(const [x,y] of m.points)bounds(x,y,x,y,m.main);}
              else if(m.kind==='line')bounds(...m.dots,!!m.main);
              else bounds(m.x-m.r,m.y-m.r,m.x+m.r,m.y+m.r,m.kind==='dot'&&m.main);
            }
          }
          if(m.kind!=='text'&&m.a>.13)art=true;
        }
      }
      if(f>=row.frames&&row.kind==='question'){
        assert.equal(ring,1,at+': missing hold ring');
        assert.equal(captionState(row,f)?.text,row.captions.at(-1)![2],at+': missing question during hold');
      }
      empty=!art&&f>=28&&f<row.frames-28?empty+2:0;
      assert.ok(empty<=26,at+': empty diagram');
      if(stable.has(f)){
        const w=(right-left)/W,h=(bottom-top)/ART_BOTTOM;
        assert.ok(w>=.48&&w<=.92&&h>=.38&&h<=.86&&left>=0&&right<=W&&top>=0,
          at+`: apparatus occupies ${w.toFixed(2)} × ${h.toFixed(2)} of safe area`);
      }
      if(f===total-1)previous=poses;
    }
    assert.equal(hadPaper,!!row.paper,row.id+': register paper cards in cut.json for the cross-Act spacing check');
  }
  return [...glyphs];
}
