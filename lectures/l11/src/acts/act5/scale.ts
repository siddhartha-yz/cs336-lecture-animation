import {axes, bracket, check, Clock, credit, ease, mix, on, P, pointAt, sample, span, Stage,
  through, until, write, type Ink, type Point} from './chalk';

const sizes = ['130M','300M','520M','1.2B'];
const scaleCues = ['first','second','third','fourth'];
const modelX = [391,772,1153,1534];
// Read from the four markers of Wen et al., Fig. 1 (bottom left), not from a decay law.
// The tiny 300M-to-520M change in Muon is real. Soap shows the clearer local reversal.
export const muonEfficiency = [1.382,1.256,1.254,1.099];
const soap = [1.405,1.235,1.287,1.095];

export function compute(g: Stage, b: Clock) {
  const a=on(b,'open'), plot=on(b,'plot',48), rate=on(b,'efficiency'), ref=on(b,'one');
  const base=707, y=(v:number)=>647-(v-1)*918;
  axes(g,260,171,1698,base,a);
  write(g,'Model Size N',1692,813,31,on(b,'size'),'right');
  write(g,'Sample Efficiency / AdamW',262,127,34,rate,'left');
  write(g,'Scale Axis 1',262,127,34,a*until(b,'efficiency'),'left');
  const fixed=on(b,'budget');
  write(g,'8× Chinchilla',1693,128,36,fixed,'right');
  const beforePlot=until(b,'plot',34);
  for(const [i,x] of modelX.entries()){
    const cue=on(b,scaleCues[i]), w=[69,104,138,207][i]*(.55+.45*span(b,'wen','size'));
    const front=a*beforePlot;
    // Matrix footprints scale with the hidden widths 512, 768, 1024 and 1536 at fixed depth.
    g.data([x-w/2,535-w,w,w],P.purple,.85*front);
    for(let j=1;j<4;j++){
      const shift=w*j/4;
      g.line([x-w/2+shift,535-w,x-w/2+shift,535],P.white,1.25,.8*front);
      g.line([x-w/2,535-shift,x+w/2,535-shift],P.white,1.25,.8*front);
    }
    g.line([x,552,x,base-9],P.purple,1.9,front*.72,false,true,true);
    g.line([x,base,x,base+9],P.white,1.5,a);
    write(g,sizes[i],x,751,29,cue);
  }
  write(g,'固定 8× 词元放大规模 · 130M → 1.2B at 8× D/N',257,813,32,on(b,'fourth')*until(b,'muon'),'left');
  g.line([280,y(1),1667,y(1)],P.cyan,2.5,ref,false,true,true);
  write(g,'1.0',224,y(1),28,ref,'right');
  for(const v of [1.1,1.2,1.3,1.4]){
    const yy=y(v);
    g.line([249,yy,260,yy],P.white,1.6,plot);
    write(g,v.toFixed(1),224,yy,25,plot,'right');
  }
  const pen=mix(modelX[0],modelX[3],span(b,'plot','grow'));
  for(const [values,color,alpha,width] of [[soap,P.gold,.68,2.8],[muonEfficiency,P.purple,1,5.4]] as const){
    const pts=values.map((v,i):Point=>[modelX[i],y(v)]);
    through(g,pts,pen,color,alpha*plot,width,color===P.gold);
    for(const pos of pts){
      const lit=ease((pen-pos[0]+14)/28);
      sample(g,...pos,color,alpha*lit*plot,color===P.gold?5.5:9);
      if(color===P.purple){
        const h=(y(1)-pos[1]-28)*lit;
        g.line([pos[0],pos[1]+14,pos[0],pos[1]+14+h],color,1.8,.54*lit*ref,false,false,true);
      }
    }
  }
  g.line([656,187,712,187],P.gold,2.8,plot,false,false,true);
  write(g,'Soap',737,187,25,plot,'left');
  g.line([887,187,943,187],P.purple,4.3,on(b,'muon'));
  write(g,'Muon',968,187,28,on(b,'muon'),'left');
  const kink=on(b,'monotone')*until(b,'drop');
  const middle:Point[]=[[modelX[1],y(soap[1])],[modelX[2],y(soap[2])]];
  through(g,middle,Math.min(pen,modelX[2]),P.gold,kink,4.4);
  const first=modelX[0],last=modelX[3];
  bracket(g,first+35,y(muonEfficiency[0]),y(1),P.gold,on(b,'largeGain'));
  bracket(g,last+36,y(muonEfficiency[3]),y(1),P.gold,on(b,'smallGain'));
  write(g,'≈1.4×',first,208,35,on(b,'largeGain'),'center',P.gold,'number');
  write(g,'≈1.1×',last,501,35,on(b,'smallGain'),'center',P.gold,'number');
  write(g,'小模型红利未必等比放大 · Gains Dampen at Scale',1693,72,32,on(b,'muon')*until(b,'smallGain'),'right');
  write(g,'相对样本效率持续收窄 · Efficiency Shrinks 1.4× → 1.1×',257,813,31,on(b,'smallGain',18),'left');
  credit(g,'Wen et al., 2025',on(b,'wen'));
}

function computeTile(g: Stage, x: number, y: number, side: number, ratio: number, ink: Ink, a: number) {
  // At fixed C ≈ 6ND the area is constant. Trading parameters for tokens changes only the aspect.
  const w=side*Math.sqrt(ratio), h=side/Math.sqrt(ratio);
  g.data([x-w/2,y-h/2,w,h],ink,.86*a);
  for(let j=1;j<4;j++){
    const t=j/4;
    g.line([x-w/2+w*t,y-h/2,x-w/2+w*t,y+h/2],P.white,1.1,.84*a);
    g.line([x-w/2,y-h/2+h*t,x+w/2,y-h/2+h*t],P.white,1.1,.84*a);
  }
}
export function ratioPlane(g: Stage, b: Clock) {
  const a=on(b,'open'), lift=on(b,'second',64), low=on(b,'low'), high=on(b,'high');
  const B=707,T=181,L=256,R=1692;
  g.line([L,B,R,B],P.white,1.9,.77*a,true,true);
  g.line([L,B,L,mix(B,T,lift)],P.white,1.9,lift,true,true);
  write(g,'Total Compute C',R,756,33,a,'right');
  write(g,'Chinchilla Ratio D/N',L,136,35,on(b,'ratio'),'left');
  write(g,'C ≈ 6ND',R,133,38,on(b,'ratio'),'right',P.white,'formula');
  const loY=563,hiY=317, middle=(loY+hiY)/2;
  g.line([L+14,middle,R-14,middle],P.lightCyan,1.8,.60*lift,false,true,true);
  const hi=span(b,'data','game'), lo=span(b,'over','little');
  const xs=[446,725,1024];
  for(const [j,x] of xs.entries()){
    const side=[54,76,99][j];
    g.line([x,B,x,B+10],P.white,1.6,a);
    computeTile(g,x,mix(502,hiY,lift),side,mix(1,3.4,hi),P.gold,lift);
    computeTile(g,x,mix(627,loY,lift),side,mix(1,.35,lo),P.blue,lift);
  }
  const sx=xs[2], dWidth=99*Math.sqrt(mix(1,3.4,hi)), dY=hiY-99*99/dWidth/2-24;
  const dInk=on(b,'capacity');
  g.path([[sx-dWidth/2,dY+7],[sx-dWidth/2,dY],[sx+dWidth/2,dY],[sx+dWidth/2,dY+7]],P.gold,2,dInk,true);
  write(g,'D',sx,dY-39,27,dInk,'center',P.white,'formula');
  const nHeight=99/Math.sqrt(mix(1,.35,lo)), nX=sx-99*99/nHeight/2-21;
  bracket(g,nX,loY-nHeight/2,loY+nHeight/2,P.blue,on(b,'little'));
  write(g,'N',nX-53,loY,28,on(b,'little'),'center',P.white,'formula');
  write(g,'High D/N',1250,278,38,on(b,'data'),'left');
  write(g,'Data-Rich',1250,338,28,on(b,'data'),'left');
  write(g,'Low D/N',1250,524,38,on(b,'over'),'left');
  write(g,'Overparameterized',1250,584,28,on(b,'over'),'left');
  const reg=on(b,'implicit'), packing=on(b,'pack');
  g.line([1210,496,1210,624],P.blue,5.5,reg,false,true);
  g.line([1210,248,1210,379],P.gold,5.5,packing,false,true);
  write(g,'Implicit Regularization',1250,639,27,reg,'left');
  write(g,'Capacity Packing',1250,393,27,packing,'left');
  const cross=on(b,'ignore');
  const x=mix(xs[0],xs[2],span(b,'ignore','confound'));
  g.line([x,middle-36,x,middle+36],P.white,2.4,cross,true,true);
  write(g,'第二缩放轴词元参数比 · Axis 2: Chinchilla Ratio D/N',255,69,33,on(b,'second')*until(b,'low'),'left');
  write(g,'低比过参看隐式正则化 · Low D/N: Regularization',245,812,33,low*until(b,'high'),'left');
  write(g,'高比富数据看硬核优化力 · High D/N: Packing Power',1692,812,33,high,'right');
}

const ratios=[1,2,4,8];
// Final C4/EN losses read from lecture p.40, right. The vertical coordinate below is
// the order amongst these three matched optimizers. It has no sample-efficiency units.
const ranks=[
  {name:'Muon', color:P.purple, loss:[3.071,3.003,2.944,2.899]},
  {name:'NAdamW', color:P.green, loss:[3.100,3.015,2.954,2.907]},
  {name:'AdamW', color:P.cyan, loss:[3.111,3.025,2.958,2.913]},
];
export function ratiosHeld(g: Stage, b: Clock) {
  const a=on(b,'open'), fixed=on(b,'fixed'), read=on(b,'rank'), caution=on(b,'caution');
  const xs=[461,677,893,1109], B=690, top=253;
  g.line([216,B,1190,B],P.white,1.9,.70*a,true,true);
  write(g,'Final C4/EN Loss  ·  Lower ↑',215,150,34,a,'left');
  write(g,'520M',1190,150,38,on(b,'model'),'right');
  const colors=[P.blue,P.cyan,P.lightCyan];
  for(const [i,x] of xs.entries()){
    const show=on(b,['one','two','four','eight'][i],20);
    g.line([x,top,x,B-20],P.white,1.5,a*.35,false,true,true);
    g.line([x,B,x,B+9],P.white,1.6,a);
    write(g,ratios[i]+'×',x,735,30,show);
  }
  const plane=on(b,'open');
  axes(g,1362,199,1695,680,plane);
  // At this fixed N, C ≈ 6N²(D/N). The four experiments move on a ray, not up a constant-C line.
  g.line([1380,655,1674,277],P.gold,2.4,fixed,false,true,true);
  write(g,'D/N',1358,151,30,plane,'left');
  write(g,'C',1691,731,29,plane,'right',P.white,'formula');
  for(let i=0;i<4;i++){
    const x=1380+36*ratios[i],y=655-46.3*ratios[i];
    sample(g,x,y,i===3?P.gold:colors[i],on(b,['one','two','four','eight'][i],20),7);
  }
  const reach=mix(xs[0],xs[3],.26*span(b,'open','sweep')+.74*span(b,'one','steady'));
  const inspected=span(b,'all','flip'),probe=mix(xs[0],xs[3],inspected);
  const scan=on(b,'all')*until(b,'caution');
  g.line([probe,top+10,probe,B-13],P.gold,2.2,scan,false,true,true);
  for(const row of ranks){
    const pts=row.loss.map((loss,i):Point=>[xs[i], mix(295,595,(loss-ranks[0].loss[i])/(ranks[2].loss[i]-ranks[0].loss[i]))]);
    write(g,row.name,399,pts[0][1],31,a,'right');
    g.line([211,pts[0][1],237,pts[0][1]],row.color,4.6,a);
    through(g,pts,reach,row.color,a,6);
    for(const [i,p] of pts.entries()){
      const lit=on(b,['one','two','four','eight'][i],22);
      sample(g,...p,row.color,lit,8);
    }
    sample(g,...pointAt(pts,probe),row.color,scan,10);
  }
  const r=2**(3*inspected);
  sample(g,1380+36*r,655-46.3*r,P.gold,scan,9);
  const lastX=1380+36*8,lastY=655-46.3*8;
  g.line([lastX,lastY,lastX,mix(lastY,678,span(b,'ratio','shift'))],P.cyan,2,on(b,'ratio'),false,true,true);
  g.line([lastX,lastY,mix(lastX,1366,span(b,'shift','flagship')),lastY],P.gold,2,on(b,'shift'),false,true,true);
  const tested=on(b,'steady');
  write(g,'Ranking Held Roughly Consistent Here',216,207,27,tested,'left');
  const seal=on(b,'track');
  write(g,'Both axes',1695,151,31,seal,'right');
  check(g,1463,151,28,on(b,'ratio'),P.green);
  check(g,1603,731,28,on(b,'compute'),P.green);
  bracket(g,1150,295,mix(295,595,span(b,'caution','track')),P.gold,read*caution);
  write(g,'520M 参数横扫四档比 · 520M Across 1× to 8× D/N',215,85,31,on(b,'eight')*until(b,'steady'),'left');
  write(g,'本轮优化器排位未倒挂 · No Rank Reversal Here',215,812,33,tested*until(b,'track'),'left');
  write(g,'仍须双轴同时严密监控 · Always Track Both Axes',1694,804,33,seal,'right');
  credit(g,'Wen et al., 2025',on(b,'test'));
}
