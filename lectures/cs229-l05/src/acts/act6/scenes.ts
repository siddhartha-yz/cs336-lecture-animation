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
  "l05_51_zero_over_zero_collapse":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A6S01","60 fps"),
  "l05_52_laplace_smoothing_card":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A6S02","60 fps"),
  "l05_53_laplace_properties_and_simplex":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A6S03","60 fps"),
  "l05_54_neurips_rescued_walkthrough":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A6S04","60 fps"),
  "l05_55_bernoulli_event_model_review":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A6S05","60 fps"),
  "l05_56_multinomial_event_model":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A6S06","60 fps"),
  "l05_57_multinomial_mle_and_laplace":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A6S07","60 fps"),
  "l05_58_bernoulli_vs_multinomial_text":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A6S08","60 fps"),
  "l05_59_generative_vs_discriminative_panorama":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A6S09","60 fps"),
  "l05_60_closing_and_svm_preview":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A6S10","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
