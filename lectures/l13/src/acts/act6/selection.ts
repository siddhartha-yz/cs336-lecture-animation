import {ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {bend, between, brackets, clearForJoin, fork, ink, node, onWord, ruler, solid, term, until, webPage,
  type Painter, type Point} from './geometry';

export const controlledTrial: Painter = (g,b) => {
  const baseline = b.fade('baseline',1.6);
  const other = mix(1,.18,baseline);
  const reuse = b.fade('product',1.2);
  g.camera(1+.055*baseline,-8*baseline,10*baseline,[850,284]);

  const pool: Point = [542,443], train: Point = [1128,443];
  const shared = b.fade('common');
  node(g,[250,352,292,182],P.blue,'DCLM-pool','DataComp-LM',1,39);
  term(g,'共同起点','Shared pool',250,580,29,1,'left',b.intro());
  for (const [i,y] of [264,623].entries()) {
    const paired = mix(.35,1,b.fade('experiment',1.1));
    const a = i===0 ? 1 : other*paired;
    fork(g,pool,[667,y],P.blue,a);
    fork(g,[1000,y],[train[0],y],P.blue,a);
    for (let k=0;k<7;k++) {
      solid(g,[662+49*k,y-28,40,56],P.cyan,a);
      if (i===0 && k>=1 && k<=3) solid(g,[662+49*k,y-28,40,56],P.green,baseline);
    }
  }
  // Both experimental arms terminate in the same protocol and the same evaluation.
  const activeTrain = Math.max(other,reuse);
  g.glass([train[0],202,226,486],P.blue,activeTrain);
  ink(g,'Training',1241,363,40,activeTrain);
  ink(g,'architecture',1241,436,27,other*mix(.55,1,b.fade('architecture')));
  ink(g,'budget',1241,497,27,other*mix(.55,1,b.fade('budget')));
  const transfer = between(b,'use','product');
  g.dot(mix(1000,1128,transfer),264,7,P.green,b.fade('use')*(1-reuse));
  g.line([1354,443,1446,443],P.blue,2.5,other,true,true);
  node(g,[1448,355,228,176],P.blue,'Evaluation','same tasks',other,34);
  const settings = b.fade('evaluation')*other;
  term(g,'对照实验','Controlled comparison',1405,748,28,settings,'center',settings);

  // The two topologies are fixed. Only the selected excerpt changes between trials.
  const trial = b.fade('select',.94);
  const back = b.fade('baseline',.92);
  const bx = 653 + 49*b.fade('dataset',.94) + 54*trial - 52*back;
  const by = 219 + 359*trial*(1-back);
  brackets(g,bx,by,154,90);
  const input = between(b,'common','training');
  const output = between(b,'training','evaluation');
  g.dot(...bend(pool,[662,264],input),6,P.gold,shared*(1-b.fade('select')));
  g.dot(...bend([1000,264],[1128,264],output),6,P.blue,b.fade('training')*(1-b.fade('select')));
  ink(g,'DCLM-Baseline',831,163,46,baseline,{rise:baseline});
  const corpus = b.fade('product');
  term(g,'选文','Selected text',831,352,27,corpus,'center',corpus);
  const score = b.fade('score')*until(b,'common');
  brackets(g,1436,342,252,202,score);
};

export const poolAndBudget: Painter = (g,b) => {
  const retrieve = b.fade('retrieve',.8), spend = b.fade('spend',.78);
  ruler(g,'DCLM-pool','240T',onWord(b,'trillion'));
  const inlet: Point = [1303,598];
  const pool = b.fade('pool');
  term(g,'候选池','DCLM-pool',250,745,30,pool,'left',pool);
  const labels = [
    ['非目标语种','Other languages','languages','repeats'],
    ['重复材料','Duplicates','repeats','relevance'],
    ['任务相关性','Task relevance','relevance','retrieve'],
  ] as const;
  const slot = 1-b.fade('decisions',1);
  g.line([590,598,679,598],P.blue,2.5,1);
  g.line([1170,598,...inlet],P.blue,2.5,1,true,true);
  brackets(g,690,520,466,146,mix(.46,1,slot));
  for (const [zh,en,from,to] of labels) {
    const a = b.fade(from,.35)*until(b,to);
    term(g,zh,en,923,593,29,a,'center',a);
  }
  const initial = until(b,'languages');
  ink(g,'Common Crawl',923,591,41,initial);
  const choice = retrieve;
  term(g,'选文','Selection',923,593,34,choice*until(b,'remaining'),'center',choice);
  const budget = Math.max(b.fade('shortage')*until(b,'languages'),spend);
  node(g,[1305,504,345,188],P.blue,'Training','compute',mix(.48,1,budget),44);
  term(g,'训练预算','Training budget',1476,745,28,spend,'center',spend);

  // Membership and compute allocation are different events; the pool endpoint stays put.
  const read = between(b,'retrieve','spend');
  const train = between(b,'spend','decisions');
  const tipX = mix(610,690,read) + 465*train;
  g.dot(tipX,638,7,P.gold,choice*(1-b.fade('remaining')));
  const remaining = b.fade('remaining',.65);
  term(g,'保留量','Tokens retained?',923,593,30,remaining,'center',remaining);
  clearForJoin(g,b);
  webPage(g,250,512);
};

export const filterGates: Painter = (g,b) => {
  const language = b.fade('language',.96), rules = b.fade('rules',1.08);
  const dedup = b.fade('dedup',1.2), model = b.fade('model',1.14);
  const quality = b.fade('quality',.65), examples = b.fade('examples',.72);
  const x = 250 + 136*language + 213*rules + 215*dedup + 169*model;
  const aligned = b.fade('document',1.35);
  const pageY = mix(512,386,aligned);
  const railY = pageY+83;
  const gates = [
    [543,'Language',language*(1-rules)],
    [768,'Rules',rules*(1-dedup)],
    [995,'Deduplicate',dedup*(1-model)],
  ] as const;
  term(g,'前置筛选','Preliminary filters',250,152,33,mix(1,.18,quality),'left',b.intro());
  g.line([250,railY,x,railY],P.blue,2,.42,false,true);
  g.line([x+340,railY,1350,railY],P.blue,2,.42,false,true);
  for (const [gx,title,focus] of gates) {
    const a = mix(.37,1,focus)*ease((aligned-.88)/.12);
    ink(g,title,gx,246,30,a);
    g.path([[gx-25,295],[gx,295],[gx,354],[gx+18,354]],P.blue,3,a,true);
    g.path([[gx-25,628],[gx,628],[gx,585],[gx+18,585]],P.blue,3,a,true);
  }
  const rejected = dedup*mix(1,.18,b.fade('remove',1.4));
  node(g,[633,666,362,114],P.coral,'March 2018 Crawl','duplicate',rejected,29);
  const filter = mix(.21,1,model);
  node(g,[1350,375,302,186],P.cyan,'Quality classifier','document score',filter,32);
  term(g,'质量分','Quality score',1500,302,29,quality,'center',quality);
  g.dot(mix(x+351,1330,model),railY,8,P.gold,b.fade('document'));
  brackets(g,1333,358,336,220,b.fade('operation')*until(b,'choice'));
  // Empty training-class sockets belong to the classifier, away from its document path.
  for (const [px,sign] of [[1371,'+'],[1548,'−']] as const) {
    g.path([[1501,561],[1501,614],[px+39,614],[px+39,657]],P.cyan,2,examples,true);
    g.rect([px,665,78,75],P.cyan,2,b.fade('choice'),true,true);
    ink(g,sign,px+39,702,38,examples);
  }
  const unread = onWord(b,'unread');
  ink(g,'240T',250,692,56,unread,{color:P.gold,role:'number',align:'left'});
  ink(g,'tokens',251,749,26,unread,{align:'left'});
  const label = b.fade('label',.48);
  g.rect([427,667,151,78],P.gold,2,label,true,true);
  ink(g,'label?',502,706,33,label);
  clearForJoin(g,b);
  webPage(g,x,pageY);
};
