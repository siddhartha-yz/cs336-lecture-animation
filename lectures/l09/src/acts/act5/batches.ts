import {Clock, Stage, P, type Point, on, span, before, phase, mix, ink, ring, point,
  star, arrow, ruler, curve} from './geometry';
import {texWithGloss} from '../../instruments';

export function dial(g:Stage,x:number,y:number,angle:number,a:number){
  ring(g,x,y,80,P.gold,a,3.7);
  for(let i=0;i<=12;i++){
    const q=(.79+i*1.42/12)*Math.PI, c=Math.cos(q),s=Math.sin(q);
    g.line([x+70*c,y+70*s,x+(i%3?62:56)*c,y+(i%3?62:56)*s],P.gold,2.1,a);
  }
  arrow(g,[x,y],[x+51*Math.cos(angle),y+51*Math.sin(angle)],P.gold,a,5);
  point(g,x,y,8,P.gold,a);
}

export function coupled(g:Stage,b:Clock){
  const start=on(b,'start'),locked=on(b,'settled'),deep=on(b,'deepseek'),knobs=on(b,'knobs');
  const batch=on(b,'batch'),lr=on(b,'rate'),change=span(b,'change','retune'),retune=on(b,'retune',56);
  const dp=on(b,'parallel'),fill=span(b,'huge','split'),send=span(b,'split','gradients'),end=on(b,'efficiency');
  const architecture=start*mix(1,.60,knobs);
  const sections:[[number,number,number,number],string][]=[
    [[302,174,318,74],'Architecture'],[[652,174,588,74],'DeepSeek-Style MoE'],[[1272,174,328,74],'Locked'],
  ];
  sections.forEach(([box,name],i)=>{
    g.glass(box,i===2?P.green:P.blue,architecture);
    ink(g,name,box[0]+box[2]/2,211,31,architecture*(i===0?on(b,'architecture'):i===1?deep:locked));
  });
  ink(g,'Frontier Model',461,211,29,on(b,'frontier')*before(b,'architecture'));
  ink(g,'LSTM',946,211,31,start*on(b,'lstm')*before(b,'deepseek'));
  // The two opposing racks have the same pitch. Each pinion drives one pointer.
  const q=-2.44+1.52*change-.66*retune, dialInk=start*mix(.43,1,knobs);
  dial(g,618,410,q,dialInk);dial(g,1168,410,-2.43+1.45*change-.63*retune,dialInk);
  const x0=718,x1=1068;
  for(const side of [-1,1]){
    const y=410+side*18;
    g.line([x0,y,x1,y],P.gold,2.7,dialInk,false,true);
    for(let j=0;j<10;j++){
      const x=x0+13+j*32+side*(change*11-retune*5);
      g.line([x,y,x+6,y+side*7],P.gold,2.1,dialInk);
    }
  }
  for(const [x,dir] of [[843,1],[943,-1]]){
    ring(g,x,410,16,P.gold,knobs);
    for(let i=0;i<8;i++){
      const a=(i/4+dir*change*.23-dir*retune*.12)*Math.PI;
      g.line([x+11*Math.cos(a),410+11*Math.sin(a),x+19*Math.cos(a),410+19*Math.sin(a)],P.gold,3,knobs);
    }
  }
  ink(g,'Batch Size B',618,529,35,batch);ink(g,'Learning Rate η',1168,529,35,lr);
  ink(g,'批量与学习率耦合 · Coupled B & LR',902,286,32,knobs*before(b,'question'));
  const worker=start*mix(.51,1,dp),left=245,pitch=150,top=618;
  const collect=span(b,'sync','large');
  for(let i=0;i<8;i++){
    const x=left+i*pitch;
    g.glass([x,top,126,60],P.blue,worker);
    ink(g,'GPU '+i,x+63,648,23,on(b,'recall'));
    for(let j=0;j<3;j++){
      const capacity=phase(fill,(2*j+i/8)*.12,.31+(2*j+i/8)*.12);
      g.data([x+9+j*37,top-38,31,22],P.cyan,.88*capacity);
    }
    g.line([x+63,top+60,x+63,720],P.cyan,1.8,worker,false,true);
    point(g,x+63,mix(687,720,send),4.5,P.cyan,Math.sin(Math.PI*send)*worker);
    const travel=phase(collect,.024*i,.79+.024*i);
    point(g,mix(x+63,1620,travel),720,5.6,P.cyan,Math.sin(Math.PI*travel));
  }
  g.line([left+63,720,1519,720],P.cyan,2.8,worker,false,true);
  arrow(g,[1519,720],[1503+172*on(b,'sync',53),720],P.cyan,on(b,'sync'),5);
  ink(g,'Σg',1617,670,37,on(b,'gradients'));
  const rail=span(b,'recall','huge');
  g.line([245,789,1420,789],P.axis,1.7,start,false,true);
  g.data([245,778,Math.max(.1,1175*rail),22],P.cyan,.85*rail);
  ink(g,'Global Batch B',245,837,27,on(b,'recall'),'left');
  ink(g,'数据并行偏爱大批 · Data Parallel Wants Big B',1372,837,30,dp*before(b,'question'),'right');
  g.line([1520,571,1520,690],P.coral,3.5,on(b,'large'),false,true);
  for(let j=0;j<5;j++)g.line([1520,578+22*j,1544,578+22*j],P.coral,2.4,end);
  ink(g,'How Big Before Efficiency Drops?',1678,490,25,on(b,'large'),'right');
  ink(g,'效率拐点在哪里 · Efficiency Ceiling',1648,846,31,on(b,'question'),'right');
}

const theta:Point=[469,600], minimum:Point=[1190,442], rx=542, ry=163;
const bend=(v:number)=>66*v*v+37*v;
function contours(g:Stage,a:number){
  for(const r of [.21,.39,.60,.83,1.08,1.34,1.60]){
    let pts:Point[]=[];
    for(let i=0;i<=120;i++){
      const phi=2*Math.PI*i/120, v=r*Math.cos(phi),x=minimum[0]+rx*v;
      const y=minimum[1]+ry*r*Math.sin(phi)+bend(v);
      if(x>=211&&x<=1709&&y>=194&&y<=698)pts.push([x,y]);
      else{g.path(pts,P.blue,1.9,a,true);pts=[];}
    }
    g.path(pts,P.blue,1.9,a,true);
  }
}
export function direction(g:Stage,b:Clock){
  const start=on(b,'start'),small=on(b,'small'),noise=on(b,'noise'),cohere=span(b,'extra','scaling');
  const bias=on(b,'bias'),clean=on(b,'clean'),global=on(b,'global'),gap=on(b,'disagrees');
  contours(g,start*.66);
  // Use the negative gradient of the very same bent elliptical level sets drawn above.
  const v=(theta[0]-minimum[0])/rx,dy=theta[1]-minimum[1]-bend(v);
  const heading=Math.atan2(-dy/(ry*ry),-v/rx+dy*(132*v+37)/(rx*ry*ry));
  const gold=Math.atan2(minimum[1]-theta[1],minimum[0]-theta[0]);
  const shake=Math.max(0,b.frame-b.row.cues.small);
  for(let i=-5;i<=5;i++){
    const angle=heading+(i/5+.11*Math.sin(shake*.073+i*2.41))*mix(.96,.055,cohere);
    const len=182+44*Math.cos(i*1.9)+46*cohere;
    arrow(g,theta,[theta[0]+len*Math.cos(angle),theta[1]+len*Math.sin(angle)],i%2?P.coral:P.orange,
      noise*mix(.87,.18,cohere)*(1-clean),2.7);
  }
  const arrowLength=mix(155,306,cohere);
  arrow(g,theta,[theta[0]+arrowLength*Math.cos(heading),theta[1]+arrowLength*Math.sin(heading)],
    P.cyan,start*mix(.50,1,small),5.5);
  const to=span(b,'disagrees','minimum');
  g.line([theta[0],theta[1],mix(theta[0],minimum[0],to),mix(theta[1],minimum[1],to)],P.gold,3,gap,false,true,true);
  curve(g,t=>[theta[0]+109*Math.cos(mix(heading,gold,t)),theta[1]+109*Math.sin(mix(heading,gold,t))],
    P.gold,gap,gap,3);
  point(g,...theta,9,P.cyan,start);star(g,...minimum,17,start*mix(.45,1,global));
  ink(g,'Critical Batch Size',223,125,39,on(b,'critical')*before(b,'noise'),'left');
  ink(g,'噪声受限线性区 · Noise-Limited Regime',223,125,33,noise*before(b,'bias'),'left');
  ink(g,'偏差受限递减区 · Bias-Limited Regime',223,125,33,bias,'left');
  ink(g,'Global Minimum θ*',1695,128,34,global,'right',P.gold);
  ink(g,'θₜ',420,753,33,start);
  ink(g,'Local Steepest Descent',531,752,31,on(b,'local'),'left',P.cyan);
  ink(g,'Local–Global Bias Gap',1665,751,31,gap,'right',P.gold);
  ink(g,'局部梯度偏离全局 · Local vs Global Direction',1665,819,31,on(b,'minimum'),'right');
}

export function question(g:Stage,b:Clock){
  const start=on(b,'start'),target=on(b,'target'),large=on(b,'large'),small=on(b,'small');
  const last=on(b,'ask'),balance=span(b,'staring','operational'), x0=329,finish=1517;
  g.line([finish,190,finish,572],P.green,5,start*mix(.52,1,target),false,true);
  for(let j=0;j<8;j++)g.data([finish+9,198+j*44,14,20],P.green,.84*target);
  ink(g,'Target Validation Loss',1665,135,31,target,'right');
  for(const [row,count,y,h,c] of [[0,4,307,62,P.cyan],[1,12,514,22,P.purple]] as const){
    const active=row?small:large, run=row?span(b,'processes','examples'):span(b,'finishes','updates');
    const dx=(finish-x0)/count,base=start*mix(.48,1,active);
    g.line([231,y+16,finish,y+16],c,2,base,false,true);
    for(let j=0;j<count;j++){
      const x=x0+j*dx, step=phase(run,j/count,(j+1)/count);
      g.line([x,y+16,x,y+30],c,2,base,false,true);
      g.data([x+4,y-h,Math.max(.1,(dx-9)*step),h],c,.85*step);
    }
    point(g,mix(x0,finish,run),y+16,8,c,active);
  }
  ink(g,'Large Batch',237,208,31,start,'left');
  ink(g,'Small Batch',237,415,31,start,'left');
  ink(g,'大批量省更新步数 · Fewer Steps S',348,127,32,large*before(b,'ask'),'left');
  ink(g,'High GPU Util',1440,206,28,on(b,'gpu'),'right',P.cyan);
  ink(g,'小批量省总样本数 · Fewer Examples E',892,416,31,small,'center');
  ink(g,'Low FLOPs',1441,416,28,on(b,'flops'),'right',P.purple);
  ruler(g,253,678,716,8,P.cyan,start);
  ruler(g,1240,1666,716,16,P.purple,start);
  ink(g,'Steps S',456,783,35,large);ink(g,'Examples E',1450,783,35,small);
  // Both rulers attach to a single balance. The pivot and the timer share the centreline.
  const lift=mix(-25,0,balance);
  g.line([698,670-lift,1220,670+lift],P.gold,4,start,false,true);
  g.path([[937,728],[959,682],[982,728],[937,728]],P.gold,3,start,true);
  for(const [x,y] of [[698,670-lift],[1220,670+lift]]){ring(g,x,y,8,P.gold,start);}
  ink(g,'?',959,609,50,last,'center',P.gold,'question');
  g.tex('\\text{Operational } B_{\\text{crit}} = ?',960,764,31,'question',{a:on(b,'operational'),color:P.gold});
  texWithGloss(g,'兼顾双成本的定义？ ·','\\text{Operational } B_{\\text{crit}}\\,?',237,126,30,{align:'left',glossColor:P.white,texColor:P.white,a:last});
}
