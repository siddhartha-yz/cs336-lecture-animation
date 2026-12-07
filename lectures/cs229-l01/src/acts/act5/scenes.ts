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
  "autonomous_helicopter_keys":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A5S01","60 fps"),
  "why_no_step_supervision":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A5S02","Question ?"),
  "good_dog_reward_signal":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A5S03","60 fps"),
  "mdp_formalism_and_robot_dog":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A5S04","60 fps"),
  "games_to_robotics_logistics":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A5S05","60 fps"),
  "five_pillars_unified_map":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A5S06","60 fps"),
  "etp_returns_to_five_pillars":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A5S07","60 fps"),
  "bridge_to_linear_regression":(g,b)=>placeholder(g,b,"CS229-L01 \u00b7 A5S08","60 fps"),
};
export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
