import {anchor, box, cross, mix, note, P, type Painter, type Point} from './drawing';

export const alignment: Painter = (g,b) => {
  anchor(g,222,116,'现成读者 · Pretrained Frozen Reader',P.purple);
  note(g,422,235,'视觉向量',31);
  note(g,870,235,'适配器',31);
  note(g,1423,235,'冻结的文本嵌入空间',31);
  const frozen=b.fade('frozen'), train=b.fade('adapter',2.6), aligned=b.fade('translate',3.8);
  const reader=b.fade('reader',1.2);
  g.glass([1171,301,515,277],P.purple,.56+.44*reader);
  const targets: Point[]=[[1294,376],[1428,499],[1575,387]];
  // A fixed set of reference vectors stays in place as the projected vectors rotate into register.
  for(const [i,[x,y]] of targets.entries()){
    const theta=[-.72,.47,-1.2][i], c=Math.cos(theta), s=Math.sin(theta);
    g.line([x-35*c,y-35*s,x+35*c,y+35*s],P.white,3,.6+.4*frozen,true,true);
    const angle=mix(theta+1.55,theta,aligned);
    const k=Math.sin((1-aligned)*Math.PI/2);
    const cx=x-26*s*k, cy=y+26*c*k;
    g.line([cx-35*Math.cos(angle),cy-35*Math.sin(angle),cx+35*Math.cos(angle),cy+35*Math.sin(angle)],
      P.cyan,3,train,true,true);
  }
  const inputs=[-.5,.87,-1.38];
  inputs.forEach((t,i)=>{
    const x=272+i*134,y=441;
    g.line([x-40*Math.cos(t),y-40*Math.sin(t),x+40*Math.cos(t),y+40*Math.sin(t)],P.cyan,5,1,true,true);
  });
  g.line([608,438,733,438],P.cyan,3,.83,true,true);
  const gear:Point[]=[];
  const spin=train*1.65+aligned*.8;
  for(let i=0;i<=80;i++){
    const theta=i*Math.PI/40+spin, r=i%4===1||i%4===2?89:73;
    gear.push([870+r*Math.cos(theta),438+r*Math.sin(theta)]);
  }
  g.path(gear,P.gold,4,1,true);
  g.text('W',870,438,51,'formula',{font:'math'});
  g.line([988,438,1143,438],P.green,3,.65+.35*aligned,true,true);
  anchor(g,223,662,'固定预算 · Fixed 67B Token Budget',P.gold);
  anchor(g,1118,662,'无自停闸 · No Adaptive Threshold',P.coral);
  const consumed=b.fade('fixed',2.3), next=b.fade('next',.8);
  g.rect([227,729,754,40],P.white,1.5,1,true);
  g.data([227,729,754*consumed,40],P.gold,.88*consumed);
  note(g,238,812,'0',26);
  note(g,916,812,'67B tokens',27,b.fade('budget'));
  cross(g,1162,749,17,b.fade('threshold'));
  note(g,1360,749,'自适应完美阈值',26,b.fade('threshold'));
  box(g,1514,711,156,76,'S1',P.green,next,32);
};

export const parameters: Painter = (g,b) => {
  anchor(g,222,105,'1000 倍反差 · 72.7B LM vs. 72.0M MLP',P.gold);
  g.text('LLaVA-OneVision   /   Table 1（非 Qwen3）',1687,105,29,'source',{align:'right',a:.53+.47*b.fade('table')});
  const baseline=678, h=384, lm=b.fade('lm',1.7), mlp=b.fade('projector',1.2), vit=b.fade('vit');
  // Left: one linear axis in billions. Dashed cap for ViT denotes an upper bound.
  for(const v of [0,36,72]){
    const y=baseline-h*v/72.7;
    g.line([316,y,1063,y],P.axis,1.4,.8,false,true);
    note(g,251,y,v+'B',25);
  }
  g.data([376,baseline-h*lm,168,h*lm],P.purple,.89*lm);
  note(g,460,baseline-h*lm-40,'72.7B',36,lm);
  const cap=h/72.7;
  g.rect([631,baseline-cap,158,cap],P.cyan,1.5,vit,true,true);
  note(g,710,618,'<1B',32,vit);
  const projectorHeight=cap*.072;
  g.data([873,baseline-projectorHeight,143,projectorHeight],P.gold,.92*mlp);
  note(g,945,618,'72.0M',32,mlp);
  ['语言底座','ViT','投影器'].forEach((s,i)=>note(g,[460,710,945][i],726,s,28));
  g.line([1111,223,1111,726],P.axis,1.5,1,false,true);
  anchor(g,1161,231,'视觉局感 · Sub-Billion Patch ViT',P.cyan);
  const patches=b.fade('patches',1.3);
  for(let i=0;i<5;i++)for(let j=0;j<3;j++){
    const x=1190+i*85,y=302+j*63;
    // A single contour crosses the patch boundaries.
    const selected=i===2&&j===1;
    g.glass([x,y,77,55],P.cyan,.41+(selected?.59*patches:.13));
    const localY=28+14*Math.sin(i*1.17);
    if(j===1)g.path([[x+5,y+localY],[x+37,y+24],[x+72,y+28+14*Math.sin((i+1)*1.17)]],P.white,2,.8,true);
  }
  note(g,1401,540,'局部图块感知',27,patches);
  note(g,1409,632,'语言底座',28,b.fade('knowledge'));
  note(g,1409,695,'世界知识与逻辑推理',31,b.fade('knowledge'));
  anchor(g,224,821,'数据参考 · LLaVA & AI2 Molmo',P.green,.48+.52*b.fade('open'));
  g.line([837,821,1094,821],P.green,2,b.fade('llava'),true);
  note(g,1375,821,'开放的多模态训练数据',28,b.fade('molmo'));
};
