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
  "continuation_is_not_control":(g,b)=>placeholder(g,b,"L15 \u00b7 A1S01","60 fps"),
  "capability_and_selection":(g,b)=>placeholder(g,b,"L15 \u00b7 A1S02","60 fps"),
  "what_labs_disclose":(g,b)=>placeholder(g,b,"L15 \u00b7 A1S03","60 fps"),
  "demonstrate_then_compare":(g,b)=>placeholder(g,b,"L15 \u00b7 A1S04","60 fps"),
  "three_sources_of_pairs":(g,b)=>placeholder(g,b,"L15 \u00b7 A1S05","60 fps"),
  "must_every_answer_be_right":(g,b)=>placeholder(g,b,"L15 \u00b7 A1S06","Question ?"),
  "what_bad_pairs_teach":(g,b)=>placeholder(g,b,"L15 \u00b7 A1S07","60 fps"),
  "enron_subject_at_the_end":(g,b)=>placeholder(g,b,"L15 \u00b7 A1S08","60 fps"),
  "highlights_inherit_the_dataset":(g,b)=>placeholder(g,b,"L15 \u00b7 A1S09","60 fps"),
  "alpaca_teacher_and_base":(g,b)=>placeholder(g,b,"L15 \u00b7 A1S10","60 fps"),
  "openassistant_counts_trees":(g,b)=>placeholder(g,b,"L15 \u00b7 A1S11","60 fps"),
  "nemotron_tool_beside_text":(g,b)=>placeholder(g,b,"L15 \u00b7 A1S12","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
