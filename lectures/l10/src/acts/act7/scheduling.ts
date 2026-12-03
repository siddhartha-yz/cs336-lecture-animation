import {Stage, P, before, bracket, clamp, diamond, ease, ink, mix, move, on, term, trace,
  type Painter, type Point} from './drawing';

const left = 310, pitch = 96, right = 1660;
const edge = (i: number) => left + pitch * i;
const ys = [308, 430, 552, 674];
const starts = [0, 2, 4];
const lengths = [5, 7, 4];
const prompts = [2, 3, 2];
const colors = [P.cyan, P.purple, P.green, P.magenta];
const waitingX = edge(7) + 34;

export const finalHistories = starts.map((column,lane) => ({
  x:edge(column), y:ys[lane], width:(lengths[lane]+[0,3,2][lane])*pitch-11,
}));

function guides(g: Stage, a = 1, firstRail = 1) {
  ys.forEach((y,i) => {
    ink(g, ['A','B','C','D'][i], 248, y, 39, a, colors[i]);
    g.line([left, y+37, right, y+37], P.axis, 1, a*.72*(i===0?firstRail:1), false, true);
  });
  g.line([left,760,right,760],P.axis,1.6,a,true,true);
  ink(g,'t',right+37,760,32,a);
}

function token(g: Stage, lane: number, column: number, amount: number, a: number, prompt = false) {
  const w = (pitch-11) * clamp(amount);
  const alpha = ease(w/20)*a;
  g.data([edge(column), ys[lane]-20, w, 40], prompt ? P.cyan : colors[lane], .87*alpha);
  if (prompt) g.line([edge(column), ys[lane]+27, edge(column)+w, ys[lane]+27],
    P.lightCyan, 2, alpha);
}

function history(g: Stage, lane: number, count: number, a = 1) {
  for (let i = 0; i < lengths[lane]; i++)
    token(g,lane,starts[lane]+i, count-i, a, i<prompts[lane]);
}

function waiting(g: Stage, x: number, a: number) {
  g.rect([x-33,ys[3]-23,66,46],P.magenta,1.5,a,true,true);
  diamond(g,x,ys[3],15,P.magenta,a);
  g.data([x-6,ys[3]-6,12,12],P.magenta,.88*a);
}

function boundary(g: Stage, x: number, a: number) {
  g.line([x,245,x,ys[3]+38],P.gold,2.5,a,false,true,true);
  g.path([[x-8,231],[x,240],[x+8,231]],P.gold,2.5,a,true);
}

export const arrivals: Painter = (g,b) => {
  const live = on(b,'live',45), other = move(b,'visitor','halfway');
  const tensor = on(b,'training',40) * before(b,'here',40);
  const laneInk = mix(1,.19,tensor);
  const unfold=move(b,'live','visitor'), railY=ys[0]+37;
  const feed: Point[] = [[mix(796,left,unfold),mix(683,railY,unfold)],
    [987,mix(683,railY,unfold)],[987,mix(613,railY,unfold)],
    [mix(1220,right,unfold),mix(613,railY,unfold)]];
  g.path(feed,P.purple,2,(1-unfold)*.8,true);
  trace(g,feed,unfold,P.gold,1-unfold);
  guides(g,mix(.20,1,live),unfold);
  const startB = on(b,'typing',32), startC = on(b,'prompts',40);
  history(g,0,2 + 3*move(b,'live','halfway'),laneInk);
  history(g,1,1 + 3*other + 3*move(b,'halfway','length'),startB*laneInk);
  history(g,2,2 + 2*move(b,'length','finish'),startC*laneInk);
  waiting(g,waitingX,on(b,'changing',42));

  // The first two inputs have the same two prefix marks even at different entry times.
  const same = on(b,'shared') * before(b,'training');
  for (const i of [0,1]) {
    const end=mix(edge(starts[i])+2,edge(starts[i]+2)-11,move(b,'shared','same'));
    bracket(g,edge(starts[i]),end,ys[i]-39,8,P.lightCyan,same);
  }
  for (const i of [0,1,2]) {
    const x = edge(starts[i]+lengths[i])-11;
    g.line([x,ys[i]-33,x,ys[i]+28],colors[i],2.2,on(b,'finish')*laneInk,false,true);
  }

  term(g,'到达','Arrival',184,118,live*before(b,'finish'));
  term(g,'完成','Completion',184,118,on(b,'finish')*before(b,'here'));
  term(g,'到达','Arrival',184,118,on(b,'here')*b.exit());
  const dense = on(b,'tensor',25);
  ink(g,'B × S',1162,161,32,tensor,P.lightCyan,'right');
  for (let r=0;r<3;r++) for (let c=0;c<8;c++)
    g.data([1202+c*54,118+r*31,50,27],P.blue,.88*tensor*mix(.24,1,dense));
  bracket(g,1202,1630,218,-8,P.lightCyan,tensor*on(b,'shape'));
  const owned=move(b,'conversations','history');
  for(const i of [0,1,2]) {
    const y=ys[i]+36;
    trace(g,[[edge(starts[i]),y],[edge(starts[i]+lengths[i])-11,y]],owned,colors[i],on(b,'conversations'));
  }
};

export const staticBatch: Painter = (g,b) => {
  const retire = on(b,'early',28), queue = on(b,'newArrival');
  const choose = move(b,'move','generation');
  const rule = on(b,'fixed')*(1-choose);
  const future = 2 + 3*move(b,'longer','start');
  const current = edge(9), projected = edge(9+future);
  const gate = mix(projected,current,choose);
  guides(g);
  history(g,0,5,mix(1,.19,retire));
  history(g,1,7);
  history(g,2,4,mix(.84,1,choose));
  token(g,2,8,on(b,'decode',35),1);
  waiting(g,waitingX,1);
  term(g,'固定批次','Static batch',184,118,b.intro()*before(b,'newArrival'));
  term(g,'等待','Waiting',184,118,queue*before(b,'orca'));
  ink(g,'Orca',184,118,43,on(b,'orca')*b.exit(),P.white,'left');

  // The open cells are the remaining work under the static policy. Only
  // the projection retracts when the scheduler moves inside generation.
  for (let i=0;i<5;i++) {
    const fraction=clamp(future-i);
    g.rect([edge(9+i),ys[1]-20,(pitch-11)*fraction,40],P.purple,2,rule*ease(fraction),true);
  }
  const free = edge(5);
  bracket(g,free,gate,ys[0]+63,-9,P.coral,retire*rule);
  ink(g,'idle',free+70,ys[0],28,retire*rule,P.coral);
  boundary(g,gate,on(b,'fixed'));
  ink(g,'batch end',gate,195,30,rule,P.gold);
  const track: Point[] = [[waitingX+28,ys[3]],[gate,ys[3]]];
  g.path(track,P.magenta,2.5,on(b,'wait')*rule,true,true);
  trace(g,track,move(b,'wait','longer'),P.magenta,rule);
  g.dot(gate,ys[3],6,P.magenta,queue*rule,true);
  bracket(g,current,projected,ys[1]-43,9,P.purple,rule);
  const step = on(b,'choose');
  bracket(g,current,edge(10),202,10,P.gold,step);
  ink(g,'decode step',current+pitch/2,157,28,step,P.gold);
  trace(g,[[current,ys[1]-40],[current,ys[0]-35]],
    move(b,'active','decodeStep'),P.gold,step);
};

export const iterations: Painter = (g,b) => {
  const first = on(b,'token',20), ends = on(b,'ended',26);
  const join = move(b,'admit','others'), second = on(b,'another',28);
  const third = move(b,'each','participants');
  guides(g);
  term(g,'迭代调度','Iteration scheduling',184,118,b.intro()*b.exit());
  history(g,0,5,.18);
  history(g,1,7);
  history(g,2,4,mix(1,.18,ends));
  token(g,2,8,1,mix(1,.18,ends));
  token(g,1,9,first,1);
  token(g,2,9,first,mix(1,.18,ends));

  const stop = edge(10)-11;
  g.line([stop,ys[2]-30,stop,ys[2]+30],P.green,3,ends,false,true);
  const queueRoute: Point[] = [[waitingX+27,ys[3]],[edge(10)-12,ys[3]]];
  g.path(queueRoute,P.magenta,1.8,(1-join)*.65,true,true);
  waiting(g,mix(waitingX,edge(10)-40,join),1-.82*second);
  token(g,1,10,second,1);
  token(g,3,10,second,1);
  token(g,1,11,third,1);
  token(g,3,11,third,1);

  const stepX = edge(9+first+second+third);
  boundary(g,stepX,1);
  bracket(g,edge(9),edge(10),202,10,P.gold,1);
  ink(g,'decode step',edge(9.5),157,28,1,P.gold);
  g.line([edge(10),245,edge(10),ys[3]+38],P.lightCyan,1.2,on(b,'inspect')*.48,false,true,true);
  g.line([edge(11),245,edge(11),ys[3]+38],P.lightCyan,1.2,on(b,'again')*.48,false,true,true);
  const active = on(b,'continuous');
  for (const i of [1,3]) {
    g.line([edge(11)+12,ys[i]-36,stepX-11,ys[i]-36],colors[i],2,active*third,false,true);
  }
};
