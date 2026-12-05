import {P, Clock, Stage, anchor, disk, enter, mix, ring, sheet, text, wire, type Point} from './ink';

export function context(g:Stage,b:Clock){
  const sft=enter(b,'sft'),overlap=enter(b,'overlap'),phase=enter(b,'phase');
  const left=615,right=1292,cy=453,rx=381,ry=247;
  ring(g,left,cy,rx,ry,P.purple);
  ring(g,right,cy,rx,ry,P.cyan);
  anchor(g,'行为监督 · Long-CoT SFT',left,315,22);
  anchor(g,'窗口扩展 · Long-Context Extension',right,315,22);
  text(g,'R1  /  Kimi k1.5',left,389,31,mix(.65,1,sft),P.purple);
  // A reasoning trace has ordered steps. Only the lens participates in both sets.
  const chain:Point[]=[[360,487],[436,487],[487,448],[548,448],[616,514],[694,514],[748,479],[810,479]];
  wire(g,chain,P.purple,b.frame,sft);
  chain.forEach(([x,y],i)=>{if(i%2===0)disk(g,x,y,7,P.purple);});
  text(g,'示范推导行为',left,577,26);
  const lensX=(left+right)/2;
  const lensH=ry*Math.sqrt(1-((right-left)/(2*rx))**2);
  for(let j=-4;j<=4;j++){
    const dy=j*lensH/5;
    const halfWidth=rx*Math.sqrt(1-(dy/ry)**2)-(right-left)/2;
    g.line([lensX-halfWidth,cy+dy,lensX+halfWidth,cy+dy],P.gold,3,overlap,false,true);
  }
  g.line([lensX,cy+lensH+9,lensX,674],P.gold,2,overlap);
  text(g,'长推导也可作原料',lensX,716,23,overlap,P.gold);
  const materials=[
    ['整本书籍','books',P.gold],['完整代码库','repos',P.lightCyan],['合成长文','synthetic',P.green],
  ] as const;
  materials.forEach(([name,cue,color],i)=>{
    const y=381+i*81,a=mix(.59,1,enter(b,cue));
    g.glass([1141,y,301,58],color,a);
    if(i===1)sheet(g,1166,y+8,33,41,color,a);
    else if(i===0){
      g.rect([1163,y+12,40,34],color,2,a);
      g.line([1171,y+12,1171,y+46],color,3,a);
    }else for(let j=0;j<3;j++)g.data([1163,y+12+j*12,39-j*4,6],color,a);
    text(g,name,1325,y+29,24);
  });
  anchor(g,'多元长料 · Books, Code & Synthetic',1315,770,27);
  text(g,'窗口扩展先于 RLHF 或推理 RL',592,770,25,phase,P.gloss);
}

function bucket(g:Stage,x:number,y:number,color:string,items:string[],level:number){
  const w=426;
  g.path([[x-w/2,y],[x-w/2+38,y+145],[x+w/2-38,y+145],[x+w/2,y]],color,4,1,true);
  g.line([x-w/2-9,y,x+w/2+9,y],color,3,.88,false,true);
  const pitch=items.length===3 ? 119 : 156;
  items.forEach((item,i)=>{
    const cx=x+(i-(items.length-1)/2)*pitch;
    const yy=mix(y-52,y+68,level);
    g.glass([cx-pitch*.42,yy-22,pitch*.84,44],color,mix(.68,1,level));
    text(g,item,cx,yy,22);
  });
  g.data([x-145,y+114,290,12],color,mix(.55,1,level));
}

export function closing(g:Stage,b:Clock){
  const serial=enter(b,'serial'),split=enter(b,'buckets'),reason=enter(b,'reason',100),general=enter(b,'rlhf',68);
  text(g,'Qwen3',950,155,43);
  const stages=[436,771,1106,1441];
  for(let i=0;i<3;i++)g.line([stages[i]+86,247,stages[i+1]-86,247],P.axis,3,1,false,true);
  stages.forEach((x,i)=>{
    const color=[P.gloss,P.green,P.gloss,P.purple][i];
    const emphasized=i===1||i===3;
    g.glass([x-86,220,172,54],color,emphasized ? 1 : .69);
    text(g,'第 '+(i+1)+' 阶段',x,247,26,1,color);
  });
  // Stage 1 and Stage 3 are landmarks only. The lecture assigns the buckets to 2 and 4.
  wire(g,[[771,275],[771,354],[840,394],[840,420]],P.green,b.frame,split);
  wire(g,[[1441,275],[1441,354],[1440,394],[1440,420]],P.purple,b.frame,split,.4);
  text(g,'逐科串行',394,387,29);
  const subjects=['数学','编程','化学'];
  subjects.forEach((name,i)=>{
    const y=468+i*74;
    g.glass([325,y-22,139,44],P.gloss,.76);
    text(g,name,394,y,23);
    if(i<2)g.line([394,y+25,394,y+47],P.gloss,2.5,.86,true);
  });
  g.line([477,435,477,647],P.coral,4,serial);
  g.path([[464,530],[491,557]],P.coral,4,serial,true);
  g.path([[491,530],[464,557]],P.coral,4,serial,true);
  text(g,'遗忘风险',394,704,24,serial,P.coral);
  anchor(g,'第 2 阶段推理共训桶 · Reasoning RL',840,452,22);
  anchor(g,'第 4 阶段通用终局桶 · General RLHF',1440,452,22);
  bucket(g,840,570,P.green,['数学','编程','理科'],reason);
  bucket(g,1440,570,P.purple,['语气','健谈程度'],general);
  anchor(g,'现实分桶 · Practical 2-Bucket Split',1127,786,30);
}
