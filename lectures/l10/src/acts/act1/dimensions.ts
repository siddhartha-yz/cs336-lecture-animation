import {Clock, Stage, P, bead, caliper, glass, ink, mix, on, ramp, span, tile, until,
  wire} from './engraving';

function linearTensor(g:Stage,x:number,width:number,cols:number,isOutput:boolean,b:Clock) {
  const cue=isOutput?'output':'input', available=on(b,cue);
  glass(g,[x,214,width,293],P.blue,.64+.36*available);
  ink(g,isOutput?'Output':'Activations',x+width/2,253,32,until(b,cue));
  ink(g,isOutput?'Y [B, T, H]':'X [B, T, D]',x+width/2,253,35,available);
  const dx=(width-66)/cols, along=span(b,'sum','vanishes')*(cols-1);
  for(let batch=0;batch<2;batch++){
    for(let t=0;t<3;t++)for(let j=0;j<cols;j++){
      const xx=x+33+j*dx,yy=301+batch*96+t*23;
      const box:[number,number,number,number]=[xx,yy,dx-7,17];
      g.rect(box,P.lightCyan,1.1,.47,true);
      const selected=batch===0&&t===1;
      const strength=isOutput?on(b,'output'):available;
      tile(g,box,isOutput?P.green:selected?P.lightCyan:P.blue,strength);
      if(selected && !isOutput){
        const focus=on(b,'both')*(1-on(b,'vanishes',26))*(1-Math.min(1,Math.abs(j-along)));
        g.rect([xx-2,yy-2,dx-3,21],P.coral,3,focus,true);
      }
      if(selected && isOutput && j===1){
        g.rect([xx-2,yy-2,dx-3,21],P.gold,3,on(b,'vanishes'),true);
      }
    }
  }
}

// On a black board the book's black indices need a light local ground.
// Their letters are literal black ink; red D stays on its own dark well.
function regularIndex(g:Stage,x:number,y:number,s:string,a:number) {
  tile(g,[x,y,52,47],P.lightCyan,a);
  ink(g,s,x+26,y+23.5,28,a,'center',P.bg,'formula');
}

function dimensionKey(g:Stage,notation:number,red:number,black:number,a=1) {
  ink(g,'Summed away',1354,234,29,(.80+.20*red)*a,'left');
  g.rect([1354,279,57,50],P.coral,1.4,notation*a,true);
  glass(g,[1354,279,57,50],P.coral,red*a);
  ink(g,'D',1382.5,304,28,red*a,'center',P.white,'formula');
  g.line([1434,304,1490,304],P.coral,2.4,red*a,true);
  ink(g,'Σ',1541,304,39,red*a,'center',P.white,'formula');
  ink(g,'Kept',1354,389,29,(.80+.20*black)*a,'left');
  ['B','T','H'].forEach((s,i)=>{
    const x=1354+i*94;
    g.rect([x,432,52,47],P.lightCyan,1.3,notation*a,true);
    regularIndex(g,x,432,s,black*a);
  });
}

export function contracting(g:Stage,b:Clock) {
  const red=on(b,'red'), black=on(b,'black'), input=on(b,'input'), weight=on(b,'weight');
  const along=span(b,'sum','vanishes'),active=5*along, vanish=on(b,'vanishes');
  ink(g,'Tensor contraction',225,132,43,.6+.4*on(b,'notation'),'left');
  ink(g,'黑色普通维原样保留 · Black = Regular Dim',1695,132,31,black,'right');
  linearTensor(g,225,331,6,false,b);
  ink(g,'×',591,358,48,.66+.34*weight,'center',P.white,'formula');
  glass(g,[630,214,272,293],P.purple,.64+.36*weight);
  ink(g,'Weights',766,253,32,until(b,'weight'));
  ink(g,'W [D, H]',766,253,35,weight);
  for(let d=0;d<6;d++)for(let h=0;h<4;h++){
    const x=655+h*57,y=297+d*29;
    const box:[number,number,number,number]=[x,y,47,21];
    g.rect(box,P.purple,1.1,.55,true);
    tile(g,box,h===1?P.lightCyan:P.purple,weight);
    const focus=on(b,'both')*(1-vanish)*(1-Math.min(1,Math.abs(d-active)));
    if(h===1)g.rect([x-2,y-2,51,25],P.coral,3,focus,true);
  }
  ink(g,'=',938,358,44,.66+.34*on(b,'output'),'center',P.white,'formula');
  linearTensor(g,978,315,4,true,b);
  const d1=on(b,'d'),d2=on(b,'sharedD');
  caliper(g,258,522,479,P.coral,d1*(1-vanish),5);
  g.line([886,298,886,463],P.coral,2.4,d2*(1-vanish),false,true);
  g.line([880,298,892,298],P.coral,2,d2*(1-vanish));
  g.line([880,463,892,463],P.coral,2,d2*(1-vanish));
  const reach=span(b,'dot','vanishes'), glow=on(b,'dot',12)*(1-vanish);
  // A working copy of the red index enters the reduction; neither input loses its axis.
  for(const start of [395,766]){
    const cx=mix(start,990,ramp(reach,0,.50))-118*ramp(reach,.83,.17);
    const y=mix(511,627,ramp(reach,.52,.38));
    const width=50*(1-reach);
    g.line([cx-width,y,cx+width,y],P.coral,2.4,glow,false,true);
  }

  const keyStart=g.items.length;
  dimensionKey(g,on(b,'notation'),red,black);
  const keyEnd=g.items.length;

  ink(g,'红色收缩维求和消去 · Red = Contracting Dim',225,559,31,
    red*until(b,'sharing'),'left');
  ink(g,'X[b, t, d]',225,631,31,input,'left',P.white,'formula');
  ink(g,'W[d, h]',225,705,31,weight,'left',P.white,'formula');
  for(let j=0;j<6;j++){
    const x=421+57*j;
    tile(g,[x,616,41,29],P.cyan,input);
    tile(g,[x,690,41,29],P.purple,weight);
    ink(g,'×',x+20.5,667,23,on(b,'sum'),'center',P.coral,'formula');
  }
  const scan=mix(441.5,726.5,along);
  for(const yy of [607,681])g.rect([scan-26,yy,52,47],P.gold,2.15,on(b,'sum'),true);
  g.line([775,667,823,667],P.white,2.2,on(b,'sum'),true);
  ink(g,'Σ',872,658,54,on(b,'sum'),'center',P.coral,'formula');
  ink(g,'d',872,714,25,on(b,'sum'),'center',P.white,'formula');
  g.line([915,667,971,667],P.gold,2.4,on(b,'sum'),true);
  glass(g,[992,613,250,106],P.green,.48+.52*on(b,'output'));
  ink(g,'Y[b, t, h]',1117,647,35,on(b,'output'),'center',P.white,'formula');
  for(let d=0;d<6;d++){
    const x=1018+34*d;
    g.rect([x,681,26,15],P.green,1.15,on(b,'output'),true);
    tile(g,[x,681,26,15],P.green,on(b,'sum')*ramp(along,d/6,1/6));
  }
  const shared=on(b,'sharing',16);
  glass(g,[1282,626,111,82],P.purple,on(b,'intact'));
  ink(g,'W',1337.5,667,36,on(b,'intact'),'center',P.white,'formula');
  for(let i=0;i<3;i++){
    const y=625+i*37;
    wire(g,[[1406,667],[1433,667],[1490,y],[1532,y]],P.purple,shared,2.3);
    tile(g,[1546,y-8,114,16],P.green,shared);
  }
  ink(g,'凭形状读出权重共享 · Shapes Reveal Reuse',225,817,32,shared,'left');
  g.text('Austin et al. · Scaling Book',1693,834,20,'source',{a:on(b,'book'),font:'serif',align:'right'});
  return [keyStart,keyEnd] as const;
}

export function batching(g:Stage,b:Clock) {
  const blue=on(b,'blue'), batch=on(b,'batch'), both=on(b,'operands'), pair=on(b,'pair');
  const paired=span(b,'pair','survives'), scan=span(b,'dot','sequence');
  ink(g,'蓝色配对批处理维 · Blue = Batching Dim',225,114,33,
    blue*until(b,'attention'),'left');
  ink(g,'逐行独立无跨序复用 · Paired, Not Summed',1694,114,31,pair,'right');
  ink(g,'Sequence',225,202,28,.62+.38*on(b,'color'),'left');
  ink(g,'u[b, d]',587,202,37,.70+.30*both,'center',P.white,'formula');
  ink(g,'v[b, d]',983,202,37,.70+.30*both,'center',P.white,'formula');
  ink(g,'z[b]',1259,202,36,.70+.30*on(b,'output'),'center',P.white,'formula');
  for(let r=0;r<4;r++){
    const y=292+r*117;
    ink(g,'Seq '+r,226,y,33,.72+.28*batch,'left');
    for(const [side,start] of [396,792].entries()){
      glass(g,[start,y-34,316,68],P.blue,.58+.42*both);
      ink(g,'B',start+34,y,30,blue,'center',P.cyan,'formula');
      for(let d=0;d<6;d++){
        const x=start+74+d*38;
        tile(g,[x,y-13,29,26],side?P.purple:P.cyan,both);
        const t=pair*(1-Math.min(1,Math.abs(d-5*scan)));
        g.rect([x-3,y-16,35,32],P.gold,2.7,t,true);
      }
      g.line([start+73,y+21,start+73+218*paired,y+21],P.gold,1.7,pair);
    }
    ink(g,'·',752,y,48,pair,'center',P.gold,'formula');
    g.line([1127,y,1180,y],P.lightCyan,2.3,pair,true,true);
    glass(g,[1199,y-34,120,68],P.cyan,.49+.51*on(b,'survives'));
    ink(g,'z['+r+']',1259,y,30,on(b,'survives'),'center',P.white,'formula');
  }
  // A pair is lit only on the diagonal of the sequence-by-sequence incidence matrix.
  // Each gold cursor selects a feature inside its sequence's own pair of operands.
  const x0=1391,y0=268,dx=70,independent=on(b,'independent');
  dimensionKey(g,1,1,1,until(b,'blue',22));
  ink(g,'Sequence pairs',1693,202,29,blue,'right');
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const box:[number,number,number,number]=[x0+j*dx,y0+i*dx,52,52];
    if(i===j){
      g.rect(box,P.lightCyan,1.4,.66*blue,true);
      tile(g,box,P.cyan,pair);
    }else g.rect(box,P.axis,1.2,(.45+.38*independent)*blue,true,true);
  }
  ink(g,'i = j',1534,566,32,on(b,'shared'),'center',P.white,'formula');
  const warn=on(b,'attention');
  glass(g,[1360,615,334,102],P.gold,warn);
  ink(g,'No cross-sequence',1527,646,26,warn);
  ink(g,'sharing',1527,685,26,warn);
  // The same four batch indices can be counted on the input and output spines.
  for(const [x,dir,a] of [[366,1,batch],[1341,-1,on(b,'survives')]] as const){
    g.line([x,249,x,686],P.cyan,1.9,a,false,true);
    for(let r=0;r<4;r++){
      const y=292+r*117;
      g.line([x,y,x+dir*11,y],P.cyan,2.3,a);
      bead(g,x,y,4.5,P.cyan,a*on(b,'remember'));
    }
  }
  ink(g,'z[b] =',225,795,35,pair,'left',P.white,'formula');
  ink(g,'∑',353,795,40,pair,'center',P.white,'formula');
  ink(g,'d',353,837,21,pair,'center',P.white,'formula');
  ink(g,'u[b, d] v[b, d]',396,795,35,pair,'left',P.white,'formula');
  ink(g,'埋下注意力瓶颈伏笔 · Attention Bottleneck Ahead',1694,795,31,
    warn,'right');
  g.rect([1360,615,334,102],P.gold,2.7,on(b,'bottleneck',9),true);
}
