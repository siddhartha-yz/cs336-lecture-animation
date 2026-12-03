import {Clock,Stage} from '../../stage';
import {bars,label,lanes} from '../../instruments';
import {PALETTE as P} from '../../theme/palette';
type Draw=(g:Stage,b:Clock)=>void;
function llama(g:Stage,b:Clock,long:boolean) {
  const cp=long?8:1,dp=long?16:128;
  label(g,'Llama 3 · 405B',long?'128K  ·  16,384 H100':'8K  ·  16,384 H100');
  bars(g,b,[['Tensor',8,'8',P.cyan],['Context',cp,String(cp),P.gold],['Pipeline',16,'16',P.purple],
    ['FSDP',dp,String(dp),P.green]],long?1:3);
}
function v3(g:Stage,b:Clock,ask:boolean) {
  label(g,'DeepSeek-V3','2,048 × H800');
  lanes(g,b,[['Tensor',['TP = 1'],P.cyan],['Expert',['EP = 64','8 nodes'],P.gold],
    ['Pipeline',ask?['PP = 16','?']:['PP = 16','DualPipe'],P.green]],ask?1:2);
}
function playbook(g:Stage,b:Clock) {
  label(g,'并行布局 · Model placement','NVLink / Network');
  lanes(g,b,[['Intra-node',['TP'],P.cyan],['Inter-node',['PP'],P.gold],['Replica',['DP'],P.green]],0);
}
const scenes:Record<string,Draw>={
  narayanan_megatron_1b_to_1t_sweep:(g,b)=>{label(g,'Megatron-LM','1B → 1T   ·   3,072 A100');lanes(g,b,[
    ['Tensor',['TP ≤ 8'],P.cyan],['Pipeline',['PP = 2','…','PP = 64'],P.gold]],1);},
  olmo_7b_pure_fsdp_and_yi_classic_3d:(g,b)=>{label(g,'训练配置 · Training recipes','OLMo / Yi');lanes(g,b,[
    ['OLMo 7B',['FSDP'],P.green],['Yi',['ZeRO-1','TP','PP'],P.cyan]],0);},
  google_gemma2_tpu_zero_pipeline_proof:(g,b)=>{label(g,'Gemma 2','TPU  ·  PP = 1');lanes(g,b,[
    ['State',['FSDP'],P.green],['Activation',['TP','SP'],P.cyan]],1);},
  llama3_405b_16384_h100_4d_anatomy:(g,b)=>llama(g,b,false),
  llama3_405b_128k_context_phase_pivot:(g,b)=>llama(g,b,true),
  llama3_148_gpu_failures_fault_tolerance:(g,b)=>{label(g,'Llama 3 · Reliability','54 days');lanes(g,b,[
    ['Fleet',['16,384 H100'],P.cyan],['Hardware',['148 GPU failures'],P.coral]],1);},
  deepseek_v3_throttled_h800_question:(g,b)=>v3(g,b,true),deepseek_v3_dualpipe_ep64_reveal:(g,b)=>v3(g,b,false),
  megatron_bridge_moe_wild_recipes:(g,b)=>{label(g,'专家布局 · Megatron-Bridge','EP / PP / TP');lanes(g,b,[
    ['Mixtral 8×22B',['EP 8','PP 4','TP 4'],P.gold],['Qwen 3',['EP 32','PP 8','TP 2'],P.cyan]],1);},
  universal_frontier_convergence_laws:playbook,
  unit2_systems_bandwidth_continuum:(g,b)=>{label(g,'数据搬运 · Memory hierarchy','GPU → Cluster');lanes(g,b,[
    ['On-chip',['SRAM'],P.gold],['Device',['HBM'],P.green],['Node',['NVLink'],P.cyan],['Cluster',['InfiniBand'],P.purple]],2);},
  closing_handoff_to_l09_scaling_laws:(g,b)=>{label(g,'缩放定律 · Scaling laws','Compute budget C');lanes(g,b,[
    ['参数 · Model',['N parameters'],P.cyan],['数据 · Data',['D tokens'],P.gold]],1);},
};
export const paintAct7=(g:Stage,b:Clock)=>scenes[b.row.id](g,b);
