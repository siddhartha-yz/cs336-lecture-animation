import {P,type Painter,type Stage,type Pt,on,travel,clamp,mix,ease,focus,
  text,term,trace,packet,pointAt,designAxes,brace} from './ink';

// One fully specified dot product behind the eight bars. Only the first two
// coordinates of u are nonzero; Norm is softmax, followed by a sparse mask
// (no post-TopK renormalization). The two unchanged gates multiply the FFNs.
const u=[1,-1,0,0,0,0,0,0];
const mass=[6,29,8,4,12,24,10,7];
const E=mass.map((v,i)=>[Math.log(v)+(i+1)/8,(i+1)/8,...[3,1,4,2,5,0].map(n=>(i+n)%7/7)]);
const logits=E.map(column=>column.reduce((s,v,k)=>s+v*u[k],0));
const z=logits.reduce((s,v)=>s+Math.exp(v),0);
const scores=logits.map(v=>Math.exp(v)/z);
const selected=scores.map((_,i)=>i).sort((i,j)=>scores[j]-scores[i]).slice(0,2);
const sub=(n:number)=>'₀₁₂₃₄₅₆₇₈₉'[n];
const barX=(i:number)=>724+64*i;

export const linearRouter:Painter=(g,b)=>{
  const m=on(b,'multiply',20),vec=on(b,'token'),dot=travel(b,'dot','experts'),norm=on(b,'norm',24);
  const mask=travel(b,'zero','top'),top=on(b,'top'),work=on(b,'apply'),weighted=on(b,'gates');
  const residual=on(b,'residual',25);
  term(g,'线性路由','Linear router',178,100,40,P.white);
  const eqY=206;
  g.tex('s = \\operatorname{Norm}(u^\\top E)',396,eqY,50,'formula',{color:P.gold,a:focus(m,.68)});
  g.line([668,eqY,738,eqY],P.axis,2.4,1,true);
  g.tex('g = \\operatorname{TopK}(s)',940,eqY,46,'formula',{color:P.green,a:focus(top,.27)});
  g.line([1132,eqY,1198,eqY],P.axis,2.4,1,true);
  g.tex('y = u + \\sum_{i \\in \\operatorname{TopK}(s)} g_i \\operatorname{FFN}_i(u)',1487,eqY+4,38,'formula',{color:P.white,a:focus(work,.24)});
  const uy=329,h=237,ux=248,mx=460,mw=114;
  const va=focus(vec,.55),ma=focus(m,.50);
  text(g,'u',ux+21,290,43,P.lightCyan,va);
  g.glass([ux,uy,43,h],P.cyan,va);
  u.forEach((n,i)=>{
    const yy=uy+10+i*(h-20)/8,c=n<0?P.purple:P.lightCyan;
    if(n!==0)g.data([ux+7,yy,29,22],c,va);
    else g.rect([ux+7,yy,29,22],P.cyan,1,va*.39);
  });
  g.line([ux+64,448,mx-24,448],P.lightCyan,2.6,ma,true,true);
  text(g,'E',mx+mw/2,290,41,P.gold,ma);
  g.glass([mx,uy,mw,h],P.gold,ma);
  E.forEach((col,i)=>{
    const amt=dot*8-i;
    const active=focus(clamp(amt),.24),xx=mx+6+i*(mw-12)/8;
    col.forEach((v,j)=>{
      const hh=5+Math.min(17,5*Math.abs(v));
      g.data([xx,uy+12+j*(h-20)/8+17-hh/2,(mw-12)/8-3,hh],P.gold,ma*active);
    });
  });
  g.tex('d \\times 1',ux+22,606,29,'formula',{color:P.lightCyan,a:va});
  g.tex('d \\times N',mx+mw/2,606,29,'formula',{color:P.gold,a:ma});
  g.line([mx+mw+10,448,675,448],P.gold,2.3,ma,true,true);
  const baseline=567,scale=660;
  g.line([695,baseline,1230,baseline],P.axis,2.3,1,false,true);
  scores.forEach((s,i)=>{
    const x=barX(i),win=selected.includes(i),rawH=scale*s;
    const built=ease((dot*8-i)*1.4);
    const tall=rawH*(win?1:1-mask);
    g.rect([x-19,baseline-rawH,38,rawH],P.lightCyan,1.6,
      (1-built)*.32+((1-built)*.68+built)*mask*(win?.0:.23),true,true);
    const c=win&&top>.5?P.green:P.cyan;
    if(tall>0&&built>0)g.data([x-19,baseline-tall*built,38,tall*built],c,focus(built));
    text(g,String(i+1),x,600,25,P.white,win?1:mix(1,.36,mask));
    const label=(win?'':s.toFixed(2));
    if(label)text(g,label,x,baseline-rawH-23,24,P.white,norm*(1-mask));
    // Winning gate values move to the FFNs before their dispatch wires appear.
    if(win)text(g,s.toFixed(2),x,baseline-rawH-24,26,P.green,norm*(1-work));
  });
  term(g,'门控分数','Gate scores',960,659,30,P.white,norm,'center');
  // A geometric zoom of the size disparity: for one SwiGLU expert there are
  // three d×d_ff projections, versus just d×N for the entire router.
  g.tex('dN \\ll 3dh',477,679,34,'formula',{color:P.white,a:residual});
  text(g,'h = FFN width',477,717,24,P.white,residual);
  const destX=1351,destW=286,endX=1706;
  selected.forEach((i,j)=>{
    const yy=375+j*138,x=barX(i),yyBar=baseline-scores[i]*scale;
    const wire:Pt[]=[[x,yyBar-6],[x,305+j*22],[1273-j*14,305+j*22],[1273-j*14,yy],[destX-9,yy]];
    trace(g,wire,work,P.green,1,2.4);
    packet(g,wire,travel(b,'apply','ffn'),P.gold,1,6);
    g.glass([destX,yy-39,destW,78],P.green,focus(work,.19));
    g.tex(`\\operatorname{SwiGLU}_{${i+1}}`,destX+destW/2,yy,36,'formula',{color:P.white,a:focus(work,.22)});
    g.tex(`g_{${i+1}} = ${scores[i].toFixed(2)}`,destX+destW/2,yy+66,29,'formula',{color:P.gold,a:weighted});
    const gateX=destX+destW+35;
    trace(g,[[destX+destW-42,yy+66],[gateX,yy+66],[gateX,yy+18]],weighted,P.gold,1,2);
    g.line([destX+destW,yy,gateX-16,yy],P.green,2.5,work);
    g.dot(gateX,yy,15,P.gold,weighted,true);
    text(g,'×',gateX,yy,25,P.bg,weighted);
    // Both outputs join the same sum from the upper, isolated collector.
    const collect:Pt[]=[[gateX+16,yy],[endX,yy],[endX,733]];
    trace(g,collect,travel(b,'sum','residual'),P.green,1,2.8);
  });
  const skip:Pt[]=[[ux,uy+h-15],[201,uy+h-15],[201,757],[endX-22,757]];
  trace(g,skip,1,P.white,mix(.34,1,residual),2.7);
  packet(g,skip,travel(b,'sum','residual'),P.lightCyan,1,6);
  text(g,'u',230,721,30,P.white,vec);
  g.dot(endX,757,20,P.white,focus(residual,.28),true);
  g.line([endX-9,757,endX+9,757],P.bg,2.3,focus(residual,.28));
  g.line([endX,748,endX,766],P.bg,2.3,focus(residual,.28));
  g.line([endX+24,757,1780,757],P.white,2.6,focus(residual,.28),true,true);
  term(g,'残差','Residual stream',889,814,33,P.white,focus(residual,.30),'center');
};

// Same literal is highlighted in the input, travels through E, and is then
// collected at the output. The numbered bins follow the signed Chinese track.
const samples=[
  {pre:'f(x',hit:',',post:' y)',group:0},
  {pre:'sum(xs)',hit:';',post:'',group:0},
  {pre:'',hit:'def',post:' f(x):',group:1},
  {pre:'    return ',hit:'0x2A',post:'',group:1},
  {pre:'s = "',hit:'日本語',post:'"',group:2},
  {pre:'t = "',hit:'中文',post:'"',group:2},
];
const binColors=[P.gold,P.cyan,P.green];
const binIds=[1,2,7],binY=(i:number)=>309+i*158;
function scriptBin(g:Stage,i:number,a:number,pop:number){
  const x=1320,y=binY(i),w=375,c=binColors[i];
  g.glass([x,y-53,w,106],c,a);
  text(g,'Expert '+binIds[i],x+22,y-21,28,P.white,a,'left','anchor');
  const entries=[',  .  ;  :  ()','def  return  0x2A','日本語   /   中文'];
  text(g,entries[i],x+22,y+24,31,P.white,a*pop,'left','sample',i===2?'serif':'mono');
}
const tokY=(i:number)=>292+i*71;
export const lexicon:Painter=(g,b)=>{
  const refute=on(b,'refute',30),show=on(b,'token',30),matrix=on(b,'matrix',24);
  const ready=[on(b,'punct',22),on(b,'syntax',22),on(b,'script',22)];
  const myth=1-.82*refute;
  text(g,'领域专家？',180,145,40,P.white,mix(1,.64,refute),'left','anchor','serif');
  text(g,'Domain experts?',181,207,34,P.white,mix(1,.64,refute),'left','anchor');
  const names=['Medical','Law','Wall Street Journal'],keys=['medical','law','journal'];
  for(let i=0;i<3;i++){
    const y=278+i*150,a=focus(on(b,keys[i]),.26)*myth;
    g.glass([179,y,345,88],P.purple,a);
    text(g,names[i],351,y+44,32,P.white,a,'center','anchor');
    trace(g,[[188,y+84],[512,y+6]],refute,P.coral,.95,3.1);
  }
  term(g,'词元','Tokens',626,175,37,P.white,focus(show,.36));
  const labelKeys=['assign','punct','syntax','numbers','script','micro'];
  const phases=samples.map((_,i)=>{
    const start=b.row.cues[labelKeys[i]],end=i<5?b.row.cues[labelKeys[i+1]]:b.row.frames-50;
    return clamp((b.frame-start)/(end-start));
  });
  samples.forEach(({pre,hit,post,group},i)=>{
    const yy=tokY(i),x=627,sz=30,p=phases[i],c=binColors[group];
    const mono=sz*.602,wide=group===2;
    const w=wide?Array.from(hit).length*sz:hit.length*mono;
    const from=x+pre.length*mono;
    const focusRow=ease(p/.12)*(1-ease((p-.77)/.23));
    const a=focus(show,.32)*mix(.68,1,focusRow);
    text(g,pre,x,yy,sz,P.white,a,'left','sample','mono');
    text(g,hit,from,yy,sz,c,a,'left','sample',wide?'serif':'mono');
    text(g,post,from+w,yy,sz,P.white,a,'left','sample','mono');
    if(focusRow>0)g.line([from,yy+26,from+w,yy+26],c,3.3,focusRow);
    const bendX=1060,mergeX=1130;
    const path:Pt[]=[[1011,yy],[bendX,yy],[mergeX,435],[1203,435],[1260,binY(group)],[1312,binY(group)]];
    trace(g,path,1,c,show*mix(.17,.89,focusRow),1.95);
    const t=ease(p);
    if(t>0&&t<1){
      const [px,py]=pointAt(path,t),a=ease(Math.min(t,1-t)/.10);
      g.dot(px,py,5,c,a,true);
      // The label trails above its own input row. As the wires converge,
      // hand off to the dot instead of carrying glyphs through E and the bin.
      const labelA=a*ease((mergeX-px)/(mergeX-bendX));
      text(g,hit,Math.min(px,bendX)-12,yy-24,26,P.white,labelA,'right','sample',wide?'serif':'mono');
    }
  });
  const ex=1126,ey=293,ew=66,eh=323;
  g.glass([ex,ey,ew,eh],P.gold,focus(matrix,.35));
  for(let j=1;j<5;j++)g.line([ex+ew*j/5,ey+8,ex+ew*j/5,ey+eh-8],P.gold,1.1,focus(matrix,.42));
  g.tex('E',ex+ew/2,247,41,'formula',{color:P.gold,a:focus(matrix,.42)});
  g.tex('u^\\top E',ex+ew/2,662,32,'formula',{color:P.gold,a:focus(matrix,.42)});
  for(let i=0;i<3;i++)scriptBin(g,i,focus(ready[i],.25),ready[i]);
  term(g,'词法与句法','Syntax & scripts',1505,770,34,P.green,on(b,'micro',28),'center');
};

const blockW=165,blockH=118,left=228,step=184,firstY=305,rowStep=153;
export const granularity:Painter=(g,b)=>{
  const second=on(b,'axis',24),mem=on(b,'memory',22),work=on(b,'work',22);
  const full=on(b,'sixteen'),slice=travel(b,'cut','fine');
  g.camera(mix(1.04,1,travel(b,'router','memory')),0,0,[948,443]);
  designAxes(g,[1-second,second,0]);
  term(g,'专家颗粒度','Expert granularity',221,214,43,P.white,focus(second,.42));
  text(g,'N = 16',1404,211,49,P.white,focus(full,.30));
  text(g,'K = 2',1612,211,49,P.gold,focus(work,.30));
  const active=[3,4];
  for(let i=0;i<16;i++){
    const x=left+(i%8)*step,y=firstY+Math.floor(i/8)*rowStep,lit=active.includes(i);
    const a=lit?focus(work,.44):mix(.36,.59,full);
    g.data([x,y,blockW,blockH],lit?P.gold:P.blue,a);
    // Ghost cut planes subdivide the actual dies, keeping the same outside area.
    for(let k=1;k<=3;k++){
      const xx=x+k*blockW/4;
      g.line([xx,y+3,xx,y+blockH-3],P.bg,4.8,slice,false,true,true);
      g.line([xx,y+3,xx,y+blockH-3],P.lightCyan,2.0,slice,false,true,true);
    }
  }
  const xa=left+3*step,xb=left+4*step+blockW;
  brace(g,xa,xb,firstY-26,16,P.gold,work);
  const railY=657;
  brace(g,left,left+7*step+blockW,railY,-19,P.lightCyan,mem);
  text(g,'Total VRAM = const',576,704,40,P.lightCyan,mem);
  text(g,'Active FLOPs = const',1314,704,40,P.gold,work);
  const next=on(b,'next',24),ds=on(b,'deepseek',24);
  text(g,'Mixtral · 8',382,796,31,P.white,on(b,'mixtral')*(1-next),'center','anchor');
  text(g,'GShard · 16',1377,796,31,P.white,on(b,'gshard')*(1-next),'center','anchor');
  text(g,'V  /  DeepSeekMoE',953,800,40,P.gold,ds,'center','anchor');
};
