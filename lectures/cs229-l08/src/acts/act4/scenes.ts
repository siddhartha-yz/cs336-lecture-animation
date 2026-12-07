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
  "matrix_mult_building_block":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A4S01","60 fps"),
  "mlp_functional_composition":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A4S02","60 fps"),
  "depth_bottleneck_plain_nets":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A4S03","60 fps"),
  "residual_block_definition":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A4S04","60 fps"),
  "resnet_s_stacking_pipeline":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A4S05","60 fps"),
  "why_add_identity_skip_question":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A4S06","Question ?"),
  "modeling_the_difference_story":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A4S07","60 fps"),
  "two_or_three_layers_empirical":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A4S08","60 fps"),
  "optimization_conditioning_view":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A4S09","60 fps"),
  "resnet_to_transformers_bridge":(g,b)=>placeholder(g,b,"CS229-L08 \u00b7 A4S10","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
