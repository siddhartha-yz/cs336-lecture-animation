import {lengthPlane, memoryPorts} from './attention';
import {P, at, between, ease, exchange, math, mix, term, type Painter} from './ink';

export const cancelLengths: Painter=(g,b)=>{
  const compact=between(b,'products','history'), merge=between(b,'bytes','sum');
  const equal=at(b,'equal',48), half=at(b,'half',14);
  const s=350-52*between(b,'history','query')+52*between(b,'query','sum');
  const relative=mix(.50+.15*between(b,'query','model'),1,equal);
  lengthPlane(g,relative,1,s);
  memoryPorts(g,compact,relative,[1,1,1,1],1,1,merge);
  const [hx,tx]=exchange(at(b,'query',32));
  term(g,'历史长','History length',960,106,hx);
  term(g,'查询长','Query length',960,106,tx);

  const bytes=at(b,'bytes',28), ratio=at(b,'divide',32);
  const removeB=at(b,'cancelBatch',41), removeD=at(b,'cancelWidth',41);
  const removeFour=at(b,'disappear',30), center=between(b,'disappear','left');
  const [leftT,square]=exchange(equal), [fraction,result]=exchange(half);
  const y=416, startX=1100, rightX=1547;
  const numerator=at(b,'four',27), denominator=at(b,'fourBytes',30);
  const remainingX=mix(1452,1340,ease((center-.45)/.55));
  // Each of the two forward products sweeps the same T × S plane.
  for(const [i,name] of ['Q Kᵀ','P V'].entries()){
    const x=1135+i*226, a=.23+.63*at(b,'products',38);
    g.data([x,212,208,16],i?P.green:P.cyan,a);
    math(g,name,x+104,177,28,P.white,a);
  }
  for(let side=0;side<2;side++) {
    const yy=y+(side?68:-68), a=(side?denominator:numerator)*fraction;
    math(g,'4',1149,yy,52,P.white,a*(1-removeFour));
    math(g,'B',1202,yy,52,P.purple,a*(1-removeB));
    math(g,'D',1263,yy,52,P.lightCyan,a*(1-removeD));
    g.rect([1118,yy-40,182,80],P.gold,1.5,removeFour*(1-ease(center/.45)),true,true);
    math(g,side?'(S + T)':'S T',remainingX,yy,50,P.white,a*leftT);
    math(g,side?'2S':'S²',remainingX,yy,54,P.lightCyan,a*square);
  }
  g.line([mix(startX,1243,center),y,mix(rightX+12,1445,center),y],P.white,2.4,bytes*fraction,false,true);
  math(g,'I =',1049,y,48,P.white,ratio,'right');
  math(g,'S/2',1337,y,72,P.gold,result);
  math(g,'T = S',931,259,38,P.gold,equal);
  const axisX=1654, low=660, high=253;
  g.line([axisX,low,axisX,high-26],P.axis,1.8,equal,true,true);
  math(g,'FLOP/byte',axisX,high-80,29,P.white,equal);
  math(g,'0',axisX+34,low,26,P.white,equal);
  math(g,'S',axisX+36,high,29,P.lightCyan,equal);
  g.line([axisX-8,high,axisX+8,high],P.lightCyan,1.7,equal);
  const mid=(high+low)/2;
  g.line([axisX-8,mid,axisX+8,mid],P.gold,1.8,half);
  g.dot(axisX,mid,7,P.gold,half,true);
  math(g,'S/2',axisX+56,mid,30,P.gold,half);
};
