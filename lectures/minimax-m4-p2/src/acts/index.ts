// The 7 act slots are fixed. Each worker owns only actK/cut.json and actK/scenes.ts.
import type {Cut, Shot} from '../timeline';
import type {Clock, Pose, Stage} from '../stage';
import c1 from './act1/cut.json';
import c2 from './act2/cut.json';
import c3 from './act3/cut.json';
import c4 from './act4/cut.json';
import c5 from './act5/cut.json';
import c6 from './act6/cut.json';
import c7 from './act7/cut.json';
import {paintAct1} from './act1/scenes';
import {paintAct2} from './act2/scenes';
import {paintAct3} from './act3/scenes';
import {paintAct4} from './act4/scenes';
import {paintAct5} from './act5/scenes';
import {paintAct6} from './act6/scenes';
import {paintAct7} from './act7/scenes';

export type ActPainter = (g: Stage, b: Clock, row: Shot, table: Record<string, Shot>) => Pose[] | null | void;
export const actCuts = [c1,c2,c3,c4,c5,c6,c7] as unknown as Cut[];
export const actPainters: Record<number, ActPainter> = {
  1: paintAct1, 2: paintAct2, 3: paintAct3, 4: paintAct4, 5: paintAct5, 6: paintAct6, 7: paintAct7,
};
export const actRows = actCuts.map(c => Object.fromEntries(c.scenes.map(s => [s.id, s])));
export const actForShot: Record<string, number> = Object.fromEntries(
  actCuts.flatMap((c, i) => c.scenes.map(s => [s.id, i + 1])),
);
