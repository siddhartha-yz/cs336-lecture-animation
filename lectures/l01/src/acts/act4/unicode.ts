import {Clock, Stage, ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {at, digits, glyphs, hex, inks, left, math, mono, octets, right, term, under, visible, width} from './bench';

const samples = ['a','é','谢','🌍'];
const points = samples.map(s => s.codePointAt(0)!);
const centers = [369, 753, 1137, 1521];
const tag = (i: number) => 'U+' + hex(points[i], 4);

// This character register stays in exactly the same place over the edit.
function register(g: Stage, a: number, focus: number[]) {
  samples.forEach((s,i)=>{
    const x = centers[i], ink = inks[i];
    mono(g,s,x,204,94,a*focus[i]);
    g.line([x-66,269,x+66,269],ink,3.3,a*focus[i],false,true);
  });
}

export function codePoints(g: Stage, b: Clock) {
  const a = b.intro(.32);
  const exit = ease((b.row.frames-b.frame-8)/29), read = at(b,'ord');
  const down = ['ascii','ord','thanks','earth'];
  const restore = at(b,'chr',37), sample = at(b,'greeting',40);
  const active = b.frame>=b.row.cues.earth?3:b.frame>=b.row.cues.thanks?2:b.frame>=b.row.cues.ascii?0:-1;
  const focus = points.map((_,i)=>mix(active>=0&&active!==i?.19:1,1,restore));
  register(g,a,focus);
  term(g,'字符级分词 · CharacterTokenizer',left,116,32,a*exit);
  const overlay=a*exit;
  math(g,'ord()',left,337,32,overlay*read,P.cyan);
  math(g,'chr()',right,337,32,overlay*restore,P.gold);
  samples.forEach((_,i)=>{
    const x=centers[i],on=at(b,down[i],28),ink=inks[i], alpha=overlay*focus[i];
    g.line([x-12,284,x-12,371],ink,2,alpha*(.19+.81*read),true,true);
    g.line([x+13,371,x+13,284],P.gold,2,alpha*restore,true,true);
    if(read>0)g.dot(x-12,mix(284,371,on),5.5,ink,alpha,true);
    if(restore>0)g.dot(x+13,mix(371,284,restore),5,P.gold,alpha,true);
    mono(g,tag(i),x,412,34,alpha*(.20+.80*at(b,'python')),ink);
    const num=i===0?'numA':i===2?'numXie':i===3?'numEarth':'ord';
    mono(g,digits(points[i]),x,475,44,alpha*(.17+.83*at(b,num)),P.white);
  });

  term(g,'Unicode',left,548,29,overlay*(.23+.77*sample),P.lightCyan);
  const pitch=width/glyphs.length;
  glyphs.forEach((s,i)=>{
    const x=left+i*pitch,drop=at(b,'thirteen',30,i*2.2);
    const tone=s==='🌍'?P.gold:['你','好'].includes(s)?P.green:P.cyan;
    const alpha=overlay*(.17+.83*sample);
    g.glass([x+3,620,pitch-6,85],tone,alpha);
    mono(g,visible(s),x+pitch/2,mix(578,663,drop),43,alpha*drop);
  });
  under(g,left+3,right-3,730,P.gold,overlay*(.21+.79*at(b,'tokenCount')));
  math(g,'20 B / 13',right-280,800,54,overlay*at(b,'ratio'),P.white,'right');
  math(g,'≈ '+(octets.length/glyphs.length).toFixed(2),right,800,62,overlay*at(b,'answer'),P.gold,'right');
}

export function unicodeLimit(g: Stage, b: Clock) {
  register(g,1,[1,1,1,1]);
  const a=b.intro(.37), cpEnd=right-106, w=cpEnd-left;
  const project=(n:number)=>left+w*n/150000;
  const entries=at(b,'assigned',48), sparse=at(b,'tail',49), extend=at(b,'extend',70);
  term(g,'码点标尺 · Code point scale',left,116,32,a);
  const y=489;
  g.line([left,y,cpEnd,y],P.white,2,a,false,true);
  g.line([cpEnd,y,right,y],P.axis,2,a,true,true,true);
  for(let i=0;i<=30;i++){
    const x=project(i*5000),major=i%10===0;
    g.line([x,y-(major?11:5),x,y+(major?14:6)],major?P.white:P.axis,1.5,a,false,true);
    if(major)mono(g,digits(i*5000),x,531,27,a);
  }
  points.forEach((n,i)=>{
    const x=centers[i],dest=project(n),ink=inks[i],p=at(b,'points',67,i*8);
    mono(g,tag(i),x,319,32,a,ink);
    const xx=mix(x,dest,p), yy=mix(367,y-20,p);
    g.path([[x,352],[x,367],[xx,yy],[xx,yy+16]],ink,2.4,a*(.18+.82*p),true);
    g.dot(xx,yy+17,5.5,ink,a*p,true);
  });

  // Separate quantities: position above; cardinality below (never a
  // fictitious "last Unicode code point"). Bars are sorted by frequency.
  term(g,'Unicode 15.1',left,615,33,a);
  term(g,'161 scripts',left+245,616,27,a*at(b,'scripts'),P.lightCyan);
  g.tex('|V| = 149{,}813',cpEnd,613,44,'formula',{color:P.gold,a:a*(.18+.82*entries),align:'right'});
  const count=149813,unit=w/30;
  for(let i=0;i<30;i++){
    const n=Math.min(5000,count-i*5000),pos=left+i*unit;
    const filled=at(b,'assigned',25,i*.85);
    const lit=1-.82*sparse*ease((i-3)/8);
    g.data([pos,697,unit*n/5000-3.5,37],P.lightCyan,a*(.18+.82*filled)*lit);
  }
  const mark=project(count);
  g.line([mark,677,mark,752],P.gold,3,a*(.22+.78*entries),false,true);
  const extra=[0,1].map(i=>at(b,'extend',28,i*15));
  extra.forEach((p,i)=>g.rect([mark+9+i*42,697,35,37],P.gold,2,a*p,true,true));
  g.line([mark+4,756,mark+7+87*extend,756],P.gold,2,a*extend,true,true,true);
  if(sparse<.5)term(g,'已收字符 · Assigned characters',left,781,27,a*(1-2*sparse));
  else term(g,'按频率 · Frequency rank',left,781,26,a*(2*sparse-1),P.lightCyan);
  term(g,'长尾 · Sparse long tail',cpEnd,781,27,a*sparse,P.white,'right');
  if(b.frame>=b.row.cues.prose && b.frame<b.row.cues.extend){
    const word='Hello',t=at(b,'prose',78),x=918;
    [...word].forEach((s,i)=>{
      const on=t*word.length>=i;
      g.glass([x+i*46,751,42,51],P.cyan,a*(on?1:.18));
      mono(g,s,x+21+i*46,776,28,a*(on?1:.18));
    });
  }
}
