import {Clock,Stage,mix} from '../stage';
import {PALETTE as P} from '../theme/palette';
import {alphabet,byteId,expandId,history,newText,rawText,rounds,rules} from '../data/bpe';
import {L,R,id,label,letter,move} from './bench';
import {byteBank} from './character-desk';
import {symbolInk} from './merge-bench';

const fresh=history(newText).at(-1)!;
const decoded=fresh.flatMap(t=>expandId(byteId(t.symbol)));
const X=1193, BW=R-X, baseY=608, bankH=210;
const asHex=(v:number)=>v.toString(16).toUpperCase().padStart(2,'0');
function dictionary(g:Stage,b:Clock,a:number){
  const f=b.frame,c=b.row.cues, triggers=[c.merge,c.append,c.nextId];
  const k=triggers.filter(t=>f>=t).length;
  label(g,'词表',X,173,a,P.white,'left',37);
  id(g,'|V| = '+(256+k),R-105,173,37,a,P.lightCyan);
  const active=new Map<number,string>(alphabet.map(s=>[byteId(s),P.lightCyan]));
  byteBank(g,X,baseY,BW,bankH,active,a*(.44+.56*move(f-c.base,24)));
  id(g,0,X+13,852,29,a);
  label(g,'原始字节',X+BW/2,852,a,P.white,'center',28);
  id(g,255,R-30,852,29,a);
  for(const [i,r] of rules.entries()){
    const on=move(f-triggers[i],24);
    if(!on)continue;
    const y=baseY-(i+1)*93-4+17*(1-on);
    const col=symbolInk(r.name);
    g.glass([X,y,BW,72],col,a*on);
    id(g,r.id,X+67,y+36,43,a*on);
    g.line([X+136,y+12,X+136,y+60],P.white,1.4,a*on*.62);
    letter(g,byteId(r.left)+' · '+byteId(r.right),X+316,y+36,36,a*on);
  }
}
function train(g:Stage,b:Clock,a:number){
  const f=b.frame,c=b.row.cues,x=L,pitch=74,cy=368;
  label(g,'训练序列',x,173,a,P.white,'left',37);
  const times=[c.merge,c.append,c.nextId];
  const count=times.filter(t=>f>=t).length;
  const stage=Math.max(0,count-1),from=rounds[stage],to=rounds[stage+1];
  const p=count?move(f-times[stage],26):0;
  rawText.split('').forEach((s,i)=>letter(g,s,x+(i+.5)*pitch,278,49,a));
  g.line([x,312,x+rawText.length*pitch,312],P.axis,2,a,false,true);
  const incoming=move(f-c.base,22);
  for(const [i,s] of rounds[0].entries())id(g,byteId(s.symbol),x+(i+.5)*pitch,cy,33,a*(.30+.70*incoming),P.lightCyan);
  label(g,'Token IDs',x,488,a,P.white,'left',36);
  for(const [j,d] of to.entries()){
    const s0=from.findIndex(s=>s.lo===d.lo),sN=from.findIndex(s=>s.hi===d.hi);
    const n=sN-s0+1,xx=x+mix(s0,j,p)*pitch,w=mix(n,1,p)*pitch;
    const col=symbolInk(n===1?from[s0].symbol:d.symbol);
    if(n>1&&p<.01){
      from.slice(s0,sN+1).forEach((s,k)=>{
        g.glass([xx+k*pitch+2,548,pitch-4,73],symbolInk(s.symbol),a);
        id(g,byteId(s.symbol),xx+(k+.5)*pitch,584,32,a);
      });
    }else{
      g.glass([xx+2,548,w-4,73],col,a);
      if(n===1||p>.48)id(g,byteId(d.symbol),xx+w/2,584,32,a*(n===1?1:move(p-.48,.38)));
    }
  }
  const width=mix(from.length,to.length,p)*pitch;
  g.path([[x+2,657],[x+2,669],[x+width-2,669],[x+width-2,657]],P.gold,2.6,a,true);
  g.text('L = '+(p===1?to.length:from.length),x,747,52,'formula',{font:'math',align:'left',color:P.gold,a});
}
function roundTrip(g:Stage,b:Clock,a:number){
  const f=b.frame,c=b.row.cues,x=340,pitch=128;
  label(g,'新文本',L,173,a,P.white,'left',37);
  newText.split('').forEach((s,i)=>letter(g,s,x+(i+.5)*pitch,250,59,a));
  g.line([x,293,x+newText.length*pitch,293],P.axis,2,a,false,true);
  const code=move(f-c.encode,32),rev=move(f-c.decode,40),out=move(f-c.restored,17);
  const colors=fresh.map(t=>symbolInk(t.symbol));
  const datum=(v:string,xx:number,yy:number,col:string,alpha:number)=>{
    g.glass([xx-48,yy-26,96,52],col,alpha);
    letter(g,v,xx,yy,33,alpha);
  };
  label(g,'UTF-8',L,352,a,P.white,'left',28);
  decoded.forEach((v,i)=>datum(asHex(v),x+(i+.5)*pitch,352,colors[i<4?0:1],a));
  const rowY=513;
  fresh.forEach((token,j)=>{
    const lo=x+token.lo*pitch+10,hi=x+token.hi*pitch-10,mid=(lo+hi)/2,col=colors[j];
    g.path([[lo,396],[lo,408],[hi,408],[hi,396]],col,2.5,a,true);
    g.line([mid,408,mid,467],col,2.2,a*code,true,true);
    datum(String(byteId(token.symbol)),mid,mix(465,rowY,code),col,a*code);
    if(rev){
      g.line([mid,550,mid,599],col,2.5,a*rev,false,true);
      g.line([x+(token.lo+.5)*pitch,599,x+(token.hi-.5)*pitch,599],col,2.5,a*rev,false,true);
      for(let i=token.lo;i<token.hi;i++){
        const xx=x+(i+.5)*pitch;
        g.line([xx,599,xx,627],col,2,a*rev,true,true);
        datum(asHex(decoded[i]),xx,675,col,a*rev);
      }
    }
  });
  label(g,'Encode',L,466,a*code,P.lightCyan,'left',33);
  label(g,'Decode',L,608,a*rev,P.gold,'left',33);
  decoded.forEach((v,i)=>letter(g,String.fromCharCode(v),x+(i+.5)*pitch,780,59,a*out));
  // Close the circuit at the original text, outside both the ID register
  // and the dictionary. The return stroke follows the recovered bytes.
  if(out>0){
    const end=x+newText.length*pitch;
    const path:[[number,number],[number,number],[number,number],[number,number]]=
      [[end+4,780],[1064,780],[1064,250],[end+4,250]];
    const p=move(f-c.restored-6,29),dd=[.13,.74,.13];
    let at=0;
    for(let i=0;i<3;i++){
      const q=Math.max(0,Math.min(1,(p-at)/dd[i])),u=path[i],v=path[i+1];
      if(q)g.line([u[0],u[1],mix(u[0],v[0],q),mix(u[1],v[1],q)],P.green,3,a*out,i===2&&q===1,true);
      at+=dd[i];
    }
  }
}
export function byteDictionary(g:Stage,b:Clock){
  const a=b.intro(.28), f=b.frame,newAt=b.row.cues.newText;
  dictionary(g,b,a);
  if(f<newAt+15)train(g,b,a*(1-move(f-newAt,15)));
  if(f>=newAt+15)roundTrip(g,b,a*move(f-newAt-15,22));
}
