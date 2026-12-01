import {Clock,Stage,mix} from '../stage';
import {PALETTE as P} from '../theme/palette';
import {atoms,byteId,expandId,newText,rules,type Token} from '../data/bpe';
import {conflict,idsOf,rankedPasses,utf8Hex} from '../data/encoding';
import {L,id,label,letter,move} from './bench';
import {symbolInk} from './merge-bench';

const short=rankedPasses(conflict)[0], passes=rankedPasses(newText);
const sequence=idsOf(passes.at(-1)!.after);
const ruleColors=[P.gold,P.purple,P.green] as const;
const rowY=(i:number)=>322+i*155;
function rulesDesk(g:Stage,reveal:number,active:number[],dep:number,travel:number){
  label(g,'合并表',1112,153,1,P.white,'left',39);
  label(g,'新 ID',1195,235,1,P.white,'center',28);
  label(g,'相邻对',1440,235,1,P.white,'center',28);
  g.line([1094,199,1094,742],P.axis,1.6,1,true,true);
  for(const [i,r] of rules.entries()){
    const on=.18+.82*move(reveal-i*.23,.54),a=on*(active.length&&!active.includes(i)?.20:1);
    const y=rowY(i),ink=ruleColors[i];
    g.glass([1112,y-43,485,86],ink,a);
    id(g,r.id,1195,y,48,a);
    g.line([1271,y-29,1271,y+29],P.white,1.4,a*.7);
    letter(g,byteId(r.left)+' · '+byteId(r.right),1436,y,39,a);
  }
  // The dependency lives outside the table, not across either pair or label.
  if(dep){
    const x=1651,y=rowY(0),z=rowY(2);
    g.path([[1607,y],[x,y],[x,z],[1607,z]],P.gold,3,dep,true);
    g.line([1635,z,1607,z],P.gold,3,dep,true);
    const d=travel*(2*(x-1607)+z-y),w=x-1607;
    g.dot(d<w?1607+d:d<w+z-y?x:x-(d-w-z+y),d<w?y:d<w+z-y?y+d-w:z,5,P.gold,dep);
  }
}

function pairBrace(g:Stage,left:number,right:number,y:number,side:number,ink:string,a:number){
  g.path([[left,y],[left,y+side*17],[right,y+side*17],[right,y]],ink,3.5,a,true);
}
function fork(g:Stage,vis:number,pairs:number,q:number,answer:number){
  const x=L+62,step=153,cy=367,ts=atoms(conflict);
  label(g,'输入',L,153,vis,P.white,'left',39);
  letter(g,conflict,479,154,49,vis,P.lightCyan);
  ts.forEach((t,i)=>{
    const xx=x+i*step;
    g.glass([xx,cy-55,step-9,110],P.cyan,vis);
    letter(g,t.symbol,xx+(step-9)/2,cy-22,46,vis);
    id(g,byteId(t.symbol),xx+(step-9)/2,cy+27,30,vis);
  });
  pairBrace(g,x+3,x+2*step-12,cy-68,-1,P.gold,pairs);
  pairBrace(g,x+step+3,x+3*step-12,cy+68,1,P.purple,pairs*(1-.82*answer));
  if(q)g.text('?',x+step*1.5,655,132,'formula',{color:P.gold,font:'math',a:q});
  if(answer){
    g.line([x+step,cy+108,x+step,582],P.gold,3,answer,true,true);
    short.after.forEach((t,i)=>{
      const xx=x+i*200;
      g.glass([xx,604,187,93],symbolInk(t.symbol),answer);
      id(g,byteId(t.symbol),xx+94,650,48,answer);
    });
  }
}
export function encodeQuestion(g:Stage,b:Clock){
  const c=b.row.cues,f=b.frame;
  const show=b.intro(.25);
  if(!show)return;
  // Open on the learned table; the overlapping alternatives arrive with the
  // spoken question. Both brackets share the middle a without obscuring it.
  rulesDesk(g,move(f-c.table,Math.max(25,c.order-c.table+50)),[],0,0);
  fork(g,.18+.82*move(f-c.input,20),move(f-c.both,13),move(f-c.ask,16),0);
  if(f>=c.both){
    const a=move(f-c.both,13);
    for(const i of [0,1])g.line([1082,rowY(i)-39,1082,rowY(i)+39],ruleColors[i],5,a);
  }
  if(show<1)for(const m of g.items)m.a*=show;
}
function traceTape(g:Stage,ts:Token[],i:number,on:number,chosen?:number){
  const x=L+30,pitch=132,y=278+i*143;
  for(const [j,t] of ts.entries()){
    const xx=x+j*pitch,col=symbolInk(t.symbol);
    g.glass([xx,y-36,pitch-10,72],col,on);
    id(g,byteId(t.symbol),xx+(pitch-10)/2,y,43,on);
  }
  if(chosen!==undefined){
    const rule=rules[chosen],j=ts.findIndex((t,k)=>t.symbol===rule.left&&ts[k+1]?.symbol===rule.right);
    if(j>=0)pairBrace(g,x+j*pitch+3,x+(j+2)*pitch-13,y+46,1,ruleColors[chosen],on);
  }
}
export function encodeRank(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues;
  if(f<c.order){rankStart(g);return;}
  const early=f<c.again+16;
  const dep=move(f-c.depends,22),answer=move(f-c.firstId,18);
  if(early){
    const choice=move(f-c.order,24),alpha=1-move(f-c.again,16);
    rulesDesk(g,1,f<c.depends?[0]:f<c.firstId?[0,2]:[0],dep,move(f-c.depends,Math.max(20,c.firstId-c.depends)));
    const start=g.items.length;
    fork(g,1,1,1-choice,answer);
    for(const m of g.items.slice(start))m.a*=alpha;
  }else{
    const a=move(f-(c.again+16),22);
    const times=[c.prefer,c.earliest,c.until],k=times.filter(t=>f>=t).length;
    const ended=f>=c.stop;
    rulesDesk(g,1,ended?[]:[Math.min(k,2)],dep*(ended?.24:.7),1);
    label(g,'输入',L,153,a,P.white,'left',39);letter(g,newText,510,154,49,a,P.lightCyan);
    const tapes=[passes[0].before,...passes.map(p=>p.after)];
    for(let i=0;i<=k;i++){
      const op=i===0?a:move(f-times[i-1]+1,14);
      const nextRule=i<passes.length&&(i<k||!ended)?i:undefined;
      traceTape(g,tapes[i],i,op*(i===k?1:.52),nextRule);
    }
    if(k===0){
      const scan=move(f-c.scan,c.prefer-c.scan-12),xx=L+30+scan*3*132;
      if(f>=c.scan)g.line([xx,224,xx+250,224],P.gold,3,a);
    }
    if(ended){
      const on=move(f-c.stop,16);
      label(g,'无匹配',L+350,707,on,P.green,'left',34);
    }
  }
}
function rankStart(g:Stage){
  rulesDesk(g,1,[],0,0);fork(g,1,1,1,0);
  for(const i of [0,1])g.line([1082,rowY(i)-39,1082,rowY(i)+39],ruleColors[i],5,1);
}

export function decodeBytes(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues,a=b.intro(.27),x=307,pitch=145;
  const slices=sequence.map(expandId),stream=slices.flat();
  label(g,'词元 ID',L,155,a,P.white,'left',37);
  label(g,'词表',L,351,a,P.white,'left',33);
  label(g,'字节流',L,571,a,P.white,'left',33);
  let begin=0;
  for(const [i,bytes] of slices.entries()){
    const xx=x+begin*pitch,ww=bytes.length*pitch-10,mid=xx+ww/2;
    const col=i?P.lightCyan:P.green,on=a*(.26+.74*move(f-c.ids-i*10,16));
    g.glass([mid-68,192,136,81],col,on);id(g,sequence[i],mid,232,49,on);
    const hit=move(f-(i?c.bytes:c.lookup),18),join=move(f-c.join-i*14,35);
    g.line([mid,285,mid,381],col,2.5,a*hit,true,true);
    // Dictionary slices retain their own ink and move as groups into one buffer.
    const yy=mix(434,687,join);
    if(hit)g.rect([xx-4,395,ww+8,78],col,1.8,a*hit*(1-.78*join),true,true);
    bytes.forEach((v,j)=>{
      const cx=xx+j*pitch+pitch/2-5,tx=x+(begin+j)*132+62;
      if(join>.2){
        const ghost=.42*move(join-.2,.3);
        g.glass([cx-60,402,120,64],col,a*ghost);
        letter(g,utf8Hex(v),cx,434,32,a*ghost);
      }
      const mx=mix(cx,tx,join);
      g.glass([mx-60,yy-32,120,64],col,a*hit);
      letter(g,utf8Hex(v),mx,yy,32,a*hit);
    });
    begin+=bytes.length;
  }
  const on=move(f-c.join,35);
  pairBrace(g,x,x+stream.length*132-8,738,1,P.gold,a*on);
  const utf=move(f-c.utf,16),stored=move(f-c.string,13);
  const gx=1194;
  g.line([996,687,gx-21,687],P.gold,3,a*on,true,true);
  g.glass([gx,638,199,98],P.purple,a*(.22+.78*utf));
  letter(g,'UTF-8',gx+99,687,39,a*(.22+.78*utf));
  g.line([gx+207,687,1465,687],P.green,3,a*utf,true,true);
  g.glass([1478,638,193,98],P.green,a*(.18+.82*stored));
  letter(g,new TextDecoder().decode(Uint8Array.from(stream)),1575,687,40,a*stored);
}
