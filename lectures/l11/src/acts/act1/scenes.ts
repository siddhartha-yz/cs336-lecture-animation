import type {Shot} from '../../timeline';
import {Clock, Stage, ease, type Painter} from './ink';
import {carryRate, afterChinchilla, smallNotFree, fivefoldGap} from './opening';
import {whatMuPChanges, oneBaseManySteps} from './parameterization';
import {whereIsMinimum, alignedMinima} from './sweeps';
import {newAxis, readColumns, batchByLoss} from './batch';
import {twoKnobs} from './budget';

const scenes:Record<string,Painter>={
  carry_the_rate:carryRate,
  after_chinchilla:afterChinchilla,
  small_is_not_free:smallNotFree,
  fivefold_gap:fivefoldGap,
  what_mup_changes:whatMuPChanges,
  one_base_many_steps:oneBaseManySteps,
  where_is_the_minimum:whereIsMinimum,
  minicpm_aligned_minima:alignedMinima,
  batch_is_a_new_axis:newAxis,
  read_the_columns:readColumns,
  batch_by_loss:batchByLoss,
  two_knobs_one_budget:twoKnobs,
};

export function paintAct1(g:Stage,b:Clock,row:Shot,table:Record<string,Shot>) {
  // Let the last physical apparatus bridge the breath before the next recorded word.
  // Text and the prediction timer obey the shared compositor's own cut windows.
  const first=b.row.beats?.[0];
  if(row.handoff?.kind==='carry' && first){
    const until=b.row.cues[first.cue];
    const keep=1-ease((b.frame-until+5)/16);
    if(keep>0){
      const previous=table[row.handoff.from],outgoing=new Stage(g.bilingual);
      scenes[previous.id](outgoing,new Clock(previous,previous.frames-1));
      for(const mark of outgoing.items){
        if('main' in mark && mark.main)g.items.push({...mark,a:mark.a*keep});
      }
    }
  }
  scenes[row.id](g,b);
}
