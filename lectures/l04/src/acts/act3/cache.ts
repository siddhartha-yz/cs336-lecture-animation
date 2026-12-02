import {P, Stage, clamp, focus, math, mix, term, throat, trace, type Point} from './ink';

export const M=48;
const peaks=[3,13,20,34,44];
// A two-head slice of the index score. Both query heads see the SAME index key;
// in this slice their dot products are the two coordinates of that key.
const special:Point[]=[[-2,4],[4,-2],[2,2],[6,-3],[3,2]];
export const heads:Point=[.75,.5];
export const keyPairs:Point[]=Array.from({length:M},(_,i)=>{
  const k=peaks.indexOf(i);
  return k>=0?special[k]:[((7*i+3)%13-6)/4,((11*i+2)%17-8)/8];
});
export const score=([x,y]:Point)=>heads[0]*Math.max(x,0)+heads[1]*Math.max(y,0);
export const scores=keyPairs.map(score);
export const selected=Array.from({length:M},(_,i)=>i).sort((a,b)=>scores[b]-scores[a]).slice(0,5).sort((a,b)=>a-b);
export const chosen=(i:number)=>selected.includes(i);
export const center=(x:number,w:number,i:number)=>x+(i+.5)*w/M;

// Five remote logits plus the multiplicity of the background logit. The chart
// depicts one query, not an empirical claim that every query has five needles.
const logits=[6.75,7.5,7,8,7.375], tailExp=Math.exp(-12);
const z=logits.reduce((s,v)=>s+Math.exp(v),(1e6-logits.length)*tailExp);
export const mass=(i:number)=>peaks.includes(i)?Math.exp(logits[peaks.indexOf(i)])/z:tailExp/z;
export const maxMass=Math.max(...logits.map(v=>Math.exp(v)/z));

export function tape(g:Stage,x:number,y:number,w:number,h:number,a=1,select=0,scan=-1){
  const cell=w/M;
  for(let i=0;i<M;i++){
    const win=chosen(i),u=focus(1-select)*a;
    const pass=scan>=0?clamp(1-Math.abs((i+.5)/M-scan)*14):0;
    const box:[number,number,number,number]=[x+i*cell+1,y,cell-2,h];
    const seam:[number,number,number,number]=[x+i*cell+2,y+h/2,x+(i+1)*cell-2,y+h/2];
    g.glass(box,P.cyan,u);
    g.line(seam,P.cyan,1,u*.84);
    if(win&&select){g.glass(box,P.gold,select*a);g.line(seam,P.gold,1,select*a);}
    if(pass)g.data([x+i*cell+2,y+2,cell-4,h-4],P.lightCyan,pass*a*.8);
  }
}

export function histogram(g:Stage,x:number,w:number,base:number,height:number,values:number[],
  a=1,progress=1,selection=0,top=4.5){
  const cell=w/values.length;
  values.forEach((val,i)=>{
    const reveal=clamp(progress*values.length-i);
    const h=Math.max(2.1,height*val/top);
    if(reveal){
      const box:[number,number,number,number]=[x+(i+.15)*cell,base-h*reveal,cell*.7,h*reveal];
      g.data(box,P.lightCyan,a*focus(1-selection));
      if(chosen(i)&&selection)g.data(box,P.gold,a*selection);
    }
  });
}

export function causalGrid(g:Stage,x:number,y:number,size:number,n:number,progress:number,ink:string,a=1){
  const d=size/n;
  g.rect([x,y,size,size],P.axis,1.4,a,true);
  for(let i=0;i<n;i++){
    const yy=y+i*d;
    const row=clamp(progress*n-i);
    if(row>0)g.glass([x,yy,d*(i+1)*row,d],ink,a);
    for(let j=1;j<=i;j++)
      g.line([x+j*d,yy+1,x+j*d,yy+d-1],ink,1,a*(.16+.6*row));
    g.line([x,yy+d,x+(i+1)*d,yy+d],ink,1,a*.32,false,true);
  }
}

// Address-preserving score -> select -> mix circuit used on both sides of a cut.
export interface Circuit {scan:number; select:number; mix:number; gather:number; index:number}
export function circuit(g:Stage,cx:number,w:number,s:Circuit,a:number,expansion:number){
  const x=cx-w/2,gateW=mix(248,312,expansion);
  const y=185,base=365,gateY=492,bottom=717,mixW=w*.57;
  tape(g,x,y,w,49,a,s.select,s.scan>0&&s.scan<1?s.scan:-1);
  math(g,'K',x-16,y+12,20,P.lightCyan,a,'right');
  math(g,'V',x-16,y+37,20,P.lightCyan,a,'right');
  const indexA=a*focus(s.index);
  g.glass([x,base+12,w,48],P.blue,indexA);
  const small=1-clamp(expansion*2.9),large=clamp((expansion-.45)*2.4);
  term(g,'粗筛','Low-bit selection',cx,base+36,27,indexA*small,'center');
  term(g,'闪电索引器','Lightning Indexer',cx,base+36,30,indexA*large,'center');
  histogram(g,x,w,base,96,scores,a,s.scan,s.select);
  const gateA=a*focus(s.select);
  for(const [j,i] of selected.entries()){
    const X=center(x,w,i),out=cx+(j-2)*mixW*.155;
    const entry=cx+(j-2)*gateW*.14;
    // Enter from the two sides, never through the lettering in the throat.
    const wire:Point[]=[[X,base+62],[X,base+76],[entry,gateY-10]];
    trace(g,wire,s.select,P.gold,1.8,a*.85);
    const sub:Point[]=[[cx+(j-2)*gateW*.095,gateY+gateW*.18+14],[out,635],[out,bottom-10]];
    trace(g,sub,s.gather,P.gold,2.15,a,3.5);
    g.glass([out-mixW*.057,bottom-61,mixW*.114,29],P.gold,a*s.gather);
  }
  throat(g,cx,gateY,gateW,gateA,'Top-K',34);
  const exact=a*focus(s.mix);
  g.glass([cx-mixW/2,bottom,mixW,66],P.green,exact);
  term(g,'高精加权','BF16 Softmax',cx,bottom+33,25,exact*small,'center');
  term(g,'高精加权','BF16 Softmax Attention',cx,bottom+33,34,exact*large,'center');
}
