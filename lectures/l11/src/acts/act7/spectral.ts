import {Clock, Stage, P, enter, travel, leave, mix, math, inscription, line, arrow, point, curve,
  bracket, type XY} from './geometry';

export function matchUpdate(g: Stage, b: Clock) {
  const a=enter(b,'open'), align=travel(b,'singular','input'), stretch=travel(b,'product','full');
  const cx=442,cy=445,r=151,phi=-.46;
  const cos=Math.cos(phi),sin=Math.sin(phi);
  const direction=phi+.91*(1-align), v:XY=[r*Math.cos(direction),r*Math.sin(direction)];
  const domain=(t:number):XY=>[cx+r*Math.cos(t),cy+r*Math.sin(t)];
  // For a rank-one map the entire input circle projects to one output segment.
  // The highlighted h reaches its endpoint exactly when it coincides with the right singular vector.
  line(g,216,cy,659,cy,P.gloss,a*.82,1.6);
  line(g,cx,227,cx,666,P.gloss,a*.82,1.6);
  curve(g,u=>domain(2*Math.PI*u),P.cyan,a,1,3.1);
  line(g,cx-r*cos,cy-r*sin,cx+r*cos,cy+r*sin,P.gold,enter(b,'rank'),2.4,true);
  arrow(g,[cx,cy],[cx+v[0],cy+v[1]],P.cyan,a,4.4);
  point(g,cx+v[0],cy+v[1],8,P.gold,enter(b,'singular'));
  math(g,'Input direction h',cx,699,30,a);
  const outX=824, outR=151+34*stretch;
  const projected=(t:number)=>cy-outR*Math.cos(t-phi);
  for(let j=0;j<9;j++){
    const angle=phi+j*2*Math.PI/9;
    const [x,y]=domain(angle);
    line(g,x+12,y,mix(x+12,outX-10,stretch),mix(y,projected(angle),stretch),
      P.lightCyan,enter(b,'product')*.30,1.35);
  }
  line(g,outX,cy-outR,outX,cy+outR,P.gold,a,4);
  for(const y of [cy-outR,cy+outR])line(g,outX-14,y,outX+14,y,P.gold,a,3);
  const tip=cy-outR*Math.cos(direction-phi);
  arrow(g,[outX,cy],[outX,tip],P.white,enter(b,'product'),3.2);
  point(g,outX,tip,8,P.gold,enter(b,'full'));
  math(g,'Image of ΔW',outX,699,27,a);

  // The two notches separate to show operator and input length, then close at equality.
  bracket(g,977,202,702,27,P.blue,a);
  bracket(g,1704,202,702,-27,P.gold,a);
  g.tex('\\Delta W = -\\eta\\, g\\, h^\\top',1340,261,40,'formula',{a:a*leave(b,'equality'),color:P.white});
  g.tex('\\|\\Delta W\\, h\\|_2 = \\|\\Delta W\\|_{\\text{op}} \\cdot \\|h\\|_2',1340,261,36,'formula',{a:enter(b,'equality'),color:P.white,write:enter(b,'equality',42)});
  line(g,1045,330,1635,330,P.gloss,a*.70,1.5);
  const latch=travel(b,'rank','input');
  g.path([[1102,451],[1102,397],[mix(1194,1325,latch),397],[mix(1208,1340,latch),412]],
    P.cyan,4.4,a,true);
  g.path([[1578,373],[1578,427],[mix(1486,1355,latch),427],[mix(1472,1340,latch),412]],
    P.gold,4.4,a,true);
  g.tex('\\|\\Delta W\\|_{\\text{op}} \\cdot \\Theta(\\sqrt{p})',1340,501,36,'formula',{a:enter(b,'rootP')*leave(b,'solve'),color:P.white});
  g.tex('= \\Theta(\\sqrt{q})',1340,575,36,'formula',{a:enter(b,'rootQ')*leave(b,'solve'),color:P.white});
  g.tex('\\|\\Delta W\\|_{\\text{op}} = \\Theta\\!\\left(\\sqrt{\\frac{q}{p}}\\right)',1340,511,36,'formula',{a:enter(b,'ratio'),color:P.gold,write:enter(b,'ratio',42)});
  const tie=mix(511,636,travel(b,'same','init'));
  g.path([[1634,511],[1660,511],[1660,tie],[1634,tie]],P.gold,2.5,enter(b,'same'),true);
  g.tex('\\|W\\|_{\\text{op}} = \\Theta\\!\\left(\\sqrt{\\frac{q}{p}}\\right)',1340,636,34,'formula',{a:enter(b,'same'),color:P.white});
  inscription(g,b,[['aligns','秩一对齐吃满全部拉伸 · ‖ΔW h‖₂ = ‖ΔW‖ₒₚ ‖h‖₂'],
    ['forced','锁死更新算子范数条件 · ‖ΔW‖ₒₚ = Θ(√(q/p))'],
    ['same','与初始化谱条件完全同形 · Matches Init Spectral Condition']]);
}

export function lossProgress(g: Stage, b: Clock) {
  const a=enter(b,'open'), conjecture=enter(b,'assumption');
  const ox=252, base=698, dx=614;
  const x=(t:number)=>ox+dx*t;
  const y=(t:number)=>303+433*t-254*t*t;
  const tangent=(t:number)=>y(.21)+(433-508*.21)*(t-.21);
  const move=travel(b,'demand','loss'), pos=mix(.21,.62,move);
  math(g,'Training loss ℓ',221,185,35,a,P.white,'left');
  arrow(g,[ox,base],[ox,248],P.gloss,a,1.8);
  arrow(g,[ox,base],[909,base],P.gloss,a,1.8);
  curve(g,t=>[x(t),y(t)],P.lightCyan,a,1,3.8);
  curve(g,t=>[x(.10+.63*t),tangent(.10+.63*t)],P.gold,enter(b,'demand'),1,2.6,true);
  point(g,x(.21),y(.21),8,P.cyan,a);
  point(g,x(pos),y(pos),8,P.gold,move);
  line(g,x(.21),y(.21),x(.81),y(.21),P.gloss,move*.67,1.5,true);
  line(g,x(pos),y(pos),x(.81),y(pos),P.gloss,move*.67,1.5,true);
  arrow(g,[x(.81),y(.21)],[x(.81),y(pos)],P.gold,move,3.2);
  math(g,'−Δℓ',x(.81)+56,(y(.21)+y(.62))/2,32,enter(b,'order'),P.gold);
  math(g,'step η',886,659,30,a,P.white,'right');

  g.glass([991,187,717,122],P.blue,a);
  g.tex('\\|\\Delta W\\|_{\\text{op}} = \\Theta\\!\\left(\\sqrt{\\frac{q}{p}}\\right)',1349,242,32,'formula',{a:a*leave(b,'assumption'),color:P.white});
  math(g,'Physicist Step',1349,223,34,conjecture);
  math(g,'Least Airtight Assumption',1349,272,23,enter(b,'airtight'));
  g.tex('-\\Delta \\ell \\approx -\\langle G,\\, \\Delta W \\rangle',1346,361,38,'formula',{a:enter(b,'projection'),color:P.white});
  const length=travel(b,'because','opposed'), right=130+67*length, left=105+52*length;
  const center:XY=[1344,456];
  arrow(g,center,[1344+right,456],P.cyan,enter(b,'gradient'),4.5);
  arrow(g,center,[1344-left,456],P.gold,enter(b,'update'),4.5);
  point(g,...center,6,P.white,enter(b,'gradient'));
  math(g,'G',1613,456,33,enter(b,'gradient'),P.cyan);
  math(g,'ΔW',1088,456,33,enter(b,'update'),P.gold);
  g.tex('-\\Delta \\ell = \\Theta(1)',1349,552,38,'formula',{a:enter(b,'order')*leave(b,'product'),color:P.white});
  g.tex('\\|G\\|_{\\text{op}} \\cdot \\|\\Delta W\\|_{\\text{op}} = \\Theta(1)',1349,552,36,'formula',{a:enter(b,'product'),color:P.white});
  bracket(g,992,611,711,27,P.cyan,a);
  bracket(g,1708,611,711,-27,P.cyan,a);
  g.tex('\\|\\Delta W\\|_{\\text{op}} \\to \\eta',1349,661,38,'formula',{a:enter(b,'norm')*leave(b,'demand'),color:P.white});
  g.tex('\\|G\\|_{\\text{op}} = ?',1349,661,42,'formula',{a:enter(b,'demand')*leave(b,'reciprocal'),color:P.white});
  g.tex('\\|G\\|_{\\text{op}} \\asymp \\frac{1}{\\|\\Delta W\\|_{\\text{op}}}',1349,661,30,'formula',{a:enter(b,'reciprocal')*leave(b,'root'),color:P.white});
  g.tex('\\|G\\|_{\\text{op}} = \\Theta\\!\\left(\\sqrt{\\frac{p}{q}}\\right)',1349,661,34,'formula',{a:enter(b,'root',18),color:P.cyan,write:enter(b,'root',42)});
  inscription(g,b,[['demand','要求单步损失一阶进展 · Demand Δℓ = Θ(1)'],
    ['frobenius','秩一内积等于范数乘积 · ‖G‖ₒₚ · ‖ΔW‖ₒₚ = Θ(1)'],
    ['root','倒推梯度算子范数量级 · ‖G‖ₒₚ = Θ(√(p/q))']]);
}

// Fraction bars and radical vincula are geometry. The bar always spans its own radicand.
function rootFraction(g:Stage,x:number,y:number,top:string,below:string,a:number) {
  math(g,top,x+13,y-28,38,a);
  math(g,below,x+13,y+42,38,a);
  line(g,x-12,y+6,x+39,y+6,P.white,a,1.8);
  g.path([[x-75,y+2],[x-62,y-5],[x-48,y+40],[x-30,y-66],[x+52,y-66]],
    P.gold,3.1,a,true);
}

export function layerRate(g: Stage, b: Clock) {
  const a=enter(b,'open'), algebra=enter(b,'solve'), ratio=enter(b,'ratio'), adam=enter(b,'adam');
  const radical=travel(b,'radical','reciprocal'), coord=travel(b,'coordinate','shifts');
  math(g,'Layer learning rate η',230,182,43,a*leave(b,'since'),P.white,'left');
  g.tex('\\Delta W = -\\eta\\, G',230,182,42,'formula',{a:enter(b,'since'),align:'left',color:P.white});
  math(g,'Fan-Out / Fan-In',1007,207,30,enter(b,'fanOut'),P.gold,'right');
  bracket(g,220,237,717,34,P.gold,a);
  bracket(g,1055,237,717,-34,P.gold,a);
  g.tex('\\eta =',365,469,56,'formula',{a:a*leave(b,'radical'),color:P.gold});
  g.tex('\\eta \\asymp',365,469,56,'formula',{a:enter(b,'radical'),color:P.gold});
  line(g,498,469,983,469,P.gold,a,4.7);
  const norms=a*leave(b,'radical',26);
  g.tex('\\|\\Delta W\\|_{\\text{op}}',739,361,48,'formula',{a:norms*enter(b,'numerator'),color:P.white});
  g.tex('\\|G\\|_{\\text{op}}',739,571,48,'formula',{a:norms*enter(b,'denominator'),color:P.white});
  // The denominator follows on its own word, even when the numerator is already typeset.
  g.tex('\\sqrt{\\frac{q}{p}}',745,361,44,'formula',{a:enter(b,'radical')*leave(b,'ratio'),color:P.gold});
  g.tex('\\sqrt{\\frac{p}{q}}',745,573,44,'formula',{a:enter(b,'reciprocal')*leave(b,'ratio'),color:P.gold});
  math(g,'q',740,359,83,ratio,P.gold);
  math(g,'p',740,569,83,ratio,P.gold);
  g.tex('\\text{SGD}\\quad \\eta = \\Theta\\!\\left(\\frac{q}{p}\\right)',648,659,32,'formula',{a:enter(b,'sgd')*ratio,color:P.white,write:enter(b,'sgd',42)});
  const replay=leave(b,'adam',34);
  math(g,'Operator norms',1438,206,34,a*replay);
  const ledgerX=1190, right=1699;
  line(g,ledgerX,299,right,299,P.blue,a*replay,1.8);
  line(g,ledgerX,646,right,646,P.blue,a*replay,1.8);
  // Equal reciprocal exponents on a logarithmic width-ratio ruler.
  const mid=1438;
  line(g,mid,329,mid,420,P.gloss,a*replay,1.6,true);
  line(g,mid,514,mid,612,P.gloss,a*replay,1.6,true);
  arrow(g,[mid,372],[mid+mix(55,158,radical),372],P.gold,a*replay,4);
  arrow(g,[mid,563],[mid-mix(55,158,radical),563],P.cyan,a*replay,4);
  g.tex('\\|\\Delta W\\|_{\\text{op}}',1252,372,28,'formula',{a:a*replay,color:P.white});
  g.tex('\\|G\\|_{\\text{op}}',1602,562,28,'formula',{a:a*replay,color:P.white});
  g.tex('\\sqrt{\\frac{q}{p}} \\times \\sqrt{\\frac{p}{q}} = 1',1438,467,26,'formula',{a:algebra*replay,color:P.white});

  g.glass([1154,195,550,512],P.green,adam);
  math(g,'Adam',1429,246,42,adam);
  math(g,'Coordinate normalization',1429,309,28,adam);
  const values=[.37,-.61,.92,-.32,.55,.76,-.78];
  for(const [i,v] of values.entries()){
    const x=1254+i*57, height=69*mix(Math.abs(v),1,coord);
    g.data([x,443-(v>0?height:0),26,height],P.green,.88*adam);
  }
  line(g,1225,443,1639,443,P.white,adam,1.6);
  g.tex('\\eta \\propto \\frac{1}{p}',1429,589,40,'formula',{a:enter(b,'adamRate',23),color:P.white,write:enter(b,'adamRate',42)});
  math(g,'1 / Fan-In',1429,662,29,enter(b,'fanIn'));
  inscription(g,b,[['divide','两范数相除立得步长律 · η = ‖ΔW‖ₒₚ / ‖G‖ₒₚ'],
    ['yield','SGD 学习率正比扇出除扇入 · η(SGD) = Θ(q / p)'],
    ['adam','Adam 学习率反比于扇入 · η(Adam) ∝ 1 / p']]);
}
