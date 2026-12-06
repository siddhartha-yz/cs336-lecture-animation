import {P, Stage, axes, between, bracket, clamp, focus, math, mix, on, term, trace, type Draw, type Point} from './ink';
import {causalGrid} from './cache';

export const extension:Draw=(g,b)=>{
  const phases=on(b,'phases',48),short=between(b,'short','extension'),ext=on(b,'extension',38);
  const post=on(b,'post',38),bolt=on(b,'bolt',48),dock=between(b,'bolt','dock');
  const warm=between(b,'warm','joint'),joint=on(b,'joint',42);
  const y=583,base=646,x0=193,x1=943,x2=1459,x3=1719;
  term(g,'稠密基座','Dense backbone',x0,123,39);
  causalGrid(g,x0,214,222,10,.25+.75*between(b,'open','short'),P.blue);
  g.tex('Q K^\\top',465,287,42,'formula',{color:P.lightCyan,align:'left'});
  g.tex('\\operatorname{Softmax} \\cdot V',465,359,34,'formula',{color:P.white,align:'left'});
  g.line([x0+111,447,x0+111,y-13],P.cyan,2.1,focus(phases),true,true);

  // The socket exists at extension time, not during dense pretraining.
  const cx=1164,top=mix(197,398,dock),boxW=332,boxH=91;
  g.path([[cx-64,y-7],[cx-64,520],[cx+64,520],[cx+64,y-7]],P.gold,2.5,focus(ext),true);
  for(const dx of [-48,0,48])g.line([cx+dx,top+boxH,cx+dx,top+boxH+30],P.lightCyan,3,bolt,false,true);
  g.glass([cx-boxW/2,top,boxW,boxH],P.blue,focus(bolt));
  math(g,'Lightning Indexer',cx,top+boxH/2,34,P.white,focus(bolt));
  if(dock>.01){
    const p:Point[]=[[cx,top+boxH+31],[cx,572]];
    trace(g,p,dock,P.gold,2.4,1);
  }
  // Warm-up aligns two normalized distributions; only the indexer moves.
  const target=[.08,.11,.53,.07,.16,.05],initial=[.21,.08,.17,.16,.15,.23];
  const chartX=1012,chartY=313;
  if(dock>.1){
    g.tex('p_j',chartX+37,171,30,'formula',{color:P.cyan,a:dock,align:'left'});
    g.tex('\\operatorname{Softmax}(I)_j',chartX+105,171,28,'formula',{color:P.gold,a:dock,align:'left'});
    target.forEach((v,j)=>{
      const x=chartX+j*50;
      g.data([x,chartY-152*v,17,152*v],P.cyan,dock);
      const h=152*mix(initial[j],v,warm);
      g.data([x+18,chartY-h,17,h],P.gold,dock);
    });
    g.line([chartX-5,chartY+2,chartX+286,chartY+2],P.axis,1.5,dock,false,true);
  }
  g.line([x0-15,base,x3+20,base],P.axis,2,1,true,true);
  const revisit=between(b,'both','dense'),extensionFocus=between(b,'bolt','index');
  for(const [a,z,c,u,lit] of [[x0,x1,P.cyan,short,1-.40*extensionFocus],
    [x1,x2,P.gold,ext,focus(1-revisit*(1-extensionFocus))],
    [x2,x3,P.green,post,focus(1-revisit*(1-joint))]] as const){
    g.rect([a,y,z-a-5,45],c,1.8,.68,true);
    if(u>0)g.data([a,y,(z-a-5)*u,45],c,.94*lit);
    g.line([a,base-8,a,base+8],P.axis,1.8);
  }
  const warmW=90;
  g.data([x1,y,warmW,45],P.lightCyan,warm);
  g.data([x1+warmW,y,x2-x1-warmW-5,45],P.gold,joint);
  term(g,'短文预训练','Dense pretraining',x0,700,31);
  term(g,'长文扩展','Extension',x1,700,31,focus(ext));
  term(g,'后训练','Post-training',x2,700,29,focus(post));
  bracket(g,x1,x2-4,763,P.gold,bolt);
  math(g,'Warm-up   →   Sparse training',.5*(x1+x2),808,31,P.gold,bolt);
};

type Series={name:string;ink:string;values:number[]};
// DeepSeek-V3.2 report, Table 2, AIME 2025 (Pass@1) and SWE Verified
// (Resolved), percent. Keep the reported differences; parity is not equality.
// https://arxiv.org/html/2512.02556v1#S4.T2
const models:Series[]=[
  {name:'DeepSeek-V3.2',ink:P.green,values:[93.1,73.1]},
  {name:'Claude Sonnet 4.5',ink:P.cyan,values:[87,77.2]},
  {name:'Gemini 3 Pro',ink:P.purple,values:[95,76.2]},
];
// Vertices of the actual Fig. 3 vector paths in arXiv:2512.02556, p. 6;
// scaled against the printed axes (position in K tokens, USD per 1M tokens).
const preDense:Point[]=[[0,.0529],[128,.6658]];
const preDSA:Point[]=[[0,.0611],[6.588,.0999],[128,.1871]];
const decDense:Point[]=[[0,.0705],[128,2.1543]];
const decDSA:Point[]=[[0,.0951],[2.057,.1457],[101.611,.2274],[128,.2491]];

function costPlot(g:Stage,top:number,max:number,dense:Point[],sparse:Point[],u:number,title:string,a:number){
  const x=1114,w=513,h=148,Y=(p:number)=>top+h-p/max*h;
  math(g,title,x,top-37,30,P.white,a,'left');
  axes(g,x,x+w,top,top+h,a);
  for(const v of [0,max]){
    const y=Y(v);g.line([x-7,y,x,y],P.axis,1.5,a);
    math(g,v?max.toFixed(1):'0',x-17,y,21,P.white,a,'right');
  }
  for(const [series,ink] of [[dense,P.coral],[sparse,P.gold]] as const){
    // Clip both curves at the SAME token position, even when slopes differ.
    const pts:Point[]=[];
    for(const [i,[k,v]] of series.entries()){
      if(k<=128*u){pts.push([x+k/128*w,Y(v)]);continue;}
      if(i){const [p,q]=series[i-1],t=clamp((128*u-p)/(k-p));pts.push([x+w*u,Y(mix(q,v,t))]);}
      break;
    }
    g.path(pts,ink,3.8,a,true);
    if(pts.length){const [xx,yy]=pts[pts.length-1];g.dot(xx,yy,5.5,ink,a,true);}
    if(u>.98)math(g,series[series.length-1][1].toFixed(2),x+w+14,Y(series[series.length-1][1]),24,ink,a*clamp((u-.98)/.02),'left');
  }
}

export const parity:Draw=(g,b)=>{
  const bench=on(b,'bench',47),s=on(b,'serve',40);
  const seriesOn=['deepseek','claude','gemini'].map(k=>on(b,k,35));
  const x=223,y=591,h=336;
  term(g,'实测成绩','Benchmarks',195,116,40);
  math(g,'%',202,206,26,P.white);
  axes(g,x,917,227,y);
  for(const v of [0,50,100]){
    const yy=y-v/100*h;
    g.line([x-5,yy,x+690,yy],P.axis,1,.50);math(g,String(v),x-17,yy,23,P.white,1,'right');
  }
  [0,1].forEach(j=>{
    const gx=287+351*j;
    models.forEach(({ink,values},i)=>{
      const xx=gx+i*76,v=values[j],hh=h*v/100;
      const shown=seriesOn[i];g.rect([xx,y-hh,54,hh],ink,1.5,.22*bench,true);
      if(shown){
        g.data([xx,y-hh*shown,54,hh*shown],ink,.94);
        math(g,v.toFixed(1),xx+27,y-hh*shown-24,25,ink,shown);
      }
    });
    math(g,j?'SWE Verified':'AIME 2025',gx+103,635,31);
    math(g,j?'Resolved (%)':'Pass@1 (%)',gx+103,677,23,P.lightCyan,1);
  });
  [[201,743],[552,743],[201,794]].forEach(([xx,yy],i)=>{
    g.data([xx,yy-7,14,14],models[i].ink,focus(seriesOn[i]));
    math(g,models[i].name,xx+26,yy,28,P.white,focus(seriesOn[i]),'left');
  });
  term(g,'推理成本','Inference cost',1053,116,38,focus(s));
  math(g,'H800  ·  USD / 1M tokens',1053,174,27,P.lightCyan,focus(s),'left');
  const pre=between(b,'prefill','long'),dec=between(b,'decode','flat');
  costPlot(g,293,.7,preDense,preDSA,pre,'Prefill',focus(s));
  costPlot(g,548,2.4,decDense,decDSA,dec,'Decode',focus(s));
  for(const k of [0,32,64,96,128]){
    const X=1114+k/128*513;
    g.line([X,697,X,706],P.axis,1.4,focus(s));
    math(g,k?k+'K':'0',X,728,23,P.white,focus(s));
  }
  math(g,'Token position',1370,769,24,P.white,s);
  g.line([1047,815,1090,815],P.coral,3.4,focus(s));math(g,'V3.1-Terminus',1104,815,26,P.white,focus(s),'left');
  g.line([1399,815,1442,815],P.gold,3.4,focus(s));math(g,'V3.2',1456,815,26,P.white,focus(s),'left');
};

// GLM-5 Team, Table 6: the ablation was run on GLM-4.7-Flash. In particular,
// the middle series HAS indexer warm-up and NO subsequent joint training.
// https://arxiv.org/html/2602.15763v1#S2.T6
const ruler:Series[]=[
  {name:'Full attention',ink:P.bg,values:[97.44,96.72,95.83,92.96,85.34,79.21]},
  {name:'Indexer warm-up only',ink:P.orange,values:[97.51,96.54,95.40,90.09,84.05,71.35]},
  {name:'Full DSA training',ink:P.green,values:[96.77,96.25,96.69,93.45,87.06,78.86]},
];
export const ablation:Draw=(g,b)=>{
  const p=easePaper(b.frame),rowAlpha=[1,on(b,'warm',45),on(b,'full',50)];
  g.paper([174,86,1572,729],p);
  term(g,'长文检索','RULER',236,169,50,p,'left',P.bg);
  math(g,'GLM-4.7-Flash',1680,170,33,P.bg,p,'right');
  g.line([236,226,1682,226],P.bg,1.45,p);
  term(g,'训练条件','Training',241,298,30,p,'left',P.bg);
  const lengths=[4,8,16,32,64,128],cursor=5*between(b,'preserved','retrieve'),j=Math.round(cursor);
  const len=lengths[j]+'K';
  math(g,len,744,298,28,P.bg,p,'right');
  const x=869,w=762,y=675,h=349,Y=(v:number)=>y-(v-68)/32*h;
  for(const tick of [70,80,90,100]){
    const yy=Y(tick);
    g.line([x,yy,x+w,yy],P.axis,1,p*.45);
    math(g,String(tick),x-17,yy,24,P.bg,p,'right');
  }
  g.line([x,y,x+w,y],P.bg,1.6,p,false,true);
  math(g,'RULER score',x,280,27,P.bg,p,'left');
  lengths.forEach((len,j)=>{
    const xx=x+w*j/5;g.line([xx,y,xx,y+8],P.bg,1.6,p);
    math(g,len+'K',xx,y+37,25,P.bg,p);
    const active=clamp(1-Math.abs(cursor-j));
    g.line([xx,Y(100),xx,y],P.axis,1.3,p*active*.58,false,true,true);
  });
  ruler.forEach(({name,ink,values},i)=>{
    const yy=384+i*91,u=rowAlpha[i],inkA=p*u;
    g.line([241,yy,280,yy],ink,i===0?4:3,inkA,false,false,i===1);
    math(g,name,298,yy,29,P.bg,inkA,'left');
    math(g,values[j].toFixed(2),744,yy,31,P.bg,inkA,'right');
    const pts:Point[]=values.map((v,j)=>[x+j*w/5,Y(v)]);
    const reveal=i===0?.14+.86*between(b,'open','dense'):u;
    trace(g,pts,reveal,ink,i===0?4.3:3.4,inkA,0,i===1);
    pts.forEach(([xx,yp],j)=>{
      const aa=inkA*clamp(reveal*5-j+.5);if(!aa)return;
      if(i===2)g.dot(xx,yp,6.9,P.bg,aa,true);
      g.dot(xx,yp,i===0?4.8:i===1?4.6:4.9,ink,aa,true);
    });
  });
  const final=p*on(b,'preserved',53);
  g.line([240,629,745,629],P.axis,1.2,final);
  const gap=ruler[2].values[j]-ruler[0].values[j];
  math(g,'Δ @ '+len,241,678,28,P.bg,final,'left');
  math(g,(gap>=0?'+':'−')+Math.abs(gap).toFixed(2),745,678,41,P.bg,final,'right');
  g.text('GLM-5 Team, 2026',1680,773,20,'source',{color:P.bg,font:'serif',align:'right',a:p});
};
function easePaper(f:number){return clamp((f+1)/26);}
