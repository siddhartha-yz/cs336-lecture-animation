import {ease, type Clock, type Stage, type Pose} from '../../stage';
import type {Shot} from '../../timeline';
import type {Painter} from './ink';
import {odometer, landmarks, specSheet} from './ledger';
import {contraction, gpuTiming, race} from './timing';
import {anatomy, activations, dotToMatvec} from './bandwidth';
import {squareMatmul} from './matmul';
import {roofline, layerTrace} from './roofline';

const painters: Record<string,Painter> = {
  flops_odometer_vs_speedometer: odometer,
  historical_compute_scale_landmarks: landmarks,
  a100_vs_h100_dense_vs_sparse_specs: specSheet,
  exact_matmul_2bdk_and_fma: contraction,
  cuda_sync_and_mfu: gpuTiming,
  relu_vs_gelu_speed_paradox_q: race,
  gpu_cartoon_and_295_ridge_point: anatomy,
  showdown_part1_relu_and_gelu: activations,
  showdown_part2_dot_and_matvec_inference: dotToMatvec,
  showdown_part3_matmul_crosses_295: squareMatmul,
  roofline_model_grand_chart: roofline,
  why_mfu_is_half_in_real_transformers: layerTrace,
};

export function paintAct5(g:Stage,b:Clock,row:Shot,_table:Record<string,Shot>):Pose[]|null {
  painters[row.id](g,b);
  // Let the paper pass through black; two opposite paper/ink polarities cannot be
  // overprinted. Elsewhere the shared mark-aware dissolve can retain the geometry.
  const paperEdge=row.id==='historical_compute_scale_landmarks'||row.id==='a100_vs_h100_dense_vs_sparse_specs';
  const carryIn=row.id==='why_mfu_is_half_in_real_transformers';
  const typeIn=b.frame<34&&!carryIn&&row.id!=='flops_odometer_vs_speedometer'
    ?ease((b.frame-12)/22):1;
  const exit=paperEdge?ease((row.frames-1-b.frame)/19):1;
  for(const mark of g.items)mark.a*=exit*(mark.kind==='text'||mark.kind==='tex'?typeIn:1);
  return [g.pose];
}
