import {Stage, P, clamp, type Align, type Ink} from './drawing';

// Advances in em, measured at the renderer’s 128px setting with its bundled math stack.
// The same baseline layout is used in Studio and in native Skia; script digits stay together.
type Run = readonly [text:string, em:number, position?:'up'|'down'|'nested'];
const expressions = {
  joint: [["联合反幂损失曲面 · E + A/N", 13.56900], ["α", 0.60205, "up"], [" + B/D", 3.41600], ["β", 0.60205, "up"]],
  kaplan: [["[(N", 1.41700], ["c", 0.44400, "down"], [" / N)", 2.30500], ["α", 0.60205, "up"], ["N", 0.75000, "nested"], ["/α", 1.10205, "up"], ["D", 0.76400, "nested"], [" + D", 2.20800], ["c", 0.44400, "down"], [" / D]", 2.20800], ["α", 0.60205, "up"], ["D", 0.76400, "nested"]],
  dataVanish: [["B / D", 2.63800], ["β", 0.60205, "up"], ["  →  0", 2.83200]],
  modelVanish: [["A / N", 2.66600], ["α", 0.60205, "up"], ["  →  0", 2.83200]],
  onlyData: [["L → E + B / D", 7.05400], ["β", 0.60205, "up"]],
  onlyModel: [["L → E + A / N", 7.08200], ["α", 0.60205, "up"]],
  coordinates: [["(N", 1.13900], ["opt", 1.44500, "down"], [", D", 1.37500], ["opt", 1.44500, "down"], [")", 0.38900]],
  nKaplan: [["参数占 0.73 次方 · N", 11.19400], ["opt", 1.44500, "down"], [" ∝ C", 1.99005], ["0.73", 1.77800, "up"]],
  dKaplan: [["词元仅 0.27 次方 · D", 11.20800], ["opt", 1.44500, "down"], [" ∝ C", 1.99005], ["0.27", 1.77800, "up"]],
  budgetRatio: [["比值随算力一路缩水 · D/N ∝ C", 14.44805], ["−0.46", 2.55600, "up"]],
  subtract: [["D", 0.76400], ["opt", 1.44500, "down"], [" / N", 1.91600], ["opt", 1.44500, "down"], [" ∝ C", 1.99005], ["0.27 − 0.73", 5.00000, "up"]],
  ratioResult: [[" = C", 2.16600], ["−0.46", 2.55600, "up"]],
  envelopePowers: [["N ∝ C", 2.74005], ["0.50", 1.77800, "up"], ["     D ∝ C", 4.41905], ["0.50", 1.77800, "up"]],
  nJoint: [["N ∝ C", 2.74005], ["0.46", 1.77800, "up"]],
  dJoint: [["D ∝ C", 2.75405], ["0.54", 1.77800, "up"]],
} satisfies Record<string,Run[]>;

export function equation(g:Stage,name:keyof typeof expressions,x:number,y:number,size:number,
    a=1,align:Align='left',color:Ink=P.white) {
  if(a<=0)return 0;
  const runs:readonly Run[]=expressions[name];
  const scale=(position?:Run[2])=>position?Math.max(20,size*(position==='nested'?.46:.66)):size;
  const width=runs.reduce((sum,[,em,p])=>sum+em*scale(p),0);
  let pen=x-width*({left:0,center:.5,right:1}[align]);
  for(const [s,em,p] of runs){
    const px=scale(p),dy=p==='up'?-.48*size:p==='down'?.29*size:p==='nested'?-.26*size:0;
    g.text(s,pen,y+dy,px,'formula',{align:'left',font:'math',a,color,
      rise:/\p{Script=Han}/u.test(s)?clamp(a):1});
    pen+=em*px;
  }
  return width;
}
