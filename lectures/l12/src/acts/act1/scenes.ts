import {Clock, Stage, ease, type Painter} from './drafting';
import {behavior, feedback, fourSignals} from './training';
import {indexBundle, pricePlane} from './index-price';
import {twoLedgers, router} from './traffic';
import {corpusMass, normalize} from './likelihood';
import {billionWord, webText, reversal} from './benchmarks';

const scenes: Record<string, Painter> = {
  behavior_before_data: behavior,
  score_shapes_training: feedback,
  what_would_count: fourSignals,
  index_aggregates: indexBundle,
  price_second_axis: pricePlane,
  choice_and_usage: twoLedgers,
  router_sample: router,
  probability_of_corpus: corpusMass,
  normalize_per_token: normalize,
  one_billion_words: billionWord,
  webtext_changes_split: webText,
  small_corpus_reversal: reversal,
};

export function paintAct1(g: Stage, b: Clock) {
  scenes[b.row.id](g, b);
  // Retire lettering before the shared compositor blends different apparatus.
  // The four signals, complete question and caption stay on screen for the entire hold.
  const entrance = b.row.id === 'behavior_before_data' ? 1 : ease((b.frame - 25) / 15);
  const exit = b.row.kind === 'question' ? 1 : ease((b.remaining - 1) / 18);
  const opacity = entrance * exit;
  if (opacity < 1) {
    const sameTape = (b.row.id === 'probability_of_corpus' && exit < 1)
      || (b.row.id === 'normalize_per_token' && entrance < 1);
    for (const mark of g.items) {
      if ((mark.kind === 'text' && !(sameTape && /^x[₁₂₃₄₅]$/u.test(mark.value)))
        || (mark.kind === 'tex' && !(sameTape && /^x_[1-5]$/.test(mark.latex)))) mark.a *= opacity;
    }
  }
}
