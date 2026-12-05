import {type Draw, type Stage, type XY, P, ink, line, on, off, mix, drawPath} from './kit';

// Qualitative Fig 12 coordinates. One local-expert workload unit scales both
// axes by the number of resident experts. The FFN knee is beyond the crossing.
const crossing=0.38, knee=0.70;
const ffn=(u:number)=>crossing+.065*(u-crossing)+.60*Math.max(0,u-knee);
const widths=[8,16,32], colors=[P.purple,P.blue,P.orange];
function panel(g:Stage,x:number,a:number){
  line(g,x,625,x+592,625,P.axis,a);
  line(g,x,625,x,355,P.axis,a);
}
function curves(g:Stage,x:number,scale:number,color:string,t:number,a:number,showCross:number,radius:number){
  const pt=(load:number,time:number):XY=>[x+550*scale*load,625-269*scale*time];
  drawPath(g,[pt(0,ffn(0)),pt(knee,ffn(knee)),pt(1,ffn(1))],t,color,3.4,a);
  const [cx,cy]=pt(crossing,crossing);
  g.dot(cx,cy,radius,color,a*showCross,true);
}
export const crossover:Draw=(g,b)=>{
  const paper=b.intro(.4);
  // Stage.paper supplies the 1 px PAPER_EDGE stroke.
  g.paper([150,181,1620,636],paper);
  ink(g,'Combine 通信的交叉点',207,231,43,on(b,'paper'),P.bg,'left');
  ink(g,'FFN',1206,235,26,paper,P.bg,'left');
  line(g,1123,235,1175,235,P.bg,paper,3);
  ink(g,'INT8 Combine',1479,235,26,paper,P.bg,'left');
  line(g,1393,235,1449,235,P.axis,paper,3,true);
  const left=on(b,'a'),norm=on(b,'norm',68),collapse=on(b,'collapse',90);
  const names=['(a)   每层耗时','(b)   每个本地专家的耗时'];
  const origins=[242,1029];
  origins.forEach((x,i)=>{
    const a=i?norm:left;
    ink(g,names[i],x,314,30,a,P.bg,'left');
    panel(g,x,a);
    // Communication time depends on the number of tokens transferred. Its slope
    // is invariant when both time and token load use the same normalization.
    drawPath(g,[[x,625],[x+550,356]],on(b,'combine',70),P.axis,3,a,true);
    widths.forEach((ep,j)=>{
      const raw=8/ep;
      const t=j===2?on(b,'ep32',58):on(b,'width',75);
      const radius=i?mix(6,10-3*j,collapse):6;
      curves(g,x,i?mix(raw,1,collapse):raw,colors[j],t,a,on(b,i?'same':'cross'),radius);
    });
    ink(g,i?'Tokens / expert':'Tokens / rank',x+288,674,27,i?on(b,'tokens'):a,P.bg);
  });
  // Extend the normalized panel's compute knee as a guide only once described.
  const roof=on(b,'roof'),kx=origins[1]+550*knee;
  line(g,kx,625,kx,625-269*ffn(knee),P.axis,roof,1.5,true);
  ink(g,'算力屋顶',kx-174,395,24,roof,P.bg);
  widths.forEach((ep,j)=>{
    const x=277+175*j,a=j===2?on(b,'ep32'):on(b,'width');
    g.dot(x,747,7,colors[j],a); ink(g,'EP'+ep,x+27,747,26,a,P.bg,'left');
  });
  const half=on(b,'half'),small=on(b,'smaller'),sweet=on(b,'sweet',21), prior=off(b,'sweet');
  ink(g,'每专家上限相同',1012,730,26,on(b,'zero')*prior,P.bg);
  ink(g,'½ 交叉时间',1278,730,26,half*prior,P.bg);
  ink(g,'微批缩小',1529,730,26,small*prior,P.bg);
  ink(g,'EP16  ·  保住注意力饱和区',1280,730,31,sweet,P.bg);
  ink(g,'MiniMax-M4 §3.3.3 · Fig 12 & Eq 19–20',1720,786,18,paper,P.axis,'right','source');
};
