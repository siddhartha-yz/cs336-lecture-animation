import {Clock, Stage, mix} from '../stage';
import {PALETTE as P} from '../theme/palette';
import {fruit, profiles} from '../data/specimens';
import {gateX, id, knife, label, L, letter, move, R, tokenInk} from './bench';

const outL=1159, outW=153, gap=16;
const slot=(i:number)=>outL+i*(outW+gap);
const age=(b:Clock|undefined,cue:string)=>b ? b.frame-b.row.cues[cue] : -Infinity;
const on=(t:number)=>t>=0;

function square(g:Stage,x:number,y:number,h:number,sign:number,a:number,color:string=P.white) {
  g.path([[x+11*sign,y],[x,y],[x,y+h],[x+11*sign,y+h]],color,3,a,true);
}

// The two arrows have separate tracks. A packet going left reconstructs a
// substring in the original order; it does not reverse the sequence of letters.
function packet(g:Stage,t:number,ink:string,a:number){
  if(t<0||t>=1)return;
  const x=mix(707,1120,move(t,1)),y=288;
  g.data([x-13,y-5,26,10],ink,a);
}

function vector(g:Stage,x:number,w:number,y:number,r:number,ink:string,a:number){
  const cell=w/8;
  g.line([x,y,x+w,y],P.axis,1.6,a,false,true);
  for(const [d,v] of profiles[r].entries()){
    const h=Math.abs(v)*.37;
    g.data([x+d*cell+cell*.14,y-(v>0?h:0),cell*.72,h],ink,a);
  }
}

function embeddings(g:Stage, ctx:number, look:number, unit:number, a:number) {
  const tableX=474,tableW=556,resultX=1213,resultW=431;
  const active=on(look)?Math.min(2,Math.floor(look/40)):on(ctx)?Math.min(2,Math.floor(ctx/23)):-1;
  const all=on(unit)?move(unit,30):0;
  const opening=on(ctx)?1:.45;
  label(g,'Embedding Table',L,508,a*opening,P.white,'left',41);
  label(g,'前 8 维',tableX+tableW,508,a*opening,P.white,'right',31);
  label(g,'ID',L+49,558,a*opening,P.white,'center',29);
  for(let d=0;d<8;d++)id(g,d,tableX+(d+.5)*tableW/8,558,26,a*opening);
  if(on(look))g.text('W[ids, :8]',resultX,508,36,'formula',{font:'mono',align:'left',a});
  for(const [i,[,number]] of fruit.entries()){
    const y=628+79*i, ink=tokenInk(i);
    const strength=active===i?1:on(look)?.21+.79*all:.20;
    const rowAlpha=a*strength;
    id(g,number,L+55,y,39,rowAlpha);
    g.line([L+129,y,tableX-18,y],ink,2,rowAlpha,false,true);
    vector(g,tableX,tableW,y,i,ink,rowAlpha);
    if(active===i&&on(ctx)) {
      g.path([[L,y-26],[L-12,y-26],[L-12,y+26],[L,y+26]],ink,3,a*(1-.75*all),true);
    }
    const elapsed=look-i*40;
    if(elapsed<0)continue;
    const fly=move(elapsed,34), opacity=a*(active===i?1:.45+.55*all);
    g.line([tableX+tableW+21,y,resultX-30,y],ink,2,opacity,true);
    if(fly>0){
      // Translate the same measured profile, without replacing it with a random vector.
      const x=mix(tableX,resultX,fly),w=mix(tableW,resultW,fly);
      vector(g,x,w,y,i,ink,opacity*fly);
      if(fly>.60){
        square(g,x-9,y-29,60,1,opacity*move(fly-.60,.40),ink);
        square(g,x+w+9,y-29,60,-1,opacity*move(fly-.60,.40),ink);
      }
    }
  }
}

export function mapping(g:Stage,b?:Clock,a=1){
  const input=age(b,'input'), enc=age(b,'encode'), dec=age(b,'decode'), atom=age(b,'atom'),
    ctx=age(b,'context'), look=age(b,'lookup'), unit=age(b,'unit');
  const encoding=on(enc)&&!on(dec), decoding=on(dec)&&!on(atom);
  const focus=on(look)?Math.min(2,Math.floor(look/40)):
    on(ctx)?Math.min(2,Math.floor(ctx/23)):on(atom)?1:-1;
  const all=on(unit)?move(unit,30):0;
  label(g,'原文',L,169,a);
  label(g,'Tokenizer',gateX,169,a,P.gold,'center',45);
  label(g,'Token IDs',outL,169,a,P.white,'left',39);

  // Encode temporarily opens the two cut boundaries. Reverse travel closes them:
  // the decoded text has ten contiguous letters, with no inserted separators.
  const cutOpen=move(enc,40)*(1-move(dec-18,57));
  // One trip at a time. The source register, travelling piece and destination
  // share one (word, id, ink, phase). A different segment cannot light up.
  const tripFrames=b ? Math.min(34,Math.floor((b.row.cues.atom-b.row.cues.decode)/3)) : 34;
  const phase=(i:number)=>(dec-i*tripFrames)/tripFrames;
  const returned=dec>=3*tripFrames;
  let n=0;
  for(const [i,[word]] of fruit.entries()){
    const ink=tokenInk(i), split=move(enc,40), x=L+n*39+cutOpen*i*12;
    const t=phase(i), dock=move(t-.70,.15);
    const decoded=decoding&&!returned?(t<0?.19:t<1?.32+.68*dock:.64):1;
    const strength=focus>=0&&focus!==i?.20+.80*all:1;
    for(const [j,ch] of [...word].entries()){
      letter(g,ch,x+(j+.5)*39,329,62,a*strength*decoded,decoding&&(returned||t>=0&&t<1)?ink:P.white);
    }
    const lineA=a*split*strength*(decoding&&!returned&&(t<0||t>=1)?.2:1);
    g.path([[x+3,369],[x+3,381],[x+word.length*39-3,381],[x+word.length*39-3,369]],ink,3,lineA,true);
    n+=word.length;
  }
  if(on(input)&&!on(enc)){
    // Read the characters, then stop at the gate. No string reaches the model.
    const p=move(input,133), x=L+19+p*(9*39);
    g.path([[x-9,281],[x,291],[x+9,281]],P.gold,3,a);
    // A single string arrives at the closed knife; only the later encoded
    // packets are allowed to continue into the ID register.
    const reach=move(input-96,63), retreat=move(input-167,43);
    if(reach>0&&retreat<1){
      const end=mix(700,gateX-14,reach);
      g.line([700,329,end,329],P.lightCyan,2.6,a*(1-retreat));
      g.path([[end-8,321],[end,329],[end-8,337]],P.lightCyan,3,a*(1-retreat));
    }
  }
  const forward=a*(encoding?1:.20),back=a*(decoding?1:.20);
  g.line([699,288,1125,288],P.cyan,3,forward,false,true);
  g.path([[1106,278],[1125,288],[1106,298]],P.cyan,3.5,forward);
  g.line([1125,382,699,382],P.gold,3,back,false,true);
  g.path([[718,372],[699,382],[718,392]],P.gold,3.5,back);
  label(g,'Encode',795,253,forward,P.cyan,'center',34);
  label(g,'Decode',1050,decoding?335:417,back,P.gold,'center',34);
  knife(g,gateX,335,a);
  square(g,outL-20,268,116,1,a*.82);
  square(g,R,268,116,-1,a*.82);
  for(const [i,[word,number]] of fruit.entries()){
    const x=slot(i),ink=tokenInk(i);
    const arrive=move(enc-27-i*29,17);
    const strength=focus>=0&&focus!==i?.20+.80*all:1;
    const t=phase(i), boxA=a*strength*(decoding&&!returned&&(t<0||t>=1)?.22:1);
    g.glass([x,281,outW,89],ink,boxA*(.18+.82*arrive));
    id(g,number,x+outW/2,326,45,boxA*arrive);
    if(i<fruit.length-1)letter(g,',',x+outW+gap/2,363,26,a*arrive);
    if(encoding)packet(g,(enc-i*29)/42,ink,a);
    if(decoding&&t>=0&&t<.86){
      const left=fruit.slice(0,i).reduce((k,[s])=>k+s.length,0);
      const dest=L+(left+word.length/2)*39+cutOpen*i*12, source=x+outW/2;
      const xx=mix(source,dest,move(t-.12,.58));
      const yy=373+53*move(t,.13)-53*move(t-.58,.18);
      const alpha=a*(1-move(t-.70,.16));
      const w=word.length*19+23;
      g.glass([xx-w/2,yy+6,w,40],ink,alpha);
      letter(g,word,xx,yy+26,29,alpha);
    }
  }
  if(on(ctx)){
    const count=Math.min(3,Math.floor(ctx/23)+1), x=slot(0), end=slot(count-1)+outW;
    g.path([[x,399],[x,412],[end,412],[end,399]],P.gold,2.8,a,true);
    label(g,'上下文占用',x,450,a,P.white,'left',30);
    id(g,count+(count===1?' token':' tokens'),1532,450,34,a,P.gold);
  }
  embeddings(g,ctx,look,unit,a);
}
