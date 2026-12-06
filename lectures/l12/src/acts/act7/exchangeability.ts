import {Clock, Stage, P, bead, between, ease, glass, ink, mix, on, source, tile, until,
  type Point} from './geometry';

const identities = [
  {q:'Q_1', color:P.cyan, words:[27,16,31]},
  {q:'Q_2', color:P.green, words:[17,32,19,15]},
  {q:'Q_3', color:P.purple, words:[36,22,19]},
  {q:'Q_4', color:P.orange, words:[14,24,16,28]},
] as const;
const printed = [0,1,2,3], shuffled = [2,0,3,1];
const rowY = (row: number) => 358 + row*72;

function itemFile(g: Stage, x: number, order: number[], present: number) {
  const top=285, w=350, bottom=630, rim=mix(.43,1,present);
  g.path([[x,top],[x+w-33,top],[x+w,top+33],[x+w,bottom],[x,bottom],[x,top]],
    P.lightCyan,2,rim,true);
  g.path([[x+w-33,top],[x+w-33,top+33],[x+w,top+33]],P.lightCyan,1.5,rim,true);
  for (const [row,id] of order.entries()) {
    const item=identities[id], y=rowY(row);
    glass(g,[x+22,y-26,w-44,52],item.color,mix(.22,1,present));
    g.tex(item.q, x+68, y, 33, 'formula', {color: P.white, a: present});
    let start=x+131;
    for (const length of item.words) {
      tile(g,start,y-7,length,14,item.color,present);
      start+=length+9;
    }
  }
}

export function orderQuestion(g: Stage, b: Clock) {
  const file=on(b,'file'), canon=on(b,'canonical'), shuffle=on(b,'shuffle',68);
  const equal=on(b,'equivalent'), question=on(b,'question'), likelihood=on(b,'likelihood',16);
  const fadeLabels=until(b,'question');
  ink(g,'Seen during training?',960,119,40,on(b,'evidence')*until(b,'question'),P.gold,'center','question');
  ink(g,'Public benchmark file',222,237,34,(.5+.25*on(b,'public')+.25*file)*until(b,'canonical'),P.white,'left');
  ink(g,'基准原序本属偶然排列 · Canonical Order Is Arbitrary',222,202,29,canon*fadeLabels,P.white,'left');
  ink(g,'整题乱序语义完全等价 · Shuffled Order Equivalent',1704,202,29,shuffle*fadeLabels,P.white,'right');
  ink(g,'Canonical order',221,235,30,question,P.white,'left');
  ink(g,'Shuffled order',1699,235,30,question,P.white,'right');
  itemFile(g,216,printed,mix(.56,1,on(b,'items')));
  itemFile(g,1354,shuffled,shuffle);
  // Only entire items change slots. Their IDs, lengths and internal word order
  // travel together. All four wires stay clear of the type on both file sheets.
  for (const [i,item] of identities.entries()) {
    const start=rowY(i), end=rowY(shuffled.indexOf(i));
    const wire: Point[]=[];
    const span=ease((shuffle-i*.04)/.88);
    for (let j=0;j<=40;j++) {
      const t=span*j/40;
      wire.push([mix(576,1344,t),mix(start,end,ease(t))]);
    }
    g.path(wire,item.color,2.5,shuffle,true);
    const u=between(b,'shuffle','equivalent');
    bead(g,mix(576,1344,u),mix(start,end,ease(u)),6,item.color,shuffle);
    const follow=between(b,'order','contamination');
    bead(g,mix(576,1344,follow),mix(start,end,ease(follow)),6,item.color,Math.sin(Math.PI*follow));
  }
  ink(g,'=',960,252,55,equal,P.gold,'center','formula');
  ink(g,'Same whole items',960,303,27,equal);
  ink(g,'?',378,116,73,question,P.gold,'center','question');
  ink(g,'如何借顺序抓出考题污染？ · Catch Contamination via Order?',990,119,36,question,
    P.gold,'center','question');
  for (const [x,port] of [[391,716],[1529,1204]]) {
    const a=x<960?mix(.41,1,on(b,'auditor')):shuffle;
    g.path([[x,630],[x,711],[port,711]],P.blue,2,a,true);
  }
  glass(g,[725,660,470,102],P.blue,mix(.60,1,on(b,'box')));
  ink(g,'Black box',833,711,31);
  g.line([947,681,947,741],P.lightCyan,1.4,.78);
  g.tex('\\log p(\\dots)', 1068, 711, 36, 'formula', {color: P.white, a: mix(.55, 1, likelihood)});
  // The shared compositor freezes this pose and owns the timer at (960,831).
}

export function orderDisclosure(g: Stage, b: Clock) {
  const test=on(b,'test'), nullModel=on(b,'likelihood',47), permute=on(b,'permute',58);
  const high=on(b,'higher',35), printedOrder=on(b,'published'), finger=on(b,'fingerprint');
  const report=on(b,'norms'), interval=on(b,'interval'), overlap=on(b,'overlap');
  ink(g,'借助整题可交换性检验 · Exchangeability Test',215,127,34,
    mix(.65,1,test)*until(b,'fingerprint'),P.white,'left');
  // The ordinate picks up the left edge of the preceding public file. It
  // stays outside the outgoing Q labels throughout the shared dissolve.
  const left=216, right=1034, base=649, peak=242;
  ink(g,'Permutation frequency',left+9,248,29,mix(.67,1,permute),P.lightCyan,'left');
  g.line([left,base,right,base],P.white,1.8,1,true,true);
  g.line([left,base,left,307],P.axis,1.8,1,true,true);
  // A schematic null distribution, with no claimed sample sizes, numerical
  // likelihoods or measured overlap rate. Horizontal position is log p(file).
  for (let i=0;i<23;i++) {
    const u=(i-11)/4.5, h=peak*Math.exp(-.5*u*u);
    const height=h*mix(.20,1,nullModel);
    tile(g,left+28+i*27,base-height-2,23,height,P.blue,mix(.32,1,permute));
  }
  const envelope: Point[]=[];
  for (let i=0;i<=72;i++) {
    const u=mix(-11,11,i/72);
    envelope.push([left+39.5+(u+11)*27,base-4-peak*Math.exp(-.5*(u/4.5)**2)]);
  }
  g.path(envelope,P.lightCyan,2.4,on(b,'invariant'),true);
  const pin=964, y=mix(base-9,322,high);
  g.line([pin,base-2,pin,y],P.coral,4,high,false,true);
  bead(g,pin,y,10,P.coral,high);
  ink(g,'Published order',pin+50,265,29,printedOrder,P.white,'right');
  g.tex('\\log p(\\text{whole file})', right, 703, 30, 'formula', {align: 'right', color: P.white, a: mix(.69, 1, nullModel)});
  ink(g,'原序似然异常高即现指纹 · Original Order Spike = Leak',215,780,30,finger*until(b,'disclose'),
    P.white,'left');

  const x=1120, w=584, samples=until(b,'norms',30);
  glass(g,[x,224,w,437],P.blue,mix(.78,1,report));
  ink(g,'Whole-item permutations',x+38,278,33,samples,P.white,'left');
  const read=between(b,'systematic','shuffles');
  for(const [i,order] of [shuffled,[1,3,0,2],[3,2,1,0]].entries()) {
    const y=345+99*i, a=(.30+.25*on(b,'clean')+.45*permute)*samples;
    for(const [j,id] of order.entries()) {
      const xx=x+39+83*j, item=identities[id];
      glass(g,[xx,y,76,62],item.color,a);
      g.tex(item.q, xx+38, y+31, 25, 'formula', {color: P.white, a});
    }
    g.tex('\\log p', x+478, y+31, 29, 'formula', {color: P.white, a});
    const active=ease((read-i*.26)/.46);
    g.line([x+538,y+31,x+557,y+31],P.gold,2,active*samples,false,true);
  }
  g.line([x+557,376,x+557,376+198*read],P.gold,2,read*samples,false,true);
  bead(g,x+557,376+198*read,4.5,P.gold,read*samples);
  ink(g,'Provider report',x+38,278,39,report*mix(.77,1,on(b,'provider')),P.white,'left');
  g.line([x+30,320,x+w-30,320],P.lightCyan,1.4,.8);
  ink(g,'Estimate',x+37,370,28,interval,P.white,'left');
  g.line([1391,370,1636,370],P.gold,2.8,interval,false,true);
  for (const xx of [1391,1636]) g.line([xx,357,xx,383],P.gold,2,interval);
  bead(g,1512,370,8,P.gold,interval);
  ink(g,'Confidence interval',1510,422,26,interval);
  g.line([x+30,460,x+w-30,460],P.lightCyan,1.4,report);
  ink(g,'GPQA score',x+37,509,29,on(b,'gpqa'),P.white,'left');
  g.tex('\\text{Train} \\cap \\text{Test}', x+37, 600, 29, 'formula', {align: 'left', color: P.white, a: on(b, 'disclose')});
  // A separate overlap field accompanies the score. No percentage is inferred
  // from the location of the canonical-order pin on the other side of the frame.
  g.rect([1401,565,173,56],P.blue,2,overlap,true);
  g.rect([1512,584,143,55],P.green,2,overlap,true);
  for (let i=0;i<5;i++) tile(g,1516+i*11,588,7,29,P.gold,overlap);
  ink(g,'呼吁厂商披露查重报告 · Disclose Overlap Like CIs',1704,144,29,
    on(b,'disclose'),P.white,'right');
  source(g,'Oren et al., 2023',test);
}
