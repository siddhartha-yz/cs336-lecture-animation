import type {Shot} from '../../timeline';
import {Clock, Stage, ease} from './geometry';
import {borrowedMonth, whichRun, sweep} from './budget';
import {bridge, finiteClass, ceiling, bellLabs} from './learning';
import {bankoBrill, translation, hestness} from './language';
import {whyPower, candidate} from './candidates';

const scenes:Record<string,(g:Stage,b:Clock)=>void>={
  borrowed_month:borrowedMonth,
  which_run_to_start:whichRun,
  price_of_a_sweep:sweep,
  what_extrapolates:bridge,
  empirical_sample_complexity:finiteClass,
  a_ceiling_and_a_forecast:ceiling,
  bell_labs_subsamples:bellLabs,
  banko_brill_text:bankoBrill,
  translation_curve_families:translation,
  hestness_speed_accuracy:hestness,
  why_a_power_law:whyPower,
  candidate_not_commandment:candidate,
};
export function paintAct1(g:Stage,b:Clock,row:Shot) {
  scenes[row.id](g,b);
  // Clear retired type before the shared geometry dissolve. The question and the
  // axes between the bound and its measurement stay registered on their last pose.
  if(row.kind==='question'||b.remaining>21)return;
  const a=ease((b.remaining-1)/20);
  for(const mark of g.items){
    if(mark.kind==='text'&&!(row.id==='empirical_sample_complexity'&&
        (mark.value==='Error ε'||mark.value==='Training Samples m')))mark.a*=a;
  }
}
