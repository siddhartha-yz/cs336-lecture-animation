import {type Painter, type Point, P, cue, mix, label, term, code, span, travel, cross, check} from './ink';

const N=3000, BLOCK=4096, PAD=BLOCK-N;
const left=190, width=1540, split=left+width*N/BLOCK;

// Keep the exact masked boundary even where it falls inside a display bin.
function vector(g: Parameters<Painter>[0], y: number, h: number, filled: number, a=1) {
  const bin=128;
  for(let lo=0;lo<BLOCK;lo+=bin) {
    const hi=Math.min(BLOCK,lo+bin), xm=(c:number)=>left+width*c/BLOCK;
    if(lo<N)g.data([xm(lo),y,xm(Math.min(hi,N))-xm(lo)-1,h],P.blue,a);
    if(hi>N){
      const l=xm(Math.max(lo,N)), w=xm(hi)-l-1;
      g.rect([l,y,w,h],P.orange,1.35,a*(1-filled*.65),true,true);
      g.data([l,y,w,h],P.orange,a*filled);
    }
  }
}
function funnel(g: Parameters<Painter>[0], x: number, y: number, a: number, t: number) {
  for(let j=-2;j<=2;j++){
    const from=x+76*j;
    const pts:Point[]=[[from,y],[from,y+17],[x,y+79],[x,y+95]];
    g.path(pts,P.lightCyan,2,a*.82,true);
    g.dot(from,y,4.5,P.lightCyan,a,true);
    travel(g,pts,t,P.gold,a,5);
  }
}
export const maskQuestion: Painter = (g,b) => {
  const cols=cue(b,'cols'), block=cue(b,'block'), pad=cue(b,'padding'), bad=cue(b,'zero'), ask=cue(b,'ask');
  code(g,'tl.load(x_ptrs, mask=col_offsets < num_cols, other=…)',left,114,36);
  span(g,left,left+width,232,12,P.white,.65+.35*block);
  code(g,'BLOCK_SIZE = 4096',left+width,180,29,P.gold,block,'right');
  vector(g,273,72,bad*.88);
  const scan=cue(b,'load',420);
  if (scan>0 && scan<1){
    const x=mix(left+2,left+width-2,scan);
    g.line([x,256,x,356],P.gold,3,Math.sin(Math.PI*scan),false,true);
  }
  span(g,left,split,374,-11,P.lightCyan,1);
  span(g,split+3,left+width,374,-11,P.orange,1);
  term(g,'有效列','Valid logits',left,180,29,P.lightCyan);
  label(g,'N = 3,000',left+342,179,35,P.white,cols);
  label(g,'4,096 − 3,000 = 1,096', (split+left+width)/2,416,30,P.orange,pad,'center');
  code(g,'x[j] = -5.0',left,427,38,P.lightCyan,cue(b,'minus'));
  code(g,'other = 0.0 ?',left+width,475,34,P.orange,bad,'right');
  label(g,'0 ≤ j < N',left+373,428,30,P.white,cols);

  const a=.44+.56*ask;
  [611,1286].forEach((x,i)=>{
    funnel(g,x,539,a,cue(b,i?'sum':'max',29));
    code(g,i?'tl.sum':'tl.max',x,491,25,P.lightCyan,a,'center');
    label(g,i?'Σ exp(x − m)':'m = max(x)',x,689,47,P.white,a,'center');
    label(g,'?',x,763,58,P.coral,ask,'center');
  });
  // story.ts owns the shared ring and freezes this pose at the end of speech.
};

export const maskAnswer: Painter = (g,b) => {
  const lift=cue(b,'pollute',47), y=mix(273,204,lift), h=mix(72,48,lift);
  const answer=cue(b,'answer',26), wrong=cue(b,'ghost',34), zero=cue(b,'zero',18);
  term(g,'掩码','Masked lanes',left,107,32,P.white);
  vector(g,y,h,1);
  label(g,'3,000 × (−5.0)',left+21,y-42,30,P.lightCyan,1);
  label(g,'1,096 × other',left+width-12,y-42,30,P.orange,1,'right');
  const barX=691, barW=1002, dy=70*(1-lift);
  code(g,'other = 0.0',left,350+dy,35,P.orange);
  label(g,'max(−5, 0) = 0',barX,350+dy,39,P.white,cue(b,'badMax'));
  label(g,'exp(0) = 1',1295,350+dy,39,P.coral,cue(b,'expOne'));
  cross(g,1708,350+dy,cue(b,'den'));
  term(g,'分母','Σ exp',left,443+dy,35,P.white);
  g.rect([barX,422+dy,barW,39],P.white,1,.26,true);
  // Normalized areas show actual shares of the denominator, not raw lane counts.
  const real=N*Math.exp(-5), frac=real/(real+PAD);
  g.data([barX,422+dy,barW*frac,39],P.blue,wrong);
  g.data([barX+barW*frac,422+dy,barW*(1-frac),39],P.coral,wrong);
  label(g,'3,000 × exp(−5)  +  1,096 × 1',barX,508+dy,33,P.white,wrong);

  term(g,'中性填充','Neutral padding',left,560,27,P.green,answer);
  code(g,"other = float('-inf')",left,620,32,P.gold,answer);
  label(g,'max(−5, −∞) = −5',barX,620,36,P.green,cue(b,'goodMax'));
  label(g,'exp(−∞) = 0',1295,620,37,P.green,cue(b,'goodExp'));
  check(g,1708,620,zero);
  term(g,'分母','Σ exp',left,715,35,P.white,.22+.78*answer);
  g.rect([barX,695,barW,39],P.white,1,.22,true,true);
  g.data([barX,695,barW,39],P.blue,zero);
  label(g,'3,000 × 1  +  1,096 × 0  =  3,000',barX,785,34,P.white,zero);
};
