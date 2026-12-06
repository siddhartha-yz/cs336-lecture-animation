import {Clock,Stage,P,on,mix,text,anchor,arrow,axes,trace,packet,type XY} from './ink';
import {texWithGloss} from '../../instruments';

export function voting(g:Stage,b:Clock){
  text(g,'R1 Table 2   /   AIME 2024',960,139,34);
  anchor(g,'干净对照 · Pure GRPO Baseline',960,202,26,P.gloss);
  const bottom=665, height=295;
  const groups=[
    {x:218,name:'单次通过 · pass@1: 71.0% vs 74.4%',values:[71,74.4],c:P.cyan,cues:['rSingle','oSingle']},
    {x:1002,name:'多数投票 · cons@64: 86.7% vs 83.3%',values:[86.7,83.3],c:P.green,cues:['rVote','oVote']},
  ];
  groups.forEach(({x,name,values,c,cues},i)=>{
    g.glass([x,254,700,539],c);
    anchor(g,name,x+350,304,22);
    axes(g,x+99,bottom,536,height);
    for(const v of [0,100])text(g,String(v)+'%',x+56,bottom-height*v/100,20,P.gloss);
    values.forEach((v,j)=>{
      const cx=x+250+j*252, t=on(b,cues[j],65), h=height*v/100;
      // Outlined reference levels share the same 0–100% axis on both panels.
      g.rect([cx-56,bottom-h,112,h],j?P.gloss:c,1.6,.73,true);
      if(t>0)g.data([cx-56,bottom-h*t,112,h*t],j?P.gloss:c);
      text(g,v.toFixed(1)+'%',cx,bottom-h-28,30,j?P.white:c,mix(.66,1,t),'number');
      text(g,j?'o1-0912':'R1-Zero',cx,702,25);
    });
    if(!i){
      g.data([x+243,745,16,16],P.cyan);
      text(g,'1 次作答',x+384,754,22);
    }else{
      // All 64 equal ballots feed one majority decision; none is singled out as best.
      for(let r=0;r<8;r++)for(let k=0;k<8;k++)
        g.data([x+169+k*7,724+r*7,5,5],P.green);
      const wire:XY[]=[[x+244,751],[x+359,751]];
      arrow(g,wire,P.green);packet(g,wire,on(b,'votes',91),P.gold);
      text(g,'多数答案',x+458,752,23);
    }
  });
}

const lengthTrend=(t:number)=>.12+.73*t+.037*Math.sin(10*t)*Math.sin(Math.PI*t);
export function proof(g:Stage,b:Clock){
  const growth=on(b,'growth',160), wait=on(b,'wait',33), recheck=on(b,'recheck',82);
  g.glass([212,224,704,481],P.blue);
  g.glass([976,224,728,481],P.gold);
  anchor(g,'长度上扬 · Rising CoT Length',564,164,22);
  anchor(g,'顿悟名场面 · The "Wait" Moment',1340,164,22);
  text(g,'R1-Zero   /   Fig. 3',564,283,32);
  text(g,'平均回答长度',409,358,23,P.gloss);
  axes(g,313,617,513,217);
  trace(g,313,617,513,217,lengthTrend,mix(.13,1,growth),P.lightCyan);
  text(g,'训练步数',568,659,23,P.gloss);
  text(g,'R1-Zero   /   Table 3',1340,283,32);
  g.tex('\\sqrt{a - \\sqrt{a + x}} = x', 1332, 372, 36, 'formula', {color: P.white});
  g.tex('a > 1', 1332, 428, 27, 'formula', {color: P.gloss});
  g.line([1031,469,1648,469],P.axis,1.6);
  g.tex('\\sqrt{a + x} = a - x^2', 1294, 528, 30, 'formula', {color: P.white});
  text(g,'Wait',1110,631,45,P.gold,wait);
  g.tex('a - x^2 \\ge 0\\; ?', 1408, 631, 32, 'formula', {color: P.lightCyan, a: recheck});
  const back:XY[]=[[1570,627],[1618,627],[1618,527],[1535,527]];
  arrow(g,back,P.gold,recheck);packet(g,back,recheck,P.gold);
  anchor(g,'科学验真 · Check Causality',960,781,31);
  text(g,'?',1202,781,46,P.gold,on(b,'verify'));
}

export function reconsider(g:Stage,b:Clock){
  const bias=on(b,'divisor',73), scan=on(b,'inspect',264), wake=on(b,'amplify',122);
  anchor(g,'分母效应 · Length Divisor Effect',544,166,22);
  anchor(g,'基座已有 · Present in V3-Base',1335,166,22);
  g.glass([220,232,652,470],P.purple);
  text(g,'GRPO 长度归一化',546,295,31);
  // Same negative numerator, spread over more tokens: weaker penalty per token.
  g.tex('A_i < 0', 546, 362, 31, 'formula', {color: P.purple});
  for(let row=0;row<2;row++){
    const y=437+94*row,n=row?10:5;
    for(let i=0;i<n;i++)g.data([302+i*41,y,34,row?19:38],P.purple);
    text(g,row?'长答':'短答',789,y+15,24,P.gloss);
  }
  texWithGloss(g, '每个 token 的系数', '\\frac{A_i}{L_i}', 546, 638, 28, {glossColor: P.white, texColor: P.white, a: mix(.6, 1, bias), texSize: 24});
  const left=944,right=1700;
  g.glass([left,232,right-left,470],P.green);
  text(g,'DeepSeek-V3-Base',1322,295,34);
  text(g,'预训练输出    /    RLVR 之前',1322,364,24,P.gloss);
  const stream=443;
  g.line([999,stream,1261,stream],P.gloss,2);
  g.line([1370,stream,1648,stream],P.gloss,2);
  for(const [x,w] of [[1040,44],[1117,73],[1204,53],[1413,61],[1510,74],[1604,50]])
    g.data([x-w/2,stream-7,w,14],P.blue);
  g.glass([1261,410,109,65],P.green);
  text(g,'Wait',1316,443,27,P.green);
  const sx=mix(1002,1251,scan);
  g.path([[sx+8,394],[sx,394],[sx,492],[sx+8,492]],P.gold,3,1,true);
  const sw=mix(42,129,scan);
  g.path([[sx+sw-8,394],[sx+sw,394],[sx+sw,492],[sx+sw-8,492]],P.gold,3,1,true);
  text(g,'Liu et al., 2025   §2.3',1322,536,23,P.gloss);
  // Amplification follows detection. The pre-RL token stays fixed inside the brackets.
  const wave:XY[]=Array.from({length:101},(_,i)=>{
    const t=i/100,amp=(7+28*wake)*Math.sin(t*Math.PI);
    return [1012+t*620,623-amp*Math.sin(8*Math.PI*t)];
  });
  g.path(wave,P.green,4,mix(.45,1,on(b,'pretrained')),true);
  anchor(g,'唤醒提取 · Surfaced by RL',1322,776,30,P.green);
}
