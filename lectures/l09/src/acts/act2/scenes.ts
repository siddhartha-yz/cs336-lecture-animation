import type {Shot} from '../../timeline';
import {Clock, Stage, ease, type Scene} from './canvas';
import {resources, distribution} from './resources';
import {regimes, subtractFloor} from './floor';
import {gaussian, variance} from './normal';
import {slopes, dimensions} from './slopes';
import {partition, neighborhood} from './neighborhood';
import {question, recognize} from './capacity';

const scenes:Record<string,Scene> = {
  resources_on_log_axes: resources,
  one_distribution: distribution,
  between_guess_and_floor: regimes,
  subtract_the_floor: subtractFloor,
  one_gaussian_mean: gaussian,
  variance_divided_by_n: variance,
  shallow_neural_slopes: slopes,
  cut_a_unit_square: partition,
  samples_per_neighborhood: neighborhood,
  ten_dimensions_as_analogy: dimensions,
  larger_than_data_question: question,
  recognize_the_regime: recognize,
};

export function paintAct2(g:Stage,b:Clock,row:Shot) {
  scenes[row.id](g,b);
  // Leave the held question intact. Elsewhere the retiring type clears the
  // incoming lettering while the compositor dissolves or carries the geometry.
  if (row.kind==='question'||b.remaining>=22) return;
  const opacity=ease((b.remaining-1)/21);
  for(const mark of g.items)if(mark.kind==='text'||row.id==='resources_on_log_axes')mark.a*=opacity;
}
