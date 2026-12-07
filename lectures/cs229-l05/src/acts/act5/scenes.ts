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
  "l05_41_text_classification_motivation":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A5S01","60 fps"),
  "l05_42_vocabulary_feature_vector":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A5S02","60 fps"),
  "l05_43_curse_of_exponential_params":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A5S03","60 fps"),
  "l05_44_chain_rule_and_nb_assumption":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A5S04","60 fps"),
  "l05_45_conditional_vs_marginal_indep":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A5S05","60 fps"),
  "l05_46_nb_parameters_linear_savings":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A5S06","60 fps"),
  "l05_47_nb_joint_mle_counting":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A5S07","60 fps"),
  "l05_48_nb_prediction_and_speed":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A5S08","60 fps"),
  "l05_49_discretizing_continuous_features":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A5S09","60 fps"),
  "l05_50_unseen_word_crash_question":(g,b)=>placeholder(g,b,"CS229-L05 \u00b7 A5S10","Question ?"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
