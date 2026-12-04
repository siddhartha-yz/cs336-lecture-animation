import {Clock,Stage,P,label,mix,on,port,ring,sheet} from './ink';

export function humanEvalSteps(g:Stage,b:Clock){
  const raw=on(b,'accuracy',90),filtered=on(b,'filteredScore',84),gain=on(b,'gain',65);
  const bottom=665,scale=16;
  label(g,'Phi-1   /   1.3B',255,160,40,P.white,1,'formula','left');
  label(g,'HumanEval accuracy',400,244,30,P.gloss,1,'sample','left');
  g.line([304,221,304,bottom],P.axis,2,1,false,true);
  g.line([304,bottom,953,bottom],P.gloss,3);
  for(const value of [0,5,10,15,20]){
    const y=bottom-scale*value;
    g.line([297,y,949,y],P.axis,1,.6,false,false,true);
    label(g,value+'%',274,y,23,P.gloss,1,'number','right');
  }
  const bars=[{x:470,name:'Raw Python',n:12.19,p:raw,c:P.blue},
              {x:759,name:'Educational',n:17.68,p:filtered,c:P.gold}];
  for(const {x,name,n,p,c} of bars){
    const h=mix(1,n*scale,p);
    g.data([x-70,bottom-h,140,h],c);
    label(g,n+'%',x,bottom-h-31,34,c,p,'number');
    label(g,name,x,bottom+42,29);
  }
  // Same step ruler, a separate dimension from the accuracy axis.
  label(g,'Training steps',1127,218,31,P.gloss,1,'sample','left');
  const rows=[{y:350,steps:96,p:on(b,'rawSteps',78),c:P.blue,
      title:'原始代码 · Raw: 96K Steps'},
    {y:559,steps:36,p:on(b,'filteredSteps',78),c:P.gold,
      title:'精选子集 · Filtered: 36K Steps'}];
  for(const {y,steps,p,c,title} of rows){
    label(g,title,1127,y-45,31,P.white,1,'anchor','left');
    g.rect([1128,y,517,40],P.axis,2,1,true);
    g.data([1132,y+5,mix(2,509*steps/96,p),30],c);
  }
  g.path([[1658,350],[1681,350],[1681,722],[1430,722]],P.green,2,gain,true);
  const hi=bottom-scale*17.68,lo=bottom-scale*12.19;
  g.path([[916,hi],[935,hi],[935,lo],[916,lo]],P.green,3,gain);
  label(g,'正确率提升 · +5.49 Pts in <40% of the Steps',960,764,39,P.green,gain);
}

export function oneCutoff(g:Stage,b:Clock){
  const score=on(b,'score'),cut=on(b,'threshold',86),pool=on(b,'finite'),budget=on(b,'budgets',74);
  label(g,'固定 0.9 阈值 · Fixed 0.9 Cutoff',1316,177,35,P.coral,mix(.68,1,cut));
  const left=258,width=1390,y=366,x=left+width*.9;
  g.rect([left,y-10,width,20],P.axis,2,1,true);
  g.data([left+2,y-8,width*.9-4,16],P.blue,mix(.68,1,score));
  g.data([x,y-8,width*.1-2,16],P.green);
  for(let i=0;i<=10;i++){
    const tick=left+width*i/10;
    g.line([tick,y+12,tick,y+27],P.gloss,2);
    if(i===0||i===5||i===9||i===10)label(g,(i/10).toFixed(1),tick,y+59,27,P.gloss);
  }
  label(g,'Classifier score',left,285,33,P.lightCyan,1,'sample','left');
  // Scissors pivot above the 0.9 graduation; handles stay away from the label.
  const pivot=268,jaw=mix(33,8,cut);
  for(const sign of [-1,1]){
    ring(g,x+sign*33,pivot-52,15,P.coral,1,4);
    g.line([x+sign*25,pivot-39,x,pivot],P.coral,5);
    g.line([x,pivot,x-sign*jaw,y-16],P.coral,4);
  }
  port(g,x,pivot,P.white);
  for(let i=0;i<3;i++)sheet(g,263+i*14,547-i*11,110,129,P.blue,mix(.60,1,pool));
  label(g,'有限网页池 · Finite Pool, Varying Horizons',542,723,31);
  g.path([[410,602],[536,602],[536,530],[641,530]],P.lightCyan,2,.72);
  g.path([[536,602],[536,645],[641,645]],P.lightCyan,2,.72);
  for(const [i,name] of ['Short token horizon','Massive long horizon'].entries()){
    const cy=530+115*i,w=i?619:175,c=i?P.purple:P.gold;
    label(g,name,659,cy-38,29,c,1,'sample','left');
    g.rect([658,cy,641,30],P.axis,2,1,true);
    g.data([661,cy+4,mix(14,w,budget),22],c);
  }
  label(g,'为何长短程的最佳门槛不同？ · Why Does the Optimal Cutoff Shift with Training Length?',
    960,772,33,P.gold,on(b,'why',48),'question');
  // The shared question renderer owns the 180-frame timer. All mechanisms
  // above settle on speech cues and retain the exact final pose during hold.
}
