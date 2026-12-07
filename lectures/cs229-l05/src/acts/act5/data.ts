// Domain data & mathematical constants for Stanford CS229 L05 · Act 5 (Naive Bayes & Text Classification).
// Grounded 100% in intake/cs229-l05/sources.md and act5-brief.md (Ch. 4 §4.2, pp. 42-46). Pure English v4.
import {PALETTE as P} from '../../theme/palette';

export type VocabRow = {
  readonly idx: string;
  readonly word: string;
  readonly bit: 0 | 1 | null;
  readonly tag?: string;
  readonly highlight?: 'active' | 'cs229' | 'ellipsis';
};

/** Canonical CS229 L05 §4.2 vocabulary binary feature vector rows (pure English). */
export const VOCAB_ROWS: readonly VocabRow[] = [
  {idx: '#1', word: 'a', bit: 1, highlight: 'active'},
  {idx: '#2', word: 'aardvark', bit: 0},
  {idx: '#3', word: 'aardwolf', bit: 0},
  {idx: '', word: '...', bit: null, highlight: 'ellipsis'},
  {idx: '#2,087', word: 'buy', bit: 1, highlight: 'active'},
  {idx: '', word: '...', bit: null, highlight: 'ellipsis'},
  {idx: '#4,312', word: 'CS229', bit: 0, tag: '+ corpus', highlight: 'cs229'},
  {idx: '', word: '...', bit: null, highlight: 'ellipsis'},
  {idx: '#n', word: 'zymurgy', bit: 0, tag: 'fermentation'},
] as const;

export type CorpusEmail = {
  readonly hasBuy: boolean;
  readonly snippet: string;
};

/** Miniature training corpus tiles for Scene 47 MLE counting (9/12 spam contain "buy", 2/18 non-spam). */
export const SPAM_CORPUS: readonly CorpusEmail[] = [
  {hasBuy: true, snippet: 'buy now'},
  {hasBuy: true, snippet: 'buy meds'},
  {hasBuy: false, snippet: 'free prize'},
  {hasBuy: true, snippet: 'buy cheap'},
  {hasBuy: true, snippet: 'best buy'},
  {hasBuy: true, snippet: 'buy today'},
  {hasBuy: true, snippet: 'buy gold'},
  {hasBuy: false, snippet: 'urgent win'},
  {hasBuy: true, snippet: 'buy pills'},
  {hasBuy: false, snippet: 'claim cash'},
  {hasBuy: true, snippet: 'buy deal'},
  {hasBuy: true, snippet: 'buy 50%'},
] as const;

export const HAM_CORPUS: readonly CorpusEmail[] = [
  {hasBuy: false, snippet: 'hw3'},
  {hasBuy: false, snippet: 'meet'},
  {hasBuy: true, snippet: 'buy'},
  {hasBuy: false, snippet: 'cs229'},
  {hasBuy: false, snippet: 'notes'},
  {hasBuy: false, snippet: 'lunch'},
  {hasBuy: false, snippet: 'class'},
  {hasBuy: false, snippet: 'ta hr'},
  {hasBuy: false, snippet: 'proj'},
  {hasBuy: false, snippet: 'plan'},
  {hasBuy: true, snippet: 'buy'},
  {hasBuy: false, snippet: 'paper'},
  {hasBuy: false, snippet: 'talk'},
  {hasBuy: false, snippet: 'draft'},
  {hasBuy: false, snippet: 'quiz'},
  {hasBuy: false, snippet: 'email'},
  {hasBuy: false, snippet: 'final'},
  {hasBuy: false, snippet: 'grade'},
] as const;

export type AreaBin = {
  readonly bin: number;
  readonly range: string;
  readonly pSpam: number;
  readonly pHam: number;
};

/** Official CS229 Notes §4.2 5-bin discretization table for Living Area (sq. ft.), 890 sq. ft. -> Bin 3. */
export const LIVING_AREA_BINS: readonly AreaBin[] = [
  {bin: 1, range: '< 400', pSpam: 0.12, pHam: 0.24},
  {bin: 2, range: '400–800', pSpam: 0.22, pHam: 0.34},
  {bin: 3, range: '800–1200', pSpam: 0.38, pHam: 0.20},
  {bin: 4, range: '1200–1600', pSpam: 0.19, pHam: 0.14},
  {bin: 5, range: '> 1600', pSpam: 0.09, pHam: 0.08},
] as const;

export type PillarWord = {
  readonly idx: string;
  readonly word: string;
  readonly phi1: number; // p(x_j=1 | y=1) visual height
  readonly phi0: number; // p(x_j=1 | y=0) visual height
  readonly unseen?: boolean;
};

/** 3D Word Probability Pillar Array for Q#3 (#50): word #35,000 "neurips" collapses to 0 in both classes. */
export const PILLAR_WORDS: readonly PillarWord[] = [
  {idx: '#1', word: 'a', phi1: 0.86, phi0: 0.90},
  {idx: '#2,087', word: 'buy', phi1: 0.78, phi0: 0.18},
  {idx: '#8,412', word: 'paper', phi1: 0.14, phi0: 0.66},
  {idx: '#35,000', word: 'neurips', phi1: 0.0, phi0: 0.0, unseen: true},
  {idx: '#39,831', word: 'price', phi1: 0.72, phi0: 0.22},
  {idx: '#42,105', word: 'review', phi1: 0.16, phi0: 0.58},
  {idx: '#50,000', word: 'zymurgy', phi1: 0.08, phi0: 0.12},
] as const;

/** Spark-bar heights for Scene 46 three-group parameter visualization. */
export const SPAM_SPARK: readonly number[] = [0.85, 0.22, 0.74, 0.15, 0.92, 0.48, 0.66, 0.19, 0.81, 0.34];
export const HAM_SPARK: readonly number[] = [0.90, 0.58, 0.16, 0.72, 0.24, 0.64, 0.18, 0.83, 0.29, 0.61];

export const STREAM_COLORS = Object.freeze({
  spam: P.cyan,
  ham: P.coral,
  pos: P.green,
  ebay: P.purple,
  prior: P.gold,
});
