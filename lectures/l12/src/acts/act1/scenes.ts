import {billion, reversal, webtext} from './benchmarks';
import {type Draw} from './ink';
import {choice, index, price, router} from './measurements';
import {normalize, probability} from './perplexity';
import {behavior, question, score} from './training';

const scenes: Record<string, Draw> = {
  behavior_before_data: behavior,
  score_shapes_training: score,
  what_would_count: question,
  index_aggregates: index,
  price_second_axis: price,
  choice_and_usage: choice,
  router_sample: router,
  probability_of_corpus: probability,
  normalize_per_token: normalize,
  one_billion_words: billion,
  webtext_changes_split: webtext,
  small_corpus_reversal: reversal,
};

export const paintAct1: Draw = (g, b) => scenes[b.row.id](g, b);
