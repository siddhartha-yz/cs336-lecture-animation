import {Clock,Stage,mix} from '../stage';
import {rows} from '../timeline';
import {PALETTE as P} from '../theme/palette';
import {byteId,expandId,rawText,rounds} from '../data/bpe';
import {L,R,id,label,letter,move} from './bench';
import {symbolInk} from './merge-bench';

const inks=[P.cyan,P.purple] as const;
const schedule=(f:number,c:Record<string,number>)=>
  move(f-c.grow,20)+move(f-c.short,20)+move(f-c.expand,36);
const sample=Array.from(rawText);
function sequenceChart(g:Stage,k:number,focus:number,chunk:number){
  const tape=rounds[k],step=43.5;
  label(g,'序列',L,316,1,P.white,'left',33);
  id(g,'L = '+tape.length,L+350,316,36,1,P.lightCyan);
  for(const [i,s] of sample.entries())letter(g,s,L+(i+.5)*step,409,37);
  // Trace the same physical character range against a fixed budget of four
  // positions, rather than implying that the model's context limit changed.
  const first=tape.slice(-4)[0].lo,wx=L+first*step;
  g.path([[wx,371],[wx,355],[L+sample.length*step,355],[L+sample.length*step,371]],P.gold,3,.25+.75*focus,true);
  for(const [i,t] of tape.entries()){
    const x=L+t.lo*step,w=(t.hi-t.lo)*step-4,ink=symbolInk(t.symbol);
    g.glass([x,459,w,66],ink,1);
    letter(g,rawText.slice(t.lo,t.hi),x+w/2,492,30);
    g.data([L+i*step,584,step-5,40],ink,.9);
  }
  if(focus){
    label(g,'末 4 词元',L,695,focus,P.white,'left',30);
    label(g,(sample.length-first)+' 字符',L+365,695,focus,P.gold,'center',30);
  }
  if(chunk){
    const t=tape[0],seq=String.fromCharCode(...expandId(byteId(t.symbol)));
    id(g,byteId(t.symbol),L+67,795,41,chunk,P.green);
    g.line([L+130,795,L+203,795],P.green,2.8,chunk,true,true);
    letter(g,seq,L+314,795,47,chunk,P.green);
  }
}
function bands(g:Stage,x:number,y:number,w:number,h:number,col:string,a:number){
  for(let j=0;j<6;j++)g.data([x+j*w/6+1,y,w/6-3,h],col,a);
}
function miniature(g:Stage,x:number,w:number,k:number,p:number,col:string,name:string,focus:number){
  const y=415,h=30;
  label(g,name,x+w/2,316,1,col,'center',37);
  // A cutaway at the bottom of a real V×D matrix. The gap elides the middle
  // rows; it does not exaggerate the relative size of 259 versus 256.
  bands(g,x,y,w,h,col,.7);bands(g,x,y+h+4,w,h,col,.7);
  for(let j=0;j<3;j++)g.dot(x+w/2,509+j*9,2.4,col,1);
  bands(g,x,546,w,h,col,.82);
  for(let i=0;i<3;i++){
    const on=Math.min(1,Math.max(0,p-i));
    if(on>0)bands(g,x,581+i*35,w,h*on,col,.75+.25*focus);
  }
  if(focus)g.path([[x-6,399],[x-14,399],[x-14,578+35*p],[x-6,578+35*p]],col,2.6,focus,true);
  label(g,'V × D',x+w/2,749,1,P.white,'center',35);
  id(g,'V = '+(256+k),x+w/2,809,26,.9,col);
}
function frequency(g:Stage,k:number,focus:number){
  const x=1335,w=R-x,base=659,counts=new Map<number,number>();
  for(const tok of rounds[k]){
    const v=byteId(tok.symbol);counts.set(v,(counts.get(v)??0)+1);
  }
  const sorted=[...counts.entries()].sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
  label(g,'本串频次',x,316,1,P.white,'left',33);
  g.line([x,base+2,R,base+2],P.axis,2,1,false,true);
  const pitch=w/sorted.length;
  sorted.forEach(([token,n],i)=>{
    const cx=x+(i+.5)*pitch,bw=Math.min(46,pitch-12),rare=n===1,ink=rare?P.gold:P.green;
    const h=n*32;
    g.data([cx-bw/2,base-h,bw,h],ink,rare?1-.74*focus:1);
    id(g,n,cx,base-h-24,30,1,ink);
    id(g,token,cx,base+39,23,1);
  });
  label(g,'Token ID',R,765,1,P.white,'right',29);
}
export function vocabTradeoff(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues,pos=schedule(f,c),k=Math.round(pos);
  const x0=490,x1=1150,y=183;
  label(g,'词表',L,y,1,P.white,'left',43);
  id(g,'V',421,y,52,1,P.gold);
  g.line([x0,y,x1,y],P.axis,3,1,false,true);
  for(let j=0;j<4;j++){
    const x=mix(x0,x1,j/3);
    g.line([x,y-13,x,y+13],P.white,2,.8);
    id(g,256+j,x,y+52,30,j===k?1:.55,j===k?P.gold:P.white);
  }
  g.dot(mix(x0,x1,pos/3),y,12,P.gold,1,true);
  if(f>=c.range)label(g,'常用：数万–十余万',R,y,move(f-c.range,26),P.gold,'right',35);
  sequenceChart(g,k,move(f-c.context,26),move(f-c.chunk,21));
  miniature(g,813,162,k,pos,P.cyan,'Embedding',move(f-c.embed,24));
  miniature(g,1063,162,k,pos,P.purple,'LM head',move(f-c.head,23));
  frequency(g,k,move(f-c.few,25));
  const a=b.intro(.24);for(const m of g.items)m.a*=a;
}

function lock(g:Stage,x:number,y:number,a:number){
  const points:[number,number][]=[];
  for(let j=0;j<=12;j++){
    const angle=Math.PI+j*Math.PI/12;
    points.push([x+15*Math.cos(angle),y-4+19*Math.sin(angle)]);
  }
  g.path(points,P.gold,3,a);
  g.rect([x-21,y-3,42,33],P.gold,3,a);
  g.dot(x,y+11,3.5,P.gold,a);
}
const oldYs=[221,281,341,504,564,624],newYs=[690,766],cols=6;
function parameterTable(g:Stage,x:number,w:number,col:string,name:string,index:number,f:number,c:Record<string,number>){
  const old=1-.80*move(f-c.resize,27);
  label(g,name,x+w/2,111,1,col,'center',51);
  label(g,'D',x+w/2,154,1,P.white,'center',29);
  g.path([[x,193],[x,179],[x+w,179],[x+w,193]],P.white,2,1,true);
  for(const y of oldYs)bands(g,x,y,w,46,col,old);
  for(let j=0;j<3;j++)g.dot(x+w/2,428+j*12,2.7,P.white,Math.max(.4,old));
  const addr=(s:string,y:number,ink:string,a:number)=>g.text(s,x-15,y,28,'formula',{font:'mono',color:ink,align:'right',a});
  addr('0',oldYs[0]+23,P.white,Math.max(.5,old));
  addr('V−1',oldYs.at(-1)!+23,P.white,Math.max(.5,old));
  lock(g,x+w+34,444,move(f-c.resize,23));
  newYs.forEach((y,i)=>{
    const a=move(f-c.append-i*13,19),seed=move(f-c.init-i*9,22);
    if(!a)return;
    g.rect([x-3,y-3,w+6,58],P.gold,2.2,a,true,true);
    addr(i?'V+1':'V',y+25,P.gold,a);
    const span=w/cols,ink=i===0?P.green:P.gold;
    for(let j=0;j<cols;j++){
      const cx=x+j*span+3,cw=span-6;
      g.rect([cx,y+3,cw,46],ink,1.2,.56*a,true);
      if(!seed)continue;
      // Each slot has the same D columns as an old row. The inner bar shows
      // one initialized coordinate; only the two appended rows get updates.
      const phase=(j*7+i*5+index*3)%11,fit=move(f-c.train,83);
      const v=mix(.23+.065*phase,.29+.06*((phase*7+2)%11),fit);
      const pulse=f<c.train?0:Math.sin(Math.PI*move(f-c.train-phase,45));
      g.data([cx+3,y+46-40*v,cw-6,40*v],ink,seed*(.78+.22*pulse));
    }
  });
  const added=newYs.filter((_,i)=>f>c.append+i*13).length;
  label(g,added?'(V + '+added+') × D':'V × D',x+w/2,853,1,P.white,'center',32);
}
export function vocabSurgery(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues;
  if(f<c.open+16){
    const prev=rows.vocab_tradeoff;
    vocabTradeoff(g,new Clock(prev,prev.frames-1));
    for(const m of g.items)m.a*=1-move(f-c.open,16);
    return;
  }
  const a=move(f-(c.open+16),20),x1=481,x2=1237,w=344;
  parameterTable(g,x1,w,inks[0],'嵌入表',0,f,c);
  parameterTable(g,x2,w,inks[1],'输出层',1,f,c);
  for(const [i,tag] of ['<|user|>','<|tool|>'].entries()){
    const on=move(f-(i?c.tool:c.role),17),y=newYs[i]+25;
    if(on)letter(g,tag,L+37,y,34,on,i===0?P.green:P.gold);
  }
  const wired=move(f-c.connect,24);
  if(wired){
    for(const [i,y] of newYs.entries())
      g.line([x1+w+16,y+25,x2-89,y+25],i?P.gold:P.green,2.7,wired,true,true);
  }
  // Outside braces refer only to old rows, even after the new rows arrive.
  const y0=oldYs[0],y1=oldYs.at(-1)!+46;
  g.path([[x1-112,y0],[x1-128,y0],[x1-128,y1],[x1-112,y1]],P.cyan,2.5,.75,true);
  g.path([[x2+w+62,y0],[x2+w+78,y0],[x2+w+78,y1],[x2+w+62,y1]],P.purple,2.5,.75,true);
  for(const m of g.items)m.a*=a;
}
