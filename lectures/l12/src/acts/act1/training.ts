import {type Bounds, type Draw, Stage, P, bracket, chip, curve, enterNewMarks,
  ease, glass, ink, mix, on, packet, readHead, retire, route, span, tag, term} from './ink';

const upper: Bounds = [1380,255,264,96];
const lower: Bounds = [1380,565,264,96];
const loop = route([[715,303],[666,303],[666,614],[715,614]]);
const update = route([[1131,614],[1194,614],[1194,303],[1131,303]]);
const outputs = [303,613].map(y => curve([1194,458],[1284,458],[1256,y],[1380,y]));
const readPort = route([[332,492],[626,492],[626,458],[666,458]]);

function feed(g: Stage, tokens: string[], travel: number, a: number) {
  tokens.forEach((token,i) => {
    const x = 332 + i*75 - travel;
    const visible = a*ease((x-222)/54);
    g.text(token, x, 418, 36, 'sample', {font:'mono', a:visible});
    chip(g,x,477,26,9,P.cyan,visible);
  });
}

export const behavior: Draw = (g,b) => {
  const deciding = on(b,'choosing',55);
  const architecture = .35+.65*on(b,'architecture');
  const optimizer = .35+.65*on(b,'optimizer');
  term(g,'训练数据','Training data',232,157,1-.65*deciding);
  term(g,'模型行为','Behavior',1380,147,.35+.65*on(b,'behavior'));
  g.line([226,492,332,492],P.cyan,2,.78,false,true);
  g.path(readPort.points,P.cyan,2,.75,true);
  readHead(g,[299,370,66,122],.27+.73*on(b,'missing')*(1-deciding));
  const code = on(b,'code',18)*retire(b,'dna');
  const dna = on(b,'dna',18)*(1-.82*deciding);
  feed(g,['x','+=','1'],195*span(b,'code','dna'),code);
  feed(g,['A','C','G','T'],255*span(b,'dna','behavior'),dna);
  packet(g,readPort,span(b,'code','codeOut'),P.cyan,code);
  packet(g,readPort,span(b,'dna','english'),P.cyan,dna);

  const working = .46+.54*on(b,'loop');
  g.path(loop.points,P.blue,3,working,true);
  g.path(update.points,P.blue,3,working,true);
  g.line([690,614,713,614],P.blue,3,working,true);
  g.line([1156,303,1133,303],P.blue,3,working,true);
  tag(g,[715,255,416,96],'Architecture',P.blue,architecture,38);
  tag(g,[715,566,416,96],'Optimizer',P.blue,optimizer,38);
  ink(g,'Training loop',923,413,37,.40+.60*on(b,'train'));
  const parallel = on(b,'parallel');
  for (let i=0; i<3; i++) {
    const y = 480 + (i-1)*21*parallel;
    const a = i===1 ? on(b,'kernels') : parallel;
    g.line([803,y,1043,y],P.blue,1.4,.55*a);
    const travel = (b.frame-b.row.cues.kernels)/(160-46*on(b,'inference')) + i*.27;
    const u = ((travel%1)+1)%1;
    chip(g,mix(803,1043,u),y,21,7,P.cyan,a*ease(u/.10)*ease((1-u)/.12));
  }
  packet(g,loop,span(b,'loop','parallel'),P.cyan);
  packet(g,update,span(b,'scale','inference'),P.cyan);
  outputs.forEach((wire,i) => {
    const active = i===0 ? on(b,'codeOut')*retire(b,'english') : on(b,'english');
    g.path(wire.points,P.blue,2.4,.46+.54*active,true);
    const box = i===0 ? upper : lower;
    tag(g,box,i===0?'code':'English',P.blue,.42+.58*Math.max(active,deciding),38);
    bracket(g,[box[0]-10,box[1]-10,box[2]+20,box[3]+20],.88*active*(1-deciding));
  });
  bracket(g,[1366,234,294,450],on(b,'behavior',20));
};

const responseXs = [667,795,923,1051];
const toNumerator = route([[922,394],[922,327],[1228,327],[1284,303],[1366,303]]);
const toDenominator = route([[1111,451],[1212,451],[1283,613],[1366,613]]);
const feedback = route([[1512,681],[1512,739],[398,739],[398,512]]);

export const score: Draw = (g,b) => {
  const prepared = on(b,'test',38), answer = on(b,'responses'), compare = on(b,'compare');
  term(g,'正确率','Accuracy',1380,147,on(b,'fixed')*(.38+.62*on(b,'fraction')));
  term(g,'衡量进步','Measure of progress',255,183,on(b,'progress'));
  tag(g,[255,395,286,112],'Model',P.blue,.72+.28*on(b,'fixed'),42);
  g.line([541,451,602,451],P.blue,2.5,.9,true,true);
  ink(g,'Prompts',255,337,31,on(b,'prompts'),P.lightCyan,'anchor','left');

  // r_i stands for an arbitrary marked response. No fabricated benchmark score is needed.
  const symbols = ['r₁','…','rᵢ','rₙ'];
  responseXs.forEach((x,i) => {
    const a = .24+.76*answer;
    tag(g,[x-56,400,112,103],symbols[i],P.blue,a,39,answer);
  });
  readHead(g,[857,388,132,127],on(b,'decision')*retire(b,'count'));
  ink(g,'Responses',605,561,30,answer,P.white,'anchor','left');
  chip(g,923,380,28,12,P.green,compare);
  ink(g,'correct',887,355,25,compare,P.green,'anchor','right');
  const match = on(b,'answers');
  g.path(toNumerator.points,P.green,2.4,match,true);
  packet(g,toNumerator,span(b,'answers','fraction'),P.green,1,15);
  g.path(toDenominator.points,P.blue,2.5,answer,true);
  packet(g,toDenominator,span(b,'responses','correct'),P.cyan);
  const before = retire(b,'test');
  enterNewMarks(g,b);
  [upper,lower].forEach((box,i) => {
    glass(g,box,P.blue,.54+.46*prepared);
    ink(g,i===0?'code':'English',1512,box[1]+48,38,before);
    ink(g,i===0?'Correct':'All responses',1512,box[1]+48,35,
      on(b,i===0?'correct':'responses',20));
  });
  g.line([1350,456,1674,456],P.white,3,on(b,'fraction'),false,true);
  const focus = on(b,'count',32);
  bracket(g,[1371,554,282,118],focus*(1-on(b,'build',34)));
  for(const [i,cue] of ['open','closed'].entries()) {
    const x = 708+i*300, a = on(b,cue);
    tag(g,[x-111,618,222,70],i===0?'Open model':'Closed model',P.blue,a,28);
    g.path([[x,618],[x,593],[876,593]],P.blue,2,a,true);
  }
  g.line([876,593,876,515],P.gold,2,on(b,'same'),true,true);
  const build = span(b,'build','shape');
  feedback.trace(g,build,P.gold,2.5);
  const [x,y] = feedback.at(build);
  bracket(g,[x-23,y-18,46,36],on(b,'build',18),9);
  bracket(g,[245,383,306,137],on(b,'shape',27));
};

export const ruler = {left:314, right:1606, y:690};
export function graduations(g: Stage, a: number) {
  g.line([ruler.left,ruler.y,ruler.right,ruler.y],P.gold,2.5,a,false,true);
  for (let i=0; i<=32; i++) {
    const x = mix(ruler.left,ruler.right,i/32);
    const length = i%4===0 ? 25 : 10;
    g.line([x,ruler.y,x,ruler.y+length],P.axis,1.8,a);
  }
}
export function pointer(g: Stage, x: number, tip: number, a = 1) {
  chip(g,x,tip-48,9,62,P.gold,a);
  g.path([[x-13,tip-19],[x,tip],[x+13,tip-19]],P.gold,3,a,true);
}
const targetCenters = [555,1365];
const towardsIdea = targetCenters.map((x,i) => curve([x,345],[x,425],[815+290*i,399],[960,472]));
export const question: Draw = (g,b) => {
  const open = on(b,'take',72,24);
  const observed = on(b,'observable',42);
  term(g,'抽象目标','Construct',329,123,open);
  term(g,'观测量','Measure',314,506,on(b,'conversation')*(.32+.68*observed));
  targetCenters.forEach((x,i) => {
    const cx = mix(1512,x,open), cy=mix(613,295,open);
    const w = mix(264,454,open);
    const a = i===0 ? 1 : open;
    glass(g,[cx-w/2,cy-50,w,100],P.cyan,.68*a+.27*a*on(b,i===0?'conversation':'reasoning'));
    ink(g,i===0?'Conversation':'Reasoning',cx,cy,43,
      on(b,i===0?'conversation':'reasoning',32)*ease((open-.65)/.35));
    towardsIdea[i].trace(g,on(b,'turn',85),P.cyan,2.2,.8*on(b,'evaluate'));
  });
  graduations(g,.56+.44*observed);
  // The alternatives are branches of a common choice, independent of the two constructs.
  const choices: [number,string,string][] = [[692,'prompts','Prompt'],[1228,'environment','Environment']];
  for (const [x,cue,name] of choices) {
    const a=on(b,cue,32);
    g.path([[960,472],[x,472],[x,508]],P.cyan,2,a);
    ink(g,name,x,551,35,a);
  }
  const indecision = on(b,'input',80) - on(b,'answer',86);
  const left = on(b,'agree',72) - on(b,'disagree',70);
  const right = on(b,'disagree',70) - on(b,'observation',78);
  pointer(g,960-125*indecision-166*left+126*right,643-18*on(b,'observation',54),open);
};
