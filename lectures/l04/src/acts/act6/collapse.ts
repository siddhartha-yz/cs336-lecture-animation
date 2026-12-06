import {P, Stage, type Scene, type Pt, EIGHT, expert, expertColors, beat, through, until,
  ease, clamp, mix, label, term, source, seg, line, solid, arc, flow, plot, bracket, indexed} from './ink';
import {withBalance,withoutBalance,noLblLoads,lblLoads} from './olmoe-data';

const tau=2*Math.PI;
function vectorDisc(g:Stage,x:number,y:number,r:number,adv:number,pull:number,a:number) {
  arc(g,x,y,r,0,tau,P.lightCyan,2.4,a*.85);
  for(let j=0;j<32;j++){
    const t=j*tau/32,u=Math.cos(t),v=Math.sin(t);
    seg(g,[x+(r-6)*u,y+(r-6)*v],[x+r*u,y+r*v],P.lightCyan,j%4===0?3:1,a*.65);
  }
  const u=-.52, win=mix(.25,u+.07,pull);
  for(let j=0;j<8;j++){
    const t=j===2?win:.82+j*.69;
    const rr=r*(j===2?.88:.59);
    seg(g,[x,y],[x+rr*Math.cos(t),y+rr*Math.sin(t)],j===2?P.gold:P.cyan,j===2?5:2.5,a*(j===2?1:1-.81*adv),true);
  }
  seg(g,[x,y],[x+(r+20)*Math.cos(u),y+(r+20)*Math.sin(u)],P.white,3.5,a,true);
  arc(g,x,y,r*.45,u,win,P.gold,2.5,a);
  g.dot(x,y,6,P.white,a,true);
}
export const avalanche:Scene=(g,b)=>{
  const move=beat(b,'chapterOut',42),ch=until(b,'chapterOut',27), enter=b.intro(.45);
  const adv=beat(b,'advantage',45), upd=beat(b,'update',26),pull=through(b,'pull','reinforce');
  const cx=mix(482,420,move),cy=mix(431,428,move),r=mix(130,144,move);
  vectorDisc(g,cx,cy,r,adv,pull,enter);
  if(ch>0){
    label(g,'第六幕',718,301,38,P.gold,ch,'left','format',enter);
    label(g,'路由坍塌与负载均衡',714,416,77,P.white,ch,'left','format',enter);
    label(g,'Routing Collapse & Load Balancing',718,526,45,P.lightCyan,ch,'left','format');
  }
  if(!move)return;
  const seed=beat(b,'expert',70);
  // The early advantage is small. The final 95% is reached before the four-second failure hold.
  const rush=ease((b.frame-b.row.cues.batch)/(b.row.cues.runaway-12-b.row.cues.batch));
  const share=mix(.125+.0175*seed,.95,rush), step=1+Math.round(49*rush);
  const failure=beat(b,'runaway',22,-32), active=P.gold;
  term(g,'路由内积','Router Affinity',420,167,35,P.white,move);
  term(g,'派发流量','Token Share',1229,167,35,P.white,move);
  g.tex('u',cx+(r+62)*Math.cos(-.52),cy+(r+62)*Math.sin(-.52)-7,33,'formula',{color:P.white,a:move});
  g.tex('u^\\top e_3',420,634,48,'formula',{color:P.gold,a:move});
  const grad=beat(b,'pull',24);
  if(grad>0){
    arc(g,cx,cy,99,-.1,-.45,P.green,4,grad*move);
    seg(g,[cx+99*Math.cos(-.40),cy+99*Math.sin(-.40)],[cx+99*Math.cos(-.47),cy+99*Math.sin(-.47)],P.green,4,grad*move,true);
    g.tex('+\\nabla e_3',420,716,35,'formula',{color:P.green,a:grad*move});
  }
  const ox=766,oy=721,dx=118,bw=61,scale=450;
  seg(g,[ox-52,oy],[ox+7*dx+64,oy],P.axis,2,move);
  const targetY=oy-scale/8;
  seg(g,[ox-52,targetY],[ox+7*dx+64,targetY],P.lightCyan,1.4,.5*move,false,true);
  label(g,'⅛',ox-78,targetY,28,P.lightCyan,move);
  for(const j of EIGHT){
    const x=ox+dx*j,h=scale*(j===2?share:(1-share)/7);
    solid(g,x-bw/2,oy-h,bw,h,j===2?active:P.cyan,move*(j===2?1:1-.75*adv));
    if(j===2){
      solid(g,x-bw/2,oy-h,bw,h,P.coral,move*failure);
      label(g,Math.round(share*100)+'%',x,oy-h-40,46,failure>.5?P.coral:P.gold,move*seed);
      const growth=upd*(1-rush);
      if(growth>0){
        const p:Pt[]=[[x+109,oy-220],[x+66,oy-220],[x+66,oy-h-8]];
        line(g,p,P.green,3,growth);flow(g,p,b.frame,93,P.green,growth,1,6);
        g.tex('\\Delta W_3',x+153,oy-220,31,'formula',{color:P.green,a:growth});
      }
    }
    label(g,expert(j),x,oy+40,28,P.white,move);
  }
  label(g,'t = '+step,1605,241,34,P.white,move,'right');
  term(g,'正反馈','Positive Feedback Loop',1230,822,33,P.green,upd*until(b,'batch'));
  term(g,'赢家通吃','Rich-Get-Richer',1230,822,34,P.gold,beat(b,'batch')*until(b,'collapse'));
  term(g,'路由坍塌','Routing Collapse',1230,822,34,P.coral,beat(b,'collapse',18));
};

function frozenExpert(g:Stage,b:Parameters<Scene>[1],a:number){
  // A closed gate cuts the local FFN derivative too. Keep the untrained weights visible.
  term(g,'未入选','Unselected Expert',417,197,38,P.white,a);
  const zero=beat(b,'zero',35),frozen=beat(b,'frozen',38),x=287,y=270;
  for(let i=0;i<6;i++)for(let j=0;j<5;j++){
    const v=(Math.sin(6*i+j*5)*.5+.5);
    solid(g,x+j*55,y+i*53,47,43,v>.42?P.cyan:P.purple,a*(.35+.6*v)*(1-.5*zero));
  }
  bracket(g,x-18,y-14,309,349,P.cyan,a);
  g.tex('W_i',422,655,46,'formula',{color:P.white,a});
  const stops:Pt[]=[[619,440],[807,440],[886,440]];
  line(g,stops,P.cyan,4,a);flow(g,stops,b.frame,105,P.cyan,a*(1-zero));
  g.glass([914,376,180,128],P.coral,a);
  g.tex(zero>.5?'g_i = 0':'g_i',1004,440,42,'formula',{color:P.white,a});
  const end:Pt[]=[[1121,440],[1579,440]];
  line(g,end,P.cyan,4,a*(1-.8*zero));flow(g,end,b.frame,135,P.cyan,a*(1-zero));
  g.tex('g_i \\cdot \\operatorname{FFN}_i(u)',1353,317,44,'formula',{color:P.white,a});
  seg(g,[1579,588],[1122,588],P.green,3,a*(1-.8*zero),true);
  g.tex('\\nabla_{W_i} \\mathcal{L} = 0',1365,658,46,'formula',{color:P.coral,a:a*zero});
  term(g,'零梯度','Dead Experts',1004,766,36,P.coral,a*frozen);
}
function measuredCurve(g:Stage,series:Pt[],t:number,col:string,a:number){
  const X=(v:number)=>681+(v-1)*81,Y=(v:number)=>402-(v-3.60)*224;
  const end=mix(series[0][0],series[series.length-1][0],t), pts:Pt[]=[];
  for(let i=0;i<series.length;i++){
    const [x,y]=series[i];
    if(x>end&&i){const [x0,y0]=series[i-1];pts.push([X(end),Y(mix(y0,y,(end-x0)/(x-x0)))]);break;}
    pts.push([X(x),Y(y)]);
  }
  line(g,pts,col,4.5,a);g.dot(...pts[pts.length-1],5.5,col,a,true);
}
function loadRibbon(g:Stage,x:number,y:number,w:number,v:number[],a:number){
  const sum=v.reduce((s,n)=>s+n,0);
  let left=x;
  v.forEach((n,i)=>{const dw=n/sum*w;solid(g,left,y,dw,56,expertColors[i],a);left+=dw;});
}
export const ablation:Scene=(g,b)=>{
  const study=beat(b,'study',52),a=study, zoom=beat(b,'projection',48);
  if(study<1)frozenExpert(g,b,1-study);
  if(!a)return;
  g.glass([191,115,1538,359],P.blue,.84*a);
  label(g,'OLMoE',241,186,62,P.white,a,'left');
  term(g,'验证损失','C4 Loss',243,264,37,P.white,a,'left');
  label(g,'Muennighoff et al., 2024',244,410,23,P.white,a,'left','source');
  // Both loss curves descend. Compare at the same token budget, not at different steps.
  seg(g,[653,137],[653,405],P.white,1.5,a);seg(g,[653,405],[1426,405],P.white,1.5,a);
  for(const v of [4,4.5]){
    const y=402-(v-3.6)*224;seg(g,[646,y],[653,y],P.white,1.5,a);label(g,v.toFixed(1),620,y,24,P.white,a);
  }
  label(g,'1B',683,438,24,P.white,a);
  label(g,'5B',1005,438,24,P.white,a);
  label(g,'10B tokens',1409,438,24,P.white,a);
  const progress=.075+.925*through(b,'ablate','loads');
  measuredCurve(g,withBalance,progress,P.green,a);
  measuredCurve(g,withoutBalance,progress,P.coral,a*beat(b,'ablate',30));
  label(g,'No LBL',1536,261,30,P.coral,a*beat(b,'loss'));
  label(g,'≈ 3.79',1536,302,34,P.white,a*beat(b,'loads'));
  label(g,'LBL',1536,361,30,P.green,a*beat(b,'loss'));
  label(g,'≈ 3.71',1536,401,34,P.white,a*beat(b,'loads'));
  const ribbonA=beat(b,'study',55,24), load=through(b,'loads','both');
  const progressLoads=2*load,i=Math.min(1,Math.floor(progressLoads)),frac=progressLoads-i;
  const measured=ribbonA*(1-zoom);
  if(measured>0){
    term(g,'第一层','First MoE Layer',960,541,33,P.white,measured);
    for(const [k,data] of [noLblLoads,lblLoads].entries()){
      const x=k===0?226:1046,w=647;
      const values=data[i].map((y,j)=>mix(y,data[i+1][j],frac));
      loadRibbon(g,x,633,w,values,measured);
      label(g,k===0?'No Load Balancing':'With Load Balancing',x+w/2,592,31,P.white,measured);
      for(let j=0;j<8;j++){
        const bx=x+j*w/8;
        solid(g,bx+4,734,32,10,expertColors[j],measured);
        label(g,'E'+j,bx+21,768,22,P.white,measured);
      }
    }
    label(g,'N = 8',960,826,30,P.white,measured);
  }
  if(zoom>0){
    term(g,'条件推演','N = 64',960,541,35,P.gold,zoom);
    for(let k=0;k<2;k++){
      const x=k===0?226:1046,w=647;
      label(g,k===0?'No Load Balancing':'With Load Balancing',x+w/2,592,31,P.white,zoom);
      if(k===0)loadRibbon(g,x,633,w,noLblLoads[2],zoom);
      else for(let j=0;j<64;j++)solid(g,x+j*w/64,633,w/64,56,expertColors[j%8],zoom);
      for(let j=0;j<64;j++){
        const live=k!==0||j===1||j===6;
        g.rect([x+j*w/64+1,727,w/64-2,27],live?expertColors[j%8]:P.axis,1,zoom*(live?1:.66),true);
        if(live)solid(g,x+j*w/64+1,727,w/64-2,27,expertColors[j%8],zoom);
      }
      label(g,k===0?'64 − 2 = 62':'64 / 64',x+w/2,800,39,k===0?P.coral:P.green,zoom);
    }
  }
};

// Fixed, seekable samples; a frame never depends on the preceding render call.
function uniform(i:number,n:number){const z=Math.sin((i+3)*41.17+(n+11)*93.7)*43758.5453;return z-Math.floor(z);}
function gaussian(i:number,n:number){return Math.sqrt(-2*Math.log(Math.max(.0001,uniform(i,n))))*Math.cos(tau*uniform(i+11,n));}
export const noise:Scene=(g,b)=>{
  const gauss=beat(b,'gaussian',38),jit=beat(b,'switch',34),clean=beat(b,'clean',36);
  const sweep=through(b,'sweep','clean');
  const x0=283,y0=676,step=78;
  term(g,'路由打分','Router Scores',531,139,39);
  g.tex('H(x)',532,248,54,'formula',{color:P.white,a:1-beat(b,'shazeer',22)});
  const sh=beat(b,'shazeer')*until(b,'switch');
  g.tex('H(x) + z \\cdot \\operatorname{Softplus}(x W_{\\text{noise}})',532,231,34,'formula',{color:P.magenta,a:sh});
  g.tex('z \\sim \\mathcal{N}(0, 1)',532,299,34,'formula',{color:P.magenta,a:gauss*until(b,'switch')});
  g.tex('x \\odot U(1 - \\varepsilon, 1 + \\varepsilon)',532,235,38,'formula',{color:P.orange,a:jit*until(b,'clean')});
  g.tex('H(x)',532,235,50,'formula',{color:P.green,a:clean});
  label(g,'Shazeer et al., 2017',532,767,23,P.white,beat(b,'shazeer')*until(b,'switch'),'center','source');
  label(g,'Fedus et al., 2022',532,767,23,P.white,jit*until(b,'clean'),'center','source');
  const scores=[.52,.62,.754,.75,.50,.64,.56,.55],n=Math.floor(b.frame/26),u=ease((b.frame%26)/26);
  // Holding x fixed isolates exploration. An identity projection lets us see the two
  // different perturbations: added Gaussian logit noise vs multiplicative input noise.
  const score=(i:number,k:number)=>{
    const base=scores[i],noise=mix(.074*gaussian(i,k),base*.01*(uniform(i,k)*2-1),jit);
    return base+gauss*(1-ease((sweep-i/9)*6))*noise;
  };
  const val=scores.map((_,i)=>mix(score(i,n),score(i,n+1),u));
  const largest=Math.max(...val);
  seg(g,[x0-45,y0],[x0+step*7+42,y0],P.axis);
  for(const i of EIGHT){
    const x=x0+step*i,raw=y0-scores[i]*356,hy=y0-val[i]*356,noiseCol=jit>.5?P.orange:P.magenta;
    solid(g,x-21,Math.max(raw,hy),42,y0-Math.max(raw,hy),P.cyan,i===2||i===3?1:.24);
    if(hy<raw-.5)solid(g,x-21,hy,42,raw-hy,noiseCol);
    if(hy>raw+.5)g.rect([x-21,raw,42,hy-raw],noiseCol,1.6,.90,true,true);
    // White cap is the score actually compared, including downward perturbations.
    seg(g,[x-26,hy],[x+26,hy],P.white,2.2);
    if(largest-val[i]<.00001)g.dot(x,hy-22,6,P.gold,1,true);
    label(g,expert(i),x,y0+38,25);
  }
  if(sweep>0&&sweep<1){
    const x=mix(x0-45,x0+step*7+42,sweep);
    seg(g,[x,357],[x,655],P.lightCyan,2.5,Math.sin(Math.PI*sweep));
  }
  const end=beat(b,'clean',42);
  if(end<1){
    term(g,'胜出专家','Winning Expert',1356,141,37,P.white,1-end);
    const xa=1045,xb=1672,ya=611,yb=397;
    seg(g,[xa-20,yb-41],[xa-20,ya+36],P.axis,1.8,1-end);
    seg(g,[xa-20,ya+36],[xb+10,ya+36],P.axis,1.8,1-end);
    for(let j=0;j<2;j++)label(g,j===0?'E₃':'E₄',xa-63,j===0?yb:ya,29,j===0?P.gold:P.cyan,1-end);
    const pts:Pt[]=[];
    for(let j=0;j<22;j++){
      const k=n+j-21;
      const y=(j===21?val[2]>=val[3]:score(2,k)>=score(3,k))?yb:ya;
      pts.push([xa+(xb-xa)*j/22,y],[xa+(xb-xa)*(j+1)/22,y]);
    }
    line(g,pts,jit>.5?P.orange:P.magenta,3,(1-end)*(.3+.7*gauss));
    // The density shape morphs from a bell to a bounded uniform window above the gate history.
    const density=plot(64,t=>{
      const z=(t-.5)*6;
      return [1194+326*t,337-71*mix(Math.exp(-z*z/2),Math.abs(z)<=1.8?1:0,jit)];
    });
    line(g,density,jit>.5?P.orange:P.magenta,2.5,gauss*(1-end));
    label(g,'E₃ / E₄',1356,216,37,P.gold,1-end);
    term(g,'临界对','Near Tie',1356,730,31,P.white,1-end);
  }
  if(end>0){
    // ST-MoE, Table 3: endpoints, not an invented measured training history.
    term(g,'去噪对照','ST-MoE XL',1350,139,37,P.white,end);
    label(g,'log PPL ↓',1355,222,43,P.white,end);
    const x1=1163,x2=1507,yp=(v:number)=>570-(v-1.72)*3200,y1=yp(1.777),y2=yp(1.755);
    seg(g,[1044,266],[1044,558],P.axis,2,end);
    for(const v of [1.74,1.78]){
      const y=yp(v);seg(g,[1035,y],[1044,y],P.white,1.3,end);label(g,v.toFixed(2),1008,y,22,P.white,end,'right');
    }
    seg(g,[x1,y1],[mix(x1,x2,end),mix(y1,y2,end)],P.green,3,end);
    for(const [x,mu,sd,col] of [[x1,1.777,.03,P.orange],[x2,1.755,.02,P.green]] as const){
      const top=yp(mu+sd),bottom=yp(mu-sd);
      seg(g,[x,top],[x,bottom],col,1.8,end);seg(g,[x-9,top],[x+9,top],col,1.8,end);
      seg(g,[x-9,bottom],[x+9,bottom],col,1.8,end);g.dot(x,yp(mu),8,col,end,true);
      label(g,mu.toFixed(3),x+30,yp(mu)-36,37,col,end,'left');
    }
    label(g,'Jitter',x1,578,32,P.white,end);label(g,'No noise',x2,578,32,P.white,end);
    label(g,'3/3 stable',x1,644,27,P.white,end);label(g,'4/6 stable',x2,644,27,P.white,end);
    source(g,'Zoph et al., 2022',1684,757,end);
  }
};
