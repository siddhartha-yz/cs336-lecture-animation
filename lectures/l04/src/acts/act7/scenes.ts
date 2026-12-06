import type {Clock,Pose,Stage} from '../../stage';
import type {Shot} from '../../timeline';
import {type Painter,ease} from './ink';
import {parallel,latent} from './systems';
import {mystery,dropping} from './batch';
import {stability,finetune} from './evidence';
import {upcycle,lineage} from './experts';
import {mla,prediction} from './attention';
import {anatomy,closing} from './finale';

const scenes:Record<string,Painter>={
  expert_parallelism_scaling_axis:parallel,
  nemotron3_latent_moe_compression:latent,
  batch_nondeterminism_question:mystery,
  token_dropping_to_megablocks_reveal:dropping,
  st_moe_fp32_and_z_loss:stability,
  finetuning_overfitting_and_fixes:finetune,
  sparse_upcycling_history_and_shift:upcycle,
  deepseek_v1_v2_v3_lineage:lineage,
  deepseek_v3_mla_decoupled_rope:mla,
  deepseek_v3_multi_token_prediction:prediction,
  frontier_transformer_anatomy_2026:anatomy,
};
export function paintAct7(g:Stage,b:Clock,row:Shot,_table:Record<string,Shot>):Pose[]{
  if(row.id==='unit1_finale_handoff_to_l05')return closing(g,b);
  scenes[row.id](g,b);
  // story.ts blends geometry at cuts. Retire inscriptions before unrelated
  // apparatus replaces them; keep the question and the final match cut intact.
  if(row.kind!=='question'&&row.id!=='frontier_transformer_anatomy_2026'){
    const tail=ease((b.remaining-1)/27);
    if(tail<1)for(const m of g.items)m.a*=(m.kind==='text'||m.kind==='tex')?tail:.22+.78*tail;
  }
  return [g.pose];
}
