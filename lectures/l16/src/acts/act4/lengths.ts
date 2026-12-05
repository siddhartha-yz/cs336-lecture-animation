import {Clock,Stage,P,on,mix,text,anchor,cell,arrow,axes,trace} from './ink';

export function lengthQuestion(g:Stage,b:Clock){
  const wrong=on(b,'longer',92), right=on(b,'shorter',90), rise=on(b,'rising',116);
  anchor(g,'主导力量 · Which Group Drives It',960,142,28);
  g.glass([538,190,844,206],P.gold);
  g.line([960,396,960,602],P.axis,2,.8,false,true,true);
  text(g,'?',960,242,91,P.gold,1,'question');
  text(g,'究竟是哪组样本推高了平均回答长度？',960,347,36,P.white,1,'question');
  anchor(g,'双向拉扯 · Short Correct vs. Long Wrong',525,442,22);
  cell(g,505,533,445,81,'正确样本    +A / L',P.green,30);
  cell(g,1415,533,445,81,'错误样本    −A / L',P.coral,30);
  // A common knot and opposing tension arrows; the ruler below measures the mean separately.
  const knot=960+26*wrong-26*right;
  const l=mix(600,314,right),r=mix(1320,1606,wrong);
  arrow(g,[[knot,626],[l,626]],P.green,1,5);
  arrow(g,[[knot,626],[r,626]],P.coral,1,5);
  g.data([knot-10,616,20,20],P.gold);
  text(g,'更短',245,626,27,P.green);
  text(g,'更长',1675,626,27,P.coral);
  const x0=366,x1=1554,y=712;
  g.line([x0,y,x1,y],P.gloss,2.5,1,false,true);
  for(let i=0;i<=32;i++){
    const x=mix(x0,x1,i/32);
    g.line([x,y,x,y+(i%4?8:16)],P.gloss,2);
  }
  const slider=mix(875,995,on(b,'mean',107))+155*rise;
  g.path([[slider-11,y-22],[slider,y-6],[slider+11,y-22],[slider-11,y-22]],P.gold,4,1,true);
  anchor(g,'汇总均值 · Aggregated Mean Length',1320,780,22);
  // The composition owns the hold timer. This drawing has settled by speech end.
}

export function splitLengths(g:Stage,b:Clock){
  anchor(g,'有效底线 · Minimum Valid Proof Floor',1263,165,22);
  text(g,'R1-Zero   /   Fig. 3',552,165,30);
  g.glass([215,235,666,472],P.gloss);
  g.glass([936,235,771,472],P.blue);
  text(g,'全样本混合均值',548,301,29);
  anchor(g,'正误拆分 · Correct vs. Incorrect Split',1322,301,28);
  const base=614;
  axes(g,301,base,505,226);
  axes(g,1020,base,547,226);
  const aggregate=on(b,'aggregate',90), split=on(b,'split',109);
  const avg=(p:number)=>.16+.55*p+.036*Math.sin(9*p)*Math.sin(Math.PI*p);
  trace(g,301,base,505,226,avg,mix(.18,1,aggregate),P.gloss);
  text(g,'训练步数',554,664,23,P.gloss);
  const floorY=base-38, seenFloor=on(b,'floor',63);
  g.line([1020,floorY,1580,floorY],P.green,2,mix(.45,.92,seenFloor),false,true,true);
  for(let i=0;i<17;i++){
    const x=1027+i*33;
    g.line([x,floorY+11,x+10,floorY],P.green,1.5,mix(.24,.76,seenFloor));
  }
  // Qualitative redraw. A valid proof cannot shed its essential steps indefinitely.
  const correct=(p:number)=>.20+.16*Math.exp(-4*p)+.007*Math.sin(10*p);
  const incorrect=(p:number)=>.30+.24*p+.45*p*p+.02*p*Math.sin(9*p);
  trace(g,1020,base,547,226,correct,mix(.15,1,split),P.green);
  trace(g,1020,base,547,226,incorrect,mix(.14,1,on(b,'incorrect',159)),P.coral);
  text(g,'错解',1622,399,25,P.coral);
  text(g,'正解',1622,559,25,P.green);
  text(g,'Dr. GRPO   /   Fig. 6',1322,664,24,P.gloss);
  text(g,'趋势示意    /    回答长度随训练变化',551,774,24,P.gloss);
  anchor(g,'错解主导 · Driven by Wrong Answers',1322,774,22,P.coral);
  const growth=on(b,'stretch',92), essential=on(b,'essential',66);
  // The two margin pointers identify the unconstrained direction and the valid lower limit.
  arrow(g,[[1647,502],[1647,mix(485,436,growth)]],P.coral,mix(.52,1,on(b,'driven')));
  g.path([[1044,floorY+32],[1044,floorY+22],[1122,floorY+22],[1122,floorY+32]],P.green,2,essential);
}
