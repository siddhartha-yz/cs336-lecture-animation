import {Clock, P, Stage, between, bracket, mass, mix, on, term, type} from './ink';

// These boxes quote printed words. A gold interval selects *all* token
// indices covered by the printed span, including any subdivision of 1885.
const words = [
  {text:'Stanford', x:220, w:298, cue:'stanford'},
  {text:'was',     x:540, w:176, cue:'was'},
  {text:'founded', x:738, w:316, cue:'founded'},
  {text:'in',      x:1076,w:206, cue:'in'},
  {text:'1885',    x:1304,w:352, cue:'yearStart'},
];
const first=words[0], verb=words[2], year=words[4], right=year.x+year.w;
type ReadHead = {x:number; w:number};
const headAt = (a: ReadHead, b: ReadHead, u: number): ReadHead =>
  ({x:mix(a.x,b.x,u), w:mix(a.w,b.w,u)});

function sentence(g: Stage, spoken: number[], head: ReadHead, headAlpha: number, known: number) {
  words.forEach(({text,x,w},i) => {
    const box: [number,number,number,number] = [x,335,w,102];
    const a=mix(.18,1,spoken[i]), prefixColor=i<4 ? known : 0;
    g.glass(box,P.cyan,a*(1-prefixColor));
    g.glass(box,P.blue,a*prefixColor);
    type(g,text,x+w/2,386,48,spoken[i],P.white,'center','sample');
  });
  bracket(g,head.x,head.x+head.w,303,13,headAlpha);
}

function ledger(g: Stage, spoken: number[], trim: number, count: number) {
  const selectedX=mix(first.x,year.x,trim);
  for (const [y,h,label] of [[504,24,'∑ Lᵢ'],[643,15,'|S|']] as const) {
    type(g,label,first.x-32,y+h/2,32,1,P.white,'right');
    words.forEach(({x,w},i) => {
      const a=spoken[i]*(i===4 ? 1 : mix(1,.18,trim));
      g.rect([x,y,w,h],P.blue,1.2,.38);
      mass(g,x,y,w,h,P.gold,a);
    });
    bracket(g,selectedX,right,y+h+31,-12,count);
  }
}

function fullLabels(g: Stage, a: number, yearAlpha: number) {
  term(g,'全句计分','All positions',first.x,135,a);
  term(g,'建校年份','Founding year',right,135,yearAlpha,'right');
}
function tokenLoss(g: Stage, a: number) {
  type(g,'Lᵢ = −ln p(xᵢ | x₁ … xᵢ₋₁)',first.x,782,37,a,P.white,'left');
}
function responseIndices(g: Stage, a: number) {
  type(g,'R = {j, …, k}',year.x+year.w/2,594,29,a,P.gold);
}
function conditionalMean(g: Stage, a: number) {
  type(g,'ln PPL(R) =',first.x,782,39,a,P.white,'left');
  type(g,'∑ Lᵢ',536,737,35,a,P.gold);
  g.line([488,782,584,782],P.white,1.8,a,false,true);
  type(g,'|R|',536,829,34,a,P.gold);
}

export function stanfordYear(g: Stage, b: Clock) {
  const read=words.map(w=>on(b,w.cue,14));
  let head: ReadHead=first;
  for (const [i,end] of ['was','founded','in','yearEnd'].entries()) {
    head=headAt(head,words[i+1],between(b,words[i].cue,end));
  }
  head=headAt(head,first,on(b,'charged',46));
  head=headAt(head,verb,on(b,'verb',40));
  head=headAt(head,year,between(b,'reader','year'));
  const all=on(b,'perplexity',36);
  fullLabels(g,on(b,'sentence'),on(b,'predict'));
  sentence(g,read,head,on(b,'stanford',12),0);
  ledger(g,read,0,mix(.22,1,all));
  const bookends=on(b,'first',24);
  bracket(g,first.x,first.x+first.w,468,-12,bookends);
  bracket(g,year.x,right,468,-12,on(b,'given',22));
  const prefix=between(b,'given','fact');
  bracket(g,first.x,mix(first.x,words[3].x+words[3].w,prefix),268,12,
    on(b,'given',20)*(1-on(b,'charged',24)),P.lightCyan);
  responseIndices(g,on(b,'given',22));
  tokenLoss(g,on(b,'charged',26));
}

export function scoreOnlyAnswer(g: Stage, b: Clock) {
  const rename=on(b,'change',24), title=on(b,'change',28,24);
  fullLabels(g,1-rename,1-rename);
  term(g,'条件困惑度','Conditional perplexity',first.x,135,title,'left',title);
  const response=on(b,'response',22);
  term(g,'作答区','Response span',right,135,response,'right',response);
  const trim=between(b,'score','response'), prefix=on(b,'prompt',32);
  sentence(g,[1,1,1,1,1],year,1,prefix);
  ledger(g,[1,1,1,1,1],trim,1);
  bracket(g,first.x,first.x+first.w,468,-12,1-prefix);
  bracket(g,year.x,right,468,-12,1);
  // The context keeps its white ink even after both contributions are masked.
  const context=on(b,'beginning',30);
  bracket(g,first.x,words[3].x+words[3].w,303,13,context*(1-on(b,'stops')),P.lightCyan);
  const conditional=on(b,'conditional',22);
  tokenLoss(g,1-conditional);
  type(g,'p(1885 | Stanford was founded in)',right,782,39,conditional,P.white,'right');
  conditionalMean(g,on(b,'average'));
  responseIndices(g,1-on(b,'tokens',18));
  type(g,'S = R',year.x+year.w/2,594,30,on(b,'tokens',18,18),P.gold);
  const university=on(b,'university',17)*(1-on(b,'fact',17));
  const fact=on(b,'fact',17)*(1-on(b,'stops',28));
  bracket(g,first.x,first.x+first.w,466,-9,university,P.lightCyan);
  bracket(g,verb.x,verb.x+verb.w,466,-9,fact,P.lightCyan);
}

export function fixedResponse(g: Stage) {
  term(g,'条件困惑度','Conditional perplexity',first.x,135);
  term(g,'作答区','Response span',right,135,1,'right');
  sentence(g,[1,1,1,1,1],year,1,1);
  ledger(g,[1,1,1,1,1],1,1);
  bracket(g,year.x,right,468,-12);
  type(g,'p(1885 | Stanford was founded in)',right,782,39,1,P.white,'right');
  conditionalMean(g,1);
  type(g,'S = R',year.x+year.w/2,594,30,1,P.gold);
}
