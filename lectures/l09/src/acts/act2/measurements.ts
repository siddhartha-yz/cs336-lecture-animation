import {clamp, mix, type Point} from './canvas';

// Image coordinates are readings in the embedded figures of the signed Stanford deck,
// commit de53a9f, pp. 13, 15 and 43. Their log tick calibrations are independent.
// Keeping the actual off-line scatter is important when superimposing the fitted law.
const paperCenters: Point[] = [[108,50],[194,126],[279,195],[365,258],[452,312],[538,386],[624,443]];
export const dataset: Point[] = paperCenters.map(([x,y]) =>
  [10**(8+(x-298)/286), 4.2*(2.7/4.2)**((y-36)/(459-36))]);
const nCenters: Point[] = [[646,31],[684,62],[695,70],[716,83],[724,89],[735,96],
  [743,102],[750,107],[758,113],[775,124],[786,132],[798,141],[811,151],[822,159],[835,168],[849,177],[863,185]];
export const parameters: Point[] = nCenters.map(([x,y]) =>
  [10**(5+(x-695)/40),5.6*(2.4/5.6)**((y-40)/(180-40))]);
// In the compute panel the black envelope is sampled from published training traces.
const cFrontier: Point[] = [[80,36],[94,44],[104,50],[121,58],[134,66],[147,75],
  [159,88],[171,96],[185,105],[196,112],[211,122],[222,129],[234,138],[247,146],[259,155],[269,161]];
export const compute: Point[] = cFrontier.map(([x,y]) =>
  [10**(-9+(x-54)*10/254),7*(2/7)**((y-23)/187)]);

// The two single-capacity series are taken from Kaplan et al. (2020), Fig. 4 left.
// Only the common experimental interval is shown in the reveal, including the small
// model's earlier bend. Paths interpolate readings, never extend them as measurements.
const tokens = (px:number) => 10**(7+(px-63)/78.5);
const loss = (py:number) => 4.5*(2.5/4.5)**((py-38)/134);
export const smallModel: Point[] = [[89,28],[113,43],[136,48],[207,52],[325,52.2]]
  .map(([x,y])=>[tokens(x),loss(y)]);
export const largeModel: Point[] = [[89,58],[136,92],[160,107],[184,121],[207,137],[230,149],[325,163]]
  .map(([x,y])=>[tokens(x),loss(y)]);

// Historical record highs of the Epoch Capabilities Index crop on p.13.
// Dates and capability use separate scales from both loss and downstream accuracy.
export const capability: Point[] = [[55,216],[55.5,193],[56,185],[64,142],[222,140],
  [245,139],[274,128],[306,119],[310,107],[330,106],[366,100],[397,91],[408,83],[428,80],[457,69]]
  .map(([x,y])=>[(x-55)/402,(216-y)/147]);

// Linear interpolation in the plotted (log resource, log loss) coordinates.
export function reading(series: Point[], d: number) {
  let i=1;
  while (i<series.length-1 && d>series[i][0]) i++;
  const [x0,y0]=series[i-1], [x1,y1]=series[i];
  return Math.exp(mix(Math.log(y0),Math.log(y1),clamp(Math.log(d/x0)/Math.log(x1/x0))));
}
