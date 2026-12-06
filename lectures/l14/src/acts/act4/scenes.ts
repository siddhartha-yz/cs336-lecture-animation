import {ease, type Clock, type Scene, type Stage} from './ink';
import {threeOfFive, wantedCollisions} from './sets';
import {firstRowQuestion, uniformMinimum} from './minimum';
import {hundredSeeds, threeBands, bandLogic} from './signatures';
import {oneBand, atLeastOne, moveTheCurve, kneeLocation} from './probability';
import {acrossCorpora} from './corpora';

const scenes: Record<string, Scene> = {
  three_of_five: threeOfFive,
  wanted_collisions: wantedCollisions,
  first_row_question: firstRowQuestion,
  uniform_minimum: uniformMinimum,
  hundred_seeds: hundredSeeds,
  three_bands: threeBands,
  band_logic: bandLogic,
  one_band: oneBand,
  at_least_one: atLeastOne,
  move_the_curve: moveTheCurve,
  knee_location: kneeLocation,
  across_corpora: acrossCorpora,
};

export function paintAct4(g: Stage, b: Clock) {
  scenes[b.row.id](g,b);
  const entering=ease(b.frame/28);
  const leaving=b.row.kind==='question'?1:ease((b.remaining-1)/28);
  if(entering*leaving<1) for(const mark of g.items) mark.a*=entering*leaving;
}
