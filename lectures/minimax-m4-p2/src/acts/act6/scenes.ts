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
  "eval_setup_30_benchmarks":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A6S01","60 fps"),
  "table2_27_of_30_panorama_paper":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A6S02","60 fps"),
  "agentic_coding_10_of_11":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A6S03","60 fps"),
  "research_systems_eng_5_of_6":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A6S04","60 fps"),
  "general_agent_and_osworld_80":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A6S05","60 fps"),
  "chip_engineering_2_of_2":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A6S06","60 fps"),
  "finance_business_7_of_7_sweep":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A6S07","60 fps"),
  "reasoning_effort_elasticity_question":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A6S08","Question ?"),
  "five_effort_curves_fig28_reveal":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A6S09","60 fps"),
  "open_vs_proprietary_gap_honest_audit":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A6S10","60 fps"),
  "eval_protocols_transparency_app_b":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A6S11","60 fps"),
  "benchmarks_to_real_world_bridge":(g,b)=>placeholder(g,b,"MINIMAX-M4-P2 \u00b7 A6S12","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
