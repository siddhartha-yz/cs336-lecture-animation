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
  "s41_downstream_adaptation_problem":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A5S01","60 fps"),
  "s42_in_context_concatenation":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A5S02","60 fps"),
  "s43_mystery_tilde_addition_example":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A5S03","60 fps"),
  "s44_opaque_abc_to_support_triage":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A5S04","60 fps"),
  "s45_structured_json_demonstrations":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A5S05","60 fps"),
  "s46_teaching_by_subtle_examples":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A5S06","60 fps"),
  "s47_icl_without_gradients_question":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A5S07","Question ?"),
  "s48_frozen_weights_and_biomedical_limit":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A5S08","60 fps"),
  "s49_zero_shot_prompting_and_gpt3_shift":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A5S09","60 fps"),
  "s50_emergence_distillation_segue":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A5S10","60 fps"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
