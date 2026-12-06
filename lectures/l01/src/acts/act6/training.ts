import {Clock,Stage,P,L,R,along,arrow,brace,clamp,dim,hit,math,mix,rail,spot,step,term,token,type} from './ink';
import type {Shot} from '../../timeline';

const lineNos=[728,730,731,732,735,739,742];
const code=[
  'for i in range(num_merges):',
  '    counts = defaultdict(int)',
  '    for index1, index2 in zip(indices, indices[1:]):',
  '        counts[(index1, index2)] += 1',
  '    pair = max(counts, key=counts.get)',
  '    new_index = 256 + i',
  '    indices = merge(indices, pair, new_index)',
];
type Cost={active:number;toy:number;corpus:number;merges:number;ops:number;ask:number;sweep:number;pair:number};
function cost(g:Stage,v:Cost){
  // Selected original lines, with their source line numbers and indentation.
  // The narrow marker moves in the margin, never over Python glyphs.
  const x=L,y=195,w=774,h=446;
  term(g,'作业一 · Assignment 1',L,120,42);
  g.paper([x,y,w,h]);
  type(g,'lecture_01.py',x+28,y+38,27,1,P.bg,'left');
  code.forEach((s,i)=>{
    const yy=297+i*43;
    type(g,String(lineNos[i]),x+59,yy,20,1,P.bg,'right');
    type(g,s,x+78,yy,21,1,P.bg,'left');
    if(v.active===i)g.line([x+15,yy-14,x+15,yy+14],P.orange,5);
  });
  g.text('Liang, CS336 2026',x+w-26,y+h-28,19,'source',{align:'right',color:P.bg});
  const l=1150,r=1658,top=237,bot=594;
  // The red area is N × M pair visits, not a measured wall-clock duration.
  const width=mix(75,r-l,v.corpus),height=mix(32,bot-top,v.merges);
  // Before scaling up, the same area holds the actual 18 bytes under the cursor.
  const bytes='the cat in the hat',toyArt=1-clamp(v.corpus*3);
  for(let i=0;i<bytes.length;i++){
    const xx=l+i%6*82, yy=top+43+Math.floor(i/6)*114;
    const selected=i===v.pair||i===v.pair+1;
    token(g,bytes[i]===' '?'␣':bytes[i],xx,yy,73,67,selected?P.gold:P.blue,39,(selected?1:.60)*toyArt);
    type(g,String(bytes.charCodeAt(i)),xx+36,yy+52,20,toyArt,P.lightCyan);
  }
  const grid=clamp((v.corpus-.34)/.66);
  g.line([l-12,bot+2,r+9,bot+2],P.axis,2,grid,true,true);
  g.line([l-7,bot+6,l-7,top-17],P.axis,2,grid,true,true);
  g.data([l,bot-height,width,height],P.coral,.90*grid);
  for(let i=1;i<8;i++)g.line([l+width*i/8,bot-height,l+width*i/8,bot],P.white,1,.42*grid);
  for(let i=1;i<6;i++)g.line([l,bot-i*height/6,l+width,bot-i*height/6],P.white,1,.42*v.merges);
  const sy=bot-(.1+.8*v.sweep)*height;
  g.line([l,sy,l+width,sy],P.gold,3,v.merges);
  math(g,'M = 50,000',l,173,37,v.merges,P.coral,'left');
  math(g,'N = 10 GB',r,648,39,v.corpus,P.lightCyan,'right');
  type(g,'the cat in the hat',L,721,36,v.toy,P.white,'left');
  math(g,'18 B',L+475,721,39,v.toy,P.lightCyan);
  term(g,'全量重扫 · Full Rescans',L,784,36,1-v.toy*.70,P.coral);
  g.tex('\\approx 5 \\times 10^{14}\\text{ ops}',1406,756,52,'formula',{color:P.gold,a:v.ops,align:'center'});
  g.tex('O(N \\times M)',767,724,44,'formula',{color:P.white,a:v.ops,align:'center'});
  math(g,'?',959,791,92,v.ask,P.gold);
}
export function bottleneck(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues;
  const scanning=f>=c.scan,large=f>=c.corpus;
  const progress=(from:number,period:number)=>((f-from)%period)/period;
  cost(g,{active:large?(progress(c.corpus,258)<.8?2:6):f>=c.rebuild?6:scanning?2:f>=c.merge?0:-1,
    toy:hit(b,'toy')*(1-hit(b,'corpus',36)),corpus:hit(b,'corpus',39),merges:hit(b,'merges',45),
    ops:hit(b,'ops',18),ask:hit(b,'ask',24),sweep:large?progress(c.corpus,1280):.05,
    pair:scanning?Math.floor((f-c.scan)/12)%17:-2});
  type(g,'train_bpe',R,120,31,hit(b,'assignment')*(1-hit(b,'merges')),P.lightCyan,'right');
}
const texts=['the','␣the','␣cat','␣hat'];
function docs(g:Stage,b:Clock){
  const lanes=hit(b,'cores',38),collapse=hit(b,'collapse',50),tuple=hit(b,'tuple',26),count=hit(b,'count');
  term(g,'词块去重 · Chunk Dedup',L,122,40,1,P.cyan);
  const rows=['␣the','␣cat','␣the','␣hat'];
  for(let i=0;i<4;i++){
    const y=255+i*106,a=spot(lanes),x=379;
    type(g,'CPU '+i,L,y,26,a,P.lightCyan,'left');
    rail(g,x,y+39,877,a);
    token(g,rows[i],x,y,190,69,rows[i]==='␣the'?P.cyan:P.purple,39,a);
    token(g,'␣the',x+222,y,190,69,P.cyan,39,a*(1-.80*collapse));
    const run=hit(b,'parallel',39);
    if(run>0&&run<1)g.dot(mix(x,877,run),y+39,5,P.gold,1);
    if(collapse){
      const pts:[number,number][]=[[804,y],[896+i*11,y],[955+i*11,443],[1026,443]];
      g.path(pts,P.cyan,1.8,.58*collapse,true);
      along(g,pts,collapse,P.cyan,Math.sin(Math.PI*collapse));
    }
  }
  token(g,'␣the',1038,443,263,100,P.cyan,57,spot(collapse));
  math(g,'× 10,482,910',1497,443,43,count,P.gold);
  brace(g,1038,1658,551,15,P.cyan,spot(collapse));
  type(g,'(32, 116, 104, 101)',1351,637,38,tuple,P.lightCyan);
  type(g,'word → count',L,747,34,collapse,P.lightCyan,'left');
}
function heap(g:Stage,b:Clock){
  const index=hit(b,'index',32),linked=hit(b,'contains',42),delta=hit(b,'update',35),fast=hit(b,'rust',32);
  term(g,'倒排最大堆 · Heap & Index',L,121,41,1,P.gold);
  const rootX=548,rootY=276,leafY=460;
  for(const [i,cx] of [365,738].entries()){
    g.line([rootX+(i?44:-44),rootY+45,cx,leafY-42],P.gold,2.5,1,false,true);
    token(g,i?'(␣,t)':'(h,e)',cx-92,leafY,184,77,P.purple,34,spot(1-linked));
  }
  token(g,'(t,h)',rootX-105,rootY,210,83,P.gold,48);
  term(g,'max',rootX,189,30,1,P.gold,'center');
  const colX=1144,ys=[291,403,515,627],w=310;
  texts.forEach((v,i)=>{
    const affected=i<2,focus=affected?1:1-.84*linked,y=ys[i];
    const before=[...v].join('│'),after=i===0?'th│e':'␣│th│e';
    const merged=affected&&delta>=.5;
    token(g,merged?after:before,colX,y,w,66,affected?P.cyan:P.purple,35,focus);
    if(affected){
      g.line([colX+63,y+45,colX+w-63,y+45],P.gold,3,linked);
    }
  });
  // The inverted-list bus uses the open space above/beside the rows.
  const bus=1013,roof=191;
  const path:[number,number][]=[[rootX+106,rootY],[861,rootY],[861,roof],[bus,roof],[bus,ys[1]]];
  g.path(path,P.gold,2.6,index,true);
  for(const y of ys.slice(0,2))arrow(g,bus,y,colX-15,P.gold,linked);
  g.path([[1481,ys[0]-27],[1496,ys[0]-27],[1496,ys[1]+27],[1481,ys[1]+27]],P.gold,2.2,linked,true);
  type(g,'2',1547,(ys[0]+ys[1])/2,43,linked,P.gold);
  if(index&&linked<1)along(g,path,index,P.gold,1-linked);
  type(g,'− (h,e)',L,615,33,delta,P.coral,'left');
  type(g,'+ (th,e)',575,615,33,delta,P.green,'left');
  if(!fast){
    const a=1-hit(b,'rust',16);
    term(g,'局部更新 · Neighbors',L,763,34,delta*a,P.green);
  }else{
    const y=753,len=810,begin=516;
    term(g,'Python',L,y,36,fast,P.coral);term(g,'Rust / C++',L,y+66,34,fast,P.green);
    g.data([begin,y-15,len,29],P.coral,.9*fast);
    const seconds=step(b.frame,b.row.cues.drop,b.row.cues.seconds-b.row.cues.drop);
    g.data([begin,y+51,mix(len,len/1000,seconds),29],P.green,.96*fast);
    term(g,'提速目标 · Target',1494,735,26,seconds,P.gold,'center');
    math(g,'1000×',1494,795,59,seconds,P.gold);
  }
}
export function fastBpe(g:Stage,b:Clock,prev:Shot){
  const f=b.frame,h=b.row.cues.heap;
  if(f<26){bottleneck(g,new Clock(prev,prev.frames-1));dim(g,1-.82*step(f,0,26));return;}
  if(f<h){docs(g,b);dim(g,1-.80*step(f,h-18,18));}
  else {heap(g,b);dim(g,.32+.68*step(f,h,24));}
}
