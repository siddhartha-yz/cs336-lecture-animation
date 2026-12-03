import {answer, ballot, bezier, bracket, ease, face, heading, ink, keyOutline, mix, on, P, packet, pointOn,
  span, term, trace, type Point, type Scene, type Stage} from './marks';

// Botanical contours of the object in the prompt. No ingredients are supplied as answers.
const contours = [
  bezier([415,314],[355,277],[323,345],[367,391]),
  bezier([367,391],[396,420],[418,409],[425,448]),
  bezier([425,448],[431,415],[425,411],[455,389]),
  bezier([455,389],[514,341],[476,285],[415,314]),
  bezier([413,309],[413,267],[381,249],[373,212]),
  bezier([373,212],[424,221],[436,263],[413,309]),
  bezier([420,307],[433,273],[437,223],[491,198]),
  bezier([491,198],[497,239],[474,272],[436,281]),
  bezier([425,303],[442,269],[466,236],[491,198]),
  bezier([405,301],[378,288],[354,281],[341,250]),
  bezier([341,250],[381,245],[395,273],[405,301]),
];
const veins = [
  bezier([362,336],[365,319],[379,313],[395,317]),
  bezier([351,350],[358,374],[381,389],[392,391]),
  bezier([374,368],[382,379],[393,385],[402,386]),
  bezier([451,266],[466,257],[476,254],[481,246]),
  bezier([381,225],[391,244],[402,258],[407,280]),
];
const words = ['beet salad', 'herbs', 'work well', 'won’t'];
const fork: Point[][] = [
  bezier([862,476],[1029,476],[994,299],[1180,299]),
  bezier([862,476],[1029,476],[994,581],[1180,581]),
];
function request(g: Stage, strengths: number[], plant: number, focus = 1) {
  for (const path of contours) g.path(path, P.cyan, 3.3, plant*focus, true);
  for (const path of veins) g.path(path, P.lightCyan, 1.65, .76*plant*focus);
  for (const [i, word] of words.entries()) {
    const x = [214, 439, 214, 439][i], y = i < 2 ? 483 : 572;
    const a = strengths[i]*focus;
    g.rect([x,y,205,69], P.cyan, 1.4, .18*(1-strengths[i]), true);
    face(g, [x,y,205,69], word, P.cyan, a, 32);
  }
  bracket(g, 207, 651, 682, focus);
}
function forks(g: Stage, draw: number, a = 1) {
  trace(g, [[685,476],[862,476]], 1, P.gold, a, 2.8);
  for (const route of fork) trace(g, route, draw, P.gold, a, 3);
  g.data([855,469,14,14], P.gold, .86*a);
}
function answerKey(g: Stage, dx: number, a: number) {
  const x = 1448+dx, y = 456;
  keyOutline(g,x,y,a);
  ink(g, 'Answer key', x, y+56, 26, {color: P.gloss, a});
}

export const beetSalad: Scene = (g,b) => {
  const plant = on(b,'beet'), ways = span(b,'plenty','ways');
  heading(g,'甜菜沙拉','Beet salad',plant);
  request(g, ['beet','herbs','works','wont'].map(c => on(b,c,22)), mix(.22,1,plant));
  const off = .25*span(b,'written','key')+.75*span(b,'key','compare');
  answerKey(g, 96*off, .78*(1-off));
  forks(g, ways, mix(.26,1,ways));
  term(g,'开放请求','Open-ended request',1180,196,32,
    {align:'left', a:ways, rise:ways});
  const look = span(b,'help','unsure'), judgment = on(b,'judge',50);
  for (const [i,y] of [299,581].entries()) {
    // Open at the right: these are two possible continuations, with no proposed wording.
    const x = 1180, end = mix(x+105,1580,ways);
    trace(g, [[end,y-35],[x,y-35],[x,y+35],[end,y+35]], ways, P.blue, .75, 2);
    const reading = span(b,'exact','mind');
    const t = i ? reading : look;
    const xx = mix(1198,1540,t);
    g.line([xx,y-13,xx,y+13],P.gold,2.8,ease(t/.12)*ease((1-t)/.12));
    bracket(g, x, end, y+56, judgment*.86);
  }
};

const ticketRoute: Point[] = [[1598,689],[1672,689],[1672,440],[1380,440]];
export const twoAnswers: Scene = (g,b) => {
  const paired = on(b,'two',42), choice = on(b,'prefer',38), filed = on(b,'compare',55);
  heading(g,'匿名对答','Blind pair',on(b,'arena'));
  request(g,[1,1,1,1],1,mix(1,.68,paired)*mix(1,.68,filed));
  forks(g,1,mix(.85,.56,paired));
  for (const route of fork) packet(g,route,span(b,'random','names'),P.blue);
  term(g,'两两偏好','Pairwise preference',1180,177,31,
    {a:choice, rise:choice, align:'left'});
  for (const [i,y] of [246,528].entries()) {
    g.rect([1180,y,400,106],P.blue,1.5,.32*(1-paired),true);
    answer(g,[1180,y,400,106],i ? 'B' : 'A',
      i ? [.94,.63] : [.78,.94], P.blue,paired);
  }
  const asker = on(b,'person'), question = span(b,'prompt','request');
  ink(g,'Chatbot Arena',218,746,34,{align:'left',a:asker, rise:asker});
  trace(g,[[686,476],[862,476]],question,P.cyan,1,3.5);
  const anonymous = on(b,'names',26);
  // Only the pair of letters is exposed. The vote is filed under the pair, without selecting a winner.
  for (const y of [246,528]) bracket(g,1180,1280,y+126,
    anonymous*mix(.9,.18,choice));
  const cues = ['first','second','equal','bad'];
  for (const [i,name] of ['A','B','Tie','Both bad'].entries()) {
    const a = on(b,cues[i],13), x = 800+i*211;
    face(g,[x,724,190,70],name,P.blue,a*mix(1,.24,filed),33);
    const next = i+1 < cues.length ? on(b,cues[i+1],20) : on(b,'visit',22);
    bracket(g,x,x+190,812,a*(1-next));
  }
  const t = span(b,'visit','compare'), arrival = on(b,'compare');
  const [x,y] = pointOn(ticketRoute,t);
  trace(g,ticketRoute,t,P.gold,.52*(1-span(b,'chose','abstract')),2);
  ballot(g,x,y,on(b,'visit',24));
  bracket(g,1308,1452,482,arrival);
  g.line([1308,440,1258,440],P.blue,2,arrival);
  g.line([1452,440,1502,440],P.blue,2,arrival);
  ink(g,'A : B',1380,384,26,{a:arrival});
};
