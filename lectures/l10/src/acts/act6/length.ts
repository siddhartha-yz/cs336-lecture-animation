import {P, between, bracket, ease, math, mix, on, term, trace, type Painter} from './ink';

export const draftLength: Painter = (g,b) => {
  const x0 = 318, dx = 173, slot = dx-16, xs = Array.from({length:8},(_,i)=>x0+i*dx);
  const short = on(b,'short',35), long = between(b,'long','waste');
  const best = between(b,'compromise','four'), improved = on(b,'matches',68);
  const service = on(b,'compressed',70);
  const length = short + 7*long - 4*best;
  const edge = x0+dx*length;
  const rejected = x0+(2+improved)*dx+slot/2;
  const reject = on(b,'reject',30);
  term(g,'草稿长度','Draft length',264,132,b.intro());
  term(g,'首拒位置','First rejection',1596,132,reject*(1-service),30,'right');
  g.line([x0-14,235,xs[7]+slot+14,235],P.axis,1.6,1,false,true);
  xs.forEach((x,i) => {
    g.line([x+slot/2,227,x+slot/2,244],P.axis,1.5);
    math(g,String(i+1),x+slot/2,194,27);
    g.rect([x,301,slot,83],P.axis,1.4,.62,true);
    const occupied = Math.max(0,Math.min(slot,edge-x));
    const keep = 1-ease((x+slot/2-rejected+dx/2)/dx);
    g.data([x,301,occupied,83],P.purple,.88*ease(occupied/12)*mix(1,.18+.82*keep,reject));
    g.rect([x,496,slot,62],P.axis,1.3,mix(.65,.18,service),true);
    const score = on(b,'score',28)*(1-service);
    g.data([x,496,occupied,62],P.cyan,.86*score*ease(occupied/12)*mix(1,.18+.82*keep,reject));
    if (i>=2) {
      const crossed = ease((x+slot/2-rejected+dx/2)/dx);
      g.line([x+43,367,x+slot-43,316],P.coral,2.5,reject*crossed*ease(occupied/25)*(1-service));
    }
  });
  math(g,'p',270,342,38,1,P.purple,'right');
  math(g,'q',270,527,38,1,P.lightCyan,'right');
  g.line([rejected,272,rejected,400],P.coral,2.3,reject*(1-service),false,true,true);
  g.path([[rejected-12,270],[rejected,284],[rejected+12,270]],P.coral,3,reject*(1-service),true);
  const three = on(b,'three',25), four = on(b,'four',24);
  bracket(g,xs[2],mix(xs[2]+slot,xs[3]+slot,four),427,-12,P.gold,three);
  math(g,'3–4',xs[2]+dx*.95,461,26,four,P.gold);
  const span = Math.max(x0+1,edge-16);
  bracket(g,x0,span,620,-12,P.lightCyan,short*(1-ease(service*2)));
  math(g,'K', (x0+span)/2,667,33,short*(1-ease(service*2)),P.lightCyan);
  g.line([x0,588,xs[7]+slot,588],P.axis,1.4,1-service,false,true);
  for(const x of xs.slice(0,2)) {
    trace(g,[[x+slot/2,485],[x+slot/2,395]],between(b,'distill','compressed'),
      P.lightCyan,on(b,'distill')*(1-service),2,5);
  }

  // Keep the same compressed weights at the branch point. The upper outlet
  // serves the model directly; the other places it before its teacher.
  const origin = 660, fork = 987;
  for(let i=0;i<4;i++) g.data([origin+i*29,658-7*i,20,45+7*i],P.purple,.87*ease(2*service-1));
  const direct = between(b,'own','served'), draft = between(b,'falls','teacher');
  const up:[number,number][] = [[796,683],[fork,683],[fork,613],[1220,613]];
  const down:[number,number][] = [[fork,683],[fork,757],[1220,757]];
  g.path(up,P.purple,2,service*.70,true);
  g.path(down,P.cyan,2,service*.70,true);
  trace(g,up,direct,P.gold,service,3,7);
  trace(g,down,draft,P.lightCyan,service,3,7);
  term(g,'服务','Serve',1254,613,on(b,'served'),32);
  term(g,'草稿','Draft',1254,757,on(b,'falls'),32);
  g.line([1484,757,1534,757],P.cyan,2,on(b,'help'),true);
  g.glass([1552,716,103,82],P.cyan,on(b,'help'));
  math(g,'q',1604,757,38,on(b,'help'));
};
