import {interpolateSamples, P, type Color, type XY} from './geometry';

// Cortes, Jackel, Solla, Vapnik & Denker (1993), p.333, left panel.
// Digitized test-error series for the OLD digit classifier. Keep these observations
// independent of the decay fit. The paper fit the *new* architecture using three subsets.
export const digitErrors:XY[]=[
  [1000,.074],[2000,.054],[4000,.043],[8000,.0355],[12000,.0325],[16000,.031],
  [60000,.027],
];
export const digitError = interpolateSamples(digitErrors.map(([n,e])=>[Math.log(n),e]));
export const bellForecast = (n:number) => .0255+.0482*(n/1000)**(-.756);

// Banko & Brill (2001), p.2, four test-accuracy traces, restricted to 1M–1B.
// x is millions of training words. Values are approximate digitizations, not per-token posteriors.
const millions=[1,5,10,50,100,500,1000];
type Learner={name:string; color:Color; accuracy:(t:number)=>number};
function learner(name:string,color:Color,accuracy:number[]):Learner{
  return {name,color,accuracy:interpolateSamples(millions.map((n,i)=>[Math.log10(n)/3,accuracy[i]]))};
}
export const learners=[
  learner('Memory-Based',P.green,[.810,.857,.872,.897,.904,.915,.920]),
  learner('Winnow',P.cyan,[.841,.888,.898,.921,.933,.951,.961]),
  learner('Perceptron',P.gold,[.836,.879,.887,.915,.929,.941,.948]),
  learner('Naive Bayes',P.purple,[.884,.909,.913,.932,.940,.940,.935]),
];

// Kolachina et al. (2012), p.25, upper-left plot: English–German test set.
// The left-hand EN/FR sentence in the film is a parallel-text example.
// Abscissae are fractions of the largest corpus plotted; BLEU is on the authors' 0–1 scale.
export const bleuSamples:XY[]=[
  [.012,.149],[.026,.158],[.046,.174],[.075,.177],[.102,.183],[.144,.189],
  [.201,.189],[.268,.194],[.347,.199],[.419,.201],[.505,.205],[.603,.210],
  [.729,.215],[.827,.217],[.932,.218],[1,.220],
];
