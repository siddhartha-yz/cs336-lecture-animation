import {Stage, Clock, P, anchors, on, between, mix, math, fraction, trace} from './geometry';

export function cancel(g: Stage, b: Clock) {
  anchors(g,b,[['open','难算配分 · Intractable Z(x)'],['common','同提示抵消 · Exact Cancellation'],['collide','可算差值 · Tractable Gap']]);
  const subtract = between(b,'subtract','collide'), burst = between(b,'collide','zero');
  const partition = on(b,'partition');
  g.text('同源提示 x',960,201,32,'anchor');
  // The fork physically connects the same conditioning variable to both terms.
  g.path([[960,243],[960,262],[527,262],[527,302]],P.cyan,3,1,true);
  g.path([[960,262],[1393,262],[1393,302]],P.cyan,3,1,true);
  for (const side of [0,1]) {
    const win = side === 0, x = win ? 527 : 1393, c = win ? P.green : P.coral;
    const suffix = win ? 'w' : 'l', active = on(b,win ? 'winner' : 'loser');
    g.glass([x-335,326,670,190],c,.56+.44*active);
    g.tex(`r(x, y_${suffix}) = \\beta\\log\\frac{\\pi_${suffix}}{\\pi_{\\text{ref}, ${suffix}}}`, x, 420, 38, 'formula', {color: P.white});
    g.text(win ? '胜出回答' : '落败回答',x,565,28,'anchor',{a:on(b,'pair')});
    const visible = partition * (1 - burst);
    const block = mix(x,960,subtract), y = mix(690,675,subtract);
    // Clear the type before the two identical plates occupy the same footprint.
    g.glass([block-139,y-47,278,94],P.purple,visible*(1-.42*subtract));
    g.tex('+\\,\\beta\\log Z(x)', block, y, 36, 'formula', {color: P.white, a: visible * (1 - subtract)});
  }
  g.tex('-', 960, 422, 68, 'formula', {color: P.white, a: .35 + .65 * on(b, 'subtract')});
  const dust = Math.sin(Math.PI*burst);
  for(let i=0;i<18;i++) {
    const phi=i*Math.PI*2/18, r=(40+12*(i%4))*burst;
    g.dot(960+r*Math.cos(phi),675+r*Math.sin(phi),2+i%3,P.gold,dust);
  }
  g.tex('\\beta\\!\\left[\\log\\frac{\\pi_w}{\\pi_{\\text{ref}, w}} - \\log\\frac{\\pi_l}{\\pi_{\\text{ref}, l}}\\right]', 960, 774, 34, 'formula', {color: P.white, a: on(b, 'collide', 57), write: on(b, 'collide', 57)});
  g.tex('Z(x) = \\sum_{y} \\pi_{\\text{ref}}(y \\mid x)\\exp\\!\\left(\\frac{r(x, y)}{\\beta}\\right)', 960, 796, 26, 'formula', {color: P.white, a: on(b, 'sum') * (1 - on(b, 'pair'))});
}

export function loss(g: Stage, b: Clock) {
  anchors(g,b,[['open','参考偏移 · Log-Ratio Shift h(y)'],['margin','偏好边际 · Scaled Margin m'],['objective','离线损失 · Offline DPO Loss']]);
  const margin=on(b,'margin'), loss=on(b,'objective'), data=on(b,'offline');
  // A pair of probability terms feeds one margin, which feeds one scalar objective.
  g.glass([230,211,1460,108],P.cyan,.82);
  g.tex('h(y) = \\log \\pi_\\theta(y \\mid x) - \\log \\pi_{\\text{ref}}(y \\mid x)', 960, 265, 42, 'formula', {color: P.white, a: .72 + .28 * on(b, 'shift'), write: mix(.5, 1, on(b, 'shift'))});
  g.line([960,341,960,380],P.cyan,3,margin,true);
  g.glass([433,403,1054,95],P.gold,.2+.8*margin);
  g.tex('m = \\beta\\,[h(y_w) - h(y_l)]', 960, 451, 42, 'formula', {color: P.white, a: .4 + .6 * margin, write: mix(.45, 1, margin)});
  g.line([960,519,960,553],P.gold,3,loss,true);
  g.glass([641,576,638,105],P.purple,.2+.8*loss);
  g.tex('\\mathcal{L}_{\\text{DPO}} = -\\mathbb{E}[\\log \\sigma(m)]', 960, 628, 40, 'formula', {color: P.white, a: .4 + .6 * loss, write: mix(.45, 1, loss)});
  // Stored comparisons stream to the gradient step, with the winner on top.
  g.text('离线偏好对',378,715,25,'anchor',{a:data});
  for(let i=0;i<5;i++){
    const x=237+60*i;
    g.data([x,750,37,11],P.green,data);
    g.data([x,774,37,11],P.coral,data);
  }
  g.line([552,765,660,765],P.cyan,3,data,true);
  g.text('监督梯度下降',804,765,30,'anchor',{a:data});
  const step=on(b,'descent');
  g.path([[900,793],[900,821],[698,821],[698,793]],P.green,2,step);
  [['无 RM','reward'],['无采样','rollout'],['无价值网','value']].forEach(([txt,cue],i)=>{
    const x=1100+200*i, a=on(b,cue,24);
    g.text(txt,x,767,26,'anchor',{a});
    g.line([x-55,790,x+55,790],P.axis,2,a);
    g.line([x-54,789,x+54,744],P.gloss,2,a*.85);
  });
}

export function gradient(g: Stage, b: Clock) {
  anchors(g,b,[['open','错误加权 · Error Weight β σ(−m)'],['tie','打平半权 · Tie Weight β/2'],['reverse','反向重罚 · Strong Correction']]);
  g.glass([214,184,1492,100],P.purple,.78);
  g.tex('\\beta\\,\\sigma(-m)\\!\\left[\\nabla \\log \\pi_\\theta(y_w \\mid x) - \\nabla \\log \\pi_\\theta(y_l \\mid x)\\right]', 960, 234, 38, 'formula', {color: P.white});
  const left=350, right=1505, base=747, height=359;
  const weight=(m:number)=>1/(1+Math.exp(m));
  const at=(m:number):[number,number]=>[mix(left,right,(m+5)/10),base-height*weight(m)];
  g.line([left,base,right+70,base],P.gloss,2,1,true,true);
  g.line([left,base,left,350],P.gloss,2,1,true,true);
  g.tex('\\beta', 285, base - height, 35, 'formula', {color: P.white});
  g.tex('\\beta/2', 277, base - height / 2, 32, 'formula', {color: P.white});
  g.tex('0', 315, base, 30, 'formula', {color: P.white});
  g.tex('m', 1629, base, 34, 'formula', {color: P.white});
  g.line([left+1,base-height/2,at(0)[0],base-height/2],P.axis,1.5,1,false,false,true);
  trace(g,u=>at(-5+10*u),P.cyan,1,.86,5);
  const m=3.8 - 3.8*on(b,'tie',92) - 3.6*on(b,'reverse',91);
  const [x,y]=at(m);
  g.line([x,base,x,y],P.gold,2,.9,false,false,true);
  g.dot(x,y,16,P.white,1,true);
  g.dot(x,y,12,P.gold);
  const gap=44, y2=815;
  g.tex('m \\gg 0', at(3.8)[0], y2, 31, 'formula', {color: P.white, a: on(b, 'positive')});
  g.tex('m = 0', at(0)[0], y2, 31, 'formula', {color: P.white, a: on(b, 'tie')});
  g.tex('m < 0', at(-3.6)[0], y2, 31, 'formula', {color: P.white, a: on(b, 'reverse')});
  const push=on(b,'push');
  g.line([right+gap,494,right+gap,494-79*weight(m)],P.green,5,push,true);
  g.line([right+gap+60,494,right+gap+60,494+79*weight(m)],P.coral,5,push,true);
}
