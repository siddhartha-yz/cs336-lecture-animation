import {anchor, box, cross, curve, film, mix, note, P, type Painter, type Stage} from './drawing';

// The fork has the same ports and endpoints on both sides of the question hold.
function fork(g: Stage, upper: number, lower: number) {
  curve(g,[949,447],[1052,447],[1123,327],P.purple,upper);
  g.line([1123,327,1238,327],P.purple,3,upper,true,true);
  curve(g,[949,447],[1052,447],[1123,566],P.cyan,lower);
  g.line([1123,566,1238,566],P.cyan,3,lower,true,true);
  box(g,1264,272,416,110,'输出文字',P.purple,upper,37);
  box(g,1264,511,416,110,'输出视频',P.cyan,lower,37);
}

export const question: Painter = (g,b) => {
  const ask=b.fade('ask',.85);
  g.text('在 LLaVA 与 Qwen3-VL 这类视觉语言架构里，模型究竟是如何决定自己该输出文字还是输出视频的呢？',
    960,104,30,'question',{a:ask});
  anchor(g,224,218,'输出猜想 · Text or Video Output',P.purple);
  anchor(g,974,218,'谁当裁判 · Medium Selector',P.gold);
  box(g,223,369,504,156,'Qwen3-VL',P.purple,.84,52);
  note(g,473,587,'解码器',30);
  g.line([750,447,847,447],P.purple,4,1,true,true);
  const judge=b.fade('judge',1.15);
  const r=mix(37,50,judge);
  g.path([[908,447-r],[908+r,447],[908,447+r],[908-r,447],[908,447-r]],P.gold,3,.5+.5*judge,true);
  g.text('?',908,446,41,'question',{color:P.gold,a:.6+.4*judge});
  fork(g,.48+.52*b.fade('text'),.48+.52*b.fade('fork'));
  g.path([[223,660],[223,706],[1680,706],[1680,660]],P.axis,2,.8,true);
  anchor(g,224,777,'架构边界 · What Can VLMs Emit',P.green,.7+.3*b.fade('decide'));
};

export const target: Painter = (g,b) => {
  const reject=b.fade('reject',1.1), input=b.fade('input',1.2), output=b.fade('text',1);
  anchor(g,224,142,'输入多模 · Multimodal Input Only',P.cyan);
  anchor(g,969,142,'纯文解码 · Always Generates Text',P.purple);
  g.glass([223,230,326,395],P.cyan,.65);
  film(g,256,267,119,97,.2,.6+.4*input);
  film(g,396,267,119,97,.72,.6+.4*input);
  note(g,386,409,'图像 / 视频',27);
  box(g,254,483,264,77,'提问文本',P.purple,.75,26);
  g.line([572,447,640,447],P.cyan,3,1,true,true);
  box(g,663,390,252,114,'Qwen3-VL',P.purple,1,35);
  fork(g,.65+.35*output,1-.79*reject);
  cross(g,1212,566,20,reject);
  anchor(g,224,702,'逐词监督 · Supervised Target Tokens',P.gold,.55+.45*b.fade('objective'));
  note(g,379,800,'数据集回答',30,b.fade('supervise'));
  const words=['The','ball','moves','.'];
  words.forEach((s,i)=>{
    const t=b.fade('dataset',1.55), p=mix(.25,.95,Math.min(1,Math.max(0,t*4-i)));
    box(g,634+i*159,762,130,76,s,P.purple,p,32);
  });
  note(g,1500,800,'交叉熵',30,b.fade('entropy'));
};

export const loading: Painter = (g,b) => {
  anchor(g,223,116,'异步重载 · Async Video I/O Pipeline',P.cyan);
  anchor(g,1022,116,'权重调衡 · Mixture & Sqrt Weights',P.green);
  g.line([970,189,970,748],P.axis,1.5,1,false,true);
  const async=b.fade('async',1.5), busy=b.fade('overlap',1.35);
  note(g,570,217,'磁盘解码与计算',32);
  note(g,570,283,'时间 →',24);
  const start=349, block=94;
  for(let lane=0;lane<2;lane++){
    const y=349+lane*127, color=lane?P.purple:P.cyan;
    note(g,269,y+34,lane?'GPU':'I/O',31);
    g.line([start,y+78,918,y+78],P.axis,1.5,1,false,true);
    for(let i=0;i<3;i++){
      // Load A before compute A. With prefetch, load B coincides with compute A.
      const x=start+(i*mix(2,1,async)+lane)*block;
      box(g,x,y,block-22,67,['A','B','C'][i],color,.58+.42*b.fade(lane?'overlap':'decode'),23);
    }
  }
  g.path([[start+block,602],[start+block,626],[start+3*block,626],[start+3*block,602]],P.gold,2,busy,true);
  note(g,569,692,'预取下一批视频',27,busy);
  const mixOn=b.fade('mix'), sq=b.fade('root'), weight=b.fade('weights');
  film(g,1035,224,146,106,.36,.64+.36*mixOn);
  g.glass([1297,232,320,90],P.gold,.43+.57*sq);
  g.tex('\\frac{\\sum L(i)}{\\sqrt{n}}',1297+160,232+45,30,'formula',{a:.43+.57*sq});
  g.line([1205,277,1272,277],P.cyan,3,1,true,true);
  note(g,1110,387,'视频样本',27);
  note(g,1457,387,'样本内重加权',27);
  g.path([[1457,424],[1457,458],[1328,458],[1328,484]],P.green,3,weight,true);
  box(g,1114,511,426,73,'数据混合权重',P.green,.42+.58*weight,30);
  // Repeated text lines depict a corpus; their widths do not encode mixture percentages.
  const base=b.fade('base',1.4);
  for(let j=0;j<5;j++){
    const y=626+j*22;
    g.line([1042,y,1042+(458+115*Math.cos(j*1.44))*base,y],P.purple,7,base,false,true);
  }
  anchor(g,1019,794,'文本浩瀚 · Tens of Trillions Base',P.purple,.55+.45*b.fade('vast'));
};
