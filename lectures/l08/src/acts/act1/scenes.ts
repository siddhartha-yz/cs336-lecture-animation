import {Clock, Stage, mix} from '../../stage';
import {bars,cells,focus,ink,label,lanes} from '../../instruments';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g:Stage,b:Clock)=>void;
function nodes(g:Stage,b:Clock,anchor:string) {
  label(g,anchor,'8 × H100 / node');
  const t=focus(b);
  for(const [j,x] of [340,1090].entries()) {
    const c=j?P.green:P.cyan;
    g.line([x+200,358,x+200,482],c,3);
    g.line([x+200,358,960,252],P.lightCyan,3);
    g.glass([x,475,400,72],c);
    g.text('NVSwitch',x+200,512,33,'anchor');
    for(let i=0;i<8;i++) {
      const cx=x+25+i*50;
      g.line([cx,547,cx,625],c,2);
      g.data([cx-18,625,36,80],c,ink(i===0||j===1,t));
    }
  }
  g.glass([801,196,318,72],P.gold);
  g.text('交换机 · Spine',960,232,32,'anchor');
  g.dot(mix(540,960,t),mix(358,252,t),8,P.gold);
}
function mesh(g:Stage,b:Clock,question=false) {
  label(g,'环面切片 · Torus',question?'Traffic pattern ?':'ICI');
  const t=focus(b);
  for(let r=0;r<4;r++) {
    const y=255+126*r;
    g.line([395,y,1505,y],P.cyan,2);
    g.path([[395,y],[347,y],[347,y-37],[1550,y-37],[1550,y],[1505,y]],P.blue,1.6,.6);
  }
  for(let c=0;c<4;c++) {
    const x=395+370*c;g.line([x,255,x,633],P.cyan,2);
    for(let r=0;r<4;r++) g.data([x-25,230+126*r,50,50],c===1?P.gold:P.cyan,ink(c===1,t));
  }
  g.dot(mix(395,765,t),381,9,P.white);
}
function rack(g:Stage,b:Clock,rows:number,cols:number,name:string) {
  label(g,name,rows+' × '+cols+' = '+rows*cols);
  const t=focus(b);
  cells(g,rows,cols,337,215,1250,483,(r,c)=>[r===0?P.gold:P.cyan, mix(.80,1-.45*c/(cols-1),t)]);
}
const scenes:Record<string,Draw>={
  datacenter_as_compute_unit:(g,b)=>nodes(g,b,'数据中心 · Datacenter'),
  dual_walls_compute_and_memory:(g,b)=>{label(g,'单卡上限 · H100','80 GB HBM');lanes(g,b,[
    ['计算 · Compute',['Tensor Cores'],P.cyan],['显存 · HBM',['Weights','Grads','Adam','Activations'],P.coral]],1);},
  intranode_vs_internode_cliff:(g,b)=>{label(g,'双向带宽 · Bandwidth','GB/s');bars(g,b,[
    ['NVLink',900,'900',P.cyan],['InfiniBand',100,'100',P.coral]],0);},
  collective_equivalence_refresher:(g,b)=>{label(g,'集合通信 · Collectives','AR = RS + AG');bars(g,b,[
    ['All-Reduce',2,'2Ψ',P.cyan],['Reduce-Scatter',1,'Ψ',P.gold],['All-Gather',1,'Ψ',P.green]],1);},
  gpu_fat_tree_all_to_all_fabric:(g,b)=>nodes(g,b,'胖树 · Fat tree'),
  tpu_3d_torus_neighbor_mesh:(g,b)=>mesh(g,b),
  topology_workload_convergence_question:(g,b)=>mesh(g,b,true),
  moe_traffic_and_virgo_convergence:(g,b)=>nodes(g,b,'交换网络 · All-to-all'),
  huawei_cloudmatrix_384_optical_rack:(g,b)=>rack(g,b,16,24,'光互连 · CloudMatrix'),
  brute_force_optics_4x_power_tax:(g,b)=>{label(g,'整机功耗 · System power','Relative power');bars(g,b,[
    ['NVIDIA',1,'1×',P.cyan],['CloudMatrix 384',4,'≈4×',P.coral]],1);},
  gb200_nvl72_sweet_spot_evolution:(g,b)=>rack(g,b,9,8,'机柜 · GB200 NVL72'),
  data_vs_model_parallel_roadmap:(g,b)=>{label(g,'并行轴 · Partition axes','Batch / Model');lanes(g,b,[
    ['数据 · DP',['Batch A','Batch B'],P.green],['模型 · MP',['Layer A','Layer B'],P.cyan]],0);},
};
export const paintAct1=(g:Stage,b:Clock)=>scenes[b.row.id](g,b);
