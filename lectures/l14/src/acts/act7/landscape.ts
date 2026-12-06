import {Clock, Stage, P, anchor, file, ink, mix, on, token, wire} from './ink';

export function closing(g: Stage,b: Clock) {
  const cues=['html','filter','dedup','mixing','traces'];
  const names=['Transform','Filter','MinHash LSH','Finite-shelf mixing','Post-training'];
  const detail=['HTML parsing','Model scores','Deduplication','Simulated epoching','Trajectories'];
  const cols=[P.lightCyan,P.green,P.purple,P.blue,P.gold];
  const inspect=on(b,'open',95);
  anchor(g,'2 讲的数据全景图 · Full Data Landscape',960,125);
  for(let i=0;i<5;i++) {
    const x=315+i*322, col=cols[i], u=on(b,cues[i],55), a=.55+.45*u;
    if(i<4) wire(g,[[x+74,325],[x+249,325]],b.frame,col,a,134,i*.15);
    g.glass([x-73,252,146,146],col,a);
    if(i===0)file(g,x-27,282,54,80,col,a);
    if(i===1){
      g.path([[x-42,291],[x+42,291],[x+10,332],[x+10,355],[x-10,355],[x-10,332],[x-42,291]],col,2.5,a,true);
      for(let j=0;j<3;j++)token(g,x+(j-1)*17,306,7,7,col,a);
    }
    if(i===2){
      for(let j=0;j<4;j++){
        token(g,x-30,294+j*20,18,12,col,a);
        token(g,x+13,294+j*20,j===2?14:18,12,j===2?P.gloss:col,a);
      }
      g.line([x-10,283,x-10,364],col,1,a);
    }
    if(i===3) {
      for(let j=0;j<3;j++) {
        g.line([x-45,304+j*25,x+45,304+j*25],col,2,a);
        for(let k=0;k<3-j;k++) token(g,x-30+k*25,296+j*25,16,12,cols[j],a);
      }
    }
    if(i===4) {
      for(let j=-1;j<=1;j++){
        g.path([[x-42,324],[x-14,324],[x+18,324+29*j],[x+43,324+29*j]],col,2,a,true);
        token(g,x+43,324+29*j,10,10,col,a);
      }
    }
    ink(g,names[i],x,199,25,P.white,a);
    ink(g,detail[i],x,442,23,col,a);
  }
  const rough=on(b,'grungy',65);
  anchor(g,'实战琐碎且依赖领域 · Grungy & Domain-Specific',540,554,.58+.42*rough,25);
  // Inspect an actual text record from this shot, preserving its English wording.
  const sx=mix(903,863,inspect), sw=mix(725,805,inspect);
  file(g,380,612,80,104,P.lightCyan);
  g.path([[464,639],[549,639],[645,603],[sx,603]],P.lightCyan,2,.55+.45*inspect,true);
  g.path([[464,697],[553,697],[645,737],[sx,737]],P.lightCyan,2,.55+.45*inspect,true);
  g.glass([sx,550,sw,212],P.blue,.79+.21*inspect);
  ink(g,'Lecture 14   /   closing_end',1265,594,22,P.gloss);
  ink(g,'“open actual examples and',1265,661,34,P.white);
  ink(g,'inspect them with your own eyes.”',1265,714,32,P.white);
  anchor(g,'亲眼检视具体样本 · Always Inspect Real Examples',1265,823,.64+.36*inspect,26);
}
