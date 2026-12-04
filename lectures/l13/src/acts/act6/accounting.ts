import {ease, mix, type Clock, type Stage} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {bend, between, brackets, fork, ink, node, onWord, ORIGIN, RIGHT, ruler, RULER_H, RULER_Y,
  solid, SPAN, term, until, webPage, type Painter, type Point} from './geometry';

export const nestedCorpus: Painter = (g,b) => {
  const full = onWord(b,'corpus'), subset = onWord(b,'subset');
  ruler(g,'Nemotron-CC','6.3T',full);
  const subsetW = SPAN*1.1/6.3, edge = ORIGIN+subsetW;
  // The subset uses the parent's origin and scale, inside its fixed outer border.
  solid(g,[ORIGIN,RULER_Y+12,subsetW,RULER_H-24],P.green,subset);
  brackets(g,ORIGIN,RULER_Y-7,subsetW,RULER_H+14,subset,P.green);
  const middle = ORIGIN+subsetW/2, measureY = 644;
  g.path([[ORIGIN,345],[ORIGIN,measureY],[edge,measureY],[edge,345]],P.green,1.8,subset,true);
  ink(g,'1.1T',middle,545,61,subset,{color:P.green,role:'number'});
  term(g,'优质子集','High-quality subset',ORIGIN,718,28,subset,'left',subset);
  const intro = b.fade('full',.5)*(1-b.fade('inside',.9));
  term(g,'完整语料','Full corpus',RIGHT,398,29,intro,'right',intro);

  const test = b.fade('model',.67);
  const compared = b.fade('earlier',.5);
  // The branch starts under the green interval. No third piece is appended to the ruler.
  fork(g,[edge,measureY],[659,600],P.green,test);
  const train = between(b,'trained','outcome');
  g.dot(...bend([edge,measureY],[659,600],train),6,P.green,b.fade('trained')*until(b,'outcome'));
  node(g,[659,535,367,131],P.blue,'Model','high-quality subset',test,39);
  const better = onWord(b,'outcome');
  fork(g,[1026,600],[1266,624],P.blue,test);
  g.glass([1268,535,382,192],P.blue,test);
  ink(g,'Evaluation',1459,592,38,test);
  ink(g,'favorable comparison',1459,667,29,better);
  ink(g,'earlier datasets',888,753,29,compared);
  fork(g,[1026,752],[1266,669],P.blue,compared*.72);
  const selection = b.fade('selection')*until(b,'size');
  g.dot(edge,RULER_Y+RULER_H/2,6,P.gold,selection);
  const size = b.fade('size',.38);
  const performance = b.fade('performance',.48);
  brackets(g,middle-92,490,184,110,size*(1-performance));
  brackets(g,1255,522,408,219,performance);
};

const left = 747, right = 1178, top = 430, radius = 89, straight = right-left;
const lap = 2*straight + 2*Math.PI*radius, reader = 988;

// Distance is measured along a closed rail. Both turnarounds are tangent to their straight.
function beltPoint(distance: number): Point {
  let d = ((distance%lap)+lap)%lap;
  if (d<=straight) return [left+d,top];
  d-=straight;
  if (d<=Math.PI*radius) {
    const angle = d/radius;
    return [right+radius*Math.sin(angle),top+radius-radius*Math.cos(angle)];
  }
  d-=Math.PI*radius;
  if (d<=straight) return [right-d,top+2*radius];
  const angle = (d-straight)/radius;
  return [left-radius*Math.sin(angle),top+radius+radius*Math.cos(angle)];
}
const beltOutline = Array.from({length:113},(_,i)=>beltPoint(lap*i/112));

function trainingReference(g: Stage,b: Clock,y: number,name: string,trillions: number,model: string,count: string) {
  const shown = b.fade(model,.40);
  ink(g,name,1346,y,32,shown,{align:'left'});
  ink(g,trillions+'T',1664,y,49,onWord(b,count),{align:'right',color:P.gold,role:'number'});
  solid(g,[1346,y+41,318*trillions/36,16],P.blue,onWord(b,count));
}

export const epochs: Painter = (g,b) => {
  const training = b.fade('training');
  const repeat = b.fade('repeats');
  const end = b.fade('next',.85);
  term(g,'训练读入量','Tokens seen',1664,126,32,1,'right',b.intro());
  trainingReference(g,b,201,'Llama 3',15,'llama','llamaTokens');
  trainingReference(g,b,310,'Qwen 3',36,'qwen','qwenTokens');

  webPage(g,250,375);
  term(g,'独立文本','Distinct text',250,313,31,1,'left',b.intro());
  ink(g,'1 page',250,604,48,mix(.64,1,b.fade('samePage')),{align:'left',role:'number'});
  g.line([590,459,645,459],P.cyan,2.3,1,true,true);
  g.path(beltOutline,P.green,2.6,mix(.48,1,repeat),true);

  const first = between(b,'repeats','sequence');
  const rewind = between(b,'sequence','twice');
  const second = between(b,'twice','doubled');
  const headOffset = reader-left, run = headOffset-36;
  const distance = 36 + run*first + (lap-run)*rewind + run*second;
  // The very same five pieces return under the head. Only crossings on the upper rail count.
  const pieces = [34,22,42,26,30];
  let offset = 0, crossed = 0;
  for (const w of pieces) {
    const [x,y] = beltPoint(distance+offset+w/2);
    solid(g,[x-w/2,y-14,w,28],P.green);
    const under = ease(1-Math.abs(x-reader)/(w/2+4))*ease(1-Math.abs(y-top)/25);
    solid(g,[x-w/2,y-14,w,28],P.gold,under);
    const passed = (p: number) => Math.min(1,Math.max(0,(36+run*p+offset+w-headOffset)/w));
    crossed += passed(first)+passed(second);
    offset += w+9;
  }
  g.path([[reader-13,top-60],[reader,top-31],[reader+13,top-60]],P.gold,3.3,1,true);
  g.path([[reader-13,top+61],[reader,top+32],[reader+13,top+61]],P.gold,3.3,1,true);
  ink(g,'read',reader,top-96,31,1);
  ink(g,'N tokens',reader,top+2*radius+71,29,repeat);

  // Count on a separate axis. N is the length of this strip; the model references above
  // give no information about their epoch counts.
  const axisX = 1346, axisY = 686, unit = 148;
  const count = crossed/pieces.length;
  g.line([axisX,axisY,axisX+2*unit,axisY],P.axis,2,1,false,true);
  for (let k=0;k<=2;k++) g.line([axisX+k*unit,axisY,axisX+k*unit,axisY+13],P.axis,1.6);
  if (count>0) solid(g,[axisX,axisY-47,count*unit,37],P.green);
  ink(g,'0',axisX,733,25);
  ink(g,'N',axisX+unit,733,29);
  ink(g,'2N',axisX+2*unit,733,29);
  ink(g,'tokens read',axisX,578,33,training*until(b,'optimizer'),{align:'left'});
  ink(g,'optimizer',axisX,578,34,b.fade('optimizer'),{align:'left'});
  const one = onWord(b,'sequence')*until(b,'doubled',16);
  ink(g,'N',axisX+2*unit,578,56,one,{align:'right',color:P.gold,role:'number'});
  ink(g,'2N',axisX+2*unit,578,56,onWord(b,'doubled'),{align:'right',color:P.gold,role:'number'});

  const quality = b.fade('quality')*until(b,'rewrite',15);
  const rewriting = b.fade('rewrite',.44)*(1-end);
  term(g,'选文','Selection',250,735,28,quality,'left',quality);
  term(g,'改写','Rephrase',250,735,28,rewriting,'left',rewriting);
  const code = b.fade('code',.4), permission = b.fade('permission',.4);
  term(g,'代码结构','Code structure',250,735,28,code,'left',code);
  term(g,'使用许可','Permission',676,735,28,permission,'left',permission);
};
