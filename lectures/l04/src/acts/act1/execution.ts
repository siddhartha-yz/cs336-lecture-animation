import type {Bounds} from '../../stage';
import {P,at,during,phase,frac,mix,ease,math,label,matrix,focus,trace,arrive,fadeMarks,type Painter} from './ink';
import {tile,stateBox} from './state';

export const question:Painter=(g,b)=>{
  const training=at(b,'train'),parallel=at(b,'parallel',44);
  const serial=at(b,'serial',40),state=at(b,'state',35), ask=at(b,'ask',48);
  const l=486,r=1434,beam=594,tilt=18*parallel-34*state+16*ask;
  // The pans and the lettering never enter the swept area of the beam.
  for(const [cx,side,col] of [[l,-1,P.cyan],[r,1,P.green]] as const){
    const yy=beam+side*tilt;
    g.path([[cx-172,431],[cx-146,449],[cx+146,449],[cx+172,431]],col,3,1,true);
    g.line([cx,449,cx,yy],col,2.8,.9,false,true);
  }
  g.line([l,beam-tilt,r,beam+tilt],P.white,4.8,1,false,true);
  g.path([[895,727],[960,beam+6],[1025,727],[895,727]],P.gold,3,1,true);
  g.dot(960,beam,8,P.gold,1,true);
  label(g,'Transformer',l,158,52,P.cyan);
  label(g,'RNN',r,158,52,P.green);
  const gpu:Bounds=[l-120,276,240,116];
  matrix(g,gpu,4,8,P.cyan,.52+.48*training);
  const wave=phase(b,'train',73);
  for(let row=0;row<4;row++){
    const u=frac(wave+row*.19*(1-parallel));
    g.line([gpu[0]-68,gpu[1]+(row+.5)*29,gpu[0]-9,gpu[1]+(row+.5)*29],P.lightCyan,2,.48+.52*training,true);
    const x=gpu[0]+u*218;
    g.data([x,gpu[1]+row*29+5,19,19],P.lightCyan,training*(.40+.54*Math.sin(u*Math.PI)));
  }
  const active=Math.floor(phase(b,'serial',48))%4;
  for(let i=0;i<4;i++){
    const x=r-170+i*94, y=306;
    if(i)g.line([x-41,y+27,x-6,y+27],P.green,2.5,.6+.4*serial,true,true);
    tile(g,[x,y,61,52],'state',i+2,P.green,.48+.52*(i===active?serial:0));
  }
  label(g,'并行矩阵乘 · Parallel Matmul',l,224,30,P.cyan,.45+.55*parallel);
  label(g,'逐步递推 · Sequential Train',r,224,30,P.green,.45+.55*serial);
  label(g,'全序列 · O(N²)',l,674,37,P.white,.42+.58*at(b,'quadratic'));
  label(g,'定长状态 · O(1)',r,674,37,P.white,.42+.58*state);
  const form=at(b,'linear'),both=at(b,'both'),fixed=at(b,'fixed');
  g.rect([704,153,512,170],P.gold,2.2,ask,true,true);
  math(g,'?',960,232,72,P.gold,ask*(1-form));
  math(g,'O(N) ?',960,208,53,P.gold,form);
  math(g,'Parallel GPU',mix(960,847,fixed),276,30,P.white,both);
  math(g,'+ O(1) State',1061,276,30,P.green,fixed);
  // The shared story painter is the sole owner of the post-speech arc.
};

export const executions:Painter=(g,b)=>{
  const serial=at(b,'rnn',40), batch=at(b,'parallel',40), chunk=at(b,'chunk',45);
  const step=phase(b,'rnn',83), decode=at(b,'decode',55);
  label(g,'训练 · Training',220,126,40,P.cyan,1,'left');
  label(g,'张量核心 · Tensor Cores',1200,126,35,P.white);
  for(let r=0;r<3;r++){
    const yy=209+62*r, seq=(Math.floor(step)%3===r?1:.18);
    const active=mix(1-serial*(1-seq),1,batch);
    // Distinct sequence chunks arrive on the same cycle in parallel mode.
    const box:Bounds=[229,yy,320,38];
    matrix(g,box,1,8,P.cyan,active);
    g.line([567,yy+19,1025,yy+19],P.cyan,1.8,.6,true,true);
    const u=frac(step+r*.32*(1-batch));
    const x=566+421*u;
    matrix(g,[x,yy+7,42,24],2,3,chunk>.5?P.gold:P.lightCyan,.84*active*Math.sin(Math.PI*u));
    for(let c=0;c<6;c++){
      const idx=(Math.floor(step)+c)%3, hot=idx===r?1:.18;
      matrix(g,[1051+54*c,yy-1,43,40],2,2,P.cyan,mix(.37+.63*hot,1,batch));
    }
  }
  label(g,'GPU',1548,188,32,P.lightCyan);
  for(let k=0;k<6;k++)
    g.data([1470+27*k,271-k*12,18,61+k*12],P.lightCyan,
      k===0?.93:mix(.22+.60*(1-serial),.93,batch));
  label(g,'分块并行 · Parallel Chunks',227,408,29,P.cyan,chunk,'left');

  label(g,'推理 · Inference',220,513,40,P.green,1,'left');
  // The upper allocation is linear in tokens, not in log(tokens).
  // Keep the 500:1 endpoints honest; at the short endpoint the bar is a sliver.
  const cache=at(b,'cache',48), u=during(b,'ten','million');
  const t=Math.round(10000*500**u), x=790, y=544, w=824;
  const sx=x+w*t/5e6;
  label(g,'Transformer',520,y+28,34,P.white,.5+.5*cache);
  const regrow=1-at(b,'decode',40);
  const live=(1-regrow)*(sx-x)+regrow*(82+185*during(b,'cache','scan'));
  g.rect([x,y,w,60],P.coral,1.5,.33,true,true);
  matrix(g,[x,y,Math.max(1,live),60],2,Math.max(1,Math.ceil(live/45)),P.coral,.35+.65*cache);
  const scan=frac(phase(b,'scan',102));
  const rx=x+live*scan;
  g.line([rx,y-5,rx,y+65],P.gold,2.4,at(b,'scan')*(1-decode),false,true);
  label(g,'KV Cache · O(t)',x,496,29,P.coral,.5+.5*cache,'left');
  label(g,'Linear',520,748,38,P.green,.55+.45*at(b,'linear'));
  fadeMarks(g,arrive(b));
  const travel=ease((b.frame-26)/90);
  const exitZoom=1.016;
  const [ox,oy,ow,oh]=stateBox;
  const sb:Bounds=[mix(ox,x,travel),mix(oy,699,travel),mix(ow,125,travel),mix(oh,94,travel)];
  if(travel<1)g.camera(mix(exitZoom,1,travel),0,0,[1200,540]);
  const n=b.frame<b.row.cues.ten?9+Math.floor(phase(b,'decode',93)):t;
  tile(g,sb,'state',n,P.green,mix(1,.38+.62*decode,travel));
  const retained=g.items.length;
  focus(g,sb,P.green,at(b,'fixed'));
  g.tex('S_t',x+186,744,42,'formula',{color:P.green,a:decode});
  g.tex('d_k \\times d_v',x+341,744,38,'formula',{color:P.white,a:at(b,'fixed')});
  label(g,'定长状态 · O(dₖ dᵥ)',1419,745,32,P.green,at(b,'state'));
  // One advancing history cursor drives both allocations; Sₜ never grows.
  const rail=651;
  g.line([x,rail,x+w,rail],P.axis,1.8,decode,true,true);
  for(const v of [x,x+w])g.line([v,rail-7,v,rail+7],P.white,1.7,decode);
  g.dot(x+w*u,rail,6,P.gold,decode,true);
  math(g,'10K',x-15,rail,27,P.white,decode,'right');
  math(g,'5M',x+w+16,rail,27,P.white,decode,'left');
  fadeMarks(g,arrive(b),retained);
};
