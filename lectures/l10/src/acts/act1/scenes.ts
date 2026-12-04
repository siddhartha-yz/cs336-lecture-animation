import {Clock, Stage, ease} from './engraving';
import {promptWaits, workloads} from './requests';
import {fourDays, readerAndAgent} from './volume';
import {servingEngines, firstToken, twoRates} from './clocks';
import {missingAxis, knownText} from './sequence';
import {contracting, batching} from './dimensions';
import {blockShapes} from './block';

type Painter=(g:Stage,b:Clock)=>void | readonly [number,number];
const scenes:Record<string,Painter>={
  prompt_waits_for_an_answer:promptWaits,
  generation_inside_training:workloads,
  four_days_of_tokens:fourDays,
  reader_and_agent:readerAndAgent,
  where_inference_runs:servingEngines,
  first_visible_token:firstToken,
  two_rates_one_stream:twoRates,
  missing_sequence_axis:missingAxis,
  known_text_unknown_text:knownText,
  red_dimension_disappears:contracting,
  blue_dimension_survives:batching,
  block_shapes_set_the_stage:blockShapes,
};

export function paintAct1(g:Stage,b:Clock) {
  const carried=scenes[b.row.id](g,b);
  // The compositor borrows the last pose for 26 frames. Keep the frozen bank and
  // the dimension key in register; retire unrelated ink before it is borrowed.
  const held=b.row.kind==='question', actEnd=b.row.id==='block_shapes_set_the_stage';
  const leave=held||actEnd?1:ease((b.remaining-1)/18);
  const enter=b.row.id==='known_text_unknown_text'?ease((b.frame-22)/12):1;
  if(enter*leave<1)g.items.forEach((mark,i)=>{
    const shared=carried && i>=carried[0] && i<carried[1];
    mark.a*=enter*(shared?1:leave);
  });
}
