import {Clock, Stage, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {before, corners, curve, gridLines, tag, term, trace, type Point} from './ink';
import {priorGrid} from './rectangle';

const firstHistory: Point[] = [
  [550,390],[974,390],
  ...curve([974,390],[1105,390],[1205,213],[1480,213]).slice(1),
  [1610,213],
];
const secondHistory = curve([1190,568],[1320,568],[1430,502],[1610,492]);

export function reasoningModels(g: Stage, b: Clock) {
  const first = b.fade('progress', 1.35), rise = b.fade('arrival', 1.95);
  const current = b.fade('solved', .8), second = b.fade('second', .5);
  const substrate = b.fade('subtract', .75), training = b.fade('pretraining', .35);
  term(g, '推理模型', 'Reasoning models', before(b,'second'));
  term(g, '版本演进', 'ARC-AGI-1 / 2', second);

  // The two tracks have distinct baselines. Only the direction of change is known.
  [420,594].forEach((y, i) => {
    const ink = i ? .18+.82*second : 1;
    tag(g, i ? 'ARC-AGI-2' : 'ARC-AGI-1', 379, y-58, 252, ink, 33);
    g.line([550,y,1648,y],P.axis,1.6,1,false,true);
    g.line([550,y-125,550,y+1],P.axis,1.6,1,false,true);
  });
  const bend = b.fade('curve', .75);
  trace(g, firstHistory.slice(0,2), .07+.93*first, P.cyan, 1, 5);
  trace(g, firstHistory.slice(1), .76*rise+.24*current, P.cyan, 1, 5);
  g.data([540,380,20,20],P.cyan,.86);
  g.data([1599,202,22,22],P.cyan,.86*current);
  corners(g,[1579,183,61,61],current * (1-.82*second),13);
  trace(g, secondHistory, b.fade('improving',1.2), P.green, second, 5);
  g.data([1181,559,18,18],P.green,.86*second);

  // One dated tick, no interpolated years, percentages, or score samples.
  const year = b.fade('year', .24);
  g.line([974,376,974,617],P.gold,1.7,bend*(.3+.7*year),false,false,true);
  g.text('2024',974,651,31,'number',{font:'math',color:P.gold,a:year});
  g.path([[974,457],[974,470],[1610,470],[1610,457]],P.gold,2,
    b.fade('history',.55)*before(b,'subtract'));
  g.line([1100,313,1100,344],P.axis,1.6,b.fade('o1'));
  tag(g,'o1',1100,267,100,b.fade('o1',.24),33,64);
  g.line([1350,160,1350,190],P.axis,1.6,b.fade('o3'));
  tag(g,'o3',1350,112,100,b.fade('o3',.24),33,64);

  const base = .35+.65*substrate;
  tag(g,'Pretraining',379,738,252,base,30);
  g.line([531,738,1610,738],P.blue,3,base,false,true);
  // Both reasoning models have the same underlying pretraining layer.
  for (const [x, cue] of [[1100,'o1'],[1350,'o3']] as const) {
    const model = b.fade(cue);
    g.line([x,724,x,697],P.lightCyan,2.4,model*(.18+.82*training));
    g.data([x-9,729,18,18],P.cyan,.86*model);
    g.text(cue,x,669,25,'anchor',{font:'math',a:training});
  }
  corners(g,[245,693,268,90],training,15);
}

function versionTracks(g: Stage, third: number, low: number, comparison: number, changing: number, a: number) {
  const x0 = 1218, x1 = 1634;
  [284,477,670].forEach((y,i) => {
    const seen = i===2 ? third : 1;
    const emphasis = i===2 ? 1 : mix(.18, .85, comparison);
    const alpha = a*seen;
    tag(g, 'ARC-AGI-'+(i+1), 1055, y-26, 210, alpha*emphasis,29,70);
    g.path([[x0,y-93],[x0,y],[x1,y]],P.axis,1.6,alpha,true);
    if (i===2) {
      const p = trace(g,[[x0,y],[x0+33,y-18]],low,P.gold,alpha,3);
      g.data([p[0]-8,p[1]-8,16,16],P.gold,.86*alpha*low);
      corners(g,[x0+13,y-39,44,42],alpha*changing,10);
    } else {
      const h = i ? 45 : 82;
      trace(g,curve([x0+8,y-12],[x0+151,y-12],[x0+214,y-h],[x1-30,y-h]),1,
        i ? P.green : P.cyan,alpha*emphasis,4);
    }
  });
}

export function interactivePuzzles(g: Stage, b: Clock) {
  const third = b.fade('third', .4), env = b.fade('environment', .65);
  const action = b.fade('tryAction', .75), observe = b.fade('observe', .8), result = b.fade('result', .72);
  const scoring = b.fade('scores', .7), low = b.fade('low', .3), separate = b.fade('versions', .8);
  term(g,'交互环境','ARC-AGI-3',before(b,'observe'));
  term(g,'观察反馈','Feedback',observe);

  // An observation window, not a reconstructed game. The record stores the two observations.
  const x=265, y=231, s=66;
  gridLines(g,x,y,8,6,s,.9);
  const viewX = x + s*(1+3*action), viewY = y + s*(1+observe);
  const emphasis = 1-.55*scoring;
  // Two successive fields of view: the old observation stays registered while the new one forms.
  // Only the observation changes; the action has no invented direction or game semantics.
  for (const [left,top,on] of [[x+s,y+s,env*(1-.82*result)],
    [x+4*s,y+2*s,result]] as const) {
    for(let i=0;i<2;i++) for(let j=0;j<2;j++) {
      g.data([left+5+i*s,top+5+j*s,s-10,s-10],P.cyan,.86*on*emphasis);
    }
  }
  corners(g,[viewX+5,viewY+5,2*s-10,2*s-10],emphasis,21);
  g.data([viewX+s-10,viewY+s-10,20,20],P.gold,.86*emphasis);
  g.line([x+2*s, y+2*s, viewX+s-18, y+2*s],P.gold,1.6,action*.5,false,false,true);
  const old = before(b,'changes');
  tag(g,'Input',402,723,182,old,29);
  tag(g,'Output',680,723,182,old,29);
  const record = b.fade('changes', .5);
  tag(g,'Action',400,723,184,record,29);
  tag(g,'Observation',684,723,217,record,29);
  g.line([503,723,561,723],P.gold,2.8,env,true);
  g.path([[684,682],[684,653],[760,653],[760,638]],P.lightCyan,2,env);
  // A changed observation is registered at the same location as the moving window.
  corners(g,[viewX-5,viewY-5,2*s+10,2*s+10],result*(1-.82*scoring),14,P.lightCyan);
  trace(g,[[684,774],[684,812],[400,812],[400,775]],b.fade('rules',.8),P.blue,emphasis,2,true);
  const comparison = b.fade('predecessors', .8) * (1-separate);
  versionTracks(g,scoring,low,comparison,b.fade('changing')*(1-.65*separate),third);
  for (const y of [284,477,670])
    g.path([[1206,y-19],[1206,y+12],[1240,y+12]],P.gold,2.4,b.fade('single',.45));
}

export function humanPrior(g: Stage, b: Clock) {
  const human = b.fade('human', .5), filter = b.fade('solvable', .65), exceed = b.fade('exceed', .7);
  const math = b.fade('openMath', .55), notation = b.fade('text', .95);
  const spatial = b.fade('spatial', .65), survives = b.fade('survives', .7);
  term(g,'人类先验','Human prior',before(b,'text'));
  term(g,'空间表示','Spatial representation',notation);
  const x=320, y=247;
  priorGrid(g,x,y,notation,1);
  tag(g,'Input A',544,175,180,1,29,66);
  const attention = b.fade('patterns', .95);
  corners(g,[x+64-5,y+64-5,138,138], attention*(1-.78*b.fade('student')) + spatial*.72,16);
  tag(g,'Image',544,765,182,before(b,'text')*(.35+.65*b.fade('image')),29,66);
  tag(g,'Text',544,765,182,notation,29,66);
  // A matched neighbourhood remains identifiable on either side of the notation change.
  g.path([[790,395],[839,395],[839,349],[920,349]],P.gold,2.5,human*(1-.82*notation));
  const a = 1-.64*notation;
  corners(g,[955,222,642,284],.55+.45*filter,28);
  tag(g,'Human-solvable',1276,298,348,a,34,80);
  const stencil: Point[] = [[0,0],[0,1],[1,1]];
  for (const [col,row] of stencil)
    g.data([1211+col*58,366+row*58,54,54],P.cyan,.86*a);
  g.line([966,577,1590,577],P.axis,1.3,exceed,false,true,true);
  tag(g,'Open mathematics',1276,670,388,math*(1-.70*notation),32);
  // Repeat the two row/column edges, not the colours, to register the surviving adjacency.
  g.path([[x+1.5*64, y+7*64+6],[x+1.5*64,y+7*64+24],
    [x+2.5*64,y+7*64+24],[x+2.5*64,y+7*64+6]],P.gold,2.4,survives);
}
