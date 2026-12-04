import {Clock, Stage, P, mix, headings, source, type, ruleLines, travel, type Point} from './drawing';

const abscissas = [1, 3, 5, 6, 8];
const traces = [
  {name: 'bob',   y: [2, 3, 5, 18, 1], ceiling: 18, color: P.cyan},
  {name: 'alice', y: [3, 5, 6, 8, 1],  ceiling: 18, color: P.green},
  {name: 'bilbo', y: [5, 1, 2, 3, 4],  ceiling: 5, color: P.purple},
  {name: 'allie', y: [9, 7, 2, 3, 1],  ceiling: 9, color: P.coral},
];
const xPixel = (x: number) => 659 + (x-1)*55;

function linkedPlot(g: Stage, b: Clock) {
  const visible = b.fade('plot');
  if (!visible) return;
  const pen = mix(1, 8, travel(b, 'plot', 'linked'));
  const cursor = mix(1, 8, travel(b, 'linked', 'today'));
  const baseY = 556, height = 169;
  const px = xPixel(cursor);
  g.line([659,baseY,1044,baseY], P.white, 1.5, visible);
  // Shared left scale (bob/alice); bilbo and allie have their own right scales.
  const axes = [[630,18,P.lightCyan], [1070,5,P.purple], [1146,9,P.coral]] as const;
  for (const [x, max, color] of axes) {
    g.line([x,baseY,x,baseY-height], color, 2, visible);
    type(g, String(max), x, 352, 22, visible);
    type(g, '0', x, 591, 22, visible);
  }
  for (const x of abscissas) {
    g.line([xPixel(x),baseY,xPixel(x),baseY+7], P.white, 2, visible);
    type(g,String(x),xPixel(x),614,22,visible);
  }
  const sample = (values: number[], x: number) => {
    const k = abscissas.findIndex((v, i) => i > 0 && x <= v);
    return mix(values[k-1], values[k], (x-abscissas[k-1])/(abscissas[k]-abscissas[k-1]));
  };
  const linked = b.fade('linked');
  g.line([px,baseY-height,px,baseY], P.gold, 1.6, linked * .82, false, false, true);
  let angle = -Math.PI/2;
  const boundaries: number[] = [];
  const values = traces.map(t => sample(t.y, cursor));
  const total = values.reduce((sum, v) => sum+v, 0);
  traces.forEach(({name, y, ceiling, color}, i) => {
    const ordinate = (v: number) => baseY-height*v/ceiling;
    const points: Point[] = abscissas.flatMap((x,k) => x<pen ? [[xPixel(x),ordinate(y[k])] as Point] : []);
    points.push([xPixel(pen), ordinate(sample(y,pen))]);
    g.path(points, color, 3.5, visible);
    abscissas.forEach((x,k) => g.dot(xPixel(x),ordinate(y[k]),4.3,color,
      visible * Math.min(1, Math.max(0, (pen-x)*4))));
    g.dot(px,ordinate(values[i]),6.2,color,linked);
    const cx = 715+i*120;
    g.line([cx-37,660,cx-22,660], color, 4, visible);
    type(g,name,cx,660,23,b.fade('curves'),'left');
    if (!linked) return;
    // The two canvas backends both support stroked paths. Adjacent radial strokes
    // cover the sector at its outer radius, using the raw (unscaled) observations.
    const sweep = values[i]/total*2*Math.PI;
    const fan: Point[] = [];
    for (let j=0; j<=96; j++) {
      const theta = angle+sweep*j/96;
      fan.push([1299,477],[1299+64*Math.cos(theta),477+64*Math.sin(theta)]);
    }
    g.path(fan,color,4.8,linked);
    boundaries.push(angle);
    angle += sweep;
  });
  for (const t of boundaries) {
    g.line([1299,477,1299+64*Math.cos(t),477+64*Math.sin(t)],P.white,1.3,linked);
  }
  type(g,'Share at x',1299,591,27,linked);
}

export function continuation(g: Stage, b: Clock) {
  headings(g,b,[
    ['welcome','基座续写难控精细指令','Base ≠ Fine-Grained Control'],
    ['plot','4 条曲线与双侧纵轴联动画图','4 Curves, Twin Axes & Pie'],
    ['today','今讲从基座跨向聊天助手','Today: GPT-3 → ChatGPT'],
  ]);
  // The three landings carry the time axis even before the plotting request arrives.
  g.path([[228,751],[566,751],[566,702],[1415,702],[1415,305],[1688,305]],P.axis,3,1,true);
  const base = b.fade('base'), chart = b.fade('plot'), next = b.fade('next');
  type(g,'GPT-3 Base',397,517,45);
  type(g,'Text continuation',397,573,28);
  ruleLines(g,265,623,[225,190,140],27,P.cyan,mix(.42,1,base));
  const extension = 88 * travel(b,'copy','few');
  g.line([424,677,424+extension,677],P.gold,4,b.fade('copy'));
  g.line([228,751,mix(228,566,travel(b,'base','plot')),751],P.cyan,4,b.fade('base'));
  type(g,'L15',614,240,30,1,'left',P.gold);
  type(g,'GPT-3 → ChatGPT',614,300,47,1,'left');
  g.line([614,205,1391,205],P.gold,2,.7,false,true);
  // Sketch the increasing task constraints while the lecturer describes the transition.
  const notes = [
    ['lecture','CS336'],['leave','Pretraining'],['mid','Mid-training'],['post','Post-training'],
  ] as const;
  notes.forEach(([cue,word],i) => {
    const x = 664+i*182;
    const a = b.fade(cue)*(1-chart);
    g.dot(x,469,7,i===3?P.gold:P.cyan,a);
    if (i<3) {
      g.line([x+21,469,x+154,469],P.axis,2,a);
      const segment = (['lecture','data','craft'] as const)[i];
      g.line([x+21,469,mix(x+21,x+154,travel(b,segment,notes[i+1][0])),469],P.cyan,2,a);
    }
    type(g,word,x,526,23,a);
  });
  linkedPlot(g,b);
  type(g,'L16',1451,213,25,mix(.38,1,next),'left');
  type(g,'Reasoning models',1451,259,28,mix(.38,1,next),'left');
  type(g,'o1',1545,378,49,mix(.18,1,next));
  g.line([566,702,mix(566,1415,travel(b,'today','chat')),702],P.gold,3,b.fade('today'));
  type(g,'Fine-grained control',397,791,25,b.fade('control'));
  type(g,'Impossible',397,839,24,b.fade('impossible'),'center',P.coral);
  type(g,'Today · L15',1001,779,31,b.fade('today'));
  source(g,'Bubeck et al., 2023',chart);
}
