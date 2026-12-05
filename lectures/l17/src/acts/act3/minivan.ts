import {Clock, Stage, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {heading, keys, outline, type Point} from './drawing';

function wheel(g:Stage,x:number,y:number,turn:number){
  g.dot(x,y,54,P.gloss,1,true);
  g.dot(x,y,47,P.bg);
  g.dot(x,y,28,P.blue,.86);
  for(let i=0;i<5;i++){
    const phi=i*2*Math.PI/5+turn;
    g.line([x+8*Math.cos(phi),y+8*Math.sin(phi),x+21*Math.cos(phi),y+21*Math.sin(phi)],P.white,2);
  }
  g.dot(x,y,5,P.white);
}

export function minivan(g: Stage,b: Clock) {
  const show=b.fade('show'),stroke=b.fade('iron',1.4),moving=b.fade('moving',1.5),
    ask=b.fade('ask'),explain=b.fade('explain'),neutral=b.fade('neutral'),relation=b.fade('action');
  heading(g,'车尾熨衣','LLaVA  ·  视觉常识');
  // Side elevation with an open liftgate. Wheels and liftgate belong to the same chassis.
  const body:Point[]=[[248,590],[256,544],[271,515],[339,493],[407,405],[445,383],[657,383],
    [687,409],[698,529],[703,589],[660,589],[645,556],[619,539],[594,539],[563,556],
    [548,589],[412,589],[399,554],[369,538],[345,539],[317,554],[304,589],[248,590]];
  outline(g,body,P.cyan,6);
  outline(g,[[349,489],[418,412],[459,412],[459,488],[349,489]],P.lightCyan,4);
  outline(g,[[482,412],[558,412],[558,488],[482,488],[482,412]],P.lightCyan,4);
  outline(g,[[581,412],[646,412],[665,484],[581,484],[581,412]],P.lightCyan,4);
  g.line([471,505,471,566],P.cyan,3);
  g.line([487,509,510,509],P.gloss,4);
  outline(g,[[674,389],[765,331],[858,339]],P.cyan,5);
  g.line([697,470,764,350],P.gloss,3);
  g.line([689,584,948,584],P.cyan,7);
  g.line([244,607,299,607],P.gloss,5);
  wheel(g,357,593,-moving*3.4);
  wheel(g,604,593,-moving*3.4);
  g.line([222,654,998,654],P.axis,2,1,false,true);
  for(let i=0;i<3;i++){
    const x=732+i*75;
    g.line([x+24*moving,622,x+39+24*moving,622],P.gloss,2,moving);
  }
  // Feet on the rear platform, one arm following the iron across the garment.
  const a=.48+.52*show, handX=mix(858,889,stroke);
  g.dot(780,379,18,P.white,a,true);
  outline(g,[[780,401],[768,442],[767,470],[786,507],[793,576],[810,576]],P.white,5,a);
  outline(g,[[766,465],[754,512],[732,575],[718,575]],P.white,5,a);
  outline(g,[[781,409],[810,437],[handX,444]],P.white,5,a);
  outline(g,[[770,414],[795,447],[829,451]],P.gloss,4,a);
  outline(g,[[801,466],[941,466],[963,473],[952,479],[800,479],[801,466]],P.gold,4,a);
  g.line([818,486,914,572],P.gloss,4,a);
  g.line([935,486,853,572],P.gloss,4,a);
  outline(g,[[handX-11,459],[handX-5,445],[handX+12,445],[handX+25,459],[handX-11,459]],P.orange,3,a);
  outline(g,[[914,467],[925,482],[925,502],[942,503],[942,480],[936,468]],P.purple,3,a);
  g.text('熨衣板',876,705,28,'anchor',{color:P.gold,a:stroke});
  g.text('行驶中的车辆',472,705,28,'anchor',{color:P.cyan,a:moving});
  // Both prompts point to the same physical relation.
  g.text('用户提问',1063,219,30,'anchor',{align:'left'});
  g.glass([1063,267,625,88],P.purple,.30+.70*ask);
  g.text('画面里有什么反常之处？',1375,311,31,'question',{a:.30+.70*ask});
  g.glass([1063,392,625,88],P.purple,.18+.82*neutral);
  g.text('请描述这张图。',1375,436,31,'question',{a:.26+.74*neutral});
  g.line([1376,502,1376,554],P.green,3,b.fade('unusual'),true);
  g.text('通常不会在车尾熨衣服。',1376,603,39,'anchor',{a:.18+.82*explain});
  g.line([1064,654,1688,654],P.green,2,relation,false,true);
  g.text('动作 × 场所',1376,709,33,'anchor',{color:P.green,a:b.fade('beyond')});
  keys(g,[['违和推理 · Ironing on a Minivan',P.cyan,b.fade('example')],
    ['无需诱导 · Spotted on Neutral Prompt',P.purple,neutral],['关系理解 · Action-Location Commonsense',P.green,b.fade('place',.20)]]);
}

