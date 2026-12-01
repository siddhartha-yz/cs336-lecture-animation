import {Clock, Stage, mix} from '../stage';
import {PALETTE as P} from '../theme/palette';
import {fruit, greeting, opening, phrase, raw, separate, sum, visible, type Piece} from '../data/specimens';
import {gateX, id, knife, L, label, letter, move, R, span, tokenInk} from './bench';
import {mapping} from './token-atom';

function ruler(g: Stage, count: number, y: number, a: number) {
  g.line([L,y,R,y], P.axis, 2, a, false, true);
  for (let i=0;i<=count;i++) {
    const x=L+span*i/count, h=i===0||i===count?17:9;
    g.line([x,y-h,x,y+h], P.white, 2, a*(h===17?.75:.42), false, true);
  }
}

// Each glyph sits at the centre of its own interval. A cut can only land
// BETWEEN glyphs. Numeric IDs below the glass are aligned to those same intervals.
function strip(g: Stage, pieces: Piece[], mode: 'open'|'spell'|'sum', age: number, a = 1) {
  const s=raw(pieces), step=span/s.length, y=330;
  label(g,'字符',L,151,a);
  label(g,'GPT-2  /  BPE',R,151,a,P.lightCyan,'right',30);
  for (const [i,ch] of [...s].entries()) {
    const x=L+(i+.5)*step, highlight=mode==='spell'&&ch==='r';
    letter(g,visible(ch),x,254,mode==='sum'?67:79,a*(ch===' '?.45:1),highlight?P.gold:P.white);
    if(highlight)g.line([x-18,303,x+18,303],P.gold,4,a);
  }
  ruler(g,s.length,y,a);
  const scan = move(age, mode==='open'?192:19);
  let start=0;
  for (const [i,[word,number]] of pieces.entries()) {
    const x=L+start*step,w=word.length*step;
    const t=mode==='open'?move(age-29-i*50,49):.52+.48*move(age-i,11);
    // The cutting stroke descends before the registered piece takes its place.
    if(start>0) {
      const swing=mode==='open'?move(age-8-i*15,42):move(age,10);
      g.path([[x-10,201],[x,214],[x, mix(245,397,swing)]],P.gold,3,a*(.20+.8*swing),true);
    }
    const top=420+12*(1-t);
    g.glass([x+3,top,w-6,114],tokenInk(i),a*(.18+.82*t));
    letter(g,visible(word),x+w/2,top+55,mode==='sum'?50:65,a*t);
    id(g,number,x+w/2,589,mode==='sum'?34:43,a*t,tokenInk(i));
    start+=word.length;
  }
  label(g,'词元',L,384,a);
  if(mode==='open'&&scan<1){
    const x=L+span*scan;
    g.path([[x-8,346],[x,337],[x+8,346]],P.gold,3,a*(1-move(age-179,13)));
  }
  if(mode==='spell')label(g,'r × 3',R,383,a,P.gold,'right',33);
}

// Equal-width *token positions*, not character boxes. A GPT-2 ID may name
// only part of a UTF-8 character, so the lower row shows IDs, never broken glyphs.
function languages(g: Stage, age: number) {
  label(g,'原文',L,155);
  label(g,'词元位置',680,155);
  label(g,'GPT-2  /  BPE',R,155,1,P.lightCyan,'right',30);
  const x0=680,w=138, cols=greeting.zh.length;
  g.line([x0,247,x0+cols*w,247],P.axis,2,1,false,true);
  for(let i=0;i<cols;i++){
    const x=x0+w*(i+.5);
    id(g,i+1,x,208,29,.85);
    g.line([x,236,x,257],P.axis,2,1);
  }
  const pair=[[greeting.enText,greeting.en],[greeting.zhText,greeting.zh]] as const;
  pair.forEach(([s,ids],r)=>{
    const y=297+r*168;
    g.text(s,L,y+58,r?70:61,'sample',{align:'left',font:r?'serif':'mono'});
    g.line([602,y+57,x0-23,y+57],P.axis,2,1,true);
    ids.forEach((n,i)=>{
      const k=.55+.45*move(age-i*2,12);
      g.glass([x0+i*w+3,y,w-6,108],r===0?P.cyan:i<3?P.purple:P.green,k);
      id(g,n,x0+(i+.5)*w,y+54,39,k);
    });
    id(g,'×'+ids.length,1614,y+56,53,1,P.gold);
  });
  for(let i=0;i<2;i++){
    const x=x0+i*3*w;
    g.path([[x+5,591],[x+5,607],[x+3*w-5,607],[x+3*w-5,591]],i?P.green:P.purple,2,1,true);
    g.text(greeting.zhText[i],x+1.5*w,649,35,'sample');
  }
}

function trailingSpace(g: Stage, age: number, a = 1) {
  const s=raw(phrase), step=span/s.length, boundary=raw(phrase.slice(0,2)).length, sx=L+(boundary+.5)*step;
  label(g,'提示末尾',L,150,a);
  label(g,'GPT-2  /  BPE',R,150,a,P.lightCyan,'right',30);
  const pulse=1-move(age,28);
  g.rect([sx-step*.42,198,step*.84,95],P.orange,3+pulse*2,a,true);
  // The source line is the frozen prompt; the faint letters are its continuation.
  [...s].forEach((ch,i)=>letter(g,visible(ch),L+(i+.5)*step,246,63,a*(i>boundary?.22:1),i===boundary?P.gold:P.white));
  ruler(g,s.length,311,a);
  const warn=sx+step*.58;
  g.path([[warn,195],[warn+14,172],[warn+28,195],[warn,195]],P.orange,3,a);
  g.line([warn+14,180,warn+14,186],P.gold,2.2,a);
  g.dot(warn+14,190,1.5,P.gold,a);
  label(g,'尾随空格',warn+40,184,a,P.orange,'left',27);
  for(const [row,pieces] of [phrase,separate].entries()){
    const top=388+row*166;
    label(g,row?'分开编码':'整串编码',L,top-30,a,P.white,'left',29);
    let start=0;
    for(const [i,[word,number]] of pieces.entries()){
      const x=L+step*start,w=step*word.length;
      const hot=i>=2, ink=hot?(row?(i===2?P.orange:P.green):P.cyan):P.lightCyan;
      const opacity=a*(hot?1:.20);
      g.glass([x+3,top,w-6,108],ink,opacity);
      letter(g,visible(word),x+w/2,top+33,hot?41:36,opacity);
      id(g,number,x+w/2,top+80,29,opacity);
      start+=word.length;
    }
  }
}

// Miniature memory of each sample. Its ticks are the actual token lengths;
// unresolved samples stay uncut. The four pieces of evidence feed the same knife.
const chips=[
  {x:248,s:'strawberry',widths:fruit.map(([s])=>s.length),ink:P.cyan},
  {x:614,s:'127 + 677',widths:sum.slice(0,4).map(([s])=>s.length),ink:P.purple},
  {x:998,s:'Thank you / 谢谢',widths:greeting.zh.map(()=>1),ink:P.green},
  {x:1372,s:'ice cream␣',widths:separate.slice(0,3).map(([s])=>s.length),ink:P.orange},
];
function specimens(g: Stage, b: Clock, active: number, gather = -1) {
  const t=gather<0?0:move(gather-15,73);
  chips.forEach(({x,s,widths,ink},i)=>{
    const named=move(b.frame-b.row.cues.specimens-i*26,23), solved=i<=active;
    const length=222, cx=x+length/2;
    const a=gather>=0?1:(active<0?.18+.82*named:active===i?1:.20);
    // Move *on* the visible feeder: rise, converge, then enter the blade.
    const rise=move(t,.14), funnel=move(t-.14,.68), tip=move(t-.82,.18);
    const y=788-58*rise-321*funnel-74*tip, xx=mix(cx,gateX,funnel);
    if(gather>=0&&gather<92) {
      const v=move(gather,16)*(1-move(gather-74,18));
      g.path([[cx,788],[cx,730],[gateX,409],[gateX,335]],ink,2.6,v*.75);
    }
    g.text(s,cx,740,32,'sample',{font:'mono',a:a*(1-(gather<0?0:move(gather,15)))});
    const uses=solved||gather>=0?widths:[1],total=uses.reduce((m,v)=>m+v,0);
    const wide=mix(length,11,t);
    let at=xx-wide/2;
    for(const n of uses) {
      const w=n/total*wide;
      const bar=Math.max(1,w-(1-t)*4);
      g.data([at,y-5,bar,10],ink,a*(1-t));
      at+=w;
    }
  });
}
export function coldOpen(g: Stage, b: Clock) {
  const f=b.frame,c=b.row.cues;
  if(f>=c.converge){
    const age=f-c.converge;
    if(age<16)trailingSpace(g,200,1-move(age,16));
    if(age<95)specimens(g,b,3,age);
    const enter=move(age-53,52);
    // Same stage call as token_atom+0. No approximation at the edit.
    if(enter>0)mapping(g,undefined,enter);
    if(age<105)knife(g,gateX,335,move(age-6,31)*(1-enter));
    return;
  }
  let active=-1;
  if(f>=c.space){active=3;trailingSpace(g,f-c.space);}
  else if(f>=c.language){active=2;languages(g,f-c.language);}
  else if(f>=c.arithmetic){active=1;strip(g,sum,'sum',f-c.arithmetic);}
  else if(f>=c.spelling){active=0;strip(g,fruit,'spell',f-c.spelling);}
  else strip(g,opening,'open',f-c.open);
  specimens(g,b,active);
}
