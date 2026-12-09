import {Clock, Stage} from '../../stage';
import {s41, s42, s43, s44, s45} from './part1';
import {s46, s47, s48, s49, s50} from './part2';

type Draw = (g: Stage, b: Clock) => void;

const scenes: Record<string, Draw> = {
  s41,
  s42,
  s43,
  s44,
  s45,
  s46,
  s47,
  s48,
  s49,
  s50,
};

export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
