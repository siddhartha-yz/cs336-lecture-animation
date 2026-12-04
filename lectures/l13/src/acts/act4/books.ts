import type {Stage} from '../../stage';
import {P, brackets, code, focus, glass, label, mix, on, read, shuttle, solid, source, span, term, wire, type Painter} from './ink';

const leaf = [264,180,790,510] as const;

// Metadata stays with the book through the change from sale listing to document.
function byline(g: Stage, a: number, author = a) {
  g.path([[327,274],[306,274],[306,370],[327,370]],P.blue,2.5,a,true);
  code(g,'book.title',354,289,31,a);
  code(g,'book.author',354,352,31,author);
}
function priceField(g: Stage, a: number, zero: number, select = zero, variable = 0) {
  term(g,'标价','Price',305,470,34,a);
  glass(g,[654,420,290,100],P.blue,a);
  label(g,'p',799,470,50,a*variable,'center');
  label(g,'$0',799,470,54,a*zero,'center');
  brackets(g,633,399,332,142,a*zero);
  const x=672, end=928, indicator=mix(end-48,x,select);
  g.line([x,596,end,596],P.axis,2,a);
  g.line([x,583,x,609],P.axis,2,a);
  solid(g,[indicator-5,585,10,22],P.gold,a);
  label(g,'$0',x,647,26,a*zero,'center');
}

export const bertReadsBooks: Painter = (g,b) => {
  const open = on(b,'service',66,-20);
  const retiring = 1-on(b,'service',22,-58);
  const wiki = on(b,'wiki'), books = on(b,'books');
  for (const [i,y] of [341,611].entries()) {
    const strength = i ? focus(books) : 1-.82*books;
    if (!i) {
      glass(g,[264,276,485,130],P.blue,retiring*strength);
      label(g,'Wikipedia',302,y,51,retiring*strength);
    }
    wire(g,[749,y],[1253,477],P.blue,retiring*strength);
  }
  glass(g,[1253,406,386,142],P.blue,retiring);
  label(g,'BERT',1446,477,58,retiring,'center');
  label(g,'2018',1446,354,34,retiring*read(b,'year'),'center',P.gold);
  shuttle(g,[749,341],[1253,477],wiki,P.gold,retiring);
  shuttle(g,[749,611],[1253,477],on(b,'books',94),P.gold,retiring);
  brackets(g,243,525,527,172,retiring*focus(books));

  // The book port from Act 3 opens into the catalog leaf. Its lettering has
  // cleared before the non-uniform change in shape begins.
  glass(g,[264,mix(546,leaf[1],open),mix(485,leaf[2],open),mix(130,leaf[3],open)],P.blue);
  if (retiring>0) label(g,'books',302,611,51,retiring*focus(books));
  label(g,'books',277,121,38,on(b,'books',49)*(1-on(b,'service',22,31)));
  const listing = on(b,'service',45,54);
  term(g,'自出版','Self-publishing',276,125,33,listing);
  label(g,'Smashwords',305,228,48,on(b,'store'));
  byline(g,listing,listing*focus(on(b,'author')));
  priceField(g,on(b,'price'),read(b,'zero'),span(b,'selected','zero'),1-on(b,'zero',23,-32));
  const catalog = on(b,'catalogYear'), count = read(b,'halfMillion');
  glass(g,[1183,180,455,234],P.blue,catalog);
  label(g,'2024',1216,229,38,read(b,'catalogYear'));
  label(g,'catalog',1603,229,30,catalog,'right');
  label(g,'≈500K',1215,333,69,count);
  label(g,'titles',1602,343,30,count,'right');

  const corpus = on(b,'corpus'), select = on(b,'selected',80);
  // While "entire catalog" is spoken, isolate the inventory reading. The
  // price predicate then takes over; no arrow leaves the catalog count.
  brackets(g,1162,159,497,276,on(b,'entire',34)*(1-on(b,'selected',28)));
  label(g,'BookCorpus',1201,557,47,corpus);
  wire(g,[944,470],[1176,555],P.green,corpus*.50,select);
  shuttle(g,[944,470],[1176,555],on(b,'zero',25,-6),P.green);
  source(g,'Zhu et al., 2015',1636,688,corpus);
};

// These are two adjacent sentences of the preceding narration. Only their word
// lengths are drawn, so no book text or unreported book attribution is implied.
const sentenceWidths = [
  'The researchers assembling BookCorpus did not take that entire catalog.',
  'They selected self published titles offered at a price of zero.',
  'A book preserves that connection.',
].map(text => text.split(' ').map(word => word.length));

function sentence(g: Stage, x: number, y: number, w: number, a: number, index: number) {
  const words = sentenceWidths[index];
  const total = words.reduce((s,n)=>s+n,0);
  let left = x;
  for (const n of words) {
    const width = (w-5*(words.length-1))*n/total;
    solid(g,[left,y,width,24],P.green,a);
    left += width+5;
  }
}

export const bookSequence: Painter = (g,b) => {
  const model = on(b,'modeling',88), metadata = 1-on(b,'modeling',35);
  const permission = on(b,'permission'), down = on(b,'down',52);
  glass(g,[...leaf],P.blue);
  byline(g,1);
  label(g,'Smashwords',305,228,48,metadata);
  priceField(g,metadata,1);
  glass(g,[1183,180,455,234],P.purple,metadata*focus(permission));
  label(g,'Redistribution',1216,234,43,metadata*focus(permission));
  g.rect([1220,301,372,72],P.purple,2,metadata*permission,false,true);
  label(g,'permission?',1406,337,34,metadata*permission,'center');
  label(g,'BookCorpus',1201,557,47,metadata);
  const circulate = on(b,'corpus',105)*(1-down);
  for (let i=0;i<3;i++) {
    const end: [number,number]=[1600,529+i*42];
    wire(g,[1492,557],end,P.blue,metadata*circulate,circulate);
    shuttle(g,[1492,557],end,circulate,P.cyan,metadata);
  }
  g.line([1203,606,mix(1203,1540,down),606],P.coral,3,metadata*down);
  label(g,'taken down',1203,655,32,metadata*down);
  source(g,'Zhu et al., 2015',1636,688,metadata);

  const doc = on(b,'documents',70), sequence = on(b,'sequences',62);
  const other = on(b,'benchmark',52), isolated = on(b,'isolated',52);
  const connect = on(b,'connection',39);
  const continuous = focus(1-isolated*(1-on(b,'book',46)));
  term(g,'文档上下文','Document context',275,125,34,model);
  label(g,'BookCorpus',305,228,48,model);
  const inlet = model*(1-other);
  glass(g,[1183,422,455,136],P.cyan,inlet);
  label(g,'BERT',1411,490,54,inlet*focus(on(b,'bert')),'center');
  wire(g,[1054,490],[1183,490],P.green,inlet,sequence);
  shuttle(g,[1054,490],[1183,490],doc,P.green,inlet);
  label(g,'BERT',1009,228,35,other,'right');
  const first = model*continuous, second = sequence*continuous;
  sentence(g,309,478,293,first,0);
  sentence(g,683,478,303,second,1);
  label(g,'sᵢ',452,578,40,first,'center');
  label(g,'sᵢ₊₁',834,578,40,second,'center');
  wire(g,[604,490],[679,490],P.green,doc*continuous,doc);
  brackets(g,289,437,mix(335,719,doc),103,model*continuous);
  shuttle(g,[324,619],[966,619],span(b,'book','connection'),P.gold,model);
  g.line([324,619,966,619],P.green,2,connect*model);

  term(g,'孤立句','Isolated sentence',1177,174,30,other);
  label(g,'One Billion Word',1182,250,42,other);
  for (const [i,y] of [359,494,629].entries()) {
    const a = other*focus(isolated*(1-on(b,'book',46)));
    glass(g,[1183,y-44,455,88],P.blue,a);
    sentence(g,1220,y-12,188,a,[1,2,0][i]);
    label(g,['sⱼ','sₖ','sₘ'][i],1589,y,33,a,'right');
  }
  const missing = on(b,'next',52)*(1-on(b,'book',36));
  const stop = span(b,'next','end');
  g.rect([1444,326,73,65],P.gold,2,missing,false,true);
  label(g,'?',1481,359,33,missing,'center');
  shuttle(g,[1220,359],[1410,359],stop,P.gold,missing);
  source(g,'Devlin et al., §3.1  /  Chelba et al., 2013',1638,750,model);
};
