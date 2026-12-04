import {type Scene, ease} from './ink';
import {languageGate, oneLabel, mathGate, mathThresholds} from './filters';
import {positiveExamples, educationalCode, humanevalSteps, talkPageLabels} from './examples';
import {oneCutoff} from './budget';
import {epochTurn, broaderPool, confidenceAndCost} from './runs';

const scenes: Record<string, Scene> = {
  language_gate: languageGate,
  one_label: oneLabel,
  math_gate: mathGate,
  math_thresholds: mathThresholds,
  positive_examples: positiveExamples,
  educational_code: educationalCode,
  humaneval_steps: humanevalSteps,
  talk_page_labels: talkPageLabels,
  one_cutoff: oneCutoff,
  epoch_turn: epochTurn,
  broader_pool: broaderPool,
  confidence_and_cost: confidenceAndCost,
};

export const paintAct2: Scene = (g, b) => {
  scenes[b.row.id](g, b);
  if (b.frame < 46 && !['language_gate', 'epoch_turn', 'broader_pool', 'confidence_and_cost'].includes(b.row.id)) {
    for (const mark of g.items) {
      if (mark.kind === 'text') mark.a *= ease((b.frame - 26) / 20);
    }
  }
  // Give the incoming words a clear surface at a change of apparatus.
  // The held question carries intact, as do the axes across all three experiment shots.
  if (b.remaining > 20 || b.row.kind === 'question' || b.row.id === 'confidence_and_cost') return;
  const sameGraph = b.row.id === 'epoch_turn' || b.row.id === 'broader_pool';
  for (const mark of g.items) {
    if (mark.kind === 'text' && (!sameGraph || mark.y === 104)) mark.a *= ease((b.remaining - 1) / 19);
  }
};
