import {mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchors, curve, ellipse, line, math, node, text, type Painter} from './geometry';

export const bandit: Painter = (g,b) => {
  anchors(g,b,[['bandit','上下文赌博机 · Contextual Bandit'],['answer','单步整答 · Single Action y'],
    ['reward','标量奖励 · Scalar Reward r(x,y)']]);
  const prompt = b.fade('prompt'), answer = b.fade('answer',1.35), pay = b.fade('reward',1.1);
  const obsolete = b.fade('states',.9);
  // The crossed-out alternative has its own rail, apart from the response ribbon.
  for (let i=0;i<4;i++) {
    const x=582+i*209, a=.33-.15*obsolete;
    node(g,[x,234,125,74],'s_{'+i+'}',P.gloss,32,a);
    if(i<3) line(g,x+137,271,x+193,271,P.gloss,2,a,true);
  }
  line(g,560,333,mix(560,1355,obsolete),mix(333,207,obsolete),P.coral,4,obsolete);
  text(g,'环境状态转移',960,373,24,.8);
  node(g,[219,463,238,116],'x',P.cyan,66,.62+.38*prompt);
  line(g,481,521,571,521,P.cyan,3,1,true);
  g.glass([596,436,714,170],P.cyan,.62+.38*answer);
  math(g,'π_{θ}(y | x)',951,485,45);
  // All token cells unfold as a single strip, without intermediate environmental actions.
  for(let i=0;i<12;i++) {
    const x=634+i*54;
    g.data([x,544,42,25],P.cyan,.18+.68*answer);
  }
  line(g,1335,521,1431,521,P.purple,3,.4+.6*pay,true);
  node(g,[1456,463,245,116],'r(x, y)',P.purple,43,.28+.72*pay);
  g.dot(mix(1336,1424,pay),521,6,P.gold,pay*(1-pay)*4,true);
  g.path([[596,648],[596,681],[1310,681],[1310,648]],P.white,2,.72,true);
  math(g,'y',953,731,52);
};

export const preference: Painter = (g,b) => {
  anchors(g,b,[['pair','分差映射 · Score Gap Δr'],['curve','胜率曲线 · Bradley-Terry σ(Δr)'],
    ['loss','奖励损失 · Binary Cross-Entropy']]);
  const win=b.fade('win',1.8), lose=b.fade('lose',1.3), gap=b.fade('gap',1.45);
  const left=355, unit=120, w=2.2+1.25*win+.48*gap, l=2.2-.74*lose;
  const mid=1280, cy=453, scale=85;
  const logistic=(v:number)=>1/(1+Math.exp(-v));
  const y=(v:number)=>607-308*logistic(v);
  math(g,'r(x, y)',550,238,36);
  for(const [index,score] of [w,l].entries()){
    const ty=357+index*131;
    math(g,index?'y_{l}':'y_{w}',282,ty,43);
    g.data([left,ty-19,unit*score,38],index?P.coral:P.green,.88);
  }
  const a=.28+.72*b.fade('pair');
  for(const x of [left+l*unit,left+w*unit]) line(g,x,551,x,605,P.gold,2,a);
  line(g,left+l*unit,578,left+w*unit,578,P.gold,3,a);
  math(g,'Δr',left+(l+w)*unit/2,643,36,a);
  line(g,964,607,1615,607,P.white,2,1,true);
  line(g,mid,625,mid,249,P.axis,2,1,true);
  text(g,'胜率',1181,249,26);
  math(g,'Δr',1659,609,33);
  math(g,'½',1003,cy-29,31);
  g.line([974,cy,mid,cy],P.gloss,1,.7,false,true,true);
  curve(g,t=>{const v=-3.6+7.2*t;return [mid+scale*v,y(v)];},P.purple,5,.5+.5*b.fade('curve'));
  const d=(w-l)*b.fade('probability',1.6), px=mid+scale*d, py=y(d);
  g.line([px,607,px,py],P.gold,2,1,false,true,true);
  g.line([mid,py,px,py],P.gold,2,.7,false,true,true);
  g.dot(px,py,10,P.gold,1,true);
  line(g,252,714,1670,714,P.axis,1);
  math(g,'L_{RM} = −E [ log σ( r(x, y_{w}) − r(x, y_{l}) ) ]',960,776,42,.3+.7*b.fade('loss'));
};

export const tether: Painter = (g,b) => {
  anchors(g,b,[['climb','奖励爬坡 · Reward rφ(x,y)'],['penalty','冻结缰绳 · −β KL(π ‖ πSFT)'],
    ['mix','可选混合 · Optional γ = 0']]);
  const climb=b.fade('climb',3.05), pull=b.fade('return',2.2);
  const u=.15+.7*climb-.46*pull;
  const terrain=(t:number):[number,number]=>[465+1155*t,687-252*t*t];
  const [x,ground]=terrain(u), y=ground-29;
  const obj=b.fade('objective'), optional=b.fade('mix');
  g.path([[271,207],[241,207],[241,339],[271,339]],P.axis,2,1,true);
  g.path([[1649,207],[1679,207],[1679,339],[1649,339]],P.axis,2,1,true);
  math(g,'max   E_{πθ} [ r_{φ}(x, y) − β log (π_{θ}(y | x) / π_{SFT}(y | x)) ]',960,236,43,.4+.6*obj);
  math(g,'+ γ E_{pretrain} [ log π_{θ}(text) ]',889,314,34,.23+.77*optional);
  math(g,'γ = 0',1330,314,34,b.fade('plain'),P.gloss);
  curve(g,terrain,P.purple,4);
  for(let i=0;i<26;i++){
    const [px,py]=terrain(i/25);
    line(g,px,py+9,px-12,py+29,P.purple,2,.45);
  }
  g.data([280,492,27,235],P.cyan,.88);
  g.data([220,731,147,22],P.cyan,.88);
  math(g,'π_{SFT}',295,805,39);
  const tension=b.fade('penalty',1.85);
  curve(g,t=>[mix(308,x-28,t),mix(570,y,t)+(1-tension*.8)*84*Math.sin(Math.PI*t)],
    P.gold,4,.55+.45*tension);
  ellipse(g,x,y,26,26,P.cyan,4);
  g.dot(x,y,17,P.cyan,.85,true);
  math(g,'π_{θ}',x,y-65,38);
  math(g,'r_{φ}(x, y)',1609,385,37);
  const bad=b.fade('noise')*(1-pull);
  g.glass([1137,686,430,83],P.coral,bad);
  text(g,'乱码   /   % # ? %',1352,727,31,bad);
  math(g,'−β KL(π_{θ} ‖ π_{SFT})',870,795,40,tension);
};

export const gradient: Painter = (g,b) => {
  anchors(g,b,[['gap','不可微采样 · Non-Differentiable'],['bridge','对数技巧 · REINFORCE Trick'],
    ['sft','加权微调 · Reward-Weighted SFT']]);
  const broken=b.fade('gap'), identity=b.fade('bridge'), weighted=b.fade('sft');
  // Discrete outcomes are separated by a physical break in the probability rail.
  for(let i=0;i<6;i++){
    const h=[47,85,138,106,69,35][i];
    g.data([256+i*51,412-h,33,h],P.cyan,.85);
  }
  math(g,'π_{θ}',398,461,39);
  line(g,593,352,852,352,P.white,2,1,true);
  g.path([[920,263],[896,313],[935,347],[898,395],[920,433]],P.coral,5,.45+.55*broken,true);
  line(g,978,352,1122,352,P.white,2,.8,true);
  for(let i=0;i<4;i++) node(g,[1150+i*124,304,97,96],'y_{'+(i+1)+'}',P.cyan,36,.48+.52*b.fade('tokens'));
  line(g,237,526,1678,526,P.axis,1);
  math(g,'∇_{θ} E[r]  =  ∇_{θ} Σ_{y} r π_{θ}  =  E_{πθ} [ r ∇_{θ} log π_{θ}(y | x) ]',960,601,43,identity);
  const a=.22+.78*weighted;
  math(g,'SFT',321,763,42,a);
  math(g,'∇_{θ} log π_{θ}',622,763,45,a);
  line(g,827,763,981,763,P.gold,3,weighted,true);
  const turn=b.fade('weight',.75);
  ellipse(g,1096,763,43,43,P.gold,4,a);
  line(g,1096+32*Math.cos(2.5+3*turn),763+32*Math.sin(2.5+3*turn),
    1096+42*Math.cos(2.5+3*turn),763+42*Math.sin(2.5+3*turn),P.gold,4,a);
  math(g,'r',1096,763,39,a);
  math(g,'×  ∇_{θ} log π_{θ}',1378,763,45,a);
};
