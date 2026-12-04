import {P, type Scene, type Stage, along, binding, brackets, ease, ink, lit, mix, on, read, span, term, travel} from './marks';

const sources = ['Pile-CC','PubMed Central','arXiv','Enron'];
const shelfY = (i: number) => 232+130*i;

function shelf(g: Stage, open: number, emphasis: number[], letters = 1) {
  sources.forEach((name,i) => {
    const y = mix(427,shelfY(i),open), w = mix(316,415,open);
    const a = emphasis[i]*open;
    g.glass([270,y-44,w,88],P.blue,a);
    ink(g,name,310,y,40,P.white,a*letters,'left');
    binding(g,270+w,y,965,427,P.blue,a*.82);
  });
}

export const pile: Scene = (g,b) => {
  const open = on(b,'volunteers',122), pile = on(b,'pile'), count = read(b,'sources');
  const names=on(b,'names'), paperRead=on(b,'paper'), emailRead=on(b,'email'), webRead=on(b,'web');
  const visits=[webRead,paperRead*(1-emailRead),0,emailRead*(1-webRead)];
  const revisit = on(b,'endings',126);
  const focus = visits.map(weight => mix(1,lit(weight),names*(1-revisit)));
  const slot = 1-on(b,'volunteers',47);
  const slotInk=1-on(b,'volunteers',26,-21);
  ink(g,'GPT-3',270,158,44,P.white,slotInk,'left');
  g.glass([270,339,415,176],P.blue,slot);
  ink(g,'Books1   /   Books2',478,385,35,P.white,slotInk);
  g.rect([320,438,315,45],P.gold,2,slot,true,true);
  term(g,'书目未公开','Titles undisclosed',745,427,30,1-on(b,'volunteers',24,-25));
  shelf(g,open,focus,on(b,'volunteers',36,85));
  term(g,'来源集合','Sources',270,137,32,open);
  const firstDetail=g.items.length;
  const volunteers = 1-on(b,'pile',32,-32);
  ink(g,'Discord',1022,340,48,P.white,read(b,'discord')*volunteers,'left');
  ink(g,'EleutherAI',1022,433,60,P.cyan,on(b,'volunteers',27)*volunteers,'left');

  // Each tooth counts one source. The four named inputs are examples of the 22.
  term(g,'混合语料','The Pile',1010,230,42,pile);
  const rack = 1-.78*names;
  for(let i=0;i<22;i++){
    const arrive = on(b,'sources',30,i*1.1);
    g.data([1010+29*i,363,17,88],P.blue,.86*arrive*rack);
  }
  span(g,1008,1637,344,-15,count*rack);
  ink(g,'22 sources',1322,287,48,P.gold,count*rack);
  g.line([965,427,992,427],P.blue,2.5,open);
  const bytes = read(b,'bytes'), tokens = read(b,'tokens');
  const stats = 1-.73*names;
  span(g,1010,1278,548,12,bytes*stats,P.blue);
  span(g,1360,1640,548,12,tokens*stats,P.cyan);
  ink(g,'≈825 GB',1144,619,49,P.white,bytes*stats);
  ink(g,'≈275B',1500,619,49,P.white,tokens*stats);
  ink(g,'text',1144,689,29,P.blue,bytes*stats);
  ink(g,'tokens',1500,689,29,P.cyan,tokens*stats);
  const voices = [ ['scientific paper','paper'], ['email','email'], ['web discussion','web'] ] as const;
  voices.forEach(([label,cue],i) => {
    const next = voices[i+1];
    ink(g,label,1006,765,36,P.lightCyan,on(b,cue,25)*(next ? 1-on(b,next[1],21,-22) : 1),'left');
  });
  const close=ease((b.remaining-1)/26);
  if(close<1)for(const mark of g.items.slice(firstDetail))mark.a*=close;
};

export const available: Scene = (g,b) => {
  const paper = on(b,'pubmed',49), latex = on(b,'arxiv',44), mail = on(b,'enron',62);
  const weights = [1-paper,paper*(1-latex),latex*(1-mail),mail];
  shelf(g,1,weights.map(lit));
  term(g,'来源集合','Sources',270,137,32);
  const firstDetail=g.items.length;
  const y=mix(mix(302,504,latex),294,mail);
  brackets(g,[977,y,702,mix(177,246,mail)],1,P.gold,14);

  const raw = 1-on(b,'pubmed',26,-26), science = paper*(1-on(b,'enron',25,-26));
  term(g,'网页提取','Pile-CC',1022,243,32,raw);
  ink(g,'WARC',1022,378,52,P.white,raw,'left');
  g.line([1210,378,1330,378],P.gold,2.5,raw*on(b,'raw'),true,true);
  ink(g,'jusText',1380,378,49,P.white,raw*on(b,'extract'),'left');
  ink(g,'response',1022,503,33,P.lightCyan,raw*on(b,'raw'),'left');
  ink(g,'text',1380,503,33,P.lightCyan,raw*on(b,'extract'),'left');

  term(g,'科研写作','Research papers',1022,243,32,science);
  ink(g,'PubMed Central',1022,350,47,P.white,science*lit(1-latex),'left');
  ink(g,'≈5M papers',1022,428,43,P.gold,science*read(b,'papers')*lit(1-latex),'left');
  ink(g,'arXiv',1022,547,47,P.white,science*latex,'left');
  ink(g,'LaTeX',1022,625,43,P.gold,science*on(b,'latex',16),'left');

  term(g,'调查邮件','Enron email',1022,244,37,mail);
  const msgs = read(b,'messages'), users = read(b,'users');
  g.glass([1003,316,651,201],P.blue,mail);
  g.line([1325,341,1325,492],P.blue,2,mail);
  ink(g,'≈500K',1152,398,71,P.white,msgs);
  ink(g,'messages',1152,476,34,P.white,msgs);
  ink(g,'≈150',1498,398,71,P.white,users);
  ink(g,'users',1498,476,34,P.white,users);
  span(g,1019,1632,553,17,mail*on(b,'released'),P.blue);
  term(g,'调查样本','Investigation sample',1325,624,34,on(b,'inquiry'),'center',P.gold);
  const general = on(b,'general');
  g.line([1019,701,1632,701],P.coral,2,general,false,false,true);
  term(g,'普通用户','Email users in general',1325,755,29,general,'center');
  const open=ease(b.frame/26);
  if(open<1)for(const mark of g.items.slice(firstDetail))mark.a*=open;
};

function book(g: Stage, y: number, name: string, color: string, a: number) {
  // A bound cover and exposed edges, without putting invented text inside a book.
  const x=1100, w=502;
  for(let leaf=2;leaf>=1;leaf--){
    const d=leaf*11;
    g.path([[x+d,y+140],[x+d,y+140+d],[x+w+d,y+140+d],[x+w+d,y+d],[x+w,y+d]],color,2,a,true);
  }
  g.glass([x,y,w,140],color,a);
  g.line([x+45,y+1,x+45,y+139],color,3,a);
  ink(g,name,x+88,y+70,52,P.white,a,'left');
}
export const books: Scene = (g,b) => {
  const split=on(b,'books'), paired=on(b,'both'), top=lit(1-split*(1-paired)), bottom=lit(split);
  const upper=on(b,'gutenberg'), lower=on(b,'books');
  const trace=travel(b,'trace','paths');
  [P.cyan,P.purple].forEach((color,i)=>{
    const y=223+294*i, a=i===0?top:bottom;
    book(g,y,i===0?'PG-19':'Books3',color,a);
    const route=i===0?upper:lower;
    g.path([[268,y+101],[626,y+101],[657,y+70],[678,y+70]],color,2,a*route,true);
    binding(g,678,y+70,1080,y+70,color,a*route);
    g.line([1036,y+70,1077,y+70],color,2.4,a*route,true);
    const p=along(1051,y+70,707,y+70,trace);
    const reading=on(b,'trace',27)*(1-on(b,'paths',24,-24));
    brackets(g,[p[0]-18,p[1]-17,36,34],reading,P.gold,8);
  });
  term(g,'权利核查','Clearance',270,136,32,1-on(b,'trace',22,-23));
  term(g,'上游来源','Provenance',270,136,32,on(b,'trace'));
  ink(g,'Project Gutenberg',268,280,43,P.white,upper,'left');
  ink(g,'1971',270,371,39,P.gold,read(b,'founded')*top,'left');
  term(g,'版权核查','Clearance',270,428,29,on(b,'clearance')*top);
  term(g,'公有领域','Public domain',719,214,25,on(b,'public')*top);
  ink(g,'original publication < 1919',867,402,27,P.lightCyan,read(b,'year')*top);
  ink(g,'Bibliotik',268,572,52,P.white,on(b,'bibliotik',16),'left');
  term(g,'影子图书馆','Shadow library',270,674,29,on(b,'bibliotik'));
  ink(g,'≈196K books',872,665,37,P.gold,read(b,'count'));
  term(g,'下架','Withdrawn',1352,743,29,on(b,'removed'),'center',P.coral);
  // Read backwards from the two chapter sequences to their distinct suppliers.
  const bound=1-on(b,'trace',28), arrived=on(b,'paths',30,-5);
  brackets(g,[1080,mix(207,501,split),551,174],bound);
  brackets(g,[1080,207,551,174],paired*bound);
  for(const y of [236,530])brackets(g,[245,y,442,100],arrived);
};
