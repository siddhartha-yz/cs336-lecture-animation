import {Stage, Clock, P, cue, ink, tile, field, trace, ramp, mix} from './ink';

export function routes(g: Stage, b: Clock) {
  const climb = cue(b,'launch',218), bridge = cue(b,'compare',110);
  ink(g,'同期双雄 · R1 & Kimi k1.5',960,150,40);
  g.line([248,438,1672,438],P.gold,2,.87,false,true,true);
  ink(g,'OpenAI o1',960,399,29,P.gold);
  [438,1482].forEach((x,i)=>{
    const color = i ? P.purple : P.cyan, h = mix(115,335,climb);
    g.glass([x-165,245,330,378],color);
    for(let j=0;j<5;j++){
      const top = 604-(j+1)*h/5;
      g.data([x-100+j*8,top,200-j*16,h/5-6],color);
    }
    g.line([x-185,630,x+185,630],color,4,1,false,true);
    ink(g,i?'Kimi k1.5':'DeepSeek-R1',x,689,37);
    ink(g,i?'平方替代目标':'GRPO',x,747,26,color,i?cue(b,'algorithm'):1);
  });
  trace(g,[[606,536],[750,536],[808,489],[1112,489],[1170,536],[1314,536]],bridge,P.lightCyan);
  ink(g,'课程披露 · Curriculum Details',960,552,25,P.green,cue(b,'curation'));
  ink(g,'精细难度筛选',960,605,23,P.gloss,cue(b,'curation'));
  ink(g,'独立路径 · Non-GRPO Route',960,683,25,P.purple,cue(b,'algorithm'));
}

export function guesses(g: Stage, b: Clock) {
  const drop=cue(b,'drop',85), test=cue(b,'best'), hit=cue(b,'hit'), eject=cue(b,'discard',90);
  ink(g,'Kimi §2.1',450,196,36,P.lightCyan);
  ink(g,'去选择题 · Drop Multiple Choice',451,311,26);
  ink(g,'无链8猜 · No-CoT Best-of-8',451,471,27);
  ink(g,'淘汰易题 · Filter Out Guesses',451,667,27);
  // Two samples pass through the same eight-trial gate. One row has
  // a single hit and branches outward, the other falls into the deep pool.
  g.path([[692,211],[1670,211],[1584,339],[778,339],[692,211]],P.blue,3,1,true);
  for(let i=0;i<12;i++){
    const x=775+i*73;
    const removed=i%4===1;
    tile(g,x+(removed?54*drop:0),265+(removed?-60:27)*drop,38,22,
      removed?P.coral:P.lightCyan,removed?1-.84*drop:1);
  }
  g.line([1180,339,1180,388],P.lightCyan,3,1,true);
  g.glass([780,401,806,137],P.blue);
  for(let i=0;i<8;i++){
    const x=854+i*93, pulse=ramp(b,b.row.cues.direct+i*18,24);
    for(const y of [444,497]){
      g.rect([x-21,y-14,42,28],P.axis,2,1,true);
      tile(g,x,y,35,21,P.cyan,pulse);
      if(i===4 && y===444)tile(g,x,y,35,21,P.green,hit);
    }
  }
  ink(g,'8 次直接作答',1278,369,22,P.lightCyan,test);
  trace(g,[[1586,444],[1666,444],[1666,591],[1495,591]],eject,P.coral);
  ink(g,'命中 ≥ 1/8',1380,591,26,P.coral,hit);
  trace(g,[[1179,538],[1179,635]],eject,P.green);
  field(g,[863,654,631,90],'0/8 命中   →   保留深思题',P.green,30,eject);
}

export function difficulty(g: Stage, b: Clock) {
  const easy=cue(b,'easy',85), hard=cue(b,'impossible',85), mid=cue(b,'middle',145);
  ink(g,'双向裁剪 · Two-Sided Pruning',960,159,39);
  const x0=260, step=50, base=490;
  for(let i=0;i<28;i++){
    const side=i<7?easy:i>20?hard:0, height=48+i*4.4;
    g.data([x0+i*step,base-height+22*side,40,height],i<7?P.blue:i>20?P.coral:P.green,1-.78*side);
  }
  const left=mix(259,599,easy), right=mix(1649,1301,hard);
  [left,right].forEach(x=>{
    g.line([x,272,x,509],P.gold,2.5,1,false,true);
    tile(g,x,273,16,12,P.gold);
  });
  ink(g,'可猜中',410,548,26,P.lightCyan);
  ink(g,'黄金中带 · Medium Difficulty',950,548,22,P.green);
  ink(g,'无奖励信号',1509,548,22,P.coral);
  trace(g,[[633,378],[805,351],[996,329],[1264,298]],mid,P.green);
  // Both instruments stay on the bench as the narration distinguishes
  // the direct-guess screen from the online full-chain measurement.
  for(const x of [245,687]){
    g.rect([x,667,406,84],P.axis,1.5,1,true);
    for(let j=0;j<8;j++)tile(g,x+43+j*46,771,27,5,x===245?P.blue:P.green,.82);
  }
  ink(g,'口径区分 · No-CoT vs. Full-CoT',677,622,28,P.white,cue(b,'screen'));
  field(g,[245,667,406,84],'直接猜测   0/8',P.blue,29,cue(b,'screen'));
  field(g,[687,667,406,84],'完整推理   成功率',P.green,28,cue(b,'full'));
  ink(g,'§2.2   冷启动',1440,622,29,P.gold,cue(b,'warmup'));
  field(g,[1196,667,490,84],'提示工程 + 已验证的长链',P.gold,26,cue(b,'warmup'));
  ink(g,'教师来源未披露',1441,796,22,P.gloss,cue(b,'teacher',20));
}
