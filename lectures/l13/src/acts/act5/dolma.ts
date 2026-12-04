import {P, type Scene, bead, binding, brackets, ink, lit, mix, on, read, term} from './marks';

const inlets=['Web','The Stack','C4','Pushshift','PeS2o','Gutenberg','Wikipedia / Wikibooks'];
const channels=[P.blue,P.cyan,P.cyan,P.lightCyan,P.purple,P.cyan,P.cyan];
const gates=[
  ['语种','Language','learned model'],
  ['质量筛选','Quality filtering','Gopher / C4'],
  ['有害内容','Toxicity','rules'],
  ['去重','Deduplication','Bloom filter'],
] as const;

export const dolma: Scene = (g,b) => {
  const pipe=on(b,'pipeline',49), sum=on(b,'mix'), finish=on(b,'isolate',68);
  const focus=[
    on(b,'web')*(1-on(b,'code')),on(b,'code')*(1-on(b,'c4')),
    on(b,'c4')*(1-on(b,'reddit')),on(b,'reddit')*(1-on(b,'academic')),
    on(b,'academic')*(1-pipe),0,0,
  ];
  const inFocus=on(b,'web')*(1-pipe);
  term(g,'混合来源','Source mix',244,100,32);
  ink(g,'Dolma',1608,443,49,P.white,1,'left');
  const shelfX=244,shelfW=378, joinX=1525,joinY=544;
  for(const [i,name] of inlets.entries()){
    const y=190+i*87;
    const a=mix(mix(1,lit(focus[i]),inFocus),i===0?1:.18,pipe*(1-sum));
    const visible=a*(1-.82*finish);
    g.glass([shelfX,y-35,shelfW,70],P.cyan,visible);
    ink(g,name,shelfX+26,y,i===6?28:32,P.white,visible,'left');
    if(i===0){
      g.line([shelfX+shelfW,y,1447,y],P.blue,2.5,visible,false,true);
      binding(g,1447,y,joinX,joinY,channels[i],visible);
    }else{
      binding(g,shelfX+shelfW,y,joinX,joinY,channels[i],visible*(1-on(b,'isolate',30,-7)));
    }
  }
  const push=on(b,'pushshift')*(1-on(b,'academic',20,-20));
  const paper=on(b,'academic')*(1-on(b,'pipeline',24,-25));
  ink(g,'Reddit',667,774,38,P.lightCyan,push,'left');
  ink(g,'submissions / comments',906,774,34,P.white,push,'left');
  ink(g,'Semantic Scholar',670,774,39,P.lightCyan,paper,'left');

  // Only the web inlet visits these four gates. The other sources meet it at Dolma.
  const lang=on(b,'language'), quality=on(b,'quality'), harmful=on(b,'toxicity'), dup=on(b,'bloom');
  const count=read(b,'all');
  const xs=[759,971,1183,1395];
  const methodX=[837,971,1183,1341];
  const changes=['language','quality','toxicity','bloom','mix'];
  gates.forEach(([zh,en,method],i)=>{
    bead(g,xs[i],190,.18*pipe,P.cyan,22);
    const label=on(b,changes[i],27)*(1-on(b,changes[i+1],26,-27));
    term(g,zh,en,xs[i],111,30,label,'center');
    if(i===2){
      ink(g,method,xs[i]-165,257,29,P.white,label,'left');
      ink(g,'+ Jigsaw classifier',xs[i]-69,257,29,P.white,label*on(b,'classifier',23),'left');
    }else{
      ink(g,method,methodX[i],257,29,P.white,label);
    }
  });
  // One reader moves along the web branch. On the last clause, lift only its
  // quality operation out of the mixture, with its original port still visible.
  const gateX=mix(mix(mix(xs[0],xs[1],quality),xs[2],harmful),xs[3],dup);
  const x=mix(gateX,xs[1],finish), reader=lang*(1-sum)+finish;
  bead(g,x,190,reader,P.gold,22);
  const w=mix(58,643,finish), h=mix(58,187,finish), y=mix(190,478,finish);
  brackets(g,[x-w/2,y-h/2,w,h],reader);
  g.line([xs[1],219,xs[1],mix(219,361,finish)],P.gold,2,finish,true,true);
  const detail=on(b,'isolate',22,62);
  term(g,'质量筛选','Quality filtering',xs[1],445,44,detail,'center');
  ink(g,'Gopher / C4',xs[1],524,39,P.gold,detail);

  const mixA=1-.82*finish;
  g.path([[joinX,joinY-38],[joinX+28,joinY-38],[joinX+28,joinY+38],[joinX,joinY+38]],
    P.cyan,3,mixA,true);
  brackets(g,[227,147,1354,605],count*(1-finish),P.gold,19);
  ink(g,'≈3T tokens',1649,809,49,P.gold,count*mixA,'right');
  const readout=on(b,'mix')*(1-finish);
  g.path([[1556,joinY],[1637,joinY],[1637,740]],P.cyan,2.5,readout,true);
};
