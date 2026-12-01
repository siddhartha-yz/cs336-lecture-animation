import {Clock,Stage,ease,mix} from '../stage';
import {PALETTE as P} from '../theme/palette';
import {alphabet,countPairs,rawText,rounds,rules,type Token} from '../data/bpe';
import {L,R,id,label,letter,move} from './bench';

const pitch=(R-L)/rawText.length,topY=190,workY=372,cellH=73;
const cx=(i:number)=>L+(i+.5)*pitch;
const raw=rounds[0],pairs=[...countPairs(raw).keys()];
export const symbolInk=(s:string)=>s==='Z'?P.gold:s==='Y'?P.purple:s==='X'?P.green:P.lightCyan;
const sym=(g:Stage,s:string,x:number,y:number,size:number,a=1,c:string=P.white)=>letter(g,s,x,y,size,a,c);
function ruler(g:Stage){
  label(g,'原序列',L,112,1,P.white,'left',31);
  g.line([L,topY+37,R,topY+37],P.axis,2,1,false,true);
  raw.forEach(({symbol},i)=>{
    const x=L+i*pitch;
    g.line([x,topY+21,x,topY+48],P.axis,2,1,false,true);
    sym(g,symbol,cx(i),topY-4,47);
  });
  g.line([R,topY+21,R,topY+48],P.axis,2,1,false,true);
}
function bracket(g:Stage,x:number,w:number,top:number,c:string,a:number){
  g.path([[x+12,top-8],[x-3,top-8],[x-3,top+cellH+8],[x+12,top+cellH+8]],c,3.8,a,true);
  g.path([[x+w-12,top-8],[x+w+3,top-8],[x+w+3,top+cellH+8],[x+w-12,top+cellH+8]],c,3.8,a,true);
}
function cell(g:Stage,s:string,x:number,y:number,w:number,a=1,opacity=1){
  g.glass([x+4,y,w-8,cellH],symbolInk(s),a*opacity);
  sym(g,s,x+w/2,y+cellH/2,47,a*opacity);
}
function rowOfCells(g:Stage,tokens:Token[],a=1){
  tokens.forEach(({symbol},i)=>cell(g,symbol,L+i*pitch,workY,pitch,a));
}
// Collapse each disjoint match to ONE slot. Its source interval continues to
// identify the same letters in the stationary top ruler during the entire move.
function tape(g:Stage,stage:number,p:number){
  const from=rounds[stage],to=rounds[stage+1];
  if(p===0||p===1){rowOfCells(g,p===0?from:to);return;}
  for(const [j,dst] of to.entries()){
    const members=from.map((s,i)=>({s,i})).filter(({s})=>s.lo>=dst.lo&&s.hi<=dst.hi);
    const x=L+mix(members[0].i,j,p)*pitch;
    if(members.length===1){cell(g,dst.symbol,x,workY,pitch);continue;}
    const w=mix(2,1,p)*pitch;
    const ink=symbolInk(dst.symbol);
    // Glyphs dissolve before the box changes shape; none are scaled with it.
    g.glass([x+4,workY,w-8,cellH],ink,.44+.56*p);
    const old=1-move(p,.23),fresh=move(p-.25,.28);
    members.forEach(({s},i)=>sym(g,s.symbol,x+(i+.5)*w/2,workY+cellH/2,42,old));
    sym(g,dst.symbol,x+w/2,workY+cellH/2,47,fresh);
  }
}
function matchPositions(stage:number){
  const from=rounds[stage],to=rounds[stage+1],name=rules[stage].name;
  return to.filter(v=>v.symbol===name).map(v=>from.findIndex(s=>s.lo===v.lo));
}
function matched(g:Stage,stage:number,a:number){
  if(!a)return;
  const ink=symbolInk(rules[stage].name);
  for(const j of matchPositions(stage)){
    bracket(g,L+j*pitch,2*pitch,workY,ink,a);
    const lo=rounds[stage][j].lo,hi=rounds[stage][j+1].hi;
    g.line([L+lo*pitch+5,topY+58,L+hi*pitch-5,topY+58],ink,4,a,false,true);
  }
}
function tally(g:Stage,steps:number,hot:string|undefined,win:number,a:number){
  label(g,'相邻对',L,541,a);
  const counts=countPairs(raw,steps);
  const start=L+22,step=133,base=757;
  for(const [i,pair] of pairs.entries()){
    const x=start+i*step,n=counts.get(pair)??0,selected=pair===rules[0].left+rules[0].right;
    const strength=win&& !selected?.24:1;
    const c=win&&selected?P.gold:P.cyan;
    g.line([x,base,x+83,base],P.axis,2,a,false,true);
    if(n)g.data([x+6,base-n*35,71,n*35],c,a*strength);
    id(g,n,x+41,base-n*35-25,33,a*(n?strength:.36));
    sym(g,pair,x+41,base+42,32,a*(hot===pair||!hot?1:.63),hot===pair?P.gold:P.white);
  }
}
function vocabulary(g:Stage,b:Clock,a:number){
  const c=b.row.cues,f=b.frame;
  label(g,'词表',1169,541,a);
  alphabet.forEach((s,i)=>{
    const x=1169+i*114;
    g.glass([x,740,94,57],P.lightCyan,a*.78);sym(g,s,x+47,768,33,a);
  });
  const mint=move(f-c.mint,22),store=move(f-c.store,29);
  if(!mint)return;
  const srcX=L+(matchPositions(0)[1]+1)*pitch-49;
  const x=mix(srcX,1255,store),y=mix(499,659,store);
  g.glass([x,y-34,98,67],P.gold,a*mint);sym(g,rules[0].name,x+49,y,43,a*mint);
  if(store>.06){
    sym(g,'= aa',1462,659,39,a*store);
    g.line([1169,706,1610,706],P.axis,2,a*store,false,true);
  }
}
const tail=(b:Clock,n:number)=>move(b.frame-(b.row.frames-1-n),n);
export function bpeIdea(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues,exit=tail(b,41);
  ruler(g);
  const lastCaptionEnd=b.row.captions.at(-1)![1];
  if(f<=lastCaptionEnd){
    tape(g,0,move(f-c.replace,c.land-c.replace));
  }else{
    // Keep the ruler. Swap tapes in the breath *after* the replacement line,
    // so the next shot starts with eleven cells and never plays a merge backward.
    const swap=(f-lastCaptionEnd)/(b.row.frames-1-lastCaptionEnd);
    rowOfCells(g,swap<.5?rounds[1]:raw,ease(Math.abs(2*swap-1)));
  }
  const a=1-exit;
  const pair=move(f-c.answer,28)*(1-move(f-c.plain,24));
  label(g,'BPE',L,310,a*move(f-c.bpe,16),P.lightCyan,'left',39);
  if(pair)bracket(g,L,2*pitch,workY,P.gold,pair);
  const measure=move(f-c.plain,30)*(1-move(f-c.scan,18));
  g.path([[L+4,459],[L+4,474],[R-4,474],[R-4,459]],P.white,2,measure,true);
  id(g,'L = '+raw.length,R-75,310,36,measure*move(f-c.long,24),P.lightCyan);

  // Hold on a discrete window, register one observation, then slide to the next.
  const units=Math.min(raw.length-1,Math.max(0,(f-c.scan)/(c.most-c.scan)*(raw.length-1)));
  const window=Math.floor(units),within=units-window;
  const steps=Math.min(raw.length-1,window+Number(within>=.37));
  const scanA=move(f-c.scan,7)*(1-move(f-c.most,14));
  const cursor=Math.min(raw.length-2,window+move(within-.62,.38));
  if(scanA)bracket(g,L+cursor*pitch,2*pitch,workY,P.gold,scanA);
  const win=move(f-c.most,15),select=win*(1-move(f-c.replace,25));
  matched(g,0,select);
  tally(g,steps,steps&&steps<raw.length-1?raw[steps-1].symbol+raw[steps].symbol:undefined,win,a);
  const send=move(f-c.replace,33);
  if(send>0&&send<1){
    for(const [j,token] of rounds[1].entries())if(token.symbol==='Z'){
      const target=cx(j),xx=mix(1304,target,send),yy=mix(621,workY+cellH+7,send);
      g.dot(xx,yy,7,P.gold,1,true);
    }
  }
  vocabulary(g,b,a);
}
function traceScales(g:Stage,n:number,v:number,lit:number,a:number){
  const ink=[P.lightCyan,P.gold];
  [n,v].forEach((value,row)=>{
    const y=635+row*130,x=1113,c=ink[row],spacing=38;
    label(g,row?'词表大小':'序列长度',x,y-36,a,P.white,'left',28);
    id(g,row?'V = '+value:'L = '+value,R-70,y-36,38,a,c);
    for(let j=0;j<value;j++)g.data([x+j*spacing,y,spacing-4,25],c,a*(row===1?.76+.24*lit:.88));
  });
}
function ledger(g:Stage,known:number,committed:number,a:number){
  label(g,'合并表',L,536,a);
  for(const [i,r] of rules.entries()){
    const y=602+82*i, ink=symbolInk(r.name);
    if(i<known){
      const x=284;
      if(i<committed)g.glass([x,y-28,84,55],ink,a);
      else g.rect([x,y-28,84,55],ink,2,a,true,true);
      sym(g,r.name,x+42,y,37,a);
      sym(g,'=',431,y,37,a,ink);
      sym(g,r.left,514,y,37,a);sym(g,r.right,581,y,37,a);
      g.path([[480,y+20],[480,y+31],[614,y+31],[614,y+20]],ink,2,a,true);
    }else{
      // Unminted slots have no name or pair yet.
      g.line([284,y+26,618,y+26],P.axis,1.5,a*.49,false,true,true);
    }
  }
}
export function bpeTrace(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues;
  ruler(g);
  const a=move(f,26);
  let stage=0,p=0,known=0,focus=0;
  if(f>=c.first){
    stage=f>=c.third?2:f>=c.second?1:0;
    const launch=[c.first,c.second,c.third][stage],stamp=[c.z,c.y,c.x][stage],
      begin=[c.shrinkZ,c.shrinkY,c.shrinkX][stage],end=[c.nine,c.seven,c.lastFive][stage];
    p=move(f-begin,2*(end-begin));known=stage+Number(f>=stamp);
    focus=move(f-launch,18)*(1-move(f-begin+8,8));
  }
  const completed=stage+Number(p>=.5);
  tape(g,stage,p);matched(g,stage,focus);
  label(g,'BPE',L,310,a,P.lightCyan,'left',39);
  ledger(g,known,completed,a);
  const pulse=Math.max(...[c.five,c.six,c.lastSeven].map(v=>1-move(Math.abs(f-v),28)));
  const learned=g.bilingual?[c.five,c.six,c.lastSeven].filter(t=>f>=t).length:completed;
  traceScales(g,rounds[completed].length,alphabet.length+learned,pulse,a);
}
