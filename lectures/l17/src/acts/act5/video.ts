import {type Painter, type Point, Stage, P, mix, ease, motion, anchor, arrow,
  caption, circle, formula, grid, line, register} from './drawing';

export const filmstrip: Painter = (g,b) => {
  register(g,'Qwen2-VL  /  视频采样','Video token budget');
  anchor(g,'每秒 2 帧 · Sample at 2 fps',445,224,P.cyan);
  anchor(g,'空间同压 · 2×2 Frame Merge',945,224,P.gold);
  anchor(g,'训练封顶 · 16,384 Token Cap',1487,224,P.green);
  const onset=b.row.cues.sample, duration=b.row.cues.rate-onset;
  const sweep=motion(b,'sample',duration), merge=motion(b,'merge',112);
  // Each perforation belongs to the carrier; only the half-second tick acquires a frame.
  const start=241, pitch=207, y=390;
  line(g,[start-25,329],[1111,329],P.axis);
  line(g,[start-25,564],[1111,564],P.axis);
  for(let i=0;i<28;i++){
    const x=start+i*31;
    g.rect([x,345,14,10],P.gloss,1.3,.82,true);
    g.rect([x,538,14,10],P.gloss,1.3,.82,true);
  }
  for(let i=0;i<4;i++){
    const x=start+pitch*i, w=175,h=130;
    const sampled=ease((b.frame-onset-duration*i/3)/36);
    g.glass([x,y,w,h],P.blue,.5);
    g.path([[x+6,y+102],[x+41,y+58],[x+74,y+89],[x+127,y+47],[x+w-6,y+90]],P.lightCyan,2,.85,true);
    g.dot(x+29+38*i,y+31-11*Math.sin(Math.PI*i/3),10,P.gold,.92,true);
    grid(g,x,y,w,h,8,6,P.cyan,sampled*(1-merge)*.58);
    grid(g,x,y,w,h,4,3,P.white,sampled*merge*.7);
    line(g,[x+w/2,577],[x+w/2,598],P.white);
    formula(g,['0 s','0.5 s','1 s','1.5 s'][i],x+w/2,639,28);
  }
  const knife=start+87.5+pitch*3*sweep;
  line(g,[knife,369],[knife,529],P.cyan,motion(b,'sample'),3.5);
  caption(g,'模型采样 2 fps   /   动画 60 fps',669,749,28,P.white,motion(b,'rate'));
  arrow(g,1134,460,1200,P.gold);
  // Horizontal token count grows toward a vertical limit. The stop belongs to
  // the whole video, not to any one thumbnail in the filmstrip.
  const cap=motion(b,'limit',82);
  line(g,[1240,568],[1646,568],P.white);
  for(let i=0;i<6;i++){
    const xx=1240+76*i;
    line(g,[xx,580],[xx,592],P.gloss);
  }
  g.glass([1240,501,395,44],P.cyan,.30);
  g.data([1240,501,Math.max(1,395*cap),44],P.cyan,.84*cap);
  line(g,[1640,408],[1640,592],P.gold,1,4);
  formula(g,'16,384',1440,380,54,P.gold,.38+.62*cap);
  caption(g,'tokens / video',1440,649,32);
  caption(g,'训练视频词元上限',1440,750,26,P.white,motion(b,'memory'));
};

const localPoint=(t: number,h: number,w: number): Point => [297+122*t+68*w,497-101*t+61*h];

export const flattening: Painter = (g,b) => {
  register(g,'Qwen2-VL  /  位置编码','(t, h, w)   →   i');
  anchor(g,'3 维物理 · Time, Height & Width',433,223,P.cyan);
  anchor(g,'拉平失邻 · 1D Flattening Breaks Adjacency',984,223,P.coral,24);
  anchor(g,'呼应前问 · Position Question Returns',1504,223,P.gold,25);
  const space=motion(b,'video'), rope=motion(b,'rope'), flat=motion(b,'flatten',112);
  // Two 3×4 frames: the sample, its lower neighbor and its temporal neighbor
  // have row-major indices 1, 5 and 13. Show both views simultaneously.
  for(const t of [1,0]){
    const [x,y]=localPoint(t,0,0);
    g.rect([x-25,y-24,254,171],P.lightCyan,1.8,.8,true);
    for(let h=0;h<3;h++){
      line(g,localPoint(t,h,0),localPoint(t,h,3),P.cyan,.68);
    }
    for(let w=0;w<4;w++){
      line(g,localPoint(t,0,w),localPoint(t,2,w),P.cyan,.68);
    }
    for(let h=0;h<3;h++)for(let w=0;w<4;w++)
      g.dot(...localPoint(t,h,w),5,P.cyan,.85,true);
  }
  const sample=localPoint(0,0,1), lower=localPoint(0,1,1), next=localPoint(1,0,1);
  line(g,sample,lower,P.green,.8,5); line(g,sample,next,P.green,.8,4);
  [sample,lower,next].forEach(p=>g.dot(...p,8,P.green,1,true));
  const origin: Point=[493,732];
  line(g,origin,[596,732],P.white,1); formula(g,'w',625,732,26);
  line(g,origin,[493,785],P.white,1); formula(g,'h',493,819,26);
  line(g,origin,[573,674],P.green,.35+.65*space); formula(g,'t',598,662,26);
  arrow(g,704,515,808,P.gloss);
  const x0=869,dx=34,yy=514,slot=(n:number)=>x0+n*dx;
  line(g,[x0-21,yy],[slot(23)+19,yy],P.white,.8,2);
  for(let i=0;i<24;i++)g.dot(slot(i),yy,5,i<12?P.cyan:P.purple,.85,true);
  const pick=[1,5,13];
  pick.forEach(i=>g.dot(slot(i),yy,8,P.green,.44+.56*flat,true));
  const span=(i:number,height:number,a:number)=>{
    g.path([[slot(1),yy+Math.sign(height)*19],[slot(1),yy+height],
      [slot(i),yy+height],[slot(i),yy+Math.sign(height)*19]],P.coral,3,a,true);
  };
  // RoPE's query and key rotate independently, while their angle difference
  // corresponds to one serialized offset. The brackets subsequently show why it matters.
  const vectors=rope*(1-flat), angle=motion(b,'rotate',230)*1.7;
  for(let i=0;i<2;i++){
    const cx=1220+139*i, cy=357, theta=angle+(i?.85:0);
    circle(g,cx,cy,44,i?P.gold:P.cyan,vectors);
    line(g,[cx,cy],[cx+39*Math.cos(theta),cy-39*Math.sin(theta)],P.white,vectors,3);
    formula(g,i?'k':'q',cx,cy+80,27,P.white,vectors);
  }
  span(5,-86,flat);
  span(13,100,flat);
  g.tex('\\Delta i = 4',slot(3),382,30,'formula',{color:P.white,a:motion(b,'below',31)});
  g.tex('\\Delta i = 12',slot(7),663,30,'formula',{color:P.white,a:motion(b,'next',25)});
  g.tex('i = (t \\times H + h) \\times W + w',1278,757,36,'formula',{color:P.white,a:rope});
  // Track the same three points into the serialized strip without quantizing their positions.
  [sample,lower,next].forEach(([x,y],i)=>{
    g.dot(mix(x,slot(pick[i]),flat),mix(y,yy,flat),6,P.gold,flat,true);
  });
};

function trajectory(g: Stage, x: number, kind: number, progress: number) {
  const y=419,base: Point=[x-61,y+49];
  if(kind===0){
    for(let i=0;i<4;i++)g.rect([x-101+56*i,y-22,42,44],P.purple,2,.9,true);
    line(g,[x-80,y],[x+88,y],P.purple,.65);
    g.dot(x-80+168*progress,y,6,P.gold,1,true);
  }else{
    const shift=kind===2?37:0;
    if(shift)grid(g,base[0]+shift,base[1]-116,123,82,3,2,P.purple,.86);
    grid(g,base[0],base[1]-82,123,82,3,2,P.cyan,.86);
    const to=progress;
    const u=mix(.5,2.5,to),v=mix(.5,1.5,to);
    const h=shift*to;
    g.dot(base[0]+u*41+h,base[1]-82+v*41-h*.92,7,P.gold,1,true);
  }
}

export const rotary: Painter = (g,b) => {
  register(g,'Qwen2-VL  /  M-RoPE','(t, h, w)');
  const xs=[440,957,1470];
  anchor(g,'3 元坐标 · 3D Triple (t, h, w)',xs[0],220,P.cyan);
  anchor(g,'分轴旋转 · Multimodal RoPE',xs[1],220,P.gold);
  anchor(g,'分块拼接 · Block Concatenation',xs[2],220,P.purple);
  const tracks=['same','grid','video'],labels=['文本','静图','视频'];
  const focus=['text','still','video'];
  const tuples=['(i, i, i)','(t_0, h, w)','(t, h, w)'];
  xs.forEach((x,i)=>{
    const u=motion(b,tracks[i],110);
    caption(g,labels[i],x,307,29);
    const select=motion(b,focus[i])*(1-motion(b,i===2?'rotate':focus[i+1]));
    line(g,[x-35,337],[x+35,337],P.gold,select,2.5);
    trajectory(g,x,i,u);
    g.tex(tuples[i],x,519,34,'formula',{color:P.white,a:.36+.64*motion(b,'triple')});
  });
  line(g,[226,574],[1694,574],P.axis);
  const colors=[P.cyan,P.green,P.purple], join=motion(b,'concat',96);
  const turn=motion(b,'rotate',170);
  for(let i=0;i<3;i++){
    const x=317+i*208, y=695, r=53,theta=-.48-turn*(1.1+.68*i);
    circle(g,x,y,r,colors[i],.95);
    line(g,[x-r+8,y],[x+r-8,y],P.axis,.7);
    line(g,[x,y-r+8],[x,y+r-8],P.axis,.7);
    const endpoint: Point=[x+(r-5)*Math.cos(theta),y+(r-5)*Math.sin(theta)];
    line(g,[x,y],endpoint,colors[i],1,4);g.dot(...endpoint,5,P.white,1);
    formula(g,['t','h','w'][i],x,790,30);
  }
  arrow(g,833,695,940,P.gold);
  const channel=['R(t)','R(h)','R(w)'];
  for(let i=0;i<3;i++){
    const x=mix(1004+225*i,1035+170*i,join);
    g.glass([x,645,168,102],colors[i],.88);
    g.tex(channel[i],x+84,696,35,'formula');
  }
  g.dot(1322,810,6,P.gold,motion(b,'flaw'));
  caption(g,'Qwen3-VL · 频谱',1466,811,25,P.white,motion(b,'flaw'));
};
