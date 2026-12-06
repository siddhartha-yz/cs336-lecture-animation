import {Clock, Stage, type Pose} from '../../stage';
import type {Shot} from '../../timeline';
import {PALETTE as P} from '../../theme/palette';
import {coldOpen} from '../../scenes/cold-open';
import {mapping} from '../../scenes/token-atom';
import {utfTradeoff} from '../../scenes/character-desk';
import {fruit, raw} from '../../data/specimens';
import {at, left, right, width, mono, term, math} from './bench';
import {metrics, liveSpecimen} from './measure';
import {codePoints, unicodeLimit} from './unicode';
import {bitTemplates, earthWalkthrough} from './bits';
import {wordCompression, unknownTrap} from './words';
import {choose} from './choice';

// The historical opener leads with "Tokenization"; this cut starts immediately
// on strawberry. From the arithmetic beat on, the approved bench takes over.
function opening(g:Stage,b:Clock){
  if(b.frame>=b.row.cues.arithmetic){
    coldOpen(g,b);
    const c=b.row.cues;
    if(b.frame>=c.converge){
      // coldOpen draws the outgoing feeders first, then the incoming register
      // and table. Keep the rows dark until the last feeder has disappeared.
      const tableIn=at(b,'converge',36,92);
      let incoming=false;
      for(const mark of g.items){
        if(mark.kind==='text'&&mark.value==='Token IDs'){
          mark.value='词元编号 · Token IDs';
          incoming=true;
        }
        if(incoming&&(((mark.kind==='text'||mark.kind==='tex')&&mark.y>460)||(mark.kind==='line'&&mark.dots[1]>460)||
          (mark.kind==='rect'&&mark.box[1]>460)))mark.a*=tableIn;
      }
    }else{
      // Stage the approved short-cut poses to Orus's longer clauses: first the
      // first operand, then 677, then the result; first two positions, then six.
      for(const mark of g.items){
        const [x,y]=mark.kind==='text'||mark.kind==='tex'||mark.kind==='dot'||mark.kind==='arc'?[mark.x,mark.y]:
          mark.kind==='rect'||mark.kind==='plate'?[mark.box[0]+mark.box[2]/2,mark.box[1]+mark.box[3]/2]:
          mark.kind==='line'?[mark.dots[0],mark.dots[1]]:mark.points[0];
        if(b.frame<c.language&&y>190&&y<675){
          const p=x>left+width*9.5/15?at(b,'sum',27):x>left+width*5.5/15?at(b,'operand',26):1;
          mark.a*=.19+.81*p;
        }else if(b.frame>=c.language&&b.frame<c.space){
          if(y>453&&y<700)mark.a*=.19+.81*at(b,'chinese',24);
          if(mark.kind==='text'&&mark.value==='×6')mark.a*=.18+.82*at(b,'triples',16);
        }else if(b.frame>=c.space&&y>=535&&y<705){
          mark.a*=.20+.80*at(b,'warn',23);
        }
      }
    }
    return;
  }
  const letters=raw(fruit),pitch=width/letters.length,split=at(b,'spelling',36);
  term(g,'字符 · Characters',left,151,32);
  term(g,'GPT-2 / BPE',right,151,31,1,P.lightCyan,'right');
  let count=0;
  const rs=[...letters].flatMap((s,i)=>s==='r'?[i]:[]);
  [...letters].forEach((s,i)=>{
    const x=left+(i+.5)*pitch, r=rs.indexOf(i), on=r<0?0:at(b,'r',28,r*18);
    mono(g,s,x,255,82,1,on>.15?P.gold:P.white);
    if(on>0){g.line([x-20,306,x+20,306],P.gold,3.7,on);if(on>.7)count++;}
    g.line([x-pitch/2,320,x-pitch/2,341],P.axis,2,1,false,true);
  });
  g.line([right,320,right,341],P.axis,2);
  g.line([left,330,right,330],P.white,1.7,1,false,true);
  term(g,'词元 · Tokens',left,385,33);
  if(count>0)math(g,'r × '+count,right,385,39,1,P.gold,'right');
  let off=0;
  fruit.forEach(([s,id],i)=>{
    const c=[P.cyan,P.purple,P.green][i], x=left+off*pitch, w=s.length*pitch;
    const t=at(b,'spelling',37,i*10);
    g.glass([x+3,423,w-6,112],c,.22+.78*t);
    mono(g,s,x+w/2,477,63,.20+.80*t);
    mono(g,id,x+w/2,592,40,t,c);
    if(i>0)g.path([[x-10,199],[x,212],[x,212+188*t]],P.gold,3.2,.25+.75*t,true);
    off+=s.length;
  });
  const samples=['strawberry','127 + 677','Thank you / 谢谢','ice cream␣'];
  [P.cyan,P.purple,P.green,P.orange].forEach((c,i)=>{
    const x=[248,614,998,1372][i],alpha=i===0?1:.18;
    mono(g,samples[i],x+111,740,32,alpha);
    if(i===0){
      let dx=0;fruit.forEach(([s])=>{const w=222*s.length/letters.length;g.data([x+dx,783,w-4*split,10],c,alpha);dx+=w;});
    }else g.data([x,783,222,10],c,alpha);
  });
}

function atom(g:Stage,b:Clock){
  mapping(g,b);
  // Before the encode trip, the model's domain is a sequence of integers.
  // Place the symbolic distribution above the ID register, not on the arrows.
  const probability=at(b,'distribution',23)*(1-at(b,'encode',17));
  g.tex('p(i_1, \\dots, i_n)',1396,232,34,'formula',{color:P.lightCyan,a:probability,align:'center'});
  for(const m of g.items){
    if(m.kind==='text'&&m.value==='Token IDs')m.value='词元编号 · Token IDs';
  }
}

function unifyEarthSpecimen(g:Stage){
  for(const m of g.items){
    if(m.kind==='text'){
      if(m.value==='😀')m.value='🌍';
      else if(m.value==='U+1F600')m.value='U+1F30D';
      else if(m.x>1400&&m.value==='98')m.value='8C';
      else if(m.x>1400&&m.value==='80')m.value='8D';
    }
  }
}

function limitEarth(g:Stage,b:Clock){
  unicodeLimit(g,b);
  unifyEarthSpecimen(g);
}

function bytes(g:Stage,b:Clock){
  utfTradeoff(g,b);
  unifyEarthSpecimen(g);
  const a=b.intro(.33);
  term(g,'ByteTokenizer',right,121,29,a,P.lightCyan,'right');
  mono(g,'1.0 B/token',1170,567,29,a*at(b,'ratio'),P.lightCyan,'right');
  math(g,'× 2.5',1084,798,35,a*at(b,'stretch'),P.gold);
  math(g,'× 6.25',1601,469,34,a*at(b,'sixfold'),P.gold);
}

const paint: Record<string,(g:Stage,b:Clock)=>void> = {
  cold_open:opening, token_atom:atom, roundtrip_and_compression_ratio:metrics,
  live_specimen_hello_world:liveSpecimen, unicode_codepoints_explained:codePoints,
  unicode_limit:limitEarth, utf8_bit_templates:bitTemplates,
  utf8_earth_emoji_walkthrough:earthWalkthrough, utf8_tradeoff:bytes,
  word_tokenizer_high_compression:wordCompression, word_tokenizer_unk_trap:unknownTrap,
};
export function paintAct4(g:Stage,b:Clock,row:Shot,_table:Record<string,Shot>):Pose[]|null{
  if(row.id==='core_question')return choose(g,b);
  const draw=paint[row.id];
  if(!draw)return null;
  draw(g,b);
  return [g.pose];
}
