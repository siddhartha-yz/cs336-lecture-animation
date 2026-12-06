import {Clock,Stage,ease,mix,type Bounds,type Pose} from '../../stage';
import type {Shot} from '../../timeline';
import {P,type Painter} from './instruments';
import {lineage,adagrad,precision} from './optimizers';
import {ledger,mixed,vise} from './memory';
import {accumulation,lifetimes,checkpoint,macroSlot} from './surgery';
import {spacing} from './spacing';
import {assignment,homecoming,endTitle} from './closing';

const paints:Record<string,Painter>={
  optimizer_lineage_sgd_to_adamw:lineage,
  subclassing_optimizer_adagrad_live:adagrad,
  why_optimizer_states_require_fp32:precision,
  complete_four_part_hbm_ledger:ledger,
  mixed_precision_bf16_vs_fp16_gradscaler:mixed,
  the_batch_vs_memory_vise_q:vise,
  lifeline_one_gradient_accumulation:accumulation,
  inference_o1_vs_training_ol_activations:lifetimes,
  block_activation_checkpointing_mechanics:checkpoint,
  sqrt_l_rematerialization_sweet_spot:spacing,
  assignment_one_transformer_ledger_bridge:assignment,
  closing_napkin_demystified_handoff:homecoming,
};

// Carry the over-budget activation, not a second copy of the whole jaw
// diagram, onto the micro-batch bench. Both endpoints come from the actual
// poses so a layout change in either shot keeps the cut attached.
function releaseVise(g:Stage,b:Clock,prev:Shot):Pose[] {
  const before=new Stage(g.bilingual);vise(before,new Clock(prev,prev.frames-1));
  const over=before.items.find(m=>m.kind==='rect'&&m.fill===P.orange&&m.material==='data');
  const slot=g.items.find(m=>m.kind==='rect'&&m.fill===P.orange&&m.material==='data'&&m.box[0]===macroSlot[0]);
  if(over?.kind!=='rect'||slot?.kind!=='rect')throw new Error('Missing macro-batch activation on the cut');
  const move=ease((b.frame-23)/78),retire=1-ease((b.frame-12)/28),enter=ease((b.frame-50)/48);
  const carry=new Stage(g.bilingual);
  const box=over.box.map((v,i)=>mix(v,slot.box[i],move)) as Bounds;
  carry.data(box,P.orange,.88);
  return [
    {marks:before.items.filter(m=>m!==over).map(m=>({...m,a:m.a*retire}))},
    carry.pose,
    {marks:g.items.filter(m=>m!==slot).map(m=>({...m,a:m.a*enter}))},
  ];
}

export function paintAct7(g:Stage,b:Clock,row:Shot,table:Record<string,Shot>):Pose[]|null {
  const paint=paints[row.id];
  if(!paint)return null;
  paint(g,b);
  if(paint===accumulation&&b.frame<102)return releaseVise(g,b,table.the_batch_vs_memory_vise_q);
  // Cut to and from the actual light-paper surface through a short black
  // clearance. The worksheet also retires before the napkin fold reopens.
  if(paint===lineage||paint===assignment){
    const a=1-ease((b.frame-(row.frames-34))/22);
    for(const m of g.items)m.a*=a;
  }
  if(paint===precision||paint===homecoming){
    const a=ease((b.frame-11)/18);
    for(const m of g.items)m.a*=a;
  }
  // The shared dissolve carries geometry across the cut. Give new lettering
  // its own entry, so two different equations don't occupy the same pixels.
  if(b.frame<29 && paint!==lineage){
    const enter=ease((b.frame-7)/21);
    for(const m of g.items)if(m.kind==='text'||m.kind==='tex'){
      m.a*=enter;
      if(m.kind==='text'&&/\p{Script=Han}/u.test(m.value))m.rise=Math.min(m.rise,enter);
    }
  }
  return paint===homecoming?[g.pose,endTitle(g,b).pose]:[g.pose];
}
