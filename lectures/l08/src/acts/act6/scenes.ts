import {type Painter, ease} from './ink';
import {batchBudget, hardwareDomains, strategyMatrix} from './tradeoffs';
import {batchCrossover, overlapThreshold} from './roofline';
import {fitReplica, megatronRules, scaleReplicas} from './decisions';
import {recomputeQuestion, recomputeReveal} from './recompute';
import {loopedWeights} from './reuse';
import {caseCompass} from './compass';

const scenes: Record<string, Painter> = {
  no_strictly_dominant_strategy_matrix: strategyMatrix,
  batch_size_budget_resource_accounting: batchBudget,
  bandwidth_hierarchy_to_axis_mapping: hardwareDomains,
  compute_to_comm_roofline_derivation: overlapThreshold,
  fsdp_batch_shrink_crossover_curve: batchCrossover,
  three_step_decision_tree_step1_fit_memory: fitReplica,
  three_step_decision_tree_step2_scale_dp: scaleReplicas,
  megatron_five_golden_rules_checklist: megatronRules,
  recomputation_utilization_paradox_question: recomputeQuestion,
  recomputation_to_batch_size_reveal: recomputeReveal,
  looped_transformer_fsdp_qa_insight: loopedWeights,
  act6_bridge_to_frontier_case_studies: caseCompass,
};

const axes = new Set(['Relative MFU','Per-GPU batch tokens  ·  log scale','0','1']);
const tree = new Set(['Fit in HBM','W + activations','Replicate','ZeRO-1/2  ·  FSDP','Accumulate','Microbatches M']);

export const paintAct6: Painter = (g,b) => {
  const draw = scenes[b.row.id];
  draw(g,b);
  // Clear lettering before a different instrument occupies the same slot.
  // Matching axes, tree labels and the entire held apparatus carry across the shared join.
  const enter = draw !== strategyMatrix && draw !== recomputeReveal && b.frame < 32;
  const leave = draw !== recomputeQuestion && draw !== caseCompass && b.remaining <= 18;
  if (!enter && !leave) return;
  const alpha = enter ? ease((b.frame-10)/21) : ease((b.remaining-1)/17);
  for (const m of g.items) {
    if (m.kind !== 'text') {
      if (enter && draw!==batchCrossover && draw!==scaleReplicas) m.a *= ease((b.frame-9)/17);
      continue;
    }
    if (((enter && draw===batchCrossover) || (leave && draw===overlapThreshold)) && axes.has(m.value)) continue;
    if (((enter && draw===scaleReplicas) || (leave && draw===fitReplica)) && tree.has(m.value)) continue;
    m.a *= alpha;
  }
};
