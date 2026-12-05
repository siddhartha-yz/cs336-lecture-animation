import {P, Clock, Stage, anchor, glassLabel, disk, enter, mix, text, tower, wire} from './ink';

const topY=410,lowerY=606;
function pair(g:Stage,a:number){
  tower(g,1356,topY+34,97,P.purple,a);
  tower(g,1524,topY+34,97,P.purple,a);
}

export function question(g:Stage,b:Clock){
  const lift=enter(b,'student',93),toggle=enter(b,'toggle'),route=enter(b,'route'),one=enter(b,'one');
  const cardY=mix(324,199,lift),cardH=mix(124,69,lift);
  anchor(g,'3 大主旨 · Reward, GRPO, Smooth RLVR',960,cardY-cardH/2-49,31);
  [
    ['防作弊奖励','reward',P.gold],['GRPO 更新','grpo',P.lightCyan],['RLVR 更平滑','smooth',P.green],
  ].forEach(([label,cue,color],i)=>{
    const cx=530+430*i,a=mix(.59,1,enter(b,cue));
    g.glass([cx-195,cardY-cardH/2,390,cardH],color,a);
    g.data([cx-165,cardY-11,10,22],color,a);
    text(g,label,cx+8,cardY,29,a);
  });
  const show=mix(.25,1,lift);
  g.glass([238,415,433,195],P.blue,show);
  text(g,'Qwen3',454,454,29,show);
  text(g,'Off',320,533,25,show);
  text(g,'On',586,533,25,show);
  g.rect([381,504,149,56],P.lightCyan,2,show,true);
  disk(g,mix(410,502,toggle),532,18,P.lightCyan,show);
  anchor(g,'开关之谜 · Thinking Toggle',454,680,27,show);
  const forkX=955;
  wire(g,[[671,513],[forkX-41,513]],P.lightCyan,b.frame,toggle,0,151,.25);
  wire(g,[[forkX+41,513],[1064,513],[1174,topY],[1270,topY]],P.purple,b.frame,route,0,157,.25);
  wire(g,[[forkX+41,513],[1064,513],[1174,lowerY],[1326,lowerY]],P.cyan,b.frame,one,.35,157,.25);
  text(g,'?',forkX,513,73,show,P.gold,'question');
  pair(g,show);
  tower(g,1440,lowerY+38,142,P.cyan,show);
  text(g,'API 分流至 2 套后端',1440,topY-103,26,show);
  text(g,'同 1 套权重，另有控制',1440,lowerY+87,26,show);
  anchor(g,'架构猜想 · 2 Models or 1',1440,topY+87,25,show);
  text(g,'思考开关会切换后端模型，还是控制同 1 套权重？',960,759,32,one,P.gold,'question');
}

export function reveal(g:Stage,b:Clock){
  const one=enter(b,'weights'),reject=enter(b,'servers'),tag=enter(b,'tag');
  const instant=enter(b,'instant',47),off=enter(b,'off',36),manual=enter(b,'manual',53);
  // Retain the two candidate model positions through the answer.
  pair(g,mix(.55,.21,reject));
  g.line([1272,topY+49,1590,topY-73],P.gloss,3,reject);
  text(g,'API 后端分流',1440,topY-110,26,mix(.81,.43,reject));
  tower(g,1440,lowerY+38,202,P.cyan,mix(.58,1,one));
  anchor(g,'单模统一 · 1 Unified Model',1440,lowerY+105,29);
  g.glass([237,289,706,347],P.blue);
  anchor(g,'提示掌舵 · Control in Prompt',590,216,31);
  text(g,'Qwen3',316,344,26,1,P.lightCyan);
  const chosen=mix(0,1,instant);
  glassLabel(g,[278,414,246,75],'/think',P.gold,34,mix(1,.43,chosen));
  glassLabel(g,[586,414,310,75],'/no_think',P.gold,34,mix(.43,1,chosen));
  const x=mix(401,741,chosen);
  g.line([x-74,512,x+74,512],P.gold,4,mix(.42,1,tag),false,true);
  text(g,'手写提示：展开推导',590,572,28,manual,P.gold);
  wire(g,[[943,465],[1048,465],[1186,lowerY],[1336,lowerY]],P.cyan,b.frame,mix(.3,1,one));
  // Keep the weights fixed; only the length of the output trace follows the prompt.
  const reasoning=mix(1,0,off)+manual*off;
  const extent=mix(42,286,reasoning);
  g.line([1152,762,1152+extent,762],P.green,4,enter(b,'long'),false,true);
  for(let j=0;j<5;j++)disk(g,1152+extent*j/4,762,4,P.green,enter(b,'long'));
  text(g,'生成轨迹',1581,762,24,enter(b,'long'),P.gloss);
  anchor(g,'人工可覆写 · Manual CoT Override',590,719,30);
}
