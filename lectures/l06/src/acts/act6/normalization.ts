import {type Painter, type Point, P, ease, mix, cue, label, term, code, bracket,
        span, arrow, travel, glassCell} from './ink';

// Typeset the entire (row,column) index below the baseline. Unicode has
// subscripts for digits but not for capital N or M.
function indexed(g: Parameters<Painter>[0], cx: number, cy: number, row: string,
                 col: string, normalized: boolean, a: number) {
  const sub=normalized?col:row+','+col;
  const baseW=normalized?23:18, subW=sub.length*11, slashW=normalized?43:0;
  const x=cx-(baseW+subW+slashW)/2;
  label(g,normalized?'A':'x',x,cy-2,34,P.white,a);
  label(g,sub,x+baseW,cy+9,21,P.white,a);
  if(normalized)label(g,'/ A',x+baseW+subW+3,cy-2,31,P.white,a);
}
export const coupled: Painter = (g,b) => {
  // The four-second chapter entrance shares the spoken clock with the GELU wires.
  const close = ease((b.frame-212)/28);
  const chapter = 1-close, compact = ease((b.frame-192)/120);
  label(g,'VI',960,190,92,P.gold,chapter,'center');
  term(g,'单行融合','Fused Row-Wise Softmax',960,334,63,P.white,chapter,'center');
  const x0=mix(492,172,compact), y0=mix(540,375,compact);
  const pitch=mix(232,53,compact), height=mix(157,100,compact);
  const gel=1-.82*cue(b,'couple',45);
  term(g,'逐元素','GELU',x0+pitch*1.5,y0-57,30,P.white,gel,'center');
  bracket(g,x0-24,y0-18,3*pitch+48,height+36,gel*compact);
  for(let c=0;c<4;c++){
    const x=x0+c*pitch, a=gel;
    g.line([x,y0,x,y0+height],P.lightCyan,2.5,a,false,true);
    for (const y of [y0,y0+height]) g.rect([x-8,y-8,16,16],P.lightCyan,2,a,true);
    const t=(b.frame/128+c*.24)%1;
    g.dot(x,y0+t*height,7,P.gold,a,true);
  }

  const view=compact, gather=cue(b,'couple',60), focus=cue(b,'row',30);
  const normalized=cue(b,'broadcast',28,23);
  const X=498, step=150, W=133, h=64;
  const attn=cue(b,'attention'), vocab=cue(b,'probability'), out=cue(b,'output');
  term(g,'自注意力','Attention',X,105,29,P.lightCyan,attn*(1-cue(b,'probability',16,-16)));
  term(g,'词表概率','Token probabilities',X,105,29,P.lightCyan,vocab*(1-cue(b,'output',16,-16)));
  term(g,'同行耦合','Coupled columns',X,105,29,P.gold,out);
  const ys=[271,410,560,634], prefixes=['1','i','j','M'], cols=['1','2','3','…','N'];
  span(g,X-5,X+4*step+W+5,208,13,P.lightCyan,view);
  label(g,'N',X+365,171,36,P.lightCyan,view,'center');
  label(g,'M',X-58,494,38,P.white,view,'center');
  bracket(g,X-20,255,4*step+W+40,460,view);
  for(let r=0;r<4;r++) for(let c=0;c<5;c++){
    const x=X+step*c, y=ys[r], active=r===1;
    const a=view*(active?1:mix(.56,.18,focus));
    g.glass([x,y,W,h],active?P.cyan:P.blue,a);
    if(c===3)label(g,'⋯',x+W/2,y+h/2,34,P.white,a,'center');
    else {
      const lag=20+(4-c)*4;
      indexed(g,x+W/2,y+h/2,prefixes[r],cols[c],false,a*(active?1-cue(b,'broadcast',13,lag):1));
      if(active)indexed(g,x+W/2,y+h/2,prefixes[r],cols[c],true,a*cue(b,'broadcast',18,lag+13));
    }
  }
  const tracks: [number,number,string][]=[[365,-1,'max'],[522,1,'sum']];
  for(const [rail,dir,key] of tracks){
    const lit=cue(b,key,16), y=dir<0?410:474;
    const a=gather*(.35+.65*lit);
    g.line([X+W/2,rail,1280,rail],P.gold,2,a,false,true);
    arrow(g,1280,rail,1332,rail,P.gold,a);
    for(let c=0;c<5;c++){
      const x=X+c*step+W/2, start=y+dir*6;
      g.line([x,start,x,rail],P.gold,2,a,false,true);
      const pts:Point[]=[[x,start],[x,rail],[1332,rail]];
      travel(g,pts,cue(b,key,48,c*1.5),P.gold,1,5);
      travel(g,[...pts].reverse(),cue(b,'broadcast',43,c),P.green,1,6);
    }
  }
  const max=gather*(.60+.40*cue(b,'max',16)), sum=gather*(.60+.40*cue(b,'sum',16));
  term(g,'行峰值','Maximum',1368,309,26,P.gold,max);
  label(g,'m = maxₖ xᵢₖ',1368,369,42,P.white,max);
  term(g,'指数和','Exp sum',1368,467,26,P.gold,sum);
  label(g,'A = Σₖ Aₖ',1368,526,46,P.white,sum);
  label(g,'Aₖ = exp(xᵢₖ − m)',1368,591,31,P.lightCyan,cue(b,'sum'));
  term(g,'整行归一化','Row normalization',X,778,30,P.green,normalized);
};

// Same 2×3 tensor as lecture_06.py:653–657. Round after each FP32 operation;
// the two small probabilities are subnormals, not mathematical zeros.
const scores=[[5,5,5],[0,0,100]];
const peak=Math.max(...scores[1]), shifted=scores[1].map(v=>v-peak);
const exps=shifted.map(v=>Math.fround(Math.exp(v)));
const denom=exps.reduce((acc,v)=>Math.fround(acc+v),0);
const roundedProb=exps.map(v=>Math.fround(v/denom).toFixed(1)).join(', ');
const directExp=Math.fround(Math.exp(peak));
const maxFP32=(2-2**-23)*2**127;
export const stability: Painter = (g,b) => {
  const picked=cue(b,'second',34), safe=cue(b,'safe',45);
  const dim=1-.82*cue(b,'shift',45), direct=.38+.62*cue(b,'direct'), active=direct*dim;
  const matrixX=192, ys=[331,436], w=115;
  term(g,'输入','FP32',182,229,32,P.lightCyan);
  bracket(g,171,306,405,228);
  scores.forEach((r,i)=>r.forEach((v,c)=>{
    glassCell(g,matrixX+c*126,ys[i],w,72,String(v),i===0?P.blue:P.cyan,
      i===0?1-.82*picked:1,38);
  }));
  label(g,'x',368,591,43,P.white,1,'center');
  const fork:Point[]=[[597,472],[664,472],[664,309],[787,309]];
  g.path(fork,P.coral,2.5,active,true);
  arrow(g,750,309,787,309,P.coral,active);
  g.path([[597,472],[664,472],[664,632],[787,632]],P.green,2.5,.24+.76*safe,true);
  arrow(g,750,632,787,632,P.green,.24+.76*safe);
  travel(g,fork,cue(b,'exp',55),P.coral,1,7);

  const axisX=850, axisEnd=1690, scale=(p:number)=>axisX+(axisEnd-axisX)*p/46;
  term(g,'直接取指数','exp(x)',820,155,35,P.white,active);
  const limit=scale(Math.log10(maxFP32)), over=cue(b,'limit',22);
  g.line([axisX,309,axisEnd,309],P.white,2,active,true,true);
  [[0,'1'],[20,'10²⁰']].forEach(([p,s])=>{
    const x=scale(Number(p));g.line([x,299,x,319],P.white,2,active);
    label(g,String(s),x,351,29,P.white,active,'center');
  });
  g.line([limit,251,limit,334],P.coral,3,active,false,true,true);
  g.tex('\\text{FP32}\\; 3.40 \\times 10^{38}',limit,210,27,'formula',{color:P.coral,a:active});
  const growth=cue(b,'value',110), end=scale(peak*Math.LOG10E);
  const xx=mix(axisX,end,growth);
  g.data([axisX,278,Math.max(1,xx-axisX),13],P.coral,active);
  g.dot(xx,284,7,P.gold,active,true);
  g.tex('\\exp(100) \\approx 2.69 \\times 10^{43}',820,407,34,'formula',{color:P.white,a:cue(b,'value')*dim,align:'left'});
  code(g,'inf / inf',820,466,32,P.coral,cue(b,'infinity')*dim);
  code(g,'= '+String(directExp/directExp),1027,466,34,P.coral,cue(b,'nan',12)*dim);
  for(let i=0;i<4;i++){
    const d=b.frame-b.row.cues.limit;
    const fly=ease(d/34),a=over*(1-ease((d-24)/26))*active;
    g.line([limit+4+fly*(14+i*8),277+fly*(i-1.5)*16,limit+13+fly*(18+i*9),274+fly*(i-1.5)*27],P.coral,3,a);
  }

  const a=.27+.73*safe;
  term(g,'减去行峰值','Subtract row max',820,540,30,P.green,a);
  const vals=shifted.map(v=>String(v).replace('-','−'));
  const shift=cue(b,'shift',40);
  for(let i=0;i<3;i++){
    const x=831+i*158;
    g.glass([x,599,139,70],P.green,a);
    label(g,vals[i],x+69.5,634,37,P.white,shift,'center');
  }
  label(g,'m = '+peak,1370,634,42,P.gold,cue(b,'max'));
  term(g,'稳定五步','Safe softmax',182,734,30,P.green,safe);
  g.tex('\\exp(-100) \\approx 3.8 \\times 10^{-44}',820,722,29,'formula',{color:P.lightCyan,a:cue(b,'expSafe'),align:'left'});
  g.tex('\\sum \\approx 1',1410,722,32,'formula',{color:P.gold,a:cue(b,'sum'),align:'left'});
  label(g,'p ≈ ['+roundedProb+']',820,802,48,P.green,cue(b,'divide'));
};

const ops=[
  ['x.max(dim=1)[0]','MN','M','max'],['x - x_max[:, None]','MN','MN','sub'],
  ['torch.exp(x)','MN','MN','exp'],['numerator.sum(dim=1)','MN','M','sum'],
  ['numerator / denominator[:, None]','MN','MN','div'],
] as const;
export const ledger: Painter = (g,b) => {
  const account=cue(b,'account'), total=cue(b,'total'), ideal=cue(b,'ideal');
  const X=174, rx=806, wx=1262, y0=235, dy=73;
  code(g,'manual_softmax(x)',X,100,43);
  term(g,'显存搬运','HBM',X,167,25,P.lightCyan);
  term(g,'读','Reads',rx,167,28,P.lightCyan);
  term(g,'写','Writes',wx,167,28,P.gold);
  label(g,'FP32 · 4 B / element',1742,105,27,P.white,1,'right');
  ops.forEach(([src,read,write,k],i)=>{
    const y=y0+i*dy, on=cue(b,k,14), next=i<4?cue(b,ops[i+1][3],20):account;
    const a=.18+.82*on, cur=on*(1-next);
    g.line([X-22,y-14,X-22,y+14],P.gold,4,cur);
    code(g,src,X,y,26,P.white,.58+.42*on);
    // Wide slab = the MN matrix, small square = the M per-row scalars (symbolic units).
    const bar=(x:number,isMatrix:boolean,color:string,s:string)=>{
      if(isMatrix)g.data([x,y-10,144,20],color,a);
      else g.data([x,y-10,20,20],color,a);
      label(g,s,x+193,y,32,P.white,a);
    };
    bar(rx,true,P.cyan,read);bar(wx,write==='MN',P.gold,write);
    if(i===1 || i===4){
      const extra=i===4?1-account:1;
      g.data([rx+154,y-10,18,20],P.lightCyan,extra*a);
      label(g,'+ M',rx+275,y,29,P.lightCyan,extra*a);
    }
  });
  g.line([X,574,1745,574],P.white,1.4,.55,false,true);
  // L713–716 count only MN reads for the final div; counting its broadcast
  // denominator explicitly adds M reads. The O(MN) bandwidth ratio is unchanged.
  code(g,'lecture_06.py:716',X,614,25,P.white,account);
  label(g,'5MN + M',rx,614,36,P.lightCyan,account);
  label(g,'3MN + 2M',wx,614,36,P.gold,account);
  term(g,'含分母','Including denominator',X,668,26,P.white,account);
  label(g,'5MN + 2M',rx,668,30,P.lightCyan,account);
  const bx=487, w=1012;
  label(g,'≈ 8MN',X,726,42,P.coral,total);
  g.data([bx,709,w,32],P.coral,total);
  label(g,'2MN',X,797,42,P.green,ideal);
  g.data([bx,782,w/4,31],P.green,ideal);
  label(g,'MN + MN',bx+w/4+30,796,30,P.white,ideal);
  label(g,'4×',1577,762,64,P.gold,cue(b,'gain'));
  term(g,'理论上限','I/O bound',1741,829,24,P.gold,cue(b,'gain'),'right');
};
