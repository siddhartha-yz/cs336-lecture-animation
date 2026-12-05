import {Clock, Stage, ease, type Draw} from './ink';
import {routes, guesses, difficulty} from './curation';
import {residual, gradient} from './objective';
import {bill, geometry, reward} from './length';
import {schedule, oracle, strings, judge} from './verifier';

const scenes:Record<string,Draw>={
  another_route_to_reasoning: routes,
  eight_guesses_without_thinking: guesses,
  hard_enough_to_learn: difficulty,
  square_the_optimality_gap: residual,
  different_route_same_baseline: gradient,
  tokens_are_an_inference_bill: bill,
  geometry_without_a_second_chance: geometry,
  no_prize_for_a_short_failure: reward,
  retiring_mastered_problems: schedule,
  a_test_needs_an_oracle: oracle,
  equivalence_is_not_string_matching: strings,
  a_model_inside_the_verifier: judge,
};

export function paintAct5(g:Stage,b:Clock) {
  scenes[b.row.id](g,b);
  const enter=ease(b.frame/31);
  const exit=b.row.kind==='question'?1:ease((b.remaining-1)/33);
  for(const mark of g.items)mark.a*=enter*exit;
}
