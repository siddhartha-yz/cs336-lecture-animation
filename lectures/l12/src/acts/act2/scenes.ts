import {Clock, Stage, ease} from './geometry';
import {believersObjective, conditionOnProblem, entropyFloor} from './distributions';
import {scoreOnlyAnswer, stanfordYear} from './tokens';
import {distantContext, lambadaMissingWord} from './cloze';
import {hellaSwagContinuation} from './continuations';
import {alwaysOne, blackboxQuestion} from './blackbox';
import {outputsVsBounds, smoothSignal} from './contracts';

const scenes: Record<string, (g: Stage, b: Clock) => void> = {
  believers_objective: believersObjective,
  entropy_floor: entropyFloor,
  condition_on_problem: conditionOnProblem,
  stanford_year: stanfordYear,
  score_only_answer: scoreOnlyAnswer,
  lambada_missing_word: lambadaMissingWord,
  distant_context: distantContext,
  hellaswag_continuation: hellaSwagContinuation,
  blackbox_scores_question: blackboxQuestion,
  always_one: alwaysOne,
  outputs_vs_bounds: outputsVsBounds,
  smooth_signal: smoothSignal,
};

export function paintAct2(g: Stage, b: Clock) {
  scenes[b.row.id](g, b);
  // Clear outgoing lettering before the common geometry dissolve. Keep the measured word
  // strip registered across shots 4–5 and the entire question legible throughout the hold.
  const enter = ease((b.frame - 12) / 22);
  const exit = b.row.kind === 'question' ? 1 : ease((b.remaining - 1) / 20);
  for (const mark of g.items) {
    if (mark.kind !== 'text' && mark.kind !== 'tex') continue;
    const word = mark.kind === 'text' && mark.role === 'sample' && mark.y === 430;
    const entering = word && b.row.id === 'score_only_answer' ? 1 : enter;
    const leaving = word && b.row.id === 'stanford_year' ? 1 : exit;
    mark.a *= entering * leaving;
  }
}
