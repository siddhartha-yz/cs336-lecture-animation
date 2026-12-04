import {Clock, Stage, P, axes, bracket, cite, enter, ink, line, mix, ring, span,
  stroke, until, type Point} from './canvas';
import {dataset} from './measurements';
import {paperX,paperY,publishedPanel} from './paper-panel';

const middle=(t:number):Point=>[mix(278,1615,t),305+355/(1+Math.exp(-9.5*(t-.5)))];
const windowBox:[number,number,number,number]=[765,371,362,217];

export function regimes(g:Stage,b:Clock) {
  const open=enter(b,'open'), zoom=span(b,'curve','span'), frame=enter(b,'straight');
  const l=mix(1141,220,zoom), r=mix(1698,1690,zoom), top=mix(391,204,zoom), base=mix(727,742,zoom);
  axes(g,l,top,r,base);
  ink(g,'log Test Error',l,152,35,open);
  ink(g,'log Dataset Size',r,798,31,open,'right');
  const ceiling=enter(b,'left'), floor=enter(b,'right'), fixed=enter(b,'fixed');
  line(g,[250,302],[1656,302],P.coral,ceiling,2.8,true);
  line(g,[250,665],[1656,665],P.green,floor,2.8,true);
  ink(g,'随机猜测上平台 · Random Guessing',266,245,31,ceiling,'left',P.white,'anchor');
  ink(g,'不可约熵底线 · Irreducible Entropy Floor',1658,702,28,floor,'right',P.white,'anchor');
  line(g,[1127,551],[1656,551],P.purple,fixed,2.4,true);
  ink(g,'Fixed-Class Capacity Ceiling',1656,512,28,fixed,'right');
  const end=.18*span(b,'curve','span')+.11*span(b,'left','guess')+.71*span(b,'guess','floor');
  stroke(g,middle,P.cyan,.18*open*until(b,'floor'),0,1,2.1);
  for(const [a,z,outer] of [[0,.36,1],[.36,.64,0],[.64,1,1]]) {
    stroke(g,middle,P.cyan,open*mix(1,outer?.22:1,frame),a,Math.min(z,end),5);
  }
  const loc=Math.min(end,.13+.74*span(b,'left','floor')-.37*span(b,'between','middle'));
  ring(g,...middle(loc),14,P.gold,open*enter(b,'left')*until(b,'middle'),2.6);
  g.rect(windowBox,P.gold,2.8,frame,true);
  ink(g,'中段幂律直降带 · Middle Power-Law Stretch',954,176,28,frame,'center',P.white,'anchor');
}

// Open the published panel once. The adjacent loupe uses the same pair of
// observations in magnified log coordinates. No interpolated point is added.
function paperPanel(g:Stage,b:Clock,a:number) {
  if(a<=0)return;
  g.paper([209,158,1500,603],a);
  publishedPanel(g,a);
  const focus=a*enter(b,'points');
  g.rect([paperX(255),paperY(171),.90*220,.90*164],P.gold,3,focus,true);
  const x=1024, l=x+31, r=1611, high=351,low=508;
  ink(g,'Dataset Size  (tokens)',x,242,39,a,'left',P.bg);
  ink(g,'Test Loss',x,302,26,a,'left',P.bg);
  const expand=span(b,'take','points'), dataInk=a*enter(b,'take');
  // The actual log ordinates set both heights. The difference in log D is log 2.
  const y=(v:number)=>mix(low,high,Math.log(v/dataset[4][1])/Math.log(dataset[2][1]/dataset[4][1]));
  for(let i=2;i<=4;i++){
    const u=Math.log(dataset[i][0]/dataset[2][0])/Math.log(dataset[4][0]/dataset[2][0]);
    const cx=mix(l,r,u),cy=y(dataset[i][1]);
    const visibility=dataInk*Math.min(1,Math.max(0,(expand-u+.13)/.13));
    g.dot(cx,cy,7,P.blue,visibility,true);ring(g,cx,cy,7,P.bg,visibility,1.3);
    if(i<4){
      const n=Math.log(dataset[i+1][0]/dataset[2][0])/Math.log(dataset[4][0]/dataset[2][0]);
      const t=Math.min(1,Math.max(0,(expand-u)/(n-u)));
      line(g,[cx,cy],[mix(cx,mix(l,r,n),t),mix(cy,y(dataset[i+1][1]),t)],P.blue,dataInk,2.8);
    }
  }
  bracket(g,l,(l+r)/2,561,P.bg,focus);
  ink(g,'D',l,601,25,focus,'center',P.bg);
  ink(g,'2D',(l+r)/2,601,25,focus,'center',P.bg);
  ink(g,'无标度幂律直段 · Scale-Free Power Law',x,661,29,a*enter(b,'free'),'left',P.bg,'anchor');
  cite(g,'Kaplan et al., 2020',a,1668,715,P.bg);
}

export function subtractFloor(g:Stage,b:Clock) {
  const paper=enter(b,'kaplan',32)*until(b,'formal',32);
  const initial=until(b,'kaplan',23), algebra=enter(b,'formal');
  if(initial>0) {
    axes(g,220,204,1690,742,initial);
    stroke(g,middle,P.cyan,initial*.22);
    stroke(g,middle,P.cyan,initial,.36,.64,5);
    g.rect(windowBox,P.gold,2.8,initial,true);
    const [x1,y1]=middle(.43),[x2,y2]=middle(.58);
    g.path([[x1,y1],[x2,y1],[x2,y2]],P.white,2,initial,true);
    ink(g,'D → 2D',x2+158,y1,31,initial);
    ink(g,'log Test Loss',220,149,35,initial);
  }
  paperPanel(g,b,paper);
  if(algebra<=0) return;
  const l=226,r=984,base=717, top=216;
  axes(g,l,top,r,base,algebra);
  ink(g,'log Loss',l,158,34,algebra);
  ink(g,'log D',r,771,33,algebra,'right');
  // These are analytic trajectories of L∞ + A D⁻ᵅ. Use one physical log scale
  // for both. The floor is an ordinate in the raw loss, never in the excess.
  const xx=(u:number)=>mix(l+31,r-35,u);
  const yy=(loss:number)=>mix(base-16,top+28,(Math.log(loss)+2.2)/5.04);
  const excess=(u:number)=>Math.exp(2.58-4.63*u), floor=.95;
  const above=(u:number):Point=>[xx(u),yy(floor+excess(u))];
  const sub=(u:number):Point=>[xx(u),yy(excess(u))];
  const floorOn=enter(b,'floor'), ex=enter(b,'excess'), raw=enter(b,'raw');
  line(g,[l+14,yy(floor)],[r-8,yy(floor)],P.green,floorOn,2,true);
  ink(g,'log L∞',l+24,yy(floor)+44,25,floorOn);
  stroke(g,above,P.orange,algebra,0,span(b,'formal','alpha'),4.1);
  stroke(g,sub,P.cyan,ex,0,span(b,'excess','raw'),4.1);
  const u=.27,step=.19,z=span(b,'double','factor'),end=u+step*z;
  const [sx,sy]=sub(u),[exx,ey]=sub(end);
  g.path([[sx,sy],[exx,sy],[exx,ey]],P.gold,2.6,ex,true);
  bracket(g,sx,exx,base-28,P.gold,ex);
  ink(g,'D',sx,base+32,24,ex,'center');
  ink(g,'2D',xx(u+step),base+32,24,ex,'center');
  const x=1096;
  ink(g,'扣除渐近底线 · Subtract Floor L∞',x,178,31,floorOn,'left',P.white,'anchor');
  ink(g,'L(D) = L∞ + A · D⁻ᵅ',x,282,46,algebra);
  for(const [j,s,c,a] of [[0,'log L(D)',P.orange,algebra],[1,'log (L − L∞)',P.cyan,ex]] as const) {
    const y=392+77*j;line(g,[x,y],[x+74,y],c,a,4);ink(g,s,x+105,y,32,a);
  }
  glassMultiplier(g,b,x);
  ring(g,...above(.89),14,P.orange,raw);
}
function glassMultiplier(g:Stage,b:Clock,x:number) {
  const a=enter(b,'double'), track=enter(b,'formal');
  line(g,[x,586],[1692,586],P.gold,track,2);
  line(g,[x,574],[x,598],P.gold,track,2);
  line(g,[1692,574],[1692,598],P.gold,track,2);
  ink(g,'D → 2D   ⇒   × 2⁻ᵅ',x,655,41,a);
  ink(g,'数据翻倍缩 2⁻ᵅ · Double D → ×2⁻ᵅ',x,751,31,enter(b,'factor'),'left',P.white,'anchor');
}
