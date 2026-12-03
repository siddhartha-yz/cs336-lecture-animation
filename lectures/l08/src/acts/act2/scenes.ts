import {Clock,Stage} from '../../stage';
import {bars,focus,ink,label,lanes} from '../../instruments';
import {PALETTE as P} from '../../theme/palette';

type Draw=(g:Stage,b:Clock)=>void;
const tags=['DDP','ZeRO-1','ZeRO-2','FSDP'];
const colors=[P.cyan,P.green,P.gold,P.purple];
function ledger(g:Stage,b:Clock,level:number) {
  label(g,'每卡模型状态 · State / GPU','Ψ = 7.5B   ·   N = 64');
  // Coefficients of Ψ in bytes; only the stored shards shrink. No activation memory is included.
  const table=[[2,2,12],[2,2,12/64],[2,2/64,12/64],[2/64,2/64,12/64]];
  table.forEach((parts,i)=>{
    let x=503;const y=236+i*136;
    g.text(tags[i],458,y+27,33,'anchor',{align:'right'});
    parts.forEach((n,j)=>{
      const width=1060*n/16;
      g.data([x,y,width,54],colors[j],ink(i===level,focus(b)));x+=width;
    });
    const gb=parts.reduce((a,v)=>a+v,0)*7.5;
    g.text(i===0?'120 GB':gb.toFixed(1)+' GB',1591,y+27,29,'number',{align:'left',color:i===level?P.gold:P.white});
  });
  g.text('BF16 W   +   BF16 ∇W   +   FP32 Adam',960,774,30,'formula');
}
function perParam(g:Stage,b:Clock) {
  label(g,'参数账本 · AdamW','16 bytes / parameter');
  bars(g,b,[['BF16 W',2,'2 B',P.cyan],['BF16 ∇W',2,'2 B',P.green],
    ['FP32 W, m, v',12,'3 × 4 B',P.gold]],2);
}
function comm(g:Stage,b:Clock,mode:'ask'|'reduce'|'fsdp') {
  label(g,'通信量 · Collectives',mode==='ask'?'ZeRO-1 = ?':mode==='fsdp'?'FSDP = 3Ψ':'AR = RS + AG');
  if (mode==='fsdp') lanes(g,b,[['Forward',['All-Gather W'],P.cyan],['Backward',['All-Gather W','Reduce-Scatter ∇W'],P.gold]],1);
  else lanes(g,b,[['DDP',['All-Reduce ∇W'],P.cyan],
    ['ZeRO-1',mode==='ask'?['∇W → ?','W → ?']:['Reduce-Scatter ∇W','All-Gather W'],P.gold]],1);
}
const scenes:Record<string,Draw>={
  naive_ddp_zero_memory_scaling:(g,b)=>{label(g,'数据副本 · DDP','B / N');lanes(g,b,[
    ['Rank 0',['W','∇W','Adam'],P.cyan],['Rank 1',['W','∇W','Adam'],P.green]],0);},
  adamw_16_psi_byte_audit:perParam, ddp_120gb_redundancy_waste:(g,b)=>ledger(g,b,0),
  zero_stage1_optimizer_sharding:(g,b)=>ledger(g,b,1), zero_stage1_comm_cost_question:(g,b)=>comm(g,b,'ask'),
  zero_stage1_free_lunch_reveal:(g,b)=>comm(g,b,'reduce'), zero_stage2_incremental_grad_sharding:(g,b)=>ledger(g,b,2),
  zero_stage3_fsdp_full_sharding:(g,b)=>ledger(g,b,3), fsdp_3psi_communication_ledger:(g,b)=>comm(g,b,'fsdp'),
  fsdp_dual_stream_prefetch_overlap:(g,b)=>{label(g,'预取 · Prefetch','l → l + 1');lanes(g,b,[
    ['Compute',['Matmul (l)','Matmul (l + 1)'],P.green],['Network',['Gather (l + 1)','Gather (l + 2)'],P.cyan]],1);},
  critical_batch_size_scaling_wall:(g,b)=>{label(g,'批大小 · Batch','B = N × b');lanes(g,b,[
    ['Batch',['b₀','b₁','…','bₙ₋₁'],P.green],['Replica',['W','W','…','W'],P.cyan]],0);},
  unsharded_activation_wall_bridge:(g,b)=>{label(g,'显存 · HBM','FSDP');lanes(g,b,[
    ['State',['W / N','∇W / N','Adam / N'],P.cyan],['Activations',['Layer 0','Layer 1','…','Layer L'],P.coral]],1);},
};
export const paintAct2=(g:Stage,b:Clock)=>scenes[b.row.id](g,b);
