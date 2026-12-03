import {P, at, between, clamp, ease, exchange, math, mix, packet, term,
  type Bounds, type Painter, type Point, type Stage} from './ink';

const head = 3, S = 7, T = 3;
// Coordinate vectors make the dot product and the sum over V inspectable. The second
// request rotates its own basis. The three illustrated queries occupy the last T positions.
function query(r: number, k: number, b: number) {return (r+b)%head===k ? 1 : 0;}
function key(c: number, k: number, b: number) {return (c+2*b)%head===k ? 1 : 0;}
function value(c: number, k: number, b: number) {return (2*c+b)%head===k ? 1 : 0;}
function attentionRow(r: number, b: number) {
  const scores=Array.from({length:S},(_,c) => {
    let sum=0;
    for(let k=0;k<head;k++) sum+=query(r,k,b)*key(c,k,b);
    return sum;
  });
  const exp=scores.map((score,c)=>c<=S-T+r?Math.exp(score/Math.sqrt(head)):0);
  const total=exp.reduce((a,v)=>a+v,0);
  const p=exp.map(v=>v/total);
  const y=Array.from({length:head},(_,k)=>p.reduce((sum,w,c)=>sum+w*value(c,k,b),0));
  return {scores,p,y};
}
const samples=[0,1].map(b=>Array.from({length:T},(_,r)=>attentionRow(r,b)));

function component(g: Stage, [x,y,w,h]: Bounds, n: number, color: string, a: number) {
  g.rect([x,y,w,h],color,1.25,.32*a,true);
  if(n>0) g.data([x,y+h*(1-n),w,h*n],color,.87*a);
}

export const dotProducts: Painter = (g,b) => {
  const qOn=at(b,'query',36), kOn=at(b,'keys',42), vOn=at(b,'values',42);
  const sweep=between(b,'pair','pairs'), norm=at(b,'norm',70);
  const weigh=between(b,'weight','output'), next=between(b,'ordinary','multihead');
  const [qName,vName]=exchange(norm);
  term(g,'查询与键','Query–key',240,109,qName);
  term(g,'加权值','Weighted values',240,109,vName);
  const [seq1,seq2]=exchange(next);
  math(g,'b = 1',1652,110,34,P.lightCyan,seq1,'right');
  math(g,'b = 2',1652,110,34,P.purple,seq2,'right');

  const ox=510, sy=378, dx=65, dy=80;
  math(g,'Q',340,321,43,P.gold);
  math(g,'Kᵀ',734,174,43,P.lightCyan);
  math(g,'V',1172,174,43,P.lightCyan);
  math(g,'Y',1527,321,43,P.green);
  const reqColor=[P.cyan,P.purple];
  for(let r=0;r<T;r++) {
    for(let k=0;k<head;k++) {
      const x=263+52*k,y=sy+r*dy;
      const q=mix(query(r,k,0),query(r,k,1),next);
      component(g,[x,y,43,49],q,P.gold,.22+.78*qOn);
    }
    g.line([424,sy+r*dy+24,482,sy+r*dy+24],P.gold,1.5,.65,false,true);
  }
  for(let c=0;c<S;c++) {
    for(let k=0;k<head;k++) {
      const data:Bounds=[ox+c*dx,223+k*34,54,27];
      const vBox:Bounds=[1093+k*56,235+c*53,46,37];
      for(let n=0;n<2;n++) {
        const visible=n?next:1-next;
        component(g,data,key(c,k,n),reqColor[n],visible*(.22+.78*kOn));
        component(g,vBox,value(c,k,n),reqColor[n],visible*(.20+.80*vOn));
      }
    }
    g.line([ox+c*dx+27,327,ox+c*dx+27,362],P.lightCyan,1.4,.55,false,true);
  }
  // The gold dot takes a continuous serpentine path through the products it has just formed.
  // Resolve one scalar score along its head coordinates before normalizing the score row.
  const headScan=between(b,'pair','scores')*(head-1);
  const inspect=at(b,'pair',25)*(1-at(b,'scores',32));
  for(let k=0;k<head;k++) {
    const a=(1-clamp(Math.abs(headScan-k)))*inspect;
    g.rect([260+52*k,sy+2*dy-3,49,55],P.gold,2.5,a,true);
    g.rect([ox+2*dx-3,220+k*34,60,33],P.gold,2.5,a,true);
  }
  const walk: Point[]=[];
  for(let r=0;r<T;r++) for(let i=0;i<S;i++) {
    const c=r%2?S-1-i:i, x=ox+c*dx, y=sy+r*dy;
    const ord=r*S+i, visible=ease(sweep*(S*T)-ord);
    const ok=c<=S-T+r;
    const score=mix(samples[0][r].scores[c],samples[1][r].scores[c],next);
    const probability=mix(samples[0][r].p[c],samples[1][r].p[c],next);
    g.rect([x,y,54,49],P.lightCyan,1.4,ok?.44:.18,true,!ok);
    if(ok) {
      const fill=mix(score,probability,norm);
      g.data([x,y+49*(1-fill),54,49*fill],P.lightCyan,.88*visible*(fill>0?1:0));
    }
    walk.push([x+27,y+24]);
  }
  packet(g,walk,sweep,P.gold,1,8);
  // The same weights partition a unit interval exactly, then multiply their own V rows.
  let start=ox;
  const perRow=samples[0][T-1].p.map((v,c)=>mix(v,samples[1][T-1].p[c],next));
  for(let c=0;c<S;c++) {
    const w=perRow[c]*(dx*S-11), reach=ease(weigh*S-c);
    g.data([start,654,Math.max(.1,w-3),29],c%2?P.lightCyan:P.cyan,.86*norm);
    const vy=235+c*53+19;
    packet(g,[[1260,vy],[1320,vy],[1396,562],[1432,562]],reach,P.green,1,5);
    start+=w;
  }
  math(g,'Σ p = 1',730,732,35,P.lightCyan,norm);
  for(let r=0;r<T;r++) for(let k=0;k<head;k++) {
    let sum=0;
    for(let c=0;c<S;c++) {
      const take=ease(weigh*S-c);
      sum+=take*mix(samples[0][r].p[c]*value(c,k,0),samples[1][r].p[c]*value(c,k,1),next);
    }
    component(g,[1453+k*57,sy+r*dy,48,49],sum,P.green,.20+.80*at(b,'output',34));
  }
  const [before,after]=exchange(norm);
  math(g,'q · k = Σ qₕ kₕ',1373,700,47,P.white,before);
  math(g,'Y = P V',1400,700,51,P.white,after);
  math(g,'D = N H',1410,779,38,P.gold,at(b,'combined',46));
};

const ports = [
  {name:'Q',count:'2BTD',color:P.gold,query:true},
  {name:'Y',count:'2BTD',color:P.green,query:true},
  {name:'K',count:'2BSD',color:P.cyan,query:false},
  {name:'V',count:'2BSD',color:P.lightCyan,query:false},
] as const;

// At the cut from the paper to the algebra these are literally the same four ports.
export function memoryPorts(g: Stage, compact: number, tOverS: number, levels: readonly number[],
    a=1, labels=1, paired=0) {
  // Drop the ports below the S/T plane before sliding them left along their own lane.
  const drop=ease(compact/.45), slide=ease((compact-.46)/.54);
  const x=mix(1220,360,slide),y=mix(254,565,drop);
  const step=mix(117,51,drop), max=mix(425,431,compact), h=mix(23,14,drop);
  const individual=1-ease(paired/.24), joined=ease((paired-.75)/.25);
  ports.forEach((port,i)=>{
    const w=max*(port.query?tOverS:1)*(1-.5*paired), v=levels[i]*a;
    const offset=i%2, start=x+offset*(w+4)*paired;
    const yy=y+(i+(.5-offset)*paired)*step;
    math(g,port.name,x-31,yy+h/2,29,P.white,v*individual,'right');
    g.data([start,yy,w,h],port.color,.86*v);
    const from=i===1?start:start+w, to=i===1?start+w:start;
    g.line([from,yy+h+10,to,yy+h+10],port.color,1.6,v,true,true);
    math(g,port.count,start+w+27,yy+h/2,26,port.color,v*labels*individual,'left');
    if(offset) {
      const groupY=y+(i-.5)*step+h/2;
      math(g,port.query?'Q + Y':'K + V',x-31,groupY,26,P.white,v*joined,'right');
      math(g,port.query?'4BTD':'4BSD',x+2*w+34,groupY,30,port.color,v*joined,'left');
    }
  });
}
export function lengthPlane(g: Stage, tOverS: number, a=1, w=350, labels=1) {
  const x=381, base=477, h=w*tOverS;
  g.line([x-13,base+12,x+w+56,base+12],P.axis,1.6,a,true,true);
  g.line([x-13,base+12,x-13,base-w-30],P.axis,1.6,a,true,true);
  for(let r=0;r<8;r++) for(let c=0;c<8;c++) {
    const unit=w/8, covered=clamp(h/unit-r);
    if(covered>0) {
      const bar=unit*covered;
      g.data([x+c*unit,base-r*unit-bar,unit-3,Math.max(.1,bar-3)],P.cyan,.8*a);
    }
  }
  math(g,'T',x-55,base-w-25,33,P.gold,a*labels);
  math(g,'S',x+w+66,base+47,33,P.lightCyan,a*labels);
}
