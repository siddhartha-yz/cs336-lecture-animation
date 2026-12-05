import {P, Stage, Clock, anchor, glassLabel, enter, mix, sheet, text, tower, wire} from './ink';

export function repository(g:Stage,b:Clock){
  const model=enter(b,'model'),base=enter(b,'base'),data=enter(b,'data');
  const middle=enter(b,'middle'),scale=enter(b,'tokens'),join=enter(b,'join',105);
  const retrieve=enter(b,'retrieve',56);
  glassLabel(g,[630,152,660,66],'Qwen3-Coder-Next',P.cyan,38,mix(.72,1,model));
  text(g,'底座  Qwen3-Next',960,260,25,base,P.lightCyan);
  anchor(g,'中期筑基 · Agent Mid-Training',1420,322,25,mix(.58,1,middle));
  // The spaces between files physically close, leaving their seams on the same reel.
  for(let i=0;i<6;i++){
    const x=mix(260+i*198,320+i*174,join);
    const y=364+(1-join)*[15,-10,7,-12,5,-7][i];
    g.glass([x,y,174,144],P.blue,.88);
    sheet(g,x+19,y+16,68,104,P.lightCyan,mix(.65,1,data),i);
    for(let j=0;j<3;j++)g.data([x+104,y+48+j*18,44-j*7,6],P.cyan,mix(.59,1,data));
  }
  g.line([248,538,1510,538],P.cyan,8,mix(.38,1,join),false,true);
  wire(g,[[248,538],[1506,538]],P.lightCyan,b.frame,join);
  tower(g,1595,543,133,P.cyan,mix(.64,1,middle));
  anchor(g,'仓库串联 · ~600B Repo Tokens',865,605,38,mix(.54,1,scale));
  // PR retrieval taps a particular seam in the same repository and rejoins the model.
  glassLabel(g,[244,682,112,60],'PR',P.green,30);
  wire(g,[[356,712],[540,712],[540,648],[633,648],[633,548]],P.green,b.frame,retrieve,.12);
  wire(g,[[1282,550],[1282,712],[1595,712],[1595,562]],P.green,b.frame,retrieve,.51);
  anchor(g,'上下文检索 · PR Repo Retrieval',922,716,30,mix(.55,1,retrieve));
}

const feeds=[
  ['网页图文代码 → Markdown','web'],['合成单轮编程问答','qa'],['开源智能体的工具轨迹','trace'],
  ['常规指令数据','instruction'],['代码片段的中间补全','fim'],
] as const;

export function experience(g:Stage,b:Clock){
  anchor(g,'轨迹预读 · Recorded Agent Traces',474,177,31);
  const passive=enter(b,'passive');
  feeds.forEach(([name,cue],i)=>{
    const y=263+i*91,k=enter(b,cue),color=i===2||i===4 ? P.green : P.lightCyan;
    g.glass([221,y-31,515,62],color,.93);
    // Each lane carries its own shape: prefix / hole / suffix for FIM, sequential events for traces.
    for(let j=0;j<3;j++){
      const box:[number,number,number,number]=[247+j*32,y-10,24,20];
      if(i===4&&j===1)g.rect(box,P.gold,2,1,false,true);
      else g.data(box,color,mix(.52,1,k));
    }
    text(g,name,532,y,26);
    wire(g,[[738,y],[815,y],[922,444+(i-2)*25],[972,444+(i-2)*25]],color,b.frame,k,i*.16);
  });
  anchor(g,'中间补全 · Fill-in-the-Middle',478,722,28);
  g.glass([972,322,333,245],P.cyan);
  text(g,'Qwen3-Coder-Next',1138,370,29);
  tower(g,1138,523,150,P.cyan);
  wire(g,[[1305,445],[1430,445]],P.lightCyan,b.frame,passive);
  g.line([1445,339,1445,554],P.gold,5,1,false,true);
  for(let j=0;j<6;j++)g.line([1434,351+j*37,1456,339+j*37],P.gold,3,.85);
  text(g,'下一词元预测',1570,399,25,mix(.60,1,passive));
  text(g,'尚未交互拿奖',1570,481,25,mix(.60,1,passive),P.gold);
  anchor(g,'阶段界限 · Passive Before Live RL',1400,649,26);
}

const domains=['Web Dev','UX (Tool Formats)','Single-Turn QA','Software Engineering'];
const colors=[P.cyan,P.purple,P.green,P.magenta];
export function experts(g:Stage,b:Clock){
  const branch=enter(b,'branch'),distill=enter(b,'distill',65);
  anchor(g,'4 路专家 · 4 Domain Experts',861,162,34);
  tower(g,366,516,182,P.cyan);
  text(g,'Qwen3-Next',366,575,32);
  for(let i=0;i<4;i++){
    const y=270+i*105,c=colors[i];
    const k=enter(b,['web','ux','qa','swe'][i]);
    wire(g,[[459,476],[526,476],[630,y],[680,y]],c,b.frame,branch,i*.2);
    g.glass([680,y-38,409,76],c);
    g.data([704,y-18,10,36],c);
    text(g,domains[i],887,y,27,mix(.63,1,k));
    wire(g,[[1089,y],[1148,y],[1329,476],[1409,476]],P.gold,b.frame,distill,i*.22);
  }
  text(g,'各自训练 SFT / RL',884,678,26,enter(b,'sft'),P.gloss);
  tower(g,1524,521,203,P.gold,mix(.56,1,distill));
  anchor(g,'蒸馏合一 · Distill to 1 Model',1500,597,25,mix(.70,1,distill));
  anchor(g,'非权重平均 · Not Weight Averaging',950,750,29);
  text(g,'Branch-Train-Merge 类比',452,750,20,enter(b,'average'),P.gloss);
}
