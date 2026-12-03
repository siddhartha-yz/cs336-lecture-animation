import {type Clock,type Stage,mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchor,travel} from '../apparatus';

// The physical boundary changes; the four levels keep their positions.
const focus:Record<string,number>={
  single_to_multi_gpu_unifying_thesis:0,two_reasons_capacity_and_throughput:1,
  four_tier_generalized_hierarchy:-1,classic_pcie_and_home_ethernet_bottleneck:3,
  datacenter_nvlink_and_nvswitch_node:2,scaling_beyond_a_node_infiniband_pods:3,
  traditional_tcp_kernel_copy_vs_rdma:3,nvl72_rack_domain_and_roce_ethernet:2,
  odd_nine_gpu_straggler_riddle_q:3,bottleneck_link_and_tpu_torus_contrast:3,
  executable_multiprocessing_lecture_note:2,two_part_lecture_roadmap:-1,
};
const tiers=[
  ['片上 · On chip','SRAM',P.gold],['单卡 · On device','HBM',P.green],
  ['节点内 · Intra-node','NVLink',P.cyan],['节点间 · Inter-node','InfiniBand',P.purple],
] as const;
export function paintAct1(g:Stage,b:Clock){
  anchor(g,b);
  const level=focus[b.row.id],u=travel(b);
  if(b.row.id==='odd_nine_gpu_straggler_riddle_q'||b.row.id==='bottleneck_link_and_tpu_torus_contrast'){
    // Keep both node boundaries on screen across the question and its reveal.
    g.rect([244,305,795,360],P.cyan,2,1,true);
    g.rect([1351,305,300,360],P.coral,2,1,true);
    g.text('节点 A · Node A',641,356,38,'anchor');
    g.text('节点 B · Node B',1501,356,38,'anchor');
    for(let i=0;i<8;i++){
      const x=303+(i%4)*178,y=407+(i<4?0:1)*119;
      g.glass([x,y,144,86],P.cyan);
      g.text('GPU '+i,x+72,y+43,29,'anchor',{font:'mono'});
    }
    g.glass([1423,465,156,90],P.coral);
    g.text('GPU 8',1501,510,29,'anchor',{font:'mono'});
    g.line([1040,510,1350,510],P.coral,3,.9,true);
    g.dot(mix(1050,1338,u),510,8,P.gold);
    g.text('NVLink',641,713,33,'gloss',{color:P.lightCyan,font:'math'});
    g.text('跨机 · Inter-node',1195,566,26,'gloss',{color:P.gloss});
    return;
  }
  tiers.forEach(([label,name,color],i)=>{
    const y=288+115*i,x=755-146*i,w=1920-2*x,a=i===level||level===-1?1:.36;
    g.glass([x,y,w,88],color,a);
    g.text(name,960,y+45,41,'anchor',{font:'math'});
    g.text(label,x-24,y+45,27,'gloss',{align:'right',color:i===level?color:P.gloss});
    g.dot(mix(x+18,x+w-18,u),y+81,4,color,a);
  });
}
