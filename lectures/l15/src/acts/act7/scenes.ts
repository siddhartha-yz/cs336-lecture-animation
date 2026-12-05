import {type Painter} from './geometry';
import {cancel, loss, gradient} from './preference';
import {outerLoop, variants, ranking} from './training';
import {divergence, brake, diversity} from './rewards';
import {confidence, calibration} from './calibration';
import {close} from './closing';

const scenes: Record<string, Painter> = {
  same_prompt_cancels_offset: cancel,
  the_dpo_loss: loss,
  the_error_weights_the_pair: gradient,
  llama_outer_loop: outerLoop,
  variants_treat_length_differently: variants,
  no_universal_optimizer_ranking: ranking,
  when_the_proxy_keeps_rising: divergence,
  distance_acts_as_a_brake: brake,
  diversity_can_disappear: diversity,
  does_confidence_mean_correctness: confidence,
  calibration_after_rlhf: calibration,
  closing_end: close,
};

export const paintAct7: Painter = (g, b) => scenes[b.row.id](g,b);
