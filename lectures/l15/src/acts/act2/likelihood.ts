import {mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchors, label, type Painter} from './drawing';

export const likelihood: Painter = (g,b) => {
  anchors(g,b,[
    ['mass','全部续词概率总和严格为 1 · Probabilities Must Sum to 1'],
    ['push','推高参考序列自动压瘪余项 · Competes With Abstention'],
    ['diverge','错在泛化分叉而非似然公式 · Generalization Flaw, Not Math'],
  ]);
  const objective=.35+.65*b.fade('objective'), sum=.35+.65*b.fade('sum');
  // Place theta below the p baseline and y below the sum, independently
  // of Unicode combining marks or the renderer's choice of math fallback.
  g.glass([247,208,715,145],P.blue);
  g.glass([1002,208,671,145],P.purple);
  label(g,'−log p',509,279,48,objective,'right');
  label(g,'θ',511,299,23,objective,'left');
  label(g,'(target | context)',539,279,43,objective,'left');
  label(g,'∑',1190,271,51,sum);
  label(g,'y',1190,317,23,sum);
  label(g,'p',1231,279,45,sum);
  label(g,'θ',1244,299,23,sum,'left');
  label(g,'(y | x) = 1',1271,279,43,sum,'left');

  const left=250,right=1670,w=right-left;
  const t=.55*b.fade('push',1.8)+.45*b.fade('reference',1.8);
  const target=mix(.32,.80,t);
  // Raising only the target logit preserves the odds ratio of every pair
  // of non-target tokens. The three widths always add up to exactly w.
  const abstention=(1-target)*.58;
  const edges=[left,left+w*abstention,right-w*target,right];
  const colors=[P.gold,P.blue,P.green];
  label(g,'Next-token probability',left,420,33,1,'left');
  label(g,'1',right,420,30,sum,'right');
  for(let i=0;i<3;i++)
    g.data([edges[i],479,edges[i+1]-edges[i],83],colors[i],.87);
  g.path([[left,583],[left,604],[right,604],[right,583]],P.white,1.5,sum,true);
  const names=['Truthful abstention','Other continuations','Reference token'];
  const centers=[438,930,1467];
  names.forEach((name,i)=>{
    const midpoint=(edges[i]+edges[i+1])/2;
    const a=i===0?b.fade('abstain'):i===1?b.fade('other'):b.fade('objective');
    // Each leader starts below the bracket, in the center of its segment.
    g.path([[midpoint,627],[midpoint,648],[centers[i],693]],colors[i],2,a,true);
    label(g,name,centers[i],743,31,a);
  });
  label(g,'Total probability mass',960,417,26,sum);
  label(g,'Citation format',708,830,28,b.fade('diverge'));
  label(g,'Factual memory',1212,830,28,b.fade('diverge'));
  g.line([950,806,851,826],P.orange,2,b.fade('diverge'),true);
  g.line([970,806,1069,826],P.cyan,2,b.fade('diverge'),true);
};
