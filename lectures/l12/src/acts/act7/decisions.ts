import {P, before, bracket, cell, chip, ease, ink, mix, on, span, term, trace, under,
  type Clock, type Point, type Scene, type Stage} from './ink';

const readers = [
  {x:420, y:281, name:'Procurement', cue:'company', next:'research', use:'Choose a service', word:'service'},
  {x:779, y:208, name:'Research', cue:'research', next:'policy', use:'Study intelligence', word:'intel'},
  {x:1139, y:208, name:'Policy', cue:'policy', next:'dev', use:'Weigh benefits and harms', word:'harms'},
  {x:1498, y:281, name:'Development', cue:'dev', next:'evidence', use:'Find the next fix', word:'fix'},
];

export const purposeMethod: Scene = (g, b) => {
  const object = on(b, 'object', 40);
  term(g, '评测目的', 'Purpose', 280, 120, before(b, 'object'));
  const [dx, dy] = [960, 409];
  for (const {x, y, name, cue, next, use, word} of readers) {
    const selected = on(b, cue, 16) * before(b, next, 16);
    const a = .18 + .82 * selected;
    cell(g, [x-136, y-37, 272, 74], name, a, 32);
    const path: Point[] = [[dx,dy-29],[mix(dx,x,.44),dy-46],[x,y+62],[x,y+43]];
    g.path(path, P.blue, 1.8, .26*(1-object), true);
    trace(g, path, on(b, cue, 48), P.gold, selected, 2.7, true);
    ink(g,use,dx,512,32,selected*(.78+.22*on(b,word)),P.gold);
  }
  g.glass([905, 390, 110, 65], P.blue, 1-.82*object);
  ink(g, 's', dx, dy+14, 41, 1-.82*object, P.white, 'center', 'formula');
  ink(g, 'Same score', 1090, dy+15, 28, 1-.82*object, P.white, 'left');

  const systems = on(b, 'boards', 34), method = before(b, 'boards', 27);
  const bench = (.18+.82*object)*method;
  cell(g, [279, 570, 225, 94], 'Train set', bench, 32);
  g.glass([632, 570, 249, 94], P.blue, bench);
  ink(g, 'Method A', 757, 617, 33, bench*before(b,'vary'));
  ink(g, 'Method B', 757, 617, 33, bench*on(b,'method'));
  trace(g, [[505,617],[622,617]], 1, P.blue, bench);
  g.line([883,617,1025,617], P.blue, 2.5, bench, true, true);
  bracket(g, [265, 556, 253, 122], on(b,'train')*method, 19);
  bracket(g, [1029, 556, 225, 122], on(b,'test')*method, 19);
  under(g, 629, 884, 706, on(b,'vary')*method);
  ink(g, 'Controlled comparison', 755, 761, 28, on(b,'controlled')*method);

  // Both comparisons keep this evaluation and score port in place.
  const output = .28+.72*object;
  cell(g, [1043, 570, 197, 94], 'Test set', output, 32);
  g.line([1241,617,1405,617], P.blue, 2.5, output, true, true);
  cell(g, [1422, 570, 210, 94], 'Score', output, 35);
  const pipes = .18+.82*on(b,'ingredients');
  for (const [i, name] of ['System A','System B'].entries()) {
    const y = 524 + i*183;
    const a = systems;
    g.glass([280,y-39,600,78], P.blue, a);
    ink(g, name, 398, y, 34, a);
    g.line([507,y-23,507,y+23], P.blue, 1.8, a);
    const suffix = i ? 'B' : 'A';
    ink(g, 'Data '+suffix, 604, y, 27, a*pipes);
    ink(g, 'Model '+suffix, 781, y, 27, a*pipes);
    g.path([[881,y],[922,y],[985,617],[1042,617]], P.lightCyan, 2, a*(.48+.52*on(b,'systems')), true);
  }
  term(g, '方法与系统', 'Methods and systems', 280, 120, object);
};

function lossRace(g: Stage, b: Clock, a: number) {
  if (a <= 0) return;
  term(g, '速训竞赛', 'nanoGPT speedrun', 278, 146, a);
  cell(g, [283, 360, 280, 90], 'Training data', a, 34);
  bracket(g, [268, 345, 310, 120], on(b,'data')*a, 18);
  g.line([581,405,665,405], P.blue, 2.5, a, true, true);
  const axisX = 722, yStop = 471, foot = 650;
  ink(g, 'Validation loss', axisX, 188, 34, a, P.white, 'left');
  g.line([axisX, foot, axisX, 235], P.lightCyan, 2.2, a, true, true);
  g.line([axisX, foot, 1604, foot], P.lightCyan, 2.2, a, true, true);
  ink(g, 'Elapsed time', 1605, 711, 29, a, P.white, 'right');
  const target = on(b,'target',16)*a;
  g.line([axisX, yStop, 1545, yStop], P.gold, 2.3, target, false, true, true);
  ink(g, 'L*', 1590, yStop, 39, a*on(b,'loss'), P.gold, 'center', 'formula');
  // The diagram constructs a first-hitting time. It assigns no seconds,
  // measured loss, or relative speed to any actual entrant.
  const progress = ease(span(b,'quickly','there'));
  const initial: Point = [782, 276], stop: Point = [1302, yStop];
  const x = mix(initial[0], stop[0], progress);
  const y = mix(initial[1], stop[1], progress);
  g.line([initial[0], initial[1], x, y], P.cyan, 3.1, a, false, true);
  chip(g, x, y, 20, 20, P.cyan, a);
  g.line([x, y+15, x, foot-17], P.blue, 1.7, a, false, true, true);
  g.line([initial[0], foot-12, x, foot-12], P.gold, 3.2, target, false, true);
  chip(g, x, foot-12, 14, 14, P.gold, target);
  const arrived = on(b,'there',14) * a;
  bracket(g, [stop[0]-25, yStop-25, 50, 50], arrived, 10);
  ink(g, 't*', stop[0], foot+47, 36, arrived, P.gold, 'center', 'formula');
}

function productChoice(g: Stage, b: Clock, a: number) {
  if (a <= 0) return;
  cell(g, [283, 360, 280, 90], 'User', a, 45);
  const focus = on(b,'compare');
  bracket(g, [268,345,310,120], a*(.32+.68*focus), 18);
  ink(g, 'Deploy', 417, 528, 30, a*on(b,'deploy'), P.lightCyan);
  for (const [i, name] of ['System A','System B'].entries()) {
    const y = 294 + i*302;
    const path: Point[] = [[566,405],[832,405],[1082,y],[1259,y]];
    g.path(path, P.blue, 2.5, a, true);
    trace(g, path, on(b,'products',51), P.lightCyan, .72*a*on(b,'products'), 2.5);
    cell(g, [1260,y-54,341,108], name, a, 40);
  }
  g.path([[1619,237],[1645,237],[1645,654],[1619,654]],P.lightCyan,2.4,a*on(b,'products'),true);
}

function constraints(g: Stage, b: Clock, a: number) {
  if (a <= 0) return;
  const pivot: Point = [957,529];
  const points: Point[] = [[360,339],[955,235],[1539,339]];
  const concepts = [['Difficulty','difficulty'],['Realism','realism'],['Unseen test','confidence']];
  for (const [i,p] of points.entries()) {
    const [name,cue] = concepts[i], value = on(b,cue);
    const active = (.18+.82*value)*a;
    const route: Point[] = [p, [mix(p[0],pivot[0],.4),mix(p[1],pivot[1],.58)], pivot];
    g.path(route, P.blue, 2, a, true);
    trace(g, route, on(b,cue,45), P.lightCyan, active, 2.6);
    chip(g,p[0],p[1],25,25,P.cyan,active);
    ink(g,name,p[0],p[1]-55,37,value*a);
  }
  g.line([pivot[0],pivot[1],pivot[0],621],P.gold,3,a,false,true);
  cell(g, [810,621,294,91], 'Evaluation goal', a, 34);
  bracket(g, [794,605,326,123], a, 20);
}

function trainingTape(g: Stage, b: Clock, a: number) {
  if (a <= 0) return;
  // Act 1's code / DNA samples, left input port and fixed feed head return.
  term(g, '训练数据', 'Training data', 232, 157, a);
  const travel = ease(span(b,'back','training'));
  const read: Point = [332, 446];
  g.line([226,492,626,492], P.cyan, 2.3, a, false, true);
  bracket(g, [299,370,66,122], a, 14);
  chip(g, read[0], 477, 26, 9, P.cyan, a);
  for (const [i, tokens] of [['x','+=','1'],['A','C','G','T']].entries()) {
    const y = i ? 618 : 303;
    const path: Point[] = [[984,y],[841,y],[664,446],[370,446]];
    g.path(path,P.blue,2,a,true);
    trace(g,path,travel,i ? P.cyan : P.lightCyan,.8*a,2,true);
    g.glass([1003,y-45,565,90],P.blue,a);
    const choices = a*on(b,'choice');
    ink(g,i ? 'DNA' : 'Code',1090,y,34,choices);
    g.line([1172,y-28,1172,y+28],P.lightCyan,1.5,.82*a);
    for (const [j,t] of tokens.entries()) {
      g.text(t,1233+j*88,y,32,'sample',{font:'mono',a:choices});
    }
  }
  const returned = on(b,'beginning');
  const labelPath: Point[] = [[332,367],[332,281],[232,281],[232,256]];
  trace(g,labelPath,ease(span(b,'beginning','training')),P.gold,a*returned,2.7,true);
  trace(g,[[232,256],[232,249],[448,249]],ease(span(b,'training','last')),
    P.gold,a*on(b,'training',14),3,true);
  ink(g,'Lecture 13',1568,734,31,a*on(b,'thirteen',16),P.lightCyan,'right');
}

export const closing: Scene = (g, b) => {
  const user = on(b,'user',41), goal = on(b,'goal',46), back = on(b,'back',45);
  const phases = [
    [lossRace, 1-user, before(b,'user')],
    [productChoice, user*(1-goal), before(b,'goal')],
    [constraints, goal*(1-back), before(b,'back')],
    [trainingTape, back, 1],
  ] as const;
  for (const [draw, opacity, textOpacity] of phases) {
    const start = g.items.length;
    draw(g,b,opacity);
    for (let i=start; i<g.items.length; i++) {
      const m = g.items[i];
      if (m.kind==='text') m.a *= textOpacity;
    }
  }
  // story.ts holds the final voice pose for the signed 90 frames. Spend the
  // first 30 frames of the 120-frame closing window dissolving to that pose.
  const fade = ease((b.row.frames - 1 - b.frame) / 29);
  for (const mark of g.items) mark.a *= fade;
};
