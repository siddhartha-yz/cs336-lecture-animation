import type {Clock, Pose, Stage} from '../../stage';
import type {Shot} from '../../timeline';
import type {Painter} from './ink';
import {bottleneck,decouple,obstacles} from './capacity';
import {scaling,openEvidence,alternatives} from './evidence';
import {counterfactual,assignments,consensus} from './routing';
import {linearRouter,lexicon,granularity} from './linear';

const painters:Record<string,Painter>={
  dense_ffn_compute_bottleneck:bottleneck,
  moe_4x_params_1x_flops_reveal:decouple,
  shazeer_to_switch_scaling_laws:scaling,
  olmoe_2x_and_qwen_industry_wave:openEvidence,
  why_moe_adoption_lagged:obstacles,
  sparse_training_bandit_question:counterfactual,
  routing_assignment_paradigms:assignments,
  olmoe_token_choice_consensus:consensus,
  hash_and_rl_bandit_alternatives:alternatives,
  linear_router_equation_walkthrough:linearRouter,
  debunking_semantic_expert_myth:lexicon,
  handoff_to_expert_sizing:granularity,
};

export function paintAct4(g:Stage,b:Clock,row:Shot,_table:Record<string,Shot>):Pose[]{
  painters[row.id](g,b);
  // Keep the two actual match cuts intact. At a change of apparatus the old
  // inscriptions retire first, followed by the detailed geometry. The shared
  // mark-aware dissolve takes over the remaining silhouette. Never dim the held question.
  if(row.kind!=='question'&&row.id!=='dense_ffn_compute_bottleneck'&&
     row.id!=='routing_assignment_paradigms'&&row.id!=='handoff_to_expert_sizing'){
    const words=b.exit(.43),structure=.16+.84*b.exit(.28);
    if(words<1)for(const m of g.items)m.a*=(m.kind==='text'||m.kind==='tex')?words:structure;
  }else if(row.id==='routing_assignment_paradigms'&&b.frame<26){
    const enter=b.intro(26/60);
    for(const m of g.items)m.a*=enter;
  }
  return [g.pose];
}
