import {Clock,Stage,mix} from '../../stage';
import {cells,focus,ink,label,lanes} from '../../instruments';
import {PALETTE as P} from '../../theme/palette';
type Draw=(g:Stage,b:Clock)=>void;
const cols=[P.cyan,P.green,P.purple,P.gold];
function ring(g:Stage,b:Clock) {
  label(g,'环状注意力 · Ring attention','Q stays   ·   KV moves');
  const xy:[[number,number],[number,number],[number,number],[number,number]]=[[410,263],[1510,263],[1510,638],[410,638]];
  xy.forEach(([x,y],i)=>{
    const [X,Y]=xy[(i+1)%4];
    const dx=Math.sign(X-x),dy=Math.sign(Y-y);
    g.line([x+dx*79,y+dy*46,X-dx*79,Y-dy*46],P.blue,3,1,true,true);
  });
  xy.forEach(([x,y],i)=>{
    g.glass([x-77,y-44,154,88],cols[i]);g.text('Q'+i,x,y,37,'formula');
  });
  xy.forEach(([x,y],i)=>{
    const [X,Y]=xy[(i+1)%4],t=focus(b);
    const dx=Math.sign(X-x),dy=Math.sign(Y-y);
    const cx=mix(x+dx*101,X-dx*101,t),cy=mix(y+dy*58,Y-dy*58,t);
    g.data([cx-21,cy-10,42,20],cols[i]);
  });
}
function experts(g:Stage,b:Clock,name:string) {
  label(g,name,'Tokens → Experts');
  const targets=[2,0,3,1],t=focus(b);
  for(let j=0;j<4;j++){
    const y=250+j*130,Y=250+targets[j]*130;
    g.line([535,y,1350,Y],cols[targets[j]],2.2,.68);
    g.glass([350,y-35,185,70],P.cyan);g.text('x'+j,442,y,33,'formula');
    g.glass([1350,y-35,220,70],cols[j]);g.text('E'+j,1460,y,33,'formula');
    g.dot(mix(552,1328,t),mix(y,Y,t),10,cols[targets[j]]);
  }
}
function axes(g:Stage,b:Clock,title:string) {
  label(g,title,'DP  /  PP  /  TP  /  CP  /  EP');
  lanes(g,b,[['Batch',['Samples'],P.green],['Model',['Layers','Width'],P.cyan],
    ['Sequence',['Tokens'],P.purple],['MoE',['Experts'],P.gold]],3);
}
const scenes:Record<string,Draw>={
  sp_vs_cp_naming_clarification:(g,b)=>{label(g,'序列分工 · SP / CP','Sequence axis');lanes(g,b,[
    ['SP',['Norm / Dropout'],P.cyan],['CP',['Attention','MLP','Norm'],P.green]],1);},
  ring_attention_kv_circulation:ring,
  striped_zigzag_causal_load_balance:(g,b)=>{
    label(g,'因果掩码 · Causal mask','Contiguous / Zigzag');
    for(const [side,x] of [333,1058].entries()) cells(g,8,8,x,228,530,468,(r,c)=>
      [cols[side?Math.min(r,7-r):Math.floor(r/2)],c<=r?ink(r===0||r===7,focus(b)):.07]);
  },
  expert_parallelism_moe_foundation:(g,b)=>experts(g,b,'专家并行 · Experts'),
  why_megatron_prefers_ep_over_tp:(g,b)=>{label(g,'专家矩阵 · Expert weights','EP / TP');lanes(g,b,[
    ['EP',['W expert 0','W expert 1'],P.gold],['TP',['W₀ / T','W₁ / T'],P.cyan]],0);},
  ep_all_to_all_latency_bottleneck:(g,b)=>experts(g,b,'词元派发 · Dispatch'),
  deepep_undocumented_ptx_and_hybridep:(g,b)=>experts(g,b,'专家通信 · DeepEP'),
  asymmetric_moe_attention_conflict_question:(g,b)=>{label(g,'共享网格 · Shared mesh','TP × EP ?');lanes(g,b,[
    ['Attention',['Q','K','V'],P.cyan],['MoE',['E₀','E₁','E₂','E₃'],P.gold]],1);},
  decoupled_parallel_folding_reveal:(g,b)=>{label(g,'并行折叠 · Folding','TP / EP');lanes(g,b,[
    ['Attention TP',['h₀','h₁','h₂','h₃'],P.cyan],['MoE EP',['E₀','E₁','E₂','E₃'],P.gold]],0);},
  shared_expert_local_overlap_trick:(g,b)=>{label(g,'共享专家 · Shared expert','Compute ∥ Dispatch');lanes(g,b,[
    ['Local',['Shared expert'],P.green],['Network',['Dispatch','Routed experts','Combine'],P.gold]],0);},
  complete_five_axis_toolbox_recap:(g,b)=>axes(g,b,'并行轴 · Training axes'),
  act5_bridge_to_4d_playbook:(g,b)=>axes(g,b,'集群配置 · Cluster layout'),
};
export const paintAct5=(g:Stage,b:Clock)=>scenes[b.row.id](g,b);
