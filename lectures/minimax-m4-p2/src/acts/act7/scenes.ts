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
  "code_as_unified_physical_interface":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A7S01","60 fps"),
  "3d_game_code2video_grounded_fig29_31":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A7S02","60 fps"),
  "automated_cryptanalysis_breakthroughs":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A7S03","60 fps"),
  "repo_auditing_risk_convergence":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A7S04","60 fps"),
  "finance_last_exam_lbo_and_dd":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A7S05","60 fps"),
  "actuarial_and_asset_mgmt_scale":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A7S06","60 fps"),
  "eda_analog_and_digital_7nm":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A7S07","60 fps"),
  "model_designs_own_hardware_question":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A7S08","Question ?"),
  "msa_fpga_runs_minimax_h3_reveal":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A7S09","60 fps"),
  "limitations_scaling_and_gaps":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A7S10","60 fps"),
  "limitations_cua_design_science_mopd":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A7S11","60 fps"),
  "two_part_grand_synthesis":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A7S12","60 fps"),
};
export const paintAct7 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
