// CS229-L12 Act 2 Router: Unrolling the Forward Chain & Closed-Form Marginals (s11..s20).
import {Clock, Stage} from '../../stage';
import {drawS11, drawS12, drawS13, drawS14, drawS15} from './part1';
import {drawS16, drawS17, drawS18, drawS19, drawS20} from './part2';

type Draw = (g: Stage, b: Clock) => void;

const scenes: Record<string, Draw> = {
  s11: drawS11,
  s12: drawS12,
  s13: drawS13,
  s14: drawS14,
  s15: drawS15,
  s16: drawS16,
  s17: drawS17,
  s18: drawS18,
  s19: drawS19,
  s20: drawS20,
};

export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
