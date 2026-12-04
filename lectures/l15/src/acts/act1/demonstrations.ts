import {Clock, Stage, P, mix, headings, type, travel, ruleLines, check} from './drawing';

export function waves(g: Stage,b: Clock) {
  headings(g,b,[
    ['trace','从旧多任务迈向自举蒸馏','FLAN → Self-Instruct / Alpaca'],
    ['human','人类众包与精细合成并行','OpenAssistant, WizardLM & Tülu 3'],
    ['tools','最新浪潮直指智能体工具','New Wave: Agentic Tool Use'],
  ]);
  const datasets = [
    ['FLAN','NLP benchmarks','flan',P.cyan],
    ['Self-Instruct','Alpaca / Vicuna','boot',P.green],
    ['OpenAssistant','WizardLM / Tülu 3','human',P.purple],
    ['Nemotron','Agentic tool use','tools',P.gold],
  ] as const;
  const locations = [236,607,978,1349];
  g.line([237,729,1682,729],P.axis,2,1,true,true);
  const tracking = travel(b,'flan','boot') + travel(b,'boot','human') + travel(b,'human','tools');
  g.dot(396+371*tracking,729,8,P.gold,1);
  datasets.forEach(([name,sub,cue,color], i)=>{
    const active = b.fade(cue);
    const a = mix(.22,1,active);
    const x=locations[i], cx=x+160;
    g.glass([x,250,320,380],color,a);
    type(g,name,cx,320,35,mix(.62,1,active));
    type(g,sub,cx,577,27,mix(.65,1,active));
    g.line([cx,653,cx,700],color,2,a);
    g.dot(cx,729,4,color,a);
  });
  // Each family has a different way to produce the very same (x,y) object.
  const flan=b.fade('flan'), split=travel(b,'flan','convert');
  for(let i=0;i<3;i++) {
    const y=399+39*i;
    g.line([278,y,378,y],P.cyan,4,mix(.32,1,flan));
    g.data([mix(399,416,split),y-6,74,12],P.green,mix(.18,.84,flan));
  }
  const self=b.fade('self'), distill=b.fade('alpaca');
  g.path([[667,465],[667,400],[804,400],[804,465],[712,465]],P.green,3,mix(.3,1,self));
  g.line([756,465,710,465],P.green,3,self,true);
  g.path([[804,434],[845,434],[845,504],[757,504]],P.gold,2.5,distill);
  const crowd=b.fade('human'), synthetic=b.fade('wizard');
  for(let i=0;i<3;i++) {
    const x=1044+i*77;
    g.dot(x,397,10,P.lightCyan,mix(.32,1,crowd));
    g.line([x,417,1121,460],P.purple,2,mix(.32,1,crowd));
  }
  g.data([1076,476,94,20],P.purple,mix(.22,.88,synthetic));
  const tools=b.fade('tools');
  type(g,'{',1417,449,75,mix(.38,1,tools));
  ruleLines(g,1464,416,[119,76,104],31,P.gold,mix(.28,1,tools),3);
  type(g,'}',1622,449,75,mix(.38,1,tools));
  type(g,'Instruction pairs',396,800,27,flan);
  type(g,'Teacher traces',767,800,27,distill);
  type(g,'Human + synthetic',1138,800,27,crowd);
  type(g,'Tool calls',1509,800,27,b.fade('nemotron'));
}

export function question(g: Stage,b: Clock) {
  headings(g,b,[
    ['open','监督微调直学输入输出对','SFT Trains on (x, y) Pairs'],
    ['demo','示范若带事实瑕疵会怎样','Flawed Answers Inside SFT'],
    ['every','每条答案必须绝对正确吗？','Must Every Answer Be Right?'],
  ]);
  const input=b.fade('input'), output=b.fade('demo'), doubt=b.fade('fact');
  const pair=b.fade('pairs');
  g.glass([242,242,456,430],P.blue,mix(.5,.91,pair));
  g.glass([848,242,830,430],P.purple,mix(.35,.85,pair));
  type(g,'Prompt',282,321,43,1,'left');
  type(g,'x',470,452,72,mix(.48,1,input));
  type(g,'Instruction',470,581,29,b.fade('student'));
  type(g,'Demonstration',896,321,43,1,'left');
  type(g,'y',1617,321,42);
  g.line([727,454,mix(727,815,pair),454],P.white,3,pair,true);
  g.dot(mix(731,806,travel(b,'input','demo')),454,6,P.gold,input*(1-output));
  g.line([1263,381,1263,606],P.gloss,1.5,.76);
  check(g,1055,455,27,mix(.38,1,output));
  type(g,'Clean format',1055,557,32);
  g.path([[1443,430],[1491,479]],P.coral,5,doubt);
  g.path([[1491,430],[1443,479]],P.coral,5,doubt);
  type(g,'Factual error?',1467,557,32,mix(.52,1,doubt));
  type(g,'?',960,734,87,b.fade('strict')*mix(.74,1,b.fade('matter',.3)),'center',P.gold);
  // The compositor freezes this pose and adds its single centered timer at y=831.
}

export function balance(g: Stage,b: Clock) {
  headings(g,b,[
    ['answer','糟糕示范确实会教坏模型','Bad Stuff Teaches Bad Stuff'],
    ['other','强基座仍可泛化习得格式','Base Generalizes Instruction Format'],
    ['success','格式漂亮不等事实无误','Format Success ≠ Factual Truth'],
  ]);
  const warning=travel(b,'quality','bad'), general=travel(b,'base','general');
  const slope=.065*warning-.10*general+.035*travel(b,'format','truth');
  const y=(x:number)=>348+(960-x)*slope;
  g.line([370,y(370),1550,y(1550)],P.white,5,1,false,true);
  g.path([[870,722],[960,369],[1050,722],[870,722]],P.gold,3,1,true);
  g.dot(960,348,12,P.gold,1,true);
  // The same coral fragment survives copying into a neatly aligned response.
  for(let i=0;i<5;i++) {
    const color=i===2?P.coral:P.lightCyan;
    const j=(i*7)%3;
    g.data([384+65*i,177+j*4,40,12],color,.84*b.fade('tension'));
    const ordered=travel(b,'odd','format');
    g.data([1248+65*i,mix(177+j*4,177,ordered),40,12],color,.84*b.fade('odd'));
  }
  for(const [x,color,side] of [[529,P.coral,0],[1391,P.cyan,1]] as const) {
    const hook=y(x);
    g.dot(x,hook,7,color);
    g.path([[x-256,hook+193],[x,hook+19],[x+256,hook+193]],color,2,.85);
    const top=hook+193;
    g.glass([x-277,top,554,141],color,.9);
    type(g,side?'Instruction format':'Training content',x,top+42,35);
    type(g,side?'Strong base generalization':'Highest-quality demonstrations',x,top+102,26);
    const cue=side?'format':'bad';
    g.line([x-274,top+160,x+274,top+160],color,3,b.fade(cue));
  }
  type(g,'Factual accuracy',529,233,35,1);
  type(g,'Following instructions',1391,233,35,1);
  g.line([250,279,806,279],P.coral,2,.72,false,true);
  g.line([1114,279,1670,279],P.cyan,2,.72,false,true);
  type(g,'Clean format  ≠  verified facts',960,810,40,b.fade('truth'));
}
