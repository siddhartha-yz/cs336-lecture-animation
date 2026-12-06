import {type Clock, type Stage, type Pose, ease} from '../../stage';
import type {Shot} from '../../timeline';
import type {Painter} from './ink';
import {executable, generationsBench, memory} from './hardware';
import {execution, whyBlocks, warps} from './execution';
import {riddle, answer} from './occupancy';
import {banks, coalescing} from './transactions';
import {waves, panorama} from './panorama';

const painters: Record<string,Painter> = {
  from_gpu_concepts_to_live_kernels: executable,
  gpu_generations_a100_h100_b200: generationsBench,
  sm_sram_registers_l1_l2_hierarchy: memory,
  execution_hierarchy_threads_blocks_grids: execution,
  why_thread_blocks_exist: whyBlocks,
  warps_divergence_and_zero_cost_switching: warps,
  register_occupancy_riddle_q: riddle,
  eighteen_percent_occupancy_and_coarsening: answer,
  shared_memory_32_way_bank_conflicts: banks,
  hbm_memory_coalescing_cache_lines: coalescing,
  wave_quantization_148_sms_tail_effect: waves,
  three_workloads_five_implementations_map: panorama,
};

export function paintAct1(g:Stage,b:Clock,row:Shot):Pose[]{
  painters[row.id](g,b);
  // Let the outgoing labels read to the end of their line, then give the
  // next diagram a clear text plane inside story.ts's 26-frame dissolve.
  // The register ledger, in contrast, stays in place over question → answer.
  const carryIn=row.id==='eighteen_percent_occupancy_and_coarsening';
  const carryOut=row.kind==='question';
  const incoming=carryIn?1:ease((b.frame-10)/19);
  const outgoing=carryOut?1:ease((row.frames-1-b.frame)/19);
  if(incoming*outgoing<1)for(const m of g.items)if(m.kind==='text')m.a*=incoming*outgoing;
  return [g.pose];
}
