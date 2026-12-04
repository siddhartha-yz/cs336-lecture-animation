import {Clock, Stage, P, anchor, bracket, ease, glass, ink, mix, on, solid, travel, until, type Color} from './drawing';

function tally(g: Stage, x: number, y: number, n: number, color: Color, a: number) {
  // Ten people or tasks per complete segment; the final segment keeps its fractional length.
  for (let i=0;i<10;i++) {
    const left = x + i*35, fraction = Math.min(1,Math.max(0,(n-i*10)/10));
    g.rect([left,y,27,12],P.axis,1,.75,true);
    solid(g,[left,y,27*fraction,12],color,a);
  }
}

export function shell(g: Stage, b: Clock) {
  const terminal = on(b,'terminal'), tasks = on(b,'tasks'), people = on(b,'people');
  glass(g,[217,211,749,328],P.cyan);
  ink(g,'Terminal-Bench 2.0',253,260,46,1,'left');
  g.line([240,304,942,304],P.cyan,1.8);
  const blink = .58+.42*(1+Math.cos(b.frame/10))/2;
  for (const [i,[command,a,cursor,end]] of ([
    ['bash',1,until(b,'system'),401],
    ['uname -s',on(b,'system'),until(b,'shell'),476],
    ['make',on(b,'shell'),until(b,'interface'),401],
    ['bash -n build.sh',on(b,'interface'),until(b,'board'),626],
  ] as const).entries()) {
    const y=341+52*i;
    ink(g,'$',254,y,31,a*mix(.72,1,on(b,'universal')),'left',P.lightCyan,'sample');
    ink(g,command,300,y,31,a,'left',P.white,'sample');
    solid(g,[end,y+10,17,4],P.lightCyan,a*cursor*blink);
  }
  anchor(g,'通用计算机终端考场','Universal Terminal Interface',219,152,32,
    mix(.72,1,terminal)*until(b,'people'));

  ink(g,'Task collection',1040,246,40,1,'left');
  g.line([1039,288,1699,288],P.blue,2,1,false,true);
  for (const [i,[n,label,color,a]] of ([
    [89,'Tasks',P.cyan,tasks], [93,'Contributors',P.gold,people],
  ] as const).entries()) {
    const y=355+117*i;
    ink(g,String(n),1041,y,65,a,'left',color,'number');
    ink(g,label,1190,y-7,32,1,'left');
    tally(g,1191,y+37,n,color,a);
  }
  anchor(g,'93 人众包 89 项任务','93 Contributors, 89 Tasks',1697,572,29,people*until(b,'week'),'right');

  ink(g,'Human time',217,636,36,1,'left');
  const x0=529, week=1654, y=661;
  g.line([x0,y,1700,y],P.white,2,1,true,true);
  // Log hours: one day is 24 h and a week is 168 h. The right end is open.
  const x = (hours: number) => x0+(week-x0)*Math.log(hours)/Math.log(168);
  for (const h of [1,2,4,8,12,24,48,72,120,168]) {
    const major = h===1 || h===24 || h===168, r=major?13:6;
    g.line([x(h),y-r,x(h),y+r],P.white,major?2:1.2,major?1:.55,false,true);
  }
  const sweep = travel(b,'hour','week');
  solid(g,[x0,y-33,(week-x0+27)*sweep,10],P.green,sweep);
  ink(g,'1 hour',x0,716,31,on(b,'hour'));
  ink(g,'1 day',x(24),716,26,on(b,'hour'));
  ink(g,'> 1 week',1697,716,32,on(b,'week'),'right');
  bracket(g,217,1699,767,-13,on(b,'interface'),P.blue);
  anchor(g,'人类耗时 1 小时至超 1 周','1 Hour to Over 1 Week',1698,805,30,on(b,'week'),'right');
}

type BoardState = {separation: number; weight: number; tasks: number; mask: number; scaffold: number};
const yRows = [388,531] as const;
function leaderboard(g: Stage, s: BoardState) {
  ink(g,'Terminal-Bench 2.0',218,144,49,1,'left');
  glass(g,[218,211,1482,401],P.blue);
  for (const [text,x] of [['Model',253],['Task set',1060],['Accuracy',1362]] as const)
    ink(g,text,x,258,34,1,'left');
  ink(g,'Agent scaffold',814,258,34,s.scaffold);
  g.line([242,303,1675,303],P.blue,2);
  g.line([242,459,600,459],P.blue,1.5);
  g.line([1026,459,1675,459],P.blue,1.5);
  for (const [i,y] of yRows.entries()) {
    ink(g,'Model X',254,y,43,1,'left');
    // Identical silhouettes in the two rows are a fingerprint of the same fixed weights.
    [20,36,24,43,30,17,35].forEach((h,j) =>
      solid(g,[463+16*j,y-h/2,10,h],P.cyan,mix(.55,1,s.weight)));
    ink(g,'89 tasks',1063,y,32,mix(.62,1,s.tasks),'left');
    g.rect([1365,y-16,283,32],P.lightCyan,1.4,.65,true);
    // Relative bar lengths only. The lecture does not publish either row's accuracy.
    solid(g,[1365,y-16,(i?247:128)*s.separation,32],i?P.gold:P.cyan,s.separation);
    const color = i ? P.gold : P.cyan;
    glass(g,[653,y-39,324,78],color,s.scaffold);
    ink(g,i?'Scaffold B':'Scaffold A',815,y,34,s.scaffold);
  }
  g.rect([632,322,366,267],P.gold,2.4,s.mask,true,true);
  ink(g,'?',815,454,100,s.mask,'center',P.gold);
  bracket(g,251,573,647,-14,mix(.4,1,s.weight),P.cyan);
  bracket(g,1050,1247,647,-14,mix(.4,1,s.tasks),P.lightCyan);
}

function questionText(g: Stage, a: number) {
  anchor(g,'为何跑出迥异准确率？','Why Different Accuracies?',1698,690,29,a,'right');
  ink(g,'Why can the very same base language model earn two genuinely different scores on the same agentic benchmark?',
    960,751,30,a,'center',P.white,'question');
}

export function sameModel(g: Stage, b: Clock) {
  const exact=on(b,'exact'), tasks=on(b,'tasks'), ask=on(b,'ask');
  leaderboard(g,{separation:travel(b,'different','score'),weight:on(b,'weights'),tasks:on(b,'identical'),mask:1,scaffold:0});
  const reading=mix(yRows[0],yRows[1],travel(b,'board','rows'));
  g.line([234,reading-16,234,reading+16],P.lightCyan,2.3,on(b,'board')*until(b,'exact'),false,true);
  anchor(g,'相同底座权重零改动','Identical Base Model',251,686,31,
    exact*until(b,'ask'));
  anchor(g,'同套终端考题并排对比','Exact Same 89 Tasks',1697,147,30,tasks,'right');
  questionText(g,ask);
  // The shared picture clock freezes this entire pose at frames-1 and owns the single
  // gold arc centered at (960,831) throughout [frames, frames+180).
}

function scaffoldDetails(g: Stage, b: Clock) {
  const tools=on(b,'tools'), retry=on(b,'retry'), context=on(b,'context');
  const top=739, base=783;
  // Keep the leaderboard's cyan A row above the gold B row in every configuration.
  // Forks are available tool paths; the loop is a retry; the last pair compares retained histories.
  ink(g,'Tool set',265,759,31,tools,'left');
  g.line([433,top,503,top],P.cyan,2,tools,false,true);
  solid(g,[501,top-6,12,12],P.cyan,tools);
  g.path([[433,base],[464,base],[480,base-12],[501,base-12]],P.gold,2,tools,true);
  g.path([[464,base],[480,base+12],[501,base+12]],P.gold,2,tools,true);
  for (const y of [base-12,base+12]) solid(g,[501,y-6,12,12],P.gold,tools);

  ink(g,'Retry',777,759,31,retry,'left');
  g.line([933,top,1010,top],P.cyan,2.4,retry,true,true);
  g.line([933,base,1010,base],P.gold,2.4,retry,true,true);
  g.path([[1001,base+7],[1001,base+22],[938,base+22],[938,base+7]],P.gold,2,retry,true);

  ink(g,'Context',1280,759,31,context,'left');
  for (let i=0;i<6;i++) solid(g,[1466+23*i,top-6,16,12],P.cyan,context);
  for (let i=0;i<3;i++) solid(g,[1466+42*i,base-6,29,12],P.gold,context);
}

export function scaffoldPair(g: Stage, b: Clock) {
  const unmask = on(b,'scaffold',39), pair = on(b,'pair');
  leaderboard(g,{separation:1,weight:1,tasks:1,mask:until(b,'scaffold',39),scaffold:unmask});
  anchor(g,'榜单实为模型加脚手架','Row = Model + Scaffold',1697,147,31,pair*until(b,'half'),'right');
  const harness=on(b,'harness');
  bracket(g,251,979,685,-15,on(b,'row')*mix(.48,1,pair));
  for (const y of yRows) g.rect([451,y-38,132,76],P.cyan,1.6,on(b,'same')*until(b,'harness'),true);
  ink(g,'( Model X, scaffold )',256,741,37,pair*until(b,'harness'),'left');
  scaffoldDetails(g,b);
  anchor(g,'工具编排重塑解决率','Harness Drives Solve Rate',1699,691,30,harness*until(b,'half'),'right');
  anchor(g,'只盯底座名漏掉一半系统','Model Alone Misses Half',1698,148,31,on(b,'half'),'right');
  // Highlight the score endpoints a second time as the speaker reads the whole system.
  const t=on(b,'rate'), pulse=4*ease(t)*(1-ease(t));
  for (const [i,y] of yRows.entries()) {
    const x=1365+(i?247:128);
    g.line([x,y-26,x,y+26],P.white,2.3,pulse,false,true);
  }
}
