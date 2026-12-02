import {Clock,Stage,type Pose} from '../../stage';
import type {Shot} from '../../timeline';
import {spikes,bridge} from './bookends';
import {chokepoints,shift,zloss} from './partition';
import {growth,collapse,cure} from './attention';
import {lineage,softcap,ablation} from './evidence';
import {evolution} from './map';

const scenes:Record<string,(g:Stage,b:Clock)=>void|Pose[]>={
  million_dollar_loss_spikes:spikes,
  anatomy_of_two_softmax_chokepoints:chokepoints,
  output_softmax_shift_overparameterization:shift,
  devlin_z_loss_derivation:zloss,
  attention_logit_growth_crisis:growth,
  attention_entropy_collapse_and_zero_grads_q:collapse,
  qk_norm_sprinkle_rmsnorm:cure,
  vit22b_chameleon_idefics_lineage:lineage,
  gemma_logit_soft_capping_tanh:softcap,
  nvidia_ablation_qknorm_vs_softcap:ablation,
  norm_evolution_full_map:evolution,
  bridge_training_to_deployment:bridge,
};
export function paintAct6(g:Stage,b:Clock,row:Shot,_table:Record<string,Shot>):Pose[]|null{
  return scenes[row.id](g,b)??[g.pose];
}
