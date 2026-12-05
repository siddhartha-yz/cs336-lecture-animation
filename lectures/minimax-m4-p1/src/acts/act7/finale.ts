import {P, type Scene, type XY, curve, ease, heading, ink, mix, on, packet, span, stroke} from './kit';

export const synthesis: Scene = (g,b) => {
  heading(g,'From silicon to a cold start','硬件约束驱动全栈重构',b.intro());
  const points:XY[]=[[222,693],[567,596],[932,498],[1297,400],[1690,291]];
  ink(g,'Part 1  ·  §1–5',1655,123,25,on(b,'part'),P.gloss);
  const progress=['silicon','kv','muon','flash','ready'];
  const pathAlpha=on(b,'chain');
  g.path(points,P.axis,3,pathAlpha,true);
  for(let i=0;i<points.length;i++){
    const [x,y]=points[i], a=on(b,progress[i]);
    if(i>0) {
      const section=[points[i-1],points[i]];
      stroke(g,section,span(b,progress[i-1],progress[i]),P.gold,4);
      packet(g,section,span(b,progress[i-1],progress[i]),P.gold,1,8);
    }
    g.dot(x,y,11,P.gold,a,true);
    g.line([x,y+15,x,y+43],P.axis,2,a,false,true);
  }
  // Each station has its own column; the sloping conductor is kept between
  // the architecture labels above and implementation details below.
  const stations=[
    {x:226,y:693,title:'Silicon',c:'silicon',color:P.coral,detail:[['HBM · 0.50×','hbm'],['FP4 · 0.13×','fp4']]},
    {x:567,y:596,title:'Shared KV',c:'kv',color:P.cyan,detail:[['Value · 192-D','dim'],['16 tokens / 4 KiB','ssd'],['Q-outer · 8×','backward'],['Decode · 8.00×','decode']]},
    {x:932,y:498,title:'Training',c:'muon',color:P.lightCyan,detail:[['10-step Muon','muon'],['Block-wise EC','route'],['MagiSparse','sparse'],['MGraph','graph']]},
    {x:1297,y:400,title:'Serving',c:'flash',color:P.green,detail:[['MFlashKV','flash'],['EP16 AFD','ep'],['Power-aware','power'],['136 kernels','kernels']]},
    {x:1670,y:291,title:'M4',c:'ready',color:P.gold,detail:[['2.74T total','total'],['66B active','active'],['1M context','context']]},
  ];
  ink(g,'16-token blocks',567,742,27,on(b,'block')*(1-on(b,'ssd')),P.gloss);
  ink(g,'Fast MegaEngine',1297,758,27,on(b,'engine'),P.green);
  for(const s of stations){
    ink(g,s.title,s.x,s.y-96,35,on(b,s.c),s.color);
    s.detail.forEach(([label,c],i)=>ink(g,label,s.x,s.y+93+i*53,28,on(b,c),P.white));
  }
};

export const bridge: Scene = (g,b) => {
  heading(g,'Beyond the cold start','下集 · 后训练强化学习扩展',b.intro());
  const engine=on(b,'engine'), open=on(b,'part',150);
  const x=mix(258,218,open), seam=mix(498,274,open);
  // A hinged outline pulls back to expose the warm and cool edges of the
  // doorway. Its left jamb carries the silhouette of the cold-start engine.
  g.path([[x,714],[x,295],[515,295],[515,714]],P.gold,4,engine,true);
  g.path([[x+15,700],[x+15,309],[seam,309-38*open],[seam,700+36*open],[x+15,700]],
    P.purple,3,engine,true);
  g.line([200,744,543,744],P.gold,4,on(b,'start'),false,true);
  ink(g,'M4 SFT',366,797,38,engine);
  ink(g,'冷启动基座',366,853,28,on(b,'ready'),P.gloss);
  const entryAlpha=on(b,'engine');
  for(let i=0;i<4;i++){
    const w=104-14*i, x=356-w/2;
    g.data([x,598-i*25,w,12],i===3?P.gold:P.purple,entryAlpha*.88);
  }
  const entries=[
    ['MSynth','Harbor + Mill','synth','mill',P.cyan],
    ['28 RL experts','CISPO · length / turn','experts','penalty',P.green],
    ['MOPD','Muon β = 0.80 · horizon','mopd','beta',P.purple],
    ['Forge + AFlow','Tree-MSA · EPLB','forge','eplb',P.orange],
  ];
  entries.forEach(([name,detail,cue,sub,color],i)=>{
    const cy=316+i*143, a=on(b,cue);
    const glyph=620;
    if(i===0) {
      for(let j=0;j<3;j++)g.line([glyph-19,cy-24+24*j,glyph+16,cy],color,2,a,false,true);
    } else if(i===1) {
      for(let j=0;j<4;j++)for(let k=0;k<7;k++)g.dot(glyph-25+8*k,cy-15+10*j,2.6,color,a,true);
    } else if(i===2) {
      for(let j=0;j<4;j++)g.line([glyph-24,cy-23+j*15,glyph+19,cy],color,2,a,false,true);
      g.dot(glyph+19,cy,5,color,a,true);
    } else {
      g.path([[glyph-22,cy-16],[glyph-4,cy-16],[glyph+12,cy+14],[glyph+24,cy+14]],color,3,a,true);
      g.path([[glyph-22,cy+14],[glyph-4,cy+14],[glyph+12,cy-16],[glyph+24,cy-16]],color,3,a,true);
    }
    const phase=i===3?on(b,'flow'):a;
    if(i===3)ink(g,'Forge',693,cy-13,34,a*(1-phase),color,'left');
    ink(g,name,693,cy-13,34,phase,color,'left');
    const detailAlpha=on(b,sub);
    if(i===0)ink(g,'Harbor',693,cy+43,25,on(b,'harbor')*(1-detailAlpha),P.gloss,'left');
    if(i===1)ink(g,'CISPO',693,cy+43,25,on(b,'cispo')*(1-detailAlpha),P.gloss,'left');
    if(i===2) {
      const horizon=on(b,'horizon');
      ink(g,'Muon β = 0.80',693,cy+43,25,detailAlpha*(1-horizon),P.gloss,'left');
      ink(g,detail,693,cy+43,25,horizon,P.gloss,'left');
    } else {
      ink(g,detail,693,cy+43,25,detailAlpha,P.gloss,'left');
    }
    if(i===3){
      const tree=on(b,'tree');
      ink(g,'Predictive hot-switching',693,cy+43,25,on(b,'switch')*(1-tree),P.gloss,'left');
      ink(g,'Tree-MSA',693,cy+43,25,tree*(1-detailAlpha),P.gloss,'left');
    }
  });
  const rl=on(b,'rl');
  g.path([[1257,322],[1257,689],[1726,689]],P.axis,2,rl,true);
  const trajectory=curve(u=>[1272+423*u,666-304*(.55*u+.45*u*u)]);
  stroke(g,trajectory,on(b,'budget',130),P.gold,5);
  ink(g,'RL scaling',1474,266,33,rl,P.white);
  ink(g,'21% RL compute',1490,753,33,on(b,'budget'),P.gold);
  for(const [i,[label,c]] of [['Finance','finance'],['Cryptanalysis','crypto'],['7 nm EDA','eda']].entries()){
    ink(g,label,1252+i*198,824,24,on(b,c),P.gloss);
  }
  // The two remaining edge highlights converge with the spoken farewell.
  const farewell=on(b,'bye',38);
  g.line([x,714,mix(x,358,farewell),714],P.gold,3,4*farewell*(1-farewell),false,true);
  // The shared compositor freezes the final speech pose across the closing hold.
  const duration=b.row.holdFrames!;
  const fade=ease((b.row.frames-1-b.frame)/(duration-1));
  for(const m of g.items)m.a*=fade;
};
