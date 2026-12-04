import {Clock, Stage, P, mix, ease, on, off, travel, mono, math, term, cell, nib,
  bracket, trace, type Point} from './ink';

const left = 242, right = 1024, sheetW = 644;
const rowYs = [284,378,462,605], heights = [68,66,120,68];
const articleY = rowYs[2] + heights[2]/2;

function html(g: Stage, x: number, article: string, focus: number[], a = 1, expand = 0, copy = a) {
  g.glass([x,mix(208,189,expand),mix(sheetW,1428,expand),mix(541,425,expand)],
    P.blue,mix(.68,.57,expand)*a);
  mono(g,'<html>',x+63,247,25,copy);
  mono(g,'</html>',x+63,707,25,.70*copy);
  const tags = ['<nav>','<aside>','<article>','<footer>'];
  const contents = ['Menu','Advertisement',article,'Terms of service'];
  const colors = [P.cyan,P.coral,P.blue,P.cyan];
  tags.forEach((tag,i) => {
    const opacity = focus[i]*copy;
    const y = rowYs[i]+heights[i]/2;
    g.glass([x+53,rowYs[i],sheetW-85,heights[i]],colors[i],opacity);
    mono(g,tag,x+78,y,24,opacity);
    math(g,contents[i],x+248,i===2?y-25:y,32,opacity);
    if (i===2) math(g,article==='Stanford University'?'was founded':'on Gradescope',x+248,y+25,30,opacity);
  });
}

export function pageBeforeWords(g: Stage, b: Clock) {
  const menu = on(b,'menu',14), ad = on(b,'ad',14), article = on(b,'article',14);
  const focus = [
    mix(.62,1,menu)*(1-.82*ad), mix(.55,1,ad)*(1-.82*article),
    mix(.64,1,article), mix(.47,.18,menu),
  ];
  html(g,left,'Stanford University',focus);
  term(g,'抓取','Crawl',left,125,b.intro()*off(b,'article'));
  term(g,'正文','Article',left,125,on(b,'article')*b.exit(.45));

  const y = 248 + 36*travel(b,'page','first') + 34*travel(b,'saved','menu') + 93*travel(b,'menu','ad')
    + 111*travel(b,'ad','article');
  g.line([left+25,270,left+25,558],P.axis,1.5,.72);
  nib(g,left+25,y);
  const flow = on(b,'article',36), output = b.exit(.53);
  g.line([left+sheetW+12,articleY,right-16,articleY],P.green,2,mix(.20,1,flow)*output,true);
  const words = ['Stanford','University','was','founded'];
  const widths = [158,202,102,148];
  let x = right;
  const activations = [on(b,'article',16),on(b,'sequence',18),on(b,'training',18),on(b,'tokens',18)];
  words.forEach((word,i) => {
    const t = activations[i];
    g.glass([x,articleY-37,widths[i],74],P.green,mix(.18,1,t)*output);
    mono(g,word,x+widths[i]/2,articleY,25,t*output,'center');
    x += widths[i]+10;
  });
  const end = right + widths[0] + 212*on(b,'sequence') + 112*on(b,'training') + 158*on(b,'tokens');
  bracket(g,right,end,595,-15,flow*output);
  math(g,'tokens',right,648,32,mix(.42,1,flow)*output,P.green);
  nib(g,mix(right,end,on(b,'sequence',100)),595,flow*on(b,'sequence')*output);

  // The two acquisition methods branch from a service; neither sits on the HTML text line.
  const provenance = on(b,'previous')*off(b,'files',34);
  const dx = -54*(1-off(b,'files',34));
  mono(g,'GitHub',right+dx,253,31,provenance);
  const fork: Point = [1230+dx,253];
  g.line([right+150+dx,253,...fork],P.cyan,2,provenance);
  for (const [i,key] of ['dumps','crawls'].entries()) {
    const yy = 208+90*i;
    const q = on(b,key,22)*provenance;
    trace(g,[fork,[1279+dx,yy],[1343+dx,yy]],1,P.cyan,q);
    mono(g,i?'crawl':'dump',1372+dx,yy,29,q);
  }
  const labels = [['terms','Terms of service'],['copyright','Copyright'],['permission','Permission']];
  labels.forEach(([cue,label],i) => {
    const a = on(b,cue,16)*(i<2?off(b,labels[i+1][0],14):1)*provenance;
    math(g,label,right+dx,375,34,a,P.white);
  });
}

export function keepNavigation(g: Stage, b: Clock) {
  const compare = on(b,'same',45), selection = on(b,'information',46);
  const nav = .18 + .82*on(b,'nav',24)*off(b,'repeat',32) + .82*on(b,'menu',24);
  const focus = [nav,.18,mix(1,.18,selection),mix(.18,1,selection)];
  const labels = off(b,'content',25);
  html(g,left,'Stanford University',focus,1,on(b,'content',30),labels);
  html(g,right,'regrade request',focus,mix(.20,1,compare)*labels);
  term(g,'导航','Navigation',left,125,b.intro()*off(b,'suppose'));
  term(g,'保留范围','Selection',left,125,on(b,'suppose')*b.exit(.55));
  // The left page stays pinned. Both copies have exactly the same navigation and footer.
  for (const [i,y] of [318,639].entries()) {
    const a = i?selection:compare;
    g.line([left+sheetW+13,y,right-13,y],P.cyan,2,a*.68*labels,false,false,true);
  }
  const full = on(b,'appearance',60);
  const y0 = mix(rowYs[2],rowYs[0],full), y1 = mix(rowYs[2]+heights[2],rowYs[3]+heights[3],full), x = right+sheetW+36;
  g.path([[x-14,y0],[x,y0],[x,y1],[x-14,y1]],P.gold,3,labels,true);
  const readY = mix(articleY,318,on(b,'menu',54)) + 321*travel(b,'decision','content');
  nib(g,x,readY,labels);
  const retrace = on(b,'keep',30)*off(b,'suppose');
  const p = trace(g,[[left+sheetW+14,318],[right-14,318]],travel(b,'keep','repeat'),P.gold,retrace);
  nib(g,...p,retrace);
}

const fork: Point = [724,279];
const across: Point[] = [fork,[1430,279]];
const down: Point[] = [fork,[724,498],[749,498]];
const readRoute: Point[] = [fork,[724,409],[750,409],[724,409],[724,498],[750,498],
  [724,498],[724,581],[1430,581],[1430,559]];
const distances = [0];
for (let i=1; i<readRoute.length; i++) {
  const [x,y] = readRoute[i], [prevX,prevY] = readRoute[i-1];
  distances.push(distances[i-1] + Math.hypot(x-prevX,y-prevY));
}
const contacts = [0,distances[2],distances[5],distances.at(-1)!];

function table(g: Stage, inner: number, a = 1, flatLabel = 1, adjacent = 0, expand = 1) {
  g.glass([242,189,1428,425],P.blue,.57*a);
  mono(g,'<table>',272,230,27,a);
  mono(g,'<tr>',277,279,23,.88*a*ease(3*expand));
  const boxes = [[365,331],[752,451],[1248,337]];
  const content = ['Stanford','Leland','1885'];
  boxes.forEach(([x,w],i) => {
    const show = a*ease(3*expand-.62*i);
    g.glass([x,310,w,242],P.blue,show*mix(.76,1,i===2?adjacent:0));
    mono(g,'<td>',x+24,345,22,show);
    math(g,content[i],x+w/2,441,48,show*(i===1?flatLabel:1),P.white,'center');
  });
  mono(g,'<table>',935,345,22,inner*a);
  for (const [j,name] of ['Leland','Jane'].entries()) {
    const y = 377+j*87, opacity = inner*a;
    cell(g,[777,y,400,65],'<tr><td>'+name+'</td></tr>',P.cyan,opacity,23);
  }
  // These two highlights belong to different DOM depths even though the output adjoins them.
  bracket(g,788,1168,543,-10,adjacent*a);
  bracket(g,1260,1572,572,-10,adjacent*a);
}
function forkPaths(g: Stage, h: number, v: number, a = 1) {
  trace(g,[[530,279],fork],1,P.cyan,a,3);
  trace(g,across,h,P.cyan,a,3);
  trace(g,down,v,P.cyan,a,3);
  g.data([fork[0]-5,fork[1]-5,10,10],P.lightCyan,.86*a);
}

export function nestedTable(g: Stage, b: Clock) {
  const inner = on(b,'nest',62);
  table(g,inner,1,off(b,'nest',25),0,travel(b,'simple','problem'));
  term(g,'嵌套表','Nested table',242,121,b.intro()*off(b,'single'));
  term(g,'读序','Reading order',242,121,on(b,'single'));
  const md = on(b,'separators')*off(b,'nest',22);
  g.glass([365,665,1219,88],P.cyan,md);
  mono(g,'|  Stanford  |  Leland  |  1885  |',410,709,33,md);
  nib(g,mix(530,1430,travel(b,'row','markdown')),279,md);
  const forks = on(b,'inner',34);
  forkPaths(g,on(b,'across',40),on(b,'down',40),forks);
  const x = mix(530,fork[0],travel(b,'eye','across'));
  nib(g,x,279,forks);
}

const tokens = ['Stanford','Leland','Jane','1885'];
const tokenWidths = [282,244,216,210];
export function lossyOrder(g: Stage, b: Clock) {
  const retire = 1-on(b,'document',47);
  const structure = (1-.61*on(b,'release',72))*retire;
  const adjacent = on(b,'relation')*off(b,'release',24);
  table(g,1,structure,0,adjacent);
  forkPaths(g,1,1,off(b,'order',28));
  const journey = travel(b,'choose','gone');
  const pos = trace(g,readRoute,journey,P.gold,structure,3);
  nib(g,...pos,structure);

  term(g,'读序','Reading order',242,121,off(b,'choose'));
  term(g,'线性化','Linearization',242,121,on(b,'choose')*off(b,'result'));
  term(g,'层级','Hierarchy',242,121,on(b,'result')*retire);
  const startX = 365, y = 667;
  const distance = journey*distances.at(-1)!;
  const fills = contacts.map((d,i) => i===0 ? on(b,'choose',25) : ease((distance-d+60)/60));
  // Expand the sheet before exposing the next token. Typeset words never stretch.
  const len = tokenWidths.reduce((w,size,i) => w + (size+12)*fills[i],0);
  const stream = on(b,'choose',32);
  g.glass([startX,y,Math.max(6,len),82],P.green,stream);
  let x = startX;
  tokens.forEach((s,i) => {
    const a = ease((fills[i]-.80)/.20);
    mono(g,s,x+tokenWidths[i]/2,y+41,35,a,'center');
    x += tokenWidths[i]+12;
  });
  const positions = [startX+818,startX+1040];
  bracket(g,positions[0]-252,positions[1]-70,y+117,-12,adjacent);
  const flat = on(b,'browser')*off(b,'release');
  g.line([724,617,724,646],P.cyan,2,flat,false,false,true);
  g.line([1430,617,1430,646],P.cyan,2,flat,false,false,true);
  nib(g,startX+len,y+83,stream);
  const figure = on(b,'image')*off(b,'result',32);
  mono(g,'<img>',1036,121,26,figure);
  mono(g,'<figcaption>',1376,121,26,figure);
  g.line([1160,121,1346,121],P.cyan,2.5,figure*off(b,'beside',36));
}
