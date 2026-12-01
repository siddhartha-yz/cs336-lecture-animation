// Marks shared by the forensic bench. A box with a label is always glass;
// numeral-only area encodings use the stage's white-edged data material.
import {Clock,Stage,ease,type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {P,Clock,Stage};
export const left=224, right=1696;
export const inks=[P.cyan,P.green,P.purple,P.orange,P.lightCyan,P.gold,P.magenta] as const;
export const hit=(b:Clock,key:string,span=22)=>ease((b.frame-b.row.cues[key])/span);
export const ramp=(f:number,start:number,span:number)=>ease((f-start)/span);
export function term(g:Stage,s:string,x:number,y:number,size=32,ink:string=P.white,a=1,align:'left'|'center'|'right'='left'){
  g.text(s,x,y,size,'anchor',{font:'math',align,color:ink,a});
}
export function mono(g:Stage,s:string,x:number,y:number,size:number,a=1,ink:string=P.white,align:'left'|'center'|'right'='center'){
  g.text(s,x,y,size,'sample',{font:'mono',align,color:ink,a});
}
export function formula(g:Stage,s:string,x:number,y:number,size:number,ink:string=P.white,a=1,align:'left'|'center'|'right'='center'){
  g.text(s,x,y,size,'formula',{font:'math',align,color:ink,a});
}
export function chip(g:Stage,box:Bounds,s:string,ink:string,a=1,size=34,num?:string|number,numAlpha=a){
  const [x,y,w,h]=box; g.glass(box,ink,a);
  mono(g,s,x+w/2,y+h*(num===undefined?.5:.33),size,a);
  if(num!==undefined)g.text(String(num),x+w/2,y+h*.76,Math.min(26,size),'number',{font:'mono',a:numAlpha});
}
export function brace(g:Stage,x:number,y:number,w:number,col:string,a=1){
  g.path([[x,y],[x,y+9],[x+w/2-8,y+9],[x+w/2,y+15],[x+w/2+8,y+9],[x+w,y+9],[x+w,y]],col,2,a,true);
}
export function rule(g:Stage,x:number,y:number,n:number,step:number,a=1){
  g.line([x,y,x+n*step,y],P.axis,1.6,a,false,true);
  for(let i=0;i<=n;i++)g.line([x+i*step,y-5,x+i*step,y+6],P.axis,1.5,a);
}
export function gain(g:Stage,a:number){for(const m of g.items)m.a*=a;}
