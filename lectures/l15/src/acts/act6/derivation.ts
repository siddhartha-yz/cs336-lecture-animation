import {mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchors, line, math, text, type Painter} from './geometry';

const closedForm='\\pi^*(y \\mid x) = \\frac{1}{Z(x)}\\,\\pi_{\\text{ref}}(y \\mid x)\\exp\\!\\left(\\frac{r(x, y)}{\\beta}\\right)';

export const tilt: Painter = (g,b) => {
  const page=b.fade('open',.9), ink=P.bg;
  g.paper([195,175,1530,640],page);
  anchors(g,b,[['open','指数倾斜 · Exponential Tilt'],['support','非参数假设 · Nonparametric Policy'],
    ['closed','闭式最优 · Closed-Form Optimal π*']]);
  const bound=b.fade('bound'),closed=b.fade('closed'),tilted=b.fade('tilt',2),norm=b.fade('normalize',1.25);
  g.tex('\\pi_{\\text{ref}}(y \\mid x)', 570, 273, 40, 'formula', {color: ink, a: page});
  g.tex('\\pi_{\\text{ref}}(y \\mid x)\\exp(r/\\beta)', 1352, 273, 36, 'formula', {color: ink, a: page * (1 - norm)});
  g.tex('\\pi^*(y \\mid x)', 1352, 273, 40, 'formula', {color: ink, a: page * norm});
  // Both histograms use the very same baseline and scale. Between multiplication
  // and normalization, the right bars represent unnormalized mass.
  const base=[.13,.27,.22,.17,.13,.08];
  const reward=[-.87,-.54,-.13,.47,.89,1.24];
  const mass=base.map((p,i)=>p*Math.exp(tilted*reward[i]));
  const z=mass.reduce((total,p)=>total+p,0);
  for(const [k,left] of [312,1094].entries()){
    line(g,left-25,539,left+533,539,ink,2,page);
    for(let i=0;i<base.length;i++){
      const x=left+91*i, ref=base[i]*674, h=k?674*mass[i]/mix(1,z,norm):ref;
      g.data([x,539-h,60,h],k?P.green:P.cyan,page*(k?.45+.45*closed:.88));
      if(k)g.line([x-3,539-ref,x+63,539-ref],ink,2,page*(.3+.45*tilted),false,true,true);
    }
  }
  line(g,849,437,1061,437,ink,2,page,true);
  g.tex('\\times\\exp(r/\\beta)', 952, 381, 28, 'formula', {color: ink, a: page});
  g.tex('/\\,Z(x)', 953, 496, 30, 'formula', {color: ink, a: page * norm});
  const rewrite=b.fade('rewrite'), optimum=b.fade('optimum');
  g.tex('\\beta\\log Z(x) - \\beta\\operatorname{KL}(\\pi \\parallel \\pi^*)', 960, 597, 34, 'formula', {color: ink, a: page * rewrite});
  line(g,713,630,1207,630,P.purple,2,page*bound*(1-optimum));
  line(g,254,654,1666,654,ink,1,.53*page);
  g.tex('\\mathbb{E}[r] - \\beta\\operatorname{KL}(\\pi \\parallel \\pi_{\\text{ref}})', 960, 708, 40, 'formula', {color: ink, a: page * (1 - closed)});
  g.tex(closedForm, 960, 712, 34, 'formula', {color: ink, a: page * closed, write: closed});
  g.text('Rafailov et al., 2023',1659,782,23,'source',{color:ink,font:'math',align:'right',a:page});
};

export const inverse: Painter = (g,b) => {
  anchors(g,b,[['open','反解奖励 · Invert for Reward'],['implied','隐含模型 · Implied Reward r(x,y)'],
    ['cancel','偏移悬念 · Partition Offset β log Z(x)']]);
  const log=b.fade('log',1.35), solve=b.fade('isolate',2.9);
  const ref=b.fade('equation',1.3), remainder=b.fade('offset',1.3);
  // Carry the expression off the paper into a separate register above the rearrangement.
  const lift=b.fade('open',1.5);
  g.tex(closedForm, 960, mix(708, 240, lift), 34, 'formula', {color: P.white, a: 1 - .54 * log});
  line(g,244,316,1676,316,P.axis,1,lift);
  const histogram=(1-b.fade('equation',0.9))*lift;
  for(let i=0;i<6;i++){
    const x=545+145*i, p=[.13,.27,.22,.17,.13,.08][i];
    const w=p*Math.exp([-.87,-.54,-.13,.47,.89,1.24][i]);
    g.data([x,638-p*590,35,p*590],P.cyan,.66*histogram);
    g.data([x+42,638-w*590,35,w*590],P.green,.86*histogram);
  }
  g.tex('\\pi_{\\text{ref}}', 635, 721, 35, 'formula', {color: P.white, a: histogram});
  g.tex('\\pi^*', 1266, 721, 35, 'formula', {color: P.white, a: histogram});
  const a=ref*log;
  g.glass([200,442,1520,236],P.cyan,.42*a);
  const hump=Math.sin(Math.PI*solve);
  const fracX=mix(568,965,solve), fracY=562+24*hump;
  g.tex('\\log', fracX - 191, fracY, 44, 'formula', {color: P.gold, a});
  g.tex('\\pi^*(y \\mid x)', fracX + 36, fracY - 53, 42, 'formula', {color: P.white, a});
  line(g,fracX-98,fracY,fracX+174,fracY,P.white,2,a);
  g.tex('\\pi_{\\text{ref}}(y \\mid x)', fracX + 36, fracY + 54, 42, 'formula', {color: P.white, a});
  g.tex('=', mix(921, 526, solve), 562 - 36 * hump, 48, 'formula', {color: P.white, a});
  const rx=mix(1175,337,solve),ry=mix(507,562,solve)-82*hump;
  g.tex('r(x, y)', rx, ry, 46, 'formula', {color: P.white, a});
  line(g,1082,562,1268,562,P.white,2,a*(1-solve));
  g.tex('\\beta', mix(1175, 668, solve), mix(625, 562, solve) + 52 * hump, 48, 'formula', {color: P.gold, a});
  // Sign and coefficient change only as the term crosses the equality.
  g.tex('-', 1364, 562, 46, 'formula', {color: P.white, a: a * (1 - solve)});
  g.tex('+', 1251, 562, 46, 'formula', {color: P.white, a: a * solve});
  g.tex('\\beta', 1368, 562, 46, 'formula', {color: P.gold, a: a * solve});
  g.tex('\\log Z(x)', mix(1511, 1501, solve), 562, 44, 'formula', {color: P.white, a});
  g.rect([1290,499,375,126],P.purple,3,remainder);
  const identify=b.fade('latent',1.15), offset=b.fade('cancel',1.1);
  g.path([[645,704],[645,740],[1160,740],[1160,704]],P.cyan,2,identify,true);
  text(g,'策略隐含的奖励',902,788,31,identify);
  line(g,1477,688,1477,738,P.purple,2,offset);
  g.tex('x', 1477, 784, 39, 'formula', {color: P.purple, a: offset});
};
