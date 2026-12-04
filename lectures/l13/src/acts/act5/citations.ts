import {P, type Scene, type Stage, bead, binding, brackets, ease, ink, lit, mix, on, read, span, term, travel} from './marks';

const pageX=[263,1165], pageY=251, pageW=490, pageH=315;
function pages(g: Stage, a: number, selection: number, line: number, ref: number, targetInk = 1) {
  for(let i=0;i<2;i++){
    const x=pageX[i], inkA=a*(i===0?lit(1-selection):1);
    g.glass([x,pageY,pageW,pageH],P.cyan,inkA);
    g.path([[x+20,pageY+pageH],[x+20,pageY+pageH+14],[x+pageW+14,pageY+pageH+14],
      [x+pageW+14,pageY+18],[x+pageW,pageY+18]],P.cyan,1.8,inkA,true);
    ink(g,i===0?'Wikipedia':'Page text',x+38,325,50,P.white,inkA*(i===0?1:targetInk),'left');
    if(i===0){
      g.line([x+38,382,x+pageW-38,382],P.cyan,1.6,inkA*ref);
      ink(g,'References',x+38,443,35,P.white,inkA*ref,'left');
      ink(g,'[1]',x+pageW-41,503,32,P.white,inkA*ref,'right');
    }else{
      term(g,'引用目标','Cited page',x+39,472,30,inkA*ref*targetInk);
    }
  }
  const start=pageX[0]+pageW+16, end=pageX[1]-15, y=502;
  g.line([start,y,mix(start,end,line),y],P.cyan,2.7,a*line,true,true);
  const bx=mix(874,1144,selection), by=mix(458,231,selection);
  brackets(g,[bx,by,mix(172,548,selection),mix(88,371,selection)],a,P.gold,15);
}

export const wikipedia: Scene = (g,b) => {
  const cite=on(b,'cite',52), style=on(b,'style'), debate=on(b,'ask');
  pages(g,1,0,cite,on(b,'article',48));
  ink(g,'CCNet',265,153,45,P.white,on(b,'ccnet')*(1-on(b,'article',28,-28)),'left');
  term(g,'条目正文','Article',265,153,33,on(b,'article'));
  ink(g,'LLaMA',1656,153,40,P.cyan,1,'right');
  span(g,300,706,644,14,style,P.cyan);
  span(g,1200,1613,644,14,cite,P.cyan);
  term(g,'文体','Writing style',503,730,33,style,'center');
  term(g,'编辑引用','Editorial citation',1407,730,33,cite,'center');
  const follow=travel(b,'evidence','page');
  bead(g,mix(775,1147,follow),502,on(b,'evidence')*(1-on(b,'page')),P.cyan);
  const compare=travel(b,'variety','editor');
  binding(g,706,658,833,694,P.cyan,.68,compare);
  binding(g,1200,658,1087,694,P.cyan,.68,compare);
  term(g,'正样本','Positive example',960,729,27,on(b,'positive'),'center');
  ink(g,'?',960,415,49,P.gold,debate);
};

function rights(g: Stage, a: number, reverse: number, rightsLine: number) {
  const x=[260,783,1306], names=['Bibliotik','Books3','The Pile'];
  const w=343, y=342;
  term(g,'上游来源','Provenance',260,184,34,a);
  names.forEach((name,i)=>{
    g.glass([x[i],y,w,123],i===2?P.blue:P.purple,a);
    ink(g,name,x[i]+w/2,y+62,48,P.white,a);
    if(i<2)g.line([x[i]+w+14,y+62,x[i+1]-13,y+62],P.purple,2.5,a,true,true);
  });
  // The arrows keep their publication direction even as the reader goes upstream.
  brackets(g,[x[1]-18,y-17,w+36,157],a*(1-ease(reverse/.18)));
  const tapeX=mix(x[1]-43,x[0]+w+43,reverse);
  brackets(g,[tapeX-16,y+46,32,32],a*ease(reverse/.18)*(1-ease((reverse-.82)/.18)),P.gold,7);
  brackets(g,[x[0]-18,y-17,w+36,157],a*ease((reverse-.82)/.18));
  term(g,'公开可得','Publicly available',1480,566,31,a,'center');
  g.path([[431,467],[431,651],[866,651]],P.purple,2,a*rightsLine,true);
  term(g,'作品权利','Work rights',905,652,34,a*rightsLine);
  g.rect([1326,612,171,79],P.gold,2,a*rightsLine,true,true);
  ink(g,'?',1411,650,43,P.gold,a*rightsLine);
}

export const cited: Scene = (g,b) => {
  const select=on(b,'pages',68), mixture=on(b,'mixture'), paper=on(b,'paper',30);
  const retire=on(b,'wording',35,19), diagram=1-on(b,'paper',30,-30);
  const targetInk=1-on(b,'pages',21,-38)+on(b,'pages',24,68);
  pages(g,diagram,select,1,1,targetInk);
  term(g,'条目正文','Article',265,153,33,diagram*(1-on(b,'reference',25,-26)));
  term(g,'被引页面','Cited pages',265,153,33,diagram*on(b,'reference'));
  ink(g,'LLaMA',1656,153,40,P.cyan,diagram,'right');
  const compare=on(b,'reference')*(1-on(b,'mixture',26,-28));
  span(g,300,706,613,14,diagram*compare,P.cyan);
  span(g,1200,1613,613,14,diagram*compare);
  ink(g,'CCNet',502,680,43,P.white,diagram*compare);
  ink(g,'KenLM · Wikipedia',502,749,31,P.lightCyan,diagram*compare);
  ink(g,'LLaMA',1407,680,43,P.white,diagram*compare);
  ink(g,'classifier positives',1407,749,31,P.gold,diagram*compare);
  const candidate=on(b,'selected')*compare;
  g.glass([817,649,286,104],P.green,candidate);
  ink(g,'Web page',960,701,38,P.white,candidate);
  const comparePath=travel(b,'resembles','consult');
  binding(g,1143,563,960,625,P.green,candidate,comparePath,2.5);
  g.line([960,626,960,641],P.green,2.5,candidate*on(b,'consult'),true);
  const ingredients=[
    ['C4','c4'],['GitHub','code'],['Wikipedia','wiki'],['Gutenberg','gutenberg'],['Books3','books3']
  ] as const;
  ingredients.forEach(([name,cue],i)=>{
    const x=235+294*i, a=diagram*mixture*on(b,cue,16);
    g.glass([x,697,267,76],P.blue,a);
    ink(g,name,x+133,735,31,P.white,a);
  });
  ink(g,'20 languages',956,645,32,P.gold,diagram*read(b,'languages'));

  // The abstract has a real paper exposure of seven seconds, including its fades.
  const sheet=paper*(1-retire);
  g.paper([290,177,1340,518],sheet);
  const inkA=on(b,'paper',30,12)*(1-on(b,'wording',20,12));
  ink(g,'LLaMA',365,252,50,P.bg,inkA,'left');
  ink(g,'Open and Efficient Foundation Language Models',365,324,32,P.bg,inkA,'left');
  ink(g,'“using publicly available datasets exclusively”',960,466,56,P.bg,inkA);
  span(g,572,997,513,8,inkA*on(b,'publicly'),P.bg);
  g.text('Touvron et al., 2023',1557,623,26,'source',{font:'math',align:'right',a:inkA,color:P.bg});
  rights(g,on(b,'wording',28,50),travel(b,'rights','work'),on(b,'rights',50));
};

const lineageNames=['The Pile','LLaMA','RedPajama v1'];
export const recipe: Scene = (g,b) => {
  const stack=on(b,'stack'), close=on(b,'recipe',29,-17), left=lit(1-stack)*(1-close), right=lit(stack)*(1-close);
  const x=255, y=201, w=620, h=356;
  g.glass([x,y,w,h],P.cyan,left);
  ink(g,'arXiv · LaTeX',x+38,255,40,P.white,left,'left');
  const comments=1-on(b,'comment');
  ink(g,'\\newcommand{\\R}{\\mathbb{R}}',x+38,330,27,P.white,left*on(b,'latex'),'left',true);
  ink(g,'% comment',x+38,402,32,P.white,left*comments,'left',true);
  g.line([x+252,416,x+277,389],P.coral,2.4,left*on(b,'comment',10)*(1-on(b,'comment',30,10)));
  ink(g,'\\R',x+38,488,34,P.white,left,'left',true);
  g.line([x+133,488,x+231,488],P.cyan,2.3,left*on(b,'expand'),true);
  ink(g,'\\mathbb{R}',x+266,488,36,P.white,left*on(b,'expand'),'left',true);
  const xe=1027;
  g.glass([xe,y,627,h],P.cyan,right);
  ink(g,'Stack Exchange',xe+35,255,37,P.white,right,'left');
  ink(g,'28 sites',xe+586,255,31,P.white,right*read(b,'sites'),'right');
  // The two unnamed answers pass in separate upper/lower lanes. No scores are fabricated.
  const sort=travel(b,'sort','course');
  const lift=60*ease(sort/.23)*(1-ease((sort-.77)/.23)), slide=ease((sort-.23)/.54);
  const positions=[[mix(1180,1494,slide),442-lift],[mix(1494,1180,slide),442+lift]];
  positions.forEach(([cx,cy],i)=>{
    g.glass([cx-116,cy-32,232,64],P.blue,right);
    ink(g,i===0?'answer[i]':'answer[j]',cx,cy,26,P.white,right,'center',true);
  });
  const order=right*on(b,'sort')*(1-on(b,'course'));
  g.path([[1180,321],[1180,297],[1494,297],[1494,322]],P.gold,2,order,true);
  g.line([1494,298,1494,322],P.gold,2,order,true);
  term(g,'答案排序','Answer order',xe,152,30,right);
  const measure=on(b,'course')*(1-on(b,'recipe',30,-25));
  span(g,272,1640,581,17,measure,P.cyan);
  g.line([944,598,944,624],P.cyan,2,measure,false,true);
  brackets(g,[680,642,528,151],measure,P.gold);
  ink(g,'≈1.2T tokens',944,689,54,P.gold,read(b,'size')*measure);
  term(g,'混合语料','LLaMA mixture (CS336)',944,759,28,measure,'center');
  const lineage=on(b,'recipe',45);
  term(g,'配方传承','Recipe lineage',260,181,37,lineage);
  const at=[257,789,1321], width=338;
  const lineY=mix(613,430,lineage);
  lineageNames.forEach((name,i)=>{
    const arrive = i===0 ? lineage : i===1 ? on(b,'together') : on(b,'v1');
    const a=lineage*lit(arrive);
    g.glass([at[i],lineY-55,width,110],P.cyan,a);
    ink(g,name,at[i]+width/2,lineY,42,P.white,a);
    if(i<2)g.line([at[i]+width+10,lineY,at[i+1]-16,lineY],P.cyan,2.7,lineage,true,true);
  });
  const full=on(b,'redpajama');
  span(g,at[0],at[2]+width,lineY-92,-23,full);
  ink(g,'Together',1490,lineY-165,35,P.white,on(b,'together')*lineage);
  const unreleased=on(b,'private',22)*(1-on(b,'books',25,-25));
  term(g,'原始混合物','Original mixture',681,664,30,unreleased);
  g.rect([1115,626,245,76],P.gold,2,unreleased,true,true);
  const books=on(b,'books'), move=travel(b,'travel','remove'), removed=on(b,'remove',47);
  const cx=mix(426,1490,move), tagY=685;
  if(cx-147>426)g.line([426,tagY,cx-147,tagY],P.purple,2,books);
  if(cx+147<1490)g.line([cx+147,tagY,1490,tagY],P.purple,2,books);
  g.glass([cx-113,tagY-41,226,82],P.purple,books*lit(1-removed));
  ink(g,'Books3',cx,tagY,37,P.white,books*lit(1-removed));
  brackets(g,[cx-129,tagY-57,258,114],books*(1-removed));
  g.line([1619,tagY+16,1649,tagY-16],P.coral,3,removed);
  g.line([1619,tagY-16,1649,tagY+16],P.coral,3,removed);
  term(g,'移除','Removed',1490,810,33,removed,'center',P.coral);
  bead(g,mix(426,1490,travel(b,'downstream','inherit')),lineY+80,on(b,'downstream'),P.gold);
};
