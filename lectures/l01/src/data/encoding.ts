// Choose from pairs that exist on this pass, not from a fixed list of rewrites.
import {atoms,byteId,merge,rules,type Rule,type Token} from './bpe';
export function rankedPasses(text:string) {
  let tape=atoms(text);
  const passes:{before:Token[];after:Token[];rule:Rule}[]=[];
  for(;;){
    const available=rules.filter(r=>tape.some((t,i)=>t.symbol===r.left&&tape[i+1]?.symbol===r.right));
    if(!available.length)return passes;
    const rule=available.reduce((a,b)=>a.id<b.id?a:b);
    const after=merge(tape,rule);
    passes.push({before:tape,after,rule});
    tape=after;
  }
}
export const idsOf=(tape:Token[])=>tape.map(t=>byteId(t.symbol));
export const conflict='aab';
// Run the actual GPT-2 pre-token pattern. For this input the final space is
// its own fragment; the two interior spaces are prefixes, not fragments.
export const pretext='Thank you 127! ';
const gpt2=/'s|'t|'re|'ve|'m|'ll|'d| ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+/gu;
export const fragments=Array.from(pretext.matchAll(gpt2),m=>m[0]);
export const special={base:256,merges:50_000,id:50_256,literal:'<|endoftext|>'};
export const utf8Hex=(n:number)=>'0x'+n.toString(16).toUpperCase().padStart(2,'0');
export const replacement=new TextDecoder().decode(Uint8Array.of(128));
