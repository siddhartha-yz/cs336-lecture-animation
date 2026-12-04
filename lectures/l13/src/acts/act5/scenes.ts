import {type Scene, ease} from './marks';
import {pile, available, books} from './sources';
import {community, massiveWeb, disk} from './rules';
import {wikipedia, cited, recipe} from './citations';
import {refined, fineweb} from './web';
import {dolma} from './dolma';

const scenes: Record<string, Scene> = {
  pile_volunteers: pile,
  what_is_available: available,
  books_split: books,
  questions_on_the_web: community,
  massiveweb_rules: massiveWeb,
  text_on_disk: disk,
  which_wikipedia: wikipedia,
  cited_pages: cited,
  recipe_travels: recipe,
  web_alone: refined,
  fineweb_passes: fineweb,
  dolma_mixed_sources: dolma,
};

export const paintAct5: Scene = (g,b) => {
  const scene=scenes[b.row.id];
  scene(g,b);
  // Keep shared source shelves and citation endpoints typeset across their join.
  // Other apparatuses clear their lettering before the shared mark dissolve.
  const enter=(scene===pile || scene===available || scene===cited) ? 1 : ease((b.frame-25)/18);
  const exit=(scene===pile || scene===wikipedia || scene===dolma) ? 1 : ease((b.remaining-1)/23);
  if(enter*exit<1)for(const mark of g.items){
    if(mark.kind==='text')mark.a*=enter*exit;
  }
};
