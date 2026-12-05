import {Clock, Stage, P, curve, ease, enter, inscription, mix, pinScale, point,
  span, type, until, type XY} from './geometry';

export function experiment(g:Stage,b:Clock) {
  const a=enter(b,'open'),widen=span(b,'widen','still'),locked=enter(b,'keep');
  const xRuler=221,yRate=266,centers=[466,920,1446];
  pinScale(g,xRuler,194,703,P.gold,a);
  g.line([xRuler,yRate,1690,yRate],P.gold,2+1.7*locked,a,false,true);
  type(g,'η₀',xRuler+29,207,38,a,P.gold,'left');
  type(g,'Stationary Optimal Base LR',1669,202,34,locked,P.gold,'right');
  const derivation=enter(b,'math')*until(b,'warning');
  type(g,'μP',920,188,58,derivation);
  const versions=enter(b,'papers')*until(b,'suppose');
  type(g,'Papers',571,191,32,versions);
  type(g,'Open implementations',1347,191,32,versions);
  const questions=['Init Std   σ(p, q)','Layer LR   η(p, q)','Residual Scale'];
  const target=[1,2,4],labels=['w','2w','4w'];
  for(const [i,cx] of centers.entries()){
    const k=mix(1,target[i],widen),w=102*k,top=342,bottom=607;
    point(g,cx,yRate,8,P.gold,a);
    g.line([cx,yRate+14,cx,top-12],P.gold,2,a,false,true,true);
    g.glass([cx-w/2-13,top,w+26,bottom-top],P.blue,a);
    for(let layer=0;layer<4;layer++){
      const yy=top+21+layer*63,pitch=w/(3*k),n=3*target[i];
      // Each new channel opens inside the live width, without jumping a layer boundary.
      for(let j=0;j<n;j++){
        const share=ease(3*k-j),xx=cx-w/2+j*pitch;
        g.data([xx,yy,(pitch-5)*share,35],layer===1?P.lightCyan:P.blue,.86*share*a);
      }
      const reading=span(b,'math','mu')*3,variants=span(b,'papers','details');
      const glow=1-Math.min(1,Math.abs(layer-(reading+variants*(i-1)))/.86);
      g.line([cx-w/2,yy+43,cx+w/2,yy+43],P.gold,2,
        a*glow*(derivation+versions),false,true);
    }
    type(g,labels[i],cx,658,42,i===0?a:a*enter(b,'widen'));
    const slot=enter(b,['init','lr','residual'][i],35);
    const x=cx-185;
    g.rect([x,717,370,72],P.blue,1.7,a*(1-slot),true,true);
    g.glass([x,717,370,72],P.gold,slot);
    type(g,'?',cx,753,34,a*until(b,['init','lr','residual'][i],19));
    type(g,questions[i],cx,753,31,slot);
  }
  inscription(g,b,['open','suppose','derive'],[
    '进入 μP 数学推导篇章 · Mathematical Core of μP',
    '网络加宽基础学习率不动 · Stationary η₀ Across Width',
    '联动调节初始化与层步长 · Rescale Init, LR & Residual']);
}

// Dey et al., Cerebras-GPT (2023), Tables 3 and 8. Pile test xent in nats/token;
// the 40M proxy is a tuning site, so it has no loss ordinate in these series.
const series=[
  {m:111,f:2.6e18,sp:2.608,mu:2.588},{m:256,f:1.3e19,sp:2.349,mu:2.359},
  {m:590,f:6.1e19,sp:2.181,mu:2.155},{m:1300,f:2.8e20,sp:1.997,mu:1.984},
  {m:2700,f:1.1e21,sp:1.834,mu:1.846},{m:6700,f:6.3e21,sp:1.704},
  {m:13000,f:2.3e22,sp:1.572},
];
const xpos=(m:number)=>347+812*Math.log(m/111)/Math.log(13000/111);
const ypos=(loss:number)=>643-332*Math.log(loss/1.55)/Math.log(2.65/1.55);
const law=(flops:number)=>(flops/5.984e22)**(-.0737)+.5066;
function fitted(t:number):XY {
  const m=111*(13000/111)**t;
  let i=0;
  while(i<series.length-2 && m>series[i+1].m)i++;
  const lo=series[i],hi=series[i+1],u=Math.log(m/lo.m)/Math.log(hi.m/lo.m);
  return [xpos(m),ypos(law(lo.f*(hi.f/lo.f)**u))];
}

export function cerebras(g:Stage,b:Clock) {
  const a=enter(b,'open'),sp=span(b,'standard','large'),mu=span(b,'transfer','limit');
  const wobble=enter(b,'wobble',63),tight=enter(b,'trace',66);
  const left=308,right=1199,baseY=669;
  g.line([left,baseY,right,baseY],P.white,2,a,true,true);
  g.line([left,baseY,left,247],P.white,2,a,true,true);
  type(g,'Pile test loss  ·  nats/token',left,188,30,a,P.white,'left');
  type(g,'Parameters',right,758,27,a,P.white,'right');
  [1.6,1.9,2.2,2.6].forEach(loss=>{
    const y=ypos(loss);
    g.line([left-9,y,left,y],P.white,1.6,a);
    type(g,loss.toFixed(1),left-31,y,25,a,P.white,'right');
  });
  for(const [m,label] of [[111,'111M'],[590,'590M'],[2700,'2.7B'],[13000,'13B']] as const){
    const x=xpos(m);
    g.line([x,baseY,x,baseY+10],P.white,1.7,a);
    type(g,label,x,714,25,a);
  }
  const initial=enter(b,'empirical',65);
  curve(g,fitted,P.gold,initial*.43,1.6,1,true);
  const frontier=mix(.13,1,span(b,'train','large'));
  curve(g,fitted,P.gold,a,2.6,frontier,true);
  const mpReach=Math.log(2700/111)/Math.log(13000/111);
  curve(g,t=>{
    const [x,y]=fitted(t*mpReach);
    // The dashed base fit is the paper's Eq. 1. The second line is the
    // published mean μP residual (−0.43%) and ends at the last μP run.
    return [x,y-332*Math.log(1-.0043)/Math.log(2.65/1.55)];
  },P.blue,mu,2.6,mu);
  for(const [i,d] of series.entries()){
    const x=xpos(d.m),pred=ypos(law(d.f)),fall=ease((sp-i*.12)/.27);
    const y=ypos(d.sp);
    const overview=.50*initial+.50*fall;
    g.path([[x,y-9],[x+9,y],[x,y+9],[x-9,y],[x,y-9]],P.coral,3,overview,true);
    g.line([x,pred,x,y],P.coral,2.5,fall*wobble);
    if(d.mu!==undefined)point(g,x,ypos(d.mu),5.8,P.blue,ease((mu-i*.16)/.32));
  }
  const proxy=enter(b,'proxy'),transfer=span(b,'transfer','limit');
  type(g,'40M proxy',362,806,27,proxy,P.blue,'left');
  const stop=xpos(2700),xx=mix(xpos(111),stop,transfer);
  g.path([[xpos(111),754],[xpos(111),772],[xx,772],[xx,754]],P.blue,2.4,proxy,true);
  // Percent standard deviations of residuals in §3.3, on one common linear scale.
  // The magnifier reads the two-sided span at the same x scale for both series.
  const l=1289,r=1692,mid=1490;
  g.rect([l,234,r-l,467],P.lightCyan,1.6,a,true);
  type(g,'Residual SD',mid,285,33,a);
  const spreads=[.66,.04],labels=['SP','μP'],colors=[P.coral,P.blue];
  for(let j=0;j<2;j++){
    const cy=423+j*160,lit=j?tight:wobble,hh=202*spreads[j]*lit;
    g.line([l+35,cy,r-35,cy],P.white,1.4,a,false,true);
    for(let tick=-3;tick<=3;tick++)g.line([mid+tick*50,cy-7,mid+tick*50,cy+7],P.white,1.4,a);
    g.data([mid-hh,cy-9,2*hh,18],colors[j],.86*lit);
    type(g,labels[j],l+39,cy-50,31,enter(b,j?'transferSeries':'empirical'),P.white,'left');
    type(g,spreads[j].toFixed(2)+'%',r-39,cy-50,31,lit,P.white,'right');
  }
  inscription(g,b,['open','proxy','wobble'],[
    'Cerebras-GPT 双系列实测 · Standard vs μP Series',
    '40M 代理直迁 2.7B · 40M Proxy → 2.7B Transfer',
    'μP 测点紧贴幂律预测线 · Much Tighter Scaling Fit']);
  type(g,'Dey et al., 2023 · Cerebras-GPT',1685,836,20,enter(b,'study'),P.white,'right','source');
}
