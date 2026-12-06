import {Clock, Stage, ease, mix, type Painter} from './geometry';
import {clinicalTasks, nineSectors, privacyPatterns} from './fieldwork';
import {freshCutoff, privateWriting, splitWall} from './provenance';
import {orderDisclosure, orderQuestion} from './exchangeability';
import {brokenItems, emptyOutput} from './audit';
import {closing, purposeMethod} from './decisions';

const scenes: Record<string, Painter> = {
  nine_sectors: nineSectors,
  clinical_tasks: clinicalTasks,
  privacy_and_patterns: privacyPatterns,
  where_split_went: splitWall,
  order_question: orderQuestion,
  original_order_and_disclosure: orderDisclosure,
  fresh_after_cutoff: freshCutoff,
  private_writing: privateWriting,
  unanswerable_items: brokenItems,
  empty_agent_output: emptyOutput,
  purpose_and_method: purposeMethod,
  closing_end: closing,
};

export function paintAct7(g: Stage, b: Clock) {
  scenes[b.row.id](g,b);
  // The compositor borrows the outgoing geometry for 26 frames. Clear its
  // lettering first. The question and the final hold each retain their last pose.
  const first = b.row.id === 'nine_sectors';
  const incoming = ease((b.frame - (first ? 0 : 15)) / 22);
  const textIn = b.row.id === 'original_order_and_disclosure' ? ease((b.frame-26)/21) : incoming;
  const outgoing = b.row.holdFrames ? 1 : ease((b.remaining-1) / 22);
  if (incoming === 1 && outgoing === 1 && textIn === 1) return;
  for (const mark of g.items) {
    mark.a *= (mark.kind === 'text' || mark.kind === 'tex') ? textIn*outgoing : mix(.25,1,incoming)*mix(.25,1,outgoing);
  }
}
