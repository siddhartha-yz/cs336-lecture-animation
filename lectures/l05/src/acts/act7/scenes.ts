import type {ActPainter} from '../../stage';
import {materialize,coupling,threePasses} from './traffic';
import {riddle,rescale,accumulate} from './online';
import {onChip,loopOrder,ioCost} from './memory';
import {backward,synthesis,closing} from './finale';
import type {Draw} from './ink';
import {handoff} from './joins';

const scenes: Record<string,Draw>={
  standard_attention_quadratic_hbm_disaster:materialize,
  why_global_softmax_blocks_naive_tiling:coupling,
  safe_softmax_three_pass_bottleneck:threePasses,
  online_softmax_rescaling_riddle_q:riddle,
  milakov_gimelshein_exact_exponential_update:rescale,
  fusing_pv_into_online_output_accumulator:accumulate,
  flashattention_sram_tile_walkthrough:onChip,
  flashattention_1_vs_2_loop_order_and_warps:loopOrder,
  subquadratic_hbm_io_and_linear_memory:ioCost,
  backward_pass_recomputation_faster_with_more_flops:backward,
  beyond_cargo_culting_hardware_aware_design:synthesis,
  closing_handoff_to_lecture_6_triton:closing,
};

export const paintAct7: ActPainter=(g,b,row)=>{
  scenes[row.id](g,b);
  handoff(g,b);
  return [g.pose];
};
