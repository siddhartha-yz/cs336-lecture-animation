import {nestedCorpus, epochs} from './accounting';
import {choosePositive, positiveSources, relativeClass} from './examples';
import {clearForJoin, type Painter} from './geometry';
import {derivedTasks, twoReaders} from './models';
import {extractMore, retainedTokens} from './retention';
import {controlledTrial, filterGates, poolAndBudget} from './selection';

const scenes: Record<string, Painter> = {
  hold_training_fixed: controlledTrial,
  pool_not_budget: poolAndBudget,
  before_the_score: filterGates,
  choose_positive: choosePositive,
  positive_pair: positiveSources,
  negative_is_relative: relativeClass,
  what_survives: retainedTokens,
  more_than_a_cutoff: extractMore,
  two_classifiers: twoReaders,
  rewrite_not_drop: derivedTasks,
  subset_not_sum: nestedCorpus,
  epochs_count_twice: epochs,
};

const changesOfApparatus = new Set([
  'hold_training_fixed', 'negative_is_relative', 'more_than_a_cutoff', 'rewrite_not_drop', 'subset_not_sum',
]);

export const paintAct6: Painter = (g,b) => {
  scenes[b.row.id](g,b);
  if (changesOfApparatus.has(b.row.id)) clearForJoin(g,b);
};
