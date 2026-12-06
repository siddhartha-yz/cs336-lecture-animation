import type {Stage,Bounds} from '../../stage';
import {P,at,during,phase,frac,clamp,ease,mix,math,label,source,matrix,cell,curve,axes,focus,arrive,leave,fadeMarks,type Painter} from './ink';

const top:Bounds=[254,194,485,59];
function stack(g:Stage,local:number,full:number,focusTop:number){
  const [x,y,w,h]=top;
  for(let i=0;i<8;i++){
    const yy=y+i*68,ink=i===0?P.gold:P.cyan;
    const a=i===0?.4+.6*full:(.4+.6*local)*(1-.82*focusTop);
    g.glass([x,yy,w,h],ink,a);
    math(g,String(8-i),x-25,yy+h/2,25,P.white,a,'right');
    if(i===0){
      matrix(g,[x+25,yy+10,70,39],4,7,ink,a);
      label(g,'Full Softmax',x+137,yy+30,33,P.white,a,'left');
    }else{
      // These are recurrent states, not the diagonal masks of the earlier 7:1 stack.
      matrix(g,[x+29,yy+15,40,30],3,4,ink,a);
      g.path([[x+73,yy+30],[x+92,yy+30],[x+92,yy+9],[x+49,yy+9],[x+49,yy+13]],ink,1.6,a);
      if(i===4)label(g,'Lightning Linear',x+137,yy+30,32,P.white,a,'left');
      else g.line([x+117,yy+30,x+w-26,yy+30],ink,1.3,.47*a,false,true);
    }
  }
  label(g,'MiniMax-M1',x,125,45,P.white,1,'left');
  math(g,'7 : 1',x+w,127,40,P.gold,full,'right');
}

export const minimax:Painter=(g,b)=>{
  const full=at(b,'full'), local=at(b,'layers',55), bench=at(b,'bench',42);
  stack(g,local,full,0);
  const retained=g.items.length;
  label(g,'混合层栈 · Hybrid Stack',254,772,32,P.white,at(b,'ratio'),'left');
  label(g,'准确率 · Accuracy (%)',913,124,37,P.white,.26+.74*bench,'left');
  // The two clusters in the original class figure (CS336 lecture_04.pdf,
  // p. 6, via intake/l04/sources.md). Exact values: MiniMax-M1 report,
  // Table 2, https://arxiv.org/html/2506.13585v1#S6.T2 .
  // Use original R1, not R1-0528; the highlighted MiniMax is the 80k model.
  const tasks=['AIME 2024','LiveCodeBench'],xs=[1190,1470],barW=172;
  const models=['MiniMax-M1-80k','OpenAI o3','DeepSeek-R1'];
  const scores=[[86.0,65.0],[91.6,75.8],[79.8,55.9]];
  const act=[at(b,'math',36),at(b,'o3',36),at(b,'r1',36)];
  const colors=[P.lightCyan,P.gold,P.green];
  for(let c=0;c<2;c++)label(g,tasks[c],xs[c],207,28,P.white,.19+.81*bench,'left');
  for(let r=0;r<3;r++){
    const yy=274+r*64;
    label(g,models[r],913,yy,31,colors[r],.20+.80*act[r],'left');
    for(let c=0;c<2;c++){
      const v=scores[r][c], on=act[r]*at(b,c===0?'math':'code');
      g.line([xs[c],yy+13,xs[c]+barW,yy+13],P.axis,1.2,.38+.62*on);
      if(on>0)g.data([xs[c],yy-9,barW*v/100*on,18],colors[r],.90*on);
      math(g,v.toFixed(1),xs[c]+barW+13,yy,27,P.white,on,'left');
    }
  }
  source(g,'MiniMax, 2025',1718,447,P.gloss,bench);
  const x=1010,y=750,w=557,h=207,scale=at(b,'scale',70),u=.15+.85*during(b,'scale','gentle');
  label(g,'长上下文 · FLOPs',940,490,30,P.white,.42+.58*scale,'left');
  g.tex('L \\propto N \\qquad Q \\propto N^2',1666,490,24,'formula',{color:P.white,a:scale,align:'right'});
  axes(g,x,y,w+50,h+12,.6+.4*scale);
  // L has linear work, Q quadratic work. All eight layers still include Q once.
  const pure=(t:number):[number,number]=>[x+w*t,y-h*t*t];
  const hybrid=(t:number):[number,number]=>[x+w*t,y-h*(t*t/8+.15*7*t/8)];
  curve(g,pure,1,P.coral,.16);curve(g,hybrid,1,P.green,.16);
  curve(g,pure,u,P.coral,.5+.5*scale,4,6);curve(g,hybrid,u,P.green,.5+.5*scale,4,6);
  math(g,'8Q',x+w+23,y-h,28,P.coral,scale,'left');
  math(g,'7L + Q',x+w+20,hybrid(1)[1]-8,28,P.green,scale,'left');
  math(g,'N',x+w+43,y+31,28,P.white);
  fadeMarks(g,leave(b),retained);
};

const size=9,period=23;
const bit=(j:number,i:number,seed:number)=>{
  const n=Math.sin((j+3)*79.41+(i+7)*41.37+seed)*8192.17;
  return n-Math.floor(n)>.56?1:0;
};
const initial=(r:number,c:number)=>(r===2||r===6)&&c>=1&&c<=7?1:0;
const outer=(j:number,r:number,c:number)=>bit(j,r,2)*bit(j,c,11);
const totals:number[][]=[Array(size*size).fill(0)];
for(let j=0;j<period;j++)
  totals.push(totals[j].map((s,i)=>s+outer(j,Math.floor(i/size),i%size)));
// Closed-form accumulation of complete periods and a remainder. The first
// write retains exactly coefficient 1 even after the millionth write.
function memory(g:Stage,box:Bounds,n:number,a:number) {
  const repeats=Math.floor((n-1)/period), tail=(n-1)%period;
  const spill=totals[tail].map((v,i)=>v+repeats*totals[period][i]);
  const max=Math.max(1,...spill.map((v,i)=>v+initial(Math.floor(i/size),i%size)));
  // Preserve both the spatial pattern and its growing absolute magnitude.
  const exposure=.27+.71*clamp(Math.log10(max)/5.4);
  matrix(g,box,size,size,P.cyan,a,.16);
  for(let r=0;r<size;r++)for(let c=0;c<size;c++){
    const idx=r*size+c,signal=initial(r,c),interference=spill[idx];
    if(signal)cell(g,box,size,size,r,c,P.cyan,a*.96/Math.sqrt(max));
    if(interference)cell(g,box,size,size,r,c,P.orange,a*Math.sqrt(interference/max)*exposure);
  }
}

export const blur:Painter=(g,b)=>{
  const zoom=at(b,'layer',70), open=at(b,'plain',58), add=at(b,'piling',45);
  stack(g,1,1,zoom);
  const retained=g.items.length;
  focus(g,top,P.gold,zoom);
  label(g,'前沿混合 · Frontier Hybrids',254,772,32,P.gold,at(b,'frontier'),'left');
  const field:Bounds=[1194,278,421,421], tiny:Bounds=[873,410,119,119];
  const decades=during(b,'piling','first')+5*during(b,'first','million');
  const n=Math.round(10**decades);
  const seen=.20+.80*open;
  // The original trace is held outside the sum, making loss of contrast legible.
  memory(g,tiny,1,seen);math(g,'j = 1',932,570,29,P.cyan,seen);
  g.line([1011,469,1169,469],P.gold,2.2,seen,true,true);
  const fly=frac(phase(b,'piling',96));
  if(add>0 && b.frame<b.row.cues.million){
    const part:Bounds=[mix(1014,1134,fly),mix(445,428,fly),41,41];
    const j=Math.floor(phase(b,'piling',96))%period;
    matrix(g,part,size,size,P.orange,Math.sin(Math.PI*fly)*add,.17);
    for(let r=0;r<size;r++)for(let c=0;c<size;c++)if(outer(j,r,c))
      cell(g,part,size,size,r,c,P.orange,Math.sin(Math.PI*fly)*add);
  }
  memory(g,field,n,seen);
  focus(g,field,P.cyan,open*(1-decades/6));
  focus(g,field,P.orange,open*decades/6);
  const equal=at(b,'equal',34);
  focus(g,tiny,P.cyan,at(b,'permanent',55));
  g.tex('S_t =',1092,146,48,'formula',{color:P.white,a:seen});
  g.tex('\\displaystyle\\sum_{j=1}^{t}',1230,146,40,'formula',{color:P.white,a:seen});
  g.tex('1 \\cdot',1325,146,44,'formula',{color:P.gold,a:.18+.82*equal});
  g.tex('k_j v_j^\\top',1472,146,48,'formula',{color:P.white,a:seen});
  // n is an integer token count throughout the logarithmic sweep.
  const counter=n===1000000?'10^6':n.toLocaleString('en-US').replace(/,/g,'{,}');
  g.tex('t = '+counter,1405,747,38,'formula',{color:n===1?P.lightCyan:P.orange,a:open});
  label(g,'等权累加 · Unweighted Sum',1050,825,29,P.gold,equal,'center',equal);
  const blur=at(b,'forget',35);
  label(g,'记忆过载 · Memory Blur',1520,825,29,P.orange,blur,'center',blur);
  fadeMarks(g,arrive(b),retained);
  if(zoom>0)g.camera(1+.015*zoom,0,0,[500,300]);
};
