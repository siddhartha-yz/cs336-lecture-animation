import type {Clock, Stage} from '../../stage';
import {pageBeforeWords, keepNavigation, nestedTable, lossyOrder} from './pages';
import {parserChoice, truncatedPdf, pdfLayout} from './documents';
import {targetAndRaw, kenlmCounts} from './counts';
import {classifierProjection, densityRatio} from './scores';
import {budgetAtFilter} from './retention';

const scenes: Record<string, (g: Stage, b: Clock) => void> = {
  page_before_words: pageBeforeWords,
  keep_navigation: keepNavigation,
  nested_table: nestedTable,
  lossy_order: lossyOrder,
  parser_choice: parserChoice,
  truncated_pdf: truncatedPdf,
  pdf_layout: pdfLayout,
  target_and_raw: targetAndRaw,
  kenlm_counts: kenlmCounts,
  classifier_projection: classifierProjection,
  density_ratio: densityRatio,
  budget_at_filter: budgetAtFilter,
};

export function paintAct1(g: Stage, b: Clock) {
  scenes[b.row.id](g,b);
}
