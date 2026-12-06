import {Stage, P, type Painter, type Point, between, ease, mix, on, term, text} from './ink';

const cases = [
  {x:282,name:'Megatron 1T',word:'megatron',color:P.gold},
  {x:613,name:'OLMo 7B',word:'olmo',color:P.green},
  {x:960,name:'Gemma 2 (TPU)',word:'gemma',color:P.lightCyan},
  {x:1307,name:'Llama 3 405B',word:'llama',color:P.cyan},
  {x:1638,name:'DeepSeek-V3',word:'deepseek',color:P.purple},
] as const;
const cx=960, cy=337, radius=157, stationY=664;
const bearingTo=(x: number)=>Math.atan2(stationY-59-cy,x-cx);
function polar(angle: number, length: number): Point {
  return [cx+length*Math.cos(angle),cy+length*Math.sin(angle)];
}

function miniature(g: Stage, i: number, a: number) {
  const {x,color}=cases[i], y=stationY;
  if (i===0 || i===3) {
    // Pipeline stages with an internal TP cut. Llama's repeated rows are DP replicas.
    const rows=i===0?1:2;
    for (let j=0;j<rows;j++) {
      const Y=y+(j-(rows-1)/2)*35;
      g.line([x-83,Y,x+80,Y],color,2,a);
      for (let k=0;k<3;k++) {
        const X=x-90+k*67;
        g.glass([X,Y-11,46,22],color,a);
        g.line([X+23,Y-10,X+23,Y+10],color,2,a);
      }
    }
  } else if (i===1) {
    for (let k=0;k<4;k++) {
      const X=x-89+k*47;
      g.rect([X,y-26,36,52],color,1.5,a,true);
      g.data([X+4,y-21+k*10,28,9],color,a);
    }
  } else if (i===2) {
    // The opposite ends connect to form the two displayed axes of the TPU torus.
    g.rect([x-91,y-35,182,70],color,1.4,a,true);
    for (let k=0;k<3;k++) {
      const X=x-57+57*k;
      g.line([X,y-35,X,y+35],color,1.5,a);
      for (const Y of [y-13,y+13]) g.data([X-6,Y-6,12,12],color,a);
    }
    for (const Y of [y-13,y+13]) g.line([x-91,Y,x+91,Y],color,1.6,a);
  } else {
    for (let k=0;k<4;k++) {
      const Y=y+(k-1.5)*17;
      g.path([[x-84,y],[x-33,y],[x+23,Y],[x+50,Y]],color,1.8,a,true);
      g.data([x+54,Y-5,37,10],color,a);
    }
    g.data([x-91,y-9,18,18],color,a);
  }
}

export const caseCompass: Painter = (g,b) => {
  const fold=between(b,'fold','frontier'), old=1-ease(fold/.69);
  term(g,'并行决策','Parallelism playbook',213,101,44);
  text(g,'Act VII',1701,105,35,P.gold,on(b,'final'),'right');
  const nodes: Point[]=[];
  for (const [i,label] of ['Fit in HBM','Replicate','Accumulate'].entries()) {
    const [X,Y]=polar(-Math.PI/2+i*2*Math.PI/3,radius-26);
    const x=mix(249,X,fold), y=mix(257+199*i,Y,fold);
    nodes.push([x,y]);
    const ink=[P.gold,P.green,P.cyan][i];
    g.path([[x,y-11],[x+11,y],[x,y+11],[x-11,y],[x,y-11]],ink,2.7,1-fold*.65,true);
    text(g,label,x+65,y,36,P.white,old*(.5+.5*on(b,'tree')),'left');
  }
  g.path(nodes,P.gold,2.4,1-.83*fold,true);
  const roof: Point[]=[[1113,230],[1113,523],[1633,523]];
  const transform=(pts: Point[]): Point[] => pts.map(([x,y])=>[mix(x,cx,fold),mix(y,cy,fold)]);
  g.path(transform(roof),P.axis,2,1-fold,true);
  g.path(transform([[1113,477],[1363,300],[1618,300]]),P.lightCyan,3.6,(.4+.6*on(b,'roof'))*(1-fold),true);
  text(g,'ρ = 1',1501,245,32,P.gold,old);

  const rim: Point[]=[];
  for (let i=0;i<=80;i++) rim.push(polar(2*Math.PI*i/80,radius));
  g.path(rim,P.gold,2.6,fold,true);
  for (let i=0;i<24;i++) {
    const a=i*Math.PI/12, inner=polar(a,i%6===0?radius-24:radius-10), outer=polar(a,radius-3);
    g.line([...inner,...outer],P.gold,i%6===0?2.4:1.3,fold);
  }
  const labeled=on(b,'frontier');
  text(g,'HBM',cx,cy-radius-38,27,P.gold,labeled);
  text(g,'B',cx-radius-49,cy,28,P.cyan,labeled);
  text(g,'BW',cx+radius+57,cy,28,P.green,labeled);
  const survey=between(b,'frontier','config');
  let angle=mix(3.87,2.97,survey)-.43*between(b,'playbook','constraints');
  const firstBearing=angle;
  const catalog=on(b,'config',62);
  for (const [i,c] of cases.entries()) {
    const bearing=bearingTo(c.x), live=on(b,c.word,i===1?14:26);
    const prev=i===0?firstBearing:bearingTo(cases[i-1].x);
    angle+=(bearing-prev)*live;
    const inner=polar(bearing,radius+19);
    const to: Point[]=[inner,[c.x,stationY-59]];
    g.path(to,c.color,1.6,fold*(.18+.72*live),true);
    g.dot(c.x,stationY-55,4,c.color,fold*(.4+.6*live),true);
    miniature(g,i,fold*(.12+.12*on(b,'cluster')+.76*live));
    text(g,c.name,c.x,771,32,P.white,catalog*(.47+.53*live));
  }
  const tip=polar(angle,115), heel=polar(angle+Math.PI,63);
  const l=polar(angle+Math.PI/2,12), r=polar(angle-Math.PI/2,12);
  g.path([tip,l,heel,r,tip],P.gold,3.5,fold,true);
  g.line([cx,cy,...tip],P.gold,5.3,fold);
  g.dot(cx,cy,7,P.white,fold);
};
