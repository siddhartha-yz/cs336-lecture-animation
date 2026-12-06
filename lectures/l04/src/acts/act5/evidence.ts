import {P,type Scene,Stage,type Pt,beat,clamp,mix,txt,term,solid,line,path} from './ink';

// Dai et al. §4.4, Fig. 3 (arxiv.org/abs/2401.06066). Vector bar heights,
// normalized to the best: TQA [.6145,.8494,.9337,1], NQ [.5614,.7895,.8772,1].
// Rescale by the 5-shot EM maxima 16.6 and 5.7 in Table 1, to its 0.1% precision.
const tasks=[
  {name:'TriviaQA',em:[10.2,14.1,15.5,16.6]},
  {name:'Natural Questions',em:[3.2,4.5,5.0,5.7]},
];
const colors=[P.blue,P.lightCyan,P.green,P.gold],settings=['GShard','+ Shared','32 fine','64 fine'];
export const ablation:Scene=(g,b)=>{
  g.paper([173,103,1574,695]);
  term(g,'等算力消融','Iso-FLOP ablation',237,172,43,P.bg);
  txt(g,'5-shot exact match (%)',1684,178,32,P.bg,1,'right');
  const onset=[beat(b,'open',56,23),beat(b,'shared',38),beat(b,'half',38),beat(b,'quarter',38)];
  for(let p=0;p<2;p++){
    const x=282+p*739,base=655,k=18.8;
    txt(g,tasks[p].name,x+245,263,43,P.bg);
    line(g,x+50,base,x+562,base,P.bg,1.5);
    for(const t of [0,5,10,15]){
      const y=base-k*t;
      line(g,x+44,y,x+54,y,P.axis,1.6);
      txt(g,String(t),x+20,y,22,P.bg,1,'right','number');
    }
    for(let i=0;i<4;i++){
      const mid=x+119+122*i,score=tasks[p].em[i],h=score*k*onset[i];
      solid(g,mid-37,base-h,74,h,colors[i]);
      txt(g,score.toFixed(1),mid,base-h-26,32,P.bg,onset[i],'center','number');
      txt(g,settings[i],mid,base+40,23,P.bg,.36+.64*onset[i],'center','anchor');
    }
    const measure=beat(b,p?'nq':'trivia',35),read=beat(b,'lead',27);
    const bx=x+568,hi=base-tasks[p].em[3]*k,lo=base-tasks[p].em[0]*k;
    path(g,[[bx-12,hi],[bx,hi],[bx,mix(hi,lo,measure)],[bx-12,mix(hi,lo,measure)]],P.bg,1.6,measure);
    txt(g,'+'+(tasks[p].em[3]-tasks[p].em[0]).toFixed(1)+' pp',bx+22,(lo+hi)/2,24,P.bg,read,'left');
  }
  txt(g,'Shared + routed:   0 + 16   →   1 + 15   →   1 + 31   →   1 + 63',257,752,25,P.bg,beat(b,'base',34),'left');
  txt(g,'Dai et al., 2024',1692,752,20,P.bg,1,'right','source');
};

// Muennighoff et al. §4.1.2–3 (arxiv.org/abs/2409.02060). C4 validation
// loss, sampled from the vector paths in Figs. 5–6 at these training-token counts
// (billions). Both plots use identical axes. The sharing ablation is 32/top-4.
const tokens=[10,16,22,28,34,40,46,52,58,64,70,76,82,88,94,100,106,112,118,125];
const gran=[
  [3.366,3.158,3.067,3.010,2.970,2.936,2.911,2.892,2.870,2.854,2.838,2.824,2.813,2.799,2.788,2.779,2.770,2.765,2.758,2.753],
  [3.355,3.129,3.028,2.965,2.922,2.885,2.860,2.838,2.817,2.802,2.786,2.771,2.760,2.745,2.736,2.727,2.718,2.711,2.706,2.701],
];
const sharing=[
  [3.343,3.119,3.026,2.966,2.926,2.889,2.865,2.845,2.825,2.809,2.792,2.778,2.768,2.755,2.745,2.735,2.727,2.720,2.715,2.710],
  [3.346,3.130,3.036,2.977,2.937,2.902,2.879,2.857,2.836,2.823,2.810,2.795,2.785,2.768,2.758,2.749,2.740,2.732,2.729,2.723],
];
function lossPlot(g:Stage,x:number,series:number[][],names:string[],col:string,trace:number,a:number){
  const x0=x+58,y0=568,w=540,h=246,low=2.65,high=3.4;
  const Y=(loss:number)=>y0-(loss-low)/(high-low)*h;
  path(g,[[x0,Y(high)],[x0,y0],[x0+w,y0]],P.axis,2,a);
  for(const n of [2.7,3,3.3]){
    const y=Y(n);line(g,x0-7,y,x0,y,P.axis,2,a);
    txt(g,n.toFixed(1),x0-25,y,22,P.white,a,'right','number');
  }
  txt(g,'10B',x0,y0+33,22,P.white,a);
  txt(g,'125B',x0+w,y0+33,22,P.white,a);
  txt(g,'Tokens',x0+w/2,y0+33,26,P.white,a);
  for(let j=0;j<2;j++){
    const ink=j?col:P.white;
    const u=clamp(trace)*(series[j].length-1);
    const dots:Pt[]=series[j].slice(0,Math.floor(u)+1).map((v,i)=>[x0+w*(tokens[i]-10)/115,Y(v)]);
    const last=Math.floor(u);
    if(last+1<tokens.length){
      const t=u-last;dots.push([x0+w*(mix(tokens[last],tokens[last+1],t)-10)/115,Y(mix(series[j][last],series[j][last+1],t))]);
    }
    path(g,dots,ink,j?3.5:2.5,a);
    const [px,py]=dots[dots.length-1];g.dot(px,py,j?4:3,ink,a,true);
    // Legends sit above the plot, outside the entire path envelope.
    const lx=x0+4+j*259;
    line(g,lx,278,lx+25,278,ink,3,a);
    txt(g,names[j],lx+46,278,24,ink,a,'left','anchor');
  }
}
export const crosscheck:Scene=(g,b)=>{
  const fine=beat(b,'fine',38),agree=beat(b,'agree',112);
  const share=beat(b,'share',38),compare=beat(b,'compare',80);
  const right=.22+.78*share;
  term(g,'细粒度切分','Fine-grained experts',188,150,39,P.white);
  term(g,'共享专家','Shared expert',1006,150,39,P.white,right);
  txt(g,'OLMoE  /  C4 loss',190,211,30,P.lightCyan,.38+.62*compare,'left');
  txt(g,'OLMoE  /  C4 loss',1008,211,30,P.lightCyan,right,'left');
  lossPlot(g,202,gran,['8 / Top-1','64 / Top-8'],P.green,mix(.18,1,agree),.55+.45*fine);
  lossPlot(g,1020,sharing,['32 / Top-4','1 + Top-3 of 31'],P.lightCyan,beat(b,'share',124),right);
  // Same ablation ladder as the paper inset, this time each change isolated.
  for(let p=0;p<2;p++){
    const x=p?1020:202,a=p?right:1;
    txt(g,'DeepSeekMoE  /  TriviaQA EM',x,693,28,P.white,a,'left');
    txt(g,p?'10.2 → 14.1%':'14.1 → 16.6%',x,764,49,p?P.lightCyan:P.green,a,'left');
    // Draw a common 0–18% scale with both measured endpoints, not a trend fit.
    const em=p?[10.2,14.1]:[14.1,16.6],base=x+338;
    const at=(v:number)=>base+v*13;
    line(g,at(0),760,at(18),760,P.axis,1.5,a);
    line(g,at(em[0]),760,at(em[1]),760,p?P.lightCyan:P.green,5,a);
    g.dot(at(em[0]),760,6,P.white,a,true);
    g.dot(at(em[1]),760,8,p?P.lightCyan:P.green,a,true);
  }
  const v=beat(b,'loss',26);
  path(g,[[800,750],[812,762],[839,734]],P.green,5,v);
};
