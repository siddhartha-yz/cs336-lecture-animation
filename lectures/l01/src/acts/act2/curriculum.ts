import {Stage, Clock, P, beat, mix, ease, spot, label, code, wire, tick, trace,
        sample, colors} from './marks';

export function noScaffolding(g: Stage, b: Clock) {
  const zero=beat(b,'zero'),work=beat(b,'assignment'),tests=beat(b,'tests'),adapter=beat(b,'adapter'),
        local=beat(b,'local',110),race=beat(b,'race'),budget=beat(b,'h100'),tutor=beat(b,'agents');
  const L=236, R=1034, five=beat(b,'fiveAssignments',30);
  label(g,'零脚手架 · Zero Scaffolding',L,133,44,1,P.cyan,'left');
  g.glass([L,218,674,238],P.cyan);
  const form=1-ease(tests/.46), contract=ease((tests-.54)/.46);
  code(g,'def rmsnorm(x, weight, eps):',L+30,280,32,form);
  code(g,'    # TODO: ___',L+30,361,34,form);
  trace(g,[[L+96,397],[L+363,322]],zero,P.coral,form,7);
  trace(g,[[L+104,323],[L+358,398]],zero,P.coral,form,7);
  code(g,'y = run_rmsnorm(d, eps, w, x)',L+28,278,30,contract);
  code(g,'torch.testing.assert_close(',L+28,344,30,contract);
  code(g,'    y, expected)',L+28,390,30,contract);

  // The adapter fans out to the three contracts; only a completed check lights its gate.
  const centers=[L+98,L+337,L+577], railY=534;
  wire(g,[[centers[1],456],[centers[1],railY]],P.cyan,spot(adapter),3);
  wire(g,[[centers[0],railY],[centers[2],railY]],P.cyan,spot(adapter),3);
  label(g,'adapter',L+375,493,26,adapter,P.cyan,'left');
  ['test_bpe','test_rmsnorm','test_attn'].forEach((s,i)=>{
    const x=centers[i], lit=ease(local*3.2-i);
    wire(g,[[x,railY],[x,580]],P.cyan,spot(adapter),3);
    g.glass([x-101,581,202,74],lit?P.green:P.cyan,spot(tests));
    code(g,s,x,618,23,spot(tests),P.white,'center');
    tick(g,x,686,P.green,lit,12);
  });
  label(g,'单元测试 · Unit Tests',L,754,33,tests,P.green,'left');

  const review=work*(1-ease(race/.46));
  label(g,'CS336',R+50,171,30,review,P.cyan,'left');
  label(g,'CS224N',R+344,171,30,review,P.lightCyan,'left');
  label(g,'A1',R+84,244,42,review);
  {
    label(g,'≈',R+240,244,47,review,P.gold);
    for(let i=0;i<5;i++){
      const shown=review*ease(five*1.8-i*.17);
      g.data([R+333+i*52,217,43,49],P.lightCyan,shown);
      label(g,String(i+1),R+354+i*52,241,27,shown,P.bg);
    }
  }
  const chart=spot(race), x=R+50,y=570,w=555;
  label(g,'H100 · Leaderboard',R+48,157,43,ease((race-.54)/.46),P.gold,'left');
  label(g,'困惑度 · Perplexity',x,323,27,chart,P.white,'left');
  wire(g,[[x,370],[x,y],[x+w,y]],P.axis,.9,2.4);
  for(let i=1;i<=6;i++)g.line([x+w*i/6,y,x+w*i/6,y+10],P.axis,2,.85,false,true);
  label(g,'0',x,y+35,24,chart);
  label(g,'90 min',x+w,y+35,32,budget,P.gold,'right');
  const p=beat(b,'race',170),curve=sample(58,t=>[x+10+t*(w-19),y-24-153*Math.exp(-3.5*t)-6*Math.max(0,Math.sin(17*t))*(1-t)]);
  trace(g,curve,p,P.gold,race,5,7);
  g.glass([R+31,672,592,103],P.cyan,tutor);
  code(g,'agents.md',R+63,723,32,tutor);
  g.line([R+313,695,R+313,751],P.coral,4,tutor,false,true);
  code(g,'return solution',R+337,724,22,tutor);
  g.line([R+334,739,R+559,706],P.coral,3,tutor,false,true);
}

// The five columns have real contents, not numbered icons: layers, a chip, a law,
// a text stream, and a preferred branch. Same bench pose at the Basics cut.
const names=['Basics','Systems','Scaling Laws','Data','Alignment'];
export const pillarsX=[382,668,954,1240,1526];
function interior(g: Stage, i: number, x: number, y: number, a: number) {
  const c=colors[i];
  if(i===0){
    for(let k=0;k<4;k++)g.data([x-60,y+18+k*31,120,13],c,a);
  }else if(i===1){
    g.rect([x-39,y+26,78,79],c,3,a,true);
    for(let j=0;j<4;j++)for(const side of [-1,1])
      g.line([x+side*39,y+36+19*j,x+side*60,y+36+19*j],c,3,a,false,true);
    for(let j=0;j<4;j++)g.data([x-25+(j%2)*27,y+39+Math.floor(j/2)*28,22,21],c,a);
  }else if(i===2){
    wire(g,[[x-66,y+18],[x-66,y+115],[x+67,y+115]],c,a,2);
    wire(g,sample(21,t=>[x-53+t*111,y+98-72*Math.exp(-3*t)]),c,a,4);
  }else if(i===3){
    ['the cat','in the','hat'].forEach((s,j)=>code(g,s,x-59,y+29+37*j,23,a));
  }else{
    wire(g,[[x-58,y+66],[x-16,y+66],[x+32,y+29],[x+56,y+29]],c,a,3);
    wire(g,[[x-16,y+66],[x+32,y+100],[x+56,y+100]],c,a*.45,3);
    tick(g,x+64,y+28,c,a,8);
  }
}

export function portico(g: Stage, heights: number[], accents: number[], beam: number, full: number, a=1, cards=1, days=1) {
  const bottom=675, top=279;
  for(let i=0;i<5;i++){
    const x=pillarsX[i], t=heights[i], h=(bottom-top)*t,alpha=a*accents[i];
    if(h>1){
      g.glass([x-106,bottom-h,212,h],colors[i],alpha);
      g.data([x-112,bottom-h,224,13],colors[i],alpha);
      g.data([x-115,bottom-6,230,11],colors[i],alpha);
      if(t>.82)interior(g,i,x,427,alpha*ease((t-.82)/.18));
    }
    label(g,names[i],x,739,34,alpha);
  }
  const from=256,to=1652;
  if(beam>0){
    g.data([from,250,(to-from)*beam,20],P.gold,a);
    label(g,'Common Crawl',724,184,44,a*beam,P.gold);
    label(g,'+  32 × H100',1012,184,44,a*cards,P.gold);
    label(g,'·  14 Days',1263,184,44,a*days,P.gold);
  }
  if(full>0)label(g,'端到端 · Full Pipeline',954,815,30,a*full,P.lightCyan);
}

export function fivePillars(g: Stage,b: Clock) {
  const keys=['basics','systems','scaling','data','alignment'], revisit=['pipeline','silicon','budgets','filter','align'];
  const open=beat(b,'five',43), end=beat(b,'deepDive',48);
  const heights=keys.map((_,i)=>.12+.88*ease(open*1.8-i*.17));
  const accents=keys.map((key,i)=>{
    const first=beat(b,key,12), naming=beat(b,'basics',13)*(1-beat(b,'budget',24));
    const flash=first*(i===4?1:1-beat(b,keys[i+1],16));
    const later=beat(b,revisit[0],20), highlight=beat(b,revisit[i],18)*(i===4?1:1-beat(b,revisit[i+1],18));
    return mix(mix(mix(1,spot(flash),naming),spot(highlight),later),i<2?1:.18,end);
  });
  g.camera(mix(1.09,1,open),0,0,[954,490]);
  portico(g,heights,accents,beat(b,'budget',47),beat(b,'pipeline')*(1-end),1,beat(b,'cards'),beat(b,'days'));
  label(g,'五大支柱 · Five Pillars',954,146,47,1-beat(b,'budget',18));
}

export function pillarsLanding(g: Stage,u: number) {
  // Let the four neighbouring columns fall away, then enter the layer stack
  // inside Basics. Its blue casing becomes the casing of the Transformer.
  const others=1-ease(u/.38), travel=ease((u-.18)/.82);
  portico(g,[1,1,1,1,1],[0,1,.18,.18,.18],1,0,others);
  const left=mix(276,1304,travel), top=mix(279,348,travel);
  const w=mix(212,307,travel),h=mix(396,160,travel),cx=left+w/2;
  g.glass([left,top,w,h],P.cyan);
  g.data([left-6,top,w+12,13],P.cyan,1-travel);
  g.data([left-9,top+h-6,w+18,11],P.cyan,1-travel);
  for(let k=0;k<4;k++)g.data([cx-60,top+h*.42+k*31,120,13],P.cyan,1-ease(travel/.72));
  label(g,'Basics',cx,top+h+64,34,1-ease(travel/.38));
  label(g,'Transformer',cx,top+h/2,42,ease((travel-.76)/.24));
}
