import {Clock,Stage,P,cue,field,ink,mix,ramp,tile,trace,tick,type Point} from './ink';

export function schedule(g:Stage,b:Clock) {
  const climb=cue(b,'curriculum',196),sample=cue(b,'sampling'),master=cue(b,'masters',105);
  const retire=cue(b,'retire',93);
  ink(g,'难度课程 · Easy-to-Hard Curriculum',527,180,22,P.lightCyan);
  ink(g,'优先采样 · P(i) ∝ 1 − sᵢ',1304,180,22,P.green);
  const cx=525,cy=469,r=196;
  const dial=(t:number,rad:number):Point=>{
    const a=Math.PI*(1.18-1.35*t);
    return [cx+rad*Math.cos(a),cy-rad*Math.sin(a)];
  };
  const rim=Array.from({length:65},(_,i)=>dial(i/64,r));
  g.path(rim,P.blue,3,1,true);
  for(let j=0;j<=16;j++)g.path([dial(j/16,r+7),dial(j/16,r-8)],P.lightCyan,2,.8,true);
  for(let j=0;j<5;j++){
    const h=25+22*j;
    g.data([cx-136+j*55,cy+73-h,44,h],P.blue,.55+.45*ramp(b,b.row.cues.curriculum+j*34,34));
  }
  g.path([dial(climb,r-35),dial(climb,r-12)],P.gold,6,1,true);
  g.dot(...dial(climb,r),7,P.gold,1,true);
  ink(g,'易',324,609,26,P.lightCyan);
  ink(g,'难',723,609,26,P.gold);
  g.glass([864,240,816,420],P.blue);
  ink(g,'题目',962,281,22);
  ink(g,'成功率 sᵢ',1177,281,22);
  ink(g,'采样权重 1 − sᵢ',1488,281,22);
  const levels=[.65,.48,.6,.34,.26,.14];
  levels.forEach((initial,i)=>{
    const u=i===0?mix(initial,1,master):initial, y=332+i*55;
    const a=i===0?1-retire:1;
    ink(g,'Q'+(i+1),962,y,24,P.white,a);
    g.rect([1064,y-9,226,18],P.axis,1.5,a,true);
    g.data([1065,y-8,224*u,16],P.green,a);
    g.rect([1380,y-9,222,18],P.axis,1.5,sample*a,true);
    g.data([1381,y-8,220*(1-u),16],P.gold,(1-u>0?1:0)*sample*a);
  });
  g.rect([1077,686,545,95],P.axis,1.5,1,true,true);
  ink(g,'已掌握题目',1349,735,26,P.gloss,1-retire);
  trace(g,[[1630,332],[1717,332],[1717,734],[1637,734]],retire,P.green,3);
  field(g,[1077,686,545,95],'Q1    sᵢ = 1.0     权重 = 0',P.green,31,retire);
  ink(g,'自动退役 · Retire at sᵢ = 1',690,737,30,P.green,retire);
}

export function oracle(g:Stage,b:Clock) {
  const ref=cue(b,'reference',65),send=cue(b,'synthesize',102);
  const agree=cue(b,'consistent',103),reject=cue(b,'filter',80);
  ink(g,'合成测例 · Synthesize Tests',439,186,22,P.lightCyan);
  ink(g,'参考程序 · Reference Solutions',961,186,22);
  ink(g,'共识筛选 · Cross-Oracle Consistency',1475,186,22,P.green);
  g.glass([248,348,352,227],P.blue);
  ink(g,'单元测试生成器',424,396,28);
  for(let i=0;i<5;i++){
    const x=328+i*46;
    tile(g,x,471,32,45,i===4?P.purple:P.lightCyan);
    g.line([x-8,465,x+8,465],P.bg,2);
    g.line([x-8,475,x+4,475],P.bg,2);
  }
  const ys=[310,470,630];
  ys.forEach((y,i)=>{
    const path:Point[]=[[600,470],[700,470],[700,y],[796,y]];
    g.path(path,P.axis,2,1,true);
    trace(g,path,send,P.cyan);
    g.glass([807,y-47,326,94],P.blue);
    ink(g,'参考提交 '+(i+1),970,y,28,P.white,.45+.55*ref);
    g.line([1133,y,1268,y],P.axis,2,1,false,true);
    tile(g,1199,y-12,17,13,P.green,agree);
    tile(g,1233,y+12,17,i===2?28:13,i===2?P.coral:P.purple,reject);
    g.path([[1268,y],[1268,470],[1307,470]],P.axis,2,.8,true);
  });
  g.glass([1320,317,348,297],P.green);
  ink(g,'输出一致性',1494,362,27);
  tick(g,1381,442,agree);
  ink(g,'全同   入库',1510,442,25,P.green,agree);
  g.line([1373,525,1389,541],P.coral,3,reject);
  g.line([1389,525,1373,541],P.coral,3,reject);
  ink(g,'分歧   剔除',1510,534,25,P.coral,reject);
  g.path([[1494,614],[1494,718],[1160,718]],P.green,2.5,.9,true);
  for(let i=0;i<4;i++)tile(g,1145-i*33,718,22,31,P.green,.5+.5*agree);
  ink(g,'跑完不崩溃 ≠ 答案正确',960,792,34,P.gold,cue(b,'oracle'));
}

export function strings(g:Stage,b:Clock) {
  const eq=cue(b,'identical',55),fail=cue(b,'literal'),boxed=cue(b,'boxed');
  ink(g,'代数等价 · a² − 4 vs (a+2)(a−2)',960,155,34);
  field(g,[290,227,503,121],'a² − 4',P.blue,55);
  field(g,[1127,227,503,121],'(a + 2)(a − 2)',P.purple,49);
  ink(g,'=',960,282,57,P.green,eq,'formula');
  trace(g,[[542,348],[542,385],[1378,385],[1378,348]],eq,P.green);
  ink(g,'字符失灵 · String Match Fails',516,464,27,P.coral,fail);
  const left=['a','²','−','4'],right=['(','a','+','2'];
  for(let i=0;i<4;i++){
    const x=938+i*110;
    field(g,[x,430,82,57],left[i],P.blue,25);
    field(g,[x,519,82,57],right[i],P.purple,25);
    g.line([x+34,497,x+46,509],P.coral,2.8,fail);
    g.line([x+46,497,x+34,509],P.coral,2.8,fail);
  }
  ink(g,'…',1422,548,34,P.gloss);
  ink(g,'方框变体 · LaTeX Boxed Edge Cases',960,638,29,P.gloss,boxed);
  const variants=[
    [265,'\\boxed{42}',P.green,boxed],
    [757,'42',P.coral,cue(b,'omit')],
    [1249,'\\boxed{x = 42 cm}',P.coral,cue(b,'extra')],
  ] as const;
  variants.forEach(([x,value,color,a])=>{
    g.rect([x,697,406,87],P.axis,1.5,1,true);
    field(g,[x,697,406,87],value,color,31,a);
  });
}

export function judge(g:Stage,b:Clock) {
  const loop=cue(b,'return',117),open=cue(b,'inside',115),training=cue(b,'traces',72);
  const input=cue(b,'input',93);
  ink(g,'验证深水 · Hard “V” in RLVR',960,143,36,P.gold);
  const arc:Point[]=[];
  for(let i=0;i<=50;i++){
    const t=i/50;
    arc.push([mix(417,1499,t),297-93*Math.sin(Math.PI*t)]);
  }
  trace(g,arc,loop,P.gold,3);
  g.line([1481,291,1499,297],P.gold,3,loop,true);
  ink(g,'摆脱奖励模型',418,333,26,P.gloss);
  ink(g,'验证器内再训练裁判',1500,341,26,P.gold,open);
  ink(g,'语义等价 · Equivalence Verifier',978,355,26,P.lightCyan);
  g.glass([695,410,563,272],P.purple);
  const sockets=[463,541,619];
  ['题目','参考解','候选解'].forEach((name,i)=>{
    const y=sockets[i], a=.45+.55*input;
    field(g,[270,y-26,230,52],name,P.blue,24,a);
    g.line([500,y,682,y],P.axis,2,1,false,true);
    trace(g,[[503,y],[679,y]],ramp(b,b.row.cues.input+i*22,56),P.lightCyan,4);
  });
  ink(g,'CoT 等价裁判',970,452,34,P.white,open);
  // The same unit collects many judgment traces. The small lattice is
  // an illustration of the judge, without asserting a layer count.
  for(let i=0;i<3;i++){
    const y=516+i*52;
    for(let j=0;j<2;j++){
      const yy=542+j*52;
      g.line([820,y,963,yy],P.purple,2,open*.8,false,true);
      g.line([963,yy,1121,568],P.purple,2,open*.8,false,true);
    }
  }
  for(let i=0;i<3;i++)tile(g,820,516+i*52,21,16,P.lightCyan,open);
  for(let i=0;i<2;i++)tile(g,963,542+i*52,28,23,P.purple,open);
  tile(g,1121,568,32,32,P.green,open);
  trace(g,[[1258,547],[1383,547]],input,P.green);
  g.rect([1408,495,263,104],P.axis,2,1,true);
  field(g,[1408,495,263,104],'等价裁决',P.green,31,input);
  ink(g,'约 800K 判例 · ~800K CoT Judge Traces',960,746,30,P.purple,training);
  ink(g,'同等量级的经典裁判训练集',960,802,23,P.gloss,cue(b,'classic'));
}
