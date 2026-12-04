import type {Scene} from './geometry';
import {opinion, demographics, owls} from './opinion';
import {experts, unanimous, accuracy} from './judgment';
import {lawyer, ranks} from './evaluation';
import {zephyr, frontier, selfTraining} from './training';
import {lengthBias} from './length';

const scenes: Record<string, Scene> = {
  opinion_distributions_move: opinion,
  demographics_are_a_clue: demographics,
  owls_without_the_word: owls,
  experts_notice_different_errors: experts,
  unanimous_raters_question: unanimous,
  agreement_is_not_accuracy: accuracy,
  when_a_lawyer_is_needed: lawyer,
  rank_correlation_is_not_pair_accuracy: ranks,
  zephyr_seven_billion: zephyr,
  catching_up_and_pushing_out: frontier,
  constitutional_self_training: selfTraining,
  length_can_buy_wins: lengthBias,
};

export const paintAct5: Scene = (g,b) => scenes[b.row.id](g,b);
