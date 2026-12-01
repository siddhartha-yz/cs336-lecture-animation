import {Clock,Stage,ease,type Pose} from './stage';
import {rows,FPS,W,H,type Shot} from './timeline';
import {paintFormat} from './format';
import {coldOpen} from './scenes/cold-open';
import {mapping} from './scenes/token-atom';
import {unicodeLimit,utfTradeoff} from './scenes/character-desk';
import {balance} from './scenes/balance';
import {bpeIdea,bpeTrace} from './scenes/merge-bench';
import {byteDictionary} from './scenes/byte-dictionary';

import {encodeQuestion,encodeRank,decodeBytes} from './scenes/encoding';
import {invalidUtf,errorsReplace} from './scenes/utf-gate';
import {regexWhy,regexSplit} from './scenes/precut';
import {specialTokens} from './scenes/special';
import {vocabTradeoff,vocabSurgery} from './scenes/vocabulary';

import {revisit,trailingSpace} from './scenes/return-bench';
import {glitchMystery,glitchCause} from './scenes/glitch';
import {closing} from './scenes/closing';

import {paintAct1} from './acts/act1/scenes';
import {paintAct2} from './acts/act2/scenes';
import {paintAct3} from './acts/act3/scenes';
import {paintAct4} from './acts/act4/scenes';
import {paintAct5} from './acts/act5/scenes';
import {paintAct6} from './acts/act6/scenes';
import {paintAct7} from './acts/act7/scenes';

const actPainters:Record<number,(g:Stage,b:Clock,row:Shot,table:Record<string,Shot>)=>Pose[]|null>={
  1:paintAct1,2:paintAct2,3:paintAct3,4:paintAct4,5:paintAct5,6:paintAct6,7:paintAct7,
};

export function posesFor(row:Shot,frame:number,table=rows,bilingual=true,actNum?:number):Pose[]{
  const g=new Stage(bilingual),b=new Clock(row,frame);
  if(b.black)return [];
  if(row.kind==='op'){
    const title=row.cues.title;
    if(frame<title){
      const prev=table[row.handoff!.from];
      balance(g,new Clock(prev,prev.frames-1),1-ease((frame-(title-19))/19));
    }
    paintFormat(g,b);
    const out=[g.pose],next=row.opens_into!;
    const p=ease((frame-(row.frames-.46*FPS))/(.40*FPS));
    if(p){
      const [x,y]=next.origin,radius=p*(Math.hypot(Math.max(x,W-x),Math.max(y,H-y))+2);
      for(const pose of posesFor(table[next.id],0,table,bilingual,actNum))out.push({...pose,iris:{x,y,radius}});
    }
    return out;
  }
  if(actNum&&actPainters[actNum]){
    const custom=actPainters[actNum](g,b,row,table);
    if(custom)return custom;
  }
  switch(row.id){
    case 'cold_open': coldOpen(g,b); break;
    case 'token_atom': mapping(g,b); break;
    case 'unicode_limit': unicodeLimit(g,b); break;
    case 'utf8_tradeoff': utfTradeoff(g,b); break;
    case 'core_question': balance(g,b); break;
    case 'bpe_idea': bpeIdea(g,b); break;
    case 'bpe_trace': bpeTrace(g,b); break;
    case 'bpe_to_bytes': byteDictionary(g,b); break;
    case 'encode_order_q': encodeQuestion(g,b); break;
    case 'encode_min_rank': encodeRank(g,b); break;
    case 'decode_bytes': decodeBytes(g,b); break;
    case 'invalid_utf8': invalidUtf(g,b); break;
    case 'errors_replace': errorsReplace(g,b); break;
    case 'regex_why': regexWhy(g,b); break;
    case 'regex_split': regexSplit(g,b); break;
    case 'special_tokens': specialTokens(g,b); break;
    case 'vocab_tradeoff': vocabTradeoff(g,b); break;
    case 'vocab_surgery': vocabSurgery(g,b,table.vocab_tradeoff); break;
    case 'revisit_loop': revisit(g,b); break;
    case 'trailing_space_bug': trailingSpace(g,b); break;
    case 'glitch_token_mystery': glitchMystery(g,b); break;
    case 'glitch_token_cause': glitchCause(g,b); break;
    case 'closing_end': closing(g,b); break;
    default:throw Error('Missing scene: '+row.id);
  }
  return [g.pose];
}
