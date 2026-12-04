import {P, bead, between, contact, ease, ellipse, glass, mix, on, tick, type, until,
  type Ink, type Point, type Scene, type Stage} from './geometry';

function visitor(g: Stage,x: number,y: number,r: number,color: Ink,a = 1) {
  bead(g,x,y-r*.38,r*.44,color,a);
  g.path([[x-r*.85,y+r*.88],[x-r*.58,y+r*.47],[x-r*.35,y+r*.32],
    [x+r*.35,y+r*.32],[x+r*.58,y+r*.47],[x+r*.85,y+r*.88]],color,2.4,a,true);
}

export const visitors: Scene = (g,b) => {
  const free=on(b,'free'), real=on(b,'real'), unknown=on(b,'unknown'), lens=between(b,'statistician','sample');
  type(g,'免费使用换来真实提问 · Free Access → Real Prompts',216,135,32,
    until(b,'statistician'),P.white,'left');
  type(g,'Open access',220,218,36,1,P.white,'left');
  tick(g,452,219,13,P.green,free);
  type(g,'“Which herbs work well?”',226,680,32,real,P.lightCyan,'left','sample');
  const funnelTop: Point[]=[[220,271],[397,271],[811,417],[908,417]];
  const funnelBottom: Point[]=[[220,621],[397,621],[811,495],[908,495]];
  g.path(funnelTop,P.lightCyan,3.2,1,true); g.path(funnelBottom,P.lightCyan,3.2,1,true);
  const draw=between(b,'visitors','real');
  for (let r=0;r<4;r++) for (let c=0;c<4;c++) {
    const x=260+79*c+(r%2)*13, y=320+76*r;
    // A few anonymous visitors bring a ballot through the aperture. Their identities stay unknown.
    const outgoing=(r===1&&c===3)||(r===2&&c===2);
    visitor(g,mix(x,814,outgoing?draw:0),mix(y,r===1?438:473,outgoing?draw:0),17,
      outgoing?P.green:P.blue,outgoing?1:.78);
  }
  const cx=mix(976,1083,lens), cy=mix(453,429,lens);
  ellipse(g,cx,cy,100,100,P.lightCyan,4);
  ellipse(g,cx,cy,90,90,P.blue,1.5);
  g.line([cx+70,cy+74,cx+155,cy+162],P.lightCyan,8,1,false,true);
  visitor(g,cx,cy,41,P.lightCyan,until(b,'unknown'));
  type(g,'?',cx,cy,77,unknown,P.gold);
  ellipse(g,cx,cy,111,111,P.gold,2.3,on(b,'demographics')*until(b,'spam'),-2.6,-.8);
  type(g,'访客群体分布并不透明 · Unknown Voter Sample',773,206,30,
    on(b,'statistician')*until(b,'spam'),P.white,'left');

  const forks=[['Unknown voter mix','unknown',P.lightCyan],['Spammers','spam',P.orange],
    ['Self-serving votes','game',P.coral]] as const;
  forks.forEach(([s,cue,color],i)=>{
    const y=254+i*148, a=on(b,cue), x=1324;
    const wire: Point[]=[[1206,425],[1258,425],[1258,y+44],[x-6,y+44]];
    g.path(wire,color,2,mix(.2,1,a),true);
    glass(g,[x,y,376,88],color,mix(.37,1,a));
    type(g,['Visited Arena','Typed a prompt','Cast a ballot'][i],x+40,y+44,29,
      free*until(b,cue),P.white,'left');
    type(g,'?',x+37,y+44,34,a,P.gold);
    type(g,s,x+79,y+44,30,a,P.white,'left');
    contact(g,wire,a,color);
  });
  type(g,'水军与刷榜风险难防 · Spam & Gaming Risks',1699,696,30,on(b,'spam'),P.white,'right');
  g.path([[221,737],[221,751],[417,751]],P.green,2.1,real,true);
  type(g,'Open internet voting',444,751,27,real,P.white,'left');
  type(g,'“A bit of a wild west”',1699,783,38,on(b,'openVote',19)*mix(.8,1,on(b,'west',15)),P.gold,'right');
};

function chessman(g: Stage,x: number,y: number,queen: boolean,color: Ink,a: number) {
  // Silhouettes are drawn in their squares; no dependency on chess glyphs or a symbol font.
  const crown: Point[] = queen
    ? [[-13,-11],[-8,-4],[-4,-14],[0,-5],[6,-14],[9,-4],[14,-10],[9,1],[-9,1],[-13,-11]]
    : [[-10,-3],[-10,-9],[-4,-9],[-4,-15],[4,-15],[4,-9],[10,-9],[10,-3]];
  const base: Point[]=[[-8,2],[-6,8],[-12,11],[-13,15],[13,15],[12,11],[6,8],[8,2]];
  for (const points of [crown,base]) {
    const shape=points.map(([dx,dy]): Point=>[x+dx,y+dy]);
    g.path(shape,P.bg,5.8,a,true);
    g.path(shape,color,2.8,a,true);
  }
}

export const preferenceQuestion: Scene = (g,b) => {
  const chess=on(b,'chess'), move=on(b,'win',44), arena=on(b,'arena'), truth=on(b,'truth');
  type(g,'象棋胜负客观毫不含糊 · Chess: Pure Win or Loss',219,131,30,
    until(b,'asker'),P.white,'left');
  type(g,"提问者往往不知真答案 · Asker Can't Verify Truth",1701,131,31,
    on(b,'asker')*until(b,'hidden'),P.white,'right');
  const cell=49, left=280, top=209, side=8*cell, focus=mix(.48,1,chess)*mix(1,.64,arena);
  g.rect([left,top,side,side],P.lightCyan,2,1,true);
  for (let r=0;r<8;r++) for (let c=0;c<8;c++) if ((r+c)%2===0) {
    g.data([left+c*cell,top+r*cell,cell,cell],P.blue,.84*focus);
  }
  const square=(col: number,row: number): Point=>[left+(col+.5)*cell,top+(row+.5)*cell];
  chessman(g,...square(7,0),false,P.coral,1);
  chessman(g,...square(5,2),false,P.white,1);
  chessman(g,...square(5+move,1),true,P.gold,1);
  const [kx,ky]=square(7,0);
  g.rect([kx-cell/2+2,ky-cell/2+2,cell-4,cell-4],P.coral,2.8,move,true);
  glass(g,[248,612,470,77],P.blue);
  type(g,'Chess Elo',280,652,32,1,P.white,'left');
  type(g,'Checkmate',669,652,31,move,P.gold,'right');

  type(g,'Arena booth',1184,208,36,mix(.56,1,on(b,'booth')),P.white,'left');
  const answers=[['A','It predicts which reply a voter prefers.'],['B','It tells how often an answer is correct.']];
  answers.forEach(([name,s],i)=>{
    const y=272+i*169, color=i?P.purple:P.lightCyan;
    glass(g,[1179,y,522,135],color,mix(.55,1,arena));
    type(g,'Assistant '+name,1210,y+40,27,1,P.white,'left');
    type(g,s,1210,y+95,26,arena*mix(.78,1,on(b,'plausible')),P.white,'left','sample');
  });
  type(g,'What does a rating predict?',1440,625,30,on(b,'asker'));
  const q=on(b,'hidden'), mid: Point[]=[[713,412],[796,412],[829,395]];
  g.path(mid,P.blue,2,.85,true);
  g.path([[1091,395],[1123,412],[1152,412]],P.purple,2,.85,true);
  for (const x of [829,1091]) bead(g,x,395,6,P.gold,on(b,'binary'));
  type(g,'?',960,400,116,mix(.48,1,truth),P.gold);
  type(g,'What hidden biases distort binary human preference?',960,743,42,q,P.white,'center','question');
  type(g,'何种隐偏扭曲二元偏好？ · What Distorts Human Votes?',1698,677,30,q,P.gold,'right');
  // story.ts freezes this pose and adds the only countdown at (960, 831) after speech.
};

export const styleBalance: Scene = (g,b) => {
  const conflate=on(b,'conflate'), polish=between(b,'fluent','beats'), wins=on(b,'beats',55);
  const tilt=.022*on(b,'conflate',40)+.054*polish+.087*wins+.015*on(b,'pressure',48);
  const pivot: Point=[960,398], span=518;
  const ends=([-1,1] as const).map(sign=>[pivot[0]+sign*span*Math.cos(tilt),
    pivot[1]+sign*span*Math.sin(tilt)] as Point);
  type(g,'文风与正确性混为一谈 · Conflates Style & Truth',222,131,34,
    until(b,'fluent'),P.white,'left');
  type(g,'Binary preference',960,218,43,1,P.white);
  g.path([[850,259],[915,259],[960,304],[1005,259],[1070,259]],P.blue,2.4,1,true);
  g.line([960,304,960,365],P.gold,2.4,conflate,true,true);
  g.path([[861,742],[960,413],[1059,742],[861,742]],P.lightCyan,3.3,1,true);
  g.data([828,743,264,17],P.blue,.86);
  g.line([...ends[0],...ends[1]],P.gold,6.4,1,false,true);
  bead(g,...pivot,15,P.blue);
  ellipse(g,...pivot,23,23,P.gold,2.2,conflate);
  for (const [i,[x,y]] of ends.entries()) {
    const color=i?P.orange:P.green;
    const deck=y+172, a=i?on(b,'fluent'):on(b,'truth');
    // Parallel suspensions sit outside the moving text slips throughout the tilt.
    g.line([x-208,y,x+208,y],color,2.9,1,false,true);
    for (const side of [-1,1]) {
      g.line([x+side*208,y,x+side*208,deck],color,2.3,1,false,true);
      bead(g,x+side*208,y,4.5,color);
    }
    glass(g,[x-185,deck-107,370,104],color);
    type(g,i?'Fluent & confident':'Terse & honest',x,deck-77,29,1);
    type(g,i?'Formatted & flattering':'Factually correct',x,deck-36,27,
      i?on(b,'format'):on(b,'truth'));
    g.path([[x-222,deck-9],[x-205,deck+2],[x+205,deck+2],[x+222,deck-9]],color,3.2,1,true);
    type(g,i?'Presentation':'Factual correctness',x,deck+54,28,a*until(b,'intent'));
    type(g,i?'Fits the user’s intent':'Can the voter verify it?',x,deck+54,28,on(b,'intent'));
    if (i===0) {
      ellipse(g,x,y+38,19,19,P.green,1.5,on(b,'verify')*(1-between(b,'intent','fiction')));
      tick(g,x,y+38,11,P.green,on(b,'facts'));
    } else {
      const cues=['fluent','confident','format','flatter','beats'];
      cues.forEach((key,k)=>{
        const drop=on(b,key,32), xx=x-124+k*62, yy=y+51-94*(1-drop);
        // Tokens appear below the beam; each is a vote, not another good fact.
        g.data([xx-16,yy-6,32,12],P.gold,.86*drop);
      });
    }
  }
  const [rx,ry]=ends[1], feedback: Point[]=[[rx+222,ry+163],[1721,ry+163],[1721,218],[1168,218]];
  const reward=on(b,'sycophancy');
  g.path(feedback,P.gold,1.9,reward,true);
  g.line([1197,218,1168,218],P.gold,1.9,reward,true);
  contact(g,feedback,between(b,'sycophancy','intent'),P.gold);
  type(g,'华丽自信压倒简短真话 · Polish Beats Terse Truth',1700,298,29,
    on(b,'fluent')*until(b,'sycophancy'),P.white,'right');
  type(g,'悄然滋生模型迎合倾向 · Incentives for Sycophancy',960,814,32,on(b,'sycophancy'),P.gold);
};
