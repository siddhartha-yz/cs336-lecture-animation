import {clinicalTasks, nineSectors, privacyPatterns} from './sampling';
import {originalOrder, orderQuestion, splitSources} from './overlap';
import {freshAfterCutoff, privateWriting} from './provenance';
import {emptyOutput, unanswerableItems} from './audit';
import {closing, purposeMethod} from './decisions';
import {ease, type Scene} from './ink';

const scenes: Record<string, Scene> = {
  nine_sectors: nineSectors,
  clinical_tasks: clinicalTasks,
  privacy_and_patterns: privacyPatterns,
  where_split_went: splitSources,
  order_question: orderQuestion,
  original_order_and_disclosure: originalOrder,
  fresh_after_cutoff: freshAfterCutoff,
  private_writing: privateWriting,
  unanswerable_items: unanswerableItems,
  empty_agent_output: emptyOutput,
  purpose_and_method: purposeMethod,
  closing_end: closing,
};

export const paintAct7: Scene = (g, b) => {
  const {id, frames} = b.row;
  scenes[id](g, b);
  // The compositor carries the geometry across the splice. Clear unrelated
  // labels before the splice so the new type never prints over the old type.
  const incoming = ease((b.frame - 16) / 19);
  const outgoing = ease((frames - 1 - b.frame) / 19);
  for (const m of g.items) {
    if (m.kind !== 'text') continue;
    const strip = /^(?:Q|facts|answer)[₁₂₃]$/.test(m.value);
    const nurse = m.value === 'Nurse' || m.value === '护士';
    const carry = (id === 'original_order_and_disclosure' && strip) ||
      (id === 'clinical_tasks' && nurse);
    if (!carry && id !== 'nine_sectors') m.a *= incoming;
    if (id !== 'order_question' && id !== 'closing_end' &&
        !(id === 'nine_sectors' && nurse)) m.a *= outgoing;
  }
};
