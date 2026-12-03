import {P, between, bracket, ease, math, mix, on, term, trace, type Painter, type Stage} from './ink';

// One contiguous phrase from this shot's narration. Use the actual same prefix
// on both tracks, including when the verification pass is replayed in the next shot.
const words = ['propose','a','few','tokens'];
const xs = [669,935,1201,1467], slot = 180, draftY = 300, verifyY = 608;
const qs = ['q₁','q₂','q₃','q₄'];

function tracks(g: Stage, slotInk = 1) {
  g.glass([184,409,258,89],P.cyan);
  math(g,'… draft model',313,454,32);
  math(g,'c',313,365,34,1,P.lightCyan);
  g.path([[444,454],[494,454],[494,draftY],[562,draftY]],P.purple,2,1,true);
  g.path([[494,454],[494,verifyY],[562,verifyY]],P.cyan,2,1,true);
  for (const y of [draftY,verifyY]) {
    xs.forEach((x,i) => {
      g.rect([x-slot/2,y-46,slot,92],P.axis,1.3,.55*slotInk,true);
      if (i>0) g.line([xs[i-1]+slot/2+8,y,x-slot/2-10,y],
        y===draftY?P.purple:P.cyan,2,.65,true,true);
    });
  }
}

function word(g: Stage, i: number, y: number, color: string, a: number) {
  g.glass([xs[i]-slot/2,y-46,slot,92],color,a);
  math(g,words[i],xs[i],y,35,a);
}

function scores(g: Stage, a: number, strengths: number[]) {
  // One pass returns a vector. The four fingers light up simultaneously.
  const railY = verifyY+93;
  g.line([xs[0],railY,xs[strengths.length-1],railY],P.lightCyan,2.5,a,false,true);
  strengths.forEach((strength,i) => {
    const x = xs[i], f = a*strength;
    g.line([x,verifyY+48,x,railY],P.lightCyan,2,f);
    g.dot(x,railY,6,P.lightCyan,f,true);
    math(g,qs[i],x,railY+45,30,f,P.lightCyan);
  });
}

function cursor(g: Stage, x: number, a: number) {
  g.path([[x-13,211],[x,227],[x+13,211]],P.gold,3,a,true);
  g.line([x,185,x,223],P.gold,2.5,a,false,true);
}

export const draftAndVerify: Painter = (g,b) => {
  const finished = between(b,'target','evaluate');
  const slotInk = 1-ease(finished/.035)+ease((finished-.965)/.035);
  tracks(g,slotInk);
  term(g,'草稿','Draft',256,134,b.intro());
  term(g,'核查','Verify',256,760,on(b,'checking'));
  const reset = on(b,'draft',29);
  const first = [on(b,'fast'),on(b,'generating'),on(b,'next'),0];
  const second = [on(b,'draft',28),on(b,'propose',28),on(b,'tokens',25),on(b,'four',21)];
  const known = on(b,'known',38), earlierPass = on(b,'parallel',33)*(1-reset);
  const readout = on(b,'onePass',18);
  const advance = mix(xs[0],xs[1],between(b,'generating','decision')) +
    (xs[2]-xs[1])*between(b,'position','next');
  const finalAdvance = xs[0] + (xs[1]-xs[0])*between(b,'draft','propose') +
    (xs[2]-xs[1])*between(b,'propose','tokens') + (xs[3]-xs[2])*between(b,'tokens','four');
  cursor(g,advance,on(b,'fast')*(1-ease(2*reset)));
  cursor(g,finalAdvance,ease(2*reset-1)*(1-finished));
  trace(g,[[445,454],[494,454],[494,draftY],[562,draftY]],between(b,'trust','generating'),
    P.purple,on(b,'trust')*(1-on(b,'decision')),3,6);
  xs.forEach((_,i) => {
    const a = Math.max(first[i]*(1-reset),second[i]);
    const y = mix(draftY,verifyY,finished);
    g.glass([xs[i]-slot/2,y-46,slot,92],P.purple,a*(1-finished));
    g.glass([xs[i]-slot/2,y-46,slot,92],P.cyan,a*finished);
    math(g,words[i],xs[i],y,35,a);
    word(g,i,draftY,P.purple,.30*ease((finished-.56)/.44));
    // The earlier check has only the known prefix. The final four-word
    // draft then travels down as a single rigid segment.
    word(g,i,verifyY,P.cyan,first[i]*known*(1-reset));
  });
  scores(g,earlierPass,[1,1,1]);
  scores(g,on(b,'evaluate',32),xs.map(()=>mix(.72,1,readout)));
  bracket(g,xs[0]-90,xs[3]+90,209,14,P.gold,on(b,'four')*finished);
};

export const orderedChecks: Painter = (g,b) => {
  tracks(g);
  const attention = on(b,'each',38), reject = on(b,'reject',28), discard = on(b,'later',52);
  term(g,'并行打分','Parallel scoring',256,134,b.intro()*(1-ease(2*attention)));
  term(g,'依序接受','Prefix acceptance',256,134,ease(2*attention-1));
  const advance = between(b,'prefix','left'), third = between(b,'left','token');
  const activeX = mix(xs[0],xs[1],advance) + (xs[2]-xs[1])*third;
  const burst = on(b,'bursts',36);
  const keep = [on(b,'prefix',28),on(b,'left',26)];
  const alphas = [1,1,mix(1,.48,reject),mix(1,.18,discard)];
  trace(g,[[xs[0]-90,235],[xs[3]+90,235]],between(b,'guesses','cheap'),P.purple,
    on(b,'guesses')*(1-on(b,'target')),2,7);
  xs.forEach((_,i) => {
    word(g,i,draftY,P.purple,mix(.43,1,on(b,'draft'))*alphas[i]);
    word(g,i,verifyY,P.cyan,alphas[i]);
    if(i<2) g.line([xs[i]-60,draftY+63,xs[i]+60,draftY+63],P.lightCyan,4,keep[i]);
  });
  // Four conditional distributions share c. Bracket j ends immediately
  // before x_j; not one of the four scores consults its own sampled token.
  const dependencies = on(b,'scores',42);
  xs.forEach((x,i) => {
    const y = 387+31*i, end = x-119;
    const attent = 1-ease(Math.abs(activeX-x)/260);
    const a = dependencies * mix(.48,mix(.18,1,attent),attention) * alphas[i];
    bracket(g,513,end,y,-11,P.lightCyan,a);
    g.path([[end,y],[x,y],[x,verifyY-55]],P.cyan,1.5,a,false,true);
    g.line([end+32,y,end+4,y],P.lightCyan,2,a,true);
  });
  scores(g,mix(.65,1,on(b,'together',27)),alphas);
  cursor(g,activeX,attention*(1-.82*reject));
  g.path([[xs[2]-17,222],[xs[2]+17,188]],P.coral,5,reject,true);
  g.path([[xs[2]-17,188],[xs[2]+17,222]],P.coral,5,reject,true);
  bracket(g,xs[2]-84,xs[3]+84,794,-12,P.coral,on(b,'aside')*.70);
  bracket(g,xs[0]-88,xs[1]+88,794,-12,P.lightCyan,on(b,'response'));
  trace(g,[[xs[0]-88,794],[xs[1]+88,794]],between(b,'bursts','lengths'),P.gold,burst,3,6);
  math(g,'q(xⱼ | c, x₁ … xⱼ₋₁)',1620,134,31,on(b,'prefix'),P.lightCyan,'right');
};
