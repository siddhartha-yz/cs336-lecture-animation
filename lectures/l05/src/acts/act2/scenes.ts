import type {ActPainter,Mark,Pose} from '../../stage';
import {Clock,Stage,type Scene,at,ease,mix} from './ink';
import {hierarchy,warp,scheduler} from './execution';
import {hiding,pressure} from './residency';
import {fork,cpuPick,serial,branchless} from './divergence';
import {history,engines} from './engines';
import {peaks,amdahl} from './costs';

const order:[string,Scene][]=[
  ['programming_hierarchy_thread_block_grid',hierarchy],
  ['simt_and_32_thread_warps',warp],
  ['warp_scheduler_student_qa',scheduler],
  ['zero_cost_latency_hiding',hiding],
  ['occupancy_ceiling_register_pressure',pressure],
  ['warp_divergence_riddle_q',fork],
  ['serialized_branching_and_masking',serial],
  ['branchless_predication_relu',branchless],
  ['from_pixel_shaders_to_volta_v100',history],
  ['cuda_cores_vs_tensor_cores_mma',engines],
  ['ten_x_matmul_privilege_gap',peaks],
  ['amdahls_new_non_matmul_bottleneck',amdahl],
];
const index=new Map(order.map(([id],i)=>[id,i]));
// Unrelated instruments clear their dense lettering before the shared scene
// dissolve. All other cuts retain an actual object: the block, bank or masks.
const resetBefore=new Set([2,3,5,8,9,11]);
function attenuate(g:Stage,alpha:number,rise=1){
  for(const m of g.items){
    m.a*=alpha;
    if(m.kind==='text'&&/[\u3400-\u9fff]/u.test(m.value))m.rise=Math.min(m.rise,rise);
  }
}

function markOrigin(m:Mark){
  return m.kind==='rect'||m.kind==='plate'?m.box:m.kind==='line'?m.dots:
    m.kind==='path'?m.points[0]:[m.x,m.y];
}
// Keep the register allocations / the two masks lit while their annotations
// change. A successor's number never shares the predecessor's number line.
function keptAtJoin(m:Mark,bank:boolean){
  const [x,y]=markOrigin(m);
  if(bank)return (x>=220&&x<=1090&&y>=238&&y<480)||
    (x>=415&&y>=679&&y<=780)||
    (m.kind==='text'&&['寄存器堆 · Register file','发射 · Issue'].includes(m.value));
  return m.kind!=='text'&&x>=244&&x<1326&&
    ((y>=338&&y<=425)||(y>=544&&y<=631));
}

export const paintAct2:ActPainter=(g,b,row,table)=>{
  const i=index.get(row.id);
  if(i===undefined)throw Error('No Act II instrument for '+row.id);
  const f=b.frame;
  let arrive=resetBefore.has(i)?ease((f+1)/25):1;
  const leave=resetBefore.has(i+1)?ease((row.frames-f)/21):1;
  const carried:Pose[]=[];
  if(i===1&&f<184){
    const prev=table[order[0][0]],old=new Stage(g.bilingual);
    hierarchy(old,new Clock(prev,prev.frames-1));
    const travel=ease((f-46)/101), rest=1-ease((f-21)/47), dots=1-ease((f-145)/36);
    for(const m of old.items){
      if(m.kind==='dot'&&m.r===5.4){
        const lane=Math.round((m.y-286)/26)*8+Math.round((m.x-785)/34);
        const spread=1+.037*(1-ease((f-row.cues.warp+1)/50));
        m.x=mix(m.x,960+(233+lane*46-960)*spread,travel);
        m.y=mix(m.y,628,travel); m.r=mix(5.4,8.5,travel); m.a*=dots;
      }else m.a*=rest;
    }
    carried.push(old.pose);arrive=ease((f-95)/81);
  }
  if(i===0 && f<row.cues.chapterOut+28){
    // The common chapter title already fades on the speech clock. Place the
    // schematic's ink in the latter half of that dissolve, not over its words.
    arrive=ease((f-row.cues.chapterOut+11)/33);
  }
  if(i===6 && f<row.cues.gpu+35){
    if(f<54){
      const q=table[order[5][0]],old=new Stage(g.bilingual);
      fork(old,new Clock(q,q.frames-1));
      attenuate(old,1-ease((f-22)/30));carried.push(old.pose);
    }
    const pulse=at(b,'cpu',26,10)*(1-at(b,'gpu',26,-31));
    if(pulse>0){
      const cpu=new Stage(g.bilingual);cpuPick(cpu,b);attenuate(cpu,pulse,pulse);carried.push(cpu.pose);
    }
    arrive=at(b,'gpu',31,-7);
  }
  if(i===7&&f<75){
    const prev=table[order[6][0]],old=new Stage(g.bilingual);
    serial(old,new Clock(prev,prev.frames-1));
    const a=1-ease((f-42)/32);
    for(const m of old.items)m.a*=keptAtJoin(m,false)?0:a;
    carried.push(old.pose);
  }
  if(i===10){
    const chart=row.cues.chart;
    if(f<chart+4){
      const prev=table[order[9][0]],old=new Stage(g.bilingual);
      engines(old,new Clock(prev,prev.frames-1+f));
      const focus=ease((f-row.cues.privilege+1)/37);
      for(const m of old.items){
        const x=m.kind==='rect'||m.kind==='plate'?m.box[0]:m.kind==='line'?m.dots[0]:
          m.kind==='path'?m.points[0][0]:m.x;
        if(x<900)m.a*=1-.82*focus;
      }
      attenuate(old,1-ease((f-chart+31)/35));carried.push(old.pose);
    }
    arrive=ease((f-chart+5)/36);
  }
  if(arrive*leave>0){
    order[i][1](g,b);
    if(i===3||i===4||i===7){
      const change=i===3?ease((row.frames-f-1)/28):ease((f-(i===7?69:15))/25);
      if(change<1)for(const m of g.items)if(!keptAtJoin(m,i===3||i===4))m.a*=change;
    }
    attenuate(g,arrive*leave,resetBefore.has(i)?ease((f-7)/25):arrive);
  }
  return [...carried,g.pose];
};
