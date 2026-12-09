import {Clock, Stage} from '../../stage';
import {part1Scenes} from './part1';
import {part2Scenes} from './part2';

type Draw = (g: Stage, b: Clock) => void;

const scenes: Record<string, Draw> = {
  ...part1Scenes,
  ...part2Scenes,
};

export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
