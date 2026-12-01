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

export function posesFor(row:Shot,frame:number):Pose[]{
  const g=new Stage(),b=new Clock(row,frame);
  if(b.black)return [];
  if(row.kind==='op'){
    // Keep the balance through the question's actual tail and the opening of
    // the silent OP. The typography starts after a full 90-frame breath.
    const title=row.cues.title;
    if(frame<title){
      const prev=rows[row.handoff!.from];
      balance(g,new Clock(prev,prev.frames-1),1-ease((frame-(title-19))/19));
    }
    paintFormat(g,b);
    const out=[g.pose],next=row.opens_into!;
    const p=ease((frame-(row.frames-.46*FPS))/(.40*FPS));
    if(p){
      const [x,y]=next.origin,radius=p*(Math.hypot(Math.max(x,W-x),Math.max(y,H-y))+2);
      for(const pose of posesFor(rows[next.id],0))out.push({...pose,iris:{x,y,radius}});
    }
    return out;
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
    case 'vocab_surgery': vocabSurgery(g,b); break;
    default:throw Error('Missing scene: '+row.id);
  }
  return [g.pose];
}
