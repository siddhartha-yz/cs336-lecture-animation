import {P, Stage, axes, between, bracket, clamp, ease, focus, math, mix, on, term, trace, type Draw, type Point} from './ink';
import {M, causalGrid, center, circuit, mass, maxMass, selected, tape} from './cache';

export const preserve:Draw=(g,b)=>{
  // The four-second chapter lives inside the first spoken cue. Its little
  // cache expands into the actual apparatus rather than cutting to a slide.
  const travel=ease((b.frame-196)/44),chapter=1-travel;
  const x=mix(998,232,travel),w=mix(691,1460,travel),y=mix(281,181,travel);
  if(chapter){
    term(g,'第三幕','ACT III',201,295,36,chapter,'left',P.gold);
    g.text('稀疏注意力',194,424,97,'format',{a:chapter,align:'left',rise:ease((b.frame+3)/29)});
    math(g,'DeepSeek Sparse Attention',201,534,42,P.lightCyan,chapter,'left');
  }
  const keep=on(b,'keep',50),needle=on(b,'needle',65),att=on(b,'dense',50);
  const query=on(b,'query',45),spikes=between(b,'softmax','mass'),cluster=on(b,'handful',30);
  tape(g,x,y,w,mix(46,77,travel),1,0,keep>0&&keep<1?keep:-1);
  const base=mix(609,645,travel),height=mix(178,265,travel);
  if(chapter){
    selected.forEach((i,k)=>{
      const u=ease((b.frame-12*k)/54);
      g.data([center(x,w,i)-5,base-height*mass(i)/maxMass*u,10,height*mass(i)/maxMass*u],P.gold,chapter*u);
    });
    g.line([x,base,x+w,base],P.axis,1.6,chapter,false,true);
  }
  const a=travel;if(!a)return;
  term(g,'完整缓存','Full KV cache',x,122,39,a);
  math(g,'N = 1M',x+w,122,35,P.lightCyan,a,'right');
  math(g,'K',x-23,y+19,25,P.lightCyan,a,'right');math(g,'V',x-23,y+59,25,P.lightCyan,a,'right');
  const read=keep*(1-att),target=center(x,w,selected[0]);
  bracket(g,x,x+w,y+97,P.cyan,a*(1-att*.75));
  // The previous route folds every write into one small matrix. When the
  // premise changes, remove the bottleneck, not any column of the cache.
  const fixed=a*(1-keep);
  if(fixed){
    const fold=between(b,'fixed','lookup'),cx=963,cy=579,s=176;
    for(let r=0;r<5;r++)for(let c=0;c<5;c++)
      g.data([cx-s/2+c*s/5+1,cy-s/2+r*s/5+1,s/5-3,s/5-3],P.blue,
        fixed*(.22+.66*((3*r+c*7)%11)/10));
    for(const i of selected){
      const X=center(x,w,i);
      trace(g,[[X,y+112],[X,332],[cx+(i%5-2)*26,cy-s/2-12]],.25+.75*fold,P.cyan,1.9,fixed*.85,3.7);
    }
    g.tex('S_t',cx+s/2+27,cy,46,'formula',{color:P.lightCyan,a:fixed,align:'left'});
  }
  if(read){
    const bx=505,bw=678,by=493,bh=168;
    g.rect([target-w/M/2,y-3,w/M,83],P.gold,2.6,read,true);
    trace(g,[[target,y+85],[target,365],[bx,by]],read,P.gold,2.6,1,4);
    g.glass([bx,by,bw,bh],P.blue,read);
    const key=[-.5,.75,1,-.25,-1,.5,.25,-.75],val=[.75,-1,.25,.5,-.75,1,-.5,.25];
    [key,val].forEach((vs,r)=>{
      const yy=by+42+r*84;
      g.tex(r?'v_j':'k_j',bx+55,yy,38,'formula',{color:P.white,a:read});
      g.line([bx+109,yy,bx+bw-30,yy],P.lightCyan,1.2,read*.61);
      vs.forEach((v,c)=>{
        const hh=31*Math.abs(v);
        g.data([bx+121+c*65,yy-(v>0?hh:0),43,hh],r?P.green:P.lightCyan,read);
      });
    });
    term(g,'精确检索','Exact retrieval',bx,by-54,36,read);
    trace(g,[[bx+bw+7,by+bh/2],[1289,by+bh/2]],needle,P.gold,2.5,read,3);
    g.tex('(k_j, v_j)',1323,by+bh/2,38,'formula',{color:P.gold,a:read*needle,align:'left'});
  }
  const baseline=a*att;
  g.line([x,base,x+w,base],P.axis,2,baseline,false,true);
  for(let j=0;j<M;j++)g.line([center(x,w,j),base+2,center(x,w,j),base+10],P.axis,1.3,baseline);
  const qx=960,qy=770;
  for(const i of selected){
    const X=center(x,w,i);
    trace(g,[[qx,qy-42],[X,base+12]],query,P.lightCyan,1.6,(1-.77*spikes)*att);
    if(spikes){
      const h=height*mass(i)/maxMass*spikes;
      g.data([X-9,base-h,18,h],P.gold,spikes);
      g.line([X,y+80,X,base-h-11],P.cyan,1.3,spikes*.55,false,false,true);
      math(g,mass(i).toFixed(2),X+16,base-h-15,24,P.gold,on(b,'mass',34),'left');
    }
  }
  // The other 999,995 positions carry a finite (subpixel) weight.
  for(let i=0;i<M;i++)if(!selected.includes(i))g.data([center(x,w,i)-7,base-2,14,2],P.cyan,.16*spikes);
  g.glass([qx-60,qy-38,120,76],P.cyan,att);
  g.tex('q_t',qx,qy,48,'formula',{color:P.white,a:att});
  term(g,'尖峰稀疏性','Natural sparsity',x,325,36,spikes);
  g.tex('\\sum_j p_j = 1',x+w,325,31,'formula',{color:P.gold,a:cluster,align:'right'});
};

// E2M1 magnitudes at unit scale, round to nearest (ties to even code).
const fp4=[0,.5,1,1.5,2,3,4,6];
function roundFP4(x:number){
  const v=Math.abs(x);
  const i=fp4.reduce((best,q,i)=>{
    const d=Math.abs(v-q),old=Math.abs(v-fp4[best]);return d<old||(d===old&&i%2===0)?i:best;
  },0);
  return Math.sign(x)*fp4[i];
}

function exponential(g:Stage,x:number,top:number,w:number,h:number,quant:number,warn:number,sweep:number){
  const X=(z:number)=>x+(z+3)/5.14*w,Y=(v:number)=>top+h-v/8.6*h;
  axes(g,x,x+w+8,top,top+h);
  g.line([X(0),top+h,X(0),top+14],P.axis,1.5,.7);
  math(g,'z',x+w+23,top+h+15,23);math(g,'exp(z)',x+5,top-21,29,P.lightCyan,1,'left');
  const curve:Point[]=Array.from({length:72},(_,i)=>{const z=-3+i*5.14/71;return [X(z),Y(Math.exp(z))];});
  g.path(curve,P.lightCyan,3.8,1-.55*quant,true);
  if(quant){
    const p:Point[]=[[X(-3),Y(0)]];
    fp4.slice(1).forEach((v,j)=>{
      const boundary=Math.log((v+fp4[j])/2);
      p.push([X(boundary),Y(fp4[j])],[X(boundary),Y(v)]);
    });
    p.push([X(2.14),Y(6)]);trace(g,p,quant,P.purple,3.8,1);
  }
  const z=mix(-3,2.14,sweep);
  g.dot(X(z),Y(Math.exp(z)),6.5,P.lightCyan,.9,true);
  if(quant)g.dot(X(z),Y(roundFP4(Math.exp(z))),6,P.purple,quant,true);
  if(warn){
    for(const [u,v] of [[-2.65,0],[2.08,Math.exp(2.08)]]){
      g.dot(X(u),Y(v),13,P.coral,warn*.22,true);g.dot(X(u),Y(v),5.5,P.coral,warn,true);
    }
  }
}
function softmaxFraction(g:Stage,x:number,y:number,a=1){
  g.tex('\\frac{\\exp(q_t^\\top k_j / \\sqrt{d})}{\\sum_i \\exp(q_t^\\top k_i / \\sqrt{d})}',x,y,34,'formula',{color:P.white,a});
}

export const question:Draw=(g,b)=>{
  const gpu=on(b,'gpu'),codes=on(b,'fourBit',36),stamp=between(b,'quantize','endToEnd');
  const dense=on(b,'dense',80),warning=on(b,'failure',45);
  const mx=192,my=352,S=344;
  term(g,'稠密配对','Dense pairs',mx,127,38);
  term(g,'指数核','Softmax',774,127,38);
  term(g,'值混合','Value mix',1340,127,38);
  causalGrid(g,mx,my,S,12,.3+.7*between(b,'hardware','memory'),P.blue);
  const dy=mix(201,256,stamp),pa=focus(gpu);
  g.glass([mx-9,dy,S+18,76],P.purple,pa);
  math(g,'FP4 Tensor Core',mx+S/2,dy+26,32,P.white,pa);
  for(let i=0;i<16;i++){
    g.data([mx+11+i*(S-22)/16,dy+52,(S-22)/16-3,10],P.purple,pa*focus(codes));
  }
  for(const xx of [mx+16,mx+S-16])g.line([xx,dy+78,xx,my-6],P.purple,1.5,pa,false,false,true);
  g.rect([mx-4,my-4,S+8,S+8],P.purple,3,stamp);
  g.tex('N \\times N',mx+S/2,739,32,'formula',{color:P.lightCyan,a:focus(dense)});
  g.tex('2^4 = 16',mx+S/2,203,27,'formula',{color:P.purple,a:stamp*codes});
  g.line([mx+S+24,507,713,507],P.lightCyan,2.4,1,true);
  softmaxFraction(g,947,262);
  const flash=warning*(.74+.26*Math.cos((b.frame-b.row.cues.failure)/28));
  exponential(g,780,412,333,254,0,flash,between(b,'softmax','failure'));
  g.line([1165,507,1322,507],P.lightCyan,2.4,1,true);
  g.tex('\\sum_j p_j v_j',1497,255,44,'formula',{color:P.green});
  // Head-to-tail vector addition, not an unlabeled block standing in for V.
  const origin:Point=[1360,664],a:Point=[1560,596],c:Point=[1495,432],e:Point=[1658,461];
  g.path([origin,a,c,e],P.axis,1.5,.78,true,true);
  [[origin,a],[a,c],[c,e]].forEach(([p,q],i)=>{
    const t=focus(on(b,i===0?'hardware':i===1?'gpu':'tensor',45));
    g.line([...p,...q],P.lightCyan,2.8,t,true,true);
  });
  g.line([...origin,...e],P.green,4,1,true,true);
  g.tex('o_t',1655,510,32,'formula',{color:P.green});
  term(g,'数值陷阱？','Numerical failure?',960,758,34,warning,'center',P.coral);
  // story.ts owns the ring at (960,836), only after row.frames.
};

function cancelRow(g:Stage,x:number,y:number,p:number,q:number,a:number,reveal:number,coarse:boolean){
  // The second arrow starts at the tip of the first, then travels back. The
  // small gold span is the signed remainder, on exactly the same length scale.
  const unit=229,mid=x+4*p*unit,end=mid-4*q*unit;
  const ink=coarse?P.purple:P.lightCyan;
  math(g,p.toFixed(2)+' × 4  +  '+q.toFixed(2)+' × (−4)',x,y-58,32,P.white,a,'left');
  g.line([x,y-9,x,y+53],P.axis,1.6,a);
  trace(g,[[x,y],[mid,y]],reveal,ink,4.2,a,4.6);
  g.line([mid,y,mid,y+23],ink,1.4,a*reveal);
  g.line([mid,y+23,mix(mid,end,reveal),y+23],ink,3.3,a*reveal,true,true);
  if(end-x>.2)g.data([x,y+38,end-x,10],P.gold,a*reveal);
  else g.dot(x,y+43,4.7,P.coral,a*reveal,true);
  math(g,'= '+(4*(p-q)).toFixed(2),x+501,y+10,36,coarse?P.coral:P.gold,a*reveal,'left');
}

export const splitPrecision:Draw=(g,b)=>{
  const exp=on(b,'exp',36),levels=on(b,'levels',44);
  const under=on(b,'under',26),over=on(b,'over',25),quant=between(b,'quant','sum');
  const split=on(b,'split',58),rank=on(b,'rank',60),high=on(b,'high',44);
  const left=1-.36*split;
  term(g,'四比特','Naive FP4',201,112,39,left,'left',P.purple);
  exponential(g,218,282,538,225,levels,Math.max(under,over),between(b,'exp','over'));
  math(g,'E2M1',220,171,28,P.purple,levels,'left');
  g.tex('2^4 = 16',756,171,29,'formula',{color:P.purple,a:levels,align:'right'});
  math(g,'Underflow',221,553,27,P.coral,left*under,'left');
  math(g,'Overflow',754,237,27,P.coral,left*over,'right');
  // Nonuniform representable magnitudes. +0 and −0 coincide on this axis.
  const axisY=663,cx=488,step=43;
  const aa=left*focus(levels);
  g.line([cx-6*step,axisY,cx+6*step,axisY],P.purple,2,aa,false,true);
  for(const v of [-6,-4,-3,-2,-1.5,-1,-.5,0,.5,1,1.5,2,3,4,6]){
    const X=cx+step*v;
    g.line([X,axisY-11,X,axisY+11],P.purple,2.7,aa,false,true);
    if([-6,-2,0,2,6].includes(v))math(g,String(v).replace('-','−'),X,axisY+42,25,P.white,aa);
  }
  const readout=on(b,'sum',43);
  math(g,'0.16  →  0',cx,783,37,P.coral,split);
  const before=1-ease(split/.67);
  if(before){
    term(g,'值混合','Weighted sum',960,112,39,before);
    g.tex('\\sum_j p_j v_j',960,205,40,'formula',{color:P.green,a:before,align:'left'});
    cancelRow(g,969,362,.52,.48,before,focus(exp),false);
    math(g,'FP4',969,505,33,P.purple,before*levels,'left');
    cancelRow(g,969,646,roundFP4(.52),roundFP4(.48),before*on(b,'quant',35),quant,true);
    g.tex('\\Delta = -0.16',969,774,35,'formula',{color:P.coral,a:before*readout,align:'left'});
  }
  const after=ease((split-.35)/.65);
  if(after){
    term(g,'两级精度','Two-stage precision',957,112,39,after);
    circuit(g,1320,706,{index:split,scan:between(b,'split','low'),select:rank,
      gather:between(b,'high','winning'),mix:high},after,0);
  }
};
