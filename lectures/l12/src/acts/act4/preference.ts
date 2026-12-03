import {ballot, bezier, bracket, ease, face, heading, ink, mix, on, P, packet, pointOn,
  span, term, trace, type Point, type Scene, type Stage} from './marks';

const chessmen: Record<string,Point[]> = {
  pawn: [[-6,8],[6,8],[4,5],[2,1],[4,-2],[4,-5],[2,-7],[-2,-7],[-4,-5],[-4,-2],[-2,1],[-4,5],[-6,8]],
  rook: [[-8,8],[8,8],[5,4],[5,-2],[7,-3],[7,-8],[3,-8],[3,-4],[-3,-4],[-3,-8],[-7,-8],[-7,-3],[-5,-2],[-5,4],[-8,8]],
  knight: [[-7,8],[7,8],[5,2],[5,-3],[1,-8],[-2,-9],[-2,-6],[-7,-2],[-6,1],[-1,-1],[-5,5],[-7,8]],
  bishop: [[-7,8],[7,8],[3,4],[2,1],[5,-2],[4,-5],[1,-9],[-3,-5],[-5,-2],[-2,1],[-3,4],[-7,8]],
  queen: [[-7,8],[7,8],[4,4],[7,-6],[3,-3],[0,-9],[-3,-3],[-7,-6],[-4,4],[-7,8]],
  king: [[-7,8],[7,8],[4,4],[5,0],[3,-3],[1,-3],[1,-6],[4,-6],[4,-8],[1,-8],[1,-10],
    [-1,-10],[-1,-8],[-4,-8],[-4,-6],[-1,-6],[-1,-3],[-3,-3],[-5,0],[-4,4],[-7,8]],
};
const backRank = ['rook','knight','bishop','queen','king','bishop','knight','rook'];
const pieces = [0,1,6,7].flatMap(row => backRank.map((major,col) => {
  const piece = row===1 || row===6 ? 'pawn' : major;
  const points: Point[] = chessmen[piece].map(([x,y]) => [257+24*col+x,212+24*row+y]);
  return {points,color:row<2 ? P.lightCyan : P.white};
}));
function chessboard(g: Stage, a: number) {
  const x = 245, y = 200, s = 24;
  g.rect([x,y,8*s,8*s],P.blue,2,a,true);
  for (let row=0; row<8; row++) for (let col=0; col<8; col++) {
    if ((row+col)%2 === 1) g.data([x+col*s,y+row*s,s,s],P.blue,.31*a);
  }
  for (const {points,color} of pieces) g.path(points,color,1.45,a);
}

function seats(g: Stage, a: number, dy = 0) {
  face(g,[248,547+dy,148,82],'A',P.blue,a,44);
  face(g,[479,547+dy,148,82],'B',P.blue,a,44);
  g.path([[322,629+dy],[322,661+dy],[553,661+dy],[553,629+dy]],P.blue,2.4,a,true);
}
const questionBallot: Point = [916,589];
const toIntent = bezier([971,589],[1090,589],[1058,521],[1176,521]);
const toFact = bezier([971,589],[1090,589],[1058,677],[1176,677]);

export const preferenceQuestion: Scene = (g,b) => {
  const chess = on(b,'chess'), result = on(b,'result'), arena = on(b,'arena',52);
  heading(g,'胜负','Game result',chess);
  chessboard(g,mix(.75,1,chess));
  ink(g,'Chess',489,255,37,{align:'left',a:chess});
  trace(g,[[460,299],[990,299],[1022,267],[1122,267]],on(b,'win'),P.blue);
  trace(g,[[996,299],[1026,344],[1483,344],[1483,321]],on(b,'drawn'),P.blue);
  face(g,[1122,215,210,105],'Win',P.blue,on(b,'win'),40);
  face(g,[1378,215,210,105],'Draw',P.blue,on(b,'drawn'),40);
  bracket(g,1105,1604,377,on(b,'evidence'));
  packet(g,[[465,299],[983,299]],span(b,'play','evidence'),P.gold,result,15);

  seats(g,mix(.21,1,arena));
  ink(g,'Arena',249,485,37,{align:'left',a:arena});
  const prefers = on(b,'prefers',48);
  trace(g,[[650,589],[860,589]],on(b,'asker'),P.blue);
  ballot(g,...questionBallot,prefers);
  bracket(g,852,980,636,on(b,'vote',24));
  const intent = on(b,'intent',20), doubt = on(b,'doubt',38);
  trace(g,toIntent,on(b,'outside',60),P.gold,.82,2.4,true);
  trace(g,toFact,on(b,'answer',38),P.gold,.70,2.4,true);
  for (const [y,zh,en,a] of [
    [521,'用户意图','User intent',intent],
    [677,'事实正确','Correctness',doubt],
  ] as const) {
    g.rect([1188,y-13,26,26],P.gold,2,a,true);
    term(g,zh,en,1250,y,32,{a,align:'left',rise:a});
  }
  // The fixed picture ends here. The shared clock adds the only arc after the last spoken frame.
};

const observation = bezier(questionBallot,[916,502],[842,457],[761,457]);
const grounds = [266,457,648].map(y => bezier([816,457],[1010,457],[1026,y],[1197,y]));
export const pleasantOrCorrect: Scene = (g,b) => {
  const lift = span(b,'observe','real'), observed = on(b,'preferred',14);
  const [cx,cy] = pointOn(observation,lift);
  seats(g,mix(1,.72,lift),-131*lift);
  trace(g,[[649,457],[709,457]],lift,P.blue);
  ballot(g,cx,cy);
  ink(g,'1 vote',761,544,37,{a:observed,role:'number'});
  bracket(g,704,818,499,observed);
  const confidence = on(b,'accuracy',24), flatter = on(b,'flatters',40);
  heading(g,'正确性','Correctness',confidence);
  trace(g,[[816,457],[940,457]],on(b,'unknown',60),P.purple,.75*(1-on(b,'style')),2,true);
  bracket(g,248,627,570,on(b,'intent')*(1-on(b,'fact')));
  const cues = ['accuracy','style','agrees'];
  const reconsider = on(b,'folded',58);
  for (const [i,y] of [266,457,648].entries()) {
    const t = on(b,cues[i],32);
    trace(g,grounds[i],t,P.purple,.78,2.6,true);
    // Hollow endpoints stay hollow even when considered by the voter.
    g.rect([1195,y-10,20,20],P.purple,2,t,true);
    g.glass([1244,y-51,419,102],P.purple,.95*t);
    if (i<2) ink(g,i===0 ? 'Accuracy' : 'Style',1453,y,37,{a:t});
    else {
      ink(g,'Agreement',1453,y,37,{a:t*(1-ease(flatter/.44))});
      const a = ease((flatter-.48)/.52);
      term(g,'迎合','Sycophancy',1453,y,34,{a,rise:a});
    }
    packet(g,[...grounds[i]].reverse(),reconsider,P.purple,.9,11);
  }
  const fact = on(b,'check'), possible = on(b,'win',46);
  trace(g,grounds[0],span(b,'check','fact'),P.gold,fact*.82*(1-flatter),2);
  trace(g,grounds[2],span(b,'flatters','win'),P.gold,.80*(1-span(b,'candid','preference')),2);
  bracket(g,1244,1663,725,possible*(1-on(b,'correctness')));
  // The three explanations never increment the one observed vote.
  bracket(g,685,837,590,on(b,'single',16));
};
