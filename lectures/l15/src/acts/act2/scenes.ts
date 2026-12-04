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
  "who_sets_the_tone":(g,b)=>placeholder(g,b,"L15 \u00b7 A2S01","60 fps"),
  "bullets_attract_preferences":(g,b)=>placeholder(g,b,"L15 \u00b7 A2S02","60 fps"),
  "flan_and_oasst_switch_rank":(g,b)=>placeholder(g,b,"L15 \u00b7 A2S03","60 fps"),
  "monopsony_reference":(g,b)=>placeholder(g,b,"L15 \u00b7 A2S04","60 fps"),
  "one_citation_two_lessons":(g,b)=>placeholder(g,b,"L15 \u00b7 A2S05","60 fps"),
  "correct_example_wrong_lesson":(g,b)=>placeholder(g,b,"L15 \u00b7 A2S06","Question ?"),
  "unknown_facts_generalize_badly":(g,b)=>placeholder(g,b,"L15 \u00b7 A2S07","60 fps"),
  "the_colon_commits":(g,b)=>placeholder(g,b,"L15 \u00b7 A2S08","60 fps"),
  "tail_knowledge_has_no_cutoff":(g,b)=>placeholder(g,b,"L15 \u00b7 A2S09","60 fps"),
  "reward_can_read_a_signal":(g,b)=>placeholder(g,b,"L15 \u00b7 A2S10","60 fps"),
  "calibration_requires_information":(g,b)=>placeholder(g,b,"L15 \u00b7 A2S11","60 fps"),
  "likelihood_penalizes_alternatives":(g,b)=>placeholder(g,b,"L15 \u00b7 A2S12","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
