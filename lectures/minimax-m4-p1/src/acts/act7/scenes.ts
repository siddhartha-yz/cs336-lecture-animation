import type {Clock, Scene, Stage} from './kit';
import {ablation, energy, fork, powerWall} from './power';
import {allReduce, dedicatedIndexer, persistentChain} from './megakernel';
import {contextExtension, pretraining, trajectories} from './training';
import {bridge, synthesis} from './finale';

const scenes: Record<string, Scene> = {
  power_wall_and_dual_timescales: powerWall,
  power_externality_10pct_ablation: ablation,
  power_throttling_paradox_question: fork,
  accept_throttling_and_energy_tuning_reveal: energy,
  fast_megaengine_persistent_chain: persistentChain,
  in_kernel_16b_epoch_allreduce: allReduce,
  dedicated_rank0_indexer_fig13: dedicatedIndexer,
  pretraining_68_layer_24k_wsd: pretraining,
  midtraining_trajectory_pipeline_six_verticals: trajectories,
  midtraining_three_stage_24k_192k_1m: contextExtension,
  part1_co_design_synthesis: synthesis,
  bridge_to_part2_rl_scaling: bridge,
};
export const paintAct7 = (g: Stage, b: Clock) => scenes[b.row.id](g,b);
