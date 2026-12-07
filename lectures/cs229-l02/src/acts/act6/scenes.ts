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
  "l02_51_design_matrix_and_y":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A6S01","60 fps"),
  "l02_52_vectorized_residuals_cost":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A6S02","60 fps"),
  "l02_53_expand_quadratic_four_terms":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A6S03","60 fps"),
  "l02_54_four_line_trace_derivative":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A6S04","60 fps"),
  "l02_55_normal_equations_closed_form":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A6S05","60 fps"),
  "l02_56_column_space_projection_3d":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A6S06","60 fps"),
  "l02_57_singular_xtx_question":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A6S07","Question ?"),
  "l02_58_redundancy_and_pinv_reveal":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A6S08","60 fps"),
  "l02_59_gd_vs_normal_tradeoff":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A6S09","60 fps"),
  "l02_60_lecture_synthesis_closing":(g,b)=>placeholder(g,b,"CS229-L02 \u00b7 A6S10","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
