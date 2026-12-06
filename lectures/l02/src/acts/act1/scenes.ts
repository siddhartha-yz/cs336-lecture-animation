import {Clock, Stage, ease, mix, type Mark, type Pose} from '../../stage';
import type {Shot} from '../../timeline';
import type {Painter} from './marks';
import {marin, budget} from './forecast';
import {riddleTime, riddleWork, riddleDays} from './time';
import {riddleCapacity, riddleBytes, riddleActivations, mysteries} from './memory';
import {mechanics, executable} from './workbench';
import {roadmap} from './roadmap';

const scenes: Record<string, Painter> = {
  marin_live_forecast_hit: marin,
  why_systems_before_transformers: budget,
  riddle_one_setup_70b_15t: riddleTime,
  riddle_one_flops_and_spec_trap: riddleWork,
  riddle_one_mfu_144_days: riddleDays,
  riddle_two_setup_8x_h100: riddleCapacity,
  riddle_two_12b_vs_16b_ceiling: riddleBytes,
  riddle_two_activation_cliff: riddleActivations,
  act1_three_mysteries_q: mysteries,
  mechanics_mindset_intuitions_l02: mechanics,
  executable_lecture_philosophy: executable,
  bottom_up_seven_act_roadmap: roadmap,
};

// The amount on the right-hand page becomes the margin note on the left.
// Hold the original pose during the shared mark-aware dissolve; move the
// receipt once, rather than dissolving two large, differently placed numbers.
function turnToCapacity(g: Stage, b: Clock, prev: Shot): Pose[] {
  const old=new Stage(g.bilingual);
  riddleDays(old,new Clock(prev,prev.frames-1));
  const f=b.frame, move=ease((f-24)/76), retire=1-ease((f-12)/39), replace=ease((f-95)/24);
  const original: Pose={marks:[]}, amount: Pose={marks:[]}, calendar: Pose={marks:[]};
  for(const m of old.items){
    const group=m.kind==='text'&&['143.9','days'].includes(m.value)?amount:
      m.kind==='rect'&&m.box[0]>=1125&&m.box[1]===700?calendar:original;
    const a=group===original?retire:mix(1,.18,move)*(1-replace);
    if(a>.002)group.marks.push({...m,a:m.a*a});
  }
  if(move>0){
    amount.camera={pivot:[1120,507],dx:-911*move,dy:48*move,scale:mix(1,.73,move)};
    calendar.camera={pivot:[1126,700],dx:-915*move,dy:-39*move,scale:mix(1,.49,move)};
  }
  const leftEdge=(m:Mark)=>m.kind==='line'?m.dots[0]:m.kind==='rect'||m.kind==='plate'?m.box[0]:
    m.kind==='path'?m.points[0][0]:m.x;
  for(const m of g.items)m.a*=leftEdge(m)<=552?replace:ease((f-42)/47);
  return [original,amount,calendar,g.pose];
}
function plotToBudget(g:Stage,b:Clock,prev:Shot): Pose[]{
  const old=new Stage(g.bilingual); marin(old,new Clock(prev,prev.frames-1));
  const f=b.frame,pan=ease((f-49)/47);
  if(pan>0)old.camera(1-.06*pan,-166*pan,0);
  for(const m of old.items)m.a*=1-ease((f-(m.kind==='text'||m.kind==='tex'?12:24))/(m.kind==='text'||m.kind==='tex'?34:62));
  for(const m of g.items)m.a*=ease((f-46)/48);
  return [old.pose,g.pose];
}
export function paintAct1(g: Stage,b: Clock,row: Shot,table: Record<string,Shot>): Pose[] {
  scenes[row.id](g,b);
  if(row.id==='riddle_two_setup_8x_h100' && b.frame<120)
    return turnToCapacity(g,b,table.riddle_one_mfu_144_days);
  if(row.id==='why_systems_before_transformers' && b.frame<100)
    return plotToBudget(g,b,table.marin_live_forecast_hit);
  if(['riddle_two_activation_cliff','act1_three_mysteries_q','mechanics_mindset_intuitions_l02'].includes(row.id) && b.frame<38)
    for(const m of g.items)m.a*=ease((b.frame-14)/23);
  return [g.pose];
}
