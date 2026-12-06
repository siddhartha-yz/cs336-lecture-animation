import {Clock, Stage, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {keys, heading, tag, wire, luggage, outline} from './drawing';

export function conversation(g: Stage,b: Clock) {
  const vector=b.fade('vector',.8),score=b.fade('score'),ask=b.fade('question'),vlm=b.fade('vlm');
  heading(g,'从相似度到回答','CLIP  /  SigLIP');
  // A pair of normalized vectors ends at a scalar. The VLM has a sequence output.
  g.rect([230,185,475,495],P.axis,2,1,true);
  g.text('图文配对',272,238,30,'anchor',{align:'left'});
  const x=336,y=466;
  g.line([x-32,y,x+299,y],P.axis,2,1,true);
  g.line([x,y+23,x,y-170],P.axis,2,1,true);
  g.line([x,y,x+210,y-141],P.cyan,5,.48+.52*vector,true);
  g.line([x,y,x+249,y-48],P.purple,5,.48+.52*vector,true);
  const endX=x+210,endY=y-141,project=(210*249+141*48)/(249*249+48*48);
  g.line([endX,endY,x+project*249,y-project*48],P.gold,2,score,false,false,true);
  g.text('s = v · t',465,554,43,'formula',{color:P.gold});
  g.text('只能输出分数',465,624,27,'anchor',{a:ask});
  g.text('视觉语言模型',828,231,33,'anchor',{align:'left',a:.46+.54*vlm});
  g.text('LLaVA  /  Qwen',1648,232,34,'formula',{align:'right',a:b.fade('family')});
  g.line([825,286,1676,286],P.axis,2,1,false,true);
  const vision=b.fade('vision'),language=b.fade('language'),stitch=b.fade('stitch');
  const wX=mix(1141,1105,stitch),llmX=mix(1412,1376,stitch);
  g.glass([820,363,223,164],P.cyan,.40+.60*vision);
  g.text('视觉编码器',931,414,30,'anchor');
  for(let i=0;i<5;i++)g.data([851+i*35,460,19,38],P.cyan,.45+.45*vision);
  wire(g,1062,443,wX-16,443,P.gold,stitch);
  g.glass([wX,381,188,128],P.gold,.4+.6*stitch);
  g.text('连接器',wX+94,445,30,'anchor');
  wire(g,wX+207,443,llmX-15,443,P.gold,stitch);
  g.glass([llmX,363,250,164],P.purple,.4+.6*language);
  g.text('语言模型',llmX+125,414,30,'anchor');
  for(let i=0;i<5;i++)g.line([llmX+39+i*40,472,llmX+60+i*40,472],P.purple,7,.55+.45*language);
  g.line([llmX+124,550,llmX+124,591],P.purple,2,stitch,true);
  g.text('生成回答',llmX+124,640,32,'anchor',{a:stitch});
  keys(g,[['从配到答 · Matching to Conversation',P.cyan,ask],
    ['2 大谱系 · LLaVA & Qwen Families',P.purple,b.fade('family')],['模块缝合 · Stitch Pretrained Parts',P.gold,stitch]]);
}

export function teacher(g: Stage,b: Clock) {
  const boot=b.fade('boot'),coco=b.fade('coco'),boxes=b.fade('boxes'),teacherOn=b.fade('teacher');
  heading(g,'Visual Instruction Tuning','Haotian Liu et al., 2023');
  const x=239,y=267,w=388,h=291;
  g.text('MS COCO',x,207,31,'formula',{align:'left'});
  luggage(g,x,y,w,h,(.46+.54*b.fade('paper',1.1))*(.85-.56*boot));
  // Clip diagonal threads analytically to the original pixel window.
  for(let u=-h;u<w;u+=21){
    const l=Math.max(0,u),r=Math.min(w,u+h);
    g.line([x+l,y+l-u,x+r,y+r-u],P.gloss,2,.26*boot);
  }
  for(const [l,t,r,d,color,cue] of [
    [.681,.242,.774,.694,P.green,'person'],[.384,.696,.485,.914,P.purple,'backpack'],
  ] as const){
    g.rect([x+w*l,y+h*t,w*(r-l),h*(d-t)],color,3,b.fade(cue));
  }
  g.text('像素遮挡',x+w/2,613,29,'anchor',{a:boot});
  g.text('人工标注',1009,208,31,'anchor');
  g.rect([702,260,614,319],P.purple,2,.64,true);
  g.text('人在车旁装行李',735,305,29,'sample',{align:'left',a:.3+.7*b.fade('captions')});
  g.line([731,348,1285,348],P.axis,2);
  g.text('person',734,401,28,'formula',{align:'left',color:P.green,a:.4+.6*boxes});
  g.text('(0.681, 0.242, 0.774, 0.694)',1279,402,24,'formula',{align:'right',a:.3+.7*boxes});
  g.text('backpack',734,491,28,'formula',{align:'left',color:P.purple,a:.4+.6*boxes});
  g.text('(0.384, 0.696, 0.485, 0.914)',1279,492,24,'formula',{align:'right',a:.3+.7*boxes});
  wire(g,1338,418,1425,418,P.purple,teacherOn);
  g.glass([1448,322,234,194],P.purple,.56+.44*teacherOn);
  g.text('GPT-4',1565,369,41,'formula');
  // Blindfold with tied ends, attached to the teacher rather than to the image labels.
  outline(g,[[1480,437],[1527,449],[1600,449],[1643,436],[1630,467],[1513,467],[1480,437]],P.white,3);
  g.text('只读文字',1565,563,27,'anchor',{a:boot});
  g.line([240,668,1681,668],P.axis,1.5,.8,false,true);
  g.text('CLIP',243,711,30,'formula',{align:'left',color:P.cyan,a:.35+.65*b.fade('clip')});
  wire(g,360,711,469,711,P.gold,b.fade('vicuna'));
  g.text('Vicuna',505,711,30,'formula',{align:'left',color:P.purple,a:.35+.65*b.fade('vicuna')});
  g.text('Llama  +  ShareGPT',1650,711,28,'formula',{align:'right',a:b.fade('tune')});
  keys(g,[['蒙眼教师 · Text-Only GPT-4 Teacher',P.purple,teacherOn],
    ['框与配文 · COCO Captions & Boxes',P.green,coco],['开源底座 · CLIP + Vicuna',P.cyan,b.fade('vicuna')]]);
}

export function instructions(g: Stage,b: Clock) {
  const total=b.fade('total'),attach=b.fade('attach',1.2),student=b.fade('student');
  heading(g,'视觉指令数据','MS COCO  ×  GPT-4');
  g.text('教师读取文字标注',243,212,31,'anchor',{align:'left',a:.4+.6*b.fade('boxes')});
  g.text('158K',976,213,52,'number',{align:'right',color:P.gold,a:.25+.75*total});
  g.line([243,259,991,259],P.axis,2,1,false,true);
  g.text('GPT-4',722,216,30,'formula',{color:P.purple,a:b.fade('teacher')});
  const data=[['多轮对话',58,'dialogue',P.cyan],['详尽描述',23,'detail',P.green],['复杂推理',77,'reason',P.purple]] as const;
  for(const [i,[name,count,cue,color]] of data.entries()){
    const y=306+i*100,t=b.fade(cue,.8),w=424*count/77;
    g.text(name,244,y+23,29,'anchor',{align:'left'});
    g.rect([424,y,424,46],P.axis,1.5,.52);
    g.data([424,y,w*(.07+.93*t),46],color,.30+.58*t);
    g.text(count+'K',966,y+23,36,'number',{align:'right',color,a:.38+.62*t});
  }
  g.line([239,602,991,602],P.axis,2,1,false,true);
  g.text('58K + 23K + 77K = 158K',612,665,37,'formula',{a:total});
  // The original image bypasses the teacher. Only the new Q/A travels back to it.
  g.path([[995,436],[1050,436],[1050,238],[1180,238]],P.gold,3,.22+.78*attach);
  g.line([1180,238,1228,238],P.gold,3,attach,true);
  tag(g,'合成问答',1251,201,279,P.purple,.44+.56*attach,31);
  g.line([1390,288,1390,325],P.gold,2,attach,true);
  luggage(g,1187,348,401,212,.24+.52*b.fade('photo')+.24*b.fade('pixels'));
  g.text('原始 COCO 照片',1388,600,26,'anchor');
  wire(g,1388,636,1388,668,P.gold,student);
  g.text('看图回答的学生',1388,711,30,'anchor',{a:.28+.72*student});
  keys(g,[['3 类合成 · 58K + 23K + 77K = 158K',P.gold,total],
    ['回挂原图 · Re-Attach Real Pixels',P.green,attach],['师生分流 · Teacher Text vs. Student Image',P.purple,b.fade('compare')]]);
}

