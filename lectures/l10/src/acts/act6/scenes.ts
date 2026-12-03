import {pruning, salientChannels} from './channels';
import {draftAndVerify, orderedChecks} from './drafting';
import {ease, type Painter} from './ink';
import {draftLength} from './length';
import {ratio, shortfall} from './probabilities';
import {bitWidth, roundingError, training} from './quantization';
import {bias, constantQuestion} from './responses';

const scenes: Record<string, Painter> = {
  fewer_bits_per_entry: bitWidth,
  learn_with_rounding_or_after: training,
  where_rounding_error_goes: roundingError,
  which_channels_deserve_precision: salientChannels,
  cut_first_then_heal: pruning,
  always_one_hundred: constantQuestion,
  constant_can_be_a_bias: bias,
  checking_beats_generating: draftAndVerify,
  score_together_accept_in_order: orderedChecks,
  proposal_target_ratio: ratio,
  replace_from_the_shortfall: shortfall,
  how_far_to_draft: draftLength,
};

export const paintAct6: Painter = (g,b) => {
  const draw = scenes[b.row.id];
  draw(g,b);
  // The compositor carries geometry across a 26-frame join. Change the units
  // in the gap between inscriptions so a new axis cannot cut through old type.
  const enter = ease((b.frame-23)/18), leave = ease((b.row.frames-1-b.frame)/22);
  if(enter===1 && leave===1) return;
  for(const m of g.items) {
    if(m.kind!=='text') continue;
    const track = m.role!=='anchor';
    const tick = m.value==='0' || m.value==='1';
    const carryIn = draw===bitWidth || draw===bias || draw===pruning ||
      (draw===orderedChecks && track) || (draw===shortfall && tick);
    const carryOut = draw===constantQuestion || draw===draftLength ||
      (draw===draftAndVerify && track) || (draw===ratio && tick);
    m.a *= (carryIn ? 1 : enter) * (carryOut ? 1 : leave);
  }
};
