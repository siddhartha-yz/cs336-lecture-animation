import {Clock, Stage, ease, type Painter} from './ink';
import {exciseCritic, peerFan, promptGroups} from './sampling';
import {standardize, zeroGroup} from './normalization';
import {freshQuestion, gradientAlive, referenceRatio} from './policy';
import {blueprint, filterOrPush, gradePlacement} from './feedback';
import {mathAblation} from './ablation';

const scenes: Record<string, Painter> = {
  five_expected_six_observed: exciseCritic,
  ten_other_attempts: peerFan,
  group_before_averaging: promptGroups,
  measure_in_group_units: standardize,
  fresh_rollout_clip_question: freshQuestion,
  ratio_one_gradient_alive: gradientAlive,
  the_reference_still_matters: referenceRatio,
  one_return_many_tokens: blueprint,
  all_tied_on_zero: zeroGroup,
  keep_only_successes: filterOrPush,
  where_to_put_a_grade: gradePlacement,
  read_the_math_ablation: mathAblation,
};

export const paintAct2: Painter = (g: Stage, b: Clock) => {
  scenes[b.row.id](g,b);
  const enter=ease(b.frame/27);
  const exit=b.row.kind==='question'?1:ease((b.remaining-1)/27);
  for(const mark of g.items) mark.a *= enter*exit;
};

