import {P, type Scene, bead, brackets, ink, lit, mix, on, read, span, term, travel} from './marks';

export const community: Scene = (g,b) => {
  const answer=on(b,'answer',39), votes=on(b,'votes',30), dump=on(b,'dump'), seen=on(b,'model');
  // Title belongs to the question record. ParentId links a separate answer record.
  term(g,'真实问答','Community Q&A',277,151,34);
  ink(g,'Stack Exchange',1643,151,35,P.cyan,1,'right');
  g.glass([279,224,1362,172],P.cyan);
  ink(g,'Title',322,263,28,P.white,1,'left',true);
  ink(g,'“Is he not the carpenter’s son?”',322,332,59,P.white,1,'left');
  const prompt=on(b,'instruction',52)*(1-on(b,'answer',32,-35));
  span(g,320,mix(322,1146,on(b,'instruction',66)),414,11,prompt,P.cyan);
  term(g,'问题','Question',326,492,36,prompt);
  const seeking=on(b,'ask',78)*(1-on(b,'answer',32,-35));
  g.line([625,491,mix(625,828,on(b,'ask',70)),491],P.cyan,2.5,seeking,true,true);
  g.rect([858,456,310,70],P.cyan,2,seeking,true,true);
  g.path([[399,479],[321,479],[321,403]],P.cyan,2.5,answer,true);
  g.line([321,449,321,403],P.cyan,2.5,answer,true);
  ink(g,'ParentId',294,459,23,P.lightCyan,answer,'right',true);
  const body=lit(1-votes*(1-seen)), score=lit(1-seen);
  g.glass([404,452,1237,210],P.cyan,answer);
  ink(g,'answer',448,496,30,P.white,answer,'left',true);
  g.line([1066,514,1066,633],P.cyan,2,answer*votes);
  ink(g,'Body',448,580,49,P.white,answer*body,'left',true);
  ink(g,'Score',1138,580,49,P.white,votes*score,'left',true);
  ink(g,'Posts.xml',1640,752,30,P.lightCyan,dump,'right',true);
  const pick=on(b,'select'), scoreAlpha=votes*(1-.82*seen);
  brackets(g,[1107,529,269,102],scoreAlpha,P.green);
  g.line([1241,724,1241,652],P.green,3,votes*(1-seen),true,true);
  bead(g,1241,mix(722,651,pick),pick*(1-seen),P.green);
  term(g,'票数','Votes',1203,756,28,scoreAlpha,'right',P.green);
  // Only the response text continues onto the reading path.
  span(g,445,910,635,12,seen,P.gold);
  g.path([[681,663],[681,725],[867,725]],P.gold,2.5,seen,true);
  g.line([815,725,868,725],P.gold,2.5,seen,true);
  ink(g,'model',913,725,37,P.white,seen,'left');
};

const mixLabels = ['MassiveWeb','C4','Books','News','GitHub','Wikipedia'];
const mixWidths = [265,134,198,193,208,292];
const words = ['The','Pile','has','22','sources'];
const hasLetter=words.map(word=>/\p{L}/u.test(word));
const numerator=hasLetter.filter(Boolean).length;

export const massiveWeb: Scene = (g,b) => {
  const extract=on(b,'web'), rules=on(b,'rule',44), letters=on(b,'letters');
  const filters=on(b,'inspect')*(1-on(b,'rule',28,-28));
  term(g,'混合语料','MassiveText',263,130,38);
  let left=260;
  mixLabels.forEach((name,i)=>{
    const w=mixWidths[i], a=i===0?1:lit(1-extract);
    g.glass([left,201,w,86],P.blue,a);
    ink(g,name,left+w/2,244,34,P.white,a);
    left+=w+23;
  });
  brackets(g,[244,185,297,118],extract,P.gold,13);
  // Extract one material for inspection. The other five have no invented origin.
  g.path([[393,288],[393,354],[531,354]],P.blue,2.5,extract,true);
  g.line([490,354,530,354],P.blue,2.5,extract,true);
  ink(g,'MassiveWeb',564,354,43,P.white,extract,'left');
  const known=on(b,'books',33)*(1-on(b,'web',28,-28));
  const gopher=on(b,'gopher',28)*(1-on(b,'books',30,-33));
  g.path([[393,289],[393,541],[686,541]],P.blue,2.5,gopher,true);
  g.line([642,541,686,541],P.blue,2.5,gopher,true);
  ink(g,'Gopher',735,541,58,P.white,gopher,'left');
  g.rect([673,472,584,144],P.gold,2,known,true,true);
  g.path([[804,289],[804,384],[908,384],[908,451]],P.blue,2,known,true);
  g.path([[1022,289],[1022,384],[1012,384],[1012,451]],P.blue,2,known,true);
  term(g,'书籍与新闻','Books / News',966,520,33,known,'center');
  ink(g,'?',966,577,38,P.gold,known);
  const checks=[
    ['English','english'],['Deduplication','dedup'],['Test overlap','tests']
  ] as const;
  checks.forEach(([name,cue],i)=>{
    const x=273+445*i, a=filters*lit(on(b,cue));
    g.glass([x,491,400,119],P.blue,a);
    ink(g,name,x+200,550,39,P.white,a);
    if(i<2) g.line([x+405,550,x+437,550],P.blue,2,a,true);
  });
  const xs=[274,447,620,793,966], w=150;
  const threshold=read(b,'threshold');
  term(g,'字母占比','Alphabetic words',274,447,30,rules);
  words.forEach((word,i)=>{
    const a=rules*(hasLetter[i]?1:lit(1-letters));
    g.glass([xs[i],528,w,82],P.blue,a);
    ink(g,word,xs[i]+w/2,569,i===4?26:33,P.white,a,'center',true);
    if(hasLetter[i])span(g,xs[i]+8,xs[i]+w-8,511,-11,rules*letters);
  });
  span(g,xs[0],xs[4]+w,632,17,rules,P.lightCyan);
  ink(g,'all words',695,700,31,P.lightCyan,rules);
  const thresholdX=1432;
  ink(g,String(numerator),1275,513,42,P.gold,letters);
  g.line([1243,557,1307,557],P.white,2.3,letters);
  ink(g,String(words.length),1275,600,42,P.lightCyan,letters);
  ink(g,'≥ 0.80',thresholdX+34,556,62,P.gold,threshold);
  const check=on(b,'review'), revisit=travel(b,'review','score');
  bead(g,mix(xs[0]+w/2,xs[4]+w/2,revisit),489,check,P.gold,11);
  const safe=on(b,'toxicity');
  g.line([273,756,1641,756],P.blue,1.8,safe);
  term(g,'有害内容','Toxicity',274,812,29,safe);
  ink(g,'Google SafeSearch',1630,812,33,P.white,on(b,'safe',16),'right');
  term(g,'手写规则','Manual rule',1620,421,29,rules,'right');
};

export const disk: Scene = (g,b) => {
  const bytes=read(b,'bytes'), train=on(b,'gopher'), tokens=read(b,'tokens'), portion=read(b,'share');
  const x=284, w=1332, y=559, used=.12*w, end=x+used;
  term(g,'库存','Available corpus',x,154,35);
  // This is a volume label, deliberately without a graduated TB axis.
  g.glass([x,218,w,137],P.blue);
  ink(g,'MassiveText',x+46,287,51,P.white,1,'left');
  ink(g,'10.5 TB',x+w-47,287,61,P.white,bytes,'right');
  term(g,'实际读入','Training exposure',x,425,35,train);
  ink(g,'tokens',x+w,458,34,P.lightCyan,train,'right');
  g.rect([x,y,w,63],P.cyan,2,train,true);
  g.data([x,y,w,63],P.cyan,.18*train);
  for(let i=0;i<=10;i++){
    const tick=x+w*i/10;
    g.line([tick,y+73,tick,y+85],P.axis,1.5,train);
  }
  const portionTravel=on(b,'share',56);
  if(portionTravel>0)g.data([x,y,used*portionTravel,63],P.green,.86);
  const cursor=mix(x,end,portionTravel);
  g.line([cursor,y-29,cursor,y+67],P.gold,2.5,portion,true,true);
  ink(g,'≈12%',end,490,37,P.gold,portion);
  // The measured prefix feeds the model. The unused tokens stay in the inventory.
  const lower=731;
  g.path([[end,y+89],[end,lower],[1025,lower]],P.green,2.5,tokens,true);
  g.line([971,lower,1025,lower],P.green,2.5,tokens,true);
  ink(g,'300B tokens',746,685,43,P.white,tokens);
  g.glass([1062,677,306,112],P.blue,train);
  ink(g,'Gopher',1215,733,49,P.white,train);
  const feed=travel(b,'present','model');
  bead(g,mix(end,1023,feed),lower,on(b,'present'),P.green,14);
  const prepare=on(b,'decisions')*(1-on(b,'present',28,-28));
  brackets(g,[1292,236,302,101],prepare,P.gold,15);
  const exposure=on(b,'present');
  brackets(g,[1040,656,350,154],exposure);
  const sample=travel(b,'sample','entire');
  bead(g,mix(end,1023,sample),lower,on(b,'sample')*(1-on(b,'entire')),P.green,14);
};
