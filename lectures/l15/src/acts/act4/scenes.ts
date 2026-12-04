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
  "imitate_a_distribution":(g,b)=>placeholder(g,b,"L15 \u00b7 A4S01","60 fps"),
  "optimize_an_outcome":(g,b)=>placeholder(g,b,"L15 \u00b7 A4S02","60 fps"),
  "is_one_answer_enough":(g,b)=>placeholder(g,b,"L15 \u00b7 A4S03","Question ?"),
  "a_point_mass_can_win":(g,b)=>placeholder(g,b,"L15 \u00b7 A4S04","60 fps"),
  "writers_prefer_another_summary":(g,b)=>placeholder(g,b,"L15 \u00b7 A4S05","60 fps"),
  "verification_and_generation":(g,b)=>placeholder(g,b,"L15 \u00b7 A4S06","60 fps"),
  "sample_at_temperature_one":(g,b)=>placeholder(g,b,"L15 \u00b7 A4S07","60 fps"),
  "ranking_becomes_a_score":(g,b)=>placeholder(g,b,"L15 \u00b7 A4S08","60 fps"),
  "helpful_truthful_harmless":(g,b)=>placeholder(g,b,"L15 \u00b7 A4S09","60 fps"),
  "bard_uses_a_scale":(g,b)=>placeholder(g,b,"L15 \u00b7 A4S10","60 fps"),
  "who_does_the_work":(g,b)=>placeholder(g,b,"L15 \u00b7 A4S11","60 fps"),
  "the_cost_of_checking":(g,b)=>placeholder(g,b,"L15 \u00b7 A4S12","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
