import {Clock, Stage, ease} from './ink';
import {lastRollout, moveOrCut, staleness, weightLoop} from './parallel';
import {boundedLength, expertIteration} from './trials';
import {fourStages, queryFilter, responseForms} from './qwen';
import {budgetCurves, partialTrace} from './budget';
import {fusionCost} from './fusion';

const scenes: Record<string, (g: Stage, b: Clock) => void> = {
  the_last_rollout_sets_the_clock: lastRollout,
  moving_work_or_cutting_it: moveOrCut,
  utilization_buys_staleness: staleness,
  weights_must_reach_the_sampler: weightLoop,
  performance_without_token_growth: boundedLength,
  why_not_expert_iteration: expertIteration,
  four_stages_one_teacher: fourStages,
  almost_four_thousand_queries: queryFilter,
  one_model_two_response_forms: responseForms,
  can_a_partial_trace_help: partialTrace,
  the_budget_curve: budgetCurves,
  the_cost_of_fusion: fusionCost,
};

export function paintAct6(g: Stage, b: Clock) {
  scenes[b.row.id](g, b);
  const paper = b.row.id === 'the_budget_curve';
  const enter = ease((b.frame - (paper ? 10 : 0)) / (paper ? 52 : 33));
  const exit = b.row.kind === 'question' ? 1 : ease((b.remaining - 1) / (paper ? 52 : 32));
  for (const mark of g.items) mark.a *= enter * exit;
}
