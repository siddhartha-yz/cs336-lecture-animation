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
  "l03_11_why_squared_error_hook":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A2S01","60 fps"),
  "l03_12_noise_generative_model":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A2S02","60 fps"),
  "l03_13_gaussian_iid_assumption":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A2S03","60 fps"),
  "l03_14_conditional_density_tube":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A2S04","60 fps"),
  "l03_15_semicolon_frequentist_note":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A2S05","60 fps"),
  "l03_16_likelihood_vs_probability":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A2S06","60 fps"),
  "l03_17_mle_and_log_transform":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A2S07","60 fps"),
  "l03_18_log_likelihood_algebra":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A2S08","60 fps"),
  "l03_19_sigma_role_question":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A2S09","Question ?"),
  "l03_20_mle_equals_least_squares":(g,b)=>placeholder(g,b,"CS229-L03 \u00b7 A2S10","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
