import type {Clock, Pose, Stage} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import type {Shot} from '../../timeline';

export function paintAct2(g: Stage, b: Clock, row: Shot, _table: Record<string, Shot>): Pose[] {
  const a = b.fade('open', 0.45);
  g.glass([260, 170, 1400, 560], P.cyan, a);
  g.text(row.title ?? row.id, 960, 450, 52, 'anchor', {font: 'math', color: P.white, a, rise: a});
  return [g.pose];
}
