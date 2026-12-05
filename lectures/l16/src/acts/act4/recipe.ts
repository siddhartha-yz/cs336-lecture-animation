import {Stage,Clock,P,on,mix,ease,anchor,text,cell,gear,arrow,packet,type XY} from './ink';

export function reproducible(g:Stage,b:Clock){
  const parity=on(b,'parity'), open=on(b,'engine',108), publish=on(b,'publish',130);
  anchor(g,'开源破局 · Open RLVR Wave',960,158,36);
  // The sealed casing exposes the output terminals only.
  g.glass([224,252,512,368],P.gloss);
  for(const x of [246,714])for(const y of [274,598])g.dot(x,y,5,P.axis);
  text(g,'OpenAI o1',480,317,41);
  const bow:XY[]=Array.from({length:25},(_,i)=>{
    const t=Math.PI*i/24;
    return [480-47*Math.cos(t),439-60*Math.sin(t)];
  });
  g.path(bow,P.gloss,10,1,true);
  g.data([411,437,138,72],P.axis);
  g.dot(480,461,8,P.white);g.line([480,461,480,480],P.white,6);
  text(g,'长思考链   /   数学高分',480,561,25,P.gloss,mix(.66,1,parity));
  g.line([480,620,480,658],P.gloss,3);
  g.line([480,658,1041,658],P.gloss,2);
  text(g,'可观察的输出',646,704,25,P.gloss);
  // Lid lifts away from a real transmission; gears share a pitch and counterrotate.
  g.glass([829,252,862,368],P.cyan);
  text(g,'DeepSeek-R1',1258,312,41);
  anchor(g,'可复现配方 · Reproducible GRPO',1170,366);
  const phase=b.frame*.0015+publish*.65;
  gear(g,1050,492,75,phase,P.cyan);
  gear(g,1170,492,57,-phase*75/57+.13,P.lightCyan);
  gear(g,1262,492,43,phase*75/43,P.gold);
  const lift=28*open;
  g.path([[906,451],[906,430-lift],[1357,430-lift],[1383,451-lift]],P.cyan,3,.7,true);
  text(g,'GRPO',1110,583,30,P.lightCyan);
  const port:XY[]=[[1320,492],[1392,492],[1392,451],[1430,451]];
  arrow(g,port,P.green);packet(g,port,on(b,'run',61),P.gold);
  cell(g,1541,451,194,64,'课堂复现',P.green,24);
  arrow(g,[[1392,492],[1392,550],[1430,550]],P.purple);
  cell(g,1541,550,194,64,'小模型蒸馏',P.purple,24,mix(.64,1,on(b,'distill')));
  g.line([1541,620,1541,650],P.purple,3);
  anchor(g,'蒸馏红利 · Distillation Insights',1500,704,22,P.white);
  packet(g,[[480,625],[480,658],[1041,658]],on(b,'wave',180),P.lightCyan);
}

export function outcome(g:Stage,b:Clock){
  anchor(g,'放弃过程 · Drop Process Labels',654,168,22);
  anchor(g,'纯结果核验 · Pure Outcome Reward',1512,168,22);
  g.glass([225,235,1070,394],P.purple);
  g.glass([1330,235,365,394],P.green);
  text(g,'DeepSeekMath   /   1.3B',748,293,32);
  text(g,'DeepSeek-R1',1512,293,32);
  const begin=328, pitch=202, railY=522;
  g.line([begin,railY,1512,railY],P.lightCyan,5,1,false,true);
  for(let i=0;i<5;i++){
    const x=begin+i*pitch;
    const remove=ease((b.frame-b.row.cues.remove-i*30)/70);
    const a=1-remove, y=395-24*remove;
    g.path([[x-44,y+17],[x-44,y-25],[x+44,y-25],[x+44,y+17]],P.purple,4,a,true);
    g.data([x-25,y-10,50,24],P.purple,a);
    g.line([x,y+18,x,railY-20],P.purple,2,a,false,false,true);
    g.data([x-14,railY-14,28,28],P.blue);
    text(g,String(i+1),x,577,24,P.gloss);
    const sweep=on(b,'steps',170);
    packet(g,[[x,y+12],[x,railY-20]],sweep,P.purple,5);
  }
  g.data([1490,railY-22,44,44],P.green);
  text(g,'6',1512,577,24,P.gloss);
  const checked=on(b,'correct',42);
  g.rect([1457,346,110,106],P.green,4,1,true);
  g.path([[1478,400],[1502,421],[1545,372]],P.green,8,mix(.48,1,checked),true);
  g.line([1512,452,1512,492],P.green,3);
  packet(g,[[begin,railY],[1512,railY]],on(b,'outcome',164),P.gold);
  anchor(g,'扩展减负 · Scalable Simplicity',960,702,31);
  text(g,'逐步批改器退出，证明轨迹保留',960,770,25,P.gloss,on(b,'remove',150));
}

export function rules(g:Stage,b:Clock){
  const skip=on(b,'skip'), accuracy=on(b,'accuracy'), format=on(b,'format');
  anchor(g,'跳过冷启 · No Cold-Start SFT',473,182,28);
  g.rect([278,250,390,85],P.axis,2,1,false,true);
  text(g,'冷启动长链 SFT',473,293,27,P.gloss);
  g.line([325,322,622,263],P.coral,3,skip);
  cell(g,473,498,438,136,'DeepSeek-V3-Base',P.cyan,35);
  const drive:XY[]=[[693,498],[810,498]];
  arrow(g,drive,P.cyan);packet(g,drive,on(b,'base',86),P.gold);
  gear(g,909,498,83,on(b,'grpo',400)*1.6,P.gold);
  text(g,'纯 GRPO',909,659,31,P.gold);
  text(g,'DeepSeek-R1-Zero',473,660,30,P.lightCyan);
  const terminal=(y:number,c:string,a:number)=>{
    const path:XY[]=[[1005,498],[1080,498],[1080,y],[1175,y]];
    arrow(g,path,c);packet(g,path,a,c);
    g.dot(1196,y,14,P.white,1,true);
    g.dot(1196,y,11,c,mix(.5,1,a),true);
  };
  terminal(330,P.green,accuracy); terminal(603,P.cyan,format);
  g.glass([1228,229,461,198],P.green);
  anchor(g,'准确奖励 · Accuracy Reward',1459,288,27);
  text(g,'最终答案 = 标准解？',1459,366,31,P.green);
  g.glass([1228,499,461,211],P.cyan);
  anchor(g,'格式标签 · Thinking Tag Format',1459,555,25);
  text(g,'<think> … </think>',1459,620,30,P.lightCyan);
  text(g,'标签界定思考区间',1459,674,23,P.gloss);
  text(g,'格式合规仍需独立核对答案',1459,776,24,P.gloss,on(b,'caveat'));
}
