import {Clock, Stage, P, anchor, bracket, glass, ink, lead, mix, on, signal, solid, travel, until,
  type Point} from './drawing';

export function textToAction(g: Stage, b: Clock) {
  const turn = on(b,'flip',52), old = mix(1,.42,turn), oldInk = mix(1,.78,turn);
  const loop = mix(.34,1,turn), wrap = on(b,'wrap'), tools = on(b,'tools');
  const feedback = on(b,'feedback'), grade = on(b,'grade');
  anchor(g,'从说了什么到做了什么','From What It Says to Does',220,151,32,until(b,'wrap'));
  glass(g,[217,230,425,386],P.blue,old);
  ink(g,'Chat / Exam',248,273,40,oldInk,'left');
  g.line([242,315,618,315],P.blue,1.8,old);
  ink(g,'Continuation',246,363,25,oldInk,'left');
  const focusY=mix(411,486,travel(b,'tokens','exam'))+79*travel(b,'exam','chat');
  g.line([625,focusY-13,625,focusY+13],P.lightCyan,2.2,old*on(b,'say'),false,true);
  ink(g,'… founded in',246,411,24,oldInk,'left',P.white,'sample');
  glass(g,[465,374,147,74],P.cyan,old);
  ink(g,'1885',538,411,32,oldInk*mix(.55,1,on(b,'tokens')));
  ink(g,'Choice',246,486,25,oldInk,'left');
  for (const [i,letter] of ['A','B','C','D'].entries()) {
    const x = 371+62*i;
    glass(g,[x,455,58,62],P.blue,old);
    ink(g,letter,x+29,486,25,oldInk*mix(.55,1,on(b,'exam')));
  }
  ink(g,'Chat',246,565,25,oldInk,'left');
  ink(g,'prompt → reply',371,565,24,oldInk*mix(.55,1,on(b,'chat')),'left',P.white,'sample');

  const bridge: Point[] = [[654,425],[783,425]];
  lead(g,bridge,P.lightCyan,mix(.4,1,turn));
  signal(g,bridge,travel(b,'flip','act'),P.gold);
  glass(g,[798,207,901,418],P.gold,loop);
  ink(g,'Agent scaffold',831,255,42,loop,'left');
  glass(g,[848,318,330,145],P.cyan,mix(.39,1,on(b,'model')));
  ink(g,'Language model',1013,368,36,mix(.5,1,on(b,'model')));
  // The three strips are the model layers inside the orchestrator, not steps in the environment.
  for (let i=0;i<3;i++) solid(g,[912,409+i*11,202,4],P.blue,mix(.4,1,wrap));
  const call: Point[] = [[1190,367],[1315,367]];
  const response: Point[] = [[1488,419],[1488,466]];
  const back: Point[] = [[1320,530],[1013,530],[1013,477]];
  lead(g,call,P.gold,loop);
  lead(g,response,P.gold,loop);
  lead(g,back,P.green,loop);
  signal(g,call,travel(b,'calls','tools'),P.gold);
  signal(g,response,travel(b,'tools','feedback'),P.gold);
  signal(g,back,travel(b,'feedback','back'),P.green);
  glass(g,[1330,324,316,82],P.gold,mix(.35,1,tools));
  ink(g,'Tool call',1488,366,34,mix(.46,1,tools));
  glass(g,[1330,478,316,104],P.green,mix(.35,1,turn));
  ink(g,'Environment',1488,530,33,mix(.46,1,turn));
  ink(g,'feedback',1158,567,25,mix(.32,1,feedback),'center',P.green);
  anchor(g,'智能体即模型加脚手架','Agent = LM + Scaffold',1698,151,32,
    on(b,'wrap')*until(b,'grade'),'right');

  const result: Point[] = [[1488,591],[1488,671],[1411,671]];
  lead(g,result,P.gold,mix(.25,1,grade));
  glass(g,[1052,637,345,74],P.green,mix(.32,1,grade));
  ink(g,'Changed state',1225,674,30,mix(.4,1,on(b,'outcome')));
  bracket(g,798,1699,739,-20,mix(.32,1,grade));
  anchor(g,'按一连串行动结果判分','Grade Real Action Outcomes',1698,784,32,grade,'right');
}
