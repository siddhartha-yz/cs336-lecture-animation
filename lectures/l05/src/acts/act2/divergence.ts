// One set of 32 identities through the question, its two issue masks, and ReLU.
// A black output (zero) is not a disabled execution lane.
import {P,L,R,type Scene,Stage,at,bracket,code,ease,line,mix,solid,term,text} from './ink';
const count=32;
const positive=(i:number)=>i<16;
export const fork:Scene=(g,b)=>{
  const test=at(b,'test'),a=at(b,'yes'),z=at(b,'no'),pc=at(b,'pc'),ask=at(b,'ask');
  term(g,'束内分支','Intra-warp branch',230,124,42,P.white);
  code(g,'if (x > 0)  A();  else  B();',960,220,41,P.white,.28+.72*test);
  const c=960;
  text(g,'PC',c-38,316,36,P.gold,.45+.55*pc,R);
  g.dot(c,316,8,P.gold,.60+.40*pc,true);
  line(g,c,333,c,377,P.gold,.60+.40*pc,3);
  text(g,'?',c+46,319,56,P.gold,ask);
  [a,z].forEach((p,j)=>{
    const center=j===0?585:1335,col=j===0?P.green:P.orange,lit=.23+.77*p;
    g.path([[c,377],[center,437],[center,460]],col,2.6,lit,true);
    line(g,center,459,center,476,col,lit,2.6,true);
    text(g,j===0?'A   ·   true':'B   ·   false',center,523,38,col,lit);
    const left=center-333;
    for(let i=0;i<16;i++){
      const x=left+i*42;
      solid(g,[x,584,36,74],col,lit);
      // Direction is the predicate: all positive lanes are in the left half.
      line(g,x+10,621,x+26,621,P.white,lit,1.6);
      if(j===0)line(g,x+18,612,x+18,630,P.white,lit,1.6);
    }
    bracket(g,left,left+666,684,-9,col,lit);
    code(g,j===0?'T0 … T15':'T16 … T31',center,737,30,P.white,.55+.45*p);
  });
};

const left=245,pitch=33.7, end=left+32*pitch-5;
function laneMask(g:Stage,x:number,y:number,w:number,h:number,a:number){
  g.rect([x,y,w,h],P.coral,1.3,.75*a,true);
  // Hatching is clipped geometrically inside each inactive lane.
  for(let j=0;j<2;j++){
    const yy=y+h*.25+j*h*.38;
    line(g,x+4,yy+h*.16,x+w-4,yy-h*.16,P.coral,.84*a,1.65);
  }
}
function strip(g:Stage,y:number,h:number,first:boolean,a:number,masked:number){
  for(let i=0;i<count;i++){
    const x=left+i*pitch,works=first===positive(i),col=first?P.green:P.orange;
    if(works)solid(g,[x,y,pitch-5,h],col,a);
    else{
      solid(g,[x,y,pitch-5,h],P.blue,a*mix(.42,.15,masked));
      laneMask(g,x,y,pitch-5,h,a*masked);
    }
  }
}
function indices(g:Stage,y:number,a=1){
  for(const i of [0,7,15,16,24,31]){
    // Adjacent labels 15 and 16 sit on opposite sides of the boundary.
    if(i===15||i===16)continue;
    code(g,'T'+i,left+(i+.45)*pitch,y,22,P.white,a);
  }
  code(g,'T15',left+15.7*pitch-4,y,22,P.white,a,R);
  code(g,'T16',left+16.3*pitch+4,y,22,P.white,a,L);
}
function issueTitle(g:Stage,pass:string,v:string,y:number,col:string,a:number){
  text(g,pass,left,y,37,col,a,L);
  code(g,v,end,y,26,P.white,a,R);
}
// The English answer starts by following one CPU thread. Reuse the fork,
// then replace it with a warp issue ledger only when the narrator returns to GPU.
export const cpuPick:Scene=(g,b)=>{
  const pick=at(b,'pick',66);
  term(g,'单线程','CPU thread',230,124,42,P.white);
  code(g,'if (x > 0)  A();  else  B();',960,220,41,P.white);
  text(g,'PC',922,316,36,P.gold,1,R);
  g.dot(960,316,8,P.gold,1,true);
  for(const [i,x] of [585,1335].entries()){
    const col=i===0?P.green:P.orange,a=i===0?.95:.22;
    g.path([[960,337],[960,377],[x,437],[x,581]],col,2.6,a,true);
    code(g,i===0?'A()':'B()',x,644,44,col,a);
  }
  const u=pick*3,x=u<1?960:u<2?mix(960,585,u-1):585,
    y=u<1?mix(337,377,u):u<2?mix(377,437,u-1):mix(437,581,u-2);
  g.dot(x,y,9,P.gold,1,true);
};
export const serial:Scene=(g,b)=>{
  const gpu=at(b,'gpu'),two=at(b,'serial'),first=at(b,'passA'),offB=at(b,'offB'),
    second=at(b,'passB'),offA=at(b,'offA'),twice=at(b,'twice'),half=at(b,'half',23);
  term(g,'控制发散','Control divergence',left,135,46,P.white);
  code(g,'if (x > 0) A(); else B();',left,208,29,P.white,.75,L);
  issueTitle(g,'Pass 1','A()',299,P.green,.33+.67*first);
  strip(g,339,84,true,.30+.70*first,offB);
  issueTitle(g,'Pass 2','B()',505,P.orange,.20+.80*second);
  strip(g,545,84,false,.20+.80*second,offA);
  indices(g,682,.56+.44*two);
  // Index / time are different axes: the sequence is down the page.
  line(g,192,341,192,625,P.gold,.25+.75*two,2.4,true,true);
  const py=mix(380,587,second);
  g.dot(192,py,7,P.gold,.43+.57*first,true);
  term(g,'利用率','Lane utilization',1400,297,27,P.white,.45+.55*gpu);
  const gx=1405,gy=493,gw=291;
  // After the first mask is known, report its active count rather than
  // leaving the uniform-warp 100% reference over a half-idle row.
  text(g,'100%',1390,407,87,P.lightCyan,1-at(b,'offB',15,-11),L);
  text(g,'16 / 32',1390,407,69,P.coral,at(b,'offB',20,5)*(1-at(b,'half',14,-12)),L);
  text(g,'50%',1390,407,90,P.coral,at(b,'half',16,3),L);
  g.rect([gx,gy,gw,30],P.coral,1.8,.30+.7*gpu,true);
  solid(g,[gx,gy,gw*(1-offB/2),30],offB>.5?P.coral:P.lightCyan,.36+.64*gpu);
  text(g,'(16 + 16) / 64',gx,585,32,P.white,half,L);
  text(g,'2× elapsed cycles',gx,699,31,P.coral,twice,L);
  bracket(g,left,end,748,-10,P.lightCyan,.30+.70*two);
};

export const branchless:Scene=(g,b)=>{
  const tighten=at(b,'holes',63),relu=at(b,'relu'),fix=at(b,'repair',37),
    max=at(b,'max'),mask=at(b,'mask'),all=at(b,'lanes'),one=at(b,'pass');
  const y1=mix(339,229,tighten),y2=mix(545,346,tighten),h=mix(84,48,tighten);
  const old=1-.82*fix;
  term(g,'条件分支','if / else',left,125,38,P.white,old);
  strip(g,y1,h,true,old,1);strip(g,y2,h,false,old,1);
  text(g,'A',left-35,y1+h/2,32,P.green,old,R);
  text(g,'B',left-35,y2+h/2,32,P.orange,old,R);
  text(g,'2 passes',1392,255,41,P.coral,old,L);
  code(g,'if (x > 0)',1392,333,25,P.white,old,L);
  const lower=ease((b.frame-b.row.cues.holes-34)/52);
  term(g,'无分支','Branchless ReLU',left,461,40,P.white,lower);
  code(g,'y = max(x, 0)',left,534,34,P.green,lower*(.24+.76*max),L);
  code(g,'y = x * (x > 0)',end,534,30,P.lightCyan,lower*(.24+.76*mask),R);
  // A positive and a negative half, exactly as in the question. The activity
  // band remains green even above those outputs which have become zero.
  for(let i=0;i<32;i++){
    const x=left+i*pitch,s=pitch-5;
    solid(g,[x,598,s,58],P.green,lower*(.24+.76*fix));
    const k=(i%16)+1, before=(positive(i)?1:-1)*(8+3.1*k);
    const value=before>0?before:before*(1-max);
    if(Math.abs(value)>1)solid(g,[x,Math.min(764,764-value),s,Math.abs(value)],
      positive(i)?P.lightCyan:P.orange,lower*(.33+.67*relu));
    if(!positive(i))line(g,x+2,764,x+s-2,764,P.lightCyan,lower*max,2.4);
  }
  line(g,left-1,764,end,764,P.axis,lower,1.2);
  text(g,'1 pass',1393,606,43,P.green,fix,L);
  text(g,'32 / 32 lanes',1393,683,33,P.white,all,L);
  text(g,'100%',1389,772,64,P.green,one,L);
  text(g,max>.5?'y':'x',left-35,757,30,P.white,lower,R);
};
