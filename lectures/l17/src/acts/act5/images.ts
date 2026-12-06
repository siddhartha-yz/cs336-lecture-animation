import {type Painter, type Point, Stage, P, ease, mix, motion, anchor, arrow, caption,
  formula, grid, landscape, line, register} from './drawing';

type Hero = {name: string; bounds: [number,number,number,number]};
const cast: Hero[]=[
  {name:'Spider-Man',bounds:[46,62,218,280]},
  {name:'Hulk',bounds:[284,36,526,280]},
];

function portrait(g: Stage, x: number, y: number, w: number, h: number, spider: boolean) {
  const pt=(u: number,v: number): Point => [x+u*w,y+v*h];
  const ink=spider?P.coral:P.green;
  const edge=(pts: Point[], color: string, stroke: number) =>
    g.path(pts.map(([u,v])=>pt(u,v)),color,stroke,1,true);
  // Angular inked silhouettes share the viewer's local coordinate system with the boxes.
  const shoulders: Point[]=spider?[[0,1],[.08,.77],[.34,.63],[.38,.57],[.62,.57],[.66,.63],[.92,.77],[1,1]]:
    [[0,1],[.02,.73],[.16,.57],[.34,.53],[.36,.44],[.66,.44],[.7,.53],[.85,.54],[.98,.71],[1,1]];
  edge(shoulders,ink,5);
  edge([[.02,.98],[.98,.98]],ink,3);
  if(spider){
    edge([[.5,.02],[.67,.07],[.74,.23],[.71,.43],[.59,.58],[.5,.63],[.4,.58],[.29,.43],[.26,.23],[.33,.07],[.5,.02]],ink,6);
    for(const sign of [-1,1]){
      const mirror=(pts: Point[]): Point[]=>pts.map(([u,v])=>[.5+sign*u,v]);
      edge(mirror([[.045,.34],[.19,.22],[.16,.38],[.08,.42],[.045,.34]]),P.white,4);
      edge(mirror([[0,.28],[.08,.17],[.17,.12]]),ink,2);
      edge(mirror([[0,.45],[.085,.5],[.15,.46]]),ink,2);
      edge(mirror([[.02,.78],[.12,.72],[.17,.67]]),P.lightCyan,3);
      edge(mirror([[.02,.81],[.15,.8],[.2,.75]]),P.lightCyan,3);
      edge(mirror([[.02,.84],[.12,.87],[.16,.93]]),P.lightCyan,3);
    }
    edge([[.5,.04],[.5,.61]],ink,2);
    g.dot(...pt(.5,.805),5,P.cyan,1);
  }else{
    edge([[.31,.15],[.38,.04],[.64,.02],[.72,.11],[.70,.32],[.61,.47],[.40,.47],[.31,.33],[.31,.15]],ink,7);
    edge([[.31,.15],[.34,.05],[.41,.08],[.44,.02],[.51,.06],[.59,.01],[.67,.06],[.72,.14]],P.lightCyan,5);
    edge([[.35,.2],[.46,.25],[.48,.22]],P.white,4);
    edge([[.53,.22],[.55,.25],[.67,.18]],P.white,4);
    edge([[.48,.25],[.46,.33],[.54,.33]],ink,3);
    edge([[.4,.4],[.51,.37],[.61,.39]],ink,4);
    edge([[.12,.72],[.24,.67],[.45,.73],[.5,.84],[.56,.73],[.78,.66],[.91,.7]],ink,4);
    edge([[.25,.88],[.38,.92],[.49,.9],[.62,.92],[.78,.84]],ink,3);
  }
}

export const viewer: Painter = (g,b) => {
  register(g,'Qwen-VL  /  视觉定位','Grounding');
  anchor(g,'坐标文本 · Emit Text Coordinates',465,220,P.purple);
  anchor(g,'非生像素 · Does Not Output Image',956,220,P.coral);
  anchor(g,'查看器绘框 · Viewer Draws Boxes',1464,220,P.green);
  const ox=1088,oy=366, emit=motion(b,'emit'),draw=motion(b,'draw',75);
  const preview=motion(b,'preview',64)*(1-motion(b,'pixels',64));
  g.glass([212,350,620,362],P.purple,.44);
  cast.forEach(({name,bounds},i)=>{
    const y=422+154*i;
    const a=.38+.62*emit;
    g.text('<ref>'+name+'</ref>',252,y,31,'sample',{align:'left',font:'mono',a});
    const [x1,y1,x2,y2]=bounds;
    g.text(`<box>(${x1},${y1}),(${x2},${y2})</box>`,252,y+53,27,'sample',{align:'left',font:'mono',color:P.lightCyan,a});
  });
  line(g,[241,527],[802,527],P.axis);
  arrow(g,868,540,1050,P.green,.38+.62*motion(b,'viewer'));
  // A coordinate packet leaves the decoder and reaches the viewer as the
  // narration switches from emission to drawing.
  const send=motion(b,'viewer',80);
  g.dot(mix(873,1041,send),540,5,P.gold,send*(1-send)*4,true);
  const cross=motion(b,'pixels');
  caption(g,'像素',961,404,30,P.white,cross);
  line(g,[936,442],[986,487],P.coral,cross,4);
  line(g,[986,442],[936,487],P.coral,cross,4);
  g.glass([ox,oy,572,310],P.blue,.37);
  // Perspective rays and an ink skyline stay behind both portraits.
  for(let i=0;i<10;i++){
    const x=ox+18+i*57;
    line(g,[x,oy+12],[mix(x,ox+273,.26),oy+60+(i%3)*7],P.lightCyan,.46,1.6);
  }
  for(const [i,{bounds}] of cast.entries()){
    const [x1,y1,x2,y2]=bounds;
    portrait(g,ox+x1,oy+y1,x2-x1,y2-y1,i===0);
    const named=motion(b,i===0?'spider':'hulk',30)*(1-motion(b,'preview',30));
    line(g,[ox+x1+24,oy+y2+18],[ox+x2-24,oy+y2+18],P.gold,named,3);
    g.rect([ox+x1,oy+y1,x2-x1,y2-y1],P.green,3,Math.max(preview,draw),true);
    g.dot(ox+x1,oy+y1,4,P.gold,draw);g.dot(ox+x2,oy+y2,4,P.gold,draw);
  }
  caption(g,'模型输出',522,774,30);
  caption(g,'原图上的显示坐标',1374,774,30);
};

export const resolution: Painter = (g,b) => {
  register(g,'Qwen2-VL','Peng Wang et al., 2024');
  anchor(g,'原生动态 · Native Dynamic Resolution',444,222,P.cyan);
  anchor(g,'丰俭由图 · ~11,000 vs. ~8 Tokens',979,222,P.gold);
  anchor(g,'精炼视觉 · 675M ViT Backbone',1483,222,P.green);
  const open=motion(b,'expand',110), eq=motion(b,'equation'), eight=motion(b,'eight');
  const fixed=motion(b,'fixed')*(1-motion(b,'landscape'));
  landscape(g,224,329,900,324);
  grid(g,224,329,900,324,38,16,P.white,.08+.36*open);
  // A square query budget first covers both crops, then gives way to
  // grids following the two input shapes.
  grid(g,224,329,900,324,16,16,P.gold,.58*fixed);
  grid(g,1224,579,426,46,16,16,P.gold,.58*fixed);
  // The formula is actually typeset inside its crop. Its eight outputs are countable.
  g.rect([1200,423,479,118],P.lightCyan,2,1,true);
  g.tex('y = ax + b',1440,482,48,'formula');
  for(let i=0;i<8;i++){
    const x=1224+i*55;
    g.glass([x,579,41,46],P.cyan,.24*eq+.72*eight);
  }
  formula(g,'256',675,716,43,P.gold,fixed);
  formula(g,'256',1440,716,43,P.gold,fixed);
  formula(g,'~11,000 tokens',675,716,48,P.gold,motion(b,'dense'));
  formula(g,'~8 tokens',1440,716,48,P.gold,eq);
  caption(g,'课堂读数随输入而变',675,796,27);
  const priorOut=motion(b,'prior',22);
  const priorIn=ease((b.frame-(b.row.cues.prior+26))/24);
  caption(g,'ViT   675M',1440,796,31,P.white,motion(b,'tower')*(1-priorOut));
  caption(g,'ViT   1.9B  →  675M',1440,796,31,P.white,priorIn);
};

export const question: Painter = (g,b) => {
  const ask=motion(b,'question',50);
  // The signed question exceeds subtitle width. Its complete text fits this single upper line.
  g.text('Qwen2-VL  §2.1',196,111,33,'anchor',{align:'left',a:1-ask});
  g.text(b.row.prompt!,960,110,25,'question',{a:ask});
  line(g,[196,164],[1724,164],P.axis);
  anchor(g,'切块计数 · 16×16 = 256 Patches',459,235,P.cyan);
  anchor(g,'4 合 1 · 2×2 Spatial Merge',968,235,P.gold);
  anchor(g,'边界加成 · Start & End Markers',1461,235,P.green);
  const tile=motion(b,'tile',86), merge=motion(b,'merge',88);
  landscape(g,264,340,332,332);
  grid(g,264,340,332,332,16,16,P.white,.15+.68*tile);
  // Enlarge the selected neighborhood outside the source picture.
  const patch=332/16;
  g.rect([264+14*patch,340+6*patch,2*patch,2*patch],P.gold,3,.35+.65*tile,true);
  g.path([[618,480],[687,480],[752,443]],P.gold,2,.85,true);
  g.path([[618,535],[687,535],[752,569]],P.gold,2,.85,true);
  for(let r=0;r<2;r++)for(let c=0;c<2;c++){
    const side=mix(56,52,merge);
    g.data([mix(786+71*c,1050+52*c,merge),mix(439+71*r,459+52*r,merge),side,side],P.cyan,.88*(1-motion(b,'token')));
  }
  grid(g,786,439,127,127,2,2,P.gold,.78);
  arrow(g,937,504,1022,P.gold);
  g.rect([1050,459,104,104],P.gold,2,.7,true);
  g.glass([1050,459,104,104],P.cyan,motion(b,'token'));
  g.tex('16^2 = 256',850,738,32,'formula',{color:P.white,a:motion(b,'count')});
  const start=motion(b,'startTag'),end=motion(b,'endTag');
  g.glass([1244,437,68,137],P.green,.17+.82*start);
  g.glass([1556,437,68,137],P.green,.17+.82*end);
  formula(g,'[',1278,504,46,P.white,start);
  formula(g,']',1590,504,46,P.white,end);
  formula(g,'?',1434,504,86,P.gold);
  caption(g,'224 × 224 px',430,734,32,P.white,.44+.56*motion(b,'image'));
  caption(g,'14 × 14 px / patch',430,794,26,P.white,motion(b,'patch'));
  caption(g,'相邻图块',850,653,26);
  caption(g,'内容词元',1102,653,26);
  caption(g,'总位置数',1434,653,30);
  // The shared compositor freezes this pose and appends its 180-frame timer at (960,831).
};

export const paperProof: Painter = (g,b) => {
  const x=210,y=157,right=1710,bottom=782;
  g.paper([x,y,right-x,bottom-y]);
  const ink=P.bg;
  g.text('Qwen2-VL   /   §2.1',268,211,31,'source',{align:'left',color:ink});
  g.text('Native Dynamic Resolution',1650,211,27,'source',{align:'right',color:ink});
  line(g,[268,253],[1650,253],P.axis);
  const cite=motion(b,'paper');
  line(g,[268,239],[mix(268,498,cite),239],ink,cite);
  const cx=487,gy=325,side=286;
  grid(g,cx-side/2,gy,side,side,16,16,P.axis,1-.85*motion(b,'merge',85));
  grid(g,cx-side/2,gy,side,side,8,8,ink,.32+.68*motion(b,'merge',85),2);
  const cell=side/8;
  g.rect([cx-side/2+cell*2,gy+cell*3,cell,cell],ink,4,1,true);
  // Separate the two outside markers from all 64 cells on the page.
  for(const [sign,cue] of [[-1,'startTag'],[1,'endTag']] as const){
    const bx=cx+sign*(side/2+46);
    g.data([bx-18,gy+side/2-32,36,64],P.green,.86*motion(b,cue));
  }
  caption(g,'内容 64 · 8² = 64 Content Slots',cx,681,25,ink);
  const left=795;
  g.tex('224 / 14 = 16 \\quad\\to\\quad 16^2 = 256',left,329,36,'formula',{align:'left',color:ink,a:.32+.68*motion(b,'divide')});
  line(g,[left,383],[1644,383],P.axis,.6);
  g.tex('\\frac{256}{2 \\times 2} = 8^2 = 64',left,444,36,'formula',{align:'left',color:ink,a:.32+.68*motion(b,'content')});
  caption(g,'首尾 2 标 · +2 Boundary Tokens',1120,525,27,ink);
  line(g,[left,577],[1644,577],P.axis,.6);
  const a=.26+.74*motion(b,'answer');
  g.tex('64 + 2 = 66',left,643,54,'formula',{align:'left',color:ink,a});
  const total=motion(b,'total',54);
  line(g,[left,697],[mix(left,1125,total),697],ink,total,2);
  caption(g,'总计 66 · Total 66 Visual Slots',1437,646,25,ink,a);
  g.text('Wang et al., 2024',1650,738,22,'source',{align:'right',color:ink});
};
