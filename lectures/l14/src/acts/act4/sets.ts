import {P, arc, between, bit, label, mix, on, ring, trace, type Scene} from './ink';

export const threeOfFive: Scene = (g,b) => {
  const r = 182, y = 451, mid = 612;
  const d = mix(158,94,on(b,'metric',94));
  const L = mid-d, R = mid+d;
  const angle = Math.acos(d/r);
  const shared = on(b,'shared'), union = on(b,'total'), ratio = on(b,'ratio');
  label(g,'示例集合 · {1, 2, 3, 4} & {1, 2, 3, 5}',mid,193,22);
  for (const [cx,c] of [[L,P.cyan],[R,P.purple]] as const) {
    g.dot(cx,y,r,c,.16,true);
    ring(g,cx,y,r,c,1,3);
  }
  // Both arcs of the lens and its hatching follow the actual intersection of the discs.
  for (let i=-9;i<=9;i++) {
    const dy = Math.sin(angle)*r*i/10;
    const edge = Math.sqrt(r*r-dy*dy)-d;
    g.line([mid-edge,y+dy,mid+edge,y+dy],P.gold,4,mix(.06,.45,shared));
  }
  g.path(arc(L,y,r,-angle,angle),P.gold,4,mix(.22,1,on(b,'intersection')),true);
  g.path(arc(R,y,r,Math.PI-angle,Math.PI+angle),P.gold,4,mix(.22,1,on(b,'intersection')),true);
  g.path(arc(L,y,r,angle,2*Math.PI-angle),P.white,2,union,true);
  g.path(arc(R,y,r,Math.PI+angle,3*Math.PI-angle),P.white,2,union,true);
  label(g,'A',L-104,y-88,33,P.lightCyan);
  label(g,'B',R+104,y-88,33,P.purple);
  const elements = [1,2,3,4,5];
  elements.forEach(n => {
    const common = n<=3;
    const x = common ? mid : n===4 ? L-77 : R+77;
    const cy = common ? y+(n-2)*58 : y;
    const opacity = mix(.3,1,on(b,n===5?'setB':'setA'));
    bit(g,x,cy,23,true,common?P.gold:n===4?P.cyan:P.purple,opacity);
    label(g,String(n),x,cy,28,P.bg,opacity,'number');
  });

  g.glass([1000,257,688,378],P.blue);
  label(g,'交集除以并集 · Jaccard similarity',1344,193,22);
  g.tex(
    `J(A, B) = \\frac{\\textcolor{${P.gold}}{|A \\cap B|}}{\\textcolor{${P.lightCyan}}{|A \\cup B|}}`,
    1344, 408, 46, 'formula',
    {color: P.white, a: mix(.68, 1, Math.max(on(b, 'intersection'), on(b, 'union'))), write: mix(.55, 1, Math.max(on(b, 'intersection'), on(b, 'union')))},
  );
  g.tex('\\frac{3}{5} = 0.6', 1344, 565, 42, 'number', {color: P.gold, a: ratio, write: ratio});

  const scale = between(b,'scale','identical');
  const x0=263, x1=1657, y0=726;
  g.line([x0,y0,x1,y0],P.axis,3,1,false,true);
  for(let i=0;i<=10;i++) {
    const x=mix(x0,x1,i/10);
    g.line([x,y0-8,x,y0+8],P.gloss,2);
  }
  g.line([x0,y0,mix(x0,x1,.6),y0],P.gold,5,ratio);
  bit(g,mix(x0,x1,.6),y0,11,true,P.gold,ratio);
  bit(g,mix(x0,x1,scale),y0,6,true,P.white,on(b,'scale'));
  label(g,'0 相离，1 相同 · 0 Disjoint → 1 Identical',960,796,29);
};

export const wantedCollisions: Scene = (g,b) => {
  const avoid=on(b,'avoid',72), collide=on(b,'collide',72);
  const left=230, right=1070, w=620;
  label(g,'传统哈希避开碰撞 · Normal hashing avoids collisions',left+w/2,197,22);
  label(g,'按相似度制造碰撞 · MinHash by design',right+w/2,197,22);
  g.glass([left,260,w,382],P.blue);
  g.glass([right,260,w,382],P.gold);
  label(g,'SHA-256  /  Hash tables',left+w/2,319,34);
  label(g,'MinHash',right+w/2,319,40,P.gold);

  for(const [i,x] of [left,right].entries()){
    const target=x+440;
    for(let j=0;j<2;j++){
      const cy=424+j*98, k=j===0?P.cyan:P.purple, end=i===0?cy:473;
      g.glass([x+46,cy-30,92,60],k);
      label(g,j===0?'A':'B',x+92,cy,32);
      const points: [number,number][]=[[x+138,cy],[x+235,cy],[x+330,end],[target,end]];
      g.path(points,P.axis,2,.8);
      trace(g,points,i===0?on(b,'ordinary',120):on(b,'random',130),k,4);
      if(i===0 || j===0) g.glass([target,end-32,108,64],i===0?k:P.gold);
      const u=i===0?avoid:collide;
      g.data([target+23+j*(i===0?0:31),end-10,i===0?58:22,20],k,u);
    }
  }
  ring(g,540,589,26,P.coral,avoid,4);
  g.line([523,608,557,570],P.coral,4,avoid);
  g.tex('h(A) = h(B)', 1380, 585, 28, 'formula', {color: P.gold, a: collide});
  g.line([876,453,mix(878,1042,on(b,'reverse',70)),453],P.gold,6,on(b,'reverse'),true,true);
  const fade=1-on(b,'minimum',75);
  g.tex('J(A, B) > 0.99', 880, 799, 34, 'formula', {color: P.lightCyan, a: on(b, 'threshold') * fade});
  g.tex('O(N^2)', 1224, 799, 34, 'formula', {color: P.coral, a: on(b, 'pairs') * fade});
  label(g,'碰撞概率等于相似度 · Pr[Collision] = Jaccard(A, B)',960,728,30,P.white);
  g.tex('\\Pr[h_{\\min}(A) = h_{\\min}(B)] = J(A, B)', 960, 796, 34, 'formula', {color: P.gold, a: on(b, 'identity'), write: on(b, 'identity')});
  label(g,'Broder, 1997 · MinHash',1570,847,18,P.gloss,1,'source');
};
