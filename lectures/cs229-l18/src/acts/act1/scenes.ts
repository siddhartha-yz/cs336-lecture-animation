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
  "s01_quarter_finale_roadmap":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A1S01","60 fps"),
  "s02_expected_return_objective":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A1S02","60 fps"),
  "s03_expectation_gradient_trap":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A1S03","60 fps"),
  "s04_reinforce_log_derivative":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A1S04","60 fps"),
  "s05_weighted_likelihood_intuition":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A1S05","60 fps"),
  "s06_zero_expected_score_lemma":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A1S06","60 fps"),
  "s07_causality_proof_plate":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A1S07","60 fps"),
  "s08_tower_property_clarification":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A1S08","60 fps"),
  "s09_reward_to_go_intuition":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A1S09","60 fps"),
  "s10_baseline_invariance_setup":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A1S10","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
