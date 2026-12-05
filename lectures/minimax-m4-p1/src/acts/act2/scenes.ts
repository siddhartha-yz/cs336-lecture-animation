import type {Clock, Stage} from './kit';
import {foundation, overview} from './core';
import {eqOne, sharedKv, voRope} from './value';
import {blockSparse, granularity} from './blocks';
import {indexHeads, poolKeys, scoreBlocks} from './indexer';
import {lookahead, multimodal} from './bridge';

const scenes:Record<string, (g:Stage, b:Clock) => void> = {
  msa_two_branch_foundation: foundation,
  msa2_four_evolutions_overview: overview,
  shared_kv_mqa_128_to_1: sharedKv,
  vo_rope_rounding_trap_question: voRope,
  rotary_free_value_192_reveal: eqOne,
  fine_grained_block_sparse_eq2: blockSparse,
  why_16_beats_token_level_1: granularity,
  compressed_multi_head_indexer_eq3: indexHeads,
  four_x_key_compression_eq4: poolKeys,
  exp_free_scoring_and_kl_align_eq5: scoreBlocks,
  indexer_lookahead_m2_eq6: lookahead,
  msa2_to_multimodal_bridge: multimodal,
};
export const paintAct2 = (g:Stage, b:Clock) => scenes[b.row.id](g, b);
