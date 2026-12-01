// Every displayed merge keeps its source interval. This is the same operation
// for the four-letter exercise, its byte-ID dictionary, and the fresh string.
export type Token = {symbol:string; lo:number; hi:number};
export type Rule = {left:string;right:string;name:string;id:number};
export const rawText='aaabdaaabac', newText='aaabc';
export const alphabet=Array.from(new Set(rawText)).sort();
export const rules:Rule[]=[
  {left:'a',right:'a',name:'Z',id:256},
  {left:'a',right:'b',name:'Y',id:257},
  {left:'Z',right:'Y',name:'X',id:258},
];
export const atoms=(s:string):Token[]=>Array.from(s,(symbol,i)=>({symbol,lo:i,hi:i+1}));
export function merge(seq:Token[],r:Rule):Token[]{
  const out:Token[]=[];
  for(let i=0;i<seq.length;i++){
    const a=seq[i],b=seq[i+1];
    if(a.symbol===r.left&&b?.symbol===r.right){out.push({symbol:r.name,lo:a.lo,hi:b.hi});i++;}
    else out.push(a);
  }
  return out;
}
export const history=(s:string)=>rules.reduce<Token[][]>((h,r)=>[...h,merge(h[h.length-1],r)],[atoms(s)]);
export const rounds=history(rawText);
export const byteId=(s:string)=>rules.find(r=>r.name===s)?.id??s.charCodeAt(0);
export function countPairs(seq:Token[], windows=seq.length-1){
  const result=new Map<string,number>();
  for(let i=0;i<windows;i++){
    const key=seq[i].symbol+seq[i+1].symbol;result.set(key,(result.get(key)??0)+1);
  }
  return result;
}
export function expandId(id:number):number[]{
  if(id<256)return [id];
  const rule=rules.find(r=>r.id===id);
  if(!rule)throw Error('Unknown learned ID: '+id);
  return [rule.left,rule.right].flatMap(s=>expandId(byteId(s)));
}
