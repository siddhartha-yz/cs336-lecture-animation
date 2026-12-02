import {Clock,Stage,type Pose} from '../../stage';
import type {Shot} from '../../timeline';
import {bills,prefill} from './hardware';
import {decode,traffic,wall} from './decode';
import {mqa,gqa} from './heads';
import {alternatives,windowMask,hybrids} from './hybrids';
import {synthesis,closing} from './finale';
import {dimFrom,ease,tail,type Paint} from './ink';

const painters:Record<string,Paint>={
  serving_two_bills_flops_and_hbm:bills,
  prefill_parallel_compute_bound:prefill,
  autoregressive_decode_and_kv_cache:decode,
  decode_arithmetic_intensity_collapse:traffic,
  stubborn_n_over_d_wall_q:wall,
  shazeer_mqa_divide_by_h:mqa,
  ainslie_gqa_pareto_sweet_spot:gqa,
  mla_and_gemma4_per_layer_embeddings:alternatives,
  long_context_sliding_window_revival:windowMask,
  nope_and_2026_hybrid_stacks:hybrids,
  grand_synthesis_2017_to_2026:synthesis,
  closing_one_step_blueprint:closing,
};
export function paintAct7(g:Stage,b:Clock,row:Shot,_table:Record<string,Shot>):Pose[]{
  painters[row.id](g,b);
  // The attention head group, the layer tower and the residual trunk have their own
  // object-level handoffs. For unrelated apparatus, clear the outgoing ink first.
  switch(row.id){
    case 'serving_two_bills_flops_and_hbm':
    case 'prefill_parallel_compute_bound':
    case 'mla_and_gemma4_per_layer_embeddings':
    case 'nope_and_2026_hybrid_stacks':
      dimFrom(g,0,tail(b));break;
    case 'ainslie_gqa_pareto_sweet_spot':
      dimFrom(g,0,tail(b,34,11));break;
  }
  if(row.id==='mla_and_gemma4_per_layer_embeddings') dimFrom(g,0,ease((b.frame-11)/15));

  return [g.pose];
}
