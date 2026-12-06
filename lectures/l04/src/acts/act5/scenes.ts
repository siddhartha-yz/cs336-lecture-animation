import type {Pose} from '../../stage';
import type {Shot} from '../../timeline';
import {type Scene,Stage,Clock,ease} from './ink';
import {coarse,hybridity} from './coarse';
import {budget,segmentation,shared} from './slicing';
import {ablation,crosscheck} from './evidence';
import {replication} from './parallel';
import {normalization,affinity} from './gates';
import {blueprint,collapse} from './blueprint';

const scenes:Record<string,Scene>={
  coarse_moe_gshard_mixtral:coarse,
  knowledge_hybridity_and_redundancy:hybridity,
  iso_budget_slicing_question:budget,
  fine_grained_segmentation_reveal:segmentation,
  shared_experts_isolation_reveal:shared,
  deepseekmoe_ablation_evidence:ablation,
  olmoe_scientific_crosscheck:crosscheck,
  shared_expert_gpu_replication:replication,
  router_normalization_mechanics:normalization,
  deepseek_v3_sigmoid_affinity:affinity,
  deepseekmoe_industry_blueprint:blueprint,
  act5_bridge_to_collapse:collapse,
};

export function paintAct5(g:Stage,b:Clock,row:Shot,_table:Record<string,Shot>):Pose[]{
  scenes[row.id](g,b);
  // Paper clears to true black; let the next plot and lettering enter over 24 frames.
  // Elsewhere the shared story compositor dissolves the marks (and owns the silent clock).
  const paper=row.id==='deepseekmoe_ablation_evidence';
  const afterPaper=row.id==='olmoe_scientific_crosscheck';
  const opacity=paper?ease((b.remaining-1)/24):afterPaper?ease(b.frame/24):1;
  // Hold the final question untouched; new lettering waits until the old geometry settles.
  const letters=(paper||afterPaper)?1:ease((b.frame-9)/20);
  for(const m of g.items){
    m.a*=opacity;
    if(m.kind==='text'||m.kind==='tex'){
      m.a*=letters;
      if(m.kind==='text'&&/[\u3400-\u9fff]/.test(m.value))m.rise=Math.min(m.rise,letters,opacity);
    }
  }
  return [g.pose];
}
