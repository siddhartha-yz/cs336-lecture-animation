import {Stage, Clock, P, anchor, circuit, file, ink, mix, on, source, token, wire} from './ink';

export function assemble(g: Stage, b: Clock) {
  const shift = on(b,'pivot',95), fade = mix(1,.37,shift);
  anchor(g,'后训练瞄准具体任务 · Post-Training Is Task-Specific',960,136);
  g.glass([212,276,344,354], P.blue, fade);
  ink(g,'WEB PROSE',384,330,28,P.lightCyan,fade);
  for (let i=0;i<4;i++) {
    const x = 255+i*41-18*shift, y = 443-i*19;
    file(g,x,y,106,122,P.lightCyan,fade,i);
  }
  ink(g,'Task-agnostic stream',384,588,24,P.gloss,fade);
  wire(g,[[556,451],[624,451],[649,426],[683,426]],b.frame,P.gold,.45+.55*shift);
  g.line([701,252,1644,252],P.gold,1.5,.57,false,true);
  anchor(g,'环境、任务与解答 · Environments, Tasks & Solutions',1190,224,.72+.28*shift,26);
  const names = ['Environment','Task / prompt','Solution'];
  const props = ['GitHub repository','Repository task','Action trace'];
  const cues = ['repo','prompt','solution'];
  for(let i=0;i<3;i++) {
    const lock = on(b,cues[i],80), x = 701+i*320+(1-lock)*(i-1)*16;
    const a = .60+.40*lock;
    g.glass([x,287,303,317],P.gold,a);
    token(g,x+151,287,89,9,P.gold,a);
    ink(g,'0'+(i+1),x+151,337,29,P.gold,a,'number');
    ink(g,names[i],x+151,390,35,P.white,a);
    if(i===0) {
      g.path([[x+87,494],[x+87,448],[x+124,448],[x+136,459],[x+212,459],[x+212,494],[x+87,494]],P.gold,3,a,true);
    } else if(i===1) {
      g.rect([x+84,445,134,66],P.gold,2.5,a,true);
      g.path([[x+105,462],[x+122,478],[x+105,493]],P.gold,3,a);
      g.line([x+137,493,x+172,493],P.gold,3,a);
    } else {
      const points: [number,number][] = [[x+75,496],[x+119,468],[x+164,487],[x+223,445]];
      wire(g,points,b.frame,P.gold,a);
      points.forEach(([px,py])=>token(g,px,py,12,12,P.gold,a));
    }
    ink(g,props[i],x+151,557,23,P.gloss,a);
    if(i<2)token(g,x+311,479,20,27,P.gold,.5+.5*lock);
  }
  const trace = on(b,'trajectory',62);
  g.path([[852,615],[852,681],[1492,681],[1492,615]],P.gold,2,.45+.55*trace,true);
  anchor(g,'示范多步破题轨迹 · Multi-Step Solution Trajectories',1182,715,.58+.42*trace,27);
}

export function teachers(g: Stage,b: Clock) {
  const tracks = [
    {y:207, cue:'human', col:P.gloss, title:'纯人工专家既慢又贵 · Pure Humans: Slow & Costly'},
    {y:389, cue:'hybrid', col:P.gold, title:'前沿团队采用人机协同 · Frontier Human–AI Workflow'},
    {y:571, cue:'synthetic', col:P.green, title:'开源社区依靠合成教师 · Open Community: Synthetic Teachers'},
  ];
  tracks.forEach(({y,cue,col,title},i)=>{
    const active=on(b,cue,55), a=.67+.33*active;
    anchor(g,title,785,y-50,a,27);
    g.glass([239,y,1090,93],col,a);
    if(i===0) {
      g.path([[300,y+18],[357,y+18],[308,y+76],[352,y+76],[303,y+18]],col,3,a,true);
      for(let j=0;j<3;j++) token(g,443+j*27,y+68-j*6,21,13+j*12,col,a);
      ink(g,'$',443,y+30,22,col,a);
    } else if(i===1) {
      g.dot(326,y+28,10,col,a);
      g.path([[303,y+69],[310,y+50],[342,y+50],[349,y+69]],col,3,a,true);
      g.line([361,y+47,435,y+47],col,2,a);
      circuit(g,461,y+47,.46,col,a);
    } else circuit(g,406,y+47,.65,col,a);
    const path: [number,number][]=[[544,y+47],[1292,y+47],[1390,y+47],[1470,435]];
    wire(g,path,b.frame,col,a,[270,160,90][i],i*.23);
    for(let j=0;j<[1,3,6][i];j++)
      file(g,616+j*103,y+14,33,49,col,a,j);
  });
  g.glass([1470,354,207,165],P.green);
  file(g,1541,384,63,80,P.green);
  ink(g,'Dataset',1573,489,24);
  ink(g,'Every dataset rests on teacher quality',960,756,34,P.gold,.58+.42*on(b,'quality'));
}

export function sources(g: Stage,b: Clock) {
  anchor(g,'o1 之后的推理数据浪潮 · Post-o1 Reasoning Data Wave',965,131);
  const colors=[P.blue,P.green,P.purple,P.gold,P.lightCyan];
  const names=['Stack Exchange','NuminaMath','Chemistry','Science','Coding'];
  names.forEach((name,i)=>{
    const y=244+i*66, col=colors[i], a=.6+.4*on(b,i<2?'examples':'domains');
    token(g,234,y,12,26,col,a);
    ink(g,name,374,y,23,P.white,a);
    wire(g,[[505,y],[605+i*16,y],[801,381],[875,381]],b.frame,col,a,168,i*.18);
  });
  g.glass([875,246,753,292],P.blue);
  ink(g,'OpenThoughts3',1252,302,47,P.lightCyan);
  const spread=on(b,'sources',75);
  for(let i=0;i<27;i++){
    const x = 1052+(i%9)*50, y=365+Math.trunc(i/9)*28;
    token(g,mix(1252,x,.78+.22*spread),y,28,13,colors[i%5],.72+.28*spread);
  }
  anchor(g,'27 个人工与合成题源 · 27 Human & Synthetic Sources',1252,487,.75+.25*spread,24);
  const review=on(b,'review',95);
  anchor(g,'代码高尔夫与代码审查 · Code Golf vs Code Review',960,598,1,27);
  g.line([365,683,1555,683],P.gloss,2,1,false,true);
  for(let i=0;i<=10;i++)g.line([365+i*119,674,365+i*119,692],P.gloss,2);
  token(g,mix(365,1555,review),683,18,26,P.gold);
  ink(g,'Artificial puzzle',385,741,25,P.gold);
  ink(g,'Realistic engineering',1520,741,25,P.green);
  source(g,'Guha et al., 2025 · OpenThoughts');
}
