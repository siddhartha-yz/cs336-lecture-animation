import {bertReadsBooks, bookSequence} from './books';
import {ccnetLanguages, wikiReference} from './ccnet';
import {c4Yield, gptMixture, missingLinks} from './collections';
import {braceCost, lineAndPage, pageWords, ruleInstead} from './pages';
import {openWebText, redditPoints} from './webtext';
import {ease, type Painter} from './ink';

const scenes: Record<string, Painter> = {
  bert_reads_books: bertReadsBooks,
  book_sequence: bookSequence,
  reddit_points: redditPoints,
  openwebtext_trace: openWebText,
  ccnet_languages: ccnetLanguages,
  wiki_as_reference: wikiReference,
  rule_instead: ruleInstead,
  line_and_page: lineAndPage,
  brace_cost: braceCost,
  c4_yield: c4Yield,
  missing_links: missingLinks,
  gpt_three_mixture: gptMixture,
};

// The shared join already interpolates the apparatus. Transfer the fixed
// lettering with it; let new inscriptions arrive after the previous ones lift.
const retainedLabels: Record<string, readonly string[]> = {
  book_sequence: ['Smashwords','book.title','book.author','标价','标价 · Price','$0','BookCorpus','Zhu et al., 2015'],
  wiki_as_reference: ['D (en)'],
  line_and_page: pageWords,
  brace_cost: ['page.text',...pageWords],
};

export const paintAct4: Painter = (stage, clock) => {
  const id=clock.row.id;
  scenes[id](stage,clock);
  if (clock.frame>=30 || id==='bert_reads_books') return;
  const incoming=ease((clock.frame-10)/20);
  for (const mark of stage.items) {
    if (mark.kind==='text' && !retainedLabels[id]?.includes(mark.value)) mark.a*=incoming;
  }
};
