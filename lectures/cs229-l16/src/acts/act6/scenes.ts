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
  "s51_reinforcing_prompting_with_sft":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A6S01","60 fps"),
  "s52_conditional_nll_objective":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A6S02","60 fps"),
  "s53_concatenation_and_loss_mask":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A6S03","60 fps"),
  "s54_loss_mask_vs_attention_mask":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A6S04","60 fps"),
  "s55_sft_loss_mask_plate":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A6S05","60 fps"),
  "s56_instruction_tuning_convention":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A6S06","60 fps"),
  "s57_training_vs_inference_clarification":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A6S07","60 fps"),
  "s58_cot_micromanagement_tension":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A6S08","60 fps"),
  "s59_finetuning_moe_and_peft_note":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A6S09","60 fps"),
  "s60_unified_llm_stack_and_rl_bridge":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A6S10","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
