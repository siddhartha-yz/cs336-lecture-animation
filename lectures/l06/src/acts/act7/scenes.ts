import type {Clock,Pose,Stage} from '../../stage';
import {ease} from '../../stage';
import type {Shot} from '../../timeline';
import type {Painter} from './ink';
import {rowSum,blocksAndTiles} from './rows';
import {naive,tiled,epilogue} from './matmul';
import {orderQuestion,orderReveal} from './cache';
import {attention,autograd} from './attention';
import {spectrum,synthesis,closing} from './finale';

const painters:Record<string,Painter>={
  baby_tiling_iterative_row_sum_kernel:rowSum,
  blocks_vs_tiles_and_online_softmax_bridge:blocksAndTiles,
  naive_matmul_constant_arithmetic_intensity:naive,
  globally_naive_locally_idealized_tiled_matmul:tiled,
  triton_matmul_2d_pointers_and_epilogue_fusion:epilogue,
  l2_cache_tile_ordering_riddle_q:orderQuestion,
  ninety_vs_fifty_four_blocks_l2_swizzling_reveal:orderReveal,
  assembling_flashattention2_for_assignment2:attention,
  custom_torch_autograd_function_forward_backward:autograd,
  kernel_dsl_landscape_thunderkittens_cute_ptx:spectrum,
  percy_grand_synthesis_single_gpu_mastery:synthesis,
  closing_handoff_to_lecture7_multi_gpu:closing,
};

export function paintAct7(g:Stage,b:Clock,row:Shot):Pose[]{
  const shot=painters[row.id];
  shot(g,b);
  // Clear the ivory plate through black. The riddle, by contrast, holds
  // its geometry AND type across the whole cut: it is the same experiment.
  const paperIn=shot===autograd||shot===spectrum;
  const paperOut=shot===attention||shot===autograd;
  const sheet=(paperIn?ease(b.frame/24):1)*(paperOut?ease((b.remaining-1)/24):1);
  const typeIn=shot===orderReveal||shot===rowSum?1:ease((b.frame-8)/16);
  const typeOut=shot===orderQuestion||shot===closing?1:ease((b.remaining-1)/16);
  for(const m of g.items)m.a*=sheet*(m.kind==='text'?typeIn*typeOut:1);
  return [g.pose];
}
