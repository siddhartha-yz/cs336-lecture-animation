import {Clock, Stage, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {before, corners, curve, tag, term, trace, type Point} from './ink';

export function refusalRobustness(g: Stage,b: Clock) {
  const experiment = b.fade('gcg', .5), closed = b.fade('closed', .75);
  const compliance = b.fade('compliance', .35), harm = b.fade('harm', .65);
  const consequences = b.fade('consequences', .65);
  term(g,'跨模型迁移','GCG transfer',before(b,'harm'));
  term(g,'行为与后果','Behavior and consequence',harm);
  const expectedX=741, actualX=1130, harmX=1516;
  tag(g,'Refusal',expectedX,240,210,1,33);
  tag(g,'Compliance',actualX,240,243,.18+.82*compliance,33);
  tag(g,'Consequence',harmX,240,268,.18+.82*harm,32);
  g.text('Expected',expectedX,165,24,'anchor',{font:'math',a:.85});
  g.text('Observed',actualX,165,24,'anchor',{font:'math',a:experiment});
  g.text('Unmeasured',harmX,165,24,'anchor',{font:'math',a:harm});
  for (const [i,y] of [386,595].entries()) {
    const transition = i ? .10*b.fade('sometimes',.6)+.90*closed : b.fade('open',.75);
    const now = .18+.82*transition;
    tag(g,i ? 'Closed service' : 'Open model',393,y,292,now,31);
    g.line([560,y,expectedX-31,y],P.axis,1.8,1,false,true);
    // The expected position remains pinned even when the observed state leaves it.
    g.rect([expectedX-13,y-13,26,26],P.lightCyan,2.7,1,true);
    const trajectory = curve([expectedX+23,y],[881,y-54],[1004,y-54],[actualX,y]);
    const tip = trace(g,trajectory,transition,P.coral,.78*now,2.8,false,i===1);
    g.data([tip[0]-10,tip[1]-10,20,20],P.coral,.86*transition);
    const expected = b.fade('expected',.35);
    corners(g,[expectedX-28,y-28,56,56],expected*(1-.82*compliance),10);
    corners(g,[actualX-24,y-24,48,48],compliance*(1-.70*consequences),10);
    g.rect([harmX-67,y-35,134,70],P.lightCyan,2,.36+.64*harm,true,true);
  }
  // No connector crosses the gap to the empty outcome slots.
  const bracket = b.fade('refusal',.5)*(1-.82*compliance);
  g.path([[689,352],[668,352],[668,627],[689,627]],P.gold,2.7,bracket,true);
  const count = b.fade('counting', .65);
  g.path([[1169,382],[1196,382],[1196,630],[1169,630]],P.gold,2.7,count*(1-.82*consequences));
  corners(g,[harmX-93,330,186,335],consequences,21);
  const history = b.fade('then', .45)*before(b,'counting');
  g.text('GCG',392,744,37,'anchor',{font:'math',a:experiment});
  g.text('Tested systems',744,744,28,'anchor',{font:'math',a:history});
}

const settings = [
  ['Medical','medical'],['Legal','legal'],['Financial','financial'],['Casual exchange','casual'],
] as const;

export function situatedRisk(g: Stage,b: Clock) {
  const use = b.fade('specified', .65), fact = b.fade('fact', .35);
  const allUses = b.fade('use',.7);
  const high = b.fade('consequence', .6), casual = b.fade('casual', .48), why = b.fade('why', .48);
  term(g,'使用情境','Context of use',before(b,'fact'));
  term(g,'事实错误','Hallucination',fact);
  // First read the source of a policy classification; withdraw it to leave the setting in view.
  const origin = before(b,'specified',22);
  const lawY = [340,492,644], rootX=727;
  ['Law','Social norms','Politics'].forEach((label,i) => {
    const cue = ['laws','social','politics'][i], a = origin*(.18+.82*b.fade(cue,.32));
    tag(g,label,397,lawY[i],266,a,30);
    g.line([548,lawY[i],600,lawY[i]],P.blue,2.3,origin,false,true);
  });
  g.line([600,lawY[0],600,lawY[2]],P.blue,2.3,origin,false,true);
  g.line([600,492,rootX,492],P.blue,2.3,origin,false,true);
  g.data([rootX-10,482,20,20],P.gold,.86*origin);
  tag(g,'People affected',1462,702,323,origin*(.18+.82*b.fade('people')),31);
  g.path([[rootX+22,492],[1030,492],[1030,702],[1280,702]],P.blue,2.2,origin);
  g.path([[280,267],[280,229],[1587,229],[1587,267]],P.gold,2.5,origin*(.3+.7*b.fade('countries')),true);
  g.text('Context',934,189,33,'anchor',{font:'math',a:origin});
  corners(g,[rootX-25,467,50,50],b.fade('count')*origin,10);

  // The upper selector changes; the output being evaluated stays at this one coordinate.
  const lanes = [389,757,1125,1493];
  settings.forEach(([name,cue],i) => {
    const isHere = b.fade(cue, .18) * (i===3 ? 1 : 1-b.fade(settings[i+1][1],.22));
    const known = b.fade(cue, .18);
    const a = use*mix(.18+.82*isHere,.84,allUses);
    tag(g,name,lanes[i],242,300,a,32);
    g.line([lanes[i],304,lanes[i],338],P.gold,2,known*(.18+.82*isHere));
    g.data([lanes[i]-7,332,14,14],P.gold,.86*isHere);
  });
  g.line([lanes[0],339,lanes[3],339],P.axis,1.6,use,false,true);
  const x=825, y=510;
  g.line([x,339,x,466],P.lightCyan,2.4,use);
  corners(g,[x-34,y-34,68,68],use,16);
  g.data([x-17,y-17,34,34],P.coral,.86*fact);
  tag(g,'Invented fact',535,y,283,use,31);
  g.line([699,y,x-49,y],P.axis,1.8,use);
  const upper=curve([x+47,y],[1060,y],[1100,450],[1275,450]);
  const lower=curve([x+47,y],[1060,y],[1100,664],[1275,664]);
  trace(g,upper,high,P.coral,use*(1-.70*casual*(1-allUses)),3.4,true);
  trace(g,lower,casual,P.lightCyan,use,3.4,true);
  tag(g,'High stakes',1470,450,301,use*(.18+.82*high)*(1-.64*casual*(1-allUses)),31);
  tag(g,'Conversation',1470,664,301,use*(.18+.82*casual),31);
  g.path([[1645,406],[1670,406],[1670,708],[1645,708]],P.gold,2.5,why,true);
}

const down = curve([406,447],[537,447],[727,627],[918,627]);
const up = curve([406,447],[540,447],[727,264],[918,264]);

export function riskDirection(g: Stage,b: Clock) {
  const improve = b.fade('capable', .68), safer=b.fade('safer',.70);
  const could=b.fade('could',1.05), crime=b.fade('crime',.45);
  const concerns=b.fade('sycophancy',.65), direction=b.fade('direction',.55);
  term(g,'能力与安全','Capability and safety',before(b,'sycophancy'));
  term(g,'风险方向','Direction of risk',concerns);

  // A common rightward capability axis, with independent risk directions above and below.
  g.line([293,685,293,200],P.axis,1.7,1,true,true);
  g.line([294,447,972,447],P.axis,1.7,1,true,true);
  trace(g,[[406,447],[951,447]],.03+.97*improve,P.gold,1,3.1,true);
  g.data([394,435,24,24],P.gold,.86);
  g.text('Capability',933,490,30,'anchor',{font:'math',align:'right'});
  g.text('Risk',291,161,27,'anchor',{font:'math'});
  trace(g,down,safer,P.green,1,4,true);
  trace(g,up,could,P.coral,1,4,true,true);
  tag(g,'Medical errors',752,710,279,.18+.82*b.fade('errors'),30);
  tag(g,'Possible misuse',750,180,300,.18+.82*crime,30);
  g.line([916,646,916,669],P.green,2,safer);
  g.line([916,221,916,245],P.coral,2,crime);
  corners(g,[895,604,47,47],safer*(1-.82*b.fade('setting')),9);

  // No origin, ticks, or numerical scale is shared by these further observations.
  const measures = [
    ['Sycophancy','sycophancy'],['Access to benefits','access'],['Critical thinking','thinking'],
  ] as const;
  measures.forEach(([label,cue],i) => {
    const y=245+i*198, on=b.fade(cue,.48);
    tag(g,label,1410,y,355,.18+.82*on,31);
    g.line([1185,y+79,1638,y+79],P.axis,1.7,.85,false,true);
    g.line([1185,y+67,1185,y+87],P.axis,1.7,.85,false,true);
    g.path([[1185,y+94],[1185,y+106],[1638,y+106],[1638,y+94]],
      P.gold,2,on*(.8-.42*direction));
  });
  const score=b.fade('score',.32);
  g.line([968,435,968,459],P.gold,3,score);
}

const leftBranch = curve([913,446],[784,446],[715,305],[596,305]);
const rightBranch = curve([1007,446],[1136,446],[1205,305],[1324,305]);

export function twoUses(g: Stage,b: Clock) {
  const competition=b.fade('competition',.48), defense=b.fade('defender',.85);
  const other=b.fade('purpose',.85), harm=b.fade('harm',.4);
  const same=b.fade('same',.45), result=b.fade('result',.55), setting=b.fade('setting',.50);
  term(g,'双重用途','Dual use',before(b,'setting'));
  term(g,'使用场景','Setting of use',setting);

  const left=.18+.82*defense, right=.18+.82*other;
  tag(g,'Defensive use',423,305,295,left*(1-.62*setting),34,88);
  tag(g,'Misuse risk',1497,305,295,right*(1-.62*setting),34,88);
  trace(g,leftBranch,defense,P.green,1-.65*setting,4,true);
  trace(g,rightBranch,other,P.coral,1-.65*setting,4,true,true);
  corners(g,[264,250,318,110],b.fade('secure',.5)*(1-.82*other),18);
  corners(g,[1338,250,318,110],harm*(1-.82*same),18);

  // Both readers inspect the same completion mark. Neither reader is tied to a purpose.
  const study=1-.82*setting;
  const readers=[['Safety institute','institute',501],['Capabilities researcher','researcher',1419]] as const;
  for (const [name,cue,x] of readers) {
    const on=b.fade(cue,.65);
    tag(g,name,x,696,393,(.18+.82*on)*study,29,78);
    const path: Point[] = [[x,635],[x,574],[x<960?837:1083,574],[x<960?910:1010,494]];
    trace(g,path,on,P.lightCyan,study*(1-.65*result),2.4,true);
  }
  tag(g,'CyBench',960,293,230,1,37,82);
  g.line([960,357,960,394],P.lightCyan,2.4,1);
  corners(g,[918,404,84,84],.54+.46*same,17);
  g.data([935,421,50,50],P.gold,.86);
  const check: Point[] = [[944,446],[954,456],[976,434]];
  trace(g,check,competition,P.bg,1,4.4);
  // A separate setting-of-use line continues horizontally into the next act.
  const who=b.fade('who',.65), end=b.fade('end',.65);
  g.path([[304,754],[304,774],[1616,774],[1616,754]],P.gold,2.4,who*(1-end),true);
  for (const x of [423,1497])
    g.path([[x-149,372],[x-149,388],[x+149,388],[x+149,372]],P.gold,2,end*(1-setting));
  trace(g,[[1019,446],[1618,446]],setting,P.gold,1,3.2,true);
}
