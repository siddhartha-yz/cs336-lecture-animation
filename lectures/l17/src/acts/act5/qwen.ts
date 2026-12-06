import {type Painter, type Point, Stage, P, mix, motion, anchor, arrow, caption, formula,
  grid, landscape, line, lock, register, weights} from './drawing';

export const querySlots: Painter = (g,b) => {
  const tower=motion(b,'tower'), att=motion(b,'attention'), pos=motion(b,'position');
  const compress=motion(b,'compress',145), slots=motion(b,'slots');
  register(g,'Qwen-VL','Jinze Bai et al., 2023');
  const xs=[438,926,1442];
  anchor(g,'开源视觉塔 · OpenCLIP ViT-bigG/14',xs[0],243,P.cyan);
  anchor(g,'交叉注意 · 1-Layer Cross-Attention',xs[1],243,P.gold);
  anchor(g,'定长压缩 · Fixed 256 Query Slots',xs[2],243,P.purple);
  landscape(g,230,355,322,161);
  landscape(g,365,565,140,100);
  grid(g,230,355,322,161,12,6,P.white,.35*tower);
  grid(g,365,565,140,100,7,5,P.white,.45*tower);
  // Trace the two possible input routes during the lineage introduction.
  const trace=motion(b,'generations',177);
  for(const [sx,sy] of [[577,435],[535,615]]){
    const u=Math.min(1,2*trace),v=Math.max(0,2*trace-1);
    g.dot(mix(mix(sx,648,u),742,v),mix(sy,500,v),5,P.cyan,
      motion(b,'lineage')*(1-tower),true);
  }
  const entries: Point[]=[[577,435],[535,615]];
  for(const [x,y] of entries) {
    g.path([[x,y],[648,y],[742,500]],P.cyan,2,.78,true);
  }
  // Attention filaments converge on the same set of learned queries for both crops.
  for(let i=0;i<9;i++){
    const y=341+41*i, end=429+19*i;
    const pts: Point[]=[[757,y],[841,y],[1000,end],[1092,end]];
    g.path(pts,i===4?P.gold:P.axis,2,.75,true);
    const x=mix(841,1000,compress), cy=mix(y,end,compress);
    g.dot(x,cy,4,P.gold,att,true);
  }
  grid(g,803,705,54,54,3,3,P.gold,pos);
  caption(g,'2D 位置嵌入',974,732,25,P.white,pos);
  arrow(g,1119,505,1211,P.gold);
  g.glass([1266,332,356,356],P.purple,.55);
  grid(g,1266,332,356,356,16,16,P.lightCyan,.68);
  for(let i=0;i<16;i++){
    const x=1277+i*22.25;
    g.dot(x,343+22.25*(i%4),3.4,P.gold,slots);
  }
  g.tex('16 \\times 16 = 256',1444,746,41,'formula',{color:P.gold,a:slots});
  caption(g,'输出槽位数，非向量维度',1444,806,25,P.white,slots);
  caption(g,'同图，不同输入尺寸',418,750,27,P.white,motion(b,'lineage'));
};

export const markup: Painter = (g,b) => {
  register(g,'Qwen-VL  /  HTML','Qwen-VL  §2');
  const tags=['img','box','ref'], colors=[P.cyan,P.green,P.purple];
  const labels=['图像边界 · img Visual Span','坐标边界 · box Coordinates','指代边界 · ref Target Text'];
  const centers=[456,960,1464], data=['视觉向量','(x₁, y₁), (x₂, y₂)','Spider-Man'];
  const restore=motion(b,'restore',112);
  const scan=mix(228,1685,motion(b,'brackets',220));
  const lit=[motion(b,'image'),motion(b,'box'),motion(b,'ref')];
  line(g,[218,350],[1702,350],P.gloss,.78);
  line(g,[scan,265],[scan,344],P.gold,motion(b,'hidden')*(1-motion(b,'image')),3);
  centers.forEach((x,i)=>{
    const a=lit[i], ink=colors[i], tag=tags[i];
    anchor(g,labels[i],x,205,ink);
    // The missing angle brackets return at either side of a payload in one stream.
    caption(g,'<'+tag+'>',x-135,305,28,ink,restore);
    caption(g,'</'+tag+'>',x+135,305,28,ink,restore);
    g.glass([x-70,279,140,52],ink,.22+.78*a);
    if(i===0){
      for(let j=0;j<7;j++)
        line(g,[x-45+j*15,313],[x-45+j*15,299-6*Math.sin(j)],P.white,a,3);
    }else{
      caption(g,i===1?'x, y':'name',x,305,23,P.white,a);
    }
    line(g,[x,350],[x,417],ink,.28+.72*a);
    g.glass([x-205,441,410,206],ink,.36+.45*a);
    if(i===0){
      landscape(g,x-77,467,154,78,.88);
    }else if(i===1){
      g.rect([x-68,470,136,74],P.green,2.5,.8,true);
      g.dot(x-68,470,5,P.gold,1);g.dot(x+68,544,5,P.gold,1);
    }else{
      formula(g,'ref',x,512,46,P.purple);
    }
    caption(g,data[i],x,600,29);
  });
  const stream=motion(b,'stream',90);
  g.path([[456,675],[456,716],[1464,716],[1464,675]],P.gloss,2,stream,true);
  caption(g,'单条文本流',960,778,30,P.white,stream);
};

// One encoder and one adapter are adjusted together. Show their moving weights
// alongside the language model's fixed reference, then compare the LLaVA tower.
export const freezeFirst: Painter = (g,b) => {
  register(g,'Qwen-VL  /  训练起点','LLaVA   ×   Qwen-VL');
  anchor(g,'14 亿对 · ~1.4B Cleaned Pairs',489,224,P.cyan);
  anchor(g,'视觉热身 · Train Vision + Adapter',955,224,P.gold);
  anchor(g,'语言先锁 · Freeze Language First',1453,224,P.green);
  const pairs=motion(b,'pairs'), frozen=motion(b,'freeze'), vision=motion(b,'vision',260), adapter=motion(b,'adapter',260);
  // A matched thumbnail and a tiny typeset text sample are the unit of pretraining.
  landscape(g,245,316,172,97);
  for(let i=0;i<3;i++)line(g,[450,336+i*27],[573-i*21,336+i*27],P.purple,.85,4);
  formula(g,'× 1.4B',725,365,43,P.gold,pairs);
  caption(g,'清洗网页图文对',489,466,25,P.white,pairs);
  // The update arrow is severed at the fixed language reference.
  const update=motion(b,'vision',120);
  const points: Point[]=[[865,366],[1015,366],[1130,366]];
  g.path(points,P.cyan,2.5,.32+.68*pairs,true);
  g.dot(mix(865,1130,update),366,5,P.gold,pairs,true);
  weights(g,1160,328,154,70,vision*4,P.cyan,.4+.6*vision);
  line(g,[1350,366],[1434,366],P.gloss,.6);
  lock(g,1480,366,frozen);
  line(g,[205,516],[1715,516],P.axis);
  const xs=[365,686,1007], colors=[P.cyan,P.gold,P.purple];
  const phases=[vision*4+motion(b,'warm',140)*2,adapter*4,0];
  caption(g,'Qwen-VL',337,561,30);
  ['视觉编码器','交叉注意力适配器','语言模型'].forEach((name,i)=>{
    const x=xs[i];
    g.glass([x-141,610,282,146],colors[i],.74);
    weights(g,x-109,637,162,67,phases[i],colors[i]);
    if(i===2)lock(g,x+87,666,frozen);
    caption(g,name,x,808,28);
  });
  line(g,[1183,550],[1183,822],P.axis);
  caption(g,'LLaVA',1456,560,32,P.white,.52+.48*motion(b,'llava'));
  g.rect([1258,610,396,146],P.green,2,.85,true);
  weights(g,1296,634,182,71,0,P.cyan);
  lock(g,1575,668,.3+.7*motion(b,'lock'));
  caption(g,'阶段 1–2 · 视觉塔冻结',1456,807,26);
};

function parameterRow(g: Stage,x: number,y: number,w: number,name: string,
  ink: string,phase: number,frozen = 0) {
  g.text(name,x,y,27,'anchor',{align:'left'});
  const right=x+w;
  weights(g,right-162,y-24,110,48,phase,ink);
  if(frozen>0)lock(g,right-14,y,frozen);
}

export const changeTraining: Painter = (g,b) => {
  register(g,'Qwen-VL  /  训练配方','224 px   →   448 px');
  const size=mix(92,184,motion(b,'large',81)), full=motion(b,'unlock',190);
  anchor(g,'提清翻倍 · 224×224 → 448×448',478,230,P.cyan);
  anchor(g,'全参多任务 · Stage II Full Params',983,230,P.gold);
  anchor(g,'对话收官 · Stage III Freeze Vision',1488,230,P.green);
  const x=468-size/2,y=488-size/2;
  g.rect([376,396,184,184],P.axis,1.6,1,true,true);
  landscape(g,x,y,size,size);
  grid(g,x,y,size,size,8,8,P.white,.25);
  formula(g,'224 × 224',468,657,36,P.white,1-motion(b,'large'));
  formula(g,'448 × 448',468,657,36,P.white,motion(b,'large'));
  caption(g,'VQA   /   图表   /   OCR',468,745,29,P.white,motion(b,'tasks'));
  [704,1220].forEach(v=>line(g,[v,340],[v,800],P.axis));
  const names=['视觉编码器','适配器','语言模型'], colors=[P.cyan,P.gold,P.purple];
  const tune=motion(b,'tune',215), freeze=motion(b,'freeze');
  names.forEach((name,i)=>{
    const yy=398+125*i;
    parameterRow(g,760,yy,376,name,colors[i],full*(3+i));
    parameterRow(g,1262,yy,390,name,colors[i],i?tune*(4+i):0,i===0?freeze:0);
  });
  caption(g,'端到端联合训练',960,757,27,P.white,full);
  caption(g,'指令微调',1463,757,27,P.white,motion(b,'instruction'));
};
