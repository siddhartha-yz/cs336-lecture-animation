import {equation} from './equations';
import {Clock, Stage, P, anchor, axes, bead, circle, credit, curve, dot, ease, enter,
  fraction, ink, mix, motion, until, type Ink, type XY} from './drawing';
import {wikiFit, wikiHeld} from './observations';

// Equal units of log N and log D have the same physical pitch. A constant product is a 45° line.
const map={left:283,right:1043,top:224,bottom:714};
const width=map.right-map.left,height=map.bottom-map.top;
const xy=(x:number,y:number):XY=>[map.left+x,map.bottom-y];
// Dimensionless coordinates for the middle-regime construction. The stationary point below
// is solved from these very same terms, independent of the published data in the next shot.
const nScale=238,dScale=187,A=1.16,B=.96;
const terms=(x:number,y:number)=>A*Math.exp(-x/nScale)+B*Math.exp(-y/dScale);
const levels=[1.63,1.39,1.17,.98,.81,.66,.53,.42,.32,.25,.19,.145];
function iso(g:Stage,level:number,color:Ink,a:number,st=2.6,dash=false,extent=1) {
  const left=Math.max(0,-nScale*Math.log((level-B*Math.exp(-height/dScale))/A));
  const right=level>B?Math.min(width,-nScale*Math.log((level-B)/A)):width;
  if(!(right>left))return;
  curve(g,t=>{
    const x=mix(left,right,t),y=-dScale*Math.log((level-A*Math.exp(-x/nScale))/B);
    return xy(x,Math.min(height,Math.max(0,y)));
  },color,a,st,extent,dash);
}
function mapAxes(g:Stage,a=1) {
  axes(g,map,a);
  ink(g,'log D',map.left,177,31,a,'left');
  ink(g,'log N',map.right,759,31,a,'right');
}
function terrain(g:Stage,a=1,grow=1,dash=false) {
  for(const [i,l] of levels.entries()){
    const c=i<3?P.purple:i<6?P.blue:i<9?P.cyan:P.green;
    iso(g,l,c,a,2.9,dash,grow);
  }
}
const cornerBox:[number,number,number,number]=[map.left+5,map.bottom-272,509,268];
function cheapCorner(g:Stage,a:number) {g.rect(cornerBox,P.green,3,a,true);}

export function twoLimits(g:Stage,b:Clock) {
  mapAxes(g);
  const spec=enter(b,'equation'), d=enter(b,'dataLimit'),n=enter(b,'modelLimit');
  const keep=1-n;
  terrain(g,mix(.72,1,enter(b,'joint')),mix(.48,1,motion(b,'authors','joint')));
  const x=331, y=231,px=mix(65,width-4,motion(b,'modelLimit','pureD')),
    py=mix(52,height-5,motion(b,'dataLimit','pureN'));
  g.line([...xy(x,10),...xy(x,py)],P.gold,3.6,d*keep,true,true);
  bead(g,xy(x,py),P.gold,d*keep);
  g.line([...xy(10,y),...xy(px,y)],P.gold,3.6,n,true,true);
  bead(g,xy(px,y),P.gold,n);
  const inspect=enter(b,'inspect')*until(b,'dataLimit');
  g.line([...xy(x,y),...xy(x,y+125)],P.gold,2.4,inspect,true,true);
  g.line([...xy(x,y),...xy(x+125,y)],P.gold,2.4,inspect,true,true);
  cheapCorner(g,enter(b,'pureD'));
  const rx=1131;
  ink(g,'Rosenfeld',rx,206,35,enter(b,'authors'),'left');
  g.line([rx,248,1668,248],P.green,2.4,enter(b,'authors'),false,true);
  ink(g,'L(N,D) =',1102,342,36,spec,'left');
  ink(g,'E',1299,342,43,enter(b,'floor'));
  ink(g,'+',1342,342,31,enter(b,'modelTerm'));
  fraction(g,1434,344,'A','N','α',P.cyan,enter(b,'modelTerm')*mix(1,.18,n));
  ink(g,'+',1525,342,31,enter(b,'dataTerm'));
  fraction(g,1619,344,'B','D','β',P.green,enter(b,'dataTerm')*mix(1,.18,d*keep));
  const kap=enter(b,'other')*until(b,'dataLimit');
  ink(g,'Kaplan',rx,466,29,kap,'left');
  equation(g,'kaplan',rx,536,40,kap);
  const mapping=enter(b,'joint')*until(b,'equation');
  ink(g,'(N, D)   ↦   L',rx,347,53,mapping,'left');
  ink(g,'Model size',rx,491,29,mapping,'left',P.cyan);
  ink(g,'Dataset size',rx,614,29,mapping,'left',P.green);
  g.line([rx,535,rx+405*motion(b,'map','n'),535],P.cyan,4,mapping,false,true);
  g.line([rx,658,rx+405*motion(b,'n','d'),658],P.green,4,mapping,false,true);
  // Limit labels retire before the orthogonal experiment uses the same footprint.
  const first=d*until(b,'modelLimit');
  ink(g,'D → ∞',rx,472,44,first,'left',P.gold);
  equation(g,'dataVanish',rx,550,39,first,'left',P.green);
  equation(g,'onlyModel',rx,654,42,enter(b,'pureN')*until(b,'modelLimit'));
  ink(g,'N → ∞',rx,472,44,n,'left',P.gold);
  equation(g,'modelVanish',rx,550,39,n,'left',P.cyan);
  equation(g,'onlyData',rx,654,42,enter(b,'pureD'));
  // The empty gold slot retains the position of the vanishing term.
  g.rect([1559,259,120,170],P.gold,1.7,enter(b,'infinityD')*keep,true,true);
  g.rect([1374,259,120,170],P.gold,1.7,enter(b,'infinityN'),true,true);
  equation(g,'joint',238,125,33,enter(b,'joint')*until(b,'dataLimit'));
  anchor(g,b,'无限数据验容量项 · D → ∞ Tests N Term','dataLimit','modelLimit');
  anchor(g,b,'无限容量验数据项 · N → ∞ Tests D Term','modelLimit');
  credit(g,'Rosenfeld 2020 · Kaplan 2020',enter(b,'kaplan'));
}

// Original Fig. 6a experimental design. Fit green, extrapolated red, untrained sites open.
// On paper the abscissa is DATA (as printed); the black device resumes MODEL on the abscissa.
function design(g:Stage,print:boolean,a:number,held:number,fitInk=1) {
  for(let n=0;n<=6;n++)for(let d=0;d<=6;d++){
    const fit=n<=4&&d<=3, test=n>=5?d>=3:n===4&&d>=4;
    const p:XY=print?[350+d*77,618-n*52]:xy(31+n*114,28+d*71);
    if(fit)dot(g,...p,print?8:6.2,P.green,a*fitInk);
    else if(test){
      if(print)dot(g,...p,8,P.coral,a*held);
      else dot(g,...p,7,P.gold,a*ease((held-.21*((d-3)+(n-4))/4)/.74));
    }else if(print)circle(g,...p,6.5,P.axis,a,1.6);
  }
}
const parity={left:1140,right:1624,top:288,bottom:658};
function parityPlot(g:Stage,print:boolean,a:number,held:number,fit:number) {
  const c=print?P.bg:P.white,frame=print?P.bg:P.axis;
  axes(g,parity,a,frame);
  const pos=(v:number):number=>(v-3)/4;
  const pt=(x:number,y:number):XY=>[mix(1169,1592,pos(x)),mix(633,310,pos(y))];
  g.line([...pt(3,3),...pt(7,7)],print?P.blue:P.lightCyan,2.6,a,false,true,true);
  for(const tick of [3,5,7]){
    const [x,y]=pt(tick,tick);
    ink(g,String(tick),x,690,21,a,'center',c);
    ink(g,String(tick),1109,y,21,a,'right',c);
  }
  ink(g,'Estimated test loss',1140,243,27,a,'left',c);
  ink(g,'Measured test loss',print?1260:1380,print?732:741,26,a,'center',c);
  for(const [x,y] of wikiFit)dot(g,...pt(x,y),5.8,P.green,a*fit);
  wikiHeld.forEach(([x,y],i)=>{
    const t=ease((held-.42*i/(wikiHeld.length-1))/.58);
    const q=pt(x,y);
    // The residual stems preserve the measured mismatch to the identity line.
    if(!print)g.line([...pt(x,x),...q],P.gold,2,a*t,false,true);
    dot(g,...q,6,print?P.coral:P.gold,a*t);
  });
}
function paperFigure(g:Stage,b:Clock,a:number) {
  if(a<=0)return;
  g.paper([199,167,1510,624],a);
  ink(g,'Extrapolation on WikiText-103',268,202,31,a,'left',P.bg);
  g.rect([318,284,525,367],P.bg,1.4,a,true);
  const fit=enter(b,'fit'),quiet=1-.82*enter(b,'untouched');
  design(g,true,a,quiet,.66+.34*enter(b,'green'));
  g.rect([334,394,264,242],P.green,2,a*fit*(.60+.40*enter(b,'corner')),true);
  dot(g,897,391,7,P.green,a);
  ink(g,'Fit',923,391,23,a,'left',P.bg);
  dot(g,897,457,7,P.coral,a*quiet);
  ink(g,'Held out',923,457,23,a,'left',P.bg);
  for(const [i,t] of ['−6','−4','−2','0'].entries())ink(g,t,350+i*154,683,22,a,'center',P.bg);
  for(const [i,t] of ['−12','−8','−4','0'].entries())ink(g,t,290,618-i*104,22,a,'right',P.bg);
  ink(g,'log₂ model fraction',331,253,20,a,'left',P.bg);
  ink(g,'log₂ data fraction',577,731,25,a,'center',P.bg);
  parityPlot(g,true,a,1,1);
  credit(g,'Rosenfeld et al., 2020',a,1674,754,P.bg);
}
export function unseenCorner(g:Stage,b:Clock) {
  const old=until(b,'paper',20),newPlane=enter(b,'project',24);
  const paper=enter(b,'paper',24)*until(b,'project',20);
  mapAxes(g,old);terrain(g,old,mix(.78,1,motion(b,'opening','smooth')));cheapCorner(g,old);
  parityPlot(g,false,old,0,0);
  paperFigure(g,b,paper);
  mapAxes(g,newPlane);
  const predicted=.48*motion(b,'project','outside')+.52*motion(b,'outside','high'),held=motion(b,'held','losses');
  terrain(g,newPlane,mix(.11,1,predicted),true);design(g,false,newPlane,held);cheapCorner(g,newPlane);
  parityPlot(g,false,newPlane,held,1);
  ink(g,'Relative error',1137,790,23,enter(b,'actual'),'left');
  ink(g,'μ = 0.5%',1321,790,24,enter(b,'match'),'left',P.gold);
  ink(g,'σ = 1.689%',1640,790,24,enter(b,'trust',14),'right',P.gold);
  ink(g,'WikiText-103',1140,184,34,newPlane,'left');
  // Keep a source identifier on both materials after the archival slice opens.
  credit(g,'Rosenfeld et al., 2020',newPlane);
  anchor(g,b,'低成本角落拟合 · Cheap Fit Corner','opening','project');
  anchor(g,b,'高算力区留出外推 · Held-Out Extrapolation','project','match');
  anchor(g,b,'预测实测高度吻合 · Surface Matches Reality','match');
}

const budgets=[405,624,833];
function interval(sum:number):XY {return [Math.max(0,sum-height),Math.min(width,sum)];}
function tangent(sum:number) {
  return (sum/dScale+Math.log((A/nScale)/(B/dScale)))/(1/nScale+1/dScale);
}
export function minimizeBudget(g:Stage,b:Clock) {
  mapAxes(g);terrain(g,.76);
  const carry=until(b,'surface',56);
  design(g,false,carry,1);cheapCorner(g,carry);
  const fix=enter(b,'fix'),line=enter(b,'overlay'),read=enter(b,'read');
  const b2=motion(b,'rise','trace'),b3=motion(b,'trajectory','frontier');
  const sum=budgets[0]+(budgets[1]-budgets[0])*b2+(budgets[2]-budgets[1])*b3;
  const [l,r]=interval(sum),best=tangent(sum);
  const test=motion(b,'slide','kiss'),settle=motion(b,'kiss','touch');
  const x=mix(mix(l+.12*(r-l),r-.08*(r-l),test),best,settle);
  const y=sum-x,p=xy(x,y), optimum=xy(best,sum-best),lev=terms(best,sum-best);
  const draw=motion(b,'overlay','contours');
  g.line([...xy(l,sum-l),...xy(mix(l,r,draw),sum-mix(l,r,draw))],P.gold,3.8,line,false,true);
  iso(g,lev,P.lightCyan,enter(b,'lowest'),4.2);
  g.line([...optimum,optimum[0],map.bottom],P.gold,2.1,enter(b,'n'),false,true,true);
  g.line([map.left,optimum[1],...optimum],P.gold,2.1,enter(b,'d'),false,true,true);
  for(const [i,Bi] of budgets.entries()){
    const a=[enter(b,'repeat'),b2,b3][i],c=tangent(Bi);
    const [x0,x1]=interval(Bi);
    g.line([...xy(x0,Bi-x0),...xy(x1,Bi-x1)],P.gold,1.6,a*.46,false,true,true);
    dot(g,...xy(c,Bi-c),6,P.green,a);
  }
  const t=motion(b,'trace','frontier');
  curve(g,u=>{const v=mix(budgets[0],sum,u),c=tangent(v);return xy(c,v-c);},P.green,enter(b,'trace'),5,t);
  bead(g,p,P.gold,line);
  g.tex('\\log N + \\log D = \\log(C / 6)',1123,227,32,'formula',{a:fix,align:'left',color:P.white,write:enter(b,'fix',42)});
  // Independent loss readout uses the very same point on the constraint, not a decorative parabola.
  const f={left:1136,right:1675,top:354,bottom:695};
  axes(g,f);
  ink(g,'Loss along C',f.left,306,30,1,'left');
  ink(g,'log N',f.right,752,27,1,'right');
  const evalAt=(u:number):XY=>{
    const px=mix(l,r,u);
    return [mix(1156,1653,u),650-(terms(px,sum-px)-lev)*355];
  };
  curve(g,evalAt,P.cyan,mix(.55,1,fix),3.5);
  const u=(x-l)/(r-l);
  g.line([evalAt(u)[0],f.bottom,...evalAt(u)],P.gold,2,line,false,true,true);
  bead(g,evalAt(u),P.gold,line);
  equation(g,'coordinates',1129,802,32,read,'left',P.green);
  ink(g,'C₁  →  C₂  →  C₃',1676,802,29,enter(b,'repeat'),'right',P.gold);
  anchor(g,b,'等算力斜率负一线 · IsoFLOP Line (Slope −1)','fix','kiss');
  anchor(g,b,'切点锁定最低损失 · Tangent Minimum','kiss','trace');
  anchor(g,b,'串联最优缩放轨迹 · Optimal Trajectory','trace');
}
