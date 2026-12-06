// One plot bench for the four scaling shots. Only the sourced landmarks have
// numerical labels: neither a drawn valley nor the forecast path is a loss log.
import {type Painter, type Point, Stage, P, at, span, tail, clamp, mix,
  label, term, code, math, seg, tick, arrow, track, samples, bracket, sight, outline} from './ink';

const L=300,R=1630,T=210,B=688;
const superDigits='⁰¹²³⁴⁵⁶⁷⁸⁹';
const pow=(v:number)=>'10'+String(v).split('').map(c=>superDigits[Number(c)]).join('');
function axes(g:Stage,x=L,X=R,top=T,base=B,a=1){
  g.line([x,base,X+24,base],P.axis,2.3,a,true,true);
  g.line([x,base,x,top-12],P.axis,2.3,a,true,true);
}
function decades(g:Stage,lo:number,hi:number,a=1){
  for(let e=lo;e<=hi;e++){
    const x=L+(R-L)*(e-lo)/(hi-lo);
    tick(g,x,B,0,7,P.axis,a);
    if((e-lo)%2===0||e===hi)label(g,pow(e),x,B+40,29,P.white,a,'center');
    if(e<hi)for(const d of [2,5])tick(g,x+Math.log10(d)*(R-L)/(hi-lo),B,0,3,P.axis,a);
  }
  for(let i=0;i<2;i++)for(const n of [1,2,5])tick(g,L,B-(i+Math.log10(n))*(B-T)/2,7,0,P.axis,a);
}
function plotLabels(g:Stage,a=1){
  math(g,'L',L-40,T-3,44,P.white,a);
  term(g,'算力','Compute / FLOPs',R,801,28,P.white,a,'right');
}

export const oneShot:Painter=(g,b)=>{
  const a=b.intro(.35), focus=at(b,'one',52), search=span(b,'small','one');
  axes(g);decades(g,18,25);plotLabels(g);
  const gridIn=.78+.22*at(b,'scale',40), dim=1-.82*focus;
  const x0=375,y0=290,cw=68,ch=57,gap=10;
  term(g,'网格搜索','Grid Search',x0,238,33,P.lightCyan,a*dim);
  for(let row=0;row<4;row++)for(let col=0;col<4;col++){
    const i=row*4+col,x=x0+col*(cw+gap),y=y0+row*(ch+gap);
    const tested=clamp(search*17-i);
    const opening=i===0?.94:.18;
    const d=(opening+(1-opening)*tested)*dim*a*gridIn;
    g.glass([x,y,cw,ch],P.blue,d);
    // A tiny run is a loss trace, not just a colored tile.
    const pts=samples(t=>[x+8+t*(cw-16),y+10+(ch-23)*Math.pow(t,.50+(i%5)*.2)],12);
    const progress=i===0?.16+.84*at(b,'open',150):.25+.75*tested;
    const tip=track(g,pts,progress,P.lightCyan,2.5,d);
    if((i===0&&!search)||(tested>0&&tested<1))g.dot(...tip,3.5,P.white,d);
  }
  const knobs=['depth','width','batch','η'];
  for(let i=0;i<4;i++){
    const k=['depth','width','batch','rate'][i];
    const u=at(b,k,10);
    label(g,knobs[i],x0+i*(cw+gap)+cw/2,587,24,P.white,a*u*dim,'center');
  }
  const target=at(b,'budget',34), x=R,y=434;
  g.line([x,B-1,x,y],P.gold,2,target,false,false,true);
  sight(g,x,y,34,P.gold,target);g.dot(x,y,7+6*focus,P.gold,target,true);
  const ring=at(b,'one',42);outline(g,x,y,17+(1-ring)*27,P.gold,target*ring);
  g.tex('10^{25}\\text{ FLOPs}',x-40,329,56,'formula',{color:P.gold,a:target,align:'right'});
  label(g,'Tens of millions of dollars',x-40,390,31,P.white,a*at(b,'dollars'),'right');
  term(g,'单次豪赌','One-Shot Frontier Run',x-40,498,38,P.gold,a*focus,'right',focus);
  term(g,'无法遍搜','No Grid Search',x0,634,30,P.coral,a*at(b,'unstable'));
  const q=at(b,'question',25)*(1-target);
  if(q)g.tex('C \\to \\; ?',1240,415,72,'formula',{color:P.gold,a:q,align:'center'});
};

export const recipe:Painter=(g,b)=>{
  const a=tail(b), slide=at(b,'recipe',58), x=mix(L,858,slide),yHi=331,yLo=548;
  const leave=1-tail(b,30);
  axes(g,mix(x,L,leave),mix(R,1017,leave),T,mix(B,679,leave));
  decades(g,18,25,1-slide);plotLabels(g,1-slide);
  g.line([R,B-1,R,434],P.gold,2,1-slide,false,false,true);
  sight(g,R,434,34,P.gold,1-slide); g.dot(R,434,13,P.gold,1-slide);outline(g,R,434,17,P.gold,1-slide);
  g.tex('10^{25}\\text{ FLOPs}',R-40,329,56,'formula',{color:P.gold,a:1-slide,align:'right'});
  const file=at(b,'file',34);
  const panel=at(b,'recipe',27,39);
  term(g,'缩放配方','Scaling Recipe',280,158,37,P.lightCyan,slide*a,'left',slide);
  g.glass([280,276,410,347],P.cyan,panel*a);
  g.tex('C \\mapsto \\operatorname{config}(C)',313,337,40,'formula',{color:P.white,a:panel*a,align:'left'});
  seg(g,313,378,654,378,P.cyan,1.3,panel*a);
  [['depth','L'],['width','d'],['batch','B'],['lr','η*']].forEach(([k,v],i)=>{
    const u=at(b,'file',28,i*6); code(g,k,320,420+i*49,27,P.white,a*u);
    code(g,'= '+v,540,420+i*49,27,P.white,a*u);
  });
  arrow(g,708,452,814,452,P.cyan,a*file);
  g.tex('\\eta^*',802,228,44,'formula',{color:P.white,a:panel*a,align:'left'});
  const error=at(b,'break',28), mu=at(b,'mu',35), bad=at(b,'jump',62), ok=span(b,'mu','max');
  const nx=(u:number)=>858+55+(R-858-90)*u;
  const naive:Point[]=[[0,yHi],[.17,yHi],[.30,yLo],[.42,yHi],[.62,yLo],[.77,yLo],[1,yHi]].map(([t,y])=>[nx(t),y]);
  const d=a*(1-.82*mu);
  for(const [i,s] of ['10^{-4}','10^{-5}'].entries()){
    const y=[yHi,yLo][i],u=at(b,i?'minus5':'minus4',12);
    tick(g,x,y,6,0,P.white,a*u);g.tex(s,x-18,y,27,'formula',{color:P.white,a:a*u,align:'right'});
  }
  if(bad){const tip=track(g,naive,bad,P.coral,4.5,d); g.dot(...tip,7,P.coral,d);}
  label(g,'Independent tuning',nx(1),284,31,P.coral,a*bad*(1-.82*mu),'right');
  const valley=446;
  for(let i=0;i<6;i++){
    const X=nx(i/5),p=clamp(ok*6-i), trials=at(b,'file',66,12*i);
    seg(g,X,yHi,X,yLo,P.axis,1.1,a*.42*trials);
    for(const Y of [yHi,(yHi+valley)/2,valley,(valley+yLo)/2,yLo])g.dot(X,Y,3.8,P.lightCyan,a*.34*trials);
    g.dot(X,valley,7,P.green,a*p,true);
  }
  // The small chart measures loss against learning rate. Only its argmins
  // transfer to the large chart, whose vertical axis is learning rate, not loss.
  const probe=at(b,'mu',44),px=322,px1=636,py=781,center=(px+px1)/2;
  if(probe){
    axes(g,px,px1,674,py,probe*a);math(g,'L',px-38,672,31,P.white,probe*a);
    math(g,'η',px1+43,py,33,P.white,probe*a);
    for(let j=0;j<3;j++){
      const low=716+j*20,co=[P.blue,P.lightCyan,P.green][j];
      const pts=samples(t=>[px+18+t*(px1-px-36),low-(41+j*10)*(2*t-1)**2],32);
      track(g,pts,at(b,'mu',58,j*6),co,2.8,probe*a);
      g.dot(center,low,4.8,co,probe*a);
    }
    g.line([center,714,center,py],P.green,1.7,probe*a,false,false,true);
  }
  track(g,[[nx(0),valley],[nx(1),valley]],ok,P.green,4,a*mu);
  term(g,'超参迁移','μP Transfer',nx(.52),610,37,P.green,a*mu,'center');
  const lo=at(b,'min',19), hi=at(b,'max',19);
  bracket(g,nx(0),nx(1),B+13,P.blue,a*lo);
  g.tex('6 \\times 10^{18}',nx(0),740,28,'formula',{color:P.lightCyan,a:a*lo,align:'center'});
  g.tex('3 \\times 10^{21}',nx(1),740,28,'formula',{color:P.lightCyan,a:a*hi,align:'center'});
  label(g,'FLOPs',nx(.5),740,25,P.white,a*lo,'center');
  term(g,'可预测性','Predictability',nx(.5),807,30,P.green,a*at(b,'predict'),'center');
  if(error&&!mu){sight(g,nx(1),yHi,19,P.coral,error*a);}
};

export const chinchilla:Painter=(g,b)=>{
  const a=tail(b), split=at(b,'split',44), valleys=at(b,'valleys',74), rule=at(b,'rule',24);
  const x=300,X=1017,y=679;
  axes(g,x,mix(X,R,1-a),T,mix(y,B,1-a));math(g,'L',x-47,T,42,P.white,a);
  term(g,'等算力曲线','IsoFLOP Curves',338,175,33,P.lightCyan,a);
  // Equal horizontal distance = equal change in log N. The last vertex is the 70B landmark.
  const x8=465,x70=888;
  const verts:Point[]=Array.from({length:5},(_,i)=>[398+i*122.5,388+i*53]);
  for(let i=0;i<5;i++){
    const [vx,vy]=verts[i],half=105;
    const curve=samples(t=>[vx+half*(2*t-1),vy-(2*t-1)**2*98],40);
    track(g,curve,.40+.60*at(b,'open',65,i*12),P.lightCyan,3.3,a*(.68+.32*valleys));
  }
  const tip=track(g,verts,valleys,P.gold,3.7,a);
  verts.forEach(([vx,vy],i)=>g.dot(vx,vy,8,P.gold,a*clamp(valleys*5-i),true));
  if(valleys>0)g.dot(...tip,7,P.gold,a);
  for(const [value,xx] of [['8B',x8],['70B',x70]] as const){
    tick(g,xx,y,0,7,P.axis,a);label(g,value,xx,y+38,27,P.white,a,'center');
  }
  term(g,'参数','N (log)',X,y+89,28,P.white,a,'right');
  const sx=1120,ex=1650,bx=sx+50,bw=318;
  g.tex('C \\approx 6 N D',sx,202,54,'formula',{color:P.white,a:a*split,align:'left'});
  g.tex('D^* \\approx 20 N^*',sx,286,54,'formula',{color:P.gold,a:a*at(b,'twenty',16),align:'left'});
  const anchor=at(b,'n70',18), tok=at(b,'d14',18);
  const serve=at(b,'inference',28), over=at(b,'over',32), small=at(b,'n8',38), lots=at(b,'d15',50);
  // Each rail has its own unit and the same scale before and after the switch.
  // N contracts while D grows: the two model examples are NOT an iso-compute comparison.
  for(const [i,s,value,fill,fraction,on] of [
    [0,'N',small?'8B':'70B',P.lightCyan,mix(1,8/70,small),anchor],
    [1,'D',lots?'15T+':'1.4T',P.gold,mix(1.4/15,1,lots),tok],
  ] as const){
    const yy=370+66*i;
    math(g,s,sx,yy,37,P.white,a*split);
    g.rect([bx,yy-11,bw,22],P.axis,1.4,a*split,true);
    if(on)g.data([bx,yy-11,bw*fraction*on,22],fill,a);
    label(g,value,ex,yy,37,fill,a*on,'right');
  }
  const p=lots,sy=573;
  label(g,'D / N',sx,514,31,P.white,a*serve);
  label(g,'tokens / parameter',ex,514,26,P.white,a*serve,'right');
  seg(g,sx,sy,ex,sy,P.axis,3,a*serve,true); tick(g,sx,sy,0,10,P.gold,a*serve);
  tick(g,ex,sy,0,10,P.orange,a*over);
  if(lots)arrow(g,sx+4,sy, mix(sx+5,ex-8,p),sy,P.orange,a*lots);
  g.dot(mix(sx,ex,p),sy,9,lots?P.orange:P.gold,a*serve,true);
  label(g,'20',sx,sy+42,32,P.gold,a*serve,'center');
  label(g,'1,875+',ex,sy+42,32,P.orange,a*lots,'right');
  term(g,'权重读取','HBM per decode',sx,687,31,P.white,a*serve);
  const w=360*mix(1,8/70,small);
  g.rect([sx,726,360,22],P.axis,1.4,a*serve);
  g.data([sx,726,w,22],small?P.orange:P.gold,a*serve);
  term(g,'推理过度训练','Overtraining',sx,810,32,P.orange,a*over);
  // Serving favors a smaller N, trained on more tokens; these are different training budgets.
  const mark=at(b,'n8',28);
  if(mark){tick(g,x8,y,0,12,P.orange,a*mark);g.dot(x8,y,5,P.orange,a*mark);}
  label(g,'8 / 70',ex,737,31,P.orange,a*at(b,'decode',18),'right');
  if(rule)label(g,'Chinchilla',650,300,29,P.gold,a*rule);
};

export const forecast:Painter=(g,b)=>{
  const a=tail(b,25), x0=L+60,xf=R-55,y0=309,yf=532;
  axes(g);decades(g,18,22,a);plotLabels(g,a);
  term(g,'预注册预测','Pre-Registered Forecast',336,161,38,P.white,a);
  label(g,'Marin',R,165,37,P.lightCyan,a*at(b,'marin',20),'right');
  // The target is exactly the rightmost decade, not the penultimate tick.
  const tx=R, slope=(yf-y0)/(tx-x0), Y=(x:number)=>y0+(x-x0)*slope;
  const fit=at(b,'fit',66), lock=at(b,'register',40), run=span(b,'training','finished');
  const xs=[x0,x0+104,x0+220,x0+367,x0+516];
  const scatter=[9,-6,5,-3,4];
  xs.forEach((x,i)=>g.dot(x,Y(x)+scatter[i],7.5,P.lightCyan,a*(.34+.66*clamp(fit*5-i)),true));
  track(g,[[x0,y0],[xs[4],Y(xs[4])]],fit,P.lightCyan,3,a);
  track(g,[[xs[4],Y(xs[4])],[tx,yf]],lock,P.gold,3.4,a,true);
  const target=at(b,'target',25);
  sight(g,tx,yf,30,P.gold,a*lock);outline(g,tx,yf,17,P.gold,a*lock);
  g.tex('10^{22}\\text{ FLOPs}',xf,447,36,'formula',{color:P.gold,a:a*target,align:'right'});
  const trace=samples(t=>[x0+(tx-x0)*t,Y(x0+(tx-x0)*t)-13-34*(1-t)**2-5*Math.sin(t*23)*(1-t)],65);
  if(run){const [u,v]=track(g,trace,run,P.green,3,a);g.dot(u,v,8,P.green,a,true);}
  const measured=at(b,'error',18);
  seg(g,tx+43,yf-13,tx+43,yf,P.green,2.5,a*measured);
  tick(g,tx+43,yf-13,6,0,P.green,a*measured);tick(g,tx+43,yf,6,0,P.green,a*measured);
  g.tex('|\\Delta L| \\le 0.05',tx-30,595,46,'formula',{color:P.green,a:a*measured,align:'right'});
  const api=at(b,'api',32);
  g.glass([354,497,602,134],P.blue,a*api);
  code(g,'cached training API',380,536,27,P.white,a*api);
  code(g,'hyperparameters  →  loss',380,589,29,P.white,a*api);
  const cap=at(b,'cap',29);
  bracket(g,x0,xs[4],665,P.cyan,a*cap);
  label(g,'FLOP cap',xs[4]+17,664,24,P.lightCyan,a*cap);
};
