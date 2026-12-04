import {axes, bracket, Clock, credit, ease, mix, on, P, pointAt, sample, span,
  Stage, through, until, write, type Ink, type Point} from './chalk';

// Equal-loss samples from Jordan's 8×H100 wall-clock plot, reproduced on lecture p.38.
// A common slice of both traces supplies the finish line and BOTH lengths on the time gauge.
const losses = [4.06,4,3.93,3.86,3.8,3.74,3.68,3.62,3.58,3.54,3.50,3.48,3.46,3.44,3.42,3.4,3.38,3.36,3.34];
const timesAdam = [1.412,1.622,1.870,2.176,2.576,3.149,3.740,4.637,5.496,6.756,8.092,8.740,9.065,9.561,9.771,10.153,10.668,11.05,11.794];
const timesMuon = [.802,.916,1.069,1.298,1.527,1.870,2.328,2.920,3.492,4.141,5.057,5.706,6.336,7.176,8.073,8.836,9.275,9.714,10.172];
export const raceAtEqualLoss = [timesAdam,timesMuon].map(times =>
  losses.slice(0,11).map((loss,j):Point=>[times[j],loss]));
export function speedrun(g: Stage, b: Clock) {
  const a = on(b,'open'), chart = on(b,'pretrain'), nano = on(b,'nano'), run = on(b,'race');
  const left = 215, right = 1128, base = 689;
  const tx = (time: number) => 227 + time*85, ly = (loss: number) => 225+(4.06-loss)*648;
  const finish = 10, goal = ly(losses[finish]);
  axes(g,left,183,right,base,a);
  write(g,'Validation Loss',left,143,31,a,'left');
  write(g,'Wall-Clock Time',right,742,33,on(b,'clock'),'right');
  for (let i=1;i<=9;i++) g.line([tx(i),base,tx(i),base+9],P.white,1.5,.60*a);
  for (let i=0;i<=6;i++) g.line([left-8,230+i*65,left,230+i*65],P.white,1.4,.6*a);
  const setup = a*until(b,'nano');
  write(g,'Optimizer Scaling',right,144,38,setup,'right');
  write(g,'Keller Jordan',1206,154,33,on(b,'jordan'),'left');
  write(g,'nanoGPT 小模型速通赛 · nanoGPT Speedrun',left,83,35,nano*until(b,'crush'),'left');
  const horizon = 2.6 + .75*span(b,'open','scale') + .55*span(b,'scale','muon') + .65*span(b,'story','bench')
    + .38*span(b,'tiny','loss') + 5.10*span(b,'purple','margin');
  const goalInk = on(b,'target',16);
  g.line([left+16,goal,1094,goal],P.gold,2.3,goalInk,false,true,true);
  write(g,'Target Loss',1100,goal-36,25,goalInk,'right');
  const start = 1208, gaugeEnd = 1710, scale = (gaugeEnd-start)/9.6;
  for (const [i,series] of [timesAdam,timesMuon].entries()) {
    const color = i ? P.purple : P.cyan, name = i ? 'Muon' : 'Adam';
    const born = i ? on(b,'muon') : chart;
    const active = i ? run : on(b,'adam');
    const path = losses.map((loss,j):Point => [tx(series[j]),ly(loss)]);
    const time = Math.min(horizon,series[finish]), x = tx(time);
    // The lead can be inspected at the very same loss, before the full comparison is named.
    through(g,path,x,color,born,4.6);
    const tip = pointAt(path,x);
    sample(g,...tip,color,born,7.5);
    const y = 340 + i*146;
    g.line([start,y+15,gaugeEnd,y+15],color,2,a*.80,false,true);
    for(let k=0;k<=8;k++)g.line([start+k*scale,y+15,start+k*scale,y+23],color,1.4,a*.6);
    write(g,name,start,y-47,33,i?on(b,'muon'):on(b,'adam'),'left');
    const w = time*scale;
    g.data([start,y-9,w,23],color,.88*born);
    g.line([start+w,y-17,start+w,y+18],P.white,2.8,active);
    g.line([x,goal+14,x,base-7],color,2,goalInk*ease((horizon-series[finish]+.01)/.2),false,false,true);
  }
  const x1=start+timesMuon[finish]*scale, x2=start+timesAdam[finish]*scale;
  const margin = on(b,'margin');
  g.path([[x1,546],[x1,563],[x2,563],[x2,546]],P.gold,3,margin,true);
  write(g,'Time to Target',start,239,32,on(b,'clock'),'left');
  write(g,'Muon 紫线大幅领先 Adam · Muon Crushes Adam Early',left,805,32,on(b,'crush')*until(b,'question'),'left');
  const q=on(b,'question'), survive=on(b,'survive');
  g.glass([1196,590,516,132],P.purple,q);
  write(g,'Tiny Model Win',1222,622,25,q,'left');
  write(g,'Survives at Scale?',1222,680,33,survive,'left');
  const expand=span(b,'survive','huge'), side=mix(17,40,expand);
  g.data([1504,649,14,14],P.purple,.87*q);
  g.line([1540,656,1561,656],P.white,1.9,survive,true);
  g.rect([1602-side/2,656-side/2,side,side],P.purple,2,survive,true,true);
  write(g,'?',1660,662,62,q,'center',P.gold);
  write(g,'放大规模红利还在吗 · Does Gain Survive Scale?',1710,795,34,q,'right');
  credit(g,'Jordan et al., 2024 · nanoGPT',on(b,'jordan'));
}

// Physical intercepts in the left-hand C4/EN plot on p.39. Stop both curves at the same loss.
const weakLR: Point[] = [[3250,4],[4000,3.885],[5000,3.785],[6000,3.712],[7000,3.660],[8000,3.621],[9000,3.599],[10000,3.590]];
const tunedLR: Point[] = [[2240,4],[3000,3.834],[4000,3.640],[4450,3.590]];
export function baseline(g: Stage, b: Clock) {
  const a=on(b,'open'), audit=on(b,'audit'), model=on(b,'model'), first=on(b,'weak'), second=on(b,'tuned');
  const y=701, barX=[428,726], bw=133, height=428;
  axes(g,225,177,984,y,a);
  write(g,'Steps to Target',225,132,35,a,'left');
  write(g,'AdamW',972,145,40,on(b,'adam'),'right');
  // Outlined columns are identical measuring wells. The gold jaw follows the retracting column.
  for(const [i,x] of barX.entries()){
    g.rect([x,y-height,bw,height],i?P.green:P.cyan,1.8,.6*a,true,true);
    for(let k=1;k<8;k++)g.line([x-13,y-height*k/8,x-4,y-height*k/8],P.white,1.6,.65*a);
  }
  const extent=span(b,'dec','paper'), auditSpan=.20+.80*extent;
  const rightAxis=on(b,'open');
  axes(g,1104,223,1708,650,rightAxis);
  write(g,'C4/EN Loss',1104,167,32,audit,'left');
  write(g,'Training Steps',1708,704,28,rightAxis,'right');
  const map=(s:Point):Point=>[1116+(s[0]-2000)*.071,255+(4-s[1])*868];
  const weak=weakLR.map(map), tuned=tunedLR.map(map);
  const refY=map([0,3.59])[1];
  through(g,weak,mix(weak[0][0],weak.at(-1)![0],auditSpan),P.cyan,a,3.8);
  through(g,tuned,mix(tuned[0][0],tuned.at(-1)![0],auditSpan),P.green,audit,3.8);
  const loss=on(b,'target');
  g.line([1108,refY,1697,refY],P.gold,2,loss,false,true,true);
  for(const [i,list] of [weak,tuned].entries()){
    const p=list.at(-1)!;
    sample(g,...p,i?P.green:P.cyan,i?second:first,7);
    g.line([p[0],p[1]+9,p[0],647],i?P.green:P.cyan,2,i?second:first,false,false,true);
  }
  const growing=on(b,'weak',60), cut=span(b,'cuts','half');
  // The recurring vertical ruler is logarithmic in η. Its two stops are the actual AdamW trials.
  const ruler=on(b,'tune'), bottom=622, top=337, rulerX=308;
  g.line([rulerX,bottom,rulerX,top],P.gold,2,ruler,false,true);
  for(const eta of [.0006,.0008,.001,.002,.004,.006,.008]){
    const yy=mix(bottom,top,Math.log(eta/.0006)/Math.log(.008/.0006));
    g.line([rulerX-8,yy,rulerX+9,yy],P.gold,1.7,ruler);
  }
  const knob=mix(bottom,top,span(b,'weak','tuned'));
  sample(g,rulerX,knob,P.gold,first,6.5);
  write(g,'η',rulerX,282,33,on(b,'rate'),'center',P.white,'formula');
  const counted=mix(weakLR[0][0]/10000,1,auditSpan);
  const h1=height*counted, h2=height*mix(1,4450/10000,cut);
  g.data([barX[0],y-h1,bw,h1],P.cyan,.88*a);
  g.line([barX[0]-15,y-h1,barX[0]+bw+15,y-h1],P.white,2.3,growing);
  // The right well starts at the comparator's height before releasing to its measured endpoint.
  g.data([barX[1],y-h2,bw,h2],P.green,.88*second);
  write(g,'LR = 6e-4',barX[0]+bw/2,748,32,first);
  write(g,'LR = 8e-3',barX[1]+bw/2,748,32,second);
  bracket(g,916,y-height,y-h2,P.gold,on(b,'cuts'));
  write(g,'≈2×',921,215,48,on(b,'twice'),'right',P.gold,'number');
  write(g,'Baseline Tuning Alone',274,215,28,on(b,'half'),'left');
  write(g,'Fantastic Pretraining Optimizers',1098,95,32,on(b,'paper')*until(b,'model'),'left');
  write(g,'130M',1104,95,33,model,'left');
  write(g,'C4/EN',1234,95,33,on(b,'corpus'),'left');
  write(g,'130M 参数 C4 基准 · 130M C4 Benchmark',225,75,33,on(b,'corpus')*until(b,'half'),'left');
  write(g,'精调基线步数几近腰斩 · 6e-4 vs 8e-3: ~2× Swing',225,808,32,on(b,'half')*until(b,'baseline'),'left');
  write(g,'弱基线制造虚假大胜 · Untuned Baseline Misleads',1707,788,33,on(b,'baseline'),'right');
  const misleading=on(b,'challenger');
  g.path([[barX[0]+bw+20,y-height],[barX[0]+bw+43,y-height],
    [barX[0]+bw+43,y-h2],[barX[0]+bw+20,y-h2]],P.gold,2.4,misleading,true);
  credit(g,'Wen et al., 2025',on(b,'wen'));
}

const lionDecay: Point[] = [[0,3.374],[.1,3.356],[.2,3.344],[.3,3.3375],[.4,3.3344],
  [.5,3.3333],[.6,3.3292],[.7,3.3305],[.8,3.3316],[.9,3.3315],[1,3.335]];
const adamDecay: Point[] = [[0,3.359],[.1,3.3216],[.2,3.3355]];
export function decay(g: Stage, b: Clock) {
  const a=on(b,'open'), both=on(b,'both'), lion=on(b,'lion'), shared=on(b,'shared',62);
  const independent=on(b,'independent',80), tied=shared*(1-independent);
  const L=745,R=1694,T=185,B=697;
  const px=(v:number)=>L+33+(R-L-62)*v, py=(v:number)=>B-23-(v-3.318)*8080;
  axes(g,L,T,R,B,a);
  write(g,'C4/EN Loss',L,136,32,a,'left');
  write(g,'Weight Decay λ',R,756,31,a,'right');
  g.line([213,212,619,212],P.white,1.8,.72*a,false,true);
  write(g,'Decoupled Decay',213,154,35,a,'left');
  const sweep=.34*span(b,'study','copy')+.66*span(b,'look','both');
  const lambda=mix(.6,.1,tied);
  for(const [i,series] of [adamDecay,lionDecay].entries()){
    const color:Ink=i?P.orange:P.cyan;
    const sampleX=i?lambda:.1, y=333+i*170;
    const show=a*mix(.82,1,i?lion:both);
    write(g,i?'Lion':'AdamW',215,y-53,34,a,'left');
    g.line([218,y,616,y],color,2.6,a,false,true);
    for(let k=0;k<=10;k++)g.line([218+k*39.8,y+7,218+k*39.8,y+16],color,1.5,a*.75);
    const knob=218+398*sampleX;
    g.data([knob-6,y-15,12,30],color,.88*show);
    const trace=series.map(([v,w]):Point=>[px(v),py(w)]);
    through(g,trace,mix(trace[0][0],trace.at(-1)![0],.16+.84*sweep),color,show,4.7);
    const marker=pointAt(trace,px(sampleX));
    sample(g,...marker,color,i?lion:both,8);
    if(i===0)g.line([px(.1),py(3.3216)+12,px(.1),B-2],P.cyan,1.8,both,false,false,true);
  }
  write(g,'λ ≈ 0.6',616,559,32,on(b,'six')*(1-tied),'right',P.white,'number');
  write(g,'0.6',px(.6),742,27,on(b,'six'));
  const yL=py(pointAt(lionDecay,lambda)[1]);
  g.line([px(lambda),yL+12,px(lambda),B-3],P.orange,2,lion,false,false,true);
  const compare=on(b,'six')*until(b,'shared');
  const compareX=px(mix(.6,.1,span(b,'six','shared')));
  g.line([px(.6),B-16,compareX,B-16],P.gold,2.3,compare,true);
  // The common lock moves the Lion pointer onto AdamW's optimum, inside both measured domains.
  g.line([px(.1),T+41,px(.1),B-4],P.coral,2.8,tied,false,true,true);
  const lockX=px(.1);
  g.path([[lockX-12,T+12],[lockX-12,T-1],[lockX-6,T-9],[lockX+6,T-9],[lockX+12,T-1],[lockX+12,T+12]],P.coral,3,tied);
  g.data([lockX-18,T+12,36,24],P.coral,.88*tied);
  g.glass([204,600,474,72],P.coral,tied);
  write(g,'Unfair Shared Hyperparameter',441,636,26,tied);
  write(g,'权重衰减不可直接照搬 · Decay Not Interchangeable',L,80,32,on(b,'trap')*until(b,'optimum'),'left');
  write(g,'Lion 最优衰减接近 0.6 · Lion Sweet Spot ≈ 0.6',R,813,32,on(b,'six')*until(b,'fair'),'right');
  write(g,'每位选手须独立调优 · Tune Each Optimizer Independently',210,813,31,on(b,'fair'),'left');
  bracket(g,px(.1)+25,py(3.356),py(3.3292),P.coral,until(b,'independent')*on(b,'penalty'));
  credit(g,'Wen et al., 2025',on(b,'study'));
}
