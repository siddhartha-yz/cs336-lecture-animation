import {P, Stage, type Scene, type Pt, beat, between, text, term, bar, bracket, vector,
  trace, node, cross, circle, causalTiles, clamp, ease, mix} from './ink';

const evidenceColors=[P.cyan,P.purple,P.orange];
// Twenty-four candidate facts in reading order. The query arrives only at
// the end; a finite four-register example cannot replay every earlier write.
const factX=(i:number)=>233+i*35.5;
const factY=(i:number)=>[579,549,602,564,588,539][i%6];
const factColor=(i:number)=>evidenceColors[(i+Math.floor(i/4))%3];
function register(g:Stage,x:number,y:number) {
  bracket(g,x-10,y-10,254,95,1,P.lightCyan);
  for(let j=0;j<4;j++)g.rect([x+j*61,y,52,75],P.lightCyan,1.4,.42,true);
}
export const retrieval:Scene=(g,b)=>{
  const needle=beat(b,'needle',44),hit=beat(b,'hit',55),lower=beat(b,'document',55);
  const facts=between(b,'document','facts'),ask=beat(b,'ask',69);
  const missed=beat(b,'capacity',85),fail=beat(b,'fail',55);
  term(g,'单键检索','Single-Key Needle',216,145,39);
  term(g,'多跳问答','Multi-Hop Document QA',216,486,39,.45+.55*lower,'left',P.white,1);
  const rx=1194,y=269;
  for(let i=0;i<24;i++) {
    const x=factX(i),w=15+(i*7%16);
    g.line([x,y-8,x,y+8+(i%3)*5],P.axis,2,.9);
    g.line([x,y+29,x+w,y+29],P.axis,2,.7);
  }
  g.line([225,y+2,1073,y+2],P.axis,1.3,.82,false,true);
  const target=7,tx=factX(target);
  g.dot(tx,y,13,P.gold,needle,true);g.tex('k_x',tx,y-48,34,'formula',{color:P.gold,a:needle});
  register(g,rx,237);
  const pts:Pt[]=[[tx,y],[tx,342],[1138,342],[1138,275],[rx+25,275]];
  trace(g,pts,hit,P.gold,3,hit,6);
  bar(g,rx+5,242,42,65,P.gold,hit);
  vector(g,1455,275,77,0,P.green,hit,3);
  text(g,'x = 2',1623,276,37,P.green,hit,'center','sample');
  term(g,'定长状态','Fixed State',1321,157,28,1,'center',P.lightCyan);
  // The upper task keeps one association, not one token in the entire document.
  g.tex('q = k_x',1622,223,29,'formula',{color:P.white,a:hit});
  const dy=579;
  g.line([225,dy,1073,dy],P.axis,1.6,.8,false,true);
  const read=clamp(.01+.99*facts)*24;
  for(let i=0;i<24;i++){
    const x=factX(i),fy=factY(i),u=ease((read-i)/1.1);
    g.line([x,dy,x,fy],P.axis,1.5,.35+.65*u);
    g.dot(x,fy,6.4+i%3,factColor(i),.12+.88*u,true);
  }
  const cursor=232+35.5*Math.min(23,read);
  g.line([cursor,dy-58,cursor,dy+45],P.gold,2,lower*(1-ask)*.8,false,true);
  register(g,rx,552);
  // Each new candidate overwrites one register; its colour always matches its source dot.
  for(let j=0;j<4;j++){
    const hi=Math.min(23,Math.floor(read)-1),idx=hi-((hi-j+4)%4);
    if(idx>=0)node(g,rx+1+j*61,553,50,73,String(idx+1),factColor(idx),lower,29);
  }
  text(g,'q ?',1633,579,47,P.gold,ask);
  const probes=[2,8,15,22]; // A cross-section of the question's many requested facts.
  for(let j=0;j<probes.length;j++){
    const i=probes[j],x=factX(i),fy=factY(i),track=689+25*j;
    const a=ask*(j===3?1:1-.68*missed);
    const gap=60*missed;
    const path:Pt[]=[[x,fy+13],[x,track],[1110,track]];
    trace(g,path,ask,factColor(i),2,a);
    if(j!==3){
      g.line([1110+gap,track,1205,track],factColor(i),2.5,a);
      cross(g,1136,track,6,P.coral,missed);
    }else{
      const slotX=rx+(i%4)*61+26;
      trace(g,[[1110,track],[slotX,track],[slotX,641]],ask,P.green,3,a);
    }
    text(g,String(i+1),x,Math.min(fy,dy)-27,22,P.white,ask);
  }
  trace(g,[[1455,589],[1515,589],[1547,589]],ask,P.gold,2,ask,4);
  term(g,'评测盲区','Eval Blind Spot',1595,723,29,fail,'center',P.coral);
};

export const bound:Scene=(g,b)=>{
  const solved=beat(b,'parallel',50),finite=beat(b,'finite'),long=between(b,'stream','loss');
  const lost=beat(b,'loss',65),proof=beat(b,'bound',65),trade=between(b,'trade','recall');
  const seq=1-.84*solved;
  term(g,'串行训练','Sequential Training',218,137,36,seq,'left',P.white,1);
  g.line([213,139,g.bilingual?725:520,135],P.green,2.8,solved,false,true);
  const x=223,w=48,gap=7;
  const bits=[1,0,1,1,0,0,1,0,1,0,1];
  const n=3+between(b,'finite','parallel')*3+long*5, count=Math.round(n);
  term(g,'等概率位串','Uniform N-bit Histories',x,276,33,.65+.35*finite);
  for(let r=0;r<2;r++){
    const y=333+r*110,ra=r===0?1:lost;
    for(let j=0;j<bits.length;j++){
      const a=ease(n-j)*ra,val=r===0||j!==0?bits[j]:0;
      if(a<=0)continue;
      const ink=j===0&&r===1?P.coral:j>=count-3?P.gold:P.cyan;
      node(g,x+j*(w+gap),y,w,61,String(val),ink,a,33);
    }
  }
  // A concrete collision for a three-bit suffix register: two histories,
  // different first bit, same last three. The counting bound applies to ANY B-bit register.
  const bx=685,by=648;
  const foot=bits.slice(count-3,count);
  bracket(g,bx-12,by-13,190,88,1,P.gold);
  for(let i=0;i<3;i++)node(g,bx+58*i,by,48,61,String(foot[i]),P.gold,.58+.42*lost,34);
  text(g,'B = 3 bits',bx+76,by+116,32,P.gold,.55+.45*finite);
  const rail=861;
  trace(g,[[833,363],[rail+48,363],[rail+48,552],[bx+83,552],[bx+83,by-22]],long,P.lightCyan,2.8,long);
  trace(g,[[833,473],[rail,473],[rail,552],[bx+83,552]],lost,P.coral,3,lost,5);
  if(n>3 && n<11){
    // A discarded bit leaves the fixed-width register on each shift.
    const t=(n-3)%1, alpha=clamp(t*7)*clamp((1-t)*6);
    const old=bits[Math.floor(n)-3],sx=bx+190+57*t,sy=by+31+105*t*t;
    text(g,String(old),sx,sy,29,P.coral,alpha);
  }
  term(g,'同一状态','Same State',429,675,32,proof,'center',P.coral);
  g.tex('2^N > 2^B',429,756,42,'formula',{color:P.white,a:proof});

  const gx=1148,gy=696,gw=512,gh=345;
  const chart=beat(b,'limit',62);
  if(chart<1){
    const a=1-chart, cursor=5*between(b,'rnn','parallel');
    g.tex('h_1 \\to h_2 \\to \\dots \\to h_t',gx+gw/2,234,38,'formula',{color:P.white,a:a*(1-.8*solved)});
    for(let i=0;i<6;i++){
      const u=clamp(1-Math.abs(cursor-i));
      g.glass([gx+84*i,303,66,57],P.coral,(.18+.82*u)*a*(1-.8*solved));
      if(i<5)g.line([gx+84*i+68,332,gx+84*(i+1)-3,332],P.coral,2,a);
    }
    causalTiles(g,gx+125,415,219,4,solved,a);
    term(g,'分块训练','Chunk Parallel',gx+gw/2,705,34,a*solved,'center',P.green,solved);
  }
  if(chart<=0)return;
  const chartStart=g.items.length;
  term(g,'精确召回','Exact Recall',gx-10,206,38,1,'left',P.white);
  // For uniformly distributed N-bit histories there are no more than 2^B
  // distinct exact reconstructions; x counts how many input bits exceed the budget.
  g.tex('P \\le \\min(1,\\, 2^{B-N})',gx+gw/2,282,38,'formula',{color:P.gold,a:proof});
  vector(g,gx,gy,gw+23,0,P.white,.80,2);
  vector(g,gx,gy,0,-gh-9,P.white,.80,2);
  const one=gx+97,unit=93;
  for(let i=0;i<=4;i++){
    const x=one+i*unit;
    g.line([x,gy,x,gy+8],P.white,1.8,.77);
    text(g,String(i),x,gy+28,24,P.white,.6+.4*proof);
  }
  text(g,'N − B  (bits)',gx+gw/2,gy+80,32,P.white);
  for(const [v,label] of [[1,'1'],[.5,'½']] as const){
    const y=gy-gh*v;
    g.line([gx-6,y,gx+gw,y],P.axis,1.1,.55,false,false,true);
    text(g,label,gx-21,y,27,P.white,1,'right');
  }
  const pts:Pt[]=Array.from({length:70},(_,i)=>{
    const d=i/69*gw,excess=(d-97)/unit;
    return [gx+d,gy-gh*Math.min(1,2**(-excess))];
  });
  const reveal=.09+.55*proof+.36*trade;
  trace(g,pts,reveal,P.gold,4.8,.18+.82*proof,proof*7);
  for(let i=chartStart;i<g.items.length;i++)g.items[i].a*=chart;
};

function history(g:Stage,dx:number,a:number,select:number) {
  const x=294+dx,y=455,cw=104,gap=5;
  const tokens=['x','=','1','def','f','(','x',')',':','x','=','2'];
  term(g,'全量键值','Full KV Cache',x,202,49,a,'left',P.white,a);
  text(g,'K',x-63,y+33,39,P.cyan,a);
  text(g,'V',x-63,y+119,39,P.lightCyan,a);
  const active=[0,6,9,11];
  // The timeline fans out into every resident key/value column before the query.
  const chronology=a*(1-select);
  vector(g,x,302,12*cw+11*gap,0,P.lightCyan,chronology,2);
  text(g,'t',x-30,302,28,P.lightCyan,chronology);
  for(let i=0;i<tokens.length;i++){
    const bx=x+i*(cw+gap);
    g.dot(bx+cw/2,302,5,P.cyan,chronology,true);
    g.line([bx+cw/2,314,bx+cw/2,y-83],P.lightCyan,1.5,.65*chronology,true,true);
    text(g,tokens[i],bx+cw/2,y-47,33,P.white,a,'center','sample');
    g.glass([bx,y,cw,65],P.cyan,a); g.glass([bx,y+84,cw,65],P.lightCyan,a);
    // Per-token features stay resident, even in the columns the indexer skips.
    for(let j=0;j<4;j++){
      const v=.26+.71*((i*11+j*7+1)%17)/16;
      bar(g,bx+14+j*21,y+51-v*37,13,v*37,P.cyan,a);
      const u=.22+.72*((i*5+j*3+1)%13)/12;
      bar(g,bx+14+j*21,y+135-u*36,13,u*36,P.lightCyan,a);
    }
    if(active.includes(i))g.rect([bx-1,y-3,cw+2,156],P.gold,3,select*a,true);
  }
  const px=x+9.4*(cw+gap);
  const bolt:Pt[]=[[px+19,235],[px-23,298],[px+1,298],[px-18,342],[px+37,274],[px+9,274],[px+19,235]];
  trace(g,bolt,select,P.gold,5,a);
  for(const i of active){
    const tx=x+i*(cw+gap)+cw/2;
    trace(g,[[px-17,343],[tx,368],[tx,388]],select,P.gold,2.4,a);
  }
  term(g,'稀疏选通','Sparse top-K',px+43,261,31,select*a,'left',P.gold,select);
  g.path([[x,639],[x,665],[x+12*cw+11*gap,665],[x+12*cw+11*gap,639]],P.cyan,2,a,true);
  text(g,'N',x+650,711,37,P.cyan,a);
}
export const converge:Scene=(g,b)=>{
  const a1=beat(b,'assoc',49),a2=beat(b,'ssm',48),a3=beat(b,'ttt',49),merge=beat(b,'converge',72);
  const gate=beat(b,'input',51),door=between(b,'door','cache'),kv=beat(b,'cache',66);
  const pan=-146*door,a=1-door;
  if(a>0){
    term(g,'殊途同归','Convergent Evolution',218+pan,138,42,a,'left',P.white,a);
    const entries=[
      ['Q(K^\\top V)','Associativity',P.gold,a1],
      ['\\frac{ds}{dt} = As + Bx','Continuous SSM',P.cyan,a2],
      ['S - \\beta \\nabla_S \\mathcal{L}','Meta-Learning / TTT',P.magenta,a3],
    ] as const;
    for(let i=0;i<entries.length;i++){
      const [form,name,col,seen]=entries[i],y=264+i*197,ink=.32+.68*seen;
      g.tex(form,249+pan,y,38,'formula',{color:col,a:a*ink,align:'left'});
      text(g,name,249+pan,y+60,29,P.white,a*ink,'left','anchor');
      const pts:Pt[]=[[602+pan,y+22],[702+pan,y+22],[914+pan,477],[1027+pan,477]];
      g.path(pts,col,2,.22*a,true);trace(g,pts,seen*(.32+.68*merge),col,3.8,a,5);
    }
    const x=1107+pan,y=477;
    circle(g,x,y,44,P.green,a,3);g.tex('\\gamma_t',x,y,38,'formula',{color:P.green,a});
    vector(g,x+50,y,114,0,P.green,a,3);
    bracket(g,x+180,364,318,225,a,P.lightCyan);
    for(let i=0;i<3;i++)for(let j=0;j<6;j++){
      const h=18+27*((i*5+j*3)%10)/9;
      bar(g,x+197+j*47,423+i*68-h,34,h,i===1?P.cyan:P.green,a*(.48+.48*merge));
    }
    g.glass([x+97,644,113,65],P.magenta,a);
    g.tex('\\beta_t',x+97+56.5,644+32.5,36,'formula',{color:P.white,a});
    vector(g,x+152,635,0,-135,P.magenta,a*(.3+.7*gate),3);
    g.tex('x_t',x+152,755,37,'formula',{color:P.gold,a:a*gate});
    vector(g,x+152,728,0,-17,P.gold,gate*a,2.4);
    trace(g,[[x+118,755],[x,755],[x,528]],gate,P.gold,2.4,gate*a,4);
    term(g,'输入门控','Input-Only Gates',1338+pan,254,32,a*gate,'center',P.gold);
  }
  if(door>0){
    const opening=door*(1-kv),half=23+680*door;
    for(const sign of [-1,1]){
      const x=960+sign*half;
      g.path([[x-sign*67,240],[x,240],[x,735],[x-sign*67,735]],P.gold,4,opening,true);
    }
  }
  if(kv>0)history(g,104*(1-kv),kv,beat(b,'index',51));
};
