import {Clock, Stage, mix} from '../../stage';
import {focus,ink,label,lanes} from '../../instruments';
import {PALETTE as P} from '../../theme/palette';
type Draw=(g:Stage,b:Clock)=>void;

// The forward wavefront: tile (p,m) cannot start before both its left and upper neighbours.
function wave(g:Stage,b:Clock,m:number) {
  const p=4, ticks=m+p-1, left=388, width=1190, dx=width/ticks, t=focus(b);
  label(g,'前向流水 · Forward wave',m===1?'M = 1':'(P − 1) / M');
  for(let r=0;r<p;r++){
    const y=230+132*r;
    g.text('GPU '+r,345,y+33,29,'anchor',{align:'right'});
    g.line([left,y+67,left+width,y+67],P.axis,1);
    for(let j=0;j<m;j++){
      const x=left+(j+r)*dx;
      g.glass([x,y,dx-5,64],j%2?P.green:P.cyan,ink(j===0,t));
      g.text('F'+(j+1),x+(dx-5)/2,y+32,28,'formula');
    }
  }
  const x=mix(left+3,left+width-3,t);
  g.line([x,206,x,717],P.gold,2,.85);
}
function split(g:Stage,b:Clock,ask=false) {
  label(g,'线性层反传 · Backward','Y = XW');
  lanes(g,b,[['dX',['dY × Wᵀ',ask?'?':'→ GPU p − 1'],P.cyan],
    ['dW',['Xᵀ × dY',ask?'?':'→ optimizer'],P.gold]],0);
}
const scenes:Record<string,Draw>={
  weights_vs_activations_paradigm_shift:(g,b)=>{label(g,'跨卡流量 · Payload','FSDP / PP');lanes(g,b,[
    ['FSDP',['Gather W','Scatter ∇W'],P.gold],['Pipeline',['Send X','Return dX'],P.cyan]],1);},
  pp_point_to_point_slow_link_advantage:(g,b)=>{label(g,'相邻级 · Neighbours','P2P');lanes(g,b,[
    ['Forward',['GPU p','X →','GPU p + 1'],P.cyan],['Backward',['GPU p','← dX','GPU p + 1'],P.green]],0);},
  naive_pipeline_stop_and_wait_bubble:(g,b)=>wave(g,b,1),gpipe_microbatching_bubble_formula:(g,b)=>wave(g,b,4),
  gpipe_vs_1f1b_activation_cap:(g,b)=>{label(g,'活跃微批 · Live activations','GPU 0');lanes(g,b,[
    ['GPipe',['M'],P.coral],['1F1B',['≤ P'],P.green]],1);},
  megatron_batch_sweep_empirical_curve:(g,b)=>wave(g,b,8),
  interleaved_1f1b_virtual_stages:(g,b)=>{label(g,'虚拟级 · Interleaving','v = 2');lanes(g,b,[
    ['GPU 0',['L0–1','L8–9'],P.cyan],['GPU 1',['L2–3','L10–11'],P.green],
    ['GPU 2',['L4–5','L12–13'],P.gold],['GPU 3',['L6–7','L14–15'],P.purple]],0);},
  backward_critical_path_question:(g,b)=>split(g,b,true),zero_bubble_b_and_w_split_reveal:(g,b)=>split(g,b),
  zero_bubble_gap_filling_schedule:(g,b)=>{label(g,'反传依赖 · Critical path','dY → B, W');lanes(g,b,[
    ['B',['dX','→ upstream'],P.cyan],['W',['dW','→ idle slot'],P.gold]],1);},
  deepseek_dualpipe_schedule_preview:(g,b)=>{label(g,'双向流水 · DualPipe','PP = 16');lanes(g,b,[
    ['Forward →',['p','p + 1','p + 2'],P.cyan],['← Forward',['p','p + 1','p + 2'],P.green]],1);},
  depth_to_width_tp_handoff:(g,b)=>{label(g,'切分维度 · Model axes','PP / TP');lanes(g,b,[
    ['深度 · Layers',['L0','L1','L2','L3'],P.cyan],['宽度 · Matrix',['W₀','W₁','W₂','W₃'],P.gold]],1);},
};
export const paintAct3=(g:Stage,b:Clock)=>scenes[b.row.id](g,b);
