import {ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchors, curve, ellipse, line, math, node, text, type Painter, type Point} from './geometry';

export const rollouts: Painter = (g,b) => {
  anchors(g,b,[['bandwidth','带宽受限 · Memory-Bound Rollout'],['update','计算密集 · Compute-Dense Update'],
    ['reuse','采样复用 · Off-Policy Reuse']]);
  const reuse=b.fade('reuse',1.2), steps=b.fade('steps',1.4);
  const x=235, sample=532, dx=78;
  for(const [i,ty] of [356,617].entries()){
    const a=i?.28+.72*reuse:1;
    text(g,i?'离策略复用':'同策略 REINFORCE',414,ty-74,32,a);
    g.glass([x,ty-33,sample,66],P.coral,a);
    // Vertical strokes count successive decoding positions in the same rollout.
    for(let j=0;j<24;j++){
      const at=x+20+j*21.2;
      const on=ease((b.fade(i?'cached':'generate',2.3)*26-j)/2);
      line(g,at,ty+18,at,ty+18-(18+13*Math.sin(j*.78)**2)*on,P.white,2,a*(.3+.7*on));
    }
    for(let j=0;j<(i?4:1);j++){
      const on=i?ease(steps*5-j):b.fade('batch');
      const bx=x+sample+24+j*dx;
      g.data([bx,ty-33,60,66],P.green,a*(.18+.72*on));
    }
    line(g,x,ty+66,1181,ty+66,P.axis,2,a,true);
  }
  const gx=1453,gy=539,r=171;
  const polar=(t:number,radius:number):Point=>{
    const ang=Math.PI*(1.13+.74*t);
    return [gx+radius*Math.cos(ang),gy+radius*Math.sin(ang)];
  };
  curve(g,t=>polar(t,r),P.gloss,3);
  for(let i=0;i<=12;i++) {
    const [ax,ay]=polar(i/12,r-15),[bx,by]=polar(i/12,r-2);
    line(g,ax,ay,bx,by,i<4?P.coral:P.green,3);
  }
  const [px,py]=polar(.12+.72*steps,r-27);
  line(g,gx,gy,px,py,P.gold,5);
  g.dot(gx,gy,12,P.gold,1,true);
  text(g,'GPU 利用率',gx,gy+65,33);
  math(g,'rollout',496,766,33);
  line(g,237,807,767,807,P.coral,3);
  line(g,791,807,1085,807,P.green,3);
  math(g,'updates',937,766,33);
};

export const snapshots: Painter = (g,b) => {
  anchors(g,b,[['old','移动快照 · Moving Snapshot πold'],['ratio','重要性比值 · Importance Ratio ρₜ'],
    ['frozen','冻结参考 · Frozen Reference πref']]);
  const old=871+155*b.fade('refresh',1.1)+155*b.fade('kl',.82);
  const live=1018+150*b.fade('current',2)+160*b.fade('quotient',1.8)+150*b.fade('separate',1.8);
  const ref=.56+.44*b.fade('frozen');
  // The fixed anchor lives off the update axis. Only the sampling copy can advance.
  g.glass([225,354,313,284],P.blue,ref);
  curve(g,t=>[381+40*Math.cos(Math.PI*(1+t)),454+55*Math.sin(Math.PI*(1+t))],P.white,5,ref);
  g.data([325,455,112,70],P.blue,.85*ref);
  g.dot(381,486,8,P.white,ref,true);
  math(g,'π_{ref} = π_{SFT}',381,580,37,ref);
  line(g,380,659,380,712,P.blue,2);
  math(g,'KL(π_{θ} ‖ π_{ref})',380,755,34,ref);
  math(g,'ρ_{t}  =',835,307,53,.42+.58*b.fade('ratio'));
  math(g,'π_{θ}(a_{t} | s_{t})',1254,256,48,.42+.58*b.fade('ratio'));
  line(g,1003,313,1505,313,P.gold,3);
  math(g,'π_{old}(a_{t} | s_{t})',1254,369,48,.42+.58*b.fade('ratio'));
  line(g,694,593,1685,593,P.white,2,1,true);
  for(let i=0;i<16;i++)line(g,716+i*60,608,716+i*60,619,P.axis,2);
  node(g,[old-82,649,164,78],'π_{old}',P.cyan,38);
  line(g,old,594,old,636,P.cyan,3);
  g.dot(old,593,11,P.cyan,1,true);
  math(g,'π_{θ}',live,488,42);
  line(g,live,528,live,583,P.green,3);
  g.dot(live,593,11,P.green,1,true);
  line(g,old,544,live-21,544,P.gold,3,b.fade('ratio'),true);
  text(g,'策略更新',1590,759,29);
};

function gear(g: Parameters<Painter>[0], x:number,y:number,r:number,angle:number,a:number) {
  const teeth=12, points:Point[]=[];
  for(let i=0;i<=teeth*4;i++){
    const t=angle+Math.PI*2*i/(teeth*4), radius=(i%4===1||i%4===2)?r:r*.83;
    points.push([x+radius*Math.cos(t),y+radius*Math.sin(t)]);
  }
  g.path(points,P.gloss,2,a,true);
  ellipse(g,x,y,r*.35,r*.35,P.gloss,2,a);
  for(let j=0;j<3;j++){
    const t=angle+j*Math.PI*2/3;
    line(g,x+r*.38*Math.cos(t),y+r*.38*Math.sin(t),x+r*.8*Math.cos(t),y+r*.8*Math.sin(t),P.gloss,2,a);
  }
}

export const region: Painter = (g,b) => {
  anchors(g,b,[['explode','比值失真 · Exploding Ratio'],['region','置信圆盘 · TRPO Trust Region'],
    ['cost','2 阶负担 · Second-Order Overhead']]);
  const cx=622,cy=469,trust=b.fade('region',1.5),drift=b.fade('drift',3.8),bound=b.fade('bound',1.8);
  for(let k=0;k<5;k++){
    const rx=113+k*57,ry=59+k*32;
    curve(g,t=>{
      const u=2*Math.PI*t, ripple=1+.09*Math.cos(3*u+.4);
      return [cx+rx*ripple*Math.cos(u),cy+ry*ripple*Math.sin(u)-.16*rx*Math.cos(u)];
    },P.cyan,2,.5);
  }
  // Translucent concentric strokes suggest the permitted interior without hiding level sets.
  g.dot(cx,cy,111,P.green,.19*trust,true);
  ellipse(g,cx,cy,111,111,P.green,3,trust);
  const dx=34+268*drift-227*bound,dy=-dx*.47;
  line(g,cx,cy,cx+dx,cy+dy,P.gold,4,1,true);
  g.dot(cx,cy,8,P.cyan,1,true);
  math(g,'π_{old}',cx-48,cy+45,34);
  g.dot(cx+dx,cy+dy,9,P.gold,1,true);
  math(g,'π_{θ}',cx+dx+9,cy+dy-45,36);
  const explode=b.fade('explode'),collapse=b.fade('collapse');
  [0,1,2].forEach(i=>{
    const x=1012+i*62,y=591-i*78;
    line(g,x,y,x+67+37*i,y-37-i*25,P.coral,3,explode*(1-.82*bound),true);
  });
  math(g,'ρ_{t} → ∞',1471,346,53,explode*(1-.68*bound),P.coral);
  math(g,'ρ_{t} → 0',1471,443,53,collapse*(1-.68*bound),P.coral);
  math(g,'E [ KL(π_{old} ‖ π_{θ}) ] ≤ δ',1390,576,38,trust);
  line(g,235,706,1673,706,P.axis,1);
  const solve=b.fade('solve',2.4),turn=solve+b.fade('iterate',1.9);
  gear(g,365,787,56,.5*turn,.45+.55*solve);
  gear(g,455,791,43,-.64*turn,.45+.55*solve);
  math(g,'H Δθ = g',780,788,44,.38+.62*solve);
  text(g,'约束优化',1331,788,34,.4+.6*solve);
};

export const clip: Painter = (g,b) => {
  anchors(g,b,[['heuristic','1 阶启发 · PPO-Clip Objective'],['positive','正向截断 · Clip at 1 + ε'],
    ['negative','负向截断 · Clip at 1 − ε']]);
  math(g,'min ( ρ_{t} A_{t},   clip(ρ_{t}, 1 − ε, 1 + ε) A_{t} )',960,245,49,.48+.52*b.fade('minimum'));
  g.path([[379,274],[379,289],[1541,289],[1541,274]],P.gold,1.5,.55,true);
  for(const [i,cx] of [573,1347].entries()){
    const pos=i===0, hue=pos?P.green:P.coral, ox=cx-309, end=cx+300;
    const cy=pos?658:414;
    const graph=(t:number):Point=>{
      const v=pos?Math.min(t,1):Math.max(t,-1);
      return [cx+t*116,cy+(pos?-1:1)*(104+v*38)];
    };
    math(g,pos?'A_{t} > 0':'A_{t} < 0',cx,337,39);
    line(g,ox,cy,end,cy,P.white,2,1,true);
    line(g,ox,695,ox,379,P.white,2,1,true);
    // A dashed continuation shows exactly which part of the surrogate was discarded.
    const k=pos?1:-1;
    const [bx,by]=graph(k),[ex]=graph(k*2.15);
    g.line([bx,by,ex,cy+(pos?-1:1)*(104+k*2.15*38)],P.gloss,2,.7,false,true,true);
    const band=b.fade('band');
    [-1,0,1].forEach((v,j)=>{
      const x=cx+v*116;
      g.line([x,cy+9,x,701],P.axis,1,.65*band,false,true,true);
      line(g,x,710,x,723,P.gold,3);
      math(g,['1 − ε','1','1 + ε'][j],x,766,30);
    });
    math(g,'ρ_{t}',end-16,766,31);
    curve(g,t=>graph(mix(-2.15,k,t)),hue,5);
    curve(g,t=>graph(mix(k,2.15,t)),hue,5);
    const move=b.fade(pos?'right':'left',2.8);
    const [x,y]=graph(k*2*move);
    g.dot(x,y,10,P.gold,1,true);
    line(g,x,cy,x,y,P.gold,1.6,.76);
  }
};
