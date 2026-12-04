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
  "choose_the_inputs":(g,b)=>placeholder(g,b,"L11 \u00b7 A4S01","60 fps"),
  "grid_is_made_of_runs":(g,b)=>placeholder(g,b,"L11 \u00b7 A4S02","60 fps"),
  "slice_one_billion":(g,b)=>placeholder(g,b,"L11 \u00b7 A4S03","60 fps"),
  "two_cross_sections":(g,b)=>placeholder(g,b,"L11 \u00b7 A4S04","60 fps"),
  "batch_follows_the_tokens":(g,b)=>placeholder(g,b,"L11 \u00b7 A4S05","60 fps"),
  "two_signs_for_the_rate":(g,b)=>placeholder(g,b,"L11 \u00b7 A4S06","60 fps"),
  "do_not_promote_a_sign":(g,b)=>placeholder(g,b,"L11 \u00b7 A4S07","60 fps"),
  "check_transfer_to_experts":(g,b)=>placeholder(g,b,"L11 \u00b7 A4S08","60 fps"),
  "change_the_corpus":(g,b)=>placeholder(g,b,"L11 \u00b7 A4S09","60 fps"),
  "walk_the_joint_path":(g,b)=>placeholder(g,b,"L11 \u00b7 A4S10","60 fps"),
  "use_the_law_or_search":(g,b)=>placeholder(g,b,"L11 \u00b7 A4S11","Question ?"),
  "check_your_regime":(g,b)=>placeholder(g,b,"L11 \u00b7 A4S12","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
