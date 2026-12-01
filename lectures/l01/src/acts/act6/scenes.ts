import type {Pose,Stage,Clock} from '../../stage';
import type {Shot} from '../../timeline';
import {why,split,anatomy,upgrades} from './regex';
import {bottleneck,fastBpe} from './training';
import {encoders,specialTokens6,safety} from './routes';
import {tradeoff,modern,surgery} from './vocab';

const scenes:Record<string,(g:Stage,b:Clock)=>void>={
  regex_why:why,regex_split:split,gpt2_regex_anatomy:anatomy,gpt4_cl100k_upgrades:upgrades,
  naive_bpe_bottleneck:bottleneck,sentencepiece_vs_tiktoken:encoders,
  special_tokens:specialTokens6,special_token_injection_safety:safety,vocab_tradeoff:tradeoff,
  modern_vocab_sweet_spot:modern,vocab_surgery:surgery,
};
export function paintAct6(g:Stage,b:Clock,row:Shot,table:Record<string,Shot>):Pose[]|null{
  if(row.id==='bpe_fast_indexing_and_rust'){
    fastBpe(g,b,table.naive_bpe_bottleneck);
    return [g.pose];
  }
  const paint=scenes[row.id];
  if(!paint)return null;
  paint(g,b);
  return [g.pose];
}
