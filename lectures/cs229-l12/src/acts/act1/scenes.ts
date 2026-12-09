// CS229-L12 Act 1 Painter Entry (s01..s10, True 3B1B v4 Gold Standard).
import {Clock, Stage} from '../../stage';
import {paintS01, paintS02, paintS03, paintS04, paintS05} from './scenesA';
import {paintS06, paintS07, paintS08, paintS09, paintS10} from './scenesB';

type Draw = (g: Stage, b: Clock) => void;

const scenes: Record<string, Draw> = {
  s01: paintS01,
  s02: paintS02,
  s03: paintS03,
  s04: paintS04,
  s05: paintS05,
  s06: paintS06,
  s07: paintS07,
  s08: paintS08,
  s09: paintS09,
  s10: paintS10,
};

export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
