import type {Shot} from '../../timeline';
import {Clock, Stage, ease} from './plot';
import {checkpointBranches, cosine, restarts, trapezoid} from './schedules';
import {jointFit, lateDrop} from './minicpm';
import {drift, fits, rateColumn} from './deepseek';
import {allocations, extrapolation, stepsAndValleys} from './validation';

const painters:Record<string,(g:Stage,b:Clock)=>void>={
  cosine_has_an_endpoint:cosine,
  restarts_add_up:restarts,
  trapezoid_three_phases:trapezoid,
  restart_from_the_plateau:checkpointBranches,
  the_late_drop:lateDrop,
  envelope_and_joint_fit:jointFit,
  deepseek_lets_rates_move:drift,
  fit_near_optima:fits,
  a_column_of_rates:rateColumn,
  budgets_hide_model_size:allocations,
  two_decays_one_isoflop:stepsAndValleys,
  stars_outside_the_fit:extrapolation,
};

export function paintAct2(g:Stage,b:Clock,row:Shot){
  painters[row.id](g,b);
  // Retire the old lettering before the compositor borrows this geometry for
  // the next shot. Its question hold freezes the complete pose and adds its timer.
  if(row.kind==='question'||b.remaining>19)return;
  const opacity=ease((b.remaining-1)/18);
  for(const mark of g.items)if(mark.kind==='text')mark.a*=opacity;
}
