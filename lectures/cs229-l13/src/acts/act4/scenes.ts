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
  "s31_summer_2020_playground_origin":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A4S01","60 fps"),
  "s32_coining_foundation_models":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A4S02","60 fps"),
  "s33_two_phases_massive_unlabeled":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A4S03","60 fps"),
  "s34_unlimited_downstream_tasks":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A4S04","60 fps"),
  "s35_few_shot_and_zero_shot":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A4S05","60 fps"),
  "s36_representation_learning_phi":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A4S06","60 fps"),
  "s37_domain_specific_to_omni":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A4S07","60 fps"),
  "s38_linear_probing_formulation":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A4S08","60 fps"),
  "s39_finetuning_same_loss_question":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A4S09","Question ?"),
  "s40_millions_of_global_minima":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A4S10","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
