import {type Scene} from './drawing';
import {sequence, experts} from './sharding';
import {overlap, transformer} from './backward';
import {mappingQuestion, mappingReveal} from './topology';
import {shardingPrograms} from './compiler';
import {triad, trades} from './triad';
import {assignment} from './assignment';
import {ambition, handoff} from './finale';

const scenes: Record<string, Scene> = {
  fourth_axis_sequence_and_context_parallelism: sequence,
  fifth_axis_expert_parallelism_and_all_to_all: experts,
  overlapping_backward_compute_with_async_grad_hooks: overlap,
  full_transformer_bookkeeping_attention_and_norms: transformer,
  mapping_3d_parallelism_to_cluster_topology_q: mappingQuestion,
  canonical_3d_4d_hierarchy_tp_inside_pp_fsdp_outside: mappingReveal,
  imperative_pytorch_vs_declarative_jax_gspmd_levanter: shardingPrograms,
  grand_unification_recompute_store_communicate_triad: triad,
  reinterpreting_ddp_fsdp_tp_on_the_triad: trades,
  assignment_two_systems_preview: assignment,
  why_hierarchy_is_permanent_hardware_vs_ambition: ambition,
  handoff_to_lecture_eight_tatsu_deep_dive: handoff,
};

export const paintAct7: Scene = (g, b) => scenes[b.row.id](g, b);
