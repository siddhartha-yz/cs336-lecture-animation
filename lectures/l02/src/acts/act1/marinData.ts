// Four of the Marin Delphi AdamH IsoFLOP buckets; scatter samples are
// (log10 tokens, validation loss). The two quadratic branches meet at T*.
// https://huggingface.co/datasets/marin-community/delphi-blog-data (delphi-ladder)
// Recording-version lecture_02.py names this 1e23 run and shows Delphi Scaling
// Suite Results: https://cs336.stanford.edu/lectures/?trace=lecture_02_recording
// Right-hand forecast sampled from the authors' pre-registered fit, not a
// regression that includes the held-out result. The lecture reports |ΔL| ≤ 0.05.
type Bucket = {logC: number; logT: number; loss: number; curvature: number[]; runs: number[][]};
export const buckets: Bucket[] = [
  {logC: 18.95424, logT: 9.46213, loss: 3.38575, curvature: [0.50736, 0.53054],
    runs: [[9.09704, 3.45002], [9.17458, 3.42977], [9.2568, 3.41189], [9.36852, 3.39889], [9.46305, 3.38401], [9.56469, 3.39226], [9.67476, 3.40659], [9.82464, 3.45053], [9.95894, 3.51342], [10.11109, 3.61296]]},
  {logC: 19.47712, logT: 9.75566, loss: 3.19491, curvature: [0.39555, 0.40615],
    runs: [[9.03968, 3.39418], [9.14229, 3.34574], [9.26992, 3.28884], [9.39226, 3.25318], [9.54654, 3.21429], [9.69745, 3.20005], [9.89139, 3.19656], [10.08757, 3.23031], [10.34751, 3.34042]]},
  {logC: 19.95424, logT: 10.01056, loss: 3.04102, curvature: [0.33669, 0.34737],
    runs: [[9.07528, 3.32915], [9.15937, 3.28139], [9.23724, 3.24349], [9.31998, 3.20314], [9.42149, 3.16873], [9.51679, 3.13023], [9.61942, 3.09788], [9.74704, 3.07041], [9.86938, 3.04901], [10.02366, 3.04149], [10.17458, 3.03987], [10.36851, 3.07292], [10.56469, 3.13805], [10.82464, 3.27856]]},
  {logC: 20.47712, logT: 10.31964, loss: 2.88291, curvature: [0.31796, 0.32765],
    runs: [[9.59816, 3.03954], [9.68225, 3.01292], [9.76012, 2.98853], [9.84287, 2.95743], [9.94437, 2.93525], [10.03967, 2.9161], [10.1423, 2.89728], [10.26992, 2.89121], [10.39226, 2.88468], [10.54654, 2.89623], [10.69746, 2.92024], [10.89139, 2.9799], [11.08757, 3.06857], [11.34751, 3.23787]]},
];
// (log10 FLOPs, loss), on the released plot's log-spaced abscissa.
export const forecast = [
  [18.47712, 3.5839], [18.83986, 3.43253], [19.2026, 3.29299], [19.56533, 3.16436], [19.92807, 3.04578], [20.29081, 2.93647], [20.65354, 2.83571], [21.01628, 2.74282], [21.37902, 2.65719], [21.74176, 2.57826], [22.10449, 2.50549], [22.46723, 2.43842], [22.82997, 2.37658], [23.0, 2.34929]
];
export const heldOut = [23.0, 2.3546];
