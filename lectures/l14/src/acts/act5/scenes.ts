import type {Shot} from '../../timeline';
import {Clock, Stage, ease} from './ink';
import {manySources, weightNotSize, equalSources} from './sources';
import {byInventory, incomparableText, finiteShelves} from './inventory';
import {halfEach, fiftyPasses, implicitEpochs} from './epochs';
import {insideBatch, flatteningWeights, capAndRedistribute} from './sampling';

const shots: Record<string, (g: Stage, b: Clock) => void> = {
  many_sources: manySources,
  weight_not_size: weightNotSize,
  equal_sources: equalSources,
  by_inventory: byInventory,
  incomparable_text: incomparableText,
  finite_shelves: finiteShelves,
  half_each: halfEach,
  fifty_passes: fiftyPasses,
  implicit_epochs: implicitEpochs,
  inside_the_batch: insideBatch,
  flattening_weights: flatteningWeights,
  cap_and_redistribute: capAndRedistribute,
};

export function paintAct5(g: Stage, b: Clock, row: Shot, _table?: Record<string,Shot>) {
  shots[row.id](g,b);
  const enter=ease(b.frame/30);
  const leave=row.kind==='question' ? 1 : ease((b.remaining-1)/30);
  for(const mark of g.items) mark.a*=enter*leave;
}

