import type {Pose} from '../../stage';
import type {Shot} from '../../timeline';
import {Stage, Clock, type Scene, ease, beat} from './ink';
import {avalanche, ablation, noise} from './collapse';
import {staircase, switchLoss, gradient, dilemma} from './calculus';
import {devices, bypass, thermostat} from './bias';
import {primitive, bridge} from './synthesis';

const painters:Record<string,Scene>={
  rich_get_richer_avalanche:avalanche,
  olmoe_two_expert_collapse_proof:ablation,
  noisy_topk_stochastic_history:noise,
  discrete_balance_gradient_question:staircase,
  switch_auxiliary_loss_construction:switchLoss,
  exact_gradient_equilibrium_reveal:gradient,
  interference_dilemma_alpha:dilemma,
  deepseek_v2_device_comm_balance:devices,
  deepseek_v3_aux_loss_free_reveal:bypass,
  online_bias_thermostat_and_guard:thermostat,
  universal_topk_balance_pattern:primitive,
  act6_bridge_to_systems_finale:bridge,
};
export function paintAct6(g:Stage,b:Clock,row:Shot,_table:Record<string,Shot>):Pose[] {
  // For the two full resets, the last 12 frames and the first 12 frames are pure black.
  // Other cuts use the shared mark-aware dissolve. The question hold is owned by story.ts.
  const reset=row.handoff?.kind==='reset';
  const alpha=(reset?beat(b,'resume',18):1)*(row.cues.clear===undefined?1:1-beat(b,'clear',18));
  if(alpha>0){
    painters[row.id](g,b);
    const rise=ease((b.frame-(reset?row.cues.resume:0))/27);
    for(const m of g.items){
      m.a*=alpha;
      if(m.kind==='text'||m.kind==='tex'){
        if(m.kind==='text'&&/[\u3400-\u9fff]/.test(m.value))m.rise=Math.min(m.rise,rise);
        if(row.handoff?.kind==='carry')m.a*=ease((b.frame-10)/18);
      }
    }
  }
  return [g.pose];
}
