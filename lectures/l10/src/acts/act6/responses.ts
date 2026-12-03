import {P, between, bracket, ease, math, mix, on, term, trace, type Painter, type Stage} from './ink';

const zero = 473, hundred = 1355, ys = [289,404,519,634];
const prompts = ['u₁','u₂','u₃','u₄'];
const chartXs = [359,546,733,920], meanY = 337, baseY = 636;

// Shared end pose of the question and start pose of the answer. Every sample uses
// the same calibration zero and unit. In the reveal only, unfold it onto a sample axis.
function responses(g: Stage, a: number, level: number, dots: number[], fold = 0) {
  const old = 1-fold, ink = 1-ease(fold*4), xEnd = mix(zero,hundred,level);
  g.line([zero,222,zero,697],P.axis,1.6,a*old,false,true);
  math(g,'0',zero,740,28,a*ink);
  ys.forEach((y,i) => {
    g.line([zero,y,hundred+98,y],P.axis,1.5,a*old,false,true);
    math(g,prompts[i],zero-60,y,32,a*ink,P.white,'right');
    g.line([zero,y,xEnd,y],P.lightCyan,3,a*old*dots[i],false,true);
    const x = mix(xEnd,chartXs[i],fold), yy = mix(y,meanY,fold);
    g.dot(x,yy,10,P.lightCyan,a*dots[i],true);
    math(g,'100',hundred+78,y-39,28,a*dots[i]*ink*ease((level-.86)/.14),P.gold);
  });
}

export const constantQuestion: Painter = (g,b) => {
  const read = on(b,'discussion',64), params = 1-ease(2*read);
  const known = on(b,'fifteen',24), reduced = on(b,'eight',48);
  term(g,'参数量','Parameters',260,138,b.intro()*params);
  math(g,'NVIDIA',1586,139,36,on(b,'nvidia')*params,P.lightCyan,'right');
  const x0 = 398, w = 1140, at = (v:number) => x0+w*v/15;
  const oldY = 285, newY = 491;
  g.line([x0,240,x0,667],P.axis,1.5,params,false,true);
  g.line([x0,667,at(15)+10,667],P.axis,1.5,params,false,true);
  for (let i=0;i<=15;i++)
    g.line([at(i),659,at(i),i%5===0?682:674],P.axis,1.4,params);
  math(g,'0',x0,722,29,params);
  math(g,'15B',at(15),722,29,known*params);
  g.rect([x0,oldY,w,67],P.cyan,1.5,params*.42,true);
  g.data([x0,oldY,w,67],P.cyan,known*params*.88);
  g.rect([x0,newY,w,67],P.gold,1.5,on(b,'prune')*params,true,true);
  g.data([x0,newY,w*mix(1,8/15,reduced),67],P.purple,on(b,'prune')*.87*params);
  math(g,'15B',at(15),oldY-46,41,known*params,P.lightCyan,'right');
  math(g,'8B',at(8),newY-45,41,reduced*params,P.gold,'right');
  bracket(g,at(8),at(15),597,-12,P.gold,reduced*params);
  trace(g,[[x0,newY+83],[at(8),newY+83]],between(b,'repair','evaluate'),
    P.purple,params*on(b,'repair'),2,5);

  const converse = on(b,'converse',36), high = on(b,'hundred',30);
  const low = on(b,'nearZero',32)*(1-converse);
  const plot = ease(2*read-1);
  term(g,'跨样本响应','Response across inputs',260,138,plot);
  const start = b.row.cues.hundred, end = b.row.cues.prompt;
  const arrivals = ys.map((_,i) => ease((b.frame-mix(start,end,i/3))/27));
  // A nearly inactive unit and the student's hypothetical constant are different units.
  // No continuously sweeping marker passes through intermediate responses.
  responses(g,plot,1,arrivals);
  ys.forEach((y,i) => {
    const x = zero+6+(i%2)*3;
    g.dot(x,y,8,P.purple,low,true);
  });
  math(g,'a(u)',1572,222,34,plot*on(b,'magnitude'),P.white,'right');
  const probe = mix(ys[0],ys[3],between(b,'unit','nearZero'));
  g.line([zero-26,probe,zero-10,probe],P.gold,2.5,plot*on(b,'unit')*(1-converse),true);
  bracket(g,hundred-22,hundred+22,687,-10,P.gold,high*on(b,'question'));
};

export const bias: Painter = (g,b) => {
  const fold = between(b,'mean','varies');
  responses(g,1,1,[1,1,1,1],fold);
  const chart = ease((fold-.25)/.55);
  term(g,'跨样本响应','Response across inputs',260,138,1-ease(4*fold));
  const mean = on(b,'mean',42), variance = on(b,'variance',42);
  term(g,'均值','Mean',260,138,chart);
  term(g,'方差','Variance',715,138,chart);
  math(g,'μ = 100',300,226,40,mean*fold,P.gold,'left');
  math(g,'σ² = 0',737,226,40,variance*fold,P.lightCyan,'left');
  g.line([292,268,292,baseY],P.axis,1.5,chart,false,true);
  g.line([292,baseY,997,baseY],P.axis,1.5,chart,true,true);
  g.line([292,meanY,997,meanY],P.gold,2,chart,false,true,true);
  math(g,'100',260,meanY,28,fold,P.gold,'right');
  math(g,'0',260,baseY,28,fold,P.white,'right');
  chartXs.forEach((x,i) => {
    g.line([x,baseY-7,x,baseY+7],P.axis,1.5,chart);
    math(g,prompts[i],x,baseY+48,31,fold);
  });
  const varies = on(b,'varies',38)*(1-on(b,'erase',36));
  const others = [469,396,553,447];
  g.path(chartXs.map((x,i)=>[x,others[i]]),P.purple,2,varies,true,true);
  chartXs.forEach((x,i)=>g.dot(x,others[i],6,P.purple,varies,true));

  const start = 1123, biasX = 1307, out = 1634, y = 510;
  const shown = on(b,'erase',34), direct = between(b,'erase','downstream');
  const restore = between(b,'intact','constant'), absorb = between(b,'fold','bias');
  math(g,'y = b + 100w',1406,226,43,shown*(1-ease(absorb*2)));
  math(g,'y = b′',1406,226,43,ease(2*absorb-1),P.gold);
  const reference = chart;
  g.line([start-22,y+80,out+42,y+80],P.axis,1.5,reference,true,true);
  g.line([out,357,out,y+95],P.gold,1.8,reference,false,true,true);
  g.data([start,y,biasX-start,42],P.purple,shown*.87);
  const movingY = mix(378,y,absorb);
  g.data([biasX,movingY,out-biasX,42],P.gold,shown*.88);
  math(g,'b', (start+biasX)/2,y-44,34,shown*(1-absorb),P.purple);
  math(g,'100w',(biasX+out)/2,movingY-45,38,shown,P.gold);
  bracket(g,start,out,648,-14,P.gold,absorb);
  math(g,'b′ = b + 100w', (start+out)/2,706,36,absorb,P.gold);
  g.dot(out,y+80,10,P.lightCyan,reference,true);
  const lost = mix(out,biasX,direct*(1-restore));
  g.dot(lost,y+80,8,P.coral,shown*direct*(1-restore),true);
  math(g,'−100w', (out+biasX)/2,647,30,direct*(1-restore),P.coral);
  const readX = mix(chartXs[0],chartXs[3],between(b,'variation','magnitude'));
  const read = on(b,'variation')*(1-on(b,'empirical'));
  g.line([readX,baseY-14,readX,meanY+14],P.lightCyan,1.5,read,false,true,true);
  g.dot(readX,meanY,6,P.gold,read,true);
  const inspect = between(b,'calibration','examine');
  trace(g,chartXs.map(x=>[x,meanY]),inspect,P.lightCyan,on(b,'calibration'),3,8);
};
