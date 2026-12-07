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
  "s51_from_intuition_to_guarantees":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A6S01","60 fps"),
  "s52_two_lemmas_hoeffding_union":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A6S02","60 fps"),
  "s53_finite_hypothesis_uniform_convergence":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A6S03","60 fps"),
  "s54_erm_excess_risk_triangle":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A6S04","60 fps"),
  "s55_vc_uniform_convergence_plate":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A6S05","60 fps"),
  "s56_shattering_and_vc_dimension":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A6S06","60 fps"),
  "s57_vapnik_theorem_linear_scaling":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A6S07","60 fps"),
  "s58_unifying_classical_and_modern":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A6S08","60 fps"),
  "s59_practitioner_diagnostic_playbook":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A6S09","60 fps"),
  "s60_closing_and_horizon":(g,b)=>placeholder(g,b,"CS229-L07 \u00b7 A6S10","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
