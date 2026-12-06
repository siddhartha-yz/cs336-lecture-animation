import {mix, type Stage, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchor, exposure, lattice, math, on, progressBetween, wire, type Painter} from './objects';

export const sampledFilm:Painter=(g,b)=>{
  const repeats=on(b,'redundant',79),sample=on(b,'sample',65),cap=on(b,'cap');
  anchor(g,471,120,'32 帧 · Up to 32 Video Frames');
  const x0=219, span=1484;
  for(const y of [188,360]){
    g.line([x0,y,x0+span,y],P.gloss,2,1,false,true);
    for(let k=0;k<38;k++)g.rect([x0+10+39*k,y===188?197:339,13,10],P.gloss,1,.75);
  }
  for(let i=0;i<12;i++){
    const select=i%3===0;
    const x=x0+12+i*122,y=220;
    const phase=(i-i%3)/11;
    exposure(g,[x,y,111,105],phase,select?.92:mix(.87,.22,repeats),select?P.cyan:P.gloss);
    if(select)g.line([x+5,373,x+106,373],P.gold,4,sample);
  }
  g.line([x0,438,x0+span,438],P.axis,1.5,1,false,true);
  for(let k=0;k<32;k++){
    const x=x0+14+k*(span-28)/31;
    g.line([x,425,x,449],P.gloss,1.5,1);
    g.dot(x,438,5,P.gold,cap);
  }
  g.text('32 帧上限 ≠ 32 秒上限',1491,120,27,'number',{a:on(b,'units')});
  anchor(g,571,507,'每帧压缩 · 196 Tokens per Frame');
  const reduce=on(b,'reduce',85);
  const grid=(box:Bounds,n:number,a:number)=>{
    lattice(g,box,n,n,P.cyan,a);
    const [x,y,w,h]=box;
    g.path([[x+.08*w,y+.80*h],[x+.29*w,y+.47*h],[x+.42*w,y+.60*h],[x+.65*w,y+.28*h],[x+.91*w,y+.62*h]],P.white,3,a);
  };
  grid([272,552,188,188],27,.83);
  wire(g,[[484,645],[591,645]],P.green,reduce);
  grid([616,563,167,167],14,.3+.7*reduce);
  g.tex('27^2 = 729',366,791,32,'formula');
  g.tex('14^2 = 196',699,791,32,'formula',{a:on(b,'perFrame')});
  g.line([893,543,893,795],P.axis,2,.8,false,true);
  anchor(g,1325,543,'总量对齐 · 32×196 = 6,272');
  g.tex('32 \\times 196 = 6{,}272',1325,621,48,'formula',{a:on(b,'total'),color:P.gold});
  // Both bars use the single-image ceiling as their common unit.
  const compare=on(b,'compare',68);
  g.text('视频',1039,696,23,'anchor',{a:compare,align:'right'});
  g.text('单图',1039,749,23,'anchor',{a:compare,align:'right'});
  g.data([1066,689,554*6272/7290,14],P.cyan,compare*.86);
  g.data([1066,742,554,14],P.green,compare*.86);
  g.text('长上下文',1338,817,27,'anchor',{a:on(b,'long')});
};

function taskSpecimen(g:Stage,i:number,x:number,y:number,a:number) {
  if(i===0){
    exposure(g,[x,y,107,91],.3,a);
    math(g,x+148,y+45,'?',54,a,P.gold);
  }else if(i===1){
    lattice(g,[x,y+3,171,86],4,3,P.cyan,a);
    for(let c=0;c<4;c++)g.data([x+10+c*42.75,y+12,24,10],P.cyan,a*.8);
  }else if(i===2){
    exposure(g,[x,y+11,72,68],.2,a);
    exposure(g,[x+97,y+11,72,68],.82,a);
  }else{
    for(let j=0;j<3;j++)exposure(g,[x+j*58,y+23,50,45],j*.4,a);
    g.line([x,y+81,x+166,y+81],P.gloss,2,a,true);
  }
}
export const taskMixture:Painter=(g,b)=>{
  const post=on(b,'post'), teacher=on(b,'teacher');
  anchor(g,463,130,'任务定向 · Task-Targeted Curation');
  anchor(g,939,130,'教师蒸馏 · GPT-4 Distillation',.4+.6*teacher);
  math(g,939,218,'GPT-4',42,.35+.65*teacher);
  for(const x of [922,956])g.line([x,264,x,359],P.purple,3,.42+.58*teacher,false,true);
  wire(g,[[939,264],[939,366]],P.purple,teacher,teacher);
  const question=on(b,'doubt'),transfer=on(b,'transfer');
  anchor(g,1471,130,'迁移悬念 · Narrow Fit or Transfer',.50+.50*question,26);
  g.text('针对性应试？',1471,219,32,'question',{a:question*(1-Math.min(1,transfer*2))});
  g.text('能否跨任务迁移？',1471,219,32,'question',{a:Math.max(0,2*transfer-1)});
  const ports=[
    {x:239,y:284,dx:1,dy:1,cue:'question',name:'视觉问答'},
    {x:1269,y:284,dx:-1,dy:1,cue:'table',name:'表格解析'},
    {x:239,y:566,dx:1,dy:-1,cue:'compare',name:'两图找茬'},
    {x:1269,y:566,dx:-1,dy:-1,cue:'video',name:'多图视频'},
  ];
  ports.forEach(({x,y,dx,dy,cue,name},i)=>{
    const t=on(b,cue,44),a=.45+.55*t;
    const w=371,h=169, mid=y+h/2;
    g.glass([x,y,w,h],i===0||i===2?P.cyan:P.green,.28+.62*t);
    taskSpecimen(g,i,x+28,y+41,a);
    g.text(name,x+280,mid,25,'anchor',{a:.7+.3*t});
    const sx=dx>0?x+w+18:x-18;
    wire(g,[[sx,mid],[sx+dx*71,mid],[939-dx*152,506-dy*43]],i%2===0?P.cyan:P.green,t,.6+.4*t);
  });
  g.glass([807,388,264,235],P.purple,.54+.46*post);
  g.text('后训练',939,446,35,'anchor');
  // Interleave the four coloured input streams inside the collection.
  for(let r=0;r<4;r++)for(let c=0;c<6;c++)
    g.data([850+c*31,503+r*21,22,13],[P.cyan,P.green,P.cyan,P.purple][(c+r)%4],.51+.39*on(b,'tasks'));
};

function padlock(g:Stage,x:number,y:number,a:number) {
  g.path([[x-6,y],[x-6,y-7],[x-3,y-11],[x+3,y-11],[x+6,y-7],[x+6,y]],P.gloss,2,a);
  g.rect([x-10,y,20,14],P.gloss,2,a);
}

export const trainingSchedule:Painter=(g,b)=>{
  const stages=[
    {x:222,y:423,number:'1',name:'对齐起步 · Projector Only',event:'align'},
    {x:733,y:332,number:'1.5',name:'知识注入 · Full Knowledge',event:'knowledge'},
    {x:1244,y:241,number:'2',name:'指令混合 · Single → OneVision',event:'instructions'},
  ];
  math(g,481,132,'OneVision  /  Table 1',41,.6+.4*on(b,'table'));
  for (let i=0;i<stages.length;i++){
    const {x,y,number,name,event}=stages[i], t=on(b,event,58);
    g.path([[x,y+352],[x,y+235],[x+468,y+235],[x+468,y+158]],P.gloss,2.5,.82,true);
    math(g,x+55,y-57,number,64,.58+.42*on(b,'stages'));
    anchor(g,x+234,y+44,name,1,25);
    const inputs=['SigLIP','MLP','Qwen2'];
    for(let j=0;j<3;j++){
      const xx=x+18+j*148, active=i>0||j===1;
      const a=.42+.58*(i===1?on(b,'unlock'):t);
      g.glass([xx,y+91,135,99],active?P.green:P.axis,a);
      math(g,xx+67.5,y+139,inputs[j],27,a);
      if(!active)padlock(g,xx+67.5,y+214,t);
    }
  }
  g.text('文档与描述',967,650,28,'anchor',{a:on(b,'documents')});
  const single=on(b,'single'), mixture=on(b,'mixture'), video=on(b,'video',18);
  const x=1478;
  g.path([[x,506],[x,560],[1321,560],[1321,605]],P.purple,2,single,true);
  g.path([[x,560],[1608,560],[1608,605]],P.purple,2,mixture,true);
  g.text('单图指令',1321,644,29,'anchor',{a:single});
  g.text('混合指令',1608,644,29,'anchor',{a:mixture});
  exposure(g,[1267,698,108,65],.25,single);
  for(let i=0;i<3;i++)exposure(g,[1507+i*71,706,61,49],.15+i*.29,mixture);
  g.line([1507,776,1710,776],P.green,2,video,true);
};
