import {Clock, Stage, P, cue, ink, field, tile, trace, tick, mix} from './ink';

// Keep policy indices attached to their own pi in both the paper and its
// derivative. Stage text positions refer to glyph centres in stage space.
type Run = [value:string, width:number, script?:'sub'|'sup'];
function math(g:Stage, x:number, y:number, runs:Run[], size:number, color:string, a:number) {
  let pos=x-runs.reduce((sum,r)=>sum+r[1],0)/2;
  for(const [value,width,script] of runs){
    ink(g,value,pos+width/2,y+(script==='sub'?.27:script==='sup'?-.38:0)*size,
      script ? Math.max(22,size*.65) : size,color,a,'formula');
    pos+=width;
  }
}
export function residual(g: Stage,b: Clock) {
  const tilt=cue(b,'objective'), identity=cue(b,'identity',66);
  const live=cue(b,'swap',48), square=cue(b,'square',72);
  g.paper([232,198,1456,532]);
  ink(g,'Kimi k1.5',421,248,33,P.bg);
  ink(g,'§2.3.2   Eq. 2',1488,248,25,P.bg);
  g.line([293,291,1627,291],P.axis,1.4);
  ink(g,'DPO 思路 · DPO-Style Tilt',523,349,25,P.bg);
  math(g,1190,350,[['E[r] − τ KL(π',218],['θ',17,'sub'],[' ‖ π',75],['i',11,'sub'],[')',15]],36,P.bg,tilt);
  g.line([677,395,1560,395],P.axis,1,identity*.50);
  ink(g,'最优点恒等式',483,449,25,P.bg,identity);
  math(g,1185,449,[['r − τ log Z(x) = τ log (π',395],['∗',17,'sup'],[' / π',65],['i',12,'sub'],[')',16]],36,P.bg,identity);
  ink(g,'π* → πθ',483,500,22,P.bg,live);
  g.data([290,549,10,67],P.gold,square);
  ink(g,'平方残差 · Squared Optimality Gap',526,582,23,P.bg,square);
  g.rect([765,537,840,89],P.gold,3,square,true);
  math(g,1185,583,[['E[(r − τ log Z − τ log (π',384],['θ',18,'sub'],[' / π',59],['i',11,'sub'],['))²]',64]],36,P.bg,square);
  ink(g,'替代启发 · Surrogate Loss',490,666,24,P.bg,cue(b,'surrogate'));
  ink(g,'Kimi Team et al., 2025',1525,692,20,P.bg,1,'source');
}

export function gradient(g:Stage,b:Clock) {
  const mean=cue(b,'mean',92), diff=cue(b,'differentiate'), penalty=cue(b,'penalty',78);
  ink(g,'同题均值 · Reinvented Group Mean r̄',620,159,32);
  g.glass([248,226,748,156],P.blue);
  ink(g,'同题 x',337,304,24);
  // Reward samples collect onto the empirical baseline without assuming
  // a numerical group size or reward mean for the experiment.
  for(let i=0;i<5;i++){
    const x=451+i*45;
    tile(g,mix(x,810,mean),mix(308+(i%3-1)*21,304,mean),22,15,
      i%2?P.lightCyan:P.blue,1-.82*mean);
  }
  trace(g,[[699,304],[807,304]],mean,P.green);
  ink(g,'r̄',904,300,48,P.green,mean,'formula');
  ink(g,'τ log Z(x)  ≈  r̄',1334,304,39,P.gold,mean,'formula');
  ink(g,'Eq. 3',341,467,32,P.lightCyan,diff);
  g.glass([478,410,1195,113],P.purple);
  math(g,858,468,[['⟨ (r − r̄) ∇ log π',263],['θ',17,'sub']],40,P.white,diff);
  ink(g,'− (τ/2) ∇ ℓ² ⟩',1287,468,40,P.gold,penalty,'formula');
  ink(g,'平方约束 · Quadratic −(τ/2)∇ℓ²',1301,580,27,P.gold,penalty);
  math(g,1302,636,[['ℓ = log (π',137],['θ',15,'sub'],[' / π',50],['i',10,'sub'],[')',12]],30,P.white,penalty);
  const shared=cue(b,'baseline');
  // A fixed reference rail makes the comparison readable before the two
  // group means are identified. The paired ticks settle into register.
  g.rect([248,672,568,81],P.axis,1.5,1,true);
  g.line([248,778,815,778],P.blue,2,1,false,true);
  g.line([248,795,815,795],P.green,2,1,false,true);
  tile(g,562,778,14,12,P.blue);
  tile(g,mix(718,562,shared),795,14,12,P.green);
  field(g,[248,672,568,81],'GRPO 与 Kimi   同题均值基线',P.green,27,shared);
  tick(g,850,713,shared);
  field(g,[983,688,690,65],'无长度除 · No 1/L Divisor',P.green,27,cue(b,'divisor'));
}
