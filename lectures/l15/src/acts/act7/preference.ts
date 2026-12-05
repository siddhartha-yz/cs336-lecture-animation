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
    math(g,'r(x, y_{'+suffix+'}) = β log',x-122,420,42);
    fraction(g,x+136,420,185,'π_{'+suffix+'}','π_{ref,'+suffix+'}',37,c);
    g.text(win ? '胜出回答' : '落败回答',x,565,28,'anchor',{a:on(b,'pair')});
    const visible = partition * (1 - burst);
    const block = mix(x,960,subtract), y = mix(690,675,subtract);
    // Clear the type before the two identical plates occupy the same footprint.
    g.glass([block-139,y-47,278,94],P.purple,visible*(1-.42*subtract));
    math(g,'+ β log Z(x)',block,y,38,visible*(1-subtract));
  }
  math(g,'−',960,422,80,.35+.65*on(b,'subtract'));
  const dust = Math.sin(Math.PI*burst);
  for(let i=0;i<18;i++) {
    const phi=i*Math.PI*2/18, r=(40+12*(i%4))*burst;
    g.dot(960+r*Math.cos(phi),675+r*Math.sin(phi),2+i%3,P.gold,dust);
  }
  math(g,'β [log (π_{w} / π_{ref,w}) − log (π_{l} / π_{ref,l})]',960,780,42,on(b,'collide',57));
  math(g,'Z(x) = Σ_{y} π_{ref}(y|x) exp(r(x,y)/β)',960,800,32,on(b,'sum')*(1-on(b,'pair')));
}

export function loss(g: Stage, b: Clock) {
  anchors(g,b,[['open','参考偏移 · Log-Ratio Shift h(y)'],['margin','偏好边际 · Scaled Margin m'],['objective','离线损失 · Offline DPO Loss']]);
  const margin=on(b,'margin'), loss=on(b,'objective'), data=on(b,'offline');
  // A pair of probability terms feeds one margin, which feeds one scalar objective.
  g.glass([230,211,1460,108],P.cyan,.82);
  math(g,'h(y) = log π_{θ}(y|x) − log π_{ref}(y|x)',960,265,47,.72+.28*on(b,'shift'));
  g.line([960,341,960,380],P.cyan,3,margin,true);
  g.glass([433,403,1054,95],P.gold,.2+.8*margin);
  math(g,'m = β [h(y_{w}) − h(y_{l})]',960,451,46,.4+.6*margin);
  g.line([960,519,960,553],P.gold,3,loss,true);
  g.glass([641,576,638,105],P.purple,.2+.8*loss);
  math(g,'L',753,628,46,.4+.6*loss);
  math(g,'DPO',793,647,20,.4+.6*loss);
  math(g,'= −E [log σ(m)]',1006,628,43,.4+.6*loss);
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
  math(g,'β σ(−m) [∇ log π_{θ}(y_{w}|x) − ∇ log π_{θ}(y_{l}|x)]',960,234,42);
  const left=350, right=1505, base=747, height=359;
  const weight=(m:number)=>1/(1+Math.exp(m));
  const at=(m:number):[number,number]=>[mix(left,right,(m+5)/10),base-height*weight(m)];
  g.line([left,base,right+70,base],P.gloss,2,1,true,true);
  g.line([left,base,left,350],P.gloss,2,1,true,true);
  math(g,'β',285,base-height,35);
  math(g,'β/2',277,base-height/2,33);
  math(g,'0',315,base,30);
  math(g,'m',1629,base,34);
  g.line([left+1,base-height/2,at(0)[0],base-height/2],P.axis,1.5,1,false,false,true);
  trace(g,u=>at(-5+10*u),P.cyan,1,.86,5);
  const m=3.8 - 3.8*on(b,'tie',92) - 3.6*on(b,'reverse',91);
  const [x,y]=at(m);
  g.line([x,base,x,y],P.gold,2,.9,false,false,true);
  g.dot(x,y,16,P.white,1,true);
  g.dot(x,y,12,P.gold);
  const gap=44, y2=815;
  math(g,'m >> 0',at(3.8)[0],y2,31,on(b,'positive'));
  math(g,'m = 0',at(0)[0],y2,31,on(b,'tie'));
  math(g,'m < 0',at(-3.6)[0],y2,31,on(b,'reverse'));
  const push=on(b,'push');
  g.line([right+gap,494,right+gap,494-79*weight(m)],P.green,5,push,true);
  g.line([right+gap+60,494,right+gap+60,494+79*weight(m)],P.coral,5,push,true);
}
