import type {Stage} from '../../stage';
import {P, brackets, code, ease, focus, glass, label, mix, on, read, solid, source, span, term, tick, type Painter, type Point} from './ink';

const page = [270,200,750,491] as const;
function frame(g: Stage, color: string, a = 1) {
  glass(g,[...page],color,a);
}
export const pageWords = ['A','book','preserves','that','connection.'];
const wordX = [320,384,495,663,763];
const wordWidth = [29,68,129,61,165];

// The five-word line is quoted from the signed book_sequence narration.
// The other specimens are literal navigation/boilerplate, not attributed crawl records.
function sentenceLine(g: Stage, y: number, a: number) {
  pageWords.forEach((s,i)=>label(g,s,wordX[i],y,35,a));
}
function pageSamples(g: Stage, a: number, navigation = 1) {
  sentenceLine(g,362,a);
  label(g,'Home',320,464,36,a*navigation);
  label(g,'Search',510,464,36,a*navigation);
  label(g,'terms of use',320,568,36,a);
}

export const ruleInstead: Painter = (g,b) => {
  const snapshot = on(b,'start',70);
  const retire = 1-on(b,'start',39);
  const feature = on(b,'prose',36), nav=on(b,'nav',50), boiler=on(b,'boiler',50);
  frame(g,P.blue);
  label(g,'T5',310,262,54,retire);
  glass(g,[321,362,280,121],P.cyan,retire);
  label(g,'text',461,422,55,retire,'center');
  const transfer=on(b,'format',78);
  g.line([621,422,719,422],P.blue,3,retire,true);
  glass(g,[741,362,229,121],P.green,retire*focus(transfer));
  label(g,'text',855,422,55,retire*focus(transfer),'center');
  solid(g,[mix(617,710,transfer),414,18,16],P.gold,retire*transfer*(1-transfer)*4);
  label(g,'C4',1192,399,70,retire*on(b,'corpus',22));
  label(g,'Common Crawl',310,259,45,snapshot);
  label(g,'April 2019',977,265,35,read(b,'april'),'right');
  pageSamples(g,focus(feature)*snapshot);
  label(g,'1.4T',1185,303,75,read(b,'trillion'));
  label(g,'tokens',1413,316,39,read(b,'trillion'));
  solid(g,[1154,365,482,18],P.cyan,read(b,'trillion'));
  term(g,'文本特征','Text feature',1154,424,35,feature);
  const back = on(b,'sentences',65);
  const sampleY = 362+102*nav+104*boiler-206*back;
  const scanEnd = on(b,'properties',68);
  brackets(g,287,sampleY-38,715,76,feature*(1-scanEnd),P.gold,8);
  solid(g,[923,396,19,7],P.gold,feature*(1-nav+back)*(1-scanEnd));
  const slot = on(b,'english',85);
  term(g,'初筛','First pass',1154,537,32,slot);
  g.rect([1154,600,482,94],P.gold,2,slot,true,true);
  // The designer leaves the rule field empty through the last spoken frame.
  // story.ts holds this pose and owns the only countdown at (960,831).
  brackets(g,1132,578,526,138,scanEnd);
};

export const lineAndPage: Painter = (g,b) => {
  const punctuation = on(b,'punctuation',38), wordsOn = on(b,'words',42);
  const whole = on(b,'sentences',66), course = on(b,'course');
  const paper = on(b,'paper',35), old = course*(1-on(b,'t5',28,-8));
  const narrow = on(b,'scope',81), discardLine=on(b,'short',45);
  const discardPage=on(b,'entire',60), restore=on(b,'different',62);
  frame(g,P.blue,1-.63*discardPage*(1-restore));
  code(g,'page.text',310,263,33);
  const a = 1-.82*discardPage*(1-restore);
  sentenceLine(g,362,a);
  const fullText=on(b,'sentences',55);
  label(g,'Home',320,615,32,a*(1-.82*discardLine));
  label(g,'Both can deliver a sequence of chapters.',320,473,30,a*fullText);
  label(g,'The source can itself be a collection of files.',320,545,30,a*fullText);
  // These three full sentences are from the signed L13 narration. The short
  // navigation line has no sentence terminator and never joins their count.
  for (const [i,y] of [362,473,545].entries()) {
    const count=ease((fullText*4-i)/1.4);
    solid(g,[967,y-6,13,12],P.green,count*(1-narrow)*a);
  }
  const segment = span(b,'words','sentences');
  for (const [i,x] of wordX.entries()) {
    const shine=ease((segment*6-i)/1.2);
    solid(g,[x,403,wordWidth[i],8],P.gold,wordsOn*shine*(1-narrow));
  }
  g.line([923,394,923,411],P.gold,2,punctuation*(1-wordsOn));
  const scope=whole*(1-narrow)+discardPage*narrow;
  const rowY=mix(322,564,narrow);
  brackets(g,mix(290,247,scope),mix(rowY,177,scope),mix(698,796,scope),
    mix(98,537,scope),focus(on(b,'end')),P.gold,7);

  const labels = focus(wordsOn);
  term(g,'行内词数','Words per line',1122,338,33,labels);
  term(g,'全页句数','Sentences per page',1122,526,33,focus(whole));
  label(g,'L13 · L219–220',1122,230,42,old);
  label(g,'Raffel et al. · §2.2',1122,230,40,paper);
  const courseLine=read(b,'fiveWords')*old, coursePage=read(b,'threeSentences')*old;
  const paperLine=read(b,'threeWords')*paper, paperPage=read(b,'fiveSentences')*paper;
  label(g,'≥ 5',1122,422,66,courseLine,'left',P.gold);
  label(g,'≥ 3',1122,616,66,coursePage,'left',P.gold);
  label(g,'≥ 3',1122,422,66,paperLine,'left',P.gold);
  label(g,'≥ 5',1122,616,66,paperPage,'left',P.gold);
  for (let i=0;i<5;i++) {
    const line=courseLine+paperLine*(i<3?1:.18);
    const sheet=paperPage+coursePage*(i<3?1:.18);
    solid(g,[1326+i*60,412,43,19],P.cyan,line);
    solid(g,[1326+i*60,599,43,33],P.green,sheet);
  }
};

function perimeter(g: Stage, extent: number, a: number) {
  // Start alongside the text, then trace all four sides of the same page.
  const corners: Point[] = [[248,440],[248,178],[1042,178],[1042,713],[248,713],[248,440]];
  const perimeterLength = 2*(794+535);
  let distance = extent*perimeterLength;
  const points: Point[] = [corners[0]];
  for (let i=1;i<corners.length && distance>0;i++) {
    const [x,y]=corners[i-1], [X,Y]=corners[i];
    const length=Math.hypot(X-x,Y-y), t=Math.min(1,distance/length);
    points.push([mix(x,X,t),mix(y,Y,t)]);
    distance-=length;
  }
  g.path(points,P.coral,3.5,a,true);
}

export const braceCost: Painter = (g,b) => {
  const block=on(b,'block',42), terms=on(b,'terms',24);
  const brace=read(b,'brace'), toCode=on(b,'brace',27,-9);
  const close=on(b,'brace',94), lost=on(b,'discard',65);
  const revisit=on(b,'avoid',44,-46), english=on(b,'english',46);
  const codeView=toCode*(1-on(b,'avoid',28,-82)), pageInk=1-.73*lost*(1-revisit);
  const revisitTerms=revisit*(1-on(b,'english',32,-34));
  frame(g,P.cyan,pageInk);
  code(g,'page.text',310,263,33);
  const early=1-on(b,'brace',28,-37);
  pageSamples(g,early*focus(1-block));
  const boilerHighlight=terms*early+revisitTerms;
  brackets(g,294,527,271,82,boilerHighlight,P.coral);
  label(g,'terms of use',320,568,36,revisitTerms);
  const flagged=on(b,'disappear',68)*(1-terms);
  perimeter(g,flagged,flagged);

  // The literal brace is from the original course Python, L247, shown wrapped.
  code(g,'text("… distinguish',320,365,32,codeView*pageInk);
  code(g,'{',320,439,39,brace*codeView);
  code(g,'WebText, Wikipedia,',407,439,32,codeView*pageInk);
  code(g,'Books1, Books2} from rest")',320,516,32,codeView*pageInk);
  source(g,'lecture_13.py · L247',982,635,codeView*pageInk);
  brackets(g,288,405,86,70,codeView*brace*(1-close),P.coral,8);
  perimeter(g,close,(codeView+revisitTerms)*brace);
  label(g,'C4',1148,223,52);
  code(g,'blocklist',1148,352,39,block*(1-on(b,'terms',20,-22)));
  code(g,'terms of use',1148,352,37,terms*(1-on(b,'brace',25,-36))+revisitTerms);
  term(g,'花括号','Brace',1148,352,41,codeView);
  const exclusion=focus(flagged+codeView*(1-flagged));
  glass(g,[1148,471,497,106],P.coral,exclusion);
  term(g,'整页剔除','Page exclusion',1178,525,34,exclusion);
  label(g,'code',1148,617,39,codeView*on(b,'code'));

  // Only this test is probabilistic. Both ends and the threshold use the same scale.
  code(g,'langdetect',320,366,39,english);
  label(g,'P (English)',320,451,42,english);
  const x=332,w=634,y=550;
  g.line([x,y,x+w,y],P.axis,2,english);
  tick(g,x,y,english); tick(g,x+w,y,english);
  label(g,'0',x,y+53,30,english,'center');
  label(g,'1',x+w,y+53,30,english,'center');
  const probability=read(b,'threshold'), mark=x+.99*w;
  g.line([mark,y-28,mark,y+16],P.gold,3,probability);
  label(g,'0.99',mark,y-64,44,probability,'right',P.gold);
  brackets(g,1125,449,543,150,on(b,'removes',65));
};
