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
  "qwen_reuses_a_search":(g,b)=>placeholder(g,b,"L11 \u00b7 A3S01","60 fps"),
  "count_the_active_experts":(g,b)=>placeholder(g,b,"L11 \u00b7 A3S02","60 fps"),
  "read_sparsity_at_fixed_compute":(g,b)=>placeholder(g,b,"L11 \u00b7 A3S03","60 fps"),
  "forty_eight_is_a_ratio":(g,b)=>placeholder(g,b,"L11 \u00b7 A3S04","60 fps"),
  "hunyuan_holds_sparsity":(g,b)=>placeholder(g,b,"L11 \u00b7 A3S05","60 fps"),
  "llama_changes_the_target":(g,b)=>placeholder(g,b,"L11 \u00b7 A3S06","60 fps"),
  "compute_to_answer_loss":(g,b)=>placeholder(g,b,"L11 \u00b7 A3S07","60 fps"),
  "loss_to_accuracy":(g,b)=>placeholder(g,b,"L11 \u00b7 A3S08","60 fps"),
  "minimax_compares_attention":(g,b)=>placeholder(g,b,"L11 \u00b7 A3S09","60 fps"),
  "comparable_is_enough":(g,b)=>placeholder(g,b,"L11 \u00b7 A3S10","60 fps"),
  "what_about_posttraining":(g,b)=>placeholder(g,b,"L11 \u00b7 A3S11","Question ?"),
  "coverage_is_an_open_question":(g,b)=>placeholder(g,b,"L11 \u00b7 A3S12","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
