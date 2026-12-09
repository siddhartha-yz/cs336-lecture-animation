import {Clock, Stage} from '../../stage';
import {act4Part1} from './part1';
import {act4Part2} from './part2';

type Draw = (g: Stage, b: Clock) => void;

const scenes: Record<string, Draw> = {
  ...act4Part1,
  ...act4Part2,
};

export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
