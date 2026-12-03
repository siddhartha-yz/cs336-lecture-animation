import type {Clock, Stage} from '../../stage';
import {metricForMetric, wildBench} from './agreement';
import {alpacaReference, lengthReward} from './alpaca';
import {ratings, visitors} from './arena';
import {sparseGraph} from './graph';
import {direction} from './judges';
import {ease, type Scene} from './marks';
import {pleasantOrCorrect, preferenceQuestion} from './preference';
import {beetSalad, twoAnswers} from './prompt';

const scenes: Record<string,Scene> = {
  beet_salad: beetSalad,
  two_anonymous_answers: twoAnswers,
  ratings_from_votes: ratings,
  visitors_are_a_sample: visitors,
  preference_question: preferenceQuestion,
  pleasant_or_correct: pleasantOrCorrect,
  sparse_match_graph: sparseGraph,
  alpaca_reference: alpacaReference,
  length_reward: lengthReward,
  metric_for_a_metric: metricForMetric,
  wildbench_checklist: wildBench,
  direction_not_absolute: direction,
};

// Keep the identification on the physical object that survives the shared 26-frame dissolve.
// Retire other lettering before the next layout occupies the same space.
const fragments = ['beet salad','herbs','work well','won’t'];
const criteria = ['c₁(q)','c₂(q)','cₖ(q)','⋮'];
const incoming: Record<string,string[]> = {
  two_anonymous_answers: fragments,
  pleasant_or_correct: ['A','B'],
  wildbench_checklist: ['0.98'],
  direction_not_absolute: criteria,
};
const outgoing: Record<string,string[]> = {
  beet_salad: fragments,
  metric_for_a_metric: ['0.98'],
  wildbench_checklist: criteria,
};
const changesApparatus = new Set(['visitors_are_a_sample','sparse_match_graph','alpaca_reference']);

export function paintAct4(g: Stage, b: Clock) {
  const {id,kind,frames} = b.row;
  scenes[id](g,b);
  const enter = ease((b.frame-24)/17);
  const leave = kind==='question' || id==='direction_not_absolute' ? 1 : ease((frames-1-b.frame)/23);
  const structure = changesApparatus.has(id) ? .18+.82*ease((frames-1-b.frame)/32) : 1;
  if (enter===1 && leave===1 && structure===1) return;
  for (const m of g.items) {
    if (m.kind==='text') {
      if (!incoming[id]?.includes(m.value)) m.a *= enter;
      if (!outgoing[id]?.includes(m.value)) m.a *= leave;
    } else {
      m.a *= structure;
    }
  }
}
