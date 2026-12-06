import {Clock, Stage, P, mix, headings, type, source, ruleLines, travel} from './drawing';

export function enron(g: Stage,b: Clock) {
  headings(g,b,[
    ['inspect','FLAN 改造安然邮件作任务','FLAN Wraps Enron Emails'],
    ['suffix','提示词突兀挂在正文末尾','Awkward Suffix Instruction'],
    ['legacy','继承了传统基准生硬壳子','Inherits Legacy Scaffolding'],
  ]);
  g.glass([248,221,784,535],P.blue,.84);
  type(g,'Enron',291,285,53,1,'left');
  type(g,'Email body',988,284,27,mix(.55,1,b.fade('example')),'right');
  g.line([291,343,mix(602,989,travel(b,'inspect','tasks')),343],P.lightCyan,1.5,.8);
  // Show the extent of the archived body without inventing words for Richter.
  const opened=travel(b,'inspect','email');
  [602,648,491,563,329].forEach((w,i)=>{
    g.line([296,390+31*i,296+w*mix(.64,1,opened),390+31*i],P.lightCyan,4,mix(.46,.82,opened));
  });
  type(g,'Brad Richter',296,568,30,b.fade('brad'),'left');
  const suffix=b.fade('suffix'), write=b.fade('write');
  g.glass([271,626,738,102],P.gold,suffix);
  type(g,'Write a subject line for this email',640,677,33,write);
  // The appended task and the archived label are separate fields of the pair.
  g.path([[1061,678],[1123,678],[1123,487],[1196,487]],P.gold,2.5,b.fade('subject'));
  g.line([1156,487,1196,487],P.gold,2.5,b.fade('subject'),true);
  g.glass([1221,346,456,287],P.green,mix(.27,.88,b.fade('subject')));
  type(g,'Archived subject',1449,414,32);
  type(g,'Ronald Chisholm LOI',1449,515,35,b.fade('target'));
  g.path([[271,779],[271,803],[1009,803],[1009,779]],P.gold,2,b.fade('legacy'));
  source(g,'Wei et al., 2021 · FLAN');
}

export function highlights(g: Stage,b: Clock) {
  headings(g,b,[
    ['news','旧摘要简短且常带幻觉','Short & Hallucinated Summaries'],
    ['scale','早期误以为后训练须海量','Early Bet on Massive Scale'],
    ['later','强基座更重视少量高质量样本','Quality Beats Raw Volume'],
  ]);
  g.glass([243,255,622,482],P.blue,.78);
  type(g,'FLAN news',281,317,41,1,'left');
  type(g,'XSum / CNN-DM',281,377,27,b.fade('corpus'),'left');
  ruleLines(g,283,429,[461,514,427],25,P.lightCyan,.85,3);
  g.line([282,523,822,523],P.axis,2);
  type(g,'Highlights',281,575,30,b.fade('highlights'),'left');
  const bullets=b.fade('terse'), bad=b.fade('hallucinate');
  [201,154].forEach((len,i)=>{
    const y=633+44*i;
    g.dot(289,y,4,P.white,bullets);
    g.line([315,y,315+len,y],P.green,4,bullets);
    const a=i?b.fade('absent'):bad;
    g.dot(342+len,y,6,P.coral,a);
  });
  type(g,'Absent from source',565,675,23,b.fade('absent'),'left');
  const ox=1026,oy=689;
  g.line([ox,oy,1649,oy],P.white,2,1,true,true);
  g.line([ox,oy,ox,244],P.white,2,1,true,true);
  type(g,'Quality',ox,200,29);
  type(g,'Quantity',1594,739,29);
  g.line([ox+308,264,ox+308,oy-16],P.axis,1,.7,false,false,true);
  g.line([ox+15,465,1628,465],P.axis,1,.7,false,false,true);
  const scale=b.fade('scale'), move=travel(b,'later','quality');
  type(g,'Huge noisy scale',1478,636,27,b.fade('volume'));
  type(g,'Fewer, natural pairs',1239,301,27,b.fade('fewer'));
  const start=[1550,581], elbow=[1410,581], end=[1155,365];
  const first=Math.min(1,move*3), last=Math.max(0,(move-1/3)*1.5);
  const x=mix(mix(start[0],elbow[0],first),end[0],last);
  const y=mix(elbow[1],end[1],last);
  g.path([[start[0],start[1]],[mix(start[0],elbow[0],first),elbow[1]],[x,y]],P.gold,3,b.fade('later'));
  g.dot(start[0],start[1],8,P.coral,scale);
  g.dot(x,y,9,P.gold,b.fade('later'));
  type(g,'Strong pretrained base',1325,810,30,b.fade('quality'));
}
