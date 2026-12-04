import {Clock, Stage, P, ease, mix, on, off, travel, mono, math, term, cell, nib, bracket} from './ink';

export function targetAndRaw(g: Stage, b: Clock) {
  const ink = b.exit(.55), target = on(b,'target',28);
  term(g,'目标集','Target',242,115,b.intro()*off(b,'score'));
  term(g,'原始池','Raw pool',242,115,on(b,'score')*ink);
  // T is a fixed reference. There is only one moving document, and its home slot is in R.
  g.glass([242,209,492,184],P.blue);
  math(g,'T',274,254,45);
  mono(g,'Stanford University',274,332,33,mix(.50,1,target));
  const raw = on(b,'present',28)*mix(.60,1,on(b,'raw'))*ink;
  g.glass([242,480,1428,265],P.blue,raw);
  math(g,'R',273,522,42,raw);
  const xs = [280,625,961,1315], widths = [313,304,320,319];
  const samples = ['the the the …','the cat in the hat','a regrade request','asdf asdf asdf'];
  const lift = travel(b,'other','resemble');
  for (let i=0; i<4; i++) {
    if (i===2) {
      const vacant = ease((lift-.37)/.25);
      g.rect([xs[i],562,widths[i],85],P.green,1.5,vacant*.54*ink,true,true);
      const x = mix(xs[i],1152,lift), y = mix(562,277,lift);
      g.glass([x,y,widths[i],85],P.green,raw);
      const aboveRim = ease((Math.abs(y+42.5-480)-37)/38);
      mono(g,samples[i],x+widths[i]/2,y+42.5,26,raw*aboveRim,'center');
    } else {
      cell(g,[xs[i],562,widths[i],85],samples[i],P.blue,raw*mix(.78,.18,lift),24);
    }
  }
  math(g,'T′',1152,225,45,on(b,'resemble')*ink,P.green);
  const same = on(b,'own')*off(b,'other');
  bracket(g,274,670,380,-8,same,P.blue);

  // The cursor visits the entire input; the scale names the input before any selection.
  const railY = 699;
  g.line([280,railY,1635,railY],P.axis,1.6,raw,true,true);
  const scan = .37*travel(b,'raw','other')+.35*travel(b,'other','score')+.28*travel(b,'score','every');
  const position = mix(280,1635,scan);
  g.line([280,railY,position,railY],P.gold,2.5,raw);
  nib(g,position,railY,raw);
  const granularity = ['language','useful','abuse'];
  const tests = ['language','quality','toxicity'];
  granularity.forEach((cue,i) => {
    const a = on(b,cue)*(i===2?off(b,'score'):off(b,granularity[i+1]))*ink;
    math(g,tests[i],831,322,38,a,P.lightCyan);
  });
  const scale = on(b,'hundred',10)*ink;
  g.line([280,745,280,774],P.gold,2,scale);
  math(g,'100T tokens',280,812,35,scale,P.gold);
}

const samples = [
  ['Stanford University was founded','in 1885 by Leland and Jane …'],
  ['a regrade request on Gradescope','within 3 days …'],
  ['asdf asdf asdf asdf asdf'],
  ['the the the the the the the the','the the the the the the the the'],
];

export function kenlmCounts(g: Stage, b: Clock) {
  const ink = b.exit(.5);
  term(g,'词组计数','N-gram count',242,119,b.intro()*off(b,'smoothing'));
  term(g,'平滑','Smoothing',242,119,on(b,'smoothing')*ink);
  const x0 = 246, step = 153, w = 135, y = 390;
  const shrink = on(b,'shorterCase',42), back = on(b,'backoff',40);
  const five = on(b,'five',12)*off(b,'shorterCase');
  math(g,'KenLM',x0,239,49,on(b,'kenlm')*ink);
  math(g,'n = 5',x0+360,239,49,five*ink,P.gold);
  const tokens = ['the','cat','in','the','hat'];
  const attach = on(b,'in',20);
  math(g,'n = 3',x0+360,239,49,attach*off(b,'smoothing')*ink,P.gold);
  tokens.forEach((s,i) => {
    let a = 1;
    if (i>2) a = 1-shrink;
    if (i===2) a = 1-shrink+shrink*attach;
    if (i===0) a = mix(1,.18,back);
    const x = x0+i*step+(i===2?26*shrink*(1-attach):0);
    cell(g,[x,y,w,84],s,P.cyan,a,36);
  });
  const top = on(b,'count')*ink;
  const left = x0+step*back;
  const end = x0+w+step*(4-3*shrink+shrink*attach);
  bracket(g,left,end,y-35,14,top);
  math(g,'count(the cat in)',x0,y-94,36,attach*off(b,'smoothing')*ink,P.gold);
  bracket(g,left,x0+step+w,y+119,-14,on(b,'divide')*ink);
  const bracketLabel = on(b,'denominator')*off(b,'smoothing')*ink;
  math(g,'count(the cat)',x0,y+171,36,bracketLabel,P.gold);
  // The raw MLE is a count fraction. On back-off retain a separate shorter conditional.
  const fraction = on(b,'divide')*off(b,'smoothing')*ink;
  math(g,'p(in | the cat) =',x0,716,41,fraction);
  math(g,'count(the cat in)',815,678,33,fraction,P.white,'center');
  g.line([651,716,979,716],P.gold,2,fraction,false,true);
  math(g,'count(the cat)',815,754,33,fraction,P.white,'center');
  const smooth = on(b,'smoothing')*ink;
  math(g,'Kneser–Ney',x0,590,35,smooth,P.lightCyan);
  math(g,'p(in | the cat)',x0,715,39,smooth);
  g.line([554,715,644,715],P.cyan,2.5,back*ink,true);
  math(g,'p(in | cat)',687,715,39,back*ink,P.white);
  const right = 1072, width = 598, topY = 205;
  const predict = travel(b,'document','material');
  samples.forEach((lines,i) => {
    const yy = topY+136*i;
    const emph = ease((predict*3-i+1))*ease((i+1-predict*3));
    const a = mix(.74,mix(.18,1,emph),on(b,'document',40))*ink;
    g.glass([right,yy,width,116],P.blue,a);
    lines.forEach((s,j) => mono(g,s,right+27,yy+(lines.length===1?58:35+46*j),24,a));
  });
  const pointer = on(b,'document')*ink;
  nib(g,right-19,topY+58+408*predict,pointer);
}
