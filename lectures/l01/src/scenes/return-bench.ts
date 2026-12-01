// The two columns measure different things: a reader can address a letter;
// the model receives one position per token, including partial UTF-8 characters.
import {Clock,Stage,mix,type Bounds} from '../stage';
import {PALETTE as P} from '../theme/palette';
import {fruit,sum,greeting,phrase,separate,visible,raw,type Piece} from '../data/specimens';
import {L,R,label,letter,id,move,tokenInk} from './bench';

const cue=(b:Clock,k:string,d=20)=>move(b.frame-b.row.cues[k],d);
function tickTape(g:Stage,str:string,x:number,y:number,step:number,a:number,hot:(s:string,i:number)=>boolean){
  [...str].forEach((s,i)=>{
    const xx=x+i*step,ink=hot(s,i)?P.gold:P.white;
    letter(g,s,xx+step/2,y,42,a,ink);
    g.line([xx,y+33,xx,y+43],P.axis,1.6,a,false,true);
    if(ink===P.gold)g.line([xx+5,y+26,xx+step-5,y+26],P.gold,2.8,a);
  });
  g.line([x,y+38,x+str.length*step,y+38],P.axis,1.6,a,false,true);
}
function wordBox(g:Stage,box:Bounds,s:string,ink:string,a:number,size:number,code?:number){
  g.glass(box,ink,a);
  const [x,y,w,h]=box;
  letter(g,s,x+w/2,y+h*(code===undefined?.5:.35),size,a);
  if(code!==undefined)id(g,code,x+w/2,y+h*.76,25,a);
}
export function revisit(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues;
  const focus=f>=c.chinese?3:f>=c.column?2:f>=c.reverse?1:f>=c.letters?0:-1;
  const gain=(i:number)=>focus===-1?.78:focus===i?1:.20;
  const word=raw(fruit),rx=1003,rw=R-rx;
  label(g,'字符 · Characters',L,122,1,P.white,'left',43);
  label(g,'模型输入 · Token IDs',rx,122,1,P.lightCyan,'left',43);
  const cutX=887;
  for(const [a,z] of [[179,375],[454,815]])g.line([cutX,a,cutX,z],P.axis,2,1,false,true);
  const y=256,dx=52,mark=cue(b,'spell'),a=gain(0);
  tickTape(g,word,L,y,dx,a,ch=>mark>.01&&ch==='r');
  const scan=move(f-c.return,Math.max(1,c.letters-c.return));
  if(f<c.chunks){const x=L+dx*(.5+9*scan);g.path([[x-8,y-46],[x,y-37],[x+8,y-46]],P.gold,3,1);}
  const open=cue(b,'chunks',28);
  let pos=rx;
  for(const [i,[s,n]] of fruit.entries()){
    const w=rw*s.length/word.length;
    wordBox(g,[pos+4,212,w-8,83],s,tokenInk(i),a*(.55+.45*open),39,n);pos+=w;
  }
  const ar=gain(1),flip=cue(b,'reverse',27);
  label(g,'反转 · Reverse',L,346,ar,P.white,'left',27);
  // Pairs trade places from the outside in. Fixed cells keep both letters
  // legible; they never all cross at the midpoint of the ruler.
  [...word].forEach((ch,i)=>{
    const t=move(f-c.reverse-3*Math.min(i,word.length-1-i),14);
    letter(g,t<.5?ch:word[word.length-1-i],L+(i+.5)*dx,413,42,ar*Math.abs(2*t-1));
  });
  const widths=fruit.map(([s])=>rw*s.length/word.length);
  for(const [i,[s]] of fruit.entries()){
    const pre=widths.slice(0,i).reduce((n,x)=>n+x,0),w=widths[i];
    const x=rx+mix(pre,rw-pre-w,flip);
    // Lift the outer pieces into separate tracks while they pass.
    const dy=(i-1)*60*Math.sin(Math.PI*flip);
    const ink=i===1?1:Math.max(1-move(flip,.19),move(flip-.82,.18));
    wordBox(g,[x+4,383+dy,w-8,62],s,tokenInk(i),ar*ink,32);
  }
  g.text('≠',cutX,414,52,'formula',{font:'math',color:P.coral,a:ar*flip});
  const aa=gain(2);const start=L+258;
  ['127','677','804'].forEach((s,r)=>{
    [...s].forEach((digit,i)=>id(g,digit,start+i*54,506+r*46,36,aa));
  });
  letter(g,'+',start-62,552,36,aa,P.gold);
  g.line([start-89,574,start+139,574],P.white,2,aa,false,true);
  label(g,'竖式',L,548,aa,P.white,'left',27);
  const pitch=rw/sum.length;
  sum.forEach(([s],i)=>wordBox(g,[rx+i*pitch+2,523,pitch-4,66],visible(s),tokenInk(i),aa,30));
  const az=gain(3),slot=79,context=cue(b,'context',25);
  for(const [i,nums] of [greeting.en,greeting.zh].entries()){
    const yy=678+i*79,ink=i?P.green:P.cyan;
    g.text(i?greeting.zhText:greeting.enText,L,yy+25,42,'sample',{font:i?'serif':'mono',align:'left',a:az});
    g.line([L,yy+54,L+(i?2:9)*45,yy+54],P.axis,1.5,az,false,true);
    for(let j=0;j<=(i?2:9);j++)g.line([L+j*45,yy+48,L+j*45,yy+60],P.axis,1.5,az);
    nums.forEach((n,j)=>{
      const on=i?move(f-c.chinese-j*8,20):1;
      const x=rx+j*slot;g.glass([x+2,yy,slot-4,52],ink,az*(.24+.76*on));
      id(g,n,x+slot/2,yy+26,25,az*(.24+.76*on));
    });
    if(i)for(let j=0;j<2;j++){
      const left=rx+j*3*slot+3,right=left+3*slot-7;
      g.path([[left,yy+59],[left,yy+68],[right,yy+68],[right,yy+59]],ink,2,az*context);
      g.text('谢',(left+right)/2,yy+91,26,'sample',{a:az*context});
    }
    id(g,nums.length+' tokens',R-85,yy+25,28,az*(.55+.45*context),ink);
  }
  const alpha=b.intro(.28);for(const m of g.items)m.a*=alpha;
}

type Pt=[number,number];
function bezier(from:Pt,p:Pt,q:Pt,to:Pt,t:number):Pt{
  const u=1-t;return [0,1].map(i=>u*u*u*from[i]+3*u*u*t*p[i]+3*u*t*t*q[i]+t*t*t*to[i]) as Pt;
}
function track(g:Stage,points:[Pt,Pt,Pt,Pt],ink:string,t:number,alpha:number){
  const at=(s:number)=>bezier(...points,s);
  g.path(Array.from({length:40},(_,i)=>at(i/39)),ink,1.5,alpha*.3,false,true);
  if(t>0){g.path(Array.from({length:40},(_,i)=>at(t*i/39)),ink,3,alpha);
    g.dot(...at(t),7,ink,alpha,true);}
}
export function trailingSpace(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues,step=64,src=raw(phrase),joint=cue(b,'joined',20),loose=cue(b,'alone',18),fork=cue(b,'split',28);
  label(g,'尾随空格 · Trailing Space',L,118,1,P.white,'left',42);
  label(g,'训练分布 · Training Distribution',R,118,1,P.white,'right',34);
  const boundary=raw(phrase.slice(0,2)).length;
  [...src].forEach((s,i)=>letter(g,visible(s),L+(i+.5)*step,207,45,i>boundary?.5:1,i===boundary?P.gold:P.white));
  g.line([L,252,L+step*src.length,252],P.axis,2,1,false,true);
  for(let i=0;i<=src.length;i++)g.line([L+i*step,244,L+i*step,262],P.axis,2,1);
  const idx=L+(boundary+.5)*step,spot=cue(b,'space');
  g.path([[idx-21,228],[idx-21,236],[idx+21,236],[idx+21,228]],P.gold,3,spot);
  function lane(pieces:Piece[],y:number,bottom:boolean){
    label(g,bottom?'分开 · Split':'整串 · Joint',L,y-39,1,P.white,'left',30);
    let off=0;
    for(const [i,[s,n]] of pieces.entries()){
      const x=L+off*step,w=s.length*step,ink=i<2?P.lightCyan:bottom?(i===2?P.coral:P.purple):P.green;
      const waiting=bottom? .18+.82*cue(b,'isolated',28):.47+.53*cue(b,'train');
      const focus=(i<2?.58:1)*waiting;
      g.glass([x+3,y,w-6,100],ink,focus);
      letter(g,visible(s),x+w/2,y+33,36,focus);
      // Keep the shelf ready; reveal the highlighted address at the spoken numeral.
      id(g,n,x+w/2,y+77,i===2&&bottom?27:33,focus*(i<2?1:bottom?(i===2?loose:fork):joint));
      off+=s.length;
    }
  }
  lane(phrase,357,false);lane(separate,651,true);
  const xsplit=L+(boundary+1)*step,edge=cue(b,'isolated');
  g.line([xsplit,613,xsplit,761],P.gold,2.3,edge,false,true,true);
  label(g,'Prompt',xsplit-9,791,edge,P.gold,'right',25);
  const x0=1195,x1=R,base=699,top:Pt=[1387,329];
  // Qualitative density contour: these are two encodings, not measured probabilities.
  const density=(t:number)=>base-370*Math.exp(-((t-.402)**2)/.047);
  const shape=Array.from({length:76},(_,i):Pt=>[mix(x0,x1,i/75),density(i/75)]);
  const seen=.30+.7*cue(b,'train');
  g.line([x0,base,x1,base],P.axis,2,1,true,true);
  for(let i=0;i<shape.length;i+=2){
    const [x,y]=shape[i];g.line([x,y,x,base],i>55?P.coral:P.green,2,seen*(i>55?.37:.20));
  }
  g.path(shape,P.green,3,seen,true);
  label(g,'高频',top[0],272,.36+.64*joint,P.green,'center',32);
  const startX=L+src.length*step+12;
  track(g,[[startX,408],[1243,408],[1270,329],top],P.green,cue(b,'bind',Math.max(24,c.joined-c.bind)),seen);
  const fall=cue(b,'out',37);
  track(g,[[startX,700],[1232,700],[1342,484],[1646,696]],P.coral,fork*(.32+.68*fall),.17+.83*loose);
  g.line([1576,711,R,711],P.coral,4,fall,false,true);
  label(g,'分布外 · Out of Distribution',R,781,fall,P.coral,'right',31);
  const a=b.intro(.26);for(const m of g.items)m.a*=a;
}
