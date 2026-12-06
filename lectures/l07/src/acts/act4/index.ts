import {testbed, slicing, replicas} from './batch';
import {allReduce, boundaries, memoryWall} from './ddp';
import {question, zeroTwo, fsdp} from './sharding';
import {ledger} from './ledger';
import {loop} from './loop';
import {criticalBatch} from './critical-batch';
import {ease, type Scene} from './ink';

const scenes: Record<string, Scene> = {
  deep_mlp_testbed_and_three_sharding_axes: testbed,
  ddp_data_parallel_slicing_across_four_ranks: slicing,
  ddp_replicated_params_and_local_forward_backward: replicas,
  ddp_single_line_all_reduce_elegance: allReduce,
  ddp_batch_constraints_and_transformer_modularity: boundaries,
  ddp_redundant_memory_wall_80gb_oom: memoryWall,
  sharding_optimizer_via_decomposition_q: question,
  zero_stage1_stage2_intervening_inside_all_reduce: zeroTwo,
  zero_stage3_fsdp_sharding_weights_too: fsdp,
  ddp_vs_zero_vs_fsdp_memory_and_comm_ledger: ledger,
  hand_coded_fsdp_mlp_loop_walkthrough: loop,
  when_data_parallelism_hits_critical_batch_wall: criticalBatch,
};
export const paintAct4: Scene = (g, b) => {
  scenes[b.row.id](g, b);
  // Fade the ink on each side of the paper's 12 + 12 frame change of ground.
  const open = b.head ? ease((b.frame-b.head)/12) : 1;
  const close = b.row.black_tail ? ease((b.tail-1-b.frame)/12) : 1;
  if (open*close<1) for (const mark of g.items) mark.a *= open*close;
};
