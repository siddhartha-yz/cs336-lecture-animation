import {believersObjective, conditionOnProblem, entropyFloor} from './distributions';
import {distantContext, hellaswagContinuation, lambadaMissingWord} from './endings';
import {alwaysOne, blackboxScoresQuestion, outputsVsBounds} from './evaluation';
import type {Clock, Scene, Stage} from './ink';
import {scoreOnlyAnswer, stanfordYear} from './stanford';
import {smoothSignal} from './training';

const scenes: Record<string, Scene> = {
  believers_objective: believersObjective,
  entropy_floor: entropyFloor,
  condition_on_problem: conditionOnProblem,
  stanford_year: stanfordYear,
  score_only_answer: scoreOnlyAnswer,
  lambada_missing_word: lambadaMissingWord,
  distant_context: distantContext,
  hellaswag_continuation: hellaswagContinuation,
  blackbox_scores_question: blackboxScoresQuestion,
  always_one: alwaysOne,
  outputs_vs_bounds: outputsVsBounds,
  smooth_signal: smoothSignal,
};

export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g,b);
