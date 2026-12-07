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
  "s11_thought_experiment_protocol":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A2S01","60 fps"),
  "s12_two_independent_randomness_sources":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A2S02","60 fps"),
  "s13_no_realizability_assumption_needed":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A2S03","60 fps"),
  "s14_irreducible_noise_question":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A2S04","Question ?"),
  "s15_peeling_off_sigma_squared":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A2S05","60 fps"),
  "s16_long_run_average_predictor":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A2S06","60 fps"),
  "s17_add_and_subtract_hbar":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A2S07","60 fps"),
  "s18_three_term_identity":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A2S08","60 fps"),
  "s19_changing_procedure_changes_hbar":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A2S09","60 fps"),
  "s20_dev_set_and_bridge_to_regularization":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A2S10","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
