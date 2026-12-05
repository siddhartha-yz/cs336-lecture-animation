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
  "what_made_r_one_reproducible":(g,b)=>placeholder(g,b,"L16 \u00b7 A4S01","60 fps"),
  "outcome_instead_of_step_labels":(g,b)=>placeholder(g,b,"L16 \u00b7 A4S02","60 fps"),
  "two_rules_on_v_three":(g,b)=>placeholder(g,b,"L16 \u00b7 A4S03","60 fps"),
  "one_sample_or_a_vote":(g,b)=>placeholder(g,b,"L16 \u00b7 A4S04","60 fps"),
  "the_wait_in_a_proof":(g,b)=>placeholder(g,b,"L16 \u00b7 A4S05","60 fps"),
  "the_base_can_already_reconsider":(g,b)=>placeholder(g,b,"L16 \u00b7 A4S06","60 fps"),
  "where_demonstrations_come_from":(g,b)=>placeholder(g,b,"L16 \u00b7 A4S07","60 fps"),
  "which_checkpoint_gets_the_data":(g,b)=>placeholder(g,b,"L16 \u00b7 A4S08","60 fps"),
  "teaching_a_smaller_model":(g,b)=>placeholder(g,b,"L16 \u00b7 A4S09","60 fps"),
  "why_steps_and_trees_dropped_out":(g,b)=>placeholder(g,b,"L16 \u00b7 A4S10","60 fps"),
  "which_lengths_drive_the_mean":(g,b)=>placeholder(g,b,"L16 \u00b7 A4S11","Question ?"),
  "split_correct_from_incorrect":(g,b)=>placeholder(g,b,"L16 \u00b7 A4S12","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
