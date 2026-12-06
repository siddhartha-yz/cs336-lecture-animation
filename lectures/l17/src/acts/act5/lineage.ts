import {type Painter, type Point, Stage, P, mix, motion, anchor, caption, formula,
  grid, line, register, weights} from './drawing';

function ability(g: Stage, i: number, x: number, y: number, a: number) {
  const trace=(coords: Point[],ink: string=P.green) =>
    g.path(coords.map(([u,v]): Point=>[x+u,y+v]),ink,3,a,true);
  if(i===0){
    g.rect([x-37,y-24,74,48],P.cyan,2,a,true);
    trace([[-8,-12],[13,0],[-8,13],[-8,-12]],P.white);
  }else if(i===1){
    trace([[-40,19],[-25,17],[-15,7],[-5,-17],[4,-21],[14,-4],[27,10],[40,11]],P.gold);
    line(g,[x-41,y+25],[x+41,y+25],P.white,a);
  }else if(i===2){
    trace([[-17,-16],[-35,0],[-17,16]],P.purple);
    trace([[17,-16],[35,0],[17,16]],P.purple);
    trace([[-7,21],[7,-21]],P.white);
  }else{
    formula(g,'ƒ(x)',x,y,38,P.white,a);
  }
}

export const lineage: Painter = (g,b) => {
  register(g,'Qwen2-VL  /  预训练底座','Fang et al., 2023   ·   Qwen2');
  anchor(g,'过滤视觉 · DFN ViT Backbone',459,223,P.cyan);
  anchor(g,'语言底座 · Qwen2 Decoder',967,223,P.purple);
  anchor(g,'全能拓展 · Video, Math, Code & Tools',1473,223,P.green,25);
  const xs=[452,953], dfn=motion(b,'dfn'),decoder=motion(b,'decoder');
  g.glass([248,312,408,132],P.cyan,.64);
  grid(g,278,342,70,70,4,4,P.white,.37+.52*dfn);
  formula(g,'DFN ViT',506,379,43);
  g.glass([750,312,406,132],P.purple,.64);
  weights(g,775,340,82,68,0,P.purple,.4+.6*decoder);
  formula(g,'Qwen2',1005,379,43);
  caption(g,'Fang et al., 2023',452,483,25,P.white,motion(b,'fang'));
  caption(g,'预训练解码器',953,483,25,P.white,decoder);
  // The two lineages meet before training. Only the selected branch receives weight updates.
  for(const x of xs)g.path([[x,510],[x,541],[701,541],[701,568]],P.gloss,2,.9,true);
  const stages: [string,string,string][]=[
    ['视觉侧','first',P.cyan],['全参数','full',P.gold],['指令微调','tune',P.purple],
  ];
  for(const [i,[name,cue,color]] of stages.entries()){
    const x=389+i*308,a=motion(b,cue,48);
    line(g,[x,643],[x+216,643],color,.32+.68*a,3);
    const phase=mix(x,x+216,a);
    g.dot(phase,643,6,color,1,true);
    caption(g,name,x+108,713,29);
    formula(g,['I','II','III'][i],x+108,593,31,color);
  }
  line(g,[1255,309],[1255,776],P.axis);
  const names=['视频问答','数学推理','代码编写','函数调用'],keys=['video','math','code','tools'];
  names.forEach((name,i)=>{
    const y=343+i*114,a=motion(b,keys[i],30);
    ability(g,i,1381,y,.42+.58*a);
    caption(g,name,1552,y,30);
    // Four-point stars accumulate in the original order of the spoken examples.
    const x=1673;
    const points: Point[]=[[x,y-12],[x+3,y-3],[x+12,y],[x+3,y+3],
      [x,y+12],[x-3,y+3],[x-12,y],[x-3,y-3],[x,y-12]];
    g.path(points,P.gold,2,a,true);
  });
};
