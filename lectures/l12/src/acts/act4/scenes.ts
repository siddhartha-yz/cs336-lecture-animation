import {ease, type Clock, type Scene, type Stage} from './geometry';
import {salad, anonymous} from './arena';
import {ratings, sparse} from './ratings';
import {visitors, preferenceQuestion, styleBalance} from './preference';
import {referenceJudge, lengthBias} from './alpaca';
import {metric, wildBench, direction} from './validation';

const scenes: Record<string, Scene> = {
  beet_salad: salad,
  two_anonymous_answers: anonymous,
  ratings_from_votes: ratings,
  visitors_are_a_sample: visitors,
  preference_question: preferenceQuestion,
  pleasant_or_correct: styleBalance,
  sparse_match_graph: sparse,
  alpaca_reference: referenceJudge,
  length_reward: lengthBias,
  metric_for_a_metric: metric,
  wildbench_checklist: wildBench,
  direction_not_absolute: direction,
};

export function paintAct4(g: Stage, b: Clock) {
  scenes[b.row.id](g,b);
  // Let old lettering clear before the 26-frame shared dissolve. The question
  // keeps its final text, board position and answer slips throughout the hold.
  const enter=ease((b.frame-14)/21);
  const textEnter=b.row.id==='pleasant_or_correct'?ease((b.frame-25)/21):enter;
  const exit=b.row.kind==='question'?1:ease((b.remaining-1)/21);
  for (const mark of g.items) {
    if (mark.kind==='text' || mark.kind==='tex') mark.a*=textEnter*exit;
    else mark.a*=(.18+.82*enter)*(.24+.76*exit);
  }
}
