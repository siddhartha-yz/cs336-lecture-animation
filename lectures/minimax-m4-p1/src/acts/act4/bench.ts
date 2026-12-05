// Figure 6 and the transition from single-kernel throughput to cluster utilisation.
import {Clock, Stage, P, arc, ink, mix, on, ramp, roofline, type Roof} from './kit';

const methods = [
  ['QSA', P.purple], ['GLM DSA', P.blue], ['V4-Pro CSA', P.cyan],
  ['MSA', P.axis], ['MSA2', P.coral],
] as const;
const workloads = [
  {name:'BF16 Forward', cue:'f398', ratios:[null, null, null, 1, 3.98]},
  {name:'BF16 Backward', cue:'f154', ratios:[null, null, null, 1, 1.54]},
  {name:'FP8 Prefill', cue:'f448', ratios:[null, null, null, 1, 4.48]},
  {name:'FP8 Decode', cue:'f800', ratios:[.70, 3.88, 6.30, 1, 8.00]},
];

export function throughput(g:Stage, b:Clock) {
  const a = b.intro(.4);
  g.paper([118, 132, 1684, 736], a);
  ink(g, 'Fig 6   稀疏注意力核函数吞吐', 184, 194, 38, a, P.bg, 'left');
  ink(g, 'Relative TFLOP/s   ·   MSA = 1×', 1732, 194, 26, a, P.bg, 'right');
  const axis = on(b,'measuring');
  methods.forEach(([method,c], i) => {
    const x = 330 + i*280;
    g.data([x, 254, 30, 22], c, .9*axis);
    ink(g, method, x+56, 265, 24, axis, P.bg, 'left');
  });
  const base = 690, scale = 38, x0 = 240;
  for (const n of [0,2,4,6,8]) {
    const y = base-n*scale;
    g.line([x0, y, n===0 ? 1744 : x0+14, y], P.axis, n===0 ? 2 : 1, (n===0 ? 1 : .35)*axis);
    ink(g, String(n)+'×', x0-27, y, 21, axis, P.bg, 'right', 'number');
  }
  workloads.forEach(({name,cue,ratios},group) => {
    const start = 283 + group*368, groupOn = on(b,cue,48);
    ink(g, name, start+135, 743, 25, axis, P.bg);
    ratios.forEach((ratio,i) => {
      const x = start+58*i, c = methods[i][1];
      if (ratio === null) {
        // The extract gives no height for this slot. A cross below the axis has no magnitude.
        g.line([x+15,base+8,x+25,base+18], P.axis, 1.5, axis);
        g.line([x+25,base+8,x+15,base+18], P.axis, 1.5, axis);
        return;
      }
      const t = i===3 ? on(b,'relative',40) : groupOn, h = ratio*scale*t;
      if (h>0) g.data([x,base-h,40,h], c, .91*t);
      const labelled = i===4 || (group===3 && i!==3);
      if (labelled) {
        const label = group===3 && i===1 ? on(b,'f388') : group===3 && i===2 ? on(b,'f630') : groupOn;
        // Labels stay at their final height while the bars settle beneath them.
        ink(g, ratio.toFixed(2)+'×', x+(group===3 && i===0 ? 5 : 20), base-ratio*scale-31, 22, label, P.bg, 'center','number');
      }
    });
  });
  ink(g, '×  数值未列出', 184, 822, 22, axis, P.axis, 'left');
  ink(g, 'MiniMax-M4 §3.1 · Fig 6 & Eq 14–17', 1758, 822, 18, a, P.bg, 'right', 'source');
}

const controls = [
  ['g', 'G = 128', 'KV Reuse · 查询头复用', 'Full MMA Tile', P.cyan],
  ['head', 'd_h = 256', 'SFU Balance · 指数吞吐', 'SFU / SRAM', P.lightCyan],
  ['shared', 'Shared-KV Q-Outer', '8× Fewer Reads', 'Atomics · 57.1%', P.green],
  ['block', 'B_k = 16', '8× Finer Selection', '4 KiB  ·  32-bit TopK', P.gold],
] as const;
export function fourKnobs(g:Stage, b:Clock) {
  const a = ramp(b.frame, 0, 24);
  ink(g, '硬件联合设计', 960, 175, 42, a);
  ink(g, 'From Registers to SSD Pages', 960, 239, 30, a, P.gloss);
  let total = 0;
  controls.forEach(([cue,name,first,last,c],i) => {
    const x = 360+400*i, y = 424, u = on(b,cue,70);
    total += u;
    const start = .76*Math.PI, end = 2.24*Math.PI;
    g.path(arc(x,y,85,start,end), P.axis, 3, a, true);
    g.path(arc(x,y,85,start,mix(start,end,u)), c, 5, u);
    const theta = mix(start,end,u);
    g.line([x,y,x+64*Math.cos(theta),y+64*Math.sin(theta)], c, 4, a);
    g.dot(x,y,9,c,a);
    ink(g, name, x, 566, 30, a, c);
    ink(g, first, x, 625, 25, u, P.white);
    const detail = i===2 ? on(b,'atomics') : i===3 ? on(b,'topk') : u;
    ink(g, last, x, 674, 24, detail, P.gloss);
  });
  const x = 260, w = 1400;
  g.rect([x,754,w,24], P.axis, 2, a, true);
  if (total>0) g.data([x+3,757,(w-6)*total/4,18],P.green,.85*a);
  ink(g, 'Roofline Efficiency · 硬件效率', 960, 834, 28, a, P.gloss);
}

const stalls = [
  {cue:'skew', label:'ViT Skew · 视觉负载偏斜', col:2, row:0},
  {cue:'expert', label:'MoE Hotspots · 专家拥堵', col:7, row:1},
  {cue:'cp', label:'CP Comm Stalls · 通信阻塞', col:4, row:2},
  {cue:'hardware', label:'Node Failures · 节点故障', col:6, row:3},
] as const;
export function clusterBridge(g:Stage, b:Clock) {
  const a = b.intro(.5), zoom = on(b,'once',230), lattice = on(b,'t274',150);
  const cx = 672, cy = 484, width = mix(840,66,zoom), height = mix(330,42,zoom);
  const graph:Roof = {box:[cx-width/2,cy-height/2,width,height],ridge:.58};
  ink(g, 'MSA2 Kernel · 单核吞吐', cx, 178, 36, a);
  ink(g, '8.00× FP8 Decode', cx, 232, 32, a, P.gold);
  // A fixed central GPU contains the original roofline after the pullback.
  const dx = 122, dy = 92, x0 = cx-4*dx, y0 = cy-2*dy;
  for (let row=0; row<5; row++) {
    const y = y0+row*dy;
    g.line([x0,y,x0+8*dx,y], P.axis, 2, lattice);
  }
  for (let col=0; col<9; col++) {
    const x = x0+col*dx;
    g.line([x,y0,x,y0+4*dy], P.axis, 2, lattice);
  }
  for (let row=0; row<5; row++) for (let col=0; col<9; col++) {
    const x = x0+col*dx, y = y0+row*dy;
    const center = col===4 && row===2;
    g.data([x-41,y-31,82,62],center ? P.bg : P.blue,.88*lattice);
    const stall = stalls.find(s => s.row===row && s.col===col);
    if (stall) g.data([x-41,y-31,82,62],P.coral,.92*on(b,stall.cue));
  }
  roofline(g, graph, a, a, a, 0);
  ink(g, '2.74T Multimodal MoE   ·   1M Context', cx, 759, 30, lattice,P.lightCyan);
  ink(g, 'Cluster MFU · 集群利用率', 1470, 260, 30, on(b,'cluster'),P.white);
  stalls.forEach(({cue,label},i) => {
    const u = on(b,cue);
    g.data([1260,337+84*i,18,18],P.coral,u*.88);
    ink(g,label,1306,346+84*i,26,u,P.white,'left');
  });
  ink(g, 'Global Barrier · 全局同步', 1494, 691, 28, on(b,'barriers'),P.coral);
  ink(g, 'Act 5   ·   §3.2   分布式训练基础设施', 1384, 827, 32, on(b,'act5'),P.gold);
}
