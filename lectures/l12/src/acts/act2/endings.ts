import {Clock, P, Stage, between, bracket, cell, ease, layer, mass, mix, on, term, toTail, trace, type, type Point} from './ink';
import {fixedResponse} from './stanford';

const passage = [
  {x:188,w:124,text:'…'},
  {x:344,w:410,text:'Do you honestly think'},
  {x:778,w:296,text:'I will want you'},
  {x:1098,w:268,text:'to have a'},
];
const blank=1392, end=1656, target=(blank+end)/2, rowY=335;

function passageLine(g: Stage, start: number, ink: number[], blue: number, selected: number, written: number) {
  passage.forEach(({x,w,text},i) => {
    const within=mix(.18,1,ease((x+w-start)/Math.min(w,140)));
    const alpha=within*ink[i], box: [number,number,number,number]=[x,rowY,w,102];
    g.glass(box,P.cyan,within*(1-blue));
    g.glass(box,P.blue,within*blue);
    type(g,text,x+w/2,386,35,alpha,P.white,'center','sample');
  });
  g.rect([blank,rowY,end-blank,102],P.cyan,2.2,1,true,true);
  type(g,'?',end+51,386,46,written);
  const scope=mix(188,blank,selected);
  bracket(g,scope,end,471,-13);
  mass(g,blank+20,425,end-blank-40,4,P.gold,selected);
}

function readingWindow(g: Stage, x: number, a: number) {
  bracket(g,x,passage[3].x+passage[3].w,291,16,a,P.lightCyan);
  g.dot(x,291,6,P.cyan,a,true);
}

function comparison(g: Stage, match: number, hit: number, miss: number) {
  const y=677;
  g.line([target,496,target,548],P.gold,2,1,false,true);
  const previous=1-ease(match/.48), pair=ease((match-.48)/.52);
  cell(g,[1294,591,421,94],'p(w | context)',P.blue,39,previous);
  g.path([[target,548],[target,568],[1315,568],[1315,617]],P.cyan,2,pair,true);
  g.path([[target,568],[1594,568],[1594,617]],P.blue,2,pair,true);
  for (const [x,sign,bit,alpha] of [[1315,'ŷ = y','1',hit],[1594,'ŷ ≠ y','0',miss]] as const) {
    cell(g,[x-96,y-44,192,88],sign,P.cyan,34,pair);
    type(g,bit,x,771,38,alpha,P.white);
  }
}

export function lambadaMissingWord(g: Stage, b: Clock) {
  const replace=on(b,'choice',42);
  layer(g,1-replace,()=>fixedResponse(g));
  layer(g,on(b,'choice',42,35),() => {
    const known=on(b,'passage'), quoted=on(b,'quotedI',12);
    passageLine(g,188,[known,known,quoted,on(b,'have',12)],0,
      between(b,'passage','missing'),on(b,'blank',14));
    term(g,'完形填词','Cloze',194,610,on(b,'lambada'),'left',on(b,'lambada'));
    type(g,'LAMBADA',194,734,43,on(b,'lambada'),P.white,'left','anchor');
    term(g,'末词','Final word',end,126,on(b,'final'),'right',on(b,'final'));
    const phrase=between(b,'words','quotedI')*(1-between(b,'alone','mark'));
    readingWindow(g,mix(passage[2].x,188,known)+(passage[2].x-188)*phrase,known);
    const match=on(b,'mark',32);
    comparison(g,match,on(b,'right',14),on(b,'wrong',14));
    const last=between(b,'predict','selected');
    mass(g,blank+20,425,end-blank-40,4,P.gold,.3*last);
  });
}

function contextWindow(g: Stage, b: Clock) {
  const close=between(b,'positions','left'), open=between(b,'broader','dependency');
  const x=mix(188,passage[3].x,close*(1-open)), rename=on(b,'positions',24);
  passageLine(g,x,[1,1,1,1],on(b,'positions',36),1,1);
  readingWindow(g,x,1);
  comparison(g,1,1,1);
  term(g,'完形填词','Cloze',194,610,1-rename);
  type(g,'LAMBADA',194,734,43,1-rename,P.white,'left','anchor');
  term(g,'末词','Final word',end,126,1-rename,'right');
  const changed=on(b,'positions',28,24);
  term(g,'上下文窗口','Context window',194,610,changed,'left',changed);
  const probe=between(b,'identify','passage');
  trace(g,t=>[mix(passage[3].x+62,blank-26,t),259-43*Math.sin(Math.PI*t)],
    probe,P.lightCyan,2.5,1-on(b,'lambada',32),true);
  const link=on(b,'long',36);
  term(g,'长距离依赖','Long-range dependency',640,610,link,'left',link);
  const from=x+62;
  const arch=(t: number): Point => [mix(from,target,t),259-145*Math.sin(Math.PI*t)];
  const sweep=between(b,'broader','dependency');
  trace(g,arch,sweep,P.cyan,4,open);
  const [px,py]=arch(sweep);
  g.dot(px,py,7,P.lightCyan,open,true);
  g.dot(from,259,7,P.cyan,open,true);
  const lookup=between(b,'gpt','evidence');
  const [sx,sy]=arch(lookup);
  g.dot(sx,sy,8,P.gold,link*Math.sin(Math.PI*lookup),true);
}

function openSlot(g: Stage, a: number) {
  g.rect([blank,rowY,end-blank,102],P.cyan,2.2,a,true,true);
  bracket(g,blank,end,471,-13,a);
}
export function distantContext(g: Stage, b: Clock) {
  const next=toTail(b,'evidence');
  layer(g,1-next,()=>contextWindow(g,b));
  openSlot(g,next);
}

const options=['A','B','C','D'];
const optionY=(i:number)=>215+142*i;
function branch(t:number, i:number, fan:number): Point {
  return [mix(974,1370,t),mix(386,optionY(i),ease(t)*fan)];
}

function continuations(g: Stage, b: Clock) {
  const newText=on(b,'hellaswag',28,15);
  term(g,'常识续写','HellaSwag',206,582,newText,'left',newText);
  const fan=between(b,'several','endings'), several=on(b,'several',36,18);
  openSlot(g,1-on(b,'several',18));
  term(g,'候选结尾','Candidate endings',1656,63,several,'right',several);
  // The transcript stops at "she…". Each slot refers to an option without
  // fabricating its contents or designating a correct continuation.
  cell(g,[205,213,726,89],'A woman is outside…',P.blue,40,newText,newText);
  cell(g,[205,rowY,726,102],'The dog is running around, she…',P.blue,39,newText,newText);
  g.line([935,386,974,386],P.lightCyan,3,newText,false,true);
  const first=on(b,'woman',15)*(1-on(b,'dog',15)), second=on(b,'dog',15)*(1-on(b,'decide',24));
  bracket(g,205,931,183,12,first);
  bracket(g,205,931,464,-12,second);
  const cursor=between(b,'several','endings')+between(b,'decide','next')+between(b,'choose','fits');
  const select=on(b,'several',24)*(1-between(b,'information','continuation'));
  options.forEach((letter,i) => {
    const cy=optionY(i), focus=1-ease(Math.abs(cursor-i));
    const a=mix(1,mix(.18,1,focus),select);
    trace(g,t=>branch(t,i,fan),1,P.blue,2.4,a*newText);
    const guide=.18*newText*(1-ease((several-.80)/.20));
    g.rect([1393,cy-43,263,86],P.blue,1.4,guide,true);
    cell(g,[1393,cy-43,263,86],letter+'     …',P.blue,36,a*several);
    const tip=select*focus*several;
    mass(g,1359,cy-5,12,10,P.gold,tip);
  });
  const cy=optionY(cursor);
  g.path([[1675,cy-43],[1691,cy-43],[1691,cy+43],[1675,cy+43]],P.gold,3.5,select,true);
  const acc=on(b,'accuracy',26);
  type(g,'acc = mean 1[ŷ = y]',206,730,40,acc,P.white,'left');
  type(g,'p(e | h)',1110,730,38,on(b,'probability'),P.gold);
}

export function hellaswagContinuation(g: Stage, b: Clock) {
  const next=toTail(b,'continuation');
  layer(g,1-next,()=>continuations(g,b));
  g.rect([662,573,219,89],P.cyan,1.6,.18*next,true,true);
}
