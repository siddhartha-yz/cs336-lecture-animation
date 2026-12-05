import {Clock, Stage, P, ease, mix, headings, type, source, code, ruleLines, bracket, travel, type Point} from './drawing';

export function alpaca(g: Stage,b: Clock) {
  headings(g,b,[
    ['turn','52,000 条自然指令蒸馏','52K Demos From text-davinci-003'],
    ['base','搭配初代 7B 参数 LLaMA 底座','Fine-Tuned on LLaMA 7B'],
    ['unlock','首次低成本复现对话灵动感','Unlocked ChatGPT-Like Behavior'],
  ]);
  const distill=b.fade('distill'), base=b.fade('base'), reply=b.fade('reply');
  type(g,'Stanford Alpaca',249,235,46,mix(.6,1,b.fade('alpaca')),'left');
  type(g,'2023',847,235,31,1,'right');
  g.glass([246,315,599,134],P.purple,.83);
  type(g,'Teacher',280,357,27,1,'left');
  code(g,'text-davinci-003',281,407,33,mix(.65,1,b.fade('teacher')));
  // Multiple demonstrations flow through a throat into the same pretrained base.
  const jet=travel(b,'distill','base');
  for(let i=0;i<5;i++) {
    const x=297+56*i;
    g.path([[x,474],[x,509],[mix(x,479+i*14,jet),mix(509,591,jet)]],P.purple,2.5,mix(.32,1,distill));
  }
  type(g,'52K',724,513,61,b.fade('demos'));
  type(g,'Natural demos',725,577,27,b.fade('demos'));
  g.glass([246,620,599,129],P.blue,mix(.52,1,base));
  type(g,'Base',280,682,28,1,'left');
  type(g,'LLaMA 7B',607,684,48,1);
  g.path([[871,685],[945,685],[945,535],[995,535]],P.green,3,b.fade('combine'));
  g.line([956,535,995,535],P.green,3,b.fade('combine'),true);
  g.glass([1021,224,652,522],P.green,mix(.38,.94,reply));
  type(g,'Give 3 health tips',1067,301,37,mix(.61,1,b.fade('sample')),'left');
  g.line([1066,362,1627,362],P.green,2,.85);
  const tips=[['diet','Diet'],['exercise','Exercise'],['sleep','Sleep']] as const;
  tips.forEach(([cue,label],i)=>{
    const y=433+i*91, a=b.fade(cue);
    type(g,String(i+1),1071,y,29,a,'left',P.gold);
    type(g,label,1154,y,38,a,'left');
    g.line([1394,y,1606,y],P.green,2,a*.66);
  });
  bracket(g,1000,204,694,561,P.gold,b.fade('unlock'));
  type(g,'Conversational reply',1346,808,28,b.fade('chat'));
  source(g,'Taori et al., 2023 · Alpaca');
}

const nodes: Point[]=[[326,502],[505,374],[505,621],[708,309],[708,445],[708,601],[708,697]];
const parent=[0,0,0,1,1,2,2];
function branches(g: Stage,xShift: number,yShift: number,scale: number,growth: number,
    ink: string, a: number) {
  nodes.forEach(([x,y],i)=>{
    const [px,py]=nodes[parent[i]];
    const t=i===0?1:Math.max(0, Math.min(1, growth*2-(i>2?1:0)));
    const on=a*t;
    const sx=(v:number)=>xShift+v*scale, sy=(v:number)=>yShift+v*scale;
    if(i) g.path([[sx(px),sy(py)],[sx(mix(px,x,t)),sy(mix(py,y,t))]],ink,2.4,on);
    g.dot(sx(x),sy(y),i===0?12:8,ink,on,true);
  });
}

export function openAssistant(g: Stage,b: Clock) {
  headings(g,b,[
    ['spark','志愿众包打造纯人工语料','Human Volunteer Crowdsourcing'],
    ['trees','逾 10,000 棵对话树与 161,443 条消息','>10K Trees / 161,443 Messages'],
    ['units','严分单条消息与整棵对话树','Keep Messages vs Trees Distinct'],
  ]);
  const sheet=b.fade('paper',.75)*(1-b.fade('return',.75));
  const dark=1-sheet, growth=.35*travel(b,'spark','volunteers')+.65*travel(b,'volunteers','project');
  type(g,'OpenAssistant',245,234,48,dark,'left');
  type(g,'Conversation tree',245,780,30,dark,'left');
  branches(g,0,0,1,growth,P.cyan,dark);
  // Typographic traces on each branch are separate authored replies.
  const rich=travel(b,'return','rich');
  for(const [i,y] of [309,445,601,697].entries()) {
    const on=b.fade('human')*dark;
    const end=1110+i*55;
    g.line([739,y,end-44,y],P.lightCyan,2,on*.65);
    ruleLines(g,end,y-17,[mix(119,270,rich),mix(70,196,rich)],32,P.white,on*.88,3);
  }
  g.line([244,259,1674,259],P.axis,1.5,dark,false,true);
  g.paper([233,206,1454,564],sheet);
  const paperText=(s:string,x:number,y:number,size:number,a=1)=>{
    type(g,s,x,y,size,sheet*a,'left',P.bg);
  };
  paperText('OpenAssistant Conversations',276,275,49);
  g.line([276,337,1642,337],P.bg,1,sheet*.7);
  // One shared root stays visible as the unit of account changes.
  branches(g,81,172,.68,1,P.bg,sheet);
  const one=b.fade('message')*(1-b.fade('tree')), whole=b.fade('tree');
  bracket(g,537,448,52,54,P.gold,one*sheet);
  bracket(g,273,355,326,328,P.gold,whole*sheet);
  g.line([677,372,677,669],P.axis,1,sheet);
  paperText('over 10,000',737,411,60,b.fade('trees'));
  paperText('complete annotated conversation trees',739,483,33,b.fade('trees'));
  paperText('161,443',737,573,62,b.fade('total'));
  paperText('messages',740,639,34,b.fade('total'));
  g.text('Köpf et al., 2023',1641,724,22,'source',{color:P.bg,align:'right',a:sheet});
}

export function nemotron(g: Stage,b: Clock) {
  headings(g,b,[
    ['today','正文与工具调用双轨并行','Text Alongside Tool Calls'],
    ['invoke','todowrite 标记待办进行中','todowrite: AGENTS.md in_progress'],
    ['years','从闲聊文本迈向结构化行动','From Chat Prose to Actions'],
  ]);
  const card=b.fade('card');
  type(g,'Nemotron-SFT-OpenCode-v1',960,224,44,card);
  type(g,'Software agents',960,224,44,b.fade('agent')*ease((b.row.cues.card-b.frame)/20));
  const turn=b.fade('assistant');
  const x=960, split=travel(b,'assistant','channel');
  g.line([x,273,x,310],P.gloss,2,1);
  for(const center of [568,1352]){
    const end=mix(x,center,split);
    g.path([[x,310],[end,310],[end,mix(310,360,split)]],P.gloss,2.3,mix(.5,1,turn),true);
  }
  g.glass([241,383,656,359],P.blue,.9);
  g.glass([1023,383,656,359],P.gold,mix(.27,.94,b.fade('channel')));
  code(g,'assistant.content',285,451,34);
  code(g,'tool_calls',1067,451,34,mix(.54,1,b.fade('channel')));
  g.line([285,506,851,506],P.lightCyan,1.5,.87);
  g.line([1067,506,1634,506],P.gold,1.5,mix(.32,1,b.fade('channel')));
  const example=b.fade('file');
  type(g,'Inspect AGENTS.md',285,571,33,example,'left');
  type(g,'Chat prose',285,571,33,b.fade('shift')*(1-b.fade('card')),'left');
  const task=b.fade('todo')*(1-b.fade('card'));
  g.rect([1068,552,31,31],P.gold,2,task);
  type(g,'To-do list',1131,568,31,task,'left');
  ruleLines(g,285,643,[450,331],39,P.lightCyan,mix(.46,1,b.fade('content')),3);
  const tool=b.fade('tool'), file=b.fade('file'), status=b.fade('progress');
  code(g,'todowrite(',1070,555,28,tool);
  code(g,'AGENTS.md',1131,621,27,file);
  type(g,'→',1329,621,32,status);
  code(g,'in_progress',1377,621,26,status);
  code(g,')',1070,683,28,tool);
  const history=b.fade('templates')*(1-b.fade('parallel'));
  type(g,'Benchmark template',615,800,28,history);
  type(g,'→',960,800,28,history);
  type(g,'Chat prose',1324,800,28,b.fade('prose')*history);
  const shared=travel(b,'parallel','speechEnd');
  g.path([[569,769],[569,790],[mix(569,915,shared),790]],P.cyan,2.5,b.fade('parallel'),true);
  g.path([[1351,769],[1351,790],[mix(1351,1005,shared),790]],P.gold,2.5,b.fade('parallel'),true);
  type(g,'+',960,790,35,b.fade('parallel'));
  source(g,'NVIDIA, 2026 · CC BY 4.0 (Adapted)');
}
