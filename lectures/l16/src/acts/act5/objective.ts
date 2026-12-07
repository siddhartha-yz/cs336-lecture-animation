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
  g.tex('\\mathbb{E}[r] - \\tau\\operatorname{KL}(\\pi_\\theta \\parallel \\pi_i)', 1190, 350, 34, 'formula', {color: P.bg, a: tilt, write: tilt});
  g.line([677,395,1560,395],P.axis,1,identity*.50);
  ink(g,'最优点恒等式',483,449,25,P.bg,identity);
  g.tex('r - \\tau\\log Z(x) = \\tau\\log\\!\\left(\\frac{\\pi^*}{\\pi_i}\\right)', 1185, 449, 28, 'formula', {color: P.bg, a: identity, write: identity});
  g.tex('\\pi^* \\to \\pi_\\theta', 483, 500, 22, 'formula', {color: P.bg, a: live});
  g.data([290,549,10,67],P.gold,square);
  ink(g,'平方残差 · Squared Optimality Gap',526,582,23,P.bg,square);
  g.rect([765,537,840,89],P.gold,3,square,true);
  g.tex('\\mathbb{E}\\!\\left[\\left(r - \\tau\\log Z - \\tau\\log\\frac{\\pi_\\theta}{\\pi_i}\\right)^2\\right]', 1185, 583, 27, 'formula', {color: P.bg, a: square, write: square});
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
  g.tex('\\bar{r}', 904, 300, 44, 'formula', {color: P.green, a: mean});
  g.tex('\\tau\\log Z(x) \\approx \\bar{r}', 1334, 304, 38, 'formula', {color: P.gold, a: mean});
  ink(g,'Eq. 3',341,467,32,P.lightCyan,diff);
  g.glass([478,410,1195,113],P.purple);
  const prePen = diff * Math.max(0, Math.min(1, 1 - penalty * 2.4));
  const postPen = Math.max(0, Math.min(1, (penalty - 0.52) * 2.2));
  g.tex('\\bigl\\langle (r - \\bar{r})\\nabla\\log\\pi_\\theta \\bigr\\rangle', 1075, 468, 36, 'formula', {color: P.white, a: prePen});
  g.tex(
    `\\bigl\\langle (r - \\bar{r})\\nabla\\log\\pi_\\theta \\textcolor{${P.gold}}{\\,-\\, \\frac{\\tau}{2}\\nabla\\ell^2} \\bigr\\rangle`,
    1075,
    468,
    36,
    'formula',
    {color: P.white, a: postPen},
  );
  ink(g,'平方约束 · Quadratic −(τ/2)∇ℓ²',1301,580,27,P.gold,penalty);
  g.tex('\\ell = \\log\\frac{\\pi_\\theta}{\\pi_i}', 1302, 636, 26, 'formula', {color: P.white, a: penalty});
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
