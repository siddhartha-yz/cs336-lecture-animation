import type {Scene} from './matrices';
import {hiddenWidth, columnShards, localGelu} from './columns';
import {gatherAndCat, surgery, adjoints, rowContraction} from './collectives';
import {pairingQuestion, megatronPair} from './megatron';
import {criticalPath, nvlinkDomain, depthNext} from './traffic';

const scenes: Record<string, Scene> = {
  cutting_along_width_tensor_parallelism_idea: hiddenWidth,
  column_sharding_params_1024_by_256: columnShards,
  local_matmul_and_free_elementwise_gelu: localGelu,
  all_gather_and_cat_for_next_layer: gatherAndCat,
  intrusive_model_surgery_vs_ddp_modularity: surgery,
  tp_backward_duality_all_gather_to_reduce_scatter: adjoints,
  row_parallel_linear_inner_contraction: rowContraction,
  megatron_mlp_halving_collectives_q: pairingQuestion,
  megatron_column_then_row_zero_middle_sync: megatronPair,
  tp_per_layer_activation_traffic_calculation: criticalPath,
  why_tp_must_stay_inside_nvlink_domain: nvlinkDomain,
  beyond_single_node_need_for_depth_sharding: depthNext,
};

export const paintAct5: Scene = (g,b) => scenes[b.row.id](g,b);
