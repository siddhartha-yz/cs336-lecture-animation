import type {Shot} from '../../timeline';
import {Clock, Stage, ease} from '../../stage';
import {budgetProduct,tinyPlateau} from './budget';
import {twoLimits,unseenCorner,minimizeBudget} from './surface';
import {kaplanAllocation,differentStar,matchedBudget} from './models';
import {lowerEnvelope,equalSweeps,valleyOptima} from './experiments';
import {endpointFit} from './regression';

const scenes:Record<string,(g:Stage,b:Clock)=>void>={
  the_budget_is_a_product:budgetProduct,
  tiny_model_flat_line:tinyPlateau,
  two_limits_of_a_surface:twoLimits,
  predict_the_unseen_corner:unseenCorner,
  minimize_along_one_budget:minimizeBudget,
  kaplan_flips_the_letters:kaplanAllocation,
  same_compute_different_star:differentStar,
  chinchilla_matched_budget:matchedBudget,
  envelope_predicts_sixty_seven:lowerEnvelope,
  equal_flop_sweeps:equalSweeps,
  valleys_predict_sixty_three:valleyOptima,
  fit_all_the_endpoints:endpointFit,
};

export function paintAct6(g:Stage,b:Clock,row:Shot) {
  scenes[row.id](g,b);
  // Clear type before the shared join borrows the last pose. Preserve the question
  // and the positions of the contour map, stars, budget slices and terminal samples.
  const leave=row.kind==='question'?1:ease((b.remaining-1)/22);
  const enter=row.id==='chinchilla_matched_budget'?ease((b.frame-15)/21):ease(b.frame/23);
  for(const mark of g.items){
    if(mark.kind==='text')mark.a*=enter*leave;
  }
}
