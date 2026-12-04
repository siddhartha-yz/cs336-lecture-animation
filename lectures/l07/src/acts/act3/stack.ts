import {P, box, die, heading, label, on, packet, span, stream, term,
  trace, type Point, type Scene} from './drawing';

const ring:Point[]=Array.from({length:8},(_,i)=>{
  const angle=(i/4-.5)*Math.PI;
  return [1225+61*Math.cos(angle),407+62*Math.sin(angle)];
});
const tree:Point[]=[[1510,344],[1460,402],[1560,402],[1428,463],[1480,463],[1540,463],[1592,463]];
const parents=[0,0,1,1,2,2];

export const topology:Scene=(g,b)=>{
  heading(g,b,'通信核函数','NVIDIA NCCL');
  const call=on(b,'call'),probe=on(b,'probe'),routes=on(b,'ring'),kernel=on(b,'cuda');
  box(g,[971,72,591,81],'dist.all_reduce(tensor)',P.blue,.55+.45*call);
  g.line([1266,164,1266,228],P.axis,2,.9,true);
  packet(g,[[1266,162],[1266,221]],on(b,'call',49),P.gold,1,8);

  // The discovery half describes physical links. The paths on the right are logical alternatives.
  g.glass([214,245,1490,294],P.green,.46+.54*on(b,'library'));
  label(g,'NCCL',288,321,67,P.white,1,'left');
  label(g,'“nickel”',292,392,39,P.gold,on(b,'nickel'),'left');
  label(g,'nvidia-smi topo -m',278,482,24,P.white,.35+.65*on(b,'command'),'left','mono');
  const switchX=817;
  for(let i=0;i<8;i++){
    const x=613+i*57,lit=on(b,'probe',38,i*9);
    g.line([x,363,x,398],P.lightCyan,2,.20+.80*lit);
    g.glass([x-18,324,36,37],P.lightCyan,.32+.68*lit);
  }
  g.glass([590,398,450,58],P.blue,.48+.52*probe);
  label(g,'NVSwitch',switchX,427,21,P.white);
  label(g,'8 GPU · NV18',switchX,284,27,P.white,.38+.62*on(b,'nv18'));
  g.path([[593,342],[565,342],[565,492],[700,492]],P.gloss,2,on(b,'nic'));
  label(g,'PCIe · NIC',switchX,493,26,P.white,on(b,'nic'));
  g.line([1057,410,1110,410],P.lightCyan,2.6,.28+.72*routes,true);
  const closed=[...ring,ring[0]];
  g.path(closed,P.axis,2,.68);
  trace(g,closed,on(b,'ring',78),P.gold,1,3);
  for(const pt of ring)g.dot(...pt,6,P.gold,.40+.60*routes);
  label(g,'Ring',1225,291,30,P.white,.5+.5*routes);
  const branch=on(b,'tree');
  for(let j=1;j<tree.length;j++){
    const path:Point[]=[tree[parents[j-1]],tree[j]];
    g.path(path,P.axis,2,.68);
    trace(g,path,on(b,'tree',32,j*5),P.lightCyan);
  }
  for(const pt of tree)g.dot(...pt,6,P.lightCyan,.40+.60*branch);
  label(g,'Tree',1510,291,30,P.white,.5+.5*branch);

  const dispatch:Point[]=[[1225,548],[1225,582],[562,582],[562,626]];
  g.path(dispatch,P.axis,2,.64);
  trace(g,dispatch,on(b,'launch',81),P.gold);
  packet(g,dispatch,span(b,'launch','send'),P.gold);
  const exchange=on(b,'send');
  die(g,375,637,374,118,kernel);
  die(g,1209,637,374,118,on(b,'receive'));
  label(g,'GPU 0 · SM',562,808,33);
  label(g,'GPU 1 · SM',1396,808,33);
  const tx:Point[]=[[770,686],[1187,686]],rx:Point[]=[[1187,721],[770,721]];
  g.line([770,686,1187,686],P.green,4,.34+.66*exchange,true);
  g.line([1187,721,770,721],P.green,4,.34+.66*on(b,'receive'),true);
  term(g,'通信核','CUDA kernel',980,630,27,P.gold,.4+.6*kernel);
  packet(g,tx,span(b,'packets','library'),P.gold,1,10);
  for(const phase of [0,.5]){
    stream(g,tx,b.frame,105,phase,P.gold,on(b,'send'),7);
    stream(g,rx,b.frame,117,phase,P.lightCyan,on(b,'receive'),7);
  }
  // The last spoken reminder singles out the executing SMs, in place on the die.
  const confirm=on(b,'gpu')*(1-.44*on(b,'kernel'));
  g.rect([394,651,183,90],P.gold,2.5,confirm);
};

export const backends:Scene=(g,b)=>{
  heading(g,b,'同一行集合通信','torch.distributed');
  const api=on(b,'api'),fork=on(b,'fork'),gpu=on(b,'gpu'),laptop=on(b,'laptop');
  const same=on(b,'same'),primitive=on(b,'primitive');
  const left=(.32+.68*gpu)*(1-.68*laptop*(1-same));
  const right=.28+.72*laptop;
  const native=on(b,'native')*(1-api);
  label(g,'ncclAllReduce(…)',960,174,27,P.gloss,native,'center','mono');
  box(g,[621,213,678,88],'dist.all_reduce(tensor)',P.blue,.50+.30*api+.20*on(b,'call'),38);
  const junction:Point=[960,368];
  const toGPU:Point[]=[[960,309],junction,[543,368],[543,439]];
  const toCPU:Point[]=[[960,309],junction,[1377,368],[1377,439]];
  for(const [path,ink,activity] of [[toGPU,P.green,left],[toCPU,P.lightCyan,right]] as const){
    g.path(path,P.axis,2,.8,true);
    trace(g,path,on(b,'fork',74),ink,activity,3);
    stream(g,path,b.frame,148,0,ink,fork*activity);
  }
  box(g,[312,454,462,75],'backend="nccl"',P.green,left,32);
  box(g,[1146,454,462,75],'backend="gloo"',P.lightCyan,right,32);

  // Two SXM devices exchange packets; the other route terminates on the laptop CPU.
  for(const x of [307,555])die(g,x,646,226,77,on(b,'nccl'),left);
  g.line([543,539,543,614],P.green,2.4,left,true);
  g.line([326,617,763,617],P.green,3,left);
  for(const x of [420,668])g.line([x,617,x,638],P.green,2,left);
  stream(g,[[420,637],[420,617],[668,617],[668,637]],b.frame,109,0,P.gold,on(b,'nvlink')*left);
  label(g,'NVLink / InfiniBand',543,778,35,P.green,on(b,'rdma')*left);
  g.line([1377,539,1377,572],P.lightCyan,2.4,right,true);
  g.rect([1190,585,374,145],P.lightCyan,2.4,right,true);
  g.glass([1282,616,190,83],P.lightCyan,right);
  label(g,'CPU',1377,657,39,P.white,right);
  g.path([[1190,730],[1152,754],[1602,754],[1564,730]],P.lightCyan,2.4,right,true);
  label(g,'Laptop · Gloo',1377,802,32,P.lightCyan,laptop);
  // FSDP sits above the same primitive, outside either hardware branch.
  const wrapper=on(b,'fsdp');
  g.rect([1477,121,231,68],P.gloss,2,wrapper*.55,false,true);
  label(g,'FSDP',1592,155,31,P.gloss,wrapper*.78);
  g.path([[1477,155],[1414,155],[1414,256],[1319,256]],P.axis,1.8,wrapper,false,true);
  g.rect([612,204,696,106],P.gold,2.6,primitive);
};
