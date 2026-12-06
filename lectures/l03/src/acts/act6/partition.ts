import {Clock, Stage, P, ease, on, between, plot, text, term, credit, wire, block, signed, probabilities} from './ink';

export function tower(g:Stage,a:number,head:number,layer:number){
  const trunk=319;
  // Residual route on the left, three repeated attention branches and one vocabulary head.
  g.line([trunk,784,trunk,240],P.white,4,a*.65,true,true);
  text(g,'x',trunk,821,32,P.white,a,'center');
  term(g,'输出端','Vocabulary',246,104,34,P.white,a);
  block(g,[248,153,329,74],'Output softmax',P.coral,a*head,34);
  for(let i=0;i<3;i++){
    const y=680-i*143;
    wire(g,[[trunk,y+51],[474,y+51],[474,y+29]],P.white,2.3,a*.29,true);
    wire(g,[[474,y-29],[474,y-52],[trunk,y-52]],P.white,2.3,a*.29,true);
    g.dot(trunk,y-52,5,P.white,a*.7);
    block(g,[393,y-30,248,60],'Attn softmax',P.coral,a*layer,29);
    text(g,'+',trunk-24,y-52,28,P.white,a*.5,'center');
  }
}

export function chokepoints(g:Stage,b:Clock){
  const a=on(b,'clear',30),suspect=on(b,'suspect'),inspect=on(b,'inspect'),ex=on(b,'exp',18),div=on(b,'divide',20);
  const top=on(b,'output',18),attn=on(b,'attention',18),zones=on(b,'zones');
  tower(g,a,.18+.57*suspect+.25*top,.18+.42*suspect+.40*attn);
  g.line([648,394,785,394],P.coral,2.3,a*zones,true);
  const fx=1341,fy=388;
  g.tex('\\operatorname{softmax}(u)_i =',1184,fy,46,'formula',{color:P.white,a:a*(.30+.70*inspect),align:'right'});
  g.tex('\\exp(u_i)',fx+71,fy-83,62,'formula',{color:P.white,a:a*(.32+.68*inspect),align:'center'});
  g.line([1212,fy,1630,fy],P.white,3,a*(.4+.60*inspect),false,true);
  g.tex('\\sum_j \\exp(u_j)',fx+71,fy+77,54,'formula',{color:P.white,a:a*(.32+.68*inspect),align:'center'});
  g.rect([1252,fy-141,321,112],P.orange,3,a*ex*(1-.76*div),true);
  g.rect([1204,fy+19,421,115],P.coral,3,a*div,true);
  const danger=a*on(b,'operations');
  term(g,'指数','Exponential',848,616,32,P.orange,danger);
  g.tex('\\exp(u_i) \\to \\infty',848,696,44,'formula',{color:P.white,a:a*ex,align:'left'});
  term(g,'分母','Partition',1333,616,32,P.coral,a*div);
  g.tex('Z \\to 0',1333,696,44,'formula',{color:P.white,a:a*div,align:'left'});
}

const levels=[0,1,2,3],count=32000;
const Z0=count*levels.reduce((s,v)=>s+Math.exp(v),0),logZ0=Math.log(Z0);
const inks=[P.blue,P.cyan,P.lightCyan,P.gold] as const;
const ps=probabilities(levels).map(p=>p/count); // probabilities of individual vocabulary entries, not bin masses
function probabilityRack(g:Stage,a:number,emphasis:number){
  const x=1274,base=696,dx=106;
  term(g,'输出概率','Probability',x-28,284,34,P.white,a);
  g.tex('p(v) \\times 10^5',x-28,346,29,'formula',{color:P.lightCyan,a,align:'left'});
  g.line([x-24,base,x+4*dx-9,base],P.axis,2,a,false,true);
  ps.forEach((p,i)=>{
    const xx=x+dx*i,value=p*1e5,h=value*123;
    g.data([xx,base-h,59,h],inks[i],a);
    text(g,value.toFixed(2),xx+29,base-h-25,27,P.white,a,'center','number');
    g.tex(`v_${i+1}`,xx+29,base+39,29,'formula',{color:P.white,a,align:'center'});
  });
  g.tex("p'(v) = p(v)",x+171,807,40,'formula',{color:P.green,a:a*emphasis,align:'center'});
}
export function shift(g:Stage,b:Clock){
  const a=on(b,'enter',31),labels=a;
  const prob=on(b,'prob'),logit=on(b,'target'),logZterm=on(b,'partition'),sum=on(b,'vocabulary');
  const drift=10*on(b,'shift',44)+62*between(b,'invariant','unchecked')+8*between(b,'unchecked','overflow');
  const z=logZ0+drift, hot=ease((z-88.5)/.7);
  term(g,'词表输出','Output softmax',221,105,37,P.coral,labels);
  g.tex('\\log p(x)',220,197,58,'formula',{color:P.white,a:a*(.30+.70*prob),align:'left'});
  g.tex('= u_x',502,197,58,'formula',{color:P.lightCyan,a:a*(.30+.70*logit),align:'left'});
  g.tex('- \\log Z',734,197,58,'formula',{color:P.gold,a:a*(.30+.70*logZterm),align:'left'});
  // The gold vocabulary entry can be checked term by term during the entire translation.
  const read=a*logZterm;
  text(g,signed(Math.log(ps[3]),2),335,244,26,P.white,read,'center','number');
  text(g,(3+drift).toFixed(2),616,244,26,P.lightCyan,read,'center','number');
  text(g,z.toFixed(2),882,244,26,P.gold,read,'center','number');
  g.tex('x = v_4',1023,197,30,'formula',{color:P.gold,a:read,align:'left'});
  g.tex('Z = \\sum_v \\exp(u_v)',1693,126,40,'formula',{color:P.white,a:labels*sum,align:'right'});
  g.tex('|V| = 4 \\times 32\\text{k} = 128\\text{k}',1693,189,29,'formula',{color:P.white,a:labels*sum,align:'right'});
  const x0=241,base=696;
  term(g,'原始打分','Logits',x0-19,284,34,P.white,a);
  g.tex('u_v + c',x0-19,346,30,'formula',{color:P.lightCyan,a,align:'left'});
  g.line([x0-12,base,x0+417,base],P.axis,2,a,false,true);
  levels.forEach((v,i)=>{
    const xx=x0+i*102,h=3.28*(v+drift);
    if(h>.25)g.data([xx,base-h,55,h],inks[i],a);
    text(g,(v+drift).toFixed(0),xx+27,base-h-25,27,P.white,a,'center','number');
    g.tex(`v_${i+1}`,xx+27,base+39,29,'formula',{color:P.white,a,align:'center'});
  });
  g.tex('c',x0-14,807,34,'formula',{color:P.orange,a,align:'left'});
  g.line([x0+24,807,x0+287,807],P.orange,2.5,a,false,true);
  g.dot(x0+24+263*drift/80,807,8,P.orange,a,true);
  text(g,signed(drift),x0+310,807,32,P.orange,a);
  // The limit is on exp(log Z), not on the floating-point representation of log Z.
  const gx=852,gy=(n:number)=>base-3.25*n,lim=Math.log(2**127*(2-2**-7));
  g.tex('\\log Z',gx+70,284,40,'formula',{color:P.gold,a,align:'center'});
  g.line([gx,base,gx,372],P.axis,2,a,true,true);
  g.data([gx+18,gy(z),76,base-gy(z)],P.gold,a);
  g.line([gx-26,gy(lim),gx+168,gy(lim)],P.coral,2.6,a*sum,false,true,true);
  g.tex('\\log(\\max\\text{ BF16})',gx+68,344,27,'formula',{color:P.coral,a:a*sum,align:'center'});
  text(g,z.toFixed(2),gx+116,gy(z)+42,31,P.gold,a,'left','number');
  g.tex('\\operatorname{BF16}(Z) = \\infty',gx+70,802,36,'formula',{color:P.coral,a:a*hot,align:'center'});
  probabilityRack(g,a,on(b,'invariant',18));
}

export function zloss(g:Stage,b:Clock){
  const a=on(b,'enter',32),pen=on(b,'zloss',25),alpha=on(b,'alpha',20),sq=on(b,'squared',25);
  const x0=658,y0=687,span=425,hh=284,maxZ=logZ0+80;
  const returnP=between(b,'penalize','one'), z=maxZ*(1-returnP)**2;
  const xx=x0+span*z/maxZ,yy=y0-hh*(z/maxZ)**2;
  term(g,'输出端','Output softmax',220,105,37,P.coral,a);
  g.tex('\\mathcal{L} = -\\log p(x)',220,198,56,'formula',{color:P.white,a,align:'left'});
  g.tex('+\\; \\alpha (\\log Z)^2',670,198,58,'formula',{color:P.gold,a:a*pen*(.60+.40*alpha),align:'left',write:on(b,'zloss',36)});
  credit(g,'Devlin et al., 2014',1086,266,a*on(b,'devlin'));
  probabilityRack(g,1,1);
  g.line([195,y0,1131,y0],P.axis,2,a,true,true);
  g.line([x0,y0+7,x0,331],P.axis,2,a,true,true);
  g.tex('\\alpha (\\log Z)^2',x0-18,328,33,'formula',{color:P.gold,a:a*pen,align:'right'});
  g.tex('\\log Z',1112,y0+43,28,'formula',{color:P.white,a,align:'right'});
  const q=.24+.76*pen;
  g.path(plot(83,t=>{const s=-q+2*q*t;return [x0+span*s,y0-hh*s*s]}),P.green,4.5,a*(.4+.60*sq),true);
  g.line([xx,yy,xx,y0],P.gold,2,a,false,false,true);
  g.dot(xx,yy,12,P.gold,a,true);
  text(g,z.toFixed(1),Math.max(xx,x0+48),yy-37,32,P.gold,a,'center','number');
  text(g,'0',x0,y0+43,27,P.white,a,'center');
  g.tex('Z \\approx 1.00',x0+25,y0-108,43,'formula',{color:P.green,a:a*on(b,'one',26),align:'left'});
  const models=[['PaLM','palm'],['Baichuan','baichuan'],['DCLM','dclm'],['OLMo','olmo']];
  models.forEach(([name,key],i)=>text(g,name,247+i*217,810,32,P.lightCyan,on(b,key,17),'left','anchor'));
}
