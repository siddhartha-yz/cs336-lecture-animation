import {actCuts} from './acts';
import type {PlateMedia} from './timeline';

// An Act owns its images and declarations. act3/foo never collides with act5/foo.
export const plates:Record<string,PlateMedia>=Object.fromEntries(actCuts.flatMap(c=>
  Object.entries(c.plates??{}).map(([id,media])=>[
    `act${c.act}/${id}`,{...media,file:`act${c.act}/${media.file}`},
  ])));
