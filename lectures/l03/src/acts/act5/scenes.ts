import {Clock, Stage, ease, type Pose} from '../../stage';
import type {Shot} from '../../timeline';
import {config, ffn, t5, basin} from './widths';
import {heads, aspect, parallel} from './geometry';
import {vocab, singlePass} from './corpus';
import {gapPlot, cooldown, coupling} from './decay';
import type {Painter} from './marks';

const painters:Record<string,Painter>={
  instantiating_hyperparameter_wall:config,
  ffn_multiplier_4x_267x_35x:ffn,
  t5_64x_hubris_and_v11_retreat:t5,
  kaplan_flat_basin_1_to_10:basin,
  multi_head_conservation_rule:heads,
  aspect_ratio_100_sweet_spot:aspect,
  tay_scale_efficiently_tp_vs_pp:parallel,
  vocab_30k_to_200k_and_bits_per_byte:vocab,
  single_pass_overfitting_paradox_q:singlePass,
  weight_decay_not_regularizer_on_yx:gapPlot,
  weight_decay_lr_cooldown_synergy:cooldown,
  act5_basins_vs_couplings:coupling,
};

export function paintAct5(g:Stage,b:Clock,row:Shot,_table:Record<string,Shot>):Pose[]|null {
  const draw=painters[row.id];
  if(!draw)return null;
  draw(g,b);
  // Only the three changes of apparatus marked in the edit breathe through
  // black. The other cuts (notably the two loss plots) retain shared marks.
  const clear=row.cues.clear, enter=row.cues.enter;
  const a=(clear===undefined?1:1-ease((b.frame-clear)/12))*
    (enter===undefined?1:ease((b.frame-enter)/12));
  if(a<1)for(const m of g.items)m.a*=a;
  return [g.pose];
}
