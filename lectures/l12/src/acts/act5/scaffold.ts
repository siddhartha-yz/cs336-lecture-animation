import {Clock, Stage, P, anchor, bracket, check, glass, ink, lead, mix, on, signal, solid,
  travel, until, type Point} from './drawing';

const milestones = ['Inspect data','Train model','Validate','Submit artifact'] as const;
const history = ['read train.csv','run fit(X, y)','read validation','write submission.csv'] as const;

export function planAndDelegate(g: Stage, b: Clock) {
  const plan=on(b,'plan'), old=until(b,'plan'), todo=on(b,'todo');
  const delegation=on(b,'delegate'), scoped=on(b,'scope'), summary=on(b,'summary');
  glass(g,[218,211,575,511],P.blue);
  ink(g,'Append-only history',251,266,38,old,'left');
  ink(g,'Work plan',251,266,41,plan,'left');
  g.line([248,312,759,312],P.blue,1.8);
  const checked=[on(b,'check'),on(b,'off'),0,0];
  for (const [i,name] of milestones.entries()) {
    const y=371+89*i, active=checked[i];
    solid(g,[258,y-8,16,16],i%2?P.gold:P.cyan,old);
    ink(g,history[i],309,y,25,old,'left',P.white,'sample');
    const organize=travel(b,'plan','drift');
    g.rect([mix(258,252,organize),y-mix(8,20,organize),mix(16,41,organize),mix(16,40,organize)],
      P.lightCyan,1.8,plan*mix(.48,1,todo),true);
    check(g,272,y,12,active);
    if (i===2) g.line([261,y,283,y],P.gold,2.6,checked[1],true,true);
    ink(g,name,327,y,33,plan,'left');
  }
  const logY=mix(371,638,travel(b,'old','three'));
  g.line([740,logY-12,740,logY+12],P.gold,2.4,on(b,'old')*old,false,true);
  anchor(g,'显式规划待办清单防迷路','Explicit To-Do Planning',218,153,32,
    plan*until(b,'delegate'));

  const tree=mix(.48,1,delegation);
  glass(g,[1091,211,391,102],P.gold,tree);
  ink(g,'Coordinator',1287,262,37,tree);
  const left: Point[]=[[1239,326],[1239,362],[1035,362],[1035,407]];
  const right: Point[]=[[1335,326],[1335,362],[1516,362],[1516,407]];
  lead(g,left,P.cyan,tree);
  lead(g,right,P.gold,tree);
  signal(g,left,travel(b,'delegate','scope'),P.cyan);
  signal(g,right,travel(b,'sub','private'),P.gold);
  const context=mix(.42,1,scoped);
  for (const [x,scope,color] of [[1035,'data',P.cyan],[1516,'training',P.gold]] as const) {
    glass(g,[x-168,420,336,135],color,tree);
    ink(g,'Sub-agent',x,460,32,tree);
    ink(g,scope+' context',x,518,23,context,'center',P.white,'sample');
    // Each private trace stays below its own agent. Only its small result reaches the return bus.
    for (let i=0;i<5;i++) solid(g,[x-94+i*41,580,28,22],color,mix(.38,1,on(b,'private'))*(1-.68*summary));
  }
  anchor(g,'分层委派子智能体封装','Hierarchical Sub-Agents',1698,151,30,delegation*until(b,'summary'),'right');
  const fromData: Point[]=[[1035,613],[1035,658],[1118,658]];
  const fromFit: Point[]=[[1516,613],[1516,658],[1462,658]];
  lead(g,fromData,P.cyan,tree);
  lead(g,fromFit,P.gold,tree);
  glass(g,[1132,623,317,70],P.green,mix(.42,1,summary));
  ink(g,'Concise result',1290,658,29,mix(.5,1,summary));
  const back: Point[]=[[1291,703],[1291,728],[1711,728],[1711,261],[1497,261]];
  lead(g,back,P.green,mix(.32,1,summary));
  signal(g,back,travel(b,'summary','return'),P.green);
  check(g,1450,260,10,on(b,'return'));
  anchor(g,'只交回凝练结果保洁净','Clean Context Encapsulation',1698,788,32,summary,'right');
}

export function persistentMemory(g: Stage, b: Clock) {
  const files=on(b,'files'), specific=on(b,'specific'), joint=on(b,'joint');
  anchor(g,'磁盘文件充当外部持久记忆','Persistent File Memory',219,148,32,
    on(b,'memory')*until(b,'specific'));
  glass(g,[218,213,433,382],P.green);
  ink(g,'Scratch files',249,265,41,1,'left');
  g.line([245,309,624,309],P.green,1.6);
  for (const [i,[name,contents]] of ([['notes.md','next: validate'],['state.json','{"task":"fit"}']] as const).entries()) {
    const y=381+117*i, a=mix(.50,1,files);
    // A folded file edge and its actual name share a drive slot.
    g.path([[253,y-31],[279,y-31],[293,y-17],[293,y+31],[253,y+31],[253,y-31]],P.lightCyan,1.8,a,true);
    g.path([[279,y-31],[279,y-17],[293,y-17]],P.lightCyan,1.5,a,true);
    ink(g,name,325,y-20,29,a,'left',P.white,'sample');
    ink(g,contents,325,y+23,22,files,'left',P.lightCyan,'sample');
    g.line([253,y+54,613,y+54],P.green,1.3,a,false,true);
  }
  const read: Point[]=[[663,367],[794,367]], write: Point[]=[[794,478],[663,478]];
  lead(g,read,P.green,mix(.5,1,on(b,'read')));
  lead(g,write,P.cyan,mix(.5,1,on(b,'write')));
  ink(g,'read',728,329,24,1);
  ink(g,'write',728,521,24,1);
  signal(g,read,travel(b,'read','write'),P.green);
  signal(g,write,travel(b,'write','files'),P.cyan);
  signal(g,write,travel(b,'save','agents'),P.cyan);
  glass(g,[809,263,404,286],P.cyan);
  ink(g,'Language model',1011,314,38,1);
  g.line([836,357,1186,357],P.cyan,1.6);
  ink(g,'Prompt window',1011,399,29,1);
  const used=5+3*travel(b,'files','window')-2*travel(b,'save','agents');
  for (let i=0;i<8;i++) {
    const x=851+41*i;
    g.rect([x,456,32,39],P.blue,1.6,.85,true);
    solid(g,[x,456,32,39],i>5?P.gold:P.cyan,Math.max(0,Math.min(1,used-i)));
  }

  ink(g,'Scaffold policy',1464,242,38);
  lead(g,[[1225,407],[1316,407]],P.lightCyan,mix(.5,1,specific));
  const px=1344, py=407, rail=1498;
  const dy=-92*on(b,'delegate',38)+92*on(b,'pivot',46)+92*on(b,'save',43);
  for (const [i,label] of ['delegate','pivot','save'].entries()) {
    const y=py+(i-1)*92;
    g.line([rail,y,1530,y],P.axis,2,1,false,true);
    g.rect([rail-5,y-5,10,10],P.white,1.25,1,true);
    ink(g,label,1554,y,27,mix(.5,1,on(b,'context')),'left',P.white,'sample');
  }
  const angle=Math.atan2(dy,rail-px);
  g.line([px,py,rail-10,py+Math.tan(angle)*(rail-px-10)],P.gold,3.5,mix(.52,1,specific),false,true);
  solid(g,[px-8,py-8,16,16],P.gold);
  bracket(g,1323,1698,594,-18,mix(.42,1,specific),P.green);
  anchor(g,'上下文工程常按模型定制','Model-Specific Engineering',1698,153,31,
    on(b,'specific')*until(b,'joint'),'right');

  // The brace collects the model, its file bus and its policy as a single evaluated object.
  const group=.42+.34*on(b,'agents')+.24*travel(b,'joint','together');
  g.path([[219,644],[219,685],[917,685],[959,714],[1001,685],[1698,685],[1698,644]],P.gold,2.8,group,true);
  ink(g,'Agentic eval = ( Language model + Scaffold )',959,764,44,joint);
  anchor(g,'智能体评测考的是整套系统','Always Evaluating Joint System',959,832,31,joint,'center');
}
