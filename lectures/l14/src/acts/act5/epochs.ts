import {Clock, Stage, P, at, span, ease, mix, label, anchor, tile, loopPoints} from './ink';

const pools=[{x:589,name:'Low-quality web',stock:'10T',color:P.blue},
  {x:1331,name:'High-quality pool',stock:'10B',color:P.gold}];

export function halfEach(g: Stage, b: Clock) {
  const split=at(b,'split',80), budget=at(b,'budget'), question=at(b,'how');
  anchor(g,'10T 低质网页与 10B 高质语料 · 10T Low vs 10B High Pool',960,145,35);
  g.glass([470,182,980,84],P.gold,mix(.55,1,budget));
  anchor(g,'1T 预算按 50/50 混合 · 1T Budget at 50/50 Split',960,224,29,P.gold,budget);
  g.tex('p = (0.5,\\; 0.5)', 960, 311, 34, 'formula', {color: P.white, a: split});
  pools.forEach(({x,name,stock,color},i)=>{
    g.path([[960,344],[960,360],[x,360],[x,388]],color,3,split,true);
    g.glass([x-325,388,650,233],color);
    label(g,name,x,432,30);
    g.tex(`D = ${stock}\\;\\text{tokens}`, x, 500, 40, 'formula', {color, a: at(b, i ? 'high' : 'low')});
    // Single-base log ruler: the two disk stocks differ by three orders of magnitude.
    const xLog=x-212,w=424;
    g.line([xLog,566,xLog+w,566],P.axis,2);
    for(let k=0;k<4;k++)g.line([xLog+k*w/3,562,xLog+k*w/3,573],P.gloss,1.5);
    label(g,'10B',xLog,596,24,P.gloss);
    label(g,'10T',xLog+w,596,24,P.gloss);
    g.dot(xLog+(i?0:w),566,8,color,at(b,i?'high':'low'));
  });
  anchor(g,'小高质源会被读上多少轮？ · How Many High-Quality Epochs?',960,711,36,P.gold,question);
  // The shared stage owns the timer below the question. All motion in this rig
  // settles on the spoken question and stays settled throughout the silent hold.
}

export function fiftyPasses(g: Stage, b: Clock) {
  const low=at(b,'lowResult',62), high=at(b,'highResult',65);
  g.glass([582,96,756,104],P.lightCyan);
  g.tex('E = \\frac{p \\cdot T}{D}', 960, 148, 38, 'formula', {color: P.white});
  g.tex('1\\text{T} \\times 0.5 = 500\\text{B tokens per source}', 960, 228, 28, 'formula', {color: P.lightCyan, a: at(b, 'half')});
  pools.forEach(({x,name,color},i)=>{
    g.glass([x-325,301,650,326],color);
    label(g,name,x,344,29);
    g.tex(i ? '\\frac{500\\text{B}}{10\\text{B}}' : '\\frac{500\\text{B}}{10\\text{T}}', x, 398, 26, 'formula', {color: P.gloss, a: at(b, i ? 'highDivide' : 'lowDivide')});
  });
  // A 5% window onto a single low-quality pass.
  g.rect([361,463,456,55],P.gloss,2,1,true);
  tile(g,361,463,456*.05*low,55,P.blue);
  for(let j=1;j<20;j++)g.line([361+456*j/20,523,361+456*j/20,531],P.gloss,1.5);
  label(g,'0.05×',589,577,55,P.lightCyan,low,'number');
  // Each coil is one complete traversal of the same small corpus. Completed
  // coils stay on the rack while the next one is wound.
  const winding=span(b,'highResult','fiftyTimes');
  for(let j=0;j<50;j++){
    const x=1114+(j%10)*48, y=452+Math.trunc(j/10)*21;
    const t=ease(winding*50-j);
    g.path(loopPoints(x,y,16,7),P.axis,1.2,.72,true);
    g.path(loopPoints(x,y,16,7,t),P.coral,3.1,t,true);
  }
  label(g,'50×',1331,578,55,P.coral,high,'number');
  anchor(g,'低质大池仅读 0.05 轮 · 5% of the Low Pool',589,665,26,P.lightCyan,low);
  anchor(g,'精品小池重读 50 轮 · 50 Full High-Pool Passes',1331,708,26,P.gold,high);
  anchor(g,'反复重读容易背熟文档 · 50 Passes Invite Memorization',960,785,32,P.coral,at(b,'memorize'));
}

export function implicitEpochs(g: Stage, b: Clock) {
  anchor(g,'没人想要重读 50 轮 · Nobody Wants 50 Epochs',960,148,38);
  const best=at(b,'flops'), worst=at(b,'overfit'), audit=at(b,'audit',68);
  const boxes=[{x:465,label:'Wasted FLOPs',color:P.gold,a:best},
    {x:1455,label:'Overfitting',color:P.coral,a:worst}];
  boxes.forEach(({x,label:name,color,a},i)=>{
    g.glass([x-225,244,450,208],color);
    label(g,name,x,291,30);
    if(!i){
      // Repeated compute pulses all return to the same cached token.
      g.path(loopPoints(x,372,98,35),color,3,mix(.45,1,a),true);
      const angle=b.frame*.028;
      g.dot(x+98*Math.cos(angle),372+35*Math.sin(angle),8,P.white,a);
      tile(g,x-18,358,36,28,color);
    } else {
      // Copies of a single document preserve the same line pattern.
      for(let j=0;j<4;j++){
        const left=x-137+71*j;
        tile(g,left,335,57,76,color,mix(.52,1,a));
        for(let k=0;k<3;k++)g.line([left+9,354+12*k,left+[46,36,40][k],354+12*k],P.white,2);
      }
    }
  });
  label(g,'50×',960,324,61,P.coral,at(b,'fifty'),'number');
  g.path([[888,366],[833,396],[716,396]],P.gold,2.5,best,true);
  g.path([[1032,366],[1087,396],[1204,396]],P.coral,2.5,worst,true);
  anchor(g,'白烧算力，甚至过拟合 · Wasted FLOPs or Overfitting',960,513,30,P.white,worst);
  g.glass([444,578,1032,141],P.coral);
  g.tex('p_i', 566, 653, 42, 'formula', {color: P.lightCyan});
  g.tex('T', 693, 653, 42, 'formula', {color: P.green});
  g.tex('D_i', 820, 653, 42, 'formula', {color: P.gold});
  g.line([907,651,1001,651],P.gloss,3,1,true);
  g.tex(`E_i = \\frac{\\textcolor{${P.lightCyan}}{p_i}\\,\\textcolor{${P.green}}{T}}{\\textcolor{${P.gold}}{D_i}}`, 1224, 650, 42, 'formula', {color: P.white, a: mix(.57, 1, at(b, 'check')), write: mix(.45, 1, at(b, 'check'))});
  anchor(g,'开训前核算隐含轮数 · Always Audit Implied Epochs',960,781,32,P.gold,audit);
}

