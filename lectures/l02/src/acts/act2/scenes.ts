import {ease, type Clock, type Stage, type Pose, type Mark} from '../../stage';
import type {Shot} from '../../timeline';
import type {Painter} from './ink';
import {ledger, initialize, bytes, directions} from './ledger';
import {anatomy, cliff, dilemma, dilemmaLowY, bargain} from './formats';
import {twins, micro, oneBit, partition} from './narrow';

const paint: Record<string,Painter> = {
  everything_is_a_tensor: ledger,
  creating_and_initializing_tensors: initialize,
  byte_calculus_128b_to_gpt3_ffn: bytes,
  scientific_computing_vs_dl_sloppiness: directions,
  ieee754_fp32_anatomy: anatomy,
  fp16_dynamic_range_cliff: cliff,
  precision_dilemma_q: dilemma,
  google_brain_bf16_bargain: bargain,
  fp8_dual_formats_e4m3_e5m2: twins,
  nvfp4_microscaling_nemotron: micro,
  one_bit_quantization_vs_pretraining: oneBit,
  dtype_partition_rule_preview: partition,
};
// Rack coordinates shared by the FP32 → FP16 → question chain. Keep the bit cells
// and their readout while unrelated labels change; in particular there is no dark cut in a proof.
function onRibbon(m:Mark,y:number):boolean {
  if(m.kind==='rect')return m.box[1]===y && m.box[3]===57;
  if(m.kind==='line')return m.dots[1]===y+7 && m.dots[3]===y+7;
  return m.kind==='text' && m.y===y+78 && (m.value==='0'||m.value==='1');
}
const first='everything_is_a_tensor',last='dtype_partition_rule_preview';
const single='ieee754_fp32_anatomy',half='fp16_dynamic_range_cliff';
const question='precision_dilemma_q',answer='google_brain_bf16_bargain';

export function paintAct2(g:Stage,b:Clock,row:Shot,_table:Record<string,Shot>):Pose[] {
  paint[row.id](g,b);
  // The shared editor dissolves *marks*. Clear old lettering before that overlap
  // and admit the new labels after it: two diagrams never print through each other.
  const f=b.frame,id=row.id;
  if(id!==first && id!==answer && f<38){
    const textIn=ease((f-10)/27),bodyIn=ease((f-4)/24);
    for(const m of g.items){
      if((id===half||id===question)&&onRibbon(m,211) || id===question&&onRibbon(m,dilemmaLowY(f)))continue;
      if(m.kind==='text'||m.kind==='tex'){
        m.a*=textIn;
        if(m.kind==='text'&&/\p{Script=Han}/u.test(m.value))m.rise=Math.min(m.rise,textIn);
      }else m.a*=bodyIn;
    }
  }
  if(id!==question && id!==last && b.remaining<=25){
    const release=ease((b.remaining-1)/24);
    for(const m of g.items){
      if((id===single||id===half)&&onRibbon(m,211) || id===half&&onRibbon(m,378))continue;
      // Retain a physical silhouette; the next apparatus has something to replace.
      m.a*=m.kind==='text'||m.kind==='tex'?release:.43+.57*release;
    }
  }
  return [g.pose];
}
