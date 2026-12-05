import {mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchors, line, math, text, type Painter} from './geometry';

const closedForm='π^{∗}(y | x) = π_{ref}(y | x) exp(r(x, y) / β) / Z(x)';

export const tilt: Painter = (g,b) => {
  const page=b.fade('open',.9), ink=P.bg;
  g.paper([195,175,1530,640],page);
  anchors(g,b,[['open','指数倾斜 · Exponential Tilt'],['support','非参数假设 · Nonparametric Policy'],
    ['closed','闭式最优 · Closed-Form Optimal π*']]);
  const bound=b.fade('bound'),closed=b.fade('closed'),tilted=b.fade('tilt',2),norm=b.fade('normalize',1.25);
  math(g,'π_{ref}(y | x)',570,273,42,page,ink);
  math(g,'π_{ref}(y | x) exp(r/β)',1352,273,39,page*(1-norm),ink);
  math(g,'π^{∗}(y | x)',1352,273,42,page*norm,ink);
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
  math(g,'× exp(r/β)',952,381,30,page,ink);
  math(g,'/ Z(x)',953,496,31,page*norm,ink);
  const rewrite=b.fade('rewrite'), optimum=b.fade('optimum');
  math(g,'β log Z(x) − β KL(π ‖ π^{∗})',960,597,36,page*rewrite,ink);
  line(g,713,630,1207,630,P.purple,2,page*bound*(1-optimum));
  line(g,254,654,1666,654,ink,1,.53*page);
  math(g,'E [r] − β KL(π ‖ π_{ref})',960,708,44,page*(1-closed),ink);
  math(g,closedForm,960,708,44,page*closed,ink);
  g.text('Rafailov et al., 2023',1659,782,23,'source',{color:ink,font:'math',align:'right',a:page});
};

export const inverse: Painter = (g,b) => {
  anchors(g,b,[['open','反解奖励 · Invert for Reward'],['implied','隐含模型 · Implied Reward r(x,y)'],
    ['cancel','偏移悬念 · Partition Offset β log Z(x)']]);
  const log=b.fade('log',1.35), solve=b.fade('isolate',2.9);
  const ref=b.fade('equation',1.3), remainder=b.fade('offset',1.3);
  // Carry the expression off the paper into a separate register above the rearrangement.
  const lift=b.fade('open',1.5);
  math(g,closedForm,960,mix(708,248,lift),44,1-.54*log);
  line(g,244,316,1676,316,P.axis,1,lift);
  const histogram=(1-b.fade('equation',0.9))*lift;
  for(let i=0;i<6;i++){
    const x=545+145*i, p=[.13,.27,.22,.17,.13,.08][i];
    const w=p*Math.exp([-.87,-.54,-.13,.47,.89,1.24][i]);
    g.data([x,638-p*590,35,p*590],P.cyan,.66*histogram);
    g.data([x+42,638-w*590,35,w*590],P.green,.86*histogram);
  }
  math(g,'π_{ref}',635,721,35,histogram);
  math(g,'π^{∗}',1266,721,35,histogram);
  const a=ref*log;
  g.glass([200,442,1520,236],P.cyan,.42*a);
  const hump=Math.sin(Math.PI*solve);
  const fracX=mix(568,965,solve), fracY=562+24*hump;
  math(g,'log',fracX-191,fracY,46,a,P.gold);
  math(g,'π^{∗}(y | x)',fracX+36,fracY-53,45,a);
  line(g,fracX-98,fracY,fracX+174,fracY,P.white,2,a);
  math(g,'π_{ref}(y | x)',fracX+36,fracY+54,45,a);
  math(g,'=',mix(921,526,solve),562-36*hump,52,a);
  const rx=mix(1175,337,solve),ry=mix(507,562,solve)-82*hump;
  math(g,'r(x, y)',rx,ry,49,a);
  line(g,1082,562,1268,562,P.white,2,a*(1-solve));
  math(g,'β',mix(1175,668,solve),mix(625,562,solve)+52*hump,50,a,P.gold);
  // Sign and coefficient change only as the term crosses the equality.
  math(g,'−',1364,562,47,a*(1-solve));
  math(g,'+',1251,562,47,a*solve);
  math(g,'β',1368,562,48,a*solve,P.gold);
  math(g,'log Z(x)',mix(1511,1501,solve),562,45,a);
  g.rect([1290,499,375,126],P.purple,3,remainder);
  const identify=b.fade('latent',1.15), offset=b.fade('cancel',1.1);
  g.path([[645,704],[645,740],[1160,740],[1160,704]],P.cyan,2,identify,true);
  text(g,'策略隐含的奖励',902,788,31,identify);
  line(g,1477,688,1477,738,P.purple,2,offset);
  math(g,'x',1477,784,39,offset,P.purple);
};
