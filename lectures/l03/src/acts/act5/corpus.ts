import {Stage, Clock, P, clamp, mix, at, during, txt, mono, dot, line, span, fraction} from './marks';

const byteSample='A猫';
const bytes=Array.from(new TextEncoder().encode(byteSample),v=>v.toString(16).padStart(2,'0').toUpperCase());

export function vocab(g:Stage,b:Clock) {
  const a=at(b,'open',29), early=at(b,'early',50), low=at(b,'thirty',45), multi=at(b,'multi',45),
    floor=at(b,'large',47), ceil=at(b,'larger',45), example=at(b,'bytes',47),
    compare=at(b,'compare',38), raw=at(b,'raw',42), bits=at(b,'bpb',44);
  const x=234, base=686, scale=390/200, y=(k:number)=>base-k*scale;
  txt(g,'词表规模 · Vocabulary',x,124,36,P.white,a,'left','anchor',a);
  line(g,x,base,839,base,P.axis,a,2,false,true);
  line(g,x,base,x,219,P.axis,a,2,false,true);
  [0,100,200].forEach(k=>{
    line(g,x-8,y(k),x+4,y(k),P.axis,a);
    txt(g,k===0?'0':k+'k',x-20,y(k),23,P.white,a,'right');
  });
  g.data([336,base-58.5*low,111,58.5*low],P.blue,early);
  txt(g,'≈ 30,000',391,base-58.5*low-44,45,P.lightCyan,low);
  txt(g,'英文 · English',389,743,26,P.white,early);
  // Range endpoints of a cohort, not invented vocabulary counts per checkpoint.
  g.data([530,base-195*floor,188,195*floor],P.gold,floor);
  g.data([624,base-195*floor-195*ceil,94,195*ceil],P.gold,ceil);
  if(floor)txt(g,'100k',567,base-195*floor-38,36,P.gold,floor);
  if(ceil)txt(g,'200k',674,base-195*floor-195*ceil-38,43,P.gold,ceil);
  txt(g,'多语言 · Multilingual',638,743,26,P.white,multi,'center','anchor',multi);
  txt(g,'GPT-4 · LLaMA 3 · Qwen · Gemma',545,809,24,P.white,multi);
  // Identical UTF-8 bytes under two legal segmentations. Token counts change;
  // the denominator does not. The probabilities themselves need not be equal.
  const left=1047, top=367, cell=132;
  txt(g,'UTF-8',1038,191,39,P.white,a*.85,'left');
  txt(g,byteSample,1584,191,58,P.gold,example,'right','sample');
  for(let j=0;j<4;j++){
    const X=left+j*cell;
    g.glass([X,top,cell-6,70],P.cyan,(.18+.82*example)*a);
    mono(g,bytes[j],X+(cell-6)/2,top+35,34,a*(.48+.52*example),'center');
    if(compare>0)span(g,X+4,X+cell-10,465,P.green,compare,7);
  }
  span(g,left+4,left+cell-10,338,P.lightCyan,example,7);
  span(g,left+cell+4,left+4*cell-10,338,P.lightCyan,example,7);
  txt(g,'A  |  猫',left,285,31,P.white,example,'left','sample');
  txt(g,'2 tokens',left+4*cell-6,285,27,P.lightCyan,example,'right','number');
  txt(g,'4 tokens',left+4*cell-6,506,27,P.green,compare,'right','number');
  const cross=at(b,'compare',26,20);
  txt(g,'Per-token perplexity',left,585,38,P.white,compare,'left');
  line(g,left-3,602,left+354,563,P.coral,cross,3.5);
  txt(g,'BPB  =',left,726,48,P.green,raw,'left','formula');
  fraction(g,'NLL (bits)',bytes.length+' bytes',1413,726,249,raw,P.green,36);
  txt(g,'每字节比特数 · Bits per byte',left,837,28,P.white,bits,'left','anchor',bits);
}

// An excerpt travels once through the reader. Absolute token indices (no
// scrolling modulo loop) keep a consumed word from re-entering from the left.
const excerpt='We study empirical scaling laws for language model performance on the cross - entropy loss'.split(' ');
export function singlePass(g:Stage,b:Clock) {
  const a=at(b,'open',28), corpus=at(b,'corpus',35), limited=at(b,'budget',30), once=at(b,'once',38),
    gap=at(b,'gap',36), off=at(b,'dropout',40), why=at(b,'why',39), wd=at(b,'decay',23);
  txt(g,'单轮遍历 · Single pass',242,122,38,P.white,a,'left','anchor',a);
  line(g,237,467,1705,467,P.axis,a,2,false,true);
  const pass=during(b,'corpus','consumed'), pitch=174;
  // Word 0 reaches SGD first. Later tokens approach from progressively farther left.
  const reader=978, progress=pass*(excerpt.length+2.8);
  excerpt.forEach((word,i)=>{
    const X=reader+(progress-i-1.55)*pitch, dist=Math.abs(X-reader);
    const edge=clamp((X-257)/48)*clamp((1630-X)/48);
    const w=162;
    const a1=corpus*edge*clamp((dist-98-w/2)/25);
    if(!a1)return;
    const done=X>reader;
    g.glass([X-w/2,350,w,61],done?P.green:P.cyan,a1*(done?.52:1));
    mono(g,word,X,381,word.length>8?20:23,a1,'center');
    dot(g,X,467,4.5,done?P.green:P.lightCyan,a1);
  });
  g.glass([reader-97,278,194,187],P.cyan,a);
  mono(g,'SGD',reader,373,52,a,'center');
  txt(g,'Web corpus',243,280,29,P.white,corpus,'left');
  txt(g,'1 epoch',reader,222,52,P.gold,once);
  txt(g,'语料 · Available tokens',1365,238,25,P.white,limited,'left');
  line(g,1365,274,1680,274,P.cyan,limited,6);
  line(g,1365,296,1549,296,P.gold,limited,6);
  txt(g,'预算 · Token budget',1365,324,22,P.white,limited,'left');
  line(g,reader,467,reader,498,P.cyan,once,3);
  txt(g,'Dropout',410,634,37,P.white,a*(.72-.56*off));
  // The actual switch contact opens as dropout leaves; the right contact stays live.
  line(g,353,702,387,702,P.lightCyan,a*(.8-.64*off),4);
  dot(g,391,702,6,P.lightCyan,a*(.8-.64*off)); dot(g,434,702,6,P.lightCyan,a*(.8-.64*off));
  line(g,391,702,431,mix(702,676,off),P.lightCyan,a*(.8-.64*off),4);
  line(g,434,702,470,702,P.lightCyan,a*(.8-.64*off),4);
  txt(g,'0',511,701,36,P.white,off*.65,'left','number');
  txt(g,'过拟合缺口 · Generalization gap',960,566,27,P.white,gap*(1-why),'center','anchor',gap);
  if(why>0) {
    g.glass([1087,584,515,161],P.gold,why);
    txt(g,'权重衰减 · Weight decay',1130,626,32,P.white,why,'left','anchor',why);
    txt(g,'λ = 0.1',1131,699,46,P.white,wd,'left','formula');
    txt(g,'?',1535,690,73,P.gold,why);
  }
}
