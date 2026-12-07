// Act 2: Baselines, Control Variates & On-Policy Data Waste (s11..s20)
// Pure #000000 velvet stage (no cotton-paper plate in Act 2), True 3B1B v4 Gold Standard.
import {Clock, Stage} from '../../stage';
import {act2Part1} from './scenes-part1';
import {act2Part2} from './scenes-part2';

type Draw = (g: Stage, b: Clock) => void;

const scenes: Record<string, Draw> = {
  ...act2Part1,
  ...act2Part2,
};

export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
