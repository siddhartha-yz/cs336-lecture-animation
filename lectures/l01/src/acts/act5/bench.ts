// A token keeps its original byte interval while its neighbors and width change.
// Both the training bench and the two encoders use that same correspondence.
import {Stage, Clock, clamp, ease, mix, type Text} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {atoms, merge, type Token, type Rule} from '../../data/bpe';

export {Stage, Clock, P, ease, mix, clamp, type Token, type Rule};
export const left=200, right=1720;
type Align=Text['align'];
export const mono=(g:Stage,s:string|number,x:number,y:number,size=32,ink:string=P.white,a=1,align:Align='center')=>
  g.text(String(s),x,y,size,'sample',{color:ink,a,align,font:'mono'});
export const math=(g:Stage,s:string,x:number,y:number,size=44,ink:string=P.white,a=1,align:Align='center')=>
  g.text(s,x,y,size,'formula',{color:ink,a,align,font:'math'});
export const title=(g:Stage,s:string,x:number,y:number,size=33,ink:string=P.white,a=1,align:Align='left')=>
  g.text(s,x,y,size,'anchor',{color:ink,a,align,font:'math'});
export const motion=(b:Clock,k:string,frames=26)=>b.fade(k,frames/60);
export const between=(b:Clock,start:string,end:string)=>ease((b.frame-b.row.cues[start])/(b.row.cues[end]-b.row.cues[start]));
export const view=(s:string)=>s.replaceAll(' ','␣');
export const hex=(n:number)=>n.toString(16).toUpperCase().padStart(2,'0');
export function chip(g:Stage,s:string|number,x:number,y:number,w:number,h:number,ink:string,a=1,size=34){
  g.glass([x,y-h/2,w,h],ink,a); mono(g,s,x+w/2,y,size,P.white,a);
}
export function brace(g:Stage,x:number,end:number,y:number,depth:number,ink:string,a=1){
  g.path([[x,y],[x,y+depth],[end,y+depth],[end,y]],ink,3,a,true);
}
export function tick(g:Stage,x:number,y:number,n:number,ink:string,a=1){
  g.path([[x-n,y],[x-.28*n,y+.68*n],[x+n,y-.8*n]],ink,4,a,true);
}
export function cross(g:Stage,x:number,y:number,n:number,a=1){
  g.line([x-n,y-n,x+n,y+n],P.coral,4,a);g.line([x-n,y+n,x+n,y-n],P.coral,4,a);
}

export const study='the cat in the hat', unseen='the quick brown fox';
export const byteRules:Rule[]=[
  {left:'t',right:'h',name:'th',id:256},
  {left:'th',right:'e',name:'the',id:257},
  {left:'the',right:' ',name:'the ',id:258},
];
export const late:Rule={left:'e',right:' ',name:'e ',id:300};
export const known=[...byteRules,late];
export const idOf=(s:string)=>known.find(r=>r.name===s)?.id??s.charCodeAt(0);
export const inkOf=(s:string):string=>({'th':P.lightCyan,'the':P.green,'the ':P.gold,'e ':P.orange} as Record<string,string>)[s]??P.cyan;
export const trainHistory=(s:string,rules:Rule[]=byteRules)=>rules.reduce<Token[][]>((h,r)=>[...h,merge(h[h.length-1],r)],[atoms(s)]);
export const training=trainHistory(study),fresh=trainHistory(unseen);
export const ids=fresh[3].map(t=>idOf(t.symbol));
const vocab=new Map<number,number[]>(Array.from({length:256},(_,i):[number,number[]]=>[i,[i]]));
for(const r of known)vocab.set(r.id,[...vocab.get(idOf(r.left))!,...vocab.get(idOf(r.right))!]);
export const bytesOf=(id:number)=>vocab.get(id)!;

type TapeStyle={x:number;y:number;pitch:number;h:number;size:number;show?:(t:Token)=>string;ink?:(s:string)=>string;a?:number;gap?:number};
// Fade the two glyphs BEFORE moving their cell walls. Unchanged glyphs travel
// rigidly. A new token is only typeset after its new cell has settled.
export function tape(g:Stage,before:Token[],after:Token[],p:number,opt:TapeStyle){
  const {x,y,pitch,h,size,show=t=>view(t.symbol),ink=inkOf,a=1,gap=5}=opt;
  const shrink=ease((p-.19)/.62),old=1-ease(p/.19),born=ease((p-.81)/.19);
  for(const [j,t] of after.entries()){
    const first=before.findIndex(q=>q.lo===t.lo),last=before.findIndex(q=>q.hi===t.hi);
    const n=last-first+1,xx=x+mix(first,j,shrink)*pitch,w=mix(n,1,shrink)*pitch;
    if(n===1){chip(g,show(t),xx,y,pitch-gap,h,ink(t.symbol),a,size);continue;}
    if(p<.19){
      for(let i=first;i<=last;i++){
        const src=before[i],cx=x+i*pitch;
        g.glass([cx,y-h/2,pitch-gap,h],ink(src.symbol),a);
        mono(g,show(src),cx+(pitch-gap)/2,y,size,P.white,a*old);
      }
    }else{
      g.glass([xx,y-h/2,w-gap,h],ink(t.symbol),a);
      mono(g,show(t),xx+(w-gap)/2,y,size,P.white,a*born);
    }
  }
}
export function tapeAt(g:Stage,hist:Token[][],stage:number,p:number,opt:TapeStyle){
  if(stage===0)tape(g,hist[0],hist[0],1,opt);
  else tape(g,hist[stage-1],hist[stage],p,opt);
}
// A literal 16-by-16 byte address space; highlighted addresses, not a decorative grid.
export function bank(g:Stage,x:number,y:number,w:number,h:number,a:number,active:number[]=[]){
  g.rect([x,y,w,h],P.cyan,2,a,true);
  for(let i=1;i<16;i++){
    g.line([x+w*i/16,y,x+w*i/16,y+h],P.cyan,1,a*.52);
    g.line([x,y+h*i/16,x+w,y+h*i/16],P.cyan,1,a*.52);
  }
  for(const id of active){
    const col=id%16,row=Math.floor(id/16);
    g.data([x+col*w/16+1,y+row*h/16+1,w/16-2,h/16-2],P.lightCyan,a);
  }
}
