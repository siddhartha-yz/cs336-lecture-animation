import {Clock, Stage, P, area, axes, bracket, cite, enter, glass, ink, line, mix,
  span, until, type Ink} from './canvas';

const x0=287,x1=1002,y0=304,drop=327;
export const slopeEdge = [[x0,y0],[x1,y0+.1*drop]] as const;

function triangle(g:Stage,left:number,right:number,y:number,dy:number,c:Ink,p:number,a:number) {
  if(p<=0||a<=0)return;
  const x=mix(left,right,p),h=dy*p;
  area(g,left,x,()=>y,t=>y+h*t,c,.82*a,Math.max(12,Math.abs(dy)));
  g.path([[left,y],[x,y],[x,y+h],[left,y]],P.white,1.4,a,true);
}

export function slopes(g:Stage,b:Clock) {
  const unfold=span(b,'open','ruler'),lx=mix(1348,x0,unfold),rx=mix(1634,x1,unfold);
  const y=mix(580,y0,unfold),scale=mix(124,drop,unfold);
  const open=enter(b,'open'),mt=enter(b,'mtRate'),speech=enter(b,'speechRate'),lm=enter(b,'lmRate');
  axes(g,mix(1330,223,unfold),mix(565,210,unfold),mix(1692,1060,unfold),mix(735,729,unfold));
  triangle(g,lx,rx,y,scale,P.gold,1,1);
  // Same log increment on both axes for all four rates. For the equal rounded
  // exponents the two shallow triangles coincide; alternating strips keep both visible.
  triangle(g,lx,rx,y,scale*.3,P.green,speech,speech);
  triangle(g,lx,rx,y,scale*.1,P.cyan,mt,mt);
  if(lm>0){
    for(let i=0;i<18;i+=2) {
      const f=i/18, end=Math.min((i+1)/18,lm);
      if(end>f)area(g,mix(lx,rx,f),mix(lx,rx,end),()=>y,t=>y+scale*.1*mix(f,end,t),P.magenta,.89*lm,4);
    }
    line(g,[lx,y],[mix(lx,rx,lm),y+scale*.1*lm],P.magenta,lm,2.2,true);
  }
  ink(g,'log (Error / Initial Error)',220,157,34,open);
  ink(g,'Data    D → 2D',1015,783,32,open,'right');
  bracket(g,lx,rx,659,P.white,enter(b,'ruler'));
  ink(g,'Δ log D = log 2',(lx+rx)/2,695,24,enter(b,'ruler'),'center');
  const compare=enter(b,'slow');
  g.path([[rx+20,y+scale*.1],[rx+34,y+scale*.1],[rx+34,y+scale],[rx+20,y+scale]],P.white,2.5,compare,true);
  const slotX=1134,endX=1698;
  const rows=[
    {label:'Mean / Regression',c:P.gold,word:'param',rate:'−1.0',value:1,beat:'param'},
    {label:'Machine Translation',c:P.cyan,word:'translation',rate:'≈ −0.1',value:.1,beat:'mtRate'},
    {label:'Speech',c:P.green,word:'speech',rate:'≈ −0.3',value:.3,beat:'speechRate'},
    {label:'Language Modeling',c:P.magenta,word:'language',rate:'≈ −0.1',value:.1,beat:'lmRate'},
  ];
  rows.forEach((row,i)=>{
    const h=244+123*i, a=enter(b,row.word),n=enter(b,row.beat);
    line(g,[slotX,h+47],[endX,h+47],P.axis,open,1.5);
    triangle(g,slotX,slotX+89,h-9,37*row.value,row.c,n,n);
    ink(g,row.label,slotX+116,h,29,a);
    ink(g,row.rate,endX,h,32,n,'right',row.c);
  });
  ink(g,'负一参数标尺 · Parametric −1.0 Ruler',slotX,151,31,open*until(b,'instead'),'left',P.white,'anchor');
  ink(g,'神经实测平缓斜率 · Neural −0.1 / −0.3',slotX,151,30,enter(b,'empirical'),'left',P.white,'anchor');
  ink(g,'同为幂律却慢得多 · Polynomial Yet Much Slower',endX,754,27,compare,'right',P.white,'anchor');
  cite(g,'Hestness 2017 · Kaplan 2020',enter(b,'hestness'));
}

// This measured ruler holds its position across the cut from the local estimator.
export function neuralRuler(g:Stage,a:number) {
  const left=1130;
  axes(g,left,347,1695,709,a);
  ink(g,'Measured Neural Slope',left,281,34,a);
  triangle(g,left+32,left+405,411,22.6,P.cyan,1,a);
  ink(g,'−0.1',left+30,508,47,a,'left',P.cyan);
}
export function dimensions(g:Stage,b:Clock) {
  const open=enter(b,'open'), rate=enter(b,'rate'), dim=enter(b,'dim');
  const first=span(b,'dim','slope'), second=span(b,'plug','ten');
  const d=1+first+8*second, live=until(b,'tricky',55);
  const left=229, y=243, bottom=735, slide=354;
  line(g,[slide,y],[slide,bottom],P.purple,open*live,4);
  ink(g,'Dimension d',left,198,34,open*live);
  const toY=(v:number)=>mix(bottom,y,(v-1)/9);
  for(const v of [1,2,10]) {
    const yy=toY(v);line(g,[slide-11,yy],[slide+13,yy],P.white,open*live,1.5);
    ink(g,String(v),slide-32,yy,23,open*live,'right');
  }
  const sy=toY(d);
  g.data([slide-12,sy-9,24,18],P.purple,.87*open*live);
  ink(g,'一般维数率 n⁻¹⁄ᵈ · Rate n⁻¹⁄ᵈ',left,144,32,rate*live,'left',P.white,'anchor');
  const x=449,w=431,h=226;
  axes(g,x,347,x+w,709,open*live);
  triangle(g,x+26,x+w-31,411,h/d,P.purple,open,live);
  ink(g,'Rate ≈ n⁻¹⁄ᵈ',x+20,299,39,dim*live);
  ink(g,'−1/d = −'+(1/d).toFixed(2),x+22,752,33,rate*live);
  neuralRuler(g,1);
  const bridge=enter(b,'picture')*live;
  line(g,[899,422],[1108,422],P.gold,bridge,2.6,true);
  for(const k of [899,1108])line(g,[k,410],[k,434],P.gold,bridge,2.4);
  ink(g,'十维平滑器类比 · 10D Smoother Analogy',1695,151,30,enter(b,'tenD')*until(b,'caution'),'right',P.white,'anchor');
  ink(g,'Mental Analogy ≠ Direct Measurement',1003,804,29,bridge,'center');
  const warn=enter(b,'caution');
  glass(g,[1173,560,497,122],P.purple,warn);
  ink(g,'Intrinsic Dimension Estimation',1421,596,26,warn,'center');
  ink(g,'Hard & Noisy',1421,648,28,warn,'center');
  ink(g,'内在维数估计存疑 · Intrinsic Dim Caution',1695,151,30,warn,'right',P.white,'anchor');
  cite(g,'Bahri et al., 2021',enter(b,'bahri'));
}
