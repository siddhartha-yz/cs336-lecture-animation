import {Stage,type Painter,at,bracket,clamp,during,ease,exchange,mix,P,source,term,timeAxis,txt} from './ink';
import {allForward,oneBatch,oneFoneB,PIPES,MICROS,type Task} from './schedule';

const x0=346,W=1308,H=63,y=(r:number)=>250+r*108;
function rails(g:Stage) {
  for(let r=0;r<PIPES;r++){
    txt(g,'GPU '+r,x0-34,y(r)+H/2,29,P.white,1,'right');
    g.line([x0,y(r)+H+12,x0+W,y(r)+H+12],P.axis,1,.8,false,true);
  }
}
function readhead(g:Stage,t:number,slots:number,alpha=1) {
  const x=x0+W*t/slots;
  // The probe rides its own rail instead of striking through the brick labels.
  g.path([[x-7,682],[x,672],[x+7,682]],P.gold,2.6,alpha);
  g.dot(x,697,5,P.gold,alpha);
}

export const stopWait:Painter=(g,b)=>{
  const t= during(b,'sweep','forward')+3*during(b,'handover','reverse')+4*during(b,'reverse','three');
  const warn=at(b,'focus',40),whole=at(b,'three',52);
  term(g,'串行停等','Stop and wait',254,117,40);
  txt(g,'P = 4    M = 1',1656,117,34,P.lightCyan,1,'right');
  rails(g);
  const dx=W/8;
  const arrival=during(b,'whole','sweep'),batch=at(b,'whole',28)*(1-at(b,'sweep',24));
  g.data([x0+4,mix(178,y(0),arrival),dx-8,14],P.cyan,batch);
  txt(g,'Batch',x0+dx+31,183,29,P.lightCyan,batch,'left');
  for(let r=0;r<4;r++)for(let j=0;j<8;j++){
    const box:[number,number,number,number]=[x0+j*dx+3,y(r),dx-6,H];
    const op=oneBatch.find(k=>k.r===r&&k.t===j);
    if(op){
      const on=ease((t-j)/.68),a=.16+.84*on;
      g.data(box,op.op==='F'?P.cyan:P.orange,a);
      txt(g,op.op,box[0]+box[2]/2,box[1]+H/2,34,P.white,a);
    } else {
      g.rect(box,P.axis,1,.44);
      const a=warn*mix(ease((t-j)/.65),1,whole);
      g.glass(box,P.coral,(.28/.38)*a);
    }
  }
  timeAxis(g,x0,x0+W,697);readhead(g,t,8,1-whole);
  const aa=at(b,'three',32);
  term(g,'流水线气泡','Pipeline bubble',x0,787,32,aa,'left',P.coral);
  txt(g,'3 / 4 idle',1006,788,46,P.coral,aa);
  txt(g,'75%',1405,789,68,P.coral,aa);
};

export const microbatches:Painter=(g,b)=>{
  const split=during(b,'divide','belt'),width=W/22;
  const clock=1+during(b,'belt','one')+2*during(b,'one','second')+
    7*during(b,'second','warm')+11*during(b,'warm','active');
  const dim1=at(b,'warm',35),dim2=at(b,'active',32),ratio=at(b,'ratio',32);
  term(g,'微批次','GPipe',254,117,41);
  const [counts,formula]=exchange(ratio);
  txt(g,'P = 4    M = 8',1656,117,34,P.lightCyan,counts,'right');
  txt(g,'Bubble / work = (P − 1) / M = 3 / 8',1656,117,38,P.gold,formula,'right');
  rails(g);
  for(const {r,i,t,op} of allForward){
    const on=ease((clock-t)/.8);
    const a=.18+.82*on,color=op==='F'?P.cyan:P.orange;
    const bx=x0+t*width;
    if(r===0&&op==='F'){
      // One continuous envelope gains seven physical seams.
      g.data([bx+2.2*split,y(r),width-4.4*split,H],color,a*split);
    }else g.data([bx+2.2,y(r),width-4.4,H],color,a);
    txt(g,op+(i+1),bx+width/2,y(r)+H/2,23,P.white,a*(r===0&&op==='F'?split:1));
  }
  const batchWidth=MICROS*width;
  g.glass([x0,y(0),batchWidth,H],P.cyan,1-split);
  txt(g,'Batch',x0+batchWidth/2,y(0)+H/2,32,P.white,1-split);
  timeAxis(g,x0,x0+W,756);
  // The lowest stage waits three ticks, then computes eight. Compare the two widths, not total time.
  const edge=x0+3*width,turn=edge+8*width;
  bracket(g,x0,edge,672,P.gold,dim1,-10);
  bracket(g,edge+3,turn,672,P.lightCyan,dim2,-10);
  txt(g,'P − 1 = 3',(x0+edge)/2,708,25,P.gold,dim1);
  txt(g,'M = 8',(edge+turn)/2,708,25,P.lightCyan,dim2);
  bracket(g,x0+19*width,x0+W,672,P.gold,dim1,-10);
  txt(g,'P − 1',(x0+19*width+x0+W)/2,708,25,P.gold,dim1);
  term(g,'批预算','Global batch',x0,824,25,at(b,'budget',30),'left',P.lightCyan);
  source(g,'Huang et al., 2019');
};

function memoryTrace(g:Stage,ops:Task[],clock:number,top:number,a:number,alternative:boolean,cap:number) {
  const left=362,w=838,dx=w/22,height=25,dy=43;
  for(let r=0;r<4;r++){
    const Y=top+r*dy;
    txt(g,'GPU '+r,left-25,Y+height/2,21,P.white,a,'right');
    g.line([left,Y+height+4,left+w,Y+height+4],P.axis,1,a,false,true);
  }
  let live=0;
  const saved=Array<number>(MICROS).fill(0),freed=Array<number>(MICROS).fill(0);
  for(const e of ops) {
    const amount=ease(clamp(clock-e.t));
    if(e.r===0){
      (e.op==='F'?saved:freed)[e.i]=amount;
      live+=(e.op==='F'?1:-1)*amount;
      const ph=clock-e.t,blink=ease(ph/.18)*ease((1-ph)/.18);
      const label=e.op+(e.i+1)+(e.op==='F'?'  ·  store h':'  ·  free h')+(e.i+1);
      txt(g,label,left+w,top-48,27,e.op==='F'?P.lightCyan:P.green,blink*a,'right');
    }
    const c=e.op==='F'?P.cyan:(alternative?P.green:P.orange);
    g.data([left+dx*e.t+2,top+e.r*dy,dx-4,height],c,(.19+.81*amount)*a);
  }
  const cx=left+dx*clock;
  g.path([[cx-6,top-10],[cx,top-18],[cx+6,top-10]],P.gold,2,a);
  const base=top+3*dy+height,stackX=1333,sw=122,unit=19;
  let below=0;
  for(let i=0;i<MICROS;i++) {
    g.rect([stackX,base-(i+1)*unit,sw,13],P.axis,1,.46*a);
    const fill=saved[i]-freed[i],Y=base-(below+1)*unit,xx=stackX+34*freed[i];
    g.data([xx,Y,sw,13],alternative?P.green:P.coral,a*fill);
    // The notch is a persistent microbatch identity. B1 removes the oldest sheet, not the top one.
    g.line([xx+9+13*i,Y+2,xx+9+13*i,Y+11],P.bg,2.5,a*fill);
    below+=fill;
  }
  const limit=alternative?PIPES:MICROS,level=base-limit*unit-5,ink=alternative?P.green:P.coral;
  g.line([stackX-19,level,stackX+sw+17,level],ink,2,cap,false,true,true);
  txt(g,alternative?'P = 4':'M = 8',1490,top+37,38,ink,cap,'left');
  txt(g,'Live   '+live.toFixed(0),1490,top+102,28,P.white,a,'left');
}
export const activations:Painter=(g,b)=>{
  const topClock=8*during(b,'allF','stash');
  // Different read heads: keep GPipe at its high-water mark while stepping through 1F1B.
  const loClock=4*during(b,'oneFoneB','turn')+3*during(b,'turn','alternate')+
    7*during(b,'alternate','cap')+2*during(b,'cap','P');
  const alt=at(b,'oneFoneB',75);
  term(g,'在途激活','Live activations',254,103,40);
  txt(g,'GPU 0  /  HBM',1655,105,33,P.lightCyan,1,'right');
  txt(g,'GPipe',361,179,33,P.white,1,'left');
  txt(g,'1F1B',361,473,34,P.green,.32+.68*alt,'left');
  memoryTrace(g,allForward,topClock,233,1,false,at(b,'stash',28));
  memoryTrace(g,oneFoneB,loClock,528,.25+.75*alt,true,at(b,'cap',35));
  term(g,'前向','Forward',360,806,25,1,'left',P.cyan);
  term(g,'反向释放','Backward / free',645,806,25,alt,'left',P.green);
  source(g,'Narayanan et al., 2021',1657,807);
};
