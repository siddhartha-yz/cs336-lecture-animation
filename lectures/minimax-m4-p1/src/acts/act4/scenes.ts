import type {Clock, Stage} from './kit';
import {myth, intensity, sfuWall} from './roofline';
import {question, reveal, atomics} from './traversal';
import {gatherTile, pageFit, packedKeys} from './tiles';
import {throughput, fourKnobs, clusterBridge} from './bench';

const scenes: Record<string, (g: Stage, b: Clock) => void> = {
  fewer_tokens_not_faster_myth: myth,
  q_kv_head_ratio_intensity_eq11_12: intensity,
  sfu_exponential_wall_dh256_eq13: sfuWall,
  backward_traversal_order_question: question,
  q_outer_vs_kv_outer_ratio_eq14_16_reveal: reveal,
  shared_kv_atomic_cut_eq17: atomics,
  decoupled_logical_vs_compute_tiles: gatherTile,
  ssd_4kib_page_alignment_magic: pageFit,
  topk_65536_32bit_packed_keys: packedKeys,
  msa2_kernel_throughput_fig6_paper: throughput,
  roofline_lessons_four_knobs: fourKnobs,
  kernel_to_cluster_training_bridge: clusterBridge,
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
