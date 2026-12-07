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
  "s41_joint_optimization_nonlinearity":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A5S01","60 fps"),
  "s42_random_head_distorts_features":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A5S02","60 fps"),
  "s43_lp_ft_two_stage_protocol":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A5S03","60 fps"),
  "s44_why_lp_ft_preserves_ood":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A5S04","60 fps"),
  "s45_why_change_billions_overkill":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A5S05","60 fps"),
  "s46_choosing_subset_vs_low_rank":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A5S06","60 fps"),
  "s47_lora_matrix_factorization":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A5S07","60 fps"),
  "s48_lora_parameter_count_50x":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A5S08","60 fps"),
  "s49_lora_zero_init_full_rank":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A5S09","60 fps"),
  "s50_lora_compute_myth_question":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A5S10","Question ?"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
