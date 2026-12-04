import type {Clock, Stage} from '../../stage';
import type {Shot} from '../../timeline';
import {pileVolunteers, availableMail, splitBooks, stackExchange} from './pile';
import {massiveWeb, textOnDisk, whichWikipedia} from './gopher';
import {citedPages, recipeTravels} from './llama';
import {refinedWeb, fineWeb, dolma} from './web';

const painters: Record<string, (g: Stage, b: Clock) => void> = {
  pile_volunteers: pileVolunteers,
  what_is_available: availableMail,
  books_split: splitBooks,
  questions_on_the_web: stackExchange,
  massiveweb_rules: massiveWeb,
  text_on_disk: textOnDisk,
  which_wikipedia: whichWikipedia,
  cited_pages: citedPages,
  recipe_travels: recipeTravels,
  web_alone: refinedWeb,
  fineweb_passes: fineWeb,
  dolma_mixed_sources: dolma,
};

export function paintAct5(g: Stage, b: Clock, row: Shot) {
  painters[row.id](g, b);
}
