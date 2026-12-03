import {ballot, bezier, bracket, ease, face, heading, ink, mix, on, P, packet, pointOn,
  span, term, trace, type Point, type Scene, type Stage} from './marks';

const eloPoint = (u: number): Point => [
  mix(947,1653,u), mix(682,254,1/(1+Math.exp(-7*(u-.5)))),
];
const eloCurve = Array.from({length: 81}, (_,i) => eloPoint(i/80));
const toLedger = bezier([1380,440],[1090,440],[796,635],[477,635]);
const backToVoter = bezier([525,595],[823,595],[1172,337],[1549,337]);

export const ratings: Scene = (g,b) => {
  const ratings = on(b,'elo'), pair = on(b,'rating'), difference = on(b,'difference');
  const probability = on(b,'probability',15), fit = on(b,'fit',60);
  heading(g,'埃洛分差','Elo rating difference',ratings);
  face(g,[247,274,174,92],'A',P.blue,1,45);
  face(g,[589,274,174,92],'B',P.blue,1,45);
  g.path([[334,366],[334,405],[676,405],[676,366]],P.blue,2.5,1,true);
  bracket(g,249,763,717,.74);
  ink(g,'A : B',506,318,32);
  // Successive comparisons are slips in a pile. Only the model pair is identified.
  const first = span(b,'votes','elo');
  ballot(g,...pointOn(toLedger,first),1,mix(1,1.34,first));
  const landings = ['chess','comparisons','likely','many'];
  for (const [i,cue] of landings.entries()) {
    const t = on(b,cue,72);
    const x = mix(506,489+12*i,t), y = mix(434,625-10*i,t);
    ballot(g,x,y,ease(t/.22),1.34);
  }
  ink(g,'Votes',505,769,28,{color:P.gloss});

  const chart = g.items.length;
  g.line([947,706,1680,706],P.axis,2,1,true,true);
  g.line([947,706,947,236],P.axis,2,1,true,true);
  ink(g,'P(A wins | A or B)',947,189,29,{align:'left',role:'formula'});
  const middle = eloPoint(.5);
  g.line([middle[0],706,middle[0],716],P.axis,2,difference);
  ink(g,'0',middle[0],753,29,{a:difference,role:'number'});
  // Set the model indices in the same face as the axis, without relying on a beta-shaped subscript B.
  ink(g,'R',1565,762,35,{a:difference,role:'formula'});
  ink(g,'A',1585,776,21,{a:difference,role:'formula'});
  ink(g,'−',1619,762,29,{a:difference,role:'formula'});
  ink(g,'R',1654,762,35,{a:difference,role:'formula'});
  ink(g,'B',1674,776,21,{a:difference,role:'formula'});
  trace(g,eloCurve,on(b,'elo',115),P.blue,.92,4);
  g.line([947,middle[1],middle[0],middle[1]],P.axis,1.5,probability,false,false,true);
  ink(g,'1/2',909,middle[1],31,{align:'right',a:probability,role:'number'});
  const u = .5+.29*span(b,'increase','smoothly'), [x,y] = eloPoint(u);
  g.line([x,y+12,x,701],P.gold,1.6,probability*.75,false,false,true);
  g.line([950,y,x-12,y],P.gold,1.6,.65*on(b,'raise'),false,false,true);
  g.data([x-8,y-8,16,16],P.gold,.86*probability);
  term(g,'偏好概率','Preference probability',1010,825,29,{align:'left',a:pair,rise:pair});
  const chartStrength = mix(1,.23,on(b,'many',55));
  for (const m of g.items.slice(chart)) m.a *= chartStrength;
  const link: Point[] = [[644,615],[752,615],[828,539],[898,539]];
  trace(g,link,on(b,'fit',60),P.gold,.68*fit,2.5);
  packet(g,link,span(b,'comparisons','likely'),P.gold,fit,14);
  bracket(g,247,763,386,span(b,'name','summary'));
};

function person(g: Stage, x: number, y: number, color: string, a: number) {
  const head: Point[] = Array.from({length:33},(_,i) => {
    const angle = i*Math.PI/16;
    return [x+14*Math.cos(angle),y-19+14*Math.sin(angle)];
  });
  g.path(head,color,2.6,a,true);
  g.path(bezier([x-30,y+30],[x-29,y-8],[x+29,y-8],[x+30,y+30]),color,2.6,a,true);
}
const entry: Point[] = [[446,498],[600,498],[741,498],[869,411],[1000,411]];
const genuine = bezier([1030,411],[1165,411],[1275,337],[1489,337]);
const spam = bezier(genuine[9],[1238,398],[1272,558],[1451,558]);
const interest = bezier(spam[16],[1288,529],[1278,657],[1451,657]);

export const visitors: Scene = (g,b) => {
  const locate = span(b,'arena','free'), zoomOut = span(b,'visitors','population');
  const boundary = on(b,'site',44);
  g.camera(1+.075*locate*(1-zoomOut),0,0,[1549,337]);
  heading(g,'访问者样本','Visitor sample',on(b,'arena'));
  // The broken left edge is the free entrance. The outside has no count or percentage.
  const edge = mix(.30,1,boundary);
  g.path([[662,412],[662,232],[1657,232],[1657,727],[662,727],[662,583]],
    P.gold,2.6,edge,true);
  term(g,'自我选择','Self-selection',702,178,30,{align:'left',a:boundary,rise:boundary});
  person(g,316,387,P.gloss,.66);
  person(g,403,457,P.gloss,.48);
  const demographics = on(b,'demographics',46), who = on(b,'population');
  ink(g,'Population ?',248,594,31,{align:'left',color:P.gloss,a:who*(1-ease(demographics/.45))});
  ink(g,'Demographics ?',248,594,31,{align:'left',color:P.gloss,a:ease((demographics-.50)/.50)});
  const free = on(b,'free',21), own = on(b,'prompt');
  face(g,[521,449,229,97],'Free access',P.blue,free,33);
  trace(g,[[432,498],[502,498]],own,P.cyan);
  trace(g,entry.slice(2),own,P.cyan,.92);
  packet(g,entry.slice(2),span(b,'prompt','ask'),P.cyan);
  person(g,1020,392,P.cyan,1);
  ink(g,'Prompt',1005,319,31,{a:own});
  person(g,1180,345,P.cyan,own*.66);
  const stream = on(b,'ask',56);
  trace(g,genuine,stream,P.cyan,.90);
  packet(g,genuine,span(b,'ask','useful'),P.cyan,1,17);
  packet(g,genuine,span(b,'useful','test'),P.cyan,1,17);
  ballot(g,...pointOn(backToVoter,locate),mix(1,.65,locate*(1-stream)),mix(1.34,.89,locate));
  ink(g,'Vote',1549,408,31,{a:stream});
  const uncertain = on(b,'unknown');
  g.path([[248,633],[248,648],[467,648],[467,633]],P.gloss,1.7,uncertain);
  for (const [i,route] of [spam,interest].entries()) {
    const t = i ? span(b,'stake','entrant') : on(b,'spam',26);
    trace(g,route,t,P.coral,.76,2.3,true);
    g.rect([1453,route.at(-1)![1]-8,16,16],P.coral,2,t);
    ink(g,i ? 'Stake ?' : 'Spam ?',1500,route.at(-1)![1],28,{align:'left',a:t});
  }
};
