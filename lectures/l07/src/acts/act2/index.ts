import type {Scene} from './bench';
import {coordinates,networks,broadcast,scatter,gather} from './routing';
import {reduce,allGather,reduceScatter} from './reductions';
import {question,identity} from './identity';
import {transpose} from './transpose';
import {lexicon} from './lexicon';

const scenes:Record<string,Scene>={
  why_1980s_collectives_beat_point_to_point:networks,
  world_size_and_rank_coordinates:coordinates,
  broadcast_one_to_all_checkpoint_init:broadcast,
  scatter_slicing_across_ranks:scatter,
  gather_inverse_concatenation:gather,
  reduce_associative_aggregation:reduce,
  all_gather_every_rank_gets_full_tensor:allGather,
  reduce_scatter_sum_and_shard_simultaneously:reduceScatter,
  collective_decomposition_and_ring_cost_q:question,
  all_reduce_equals_reduce_scatter_plus_all_gather:identity,
  all_to_all_distributed_transpose_and_moe:transpose,
  three_rule_collective_vocabulary_summary:lexicon,
};
export const paintAct2:Scene=(g,b)=>scenes[b.row.id](g,b);
