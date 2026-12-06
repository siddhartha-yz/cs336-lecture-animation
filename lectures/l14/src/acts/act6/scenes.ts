import {ease, type Clock, type Stage, type Scene} from './ink';
import {weights, swarm, search} from './optimization';
import {choices, evalBias, methods} from './design';
import {question, leaps} from './extrapolation';
import {mismatch, simulate, rounding} from './scarcity';
import {webDomains} from './web';

const scenes: Record<string,Scene> = {
  mixtures_to_measure: weights,
  small_model_swarm: swarm,
  regression_search: search,
  choose_the_swarm: choices,
  code_or_poetry: evalBias,
  proxy_table: methods,
  best_prediction_question: question,
  two_leaps: leaps,
  proxy_without_scarcity: mismatch,
  simulate_epoching: simulate,
  rounding_away: rounding,
  domains_inside_web: webDomains,
};
export function paintAct6(g: Stage,b: Clock) {
  scenes[b.row.id](g,b);
  const enter=ease(b.frame/32);
  const leave=b.row.kind==='question'?1:ease((b.remaining-1)/32);
  for(const mark of g.items) mark.a *= enter*leave;
}
