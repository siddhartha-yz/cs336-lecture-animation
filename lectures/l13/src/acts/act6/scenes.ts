import type {Clock, Stage} from '../../stage';
import type {Painter} from './drafting';
import {controlledTraining, prefilters, rawPool} from './controlled';
import {choosePositive, positivePair, relativeBoundary} from './fasttext';
import {scalePressure, survivingTokens, twoClassifiers} from './supply';
import {nestedInventory, repeatReads, rewritePages} from './accounting';

const painters: Record<string, Painter> = {
  hold_training_fixed: controlledTraining,
  pool_not_budget: rawPool,
  before_the_score: prefilters,
  choose_positive: choosePositive,
  positive_pair: positivePair,
  negative_is_relative: relativeBoundary,
  what_survives: survivingTokens,
  more_than_a_cutoff: scalePressure,
  two_classifiers: twoClassifiers,
  rewrite_not_drop: rewritePages,
  subset_not_sum: nestedInventory,
  epochs_count_twice: repeatReads,
};

export function paintAct6(g: Stage, b: Clock) {
  painters[b.row.id](g,b);
}
