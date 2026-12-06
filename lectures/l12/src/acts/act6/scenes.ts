import {Clock, Stage, ease, type Painter} from './geometry';
import {gridQuestion, yellowRectangle} from './arc-grids';
import {humanPrior, reasoningModels, reasoningWithoutFacts} from './reasoning';
import {interactivePuzzles} from './interactive';
import {crashTest, policyTaxonomy} from './benchmarks';
import {refusalRobustness, twoUses} from './dual-use';
import {riskDirection, situatedRisk} from './context';

const scenes: Record<string, Painter> = {
  reasoning_without_facts: reasoningWithoutFacts,
  grid_prediction_question: gridQuestion,
  yellow_rectangle: yellowRectangle,
  reasoning_models_arrive: reasoningModels,
  interactive_puzzles: interactivePuzzles,
  human_prior: humanPrior,
  crash_test_and_refusal: crashTest,
  policy_taxonomy: policyTaxonomy,
  refusal_robustness: refusalRobustness,
  situated_risk: situatedRisk,
  risk_direction: riskDirection,
  two_uses: twoUses,
};

export function paintAct6(g: Stage, b: Clock) {
  scenes[b.row.id](g, b);
  // The old geometry clears before new lettering appears. The two grid shots
  // keep their aligned labels through the hold and directly into the reveal.
  const carry = b.row.id === 'yellow_rectangle' || b.row.id === 'reasoning_without_facts';
  const enter = carry ? 1 : ease((b.frame - 19) / 22);
  const exit = b.row.kind === 'question' ? 1 : ease((b.remaining - 1) / 22);
  const a = enter * exit;
  if (a === 1) return;
  for (const mark of g.items) if (mark.kind === 'text' || mark.kind === 'tex') mark.a *= a;
}
