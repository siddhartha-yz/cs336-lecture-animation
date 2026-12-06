import {bertReadsBooks, bookSequence} from './books';
import {redditPoints, openwebtextTrace} from './webtext';
import {ccnetLanguages, wikiAsReference} from './ccnet';
import {ruleInstead} from './question';
import {lineAndPage, braceCost} from './rules';
import {c4Yield, missingLinks} from './quantities';
import {gptThreeMixture} from './mixture';
import type {Painter} from './drawing';

const shots: Record<string, Painter> = {
  bert_reads_books: bertReadsBooks,
  book_sequence: bookSequence,
  reddit_points: redditPoints,
  openwebtext_trace: openwebtextTrace,
  ccnet_languages: ccnetLanguages,
  wiki_as_reference: wikiAsReference,
  rule_instead: ruleInstead,
  line_and_page: lineAndPage,
  brace_cost: braceCost,
  c4_yield: c4Yield,
  missing_links: missingLinks,
  gpt_three_mixture: gptThreeMixture,
};

export const paintAct4: Painter = (g, b) => {
  shots[b.row.id](g, b);
};
