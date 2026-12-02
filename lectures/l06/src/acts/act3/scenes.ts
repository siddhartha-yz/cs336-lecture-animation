import type {Clock, Pose, Stage} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import type {Shot} from '../../timeline';

export function paintAct3(g: Stage, b: Clock, row: Shot): Pose[] {
  const a = b.fade('open', 0.35);
  g.glass([260, 170, 1400, 560], P.cyan, a);
  g.text(row.title ?? row.id, 960, 450, 44, 'anchor', {color: P.white, a});
  return [g.pose];
}
