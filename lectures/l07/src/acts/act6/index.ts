import type {Scene} from './ink';
import {depth, handoff, crossNode} from './layers';
import {relay, idleArea, sliceQuestion, microBatches} from './bubbles';
import {codeTrace, overlap} from './execution';
import {gpipe, oneForwardOneBackward} from './memory';
import {threeAxes} from './comparison';

const scenes: Record<string, Scene> = {
  cutting_along_depth_pipeline_parallelism_idea: depth,
  point_to_point_send_and_recv_handoff: handoff,
  why_pp_tolerates_slow_cross_node_and_wan_links: crossNode,
  naive_whole_batch_serial_relay_disaster: relay,
  seventy_five_percent_pipeline_bubble_anatomy: idleArea,
  micro_batch_slicing_and_bubble_formula_q: sliceQuestion,
  micro_batch_assembly_line_and_exact_bubble_fraction: microBatches,
  tracing_lecture08_pipeline_code_line_by_line: codeTrace,
  gpipe_all_forward_activation_memory_spike: gpipe,
  one_f_one_b_schedule_capping_memory_at_w: oneForwardOneBackward,
  blocking_send_recv_vs_async_isend_irecv: overlap,
  three_axis_comparison_ddp_tp_pp: threeAxes,
};

export const paintAct6: Scene = (g, b) => scenes[b.row.id](g, b);
