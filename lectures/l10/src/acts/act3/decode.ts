import {lengthPlane} from './attention';
import {P, at, between, block, clamp, ease, exchange, fraction, grid, hBracket, math, mix,
  packet, term, vBracket, wire, type Painter, type Point, type Stage} from './ink';

const suffix=['₁','₂','₃'];
const owners=[P.cyan,P.purple,P.green];

function cache(g:Stage,x:number,y:number,width:number,i:number,a:number,scan=0) {
  const cell=width/8, c=owners[i], end=x+width;
  for(let lane=0;lane<2;lane++) {
    const yy=y+lane*40;
    math(g,(lane?'V':'K')+suffix[i],x-27,yy+9,26,P.white,a,'right');
    for(let k=0;k<8;k++) {
      g.data([x+k*cell,yy,cell-4,17],c,.84*a);
      if(lane) g.line([x+k*cell+7,yy+12,x+(k+1)*cell-9,yy+5],P.bg,1.6,.7*a);
    }
  }
  g.path([[end+4,y+8],[end+14,y+8],[end+14,y+48],[end+4,y+48]],c,1.7,a,true);
  g.line([end+19,y+28,end+40,y+28],P.gold,1.8,a,true,true);
  block(g,[end+50,y-3,78,62],'q'+suffix[i],P.gold,a,28);
  packet(g,[[x,y+69],[end-3,y+69],[end+17,y+69],[end+17,y+48]],scan,P.gold,a,5);
}

const ox=315, base=667, scaleX=41, scaleY=366;
const curvePoint=(s:number):Point=>[ox+s*scaleX,base-(s/(s+1))*scaleY];
function curve(g:Stage,end:number,a:number,st:number) {
  const path:Point[]=Array.from({length:81},(_,i)=>curvePoint(i*end/80));
  g.path(path,P.lightCyan,st,a,true);
}

export const moreUsers:Painter=(g,b)=>{
  const shrink=at(b,'one',63), graph=between(b,'query','divided');
  const [old,newScale]=exchange(graph);
  lengthPlane(g,mix(1,1/8,shrink),old);
  const [intensityName,crowdName]=exchange(at(b,'crowd',35));
  term(g,'注意力强度','Attention intensity',1060,113,intensityName);
  term(g,'并发数','Concurrency',1060,113,crowdName);
  g.line([ox,base,ox+17.4*scaleX,base],P.axis,1.8,newScale,true,true);
  g.line([ox,base,ox,base-scaleY-65],P.axis,1.8,newScale,true,true);
  math(g,'FLOP/byte',ox,187,29,P.white,newScale);
  math(g,'S',ox+17.4*scaleX,base+44,35,P.lightCyan,newScale);
  math(g,'0',ox-41,base+8,28,P.white,newScale);
  math(g,'1',ox-41,base-scaleY,29,P.gold,newScale);
  g.line([ox,base-scaleY,ox+17*scaleX,base-scaleY],P.gold,1.7,newScale,false,true,true);
  const s=1+3*between(b,'history','plusOne')+12*between(b,'long','nearOne');
  curve(g,16,.18*newScale,2.1);
  curve(g,s,.98*newScale,3.8);
  const [x,y]=curvePoint(s);
  g.line([x,base,x,y+8],P.cyan,1.4,.72*newScale,false,true,true);
  g.dot(x,y,8,P.gold,newScale,true);
  // The horizontal cache ruler survives the change of vertical unit from T to FLOP/byte.
  for(let j=0;j<16;j++) {
    const active=clamp(s-j);
    g.data([ox+j*scaleX,747,scaleX-4,20],P.cyan,.18+.69*active);
  }

  const [general,special]=exchange(at(b,'divided',14));
  fraction(g,1434,266,272,'ST','S + T',general,42);
  fraction(g,1434,266,272,'S','S + 1',special,42);
  math(g,'T = 1',1154,266,35,P.gold,at(b,'one',16));
  cache(g,1221,429,265,0,1,between(b,'history','below'));
  const another=at(b,'arrives',75);
  cache(g,1221,565,265,1,another,between(b,'pack','step'));
  const ask=at(b,'why',33);
  math(g,'I(B) =',1391,737,42,P.white,ask,'right');
  g.rect([1426,699,124,76],P.gold,1.8,ask,true,true);
};

export const privateHistories:Painter=(g,b)=>{
  const place=between(b,'feedforward','users'), extra=at(b,'extra',58);
  const second=at(b,'another',67), third=between(b,'both','together');
  const [weights,privateKV]=exchange(at(b,'attention',36));
  term(g,'共享权重','Shared weights',242,110,weights);
  term(g,'私有历史','Private history',242,110,privateKV);
  // The two cached requests from the question keep their identity and travel together.
  const x=mix(1221,362,place), w=mix(265,347,place);
  cache(g,x,mix(429,474,place),w,0,1,between(b,'own','stranger'));
  cache(g,x,mix(565,597,place),w,1,mix(1,.18+.82*second,place),between(b,'kvHistory','values'));
  cache(g,x,720,w,2,third,between(b,'together','cancel'));

  const shares=[1,extra,third], stem=426, weightsOn=.55+.45*place;
  for(let i=0;i<3;i++) {
    const y=203+74*i,a=weightsOn*(.18+.82*shares[i]);
    block(g,[288,y-27,96,54],'x'+suffix[i],owners[i],a,27);
    const path:Point[]=[[399,y],[stem+56*i,y],[646,279],[710,279]];
    wire(g,path,owners[i],a,i===1);
    const journey=i===0?between(b,'users','weights'):i===1?between(b,'extra','arithmetic'):between(b,'both','together');
    packet(g,path,journey,P.gold,place);
  }
  grid(g,[723,205,184,147],4,5,P.cyan,()=>.87*weightsOn);
  math(g,'W',815,162,40,P.white,weightsOn);
  g.line([925,279,1024,279],P.green,2.2,weightsOn,true,true);
  const paired=at(b,'attention',55), n=1+second+third;
  // Both material rulers count the very same active requests. Their quotient has no animation
  // in B: only its visibility changes when the narration reaches the result.
  const L=1180, unit=136;
  for(let i=0;i<2;i++) {
    const y=367+i*158, color=i?P.cyan:P.gold;
    const segment=i?unit:unit*8/9;
    math(g,i?'bytes':'FLOPs',L,y-47,33,P.white,paired,'left');
    g.line([L,y+44,L+3*unit+33,y+44],P.axis,1.5,.24+.76*paired,true,true);
    for(let j=0;j<3;j++) {
      const amount=clamp(n-j);
      g.data([L+j*segment,y,(segment-5)*amount,28],color,.86*paired*amount);
    }
  }
  const show=at(b,'together',47);
  const ratioX=mix(L,1640,8/9), ry=683;
  g.line([L,ry,1640,ry],P.axis,1.6,paired,true,true);
  g.line([ratioX,ry-13,ratioX,ry+13],P.gold,2,show,false,true);
  g.dot(ratioX,ry,7,P.gold,show,true);
  math(g,'0',L,ry+43,26,P.white,show);
  math(g,'1',1640,ry+43,26,P.white,show);
  math(g,'I = S/(S + 1)',1400,ry+80,40,P.gold,show);
  math(g,'B',L,218,36,P.purple,place,'left');
  for(let i=0;i<3;i++) g.data([L+56+i*44,209,28,17],owners[i],.86*shares[i]*place);
};

const rowNames=['MLP','Attention','MLP','Attention'];
const formulae=['≈ BS','= S/2','≈ B','= S/(S + 1)'];
const intensityColors=[P.cyan,P.green,P.purple,P.gold];
export const slowest:Painter=(g,b)=>{
  const decode=at(b,'generation',65), lone=at(b,'single',57);
  const byteScale=between(b,'time','tokens'), read=between(b,'tokens','move');
  const [mainScale,bytes]=exchange(byteScale);
  const [prefillName,decodeName]=exchange(decode);
  term(g,'预填充','Prefill',245,108,prefillName);
  term(g,'逐词生成','Decode',245,108,decodeName);
  const B=3,S=8,left=272, dx=51, y0=293,dy=104;
  hBracket(g,left,left+S*dx-6,236,P.lightCyan);
  math(g,'S',left+S*dx/2,190,36,P.lightCyan);
  for(let r=0;r<B;r++) {
    const y=y0+r*dy;
    math(g,'x'+suffix[r],left-27,y+16,26,P.white,1,'right');
    for(let c=0;c<S;c++) {
      const latest=c===S-1?1:1-decode;
      g.data([left+c*dx,y,dx-6,35],P.cyan,.18+.69*latest);
      g.rect([left+c*dx-2,y-2,dx-2,39],P.gold,2,lone*(c===S-1?1:0),true);
    }
    const p:Point[]=[[left+S*dx-10,y+58],[left,y+58]];
    g.path(p,P.lightCyan,1.5,lone,true);
    packet(g,p,between(b,'scan','history'),P.gold,lone);
  }
  math(g,'T = S',476,664,45,P.lightCyan,prefillName);
  math(g,'T = 1',476,664,45,P.gold,decodeName);
  // One linear FLOP/byte scale for all four positions. Its values follow the visible B rows
  // and S columns, retaining the approximation sign on the two feedforward positions.
  const origin=1001, unit=24.5;
  const marks=[B*S,S/2,B,S/(S+1)];
  const reveal=[at(b,'ffn',39),at(b,'attention',43),at(b,'concurrent',48),at(b,'query',46)];
  const isolate=between(b,'history','peak');
  for(let pair=0;pair<2;pair++) {
    const y=244+pair*262, alpha=mainScale*(pair?decode:.32+.68*reveal[0])*(pair?1:1-.82*isolate);
    vBracket(g,811,y,y+131,pair?P.gold:P.lightCyan,alpha);
    math(g,pair?'T = 1':'T = S',780,y+65,26,P.white,alpha,'right');
  }
  for(let i=0;i<4;i++) {
    const y=244+i*131, x=origin+marks[i]*unit;
    const focus=i===3?1:1-.82*ease(1.55*isolate-.275*i);
    const a=mainScale*reveal[i]*focus;
    const color=intensityColors[i];
    math(g,rowNames[i],origin-49,y,27,P.white,mainScale*(.18+.82*reveal[i])*focus,'right');
    g.line([origin,y,1636,y],P.axis,1.5,(i===3?1-bytes:mainScale)*.74,false,true);
    g.line([origin,y,x,y],color,5,a,false,true);
    g.dot(x,y,7.5,color,a,true);
    math(g,formulae[i],x+1,y-53,36,color,a);
  }
  math(g,'FLOP/byte',1589,743,30,P.white,mainScale);
  // Keep the final dot in place while the old unit leaves. It then travels with the KV read.
  const lastY=244+3*131, fromX=origin+marks[3]*unit;
  const bx=838, end=1636, by=lastY;
  g.line([bx,by,end,by],P.cyan,2.4,bytes,true,true);
  const tip=mix(fromX,end-25,read);
  g.dot(tip,by,8,P.gold,bytes,true);
  math(g,'bytes',end,by+64,37,P.lightCyan,bytes,'right');
  const merge=at(b,'time',80);
  for(let r=0;r<B;r++){
    const y=y0+r*dy+58;
    g.path([[left+S*dx-5,y],[724,y],[bx-17,by],[bx,by]],owners[r],1.8,merge,true,r===1);
  }
};
