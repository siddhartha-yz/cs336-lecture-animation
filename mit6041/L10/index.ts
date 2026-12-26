import type {Cut, ScenePainter} from '../../studio/core';
import cut1 from './act1/cut.json';
import {paintAct as paintAct1} from './act1/scenes';
import cut2 from './act2/cut.json';
import {paintAct as paintAct2} from './act2/scenes';
import cut3 from './act3/cut.json';
import {paintAct as paintAct3} from './act3/scenes';
import cut4 from './act4/cut.json';
import {paintAct as paintAct4} from './act4/scenes';
import cut5 from './act5/cut.json';
import {paintAct as paintAct5} from './act5/scenes';
import cut6 from './act6/cut.json';
import {paintAct as paintAct6} from './act6/scenes';

export const actCuts: Cut[] = [cut1 as unknown as Cut, cut2 as unknown as Cut, cut3 as unknown as Cut, cut4 as unknown as Cut, cut5 as unknown as Cut, cut6 as unknown as Cut];
export const actPainters: Record<number, ScenePainter> = {
  1: paintAct1,
  2: paintAct2,
  3: paintAct3,
  4: paintAct4,
  5: paintAct5,
  6: paintAct6,
};
