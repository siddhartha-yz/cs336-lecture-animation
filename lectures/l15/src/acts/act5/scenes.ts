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
  "opinion_distributions_move":(g,b)=>placeholder(g,b,"L15 \u00b7 A5S01","60 fps"),
  "demographics_are_a_clue":(g,b)=>placeholder(g,b,"L15 \u00b7 A5S02","60 fps"),
  "owls_without_the_word":(g,b)=>placeholder(g,b,"L15 \u00b7 A5S03","60 fps"),
  "experts_notice_different_errors":(g,b)=>placeholder(g,b,"L15 \u00b7 A5S04","60 fps"),
  "unanimous_raters_question":(g,b)=>placeholder(g,b,"L15 \u00b7 A5S05","Question ?"),
  "agreement_is_not_accuracy":(g,b)=>placeholder(g,b,"L15 \u00b7 A5S06","60 fps"),
  "when_a_lawyer_is_needed":(g,b)=>placeholder(g,b,"L15 \u00b7 A5S07","60 fps"),
  "rank_correlation_is_not_pair_accuracy":(g,b)=>placeholder(g,b,"L15 \u00b7 A5S08","60 fps"),
  "zephyr_seven_billion":(g,b)=>placeholder(g,b,"L15 \u00b7 A5S09","60 fps"),
  "catching_up_and_pushing_out":(g,b)=>placeholder(g,b,"L15 \u00b7 A5S10","60 fps"),
  "constitutional_self_training":(g,b)=>placeholder(g,b,"L15 \u00b7 A5S11","60 fps"),
  "length_can_buy_wins":(g,b)=>placeholder(g,b,"L15 \u00b7 A5S12","60 fps"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
