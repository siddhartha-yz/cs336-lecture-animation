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
  "l06_01_lecture_roadmap":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A1S01","60 fps"),
  "l06_02_bernoulli_nb_recap":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A1S02","60 fps"),
  "l06_03_unseen_word_zero_over_zero":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A1S03","60 fps"),
  "l06_04_stanford_football_laplace":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A1S04","60 fps"),
  "l06_05_laplace_general_and_nb":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A1S05","60 fps"),
  "l06_06_discretizing_continuous_features":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A1S06","60 fps"),
  "l06_07_bernoulli_loses_word_counts":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A1S07","60 fps"),
  "l06_08_multinomial_event_representation":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A1S08","60 fps"),
  "l06_09_cosmetically_same_different_meaning":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A1S09","60 fps"),
  "l06_10_position_invariance_and_params":(g,b)=>placeholder(g,b,"CS229-L06 \u00b7 A1S10","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
