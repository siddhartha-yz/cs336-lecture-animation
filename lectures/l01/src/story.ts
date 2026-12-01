import {Clock, Stage, type Pose} from './stage';
import type {Shot} from './timeline';
import {coldOpen} from './scenes/cold-open';
import {mapping} from './scenes/token-atom';

export function posesFor(row: Shot, frame: number): Pose[] {
  const g = new Stage(), b = new Clock(row, frame);
  switch (row.id) {
    case 'cold_open': coldOpen(g, b); break;
    case 'token_atom': mapping(g, b); break;
    default: throw Error('Missing pilot scene: ' + row.id);
  }
  return [g.pose];
}
