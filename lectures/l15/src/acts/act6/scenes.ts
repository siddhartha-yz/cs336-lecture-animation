import type {ActPainter} from '..';
import type {Painter} from './geometry';
import {bandit, preference, tether, gradient} from './policy';
import {rollouts, snapshots, region, clip} from './updates';
import {question, pair} from './preference-pair';
import {tilt, inverse} from './derivation';

const painters: Record<string, Painter> = {
  one_prompt_one_action: bandit,
  a_score_difference_predicts_choice: preference,
  the_fixed_reference: tether,
  log_probability_trick: gradient,
  why_reuse_rollouts: rollouts,
  correct_for_the_sampling_policy: snapshots,
  local_trust_region: region,
  clip_the_incentive: clip,
  can_a_good_tag_replace_ppo: question,
  both_sides_of_a_pair: pair,
  tilt_the_reference: tilt,
  invert_for_implied_reward: inverse,
};

export const paintAct6: ActPainter = (g, b, row) => painters[row.id](g, b);
