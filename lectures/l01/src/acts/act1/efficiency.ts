import {Clock, Stage, P, clamp, ease, grid, head, label, mix, phase, rail, railY, source, span, trace, type Point} from './marks';

const origin=686,end=1642, floor=663;
export function bitter(g:Stage,b:Clock){
  const a=b.intro(.34),read=phase(b,'misread',32),strike=phase(b,'backward',29),go=phase(b,'algorithm',30);
  const q=.14+.19*span(b,'misread','backward')+.37*span(b,'algorithm','ceiling')+.30*span(b,'ceiling','win');
  head(g,'苦涩教训 · The Bitter Lesson',a);
  const weak=a*(1-.84*strike);
  label(g,'唯规模论',234,310,48,P.white,weak*read);
  label(g,'Scale alone',234,375,46,P.white,weak*read);
  trace(g,[[231,381],[484,354]],strike,P.coral,3,a,0,false);
  // The left argument only multiplies hardware. The right changes what a
  // marginal unit of compute can buy. The axes intentionally have no scores.
  grid(g,238,477,4,2,263,116,P.blue,weak*.85,.25+.75*span(b,'scale','buy'));
  g.line([origin,floor,end+24,floor],P.axis,2,a,true,true);
  g.line([origin,floor,origin,196],P.axis,2,a,true,true);
  label(g,'任务表现 · Performance',origin,156,29,P.white,a);
  const paths:[Point[],Point[]]=[[],[]];
  const state=(t:number):[number,number]=>[floor-22-183*(1-Math.exp(-7*t)),floor-13-403*Math.pow(t,1.15)];
  const steps=Math.ceil(80*q);
  for(let j=0;j<=steps;j++){const t=q*j/steps,ys=state(t);paths.forEach((arr,i)=>arr.push([mix(origin+14,end,t),ys[i]]));}
  const h=a*phase(b,'ceiling',22),v=a*phase(b,'general',25);
  paths.forEach((pts,i)=>{
    const ink=i?P.cyan:P.axis;g.path(pts,ink,i?4:3,a*(i?.51+.49*go:1),true);
    const [x,y]=pts[pts.length-1];g.dot(x,y,i?7:5,i?P.cyan:P.white,a,true);
  });
  label(g,'手工触顶 · Heuristic ceiling',end-5,502,28,P.white,h,'right');
  label(g,'可扩展算法 · Scalable algorithms',end-4,191,30,P.cyan,v,'right');
  const x=mix(origin+14,end,q);
  g.line([x,floor+1,x,railY],P.gold,1.5,a,false,true,true);
  rail(g,railY,a);
  g.dot(x,railY,8,P.gold,a,true);
  label(g,'算力 · Compute C (log)',end,770,32,P.gold,a,'right','formula');
  source(g,'Sutton, 2019',506,797,a*phase(b,'sutton'));
}

function product(g:Stage,b:Clock,a:number){
  const reveal=[phase(b,'accuracy',17),phase(b,'efficiency',17),phase(b,'resources',17)];
  const parts=[['Accuracy',328,P.white],['=',650,P.white],['Efficiency',766,P.green],['×',1154,P.white],['Resources',1264,P.gold]] as const;
  parts.forEach(([s,x,c],i)=>label(g,s,x,149,64,c,a*(.23+.77*reveal[Math.floor((i+1)/2)]),'left','formula'));
}
function cost(g:Stage,b:Clock,a:number){
  const q=phase(b,'budget',36),five=phase(b,'five',32),saved=phase(b,'saved',36);
  const x=1035,w=593,y=508,h=76,tip=x+w*.95,dx=33*saved;
  label(g,'预训练预算 · Training budget',x,328,32,P.white,a);
  label(g,'$100M',x,422,68,P.white,a*(.23+.77*q),'left','number');
  g.rect([x,y,w,h],P.gold,2,a*(.28+.72*q),true);
  if(q)g.data([x,y,w*q*(1-.05*five),h],P.blue,a*.85);
  if(five){
    // Exactly one twentieth of the original length. As it is pulled out,
    // leave the vacated segment transparent rather than blacking out the bar.
    g.data([tip+dx,y-22*saved,w*.05,h],P.gold,a*five);
    g.path([[tip+dx+w*.025,y+h-22*saved+8],[tip+dx+w*.025,632],[1555,632]],P.gold,2,a*saved,true);
    label(g,'5% = $5M',1535,635,40,P.gold,a*saved,'right','number');
  }
}
export function efficiency(g:Stage,b:Clock){
  const a=.55+.45*b.intro(.3),camp=phase(b,'campus',30),wait=phase(b,'twice',48);
  const paper=phase(b,'paper',50),old=1-ease(paper*2.2),fresh=ease((paper-.3)/.7);
  product(g,b,a);rail(g,railY,a);
  trace(g,[[925,204],[925,240],[570,240],[570,269]],phase(b,'efficiency',30),P.green,2,a*.78,3);
  trace(g,[[1421,204],[1421,240],[1279,240],[1279,269]],phase(b,'resources',30),P.gold,2,a*.78,3);
  if(old>0){
    const x=265,y=441;
    label(g,'校园实验 · Campus run',x,328,32,P.white,a*old);
    for(let i=0;i<2;i++){
      const yy=y+i*99, p=i?phase(b,'half',30):camp;
      label(g,i?'η / 2':'η',x,yy+23,35,i?P.green:P.white,a*old,'left','formula');
      g.rect([x+96,yy,522,48],P.axis,1.5,a*old,true);
      g.data([x+96,yy,261*(1+i*wait),48],i?P.green:P.lightCyan,a*old*p*.88);
    }
    label(g,'t',x+357,651,31,P.white,a*old*camp,'center','formula');
    label(g,'2t',x+618,651,31,P.green,a*old*wait,'center','formula');
  }
  if(fresh>0){
    const x=244,base=654,height=278,k=fresh*a;
    label(g,'ImageNet  /  AlexNet-level accuracy',x,298,31,P.white,k);
    label(g,'训练算力 · Training FLOPs',x,346,25,P.white,k);
    const unveil=span(b,'alex','gain'),gain=phase(b,'gain',26);
    // Hernandez & Brown, 2020, Table 1 / §5.1. Height, not area or
    // logarithmic height, encodes compute at fixed AlexNet-level accuracy.
    const bars=[['AlexNet',1,P.orange],['GoogLeNet',4.3,P.blue],['ShuffleNet',25,P.blue],['EfficientNet',44,P.green]] as const;
    bars.forEach(([name,ratio,col],i)=>{
      const xx=x+i*178,h=height/ratio,show=i===0?1:clamp(unveil*3-i+1);
      g.line([xx-8,base,xx+122,base],P.axis,1.8,k);
      if(show>0)g.data([xx,base-h*show,112,h*show],col,k*.9);
      label(g,name,xx+55,691,23,P.white,k*(.35+.65*show),'center');
      if(i===0||i===3)label(g,i?'2019':'2012',xx+55,759,27,col,k,'center','number');
    });
    label(g,'44×',x+539,437,69,P.green,k*gain,'left','number');
    label(g,'1/44',x+590,585,30,P.green,k*gain,'center','number');
    g.line([x+590,608,x+590,640],P.green,2,k*gain,true);
    source(g,'Hernandez & Brown, 2020',921,821,k);
  }
  // The budget remains on the same scale beside the FLOP comparison.
  cost(g,b,a);
}
