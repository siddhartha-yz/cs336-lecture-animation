import {ease} from '../../stage';
import {type Scene} from './ink';
import {gridPrediction, reasoningWithoutFacts, yellowRectangle} from './rectangle';
import {humanPrior, interactivePuzzles, reasoningModels} from './reasoning';
import {crashTestAndRefusal, policyTaxonomy} from './safety';
import {refusalRobustness, riskDirection, situatedRisk, twoUses} from './risk';

const scenes: Record<string, Scene> = {
  reasoning_without_facts: reasoningWithoutFacts,
  grid_prediction_question: gridPrediction,
  yellow_rectangle: yellowRectangle,
  reasoning_models_arrive: reasoningModels,
  interactive_puzzles: interactivePuzzles,
  human_prior: humanPrior,
  crash_test_and_refusal: crashTestAndRefusal,
  policy_taxonomy: policyTaxonomy,
  refusal_robustness: refusalRobustness,
  situated_risk: situatedRisk,
  risk_direction: riskDirection,
  two_uses: twoUses,
};

const rowLabels = new Set(['Pair A','Pair B','Input A','Output A']);
const questionLabels = new Set(['Pair A','Pair B','Test','待补图格','Missing output']);

export const paintAct6: Scene = (g, b) => {
  const {id, frames, cues} = b.row;
  scenes[id](g, b);
  // The compositor dissolves geometry for 26 frames. Unrelated type clears its
  // old axes first; the identical pair indices and the held question keep their ink.
  const entry = ease((b.frame-cues.opening-25)/18);
  const exit = ease((frames-1-b.frame)/Math.max(1,frames-1-cues.lastWord));
  const first = id === 'reasoning_without_facts', question = id === 'grid_prediction_question';
  const reveal = id === 'yellow_rectangle';
  for (const mark of g.items) {
    if (mark.kind !== 'text') continue;
    const carryIn = first || (question && rowLabels.has(mark.value)) || (reveal && questionLabels.has(mark.value));
    const carryOut = question || (first && rowLabels.has(mark.value)) || id === 'two_uses';
    mark.a *= (carryIn ? 1 : entry) * (carryOut ? 1 : exit);
  }
};
