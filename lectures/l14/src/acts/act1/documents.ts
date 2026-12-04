import {Clock, Stage, P, ease, mix, on, off, travel, mono, math, term,
  bracket, nib, trace, type Point} from './ink';

// Keep the request pinned while the representation underneath changes from HTML to bytes to pixels.
function address(g: Stage, a = 1) {
  g.glass([242,168,525,68],P.cyan,a);
  mono(g,'GET  /document',272,202,27,a);
}
function sourceArticle(g: Stage, a: number, menu: number) {
  g.glass([242,259,557,66],P.cyan,menu);
  mono(g,'<nav>Menu</nav>',274,292,24,menu);
  g.glass([242,348,557,255],P.cyan,a);
  mono(g,'<article>',278,390,26,a);
  mono(g,'<p>',278,475,25,a);
  math(g,'Stanford University',366,475,38,a);
  mono(g,'</article>',278,562,26,a);
}
const branches: Point[][] = [
  [[818,475],[884,475],[931,323],[1060,323]],
  [[818,475],[884,475],[931,627],[1060,627]],
];

export function parserChoice(g: Stage, b: Clock) {
  const rules = on(b,'rules'), choice = on(b,'two'), won = on(b,'ahead',16);
  address(g,.78);
  term(g,'抽取器','Extractor',242,111,b.intro()*off(b,'extended'));
  term(g,'下游评测','Evaluation',242,111,on(b,'extended')*b.exit(.45));
  sourceArticle(g,1,mix(.75,.18,on(b,'drop',20)));
  bracket(g,278,736,515,-9,on(b,'paragraph')*off(b,'two'),P.green);
  const names = ['Resiliparse','Trafilatura'];
  const departure = on(b,'extract')*b.exit(.62);
  for (const [i,rail] of branches.entries()) {
    const y = rail.at(-1)![1], a = (i?mix(1,.18,won):1)*departure;
    const line = mix(.26,1,rules)*a;
    g.path(rail,P.cyan,2.5,line,true);
    const pos = trace(g,rail,travel(b,'fast','output'),P.gold,line*off(b,'two'),2);
    nib(g,...pos,line*off(b,'two'));
    g.glass([1078,y-61,521,122],P.blue,a);
    mono(g,'Stanford University',1339,y,32,off(b,'two')*a,'center');
    math(g,names[i],1339,y,47,choice*a,P.white,'center');
  }
  const evalA = on(b,'extended')*departure;
  math(g,'extended DCLM',1340,473,40,evalA,P.white,'center');
  g.path([[1609,261],[1634,261],[1634,385],[1609,385]],P.gold,4,won*departure,true);
}

const scanX = 252, scanY = 266, scanW = 659, scanH = 377;
const baseline = [338,441,530];
const printLines = ['Stanford University','was founded in 1885','by Leland and Jane Stanford'];
function scanSheet(g: Stage, frameAlpha: number, ink: number) {
  g.glass([scanX,scanY,scanW,scanH],P.purple,frameAlpha);
  printLines.forEach((s,i) => math(g,s,scanX+76,baseline[i],i?31:49,ink));
}
const fragments = ['%PDF-','stream','endobj','%%EOF'];

export function truncatedPdf(g: Stage, b: Clock) {
  term(g,'截断','Truncation',242,111,b.intro()*off(b,'back'));
  term(g,'重新抓取','Recrawl',242,111,on(b,'back')*b.exit(.5));
  address(g,.78);
  const repaired = travel(b,'fetch','bytes'), page = on(b,'reading',48);
  const previous = off(b,'pdf',29);
  sourceArticle(g,previous,.18*previous);
  const signature = on(b,'pdf',29);
  scanSheet(g,signature,page);
  const packed = signature*off(b,'reading',20);
  mono(g,'%PDF-',scanX+57,338,37,packed);
  mono(g,'/Type /XObject',scanX+57,435,32,packed);
  mono(g,'/Subtype /Image',scanX+57,498,32,packed);
  mono(g,'stream',scanX+57,561,32,packed);
  const columnX = 1039, columnW = 631;
  mono(g,'PDF',columnX,207,31,b.exit(.55));
  mono(g,'hex',columnX+190,207,23,b.exit(.55),'left',P.lightCyan);
  const suffix = [1,1,ease(repaired*2),ease(repaired*2-1)];
  const bytesAlpha = b.exit(.55);
  fragments.forEach((s,i) => {
    const y = 268+i*99, a = suffix[i]*bytesAlpha;
    // Each excerpt pairs a PDF marker with its actual ASCII bytes.
    if (i>=2) g.rect([columnX,y,columnW,74],P.purple,1.4,(1-suffix[i])*.50*bytesAlpha,true,true);
    g.glass([columnX,y,columnW,74],P.purple,a);
    mono(g,s,columnX+26,y+37,26,a);
    const hex = [...s].map(c=>c.charCodeAt(0).toString(16).toUpperCase()).join(' ');
    mono(g,hex,columnX+190,y+37,25,a);
  });
  const breakA = on(b,'cut',14)*(1-repaired)*bytesAlpha;
  g.path([[1038,459],[1165,459],[1181,450],[1197,468],[1213,450],[1229,459],[1669,459]],P.coral,3,breakA);
  const missing = on(b,'cut')*off(b,'bytes');
  math(g,'FinePDFs',columnX,720,35,on(b,'project')*bytesAlpha);
  bracket(g,columnX+193,columnX+columnW,720,-12,missing);
  const probe: Point[] = [[1017,305],[1017,404],[1017,503],[1017,602]];
  const tip = trace(g,probe,(1+2*repaired)/3,P.gold,.75*bytesAlpha,2);
  nib(g,...tip,bytesAlpha);
  // The bitstream is complete before the page is displayed. This pen stops on its boundary.
  const image = on(b,'reading',48);
  const tip2 = trace(g,[[1015,650],[1015,675],[scanX+scanW,675],[scanX+scanW,623]],
    travel(b,'reading','scan'),P.gold,image*off(b,'complete'),2);
  nib(g,...tip2,image);
}

export function pdfLayout(g: Stage, b: Clock) {
  const ink = b.exit(.55);
  term(g,'文字识别','OCR',242,121,b.intro()*off(b,'layout'));
  term(g,'版面','Layout',242,121,on(b,'layout')*ink);
  scanSheet(g,ink,ink);
  const x = 1024;
  g.glass([x,scanY,646,scanH],P.blue,.76*ink);
  const html = on(b,'html',25);
  const tags = ['<h1>','<p>',''];
  printLines.forEach((s,i) => {
    const a = mix(.44,1,html)*ink;
    if (tags[i]) mono(g,tags[i],x+26,baseline[i],25,a);
    math(g,s,x+149,baseline[i],i?29:40,a);
  });
  mono(g,'</h1>',x+26,389,23,mix(.44,1,html)*ink);
  mono(g,'</p>',x+26,595,23,mix(.44,1,html)*ink);
  const sy = 292 + 46*travel(b,'ocr','read') + 7*travel(b,'read','words')
    + 96*travel(b,'words','cost') + 9*travel(b,'cost','rule')
    + 80*travel(b,'rule','intuition') + 80*travel(b,'intuition','appearance');
  const reading = off(b,'position',48)*ink;
  // The scan crosses the blank leading and trailing margins. In a line of type its centre opens.
  const clearance = Math.min(...baseline.map((y,i)=>Math.abs(y-sy)-(i?37:48)));
  const mid = ease(clearance/24);
  g.data([scanX+13,sy-2,37,4],P.gold,.86*reading);
  g.data([scanX+scanW-50,sy-2,37,4],P.gold,.86*reading);
  g.line([scanX+50,sy,scanX+scanW-50,sy],P.gold,1.5,mid*.74*reading);
  const outY = 739, start = 252;
  g.glass([start,697,1418,84],P.green);
  const words = ['Stanford','University','was founded','in 1885','by Leland and Jane Stanford'];
  const advances = [185,212,246,180,510];
  const moments = ['read','words','cost','rule','intuition'];
  let tx = start+28;
  words.forEach((s,i) => {
    const a = on(b,moments[i]);
    mono(g,s,tx,outY,26,a);
    tx += advances[i];
  });
  const extent = advances.reduce((length,dx,i) => length+dx*on(b,moments[i],34),0);
  nib(g,start+20+extent,801,on(b,'read')*off(b,'html')*ink);
  // Heading and paragraph line up across the gutter, but the structural tags reside in HTML.
  for (const [i,cue] of ['heading','paragraph'].entries()) {
    const yy = baseline[i];
    g.line([scanX+scanW+15,yy,x-15,yy],P.cyan,2,on(b,cue)*ink,false,false,true);
  }
  nib(g,mix(scanX+scanW,scanX+scanW-12,on(b,'ocr')),mix(623,sy,on(b,'ocr')),reading);
}
