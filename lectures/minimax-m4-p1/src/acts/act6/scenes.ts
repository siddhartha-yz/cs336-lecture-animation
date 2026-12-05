import {type Draw, type Stage, type Clock} from './kit';
import {fabric, softmax, gemm} from './serving';
import {hierarchy, planner, asyncIO} from './mflashkv';
import {asymmetry, aggregate, epQuestion} from './afd';
import {crossover} from './crossover';
import {sharedExpert, powerWall} from './utilization';

const scenes:Record<string,Draw>={
  domestic_supernode_landscape:fabric,
  speculative_online_softmax_10pct:softmax,
  standalone_indexer_and_fused_tp_gemm:gemm,
  mflashkv_ssd_hierarchy_fig11:hierarchy,
  mflashkv_early_fetch_dedup_4kib:planner,
  mflashkv_gpu_driven_async_io:asyncIO,
  afd_colocation_asymmetry_eq19:asymmetry,
  afd_aggregation_math_eq20:aggregate,
  why_not_ep32_question:epQuestion,
  ep16_combine_crossover_fig12_paper:crossover,
  afd_shared_expert_fusion_int8:sharedExpert,
  eliminated_stalls_hit_power_wall_bridge:powerWall,
};
export const paintAct6=(g:Stage,b:Clock)=>scenes[b.row.id](g,b);
