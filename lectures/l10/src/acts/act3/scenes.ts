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
  "four_workloads_one_notation":(g,b)=>placeholder(g,b,"L10 \u00b7 A3S01","60 fps"),
  "three_projections_same_rows":(g,b)=>placeholder(g,b,"L10 \u00b7 A3S02","60 fps"),
  "feedforward_byte_ledger":(g,b)=>placeholder(g,b,"L10 \u00b7 A3S03","60 fps"),
  "reuse_across_tokens_and_users":(g,b)=>placeholder(g,b,"L10 \u00b7 A3S04","60 fps"),
  "prefill_has_two_axes":(g,b)=>placeholder(g,b,"L10 \u00b7 A3S05","60 fps"),
  "who_supplies_the_batch":(g,b)=>placeholder(g,b,"L10 \u00b7 A3S06","60 fps"),
  "queries_meet_their_histories":(g,b)=>placeholder(g,b,"L10 \u00b7 A3S07","60 fps"),
  "attention_without_score_spill":(g,b)=>placeholder(g,b,"L10 \u00b7 A3S08","60 fps"),
  "cancel_to_two_lengths":(g,b)=>placeholder(g,b,"L10 \u00b7 A3S09","60 fps"),
  "can_more_users_help_attention":(g,b)=>placeholder(g,b,"L10 \u00b7 A3S10","Question ?"),
  "weights_shared_histories_private":(g,b)=>placeholder(g,b,"L10 \u00b7 A3S11","60 fps"),
  "the_slowest_quadrant":(g,b)=>placeholder(g,b,"L10 \u00b7 A3S12","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
