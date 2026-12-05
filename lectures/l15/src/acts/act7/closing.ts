import {Stage, Clock, P, on, between, anchors, mix, math, type Point} from './geometry';

export function close(g: Stage,b: Clock) {
  anchors(g,b,[['open','群体优化 · GRPO Variant'],['ceiling','代理高墙 · Proxy Ceiling'],['rlvr','下讲启幕 · Lecture 16: RLVR']]);
  const data=on(b,'data'), grpo=on(b,'grpo'), wall=on(b,'ceiling');
  const handoff=between(b,'handoff','verifier');
  // The three lecture objects leave together as the verifier staircase takes their place.
  const alpha=1-.82*handoff;
  const y=mix(488,405,handoff);
  for(const [i,x] of [445,960,1475].entries()){
    const color=[P.cyan,P.purple,P.coral][i];
    g.glass([x-226,y-160,452,320],color,.78*alpha);
    g.text(['人类偏好数据','偏好优化','代理奖励'][i],x,y-100,34,'anchor',{a:alpha});
  }
  // Repeated annotations disagree on the same pair.
  for(let i=0;i<4;i++){
    const x=307+i*78;
    g.data([x,y-30,45,12],i===2?P.coral:P.green,(.5+.5*data)*alpha);
    g.data([x,y+5,45,12],i===2?P.green:P.coral,(.5+.5*data)*alpha);
  }
  g.text('噪声与成本',445,y+97,29,'anchor',{a:alpha});
  math(g,'PPO → DPO',960,y-8,38,alpha);
  g.line([960,y+38,960,y+66],P.purple,2,grpo*alpha,true);
  g.text('GRPO · 作业',960,y+112,29,'anchor',{a:grpo*alpha});
  for(let i=0;i<4;i++){
    for(let j=0;j<3;j++){
      const x=1465+j*51+(i%2)*14;
      g.data([x,y+54-26*i,45,20],P.coral,(.45+.55*wall)*alpha);
    }
  }
  g.path([[1316,y+60],[1348,y+46],[1390,y+1],[1435,y-2]],P.gold,3,alpha);
  g.text('过度优化与失准',1475,y+112,26,'anchor',{a:alpha});
  for(const x of [690,1205]) g.line([x,y,x+28,y],P.gloss,2,alpha,true);
  const floor=787;
  g.line([218,floor,1702,floor],P.gloss,2,.7,true,true);
  // Preserve a fixed horizon. Only the green path and its policy marker climb.
  const progress=on(b,'compute',99), stair:Point[]=[[1023,floor-2]];
  for(let i=0;i<6;i++){
    const x=1023+100*i, h=28*(i+1);
    stair.push([x,floor-h],[x+100,floor-h]);
  }
  g.path(stair,P.green,4,handoff,true);
  const segment=progress*(stair.length-1), index=Math.min(Math.floor(segment),stair.length-2);
  const t=segment-index, a=stair[index], z=stair[index+1];
  g.dot(mix(a[0],z[0],t),mix(a[1],z[1],t),11,P.gold,on(b,'verifier'));
  g.text('Lecture 16 · RLVR',549,660,47,'anchor',{a:handoff});
  g.text('可验证奖励强化学习',549,733,31,'anchor',{a:handoff});
  g.text('客观验证器',1315,835,27,'anchor',{a:on(b,'verifier')});
  const fade=1-between(b,'farewell','end')*.78-.22*on(b,'end',b.row.frames-1-b.row.cues.end);
  g.items.forEach(mark=>{mark.a*=Math.max(0,fade);});
}
