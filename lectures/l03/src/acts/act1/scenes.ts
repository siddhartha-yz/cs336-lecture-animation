import {Clock, Stage, type Pose} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import type {Shot} from '../../timeline';

export function paintAct1(g: Stage, b: Clock, row: Shot, _table: Record<string, Shot>): Pose[] | null {
  const a = b.fade('open', 0.35);
  g.glass([260, 170, 1400, 560], P.cyan, a);
  g.text(`L03 · Act 1 · ${row.id}`, 960, 450, 44, 'anchor', {font: 'mono', color: P.white, a});
  return [g.pose];
}
