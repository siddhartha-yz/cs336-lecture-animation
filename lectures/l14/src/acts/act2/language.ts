import {Clock,Stage,P,label,mix,on,port,ring,route,sheet,type XY} from './ink';

export function languageGate(g:Stage,b:Clock){
  const hub:XY=[824,446],r=180;
  const fast=on(b,'fastText'),languages=on(b,'languages'),clean=on(b,'clean');
  label(g,'支持 176 种语言 · 176 Languages Off-the-Shelf',824,164,37);
  label(g,'Meta fastText',...hub,39,P.white);
  label(g,'Language ID',824,495,28,P.lightCyan);
  ring(g,...hub,r,P.cyan,.9,4);
  ring(g,...hub,r-22,P.blue,.7);
  const turn=.44*fast+.36*languages+.33*clean;
  for(let i=0;i<44;i++){
    const t=i*Math.PI/22+turn;
    const c=i%4===0?P.lightCyan:P.blue;
    const endpoint=r+(i%4===0?17:8);
    g.line([824+r*Math.cos(t),446+r*Math.sin(t),824+endpoint*Math.cos(t),446+endpoint*Math.sin(t)],c,3,.92);
  }
  label(g,'Clean prose',356,327,30,P.lightCyan);
  for(let i=0;i<3;i++)sheet(g,253+i*65,391-i*9,81,104,P.blue);
  route(g,[[471,446],[617,446]],P.cyan,b.frame,131);
  label(g,'数词可辨常规语 · Easy on Clean Prose',395,630,29);
  const routes:[string,number,string,number][]=[
    ['English',299,P.green,clean],['Spanish',446,P.gold,on(b,'spanish')],
    ['Japanese',593,P.purple,on(b,'japanese')],
  ];
  routes.forEach(([name,y,c,seen],i)=>{
    const a=mix(.46,1,seen);
    route(g,[[1010,446],[1070,446],[1180,y],[1280,y]],c,b.frame+i*53,162,a);
    g.glass([1280,y-40,340,80],c,a);
    label(g,name,1450,y,35,P.white,a);
    port(g,1280,y,c,a);
  });
  const cutoff=on(b,'dolma');
  g.path([[1620,299],[1684,299],[1684,689],[1390,689]],P.green,2,cutoff);
  port(g,1390,689,P.green,cutoff);
  label(g,'Dolma 英语门槛 · P(en) ≥ 0.5',1390,744,34,P.green,cutoff);
}

export function oneLabel(g:Stage,b:Clock){
  // Source strips lie across the two inks. The lens follows the evidence
  // rather than assigning invented confidence scores to the examples.
  label(g,'短文、方言与代码 · Short Text, Dialects & Code',653,164,34);
  const cues=['greeting','dialect','equations','loops','lyrics'];
  const names=['Short greeting','Regional dialect','Math equation','C++ for-loop','EN / ES lyrics'];
  const examples=['Hello!','Local speech','x + y = z','for (;;)','English / español'];
  const colors=[P.cyan,P.lightCyan,P.purple,P.blue,P.gold];
  const y0=240;
  names.forEach((name,i)=>{
    const y=y0+i*87,lit=on(b,cues[i]),a=mix(.68,1,lit);
    const x=227+18*lit;
    g.glass([x,y,740,66],colors[i],a);
    g.data([x+18,y+17,8,32],colors[i],a);
    label(g,name,x+49,y+33,27,P.white,a,'sample','left');
    label(g,examples[i],x+701,y+33,29,colors[i],a,'sample','right');
    g.line([x+740,y+33,1024,y+33],P.axis,2,a);
  });
  const lensX=1341+47*on(b,'boundary')-31*on(b,'empirical'),lensY=421;
  g.line([1041,594,1625,594],P.axis,3);
  for(let i=0;i<28;i++){
    const h=24+151*Math.exp(-Math.pow((i-12)/6,2));
    const h2=20+135*Math.exp(-Math.pow((i-17)/5.6,2));
    g.data([1047+i*21,582-h,8,h],P.coral);
    g.data([1056+i*21,582-h2,8,h2],P.gold);
  }
  g.line([lensX+95,lensY-94,lensX+184,lensY-181],P.gloss,13);
  ring(g,lensX,lensY,136,P.lightCyan,1,5);
  ring(g,lensX,lensY,126,P.gloss,.55);
  label(g,'语码混写 · Code-Switching Blurs Labels',1339,674,29,P.gold);
  label(g,'阈值仍靠经验权衡 · Cutoffs Stay Empirical',1351,758,32,P.white,on(b,'empirical'));
}
