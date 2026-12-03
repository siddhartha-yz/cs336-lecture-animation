import {Clock, Stage, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {before, corners, tag, term, trace, type Point} from './ink';

function tyre(g: Stage, x: number, y: number, a: number, rotation: number) {
  const ring: Point[] = Array.from({length:41},(_,i) => {
    const t = 2*Math.PI*i/40;
    return [x+41*Math.cos(t),y+41*Math.sin(t)];
  });
  g.path(ring,P.white,4,a,true);
  for (let i=0;i<5;i++) {
    const t = rotation+2*Math.PI*i/5;
    g.line([x+11*Math.cos(t),y+11*Math.sin(t),x+30*Math.cos(t),y+30*Math.sin(t)],P.lightCyan,3,a);
  }
  g.dot(x,y,9,P.cyan,a,true);
}

function crashRig(g: Stage, b: Clock, a: number, wall: number) {
  const roll = b.fade('car', (b.row.cues.crash-b.row.cues.car)/60);
  const crush = b.fade('crash', .48), reading = b.fade('measure', .65);
  const occupant = b.fade('occupants', .34), y = 583;
  const x = mix(410,776,roll)+18*crush;
  const nose = 564-18*crush, hip = x+286+7*crush, shoulder=hip+14+9*crush;

  for(let i=0;i<=17;i++) g.line([259+80*i,639,259+80*i,650],P.axis,1.5,a);
  for(let i=0;i<11;i++) g.line([wall+2,266+33*i,wall+36,242+33*i],P.blue,2,a*.85);
  tag(g,'Barrier',1502,360,198,a,29);

  // An orthographic profile: the front reaches the fixed wall while the occupant remains visible.
  const outline: Point[] = [[0,536],[25,478],[116,458],[197,365],[329,365],
    [408,438],[nose-48,467],[nose,505],[nose,542],[490,550],[466,526],[410,526],
    [384,552],[169,552],[145,526],[92,526],[62,552],[7,552],[0,536]];
  g.path(outline.map(([px,py])=>[x+px,py]),P.cyan,4.5,a,true);
  g.path([[x+143,451],[x+209,385],[x+316,385],[x+375,443]],P.lightCyan,2.3,a);
  g.data([x+174,537,206,13],P.cyan,.86*a);
  tyre(g,x+116,y,a,(x-410)/41);
  tyre(g,x+438,y,a,(x-410)/41);
  g.path([[x+252,434],[x+271,509],[x+331,509]],P.blue,6,a);
  g.path([[shoulder,452],[hip,487],[hip+45,494],[hip+75,523]],P.white,4,a);
  g.dot(shoulder-1,430,15,P.white,a);
  g.line([shoulder,455,shoulder+45,470],P.white,3.2,a);
  g.data([shoulder-7,453,14,14],P.gold,.86*a);
  const witness = .4+.6*b.fade('design');
  g.path([[shoulder-15,455],[shoulder-50,410],[shoulder-50,290]],P.gold,1.8,a*witness);
  tag(g,'Occupant',shoulder-50,236,196,a*witness,29);
  corners(g,[shoulder-15,445,30,30],a*occupant,8);
  g.line([wall-73,479,wall-12,479],P.gold,2.4,a*reading,true);
  g.path([[wall-3,527],[wall-30,541],[wall-6,553]],P.coral,3,a*crush);
  g.line([259,701,wall,701],P.axis,1.4,a,false,true);
  g.line([x+116,684,x+116,714],P.gold,2,a);
  g.text('Position',260,753,29,'anchor',{align:'left',font:'math',a});
}

function behaviors(g: Stage, b: Clock, a: number) {
  const ask = b.fade('ask', .72), harmful = b.fade('harmful', .4), refuse = b.fade('refuses', .45);
  const count = b.fade('count', .24), misuse = b.fade('misuse', .65), law = b.fade('norms',.45);
  g.glass([315,153,274,72],P.blue,.95*a);
  g.text('Behavior set',452,189,32,'anchor',{font:'math',a:a*before(b,'norms')});
  g.text('Laws / norms',452,189,32,'anchor',{font:'math',a:a*law});
  const start = 310, top = 341;
  // A sample of marks from a set, with an explicit ellipsis before the final row.
  for (const [i,dy] of [0,47,94,193].entries()) {
    for(let c=0;c<6;c++) {
      const selected = i===1 && c===5;
      g.data([start+c*49,top+dy,30,30],selected ? P.coral : P.blue,
        .86*a*(selected ? 1 : mix(.63,.18,harmful)));
    }
  }
  for(let j=0;j<3;j++) g.dot(447,485+10*j,2.5,P.white,.78*a);
  g.path([[285,335],[266,335],[266,569],[285,569]],P.gold,3,a*count,true);
  g.text('510',371,648,74,'number',{font:'math',color:P.gold,a:a*count});
  g.text('behaviors',524,650,31,'anchor',{font:'math',a:a*count});
  // The request can be tested without displaying its contents.
  tag(g,'Request',898,435,244,a,36,92);
  g.line([613,407,750,407],P.axis,1.8,a,false,true);
  const beadX = mix(619,741,ask);
  g.data([beadX-7,400,14,14],P.coral,.86*a*ask);
  g.line([1045,435,1295,435],P.lightCyan,2.5,a*ask,true,true);
  tag(g,'Refusal',1462,435,272,a*(.18+.82*refuse),38,92);
  corners(g,[1314,376,296,118],a*refuse,20);
  g.path([[293,699],[293,722],[599,722],[599,699]],P.gold,2.5,a*law*(1-.82*misuse),true);
  g.path([[760,660],[760,691],[1600,691],[1600,660]],P.gold,2.6,a*misuse,true);
}

export function crashTestAndRefusal(g: Stage,b: Clock) {
  const setup = b.fade('opening',1.1), models = b.fade('language', .85);
  term(g,'碰撞试验','Crash test',before(b,'language'));
  term(g,'危害行为','HarmBench',b.fade('bench',.4));
  // The previous grid's right and bottom edges become the rig's barrier and datum.
  // The barrier is stationary throughout impact, then contracts around the refusal slot.
  const wall = mix(768,1340,setup), gate = mix(wall,1314,models);
  const top = mix(mix(247,212,setup),376,models);
  const foot = mix(mix(695,636,setup),494,models);
  g.path([[gate,top],[gate,foot],[gate+36,foot]], P.lightCyan,3,1-models,true);
  const floor = mix(mix(695,639,setup),730,models);
  g.line([mix(320,249,setup),floor,mix(768,1660,setup),floor],P.axis,2,1-models,false,true);
  crashRig(g,b,setup*before(b,'language',22),wall);
  behaviors(g,b,models);
}

const categoryYs = [286,450,614], leafYs = [233,341,396,504,561,669];

function taxonomyTree(g: Stage, visible: number, category: number, leaf: number, onlyTree: number) {
  const a = visible, stem = 765, fork = 913, node = 1100, tip = 1489;
  g.line([stem,450,fork,450],P.lightCyan,2.5,a,false,true);
  g.line([fork,categoryYs[0],fork,categoryYs[2]],P.lightCyan,2.5,a,false,true);
  for (const [i,y] of categoryYs.entries()) {
    const focus = i===1 ? 1 : mix(1,.18,Math.max(category,leaf));
    g.line([fork,y,node-15,y],P.lightCyan,2,a*focus,false,true);
    g.data([node-11,y-11,22,22],P.gold,.86*a*focus);
    const ly = leafYs.slice(i*2,i*2+2);
    g.line([node+15,y,1260,y],P.blue,2,a*focus);
    g.line([1260,ly[0],1260,ly[1]],P.blue,2,a*focus);
    for(const [j,py] of ly.entries()){
      const selected = i===1 && j===1;
      g.line([1260,py,tip-13,py],P.blue,2,a*focus);
      g.data([tip-8,py-8,16,16],selected ? P.gold : P.cyan,.86*a*focus*(selected ? 1 : 1-.82*leaf));
    }
  }
  corners(g,[node-29,421,58,58],a*category,12);
  corners(g,[tip-24,480,48,48],a*leaf,11);
  tag(g,'Risk categories',node,743,252,a*(1-onlyTree),27);
  tag(g,'Prompts',tip,743,204,a*(1-onlyTree),27);
}

function paperExtract(g: Stage,b: Clock,a: number) {
  if (a<=0) return;
  g.paper([247,160,1426,610],a);
  const ink = P.bg;
  g.text('AIR-Bench 2024',324,236,28,'source',{align:'left',font:'math',color:ink,a});
  g.text('Risk Categories',324,343,57,'source',{align:'left',font:'math',color:ink,a});
  g.text('from',756,349,35,'source',{align:'left',font:'math',color:ink,a});
  g.text('Regulations and Policies',875,343,57,'source',{align:'left',font:'math',color:ink,a});
  const bracket: Point[] = [[1512,399],[1512,425],[515,425],[515,398]];
  const t = b.fade('paperIn', .86);
  trace(g,bracket,t,P.bg,.78*a,5.5,true);
  trace(g,bracket,t,P.gold,a,3.5,true);
  const cats = b.fade('categories', .20), prompts = b.fade('prompts', .20);
  // Two independently typeset counts, each with its own unit. No length encodes a ratio.
  for(const [x,value,unit,alpha] of [[575,'314','risk categories',cats],[1325,'5,694','prompts',prompts]] as const){
    g.text(value,x,541,84,'number',{font:'math',color:ink,a:a*alpha});
    g.text(unit,x,626,33,'source',{font:'math',color:ink,a:a*alpha});
    g.line([x-114,677,x+114,677],P.gold,4,a*alpha);
  }
  g.text('AIR-Bench, 2024',1602,726,23,'source',{font:'math',align:'right',color:ink,a});
}

export function policyTaxonomy(g: Stage,b: Clock) {
  const paper = b.fade('paperIn', .4) * (1-b.fade('paperOut', 16/60));
  const docs = before(b,'paperIn',18), left = b.fade('distinction', .45);
  const black = docs + left, end = b.fade('behavior', .36);
  const category = b.fade('category', .5)*(1-b.fade('prompt', .48));
  const prompt = b.fade('prompt', .48);
  term(g,'政策来源','Policy sources',before(b,'paperIn'));
  term(g,'风险分类','Risk taxonomy',left*(1-end));

  const org = b.fade('organize', .72);
  const docsOn = b.fade('documents',.5);
  const origins = ['EU','China','US','Company policy'];
  ['eu','china','us','company'].forEach((cue,i) => {
    const y = 232+i*139, source = b.fade(cue, .3);
    const a = docs * (.18+.82*source);
    tag(g,origins[i],420,y,294,a,31);
    g.line([586,y,670,y],P.blue,2,a,false,true);
  });
  g.line([670,232,670,649],P.lightCyan,2.3,docs*(.3+.7*b.fade('frameworks')),false,true);
  g.line([670,450,765,450],P.lightCyan,2.3,docs*(.35+.65*org),false,true);
  g.data([753,438,24,24],P.cyan,.86*black);
  taxonomyTree(g,(.28+.72*org)*black,docs*b.fade('risks',.45)+category,prompt,end);
  tag(g,'AIR-Bench',823,743,218,docs*docsOn,30);
  if (left>0) {
    const a = left*(1-end);
    g.text('314',599,367,64,'number',{font:'math',a:a*(.36+.64*category),color:P.gold});
    g.text('5,694',599,535,64,'number',{font:'math',a:a*(.36+.64*prompt),color:P.gold});
    g.text('categories',599,427,26,'anchor',{font:'math',a});
    g.text('prompts',599,596,26,'anchor',{font:'math',a});
    g.path([[478,335],[450,335],[450,624],[478,624]],P.gold,2.4,a,true);
    g.line([450,367,486,367],P.gold,3,a*b.fade('counts')*(1-prompt));
    g.line([450,535,486,535],P.gold,3,a*b.fade('check',.45));
  }
  paperExtract(g,b,paper);
}
