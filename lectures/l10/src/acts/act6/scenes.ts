import {Clock, Stage, ease} from './apparatus';
import {payload, trainingRoutes, errorPush} from './quantization';
import {activationChannels} from './awq';
import {pruneAndHeal, constantQuestion, foldBias} from './pruning';
import {checkVsGenerate, draftPipeline} from './verification';
import {acceptRatio, positiveResidual} from './sampling';
import {draftLength} from './policy';

const scenes: Record<string, (g: Stage, b: Clock) => void> = {
  fewer_bits_per_entry: payload,
  learn_with_rounding_or_after: trainingRoutes,
  where_rounding_error_goes: errorPush,
  which_channels_deserve_precision: activationChannels,
  cut_first_then_heal: pruneAndHeal,
  always_one_hundred: constantQuestion,
  constant_can_be_a_bias: foldBias,
  checking_beats_generating: checkVsGenerate,
  score_together_accept_in_order: draftPipeline,
  proposal_target_ratio: acceptRatio,
  replace_from_the_shortfall: positiveResidual,
  how_far_to_draft: draftLength,
};

export function paintAct6(g: Stage, b: Clock) {
  scenes[b.row.id](g, b);
  // The compositor borrows the outgoing last pose for its 26-frame join. Give
  // unrelated labels separate exits and entrances; keep the question intact.
  const entering = ease((b.frame - 25) / 20);
  const leaving = b.row.kind === 'question' ? 1 : ease((b.remaining - 1) / 20);
  for (const m of g.items) {
    if (m.kind === 'text') m.a *= entering * leaving;
  }
}
