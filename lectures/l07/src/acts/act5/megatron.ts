import {type Scene, type Stage, P, ranks, ease, on, span, depart, arrive,
  math, term, heading, matrix, pieces, wire, packet, geluPlot} from './matrices';

function barrier(g: Stage, x: number, y: number, a: number) {
  g.glass([x-48,y-83,96,166],P.coral,a);
  for(let j=0;j<3;j++) {
    const yy=y-45+j*45;
    g.line([x-20,yy+10,x+20,yy-10],P.coral,5,a);
  }
}
export const pairingQuestion: Scene = (g,b) => {
  heading(g,b,'两层前馈网络','Transformer MLP');
  g.tex('Y = \\operatorname{GELU}(X W_1)\\,W_2',960,215,46,'formula',{color:P.white,a:1,write:b.intro(0.75)});
  const naive=on(b,'naive',60), first=on(b,'gather',36), two=on(b,'two',36);
  const y=384, choice=on(b,'how',55);
  term(g,'按列','Columns',407,276,32,depart(naive));
  term(g,'按行','Rows',1174,276,32,depart(naive));
  g.tex('W_1',407,276,34,'formula',{color:P.white,a:arrive(naive)});
  pieces(g,[317,y-57,180,114],'column');
  g.tex('W_2',1174,276,34,'formula',{color:P.white,a:arrive(naive)});
  // Show unassigned axis choices first. Only the all-column baseline is wired.
  pieces(g,[1108,y-62,132,124],'row',depart(naive));
  pieces(g,[1108,y-62,132,124],'column',arrive(naive));
  wire(g,519,y,594,y,P.lightCyan,arrive(naive));
  geluPlot(g,614,y+34,134,63,span(b,'naive','gather'),P.green,arrive(naive));
  math(g,'GELU',681,483,29,P.green,arrive(naive));
  wire(g,773,y,846,y,P.lightCyan,naive);
  barrier(g,922,y,first);
  math(g,'All-Gather',922,502,28,P.coral,first);
  wire(g,997,y,1082,y,P.lightCyan,naive);
  wire(g,1263,y,1367,y,P.lightCyan,naive);
  barrier(g,1444,y,two);
  math(g,'All-Gather',1444,502,28,P.coral,two);
  wire(g,1519,y,1613,y,P.lightCyan,naive);
  math(g,'Y',1668,y,43,P.white,arrive(naive));
  math(g,'2 collectives / block',1570,207,32,P.coral,two);

  // The proposed directions are left empty throughout the spoken question and hold.
  const blueprint=.28+.72*choice;
  [433,1136].forEach((x,i)=>{
    g.rect([x-127,595,254,122],P.lightCyan,2,blueprint,true,true);
    g.tex(`W_${i+1}\\;[\\,?\\;]`,x,654,40,'formula',{color:P.white,a:blueprint});
    const focus=span(b,'pair','middle'), brightness=i===0?1-focus:focus;
    g.rect([x-127,595,254,122],P.gold,2.6,on(b,'pair')*(1-on(b,'halve'))*brightness,false,true);
  });
  math(g,'GELU',784,654,34,P.green,blueprint);
  wire(g,586,654,698,654,P.lightCyan,blueprint);
  wire(g,867,654,986,654,P.lightCyan,blueprint);
  wire(g,1291,654,1435,654,P.lightCyan,blueprint);
  math(g,'?',1525,654,57,P.gold,blueprint);
  term(g,'如何减半','Halve the collectives?',368,790,31,on(b,'halve'), 'left',P.gold);
};

function sourceSheet(g: Stage, x:number, y:number, axis:'column'|'row', r:number, a:number) {
  const w=axis==='column'?120:65, h=axis==='column'?54:70;
  const left=x-w/2, top=y-h/2;
  g.rect([left,top,w,h],P.bg,1.5,.72,true);
  for(let j=0;j<4;j++) {
    const xx=axis==='column'?left+j*w/4:left;
    const yy=axis==='row'?top+j*h/4:top;
    const sw=axis==='column'?w/4:w,sh=axis==='row'?h/4:h;
    g.rect([xx,yy,sw,sh],P.bg,1,.42);
    if(j===r) matrix(g,[xx,yy,sw,sh],axis==='column'?P.cyan:P.green,1,1,a);
  }
}

export const megatronPair: Scene = (g,b) => {
  heading(g,b,'先列后行','Megatron-LM');
  // The two paths in Fig. 3 use the same factorization. Redraw them with four
  // ranks so a column of W1 and its contracted row of W2 have the same index.
  g.paper([145,165,1630,641]);
  const X=267,W1=520,F=741,Z=937,W2=1182,S=1522;
  const rows=[310,404,498,592];
  const col=on(b,'column',48), row=on(b,'row',52), local=on(b,'local',84);
  const nonlinear=on(b,'gelu',50), end=on(b,'reduce',52);
  g.tex('W_1',W1,220,34,'formula',{color:P.bg});
  g.tex('\\operatorname{GELU}',F,220,30,'formula',{color:P.bg});
  g.tex('Z[r]',Z,220,30,'formula',{color:P.bg});
  g.tex('W_2',W2,220,34,'formula',{color:P.bg});
  math(g,'SUM',S,220,32,P.bg,.42+.58*end);
  matrix(g,[X-53,431,106,26],P.blue,4,1);
  math(g,'X',X,395,34,P.bg);
  g.line([X+66,444,373,444],P.bg,2,.75);
  g.line([373,rows[0],373,rows[3]],P.bg,2,.75);
  const direct=span(b,'horizontal','fit');
  const gatherOutline=on(b,'middle')*(1-on(b,'clear',62));
  ranks.forEach((ink,r)=>{
    const y=rows[r];
    wire(g,373,y,W1-80,y,P.bg,.65);
    sourceSheet(g,W1,y,'column',r,.32+.68*col);
    wire(g,W1+78,y,F-68,y,P.bg,.65);
    geluPlot(g,F-47,y+17,94,38,span(b,'gelu','middle'),P.green,.3+.7*nonlinear);
    wire(g,F+63,y,Z-75,y,P.bg,.65);
    matrix(g,[Z-52,y-13,104,26],ink,4,1,.24+.76*on(b,'quarter',52));
    wire(g,Z+70,y,W2-54,y,P.bg,.20+.6*row);
    g.rect([1026,y-24,64,48],P.gold,2.4,gatherOutline,false,true);
    packet(g,Z+70,y,W2-54,y,direct,ink,1,7);
    sourceSheet(g,W2,y,'row',r,.27+.73*row);
    wire(g,W2+54,y,1360,y,P.bg,.28+.55*local);
    matrix(g,[1380,y-8,76,16],P.blue,4,1,.20+.8*local);
    wire(g,1472,y,S-1,y,P.bg,.20+.6*end,false);
    g.dot(S,y,4,P.bg,.20+.62*end);
  });
  g.line([S,rows[0],S,rows[3]],P.bg,2.2,.2+.8*end);
  wire(g,S,444,1606,444,P.bg,.25+.75*end);
  math(g,'∑',1653,444,53,P.bg,.35+.65*end);
  math(g,'1 All-Reduce',1610,650,27,P.bg,on(b,'one',22));
  math(g,'0 B',1057,650,27,P.bg,on(b,'zero'));

  // The smaller path is the attention analogue: column QKV, local heads, row O.
  const heads=on(b,'heads',44);
  g.line([206,680,1709,680],P.axis,1.1,.38*heads);
  math(g,'QKV',312,725,27,P.bg,heads);
  wire(g,369,725,453,725,P.bg,heads);
  for(let r=0;r<4;r++) matrix(g,[482+40*r,712,28,26],ranks[r],1,1,heads);
  math(g,'heads',729,725,27,P.bg,heads);
  wire(g,789,725,875,725,P.bg,heads);
  pieces(g,[899,704,93,42],'row',heads,2,[P.green,P.green,P.green,P.green]);
  math(g,'O',1037,725,29,P.bg,heads);
  wire(g,1074,725,1148,725,P.bg,heads);
  math(g,'∑',1193,725,33,P.bg,heads);
  g.text('Shoeybi et al., 2019 · Megatron-LM',1724,768,20,'source',
    {color:P.bg,font:'serif',align:'right'});
  // Clear the dense linework as a single sheet at the two material changes.
  const exposure=arrive(on(b,'open',26))*ease((b.remaining-1)/24);
  for(const mark of g.items)mark.a*=exposure;
};
