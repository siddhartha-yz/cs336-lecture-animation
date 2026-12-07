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
  "s51_zero_reward_cold_start_trap":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A6S01","60 fps"),
  "s52_llama4_vs_qwen_deepseek":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A6S02","60 fps"),
  "s53_sft_reflection_and_pretraining_seeds":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A6S03","60 fps"),
  "s54_unified_rlvr_derivation_plate":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A6S04","60 fps"),
  "s55_verifiable_vs_llm_judge":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A6S05","60 fps"),
  "s56_reward_hacking_dilemma":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A6S06","60 fps"),
  "s57_three_phase_rlvr_compute":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A6S07","60 fps"),
  "s58_kv_cache_and_rollout_bottleneck":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A6S08","60 fps"),
  "s59_arc_of_modern_ml_and_rl":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A6S09","60 fps"),
  "s60_quarter_finale_closing":(g,b)=>placeholder(g,b,"CS229-L18 \u00b7 A6S10","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
