import {P, caption, number, headings, mix, node, boxText, person, tick, type Point, type Scene} from './geometry';

export const zephyr: Scene = (g,b) => {
  headings(g,b,[['opening','人工瓶颈 · Vendor Bottleneck'],['pivot','合成配方 · UltraChat + UltraFeedback'],
    ['tulu','开源范式 · Zephyr-7B & Tülu 3']]);
  const labor=b.fade('vendor',2.3), labels=b.fade('labels',2.2), slow=b.fade('slow');
  const cost=b.fade('expensive'), lever=b.fade('pivot',1.1);
  caption(g,'人工偏好采集',255,236,29,1,'left');
  g.glass([252,292,337,116],P.cyan,.85);
  caption(g,'标注供应商',421,350,32);
  g.line([590,349,1195,349],P.axis,3,1,true,true);
  for(let i=0;i<8;i++) {
    const x=640+i*58;
    g.rect([x,328,32,42],P.gloss,1.5,.7);
    g.data([x+5,334,22,29],P.cyan,.85*Math.min(1,Math.max(0,labor*2+labels*1.6-i)));
  }
  boxText(g,1235,282,414,130,'7B 人工偏好',P.coral,32,.65+.35*slow);
  caption(g,'成本',1263,461,24,cost,'left');
  g.line([1351,463,1621,463],P.axis,2,cost,false,true);
  g.line([1351,463,mix(1351,1605,cost),463],P.coral,7,cost,false,true);
  const jx=430, jy=486;
  g.line([jx,jy,jx+92,jy-56],P.axis,2,.7,false,true,true);
  g.line([jx,jy,jx+92,jy+56],P.axis,2,.7,false,true,true);
  const ly=mix(jy-56,jy+56,lever);
  g.line([jx,jy,jx+92,ly],P.gold,5,1,false,true);
  node(g,jx,jy,7,P.gold);
  node(g,jx+92,ly,9,P.gold);
  caption(g,'训练数据',275,jy,26);
  const chat=b.fade('chat',.9), feedback=b.fade('feedback',.95), end=b.fade('tulu');
  const stations=[
    {x:254,w:304,label:'UltraChat',sub:'合成对话',on:chat},
    {x:661,w:356,label:'UltraFeedback',sub:'模型偏好',on:feedback},
    {x:1138,w:370,label:'Zephyr-7B',sub:'对齐模型',on:feedback}
  ];
  stations.forEach(({x,w,label,sub,on},i)=>{
    g.glass([x,604,w,132],i===2?P.green:P.cyan,.34+.66*on);
    number(g,label,x+w/2,646,34,.65+.35*on);
    caption(g,sub,x+w/2,699,23,.65+.35*on);
  });
  [[572,641,chat],[1033,1121,feedback]].forEach(([a,z,t])=>{
    g.line([a,670,z,670],P.axis,2,1,true,true);
    g.dot(mix(a,z,t),670,6,P.green,t,true);
  });
  g.path([[1510,670],[1594,670],[1594,780],[1525,780]],P.green,2,end,true);
  caption(g,'Tülu 3 · 开源流水线',1501,780,25,end,'right');
};

function ridge(x: number) {
  const u=(x-240)/1410;
  return 745-362*u-38*Math.sin(u*8.4)-22*Math.sin(u*22);
}

export const frontier: Scene = (g,b) => {
  headings(g,b,[['opening','追赶区间 · Catch-Up Regime'],['frontier','拓荒区间 · Frontier Push-Out'],
    ['expert','人类不可替代 · Expert Frontier']]);
  const distill=b.fade('distill',3.55), ceiling=b.fade('ceiling',.8), experts=b.fade('expert',1.3);
  const boundary=405;
  const land: Point[]=Array.from({length:113},(_,i)=>{
    const x=240+1410*i/112;
    return [x,ridge(x)];
  });
  g.path(land,P.lightCyan,2,.68,true);
  for(let k=0;k<3;k++) {
    g.path(land.map(([x,y])=>[x,y+21+k*19]),P.blue,1.3,.46-k*.09,true);
  }
  g.line([246,boundary,1654,boundary],P.gold,2.5,1,false,true,true);
  caption(g,'闭源教师前沿',264,354,27,1,'left',P.gold);
  caption(g,'能力',248,268,26,1,'left');
  g.line([252,313,252,292],P.white,2,1,true,true);
  caption(g,'追赶',286,614,29,1,'left');
  caption(g,'蒸馏与模型反馈',520,812,26,b.fade('catchup'));
  // The flight ends tangentially at the teacher boundary; recoil stays below it.
  const xAt=(t:number)=>455+625*t;
  const yAt=(t:number)=>boundary+246*(1-t)*(1-t);
  const course:Point[]=Array.from({length:45},(_,i)=>{
    const t=i/44*distill;
    return [xAt(t),yAt(t)];
  });
  g.path(course,P.cyan,4,.95,true);
  const tipX=xAt(distill)-40*ceiling, tipY=yAt(distill)+26*ceiling;
  const slope=Math.atan2(-492*(1-distill),625);
  const ship=(x:number,y:number):Point=>[tipX+x*Math.cos(slope)-y*Math.sin(slope),tipY+x*Math.sin(slope)+y*Math.cos(slope)];
  g.path([ship(-29,-10),ship(13,0),ship(-29,10),ship(-20,0),ship(-29,-10)],P.cyan,3,1,true);
  g.path([ship(-24,0),ship(-44-10*b.fade('fast'),0)],P.gold,2.5,distill);
  const limit=b.fade('frontier');
  g.line([1090,377,1090,438],P.coral,3,limit,false,true);
  caption(g,'科研判断',1280,196,25,b.fade('science'));
  caption(g,'法律判断',1510,196,25,b.fade('law'));
  const rise=(x:number)=>394-(x-1128)*.235;
  for(let i=0;i<4;i++) {
    const x=1128+i*128, y=rise(x);
    g.line([x,boundary+24,x,y],P.green,2,experts,false,true);
    g.line([x,y,mix(x,x+116,experts),mix(y,rise(x+116),experts)],P.green,4,experts,false,true);
    g.line([x,boundary+24,x+116,rise(x+116)],P.green,1.5,experts*.7,false,true);
    if(i>0) person(g,x+47,rise(x+47)-32,P.green,experts);
  }
  g.line([1610,277,1654,277],P.green,1.5,experts,false,true,true);
};

export const selfTraining: Scene = (g,b) => {
  headings(g,b,[['opening','宪法自改 · Constitutional AI'],['instruct','自我孵化 · Self-Instruct'],
    ['limit','知识上限 · No New World Facts']]);
  const cx=744,cy=506,rx=385,ry=155;
  const at=(theta:number):Point=>[cx+rx*Math.cos(theta),cy+ry*Math.sin(theta)];
  const draft=b.fade('single'), critique=b.fade('critique',1.4), revise=b.fade('revise',1.1);
  const stages=[
    {start:1.17*Math.PI,end:1.58*Math.PI,t:draft,color:P.cyan},
    {start:1.91*Math.PI,end:2.09*Math.PI,t:critique,color:P.purple},
    {start:.42*Math.PI,end:.83*Math.PI,t:revise,color:P.green},
  ];
  stages.forEach(({start,end,t,color})=>{
    const curve=Array.from({length:33},(_,i)=>at(mix(start,end,i/32)));
    g.path(curve,color,2,.74,true);
    const [x,y]=at(mix(start,end,t));
    node(g,x,y,6,color,t);
    const [ax,ay]=curve[30],[bx,by]=curve[32];
    g.line([ax,ay,bx,by],color,2,.8,true,true);
  });
  const outer:Point[]=Array.from({length:81},(_,i)=>{
    const theta=Math.PI*2*i/80;
    return [cx+506*Math.cos(theta),cy+259*Math.sin(theta)];
  });
  const instruct=b.fade('instruct',1.3), hatch=b.fade('hatch',3);
  g.path(outer,P.cyan,1.6,.24+.64*instruct,true,true);
  [0,1,2].forEach(i=>{
    const t=(hatch*.72+i*.095)*Math.PI*2;
    g.data([cx+506*Math.cos(t)-7,cy+259*Math.sin(t)-9,14,18],P.cyan,instruct*.87);
  });
  caption(g,'Self-Instruct',567,800,24,instruct);
  boxText(g,263,461,195,90,'初稿',P.cyan,31,.62+.38*draft);
  boxText(g,880,331,255,90,'安全原则',P.purple,31,.62+.38*b.fade('principles'));
  boxText(g,880,589,255,90,'改写答复',P.green,31,.62+.38*revise);
  g.glass([600,440,265,132],P.cyan,.82);
  caption(g,'同一个模型',732,506,33);
  const wall=b.fade('limit',1.1);
  g.line([1291,259,1291,748],P.coral,3,.42+.58*wall,false,true);
  for(let i=0;i<16;i++) {
    const y=268+i*30;
    g.line([1294,y+18,1310,y],P.coral,2,.37+.58*wall,false,true);
  }
  g.line([1291,260,1645,260],P.coral,1,.55,false,true);
  caption(g,'已有知识',1380,329,28,1,'left');
  caption(g,'风格与安全',1380,460,27,b.fade('safety'),'left');
  tick(g,1591,460,P.green,b.fade('safety'));
  caption(g,'未知专业事实',1380,615,27,wall,'left');
  g.line([1380,663,1623,663],P.coral,2,wall,false,true);
};
