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
  "s01_lecture_roadmap_and_codesign":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A1S01","60 fps"),
  "s02_single_head_qkv_recap":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A1S02","60 fps"),
  "s03_causal_triangle_and_matrix_form":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A1S03","60 fps"),
  "s04_multi_head_parallel_replicas":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A1S04","60 fps"),
  "s05_quadratic_compute_linear_memory":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A1S05","60 fps"),
  "s06_why_kv_cache_drops_queries":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A1S06","60 fps"),
  "s07_batch_size_bottleneck":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A1S07","60 fps"),
  "s08_arithmetic_intensity_and_mfu":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A1S08","60 fps"),
  "s09_kv_cache_wall_plate":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A1S09","60 fps"),
  "s10_motivating_kv_compression":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A1S10","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
