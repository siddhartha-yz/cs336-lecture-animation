import {type Clock, type Stage, ease} from '../../stage';
import {promptWaits, generationInsideTraining} from './requests';
import {fourDays, readerAndAgent, inferenceEngines} from './workloads';
import {firstToken, twoRates} from './clocks';
import {missingPositions, knownAndUnknown} from './positions';
import {contractingDimension, batchDimension} from './tensors';
import {blockShapes} from './block';

const scenes: Record<string, (g: Stage, b: Clock) => void> = {
  prompt_waits_for_an_answer: promptWaits,
  generation_inside_training: generationInsideTraining,
  four_days_of_tokens: fourDays,
  reader_and_agent: readerAndAgent,
  where_inference_runs: inferenceEngines,
  first_visible_token: firstToken,
  two_rates_one_stream: twoRates,
  missing_sequence_axis: missingPositions,
  known_text_unknown_text: knownAndUnknown,
  red_dimension_disappears: contractingDimension,
  blue_dimension_survives: batchDimension,
  block_shapes_set_the_stage: blockShapes,
};

export function paintAct1(g: Stage, b: Clock) {
  scenes[b.row.id](g, b);
  // The compositor mixes geometry for 26 frames. Retire the old lettering before the
  // join. The question keeps its text, and the reveal inherits its registered token rows.
  const entry = b.row.id === 'known_text_unknown_text' ? 1 : ease((b.frame - 16) / 19);
  const keep = b.row.kind === 'question' || b.row.id === 'block_shapes_set_the_stage';
  const exit = keep ? 1 : ease((b.remaining - 1) / 19);
  const ink = entry * exit;
  if (ink < 1) for (const mark of g.items) if (mark.kind === 'text') mark.a *= ink;
}
