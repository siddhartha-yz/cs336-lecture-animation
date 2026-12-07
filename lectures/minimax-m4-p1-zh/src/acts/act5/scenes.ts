import {schedule, memory, ultra} from './pipeline';
import {balance, branchOverlap} from './balance';
import {stall, prefetch} from './prefetch';
import {lostTime, telemetry, replay} from './telemetry';
import {recovery, bridge} from './recovery';
import type {Clock, Stage, Painter} from './kit';

const scenes:Record<string,Painter> = {
  decoupled_vit_combined_1f1b_fig7a: schedule,
  selective_recompute_over_offload: memory,
  ultraep_async_weight_and_dma_fig7b: ultra,
  vit_three_tier_load_balance_fig8: balance,
  magisparse_cp_dual_branch_overlap_fig9: branchOverlap,
  moe_stall_kl_prefetch_question: stall,
  kl_backward_prefetch_fig10_reveal: prefetch,
  cluster_failure_tlost_eq18: lostTime,
  three_layer_telemetry_stack: telemetry,
  llm_agent_and_mgraph_whatif: replay,
  fast_recovery_devshm_async_ckpt: recovery,
  training_to_inference_bridge: bridge,
};
export const paintAct5 = (g:Stage,b:Clock) => scenes[b.row.id](g,b);
