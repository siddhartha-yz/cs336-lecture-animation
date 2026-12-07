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
  "l06_11_multinomial_joint_likelihood":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A2S01","60 fps"),
  "l06_12_multinomial_mle_meaning":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A2S02","60 fps"),
  "l06_13_multinomial_vs_bernoulli_contrast":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A2S03","60 fps"),
  "l06_14_oov_and_unk_token":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A2S04","60 fps"),
  "l06_15_multinomial_laplace_question":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A2S05","Question ?"),
  "l06_16_multinomial_laplace_answer":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A2S06","60 fps"),
  "l06_17_quick_and_dirty_engineering":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A2S07","60 fps"),
  "l06_18_word_embeddings_and_nonlinear_need":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A2S08","60 fps"),
  "l06_19_high_dim_lift_motivation":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A2S09","60 fps"),
  "l06_20_svm_roadmap_and_turnkey":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A2S10","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
