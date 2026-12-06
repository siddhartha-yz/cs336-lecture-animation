import {Clock, Stage, P, bead, glass, ink, mix, on, packet, ramp, ruler, span, tile, until, wire,
  type Point} from './engraving';

function lock(g:Stage,x:number,y:number,a:number,closed:number) {
  const lift=12*(1-closed);
  const bow:Point[]=[[x-14,y-6],[x-14,y-19-lift]];
  for(let i=0;i<=16;i++){
    const t=Math.PI*(1-i/16);
    bow.push([x+14*Math.cos(t),y-19-lift-13*Math.sin(t)]);
  }
  bow.push([x+14,y-6-lift]);
  wire(g,bow,P.lightCyan,a,3.2);
  glass(g,[x-24,y-6,48,34],P.lightCyan,a);
  g.dot(x,y+7,3.8,P.white,a);
  g.line([x,y+8,x,y+16],P.white,2,a);
}

function weightCells(g:Stage,x:number,y:number,w:number,h:number,trained:number,scan:number) {
  const dx=w/9,dy=h/5;
  for(let r=0;r<5;r++)for(let c=0;c<9;c++){
    const box:[number,number,number,number]=[x+c*dx,y+r*dy,27*dx/35,17*dy/26];
    g.rect(box,P.lightCyan,1.15,.38,true);
    tile(g,box,(c+2*r)%5<2?P.lightCyan:P.cyan,trained*(.34+.66*ramp(scan,c*.078,.21)));
  }
}

export function promptWaits(g:Stage,b:Clock) {
  const opening=b.intro(.4), y=164-14*(1-opening);
  const lectures=[
    {x:225,w:416,name:'L09  Scaling Laws I',color:P.purple,lit:on(b,'scaling')*until(b,'today')},
    {x:744,w:432,name:'L10  Inference',color:P.gold,lit:on(b,'today')},
    {x:1278,w:416,name:'L11  Scaling Laws II',color:P.blue,lit:0},
  ] as const;
  lectures.forEach((s,i)=>{
    glass(g,[s.x,y,s.w,62],s.color,.56+.44*s.lit);
    ink(g,s.name,s.x+s.w/2,y+31,i===1?35:30,opening);
    tile(g,[s.x,y-4,s.w*s.lit,4],s.color,s.lit);
    if(i<2)g.line([s.x+s.w+19,y+31,lectures[i+1].x-19,y+31],P.white,2,opening,true);
  });
  ink(g,'第十讲推理专题 · Lecture 10 Inference',225,111,33,
    on(b,'lecture')*until(b,'training'),'left');

  const body=.55+.45*on(b,'inference'), trained=on(b,'trained'), weights=on(b,'weights');
  const bankStart=g.items.length;
  glass(g,[mix(704,690,opening),mix(316,310,opening),mix(472,500,opening),mix(234,246,opening)],
    P.blue,body);
  ink(g,'Frozen Weights',940,345,39,body);
  ink(g,'Trained once',1108,507,22,trained);
  const frozen=on(b,'frozen'), scan=span(b,'trained','frozen');
  weightCells(g,717,391,315,130,trained,scan);
  lock(g,1113,443,body,frozen);
  const bankEnd=g.items.length;
  ink(g,'冻结权重服务请求 · Frozen Weights Serving',940,266,31,weights);

  const request=on(b,'prompt'), line:Point[]=[[240,433],[668,433]];
  ink(g,'Prompt',231,368,42,body,'left');
  wire(g,line,P.cyan,.40+.60*request,2.8,true);
  for(let i=0;i<4;i++)tile(g,[243+i*49,415,31,36],P.cyan,request);
  packet(g,[[450,433],[674,433]],span(b,'prompt','response'),P.cyan,1,8);
  ink(g,'Response',1694,368,39,body,'right');
  const response=on(b,'response'), stream=span(b,'response','fast');
  const tokens=['as','fast','as','possible'];
  tokens.forEach((token,i)=>{
    const x=1234+i*118, lit=response*ramp(stream,i*.19,.28);
    g.rect([x,402,114,62],P.green,1.5,.44,true,true);
    glass(g,[x,402,114,62],P.green,lit);
    ink(g,token,x+57,433,23,lit);
    tile(g,[x,482,114*lit,6],P.green,lit);
  });
  ruler(g,1234,1695,505,24,body);

  const train=on(b,'training'), once=on(b,'once',11), daily=on(b,'daily',12);
  ink(g,'一次性训练与每日推理 · One-Time vs Daily Cost',228,594,32,train,'left');
  ink(g,'Training · One-Time Cost',228,665,27,.65+.35*train,'left');
  ink(g,'Inference · Daily Cost',228,745,27,.65+.35*daily,'left');
  for(const yy of [680,760])ruler(g,601,1695,yy,30,.72);
  const crest:Point[]=[[605,680],[650,680],[672,644],[694,680],[744,680]];
  wire(g,crest,P.purple,.34+.66*train,3);
  tile(g,[661,652,22,28],P.purple,once);
  const extend=span(b,'daily','day'), emphasis=on(b,'importance');
  for(let i=0;i<23;i++){
    const x=609+i*47, lit=daily*ramp(extend,i/25,.10);
    g.rect([x,717,22,42],P.gold,1,.18+.22*emphasis,true);
    tile(g,[x,759-42*lit,22,42*lit],P.gold,lit);
  }
  g.line([1669,713,1695,713],P.gold,2.2,on(b,'day',8),true);
  return [bankStart,bankEnd] as const;
}

export function workloads(g:Stage,b:Clock) {
  // The frozen bank from shot 1 moves into the fan-out manifold. All four taps
  // share one bank; the only return connection in this drawing is the RL update.
  const open=span(b,'model','work'), x=mix(690,225,open), y=mix(310,196,open);
  const w=mix(500,224,open), h=mix(246,309,open);
  glass(g,[x,y,w,h],P.blue);
  const portX=x+w, cx=x+w/2;
  weightCells(g,mix(717,249,open),mix(391,225,open),mix(315,181,open),mix(130,181,open),1,1);
  lock(g,x+w*.846,y+h*133/246,1-ramp(open,0,.30),1);
  ink(g,'Frozen Weights',940,345,39,until(b,'model',20));
  ink(g,'Trained once',1108,507,22,until(b,'model',20));
  ink(g,'Model',cx,y+h-40,32,on(b,'work'));
  ink(g,'五大推理场景全貌 · 5 Inference Workloads',225,131,32,
    (.55+.45*on(b,'work'))*until(b,'training'),'left');

  const names=['Chat Assistant','Code Completion','Autonomous Agents','Batch Data & Generative Eval'];
  const colors=[P.cyan,P.green,P.gold,P.blue];
  const cues=['chat','code','agents','offline'];
  const lanes=ramp(open,.92,.08),fans=.40+.60*on(b,'inference');
  names.forEach((name,i)=>{
    const yy=205+i*87, lit=on(b,cues[i]), col=colors[i], a=lanes*(.80+.20*lit);
    const taps:Point[]=[[portX,351],[480,351],[480,yy],[515,yy]];
    wire(g,taps,col,lanes*fans,2,true);
    ink(g,name,540,yy,i===3?26:31,a,'left');
    const x0=971;
    g.line([x0,yy+26,1692,yy+26],P.axis,1.4,open,false,true);
    if(i===0){
      for(const [j,s] of ['query','reply','tokens'].entries()){
        const xx=x0+j*245;
        glass(g,[xx,yy-25,194,50],col,a);
        ink(g,s,xx+97,yy,25,a);
        if(j<2)g.line([xx+205,yy,xx+232,yy],col,2,a,true);
      }
    }else if(i===1){
      g.text('return',x0+6,yy,28,'sample',{a,align:'left',color:P.green,font:'mono'});
      g.text('next_token',x0+139,yy,28,'sample',{a,align:'left',color:P.white,font:'mono'});
      for(let j=0;j<11;j++)tile(g,[x0+364+j*32,yy-12,22,24],col,lit*ramp(b.frame,b.row.cues.code+j*3,16));
    }else if(i===2){
      const points:Point[]=[[x0,yy],[1110,yy],[1150,yy-19],[1328,yy-19],[1370,yy],[1680,yy]];
      wire(g,points,col,a,2.5,true);
      wire(g,[[1370,yy],[1328,yy+15],[1150,yy+15],[1110,yy]],P.purple,a,2,true);
      for(let j=0;j<3;j++)packet(g,points,(b.frame/148+j/3)%1,col,lit);
    }else{
      for(let r=0;r<3;r++)for(let c=0;c<11;c++){
        tile(g,[x0+c*29,yy-22+r*16,20,10],col,a);
      }
      ink(g,'generate',1398,yy,26,on(b,'evaluation'));
      g.line([1477,yy,1528,yy],col,2,on(b,'answers'),true);
      ink(g,'evaluate',1612,yy,26,on(b,'answers'));
    }
  });
  ink(g,'生成式评测依赖推理 · Generative Evals',1694,131,30,on(b,'evaluation'),'right');

  const train=on(b,'training'), rl=on(b,'reinforcement'), roll=on(b,'rollouts'), score=on(b,'score');
  const update=on(b,'update'), done=on(b,'weights'), base=.72+.28*train;
  ink(g,'强化学习内嵌推理 · RL Rollouts Need Inference',1694,553,32,rl,'right');
  wire(g,[[337,517],[337,589]],P.purple,lanes*(.4+.6*rl),2.2,true);
  glass(g,[225,609,222,109],P.blue,base);
  ink(g,'Weights',304,639,30,base);
  ink(g,'Frozen',304,684,24,base*until(b,'update'), 'center',P.lightCyan);
  ink(g,'Updated',304,684,24,done,'center',P.green);
  lock(g,405,669,rl*(1-update),1);
  const from:Point=[466,664], to:Point=[888,664];
  for(let k=0;k<3;k++){
    const yy=664+(k-1)*36, path:Point[]=[from,[520,664],[574,yy],[755,yy],[809,664],to];
    wire(g,path,P.purple,base*.76,2.5);
    for(let j=0;j<4;j++)tile(g,[590+j*36,yy-7,19,14],P.purple,roll);
    packet(g,path,span(b,'rollouts','score'),P.gold,roll);
  }
  ink(g,'Rollouts',672,591,25,roll);
  g.rect([907,608,282,112],P.orange,1.6,.64,true);
  glass(g,[907,608,282,112],P.orange,score);
  ink(g,'Reward / Verifier',1048,640,28,base);
  ink(g,'Score',1048,687,27,score,'center',P.white);
  wire(g,[[1209,664],[1316,664]],P.orange,.36+.64*score,2.6,true);
  g.rect([1336,608,358,112],P.purple,1.6,.64,true,true);
  glass(g,[1336,608,358,112],P.purple,update);
  ink(g,'Weight Update',1515,664,35,.85+.15*update);
  const back:Point[]=[[1515,721],[1515,774],[336,774],[336,736]];
  g.path(back,P.axis,1.5,.68*(1-update),true,true);
  wire(g,back,P.purple,update,2.6,true);
  packet(g,back,span(b,'update','weights'),P.gold);
  bead(g,1515,774,6,P.green,on(b,'stack',10));
}
