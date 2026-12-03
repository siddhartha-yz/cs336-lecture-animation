import {Clock, Stage} from '../../stage';
import {label, lanes} from '../../instruments';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;
function placeholder(g: Stage, b: Clock, anchor: string, qty: string) {
  label(g, anchor, qty);
  lanes(g, b, [
    ['Input', ['A', 'B', 'C'], P.cyan],
    ['State', ['X', 'Y', 'Z'], P.gold],
    ['Output', ['P', 'Q', 'R'], P.green],
  ], 1);
}
const scenes: Record<string, Draw> = {
  "fewer_bits_per_entry":(g,b)=>placeholder(g,b,"L10 \u00b7 A6S01","60 fps"),
  "learn_with_rounding_or_after":(g,b)=>placeholder(g,b,"L10 \u00b7 A6S02","60 fps"),
  "where_rounding_error_goes":(g,b)=>placeholder(g,b,"L10 \u00b7 A6S03","60 fps"),
  "which_channels_deserve_precision":(g,b)=>placeholder(g,b,"L10 \u00b7 A6S04","60 fps"),
  "cut_first_then_heal":(g,b)=>placeholder(g,b,"L10 \u00b7 A6S05","60 fps"),
  "always_one_hundred":(g,b)=>placeholder(g,b,"L10 \u00b7 A6S06","Question ?"),
  "constant_can_be_a_bias":(g,b)=>placeholder(g,b,"L10 \u00b7 A6S07","60 fps"),
  "checking_beats_generating":(g,b)=>placeholder(g,b,"L10 \u00b7 A6S08","60 fps"),
  "score_together_accept_in_order":(g,b)=>placeholder(g,b,"L10 \u00b7 A6S09","60 fps"),
  "proposal_target_ratio":(g,b)=>placeholder(g,b,"L10 \u00b7 A6S10","60 fps"),
  "replace_from_the_shortfall":(g,b)=>placeholder(g,b,"L10 \u00b7 A6S11","60 fps"),
  "how_far_to_draft":(g,b)=>placeholder(g,b,"L10 \u00b7 A6S12","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
