import {Clock,Stage,type Pose} from '../../stage';
import {ramp,P} from './ink';
import type {Shot} from '../../timeline';
import {twoStacks,history,survey,trilemma} from './origins';
import {postAnatomy,holdout,oneStep} from './residual';
import {highway,experiments} from './evidence';
import {growth,sandwich,inside} from './placements';
import type {Painter} from './ink';

const painters:Record<string,Painter>={
  inscrutable_architecture_trilemma:trilemma,
  vaswani_vs_assignment_one:twoStacks,
  empirical_survey_19_dense_to_2026:survey,
  historical_arc_gpt3_llama2_eras:history,
  post_norm_residual_block_anatomy:postAnatomy,
  lone_holdout_opt_350m:holdout,
  norm_one_step_q:oneStep,
  clean_residual_gradient_highway:highway,
  tears_warmup_and_gradient_spikes:experiments,
  pre_norm_activation_growth_tradeoff:growth,
  post_sublayer_and_sandwich_norm:sandwich,
  sprinkle_norms_heuristic:inside,
};
// Each cut between unrelated instruments has 12 outgoing + 12 incoming
// black frames. A hold never enters this fade: story.ts owns all 180 frames.
const resetsIn=new Set(['vaswani_vs_assignment_one','post_norm_residual_block_anatomy',
  'tears_warmup_and_gradient_spikes','pre_norm_activation_growth_tradeoff']);
const resetsOut=new Set(['inscrutable_architecture_trilemma','historical_arc_gpt3_llama2_eras',
  'clean_residual_gradient_highway','tears_warmup_and_gradient_spikes']);
export function paintAct1(g:Stage,b:Clock,row:Shot,table:Record<string,Shot>):Pose[]{
  const f=b.frame;
  if(row.id==='clean_residual_gradient_highway'&&f<56){
    const q=table.norm_one_step_q,old=new Stage();
    oneStep(old,new Clock(q,q.frames-1));
    const leave=1-ramp(f,2,21);
    for(const m of old.items){m.a*=leave;if(m.a>.001)g.items.push(m);}
    const bridge=ramp(f,3,16)*(1-ramp(f,34,20));
    for(const x of [378,1100])g.line([x,732,x,162],P.white,3.4,bridge,false,true);
    const next=new Stage();highway(next,b);const arrive=ramp(f,22,30);
    for(const m of next.items){m.a*=arrive;if(m.a>.001)g.items.push(m);}
  }else painters[row.id](g,b);
  const alpha=(resetsIn.has(row.id)?ramp(f,11,14):1)*
    (resetsOut.has(row.id)?ramp(row.frames-1-f,11,18):1);
  if(alpha<1)for(const m of g.items)m.a*=alpha;
  return [g.pose];
}
