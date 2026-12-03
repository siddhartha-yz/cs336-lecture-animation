import {Clock,Stage} from '../../stage';
import {cells,focus,ink,label,lanes} from '../../instruments';
import {PALETTE as P} from '../../theme/palette';
type Draw=(g:Stage,b:Clock)=>void;
const swatches=[P.cyan,P.green,P.gold,P.purple];
function matrices(g:Stage,b:Clock,names:[string,string],pair=true) {
  label(g,'矩阵分片 · Tensor shards',pair?'Column → Row':'Row / Column');
  const t=focus(b);
  for(const [side,x] of [332,1050].entries()){
    cells(g,4,4,x,236,540,438,(r,c)=>{
      const stripe=(side===0)===pair?c:r;
      return [swatches[stripe],ink(stripe===1,t)];
    });
    g.text(names[side],x+267,742,35,'formula');
  }
}
function ledger(g:Stage,b:Clock,mode:'baseline'|'tp'|'sp'|'recompute') {
  const t=mode==='tp'||mode==='sp'||mode==='recompute';
  label(g,'激活账本 · Bytes per layer','÷ (s b h)');
  lanes(g,b,[['Norm / residual',[mode==='sp'||mode==='recompute'?'10 / T':'10'],P.gold],
    ['Projection',[t?'24 / T':'24'],P.cyan],
    ['Attention',[mode==='recompute'?'0':t?'5as / (hT)':'5as / h'],P.purple]],mode==='recompute'?2:0);
}
const scenes:Record<string,Draw>={
  naive_width_sharding_sync_trap:(g,b)=>matrices(g,b,['W₁','W₂'],false),
  megatron_mlp_column_row_pairing:(g,b)=>matrices(g,b,['W₁ · MLP','W₂ · MLP']),
  conjugate_f_and_g_autograd_duality:(g,b)=>{label(g,'共轭算子 · Megatron','f / g');lanes(g,b,[
    ['f',['Forward: copy','Backward: all-reduce'],P.cyan],
    ['g',['Forward: all-reduce','Backward: copy'],P.green]],1);},
  multi_head_attention_tp_sharding:(g,b)=>matrices(g,b,['W QKV','W O']),
  tp_nvlink_8gpu_cliff_vs_tpu_torus:(g,b)=>{label(g,'机内并行 · NVLink','T ≤ 8');cells(g,2,4,323,225,1275,470,
    (r,c)=>[swatches[c],ink(r===0,focus(b))]);},
  dynamic_activation_hump_profile:(g,b)=>{
    label(g,'激活峰值 · Activation peak','Forward  →  Backward');
    const pts:[number,number][]=[[365,658],[960,269],[1555,658]];
    g.data([365,662,1190,51],P.cyan,.82);
    g.path(pts,P.gold,5,1,true);g.dot(960,269,10,P.gold,focus(b),true);
    g.text('模型状态 · Model state',960,755,29,'anchor');
  },
  exact_34sbh_activation_byte_formula:(g,b)=>ledger(g,b,'baseline'),
  tp_10sbh_unsharded_floor_question:(g,b)=>ledger(g,b,'tp'),
  sequence_parallelism_zero_cost_reveal:(g,b)=>ledger(g,b,'sp'),
  sp_f_and_g_bar_conjugate_flip:(g,b)=>{label(g,'序列分片 · Sequence shards','AG  ↔  RS');lanes(g,b,[
    ['Norm',['s₀','s₁','s₂','s₃'],P.green],['Matmul',['All-Gather (s)'],P.cyan],
    ['Norm',['s₀','s₁','s₂','s₃'],P.green]],1);},
  selective_recompute_34sbh_over_t_bound:(g,b)=>ledger(g,b,'recompute'),
  act4_bridge_to_million_tokens_and_moe:(g,b)=>{label(g,'切分边界 · Beyond TP','34 sbh / T');lanes(g,b,[
    ['TP',['W₀','W₁','W₂','W₃'],P.cyan],['CP',['s₀','s₁','s₂','s₃'],P.green],['EP',['E₀','E₁','E₂','E₃'],P.gold]],1);},
};
export const paintAct4=(g:Stage,b:Clock)=>scenes[b.row.id](g,b);
