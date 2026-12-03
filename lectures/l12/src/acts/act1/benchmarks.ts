import {type Bounds, type Draw, Stage, P, bracket, chip, curve, enterNewMarks, glass, ink, mix,
  on, packet, readHead, retire, span, tag, term} from './ink';

const corpora = [
  {name:'PTB', source:'WSJ', y:285},
  {name:'WikiText-103', source:'Wikipedia', y:463},
  {name:'1BW', source:'WMT news', y:641},
];
const testX=868, testW=260;
const testBox = (i: number): Bounds => [testX,corpora[i].y-45,testW,90];

function trainBand(g: Stage, i: number, a: number, offset = 0, letters = a) {
  const {source,y}=corpora[i];
  tag(g,[254+offset,y-45,249,90],source,P.blue,a,33,letters);
  g.line([503+offset,y,542+offset,y],P.blue,2,a,false,true);
  // Each ribbon is a text split; the segments mark documents, not corpus sizes.
  for (let j=0;j<6;j++) {
    g.data([546+offset+j*47,y-17,39,34],P.blue,.86*a);
  }
}
function testBand(g: Stage, i: number, a: number) {
  tag(g,testBox(i),corpora[i].name,P.blue,a,36);
}
function splitHeaders(g: Stage, a: number) {
  ink(g,'Train split',546,190,29,a,P.white,'anchor','left');
  ink(g,'Test split',testX,190,29,a,P.white,'anchor','left');
}
function seam(g: Stage, a: number) {
  g.line([847,228,847,705],P.gold,2.1,a,false,true,true);
}
function emptyTrain(g: Stage, y: number, a: number) {
  g.rect([325,y-17,281,34],P.blue,1.8,a*.5,true,true);
  g.line([606,y,813,y],P.axis,1.8,a*.65,false,true,true);
  g.rect([813,y-13,21,26],P.blue,1.8,a*.72,true);
}

const pplAxis=1240;
const plottedY=(ppl: number)=>702-(ppl-20)*11.2;
const oldY=plottedY(51.3), newY=plottedY(30.0);
function billionScale(g: Stage, a: number, old: number, recent: number, measure: number) {
  g.line([pplAxis,716,pplAxis,240],P.lightCyan,2.4,a,true,true);
  g.line([pplAxis,716,1556,716],P.axis,1.6,a,false,true);
  ink(g,'PPL',pplAxis,191,32,a,P.white,'formula');
  for (const y of [oldY,newY]) g.line([pplAxis-11,y,pplAxis,y],P.axis,2,a);
  for (const [x,y,value,alpha,color] of [
    [1396,oldY,'51.3',old,P.cyan],[1506,newY,'30.0',recent,P.green],
  ] as const) {
    g.line([pplAxis+2,y,x-14,y],P.lightCyan,1.7,alpha,false,true,true);
    chip(g,x,y,20,20,color,alpha);
    ink(g,value,x,y-58,47,alpha,P.white,'number');
  }
  const mid=(oldY+newY)/2;
  for(const y of [oldY,newY]) {
    g.path([[1605,y],[1625,y],[1625,mix(y,mid,measure)]],P.gold,3,recent,true);
  }
}
function networks(g: Stage, cnn: number, lstm: number) {
  ink(g,'CNN',1333,761,31,cnn,P.white,'anchor','left');
  ink(g,'+ LSTM',1422,761,31,lstm,P.white,'anchor','left');
}

export const billion: Draw = (g,b) => {
  const active=on(b,'focus',64);
  term(g,'同分布','In-distribution',253,101,.49+.51*on(b,'same'));
  term(g,'十亿词基准','One Billion Word',1414,102,on(b,'billion'));
  ink(g,'2010s',735,117,34,on(b,'decade',16)*(1-active),P.gloss,'number');
  splitHeaders(g,.68+.32*on(b,'split'));
  seam(g,.18+.82*on(b,'split'));
  for(const [i,[dataset,source]] of [['ptb','news'],['wiki','wikipedia'],['billion','translation']].entries()) {
    const level = i===2?1:1-.82*active;
    trainBand(g,i,(.26+.74*on(b,source))*level);
    testBand(g,i,(.26+.74*on(b,dataset))*level);
  }
  const train=on(b,'train',39), test=on(b,'test',33);
  const sliding=span(b,'train','test');
  readHead(g,[mix(531,858,sliding),581,mix(300,280,sliding),120],train);
  networks(g,on(b,'cnn'),on(b,'lstm'));
  g.path([[1128,641],[1176,641],[pplAxis,641]],P.blue,2.3,test,true);
  billionScale(g,.37+.63*on(b,'report'),on(b,'old',13),on(b,'recent',13),on(b,'recent',50));
  enterNewMarks(g,b);
};

const branches = corpora.map(({y}) => curve([1350,452],[1198,452],[1260,y],[1128,y]));
const gptBox: Bounds = [1350,405,296,94];
export const webtext: Draw = (g,b) => {
  const changing=on(b,'change',70);
  const old=retire(b,'gpt',74);
  const restored=on(b,'standard',70);
  term(g,'同分布','In-distribution',253,101,retire(b,'change'));
  term(g,'十亿词基准','One Billion Word',1414,102,old);
  splitHeaders(g,retire(b,'change'));
  seam(g,1-.82*changing);
  corpora.forEach(({y},i) => {
    const a=i===2?1:.18+.82*restored;
    trainBand(g,i,(i===2?1:.18)*(1-changing),-102*changing,(i===2?1:.18)*retire(b,'change'));
    testBand(g,i,a);
    // Empty train-side sockets stay opposite the live, right-hand route.
    emptyTrain(g,y,changing);
  });
  billionScale(g,old,old,old,1);
  readHead(g,[858,581,280,120],old);
  g.line([1128,641,pplAxis,641],P.blue,2.3,old,false,true);
  const neural = old*(1-.58*on(b,'debate')+.58*on(b,'neural'));
  networks(g,neural,neural);
  ink(g,'n-gram',597,766,30,on(b,'count')*old,P.white);
  ink(g,'Hybrid',857,766,30,on(b,'hybrid')*old,P.white);

  const gpt=on(b,'gpt',20), web=on(b,'web',22);
  tag(g,gptBox,'GPT-2',P.blue,gpt,44);
  ink(g,'2019',1500,662,33,on(b,'year',15),P.gloss,'number');
  term(g,'网页语料','WebText',1327,105,web);
  ink(g,'Reddit links',1666,151,24,on(b,'reddit'),P.white,'anchor','right');
  glass(g,[1327,213,339,80],P.blue,web);
  ink(g,'40 GB',1497,253,46,on(b,'forty',13),P.white,'number');
  const bytes=on(b,'forty',30);
  g.data([1489,293,15,112*bytes],P.gold,.86*bytes);
  const standard=on(b,'standard',70);
  branches.forEach((wire,i) => {
    wire.trace(g,standard,P.lightCyan,2.5,.79);
    packet(g,wire,span(b,'straight','splits'),P.gold,1,16);
    const empty=on(b,'without',34);
    bracket(g,[802,corpora[i].y-24,43,48],empty,8);
  });
  term(g,'零样本','Zero-shot',254,753,on(b,'straight'));
  ink(g,'Local train split',325,190,31,changing,P.gloss,'anchor','left');
  ink(g,'Test split',testX,190,29,changing,P.white,'anchor','left');
  ink(g,'In-domain · 30.0 PPL',testX,752,30,on(b,'previous',20),P.lightCyan,'number','left');
};

const comparisonY=328, lowerX=960, higherX=1390;
export const reversal: Draw = (g,b) => {
  const shift=on(b,'ptb',87), params=on(b,'params',14);
  const transfer=on(b,'transfer',48);
  const relative=on(b,'billion',36);
  const unknown=on(b,'open',47);
  const strip=on(b,'testing',49);
  const oldTest=retire(b,'ptb');
  const levels=[mix(corpora[0].y,comparisonY,shift),mix(corpora[2].y,565,shift)];
  [0,2].forEach((i,j) => {
    const x=mix(testX,254,shift), a=j===0?1:mix(1,.32+.68*relative,shift);
    tag(g,[x,levels[j]-45,testW,90],corpora[i].name,P.blue,a,36);
  });
  testBand(g,1,oldTest);
  branches.forEach(wire=>g.path(wire.points,P.lightCyan,2.5,oldTest*.79,true));
  tag(g,gptBox,'GPT-2',P.blue,oldTest,44);
  term(g,'迁移','Transfer',254,101,shift*(.48+.52*transfer));
  const apparatus=on(b,'ptb',28), metric=on(b,'ppl');
  g.line([1638,201,567,201],P.lightCyan,2.4,apparatus*(.62+.38*metric),true,true);
  ink(g,'PPL',567,145,42,apparatus,P.white,'formula','left');
  ink(g,'GPT-2',1210,144,38,on(b,'gpt'),P.white,'anchor','right');
  ink(g,'≈1.5B',1327,144,42,params,P.gold,'number');
  ink(g,'parameters',1441,144,28,params,P.white,'anchor','left');
  const fresh=on(b,'new',13), previous=on(b,'old',13);
  for (const [x,value,name,a,c] of [
    [lowerX,'≈35','GPT-2',fresh,P.gold],
    [higherX,'≈46','Previous',previous,P.cyan],
  ] as const) {
    g.line([x,201,x,214],P.axis,1.8,a);
    g.line([x,306,x,comparisonY-12],P.axis,1.7,a);
    chip(g,x,comparisonY,19,19,c,a);
    ink(g,value,x,265,46,a,P.white,'number');
    ink(g,name,x,389,30,name==='Previous'?on(b,'previous'):a,P.white);
  }
  const measured=on(b,'old',40);
  g.line([higherX-18,comparisonY,mix(higherX-18,lowerX+18,measured),comparisonY],P.gold,2.7,measured,true,true);
  bracket(g,[lowerX-22,comparisonY-23,44,46],on(b,'helped'),8);

  // A separate inequality preserves the reported ordering without assigning either model a 1BW value.
  tag(g,[679,520,383,90],'In-distribution best',P.blue,relative*(.29+.71*on(b,'best')),34);
  tag(g,[1298,520,257,90],'GPT-2',P.blue,relative,37);
  ink(g,'≤',1180,565,53,on(b,'beat',18),P.gold,'formula');
  ink(g,'PPL',1180,504,26,relative,P.white,'formula');
  term(g,'分布外评测','Out-of-distribution evaluation',254,670,unknown);
  const y=770;
  tag(g,[686,y-44,229,88],'WebText',P.blue,unknown,33);
  tag(g,[1193,y-44,230,88],'Test text',P.cyan,unknown,33);
  readHead(g,[678,y-53,245,106],on(b,'broadly',16)*retire(b,'testing',16));
  readHead(g,[1185,y-53,246,106],strip);
  const overlap=on(b,'overlap',25);
  g.line([915,y,970,y],P.axis,2,unknown,false,true,true);
  g.line([1138,y,1193,y],P.axis,2,unknown,false,true,true);
  g.rect([970,y-44,168,88],P.gold,2,overlap,true,true);
  ink(g,'?',1054,y,44,overlap,P.white,'formula');
  g.line([1423,y,mix(1423,1656,strip),y],P.cyan,2.5,strip,true,true);
  chip(g,mix(1423,1641,span(b,'testing','benchmarks')),y,15,15,P.cyan,strip);
};
