import {P,type Painter,type Pt,label,formula,code,line,at,interval,part,ease,trace,portion} from './instruments';

export const ledger: Painter=(g,b)=>{
  const x=647,w=330,floor=786,u=29;
  const p=at(b,'p2',26),d=at(b,'g2',26),m=at(b,'m8',36);
  const hp=2*u*p,hd=2*u*d,hm=8*u*m;
  const h=[hp,hd,hm],ink=[P.cyan,P.green,P.purple];
  label(g,'训练显存 · HBM',223,125,47);
  const base=floor-12*u;
  const capacity=at(b,'cap'),op=at(b,'order'),copy=at(b,'copy',30),dyn=at(b,'act',24);
  // All three static layers share one byte scale. The master is an
  // alternative configuration drawn BESIDE the column, never a fifth pillar.
  let y=floor;
  ['参数 · Weights','梯度 · Gradients','一二阶矩 · AdamW'].forEach((name,i)=>{
    const shown=[p,d,m][i],cy=[floor-u,floor-3*u,floor-8*u][i];
    y-=h[i];
    if(h[i]>0)g.data([x,y,w,h[i]],ink[i],.88);
    line(g,521,cy,x-13,cy,ink[i],.17+.83*shown,1.8);
    label(g,name,492,cy,33,P.white,.18+.82*shown,'right');
    formula(g,['2P','2P','8P'][i],x+w/2,cy,35,P.white,shown,'center');
    // The two FP32 buffers have equal height.
    if(i===2)for(const [l,r] of [[x+13,x+112],[x+w-112,x+w-13]])
      line(g,l,y+h[i]/2,r,y+h[i]/2,P.white,m*.8,1.1,false,true);
  });
  line(g,219,floor+4,1010,floor+4,P.axis,1,2);
  // Only the orange term follows the workload. Each handle controls one
  // factor of B·S·D·L; backing off B really lowers the stack again.
  const drivers=[at(b,'batch',24)*(1-.38*at(b,'seq',17)),at(b,'seq',29),at(b,'width',25),at(b,'depth',25)];
  const actH=59*drivers.reduce((h,d)=>h*(1+.44*d),1);
  ['B','S','D','L'].forEach((name,i)=>{
    const sx=1100+145*i,sy=187;
    formula(g,name,sx+46,sy-36,29,P.white,dyn,'center');
    line(g,sx,sy,sx+91,sy,P.axis,dyn,2);
    g.dot(sx+91*drivers[i],sy,6,P.orange,dyn,true);
  });
  if(dyn>0)g.data([x,base-actH*dyn,w,actH*dyn],P.orange,.88*dyn);
  const ay=base-actH*dyn*.5;
  line(g,524,ay,x-13,ay,P.orange,dyn,2);
  label(g,'激活 · Activations',492,ay-18,33,P.orange,dyn,'right');
  g.tex('O(B \\cdot S \\cdot D \\cdot L)',492,ay+30,31,'formula',{color:P.white,a:dyn,align:'right'});
  const sum=at(b,'sum');
  g.path([[x+w+7,floor],[1020,floor],[1020,base],[x+w+7,base]],P.lightCyan,2,sum,true);
  g.tex('12 P',1065,662,72,'formula',{color:P.lightCyan,a:sum,align:'left'});
  label(g,'静态 · Static',1068,727,27,P.white,sum);
  g.rect([1046,base-4*u,204,4*u],P.gold,2,copy,true,true);
  g.tex('+4 P',1148,base-2*u,44,'formula',{color:P.gold,a:copy,align:'center'});
  label(g,'FP32 master',1278,base-2*u-17,34,P.gold,copy);
  g.tex('12 P + 4 P = 16 P',1278,base-2*u+33,32,'formula',{color:P.white,a:copy,align:'left'});
  const update=at(b,'step');
  label(g,'逐参更新 · Update',1320,560,30,P.white,update);
  const run=interval(b,'step','cap');
  for(let i=0;i<12;i++){
    const xx=1322+i*30;
    g.rect([xx,608,26,35],P.purple,1.3,update,true);
    g.data([xx,608,26,35],P.purple,update*.88*part(run,i/14,(i+1)/14));
  }
  g.tex('O(P) / \\text{step}',1320,709,38,'formula',{color:P.purple,a:op,align:'left'});
  label(g,'模型上限 · Capacity',1320,769,29,P.white,capacity);
};

// Two precision domains, one closed training loop. The right-hand reduction
// is accumulated in FP32; scaled FP8 belongs to the matmuls, not to the loss.
export const mixed: Painter=(g,b)=>{
  const master=at(b,'master'),moments=at(b,'moments'),fp=at(b,'fp'),cast=at(b,'cast'),
    bf=at(b,'bf'),eight=at(b,'fp8'),fast=at(b,'forward'),norm=at(b,'norm'),reduce=at(b,'reduce');
  const wiring:Pt[][]=[
    [[417,358],[417,578],[674,578]],
    [[1114,578],[1396,578],[1396,504]],
    [[1396,404],[1396,300],[745,300]],
  ];
  label(g,'混合精度 · Mixed precision',210,117,45);
  wiring.forEach(w=>g.path(w,P.axis,1.8,.84,true));
  trace(g,wiring[0],at(b,'cast',72),P.cyan,.95,3,7);
  trace(g,wiring[1],at(b,'norm',38),P.cyan,.95,3,7);
  trace(g,wiring[2],at(b,'reduce',72),P.gold,.95,3,7);
  g.glass([212,241,505,116],P.gold,.3+.7*master);
  label(g,'主权重 · Master',240,276,31,P.white,.28+.72*master);
  formula(g,'W',252,324,37,P.white,master);
  formula(g,'m',360,323,35,P.white,moments);formula(g,'v',469,323,35,P.white,moments);
  label(g,'FP32',692,304,46,P.gold,fp,'right');
  line(g,745,300,717,300,P.gold,reduce,2.5,true);
  label(g,'AdamW',794,261,32,P.gold,moments);
  g.tex('\\nabla W',1240,268,33,'formula',{color:P.gold,a:reduce,align:'left'});
  label(g,'下转 · Cast',393,452,29,P.white,cast,'right');
  formula(g,'BF16',214,632,52,P.lightCyan,bf);
  g.tex('s \\times \\text{FP8}',214,704,40,'formula',{color:P.cyan,a:eight,align:'left'});
  label(g,'Transformer Engine',216,757,26,P.white,eight);
  // An explicit A @ B tile. A row and a column feed one output cell.
  const tile=37,cx=674,cy=514;
  const scan=interval(b,'forward','loss')*9,cell=Math.min(8,Math.floor(scan)),ri=Math.floor(cell/3),ci=cell%3;
  function matrix(x:number,role:'a'|'b'|'out'){
    for(let r=0;r<3;r++)for(let c=0;c<3;c++){
      const z=r*3+c,lit=role==='a'?r===ri:role==='b'?c===ci:z<=cell;
      const active=role==='out'?fast:cast;
      g.data([x+c*tile,cy+r*tile,tile-3,tile-3],role==='out'?P.lightCyan:P.cyan,
        (.17+.71*active*(lit?1:0)));
    }
  }
  matrix(cx,'a');matrix(cx+158,'b');matrix(cx+324,'out');
  formula(g,'×',cx+132,cy+55,39,P.white,cast,'center');
  formula(g,'=',cx+290,cy+55,39,P.white,fast,'center');
  label(g,'张量核心 · Tensor Cores',890,689,34,P.lightCyan,.3+.7*fast,'center');
  const ret=at(b,'backward',28);
  line(g,1051,744,730,744,P.cyan,ret,2,true);
  g.tex('\\frac{\\partial L}{\\partial W}',888,788,30,'formula',{color:P.white,a:ret,align:'center'});
  g.glass([1211,404,445,100],P.gold,.18+.82*norm);
  label(g,'Loss & reductions',1434,455,39,P.white,norm,'center');
  label(g,'FP32',1617,551,31,P.gold,reduce,'right');
  label(g,'RMSNorm · Softmax · CE',1434,653,27,P.white,norm,'center');
  const ex=at(b,'exponent'),sc=at(b,'scaler'),obsolete=at(b,'old',25);
  const historical=sc*(1-.84*obsolete);
  g.glass([1245,97,432,92],P.coral,historical);
  code(g,'FP16 · GradScaler',1461,143,29,P.white,historical,'center');
  line(g,1258,177,1662,110,P.coral,obsolete*.75,2.8);
  label(g,'8-bit exponent',216,793,28,P.lightCyan,ex);
};

const slope:Pt[]=[[243,468],[545,230],[688,230]];
export const vise: Painter=(g,b)=>{
  label(g,'临界批量 · Critical batch',211,136,36,P.green);
  label(g,'显存容量 · HBM capacity',1231,136,36,P.coral);
  const stable=at(b,'stability'),large=at(b,'large'),ridge=at(b,'ridge');
  line(g,241,477,696,477,P.axis,1,1.6,true);
  line(g,241,477,241,200,P.axis,1,1.6,true);
  g.path(slope,P.green,3,.28+.72*stable,true);
  const hit=interval(b,'critical','fed'),pos=portion(slope,Math.max(.02,hit)).slice(-1)[0];
  g.dot(...pos,8,P.gold,large,true);
  line(g,545,240,545,470,P.green,ridge*.62,1.5,false,true);
  formula(g,'I > 295 FLOP/B',688,518,33,P.green,ridge,'right');
  const mem=at(b,'memory'),grow=interval(b,'batch','limit'),smash=at(b,'burst',18);
  const bottom=483,limit=267,bw=305,baseX=1345,fixed=64;
  g.data([baseX,bottom-fixed,bw,fixed],P.purple,.88*(.24+.76*mem));
  const ah=62+ease(grow)*144;
  g.data([baseX,bottom-fixed-ah,bw,ah],P.orange,.88*(.24+.76*mem));
  line(g,1227,limit,baseX-9,limit,P.coral,.38+.62*mem,2.7);
  line(g,baseX-9,limit,baseX+bw+30,limit,P.coral,(.38+.62*mem)*(1-smash),2.7);
  if(smash>0){
    // The capacity marker is split at the collision, not the stored tensor.
    g.path([[baseX-9,limit],[baseX+74,limit-5*smash],[baseX+117,limit-24*smash]],P.coral,3,smash,true);
    g.path([[baseX+168,limit+21*smash],[baseX+211,limit+2*smash],[baseX+bw+30,limit]],P.coral,3,smash,true);
  }
  formula(g,'80 GB',1328,limit-37,42,P.coral,at(b,'limit'),'right');
  g.tex('A \\propto B \\cdot S \\cdot D \\cdot L',1498,522,33,'formula',{color:P.orange,a:at(b,'activate'),align:'center'});
  // The carriage can move, but the two jaws demand opposite positions.
  const open=at(b,'jaws',40),push=interval(b,'stability','fed'),squeeze=interval(b,'memory','burst');
  const x=960+90*ease(push)-78*ease(squeeze),y=661;
  line(g,258,y,1662,y,P.axis,.75,3);
  const l=612+125*ease(push)+63*open,r=1315-158*ease(squeeze)-63*open;
  const jaw=(p:number,side:number,c:string)=>{
    const q=side;
    g.path([[p-q*246,y],[p-q*68,y],[p-q*34,y-64],[p,y-64],[p,y+64],[p-q*34,y+64],[p-q*68,y]],c,4,1,true);
    line(g,p-q*192,y-25,p-q*87,y-25,c,.85,2,true);
  };
  jaw(l,1,P.green);jaw(r,-1,P.coral);
  g.glass([x-92,y-51,184,102],P.lightCyan);
  formula(g,'B',x,y,63,P.white,1,'center');
  label(g,'Batch size',x,y+88,28,P.white,1,'center');
  formula(g,'?',964,339,94,P.gold,at(b,'ask'),'center');
};
