import {ease, mix, type Stage} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {between, brackets, fork, ink, node, onWord, ORIGIN, RIGHT, ruler, RULER_H, RULER_Y,
  solid, SPAN, term, until, type Painter} from './geometry';

const POOL = 240, RETAINED = 3.8;
const edge = ORIGIN + SPAN * RETAINED / POOL;
const detail = {x:331, y:566, w:584, h:68};

// Both leaders originate at the edges of the very same interval on the parent axis.
function retainedDetail(g: Stage, a: number, zoom: number) {
  solid(g,[ORIGIN,RULER_Y,edge-ORIGIN,RULER_H],P.green,a);
  brackets(g,ORIGIN,RULER_Y-10,edge-ORIGIN,RULER_H+20,a,P.gold,5);
  const x = mix(ORIGIN,detail.x,zoom);
  const right = mix(edge,detail.x+detail.w,zoom);
  const y = mix(RULER_Y+RULER_H,detail.y,zoom);
  const v = a*zoom;
  g.line([ORIGIN,RULER_Y+RULER_H+12,x,y-10],P.green,1.8,v,false,true);
  g.line([edge,RULER_Y+RULER_H+12,right,y-10],P.green,1.8,v,false,true);
  solid(g,[x,y,right-x,detail.h],P.green,v);
  brackets(g,x-8,y-13,right-x+16,detail.h+26,v);
  ink(g,'3.8T',mix(edge+188,right,zoom),y+detail.h+78,66,a,{align:'right',color:P.gold,role:'number'});
  const settled = ease((zoom-.7)/.3);
  term(g,'最终保留量','Retained tokens',detail.x,detail.y+detail.h+133,28,a*settled,'left',settled);
}

function readings(g: Stage, figure: number, calc: number, numerator: number, divisor: number, result: number) {
  const x = 1070, w = RIGHT-x;
  term(g,'占比','Share',RIGHT,377,28,figure,'right',figure);
  g.glass([x,432,w,124],P.blue,figure);
  ink(g,'图上',x+28,468,30,figure,{align:'left',rise:figure});
  ink(g,'Filter diagram',x+28,523,27,figure,{align:'left'});
  ink(g,'1.4%',RIGHT-28,493,57,figure,{align:'right',role:'number'});
  g.glass([x,609,w,134],P.blue,calc);
  ink(g,'两数相除',x+28,650,30,calc,{align:'left',rise:calc});
  ink(g,'3.8',x+28,706,29,numerator,{align:'left',role:'formula'});
  ink(g,'÷ 240 × 100',x+96,706,29,divisor,{align:'left',role:'formula'});
  ink(g,'≈1.58%',RIGHT-28,674,52,result,{align:'right',role:'number'});
}

export const retainedTokens: Painter = (g,b) => {
  ruler(g,'DCLM-pool','240T',1);
  const retained = onWord(b,'retained');
  const zoom = b.fade('retained',1.6);
  retainedDetail(g,retained,zoom);
  const calc = b.fade('divide',.48), ratio = onWord(b,'ratio');
  readings(g,onWord(b,'figure'),calc,onWord(b,'numerator'),onWord(b,'divisor'),ratio);
  const focus = b.fade('distinct',.9)*(1-b.fade('decision',.95));
  brackets(g,1056,418,608,339,focus,P.blue);
  const end = b.fade('survives',1);
  g.dot(edge,RULER_Y-11,6,P.gold,end);
};

export const extractMore: Painter = (g,b) => {
  const upstream = b.fade('upstream',1.5);
  const old = 1-upstream, objection = b.fade('objection',.68);
  ruler(g,'DCLM-pool','240T',1,old*mix(1,.48,objection));
  retainedDetail(g,until(b,'upstream',40),1);
  const comparisons = until(b,'objection',48);
  readings(g,comparisons,comparisons,comparisons,comparisons,comparisons);
  const debate = objection*old;
  const sources = b.fade('aggressive',.7);
  g.glass([1070,432,580,222],P.blue,debate);
  ink(g,'Nemotron-CC',1102,485,42,debate,{align:'left'});
  const supply = until(b,'aggressive');
  term(g,'保留规模','Token supply',1102,580,32,debate*supply,'left',objection);
  ink(g,'FineWeb-Edu',1102,584,32,b.fade('fineweb')*debate,{align:'left'});
  ink(g,'DCLM',1437,584,32,b.fade('dclm')*debate,{align:'left'});
  const concern = b.fade('shortage',.9);
  ink(g,'?',1594,573,47,concern*debate*(1-sources),{color:P.gold});
  // Follow the retained edge back upstream, then keep this response fixed for both extractors.
  const back = between(b,'upstream','extraction');
  const follow = between(b,'discard','shortage');
  const edgeX = mix(edge,detail.x+detail.w,follow), edgeY = mix(RULER_Y+RULER_H+12,detail.y-10,follow);
  g.dot(mix(edgeX,578,back),mix(edgeY,456,back),7,P.gold,objection*(1-b.fade('extraction')));
  const source = b.fade('upstream',.7);
  g.glass([250,352,330,214],P.cyan,source);
  ink(g,'WARC',277,401,46,source,{align:'left'});
  ink(g,'WARC-Type: response',277,469,23,source,{align:'left',font:'mono'});
  ink(g,'text/html',277,525,25,source,{align:'left',font:'mono'});
  term(g,'正文提取','Extraction',250,635,31,source,'left',source);
  const extraction = b.fade('extraction',.55), chosen = b.fade('justext',.50);
  const other = extraction*mix(1,.18,chosen);
  fork(g,[580,456],[711,270],P.cyan,other);
  fork(g,[580,456],[711,625],P.cyan,extraction);
  node(g,[711,203,335,134],P.cyan,'Trafilatura','HTML → text',other,39);
  node(g,[711,558,335,134],P.cyan,'jusText','HTML → text',chosen,43);

  // A supply ribbon has no ticks: the comparison specifies a direction, not an increment.
  const more = b.fade('more',1.18);
  const tip = mix(1197,1398,more);
  solid(g,[1068,605,tip-1068,40],P.green,chosen);
  brackets(g,tip-14,590,28,70,chosen,P.gold,7);
  const scored = b.fade('scored',.48), rewrite = b.fade('afterwards',.52);
  fork(g,[1405,625],[1494,400],P.blue,scored);
  fork(g,[1405,625],[1494,679],P.purple,rewrite*.55);
  g.glass([1495,351,160,96],P.blue,scored);
  ink(g,'Score',1575,399,34,scored);
  g.glass([1495,631,160,96],P.purple,rewrite*.55);
  ink(g,'Rewrite',1575,679,32,rewrite*.75);
};
