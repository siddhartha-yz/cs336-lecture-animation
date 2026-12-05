import {contract, finiteGroup, zeroBias} from './baselines';
import {correction, lengthWeights, rulers} from './divisors';
import {dilution, losingProof, pairedTrends} from './answers';
import {bernoulli, outlier, solvability} from './difficulty';
import {ease, type Draw} from './ink';

const scenes: Record<string, Draw> = {
  what_a_baseline_promises: contract,
  why_the_score_sums_to_zero: zeroBias,
  whose_reward_is_in_the_mean: finiteGroup,
  subtracting_is_not_dividing: rulers,
  one_length_per_response: lengthWeights,
  two_divisors_removed: correction,
  stretch_a_losing_answer: losingProof,
  diluting_the_penalty: dilution,
  read_length_and_reward_together: pairedTrends,
  binary_rewards_have_a_shape: bernoulli,
  a_rare_exception_not_a_tie: outlier,
  reachable_problems: solvability,
};

export const paintAct3: Draw = (g,b) => {
  const first = g.items.length;
  scenes[b.row.id](g,b);
  const enter = ease(b.frame/32);
  const exit = b.row.kind==='question' ? 1 : ease((b.remaining-1)/32);
  for(const mark of g.items.slice(first)) mark.a *= enter*exit;
};
