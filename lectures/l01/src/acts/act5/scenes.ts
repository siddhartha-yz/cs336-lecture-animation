import {type Clock,type Stage,type Pose} from '../../stage';
import type {Shot} from '../../timeline';
import {idea,origins,trace} from './training';
import {codeWalk,byteBench} from './byte-workshop';
import {orderQuestion,minRank,counterexample} from './priority';
import {decode,strict,prefixes,replace} from './decoder';

const dispatch:Record<string,(g:Stage,b:Clock)=>void>={
  bpe_idea:idea, bpe_origins_gage_sennrich:origins, bpe_trace:trace,
  train_bpe_code_walkthrough:codeWalk, bpe_to_bytes:byteBench,
  encode_order_q:orderQuestion, encode_min_rank:minRank, encode_wrong_order_counterexample:counterexample,
  decode_bytes:decode, invalid_utf8:strict, utf8_continuation_byte_math:prefixes, errors_replace:replace,
};

export function paintAct5(g:Stage,b:Clock,row:Shot,_table:Record<string,Shot>):Pose[]|null{
  const draw=dispatch[row.id];if(!draw)return null;
  draw(g,b);
  // Carry cuts keep their instrument; unrelated instruments clear on black.
  const a=(row.black_head?b.intro(.16):1)*(row.black_tail?b.exit(.16):1);
  if(a<1)for(const m of g.items)m.a*=a;
  return [g.pose];
}
