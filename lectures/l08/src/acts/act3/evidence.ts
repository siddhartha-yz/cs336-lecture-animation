import {type Painter,type Point,at,bracket,during,ease,exchange,mix,P,pulse,source,term,txt} from './ink';

// Narayanan et al., SC21, Fig. 11, https://arxiv.org/pdf/2104.04473#page=9
// Read the vector marker centres against the 0/200 axis ticks. The experiment has just
// two batch sizes per depth (weak scaling, microbatch size 1); only dots are measurements.
const sweep=[
  {p:1,low:165,high:175,c:P.green},{p:2,low:142,high:169,c:P.cyan},
  {p:4,low:121,high:166,c:P.gold},{p:8,low:87,high:161,c:P.coral},
];
export const measured:Painter=(g,b)=>{
  const xL=467,xR=1261,axisX=382,base=675;
  const Y=(v:number)=>base-(v-70)*4.0;
  const large=during(b,'large','focus'),small=during(b,'small','loss'),selected=large*(1-small);
  term(g,'单卡吞吐','Megatron-LM',254,112,41);
  txt(g,'TFLOP/s per GPU',axisX,180,28,P.white,1,'left');
  g.line([axisX,base,axisX,209],P.axis,2,1,true,true);
  g.line([axisX,base,xR+53,base],P.axis,2,1,true,true);
  for(const tick of [80,100,120,140,160,180]){
    const yy=Y(tick);
    g.line([axisX-9,yy,axisX,yy],P.axis,1.5);
    txt(g,String(tick),axisX-32,yy,23,P.white,1,'right');
  }
  for(const [x,val] of [[xL,8],[xR,128]]){
    g.line([x,base,x,base+10],P.axis,1.5);
    txt(g,String(val),x,base+39,29);
  }
  term(g,'全局批大小','Global batch size',(xL+xR)/2,777,28,1,'center');
  const reveal=at(b,'measure',115);
  for(const [i,d] of sweep.entries()){
    const dim=i===0||i===3?1:1-.52*at(b,'gap',55);
    const line:Point[]=[[xL,Y(d.low)],[mix(xL,xR,reveal),mix(Y(d.low),Y(d.high),reveal)]];
    g.path(line,d.c,3,dim,true);
    g.dot(xL,Y(d.low),5.4,d.c,dim,true);
    g.dot(xR,Y(d.high),4.7,d.c,dim*reveal,true);
    // A large/small batch is selected on the rail; never manufacture an intermediate readout.
    const sel=at(b,'large',30);
    g.dot(xL,Y(d.low),10,d.c,.20*sel*(1-selected)*dim);
    g.dot(xR,Y(d.high),9,d.c,.20*selected*dim);
    const yy=313+83*i;
    g.line([1380,yy,1415,yy],d.c,3.2);
    txt(g,'PP = '+d.p,1440,yy,28,d.c,1,'left');
    txt(g,String(d.low),1658,yy,38,d.c,1-ease(selected/.40),'right');
    txt(g,String(d.high),1658,yy,38,d.c,ease((selected-.6)/.4),'right');
  }
  txt(g,'Batch 8',1658,222,27,P.white,1-ease(selected/.4),'right');
  txt(g,'Batch 128',1658,222,27,P.white,ease((selected-.6)/.4),'right');
  const cursor=mix(xL,xR,selected);
  g.dot(cursor,base,6.8,P.white,at(b,'source',25),true);
  source(g,'Narayanan et al., 2021',1658,816);
};

export const interleaved:Painter=(g,b)=>{
  const v=during(b,'interleave','focus'),route=during(b,'focus','half'),price=at(b,'traffic',55);
  const original=4*ease(b.frame/b.row.cues.interleave)*(1-v);
  const L=694,d=110,seam=70,Y=(r:number)=>244+104*r,h=68;
  term(g,'交错流水线','Interleaved 1F1B',254,112,38);
  const [chunks,ratio]=exchange(at(b,'bubble',28));
  txt(g,'v = 2',1662,112,37,P.lightCyan,chunks,'right');
  txt(g,'(P − 1) / (v · M)',1662,112,39,P.green,ratio,'right');
  txt(g,'Layers',447,181,28,P.white);
  txt(g,'F₁',L,181,32,P.lightCyan,1,'left');
  const curve=(r:number,lap:number):Point=>[L+r*d+(lap?4*d+seam:0),Y(r)+h/2];
  for(let r=0;r<4;r++){
    const y=Y(r),x=329,w=232;
    txt(g,'GPU '+r,x-27,y+h/2,26,P.white,1,'right');
    g.glass([x,y-8,w,h+16],P.cyan,.52+.4*v);
    txt(g,'L'+(4*r+1)+'–'+(4*r+4),x+w/2,y+h/2,28,P.white,1-ease(v/.4));
    g.line([x+12,y+h/2,x+w-12,y+h/2],P.cyan,1.3,v);
    txt(g,'L'+(2*r+1)+'–'+(2*r+2),x+w/2,y+11,24,P.white,ease((v-.48)/.52));
    txt(g,'L'+(2*r+9)+'–'+(2*r+10),x+w/2,y+h-11,24,P.white,ease((v-.48)/.52));
    g.line([L,y+h+12,L+d*8+seam,y+h+12],P.axis,1,.85,false,true);
    if(r){
      // Time before F1 first reaches this rank: the staircase physically contracts by 1/v.
      const idle=r*mix(2*d,d,v);
      g.glass([L+3,y,idle-6,h],P.gold,.4);
    }
    for(let lap=0;lap<2;lap++){
      const xx=lap?curve(r,1)[0]:mix(L+2*r*d,L+r*d,v);
      const ww=lap?d:mix(2*d,d,v);
      const pass=4*lap+r,lit=ease((original+route*8-pass)/.75);
      const a=(lap?v:1)*(.30+.7*lit),col=lap?P.lightCyan:P.cyan;
      g.data([xx+3,y,ww-6,h],col,a);
      txt(g,'F₁',xx+ww/2,y+h/2,28,P.white,a*(lap?v:1-Math.sin(Math.PI*v)**2));
    }
  }
  // The second visit to GPU 0 has a real return lane between the two bouts of work.
  for(let i=0;i<7;i++){
    const r=i%4,k=i<4?0:1,n=(r+1)%4;
    const [x,a]=curve(r,k),[X,z]=curve(n,i===3?1:k);
    const mid=(x+d+X)/2;
    const wire:Point[]=[[x+d,a],[mid,a],[mid,z],[X,z]];
    g.path(wire,i===3?P.gold:P.lightCyan,i===3?2.5:1.6,v*(i===3?.84:.58));
    pulse(g,wire,8*route-i-.5,i===3?P.gold:P.lightCyan,v,7.5);
  }
  const a=at(b,'half',40);
  bracket(g,L,L+6*d,706,P.white,a,-9);
  bracket(g,L,L+3*d,763,P.green,a,-9);
  txt(g,'v = 1',L+6*d+28,706,27,P.white,a,'left');
  txt(g,'v = 2',L+3*d+28,763,27,P.green,a,'left');
  term(g,'启动与排空','Warm-up / drain',270,735,26,a);
  txt(g,'v × P2P',1650,806,32,P.gold,price,'right');
};
